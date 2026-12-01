import { ImportError } from './import.models';

/**
 * Text of a Word document (`word/document.xml` of a `.docx`): one line per paragraph, an empty
 * paragraph is an empty line. Only what is in the body – headers, footers, footnotes and
 * comments live in other files of the archive. Elements are matched by their local name, so the
 * "strict" variant of the format (another namespace) reads the same.
 */
export function docxToText(documentXml: string): string {
  const root = parseXml(documentXml).documentElement;
  const paragraphs: string[] = [];
  walkDocx(child(root, 'body') ?? root, paragraphs, null);
  return paragraphs.join('\n');
}

/** Parts that hold no text of the document, or text that is not meant to be read. */
const DOCX_SKIP = new Set([
  'pPr', // paragraph properties (its `tab` elements are tab stops, not tabs)
  'rPr',
  'sectPr',
  'tblPr',
  'tblGrid',
  'trPr',
  'tcPr',
  'del', // tracked deletion
  'moveFrom',
  'delText',
  'instrText', // field code, e.g. `PAGE`
  'Fallback', // second copy of a text box for old versions of Word
]);

function walkDocx(node: Element, paragraphs: string[], open: string[] | null): void {
  for (const element of Array.from(node.children)) {
    const name = element.localName;
    if (DOCX_SKIP.has(name)) {
      continue;
    }
    switch (name) {
      case 'p': {
        // a text box sits inside a paragraph: its paragraphs come out before the outer one
        const parts: string[] = [];
        walkDocx(element, paragraphs, parts);
        paragraphs.push(parts.join(''));
        break;
      }
      case 't':
        open?.push(element.textContent ?? '');
        break;
      case 'tab':
        open?.push('\t');
        break;
      case 'br':
      case 'cr':
        open?.push('\n');
        break;
      case 'noBreakHyphen':
        open?.push('-');
        break;
      default:
        walkDocx(element, paragraphs, open);
    }
  }
}

/**
 * Text of an OpenDocument file (`content.xml` of an `.odt`): one line per paragraph or heading.
 */
export function odtToText(contentXml: string): string {
  const root = parseXml(contentXml).documentElement;
  const paragraphs: string[] = [];
  walkOdt(child(root, 'body') ?? root, paragraphs, null);
  return paragraphs.join('\n');
}

const ODT_SKIP = new Set([
  'tracked-changes',
  'annotation', // comment
  'annotation-end',
  'note', // footnote, endnote
  'sequence-decls',
  'forms',
]);

function walkOdt(node: Element, paragraphs: string[], open: string[] | null): void {
  for (const item of Array.from(node.childNodes)) {
    if (item.nodeType === 3 /* text */) {
      // white space in the XML is formatting; real runs of spaces are `text:s` elements
      open?.push((item.nodeValue ?? '').replace(/[ \t\n\r]+/g, ' '));
      continue;
    }
    if (item.nodeType !== 1 /* element */) {
      continue;
    }
    const element = item as Element;
    const name = element.localName;
    if (ODT_SKIP.has(name)) {
      continue;
    }
    switch (name) {
      case 'p':
      case 'h': {
        const parts: string[] = [];
        walkOdt(element, paragraphs, parts);
        paragraphs.push(parts.join(''));
        break;
      }
      case 's':
        open?.push(' '.repeat(spaceCount(element)));
        break;
      case 'tab':
        open?.push('\t');
        break;
      case 'line-break':
        open?.push('\n');
        break;
      default:
        walkOdt(element, paragraphs, open);
    }
  }
}

/** `text:s` stands for `text:c` spaces (one if the attribute is missing). */
function spaceCount(element: Element): number {
  const attribute = Array.from(element.attributes).find((a) => a.localName === 'c');
  const count = Number(attribute?.value ?? 1);
  return Number.isFinite(count) ? Math.min(Math.max(1, Math.round(count)), 1000) : 1;
}

function child(parent: Element, localName: string): Element | null {
  return Array.from(parent.children).find((element) => element.localName === localName) ?? null;
}

/** A browser reports broken XML as a `parsererror` document; other parsers throw. */
function parseXml(xml: string): Document {
  let doc: Document;
  try {
    doc = new DOMParser().parseFromString(xml, 'application/xml');
  } catch {
    throw new ImportError('broken');
  }
  if (doc.getElementsByTagName('parsererror').length > 0) {
    throw new ImportError('broken');
  }
  return doc;
}
