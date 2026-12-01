//! Promptilicious – Tauri backend.
//!
//! The teleprompter itself (state, scrolling, synchronising the windows) lives in the Angular
//! frontend. Rust adds what a web page cannot do:
//! - [`windows`]   the second window, full screen, quitting with the main window
//! - [`shortcuts`] global shortcuts that work from any program
//! - [`commands`]  thin Tauri command layer
//!
//! Everything Rust tells the frontend goes over one event, [`SYNC_EVENT`], in the shape of the
//! frontend's `SyncMessage` (`src/app/core/prompter/prompter.models.ts`).

pub mod commands;
pub mod shortcuts;
pub mod windows;

/// Event the windows synchronise on (`SYNC_EVENT` in `src/app/core/prompter/sync-channel.ts`).
pub const SYNC_EVENT: &str = "prompter://sync";

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .manage(shortcuts::FailedShortcuts::default())
        .setup(|app| {
            #[cfg(desktop)]
            shortcuts::register(app.handle())?;
            Ok(())
        })
        .on_window_event(windows::on_window_event)
        .invoke_handler(tauri::generate_handler![
            commands::open_mirror_window,
            commands::toggle_fullscreen,
            commands::failed_shortcuts,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
