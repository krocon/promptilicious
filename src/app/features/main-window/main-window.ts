import { DOCUMENT } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  signal,
} from '@angular/core';
import { commandForKey } from '../../core/prompter/keyboard';
import {
  FONT_SCALE_MAX,
  FONT_SCALE_MIN,
  FONT_SCALE_STEP,
  TEMPO_MAX,
  TEMPO_MIN,
} from '../../core/prompter/prompter.models';
import { PrompterStore } from '../../core/prompter/prompter.store';
import { SettingsStorage } from '../../core/settings/settings-storage';
import { TEXTS } from '../../core/texts/texts';
import { WindowApi } from '../../core/window/window-api';
import { formatDuration } from '../../shared/format';
import { Icon } from '../../shared/icon/icon';
import { PrompterView } from '../prompter-view/prompter-view';

const STORAGE_KEY = 'main.view';

/** The switches of this window that survive a restart. */
interface MainViewSettings {
  readonly editorOpen: boolean;
  readonly flipVertical: boolean;
  readonly flipHorizontal: boolean;
  readonly translucent: boolean;
}

/**
 * The main window: bar with the buttons, the text field, the running text, the sliders.
 * It floats above all other windows (Rust: `alwaysOnTop`) and can turn see-through.
 */
@Component({
  selector: 'app-main-window',
  imports: [PrompterView, Icon],
  templateUrl: './main-window.html',
  styleUrl: './main-window.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class.overlay-titlebar]': 'windows.overlayTitlebar',
    '(document:keydown)': 'onKeydown($event)',
  },
})
export class MainWindow {
  protected readonly store = inject(PrompterStore);
  protected readonly windows = inject(WindowApi);
  private readonly storage = inject(SettingsStorage);
  private readonly document = inject(DOCUMENT);

  protected readonly texts = TEXTS;
  protected readonly tempoMin = TEMPO_MIN;
  protected readonly tempoMax = TEMPO_MAX;
  protected readonly fontMin = Math.round(FONT_SCALE_MIN * 100);
  protected readonly fontMax = Math.round(FONT_SCALE_MAX * 100);
  protected readonly fontStep = Math.round(FONT_SCALE_STEP * 100);

  private readonly stored = this.storage.read<Partial<MainViewSettings>>(STORAGE_KEY);
  protected readonly editorOpen = signal(this.stored?.editorOpen !== false);
  protected readonly flipVertical = signal(this.stored?.flipVertical === true);
  protected readonly flipHorizontal = signal(this.stored?.flipHorizontal === true);
  protected readonly translucent = signal(this.stored?.translucent === true);

  /** Global shortcuts another program holds (the hint names them). */
  protected readonly failedShortcuts = signal<readonly string[]>([]);

  protected readonly fontPercent = computed(() => Math.round(this.store.fontScale() * 100));
  protected readonly remaining = computed(() => formatDuration(this.store.remainingMs()));
  protected readonly wordsPerLine = computed(() => Math.round(this.store.wordsPerLine()));
  protected readonly wordsPerMinute = computed(() => Math.round(this.store.wordsPerMinute()));

  constructor() {
    effect(() => {
      const settings: MainViewSettings = {
        editorOpen: this.editorOpen(),
        flipVertical: this.flipVertical(),
        flipHorizontal: this.flipHorizontal(),
        translucent: this.translucent(),
      };
      this.storage.write(STORAGE_KEY, settings);
    });

    // the background colour lives on <body>, so the switch is a class on the root element
    effect(() => {
      this.document.documentElement.classList.toggle(
        'translucent',
        this.windows.native && this.translucent(),
      );
    });

    this.windows
      .failedShortcuts()
      .then((failed) => this.failedShortcuts.set(failed))
      .catch((err) => console.error('shortcuts: status not available', err));
  }

  protected toggle(): void {
    this.store.dispatch({ type: 'toggle' });
  }

  protected jumpBack(): void {
    this.store.dispatch({ type: 'jumpBack' });
  }

  protected restart(): void {
    this.store.dispatch({ type: 'restart' });
  }

  protected onText(event: Event): void {
    this.store.dispatch({ type: 'setText', text: (event.target as HTMLTextAreaElement).value });
  }

  protected onTempo(event: Event): void {
    this.store.dispatch({
      type: 'setTempo',
      tempo: (event.target as HTMLInputElement).valueAsNumber,
    });
  }

  protected onFontSize(event: Event): void {
    this.store.dispatch({
      type: 'setFontScale',
      fontScale: (event.target as HTMLInputElement).valueAsNumber / 100,
    });
  }

  protected openMirror(): void {
    this.windows.openMirror().catch((err) => console.error('second window: could not open', err));
  }

  protected onKeydown(event: KeyboardEvent): void {
    const command = commandForKey(event);
    if (command) {
      event.preventDefault();
      this.store.dispatch(command);
    }
  }
}
