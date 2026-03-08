import { describe, expect, it } from 'vitest';

import { summarizeCycle } from '../cycle/engine';
import { generateInsights } from '../insights/engine';
import { createEmptyData, migrate } from '../storage/schema';
import { appointmentSummary, exportJSON } from './export';

const TODAY = '2026-11-29';

describe('exportJSON', () => {
  it('produces a complete, re-importable copy', () => {
    const d = createEmptyData(new Date('2026-01-01'));
    d.periodDays['2026-11-01'] = { date: '2026-11-01', flow: 'heavy' };
    d.medications.push({ id: 'm', name: 'Iron', kind: 'supplement' });
    const parsed = JSON.parse(exportJSON(d, new Date('2026-11-29')));
    expect(parsed.exportedAt).toBe('2026-11-29T00:00:00.000Z');
    expect(migrate(parsed.data)).toEqual(migrate(d));
  });
});

describe('appointmentSummary', () => {
  it('handles an empty profile gracefully', () => {
    const d = createEmptyData();
    const cycle = summarizeCycle({}, TODAY);
    const text = appointmentSummary(d, cycle, generateInsights({}, cycle, TODAY), TODAY);
    expect(text).toContain('No periods logged.');
    expect(text).toContain('None recorded.');
    expect(text).toContain('estimates, not clinical measurements');
  });

  it('includes cycle stats, symptoms and medications', () => {
    const d = createEmptyData();
    for (const s of ['2026-09-01', '2026-09-29', '2026-10-27', '2026-11-24'])
      d.periodDays[s] = { date: s, flow: 'medium' };
    d.logs['2026-11-20'] = { date: '2026-11-20', symptoms: ['cramps'], mood: 3, updatedAt: '' };
    d.medications.push({ id: 'm', name: 'Iron', kind: 'supplement', dose: '14mg' });
    const cycle = summarizeCycle(d.periodDays, TODAY);
    const text = appointmentSummary(d, cycle, generateInsights(d.logs, cycle, TODAY), TODAY);
    expect(text).toContain('Average cycle length: 28 days');
    expect(text).toContain('Cramps: 1 day');
    expect(text).not.toContain('1 days');
    expect(text).toContain('Iron 14mg [supplement]');
  });
});
