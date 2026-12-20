import { useCallback, useEffect, useLayoutEffect, useMemo, useReducer, useRef, useState } from 'react';
import { setAudioModeAsync, useAudioPlayer } from 'expo-audio';
import { Alert } from 'react-native';

import { DIFFICULTIES } from '@/src/game/config';
import { generateBoard, generateObjectives } from '@/src/game/generator';
import { applyGravityAndRefill, ensureNextObjectiveSolvable } from '@/src/game/reducer';
import { mulberry32, hashSeed } from '@/src/game/random';
import { basePathScore, evaluateSubmission, victoryBonus } from '@/src/game/scoring';
import { findPath } from '@/src/game/solver';
import { EMPTY_HINT, updateHintDisplay } from '@/src/game/hintDisplay';
import { pathSum, selectPathTile } from '@/src/game/validation';
import type { Difficulty, Mode, PuzzleGameState } from '@/src/game/types';
import { loadGameState, saveGameState } from '@/src/storage/gameState';
import { loadStatistics } from '@/src/storage/statistics';
import { clearPracticeSession, savePracticeSession } from '@/src/storage/practiceSession';
import { createAttemptId, createTerminalResult } from '@/src/game/results';
import { dailySeedForDate } from '@/src/game/calendar';
import { recordTerminalResult } from '@/src/storage/analytics';
import { captureProgressGeneration } from '@/src/storage/progressWrites';
import { hapticFeedback } from '@/src/services/haptics';
import { playGameSound, type GameAudioPlayers, type SoundCue } from '@/src/services/audio';
import { usePreferences } from '@/src/theme/ThemeProvider';

export function localDateString(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function dailySeed(date = new Date()) {
  return dailySeedForDate(localDateString(date));
}

let practiceSeedCounter = 0;
export function createPracticeSeed() {
  practiceSeedCounter = (practiceSeedCounter + 1) >>> 0;
  const seed = hashSeed(`sumora-practice-${Date.now()}-${practiceSeedCounter}-${Math.random()}`);
  return seed === 0 ? 1 : seed;
}

function createInitialState(mode: Mode, difficulty: Difficulty, seed: number, puzzleDate = localDateString()): PuzzleGameState {
  const board = generateBoard(difficulty, seed);
  const config = DIFFICULTIES[difficulty];
  const timestamp = Date.now();
  return {
    mode,
    difficulty,
    seed,
    puzzleDate: mode === 'daily' ? puzzleDate : '',
    board,
    objectives: generateObjectives(difficulty, seed ^ 0x5EED1234, board),
    objectiveIndex: 0,
    score: 0,
    movesRemaining: config.moves,
    hintsRemaining: 3,
    status: 'playing',
    completionStatus: 'unfinished',
    attemptId: createAttemptId(mode, seed, timestamp),
    successfulSubmissions: 0,
    incorrectSubmissions: 0,
    hintsUsed: 0,
    rewardedHintsGranted: 0,
  };
}

export function usePuzzleGame(mode: Mode, difficulty: Difficulty = 'medium', suppliedSeed?: number, puzzleDate?: string, startFresh = false) {
  const { preferences } = usePreferences();
  const selectionPlayer = useAudioPlayer(require('../../assets/audio/tile-select.wav'));
  const successPlayer = useAudioPlayer(require('../../assets/audio/target-success.wav'));
  const incorrectPlayer = useAudioPlayer(require('../../assets/audio/target-incorrect.wav'));
  const victoryPlayer = useAudioPlayer(require('../../assets/audio/victory.wav'));
  const failurePlayer = useAudioPlayer(require('../../assets/audio/failure.wav'));
  const audioPlayers: GameAudioPlayers = useMemo(() => ({
    selection: selectionPlayer,
    success: successPlayer,
    incorrect: incorrectPlayer,
    victory: victoryPlayer,
    failure: failurePlayer,
  }), [selectionPlayer, successPlayer, incorrectPlayer, victoryPlayer, failurePlayer]);
  const sound = useCallback((cue: SoundCue) => playGameSound(audioPlayers, cue, preferences.soundEnabled), [audioPlayers, preferences.soundEnabled]);
  const [seed, setSeed] = useState(() => suppliedSeed ?? (mode === 'daily' ? dailySeed() : createPracticeSeed()));
  const [state, setState] = useState<PuzzleGameState>(() => createInitialState(mode, difficulty, seed, puzzleDate));
  const [selected, setSelected] = useState<number[]>([]);
  const selectedRef = useRef<number[]>([]);
  const dragStartSelection = useRef<number[]>([]);
  const submitting = useRef(false);
  const attemptGeneration = useRef(0);
  const activeAttemptId = useRef(state.attemptId);
  const activeAttemptStatus = useRef(state.status);
  const rewardedHintCount = useRef(0);
  useLayoutEffect(() => {
    activeAttemptId.current = state.attemptId;
    activeAttemptStatus.current = state.status;
  }, [state.attemptId, state.status]);
  const [hintDisplay, updateHint] = useReducer(updateHintDisplay, EMPTY_HINT);
  const [isLocked, setIsLocked] = useState(false);
  const [errorPulse, setErrorPulse] = useState(false);
  const [scoreIncrement, setScoreIncrement] = useState<number | null>(null);
  const [incorrectMessage, setIncorrectMessage] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [resultId, setResultId] = useState<string | null>(null);
  const completionHandled = useRef(false);
  const resultProcessed = useRef(false);

  useEffect(() => {
    setAudioModeAsync({ playsInSilentMode: false, interruptionMode: 'mixWithOthers' }).catch((failure) => {
      console.warn('Unable to configure game audio', failure);
    });
  }, []);

  useEffect(() => {
    let active = true;
    (startFresh ? Promise.resolve(null) : loadGameState(mode, seed)).then((saved) => {
      if (!active) return;
      const restored = saved;
      if (restored) {
        activeAttemptId.current = restored.attemptId ?? createAttemptId(mode, seed, Date.now());
        rewardedHintCount.current = restored.rewardedHintsGranted ?? 0;
        setState({
          ...restored,
          attemptId: activeAttemptId.current,
          successfulSubmissions: restored.successfulSubmissions ?? restored.objectiveIndex,
          incorrectSubmissions: restored.incorrectSubmissions ?? Math.max(0, DIFFICULTIES[difficulty].moves - restored.movesRemaining - restored.objectiveIndex),
          hintsUsed: restored.hintsUsed ?? Math.max(0, 3 - restored.hintsRemaining),
          rewardedHintsGranted: restored.rewardedHintsGranted ?? 0,
        });
      } else {
        const fresh = createInitialState(mode, difficulty, seed, puzzleDate);
        activeAttemptId.current = fresh.attemptId;
        rewardedHintCount.current = 0;
        setState(fresh);
      }
      setLoaded(true);
    }).catch((failure) => {
      console.error('Unable to load saved puzzle', failure);
      Alert.alert('Unable to load puzzle', 'Your saved progress could not be loaded. Please try again.');
    });
    return () => { active = false; };
  }, [difficulty, mode, seed, puzzleDate, startFresh]);

  useEffect(() => {
    if (!loaded) return;
    const expectedGeneration = captureProgressGeneration();
    saveGameState(state, expectedGeneration).catch((failure) => {
      console.error('Unable to save puzzle progress', failure);
      Alert.alert('Unable to save puzzle', 'Your progress may not be saved. Check your device storage.');
    });
    if (mode === 'practice') {
      if (state.status === 'playing' && state.completionStatus === 'unfinished') {
        savePracticeSession(seed, state.difficulty, expectedGeneration).catch((failure) => {
          console.error('Unable to save practice session', failure);
          Alert.alert('Unable to save practice', 'Your active practice puzzle may not be available to resume.');
        });
      }
    }
  }, [loaded, mode, seed, state]);

  const runningSum = useMemo(
    () => pathSum(selected.map((index) => state.board[index]?.value ?? 0)),
    [selected, state.board],
  );
  const currentTarget = state.objectives[state.objectiveIndex]?.target ?? 0;

  const haptic = useCallback((kind: 'light' | 'success' | 'error') => {
    void hapticFeedback(kind);
  }, []);

  const clearSelection = useCallback(() => {
    selectedRef.current = [];
    setSelected([]);
    updateHint({ type: 'clear' });
  }, []);

  const selectIndex = useCallback((index: number) => {
    if (submitting.current || isLocked || state.status !== 'playing') return;
    const current = selectedRef.current;
    const next = selectPathTile(current, index, DIFFICULTIES[state.difficulty].gridSize);
    if (next !== current) {
      selectedRef.current = next;
      setSelected(next);
      if (next.length > current.length) {
        sound('selection');
        haptic('light');
      }
    }
  }, [haptic, isLocked, sound, state.difficulty, state.status]);

  const backtrackIndex = useCallback((index: number) => {
    const current = selectedRef.current;
    if (current[current.length - 2] === index) {
      selectedRef.current = current.slice(0, -1);
      setSelected(selectedRef.current);
    }
  }, []);

  const submit = useCallback(() => {
    if (submitting.current || isLocked || state.status !== 'playing') return;
    const path = selectedRef.current;
    const submission = evaluateSubmission(path.length, pathSum(path.map((index) => state.board[index].value)), currentTarget);
    if (submission === 'ignored') {
      selectedRef.current = [];
      setSelected([]);
      return;
    }
    submitting.current = true;
    const correct = submission === 'correct';
    if (!correct) {
      sound('incorrect');
      setErrorPulse(true);
      setIncorrectMessage('Incorrect sum · 1 move used');
      haptic('error');
      setTimeout(() => {
        setErrorPulse(false);
        setIncorrectMessage(null);
      }, 900);
      selectedRef.current = [];
      setSelected([]);
      setState((previous) => ({
        ...previous,
        incorrectSubmissions: previous.incorrectSubmissions + 1,
      }));
      const finishedAt = Date.now();
      setState((previous) => {
        const nextMoves = previous.movesRemaining - 1;
        if (nextMoves <= 0 && previous.objectiveIndex < previous.objectives.length) {
          return { ...previous, movesRemaining: 0, status: 'failure', completionStatus: 'failed', finishedAt };
        }
        return { ...previous, movesRemaining: nextMoves };
      });
      submitting.current = false;
      return;
    }

    setIsLocked(true);
    sound('success');
    haptic('success');
    const points = path.length;
    const increment = basePathScore(currentTarget, points);
    const generation = attemptGeneration.current;
    setScoreIncrement(increment);
    setTimeout(() => { if (attemptGeneration.current === generation) setScoreIncrement(null); }, 600);

    setTimeout(() => {
      if (attemptGeneration.current !== generation) return;
      const finishedAt = Date.now();
      setState((previous) => {
        const nextMoves = previous.movesRemaining - 1;
        const objectives = previous.objectives.map((objective, index) =>
          index === previous.objectiveIndex ? { ...objective, completed: true } : objective,
        );
        const objectiveIndex = previous.objectiveIndex + 1;
        const refillSeed = mulberry32(previous.seed ^ (previous.movesRemaining * 0x45D9F3B));
        const refillSeedValue = Math.floor(refillSeed() * 0xffffffff) >>> 0;
        const board = applyGravityAndRefill(previous.board, path, DIFFICULTIES[previous.difficulty].gridSize, refillSeedValue);
        let next: PuzzleGameState = {
          ...previous,
          board,
          objectives,
          objectiveIndex,
          score: previous.score + increment,
          movesRemaining: nextMoves,
          successfulSubmissions: previous.successfulSubmissions + 1,
        };
        next = ensureNextObjectiveSolvable(next);

        if (objectiveIndex >= objectives.length) {
          const finalScore = next.score + victoryBonus(nextMoves);
          completionHandled.current = true;
          next = { ...next, score: finalScore, status: 'victory', completionStatus: 'completed', finishedAt };
        } else if (nextMoves <= 0) {
          next = { ...next, status: 'failure', completionStatus: 'failed', finishedAt };
        }
        return next;
      });
      selectedRef.current = [];
      setSelected([]);
      updateHint({ type: 'clear' });
      setIsLocked(false);
      submitting.current = false;
    }, 220);
  }, [currentTarget, haptic, isLocked, sound, state.board, state.status]);

  useEffect(() => {
    if (!loaded || (state.status !== 'victory' && state.status !== 'failure')) return;
    if (resultProcessed.current) return;
    resultProcessed.current = true;
    const expectedGeneration = captureProgressGeneration();
    sound(state.status === 'victory' ? 'victory' : 'failure');
    saveGameState(state, expectedGeneration).then(() => loadStatistics(expectedGeneration)).then(async (statistics) => {
      const snapshot = createTerminalResult(state, statistics);
      await recordTerminalResult(snapshot, expectedGeneration);
      if (state.mode === 'practice') await clearPracticeSession(expectedGeneration);
      setResultId(snapshot.resultId);
    }).catch((failure) => {
      console.error('Unable to save puzzle result', failure);
      Alert.alert('Unable to save result', 'Your result could not be saved. Reopen the app to retry.');
    });
  }, [loaded, sound, state]);

  const hint = useCallback(() => {
    if (isLocked || state.status !== 'playing') return;
    if (state.hintsRemaining <= 0) {
      updateHint({ type: 'message', message: 'No free hints left. You can still play.' });
      return;
    }
    const path = findPath(state.board, DIFFICULTIES[state.difficulty].gridSize, currentTarget);
    if (!path) {
      updateHint({ type: 'message', message: 'No hint is available for this board. No hint was used.' });
      return;
    }
    selectedRef.current = [];
    setSelected([]);
    updateHint({ type: 'show', path, board: state.board });
    setState((previous) => ({
      ...previous,
      hintsRemaining: previous.hintsRemaining - 1,
      hintsUsed: previous.hintsUsed + 1,
    }));
  }, [currentTarget, isLocked, state.board, state.difficulty, state.hintsRemaining, state.status]);

  const grantRewardedHint = useCallback((expectedAttemptId: string) => {
    if (activeAttemptId.current !== expectedAttemptId || activeAttemptStatus.current !== 'playing' || isLocked ||
        rewardedHintCount.current >= 2) return false;
    rewardedHintCount.current += 1;
    setState((previous) => previous.attemptId !== expectedAttemptId || previous.status !== 'playing'
      ? previous
      : {
        ...previous,
        hintsRemaining: previous.hintsRemaining + 1,
        rewardedHintsGranted: rewardedHintCount.current,
      });
    return true;
  }, [isLocked]);

  const restart = useCallback(() => {
    const fresh = createInitialState(mode, difficulty, seed, puzzleDate);
    attemptGeneration.current += 1;
    activeAttemptId.current = fresh.attemptId;
    rewardedHintCount.current = 0;
    completionHandled.current = false;
    resultProcessed.current = false;
    setResultId(null);
    setState(fresh);
    selectedRef.current = [];
    submitting.current = false;
    setScoreIncrement(null);
    setSelected([]);
    updateHint({ type: 'clear' });
    setIsLocked(false);
  }, [difficulty, mode, seed, puzzleDate]);

  const anotherPuzzle = useCallback(() => {
    if (mode !== 'practice') return;
    attemptGeneration.current += 1;
    let nextSeed = createPracticeSeed();
    if (nextSeed === seed) nextSeed = (nextSeed ^ 0x9E3779B9) >>> 0;
    setSeed(nextSeed);
    const fresh = createInitialState('practice', difficulty, nextSeed);
    activeAttemptId.current = fresh.attemptId;
    rewardedHintCount.current = 0;
    completionHandled.current = false;
    resultProcessed.current = false;
    setResultId(null);
    setState(fresh);
    selectedRef.current = [];
    submitting.current = false;
    setScoreIncrement(null);
    setSelected([]);
    updateHint({ type: 'clear' });
    setIncorrectMessage(null);
    setIsLocked(false);
  }, [difficulty, mode, seed]);

  const pause = useCallback(() => {
    setState((previous) => previous.status === 'playing' ? { ...previous, status: 'paused' } : previous);
  }, []);

  const resume = useCallback(() => {
    setState((previous) => previous.status === 'paused' ? { ...previous, status: 'playing' } : previous);
  }, []);

  return {
    state,
    seed,
    selected,
    hintPath: hintDisplay.path,
    hintMessage: hintDisplay.message,
    runningSum,
    currentTarget,
    isLocked,
    errorPulse,
    scoreIncrement,
    incorrectMessage,
    resultId,
    loaded,
    selectIndex,
    backtrackIndex,
    beginDrag: () => { dragStartSelection.current = [...selectedRef.current]; },
    isCurrentAttempt: (attemptId: string) => activeAttemptId.current === attemptId,
    cancelDrag: () => { selectedRef.current = dragStartSelection.current; setSelected(selectedRef.current); },
    submit,
    clearSelection,
    hint,
    grantRewardedHint,
    restart,
    anotherPuzzle,
    pause,
    resume,
  };
}
