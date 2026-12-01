import { Injectable } from '@angular/core';

const PREFIX = 'promptilicious.';

/**
 * Small values that survive a restart (text, tempo, switches of a window), kept in the
 * `localStorage` of the webview. Reading never throws: a missing or broken value is `null`.
 */
@Injectable({ providedIn: 'root' })
export class SettingsStorage {
  read<T>(key: string): T | null {
    try {
      const raw = localStorage.getItem(PREFIX + key);
      return raw === null ? null : (JSON.parse(raw) as T);
    } catch {
      return null;
    }
  }

  write(key: string, value: unknown): void {
    try {
      localStorage.setItem(PREFIX + key, JSON.stringify(value));
    } catch (err) {
      // full or blocked storage: the app works on, only without memory
      console.warn('settings: could not save', key, err);
    }
  }
}
