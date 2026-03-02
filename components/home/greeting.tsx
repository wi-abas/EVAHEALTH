import React from 'react';
import { StyleSheet, View } from 'react-native';

import { Brand } from '@/components/brand';
import { AppText } from '@/components/ui/text';
import { Spacing } from '@/constants/theme';
import { formatLong, type ISODate } from '@/lib/domain/dates';

export function greetingFor(hour: number): string {
  if (hour < 5) return 'Good night';
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}

export function Greeting({ name, today }: { name?: string; today: ISODate }) {
  const hello = greetingFor(new Date().getHours());
  return (
    <View style={styles.wrap}>
      <View style={styles.top}>
        <Brand size="sm" showWordmark={false} />
        <AppText variant="overline" tone="subtle">
          {formatLong(today).toUpperCase()}
        </AppText>
      </View>
      <AppText variant="display" accessibilityRole="header">
        {name ? `${hello}, ${name}` : hello}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: Spacing.md },
  top: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
});
