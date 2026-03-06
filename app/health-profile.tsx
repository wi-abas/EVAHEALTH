import { router } from 'expo-router';
import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform } from 'react-native';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { DateField } from '@/components/ui/date-field';
import { Notice } from '@/components/ui/notice';
import { Screen } from '@/components/ui/screen';
import { Stepper } from '@/components/ui/stepper';
import { TextField } from '@/components/ui/text-field';
import { Spacing } from '@/constants/theme';
import { useHealthStore } from '@/context/health-store';
import { ageOn, type ISODate } from '@/lib/domain/dates';
import { LIMITS } from '@/lib/domain/validation';
import { updateProfile } from '@/lib/store/mutations';

const toLines = (xs: string[]) => xs.join('\n');
const fromLines = (s: string) => s.split('\n').map((x) => x.trim()).filter(Boolean);

export default function HealthProfileScreen() {
  const { data, today, update } = useHealthStore();
  const pr = data.profile;
  const [name, setName] = useState(pr.name ?? '');
  const [birthDate, setBirthDate] = useState<ISODate | undefined>(pr.birthDate);
  const [cycleLength, setCycleLength] = useState(pr.typicalCycleLength);
  const [periodLength, setPeriodLength] = useState(pr.typicalPeriodLength);
  const [conditions, setConditions] = useState(toLines(pr.conditions));
  const [allergies, setAllergies] = useState(toLines(pr.allergies));
  const [errors, setErrors] = useState<string[]>([]);

  const tooYoung = !!birthDate && ageOn(birthDate, today) < LIMITS.minimumAge;

  const save = () => {
    let failure: string[] | null = null;
    update((d) => {
      const r = updateProfile(d, {
        name,
        birthDate,
        typicalCycleLength: cycleLength,
        typicalPeriodLength: periodLength,
        conditions: fromLines(conditions),
        allergies: fromLines(allergies),
      });
      if (!r.ok) {
        failure = r.errors;
        return d;
      }
      // Age-dependent safeguards follow the (possibly corrected) birth date.
      const isMinor = birthDate ? ageOn(birthDate, today) < 18 : r.value.consent.isMinor;
      return { ...r.value, consent: { ...r.value.consent, isMinor } };
    });
    if (failure) setErrors(failure);
    else router.back();
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Screen edges={['bottom']}>
        <TextField label="Name (optional)" value={name} onChangeText={setName} maxLength={LIMITS.nameMaxLength} />
        <DateField
          label="Date of birth"
          value={birthDate}
          onChange={setBirthDate}
          hint="Used for age-appropriate reference ranges only."
          error={tooYoung ? `EvaHealth is designed for people aged ${LIMITS.minimumAge}+.` : undefined}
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

        <TextField
          label="Conditions (one per line)"
          value={conditions}
          onChangeText={setConditions}
          multiline
          placeholder="e.g. Diagnosed PCOS (2024)"
          hint="Only record diagnoses you have been given. Eva uses these as context, never to diagnose."
        />
        <TextField label="Allergies (one per line)" value={allergies} onChangeText={setAllergies} multiline />

        {errors.length > 0 && <Notice tone="danger">{errors.join('\n')}</Notice>}
        <Button label="Save" onPress={save} disabled={tooYoung || (!!pr.birthDate && !birthDate)} fullWidth />
      </Screen>
    </KeyboardAvoidingView>
  );
}
