import { describe, expect, it } from 'vitest';

import { createEmptyData } from '../storage/schema';
import {
  appendChat,
  completeOnboarding,
  logPeriodRange,
  setPeriodDay,
  updateConsent,
  upsertLog,
  upsertMedication,
} from './mutations';

const TODAY = '2026-11-29';
const valid = {
  birthDate: '2002-03-04',
  healthDataConsent: true,
  privacyAccepted: true,
  aiContextEnabled: true,
};

describe('completeOnboarding', () => {
  it('records consent timestamps and keeps cloud AI off', () => {
    const r = completeOnboarding(createEmptyData(), valid, TODAY, new Date('2026-11-29T10:00:00Z'));
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.value.consent.healthDataConsentAt).toBe('2026-11-29T10:00:00.000Z');
    expect(r.value.consent.cloudAiEnabled).toBe(false);
    expect(r.value.consent.isMinor).toBe(false);
    expect(r.value.onboardedAt).toBeTruthy();
  });

  it('blocks users under 16', () => {
    const r = completeOnboarding(createEmptyData(), { ...valid, birthDate: '2011-01-01' }, TODAY);
    expect(r.ok).toBe(false);
  });

  it('marks 16–17 year olds as minors', () => {
    const r = completeOnboarding(createEmptyData(), { ...valid, birthDate: '2010-01-01' }, TODAY);
    expect(r.ok && r.value.consent.isMinor).toBe(true);
  });

  it('requires explicit health-data consent', () => {
    const r = completeOnboarding(createEmptyData(), { ...valid, healthDataConsent: false }, TODAY);
    expect(r.ok).toBe(false);
  });

  it('validates typical lengths', () => {
    expect(completeOnboarding(createEmptyData(), { ...valid, typicalCycleLength: 5 }, TODAY).ok).toBe(false);
  });
});

describe('period days', () => {
  it('rejects future dates', () => {
    const d = setPeriodDay(createEmptyData(), '2026-12-01', 'heavy', TODAY);
    expect(d.periodDays).toEqual({});
  });

  it('adds and removes days', () => {
    let d = setPeriodDay(createEmptyData(), '2026-11-20', 'heavy', TODAY);
    expect(d.periodDays['2026-11-20'].flow).toBe('heavy');
    d = setPeriodDay(d, '2026-11-20', null, TODAY);
    expect(d.periodDays).toEqual({});
  });

  it('logs a range without overwriting existing flow or passing today', () => {
    let d = setPeriodDay(createEmptyData(), '2026-11-27', 'heavy', TODAY);
    d = logPeriodRange(d, '2026-11-26', 5, TODAY);
    expect(Object.keys(d.periodDays).sort()).toEqual(['2026-11-26', '2026-11-27', '2026-11-28', '2026-11-29']);
    expect(d.periodDays['2026-11-27'].flow).toBe('heavy');
  });
});

describe('upsertLog', () => {
  it('removes a log that becomes empty', () => {
    let d = createEmptyData();
    const r1 = upsertLog(d, { date: TODAY, mood: 3, symptoms: [] }, TODAY);
    if (!r1.ok) throw new Error();
    d = r1.value;
    const r2 = upsertLog(d, { date: TODAY, symptoms: [] }, TODAY);
    expect(r2.ok && r2.value.logs[TODAY]).toBeUndefined();
  });

  it('rejects future check-ins', () => {
    expect(upsertLog(createEmptyData(), { date: '2026-11-30', symptoms: [] }, TODAY).ok).toBe(false);
  });
});

describe('consent', () => {
  it('disables cloud AI when personal context is turned off', () => {
    let d = createEmptyData();
    d = updateConsent(d, { cloudAiEnabled: true });
    d = updateConsent(d, { aiContextEnabled: false });
    expect(d.consent.cloudAiEnabled).toBe(false);
  });

  it('deletes stored chat when history is turned off', () => {
    let d = appendChat(createEmptyData(), [{ id: '1', role: 'user', content: 'hi', createdAt: 'x' }]);
    expect(d.chat).toHaveLength(1);
    d = updateConsent(d, { chatHistoryEnabled: false });
    expect(d.chat).toHaveLength(0);
    d = appendChat(d, [{ id: '2', role: 'user', content: 'hi', createdAt: 'x' }]);
    expect(d.chat).toHaveLength(0);
  });
});

describe('medications', () => {
  it('adds then updates by id', () => {
    const r1 = upsertMedication(createEmptyData(), { id: 'a', name: 'Iron', kind: 'supplement' });
    if (!r1.ok) throw new Error();
    const r2 = upsertMedication(r1.value, { id: 'a', name: 'Iron', kind: 'supplement', dose: '14mg' });
    expect(r2.ok && r2.value.medications).toEqual([expect.objectContaining({ id: 'a', dose: '14mg' })]);
  });
});
