import * as Haptics from 'expo-haptics';
import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Radius, Spacing } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';

import { AppText } from './text';

/**
 * Discrete scale input (1–5 or 0–10). Tapping the selected value clears it,
 * so users can skip a field rather than being forced to guess.
 */
export function ScalePicker({
  label,
  value,
  onChange,
  min = 1,
  max = 5,
  labels,
  lowHint,
  highHint,
}: {
  label: string;
  value: number | undefined;
  onChange: (value: number | undefined) => void;
  min?: number;
  max?: number;
  labels?: Record<number, string>;
  lowHint?: string;
  highHint?: string;
}) {
  const p = usePalette();
  const values = Array.from({ length: max - min + 1 }, (_, i) => min + i);
  const compact = values.length > 6;

  return (
    <View style={styles.wrap}>
      <View style={styles.header}>
        <AppText variant="bodyStrong">{label}</AppText>
        <AppText variant="callout" tone="muted">
          {value === undefined ? 'Not set' : labels?.[value] ?? String(value)}
        </AppText>
      </View>
      <View style={[styles.row, compact && styles.rowCompact]} accessibilityRole="adjustable" accessibilityLabel={label}>
        {values.map((v) => {
          const active = value === v;
          return (
            <Pressable
              key={v}
              accessibilityRole="radio"
              accessibilityState={{ selected: active }}
              accessibilityLabel={`${label} ${labels?.[v] ?? v}`}
              onPress={() => {
                if (process.env.EXPO_OS === 'ios') Haptics.selectionAsync();
                onChange(active ? undefined : v);
              }}
              style={[
                compact ? styles.dotCompact : styles.dot,
                { backgroundColor: active ? p.primary : p.surfaceMuted },
              ]}>
              <AppText variant={compact ? 'caption' : 'bodyStrong'} color={active ? p.primaryText : p.textMuted}>
                {v}
              </AppText>
            </Pressable>
          );
        })}
      </View>
      {(lowHint || highHint) && (
        <View style={styles.hints}>
          <AppText variant="caption" tone="subtle">
            {lowHint}
          </AppText>
          <AppText variant="caption" tone="subtle">
            {highHint}
          </AppText>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: Spacing.sm },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  row: { flexDirection: 'row', gap: Spacing.sm },
  rowCompact: { gap: 4 },
  dot: { flex: 1, height: 44, borderRadius: Radius.md, alignItems: 'center', justifyContent: 'center' },
  dotCompact: { flex: 1, height: 36, borderRadius: Radius.sm, alignItems: 'center', justifyContent: 'center' },
  hints: { flexDirection: 'row', justifyContent: 'space-between' },
});
