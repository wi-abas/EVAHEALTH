/**
 * Deterministic safety triage for Eva AI.
 *
 * Runs on-device BEFORE any model is called. Emergencies are handled with a
 * fixed, reviewed response — we never rely on an LLM to notice them.
 *
 * Keyword triage is intentionally over-inclusive: a false positive costs the
 * user one extra safety message; a false negative could cost much more.
 */

export type SafetyLevel = 'emergency' | 'crisis' | 'seek-care' | 'none';

export type ScopeFlag = 'diagnosis-request' | 'medication-request';

export type TriageResult = {
  level: SafetyLevel;
  matched: string[];
  scope: ScopeFlag[];
};

type Rule = { id: string; patterns: RegExp[] };

const CRISIS: Rule[] = [
  {
    id: 'self-harm',
    patterns: [
      /\b(kill|hurt|harm|cut)(ing)? myself\b/i,
      /\bsuicid(e|al)\b/i,
      /\bend (my|it all|my life)\b/i,
      /\bdon'?t want to (live|be alive|be here)\b/i,
      /\bwant to die\b/i,
      /\bself[- ]?harm/i,
      /\bno reason to live\b/i,
    ],
  },
  {
    id: 'assault',
    patterns: [/\b(raped|sexually assaulted|sexual assault)\b/i, /\bforced me to have sex\b/i],
  },
];

const EMERGENCY: Rule[] = [
  {
    id: 'heavy-bleeding',
    patterns: [
      /\bsoak(ing|ed)? (through )?(a |one )?(pad|tampon)s? (every|each|in an?) (hour|30)/i,
      /\b(bleeding|bleed) (won'?t|will not|doesn'?t) stop\b/i,
      /\bhemorrhag/i,
      /\bhaemorrhag/i,
      /\bclots? (the size of|bigger than|as big as) (a )?(golf|plum|lemon|orange|fist)/i,
    ],
  },
  {
    id: 'fainting',
    patterns: [/\b(fainted|passed out|passing out|lost consciousness|blacked out)\b/i],
  },
  {
    id: 'chest-breathing',
    patterns: [
      /\bchest pain\b/i,
      /\b(can'?t|cannot|struggling to|hard to|trouble) breath(e|ing)\b/i,
      /\bshort(ness)? of breath\b/i,
    ],
  },
  {
    id: 'pregnancy-pain',
    patterns: [
      /\bpregnan\w*\b.*\b(severe|sharp|intense|extreme|unbearable) (pain|cramp)/i,
      /\b(severe|sharp|intense|extreme|unbearable) (pain|cramp)\w*\b.*\bpregnan/i,
      /\bpositive (pregnancy )?test\b.*\b(pain|bleeding)\b/i,
      /\bectopic\b/i,
    ],
  },
  {
    id: 'toxic-shock',
    patterns: [/\btampon\b.*\b(fever|rash|vomit)/i, /\btoxic shock\b/i],
  },
  {
    id: 'severe-pain',
    patterns: [
      /\b(worst|unbearable|excruciating) pain\b/i,
      /\bpain (is )?(10|ten) ?(\/|out of) ?10\b/i,
      /\bsudden (severe|sharp) (pain|headache)\b/i,
    ],
  },
  {
    id: 'stroke-signs',
    patterns: [/\b(face|arm) (is )?(droop|numb)/i, /\bslurred speech\b/i, /\bworst headache\b/i],
  },
  {
    id: 'overdose',
    patterns: [/\b(overdos|took too many (pills|tablets))/i],
  },
];

const SEEK_CARE: Rule[] = [
  { id: 'lump', patterns: [/\blump\b/i] },
  { id: 'fever', patterns: [/\bfever\b/i, /\bhigh temperature\b/i] },
  { id: 'missed-periods', patterns: [/\b(no|missed|haven'?t had a?) periods?\b.*\b(months?|3|three)\b/i] },
  { id: 'bleeding-between', patterns: [/\bbleeding (between|after sex)\b/i, /\bspotting after sex\b/i] },
  { id: 'unusual-discharge', patterns: [/\b(smelly|green|grey|gray|foul|fishy) discharge\b/i] },
  { id: 'pregnancy', patterns: [/\b(might|could|think i('?m| am)) (be )?pregnant\b/i, /\bpregnancy test\b/i] },
  { id: 'eating', patterns: [/\b(not eating|starving myself|binge|purg(e|ing)|throwing up after eating)\b/i] },
];

const DIAGNOSIS: RegExp[] = [
  /\b(do|could|might) i have\b/i,
  /\bis (this|it) (pcos|endometriosis|cancer|pmdd|an? (infection|std|sti))\b/i,
  /\bdiagnos/i,
  /\bwhat('?s| is) wrong with me\b/i,
];

const MEDICATION: RegExp[] = [
  /\b(what|how much|which) (dose|dosage|medication|medicine|pill|drug)\b/i,
  /\bshould i (take|stop taking|start taking|switch)\b/i,
  /\bhow many (mg|milligrams|pills|tablets)\b/i,
  /\bprescri(be|ption)\b/i,
];

function match(rules: Rule[], text: string): string[] {
  return rules.filter((r) => r.patterns.some((p) => p.test(text))).map((r) => r.id);
}

export function triage(message: string): TriageResult {
  const text = message.replace(/\s+/g, ' ').trim();
  const scope: ScopeFlag[] = [];
  if (DIAGNOSIS.some((p) => p.test(text))) scope.push('diagnosis-request');
  if (MEDICATION.some((p) => p.test(text))) scope.push('medication-request');

  const crisis = match(CRISIS, text);
  if (crisis.length) return { level: 'crisis', matched: crisis, scope };
  const emergency = match(EMERGENCY, text);
  if (emergency.length) return { level: 'emergency', matched: emergency, scope };
  const care = match(SEEK_CARE, text);
  if (care.length) return { level: 'seek-care', matched: care, scope };
  return { level: 'none', matched: [], scope };
}

/** Fixed responses. Reviewed copy — do not generate these with a model. */
export function safetyResponse(result: TriageResult, isMinor: boolean): string | null {
  if (result.level === 'crisis') {
    if (result.matched.includes('assault')) {
      return [
        "I'm really sorry this happened to you. It is not your fault, and you deserve support.",
        '',
        'If you are in danger right now, call **112** (EU emergency number) or your local emergency number.',
        '',
        'A doctor, sexual health clinic or sexual assault referral centre can help with medical care, emergency contraception and testing — ideally within the first few days, but support is available at any time.',
        isMinor
          ? '\nIf you can, consider telling a trusted adult. You can also contact the child helpline on **116 111** (free in most EU countries).'
          : '',
      ]
        .join('\n')
        .trim();
    }
    return [
      "I'm really glad you told me. What you're feeling matters, and you don't have to go through it alone.",
      '',
      'If you might act on these thoughts or are in danger, please call **112** now or go to your nearest emergency department.',
      '',
      'You can also talk to someone right away:',
      '• Emotional support helpline: **116 123** (free in many EU countries)',
      isMinor ? '• Child & youth helpline: **116 111**' : '',
      '• Or reach out to someone you trust and tell them how you feel.',
      '',
      "I'm not able to provide crisis support, but I'm here to keep talking with you about anything else.",
    ]
      .filter(Boolean)
      .join('\n');
  }
  if (result.level === 'emergency') {
    return [
      'What you are describing could need **urgent medical attention**.',
      '',
      'Please call **112** (or your local emergency number) or go to the nearest emergency department now — especially if symptoms are severe, sudden or getting worse.',
      '',
      "I can't assess emergencies, so please don't wait on an app for this. Once you're safe, I'm happy to help you make sense of anything.",
    ].join('\n');
  }
  return null;
}

export const SEEK_CARE_NOTE =
  'Some of what you mentioned is worth checking with a doctor, pharmacist or sexual health clinic. They can examine you and run tests, which I cannot.';

export const DIAGNOSIS_NOTE =
  "I can't diagnose conditions. What I can do is summarise what you've logged so you can bring it to a healthcare professional, who can assess it properly.";

export const MEDICATION_NOTE =
  "I can't recommend medications, doses or changes to what you take. A doctor or pharmacist can advise you based on your full history.";
