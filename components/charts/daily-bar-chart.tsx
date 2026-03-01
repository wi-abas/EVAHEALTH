import React, { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/text';
import { Spacing } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import { formatShort, formatWeekdayShort } from '@/lib/domain/dates';
import type { SeriesPoint } from '@/lib/insights/engine';

/**
 * Single-series daily bar chart.
 * - Missing days are a faint baseline tick, never drawn as zero.
 * - Rounded 4px data-end, square baseline, 2px gaps between bars.
 * - Tap a bar for its value; every bar has an accessibility label.
 */
export function DailyBarChart({
  series,
  max,
  unit = '',
  height = 120,
  color,
  formatValue = (v) => String(v),
  emptyLabel = 'Nothing logged yet',
}: {
  series: SeriesPoint[];
  max: number;
  unit?: string;
  height?: number;
  color?: string;
  formatValue?: (v: number) => string;
  emptyLabel?: string;
}) {
  const p = usePalette();
  const [active, setActive] = useState<number | null>(null);
  const barColor = color ?? p.chart.primary;
  const hasData = series.some((s) => s.value !== null);
  const labelEvery = series.length > 14 ? 7 : series.length > 7 ? 2 : 1;
  const sel = active !== null ? series[active] : null;

  return (
    <View style={styles.wrap}>
      <View style={styles.readout}>
        <AppText variant="caption" tone="muted">
          {sel
            ? `${formatWeekdayShort(sel.date)} ${formatShort(sel.date)}`
            : `${formatShort(series[0].date)} – ${formatShort(series[series.length - 1].date)}`}
        </AppText>
        <AppText variant="bodyStrong">
          {sel ? (sel.value === null ? 'Not logged' : `${formatValue(sel.value)}${unit}`) : ''}
        </AppText>
      </View>

      <View style={[styles.plot, { height }]}>
        {[0.5, 1].map((f) => (
          <View key={f} style={[styles.grid, { bottom: height * f - 1, backgroundColor: p.chart.grid }]} />
        ))}
        <View style={[styles.grid, { bottom: 0, backgroundColor: p.border }]} />

        {!hasData && (
          <View style={styles.empty}>
            <AppText variant="caption" tone="subtle">
              {emptyLabel}
            </AppText>
          </View>
        )}

        <View style={styles.bars}>
          {series.map((s, i) => {
            const h = s.value === null ? 0 : Math.max(3, (Math.min(s.value, max) / max) * height);
            const dim = active !== null && active !== i;
            return (
              <Pressable
                key={s.date}
                accessibilityRole="button"
                accessibilityLabel={`${formatShort(s.date)}: ${s.value === null ? 'not logged' : `${formatValue(s.value)}${unit}`}`}
                onPress={() => setActive(active === i ? null : i)}
                style={styles.hit}>
                {s.value === null ? (
                  <View style={[styles.missing, { backgroundColor: p.chart.grid }]} />
                ) : (
                  <View style={[styles.bar, { height: h, backgroundColor: barColor, opacity: dim ? 0.35 : 1 }]} />
                )}
              </Pressable>
            );
          })}
        </View>
      </View>

      <View style={styles.axis}>
        {series.map((s, i) => (
          <View key={s.date} style={styles.axisCell}>
            {(series.length - 1 - i) % labelEvery === 0 && (
              <AppText variant="caption" tone="subtle" numberOfLines={1}>
                {series.length > 7 ? s.date.slice(8).replace(/^0/, '') : formatWeekdayShort(s.date).slice(0, 1)}
              </AppText>
            )}
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: Spacing.sm },
  readout: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', minHeight: 22 },
  plot: { position: 'relative', justifyContent: 'flex-end' },
  grid: { position: 'absolute', left: 0, right: 0, height: 1 },
  empty: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center' },
  bars: { flexDirection: 'row', alignItems: 'flex-end', height: '100%', gap: 2 },
  hit: { flex: 1, height: '100%', justifyContent: 'flex-end', alignItems: 'center' },
  bar: { width: '70%', maxWidth: 14, borderTopLeftRadius: 4, borderTopRightRadius: 4 },
  missing: { width: '70%', maxWidth: 14, height: 2, borderRadius: 1 },
  axis: { flexDirection: 'row', gap: 2 },
  axisCell: { flex: 1, alignItems: 'center' },
});
