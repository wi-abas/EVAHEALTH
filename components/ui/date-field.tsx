import React, { useEffect, useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';

import { FontFamily, Radius, Spacing } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import { isISODate, type ISODate } from '@/lib/domain/dates';

import { AppText } from './text';

/**
 * Day / month / year input. Emits a valid ISO date or undefined. Avoids a
 * native picker dependency and works identically on iOS, Android and web.
 */
export function DateField({
  label,
  value,
  onChange,
  hint,
  error,
}: {
  label: string;
  value: ISODate | undefined;
  onChange: (v: ISODate | undefined) => void;
  hint?: string;
  error?: string;
}) {
  const p = usePalette();
  const [d, setD] = useState(value?.slice(8, 10) ?? '');
  const [m, setM] = useState(value?.slice(5, 7) ?? '');
  const [y, setY] = useState(value?.slice(0, 4) ?? '');

  useEffect(() => {
    if (y.length === 4 && m && d) {
      const iso = `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`;
      onChange(isISODate(iso) ? iso : undefined);
    } else onChange(undefined);
    // onChange identity is not stable across renders; only react to inputs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [d, m, y]);

  const field = (val: string, set: (s: string) => void, placeholder: string, max: number, flex: number) => (
    <TextInput
      value={val}
      onChangeText={(t) => set(t.replace(/\D/g, '').slice(0, max))}
      placeholder={placeholder}
      placeholderTextColor={p.textSubtle}
      keyboardType="number-pad"
      maxLength={max}
      accessibilityLabel={`${label} ${placeholder}`}
      style={[
        styles.input,
        { flex, backgroundColor: p.surface, color: p.text, borderColor: error ? p.danger : p.border },
      ]}
    />
  );

  return (
    <View style={styles.wrap}>
      <AppText variant="label" tone="muted">
        {label}
      </AppText>
      <View style={styles.row}>
        {field(d, setD, 'DD', 2, 1)}
        {field(m, setM, 'MM', 2, 1)}
        {field(y, setY, 'YYYY', 4, 1.6)}
      </View>
      {error ? (
        <AppText variant="caption" tone="danger">
          {error}
        </AppText>
      ) : hint ? (
        <AppText variant="caption" tone="subtle">
          {hint}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: Spacing.xs + 2 },
  row: { flexDirection: 'row', gap: Spacing.sm },
  input: {
    fontFamily: FontFamily.medium,
    fontSize: 16,
    textAlign: 'center',
    borderWidth: 1,
    borderRadius: Radius.md,
    paddingVertical: Spacing.md,
    minHeight: 48,
  },
});
