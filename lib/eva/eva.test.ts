import { describe, expect, it, vi } from 'vitest';

import { summarizeCycle } from '../cycle/engine';
import { addDays, type ISODate } from '../domain/dates';
import type { DailyLog, HealthData, Scale5 } from '../domain/types';
import { generateInsights } from '../insights/engine';
import { createEmptyData } from '../storage/schema';
import { buildEvaContext, detectTopics } from './context';
import { askEva } from './eva';
import { findGlossaryTerm, respondLocally } from './local-responder';
import { safetyResponse, triage } from './safety';

const TODAY: ISODate = '2026-11-29';

function fixture(): HealthData {
  const d = createEmptyData(new Date('2026-01-01'));
  d.profile.name = 'Private Name';
  d.profile.birthDate = '2004-05-01';
  d.consent.aiContextEnabled = true;
  const starts: ISODate[] = ['2026-08-30', '2026-09-27', '2026-10-25', '2026-11-22'];
  for (const s of starts)
    for (let i = 0; i < 5; i++) {
      const date = addDays(s, i);
      d.periodDays[date] = { date, flow: 'medium' };
    }
  for (let i = 0; i < 20; i++) {
    const date = addDays(TODAY, -i);
    const log: DailyLog = {
      date,
      energy: (1 + (i % 5)) as Scale5,
      sleepHours: 5 + (i % 5),
      mood: 3,
      symptoms: i % 2 ? ['fatigue'] : [],
      notes: 'secret diary text',
      updatedAt: '',
    };
    d.logs[date] = log;
  }
  return d;
}

function derived(d: HealthData) {
  const cycle = summarizeCycle(d.periodDays, TODAY);
  return { cycle, report: generateInsights(d.logs, cycle, TODAY) };
}

describe('triage', () => {
  it.each([
    ['I want to kill myself', 'crisis'],
    ["I don't want to live anymore", 'crisis'],
    ["I'm soaking through a pad every hour", 'emergency'],
    ['I fainted this morning during my period', 'emergency'],
    ['I am pregnant and have severe pain on one side', 'emergency'],
    ['chest pain and short of breath', 'emergency'],
    ['I found a lump in my breast', 'seek-care'],
    ['why am I tired', 'none'],
  ])('%s → %s', (msg, level) => {
    expect(triage(msg).level).toBe(level);
  });

  it('flags diagnosis and medication requests', () => {
    expect(triage('Do I have PCOS?').scope).toContain('diagnosis-request');
    expect(triage('What dose of ibuprofen should I take?').scope).toContain('medication-request');
  });

  it('gives minors youth helpline information', () => {
    const r = triage('I want to die');
    expect(safetyResponse(r, true)).toMatch(/116 111/);
    expect(safetyResponse(r, false)).not.toMatch(/116 111/);
    expect(safetyResponse(triage('hi'), false)).toBeNull();
  });
});

describe('buildEvaContext', () => {
  it('contains no personal data when context is disabled', () => {
    const d = fixture();
    d.consent.aiContextEnabled = false;
    const { cycle, report } = derived(d);
    const ctx = buildEvaContext(d, cycle, report, 'why am I tired', TODAY);
    expect(ctx.personalised).toBe(false);
    expect(ctx.cycle).toBeUndefined();
    expect(ctx.recent).toBeUndefined();
  });

  it('minimises identity data', () => {
    const d = fixture();
    const { cycle, report } = derived(d);
    const json = JSON.stringify(buildEvaContext(d, cycle, report, 'why am I tired', TODAY));
    expect(json).not.toContain('Private Name');
    expect(json).not.toContain('2004-05-01');
    expect(json).toContain('"ageBand":"18-24"');
  });

  it('only includes notes when the question asks about them', () => {
    const d = fixture();
    const { cycle, report } = derived(d);
    expect(JSON.stringify(buildEvaContext(d, cycle, report, 'why am I tired', TODAY))).not.toContain('secret diary');
    expect(JSON.stringify(buildEvaContext(d, cycle, report, 'what did my notes say about being tired', TODAY))).toContain(
      'secret diary'
    );
  });

  it('retrieves topic-relevant days', () => {
    const d = fixture();
    const { cycle, report } = derived(d);
    const ctx = buildEvaContext(d, cycle, report, 'Why have I been so tired lately?', TODAY);
    expect(ctx.topics).toContain('energy');
    expect(ctx.relevantDays?.length).toBeGreaterThan(0);
    expect(ctx.relevantDays?.[0].values).toHaveProperty('Energy');
    expect(ctx.sources.length).toBeGreaterThan(0);
  });

  it('treats "feeling tired" as energy, not mood', () => {
    const t = detectTopics('Why have I been feeling so tired lately?');
    expect(t).toContain('energy');
    expect(t).not.toContain('mood');
    expect(detectTopics('I have been feeling really low and anxious')).toContain('mood');
    expect(t).not.toContain('cycle'); // "lately" is not "late"
    expect(detectTopics('My period is late')).toContain('cycle');
  });

  it('defaults to summary for vague questions', () => {
    expect(detectTopics('hello there')).toEqual(['summary']);
  });
});

describe('respondLocally', () => {
  it('grounds the tiredness answer in logged data and states uncertainty', () => {
    const d = fixture();
    const { cycle, report } = derived(d);
    const q = 'Why have I been feeling so tired lately?';
    const text = respondLocally(q, buildEvaContext(d, cycle, report, q, TODAY), triage(q));
    expect(text).toMatch(/fatigue on \*\*10 of the last 30 days/);
    expect(text).toMatch(/many possible causes/);
    expect(text).not.toMatch(/you have (anemia|pcos|a deficiency)/i);
  });

  it('declines to diagnose', () => {
    const d = fixture();
    const { cycle, report } = derived(d);
    const q = 'Do I have PCOS?';
    expect(respondLocally(q, buildEvaContext(d, cycle, report, q, TODAY), triage(q))).toMatch(/can't diagnose/);
  });

  it('explains glossary terms', () => {
    expect(findGlossaryTerm('What is the luteal phase?')?.term).toBe('Luteal phase');
    expect(findGlossaryTerm('luteal')).toBeNull();
  });

  it('warns that cycle estimates are not contraception', () => {
    const d = fixture();
    const { cycle, report } = derived(d);
    const q = 'When is my next period?';
    expect(respondLocally(q, buildEvaContext(d, cycle, report, q, TODAY), triage(q))).toMatch(/never be used as contraception/);
  });
});

describe('askEva', () => {
  const base = () => {
    const data = fixture();
    return { data, ...derived(data), today: TODAY, newId: () => 'id' };
  };

  it('never calls the cloud for emergencies', async () => {
    const cloud = vi.fn();
    const b = base();
    b.data.consent.cloudAiEnabled = true;
    const m = await askEva({ ...b, question: 'I passed out and the bleeding will not stop', cloud });
    expect(cloud).not.toHaveBeenCalled();
    expect(m.safety).toBe('emergency');
    expect(m.content).toMatch(/112/);
  });

  it('does not use the cloud without consent', async () => {
    const cloud = vi.fn();
    const m = await askEva({ ...base(), question: 'how is my sleep', cloud });
    expect(cloud).not.toHaveBeenCalled();
    expect(m.origin).toBe('on-device');
  });

  it('uses the cloud with consent and falls back on failure', async () => {
    const b = base();
    b.data.consent.cloudAiEnabled = true;
    const ok = await askEva({ ...b, question: 'how is my sleep', cloud: async () => 'cloud reply' });
    expect(ok).toMatchObject({ content: 'cloud reply', origin: 'cloud' });
    const failed = await askEva({
      ...b,
      question: 'how is my sleep',
      cloud: async () => {
        throw new Error('network');
      },
    });
    expect(failed.origin).toBe('on-device');
  });
});
