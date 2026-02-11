import React from 'react';
import { SafeAreaView, StyleSheet, Text, View } from 'react-native';

export default function CalendarScreen() {
  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        <Text style={styles.title}>Calendar</Text>
        <Text style={styles.subtitle}>Your cycle timeline will appear here.</Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#F5F5F0',
  },
  container: {
    flex: 1,
    padding: 24,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 10,
  },
  title: {
    fontSize: 22,
    color: '#2B2633',
    fontWeight: '600',
  },
  subtitle: {
    fontSize: 14,
    color: '#8C859B',
  },
});
