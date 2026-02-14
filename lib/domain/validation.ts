import { isISODate, type ISODate } from './dates';
import type { DailyLog, FlowLevel, Medication, MedicationKind, Scale5 } from './types';

export type ValidationResult<T> = { ok: true; value: T } | { ok: false; errors: string[] };

const FLOWS: FlowLevel[] = ['spotting', 'light', 'medium', 'heavy'];
const MED_KINDS: MedicationKind[] = ['medication', 'supplement', 'contraception'];

export const LIMITS = {
  notesMaxLength: 2000,
  nameMaxLength: 80,
  sleepHoursMax: 24,
  painMax: 10,
  symptomsMax: 40,
  cycleLengthMin: 15,
  cycleLengthMax: 90,
  periodLengthMin: 1,
  periodLengthMax: 15,
  minimumAge: 16,
} as const;

export function isFlowLevel(v: unknown): v is FlowLevel {
  return typeof v === 'string' && (FLOWS as string[]).includes(v);
}

export function isScale5(v: unknown): v is Scale5 {
  return typeof v === 'number' && Number.isInteger(v) && v >= 1 && v <= 5;
}

function trimOrUndefined(v: unknown, max: number): string | undefined {
  if (typeof v !== 'string') return undefined;
  const t = v.trim();
  return t ? t.slice(0, max) : undefined;
}

/** Validate and normalise a daily check-in. Unknown symptom IDs are kept. */
export function validateDailyLog(input: Partial<DailyLog> & { date: unknown }): ValidationResult<DailyLog> {
  const errors: string[] = [];
  if (!isISODate(input.date)) errors.push('A valid date is required.');

  if (input.mood !== undefined && !isScale5(input.mood)) errors.push('Mood must be between 1 and 5.');
  if (input.energy !== undefined && !isScale5(input.energy)) errors.push('Energy must be between 1 and 5.');
  if (input.sleepQuality !== undefined && !isScale5(input.sleepQuality))
    errors.push('Sleep quality must be between 1 and 5.');

  if (input.sleepHours !== undefined) {
    const h = input.sleepHours;
    if (typeof h !== 'number' || !Number.isFinite(h) || h < 0 || h > LIMITS.sleepHoursMax)
      errors.push('Sleep hours must be between 0 and 24.');
  }
  if (input.pain !== undefined) {
    const p = input.pain;
    if (typeof p !== 'number' || !Number.isInteger(p) || p < 0 || p > LIMITS.painMax)
      errors.push('Pain must be a whole number from 0 to 10.');
  }

  const symptoms = Array.isArray(input.symptoms)
    ? [...new Set(input.symptoms.filter((s): s is string => typeof s === 'string' && s.length > 0))]
    : [];
  if (symptoms.length > LIMITS.symptomsMax) errors.push('Too many symptoms selected.');

  if (errors.length) return { ok: false, errors };

  const log: DailyLog = {
    date: input.date as ISODate,
    symptoms,
    updatedAt: input.updatedAt ?? new Date().toISOString(),
  };
  if (input.mood !== undefined) log.mood = input.mood;
  if (input.energy !== undefined) log.energy = input.energy;
  if (input.sleepQuality !== undefined) log.sleepQuality = input.sleepQuality;
  if (input.sleepHours !== undefined) log.sleepHours = Math.round(input.sleepHours * 4) / 4;
  if (input.pain !== undefined) log.pain = input.pain;
  const notes = trimOrUndefined(input.notes, LIMITS.notesMaxLength);
  if (notes) log.notes = notes;
  return { ok: true, value: log };
}

/** True when a log carries no information and can be deleted. */
export function isEmptyLog(log: DailyLog): boolean {
  return (
    log.mood === undefined &&
    log.energy === undefined &&
    log.sleepHours === undefined &&
    log.sleepQuality === undefined &&
    log.pain === undefined &&
    log.symptoms.length === 0 &&
    !log.notes
  );
}

export function validateMedication(input: Partial<Medication>): ValidationResult<Medication> {
  const errors: string[] = [];
  const name = trimOrUndefined(input.name, LIMITS.nameMaxLength);
  if (!name) errors.push('Name is required.');
  if (!input.kind || !MED_KINDS.includes(input.kind)) errors.push('Choose a type.');
  if (input.startDate && !isISODate(input.startDate)) errors.push('Start date is invalid.');
  if (input.endDate && !isISODate(input.endDate)) errors.push('End date is invalid.');
  if (input.startDate && input.endDate && input.endDate < input.startDate)
    errors.push('End date must be after start date.');
  if (!input.id) errors.push('Missing id.');
  if (errors.length) return { ok: false, errors };
  return {
    ok: true,
    value: {
      id: input.id!,
      name: name!,
      kind: input.kind!,
      dose: trimOrUndefined(input.dose, LIMITS.nameMaxLength),
      schedule: trimOrUndefined(input.schedule, LIMITS.nameMaxLength),
      startDate: input.startDate,
      endDate: input.endDate,
      notes: trimOrUndefined(input.notes, LIMITS.notesMaxLength),
    },
  };
}

export function validateCycleLength(n: unknown): n is number {
  return (
    typeof n === 'number' &&
    Number.isInteger(n) &&
    n >= LIMITS.cycleLengthMin &&
    n <= LIMITS.cycleLengthMax
  );
}

export function validatePeriodLength(n: unknown): n is number {
  return (
    typeof n === 'number' &&
    Number.isInteger(n) &&
    n >= LIMITS.periodLengthMin &&
    n <= LIMITS.periodLengthMax
  );
}
