import React from 'react';
import { Pressable, StyleSheet, Switch, View } from 'react-native';

import { Spacing } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';

import { IconSymbol, type IconSymbolName } from './icon-symbol';
import { AppText } from './text';

type BaseProps = {
  label: string;
  description?: string;
  icon?: IconSymbolName;
  destructive?: boolean;
  /** Draw a divider above this row (use for all rows but the first). */
  divider?: boolean;
};

function RowShell({ label, description, icon, destructive, divider, right }: BaseProps & { right?: React.ReactNode }) {
  const p = usePalette();
  return (
    <View style={[styles.row, divider && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: p.border }]}>
      {icon && (
        <View style={[styles.icon, { backgroundColor: destructive ? p.dangerSoft : p.accentSoft }]}>
          <IconSymbol name={icon} size={18} color={destructive ? p.danger : p.primary} />
        </View>
      )}
      <View style={styles.text}>
        <AppText variant="bodyStrong" tone={destructive ? 'danger' : 'default'}>
          {label}
        </AppText>
        {description && (
          <AppText variant="caption" tone="muted">
            {description}
          </AppText>
        )}
      </View>
      {right}
    </View>
  );
}

export function LinkRow({ value, onPress, ...props }: BaseProps & { value?: string; onPress: () => void }) {
  const p = usePalette();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={props.label} onPress={onPress}>
      {({ pressed }) => (
        <View style={pressed && { opacity: 0.6 }}>
          <RowShell
            {...props}
            right={
              <View style={styles.right}>
                {value && (
                  <AppText variant="callout" tone="muted">
                    {value}
                  </AppText>
                )}
                <IconSymbol name="chevron.right" size={18} color={p.textSubtle} />
              </View>
            }
          />
        </View>
      )}
    </Pressable>
  );
}

export function SwitchRow({
  value,
  onValueChange,
  disabled,
  ...props
}: BaseProps & { value: boolean; onValueChange: (v: boolean) => void; disabled?: boolean }) {
  const p = usePalette();
  return (
    <RowShell
      {...props}
      right={
        <Switch
          accessibilityLabel={props.label}
          value={value}
          onValueChange={onValueChange}
          disabled={disabled}
          trackColor={{ true: p.primary, false: p.surfaceMuted }}
          thumbColor={p.surface}
        />
      }
    />
  );
}

export function ValueRow({ value, ...props }: BaseProps & { value: string }) {
  return (
    <RowShell
      {...props}
      right={
        <AppText variant="callout" tone="muted">
          {value}
        </AppText>
      }
    />
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, paddingVertical: Spacing.md, minHeight: 52 },
  icon: { width: 34, height: 34, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  text: { flex: 1, gap: 1 },
  right: { flexDirection: 'row', alignItems: 'center', gap: Spacing.xs },
});
