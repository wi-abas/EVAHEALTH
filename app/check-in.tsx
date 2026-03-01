import { router, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, StyleSheet, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Chip } from '@/components/ui/chip';
import { Notice } from '@/components/ui/notice';
import { ScalePicker } from '@/components/ui/scale-picker';
import { Screen } from '@/components/ui/screen';
import { Stepper } from '@/components/ui/stepper';
import { AppText } from '@/components/ui/text';
import { TextField } from '@/components/ui/text-field';
import { Spacing } from '@/constants/theme';
import { useHealthStore } from '@/context/health-store';
import { formatLong, isISODate, type ISODate } from '@/lib/domain/dates';
import {
  ENERGY_LABELS,
  MOOD_LABELS,
  SLEEP_QUALITY_LABELS,
  SYMPTOM_CATEGORIES,
  symptomLabel,
  symptomsInCategory,
  isKnownSymptom,
} from '@/lib/domain/symptoms';
import type { Scale5 } from '@/lib/domain/types';
import { LIMITS } from '@/lib/domain/validation';
import { deleteLog, upsertLog } from '@/lib/store/mutations';

export default function CheckInScreen() {
  const params = useLocalSearchParams<{ date?: string }>();
  const { data, today, update } = useHealthStore();
  const date: ISODate = params.date && isISODate(params.date) && params.date <= today ? params.date : today;
  const existing = data.logs[date];

  const [mood, setMood] = useState<number | undefined>(existing?.mood);
  const [energy, setEnergy] = useState<number | undefined>(existing?.energy);
  const [sleepHours, setSleepHours] = useState<number | undefined>(existing?.sleepHours);
  const [sleepQuality, setSleepQuality] = useState<number | undefined>(existing?.sleepQuality);
  const [pain, setPain] = useState<number | undefined>(existing?.pain);
  const [symptoms, setSymptoms] = useState<string[]>(existing?.symptoms ?? []);
  const [notes, setNotes] = useState(existing?.notes ?? '');
  const [errors, setErrors] = useState<string[]>([]);

  const toggle = (id: string) => setSymptoms((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
  const unknown = symptoms.filter((s) => !isKnownSymptom(s));

  const save = () => {
    let failure: string[] | null = null;
    update((d) => {
      const r = upsertLog(
        d,
        {
          date,
          mood: mood as Scale5 | undefined,
          energy: energy as Scale5 | undefined,
          sleepHours,
          sleepQuality: sleepQuality as Scale5 | undefined,
          pain,
          symptoms,
          notes,
        },
        today
      );
      if (!r.ok) {
        failure = r.errors;
        return d;
      }
      return r.value;
    });
    if (failure) setErrors(failure);
    else router.back();
  };

  const remove = () =>
    Alert.alert('Delete this check-in?', 'This removes the entry for this day. It can’t be undone.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          update((d) => deleteLog(d, date));
          router.back();
        },
      },
    ]);

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Screen edges={['bottom']} eyebrow={date === today ? 'Today' : 'Check-in'} title={formatLong(date)} subtitle="Log only what you want — everything is optional.">
        <Card variant="flat" style={styles.card}>
          <ScalePicker label="Mood" value={mood} onChange={setMood} labels={MOOD_LABELS} />
          <ScalePicker label="Energy" value={energy} onChange={setEnergy} labels={ENERGY_LABELS} />
        </Card>

        <Card variant="flat" style={styles.card}>
          <Stepper
            label="Sleep last night"
            value={sleepHours}
            onChange={setSleepHours}
            step={0.5}
            min={0}
            max={LIMITS.sleepHoursMax}
            initial={7.5}
            format={(v) => `${v} h`}
          />
          <ScalePicker label="Sleep quality" value={sleepQuality} onChange={setSleepQuality} labels={SLEEP_QUALITY_LABELS} />
        </Card>

        <Card variant="flat" style={styles.card}>
          <ScalePicker label="Pain" value={pain} onChange={setPain} min={0} max={10} lowHint="None" highHint="Worst imaginable" />
        </Card>

        <Card variant="flat" style={styles.card}>
          <AppText variant="heading">Symptoms</AppText>
          {SYMPTOM_CATEGORIES.map((cat) => (
            <View key={cat.id} style={styles.category}>
              <AppText variant="label" tone="muted">
                {cat.label.toUpperCase()}
              </AppText>
              <View style={styles.chips}>
                {symptomsInCategory(cat.id).map((s) => (
                  <Chip key={s.id} label={s.label} selected={symptoms.includes(s.id)} onPress={() => toggle(s.id)} />
                ))}
              </View>
            </View>
          ))}
          {unknown.length > 0 && (
            <View style={styles.chips}>
              {unknown.map((s) => (
                <Chip key={s} label={symptomLabel(s)} selected onPress={() => toggle(s)} />
              ))}
            </View>
          )}
        </Card>

        <TextField
          label="Notes"
          value={notes}
          onChangeText={setNotes}
          placeholder="Anything else worth remembering?"
          multiline
          maxLength={LIMITS.notesMaxLength}
          hint="Notes stay on your device. Eva only reads them if you ask about your notes."
        />

        {pain !== undefined && pain >= 8 && (
          <Notice tone="caution">
            Severe pain is worth getting checked. If it is sudden, very intense or comes with fainting, fever or heavy
            bleeding, seek urgent medical help (112 in the EU).
          </Notice>
        )}
        {errors.length > 0 && <Notice tone="danger">{errors.join('\n')}</Notice>}

        <Button label="Save check-in" onPress={save} fullWidth />
        {existing && <Button label="Delete check-in" variant="ghost" onPress={remove} />}
      </Screen>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  card: { gap: Spacing.xl },
  category: { gap: Spacing.sm },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
});
