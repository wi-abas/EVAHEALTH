import React from 'react';
import { SafeAreaView, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import { useThemePreference } from '@/context/theme-context';

const profile = {
  name: 'Anna Rivera',
  email: 'anna@evahealth.app',
  status: 'Premium',
  statusNote: 'Active until Aug 12',
};

export default function SettingsScreen() {
  const { preference, setPreference } = useThemePreference();

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
        <Text style={styles.title}>Settings</Text>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Profile</Text>
          <View style={styles.profileCard}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{profile.name.charAt(0)}</Text>
            </View>
            <View style={styles.profileInfo}>
              <Text style={styles.profileName}>{profile.name}</Text>
              <Text style={styles.profileEmail}>{profile.email}</Text>
            </View>
            <View style={styles.statusPill}>
              <Text style={styles.statusText}>{profile.status}</Text>
            </View>
          </View>
          <Text style={styles.statusNote}>{profile.statusNote}</Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Theme</Text>
          <View style={styles.themeRow}>
            {(['light', 'dark', 'system'] as const).map((option) => {
              const isActive = preference === option;
              return (
                <TouchableOpacity
                  key={option}
                  onPress={() => setPreference(option)}
                  style={[styles.themeButton, isActive && styles.themeButtonActive]}>
                  <Text style={[styles.themeButtonText, isActive && styles.themeButtonTextActive]}>
                    {option.charAt(0).toUpperCase() + option.slice(1)}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
          <Text style={styles.helperText}>Switch between light, dark, or follow your system.</Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Account</Text>
          <View style={styles.rowItem}>
            <Text style={styles.rowLabel}>Profile details</Text>
            <Text style={styles.rowValue}>View</Text>
          </View>
          <View style={styles.rowItem}>
            <Text style={styles.rowLabel}>Premium status</Text>
            <Text style={styles.rowValue}>{profile.status}</Text>
          </View>
          <View style={styles.rowItem}>
            <Text style={styles.rowLabel}>Subscription</Text>
            <Text style={styles.rowValue}>Manage</Text>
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
    gap: 22,
  },
  title: {
    fontSize: 24,
    fontWeight: '600',
    color: '#2B2633',
  },
  section: {
    gap: 12,
  },
  sectionTitle: {
    fontSize: 16,
    color: '#4A3B6B',
    fontWeight: '600',
  },
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 16,
    shadowColor: '#1E1632',
    shadowOpacity: 0.08,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 8 },
    elevation: 2,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#E3DCF5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#4A3B6B',
  },
  profileInfo: {
    flex: 1,
  },
  profileName: {
    fontSize: 16,
    color: '#2B2633',
    fontWeight: '600',
  },
  profileEmail: {
    fontSize: 13,
    color: '#8C859B',
    marginTop: 2,
  },
  statusPill: {
    backgroundColor: '#4A3B6B',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  statusText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },
  statusNote: {
    fontSize: 12,
    color: '#8C859B',
  },
  themeRow: {
    flexDirection: 'row',
    gap: 10,
  },
  themeButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: 'rgba(74, 59, 107, 0.2)',
    alignItems: 'center',
  },
  themeButtonActive: {
    backgroundColor: '#4A3B6B',
    borderColor: '#4A3B6B',
  },
  themeButtonText: {
    fontSize: 13,
    color: '#4A3B6B',
    fontWeight: '600',
  },
  themeButtonTextActive: {
    color: '#FFFFFF',
  },
  helperText: {
    fontSize: 12,
    color: '#8C859B',
  },
  rowItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    padding: 14,
    borderRadius: 16,
    shadowColor: '#1E1632',
    shadowOpacity: 0.04,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 6 },
    elevation: 1,
  },
  rowLabel: {
    fontSize: 14,
    color: '#2B2633',
  },
  rowValue: {
    fontSize: 13,
    color: '#8C859B',
  },
});
