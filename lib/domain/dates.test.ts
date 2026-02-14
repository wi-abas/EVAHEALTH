import { describe, expect, it } from 'vitest';

import {
  addDays,
  addMonths,
  ageOn,
  dateRange,
  daysInMonth,
  diffDays,
  isISODate,
  monthGrid,
  startOfWeek,
  today,
} from './dates';

describe('isISODate', () => {
  it('accepts valid dates', () => {
    expect(isISODate('2026-02-28')).toBe(true);
    expect(isISODate('2024-02-29')).toBe(true);
  });
  it('rejects impossible or malformed dates', () => {
    expect(isISODate('2026-02-29')).toBe(false);
    expect(isISODate('2026-13-01')).toBe(false);
    expect(isISODate('2026-1-01')).toBe(false);
    expect(isISODate('')).toBe(false);
    expect(isISODate(20260101)).toBe(false);
  });
});

describe('date arithmetic', () => {
  it('adds days across month and year boundaries', () => {
    expect(addDays('2026-12-30', 3)).toBe('2027-01-02');
    expect(addDays('2024-02-28', 1)).toBe('2024-02-29');
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
  });
  it('is unaffected by DST transitions', () => {
    // EU DST starts 2026-03-29
    expect(diffDays('2026-03-28', '2026-03-30')).toBe(2);
    expect(addDays('2026-03-28', 2)).toBe('2026-03-30');
  });
  it('computes signed differences', () => {
    expect(diffDays('2026-01-10', '2026-01-01')).toBe(-9);
  });
  it('builds inclusive ranges', () => {
    expect(dateRange('2026-01-30', '2026-02-02')).toEqual([
      '2026-01-30',
      '2026-01-31',
      '2026-02-01',
      '2026-02-02',
    ]);
    expect(dateRange('2026-02-02', '2026-01-30')).toEqual([]);
  });
  it('throws on invalid input instead of producing garbage', () => {
    expect(() => addDays('nope', 1)).toThrow();
  });
});

describe('calendar helpers', () => {
  it('finds Monday as the start of week', () => {
    expect(startOfWeek('2026-11-29')).toBe('2026-11-23'); // Sunday → previous Monday
    expect(startOfWeek('2026-11-23')).toBe('2026-11-23');
  });
  it('adds months', () => {
    expect(addMonths('2026-11-15', 2)).toBe('2027-01-01');
    expect(addMonths('2026-01-31', -1)).toBe('2025-12-01');
  });
  it('knows month lengths', () => {
    expect(daysInMonth('2024-02-10')).toBe(29);
    expect(daysInMonth('2026-04-01')).toBe(30);
  });
  it('builds a Monday-first month grid', () => {
    const grid = monthGrid('2026-11-01'); // Nov 1 2026 is a Sunday
    expect(grid[0]).toEqual([null, null, null, null, null, null, '2026-11-01']);
    expect(grid.every((w) => w.length === 7)).toBe(true);
    expect(grid.flat().filter(Boolean)).toHaveLength(30);
  });
  it('formats local today', () => {
    expect(today(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05');
  });
  it('computes age correctly around birthdays', () => {
    expect(ageOn('2010-06-15', '2026-06-14')).toBe(15);
    expect(ageOn('2010-06-15', '2026-06-15')).toBe(16);
  });
});
