import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useEffect, useRef } from 'react';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { DIFFICULTIES } from '@/src/game/config';
import type { Difficulty, Mode } from '@/src/game/types';
import { usePuzzleGame } from '@/src/hooks/usePuzzleGame';
import { useTheme } from '@/src/theme/ThemeProvider';
import { PuzzleBoard } from './PuzzleBoard';
import { GameControls, GameHeader, GameStats, TargetPanel } from './GameplayComponents';
import { PauseModal, SelectionPanel } from './Overlays';

export function GameplayScreen({ mode, difficulty, seed, puzzleDate, startFresh }: { mode: Mode; difficulty: Difficulty; seed?: number; puzzleDate?: string; startFresh?: boolean }) {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const game = usePuzzleGame(mode, difficulty, seed, puzzleDate, startFresh);
  const gridSize = DIFFICULTIES[difficulty].gridSize;
  const navigatedToResult = useRef(false);

  useEffect(() => {
    if (!game.resultId || navigatedToResult.current) return;
    navigatedToResult.current = true;
    router.replace(`/results?id=${encodeURIComponent(game.resultId)}` as never);
  }, [game.resultId, router]);

  const confirmHome = () => {
    if (game.state.status === 'paused' || game.state.completionStatus === 'unfinished') {
      Alert.alert('Leave puzzle?', 'Your unfinished puzzle progress will be preserved.', [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Leave', style: 'destructive', onPress: () => router.replace('/') },
      ]);
    } else {
      router.replace('/');
    }
  };

  const confirmRestart = () => {
    Alert.alert('Restart puzzle?', 'Your current score and moves will be reset.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Restart', style: 'destructive', onPress: game.restart },
    ]);
  };

  if (!game.loaded) {
    return (
      <View style={[styles.screen, { backgroundColor: theme.background, justifyContent: 'center', alignItems: 'center' }]}>
        <Text style={{ color: theme.primaryText }}>Loading puzzle...</Text>
      </View>
    );
  }

  return (
    <View style={[styles.screen, { backgroundColor: theme.background }]}>
      <ScrollView
        contentContainerStyle={[styles.content, { paddingTop: insets.top, paddingBottom: insets.bottom + 24 }]}
        showsVerticalScrollIndicator={false}
      >
        <GameHeader mode={mode} difficulty={difficulty} onBack={confirmHome} onPause={game.pause} />
        <GameStats state={game.state} />
        <TargetPanel target={game.currentTarget} />
        <View style={styles.boardWrap}>
          <PuzzleBoard
            board={game.state.board}
            gridSize={gridSize}
            selected={game.selected}
            hintPath={game.hintPath}
            isLocked={game.isLocked}
            errorPulse={game.errorPulse}
            onSelect={game.selectIndex}
            onSubmit={game.submit}
          />
        </View>
        <SelectionPanel sum={game.runningSum} target={game.currentTarget} onSubmit={game.submit} />
        <GameControls
          hintsRemaining={game.state.hintsRemaining}
          onHint={game.hint}
          onClear={game.clearSelection}
          onRestart={confirmRestart}
        />
        {game.scoreIncrement !== null ? (
          <Text style={[styles.scoreIncrement, { color: theme.rewardAccent }]}>+{game.scoreIncrement}</Text>
        ) : null}
        {game.incorrectMessage ? (
          <Text style={[styles.incorrectMessage, { color: theme.error }]}>{game.incorrectMessage}</Text>
        ) : null}
      </ScrollView>

      <PauseModal
        visible={game.state.status === 'paused'}
        onResume={game.resume}
        onRestart={() => {
          game.resume();
          confirmRestart();
        }}
        onHome={confirmHome}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { width: '100%', maxWidth: 520, alignSelf: 'center', paddingHorizontal: 24 },
  boardWrap: { marginTop: 20, width: '100%' },
  scoreIncrement: {
    position: 'absolute',
    right: 32,
    top: 250,
    fontFamily: 'Inter_700Bold',
    fontSize: 18,
  },
  incorrectMessage: {
    position: 'absolute',
    left: 24,
    right: 24,
    bottom: 90,
    fontFamily: 'Inter_600SemiBold',
    fontSize: 13,
    textAlign: 'center',
  },
});
