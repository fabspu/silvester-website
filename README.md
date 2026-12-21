# Jahresrückblick zu Silvester

Eine kleine Website, um an Silvester das Jahr zu reflektieren: Fragen als Kartendeck, eine freiwillige Bonusrunde, Feuerwerk über einer nächtlichen Skyline und eine Zeitkapsel, die erst ein Jahr später aufgeht.

## So funktioniert es

1. Seite öffnen, Namen eintragen, Fragen beantworten. Der Zwischenstand bleibt im Browser gespeichert.
2. Die Vorhersagen für das neue Jahr (und in der Bonusrunde der Brief an das Zukunfts-Ich) werden mit einem Wachssiegel versiegelt.
3. Am Ende die Jahreskarte als PDF herunterladen. Das PDF enthält alle Antworten lesbar und die Zeitkapsel verschlüsselt.
4. Nächstes Silvester das PDF über „Zeitkapsel öffnen“ hochladen. Ab dem 31.12. des Folgejahres lässt sich das Siegel brechen. Die übrigen Antworten erscheinen dann bei den Fragen zum Vergleich.

Alles läuft im Browser. Es gibt kein Backend, und keine Antworten verlassen das Gerät. Die Verschlüsselung der Zeitkapsel ist ein Siegel unter Freunden: Der Schlüssel steckt in der Seite.

## Dateien

- `fragen.toml`: alle Fragen, zum Bearbeiten ohne Programmierkenntnisse
- `index.html`, `style.css`, `app.js`: die ganze Seite, ohne Build-Schritt
- `vendor/pdf-lib.min.js`: [pdf-lib](https://github.com/Hopding/pdf-lib) 1.17.1 (MIT) zum Erstellen und Lesen der PDFs
- `vendor/smol-toml.min.js`: [smol-toml](https://github.com/squirrelchat/smol-toml) 1.9.1 (BSD-3-Clause) zum Lesen von `fragen.toml`

## Lokal starten

```bash
python3 -m http.server 8000
```

Dann `http://localhost:8000` öffnen. Die Seite braucht `http://localhost` oder HTTPS, weil die Verschlüsselung die Web Crypto API nutzt.

## Fragen ändern

Alle Fragen stehen in [`fragen.toml`](fragen.toml), einer einfachen Textdatei. Am einfachsten geht das direkt auf GitHub: Datei öffnen, auf den Stift klicken, ändern, unten „Commit changes“. Nach ein paar Minuten ist die neue Version live.

Eine Frage sieht so aus:

```toml
[[frage]]
id = "moment"
teil = "Rückblick"
frage = "Was war dein schönster Moment?"
hinweis = "Denk an einen Tag, eine Begegnung oder ein Gefühl."
platzhalter = "Mein schönster Moment war …"
karte = "Schönster Moment"
```

Alle Möglichkeiten (Bonusrunde, Zeitkapsel, mehrere Felder, Skala, Kurve, `{jahr}` und `{nächstes_jahr}`) sind oben in der Datei erklärt. Wenn etwas nicht stimmt, zeigt die Seite statt der Fragen an, in welcher Zeile der Fehler steckt.

Wichtig: Die `id` einer Frage nicht mehr ändern, sobald sie einmal benutzt wurde. Darüber findet die Seite nächstes Jahr die alten Antworten zum Vergleich.

## Jedes Jahr wieder

Das Jahr wird aus dem Datum bestimmt (bis Mitte Januar zählt noch das alte Jahr). Zeitkapseln aus früheren Jahren lassen sich auch dann öffnen, wenn sich die Fragen inzwischen geändert haben: Die Überschriften stecken mit in der Zeitkapsel.
