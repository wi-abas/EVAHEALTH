import { describe, expect, it } from 'vitest';

import { isEmptyLog, validateCycleLength, validateDailyLog, validateMedication } from './validation';

describe('validateDailyLog', () => {
  it('normalises a valid log', () => {
    const r = validateDailyLog({
      date: '2026-11-20',
      mood: 4,
      sleepHours: 7.3,
      pain: 3,
      symptoms: ['cramps', 'cramps', 'fatigue'],
      notes: '  long day  ',
      updatedAt: 'x',
    });
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.value.symptoms).toEqual(['cramps', 'fatigue']);
    expect(r.value.sleepHours).toBe(7.25);
    expect(r.value.notes).toBe('long day');
  });

  it('keeps unknown symptom ids instead of dropping user data', () => {
    const r = validateDailyLog({ date: '2026-11-20', symptoms: ['custom-thing'] });
    expect(r.ok && r.value.symptoms).toEqual(['custom-thing']);
  });

  it('rejects out-of-range values', () => {
    const r = validateDailyLog({
      date: '2026-02-30',
      mood: 6 as never,
      sleepHours: 30,
      pain: 2.5,
      symptoms: [],
    });
    expect(r.ok).toBe(false);
    if (r.ok) return;
    expect(r.errors).toHaveLength(4);
  });

  it('omits blank notes', () => {
    const r = validateDailyLog({ date: '2026-11-20', symptoms: [], notes: '   ' });
    expect(r.ok && r.value.notes).toBeUndefined();
  });
});

describe('isEmptyLog', () => {
  it('detects empty logs', () => {
    expect(isEmptyLog({ date: '2026-11-20', symptoms: [], updatedAt: '' })).toBe(true);
    expect(isEmptyLog({ date: '2026-11-20', symptoms: [], pain: 0, updatedAt: '' })).toBe(false);
  });
});

describe('validateMedication', () => {
  it('requires name and kind', () => {
    const r = validateMedication({ id: '1', name: ' ' });
    expect(r.ok).toBe(false);
  });
  it('rejects end before start', () => {
    const r = validateMedication({
      id: '1',
      name: 'Iron',
      kind: 'supplement',
      startDate: '2026-05-01',
      endDate: '2026-04-01',
    });
    expect(r.ok).toBe(false);
  });
  it('accepts a valid entry', () => {
    const r = validateMedication({ id: '1', name: 'Iron', kind: 'supplement', dose: '14mg' });
    expect(r.ok).toBe(true);
  });
});

describe('validateCycleLength', () => {
  it('bounds cycle length', () => {
    expect(validateCycleLength(28)).toBe(true);
    expect(validateCycleLength(10)).toBe(false);
    expect(validateCycleLength(28.5)).toBe(false);
  });
});
