/**
 * A PDF knows no paragraphs, only pieces of text at places on a page. This file turns those
 * pieces back into running text: pieces → lines → paragraphs. Without it every line of the
 * layout would be a fixed line break in the teleprompter (`wrapText` keeps line breaks).
 *
 * Pure functions on plain data – `pdf-reader.ts` gets the pieces out of the file.
 */

/** One piece of text as the PDF places it. Coordinates as on screen: `y` grows downwards. */
export interface PdfTextItem {
  readonly text: string;
  /** Left edge. */
  readonly x: number;
  /** Baseline, measured from the top of the page. */
  readonly y: number;
  readonly width: number;
  /** Font size. */
  readonly height: number;
}

export interface PdfPage {
  readonly height: number;
  /** In the order of the file (the reading order in all but exotic files). */
  readonly items: readonly PdfTextItem[];
}

interface Line {
  readonly text: string;
  readonly left: number;
  readonly right: number;
  readonly y: number;
  readonly height: number;
  readonly page: number;
}

/** What separates a line from the one before it. */
type Break =
  | 'none' // same paragraph
  | 'line' // new paragraph without a gap (indent, list item, short last line)
  | 'gap' // new paragraph after a gap, a heading
  | 'page'; // first line of a page or column – decided once the rest is known

/** Line spacing in font sizes when a file gives no clue. */
const DEFAULT_LEADING = 1.2;
/** A gap this much larger than the usual line spacing separates paragraphs. */
const GAP_FACTOR = 1.25;
/** Fonts that differ by more than this are different kinds of text (heading, body). */
const HEIGHT_TOLERANCE = 1.15;
/** Headers, footers and page numbers sit in this share of the page at top and bottom. */
const MARGIN_ZONE = 0.1;
/** "Ein- und Ausgang": the hyphen stays and a space follows. */
const HYPHEN_KEEPERS = new Set(['und', 'oder', 'bzw', 'sowie', 'bis', 'and', 'or']);

const PAGE_NUMBER =
  /^(?:(?:seite|page|s\.|p\.)\s*)?[-–—]?\s*\d{1,4}\s*[-–—]?(?:\s*(?:\/|von|of)\s*\d{1,4})?$/i;
const BULLET = /^[•‣◦▪■●○·∙*]\s/;
const NUMBERED = /^(?:[-–—]|\(?\d{1,3}[.)]|\(?[a-z]\))\s/;
/** A letter and a hyphen (or a soft hyphen) at the end of a line. */
const HYPHENATED = /\p{L}[-\u2010\u00ad]$/u;
const SENTENCE_END = /[.!?:;…]["'”“’»«)\]]*$/;

/** The running text of a PDF: paragraphs as lines, an empty line where the layout has a gap. */
export function pdfToText(pages: readonly PdfPage[]): string {
  const lines = withoutPageFurniture(
    pages.map((page, index) => buildLines(page, index)),
    pages,
  ).flat();
  if (lines.length === 0) {
    return '';
  }
  const breaks = decideBreaks(lines);

  let text = lines[0].text;
  for (let i = 1; i < lines.length; i++) {
    switch (breaks[i]) {
      case 'gap':
        text += '\n\n' + lines[i].text;
        break;
      case 'line':
        text += '\n' + lines[i].text;
        break;
      default:
        text = joinLines(text, lines[i].text);
    }
  }
  return text;
}

/** Pieces on one baseline that follow each other from left to right are one line. */
function buildLines(page: PdfPage, pageIndex: number): Line[] {
  const lines: Line[] = [];
  let text = '';
  let left = 0;
  let right = 0;
  let y = 0;
  let height = 0;
  let spacePending = false;

  const close = (): void => {
    const trimmed = text.replace(/\s+/g, ' ').trim();
    if (trimmed !== '') {
      lines.push({ text: trimmed, left, right, y, height, page: pageIndex });
    }
    text = '';
    spacePending = false;
  };

  for (const item of page.items) {
    if (item.text.trim() === '') {
      // a blank piece is a space between words; an empty one only marks the end of a line
      spacePending ||= text !== '' && item.text !== '';
      continue;
    }
    const size = Math.max(height, item.height);
    const sameLine =
      text !== '' && Math.abs(item.y - y) <= 0.35 * size && item.x >= right - 0.5 * size;
    if (!sameLine) {
      close();
      text = item.text;
      left = item.x;
      right = item.x + item.width;
      y = item.y;
      height = item.height;
      continue;
    }
    const gap = item.x - right;
    const spaced = /\s$/.test(text) || /^\s/.test(item.text);
    text += (spacePending || gap > 0.25 * size) && !spaced ? ' ' + item.text : item.text;
    right = Math.max(right, item.x + item.width);
    height = size;
    spacePending = false;
  }
  close();
  return lines;
}

/**
 * Drops page numbers and running heads: lines in the top or bottom margin that are a page
 * number, or that repeat (digits aside) on most pages.
 */
function withoutPageFurniture(pagesLines: Line[][], pages: readonly PdfPage[]): Line[][] {
  const inMargin = (line: Line): boolean => {
    const height = pages[line.page].height;
    return height > 0 && (line.y < height * MARGIN_ZONE || line.y > height * (1 - MARGIN_ZONE));
  };
  const key = (line: Line): string => line.text.replace(/\d+/g, '#');

  const repeated = new Map<string, number>();
  for (const lines of pagesLines) {
    for (const k of new Set(lines.filter(inMargin).map(key))) {
      repeated.set(k, (repeated.get(k) ?? 0) + 1);
    }
  }
  const pageCount = pagesLines.length;
  const isRunningHead = (line: Line): boolean =>
    pageCount >= 3 && (repeated.get(key(line)) ?? 0) >= Math.ceil(pageCount * 0.6);

  return pagesLines.map((lines) =>
    lines.filter(
      (line) => !(inMargin(line) && (PAGE_NUMBER.test(line.text) || isRunningHead(line))),
    ),
  );
}

function decideBreaks(lines: readonly Line[]): Break[] {
  const leading = usualLeading(lines);
  const breaks: Break[] = ['gap'];

  // 1. what the geometry alone tells: gaps and headings
  for (let i = 1; i < lines.length; i++) {
    const prev = lines[i - 1];
    const cur = lines[i];
    if (cur.page !== prev.page) {
      breaks.push('page');
      continue;
    }
    const size = Math.max(prev.height, cur.height);
    const down = cur.y - prev.y;
    if (down < -0.5 * size && sameHeight(prev, cur)) {
      breaks.push('page'); // up again: the next column – the same question as on a new page
      continue;
    }
    const gap = down > leading * GAP_FACTOR * size;
    breaks.push(!sameHeight(prev, cur) || gap ? 'gap' : 'none');
  }

  // 2. inside a block of lines: indents, list items, lines that end early
  const blockRight = blockRightEdges(lines, breaks);
  for (let i = 1; i < lines.length; i++) {
    if (breaks[i] !== 'none') {
      continue;
    }
    const prev = lines[i - 1];
    const cur = lines[i];
    const indented = cur.left - prev.left > 0.9 * cur.height && !startsItem(prev.text, true);
    if (
      indented ||
      startsItem(cur.text, SENTENCE_END.test(prev.text)) ||
      endsEarly(prev, cur, blockRight[i - 1])
    ) {
      breaks[i] = 'line';
    }
  }

  // 3. across a page or column break a paragraph goes on, unless the last line clearly ended one
  const gaps = breaks.filter((b) => b === 'gap').length - 1;
  const lineBreaks = breaks.filter((b) => b === 'line').length;
  const usual: Break = gaps >= lineBreaks ? 'gap' : 'line';
  for (let i = 1; i < lines.length; i++) {
    if (breaks[i] !== 'page') {
      continue;
    }
    const prev = lines[i - 1];
    const cur = lines[i];
    if (!sameHeight(prev, cur)) {
      breaks[i] = 'gap';
    } else if (SENTENCE_END.test(prev.text) && endsEarly(prev, cur, blockRight[i - 1])) {
      breaks[i] = usual;
    } else {
      breaks[i] = 'none';
    }
  }
  return breaks;
}

/**
 * Line spacing in font sizes. The smallest spacing that occurs regularly is the one inside a
 * paragraph – the tenth percentile, so a stray tight pair (a superscript) does not count.
 */
function usualLeading(lines: readonly Line[]): number {
  const ratios: number[] = [];
  for (let i = 1; i < lines.length; i++) {
    const prev = lines[i - 1];
    const cur = lines[i];
    if (cur.page !== prev.page || !sameHeight(prev, cur)) {
      continue;
    }
    const ratio = (cur.y - prev.y) / Math.max(prev.height, cur.height);
    if (ratio >= 0.7 && ratio <= 3.5) {
      ratios.push(ratio);
    }
  }
  if (ratios.length === 0) {
    return DEFAULT_LEADING;
  }
  ratios.sort((a, b) => a - b);
  return ratios[Math.floor(ratios.length * 0.1)];
}

/** For every line the right edge of its block (the lines between two gaps on one page). */
function blockRightEdges(lines: readonly Line[], breaks: readonly Break[]): number[] {
  const edges = new Array<number>(lines.length).fill(0);
  let start = 0;
  for (let i = 1; i <= lines.length; i++) {
    if (i === lines.length || breaks[i] !== 'none') {
      const right = Math.max(...lines.slice(start, i).map((line) => line.right));
      edges.fill(right, start, i);
      start = i;
    }
  }
  return edges;
}

/**
 * The first word of the next line would still have fitted behind this line: then nobody wrapped
 * here, the paragraph ended.
 */
function endsEarly(line: Line, next: Line, blockRight: number): boolean {
  if (HYPHENATED.test(line.text)) {
    return false; // a word was split here: somebody wrapped, wherever the line ends
  }
  const firstWord = next.text.split(' ')[0];
  const charWidth = (next.right - next.left) / Math.max(1, next.text.length);
  const needed = (firstWord.length + 1) * charWidth;
  return blockRight - line.right > needed * 1.2 + 0.3 * line.height;
}

/** A bullet always starts an item; a number or a dash only after the end of a sentence. */
function startsItem(text: string, afterSentence: boolean): boolean {
  return BULLET.test(text) || (afterSentence && NUMBERED.test(text));
}

function sameHeight(a: Line, b: Line): boolean {
  const ratio = a.height / b.height;
  return ratio <= HEIGHT_TOLERANCE && ratio >= 1 / HEIGHT_TOLERANCE;
}

/** Puts a wrapped line back behind the one before it and undoes a hyphenation. */
function joinLines(text: string, next: string): string {
  if (text.endsWith('\u00ad')) {
    return text.slice(0, -1) + next;
  }
  if (!HYPHENATED.test(text)) {
    return text + ' ' + next;
  }
  const firstWord = next
    .split(' ')[0]
    .toLowerCase()
    .replace(/[.,;:!?]+$/, '');
  if (HYPHEN_KEEPERS.has(firstWord)) {
    return text + ' ' + next;
  }
  // "Zeilen-" + "umbruch" was hyphenated; "Teleprompter-" + "Glas" is a compound
  return /^\p{Ll}/u.test(next) ? text.slice(0, -1) + next : text + next;
}
