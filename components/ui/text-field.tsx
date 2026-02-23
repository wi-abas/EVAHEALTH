import React from 'react';
import { StyleSheet, TextInput, View, type TextInputProps } from 'react-native';

import { FontFamily, Radius, Spacing } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';

import { AppText } from './text';

export function TextField({
  label,
  hint,
  error,
  multiline,
  style,
  ...props
}: TextInputProps & { label?: string; hint?: string; error?: string }) {
  const p = usePalette();
  return (
    <View style={styles.wrap}>
      {label && <AppText variant="label" tone="muted">{label}</AppText>}
      <TextInput
        {...props}
        multiline={multiline}
        accessibilityLabel={props.accessibilityLabel ?? label}
        placeholderTextColor={p.textSubtle}
        style={[
          styles.input,
          multiline && styles.multiline,
          {
            backgroundColor: p.surface,
            color: p.text,
            borderColor: error ? p.danger : p.border,
          },
          style,
        ]}
      />
      {error ? (
        <AppText variant="caption" tone="danger">{error}</AppText>
      ) : hint ? (
        <AppText variant="caption" tone="subtle">{hint}</AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: Spacing.xs + 2 },
  input: {
    fontFamily: FontFamily.regular,
    fontSize: 15,
    borderWidth: 1,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    minHeight: 48,
  },
  multiline: { minHeight: 96, textAlignVertical: 'top' },
});
