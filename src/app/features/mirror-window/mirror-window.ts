import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  effect,
  inject,
  signal,
} from '@angular/core';
import { commandForKey } from '../../core/prompter/keyboard';
import { PrompterStore } from '../../core/prompter/prompter.store';
import { SettingsStorage } from '../../core/settings/settings-storage';
import { TEXTS } from '../../core/texts/texts';
import { WindowApi } from '../../core/window/window-api';
import { formatDuration } from '../../shared/format';
import { Icon } from '../../shared/icon/icon';
import { PrompterView } from '../prompter-view/prompter-view';

const STORAGE_KEY = 'mirror.view';
/** The bar disappears after this long without mouse or keyboard. */
const BAR_TIMEOUT_MS = 3000;

/**
 * The second window, meant for another screen: only the text with the reading line, on request
 * mirrored. Its bar fades out after a few seconds. Whoever sits here can steer along – pause,
 * jump back, change the tempo, scroll with the wheel; every command goes to the main window.
 */
@Component({
  selector: 'app-mirror-window',
  imports: [PrompterView, Icon],
  templateUrl: './mirror-window.html',
  styleUrl: './mirror-window.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class.idle]': '!barVisible()',
    '(document:keydown)': 'onKeydown($event)',
    '(document:pointermove)': 'wake()',
    '(document:pointerdown)': 'wake()',
  },
})
export class MirrorWindow {
  protected readonly store = inject(PrompterStore);
  private readonly windows = inject(WindowApi);
  private readonly storage = inject(SettingsStorage);

  protected readonly texts = TEXTS;
  protected readonly mirrored = signal(
    this.storage.read<{ mirrored?: boolean }>(STORAGE_KEY)?.mirrored === true,
  );
  protected readonly barVisible = signal(true);
  protected readonly remaining = computed(() => formatDuration(this.store.remainingMs()));

  private hideTimer: ReturnType<typeof setTimeout> | undefined;
  private pointerOnBar = false;

  constructor() {
    effect(() => this.storage.write(STORAGE_KEY, { mirrored: this.mirrored() }));
    this.wake();
    inject(DestroyRef).onDestroy(() => clearTimeout(this.hideTimer));
  }

  protected toggle(): void {
    this.store.dispatch({ type: 'toggle' });
  }

  protected jumpBack(): void {
    this.store.dispatch({ type: 'jumpBack' });
  }

  protected nudgeTempo(steps: number): void {
    this.store.dispatch({ type: 'nudgeTempo', steps });
  }

  protected toggleFullscreen(): void {
    this.windows.toggleFullscreen().catch((err) => console.error('full screen failed', err));
  }

  protected setPointerOnBar(on: boolean): void {
    this.pointerOnBar = on;
    this.wake();
  }

  /** Shows the bar and starts the countdown to hide it again. */
  protected wake(): void {
    this.barVisible.set(true);
    clearTimeout(this.hideTimer);
    this.hideTimer = setTimeout(() => {
      if (!this.pointerOnBar) {
        this.barVisible.set(false);
      }
    }, BAR_TIMEOUT_MS);
  }

  protected onKeydown(event: KeyboardEvent): void {
    this.wake();
    const command = commandForKey(event);
    if (command) {
      event.preventDefault();
      this.store.dispatch(command);
      return;
    }
    if (event.altKey || event.ctrlKey || event.metaKey) {
      return;
    }
    switch (event.key.toLowerCase()) {
      case 'm':
        this.mirrored.set(!this.mirrored());
        break;
      case 'f':
        this.toggleFullscreen();
        break;
    }
  }
}
