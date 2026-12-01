# 001 – Dateien ins Fenster ziehen

## Worum es geht

Bisher kommt der Text nur über das Textfeld in die App: Datei öffnen, alles markieren, kopieren, einfügen.
Mein Manuskript liegt aber meist als Word-Datei oder PDF vor. Ich möchte die Datei aus dem Finder (bzw. Explorer)
einfach auf das Hauptfenster ziehen, und ihr Text läuft dann im Teleprompter.

Lies zuerst `CLAUDE.md` – die Architekturregeln dort gelten auch hier.

## Was ich sehen will

- **Ablegen überall im Hauptfenster**, nicht nur auf dem Textfeld – auch dann, wenn das Textfeld ausgeblendet ist.
  Solange ich eine Datei über das Fenster halte, zeigt es deutlich, dass es sie annimmt (z. B. ein Schleier mit
  „Datei hier ablegen“). Der Hinweis verschwindet, wenn ich das Fenster wieder verlasse oder abbreche.
- **Der Text der Datei ersetzt den bisherigen Text.** Danach steht die Laufschrift am Anfang und ist pausiert – eine
  neue Datei ist ein neues Manuskript. Mehrere Dateien auf einmal kommen hintereinander, mit einer Leerzeile dazwischen.
- **Formate**: Word (`.docx`), PDF, reiner Text (`.txt`, `.md`), dazu `.rtf`, `.odt` und `.html`. Alles andere wird
  als Text gelesen, wenn es Text ist; sonst kommt eine Meldung. Das alte binäre `.doc` muss nicht gehen – dann aber
  mit dem Hinweis, die Datei als `.docx` zu speichern.
- **Nur der reine Text zählt.** Keine Formatierung, keine Bilder, keine Kommentare. Absätze bleiben Absätze,
  Markdown bleibt, wie es ist.
- **PDF braucht Nacharbeit, und daran hängt die Qualität.** In einer PDF ist jede Layoutzeile ein eigenes Stück Text.
  `wrapText` nimmt aber jeden Zeilenumbruch im Text als festen Umbruch – ohne Nacharbeit läuft der Text in
  zerhackten halben Zeilen durch. Die Zeilen eines Absatzes gehören deshalb zu einem Absatz zusammengezogen
  (Silbentrennung am Zeilenende wieder verbunden), Absätze bleiben getrennt. Seitenzahlen und Kopf-/Fußzeilen zu
  entfernen ist schön, aber kein Muss.
- **Fehler sagen, was los ist** – auf Deutsch, sichtbar auch bei ausgeblendetem Textfeld, und der bisherige Text
  bleibt stehen. Mindestens diese Fälle: Format nicht lesbar, PDF ohne Text (gescannt), Datei geschützt oder
  beschädigt, Datei zu groß.
- **Das zweite Fenster** bekommt den neuen Text wie jede andere Änderung über die Synchronisierung. Eine Datei
  dort abzulegen tut nichts.
- **Nichts Bestehendes geht kaputt**: markierten Text im Textfeld zu verschieben oder aus einem anderen Programm
  hineinzuziehen funktioniert wie bisher – die neue Logik reagiert nur auf Dateien.
- Läuft gerade ein Text, darf das Einlesen ihn nicht ruckeln oder einfrieren lassen.

## Was ich schon weiß

**Der Weg, den ich empfehle: HTML5-Drag-and-drop im Frontend, Dateien über die File API lesen.** Dateien lesen kann
eine Webseite selbst, also muss Rust dafür nicht wachsen („Rust bleibt dünn“), es braucht weder ein neues Command
noch ein neues Recht in der Capability, und es funktioniert genauso unter `pnpm start` im Browser – dort lässt es
sich auch prüfen. Der andere Weg wären Tauris eigene Drop-Events mit Dateipfaden und das Einlesen in Rust; das
brächte Pfade als freie Parameter oder Logik in Rust, und der Browser bliebe außen vor. Nimm ihn nur, wenn der
erste Weg an etwas Handfestem scheitert, und sag mir dann, woran.

Dazu gehört:

- Tauri fängt Datei-Drops standardmäßig selbst ab; unter Windows kommen die HTML5-Events dann gar nicht im Webview
  an. Für das Hauptfenster heißt der Schalter `dragDropEnabled: false` (`tauri.conf.json`), für das zweite Fenster
  `disable_drag_drop_handler()` am Builder in `windows.rs`.
- Ist der Schalter aus, öffnet das Webview eine abgelegte Datei selbst und ersetzt damit die App, sobald niemand
  `dragover`/`drop` abfängt. Das muss in **beiden** Fenstern verhindert sein, auch im zweiten, das sonst nichts tut.
- Der Text geht wie alles andere über `PrompterStore.dispatch()` – kein Weg am Store vorbei, keine neue
  `SyncMessage`. `setText` behält heute den Platz im Text; „am Anfang, pausiert“ muss also dazukommen.
- Das Auslesen der Formate gehört nach `core/` (z. B. `core/import/`), so weit wie möglich ohne DOM testbar; die
  Nacharbeit für PDF als reine Funktion. Das Hauptfenster kümmert sich nur um Ziehen, Ablegen und die Meldung.
- **Abhängigkeiten sparsam und begründet.** `.docx` und `.odt` sind ZIP-Archive mit XML – dafür reicht ein kleiner
  Entpacker plus `DOMParser`; eine ganze Word-Bibliothek wäre zu viel, weil nur der Text gebraucht wird. Für PDF
  führt an einer Bibliothek (pdf.js o. Ä.) kaum ein Weg vorbei; sie ist groß und soll erst beim ersten PDF
  nachgeladen werden, nicht beim Start.
- **Achtung CSP.** `devCsp` ist `null`, im Entwicklungsmodus fällt also nichts auf. Im gebauten Paket gilt
  `script-src 'self'` und `connect-src` nur für IPC: ein Worker, nachgeladene Chunks, `fetch` auf eigene Dateien
  (bei pdf.js etwa Zeichentabellen) oder `eval` können dort scheitern. Deshalb im gebauten Paket prüfen
  (`pnpm tauri:build:mac`), nichts von einem CDN laden, und die CSP nur so weit öffnen wie nötig – mit Begründung.
- **Größe begrenzen.** Der ganze Text liegt im `localStorage` und geht als eine Nachricht ans zweite Fenster. Ein
  Roman als PDF darf die App nicht aufhängen: sinnvolle Obergrenze, darüber eine Meldung.
- Alle neuen Texte nach `core/texts/texts.ts`; der Ablege-Hinweis und die Meldung sind für Screenreader erkennbar
  (`role="status"` bzw. `alert`).

## Fertig ist es, wenn

- Tests da sind: das Auslesen je Format mit kleinen echten Beispieldateien, die PDF-Nacharbeit, und im
  Hauptfenster das Ablegen (Text ersetzt, am Anfang, pausiert), die Fehlermeldung und dass gezogener Text
  unberührt bleibt; im zweiten Fenster, dass ein Drop nichts auslöst.
- du es selbst ausprobiert hast: im Browser (`pnpm start`), in der App (`pnpm dev`) und im gebauten Paket – je
  eine `.docx`, eine PDF mit mehreren Seiten und eine `.txt`, dazu eine gescannte PDF für die Meldung. Wenn du für
  die Probe Dateien brauchst, lege sie unter `temp/` an.
- `CLAUDE.md` nachgezogen ist (§1 Funktion, §3 Layout, §4 neue Abhängigkeiten und die Sache mit `dragDropEnabled`).
- `pnpm check` grün ist und dieser Prompt in `prompts/done/` liegt. Kein Commit ohne meine Anweisung.

Sag mir am Ende, was geht, welche Abhängigkeiten dazugekommen sind und warum, und was du nicht prüfen konntest
(Windows und Linux zum Beispiel).
