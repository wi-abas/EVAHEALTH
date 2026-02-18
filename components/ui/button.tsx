import * as Haptics from 'expo-haptics';
import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { Radius, Spacing } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';

import { IconSymbol, type IconSymbolName } from './icon-symbol';
import { AppText } from './text';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger';
type Size = 'md' | 'sm';

export type ButtonProps = {
  label: string;
  onPress: () => void;
  variant?: Variant;
  size?: Size;
  icon?: IconSymbolName;
  disabled?: boolean;
  loading?: boolean;
  fullWidth?: boolean;
  accessibilityHint?: string;
  style?: StyleProp<ViewStyle>;
};

export function Button({
  label,
  onPress,
  variant = 'primary',
  size = 'md',
  icon,
  disabled,
  loading,
  fullWidth,
  accessibilityHint,
  style,
}: ButtonProps) {
  const p = usePalette();
  const colors: Record<Variant, { bg: string; fg: string; border?: string }> = {
    primary: { bg: p.primary, fg: p.primaryText },
    secondary: { bg: p.surface, fg: p.primary, border: p.border },
    ghost: { bg: 'transparent', fg: p.primary },
    danger: { bg: p.dangerSoft, fg: p.danger },
  };
  const c = colors[variant];
  const inactive = disabled || loading;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: !!inactive, busy: !!loading }}
      disabled={inactive}
      onPress={() => {
        if (process.env.EXPO_OS === 'ios') Haptics.selectionAsync();
        onPress();
      }}
      style={({ pressed }) => [
        styles.base,
        size === 'sm' ? styles.sm : styles.md,
        { backgroundColor: c.bg },
        c.border && { borderWidth: 1, borderColor: c.border },
        fullWidth && styles.fullWidth,
        pressed && styles.pressed,
        inactive && styles.disabled,
        style,
      ]}>
      {loading ? (
        <ActivityIndicator color={c.fg} />
      ) : (
        <View style={styles.row}>
          {icon && <IconSymbol name={icon} size={size === 'sm' ? 16 : 18} color={c.fg} />}
          <AppText variant={size === 'sm' ? 'label' : 'bodyStrong'} color={c.fg}>
            {label}
          </AppText>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: { borderRadius: Radius.pill, alignItems: 'center', justifyContent: 'center' },
  md: { minHeight: 50, paddingHorizontal: Spacing.xl },
  sm: { minHeight: 36, paddingHorizontal: Spacing.md },
  fullWidth: { alignSelf: 'stretch' },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  pressed: { opacity: 0.85 },
  disabled: { opacity: 0.45 },
});
