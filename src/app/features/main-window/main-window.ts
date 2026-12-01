import { DOCUMENT } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  signal,
} from '@angular/core';
import { carriesFiles } from '../../core/import/file-drag';
import { ImportError } from '../../core/import/import.models';
import { TextImporter } from '../../core/import/text-importer';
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
 *
 * A file dropped anywhere on the window (or picked with "Datei öffnen") becomes the text.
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
    '(document:dragenter)': 'onDragEnter($event)',
    '(document:dragover)': 'onDragOver($event)',
    '(document:dragleave)': 'onDragLeave($event)',
    '(document:drop)': 'onDrop($event)',
  },
})
export class MainWindow {
  protected readonly store = inject(PrompterStore);
  protected readonly windows = inject(WindowApi);
  private readonly storage = inject(SettingsStorage);
  private readonly importer = inject(TextImporter);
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

  /** A file is held over the window: show where to drop it. */
  protected readonly dropTarget = signal(false);
  /** Names of the files being read right now. */
  protected readonly importing = signal<string | null>(null);
  /** Why the last file did not become the text. */
  protected readonly importError = signal<string | null>(null);
  /** `dragenter`/`dragleave` come for every element the pointer crosses: count them. */
  private dragDepth = 0;
  /** Only the latest drop counts if two are read at the same time. */
  private importRun = 0;

  /** Global shortcuts another program holds (the hint names them). */
  protected readonly failedShortcuts = signal<readonly string[]>([]);

  protected readonly hasText = computed(() => this.store.text() !== '');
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

  /** An empty script: like a loaded one, it starts at the beginning and waits. */
  protected clearText(): void {
    this.importError.set(null);
    this.store.dispatch({ type: 'loadText', text: '' });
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

  protected onDragEnter(event: DragEvent): void {
    if (carriesFiles(event)) {
      event.preventDefault();
      this.dragDepth++;
      this.dropTarget.set(true);
    }
  }

  /** Without this the webview would not take the drop but open the file in place of the app. */
  protected onDragOver(event: DragEvent): void {
    if (carriesFiles(event)) {
      event.preventDefault();
      if (event.dataTransfer) {
        event.dataTransfer.dropEffect = 'copy';
      }
    }
  }

  protected onDragLeave(event: DragEvent): void {
    if (carriesFiles(event)) {
      this.dragDepth = Math.max(0, this.dragDepth - 1);
      this.dropTarget.set(this.dragDepth > 0);
    }
  }

  /** Text dragged into the text field is none of our business – only files are. */
  protected onDrop(event: DragEvent): void {
    if (!carriesFiles(event)) {
      return;
    }
    event.preventDefault();
    this.dragDepth = 0;
    this.dropTarget.set(false);
    void this.importFiles(Array.from(event.dataTransfer?.files ?? []));
  }

  /** The keyboard's way to the same thing: the file dialog of the system. */
  protected onFilesChosen(event: Event): void {
    const input = event.target as HTMLInputElement;
    const files = Array.from(input.files ?? []);
    input.value = ''; // the same file can be chosen again
    void this.importFiles(files);
  }

  /** The files become the new script; if one cannot be read, the old text stays. */
  private async importFiles(files: readonly File[]): Promise<void> {
    if (files.length === 0) {
      return;
    }
    const run = ++this.importRun;
    this.importError.set(null);
    this.importing.set(files.map((file) => file.name).join(', '));
    try {
      const text = await this.importer.read(files);
      if (run === this.importRun) {
        this.store.dispatch({ type: 'loadText', text });
      }
    } catch (err) {
      if (run === this.importRun) {
        const failure = err instanceof ImportError ? err : new ImportError('broken', files[0].name);
        this.importError.set(this.texts.importFailed[failure.reason](failure.fileName));
      }
    } finally {
      if (run === this.importRun) {
        this.importing.set(null);
      }
    }
  }

  protected onKeydown(event: KeyboardEvent): void {
    const command = commandForKey(event);
    if (command) {
      event.preventDefault();
      this.store.dispatch(command);
    }
  }
}
