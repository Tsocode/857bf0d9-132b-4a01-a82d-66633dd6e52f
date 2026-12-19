import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Animated, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Svg, { Path, Rect } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PuzzleBoard } from '@/src/components/game/PuzzleBoard';
import { hapticFeedback } from '@/src/services/haptics';
import { isOrthogonallyAdjacent, pathSum } from '@/src/game/validation';
import type { Tile } from '@/src/game/types';
import { completeOnboarding, shouldShowOnboarding } from '@/src/storage/onboarding';
import { useEffectiveReducedMotion } from '@/src/hooks/useEffectiveReducedMotion';
import { useTheme } from '@/src/theme/ThemeProvider';
import { BRAND } from '@/src/theme/config';

const TUTORIAL_VALUES = [
  2, 4, 7, 1,
  8, 3, 5, 6,
  1, 9, 2, 4,
  6, 2, 8, 3,
];
const CORRECT_PATH = [1, 5, 6];
const TUTORIAL_BOARD: Tile[] = TUTORIAL_VALUES.map((value, index) => ({ id: `tutorial-${index}`, value }));

export default function OnboardingScreen() {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const params = useLocalSearchParams<{ replay?: string }>();
  const replay = params.replay === '1';
  const reduceMotion = useEffectiveReducedMotion();
  const [step, setStep] = useState(0);
  const [screenReady, setScreenReady] = useState(replay);
  const [loadError, setLoadError] = useState(false);
  const [selected, setSelected] = useState<number[]>([]);
  const selectedRef = useRef<number[]>([]);
  const dragStartSelection = useRef<number[]>([]);
  const [pathComplete, setPathComplete] = useState(false);
  const [pathMessage, setPathMessage] = useState('Tap 4, then 3, then 5. You can also drag across the path.');
  const [example, setExample] = useState<'idle' | 'incorrect' | 'correct'>('idle');
  const [progressWidth, setProgressWidth] = useState(0);
  const [screenOpacity] = useState(() => new Animated.Value(1));
  const [illustrationOpacity] = useState(() => new Animated.Value(1));
  const [illustrationOffset] = useState(() => new Animated.Value(0));
  const [progressValue] = useState(() => new Animated.Value(0.25));

  const checkOnboarding = useCallback(async () => {
    try {
      if (replay || await shouldShowOnboarding()) {
        setScreenReady(true);
      } else {
        router.replace('/');
      }
    } catch (failure) {
      console.error('Unable to check onboarding status', failure);
      setLoadError(true);
    }
  }, [replay, router]);

  useEffect(() => {
    void Promise.resolve().then(checkOnboarding);
  }, [checkOnboarding]);

  useEffect(() => {
    if (!screenReady || reduceMotion) {
      screenOpacity.setValue(1);
      illustrationOpacity.setValue(1);
      illustrationOffset.setValue(0);
      return;
    }
    screenOpacity.setValue(0);
    Animated.timing(screenOpacity, { toValue: 1, duration: step === 0 ? 280 : 180, useNativeDriver: true }).start();
    if (step === 0) {
      illustrationOpacity.setValue(0);
      illustrationOffset.setValue(10);
      Animated.parallel([
        Animated.timing(illustrationOpacity, { toValue: 1, duration: 450, useNativeDriver: true }),
        Animated.timing(illustrationOffset, { toValue: 0, duration: 450, useNativeDriver: true }),
      ]).start();
    } else {
      illustrationOpacity.setValue(1);
      illustrationOffset.setValue(0);
    }
  }, [illustrationOffset, illustrationOpacity, reduceMotion, screenOpacity, screenReady, step]);

  useEffect(() => {
    Animated.timing(progressValue, {
      toValue: (step + 1) / 4,
      duration: reduceMotion ? 0 : 200,
      useNativeDriver: false,
    }).start();
  }, [progressValue, reduceMotion, step]);

  const selectedSum = useMemo(
    () => pathSum(selected.map((index) => TUTORIAL_VALUES[index] ?? 0)),
    [selected],
  );

  const selectTutorialTile = useCallback((index: number) => {
    if (pathComplete) return;
    const current = selectedRef.current;
    if (current.includes(index)) {
      const previousIndex = current[current.length - 2];
      if (previousIndex === index) {
        const next = current.slice(0, -1);
        selectedRef.current = next;
        setSelected(next);
      }
      return;
    }
    const last = current[current.length - 1];
    if (last !== undefined && !isOrthogonallyAdjacent(
      { row: Math.floor(last / 4), col: last % 4 },
      { row: Math.floor(index / 4), col: index % 4 },
    )) {
      setPathMessage('Only tiles that share an edge can connect; diagonals are not allowed.');
      return;
    }
    const next = [...current, index];
    selectedRef.current = next;
    setSelected(next);
    setPathMessage('Follow the connected path to reach 12.');
    void hapticFeedback('light');
  }, [pathComplete]);

  const submitTutorialPath = useCallback(() => {
    const current = selectedRef.current;
    const isCorrect = current.length === CORRECT_PATH.length &&
      current.every((index, position) => index === CORRECT_PATH[position]) &&
      pathSum(current.map((index) => TUTORIAL_VALUES[index])) === 12;
    if (isCorrect) {
      setPathComplete(true);
      setPathMessage('Perfect! 4 + 3 + 5 = 12. No game score or progress was recorded.');
      void hapticFeedback('success');
    } else {
      setPathMessage('Try the edge-connected path 4 → 3 → 5. Reusing a tile is not allowed.');
    }
  }, []);

  const finish = async (destination: 'home' | 'practice' = 'home') => {
    try {
      await completeOnboarding();
      router.replace(destination === 'practice' ? '/practice' : '/');
    } catch (failure) {
      console.error('Unable to save onboarding completion', failure);
      setLoadError(true);
    }
  };

  const next = () => {
    if (step === 1 && !pathComplete) {
      submitTutorialPath();
      return;
    }
    if (step === 3) {
      void finish('home');
      return;
    }
    setStep((current) => Math.min(3, current + 1));
  };

  if (!screenReady) {
    return (
      <View style={[styles.loading, { backgroundColor: theme.background, paddingTop: insets.top }]}>
        {loadError ? (
          <>
            <Text accessibilityRole="alert" style={[styles.error, { color: theme.error }]}>Onboarding status could not be loaded.</Text>
            <ActionButton label="Try again" onPress={() => { void checkOnboarding(); }} theme={theme} />
          </>
        ) : <ActivityIndicator color={theme.primaryAccent} />}
      </View>
    );
  }

  const progressFillWidth = progressValue.interpolate({
    inputRange: [0, 1],
    outputRange: [0, progressWidth],
  });

  return (
    <View style={[styles.screen, { backgroundColor: theme.background, paddingTop: insets.top, paddingBottom: insets.bottom }]}>
      <View style={styles.top}>
        <Text style={[styles.brand, { color: theme.primaryAccent }]}>{BRAND.name}</Text>
        <Pressable accessibilityRole="button" onPress={() => { void finish(); }} hitSlop={8} style={styles.skip}>
          <Text style={[styles.skipText, { color: theme.secondaryText }]}>Skip tutorial</Text>
        </Pressable>
      </View>
      <View onLayout={(event) => setProgressWidth(event.nativeEvent.layout.width)} style={[styles.progressTrack, { backgroundColor: theme.border }]}>
        <Animated.View style={[styles.progressFill, { width: progressFillWidth, backgroundColor: theme.primaryAccent }]} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <Animated.View style={[styles.content, { opacity: screenOpacity }]}>
          {step === 0 ? (
            <View style={styles.welcome}>
              <Animated.View style={[styles.illustration, { backgroundColor: theme.dailyChallengeBackground, opacity: illustrationOpacity, transform: [{ translateY: illustrationOffset }] }]}>
                <Svg width={64} height={64} viewBox="0 0 64 64">
                  <Path d="M12 12h40v40H12z" fill={theme.dailyChallengeBackground} />
                  {Array.from({ length: 9 }, (_, index) => {
                    const x = 15 + (index % 3) * 12;
                    const y = 15 + Math.floor(index / 3) * 12;
                    const active = index === 4 || index === 5 || index === 7;
                    return <Rect key={index} x={x} y={y} width={10} height={10} rx={3} fill={active ? theme.primaryAccent : theme.border} />;
                  })}
                </Svg>
              </Animated.View>
              <Text style={[styles.title, { color: theme.primaryText }]}>Connect numbers. Hit the target.</Text>
              <Text style={[styles.subtitle, { color: theme.secondaryText }]}>Blast your score! {BRAND.tagline}</Text>
            </View>
          ) : null}

          {step === 1 ? (
            <View style={styles.section}>
              <Text style={[styles.title, { color: theme.primaryText }]}>Find the perfect sum.</Text>
              <Text style={[styles.subtitle, { color: theme.secondaryText }]}>Target 12 · Connect 4 → 3 → 5 using edge-touching tiles.</Text>
              <View style={styles.boardWrap}>
                <PuzzleBoard
                  board={TUTORIAL_BOARD}
                  gridSize={4}
                  selected={selected}
                  hintPath={[]}
                  isLocked={pathComplete}
                  errorPulse={false}
                  onSelect={selectTutorialTile}
                  onSubmit={submitTutorialPath}
                  onDragStart={() => { dragStartSelection.current = [...selectedRef.current]; }}
                  onDragCancel={() => { selectedRef.current = dragStartSelection.current; setSelected(selectedRef.current); }}
                  pulseSelected={!reduceMotion}
                />
              </View>
              <Text accessibilityLiveRegion="polite" style={[styles.runningSum, { color: theme.primaryAccent }]}>
                Selected total: {selectedSum}
              </Text>
              <Text accessibilityLiveRegion="polite" style={[styles.explanation, { color: pathComplete ? theme.primaryAccent : theme.secondaryText }]}>{pathMessage}</Text>
              {!pathComplete ? (
                <Text style={[styles.note, { color: theme.secondaryText }]}>Diagonal connections and reusing a tile are invalid. This practice is separate from your real games.</Text>
              ) : null}
            </View>
          ) : null}

          {step === 2 ? (
            <View style={styles.section}>
              <Text style={[styles.title, { color: theme.primaryText }]}>Every move matters.</Text>
              <Text style={[styles.subtitle, { color: theme.secondaryText }]}>Complete all targets before your moves run out.</Text>
              <View style={[styles.ruleCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                <Rule text="A correct submission completes a target." color={theme.primaryText} accent={theme.primaryAccent} />
                <Rule text="An incorrect submission uses one move." color={theme.primaryText} accent={theme.error} />
                <Rule text="A single-tile touch or cancelled path uses no move." color={theme.primaryText} accent={theme.secondaryText} />
              </View>
              <Text style={[styles.exampleTitle, { color: theme.primaryText }]}>Try a sample</Text>
              <Text style={[styles.exampleEquation, { color: theme.secondaryText }]}>Target 12 · 4 + 3 + 5</Text>
              <View style={styles.exampleActions}>
                <ActionButton label="Try 4 + 3" onPress={() => setExample('incorrect')} theme={theme} secondary />
                <ActionButton label="Try 4 + 3 + 5" onPress={() => setExample('correct')} theme={theme} secondary />
              </View>
              {example !== 'idle' ? (
                <Text accessibilityLiveRegion="polite" style={[styles.explanation, { color: example === 'correct' ? theme.primaryAccent : theme.error }]}>
                  {example === 'correct' ? '12 completes the target. Tutorial examples never affect your score.' : '7 is not 12. In a real puzzle it costs one move; here there is no penalty.'}
                </Text>
              ) : null}
            </View>
          ) : null}

          {step === 3 ? (
            <View style={styles.section}>
              <View style={[styles.habitIcon, { backgroundColor: theme.dailyChallengeBackground }]}>
                <Ionicons name="calendar-outline" size={30} color={theme.primaryAccent} />
              </View>
              <Text style={[styles.title, { color: theme.primaryText }]}>A little better every day.</Text>
              <Text style={[styles.subtitle, { color: theme.secondaryText }]}>Take on a daily challenge, practice at your pace, and build streaks as you unlock achievements. All puzzles remain free to play offline.</Text>
              <View style={[styles.ruleCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                <Rule text="Daily challenge: one puzzle to return to each day." color={theme.primaryText} accent={theme.primaryAccent} />
                <Rule text="Practice: choose a difficulty and play at your own pace." color={theme.primaryText} accent={theme.purpleAccent} />
                <Rule text="Streaks and achievements track your progress over time." color={theme.primaryText} accent={theme.streakAccent} />
              </View>
              <Text style={[styles.note, { color: theme.secondaryText }]}>No ad or purchase is required to start playing.</Text>
            </View>
          ) : null}
        </Animated.View>
      </ScrollView>

      <View style={styles.footer}>
        <ActionButton
          label={step === 0 ? "Let's begin" : step === 3 ? 'Start playing' : step === 1 && !pathComplete ? 'Check path' : 'Continue'}
          onPress={next}
          theme={theme}
        />
        {step < 3 ? (
          <View style={styles.stepLabel}>
            <Text style={[styles.stepText, { color: theme.secondaryText }]}>Step {step + 1} of 4</Text>
            {step === 1 && !pathComplete ? <Pressable accessibilityRole="button" onPress={() => { selectedRef.current = []; setSelected([]); setPathMessage('Tap 4, then 3, then 5. You can also drag across the path.'); }}><Text style={[styles.clearText, { color: theme.secondaryText }]}>Clear path</Text></Pressable> : null}
          </View>
        ) : null}
        {loadError ? <Text accessibilityRole="alert" style={[styles.error, { color: theme.error }]}>Could not save your tutorial status. Try again before leaving.</Text> : null}
      </View>
    </View>
  );
}

function Rule({ text, color, accent }: { text: string; color: string; accent: string }) {
  return (
    <View style={styles.rule}>
      <View style={[styles.ruleDot, { backgroundColor: accent }]} />
      <Text style={[styles.ruleText, { color }]}>{text}</Text>
    </View>
  );
}

function ActionButton({ label, onPress, theme, secondary = false }: { label: string; onPress: () => void; theme: ReturnType<typeof useTheme>['theme']; secondary?: boolean }) {
  const reduceMotion = useEffectiveReducedMotion();
  const [scale] = useState(() => new Animated.Value(1));
  const animateScale = (value: number) => {
    if (reduceMotion) {
      scale.setValue(value);
      return;
    }
    Animated.timing(scale, { toValue: value, duration: 90, useNativeDriver: true }).start();
  };
  return (
    <Pressable
      accessibilityRole="button"
      onPressIn={() => animateScale(0.97)}
      onPressOut={() => animateScale(1)}
      onPress={() => { void hapticFeedback('light'); onPress(); }}
      style={[styles.primaryButton, {
        backgroundColor: secondary ? theme.surface : theme.primaryAccent,
        borderColor: secondary ? theme.border : theme.primaryAccent,
      }]}
    >
      <Animated.View style={{ transform: [{ scale }] }}>
        <Text style={[styles.buttonLabel, { color: secondary ? theme.primaryText : theme.primaryButtonText }]}>{label}</Text>
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 24, gap: 16 },
  screen: { flex: 1 },
  top: { height: 44, marginHorizontal: 24, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  brand: { fontFamily: 'Inter_700Bold', fontSize: 13, letterSpacing: -0.3 },
  skip: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 4 },
  skipText: { fontFamily: 'Inter_600SemiBold', fontSize: 12 },
  progressTrack: { height: 3, marginHorizontal: 24, borderRadius: 2, overflow: 'hidden' },
  progressFill: { height: 3, borderRadius: 2 },
  scrollContent: { flexGrow: 1, justifyContent: 'center', paddingHorizontal: 24, paddingVertical: 24 },
  content: { width: '100%', maxWidth: 520, alignSelf: 'center' },
  welcome: { alignItems: 'center', paddingVertical: 24 },
  illustration: { width: 96, height: 96, borderRadius: 24, alignItems: 'center', justifyContent: 'center', marginBottom: 16 },
  title: { fontFamily: 'Inter_700Bold', fontSize: 28, lineHeight: 36, textAlign: 'center', letterSpacing: -0.5 },
  subtitle: { fontFamily: 'Inter_400Regular', fontSize: 14, lineHeight: 21, textAlign: 'center', marginTop: 8, maxWidth: 440, alignSelf: 'center' },
  section: { width: '100%' },
  boardWrap: { marginTop: 18, width: '100%' },
  runningSum: { fontFamily: 'Inter_700Bold', fontSize: 18, textAlign: 'center', marginTop: 12 },
  explanation: { fontFamily: 'Inter_600SemiBold', fontSize: 13, lineHeight: 19, textAlign: 'center', marginTop: 8 },
  note: { fontFamily: 'Inter_400Regular', fontSize: 12, lineHeight: 18, textAlign: 'center', marginTop: 10 },
  ruleCard: { borderWidth: 1, borderRadius: 20, padding: 16, marginTop: 24, gap: 15 },
  rule: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  ruleDot: { width: 8, height: 8, borderRadius: 4, marginTop: 5 },
  ruleText: { flex: 1, fontFamily: 'Inter_500Medium', fontSize: 13, lineHeight: 19 },
  exampleTitle: { fontFamily: 'Inter_600SemiBold', fontSize: 15, marginTop: 22 },
  exampleEquation: { fontFamily: 'Inter_400Regular', fontSize: 13, marginTop: 4 },
  exampleActions: { gap: 10, marginTop: 14 },
  habitIcon: { width: 60, height: 60, borderRadius: 18, alignItems: 'center', justifyContent: 'center', alignSelf: 'center', marginBottom: 16 },
  footer: { width: '100%', maxWidth: 520, alignSelf: 'center', paddingHorizontal: 24, paddingTop: 8 },
  primaryButton: { width: '100%', minHeight: 50, borderRadius: 15, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  buttonLabel: { fontFamily: 'Inter_700Bold', fontSize: 14 },
  stepLabel: { height: 44, alignItems: 'center', justifyContent: 'space-between', flexDirection: 'row' },
  stepText: { fontFamily: 'Inter_400Regular', fontSize: 11 },
  clearText: { fontFamily: 'Inter_600SemiBold', fontSize: 12, paddingVertical: 10, paddingHorizontal: 8 },
  error: { fontFamily: 'Inter_500Medium', fontSize: 13, textAlign: 'center', lineHeight: 19 },
});
