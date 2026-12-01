import { SyncMessage } from '../app/core/prompter/prompter.models';
import { SyncChannel } from '../app/core/prompter/sync-channel';

/**
 * In-memory channel for tests. Two channels joined with `link` behave like the two windows:
 * what one sends, the other receives (synchronously). `sent` records everything.
 */
export class FakeSyncChannel extends SyncChannel {
  readonly sent: SyncMessage[] = [];
  private readonly handlers = new Set<(message: SyncMessage) => void>();
  private peer: FakeSyncChannel | null = null;

  static link(a: FakeSyncChannel, b: FakeSyncChannel): void {
    a.peer = b;
    b.peer = a;
  }

  send(message: SyncMessage): void {
    this.sent.push(message);
    this.peer?.deliver(message);
  }

  listen(handler: (message: SyncMessage) => void): () => void {
    this.handlers.add(handler);
    return () => this.handlers.delete(handler);
  }

  /** A message from outside (the other window, Rust) – also for broken ones. */
  deliver(message: unknown): void {
    for (const handler of [...this.handlers]) {
      handler(message as SyncMessage);
    }
  }

  lastState() {
    const states = this.sent.filter((message) => message.type === 'state');
    return states.at(-1)?.state;
  }
}
