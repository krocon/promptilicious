import { ImportError, ImportFailure } from '../app/core/import/import.models';
import { PdfPage } from '../app/core/import/pdf-layout';
import { PdfReader } from '../app/core/import/pdf-reader';

/** pdf.js needs a real browser (a worker); tests say what it would read from the file. */
export class FakePdfReader extends PdfReader {
  pages: readonly PdfPage[] = [];
  /** The file cannot be read for this reason. */
  failure: ImportFailure | null = null;
  /** Each call: how many bytes it got and the limit. */
  readonly calls: { readonly bytes: number; readonly maxChars: number }[] = [];

  async read(bytes: Uint8Array, maxChars: number): Promise<readonly PdfPage[]> {
    this.calls.push({ bytes: bytes.length, maxChars });
    // like pdf.js: the bytes move to its worker, the caller is left with an empty array
    structuredClone(bytes.buffer, { transfer: [bytes.buffer as ArrayBuffer] });
    if (this.failure) {
      throw new ImportError(this.failure);
    }
    return this.pages;
  }
}
