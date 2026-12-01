import { describe, expect, it } from 'vitest';
import {
  bytesOf,
  SPEECH_DOCX,
  SPEECH_ODT,
  SPEECH_PARAGRAPHS,
} from '../../../testing/fixtures/sample-files';
import { ImportError } from './import.models';
import { docxToText, odtToText } from './office-xml';
import { tidyText } from './plain-text';
import { readZip } from './zip';

const W = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"';
const docx = (body: string) =>
  `<?xml version="1.0"?><w:document ${W}><w:body>${body}</w:body></w:document>`;
const p = (...runs: string[]) => `<w:p>${runs.map((run) => `<w:r>${run}</w:r>`).join('')}</w:p>`;
const t = (text: string) => `<w:t xml:space="preserve">${text}</w:t>`;

const utf8 = (bytes: Uint8Array | undefined) => new TextDecoder().decode(bytes);
/** Lines of the text without list bullets and empty lines. */
const plainLines = (text: string) =>
  tidyText(text)
    .split('\n')
    .map((line) => line.replace(/^[\s•]+/, ''))
    .filter((line) => line !== '');

describe('docxToText', () => {
  it('reads a real Word file: every paragraph one line', () => {
    const xml = utf8(
      readZip(bytesOf(SPEECH_DOCX), ['word/document.xml']).entries.get('word/document.xml'),
    );
    expect(plainLines(docxToText(xml))).toEqual([...SPEECH_PARAGRAPHS]);
  });

  it('joins the runs of a paragraph and keeps empty paragraphs as empty lines', () => {
    const xml = docx(p(t('Guten '), t('Morgen')) + '<w:p/>' + p(t('zusammen')));
    expect(docxToText(xml)).toBe('Guten Morgen\n\nzusammen');
  });

  it('turns tabs and line breaks inside a paragraph into characters', () => {
    const xml = docx(
      p(t('eins'), '<w:tab/>', t('zwei'), '<w:br/>', t('drei'), '<w:noBreakHyphen/>', t('vier')),
    );
    expect(docxToText(xml)).toBe('eins\tzwei\ndrei-vier');
  });

  it('ignores tab stops, field codes and deleted text', () => {
    const xml = docx(
      '<w:p><w:pPr><w:tabs><w:tab w:val="left" w:pos="720"/></w:tabs></w:pPr>' +
        `<w:r>${t('Seite ')}</w:r><w:r><w:instrText>PAGE</w:instrText></w:r>` +
        `<w:del><w:r><w:delText>alt</w:delText></w:r></w:del><w:ins><w:r>${t('neu')}</w:r></w:ins></w:p>`,
    );
    expect(docxToText(xml)).toBe('Seite neu');
  });

  it('reads tables cell by cell and a text box once', () => {
    const table = `<w:tbl><w:tr><w:tc>${p(t('A1'))}</w:tc><w:tc>${p(t('B1'))}</w:tc></w:tr></w:tbl>`;
    const box =
      '<w:p><w:r><mc:AlternateContent xmlns:mc="http://schemas.openxmlformats.org/markup-compatibility/2006">' +
      `<mc:Choice><w:txbxContent>${p(t('im Kasten'))}</w:txbxContent></mc:Choice>` +
      `<mc:Fallback><w:txbxContent>${p(t('im Kasten'))}</w:txbxContent></mc:Fallback>` +
      `</mc:AlternateContent></w:r><w:r>${t('daneben')}</w:r></w:p>`;
    expect(docxToText(docx(table + box))).toBe('A1\nB1\nim Kasten\ndaneben');
  });

  it('reads the strict variant of the format (another namespace)', () => {
    const strict = docx(p(t('streng'))).replace(
      'http://schemas.openxmlformats.org/wordprocessingml/2006/main',
      'http://purl.oclc.org/ooxml/wordprocessingml/main',
    );
    expect(docxToText(strict)).toBe('streng');
  });

  it('reports broken XML', () => {
    expect(() => docxToText('<w:document><w:body>')).toThrowError(ImportError);
  });
});

describe('odtToText', () => {
  const T = 'xmlns:text="urn:oasis:names:tc:opendocument:xmlns:text:1.0"';
  const O = 'xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0"';
  const odt = (body: string) =>
    `<office:document-content ${O} ${T}><office:body><office:text>${body}</office:text></office:body></office:document-content>`;

  it('reads a real OpenDocument file: every paragraph one line', () => {
    const xml = utf8(readZip(bytesOf(SPEECH_ODT), ['content.xml']).entries.get('content.xml'));
    expect(plainLines(odtToText(xml))).toEqual([...SPEECH_PARAGRAPHS]);
  });

  it('reads headings, paragraphs and spans', () => {
    const xml = odt(
      '<text:h>Titel</text:h><text:p>Guten <text:span>Morgen</text:span></text:p><text:p/>',
    );
    expect(odtToText(xml)).toBe('Titel\nGuten Morgen\n');
  });

  it('turns spaces, tabs and line breaks into characters', () => {
    const xml = odt(
      '<text:p>a<text:s text:c="3"/>b<text:tab/>c<text:line-break/>d<text:s/>e</text:p>',
    );
    expect(odtToText(xml)).toBe('a   b\tc\nd e');
  });

  it('treats line breaks of the XML as a space', () => {
    expect(odtToText(odt('<text:p>eins\n      zwei</text:p>'))).toBe('eins zwei');
  });

  it('ignores footnotes, comments and tracked changes', () => {
    const xml = odt(
      '<text:tracked-changes><text:p>gelöscht</text:p></text:tracked-changes>' +
        '<text:p>Satz<text:note><text:p>Fußnote</text:p></text:note>' +
        '<office:annotation><text:p>Kommentar</text:p></office:annotation> zu Ende</text:p>',
    );
    expect(odtToText(xml)).toBe('Satz zu Ende');
  });
});
