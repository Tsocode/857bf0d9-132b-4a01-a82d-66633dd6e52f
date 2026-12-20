import { Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold, useFonts } from '@expo-google-fonts/inter';
import { Fredoka_700Bold } from '@expo-google-fonts/fredoka';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { AppState } from 'react-native';
import 'react-native-reanimated';

import { ThemeProvider, useTheme } from '@/src/theme/ThemeProvider';
import { initializeConsent } from '@/src/services/monetization/consent';
import { initializeMonetizationSession } from '@/src/services/monetization/session';
import { initializePurchases, refreshPurchaseEntitlement } from '@/src/services/monetization/purchases';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [loaded, error] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
    Fredoka_700Bold,
  });

  useEffect(() => {
    if (error) throw error;
  }, [error]);

  if (!loaded) return null;

  return (
    <ThemeProvider>
      <ThemedApp />
    </ThemeProvider>
  );
}

function ThemedApp() {
  const { isDark, ready } = useTheme();
  useEffect(() => {
    initializeMonetizationSession().catch((failure) => {
      console.error('Unable to initialize monetization session state', failure);
    });
    initializeConsent().catch((failure) => {
      console.error('Unable to initialize advertising consent', failure);
    });
    initializePurchases().catch((failure) => {
      console.error('Unable to initialize native purchases', failure);
    });
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        refreshPurchaseEntitlement().catch((failure) => {
          console.error('Unable to refresh store entitlement', failure);
        });
      }
    });
    return () => subscription.remove();
  }, []);
  useEffect(() => {
    if (ready) SplashScreen.hideAsync();
  }, [ready]);
  if (!ready) return null;
  return (
    <>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false }} />
    </>
  );
}
