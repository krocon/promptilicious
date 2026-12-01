import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { WINDOW_ROLE } from './core/window/window-role';
import { MainWindow } from './features/main-window/main-window';
import { MirrorWindow } from './features/mirror-window/mirror-window';

/** Both windows load the same app; the role of the window decides what it shows. */
@Component({
  selector: 'app-root',
  imports: [MainWindow, MirrorWindow],
  template: `
    @if (role === 'mirror') {
      <app-mirror-window />
    } @else {
      <app-main-window />
    }
  `,
  styles: `
    :host {
      display: block;
      height: 100%;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class App {
  protected readonly role = inject(WINDOW_ROLE);
}
