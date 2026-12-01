import {
  afterNextRender,
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { positionAt } from '../../core/prompter/prompter-reducer';
import { PrompterStore } from '../../core/prompter/prompter.store';
import { PROMPTER_FONT_FAMILY, PROMPTER_FONT_WEIGHT } from '../../core/prompter/text-measurer';

/** Line height as a multiple of the font size (also in the CSS through `--line-height`). */
const LINE_HEIGHT = 1.3;
/** Share of the width the text may use; the rest is margin (and room for rounding). */
const TEXT_WIDTH = 0.9;
/** A wide, flat window shrinks the font until this many lines fit. */
const MIN_VISIBLE_LINES = 4;
/** Where the reading line sits, from the top. */
const READING_LINE = 0.5;

/**
 * The running text with the reading line – the same component in both windows.
 *
 * The font size follows the window: a line is `store.lineEms()` em wide, so the size is the
 * width divided by that. The lines themselves come from the store, already broken. Scrolling
 * writes the transform straight to the element in a `requestAnimationFrame` loop that only
 * runs while the text moves; the position is computed from the clock (`positionAt`), never
 * counted up per frame.
 */
@Component({
  selector: 'app-prompter-view',
  templateUrl: './prompter-view.html',
  styleUrl: './prompter-view.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    role: 'region',
    '[attr.aria-label]': 'label()',
    '[style.--prompter-font]': 'fontFamily',
    '[style.--prompter-weight]': 'fontWeight',
    '[style.--line-height]': 'lineHeight',
    '(wheel)': 'onWheel($event)',
  },
})
export class PrompterView {
  protected readonly store = inject(PrompterStore);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  /**
   * Flip top and bottom: what a screen needs that lies under the glass of a teleprompter with
   * its lower edge towards the speaker – the glass turns far/near into down/up and leaves left
   * and right alone. The text then runs downwards on the screen and upwards in the glass.
   */
  readonly flipVertical = input(false);
  /**
   * Flip left and right: for a screen that lies the other way round (upper edge towards the
   * speaker), or a mirror beside the camera. Both together turn the picture by 180°.
   */
  readonly flipHorizontal = input(false);
  readonly label = input.required<string>();
  /** Shown instead of the text while there is none. */
  readonly emptyHint = input('');

  protected readonly fontFamily = PROMPTER_FONT_FAMILY;
  protected readonly fontWeight = PROMPTER_FONT_WEIGHT;
  protected readonly lineHeight = LINE_HEIGHT;

  private readonly scroller = viewChild.required<ElementRef<HTMLElement>>('scroller');
  private readonly bar = viewChild.required<ElementRef<HTMLElement>>('bar');

  private readonly size = signal({ width: 0, height: 0 });

  protected readonly fontSize = computed(() => {
    const { width, height } = this.size();
    const byWidth = (width * TEXT_WIDTH) / this.store.lineEms();
    const byHeight = height / (LINE_HEIGHT * MIN_VISIBLE_LINES);
    return Math.max(0, Math.min(byWidth, byHeight));
  });
  /** The column of text is centred; all lines start at the same left edge. */
  protected readonly padding = computed(() =>
    Math.max(0, (this.size().width - this.fontSize() * this.store.lineEms()) / 2),
  );

  private pendingWheel = 0;
  private wheelFrame = 0;

  constructor() {
    const destroyRef = inject(DestroyRef);

    afterNextRender(() => {
      const element = this.host.nativeElement;
      const measure = () =>
        this.size.set({ width: element.clientWidth, height: element.clientHeight });
      measure();
      const observer = new ResizeObserver(measure);
      observer.observe(element);
      destroyRef.onDestroy(() => observer.disconnect());
    });

    afterRenderEffect((onCleanup) => {
      let frame = 0;
      const loop = () => {
        // `paint` reads the signals: on the first (synchronous) call that makes them
        // dependencies of this effect, so any change restarts the loop
        if (this.paint()) {
          frame = requestAnimationFrame(loop);
        }
      };
      loop();
      onCleanup(() => cancelAnimationFrame(frame));
    });

    destroyRef.onDestroy(() => cancelAnimationFrame(this.wheelFrame));
  }

  /** The wheel scrolls by hand – in the second window too, the main window follows. */
  protected onWheel(event: WheelEvent): void {
    const lineHeightPx = this.fontSize() * LINE_HEIGHT;
    if (lineHeightPx <= 0 || event.deltaY === 0) {
      return;
    }
    event.preventDefault();
    this.pendingWheel +=
      event.deltaMode === WheelEvent.DOM_DELTA_PIXEL ? event.deltaY / lineHeightPx : event.deltaY;
    // one command per frame, however many wheel events a trackpad sends
    if (this.wheelFrame === 0) {
      this.wheelFrame = requestAnimationFrame(() => {
        this.wheelFrame = 0;
        const lines = this.pendingWheel;
        this.pendingWheel = 0;
        this.store.dispatch({ type: 'scrollBy', lines });
      });
    }
  }

  /** Moves text and progress bar to where they belong now; true while the text is moving. */
  private paint(): boolean {
    const state = this.store.state();
    const total = this.store.totalLines();
    const { height } = this.size();
    const lineHeightPx = this.fontSize() * LINE_HEIGHT;
    const position = positionAt(state, Date.now(), total);

    // whole device pixels keep the letters sharp
    const ratio = window.devicePixelRatio || 1;
    const y = Math.round((height * READING_LINE - position * lineHeightPx) * ratio) / ratio;
    this.scroller().nativeElement.style.transform = `translate3d(0, ${y}px, 0)`;
    this.bar().nativeElement.style.transform = `scaleX(${total > 0 ? position / total : 0})`;

    return state.playing && position < total;
  }
}
