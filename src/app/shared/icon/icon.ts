import { ChangeDetectionStrategy, Component, input } from '@angular/core';

export type IconName = 'play' | 'pause' | 'back' | 'top' | 'minus' | 'plus';

/** The few icons of the app, drawn inline (no icon font, no network). Decorative only. */
@Component({
  selector: 'app-icon',
  template: `
    <svg viewBox="0 0 16 16" aria-hidden="true" focusable="false">
      @switch (name()) {
        @case ('play') {
          <path d="M4 2.2v11.6L13.5 8z" fill="currentColor" />
        }
        @case ('pause') {
          <path d="M3.5 2.5h3.2v11H3.5zM9.3 2.5h3.2v11H9.3z" fill="currentColor" />
        }
        @case ('back') {
          <path
            d="M3.2 8a4.8 4.8 0 1 0 1.6-3.6M2.6 2.2v3h3"
            fill="none"
            stroke="currentColor"
            stroke-width="1.6"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
        }
        @case ('top') {
          <path
            d="M3 2.8h10M8 13.4V5.8M4.6 9 8 5.6 11.4 9"
            fill="none"
            stroke="currentColor"
            stroke-width="1.6"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
        }
        @case ('minus') {
          <path d="M3.5 8h9" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" />
        }
        @case ('plus') {
          <path
            d="M3.5 8h9M8 3.5v9"
            stroke="currentColor"
            stroke-width="1.8"
            stroke-linecap="round"
          />
        }
      }
    </svg>
  `,
  styles: `
    :host {
      display: inline-flex;
      width: 1em;
      height: 1em;
      flex: none;
    }
    svg {
      width: 100%;
      height: 100%;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Icon {
  readonly name = input.required<IconName>();
}
