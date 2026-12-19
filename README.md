# Jahresrückblick zu Silvester

Eine kleine Website, um an Silvester das Jahr zu reflektieren: 15 Fragen als Kartendeck, eine freiwillige Bonusrunde, Feuerwerk über einer nächtlichen Skyline und eine Zeitkapsel, die erst ein Jahr später aufgeht.

## So funktioniert es

1. Seite öffnen, Namen eintragen, Fragen beantworten. Der Zwischenstand bleibt im Browser gespeichert.
2. Die Vorhersagen für das neue Jahr (und in der Bonusrunde der Brief an das Zukunfts-Ich) werden mit einem Wachssiegel versiegelt.
3. Am Ende die Jahreskarte als PDF herunterladen. Das PDF enthält alle Antworten lesbar und die Zeitkapsel verschlüsselt.
4. Nächstes Silvester das PDF über „Zeitkapsel öffnen“ hochladen. Ab dem 31.12. des Folgejahres lässt sich das Siegel brechen. Die übrigen Antworten erscheinen dann bei den Fragen zum Vergleich.

Alles läuft im Browser. Es gibt kein Backend, und keine Antworten verlassen das Gerät. Die Verschlüsselung der Zeitkapsel ist ein Siegel unter Freunden: Der Schlüssel steckt in der Seite.

## Dateien

- `index.html`, `style.css`, `app.js`: die ganze Seite, ohne Build-Schritt
- `vendor/pdf-lib.min.js`: [pdf-lib](https://github.com/Hopding/pdf-lib) 1.17.1 (MIT) zum Erstellen und Lesen der PDFs

## Lokal starten

```bash
python3 -m http.server 8000
```

Dann `http://localhost:8000` öffnen. Die Seite braucht `http://localhost` oder HTTPS, weil die Verschlüsselung die Web Crypto API nutzt.

## Jedes Jahr wieder

Das Jahr wird aus dem Datum bestimmt (bis Mitte Januar zählt noch das alte Jahr). Fragen lassen sich in `app.js` oben in `MAIN`, `Q15`, `BONUS_OPEN` und `BONUS_SEALED` ändern. Die `id` einer Frage sollte gleich bleiben, damit der Vergleich mit dem Vorjahr funktioniert.
