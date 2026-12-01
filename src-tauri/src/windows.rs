//! The windows of the app. The main window comes from `tauri.conf.json` (always on top,
//! see-through); the second window is built here on request.

use serde_json::json;
use tauri::{
    AppHandle, Emitter, Manager, WebviewUrl, WebviewWindow, WebviewWindowBuilder, Window,
    WindowEvent,
};

use crate::SYNC_EVENT;

pub const MAIN_LABEL: &str = "main";
/// Also in the capability file and in `src/app/core/window/window-role.ts`.
pub const MIRROR_LABEL: &str = "mirror";

const MIRROR_TITLE: &str = "Promptilicious – 2. Fenster";

/// Opens the second window; if it is open already, brings it to the front.
///
/// It loads the same page as the main window – the frontend sees the label and shows the
/// mirror view. Opaque on purpose (it is meant for a teleprompter glass or a second screen)
/// and always on top like the main window.
pub fn open_mirror(app: &AppHandle) -> tauri::Result<()> {
    if let Some(window) = app.get_webview_window(MIRROR_LABEL) {
        window.unminimize()?;
        window.show()?;
        return window.set_focus();
    }
    WebviewWindowBuilder::new(app, MIRROR_LABEL, WebviewUrl::App("index.html".into()))
        .title(MIRROR_TITLE)
        .inner_size(960.0, 540.0)
        .min_inner_size(360.0, 220.0)
        .always_on_top(true)
        // files are dropped on the page (HTML5), not on Tauri – as for the main window
        // (`dragDropEnabled` in tauri.conf.json); here the page refuses them
        .disable_drag_drop_handler()
        .build()?;
    Ok(())
}

pub fn toggle_fullscreen(window: &WebviewWindow) -> tauri::Result<()> {
    window.set_fullscreen(!window.is_fullscreen()?)
}

/// The main window is the app: closing it quits (also the second window). When the second
/// window goes, the main window learns it over the sync event.
pub fn on_window_event(window: &Window, event: &WindowEvent) {
    if !matches!(event, WindowEvent::Destroyed) {
        return;
    }
    match window.label() {
        MAIN_LABEL => window.app_handle().exit(0),
        MIRROR_LABEL => {
            let _ = window
                .app_handle()
                .emit(SYNC_EVENT, json!({ "type": "bye" }));
        }
        _ => {}
    }
}
