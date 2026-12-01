# CLAUDE.md – Promptilicious

> Leitfaden für Claude (und Menschen) zur Arbeit an **Promptilicious**: einem Teleprompter als Desktop-App.
> Autor: Marc Kronberg · Repo: https://github.com/krocon/promptilicious
> Stack: Tauri 2 + Angular 22 (zoneless, Signals) + Rust, pnpm.
> Vorbild für Aufbau und Arbeitsweise: `/Users/marckronberg/WebstormProjects/files-and-folders-tauri` (dessen
> `CLAUDE.md` gilt sinngemäß, wo hier nichts steht).

---

## 1. Was die App kann

- **Hauptfenster**: Text oben einfügen, er läuft groß von unten nach oben durch; dünne Leselinie in der Mitte; Regler
  für Tempo und Schrift; dunkler Grund, helle Schrift.
- **Schrift passt sich der Fensterbreite an**: etwa fünf bis sieben Wörter je Zeile; der Schrift-Regler (70–150 %)
  stellt nur noch fein ein.
- **Installierte App**: Fenster immer über allen anderen (`alwaysOnTop`), „Durchsicht“ schaltet den Hintergrund halb
  durchsichtig (die Schrift bleibt deckend).
- **Globale Kürzel** (aus jedem Programm): `⌥⇧Leertaste` Start/Pause, `⌥⇧↑`/`⌥⇧↓` schneller/langsamer, `⌥⇧←` 5 s
  zurück. Unter Windows/Linux `Alt` statt `⌥`.
- **Zweites Fenster** („2. Fenster“): derselbe Text, wahlweise gespiegelt (s. u.), läuft exakt synchron; von dort kann jemand
  mitsteuern (Pause, Tempo, zurückspringen, Mausrad) – das Hauptfenster folgt. Seine Leiste blendet sich nach 3 s aus.
- Tasten in den Fenstern (wenn kein Feld den Fokus hat): Leertaste, `↑`/`↓`, `←`, `Pos1`; im zweiten Fenster
  zusätzlich `M` spiegeln ↕, `H` spiegeln ↔, `F` Vollbild.
- **Spiegeln** gibt es je Fenster in zwei Richtungen, einzeln schaltbar: **↕ oben/unten** ist der Normalfall am
  Teleprompter – der Bildschirm liegt unter dem Glas, Unterkante zum Sprecher; das Glas vertauscht vorn/hinten mit
  unten/oben und lässt links/rechts in Ruhe. **↔ links/rechts** für einen andersherum liegenden Bildschirm; beides
  zusammen dreht um 180°.
- „Text ausblenden“/„Text einblenden“ nimmt das Textfeld aus dem Hauptfenster (der Text bleibt).

## 2. Befehle (Root, pnpm 10 via `packageManager`, Node ≥ 22.22.3, Rust stable ≥ 1.93)

| Befehl | Zweck |
|---|---|
| `pnpm install` | Abhängigkeiten |
| `pnpm dev` | die App im Entwicklungsmodus (`tauri dev`, startet `ng serve` auf Port **1440**) |
| `pnpm start` | nur das Frontend im Browser: http://localhost:1440, zweites Fenster = `?view=mirror` |
| `pnpm test` / `pnpm lint` / `pnpm format:check` / `pnpm build` | Vitest, ESLint, Prettier, Produktions-Build |
| `pnpm rust:fmt` / `pnpm rust:lint` / `pnpm rust:test` | `cargo fmt --check`, `clippy -D warnings`, `cargo test` |
| `pnpm check` | alles davon – vor jedem Commit grün |
| `pnpm tauri:build:mac` | `.app` + `.dmg` nach `src-tauri/target/release/bundle/` |
| `git tag v<Version> && git push origin v<Version>` | Release über GitHub Actions (s. §7) |
| `pnpm tauri icon src-tauri/icons/source/icon.svg` | Icons neu erzeugen (danach `icons/android`, `icons/ios` löschen) |

Port 1440, weil 1420/1421 von Marcs anderen Projekten belegt sind (`angular.json`, `tauri.conf.json` `devUrl`).

## 3. Layout

```
src/app/
  app.ts, app.config.ts          Root: zeigt je nach Fensterrolle MainWindow oder MirrorWindow
  core/prompter/                 das Herz – alles ohne DOM testbar
    prompter.models.ts           PrompterState, PrompterCommand, SyncMessage, Grenzen (Tempo, Schrift)
    prompter-reducer.ts          reine Übergänge: reduce(), positionAt(), rescalePosition()
    line-wrap.ts                 wrapText(): Text → Zeilen (identisch in jedem Fenster)
    text-measurer.ts             TextMeasurer (DOM-Messung), Schriftart der Laufschrift
    sync-channel.ts              SyncChannel: Tauri-Events bzw. BroadcastChannel im Browser
    sync-guards.ts               parseSyncMessage(): Form jeder eingehenden Nachricht prüfen
    prompter.store.ts            PrompterStore (Root): Zustand, dispatch(), Sync, Speichern
    keyboard.ts                  commandForKey(): Tasten beider Fenster
  core/window/                   WindowApi (Fassade zu Rust), WINDOW_ROLE (main | mirror)
  core/settings/                 SettingsStorage (localStorage, wirft nie)
  core/texts/texts.ts            alle UI-Texte (Deutsch)
  features/prompter-view/        Laufschrift + Leselinie – dieselbe Komponente in beiden Fenstern
  features/main-window/          Leiste, Textfeld, Regler
  features/mirror-window/        zweites Fenster mit ausblendender Leiste
  shared/                        Icon, formatDuration
src/styles.css, src/styles/      Design-Tokens (nur dunkel), Buttons/Regler
src/testing/                     Fakes: FakeSyncChannel, FakeWindowApi, FakeTextMeasurer, prompter-harness
src-tauri/src/
  lib.rs                         Builder, SYNC_EVENT
  windows.rs                     zweites Fenster, Vollbild, Beenden mit dem Hauptfenster
  shortcuts.rs                   globale Kürzel → Kommandos fürs Frontend
  commands.rs                    dünne Command-Schicht
src-tauri/capabilities/default.json   Rechte beider Fenster (core:default + Fenster ziehen)
prompts/                         Arbeitsaufträge; erledigte liegen in prompts/done/
```

## 4. Architekturregeln (verbindlich)

- **Ein Zustand, ein Besitzer.** `PrompterState` gehört dem Hauptfenster. Jede Änderung ist ein `PrompterCommand`
  über `PrompterStore.dispatch()`; im Hauptfenster wird er reduziert und das Ergebnis an alle gesendet, im zweiten
  Fenster wird er nur weitergereicht. Kein Fenster ändert den Zustand an `dispatch` vorbei.
- **Position in Zeilen, nicht in Pixeln, und aus der Uhr gerechnet.** `positionAt(state, Date.now(), total)`:
  `position + tempo · (jetzt − anchorAt) / 60000`. Beide Fenster teilen die Systemuhr, deshalb gibt es keine Nachricht
  je Frame und keinen Drift. Nie eine Position pro Frame hochzählen.
- **Zeilenumbruch macht `wrapText`, nicht der Browser.** Jedes Fenster rendert genau diese Zeilen (`white-space: pre`).
  Nur so bedeutet „Zeile 12“ in jedem Fenster denselben Text – Grundlage der Synchronisierung. Die Schriftgröße folgt
  daraus: Fensterbreite ÷ `lineEms` (`BASE_LINE_EMS / fontScale`).
- **Schrift an einer Stelle**: `PROMPTER_FONT_FAMILY`/`_WEIGHT` in `text-measurer.ts` gelten für Messung **und** CSS
  (`--prompter-font`). Wer die Schrift ändert, ändert sie dort.
- **Frontend ruft das Backend nur über Fassaden** (`WindowApi`, `SyncChannel`). Komponenten rufen nie `invoke()` oder
  `listen()` direkt. Jede Fassade hat einen Root-Default (Tauri in der App, Browser sonst); Tests ersetzen sie
  (`provideWindow()` in `src/testing/prompter-harness.ts`).
- **Vertrag Rust ↔ TS von Hand synchron**: `shortcuts.rs::Action::message()` ↔ `PrompterCommand`/`SyncMessage`;
  Event-Name `SYNC_EVENT` und Fenster-Label `mirror` stehen auf beiden Seiten. Jede Änderung auf beiden Seiten + Test.
  Eingehende Nachrichten gehen immer durch `parseSyncMessage` (Unbekanntes wird verworfen), Zahlen klemmt der Reducer.
- **Rust bleibt dünn**: nur, was eine Webseite nicht kann (Fenster, globale Kürzel). Commands sind `async`, schmal und
  ohne freie Parameter. **Keine Tauri-Plugins für das Webview freigeben** – das Global-Shortcut-Plugin wird nur in Rust
  registriert; die Capability enthält `core:default` und `core:window:allow-start-dragging`, sonst nichts.
- **Belegte Kürzel sind kein Fehler**: `shortcuts::register` merkt sie sich (`FailedShortcuts`), das Hauptfenster
  nennt sie im Hinweis.
- **Scrollen ohne Change Detection**: `PrompterView` schreibt `transform` in einer `requestAnimationFrame`-Schleife
  direkt ans Element; die Schleife läuft nur, solange der Text läuft (`afterRenderEffect`). Keine Signals pro Frame.
- **Durchsicht** ist reines CSS (`html.translucent`): das Hauptfenster ist immer als transparentes Fenster angelegt
  (`transparent: true`, `macOSPrivateApi`), die Farbe kommt vom `<body>`. Flächen sind deshalb helle Schleier
  (`rgb(255 255 255 / x%)`), keine festen Grautöne. Das zweite Fenster ist absichtlich deckend.
- **Neue Abhängigkeiten** (npm, crates) nur mit Begründung im Code-Kommentar bzw. hier. Kein UI-Framework; Styling mit
  CSS (natives Nesting) + Tokens aus `src/styles.css`, kein SCSS.
- **Tabellen**: Die App hat bisher nichts Tabellarisches. Kommt etwas dazu (z. B. eine Liste gespeicherter Texte),
  dann mit der **GuiExpert Table** – `@guiexpert/angular-table` in der Major von Angular, signal-native
  `TableSignalComponent` (`<guiexpert-table-signal>`), Regeln wie im Vorbildprojekt (`CLAUDE.md` §5 dort).

## 5. Angular-Muster

- Zoneless (Standard in Angular 22, kein zone.js), Standalone, `ChangeDetectionStrategy.OnPush` überall.
- Zustand in **Signals**: `signal`, `computed`, `effect`; `input()`/`input.required()`, `viewChild()`; kein
  `@Input`/`@Output`/`@ViewChild`, kein `ngModel`, kein RxJS für Zustand.
- `inject()` statt Konstruktor-Parametern; Host-Bindings und -Listener im `host`-Objekt, nicht per Decorator.
- Templates mit `@if`/`@for`/`@switch`; `[class.x]`/`[style.x]` statt `ngClass`/`ngStyle`; keine Logik im Template.
- DOM nur über `afterNextRender`/`afterRenderEffect`, Aufräumen über `DestroyRef`/`onCleanup`.
- Dateinamen ohne Suffix wie im Vorbild: `main-window.ts` + `.html` + `.css` + `.spec.ts`, Klasse `MainWindow`.
- Texte nur aus `core/texts/texts.ts`. Code, Kommentare und Commits auf Englisch, UI auf Deutsch.
- Barrierefreiheit: sichtbarer Fokus, jede Funktion per Tastatur, Schalter mit `aria-pressed`, Icons dekorativ
  (`aria-hidden`), eine unsichtbare Leiste ist `inert`. Kontrast AA (weißer Text auf `--color-accent-fill`).

## 6. Tests & Verifikation

- **Angular**: Vitest (`*.spec.ts` neben dem Code). Reine Logik (Reducer, Umbruch, Guards, Tasten) ohne TestBed;
  Store und Komponenten mit den Fakes. Zwei Fenster in einem Test: `createWindowStore('main' | 'mirror', fakes)` +
  `FakeSyncChannel.link(a, b)`. Zeit mit `vi.useFakeTimers()`.
  Achtung: Fakes abstrakter Fassaden mit `useValue` bereitstellen – eine Klasse ohne eigenes `@Injectable` erbt die
  Factory des Root-Defaults.
- jsdom hat kein Layout: Schriftgröße, Scroll-Position und Umbruch mit echter Schrift nur im Browser/in der App prüfen.
- **Rust**: Unit-Tests neben dem Code (`#[cfg(test)]`), v. a. die Form der Nachrichten ans Frontend.
- **Ende-zu-Ende**: `pnpm start` und zwei Tabs (`/` und `/?view=mirror`) decken Laufschrift und Synchronisierung ab.
  Immer-oben, Durchsicht und globale Kürzel gibt es nur in der echten App (`pnpm dev`).
- Jeder Bugfix bekommt zuerst einen roten Test.

## 7. Git & Zusammenarbeit

- Conventional Commits (`feat:`, `fix:`, `docs:`, `test:`, `chore:`), nur mit grünem `pnpm check`.
- Commit und Push nur auf ausdrückliche Anweisung. Fremde Änderungen nie verwerfen.
- Arbeitsaufträge liegen in `prompts/`; **fertige Prompts nach `prompts/done/` verschieben**.
- **Release**: Version in `package.json` **und** `src-tauri/Cargo.toml` (+ `Cargo.lock`) anheben, committen, Tag
  `v<Version>` pushen. `.github/workflows/release.yml` prüft, baut macOS (universal), Windows und Linux, hängt die
  Pakete an einen Entwurf und veröffentlicht ihn erst, wenn alle drei Plattformen gebaut sind. Der Text des Release
  steht in `.github/release-notes.md`. Die Pakete sind nicht signiert (macOS nur ad hoc, `signingIdentity: "-"`).
- `temp/` (Vorlagen, Screenshots) und `.idea/` sind nicht im Git.
