import { inject, Injectable } from '@angular/core';
import { htmlToText, looksLikeHtml } from './html';
import { ImportError, MAX_FILE_BYTES, MAX_TEXT_CHARS } from './import.models';
import { docxToText, odtToText } from './office-xml';
import { pdfToText } from './pdf-layout';
import { PDF_MAGIC, PdfReader } from './pdf-reader';
import { decodeText, startsWith, tidyText } from './plain-text';
import { RTF_MAGIC, rtfToText } from './rtf';
import { readZip, ZIP_MAGIC } from './zip';

/** Container of the old Office formats – and of a `.docx` with a password. */
const OLE_MAGIC = [0xd0, 0xcf, 0x11, 0xe0] as const;
/** New Office formats; in an OLE container they are encrypted. */
const ZIP_BASED = new Set(['docx', 'docm', 'dotx', 'odt', 'ott']);
const LEGACY_WORD = new Set(['doc', 'dot']);
const HTML = new Set(['html', 'htm', 'xhtml']);

const DOCX_BODY = 'word/document.xml';
const ODF_BODY = 'content.xml';
const ODF_MANIFEST = 'META-INF/manifest.xml';

/**
 * Dropped files → the text for the teleprompter. Everything happens in the page (File API);
 * Rust never sees a path.
 *
 * What a file is, its content decides (the first bytes), not its name: a `.doc` that really is
 * RTF or a `.txt` that is a PDF reads all the same.
 */
@Injectable({ providedIn: 'root' })
export class TextImporter {
  private readonly pdf = inject(PdfReader);

  /**
   * The text of the files, one after the other with an empty line between them. Rejects with an
   * `ImportError` that names the file; then nothing of the drop is used.
   */
  async read(files: readonly File[]): Promise<string> {
    const texts: string[] = [];
    let chars = 0;
    for (const file of files) {
      const text = await this.readFile(file, MAX_TEXT_CHARS - chars);
      chars += text.length;
      if (chars > MAX_TEXT_CHARS) {
        throw new ImportError('tooLong', file.name);
      }
      texts.push(text);
    }
    return texts.join('\n\n');
  }

  private async readFile(file: File, maxChars: number): Promise<string> {
    if (file.size > MAX_FILE_BYTES) {
      throw new ImportError('tooLarge', file.name);
    }
    let bytes: Uint8Array;
    try {
      bytes = new Uint8Array(await file.arrayBuffer());
    } catch {
      throw new ImportError('unsupported', file.name); // a folder
    }
    try {
      // pdf.js moves the bytes to its worker: ask what the file is before they are gone
      const isPdf = startsWith(bytes, PDF_MAGIC);
      const text = tidyText(await this.extract(bytes, extension(file.name), file.type, maxChars));
      if (text === '') {
        throw new ImportError(isPdf ? 'scanned' : 'empty');
      }
      return text;
    } catch (err) {
      throw new ImportError(err instanceof ImportError ? err.reason : 'broken', file.name);
    }
  }

  private async extract(
    bytes: Uint8Array,
    ext: string,
    mimeType: string,
    maxChars: number,
  ): Promise<string> {
    if (startsWith(bytes, PDF_MAGIC)) {
      return pdfToText(await this.pdf.read(bytes, maxChars));
    }
    if (startsWith(bytes, ZIP_MAGIC)) {
      return officeText(bytes);
    }
    if (startsWith(bytes, OLE_MAGIC)) {
      throw new ImportError(
        LEGACY_WORD.has(ext) ? 'legacyDoc' : ZIP_BASED.has(ext) ? 'protected' : 'unsupported',
      );
    }
    if (startsWith(bytes, RTF_MAGIC)) {
      return rtfToText(bytes);
    }
    const text = decodeText(bytes);
    if (text === null) {
      throw new ImportError('unsupported');
    }
    return HTML.has(ext) || mimeType === 'text/html' || looksLikeHtml(text)
      ? htmlToText(text)
      : text;
  }
}

/** `.docx` and `.odt` are ZIP archives; which one it is, the files inside tell. */
function officeText(bytes: Uint8Array): string {
  const { entries } = readZip(bytes, [DOCX_BODY, ODF_BODY, ODF_MANIFEST]);
  const utf8 = (name: string): string | null => {
    const entry = entries.get(name);
    return entry ? new TextDecoder('utf-8').decode(entry) : null;
  };

  const docx = utf8(DOCX_BODY);
  if (docx !== null) {
    return docxToText(docx);
  }
  const odf = utf8(ODF_BODY);
  if (odf !== null) {
    if (utf8(ODF_MANIFEST)?.includes('encryption-data')) {
      throw new ImportError('protected');
    }
    return odtToText(odf);
  }
  throw new ImportError('unsupported'); // some other archive: .xlsx, .pages, .zip …
}

function extension(fileName: string): string {
  const dot = fileName.lastIndexOf('.');
  return dot < 0 ? '' : fileName.slice(dot + 1).toLowerCase();
}
