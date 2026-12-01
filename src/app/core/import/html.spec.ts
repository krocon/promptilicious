import { describe, expect, it } from 'vitest';
import { htmlToText, looksLikeHtml } from './html';

describe('htmlToText', () => {
  it('gives one line per block and joins what is inline', () => {
    const html =
      '<h1>Titel</h1><p>Ein <b>fetter</b> und <a href="x">verlinkter</a> Satz.</p>' +
      '<ul><li>eins</li><li>zwei</li></ul><div>Schluss</div>';
    expect(htmlToText(html)).toBe('Titel\nEin fetter und verlinkter Satz.\neins\nzwei\nSchluss');
  });

  it('shows white space as a browser does', () => {
    expect(htmlToText('<p>\n  viel   Luft\n  im\tQuelltext\n</p>')).toBe('viel Luft im Quelltext');
  });

  it('breaks the line at <br>', () => {
    expect(htmlToText('<p>erste Zeile<br>zweite Zeile</p>')).toBe('erste Zeile\nzweite Zeile');
  });

  it('leaves out scripts, styles and the head', () => {
    const html =
      '<html><head><title>Kopf</title><style>p{color:red}</style></head>' +
      '<body><script>alert(1)</script><p>Text</p><noscript>ohne</noscript></body></html>';
    expect(htmlToText(html)).toBe('Text');
  });

  it('resolves entities', () => {
    expect(htmlToText('<p>Gr&uuml;&szlig;e &amp; &bdquo;Hallo&ldquo;&nbsp;!</p>')).toBe(
      'Grüße & „Hallo“\u00a0!',
    );
  });

  it('reads a table row by row', () => {
    expect(htmlToText('<table><tr><td>A1</td><td>B1</td></tr><tr><td>A2</td></tr></table>')).toBe(
      'A1 B1\nA2',
    );
  });

  it('runs nothing and loads nothing while reading', () => {
    const before = document.querySelectorAll('script, img').length;
    htmlToText('<img src="x" onerror="window.pwned = true"><script>window.pwned = true</script>');
    expect((window as unknown as { pwned?: boolean }).pwned).toBeUndefined();
    expect(document.querySelectorAll('script, img').length).toBe(before);
  });
});

describe('looksLikeHtml', () => {
  it('recognises a page by its beginning', () => {
    expect(looksLikeHtml('<!DOCTYPE html>\n<html>')).toBe(true);
    expect(looksLikeHtml('\n  <html lang="de">')).toBe(true);
    expect(looksLikeHtml('Ein Text über <html> und <p>')).toBe(false);
  });
});
