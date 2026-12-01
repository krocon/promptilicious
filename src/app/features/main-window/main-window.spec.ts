import { ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PrompterStore } from '../../core/prompter/prompter.store';
import { stubResizeObserver } from '../../../testing/dom-stubs';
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
});
