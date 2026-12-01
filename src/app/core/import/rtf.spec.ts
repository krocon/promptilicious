import { describe, expect, it } from 'vitest';
import { bytesOf, SPEECH_PARAGRAPHS, SPEECH_RTF } from '../../../testing/fixtures/sample-files';
import { tidyText } from './plain-text';
import { rtfToText } from './rtf';

/** RTF is written in single bytes: every character of the source is one byte. */
const rtf = (source: string) => rtfToText(Uint8Array.from(source, (char) => char.charCodeAt(0)));

describe('rtfToText', () => {
  it('reads a real RTF file: every paragraph one line', () => {
    const lines = tidyText(rtfToText(bytesOf(SPEECH_RTF)))
      .split('\n')
      .map((line) => line.replace(/^[\s•]+/, ''))
      .filter((line) => line !== '');
    expect(lines).toEqual([...SPEECH_PARAGRAPHS]);
  });

  it('takes the text and drops the formatting', () => {
    expect(rtf(String.raw`{\rtf1\ansi{\b Fett} und \i kursiv\i0 .\par Zweiter Absatz}`)).toBe(
      'Fett und kursiv.\nZweiter Absatz',
    );
  });

  it('reads characters of the code page and Unicode with its fallback', () => {
    expect(
      rtf(String.raw`{\rtf1\ansi\ansicpg1252 Gr\'fc\'dfe \u8222?Hallo\u8220? \u-10179?\u-8704?}`),
    ).toBe('Grüße „Hallo“ \u{1F600}');
  });

  it('honours the number of fallback characters (\\uc)', () => {
    expect(rtf(String.raw`{\rtf1\uc2 \u252\'fc\'fcber {\uc0\u228 }hnlich}`)).toBe('über ähnlich');
  });

  it('uses the code page the file names', () => {
    expect(rtf(String.raw`{\rtf1\ansi\ansicpg1251 \'cf\'f0\'e8\'e2\'e5\'f2}`)).toBe('Привет');
  });

  it('knows the special characters and escaped braces', () => {
    expect(rtf(String.raw`{\rtf1 a\tab b\line c\emdash d\~e\_f \{g\} h\\i\rquote}`)).toBe(
      'a\tb\nc—d\u00a0e-f {g} h\\i’',
    );
  });

  it('skips tables of fonts and colours, pictures, headers and other hidden groups', () => {
    const source =
      String.raw`{\rtf1{\fonttbl{\f0 Helvetica;}}{\colortbl;\red0\green0\blue0;}{\info{\title Geheim}}` +
      String.raw`{\header Kopfzeile\par}{\*\generator Word}{\pict\pngblip 89504e47}Nur das hier.{\footnote Fu\'dfnote}}`;
    expect(rtf(source)).toBe('Nur das hier.');
  });

  it('a backslash at the end of a line is a paragraph break, a plain line break is nothing', () => {
    expect(rtf('{\\rtf1 eins\\\nzwei\ndrei}')).toBe('eins\nzweidrei');
  });

  it('skips binary data', () => {
    expect(rtf('{\\rtf1 vor{\\bin4 \u0001}{\u0002}nach}')).toBe('vornach');
  });
});
