import { router } from 'expo-router';
import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { AppText } from '@/components/ui/text';
import { Spacing } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import { ENERGY_LABELS, MOOD_LABELS, symptomLabel } from '@/lib/domain/symptoms';
import type { DailyLog } from '@/lib/domain/types';
import type { Suggestion } from '@/lib/insights/suggestions';

function go(s: Suggestion) {
  if (s.action === 'check-in') router.push('/check-in');
  else if (s.action === 'log-period') router.push('/log-period');
  else if (s.action === 'log-flow') router.push('/cycle');
}

/** Answers "What should I be tracking today?" */
export function TodayCard({ log, suggestions }: { log?: DailyLog; suggestions: Suggestion[] }) {
  const p = usePalette();
  const summary = log
    ? [
        log.mood !== undefined && `Mood: ${MOOD_LABELS[log.mood].toLowerCase()}`,
        log.energy !== undefined && `Energy: ${ENERGY_LABELS[log.energy].toLowerCase()}`,
        log.sleepHours !== undefined && `${log.sleepHours} h sleep`,
        log.pain !== undefined && `Pain ${log.pain}/10`,
        log.symptoms.length > 0 && log.symptoms.slice(0, 3).map(symptomLabel).join(', '),
      ].filter(Boolean)
    : [];

  return (
    <Card style={styles.card}>
      <View style={styles.header}>
        <AppText variant="heading">Today</AppText>
        {log && (
          <View style={[styles.done, { backgroundColor: p.positiveSoft }]}>
            <IconSymbol name="checkmark" size={14} color={p.positive} />
            <AppText variant="label" tone="positive">
              Checked in
            </AppText>
          </View>
        )}
      </View>

      {summary.length > 0 && (
        <AppText variant="callout" tone="muted">
          {summary.join(' · ')}
        </AppText>
      )}

      {suggestions.map((s) => (
        <Pressable
          key={s.id}
          accessibilityRole="button"
          onPress={() => go(s)}
          style={({ pressed }) => [styles.suggestion, { backgroundColor: p.surfaceMuted }, pressed && { opacity: 0.7 }]}>
          <AppText variant="callout" style={styles.flex}>
            {s.text}
          </AppText>
          <IconSymbol name="chevron.right" size={18} color={p.textSubtle} />
        </Pressable>
      ))}

      <Button
        label={log ? 'Edit today’s check-in' : 'Check in now'}
        variant={log ? 'secondary' : 'primary'}
        icon={log ? 'pencil' : 'plus'}
        onPress={() => router.push('/check-in')}
        fullWidth
      />
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: Spacing.md },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  done: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  suggestion: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, padding: Spacing.md, borderRadius: 12 },
  flex: { flex: 1 },
});
