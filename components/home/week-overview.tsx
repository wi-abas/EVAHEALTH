import React from 'react';
import { StyleSheet, View } from 'react-native';

import { Card } from '@/components/ui/card';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { AppText } from '@/components/ui/text';
import { Spacing } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import type { InsightReport, Metric } from '@/lib/insights/engine';

const TILES: { metric: Metric; label: string; unit: string }[] = [
  { metric: 'mood', label: 'Mood', unit: '/5' },
  { metric: 'energy', label: 'Energy', unit: '/5' },
  { metric: 'sleepHours', label: 'Sleep', unit: 'h' },
];

/** 7-day averages with change vs the previous week (only when meaningful). */
export function WeekOverview({ report }: { report: InsightReport }) {
  const p = usePalette();
  const { current, previous, changes } = report.week;

  return (
    <View style={styles.row}>
      {TILES.map((t) => {
        const avg = current.averages[t.metric];
        const change = changes.find((c) => c.metric === t.metric);
        const color = change ? (change.improved ? p.positive : p.caution) : p.textSubtle;
        return (
          <Card
            key={t.metric}
            variant="flat"
            style={styles.tile}
            padding={Spacing.md}
            accessibilityLabel={`${t.label}: ${avg ?? 'no data'}`}>
            <AppText variant="caption" tone="muted">
              {t.label}
            </AppText>
            <AppText variant="title">
              {avg ?? '—'}
              {avg !== undefined && (
                <AppText variant="caption" tone="subtle">
                  {t.unit}
                </AppText>
              )}
            </AppText>
            <View style={styles.delta}>
              {change ? (
                <>
                  <IconSymbol name={change.delta > 0 ? 'arrow.up.right' : 'arrow.down.right'} size={14} color={color} />
                  <AppText variant="caption" color={color}>
                    {change.delta > 0 ? '+' : ''}
                    {change.delta} vs last wk
                  </AppText>
                </>
              ) : (
                <AppText variant="caption" tone="subtle">
                  {avg === undefined
                    ? 'Not logged'
                    : (current.counts[t.metric] ?? 0) < 3
                      ? `${current.counts[t.metric]} of 7 days`
                      : (previous.counts[t.metric] ?? 0) < 3
                        ? 'No prior week'
                        : 'Steady'}
                </AppText>
              )}
            </View>
          </Card>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: Spacing.sm },
  tile: { flex: 1, gap: 2 },
  delta: { flexDirection: 'row', alignItems: 'center', gap: 2, minHeight: 18 },
});
