import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AppState } from 'react-native';

import { summarizeCycle, type CycleSummary } from '@/lib/cycle/engine';
import { ageOn, today as todayFn, type ISODate } from '@/lib/domain/dates';
import type { HealthData } from '@/lib/domain/types';
import { generateInsights, type InsightReport } from '@/lib/insights/engine';
import { deviceStorage } from '@/lib/storage/device-storage';
import { HealthRepository } from '@/lib/storage/repository';
import { createEmptyData } from '@/lib/storage/schema';

type Status = 'loading' | 'ready' | 'error';

type StoreValue = {
  status: Status;
  error?: string;
  /** Set when stored data was unreadable and a backup was created. */
  recoveryNotice?: string;
  data: HealthData;
  today: ISODate;
  cycle: CycleSummary;
  report: InsightReport;
  age?: number;
  /** Apply a pure mutation. Persists automatically. */
  update: (fn: (d: HealthData) => HealthData) => void;
  /** Delete everything on this device and start over. */
  wipeAll: () => Promise<void>;
  dismissRecoveryNotice: () => void;
};

const StoreContext = createContext<StoreValue | null>(null);
const repo = new HealthRepository(deviceStorage);
const SAVE_DEBOUNCE_MS = 250;

export function HealthStoreProvider({ children }: { children: React.ReactNode }) {
  const [status, setStatus] = useState<Status>('loading');
  const [error, setError] = useState<string>();
  const [recoveryNotice, setRecoveryNotice] = useState<string>();
  const [data, setData] = useState<HealthData>(() => createEmptyData());
  const [today, setToday] = useState<ISODate>(() => todayFn());
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const latest = useRef(data);
  const dirty = useRef(false);

  useEffect(() => {
    let cancelled = false;
    repo
      .load()
      .then(({ data: loaded, recoveredFromError }) => {
        if (cancelled) return;
        latest.current = loaded;
        setData(loaded);
        if (recoveredFromError)
          setRecoveryNotice('Some stored data could not be read. A backup was kept on this device.');
        setStatus('ready');
      })
      .catch((e: unknown) => {
        if (cancelled) return;
        setError(e instanceof Error ? e.message : 'Could not load your data.');
        setStatus('error');
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const flush = useCallback(async () => {
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = null;
    if (!dirty.current) return;
    dirty.current = false;
    try {
      await repo.save(latest.current);
    } catch {
      dirty.current = true;
      setError('Your latest changes could not be saved. They will be retried.');
    }
  }, []);

  // Keep "today" fresh and flush pending writes when the app backgrounds.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') setToday(todayFn());
      else flush();
    });
    const interval = setInterval(() => setToday(todayFn()), 60_000);
    return () => {
      sub.remove();
      clearInterval(interval);
    };
  }, [flush]);

  const update = useCallback(
    (fn: (d: HealthData) => HealthData) => {
      const next = fn(latest.current);
      if (next === latest.current) return;
      latest.current = next;
      dirty.current = true;
      setData(next);
      if (saveTimer.current) clearTimeout(saveTimer.current);
      saveTimer.current = setTimeout(flush, SAVE_DEBOUNCE_MS);
    },
    [flush]
  );

  const wipeAll = useCallback(async () => {
    if (saveTimer.current) clearTimeout(saveTimer.current);
    dirty.current = false;
    await repo.wipe();
    const fresh = createEmptyData();
    latest.current = fresh;
    setData(fresh);
  }, []);

  const age = data.profile.birthDate ? ageOn(data.profile.birthDate, today) : undefined;

  const cycle = useMemo(
    () =>
      summarizeCycle(data.periodDays, today, {
        age,
        typicalCycleLength: data.profile.typicalCycleLength,
        typicalPeriodLength: data.profile.typicalPeriodLength,
      }),
    [data.periodDays, data.profile.typicalCycleLength, data.profile.typicalPeriodLength, today, age]
  );

  const report = useMemo(() => generateInsights(data.logs, cycle, today), [data.logs, cycle, today]);

  const value = useMemo<StoreValue>(
    () => ({
      status,
      error,
      recoveryNotice,
      data,
      today,
      cycle,
      report,
      age,
      update,
      wipeAll,
      dismissRecoveryNotice: () => setRecoveryNotice(undefined),
    }),
    [status, error, recoveryNotice, data, today, cycle, report, age, update, wipeAll]
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useHealthStore(): StoreValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useHealthStore must be used inside HealthStoreProvider');
  return ctx;
}
