import type { AudioPlayer } from 'expo-audio';

export type SoundCue = 'selection' | 'success' | 'incorrect' | 'victory' | 'failure';
export type GameAudioPlayers = Record<SoundCue, AudioPlayer>;

const volumes: Record<SoundCue, number> = {
  selection: 0.18,
  success: 0.24,
  incorrect: 0.18,
  victory: 0.22,
  failure: 0.18,
};
let lastSelectionAt = 0;

export function playGameSound(players: GameAudioPlayers, cue: SoundCue, enabled: boolean): void {
  if (!enabled) return;
  const now = Date.now();
  if (cue === 'selection') {
    if (now - lastSelectionAt < 85) return;
    lastSelectionAt = now;
  }
  const player = players[cue];
  for (const other of Object.values(players)) {
    if (other !== player && other.playing) other.pause();
  }
  player.volume = volumes[cue];
  player.seekTo(0).then(() => player.play()).catch((failure) => {
    console.warn(`Unable to play ${cue} sound`, failure);
  });
}
