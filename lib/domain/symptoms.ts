/**
 * Symptom catalogue. IDs are stable storage keys — never rename an ID, only
 * add new ones or change labels. Unknown IDs in stored data are preserved
 * and shown with a generic label so data is never silently dropped.
 */

export type SymptomCategory = 'physical' | 'emotional' | 'skin' | 'digestive' | 'sleep';

export type SymptomDefinition = {
  id: string;
  label: string;
  category: SymptomCategory;
};

export const SYMPTOMS: readonly SymptomDefinition[] = [
  // physical
  { id: 'cramps', label: 'Cramps', category: 'physical' },
  { id: 'headache', label: 'Headache', category: 'physical' },
  { id: 'back-pain', label: 'Back pain', category: 'physical' },
  { id: 'breast-tenderness', label: 'Breast tenderness', category: 'physical' },
  { id: 'fatigue', label: 'Fatigue', category: 'physical' },
  { id: 'dizziness', label: 'Dizziness', category: 'physical' },
  { id: 'joint-pain', label: 'Joint pain', category: 'physical' },
  // emotional
  { id: 'anxious', label: 'Anxious', category: 'emotional' },
  { id: 'irritable', label: 'Irritable', category: 'emotional' },
  { id: 'low-mood', label: 'Low mood', category: 'emotional' },
  { id: 'mood-swings', label: 'Mood swings', category: 'emotional' },
  { id: 'stressed', label: 'Stressed', category: 'emotional' },
  { id: 'brain-fog', label: 'Brain fog', category: 'emotional' },
  // skin
  { id: 'acne', label: 'Acne', category: 'skin' },
  { id: 'oily-skin', label: 'Oily skin', category: 'skin' },
  { id: 'dry-skin', label: 'Dry skin', category: 'skin' },
  // digestive
  { id: 'bloating', label: 'Bloating', category: 'digestive' },
  { id: 'nausea', label: 'Nausea', category: 'digestive' },
  { id: 'cravings', label: 'Cravings', category: 'digestive' },
  { id: 'appetite-low', label: 'Low appetite', category: 'digestive' },
  { id: 'constipation', label: 'Constipation', category: 'digestive' },
  { id: 'diarrhea', label: 'Diarrhoea', category: 'digestive' },
  // sleep
  { id: 'insomnia', label: 'Trouble sleeping', category: 'sleep' },
  { id: 'night-sweats', label: 'Night sweats', category: 'sleep' },
  { id: 'vivid-dreams', label: 'Vivid dreams', category: 'sleep' },
] as const;

export const SYMPTOM_CATEGORIES: { id: SymptomCategory; label: string }[] = [
  { id: 'physical', label: 'Body' },
  { id: 'emotional', label: 'Mind' },
  { id: 'skin', label: 'Skin' },
  { id: 'digestive', label: 'Digestion' },
  { id: 'sleep', label: 'Sleep' },
];

const BY_ID = new Map(SYMPTOMS.map((s) => [s.id, s]));

export function symptomLabel(id: string): string {
  return BY_ID.get(id)?.label ?? id.replace(/-/g, ' ');
}

export function symptomsInCategory(category: SymptomCategory): SymptomDefinition[] {
  return SYMPTOMS.filter((s) => s.category === category);
}

export function isKnownSymptom(id: string): boolean {
  return BY_ID.has(id);
}

export const MOOD_LABELS: Record<number, string> = {
  1: 'Very low',
  2: 'Low',
  3: 'Okay',
  4: 'Good',
  5: 'Great',
};

export const ENERGY_LABELS: Record<number, string> = {
  1: 'Drained',
  2: 'Low',
  3: 'Steady',
  4: 'Energised',
  5: 'Peak',
};

export const SLEEP_QUALITY_LABELS: Record<number, string> = {
  1: 'Very poor',
  2: 'Poor',
  3: 'Fair',
  4: 'Good',
  5: 'Excellent',
};
