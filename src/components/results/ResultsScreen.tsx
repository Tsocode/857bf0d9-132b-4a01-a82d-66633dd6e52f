import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Animated, Platform, Pressable, Share, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Line, Path, Rect } from 'react-native-svg';

import type { ResultSnapshot } from '@/src/game/results';
import { formatResultShareText } from '@/src/game/results';
import { createPracticeSeed } from '@/src/hooks/usePuzzleGame';
import { ACHIEVEMENT_DEFINITIONS } from '@/src/game/achievementDefinitions';
import { acknowledgeAchievementNotification, claimAchievementNotification } from '@/src/storage/analytics';
import { useTheme } from '@/src/theme/ThemeProvider';
import { useEffectiveReducedMotion } from '@/src/hooks/useEffectiveReducedMotion';
import { Confetti } from './Confetti';

export function ResultsScreen({ result }: { result: ResultSnapshot }) {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const reducedMotion = useEffectiveReducedMotion();
  const victory = result.outcome === 'victory';
  const [navigationLocked, setNavigationLocked] = useState(false);
  const [displayScore, setDisplayScore] = useState(reducedMotion ? result.finalScore : 0);
  const [entrance] = useState(() => new Animated.Value(reducedMotion ? 1 : 0));
  const [entranceY] = useState(() => new Animated.Value(reducedMotion ? 0 : 12));
  const [starScales] = useState(() => [0, 1, 2].map(() => new Animated.Value(reducedMotion ? 1 : 0.6)));
  const [notification, setNotification] = useState<string | null>(null);
  const [notificationMotion] = useState(() => new Animated.Value(0));
  const [notificationScale] = useState(() => new Animated.Value(1));

  useEffect(() => {
    let active = true;
    let timer: ReturnType<typeof setTimeout>;
    const showNext = () => {
      claimAchievementNotification().then((id) => {
        if (!active || !id) return;
        const definition = ACHIEVEMENT_DEFINITIONS.find((item) => item.id === id);
        setNotification(definition?.name ?? id);
        if (reducedMotion) { notificationMotion.setValue(1); notificationScale.setValue(1); }
        else {
          notificationScale.setValue(0.8);
          Animated.parallel([
            Animated.timing(notificationMotion, { toValue: 1, duration: 220, useNativeDriver: Platform.OS !== 'web' }),
            Animated.sequence([
              Animated.timing(notificationScale, { toValue: 1.08, duration: 300, useNativeDriver: Platform.OS !== 'web' }),
              Animated.timing(notificationScale, { toValue: 1, duration: 150, useNativeDriver: Platform.OS !== 'web' }),
            ]),
          ]).start();
        }
        timer = setTimeout(() => {
          const next = () => {
            if (!active) return;
            acknowledgeAchievementNotification(id).then(() => {
              if (active) { setNotification(null); showNext(); }
            }).catch((failure) => console.error('Unable to acknowledge achievement notification', failure));
          };
          if (reducedMotion) { notificationMotion.setValue(0); next(); }
          else Animated.timing(notificationMotion, { toValue: 0, duration: 180, useNativeDriver: Platform.OS !== 'web' }).start(next);
        }, 3000);
      }).catch((failure) => console.error('Unable to show achievement notification', failure));
    };
    showNext();
    return () => { active = false; clearTimeout(timer); };
  }, [notificationMotion, notificationScale, reducedMotion]);

  useEffect(() => {
    if (!reducedMotion) {
      Animated.stagger(180, starScales.map((scale) =>
        Animated.timing(scale, { toValue: 1, duration: 280, useNativeDriver: true }),
      )).start();
      Animated.parallel([
        Animated.timing(entrance, { toValue: 1, duration: 280, useNativeDriver: true }),
        Animated.timing(entranceY, { toValue: 0, duration: 280, useNativeDriver: true }),
      ]).start();
      const start = Date.now();
      const timer = setInterval(() => {
        const progress = Math.min(1, (Date.now() - start) / 800);
        const eased = 1 - Math.pow(1 - progress, 3);
        setDisplayScore(Math.round(result.finalScore * eased));
        if (progress >= 1) clearInterval(timer);
      }, 16);
      return () => clearInterval(timer);
    }
    starScales.forEach((scale) => scale.setValue(1));
  }, [entrance, entranceY, reducedMotion, result.finalScore, starScales]);

  const navigateOnce = (action: () => void) => {
    if (navigationLocked) return;
    setNavigationLocked(true);
    action();
  };

  const share = async () => {
    const text = formatResultShareText(result);
    try {
      if (Platform.OS === 'web') {
        if (typeof navigator !== 'undefined' && 'share' in navigator) {
          await (navigator as Navigator & { share: (data: { text: string }) => Promise<void> }).share({ text });
        } else {
          const clipboard = (globalThis as typeof globalThis & {
            navigator?: { clipboard?: { writeText: (value: string) => Promise<void> } };
          }).navigator?.clipboard;
          await clipboard?.writeText(text);
        }
      } else {
        await Share.share({ message: text });
      }
    } catch {
      try {
        const clipboard = (globalThis as typeof globalThis & {
          navigator?: { clipboard?: { writeText: (value: string) => Promise<void> } };
        }).navigator?.clipboard;
        await clipboard?.writeText(text);
      } catch {}
    }
  };

  const starRatingLabel = `${result.starRating} out of 3 stars`;
  const accuracy = result.accuracy === null ? '—' : `${result.accuracy}%`;

  return (
    <View style={[styles.screen, { backgroundColor: theme.background }]}>
      {victory ? <Confetti /> : null}
      {notification ? <Animated.View pointerEvents="none" accessibilityRole="alert" style={{
        position: 'absolute', top: insets.top + 8, left: 24, right: 24, zIndex: 5,
        minHeight: 64, borderRadius: 16, borderWidth: 1, borderColor: theme.primaryAccent,
        backgroundColor: theme.elevatedSurface, padding: 12, opacity: notificationMotion,
        transform: [{ translateY: notificationMotion.interpolate({ inputRange: [0, 1], outputRange: [-8, 0] }) }, { scale: notificationScale }],
      }}>
        <Text style={{ color: theme.secondaryText }}>Achievement unlocked</Text>
        <Text style={{ color: theme.primaryText, fontFamily: 'Inter_700Bold' }}>{notification}</Text>
      </Animated.View> : null}
      <Animated.ScrollView
        accessibilityRole="scrollbar"
        accessibilityLabel="Puzzle result"
        contentContainerStyle={[styles.content, { paddingTop: insets.top + 10, paddingBottom: insets.bottom + 20 }]}
        style={{ opacity: entrance, transform: [{ translateY: entranceY }] }}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <Pressable accessibilityRole="button" accessibilityLabel="Back to home" onPress={() => navigateOnce(() => router.replace('/'))} style={[styles.back, { backgroundColor: theme.elevatedSurface, borderColor: theme.border }]}>
            <Ionicons name="chevron-back" size={24} color={theme.primaryText} />
          </Pressable>
          <Text style={[styles.headerTitle, { color: theme.primaryText }]}>Results</Text>
          <View style={styles.headerSpacer} />
        </View>

        <View style={styles.hero}>
          <ResultIllustration victory={victory} />
          <Text style={[styles.heading, { color: theme.primaryText }]}>{victory ? 'Blast Complete!' : 'So Close!'}</Text>
          <Text style={[styles.support, { color: theme.secondaryText }]}>{victory ? 'Every move made a difference.' : 'A fresh start is another chance.'}</Text>
          <View accessibilityLabel={starRatingLabel} style={styles.stars}>
            {[0, 1, 2].map((index) => {
              const filled = index < result.starRating;
              return (
                <Animated.View key={index} style={{ transform: [{ scale: starScales[index] }] }}>
                  <Ionicons
                    name={filled ? 'star' : 'star-outline'}
                    size={index === 1 ? 38 : 32}
                    color={filled ? theme.rewardAccent : theme.inactiveStar}
                  />
                </Animated.View>
              );
            })}
          </View>
        </View>

        <View
          accessibilityLabel={`Final score ${displayScore}`}
          style={[styles.scoreCard, { backgroundColor: theme.surface, borderColor: theme.border }]}
        >
          <Text style={[styles.scoreLabel, { color: theme.secondaryText }]}>FINAL SCORE</Text>
          <Text style={[styles.scoreValue, { color: victory ? theme.primaryAccent : theme.primaryText }]}>
            {displayScore.toLocaleString('en-US')}
          </Text>
          <Text style={[styles.personalBest, { color: theme.secondaryText }]}>
            {result.personalBest ? 'New personal best!' : `Best score: ${Math.max(result.finalScore, result.previousBestScore).toLocaleString('en-US')}`}
          </Text>
        </View>

        <View style={styles.performance}>
          {[
            { value: `${result.objectivesCompleted}/${result.totalObjectives}`, label: 'Targets' },
            { value: String(result.successfulSubmissions + result.incorrectSubmissions), label: 'Moves used' },
            { value: accuracy, label: 'Accuracy' },
          ].map((card) => (
            <View key={card.label} style={[styles.performanceCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
              <Text style={[styles.performanceValue, { color: theme.primaryText }]}>{card.value}</Text>
              <Text style={[styles.performanceLabel, { color: theme.secondaryText }]}>{card.label}</Text>
            </View>
          ))}
        </View>

        <View style={[styles.feedback, { backgroundColor: victory ? theme.victorySurface : theme.failureSurface, borderColor: theme.border }]}>
          <Ionicons name={victory ? (result.mode === 'daily' ? 'calendar-outline' : 'color-wand-outline') : 'trending-up-outline'} size={22} color={victory ? theme.primaryAccent : theme.rewardAccent} />
          <View style={styles.feedbackText}>
            <Text style={[styles.feedbackTitle, { color: theme.primaryText }]}>
              {victory
                ? result.mode === 'daily'
                  ? result.dailyStreakIncreased ? 'Daily challenge completed.' : 'Daily challenge replayed.'
                  : 'Practice complete.'
                : 'Small steps, sharper skills.'}
            </Text>
            <Text style={[styles.feedbackSubtitle, { color: theme.secondaryText }]}>
              {victory
                ? result.mode === 'daily'
                  ? result.dailyStreakIncreased ? 'Your streak is growing.' : 'Your daily record is already complete.'
                  : 'Keep sharpening your skills.'
                : 'Choose Try again to replay this puzzle.'}
            </Text>
          </View>
        </View>

        {victory ? (
          <Pressable
            accessibilityRole="button"
            onPress={() => navigateOnce(() => {
              if (result.mode === 'daily') router.replace('/practice');
              else router.replace(`/practice?difficulty=${result.difficulty}&seed=${createPracticeSeed()}` as never);
            })}
            style={({ pressed }) => [styles.primary, { backgroundColor: theme.primaryAccent, opacity: pressed ? 0.97 : 1 }]}
          >
            <Text style={[styles.primaryText, { color: theme.primaryButtonText }]}>{result.mode === 'daily' ? 'Keep playing' : 'Another puzzle'}</Text>
          </Pressable>
        ) : (
          <Pressable
            accessibilityRole="button"
            onPress={() => navigateOnce(() => {
              if (result.mode === 'daily') router.replace({ pathname: '/daily-game', params: { date: result.puzzleDate, fresh: '1' } });
              else router.replace(`/practice?difficulty=${result.difficulty}&seed=${result.seed}` as never);
            })}
            style={({ pressed }) => [styles.primary, { backgroundColor: theme.primaryAccent, opacity: pressed ? 0.97 : 1 }]}
          >
            <Text style={[styles.primaryText, { color: theme.primaryButtonText }]}>Try again</Text>
          </Pressable>
        )}

        <View style={styles.secondaryActions}>
          {victory ? (
            <Pressable accessibilityRole="button" onPress={share} style={[styles.secondary, { backgroundColor: theme.surface, borderColor: theme.border }]}>
              <Text style={[styles.secondaryText, { color: theme.primaryText }]}>Share result</Text>
            </Pressable>
          ) : (
            <Pressable accessibilityRole="button" onPress={() => navigateOnce(() => router.replace('/practice'))} style={[styles.secondary, { backgroundColor: theme.surface, borderColor: theme.border }]}>
              <Text style={[styles.secondaryText, { color: theme.primaryText }]}>Practice</Text>
            </Pressable>
          )}
          <Pressable accessibilityRole="button" onPress={() => navigateOnce(() => router.replace('/'))} style={[styles.secondary, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <Text style={[styles.secondaryText, { color: theme.primaryText }]}>Home</Text>
          </Pressable>
        </View>
      </Animated.ScrollView>
    </View>
  );
}

function ResultIllustration({ victory }: { victory: boolean }) {
  const { theme } = useTheme();
  const surface = victory ? theme.victorySurface : theme.failureSurface;
  const inner = victory ? theme.victoryIconSurface : theme.failureIconSurface;
  const icon = victory ? theme.secondaryMint : theme.rewardAccent;
  return (
    <View style={[styles.illustrationOuter, { backgroundColor: surface, borderColor: victory ? theme.primaryAccent : theme.rewardAccent }]}>
      <View style={[styles.illustrationInner, { backgroundColor: inner }]}>
        {victory ? (
          <Svg width={64} height={64} viewBox="0 0 64 64">
            <Path d="M20 12h24v15c0 11-5 18-12 18S20 38 20 27V12Z" fill="none" stroke={icon} strokeWidth={4} />
            <Path d="M20 17H12v7c0 8 5 12 12 12M44 17h8v7c0 8-5 12-12 12M32 45v8M22 54h20" fill="none" stroke={icon} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" />
          </Svg>
        ) : (
          <Svg width={64} height={64} viewBox="0 0 64 64">
            <Rect x={16} y={10} width={32} height={44} rx={5} fill="none" stroke={icon} strokeWidth={4} />
            <Line x1={22} y1={18} x2={42} y2={18} stroke={icon} strokeWidth={3} />
            <Line x1={22} y1={46} x2={42} y2={46} stroke={icon} strokeWidth={3} />
          </Svg>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { width: '100%', maxWidth: 520, alignSelf: 'center', paddingHorizontal: 24 },
  header: { height: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  back: { width: 44, height: 44, borderRadius: 14, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontFamily: 'Inter_700Bold', fontSize: 18 },
  headerSpacer: { width: 44, height: 44 },
  hero: { alignItems: 'center', marginTop: 12 },
  illustrationOuter: { width: 114, height: 114, borderRadius: 57, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  illustrationInner: { width: 94, height: 94, borderRadius: 47, alignItems: 'center', justifyContent: 'center' },
  heading: { marginTop: 14, fontFamily: 'Fredoka_700Bold', fontSize: 30, lineHeight: 36, letterSpacing: -0.8, textAlign: 'center' },
  support: { marginTop: 4, fontFamily: 'Inter_400Regular', fontSize: 14, lineHeight: 20, textAlign: 'center' },
  stars: { height: 38, marginTop: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12 },
  scoreCard: { minHeight: 112, marginTop: 16, borderRadius: 22, borderWidth: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 10 },
  scoreLabel: { fontFamily: 'Inter_700Bold', fontSize: 11, letterSpacing: 1.5 },
  scoreValue: { height: 48, fontFamily: 'Inter_700Bold', fontSize: 42, lineHeight: 48, fontVariant: ['tabular-nums'] },
  personalBest: { marginTop: 2, fontFamily: 'Inter_500Medium', fontSize: 12 },
  performance: { height: 82, marginTop: 16, flexDirection: 'row', gap: 9 },
  performanceCard: { flex: 1, borderRadius: 16, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  performanceValue: { fontFamily: 'Inter_700Bold', fontSize: 23, fontVariant: ['tabular-nums'] },
  performanceLabel: { marginTop: 5, fontFamily: 'Inter_400Regular', fontSize: 11 },
  feedback: { minHeight: 54, marginTop: 16, borderRadius: 14, borderWidth: 1, paddingHorizontal: 14, paddingVertical: 10, flexDirection: 'row', alignItems: 'center' },
  feedbackText: { flex: 1, marginLeft: 10 },
  feedbackTitle: { fontFamily: 'Inter_700Bold', fontSize: 13, lineHeight: 17 },
  feedbackSubtitle: { marginTop: 2, fontFamily: 'Inter_400Regular', fontSize: 11, lineHeight: 14 },
  primary: { height: 54, marginTop: 16, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  primaryText: { fontFamily: 'Inter_700Bold', fontSize: 16 },
  secondaryActions: { height: 48, marginTop: 12, flexDirection: 'row', gap: 12 },
  secondary: { flex: 1, borderRadius: 14, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  secondaryText: { fontFamily: 'Inter_600SemiBold', fontSize: 14 },
});
