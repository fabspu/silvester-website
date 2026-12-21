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

Ein Block reicht: kopieren, Texte ändern, fertig. Wenn etwas nicht stimmt, zeigt die Seite statt der Fragen an, in welcher Zeile der Fehler steckt.

### Alle Einträge einer Frage

| Eintrag | Bedeutung |
|---|---|
| `id = "moment"` | **Pflicht.** Kurzer Name ohne Leerzeichen und Umlaute, nur für die Technik. Jede Frage braucht eine eigene. |
| `frage = "…"` | **Pflicht.** Die Frage selbst. |
| `teil = "…"` | Überschrift oben rechts auf der Karte, z. B. `"Rückblick"`. Im PDF stehen Fragen mit gleichem Teil zusammen. |
| `hinweis = "…"` | Kleiner Text unter der Frage. |
| `platzhalter = "…"` | Grauer Beispieltext im leeren Antwortfeld. |
| `bonus = true` | Die Frage gehört zur freiwilligen Bonusrunde. |
| `zeitkapsel = true` | Die Antwort wird versiegelt und lässt sich erst nächstes Silvester wieder öffnen. |
| `kurz = "…"` | Nur bei Zeitkapsel-Fragen: Überschrift beim Öffnen, z. B. `"Brief an dich"`. |
| `karte = "…"` | Die Antwort steht am Ende auf der Jahreskarte, mit diesem Text als Überschrift. |
| `karte_oben = true` | Die Antwort steht groß ganz oben auf der Jahreskarte (für die drei Wörter). |
| `lang = true` | Extra großes Textfeld, z. B. für einen Brief. |
| `felder = ["Mehr", "Weniger"]` | Mehrere kleine Felder statt einem großen. `platzhalter` ist dann auch eine Liste. |
| `art = "skala"` | Schieberegler von 1 bis 10. Optional mit `beschriftung = ["zum Vergessen", "legendär"]`. |
| `art = "kurve"` | Vier Regler, einer pro Quartal, die eine Kurve zeichnen. |

In allen Texten wird `{jahr}` zum aktuellen und `{nächstes_jahr}` zum nächsten Jahr.

### Stolperfallen

- Texte stehen immer in `"Anführungszeichen"`. `true` und `false` nicht.
- Anführungszeichen *im* Text: „deutsche“ nehmen, die stören nicht.
- Text über mehrere Zeilen: mit drei Anführungszeichen anfangen und aufhören, also `hinweis = """Erste Zeile` und in der nächsten Zeile `zweite Zeile"""`.
- Zeilen, die mit `#` anfangen, sind Kommentare und werden ignoriert.

Wichtig: Die `id` einer Frage nicht mehr ändern, sobald sie einmal benutzt wurde. Darüber findet die Seite nächstes Jahr die alten Antworten zum Vergleich.

## Jedes Jahr wieder

Das Jahr wird aus dem Datum bestimmt (bis Mitte Januar zählt noch das alte Jahr). Zeitkapseln aus früheren Jahren lassen sich auch dann öffnen, wenn sich die Fragen inzwischen geändert haben: Die Überschriften stecken mit in der Zeitkapsel.
