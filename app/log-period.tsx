import { router } from 'expo-router';
import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Chip } from '@/components/ui/chip';
import { DateField } from '@/components/ui/date-field';
import { Notice } from '@/components/ui/notice';
import { Screen } from '@/components/ui/screen';
import { Stepper } from '@/components/ui/stepper';
import { AppText } from '@/components/ui/text';
import { Spacing } from '@/constants/theme';
import { useHealthStore } from '@/context/health-store';
import { addDays, diffDays, formatShort, type ISODate } from '@/lib/domain/dates';
import type { FlowLevel } from '@/lib/domain/types';
import { LIMITS } from '@/lib/domain/validation';
import { logPeriodRange } from '@/lib/store/mutations';

export default function LogPeriodScreen() {
  const { today, cycle, update } = useHealthStore();
  const [quick, setQuick] = useState<'today' | 'yesterday' | 'other'>('today');
  const [custom, setCustom] = useState<ISODate>();
  const [length, setLength] = useState<number>(cycle.stats.predictionPeriodLength);
  const [flow, setFlow] = useState<FlowLevel>('medium');

  const start = quick === 'today' ? today : quick === 'yesterday' ? addDays(today, -1) : custom;
  const invalid = !start || start > today;
  const daysSoFar = start && !invalid ? Math.min(length, diffDays(start, today) + 1) : 0;

  const save = () => {
    if (!start || invalid) return;
    update((d) => logPeriodRange(d, start, length, today, flow));
    router.back();
  };

  return (
    <Screen edges={['bottom']}>
      <AppText variant="title">When did it start?</AppText>
      <View style={styles.chips}>
        <Chip label="Today" selected={quick === 'today'} onPress={() => setQuick('today')} />
        <Chip label="Yesterday" selected={quick === 'yesterday'} onPress={() => setQuick('yesterday')} />
        <Chip label="Another day" selected={quick === 'other'} onPress={() => setQuick('other')} />
      </View>
      {quick === 'other' && (
        <DateField
          label="Start date"
          value={custom}
          onChange={setCustom}
          error={custom && custom > today ? 'Start date can’t be in the future.' : undefined}
        />
      )}

      <Card variant="flat" style={{ gap: Spacing.lg }}>
        <Stepper
          label="Length (days)"
          value={length}
          onChange={(v) => setLength(v ?? 1)}
          min={1}
          max={LIMITS.periodLengthMax}
        />
        <View style={{ gap: Spacing.sm }}>
          <AppText variant="bodyStrong">Flow</AppText>
          <View style={styles.chips}>
            {(['light', 'medium', 'heavy'] as const).map((f) => (
              <Chip key={f} label={f[0].toUpperCase() + f.slice(1)} selected={flow === f} onPress={() => setFlow(f)} />
            ))}
          </View>
        </View>
      </Card>

      {start && !invalid && (
        <Notice tone="info">
          {`This logs ${daysSoFar} day${daysSoFar === 1 ? '' : 's'} from ${formatShort(start)}. Future days aren’t filled in — tap days in the calendar to adjust flow or end your period early.`}
        </Notice>
      )}

      <Button label="Save period" onPress={save} disabled={invalid} fullWidth />
    </Screen>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
});
