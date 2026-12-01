import { vi } from 'vitest';

/** jsdom has no layout: a `ResizeObserver` that never fires is enough to render a view. */
export function stubResizeObserver(): void {
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe(): void {
        /* no layout in jsdom */
      }
      disconnect(): void {
        /* nothing to release */
      }
    },
  );
}
