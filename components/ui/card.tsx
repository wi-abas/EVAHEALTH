import React from 'react';
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { Radius, shadow, Spacing } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';

type Variant = 'elevated' | 'flat' | 'muted' | 'tinted';

export type CardProps = {
  children: React.ReactNode;
  variant?: Variant;
  /** Background override for tinted cards, e.g. a phase colour. */
  tint?: string;
  padding?: number;
  onPress?: () => void;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
};

export function Card({
  children,
  variant = 'elevated',
  tint,
  padding = Spacing.lg,
  onPress,
  accessibilityLabel,
  style,
}: CardProps) {
  const p = usePalette();
  const base: ViewStyle[] = [
    styles.card,
    { padding },
    variant === 'elevated' && { backgroundColor: p.surface, ...shadow(p, 1) },
    variant === 'flat' && { backgroundColor: p.surface, borderWidth: StyleSheet.hairlineWidth, borderColor: p.border },
    variant === 'muted' && { backgroundColor: p.surfaceMuted },
    variant === 'tinted' && { backgroundColor: tint ?? p.accentSoft },
  ].filter(Boolean) as ViewStyle[];

  if (onPress) {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        onPress={onPress}
        style={({ pressed }) => [...base, pressed && styles.pressed, style]}>
        {children}
      </Pressable>
    );
  }
  return <View style={[...base, style]}>{children}</View>;
}

const styles = StyleSheet.create({
  card: { borderRadius: Radius.lg },
  pressed: { opacity: 0.85, transform: [{ scale: 0.99 }] },
});
