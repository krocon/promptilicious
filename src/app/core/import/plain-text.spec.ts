import { describe, expect, it } from 'vitest';
import { decodeText, tidyText } from './plain-text';

const bytes = (...values: number[]) => new Uint8Array(values);

describe('decodeText', () => {
  it('reads UTF-8, with or without a byte order mark', () => {
    const utf8 = new TextEncoder().encode('Grüße – „Hallo“');
    expect(decodeText(utf8)).toBe('Grüße – „Hallo“');
    expect(decodeText(new Uint8Array([0xef, 0xbb, 0xbf, ...utf8]))).toBe('Grüße – „Hallo“');
  });

  it('reads UTF-16 by its byte order mark', () => {
    expect(decodeText(bytes(0xff, 0xfe, 0xdc, 0x00, 0x62, 0x00))).toBe('Üb');
    expect(decodeText(bytes(0xfe, 0xff, 0x00, 0xdc, 0x00, 0x62))).toBe('Üb');
  });

  it('falls back to Windows-1252 for an old text file with umlauts', () => {
    // "Grüße" – 0xFC and 0xDF are not valid UTF-8
    expect(decodeText(bytes(0x47, 0x72, 0xfc, 0xdf, 0x65))).toBe('Grüße');
  });

  it('keeps tabs and line breaks', () => {
    expect(decodeText(new TextEncoder().encode('a\tb\r\nc'))).toBe('a\tb\r\nc');
  });

  it('says no to binary data', () => {
    const png = bytes(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0x0d);
    expect(decodeText(png)).toBeNull();
    expect(decodeText(bytes(0x41, 0x01, 0x02, 0x03, 0x42))).toBeNull();
  });

  it('an empty file is empty text', () => {
    expect(decodeText(bytes())).toBe('');
  });
});

describe('tidyText', () => {
  it('knows one kind of line break', () => {
    expect(tidyText('a\r\nb\rc\fd\u2028e')).toBe('a\nb\nc\nd\ne');
  });

  it('keeps one empty line between paragraphs, not more', () => {
    expect(tidyText('eins\n\n\n\n\nzwei\n\ndrei')).toBe('eins\n\nzwei\n\ndrei');
  });

  it('removes spaces at the end of lines and around the text', () => {
    expect(tidyText('\n\n  eins  \t\nzwei \n\n')).toBe('eins\nzwei');
  });

  it('removes characters nobody sees: soft hyphen, zero-width space, control characters', () => {
    expect(tidyText('Tele\u00adprompter\u200b \ufeffGlas\u0007\u007f')).toBe('Teleprompter Glas');
  });

  it('leaves the text itself alone', () => {
    expect(tidyText('Ein\u00a0Satz – „mit“ allem.\n\tUnd eingerückt.')).toBe(
      'Ein\u00a0Satz – „mit“ allem.\n\tUnd eingerückt.',
    );
  });
});
