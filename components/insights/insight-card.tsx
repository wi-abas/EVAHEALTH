import React from 'react';
import { StyleSheet, View } from 'react-native';

import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { IconSymbol, type IconSymbolName } from '@/components/ui/icon-symbol';
import { AppText } from '@/components/ui/text';
import { Spacing } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import type { Insight, InsightKind } from '@/lib/insights/engine';

const KIND: Record<InsightKind, { label: string; tone: 'neutral' | 'primary' | 'positive' | 'caution'; icon: IconSymbolName }> = {
  observation: { label: 'Observation', tone: 'neutral', icon: 'note.text' },
  correlation: { label: 'Correlation', tone: 'primary', icon: 'chart.line.uptrend.xyaxis' },
  pattern: { label: 'Cycle pattern', tone: 'primary', icon: 'drop.fill' },
  change: { label: 'This week', tone: 'neutral', icon: 'arrow.up.right' },
  signal: { label: 'Worth discussing', tone: 'caution', icon: 'bandage.fill' },
};

export function InsightCard({ insight, compact }: { insight: Insight; compact?: boolean }) {
  const p = usePalette();
  const k = KIND[insight.kind];
  const icon: IconSymbolName =
    insight.kind === 'change' && insight.title.includes(' down ') ? 'arrow.down.right' : k.icon;
  const iconColor =
    insight.tone === 'positive' ? p.positive : insight.tone === 'negative' ? p.caution : insight.kind === 'signal' ? p.caution : p.primary;

  return (
    <Card variant="flat" style={styles.card}>
      <View style={styles.top}>
        <View style={[styles.icon, { backgroundColor: p.accentSoft }]}>
          <IconSymbol name={icon} size={18} color={iconColor} />
        </View>
        <Badge label={k.label} tone={k.tone} />
      </View>
      <AppText variant="bodyStrong">{insight.title}</AppText>
      {!compact && (
        <AppText variant="callout" tone="muted">
          {insight.body}
        </AppText>
      )}
      <AppText variant="caption" tone="subtle">
        {insight.evidence}
      </AppText>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: Spacing.sm },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  icon: { width: 32, height: 32, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
});
