import { describe, expect, it } from 'vitest';
import { INITIAL_STATE } from './prompter.models';
import { parseSyncMessage } from './sync-guards';

describe('parseSyncMessage', () => {
  it('accepts every message of the protocol', () => {
    for (const message of [
      { type: 'hello' },
      { type: 'bye' },
      { type: 'command', command: { type: 'toggle' } },
      { type: 'command', command: { type: 'jumpBack' } },
      { type: 'command', command: { type: 'nudgeTempo', steps: -1 } },
      { type: 'command', command: { type: 'setTempo', tempo: 40 } },
      { type: 'command', command: { type: 'scrollBy', lines: 1.5 } },
      { type: 'command', command: { type: 'setFontScale', fontScale: 1.1 } },
      { type: 'command', command: { type: 'setText', text: 'Hallo' } },
      { type: 'command', command: { type: 'loadText', text: 'Hallo' } },
      { type: 'state', state: { ...INITIAL_STATE, text: 'Hallo' } },
    ]) {
      expect(parseSyncMessage(message)).toEqual(message);
    }
  });

  it('drops what does not belong to the protocol', () => {
    for (const broken of [
      null,
      undefined,
      'toggle',
      42,
      {},
      { type: 'unknown' },
      { type: 'command' },
      { type: 'command', command: { type: 'explode' } },
      { type: 'command', command: { type: 'setTempo', tempo: '40' } },
      { type: 'command', command: { type: 'nudgeTempo', steps: Number.NaN } },
      { type: 'command', command: { type: 'setText', text: 5 } },
      { type: 'command', command: { type: 'loadText' } },
      { type: 'state' },
      { type: 'state', state: { ...INITIAL_STATE, tempo: 0 } },
      { type: 'state', state: { ...INITIAL_STATE, position: Number.POSITIVE_INFINITY } },
      { type: 'state', state: { ...INITIAL_STATE, text: undefined } },
    ]) {
      expect(parseSyncMessage(broken)).toBeNull();
    }
  });

  it('copies only the known fields', () => {
    const parsed = parseSyncMessage({
      type: 'command',
      command: { type: 'toggle', extra: 'x' },
      more: 1,
    });
    expect(parsed).toEqual({ type: 'command', command: { type: 'toggle' } });
  });
});
