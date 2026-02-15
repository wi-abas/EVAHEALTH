import type { HealthData } from '../domain/types';
import { createEmptyData, migrate, SchemaError } from './schema';

/** Minimal key-value interface so storage can be swapped (AsyncStorage, SQLCipher, memory). */
export interface StorageAdapter {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
  removeItem(key: string): Promise<void>;
}

export const STORAGE_KEY = 'evahealth.data';
export const BACKUP_KEY_PREFIX = 'evahealth.corrupt-backup.';

export type LoadResult = {
  data: HealthData;
  /** Set when stored data could not be read and a backup was made. */
  recoveredFromError?: string;
};

export class HealthRepository {
  constructor(private readonly storage: StorageAdapter) {}

  async load(): Promise<LoadResult> {
    const raw = await this.storage.getItem(STORAGE_KEY);
    if (raw === null) return { data: createEmptyData() };

    try {
      const data = migrate(JSON.parse(raw));
      return { data };
    } catch (e) {
      // Never silently destroy user data: keep the raw payload aside.
      if (e instanceof SchemaError && /newer app version/.test(e.message)) throw e;
      await this.storage.setItem(`${BACKUP_KEY_PREFIX}${Date.now()}`, raw);
      return {
        data: createEmptyData(),
        recoveredFromError: e instanceof Error ? e.message : 'Unknown error',
      };
    }
  }

  async save(data: HealthData): Promise<void> {
    await this.storage.setItem(STORAGE_KEY, JSON.stringify(data));
  }

  /** Permanently remove all health data from this device. */
  async wipe(): Promise<void> {
    await this.storage.removeItem(STORAGE_KEY);
  }
}

/** In-memory adapter for tests and previews. */
export class MemoryStorage implements StorageAdapter {
  readonly map = new Map<string, string>();
  async getItem(key: string) {
    return this.map.get(key) ?? null;
  }
  async setItem(key: string, value: string) {
    this.map.set(key, value);
  }
  async removeItem(key: string) {
    this.map.delete(key);
  }
}
