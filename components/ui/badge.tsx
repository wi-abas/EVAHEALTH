import React from 'react';
import { StyleSheet, View } from 'react-native';

import { Radius, Spacing } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';

import { AppText } from './text';

type Tone = 'neutral' | 'primary' | 'positive' | 'caution' | 'danger';

export function Badge({ label, tone = 'neutral', color, background }: {
  label: string;
  tone?: Tone;
  color?: string;
  background?: string;
}) {
  const p = usePalette();
  const map: Record<Tone, [string, string]> = {
    neutral: [p.surfaceMuted, p.textMuted],
    primary: [p.primarySoft, p.primary],
    positive: [p.positiveSoft, p.positive],
    caution: [p.cautionSoft, p.caution],
    danger: [p.dangerSoft, p.danger],
  };
  const [bg, fg] = map[tone];
  return (
    <View style={[styles.badge, { backgroundColor: background ?? bg }]}>
      <AppText variant="label" color={color ?? fg}>
        {label}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: 'flex-start',
    borderRadius: Radius.pill,
    paddingHorizontal: Spacing.sm + 2,
    paddingVertical: 3,
  },
});
