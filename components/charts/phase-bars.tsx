import React from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/text';
import { Spacing } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import type { PhaseMetricAverage } from '@/lib/insights/engine';
import { phaseColors, PHASE_TITLE } from '@/lib/ui/phase';
import { plural } from '@/lib/ui/plural';

/**
 * Average of one metric per estimated phase. Every bar is directly labelled
 * (name, value, n) so identity never relies on colour alone.
 */
export function PhaseBars({ data, max, unit = '' }: { data: PhaseMetricAverage[]; max: number; unit?: string }) {
  const p = usePalette();
  if (!data.length) return null;
  return (
    <View style={styles.wrap}>
      {data.map((d) => {
        const c = phaseColors(p, d.phase);
        return (
          <View
            key={d.phase}
            style={styles.row}
            accessibilityLabel={`${PHASE_TITLE[d.phase]}: average ${d.average}${unit} from ${plural(d.n, 'day')}`}>
            <AppText variant="caption" tone="muted" style={styles.label} numberOfLines={1}>
              {d.phase === 'fertile' ? 'Est. fertile' : PHASE_TITLE[d.phase].replace(' phase', '')}
            </AppText>
            <View style={[styles.track, { backgroundColor: p.chart.grid }]}>
              <View
                style={[styles.bar, { width: `${Math.max(4, (d.average / max) * 100)}%`, backgroundColor: c.fg }]}
              />
            </View>
            <AppText variant="label" style={styles.value}>
              {d.average}
              {unit}
            </AppText>
            <AppText variant="caption" tone="subtle" style={styles.n}>
              n={d.n}
            </AppText>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: Spacing.md },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  label: { width: 78 },
  track: { flex: 1, height: 10, borderRadius: 5, overflow: 'hidden' },
  bar: { height: 10, borderTopRightRadius: 4, borderBottomRightRadius: 4 },
  value: { width: 36, textAlign: 'right' },
  n: { width: 36 },
});
