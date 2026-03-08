import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, StyleSheet, View } from 'react-native';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { DateField } from '@/components/ui/date-field';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { EmptyState, Notice } from '@/components/ui/notice';
import { Screen } from '@/components/ui/screen';
import { SegmentedControl } from '@/components/ui/segmented-control';
import { AppText } from '@/components/ui/text';
import { TextField } from '@/components/ui/text-field';
import { Spacing } from '@/constants/theme';
import { useHealthStore } from '@/context/health-store';
import { usePalette } from '@/hooks/use-palette';
import type { ISODate } from '@/lib/domain/dates';
import { newId } from '@/lib/domain/id';
import type { Medication, MedicationKind } from '@/lib/domain/types';
import { removeMedication, upsertMedication } from '@/lib/store/mutations';
import { confirmDestructive } from '@/lib/ui/confirm';

const KINDS: { value: MedicationKind; label: string }[] = [
  { value: 'medication', label: 'Medication' },
  { value: 'supplement', label: 'Supplement' },
  { value: 'contraception', label: 'Contraception' },
];

type Draft = Partial<Medication> & { id: string };

export default function MedicationsScreen() {
  const p = usePalette();
  const { data, today, update } = useHealthStore();
  const [draft, setDraft] = useState<Draft | null>(null);
  const [errors, setErrors] = useState<string[]>([]);

  const save = () => {
    if (!draft) return;
    let failure: string[] | null = null;
    update((d) => {
      const r = upsertMedication(d, draft);
      if (!r.ok) {
        failure = r.errors;
        return d;
      }
      return r.value;
    });
    if (failure) setErrors(failure);
    else {
      setDraft(null);
      setErrors([]);
    }
  };

  const remove = (m: Medication) =>
    confirmDestructive(`Remove ${m.name}?`, 'This deletes the record from this device.', 'Remove', () =>
      update((d) => removeMedication(d, m.id))
    );

  const active = data.medications.filter((m) => !m.endDate || m.endDate >= today);
  const past = data.medications.filter((m) => m.endDate && m.endDate < today);

  if (draft) {
    const set = (patch: Partial<Medication>) => setDraft((d) => (d ? { ...d, ...patch } : d));
    return (
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <Screen edges={['bottom']}>
          <SegmentedControl options={KINDS} value={draft.kind} onChange={(kind) => set({ kind })} accessibilityLabel="Type" />
          <TextField label="Name" value={draft.name ?? ''} onChangeText={(name) => set({ name })} placeholder="e.g. Iron" />
          <TextField label="Dose (optional)" value={draft.dose ?? ''} onChangeText={(dose) => set({ dose })} placeholder="e.g. 14 mg" />
          <TextField label="How often (optional)" value={draft.schedule ?? ''} onChangeText={(schedule) => set({ schedule })} placeholder="e.g. Daily with breakfast" />
          <DateField label="Started (optional)" value={draft.startDate} onChange={(startDate?: ISODate) => set({ startDate })} />
          <DateField label="Stopped (optional)" value={draft.endDate} onChange={(endDate?: ISODate) => set({ endDate })} />
          <TextField label="Notes (optional)" value={draft.notes ?? ''} onChangeText={(notes) => set({ notes })} multiline />
          <Notice tone="info">
            This is a personal record. EvaHealth never suggests starting, stopping or changing a medication — please
            speak to a doctor or pharmacist about that.
          </Notice>
          {errors.length > 0 && <Notice tone="danger">{errors.join('\n')}</Notice>}
          <Button label="Save" onPress={save} fullWidth />
          <Button label="Cancel" variant="ghost" onPress={() => { setDraft(null); setErrors([]); }} />
        </Screen>
      </KeyboardAvoidingView>
    );
  }

  const row = (m: Medication) => (
    <Card key={m.id} variant="flat" onPress={() => setDraft({ ...m })} accessibilityLabel={`Edit ${m.name}`}>
      <View style={styles.row}>
        <View style={styles.flex}>
          <AppText variant="bodyStrong">{m.name}</AppText>
          <AppText variant="caption" tone="muted">
            {[m.dose, m.schedule, m.startDate && `since ${m.startDate}`, m.endDate && `until ${m.endDate}`].filter(Boolean).join(' · ') || 'No details'}
          </AppText>
        </View>
        <Badge label={KINDS.find((k) => k.value === m.kind)?.label ?? m.kind} tone={m.kind === 'contraception' ? 'primary' : 'neutral'} />
        <Pressable accessibilityRole="button" accessibilityLabel={`Remove ${m.name}`} onPress={() => remove(m)} hitSlop={10}>
          <IconSymbol name="trash" size={18} color={p.textSubtle} />
        </Pressable>
      </View>
    </Card>
  );

  return (
    <Screen edges={['bottom']}>
      {data.medications.length === 0 ? (
        <EmptyState
          title="Nothing recorded yet"
          body="Keep track of medications, supplements and contraception so you have them to hand at appointments."
        />
      ) : (
        <>
          {active.length > 0 && <AppText variant="label" tone="muted">CURRENT</AppText>}
          {active.map(row)}
          {past.length > 0 && <AppText variant="label" tone="muted">PAST</AppText>}
          {past.map(row)}
        </>
      )}
      <Button label="Add" icon="plus" onPress={() => setDraft({ id: newId(), kind: 'medication' })} fullWidth />
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  flex: { flex: 1, gap: 2 },
});
