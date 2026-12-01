/** Why a dropped file did not become the text of the teleprompter. */
export type ImportFailure =
  /** Not a format this app reads (a picture, a spreadsheet, a folder …). */
  | 'unsupported'
  /** The old binary Word format (`.doc`). */
  | 'legacyDoc'
  /** A PDF without text – usually scanned pages. */
  | 'scanned'
  /** The file has no text at all. */
  | 'empty'
  | 'protected'
  | 'broken'
  /** The file itself is too big to read. */
  | 'tooLarge'
  /** More text than a teleprompter can hold. */
  | 'tooLong';

/** The one error the import throws; the window turns `reason` into a message (`texts.ts`). */
export class ImportError extends Error {
  constructor(
    readonly reason: ImportFailure,
    readonly fileName = '',
  ) {
    super(`import failed: ${reason}`);
    this.name = 'ImportError';
  }
}

/** A manuscript with pictures can be large; beyond this nobody means a text. */
export const MAX_FILE_BYTES = 50 * 1024 * 1024;

/**
 * The whole text lives in one signal, in the `localStorage` and in every message to the second
 * window, and it is wrapped again on every change. 200 000 characters are about three hours of
 * speaking – more is a book, not a script.
 */
export const MAX_TEXT_CHARS = 200_000;

/** Upper limit for one XML part of a `.docx`/`.odt` (guards against a zip bomb). */
export const MAX_XML_BYTES = 64 * 1024 * 1024;
