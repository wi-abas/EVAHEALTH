import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, StyleSheet, View } from 'react-native';

import { Brand } from '@/components/brand';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { DateField } from '@/components/ui/date-field';
import { SwitchRow } from '@/components/ui/list-row';
import { Notice } from '@/components/ui/notice';
import { Screen } from '@/components/ui/screen';
import { Stepper } from '@/components/ui/stepper';
import { AppText } from '@/components/ui/text';
import { TextField } from '@/components/ui/text-field';
import { Spacing } from '@/constants/theme';
import { useHealthStore } from '@/context/health-store';
import { usePalette } from '@/hooks/use-palette';
import { HEALTH_CONSENT_TEXT, MEDICAL_DISCLAIMER, MINOR_NOTICE, PRIVACY_POINTS } from '@/lib/content/privacy';
import { ageOn, type ISODate } from '@/lib/domain/dates';
import { LIMITS } from '@/lib/domain/validation';
import { completeOnboarding, logPeriodRange } from '@/lib/store/mutations';

const STEPS = ['welcome', 'privacy', 'about', 'cycle', 'eva'] as const;
type Step = (typeof STEPS)[number];

export default function OnboardingScreen() {
  const p = usePalette();
  const { update, today } = useHealthStore();
  const [step, setStep] = useState<Step>('welcome');
  const [privacyAccepted, setPrivacyAccepted] = useState(false);
  const [healthConsent, setHealthConsent] = useState(false);
  const [name, setName] = useState('');
  const [birthDate, setBirthDate] = useState<ISODate>();
  const [cycleLength, setCycleLength] = useState<number>();
  const [periodLength, setPeriodLength] = useState<number>();
  const [lastPeriod, setLastPeriod] = useState<ISODate>();
  const [aiContext, setAiContext] = useState(true);
  const [errors, setErrors] = useState<string[]>([]);

  const index = STEPS.indexOf(step);
  const age = birthDate ? ageOn(birthDate, today) : undefined;
  const tooYoung = age !== undefined && age < LIMITS.minimumAge;
  const futureBirth = !!birthDate && birthDate > today;
  const lastPeriodInvalid = !!lastPeriod && (lastPeriod > today || lastPeriod < '1990-01-01');

  const next = () => setStep(STEPS[Math.min(index + 1, STEPS.length - 1)]);
  const back = () => setStep(STEPS[Math.max(index - 1, 0)]);

  const finish = () => {
    let failure: string[] | null = null;
    update((d) => {
      const r = completeOnboarding(
        d,
        {
          name,
          birthDate: birthDate!,
          typicalCycleLength: cycleLength,
          typicalPeriodLength: periodLength,
          healthDataConsent: healthConsent,
          privacyAccepted,
          aiContextEnabled: aiContext,
        },
        today
      );
      if (!r.ok) {
        failure = r.errors;
        return d;
      }
      return lastPeriod && !lastPeriodInvalid
        ? logPeriodRange(r.value, lastPeriod, periodLength ?? 5, today)
        : r.value;
    });
    if (failure) setErrors(failure);
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Screen edges={['top', 'bottom']}>
        <View style={styles.progress} accessibilityLabel={`Step ${index + 1} of ${STEPS.length}`}>
          {STEPS.map((s, i) => (
            <View key={s} style={[styles.dot, { backgroundColor: i <= index ? p.primary : p.surfaceMuted }]} />
          ))}
        </View>

        {step === 'welcome' && (
          <View style={styles.step}>
            <Brand size="lg" />
            <AppText variant="display">Understand your body, one day at a time.</AppText>
            <AppText tone="muted">
              Track your cycle, symptoms, mood and sleep. EvaHealth turns your entries into patterns you can
              understand — and questions you can bring to your doctor.
            </AppText>
            <Card variant="muted">
              <AppText variant="callout" tone="muted">
                {MEDICAL_DISCLAIMER}
              </AppText>
            </Card>
            <Button label="Get started" onPress={next} fullWidth />
          </View>
        )}

        {step === 'privacy' && (
          <View style={styles.step}>
            <AppText variant="title">Your privacy comes first</AppText>
            <View style={styles.points}>
              {PRIVACY_POINTS.map((pt) => (
                <View key={pt.title} style={styles.point}>
                  <AppText variant="bodyStrong">{pt.title}</AppText>
                  <AppText variant="callout" tone="muted">
                    {pt.body}
                  </AppText>
                </View>
              ))}
            </View>
            <Card variant="flat">
              <Checkbox
                checked={privacyAccepted}
                onChange={setPrivacyAccepted}
                label="I have read the privacy notice"
              />
              <Checkbox
                checked={healthConsent}
                onChange={setHealthConsent}
                label="I consent to processing of my health data"
                description={HEALTH_CONSENT_TEXT}
              />
            </Card>
            <Button label="Continue" onPress={next} disabled={!privacyAccepted || !healthConsent} fullWidth />
            <Button label="Back" variant="ghost" onPress={back} />
          </View>
        )}

        {step === 'about' && (
          <View style={styles.step}>
            <AppText variant="title">A little about you</AppText>
            <TextField
              label="What should we call you? (optional)"
              value={name}
              onChangeText={setName}
              placeholder="First name or nickname"
              autoComplete="off"
              maxLength={LIMITS.nameMaxLength}
            />
            <DateField
              label="Date of birth"
              value={birthDate}
              onChange={setBirthDate}
              hint="Used to choose age-appropriate reference ranges. Never shared."
              error={
                futureBirth
                  ? 'That date is in the future.'
                  : tooYoung
                    ? `EvaHealth is designed for people aged ${LIMITS.minimumAge} and over.`
                    : undefined
              }
            />
            {age !== undefined && age >= LIMITS.minimumAge && age < 18 && <Notice tone="privacy">{MINOR_NOTICE}</Notice>}
            <Button label="Continue" onPress={next} disabled={!birthDate || tooYoung || futureBirth} fullWidth />
            <Button label="Back" variant="ghost" onPress={back} />
          </View>
        )}

        {step === 'cycle' && (
          <View style={styles.step}>
            <AppText variant="title">Your cycle</AppText>
            <AppText tone="muted">
              All optional. Rough answers are fine — EvaHealth learns from what you log and will rely on your history
              once you have a couple of cycles.
            </AppText>
            <DateField
              label="When did your last period start?"
              value={lastPeriod}
              onChange={setLastPeriod}
              error={lastPeriodInvalid ? 'Choose a date that isn’t in the future.' : undefined}
            />
            <Card variant="flat" style={{ gap: Spacing.lg }}>
              <Stepper
                label="Typical cycle length"
                value={cycleLength}
                onChange={setCycleLength}
                min={LIMITS.cycleLengthMin}
                max={LIMITS.cycleLengthMax}
                initial={28}
                format={(v) => `${v} d`}
              />
              <Stepper
                label="Typical period length"
                value={periodLength}
                onChange={setPeriodLength}
                min={LIMITS.periodLengthMin}
                max={LIMITS.periodLengthMax}
                initial={5}
                format={(v) => `${v} d`}
              />
            </Card>
            <Button label="Continue" onPress={next} disabled={lastPeriodInvalid} fullWidth />
            <Button label="Back" variant="ghost" onPress={back} />
          </View>
        )}

        {step === 'eva' && (
          <View style={styles.step}>
            <AppText variant="title">Meet Eva</AppText>
            <AppText tone="muted">
              Eva is your health companion. She can explain terms, summarise what you’ve logged and point out
              patterns — always making clear what is an estimate, and when to see a professional. Eva does not
              diagnose or prescribe.
            </AppText>
            <Card variant="flat">
              <SwitchRow
                label="Let Eva use my entries"
                description="Eva reads your entries on this device to personalise answers. You can change this any time."
                value={aiContext}
                onValueChange={setAiContext}
              />
            </Card>
            <Notice tone="privacy">
              Cloud replies are off. Eva answers on your device until you choose otherwise in Profile → Privacy.
            </Notice>
            {errors.length > 0 && <Notice tone="danger">{errors.join('\n')}</Notice>}
            <Button label="Start using EvaHealth" onPress={finish} fullWidth />
            <Button label="Back" variant="ghost" onPress={back} />
          </View>
        )}
      </Screen>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  progress: { flexDirection: 'row', gap: 6, marginBottom: Spacing.md },
  dot: { flex: 1, height: 4, borderRadius: 2 },
  step: { gap: Spacing.lg },
  points: { gap: Spacing.lg },
  point: { gap: 2 },
});
