import AsyncStorage from '@react-native-async-storage/async-storage';

import type { StorageAdapter } from './repository';

/**
 * On-device storage.
 *
 * SECURITY NOTE: AsyncStorage is sandboxed per app but NOT encrypted at rest
 * beyond the OS's device encryption. Before public launch this adapter should
 * be replaced with an encrypted store (expo-sqlite + SQLCipher with the key in
 * expo-secure-store). Because everything goes through `StorageAdapter`, that
 * swap does not affect the rest of the app. Tracked in docs/ASSESSMENT.md.
 */
export const deviceStorage: StorageAdapter = {
  getItem: (key) => AsyncStorage.getItem(key),
  setItem: (key, value) => AsyncStorage.setItem(key, value),
  removeItem: (key) => AsyncStorage.removeItem(key),
};
