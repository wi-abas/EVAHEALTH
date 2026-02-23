import * as Haptics from 'expo-haptics';
import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Radius, Spacing } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';

import { AppText } from './text';

/** Numeric stepper. `value` undefined means "not set"; first tap sets `initial`. */
export function Stepper({
  label,
  value,
  onChange,
  step = 1,
  min = 0,
  max = 100,
  initial,
  format = (v) => String(v),
}: {
  label: string;
  value: number | undefined;
  onChange: (v: number | undefined) => void;
  step?: number;
  min?: number;
  max?: number;
  initial?: number;
  format?: (v: number) => string;
}) {
  const p = usePalette();
  const bump = (dir: 1 | -1) => {
    if (process.env.EXPO_OS === 'ios') Haptics.selectionAsync();
    if (value === undefined) return onChange(initial ?? min);
    const next = Math.round((value + dir * step) * 100) / 100;
    onChange(Math.min(max, Math.max(min, next)));
  };

  return (
    <View style={styles.row}>
      <View style={styles.text}>
        <AppText variant="bodyStrong">{label}</AppText>
        {value !== undefined && (
          <Pressable onPress={() => onChange(undefined)} hitSlop={6} accessibilityRole="button" accessibilityLabel={`Clear ${label}`}>
            <AppText variant="caption" tone="subtle">
              Clear
            </AppText>
          </Pressable>
        )}
      </View>
      <View style={styles.controls}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Decrease ${label}`}
          onPress={() => bump(-1)}
          style={[styles.btn, { backgroundColor: p.surfaceMuted }]}>
          <AppText variant="heading" tone="primary">−</AppText>
        </Pressable>
        <AppText variant="heading" style={styles.value} accessibilityLiveRegion="polite">
          {value === undefined ? '—' : format(value)}
        </AppText>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Increase ${label}`}
          onPress={() => bump(1)}
          style={[styles.btn, { backgroundColor: p.surfaceMuted }]}>
          <AppText variant="heading" tone="primary">+</AppText>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  text: { gap: 2 },
  controls: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  btn: { width: 40, height: 40, borderRadius: Radius.pill, alignItems: 'center', justifyContent: 'center' },
  value: { minWidth: 64, textAlign: 'center' },
});
