export const RTF_MAGIC = [0x7b, 0x5c, 0x72, 0x74, 0x66] as const; // {\rtf

/**
 * Groups whose content is not the text of the document: tables of fonts and colours, pictures,
 * headers and footers, footnotes, field codes, drawing properties.
 */
const SKIPPED_DESTINATIONS = new Set([
  'fonttbl',
  'colortbl',
  'stylesheet',
  'info',
  'pict',
  'object',
  'objdata',
  'header',
  'headerl',
  'headerr',
  'headerf',
  'footer',
  'footerl',
  'footerr',
  'footerf',
  'footnote',
  'annotation',
  'fldinst',
  'filetbl',
  'revtbl',
  'listtable',
  'listoverridetable',
  'themedata',
  'colorschememapping',
  'datastore',
  'latentstyles',
  'generator',
  'sp',
  'sn',
  'sv',
  'bkmkstart',
  'bkmkend',
  'template',
]);

/** Control words that stand for a character. */
const CHARACTERS: Readonly<Record<string, string>> = {
  par: '\n',
  sect: '\n',
  page: '\n',
  line: '\n',
  row: '\n',
  tab: '\t',
  cell: '\t',
  emdash: '—',
  endash: '–',
  lquote: '‘',
  rquote: '’',
  ldblquote: '“',
  rdblquote: '”',
  bullet: '•',
  emspace: ' ',
  enspace: ' ',
  qmspace: ' ',
};

/** `\ansicpgN` → label of a `TextDecoder`. */
const CODE_PAGES: Readonly<Record<number, string>> = {
  932: 'shift_jis',
  936: 'gbk',
  949: 'euc-kr',
  950: 'big5',
  10000: 'macintosh',
  65001: 'utf-8',
};

interface Group {
  readonly skip: boolean;
  /** How many fallback characters follow a `\u` (`\ucN`). */
  readonly unicodeFallback: number;
}

/**
 * Text of an RTF file: one line per paragraph. Reads the bytes themselves, because RTF mixes
 * 7-bit commands with characters of a code page (`\'fc`) and Unicode (`\u252`).
 */
export function rtfToText(bytes: Uint8Array): string {
  const out: string[] = [];
  const stack: Group[] = [];
  let group: Group = { skip: false, unicodeFallback: 1 };
  let decoder = new TextDecoder('windows-1252');
  /** Bytes of the code page that belong together (double-byte code pages). */
  let pending: number[] = [];
  /** Fallback characters still to skip after a `\u`. */
  let toSkip = 0;

  const flush = (): void => {
    if (pending.length > 0) {
      out.push(decoder.decode(new Uint8Array(pending)));
      pending = [];
    }
  };
  const emit = (text: string): void => {
    flush();
    if (!group.skip) {
      out.push(text);
    }
  };
  const emitByte = (byte: number): void => {
    if (toSkip > 0) {
      toSkip--;
    } else if (!group.skip) {
      pending.push(byte);
    }
  };

  let i = 0;
  while (i < bytes.length) {
    const byte = bytes[i++];
    if (byte === 0x7b /* { */) {
      flush();
      toSkip = 0;
      stack.push(group);
    } else if (byte === 0x7d /* } */) {
      flush();
      toSkip = 0;
      group = stack.pop() ?? group;
    } else if (byte === 0x0a || byte === 0x0d) {
      // line breaks in the file mean nothing
    } else if (byte !== 0x5c /* \ */) {
      emitByte(byte);
    } else if (i < bytes.length) {
      const next = bytes[i];
      if (isLetter(next)) {
        let word = '';
        while (i < bytes.length && isLetter(bytes[i])) {
          word += String.fromCharCode(bytes[i++]);
        }
        let digits = '';
        if (bytes[i] === 0x2d /* - */ && isDigit(bytes[i + 1])) {
          digits = '-';
          i++;
        }
        while (i < bytes.length && isDigit(bytes[i])) {
          digits += String.fromCharCode(bytes[i++]);
        }
        if (bytes[i] === 0x20) {
          i++; // the space that ends a control word belongs to it
        }
        const parameter = digits === '' ? null : Number(digits);

        if (word === 'u' && parameter !== null) {
          emit(String.fromCharCode(parameter < 0 ? parameter + 0x10000 : parameter));
          toSkip = group.unicodeFallback;
        } else if (word === 'uc' && parameter !== null) {
          group = { ...group, unicodeFallback: Math.max(0, parameter) };
        } else if (word === 'bin' && parameter !== null) {
          i += Math.max(0, parameter);
        } else if (word === 'ansicpg' && parameter !== null) {
          flush();
          decoder = decoderFor(parameter);
        } else if (word === 'mac') {
          flush();
          decoder = decoderFor(10000);
        } else if (SKIPPED_DESTINATIONS.has(word)) {
          flush();
          group = { ...group, skip: true };
        } else if (word in CHARACTERS) {
          emit(CHARACTERS[word]);
        } else {
          flush(); // any other command (formatting) only ends a run of code page bytes
        }
      } else {
        i++;
        switch (next) {
          case 0x27 /* ' */: {
            const value = Number.parseInt(String.fromCharCode(bytes[i], bytes[i + 1]), 16);
            i += 2;
            if (Number.isFinite(value)) {
              emitByte(value);
            }
            break;
          }
          case 0x2a /* * : a destination old readers may ignore – so do we */:
            flush();
            group = { ...group, skip: true };
            break;
          case 0x0a:
          case 0x0d:
            emit('\n'); // a backslash at the end of the line is a paragraph break
            break;
          case 0x7e /* ~ */:
            emit('\u00a0');
            break;
          case 0x5f /* _ */:
            emit('-');
            break;
          case 0x2d /* - : optional hyphen */:
          case 0x7c /* | */:
          case 0x3a /* : */:
            flush();
            break;
          default:
            emitByte(next); // \\ \{ \}
        }
      }
    }
  }
  flush();
  return out.join('');
}

function decoderFor(codePage: number): TextDecoder {
  const label =
    CODE_PAGES[codePage] ??
    (codePage >= 1250 && codePage <= 1258 ? `windows-${codePage}` : 'windows-1252');
  try {
    return new TextDecoder(label);
  } catch {
    return new TextDecoder('windows-1252');
  }
}

function isLetter(byte: number): boolean {
  return (byte >= 0x41 && byte <= 0x5a) || (byte >= 0x61 && byte <= 0x7a);
}

function isDigit(byte: number): boolean {
  return byte >= 0x30 && byte <= 0x39;
}
