import { Injectable } from '@angular/core';

/** The font of the running text – one source for the measuring here and the CSS of the view. */
export const PROMPTER_FONT_FAMILY =
  "system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif";
export const PROMPTER_FONT_WEIGHT = 700;

/** Average width of a character of the bold system font, used where nothing can be measured. */
const FALLBACK_CHAR_EMS = 0.56;
/** Measured at a large size, so rounding to pixels does not matter. */
const PROBE_PX = 100;
const CACHE_LIMIT = 50_000;

/** Measures text in the font of the prompter. Root default = the DOM; tests use a fake. */
@Injectable({ providedIn: 'root', useFactory: () => new DomTextMeasurer() })
export abstract class TextMeasurer {
  /** Width in em. */
  abstract width(text: string): number;
}

/**
 * Measures with a hidden element instead of a canvas: the element resolves the font exactly
 * like the text on screen does (a canvas does not everywhere, e.g. for `system-ui`).
 */
@Injectable()
export class DomTextMeasurer extends TextMeasurer {
  private probe: HTMLElement | null = null;
  /** Words repeat and the text is wrapped again on every keystroke: measure each piece once. */
  private readonly cache = new Map<string, number>();

  width(text: string): number {
    if (text === '') {
      return 0;
    }
    const known = this.cache.get(text);
    if (known !== undefined) {
      return known;
    }
    const probe = (this.probe ??= createProbe());
    probe.textContent = text;
    const px = probe.getBoundingClientRect().width;
    if (px <= 0) {
      // no layout (tests in jsdom, a window that is not rendered yet): estimate, do not remember
      return [...text].length * FALLBACK_CHAR_EMS;
    }
    if (this.cache.size >= CACHE_LIMIT) {
      this.cache.clear();
    }
    const ems = px / PROBE_PX;
    this.cache.set(text, ems);
    return ems;
  }
}

function createProbe(): HTMLElement {
  const probe = document.createElement('span');
  probe.setAttribute('aria-hidden', 'true');
  Object.assign(probe.style, {
    position: 'absolute',
    left: '-99999px',
    top: '0',
    visibility: 'hidden',
    whiteSpace: 'pre',
    fontFamily: PROMPTER_FONT_FAMILY,
    fontWeight: String(PROMPTER_FONT_WEIGHT),
    fontSize: `${PROBE_PX}px`,
  });
  document.body.appendChild(probe);
  return probe;
}
