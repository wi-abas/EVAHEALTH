import React from 'react';
import { StyleSheet, View } from 'react-native';

import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { AppText } from '@/components/ui/text';
import { Spacing } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import type { CycleSummary } from '@/lib/cycle/engine';
import { diffDays, formatShort, type ISODate } from '@/lib/domain/dates';
import { CONFIDENCE_LABEL, confidenceTone, PHASE_DESCRIPTION, PHASE_TITLE, phaseColors } from '@/lib/ui/phase';
import { plural } from '@/lib/ui/plural';

import { CycleTimeline } from './cycle-timeline';

export function nextPeriodText(summary: CycleSummary, today: ISODate): string | null {
  const next = summary.predictions[0];
  if (!next) return null;
  if (summary.phase.phase === 'late') {
    const d = summary.phase.daysLate ?? 0;
    return `${d} day${d === 1 ? '' : 's'} past the estimated window`;
  }
  if (summary.inPeriod) return `Next estimated around ${formatShort(next.start)}`;
  const inDays = diffDays(today, next.start);
  if (today >= next.earliest) return `Could start any day (window ${formatShort(next.earliest)} – ${formatShort(next.latest)})`;
  return `In about ${plural(inDays, 'day')} · ${formatShort(next.earliest)} – ${formatShort(next.latest)}`;
}

export function PhaseCard({ summary, today, compact }: { summary: CycleSummary; today: ISODate; compact?: boolean }) {
  const p = usePalette();
  const { phase, cycleDay, confidence } = summary.phase;
  const colors = phaseColors(p, phase);
  const next = nextPeriodText(summary, today);

  return (
    <Card variant="tinted" tint={colors.bg} padding={Spacing.xl}>
      <View style={styles.top}>
        <View style={styles.flex}>
          <AppText variant="overline" color={colors.fg}>
            {cycleDay ? `CYCLE DAY ${cycleDay}` : 'YOUR CYCLE'}
          </AppText>
          <AppText variant="title">{PHASE_TITLE[phase]}</AppText>
        </View>
        {phase !== 'unknown' && <Badge label={CONFIDENCE_LABEL[confidence]} tone={confidenceTone(confidence)} />}
      </View>

      {!compact && (
        <AppText variant="callout" tone="muted" style={styles.desc}>
          {PHASE_DESCRIPTION[phase]}
        </AppText>
      )}

      {phase !== 'unknown' && (
        <View style={styles.timeline}>
          <CycleTimeline summary={summary} />
        </View>
      )}

      {next && (
        <View style={styles.next}>
          <AppText variant="label" tone="muted">
            NEXT PERIOD
          </AppText>
          <AppText variant="bodyStrong">{next}</AppText>
          {summary.stats.source !== 'history' && (
            <AppText variant="caption" tone="subtle">
              {summary.stats.source === 'default'
                ? 'Based on a typical 28-day cycle until you log more periods.'
                : 'Based on the cycle length you told us until you log more periods.'}
            </AppText>
          )}
        </View>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.md },
  flex: { flex: 1, gap: 2 },
  desc: { marginTop: Spacing.sm },
  timeline: { marginTop: Spacing.lg },
  next: { marginTop: Spacing.lg, gap: 2 },
});
