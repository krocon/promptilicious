import { JUMP_BACK_SECONDS } from '../prompter/prompter.models';

/** All texts of the UI in one place (German). Templates read them through `texts`. */
export const TEXTS = {
  appName: 'Promptilicious',
  start: 'Start',
  pause: 'Pause',
  jumpBack: `${JUMP_BACK_SECONDS} s`,
  jumpBackLabel: `${JUMP_BACK_SECONDS} Sekunden zurückspringen`,
  restart: 'Anfang',
  restartLabel: 'Zum Anfang springen',
  editor: 'Text',
  editorLabel: 'Text für den Teleprompter',
  editorPlaceholder: 'Text hier einfügen …',
  mirror: 'Spiegeln',
  translucent: 'Durchsicht',
  secondWindow: '2. Fenster',
  fullscreen: 'Vollbild',
  slower: 'Langsamer',
  faster: 'Schneller',
  tempo: 'Tempo',
  fontSize: 'Schrift',
  peerConnected: '2. Fenster gekoppelt',
  connected: 'gekoppelt',
  disconnected: 'nicht gekoppelt',
  remaining: 'noch',
  wordsPerLine: 'Wörter/Zeile',
  wordsPerMinute: 'Wörter/min',
  prompterLabel: 'Laufender Text',
  emptyHint: 'Füge oben deinen Text ein – er läuft dann hier von unten nach oben durch.',
  emptyHintMirror: 'Noch kein Text. Füge ihn im Hauptfenster ein.',
  controlsLabel: 'Steuerung',
  hintGlobal:
    'Überall: ⌥⇧Leertaste Start/Pause · ⌥⇧↑/↓ Tempo · ⌥⇧← zurückspringen. Oben an der Leiste lässt sich das Fenster ziehen.',
  hintLocal:
    'Leertaste startet, ↑/↓ ändern das Tempo, ← springt zurück, das Mausrad scrollt von Hand.',
  shortcutsFailed: 'Diese Kürzel sind von einem anderen Programm belegt:',
} as const;
