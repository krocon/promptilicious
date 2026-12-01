// fflate: a .docx/.odt is a ZIP archive. The webviews of older systems (macOS 12, WebKitGTK)
// have no `DecompressionStream('deflate-raw')`, so the app brings a small unpacker (no
// dependencies of its own; only `unzipSync` ends up in the bundle).
import { unzipSync } from 'fflate';
import { ImportError, MAX_XML_BYTES } from './import.models';

export const ZIP_MAGIC = [0x50, 0x4b, 0x03, 0x04] as const;

export interface ZipContent {
  /** Every file in the archive – tells what kind of document it is. */
  readonly names: readonly string[];
  /** The unpacked files that were asked for and exist. */
  readonly entries: ReadonlyMap<string, Uint8Array>;
}

/**
 * Unpacks only the `wanted` files. Synchronous on purpose: the asynchronous variant of fflate
 * starts workers from blob URLs, which the CSP of the app forbids – and the XML of a text
 * document unpacks in a few milliseconds.
 */
export function readZip(bytes: Uint8Array, wanted: readonly string[]): ZipContent {
  const names: string[] = [];
  let tooLarge = false;
  let unpacked: Record<string, Uint8Array>;
  try {
    unpacked = unzipSync(bytes, {
      filter: (file) => {
        names.push(file.name);
        if (!wanted.includes(file.name)) {
          return false;
        }
        if (file.originalSize > MAX_XML_BYTES) {
          tooLarge = true;
          return false;
        }
        return true;
      },
    });
  } catch {
    throw new ImportError('broken');
  }
  if (tooLarge) {
    throw new ImportError('tooLarge');
  }
  return { names, entries: new Map(Object.entries(unpacked)) };
}
