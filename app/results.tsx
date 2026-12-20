import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ResultsScreen } from '@/src/components/results/ResultsScreen';
import type { ResultSnapshot } from '@/src/game/results';
import { loadResult } from '@/src/storage/results';
import { useTheme } from '@/src/theme/ThemeProvider';
import { canRequestAds } from '@/src/services/monetization/consent';
import { getAdRemovalEntitlement } from '@/src/services/monetization/entitlements';
import { getAdsStatus, showInterstitial } from '@/src/services/monetization/ads';
import { isInterstitialEligible } from '@/src/services/monetization/policy';
import { claimInterstitialAttempt, getLastInterstitialShownAt, isFirstApplicationSession, recordEligibleCompletion, recordInterstitialShown } from '@/src/services/monetization/session';

export default function ResultsRoute() {
  const params = useLocalSearchParams<{ id?: string | string[] }>();
  const id = Array.isArray(params.id) ? params.id[0] : params.id;
  const [result, setResult] = useState<ResultSnapshot | null>(null);
  const [loaded, setLoaded] = useState(!id);
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();

  useEffect(() => {
    let active = true;
    if (!id) return;
    loadResult(id).then((saved) => {
      if (active) {
        setResult(saved);
        setLoaded(true);
      }
    }).catch(() => {
      if (active) setLoaded(true);
    });
    return () => { active = false; };
  }, [id]);

  useEffect(() => {
    let active = true;
    if (!result || (result.mode !== 'daily' && result.mode !== 'practice')) return;
    const premiumActive = getAdRemovalEntitlement().active;
    const eligibleForAds = !isFirstApplicationSession() && canRequestAds() &&
      getAdsStatus() === 'ready' && !premiumActive;
    recordEligibleCompletion(result.attemptId, eligibleForAds).then(async (completion) => {
      if (!active || !completion.isNew) return;
      const lastShownAt = await getLastInterstitialShownAt();
      const context = {
        completedEligibleGames: completion.count,
        firstApplicationSession: completion.firstSession,
        onboarding: false,
        activeGameplay: false,
        activeGesture: false,
        adRemovalActive: premiumActive,
        consentGranted: canRequestAds(),
        lastShownAt,
        now: Date.now(),
      };
      if (!isInterstitialEligible(context) || !await claimInterstitialAttempt(result.attemptId)) return;
      const outcome = await showInterstitial(context);
      if (outcome.shown) await recordInterstitialShown(Date.now());
    }).catch((failure) => {
      console.error('Unable to evaluate result-screen advertising', failure);
    });
    return () => { active = false; };
  }, [result]);

  if (!loaded) {
    return <View style={[styles.screen, { backgroundColor: theme.background }]} />;
  }
  if (!result) {
    return (
      <View style={[styles.screen, { backgroundColor: theme.background, paddingTop: insets.top }]}>
        <View style={styles.missing}>
          <Text style={[styles.missingTitle, { color: theme.primaryText }]}>Result unavailable</Text>
          <Text style={[styles.missingText, { color: theme.secondaryText }]}>This result could not be recovered from local storage.</Text>
          <Pressable accessibilityRole="button" onPress={() => router.replace('/')} style={[styles.home, { backgroundColor: theme.primaryAccent }]}>
            <Text style={[styles.homeText, { color: theme.primaryButtonText }]}>Return home</Text>
          </Pressable>
        </View>
      </View>
    );
  }
  return <ResultsScreen result={result} />;
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  missing: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 24 },
  missingTitle: { fontFamily: 'Inter_700Bold', fontSize: 20 },
  missingText: { marginTop: 8, fontFamily: 'Inter_400Regular', fontSize: 14, lineHeight: 20, textAlign: 'center' },
  home: { width: '100%', height: 54, marginTop: 20, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  homeText: { fontFamily: 'Inter_700Bold', fontSize: 16 },
});
