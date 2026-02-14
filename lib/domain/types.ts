import type { ISODate } from './dates';

/* -------------------------------------------------------------------------- */
/* Cycle                                                                      */
/* -------------------------------------------------------------------------- */

export type FlowLevel = 'spotting' | 'light' | 'medium' | 'heavy';

/**
 * A single bleeding day. Periods are *derived* by grouping consecutive days,
 * which keeps editing simple (toggle a day) and avoids inconsistent
 * start/end pairs.
 */
export type PeriodDay = {
  date: ISODate;
  flow: FlowLevel;
};

/* -------------------------------------------------------------------------- */
/* Daily check-in                                                             */
/* -------------------------------------------------------------------------- */

/** 1 = very low … 5 = very high */
export type Scale5 = 1 | 2 | 3 | 4 | 5;

export type DailyLog = {
  date: ISODate;
  mood?: Scale5;
  energy?: Scale5;
  sleepHours?: number;
  sleepQuality?: Scale5;
  /** 0 = none … 10 = worst imaginable */
  pain?: number;
  symptoms: string[];
  notes?: string;
  updatedAt: string;
};

/* -------------------------------------------------------------------------- */
/* Health profile                                                             */
/* -------------------------------------------------------------------------- */

export type HealthProfile = {
  name?: string;
  birthDate?: ISODate;
  /** User-reported typical values, used only until enough history exists. */
  typicalCycleLength?: number;
  typicalPeriodLength?: number;
  /** Free-text conditions the user chooses to record, e.g. "PCOS (diagnosed 2024)". */
  conditions: string[];
  allergies: string[];
};

export type MedicationKind = 'medication' | 'supplement' | 'contraception';

export type Medication = {
  id: string;
  name: string;
  kind: MedicationKind;
  dose?: string;
  schedule?: string;
  startDate?: ISODate;
  endDate?: ISODate;
  notes?: string;
};

export type HealthNote = {
  id: string;
  date: ISODate;
  title: string;
  body: string;
};

/* -------------------------------------------------------------------------- */
/* Consent & privacy                                                          */
/* -------------------------------------------------------------------------- */

export type Consent = {
  /** ISO timestamp of acceptance of privacy notice + terms. */
  privacyAcceptedAt?: string;
  /** Explicit consent to process health data (GDPR Art. 9(2)(a)). */
  healthDataConsentAt?: string;
  /** User confirmed they are at least the minimum age. */
  ageConfirmed: boolean;
  /** Derived from birth date at onboarding; drives extra safeguards. */
  isMinor: boolean;
  /** Eva may read on-device health records to personalise answers. */
  aiContextEnabled: boolean;
  /** Eva may send a minimised summary to the cloud model. Off by default. */
  cloudAiEnabled: boolean;
  /** Remember chat history on this device. */
  chatHistoryEnabled: boolean;
};

/* -------------------------------------------------------------------------- */
/* Eva AI                                                                     */
/* -------------------------------------------------------------------------- */

export type ChatRole = 'user' | 'assistant';

export type ChatMessage = {
  id: string;
  role: ChatRole;
  content: string;
  createdAt: string;
  /** Short labels describing which records grounded the reply. */
  sources?: string[];
  /** Safety triage outcome attached to assistant messages. */
  safety?: 'emergency' | 'seek-care' | 'none';
  origin?: 'on-device' | 'cloud';
};

/* -------------------------------------------------------------------------- */
/* App                                                                        */
/* -------------------------------------------------------------------------- */

export type ThemePreference = 'system' | 'light' | 'dark';

export type Settings = {
  theme: ThemePreference;
};

/** Root persisted document. Bump `SCHEMA_VERSION` and add a migration when changing. */
export type HealthData = {
  schemaVersion: number;
  createdAt: string;
  onboardedAt?: string;
  profile: HealthProfile;
  consent: Consent;
  settings: Settings;
  periodDays: Record<ISODate, PeriodDay>;
  logs: Record<ISODate, DailyLog>;
  medications: Medication[];
  notes: HealthNote[];
  chat: ChatMessage[];
};
