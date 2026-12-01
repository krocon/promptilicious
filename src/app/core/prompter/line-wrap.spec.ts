import { describe, expect, it } from 'vitest';
import { countWords, wrapText } from './line-wrap';

/** Half an em per character: a line of 10 em holds 20 characters. */
const measure = (text: string) => [...text].length * 0.5;

describe('wrapText', () => {
  it('fills each line with as many words as fit', () => {
    expect(wrapText('eins zwei drei vier fünf sechs', 10, measure)).toEqual([
      'eins zwei drei vier', // 19 characters; "fünf" would make 24
      'fünf sechs',
    ]);
  });

  it('a word that fits exactly stays on the line', () => {
    expect(wrapText('aaaa bbbb cccc dddd', 9.5, measure)).toEqual(['aaaa bbbb cccc dddd']);
    expect(wrapText('aaaa bbbb cccc dddd', 9, measure)).toEqual(['aaaa bbbb cccc', 'dddd']);
  });

  it('keeps line breaks and one empty line between paragraphs', () => {
    expect(wrapText('Erster Absatz\nzweite Zeile\n\n\n\nZweiter Absatz', 20, measure)).toEqual([
      'Erster Absatz',
      'zweite Zeile',
      '',
      'Zweiter Absatz',
    ]);
  });

  it('ignores empty lines at the start and the end, and Windows line ends', () => {
    expect(wrapText('\n\n  \nText\r\nmehr\r\n\r\n', 20, measure)).toEqual(['Text', 'mehr']);
  });

  it('collapses runs of spaces and tabs', () => {
    expect(wrapText('  a   b\t\tc  ', 20, measure)).toEqual(['a b c']);
  });

  it('cuts a word that is wider than a line, by characters', () => {
    expect(wrapText('ab Donaudampfschifffahrt cd', 4, measure)).toEqual([
      'ab',
      'Donaudam',
      'pfschiff',
      'fahrt cd',
    ]);
  });

  it('never cuts an emoji in half', () => {
    const lines = wrapText('😀😀😀😀😀', 1, measure);
    expect(lines).toEqual(['😀😀', '😀😀', '😀']);
  });

  it('is empty for no text', () => {
    expect(wrapText('', 10, measure)).toEqual([]);
    expect(wrapText(' \n\t\n', 10, measure)).toEqual([]);
  });

  it('gives the same lines for the same input – whatever window asks', () => {
    const text = 'Heute zeige ich euch, wie ihr mit Claude eigene Programme baut.';
    expect(wrapText(text, 9, measure)).toEqual(wrapText(text, 9, measure));
  });

  it('measures every piece once', () => {
    let calls = 0;
    wrapText('la la la la la la la la', 3, (text) => {
      calls++;
      return measure(text);
    });
    expect(calls).toBe(2); // the space and "la"
  });
});

describe('countWords', () => {
  it('counts pieces between white space', () => {
    expect(countWords('  Hallo  Welt,\nwie geht’s? ')).toBe(4);
    expect(countWords('')).toBe(0);
  });
});
