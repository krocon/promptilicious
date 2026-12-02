# Promptilicious

**Ein Teleprompter für den Desktop.** Text einfügen oder eine Datei ins Fenster ziehen – er läuft groß von unten
nach oben durch, in deinem Tempo. Das Fenster bleibt über allen anderen, lässt sich aus jedem Programm per Kürzel
steuern und hat ein zweites, exakt synchron laufendes Fenster für das Teleprompter-Glas.

[![Aktuelle Version](https://img.shields.io/github/v/release/krocon/promptilicious?label=Download)](https://github.com/krocon/promptilicious/releases/latest)

<p align="center">
  <img src="docs/hauptfenster.png" width="440" alt="Hauptfenster: oben die Leiste und das Textfeld, darunter die Laufschrift mit der Leselinie, unten die Regler für Tempo und Schrift">
</p>

## Was die App kann

- **Immer im Blick** – das Fenster liegt über allen anderen, auch über einer Videokonferenz oder der
  Aufnahme-Software. Mit „Durchsicht“ wird der Hintergrund halb durchsichtig, die Schrift bleibt deckend.
- **Steuern, ohne hinzusehen** – Start/Pause, Tempo und Zurückspringen per Kürzel aus jedem Programm heraus;
  das Fenster braucht dafür nicht den Fokus.
- **Schrift passt sich an** – etwa fünf bis sieben Wörter je Zeile, egal wie breit das Fenster ist. Der Regler
  „Schrift“ stellt nur noch fein ein (70–150 %).
- **Zweites Fenster** – derselbe Text auf einem zweiten Bildschirm, auf Wunsch gespiegelt, ohne Versatz. Wer dort
  sitzt, kann mitsteuern.
- **Dateien ablegen** – Word (`.docx`), PDF, Text/Markdown, RTF, ODT und HTML.
- **Bleibt auf deinem Rechner** – die App geht nicht ins Netz. Text und Einstellungen liegen lokal und sind beim
  nächsten Start wieder da.

## Installation

Die Pakete liegen unter **[Releases](https://github.com/krocon/promptilicious/releases/latest)**:

| System                                       | Datei                           |
| -------------------------------------------- | ------------------------------- |
| macOS (Apple Silicon und Intel, ab macOS 12) | `.dmg`                          |
| Windows                                      | `-setup.exe` oder `.msi`        |
| Linux                                        | `.deb`, `.rpm` oder `.AppImage` |

Die Pakete sind nicht mit einem Entwicklerzertifikat signiert. Deshalb fragt das System beim ersten Start nach:

- **macOS** meldet, dass die App nicht geprüft werden konnte. Dann unter _Systemeinstellungen → Datenschutz &
  Sicherheit_ „Dennoch öffnen“ wählen.
- **Windows** zeigt den SmartScreen-Hinweis: „Weitere Informationen“ → „Trotzdem ausführen“.

## Bedienung

1. Text ins Feld oben einfügen – oder eine Datei irgendwo auf das Fenster ziehen („Datei öffnen …“ geht auch).
2. **Start** drücken. Die dünne Linie in der Mitte ist die Leselinie: Dort steht, was gerade dran ist.
3. Mit **Tempo** (Zeilen pro Minute) so einstellen, dass du bequem mitkommst. Unten steht dazu, wie viele Wörter
   pro Minute das sind und wie lange der Text noch läuft.

„Text ausblenden“ nimmt das Textfeld aus dem Fenster, damit mehr Platz für die Laufschrift bleibt – der Text
selbst bleibt. „Text leeren“ löscht ihn. Oben an der Leiste lässt sich das Fenster verschieben.

### Kürzel

Aus jedem Programm (unter Windows und Linux `Alt` statt `⌥`):

| Kürzel        | Wirkung               |
| ------------- | --------------------- |
| `⌥⇧Leertaste` | Start / Pause         |
| `⌥⇧↑` / `⌥⇧↓` | schneller / langsamer |
| `⌥⇧←`         | 5 Sekunden zurück     |

Hält ein anderes Programm eines dieser Kürzel schon besetzt, nennt das Hauptfenster es unter dem Textfeld; die
übrigen funktionieren weiter.

In den Fenstern selbst (wenn nicht gerade das Textfeld den Fokus hat):

| Taste       | Wirkung                 | Wo                  |
| ----------- | ----------------------- | ------------------- |
| `Leertaste` | Start / Pause           | beide Fenster       |
| `↑` / `↓`   | schneller / langsamer   | beide Fenster       |
| `←`         | 5 Sekunden zurück       | beide Fenster       |
| `Pos1`      | zum Anfang              | beide Fenster       |
| Mausrad     | von Hand scrollen       | beide Fenster       |
| `M` / `H`   | spiegeln ↕ / spiegeln ↔ | nur zweites Fenster |
| `F`         | Vollbild                | nur zweites Fenster |

### Zweites Fenster und Spiegeln

„2. Fenster“ öffnet dieselbe Laufschrift noch einmal – gedacht für einen zweiten Bildschirm, zum Beispiel den
unter dem Glas eines Teleprompters. Beide Fenster zeigen in jedem Augenblick dieselbe Zeile an der Leselinie, auch
wenn sie unterschiedlich groß sind. Die Leiste des zweiten Fensters blendet sich nach drei Sekunden aus und kommt
mit einer Mausbewegung oder einem Tastendruck zurück; von dort lässt sich pausieren, das Tempo ändern und
zurückspringen.

<p align="center">
  <img src="docs/zweites-fenster.png" width="640" alt="Zweites Fenster mit oben/unten gespiegelter Laufschrift und eingeblendeter Leiste">
</p>

Gespiegelt wird je Fenster in zwei Richtungen, die sich einzeln schalten lassen:

- **Spiegeln ↕ (oben/unten)** ist der Normalfall am Teleprompter: Der Bildschirm liegt flach unter dem schrägen
  Glas, die Unterkante zum Sprecher. Das Glas vertauscht oben und unten, lässt links und rechts aber in Ruhe.
- **Spiegeln ↔ (links/rechts)** für einen Bildschirm, der andersherum liegt. Beides zusammen dreht das Bild um 180°.

### Dateien

| Format                            | geht                                                |
| --------------------------------- | --------------------------------------------------- |
| Word `.docx`, OpenDocument `.odt` | ja                                                  |
| PDF                               | ja, wenn sie Text enthält (keine gescannten Seiten) |
| Text, Markdown, RTF, HTML         | ja                                                  |
| altes Word-Format `.doc`          | nein – in Word als `.docx` speichern                |
| mit Kennwort geschützte Dateien   | nein                                                |

Eine abgelegte Datei ersetzt den bisherigen Text; die Laufschrift steht dann am Anfang und ist pausiert. Mehrere
Dateien auf einmal kommen hintereinander. Was eine Datei ist, entscheidet ihr Inhalt, nicht ihre Endung. Lässt
sich eine Datei nicht lesen, sagt eine Meldung warum, und der alte Text bleibt stehen. Grenzen: 50 MB je Datei und
200 000 Zeichen Text (das sind etwa drei Stunden Sprechzeit).

Bei PDFs werden die Zeilen eines Absatzes wieder zu Fließtext zusammengezogen, Silbentrennungen aufgelöst und
Seitenzahlen sowie Kopfzeilen entfernt. Manche chinesischen, japanischen und koreanischen PDFs bleiben leer.

## Entwicklung

Tauri 2 + Angular 22 (zoneless, Signals) + Rust. Gebraucht werden Node ≥ 22.22.3, pnpm 10, Rust stable ≥ 1.93 und
die [Voraussetzungen von Tauri](https://tauri.app/start/prerequisites/) für das jeweilige System.

```bash
pnpm install
pnpm dev        # die App im Entwicklungsmodus
```

| Befehl                                   | Zweck                                                                     |
| ---------------------------------------- | ------------------------------------------------------------------------- |
| `pnpm dev`                               | App mit `tauri dev` (startet das Frontend auf Port 1440)                  |
| `pnpm start`                             | nur das Frontend im Browser: http://localhost:1440                        |
| `pnpm test` · `pnpm lint` · `pnpm build` | Vitest, ESLint, Produktions-Build                                         |
| `pnpm rust:test` · `pnpm rust:lint`      | `cargo test`, `clippy -D warnings`                                        |
| `pnpm check`                             | alles zusammen (Format, Lint, Tests, Build, Rust) – vor jedem Commit grün |
| `pnpm tauri:build:mac`                   | `.app` und `.dmg` nach `src-tauri/target/release/bundle/`                 |

Im Browser ist das zweite Fenster dieselbe Seite mit `?view=mirror`: zwei Tabs (`/` und `/?view=mirror`) reichen,
um Laufschrift und Synchronisierung auszuprobieren. Immer-oben, Durchsicht und die globalen Kürzel gibt es nur in
der echten App.

### Wie es gebaut ist

```
src/app/core/prompter/     Zustand, Reducer, Zeilenumbruch, Synchronisierung – ohne DOM testbar
src/app/core/import/       Dateien → Text (läuft in der Seite, Rust sieht nie einen Pfad)
src/app/features/          Hauptfenster, zweites Fenster, die gemeinsame Laufschrift
src-tauri/src/             Fenster und globale Kürzel – nur, was eine Webseite nicht kann
```

Drei Entscheidungen tragen die App:

- **Ein Zustand, ein Besitzer.** Der Zustand gehört dem Hauptfenster. Jede Änderung ist ein Kommando; das zweite
  Fenster und die globalen Kürzel schicken Kommandos, das Hauptfenster rechnet und verteilt das Ergebnis.
- **Die Position kommt aus der Uhr.** Sie zählt in Zeilen und wird aus der Systemzeit berechnet
  (`Position + Tempo · vergangene Zeit`), nicht je Bild hochgezählt. Beide Fenster teilen dieselbe Uhr – deshalb
  gibt es keine Nachricht pro Frame und keinen Drift.
- **Den Zeilenumbruch macht die App, nicht der Browser.** Jedes Fenster bricht den Text an denselben Stellen um;
  nur so bedeutet „Zeile 12“ überall denselben Text, egal wie groß das Fenster ist.

Die verbindlichen Regeln zu Architektur, Angular-Mustern und Tests stehen in [CLAUDE.md](CLAUDE.md).

### Release

Version in `package.json` und `src-tauri/Cargo.toml` (+ `Cargo.lock`) anheben, committen, dann:

```bash
git tag v<Version> && git push origin v<Version>
```

GitHub Actions prüft, baut für macOS (universal), Windows und Linux und veröffentlicht das Release erst, wenn alle
drei Plattformen gebaut sind. Der Text des Release steht in `.github/release-notes.md`.

## Autor

Marc Kronberg · [github.com/krocon](https://github.com/krocon)
