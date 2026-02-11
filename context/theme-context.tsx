import React, { createContext, useContext, useMemo, useState } from 'react';
import { useColorScheme as useRNColorScheme } from 'react-native';

type ThemePreference = 'system' | 'light' | 'dark';

type ThemeContextValue = {
  preference: ThemePreference;
  setPreference: (value: ThemePreference) => void;
};

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function AppThemeProvider({ children }: { children: React.ReactNode }) {
  const [preference, setPreference] = useState<ThemePreference>('system');

  const value = useMemo(
    () => ({
      preference,
      setPreference,
    }),
    [preference]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useThemePreference() {
  const context = useContext(ThemeContext);
  if (!context) {
    return {
      preference: 'system' as const,
      setPreference: () => {},
    };
  }
  return context;
}

export function useResolvedColorScheme() {
  const { preference } = useThemePreference();
  const systemScheme = useRNColorScheme() ?? 'light';
  return preference === 'system' ? systemScheme : preference;
}
