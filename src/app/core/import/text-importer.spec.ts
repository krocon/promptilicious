import { TestBed } from '@angular/core/testing';
import { zipSync } from 'fflate';
import { beforeEach, describe, expect, it } from 'vitest';
import { FakePdfReader } from '../../../testing/fake-pdf-reader';
import {
  bytesOf,
  SPEECH_DOC_HEAD,
  SPEECH_DOCX,
  SPEECH_ODT,
  SPEECH_PARAGRAPHS,
  SPEECH_PDF_PAGES,
  SPEECH_RTF,
} from '../../../testing/fixtures/sample-files';
import { ImportError, ImportFailure, MAX_FILE_BYTES, MAX_TEXT_CHARS } from './import.models';
import { PdfReader } from './pdf-reader';
import { TextImporter } from './text-importer';

const utf8 = (text: string) => new TextEncoder().encode(text);
const file = (name: string, content: Uint8Array | string, type = '') =>
  new File([content as BlobPart], name, { type });
const PDF = utf8('%PDF-1.7\n');

/** The paragraphs of the speech, whatever the format made of bullets and empty lines. */
const paragraphs = (text: string) =>
  text
    .split('\n')
    .map((line) => line.replace(/^[\s•]+/, ''))
    .filter((line) => line !== '');

describe('TextImporter', () => {
  let pdf: FakePdfReader;
  let importer: TextImporter;

  async function failure(...files: File[]): Promise<{ reason: ImportFailure; fileName: string }> {
    try {
      await importer.read(files);
    } catch (err) {
      expect(err).toBeInstanceOf(ImportError);
      const { reason, fileName } = err as ImportError;
      return { reason, fileName };
    }
    throw new Error('the import did not fail');
  }

  beforeEach(() => {
    pdf = new FakePdfReader();
    TestBed.configureTestingModule({ providers: [{ provide: PdfReader, useValue: pdf }] });
    importer = TestBed.inject(TextImporter);
  });

  describe('reads the same speech from every format', () => {
    it('Word (.docx)', async () => {
      const text = await importer.read([file('rede.docx', bytesOf(SPEECH_DOCX))]);
      expect(paragraphs(text)).toEqual([...SPEECH_PARAGRAPHS]);
    });

    it('OpenDocument (.odt)', async () => {
      const text = await importer.read([file('rede.odt', bytesOf(SPEECH_ODT))]);
      expect(paragraphs(text)).toEqual([...SPEECH_PARAGRAPHS]);
    });

    it('RTF', async () => {
      const text = await importer.read([file('rede.rtf', bytesOf(SPEECH_RTF))]);
      expect(paragraphs(text)).toEqual([...SPEECH_PARAGRAPHS]);
    });

    it('PDF', async () => {
      pdf.pages = SPEECH_PDF_PAGES;
      const text = await importer.read([file('rede.pdf', PDF)]);
      expect(paragraphs(text)).toEqual([...SPEECH_PARAGRAPHS]);
      expect(pdf.calls).toEqual([{ bytes: PDF.length, maxChars: MAX_TEXT_CHARS }]);
    });

    it('plain text and Markdown, as they are', async () => {
      const text = SPEECH_PARAGRAPHS.join('\r\n');
      expect(await importer.read([file('rede.txt', text)])).toBe(SPEECH_PARAGRAPHS.join('\n'));
      expect(await importer.read([file('rede.md', '# Titel\n\n**fett** und _kursiv_')])).toBe(
        '# Titel\n\n**fett** und _kursiv_',
      );
    });

    it('HTML', async () => {
      const html = `<html><body>${SPEECH_PARAGRAPHS.map((p) => `<p>${p}</p>`).join('')}</body></html>`;
      expect(paragraphs(await importer.read([file('rede.html', html)]))).toEqual([
        ...SPEECH_PARAGRAPHS,
      ]);
    });
  });

  it('goes by the content, not by the name', async () => {
    expect(
      await importer.read([file('rede.doc', String.raw`{\rtf1\ansi Als RTF gespeichert.}`)]),
    ).toBe('Als RTF gespeichert.');
    expect(await importer.read([file('seite', '<!doctype html><p>Ohne Endung</p>')])).toBe(
      'Ohne Endung',
    );
    expect(await importer.read([file('notizen.xyz', 'Einfach Text')])).toBe('Einfach Text');
    pdf.pages = SPEECH_PDF_PAGES;
    expect(paragraphs(await importer.read([file('rede.txt', PDF)]))).toEqual([
      ...SPEECH_PARAGRAPHS,
    ]);
  });

  it('puts several files one after the other with an empty line between them', async () => {
    const text = await importer.read([
      file('1.txt', 'Erster Teil.\n'),
      file('2.docx', bytesOf(SPEECH_DOCX)),
      file('3.txt', '\n\nDritter Teil.'),
    ]);
    expect(text.startsWith('Erster Teil.\n\nRede zur Eröffnung\n')).toBe(true);
    expect(text.endsWith('einen schönen Abend!\n\nDritter Teil.')).toBe(true);
  });

  describe('says what is wrong, with the name of the file', () => {
    it('a picture or another archive: not readable', async () => {
      const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13]);
      expect(await failure(file('bild.png', png))).toEqual({
        reason: 'unsupported',
        fileName: 'bild.png',
      });
      const sheet = zipSync({ 'xl/workbook.xml': utf8('<workbook/>') });
      expect((await failure(file('tabelle.xlsx', sheet))).reason).toBe('unsupported');
    });

    it('a folder', async () => {
      const folder = file('Ordner', '');
      folder.arrayBuffer = () => Promise.reject(new DOMException('not a file', 'NotFoundError'));
      expect((await failure(folder)).reason).toBe('unsupported');
    });

    it('the old binary Word format', async () => {
      expect(await failure(file('rede.doc', bytesOf(SPEECH_DOC_HEAD)))).toEqual({
        reason: 'legacyDoc',
        fileName: 'rede.doc',
      });
    });

    it('a document with a password', async () => {
      // an encrypted .docx is no ZIP archive any more but an OLE container
      expect((await failure(file('geheim.docx', bytesOf(SPEECH_DOC_HEAD)))).reason).toBe(
        'protected',
      );
      pdf.failure = 'protected';
      expect((await failure(file('geheim.pdf', PDF))).reason).toBe('protected');
      const odt = zipSync({
        'content.xml': utf8('not xml any more'),
        'META-INF/manifest.xml': utf8('<manifest:encryption-data/>'),
      });
      expect((await failure(file('geheim.odt', odt))).reason).toBe('protected');
    });

    it('a scanned PDF: pages without text', async () => {
      pdf.pages = [{ height: 800, items: [] }];
      expect(await failure(file('scan.pdf', PDF))).toEqual({
        reason: 'scanned',
        fileName: 'scan.pdf',
      });
    });

    it('a file without text', async () => {
      expect(await failure(file('leer.txt', '  \n\n'))).toEqual({
        reason: 'empty',
        fileName: 'leer.txt',
      });
    });

    it('a damaged file', async () => {
      pdf.failure = 'broken';
      expect((await failure(file('kaputt.pdf', PDF))).reason).toBe('broken');
      const cut = bytesOf(SPEECH_DOCX).subarray(0, 600);
      expect((await failure(file('kaputt.docx', cut))).reason).toBe('broken');
      const noXml = zipSync({ 'word/document.xml': utf8('<w:document><w:body>') });
      expect((await failure(file('kaputt2.docx', noXml))).reason).toBe('broken');
    });

    it('a file that is too large is not even read', async () => {
      const huge = file('riesig.pdf', PDF);
      Object.defineProperty(huge, 'size', { value: MAX_FILE_BYTES + 1 });
      expect((await failure(huge)).reason).toBe('tooLarge');
      expect(pdf.calls).toEqual([]);
    });

    it('more text than a teleprompter holds', async () => {
      const long = 'Wort '.repeat(MAX_TEXT_CHARS / 5 + 1);
      expect((await failure(file('roman.txt', long))).reason).toBe('tooLong');
      pdf.failure = 'tooLong';
      expect((await failure(file('roman.pdf', PDF))).reason).toBe('tooLong');
    });

    it('several files count together, and one bad file spoils the drop', async () => {
      const half = 'Wort '.repeat(MAX_TEXT_CHARS / 10 + 1);
      expect(await failure(file('a.txt', half), file('b.txt', half))).toEqual({
        reason: 'tooLong',
        fileName: 'b.txt',
      });
      expect(
        await failure(file('gut.txt', 'Text'), file('bild.png', new Uint8Array([0, 1, 2]))),
      ).toEqual({ reason: 'unsupported', fileName: 'bild.png' });
    });
  });

  it('a PDF after other files may only bring what is left of the limit', async () => {
    pdf.pages = SPEECH_PDF_PAGES;
    await importer.read([file('vorher.txt', 'x'.repeat(1000)), file('rede.pdf', PDF)]);
    expect(pdf.calls[0].maxChars).toBe(MAX_TEXT_CHARS - 1000);
  });
});
