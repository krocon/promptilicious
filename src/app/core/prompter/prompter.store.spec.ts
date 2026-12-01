import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FakeSyncChannel } from '../../../testing/fake-sync-channel';
import { createWindowFakes, createWindowStore } from '../../../testing/prompter-harness';
import { positionAt } from './prompter-reducer';
import { TEMPO_DEFAULT, TEMPO_MAX, TEMPO_STEP } from './prompter.models';

/** 40 words of four letters: with half an em per character and 18 em that is 7 words a line. */
const TEXT = Array.from({ length: 40 }, () => 'Wort').join(' ');
const MINUTE = 60_000;

describe('PrompterStore', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-01T12:00:00Z'));
  });

  afterEach(() => vi.useRealTimers());

  describe('main window', () => {
    it('wraps the text into lines and tells what that means for the reader', () => {
      const { store } = createWindowStore('main', createWindowFakes());
      store.dispatch({ type: 'setText', text: TEXT });

      expect(store.lines()).toHaveLength(6);
      expect(store.lines()[0]).toBe('Wort Wort Wort Wort Wort Wort Wort');
      expect(store.lines()[5]).toBe('Wort Wort Wort Wort Wort');
      expect(Math.round(store.wordsPerLine())).toBe(7);
      // 40 words in 6 lines at 24 lines per minute
      expect(store.wordsPerMinute()).toBeCloseTo((40 / 6) * TEMPO_DEFAULT);
      expect(store.remainingMs()).toBe((6 / TEMPO_DEFAULT) * MINUTE);
    });

    it('runs with the clock and stops at the end by itself', () => {
      const fakes = createWindowFakes();
      const { store } = createWindowStore('main', fakes);
      store.dispatch({ type: 'setText', text: TEXT });
      store.dispatch({ type: 'toggle' });
      TestBed.tick();
      expect(store.running()).toBe(true);

      vi.advanceTimersByTime(5_000);
      expect(positionAt(store.state(), Date.now(), store.totalLines())).toBeCloseTo(2);
      expect(store.running()).toBe(true);

      vi.advanceTimersByTime(11_000); // 6 lines take 15 s
      expect(store.running()).toBe(false);
      expect(store.state()).toMatchObject({ playing: false, position: 6 });
      expect(fakes.channel.lastState()).toMatchObject({ playing: false, position: 6 });
      expect(store.remainingMs()).toBe(0);
    });

    it('keeps the place in the text when the font size changes the lines', () => {
      const { store } = createWindowStore('main', createWindowFakes());
      store.dispatch({ type: 'setText', text: TEXT });
      store.dispatch({ type: 'scrollBy', lines: 3 }); // half of 6 lines

      store.dispatch({ type: 'setFontScale', fontScale: 1.5 }); // 12 em: 5 words a line
      expect(store.totalLines()).toBe(8);
      expect(store.state().position).toBe(4);
    });

    it('remembers text, tempo and font scale for the next start', () => {
      const fakes = createWindowFakes();
      const first = createWindowStore('main', fakes);
      first.store.dispatch({ type: 'setText', text: 'Guten Morgen' });
      first.store.dispatch({ type: 'setTempo', tempo: 40 });
      first.store.dispatch({ type: 'setFontScale', fontScale: 1.2 });
      first.store.dispatch({ type: 'toggle' });
      TestBed.tick();
      first.injector.destroy();

      const { store } = createWindowStore('main', fakes);
      expect(store.text()).toBe('Guten Morgen');
      expect(store.tempo()).toBe(40);
      expect(store.fontScale()).toBe(1.2);
      // a new start never runs off on its own
      expect(store.state()).toMatchObject({ playing: false, position: 0 });
    });

    it('clamps a broken value from the storage', () => {
      const fakes = createWindowFakes();
      fakes.storage.write('script', { text: 12, tempo: 100_000, fontScale: 'big' });
      const { store } = createWindowStore('main', fakes);
      expect(store.text()).toBe('');
      expect(store.tempo()).toBe(TEMPO_MAX);
      expect(store.fontScale()).toBe(1);
    });

    it('takes the commands Rust sends for the global shortcuts', () => {
      const fakes = createWindowFakes();
      const { store } = createWindowStore('main', fakes);
      store.dispatch({ type: 'setText', text: TEXT });

      fakes.channel.deliver({ type: 'command', command: { type: 'toggle' } });
      expect(store.state().playing).toBe(true);
      fakes.channel.deliver({ type: 'command', command: { type: 'nudgeTempo', steps: 1 } });
      expect(store.tempo()).toBe(TEMPO_DEFAULT + TEMPO_STEP);
      fakes.channel.deliver({ type: 'command', command: { type: 'nudgeTempo', steps: -1 } });
      fakes.channel.deliver({ type: 'command', command: { type: 'toggle' } });
      expect(store.state().playing).toBe(false);
      expect(store.tempo()).toBe(TEMPO_DEFAULT);
    });

    it('ignores messages that are not part of the protocol, and its own echo', () => {
      const fakes = createWindowFakes();
      const { store } = createWindowStore('main', fakes);
      store.dispatch({ type: 'setText', text: TEXT });
      const before = store.state();

      fakes.channel.deliver({ type: 'command', command: { type: 'format-disk' } });
      fakes.channel.deliver('toggle');
      fakes.channel.deliver(null);
      // a broadcast reaches the sender too: the main window never takes a state from outside
      fakes.channel.deliver({ type: 'state', state: { ...before, text: 'other', playing: true } });
      expect(store.state()).toBe(before);
    });
  });

  describe('two windows', () => {
    function openBoth() {
      const mainFakes = createWindowFakes();
      const mirrorFakes = createWindowFakes();
      FakeSyncChannel.link(mainFakes.channel, mirrorFakes.channel);
      const main = createWindowStore('main', mainFakes);
      main.store.dispatch({ type: 'setText', text: TEXT });
      const mirror = createWindowStore('mirror', mirrorFakes);
      TestBed.tick(); // the second window says hello
      return { main, mirror, mainFakes, mirrorFakes };
    }

    it('the second window gets text and position as soon as it opens', () => {
      const { main, mirror } = openBoth();
      expect(main.store.peerConnected()).toBe(true);
      expect(mirror.store.peerConnected()).toBe(true);
      expect(mirror.store.state()).toEqual(main.store.state());
      expect(mirror.store.lines()).toEqual(main.store.lines());
    });

    it('both show the same position at every moment while the text runs', () => {
      const { main, mirror } = openBoth();
      main.store.dispatch({ type: 'toggle' });
      TestBed.tick();

      for (const step of [1, 333, 4_000, 2_500]) {
        vi.advanceTimersByTime(step);
        const now = Date.now();
        expect(positionAt(mirror.store.state(), now, mirror.store.totalLines())).toBe(
          positionAt(main.store.state(), now, main.store.totalLines()),
        );
      }
      expect(mirror.store.running()).toBe(true);
    });

    it('the second window steers along: pause, tempo, jump back – the main window follows', () => {
      const { main, mirror } = openBoth();
      main.store.dispatch({ type: 'toggle' });
      TestBed.tick();
      vi.advanceTimersByTime(10_000); // 4 lines at tempo 24

      mirror.store.dispatch({ type: 'pause' });
      expect(main.store.state()).toMatchObject({ playing: false, position: 4 });

      mirror.store.dispatch({ type: 'nudgeTempo', steps: 3 });
      expect(main.store.tempo()).toBe(TEMPO_DEFAULT + 3 * TEMPO_STEP);

      mirror.store.dispatch({ type: 'jumpBack' }); // 30 lines per minute: 2.5 lines in 5 s
      expect(main.store.state().position).toBe(1.5);

      mirror.store.dispatch({ type: 'scrollBy', lines: 1 });
      expect(main.store.state().position).toBe(2.5);

      // and everything came back to the second window
      expect(mirror.store.state()).toEqual(main.store.state());
    });

    it('the second window changes nothing by itself: without the main window nothing moves', () => {
      const fakes = createWindowFakes();
      const { store } = createWindowStore('mirror', fakes);
      TestBed.tick();
      store.dispatch({ type: 'toggle' });
      expect(store.state().playing).toBe(false);
      expect(fakes.channel.sent).toContainEqual({ type: 'command', command: { type: 'toggle' } });
    });

    it('asks for the state again and again until the main window answers', () => {
      const fakes = createWindowFakes();
      const { store } = createWindowStore('mirror', fakes);
      TestBed.tick();
      vi.advanceTimersByTime(1_600);
      const hellos = () => fakes.channel.sent.filter((message) => message.type === 'hello').length;
      expect(hellos()).toBe(4);
      expect(store.peerConnected()).toBe(false);

      fakes.channel.deliver({ type: 'state', state: { ...store.state(), text: 'da' } });
      TestBed.tick();
      vi.advanceTimersByTime(5_000);
      expect(store.peerConnected()).toBe(true);
      expect(store.text()).toBe('da');
      expect(hellos()).toBe(4);
    });

    it('new text typed in the main window appears in the second window', () => {
      const { main, mirror } = openBoth();
      main.store.dispatch({ type: 'setText', text: 'Neuer Text' });
      expect(mirror.store.lines()).toEqual(['Neuer Text']);
    });

    it('a loaded script starts at the beginning and paused – in both windows at once', () => {
      const { main, mirror, mainFakes } = openBoth();
      main.store.dispatch({ type: 'play' });
      vi.advanceTimersByTime(MINUTE / 12);
      expect(positionAt(mirror.store.state(), Date.now(), mirror.store.totalLines())).toBe(2);
      const sentBefore = mainFakes.channel.sent.length;

      main.store.dispatch({ type: 'loadText', text: 'Ein neues Manuskript' });
      expect(mainFakes.channel.sent.length).toBe(sentBefore + 1); // one change, one message
      for (const { store } of [main, mirror]) {
        expect(store.lines()).toEqual(['Ein neues Manuskript']);
        expect(store.state()).toMatchObject({ position: 0, playing: false });
        expect(store.running()).toBe(false);
      }
    });

    it('the main window notices when the second window is closed', () => {
      const { main, mainFakes } = openBoth();
      mainFakes.channel.deliver({ type: 'bye' }); // what Rust sends when the window is gone
      expect(main.store.peerConnected()).toBe(false);
    });
  });
});
