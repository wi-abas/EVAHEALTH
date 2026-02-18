// Material Icons fallback for Android and web. iOS uses SF Symbols (icon-symbol.ios.tsx).

import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import type { SymbolWeight } from 'expo-symbols';
import type { ComponentProps } from 'react';
import type { OpaqueColorValue, StyleProp, TextStyle } from 'react-native';

/** SF Symbol name → Material Icon name. Add both when introducing an icon. */
export const ICON_MAPPING = {
  'house.fill': 'home',
  calendar: 'calendar-month',
  'chart.line.uptrend.xyaxis': 'insights',
  sparkles: 'auto-awesome',
  'person.crop.circle.fill': 'person',
  plus: 'add',
  'chevron.right': 'chevron-right',
  'chevron.left': 'chevron-left',
  xmark: 'close',
  'drop.fill': 'water-drop',
  'moon.fill': 'bedtime',
  'bolt.fill': 'bolt',
  'heart.fill': 'favorite',
  'face.smiling': 'mood',
  'exclamationmark.triangle.fill': 'warning',
  'lock.fill': 'lock',
  'square.and.arrow.up': 'ios-share',
  trash: 'delete',
  'paperplane.fill': 'send',
  'pills.fill': 'medication',
  'note.text': 'notes',
  'info.circle': 'info-outline',
  checkmark: 'check',
  pencil: 'edit',
  'arrow.up.right': 'trending-up',
  'arrow.down.right': 'trending-down',
  'shield.fill': 'shield',
  'leaf.fill': 'spa',
  'bandage.fill': 'healing',
  'bubble.left.and.bubble.right.fill': 'forum',
  'gearshape.fill': 'settings',
} as const satisfies Record<string, ComponentProps<typeof MaterialIcons>['name']>;

export type IconSymbolName = keyof typeof ICON_MAPPING;

export function IconSymbol({
  name,
  size = 24,
  color,
  style,
}: {
  name: IconSymbolName;
  size?: number;
  color: string | OpaqueColorValue;
  style?: StyleProp<TextStyle>;
  weight?: SymbolWeight;
}) {
  return <MaterialIcons color={color} size={size} name={ICON_MAPPING[name]} style={style} />;
}
