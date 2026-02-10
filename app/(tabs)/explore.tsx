import React from 'react';
import { StyleSheet, View } from 'react-native';

import ParallaxScrollView from '@/components/parallax-scroll-view';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Fonts } from '@/constants/theme';

const week = [
  { day: 'M', mood: 7, energy: 6 },
  { day: 'T', mood: 8, energy: 5 },
  { day: 'W', mood: 6, energy: 7 },
  { day: 'T', mood: 5, energy: 6 },
  { day: 'F', mood: 8, energy: 8 },
  { day: 'S', mood: 7, energy: 7 },
  { day: 'S', mood: 6, energy: 5 },
];

const logs = [
  { date: 'Today', phase: 'Luteal', mood: 8, energy: 6 },
  { date: 'Yesterday', phase: 'Luteal', mood: 7, energy: 7 },
  { date: '2 days ago', phase: 'Luteal', mood: 6, energy: 6 },
];

export default function InsightsScreen() {
  return (
    <ParallaxScrollView
      headerBackgroundColor={{ light: '#F7F2E9', dark: '#1E1A16' }}
      headerImage={
        <View style={styles.headerArt}>
          <View style={styles.sun} />
          <View style={styles.arc} />
          <View style={styles.arcSecondary} />
        </View>
      }>
      <ThemedView style={styles.hero}>
        <ThemedText style={styles.kicker}>Insights</ThemedText>
        <ThemedText style={styles.title}>Patterns that feel real.</ThemedText>
        <ThemedText style={styles.subTitle}>
          See how your mood and energy move with your cycle.
        </ThemedText>
      </ThemedView>

      <ThemedView style={styles.card}>
        <View style={styles.cardHeader}>
          <ThemedText style={styles.cardTitle}>Week at a glance</ThemedText>
          <ThemedText style={styles.cardTag}>Mood + Energy</ThemedText>
        </View>
        <View style={styles.chart}>
          {week.map((entry, index) => {
            const height = 28 + entry.mood * 6;
            const energyHeight = 20 + entry.energy * 5;
            return (
              <View key={`${entry.day}-${index}`} style={styles.chartCol}>
                <View style={[styles.energyBar, { height: energyHeight }]} />
                <View style={[styles.moodBar, { height }]} />
                <ThemedText style={styles.chartLabel}>{entry.day}</ThemedText>
              </View>
            );
          })}
        </View>
      </ThemedView>

      <ThemedView style={styles.card}>
        <ThemedText style={styles.cardTitle}>Cycle balance</ThemedText>
        <View style={styles.balanceRow}>
          <View style={styles.balanceItem}>
            <ThemedText style={styles.balanceValue}>38%</ThemedText>
            <ThemedText style={styles.balanceLabel}>Energy dip</ThemedText>
          </View>
          <View style={styles.balanceItem}>
            <ThemedText style={styles.balanceValue}>62%</ThemedText>
            <ThemedText style={styles.balanceLabel}>Stable mood</ThemedText>
          </View>
          <View style={styles.balanceItem}>
            <ThemedText style={styles.balanceValue}>4</ThemedText>
            <ThemedText style={styles.balanceLabel}>Streak days</ThemedText>
          </View>
        </View>
      </ThemedView>

      <ThemedView style={styles.card}>
        <ThemedText style={styles.cardTitle}>Recent check-ins</ThemedText>
        <View style={styles.logList}>
          {logs.map((log, index) => (
            <View key={`${log.date}-${index}`} style={styles.logRow}>
              <View style={styles.logDot} />
              <View style={styles.logMeta}>
                <ThemedText style={styles.logDate}>{log.date}</ThemedText>
                <ThemedText style={styles.logPhase}>{log.phase} phase</ThemedText>
              </View>
              <View style={styles.logScore}>
                <ThemedText style={styles.logScoreText}>{log.mood}/10</ThemedText>
                <ThemedText style={styles.logScoreLabel}>Mood</ThemedText>
              </View>
              <View style={styles.logScore}>
                <ThemedText style={styles.logScoreText}>{log.energy}/10</ThemedText>
                <ThemedText style={styles.logScoreLabel}>Energy</ThemedText>
              </View>
            </View>
          ))}
        </View>
      </ThemedView>
    </ParallaxScrollView>
  );
}

const styles = StyleSheet.create({
  headerArt: {
    height: 220,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sun: {
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: '#F6C08F',
    opacity: 0.85,
  },
  arc: {
    position: 'absolute',
    width: 220,
    height: 220,
    borderRadius: 110,
    borderWidth: 2,
    borderColor: '#E8B07A',
    top: -10,
  },
  arcSecondary: {
    position: 'absolute',
    width: 180,
    height: 180,
    borderRadius: 90,
    borderWidth: 1,
    borderColor: '#D8A26E',
    top: 10,
  },
  hero: {
    paddingHorizontal: 20,
    paddingTop: 6,
    gap: 8,
  },
  kicker: {
    fontSize: 14,
    letterSpacing: 1.8,
    textTransform: 'uppercase',
    color: '#8B6F52',
    fontFamily: Fonts.rounded,
  },
  title: {
    fontSize: 30,
    lineHeight: 36,
    fontFamily: Fonts.serif,
    color: '#2B2017',
  },
  subTitle: {
    fontSize: 15,
    lineHeight: 22,
    color: '#6B5646',
  },
  card: {
    marginTop: 16,
    marginHorizontal: 20,
    padding: 16,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    shadowColor: '#4A3321',
    shadowOpacity: 0.08,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 10 },
    elevation: 4,
    gap: 12,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cardTitle: {
    fontSize: 18,
    color: '#2B2017',
    fontFamily: Fonts.serif,
  },
  cardTag: {
    fontSize: 12,
    color: '#8B6F52',
  },
  chart: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    gap: 8,
  },
  chartCol: {
    alignItems: 'center',
    gap: 6,
    flex: 1,
  },
  moodBar: {
    width: 16,
    borderRadius: 8,
    backgroundColor: '#2B2017',
  },
  energyBar: {
    width: 16,
    borderRadius: 8,
    backgroundColor: '#F3C8A2',
  },
  chartLabel: {
    fontSize: 11,
    color: '#8B6F52',
  },
  balanceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 10,
  },
  balanceItem: {
    flex: 1,
    backgroundColor: '#FBF5EE',
    borderRadius: 16,
    padding: 12,
    gap: 4,
  },
  balanceValue: {
    fontSize: 20,
    color: '#2B2017',
    fontFamily: Fonts.serif,
  },
  balanceLabel: {
    fontSize: 12,
    color: '#8B6F52',
  },
  logList: {
    gap: 10,
  },
  logRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FBF5EE',
    borderRadius: 16,
    padding: 12,
    gap: 10,
  },
  logDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#2B2017',
  },
  logMeta: {
    flex: 1,
    gap: 2,
  },
  logDate: {
    fontSize: 14,
    color: '#2B2017',
  },
  logPhase: {
    fontSize: 12,
    color: '#8B6F52',
  },
  logScore: {
    alignItems: 'flex-end',
  },
  logScoreText: {
    fontSize: 14,
    color: '#2B2017',
    fontFamily: Fonts.serif,
  },
  logScoreLabel: {
    fontSize: 10,
    color: '#8B6F52',
  },
});
