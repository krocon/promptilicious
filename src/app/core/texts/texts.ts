import { ImportFailure, MAX_FILE_BYTES, MAX_TEXT_CHARS } from '../import/import.models';
import { JUMP_BACK_SECONDS } from '../prompter/prompter.models';

const MAX_FILE_MB = Math.round(MAX_FILE_BYTES / (1024 * 1024));
const MAX_TEXT = MAX_TEXT_CHARS.toLocaleString('de-DE');
const FORMATS = 'Word (.docx), PDF, Text, RTF, ODT und HTML';

/** All texts of the UI in one place (German). Templates read them through `texts`. */
export const TEXTS = {
  appName: 'Promptilicious',
  start: 'Start',
  pause: 'Pause',
  jumpBack: `${JUMP_BACK_SECONDS} s`,
  jumpBackLabel: `${JUMP_BACK_SECONDS} Sekunden zurückspringen`,
  restart: 'Anfang',
  restartLabel: 'Zum Anfang springen',
  hideEditor: 'Text ausblenden',
  showEditor: 'Text einblenden',
  editorLabel: 'Text für den Teleprompter',
  editorPlaceholder: 'Text hier einfügen – oder eine Datei ins Fenster ziehen …',
  openFile: 'Datei öffnen …',
  clearText: 'Text leeren',
  dropHere: 'Datei hier ablegen',
  dropHint: `${FORMATS} – ersetzt den bisherigen Text`,
  importReading: (name: string) => `Lese „${name}“ …`,
  importDismiss: 'Schließen',
  importFailed: {
    unsupported: (name) => `„${name}“ kann ich nicht lesen. Es gehen ${FORMATS}.`,
    legacyDoc: (name) =>
      `„${name}“ ist im alten Word-Format (.doc). Bitte in Word als .docx speichern und noch einmal ablegen.`,
    scanned: (name) =>
      `„${name}“ enthält keinen Text – vermutlich eine gescannte PDF, die nur aus Bildern besteht.`,
    empty: (name) => `„${name}“ enthält keinen Text.`,
    protected: (name) => `„${name}“ ist mit einem Kennwort geschützt und lässt sich nicht lesen.`,
    broken: (name) => `„${name}“ lässt sich nicht lesen – die Datei ist beschädigt.`,
    tooLarge: (name) => `„${name}“ ist zu groß (mehr als ${MAX_FILE_MB} MB).`,
    tooLong: (name) =>
      `„${name}“ ist zu lang für den Teleprompter (mehr als ${MAX_TEXT} Zeichen Text).`,
  } satisfies Record<ImportFailure, (name: string) => string>,
  flipVertical: 'Spiegeln ↕',
  flipVerticalHint: 'Oben und unten spiegeln – für den Bildschirm unter dem Teleprompter-Glas',
  flipHorizontal: 'Spiegeln ↔',
  flipHorizontalHint: 'Links und rechts spiegeln',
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
  emptyHint:
    'Füge oben deinen Text ein oder zieh eine Datei (Word, PDF, Text) ins Fenster – er läuft dann hier von unten nach oben durch.',
  emptyHintMirror: 'Noch kein Text. Füge ihn im Hauptfenster ein.',
  controlsLabel: 'Steuerung',
  hintGlobal:
    'Überall: ⌥⇧Leertaste Start/Pause · ⌥⇧↑/↓ Tempo · ⌥⇧← zurückspringen. Oben an der Leiste lässt sich das Fenster ziehen.',
  hintLocal:
    'Leertaste startet, ↑/↓ ändern das Tempo, ← springt zurück, das Mausrad scrollt von Hand.',
  shortcutsFailed: 'Diese Kürzel sind von einem anderen Programm belegt:',
} as const;
