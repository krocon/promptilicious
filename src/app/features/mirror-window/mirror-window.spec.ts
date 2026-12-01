import { ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { INITIAL_STATE } from '../../core/prompter/prompter.models';
import { stubResizeObserver } from '../../../testing/dom-stubs';
import { createWindowFakes, provideWindow, WindowFakes } from '../../../testing/prompter-harness';
import { MirrorWindow } from './mirror-window';

describe('MirrorWindow', () => {
  let fakes: WindowFakes;
  let fixture: ComponentFixture<MirrorWindow>;
  let element: HTMLElement;

  function create(): void {
    TestBed.configureTestingModule({ providers: provideWindow('mirror', fakes) });
    fixture = TestBed.createComponent(MirrorWindow);
    element = fixture.nativeElement;
    TestBed.tick();
  }

  const bar = () => element.querySelector<HTMLElement>('.controls')!;
  const button = (name: string) =>
    [...element.querySelectorAll('button')].find(
      (b) => b.textContent.trim() === name || b.getAttribute('aria-label') === name,
    )!;
  const commands = () =>
    fakes.channel.sent.flatMap((message) => (message.type === 'command' ? [message.command] : []));
  const press = (key: string) => {
    document.body.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
    TestBed.tick();
  };

  beforeEach(() => {
    vi.useFakeTimers();
    stubResizeObserver();
    fakes = createWindowFakes();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('shows the text of the main window and that it is connected', () => {
    create();
    expect(element.querySelector('.status')!.textContent).toContain('nicht gekoppelt');

    fakes.channel.deliver({
      type: 'state',
      state: { ...INITIAL_STATE, text: 'Hallo aus dem Hauptfenster' },
    });
    TestBed.tick();
    expect(element.querySelector('.line')!.textContent).toBe('Hallo aus dem Hauptfenster');
    expect(element.querySelector('.status')!.textContent).toContain('gekoppelt');
    expect(element.querySelector('.status')!.textContent).not.toContain('nicht');
  });

  it('every button sends a command to the main window', () => {
    create();
    button('Start').click();
    button('5 Sekunden zurückspringen').click();
    button('Langsamer').click();
    button('Schneller').click();
    expect(commands()).toEqual([
      { type: 'toggle' },
      { type: 'jumpBack' },
      { type: 'nudgeTempo', steps: -1 },
      { type: 'nudgeTempo', steps: 1 },
    ]);
  });

  it('the keys: Space, arrows, M and H flip, F is full screen', () => {
    create();
    press(' ');
    press('ArrowUp');
    press('ArrowLeft');
    expect(commands()).toEqual([
      { type: 'toggle' },
      { type: 'nudgeTempo', steps: 1 },
      { type: 'jumpBack' },
    ]);

    const stage = element.querySelector('.stage')!;
    expect([...stage.classList]).toEqual(['stage']);
    press('m'); // the mirror of a teleprompter: top and bottom
    expect([...stage.classList]).toEqual(['stage', 'flip-vertical']);
    press('h');
    expect([...stage.classList]).toEqual(['stage', 'flip-vertical', 'flip-horizontal']);
    press('M');
    expect([...stage.classList]).toEqual(['stage', 'flip-horizontal']);
    expect(fakes.storage.read('mirror.view')).toEqual({
      flipVertical: false,
      flipHorizontal: true,
    });

    press('F');
    expect(fakes.windows.fullscreenToggled).toBe(1);
  });

  it('remembers how it was flipped', () => {
    fakes.storage.write('mirror.view', { flipVertical: true, flipHorizontal: false });
    create();
    expect([...element.querySelector('.stage')!.classList]).toEqual(['stage', 'flip-vertical']);
    expect(button('Spiegeln ↕').getAttribute('aria-pressed')).toBe('true');
    expect(button('Spiegeln ↔').getAttribute('aria-pressed')).toBe('false');
  });

  it('the buttons flip like the keys', () => {
    create();
    button('Spiegeln ↕').click();
    TestBed.tick();
    expect([...element.querySelector('.stage')!.classList]).toEqual(['stage', 'flip-vertical']);
    button('Spiegeln ↔').click();
    button('Spiegeln ↕').click();
    TestBed.tick();
    expect([...element.querySelector('.stage')!.classList]).toEqual(['stage', 'flip-horizontal']);
  });

  it('the bar fades out after a few seconds and comes back with the mouse', () => {
    create();
    expect(bar().inert).toBe(false);

    vi.advanceTimersByTime(3_100);
    TestBed.tick();
    expect(bar().inert).toBe(true);
    expect(element.classList).toContain('idle');

    document.dispatchEvent(new Event('pointermove'));
    TestBed.tick();
    expect(bar().inert).toBe(false);
    expect(element.classList).not.toContain('idle');
  });

  it('the bar stays while the mouse is on it', () => {
    create();
    bar().dispatchEvent(new Event('pointerenter'));
    vi.advanceTimersByTime(10_000);
    TestBed.tick();
    expect(bar().inert).toBe(false);

    bar().dispatchEvent(new Event('pointerleave'));
    vi.advanceTimersByTime(3_100);
    TestBed.tick();
    expect(bar().inert).toBe(true);
  });

  it('a file dropped here does nothing – and is not opened in place of the app either', () => {
    create();
    const sentBefore = fakes.channel.sent.length;
    for (const type of ['dragover', 'drop']) {
      const event = new Event(type, { bubbles: true, cancelable: true });
      const dataTransfer = {
        types: ['Files'],
        files: [new File(['Hallo'], 'rede.txt')],
        dropEffect: 'copy',
      };
      Object.defineProperty(event, 'dataTransfer', { value: dataTransfer });
      document.body.dispatchEvent(event);
      expect(event.defaultPrevented).toBe(true);
      expect(dataTransfer.dropEffect).toBe('none');
    }
    TestBed.tick();
    expect(fakes.channel.sent.length).toBe(sentBefore);
    expect(element.querySelector('.line')).toBeNull();
  });
});
