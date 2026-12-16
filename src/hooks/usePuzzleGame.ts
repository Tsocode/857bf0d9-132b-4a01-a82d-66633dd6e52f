import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as Haptics from 'expo-haptics';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Alert } from 'react-native';

import { DIFFICULTIES } from '@/src/game/config';
import { generateBoard, generateObjectives } from '@/src/game/generator';
import { applyGravityAndRefill, ensureNextObjectiveSolvable } from '@/src/game/reducer';
import { mulberry32, hashSeed } from '@/src/game/random';
import { basePathScore, evaluateSubmission, victoryBonus } from '@/src/game/scoring';
import { findPath } from '@/src/game/solver';
import { isOrthogonallyAdjacent, pathSum } from '@/src/game/validation';
import type { Difficulty, Mode, Point, PuzzleGameState } from '@/src/game/types';
import { loadGameState, saveGameState } from '@/src/storage/gameState';
import { loadStatistics, saveStatistics } from '@/src/storage/statistics';
import { clearPracticeSession, savePracticeSession } from '@/src/storage/practiceSession';
import { createAttemptId, createPuzzleId, calculateAccuracy, type ResultSnapshot } from '@/src/game/results';
import { calculateStarRating } from '@/src/game/rating';
import { saveResult } from '@/src/storage/results';
import { dailySeedForDate } from '@/src/game/calendar';
import { recordDailyResult } from '@/src/storage/dailyLedger';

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
  };
}

export function usePuzzleGame(mode: Mode, difficulty: Difficulty = 'medium', suppliedSeed?: number, puzzleDate?: string, startFresh = false) {
  const [seed, setSeed] = useState(() => suppliedSeed ?? (mode === 'daily' ? dailySeed() : createPracticeSeed()));
  const [state, setState] = useState<PuzzleGameState>(() => createInitialState(mode, difficulty, seed, puzzleDate));
  const [selected, setSelected] = useState<number[]>([]);
  const [hintPath, setHintPath] = useState<number[]>([]);
  const [isLocked, setIsLocked] = useState(false);
  const [errorPulse, setErrorPulse] = useState(false);
  const [scoreIncrement, setScoreIncrement] = useState<number | null>(null);
  const [incorrectMessage, setIncorrectMessage] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [resultId, setResultId] = useState<string | null>(null);
  const completionHandled = useRef(false);
  const resultProcessed = useRef(false);

  useEffect(() => {
    let active = true;
    (startFresh ? Promise.resolve(null) : loadGameState(mode, seed)).then((saved) => {
      if (!active) return;
      const restored = saved;
      if (restored) {
        setState({
          ...restored,
          attemptId: restored.attemptId ?? createAttemptId(mode, seed, Date.now()),
          successfulSubmissions: restored.successfulSubmissions ?? restored.objectiveIndex,
          incorrectSubmissions: restored.incorrectSubmissions ?? Math.max(0, DIFFICULTIES[difficulty].moves - restored.movesRemaining - restored.objectiveIndex),
          hintsUsed: restored.hintsUsed ?? Math.max(0, 3 - restored.hintsRemaining),
        });
      } else {
        setState(createInitialState(mode, difficulty, seed, puzzleDate));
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
    saveGameState(state).catch((failure) => {
      console.error('Unable to save puzzle progress', failure);
      Alert.alert('Unable to save puzzle', 'Your progress may not be saved. Check your device storage.');
    });
    if (mode === 'practice') {
      if (state.status === 'playing' && state.completionStatus === 'unfinished') {
        savePracticeSession(seed, state.difficulty).catch(() => {});
      } else {
        clearPracticeSession().catch(() => {});
      }
    }
  }, [loaded, mode, seed, state]);

  const runningSum = useMemo(
    () => pathSum(selected.map((index) => state.board[index]?.value ?? 0)),
    [selected, state.board],
  );
  const currentTarget = state.objectives[state.objectiveIndex]?.target ?? 0;

  const haptic = useCallback(async (kind: 'light' | 'success' | 'error') => {
    const enabled = await AsyncStorage.getItem('sumora.haptics');
    if (enabled === 'off') return;
    if (kind === 'success') await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    else if (kind === 'error') await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    else await Haptics.selectionAsync();
  }, []);

  const clearSelection = useCallback(() => {
    setSelected([]);
    setHintPath([]);
  }, []);

  const selectIndex = useCallback((index: number) => {
    if (isLocked || state.status !== 'playing') return;
    setHintPath([]);
    setSelected((current) => {
      if (current.includes(index)) {
        const previousIndex = current[current.length - 2];
        if (previousIndex === index) return current.slice(0, -1);
        return current;
      }
      if (current.length === 0) {
        haptic('light');
        return [index];
      }
      const gridSize = DIFFICULTIES[state.difficulty].gridSize;
      const last = current[current.length - 1];
      const lastPoint: Point = { row: Math.floor(last / gridSize), col: last % gridSize };
      const nextPoint: Point = { row: Math.floor(index / gridSize), col: index % gridSize };
      if (!isOrthogonallyAdjacent(lastPoint, nextPoint)) return current;
      haptic('light');
      return [...current, index];
    });
  }, [haptic, isLocked, state.difficulty, state.status]);

  const backtrackIndex = useCallback((index: number) => {
    setSelected((current) => {
      const position = current.indexOf(index);
      if (position >= 0 && position === current.length - 2) return current.slice(0, -1);
      return current;
    });
  }, []);

  const submit = useCallback(() => {
    if (isLocked || state.status !== 'playing') return;
    const submission = evaluateSubmission(selected.length, runningSum, currentTarget);
    if (submission === 'ignored') {
      setSelected([]);
      return;
    }
    const correct = submission === 'correct';
    if (!correct) {
      setErrorPulse(true);
      setIncorrectMessage('Incorrect sum · 1 move used');
      haptic('error');
      setTimeout(() => {
        setErrorPulse(false);
        setIncorrectMessage(null);
      }, 900);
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
      return;
    }

    setIsLocked(true);
    haptic('success');
    const points = selected.length;
    const increment = basePathScore(currentTarget, points);
    setScoreIncrement(increment);
    setTimeout(() => setScoreIncrement(null), 600);

    setTimeout(() => {
      const finishedAt = Date.now();
      setState((previous) => {
        const nextMoves = previous.movesRemaining - 1;
        const objectives = previous.objectives.map((objective, index) =>
          index === previous.objectiveIndex ? { ...objective, completed: true } : objective,
        );
        const objectiveIndex = previous.objectiveIndex + 1;
        const refillSeed = mulberry32(previous.seed ^ (previous.movesRemaining * 0x45D9F3B));
        const refillSeedValue = Math.floor(refillSeed() * 0xffffffff) >>> 0;
        const board = applyGravityAndRefill(previous.board, selected, DIFFICULTIES[previous.difficulty].gridSize, refillSeedValue);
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
      setSelected([]);
      setHintPath([]);
      setIsLocked(false);
    }, 220);
  }, [currentTarget, haptic, isLocked, runningSum, selected, state.status]);

  useEffect(() => {
    if (!loaded || (state.status !== 'victory' && state.status !== 'failure')) return;
    if (resultProcessed.current) return;
    resultProcessed.current = true;
    const outcome = state.status;
    saveGameState(state).then(() => loadStatistics()).then(async (statistics) => {
      const previousBest = statistics.bestScore;
      const victory = outcome === 'victory';
      const key = `${state.mode}:${state.mode === 'daily' ? state.puzzleDate : state.seed}`;
      const completed = statistics.completedPuzzles ?? [];
      let dayStreak = statistics.dayStreak;
      let lastDailyDate = statistics.lastDailyDate;
      let streakIncreased = false;

      if (victory && state.mode === 'daily' && state.puzzleDate === localDateString(new Date(state.finishedAt ?? Date.now())) && !completed.includes(key)) {
        if (lastDailyDate !== state.puzzleDate) {
          if (lastDailyDate) {
            const previous = new Date(`${lastDailyDate}T12:00:00`);
            previous.setDate(previous.getDate() + 1);
            if (localDateString(previous) === state.puzzleDate) dayStreak += 1;
            else dayStreak = 1;
          } else {
            dayStreak = 1;
          }
          streakIncreased = true;
          lastDailyDate = state.puzzleDate;
        }
      }

      if (victory && state.mode !== 'daily') {
        await saveStatistics({
          ...statistics,
          dayStreak,
          lastDailyDate,
          puzzlesSolved: completed.includes(key) ? statistics.puzzlesSolved : statistics.puzzlesSolved + 1,
          bestScore: Math.max(previousBest, state.score),
          completedPuzzles: completed.includes(key) ? completed : [...completed, key],
        });
      }

      const completedObjectives = state.objectives.filter((objective) => objective.completed).length;
      const totalSubmissions = state.successfulSubmissions + state.incorrectSubmissions;
      const snapshot: ResultSnapshot = {
        resultId: state.attemptId,
        attemptId: state.attemptId,
        puzzleId: createPuzzleId(state.mode, state.seed, state.puzzleDate),
        seed: state.seed,
        mode: state.mode,
        difficulty: state.difficulty,
        puzzleDate: state.puzzleDate,
        completionTimestamp: state.finishedAt ?? Date.now(),
        outcome,
        finalScore: state.score,
        previousBestScore: previousBest,
        personalBest: outcome === 'victory' && state.score > previousBest,
        objectivesCompleted: completedObjectives,
        totalObjectives: state.objectives.length,
        remainingMoves: state.movesRemaining,
        successfulSubmissions: state.successfulSubmissions,
        incorrectSubmissions: state.incorrectSubmissions,
        totalMoveSubmissions: totalSubmissions,
        accuracy: calculateAccuracy(state.successfulSubmissions, totalSubmissions),
        starRating: calculateStarRating(outcome, state.incorrectSubmissions, completedObjectives, state.objectives.length),
        hintsUsed: state.hintsUsed,
        dailyStreakIncreased: streakIncreased,
        schemaVersion: 1,
      };
      if (victory && state.mode === 'daily') await recordDailyResult(snapshot);
      else await saveResult(snapshot);
      setResultId(snapshot.resultId);
    }).catch((failure) => {
      console.error('Unable to save puzzle result', failure);
      Alert.alert('Unable to save result', 'Your result could not be saved. Reopen the app to retry.');
    });
  }, [loaded, state]);

  const hint = useCallback(() => {
    if (isLocked || state.status !== 'playing' || state.hintsRemaining <= 0) return;
    const path = findPath(state.board, DIFFICULTIES[state.difficulty].gridSize, currentTarget);
    if (!path) return;
    setHintPath(path);
    setState((previous) => ({
      ...previous,
      hintsRemaining: previous.hintsRemaining - 1,
      hintsUsed: previous.hintsUsed + 1,
    }));
  }, [currentTarget, isLocked, state.board, state.difficulty, state.hintsRemaining, state.status]);

  const restart = useCallback(() => {
    const fresh = createInitialState(mode, difficulty, seed, puzzleDate);
    completionHandled.current = false;
    resultProcessed.current = false;
    setResultId(null);
    setState(fresh);
    setSelected([]);
    setHintPath([]);
    setIsLocked(false);
  }, [difficulty, mode, seed, puzzleDate]);

  const anotherPuzzle = useCallback(() => {
    if (mode !== 'practice') return;
    let nextSeed = createPracticeSeed();
    if (nextSeed === seed) nextSeed = (nextSeed ^ 0x9E3779B9) >>> 0;
    setSeed(nextSeed);
    const fresh = createInitialState('practice', difficulty, nextSeed);
    completionHandled.current = false;
    resultProcessed.current = false;
    setResultId(null);
    setState(fresh);
    setSelected([]);
    setHintPath([]);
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
    hintPath,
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
    submit,
    clearSelection,
    hint,
    restart,
    anotherPuzzle,
    pause,
    resume,
  };
}
