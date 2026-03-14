/**
 * Cycle intelligence engine.
 *
 * Pure, deterministic functions. No React, no storage, no clock (callers pass
 * `today`). Every estimate carries an explicit uncertainty range and a
 * confidence level; nothing here should be presented as medically certain.
 *
 * Reference ranges used for "worth discussing with a clinician" signals:
 * - Adults: FIGO 2018 normal limits — cycle frequency 24–38 days, duration
 *   ≤ 8 days, variation (shortest–longest) ≤ 7–9 days depending on age.
 * - Adolescents (< 18): ACOG Committee Opinion 651 — cycles commonly 21–45
 *   days in the first years after menarche.
 * These are screening thresholds for prompting a conversation, never a
 * diagnosis.
 */

import { addDays, diffDays, type ISODate } from '../domain/dates';
import { mean, median, round, stdDev } from '../domain/stats';
import type { FlowLevel, PeriodDay } from '../domain/types';

/* -------------------------------------------------------------------------- */
/* Types                                                                      */
/* -------------------------------------------------------------------------- */

export type Period = {
  start: ISODate;
  end: ISODate;
  /** Days from start to end inclusive. */
  length: number;
  days: PeriodDay[];
};

export type Cycle = {
  start: ISODate;
  /** Day before the next period started. */
  end: ISODate;
  length: number;
  periodLength: number;
  /** Probably contains an unlogged period; excluded from statistics. */
  excluded: boolean;
  exclusionReason?: 'too-short' | 'too-long' | 'possible-missed-log';
};

export type Confidence = 'low' | 'medium' | 'high';

export type CycleStats = {
  /** Cycles included in statistics (most recent first, capped). */
  sampleSize: number;
  averageLength: number | null;
  medianLength: number | null;
  stdDev: number | null;
  shortest: number | null;
  longest: number | null;
  averagePeriodLength: number | null;
  /** Where the length estimate came from. */
  source: 'history' | 'user-reported' | 'default';
  /** Length used for predictions. */
  predictionLength: number;
  predictionPeriodLength: number;
};

export type PredictedPeriod = {
  /** Most likely start date. */
  start: ISODate;
  /** Uncertainty window around the start date (inclusive). */
  earliest: ISODate;
  latest: ISODate;
  /** Expected length of bleeding. */
  periodLength: number;
  confidence: Confidence;
};

export type Phase = 'menstrual' | 'follicular' | 'fertile' | 'luteal' | 'late' | 'unknown';

export type PhaseEstimate = {
  phase: Phase;
  /** 1-based day of current cycle; null if no cycle start known. */
  cycleDay: number | null;
  confidence: Confidence;
  /** Estimated ovulation day of the current cycle with ± window. */
  ovulation?: { date: ISODate; earliest: ISODate; latest: ISODate };
  /** Days past the latest edge of the prediction window. */
  daysLate?: number;
};

export type IrregularitySignal =
  | 'variable-length'
  | 'frequent'
  | 'infrequent'
  | 'prolonged-bleeding'
  | 'no-recent-period';

export type IrregularityReport = {
  /** True only when there is enough data to judge. */
  assessable: boolean;
  variation: number | null;
  signals: IrregularitySignal[];
  normalRange: { min: number; max: number };
  variationThreshold: number;
};

export type CycleOptions = {
  /** Used to choose reference ranges. */
  age?: number;
  typicalCycleLength?: number;
  typicalPeriodLength?: number;
};

export type CycleSummary = {
  periods: Period[];
  cycles: Cycle[];
  currentCycleStart: ISODate | null;
  inPeriod: boolean;
  stats: CycleStats;
  predictions: PredictedPeriod[];
  phase: PhaseEstimate;
  irregularity: IrregularityReport;
};

/* -------------------------------------------------------------------------- */
/* Constants                                                                  */
/* -------------------------------------------------------------------------- */

export const DEFAULT_CYCLE_LENGTH = 28;
export const DEFAULT_PERIOD_LENGTH = 5;
/** Average luteal phase. Real values vary ~10–16 days between people. */
export const LUTEAL_LENGTH = 14;
const LUTEAL_UNCERTAINTY = 2;
/** Number of most recent cycles considered for statistics. */
export const STATS_WINDOW = 6;
/** Allow one non-bleeding day inside a period without splitting it. */
const MAX_GAP_DAYS = 1;
const MIN_PLAUSIBLE_CYCLE = 15;
const MAX_PLAUSIBLE_CYCLE = 90;
const NO_PERIOD_ALERT_DAYS = 90;

/* -------------------------------------------------------------------------- */
/* Periods & cycles                                                           */
/* -------------------------------------------------------------------------- */

const isBleeding = (flow: FlowLevel) => flow !== 'spotting';

/**
 * Group logged days into periods. A period starts on its first non-spotting
 * day (clinical "day 1"). Groups containing only spotting are not periods.
 */
export function derivePeriods(days: Record<string, PeriodDay> | PeriodDay[]): Period[] {
  const list = (Array.isArray(days) ? days : Object.values(days))
    .slice()
    .sort((a, b) => (a.date < b.date ? -1 : 1));

  const groups: PeriodDay[][] = [];
  for (const day of list) {
    const last = groups[groups.length - 1];
    if (last && diffDays(last[last.length - 1].date, day.date) <= MAX_GAP_DAYS + 1) {
      last.push(day);
    } else {
      groups.push([day]);
    }
  }

  const periods: Period[] = [];
  for (const g of groups) {
    const firstFlow = g.findIndex((d) => isBleeding(d.flow));
    if (firstFlow === -1) continue;
    const start = g[firstFlow].date;
    const end = g[g.length - 1].date;
    periods.push({ start, end, length: diffDays(start, end) + 1, days: g.slice(firstFlow) });
  }
  return periods;
}

/** Completed cycles between consecutive period starts. */
export function deriveCycles(periods: Period[]): Cycle[] {
  const cycles: Cycle[] = [];
  for (let i = 0; i < periods.length - 1; i++) {
    const length = diffDays(periods[i].start, periods[i + 1].start);
    const cycle: Cycle = {
      start: periods[i].start,
      end: addDays(periods[i + 1].start, -1),
      length,
      periodLength: periods[i].length,
      excluded: false,
    };
    if (length < MIN_PLAUSIBLE_CYCLE) {
      cycle.excluded = true;
      cycle.exclusionReason = 'too-short';
    } else if (length > MAX_PLAUSIBLE_CYCLE) {
      cycle.excluded = true;
      cycle.exclusionReason = 'too-long';
    }
    cycles.push(cycle);
  }

  // A cycle roughly double the typical length most likely hides an unlogged
  // period. Exclude it from statistics but keep it visible in history.
  const plausible = cycles.filter((c) => !c.excluded).map((c) => c.length);
  if (plausible.length >= 3) {
    for (const c of cycles) {
      if (c.excluded) continue;
      const others = cycles.filter((o) => o !== c && !o.excluded).map((o) => o.length);
      const med = median(others);
      if (med !== null && c.length >= 45 && c.length >= med * 1.7) {
        c.excluded = true;
        c.exclusionReason = 'possible-missed-log';
      }
    }
  }
  return cycles;
}

/* -------------------------------------------------------------------------- */
/* Statistics                                                                 */
/* -------------------------------------------------------------------------- */

export function computeStats(cycles: Cycle[], periods: Period[], options: CycleOptions = {}): CycleStats {
  const recent = cycles
    .filter((c) => !c.excluded)
    .slice(-STATS_WINDOW)
    .map((c) => c.length);
  const periodLengths = periods.slice(-STATS_WINDOW).map((p) => p.length);

  const avg = mean(recent);
  const avgPeriod = mean(periodLengths);

  let source: CycleStats['source'] = 'default';
  let predictionLength = DEFAULT_CYCLE_LENGTH;
  if (recent.length >= 2 && avg !== null) {
    source = 'history';
    predictionLength = Math.round(avg);
  } else if (recent.length === 1 && options.typicalCycleLength) {
    // Blend a single observation with the user's own estimate.
    source = 'history';
    predictionLength = Math.round((recent[0] + options.typicalCycleLength) / 2);
  } else if (recent.length === 1) {
    source = 'history';
    predictionLength = recent[0];
  } else if (options.typicalCycleLength) {
    source = 'user-reported';
    predictionLength = options.typicalCycleLength;
  }

  const predictionPeriodLength =
    avgPeriod !== null
      ? Math.max(1, Math.round(avgPeriod))
      : options.typicalPeriodLength ?? DEFAULT_PERIOD_LENGTH;

  const sd = stdDev(recent);
  return {
    sampleSize: recent.length,
    averageLength: avg === null ? null : round(avg, 1),
    medianLength: median(recent),
    stdDev: sd === null ? null : round(sd, 1),
    shortest: recent.length ? Math.min(...recent) : null,
    longest: recent.length ? Math.max(...recent) : null,
    averagePeriodLength: avgPeriod === null ? null : round(avgPeriod, 1),
    source,
    predictionLength,
    predictionPeriodLength,
  };
}

export function confidenceFor(stats: CycleStats): Confidence {
  if (stats.source !== 'history' || stats.sampleSize < 3) return 'low';
  const sd = stats.stdDev ?? Infinity;
  if (sd > 5) return 'low';
  if (stats.sampleSize >= 6 && sd <= 2) return 'high';
  return 'medium';
}

/** Half-width of the uncertainty window, in days, for the n-th future cycle. */
export function uncertaintyDays(stats: CycleStats, n = 1): number {
  let base: number;
  if (stats.source === 'default') base = 5;
  else if (stats.source === 'user-reported') base = 4;
  else if (stats.sampleSize < 3 || stats.stdDev === null) base = 3;
  else base = Math.max(2, Math.ceil(stats.stdDev));
  // Uncertainty compounds over consecutive cycles.
  return Math.ceil(base * Math.sqrt(n));
}

/* -------------------------------------------------------------------------- */
/* Predictions                                                                */
/* -------------------------------------------------------------------------- */

export function predictPeriods(
  lastStart: ISODate | null,
  stats: CycleStats,
  today: ISODate,
  count = 3
): PredictedPeriod[] {
  if (!lastStart) return [];
  const confidence = confidenceFor(stats);
  const out: PredictedPeriod[] = [];
  for (let n = 1; out.length < count && n <= count + 24; n++) {
    const start = addDays(lastStart, stats.predictionLength * n);
    const u = uncertaintyDays(stats, n);
    const latest = addDays(start, u);
    // Only the next upcoming cycle is reported once its window has passed
    // (as "late"); we never silently roll predictions forward past it.
    if (n > 1 && latest < today) continue;
    out.push({
      start,
      earliest: addDays(start, -u),
      latest,
      periodLength: stats.predictionPeriodLength,
      confidence: n === 1 ? confidence : 'low',
    });
    if (n === 1 && latest < today) break;
  }
  return out;
}

/* -------------------------------------------------------------------------- */
/* Phase                                                                      */
/* -------------------------------------------------------------------------- */

export function estimatePhase(
  currentStart: ISODate | null,
  inPeriod: boolean,
  stats: CycleStats,
  next: PredictedPeriod | undefined,
  today: ISODate
): PhaseEstimate {
  if (!currentStart || today < currentStart) {
    return { phase: 'unknown', cycleDay: null, confidence: 'low' };
  }
  const cycleDay = diffDays(currentStart, today) + 1;
  const confidence = confidenceFor(stats);

  // Bleeding logged today is an observation, not an estimate.
  if (inPeriod) return { phase: 'menstrual', cycleDay, confidence: 'high' };

  if (next && today > next.latest) {
    return {
      phase: 'late',
      cycleDay,
      confidence,
      daysLate: diffDays(next.latest, today),
    };
  }

  const nextStart = next?.start ?? addDays(currentStart, stats.predictionLength);
  const ovulationDate = addDays(nextStart, -LUTEAL_LENGTH);
  const u = uncertaintyDays(stats) + LUTEAL_UNCERTAINTY;
  const ovulation = {
    date: ovulationDate,
    earliest: addDays(ovulationDate, -u),
    latest: addDays(ovulationDate, u),
  };
  // Ovulation timing is inherently less certain than period timing.
  const phaseConfidence: Confidence = confidence === 'high' ? 'medium' : 'low';

  // Fertile window: ~5 days before ovulation through 1 day after.
  const fertileStart = addDays(ovulationDate, -5);
  const fertileEnd = addDays(ovulationDate, 1);

  let phase: Phase;
  if (cycleDay <= stats.predictionPeriodLength && diffDays(currentStart, today) < 2) {
    // First days of a cycle but no logged bleeding today yet.
    phase = 'menstrual';
  } else if (today < fertileStart) phase = 'follicular';
  else if (today <= fertileEnd) phase = 'fertile';
  else phase = 'luteal';

  // Early follicular days depend only on period timing, so they keep the
  // cycle-level confidence. Anything tied to ovulation is downgraded.
  const resultConfidence = phase === 'follicular' || phase === 'menstrual' ? confidence : phaseConfidence;
  return { phase, cycleDay, confidence: resultConfidence, ovulation };
}

/* -------------------------------------------------------------------------- */
/* Irregularity                                                               */
/* -------------------------------------------------------------------------- */

export function referenceRange(age?: number) {
  const adolescent = age !== undefined && age < 18;
  return {
    min: adolescent ? 21 : 24,
    max: adolescent ? 45 : 38,
    variationThreshold: age !== undefined && age >= 26 ? 7 : 9,
    maxPeriodLength: 8,
  };
}

export function assessIrregularity(
  cycles: Cycle[],
  periods: Period[],
  today: ISODate,
  options: CycleOptions = {}
): IrregularityReport {
  const ref = referenceRange(options.age);
  const recent = cycles.filter((c) => !c.excluded).slice(-STATS_WINDOW);
  const lengths = recent.map((c) => c.length);
  const signals: IrregularitySignal[] = [];
  const assessable = lengths.length >= 3;
  const variation = lengths.length >= 2 ? Math.max(...lengths) - Math.min(...lengths) : null;

  if (assessable) {
    const avg = mean(lengths)!;
    if (variation !== null && variation > ref.variationThreshold) signals.push('variable-length');
    if (avg < ref.min) signals.push('frequent');
    if (avg > ref.max) signals.push('infrequent');
  }

  const recentPeriods = periods.slice(-3);
  if (recentPeriods.some((p) => p.length > ref.maxPeriodLength)) signals.push('prolonged-bleeding');

  const last = periods[periods.length - 1];
  if (last && diffDays(last.start, today) > NO_PERIOD_ALERT_DAYS) signals.push('no-recent-period');

  return {
    assessable,
    variation,
    signals,
    normalRange: { min: ref.min, max: ref.max },
    variationThreshold: ref.variationThreshold,
  };
}

/* -------------------------------------------------------------------------- */
/* Facade                                                                     */
/* -------------------------------------------------------------------------- */

export function summarizeCycle(
  periodDays: Record<string, PeriodDay> | PeriodDay[],
  today: ISODate,
  options: CycleOptions = {}
): CycleSummary {
  const periods = derivePeriods(periodDays).filter((p) => p.start <= today);
  const cycles = deriveCycles(periods);
  const last = periods[periods.length - 1];
  // A period whose last logged day is today or yesterday may still be going;
  // counting it would understate average period length (e.g. 1 day on day 2).
  const possiblyOngoing = !!last && diffDays(last.end, today) <= 1;
  const completedPeriods = possiblyOngoing ? periods.slice(0, -1) : periods;
  const stats = computeStats(cycles, completedPeriods, options);
  const currentCycleStart = last?.start ?? null;
  const inPeriod = !!last && today >= last.start && today <= last.end;
  const predictions = predictPeriods(currentCycleStart, stats, today);
  const phase = estimatePhase(currentCycleStart, inPeriod, stats, predictions[0], today);
  const irregularity = assessIrregularity(cycles, periods, today, options);
  return { periods, cycles, currentCycleStart, inPeriod, stats, predictions, phase, irregularity };
}

/** Phase for an arbitrary past date, based on the completed cycle containing it. */
export function phaseForDate(
  date: ISODate,
  periods: Period[],
  cycles: Cycle[],
  stats: CycleStats
): Phase {
  for (const p of periods) if (date >= p.start && date <= p.end) return 'menstrual';
  const cycle = cycles.find((c) => date >= c.start && date <= c.end);
  if (cycle) {
    const ovulation = addDays(cycle.start, cycle.length - LUTEAL_LENGTH);
    if (date < addDays(ovulation, -5)) return 'follicular';
    if (date <= addDays(ovulation, 1)) return 'fertile';
    return 'luteal';
  }
  // In the current (open) cycle, use the predicted length.
  const last = periods[periods.length - 1];
  if (last && date > last.end) {
    const dayIndex = diffDays(last.start, date);
    if (dayIndex >= MAX_PLAUSIBLE_CYCLE) return 'unknown';
    const ovulationIndex = stats.predictionLength - LUTEAL_LENGTH;
    if (dayIndex < ovulationIndex - 5) return 'follicular';
    if (dayIndex <= ovulationIndex + 1) return 'fertile';
    if (dayIndex < stats.predictionLength + uncertaintyDays(stats)) return 'luteal';
  }
  return 'unknown';
}
