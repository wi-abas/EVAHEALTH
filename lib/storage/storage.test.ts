import { describe, expect, it } from 'vitest';

import { BACKUP_KEY_PREFIX, HealthRepository, MemoryStorage, STORAGE_KEY } from './repository';
import { createEmptyData, migrate, SCHEMA_VERSION } from './schema';

describe('migrate', () => {
  it('upgrades v1 data to the current version', () => {
    const v1 = {
      schemaVersion: 1,
      createdAt: '2026-01-01T00:00:00.000Z',
      profile: { conditions: ['PCOS'] },
      consent: { ageConfirmed: true },
      settings: { theme: 'dark' },
      periodDays: { '2026-01-02': { date: '2026-01-02', flow: 'heavy' } },
      logs: {},
      medications: [],
      notes: [],
      chat: [],
    };
    const d = migrate(v1);
    expect(d.schemaVersion).toBe(SCHEMA_VERSION);
    expect(d.profile.allergies).toEqual([]);
    expect(d.profile.conditions).toEqual(['PCOS']);
    expect(d.consent.chatHistoryEnabled).toBe(true);
    expect(d.settings.theme).toBe('dark');
    expect(d.periodDays['2026-01-02'].flow).toBe('heavy');
  });

  it('round-trips current data unchanged', () => {
    const d = createEmptyData(new Date('2026-01-01'));
    expect(migrate(JSON.parse(JSON.stringify(d)))).toEqual(d);
  });

  it('refuses data from a newer app version', () => {
    expect(() => migrate({ schemaVersion: SCHEMA_VERSION + 1 })).toThrow(/newer app version/);
  });

  it('drops malformed records but keeps valid ones', () => {
    const d = migrate({
      schemaVersion: SCHEMA_VERSION,
      periodDays: {
        '2026-01-02': { flow: 'heavy' },
        'bad-date': { flow: 'heavy' },
        '2026-01-03': { flow: 'gushing' },
      },
      logs: {
        '2026-01-02': { mood: 4, symptoms: ['cramps'] },
        '2026-01-03': { mood: 99, symptoms: [] },
      },
      medications: [{ id: 'a', name: 'Iron', kind: 'supplement' }, { name: 'nameless-id' }],
      chat: [{ id: '1', role: 'system', content: 'x', createdAt: 'y' }],
    });
    expect(Object.keys(d.periodDays)).toEqual(['2026-01-02']);
    expect(Object.keys(d.logs)).toEqual(['2026-01-02']);
    expect(d.medications).toHaveLength(1);
    expect(d.chat).toHaveLength(0);
  });

  it('defaults cloud AI to off when unspecified (privacy by default)', () => {
    const d = migrate({ schemaVersion: SCHEMA_VERSION, consent: {} });
    expect(d.consent.cloudAiEnabled).toBe(false);
  });
});

describe('HealthRepository', () => {
  it('returns empty data on first launch', async () => {
    const repo = new HealthRepository(new MemoryStorage());
    const { data, recoveredFromError } = await repo.load();
    expect(data.schemaVersion).toBe(SCHEMA_VERSION);
    expect(recoveredFromError).toBeUndefined();
  });

  it('saves and loads', async () => {
    const storage = new MemoryStorage();
    const repo = new HealthRepository(storage);
    const d = createEmptyData();
    d.profile.name = 'Mia';
    await repo.save(d);
    expect((await repo.load()).data.profile.name).toBe('Mia');
  });

  it('backs up corrupted data instead of discarding it', async () => {
    const storage = new MemoryStorage();
    await storage.setItem(STORAGE_KEY, '{not json');
    const { data, recoveredFromError } = await new HealthRepository(storage).load();
    expect(recoveredFromError).toBeTruthy();
    expect(data.periodDays).toEqual({});
    const backups = [...storage.map.keys()].filter((k) => k.startsWith(BACKUP_KEY_PREFIX));
    expect(backups).toHaveLength(1);
    expect(storage.map.get(backups[0])).toBe('{not json');
  });

  it('wipes data', async () => {
    const storage = new MemoryStorage();
    const repo = new HealthRepository(storage);
    await repo.save(createEmptyData());
    await repo.wipe();
    expect(storage.map.has(STORAGE_KEY)).toBe(false);
  });
});
