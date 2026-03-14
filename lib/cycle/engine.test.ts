import { describe, expect, it } from 'vitest';

import { addDays, diffDays, type ISODate } from '../domain/dates';
import type { FlowLevel, PeriodDay } from '../domain/types';
import {
  assessIrregularity,
  computeStats,
  confidenceFor,
  deriveCycles,
  derivePeriods,
  phaseForDate,
  summarizeCycle,
  uncertaintyDays,
} from './engine';

/** Build period days: each start gets `len` days of flow. */
function periodsFrom(starts: ISODate[], len = 5, flow: FlowLevel = 'medium'): PeriodDay[] {
  return starts.flatMap((s) =>
    Array.from({ length: len }, (_, i) => ({ date: addDays(s, i), flow }))
  );
}

/** Starts separated by the given cycle lengths. */
function startsFrom(first: ISODate, lengths: number[]): ISODate[] {
  const out = [first];
  for (const l of lengths) out.push(addDays(out[out.length - 1], l));
  return out;
}

describe('derivePeriods', () => {
  it('returns nothing for no data', () => {
    expect(derivePeriods([])).toEqual([]);
  });

  it('groups consecutive days and tolerates a one-day gap', () => {
    const days: PeriodDay[] = [
      { date: '2026-01-01', flow: 'heavy' },
      { date: '2026-01-02', flow: 'medium' },
      // gap on the 3rd
      { date: '2026-01-04', flow: 'light' },
      { date: '2026-01-20', flow: 'medium' },
    ];
    const periods = derivePeriods(days);
    expect(periods).toHaveLength(2);
    expect(periods[0]).toMatchObject({ start: '2026-01-01', end: '2026-01-04', length: 4 });
  });

  it('starts a period at the first non-spotting day', () => {
    const periods = derivePeriods([
      { date: '2026-01-01', flow: 'spotting' },
      { date: '2026-01-02', flow: 'medium' },
      { date: '2026-01-03', flow: 'light' },
    ]);
    expect(periods[0].start).toBe('2026-01-02');
  });

  it('ignores spotting-only episodes', () => {
    expect(derivePeriods([{ date: '2026-01-15', flow: 'spotting' }])).toEqual([]);
  });

  it('accepts unsorted record input', () => {
    const record = {
      '2026-01-03': { date: '2026-01-03', flow: 'light' as const },
      '2026-01-01': { date: '2026-01-01', flow: 'heavy' as const },
      '2026-01-02': { date: '2026-01-02', flow: 'heavy' as const },
    };
    expect(derivePeriods(record)[0]).toMatchObject({ start: '2026-01-01', length: 3 });
  });
});

describe('deriveCycles', () => {
  it('computes lengths between starts', () => {
    const p = derivePeriods(periodsFrom(startsFrom('2026-01-01', [28, 30])));
    const c = deriveCycles(p);
    expect(c.map((x) => x.length)).toEqual([28, 30]);
    expect(c[0].end).toBe('2026-01-28');
  });

  it('flags implausibly long cycles', () => {
    const p = derivePeriods(periodsFrom(startsFrom('2025-01-01', [120])));
    expect(deriveCycles(p)[0]).toMatchObject({ excluded: true, exclusionReason: 'too-long' });
  });

  it('flags a likely missed log (≈ double cycle)', () => {
    const p = derivePeriods(periodsFrom(startsFrom('2026-01-01', [28, 29, 56, 28])));
    const c = deriveCycles(p);
    expect(c[2]).toMatchObject({ excluded: true, exclusionReason: 'possible-missed-log' });
    expect(c.filter((x) => x.excluded)).toHaveLength(1);
  });
});

describe('statistics and confidence', () => {
  it('uses the default with no history and reports low confidence', () => {
    const s = computeStats([], []);
    expect(s).toMatchObject({ source: 'default', predictionLength: 28, sampleSize: 0 });
    expect(confidenceFor(s)).toBe('low');
    expect(uncertaintyDays(s)).toBe(5);
  });

  it('uses user-reported values when there is no history', () => {
    const s = computeStats([], [], { typicalCycleLength: 32, typicalPeriodLength: 4 });
    expect(s).toMatchObject({ source: 'user-reported', predictionLength: 32, predictionPeriodLength: 4 });
  });

  it('blends a single cycle with the user estimate', () => {
    const p = derivePeriods(periodsFrom(startsFrom('2026-01-01', [30])));
    const s = computeStats(deriveCycles(p), p, { typicalCycleLength: 26 });
    expect(s.predictionLength).toBe(28);
  });

  it('gives high confidence for long, regular history', () => {
    const p = derivePeriods(periodsFrom(startsFrom('2026-01-01', [28, 28, 29, 28, 27, 28])));
    const s = computeStats(deriveCycles(p), p);
    expect(s.sampleSize).toBe(6);
    expect(confidenceFor(s)).toBe('high');
    expect(uncertaintyDays(s)).toBe(2);
  });

  it('gives low confidence and wide windows for irregular history', () => {
    const p = derivePeriods(periodsFrom(startsFrom('2026-01-01', [24, 38, 27, 41, 30])));
    const s = computeStats(deriveCycles(p), p);
    expect(confidenceFor(s)).toBe('low');
    expect(uncertaintyDays(s)).toBeGreaterThanOrEqual(7);
  });

  it('only uses the most recent six cycles', () => {
    const p = derivePeriods(periodsFrom(startsFrom('2025-01-01', [40, 40, 28, 28, 28, 28, 28, 28])));
    const s = computeStats(deriveCycles(p), p);
    expect(s.averageLength).toBe(28);
  });
});

describe('summarizeCycle — predictions', () => {
  it('returns no predictions and unknown phase with no data', () => {
    const s = summarizeCycle([], '2026-11-29');
    expect(s.predictions).toEqual([]);
    expect(s.phase.phase).toBe('unknown');
    expect(s.irregularity.assessable).toBe(false);
  });

  it('predicts the next period with a symmetric window', () => {
    const starts = startsFrom('2026-06-01', [28, 28, 28, 28]);
    const today = addDays(starts[starts.length - 1], 10);
    const s = summarizeCycle(periodsFrom(starts), today);
    const next = s.predictions[0];
    expect(next.start).toBe(addDays(starts[starts.length - 1], 28));
    expect(diffDays(next.earliest, next.start)).toBe(diffDays(next.start, next.latest));
    expect(s.predictions).toHaveLength(3);
    expect(s.predictions[1].confidence).toBe('low');
  });

  it('widens the uncertainty window for later cycles', () => {
    const starts = startsFrom('2026-06-01', [28, 29, 27, 28]);
    const s = summarizeCycle(periodsFrom(starts), addDays(starts[4], 3));
    const w = s.predictions.map((p) => diffDays(p.earliest, p.latest));
    expect(w[2]).toBeGreaterThan(w[0]);
  });

  it('reports lateness instead of rolling the prediction forward', () => {
    const starts = startsFrom('2026-06-01', [28, 28, 28, 28]);
    const last = starts[starts.length - 1];
    const today = addDays(last, 40);
    const s = summarizeCycle(periodsFrom(starts), today);
    expect(s.predictions).toHaveLength(1);
    expect(s.phase.phase).toBe('late');
    expect(s.phase.daysLate).toBe(diffDays(s.predictions[0].latest, today));
  });

  it('ignores future-dated entries', () => {
    const s = summarizeCycle(periodsFrom(['2026-12-20']), '2026-11-29');
    expect(s.periods).toEqual([]);
  });
});

describe('summarizeCycle — phases', () => {
  const starts = startsFrom('2026-06-01', [28, 28, 28, 28, 28, 28]);
  const last = starts[starts.length - 1];
  const days = periodsFrom(starts);

  it('is menstrual during a logged period', () => {
    expect(summarizeCycle(days, addDays(last, 2)).phase).toMatchObject({ phase: 'menstrual', cycleDay: 3 });
  });

  it('does not let an in-progress period shorten the period-length estimate', () => {
    const s = summarizeCycle([{ date: '2026-11-28', flow: 'heavy' }], '2026-11-29');
    expect(s.stats.predictionPeriodLength).toBe(5);
    expect(s.phase.phase).toBe('menstrual');
  });

  it('is follicular after the period, before the fertile window', () => {
    const p = summarizeCycle(days, addDays(last, 6)).phase;
    expect(p.phase).toBe('follicular');
    // Depends only on period timing, so it keeps the cycle-level confidence.
    expect(p.confidence).toBe('high');
  });

  it('downgrades confidence for ovulation-dependent phases', () => {
    expect(summarizeCycle(days, addDays(last, 22)).phase.confidence).toBe('medium');
  });

  it('treats logged bleeding as high confidence', () => {
    const s = summarizeCycle([{ date: '2026-11-29', flow: 'medium' }], '2026-11-29');
    expect(s.phase).toMatchObject({ phase: 'menstrual', confidence: 'high' });
  });

  it('places estimated ovulation ~14 days before the next period', () => {
    const p = summarizeCycle(days, addDays(last, 12)).phase;
    expect(p.phase).toBe('fertile');
    expect(p.ovulation?.date).toBe(addDays(last, 14));
    // Ovulation is never reported with high confidence.
    expect(p.confidence).not.toBe('high');
  });

  it('is luteal late in the cycle', () => {
    expect(summarizeCycle(days, addDays(last, 22)).phase.phase).toBe('luteal');
  });

  it('classifies historical dates', () => {
    const s = summarizeCycle(days, addDays(last, 3));
    expect(phaseForDate(addDays(starts[1], 1), s.periods, s.cycles, s.stats)).toBe('menstrual');
    expect(phaseForDate(addDays(starts[1], 20), s.periods, s.cycles, s.stats)).toBe('luteal');
    expect(phaseForDate('2020-01-01', s.periods, s.cycles, s.stats)).toBe('unknown');
  });
});

describe('assessIrregularity', () => {
  const today = '2026-11-29';

  it('needs at least three cycles to judge variability', () => {
    const p = derivePeriods(periodsFrom(startsFrom('2026-09-01', [22, 40])));
    const r = assessIrregularity(deriveCycles(p), p, today);
    expect(r.assessable).toBe(false);
    expect(r.signals).not.toContain('variable-length');
  });

  it('flags variable cycle length above the age-specific threshold', () => {
    const p = derivePeriods(periodsFrom(startsFrom('2026-03-01', [25, 36, 28, 26])));
    expect(assessIrregularity(deriveCycles(p), p, today, { age: 30 }).signals).toContain('variable-length');
    // 11-day spread exceeds 9 for younger users as well
    expect(assessIrregularity(deriveCycles(p), p, today, { age: 20 }).signals).toContain('variable-length');
  });

  it('uses the wider variation threshold for under-26s', () => {
    const p = derivePeriods(periodsFrom(startsFrom('2026-03-01', [26, 34, 28, 30])));
    const cycles = deriveCycles(p);
    expect(assessIrregularity(cycles, p, today, { age: 30 }).signals).toContain('variable-length');
    expect(assessIrregularity(cycles, p, today, { age: 22 }).signals).not.toContain('variable-length');
  });

  it('uses adolescent reference ranges for under-18s', () => {
    const p = derivePeriods(periodsFrom(startsFrom('2026-01-01', [42, 41, 43])));
    const cycles = deriveCycles(p);
    expect(assessIrregularity(cycles, p, '2026-06-20', { age: 25 }).signals).toContain('infrequent');
    expect(assessIrregularity(cycles, p, '2026-06-20', { age: 16 }).signals).not.toContain('infrequent');
  });

  it('flags frequent cycles', () => {
    const p = derivePeriods(periodsFrom(startsFrom('2026-08-01', [21, 22, 21, 22]), 4));
    expect(assessIrregularity(deriveCycles(p), p, '2026-11-20').signals).toContain('frequent');
  });

  it('flags prolonged bleeding', () => {
    const p = derivePeriods(periodsFrom(['2026-11-01'], 10));
    expect(assessIrregularity([], p, today).signals).toContain('prolonged-bleeding');
  });

  it('flags no period in over 90 days', () => {
    const p = derivePeriods(periodsFrom(['2026-07-01']));
    expect(assessIrregularity([], p, today).signals).toContain('no-recent-period');
  });
});
