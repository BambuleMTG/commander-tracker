# Apps-Script-Helfer einrichten

Der Helfer ist ein eigenes, kleines Apps-Script-Projekt. Er erledigt, was im Browser nicht geht: KI-Beschreibung (Gemini), Combo-Prüfung (Commander Spellbook), Scryfall-Ersatzweg und das wöchentliche Backup nach Google Drive. Kostenlos, läuft bei Google, dein PC muss nicht an sein.

## 1. Projekt anlegen
1. https://script.google.com öffnen → **Neues Projekt**. Oben links den Namen auf `Commander Tracker Helfer` ändern.
2. Den ganzen Inhalt von `Code.gs` löschen und den Inhalt von `Helfer.gs` einfügen. Speichern (💾).
3. Links ⚙️ **Projekteinstellungen** → Haken bei **„Manifestdatei „appsscript.json“ im Editor anzeigen“**.
4. Zurück zum Editor (`< >`), `appsscript.json` öffnen, alles ersetzen durch den Inhalt von `appsscript.json` aus diesem Ordner. Speichern.

## 2. Gemini-Key übernehmen
1. Im **alten** Apps-Script-Projekt: ⚙️ Projekteinstellungen → ganz unten **Skripteigenschaften** → Wert von `GEMINI_KEY` kopieren.
2. Im **neuen** Projekt: ⚙️ Projekteinstellungen → **Skripteigenschaft hinzufügen** → Name `GEMINI_KEY`, Wert einfügen → Speichern.
   (Alternative: Key in `setGeminiKey` eintragen, ausführen, Key wieder löschen.)
3. Optional: Skripteigenschaft `GEMINI_MODEL` legt das Modell fest (Standard `gemini-3.5-flash-lite`). Wenn Google ein Modell abschaltet, hier ändern, ohne neu bereitzustellen.

## 3. Testen und berechtigen
1. Oben in der Funktionsauswahl `testAll` wählen → **Ausführen**.
2. Google fragt nach Berechtigungen → dein Konto wählen → „Erweitert“ → „Zu Commander Tracker Helfer wechseln (unsicher)“ → **Zulassen**. Das ist normal bei eigenen Skripten.
3. Im Protokoll sollten stehen: Gemini-Key `true`, eine Combo, ca. 50 Game Changers, 1 Karte, und die Zahl der Spiele und Decks aus Firebase.

## 4. Als Web-App bereitstellen
1. Oben rechts **Bereitstellen → Neue Bereitstellung** → Zahnrad → **Web-App**.
2. Ausführen als: **Ich**. Zugriff: **Jeder**. → **Bereitstellen**.
3. Die **Web-App-URL** (endet auf `/exec`) kopieren und Claude geben. Sie kommt in `js/AppData.js` (`App.helperUrl`).

Später Code ändern: **Bereitstellen → Bereitstellungen verwalten → ✏️ → Version: Neue Version → Bereitstellen**. Die URL bleibt gleich.

## 5. Wöchentliches Backup einschalten
1. Funktion `installBackupTrigger` wählen → **Ausführen**.
2. In Google Drive erscheint der Ordner **Commander Tracker Backups** mit einer JSON-Datei und einer Tabelle. Ab dann jeden Montag ca. 4 Uhr, die letzten 8 bleiben.
3. Wiederherstellen: Firebase-Konsole → Realtime Database → ⋮ → **JSON importieren** → die JSON-Datei wählen (ersetzt die ganze Datenbank; der Admin-Eintrag ist im Backup enthalten).

## 6. Push-Nachrichten (Lobby-Einladung)
Der Helfer schickt eine Nachricht an alle eingeladenen Spieler, sobald ein Anzeige-Gerät eine Lobby erstellt. Kostenlos (Firebase Cloud Messaging).
1. Den ganzen Inhalt von `Helfer.gs` **und** `appsscript.json` neu einfügen (beide haben sich geändert). Speichern.
2. Funktion `testPush` wählen → **Ausführen**. Google fragt nach der neuen Berechtigung „Firebase Cloud Messaging“ → **Zulassen**.
3. Im Protokoll steht, wie viele Geräte angemeldet sind. Am Anfang sind es 0; schalte zuerst auf deinem Handy die 🔔 in der App ein und führe `testPush` dann nochmals aus.
4. **Bereitstellen → Bereitstellungen verwalten → ✏️ → Version: Neue Version → Bereitstellen** (URL bleibt gleich).

**Falls `testPush` einen Fehler 403 meldet** (Google lässt dein Konto nicht direkt senden), mit Dienstkonto:
1. Firebase-Konsole → ⚙️ Projekteinstellungen → **Dienstkonten** → **Neuen privaten Schlüssel generieren** → JSON-Datei wird heruntergeladen.
2. Apps Script → ⚙️ Projekteinstellungen → **Skripteigenschaft hinzufügen** → Name `FCM_SA`, Wert = der **ganze Inhalt** der JSON-Datei → Speichern.
3. Die JSON-Datei danach löschen (sie ist geheim und gehört nie ins Repo oder in einen Chat). `testPush` nochmals ausführen.

## 7. Halbjahres-Rückblick: Nachricht am 1. Januar und 1. Juli
Am 1. Januar und 1. Juli um ca. 10 Uhr bekommen alle mit eingeschalteter 🔔 die Nachricht „Euer Rückblick … ist da“. Antippen öffnet den Rückblick in der App. Gesendet wird pro Halbjahr nur einmal und nur, wenn es mindestens 3 Spiele gab.
1. Den ganzen Inhalt von `Helfer.gs` neu einfügen. Speichern.
2. Funktion `installWrappedTrigger` wählen → **Ausführen** (Google fragt evtl. nochmals nach Berechtigungen → Zulassen).
3. Zum Prüfen `testWrapped` ausführen: Das Protokoll zeigt, wie viele Spiele im letzten Halbjahr sind und wie viele Geräte angemeldet sind. Es wird **nichts** gesendet.
4. Keine neue Bereitstellung nötig (der Trigger läuft direkt im Skript). Wer trotzdem neu bereitstellt: **Bereitstellen → Bereitstellungen verwalten → ✏️ → Neue Version**.
