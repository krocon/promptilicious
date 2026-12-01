import { Injectable } from '@angular/core';
import { ImportError } from './import.models';
import { PdfPage, PdfTextItem } from './pdf-layout';

export const PDF_MAGIC = [0x25, 0x50, 0x44, 0x46, 0x2d] as const; // %PDF-

/**
 * Where the worker of pdf.js is served from (`angular.json` copies it there). A file of the app
 * itself, so the CSP of the app (`script-src 'self'`) lets it run.
 */
const WORKER_PATH = 'pdfjs/pdf.worker.min.mjs';

/**
 * Gets the pieces of text out of a PDF, page by page; `pdfToText` makes running text of them.
 * A facade like `WindowApi`: the root default is pdf.js, tests use `FakePdfReader`.
 */
@Injectable({ providedIn: 'root', useFactory: () => new PdfJsReader() })
export abstract class PdfReader {
  /**
   * Rejects with an `ImportError`: `protected`, `broken`, or `tooLong` as soon as the pages hold
   * more than `maxChars` characters (the rest of a book is not read at all).
   */
  abstract read(bytes: Uint8Array, maxChars: number): Promise<readonly PdfPage[]>;
}

/**
 * pdf.js (`pdfjs-dist`): reading text out of a PDF needs a full PDF parser (compressed streams,
 * fonts with their own character maps) – nothing to write by hand. The library is large, so it
 * is loaded with the first PDF, not with the app; parsing runs in its worker, the running text
 * stays smooth meanwhile.
 *
 * The `legacy` build, because the webview of an older system (macOS 12, WebKitGTK) lacks
 * JavaScript features the modern build takes for granted.
 */
@Injectable()
export class PdfJsReader extends PdfReader {
  async read(bytes: Uint8Array, maxChars: number): Promise<readonly PdfPage[]> {
    const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
    if (!pdfjs.GlobalWorkerOptions.workerSrc) {
      pdfjs.GlobalWorkerOptions.workerSrc = new URL(WORKER_PATH, document.baseURI).href;
    }
    // Only the text is wanted: no fonts in the page, no image decoders, and nothing fetched –
    // the CSP allows no requests (`connect-src`). Predefined character maps (`cMapUrl`, needed
    // by some Chinese/Japanese/Korean files) are therefore not available.
    const task = pdfjs.getDocument({
      data: bytes,
      disableFontFace: true,
      useSystemFonts: false,
      useWorkerFetch: false,
      useWasm: false,
      isOffscreenCanvasSupported: false,
      isImageDecoderSupported: false,
      verbosity: pdfjs.VerbosityLevel.ERRORS,
    });
    try {
      const doc = await task.promise;
      const pages: PdfPage[] = [];
      let chars = 0;
      for (let number = 1; number <= doc.numPages; number++) {
        const page = await doc.getPage(number);
        const viewport = page.getViewport({ scale: 1 });
        const content = await page.getTextContent();
        const items: PdfTextItem[] = [];
        for (const item of content.items) {
          if (!('str' in item)) {
            continue;
          }
          // into the coordinates of the page as it is shown: origin top left, page rotation applied
          const [a, b, c, d, x, y] = pdfjs.Util.transform(viewport.transform, item.transform);
          if (Math.abs(b) > 0.3 * Math.abs(a)) {
            continue; // turned text: a watermark across the page, a label along the margin
          }
          items.push({
            text: item.str,
            x,
            y,
            width: item.width,
            height: Math.hypot(c, d) || item.height,
          });
          chars += item.str.length;
        }
        pages.push({ height: viewport.height, items });
        page.cleanup();
        if (chars > maxChars) {
          throw new ImportError('tooLong');
        }
      }
      return pages;
    } catch (err) {
      if (err instanceof ImportError) {
        throw err;
      }
      const name = err instanceof Error ? err.name : '';
      throw new ImportError(name === 'PasswordException' ? 'protected' : 'broken');
    } finally {
      await task.destroy().catch(() => undefined);
    }
  }
}
