import React from 'react';
import { ScrollView, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';

import { Spacing } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';

import { AppText } from './text';

export type ScreenProps = {
  children: React.ReactNode;
  title?: string;
  subtitle?: string;
  /** Small uppercase line above the title. */
  eyebrow?: string;
  headerRight?: React.ReactNode;
  scroll?: boolean;
  edges?: Edge[];
  contentStyle?: StyleProp<ViewStyle>;
};

export function Screen({
  children,
  title,
  subtitle,
  eyebrow,
  headerRight,
  scroll = true,
  edges = ['top'],
  contentStyle,
}: ScreenProps) {
  const p = usePalette();
  const header = (title || eyebrow) && (
    <View style={styles.header}>
      <View style={styles.headerText}>
        {eyebrow && (
          <AppText variant="overline" tone="subtle">
            {eyebrow.toUpperCase()}
          </AppText>
        )}
        {title && (
          <AppText variant="title" accessibilityRole="header">
            {title}
          </AppText>
        )}
        {subtitle && (
          <AppText variant="callout" tone="muted">
            {subtitle}
          </AppText>
        )}
      </View>
      {headerRight}
    </View>
  );

  return (
    <SafeAreaView edges={edges} style={[styles.safe, { backgroundColor: p.background }]}>
      {scroll ? (
        <ScrollView
          contentContainerStyle={[styles.content, contentStyle]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled">
          {header}
          {children}
        </ScrollView>
      ) : (
        <View style={[styles.flex, contentStyle]}>
          {header && <View style={styles.fixedHeader}>{header}</View>}
          {children}
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  flex: { flex: 1 },
  content: { padding: Spacing.gutter, paddingBottom: Spacing.xxxl * 2, gap: Spacing.lg },
  header: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.md, marginBottom: Spacing.xs },
  headerText: { flex: 1, gap: 2 },
  fixedHeader: { paddingHorizontal: Spacing.gutter, paddingTop: Spacing.sm, paddingBottom: Spacing.md },
});
