import { describe, expect, it } from 'vitest';
import { commandForKey } from './keyboard';

function key(key: string, target: HTMLElement = document.body, init: KeyboardEventInit = {}) {
  const event = new KeyboardEvent('keydown', { key, ...init });
  Object.defineProperty(event, 'target', { value: target });
  return event;
}

describe('commandForKey', () => {
  it('maps the keys of both windows', () => {
    expect(commandForKey(key(' '))).toEqual({ type: 'toggle' });
    expect(commandForKey(key('ArrowUp'))).toEqual({ type: 'nudgeTempo', steps: 1 });
    expect(commandForKey(key('ArrowDown'))).toEqual({ type: 'nudgeTempo', steps: -1 });
    expect(commandForKey(key('ArrowLeft'))).toEqual({ type: 'jumpBack' });
    expect(commandForKey(key('Home'))).toEqual({ type: 'restart' });
    expect(commandForKey(key('x'))).toBeNull();
  });

  it('leaves typing alone: text field and sliders', () => {
    expect(commandForKey(key(' ', document.createElement('textarea')))).toBeNull();
    expect(commandForKey(key('ArrowLeft', document.createElement('textarea')))).toBeNull();
    const slider = document.createElement('input');
    slider.type = 'range';
    expect(commandForKey(key('ArrowUp', slider))).toBeNull();
  });

  it('Space on a button presses the button, the arrows still work there', () => {
    const button = document.createElement('button');
    expect(commandForKey(key(' ', button))).toBeNull();
    expect(commandForKey(key('ArrowUp', button))).toEqual({ type: 'nudgeTempo', steps: 1 });
  });

  it('ignores combinations with modifier keys (the global shortcuts are Rust’s)', () => {
    expect(commandForKey(key(' ', document.body, { altKey: true, shiftKey: true }))).toBeNull();
    expect(commandForKey(key('ArrowUp', document.body, { metaKey: true }))).toBeNull();
    expect(commandForKey(key('ArrowUp', document.body, { ctrlKey: true }))).toBeNull();
  });
});
