import { PrompterCommand } from './prompter.models';

/**
 * The keys that work in both windows while no field has the focus:
 * Space start/pause, ↑/↓ tempo, ← jump back, Home to the start.
 */
export function commandForKey(event: KeyboardEvent): PrompterCommand | null {
  if (event.altKey || event.ctrlKey || event.metaKey || isEditable(event.target)) {
    return null;
  }
  switch (event.key) {
    case ' ':
      // Space on a focused button presses that button
      return event.target instanceof HTMLButtonElement ? null : { type: 'toggle' };
    case 'ArrowUp':
      return { type: 'nudgeTempo', steps: 1 };
    case 'ArrowDown':
      return { type: 'nudgeTempo', steps: -1 };
    case 'ArrowLeft':
      return { type: 'jumpBack' };
    case 'Home':
      return { type: 'restart' };
    default:
      return null;
  }
}

/** Typing into a field (text, sliders) is never a shortcut. */
export function isEditable(target: EventTarget | null): boolean {
  return (
    target instanceof HTMLElement &&
    (target instanceof HTMLTextAreaElement ||
      target instanceof HTMLInputElement ||
      target instanceof HTMLSelectElement ||
      target.isContentEditable)
  );
}
