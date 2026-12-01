import { describe, expect, it } from 'vitest';
import { isRunning, positionAt, reduce, remainingMs, rescalePosition } from './prompter-reducer';
import {
  FONT_SCALE_MAX,
  FONT_SCALE_MIN,
  INITIAL_STATE,
  PrompterState,
  TEMPO_MAX,
  TEMPO_MIN,
  TEMPO_STEP,
} from './prompter.models';

const TOTAL = 100;
const MINUTE = 60_000;

function state(patch: Partial<PrompterState> = {}): PrompterState {
  return { ...INITIAL_STATE, text: 'x', tempo: 30, ...patch };
}

describe('positionAt', () => {
  it('stands still while paused', () => {
    expect(positionAt(state({ position: 7, anchorAt: 0 }), 5 * MINUTE, TOTAL)).toBe(7);
  });

  it('moves with the clock while playing: tempo lines per minute', () => {
    const playing = state({ playing: true, position: 10, anchorAt: 1000 });
    expect(positionAt(playing, 1000, TOTAL)).toBe(10);
    expect(positionAt(playing, 1000 + MINUTE, TOTAL)).toBe(40);
    expect(positionAt(playing, 1000 + MINUTE / 2, TOTAL)).toBe(25);
  });

  it('never leaves the text and never runs backwards', () => {
    const playing = state({ playing: true, position: 90, anchorAt: 0 });
    expect(positionAt(playing, 10 * MINUTE, TOTAL)).toBe(TOTAL);
    expect(positionAt(playing, -MINUTE, TOTAL)).toBe(90);
    expect(positionAt(state({ position: 500 }), 0, TOTAL)).toBe(TOTAL);
  });

  it('two windows that read the same state at the same time see the same position', () => {
    const shared = state({ playing: true, position: 3.25, anchorAt: 1_796_150_000_000 });
    const now = shared.anchorAt + 12_345;
    expect(positionAt(shared, now, TOTAL)).toBe(positionAt(structuredClone(shared), now, TOTAL));
  });
});

describe('reduce', () => {
  it('toggle starts and pauses; pausing keeps the place', () => {
    const started = reduce(state(), { type: 'toggle' }, { now: 1000, totalLines: TOTAL });
    expect(started).toMatchObject({ playing: true, position: 0, anchorAt: 1000 });

    const paused = reduce(started, { type: 'toggle' }, { now: 1000 + MINUTE, totalLines: TOTAL });
    expect(paused).toMatchObject({ playing: false, position: 30, anchorAt: 1000 + MINUTE });
    expect(positionAt(paused, 10 * MINUTE, TOTAL)).toBe(30);
  });

  it('does not start without text', () => {
    expect(reduce(state(), { type: 'play' }, { now: 0, totalLines: 0 }).playing).toBe(false);
  });

  it('start at the end begins again from the top', () => {
    const atEnd = state({ playing: true, position: TOTAL, anchorAt: 0 });
    expect(isRunning(atEnd, 0, TOTAL)).toBe(false);
    const again = reduce(atEnd, { type: 'toggle' }, { now: 5000, totalLines: TOTAL });
    expect(again).toMatchObject({ playing: true, position: 0, anchorAt: 5000 });
  });

  it('a new tempo does not move the text', () => {
    const playing = state({ playing: true, position: 0, anchorAt: 0 });
    const faster = reduce(
      playing,
      { type: 'setTempo', tempo: 60 },
      { now: MINUTE, totalLines: TOTAL },
    );
    expect(faster).toMatchObject({ tempo: 60, position: 30, anchorAt: MINUTE });
    expect(positionAt(faster, MINUTE + MINUTE / 2, TOTAL)).toBe(60);
  });

  it('nudges the tempo in steps and keeps it in range', () => {
    const ctx = { now: 0, totalLines: TOTAL };
    expect(reduce(state(), { type: 'nudgeTempo', steps: 1 }, ctx).tempo).toBe(30 + TEMPO_STEP);
    expect(reduce(state(), { type: 'nudgeTempo', steps: -1 }, ctx).tempo).toBe(30 - TEMPO_STEP);
    expect(reduce(state(), { type: 'setTempo', tempo: 9999 }, ctx).tempo).toBe(TEMPO_MAX);
    expect(reduce(state(), { type: 'setTempo', tempo: -5 }, ctx).tempo).toBe(TEMPO_MIN);
    expect(reduce(state(), { type: 'setTempo', tempo: Number.NaN }, ctx).tempo).toBe(30);
  });

  it('jumps back what scrolled by in five seconds, not before the start', () => {
    const ctx = { now: 0, totalLines: TOTAL };
    // 30 lines per minute = 2.5 lines in 5 s
    expect(reduce(state({ position: 10 }), { type: 'jumpBack' }, ctx).position).toBe(7.5);
    expect(reduce(state({ position: 1 }), { type: 'jumpBack' }, ctx).position).toBe(0);
  });

  it('jumping back keeps running', () => {
    const playing = state({ playing: true, position: 10, anchorAt: 0 });
    const back = reduce(playing, { type: 'jumpBack' }, { now: 0, totalLines: TOTAL });
    expect(back).toMatchObject({ playing: true, position: 7.5 });
  });

  it('restart goes to the first line', () => {
    const ctx = { now: 0, totalLines: TOTAL };
    expect(reduce(state({ position: 42 }), { type: 'restart' }, ctx).position).toBe(0);
  });

  it('scrolls by hand within the text', () => {
    const ctx = { now: 0, totalLines: TOTAL };
    expect(reduce(state({ position: 5 }), { type: 'scrollBy', lines: 2.5 }, ctx).position).toBe(
      7.5,
    );
    expect(reduce(state({ position: 5 }), { type: 'scrollBy', lines: -50 }, ctx).position).toBe(0);
    expect(reduce(state({ position: 5 }), { type: 'scrollBy', lines: 500 }, ctx).position).toBe(
      TOTAL,
    );
  });

  it('keeps the font scale in range', () => {
    const ctx = { now: 0, totalLines: TOTAL };
    expect(reduce(state(), { type: 'setFontScale', fontScale: 1.2 }, ctx).fontScale).toBe(1.2);
    expect(reduce(state(), { type: 'setFontScale', fontScale: 10 }, ctx).fontScale).toBe(
      FONT_SCALE_MAX,
    );
    expect(reduce(state(), { type: 'setFontScale', fontScale: 0 }, ctx).fontScale).toBe(
      FONT_SCALE_MIN,
    );
  });

  it('a loaded script replaces the text, starts at the beginning and waits', () => {
    const running = state({ playing: true, position: 40, anchorAt: 0 });
    const ctx = { now: MINUTE, totalLines: TOTAL };
    const next = reduce(running, { type: 'loadText', text: 'Neues Manuskript' }, ctx);
    expect(next).toMatchObject({ text: 'Neues Manuskript', position: 0, playing: false });
    expect(next.tempo).toBe(running.tempo);
    expect(next.fontScale).toBe(running.fontScale);
  });

  it('never changes the state it was given', () => {
    const before = Object.freeze(state({ playing: true }));
    reduce(before, { type: 'setText', text: 'new' }, { now: 10, totalLines: TOTAL });
    expect(before.text).toBe('x');
  });
});

describe('remainingMs', () => {
  it('is the rest of the text at the current tempo', () => {
    expect(remainingMs(state({ position: 70 }), 0, TOTAL)).toBe(MINUTE);
    expect(remainingMs(state({ position: TOTAL }), 0, TOTAL)).toBe(0);
  });
});

describe('rescalePosition', () => {
  it('keeps the same share of the text above the reading line', () => {
    expect(rescalePosition(state({ position: 25 }), 100, 200).position).toBe(50);
    expect(rescalePosition(state({ position: 25 }), 100, 40).position).toBe(10);
  });

  it('leaves an unchanged layout alone and never points behind the end', () => {
    const same = state({ position: 25 });
    expect(rescalePosition(same, 100, 100)).toBe(same);
    expect(rescalePosition(state({ position: 25 }), 0, 10).position).toBe(10);
    expect(rescalePosition(state({ position: 0 }), 0, 10).position).toBe(0);
  });
});
