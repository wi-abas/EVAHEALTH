import type { CycleSummary } from '../cycle/engine';
import type { ISODate } from '../domain/dates';
import { symptomLabel } from '../domain/symptoms';
import type { HealthData } from '../domain/types';
import { PHASE_LABELS, type InsightReport } from './engine';

export type Suggestion = {
  id: string;
  text: string;
  action: 'check-in' | 'log-flow' | 'log-period' | 'none';
};

/** Deterministic "what to track today" prompts. At most three, most useful first. */
export function todaySuggestions(
  data: HealthData,
  cycle: CycleSummary,
  report: InsightReport,
  today: ISODate
): Suggestion[] {
  const out: Suggestion[] = [];
  const log = data.logs[today];
  const next = cycle.predictions[0];

  // A period logged yesterday is very likely still ongoing today.
  const periodOngoing = cycle.inPeriod || cycle.phase.phase === 'menstrual';

  if (periodOngoing && !data.periodDays[today]) {
    out.push({ id: 'flow', text: 'Log today’s flow to keep period length accurate.', action: 'log-flow' });
  } else if (!cycle.periods.length) {
    out.push({ id: 'first-period', text: 'Log your last period so EvaHealth can estimate your cycle.', action: 'log-period' });
  } else if (next && today >= next.earliest && !periodOngoing) {
    out.push({ id: 'period-soon', text: 'Your period may start around now — log it when it does.', action: 'log-period' });
  }

  if (!log) {
    out.push({ id: 'check-in', text: 'Do a quick check-in: mood, energy and sleep.', action: 'check-in' });
  } else {
    const missing = [
      log.mood === undefined && 'mood',
      log.energy === undefined && 'energy',
      log.sleepHours === undefined && 'sleep',
    ].filter(Boolean) as string[];
    if (missing.length && missing.length < 3)
      out.push({ id: 'complete', text: `Add your ${missing.join(' and ')} to complete today.`, action: 'check-in' });
  }

  const phase = cycle.phase.phase;
  const relevant = report.patterns.find((p) => p.phase === phase && !log?.symptoms.includes(p.symptom));
  if (relevant) {
    out.push({
      id: `watch-${relevant.symptom}`,
      text: `You often log ${symptomLabel(relevant.symptom).toLowerCase()} in your ${PHASE_LABELS[phase]}. Note it if it shows up.`,
      action: 'check-in',
    });
  }

  return out.slice(0, 3);
}
