/** Elements that start a new line in a browser. */
const BLOCKS = new Set([
  'ADDRESS',
  'ARTICLE',
  'ASIDE',
  'BLOCKQUOTE',
  'CAPTION',
  'DD',
  'DIV',
  'DL',
  'DT',
  'FIGCAPTION',
  'FIGURE',
  'FOOTER',
  'H1',
  'H2',
  'H3',
  'H4',
  'H5',
  'H6',
  'HEADER',
  'HR',
  'LI',
  'MAIN',
  'NAV',
  'OL',
  'P',
  'PRE',
  'SECTION',
  'TABLE',
  'TR',
  'UL',
]);

/** Elements whose content is not text to read. */
const SKIPPED = new Set([
  'HEAD',
  'SCRIPT',
  'STYLE',
  'NOSCRIPT',
  'TEMPLATE',
  'SVG',
  'IFRAME',
  'OBJECT',
  'SELECT',
  'BUTTON',
]);

/**
 * Text of an HTML page: one line per block (paragraph, heading, list item …), white space as
 * a browser shows it. The parsed document is never attached to the window – no script runs
 * and nothing is loaded.
 */
export function htmlToText(html: string): string {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const lines: string[] = [];
  let line = '';
  const endLine = (): void => {
    const text = line.replace(/[ \t]+/g, ' ').trim();
    if (text !== '') {
      lines.push(text);
    }
    line = '';
  };

  const walk = (node: Node): void => {
    for (const item of Array.from(node.childNodes)) {
      if (item.nodeType === 3 /* text */) {
        // white space of the source collapses; a non-breaking space is text
        line += (item.nodeValue ?? '').replace(/[ \t\n\r\f]+/g, ' ');
        continue;
      }
      if (item.nodeType !== 1 /* element */) {
        continue;
      }
      const tag = (item as Element).tagName.toUpperCase();
      if (SKIPPED.has(tag)) {
        continue;
      }
      if (tag === 'BR') {
        endLine();
        continue;
      }
      const block = BLOCKS.has(tag);
      if (block) {
        endLine();
      }
      walk(item);
      if (block) {
        endLine();
      } else if (tag === 'TD' || tag === 'TH') {
        line += ' ';
      }
    }
  };
  walk(doc.body);
  endLine();
  return lines.join('\n');
}

/** HTML by its beginning – for a file without a telling name. */
export function looksLikeHtml(text: string): boolean {
  return /^\s*(?:<!doctype\s+html|<html[\s>])/i.test(text.slice(0, 2000));
}
