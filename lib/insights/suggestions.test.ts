import { describe, expect, it } from 'vitest';

import { summarizeCycle } from '../cycle/engine';
import { addDays } from '../domain/dates';
import type { HealthData } from '../domain/types';
import { createEmptyData } from '../storage/schema';
import { generateInsights } from './engine';
import { todaySuggestions } from './suggestions';

const TODAY = '2026-11-29';

function run(d: HealthData) {
  const cycle = summarizeCycle(d.periodDays, TODAY);
  return todaySuggestions(d, cycle, generateInsights(d.logs, cycle, TODAY), TODAY);
}

describe('todaySuggestions', () => {
  it('asks a new user to log a period and check in', () => {
    expect(run(createEmptyData()).map((s) => s.id)).toEqual(['first-period', 'check-in']);
  });

  it('asks for flow during an ongoing period', () => {
    const d = createEmptyData();
    d.periodDays[addDays(TODAY, -1)] = { date: addDays(TODAY, -1), flow: 'heavy' };
    expect(run(d)[0].id).toBe('flow');
  });

  it('asks to complete a partial check-in', () => {
    const d = createEmptyData();
    d.periodDays['2026-11-10'] = { date: '2026-11-10', flow: 'medium' };
    d.logs[TODAY] = { date: TODAY, mood: 3, symptoms: [], updatedAt: '' };
    expect(run(d).find((s) => s.id === 'complete')?.text).toBe('Add your energy and sleep to complete today.');
  });

  it('never returns more than three suggestions', () => {
    expect(run(createEmptyData()).length).toBeLessThanOrEqual(3);
  });
});
