import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, StyleSheet, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { EmptyState, Notice } from '@/components/ui/notice';
import { Screen } from '@/components/ui/screen';
import { AppText } from '@/components/ui/text';
import { TextField } from '@/components/ui/text-field';
import { Spacing } from '@/constants/theme';
import { useHealthStore } from '@/context/health-store';
import { usePalette } from '@/hooks/use-palette';
import { formatLong } from '@/lib/domain/dates';
import { newId } from '@/lib/domain/id';
import { LIMITS } from '@/lib/domain/validation';
import { addNote, removeNote } from '@/lib/store/mutations';
import { confirmDestructive } from '@/lib/ui/confirm';

/** Longer-form health notes: appointments, test results, questions to ask. */
export default function NotesScreen() {
  const p = usePalette();
  const { data, today, update } = useHealthStore();
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [error, setError] = useState<string>();

  const save = () => {
    let failure: string | undefined;
    update((d) => {
      const r = addNote(d, { id: newId(), date: today, title, body });
      if (!r.ok) {
        failure = r.errors[0];
        return d;
      }
      return r.value;
    });
    setError(failure);
    if (!failure) {
      setTitle('');
      setBody('');
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Screen edges={['bottom']}>
        <Card variant="flat" style={{ gap: Spacing.md }}>
          <TextField label="Title" value={title} onChangeText={setTitle} placeholder="e.g. GP appointment" maxLength={LIMITS.nameMaxLength} />
          <TextField
            label="Note"
            value={body}
            onChangeText={setBody}
            multiline
            maxLength={LIMITS.notesMaxLength}
            placeholder="What was discussed, test results, questions for next time…"
          />
          {error && <Notice tone="danger">{error}</Notice>}
          <Button label="Add note" icon="plus" onPress={save} disabled={!title.trim() && !body.trim()} />
        </Card>

        {data.notes.length === 0 ? (
          <EmptyState title="No notes yet" body="Notes stay on this device and are included in your data export." />
        ) : (
          data.notes.map((n) => (
            <Card key={n.id} variant="flat" style={{ gap: Spacing.xs }}>
              <View style={styles.header}>
                <View style={styles.flex}>
                  <AppText variant="bodyStrong">{n.title}</AppText>
                  <AppText variant="caption" tone="subtle">
                    {formatLong(n.date)}
                  </AppText>
                </View>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Delete note ${n.title}`}
                  hitSlop={10}
                  onPress={() =>
                    confirmDestructive('Delete this note?', 'This can’t be undone.', 'Delete', () => update((d) => removeNote(d, n.id)))
                  }>
                  <IconSymbol name="trash" size={18} color={p.textSubtle} />
                </Pressable>
              </View>
              {!!n.body && (
                <AppText variant="callout" tone="muted" selectable>
                  {n.body}
                </AppText>
              )}
            </Card>
          ))
        )}
      </Screen>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.md },
  flex: { flex: 1 },
});
