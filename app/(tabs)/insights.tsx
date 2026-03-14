import { router } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { DailyBarChart } from '@/components/charts/daily-bar-chart';
import { PhaseBars } from '@/components/charts/phase-bars';
import { InsightCard } from '@/components/insights/insight-card';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { EmptyState, Notice } from '@/components/ui/notice';
import { Screen } from '@/components/ui/screen';
import { Section } from '@/components/ui/section';
import { SegmentedControl } from '@/components/ui/segmented-control';
import { AppText } from '@/components/ui/text';
import { Spacing } from '@/constants/theme';
import { useHealthStore } from '@/context/health-store';
import { usePalette } from '@/hooks/use-palette';
import { addDays } from '@/lib/domain/dates';
import { plural } from '@/lib/ui/plural';
import {
  dailySeries,
  METRIC_LABELS,
  phaseMetricAverages,
  summarizeWindow,
  topSymptoms,
  type Metric,
} from '@/lib/insights/engine';

const METRICS: { value: Metric; label: string }[] = [
  { value: 'mood', label: 'Mood' },
  { value: 'energy', label: 'Energy' },
  { value: 'sleepHours', label: 'Sleep' },
  { value: 'pain', label: 'Pain' },
];

const SCALE: Record<Metric, { max: number; unit: string }> = {
  mood: { max: 5, unit: '/5' },
  energy: { max: 5, unit: '/5' },
  sleepQuality: { max: 5, unit: '/5' },
  sleepHours: { max: 12, unit: ' h' },
  pain: { max: 10, unit: '/10' },
};

export default function InsightsScreen() {
  const p = usePalette();
  const { data, report, cycle, today } = useHealthStore();
  const [metric, setMetric] = useState<Metric>('energy');
  const [range, setRange] = useState<14 | 30>(14);

  const series = useMemo(() => dailySeries(data.logs, metric, today, range), [data.logs, metric, today, range]);
  const window = useMemo(() => summarizeWindow(data.logs, addDays(today, -(range - 1)), today), [data.logs, today, range]);
  const logsList = useMemo(() => Object.values(data.logs), [data.logs]);
  const byPhase = useMemo(() => phaseMetricAverages(logsList, cycle, metric), [logsList, cycle, metric]);
  const symptoms = topSymptoms(report.month.symptomCounts, 6);
  const totalLogs = logsList.length;

  if (totalLogs === 0 && cycle.periods.length === 0) {
    return (
      <Screen title="Insights">
        <EmptyState
          title="Your patterns will appear here"
          body="Check in for a few days and log your period. Insights only appear once there is enough data to say something meaningful."
          action={<Button label="Do today’s check-in" onPress={() => router.push('/check-in')} />}
        />
      </Screen>
    );
  }

  const avg = window.averages[metric];
  const scale = SCALE[metric];
  const maxSymptom = Math.max(1, ...symptoms.map((s) => s.count));

  return (
    <Screen title="Insights" subtitle={`${plural(report.month.daysLogged, 'check-in')} in the last 30 days`}>
      <SegmentedControl options={METRICS} value={metric} onChange={setMetric} accessibilityLabel="Metric" />

      <Card style={{ gap: Spacing.md }}>
        <View style={styles.chartHeader}>
          <View style={styles.chartTitle}>
            <AppText variant="heading">{METRIC_LABELS[metric]}</AppText>
            <AppText variant="caption" tone="muted">
              {avg !== undefined
                ? `Average ${avg}${scale.unit} · ${window.counts[metric]} of ${range} days logged`
                : `No ${METRIC_LABELS[metric].toLowerCase()} logged in this period`}
            </AppText>
          </View>
          <View style={styles.rangeControl}>
            <SegmentedControl
              options={[
                { value: 14, label: '14d' },
                { value: 30, label: '30d' },
              ]}
              value={range}
              onChange={setRange}
              accessibilityLabel="Range"
            />
          </View>
        </View>
        <DailyBarChart
          series={series}
          max={scale.max}
          unit={scale.unit}
          color={metric === 'pain' ? p.phase.menstrual : p.chart.primary}
        />
      </Card>

      {byPhase.length >= 2 && (
        <Section title="By estimated cycle phase">
          <Card variant="flat" style={{ gap: Spacing.md }}>
            <PhaseBars data={byPhase} max={scale.max} unit={scale.unit} />
            <AppText variant="caption" tone="subtle">
              Phases are estimated from your period dates. Differences with small n may be chance.
            </AppText>
          </Card>
        </Section>
      )}

      <Section title="What we’ve noticed">
        {report.insights.length ? (
          report.insights.map((i) => <InsightCard key={i.id} insight={i} />)
        ) : (
          <Card variant="muted">
            <AppText variant="callout" tone="muted">
              Nothing stands out yet. EvaHealth waits for enough data before reporting a change or pattern — for
              example, at least 10 days with both values before looking for a correlation, and repeats across two
              cycles before calling something a pattern.
            </AppText>
          </Card>
        )}
      </Section>

      {symptoms.length > 0 && (
        <Section title="Most logged symptoms · 30 days">
          <Card variant="flat" style={{ gap: Spacing.md }}>
            {symptoms.map((s) => (
              <View key={s.id} style={styles.symptomRow} accessibilityLabel={`${s.label}: ${plural(s.count, 'day')}`}>
                <AppText variant="callout" style={styles.symptomLabel} numberOfLines={1}>
                  {s.label}
                </AppText>
                <View style={[styles.track, { backgroundColor: p.chart.grid }]}>
                  <View style={[styles.fill, { width: `${(s.count / maxSymptom) * 100}%`, backgroundColor: p.chart.primary }]} />
                </View>
                <AppText variant="label" style={styles.count}>
                  {s.count}d
                </AppText>
              </View>
            ))}
          </Card>
        </Section>
      )}

      {report.coverage30 < 0.4 && totalLogs > 0 && (
        <Notice tone="info" title="More check-ins, better insights">
          You’ve checked in on {Math.round(report.coverage30 * 100)}% of the last 30 days. Even a 20-second check-in
          most days makes patterns much more reliable.
        </Notice>
      )}

      <AppText variant="caption" tone="subtle" align="center">
        Insights describe your own entries. Correlations show what tends to happen together — not what causes what.
      </AppText>
    </Screen>
  );
}

const styles = StyleSheet.create({
  chartHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: Spacing.md },
  chartTitle: { flex: 1, minWidth: 0 },
  rangeControl: { width: 112, flexShrink: 0 },
  symptomRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  symptomLabel: { width: 120 },
  track: { flex: 1, height: 8, borderRadius: 4, overflow: 'hidden' },
  fill: { height: 8, borderTopRightRadius: 4, borderBottomRightRadius: 4 },
  count: { width: 32, textAlign: 'right' },
});
