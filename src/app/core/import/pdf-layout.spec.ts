import { describe, expect, it } from 'vitest';
import { SPEECH_PARAGRAPHS, SPEECH_PDF_PAGES } from '../../../testing/fixtures/sample-files';
import { PdfPage, PdfTextItem, pdfToText } from './pdf-layout';

const SIZE = 12;
const LEADING = 14;
const LEFT = 50;
const RIGHT = 350;
const PAGE_HEIGHT = 800;

interface LineSpec {
  readonly text: string;
  /** Left edge (default: the margin). */
  readonly x?: number;
  /** Extra space above the line. */
  readonly gap?: number;
  readonly size?: number;
  /** Right edge; default: a full line for text of 40 characters or more, else by its length. */
  readonly right?: number;
}

/** Lines one below the other, like a word processor sets them. */
function page(lines: readonly (string | LineSpec)[], top = 100): PdfPage {
  let y = top;
  const items: PdfTextItem[] = [];
  for (const entry of lines) {
    const line = typeof entry === 'string' ? { text: entry } : entry;
    const x = line.x ?? LEFT;
    const height = line.size ?? SIZE;
    y += (line.gap ?? 0) + (height / SIZE) * LEADING;
    const right = line.right ?? (line.text.length >= 40 ? RIGHT : x + line.text.length * 6);
    items.push({ text: line.text, x, y, width: right - x, height });
  }
  return { height: PAGE_HEIGHT, items };
}

const FULL_1 = 'Dies ist die erste volle Zeile eines Absatzes, die';
const FULL_2 = 'bis zum rechten Rand reicht und dort umbrochen wird,';
const FULL_3 = 'damit der Blocksatz stimmt und nichts übersteht, und';

describe('pdfToText', () => {
  it('turns a real PDF (justified, hyphenated, two pages) back into its paragraphs', () => {
    const paragraphs = pdfToText(SPEECH_PDF_PAGES)
      .split('\n')
      .filter((line) => line !== '');
    expect(paragraphs).toEqual([...SPEECH_PARAGRAPHS]);
  });

  it('separates the paragraphs of the real PDF where its layout has a gap', () => {
    const text = pdfToText(SPEECH_PDF_PAGES);
    expect(text.startsWith(`${SPEECH_PARAGRAPHS[0]}\n\n${SPEECH_PARAGRAPHS[1]}\n\n`)).toBe(true);
    // the list items stand close together
    expect(text).toContain(`${SPEECH_PARAGRAPHS[4]}\n${SPEECH_PARAGRAPHS[5]}\n`);
  });

  it('joins the lines of a paragraph with a space', () => {
    expect(pdfToText([page([FULL_1, FULL_2, 'hier endet er.'])])).toBe(
      `${FULL_1} ${FULL_2} hier endet er.`,
    );
  });

  it('a gap between lines is a new paragraph with an empty line', () => {
    const text = pdfToText([page([FULL_1, 'Ende eins.', { text: FULL_2, gap: 10 }, 'Ende zwei.'])]);
    expect(text).toBe(`${FULL_1} Ende eins.\n\n${FULL_2} Ende zwei.`);
  });

  it('an indented first line is a new paragraph without an empty line', () => {
    const text = pdfToText([
      page([FULL_1, FULL_2, { text: FULL_3, x: LEFT + 18 }, 'so geht es weiter.']),
    ]);
    expect(text).toBe(`${FULL_1} ${FULL_2}\n${FULL_3} so geht es weiter.`);
  });

  it('a line that ends early although the next word would have fitted ends the paragraph', () => {
    const text = pdfToText([page([FULL_1, 'Schluss.', FULL_2, FULL_3])]);
    expect(text).toBe(`${FULL_1} Schluss.\n${FULL_2} ${FULL_3}`);
  });

  it('a heading in a larger font stands alone', () => {
    const text = pdfToText([page([{ text: 'Überschrift', size: 20 }, FULL_1, 'Ende.'])]);
    expect(text).toBe(`Überschrift\n\n${FULL_1} Ende.`);
  });

  describe('hyphens at the end of a line', () => {
    const joined = (first: string, second: string) =>
      pdfToText([
        page([
          { text: first, right: RIGHT },
          { text: second, right: RIGHT },
        ]),
      ]);

    it('undoes a hyphenation', () => {
      expect(joined('Das ist ein langer Zeilen-', 'umbruch mitten im Wort')).toBe(
        'Das ist ein langer Zeilenumbruch mitten im Wort',
      );
    });

    it('keeps the hyphen of a compound', () => {
      expect(joined('Wir stehen vor dem Teleprompter-', 'Glas und warten')).toBe(
        'Wir stehen vor dem Teleprompter-Glas und warten',
      );
    });

    it('keeps "Ein- und Ausgang" apart', () => {
      expect(joined('Bitte benutzen Sie die Ein-', 'und Ausgänge der Halle')).toBe(
        'Bitte benutzen Sie die Ein- und Ausgänge der Halle',
      );
    });

    it('a hyphenated line was wrapped, however early it ends', () => {
      const text = pdfToText([page([FULL_1, 'dass so viele gekom-', 'men sind und bleiben.'])]);
      expect(text).toBe(`${FULL_1} dass so viele gekommen sind und bleiben.`);
    });

    it('a dash is not a hyphen', () => {
      expect(joined('Wir kommen wieder –', 'aber erst morgen')).toBe(
        'Wir kommen wieder – aber erst morgen',
      );
    });

    it('drops a soft hyphen', () => {
      expect(joined('Geschwindigkeits\u00ad', 'begrenzung auf dem Hof')).toBe(
        'Geschwindigkeitsbegrenzung auf dem Hof',
      );
    });
  });

  it('puts the pieces of a line together, with a space where the layout has one', () => {
    const items: PdfTextItem[] = [
      { text: 'Hal', x: 50, y: 100, width: 18, height: SIZE },
      { text: 'lo', x: 68, y: 100, width: 12, height: SIZE },
      { text: 'Welt', x: 86, y: 100, width: 24, height: SIZE }, // 6 pt away: a space
      { text: ' ', x: 110, y: 100, width: 3, height: SIZE },
      { text: 'und', x: 113, y: 100, width: 18, height: SIZE },
      { text: '', x: 131, y: 100, width: 0, height: 0 }, // end-of-line marker of pdf.js
      { text: 'mehr.', x: 50, y: 114, width: 30, height: SIZE },
    ];
    expect(pdfToText([{ height: PAGE_HEIGHT, items }])).toBe('Hallo Welt und mehr.');
  });

  it('a paragraph goes on across a page break', () => {
    const text = pdfToText([page([FULL_1, FULL_2]), page([FULL_3, 'und endet hier.'])]);
    expect(text).toBe(`${FULL_1} ${FULL_2} ${FULL_3} und endet hier.`);
  });

  it('a paragraph that ended at the bottom of a page stays ended', () => {
    const first = page([FULL_1, 'Ende eins.', { text: FULL_2, gap: 10 }, 'Ende zwei.']);
    const text = pdfToText([first, page([FULL_3, 'Ende drei.'])]);
    expect(text).toBe(`${FULL_1} Ende eins.\n\n${FULL_2} Ende zwei.\n\n${FULL_3} Ende drei.`);
  });

  it('reads the second column after the first and lets a paragraph flow over', () => {
    const left = page([FULL_1, FULL_2]);
    const right = page([FULL_3, 'und endet hier.']).items.map((item) => ({
      ...item,
      x: item.x + 400,
    }));
    const text = pdfToText([{ height: PAGE_HEIGHT, items: [...left.items, ...right] }]);
    expect(text).toBe(`${FULL_1} ${FULL_2} ${FULL_3} und endet hier.`);
  });

  it('drops page numbers and running heads in the margins', () => {
    const pages = [1, 2, 3].map((number): PdfPage => {
      const body = page([FULL_1, FULL_2, FULL_3]);
      return {
        height: PAGE_HEIGHT,
        items: [
          { text: 'Jahresrede 2026', x: LEFT, y: 30, width: 90, height: 9 },
          ...body.items,
          { text: `Seite ${number} von 3`, x: 180, y: 780, width: 60, height: 9 },
        ],
      };
    });
    const paragraph = `${FULL_1} ${FULL_2} ${FULL_3}`;
    expect(pdfToText(pages)).toBe(`${paragraph} ${paragraph} ${paragraph}`);
  });

  it('keeps a number that is part of the text', () => {
    const text = pdfToText([page(['Wir schreiben das Jahr', '2026'], 300)]);
    expect(text).toBe('Wir schreiben das Jahr 2026');
  });

  it('list items start a new line, their continuation lines do not', () => {
    const text = pdfToText([
      page([
        'Drei Dinge sind wichtig:',
        '• Wir hören einander wirklich zu, auch wenn es',
        { text: 'einmal länger dauert.', x: LEFT + 12 },
        '• Wir sagen, was nicht geht.',
      ]),
    ]);
    expect(text).toBe(
      'Drei Dinge sind wichtig:\n• Wir hören einander wirklich zu, auch wenn es einmal länger dauert.\n• Wir sagen, was nicht geht.',
    );
  });

  it('an ordinal number at the start of a line is not a list item', () => {
    const text = pdfToText([
      page([{ text: 'Das Ergebnis kommt im', right: RIGHT }, '3. Quartal.']),
    ]);
    expect(text).toBe('Das Ergebnis kommt im 3. Quartal.');
  });

  it('nothing in, nothing out', () => {
    expect(pdfToText([])).toBe('');
    expect(pdfToText([{ height: PAGE_HEIGHT, items: [] }])).toBe('');
  });
});
