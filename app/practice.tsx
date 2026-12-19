import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, Animated, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { GameplayScreen } from '@/src/components/game/GameplayScreen';
import { DifficultyCard } from '@/src/components/practice/DifficultyCard';
import { ResumePracticeCard } from '@/src/components/practice/ResumePracticeCard';
import { DIFFICULTIES } from '@/src/game/config';
import type { Difficulty } from '@/src/game/types';
import { createPracticeSeed } from '@/src/hooks/usePuzzleGame';
import { loadPracticeSession, clearPracticeSession, type PracticeSessionPointer } from '@/src/storage/practiceSession';
import { loadGameState } from '@/src/storage/gameState';
import { useTheme } from '@/src/theme/ThemeProvider';
import { hapticFeedback } from '@/src/services/haptics';

function isDifficulty(value: unknown): value is Difficulty {
  return value === 'easy' || value === 'medium' || value === 'hard';
}

export default function PracticeScreen() {
  const params = useLocalSearchParams<{ difficulty?: string | string[]; seed?: string | string[] }>();
  const difficultyParam = Array.isArray(params.difficulty) ? params.difficulty[0] : params.difficulty;
  const seedParam = Array.isArray(params.seed) ? params.seed[0] : params.seed;
  const difficulty: Difficulty | null = isDifficulty(difficultyParam) ? difficultyParam : null;
  const seed = Number(seedParam);
  if (difficulty && seedParam && Number.isSafeInteger(seed) && seed > 0) {
    return <GameplayScreen mode="practice" difficulty={difficulty} seed={seed} />;
  }
  return <PracticeSelection />;
}

function PracticeSelection() {
  const { theme, preferences, updatePreferences } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const [selected, setSelected] = useState<Difficulty>(preferences.practiceDifficulty);
  const [resume, setResume] = useState<PracticeSessionPointer | null>(null);
  const [resumeDetails, setResumeDetails] = useState<{ objectives: number; moves: number } | null>(null);
  const [navigating, setNavigating] = useState(false);
  const [fade] = useState(() => new Animated.Value(0));
  const [translateY] = useState(() => new Animated.Value(8));

  useEffect(() => {
    let active = true;
    loadPracticeSession().then((savedSession) => {
      if (!active) return;
      setResume(savedSession);
      if (savedSession) {
        loadGameState('practice', savedSession.seed).then((game) => {
          if (!active || !game) return;
          setResumeDetails({
            objectives: game.objectives.filter((objective) => objective.completed).length,
            moves: game.movesRemaining,
          });
        }).catch((failure) => {
          console.error('Unable to load resumable practice puzzle', failure);
          if (active) Alert.alert('Unable to load practice', 'The saved practice puzzle could not be opened.');
        });
      }
    }).catch((failure) => {
      console.error('Unable to load practice session', failure);
      if (active) Alert.alert('Unable to load practice', 'Saved practice information could not be loaded.');
    });
    Animated.parallel([
      Animated.timing(fade, { toValue: 1, duration: 280, useNativeDriver: true }),
      Animated.timing(translateY, { toValue: 0, duration: 280, useNativeDriver: true }),
    ]).start();
    return () => { active = false; };
  }, [fade, translateY]);

  const selectDifficulty = async (difficulty: Difficulty) => {
    setSelected(difficulty);
    try {
      await updatePreferences({ practiceDifficulty: difficulty });
      await hapticFeedback('light');
    } catch (failure) {
      console.error('Unable to save practice difficulty', failure);
      Alert.alert('Could not save difficulty', 'Please try selecting the difficulty again.');
    }
  };

  const startPractice = (seed: number) => {
    if (navigating) return;
    setNavigating(true);
    router.push(`/practice?difficulty=${selected}&seed=${seed}` as never);
  };

  const startNewFromResume = () => {
    Alert.alert(
      'Start a new puzzle?',
      'Your unfinished practice progress will be abandoned.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Start new',
          style: 'destructive',
          onPress: () => {
            clearPracticeSession().then(() => startPractice(createPracticeSeed())).catch((failure) => {
              console.error('Unable to clear practice session', failure);
              Alert.alert('Could not start new puzzle', 'The saved practice puzzle could not be cleared.');
            });
          },
        },
      ],
    );
  };

  const cards: { difficulty: Difficulty; title: string; description: string; accent: string; illustration: string }[] = [
    { difficulty: 'easy', title: 'Easy', description: 'Warm up your mind.', accent: theme.easyAccent, illustration: theme.easyIllustration },
    { difficulty: 'medium', title: 'Medium', description: 'Find the perfect balance.', accent: theme.mediumAccent, illustration: theme.mediumIllustration },
    { difficulty: 'hard', title: 'Hard', description: 'Put your skills to the test.', accent: theme.hardAccent, illustration: theme.hardIllustration },
  ];

  return (
    <View style={[styles.screen, { backgroundColor: theme.background }]}>
      <ScrollView
        contentContainerStyle={[styles.content, { paddingTop: insets.top + 10, paddingBottom: insets.bottom + 16 }]}
        showsVerticalScrollIndicator={false}
      >
        <Animated.View style={{ opacity: fade, transform: [{ translateY }] }}>
          <View style={styles.header}>
            <Pressable accessibilityRole="button" accessibilityLabel="Go back" onPress={() => router.replace('/')} style={[styles.back, { backgroundColor: theme.elevatedSurface, borderColor: theme.border }]}>
              <Ionicons name="chevron-back" size={24} color={theme.primaryText} />
            </Pressable>
            <Text style={[styles.headerTitle, { color: theme.primaryText }]}>Practice</Text>
            <View style={styles.spacer} />
          </View>

          <View style={styles.hero}>
            <Text style={[styles.heroTitle, { color: theme.primaryText }]}>Find your level.</Text>
            <Text style={[styles.heroDescription, { color: theme.secondaryText }]}>Choose a difficulty, then start a puzzle.</Text>
          </View>

          {resume ? (
            <ResumePracticeCard
              difficulty={resume.difficulty}
              objectives={resumeDetails?.objectives ?? 0}
              moves={resumeDetails?.moves ?? 0}
              onResume={() => startPractice(resume.seed)}
              onStartNew={startNewFromResume}
            />
          ) : null}

          <View style={styles.cards}>
            {cards.map((card) => (
              <DifficultyCard
                key={card.difficulty}
                difficulty={card.difficulty}
                title={card.title}
                description={card.description}
                config={DIFFICULTIES[card.difficulty]}
                accent={card.accent}
                illustration={card.illustration}
                selected={selected === card.difficulty}
                onPress={() => selectDifficulty(card.difficulty)}
              />
            ))}
          </View>

          <View style={[styles.info, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <Ionicons name="information-circle-outline" size={20} color={theme.primaryAccent} />
            <View style={styles.infoText}>
              <Text style={[styles.infoTitle, { color: theme.primaryText }]}>No pressure. Just progress.</Text>
              <Text style={[styles.infoDescription, { color: theme.secondaryText }]}>Practice anytime, even without internet.</Text>
            </View>
          </View>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Start ${selected} puzzle`}
            onPress={() => startPractice(createPracticeSeed())}
            style={({ pressed }) => [
              styles.start,
              { backgroundColor: theme.primaryAccent, opacity: pressed ? 0.97 : 1 },
            ]}
          >
            <Ionicons name="play" size={16} color={theme.primaryButtonText} />
            <Text style={[styles.startText, { color: theme.primaryButtonText }]}>Start {selected} puzzle</Text>
          </Pressable>
          <Text style={[styles.freeText, { color: theme.secondaryText }]}>Unlimited practice · Always free</Text>
        </Animated.View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { width: '100%', maxWidth: 520, alignSelf: 'center', paddingHorizontal: 24 },
  header: { height: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  back: { width: 44, height: 44, borderRadius: 14, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontFamily: 'Inter_700Bold', fontSize: 18 },
  spacer: { width: 44, height: 44 },
  hero: { height: 78, justifyContent: 'center', paddingBottom: 4 },
  heroTitle: { fontFamily: 'Inter_700Bold', fontSize: 30, lineHeight: 36, letterSpacing: -1 },
  heroDescription: { marginTop: 4, fontFamily: 'Inter_400Regular', fontSize: 14, lineHeight: 20 },
  cards: { gap: 16 },
  info: { height: 67, marginTop: 24, borderRadius: 16, borderWidth: 1, padding: 14, flexDirection: 'row', alignItems: 'center' },
  infoText: { flex: 1, marginLeft: 12 },
  infoTitle: { fontFamily: 'Inter_600SemiBold', fontSize: 13, lineHeight: 17 },
  infoDescription: { marginTop: 2, fontFamily: 'Inter_400Regular', fontSize: 12, lineHeight: 16 },
  start: { height: 56, marginTop: 16, borderRadius: 17, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  startText: { fontFamily: 'Inter_700Bold', fontSize: 16 },
  freeText: { marginTop: 10, fontFamily: 'Inter_400Regular', fontSize: 11, lineHeight: 14, textAlign: 'center' },
});
