import React from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/text';
import { Spacing } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';

/** EvaHealth leaf mark + wordmark (extracted from the original home header). */
export function Brand({ size = 'md', showWordmark = true }: { size?: 'sm' | 'md' | 'lg'; showWordmark?: boolean }) {
  const p = usePalette();
  const d = size === 'lg' ? 56 : size === 'sm' ? 30 : 42;
  const s = d / 42;
  const leafColor = p.primary === '#4A3B6B' ? '#F4EFFF' : p.primaryText;
  return (
    <View style={styles.row} accessibilityRole="image" accessibilityLabel="EvaHealth">
      <View style={[styles.mark, { width: d, height: d, borderRadius: d / 2, backgroundColor: p.primary }]}>
        <View
          style={{
            width: 14 * s,
            height: 22 * s,
            borderRadius: 12 * s,
            backgroundColor: leafColor,
            transform: [{ rotate: '-20deg' }],
          }}
        />
        <View
          style={{
            position: 'absolute',
            width: 6 * s,
            height: 14 * s,
            borderRadius: 10 * s,
            backgroundColor: leafColor,
            opacity: 0.7,
            transform: [{ rotate: '-20deg' }],
            top: 12 * s,
            left: 20 * s,
          }}
        />
      </View>
      {showWordmark && (
        <AppText variant={size === 'lg' ? 'heading' : 'label'} tone="primary" style={{ letterSpacing: 2.4 }}>
          EVA HEALTH
        </AppText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  mark: { alignItems: 'center', justifyContent: 'center' },
});
