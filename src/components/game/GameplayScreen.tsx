import { Alert, Animated, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { DIFFICULTIES } from '@/src/game/config';
import type { Difficulty, Mode } from '@/src/game/types';
import { usePuzzleGame } from '@/src/hooks/usePuzzleGame';
import { useTheme } from '@/src/theme/ThemeProvider';
import { PuzzleBoard } from './PuzzleBoard';
import { GameControls, GameHeader, GameStats, TargetPanel } from './GameplayComponents';
import { PauseModal, SelectionPanel } from './Overlays';
import { showRewardedHint } from '@/src/services/monetization/ads';
import { useEffectiveReducedMotion } from '@/src/hooks/useEffectiveReducedMotion';
import { getAdRemovalEntitlement } from '@/src/services/monetization/entitlements';

export function GameplayScreen({ mode, difficulty, seed, puzzleDate, startFresh }: { mode: Mode; difficulty: Difficulty; seed?: number; puzzleDate?: string; startFresh?: boolean }) {
  const { theme, preferences } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const game = usePuzzleGame(mode, difficulty, seed, puzzleDate, startFresh);
  const gridSize = DIFFICULTIES[difficulty].gridSize;
  const navigatedToResult = useRef(false);
  const [restartConfirmationVisible, setRestartConfirmationVisible] = useState(false);
  const [rewardMessage, setRewardMessage] = useState<string | null>(null);
  const seenRewardEvents = useRef(new Set<string>());
  const rewardRequestInFlight = useRef(false);
  const [rewardLoading, setRewardLoading] = useState(false);
  const reducedMotion = useEffectiveReducedMotion();
  const [scoreMotion] = useState(() => new Animated.Value(0));
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);

  useEffect(() => {
    if (game.scoreIncrement === null || reducedMotion) return;
    scoreMotion.setValue(0);
    Animated.timing(scoreMotion, { toValue: 1, duration: 550, useNativeDriver: true }).start();
  }, [game.scoreIncrement, reducedMotion, scoreMotion]);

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
    if (!preferences.confirmRestart) {
      game.restart();
      return;
    }
    setRestartConfirmationVisible(true);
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
        ref={scrollRef}
        contentContainerStyle={[styles.content, { paddingTop: insets.top, paddingBottom: insets.bottom + 24 }]}
        showsVerticalScrollIndicator={false}
      >
        <GameHeader mode={mode} difficulty={difficulty} onBack={confirmHome} onPause={game.pause} />
        <GameStats state={game.state} />
        <TargetPanel target={game.currentTarget} />
        {game.hintMessage ? (
          <Text accessibilityRole="alert" accessibilityLiveRegion="polite" style={[styles.hintMessage, { color: theme.primaryText, backgroundColor: theme.elevatedSurface, borderColor: theme.primaryAccent }]}>
            {game.hintMessage}
          </Text>
        ) : null}
        <View style={styles.boardWrap}>
          <PuzzleBoard
            board={game.state.board}
            gridSize={gridSize}
            selected={game.selected}
            hintPath={game.hintPath}
            isLocked={game.isLocked}
            errorPulse={game.errorPulse}
            success={game.isLocked && game.selected.length > 1}
            onSelect={game.selectIndex}
            onSubmit={game.submit}
            onDragStart={game.beginDrag}
            onDragCancel={game.cancelDrag}
          />
        </View>
        <Text style={[styles.guide, { color: theme.secondaryText }]}>Tap neighbors and Submit, or drag and release.</Text>
        <SelectionPanel sum={game.runningSum} target={game.currentTarget} onSubmit={game.submit} showTotal={preferences.showSelectionTotal} />
        <GameControls
          hintsRemaining={game.state.hintsRemaining}
          onHint={() => {
            game.hint();
            scrollRef.current?.scrollTo({ y: 0, animated: !reducedMotion });
          }}
          onClear={game.clearSelection}
          onRestart={confirmRestart}
        />
        <Pressable accessibilityRole="button" onPress={() => router.push('/how-to-play')} style={styles.helpLink}>
          <Text style={[styles.helpLabel, { color: theme.primaryAccent }]}>How to play</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Watch an ad for an optional bonus hint"
          disabled={rewardLoading}
          onPress={() => {
            if (rewardRequestInFlight.current) return;
            const attemptId = game.state.attemptId;
            rewardRequestInFlight.current = true;
            setRewardLoading(true);
            const isPremium = getAdRemovalEntitlement().active;
            const grant = () => {
              if (!game.isCurrentAttempt(attemptId)) return;
              if (game.grantRewardedHint(attemptId)) {
                setRewardMessage(isPremium
                  ? 'Bonus hint added with Tally Blast Plus.'
                  : 'Bonus hint granted. It was not taken from your three free hints.');
              } else {
                setRewardMessage('This attempt has reached its optional bonus-hint limit.');
              }
            };
            const request = isPremium
              ? Promise.resolve().then(grant)
              : showRewardedHint(attemptId).then((result) => {
                if (!game.isCurrentAttempt(attemptId) || result.attemptId !== attemptId) return;
                if (result.rewardEarned && result.rewardEventId && !seenRewardEvents.current.has(result.rewardEventId)) {
                  seenRewardEvents.current.add(result.rewardEventId);
                  grant();
                } else {
                  setRewardMessage(result.status === 'unsupported'
                    ? 'Rewarded hints are not supported on this platform.'
                    : 'Optional hints are unavailable. You can keep playing with your free hints.');
                }
              });
            void request.catch((failure) => {
              console.error('Unable to request a rewarded hint', failure);
              if (game.isCurrentAttempt(attemptId)) {
                setRewardMessage('The optional hint is unavailable. You can continue playing without it.');
              }
            }).finally(() => {
              rewardRequestInFlight.current = false;
              setRewardLoading(false);
            });
          }}
          style={styles.rewardedHint}
        >
          <Text style={[styles.rewardedHintLabel, { color: theme.secondaryText }]}>
            {rewardLoading ? 'Loading optional hint…' : getAdRemovalEntitlement().active ? 'Get a bonus hint' : 'Watch ad for a hint'}
          </Text>
        </Pressable>
        {rewardMessage ? <Text accessibilityRole="alert" style={[styles.rewardMessage, { color: theme.secondaryText }]}>{rewardMessage}</Text> : null}
        {game.scoreIncrement !== null ? (
          <Animated.Text style={[styles.scoreIncrement, { color: theme.rewardAccent }, !reducedMotion && {
            opacity: scoreMotion.interpolate({ inputRange: [0, 0.6, 1], outputRange: [1, 1, 0] }),
            transform: [{ translateY: scoreMotion.interpolate({ inputRange: [0, 1], outputRange: [0, -24] }) }],
          }]}>+{game.scoreIncrement}</Animated.Text>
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
      <Modal visible={restartConfirmationVisible} transparent animationType="fade" onRequestClose={() => setRestartConfirmationVisible(false)}>
        <View style={styles.confirmBackdrop}>
          <View accessibilityRole="alert" style={[styles.confirmDialog, { backgroundColor: theme.elevatedSurface, borderColor: theme.border }]}>
            <Text style={[styles.confirmTitle, { color: theme.primaryText }]}>Restart puzzle?</Text>
            <Text style={[styles.confirmMessage, { color: theme.secondaryText }]}>Your current score and moves will be reset.</Text>
            <View style={styles.confirmActions}>
              <Pressable accessibilityRole="button" onPress={() => setRestartConfirmationVisible(false)} style={[styles.confirmButton, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                <Text style={[styles.confirmButtonText, { color: theme.primaryText }]}>Cancel</Text>
              </Pressable>
              <Pressable accessibilityRole="button" onPress={() => { setRestartConfirmationVisible(false); game.restart(); }} style={[styles.confirmButton, { backgroundColor: theme.destructiveAccent }]}>
                <Text style={[styles.confirmButtonText, { color: '#FFFFFF' }]}>Restart</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { width: '100%', maxWidth: 520, alignSelf: 'center', paddingHorizontal: 24 },
  boardWrap: { marginTop: 20, width: '100%' },
  guide: { marginTop: 10, fontFamily: 'Inter_400Regular', fontSize: 12, lineHeight: 17, textAlign: 'center' },
  helpLink: { minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  helpLabel: { fontFamily: 'Inter_600SemiBold', fontSize: 13, textDecorationLine: 'underline' },
  hintMessage: { marginTop: 12, padding: 10, borderWidth: 1, borderRadius: 12, fontFamily: 'Inter_600SemiBold', fontSize: 13, lineHeight: 19 },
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
  rewardedHint: { minHeight: 44, alignItems: 'center', justifyContent: 'center', marginTop: 4 },
  rewardedHintLabel: { fontFamily: 'Inter_500Medium', fontSize: 12, textDecorationLine: 'underline' },
  rewardMessage: { fontFamily: 'Inter_400Regular', fontSize: 11, lineHeight: 16, textAlign: 'center', paddingHorizontal: 8 },
  confirmBackdrop: { flex: 1, padding: 24, backgroundColor: 'rgba(5, 10, 20, 0.72)', justifyContent: 'center', alignItems: 'center' },
  confirmDialog: { width: '100%', maxWidth: 360, borderRadius: 20, borderWidth: 1, padding: 20 },
  confirmTitle: { fontFamily: 'Inter_700Bold', fontSize: 18, lineHeight: 24 },
  confirmMessage: { fontFamily: 'Inter_400Regular', fontSize: 14, lineHeight: 21, marginTop: 10 },
  confirmActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 10, marginTop: 20 },
  confirmButton: { minWidth: 96, minHeight: 44, paddingHorizontal: 16, borderRadius: 12, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  confirmButtonText: { fontFamily: 'Inter_600SemiBold', fontSize: 13 },
});
