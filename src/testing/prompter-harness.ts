import { createEnvironmentInjector, EnvironmentInjector, Provider } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { PdfReader } from '../app/core/import/pdf-reader';
import { PrompterStore } from '../app/core/prompter/prompter.store';
import { SyncChannel } from '../app/core/prompter/sync-channel';
import { TextMeasurer } from '../app/core/prompter/text-measurer';
import { SettingsStorage } from '../app/core/settings/settings-storage';
import { WindowApi } from '../app/core/window/window-api';
import { WINDOW_ROLE, WindowRole } from '../app/core/window/window-role';
import { FakePdfReader } from './fake-pdf-reader';
import { FakeSyncChannel } from './fake-sync-channel';
import { FakeTextMeasurer } from './fake-text-measurer';
import { FakeWindowApi } from './fake-window-api';
import { MemorySettingsStorage } from './memory-settings-storage';

/** The fakes of one window. */
export interface WindowFakes {
  readonly channel: FakeSyncChannel;
  readonly storage: MemorySettingsStorage;
  readonly windows: FakeWindowApi;
  readonly pdf: FakePdfReader;
}

export function createWindowFakes(): WindowFakes {
  return {
    channel: new FakeSyncChannel(),
    storage: new MemorySettingsStorage(),
    windows: new FakeWindowApi(),
    pdf: new FakePdfReader(),
  };
}

/** Providers that make the injector behave like one window of the app, without Tauri. */
export function provideWindow(role: WindowRole, fakes: WindowFakes): Provider[] {
  return [
    { provide: WINDOW_ROLE, useValue: role },
    { provide: SyncChannel, useValue: fakes.channel },
    { provide: SettingsStorage, useValue: fakes.storage },
    { provide: WindowApi, useValue: fakes.windows },
    { provide: PdfReader, useValue: fakes.pdf },
    // useValue: a class without its own @Injectable would inherit the factory of the default
    { provide: TextMeasurer, useValue: new FakeTextMeasurer() },
  ];
}

/**
 * A store of its own injector – a test can have the main window and the second window side
 * by side. Destroy the returned injector to "close" the window.
 */
export function createWindowStore(role: WindowRole, fakes: WindowFakes) {
  const injector = createEnvironmentInjector(
    [PrompterStore, ...provideWindow(role, fakes)],
    TestBed.inject(EnvironmentInjector),
  );
  return { store: injector.get(PrompterStore), injector };
}
