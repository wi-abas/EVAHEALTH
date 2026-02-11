import React from 'react';
import { SafeAreaView, ScrollView, StyleSheet, Text, View } from 'react-native';

const userName = 'Anna';

const weekData = [
  { day: 'Mon', value: 46 },
  { day: 'Tue', value: 52 },
  { day: 'Wed', value: 82 },
  { day: 'Thu', value: 76 },
  { day: 'Fri', value: 62 },
  { day: 'Sat', value: 54 },
  { day: 'Sun', value: 48 },
];

export default function HomeScreen() {
  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <View style={styles.logoMark}>
            <View style={styles.leaf} />
            <View style={styles.leafHighlight} />
          </View>
          <Text style={styles.headerText}>EVA HEALTH</Text>
        </View>

        <View style={styles.chatCard}>
          <View style={styles.avatar}>
            <View style={styles.avatarFace} />
            <View style={styles.avatarHair} />
            <View style={styles.avatarAccent} />
          </View>
          <View style={styles.chatBubble}>
            <Text style={styles.chatMessage}>
              {`Hey ${userName} 👋 I've noticed you're sleeping less this week. Here are 3 tips to help improve your rest 🌙`}
            </Text>
          </View>
        </View>

        <View style={styles.tipsSection}>
          <Text style={styles.tipText}>Try a magnesium-rich dinner</Text>
          <Text style={styles.tipText}>Wind down with a bedtime routine</Text>
          <Text style={styles.tipText}>Reduce screen time before bed</Text>
        </View>

        <View style={styles.chartSection}>
          <View style={styles.chartHeader}>
            <Text style={styles.sectionTitle}>Daily progress</Text>
          </View>
          <View style={styles.chartBody}>
            <View style={styles.goalLine} />
            <View style={styles.barRow}>
              {weekData.map((item) => (
                <View key={item.day} style={styles.barItem}>
                  <View style={[styles.bar, { height: item.value }]}>
                    <View style={styles.barGlow} />
                  </View>
                  <Text style={styles.barLabel}>{item.day}</Text>
                </View>
              ))}
            </View>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#F5F5F0',
  },
  container: {
    padding: 24,
    paddingBottom: 36,
    gap: 24,
  },
  header: {
    alignItems: 'center',
    gap: 10,
  },
  logoMark: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: '#4A3B6B',
    alignItems: 'center',
    justifyContent: 'center',
  },
  leaf: {
    width: 14,
    height: 22,
    borderRadius: 12,
    backgroundColor: '#F4EFFF',
    transform: [{ rotate: '-20deg' }],
  },
  leafHighlight: {
    position: 'absolute',
    width: 6,
    height: 14,
    borderRadius: 10,
    backgroundColor: 'rgba(244, 239, 255, 0.7)',
    transform: [{ rotate: '-20deg' }],
    top: 12,
    left: 20,
  },
  headerText: {
    fontSize: 16,
    letterSpacing: 2.4,
    color: '#4A3B6B',
    fontWeight: '600',
  },
  chatCard: {
    flexDirection: 'row',
    gap: 16,
    alignItems: 'flex-start',
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#4A3B6B',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarFace: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#F5D9C5',
  },
  avatarHair: {
    position: 'absolute',
    width: 32,
    height: 20,
    borderRadius: 12,
    backgroundColor: '#2E2149',
    top: 10,
  },
  avatarAccent: {
    position: 'absolute',
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#CBB9F6',
    right: 14,
    bottom: 12,
  },
  chatBubble: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 18,
    shadowColor: '#1E1632',
    shadowOpacity: 0.08,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 3,
  },
  chatMessage: {
    fontSize: 16,
    lineHeight: 24,
    color: '#2B2633',
  },
  tipsSection: {
    gap: 14,
    paddingLeft: 72,
  },
  tipText: {
    fontSize: 15,
    color: '#2B2633',
  },
  chartSection: {
    gap: 14,
  },
  chartHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTitle: {
    fontSize: 18,
    color: '#2B2633',
    fontWeight: '600',
  },
  chartBody: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    paddingVertical: 20,
    paddingHorizontal: 12,
    shadowColor: '#1E1632',
    shadowOpacity: 0.06,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 8 },
    elevation: 2,
  },
  goalLine: {
    position: 'absolute',
    left: 16,
    right: 16,
    top: 36,
    borderWidth: 1,
    borderColor: 'rgba(74, 59, 107, 0.35)',
    borderStyle: 'dashed',
  },
  barRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    paddingHorizontal: 8,
    height: 120,
  },
  barItem: {
    alignItems: 'center',
    flex: 1,
    gap: 8,
  },
  bar: {
    width: 16,
    borderRadius: 999,
    backgroundColor: '#A69BC6',
    justifyContent: 'flex-end',
    overflow: 'hidden',
  },
  barGlow: {
    height: '40%',
    backgroundColor: '#CBBFF4',
  },
  barLabel: {
    fontSize: 11,
    color: '#857B98',
  },
});
