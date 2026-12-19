import AsyncStorage from '@react-native-async-storage/async-storage';
import { isProgressStorageKey, PROGRESS_RESET_KEY, withProgressReset } from './progressWrites';

export async function resetGameProgress(): Promise<void> {
  await withProgressReset(async () => {
    const keys = (await AsyncStorage.getAllKeys()).filter(isProgressStorageKey);
    await AsyncStorage.setItem(PROGRESS_RESET_KEY, JSON.stringify({ schemaVersion: 1, keys }));
    await AsyncStorage.multiRemove(keys);
    await AsyncStorage.removeItem(PROGRESS_RESET_KEY);
  });
}
