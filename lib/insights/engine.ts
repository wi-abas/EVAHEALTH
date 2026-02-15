/**
 * Health intelligence engine.
 *
 * Turns daily logs + cycle history into structured, explainable insights.
 * Deterministic and conservative:
 * - Minimum sample sizes before anything is reported.
 * - Every insight is labelled with its epistemic kind. Correlations and
 *   patterns are never phrased as causes.
 * - Each insight carries the evidence (counts, n) behind it.
 */

import { type CycleSummary, phaseForDate, type Phase } from '../cycle/engine';
import { addDays, dateRange, type ISODate } from '../domain/dates';
import { mean, round, spearman } from '../domain/stats';
import { symptomLabel } from '../domain/symptoms';
import type { DailyLog } from '../domain/types';

export type Metric = 'mood' | 'energy' | 'sleepHours' | 'sleepQuality' | 'pain';

export const METRIC_LABELS: Record<Metric, string> = {
  mood: 'Mood',
  energy: 'Energy',
  sleepHours: 'Sleep',
  sleepQuality: 'Sleep quality',
  pain: 'Pain',
};

/** Higher is better for every metric except pain. */
const HIGHER_IS_BETTER: Record<Metric, boolean> = {
  mood: true,
  energy: true,
  sleepHours: true,
  sleepQuality: true,
  pain: false,
};

export type InsightKind =
  /** Plain description of what was logged. */
  | 'observation'
  /** Two measures moved together. Not causation. */
  | 'correlation'
  /** Something recurs at a similar point in the cycle. */
  | 'pattern'
  /** Difference between recent periods. */
  | 'change'
  /** Worth discussing with a healthcare professional. */
  | 'signal';

export type Insight = {
  id: string;
  kind: InsightKind;
  title: string;
  body: string;
  /** Human-readable evidence line, e.g. "Based on 18 days with both values". */
  evidence: string;
  sampleSize: number;
  tone?: 'positive' | 'negative' | 'neutral';
};

export const MIN = {
  /** Values per window before reporting a week-over-week change. */
  changeWindow: 3,
  /** Paired days before reporting a correlation. */
  correlationPairs: 10,
  /** Absolute Spearman rho before reporting. */
  correlationRho: 0.4,
  /** Occurrences of a symptom in a phase before calling it a pattern. */
  patternOccurrences: 3,
  /** Distinct cycles a pattern must appear in. */
  patternCycles: 2,
} as const;

/* -------------------------------------------------------------------------- */
/* Windows & series                                                           */
/* -------------------------------------------------------------------------- */

export function logsInRange(logs: Record<string, DailyLog>, start: ISODate, end: ISODate): DailyLog[] {
  return dateRange(start, end)
    .map((d) => logs[d])
    .filter((l): l is DailyLog => !!l);
}

export function metricValues(logs: DailyLog[], metric: Metric): number[] {
  return logs.map((l) => l[metric]).filter((v): v is number => typeof v === 'number');
}

export type WindowSummary = {
  start: ISODate;
  end: ISODate;
  daysLogged: number;
  averages: Partial<Record<Metric, number>>;
  counts: Partial<Record<Metric, number>>;
  symptomCounts: Record<string, number>;
};

export function summarizeWindow(logs: Record<string, DailyLog>, start: ISODate, end: ISODate): WindowSummary {
  const list = logsInRange(logs, start, end);
  const averages: WindowSummary['averages'] = {};
  const counts: WindowSummary['counts'] = {};
  for (const m of Object.keys(METRIC_LABELS) as Metric[]) {
    const vals = metricValues(list, m);
    counts[m] = vals.length;
    const avg = mean(vals);
    if (avg !== null) averages[m] = round(avg, 1);
  }
  const symptomCounts: Record<string, number> = {};
  for (const l of list) for (const s of l.symptoms) symptomCounts[s] = (symptomCounts[s] ?? 0) + 1;
  return { start, end, daysLogged: list.length, averages, counts, symptomCounts };
}

export type SeriesPoint = { date: ISODate; value: number | null };

export function dailySeries(
  logs: Record<string, DailyLog>,
  metric: Metric,
  end: ISODate,
  days: number
): SeriesPoint[] {
  return dateRange(addDays(end, -(days - 1)), end).map((date) => ({
    date,
    value: typeof logs[date]?.[metric] === 'number' ? (logs[date][metric] as number) : null,
  }));
}

export function topSymptoms(counts: Record<string, number>, limit = 5) {
  return Object.entries(counts)
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, limit)
    .map(([id, count]) => ({ id, label: symptomLabel(id), count }));
}

/** Consecutive days with a check-in, ending today or yesterday. */
export function loggingStreak(logs: Record<string, DailyLog>, today: ISODate): number {
  let day = logs[today] ? today : addDays(today, -1);
  let streak = 0;
  while (logs[day]) {
    streak++;
    day = addDays(day, -1);
  }
  return streak;
}

/* -------------------------------------------------------------------------- */
/* Week-over-week change                                                      */
/* -------------------------------------------------------------------------- */

export type MetricChange = {
  metric: Metric;
  current: number;
  previous: number;
  delta: number;
  /** Whether the direction is an improvement for this metric. */
  improved: boolean;
};

/** Minimum absolute change worth surfacing per metric. */
const CHANGE_THRESHOLD: Record<Metric, number> = {
  mood: 0.5,
  energy: 0.5,
  sleepQuality: 0.5,
  sleepHours: 0.75,
  pain: 1,
};

export function weekOverWeek(logs: Record<string, DailyLog>, today: ISODate) {
  const current = summarizeWindow(logs, addDays(today, -6), today);
  const previous = summarizeWindow(logs, addDays(today, -13), addDays(today, -7));
  const changes: MetricChange[] = [];
  for (const m of Object.keys(METRIC_LABELS) as Metric[]) {
    const c = current.averages[m];
    const p = previous.averages[m];
    if (c === undefined || p === undefined) continue;
    if ((current.counts[m] ?? 0) < MIN.changeWindow || (previous.counts[m] ?? 0) < MIN.changeWindow) continue;
    const delta = round(c - p, 1);
    if (Math.abs(delta) < CHANGE_THRESHOLD[m]) continue;
    changes.push({ metric: m, current: c, previous: p, delta, improved: HIGHER_IS_BETTER[m] ? delta > 0 : delta < 0 });
  }

  const newSymptoms = Object.keys(current.symptomCounts).filter(
    (s) => current.symptomCounts[s] >= 2 && !previous.symptomCounts[s]
  );
  return { current, previous, changes, newSymptoms };
}

/* -------------------------------------------------------------------------- */
/* Correlations                                                               */
/* -------------------------------------------------------------------------- */

export type CorrelationResult = {
  a: Metric;
  b: Metric;
  rho: number;
  n: number;
  strength: 'moderate' | 'strong';
};

const PAIRS: [Metric, Metric][] = [
  ['sleepHours', 'energy'],
  ['sleepQuality', 'energy'],
  ['sleepHours', 'mood'],
  ['sleepQuality', 'mood'],
  ['pain', 'mood'],
  ['pain', 'energy'],
  ['pain', 'sleepQuality'],
];

export function correlations(logs: DailyLog[]): CorrelationResult[] {
  const out: CorrelationResult[] = [];
  for (const [a, b] of PAIRS) {
    const paired = logs.filter((l) => typeof l[a] === 'number' && typeof l[b] === 'number');
    if (paired.length < MIN.correlationPairs) continue;
    const rho = spearman(
      paired.map((l) => l[a] as number),
      paired.map((l) => l[b] as number)
    );
    if (rho === null || Math.abs(rho) < MIN.correlationRho) continue;
    out.push({ a, b, rho: round(rho, 2), n: paired.length, strength: Math.abs(rho) >= 0.6 ? 'strong' : 'moderate' });
  }
  return out.sort((x, y) => Math.abs(y.rho) - Math.abs(x.rho));
}

/* -------------------------------------------------------------------------- */
/* Cycle-phase patterns                                                       */
/* -------------------------------------------------------------------------- */

export const PHASE_LABELS: Record<Phase, string> = {
  menstrual: 'period',
  follicular: 'follicular phase',
  fertile: 'estimated fertile window',
  luteal: 'luteal phase',
  late: 'late period',
  unknown: 'unknown phase',
};

export type PhasePattern = {
  symptom: string;
  phase: Phase;
  inPhase: number;
  phaseDays: number;
  outsidePhase: number;
  outsideDays: number;
  cycles: number;
};

export type PhaseMetricAverage = { phase: Phase; metric: Metric; average: number; n: number };

function phaseTaggedLogs(logs: DailyLog[], cycle: CycleSummary) {
  return logs.map((l) => ({
    log: l,
    phase: phaseForDate(l.date, cycle.periods, cycle.cycles, cycle.stats),
    cycleStart: [...cycle.periods].reverse().find((p) => p.start <= l.date)?.start ?? null,
  }));
}

export function phasePatterns(logs: DailyLog[], cycle: CycleSummary): PhasePattern[] {
  const tagged = phaseTaggedLogs(logs, cycle).filter((t) => t.phase !== 'unknown' && t.phase !== 'late');
  const phases: Phase[] = ['menstrual', 'follicular', 'fertile', 'luteal'];
  const symptoms = new Set(tagged.flatMap((t) => t.log.symptoms));
  const out: PhasePattern[] = [];

  for (const symptom of symptoms) {
    for (const phase of phases) {
      const inP = tagged.filter((t) => t.phase === phase);
      const outP = tagged.filter((t) => t.phase !== phase);
      const hitsIn = inP.filter((t) => t.log.symptoms.includes(symptom));
      const hitsOut = outP.filter((t) => t.log.symptoms.includes(symptom)).length;
      if (hitsIn.length < MIN.patternOccurrences || !inP.length) continue;
      const cycles = new Set(hitsIn.map((t) => t.cycleStart)).size;
      if (cycles < MIN.patternCycles) continue;
      const rateIn = hitsIn.length / inP.length;
      const rateOut = outP.length ? hitsOut / outP.length : 0;
      // Must be clearly concentrated in this phase.
      if (rateIn < 0.3 || rateIn < rateOut * 2) continue;
      out.push({
        symptom,
        phase,
        inPhase: hitsIn.length,
        phaseDays: inP.length,
        outsidePhase: hitsOut,
        outsideDays: outP.length,
        cycles,
      });
    }
  }
  return out.sort((a, b) => b.inPhase / b.phaseDays - a.inPhase / a.phaseDays);
}

export function phaseMetricAverages(logs: DailyLog[], cycle: CycleSummary, metric: Metric): PhaseMetricAverage[] {
  const tagged = phaseTaggedLogs(logs, cycle);
  const phases: Phase[] = ['menstrual', 'follicular', 'fertile', 'luteal'];
  return phases.flatMap((phase) => {
    const vals = metricValues(
      tagged.filter((t) => t.phase === phase).map((t) => t.log),
      metric
    );
    const avg = mean(vals);
    return avg === null ? [] : [{ phase, metric, average: round(avg, 1), n: vals.length }];
  });
}

/* -------------------------------------------------------------------------- */
/* Insight generation                                                         */
/* -------------------------------------------------------------------------- */

const lower = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);

function describeCorrelation(c: CorrelationResult): Insight {
  const together = c.rho > 0;
  const aL = lower(METRIC_LABELS[c.a]);
  const bL = lower(METRIC_LABELS[c.b]);
  const aHigh = c.a === 'pain' ? 'more pain' : `${c.a === 'sleepHours' ? 'more sleep' : `higher ${aL}`}`;
  const bDir = together ? 'higher' : 'lower';
  return {
    id: `corr-${c.a}-${c.b}`,
    kind: 'correlation',
    title: `${METRIC_LABELS[c.a]} and ${bL} tend to move ${together ? 'together' : 'in opposite directions'}`,
    body: `On days you logged ${aHigh}, you also tended to report ${bDir} ${bL}. This is a ${c.strength} association in your own entries — it doesn't show that one causes the other.`,
    evidence: `Spearman ρ = ${c.rho} across ${c.n} days with both values`,
    sampleSize: c.n,
    tone: 'neutral',
  };
}

function describePattern(p: PhasePattern): Insight {
  const pct = Math.round((p.inPhase / p.phaseDays) * 100);
  const outPct = p.outsideDays ? Math.round((p.outsidePhase / p.outsideDays) * 100) : 0;
  return {
    id: `pattern-${p.symptom}-${p.phase}`,
    kind: 'pattern',
    title: `${symptomLabel(p.symptom)} often shows up in your ${PHASE_LABELS[p.phase]}`,
    body: `You logged ${lower(symptomLabel(p.symptom))} on ${pct}% of days in your ${PHASE_LABELS[p.phase]}, compared with ${outPct}% at other times, across ${p.cycles} cycles. Phases are estimates, so treat this as a pattern worth watching rather than a conclusion.`,
    evidence: `${p.inPhase} of ${p.phaseDays} days in phase vs ${p.outsidePhase} of ${p.outsideDays} outside`,
    sampleSize: p.phaseDays + p.outsideDays,
    tone: 'neutral',
  };
}

function describeChange(c: MetricChange): Insight {
  const unit = c.metric === 'sleepHours' ? ' h' : c.metric === 'pain' ? '/10' : '/5';
  const up = c.delta > 0;
  return {
    id: `change-${c.metric}`,
    kind: 'change',
    title: `${METRIC_LABELS[c.metric]} ${up ? 'up' : 'down'} this week`,
    body: `Your average ${lower(METRIC_LABELS[c.metric])} was ${c.current}${unit} over the last 7 days, compared with ${c.previous}${unit} the week before.`,
    evidence: `Change of ${up ? '+' : ''}${c.delta}${unit}`,
    sampleSize: 14,
    tone: c.improved ? 'positive' : 'negative',
  };
}

const SIGNAL_TEXT: Record<string, { title: string; body: string }> = {
  'variable-length': {
    title: 'Your cycle length has varied quite a bit',
    body: 'The gap between your shortest and longest recent cycles is wider than typical reference ranges. Many things can affect this — stress, sleep, illness, training, hormonal contraception. If it continues, it may be worth mentioning to a doctor.',
  },
  frequent: {
    title: 'Your cycles have been on the shorter side',
    body: 'Your recent average cycle length is below the usual reference range. It could be worth discussing with a healthcare professional, especially if it is new for you.',
  },
  infrequent: {
    title: 'Your cycles have been on the longer side',
    body: 'Your recent average cycle length is above the usual reference range. It could be worth discussing with a healthcare professional, especially if it is new for you.',
  },
  'prolonged-bleeding': {
    title: 'A recent period lasted longer than 8 days',
    body: 'Periods lasting more than about 8 days are worth mentioning to a doctor, particularly if bleeding is heavy or you feel dizzy or tired.',
  },
  'no-recent-period': {
    title: 'No period logged in over 90 days',
    body: 'If you have not had a period in this time (and it is not expected because of pregnancy, contraception or another known reason), it is a good idea to check in with a healthcare professional. If you have simply not been logging, you can ignore this.',
  },
};

export type InsightReport = {
  insights: Insight[];
  week: ReturnType<typeof weekOverWeek>;
  correlations: CorrelationResult[];
  patterns: PhasePattern[];
  month: WindowSummary;
  /** Data quality: share of the last 30 days with a check-in. */
  coverage30: number;
};

export function generateInsights(
  logs: Record<string, DailyLog>,
  cycle: CycleSummary,
  today: ISODate
): InsightReport {
  const all = Object.values(logs)
    .filter((l) => l.date <= today)
    .sort((a, b) => (a.date < b.date ? -1 : 1));
  const recent = all.filter((l) => l.date > addDays(today, -180));

  const week = weekOverWeek(logs, today);
  const corr = correlations(recent);
  const patterns = phasePatterns(recent, cycle);
  const month = summarizeWindow(logs, addDays(today, -29), today);

  const insights: Insight[] = [];

  for (const signal of cycle.irregularity.signals) {
    const t = SIGNAL_TEXT[signal];
    if (t)
      insights.push({
        id: `signal-${signal}`,
        kind: 'signal',
        title: t.title,
        body: t.body,
        evidence:
          cycle.irregularity.variation !== null
            ? `Based on ${cycle.stats.sampleSize} recent cycles (range ${cycle.stats.shortest}–${cycle.stats.longest} days)`
            : 'Based on your logged periods',
        sampleSize: cycle.stats.sampleSize,
        tone: 'neutral',
      });
  }

  insights.push(...week.changes.map(describeChange));
  insights.push(...patterns.slice(0, 4).map(describePattern));
  insights.push(...corr.slice(0, 3).map(describeCorrelation));

  if (week.newSymptoms.length) {
    const labels = week.newSymptoms.map((s) => lower(symptomLabel(s)));
    insights.push({
      id: 'new-symptoms',
      kind: 'observation',
      title: 'New this week',
      body: `You logged ${labels.join(', ')} more than once this week, and not at all the week before.`,
      evidence: `${week.current.daysLogged} check-ins this week`,
      sampleSize: week.current.daysLogged,
      tone: 'neutral',
    });
  }

  const top = topSymptoms(month.symptomCounts, 1)[0];
  if (top && top.count >= 3) {
    insights.push({
      id: 'top-symptom-30',
      kind: 'observation',
      title: `${top.label} was your most logged symptom`,
      body: `You recorded ${lower(top.label)} on ${top.count} of the last 30 days.`,
      evidence: `${month.daysLogged} check-ins in the last 30 days`,
      sampleSize: month.daysLogged,
      tone: 'neutral',
    });
  }

  return { insights, week, correlations: corr, patterns, month, coverage30: month.daysLogged / 30 };
}
