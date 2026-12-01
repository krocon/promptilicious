/**
 * Shared state of the teleprompter. The main window owns it; the second window gets a copy
 * with every change (`SyncMessage`). Rust sends commands of the same shape for the global
 * shortcuts – keep `src-tauri/src/shortcuts.rs` in sync.
 *
 * The position is counted in **lines**, not pixels: every window breaks the text at the same
 * places (`wrapText`), so a line number means the same text everywhere, whatever the window size.
 * While `playing`, the position at time `t` is `position + tempo * (t - anchorAt) / 60000`
 * (`positionAt`) – the windows share the system clock and therefore need no message per frame.
 */
export interface PrompterState {
  readonly text: string;
  /** Scroll speed in lines per minute. */
  readonly tempo: number;
  /** Fine adjustment of the automatic font size; 1 = about six words per line. */
  readonly fontScale: number;
  readonly playing: boolean;
  /** Lines that have passed the reading line at `anchorAt`. */
  readonly position: number;
  /** Epoch milliseconds (`Date.now()`) at which `position` was true. */
  readonly anchorAt: number;
}

export type PrompterCommand =
  | { readonly type: 'toggle' }
  | { readonly type: 'play' }
  | { readonly type: 'pause' }
  | { readonly type: 'restart' }
  | { readonly type: 'jumpBack' }
  | { readonly type: 'scrollBy'; readonly lines: number }
  | { readonly type: 'setTempo'; readonly tempo: number }
  | { readonly type: 'nudgeTempo'; readonly steps: number }
  | { readonly type: 'setFontScale'; readonly fontScale: number }
  | { readonly type: 'setText'; readonly text: string }
  /** A new script (a dropped file): replaces the text, back to the start, paused. */
  | { readonly type: 'loadText'; readonly text: string };

/** What travels between the windows (and from Rust: `command` and `bye`). */
export type SyncMessage =
  | { readonly type: 'hello' }
  | { readonly type: 'bye' }
  | { readonly type: 'command'; readonly command: PrompterCommand }
  | { readonly type: 'state'; readonly state: PrompterState };

export const TEMPO_MIN = 4;
export const TEMPO_MAX = 80;
export const TEMPO_DEFAULT = 24;
/** One step of the shortcuts and the −/+ buttons. */
export const TEMPO_STEP = 2;

export const FONT_SCALE_MIN = 0.7;
export const FONT_SCALE_MAX = 1.5;
export const FONT_SCALE_STEP = 0.05;

/** "Jump back" rewinds what scrolled by in this many seconds. */
export const JUMP_BACK_SECONDS = 5;

/**
 * Width of a line in em at font scale 1. With the bold system font this is about 32 characters,
 * i.e. five to seven German words.
 */
export const BASE_LINE_EMS = 18;

export const INITIAL_STATE: PrompterState = {
  text: '',
  tempo: TEMPO_DEFAULT,
  fontScale: 1,
  playing: false,
  position: 0,
  anchorAt: 0,
};
