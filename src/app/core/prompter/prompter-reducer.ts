import {
  FONT_SCALE_MAX,
  FONT_SCALE_MIN,
  JUMP_BACK_SECONDS,
  PrompterCommand,
  PrompterState,
  TEMPO_MAX,
  TEMPO_MIN,
  TEMPO_STEP,
} from './prompter.models';

/** What the reducer needs from outside: the time and the length of the wrapped text. */
export interface PrompterContext {
  readonly now: number;
  readonly totalLines: number;
}

const MS_PER_MINUTE = 60_000;

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/** The position (in lines) at `now`, never before the start or behind the end. */
export function positionAt(state: PrompterState, now: number, totalLines: number): number {
  const elapsed = state.playing ? Math.max(0, now - state.anchorAt) : 0;
  return clamp(state.position + (elapsed * state.tempo) / MS_PER_MINUTE, 0, totalLines);
}

/** Scrolling right now: `playing` and not yet at the end. */
export function isRunning(state: PrompterState, now: number, totalLines: number): boolean {
  return state.playing && positionAt(state, now, totalLines) < totalLines;
}

/** Milliseconds until the end at the current tempo. */
export function remainingMs(state: PrompterState, now: number, totalLines: number): number {
  const lines = totalLines - positionAt(state, now, totalLines);
  return (lines / state.tempo) * MS_PER_MINUTE;
}

/**
 * Pure state transition. Every result is anchored at `ctx.now`, so a change of tempo or a
 * pause never moves the text.
 */
export function reduce(
  state: PrompterState,
  command: PrompterCommand,
  ctx: PrompterContext,
): PrompterState {
  const { now, totalLines } = ctx;
  const position = positionAt(state, now, totalLines);
  const atEnd = position >= totalLines;
  const base: PrompterState = {
    ...state,
    position,
    anchorAt: now,
    // `playing` behind the end means "finished"
    playing: state.playing && !atEnd,
  };

  switch (command.type) {
    case 'toggle':
      return base.playing ? { ...base, playing: false } : play(base, totalLines);
    case 'play':
      return play(base, totalLines);
    case 'pause':
      return { ...base, playing: false };
    case 'restart':
      return { ...base, position: 0 };
    case 'jumpBack':
      return {
        ...base,
        position: Math.max(0, position - (base.tempo * JUMP_BACK_SECONDS) / 60),
      };
    case 'scrollBy':
      return { ...base, position: clamp(position + finite(command.lines, 0), 0, totalLines) };
    case 'setTempo':
      return { ...base, tempo: tempo(command.tempo, base.tempo) };
    case 'nudgeTempo':
      return {
        ...base,
        tempo: tempo(base.tempo + finite(command.steps, 0) * TEMPO_STEP, base.tempo),
      };
    case 'setFontScale':
      return {
        ...base,
        fontScale: clamp(finite(command.fontScale, base.fontScale), FONT_SCALE_MIN, FONT_SCALE_MAX),
      };
    case 'setText':
      return { ...base, text: String(command.text) };
    case 'loadText':
      return { ...base, text: String(command.text), position: 0, playing: false };
  }
}

/**
 * Keeps the place in the text when the number of lines changes (new font scale, edited text):
 * the same share of the text stays above the reading line.
 */
export function rescalePosition(
  state: PrompterState,
  oldTotal: number,
  newTotal: number,
): PrompterState {
  if (oldTotal === newTotal || oldTotal <= 0) {
    return state.position > newTotal ? { ...state, position: newTotal } : state;
  }
  return { ...state, position: clamp((state.position / oldTotal) * newTotal, 0, newTotal) };
}

function play(state: PrompterState, totalLines: number): PrompterState {
  if (totalLines <= 0) {
    return { ...state, playing: false };
  }
  // Start at the end begins again from the top
  return { ...state, playing: true, position: state.position >= totalLines ? 0 : state.position };
}

function tempo(value: number, fallback: number): number {
  return clamp(Math.round(finite(value, fallback)), TEMPO_MIN, TEMPO_MAX);
}

function finite(value: number, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}
