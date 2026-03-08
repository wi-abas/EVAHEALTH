/**
 * Data export.
 *
 * - `exportJSON`: complete machine-readable copy (GDPR Art. 20 portability).
 * - `appointmentSummary`: plain-text summary a user can show a clinician.
 */

import type { CycleSummary } from '../cycle/engine';
import { addDays, formatShort, type ISODate } from '../domain/dates';
import { symptomLabel } from '../domain/symptoms';
import type { HealthData } from '../domain/types';
import { METRIC_LABELS, summarizeWindow, topSymptoms, type InsightReport, type Metric } from '../insights/engine';

export function exportJSON(data: HealthData, now: Date = new Date()): string {
  return JSON.stringify(
    {
      exportedAt: now.toISOString(),
      app: 'EvaHealth',
      note: 'Complete copy of the health data stored by EvaHealth on this device.',
      data,
    },
    null,
    2
  );
}

const dayCount = (n: number | null | undefined) => `${n} day${n === 1 ? '' : 's'}`;

const UNITS: Record<Metric, string> = { mood: '/5', energy: '/5', sleepHours: ' h', sleepQuality: '/5', pain: '/10' };

export function appointmentSummary(
  data: HealthData,
  cycle: CycleSummary,
  report: InsightReport,
  today: ISODate,
  days = 90
): string {
  const lines: string[] = [];
  const start = addDays(today, -(days - 1));
  lines.push('EVAHEALTH — HEALTH SUMMARY');
  lines.push(`Period covered: ${formatShort(start)} – ${formatShort(today)} ${today.slice(0, 4)}`);
  lines.push('Self-reported data. Cycle phases and predictions are estimates, not clinical measurements.');
  lines.push('');

  lines.push('CYCLE');
  const s = cycle.stats;
  const recentPeriods = cycle.periods.filter((p) => p.start >= start);
  if (!cycle.periods.length) lines.push('  No periods logged.');
  else {
    lines.push(`  Periods logged in period covered: ${recentPeriods.length}`);
    for (const p of recentPeriods) lines.push(`   • ${p.start} (${dayCount(p.length)})`);
    if (s.averageLength !== null)
      lines.push(
        `  Average cycle length: ${s.averageLength} days (range ${s.shortest}–${s.longest}, ${s.sampleSize} cycles)`
      );
    if (s.averagePeriodLength !== null) lines.push(`  Average period length: ${dayCount(s.averagePeriodLength)}`);
    const excluded = cycle.cycles.filter((c) => c.excluded);
    if (excluded.length) lines.push(`  Cycles excluded as possibly incomplete logs: ${excluded.length}`);
    if (cycle.irregularity.signals.length)
      lines.push(`  Flags vs reference ranges: ${cycle.irregularity.signals.join(', ')}`);
  }
  lines.push('');

  const w = summarizeWindow(data.logs, start, today);
  lines.push('DAILY CHECK-INS');
  lines.push(`  Days with a check-in: ${w.daysLogged} of ${days}`);
  for (const m of Object.keys(METRIC_LABELS) as Metric[]) {
    const v = w.averages[m];
    if (v !== undefined) lines.push(`  Average ${METRIC_LABELS[m].toLowerCase()}: ${v}${UNITS[m]} (${dayCount(w.counts[m])})`);
  }
  const top = topSymptoms(w.symptomCounts, 8);
  if (top.length) {
    lines.push('  Most frequent symptoms:');
    for (const t of top) lines.push(`   • ${t.label}: ${dayCount(t.count)}`);
  }
  lines.push('');

  if (report.patterns.length) {
    lines.push('PATTERNS NOTICED (associations, not diagnoses)');
    for (const p of report.patterns.slice(0, 5))
      lines.push(`  • ${symptomLabel(p.symptom)}: ${p.inPhase}/${p.phaseDays} days in ${p.phase} phase vs ${p.outsidePhase}/${p.outsideDays} otherwise`);
    lines.push('');
  }

  const meds = data.medications;
  lines.push('MEDICATIONS & SUPPLEMENTS');
  if (!meds.length) lines.push('  None recorded.');
  for (const m of meds)
    lines.push(
      `  • ${m.name}${m.dose ? ` ${m.dose}` : ''}${m.schedule ? `, ${m.schedule}` : ''} [${m.kind}]${
        m.startDate ? ` since ${m.startDate}` : ''
      }${m.endDate ? ` until ${m.endDate}` : ''}`
    );
  lines.push('');

  if (data.profile.conditions.length || data.profile.allergies.length) {
    lines.push('HEALTH HISTORY');
    if (data.profile.conditions.length) lines.push(`  Conditions: ${data.profile.conditions.join('; ')}`);
    if (data.profile.allergies.length) lines.push(`  Allergies: ${data.profile.allergies.join('; ')}`);
    lines.push('');
  }

  lines.push('QUESTIONS I WANT TO ASK');
  lines.push('  1.');
  lines.push('  2.');
  lines.push('  3.');
  return lines.join('\n');
}
