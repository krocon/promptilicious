//! Thin command layer: every capability of the frontend is one narrow command
//! (facade: `src/app/core/window/window-api.ts`). Commands are `async`, so none of them runs
//! on the main thread and creating a window cannot deadlock (Windows).

use tauri::{AppHandle, State, WebviewWindow};

use crate::{shortcuts::FailedShortcuts, windows};

/// Opens the second window or brings it to the front.
#[tauri::command]
pub async fn open_mirror_window(app: AppHandle) -> Result<(), String> {
    windows::open_mirror(&app).map_err(|err| err.to_string())
}

/// Full screen on/off for the window that calls.
#[tauri::command]
pub async fn toggle_fullscreen(window: WebviewWindow) -> Result<(), String> {
    windows::toggle_fullscreen(&window).map_err(|err| err.to_string())
}

/// Global shortcuts the OS refused at start, as readable names (e.g. `⌥⇧Leertaste`).
#[tauri::command]
pub async fn failed_shortcuts(state: State<'_, FailedShortcuts>) -> Result<Vec<String>, String> {
    Ok(state.list())
}
