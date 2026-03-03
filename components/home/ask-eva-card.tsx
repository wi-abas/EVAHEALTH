import { router } from 'expo-router';
import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Card } from '@/components/ui/card';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { AppText } from '@/components/ui/text';
import { Spacing } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';

export const SUGGESTED_QUESTIONS = [
  'Why have I been feeling tired lately?',
  'When is my next period likely?',
  'Summarise my last two weeks',
  'What is the luteal phase?',
];

export function AskEvaCard() {
  const p = usePalette();
  return (
    <Card variant="tinted" tint={p.primarySoft} style={styles.card}>
      <View style={styles.header}>
        <View style={[styles.icon, { backgroundColor: p.primary }]}>
          <IconSymbol name="sparkles" size={18} color={p.primaryText} />
        </View>
        <View style={styles.flex}>
          <AppText variant="heading">Ask Eva</AppText>
          <AppText variant="caption" tone="muted">
            Answers grounded in your entries — never a diagnosis.
          </AppText>
        </View>
      </View>
      <View style={styles.chips}>
        {SUGGESTED_QUESTIONS.slice(0, 3).map((q) => (
          <Pressable
            key={q}
            accessibilityRole="button"
            onPress={() => router.push({ pathname: '/chat', params: { q } })}
            style={({ pressed }) => [styles.q, { backgroundColor: p.surface }, pressed && { opacity: 0.7 }]}>
            <AppText variant="callout">{q}</AppText>
          </Pressable>
        ))}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: Spacing.md },
  header: { flexDirection: 'row', gap: Spacing.md, alignItems: 'center' },
  icon: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  flex: { flex: 1 },
  chips: { gap: Spacing.sm },
  q: { paddingHorizontal: Spacing.md, paddingVertical: Spacing.sm + 2, borderRadius: 12 },
});
