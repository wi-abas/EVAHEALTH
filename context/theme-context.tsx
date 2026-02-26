import { useColorScheme as useRNColorScheme } from 'react-native';

import { useHealthStore } from '@/context/health-store';
import type { ThemePreference } from '@/lib/domain/types';
import { updateSettings } from '@/lib/store/mutations';

/** Theme preference, persisted with the rest of the user's settings. */
export function useThemePreference(): {
  preference: ThemePreference;
  setPreference: (value: ThemePreference) => void;
} {
  const { data, update } = useHealthStore();
  return {
    preference: data.settings.theme,
    setPreference: (theme) => update((d) => updateSettings(d, { theme })),
  };
}

export function useResolvedColorScheme(): 'light' | 'dark' {
  const { preference } = useThemePreference();
  const system = useRNColorScheme() ?? 'light';
  const resolved = preference === 'system' ? system : preference;
  return resolved === 'dark' ? 'dark' : 'light';
}
