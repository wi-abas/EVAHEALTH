import React from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/text';
import { Spacing } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import { LUTEAL_LENGTH, type CycleSummary } from '@/lib/cycle/engine';

/**
 * Horizontal cycle bar: period → follicular → estimated fertile → luteal,
 * with a marker for today. Segment widths use the predicted cycle length.
 */
export function CycleTimeline({ summary }: { summary: CycleSummary }) {
  const p = usePalette();
  const len = Math.max(summary.stats.predictionLength, summary.phase.cycleDay ?? 0);
  const periodLen = Math.min(summary.stats.predictionPeriodLength, len);
  const ovulationDay = Math.max(periodLen + 1, summary.stats.predictionLength - LUTEAL_LENGTH);
  const fertileStart = Math.max(periodLen + 1, ovulationDay - 5);
  const fertileEnd = Math.min(len, ovulationDay + 1);

  const segments = [
    { key: 'menstrual', days: periodLen, color: p.phase.menstrual },
    { key: 'follicular', days: Math.max(0, fertileStart - periodLen - 1), color: p.phase.follicular },
    { key: 'fertile', days: Math.max(0, fertileEnd - fertileStart + 1), color: p.phase.fertile },
    { key: 'luteal', days: Math.max(0, len - fertileEnd), color: p.phase.luteal },
  ].filter((s) => s.days > 0);

  const day = summary.phase.cycleDay;
  const markerPct = day ? Math.min(100, ((day - 0.5) / len) * 100) : null;

  return (
    <View
      style={styles.wrap}
      accessibilityLabel={day ? `Cycle day ${day} of about ${summary.stats.predictionLength}` : 'Cycle timeline'}>
      <View style={styles.bar}>
        {segments.map((s) => (
          <View key={s.key} style={{ flex: s.days, backgroundColor: s.color, opacity: 0.85 }} />
        ))}
      </View>
      {markerPct !== null && (
        <View style={[styles.marker, { left: `${markerPct}%`, borderColor: p.surface, backgroundColor: p.primary }]} />
      )}
      <View style={styles.labels}>
        <AppText variant="caption" tone="subtle">
          Day 1
        </AppText>
        <AppText variant="caption" tone="subtle">
          ~Day {summary.stats.predictionLength}
        </AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: Spacing.sm, paddingTop: 6 },
  bar: { flexDirection: 'row', height: 10, borderRadius: 5, overflow: 'hidden', gap: 2 },
  marker: {
    position: 'absolute',
    top: 0,
    width: 22,
    height: 22,
    marginLeft: -11,
    borderRadius: 11,
    borderWidth: 3,
  },
  labels: { flexDirection: 'row', justifyContent: 'space-between' },
});
