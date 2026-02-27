/**
 * Plain-language privacy and medical notices shown in-app.
 *
 * DRAFT COPY — must be reviewed by a qualified privacy/legal professional
 * before public launch (GDPR Art. 9 & 13, national age-of-consent rules).
 */

export const PRIVACY_VERSION = '2026-11-draft';

export const PRIVACY_POINTS: { title: string; body: string }[] = [
  {
    title: 'Your data stays on this device',
    body: 'Cycle, symptom and health entries are stored only on your phone. There is no account, and nothing is uploaded unless you turn on cloud Eva AI.',
  },
  {
    title: 'You are in control',
    body: 'You can export a full copy of your data or permanently delete it at any time from Profile → Privacy.',
  },
  {
    title: 'No selling, no advertising',
    body: 'We will never sell your health data or use it for advertising.',
  },
  {
    title: 'Eva AI is opt-in for the cloud',
    body: 'By default Eva answers on your device. If you enable cloud replies, only a minimised summary for your question is sent — never your name or date of birth — and it is not stored on our servers.',
  },
];

export const HEALTH_CONSENT_TEXT =
  'I explicitly consent to EvaHealth processing health information I enter (such as periods, symptoms, mood and medications) to provide tracking and insights. I can withdraw this consent by deleting my data.';

export const MEDICAL_DISCLAIMER =
  'EvaHealth is for information and self-tracking. It does not diagnose, treat or prevent any condition, and predictions are estimates that must not be used as contraception. Always seek advice from a healthcare professional about your health.';

export const MINOR_NOTICE =
  'Because you are under 18, we keep extra protections on: cloud AI stays off unless you choose it, and Eva will point you to youth support services where relevant. It is a good idea to talk to a trusted adult or doctor about any health worries.';

export const CLOUD_AI_NOTICE =
  'When on, Eva sends your question plus a minimised summary of relevant entries (for example averages, cycle day and recent symptoms) to our secure server, which forwards it to an AI model to write a reply. Your name, date of birth and unrelated notes are never included. Messages are not stored on the server.';
