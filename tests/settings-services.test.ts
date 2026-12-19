import test from 'node:test';
import assert from 'node:assert/strict';

import { playGameSound, type GameAudioPlayers, type SoundCue } from '../src/services/audio';

test('game sounds stay silent when disabled and play only the requested local cue when enabled', async () => {
  const calls: string[] = [];
  const makePlayer = (cue: SoundCue) => ({
    playing: false,
    volume: 1,
    pause() { calls.push(`${cue}:pause`); },
    play() { calls.push(`${cue}:play`); },
    async seekTo() { calls.push(`${cue}:seek`); },
  });
  const players = {
    selection: makePlayer('selection'),
    success: makePlayer('success'),
    incorrect: makePlayer('incorrect'),
    victory: makePlayer('victory'),
    failure: makePlayer('failure'),
  } as unknown as GameAudioPlayers;

  playGameSound(players, 'success', false);
  assert.deepEqual(calls, []);
  playGameSound(players, 'success', true);
  await Promise.resolve();
  assert.deepEqual(calls, ['success:seek', 'success:play']);
  assert.equal(players.success.volume, 0.24);
});
