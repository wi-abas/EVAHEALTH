/**
 * Pure state transitions for HealthData. Every UI write goes through these,
 * so validation and invariants live in one tested place.
 */

import { ageOn, isISODate, type ISODate } from '../domain/dates';
import type {
  ChatMessage,
  Consent,
  DailyLog,
  FlowLevel,
  HealthData,
  HealthNote,
  HealthProfile,
  Medication,
  Settings,
} from '../domain/types';
import {
  isEmptyLog,
  LIMITS,
  validateCycleLength,
  validateDailyLog,
  validateMedication,
  validatePeriodLength,
  type ValidationResult,
} from '../domain/validation';

export const MAX_CHAT_MESSAGES = 200;

export type OnboardingInput = {
  name?: string;
  birthDate: ISODate;
  typicalCycleLength?: number;
  typicalPeriodLength?: number;
  healthDataConsent: boolean;
  privacyAccepted: boolean;
  aiContextEnabled: boolean;
};

export function completeOnboarding(
  data: HealthData,
  input: OnboardingInput,
  today: ISODate,
  now: Date = new Date()
): ValidationResult<HealthData> {
  const errors: string[] = [];
  if (!isISODate(input.birthDate) || input.birthDate > today) errors.push('Enter a valid date of birth.');
  else if (ageOn(input.birthDate, today) < LIMITS.minimumAge)
    errors.push(`EvaHealth is for people aged ${LIMITS.minimumAge} and over.`);
  if (!input.privacyAccepted) errors.push('Please accept the privacy notice to continue.');
  if (!input.healthDataConsent) errors.push('Health data consent is required to store your entries.');
  if (input.typicalCycleLength !== undefined && !validateCycleLength(input.typicalCycleLength))
    errors.push(`Cycle length must be ${LIMITS.cycleLengthMin}–${LIMITS.cycleLengthMax} days.`);
  if (input.typicalPeriodLength !== undefined && !validatePeriodLength(input.typicalPeriodLength))
    errors.push(`Period length must be ${LIMITS.periodLengthMin}–${LIMITS.periodLengthMax} days.`);
  if (errors.length) return { ok: false, errors };

  const ts = now.toISOString();
  const name = input.name?.trim().slice(0, LIMITS.nameMaxLength) || undefined;
  return {
    ok: true,
    value: {
      ...data,
      onboardedAt: ts,
      profile: {
        ...data.profile,
        name,
        birthDate: input.birthDate,
        typicalCycleLength: input.typicalCycleLength,
        typicalPeriodLength: input.typicalPeriodLength,
      },
      consent: {
        ...data.consent,
        privacyAcceptedAt: ts,
        healthDataConsentAt: ts,
        ageConfirmed: true,
        isMinor: ageOn(input.birthDate, today) < 18,
        aiContextEnabled: input.aiContextEnabled,
        cloudAiEnabled: false,
      },
    },
  };
}

/* ---------------------------------- Cycle --------------------------------- */

export function setPeriodDay(data: HealthData, date: ISODate, flow: FlowLevel | null, today: ISODate): HealthData {
  if (!isISODate(date) || date > today) return data;
  const periodDays = { ...data.periodDays };
  if (flow === null) delete periodDays[date];
  else periodDays[date] = { date, flow };
  return { ...data, periodDays };
}

/** Log a period starting on `start` with `length` medium-flow days (stopping at today). */
export function logPeriodRange(
  data: HealthData,
  start: ISODate,
  length: number,
  today: ISODate,
  flow: FlowLevel = 'medium'
): HealthData {
  let next = data;
  for (let i = 0; i < Math.min(length, LIMITS.periodLengthMax); i++) {
    const [y, m, d] = start.split('-').map(Number);
    const date = new Date(Date.UTC(y, m - 1, d + i)).toISOString().slice(0, 10);
    if (date > today) break;
    if (!next.periodDays[date]) next = setPeriodDay(next, date, flow, today);
  }
  return next;
}

/* ---------------------------------- Logs ---------------------------------- */

export function upsertLog(
  data: HealthData,
  input: Partial<DailyLog> & { date: ISODate },
  today: ISODate,
  now: Date = new Date()
): ValidationResult<HealthData> {
  if (input.date > today) return { ok: false, errors: ['You can’t check in for a future date.'] };
  const r = validateDailyLog({ ...input, updatedAt: now.toISOString() });
  if (!r.ok) return r;
  const logs = { ...data.logs };
  if (isEmptyLog(r.value)) delete logs[input.date];
  else logs[input.date] = r.value;
  return { ok: true, value: { ...data, logs } };
}

export function deleteLog(data: HealthData, date: ISODate): HealthData {
  if (!data.logs[date]) return data;
  const logs = { ...data.logs };
  delete logs[date];
  return { ...data, logs };
}

/* --------------------------------- Profile -------------------------------- */

export function updateProfile(data: HealthData, patch: Partial<HealthProfile>): ValidationResult<HealthData> {
  const errors: string[] = [];
  if (patch.typicalCycleLength !== undefined && !validateCycleLength(patch.typicalCycleLength))
    errors.push('Cycle length is out of range.');
  if (patch.typicalPeriodLength !== undefined && !validatePeriodLength(patch.typicalPeriodLength))
    errors.push('Period length is out of range.');
  if (patch.birthDate !== undefined && !isISODate(patch.birthDate)) errors.push('Date of birth is invalid.');
  if (errors.length) return { ok: false, errors };
  const clean = (xs?: string[]) =>
    xs?.map((x) => x.trim().slice(0, LIMITS.nameMaxLength * 2)).filter(Boolean).slice(0, 30);
  const profile: HealthProfile = {
    ...data.profile,
    ...patch,
    conditions: clean(patch.conditions) ?? data.profile.conditions,
    allergies: clean(patch.allergies) ?? data.profile.allergies,
  };
  if (patch.name !== undefined) profile.name = patch.name.trim().slice(0, LIMITS.nameMaxLength) || undefined;
  return { ok: true, value: { ...data, profile } };
}

export function upsertMedication(data: HealthData, med: Partial<Medication> & { id: string }): ValidationResult<HealthData> {
  const r = validateMedication(med);
  if (!r.ok) return r;
  const exists = data.medications.some((m) => m.id === med.id);
  const medications = exists
    ? data.medications.map((m) => (m.id === med.id ? r.value : m))
    : [...data.medications, r.value];
  return { ok: true, value: { ...data, medications } };
}

export function removeMedication(data: HealthData, id: string): HealthData {
  return { ...data, medications: data.medications.filter((m) => m.id !== id) };
}

export function addNote(data: HealthData, note: HealthNote): ValidationResult<HealthData> {
  const title = note.title.trim().slice(0, LIMITS.nameMaxLength);
  const body = note.body.trim().slice(0, LIMITS.notesMaxLength);
  if (!title && !body) return { ok: false, errors: ['Write something first.'] };
  if (!isISODate(note.date)) return { ok: false, errors: ['Invalid date.'] };
  return { ok: true, value: { ...data, notes: [{ ...note, title: title || 'Note', body }, ...data.notes] } };
}

export function removeNote(data: HealthData, id: string): HealthData {
  return { ...data, notes: data.notes.filter((n) => n.id !== id) };
}

/* ------------------------------ Consent & app ----------------------------- */

export function updateConsent(data: HealthData, patch: Partial<Pick<Consent, 'aiContextEnabled' | 'cloudAiEnabled' | 'chatHistoryEnabled'>>): HealthData {
  const consent = { ...data.consent, ...patch };
  // Cloud AI depends on personal context being allowed at all.
  if (!consent.aiContextEnabled) consent.cloudAiEnabled = false;
  // Turning off history removes what is stored.
  const chat = consent.chatHistoryEnabled ? data.chat : [];
  return { ...data, consent, chat };
}

export function updateSettings(data: HealthData, patch: Partial<Settings>): HealthData {
  return { ...data, settings: { ...data.settings, ...patch } };
}

export function appendChat(data: HealthData, messages: ChatMessage[]): HealthData {
  if (!data.consent.chatHistoryEnabled) return data;
  return { ...data, chat: [...data.chat, ...messages].slice(-MAX_CHAT_MESSAGES) };
}

export function clearChat(data: HealthData): HealthData {
  return { ...data, chat: [] };
}
