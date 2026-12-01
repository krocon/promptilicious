import { ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PdfPage } from '../../core/import/pdf-layout';
import { PrompterStore } from '../../core/prompter/prompter.store';
import { stubResizeObserver } from '../../../testing/dom-stubs';
import {
  bytesOf,
  SPEECH_DOCX,
  SPEECH_PARAGRAPHS,
  SPEECH_PDF_PAGES,
} from '../../../testing/fixtures/sample-files';
import { createWindowFakes, provideWindow, WindowFakes } from '../../../testing/prompter-harness';
import { MainWindow } from './main-window';

describe('MainWindow', () => {
  let fakes: WindowFakes;
  let fixture: ComponentFixture<MainWindow>;
  let element: HTMLElement;

  async function create(): Promise<void> {
    TestBed.configureTestingModule({ providers: provideWindow('main', fakes) });
    fixture = TestBed.createComponent(MainWindow);
    element = fixture.nativeElement;
    await fixture.whenStable();
  }

  const button = (name: string) =>
    [...element.querySelectorAll('button')].find((b) => b.textContent.trim() === name);
  const store = () => TestBed.inject(PrompterStore);

  async function type(text: string): Promise<void> {
    const textarea = element.querySelector('textarea')!;
    textarea.value = text;
    textarea.dispatchEvent(new Event('input'));
    await fixture.whenStable();
  }

  /** A drag event as the browser sends it for files from the Finder – or for dragged text. */
  function drag(type: string, files: File[] | null, target: EventTarget = document.body) {
    const event = new Event(type, { bubbles: true, cancelable: true });
    const dataTransfer = files
      ? { types: ['Files'], files, dropEffect: 'none' }
      : { types: ['text/plain'], files: [], dropEffect: 'none' };
    Object.defineProperty(event, 'dataTransfer', { value: dataTransfer });
    target.dispatchEvent(event);
    return { event, dataTransfer };
  }

  /** Drops the files and waits until they are read (or refused). */
  async function drop(...files: File[]): Promise<void> {
    drag('drop', files);
    await settled();
  }

  async function settled(): Promise<void> {
    await fixture.whenStable();
    await vi.waitFor(() => expect(element.querySelector('.notice[role="status"]')).toBeNull());
    await fixture.whenStable();
  }

  const textFile = (name: string, text: string) => new File([text], name);
  const lines = () => [...element.querySelectorAll('.line')].map((line) => line.textContent);
  const errorNotice = () => element.querySelector('.notice.error');

  beforeEach(() => {
    stubResizeObserver();
    fakes = createWindowFakes();
  });

  afterEach(() => {
    document.documentElement.classList.remove('translucent');
    vi.unstubAllGlobals();
  });

  it('pasted text becomes the running text', async () => {
    await create();
    expect(element.querySelector('.empty')).not.toBeNull();

    await type('Hallo und herzlich willkommen');
    expect(store().text()).toBe('Hallo und herzlich willkommen');
    const lines = [...element.querySelectorAll('app-prompter-view .line')];
    expect(lines.map((line) => line.textContent)).toEqual(['Hallo und herzlich willkommen']);
    expect(element.querySelector('.empty')).toBeNull();
  });

  it('"Text leeren" empties the text and stops the run; it is off while there is nothing', async () => {
    await create();
    expect(button('Text leeren')!.disabled).toBe(true);

    await type(Array.from({ length: 40 }, () => 'Wort').join(' '));
    expect(button('Text leeren')!.disabled).toBe(false);
    button('Start')!.click();
    store().dispatch({ type: 'scrollBy', lines: 3 });

    button('Text leeren')!.click();
    await fixture.whenStable();
    expect(store().text()).toBe('');
    expect(store().state()).toMatchObject({ position: 0, playing: false });
    expect(element.querySelector('textarea')!.value).toBe('');
    expect(element.querySelector('.empty')).not.toBeNull();
    expect(button('Text leeren')!.disabled).toBe(true);
  });

  it('the main button starts and pauses and says what it will do', async () => {
    await create();
    await type('Hallo und herzlich willkommen');

    button('Start')!.click();
    await fixture.whenStable();
    expect(store().state().playing).toBe(true);
    expect(button('Pause')).toBeDefined();

    button('Pause')!.click();
    await fixture.whenStable();
    expect(store().state().playing).toBe(false);
    expect(button('Start')).toBeDefined();
  });

  it('the sliders set tempo and font size', async () => {
    await create();
    const tempo = element.querySelector<HTMLInputElement>('#tempo')!;
    tempo.value = '40';
    tempo.dispatchEvent(new Event('input'));
    const font = element.querySelector<HTMLInputElement>('#font-size')!;
    font.value = '120';
    font.dispatchEvent(new Event('input'));
    await fixture.whenStable();

    expect(store().tempo()).toBe(40);
    expect(store().fontScale()).toBe(1.2);
    expect(element.querySelector('output[for="tempo"]')!.textContent).toBe('40');
    expect(element.querySelector('output[for="font-size"]')!.textContent).toBe('120 %');
  });

  it('Space starts from anywhere but the text field', async () => {
    await create();
    await type('Hallo und herzlich willkommen');

    const inField = new KeyboardEvent('keydown', { key: ' ', bubbles: true });
    element.querySelector('textarea')!.dispatchEvent(inField);
    expect(store().state().playing).toBe(false);

    document.body.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true }));
    expect(store().state().playing).toBe(true);
  });

  it('the text field can be hidden and shown again; the button says which', async () => {
    await create();
    const editor = element.querySelector<HTMLElement>('#editor')!;
    expect(editor.hidden).toBe(false);
    expect(button('Text ausblenden')!.getAttribute('aria-expanded')).toBe('true');

    button('Text ausblenden')!.click();
    await fixture.whenStable();
    expect(editor.hidden).toBe(true);
    expect(button('Text ausblenden')).toBeUndefined();
    expect(button('Text einblenden')!.getAttribute('aria-expanded')).toBe('false');

    button('Text einblenden')!.click();
    await fixture.whenStable();
    expect(editor.hidden).toBe(false);
  });

  it('hiding the text field keeps the text and is remembered', async () => {
    await create();
    await type('Hallo und herzlich willkommen');
    button('Text ausblenden')!.click();
    await fixture.whenStable();

    expect(store().text()).toBe('Hallo und herzlich willkommen');
    expect(element.querySelector('.line')!.textContent).toBe('Hallo und herzlich willkommen');
    expect(fakes.storage.read('main.view')).toMatchObject({ editorOpen: false });
  });

  it('flips top/bottom for the teleprompter glass and left/right, each on its own', async () => {
    await create();
    const stage = element.querySelector('.stage')!;

    button('Spiegeln ↕')!.click();
    await fixture.whenStable();
    expect([...stage.classList]).toEqual(['stage', 'flip-vertical']);
    expect(button('Spiegeln ↕')!.getAttribute('aria-pressed')).toBe('true');
    expect(button('Spiegeln ↔')!.getAttribute('aria-pressed')).toBe('false');

    button('Spiegeln ↔')!.click();
    await fixture.whenStable();
    expect([...stage.classList]).toEqual(['stage', 'flip-vertical', 'flip-horizontal']);

    button('Spiegeln ↕')!.click();
    await fixture.whenStable();
    expect([...stage.classList]).toEqual(['stage', 'flip-horizontal']);
    expect(fakes.storage.read('main.view')).toEqual({
      editorOpen: true,
      flipVertical: false,
      flipHorizontal: true,
      translucent: false,
    });
  });

  it('"2. Fenster" opens the second window and shows when it is connected', async () => {
    await create();
    expect(element.querySelector('.peer')).toBeNull();

    button('2. Fenster')!.click();
    expect(fakes.windows.mirrorOpened).toBe(1);

    fakes.channel.deliver({ type: 'hello' });
    await fixture.whenStable();
    expect(element.querySelector('.peer')!.textContent).toContain('2. Fenster gekoppelt');
  });

  it('in the browser there is no see-through switch and no hint at global shortcuts', async () => {
    await create();
    expect(button('Durchsicht')).toBeUndefined();
    expect(element.querySelector('.hint')!.textContent).not.toContain('⌥⇧');
  });

  it('in the app "Durchsicht" makes the window see-through', async () => {
    fakes.windows.native = true;
    await create();
    expect(document.documentElement.classList).not.toContain('translucent');

    button('Durchsicht')!.click();
    await fixture.whenStable();
    expect(document.documentElement.classList).toContain('translucent');
    expect(button('Durchsicht')!.getAttribute('aria-pressed')).toBe('true');
    expect(element.querySelector('.hint')!.textContent).toContain('⌥⇧Leertaste');

    button('Durchsicht')!.click();
    await fixture.whenStable();
    expect(document.documentElement.classList).not.toContain('translucent');
  });

  it('names the global shortcuts another program holds', async () => {
    fakes.windows.native = true;
    fakes.windows.failed = ['⌥⇧Leertaste'];
    await create();
    await fixture.whenStable();
    expect(element.querySelector('.hint.warning')!.textContent).toContain('⌥⇧Leertaste');
  });

  describe('files dropped on the window', () => {
    it('a dropped file becomes the text: from the beginning and paused', async () => {
      await create();
      await type(Array.from({ length: 40 }, () => 'Wort').join(' '));
      button('Start')!.click();
      store().dispatch({ type: 'scrollBy', lines: 3 });

      const { event } = drag('drop', [textFile('rede.txt', 'Guten Abend\r\nund willkommen')]);
      expect(event.defaultPrevented).toBe(true); // or the webview would open the file itself
      await settled();

      expect(store().text()).toBe('Guten Abend\nund willkommen');
      expect(store().state()).toMatchObject({ position: 0, playing: false });
      expect(lines()).toEqual(['Guten Abend', 'und willkommen']);
      expect(element.querySelector('textarea')!.value).toBe('Guten Abend\nund willkommen');
      expect(button('Start')).toBeDefined();
      expect(errorNotice()).toBeNull();
    });

    it('reads a Word file, also while the text field is hidden', async () => {
      await create();
      button('Text ausblenden')!.click();
      await fixture.whenStable();

      await drop(new File([bytesOf(SPEECH_DOCX) as BlobPart], 'rede.docx'));
      expect(lines()[0]).toBe(SPEECH_PARAGRAPHS[0]);
      expect(store().text()).toContain(SPEECH_PARAGRAPHS.at(-1));
    });

    it('reads a PDF as running text', async () => {
      fakes.pdf.pages = SPEECH_PDF_PAGES;
      await create();
      await drop(new File(['%PDF-1.7'], 'rede.pdf'));
      expect(store().text().split('\n\n').slice(0, 2)).toEqual(SPEECH_PARAGRAPHS.slice(0, 2));
    });

    it('several files follow each other', async () => {
      await create();
      await drop(textFile('1.txt', 'Erster Teil'), textFile('2.txt', 'Zweiter Teil'));
      expect(store().text()).toBe('Erster Teil\n\nZweiter Teil');
    });

    it('shows where to drop while a file is held over the window', async () => {
      await create();
      expect(element.querySelector('.drop-veil')).toBeNull();

      drag('dragenter', []);
      await fixture.whenStable();
      expect(element.querySelector('.drop-veil')!.textContent).toContain('Datei hier ablegen');

      const over = drag('dragover', []);
      expect(over.event.defaultPrevented).toBe(true);
      expect(over.dataTransfer.dropEffect).toBe('copy');

      // the pointer crosses an element inside the window: enter the new one, leave the old one
      drag('dragenter', [], element.querySelector('textarea')!);
      drag('dragleave', []);
      await fixture.whenStable();
      expect(element.querySelector('.drop-veil')).not.toBeNull();

      drag('dragleave', [], element.querySelector('textarea')!);
      await fixture.whenStable();
      expect(element.querySelector('.drop-veil')).toBeNull();
    });

    it('the hint goes away with the drop', async () => {
      await create();
      drag('dragenter', []);
      await fixture.whenStable();
      await drop(textFile('rede.txt', 'Hallo'));
      expect(element.querySelector('.drop-veil')).toBeNull();
    });

    it('a file it cannot read: says why, keeps the old text and keeps running', async () => {
      await create();
      await type('Der alte Text bleibt');
      button('Start')!.click();

      await drop(new File([new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0, 0, 0, 13])], 'foto.png'));
      expect(errorNotice()!.getAttribute('role')).toBe('alert');
      expect(errorNotice()!.textContent).toContain('„foto.png“ kann ich nicht lesen');
      expect(store().text()).toBe('Der alte Text bleibt');
      expect(store().state().playing).toBe(true);

      button('Schließen')!.click();
      await fixture.whenStable();
      expect(errorNotice()).toBeNull();
    });

    it('the message is there while the text field is hidden, and goes with the next good file', async () => {
      fakes.pdf.pages = [{ height: 800, items: [] }];
      await create();
      button('Text ausblenden')!.click();
      await drop(new File(['%PDF-1.7'], 'scan.pdf'));
      expect(errorNotice()!.textContent).toContain('„scan.pdf“ enthält keinen Text');
      expect(errorNotice()!.textContent).toContain('gescannte PDF');

      await drop(textFile('rede.txt', 'Hallo'));
      expect(errorNotice()).toBeNull();
      expect(store().text()).toBe('Hallo');
    });

    it('names the old Word format and a file with a password', async () => {
      await create();
      const ole = new Uint8Array([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]);
      await drop(new File([ole], 'alt.doc'));
      expect(errorNotice()!.textContent).toContain('als .docx speichern');

      fakes.pdf.failure = 'protected';
      await drop(new File(['%PDF-1.7'], 'geheim.pdf'));
      expect(errorNotice()!.textContent).toContain('„geheim.pdf“ ist mit einem Kennwort geschützt');
    });

    it('dragged text is none of its business: the text field handles that as before', async () => {
      await create();
      await type('Ein Text');
      const textarea = element.querySelector('textarea')!;

      drag('dragenter', null, textarea);
      await fixture.whenStable();
      expect(element.querySelector('.drop-veil')).toBeNull();
      expect(drag('dragover', null, textarea).event.defaultPrevented).toBe(false);
      expect(drag('drop', null, textarea).event.defaultPrevented).toBe(false);
      expect(store().text()).toBe('Ein Text');
    });

    it('says that it is reading, and only the latest drop counts', async () => {
      let finishPdf!: (pages: readonly PdfPage[]) => void;
      fakes.pdf.read = () => new Promise((resolve) => (finishPdf = resolve));
      await create();

      drag('drop', [new File(['%PDF-1.7'], 'lang.pdf')]);
      await vi.waitFor(() => expect(finishPdf).toBeDefined());
      await fixture.whenStable();
      expect(element.querySelector('.notice[role="status"]')!.textContent).toContain(
        'Lese „lang.pdf“',
      );

      await drop(textFile('kurz.txt', 'Der zweite Wurf'));
      expect(store().text()).toBe('Der zweite Wurf');

      finishPdf(SPEECH_PDF_PAGES);
      await settled();
      expect(store().text()).toBe('Der zweite Wurf');
    });

    it('"Datei öffnen" reads a file without a mouse', async () => {
      await create();
      const input = element.querySelector<HTMLInputElement>('input[type="file"]')!;
      const click = vi.spyOn(input, 'click').mockImplementation(() => undefined);
      button('Datei öffnen …')!.click();
      expect(click).toHaveBeenCalledOnce();

      Object.defineProperty(input, 'files', {
        configurable: true,
        value: [textFile('rede.txt', 'Aus dem Dateidialog')],
      });
      input.dispatchEvent(new Event('change'));
      await settled();
      expect(store().text()).toBe('Aus dem Dateidialog');
    });
  });
});
