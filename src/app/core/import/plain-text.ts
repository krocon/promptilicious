/**
 * Bytes of a text file → string, or `null` if this is not text.
 *
 * A byte order mark decides; without one it is UTF-8 if the bytes are valid UTF-8, otherwise
 * Windows-1252 (old German text files with umlauts).
 */
export function decodeText(bytes: Uint8Array): string | null {
  let text: string;
  if (startsWith(bytes, [0xef, 0xbb, 0xbf])) {
    text = new TextDecoder('utf-8').decode(bytes.subarray(3));
  } else if (startsWith(bytes, [0xff, 0xfe])) {
    text = new TextDecoder('utf-16le').decode(bytes.subarray(2));
  } else if (startsWith(bytes, [0xfe, 0xff])) {
    text = new TextDecoder('utf-16be').decode(bytes.subarray(2));
  } else {
    try {
      text = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
    } catch {
      text = new TextDecoder('windows-1252').decode(bytes);
    }
  }
  return looksBinary(text) ? null : text;
}

export function startsWith(bytes: Uint8Array, magic: readonly number[]): boolean {
  return bytes.length >= magic.length && magic.every((byte, index) => bytes[index] === byte);
}

/** Text has no NUL and next to no control characters. */
function looksBinary(text: string): boolean {
  let controls = 0;
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    if (code === 0) {
      return true;
    }
    if (code < 0x20 && !isLayoutControl(code)) {
      controls++;
    }
  }
  return controls > text.length / 100;
}

/** Tab, line feed, vertical tab, form feed, carriage return. */
function isLayoutControl(code: number): boolean {
  return code >= 0x09 && code <= 0x0d;
}

/**
 * The same clean-up for every format: one kind of line break, no invisible characters, no
 * spaces at the end of a line, at most one empty line in a row, nothing around the text.
 */
export function tidyText(text: string): string {
  let clean = '';
  for (const char of text.replace(/\r\n?|[\f\v\u2028\u2029]/g, '\n')) {
    const code = char.charCodeAt(0);
    // control characters, soft hyphen, zero-width space, byte order mark
    const invisible =
      (code < 0x20 && char !== '\n' && char !== '\t') ||
      code === 0x7f ||
      code === 0xad ||
      code === 0x200b ||
      code === 0xfeff;
    if (!invisible) {
      clean += char;
    }
  }
  return clean
    .replace(/[^\S\n]+$/gm, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}
