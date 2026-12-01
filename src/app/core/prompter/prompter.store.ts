import { computed, DestroyRef, effect, inject, Injectable, signal, untracked } from '@angular/core';
import { SettingsStorage } from '../settings/settings-storage';
import { WINDOW_ROLE } from '../window/window-role';
import { countWords, wrapText } from './line-wrap';
import { isRunning, positionAt, reduce, remainingMs, rescalePosition } from './prompter-reducer';
import {
  BASE_LINE_EMS,
  INITIAL_STATE,
  PrompterCommand,
  PrompterState,
  SyncMessage,
} from './prompter.models';
import { SyncChannel } from './sync-channel';
import { parseSyncMessage } from './sync-guards';
import { TextMeasurer } from './text-measurer';

const STORAGE_KEY = 'script';
/** The read-outs (time left, running) follow the clock in these steps. */
const TICK_MS = 250;
/** The second window asks for the state until the main window has answered. */
const HELLO_MS = 500;

/** What the main window remembers between starts. */
type StoredScript = Pick<PrompterState, 'text' | 'tempo' | 'fontScale'>;

/**
 * The teleprompter of this window. In the main window it owns the state: commands are reduced
 * here and every result goes to the second window. In the second window it only shows the copy
 * and passes commands on – so both windows always show what the main window decided.
 */
@Injectable({ providedIn: 'root' })
export class PrompterStore {
  private readonly channel = inject(SyncChannel);
  private readonly measurer = inject(TextMeasurer);
  private readonly storage = inject(SettingsStorage);
  readonly role = inject(WINDOW_ROLE);

  private readonly _state = signal<PrompterState>(this.restore());
  private readonly _now = signal(Date.now());
  private readonly _peerConnected = signal(false);

  readonly state = this._state.asReadonly();
  /** Main window: a second window is open. Second window: the main window has answered. */
  readonly peerConnected = this._peerConnected.asReadonly();

  readonly text = computed(() => this._state().text);
  readonly tempo = computed(() => this._state().tempo);
  readonly fontScale = computed(() => this._state().fontScale);
  /** Width of a line in em – the view derives the font size from it. */
  readonly lineEms = computed(() => BASE_LINE_EMS / this.fontScale());
  /** The text as every window shows it, line by line. */
  readonly lines = computed(() =>
    wrapText(this.text(), this.lineEms(), (piece) => this.measurer.width(piece)),
  );
  readonly totalLines = computed(() => this.lines().length);

  readonly running = computed(() => isRunning(this._state(), this._now(), this.totalLines()));
  readonly remainingMs = computed(() => remainingMs(this._state(), this._now(), this.totalLines()));
  private readonly words = computed(() => countWords(this.text()));
  readonly wordsPerLine = computed(() => {
    const filled = this.lines().filter((line) => line !== '').length;
    return filled === 0 ? 0 : this.words() / filled;
  });
  readonly wordsPerMinute = computed(() => {
    const total = this.totalLines();
    return total === 0 ? 0 : (this.words() / total) * this.tempo();
  });

  constructor() {
    const destroyRef = inject(DestroyRef);
    destroyRef.onDestroy(this.channel.listen((message) => this.receive(message)));

    // the clock of the read-outs runs only while the text does
    effect((onCleanup) => {
      if (!this._state().playing) {
        return;
      }
      const timer = setInterval(() => this.tick(), TICK_MS);
      onCleanup(() => clearInterval(timer));
    });

    if (this.role === 'main') {
      effect(() => {
        const stored: StoredScript = {
          text: this.text(),
          tempo: this.tempo(),
          fontScale: this.fontScale(),
        };
        this.storage.write(STORAGE_KEY, stored);
      });
      // a second window that is already open (reload of the main window) gets the state again
      this.broadcast();
    } else {
      // its own listener may not be ready for the first answer: ask until one arrives
      effect((onCleanup) => {
        if (this._peerConnected()) {
          return;
        }
        this.channel.send({ type: 'hello' });
        const timer = setInterval(() => this.channel.send({ type: 'hello' }), HELLO_MS);
        onCleanup(() => clearInterval(timer));
      });
      const bye = () => this.channel.send({ type: 'bye' });
      window.addEventListener('pagehide', bye);
      destroyRef.onDestroy(() => window.removeEventListener('pagehide', bye));
    }
  }

  /** The one way to change anything – from buttons, keys, the wheel, in either window. */
  dispatch(command: PrompterCommand): void {
    if (this.role === 'main') {
      this.apply(command);
    } else {
      this.channel.send({ type: 'command', command });
    }
  }

  private receive(raw: unknown): void {
    const message: SyncMessage | null = parseSyncMessage(raw);
    if (!message) {
      return;
    }
    if (this.role === 'main') {
      switch (message.type) {
        case 'hello':
          this._peerConnected.set(true);
          this.broadcast();
          break;
        case 'bye':
          this._peerConnected.set(false);
          break;
        case 'command':
          this.apply(message.command);
          break;
      }
    } else if (message.type === 'state') {
      this._state.set(message.state);
      this._now.set(Date.now());
      this._peerConnected.set(true);
    }
  }

  private apply(command: PrompterCommand): void {
    const now = Date.now();
    const oldTotal = untracked(this.totalLines);
    let next = reduce(untracked(this._state), command, { now, totalLines: oldTotal });
    this._state.set(next);
    if (command.type === 'setText' || command.type === 'setFontScale') {
      // the text wraps differently now: stay at the same place in it
      next = rescalePosition(next, oldTotal, untracked(this.totalLines));
      this._state.set(next);
    }
    this._now.set(now);
    this.broadcast();
  }

  private tick(): void {
    const now = Date.now();
    this._now.set(now);
    const state = untracked(this._state);
    const total = untracked(this.totalLines);
    if (this.role === 'main' && state.playing && positionAt(state, now, total) >= total) {
      this.apply({ type: 'pause' }); // reached the end
    }
  }

  private broadcast(): void {
    this.channel.send({ type: 'state', state: untracked(this._state) });
  }

  private restore(): PrompterState {
    if (this.role !== 'main') {
      return INITIAL_STATE;
    }
    const stored = this.storage.read<Partial<StoredScript>>(STORAGE_KEY);
    let state = INITIAL_STATE;
    if (stored) {
      // through the reducer, so a broken or outdated value is clamped like any other input
      const ctx = { now: 0, totalLines: 0 };
      if (typeof stored.text === 'string') {
        state = reduce(state, { type: 'setText', text: stored.text }, ctx);
      }
      if (typeof stored.tempo === 'number') {
        state = reduce(state, { type: 'setTempo', tempo: stored.tempo }, ctx);
      }
      if (typeof stored.fontScale === 'number') {
        state = reduce(state, { type: 'setFontScale', fontScale: stored.fontScale }, ctx);
      }
    }
    return state;
  }
}
