export type Difficulty = 'easy' | 'medium' | 'hard';
export type Mode = 'daily' | 'practice';

export type Point = { row: number; col: number };
export type Tile = { id: string; value: number };

export type GameStatus = 'playing' | 'paused' | 'victory' | 'failure';

export type Objective = {
  target: number;
  completed: boolean;
};

export type PuzzleGameState = {
  mode: Mode;
  difficulty: Difficulty;
  seed: number;
  puzzleDate: string;
  board: Tile[];
  objectives: Objective[];
  objectiveIndex: number;
  score: number;
  movesRemaining: number;
  hintsRemaining: number;
  status: GameStatus;
  completionStatus: 'unfinished' | 'completed' | 'failed';
  attemptId: string;
  successfulSubmissions: number;
  incorrectSubmissions: number;
  hintsUsed: number;
  rewardedHintsGranted?: number;
  finishedAt?: number;
};
