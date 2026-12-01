/** Width of a piece of text in em (multiples of the font size). */
export type MeasureText = (text: string) => number;

/**
 * Breaks the text into lines of at most `maxEms`. Every window renders exactly these lines
 * (no wrapping by the browser), so the breaks are the same at any window size – the base of
 * the synchronised scrolling.
 *
 * A line break in the text stays a line break, an empty line stays an empty line (several in a
 * row become one). A word that is wider than a line is cut by characters.
 */
export function wrapText(text: string, maxEms: number, measure: MeasureText): string[] {
  const widths = new Map<string, number>();
  const width = (piece: string): number => {
    let w = widths.get(piece);
    if (w === undefined) {
      w = measure(piece);
      widths.set(piece, w);
    }
    return w;
  };
  const space = width(' ');

  const lines: string[] = [];
  for (const paragraph of text.replace(/\r\n?/g, '\n').split('\n')) {
    const words = paragraph.split(/\s+/).filter((word) => word !== '');
    if (words.length === 0) {
      if (lines.length > 0 && lines[lines.length - 1] !== '') {
        lines.push('');
      }
      continue;
    }
    let line = '';
    let lineWidth = 0;
    for (const word of words.flatMap((w) => splitLongWord(w, maxEms, width))) {
      const wordWidth = width(word);
      if (line !== '' && lineWidth + space + wordWidth > maxEms) {
        lines.push(line);
        line = '';
      }
      if (line === '') {
        line = word;
        lineWidth = wordWidth;
      } else {
        line += ' ' + word;
        lineWidth += space + wordWidth;
      }
    }
    lines.push(line);
  }
  while (lines.length > 0 && lines[lines.length - 1] === '') {
    lines.pop();
  }
  return lines;
}

/** Number of words (pieces between white space). */
export function countWords(text: string): number {
  return text.split(/\s+/).filter((word) => word !== '').length;
}

function splitLongWord(word: string, maxEms: number, width: MeasureText): string[] {
  if (width(word) <= maxEms) {
    return [word];
  }
  const pieces: string[] = [];
  let piece = '';
  // by code point, so an emoji or an umlaut is never cut in half
  for (const char of word) {
    if (piece !== '' && width(piece + char) > maxEms) {
      pieces.push(piece);
      piece = '';
    }
    piece += char;
  }
  pieces.push(piece);
  return pieces;
}
