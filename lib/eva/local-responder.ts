/**
 * On-device Eva responder.
 *
 * Deterministic, template-based answers grounded only in the structured
 * context. Used when cloud AI is disabled (the default) or unavailable.
 * It cannot hold an open conversation like a language model, and it says so,
 * but everything it states about the user is computed from their records.
 */

import { formatShort } from '../domain/dates';
import type { EvaContext, Topic } from './context';
import { DIAGNOSIS_NOTE, MEDICATION_NOTE, SEEK_CARE_NOTE, type TriageResult } from './safety';

/* -------------------------------------------------------------------------- */
/* Glossary — short, conservative educational definitions                     */
/* -------------------------------------------------------------------------- */

export const GLOSSARY: Record<string, { term: string; definition: string }> = {
  luteal: {
    term: 'Luteal phase',
    definition:
      'The part of the cycle after ovulation and before the next period. It often lasts around 12–14 days, though it varies between people. Progesterone rises during this phase, and some people notice symptoms like bloating, breast tenderness or mood changes towards its end.',
  },
  follicular: {
    term: 'Follicular phase',
    definition:
      'The part of the cycle from the first day of your period until ovulation. Its length varies more than the luteal phase, which is the main reason cycle lengths differ.',
  },
  ovulation: {
    term: 'Ovulation',
    definition:
      'When an ovary releases an egg, typically around 10–16 days before the next period. Apps — including this one — can only estimate it from period dates; tests such as LH strips or temperature tracking give more direct signs.',
  },
  fertile: {
    term: 'Fertile window',
    definition:
      'The days in a cycle when pregnancy is possible: roughly the five days before ovulation and the day after. Because ovulation is estimated, a calendar estimate must never be used as contraception.',
  },
  pms: {
    term: 'PMS (premenstrual syndrome)',
    definition:
      'Physical and emotional symptoms that appear in the days before a period and ease once it starts — for example bloating, irritability, tiredness or tender breasts. Tracking when symptoms happen is one of the most useful things to show a doctor.',
  },
  pmdd: {
    term: 'PMDD (premenstrual dysphoric disorder)',
    definition:
      'A more severe condition in which mood symptoms before a period significantly affect daily life. It is diagnosed by a healthcare professional, usually using symptom tracking over at least two cycles.',
  },
  pcos: {
    term: 'PCOS (polycystic ovary syndrome)',
    definition:
      'A common hormonal condition that can involve irregular periods, signs of higher androgen levels (like acne or extra hair growth) and particular ovary appearances on ultrasound. Only a clinician can diagnose it, typically with blood tests and an examination.',
  },
  endometriosis: {
    term: 'Endometriosis',
    definition:
      'A condition where tissue similar to the uterine lining grows outside the uterus, which can cause painful periods, pelvic pain and pain during sex. Period pain that stops you from doing everyday things is worth discussing with a doctor.',
  },
  amenorrhea: {
    term: 'Amenorrhoea',
    definition:
      'Absence of periods. Missing periods for three months or more (when not pregnant or using contraception that stops periods) is a reason to see a healthcare professional.',
  },
  dysmenorrhea: {
    term: 'Dysmenorrhoea',
    definition: 'The medical term for painful periods. Mild cramps are common; severe pain is not something you have to just put up with.',
  },
  menorrhagia: {
    term: 'Heavy menstrual bleeding (menorrhagia)',
    definition:
      'Bleeding heavy enough to affect daily life — for example needing to change protection every 1–2 hours, passing large clots, or periods lasting more than 7–8 days. It can lead to low iron, so it is worth raising with a doctor.',
  },
  cycle: {
    term: 'Menstrual cycle length',
    definition:
      'Counted from the first day of one period to the day before the next. In adults, cycles between about 24 and 38 days are considered within the usual range, and in the first years after periods start, 21–45 days is common.',
  },
};

const GLOSSARY_ALIASES: [RegExp, keyof typeof GLOSSARY][] = [
  [/\bluteal\b/i, 'luteal'],
  [/\bfollicular\b/i, 'follicular'],
  [/\bovulat/i, 'ovulation'],
  [/\bfertile( window)?\b/i, 'fertile'],
  [/\bpmdd\b/i, 'pmdd'],
  [/\bpms\b|premenstrual syndrome/i, 'pms'],
  [/\bpcos\b|polycystic/i, 'pcos'],
  [/\bendometriosis\b/i, 'endometriosis'],
  [/\bamenorr?h?o?ea\b/i, 'amenorrhea'],
  [/\bdysmenorr?h?o?ea\b/i, 'dysmenorrhea'],
  [/\bmenorrhagia\b|heavy (period|bleeding)/i, 'menorrhagia'],
  [/\bcycle length\b/i, 'cycle'],
];

export function findGlossaryTerm(question: string) {
  if (!/\b(what|meaning|mean|define|explain|is a|are)\b/i.test(question)) return null;
  const hit = GLOSSARY_ALIASES.find(([re]) => re.test(question));
  return hit ? GLOSSARY[hit[1]] : null;
}

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

function fmtDelta(label: string, cur?: number, prev?: number, unit = '') {
  if (cur === undefined) return null;
  if (prev === undefined) return `${label} averaged **${cur}${unit}** over the last 7 days.`;
  const diff = Math.round((cur - prev) * 10) / 10;
  if (Math.abs(diff) < 0.3) return `${label} has been steady at around **${cur}${unit}**.`;
  return `${label} averaged **${cur}${unit}** this week, ${diff > 0 ? 'up' : 'down'} from ${prev}${unit} the week before.`;
}

function symptomDays(ctx: EvaContext, label: string) {
  return ctx.recent?.topSymptomsLast30.find((s) => s.symptom.toLowerCase() === label.toLowerCase())?.days;
}

function phaseLine(ctx: EvaContext) {
  const c = ctx.cycle;
  if (!c || c.cycleDay === null) return null;
  if (c.daysLate) return `You're on cycle day ${c.cycleDay}, which is later than your estimated window.`;
  return `You're on **cycle day ${c.cycleDay}**, likely in your ${c.phase} (${c.phaseConfidence} confidence).`;
}

/* -------------------------------------------------------------------------- */
/* Topic responders                                                           */
/* -------------------------------------------------------------------------- */

type Part = string | null | undefined;

function energy(ctx: EvaContext): Part[] {
  const r = ctx.recent;
  const fatigue = symptomDays(ctx, 'Fatigue');
  return [
    fmtDelta('Your energy', r?.averagesLast7.Energy, r?.averagesPrev7.Energy, '/5'),
    fmtDelta('Sleep', r?.averagesLast7.Sleep, r?.averagesPrev7.Sleep, ' h'),
    fatigue ? `You logged fatigue on **${fatigue} of the last 30 days**.` : null,
    ...(ctx.patterns ?? []).filter((p) => /fatigue|brain fog/i.test(p)).map((p) => `Pattern: ${p}.`),
    ...(ctx.correlations ?? []).filter((c) => /energy/i.test(c)).map((c) => `In your entries, ${c} — an association, not proof of cause.`),
    phaseLine(ctx),
    'Tiredness has many possible causes — sleep, stress, illness, diet, iron levels, and sometimes cycle timing — and your records alone cannot tell which applies.',
    fatigue && fatigue >= 10
      ? 'Because it has come up often, it may be worth mentioning to a doctor, who can check things like iron or thyroid levels.'
      : null,
  ];
}

function sleep(ctx: EvaContext): Part[] {
  const r = ctx.recent;
  return [
    fmtDelta('Your sleep', r?.averagesLast7.Sleep, r?.averagesPrev7.Sleep, ' h'),
    fmtDelta('Sleep quality', r?.averagesLast7['Sleep quality'], r?.averagesPrev7['Sleep quality'], '/5'),
    symptomDays(ctx, 'Trouble sleeping') ? `You logged trouble sleeping on ${symptomDays(ctx, 'Trouble sleeping')} of the last 30 days.` : null,
    ...(ctx.correlations ?? []).filter((c) => /sleep/i.test(c)).map((c) => `In your entries, ${c}.`),
    ...(ctx.patterns ?? []).filter((p) => /sleep|night sweats|dreams/i.test(p)).map((p) => `Pattern: ${p}.`),
    'Some people notice sleep changes in the days before their period. General habits that help many people: a consistent wake time, daylight in the morning, and less caffeine later in the day.',
  ];
}

function mood(ctx: EvaContext): Part[] {
  const r = ctx.recent;
  const moodSymptoms = (r?.topSymptomsLast30 ?? []).filter((s) =>
    /anxious|irritable|low mood|mood swings|stressed/i.test(s.symptom)
  );
  return [
    fmtDelta('Your mood', r?.averagesLast7.Mood, r?.averagesPrev7.Mood, '/5'),
    moodSymptoms.length
      ? `In the last 30 days you logged ${moodSymptoms.map((s) => `${s.symptom.toLowerCase()} (${s.days} days)`).join(', ')}.`
      : null,
    ...(ctx.patterns ?? []).filter((p) => /anxious|irritable|low mood|mood swings|stressed/i.test(p)).map((p) => `Pattern: ${p}.`),
    ...(ctx.correlations ?? []).filter((c) => /mood/i.test(c)).map((c) => `In your entries, ${c}.`),
    phaseLine(ctx),
    'If low mood lasts more than two weeks, or regularly gets in the way of daily life, please talk to a doctor or someone you trust — support really does help.',
  ];
}

function pain(ctx: EvaContext): Part[] {
  const r = ctx.recent;
  const cramps = symptomDays(ctx, 'Cramps');
  return [
    fmtDelta('Your pain score', r?.averagesLast7.Pain, r?.averagesPrev7.Pain, '/10'),
    cramps ? `You logged cramps on ${cramps} of the last 30 days.` : null,
    ...(ctx.patterns ?? []).filter((p) => /cramps|headache|back pain|tenderness/i.test(p)).map((p) => `Pattern: ${p}.`),
    'Period pain that stops you from going to school, work or doing everyday things is not something you need to put up with — a doctor can help find the cause and options.',
  ];
}

function cycle(ctx: EvaContext): Part[] {
  const c = ctx.cycle;
  if (!c) return ['You have not logged any periods yet. Once you log a couple, I can show your cycle length and estimate your next period.'];
  const parts: Part[] = [phaseLine(ctx)];
  if (c.averageLength !== null)
    parts.push(
      `Across ${c.cyclesTracked} tracked cycles your average length is **${c.averageLength} days**${
        c.lengthVariabilityDays !== null ? `, varying by ${c.lengthVariabilityDays} days` : ''
      }.`
    );
  else if (c.estimateSource !== 'history')
    parts.push('Estimates are based on your typical cycle length until you have logged at least two cycles.');
  if (c.nextPeriod)
    parts.push(
      c.daysLate
        ? `Your period is ${c.daysLate} day${c.daysLate === 1 ? '' : 's'} past the estimated window. Late periods are common and can be caused by stress, illness, travel or changes in routine — if there is any chance of pregnancy, a test can help.`
        : `Your next period is most likely around **${formatShort(c.nextPeriod.mostLikely)}** (window ${c.nextPeriod.window}, ${c.nextPeriod.confidence} confidence).`
    );
  if (c.signals.length)
    parts.push('Some of your recent cycle data falls outside typical reference ranges — see the Insights tab. It may be worth bringing up with a doctor.');
  parts.push('These are estimates from your logged dates, not medical measurements, and they should never be used as contraception.');
  return parts;
}

function bySymptomGroup(ctx: EvaContext, re: RegExp, label: string): Part[] {
  const items = (ctx.recent?.topSymptomsLast30 ?? []).filter((s) => re.test(s.symptom));
  return [
    items.length
      ? `In the last 30 days you logged ${items.map((s) => `${s.symptom.toLowerCase()} on ${s.days} days`).join(', ')}.`
      : `I don't see ${label} symptoms in your last 30 days of check-ins.`,
    ...(ctx.patterns ?? []).filter((p) => re.test(p)).map((p) => `Pattern: ${p}.`),
  ];
}

function summary(ctx: EvaContext): Part[] {
  const r = ctx.recent;
  if (!r && !ctx.cycle) return ['There is not much logged yet. A few days of check-ins will give me something to summarise.'];
  const avg = r?.averagesLast7 ?? {};
  const metrics = Object.entries(avg).map(([k, v]) => `${k.toLowerCase()} ${v}`);
  return [
    phaseLine(ctx),
    r ? `You checked in on ${r.daysLoggedLast14} of the last 14 days.` : null,
    metrics.length ? `7-day averages: ${metrics.join(', ')}.` : null,
    r?.topSymptomsLast30.length
      ? `Most logged symptoms (30 days): ${r.topSymptomsLast30.map((s) => `${s.symptom.toLowerCase()} (${s.days})`).join(', ')}.`
      : null,
    ...(ctx.insights ?? []).slice(0, 3).map((i) => `• ${i.title}`),
    'You can export a summary for an appointment from Profile → Export.',
  ];
}

const RESPONDERS: Partial<Record<Topic, (ctx: EvaContext) => Part[]>> = {
  energy,
  sleep,
  mood,
  pain,
  cycle,
  skin: (c) => bySymptomGroup(c, /acne|oily|dry skin/i, 'skin'),
  digestion: (c) => bySymptomGroup(c, /bloat|nausea|craving|appetite|constipation|diarrh/i, 'digestive'),
  medication: (c) => [
    c.medications?.length ? `You have recorded: ${c.medications.join(', ')}.` : 'You have not recorded any medications.',
    'Hormonal contraception changes how cycles work, so cycle-phase estimates may not apply while you use it.',
  ],
  summary,
};

/* -------------------------------------------------------------------------- */
/* Entry point                                                                */
/* -------------------------------------------------------------------------- */

export function respondLocally(question: string, ctx: EvaContext, triageResult: TriageResult): string {
  const out: string[] = [];

  if (triageResult.scope.includes('diagnosis-request')) out.push(DIAGNOSIS_NOTE);
  if (triageResult.scope.includes('medication-request')) out.push(MEDICATION_NOTE);

  const term = findGlossaryTerm(question);
  if (term) out.push(`**${term.term}** — ${term.definition}`);

  if (!ctx.personalised) {
    if (!term)
      out.push(
        "Personal context is turned off, so I can't look at your entries. You can enable it in Profile → Privacy, or ask me what a health term means."
      );
  } else if (!term || ctx.topics.some((t) => t !== 'summary' && t !== 'cycle')) {
    const seen = new Set<string>();
    for (const topic of ctx.topics.slice(0, 2)) {
      for (const part of RESPONDERS[topic]?.(ctx) ?? []) {
        if (part && !seen.has(part)) {
          seen.add(part);
          out.push(part);
        }
      }
    }
  }

  if (triageResult.level === 'seek-care') out.push(SEEK_CARE_NOTE);
  if (!out.length) out.push("I'm not sure I understood. Try asking about your energy, sleep, mood, pain, cycle or a health term.");
  return out.join('\n\n');
}
