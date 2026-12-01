import { Injectable } from '@angular/core';
import { invoke, isTauri } from '@tauri-apps/api/core';
import { MIRROR_QUERY } from './window-role';

/**
 * Facade for everything the windows need from the OS (Rust `windows.rs`, `shortcuts.rs`).
 * Components never call `invoke()` themselves. Root default: Tauri in the app, plain browser
 * windows otherwise (`pnpm start`).
 */
@Injectable({
  providedIn: 'root',
  useFactory: () => (isTauri() ? new TauriWindowApi() : new BrowserWindowApi()),
})
export abstract class WindowApi {
  /** The installed app: always on top, see-through background, global shortcuts. */
  abstract readonly native: boolean;
  /** macOS: the window buttons sit on top of the page, the bar leaves room for them. */
  abstract readonly overlayTitlebar: boolean;
  /** Opens the second window or brings it to the front. */
  abstract openMirror(): Promise<void>;
  /** Full screen on/off for the window that calls. */
  abstract toggleFullscreen(): Promise<void>;
  /** Global shortcuts the OS refused (taken by another program), as readable names. */
  abstract failedShortcuts(): Promise<readonly string[]>;
}

@Injectable()
export class TauriWindowApi extends WindowApi {
  readonly native = true;
  readonly overlayTitlebar = /Mac/i.test(navigator.userAgent);

  openMirror(): Promise<void> {
    return invoke<void>('open_mirror_window');
  }

  toggleFullscreen(): Promise<void> {
    return invoke<void>('toggle_fullscreen');
  }

  failedShortcuts(): Promise<readonly string[]> {
    return invoke<string[]>('failed_shortcuts');
  }
}

@Injectable()
export class BrowserWindowApi extends WindowApi {
  readonly native = false;
  readonly overlayTitlebar = false;

  async openMirror(): Promise<void> {
    window.open(`?${MIRROR_QUERY}`, 'promptilicious-mirror', 'popup,width=960,height=540');
  }

  async toggleFullscreen(): Promise<void> {
    if (document.fullscreenElement) {
      await document.exitFullscreen();
    } else {
      await document.documentElement.requestFullscreen();
    }
  }

  async failedShortcuts(): Promise<readonly string[]> {
    return [];
  }
}
