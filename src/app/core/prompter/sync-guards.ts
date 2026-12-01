import { PrompterCommand, PrompterState, SyncMessage } from './prompter.models';

/**
 * Messages come from another window or from Rust: check the shape before the store uses them.
 * Ranges (tempo, font scale, position) are clamped by the reducer and `positionAt`.
 */
export function parseSyncMessage(value: unknown): SyncMessage | null {
  if (!isRecord(value)) {
    return null;
  }
  switch (value['type']) {
    case 'hello':
      return { type: 'hello' };
    case 'bye':
      return { type: 'bye' };
    case 'command': {
      const command = parseCommand(value['command']);
      return command ? { type: 'command', command } : null;
    }
    case 'state': {
      const state = parseState(value['state']);
      return state ? { type: 'state', state } : null;
    }
    default:
      return null;
  }
}

function parseCommand(value: unknown): PrompterCommand | null {
  if (!isRecord(value)) {
    return null;
  }
  const type = value['type'];
  switch (type) {
    case 'toggle':
    case 'play':
    case 'pause':
    case 'restart':
    case 'jumpBack':
      return { type };
    case 'scrollBy':
      return isNumber(value['lines']) ? { type, lines: value['lines'] } : null;
    case 'setTempo':
      return isNumber(value['tempo']) ? { type, tempo: value['tempo'] } : null;
    case 'nudgeTempo':
      return isNumber(value['steps']) ? { type, steps: value['steps'] } : null;
    case 'setFontScale':
      return isNumber(value['fontScale']) ? { type, fontScale: value['fontScale'] } : null;
    case 'setText':
    case 'loadText':
      return typeof value['text'] === 'string' ? { type, text: value['text'] } : null;
    default:
      return null;
  }
}

function parseState(value: unknown): PrompterState | null {
  if (
    !isRecord(value) ||
    typeof value['text'] !== 'string' ||
    typeof value['playing'] !== 'boolean' ||
    !isNumber(value['tempo']) ||
    value['tempo'] <= 0 ||
    !isNumber(value['fontScale']) ||
    value['fontScale'] <= 0 ||
    !isNumber(value['position']) ||
    !isNumber(value['anchorAt'])
  ) {
    return null;
  }
  return {
    text: value['text'],
    tempo: value['tempo'],
    fontScale: value['fontScale'],
    playing: value['playing'],
    position: value['position'],
    anchorAt: value['anchorAt'],
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}
