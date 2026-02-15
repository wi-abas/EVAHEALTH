import { describe, expect, it } from 'vitest';

import { summarizeCycle } from '../cycle/engine';
import { addDays, type ISODate } from '../domain/dates';
import type { DailyLog, PeriodDay, Scale5 } from '../domain/types';
import {
  correlations,
  dailySeries,
  generateInsights,
  loggingStreak,
  phasePatterns,
  summarizeWindow,
  topSymptoms,
  weekOverWeek,
} from './engine';

const TODAY: ISODate = '2026-11-29';

function log(date: ISODate, extra: Partial<DailyLog> = {}): DailyLog {
  return { date, symptoms: [], updatedAt: '', ...extra };
}

function toRecord(list: DailyLog[]) {
  return Object.fromEntries(list.map((l) => [l.date, l]));
}

describe('summarizeWindow', () => {
  it('handles empty data', () => {
    const w = summarizeWindow({}, addDays(TODAY, -6), TODAY);
    expect(w.daysLogged).toBe(0);
    expect(w.averages).toEqual({});
  });

  it('averages only the values that exist', () => {
    const logs = toRecord([
      log(TODAY, { mood: 4, symptoms: ['cramps'] }),
      log(addDays(TODAY, -1), { mood: 2, symptoms: ['cramps', 'acne'] }),
      log(addDays(TODAY, -2), { energy: 3 }),
    ]);
    const w = summarizeWindow(logs, addDays(TODAY, -6), TODAY);
    expect(w.averages.mood).toBe(3);
    expect(w.counts.mood).toBe(2);
    expect(w.symptomCounts).toEqual({ cramps: 2, acne: 1 });
  });
});

describe('weekOverWeek', () => {
  it('reports meaningful changes with direction', () => {
    const list: DailyLog[] = [];
    for (let i = 0; i < 7; i++) list.push(log(addDays(TODAY, -i), { energy: 2, sleepHours: 6 }));
    for (let i = 7; i < 14; i++) list.push(log(addDays(TODAY, -i), { energy: 4, sleepHours: 6.25 }));
    const r = weekOverWeek(toRecord(list), TODAY);
    expect(r.changes).toHaveLength(1);
    expect(r.changes[0]).toMatchObject({ metric: 'energy', delta: -2, improved: false });
  });

  it('treats lower pain as an improvement', () => {
    const list: DailyLog[] = [];
    for (let i = 0; i < 4; i++) list.push(log(addDays(TODAY, -i), { pain: 1 }));
    for (let i = 7; i < 11; i++) list.push(log(addDays(TODAY, -i), { pain: 5 }));
    expect(weekOverWeek(toRecord(list), TODAY).changes[0]).toMatchObject({ metric: 'pain', improved: true });
  });

  it('stays silent with too little data', () => {
    const list = [log(TODAY, { mood: 5 }), log(addDays(TODAY, -8), { mood: 1 })];
    expect(weekOverWeek(toRecord(list), TODAY).changes).toEqual([]);
  });

  it('detects new recurring symptoms', () => {
    const list = [log(TODAY, { symptoms: ['acne'] }), log(addDays(TODAY, -2), { symptoms: ['acne'] })];
    expect(weekOverWeek(toRecord(list), TODAY).newSymptoms).toEqual(['acne']);
  });
});

describe('correlations', () => {
  it('requires a minimum number of paired days', () => {
    const list = Array.from({ length: 5 }, (_, i) =>
      log(addDays(TODAY, -i), { sleepHours: 5 + i, energy: (1 + i) as Scale5 })
    );
    expect(correlations(list)).toEqual([]);
  });

  it('finds a strong positive association', () => {
    const list = Array.from({ length: 14 }, (_, i) =>
      log(addDays(TODAY, -i), {
        sleepHours: 5 + (i % 5),
        energy: (1 + (i % 5)) as Scale5,
      })
    );
    const r = correlations(list);
    expect(r[0]).toMatchObject({ a: 'sleepHours', b: 'energy', strength: 'strong' });
    expect(r[0].rho).toBeGreaterThan(0.9);
  });

  it('ignores weak associations', () => {
    const energies: Scale5[] = [3, 1, 4, 1, 5, 2, 2, 3, 5, 3, 1, 4];
    const list = energies.map((e, i) => log(addDays(TODAY, -i), { sleepHours: 7, energy: e }));
    // constant sleep → undefined correlation, nothing reported
    expect(correlations(list)).toEqual([]);
  });
});

describe('phasePatterns', () => {
  // Regular 28-day cycles.
  const starts: ISODate[] = ['2026-08-03', '2026-08-31', '2026-09-28', '2026-10-26', '2026-11-23'];
  const periodDays: PeriodDay[] = starts.flatMap((s) =>
    Array.from({ length: 5 }, (_, i) => ({ date: addDays(s, i), flow: 'medium' as const }))
  );
  const cycle = summarizeCycle(periodDays, TODAY);

  it('detects a symptom concentrated in the luteal phase across cycles', () => {
    const list: DailyLog[] = [];
    for (const s of starts.slice(0, 4)) {
      for (let d = 0; d < 28; d++) {
        const date = addDays(s, d);
        list.push(log(date, { symptoms: d >= 22 ? ['bloating'] : [] }));
      }
    }
    const p = phasePatterns(list, cycle);
    expect(p[0]).toMatchObject({ symptom: 'bloating', phase: 'luteal' });
    expect(p[0].cycles).toBeGreaterThanOrEqual(2);
  });

  it('does not call an evenly spread symptom a pattern', () => {
    const list: DailyLog[] = [];
    for (const s of starts.slice(0, 4))
      for (let d = 0; d < 28; d++) list.push(log(addDays(s, d), { symptoms: d % 3 === 0 ? ['headache'] : [] }));
    expect(phasePatterns(list, cycle)).toEqual([]);
  });

  it('requires recurrence in more than one cycle', () => {
    const list = [0, 1, 2, 3].map((d) => log(addDays(starts[0], d), { symptoms: ['cramps'] }));
    expect(phasePatterns(list, cycle)).toEqual([]);
  });
});

describe('helpers', () => {
  it('builds daily series with gaps as null', () => {
    const s = dailySeries(toRecord([log(TODAY, { mood: 4 })]), 'mood', TODAY, 3);
    expect(s.map((p) => p.value)).toEqual([null, null, 4]);
  });

  it('counts the logging streak from today or yesterday', () => {
    const logs = toRecord([log(addDays(TODAY, -1)), log(addDays(TODAY, -2)), log(addDays(TODAY, -4))]);
    expect(loggingStreak(logs, TODAY)).toBe(2);
    expect(loggingStreak({}, TODAY)).toBe(0);
  });

  it('ranks top symptoms deterministically', () => {
    expect(topSymptoms({ acne: 2, cramps: 2, fatigue: 5 }).map((s) => s.id)).toEqual([
      'fatigue',
      'acne',
      'cramps',
    ]);
  });
});

describe('generateInsights', () => {
  it('returns no insights for a brand-new user', () => {
    const r = generateInsights({}, summarizeCycle([], TODAY), TODAY);
    expect(r.insights).toEqual([]);
    expect(r.coverage30).toBe(0);
  });

  it('never phrases correlations as causation', () => {
    const list = Array.from({ length: 20 }, (_, i) =>
      log(addDays(TODAY, -i), { sleepHours: 5 + (i % 4), energy: (1 + (i % 4)) as Scale5 })
    );
    const r = generateInsights(toRecord(list), summarizeCycle([], TODAY), TODAY);
    const corr = r.insights.filter((i) => i.kind === 'correlation');
    expect(corr.length).toBeGreaterThan(0);
    for (const c of corr) {
      expect(c.body).toMatch(/doesn't show that one causes the other/);
      expect(c.body).not.toMatch(/\bbecause\b|\bcauses\b(?! the other)/);
    }
  });

  it('turns irregularity signals into clinician-oriented insights', () => {
    const days: PeriodDay[] = Array.from({ length: 10 }, (_, i) => ({
      date: addDays('2026-11-10', i),
      flow: 'medium',
    }));
    const r = generateInsights({}, summarizeCycle(days, TODAY), TODAY);
    expect(r.insights.find((i) => i.id === 'signal-prolonged-bleeding')?.kind).toBe('signal');
  });
});
