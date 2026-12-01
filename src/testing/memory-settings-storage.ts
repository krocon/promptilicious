import { SettingsStorage } from '../app/core/settings/settings-storage';

/** Keeps the settings in a map instead of the `localStorage` of the test runner. */
export class MemorySettingsStorage extends SettingsStorage {
  readonly values = new Map<string, unknown>();

  override read<T>(key: string): T | null {
    return this.values.has(key) ? (structuredClone(this.values.get(key)) as T) : null;
  }

  override write(key: string, value: unknown): void {
    this.values.set(key, structuredClone(value));
  }
}
