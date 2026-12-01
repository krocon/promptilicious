import { InjectionToken } from '@angular/core';
import { isTauri } from '@tauri-apps/api/core';
import { getCurrentWindow } from '@tauri-apps/api/window';

/** `main` owns the state and has the text field; `mirror` is the second window. */
export type WindowRole = 'main' | 'mirror';

/** Window label in Rust (`MIRROR_LABEL` in `src-tauri/src/windows.rs`). */
export const MIRROR_LABEL = 'mirror';
/** In the browser the second window is the same page with `?view=mirror`. */
export const MIRROR_QUERY = 'view=mirror';

export const WINDOW_ROLE = new InjectionToken<WindowRole>('WINDOW_ROLE', {
  providedIn: 'root',
  factory: detectWindowRole,
});

function detectWindowRole(): WindowRole {
  if (isTauri()) {
    return getCurrentWindow().label === MIRROR_LABEL ? 'mirror' : 'main';
  }
  return new URLSearchParams(location.search).get('view') === 'mirror' ? 'mirror' : 'main';
}
