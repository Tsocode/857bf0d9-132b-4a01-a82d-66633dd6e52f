import type { Tile } from './types';

export type HintDisplay = { path: number[]; message: string | null };
export type HintAction =
  | { type: 'show'; path: number[]; board: Tile[] }
  | { type: 'message'; message: string }
  | { type: 'clear' };

export const EMPTY_HINT: HintDisplay = { path: [], message: null };

export function updateHintDisplay(state: HintDisplay, action: HintAction): HintDisplay {
  if (action.type === 'clear') return EMPTY_HINT;
  if (action.type === 'message') return { ...state, message: action.message };
  return {
    path: action.path,
    message: `Follow the numbered tiles: ${action.path.map((index) => action.board[index].value).join(' → ')}.`,
  };
}
