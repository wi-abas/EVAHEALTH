import React from 'react';
import { StyleSheet, View } from 'react-native';

import { Radius, Spacing } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';

import { IconSymbol, type IconSymbolName } from './icon-symbol';
import { AppText } from './text';

type Tone = 'info' | 'caution' | 'danger' | 'privacy';

/**
 * True when children are only strings/numbers (including mixed JSX text like
 * `You logged {n} days`). Those must be wrapped in <Text> — raw text inside a
 * <View> crashes on iOS/Android.
 */
function isTextOnly(children: React.ReactNode): boolean {
  return React.Children.toArray(children).every((c) => typeof c === 'string' || typeof c === 'number');
}

/** Inline notice for disclaimers, privacy notes and warnings. */
export function Notice({ tone = 'info', title, children }: { tone?: Tone; title?: string; children: React.ReactNode }) {
  const p = usePalette();
  const config: Record<Tone, { bg: string; fg: string; icon: IconSymbolName }> = {
    info: { bg: p.accentSoft, fg: p.primary, icon: 'info.circle' },
    caution: { bg: p.cautionSoft, fg: p.caution, icon: 'exclamationmark.triangle.fill' },
    danger: { bg: p.dangerSoft, fg: p.danger, icon: 'exclamationmark.triangle.fill' },
    privacy: { bg: p.positiveSoft, fg: p.positive, icon: 'lock.fill' },
  };
  const c = config[tone];
  return (
    <View style={[styles.box, { backgroundColor: c.bg }]} accessibilityRole={tone === 'danger' ? 'alert' : undefined}>
      <IconSymbol name={c.icon} size={18} color={c.fg} style={styles.icon} />
      <View style={styles.text}>
        {title && (
          <AppText variant="bodyStrong" color={c.fg}>
            {title}
          </AppText>
        )}
        {isTextOnly(children) ? (
          <AppText variant="callout" tone="muted">
            {children}
          </AppText>
        ) : (
          children
        )}
      </View>
    </View>
  );
}

export function EmptyState({ title, body, action }: { title: string; body: string; action?: React.ReactNode }) {
  return (
    <View style={styles.empty}>
      <AppText variant="heading" align="center">
        {title}
      </AppText>
      <AppText variant="callout" tone="muted" align="center">
        {body}
      </AppText>
      {action}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { flexDirection: 'row', gap: Spacing.md, padding: Spacing.lg, borderRadius: Radius.md },
  icon: { marginTop: 2 },
  text: { flex: 1, gap: 2 },
  empty: { alignItems: 'center', gap: Spacing.sm, paddingVertical: Spacing.xxl, paddingHorizontal: Spacing.lg },
});
