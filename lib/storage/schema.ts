/**
 * Persisted schema, migrations and sanitisation.
 *
 * Rules:
 * - Bump SCHEMA_VERSION whenever the shape of HealthData changes.
 * - Add a migration from the previous version. Migrations are pure and tested.
 * - `sanitize` runs after migration and drops malformed records instead of
 *   letting a single bad entry crash the app.
 */

import { isISODate } from '../domain/dates';
import type { ChatMessage, HealthData, HealthNote, Medication, PeriodDay } from '../domain/types';
import { isFlowLevel, validateDailyLog, validateMedication } from '../domain/validation';

export const SCHEMA_VERSION = 2;

export function createEmptyData(now: Date = new Date()): HealthData {
  return {
    schemaVersion: SCHEMA_VERSION,
    createdAt: now.toISOString(),
    profile: { conditions: [], allergies: [] },
    consent: {
      ageConfirmed: false,
      isMinor: false,
      aiContextEnabled: true,
      cloudAiEnabled: false,
      chatHistoryEnabled: true,
    },
    settings: { theme: 'system' },
    periodDays: {},
    logs: {},
    medications: [],
    notes: [],
    chat: [],
  };
}

type AnyRecord = Record<string, any>;
type Migration = (data: AnyRecord) => AnyRecord;

/**
 * `MIGRATIONS[n]` upgrades data from version n to n + 1.
 */
export const MIGRATIONS: Record<number, Migration> = {
  // v1 → v2: introduce allergies and chat history preference.
  1: (d) => ({
    ...d,
    profile: { ...d.profile, allergies: d.profile?.allergies ?? [] },
    consent: { ...d.consent, chatHistoryEnabled: d.consent?.chatHistoryEnabled ?? true },
    schemaVersion: 2,
  }),
};

export class SchemaError extends Error {}

export function migrate(raw: unknown): HealthData {
  if (!raw || typeof raw !== 'object') throw new SchemaError('Stored data is not an object.');
  let data = raw as AnyRecord;
  let version = typeof data.schemaVersion === 'number' ? data.schemaVersion : 1;
  if (version > SCHEMA_VERSION) {
    throw new SchemaError(
      `Stored data is from a newer app version (v${version}). Update the app to read it.`
    );
  }
  while (version < SCHEMA_VERSION) {
    const step = MIGRATIONS[version];
    if (!step) throw new SchemaError(`No migration from v${version}.`);
    data = step(data);
    version = data.schemaVersion;
  }
  return sanitize(data);
}

const isObj = (v: unknown): v is AnyRecord => !!v && typeof v === 'object' && !Array.isArray(v);
const strArray = (v: unknown) =>
  Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [];

export function sanitize(d: AnyRecord): HealthData {
  const base = createEmptyData();

  const periodDays: Record<string, PeriodDay> = {};
  if (isObj(d.periodDays)) {
    for (const [date, v] of Object.entries(d.periodDays)) {
      if (isISODate(date) && isObj(v) && isFlowLevel(v.flow)) periodDays[date] = { date, flow: v.flow };
    }
  }

  const logs: HealthData['logs'] = {};
  if (isObj(d.logs)) {
    for (const [date, v] of Object.entries(d.logs)) {
      if (!isObj(v)) continue;
      const r = validateDailyLog({ ...v, date });
      if (r.ok) logs[date] = r.value;
    }
  }

  const medications: Medication[] = Array.isArray(d.medications)
    ? d.medications.flatMap((m: unknown) => {
        if (!isObj(m)) return [];
        const r = validateMedication(m);
        return r.ok ? [r.value] : [];
      })
    : [];

  const notes: HealthNote[] = Array.isArray(d.notes)
    ? d.notes.filter(
        (n: unknown): n is HealthNote =>
          isObj(n) && typeof n.id === 'string' && isISODate(n.date) && typeof n.title === 'string' && typeof n.body === 'string'
      )
    : [];

  const chat: ChatMessage[] = Array.isArray(d.chat)
    ? d.chat.filter(
        (m: unknown): m is ChatMessage =>
          isObj(m) &&
          typeof m.id === 'string' &&
          (m.role === 'user' || m.role === 'assistant') &&
          typeof m.content === 'string' &&
          typeof m.createdAt === 'string'
      )
    : [];

  const p = isObj(d.profile) ? d.profile : {};
  const c = isObj(d.consent) ? d.consent : {};
  const s = isObj(d.settings) ? d.settings : {};

  return {
    schemaVersion: SCHEMA_VERSION,
    createdAt: typeof d.createdAt === 'string' ? d.createdAt : base.createdAt,
    onboardedAt: typeof d.onboardedAt === 'string' ? d.onboardedAt : undefined,
    profile: {
      name: typeof p.name === 'string' ? p.name : undefined,
      birthDate: isISODate(p.birthDate) ? p.birthDate : undefined,
      typicalCycleLength: typeof p.typicalCycleLength === 'number' ? p.typicalCycleLength : undefined,
      typicalPeriodLength: typeof p.typicalPeriodLength === 'number' ? p.typicalPeriodLength : undefined,
      conditions: strArray(p.conditions),
      allergies: strArray(p.allergies),
    },
    consent: {
      privacyAcceptedAt: typeof c.privacyAcceptedAt === 'string' ? c.privacyAcceptedAt : undefined,
      healthDataConsentAt: typeof c.healthDataConsentAt === 'string' ? c.healthDataConsentAt : undefined,
      ageConfirmed: c.ageConfirmed === true,
      isMinor: c.isMinor === true,
      aiContextEnabled: c.aiContextEnabled !== false,
      cloudAiEnabled: c.cloudAiEnabled === true,
      chatHistoryEnabled: c.chatHistoryEnabled !== false,
    },
    settings: {
      theme: s.theme === 'light' || s.theme === 'dark' ? s.theme : 'system',
    },
    periodDays,
    logs,
    medications,
    notes,
    chat,
  };
}
