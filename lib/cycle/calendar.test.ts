import { describe, expect, it } from 'vitest';

import { addDays } from '../domain/dates';
import type { PeriodDay } from '../domain/types';
import { buildCalendarIndex } from './calendar';
import { summarizeCycle } from './engine';

const TODAY = '2026-11-29';

function days(starts: string[]) {
  const r: Record<string, PeriodDay> = {};
  for (const s of starts) for (let i = 0; i < 5; i++) r[addDays(s, i)] = { date: addDays(s, i), flow: 'medium' };
  return r;
}

describe('buildCalendarIndex', () => {
  const pd = days(['2026-09-08', '2026-10-06', '2026-11-03']);
  const summary = summarizeCycle(pd, TODAY);
  const status = buildCalendarIndex(pd, summary, TODAY);

  it('marks logged days', () => {
    expect(status('2026-11-03').logged).toBe('medium');
    expect(status('2026-11-03').predicted).toBe(false);
  });

  it('marks predicted days only in the future', () => {
    const next = summary.predictions[0].start;
    expect(next).toBe('2026-12-01');
    expect(status(next).predicted).toBe(true);
    expect(status('2026-11-20').predicted).toBe(false);
  });

  it('separates the uncertainty window from most-likely days', () => {
    const p = summary.predictions[0];
    expect(status(p.latest).possible || status(p.latest).predicted).toBe(true);
    expect(status(p.start).possible).toBe(false);
  });

  it('marks the next cycle fertile window', () => {
    // second prediction 2026-12-29 → ovulation ~12-15 → fertile 12-10..12-16
    expect(status('2026-12-14').fertile).toBe(true);
  });

  it('returns nothing for empty data', () => {
    const s = buildCalendarIndex({}, summarizeCycle({}, TODAY), TODAY)('2026-12-01');
    expect(s).toEqual({ logged: undefined, predicted: false, possible: false, fertile: false });
  });
});
