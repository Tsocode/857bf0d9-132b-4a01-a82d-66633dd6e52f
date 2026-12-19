import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';
import { loadPreferences } from '@/src/storage/preferences';

export type HapticKind = 'light' | 'success' | 'error';

export async function hapticFeedback(kind: HapticKind): Promise<void> {
  try {
    if (Platform.OS === 'web' || !(await loadPreferences()).hapticsEnabled) return;
    if (kind === 'success') await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    else if (kind === 'error') await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    else await Haptics.selectionAsync();
  } catch (failure) {
    console.warn('Haptic feedback is unavailable', failure);
  }
}
