import { useLocalSearchParams } from 'expo-router';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { MessageBubble } from '@/components/eva/message-bubble';
import { SUGGESTED_QUESTIONS } from '@/components/home/ask-eva-card';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { AppText } from '@/components/ui/text';
import { FontFamily, Radius, Spacing } from '@/constants/theme';
import { useHealthStore } from '@/context/health-store';
import { usePalette } from '@/hooks/use-palette';
import { newId } from '@/lib/domain/id';
import type { ChatMessage } from '@/lib/domain/types';
import { createCloudClient } from '@/lib/eva/cloud-client';
import { askEva } from '@/lib/eva/eva';
import { deviceStorage } from '@/lib/storage/device-storage';
import { appendChat, clearChat } from '@/lib/store/mutations';
import { confirmDestructive } from '@/lib/ui/confirm';

const MAX_INPUT = 1000;

export default function EvaScreen() {
  const p = usePalette();
  const params = useLocalSearchParams<{ q?: string }>();
  const { data, cycle, report, today, update } = useHealthStore();
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  // When history is off, the conversation lives only in memory.
  const [ephemeral, setEphemeral] = useState<ChatMessage[]>([]);
  const scrollRef = useRef<ScrollView>(null);
  const cloud = useMemo(() => createCloudClient(deviceStorage), []);

  const messages = data.consent.chatHistoryEnabled ? data.chat : ephemeral;

  useEffect(() => {
    if (params.q) setInput(String(params.q).slice(0, MAX_INPUT));
  }, [params.q]);

  useEffect(() => {
    const t = setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 50);
    return () => clearTimeout(t);
  }, [messages.length, sending]);

  const record = (msgs: ChatMessage[]) => {
    if (data.consent.chatHistoryEnabled) update((d) => appendChat(d, msgs));
    else setEphemeral((e) => [...e, ...msgs]);
  };

  const send = async (text = input) => {
    const question = text.trim();
    if (!question || sending) return;
    setInput('');
    const userMsg: ChatMessage = { id: newId(), role: 'user', content: question, createdAt: new Date().toISOString() };
    record([userMsg]);
    setSending(true);
    try {
      const reply = await askEva({
        question,
        data: { ...data, chat: messages },
        cycle,
        report,
        today,
        cloud: data.consent.cloudAiEnabled ? cloud : undefined,
        newId,
      });
      record([reply]);
    } finally {
      setSending(false);
    }
  };

  const clear = () =>
    confirmDestructive('Clear conversation?', 'This deletes your chat with Eva from this device.', 'Clear', () => {
      update(clearChat);
      setEphemeral([]);
    });

  const modeLabel = !data.consent.aiContextEnabled
    ? 'Personal context off'
    : data.consent.cloudAiEnabled && cloud
      ? 'Cloud replies on'
      : 'On-device';

  return (
    <SafeAreaView edges={['top']} style={[styles.safe, { backgroundColor: p.background }]}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={Platform.OS === 'ios' ? 80 : 0}>
        <View style={styles.header}>
          <View style={styles.flex}>
            <AppText variant="title">Eva</AppText>
            <AppText variant="caption" tone="muted">
              {`Your health companion · ${modeLabel}`}
            </AppText>
          </View>
          {messages.length > 0 && (
            <Pressable accessibilityRole="button" accessibilityLabel="Clear conversation" onPress={clear} hitSlop={10}>
              <IconSymbol name="trash" size={20} color={p.textMuted} />
            </Pressable>
          )}
        </View>

        <ScrollView ref={scrollRef} contentContainerStyle={styles.messages} keyboardShouldPersistTaps="handled">
          {messages.length === 0 && (
            <View style={styles.intro}>
              <AppText variant="heading">Hi{data.profile.name ? ` ${data.profile.name}` : ''}, I’m Eva.</AppText>
              <AppText variant="callout" tone="muted">
                I can explain health terms, summarise what you’ve logged, and point out patterns in your entries. I
                always say when something is an estimate, and I’ll tell you when it’s worth seeing a professional. I
                can’t diagnose or recommend medication.
              </AppText>
              <View style={styles.suggestions}>
                {SUGGESTED_QUESTIONS.map((q) => (
                  <Pressable
                    key={q}
                    accessibilityRole="button"
                    onPress={() => send(q)}
                    style={({ pressed }) => [styles.suggestion, { backgroundColor: p.surface, borderColor: p.border }, pressed && { opacity: 0.7 }]}>
                    <AppText variant="callout">{q}</AppText>
                  </Pressable>
                ))}
              </View>
              <AppText variant="caption" tone="subtle">
                In an emergency call 112. Eva is not a substitute for medical care.
              </AppText>
            </View>
          )}
          {messages.map((m) => (
            <MessageBubble key={m.id} message={m} />
          ))}
          {sending && (
            <View style={[styles.typing, { backgroundColor: p.surface }]} accessibilityLabel="Eva is replying">
              <ActivityIndicator size="small" color={p.primary} />
              <AppText variant="caption" tone="muted">
                Eva is looking at your entries…
              </AppText>
            </View>
          )}
        </ScrollView>

        <View style={[styles.inputBar, { borderTopColor: p.border, backgroundColor: p.background }]}>
          <TextInput
            value={input}
            onChangeText={(t) => setInput(t.slice(0, MAX_INPUT))}
            placeholder="Ask Eva anything about your health"
            placeholderTextColor={p.textSubtle}
            multiline
            accessibilityLabel="Message Eva"
            style={[styles.input, { backgroundColor: p.surface, color: p.text, borderColor: p.border }]}
            onSubmitEditing={() => send()}
            blurOnSubmit={false}
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Send"
            disabled={!input.trim() || sending}
            onPress={() => send()}
            style={[styles.send, { backgroundColor: p.primary, opacity: !input.trim() || sending ? 0.4 : 1 }]}>
            <IconSymbol name="paperplane.fill" size={18} color={p.primaryText} />
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  flex: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: Spacing.gutter, paddingTop: Spacing.sm, paddingBottom: Spacing.md },
  messages: { paddingHorizontal: Spacing.gutter, paddingBottom: Spacing.xl, gap: Spacing.md },
  intro: { gap: Spacing.md, paddingTop: Spacing.sm },
  suggestions: { gap: Spacing.sm },
  suggestion: { borderWidth: 1, borderRadius: Radius.md, paddingHorizontal: Spacing.lg, paddingVertical: Spacing.md },
  typing: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, alignSelf: 'flex-start', paddingHorizontal: Spacing.lg, paddingVertical: Spacing.md, borderRadius: Radius.lg },
  inputBar: { flexDirection: 'row', alignItems: 'flex-end', gap: Spacing.sm, padding: Spacing.md, borderTopWidth: StyleSheet.hairlineWidth },
  input: { flex: 1, fontFamily: FontFamily.regular, fontSize: 15, borderWidth: 1, borderRadius: Radius.lg, paddingHorizontal: Spacing.lg, paddingTop: 12, paddingBottom: 12, maxHeight: 120 },
  send: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
});
