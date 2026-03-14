/**
 * Builds the structured, minimised health context Eva reasons over.
 *
 * Principles:
 * - Respect consent: if `aiContextEnabled` is false, no personal data at all.
 * - Data minimisation: no name, no birth date (age band only), no free-text
 *   notes unless the question explicitly refers to them.
 * - Retrieval is topical: only metrics/symptoms relevant to the question are
 *   expanded into day-level detail.
 * - Everything sent is derived from deterministic engines, so the model
 *   interprets numbers rather than computing them.
 */

import type { CycleSummary } from '../cycle/engine';
import { addDays, ageOn, formatShort, type ISODate } from '../domain/dates';
import { symptomLabel } from '../domain/symptoms';
import { plural } from '../ui/plural';
import type { HealthData } from '../domain/types';
import {
  METRIC_LABELS,
  PHASE_LABELS,
  type InsightReport,
  type Metric,
  topSymptoms,
} from '../insights/engine';

export type Topic =
  | 'energy'
  | 'sleep'
  | 'mood'
  | 'pain'
  | 'cycle'
  | 'skin'
  | 'digestion'
  | 'medication'
  | 'summary';

const TOPIC_PATTERNS: Record<Topic, RegExp> = {
  energy: /\b(tired|fatigue|exhaust|energy|drained|sleepy|lethargic|weak)\w*/i,
  sleep: /\b(sleep|insomnia|rest|night|wake|waking|dream)\w*/i,
  // Deliberately excludes generic words like "feel" or "low": "feeling tired" is an energy question.
  mood: /\b(mood|sad|anxious|anxiety|depress|irritab|angry|emotional|stress|cry|crying|happy|low mood|down)\w*/i,
  pain: /\b(pain|cramp|ache|hurt|headache|migraine|sore|tender)\w*/i,
  // "late"/"early" must be whole words: "lately" is not a cycle question.
  cycle: /\b(period|cycle|ovulat|fertile|bleed|spotting|phase|pms|luteal|follicular|menstrua)\w*|\b(late|early)\b/i,
  skin: /\b(acne|skin|spots|pimple|breakout|oily|dry skin)\w*/i,
  digestion: /\b(bloat|nausea|appetite|craving|stomach|digest|constipat|diarrh)\w*/i,
  medication: /\b(medication|medicine|pill|supplement|contracepti|iud|implant|dose)\w*/i,
  summary: /\b(summar|overview|recap|how have i been|appointment|doctor|report|week|month|lately|recently)\w*/i,
};

const TOPIC_METRICS: Partial<Record<Topic, Metric[]>> = {
  energy: ['energy', 'sleepHours', 'sleepQuality'],
  sleep: ['sleepHours', 'sleepQuality', 'energy'],
  mood: ['mood', 'energy', 'sleepQuality'],
  pain: ['pain'],
  summary: ['mood', 'energy', 'sleepHours', 'pain'],
};

const TOPIC_SYMPTOMS: Partial<Record<Topic, string[]>> = {
  energy: ['fatigue', 'brain-fog', 'dizziness'],
  sleep: ['insomnia', 'night-sweats', 'vivid-dreams', 'fatigue'],
  mood: ['anxious', 'irritable', 'low-mood', 'mood-swings', 'stressed'],
  pain: ['cramps', 'headache', 'back-pain', 'breast-tenderness', 'joint-pain'],
  skin: ['acne', 'oily-skin', 'dry-skin'],
  digestion: ['bloating', 'nausea', 'cravings', 'appetite-low', 'constipation', 'diarrhea'],
};

export function detectTopics(question: string): Topic[] {
  const topics = (Object.keys(TOPIC_PATTERNS) as Topic[]).filter((t) => TOPIC_PATTERNS[t].test(question));
  return topics.length ? topics : ['summary'];
}

export type EvaContext = {
  /** False when the user has turned off personal context. */
  personalised: boolean;
  today: ISODate;
  topics: Topic[];
  ageBand?: '16-17' | '18-24' | '25-30' | '31+';
  cycle?: {
    cycleDay: number | null;
    phase: string;
    phaseConfidence: string;
    inPeriod: boolean;
    averageLength: number | null;
    lengthVariabilityDays: number | null;
    cyclesTracked: number;
    estimateSource: string;
    nextPeriod?: { mostLikely: string; window: string; confidence: string };
    daysLate?: number;
    signals: string[];
  };
  recent?: {
    daysLoggedLast14: number;
    averagesLast7: Record<string, number>;
    averagesPrev7: Record<string, number>;
    topSymptomsLast30: { symptom: string; days: number }[];
  };
  relevantDays?: { date: string; phase?: string; values: Record<string, number | string> }[];
  patterns?: string[];
  correlations?: string[];
  insights?: { kind: string; title: string; evidence: string }[];
  medications?: string[];
  conditions?: string[];
  /** Short labels shown under Eva's reply so users see what grounded it. */
  sources: string[];
};

function ageBand(age: number): EvaContext['ageBand'] {
  if (age < 18) return '16-17';
  if (age < 25) return '18-24';
  if (age <= 30) return '25-30';
  return '31+';
}

const named = (avgs: Partial<Record<Metric, number>>) =>
  Object.fromEntries(Object.entries(avgs).map(([k, v]) => [METRIC_LABELS[k as Metric], v as number]));

export function buildEvaContext(
  data: HealthData,
  cycle: CycleSummary,
  report: InsightReport,
  question: string,
  today: ISODate
): EvaContext {
  const topics = detectTopics(question);
  if (!data.consent.aiContextEnabled) {
    return { personalised: false, today, topics, sources: [] };
  }

  const sources = new Set<string>();
  const ctx: EvaContext = { personalised: true, today, topics, sources: [] };

  if (data.profile.birthDate) ctx.ageBand = ageBand(ageOn(data.profile.birthDate, today));

  // Cycle — always included; it is the core frame of reference.
  if (cycle.periods.length || data.profile.typicalCycleLength) {
    const next = cycle.predictions[0];
    ctx.cycle = {
      cycleDay: cycle.phase.cycleDay,
      phase: PHASE_LABELS[cycle.phase.phase],
      phaseConfidence: cycle.phase.confidence,
      inPeriod: cycle.inPeriod,
      averageLength: cycle.stats.averageLength,
      lengthVariabilityDays: cycle.irregularity.variation,
      cyclesTracked: cycle.stats.sampleSize,
      estimateSource: cycle.stats.source,
      signals: cycle.irregularity.signals,
    };
    if (next) {
      ctx.cycle.nextPeriod = {
        mostLikely: next.start,
        window: `${formatShort(next.earliest)} – ${formatShort(next.latest)}`,
        confidence: next.confidence,
      };
    }
    if (cycle.phase.daysLate) ctx.cycle.daysLate = cycle.phase.daysLate;
    sources.add(plural(cycle.periods.length, 'logged period'));
  }

  const last14 = Object.values(data.logs).filter((l) => l.date > addDays(today, -14) && l.date <= today);
  if (last14.length || report.month.daysLogged) {
    ctx.recent = {
      daysLoggedLast14: last14.length,
      averagesLast7: named(report.week.current.averages),
      averagesPrev7: named(report.week.previous.averages),
      topSymptomsLast30: topSymptoms(report.month.symptomCounts, 5).map((s) => ({
        symptom: s.label,
        days: s.count,
      })),
    };
    sources.add(`${plural(report.month.daysLogged, 'check-in')} (30 days)`);
  }

  // Topical retrieval of day-level entries (max 14 days).
  const metrics = new Set(topics.flatMap((t) => TOPIC_METRICS[t] ?? []));
  const symptoms = new Set(topics.flatMap((t) => TOPIC_SYMPTOMS[t] ?? []));
  const wantsNotes = /\b(note|wrote|journal)\w*/i.test(question);
  if (metrics.size || symptoms.size || wantsNotes) {
    const days = Object.values(data.logs)
      .filter((l) => l.date > addDays(today, -21) && l.date <= today)
      .sort((a, b) => (a.date < b.date ? 1 : -1))
      .map((l) => {
        const values: Record<string, number | string> = {};
        for (const m of metrics) if (typeof l[m] === 'number') values[METRIC_LABELS[m]] = l[m] as number;
        const s = l.symptoms.filter((x) => symptoms.has(x)).map(symptomLabel);
        if (s.length) values.symptoms = s.join(', ');
        if (wantsNotes && l.notes) values.note = l.notes.slice(0, 280);
        return { date: l.date, values };
      })
      .filter((d) => Object.keys(d.values).length)
      .slice(0, 14);
    if (days.length) {
      ctx.relevantDays = days;
      sources.add(plural(days.length, 'relevant day'));
    }
  }

  const relevantPatterns = report.patterns.filter(
    (p) => !symptoms.size || symptoms.has(p.symptom) || topics.includes('cycle') || topics.includes('summary')
  );
  if (relevantPatterns.length) {
    ctx.patterns = relevantPatterns.slice(0, 4).map(
      (p) =>
        `${symptomLabel(p.symptom)} logged on ${p.inPhase}/${p.phaseDays} days in ${PHASE_LABELS[p.phase]} vs ${p.outsidePhase}/${p.outsideDays} at other times (${p.cycles} cycles)`
    );
    sources.add('cycle-phase patterns');
  }

  const relevantCorr = report.correlations.filter((c) => !metrics.size || metrics.has(c.a) || metrics.has(c.b));
  if (relevantCorr.length) {
    ctx.correlations = relevantCorr.map(
      (c) => `${METRIC_LABELS[c.a]} vs ${METRIC_LABELS[c.b]}: Spearman rho ${c.rho} (n=${c.n}, ${c.strength})`
    );
    sources.add('correlations');
  }

  if (report.insights.length) {
    ctx.insights = report.insights.slice(0, 6).map((i) => ({ kind: i.kind, title: i.title, evidence: i.evidence }));
  }

  const activeMeds = data.medications.filter((m) => !m.endDate || m.endDate >= today);
  if (activeMeds.length && (topics.includes('medication') || topics.includes('cycle') || topics.includes('summary'))) {
    ctx.medications = activeMeds.map((m) => `${m.name} (${m.kind})`);
    sources.add('medications');
  }
  if (data.profile.conditions.length) {
    ctx.conditions = data.profile.conditions.slice(0, 10);
    sources.add('health profile');
  }

  ctx.sources = [...sources];
  return ctx;
}
