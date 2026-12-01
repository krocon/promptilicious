//! Global shortcuts: they work while any other program has the focus.
//!
//! A shortcut becomes a command of the frontend (`PrompterCommand` in
//! `src/app/core/prompter/prompter.models.ts`), sent over the sync event like a command of the
//! second window. The main window owns the state and reduces it.

use std::sync::Mutex;

use serde_json::{Value, json};

/// What a shortcut does – one variant per `PrompterCommand` we send.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Action {
    Toggle,
    Faster,
    Slower,
    JumpBack,
}

impl Action {
    /// The `SyncMessage` for the frontend.
    pub fn message(self) -> Value {
        let command = match self {
            Action::Toggle => json!({ "type": "toggle" }),
            Action::Faster => json!({ "type": "nudgeTempo", "steps": 1 }),
            Action::Slower => json!({ "type": "nudgeTempo", "steps": -1 }),
            Action::JumpBack => json!({ "type": "jumpBack" }),
        };
        json!({ "type": "command", "command": command })
    }
}

/// Shortcuts the OS refused (another program holds them); the main window shows them.
#[derive(Default)]
pub struct FailedShortcuts(Mutex<Vec<String>>);

impl FailedShortcuts {
    pub fn list(&self) -> Vec<String> {
        self.0.lock().map(|list| list.clone()).unwrap_or_default()
    }

    fn add(&self, label: &str) {
        if let Ok(mut list) = self.0.lock() {
            list.push(label.to_owned());
        }
    }
}

#[cfg(desktop)]
pub use desktop::{BINDINGS, Binding, register};

#[cfg(desktop)]
mod desktop {
    use tauri::{AppHandle, Emitter, Manager};
    use tauri_plugin_global_shortcut::{
        Builder, Code, GlobalShortcutExt, Modifiers, Shortcut, ShortcutState,
    };

    use super::{Action, FailedShortcuts};
    use crate::SYNC_EVENT;

    pub struct Binding {
        /// As shown to the user (macOS symbols; Option = Alt elsewhere).
        pub label: &'static str,
        pub code: Code,
        pub action: Action,
    }

    /// Option + Shift + key (Alt + Shift on Windows and Linux).
    pub const MODIFIERS: Modifiers = Modifiers::ALT.union(Modifiers::SHIFT);

    pub const BINDINGS: [Binding; 4] = [
        Binding {
            label: "⌥⇧Leertaste",
            code: Code::Space,
            action: Action::Toggle,
        },
        Binding {
            label: "⌥⇧↑",
            code: Code::ArrowUp,
            action: Action::Faster,
        },
        Binding {
            label: "⌥⇧↓",
            code: Code::ArrowDown,
            action: Action::Slower,
        },
        Binding {
            label: "⌥⇧←",
            code: Code::ArrowLeft,
            action: Action::JumpBack,
        },
    ];

    impl Binding {
        pub fn shortcut(&self) -> Shortcut {
            Shortcut::new(Some(MODIFIERS), self.code)
        }
    }

    pub fn action_for(shortcut: &Shortcut) -> Option<Action> {
        BINDINGS
            .iter()
            .find(|binding| shortcut.matches(MODIFIERS, binding.code))
            .map(|binding| binding.action)
    }

    /// Installs the plugin and registers every binding. A shortcut that is taken does not stop
    /// the app: it is remembered in [`FailedShortcuts`] and the rest still works.
    pub fn register(app: &AppHandle) -> tauri::Result<()> {
        app.plugin(
            Builder::new()
                .with_handler(|app, shortcut, event| {
                    if event.state == ShortcutState::Pressed
                        && let Some(action) = action_for(shortcut)
                    {
                        let _ = app.emit(SYNC_EVENT, action.message());
                    }
                })
                .build(),
        )?;
        for binding in &BINDINGS {
            if let Err(err) = app.global_shortcut().register(binding.shortcut()) {
                eprintln!("global shortcut {} not available: {err}", binding.label);
                app.state::<FailedShortcuts>().add(binding.label);
            }
        }
        Ok(())
    }

    #[cfg(test)]
    mod tests {
        use super::*;

        #[test]
        fn every_binding_finds_its_action() {
            for binding in &BINDINGS {
                assert_eq!(action_for(&binding.shortcut()), Some(binding.action));
            }
        }

        #[test]
        fn other_shortcuts_do_nothing() {
            let plain = Shortcut::new(None, Code::Space);
            let other_key = Shortcut::new(Some(MODIFIERS), Code::KeyP);
            let other_modifiers = Shortcut::new(Some(Modifiers::ALT), Code::Space);
            assert_eq!(action_for(&plain), None);
            assert_eq!(action_for(&other_key), None);
            assert_eq!(action_for(&other_modifiers), None);
        }

        #[test]
        fn bindings_are_distinct() {
            for (i, a) in BINDINGS.iter().enumerate() {
                for b in &BINDINGS[i + 1..] {
                    assert_ne!(a.code, b.code);
                    assert_ne!(a.label, b.label);
                }
            }
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    /// The frontend checks the shape (`parseSyncMessage`); a typo here would be dropped silently.
    #[test]
    fn messages_have_the_shape_of_the_frontend() {
        assert_eq!(
            Action::Toggle.message(),
            json!({ "type": "command", "command": { "type": "toggle" } })
        );
        assert_eq!(
            Action::Faster.message(),
            json!({ "type": "command", "command": { "type": "nudgeTempo", "steps": 1 } })
        );
        assert_eq!(
            Action::Slower.message(),
            json!({ "type": "command", "command": { "type": "nudgeTempo", "steps": -1 } })
        );
        assert_eq!(
            Action::JumpBack.message(),
            json!({ "type": "command", "command": { "type": "jumpBack" } })
        );
    }

    #[test]
    fn failed_shortcuts_are_listed_in_order() {
        let failed = FailedShortcuts::default();
        assert!(failed.list().is_empty());
        failed.add("⌥⇧↑");
        failed.add("⌥⇧↓");
        assert_eq!(failed.list(), vec!["⌥⇧↑", "⌥⇧↓"]);
    }
}
