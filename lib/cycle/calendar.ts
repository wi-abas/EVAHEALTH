import { addDays, dateRange, type ISODate } from '../domain/dates';
import type { FlowLevel, PeriodDay } from '../domain/types';
import { LUTEAL_LENGTH, type CycleSummary } from './engine';

export type DayStatus = {
  logged?: FlowLevel;
  /** Inside the most likely predicted bleeding days. */
  predicted: boolean;
  /** Inside the wider uncertainty window around a predicted start. */
  possible: boolean;
  /** Inside an estimated fertile window (future/current cycles only). */
  fertile: boolean;
};

/** Precompute calendar markers for fast per-cell lookup. */
export function buildCalendarIndex(
  periodDays: Record<string, PeriodDay>,
  summary: CycleSummary,
  today: ISODate
): (date: ISODate) => DayStatus {
  const predicted = new Set<string>();
  const possible = new Set<string>();
  const fertile = new Set<string>();

  for (const pred of summary.predictions) {
    for (const d of dateRange(pred.start, addDays(pred.start, pred.periodLength - 1))) if (d > today) predicted.add(d);
    for (const d of dateRange(pred.earliest, pred.latest)) if (d > today) possible.add(d);
    const ovulation = addDays(pred.start, -LUTEAL_LENGTH);
    for (const d of dateRange(addDays(ovulation, -5), addDays(ovulation, 1))) {
      const lastEnd = summary.periods[summary.periods.length - 1]?.end;
      if (d >= today || (lastEnd && d > lastEnd)) fertile.add(d);
    }
  }

  return (date) => ({
    logged: periodDays[date]?.flow,
    predicted: !periodDays[date] && predicted.has(date),
    possible: !periodDays[date] && possible.has(date) && !predicted.has(date),
    fertile: !periodDays[date] && fertile.has(date),
  });
}
