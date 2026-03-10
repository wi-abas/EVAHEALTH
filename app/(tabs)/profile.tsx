import Constants from 'expo-constants';
import { router } from 'expo-router';
import React from 'react';
import { StyleSheet, View } from 'react-native';

import { Card } from '@/components/ui/card';
import { LinkRow } from '@/components/ui/list-row';
import { Screen } from '@/components/ui/screen';
import { Section } from '@/components/ui/section';
import { SegmentedControl } from '@/components/ui/segmented-control';
import { AppText } from '@/components/ui/text';
import { Spacing } from '@/constants/theme';
import { useHealthStore } from '@/context/health-store';
import { useThemePreference } from '@/context/theme-context';
import { usePalette } from '@/hooks/use-palette';
import { MEDICAL_DISCLAIMER } from '@/lib/content/privacy';
import { plural } from '@/lib/ui/plural';

export default function ProfileScreen() {
  const p = usePalette();
  const { data, age, today } = useHealthStore();
  const { preference, setPreference } = useThemePreference();
  const name = data.profile.name;
  const activeMeds = data.medications.filter((m) => !m.endDate || m.endDate >= today).length;

  return (
    <Screen title="Profile">
      <Card style={styles.profileCard}>
        <View style={[styles.avatar, { backgroundColor: p.primarySoft }]}>
          <AppText variant="title" tone="primary">
            {(name?.[0] ?? 'E').toUpperCase()}
          </AppText>
        </View>
        <View style={styles.flex}>
          <AppText variant="heading">{name ?? 'You'}</AppText>
          <AppText variant="caption" tone="muted">
            {[age !== undefined && `${age} years`, plural(Object.keys(data.logs).length, 'check-in'), plural(data.notes.length, 'note')]
              .filter(Boolean)
              .join(' · ')}
          </AppText>
        </View>
      </Card>

      <Section title="Health">
        <Card variant="flat" padding={Spacing.lg}>
          <LinkRow icon="heart.fill" label="Health profile" description="Cycle basics, conditions, allergies" onPress={() => router.push('/health-profile')} />
          <LinkRow
            divider
            icon="pills.fill"
            label="Medications & supplements"
            value={activeMeds ? String(activeMeds) : undefined}
            onPress={() => router.push('/medications')}
          />
          <LinkRow divider icon="note.text" label="Health notes" value={data.notes.length ? String(data.notes.length) : undefined} onPress={() => router.push('/notes')} />
          <LinkRow
            divider
            icon="square.and.arrow.up"
            label="Summary for appointments"
            description="A clear overview to share with a clinician"
            onPress={() => router.push('/summary')}
          />
        </Card>
      </Section>

      <Section title="Privacy & data">
        <Card variant="flat" padding={Spacing.lg}>
          <LinkRow
            icon="lock.fill"
            label="Privacy, Eva & your data"
            description={data.consent.cloudAiEnabled ? 'Cloud Eva replies on' : 'Everything stays on this device'}
            onPress={() => router.push('/privacy')}
          />
        </Card>
      </Section>

      <Section title="Appearance">
        <SegmentedControl
          accessibilityLabel="Theme"
          options={[
            { value: 'light', label: 'Light' },
            { value: 'dark', label: 'Dark' },
            { value: 'system', label: 'System' },
          ]}
          value={preference}
          onChange={setPreference}
        />
      </Section>

      <Card variant="muted">
        <AppText variant="caption" tone="muted">
          {MEDICAL_DISCLAIMER}
        </AppText>
        <AppText variant="caption" tone="subtle" style={{ marginTop: Spacing.sm }}>
          EvaHealth {Constants.expoConfig?.version ?? ''}
        </AppText>
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  profileCard: { flexDirection: 'row', alignItems: 'center', gap: Spacing.lg },
  avatar: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center' },
  flex: { flex: 1, gap: 2 },
});
