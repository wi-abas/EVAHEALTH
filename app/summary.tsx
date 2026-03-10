import React, { useMemo, useState } from 'react';
import { Platform, Share, StyleSheet } from 'react-native';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Notice } from '@/components/ui/notice';
import { Screen } from '@/components/ui/screen';
import { SegmentedControl } from '@/components/ui/segmented-control';
import { AppText } from '@/components/ui/text';
import { FontFamily } from '@/constants/theme';
import { useHealthStore } from '@/context/health-store';
import { appointmentSummary } from '@/lib/export/export';

export default function SummaryScreen() {
  const { data, cycle, report, today } = useHealthStore();
  const [days, setDays] = useState<30 | 90 | 180>(90);
  const [status, setStatus] = useState<string>();
  const text = useMemo(() => appointmentSummary(data, cycle, report, today, days), [data, cycle, report, today, days]);

  const share = async () => {
    try {
      await Share.share({ message: text, title: 'EvaHealth summary' });
      setStatus(undefined);
    } catch {
      setStatus(
        Platform.OS === 'web'
          ? 'Sharing isn’t available in this browser. Select the text below to copy it.'
          : 'Couldn’t open the share sheet.'
      );
    }
  };

  return (
    <Screen edges={['bottom']}>
      <AppText tone="muted">
        A plain summary of what you’ve logged, to bring to a doctor or nurse. You choose who to share it with — it
        never leaves your device otherwise.
      </AppText>
      <SegmentedControl
        accessibilityLabel="Period"
        options={[
          { value: 30, label: '30 days' },
          { value: 90, label: '90 days' },
          { value: 180, label: '6 months' },
        ]}
        value={days}
        onChange={setDays}
      />
      <Button label="Share summary" icon="square.and.arrow.up" onPress={share} fullWidth />
      {status && <Notice tone="info">{status}</Notice>}
      <Card variant="flat">
        <AppText variant="caption" style={styles.mono} selectable>
          {text}
        </AppText>
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  mono: { fontFamily: Platform.select({ ios: 'Menlo', android: 'monospace', default: FontFamily.regular }), lineHeight: 18 },
});
