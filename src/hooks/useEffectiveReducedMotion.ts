import { useEffect, useState } from 'react';
import { AccessibilityInfo } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { effectiveReducedMotion } from '@/src/storage/preferences';
import { usePreferences } from '@/src/theme/ThemeProvider';

export function useEffectiveReducedMotion(): boolean {
  const systemInitial = useReducedMotion();
  const { preferences } = usePreferences();
  const [systemReduced, setSystemReduced] = useState(systemInitial);

  useEffect(() => {
    let active = true;
    AccessibilityInfo.isReduceMotionEnabled().then((enabled) => {
      if (active) setSystemReduced(enabled);
    }).catch((failure) => console.warn('Unable to read system motion preference', failure));
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', setSystemReduced);
    return () => {
      active = false;
      subscription.remove();
    };
  }, []);

  return effectiveReducedMotion(preferences.reduceMotion, systemReduced);
}
