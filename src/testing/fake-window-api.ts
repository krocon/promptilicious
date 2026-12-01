import { WindowApi } from '../app/core/window/window-api';

export class FakeWindowApi extends WindowApi {
  native = false;
  overlayTitlebar = false;
  failed: readonly string[] = [];
  mirrorOpened = 0;
  fullscreenToggled = 0;

  async openMirror(): Promise<void> {
    this.mirrorOpened++;
  }

  async toggleFullscreen(): Promise<void> {
    this.fullscreenToggled++;
  }

  async failedShortcuts(): Promise<readonly string[]> {
    return this.failed;
  }
}
