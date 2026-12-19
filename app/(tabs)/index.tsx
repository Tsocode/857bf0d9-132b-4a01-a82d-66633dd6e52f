import { useCallback, useEffect, useState } from 'react';
import { useFocusEffect, useRouter } from 'expo-router';
import { Animated, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppHeader } from '@/src/components/home/AppHeader';
import { DailyChallengeCard } from '@/src/components/home/DailyChallengeCard';
import { PracticeCard } from '@/src/components/home/PracticeCard';
import { ProgressCards } from '@/src/components/home/ProgressCards';
import { loadAnalyticsData } from '@/src/storage/analytics';
import { metrics } from '@/src/game/analytics';
import { streaks } from '@/src/game/daily';
import { localDateString } from '@/src/game/calendar';
import { useTheme } from '@/src/theme/ThemeProvider';
import { useEffectiveReducedMotion } from '@/src/hooks/useEffectiveReducedMotion';
import { BRAND } from '@/src/theme/config';
import { shouldShowOnboarding } from '@/src/storage/onboarding';
import type { Statistics } from '@/src/types/statistics';

export default function HomeScreen() {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const reduceMotion = useEffectiveReducedMotion();
  const router = useRouter();
  const [fade] = useState(() => new Animated.Value(reduceMotion ? 1 : 0));
  const [translateY] = useState(() => new Animated.Value(reduceMotion ? 0 : 8));
  const [statistics, setStatistics] = useState<Statistics>({
    dayStreak: 0,
    puzzlesSolved: 0,
    bestScore: 0,
  });

  const [statsError, setStatsError] = useState(false);
  const [onboardingError, setOnboardingError] = useState(false);
  useFocusEffect(useCallback(() => {
    let active = true;
    shouldShowOnboarding().then((show) => {
      if (active && show) router.replace('/onboarding');
      if (active) setOnboardingError(false);
    }).catch((failure) => {
      console.error('Unable to check tutorial status', failure);
      if (active) setOnboardingError(true);
    });
    return () => { active = false; };
  }, [router]));

  useFocusEffect(useCallback(() => {
    let active = true;
    loadAnalyticsData().then((data) => {
      if (!active) return;
      const today = localDateString();
      const summary = metrics(data.analytics, data.ledger, 'all', today);
      setStatistics({ dayStreak: streaks(data.ledger, today).current, puzzlesSolved: summary.solved, bestScore: summary.bestScore });
      setStatsError(false);
    }).catch((failure) => {
      console.error('Unable to load home progress', failure);
      if (active) setStatsError(true);
    });
    return () => { active = false; };
  }, []));

  useEffect(() => {
    if (reduceMotion) return;
    Animated.parallel([
      Animated.timing(fade, { toValue: 1, duration: 280, useNativeDriver: true }),
      Animated.timing(translateY, {
        toValue: 0,
        duration: 280,
        easing: (value) => 1 - Math.pow(1 - value, 3),
        useNativeDriver: true,
      }),
    ]).start();
  }, [fade, reduceMotion, translateY]);

  return (
    <View style={[styles.screen, { backgroundColor: theme.background }]}>
      <ScrollView
        accessibilityRole="scrollbar"
        contentContainerStyle={[
          styles.content,
          {
            paddingTop: insets.top,
            paddingBottom: 65 + insets.bottom + 24,
          },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <Animated.View
          style={[
            styles.inner,
            { width: '100%', maxWidth: 520, opacity: fade, transform: [{ translateY }] },
          ]}
        >
          <AppHeader />
          <View style={styles.hero}>
            <Text
              allowFontScaling
              style={[styles.heroTitle, { color: theme.primaryText }]}
            >
              {'Ready, set,\nblast!'}
            </Text>
            <Text
              allowFontScaling
              style={[styles.heroSubtitle, { color: theme.secondaryText }]}
            >
              {BRAND.tagline}
            </Text>
          </View>
          <DailyChallengeCard />
          <View style={styles.practice}>
            <PracticeCard />
          </View>
          <Pressable accessibilityRole="button" onPress={() => router.push('/how-to-play')} style={styles.help}>
            <Text style={[styles.helpText, { color: theme.primaryAccent }]}>How to play</Text>
          </Pressable>
          <ProgressCards statistics={statistics} />
          {statsError ? <Text accessibilityRole="alert" style={{ color: theme.error }}>Progress could not be loaded.</Text> : null}
          {onboardingError ? <Text accessibilityRole="alert" style={{ color: theme.error }}>Tutorial status could not be loaded. Replay it from Settings.</Text> : null}
        </Animated.View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: {
    flexGrow: 1,
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  inner: { alignSelf: 'center' },
  hero: {
    paddingTop: 14,
    paddingBottom: 14,
  },
  heroTitle: {
    fontFamily: 'Fredoka_700Bold',
    fontSize: 30,
    lineHeight: 34,
    letterSpacing: -1,
  },
  heroSubtitle: {
    marginTop: 4,
    fontFamily: 'Inter_400Regular',
    fontSize: 14,
    lineHeight: 20,
  },
  practice: { marginTop: 16 },
  help: { minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  helpText: { fontFamily: 'Inter_600SemiBold', fontSize: 13, textDecorationLine: 'underline' },
});
