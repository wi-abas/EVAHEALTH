import { router } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { MonthCalendar } from '@/components/cycle/month-calendar';
import { PhaseCard } from '@/components/cycle/phase-card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Notice } from '@/components/ui/notice';
import { Screen } from '@/components/ui/screen';
import { Section } from '@/components/ui/section';
import { SegmentedControl } from '@/components/ui/segmented-control';
import { AppText } from '@/components/ui/text';
import { Spacing } from '@/constants/theme';
import { useHealthStore } from '@/context/health-store';
import { usePalette } from '@/hooks/use-palette';
import { buildCalendarIndex } from '@/lib/cycle/calendar';
import { addMonths, formatLong, formatShort, startOfMonth, type ISODate } from '@/lib/domain/dates';
import type { FlowLevel } from '@/lib/domain/types';
import { setPeriodDay } from '@/lib/store/mutations';

type FlowOption = FlowLevel | 'none';
const FLOW_OPTIONS: { value: FlowOption; label: string }[] = [
  { value: 'none', label: 'None' },
  { value: 'spotting', label: 'Spot' },
  { value: 'light', label: 'Light' },
  { value: 'medium', label: 'Med' },
  { value: 'heavy', label: 'Heavy' },
];

const EXCLUSION_TEXT = {
  'too-short': 'Very short — may be mid-cycle bleeding',
  'too-long': 'Very long — excluded from averages',
  'possible-missed-log': 'Possibly a missed log — excluded',
} as const;

export default function CycleScreen() {
  const p = usePalette();
  const { data, cycle, today, update } = useHealthStore();
  const [month, setMonth] = useState<ISODate>(startOfMonth(today));
  const [selected, setSelected] = useState<ISODate>(today);

  const statusFor = useMemo(() => buildCalendarIndex(data.periodDays, cycle, today), [data.periodDays, cycle, today]);
  const selectedFlow: FlowOption = data.periodDays[selected]?.flow ?? 'none';
  const future = selected > today;
  const { stats, irregularity } = cycle;
  const usesContraception = data.medications.some(
    (m) => m.kind === 'contraception' && (!m.endDate || m.endDate >= today)
  );

  return (
    <Screen
      title="Cycle"
      subtitle="Estimates improve as you log more periods"
      headerRight={<Button label="Log period" size="sm" icon="plus" onPress={() => router.push('/log-period')} />}>
      <PhaseCard summary={cycle} today={today} />

      {usesContraception && (
        <Notice tone="info" title="Using hormonal contraception?">
          Many hormonal methods change or pause the natural cycle, so phase and fertile-window estimates may not
          apply. Bleeding you log is still tracked.
        </Notice>
      )}

      <Card>
        <MonthCalendar
          month={month}
          onMonthChange={(dir) => setMonth((m) => addMonths(m, dir))}
          selected={selected}
          onSelect={setSelected}
          today={today}
          statusFor={statusFor}
        />
      </Card>

      <Card variant="flat" style={styles.gap}>
        <AppText variant="heading">{selected === today ? 'Today' : formatLong(selected)}</AppText>
        {future ? (
          <AppText variant="callout" tone="muted">
            {statusFor(selected).predicted || statusFor(selected).possible
              ? 'Your period may start around here. This is an estimate.'
              : 'You can log flow once this day arrives.'}
          </AppText>
        ) : (
          <>
            <AppText variant="callout" tone="muted">
              Bleeding on this day
            </AppText>
            <SegmentedControl
              accessibilityLabel="Flow"
              options={FLOW_OPTIONS}
              value={selectedFlow}
              onChange={(v) => update((d) => setPeriodDay(d, selected, v === 'none' ? null : v, today))}
            />
            <Button
              label={data.logs[selected] ? 'Edit check-in' : 'Add check-in'}
              variant="secondary"
              size="sm"
              onPress={() => router.push({ pathname: '/check-in', params: { date: selected } })}
            />
          </>
        )}
      </Card>

      <Section title="Your cycle stats">
        <Card variant="flat">
          {stats.sampleSize === 0 ? (
            <AppText variant="callout" tone="muted">
              Log at least two periods to see your own cycle length. Until then, estimates use{' '}
              {stats.source === 'user-reported' ? 'the typical length you gave us' : 'a 28-day default'} and are
              shown with wide uncertainty.
            </AppText>
          ) : (
            <View style={styles.stats}>
              <Stat label="Average cycle" value={`${stats.averageLength} d`} />
              <Stat label="Range" value={`${stats.shortest}–${stats.longest} d`} />
              <Stat label="Average period" value={stats.averagePeriodLength ? `${stats.averagePeriodLength} d` : '—'} />
              <Stat label="Cycles used" value={String(stats.sampleSize)} />
            </View>
          )}
          {irregularity.assessable && (
            <AppText variant="caption" tone="subtle" style={{ marginTop: Spacing.md }}>
              Typical reference range for your age: {irregularity.normalRange.min}–{irregularity.normalRange.max} days,
              with up to {irregularity.variationThreshold} days of variation.
            </AppText>
          )}
        </Card>
      </Section>

      {cycle.cycles.length > 0 && (
        <Section title="History">
          <Card variant="flat" padding={Spacing.lg}>
            {[...cycle.cycles].reverse().slice(0, 12).map((c, i) => {
              const max = Math.max(45, ...cycle.cycles.map((x) => x.length));
              return (
                <View
                  key={c.start}
                  style={[styles.historyRow, i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: p.border }]}>
                  <View style={styles.historyText}>
                    <AppText variant="bodyStrong">{formatShort(c.start)}</AppText>
                    <AppText variant="caption" tone="muted">
                      {c.excluded && c.exclusionReason ? EXCLUSION_TEXT[c.exclusionReason] : `${c.periodLength}-day period`}
                    </AppText>
                  </View>
                  <View style={styles.historyBarTrack}>
                    <View
                      style={[
                        styles.historyBar,
                        {
                          width: `${Math.min(100, (c.length / max) * 100)}%`,
                          backgroundColor: c.excluded ? p.textSubtle : p.accent,
                        },
                      ]}
                    />
                  </View>
                  <AppText variant="bodyStrong" style={styles.historyLen}>
                    {c.length} d
                  </AppText>
                </View>
              );
            })}
          </Card>
        </Section>
      )}

      {irregularity.signals.length > 0 && (
        <Notice tone="caution" title="Something worth keeping an eye on">
          Some of your recent cycle data is outside typical reference ranges. See Insights for details. This isn’t a
          diagnosis — but it may be worth discussing with a doctor.
        </Notice>
      )}

      {cycle.cycles.length > 0 && <Badge label={`${cycle.periods.length} periods logged`} />}
    </Screen>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.stat}>
      <AppText variant="caption" tone="muted">
        {label}
      </AppText>
      <AppText variant="heading">{value}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  gap: { gap: Spacing.md },
  stats: { flexDirection: 'row', flexWrap: 'wrap', rowGap: Spacing.lg },
  stat: { width: '50%', gap: 2 },
  historyRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, paddingVertical: Spacing.md },
  historyText: { width: 120, gap: 1 },
  historyBarTrack: { flex: 1, height: 8 },
  historyBar: { height: 8, borderRadius: 4 },
  historyLen: { width: 48, textAlign: 'right' },
});
