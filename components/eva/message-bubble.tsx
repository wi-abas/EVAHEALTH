import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { AppText } from '@/components/ui/text';
import { FontFamily, Radius, Spacing, Typography } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import type { ChatMessage } from '@/lib/domain/types';

/** Renders **bold** spans; everything else is plain text (no HTML, no links). */
export function renderInline(text: string, color: string) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g).filter(Boolean);
  return parts.map((part, i) =>
    part.startsWith('**') && part.endsWith('**') ? (
      <Text key={i} style={{ fontFamily: FontFamily.semibold, color }}>
        {part.slice(2, -2)}
      </Text>
    ) : (
      <Text key={i}>{part}</Text>
    )
  );
}

export function MessageBubble({ message }: { message: ChatMessage }) {
  const p = usePalette();
  const mine = message.role === 'user';
  const emergency = message.safety === 'emergency';
  const bg = mine ? p.primary : emergency ? p.dangerSoft : p.surface;
  const fg = mine ? p.primaryText : p.text;

  return (
    <View style={[styles.row, mine ? styles.right : styles.left]}>
      <View
        style={[
          styles.bubble,
          { backgroundColor: bg },
          !mine && { borderWidth: StyleSheet.hairlineWidth, borderColor: emergency ? p.danger : p.border },
          mine ? styles.mine : styles.theirs,
        ]}
        accessibilityRole={emergency ? 'alert' : undefined}>
        <Text style={[Typography.callout, { color: fg }]} selectable>
          {renderInline(message.content, fg)}
        </Text>
      </View>
      {!mine && (message.sources?.length || message.origin) && (
        <AppText variant="caption" tone="subtle" style={styles.meta}>
          {[
            message.origin === 'cloud' ? 'Cloud reply' : 'On-device',
            message.sources?.length ? `Based on ${message.sources.join(' · ')}` : null,
          ]
            .filter(Boolean)
            .join(' — ')}
        </AppText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { maxWidth: '88%', gap: 4 },
  left: { alignSelf: 'flex-start' },
  right: { alignSelf: 'flex-end' },
  bubble: { paddingHorizontal: Spacing.lg, paddingVertical: Spacing.md, borderRadius: Radius.lg },
  mine: { borderBottomRightRadius: 6 },
  theirs: { borderBottomLeftRadius: 6 },
  meta: { paddingHorizontal: Spacing.sm },
});
