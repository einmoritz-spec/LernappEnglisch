# Englisch – Lernapp für Klasse 5 bis 12

Eine Web-App zum Englischüben: Grammatik mit Erklärungen und Übungen in vier Stufen (Einfach, Mittel, Schwer, Profi), Themenwortschatz, False Friends, unregelmäßige Verben, Lese- und Hörtexte, Schreibaufgaben, Mediation, Übersetzen, Blitzrunden und Prüfungen.

Die App ist eine statische Seite ohne Build-Schritt und ohne Server-Logik. Sie läuft direkt auf **GitHub Pages**. Fortschritt, Wortliste und Karteikarten werden nur im Browser gespeichert (localStorage) und lassen sich über die Einstellungen als Datei sichern und wieder laden.

## Ordnerstruktur

```
index.html              Grundgerüst der Seite
css/app.css             gesamtes Design (Farben & Schriften ganz oben als Variablen)
js/
  main.js               Start und Navigation (#/bereich/unterbereich/eintrag/…)
  shell.js              Kopfzeile, Unterleiste, Seitenleiste, Tastenkürzel, Suche, Einstellungen
  data.js               lädt die Inhalte aus data/
  store.js              Speichern im Browser (Fortschritt, Wortliste, Karteikarten …)
  check.js              Antworten vergleichen (Kurzformen, BE/AE-Schreibweise, verschobene Zeitangaben …)
  mistakes.js           „Meine Fehler“ und Regel-Hinweise bei falschen Antworten
  dictionary.js         Rechtsklick-Übersetzung
  ex/                   ein Modul pro Übungsformat
  views/                Seiten (Startseite, Grammatikthema, Texte, Werkzeuge, Prüfung)
data/
  manifest.json         Inhaltsverzeichnis: Reiter → Unterbereiche → Einträge
  suche.json            Suchindex (wird erzeugt)
  dateien.json          Dateiliste für die Offline-Nutzung (wird erzeugt)
  grammatik/<bereich>/<thema>.json + .html   Übungen + Erklärung je Thema
  wortschatz/ lesen/ hoeren/ schreiben/ training/
  woerterbuch.json      Wörter für die Rechtsklick-Übersetzung
assets/                 Icon und Schriften (selbst gehostet)
sw.js, manifest.webmanifest   Offline-Nutzung und „Zum Startbildschirm hinzufügen“
tools/index.mjs         zählt Übungen, baut Suchindex und Dateiliste neu
tools/pruefen.mjs       prüft alle Inhaltsdateien auf typische Fehler
```

## Inhalte bearbeiten

Alle Inhalte liegen als JSON- bzw. HTML-Dateien in `data/`. Nach dem Bearbeiten am besten einmal prüfen:

```
node tools/pruefen.mjs
```

### Grammatikthema (`data/grammatik/…/<thema>.json`)

```json
{
  "id": "simple-present",
  "title": "Simple Present",
  "grade": 5,
  "explanation": "simple-present.html",
  "gapTexts": { "leicht": [ { "title": "…", "text": "I ___ (get up) at seven.", "blanks": [["get up"]] } ] },
  "exercises": {
    "leicht": [ [ { "sentence": "He ___ (play) football.", "answers": ["plays"] } ] ],
    "profi":  [ [ { "sentence": "Who ___ (live) there? — Nobody ___ (know).", "blanks": [["lives"], ["knows"]] } ] ]
  },
  "multipleChoice": [ { "title": "Runde 1", "items": [ { "question": "She ___ tea.", "options": ["like", "likes"], "correctIndex": 1 } ] } ]
}
```

- `___` markiert eine Lücke. Bei **einer** Lücke steht die Lösung in `answers` (Liste erlaubter Antworten), bei **mehreren** Lücken in `blanks` (eine Liste pro Lücke).
- Im Hinweis in Klammern steht immer die **Grundform**: `(not / play)`, bei Fragen mit Subjekt: `(you / ever / see)`.
- Kurzformen müssen nicht doppelt eingetragen werden: `doesn't` und `does not`, `I'll` und `I will` gelten automatisch als gleich, ebenso britische und amerikanische Schreibweise (`favourite`/`favorite`). Groß-/Kleinschreibung und Satzzeichen spielen keine Rolle.
- Die Stufen heißen `leicht`, `mittel`, `schwer`, `profi`. Jede Stufe enthält eine Liste von Runden.
- Die Erklärung (`.html`) ist normales HTML. Nützliche Bausteine: `<mark>` für Beispiele, `<div class="mistake-box">` für typische Fehler, `<div class="compare-box">` für Vergleiche.

### Übungssammlung (z. B. `data/training/…/*.json`)

```json
{ "title": "Satzstellung", "type": "order", "instruction": "optional", "sets": [ { "title": "Fragesätze", "items": ["Do you like tea?"] } ] }
```

Mögliche Werte für `type`:

| type | Aufbau eines Sets |
|---|---|
| `mc` | `items: [{question, options, correctIndex}]` |
| `truefalse` | `items: [{statement, true}]` |
| `match` | `pairs: [{left, right}]` |
| `order` | `items: ["Ganzer Satz."]` |
| `free` | `items: [{task, sentence?, answers}]` – Übersetzen, Korrigieren, Umformen |
| `sort` | `categories: […], items: [{text, cat}]`, optional `reflection: {prompt, sample}` |
| `gaptext` | `text` mit `___`, `blanks`, optional `words` (Wortkasten) |
| `spot` | Fehler finden: `items: [{sentence, wrong, answers}]` – `wrong` ist die Nummer des falschen Worts (ab 0) oder `[von, bis]` |
| `match` | Zuordnen / Satzhälften: `pairs: [{left, right}]` |
| `dialog` | Dialog mit Antwortauswahl: `situation`, `lines: [{who, text} \| {who: "you", options, correctIndex}]` |
| `speed` | `mode: "type"` mit `items: [{prompt, answer}]` oder `mode: "choice"` mit MC-Items |
| `anagram` | `items: [{context, answer}]` |
| `dictation` | `items: [{text}]` |
| `minpairs` | `pairs: [{a, ade, b, bde}]` |
| `mcreason` | MC-Items plus `reasons` und `correctReasonIndex` |
| `deen` | `items: [{german, wrong, correctAnswers, explanation}]` |
| `verbtable` | `verbs: [{base, past, pp, de}]` |

### Neuen Eintrag anlegen

1. Datei in `data/…` anlegen (am einfachsten eine vorhandene kopieren).
2. In `data/manifest.json` beim passenden Unterbereich unter `entries` eintragen:
   ```json
   { "id": "mein-thema", "title": "Mein Thema", "grade": 7, "type": "topic", "file": "grammatik/zeiten/mein-thema.json" }
   ```
   `type` ist `topic` (Grammatikthema), `exercise` (Übungssammlung), `vocab` (Vokabeln), `text` (Lese-/Hörtext), `open` (Schreibaufgabe), `verblist`, `exam`, `mistakes` (Meine Fehler) oder `daily` (Tagesmix).
3. `node tools/index.mjs` und danach `node tools/pruefen.mjs` ausführen. Das erste Skript muss nach **jeder** Änderung an `data/` laufen – sonst stimmen Fortschrittsbalken, Suche und Offline-Version nicht.

Neue Reiter oder Unterbereiche entstehen ebenfalls nur über `manifest.json`.

## Lokal ausprobieren

Die Seite lädt ihre Inhalte per `fetch` und muss deshalb über einen kleinen Webserver geöffnet werden (nicht per Doppelklick auf `index.html`):

```
python3 -m http.server 8000
```

Dann im Browser `http://localhost:8000` öffnen.

### Worauf beim Schreiben von Aufgaben achten

- Jede Lücke braucht einen Hinweis oder einen Zusammenhang, der genau eine Lösung zulässt – sonst alle richtigen Varianten in `answers` eintragen.
- Wortkästen (`words`) immer mit ein paar falschen Ablenkern, sonst ergibt sich die letzte Lösung von selbst. `tools/pruefen.mjs` meldet das.
- Multiple Choice: Ablenker ähnlich lang und ähnlich gebaut wie die Lösung; keine zweite Option, die ebenfalls richtig ist.

### Schreibaufgaben (`type: "open"`)

`prompt` oder `tasks: [{prompt, sample}]` (mehrere Teilaufgaben), `checklist`, optional `guide` (HTML: Aufbau, Redemittel, Tipps), `sourceTitle` + `sourceText` (Vorlage), `sourceLines` (Vorlage mit Zeilennummern), `sourceHtml` (z. B. Diagramm als SVG), `germanText` (Sprachmittlung), `wordCount`, `timeLimit`, `sampleSolution`.

Nachschlageseiten (Operatoren, Stilmittel) haben `type: "guide"` und zeigen eine HTML-Datei.

### Weitere Felder

- Grammatikthemen: optional `more` – weitere Übungen in beliebigen Formaten (`order`, `free`, `sort` …), jeweils mit `format`, `title`, `instruction`. Sie erscheinen unter „Mehr Übungen“.

- Vokabeln: jedes Wort kann ein `example` haben; das Wort im Satz steht in eckigen Klammern (`"I'm going to [apply for] a place."`). Daraus entstehen die Lückensätze.
- Lese- und Hörtexte: optional `trueFalse` – Aussagen mit den Antworten `richtig` / `falsch` / `nicht im Text` (`correctIndex` 0–2).
- Lückentexte und Lückensätze: mehrere richtige Lösungen als Liste (`["didn't go", "did not go"]`). Verschobene Zeitangaben („Yesterday I …“ / „I … yesterday“) und ein fehlendes „that“ nach *said/told* werden automatisch akzeptiert.

## Inhalte bis Klasse 12

Die Oberstufe (Klasse 10 Einführungsphase, 11/12 Qualifikationsphase) orientiert sich am Fachlehrplan Englisch Gymnasium Sachsen-Anhalt: Growing up, The Individual and Society, Aspects of Great Britain, The American Way of Life, The Human Experience, Challenges of Our Time – und vor allem die Textsorten der Schreibwerkstatt (Summary, Comment, Letter to the Editor, Review, kreatives Schreiben, Cartoon- und Statistikbeschreibung, Characterisation, Analysis, Speech, Bewerbung mit CV, Text umgestalten, Abitur-Komplettaufgabe, Sprachmittlung).

## Meine Klasse und Tagesmix

Auf der Startseite (oder in den Einstellungen) wählt man seine Klasse. Dann werden spätere Themen in der Seitenleiste blasser, die Prüfungen nehmen den Stoff bis zu dieser Klasse, und der **Tagesmix** (Training › Wiederholen) stellt jeden Tag eine feste Mischung zusammen: Grammatik aus noch nicht erledigten Themen, Multiple Choice, offene Fehler und Vokabeln aus niedrigen Karteikarten-Fächern. Wer an einem Tag ≥ 80 % schafft, verlängert seine Serie.

## Offline

Beim ersten Besuch speichert `sw.js` die ganze App samt Inhalten im Browser; danach funktioniert sie ohne Internet und lässt sich auf dem Handy über „Zum Startbildschirm hinzufügen“ wie eine App starten. Änderungen kommen beim übernächsten Öffnen an (beim ersten Öffnen werden sie im Hintergrund geladen).

## Veröffentlichen mit GitHub Pages

Im Repository unter **Settings → Pages** bei „Source“ *Deploy from a branch* wählen, Branch `main` und Ordner `/ (root)`. Nach etwa einer Minute ist die App unter `https://<benutzername>.github.io/LernappEnglisch/` erreichbar. Jeder Push auf `main` aktualisiert die Seite automatisch.

## Bedienung

| Taste | Wirkung |
|---|---|
| ← / → | vorheriger / nächster Unterbereich |
| ↑ / ↓ | vorheriger / nächster Eintrag in der Seitenleiste |
| Strg + ← / → | vorheriger / nächster Reiter |
| F | Suche über alle Inhalte |
| H | Kopfzeile aus- und einblenden |
| Esc | zurück |
| Rechtsklick oder langes Drücken auf ein englisches Wort (überall) | Übersetzung anzeigen und automatisch in die Wortliste übernehmen |
| Enter in einer Lücke | zur nächsten Lücke, in der letzten: prüfen |

## Lizenzen

Die Schriften liegen in `assets/fonts` und stehen unter der SIL Open Font License 1.1 (Bricolage Grotesque, Lexend) – siehe die beiliegenden Lizenzdateien. Es werden keine externen Dienste geladen.
