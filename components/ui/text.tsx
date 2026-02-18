import React from 'react';
import { Text, type TextProps } from 'react-native';

import { Typography, type Palette, type TypographyVariant } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';

type Tone = 'default' | 'muted' | 'subtle' | 'primary' | 'inverse' | 'positive' | 'caution' | 'danger';

export type AppTextProps = TextProps & {
  variant?: TypographyVariant;
  tone?: Tone;
  color?: string;
  align?: 'left' | 'center' | 'right';
};

function toneColor(p: Palette, tone: Tone) {
  switch (tone) {
    case 'muted':
      return p.textMuted;
    case 'subtle':
      return p.textSubtle;
    case 'primary':
      return p.primary;
    case 'inverse':
      return p.primaryText;
    case 'positive':
      return p.positive;
    case 'caution':
      return p.caution;
    case 'danger':
      return p.danger;
    default:
      return p.text;
  }
}

export function AppText({ variant = 'body', tone = 'default', color, align, style, ...rest }: AppTextProps) {
  const palette = usePalette();
  return (
    <Text
      {...rest}
      style={[Typography[variant], { color: color ?? toneColor(palette, tone) }, align && { textAlign: align }, style]}
    />
  );
}
