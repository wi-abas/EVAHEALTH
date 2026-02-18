import * as Haptics from 'expo-haptics';
import React from 'react';
import { Pressable, StyleSheet } from 'react-native';

import { Radius, Spacing } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';

import { AppText } from './text';

export type ChipProps = {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  /** Selected background; defaults to primary. */
  color?: string;
};

export function Chip({ label, selected, onPress, color }: ChipProps) {
  const p = usePalette();
  const bg = selected ? color ?? p.primary : p.surface;
  const fg = selected ? (color ? p.text : p.primaryText) : p.text;
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked: !!selected }}
      accessibilityLabel={label}
      onPress={() => {
        if (process.env.EXPO_OS === 'ios') Haptics.selectionAsync();
        onPress?.();
      }}
      style={({ pressed }) => [
        styles.chip,
        { backgroundColor: bg, borderColor: selected ? bg : p.border },
        pressed && { opacity: 0.8 },
      ]}>
      <AppText variant="callout" color={fg}>
        {label}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    borderRadius: Radius.pill,
    borderWidth: 1,
    paddingHorizontal: Spacing.md + 2,
    paddingVertical: Spacing.sm,
  },
});
