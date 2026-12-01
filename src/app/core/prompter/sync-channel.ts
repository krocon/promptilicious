import { Injectable } from '@angular/core';
import { isTauri } from '@tauri-apps/api/core';
import { emit, listen } from '@tauri-apps/api/event';
import { SyncMessage } from './prompter.models';

/** Event name; Rust emits on the same one (`SYNC_EVENT` in `src-tauri/src/lib.rs`). */
export const SYNC_EVENT = 'prompter://sync';

/**
 * Connection between the windows. Messages go to every window (maybe including the sender);
 * the `PrompterStore` picks what belongs to its role. Root default: Tauri events in the app,
 * a `BroadcastChannel` in the browser (`pnpm start`, two tabs).
 */
@Injectable({
  providedIn: 'root',
  useFactory: () => (isTauri() ? new TauriSyncChannel() : new BroadcastSyncChannel()),
})
export abstract class SyncChannel {
  abstract send(message: SyncMessage): void;
  /** Returns the function that stops listening. */
  abstract listen(handler: (message: SyncMessage) => void): () => void;
}

@Injectable()
export class TauriSyncChannel extends SyncChannel {
  send(message: SyncMessage): void {
    void emit(SYNC_EVENT, message).catch((err) => console.error('sync: send failed', err));
  }

  listen(handler: (message: SyncMessage) => void): () => void {
    const unlisten = listen<SyncMessage>(SYNC_EVENT, (event) => handler(event.payload));
    unlisten.catch((err) => console.error('sync: listen failed', err));
    return () => void unlisten.then((stop) => stop()).catch(() => undefined);
  }
}

@Injectable()
export class BroadcastSyncChannel extends SyncChannel {
  private readonly channel =
    typeof BroadcastChannel === 'undefined' ? null : new BroadcastChannel('promptilicious-sync');

  send(message: SyncMessage): void {
    this.channel?.postMessage(message);
  }

  listen(handler: (message: SyncMessage) => void): () => void {
    const channel = this.channel;
    if (!channel) {
      return () => undefined;
    }
    const onMessage = (event: MessageEvent<SyncMessage>) => handler(event.data);
    channel.addEventListener('message', onMessage);
    return () => channel.removeEventListener('message', onMessage);
  }
}
