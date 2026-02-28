import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { IconSymbol } from '@/components/ui/icon-symbol';
import { AppText } from '@/components/ui/text';
import { Radius, Spacing } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';
import type { DayStatus } from '@/lib/cycle/calendar';
import { formatLong, formatMonthYear, monthGrid, type ISODate } from '@/lib/domain/dates';

const WEEKDAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

export function MonthCalendar({
  month,
  onMonthChange,
  selected,
  onSelect,
  today,
  statusFor,
}: {
  month: ISODate;
  onMonthChange: (dir: -1 | 1) => void;
  selected: ISODate;
  onSelect: (d: ISODate) => void;
  today: ISODate;
  statusFor: (d: ISODate) => DayStatus;
}) {
  const p = usePalette();
  const weeks = monthGrid(month);

  return (
    <View style={styles.wrap}>
      <View style={styles.header}>
        <Pressable accessibilityRole="button" accessibilityLabel="Previous month" onPress={() => onMonthChange(-1)} hitSlop={10}>
          <IconSymbol name="chevron.left" size={22} color={p.primary} />
        </Pressable>
        <AppText variant="heading" accessibilityRole="header">
          {formatMonthYear(month)}
        </AppText>
        <Pressable accessibilityRole="button" accessibilityLabel="Next month" onPress={() => onMonthChange(1)} hitSlop={10}>
          <IconSymbol name="chevron.right" size={22} color={p.primary} />
        </Pressable>
      </View>

      <View style={styles.week}>
        {WEEKDAYS.map((w, i) => (
          <View key={i} style={styles.cell}>
            <AppText variant="caption" tone="subtle">
              {w}
            </AppText>
          </View>
        ))}
      </View>

      {weeks.map((week, wi) => (
        <View key={wi} style={styles.week}>
          {week.map((date, di) => {
            if (!date) return <View key={di} style={styles.cell} />;
            const s = statusFor(date);
            const isToday = date === today;
            const isSelected = date === selected;
            const future = date > today;

            let bg = 'transparent';
            let fg = future ? p.textMuted : p.text;
            let border: string | undefined;
            let dashed = false;
            if (s.logged) {
              bg = s.logged === 'spotting' ? p.phase.menstrualSoft : p.phase.menstrual;
              fg = s.logged === 'spotting' ? p.phase.menstrual : '#FFFFFF';
            } else if (s.predicted) {
              bg = p.phase.menstrualSoft;
              fg = p.phase.menstrual;
              border = p.phase.menstrual;
              dashed = true;
            } else if (s.possible) {
              border = p.phase.menstrual;
              dashed = true;
            } else if (s.fertile) {
              bg = p.phase.fertileSoft;
              fg = p.phase.fertile;
            }

            const label = [
              formatLong(date),
              s.logged && `period logged, ${s.logged} flow`,
              s.predicted && 'predicted period',
              s.possible && 'possible period',
              s.fertile && 'estimated fertile window',
              isToday && 'today',
            ]
              .filter(Boolean)
              .join(', ');

            return (
              <Pressable
                key={date}
                accessibilityRole="button"
                accessibilityLabel={label}
                accessibilityState={{ selected: isSelected }}
                onPress={() => onSelect(date)}
                style={styles.cell}>
                <View
                  style={[
                    styles.day,
                    { backgroundColor: bg },
                    border && { borderWidth: 1.5, borderColor: border, borderStyle: dashed ? 'dashed' : 'solid' },
                    isSelected && { borderWidth: 2, borderColor: p.primary, borderStyle: 'solid' },
                  ]}>
                  <AppText variant={isToday ? 'bodyStrong' : 'callout'} color={fg}>
                    {Number(date.slice(8))}
                  </AppText>
                  {isToday && <View style={[styles.todayDot, { backgroundColor: s.logged ? '#FFFFFF' : p.primary }]} />}
                </View>
              </Pressable>
            );
          })}
        </View>
      ))}

      <View style={styles.legend}>
        <Legend color={p.phase.menstrual} label="Period" />
        <Legend color={p.phase.menstrualSoft} border={p.phase.menstrual} dashed label="Predicted" />
        <Legend color={p.phase.fertileSoft} label="Est. fertile" />
      </View>
    </View>
  );
}

function Legend({ color, border, dashed, label }: { color: string; border?: string; dashed?: boolean; label: string }) {
  return (
    <View style={styles.legendItem}>
      <View
        style={[
          styles.legendSwatch,
          { backgroundColor: color },
          border && { borderWidth: 1.5, borderColor: border, borderStyle: dashed ? 'dashed' : 'solid' },
        ]}
      />
      <AppText variant="caption" tone="muted">
        {label}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: Spacing.xs },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: Spacing.sm },
  week: { flexDirection: 'row' },
  cell: { flex: 1, alignItems: 'center', paddingVertical: 3 },
  day: { width: 40, height: 40, borderRadius: Radius.pill, alignItems: 'center', justifyContent: 'center' },
  todayDot: { position: 'absolute', bottom: 5, width: 4, height: 4, borderRadius: 2 },
  legend: { flexDirection: 'row', gap: Spacing.lg, justifyContent: 'center', marginTop: Spacing.md },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  legendSwatch: { width: 14, height: 14, borderRadius: 7 },
});
