import { describe, expect, it } from 'vitest';

import { plural } from './plural';

describe('plural', () => {
  it('handles singular, plural, zero and custom forms', () => {
    expect(plural(1, 'day')).toBe('1 day');
    expect(plural(0, 'day')).toBe('0 days');
    expect(plural(3, 'check-in')).toBe('3 check-ins');
    expect(plural(2, 'person', 'people')).toBe('2 people');
  });
});
