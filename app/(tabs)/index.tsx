import { useEffect, useState } from 'react';
import { Animated, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppHeader } from '@/src/components/home/AppHeader';
import { DailyChallengeCard } from '@/src/components/home/DailyChallengeCard';
import { PracticeCard } from '@/src/components/home/PracticeCard';
import { ProgressCards } from '@/src/components/home/ProgressCards';
import { loadStatistics } from '@/src/storage/statistics';
import { useTheme } from '@/src/theme/ThemeProvider';
import type { Statistics } from '@/src/types/statistics';

export default function HomeScreen() {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const reduceMotion = useReducedMotion();
  const [fade] = useState(() => new Animated.Value(reduceMotion ? 1 : 0));
  const [translateY] = useState(() => new Animated.Value(reduceMotion ? 0 : 8));
  const [statistics, setStatistics] = useState<Statistics>({
    dayStreak: 0,
    puzzlesSolved: 0,
    bestScore: 0,
  });

  useEffect(() => {
    loadStatistics().then(setStatistics).catch(() => {});
  }, []);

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
              {'Make every\nmove count.'}
            </Text>
            <Text
              allowFontScaling
              style={[styles.heroSubtitle, { color: theme.secondaryText }]}
            >
              A little challenge. A sharper mind.
            </Text>
          </View>
          <DailyChallengeCard />
          <View style={styles.practice}>
            <PracticeCard />
          </View>
          <ProgressCards statistics={statistics} />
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
    height: 98,
    paddingTop: 14,
  },
  heroTitle: {
    fontFamily: 'Inter_700Bold',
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
});
