import React, { useState } from 'react';
import { Share, StyleSheet, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { SwitchRow, ValueRow } from '@/components/ui/list-row';
import { Notice } from '@/components/ui/notice';
import { Screen } from '@/components/ui/screen';
import { Section } from '@/components/ui/section';
import { AppText } from '@/components/ui/text';
import { Spacing } from '@/constants/theme';
import { useHealthStore } from '@/context/health-store';
import { CLOUD_AI_NOTICE, MINOR_NOTICE, PRIVACY_POINTS, PRIVACY_VERSION } from '@/lib/content/privacy';
import { forgetCloudIdentity } from '@/lib/eva/cloud-client';
import { exportJSON } from '@/lib/export/export';
import { deviceStorage } from '@/lib/storage/device-storage';
import { updateConsent } from '@/lib/store/mutations';
import { cloudConfigured } from '@/lib/supabase';
import { confirmDestructive } from '@/lib/ui/confirm';

const fmt = (iso?: string) => (iso ? new Date(iso).toLocaleDateString() : '—');

export default function PrivacyScreen() {
  const { data, update, wipeAll } = useHealthStore();
  const c = data.consent;
  const [status, setStatus] = useState<string>();

  const setCloud = (on: boolean) => {
    if (!on) {
      update((d) => updateConsent(d, { cloudAiEnabled: false }));
      forgetCloudIdentity(deviceStorage).catch(() => {});
      return;
    }
    const enable = () => update((d) => updateConsent(d, { cloudAiEnabled: true }));
    // Re-use the confirm dialog as an explicit, informed opt-in.
    confirmDestructive('Turn on cloud replies?', CLOUD_AI_NOTICE, 'Turn on', enable);
  };

  const exportData = async () => {
    try {
      await Share.share({ message: exportJSON(data), title: 'EvaHealth data export' });
    } catch {
      setStatus('Couldn’t open the share sheet on this device.');
    }
  };

  const deleteEverything = () =>
    confirmDestructive(
      'Delete all your data?',
      'This permanently removes every period, check-in, note, medication and chat from this device and signs out any cloud identity. It cannot be undone. Consider exporting first.',
      'Delete everything',
      async () => {
        await forgetCloudIdentity(deviceStorage).catch(() => {});
        await wipeAll();
      }
    );

  return (
    <Screen edges={['bottom']}>
      <Notice tone="privacy" title="Stored on this device">
        Your health data is kept only on this phone. EvaHealth has no account and no server copy of your entries.
      </Notice>

      <Section title="Eva AI">
        <Card variant="flat" padding={Spacing.lg}>
          <SwitchRow
            label="Let Eva use my entries"
            description="Eva reads your records on this device to personalise answers."
            value={c.aiContextEnabled}
            onValueChange={(v) => update((d) => updateConsent(d, { aiContextEnabled: v }))}
          />
          <SwitchRow
            divider
            label="Cloud replies"
            description={
              cloudConfigured
                ? 'Send a minimised summary to our server for more conversational answers.'
                : 'Not available in this build.'
            }
            value={c.cloudAiEnabled}
            onValueChange={setCloud}
            disabled={!cloudConfigured || !c.aiContextEnabled}
          />
          <SwitchRow
            divider
            label="Keep chat history"
            description="Turning this off deletes saved conversations."
            value={c.chatHistoryEnabled}
            onValueChange={(v) => update((d) => updateConsent(d, { chatHistoryEnabled: v }))}
          />
        </Card>
        {c.cloudAiEnabled && <AppText variant="caption" tone="muted">{CLOUD_AI_NOTICE}</AppText>}
        {c.isMinor && <Notice tone="info">{MINOR_NOTICE}</Notice>}
      </Section>

      <Section title="Your data">
        <Card variant="flat" style={{ gap: Spacing.md }}>
          <AppText variant="callout" tone="muted">
            Export a complete copy of everything EvaHealth stores, in a machine-readable format.
          </AppText>
          <Button label="Export all data" icon="square.and.arrow.up" variant="secondary" onPress={exportData} />
          {status && <AppText variant="caption" tone="danger">{status}</AppText>}
        </Card>
        <Card variant="flat" style={{ gap: Spacing.md }}>
          <AppText variant="callout" tone="muted">
            Permanently delete all data on this device. This also withdraws your health-data consent.
          </AppText>
          <Button label="Delete all data" icon="trash" variant="danger" onPress={deleteEverything} />
        </Card>
      </Section>

      <Section title="Consent record">
        <Card variant="flat" padding={Spacing.lg}>
          <ValueRow label="Privacy notice accepted" value={fmt(c.privacyAcceptedAt)} />
          <ValueRow divider label="Health-data consent" value={fmt(c.healthDataConsentAt)} />
          <ValueRow divider label="Notice version" value={PRIVACY_VERSION} />
        </Card>
      </Section>

      <Section title="How we handle your data">
        <View style={styles.points}>
          {PRIVACY_POINTS.map((pt) => (
            <View key={pt.title} style={{ gap: 2 }}>
              <AppText variant="bodyStrong">{pt.title}</AppText>
              <AppText variant="callout" tone="muted">
                {pt.body}
              </AppText>
            </View>
          ))}
        </View>
      </Section>
    </Screen>
  );
}

const styles = StyleSheet.create({
  points: { gap: Spacing.lg },
});
