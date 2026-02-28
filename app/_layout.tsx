import {
  Poppins_400Regular,
  Poppins_500Medium,
  Poppins_600SemiBold,
  useFonts,
} from '@expo-google-fonts/poppins';
import { DarkTheme, DefaultTheme, ThemeProvider, type Theme } from '@react-navigation/native';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect } from 'react';
import { View } from 'react-native';
import 'react-native-reanimated';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AppText } from '@/components/ui/text';
import { Colors, FontFamily } from '@/constants/theme';
import { HealthStoreProvider, useHealthStore } from '@/context/health-store';
import { useResolvedColorScheme } from '@/context/theme-context';

SplashScreen.preventAutoHideAsync().catch(() => {});

export const unstable_settings = {
  anchor: '(tabs)',
};

function navigationTheme(scheme: 'light' | 'dark'): Theme {
  const base = scheme === 'dark' ? DarkTheme : DefaultTheme;
  const p = Colors[scheme];
  return {
    ...base,
    colors: {
      ...base.colors,
      primary: p.primary,
      background: p.background,
      card: p.background,
      text: p.text,
      border: p.border,
      notification: p.danger,
    },
    fonts: {
      regular: { fontFamily: FontFamily.regular, fontWeight: '400' },
      medium: { fontFamily: FontFamily.medium, fontWeight: '500' },
      bold: { fontFamily: FontFamily.semibold, fontWeight: '600' },
      heavy: { fontFamily: FontFamily.semibold, fontWeight: '600' },
    },
  };
}

function RootNavigator({ fontsReady }: { fontsReady: boolean }) {
  const { status, data, error } = useHealthStore();
  const scheme = useResolvedColorScheme();
  const ready = fontsReady && status !== 'loading';

  useEffect(() => {
    if (ready) SplashScreen.hideAsync().catch(() => {});
  }, [ready]);

  if (!ready) return null;

  if (status === 'error') {
    const p = Colors[scheme];
    return (
      <View style={{ flex: 1, backgroundColor: p.background, padding: 32, justifyContent: 'center', gap: 16 }}>
        <AppText variant="title">We couldn’t open your data</AppText>
        <AppText tone="muted">{error}</AppText>
        <AppText variant="caption" tone="subtle">
          Your data has not been changed. Updating the app usually fixes this.
        </AppText>
      </View>
    );
  }

  const onboarded = !!data.onboardedAt;

  return (
    <ThemeProvider value={navigationTheme(scheme)}>
      <Stack screenOptions={{ headerShadowVisible: false, headerBackButtonDisplayMode: 'minimal' }}>
        <Stack.Protected guard={onboarded}>
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="check-in" options={{ presentation: 'modal', title: 'Daily check-in' }} />
          <Stack.Screen name="log-period" options={{ presentation: 'modal', title: 'Log period' }} />
          <Stack.Screen name="medications" options={{ title: 'Medications & supplements' }} />
          <Stack.Screen name="health-profile" options={{ title: 'Health profile' }} />
          <Stack.Screen name="privacy" options={{ title: 'Privacy & data' }} />
          <Stack.Screen name="notes" options={{ title: 'Health notes' }} />
          <Stack.Screen name="summary" options={{ title: 'Health summary' }} />
        </Stack.Protected>
        <Stack.Protected guard={!onboarded}>
          <Stack.Screen name="onboarding" options={{ headerShown: false }} />
        </Stack.Protected>
      </Stack>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
    </ThemeProvider>
  );
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({ Poppins_400Regular, Poppins_500Medium, Poppins_600SemiBold });
  return (
    <SafeAreaProvider>
      <HealthStoreProvider>
        <RootNavigator fontsReady={fontsLoaded || !!fontError} />
      </HealthStoreProvider>
    </SafeAreaProvider>
  );
}
