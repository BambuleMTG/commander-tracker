# Commander Tracker

Private Web-App für eine Spielrunde: Magic: The Gathering Commander-Spiele erfassen, Rangliste (Multiplayer-Elo), Deck- und Spielerstatistiken, Decklisten und Lebenszähler.

- Oberfläche: reines HTML/CSS/JavaScript ohne Build-Schritt (`index.html`, `js/`, `css/`)
- Daten: Firebase Realtime Database (`js/AppData.js`), Regeln in `database.rules.json`
- Hosting: GitHub Pages

## Lokal testen

```powershell
powershell -ExecutionPolicy Bypass -File tools\serve.ps1
```

Dann `http://localhost:8080/` öffnen.

## Installieren
- **Als Web-App (Android und iPhone):** https://bambulemtg.github.io/commander-tracker/ öffnen → Browser-Menü → „Zum Startbildschirm hinzufügen“.
- **Android-App (APK):** https://github.com/BambuleMTG/commander-tracker/releases/download/apk/commander-tracker.apk herunterladen und öffnen. Die App lädt immer die aktuelle Version der Web-App. Admin-Anmeldung nur im Browser.
