# 🦊 Lernwelt mit Flo – interaktives Lerntool für Vorschul- und Schulkinder

Eine umfangreiche, kindgerechte Lern-App für Kinder im letzten Kindergartenjahr (5–6 Jahre)
bis zum Ende der ersten Klasse, die **ohne Lesefähigkeit** bedienbar ist: Alle Aufgaben liest Flo, der Fuchs, vor.
In sieben Lernwelten gibt es **38 Lernspiele und 12 Wissensreisen** mit jeweils mehreren
Schwierigkeitsstufen, die sich automatisch an das Kind anpassen. **Flos Reise** führt
Schritt für Schritt über einen Lernpfad mit acht Kapitel-Orten, im **Forscherbuch** sammelt
das Kind Wissenskarten. Für Schulkinder gibt es **drei Schul-Inseln mit 20 weiteren Spielen**,
**Flos Kino mit 12 Erklärfilmen** und **Flos Reise Teil 2**.

- 🔌 **Ohne Installation, ohne Internet:** `index.html` im Browser öffnen – fertig.
- 🔒 **Ohne Werbung, Tracker, Konten oder Käufe.** Alle Daten bleiben auf dem Gerät.
- 📱 **Für Tablet, Smartphone und Computer** (Touch, Maus, Stift).
- 🗺️ **Flos Reise:** ein aufeinander aufbauender Lernpfad (Spiralcurriculum) mit Geschichten und Schatzkisten.
- 🔭 **Forscherwelt:** Sachwissen über Natur, Körper und Welt als Bildergeschichten zum Mitmachen.
- 👪 **Elternbereich** mit Lernstand, Empfehlungen, Bildschirmzeit-Einstellungen und Pädagogik-Tipps.

---

## Schnellstart

| Weg | So geht's |
| --- | --- |
| **Direkt öffnen** | Ordner `vorschul-lernwelt` herunterladen und `index.html` doppelklicken (Chrome, Edge, Safari oder Firefox). |
| **Lokaler Server** (für Offline-App/Installation) | Im Ordner `python3 -m http.server 8000` ausführen und `http://localhost:8000` öffnen. |
| **Im Netz (z. B. GitHub Pages)** | Ordner veröffentlichen. Über HTTPS lässt sich die Lernwelt auf dem Tablet als App installieren und läuft danach offline (Service Worker). |

**Offline/Service Worker:** `sw.js` holt beim Installieren alle Dateien mit `cache: 'reload'` (am HTTP-Cache vorbei, auch hinter Hosts mit `Cache-Control: max-age`, z. B. GitHub Pages) und revalidiert im Betrieb mit `no-cache`. Nach einer Änderung die Version `CACHE` in `sw.js` erhöhen (aktuell `lernwelt-v32`). Die Sprachpakete `app*` und `common*` (ca. 30 MB, beim Start gebraucht) werden nach dem Aktivieren im Hintergrund vorab gespeichert (best effort, Obergrenze 40 MB); `fill*`/`parts*` (zusammen > 60 MB) und Filme erst beim Gebrauch. Test: Suite `unit`, Prüfung „sw“ (lokaler Server mit `max-age=600`).

**Vorlesestimme:** Flo spricht mit einer natürlichen, neuronalen Stimme. Alle Sätze der App
wurden vorab mit [Kyutai Pocket TTS](https://github.com/kyutai-labs/pocket-tts) aufgenommen und
liegen als kleine MP3-Pakete in `js/voice/`. Es braucht also weder Internet noch ein Konto oder
einen API-Schlüssel. Pro Spiel wird nur das passende Paket geladen. Fehlt für einen Satz eine
Aufnahme (z. B. bei seltenen Zufallskombinationen), springt die Stimme des Geräts ein. Im
Elternbereich kann man stattdessen dauerhaft eine Gerätestimme wählen. Am natürlichsten klingen
Microsoft Edge („Katja Online“, „Seraphina“), Google Chrome („Google Deutsch“) und auf iPad/iPhone
eine erweiterte Stimme unter *Einstellungen → Bedienungshilfen → Gesprochene Inhalte → Stimmen*.

**Elternbereich:** Schloss-Symbol 🔒 oben rechts auf der Weltkarte → **Elternpasswort** eingeben (Standard `admin`, siehe „Klasse 4“). Das ist eine Kindersicherung, kein Sicherheitsmerkmal.
Dort zuerst den **Namen des Kindes** eintragen – Flo spricht es dann persönlich an.

---

## Nur Großbuchstaben in Vorschule und Klasse 1 🔠

Solange die Lernstufe „Vorschule“ oder „Klasse 1“ eingestellt ist, sieht das Kind ausschließlich Großbuchstaben in Druckschrift (ß erscheint als SS): `js/core/schrift.js` (`LT.schrift.nurGross()`) und `css/schrift.css` für alle Texte im Dokument, ein kleiner Zusatz für Canvas-Texte (3D-Welt, Sammelbilder). Elternbereich und Elterndialoge bleiben normal geschrieben, ab Klasse 4 bleibt alles wie gewohnt. Aufgaben, die nur mit Kleinbuchstaben Sinn ergeben, sind in diesen Stufen umgebaut: ähnlich aussehende Großbuchstaben statt „groß/klein zuordnen“, schwierigere Großbuchstaben statt Kleinbuchstaben beim Nachspuren, Satzbau und Fehlersuche ohne Großschreibung; die Lese-Treppe nimmt dort immer „nur Großbuchstaben“. Groß- und Kleinschreibung wird in diesen Stufen also nicht geübt. Die gesprochenen Sätze sind unverändert aufgenommen. Auch die Erklärfilme und ihre Plakate sind in Großbuchstaben gerendert (nur Vorschule und Klasse 1 sehen Flos Kino; die Tonspur ist unverändert). Bereits auf einem Gerät gespeicherte Filme ersetzt der Service Worker im Hintergrund, beim ersten Ansehen nach dem Update kann noch die alte Fassung laufen. Test: `node tests/smoke.js --suite=schrift`.

## Flos Reise – Schritt für Schritt lernen 🗺️

Der große orange Knopf auf der Weltkarte öffnet einen geschwungenen Pfad durch **acht Orte**:
🌳 Zauberwald → 🚜 Bauernhof → 🏖️ Meeresküste → ⛰️ Berge → 🏜️ Wüste → ❄️ Eiswelt →
🚀 Weltraum → 🏰 Schloss des Wissens. Jeder Ort hat 9 Stationen (insgesamt 72).

- **Echte 3D-Reise in allen 16 Kapiteln (Teil 1 und Teil 2):** Statt der Karte wandert Flo durch
  eine 3D-Landschaft mit eigenem Himmel, Gelände, Wegfarbe, Wahrzeichen am Horizont und Tieren.
  Jede Station ist ein eigener Ort mit dem Gegenstand zu ihrem Zeichen; nach einer geschafften
  Station läuft Flo sichtbar weiter (Antippen überspringt), am Ende öffnet sich die Schatzkiste in
  3D und das Tor zum nächsten Ort. Wischen blickt den Weg entlang, der Kompass-Knopf klappt alle
  Orte auf. Ohne 3D (Einstellung aus, kein WebGL, Lade- oder Baufehler) bleibt die flache Karte.
  Aufbau in `js/world3d/reise/`: `engine.js` (Kamera, Weg, Schilder, Laufen, Feier; dort steht der
  Themen-Vertrag), `welt.js` (Baukasten: Pflanzen, Häuser, Wasser, Tore), `figuren.js` (Tiere und
  Leute), `sinnbilder.js` (Gegenstände der Stationen), `themen/<kapitel>.js` (ein Kapitel, eine
  Datei). Budget je Bild in hoher Qualität: höchstens 250 Zeichenaufrufe und 350 000 Dreiecke
  (Job `reise3d` in der Suite `3d`), Schatten-Durchgang mitgezählt.
- **Hochglanz (`reise/glanz.js`):** echte weiche Schatten der tiefstehenden Sonne (Figuren,
  Stationen, Bauten; Bäume über eine einfache Ersatzform – alles vereinfacht in einem Netz, das nur
  in die Schattenkarte gezeichnet wird: 1 Zeichenaufruf, feste Dreiecks-Obergrenze, Auswahl nach
  der Lage am Weg), dazu
  Kontaktschatten, Lichthöfe an leuchtenden Dingen, ferne Hügelketten, Vogelschwarm, beim Ankommen
  Konfetti und Lichtring. Kein Nachbearbeiten und keine eigenen Render-Ziele. Ohne Schatten läuft
  die Szene weiter, wenn die Stufe `low` ist, WebGL beim ersten Schattenbild einen Fehler meldet,
  die Leinwand leer bliebe oder die Bildrate im Schnitt unter 30 je Sekunde fällt (dann für den
  Rest der Sitzung). Damit dafür Platz im Budget ist, zeichnet die Engine von Pflanzen und Deko nur,
  was im Blickfeld steht. Vögel und Lichthöfe gibt es nur, solange Schatten gezeichnet werden.
- **Auch die Inseln sind 3D-Wanderungen:** Wer eine Insel antippt, sieht (bei laufender 3D-Welt)
  statt des Kartenrasters eine Landschaft mit Weg; jedes Spiel ist eine Station, sein Schild ist die
  bisherige Spielkarte (1. Tippen nennt das Spiel und Flo läuft hin, 2. Tippen startet; ✨, 👑,
  Stufenpunkte und 🌱 wie gehabt). Alle Stationen sind frei wählbar; erreichbar per Wischen oder mit
  den großen Pfeilen; die Punkte unten zeigen, wie viele Spiele es gibt. Nach dem Antippen bleiben
  Kamera und Schild stehen (zweimal auf dieselbe Stelle startet). Ein Schild, das ausweichen muss,
  hängt an einem Faden zu seinem Gegenstand. Aus dem Spiel geht es zurück zur selben Station. Ohne
  3D (auch wenn der WebGL-Kontext verloren geht) und auf der Kino-Insel bleibt es beim
  Kartenraster. Aufbau: `js/core/insel3d.js` (welches Thema je Insel, Schilder, Pfeile,
  Rückfall), `css/insel3d.css`, die Engine mit `kapitel.insel` (keine Kiste, kein Tor). Test: Job
  `inseln3d` in der Suite `3d`.
- **Eine Station = ein Spiel auf einer festen Stufe** (optional mit Parametern, z. B. einem
  Buchstaben-Paket). Die leuchtende Station ist die nächste, gesperrte Stationen sind sichtbar,
  aber mit Schloss verschlossen. Flo steht auf dem Pfad und hüpft zur nächsten Station, sobald
  die Station **geschafft** ist.
- **Können statt „eine Runde reicht“:** Geschafft ist eine Station, wenn mindestens 60 % der
  Aufgaben auf Anhieb gelingen (gemerkt als „bestanden“) – oder nach der zweiten beendeten Runde
  (niemand hängt fest; gemerkt als „durchgespielt“). Darunter bleibt sie offen, und die zweite
  Runde startet leichter („Wir üben das nochmal etwas leichter.“): eine Stufe tiefer nur bei
  Spielen, deren Stufe darunter dieselbe Fertigkeit übt (z. B. Zählen, Minus bis 10 → bis 5),
  sonst auf derselben Stufe mit weniger Auswahl (z. B. Minus über die 10 bleibt Minus, Anlaut
  hören bleibt Anlaut hören). Die Ansage am Rundenende passt immer zu dem, was „Nochmal“ startet.
  Sterne und Sticker gibt es weiter für jede Runde. Erklärfilme und unbewertete Spiele gelten
  nach einer Runde als geschafft.
- **Buchstaben-Lehrgang über mehrere Kapitel:** Reime → Silben → Anlaute (Bild) → Silben
  verbinden bleiben die Vorläufer. Dann Paket 1 **M A O L** (Berge) → Laut → Buchstabe mit
  Anlautbild (Wüste) → Paket 2 **S I E U** (Eiswelt) → Paket 3 **R N T H**, Wiederholung aller
  zwölf und „Anlaut hören → Buchstabe“ (Weltraum) → Groß/klein, **Silben bauen** (Laute zu Silben
  zusammenschieben) und **erstes Lesen nur mit diesen
  zwölf Buchstaben**, dann Paket 4 **P D K F W** für das Silbenlesen in der Schule (Schloss).
  Neue Pakete haben höchstens fünf Buchstaben, damit bei fünf Aufgaben je Runde jeder Buchstabe
  einmal gesucht wird. Bei Stationen mit Buchstaben-Paket
  (und beim ersten Lesen) zieht die Anpassung innerhalb der Runde die Aufgaben nie über die
  Stationsstufe hinaus.
- **Ziffern vor dem Zählen bis 10**, Zählen/Silben/Anlaut/Buchstaben je mindestens dreimal,
  Spiralen ohne übersprungene Stufe (Uhr 1 erst am Ende von Teil 1, vorher Tagesablauf).
- **Kapitel-Einleitung:** Beim ersten Betreten eines Ortes erzählt Flo eine kleine Geschichte
  („Wir sind im Zauberwald. Hier wohnen kluge Eulen …“).
- **Schatzkiste:** Am Ende jedes Kapitels öffnet das Kind eine Schatzkiste mit kurzer Geschichte
  und einem **Bonus-Sticker**; danach wird der nächste Ort enthüllt (vorher hinter Wolken).
- **Spiralcurriculum:** Jede Fähigkeit wird zuerst leicht eingeführt und kommt später auf
  höherer Stufe wieder, z. B. Zählen 1 → Zählen 2 → Mengen vergleichen → Zahlenhaus → Rechnen,
  oder Reime → Silben → Anlaute → Silben verbinden → Buchstaben → erstes Lesen. Jedes Kapitel
  mischt Zahlen, Sprache, Formen, Denken, Sachwissen und Malen.
- Die freie Wahl der Inseln und das Tagesabenteuer bleiben erhalten. Spielt das Kind eine
  Station unter seiner schon erreichten Stufe, bleibt die höhere Stufe gespeichert.
- **Freies Spiel weich gelenkt (nur bei „Alles freischalten“):** Eine kleine Liste von Voraussetzungen (`REQUIRES` in
  `js/core/reise.js`, z. B. Erstes Lesen ← Buchstaben, Rechenrakete ← Zwanzigerfeld,
  Zehnerbrücke ← Zehnerfreunde) markiert noch nicht „bereite“ Spiele auf der Insel mit 🌱 und
  sortiert sie nach hinten – gesperrt wird nichts. Das Tagesabenteuer wählt bevorzugt bereite Spiele.
  Tippt das Kind ein 🌱-Spiel trotzdem an, startet es ganz normal; Flo sagt vorher einmal pro
  Spiel und Tag einen kurzen Tipp („Tipp: Spiel vorher den ABC-Entdecker. Dann klappt das hier
  leichter.“). Alle möglichen Tipp-Sätze liefert `LT.reise.sproutTexts()`.
- **Spielstände bleiben gültig:** Fortschrittsschlüssel sind `spiel@stufe` bzw.
  `spiel@stufe:paket` (z. B. `buchstaben@1:MAOL`). Geschaffte Stationen bleiben geschafft,
  neu hinzugekommene Stationen erscheinen offen, ein schon erreichtes Kapitel bleibt erreichbar.
- Im Elternbereich (Überblick) stehen Fortschritt („Station x von y“), die Lernschwerpunkte je
  Kapitel und ein Knopf zum Zurücksetzen der Reise.

### Schritt für Schritt freischalten (für Kinder, die noch nicht lesen) 🔓

Auf der Weltkarte und den Inseln ist nur zu sehen, was das Kind schon kennengelernt hat
(`js/core/unlock.js`, `LT.unlock`). Neues kommt mit der Reise – Flo macht es auf der Station
vor – und erscheint dann mit einer kleinen Feier.

- **Spiel frei**, sobald es einmal gespielt wurde oder seine Reise-Station geschafft ist.
  Freigeschaltetes wird nie wieder weggenommen. Sonderfälle ohne Station: *Körper* kommt mit
  *Gefühle*, *Geschichten* mit *Was passiert zuerst?*, *Ausmalen* mit dem geschafften Zauberwald.
- **Insel offen**, sobald eins ihrer Spiele frei ist (Flos Insel immer). Davor liegt höchstens
  **eine Nebelinsel**: die Insel, auf der die Reise als Nächstes etwas Neues zeigt. Sie öffnet nicht.
- **Verteilung:** Der Zauberwald öffnet nacheinander alle sieben Kita-Inseln (9 Spiele plus
  Körper und Ausmalen), danach kommen pro Kapitel 1 bis 9 Spiele dazu (Teil 1: 51 Spiele). Die
  Schul-Inseln und das Kino erscheinen mit Teil 2 ab „Erster Schultag“; nach Teil 2 sind alle 82 frei.
- **Tagesabenteuer** erst ab drei offenen Inseln; der Reiter „Teil 2“ erscheint für die
  Vorschul-Stufe erst nach Teil 1.
- **Stufen im freien Spiel:** Bei Spielen, die in der Reise auf mehreren Stufen vorkommen
  (33 Spiralspiele), steigt die freie Stufe höchstens eine Stufe über die höchste geschaffte
  Reise-Stufe (schon Erreichtes bleibt). Buchstaben-Spiele nutzen im freien Spiel die schon
  gelernten Buchstaben-Pakete (`LT.unlock.learnedLetters()`).
- **Lernstufe „Klasse 1“** öffnet alle Kita-Spiele auf einmal (eine Sammelfeier); Schule und
  Kino kommen weiter über Teil 2.
- **Elternbereich:** „Alles freischalten (mit 🌱-Hinweisen)“ (`settings.unlockAll`) zeigt alles
  wie früher; „Erst vorlesen, dann starten“ (`settings.previewTap`, Standard an): 1. Tippen = Flo
  sagt, was es ist, 2. Tippen = los. Neue Profile zeigen keinen Text in Flos Sprechblase
  (`showText` aus), bestehende behalten ihre Einstellung.
- **Bestehende Spielstände:** Beim ersten Laden wird einmalig alles Gespielte und auf der Reise
  Geschaffte freigeschaltet und als schon gesehen markiert – nichts verschwindet, keine Feier-Flut.
  Das gilt auch, wenn nur der Profil-Eintrag fehlt, die Reise aber erhalten ist (z. B. Wiederherstellung
  nur eines Schlüssels): dann wird ein frisches Profil ohne `unlockVersion` angelegt und still migriert.
  Bestandsprofile bekommen die Zwei-Tipp-Vorschau nicht ungefragt (`previewTap` aus, Eltern können sie
  einschalten); neue Profile haben sie an.
- Gespeichert im Profil: `unlocked`, `unlockSeen`, `unlockQueue` (Feiern für die Weltkarte),
  `unlockVersion`. Neues meldet das Ereignis `lt:unlock` (`detail: { games, islands, items }`).
- **Tests:** Im Testmodus (`?test`) ist alles frei und die Vorschau aus, damit die bestehenden
  Tests unverändert laufen; `&unlock=real` schaltet das echte Modell ein, `&preview=1` die
  Zwei-Tipp-Vorschau (Prüfungen `unlock` in der Suite unit, `unlock-data` in data).

## Die sieben Lernwelten

### 🔢 Zahlenland – mathematische Vorläuferfähigkeiten
| Spiel | Was geübt wird |
| --- | --- |
| 🍎 Wie viele? | Zählen mit Eins-zu-eins-Zuordnung (Dinge antippen), Kardinalprinzip, bis 20 |
| ⚡ Blitzblick | Mengen auf einen Blick erfassen (Würfel-, Finger-, Zehnerfeld-Bilder) |
| 🔍 Zahlen-Detektiv | Zahlwort ↔ Ziffer ↔ Menge, 0–20 |
| ⚖️ Mehr oder weniger? | Mengen vergleichen, „gleich viele“, Mengeninvarianz |
| 🚂 Zahlen-Zug | Zahlenreihe, Vorgänger/Nachfolger, rückwärts zählen |
| 🏠 Zahlenhaus | Zahlzerlegung, Teil-Ganzes, Zehnerfreunde |
| ➕ Rechengeschichten | Plus und Minus bis 10 mit Bildgeschichten |

### 🔤 Buchstabenland – phonologische Bewusstheit & Schriftsprache
| Spiel | Was geübt wird |
| --- | --- |
| 🎵 Reime-Spaß | Reime erkennen und bilden |
| 👏 Silben klatschen | Wörter in Silben gliedern, Silbenbögen |
| 🤖 Roboter-Sprache | Silben zu Wörtern verbinden (Synthese) |
| 👂 Anlaute hören | Anfangslaute erkennen, Laut-Buchstaben-Zuordnung |
| 🔠 ABC-Entdecker | Buchstaben kennen, Anlauttabelle (mit „ie wie bei Biene“), Groß/klein, eigener Name; Stufe 6 „Silben bauen“: gedehnte Laute (M L S N + A O I E U) hören, Flo schiebt sie zusammen, das Kind wählt die gehörte Silbe (Knobel: selbst zusammenschieben) |
| 📖 Erstes Lesen | Lauttreue Wörter lesen (Silbenmethode blau/rot) |
| 🪜 Flos Lese-Treppe | Laute zu Silben verbinden (Lautsynthese) in kleinen Stufen: Laute statt Buchstabennamen, Hör-Rutsche, selbst verbinden, Zaubersilben, umgekehrte Silben; allein mit Flo oder zu zweit (Lese-Tandem), dazu Lese-Check und Lesekarten (siehe „Flos Lese-Treppe“ unten) |
| ↔️ Gegenteile | Wortschatz: Adjektive und Gegensätze |
| 🧺 Sortier-Profi | Oberbegriffe, Klassifizieren |

### 🎨 Formen & Farben
| Spiel | Was geübt wird |
| --- | --- |
| 🔷 Formen-Welt | Grundformen, Forminvarianz, Formen im Alltag |
| 🌈 Farben-Zauber | Farben benennen, Farbmischung |
| 📿 Muster-Kette | Muster erkennen und fortsetzen |
| 📏 Groß und klein | Ordnen nach Größe (Seriation) |

### 🧩 Denk-Insel – Gedächtnis & Logik
| Spiel | Was geübt wird |
| --- | --- |
| 🃏 Memory | Visuelles Gedächtnis, Wortschatz, Zahl–Menge |
| 🤔 Was passt nicht? | Klassifizieren mit Begründung |
| 🌑 Schatten-Rätsel | Visuelle Wahrnehmung, Figur-Grund, Spiegelungen |
| 🙈 Was fehlt? | Kim-Spiel, Arbeitsgedächtnis |
| 🎞️ Was passiert zuerst? | Zeitlich-logische Reihenfolgen, Erzählen |
| 🎹 Flos Klangspiel | Auditives Arbeitsgedächtnis (Tonfolgen nachspielen) |
| 🧩 Bilder-Sudoku | Logisches Schließen |
| 🔍 Suchen | Ruhige Übung: sorgfältig und geordnet suchen, selbst entscheiden, wann alles gefunden ist |
| 📖 Geschichten | Ruhige Übung: ein bis drei Geschichten am Stück hören, danach ordnen und Fragen beantworten |

### 🌍 Entdecker-Welt – Sachwissen & Orientierung
| Spiel | Was geübt wird |
| --- | --- |
| 📦 Wo ist die Katze? | Raum-Lage-Begriffe (auf, unter, vor, hinter, zwischen, links, rechts …) |
| 🧍 Mein Körper | Körperteile und die fünf Sinne |
| 😊 Gefühle | Gefühle erkennen, Empathie, Strategien |
| 🚦 Sicher unterwegs | Verkehrserziehung für den Schulweg |
| 🦁 Tier-Wissen | Tierlaute, Tierkinder, Lebensräume, Eigenschaften |
| 🍂 Jahreszeiten & Tage | Jahreszeiten, Tagesablauf, Wochentage |
| 🕐 Die Uhr | Volle und halbe Stunden ablesen und einstellen (einheitlich „kurzer Zeiger“ = Stunde, „langer Zeiger“ = Minuten) |

### ✏️ Malwerkstatt – Fein- und Graphomotorik
| Spiel | Was geübt wird |
| --- | --- |
| ✍️ Nachspuren | Schwungübungen, Ziffern, Buchstaben in Schreibrichtung |
| ⭐ Punkte verbinden | Zahlenfolge + Stiftführung |
| 🖍️ Ausmalbilder | Kreatives Gestalten (ohne richtig/falsch) |

### 🔭 Forscherwelt – Sachwissen mit Geschichten
Zwölf **Wissensreisen** mit je drei Stufen (Grundwissen → vertieft → Experte). Jede Reise läuft
in vier Schritten ab: 📖 **Entdecken** (Bildergeschichte, bei der das Kind mittippt) →
❓ **Verstehen** (Bildfragen; nach der richtigen Antwort erklärt Flo das *Warum*) →
🎲 **Spielen** (Reihenfolge legen, Sortieren oder „Stimmt das?“) → 🃏 **Wissenskarte** fürs
Forscherbuch.

| Thema | Wissensreisen |
| --- | --- |
| 🌿 Natur & Tiere | Vom Ei zum Schmetterling · Wie eine Pflanze wächst · Wer wohnt wo? (Lebensräume) · Tiere und ihre Kinder |
| 🧒 Mensch & Zusammenleben | Die fünf Sinne · Herz, Lunge, Knochen, Muskeln und Magen · Gesund leben · Berufe und Helfer (mit Notruf 112) |
| 🌍 Welt & Technik | Wetter und Wasserkreislauf · Sonne, Erde, Mond und Sterne · Umwelt schützen und Müll trennen · Dinosaurier |

**Forscherbuch 📚:** Alle gesammelten Wissenskarten (drei je Reise) in Kapiteln nach Thema.
Gesammelte Karten sind bunt und werden beim Antippen vorgelesen, fehlende zeigen ein „?“ und
verraten, in welcher Reise es sie gibt. Erreichbar über die Weltkarte und die Forscherwelt-Insel.

---

## 🎒 Schule – Brücke von der Vorschule bis Ende Klasse 1

Für Kinder, die die Kita-Inhalte sicher beherrschen, gibt es auf der Weltkarte eine eigene Reihe
**„Schule – für Schulkinder“** mit drei Schul-Inseln, Flos Kino und **Flos Reise Teil 2**.
Alle Spiele haben fünf Stufen (Stufe 1 knüpft an die Vorschule an, Stufe 5 entspricht dem Stand
am Ende von Klasse 1, orientiert an den KMK-Bildungsstandards und den Lehrplänen der Länder) und
nutzen die adaptive Hilfe-Leiter und die Wiederholung nach Lernkartei-Prinzip.

| Insel | Spiele |
| --- | --- |
| 🧮 **Rechenschule** | Zehnerfeld-Blitz (Kraft der Fünf), Zahlen-Nachbarn (Zahlenraum 20, Ausblick 100), Rechenrakete (Analogie 3+4 → 13+4), Über die Zehner-Brücke (Zehnerübergang), Zauberspiegel (Verdoppeln/Halbieren), Aufgabenfamilie (Tausch-/Umkehraufgaben), Zahlenmauer (inkl. Rechendreieck, schöne Päckchen), Rechen-Theater (Sachaufgaben), Flos Kaufladen (Geld bis 20 €) |
| 📚 **Leseschule** | Silben-Lesen (Silbenmethode), Schreibwerkstatt (Anlauttabelle, lautgetreues Schreiben), Hörkönig (An-/In-/Auslaut, Laute zählen und tauschen), Blitzwörter (Grundwortschatz), Satzbaumeister (Satzanfang groß, Punkt/Fragezeichen), Lesedetektiv (Leseverständnis), Wörter-Sortierer (Namen-, Tun-, Wiewort, Einzahl/Mehrzahl) |
| 🔬 **Sachkunde-Schule** | Sicher zur Schule (Verkehrszeichen, Notruf 112), Körper-Labor (Sinne, Zähne/KAI, Ernährung), Schwimmt oder sinkt? (Vermuten – Versuch – Erklären), Müll-Profi (Trennen und Vermeiden) |

### 🎬 Flos Kino – Erklärfilme

Zwölf kurze Erklärfilme (je 1–1,5 Minuten), in denen Flo ein Thema anschaulich erklärt – mit
derselben natürlichen Stimme wie in der App: Die Kraft der Zehn, Flo hüpft über die Zehn,
Verdoppeln wie im Spiegel, Wie spät ist es?, Flos Geldbeutel, Silben schwingen, So schreibst du
ein Wort, Der Satz-Zug, Sicher über die Straße, Warum schlafen Igel im Winter?, Schwimmt das oder
sinkt das?, Zähne putzen mit KAI. Nach jedem Film stellt Flo 3–4 Verständnisfragen (mit
„Nochmal ansehen“ an der passenden Stelle) und bietet das passende Übungsspiel an.

Die Filme liegen als kleine MP4-Dateien (je ≈ 1,5–2 MB) in `videos/`. Sie werden lokal mit
[Remotion](https://www.remotion.dev/) aus JSON-Drehbüchern erzeugt (`tools/video/`, Anleitung
in `tools/video/README.md`): `cd tools/video && npm install && node render.mjs <film-id>`, danach
`node build-films-data.mjs` (schreibt `js/data/films.js`).

### 🗺️ Flos Reise Teil 2 – „Flos Schulabenteuer“

Acht Kapitel (Startklar, Erster Schultag, Bücherei, Marktplatz, Forscherlabor, Schulgarten,
Klassenausflug, Schulfest) mit je acht bis zehn Stationen: Filmstationen direkt vor dem passenden
Übungsspiel, die Schulspiele mit Stufen ohne Lücke und einige Kita-Spiele auf höherer Stufe.
Teil 2 öffnet sich automatisch, wenn Teil 1 abgeschlossen ist, oder über die Einstellung
**Lernstufe: Klasse 1** im Elternbereich; vorher darf man hineinschauen, Stationen starten nicht.

- **„Startklar“ (Brücke):** Für Kinder, die direkt mit „Klasse 1“ einsteigen, wiederholt das
  erste Kapitel die Kern-Grundlagen aus Teil 1 (Anlaut → Buchstabe, Anlaut hören, Silben
  verbinden, Zahlenhaus und Zehnerfreunde, Plus bis 10, erstes Lesen, P D K F W). Wer Teil 1
  mit bestandenen Grundlagen geschafft hat, überspringt es. Wurde eine dieser Grundlagen in
  Teil 1 nur durchgespielt (unter 60 %), kommen hier alle nicht bestandenen Grundlagen nochmal.
  Wie jedes Kapitel hat es eine gesprochene Einleitung („Bald beginnt die Schule! Vorher packen
  wir zusammen deinen Schulranzen …“) und eine Schatzkisten-Geschichte.
- **Lesen:** Groß- und Kleinbuchstaben der 16 gelernten Buchstaben vor dem ersten Silbenlesen
  (Silbenlesen 1 und 2 ohne Vorgriff auf die nächste Stufe); Silbenlesen 1 → 4 und
  Schreibwerkstatt 1 → 4 führen die Lautpakete (sch, ei, au, ie …) ein, **bevor** Blitzwörter
  und Lesedetektiv sie verlangen.
- **Rechnen:** Minus bis 5 vor Minus bis 10; Zwanzigerfeld, Nachbarzahlen 10–20 und Bündeln vor
  der Rechenrakete (Plus bis 20); Zehnerfreunde, Zahlenhaus bis 10 und „Wie viele fehlen bis
  10?“ vor der Zehnerbrücke, das Zwanzigerfeld in zwei Farben („erst die Zehn voll“) danach;
  Minus bis 20 ohne Übergang (17 − 4) vor Minus über die 10 (13 − 5) im Schulfest.

## Das pädagogische Konzept

Die Lernwelt orientiert sich an den Bildungsplänen der Länder für den Elementarbereich und
an gut belegten Erkenntnissen der Lernforschung:

1. **Vorlesen statt Lesen.** Jede Aufgabe wird gesprochen; mit 🔊 oder einem Tipp auf Flo
   wiederholt. Bilder werden auf Wunsch benannt („Das ist ein Igel“), damit Wortschatzlücken
   nicht zur Hürde werden. Text erscheint zusätzlich in einer Sprechblase (abschaltbar).
2. **Adaptive Schwierigkeit (Zone der nächsten Entwicklung, Wygotski).** Eine Runde hat meist
   5 Aufgaben. Gewertet wird der *erste* Versuch: ≥ 80 % → nächste Stufe, < 50 % → leichter.
3. **Erst zeigen, dann selbst machen (Modelllernen, Bandura).** Spielt ein Kind ein Spiel zum
   allerersten Mal, macht Flo die erste Aufgabe einmal vor: „Schau, ich zeige es dir einmal.“ –
   die richtige Antwort leuchtet, ein Finger zeigt darauf, Flo tippt sie an („So geht das!“).
   Dann heißt es „Jetzt du!“ und die Runde beginnt mit voller Aufgabenzahl; die vorgemachte
   Aufgabe zählt nicht. Angesagt wird nur, wenn Flo wirklich ein Ziel zeigen kann: Markiert die
   erste Aufgabe keins (z. B. Spiele mit eigener Bedienung ohne erkennbare Lösung), sagt Flo
   nichts vom Vormachen und die Aufgabe zählt ganz normal. Mehrschrittige Aufgaben zeigt Flo
   Schritt für Schritt; Spiele mit Ziehen melden Teil und Ablage (`ctx.markTest(teil, true,
   { to })`) und ggf. eine eigene Ausführung (`ctx.demoStep`, siehe Kopf von `js/core/engine.js`).
   Lange Aufgaben zeigt Flo nur an: Nach dem ersten Schritt (z. B. ein Ding auf dem Müll-Band
   sortieren, den Zehner legen) meldet das Spiel `ctx.demoEnough()`, Flo sagt „Jetzt du!“ und das
   Kind macht die Aufgabe fertig (sie zählt nicht). Führt eine Aufgabe vor ihrem Ziel stumm etwas
   vor (Melodie, Merkzeit, Blitz), wartet Flo damit. Bei Malen, Nachspuren, Memory und Filmen entfällt das. Abschaltbar im Elternbereich („Erste Aufgabe
   vormachen“); bei „Bewegung reduzieren“ (prefers-reduced-motion) ohne Animation.
4. **Konstruktive Fehlerkultur.** Kein Buzzer, keine roten Kreuze, keine Punktabzüge. Nach zwei
   Fehlversuchen hilft Flo mit einem echten Hinweis (z. B. gemeinsam zählen, Lösung zeigen).
   Jede Aufgabe endet mit einem Erfolgserlebnis.
5. **Wachstumsorientiertes Lob (Dweck).** Gelobt werden Anstrengung und Strategie („Du hast
   genau hingeschaut!“), nicht Eigenschaften. Für jede beendete Runde gibt es mindestens einen
   Stern – Dranbleiben zählt.
6. **Konkret → bildlich → symbolisch (EIS-Prinzip, Bruner).** Zahlen erscheinen mit Mengen,
   Punktmustern und Fingerbildern, Buchstaben mit Anlautbildern, Rechnungen mit Geschichten.
7. **Mathematik nach dem Entwicklungsmodell der Zahl-Größen-Verknüpfung (Krajewski):** vom
   Zählen über Mengenvergleich und Zahlzerlegung hin zu ersten Rechenoperationen.
8. **Phonologische Bewusstheit** (vgl. Würzburger Trainingsprogramm „Hören, lauschen, lernen“):
   Reime → Silben → Anlaute → Laut-Buchstaben-Zuordnung → erstes Lesen.
9. **Exekutive Funktionen** (Arbeitsgedächtnis, kognitive Flexibilität, Inhibition) werden auf
   der Denk-Insel spielerisch trainiert – sie sagen den Schulerfolg nachweislich vorher.
10. **Verteiltes, ausgewogenes Üben.** Das *Tagesabenteuer* schlägt täglich drei Spiele aus
   verschiedenen Welten vor und bevorzugt Neues sowie Spiele mit Übungsbedarf. An 2 bis 4 Tagen je Woche
   ist eines davon etwas Längeres, das das Kind auslassen darf (siehe „Ruhige Übungen“).
11. **Mastery-Lernpfad und Spiralcurriculum (Bruner).** *Flos Reise* ordnet die Spiele so,
    dass Fähigkeiten aufeinander aufbauen: Erst wenn eine Station geschafft ist (60 % auf Anhieb
    oder zwei Runden), öffnet sich die nächste. Inhalte kehren in späteren Kapiteln auf höherer Stufe wieder (Wiederholen mit
    wachsendem Anspruch), und die Kapitel mischen die Lernbereiche (verschachteltes Üben, das
    nachhaltiger wirkt als Block-Üben). Kleine Geschichten je Ort geben einen roten Faden.
12. **Sachwissen mit Geschichten.** Die Wissensreisen knüpfen an die Lebenswelt an („Hast du
    schon mal …?“), wecken Staunen („Wusstest du …?“), erklären Ursache und Wirkung („…, weil …“)
    und führen Fachbegriffe ein, die mehrfach wiederkehren (Wortschatz). Der Ablauf Entdecken →
    Verstehen → Anwenden → Sichern folgt dem Lernzyklus; Stufe 3 enthält Transferfragen
    („Was passiert, wenn …?“). Die Wissenskarten im Forscherbuch laden zum Wiederholen und
    Nacherzählen mit den Eltern ein.
13. **Gesunde Bildschirmzeit.** Kurze Runden (2–4 Minuten), Bewegungspausen mit kleinen
    Übungen und ein optionales Tageslimit. Empfehlung: 10–20 Minuten am Stück, möglichst
    gemeinsam mit einem Erwachsenen.
14. **Intrinsische Motivation stärken.** Sterne und ein Sticker-Album (56 Sticker) belohnen das
    Dranbleiben – ohne Zeitdruck, Ranglisten oder Glücksspielmechaniken.

### Der Elternbereich
- **Überblick:** Sterne, Sticker, Lernzeit heute/7 Tage, Flos Reise (Station x von y,
  Lernschwerpunkte je Kapitel, zurücksetzen), Wochen-Diagramm, Empfehlungen
  („gemeinsam üben“, „Stärken“, „noch nicht ausprobiert“), Fortschritt je Lernwelt.
- **Lernstand:** Stufe, Runden, Quote „auf Anhieb richtig“ und Verlauf je Spiel; Stufe kann
  manuell gesetzt werden.
- **Einstellungen:** Name, „Erste Aufgabe vormachen“, Stimme, Sprechtempo, Ton, Sprechblase,
  Bewegungspause, Tageslimit, Fortschritt sichern/laden/zurücksetzen und – nur als Artefakt in
  einem Konto – die **Konto-Sicherung** (Statuszeile, „Jetzt sichern“, „Aus dem Konto laden“).
- **Kinder** (oben in den Einstellungen): Profile anlegen, umbenennen, Tier ändern, löschen, Gerät fest
  einem Kind zuordnen, zu einem Kind wechseln – siehe „Mehrere Kinder“.
- **Pädagogik:** Lernziele, Stufenbeschreibung und Alltagsideen zu jedem einzelnen Spiel.

## 🎓 Klasse 4 – die Lernwelt für das Lesekind (Lernstufe `klasse4`)

Für Kinder, die lesen und rechnen können (Zielbild: Mädchen, 10 Jahre, 4. Klasse, Bayern, sehr gut in der Schule, spielt abwechselnd
auf iPad und iPhone). Die Lernstufe wird im Elternbereich gewählt (Einstellungen → Lernstufe, oder automatisch über das Alter ab 9
beim Anlegen) und ändert die App spürbar:

- **Aussehen und Bedienung:** ruhige Karte nur mit den Inseln der Stufe (Malwerkstatt und **Mathe-Arena**; Kita- und Klasse-1-Inseln,
  Kino, Forscherwelt und Flos Reise sind ausgeblendet, nicht gesperrt), Flo klein, kein Zeigefinger/Vormachen,
  alle Aufgaben stehen als **Text** auf dem Schirm. Alle Klasse-4-Spiele sind **ohne Reise frei** (Regel U8 in `unlock.js`), es gibt keine
  Freischalt-Feier. `body.stage-k4` (`css/k4.css`): Tippflächen ≥ 44 px, kein Hover, `dvh`, Safe-Area, Hoch- und Querformat.
- **Vorlesen (`settings.speechMode`):** `auto` (Nichtleser: alles wird vorgelesen), `tap` (Standard für Klasse 4: nur auf Tipp, Flo oder 🔊 antippen,
  dann liest die Stimme des Geräts die Aufgabe; sonst still und **ohne** künstliche Sprechpausen), `off` (nie, 🔊 verschwindet).
  `LT.progress.reader()` liefert `{ mode, auto, tap, off, text }`; `LT.speech.say(text, { force, device })`, `LT.speech.forced(fn)` für
  ausdrückliche Wünsche. Für Texte der Klasse 4 gibt es **keine Aufnahmen**: es spricht die Gerätestimme (de-DE; auf iOS kommt die
  Stimmenliste verspätet und die erste Äußerung braucht einen Tipp – beides ist berücksichtigt).
- **Lernstufe unter dem Alter:** Das Alter wirkt nur beim Anlegen. Liegt die Lernstufe später darunter (`Pr.stufeZuNiedrig`: mit 7 und 8 Jahren Vorschule, ab 9 Vorschule oder Klasse 1),
  zeigt der Elternüberblick oben eine Karte mit „So lassen“ (gemerkt je Alter in `settings.stufeOk`) und „Auf … umstellen“; am 🔒 sitzt dann ein stiller Punkt. Andere Kinder des Geräts
  bekommen eine Zeile mit „Zu … wechseln“, nach dem Ändern des Alters kommt dieselbe Frage als Dialog. Kinder ohne Alter, unter 7 Jahren und höher eingestellte werden nie gemeldet.
  Mit Konto ist die Zeile als Stand dieses Geräts formuliert, denn abgeglichen wird nur das spielende Kind.
  Wer unter „Lernstufe“ erst jetzt Klasse 4 oder höher wählt, wird gefragt, ob auch die Lesekind-Einstellungen gelten sollen. Kinder, die schon früher von Hand umgestellt wurden, bekommen
  diese Frage einmalig als Karte im Überblick (`lesekindOffen` in `js/app.js`; „So lassen“ steht in `settings.lesekindOk`; selbst eingestellte Werte mit Stempel werden nicht gemeldet).
- **Tagesabenteuer ab Klasse 4** (`abenteuerK4` in `js/app.js`): Zuerst kommt, was am längsten nicht dran war, so ist jedes offene Lernspiel in höchstens zwei Wochen einmal dabei (Klasse 5: täglich
  Mathe, Deutsch, Englisch). Übungsbedarf und fällige Wiederholungen ziehen ein Spiel um drei Tage vor, nur nicht das von gestern; die Titel stehen unter den Stationen. Gemerkt in `adventure.v`.
- **Inseln und Elternbereich ab Klasse 4:** Die Malwerkstatt steht zuletzt (`LT.orderedAreas`), mit eigenem Text und eigener Reihenfolge (`helloK4`, `parentK4`, `gamesK4` in `js/core/areas.js`);
  „Ausmalbilder“ erscheint dort nur, wenn das Kind schon Bilder gespeichert hat (`def.sichtbar`). Empfehlungen, Lernstand und Pädagogik zeigen nur sichtbare oder schon gespielte Spiele, Reise-Karte und Reiter „Lesen lernen“ entfallen.
- **Bestehende Kinder umstellen:** Elternbereich → Einstellungen → „Lesen und Vorlesen“ → **„Auf Lesekind-Einstellungen umstellen“**: setzt Stufe Klasse 4,
  Vorlesen auf Tipp, Text an, Vormachen/Wort-Einführung/Zwei-Tipp-Vorschau aus, Pause nach 30 Minuten, Limit 45 Minuten. Der Spielstand bleibt,
  es gibt keine Feier.
- **Elternpasswort statt Rechenaufgabe (überall):** Elternbereich (🔒), „➕ Neu“ (Kind anlegen) und „Heute mehr Zeit“ (Zeitlimit-Ende) – ein gemeinsamer Dialog
  `LT.ui.askPassword()` (Passwortfeld, `autocomplete="off"`, keine Auto-Großschreibung, „Fertig“-Taste, Schrift ≥ 16 px gegen den iOS-Zoom, Auge zum Anzeigen,
  Absenden mit OK oder Enter). Standard **`admin`** (`LT.config.parentPassword`, vor dem Laden überschreibbar mit `window.LT = { config: { parentPassword: '…' } }`).
  **Das ist eine Kindersicherung, kein Sicherheitsmerkmal:** das Passwort steht im Quelltext, die App läuft offline im Browser. Drei falsche Eingaben sperren
  30 Sekunden (mit sichtbarem Hinweis; Sperre **und** Fehlversuchszähler bleiben nach Neuladen bestehen, der Zähler verfällt nach 10 Minuten).
  „Gerät fest“, Zurücksetzen usw. liegen im Elternbereich und sind damit schon hinter dem Passwort.
- **Spielzeit:** Standard 45 Minuten pro Tag (Bewegungspause nach 30 Minuten, ruhig: Dehnen, Wasser, Blick in die Ferne). Ab fünf Minuten Rest ein ruhiger Hinweis
  (ohne mitlaufende Zahl), bei einer Minute noch einer. Am Ende der Zeit: „Für heute ist Schluss“ und der Knopf „🔒 Eltern: Heute mehr Zeit“ → Passwort →
  **+15 / +30 / +60 Minuten** oder **für heute unbegrenzt** (`A.grantTime`, gespeichert im Spielstand des Kindes: `limitExtra[Datum]`, `limitUnlimited`;
  gilt nur für dieses Kind und diesen Tag, bleibt nach Neuladen, wird mit dem Konto zusammengeführt). Dieselben Knöpfe gibt es im Elternbereich (Einstellungen →
  Bildschirmzeit, mit „Heute gespielt“).
  **Das Limit gilt auch im Spiel:** Aufgabenspiele (Dojo …) laufen bis zum Rundenende, danach greift das Tor – **„Nochmal“** geht wie jeder Spielstart durch `A.gate`
  (Limit, Bewegungspause), nicht mehr daran vorbei. Freie und einmalige Spiele (Malen, Memory, Filme) haben kein Rundenende: nach Ablauf kommt ein ruhiger Hinweis und nach
  einer Gnadenfrist (`A.graceSeconds`, 30 s) wird das Spiel sanft beendet (gemalte Flächen sind schon gespeichert), dann Limit-Bildschirm bzw. Bewegungspause.
  Ruhige Übungen (`def.ruhig`) dürfen höchstens 5 Minuten überziehen (`A.ruhigUeberzug`), siehe „Ruhige Übungen“.
  **Tageszeit mehrerer Geräte:** `profile.dailyDev[Tag][Schreiber]` zählt die Sekunden je Tab/Gerät; beim Zusammenführen (`LT.merge`) gilt je Schreiber das Maximum und die
  Tageszeit ist die **Summe** (iPad 40 + iPhone 45 Minuten = 85, nicht 45). Der Testmodus `?test` gilt nur auf `localhost`, `127.0.0.1`, `[::1]` und `file:` – auf einer gehosteten Adresse
  ist er wirkungslos (sonst käme das Kind mit angehängtem „?test“ an Limit und Sperren vorbei).
- **Adaptiv, je Fertigkeit (`js/games/klasse4/_k4.js`, `LT.k4`):** Gespeichert in `profile.k4.skills[Fertigkeit] = { lv 1–8, n, ok, streak, t, due?, rep? }`.
  Startstufe nach Alter (3, bei 11 Jahren 4, bei 12 Jahren 5); eine **neue** Fertigkeit beginnt bei einem Kind, das in anderen Fertigkeiten (≥ 3 Aufgaben) schon weiter ist,
  bei Mittel − 1 (`K.initialLevel`; Englisch zählt nur für Englisch und umgekehrt, unter 9 Jahren beginnt es auf Stufe 1); `mx` merkt die höchste erreichte Stufe, der Hinweis „Stufe n“ erscheint nur bei einer neuen Höchststufe; **schneller Start**: in den ersten 5 Aufgaben bringen 3 richtige in Folge +2 Stufen (in der Sprach-Werkstatt schon 2, höchstens bis Stufe 5); danach +1 nach
  3 richtigen, −1 nach 2 falschen in Folge. **In „Gemischt“** zählt die Serie über alle Fertigkeiten des Spiels: Je 3 richtige in Folge heben die noch neuen (weniger als 3 Aufgaben) um 1, höchstens auf
  Start + 2 und Stufe 5, nur bei mindestens 80 % richtigen gemischten Aufgaben und nie eine, in der die letzte Antwort falsch war. **Fester Start** (`K.FIXED_START`: Code-Labor 1, Bruch-Bäckerei 2, Stationen ab Klasse 5):
  zurück geht es höchstens bis Stufe 2 (bei Start 1 oder 2 bis Stufe 1). Liegt ein alter Stand unter dem heutigen Startwert (höchstens 12 Aufgaben, höchstens 30 % falsch, bei festem Start höchstens 15 %, nie höher gewesen), gilt beim Lesen der Startwert; gesenkt wird nie. Fehlaufgaben werden mit Art und Parametern vorgemerkt und kommen **am nächsten Tag** wieder (höchstens 3 je Fertigkeit).
  Auswahl: nie dieselbe Fertigkeit/Aufgabe direkt nacheinander, Fälliges und Schwächeres zuerst. Die Spielstufe (`rec.level`) ist der gerundete Mittelwert der
  Fertigkeiten. Zusammenführen mit anderen Geräten: `LT.merge.k4` (jüngste Änderung je Fertigkeit gewinnt, `n`/`ok`/`mx` Maximum; idempotent, vertauschbar,
  assoziativ – Eigenschaftstest). Export/Import (Sicherungsdatei) und Konto-Sicherung nehmen `profile.k4` mit.
- **Bausteine für weitere Spiele:** Zahlenblock `LT.k4.keypad({ fields, sign, comma, onSubmit })` (Touch, große Tasten, Löschen, zwei Felder, Tastatur zusätzlich), Zahlwörter bis
  999 999 999 `LT.k4.words(n)`, Tausenderpunkt `LT.k4.fmt(n)`, Lint-Helfer `LT.k4.lint`, `def.adaptive: 'k4'`, `def.itemMax` (bis 500), `ctx.round`
  (gemeinsamer Zustand einer Runde), `def.grade: 4`, `def.stages`. Klasse-4-Inseln stehen in `LT.areaDefs` (`mathe4`, `deutsch4`, `sach4`) und werden mit ihrem ersten Spiel
  angemeldet (eine Insel ohne Spiel gibt es nicht); `LT.areaShown`/`LT.gameShown` filtern nach Lernstufe, die 3D-Karte baut nur die Inseln der Stufe
  (ein Stufenwechsel tauscht die Inseln in der laufenden Seite).
- **🥋 Kopfrechen-Dojo (Mathe-Arena, Pilot):** acht Fertigkeiten mit je acht Stufen nach dem LehrplanPLUS Bayern (Jahrgangsstufe 4): *Einmaleins* (samt Umkehraufgaben, Zehner,
  Hunderter, zwei- und dreistellig mal einstellig), *Teilen* (Umkehraufgaben, Zehner, Hunderter, durch Zehnerzahlen), *Teilen mit Rest* („47 : 6 = 7 Rest 5“, zwei Felder),
  *Rechentricks* (Vertauschen, Verbinden, Verteilen, Punkt vor Strich, Klammern), *Runden und Überschlag*, *Stellenwerte*, *Zahlenraum bis 1 Million* (Zahlwörter, Nachbarn,
  Doppeltes/Hälfte, „bis zur Million“), *Plus und Minus im Kopf* (bis 1 000 000). Eine Runde: 8 Aufgaben; zu Beginn Fertigkeit wählen oder „Gemischt“. Fehler: knapper Tipp
  „So geht’s“ (zeigt den Weg, nicht das Ergebnis), zweiter Versuch, dann die Lösung (Rest-Aufgaben wie im Schulbuch „10 R 1“; der Zahlenblock weicht dann dem Knopf „Weiter“).
  Layout: der Rahmen scrollt, wenn etwas nicht passt (nichts wird oben oder unten abgeschnitten), lange Zahlwörter bekommen Trennstellen, iPhone quer (bis 320 px Höhe): OK steht rechts neben den Tasten. Lerninhalt ist die **Fertigkeit**, nicht die Aufgabe. Erzeuger und unabhängige Lösung: `js/games/klasse4/dojo-tasks.js`
  (`LT.k4.dojo`: `gen`, `build`, `solve`, `check`, `metric`); `node tests/lint-k4.js` prüft sie ohne die ganze Suite.
- **Bekannte Grenzen:** Safari auf iPad/iPhone wurde **nicht** geprüft (kein Gerät, keine WebKit-Engine in den Tests; nur Chromium): Layout, Zahlenblock, Passwortfeld und Stimme sind
  nach den bekannten iOS-Fallen gebaut (`-webkit-user-select` ausgenommen für Eingabefelder, Schrift ≥ 16 px, `dvh`, `touch-action: manipulation`, Sprechen erst nach Tipp, Stimmenliste
  asynchron, `visibilitychange`/`pagehide` sichern), aber nicht auf echten Geräten gesehen. Die Stimme des Geräts ist je nach iOS-Version unterschiedlich gut. Deutsch 4 hat den Fehlerfahnder, die Zeitreise der Verben, die Satz-Werkstatt (3D: kleine Werkbank mit Satz-Bausteinen) und das Lese-Labor (3D: Leselampe auf Büchern), Wortarten und Fälle (3D: Fächerschrank) und die Schreib-Schmiede (3D: Schreibpult), Mathe 4 den Zahlen-Zeppelin (3D: Wahrzeichen der Rechenschule mit kreisendem Luftschiff) den Größen-Markt (3D: kleiner Marktstand), den Spaltenrechner (3D: kleine Rechenmaschine) und die Bruch-Bäckerei (3D: kleines Backhäuschen) sowie die Station Geometrie (3D: Zeichentisch), Sachunterricht 4 die Forscherwelt und den Kartenmeister (3D: kleiner Wegweiser) (alle siehe unten).
  Das Elternpasswort steht im Quelltext (Kindersicherung, kein Schutz gegen Erwachsene oder Technikkundige).
  Weitere bekannte Grenzen der Kindersicherung (so gewollt oder nicht ohne Konto/Server lösbar):
  - **Ohne gespeicherte Daten** (privater Tab, gelöschte Website-Daten, anderer Home-Bildschirm-Speicher) legt die Tochter über „Los geht’s“ ein neues Kind **ohne Passwort** an und bekommt
    ein frisches 45-Minuten-Budget; der Erststart-Weg ist absichtlich passwortfrei. Gegenmittel: im Elternbereich „Dieses Gerät gehört fest: <Kind>“ auf **beiden** Geräten setzen.
  - **Profilwechsel:** „Wer spielt?“ erscheint ohne Passwort; Zeit und freigeschaltete Zeit zählen je Kind. Mit „Gerät fest“ entfällt die Auswahl.
  - **Bewegungspause** lässt sich durch Neuladen der Seite überspringen (die Pause-Uhr ist nicht gespeichert); das Tageslimit nicht (die Zeit ist gespeichert).
  - **Zwei Geräte:** Die Tageszeit wird je Gerät gezählt und zusammengeführt (Summe). Ein am Morgen geladener, im Hintergrund gehaltener iOS-Tab kennt die Zeit des anderen Geräts erst nach
    einem Neuladen (der Abgleich mit dem Konto lädt während des Spielens nie nach). Zusatzzeit („+15“) auf beiden Geräten gleichzeitig vergeben ergibt Maximum, nicht Summe.
  - **Zusammenführen von `profile.k4`:** `n`/`ok` sind Maximum (zwei Geräte spielen offline: Zähler zu niedrig, Anzeige „Aufgaben“ im Elternbereich); Stufe und Wiederholungsliste kommen vom
    zuletzt gespielten Gerät. Auswirkung: nur Anzeige, nie verlorener Fortschritt über die Stufe hinaus.
  - Eine erteilte „Heute unbegrenzt“/+60-Freigabe lässt sich nicht zurücknehmen (sie gilt bis Mitternacht und wird beim Zusammenführen nicht widerrufen).
  - Zahlwörter `LT.k4.words` sind nur bis 999 999 geprüft (das Dojo bleibt darunter); ab 101 Millionen steht „einhunderteins Millionen“ (die Grammatik wäre „einhunderteine Millionen“).
  - Elternbereich: kleine Bedienelemente (Schalter 54×32, Eingaben 38–40 px), nur für Erwachsene. Passwortdialog im iPhone-Querformat mit Tastatur: der OK-Knopf kann verdeckt sein, „Fertig“ der Tastatur sendet ab.

### 🃏 Sammeln, Ziele und Spielanteil in Klasse 3/4 (`js/games/klasse4/_sammeln.js`, `sammeln-ui.js`, `karten-daten.js`, `css/k4-sammeln.css`)

Alles hier gilt nur in der Lernstufe `klasse4`; Vorschule und Klasse 1 bleiben unberührt (kein `profile.k4`, gleiche Sticker, gleiche Feiern –
Test „Klasse 1 und Vorschule unberührt“). Der Zustand liegt vollständig in `profile.k4` (kein neuer `LT.store`-Schlüssel) und wird von `LT.merge`,
Konto-Sicherung, Export/Import und `progressValue` mitgenommen.

- **Sticker-Reihen:** drei neue Reihen mit je genau 8 Stickern (`THEMES_K4` in `js/core/areas.js`: 🔬 Erfinder, ⏳ Zeitreise, 🌿 Natur). `LT.stickersFor()` /
  `LT.stickerThemesFor()` liefern in Klasse 4 die 24 neuen plus die 56 alten (80), sonst unverändert die 56 (Kita-Katalog bleibt bitgleich). Tempo in
  Klasse 4: **24 Sterne je Sticker** (`P.STARS_PER_STICKER_K4`), das ergibt etwa einen neuen Sticker alle ein bis zwei Tage. Wer von Klasse 1 wechselt, behält alles:
  `k4.sb` merkt den Stand beim Wechsel (`{ s: Sterne, b: Bonus, k: Zahl der Sticker }`), danach zählt das neue Tempo. Zusätzlich gibt es ✨ **Glanzpunkte** aus doppelten
  Karten: 20 ✨ = 1 Bonus-Sticker („Tauschen“ im Album).
- **🃏 Forscher-Album:** 50 handgeschriebene, geprüfte Karten (`LT.k4.cardData`, 6 Reihen; 25 gewöhnlich, 19 selten, 6 episch) mit je einem Satz Wissen. Pakete zu 3 Karten
  mit festen Kennungen: Willkommenspaket (`w:0`), alle drei Tagesmissionen (`m:<Tag>`), jede 4. gute Runde ab 75 % (`g:<n>`), jedes 2. Abzeichen (`b:<n>`). Die Ziehung ist
  **deterministisch je Gerät** (Startwert aus Profil-Kennung und Paket-Kennung, 70/25/5 % gewöhnlich/selten/episch, zu 60 % bevorzugt noch nicht Gesammeltes). Weil „noch nicht
  Gesammeltes“ in die Ziehung eingeht, kann dasselbe Paket auf zwei Geräten mit verschiedenem Album **verschiedene** Karten ergeben: öffnen beide es gleichzeitig, gewinnt beim Zusammenführen die Vereinigung
  (`pk.e` = geöffnet, `pk.o` = Inhalt; das Kind behält die Karten beider Geräte, ein Paket gibt es nie zweimal). Eine
  doppelte Karte gibt Glanzpunkte (gewöhnlich 1, selten 2, episch 4); neue Karten zeigen „Neu!“. Karten werden nie weniger (`cards` = Maximum je Karte).
- **Abzeichen und Rekorde („Du gegen dich“):** 48 Abzeichen (Stand mit Geometrie-Profi, Wort-Experte, Satz-Schmied, Autor und Textsorten) (Datum der Erstvergabe, beim Zusammenführen das früheste), persönliche Rekorde (beste Serie, beste Runde,
  meiste Aufgaben an einem Tag …) mit dem früheren Stand („vorher 7“). Keine Ranglisten, kein Vergleich mit anderen.
- **🎯 Tagesmissionen:** drei je Tag, bestimmt aus Datum und Profil-Kennung (`S.missions.define`; Regel: nie dreimal dieselbe Art, mindestens eine aus dem Bereich, in dem
  zuletzt am wenigsten geübt wurde). Zählt jede verarbeitete Aufgabe (auch Fehler), Belohnung ✨ und – wenn alle drei – ein Paket. Die Serie verzeiht **einen** verpassten Tag,
  es gibt keine Strafe und kein Verlustgefühl. Sind alle drei erfüllt (auch auf zwei zusammengeführte Geräte verteilt), gibt es das Tagespaket genau einmal (`ms.ensure` löst es auch nach dem Zusammenführen aus). Mission A „Lernrunde“ und die Wahl „Doppelrunde“ kommen nie zusammen. Sichtbar als ruhige Karte „Heute dran“ auf der Weltkarte und über den Knopf 🃏 oben (statischer Punkt, kein Blinken).
- **Spielanteil (`kind`):** jedes Spiel hat `kind: 'lern'` (Standard) | `'spiel'` | `'kreativ'` (Freie Spiele wie Malen: `kreativ`). Gewählt wurden **Spielmarken je Tag**
  statt eines Zeitanteils: Zeit wäre von Leerlauf, Uhr und Hintergrund-Tabs abhängig und mit mehreren Geräten kaum exakt zusammenzuführen; Marken sind Zähler je Schreiber
  (Summe, vertauschbar). Einstellung im Elternbereich (`settings.playShare`): *locker* (Standard: 1 Marke zum Tagesbeginn, danach 1 je 2 Lernrunden), *streng* (1 je 3 Lernrunden,
  keine zu Beginn), *aus* (nie gesperrt). Eine Spielrunde (`kind: 'spiel'`, auch „Nochmal“) kostet 1 Marke. **Kreatives** (Malen, Spiegel-Atelier, Rechne & male) hat kein Rundenende und lässt sich versehentlich
  verlassen und wieder öffnen: dort kauft eine Marke ein **Zeitfenster von 900 s** Kreativzeit (`S.CFG.CREATIVE_WINDOW`; Tagesfeld `w` je Schreiber, die Zeit steht schon in `kt.k`). Wieder öffnen im selben Fenster kostet
  nichts und wird nicht abgewiesen. Ist das Fenster aufgebraucht, wird mitten im Spiel die nächste Marke abgebucht („Eine weitere Spielmarke ist eingesetzt.“) oder – ohne Marke – erscheint der ruhige
  Hinweis „Die Spielmarke ist aufgebraucht“ (das Bild ist gespeichert; „Lernrunde starten“ startet wirklich das Kopfrechen-Dojo, „Später“ führt zur Startseite, „🔒 Eltern: Weiter malen“ verlängert das Fenster ohne Marke). Ohne Marke beim Start erscheint der ruhige Hinweis „Erst noch eine Lernrunde, dann geht es
  weiter.“ mit „Lernrunde starten“, „Später“ und klein „🔒 Eltern: Trotzdem spielen“ (Passwort `admin`, gilt genau für diesen einen Start, auch wenn das Tor ihn abweist). „Noch N Lernrunden bis zur nächsten“ stimmt auch nach Eltern-Ausnahmen (`S.play.learnLeft`). Spielzeit zählt wie alles in die 45 Minuten
  (Test „Spielzeit zählt für die 45 Minuten“). Im Testmodus ist das Tor aus, außer `LT.k4s.testEnforce`.
- **Album:** in Klasse 4 steht statt 24 Sternsymbolen eine ruhige Leiste „⭐ n / 24“ (`.album-stars.is-compact`); „Tauschen“ erscheint nur, wenn noch ein Sticker frei ist (bei vollem Album werden keine ✨ abgebucht). Der Elternbereich und die Sticker-Zählung (`syncStickers`, `starsToNextSticker`) zählen nur Sticker des Katalogs der Stufe (nach „Klasse 4 → Klasse 1“ füllen K4-Sticker den kleinen Katalog nicht).
- **Elternbereich → 🎓 Klasse 3/4** (Tab „🎒 Klasse 3/4“, Tippflächen ≥ 44 px; in Querformaten mit weniger als 500 px Höhe ohne festklebende Tableiste): Abzeichen (ein Abzeichen ohne Datum zählt als geschafft; Lernstreifen erklären die Schonfrist „zwischen zwei Lerntagen darf ein Tag frei sein“), Kartenfortschritt, heutige Missionen, Auswahl Spielanteil, Tabelle **Lernzeit der letzten 7 Tage je Bereich** mit Summen für Lernen / Spielen /
  Kreatives (`k4.days[Tag][Schreiber] = { l, p, n, a, kt, w }`; je Schreiber Maximum, Summe über Schreiber). `k4.days` zählt sekündlich und wird deshalb aus `contentSig`, Konto-Fingerabdruck
  und `M.sigText` herausgelassen, sonst gäbe es ständig „geändert“ und Synchronisierungen.
- **Ruhigere Feiern:** in Klasse 4 kürzere Sternfolge am Rundenende (160 ms), höchstens 24 Konfettistücke (bei „Bewegung reduzieren“ keine), keine Leuchtkette, nichts blinkt endlos
  (eine kurze Einmal-Animation beim Umdrehen der Karten); Zusätze der Runde als kleine Zeilen („Neu: Karte …“, „Mission 2 von 3“, „Rekord“), mehrere Treffer in einer Zeile.
- **Tests:** Job `sammeln` in der Suite `klasse4` (`tests/suites/sammeln.js`, 48 Prüfungen): Sticker-Katalog/Tempo/Umstieg, Karten-Lint (nur geprüfte Fakten, Schreibweise), Ziehung
  (Determinismus, Verteilung, Idempotenz), Zusammenführungsgesetze (idempotent, vertauschbar, assoziativ, nie verlustig; 300 Zufallszustände) für Karten, Abzeichen, Rekorde,
  Missionen, Pakete, Tage, Sticker-Maske im Kerndokument; Regressionstests der Korrekturrunde (Kreativfenster, Tagespaket nach Zusammenführen, Album, Hinweis, Sticker-Zählung: `tests/suites/korrektur.js`); Abzeichen (Erreichbarkeit), Missionen (Bestimmtheit, Regeln, Serie), Spielmarken (locker/streng/aus, Ausnahme, mehrere Geräte), Tor-Oberfläche,
  Elternbereich, ruhige Feiern und **Layout in sieben Größen** (375×667, 390×844, 844×390, 844×340, 667×320, 768×1024, 1024×768: nichts abgeschnitten, Knöpfe im Bild, Tippflächen ≥ 44 px,
  kein seitliches Scrollen) für Weltkarte, Missionen, Kartenpaket (zu/offen), Sammlung (Karten/Abzeichen/Rekorde, Filter), Kartenansicht, Tor-Hinweis, Rundenende, Elternbereich.
- **Bekannte Grenzen:** nur Chromium geprüft (kein Safari/WebKit, kein echtes iPad/iPhone; Layout in den sieben Größen nur per Viewport). Die **Tageszeit** (Lernzeit, Spielmarken, Missionen, Streifen) hängt an der Gerätezeit: wer die Uhr zurückstellt, bekommt einen neuen Tag (das gilt ebenso für das bestehende 45-Minuten-Limit; kein Schutz davor). Das Kreativfenster zählt die Zeit im Spiel (Sekundentakt), nicht die Wanduhr; Spiele mit Rundenende kosten weiter eine Marke je Runde. Die **3D-Welt** hat dafür kein Wahrzeichen (WebGL
  headless nicht auswertbar): Sammlung und Missionen sind Bildschirme/Fenster über der Karte (Knopf 🃏 und Karte „Heute dran“ in der Kopfzeile, gelten für 2D und 3D). Zähler (`cnt`, Pakete aus
  guten Runden) sind bei zwei Geräten eine Untergrenze (je Schreiber gezählt, Summe); ein ✨-Tausch auf zwei Geräten gleichzeitig kann doppelt gelten (zugunsten des Kindes). Missionen
  werden beim ersten Ansehen des Tages festgelegt; öffnen zwei Geräte den Tag getrennt, gewinnt beim Zusammenführen eine Festlegung (die mit mehr Fortschritt), der Fortschritt der anderen geht
  nicht verloren, kann aber einer anderen Mission zugerechnet erscheinen. Das Kerndokument des Kontos trägt die K4-Sticker als Bitmaske (`BigInt`; ältere Browser ohne `BigInt` bekommen
  keine K4-Sticker im Konto, nichts bricht). Die bisherige Tagesabenteuer-Karte bleibt neben „Heute dran“ bestehen.

### 🎨 Mal-Atelier in Klasse 4: „Rechne & male“ und „Spiegel-Atelier“ (`js/games/klasse4/_mal.js`, `rechne-male*.js`, `spiegel-atelier.js`, `css/k4-mal.css`)

Zwei freie Spiele (`kind: 'kreativ'`, `grade: 4`, nur Lernstufe `klasse4`) im Bereich 🖌️ Malwerkstatt; in Klasse 1 und Vorschule unsichtbar, die zehn Ausmalbilder
(„Ausmalen“) sind dort unverändert, in Klasse 4 nur noch mit schon gespeicherten Bildern zu sehen. Bedienung nur mit Zeigerereignissen (Pointer Events), kein `:hover`, kein Doppelklick, keine endlosen Animationen. Der Zustand liegt
ausschließlich in `profile.k4.gallery` (kein neuer `LT.store`-Schlüssel) und wird von `LT.merge`, Konto-Sicherung (`cloud.js`: `isFresh`, `progressValue`), Export/Import mitgenommen.

- **🎨 Rechne & male:** 11 selbst gezeichnete SVG-Motive (Mandala, Rakete, Stadt, Ballon, Schmetterling, Roboter, Leuchtturm, Burg, Zug, Berge, Haus; Quelle und Erzeuger
  liegen nicht im Repo, `rechne-male-motive.js` ist die fertige Ausgabe). Jede Fläche trägt ihre Aufgabe als Text **in** der Fläche; daneben steht die Farbtabelle
  (Ergebnisbereich → Farbe, 6 Zeilen, ganze Zahlen, Bereiche lückenlos und ohne Überschneidung von 0 bis „ab …“). Tippen öffnet die Aufgabe mit dem Rechenfeld
  (`LT.k4.keypad`); richtig → Fläche wird in der Farbe ihres Bereichs bunt; falsch → Tipp und zweiter Versuch; nochmal falsch → die Lösung wird gezeigt und die Fläche
  wird trotzdem bunt. Alle Antworten laufen über `K.report` (Fehler kommen „morgen fällig“ wieder), Aufgaben stammen aus dem Kopfrechen-Dojo (`D.build`) in der **Stufe des Kindes**
  (Fertigkeiten `mal`, `geteilt`, `plusminus`, `gesetze`; nur reine Rechenausdrücke) und werden vom unabhängigen Löser `D.solve` geprüft.
  - **Bereiche:** `RM.makeBounds()` nimmt Quantile aus rund 280 Aufgaben der aktuellen Stufe, rundet auf „schöne“ Zahlen und sorgt für streng steigende Grenzen
    (5 Grenzen, 6 Bereiche, höchstens 4000). Zu jeder Fläche wird eine Aufgabe gewählt, deren Ergebnis im Bereich ihrer Farbe liegt **und** deren Text in das Textfeld passt
    (`layoutLabel`, 1–2 Zeilen, Schrift 9–14 Einheiten). Reihenfolge der Suche: fällige Wiederholung, Aufgabe der eigenen Stufe, benachbarte Stufen, Ersatzaufgabe aus Rechenausdruck.
  - **Spielstand** `gallery.rm = { Arbeits-Kennung: { m: Motiv, t: Beginn, b: [5 Grenzen], a: { Fläche: [Fertigkeit, k, p, (1 = Wiederholung)] }, f: [gefärbte Flächen], d: fertig am } }`.
    Mit `d` werden `a` und `b` gelöscht. Offene Arbeiten bleiben bis zum nächsten Mal liegen (Karte „angefangen“), Aufgaben ändern sich nach einem Stufenwechsel.
  - **Belohnung:** das erste fertige Bild je Motiv gibt das Kartenpaket `mr:<Motiv>` (Sammeln-Karten, `LT.k4s.cards.grant`), jedes weitere 3 ✨ Glanzpunkte; jedes Bild kommt in die Galerie (Vorschau und Großansicht).
  - **Zusammenführen:** je Arbeit Vereinigung der gefärbten Flächen (nichts geht verloren), „fertig“ gewinnt und das früheste Datum; Aufgaben/Grenzen nur solange offen (die mit mehr gefärbten Flächen).
- **❄️ Spiegel-Atelier:** freies Malen mit Symmetrie: aus, links–rechts, Mandala mit 6 oder 8 Spiegelachsen (Drehspiegelung) sowie Drehung ohne Spiegelung (C6, C8). Pinselstärke (5), 16 Farben,
  Stifte Stift / Regenbogen / Verlauf / Radierer, Zurück und Wiederholen, 4 Papierfarben, Löschen mit Rückfrage („Alles löschen?“), 8 Plätze in einer Galerie mit Vorschau.
  - **Strichdaten** (`gallery.at = { '0'…'7': { s: { Strich-Kennung: Kurzcode | '' }, c: Löschzeit, p: Papier, pt: Zeit des Papiers, t } }`): Kurzcode = Werkzeug, Farbe, Größe, Symmetrie (je 1 Zeichen) + Startpunkt
    (4 Zeichen) + je Punkt 2 Zeichen Schritt auf einem 1000×1000-Raster (höchstens 600 Punkte je Strich, längere Striche werden geteilt); ein Strich mit 100 Punkten ≈ 210 Zeichen. Ein Bild darf höchstens
    32 000 Zeichen haben („Das Bild ist fast voll“/„voll“, ruhig, nichts geht verloren).
  - **Leistung:** **Zurück** stellt die Fläche aus einem gemerkten Bild vor dem letzten Strich wieder her (`drawImage`, kein Neuzeichnen aller Striche; nur wenn das Bild nicht passt, wird neu gezeichnet), **Vor** zeichnet nur die zurückgenommenen Striche nach; die Vorschauen der acht Plätze werden einzeln nacheinander gezeichnet und zwischengespeichert (Kennzeichen aus Strichen, Papier und Größe; `A.thumbDraws` zählt für den Test), ein zweiter Besuch der Plätze ohne Änderung zeichnet nichts neu. Der Strich wird beim Zeichnen nur **inkrementell** (letztes Segment) auf die Fläche gezeichnet, nie das ganze Bild je `pointermove`; Pixelgröße der Fläche ≤ 1100 px und ≤ 2 × Anzeigegröße
    (Bildschirmdichte höchstens 2), Zeichenfläche und Führungslinien getrennt; Vorschauen als Bild mit 240 px. Zweiter Finger/Handfläche wird ignoriert (`isPrimary`), Zoom-Gesten (`gesturestart`/`gesturechange`) sind im ganzen Atelier unterbunden (auf der Bühne, nicht nur auf der Fläche), `touch-action: pan-x pan-y` auf Bühne und Werkzeugleiste. Ein sehr langer Zug (mehr als 600 Punkte) wird in mehrere Striche geteilt; beim Lesen erkennt `A.continues` sie als **Fortsetzung** (gleiche Einstellungen, Start = Ende, Vorstück mit 600 Punkten; das Format der Kurzcodes bleibt gleich): der Regenbogen läuft ohne Naht weiter, und ein Zurück/Vor nimmt den ganzen Zug (alle Teilstücke) zurück bzw. bringt ihn wieder.
  - **Hochformat (iPad):** Werkzeuge als Reiter unter der Fläche, acht Farbfelder je Reihe ab 700 px Breite; die Fläche ist dadurch bei 768×1024 rund 517 px groß (vorher 316 px).
  - **Zusammenführen** (`LT.merge.gallery`): ein Strich ist ein Eintrag mit eigener Kennung (Zeit + Zufall) → Vereinigung; Löschen = Löschzeit `c`, Striche vor `c` zählen nicht mehr, **Grabsteine** (`''`) sind
    dauerhaft; Papier: das neuere (`pt`) gewinnt. Idempotent, vertauschbar, assoziativ (300 Zufallszustände je Gesetz im Test).
- **Speichern:** jeder fertige Strich bzw. jede gefärbte Fläche geht sofort durch `K.mal.persist()` (`LT.progress.save(true)` + Spiegel in IndexedDB), also dasselbe Verfahren wie bei „Ausmalen“. Ein Strich, den der Finger noch hält,
  wird bei `visibilitychange`, `pagehide`, Spielende und beim Zeitlimit abgeschlossen und gespeichert; nur bei hartem Beenden **mitten im Strich** geht dieser eine Strich verloren (Test „hartes Beenden“ prüft Strich und Fläche).
  Zeitlimit wie in Stufe A: ruhiger Hinweis, Gnadenfrist, dann sanftes Ende; Atelier-Voreinstellungen (Pinsel, Farbe, Symmetrie) gelten nur für die Sitzung.
- **Tests:** Job `mal` in der Suite `klasse4` (`tests/suites/mal.js`): Anmeldung/Dateien, Kurzcode (2000 Zufallsstriche, kaputte Texte), Pixel-Symmetrie, Zusammenführungsgesetze, Export/Import, Motive und Bereiche,
  **88 200 Aufgaben** (11 Motive × 8 Stufen × ≥ 1000: Löser, Bereich, Textfeld), Spielablauf beider Spiele, Leistung, Bildschirmdichte 3, **hartes Beenden** (Seite ohne Lebenszyklus-Ereignisse wird geschlossen, zweite Seite liest),
  Zeitlimit, **Layout in sieben Größen** (375×667, 390×844, 844×390, 844×340, 667×320, 768×1024, 1024×768).
- **Nicht umgesetzt / bekannte Grenzen:**
  - **„Als Bild speichern“** fehlt absichtlich: auf iOS ist das Speichern eines Canvas (`toBlob` + Download/Teilen) in Safari/als Startbildschirm-App nicht zuverlässig und hier nicht prüfbar. Die Großansicht in der Galerie
    lässt sich mit dem Bildschirmfoto des Geräts sichern.
  - **3D-Welt:** kein neues Wahrzeichen (WebGL headless nicht prüfbar); die Spiele erscheinen in der Insel „Malwerkstatt“ (2D-Karte und Liste, in 3D über den vorhandenen Stiftebecher).
  - Nur Chromium getestet (kein Safari/WebKit, kein echtes iPad/iPhone); Layout nur per Viewport. Tippflächen der Bildflächen sind durch das Motiv vorgegeben (kleine Flächen ≈ 25–35 px, im Test mindestens 14 px),
    Aufgabentexte sind auf dem Handy quer klein (≈ 11 px); Texte brechen nur außerhalb von Klammern um (deshalb passen Aufgaben mit Klammern nur in größere Flächen). Bereiche mit nur einem Wert heißen „genau n“, der Tipp beim Teilen durch 10 fragt „Wie oft passt die 10 in …?“ und verrät das Ergebnis nicht. Bei 667×320 kann ein langer Tipp in „Rechne & male“ (3–6 Zeilen in der schmalen Spalte) unter den Bildrand ragen; die Bühne scrollt, der Test prüft die Erreichbarkeit (früher: zufällig mal im Bild, mal nicht). Im Handy-Querformat bleibt die Zeichenfläche mit rund 190 px klein (Flo-Spalte 96 px, Werkzeugleiste 326 px); Flos Sprechblase kann sie kurz überdecken.
  - Zusammenführen: der Zeitversatz zweier Geräteuhren wird nicht ausgeglichen (die spätere Löschzeit `c` gewinnt); ein volles Bild wird beim Zusammenführen nicht gekürzt (die Obergrenze gilt beim Malen, nicht beim Mergen); ist der Speicher des Geräts voll, bleibt das Bild nur in IndexedDB (ohne Meldung).
  - Bei zwei Geräten, die dieselbe offene Arbeit verschieden weiterfärben, bleibt nur die Vereinigung der gefärbten Flächen; die Aufgaben der übrigen Flächen können sich unterscheiden (die der Gewinner-Seite gelten).

### 🤖 Code-Labor in Klasse 4 (Insel „Tüftler“; `js/games/klasse4/code-*.js`, `css/k4-code.css`, `js/world3d/islands/tueftler.js`)

Ein Spiel (`kind: 'spiel'`, Aufgabenspiel `tasks`, `grade: 4`, nur Lernstufe `klasse4`) auf der neuen Insel 🤖 **Tüftler** (2D-Karte und 3D-Wahrzeichen: Roboter aus Blöcken, Spielfeld mit Fahne und
Kristall, zwei sich drehende Zahnräder). Ein kleiner Roboter steht in einer Welt aus Blöcken: Boden in drei Höhen (0, 1, 2), Wasser, Mauern, Kristalle, Ziel, Schalter und Tore. Das Kind baut aus
Befehlskarten ein Programm und startet es. Es lernt Reihenfolge, Schleifen, Bedingungen und Funktionen – und räumliches Denken. Bedienung nur mit Zeigerereignissen, kein `:hover`, kein Doppelklick.

- **Karten:** VORWÄRTS, LINKS DREHEN, RECHTS DREHEN, SPRINGEN; ab Welt 3 WIEDERHOLE n-MAL (2–9), ab Welt 5 WENN (Hindernis / Lücke / Kristall voraus, mit „dann“ und „sonst“), ab Welt 7 eine eigene FUNKTION A
  (Aufruf-Karte; in der Funktion selbst kein Aufruf). Karten werden **angetippt** (Einfügen an der markierten Stelle, Auswählen, Früher/Später, Löschen, „＋“ am Ende eines Blocks) oder am **Griff gezogen**
  (Pointer Events mit Geisterkarte und Markierung). Höchstens 30 Karten. Zähler „Karten: n · 3 ★ bis k Karten“; eine Schleife oder ein Wenn kostet 1 Karte plus die Karten darin. **Wiederhole in Wiederhole** gibt es erst ab Welt 4 (Tiefe 2), in Welt 3 lehnt die Oberfläche die zweite Karte ruhig ab; in **Welt 7 gibt es keine Wiederhole-Karte** (die Funktion soll die Arbeit sparen; der Einführungstext 7-1 sagt es). Los!/Halt ist entprellt (450 ms: ein Doppeltipp hält den Lauf nicht an).
- **Regeln** (eine einzige Stelle: `code-core.js`, ohne Oberfläche, im Browser und in Node): Vorwärts auf gleiche oder tiefere Höhe geht (tiefer = hinunter), höher = „Aua“, Wasser = „Platsch“ (Roboter zurück zum Start, Programm bleibt);
  Springen steigt genau eine Stufe hinauf, sonst springt der Roboter über ein Feld (Landung nicht höher als er selbst, über Wasser ist erlaubt); Kristalle werden beim Betreten gesammelt, ein Schalter öffnet alle Tore
  (ein geschlossenes Tor ist eine Mauer); gewonnen = Ziel erreicht und alle Kristalle gesammelt, der Lauf endet sofort. Ein Programm ohne Ende endet mit einem ruhigen Hinweis: höchstens **300 Befehle** (`C.RUN_LIMIT`) und höchstens **3000** Schleifendurchläufe, Wenn-Prüfungen und Aufrufe zusammen (`C.OPS_LIMIT`; leere oder tief verschachtelte Schleifen hielten sonst die Seite an; die zweite Umsetzung in `tests/lib/code-brute.js` spiegelt beide Grenzen).
- **Bedienung:** Los (während des Laufs „Halt“), Schritt (ein Befehl je Tipp), Tempo (normal/langsam), Zurück, Tipp (genau **eine** nächste Karte, nie das ganze Programm; zählt als Tipp; bei Schleife/Wenn zuerst nur der Kopf, der Inhalt erst, wenn er liegt; ein Anfang, der noch zum Ziel führt, wird nie als falsch gemeldet, erst ab der Karte, die Aua/Platsch/Sackgasse bringt, heißt es „fix“; der Tipp nennt nur Karten, die die Welt kennt), Leeren; die Ablaufleiste hebt die
  gerade ausgeführte Karte hervor, bei einem Fehler die schuldige. Mini-Einführung (Text über der Welt) in Welt 1 und 2 und beim ersten Level jeder neuen Kartenart. Fehler sind freundlich: „Aua“ (mit Grund: Wand, zu hoch, Rand, Tor zu),
  „Platsch“, „Fast!“ (knapp daneben, Kristall fehlt); nie Game Over. Sterne: höchstens `par` Karten → 3, höchstens `par + 2` → 2, sonst 1; „Mit weniger Karten“ verbessert, Sterne werden nie schlechter.
- **Welten (Kampagne, 36 Level):** 1 Startwiese (Reihenfolge, 5), 2 Hüpfinsel (Springen und Stufen, 5), 3 Schleifenstern (5), 4 Muster-Mond (Schleifen in Schleifen, 4), 5 Entscheidungsfeld (Wenn, 5), 6 Torpalast (Schalter und Tore, 4),
  7 Funktionsfabrik (4, ohne Wiederhole; `par` 8/8/9/9 ist das Optimum, keine Funktion bis 6 Karten unterbietet es), 8 Meisterlabor (alles zusammen, 4). Welt 1 und 2 sind von Hand gezeichnet (die Lösungen sind optimal: Breitensuche), Welt 3–8 wurden mit dem Erzeuger gebaut, mit festen Startwerten ausgewählt
  und eingefroren (`code-levels.js` ist die Ausgabe des Bauskripts, das nicht im Repo liegt); alle Lösungen und `par`-Werte sind geprüft. **Endlos:** `C.generate({stage, dif, seed})` (`code-gen.js`) erzeugt nur lösbare Level
  (jede Karte wird mit dem Simulator und dem Löser geprüft; es gibt eine Notlösung „gerader Weg“, die in 8000 Versuchen nie gebraucht wurde); „Zufall“-Kachel in jeder offenen Welt und „Weiter“ nach der Kampagne.
- **Sammeln:** Kristalle im Level; Weltkarte mit Sternen je Level und je Welt; **7 Roboter** (Blechi, Minze, Sunny, Rosa, Dämmerung, Kupfer, Goldi), freigeschaltet bei 0/6/15/30/50/75/100 Sternen (Sterne aller Level + ein Stern je 2 Übungslevel);
  Auswahl in „Roboter“ auf der Weltkarte, der gewählte Roboter erscheint in 2D und 3D (mit Hut/Antenne).
- **Anpassung** (`LT.k4`, Fertigkeiten `code-seq`, `code-loop`, `code-if`, `code-func`; jede beginnt bei Stufe 1, `K.FIXED_START`): „Weiter“ (`C.nextLevel`) nimmt das erste Level ohne Sterne; **kurzer Weg**: nach drei Sternen in 1-3 geht es zu 2-1, 2-2 und
  (mit je mindestens zwei Sternen) gleich zu 3-1, die ausgelassenen Level bleiben spielbar; ist die Fertigkeit ≥ 2 Stufen schwächer als das Level, kommt ein
  Übungslevel derselben Welt (höchstens zwei hintereinander); ist sie ≥ 2 Stufen stärker, darf das Kind bis zu 3 Level vorspringen (das Level wird frei); nach der Kampagne endlos passend zur schwächsten Fertigkeit.
  Eine **Runde = 3 Level**, Spielanteil-Regel wie in Stufe A; eine Aufgabe zählt als gut, wenn höchstens 2 Fehlversuche und höchstens 2 Tipps nötig waren.
- **Spielstand** `profile.k4.code = { v, st: { 'Welt-Nr': Sterne }, hi: höchster freier Index, g: Übungslevel, skins: [Kennungen], sel: 'Zeit(8, base36)+Kennung' }` – kein neuer `LT.store`-Schlüssel. `LT.merge` führt ohne Sonderfall zusammen
  (Zahlen = Maximum, Listen = Vereinigung, Text = der größere: die spätere Roboter-Wahl gewinnt); `M.codeCovers` für den Verlust-Test, `cloud.js` (`isFresh`, `progressValue` = Sterne + Roboter) und Export/Import kennen den Stand.
- **Darstellung austauschbar:** 3D (`code-3d.js`: three.js aus `vendor/three.min.js` zur Laufzeit, schräge Parallelkamera, Boden und Mauern als je ein `InstancedMesh`, Schattenscheibe statt Schattenwurf, Pixelverhältnis ≤ 2, auf dem Telefon ≤ 1,5, Zeichnen nur bei Bedarf plus
  ruhige Leerlauf-Animation, Pause bei `document.hidden`, `ResizeObserver`/`orientationchange`, `webglcontextlost` → sofort die flache Ansicht, `destroy()` gibt Geometrien, Materialien, Renderer und GL-Kontext frei) **oder flach** (`code-view.js`, SVG-Draufsicht mit
  denselben Karten und demselben Simulator). Im Testmodus (`?test`) und ohne WebGL immer flach; mit `&3d=1` 3D. Auf der Weltkarte der 3D-Welt ist die Insel ein Wahrzeichen (`js/world3d/islands/tueftler.js`).
- **Zeitlimit** wie in Stufe A: ruhiger Hinweis, Gnadenfrist (kein Abbruch mitten im Programm; was in der Gnadenfrist gelöst wird, wird gespeichert), dann sanftes Ende.
- **Tests:** Job `code` in der Suite `klasse4` (`tests/suites/code.js`) und Job `code3d` in der Suite `3d` (`tests/suites/code3d.js`); die Spiellogik-Prüfungen stecken in `tests/lib/code-props.js` und laufen auch allein:
  `node tests/lint-code.js [--quick]` (je Stufe ein Kindprozess). Inhalt: Kampagnen-Lint (36 Level: Karte lesbar, Lösung gewinnt in **zwei unabhängigen Umsetzungen** – `code-core.js` und `tests/lib/code-brute.js`, `par` = Kartenzahl, Werkzeuge der Stufe, Konzept der Welt
  wird gebraucht, Optimum: Welt 1–2 vollständig, `par` ≤ 5 gegen **vollständige Aufzählung** aller Programme, sonst Löser mit Bausteinen bis 5 Karten), **8 × 1000 erzeugte Level** (lösbar nach beiden Umsetzungen, deterministisch, `par` stimmt, Optimum gegen vollständige Suche
  bei kleinen `par`, Schwierigkeit steigt), **Simulator gegen die zweite Umsetzung** (~18 000 Zufalls- und veränderte Lösungsprogramme: Endzustand, Ergebnis, Schrittzahl, Schalter, Kristalle; deterministisch), Bearbeitungsmodell (6000 Zufallsänderungen: Kennungen eindeutig, n in 2–9, kein Aufruf in der Funktion, ≤ 30 Karten),
  Fortschritt und Anpassung (Zufallsverläufe), Zusammenführen (300 Zufallsstände: idempotent, vertauschbar, assoziativ, nie verlustbehaftet). Dazu Oberflächen-Tests (flache Ansicht), Zeitlimit und **Layout in sieben Größen**; 3D: Darstellung, Zeichenaufrufe, Bild nicht leer,
  Drehen, Aufräumen, Kontextverlust, versteckter Tab, Pixelverhältnis auf dem Telefon.
- **Bekannte Grenzen:**
  - `par` ist exakt nur für Welt 1–2 (Breitensuche) und, wo das Optimum aus Bausteinen bis 3–5 Karten besteht (Löser `C.solve`, `maxItem`); sonst eine **obere Schranke** (eine Lösung, die das Kind billiger findet, bekommt trotzdem 3 Sterne). Messung (40 Stichproben je Welt, tieferer Löser): Welt 3 bei 6, Welt 4 bei 2, Welt 6 bei 1 um höchstens 1–2 Karten zu hoch (Welt 6 und 8 suchen beim Erzeugen einmal tiefer). Welt 7: `par` ist das Optimum (Prüfung mit `C.solveFn`, auch bei erzeugten Leveln; Erzeugung ≈ 15 ms); Welt 8 (Funktion mit allen Werkzeugen): `par` = Referenzlösung des Erzeugers (die Funktionssuche dort dauerte im Mittel 11 s und ist beim Erzeugen deshalb aus).
  - Welt 3–8 der Kampagne sind erzeugt und ausgewählt, **nicht** von Hand gezeichnet; die Einführungstexte gibt es für Welt 1–2 und für das erste Level jeder weiteren Welt.
  - 3D nur in Chromium mit SwiftShader geprüft (kein echtes Safari/iPhone/iPad, keine Messung der Bildrate auf Geräten). Das Kind erlebt auf iOS die flache Ansicht, wenn WebGL fehlt oder der Kontext verloren geht.
  - **3D:** die Mauern sind 1,1 hoch (vorher 1,5): auf dem Lösungsweg der 36 Level ist der Roboter nirgends mehr zu weniger als 50 % hinter Mauern verdeckt (Lichtstrahl-Prüfung im Test). „Halt“ beendet auch den 3D-Lauf sofort (kein späterer Schritt, kein Jubel nach dem Zurücksetzen).
  - Im Handy-Querformat (Höhe ≤ 600 px) ist Flos Sprechblase im Spiel ausgeblendet und die Flo-Spalte schmal (84 px); alle wichtigen Texte stehen dann in der Meldungszeile über der Welt (`.cl-msg`).
  - Sprachausgabe: Meldungen und Tipps laufen über `ctx.say` (Gerätestimme/Tippen wie in Stufe A); es gibt keine aufgenommenen Sprachpakete für dieses Spiel.

### 🎈 Zahlen-Zeppelin in Klasse 4 (Mathe-Arena; `js/games/klasse4/zeppelin-tasks.js`, `zeppelin.js`, `css/k4-zeppelin.css`, `js/world3d/islands/mathe4.js`)

Ein ruhiges Luftschiff fährt über eine Landschaft (Himmelsstreifen mit Hügeln, Wolken und kleinem Zeppelin): jede Aufgabe bringt es einen Schritt weiter, jede Antwort auf Anhieb lässt es ein wenig steigen, eine Runde (8 Aufgaben)
ist eine **Etappe** („Etappe n von 8“). Das Spiel ergänzt das Kopfrechen-Dojo und deckt den **Zahlenraum bis 1 000 000** (LehrplanPLUS Jgst. 4) ab, ohne die Dojo-Fertigkeiten `stellen`, `million`, `runden` zu verdoppeln.
Spiel: `zahlen-zeppelin` (Mathe-Arena, `grade: 4`, nur Lernstufe `klasse4`, Art Lernspiel, adaptiv `k4`, 8 Stufen, 8 Aufgaben je Runde, keine Vorführung). Zu Beginn wählt das Kind eine Fertigkeit oder „Gemischt“ (fällige Wiederholungen und schwächere Fertigkeiten zuerst).
Alle Texte stehen auf dem Bildschirm (keine Aufnahmen); Vorlesen nur auf Tipp (Flo/🔊, Gerätestimme, Tausenderpunkte werden vorgelesen als zusammenhängende Zahl). Bedienung nur durch **Antippen/Ziehen und Zahlenblock** (keine Tastatur nötig).

- **Fünf Fertigkeiten, je 8 Stufen** (neue Schlüssel in `profile.k4.skills`, kein neuer `LT.store`-Schlüssel; Namen/Symbole über das neue Verzeichnis `K.registerSkills`/`K.skillInfo` für Elternbereich, Missionen, Sammelkarten):
  - 📏 **Zahlenstrahl** (`strahl`): Marke setzen (Stufe 1–8: 0–1 000 … 0–1 000 000, Ausschnitte 3 000–4 000, 30 000–40 000, 340 000–350 000 usw.), Pfeil ablesen (Auswahl aus 4 Ablesefehlern oder Zahlenblock). Zehn Teilstriche, beschriftet sind die Enden und jeder 2. bzw. 5. Teilstrich; **beim Ablesen steht der Pfeil auf keiner Stufe auf einer Beschriftung** (sonst wäre die Zahl schon da), nur Stufe 1 (Marke setzen) zeigt Ziele auf beschrifteten Strichen. Liegt eine Beschriftung unter dem Pfeil oder überlappen sich Beschriftungen (schmale Bildschirme), werden sie ausgedünnt (immer ≥ 3 sichtbar).
  - 📝 **Zahlwörter** (`wort`): Zahl → Zahlwort (Auswahl aus 4; die Frage lautet „Nur ein Wort passt zur Zahl und ist richtig geschrieben.“; genau **eine** Schreibweise ist richtig, die anderen sind typische Fehler: Leerzeichen im Wort, fehlendes „und“, Einer/Zehner vertauscht, sechszehn/siebenzig/dreizig …, oder ähnliche Zahlen) und Zahlwort → Zahl (Zahlenblock) bis eine Million.
  - ⚖️ **Ordnen und vergleichen** (`ordnen`): 3–5 Zahlen antippend ordnen (auf- und absteigend, mit wachsender Ähnlichkeit: gleiche Anfangsziffern, Nullen-Fallen), <, = und > setzen (auch zwischen Termen wie „4 · 93.574“).
  - 🔢 **Nachbarn und Folgen** (`folge`): Vorgänger/Nachfolger (auch …000/…999 und die Million), volle Tausender/Zehntausender/Hunderttausender, Folgen in Schritten ±10 … ±25 000 über Stellenwertgrenzen (eine/zwei Lücken, vorwärts/rückwärts).
  - 🧱 **Stellenwerttafel** (`tafel`): Tafel lesen (auch mit leeren Feldern = 0), Zahl aus Stellenwert-Karten legen (Karten antippen), Bündeln („25 H = ?“), „Wie viele ganze Tausender stecken in …?“.
- **Aufgaben:** je Fertigkeit ein Erzeuger (`Z.gen`), ein **unabhängiger Löser** (`Z.solve`: Zahlwörter mit eigener, strenger Grammatik statt `K.words`, Sortieren und Vergleichen über Ziffernketten statt Zahlen, Folgen über Zeichenketten-Rechnung), ein Wiederaufbau aus Art + Parametern (`Z.build`, für die „Wiederholung von gestern“), `Z.lint` (Schema, Textlänge, kein `undefined`/`NaN`, **Tipp verrät die Lösung nicht**, Auswahl = 4 verschiedene Möglichkeiten mit der Lösung) und `Z.verify` (genau eine richtige Wortschreibweise, Falschschreibungen sind wirklich ungültig, Zahlenstrahl: Ziel auf einem Teilstrich, Auswahl auf dem Strahl, Folge hat sichtbare Nachbarn). Handgeschriebene Regeln statt Massenerzeugung; Texte und Tipps sind fest formuliert.
- **Zahlenstrahl-Toleranz (eindeutig festgelegt):** die Marke rastet beim Antippen/Ziehen auf den **nächsten Teilstrich** ein (± ½ Teilstrich); richtig ist **genau der Zielteilstrich**. Die Toleranz ist damit immer kleiner als der Abstand zur nächsten Beschriftung (≥ 2 Teilstriche) und nie pixelgenau nötig: Berührfläche ist die ganze Strahlzeile (≥ 80 px hoch); **senkrechtes Wischen setzt keine Marke** (es scrollt die Seite; die Marke wird erst beim Loslassen gesetzt, wenn der Finger sich nicht bewegt hat), waagerechtes Ziehen schiebt die Marke; die Marke hat einen 44-px-Griff, ◀ ▶ stellen auf den Teilstrich genau, „Hier!“ bestätigt; die Marke steht erst nach dem ersten Antippen da und zeigt **keinen** Wert. Abstand der Teilstriche ≥ 24 px zum Setzen (375 px breit: ≈ 28 px).
- **Schwierigkeitsmaß** (`Z.metric`, nur Tests): Stellenzahl der Zahlen + Zuschläge (Nullen in der Mitte, gleiche Anfangsziffern/Ähnlichkeit, Stellenwertwechsel, Terme, Ausschnitt statt Gesamtstrahl, ohne Auswahl). Test: Mittel je Stufe über 140–300 Aufgaben steigt mit Spearman ρ ≥ 0,75 (gemessen: Zahlenstrahl 1,0, Zahlwörter 1,0, Ordnen 0,98–1,0, Folgen 0,98, Tafel 0,93), kein Rückgang zwischen Nachbarstufen über 1, Spanne ≥ 3.
- **Spielablauf wie im Dojo:** Fehler 1 → knapper Tipp „So geht’s“ (verrät die Lösung nicht), zweiter Versuch (nach dem ersten Fehler sind Antippen und Zahlenblock 0,5 s gesperrt, damit ein Doppeltipp nicht gleich die Lösung auslöst); Fehler 2 → Lösung (Zahl, Wort, Reihenfolge, Vergleich, Karten; beim Strahl die grüne Lösungsmarke) und „Weiter“. Fertigkeit steigt/fällt wie überall in Klasse 4 (schneller Start, +1 nach 3 richtigen, −1 nach 2 falschen in Folge), Fehlaufgaben kommen „morgen“ wieder; Hinweis bei neuer Höchststufe. Ein Aufgabenspiel wird beim Zeitlimit wie das Dojo am Rundenende gestoppt (Gnadenfrist/Tor).
- **Einbindung:** Insel `mathe4` (2D-Karte automatisch über die Anmeldung; 3D: das Wahrzeichen der Rechenschule plus ein langsam kreisendes Luftschiff, ein Mesh, bei „reduzierter Bewegung“ fast still); Abzeichen **Luftschiffer** (alle 5 Fertigkeiten je ≥ 5 Aufgaben; damit 29 Abzeichen, mit dem Rechtschreib-Detektiv 30); Tagesmissionen und Elternbereich kennen die neuen Fertigkeiten (`K.learnSkillIds`, `K.skillInfo`); „Lernrunde starten“ wählt unter den Klasse-4-Lernspielen das mit den meisten fälligen Wiederholungen, bei Gleichstand das weniger gespielte (frisches Konto: Dojo; so wechseln Dojo und Zeppelin ab).
- **Tests:** Jobs `zeppelin-logik`, `zeppelin-spielen`, `zeppelin-layout` (Suite `klasse4`, `tests/suites/zeppelin.js`); die Eigenschaftsprüfung steckt in `tests/lib/zeppelin-props.js` und läuft auch allein: `node tests/lint-zeppelin.js [n je Stufe]`.
  Inhalt: je Fertigkeit **8 × 140 = 1 120 Aufgaben** (Lint, genau eine richtige Antwort, Löser = Lösung, Wiederaufbau, richtige Antwort wird angenommen, abgewandelte nicht, ≥ 15 verschiedene je Stufe), **Zahlwörter** (21 201 Rundreisen `K.words` ⇔ strenge Leseprüfung, 30 von Hand geprüfte Beispiele, elf Falschschreibungen werden abgelehnt),
  Zahlenstrahl (2 400 Aufgaben: Ziel nie am Rand, Toleranz < Beschriftungsabstand, beim Ablesen liegt der Pfeil auf keiner Stufe auf einer Beschriftung, Vergleichszahlen höchstens 1 000 000), Durchspielen **aller 14 Aufgabenarten** durch Antippen (richtig, falsch + Tipp, Lösung + Weiter, Fehler wird gemerkt), Strahl bedienen (Antippen, ◀ ▶, Ziehen, hinter dem Ende, senkrechtes Wischen mit echten Touch-Ereignissen setzt keine Marke), Doppeltipp-Sperre, sichtbare Beschriftungen (≥ 3, keine unter dem Pfeil),
  Wiederholung von gestern, Runde „Gemischt“, Zeitlimit, **Layout in sieben Größen** (375×667, 390×844, 844×390, 844×340, 667×320, 768×1024, 1024×768; 14 Aufgabenarten, jeweils auch nach Tipp und nach Lösung: alles im Bild oder erreichbar, Ziele ≥ 44 px, nichts unter Flo, kein seitliches Scrollen, keine endlose Animation, Teilstriche und Beschriftungen, Luftschiff im Himmel), Quelltext (kein Hover, keine Modellnamen, keine „ue“-Schreibweisen, Einbindung in `index.html`); dazu die allgemeine Spielprüfung (`--game=zahlen-zeppelin`, alle 8 Stufen).
- **Bekannte Grenzen / nicht geprüft:**
  - Nur in Chromium (Playwright) geprüft; **kein echtes Safari/WebKit, kein iPad/iPhone** (Ziehen mit dem Finger, `touch-action: pan-y` auf dem Strahl, Scrollen neben dem Strahl, Sprachausgabe sind dort nicht erprobt; die Zeigerereignisse sind die Pointer Events, die Tests geben sie nur synthetisch). Die Gerätestimme wurde nicht gehört.
  - Zahlwort-Schreibweisen beruhen auf der Duden-Regel „Zahlwörter bis 999 999 werden zusammengeschrieben“ (einhundert, eintausend, eine Million, zwei Millionen getrennt) und einer unabhängigen Grammatik im Test; eine Quellenprüfung im Netz oder durch eine Lehrkraft steht aus.
  - Im kleinsten Querformat (667×320) liegen beim **Ablesen mit Zahlenblock** die Teilstriche nur ≈ 14 px auseinander (zum Setzen immer ≥ 24 px); die Beschriftungen bleiben lesbar.
  - Die Auswahl der Fertigkeit scrollt auf niedrigen Bildschirmen (Querformat) und hat unten Platz für Flo; die Dojo-Auswahl (8 Karten) wurde nicht angefasst.
  - Das Luftschiff gleitet pro Aufgabe einmal (Übergang 0,9 s, bei „reduzierte Bewegung“ ohne); sonst gibt es im Spiel keine Animation.

### 🧺 Größen-Markt in Klasse 4 (Mathe-Arena; `js/games/klasse4/groessen-tasks.js`, `groessen-markt.js`, `css/k4-groessen.css`, `js/world3d/islands/markt.js`)

Ein ruhiger Marktstand mit Markise: jede Aufgabe füllt eine von 8 Kisten („Kiste n von 8“), eine Antwort auf Anhieb legt einen Stern in die Kiste; eine Runde sind 8 Aufgaben.
Das Spiel deckt LehrplanPLUS Mathematik Jgst. 4, Lernbereich „Größen und Messen“ ab (Geld, Längen, Gewichte, Hohlmaße, Zeit) einschließlich **Kommaschreibweise**.
Spiel: `groessen-markt` (Mathe-Arena, `grade: 4`, nur Lernstufe `klasse4`, Art Lernspiel, adaptiv `k4`, 8 Stufen, 8 Aufgaben je Runde, keine Vorführung). Zu Beginn wählt das Kind eine Fertigkeit oder „Gemischt“.
Alle Texte stehen auf dem Bildschirm; Vorlesen nur auf Tipp (Gerätestimme). Bedienung nur durch **Antippen und Zahlenblock** (`K.keypad`, Kommataste nur wenn die Antwort ein Komma braucht; **Komma nur bei € / ct und m / cm**, bei km, t, kg, l und ml stehen ganze Zahlen mit Einheitswechsel; ab 10 000 trennt ein **schmaler geschützter Zwischenraum** die Tausender).

- **Sechs Fertigkeiten, je 8 Stufen** (`grgeld`, `grlaenge`, `grgewicht`, `grhohl`, `grzeit`, `grsach`; Verzeichnis über `K.registerSkills`, kein neuer `LT.store`-Schlüssel): 💶 Geld, 📐 Längen, 🧺 Gewichte, 🥛 Hohlmaße, ⏱️ Zeit, 🛍️ Sachaufgaben. Stufe 1 beginnt mit Einheiten zuordnen und glatten Umwandlungen, in der Mitte kommen gemischte Schreibweisen und Kommaschreibweise (2,50 m = 2 m 50 cm; 3,40 € = 3 € 40 ct), oben Rechnen mit Größen, Vergleichen, Ordnen, Schätzen, Fahrpläne und mehrschrittige Sachaufgaben (22 Vorlagen: Markt, Rezept, Schulweg, Zaun, Lastwagen, Paket, Kino, Sparen, Wanderung, Zeitplan …).
  Aufgabenarten: Umwandeln, Addieren, Vervielfachen, gemischt, Vergleichen (<, =, >), Ordnen (antippen), Münzen und Scheine, Zählen, „Welche Einheit passt?“ (56 handgeschriebene Schätzwerte mit Bereich), Uhrzeiten (24- und 12-Stunden-Zählung mit eindeutigen Tageszeiten), Zeitspannen, Fahrplan (Tabelle), Monate, Wochentage.
- **Eindeutige Antwortformate:** Dezimalantworten werden nach **Wert** verglichen (2,5 m = 2,50 m), Zwei-Felder-Antworten („3 m 40 cm“) verlangen die Normalform (weniger als 100 cm …) mit entsprechendem Hinweis; Zahlen mit Komma stehen nur zusammen mit einer Größeneinheit; in der Zeit gibt es keine Dezimalzahlen, keinen Februar, keine Schaltjahre und keine Sommerzeit.
- **Aufgaben und Prüfung:** handgeschriebene Regeln statt Massenerzeugung (`G.gen`), `G.build` baut jede Aufgabe aus Art + Parametern wieder auf (für die „Wiederholung von gestern“), `G.lint` (Schema, Textlänge, Tipp verrät die Lösung nicht, Auswahl = verschiedene Möglichkeiten mit der Lösung) und `G.verify`. Der **unabhängige Löser** (`G.solve`) liest die sichtbare Aufgabe als **Text** (eigener Tokenizer), rechnet in **ganzzahligen kleinsten Einheiten mit BigInt** (ct, mm, g, ml, s; nie mit Kommazahlen) und wirft bei widersprüchlichem Text einen Fehler statt zu raten.
- **Schwierigkeitsmaß** (`G.metric`, nur Tests; aus dem sichtbaren Text berechnet, Sachaufgaben mit Zuschlag je Rechenschritt): Spearman ρ je Fertigkeit über die 8 Stufen ≥ 0,75 (gemessen 0,88 bis 0,98), größter Rückgang zwischen Nachbarstufen ≤ 1 (gemessen ≤ 0,5), Spanne ≥ 3 (gemessen 3,8 bis 4,8). Das Maß ist ein Text-Stellvertreter, keine Messung an Kindern.
- **Spielablauf wie im Zeppelin:** Fehler 1 → knapper Tipp (verrät die Lösung nicht; 0,5 s Sperre gegen Doppeltipp), Fehler 2 → „Die Lösung:“ und „Weiter“; Fehlaufgaben kommen „morgen“ wieder; Zeitlimit wie bei Stufe A (Rundenende, Gnadenfrist/Tor).
- **Einbindung:** Insel `mathe4` (2D automatisch; 3D: ein kleiner Marktstand als Wahrzeichen, ein Mesh, `markt.js` umhüllt den Insel-Erbauer von `mathe4.js`); Abzeichen **Markthändler** (alle 6 Fertigkeiten je ≥ 5 Aufgaben); Missionen, Elternbereich und „Lernrunde starten“ kennen die Fertigkeiten; Elterntext der Mathe-Arena nennt „Größen und Messen“.
- **Tests:** Jobs `groessen-logik`, `groessen-spielen`, `groessen-layout`, dazu `mathe4-welt` (Suite `klasse4`, `tests/suites/groessen.js`); die Eigenschaftsprüfung steckt in `tests/lib/groessen-props.js` und läuft auch allein: `node tests/lint-groessen.js [n je Stufe]`.
  Inhalt: je Fertigkeit **8 × 140 = 1 120 Aufgaben** (Lint, genau eine richtige Antwort, Löser = Lösung, Wiederaufbau, richtige Antwort wird angenommen, abgewandelte nicht, 2,5 = 2,50, Normalform, ≥ 15 verschiedene je Stufe, keine Lücken), rund 85 von Hand gerechnete Löser-Beispiele, 11 abgelehnte Texte, 3 900 Rundreisen der Schreibweisen, Prüfung der 56 Schätzwerte; Durchspielen aller 16 Aufgabenarten durch Antippen, Eingabeformate, Fahrplan, Wiederholung, Runde, Zeitlimit, 3D-Stand, **Layout in sieben Größen** (375×667, 390×844, 844×390, 844×340, 667×320, 768×1024, 1024×768; 18 Szenen, auch nach Tipp und nach Lösung), Quelltext (kein Hover, keine Modellnamen, kein Lookbehind, kein BigInt-Literal, Einbindung); dazu die allgemeine Spielprüfung (`--game=groessen-markt`, alle 8 Stufen).
- **Nach der Prüfung geändert (Korrekturrunde):** Tausendertrenner (schmaler Zwischenraum ab 10 000) und Komma nur bei € / ct und m / cm (bisher auch km, kg, l); Einzahl in Vergleichssätzen (`rel()`); Schätzaufgaben mit eindeutig besten Antworten (Schätzliste und `estBuild`) und Tipps, die den Wert nicht nennen (`tipLeaks`); Münzen-, Fahrplan- und Handwagen-Texte präzisiert; Auswahl mit langen Antworten (`is-longopts`) und flaches Querformat (Höhe ≤ 360 px) ohne abgeschnittene Teile; neue Layoutprüfung `[flach]`. 3D: der Marktstand steht jetzt frei am Mittelpunkt der Insel (vorher überdeckte er das Zehnerfeld); Test `[Marktstand frei]` vergleicht die Grundflächen aller benannten Wahrzeichen der Insel (die zusammengefassten Gruppen `merged`, `beschriftung`, `beweglich`, `wiese` sind davon ausgenommen).
- **Bekannte Grenzen / nicht geprüft:**
  - Nur in Chromium (Playwright, 3D mit Software-Rendering) geprüft; **kein echtes Safari/WebKit, kein iPad/iPhone**; die Gerätestimme wurde nicht gehört.
  - Die Kommaschreibweise ist auf € / ct und m / cm beschränkt (die Fälle, die der Lehrplan nennt); Dezimalzahlen bei km, kg, l gibt es bewusst nicht. Eine Antwort wie „5,2 €“ (statt 5,20 €) wird nach **Wert** angenommen. Im Kalender fehlt der Februar (bewusst, keine Schaltjahre). Fahrplan-Orte und Namen sind erfunden; eine Prüfung durch eine Lehrkraft steht aus.
  - Im kleinsten Querformat (667×320) ist die Fahrplan-Tabelle schmal (Zahlenblock daneben); Marktstand-Leiste wird dort und bei Höhen ≤ 360 px ausgeblendet.
  - Das Schwierigkeitsmaß ist ein Text-Stellvertreter; ob jede Stufe für ein Kind wirklich „etwas schwerer“ ist, zeigt erst das Spielen.
  - Belege und Entscheidungen zu Fakten stehen im Faktenblatt der Entwicklung (nicht im Repository).

### ⚙️ Spaltenrechner in Klasse 4 (Mathe-Arena; `js/games/klasse4/spalten-tasks.js`, `spaltenrechner.js`, `css/k4-spalten.css`, `js/world3d/islands/rechenmaschine.js`)

Eine ruhige Rechenmaschine: jede gelöste Aufgabe dreht ein Zahnrad („Teil n von 8“), eine Aufgabe auf Anhieb gibt einen Stern am Zahnrad; eine Runde sind 8 Aufgaben.
Das Spiel übt die **schriftlichen Rechenverfahren** (LehrplanPLUS Mathematik Jgst. 3/4, Kompetenzerwartung „automatisiert die schriftlichen Verfahren“) im Zahlenraum bis zur Million.
Spiel: `spaltenrechner` (Mathe-Arena, `grade: 4`, nur Lernstufe `klasse4`, Art Lernspiel, adaptiv `k4`, 8 Stufen, 8 Aufgaben je Runde, keine Vorführung). Zu Beginn wählt das Kind eine Fertigkeit oder „Gemischt“.
Bedienung nur durch **Antippen**: das Kind tippt eine Zelle der Rechnung an (der Zeiger springt nach jeder richtigen Ziffer von selbst zur nächsten) und wählt die Ziffer am kleinen Ziffernblock; die Rechnung steht in **Stellenwertspalten** (E, Z, H, T, ZT, HT, mit Lücke vor den Tausendern; höchstens 6 Spalten).

- **Sieben Fertigkeiten, je 8 Stufen** (`spadd`, `spsub`, `spmal`, `spgeteilt`, `spfehler`, `spluecke`, `spschaetz`; Verzeichnis über `K.registerSkills`, kein neuer `LT.store`-Schlüssel): ➕ Addieren (zwei bis vier Summanden, bis sechsstellig), ➖ Subtrahieren (Abziehverfahren / Entbündeln, Nullen, kürzeres Ergebnis), ✖️ Multiplizieren (mal einstellig; ab Stufe 6 mal zweistellig mit Teilrechnungen und Null als Platzhalter), ➗ Dividieren (durch 2 bis 10, mit und ohne Rest, Nullen im Ergebnis), 🔍 Fehler finden (fertige Rechnung mit GENAU EINEM eingebauten Fehler: falsche Ziffer, vergessener Übertrag oder Entbündeln, falsche Stellenverschiebung, falscher Rest oder falsche Ergebnisziffer bei der Division; das Kind tippt die falsche Stelle, bei einer verschobenen Zeile die ganze Zeile), 🧩 Ziffern ergänzen (1 bis 4 fehlende Ziffern, es passt **genau eine** Lösung), 🎯 Überschlag und Probe (Überschlag: welches Ergebnis passt ungefähr; Probe: welche Rechnung ist die Umkehrrechnung).
- **Sofortige Rückmeldung je Stelle:** eine richtige Ziffer färbt die Zelle grün und der Zeiger springt weiter; eine falsche Ziffer wird orange mit „Stelle prüfen“ markiert, **ohne die richtige Ziffer zu verraten** (Tipp „So geht’s“ und der Hinweis „Schau dir die Spalte der Zehner noch einmal an“, beides ohne Ziffern). Beim Rechnen und Ergänzen kommt die Lösung ab dem **dritten** falschen Eintrag (eine Abweichung vom Zeppelin-Muster mit zwei Fehlern, weil eine Rechnung mehrere Felder hat; jede falsche Eingabe zählt als Fehler im Können), beim Fehlersuchen und Auswählen beim zweiten Fehler.
- **Methodenneutralität (Entscheidung, Quellen im Faktenblatt der Entwicklung):** Im bayerischen Lehrplan wird das **Abziehverfahren mit Entbündeln** unterrichtet; das **Ergänzungsverfahren** nutzen viele Eltern und ältere Bücher noch (ein Jahr, ab wann welches Verfahren gilt, wird bewusst nicht behauptet: dazu fand sich keine übereinstimmende zweite Quelle). Beide Verfahren liefern in jeder Spalte dieselbe Ergebnisziffer. Bewertet wird deshalb **nur die Ergebnisziffer je Spalte** (bei der Division Ergebnisziffer und Rest je Spalte). Die **Merkzeile** (Überträge, Entbündeln) ist eine freie Notiz und wird nie bewertet (Test). Die Tipps sagen „entbündeln oder ergänzen, wie du es gelernt hast“.
- **Zahlenraum und Teiler:** alle Zahlen unter einer Million; **Teiler nur 2 bis 10**, kein zweistelliger Teiler (LehrplanPLUS Jgst. 3/4: „Divisoren bis einschließlich 10, auch mit Rest“; die Teiler bis 20 stammen aus dem abgelösten Lehrplan und fehlen bewusst). Multiplikator einstellig oder zweistellig (Einerziffer nie 0). Bei der Probe wird nie durch eine mehrstellige Zahl geteilt. Anzahl der Summanden (bis 4) und Probe stehen nicht im Lehrplan, sondern in der Aufgabenstellung des Projekts bzw. sind gängige Übung.
- **Aufgaben und Prüfung:** Regeln statt Textbausteine (`SP.gen` über `SP.genRaw` + `SP.verify`: eine Aufgabe wird nie gezeigt, wenn der unabhängige Löser nicht zustimmt), `SP.build` baut jede Aufgabe aus Art + Parametern wieder auf (für die „Wiederholung von gestern“), `SP.lint` (Schema, höchstens 6 Spalten, **Tipps ohne Ziffern**, Textlänge, Tipp verrät die Lösung nicht). Der **unabhängige Löser** (`SP.solve`) liest nur den sichtbaren Text und das Raster, rechnet mit **BigInt**, prüft, dass die Zahlen im Raster die der Frage sind, löst Lücken durch **vollständiges Aufzählen** (genau eine Lösung, sonst Fehler), findet bei „Fehler finden“ den ersten falschen Wert (inkl. Stellenverschiebung) und wirft bei Unsinn einen Fehler statt zu raten. Ein **zweiter Ziffernketten-Prüfer** (`SP.trace`) rechnet die Zwischenschritte nach (Überträge 0 bis 3 bei der Addition, Entbündeln 0 oder 1 bei der Subtraktion, Rest 0 ≤ r < Teiler bei der Division).
- **Schwierigkeitsmaß** (`SP.metric`, nur Tests; eigene Zählung von Überträgen, Entbündelungen, Stellenzahl, Nullen, Summanden, Lücken): Spearman ρ je Fertigkeit über die 8 Stufen ≥ 0,75 (gemessen 0,93 bis 1,00), größter Rückgang zwischen Nachbarstufen ≤ 1 (gemessen ≤ 0,6), Spanne ≥ 3 (gemessen 3,5 bis 8,2). Das Maß ist ein Zahlen-Stellvertreter, keine Messung an Kindern.
- **Einbindung:** Insel `mathe4` (2D automatisch; 3D: eine kleine Rechenmaschine mit Zahnrad als Wahrzeichen, ein Mesh unter 3 000 Dreiecken, `rechenmaschine.js` umhüllt den Insel-Erbauer wie `markt.js`); Abzeichen **Rechenmeister** (alle 7 Fertigkeiten je ≥ 5 Aufgaben); Missionen, Elternbereich und „Lernrunde starten“ kennen die Fertigkeiten; der Elterntext der Mathe-Arena nennt die schriftlichen Rechenverfahren.
- **Tests:** Jobs `spalten-logik`, `spalten-spielen`, `spalten-layout`, dazu `mathe4-welt` (Suite `klasse4`, `tests/suites/spalten.js`); die Eigenschaftsprüfung steckt in `tests/lib/spalten-props.js` und läuft auch allein: `node tests/lint-spalten.js [n je Stufe]`.
  Inhalt: je Fertigkeit **8 × 140 = 1 120 Aufgaben** (Lint, genau eine richtige Antwort, Löser = Lösung, zweiter Ziffernketten-Prüfer, Wiederaufbau, richtige Antwort angenommen, falsche (jede Ziffer um ±1, falsche Zelle, falsche Auswahl) abgelehnt, **absichtlich verfälschte Lösung wird vom Löser erkannt**, Lücken genau eine Lösung nach eigener Aufzählung im Test, Teiler 2 bis 10, Zahlenraum unter einer Million, Überschlag innerhalb 10 % und falsche Antworten ≥ 30 % daneben, ≥ 15 verschiedene je Stufe), von Hand gerechnete Löser-Beispiele, abgelehnte Unsinnsaufgaben (Zahl im Raster ≠ Frage, mehrdeutige Lücke, Lücke ohne Lösung, zwei passende Überschläge oder Proben, Rechnung ohne Fehler); Durchspielen aller 19 Aufgabenarten durch Antippen (richtig, falsch → Tipp ohne Ziffern, nochmal falsch, Lösung + „Weiter“, Fehler fürs Können vorgemerkt), Merkzeile wird nie bewertet, Stellenverschiebung, Wiederholung, Runde „Gemischt“ (8 Zahnräder), Zeitlimit, 3D, **Layout in sieben Größen** (375×667, 390×844, 844×390, 844×340, 667×320, 768×1024, 1024×768; 15 Szenen, auch mit sechs Spalten und nach Tipp und nach Lösung: Ziele ≥ 44 px, nichts abgeschnitten, kein seitliches Scrollen), Quelltext; dazu die allgemeine Spielprüfung (`--game=spaltenrechner`, alle 8 Stufen).
- **Nach der Prüfung geändert (Korrekturrunde):** Lücken-Aufgaben haben auch dann genau eine Lösung, wenn führende Nullen erlaubt wären; die Fehlerart „Quotient“ in „Fehler finden“ entfiel (bei der Division bleibt nur „Rest“); keine führende 0 im Ergebnis des Schülers bei der Subtraktion; Überschlags-Antworten: die richtige ist nach Standardrundung (1 und 2 führende Stellen) die einzige nächstgelegene; die Nullprobe entfiel; Tipp der Subtraktion ohne Verfahrensvorgabe; Folgefehler-Hinweis in der Prüfreihenfolge; **Ziffernblock nie unter Flo oder unter dem Bühnenrand** (`settle()` scrollt, Test `[Taste verdeckt]` mit `elementFromPoint`); gleiche Ziffer sofort nach einer richtigen Ziffer, die in der nächsten Zelle falsch wäre, wird 350 ms ignoriert (Doppeltipp, Test „Doppeltippen“); der Satz „seit 2015“ zum Verfahren steht nicht mehr da (keine Jahreszahl belegt). Alle fünf Spiele: nach dem Antippen einer Fertigkeit beginnt die Frage oben (`stage.scrollTop = 0`, Test „Auswahl gescrollt“ in jeder Layoutgröße); eine neue Aufgabe ignoriert Antippen für 0,7 s (`K.settle`, Klasse `k4-settling`, Test „Beruhigungszeit“), damit ein Doppeltipp auf die alte Stelle nicht sofort die neue Aufgabe beantwortet.
- **Bekannte Grenzen / nicht geprüft:**
  - Nur in Chromium (Playwright, 3D mit Software-Rendering) geprüft; **kein echtes Safari/WebKit, kein iPad/iPhone**; die Gerätestimme wurde nicht gehört.
  - Im flachen Querformat (Höhe ≤ 520 px) steht der Ziffernblock rechts (3 Spalten), die Zahnrad-Leiste ist schmal; bei sechs Spalten ist die Rechnung nur knapp breit genug für Ziele von 44 px (Beschriftungen dort sehr klein, 0,58 rem).
  - Rechnen mit Merkzeile ist freiwillig; wie das Kind in der Schule Überträge notiert (z. B. klein über der Zahl), kann die Merkzeile nicht abbilden. Das Entbündeln bei der Subtraktion wird nicht als Streichung gezeigt.
  - Bei der Division steht im Text „Rest“, in der Schule oft „R“; beide Schreibweisen werden nur als Wort „Rest“ abgefragt.
  - Die Teilrechnung der Division wird als Ergebnisziffer und Rest je Spalte abgefragt, nicht als Zwischenprodukt (Teiler mal Ziffer); wer in der Schule das Zwischenprodukt aufschreibt, kann es nicht eintragen.
  - Zweistellige Teiler gibt es nicht (Lehrplan Jgst. 4: Teiler bis 10); Multiplikation mit Einerziffer 0 im Multiplikator (z. B. mal 40) fehlt bewusst.
  - Das Schwierigkeitsmaß ist ein Zahlen-Stellvertreter; ob jede Stufe für ein Kind wirklich „etwas schwerer“ ist, zeigt erst das Spielen; eine Prüfung durch eine Lehrkraft steht aus.
  - Belege und Entscheidungen zu Fakten stehen im Faktenblatt der Entwicklung (nicht im Repository).

### 🥐 Bruch-Bäckerei in Klasse 4 (Mathe-Arena; `js/games/klasse4/brueche-svg.js`, `brueche-tasks.js`, `bruch-baeckerei.js`, `css/k4-brueche.css`, `js/world3d/islands/baeckerei.js`)

Eine ruhige Backstube mit Markise: jede gelöste Aufgabe füllt eines von 8 Blechen („Blech n von 8“), eine Antwort auf Anhieb legt einen Stern ans Blech; eine Runde sind 8 Aufgaben.
Spiel: `bruch-baeckerei` (Mathe-Arena, `grade: 4`, nur Lernstufe `klasse4`, Art Lernspiel, adaptiv `k4`, 8 Stufen, 8 Aufgaben je Runde, keine Vorführung). Zu Beginn wählt das Kind eine Fertigkeit oder „Gemischt“.
Bedienung nur durch **Antippen und Zahlenblock** (`K.keypad`, keine Kommataste): Auswahl, Vergleichszeichen, Ordnen, **Kuchenstücke und Felder färben** (antippen, nochmal antippen nimmt die Farbe weg, vorgefärbte Teile sind gesperrt, „Fertig“), **Marke auf dem Bruchstrahl** (Tippen oder Ziehen rastet auf den nächsten Teilstrich ein, ◀ ▶ rücken um einen Strich, „Hier!“ bestätigt; senkrechtes Wischen scrollt weiter).
Brüche stehen auf dem Bildschirm **gestapelt** (Zähler, Bruchstrich, Nenner; im Quelltext `{3/4}`), zum Vorlesen als Wort („drei Viertel“).

- **Was der Lehrplan verlangt und was ein Vorgriff ist (Entscheidung, Quellen im Faktenblatt der Entwicklung):** Der LehrplanPLUS Grundschule Mathematik Jgst. 3/4 kennt Brüche **nur** als „im Alltag gebräuchliche einfache Bruchzahlen (½, ¼, ¾) im Zusammenhang mit Größen“ (½ l = 500 ml, ¼ h = 15 min). Zähler, Nenner, Vergleichen, Ordnen und der Bruchstrahl stehen **nicht** im Grundschullehrplan; das Gymnasium beginnt die Bruchrechnung erst in Jgst. 6 („Bruchteile und Bruchzahlen“ mit Kreis- und Rechteckbildern, Zahlengerade). Die ersten Stufen halten sich deshalb an ½, ¼, ¾ mit Größen; alles darüber (Drittel bis Zehntel, Fachwörter, Vergleichen, Bruchteile von Mengen, das Ganze, Bruchstrahl) ist ausdrücklich als **Vorgriff** gekennzeichnet (Elterntext des Spiels und der Mathe-Arena). Nicht enthalten: Erweitern und Kürzen als Regel, Addieren und Subtrahieren von Brüchen, Dezimalzahlen, Prozent.
- **Sechs Fertigkeiten, je 8 Stufen** (`brsehen`, `brfaerben`, `brvergl`, `brmenge`, `brganz`, `brstrahl`; Verzeichnis über `K.registerSkills`, kein neuer `LT.store`-Schlüssel): 🍰 Bruch sehen (Bruch am Bild ablesen, Namen Hälfte … Zehntel, Zähler und Nenner, „Gleich groß?“ mit bewusst ungleichen Teilen, zwei Bilder zusammen), 🎨 Bruch färben (antippen; Kuchen bis 8 Stücke, Streifen bis 6, Tafel bis 12 Felder; gleichwertig „½ von 8 Stücken“; vorgefärbt ergänzen), ⚖️ Brüche vergleichen (gleicher Nenner, gleicher Zähler, mit der Hälfte, gleich viel am Bild, Ordnen von 3 bis 4 Brüchen), 🧁 Bruchteile von Größen (½ l = ? ml, ¾ von 20, Sachaufgaben der Bäckerei, Rest, aus dem Bruchteil das Ganze), 🥧 Ganze und Teile (wie viele Viertel sind 2 Ganze, 7/4 = 1 Ganzes und 3 Viertel, was bleibt übrig), 📏 Bruchstrahl (0 bis 1 und 0 bis 2, ablesen, Marke setzen, gleichwertiger Platz). Insgesamt 25 Aufgabenarten.
- **Bilder sind SVG-Zeichenketten** (`brueche-svg.js`) mit **exakt gleich großen Teilen**: Kuchen sind Kreissektoren zu 360°/n (Start oben, im Uhrzeigersinn), Streifen gleich breite Rechtecke (Breite 240, jedes n der Bruchfamilie teilt 240), Tafel ein Raster gleicher Quadrate, Brötchen ein Raster gleicher Ellipsen. Ungleiche Teile gibt es **nur** in der Aufgabenart „Gleich groß?“ und dort mit deutlichem Unterschied (Antwort immer „Nein“). Beim Vergleichen zweier Bilder sind beide Bilder gleich groß (gleiche Breite oder Höhe).
- **Aufgaben und Prüfung:** Regeln und handgeschriebene Bausteine (`B.gen`), `B.build` baut jede Aufgabe aus Art + Parametern wieder auf (für die „Wiederholung von gestern“), `B.lint` (Schema, Textlänge, wohlgeformte Brüche, Tipp verrät die Antwort nicht, Auswahl ohne zwei gleichwertige Brüche) und `B.verify`. Der **unabhängige Löser** (`B.solve`) rechnet mit **BigInt-Brüchen und ggT** (nie mit Gleitkomma), liest Frage, Auswahl und die **Zeichenkette des Bildes** (Teile zählen, Sektorwinkel mit `atan2`, Breiten und Höhen messen, Teilstriche und Beschriftungen des Strahls zählen) und **wirft bei Zweideutigkeit einen Fehler statt zu raten** (zwei gleichwertige Antworten, ungleiche Teile, Bild zeigt einen anderen Bruch, Teilstrich fehlt, Rest geht nicht auf).
- **Schwierigkeitsmaß** (`B.metric`, nur Tests; aus Nenner, Zähler, Bildart, Antwortform, Zahlengröße berechnet): Spearman ρ je Fertigkeit über die 8 Stufen ≥ 0,75 (gemessen 0,93 bis 1,00), größter Rückgang zwischen Nachbarstufen ≤ 1 (gemessen ≤ 0,3), Spanne **≥ 1,2** (gemessen 1,4 bis 3,3; bewusst kleiner als bei Größen-Markt und Spaltenrechner, weil die Bruchaufgaben im Aufbau enger beieinander liegen). Das Maß ist ein Stellvertreter, keine Messung an Kindern.
- **Spielablauf wie im Zeppelin:** Fehler 1 → knapper Tipp (verrät die Antwort nicht; 0,5 s Sperre gegen Doppeltipp), Fehler 2 → „Die Lösung:“ und „Weiter“; bei nur zwei Antworten (Ja/Nein) wird die falsche nicht durchgestrichen (sonst bliebe die richtige geschenkt); Fehlaufgaben kommen „morgen“ wieder; Zeitlimit wie bei Stufe A.
- **Einbindung:** Insel `mathe4` (2D automatisch; 3D: ein kleines Backhäuschen mit Schornstein und Tortenschild als Wahrzeichen, ein Mesh, keine Bewegung, `baeckerei.js` umhüllt den Insel-Erbauer wie `markt.js` und `rechenmaschine.js`); Abzeichen **Bäckermeister** (alle 6 Fertigkeiten je ≥ 5 Aufgaben); Missionen, Elternbereich und „Lernrunde starten“ kennen die Fertigkeiten; der Elterntext der Mathe-Arena nennt die Brüche mit dem Hinweis auf den Vorgriff.
- **Tests:** Jobs `brueche-logik`, `brueche-spielen`, `brueche-layout`, dazu `mathe4-welt` (Suite `klasse4`, `tests/suites/brueche.js`); die Eigenschaftsprüfung steckt in `tests/lib/brueche-props.js` und läuft auch allein: `node tests/lint-brueche.js [n je Stufe]`.
  Inhalt: je Fertigkeit **8 × 140 = 1 120 Aufgaben** (Lint, genau eine richtige Antwort, Löser = Lösung, Wiederaufbau, richtige Antwort angenommen, abgewandelte (eins mehr, eins weniger, vertauscht, gesperrtes Teil fehlt, Nachbarstrich) abgelehnt, keine gleichwertigen Antworten, Tipps verraten nichts, Rechtschreibung (Ganzes/Ganze, Hälfte/Hälften, Teil/Teile), ≥ 15 verschiedene je Stufe, keine Lücken), **Geometrie aus der Zeichenkette** (Sektoren 360°/n und lückenlos, Streifen gleich breit, Raster, ungleiche Teile nur bei „Gleich groß?“), Bruchstrahl (gleich weite Teilstriche, Beschriftung, Pfeil), 71 von Hand gerechnete Löser-Beispiele, 38 abgelehnte Unsinnstexte, Bruchnamen und Sprechweise; Durchspielen aller 25 Arten (27 Durchläufe) durch Antippen in allen sechs Eingabeformen, Färben, Bruchstrahl mit **echten Mausereignissen**, Darstellung (gestapelt), Zahlenblock, Wiederholung, Runde „Gemischt“, Zeitlimit, 3D-Backstube, **Layout in sieben Größen** (375×667, 390×844, 844×390, 844×340, 667×320, 768×1024, 1024×768; 30 Szenen, auch nach Tipp und nach Lösung; Kuchenstücke zum Färben ≥ 44 px Bogenlänge am Rand), Quelltext; dazu die allgemeine Spielprüfung (`--game=bruch-baeckerei`, alle 8 Stufen).
- **Nach der Prüfung geändert (Korrekturrunde):** **alle sechs Fertigkeiten beginnen auf Stufe 2** (`K.FIXED_START`), bei einem Kind, das in anderen Spielen schon weiter ist, höchstens auf Stufe 3 (`K.START_CAP`); die Stufen 1 und 2 bleiben bei ½, ¼, ¾ des Lehrplans; Vorlesetext (`K.brui.spoken`): Fragezeichen in Antwortfeldern als „wie viele“, Einheiten und Zeitbrüche als Wörter („eine Viertelstunde“); Kuchen mit mindestens 8 Stücken größer (`is-fine`, Tippfläche eines Stücks ≥ 43,5 px, Test `[Kuchenstück Tippfläche]`); Gleichwertige Brüche im Strahl nur mit Nenner 2, 4, 8; Sachaufgaben ohne unglaubwürdige Mengen und Preise (Torte kostet nicht mehr 80 €); Tipps passend zur Antwort (n = 2, „genau gleich“). Der Elterntext nennt die Startstufe. Alle fünf Spiele: nach dem Antippen einer Fertigkeit beginnt die Frage oben (`stage.scrollTop = 0`, Test „Auswahl gescrollt“ in jeder Layoutgröße); eine neue Aufgabe ignoriert Antippen für 0,7 s (`K.settle`, Klasse `k4-settling`, Test „Beruhigungszeit“), damit ein Doppeltipp auf die alte Stelle nicht sofort die neue Aufgabe beantwortet.
- **Bekannte Grenzen / nicht geprüft:**
  - Nur in Chromium (Playwright, 3D mit Software-Rendering) geprüft; **kein echtes Safari/WebKit, kein iPad/iPhone**; die Gerätestimme wurde nicht gehört (Brüche werden als Wörter übergeben, das Vorlesen selbst blieb ungehört).
  - Der größte Teil der Inhalte ist **Vorgriff auf die 6. Klasse**; er ist optional und im Elterntext so benannt. Ob die Reihenfolge zur Schule des Kindes passt, kann nur die Lehrkraft sagen; eine Prüfung durch eine Lehrkraft steht aus.
  - Die Feldbeschriftungen „Ganze“ / „Hälften“ sind Überschriften der Kategorien (die Antwort nennt die Einzahl richtig); ein Tipp zur Zuordnung Wort ↔ Zahl wird nicht gegeben, weil er die Antwort verriete (der Merkkasten zeigt sie). „Weiter“ meldet das Ergebnis, bevor die nächste Aufgabe steht (Rahmen aller Spiele: lädt das Kind genau auf der Lösung-Seite neu, geht nur die Wiederholungsaufgabe verloren).
  - Im Strahl bis 2 mit Sechsteln und Achteln (16 Abschnitte) liegen die Teilstriche auf dem Handy etwa 13 bis 19 px auseinander: Tippen rastet auf den nächsten Strich ein, ◀ ▶ rücken genau um einen Strich.
  - Im kleinsten Querformat (667×320) und bei Höhen ≤ 360 px fehlt die Backstuben-Leiste; bei zwei Bildern und Antwortauswahl muss gescrollt werden.
  - Das Schwierigkeitsmaß ist ein Stellvertreter; ob jede Stufe für ein Kind wirklich „etwas schwerer“ ist, zeigt erst das Spielen.
  - Belege und Entscheidungen zu Fakten stehen im Faktenblatt der Entwicklung (nicht im Repository).

### 📰 Rechen-Reporter in Klasse 4 (Mathe-Arena; `js/games/klasse4/text-szenen.js`, `text-tasks.js`, `textaufgaben.js`, `css/k4-text.css`, `js/world3d/islands/reporter.js`)

Eine ruhige Redaktion: jede gelöste Aufgabe füllt eine von 8 Meldungen im Zeitungskopf („Meldung n von 8“), eine Antwort auf Anhieb legt ein Sternchen an die Meldung; eine Runde sind 8 Aufgaben.
Das Spiel deckt Textaufgaben nach LehrplanPLUS Mathematik Jgst. 3/4 ab („Sachrechnen“ und „Problemlösen“): mehrschrittige Sachaufgaben, die Frage finden, Angaben auswählen (überflüssige und fehlende), die Rechnung wählen, Tabellen und Diagramme lesen, Überschlag, Rechenwege vergleichen.
**Nicht** dasselbe wie der Größen-Markt (Einheiten umwandeln) und der Spaltenrechner (Rechentechnik); einen Fahrplan gibt es hier nicht doppelt, er steckt im Größen-Markt.
Spiel: `rechen-reporter` (Mathe-Arena, `grade: 4`, nur Lernstufe `klasse4`, Art Lernspiel, adaptiv `k4`, 8 Stufen, 8 Aufgaben je Runde, keine Vorführung). Zu Beginn wählt das Kind eine Fertigkeit oder „Gemischt“.
Bedienung nur durch **Antippen und Zahlenblock** (`K.keypad`, keine Kommataste; nur ganze Zahlen): Wo eine Zahl gesucht ist, tippt das Kind sie ein, sonst wählt es aus (zwei bis vier Antworten, die falsche wird nach dem Tippen durchgestrichen und gesperrt). Der Text steht als **Zeitungsmeldung**: Einleitung, **eine Angabe je Zeile**, Hinweis („Nicht alle Angaben werden gebraucht.“), Frage.

- **Sechs Fertigkeiten, je 8 Stufen** (`txfrage`, `txrechnung`, `txangabe`, `txdiagramm`, `txschritt`, `txmehr`; Verzeichnis über `K.registerSkills`, kein neuer `LT.store`-Schlüssel): ❓ Fragen finden (zu den Angaben die Frage wählen, die sich damit beantworten lässt; die anderen scheitern an einer fehlenden Angabe oder haben gar keine), 🧮 Rechnung wählen (die passende Rechnung; ab Stufe 5 **Rechenwege vergleichen** „Welcher Weg führt zum Ergebnis?“, ab Stufe 6 **Überschlag**), 🔎 Angaben prüfen (welche Angabe wird nicht gebraucht, welche fehlt; später mit Zahleneingabe bei überflüssigen Angaben), 📊 Diagramme lesen (Säulen, Balken, Strichliste, Bilddiagramm, Preisliste, Tabelle), 🪜 Zwei Schritte, 🗺️ Mehrere Schritte (drei bis vier Schritte, auch mit Rest und „aufrunden: mindestens gebraucht“).
- **Inhalte (Szenen und Daten, von Hand geschrieben):** 12 Szenen (Schreibwarenladen, Schulfest, Sparen, Kino, Ausflug mit Bus, Radtour, Buch lesen, Bücherregal, Gartenernte, Eier, Sammelkarten, Plätzchen backen) mit je 3 bis 6 Kernangaben, 4 Ablenkern (Angaben ohne Nutzen, die auch Kinder im Alltag lesen, z. B. Alter, Weglänge), 4 bis 8 Zielen (Frage, Einheit, Tipp, ein oder zwei Rechenwege als Ausdrucksbaum), Nicht-Fragen und Paaren von Fragen, die nie zusammen angeboten werden; dazu 9 Diagramm-Themen, 3 Preislisten, 3 Tabellen. Die Zahlen wachsen mit der Stufe; neutrale Namen (14), nichts Unwahres oder Unrealistisches (Preise, Mengen), keine Zahl 1 im Satz (sonst „1 Hefte“).
- **Genau eine richtige Antwort, geprüft von einem Löser aus dem sichtbaren Text:** Der Erzeuger (`X.gen`) verwirft jede Aufgabe, die `X.verify` nicht besteht (Lint, Löser, Wiederaufbau). Der Löser rechnet mit **BigInt** und liest nur den Aufgabentext: Zahl eintragen (Zahlen des Textes + Plan, jede Zahl genau einmal, ungenutzte Zahlen = Ablenker), Rechnung wählen (eigener Ausdrucksleser mit Brüchen, genau eine Rechnung ergibt das Ergebnis, nur Zahlen aus dem Text), Schätzen (genau eine Zahl innerhalb 12 %, die zweitbeste mindestens 1,7-mal daneben), Rechenwege (Beide / Nur A / Nur B / Kein Weg), Fragen/Überflüssiges/Fehlendes (Angaben-Graph der Szene: genau eine beantwortbare Frage, genau eine unnötige oder fehlende Angabe), Diagramme, Preislisten und Tabellen (aus den Daten und der Frage). Unsinnstexte lehnt der Löser ab statt zu raten.
- **Zeichnungen:** Säulen, Balken, Strichlisten, Bilddiagramme, Preislisten und Tabellen sind SVG/HTML-Zeichenketten (`X.chartSvg`, `X.tableHtml`, `X.figHtml`); Säulen und Balken enden **auf einer Gitterlinie**, die Skala hat Zahlen nur an den „großen“ Linien (feine Linien dazwischen bei Stufe ≥ 5 oder zufällig bei Stufe 3 und 4), Tage heißen Mo, Di, Mi, Strichlisten bündeln je fünf, Bilddiagramme haben eine Legende („1 Bildchen = n …“). Der Test liest jede Zeichnung **geometrisch zurück** (Gitterlinien, Balkenenden gegen die Skala, Striche je Zeile, Bildchen × Legende, Zellen) und vergleicht mit den Daten.
- **Schwierigkeitsmaß** (`X.metric`, nur Tests; Art + Rechenschritte + Größe der Zahlen + Rest/Aufrunden + überflüssige Angaben, bei Fragen/Angaben Anzahl der Angaben, Antworten und nahen Fragen): Spearman ρ je Fertigkeit über die 8 Stufen ≥ 0,75 (gemessen 0,93 bis 1,00), größter Rückgang zwischen Nachbarstufen ≤ 1 (gemessen ≤ 0,25), Spanne ≥ 1,2 (gemessen 1,3 bis 3,1).
- **Lesezeit:** höchstens 30 s je Aufgabe, geschätzt mit 2,5 Wörtern je Sekunde (Antwortwörter halb gewichtet), im Lint geprüft (längste erzeugte Aufgabe etwa 30 s, die meisten deutlich darunter). **Nicht gemessen mit Kindern.**
- **Spielablauf wie im Zeppelin:** Fehler 1 → Tipp „So geht’s“ (aus den Daten der Szene, ohne Ziffern, verrät die Lösung nicht; 0,5 s Sperre gegen Doppeltipp), Fehler 2 → „Die Lösung:“ mit Rechenweg (nummerierte Schritte) und „Weiter“. Das Stufenmodell, die Wiederholung von gestern (`K.due`) und das Zeitlimit (Tor am Rundenende) sind die des Dojos. Die vorgemerkte Fehlaufgabe wird aus den gespeicherten Daten wieder aufgebaut (`X.build`, `p` enthält den ganzen Inhalt, JSON-fähig).
- **Einbindung:** Insel `mathe4` (2D automatisch; 3D: ein kleiner Zeitungskiosk mit Satteldach, Theke, Zeitungsstapel und Schild als Wahrzeichen, ein Mesh `reporter-kiosk`, keine Bewegung; `reporter.js` umhüllt den Insel-Erbauer wie `markt.js`), Abzeichen **„Reporter“** (📰, alle sechs Fertigkeiten mit je mindestens 5 Aufgaben, `tests/suites/sammeln.js`), Elterntext in `areas.js` und im Spiel, `index.html` (Stylesheet + drei Skripte mit `charset="utf-8"`, 3D-Skript nach `mathe4.js`); `sw.js` liest `index.html`, neue Dateien werden dadurch mitgespeichert (CACHE-Name unverändert).
- **Tests:** Jobs `text-logik`, `text-spielen`, `text-layout`, dazu `mathe4-welt` (Suite `klasse4`, `tests/suites/text.js`); die Eigenschaftsprüfung steckt in `tests/lib/text-props.js` und läuft auch allein: `node tests/lint-text.js [Aufgaben je Stufe]` (Tabelle je Fertigkeit und Stufe, Ausgabe 0 bei „In Ordnung“).
  Inhalt: je Fertigkeit **8 × 140 = 1 120 Aufgaben** (Lint, genau eine richtige Antwort, Löser = Lösung, **zweiter unabhängiger Weg** aus Szenenbaum + Zahlen der Sätze mit eigenem BigInt-Auswerter, Wiederaufbau, richtige Antwort angenommen, falsche (±1, ×10, vertauscht, andere Auswahl) abgelehnt, Tipp ohne Ziffern), Szenen und Daten (genau eine Zahl je Satz, Zahl im Satz = Zahl der Daten, alle Rechenwege eines Ziels gleich, Fragen eindeutig), Zeichnungen zurückgelesen (480 je Lauf), von Hand gerechnete Aufgaben (rund 40, auch mit Rest, Aufrunden, Tausenderpunkt), abgelehnte Unsinnstexte und schlechte Aufgaben (rund 45), Rechtschreibung der Texte, Schwierigkeit, Lücken; Spielen durch Antippen für 16 Aufgabenarten (richtig, Tipp, Lösung + „Weiter“, Fehler gemerkt), Eingaben (führende Null, Doppeltippen, Rechenwege), Wiederholung von gestern, Runde bis zum Ende, Zeitlimit, 3D-Insel; Layout in sieben Größen (375×667, 390×844, 844×390, 844×340, 667×320, 768×1024, 1024×768) mit 16 Aufgabenarten, davon sieben auch nach Tipp und nach Lösung: nichts abgeschnitten, Ziele ≥ 44 px, kein seitliches Scrollen, nichts unter Flo, keine endlosen Animationen.
- **Nach der Prüfung geändert (Korrekturrunde):** Bus: Fahrzeit durch 6 teilbar und Tempo 40, 50 oder 60 km/h, damit die Strecke ganzzahlig und glaubwürdig ist; **Eier je Woche** (nicht je Monat; zweite Quelle: Statistik zum Eierverbrauch von rund 300 Eiern je Kopf und Jahr); Sparen mit Taschengeld-Beträgen (3 bis 50 €), Kauf und Rad mit glaubwürdigen Mengen, Preisen und Scheinen; Fragen („Von jedem Apfelbaum“, „Freunde im Sammelclub“) umformuliert; `decOk` verlangt bei Rechenwegen mit mehreren Daten alle; Diagrammschrift mindestens 10 px (Layoutprüfung `[Diagrammschrift]`); neues Doppeltipp-Verhalten wie oben (Test „Doppeltippen“ mit echten Mausklicks). Alle fünf Spiele: nach dem Antippen einer Fertigkeit beginnt die Frage oben (`stage.scrollTop = 0`, Test „Auswahl gescrollt“ in jeder Layoutgröße); eine neue Aufgabe ignoriert Antippen für 0,7 s (`K.settle`, Klasse `k4-settling`, Test „Beruhigungszeit“), damit ein Doppeltipp auf die alte Stelle nicht sofort die neue Aufgabe beantwortet.
- **Bekannte Grenzen / nicht geprüft:**
  - Nur in Chromium (Playwright, 3D mit Software-Rendering) geprüft; **kein echtes Safari/WebKit, kein iPad/iPhone**, keine Bildschirmleser. Die Gerätestimme wurde nicht gehört: Fragetext und Angaben werden vorgelesen, **Diagramme werden nicht vorgelesen** (nur ihre Überschrift).
  - Bei 390×844 verdeckt Flo am Anfang des Scrollwegs die ersten Buchstaben der letzten Antwort; die Antwort bleibt antippbar und liegt am Ende des Scrollens frei (ein automatisches Scrollen würde die Angabenkarte verdecken).
  - Die Lesezeit ist eine Wortzahl-Schätzung, nicht gemessen. Im kleinsten Querformat (667×320) und bei Höhen ≤ 360 px fehlt der Zeitungskopf; Text, Diagramm und Antworten müssen dort gescrollt werden (alles ist erreichbar).
  - Der Löser für Zahlenaufgaben, Rechnungen, Schätzen und Rechenwege rechnet mit dem **Plan des Erzeugers** (Zahl Nr. i im Text); dass der Plan zur Sachsituation passt, sichern der zweite Weg (Szenenbaum + Zahlen der Sätze), die von Hand gerechneten Beispiele und das Durchlesen aller Szenen, **nicht** ein Sprachverstehen des Textes. Kein Programm kann die Sinnhaftigkeit jedes Satzes beweisen: Eine Lehrkraft sollte die Szenen einmal lesen (`text-szenen.js`, reine Daten).
  - Das Schwierigkeitsmaß ist ein Stellvertreter; ob jede Stufe für ein Kind wirklich „etwas schwerer“ ist, zeigt erst das Spielen. Stufen 1/2, 3/4 usw. liegen im Maß teils nahe beieinander (Stufenpaare).
  - Einzelne Sachsituationen sind bewusst einfach gehalten (z. B. Kinokarten, Sparen); „Bezahlt mit“ kann bei kleinen Einkäufen ein großer Schein sein (z. B. 100 € für 24 €), das ist aber unmissverständlich.
  - Keine Recherche nötig: alle Inhalte sind Alltagswissen (Preise, Mengen) ohne Faktenblatt.

### 🧪 Knobel-Labor in Klasse 4 (Mathe-Arena; `js/games/klasse4/knobel-svg.js`, `knobel-tasks.js`, `knobel-labor.js`, `css/k4-knobel.css`, `js/world3d/islands/knobel.js`)

Ein ruhiges Labor: jedes gelöste Rätsel füllt eines von 8 Reagenzgläsern in der Labor-Leiste, eine Antwort auf Anhieb gibt dem Glas ein Sternchen; eine Runde sind 8 Rätsel.
Das Spiel übt **Denksport und Problemlösen** nach dem LehrplanPLUS Mathematik Jgst. 3/4: Möglichkeiten systematisch zählen (Kombinatorik, Baumdiagramm), Zufall und Chance („Daten, Häufigkeit und Wahrscheinlichkeit“), Muster und Folgen („Gesetzmäßigkeiten“) und Problemlösen als prozessbezogene Kompetenz.
Logikrätsel, Waagenrätsel, Zahlenmauern, magische Quadrate und Ziffernrechnungen stehen **nicht wörtlich im Lehrplan** (Denksport-Ergänzung, in Schulbüchern und Wettbewerben üblich); die Zuordnung ist hier dokumentiert (alle Inhalte sind Alltagsszenen und Rechenregeln, es gibt keine Sachbehauptungen, die man nachschlagen müsste).
Spiel: `knobel-labor` (Mathe-Arena, `grade: 4`, nur Lernstufe `klasse4`, Art Lernspiel, adaptiv `k4`, 8 Stufen, 8 Aufgaben je Runde, keine Vorführung). Zu Beginn wählt das Kind eine Fertigkeit oder „Gemischt“.
Bedienung nur durch **Antippen**: Zahlenblock (`K.keypad`, keine Kommataste, bis zu fünf Felder nacheinander), Auswahl (auch mit Bildern A bis D) und bei Logikrätseln eine **Zuordnungstabelle** (Antippen schaltet leer, ✕ „nicht“, ● „ja“, leer; „Prüfen“ erst bei vollständiger Belegung, in jeder Zeile und Spalte genau ein ●).

- **Sechs Fertigkeiten, je 8 Stufen** (`knkombi`, `knzufall`, `knmuster`, `knlogik`, `knwaage`, `knzahl`; Verzeichnis über `K.registerSkills`, kein neuer `LT.store`-Schlüssel, Zustand in `profile.k4`): 🌳 Möglichkeiten zählen (Produktregel, Ziffernkarten, Zahlenschloss, Reihenfolgen, Handschläge/Turniere, Baum ergänzen), 🎲 Zufall und Chance (sicher/möglich/unmöglich und reines Ablesen nur auf Stufe 1 und 2; ab Stufe 3 zwei Urnen oder zwei Glücksräder vergleichen, Würfel mit zwei Bedingungen, Strichliste und Säulen auswerten, „mindestens ziehen“, Augensummen zweier Würfel), 🔁 Muster und Folgen (Zahlenfolgen mit Regel oder Lücke, Formenreihen, Figuren aus Kästchen), 🧩 Logikrätsel (3 bis 4 Kinder, 1 bis 2 Eigenschaften, Hinweise mit „nicht“, „Entweder … oder“, „Weder … noch“, Verknüpfungen), ⚖️ Waagenrätsel (2 bis 4 Formen, 1 bis 3 Waagen, Gewicht gesucht, Anzahl auf der Fragewaage, Vergleich), 🔐 Zahlenrätsel (gedachte Zahl, Gedankenspiel, Summe/Produkt, Ziffernkarten, Ziffern in Rechnungen, Zahlenmauer, magisches Quadrat). Die acht Stufentexte stehen in `SKILLS[].levels` und im Elterntext.
- **Inhalte aus Regeln, nicht aus Massenerzeugung:** je Art ein Bauplan (`GEN[art](stufe)` → Spezifikation `p`, `REN[art]` → Text/Zeichnung), feste Satzbausteine mit geprüfter Grammatik (Einzahl/Mehrzahl, Artikel und Endungen der Formen „der blaue Kreis, das blaue Quadrat, die blaue Raute“); der Erzeuger (`N.gen`) verwirft jede Aufgabe, die `N.verify` nicht besteht.
- **Genau eine richtige Antwort, zwei voneinander unabhängige Löser:** (1) `N.solve` in `knobel-tasks.js` liest nur den sichtbaren Text und die Zeichnung zurück und **zählt/probiert alles durch** (wirft, wenn nicht genau eine Lösung bleibt); (2) der Test (`tests/lib/knobel-props.js`) löst jede Aufgabe **nochmals auf anderem Weg**: SVG per `DOMParser` zurückgelesen, Waagen, Mauern und magische Quadrate als lineares Gleichungssystem mit **exakten Brüchen** (Gauß), Logikrätsel mit eigener Satzdeutung und Rückverfolgung, Zahlenfolgen mit eigener Regelmenge, Zählaufgaben mit anderen Schleifen. Zahlenmauern müssen außerdem **allein durch Rechnen von Feld zu Feld** lösbar sein (kein Probieren mit „Zahlen sind positiv“).
- **Zeichnungen** (`knobel-svg.js`: Urnen, Glücksräder, Strichlisten, Säulen mit Gitter, Baumdiagramme, Kästchenfiguren, Formenreihen, Waagen, Mauern, Quadrate) werden im Test **geometrisch zurückgelesen** (Säulenenden auf Gitterlinien, Striche je Zeile, Kästchen je Figur, Gewichte auf den Waagschalen) und müssen vollständig im Zeichenbereich liegen (auch Beschriftungen).
- **Schwierigkeitsmaß** (`N.metric`, nur Tests): Grundgewicht je Art + Größenterme (Fälle, Zahlen, Hinweise); Spearman ρ je Fertigkeit über die 8 Stufen gemessen 0,93 bis 1,00 (Soll ≥ 0,75), größter Rückgang zwischen Nachbarstufen ≤ 0,45 (Soll ≤ 1), Spanne 2,4 bis 7,8 (Soll ≥ 1,2). **Das Maß ist ein Stellvertreter, an Kindern nicht gemessen** und zum Teil an den eigenen Stufentabellen ausgerichtet.
- **Spielablauf wie im Rechen-Reporter:** Fehler 1 → Tipp „So geht’s“ (verrät die Lösung nicht; im Logikrätsel wird zusätzlich der Hinweis markiert, mit dem man beginnt; 0,5 s Sperre gegen Doppeltipp), Fehler 2 → „Die Lösung:“ (mit Rechenweg bzw. markierter Lösung in Auswahl oder Tabelle) und „Weiter“. Stufenmodell, Wiederholung von gestern (`K.due`, Fehlaufgabe wird aus `p` neu aufgebaut) und Zeitlimit (Tor am Rundenende) sind die des Dojos.
- **Einbindung:** Insel `mathe4` (2D automatisch; 3D: ein kleiner Labortisch mit Kolben, Reagenzglasständer und Würfel, ein Mesh `knobel-labor`, keine Bewegung), Abzeichen **„Knobel-Profi“** (🧪, alle sechs Fertigkeiten mit je mindestens 5 Aufgaben, `tests/suites/sammeln.js`), Elterntext in `areas.js` und im Spiel, `index.html` (Stylesheet + drei Skripte mit `charset="utf-8"`, 3D-Skript nach `mathe4.js`); `sw.js` liest `index.html`, der Cache-Name blieb unverändert.
- **Tests:** Jobs `knobel-logik`, `knobel-spielen`, `knobel-layout`, dazu `mathe4-welt` (Suite `klasse4`, `tests/suites/knobel.js`); die Eigenschaftsprüfung läuft auch allein: `node tests/lint-knobel.js [Aufgaben je Stufe]` (Standard 300; mit 140 sind es **8 × 140 = 1 120 Aufgaben je Fertigkeit**; Rückgabewert 1 bei Fehlern). Geprüft werden: Lint, genau eine Lösung (zweiter Löser), Wiederaufbau, richtige Antwort angenommen und falsche (andere Auswahl, ±Ziffer, vertauschte Zuordnung) abgelehnt, Tipp ohne Lösung, Lesezeit (höchstens 30 s, bei Logikrätseln 48 s, mit 2,5 Wörtern je Sekunde geschätzt), Zeichnungen, von Hand gerechnete Aufgaben, **abgelehnte Unsinnsaufgaben** (mehrdeutige Folge, Gleichstand in der Strichliste, fehlende Waage, zu wenige Zahlen in der Mauer, Ziffernrechnung mit vielen Lösungen), Rechtschreibung (durchgesehene Wortliste `tests/lib/knobel-words.js`, keine Umschreibungen mit ue/oe, gerade Anführungszeichen). Die Spiel-Tests tippen jede Art durch (richtig, Tipp, Lösung, „Weiter“, Fehler für morgen vorgemerkt, Wiederholung von gestern, volle Runde, Zeitlimit); die Layout-Tests laufen in sieben Größen (375×667, 390×844, 844×390, 844×340, 667×320, 768×1024, 1024×768) mit Aufgaben aller Arten, nach Tipp und nach Lösung.
- **Nach der Prüfung geändert (Korrekturrunde):** Zahlenfolgen: eine zweite Deutung „jede zweite Zahl mal m“ (m = 2 bis 10) gehört jetzt zur Regelmenge der Prüfung (Folge 2, 3, 6, ?, 18, 27 wird abgelehnt); **Zahlenmauer**: Erzeugung ohne Aufzählung je Kandidat (nur Vorwärts-Ableitung, Aufzählung nur als gedeckelte Gegenprobe; längste Erzeugung Stufe 8 etwa 0,07 s, vorher bis 8 s; Test „Rechenzeit“ mit Grenze 1 s); Würfelsummen: vier beliebige Summen zur Wahl, 7 (2, 12) liegt nur manchmal darunter, das Beispielpaar im Hinweis nennt nie eine Summe der Frage oder der Auswahl; Zahlenfolgen-Tipps je nach Regelart (Abstand, Wechsel, zwei Zahlen davor); Formenreihen nie mit derselben Form in Rot und Grün (Farbschwäche); „zu einer der Hosen“ statt „zu 1 der Hosen“; „Du ziehst“ und „der Zeiger bleibt“ stehen nicht mehr doppelt in Einleitung und Frage. Alle fünf Spiele: nach dem Antippen einer Fertigkeit beginnt die Frage oben (`stage.scrollTop = 0`, Test „Auswahl gescrollt“ in jeder Layoutgröße); eine neue Aufgabe ignoriert Antippen für 0,7 s (`K.settle`, Klasse `k4-settling`, Test „Beruhigungszeit“), damit ein Doppeltipp auf die alte Stelle nicht sofort die neue Aufgabe beantwortet.
- **Bekannte Grenzen / nicht geprüft:**
  - Nur in Chromium (Playwright, 3D mit Software-Rendering) geprüft; **kein echtes Safari/WebKit, kein iPad/iPhone**, keine Bildschirmleser. Die Gerätestimme wurde nicht gehört: Aufgabentext und Hinweise werden vorgelesen (Formen als Wörter), **Zeichnungen werden nicht vorgelesen** (nur ihre Beschriftung).
  - **Zahlenfolgen** sind nur innerhalb der dokumentierten Regelmenge eindeutig (immer dazu/weg, mal, durch, abwechselnd, wachsende Schritte, Summe der zwei davor); mathematisch ist jede Fortsetzung denkbar. Der Text sagt deshalb „nach derselben Regel“; der Test nutzt eine **eigene**, unabhängig geschriebene Regelmenge.
  - Das Schwierigkeitsmaß und die Lesezeit sind Schätzungen, nicht an Kindern gemessen. Bei der Höhe 320 px fehlt die Labor-Leiste teilweise bzw. Text und Antworten müssen gescrollt werden (alles ist erreichbar, im Test geprüft); Formenreihen mit mehr als 8 Formen laufen in zwei Zeilen.
  - Wörter wie „natürliche Zahlen“ oder „Quersumme“ (und die Wortliste `tests/lib/knobel-words.js`) wurden von Hand durchgesehen, aber **nicht** gegen ein bayerisches Schulbuch geprüft; Zahlenfolgen mit Regel „jede zweite Zahl“ sind nur als Gegenhypothese der Prüfung, nicht als Aufgabenart vorhanden.
  - Die Stufentexte (`levels`) beschreiben die Stufen in Worten; sie sind von Hand gepflegt und werden nicht automatisch gegen die Erzeuger geprüft. Lehrkräfte sollten die Texte einmal gegenlesen.

### 📐 Geometrie in Klasse 4 (Mathe-Arena; `js/games/klasse4/geo-kern.js`, `geo-svg.js`, `geo-tasks.js`, `geometrie.js`, `css/k4-geometrie.css`, `js/world3d/islands/geometrie.js`)

Station `geometrie` auf dem Stationsrahmen (`js/games/gym/_rahmen.js`, `grade: 4`) mit sieben Fertigkeiten zu je acht Stufen: Würfelnetze und Kippen `geonetz`, Würfelbauten `geobau`,
Spiegeln und Symmetrieachsen `geosym`, Vergrößern und Verkleinern `geomass`, rechter Winkel, senkrecht, parallel `geolage`, Fläche und Umfang `geoflaeche`, Körper `geokoerper`. Mit zehn Jahren
beginnt das Kind auf Stufe 3 (Klasse-4-Stationen haben keinen festen Start). Rechnung, Zeichnungen und Aufgaben sind reine Logik ohne Oberfläche und laufen auch in Node.
Eigene Aufgabentypen: `geo-zellen` (Kästchen füllen, Baupläne) und `geo-punkte` (Gitterpunkte verbinden); ihre Prüflogik steht in `geo-tasks.js`, die Bedienung in `geometrie.js`.
Unfertige Zeichnungen geben nur einen Hinweis und zählen nicht als Fehler. Parallel und senkrecht sind in Bayern Stoff der Klasse 5 und hier Vorbereitung.

- **Tests:** `geo-logik` (Node: `node tests/lint-geo.js [--n=300] [--zeigen=3 --nur=geobau]`, unabhängiger Prüfer `tests/lib/geo-regeln.js`), `geo-spielen`, `geo-layout` (Suite `klasse4`); der 3D-Platz steht im Job `knobel-welt`.

### 🕵️ Fehlerfahnder in Klasse 4 (Sprach-Werkstatt; `js/games/klasse4/fehler-daten.js`, `fehler-texte.js`, `fehler-tasks.js`, `fehlerfahnder.js`, `css/k4-fehler.css`, `js/world3d/islands/deutsch4.js`)

Ein ruhiger Detektiv-Fall je Aufgabe („Fall n von 8“): Das Kind liest einen kurzen, von Hand geschriebenen Text (2 bis 4 Sätze) mit **ein bis drei versteckten Rechtschreibfehlern** und tippt mit der **Fehler-Lupe** auf verdächtige Wörter.
Dann wählt es durch Antippen die richtige Schreibung (2 bis 4 Möglichkeiten) und sieht die **Regel oder Merkhilfe** (Ableiten, Verlängern, Ersatzprobe, Wortbausteine). Tippt es ein richtig geschriebenes Wort an, gibt es nur den freundlichen Hinweis
„Dieses Wort ist richtig geschrieben“ (kein Ton, kein Fehlerpunkt); alle Fehler gefunden = Fall gelöst. Dazu kommen kurze Übungsformen je Fertigkeit.
Spiel: `fehlerfahnder` (Insel `deutsch4` „Sprach-Werkstatt“, `grade: 4`, nur Lernstufe `klasse4`, Art Lernspiel, adaptiv `k4`, 8 Stufen, 8 Aufgaben je Runde, keine Vorführung). Alle Texte stehen auf dem Bildschirm (keine Aufnahmen), Vorlesen nur auf Tipp (Gerätestimme), **keine Tastatur**.

- **Zehn Fertigkeiten, je 8 Stufen** (Schlüssel in `profile.k4.skills`, Namen/Symbole über `K.registerSkills`): 🔁 Doppelte Mitlaute `dk` (auch ck, tz), 🎶 Lange Selbstlaute `dehn` (ie, Dehnungs-h, Doppelvokale), 🔎 Ableiten `abl` (ä/äu, b/d/g am Wortende), 🐍 s, ss oder ß `ssz` (Silbentrennung eingeschlossen),
  🔠 Groß oder klein? `gross` (Wörter antippen), 🧪 das oder dass? `dass` (mit Ersatzprobe), 🧱 Wortbausteine `bau` (ver-, ent-, -ig, -ung, -heit/-keit), 📌 Merkwörter `merk` (v, pf, x/chs, Wörter mit Besonderheiten), 💬 Wörtliche Rede `rede`, 🕵️ Fehlerfahnder-Texte `text` (gemischte Fehlerarten).
  Aufgabenarten: Schreibweise wählen (`pick`), Lücke mit Buchstabenkarten (`gap`), Silbentrennung wählen (`trenn`; ck ist ausgenommen), Fehler-Lupe (`fahnd`), Großgeschriebenes antippen (`caps`), das/dass (`das`), Satz mit richtiger wörtlicher Rede (`rede`), ab Stufe 5 „Welches Wort ist falsch geschrieben?“.
  Ab Stufe 4 entfallen unglaubwürdige Falschschreibungen und die kurzen Klasse-1-Sätze, ab Stufe 5 gibt es beim Auswählen mindestens drei Möglichkeiten, ab Stufe 6 nennt die Fehler-Lupe die Zahl der Fehler nicht mehr.
- **Daten (die Qualität steckt hier):** 1 230 von Hand gewählte Wörter in 21 Regelgruppen (`LT.k4.fd`; je Wort Regel, Ableitungs-/Verlängerungswort, Schwierigkeit 1–4, zum Teil Silbenform), die **falschen Schreibungen sind aus Regeln abgeleitet und ausgeschrieben** (keine alte Rechtschreibung, nie zwei Fehler in einem Wort; „Schweizer“ ss statt ß zählt als Fehler, weil in Bayern ß gilt). Wörter mit erlaubten Varianten wurden entfernt, soweit sie auffielen; eine vollständige Garantie dafür gibt es nicht.
  Eine Gegenprobe gegen den Duden (Prüf-Lauf außerhalb des Repositorys) fand 52 ausgeschriebene Falschschreibungen, die selbst gültige deutsche Wörter sind (z. B. Sone, Pupe, Wane, Kamp, Pad, Hunt, Folk, Forte): sie wurden entfernt, zehn Wörter dadurch ganz (Sonne, Fee, Stärke, Fass, Nuss, Strauß, Rose, Pflicht, Pfad, Fuchs), außerdem Spaß. Merkhilfen („Beleg“, z. B. „Kompass“ trennt Kom-pass, „Verständnis ~ Verstand“) wurden korrigiert, die Regelkarte zu ß nennt jetzt „scharf“ und die Verlängerungsprobe. Die Prüfung steht als Test (`tests/lib/fehler-props.js`: Sperrliste dieser Wörter, Belege).
  Dazu 14–16 Sätze je Fertigkeit (`dk`, `dehn`, `abl`, `ssz`, `bau`, `merk`), 31 Fehlerfahnder-Texte, 56 Sätze zu Groß/klein, 48 das/dass-Sätze (mit Ersatzprobe und eindeutiger Lösung), 30 Sätze zur wörtlichen Rede (`fehler-texte.js`).
  In Gruppen mit wenigen Wörtern (Doppelvokale 37, äu 34, z 33, v 38, pf 51, x 31, ent- 24) gibt es weniger als 60 Wörter, weil es im Grundwortschatz nicht mehr sicher belegte Wörter gibt; Merkwörter (v, pf, x) zusammen 120, ä und äu zusammen 107.
- **Prüfstrategie der Daten:** unabhängige Regelprüfer je Gruppe (`F.regel`, `F.trennRegel`, `F.redeRegel`; sie kennen die Wortlisten nicht), eine Sperrliste gültiger Wörter/Minimalpaare (Wahl/Wal, Stiel/Stil, Rad/Rat, Seite/Saite, Moor/Mohr, malen/mahlen …), Rundreise-Tests für Aufgaben
  (`F.gen` → `F.build` mit gleicher Aufgabe, unabhängiger Löser je Fertigkeit (`solve`) = Lösung), Prüfung aller Texte auf **ungewollte weitere Fehler** (jedes unmarkierte Wort muss ein gültiges Wort sein; jedes Textwort ist entweder aus einer Liste oder von Hand als richtig geprüft), genaue Fehlerstellen, höchstens 5 Marken je Text.
  Außerhalb des Repositorys wurden alle Wortlisten und Texte zusätzlich mit zwei Rechtschreibwörterbüchern (Hunspell de_DE und ein zweites Wörterbuch) abgeglichen (richtige Formen bekannt, falsche Formen unbekannt, nur Eigennamen fehlen) und zweifelhafte Wörter im Netz nachgeschlagen („Duden <Wort>“); was nicht sicher war, wurde entfernt (z. B. Varianten wie neblig/nebelig, Anredepronomen Sie/Ihr, ck-Trennung, Schweizer ss, Wörter mit Doppelschreibung).
  Schweizer Schreibung (ss statt ß) gilt im Spiel als Fehler; das steht im Elterntext.
- **Schwierigkeit:** `F.metric` (nur Tests: Wortschwierigkeit, Zahl der Fehler, Zahl der Möglichkeiten, Satzlänge); die Wortwahl wählt selten benutzte Wörter zuerst (in Stufe 8 von „Doppelte Mitlaute“ 192 verschiedene Wörter bei höchstens 10 % Anteil des häufigsten; vorher 70 und 30 %); gemessen über 960 Aufgaben je Fertigkeit: Spearman ρ 0,93–1,0, kein Rückgang zwischen Nachbarstufen über 1, Spanne ≥ 3.
- **Spielablauf:** Fehler 1 → knapper Tipp „So geht’s“ (verrät die Lösung nicht), Fehler 2 → Lösung mit Regel und „Weiter“ (bei zwei Möglichkeiten bleibt nach dem ersten Fehler nur die richtige). Richtige Antworten zeigen die Regel; „Weiter“ geht nach der Lesezeit auch von selbst weiter.
  Leise Regel für „auf Anhieb“ (zählt fürs Können): keine falsche Auswahl, keine Hilfe, höchstens zwei Fehlalarme. „💡 Hilfe“ in der Fehler-Lupe in zwei Stufen (markiert Wörter in der Nähe, dann das Wort). Fehlaufgaben kommen „morgen“ wieder (`K.due`).
- **Einbindung:** Insel `deutsch4` (2D-Karte automatisch über die Anmeldung; 3D: Buch mit rot unterstrichener Zeile, Lupe auf Holzfuß, Detektiv-Häuschen, Buchstabenwürfel, Stift; keine Dauer-Bewegung außer dem Gras); Abzeichen **Rechtschreib-Detektiv** (alle 10 Fertigkeiten je ≥ 5 Aufgaben; damit 30 Abzeichen);
  Tagesmissionen, Sammelkarten und Elternbereich kennen die Fertigkeiten (`K.skillInfo`, `K.learnSkillIds`); „Lernrunde starten“ wählt unter den Klasse-4-Lernspielen automatisch (fällige Wiederholungen zuerst).
- **Tests:** Jobs `fehler-logik`, `fehler-spielen`, `fehler-layout` (Suite `klasse4`, `tests/suites/fehler.js`); Datenprüfung und Eigenschaftstests in `tests/lib/fehler-props.js`, auch allein: `node tests/lint-fehler.js [n je Stufe]`.
  Inhalt: Wortlisten, Sätze, Texte, Regelprüfer; je Fertigkeit und Stufe Aufgaben mit Lint, eindeutiger Lösung, unabhängigem Löser, Wiederaufbau, abgelehnten falschen Antworten, ≥ 15 verschiedenen Aufgaben je Stufe; Durchspielen **aller sieben Aufgabenarten** durch Antippen (richtig, falsch + Tipp, Lösung + Weiter, Fehler wird gemerkt),
  Fehler-Lupe (Fehlalarm ohne Ton, Hilfe, Regelkarten, Zählregel „auf Anhieb“), Ersatzprobe, Wiederholung von gestern, Runde „Gemischt“, Zeitlimit, **Layout in sieben Größen** (375×667, 390×844, 844×390, 844×340, 667×320, 768×1024, 1024×768; elf Aufgabenformen, auch mit Fehlalarm, geöffnetem Auswahlfeld, nach Tipp und nach Lösung:
  alles im Bild oder erreichbar, Ziele ≥ 44 px, nichts unter Flo, kein seitliches Scrollen, keine endlose Animation), Quelltext (kein Hover, keine Modellnamen, keine „ue“-Schreibweisen, Einbindung in `index.html`); dazu die allgemeine Spielprüfung (`--game=fehlerfahnder`, alle 8 Stufen).
- **Bekannte Grenzen / nicht geprüft:**
  - Nur in Chromium (Playwright) geprüft; **kein echtes Safari/WebKit, kein iPad/iPhone**, die Gerätestimme wurde nicht gehört. Die Rechtschreibung der Daten ist maschinell (zwei Wörterbücher) und stichprobenartig im Netz geprüft; eine Durchsicht durch eine Lehrkraft steht aus.
  - Nicht enthalten: Anredepronomen (Sie/Ihr), Trennung nach ck, Wörter mit erlaubten Varianten, Substantivierung außer von Verben („Das Schwimmen“, „Beim Lesen“), -heit/-keit nur dort, wo die Regel ohne Ausnahme gilt.
  - Die Kopfzeile setzt in Klasse 4 auf schmalen Handys (≤ 400 px) den Spieltitel auf 14 px, damit „Fehlerfahnder“ in einer Zeile bleibt; auf 320 px Breite (kleiner als jedes getestete Gerät) ist der Titel zu breit für die Kopfzeile.
  - Bei den Texten der höchsten Stufe gibt es nur 13 verschiedene Textvorlagen; die Wiederholung wird durch gewichtete Auswahl (selten benutzte Wörter und Texte zuerst) gemildert, nicht beseitigt.

### ⏳ Zeitreise der Verben in Klasse 4 (Sprach-Werkstatt; `js/games/klasse4/verben-daten.js`, `zeit-tasks.js`, `zeitreise.js`, `css/k4-zeit.css`, `js/world3d/islands/zeitmaschine.js`)

Eine ruhige Zeitreise mit drei Stationen **Früher – Jetzt – Später** („Reise n von 8“): Das Kind erkennt, in welcher Zeit ein Satz steht, setzt Verbformen ein, baut Sätze aus Bausteinen (Satzklammer) und formt Sätze um (Gegenwart → Mitvergangenheit, Perfekt, Zukunft und zurück).
Begriffe doppelt: Verb/Tuwort, Präsens/Gegenwart, Präteritum/Mitvergangenheit, Perfekt/vollendete Gegenwart, Futur I/Zukunft. Welche Wörter der Bayerische Lehrplan wörtlich verwendet, ließ sich im Netz nicht belegen (keine bayerische Quelle gefunden); beide Begriffe stehen deshalb nebeneinander. Nicht enthalten: Plusquamperfekt, Konjunktiv, Passiv.
Spiel: `zeitreise` (Insel `deutsch4`, `grade: 4`, nur Lernstufe `klasse4`, Art Lernspiel, adaptiv `k4`, 8 Stufen, 8 Aufgaben je Runde, keine Vorführung). Alle Texte stehen auf dem Bildschirm, Vorlesen nur auf Tipp, **keine Tastatur**; Antworten durch Antippen (Auswahlfelder, Zeit-Schilder, Bausteine in Lücken mit „Prüfen“).

- **Sechs Fertigkeiten, je 8 Stufen** (`profile.k4.skills`): 🕰️ Zeit erkennen `zeit` (Schild antippen: Mitvergangenheit, Perfekt, Gegenwart, Zukunft), 🔧 Zeiten bilden `bild` (Personalform, Vokalwechsel-Falle „du isst/liest/fährst“, Präteritum, Partizip II, Zukunftsform),
  🌳 Stammformen `stamm` (Grundform – Mitvergangenheit – Partizip II, Reihe, Grundform finden), 🧰 Hilfsverben `hilf` (haben oder sein im Perfekt, Formen von haben/sein/werden, Zukunft mit „werden“),
  ✂️ Trennbare Verben `trenn` (welches Verb ist trennbar, Satzklammer bauen „er steigt … ein“, Partizip II mit/ohne ge-), 🚀 Sätze umformen `reise` (Antwort wählen oder aus Bausteinen bauen, Bausteine zu viel ab Stufe 3).
  Je Stufe eigene Beschreibung im Elterntext (acht Stufen). Fortschritt über `K.report`; Fehler kommen „morgen“ wieder (`K.due`, Hinweis „Wiederholung von gestern“).
- **Daten (die Qualität steckt hier):** 153 von Hand gewählte Verben (`LT.k4.vd`; 65 schwach, 77 stark, 11 gemischt/unregelmäßig; 34 trennbar) mit allen zwölf Formen (Präsens und Präteritum, sechs Personen), Partizip II, Hilfsverb und 384 Satzrahmen (im Schnitt 2,5, mindestens 2 je Verb).
  Zeitwörter im Satz richten sich nach der Zeit (gestern/jetzt/morgen …); „Morgen gehe ich nach Hause“ wird nie als Gegenwart gefragt. „Vorhin“ steht nie bei Dauer-Handlungen („Vorhin schlief ich zwei Stunden“); in der Gegenwart mit Dauer-Angabe steht „Heute“. Beim Umformen zwischen zwei Vergangenheitsformen bleibt das Zeitwort gleich. Die Frage nennt die Zeit einmal, ohne verschachtelte Klammern („Zeit: Gegenwart (Präsens).“); die Reise-Beschriftung zeigt die Zeit mit Fachwort. Bewusst ausgelassen, damit es **genau eine richtige Antwort** gibt: regionale Hilfsverben (sitzen, stehen, liegen im Perfekt), Verben mit zwei Hilfsverben ohne eindeutige Richtungsangabe,
  du-Formen mit zwei gültigen Schreibweisen, Sonderfälle wie „bekommen“ (nur haben). Falsche Antworten sind aus Regeln abgeleitet (falsche Person, falsche Zeit, regelmäßige statt starker Form, ge- zu viel/zu wenig, falsche Vorsilbenstellung) und nie zufällig richtig.
- **Prüfstrategie der Daten:** `tests/lint-verben.js` mit unabhängigem Regelkonjugator (`tests/lib/verben-regeln.js`) für schwache Verben, einer zweiten, getrennt getippten Liste für starke/unregelmäßige Verben und dem Abgleich mit einem Wiktionary-Datensatz (`tests/lib/verben-online.json`, 66 Verben, abgerufen am 13.12.2026; 66 von 66 stimmen
  in Präteritum, Partizip II, Hilfsverb); dazu Regeln für trennbare Verben, Satzrahmen und Doppelungen. Jede erzeugte Aufgabe prüft `tests/lib/zeit-pruefung.js` (eigener Satzanalysator: Person, Zeit, Zeitwort, Hilfsverb, Satzklammer): **jede** mögliche Antwort (jede Option, jedes geordnete Paar bei Lücken) wird eingesetzt, genau eine darf gültig sein und gleich der gespeicherten Lösung.
  Dazu der eingebaute Löser (`Z.solve`, je Fertigkeit `sk.solve`), Wiederaufbau aus den Aufgabenparametern (gleiche Aufgabe) und ein Mutationstest (vertauschte Lösungen werden alle erkannt, 2 880 von 2 880).
- **Schwierigkeit:** `Z.metric` (nur Tests); je Fertigkeit Spearman ρ ≥ 0,93, kein Rückgang zwischen Nachbarstufen über 1, Spanne ≥ 2,5 (eigene Skala; gemessen 2,7 bis 4,0).
- **Spielablauf:** Fehler 1 → Tipp „So geht’s“ (verrät die Lösung nicht), Fehler 2 → „Die Lösung“ mit Regel und „Weiter“; richtige Antworten zeigen die Regel kurz. Bausteine: Antippen füllt die erste freie Lücke, Antippen einer Lücke leert sie.
- **Einbindung:** Insel `deutsch4` (2D automatisch; 3D: die **Zeitmaschine**, ein ruhiger Zeitring mit Zifferblatt und ein Stundenglas auf einer Plattform, ein einziges Mesh ohne Bewegung); Abzeichen **Zeitreisender** (alle sechs Fertigkeiten je ≥ 5 Aufgaben; damit 31 Abzeichen);
  Tagesmissionen, Sammelkarten, „Lernrunde starten“ und Elternbereich kennen die Fertigkeiten. Die CSS-Klassen beginnen mit `zt-` (`zr-` gehört dem Zahlen-Zug).
- **Tests:** Jobs `zeit-logik`, `zeit-spielen`, `zeit-layout` (Suite `klasse4`, `tests/suites/zeit.js`); Datenprüfung und Eigenschaftstests in `tests/lib/zeit-props.js`, auch allein: `node tests/lint-verben.js` und `node tests/lint-zeit.js [n je Stufe]`.
  Inhalt: Quelltext, Verb-Lint im Prozess, gleiche Tabelle in Browser und Node, über 1 000 Aufgaben je Fertigkeit im Browser erzeugt und vom unabhängigen Prüfer gelöst, Monotonie, Durchspielen **aller 21 Aufgabenformen** (richtig, falsch + Tipp, Lösung, Fehler wird gemerkt), Bausteine-Mechanik, Wiederholung von gestern, Runde „Gemischt“, Zeitlimit,
  **Layout in sieben Größen** (375×667, 390×844, 844×390, 844×340, 667×320, 768×1024, 1024×768; 15 Szenarien, auch halb gefüllte Lücken, nach Tipp und nach Lösung: alles im Bild oder erreichbar, Ziele ≥ 44 px, kein seitliches Scrollen, keine endlose Animation).
- **Bekannte Grenzen / nicht geprüft:**
  - Nur in Chromium (Playwright) geprüft; **kein echtes Safari/WebKit, kein iPad/iPhone**, die Gerätestimme wurde nicht gehört. Verbformen sind maschinell (Regelkonjugator, zweite Liste, Wiktionary) abgeglichen; eine Durchsicht durch eine Lehrkraft steht aus.
  - Die Wahlfrage „Welches Verb ist trennbar?“ in Stufe 1 nutzt nur elf regelmäßige, leichte Verben (vorher auch starke); Satzrahmen sagen „zu Besuch“ statt „zu uns“. Nicht gefragt: Verben, bei denen der Duden zwei Formen kennt oder die Hilfsverbwahl regional wechselt; Plusquamperfekt, Konjunktiv, Passiv. Die 3D-Zeitmaschine wurde nur im Bild geprüft (Chromium/Software-GL).

### 🧱 Satz-Werkstatt in Klasse 4 (Sprach-Werkstatt; `js/games/klasse4/satz-daten.js`, `satz-tasks.js`, `satzglieder.js`, `css/k4-satz.css`, `js/world3d/islands/satzwerkstatt.js`)

Lernspiel `satzwerkstatt` (Klasse 4, `adaptive:'k4'`, 8 Stufen, 8 Sätze je Runde, ohne Demo, Insel `deutsch4`). Thema nach LehrplanPLUS Bayern D 3/4 („Sprache und Sprachgebrauch untersuchen“: Satzarten, Satzglieder durch Umstellen,
Subjekt, Prädikat, Satzergänzungen/Objekte, Orts- und Zeitangaben). Sieben Fertigkeiten (Schlüssel `sg…`, je 8 Stufen): ❓ `sgart` Satzarten (Satzzeichen, Satzart, welcher Satz; ab Stufe 5 umformen, Zweck des Satzes, höfliche Bitte, Zeichen in einem kurzen Text), 🔀 `sgumstell` Umstellprobe (Anzahl der Satzglieder, Wörter
zusammen an den Satzanfang, richtig umgestellter Satz, Satzglieder durch Verbinden abgrenzen), 🧑 `sgsubj` Subjekt, 🏃 `sgprae` Prädikat (auch zweiteilig), 🎁 `sgobj` Objekte (Dativ-/Akkusativobjekt), 🧭 `sgadv` Orts- und Zeitangaben,
🔎 `sgfrage` Satzglieder erfragen (Wer oder was? Wem? Wen oder was? Wo? Wann? Was tut …?).

- **Bedienung (nur Antippen):** Satzglieder als Bausteine antippen, Wörter antippen + „Prüfen“, Wörter zu Satzgliedern verbinden + „Prüfen“, Antwort wählen. **Vor der Antwort sind alle Bausteine gleich** (keine Rollenfarbe verrät etwas); erst danach zeigt
  die Werkstatt jedes Satzglied farbig **mit Namen** (nie nur Farbe). Fehler 1 → Tipp „So geht’s“ (verrät die Lösung nicht), Fehler 2 → „Die Lösung“ mit der Regel + „Weiter“; richtige Antworten zeigen die Regel. Fachwörter doppelt, wie in Bayern üblich
  (Subjekt/Satzgegenstand, Prädikat/Satzaussage, Dativobjekt/Wem-Ergänzung/3. Fall, Akkusativobjekt/Wen-oder-was-Ergänzung/4. Fall). Fehlaufgaben kommen morgen wieder („Wiederholung von gestern“), `K.settle` gegen Doppeltippen, neue Aufgabe beginnt oben.
- **Inhalt – Entscheidungen:** nur Orts- und Zeitangaben als Adverbiale; kein Genitiv-/Präpositionalobjekt, kein Prädikativ (sein/werden/bleiben), keine Raumergänzungs-Verben, keine Nebensätze, **kein Ausrufesatz** (Aufforderung nur als du-Befehl,
  immer mit „!“; Satzzeichen-Aufgaben bieten genau zwei Zeichen an). Keine n-Deklination („den Jungen“), Fürwörter als Objekt nur mich/dich/ihn und mir/dir/ihm ohne Angaben im Satz. „Satzklammer“ steht **in keinem Kindertext** mehr (Tipps, Regeln, Stufentexte sagen „zweiteiliges Prädikat“; der Begriff ist laut Quellen eher Stoff der Klassen 5/6, der Lehrplan 3/4 nennt ihn nicht). Perfekt mit „sein“ nur bei eindeutigen Verben; `gehören` im Perfekt ausgeschlossen (Verwechslung mit „hören“).
- **Prüfstrategie:** Sätze entstehen regelbasiert aus handgeschriebenen Bausteinen (147 Nomen mit Artikel/Mehrzahl, 175 Satzrahmen, 33 Orts-, 27 Zeitangaben, Verbtabelle `verben-daten.js`; die ersten 81 Rahmen werden nicht mehr gezogen, sie bauen nur gespeicherte Fehlaufgaben wieder auf). **Jeder Satz muss genau eine Rollenlesart haben**
  (auch mit Subjekt vorn; Namen/Fürwörter, gleichlautende Fürwörter „sie/ihr“ und Verbformen wie „er schickt/ihr schickt“ sind berücksichtigt). Der **unabhängige Prüfer** `tests/lib/satz-regeln.js` (eigene Wortliste, eigene Beugung, eigene Valenztabelle,
  eigener Satzanalysator mit allen Lesarten, eigene Regel für natürliche Wortstellung) bestimmt jede Antwort aus dem fertigen Satz neu und muss die gespeicherte als einzige gültige finden; `tests/lint-satz.js` (auch allein: `node tests/lint-satz.js 300`),
  `tests/lib/satz-props.js`. Schwierigkeit je Fertigkeit: Spearman ≥ 0,75 (gemessen 0,88 bis 1,0), kein Rückgang über 1, Spanne ≥ 2,5, ≥ 15 verschiedene Aufgaben je Stufe. Gegenprobe: eingebaute Fehler (Antwort vertauscht, Wort fehlt/zu viel,
  Grenze gekippt, Rollen/Wörter vertauscht) werden alle gefunden.
- **Korrekturen nach der unabhängigen Prüfung:** (1) **Tiere** (`SD.TIER_VERB`, `SD.TIER_ORT`): Tiere tun nur, was zu ihnen passt (nur Vögel singen, Fische nur am See, Weidetiere nicht im Park); beim Zählen der Rollenlesarten gilt ein Tier bei **jedem** Verb als mögliches Subjekt („Eine Katze sucht Tom“).
  (2) **Satzgrundordnung:** Subjekt, Zeit, **Ort**, Dativ, Akkusativ; die Ortsangabe steht vor den Objekten, und kein Satz stellt eine Orts- oder mehrteilige Zeitangabe hinter ein Nomen-Satzglied („den Hund im Garten“ ließe sich als Attribut lesen und ergäbe eine andere Satzgliedzahl). Fürwort-Objekte (mir, ihn) stehen im Mittelfeld vor einem Nomen-Subjekt. Dasselbe Nomen steht nie in zwei Rollen, „zu Hause“ nie bei Verben mit der Vorsilbe „zu“.
  (3) Kindertexte ohne „Satzklammer“ (s. o.), Satzart-Tipp verrät die Satzart nicht mehr. Jede Korrektur hat einen Regressionstest in `satz-logik`; Gegenproben: ohne die Korrektur schlägt der unabhängige Prüfer (`tests/lib/satz-regeln.js`, jetzt mit eigener Tier- und Ortstabelle und eigener Grundordnung) an.
  Bewusst nicht geändert: die Frage „Was tut …?“ ist die in der Schule übliche Prädikatsfrage; „Weiter“ liegt im Querformat 667×320 unterhalb des Sichtbereichs und ist durch Scrollen erreichbar (Bühne scrollt).
- **Einbindung:** Insel `deutsch4` (3D: kleine **Werkbank** mit vier bunten Satz-Bausteinen, ein Mesh ohne Bewegung; Test „[frei]“ prüft auch die Eckpunkte des zusammengefassten Gitters); Abzeichen **Satzbaumeister** (alle sieben Fertigkeiten je ≥ 5 Aufgaben).
  Die Prüfgrenze für die Abzeichen-Zahl in `tests/suites/sammeln.js` wurde von 40 auf 60 angehoben. Missionen, Sammelkarten, „Lernrunde starten“ und Elternbereich kennen die Fertigkeiten über `K.registerSkills`. CSS-Klassen beginnen mit `sg-`.
  `sw.js` bleibt auf `lernwelt-v24` (Dateiliste kommt aus `index.html`).
- **Tests:** Jobs `satz-logik`, `satz-spielen`, `satz-layout`, dazu `k4-welt` (Suite `klasse4`, `tests/suites/satz.js`): Quelltext, Anmeldung (keine doppelten Schlüssel), Daten, über 1 000 Aufgaben je Fertigkeit im Browser erzeugt und vom
  unabhängigen Prüfer gelöst, Gegenproben, Tipps ohne Lösung, Durchspielen aller 22 Aufgabenarten (richtig / Tipp / Lösung / Fehler gemerkt), Beruhigungszeit, Anfang oben, Wiederholung, Runde, Zeitlimit, 2D/3D-Insel, Layout in sieben Größen
  (375×667, 390×844, 844×390, 844×340, 667×320, 768×1024, 1024×768; je Aufgabenart am Anfang, nach Tipp und nach Lösung). Bilder zum Ansehen: `SATZ_SHOTS=<Ordner> node tests/smoke.js --suite=klasse4 --job=satz-layout`.
- **Bekannte Grenzen / nicht geprüft:**
  - Nur in Chromium (Playwright) geprüft; **kein echtes Safari/WebKit, kein iPad/iPhone**, die Gerätestimme wurde nicht gehört.
  - Satzsinn und Wortwahl sind regelbasiert (Whitelists für Eigenschaftswörter, Ortsgruppen je Verb); einzelne Sätze können dennoch ungewöhnlich klingen. Eine Lehrkraft sollte Stichproben lesen.
  - Eine Nominalgruppe mit anschließender Orts-/Zeitangabe („den Lehrer in der Küche“) könnte theoretisch als Gruppe mit Attribut gelesen werden; der Erzeuger bietet solche Zusammenfassungen nie als Falschantwort an. Dass das zweite Verbteil ans Satzende gehört, wird vorausgesetzt.
  - Alles Fachliche stammt aus Lehrplan und Schulmaterial (LehrplanPLUS Bayern, Duden Grundschulgrammatik, studyflix, lernhelfer, Persen, Raabe); Quellen und Entscheidungen stehen im Arbeitsblatt des Laufs, nicht im Repo.

### 🗃️ Wortarten und Fälle in Klasse 4 (Sprach-Werkstatt; `js/games/klasse4/wort-daten.js`, `wort-tasks.js`, `wortarten4.js`, `css/k4-wort.css`, `js/world3d/islands/faecherschrank.js`)

Station `k4-wort` auf dem Stationsrahmen (`grade: 4`) mit sechs Fertigkeiten zu je acht Stufen: Wortarten bestimmen `k4-wort-arten`, Pronomen einsetzen `k4-wort-pron`, die vier Fälle erkennen
`k4-wort-faelle`, im richtigen Fall einsetzen `k4-wort-form`, Adjektive vergleichen `k4-wort-steigern`, Wortbausteine und Wortfamilien `k4-wort-bau`. Die Aufgabentypen (Körbe, Antippen, Teile,
Auswahl mit Satz) stammen vom Wortarten-Sortierer der Klasse 5 (`js/games/gym/d5-wort.js`), die Inhalte sind eigene. Stufe 7 und 8 sind ein Ausblick über den Pflichtstoff der Grundschule hinaus.

- **Tests:** `wort4-logik` (Node: `node tests/lint-wort4.js [--n=1000] [--zeigen=6 --skill=k4-wort-faelle --lv=4]`), `wort4-spielen`, `wort4-layout` (Suite `klasse4`); der 3D-Platz steht im Job `satz-welt`.

### 📖 Lese-Labor in Klasse 4 (Sprach-Werkstatt; `js/games/klasse4/lese-texte.js`, `lese-tasks.js`, `lese-labor.js`, `css/k4-lese.css`, `js/world3d/islands/leselampe.js`)

Lernspiel `lese-labor` (Klasse 4, `adaptive:'k4'`, 8 Stufen, 8 Aufgaben je Runde, ohne Demo, Insel `deutsch4`). Thema nach LehrplanPLUS Bayern D 3/4, Lernbereich „Lesen – mit Texten und weiteren Medien umgehen“.
Eine Aufgabe = ein Text (30 bis 324 Wörter) und **eine** Frage; der Text bleibt dabei sichtbar (eigener Rahmen mit eigenem Scroll, Rand „▾ weiter unten“). Danach kann (bis zu dreimal) eine weitere Frage zum **selben** Text folgen.
Sieben Fertigkeiten (Schlüssel `ls…`, je 8 Stufen): 🔍 `lsinfo` Informationen finden, 📌 `lsbeleg` Die Stelle finden („Tippe den Satz, der es verrät“), 🕵️ `lsschluss` Zwischen den Zeilen (Schlüsse ziehen),
💬 `lswort` Wörter erschließen, 🔢 `lsfolge` Reihenfolge, 🏷️ `lstitel` Überschriften (Titel, Zwischenüberschrift, Hauptaussage), 📚 `lssorte` Textsorten (Erzählung, Sachtext, Gedicht, Beschreibung, Anleitung, Brief/E-Mail).

- **Bedienung (nur Antippen, kein Tastenfeld):** Antwort wählen, einen Satz im Text antippen + „Prüfen“, Schritte der Reihe nach antippen + „Prüfen“. Hochformat: Text oben, Frage und Antworten darunter; Querformat: links der Text, rechts Frage und Antworten
  (beide Spalten scrollen für sich; bei sehr niedrigen Bildschirmen entfällt der Streifen mit der Stufe). Schrift im Text ≥ 17 px, Ziele ≥ 44 px, keine Dauer-Animation, kein Hover. Der Text wird nicht vorgelesen (es geht ums Lesen); die Frage lässt sich auf Tipp vorlesen.
- **Fehlerführung:** Fehler 1 → „So geht’s“ und der **Absatz mit der Belegstelle wird markiert** (der Text springt dorthin, „Schau in Absatz 2“), die Lösung wird nicht gezeigt. Fehler 2 → „Die Lösung“ mit der Belegstelle (Sätze grün, bei Reihenfolgen nummeriert) und der Regel.
  Richtige Antworten zeigen die Belegstelle noch einmal. Fehlaufgaben kommen morgen wieder („Wiederholung von gestern“). Die Stufe passt sich je Fertigkeit an (LT.k4: schneller Start, +1 nach 3 richtigen, −1 nach 2 falschen in Folge).
- **Kein eigener gespeicherter Zustand:** welche Aufgabe als Nächste kommt, ergibt sich aus der festen Reihenfolge im Stufenfenster (±1) und der Zahl der bisherigen Aufgaben (`profile.k4`, nur die gemeinsamen Felder).
- **Inhalt (alle Texte selbst geschrieben, keine geschützten Texte):** 59 Texte: 18 Sachtexte, 15 Erzählungen, 6 Gedichte, 6 Beschreibungen, 7 Anleitungen, 7 Briefe/E-Mails; 308 von Hand geschriebene Fragen mit je einer Belegstelle, daraus entstehen
  596 Aufgaben (zusätzlich erzeugt: Zwischenüberschrift zum Absatz, Textsorte und Merkmal, „Tippe den Satz“ zu Informations- und Schlussfragen, wenn genau ein Satz alle Schlüsselwörter trägt). Je Fertigkeit und Stufe 3 bis 22 Fragen (lsfolge 3–5, lswort 5–6, lsschluss 5–14, lsinfo 7–20, lstitel 8–19, lsbeleg 15–18, lssorte bis 22, nur Stufe 1 bis 5).
- **Stufen:** Die Stufe einer Aufgabe folgt zuerst der Fragenart (Einzelheiten finden und Textsorten bis Stufe 5; mehrere Textstellen verbinden, schwerere Schlüsse, Aussagen prüfen und Sätze nach ihrer Aufgabe im Text finden, etwa Grund, Gegensatz oder Irrtum, ab Stufe 6), innerhalb der Gruppe dem gemessenen Maß (LIX, Länge, Absätze, Denkleistung, Länge der Antworten).
  **Aussage prüfen** („richtig / falsch / steht nicht im Text“): 54 Aussagen zu 14 Texten, je Antwort gleich viele. Vier lange Texte (278 bis 324 Wörter) haben eigene Grenzen für die Lesezeit.
- **Prüfstrategie:** Jede Frage hat eine Belegstelle (Satz/Sätze im Text) und Schlüsselwörter. Der **unabhängige Prüfer** `tests/lib/lese-regeln.js` (eigene Wortliste, eigene Textsorten-Merkmale, eigene Reimprobe, eigene Rechtschreibliste, eigene Lesbarkeit) prüft
  (a) die richtige Antwort ist durch die Belegstelle gedeckt, (b) **keine** falsche Antwort ist nach dem Text möglich (Schlüsselwort-Probe: die „Fehlerwörter“ kommen im Text nicht vor, falsche Antworten teilen aber Wörter mit der richtigen), (c) Länge und Lage der Antworten sind gleichmäßig verteilt
  (die richtige Antwort ist nicht „meist die längste“, jede Lage etwa gleich oft), (d) Rechtschreibung über eine geprüfte Wortliste (`tests/lib/lese-woerter.json`, mit hunspell de_DE gegengeprüft, Namen und Zusammensetzungen von Hand) und verbotene Schreibweisen, (e) Lesezeit unter 2,5 Minuten (100 Wörter je Minute),
  (f) Textsorten-Aufgaben nur mit eindeutigen Mustertexten (Merkmale je Textsorte im Lint, historische Sachtexte und die Notruf-Anleitung sind ausgenommen), (g) Tipp ohne Lösung / Lösung mit Belegstelle, (h) Lesbarkeit je Fertigkeit: Spearman ≥ 0,75 (gemessen 0,90 bis 1,0), größter Rückgang zwischen Nachbarstufen ≤ 1 (gemessen ≤ 0,33).
  `node tests/lint-lese.js [N]` läuft auch allein; `tests/lib/lese-props.js` erzeugt Aufgaben und lässt falsche Antworten ablehnen.
- **Korrekturen nach der unabhängigen Prüfung:** (1) **Folgefragen verraten sich nicht**: `G.reveals(a, b)` prüft, ob eine schon gestellte Frage (Text der Frage, Antworten, Schritte) die Antwort einer späteren Frage zum selben Text trägt; solche Paare kommen nicht nacheinander (`conflicts`, mit Test über viele Runden; Überschriftenfragen sind ausgenommen). Anleitungen gelten nicht mehr als Beschreibung oder Sachtext (Textsorten-Aufgaben: `anleit` in `CLASH`).
  (2) „Tippe den Satz“ (`lsbeleg`) wird nur noch aus **Informationsfragen** erzeugt (bei Schlussfragen stünde die Antwort nicht in einem Satz). (3) Hinweise sagen „Schau in die Absätze 1, 2 und 3“ und entfallen bei einem Text mit nur einem Absatz. (4) Im Querformat zeigt auch die rechte Spalte (Frage und Antworten) „▾ weiter unten“, wenn sie weiter scrollt.
  (5) **Inhalt:** viele Fragen und Antworten wurden gegengelesen und umformuliert oder gestrichen, wo eine zweite Lesart möglich war (Kartoffel: Herkunft und Datierung nach Deutschem Historischen Museum u. a.; Murmeltier: Winterschlaf nach NABU; Blauwal, Eisbär, Gedichte „Regen“, „Fluss“, „Mond“, Brief „krank“, Lesezeichen). Die Antwort ist nicht „meist die längste“ (Rangprüfung im unabhängigen Prüfer). Im Zweifel wurde Inhalt entfernt.
  *Bewusst nicht geändert:* ein Neuladen mitten in der Runde verwirft die laufende Runde (die Fertigkeitsstände bleiben, es ist wie in allen Klasse-4-Spielen); einige Ablenker bei „Wörter erschließen“ stammen aus anderen Texten (sind dort nie richtig); kleine Aufgabenpools bei `lsfolge` und `lswort` (wenige verschiedene Aufgaben je Stufe; das Stufenfenster ±1 und die Wiederholungssperre mildern es).
- **Einbindung:** Insel `deutsch4` (3D: **Leselampe** auf drei Büchern, ein Mesh ohne Bewegung, Platz gemessen; der Test „[frei]“ prüft Grundflächen und Eckpunkte); Abzeichen **Leseratte** (alle sieben Fertigkeiten je ≥ 5 Aufgaben).
  Missionen, Sammelkarten, „Lernrunde starten“ und Elternbereich kennen die Fertigkeiten über `K.registerSkills`. CSS-Klassen beginnen mit `ls-`. `sw.js` bleibt auf `lernwelt-v24` (Dateiliste kommt aus `index.html`).
- **Tests:** Jobs `lese-logik`, `lese-spielen`, `lese-layout`, dazu `k4-welt` (Suite `klasse4`, `tests/suites/lese.js`; Bilder: `LESE_SHOTS=<Ordner> node tests/smoke.js --suite=klasse4 --job=lese-layout`).
- **Bekannte Grenzen / nicht geprüft:** nur in Chromium (Playwright) geprüft, **kein echtes Safari/WebKit, kein iPad/iPhone**, die Gerätestimme wurde nicht gehört. Die Erzählungen, Gedichte, Briefe und Beschreibungen sind neu geschrieben und wurden maschinell, nicht von einer Lehrkraft gelesen.
  Alle Texte und Fragen wurden zusätzlich Satz für Satz von Hand gegengelesen (Eindeutigkeit der Antworten, Fakten, Geschlecht der Erzählstimme in Fragen, Beispiele wie „zwei Linienbusse“ ohne feste Länge wurden entfernt, ein fehlender Faltschritt der Papierflieger-Anleitung ergänzt, kein Datum mit falschem Wochentag); auch das ersetzt keine Lehrkraft.
  Die Quellenzuordnung im Faktenblatt unten ist grob (Fundstellen der Websuche je Thema, Seiten nicht archiviert); eine Stichprobe durch einen Menschen steht aus.

#### 🧭 Lese-Expedition: drei bis fünf Texte zu einem Thema (`js/games/klasse4/lese-expedition-daten.js`, `lese-expedition-tasks.js`, `lese-expedition.js`, `css/k4-expedition.css`, `js/world3d/islands/kompass.js`)

Ruhige Übung `lese-expedition` (Klasse 4, Insel `deutsch4`, 8 Stufen, feste Stufe je Runde, Zwischenstand bis zum Ende des nächsten Tages, siehe „Ruhige Übungen“). Ablauf: Thema aus drei wählen → **Plan** wählen („Wenn ich etwas nicht verstehe, lese ich den Satz noch einmal“) →
Text lesen (daneben steht **keine** Frage) → Fragen mit „Im Text nachschauen“ → nach jedem Text ist der Stand gesichert → „Hat dein Plan geholfen?“ → Abschlusskarte. Flo ist dabei ausgeblendet; „Weiter“ gibt es nur auf Tipp, keine Uhr, keine Effekte.

| Stufe | Texte | Fragen je Text (gesamt) | Verbindungsfragen | Fragen kommen | Dauer (gerechnet) |
|---|---|---|---|---|---|
| 1 / 2 | 3 | 12 / 13 | 0 | nach jedem Text | 6–7 / 7–8 min |
| 3 / 4 | 3 / 4 | 13 | 1 | nach jedem Text | 7–8 / 8–9 min |
| 5 / 6 | 4 | 13 / 14 | 2 | nach **allen** Texten | 8–10 / 9–10 min |
| 7 / 8 | 4 / 5 | 15 / 17 | 3 | nach allen Texten, dazu „Tippe den Satz“ | 10–11 / 12–14 min |

- **Dauer:** 110 Wörter je Minute plus 15 s (Antwort wählen) bis 20 s (Satz suchen, ordnen, verbinden) je Frage; `X.minuten` rechnet jede Zusammenstellung, der Lint verlangt 6 bis 18 Minuten. Das ist geschätzt, nicht mit Kindern gemessen: Wer langsamer liest oder nachschaut, braucht länger.
- **Texte:** Texte des Lese-Labors und 18 eigene der oberen Textstufen (`LD.EXP`, 104 Fragen), geordnet in 11 Themen. Die eigenen Texte stehen getrennt; das Lese-Labor übernimmt daraus nur „Der braune Geldbeutel“.
- **Verbindungsfragen (95, `LD.LINKS`):** Die Antwort braucht zwei Texte. Jede nennt je Text eine Belegstelle und für jede Antwort, was in welchem Text steht oder nicht steht; der unabhängige Prüfer (`tests/lib/expedition-regeln.js`) rechnet das am Text nach (richtig nur, was in **beiden** gedeckt ist).
- **Ungelesenes zuerst:** `profile.k4.lx.r[Text] = Zeitpunkt`, auch für Texte aus dem Lese-Labor. Nach 8 Wochen gilt ein Text wieder als frei. Zusammenführen zweier Geräte: Vereinigung, spätester Zeitpunkt. Reicht Ungelesenes auf einer Stufe nicht, sinkt die höchste mögliche Stufe; ist alles gelesen, sagt das Spiel es und bietet Bekanntes an.
  Ohne Wiederholung reicht der Vorrat je nach Stufe für mindestens 4 (Stufe 7 und 8) bis etwa 10 (Stufe 2) Expeditionen hintereinander.
- **Fehlerführung:** Erster Fehler → der Text klappt auf, der Absatz ist markiert, noch ein Versuch. Zweiter Fehler → Lösung mit der Stelle im Text. Nachschauen zählt nie als Fehler. Der Text öffnet sich dort, wo das Kind zuletzt gelesen hat.
- **Aufstieg:** über den Anteil gleich richtiger Fragen der ganzen Runde (ab 80 % eine Stufe höher, unter 50 % eine tiefer). Startstufe: Mittel der Lesefertigkeiten minus 1.
- **Meldung an die Lesefertigkeiten (`X.melde`):** nur der erste Versuch; „richtig“ zählt nur bei Fragen, die mindestens so schwer sind wie der Stand des Kindes, „falsch“ nur bei höchstens so schweren. Verbindungsfragen werden nicht gemeldet.
- **3D:** Station mit großem Kompass (`js/world3d/reise/sinnbilder.js`), auf der Weltkarte ein kleiner Kompass (`kompass.js`, Platz gemessen).
- **Tests:** `node tests/lint-expedition.js` (Texte, Fragen, Themen, Verbindungsfragen, Dauer jeder Stufe); Suite `klasse4`, Jobs `expedition-logik`, `-spielen0`, `-spielen1`, `-ablauf`, `-layout`, dazu `k4-welt`.
- **Bekannte Grenzen:** nur in Chromium geprüft, kein echtes iPad/iPhone. Texte und Fragen wurden maschinell und von Hand gegengelesen, nicht von einer Lehrkraft und nicht mit einem Kind erprobt.

**Faktenblatt der Sachtexte** (nur Aussagen, die in den Texten und Fragen vorkommen; im Zweifel wurde die Aussage weggelassen, z. B. genaue Gewichte oder strittige Zahlen):

| Nr. | Text | Geprüfte Aussagen | Quellen (Themen-Recherche) |
|---|---|---|---|
| F01 | Der Eisvogel | etwa 17 cm lang, etwa 40 g; Brutröhre in steiler Uferwand, oft über 0,5 m lang; 6–7 Eier, Jungen schlüpfen nach etwa drei Wochen; fängt Fische im Sturzflug; Vogel des Jahres 1973 und 2009 | NABU, naturadb |
| F02 | Die Honigbiene | im Sommer 40 000–60 000 Bienen im Volk, fast alle Arbeiterinnen, eine Königin (bis 2000 Eier am Tag); Schwänzeltanz zeigt Richtung und Entfernung; Karl von Frisch, Nobelpreis 1973; Honig als Wintervorrat; Imker | Austria-Forum, Uni Hamburg, MPG |
| F03 | Der Biber | größtes Nagetier Europas, über 20 kg; breiter flacher Schwanz; Pflanzenfresser; Zähne wachsen ein Leben lang nach; Dämme, Burg mit Eingang unter Wasser; in Bayern im 19. Jahrhundert ausgerottet, seit 1966 wieder ausgesetzt | LfU Bayern, FU Berlin, Nationalpark Bayerischer Wald |
| F04 | Die Zugspitze | 2962 m, höchster Berg Deutschlands; in Bayern an der Grenze zu Österreich; mehrere Bahnen, darunter eine Zahnradbahn; kleine Gletscher | zugspitze.de, Alpenverein |
| F05 | Die Donau | zweitlängster Fluss Europas, rund 2850 km; Quelle: Brigach und Breg bei Donaueschingen (Schwarzwald); zehn Länder; in Bayern u. a. Ingolstadt, Regensburg, Passau; Mündung ins Schwarze Meer mit Delta | planet-wissen, wissen.de |
| F06 | Die Laufmaschine | Karl Drais, 1817, Mannheim; zwei Räder, Holzrahmen, Lenker, keine Pedale; Pedale später am Vorderrad; Fahrrad mit Kette erst seit dem Ende des 19. Jahrhunderts | museum-digital, planet-wissen |
| F07 | Der Blauwal | größtes heute lebendes Tier, bis zu 30 m, oft über 100 t; Säugetier (Lungen, Milch); frisst Krill, filtert mit Barten, mehrere Tonnen am Tag | wissen.de, planet-wissen |
| F08 | Der Eisbär | lebt in der Arktis; weißes Fell, schwarze Haut, dicke Fettschicht; guter Schwimmer (Tatzen als Paddel); jagt Robben am Atemloch; Eis schmilzt durch die Erwärmung | wissen.de, lernhelfer |
| F09 | Der Mond | etwa 384 000 km entfernt; Umlauf etwa ein Monat; leuchtet nicht selbst, wirft Sonnenlicht zurück; Vollmond, Neumond, Sichel, Halbmond | DLR, ESA |
| F10 | Der Regenwurm | keine Augen und Ohren, Haut unterscheidet hell und dunkel; atmet durch die Haut (muss feucht bleiben); Gänge lockern den Boden; zieht Blätter hinab, es entsteht Humus | LfU Bayern, planet-wissen |
| F11 | Das Murmeltier | Alpen, oberhalb des Waldes, Familien im Bau; warnender Pfiff; Winterschlaf etwa sechs Monate von der Fettschicht | Alpenverein, Nationalpark Bayerischer Wald |
| F12 | Unsere Zähne | erste Zähne mit etwa sechs Monaten, 20 Milchzähne; Zahnwechsel ab etwa sechs Jahren; bis zu 32 bleibende Zähne; Zahnschmelz härtester Stoff im Körper; Karies durch Bakterien und Zucker | apotheken.de, MSD Manual |
| F13 | Der Notruf 112 | kostenlos, gilt in vielen Ländern Europas; Leitstelle von Feuerwehr und Rettungsdienst; fünf W-Fragen (Wo, Was, Wie viele, Welche, Warten); Missbrauch verboten | Feuerwehr Heidelberg, vfdb, bayern.de |
| F14 | Die Sonne | ein Stern; Erde rund 150 Millionen km entfernt; Licht braucht etwa acht Minuten; gibt Licht und Wärme; nie direkt hineinschauen | DLR, ESA |
| F15 | Die Kartoffel | stammt aus den Anden (Südamerika); im 16. Jahrhundert nach Europa; zuerst Zierpflanze, im 18. Jahrhundert in Deutschland wichtiges Nahrungsmittel; Knolle wächst unter der Erde; grüne Stellen enthalten Solanin (Giftstoff) | BfR, LfL Bayern |
| F16 | Lachse (Expedition) | schlüpfen im Süßwasser, wandern ins Meer, kehren zum Laichen zurück; finden den Heimatfluss vor allem am Geruch; Weibchen schlägt eine Laichgrube in den Kies; Fettreserven, auf der Wanderung kaum Nahrung; Wehre, Fischtreppen | TÜV Nord Explore, wissen.de, lernhelfer (nachgeschlagen; „frisst fast nichts“ dort nur indirekt) |
| F17 | Igel (Expedition) | mehrere tausend Stacheln; dämmerungs- und nachtaktiv, frisst Insekten und Würmer; Winterschlaf etwa ab November, Herz nur wenige Schläge je Minute; Milch macht Durchfall; Laubhaufen als Unterschlupf | NABU (nachgeschlagen; Stachelzahl Allgemeinwissen) |
| F18 | Weißstorch (Expedition) | zieht wegen des Nahrungsangebots nach Afrika; segelt mit warmen Aufwinden, die über dem Meer fehlen, daher Umweg über Meerengen; klappert mit dem Schnabel; nutzt Nester mehrfach | NABU, planet-wissen (nachgeschlagen; Klappern Allgemeinwissen) |
| F19 | Fledermäuse (Expedition) | Säugetiere, einzige mit aktivem Flug; Flughaut zwischen den Fingern; Echo-Ortung; Winterschlaf in Höhlen und Kellern, Stören kostet Fettvorrat | Allgemeinwissen, nicht eigens nachgeschlagen |
| F20 | Watt (Expedition) | zweimal am Tag Ebbe und Flut, etwa sechs Stunden je Richtung; Mond als Hauptursache; Wattwurm, Zugvögel; Weltnaturerbe seit 2009; Gefahr durch volllaufende Rinnen | Allgemeinwissen, nicht eigens nachgeschlagen |
| F21 | Vulkane (Expedition) | Magma unter, Lava über der Erde, etwa 1000 °C; Vesuv 79 n. Chr., Pompeji; Asche wird fruchtbarer Boden; letzter großer Ausbruch in der Eifel (Laacher See) vor etwa 13 000 Jahren | Uni Mainz, ingenieur.de (Eifel nachgeschlagen; sonst Allgemeinwissen) |
| F22 | Wasserkreislauf (Expedition) | Verdunsten, Abkühlen zu Tröpfchen, Wolken, Regen, Versickern, Grundwasser, Rückfluss ins Meer | Allgemeinwissen, nicht eigens nachgeschlagen |
| F23 | Gewitter (Expedition) | Aufladung durch reibende Eisteilchen und Tropfen; Donner durch schlagartig erhitzte Luft; Sekunden durch drei = Kilometer; Haus und geschlossenes Auto schützen, nicht unter Bäume, aus dem Wasser | Allgemeinwissen, nicht eigens nachgeschlagen |
| F24 | Louis Braille (Expedition) | *1809 in Frankreich; Verletzung in der Werkstatt des Vaters, Entzündung, blind; Schule in Paris mit etwa zehn Jahren; Punkt-Geheimschrift eines Offiziers (Barbier); eigene Schrift als Jugendlicher (Quellen: 15 oder 16 Jahre, darum keine Zahl im Text), höchstens sechs Punkte | planet-wissen, history.com (nachgeschlagen) |
| F25 | Buchdruck (Expedition) | Gutenberg, Mainz, um 1450; einzelne Buchstaben aus Metall, Presse; etwa 180 Bibeln; in Ostasien vorher Druck mit Holztafeln | lernhelfer, mainz.de (nachgeschlagen; Ostasien Allgemeinwissen) |
| F26 | Heißluftballon (Expedition) | Brüder Montgolfier; September 1783 Schaf, Ente, Hahn, etwa acht Minuten; November 1783 erster freier Flug mit zwei Männern über Paris, rund 25 Minuten; Ballon treibt mit dem Wind | Château de Versailles, history.com (nachgeschlagen) |
| F27 | Kakao (Expedition) | Kakaobaum braucht es warm und feucht, Früchte am Stamm; meiste Anbauflächen in Westafrika; Gären, Trocknen, Rösten, Mahlen; Maya und Azteken: bitteres Getränk, Bohnen als Zahlungsmittel | planet-wissen, lernhelfer, wissen.de (nachgeschlagen) |
| F28 | Herz (Expedition) | Muskel, etwa faustgroß; in Ruhe etwa 70 Schläge je Minute (Kinder mehr), rund 100 000 am Tag; Sauerstoff aus der Lunge; Puls am Handgelenk; Training macht es kräftiger | Allgemeinwissen, nicht eigens nachgeschlagen |
| F29 | Schlaf (Expedition) | Schulkinder etwa neun bis elf Stunden; Wachstumshormon, Abwehr; Gehirn festigt Gelerntes; lebhafte Träume bei schnellen Augenbewegungen | Apotheken Umschau, AOK, SRF (nachgeschlagen; andere nennen 9 bis 12 Stunden) |
| F30 | Mann aus dem Eis (Ötzi) | Fund am 19. September 1991 durch ein Ehepaar am Tisenjoch, abseits des Weges; zuerst für einen verunglückten Bergsteiger gehalten; lebte vor rund 5300 Jahren; Kleidung aus Fell, Schuhe mit Gras; Köcher mit 14 Pfeilen, unfertiger Bogen, ältestes vollständig erhaltenes Kupferbeil; 61 Tätowierungen; Hirsch, Steinbock und Getreide im Magen; Pfeilspitze in der linken Schulter, 2001 im Röntgenbild entdeckt; Kammer mit minus 6 °C, kleines Fenster, wird mit Wasser besprüht | Südtiroler Archäologiemuseum (Presseinformation), Planet Wissen (nachgeschlagen) |
| F31 | Rettungshunde | Flächen-, Spuren- (Mantrailing), Trümmer- und Lawinensuche; Verbellen am Fundort; deutlich mehr Riechzellen als der Mensch (Zahlen schwanken, darum keine im Text); Ausbildung meist zwei bis drei Jahre, Prüfung alle zwei Jahre; keine feste Rasse; meist ehrenamtlich; der Einsatz im Text ist ein erfundenes Beispiel | Rettungshundestaffeln (DLRG, Johanniter), Zeitungsberichte, Spektrum (nachgeschlagen) |
| F32 | Limes | Obergermanisch-Raetischer Limes: rund 550 km vom Rhein bis zur Donau nahe Regensburg; Zaun aus Flechtwerk und Holztürme, Palisade, Steintürme, in Raetien Steinmauer; rund 900 Türme, bis zu acht Mann, Rauchzeichen; Kastelle; Grenzkontrolle und Zoll statt Festung; Aufgabe im 3. Jahrhundert (Überfälle, Truppen für den Krieg im Osten); „Teufelsmauer“; UNESCO-Welterbe seit 2005 | Planet Wissen (nachgeschlagen) |

Lehrplan: lehrplanplus.bayern.de/fachlehrplan/grundschule/4/deutsch, Lernbereich 2 „Lesen – mit Texten und weiteren Medien umgehen“ (Jahrgangsstufen 3/4).

---

---

### ✍️ Schreib-Schmiede in Klasse 4 (Sprach-Werkstatt; `js/games/klasse4/_schreibfeld.js`, `schreib-daten.js`, `schreib-kern.js`, `schreib-tasks.js`, `schreib-schmiede.js`, `css/k4-schreiben.css`, `js/world3d/islands/schreibpult.js`)

Das Kind tippt eigene Sätze: Sätze verbinden `swverb`, Satzanfänge `swanfang`, treffende Verben `swwort`, wörtliche Rede `swrede`, Sätze verändern `swkurz`, Stichpunkte zu Sätzen `swstich`; je acht
Stufen, fünf Aufgaben je Runde (Spiel `schreib-schmiede`, adaptiv `k4`, Einstieg höchstens Stufe 4). Die App erzeugt zu jeder Aufgabe alle richtigen Fassungen und die typischen Fehlerfassungen.
**„Falsch“ sagt sie nur, wenn eine Antwort genau einer Fehlerfassung mit benannter Regel entspricht.** Tippfehler zählen nicht als Fehler. Kennt sie eine Fassung nicht, sagt sie das, wertet nichts
und bietet eine neue Aufgabe an. Ganze Texte schreibt das Kind im Schreibheft (nächster Abschnitt).
Wer nicht weiterweiß, tippt auf **„Tipp“** neben „Prüfen“: Der Hinweis zur Aufgabe erscheint sofort, ohne dass vorher etwas Falsches abgegeben werden muss. Er zählt nicht als Fehler; der Knopf verschwindet danach für diese Aufgabe.

- **Tests:** `schreiben-logik` (Node: `node tests/lint-schreiben.js [--ganz | --gegenprobe]`, alle Aufgaben und von Hand geschriebene Kinderantworten), `schreiben-spielen`, `schreiben-layout`, `schreiben-welt` (Suite `klasse4`).
- **Bekannte Grenzen:** nur in Chromium geprüft; Bildschirmtastatur, Wortvorschläge und Diktat auf iPhone und iPad müssen von Hand geprüft werden.

### 📓 Mein Schreibheft in Klasse 4 (Sprach-Werkstatt; `js/games/klasse4/schreibheft.js`, `heft-daten.js`, `heft-kern.js`, `_schreibfeld.js`, `css/k4-schreiben.css`)

Eigene Texte planen, schreiben und überarbeiten: Erlebniserzählung, Bericht, Beschreibung/Anleitung und Brief, neun Schritte in drei Sitzungen, eine Hinweisliste mit zehn zählbaren Beobachtungen.
Texte werden nie bewertet, es gibt keine Punkte für Länge und keine Mindestlänge. Eine Runde ist eine Sitzung (Planen, Schreiben oder Überarbeiten); „Nochmal“ geht im selben Text weiter, danach geht es in die Mappe.

- **Ruhige Übung** (`schreibheft`, `ruhig`, eine Stufe, `ohneQuote`): Rundenstand und Zwischenstand enthalten nur Kennung und Schritt, nie Text. Fertige Texte stehen als Bücher im Regal.
- **Wer mitliest:** Beim ersten Öffnen und unten in der Mappe steht, dass die Eltern die Texte lesen können. Im Elternbereich zeigt die Karte „Mein Schreibheft“ die Texte (lesen, als Textdatei sichern) und sagt, dass die App
  sie nicht bewertet. Getipptes kommt immer als Text auf den Bildschirm, nie als HTML; kein Text geht an fremde Dienste (nur in Speicher, Sicherungsdatei und das eigene Konto).
- **Zeit um:** Über dem Feld erscheint „Schreib den Satz noch fertig, alles ist gespeichert.“ Mitten im Satz wartet das Ende höchstens ein zweites Mal `A.ruhigUeberzug` (5 Minuten); der Text ist dann schon gesichert; ist der Speicher voll, sagt die Meldung das stattdessen.
- **Mission und Abzeichen:** Lese-Expedition und Schreibheft teilen sich die höchstens zwei Tage je Woche (dran ist, was länger her ist). Abzeichen **Autor** (ein fertiger Text) und **Textsorten** (alle vier).
- **Tastatur:** Schirme mit Feldern sind `.sf-rahmen`; Plan und Wörter bleiben über dem Feld sichtbar (`klappe()` in `_schreibfeld.js`).
- **3D:** Das Schreibpult auf der Insel gehört Schmiede und Heft; im begehbaren Weg steht ein eigenes Ringheft (`'📓'` in `sinnbilder.js`).

- **Speicher:** Schlüssel `texte` je Kind (nur in `LT.store`, Sicherungsdatei und eigenem Konto), dazu `texteEntwurf` nur auf diesem Gerät. Beide entstehen erst mit dem ersten eigenen Text. Regeln:
  `LT.merge.texte` in `js/core/merge.js`. Es fällt nur weg, was jemand gesehen und danach ersetzt oder gelöscht hat; schreiben zwei Geräte am selben Abschnitt, bleiben beide Fassungen und das Kind wählt.
- **Sicherung laden, Konto laden, Sicherheitskopie:** Bei demselben Kind werden Texte zusammengeführt, Gelöschtes kommt zurück. Bei einem anderen Kind wird das Heft ersetzt, nach eigener Rückfrage.
- **Tests:** `heft-kern` (Suite `data`, Node: `node tests/lint-heft.js [Zahl der Abläufe] | --gegenprobe`) und `heft-speichern` (Suite `storage`, Browser); Oberfläche in `tests/suites/schreibheft.js`: `schreiben-heft` (alle vier Textsorten
  von der Mappe bis ins Regal, Neuladen in jedem Schritt), `schreiben-heftalltag` (Zeit um, voller Speicher, zwei Tabs, Löschen und Sicherung, Elternkarte), `schreiben-heftlayout` (sieben Größen, Bildschirmtastatur).
- **Bekannte Grenzen:** nur in Chromium geprüft; Bildschirmtastatur, Wortvorschläge und das Sichern als Textdatei in der Claude-App müssen auf iPhone und iPad von Hand geprüft werden.

### 🔬 Forscherwelt in Klasse 4 (Insel „Forscher-Labor“, `sach4`; `js/games/klasse4/forscher-sim.js`, `forscher-svg.js`, `forscher-daten.js`, `forscher-exp.js`, `forscher4.js`, `css/k4-forscher.css`, `js/world3d/islands/sach4.js`)

Lernspiel `forscher4` (Klasse 4, `adaptive:'k4'`, 8 Stufen, 8 Aufgaben je Runde, ohne Demo). Vier Einheiten, jede mit Heft, Versuchen und Quiz:
**⚡ Strom**, **🧲 Magnet**, **🔊 Schall**, **🌦️ Wetter & Erdachse** (Lehrplan HSU 3/4, Natur und Technik). Alle Texte stehen auf dem Bildschirm (Gerätestimme über den Vorlesemodus, keine Aufnahmen).

- **Heft:** 19 Erklärkarten (3–5 je Einheit) mit selbst gezeichneten SVG-Bildern (23 Abbildungen, `forscher-svg.js`).
- **11 Versuche zum Antippen** (`forscher-exp.js`): Stromkreis-Werkstatt, Leiter oder Isolator, Reihe oder parallel, Dynamo; Magnet-Pole, Magnet-Test, Kompass; Saite/Tonhöhe, Gewitter-Zähler (Blitz bis Donner), Echo; Wasserkreislauf-Reihenfolge, Wetterstation, Jahreslauf der Erde (12 Stellungen). Die Physik steckt rein in `forscher-sim.js` (`LT.k4.fo.sim`, ohne Oberfläche).
- **Quiz:** je Einheit 40 handgeschriebene Fragen (8 Stufen × 5; Wissen → Anwenden → Schlussfolgern), genau eine richtige Antwort, Fehler 1 → Tipp (verrät nichts), Fehler 2 → Lösung, immer mit „Warum?“; dazu Erzeuger (Gewitter-Entfernung, Echo-Strecke, Dauer) für höhere Stufen. Fertigkeit je Einheit im Fertigkeitsmodell `LT.k4` (`f-strom`, `f-magnet`, `f-schall`, `f-wetter`); Fehlaufgaben kommen „morgen“ wieder; Zustand `profile.k4.fo[einheit] = {c:[…], x:[…]}` (gesehene Karten, gelöste Versuche; Vereinigung, keine neue Zusammenführungsregel nötig, Prüfung in der Suite).
- **Einbindung:** Insel `sach4` (2D automatisch, 3D: Häuschen, Globus, Hufeisenmagnet, Batterie mit Lampe und Wetterstation mit Regenmesser, alles ruhig ohne Dauer-Bewegung), **8 Forscherkarten** (Reihe f in `karten-daten.js`, je Einheit zwei: die erste, wenn Heft und alle Versuche durch sind und 8 Aufgaben geübt wurden, die zweite als Meisterkarte ab Stufe 6 und 20 Aufgaben; Album damit 50 Karten, Vergabe über `LT.k4s.cards.award`, einmalig), Abzeichen **Forscher-Profi** (alle vier Einheiten je ≥ 5 Aufgaben), Missionen und „Lernrunde starten“ kennen die Fertigkeiten. Heft und Versuche laufen als freie Phase (`session.freePhase`, Zeitlimit-Gnadenfrist wie bei freien Spielen), Quiz-Runden werden am Rundenende vom Tor gestoppt.
- **Prüfung der Inhalte:** `node tests/lint-forscher.js` (Struktur 4 × 8 × 5, Antwortlängen und Lage ausgewogen, Verbote für typische Fehlvorstellungen, alte Rechtschreibung, Zahlenkonsistenz 340 m/s, 3 s je km, 23,4°). `tests/lib/forscher-props.js` rechnet unabhängig nach (Stromkreise 9450 Ringe, Magnet, Kompass, 12 Erdstellungen per Vektor, Schall/Echo/Gewitter, 120 Reihenfolgen des Kreislaufs, 6 Wetterlagen, Erzeuger ≥ 1000 Aufgaben); die Suite schaltet 23 Fehler einzeln in die Simulation ein und verlangt, dass jeder entdeckt wird.
- **Tests:** Suite `klasse4`, Jobs `forscher-logik`, `forscher-spielen`, `forscher-layout`, dazu `k4-welt` (Layout in sieben Bildschirmgrößen: Auswahl, Startseiten, längste Karten, alle 11 Versuche, längste Quiz-Fragen mit Tipp und Lösung; Ziele ≥ 44 px, nichts unter Flo, kein seitliches Scrollen, keine Dauer-Animation). Aufruf: `node tests/smoke.js --quiet --suite=klasse4 --job=forscher-logik`.
- **Nach der Prüfung geändert:** Frage „Ohr an die Schiene“ (unsicher für Kinder) ersetzt durch das Becher-Telefon; Steckdosen-Hinweis in der Abbildung heißt jetzt „Finger weg von der Steckdose!“; Forscherkarten (f01–f08) kommen nur über die Vergabe im Forscher-Labor, nie aus Kartenpaketen; der Stand `profile.k4.fo` wird beim Zusammenführen als Vereinigung der Listen behandelt (`LT.merge.fo`, beschädigte Einträge werden verworfen); die Saite blendet den vorigen Ton aus und bleibt auch bei zehn Zupfern in 0,5 s unter der Lautstärkegrenze; „1 Sekunde“ statt „1 Sekunden“. Auf der Weltkarte gibt es in Klasse 4 keinen Forscherbuch-Knopf mehr (er führte in die Sackgasse des Kita-Buchs und verengte die 3D-Karte auf 375×667 und 360×640; `bookVisible()` in `js/app.js` gilt nur noch für die Forscherwelt der Kita/Klasse 1).
  **Querformat:** Versuche stehen auf niedrigen Bildschirmen (Querformat bis 450 px Höhe) in zwei Spalten (links Kopf, Aufgabe, Häkchen; rechts Abbildung und Bedienung), damit Abbildung und mindestens ein Bedienelement ohne Scrollen sichtbar sind (Test in den Layout-Jobs; Ausnahme Wetterstation: die Abbildung hat Vorrang, die Antworten liegen darunter). Beschriftungen in den Abbildungen sind ≥ 11 Einheiten hoch (Wetterstation vergrößert: Barometer, Thermometer), im Hochformat ≥ 9 px, im kleinsten Querformat (667×320) wegen der kleinen Abbildung etwa 8 px.
- **Nicht getestet / Grenzen:** kein Safari/WebKit und kein echtes iPad/iPhone (nur Chromium über Playwright); keine echte Sprachausgabe; der Ton der Saite (Web Audio) wurde nur auf Fehlerfreiheit des Aufrufs geprüft, nicht gehört, und der Stumm-Schalter von iOS wird nicht beachtet; Touch-Gesten wurden mit Zeigerereignissen nachgebaut. Quellenblatt der Fakten liegt nur außerhalb des Repositorys.

### 🗺️ Kartenmeister in Klasse 4 (Insel „Forscher-Labor“, `sach4`; `js/games/klasse4/atlas-daten.js`, `atlas-tasks.js`, `atlas.js`, `css/k4-atlas.css`, `js/world3d/islands/sach4.js`)

Lernspiel `atlas` (Klasse 4, `adaptive:'k4'`, 8 Stufen, 8 Aufgaben je Runde, ohne Demo). Thema nach LehrplanPLUS Bayern HSU 3/4, „Raum und Mobilität“ (Orientierung): Himmelsrichtungen, Karten lesen, Bayern, Deutschland, Europa und die Welt.
Fünf Fertigkeiten (Schlüssel `at…`, je 8 Stufen, zusammen 59 Aufgabenarten): 🧭 `atrichtung` Himmelsrichtungen (Sonne, Windrose, Gegenrichtung, 8 Richtungen, Nachbarfeld, Drehen, zwischen zwei Richtungen, Wegbeschreibung, gedrehter Plan),
🗺️ `atkarte` Karten lesen (Farben, Zeichen, Legende, Kartentyp, Planquadrate, Maßstabsleiste, Strecken), 🥨 `atbayern` Bayern (Regierungsbezirke, Regierungssitze, Städte, Flüsse, Seen, Zugspitze), 🇩🇪 `atland` Deutschland (Bundesländer,
Hauptstädte, Nachbarländer, Meere, Flüsse), 🌍 `ateuropa` Europa und die Welt (Kontinente, Ozeane, Staaten, Hauptstädte, Nachbarstaaten).

- **Bedienung (nur Antippen):** Antwort wählen, **Gebiet, Stadt oder Gegenstand auf der Karte antippen** (Bayern, Deutschland, Europa, Welt) oder ein **Feld im Plan** antippen. Fehler 1 → Tipp „So geht’s“ (verrät die Lösung nicht), danach zweiter Versuch;
  Fehler 2 → „Die Lösung“ mit Begründung + „Weiter“. Fehlaufgaben kommen morgen wieder („Wiederholung von gestern“), `K.settle` gegen Doppeltippen, neue Aufgabe beginnt oben. Kein Zoomen, die Karte nutzt `touch-action: pan-y` (Wischen scrollt die Seite).
  **Kleine Ziele:** Punkte (Städte) und kleine Gebiete (Hamburg, Bremen, Berlin, Saarland, Zwergstaaten) bekommen beim Antippen einen Hof (höchstens die halbe Strecke zum nächsten Kandidaten, höchstens 22 px). Reicht der Platz bei der aktuellen Bildschirmgröße nicht
  für ein sicheres Treffen (Fläche unter 6 px Innenradius und Hof unter 14 px; Punkte Hof unter 18 px; Planfelder unter 44 px), stellt das Spiel **dieselbe Frage als Auswahl** (Ersatzaufgabe `alt`, ebenfalls mit genau einer richtigen Antwort). Karten-Tippziele sind also **nicht** überall 44 px groß; das ist bewusst so entschieden und in den Tests festgehalten.
  Der Quellenhinweis zu den Kartendaten steht in der Auswahl des Spiels (`.at-source`).
- **Schwierigkeit:** je Aufgabe eine Kennzahl `steps + 0,1·n + 0,6·(Bekanntheit − 1) + Drehung + 0,5·(Tippen)` (Schritte des Denkens, Zahl der Kandidaten, Bekanntheit des Ziels, gedrehter Plan, Karten-Tippen); die Stufentabellen `A.LV` sind danach gebaut, nicht nach Gefühl.
- **Inhalt – Entscheidungen:** **keine veränderlichen Zahlen** (keine Einwohnerzahlen, Flächen), Gipfelhöhe nur mit amtlichem Wert (Zugspitze 2962 m). Weggelassen, weil strittig oder nicht eindeutig: Höhe des Großen Arber, Altmühltal, EU-Mitgliedschaft, Zahl der Kontinente/Ozeane (nur Namen, nie „wie viele“),
  Fluss-Stadt-Fragen für Städte an mehreren Flüssen (Passau, Augsburg, Bayreuth, Deggendorf, Donauwörth), Bodensee-Grenzen (BY–CH, BW–AT), eine Landgrenze UK–Irland, Grenzen im Öresund (DK–SE zählt nicht als Landgrenze). Jede Frage hat genau eine richtige Antwort, Ablenker sind nachweislich falsch.
- **Karten und Lizenzen:** Pfade stammen aus **freien Quellen**, offline erzeugt und stark vereinfacht (Douglas-Peucker mit gemeinsamen Grenzen, ganzzahlige SVG-Pfade; die Skripte liegen nicht im Repository):
  - Landesgrenzen und Regierungsbezirke: **© GeoBasis-DE / BKG (2026), Verwaltungsgebiete 1 : 2 500 000 (VG2500), Datenlizenz Deutschland – Namensnennung – Version 2.0 (`dl-de/by-2-0`, Lizenztext: https://www.govdata.de/dl-de/by-2-0)**, Datenquellen siehe geodatenzentrum.de. Daten verändert (vereinfacht, zusammengesetzt); der Vermerk „© GeoBasis-DE / BKG (2026) dl-de/by-2-0 (Daten verändert)“ steht im Spiel unter jeder Karte und in der Auswahl.
  - Staaten, Meere, Flüsse, Seen und Orte außerhalb Deutschlands: **Natural Earth** (Public Domain), Maßstab 1 : 10 000 000. Orte und Koordinaten in Bayern: **Wikidata** (CC0).
  - **Nicht verwendet:** GISCO/NUTS (nicht kommerzielle Lizenz). Der Lech ist als Schemalinie durch Orte am Fluss gezeichnet, ebenso die Elbmündung; Gebirge sind Marken, keine Flächen.
  - Im Spiel steht der Quellenhinweis auf dem Auswahlbildschirm; diese Namensnennung muss erhalten bleiben, wenn die Karten ersetzt werden.
- **Prüfstrategie:** Aufgaben sind reine Funktionen von (Fertigkeit, Stufe, Art, Zufallszahl) und werden aus Art + Bauplan `{s, lv}` wieder aufgebaut. Der **unabhängige Prüfer** `tests/lib/atlas-props.js` benutzt **eigene Faktentabellen (nach Namen, getrennt getippt), eigene Pfadauswertung, eigenen Punkt-im-Polygon-Test,
  eigene Nachbarschaft über gemeinsame Eckpunkte, eigene Winkelrechnung**, beantwortet jede der 59 Aufgabenarten neu, bewertet jede Antwortmöglichkeit einzeln als wahr/falsch und verlangt genau eine wahre, gleich der gespeicherten. Dazu Kartenfakten (30 Städte im richtigen Bezirk, Regierungssitze,
  Hauptstädte im Land, Längen-/Breitengrade, Nachbarschaft der Bezirke, Länder und Staaten, Flussnähe, Meeresmarken auf Wasser, Tabellenvergleich Erzeuger gegen Prüfer). `node tests/lint-atlas.js [n]` (auch allein; Standard 200 je Stufe) gibt die Tabelle aus: gemessen **je Fertigkeit 960 bis 1600 Aufgaben,
  Spearman 1,0 (Grenze 0,75), kein Rückgang, Spanne 3,2 bis 7,2 (Grenze 3), ≥ 61 verschiedene Aufgaben je Stufe**. Gegenproben: 10 eingebaute Tabellenfehler (falscher Bezirk, Nachbarland, Regierungssitz, Hauptstadt, Mündung, Zugspitze …) werden alle gefunden. Grammatik (Schweiz, Niederlande, Saarland, Ozeane) läuft über `A.gram`.
- **Einbindung:** Insel `sach4` (3D: kleiner **Wegweiser** mit drei Schildern und Kompassscheibe, ein Mesh ohne Bewegung; Test „[frei]“ prüft Grundfläche und Eckpunkte); Abzeichen **Kartenmeister** (alle fünf Fertigkeiten je ≥ 5 Aufgaben; die Prüfgrenze 20 bis 60 in `tests/suites/sammeln.js` bleibt, jetzt 41 Abzeichen, mit Fahrrad-Profi 42 und Englisch-Profi 43).
  Missionen, Sammelkarten, „Lernrunde starten“ und Elternbereich kennen die Fertigkeiten über `K.registerSkills`. CSS-Klassen beginnen mit `at-`. `sw.js` bleibt auf `lernwelt-v24` (Dateiliste kommt aus `index.html`).
- **Tests:** Jobs `atlas-logik`, `atlas-spielen`, `atlas-layout`, dazu `k4-welt` (Suite `klasse4`, `tests/suites/atlas.js`): Quelltext, Anmeldung (keine doppelten Schlüssel), Eigenschaftstests mit unabhängigem Prüfer, Gegenproben, Treffer-Logik aller Gebiete,
  Durchspielen aller 59 Aufgabenarten (richtig / Tipp / Lösung / Fehler gemerkt), echte Mausklicks auf Karte und Plan, Ersatzregel, Beruhigungszeit, Anfang oben, Wiederholung, Runde, Zeitlimit, 2D/3D-Insel, Layout in sieben Größen. Bilder zum Ansehen: `ATLAS_SHOTS=<Ordner> node tests/smoke.js --suite=klasse4 --job=atlas-layout`.
- **Bekannte Grenzen / nicht geprüft:**
  - Nur in Chromium (Playwright) geprüft; **kein echtes Safari/WebKit, kein iPad/iPhone**, keine Sprachausgabe gehört; Zeigerereignisse wurden nachgebaut.
  - Die Karten sind stark vereinfacht (Schulatlas-Niveau); Gebiete unter etwa 12 px Innenradius sind nur mit Hof oder als Auswahl abgefragt. Kleine Länder werden auf kleinen Bildschirmen (z. B. 667×320) deshalb als Auswahl gefragt.
  - Die Fakten stammen aus amtlichen Quellen (Regierung von Oberbayern und die übrigen Regierungen, Landesportale, BKG, Natural Earth) und wurden von Hand gegengeprüft, nicht von einer Lehrkraft; das Faktenblatt mit Quellen liegt nur außerhalb des Repositorys. Eine Lehrkraft sollte Stichproben lesen.

### 🚲 Fahrrad-Profi in Klasse 4 (Insel „Forscher-Labor“, `sach4`; `js/games/klasse4/rad-daten.js`, `rad-solver.js`, `rad-svg.js`, `rad-tasks.js`, `fahrrad-profi.js`, `css/k4-rad.css`, `js/world3d/islands/sach4.js`)

Lernspiel `fahrrad-profi` (Klasse 4, `adaptive:'k4'`, 8 Stufen, 8 Aufgaben je Runde, ohne Demo). Thema: Verkehrs- und Mobilitätserziehung, Radfahrausbildung Klasse 4 Bayern, **nur die Theorie als Spiel** (das Radfahren selbst lernt das Kind auf dem Rad mit Schule und Polizei; das sagt auch der Hinweis in der Auswahl).
Sechs Fertigkeiten (Schlüssel `fr…`, je 8 Stufen): 🛑 `frzeichen` Verkehrszeichen (22 selbst gezeichnete Zeichen: benennen, finden, Gruppe, Bedeutung), 🚦 `frvorfahrt` Vorfahrt („Wer darf zuerst?“, „In welcher Reihenfolge?“ an Kreuzungen mit Zeichen und Ampel),
↪️ `frabbiegen` Abbiegen (Handzeichen, Umsehen, Einordnen, Linksabbiegen und Gegenverkehr, Rechtsabbiegen und Fußgänger), 🔧 `frrad` verkehrssicheres Rad (Licht, Bremsen, Klingel, Rückstrahler, „Was fehlt am Rad?“ als Bild), 📘 `frregeln` Regeln im Verkehr (Gehweg, Radweg, Ampel, Zebrastreifen, Abstand, Handy), 🏁 `frszene` Fahrradprüfung (Alltagslagen und Kreuzungen im „Ernstfall“).

- **Bedienung (nur Antippen):** Antwort wählen oder **Fahrzeug im Kreuzungsbild antippen** („Wer fährt zuerst?“; bei „Reihenfolge“ nacheinander, die Nummern erscheinen am Fahrzeug). Zu jedem Fahrzeug gibt es zusätzlich einen **Buchstabenknopf ≥ 44 px** (Ersatz: die Tippflächen im Bild messen auf kleinen Querformaten nur etwa 31 bis 41 px).
  Fehler 1 → Tipp „So geht’s“ (verrät nichts), Fehler 2 → „Die Lösung“ mit Begründung + „Weiter“; Fehlaufgaben kommen morgen wieder; `K.settle` gegen Doppeltippen; neue Aufgabe beginnt oben.
- **Kreuzungen:** Szenen werden aus Straßen, Schildern (Zeichen 205, 206, 306), Ampeln, Fahrzeugen (Auto, Fahrrad, Lkw), Richtungen und Fußgängern gewürfelt (25 Szenenarten, `D.RECIPES`). Die Antwort kommt **nie vom Erzeuger**, sondern vom **Vorfahrts-Löser** `rad-solver.js` (Wege als Linienzüge, Abstand unter 0,22 = kreuzen sich; Rangfolge Zeichen 306 vor ohne Schild vor 205/206, rechts vor links, Linksabbieger wartet auf Entgegenkommende, Rot wartet auf Grün, Abbiegende warten auf Fußgänger).
  **Nicht eindeutige Szenen werden verworfen**: Wartekette (A wartet auf B, B auf C: dann müsste A auch auf C warten, und „Auf wen musst du warten?“ hätte zwei vertretbare Antworten; der Prüfer rechnet die Umwege mit einer eigenen Hülle nach), Patt (Kreis), zwei Wartepflichtige nebeneinander, zwei Linksabbieger gegenüber, Linksabbieger gegen Rechtsabbieger gegenüber, Ampel mit zwei Roten ohne Grün. „Zuerst“ und „Reihenfolge“ müssen genau eine Lösung haben.
- **Schwierigkeit:** je Aufgabe eine Kennzahl (Zeichen: `0,8·Bekanntheit + Frageart + 0,4·Verwechslungsgefahr`; Szene: `0,8·Beteiligte + 0,5·Konflikte + 0,6·Abbieger + Schildterm + Reihenfolge + Fußgänger`; Fahrrad: fehlende Teile; handgeschriebene Aufgaben nach Rang einer Punktzahl in acht gleich große Stufen). Gemessen (je Fertigkeit 3200 Aufgaben): Spearman 0,93 bis 1,0 (Grenze 0,75), größter Rückgang 0,8 (Vorfahrt; Grenze 1), Spanne 3,2 bis 4,9 (Grenze 3).
  **Wiederholungen:** Handaufgaben werden auch aus den Nachbarstufen gezogen (die der eigenen Stufe achtfach gewichtet, mindestens ein Fünftel aller Aufgaben der Fertigkeit), die zuletzt gezogenen bleiben draußen, und jede Aufgabe (Art, Frage, Bild, Antwort), die in den letzten vier schon vorkam, wird bis zu achtmal neu gewürfelt. In einer Runde mit 8 Aufgaben kamen vorher bei Regeln und Rad etwa 4 doppelt vor, jetzt höchstens 7 bis 14 % (Prüfung in der Suite: höchstens 20 %), bei den Regeln mit dem größeren Vorrat etwa 2 % (Prüfung: höchstens 6 %).
- **Inhalt – Rechtssicherheit:** **jede Regel ist durch zwei unabhängige Quellen belegt** (Wortlaut StVO/StVZO plus ADAC, Verkehrswacht, Polizei, Kultusministerium; 34 Fakten, 34 Quellen in `rad-daten.js`, `lintFacts` und die Suite prüfen „mindestens zwei, davon eine Rechtsquelle“). **Helm: „für Kinder dringend empfohlen, keine Pflicht“.**
  Weggelassen (nicht doppelt belegbar oder strittig): Grünpfeil, Kopfhörer als gesetzliches Verbot (nur „Warnsignale hören“), Linksabbieger gegen entgegenkommenden Rechtsabbieger und zwei Linksabbieger (beides ist in § 9 Abs. 4 StVO geregelt, kommt aber in den Merkblättern für Kinder nicht vor und bleibt deshalb bewusst draußen, nicht weil es unklar wäre), Reihenfolge Handzeichen/Einordnen, Tempo in der Fahrradstraße, Anhängen. „Zeichen 250: das Rad darf geschoben werden“ steht dagegen im Spiel und ist doppelt belegt (Anlage 2 StVO, ADAC „Durchfahrt verboten“, Fakt `verbot250`). Das Licht stützt sich auf § 17 StVO und § 67 StVZO (nicht auf § 66a StVZO, der für Fahrräder nicht gilt). Das Faktenblatt mit allen Quellen liegt nur außerhalb des Repositorys.
- **Bilder:** alle 22 Verkehrszeichen und alle Szenen sind **selbst gezeichnetes SVG** (`rad-svg.js`), **keine Bilddatei und kein Original kopiert**; der Test verbietet `<image>`, `href` und `data:image` in den Zeichnungen. Zeichen sind paarweise verschieden gezeichnet. Die Bedeutungstexte sind so formuliert, dass kein Ablenker auch zum gezeigten Zeichen passt (101: „… eine Gefahr, für die es kein eigenes Zeichen gibt“, 254: „… andere Fahrzeuge schon“); die Autotür im Bild sitzt auf der Fahrbahnseite des geparkten Autos.
- **Inhalt in Zahlen:** 22 Zeichen, 118 handgeschriebene Aufgaben (Regeln 57, Abbiegen 25, Rad 25, Prüfung 11), erzeugte Arten: Zeichen 4 (benennen, finden, Gruppe, Bedeutung), Vorfahrt 10 Szenenarten, Abbiegen 7 Szenenarten + Handzeichen, Prüfung 8 Szenenarten, Rad 2 (ein und zwei fehlende Teile).
- **Prüfstrategie:** Aufgaben sind reine Funktionen von (Fertigkeit, Stufe, Art, Zufallszahl) und werden aus Art + Bauplan wieder aufgebaut. Der **unabhängige Prüfer** `tests/lib/rad-props.js` rechnet **anders als der Löser**: ein **Zellenmodell** der Kreuzung (fünf Zellen, jede Bewegung belegt feste Zellen, von Hand notiert) statt Geometrie und eine **Vorrangtabelle** (Rangklassen, Lage der Arme als Differenz)
  statt Programmzweigen; dazu eigene Tabellen für Zeichennamen, Gruppen (Nummernkreis), Bedeutungen und die richtige Antwort jeder Handaufgabe. Er liest nur Frage, Antworttext und Bild (Markup), wertet jede Antwort einzeln als wahr/falsch (genau eine muss wahr sein), prüft Bild gegen Szene (Fahrzeuge, Schilder, Ampeln, Fußgänger, Tippflächen), rechnet das Schwierigkeitsmaß nach und verlangt: Tipp verrät nichts, Helm nie als Pflicht, zwei Quellen je Regel.
  `node tests/lint-rad.js [n]` gibt die Tabelle aus (14 400 Aufgaben bei n = 300 ohne Befund). Gegenproben in der Suite: **22 eingebaute Fehler** (falsche Handantwort ×3, vertauschter Zeichenname, falsche Gruppe, Fakt mit einer Quelle, Helm als Pflicht, Löser mit Linksverkehr, vertauschte Antwort im Erzeuger, fehlende Teile und Schilder im Bild, spiegelverkehrtes Handzeichen, Grünpfeil im Text, Wartekette ohne Umweg-Prüfung, zu allgemeine Zeichenbedeutungen 101 und 254, „nie Vorrang“ im Tipp, falsche Quelle § 66a StVZO, „schieben“ ohne Fakt, Autotür auf der falschen Seite, unplausibler Füller) werden alle gefunden; dazu 11 bekannte Kreuzungsfälle gegen den Löser.
  Die Prüfung fand echte Fehler: die Reflektoren („seite“) wurden im Bild nicht gezeichnet (Frage „Was fehlt?“ nicht beantwortbar), Erklärungen bei vier Fahrzeugen waren zu lang, Tipps nannten das Schlüsselwort („Fußgänger“), ein Satz mit falscher Beugung („den entgegenkommenden Auto“).
- **Einbindung:** Insel `sach4` (3D: kleines **Radweg-Schild mit Fahrrad**, ein Mesh ohne Bewegung bei (−1,9 | 3,3); Test „[frei]“ prüft Grundfläche und Eckpunkte gegen alle anderen Wahrzeichen inkl. Wegweiser); Abzeichen **Fahrrad-Profi** (alle sechs Fertigkeiten je ≥ 5 Aufgaben; jetzt 42 Abzeichen, Grenze 20 bis 60 in `tests/suites/sammeln.js` bleibt, Erreichbarkeitsfall `radprofi` ergänzt).
  Missionen, Sammelkarten, „Lernrunde starten“ und Elternbereich kennen die Fertigkeiten über `K.registerSkills`. CSS-Klassen beginnen mit `fr-`. `sw.js` bleibt auf `lernwelt-v24`.
- **Tests:** Jobs `rad-logik`, `rad-spielen`, `rad-layout`, dazu `k4-welt` (Suite `klasse4`, `tests/suites/rad.js`): Quelltext, Anmeldung (keine doppelten Schlüssel), Eigenschaftstests, Gegenproben, Durchspielen jeder Aufgabenart (richtig / Tipp / Lösung / Fehler gemerkt), echte Mausklicks auf die Fahrzeuge, Beruhigungszeit, Anfang oben, Wiederholung, Runde, Zeitlimit, 2D/3D-Insel, Layout in sieben Größen.
  Bilder zum Ansehen: `RAD_SHOTS=<Ordner> node tests/smoke.js --suite=klasse4 --job=rad-layout`.
- **Bekannte Grenzen / nicht geprüft:**
  - Nur in Chromium (Playwright) geprüft; **kein echtes Safari/WebKit, kein iPad/iPhone**, keine Sprachausgabe gehört; Zeigerereignisse wurden nachgebaut.
  - **Tippflächen der Fahrzeuge im Bild sind auf kleinen Querformaten kleiner als 44 px** (gemessen 31 px bei 667×320, 34 px bei 844×340, 41 px bei 844×390); die Buchstabenknöpfe unter der Frage sind der gleichwertige Ersatz.
  - Die Rechtslage wurde aus Wortlaut und Merkblättern gelesen, nicht von einer Lehrkraft oder Verkehrserzieherin geprüft; Stand StVO 30.1.2026, StVZO 10.6.2024 (gelesen über einen Spiegel der Gesetze, die amtliche Seite war nicht erreichbar). Das Spiel ist **Übung, kein Ersatz für die Radfahrausbildung** und für keine Prüfung amtlich anerkannt. Eine Lehrkraft sollte Stichproben lesen.
  - Die Zeichen sind vereinfacht und nach Beschreibung selbst gezeichnet (Form und Farbe stimmen, Feinheiten wie der genaue Strich weichen ab); Linksverkehr, Kreisverkehr, Vorfahrt an Bahnübergängen, Radwege an Kreuzungen und Grünpfeil kommen nicht vor.

### 💬 English Corner in Klasse 4 (eigene Insel `englisch4`; `js/games/klasse4/en-daten.js`, `en-tasks.js`, `english.js`, `css/k4-english.css`, `js/world3d/islands/englisch.js`, Sprachausgabe in `js/core/speech.js`)

Lernspiel `english` („English“, 💬, Klasse 4, `adaptive:'k4'`, 8 Stufen, 8 Aufgaben je Runde, ohne Demo) auf der neuen sechsten Klasse-4-Insel **English Corner** (`englisch4`, rot). Grundlage ist der **LehrplanPLUS Bayern, Fachlehrplan Englisch Jahrgangsstufe 3/4** (ISB; Themen Freunde und Familie, Schule, Freizeit und Feste, Einkaufen; Sprachhandlungen wie begrüßen, vorstellen, nach dem Befinden und der Uhrzeit fragen, bitten und danken; Schreiben nur als Abschreiben und Auswählen, darum alles durch Antippen).
Sechs Fertigkeiten (Schlüssel `en…`, je 8 Stufen): 🔤 `enwort` Wörter (Bild ↔ Wort, englisch ↔ deutsch, „Welches Wort passt nicht?“, Schreibung wählen, Wort aus Buchstaben), 👂 `enhoer` Hören (Wort, Zahl, Satz, Uhrzeit, kurzes Diktat zum Antippen), 🧩 `ensatz` Sätze (am/is/are, have got, -s, can, don’t/doesn’t, Fragen, there is/are, a/an, Mehrzahl, some/any, much/many, in/on/at, his/her/their, Wörter zum Satz ordnen, „Welcher Satz ist richtig?“),
💬 `endialog` Dialoge (passende Antwort auf eine Frage, Alltagssituationen), 🕒 `enzahl` Zahlen und Zeit (Zahlen schreiben und lesen, Rechnen, Uhr lesen und wählen, Ordnungszahlen, Zahlenfolgen, Datum), 📖 `enlesen` Lesen (kurze Texte mit Fragen, richtig/falsch, Rätsel „Wer bin ich?“).

- **Eine Varietät: britisches Englisch** (colour, Mum, have got, football, grey, favourite, autumn, half past two). Amerikanische Formen kommen nie vor, auch nicht als falsche Antwort. Der Hunspell-Vergleich bestätigt es: en_GB kennt alle Texte, en_US kennt genau die britischen Schreibungen nicht.
- **Hören ohne Aufnahmen:** nur die **englische Stimme des Geräts** (`LT.speech.sayEn`, bevorzugt en-GB, Spaßstimmen der Apple-Geräte ausgeschlossen, nie die deutsche Stimme für englischen Text, nie Aufnahmen). Gesprochen wird **nur nach einem Tipp auf ▶ oder 🐢** (iOS verlangt eine Nutzeraktion), nie von selbst; nach dem ersten Fehler wird einmal langsam wiederholt.
  **Fehlt jede englische Stimme oder ist das Vorlesen ausgeschaltet**, wird jede Hör-Aufgabe automatisch zur **Leseaufgabe** (gleiche Frage, geschriebene Wörter, Uhren als Bild) mit klarem Hinweis; es gibt keinen Absturz und keine stumme Aufgabe. Elternhinweis: unter iPad/iPhone Einstellungen > Bedienungshilfen > Gesprochene Inhalte > Stimmen lassen sich englische Stimmen laden.
- **Genau eine richtige Antwort:** Wortschatz, Sätze, Dialoge, Texte und Rätsel sind **von Hand geschrieben** (Zahlen im Test: siehe unten). Gleichklänge (two/to/too, hear/here …), mehrdeutige Wörter (orange, can, light …), Synonyme als Ablenker und übersetzungsmehrdeutige Wörter sind ausgeschlossen. Bei Lückensätzen prüft eine **unabhängige Regelprüfung** (`tests/lib/en-regeln.js`, eigene Wortliste, eigene Beugung und Satzanalyse), dass **genau eine** Möglichkeit grammatisch ist; bei „Wörter ordnen“ ist bis 6 Wörter jede Anordnung durchprobiert (`validOrders`), darüber sucht eine eigene Grammatik nach gültigen Umstellungen: es gibt genau einen gültigen Satz.
- **Umfang und Untergrenzen:** 486 Wörter, 70 Sätze zum Ordnen (Stufe 7: 6 bis 7 Wörter, Stufe 8: ab 8), 39 Fragen, 29 Situationen, 22 Texte (8 davon mit 50 bis 80 Wörtern und Fragen über zwei Textstellen), 37 handgeschriebene Rätsel. Auf Stufe 3 und 4 nur noch Zahlen ab 11, ab Stufe 4 kein „Wort zum Bild“, ab Stufe 5 keine Tierlaute und nur ähnlich klingende Antworten im Gespräch. Bei „Was bedeutet …?“ erscheint das Bild erst nach dem Lösen.
- **Didaktik:** Fehler 1 → Tipp „So geht’s“ (verrät die Lösung nicht), Fehler 2 → „Die Lösung“ mit kurzer Regel oder Übersetzung + „Weiter“; Fehlaufgaben kommen morgen wieder; nach der Lösung lässt sich die Aussprache anhören (nur mit Stimme); `K.settle` gegen Doppeltippen; neue Aufgabe beginnt oben. Fachwörter wie im bayerischen Lehrbuch (Mehrzahl, Grundform, Uhrzeit). Alle App-Texte deutsch mit richtigen Umlauten, alle Aufgaben stehen als Text auf dem Schirm.
- **Start:** nach Alter wie in den anderen Spielen (9 und 10 Jahre: Stufe 3), unter 9 Jahren Stufe 1; das Können in anderen Fächern zählt nicht mit (`K.ENGLISH`); der schnelle Start (+2 Stufen nach 3 richtigen in Folge, in den ersten 5 Aufgaben) hebt ein starkes Kind rasch an.
- **Schwierigkeit:** je Aufgabe eine Kennzahl (Wortstufe, Länge, Verwechslungsgefahr, Zahl der Wörter/Hinweise, Zahlengröße, Uhrzeitart …; je Fertigkeit ein Maßstab, damit die Spanne vergleichbar ist). Gefordert und gemessen: Spearman ≥ 0,75, kein Rückgang > 1 zwischen Nachbarstufen, Spanne ≥ 2,5 (Ergebnis: siehe Tests).
- **Stufen 6 bis 8 sind „Zusatz“:** Ordnungszahlen und Datum bis 31, Zahlen über 20, Malnehmen auf Englisch, Present Progressive, some/any, much/many, doesn’t/don’t und Uhrzeit in Fünf-Minuten-Schritten stehen **nicht** im Fachlehrplan 3/4 (ISB, Prüfbefund M1). Der Elterntext kennzeichnet die Stufen 6 bis 8 ausdrücklich als „Zusatz über den Lehrplan hinaus“ (Test in `english-logik`); der Pflichtstoff steht in den Stufen 1 bis 5.
- **Korrekturen nach der unabhängigen Prüfung** (jede mit Gegenprobe: der unabhängige Prüfer muss den alten Fehler **selbst** finden, `english-logik`; der alte Erzeuger fällt am neuen Prüfer durch):
  *Grammatik:* „My sister is born in July“ ersetzt (be born steht in der Vergangenheit; Prüfer verbietet `is/am/are born`), kein „is liking“ mehr (Zustandsverb `like` in der Verlaufsform ausgeschlossen: `ED.LEX.stative`), bei „We have got __ …“ nur noch Wörter ohne Portionslesart (`money, snow, rain`; „a milk“ wäre „eine Portion“), Pronomen nur noch bei Tieren mit unbekanntem Geschlecht (bird, mouse, frog statt dog/cat), Possessiv mit **Bezug in der Frage** („Gemeint ist Tom.“, sonst gibt es mehrere Lesarten).
  *Dialoge:* zweite vertretbare Antworten werden nie zusammen angeboten (`ED.QA_CONFLICT`: „Thank you!“ ↔ „That is all right.“, Geburtstag ↔ Wochentag, Herkunft ↔ Wohnort, „Is it a dog?“ ↔ „Yes, he/she is.“); überschneidende Sprechhandlungen (grüßen, vorstellen, willkommen heißen, nach dem Befinden fragen: `ED.ACT_CLUSTER`) stehen nie zusammen, die Situation heißt jetzt „Du heißt einen Gast in deiner Schule willkommen.“
  *Wörter und Rätsel:* „Welches Wort passt nicht?“ mischt Haus, Schule und Stadt nie untereinander (`ED.ODD_OVERLAP`), „gehen“ und „zu Fuß gehen“ bieten go und walk nie zusammen an, Rätsel: Pferd, Hund, Katze (Bauernhof) und Affe (Beine) sind `null` = unklar und bei dem betreffenden Hinweis nie Option; 👅 Zunge und 👄 Mund stehen nie zusammen in der Auswahl; „zee“ ist kein Falschplural mehr.
  *Stil:* britisch „I have a shower“, „I have a party on my birthday“, „Have you got a pen?“, „What does the dad do?“; keine Unsinnssätze mehr („my grandma is nine years old“, „There are four buses in my bag“; `ED.LEX.adults`, `big`, `abstract`; Prüfer `absurd`). Der Lint (`tests/lint-english.js`) sucht solche Wendungen in allen Texten.
  *Gemerkte Fehlaufgaben:* jede Aufgabe trägt in `p.dv` den Stand von Daten und Erzeugern (`E.dataVersion`, Prüfsumme über `en-daten.js` und eine Erzeuger-Revision `GEN_REV`); eine Fehlaufgabe von gestern wird nur wiederholt, wenn der Stand derselbe ist oder in `STILL_GOOD` steht (frühere Stände, deren Aufgaben weiter stimmen; Beispiele in `tests/lib/en-altstaende.json`). Sonst wird sie vergessen, eine neue Aufgabe tritt an ihre Stelle (ein inzwischen korrigierter Text wird nicht noch einmal abgespielt; Integration N1) und zählt für die Mission „Auffrischer“.
  *Bewusst nicht geändert:* die falschen Antworten „some bike“, „There is“ + Mehrzahl und „He don’t“ bleiben als Ablenker (sie sind der Lerngegenstand, standardsprachlich falsch); jüngere Emojis (🪟 🪑 🧈 🧢 🦘 🛹) rendern auf sehr alten iOS-Versionen eventuell nicht (Unicode 11 bis 13; auf einem Gerät nicht geprüft).
- **Quellen und Faktenblatt:** Lehrplan (ISB Bayern, Fachlehrplan Englisch 3/4, Stand der Abfrage 15.12.2026; der verbindliche Wortschatz selbst war im Netz nicht abrufbar, darum ist der Wortschatz eine Auswahl nach den Themen des Lehrplans, nicht dessen Liste), Wörterbuch Hunspell en_GB/en_US (npm `dictionary-en-gb`, `dictionary-en`), britische Zahl-, Uhr- und Datumsformen („the third of May“, „quarter to five“). Eine feste Grammatikliste nennt der Lehrplan nicht; die Satzmuster sind eine **behutsame Auswahl** (Present Progressive nur als Vorgriff auf Klasse 5). Das Faktenblatt liegt außerhalb des Repositorys. Eigene Texte und Bilder (Emojis und eine selbst gezeichnete SVG-Uhr), keine Lehrwerkstexte, keine Marken.
- **Einbindung:** Insel `englisch4` (2D automatisch; 3D: **Telefonzelle**, **Uhrturm** mit Zifferblatt „drei Uhr“, **Briefkasten**, drei Buchstabenwürfel ABC, Bank, Laterne; kein Text im Bild, zusammengeführte Meshes, keine eigene Bewegung); Abzeichen **Englisch-Profi** (💬, alle sechs Fertigkeiten je ≥ 5 Aufgaben; jetzt 43 Abzeichen, Grenze 20 bis 60 bleibt, Erreichbarkeitsfall `englisch` in `tests/suites/sammeln.js`).
  Missionen, Sammelkarten, „Lernrunde starten“ und Elternbereich kennen die Fertigkeiten über `K.registerSkills` (Zustand nur in `profile.k4`, kein neuer `LT.store`-Schlüssel). CSS-Klassen beginnen mit `en-`. `sw.js` bleibt auf `lernwelt-v24` (die Dateiliste kommt aus `index.html`).
- **Tests:** Jobs `english-logik`, `english-spielen`, `english-layout`, dazu `k4-welt` (Suite `klasse4`, `tests/suites/english.js`); Daten und Aufgaben ohne Browser: `EN_DICT=<Ordner mit en_GB/en_US> node tests/lint-english.js [n]` (Hunspell wird übersprungen, wenn Wörterbücher fehlen).
  Inhalt: Quelltext, Datenprüfung mit Hunspell, Anmeldung (keine doppelten Schlüssel), Eigenschaftstests im Browser mit dem unabhängigen Prüfer in Node (beide Modi), Gegenproben (eingebaute Fehler in Daten und Aufgaben werden gefunden; zusätzlich 12 Datenrückfälle und 22 Aufgabenrückfälle zu den Prüfbefunden, dazu 6 richtige Gegenstücke, die der Prüfer NICHT beanstanden darf), Durchspielen jeder Aufgabenart (richtig / Tipp / Lösung / Fehler gemerkt), Hören mit simulierter Stimme (▶ spricht nur nach dem Tippen) und ohne Stimme (Leseaufgaben mit Hinweis), echte Mausklicks, Beruhigungszeit, Anfang oben, Wiederholung, Runde, Zeitlimit, 2D/3D-Insel, Layout in sieben Größen.
  Bilder zum Ansehen: `EN_SHOTS=<Ordner> node tests/smoke.js --suite=klasse4 --job=english-layout`.
- **Bekannte Grenzen / nicht geprüft:**
  - Nur in Chromium (Playwright) geprüft; **kein echtes Safari/WebKit, kein iPad/iPhone**. **Die englische Stimme wurde nie gehört**: im Test steht nur eine simulierte Stimme (`LT.speech._enTest`) bereit, ob ein Gerät eine en-GB-Stimme hat und wie sie klingt, ist offen. Auf iOS ist `speechSynthesis` nach einem Tipp erlaubt; die Wartezeiten und das Verhalten bei Unterbrechungen sind nicht am Gerät erprobt.
  - Aussprache wird nicht bewertet (kein Mikrofon); Lautschrift gibt es nicht. Schreiben bleibt Antippen (Lehrplan: Abschreiben, Auswählen).
  - Der Wortschatz ist eine Auswahl von rund 490 Wörtern, **nicht die amtliche Wortliste**; eine Lehrkraft sollte Stichproben lesen (Wortwahl, Übersetzung, Stufenzuordnung). Es gibt nur 22 Lesetexte; die Vielfalt in „Lesen“ ist begrenzt (je Stufe 1 bis 4 rund 30 verschiedene Aufgaben, danach durch Rätsel mehr).
  - Die Regelprüfung kennt nur die im Spiel benutzten Satzmuster; sie beweist die Eindeutigkeit **für diese Muster**, nicht für beliebiges Englisch.

### 📖 Lesen lernen im Elternbereich und Sofortpaket AP-S (`js/data/lesen-daten.js`, `js/app.js` `renderLesen`, `css/lesen.css`, Konzept: `docs/LESEN-LERNEN-KONZEPT.md`)

- **Neuer Elternbereich-Tab „📖 Lesen lernen“** (zum Lesen für Erwachsene, nichts wird vorgelesen, kein Lernstand, kein neues Speicherfeld): Leitfaden in acht kurzen Karten (die erste: „Mein Kind kennt Buchstaben, kann sie aber nicht verbinden“), **Lesekarten** ohne Wertung, „Was die App nicht kann“ und „Wann nachfragen?“. Die Texte stehen als reine Daten in `LT.lesenDaten`.
- **Lesekarten:** eine Karte pro Bildschirm mit großen Zurück-/Weiter-Tasten (Silben ma mo mi la lo li sa so si, Wörter Mama Oma Lama Limo Sofa), Schrift Andika, Umschalter **GROSS / wie im Buch**. Standard: nur Schrift. „Ton: an“ spielt beim Antippen nur die vorhandene Aufnahme genau dieses Textes ab (nie die Gerätestimme). Der Zustand lebt nur in der Sitzung.
- **ABC-Entdecker Stufe 6 (Silben bauen), Knobel-Aufgabe** (ab der vierten Aufgabe nach drei Treffern in Folge): Flo spielt nichts mehr vorab, auch nicht die Einzellaute. Die Buchstabenkarten stehen schon zusammengerückt, das Kind liest die Silbe selbst (Karten bleiben antippbar: Laut auf Antippen), wählt danach, und Flo löst auf („Mmmaaa. Ma.“).
- **Erstes Lesen Stufe 1:** drei Bilder statt zwei.
- `sw.js`: Cache `lernwelt-v24`. Tests: `tests/suites/lesen.js` (Jobs `lesen-eltern` und `lesen-layout` in `layout`, `lesen-buchstaben` und `lesen-erstes` in `games`).

### 🔊 Audio-Schicht und Hörprobe der Lese-Treppe (AP4: `js/core/laut.js`, `js/data/lesen-audio.js`, `js/core/hoerprobe.js`, `css/hoerprobe.css`, `tools/laut-bestand.js`)

- **`LT.laut`** spielt Laute, Silben, Teilverbindungen und gedehnte Wörter **nur** aus den vorhandenen Aufnahmen (nie die Gerätestimme, nichts wird zusammengesetzt, kein Tempo-Parameter). Fehlt ein Clip oder darf er nicht gespielt werden, liefert `play()` `false` und es bleibt still. Zuordnung Item → Clip-Texte, Pegelkorrektur (dB, Web-Audio-Verstärker, z. B. „Ssss.“ +13 dB) und Prüfstatus stehen in `js/data/lesen-audio.js`. **Sperrliste:** „falsch“ (auch „gesperrt“) wird nie gespielt; „unsauber“ und „ungeprueft“ nur, wenn `LT.laut.config` es erlaubt (Standard: nur „geprueft“).
- **Hörprobe der Laut-Aufnahmen** (Elternbereich → Lesen lernen → Karte „Hörprobe“): **alle** 282 vorhandenen Kandidaten-Clips (Laute, Silben auch mit f w r sch, Teilverbindungen auch mit Dauerlauten, gedehnte Wörter der Stufe 1b und der Hilfe H3 ab 5a, weitere Schreibweisen wie „Mm“ oder „Ommm“), blockweise nach Wichtigkeit (zuerst die ersten vier Stufen, Blöcke B1 bis B5), **jeder Clip in zwei Durchgängen** (5.5). Die Blindprobe ist blind: Während der Wahl steht weder ein Blockname noch ein Text oder ein verratendes Attribut auf der Seite (nur „Clip x von y“), und die Reihenfolge ist je Block gemischt (ohne Zufall, `LT.lesenAudio.helfer.mischen`), so dass nie zwei Formen desselben Items hintereinander kommen. Erst das Aufdecken zeigt Block und Lösung. „Dieser Block“ verrät naturgemäß die Auswahl; für die Blindprobe ist „Weiter hören“ gedacht: Der Knopf spielt zuerst **beide Durchgänge der Blöcke B1 bis B5** (102 Clips, die Stufen 1 bis 4b werden damit frei) und danach die übrigen Blöcke; „Nur die ersten vier Stufen (102 Clips, etwa 50 Minuten)“ hört nur diese Blöcke. Die Karte und die Startseite nennen die Zeit bis zur Freigabe der ersten vier Stufen (etwa 50 Minuten) und die Gesamtzeit (etwa 2,5 Stunden); gerechnet wird mit 15 Sekunden je Urteil (102 × 2 × 15 s = 51 min, 282 × 2 × 15 s = 141 min), `SEK_JE_CLIP` in `hoerprobe.js`. Die Blöcke B4 und B5 heißen „Stufe 4, erster Teil“ und „Stufe 4, zweiter Teil“ (Elterntexte zeigen nie die internen Kennungen 4a/4b). Ein Fehltipp lässt sich zurücknehmen: „‹ Vorheriger“ und ein neues Urteil ersetzen das Urteil genau dieses Eintrags der Folge (ein Clip steht dort im ersten und im zweiten Durchgang; wurde der Eintrag übersprungen, bleibt der ältere Durchgang erhalten, und „‹ Vorheriger“ springt über Einträge, die die Folge ausgelassen hat), und unter „Auffällige Clips“ verwirft „Neu beurteilen“ die Durchgänge eines Clips (dort stehen auch mehrfach gehörte, nie entschiedene Clips als „unentschieden“). Vier Antworten (Verwechslungen wie m/n, e/i, s/sch), bei „kritischen“ Clips (alle Laute, rückwärts gesprochene Silben, Silben mit e i o u, m n r s sch) möglichst nur nahe Verwechslungen. Urteil: richtig, unsauber, falsch, unsicher. Jede Antwort wird sofort im geräteweiten Eltern-Speicher (`lesenHoerprobe`, gehört zu keinem Kind, nicht im Konto-Abgleich) gespeichert. „Ergebnis sichern“ liefert den Stand als Text (kopieren, als Datei speichern, aus Text wiederherstellen; jeder Durchgang trägt einen Zeitstempel, so dass beim Wiederherstellen und Zusammenführen kein Durchgang verloren geht und keiner doppelt zählt).
- **Abweichung von Konzept 5.5 und AP4 („`tools/hoerprobe.html`“):** Die Prüfseite liegt im Elternbereich der App, nicht als eigene Datei in `tools/`. Gründe: Sie läuft so auf dem iPad (Dateien aus `tools/` sind dort nicht zu öffnen), nutzt denselben Ton-Weg wie die Lese-Treppe (`LT.laut`, Pegelausgleich, Sperrliste) und denselben Elternbereich, und sie speichert im geräteweiten Eltern-Speicher statt in einer Datei. Das Ergebnis wird wie verlangt als Text gesichert (Kopieren oder Datei), die Liste der abgelegten Ergebnisse kann von Hand in `LT.lesenAudio.STATUS` übernommen werden.
- **Schrift und Aufnahmen:** Die Clips hängen am Laut, nie an der Anzeigeform. Schlüssel wie `g:m`, `s:ma`, `w:oma` sind immer klein geschrieben. Ob die Lese-Treppe `MA`, `Ma` oder `ma` zeigt (Einstellung „Schrift“, Standard „Nur Großbuchstaben“), ändert weder den Clip-Bedarf einer Aufgabe noch die Liste der Hörprobe oder die Freigabe; `js/core/laut.js`, `js/core/hoerprobe.js` und `js/data/lesen-audio.js` kennen die Einstellung nicht (Eigenschaftstest „Nur Großbuchstaben: Clip-Schlüssel …“).
- **`node tools/laut-bestand.js`** (nur lesend, keine Aufnahme-Erzeugung): Bestandsliste aller Laut-, Silben-, Teilverbindungs-, Wort-, Quatschwort- und Satz-Texte mit Status, Lücken nach 5.2 als Arbeitsliste für AP10 (Teilverbindungen 15 von 35, gedehnte KV f w r 0 von 15, gedehnte VK 0 von 20, `Fu Wu Pu Hi He Bi Bu`), benötigte Clips je Stufe (Laute, Silben, Wörter, dazu gedehnte Verbindungen g, Teilverbindungen t, gedehnte Wörter gW, Fehllisten vollständig), wiederverwendbare Anleitungssätze (Wunschliste plus kurze Anleitungs- und Lobsätze aus `tests/voice-required.json`); `--pegel` misst Pegel (ffmpeg), `--json`, `--fehlt`, `--liste=…`. Die abgelegte Liste ist `docs/LAUT-BESTAND.txt` (neu erzeugen: `node tools/laut-bestand.js > docs/LAUT-BESTAND.txt`; ein Test prüft, dass sie aktuell ist). Die Hörprobe-Liste wird im Test gegen dieses Verzeichnis geprüft, nicht gegen die Zuordnung.
- `sw.js`: Cache `lernwelt-v25` (neue Dateien `css/hoerprobe.css`, `js/core/laut.js`, `js/core/hoerprobe.js`, `js/data/lesen-audio.js`).
- Tests: `tests/suites/laut.js` (Jobs `laut-daten` in `data`, `laut-unit` in `unit`, `hoerprobe-ablauf` und `hoerprobe-layout` in `layout`).

### 🪜 Flos Lese-Treppe (Meilenstein 1 = AP1 bis AP6: `js/games/lesen/`, `js/data/lesen-daten.js`, `css/lesen-treppe.css`; Konzept: `docs/LESEN-LERNEN-KONZEPT.md`)

**Für Eltern**

- **Wofür:** für Kinder, die Buchstaben kennen, sie aber noch nicht zu Silben verbinden können. Das Kind lernt in kleinen Stufen, Laute zusammenzuschieben und selbst laut zu lesen. Die Treppe auf der Startkarte ist das Fortschrittsbild: Flo steht auf der aktuellen Stufe, ein Geländer füllt sich, Podeste sind Zwischenstufen. Eine Sitzung dauert 8 bis 10 Minuten (höchstens 24 Aufgaben), höchstens **zwei Sitzungen je Tag und Gerät** („Das reicht für heute.“).
- **Schrift: nur Großbuchstaben.** Ihr Kind geht noch nicht zur Schule und kennt Buchstaben in Druckschrift. Deshalb zeigt die Lese-Treppe **nur GROSSBUCHSTABEN** (`MA`, `OMA`, `LAMA`), in allen Stufen, im Lese-Check, in den Lesekarten (Startkarte und Elternbereich) und in den Antworten, Karten und Knöpfen. In den Lernstufen „Vorschule“ und „Klasse 1“ gilt das immer (siehe „Nur Großbuchstaben in Vorschule und Klasse 1“): Das Auswahlfeld **„Schrift“** unter „📖 Lesen lernen“ bietet dort nur „Nur Großbuchstaben (Standard)“, ein früher gewähltes „Automatisch“ bleibt ohne Wirkung. Die Automatik (Stufe 1 `M m`, ab Stufe 2 erst `MA`, nach sicheren Kleinbuchstaben `Ma`, dann `ma`) ist im Code erhalten.
- **Finden:** Kachel 🪜 „Flos Lese-Treppe“ im **Buchstabenland**. Sie erscheint zusammen mit dem ABC-Entdecker (Flos Reise, Kapitel „Berge“), mit der Lernstufe „Klasse 1“ oder sofort mit Einstellungen → „Alles freischalten“. Im Elternbereich unter **„📖 Lesen lernen“** steht ganz oben die Karte „Flos Lese-Treppe für Ihr Kind“ (wo das Spiel steht, Hörprobe zuerst, Lese-Check, Zu zweit), darunter die Karte **„Hörprobe“**.
- **Zuerst die Hörprobe.** Allein mit Flo spielt die Lese-Treppe nur Laute, Silben und Wörter, die ein Erwachsener in der Hörprobe angehört und freigegeben hat. Für die gebauten ersten vier Stufen genügen die ersten fünf Blöcke (102 Clips in zwei Durchgängen, etwa 50 Minuten; alle Stufen zusammen etwa 2,5 Stunden). „Weiter hören“ beginnt genau damit; wer nur diese Blöcke hören will, wählt „Nur die ersten vier Stufen“. Ohne freigegebene Clips zeigt das Spiel eine Hinweiskarte für Erwachsene statt stummer Aufgaben. Der Hinweis nennt den Grund: Hörprobe noch nicht gemacht (auf einem anderen Gerät gehört? dort „Ergebnis sichern“, hier „Aus Text wiederherstellen“; das Ergebnis gilt nur auf dem Gerät), Clips der Stufe gesperrt (dann zu zweit üben) oder natürliche Stimme ausgeschaltet (Gerätestimme gewählt). Der Kern wählt Ziele und Ablenker nur aus freigegebenen Clips (`K.freigabe`) und verlangt für den Aufstieg nur Buchstaben, die allein spielbar sind; was die Hörprobe nicht besteht, bleibt „nur Tandem“. Bei weniger als 5 machbaren Prüfaufgaben je Sitzung erscheint ebenfalls der Hinweis; „Zurück“ führt zur Startkarte (dort geht „Zu zweit“ ohne Hörprobe).
- **Startkarte:** „Allein mit Flo“ und „Zu zweit“, darunter für Erwachsene „Lese-Check“ und „Lesekarten“.
- **Gebaute Stufen (bis `4b`):** 1 Laute statt Namen, nur als Großbuchstaben (`M`; in der Schrift-Automatik groß und klein `M m`); 2 Hör-Rutsche mit Schrift (zwei gedehnte Laute mitsprechen; Flo sagt eine Silbe, das Kind findet sie unter vier GESCHRIEBENEN Silben wie `MA MO / LA LO` und baut sie aus Karten); 3 Silben-Rutsche: die geschriebene Silbe selbst laut verbinden („Lies laut!“, „Fertig gelesen“, danach verschwindet die Schrift und vier Sprechblasen spielen je eine Silbe), Silben bauen; 4a Zaubersilben (alle 20 Silben aus m l s n und a o i e u); 4b umgekehrte Silben (`am an im in um es en em el`, die übrigen elf erst mit neuen Aufnahmen). Die Stufen 5a bis 10 kommen mit AP7 und AP11.
- **Grenze:** Höchstens zwei Sitzungen am Tag **je Gerät** (alle gleichzeitig offenen Tabs eines Geräts zählen zusammen); das ist eine Grenze für die Bildschirmzeit, keine Wartebedingung. Zwillingsaufgaben: höchstens einer je Item und Sitzung, nie hinter der Grenze von 24 Aufgaben vor den Prüfaufgaben. Fehlerdiagnose: die Fehlerart S (Laute sicher, Verbinden nicht) wird aus dem Karteikasten erkannt, Verwechslungspaare aus Ü2 werden gezählt. Die frühere Teilung einer Stufe gibt es nicht mehr; ein gespeicherter Zustand bleibt als Daten erhalten, verengt aber das Material nicht.
- **Neue Buchstaben und Lehrreihe:** Sobald jeder schon eingeführte neue Buchstabe der Stufe in seinen letzten mindestens 4 ersten Antworten zu 75 % richtig ist, kommen die nächsten dazu, höchstens zwei je Sitzung (`SCHWELLEN.einfuehrung`); es wird auf keinen weiteren Tag gewartet. Stufe 1 beginnt mit `M` und `A` (nie ein Buchstabe als einzig mögliche Lösung, auch bei einem älteren Stand, der erst `M` kennt). Verlangt und eingeführt wird ein neuer Buchstabe nur, wenn es eine freigegebene Prüfaufgabe gibt, die nur ihn und schon erreichbare Buchstaben braucht. Sind weniger als zwei Prüfziele einer Stufe freigegeben, gibt es allein mit Flo keine Prüfaufgaben, sondern den Hinweis für Erwachsene. Stufe 3 führt erst `s i`, dann `e u` ein. Die feste Buchstabenfolge bleibt (`settings.lesenFibel` zieht innerhalb eines Schritts vor). Ablenker und Baukarten nehmen nur schon eingeführte Buchstaben oder solche, die nie Ziel sind.
- **Stufe 2, Ü3-Modelle:** Vor den Prüfaufgaben („Silbe hören, geschriebene Silbe wählen“ und Silben bauen) stehen kurze Ü3-Modelle (Rolle `modell`, eingeflochten vor Prüfaufgabe 1, 5, 9 und 13, `sitzung.modellStufe2`). Der reine Hör-Vergleich Ü4 ist höchstens Übung, nie Beleg.
- **Fehlerreaktionen (Konzept 4.6):** Der Kern zählt Fehlerarten je Tag in `lesen.reakt` (V Selbstlaut-Verwechslung je Paar, K Buchstabenverwechslung je Paar, D Richtung ab 4b, S Verbinden). Ab der Schwelle (`SCHWELLEN.reaktion`: V und K je Paar 2, D 2, S 1), gezählt an den zwei letzten Sitzungstagen (heute und der letzte frühere Sitzungstag, wenn er höchstens 7 Tage zurückliegt; `K.reaktionStand`), enthält die nächste Sitzung zusätzliche Aufgaben um die Prüfaufgaben herum: V mehr Aufgaben mit festem Mitlaut und wechselndem Selbstlaut (Ü4, ab Stufe 3 Ü5), K zwei Ü2 mit dem verwechselten Paar, D (4b) zwei Ü6 und ein Ü10 mit der Pfeil-Rutsche, S Ü3/Ü4/Ü3 mit Silben der engeren Stufe und eine Ü11. Höchstens 6 Reaktionsaufgaben je Sitzung. Prüfaufgaben, Ausklang und die Grenze von 24 Aufgaben bleiben unverändert. Mundartpaare (d|t, b|p, g|k) werden weiter gezählt (`lesen.paare`), stehen aber nicht in `lesen.reakt` und lösen keine Zusatzaufgaben aus; ein Ratemuster löst ebenfalls keine aus. R (Raten) war schon vorhanden. Elternhinweise dazu kommen erst mit AP9.
- **Aufstieg allein nach Können, ohne Wartezeit:** Gezählt wird jede **erste** Antwort auf eine Prüfaufgabe der aktuellen Stufe (ein „Beleg“). Hilfe vor der Antwort zählt als Fehler; Übungsaufgaben, Zwillinge und zweite Versuche zählen nie. Belege werden sofort bei der Antwort gespeichert: Abbruch, Schließen der App oder ein Ratemuster löschen keinen Fehler. Eine Stufe ist geschafft, sobald (alle Zahlen an einer Stelle, `LT.lesenDaten.SCHWELLEN.aufstieg`): Belege aus mindestens **2 Sitzungen** vorliegen (auch am selben Tag); entweder die jüngsten **24** Belege höchstens **1** Fehler haben (Schnellweg) oder in den jüngsten **56** Belegen höchstens **9 %** falsch sind; jeder neue (spielbare) Buchstabe der Stufe in seinen jüngsten Belegen höchstens **20 %** Fehler hat (mindestens 4 Belege); und die letzte Sitzung mindestens **75 %** richtig war. Ganze Sitzungen zählen, alte Fehler fallen mit der Zeit aus dem Fenster; Tage in der Zukunft (falsch gestellte Uhr) zählen nicht. Kein Abstieg. Es gibt keine Mindesttage, keine Wertungstage und keine Tempo-Einstellung mehr; ein früher gespeichertes `settings.lesenTempo` wird ignoriert.
- **Prüfaufgaben prüfen Lesen und Kennen, nicht Hören oder Nachahmen:** Ü2 (Laut hören, Buchstaben unter vier wählen), in Stufe 2 „Silbe hören, geschriebene Silbe wählen“ und Ü6 (Karten sprechen vor der Antwort nicht), ab Stufe 3 die Lese-Probe Ü5 (nach „Fertig gelesen“ verschwindet die Schrift aus Bild, Text und aria; die Hilfe blendet sie wieder ein und zählt als Hilfe) und Ü6. Vier Antworten stehen als 2×2-Raster (`MA MO / LA LO`), so dass die richtige nicht an der Ähnlichkeit zu erkennen ist; fehlen Clips oder sind sie gesperrt, sind es drei.
- **Raten lohnt sich nicht:** Bei einem Ratemuster macht Flo eine Pause, es folgt eine leichte Aufgabe; die bis dahin gegebenen ersten Antworten zählen trotzdem. Die 💡-Hilfe hilft in Stufen (H1 bis H4) und kommt danach mit einer Zwillingsaufgabe wieder. In der Simulation mit dem echten Kern (Eigenschaftstest `lesen-kern`): 100 % richtig steigt nach 2 Sitzungen auf, 90 % im Median nach höchstens 6, dauerhaft 80 % innerhalb von 30 Sitzungen nur selten, reines Raten nie.
- **Abwechslung:** In einer Sitzung kommt, soweit der Vorrat reicht, nie zweimal dieselbe Aufgabe (Übung, Ziel und Antworten); über Sitzungen hinweg kommen die am längsten nicht gezeigten Ziele zuerst (`lesen.gezeigt`); Ablenker, Positionen und Reihenfolge wechseln. In Stufe 1 und 2 ist der Vorrat klein, dort wiederholen sich Ziele zwangsläufig.
- **Elternbereich (Tab „Lesen lernen“):** Die Karte „Flos Lese-Treppe für Ihr Kind“ zeigt den Stand in einfacher Sprache („Von den letzten … ersten Antworten waren … richtig. Für die nächste Stufe dürfen von den letzten 56 höchstens 5 falsch sein oder von den letzten 24 höchstens 1.“; reicht ein Weg schon, nennt der Satz dessen Zahlen; dazu was noch fehlt, mindestens wie viele richtige erste Antworten, und ob zu wenige Aufnahmen freigegeben sind); nach 10 Sitzungen ohne Aufstieg steht dort der Rat, einmal selbst zuzuhören („Zu zweit“). Darunter nur noch die Auswahl „Schrift“.

  Alte Datenfelder früherer Fassungen (`lesen.seit`, `lesen.wertTage`, `settings.lesenTempo`) bleiben für das Zusammenführen erhalten und entscheiden über keinen Aufstieg.
- **Zu zweit (Lese-Tandem):** hinter der Elternschranke (Elternpasswort, denn Ihre Urteile zählen für die nächste Stufe), dann einmalige Erklärseite, dann 15 Karten (12 aus der Stufe). Die Karte erscheint ohne Ton, das Kind liest laut, Sie tippen „gelesen“, „mit Hilfe“ oder „noch nicht“ (die Knöpfe reagieren erst nach einer Sekunde); darüber steht ein kurzer Tipp für Sie. Bei „noch nicht“ spricht Flo vor (wenn es die Aufnahme gibt) und die Karte kommt etwas später noch einmal. Die Urteile zu Karten der aktuellen Stufe sind Belege im selben Fenster wie beim Üben allein (nur „gelesen“ zählt als richtig; es gibt keinen zweiten Aufstiegsweg); Hörprobe ist nicht nötig. In Stufe 1 zeigt das Tandem nur eingeführte Buchstaben (mindestens zwei).
- **Lese-Check (Stufe 0):** drei bis fünf Minuten, am besten zu zweit. Vorher fragt die App in beiden Fällen nach dem Elternpasswort, denn der Check kann die Startstufe anheben; zu zweit sind Urteile zu Karten der aktuellen Stufe außerdem Belege. Teile: (a) Laute zu Buchstaben (acht Großbuchstaben `S N I E M A L O`; bei „Schrift automatisch“ vier groß und vier klein), (b) Anlaut hören, (c) Hör-Rutsche, (d) Silben, (e) Wörter, (f) Sätze. Allein endet der Check nach (d). Misslingt ein Leseteil, endet der Check dort mit einer leichten Aufgabe. Danach steht eine Ergebniszeile für Sie da („Laute sicher, Verbinden noch nicht.“) und die Startstufe. Ein wiederholter Check hebt die Startstufe nur an, nie ab. Ergibt der Check eine Stufe über `4b`, übt das Kind bis zum nächsten Ausbau auf `4b`. Übersprungene Stufen erscheinen im Treppenbild als erstiegen.
- **Lesekarten:** je Stufe bis zu zwölf Karten zum gemeinsamen Lesen, ohne Wertung (auf der Startkarte und im Elternbereich mit Stufenwahl). Mit der Vorgabe „Nur Großbuchstaben“ in Großschrift und ohne den Umschalter „GROSS / wie im Buch“ (Stufe 1 nur `M`, `A`, `L`, `O`); selbst gemachte Karten schreiben Sie ebenfalls in Großbuchstaben.
- **Schrift und Buchstabenfolge:** Standard ist „Nur Großbuchstaben“ (`settings.lesenSchrift` fehlt oder `'gross'`): Der Kern zeigt dann in jeder Stufe `MA` (`K.schriftModus` liefert `'gross'`, jede Aufgabe trägt `nurGross`), Stufe 1 ohne Paare und ohne Zuordnung groß/klein, im Aufwärmen gibt es keine Kleinschrift-Probe, der Aufstieg aus Stufe 1 verlangt nur die Großform (`sg`), `lesen.klein` und `kleinVoll` werden weder verlangt noch gesetzt, der Hinweis „Kleinbuchstaben noch Übung“ entfällt. Wie bisher gilt „Automatisch“ (`'auto'`): Stufen 2 bis 4b zuerst groß `MA`, nach sicheren Kleinbuchstaben `Ma`, dann `ma`; `'buch'` zeigt immer Kleinschrift wie im Buch. In Vorschule und Klasse 1 macht `LT.schrift.lesen()` aus jedem gespeicherten Wert `'gross'`. Das Auswahlfeld „Schrift“ im Elternbereich (Auswahlfeld mit mindestens 44 px Höhe, gespeichert über `P.setSetting` mit Zeitstempel und damit mit dem Konto abgleichbar) schaltet um; `lesenSchrift` steht bewusst nicht in `DEFAULT_SETTINGS`, damit kein Vorgabewert ohne Zeitstempel ein ausdrückliches „Automatisch“ beim Zusammenführen überstimmt. Die feste Buchstabenfolge der App bleibt; „Buchstaben aus der Schul-Fibel“ ist im Code vorbereitet (`settings.lesenFibel`), die Bedienung kommt mit AP9. Das ß wird in Großschrift zu „SS“ (`toUpperCase`); in den gebauten Stufen 1 bis 4b gibt es kein ß, die Oberfläche teilt Silben je Graphem, so dass „SS“ später eine Karte bleibt.
- **Ton:** Laute, Silben und Wörter kommen nur aus vorhandenen Aufnahmen (`LT.laut`), **nie aus der Gerätestimme**, und nichts wird zusammengesetzt. Anleitungssätze werden nur gesprochen, wenn es sie als Aufnahme gibt; sonst bleibt es still und der passende Knopf leuchtet kurz. Noch ohne Aufnahme (stumm, Liste für AP10): „Los geht's!“, „Weiter geht's!“, „Wähle die Silbe.“, „Fahr mit dem Finger die Rutsche entlang.“, „Du hast die Laute zusammengezogen!“, „Du bist eine Stufe höher gestiegen!“, „Morgen wachsen die Lese-Muskeln weiter.“ Den Spieltitel „Flos Lese-Treppe.“ spricht in der Zwei-Tipp-Vorschau der Insel wie bei jedem Spieltitel ohne Aufnahme die Stimme des Geräts.

**Für Entwickler**

- **Aufbau:** Daten und Schwellen (`LT.lesenDaten`: `STUFEN`, `STUFEN_INFO`, `SCHWELLEN`, `LESECHECK`, Lesekarten je Stufe), Kernlogik ohne DOM (`js/games/lesen/treppe-kern.js`, `LT.leseTreppe.kern`: Aufgaben, Ablenker, Hilfe-Leiter, Bewertung, Karteikasten, Wertung, Aufstieg, Sitzungsplan; reine Funktionen mit `rnd`/`now`), Übungsformen Ü1 bis Ü7, Ü10, Ü11 (`treppe-ui.js`, `LT.leseTreppe.ui`), Spiel, Startkarte, Treppenbild, Feier (`lesetreppe.js`), Tandem und Lesekarten (`treppe-tandem.js`), Lese-Check (`treppe-check.js`). `K.GEBAUT_BIS = '4b'`. Prüfregeln für die Daten liegen getrennt in `tests/lib/lesetreppe-regeln.js` und `tests/lint-lesetreppe.js`, Eigenschaftstests in `tests/lib/lesetreppe-props.js`.
- **Speichern:** `profile.lesen` (Belege je Stufe, Tag, Schreiber `P.tabId()` und Sitzung: `nachweis[stufe][tag][schreiber].b[sitzung] = { n, ok, g }`, dazu `gezeigt`, `sicher`, `check`, Schrift-Felder; `teilung`, `wertTage`, `w`/`wt` aus früheren Fassungen bleiben erhalten) nur über `LT.progress.lesen*` (`lesenBeleg`, `lesenAufstiegPruefen`, `lesenSitzungBuchen`, `lesenCheck`, `lesenStufe`, `lesenKarte`), Zusammenführen `LT.merge.lesen` (Zähler je Schreiber, `sicher`/`maxStart` wachsen nur, Belege je Zahl Maximum, 60 Tage je Stufe). Karteikasten in `profile.items.lesetreppe` über `P.itemResult(…, opts)` mit `keep`, `startBox`, `maxPerDay` und den Feldern `u` (Tag des letzten Aufstiegs, beim Zusammenführen der spätere Tag), `sg`/`sk` (Maximum). `profile.lesen` reist mit Export, Import und Konto-Abgleich; `LT.cloud` zählt einen Lese-Stand als Inhalt (Startschutz).
- **Engine und Sprache:** Spieldefinition `nurAufnahme: true` (🔊 und Flo sprechen die Anweisung nur als Aufnahme, `LT.speech.say(…, { nurAufnahme })`), Rückgabe von `play()` `{ ohneRunde: true }` (nichts Wertbares gelaufen) und `{ eigenesEnde: true }` (Runde zählt, das Spiel hat selbst gefeiert). Freischaltung: `GRANT_WITH.lesetreppe = 'buchstaben'` in `js/core/unlock.js`.
- **Grenzen / nicht geprüft:** nur in Chromium (Playwright) geprüft, kein echtes iPad/iPhone und kein Safari; kein Kind hat bisher damit geübt (Erprobung AP-P). Die Schwellen sind Startwerte bis AP-P. Ohne Hörprobe übt das Kind nur zu zweit. In 4b gibt es erst 9 umgekehrte Silben mit Aufnahme, Ü3 mit umgekehrten Silben nur im Tandem (gedehnte Clips fehlen). Noch nicht gebaut: Lese-Weiche und Lese-Treppen-Minute in der Reise (AP8), Standort, Lernstand und Einstellungen im Elternbereich (AP9), Stufen ab 5a (AP7, AP11). Die App hört nicht zu: Ob laut richtig gelesen wurde, beurteilt nur das Kind selbst (Vergleich mit Flo) oder der Erwachsene im Tandem.
- `sw.js`: Cache `lernwelt-v25` (neue Dateien `css/lesen-treppe.css`, `js/games/lesen/*.js`; die Dateiliste kommt aus `index.html`).
- `sw.js`: Cache `lernwelt-v26` (Großbuchstaben-Standard der Lese-Treppe; keine neuen Dateien).
- `sw.js`: Cache `lernwelt-v27` (Aufstieg nach Können ohne Wartezeit, neue Prüfaufgaben; keine neuen Dateien).
- **Schrift im Test:** Die Eigenschaftstests (`tests/lib/lesetreppe-props.js`) rufen den Kern für die Schrift-Automatik ausdrücklich mit `schriftEinst: 'auto'` (`K`; `KG` ist der Kern mit seiner Vorgabe). Der Block „Aufstieg nach Können“ (`aufstiegEigenschaften`: Belege, Aufstiegsregel gegen eine unabhängige Nachrechnung, Simulation, neue Buchstaben, Prüfaufgaben, Abwechslung, Stand für Eltern) läuft mit `props.run({ nurAufstieg: true, kern })` auch gegen veränderte Fassungen des Kerns (Gegenprobe); der Block „Nur Großbuchstaben“ prüft den unveränderten Kern (alle Aufgabenarten der Stufen 1 bis 4b, viele Seeds: nie `a`–`z`, `ä`, `ö`, `ü`, `ß`; Pläne, Tandem, Aufstieg ohne Kleinform, Simulation, Check-Teil (a), Clip-Schlüssel) und mit `props.run({ nurGross: true, kern })` auch gegen veränderte Fassungen des Kerns (Gegenprobe). Die Spieltests schalten für das alte Verhalten mit `LT.progress.setSetting('lesenSchrift', 'auto')` um (und heben dafür die Vorgabe der Lernstufe `LT.schrift.nurGross` auf) und prüfen im DOM (`.lt-bst`, `.lt-v-text`, `.lt-wort`, `.lt-satz-gross`, `.lt-lk-text`, Beschriftungen „Buchstabe …“), dass in der Kinderansicht kein Kleinbuchstabe steht. Bewusste Ausnahmen: feste Anweisungen („Lies laut!“), Hinweise für Erwachsene und Untertitel gesprochener Sätze (nur auf Wunsch der Eltern sichtbar).
- **Tests:** `node tests/lint-lesetreppe.js`; Suiten und Jobs: `data` (`lesetreppe-lint`, `lesetreppe-daten`, `laut-daten`), `unit` (`lesen-kern`, `laut-unit`), `storage` (`lesen-speichern`: Zusammenführen als Eigenschaftstest, mehrere Geräte, Kürzen auf 60 Tage und `wertTage`, Karteikasten-Erweiterung, Export/Import, zwei und drei Tabs), `games` (`lesetreppe-logik`, `lesetreppe-spielen`: jede Stufe 1 bis 4b durchgespielt, Anti-Raten, Hilfe-Leiter, Tagesgrenze, Treppenbild; `lesetreppe-tandem-logik`, `-tandem`, `-check`, `-karten`), `layout` (`lesetreppe-layout` und `lesetreppe-tandem-layout`: sieben Größen von 375×667 bis 1180×820 und 844×390; `lesen-eltern`, `lesen-layout`, `hoerprobe-ablauf`, `hoerprobe-layout`). Bilder zum Ansehen: Umgebungsvariable `LESETREPPE_SHOTS=<Ordner>` in den Layout-Jobs.

## 🎓 Klasse 5 – Mathe-Sternwarte, Deutsch-Bibliothek und English Garden (Lernstufe `klasse5`, Konzept `docs/gymnasium/KONZEPT.md`)

Im Elternbereich (Einstellungen, „Lernstufe“) lässt sich **Klasse 5** (Gymnasium, Bayern) wählen. Bisher gibt es dafür **Mathematik, Deutsch und Englisch**: die Inseln
**Mathe-Sternwarte** (`mathe5`) mit drei, **Deutsch-Bibliothek** (`deutsch5`) mit vier und **English Garden** (`englisch5`) mit drei Stationen, alle als 2D-Karte und in 3D. Die Tüftler-Insel und die Malwerkstatt bleiben. Klasse 6 und 7 kennt die App
(Filter, Freischaltung, Zusammenführen), bietet sie aber noch nicht an. Beim Anlegen eines Kindes ändert sich nichts: Alter 3 bis 12, 9 bis 12 beginnt
mit den Klasse-4-Einstellungen; die Klasse 5 wählen die Eltern selbst.

| Station | Inhalt | Dateien (`js/games/gym/`) | Lint |
|---|---|---|---|
| Zahlen und Zahlenstrahl (`m5-zahlen`) | große Zahlen und Stellenwerte, Zahlenstrahl mit Lupe, Runden, Ordnen, ganze Zahlen und Betrag | `zahlen-strahl.js`, `zahlen.js`, `css/gym-zahlen.css` | `node tests/lint-gym.js --station=m5-zahlen --datei=js/games/gym/zahlen-strahl.js,js/games/gym/zahlen.js` |
| Plus und Minus (`m5-strich`) | Rechenstrecke, schriftlich (Abziehverfahren), negative Zahlen, Klammern, Gleichungen, Rechengesetze, Überschlag | `m5-strich-tasks.js`, `m5-strich.js`, `css/gym-m5-strich.css` | `node tests/lint-m5-strich.js` |
| Größen-Markt 5 (`m5-groessen`) | Länge, Masse, Zeit, Geld, Schätzen, Dreisatz, Maßstab | `m5-groessen-ui.js`, `m5-groessen.js`, `css/gym-m5-groessen.css` | `node tests/lint-m5-groessen.js [--n=1000]` |
| Wortarten-Sortierer (`d5-wort`) | Wortarten im Satz und in Körben, Deklination, Steigerung, fünf Tempora, Konjunktion und Subjunktion, Wortbildung, Synonyme, Antonyme, Homonyme | `d5-wort-daten.js`, `d5-wort-daten2.js`, `d5-wort-tasks.js`, `d5-wort.js`, `css/gym-d5-wort.css` | `node tests/lint-d5-wort.js [--n=…]` |
| Satzglied-Werkstatt (`d5-satz`) | Umstellprobe, Prädikat, Subjekt, Dativ- und Akkusativobjekt, Adverbiale (Ort, Zeit, Art, Grund), Satzarten, Haupt- und Nebensatz | `d5-satz-daten.js`, `d5-satz-tasks.js`, `d5-satz.js`, `css/gym-d5-satz.css` | `node tests/lint-d5-satz.js [--n=…]` |
| Rechtschreib-Detektiv 5 (`d5-recht`) | Dehnung, Schärfung, s-Laute, groß und klein, gleich klingende Wörter, Silbentrennung, Strategien und Fehlertexte, Diktat mit Gerätestimme (ohne Stimme: ansehen, verdecken, schreiben) | `d5-recht-daten.js`, `d5-recht-texte.js`, `d5-recht-tasks.js`, `d5-recht.js`, `css/gym-d5-recht.css` | `node tests/lint-d5-recht.js` |
| Zeichen-Setzer (`d5-zeichen`) | Satzschlusszeichen, wörtliche Rede, Komma bei Aufzählung und Nebensatz, Sinnunterschied durch Zeichen, alles gemischt | `d5-zeichen-daten.js`, `d5-zeichen-tasks.js`, `d5-zeichen.js`, `css/gym-d5-zeichen.css` | `node tests/lint-d5-zeichen.js [--n=…]` |
| Words (`e5-words`) | rund 400 Wörter im Satz (Familie, Kleidung, Zuhause, Essen, Schule, Hobbys, Tiere, Länder), Zahlen und Ordnungszahlen, Uhrzeit und Datum, Wortnetze, feste Wendungen (do/make …), falsche Freunde, Mehrzahl, Gleichklänge, Schreibfallen | `e5-words-daten.js`, `e5-words-daten2.js`, `e5-words-daten3.js`, `e5-words-bilder.js`, `e5-words-pruefen.js`, `e5-words-tasks.js`, `e5-words.js`, `css/gym-e5-words.css` | `node tests/lint-e5-words.js [--n=300]` |
| Grammar Workshop (`e5-grammar`) | Plural und Artikel, Genitiv, Pronomen und Begleiter, much/many/some/any, be, have got, can, must, Wortstellung, Verneinung und Befehle, Fragen und Kurzantworten | `e5-grammar-daten.js`, `e5-grammar-daten2.js`, `e5-grammar-kern.js`, `e5-grammar-tasks.js`, `e5-grammar-tasks2.js`, `e5-grammar.js`, `css/gym-e5-grammar.css` | `node tests/lint-e5-grammar.js [--n=…]` |
| Time Machine 5 (`e5-time`) | simple present, present progressive, simple past, Signalwörter und Zeitleiste, Fragen und Verneinung mit did, Album mit 72 unregelmäßigen Verben | `e5-time-daten.js`, `e5-time-saetze.js`, `e5-time-formen.js`, `e5-time-tasks.js`, `e5-time.js`, `css/gym-e5-time.css` | `node tests/lint-e5-time.js [--n=…]` |

- **Frühere Jahrgänge zum Wiederholen zeigen** (Schalter im Elternbereich, ab Klasse 5, **Standard aus**; `settings.showEarlier`): zeigt zusätzlich die
  Klasse-4-Inseln. Kita- und Klasse-1-Inseln kommen nicht zurück. Solange die Sachfächer der Klasse 5 fehlen, ist der Schalter
  sinnvoll; das Konzept (Paket P1) sah ihn als Vorgabe „an“ vor.
- **Vorlesen:** Ab Klasse 5 wirkt der Lesemodus „automatisch“ wie „nur auf Tipp“ (`LT.progress.speechMode()`); der gespeicherte Wert bleibt, zurück in
  Klasse 4 gilt er wieder. Die Stationen lesen nur auf Antippen und nur mit der Stimme des Geräts. Neue Aufnahmen gibt es nicht.
- **Deutsch: handgeschriebene Daten.** Alle Sätze und Texte sind selbst geschrieben; jede Station hat neben dem Lint einen zweiten, unabhängigen Prüfer
  (`tests/lib/d5-*-props.js`, teils mit `d5-*-regeln.js`), der die Lösung mit eigenen Regeln nachrechnet. Ob ein Satz natürlich klingt oder ein Synonym wirklich passt, prüft
  nur das Gegenlesen. Zweifelsfälle (Präpositionalobjekt oder Adverbiale, freigestellte Kommas …) kommen nicht vor. `d5-wort` liest `verben-daten.js`, `d5-recht` liest
  `fehler-daten.js` aus Klasse 4; beide stehen in `index.html` weiter oben. Nach Änderungen an den Wörtern von `d5-recht` den Lint einmal mit `--woerter` laufen lassen (braucht hunspell de_DE und pyphen).
- **Englisch: was als richtig gilt.** Lang- und Kurzformen, gerade und typografische Apostrophe, britische und amerikanische Schreibung, Ziffer oder Zahlwort, ein Wort mit oder ohne Artikel, Verben mit
  oder ohne „to“ und die üblichen Synonyme werden angenommen; Groß- und Kleinschreibung zählt nur, wo sie geübt wird. Jede Station hat einen zweiten, unabhängigen Prüfer
  (`tests/lib/e5-*-regeln.js`, `e5-*-props.js`); ob ein Satz natürlich klingt, prüft nur das Gegenlesen. Alle Sätze sind selbst geschrieben und keinem Lehrwerk zugeordnet.
- **Englisch: Stimme.** Englischer Text läuft nur über `LT.speech.sayEn` (Knopf „Anhören“, nur auf Tipp, nur mit englischer Gerätestimme). Ohne sie fehlt der Knopf, und jede Aufgabe bleibt lösbar.
  Der Knopf „Vorlesen“ des Rahmens und die Begrüßung der Insel sprechen deutsch und enthalten deshalb keine englischen Sätze. Eine Hör-Station und Landeskunde (Konzept E5.4, E5.5) fehlen noch.
- **Verben-Album** (Time Machine 5): der Stand je unregelmäßigem Verb liegt in `profile.items['e5-time'][Verb]`; Eltern sehen im Lernstand die Verben selbst.
- **3D:** `mathe5` nutzt das Thema `weltall`, `deutsch5` den Büchergarten (`buecherei`, in Klasse 5 sonst nirgends zu sehen). Auf der Weltkarte steht für `deutsch5` ein eigener Bau
  (`js/world3d/islands/deutsch5.js`: Bibliothek mit Kuppel, Schreibfeder, Bücherstapel, drei fliegende Bücher; 8297 Dreiecke, 6 Netze, Budget 10 000 und 12). Neue Gegenstände am Weg: ✂️ und ✒️ (`sinnbilder.js`).
  `englisch5` nutzt den Garten (`garten`, sonst nur Vorschule und Flos Reise). Auf der Weltkarte: Klappbrücke mit zwei Türmen über einem Schwanenteich, Gardist, Heckengarten und ein roter Doppeldecker auf der Ringstraße
  (`js/world3d/islands/englisch5.js`; 10 000 Dreiecke, 5 Netze). Gegenstände am Weg: 📇 Karteikasten mit Vokabelkarten, 🔧 Werkbank mit Satz-Bausteinen, 🕰️ Uhr, deren Zeiger rückwärts laufen.
- **Sammeln:** Sterne, Sticker, Karten und Tagesmissionen wie in Klasse 4 (Missionen nur zu sichtbaren Spielen); zusätzlich ein Abzeichen je Station
  (`LT.k4s.badges.k5`: Zahlenforscher, Plus-Minus-Profi, Größen-Profi, Wortarten-Kenner, Satzglied-Profi, Rechtschreib-Profi, Komma-Meister, Wörter-Sammler, Grammatik-Mechaniker, Zeitmaschinist; neue nur hinten anhängen), sichtbar ab Klasse 5 oder wenn
  geschafft. Neue Sticker gibt es nicht (sie dürften nur hinten an `LT.stickersK4`, Konzept 8.3). Eine Mission zu einer Fertigkeit nennt die Station dazu
  (auch in Klasse 4); „hier ist noch am meisten Luft nach oben“ steht nur dabei, wenn das Kind die Fertigkeit schon geübt hat (ab drei Aufgaben).
- **Mathe, Deutsch und Englisch im Wechsel** (gilt ab Klasse 5 für alle Fächer mit eigener Insel des Jahrgangs, darunter ändert sich nichts): Die Mission „Stärken“ wechselt täglich das Fach und
  nimmt darin die schwächste geübte Fertigkeit, ohne Lernstand eine des Jahrgangs (`fachDesTages` in `_sammeln.js`). „Lernrunde starten“ nimmt nach den fälligen Wiederholungen das Fach mit weniger
  gespielten Runden. Das Tagesabenteuer zieht zuerst je ein Spiel aus den Inseln des Jahrgangs: seit es drei sind, jeden Tag
  eines aus Mathe, Deutsch und Englisch (Tüftler-Insel und Malwerkstatt kommen dort in Klasse 5 darum nicht mehr vor).
- **Startstufen:** Jede Fertigkeit beginnt fest auf Stufe 2, soweit die Station nichts anderes anmeldet (`start`): Rechenstrecke und Silben 6, Satzschlusszeichen 4, Gleichungen, Schriftlich, Überschlag,
  Rechenvorteil, Wortarten und Zahlenstrahl 3. Aufgabenarten unter Klasse 5 (z. B. „□ + 4 = 7“) werden nicht mehr gezogen, gespeicherte Fehlaufgaben dieser Arten baut `frueher` unverändert auf.
- **Gespeichert** wird `settings.stage = 'klasse4'` plus `settings.jahrgang = 'klasse5' | 'klasse6' | 'klasse7'` (immer über `LT.progress.setSetting('stage', …)`
  schreiben und über `LT.progress.stage()` / `stageRank()` lesen, nie `settings.stage` direkt vergleichen).
- **Geräte mit älterem App-Stand** (mit Klasse 4) zeigen für ein solches Kind die Klasse-4-Welt und behalten `jahrgang` beim Speichern und Zusammenführen.
  Grenzen: Dort lässt sich „zurück zu Klasse 4“ nicht ausdrücken (der Jahrgang bleibt; Klasse 1 oder Vorschule wirken, wählt man dort danach wieder Klasse 4, gilt der gespeicherte Jahrgang erneut); beim Jahrgang steht dort „Klasse 4“;
  und eine App aus der Zeit vor Klasse 4 kennt die Stufe gar nicht und zeigt die Kita-Ansicht.
- **Höhere Stufe ohne eigene Spiele** (Klasse 6, 7 von einem neueren Gerät): Es gilt die höchste Klasse darunter mit Inhalt.
- **Tests:** Jobs `stufen-daten` (Suite `data`), `stufen` (`unit`) und `stufen-speichern` (`storage`) in `tests/suites/stufen.js`; `klasse5` (Suite `unit`,
  `tests/suites/klasse5.js`: Auswahl, Inseln, Schalter, Vorlesen, Abzeichen, Missionen, Fächerwechsel und Tagesabenteuer, unter Klasse 5 nichts sichtbar) und `klasse5-karte` (Suite `3d`: im Hochformat
  ist jede Insel mit den Pfeilen samt Schild erreichbar, Dreiecke des English Garden); die 3D-Inseln der Klasse 5
  im Job `inseln3d` (Suite `3d`). `sw.js`: Cache `lernwelt-v41` (die Dateiliste kommt aus `index.html`).

### Stationsrahmen (`js/games/gym/`, `css/gym.css`)

Gemeinsames Gerüst für die Lernstationen ab Klasse 5 und die Klasse-4-Stationen Geometrie sowie Wortarten und Fälle (`grade: 4`; ohne festen Start, der Einstieg richtet sich nach Alter und Können): eine Runde zu 8 Aufgaben mit überspringbarer Erklärkarte, Erklärung nach jedem Fehler und
Wiederholung am Folgetag (Modell `LT.k4`); Aufgabentypen Auswahl, Ordnen, Zuordnen, Antippen im Bild, Eingabe und Lückentext; Zahlenfeld mit Minus,
Komma, Einheit, Bruch und gemischter Zahl; exaktes Rechnen mit Brüchen statt Gleitkommazahlen. Eine Station besteht aus Daten und Erzeugern
(`LT.gym.station({...})`); Antwortknöpfe und Zuordnungen richten ihre Spalten nach dem längsten Wort (`LT.gym.wortbreite` in `_typen.js`), damit kein Wort
mitten im Wort umbricht; die Schnittstelle steht im Kopf von `js/games/gym/_rahmen.js`, eine lauffähige Vorlage in `tests/lib/gym-beispiel.js`.
**Tests:** Suite `gym`: der Rahmen mit der Beispiel-Station (`gym-…`, `tests/suites/gym.js`) und je Station die Teile `logik`, `spielen`, `layout`
(`gym-zahlen-…`, `m5-strich-…`, `gym-m5-groessen-…`, `d5-wort-…`, `d5-satz-…`, `d5-recht-…`, `d5-zeichen-…`, `e5-words-…`, `e5-grammar-…`, `e5-time-…`); dazu spielt die Suite `games` jede Station auf jeder Stufe.

## Technik

Reines HTML/CSS/JavaScript ohne Build-Schritt und ohne externe Abhängigkeiten.
Klassische Skripte (keine ES-Module), damit die App auch per `file://` läuft.

```
vorschul-lernwelt/
├── index.html              Einstieg, bindet alle Skripte ein
├── manifest.webmanifest    PWA-Manifest (Installation als App)
├── sw.js                   Service Worker (Offline-Cache)
├── assets/                 App-Symbol, Schrift „Andika“ (SIL OFL 1.1)
├── css/base.css            Grundgerüst (Farben je Insel, Kacheln, Buttons, Animationen, Spielgrößen-Tokens)
├── css/games/*.css         Styles der Spielgruppen (wissen.css: Forscherwelt & Forscherbuch)
├── css/reise.css           Styles für Flos Reise
├── css/theme.css           Glas-&-Bonbon-Look (Design-Tokens, lädt nach der Spiel-CSS; siehe unten)
├── css/world3d.css …       3D-Modus: Ebenen, Inselschilder, Glas-Flächen (flo3d.css, fx3d.css)
├── js/core/
│   ├── util.js             Zufall, DOM-Helfer, Zeit
│   ├── storage.js          localStorage mit Fallback
│   ├── speech.js           Vorlesen: natürliche Aufnahmen, sonst Web Speech API
│   ├── voice.js            Aufnahmen finden, nachladen, abspielen (Web Audio)
│   ├── sound.js            Synthetische Geräusche (Web Audio API); iPhone/iPad: stumme <audio>-Schleife,
│   │                       damit Stimme und Geräusche auch im Lautlos-Modus zu hören sind (audioSession wirkt eingebettet nicht),
│   │                       Neustart bei hängendem AudioContext; „Ton testen“ im Elternbereich (Stimme & Ton)
│   ├── progress.js         Lernstand, adaptive Stufen, Sterne, Sticker, Zeit
│   ├── fokus.js            Ruhige Übungen: Beobachtung für die Eltern (profile.fokus), Zwischenstand, „Weitermachen?“
│   ├── ui.js               Maskottchen Flo, Sprechblase, Lob, Effekte, Kacheln
│   ├── areas.js            Lernwelten, Spielreihenfolge, Sticker
│   ├── engine.js           Spiel-Schnittstelle & Rundenablauf  ← hier dokumentiert
│   └── reise.js            Flos Reise: Kapitel, Stationen, Schatzkisten (Lernpfad)
├── js/data/lexikon.js      Bild-Wort-Lexikon (≈ 200 Wörter mit Artikel, Plural, Silben)
├── js/data/teaser.js       Kurzbeschreibung je Spiel (ein Satz, Flo sagt ihn in der Spielkarten-Vorschau)
├── js/games/<gruppe>/      Die Spiele (je Spiel eine Datei)
├── js/games/gym/           Stationsrahmen Klasse 4 bis 7 (exaktes Rechnen, Zahlenfeld, Aufgabentypen, Runde) und die Stationen der Klasse 5
├── js/games/wissen/        Forscherwelt: Wissens-Engine (_shared.js), Inhalte (natur/mensch/welt.js), Forscherbuch (buch.js)
├── js/voice/             Vorab erzeugte Sprachaufnahmen (index.js + ein Paket je Spiel)
├── js/app.js               Bildschirme: Start, Weltkarte, Insel, Album, Pause, Eltern (+ Einbindung Reise/Forscherbuch)
├── tests/smoke.js          Automatische Tests (parallel; Suiten in tests/suites/)
└── tools/                  Erzeugen der Sprachaufnahmen (siehe unten)
```

### Ein neues Spiel hinzufügen
1. Datei `js/games/<gruppe>/<id>.js` anlegen und `LT.registerGame({...})` aufrufen
   (Schnittstelle siehe Kopfkommentar in `js/core/engine.js`, Vorlage: `js/games/zahlen1/zaehlen.js`).
2. In `index.html` einbinden und die `id` in `js/core/areas.js` beim passenden Bereich eintragen.
   Soll das Spiel auf Flos Reise vorkommen, `[id, stufe]` in `js/core/reise.js` beim passenden
   Kapitel ergänzen (fehlende Spiele werden dort automatisch übersprungen).
3. Testen: `node tests/smoke.js --game=<id> --repeat=3`, danach einmal alles: `node tests/smoke.js --quiet`.

### Ruhige Übungen (`ruhig: true`, Fundament für „Dranbleiben“)
Warum es sie gibt und welche Regeln gelten, steht in `docs/konzentration/KONZEPT.md`. Alles hier wirkt **nur** in Spielen, die es per Schalter wollen;
alle anderen verhalten sich unverändert. Code: `js/core/engine.js`, `js/core/fokus.js`, `css/fokus.css`; Tests: `node tests/smoke.js --suite=unit --job=fokus`
und `--suite=3d --job=fokus3d`.

```js
LT.registerGame({
  id: 'suchen', area: 'denken', title: 'Suchen', icon: '🔍', levels: 8, type: 'tasks', noDemo: true, parent: { … },
  ruhig: true,               // Regeln unten
  festeStufe: true,          // keine Knobel- oder leichtere Aufgabe mitten in der Runde (ctx.taskLevel === ctx.level, ctx.flow === 0)
  roundsFor: (stufe) => 5,   // Aufgaben je Runde; nie def.rounds lesen, sondern ctx.total
  punkte: 6,                 // (optional) höchstens so viele Punkte oben und im Dialog: Bei langen Runden steht einer für mehrere Aufgaben
  geht: () => true,          // (optional) kann die Übung gerade laufen (z. B. Aufnahmestimme an)? Sonst kein Vorschlag im Tagesabenteuer
  geschafft: (stand) => 1, standText: (stand) => 'Einer von 4 Texten ist fertig.', // (optional) Fortschritt im Dialog „Weitermachen?“ (sonst fertige Aufgaben)
  startLevel: () => 1,       // Stufe beim allerersten Start (z. B. aus einer anderen Fertigkeit)
  levelCap: () => 8,         // höchste Stufe, für die es gerade Inhalte gibt
  dauer: (stufe) => 6,       // Minuten einer GANZEN Runde, am fertigen Spiel gemessen
  weitermachen: true,        // Zwischenstand und „Weitermachen?“
  standOk: (stand) => true,  // (optional) passen gemerkte Inhalte noch? stand.runde = ctx.round, stand.daten = ctx.merke(…)
  lob: (result) => 'Satz.',  // (optional) sachliches Lob am Ende, muss ganz aufgenommen sein
  fokus: { einheit: 'Dinge je Blatt' }, // (optional) Einheit von menge auf der Elternkarte; immerNeu: true = wird nie seltener vorgeschlagen (Schreibheft)
  ohneQuote: true,           // (optional) keine Stufe und keine Quote im Elternbereich, keine Krone und keine Stufenpunkte auf der Karte (Schreibheft)
  neuKnopf: ['📚', 'Zur Mappe'], // (optional) statt „Von vorn“ im Dialog „Weitermachen?“
  mitten: () => false,       // (optional) true = gerade mitten im Satz: Das harte Ende wartet höchstens ein zweites Mal A.ruhigUeberzug
  async task(ctx) {
    const blatt = ctx.stand || neuesBlatt(ctx);              // nach „Weiter“: das Angefangene, sonst null
    ctx.vorEnde(() => ctx.merke(blatt));                     // Zurück oder Zeitlimit: Angefangenes ablegen (reines JSON)
    …
    ctx.setQuote(gefunden / ziele);
    ctx.beobachte({ gefunden, gesamt: ziele, fehltipps, nachFertig, menge: anzahlDinge });
  },
});
```

- **Ruhig.** `ctx.correct(node)` markiert nur das Ding selbst (Kachel `is-correct`, sonst `ist-gefunden`: grüner Rand), ohne Ton, Stern-Flug, Jubel und Lob;
  gesprochen wird nur ein ausdrücklich mitgegebenes `say`. `ctx.wrong(node)` hat keinen Ton und kein Wackeln (`ist-daneben`); ein Kind unter Klasse 4 hört **sofort**
  `say` oder, wenn keines da ist, die Anweisung noch einmal (`ctx.instruct`/`setInstruction` muss also gesetzt sein). Beim Antippen vieler Dinge `ctx.correct` nicht abwarten
  (oder `{ pause: 0 }`). `ctx.hint` leuchtet wie überall. Eigene `ctx.sfx`-, `flyStar`- oder `cheer`-Aufrufe unterdrückt niemand: weglassen.
- **Nichts nebenbei.** Solange die Übung läuft, trägt `body` die Klasse `in-ruhe`: 3D-Welt und 3D-Flo zeichnen keine neuen Bilder (Flos Maul bewegt sich beim Sprechen), der 2D-Flo
  steht, Dauerbewegungen im Spielbildschirm laufen höchstens einmal ab. Beim Ende und bei jedem Abbruch entfernt die Engine die Klasse.
- **Ende.** Ein leiser Ton, höchstens 24 Konfettiteile (bei „Bewegung reduzieren“ keine), „Geschafft!“ und ein sachlicher Satz, „Nochmal“ und „Zur Insel“ gleich groß und gleich gefärbt.
- **Wertung.** `ctx.setQuote(0..1)` (letzter Aufruf zählt) gilt statt „kein Fehltipp“ überall: Punkt oben, „auf Anhieb“ ab 0,8, `recordTask`, Journal, Teilrunde, Sterne und Aufstieg
  (Runde = Mittel der Anteile; ab 0,8 eine Stufe höher, unter 0,5 eine tiefer). Teilrunden zählen ab einem Viertel der
  Aufgaben (mindestens 1), auch nach hartem Beenden. Gewertet wird die **gespielte** Stufe: Liegt sie unter der gespeicherten (`levelCap`, Fortsetzung), bleiben die gespeicherte Stufe und die
  Krone unberührt.
- **Zwischenstand** (`weitermachen: true`, nur `type: 'tasks'`): Die Engine speichert nach jeder Aufgabe Stufe, Ergebnisse, Beobachtung und `ctx.round` (darf dann nur JSON-Daten enthalten) und
  fragt beim nächsten Start „Weitermachen?“: ▶️ „Weiter“ groß und grün, 🔁 „Von vorn“ kleiner; vor dem Lesealter wird beides angesagt (`F.SATZ_WEITER…`). Gültig bis zum Ende des nächsten
  Kalendertags, je Kind, nur auf diesem Gerät, auch wenn die Runde heute eine andere Länge hätte. Sterne gibt es nie doppelt, weder nach „Weiter“ noch nach „Von vorn“. Der alte Stand bleibt nach
  „Von vorn“, bis in der neuen Runde etwas geschafft ist. In `ctx.vorEnde` nur merken, wenn das Kind schon etwas getan hat.
  Direkt: `LT.fokus.zwischenstand.speichern(spiel, daten) / lesen(spiel) / verwerfen(spiel)`.
- **Beobachtung.** Je Runde schreibt die Engine selbst einen Eintrag (`LT.fokus.eintrag`) nach `profile.fokus.r["<Gerät>-<Start>"] = { g, lv, s, gf, gs, x, nf, me, q, e, z, m }` (Felder: Kopf von
  `fokus.js`), in derselben Speicherung wie die Runde; auch bei Abbruch, dann `e: 0` (durch das Zeitlimit zusätzlich `z: 1`). Nur kurz hineingeschaut (keine Aufgabe, unter 30 s) zählt nicht. Eine
  fortgesetzte Runde bleibt EIN Eintrag. Die Dauer zählt nur, solange die App zu sehen ist. 40 je Spiel, dazu eigens 12 Vergleichsrunden, Vereinigung: `LT.merge.mergeFokus`; Konto, Export und Sicherungsdatei nehmen
  `profile.fokus` mit. Für die Elternkarte: `LT.fokus.auswertung()` (letzte 4 Wochen begonnen/beendet, längste Dauer, Menge früher/heute, Quote ab 5 Runden derselben Stufe, unter 15 Punkten
  `'gleich'`) und `LT.fokus.saetze()`. Dem Kind nie zeigen. Vergleichsrunde: `LT.app.startGame(id, { level, messung: true })` (Stufe bleibt, `m: 1`, kein Zwischenstand).
- **Aufnahmen.** `await LT.voice.need([sätze])` lädt genau die nötigen Pakete und ist nur dann `true`, wenn jeder Satz als ganze Aufnahme bereitliegt (höchstens 15 s, `{ warteMs }`). Vor
  Übungen aufrufen, die ohne Aufnahme keinen Sinn haben; bei `false` etwas anderes anbieten. (`LT.voice.preload` meldet auch nach Fehlern `true`.)
- **Zeit.** Während der Übung kommt kein Zeit- und kein Pausenhinweis, erst am Rundenende. Über das Tageslimit hinaus läuft sie höchstens 5 Minuten, dann ist Schluss und der Zwischenstand
  bleibt. Reicht die Restzeit nicht für `dauer(stufe)`, startet die Runde still mit weniger Aufgaben (`A.kurzeRunde`, `ctx.total`); unter der halben Länge ändert sie die Stufe nicht.
- **Klasse 4.** Ruhige Übungen erzeugen keine Serie, keinen Rekord und keine Zusatzanzeige am Rundenende. Als Lernrunde für die Spielmarken zählen sie nach Dauer: je rund 4 Minuten
  eine, mindestens 1, höchstens 4 (`LT.k4s.rundenWert`); bei einer fortgesetzten Runde zählen alle Stücke zusammen. `LT.k4.report` wie sonst aufrufen, wenn eine Aufgabe zu einer Fertigkeit gehört.
- **Platz im Tagesabenteuer.** `LT.fokus.vorschlag({ offen, verlauf, jetzt })` → `{ spiel, erlaubt, eben }`: an 2 bis 4 von 7 Tagen eine längere Station, immer die erste von dreien,
  höchstens eine je Tag, nie zweimal hintereinander dieselbe Art. Wissensreise, Lese-Treppe, Punkte verbinden und Nachspuren zählen mit. Ein Kind, das jeden Tag die Lese-Treppe
  übt, bekommt trotzdem etwa 2 Vorschläge je Woche, dann nur „Suchen“ oder „Geschichten“. Auf der höchsten Stufe oder ohne neue Geschichten höchstens alle 14 Tage
  (`def.fokus.neues(stufe)` meldet, ob es noch Neues gibt). Die Station darf offen bleiben: Mit den beiden anderen ist die Schatzkiste bereit. Die Kiste steht an diesen Tagen
  vorher nicht auf der Karte und feiert mit höchstens 24 Teilen. Am Tag, an dem Flo das Tagesabenteuer vorstellt, kommt keine längere Station.
  Gespeichert in `profile.adventure`: `lang` (Spiel) und `v` (`["JJJJ-MM-TT spiel", …]`, 14 jüngste, Vereinigung in `mergeAdventure`).
- **Platz in den Missionen (Klasse 4).** `LT.k4s.missions.langHeute(tag)`: an höchstens 2 von 7 Tagen steht die Lese-Expedition oder das Schreibheft als eine von zwei Möglichkeiten in Mission C
  (`{ t: 'lang', g, n: 1 }`). Belohnung wie sonst, aber an diesen Tagen nicht vorher angekündigt. In Klasse 5 nicht.
- **Vergleichsrunde (nur „Suchen“).** `LT.fokus.vergleichHeute('suchen')` → `{ stufe }` oder `null`: alle vier Wochen zwei Runden an zwei Tagen auf derselben Stufe mit neuen Bildern, frühestens nach
  drei gewöhnlichen Runden. Sie startet still in `LT.app.startGame` (nicht aus der Reise, nicht bei knapper Restzeit); „Nochmal“ ist wieder eine gewöhnliche Runde. Nach zwei
  abgebrochenen ruht sie zwei Wochen. `LT.fokus.vergleich()` vergleicht nur gleiche Stufe und gleich volle Blätter; unter 20 Punkten Unterschied heißt es `'gleich'`.
  Schalter `settings.vergleich` (Standard an). Im Testmodus aus, außer mit `LT.fokus.vergleichImTest = true`.
- **Elternkarte „Dranbleiben“** (Elternbereich → Lernstand, `renderDranbleiben` in `app.js`): zu Ende gebrachte Übungen der letzten 4 Wochen, längste am Stück, Menge früher und heute,
  Schalter und Ergebnis der Vergleichsrunde. Keine Diagnosewörter, kein Gesamtwert.
- **Tests zum Zusammenspiel:** `node tests/smoke.js --suite=unit --job=dranbleiben-plan,dranbleiben-frei,dranbleiben-karte` und `--suite=layout --job=dranbleiben-layout`
  (Wochen mit gestellter Uhr, Freischaltung in Vorschule, Klasse 1 und Klasse 4, Bestandskinder, Karte in sechs Größen).
- **Texte.** Vorschule: nur ganz aufgenommene Sätze (`node tools/voice-check.js "Satz"`), sonst weglassen. Neue Pflichtsätze in `tests/voice-required.json` eintragen.

#### „Suchen“ 🔍 (6 Jahre, Denk-Insel, `js/games/denken1/suchen.js`)
Großes Suchblatt, 8 Stufen (15 bis 48 Dinge, 5 bis 12 gesuchte), Formen und Bilder im Wechsel. Oben (im Querformat links) die Zielkarte, unten der grüne Haken: Das Kind entscheidet selbst,
wann es fertig ist. Kommt mit der Formen-Welt frei (`GRANT_WITH`).
- **Ablauf je Blatt:** suchen → Haken → „Was fehlt noch?“ (Blatthälfte hinterlegt, Lupe geht die Reihen ab, Nachfunde zählen halb) → Haken → der Rest leuchtet und zählt nicht.
  Anteil = (Funde + halbe Nachfunde) / (Ziele + Fehltipps vor dem Haken). Fehltipp: kurzes Wackeln, eine Sekunde blass, „Das ist ein Quadrat. Finde alle Kreise.“
  Alle möglichen Rückmeldungen des Blatts lädt `LT.suchen.lade(blatt)` vorher. Auf dem ersten Bildblatt nach dem ersten Fund „Such weiter!“.
- **Suchweg:** Beim allerersten Blatt und beim ersten Mal auf Stufe 5 (Form und Farbe) und 7 (zwei Ziele) macht Flos Lupe das erste Ziel vor; Antippen beendet es.
- **Eindeutig:** `FM.safeDistractors` für Formen, nie Raute und Quadrat auf einem Blatt, `MEIDE` für Bilder, die ein Kind gleich nennen könnte. Zählt nur die Form, ist die Zielkarte farblos.
- **Menge:** Es liegen nur so viele Dinge auf dem Blatt, wie mit mindestens 44 px auf die gemessene Bühne passen (`LT.suchen.platz`); dann hat die Runde ein Blatt mehr. Im Eintrag steht die echte Menge.
- **Dauer:** 13 Blätter auf Stufe 1, 11 auf Stufe 8, oben sechs Punkte als Etappen. Gerechnet mit 1,75 s je Fund und einzelnen Fehlern (Test `suchen-dauer`; der Aufwand je Blatt stammt
  aus Läufen in Echtzeit): gut 3 Minuten auf Stufe 1 und 2, 4 bis 5 auf Stufe 3 bis 6, gut 5 auf Stufe 7 und 8. Nicht mit Kindern gemessen.
- **Erzeuger** ohne Oberfläche: `LT.suchen.blatt(stufe, { art: 'form' | 'bild', platz, meide })`. Neue Bilder: `GRUPPEN` und `MEIDE` ergänzen („Das ist der …“ muss ganz aufgenommen sein).
- **Tests:** `node tests/smoke.js --suite=unit --job=suchen-logik,suchen-spielen,suchen-dauer`, `--suite=layout --job=suchen-layout` und `--game=suchen`.

#### „Geschichten“ 📖 (6 Jahre, Denk-Insel, `js/games/denken2/geschichten.js`)
Eine bis drei Geschichten am Stück hören (stehende Bilder, nichts anzutippen), erst danach Aufgaben dazu. 7 Stufen (`STUFEN`), 2 bis 4 Aufgaben je Runde. Kommt mit
„Was passiert zuerst?“ frei (`GRANT_WITH`).
- **Hörstoff:** 15 Bildgeschichten aus `reihenfolge.js` (`LT.d2.STORIES`, mindestens drei Bilder) und die 12 Wissensreisen, alles schon aufgenommen. Eine neue Geschichte dort braucht hier nur
  einen Eintrag in `FELD` (Thema und Hintergrund). Zwei Geschichten desselben Themas kommen nie in dieselbe Aufgabe.
- **Aufgaben:** ordnen nur bei echten Abläufen (Bildgeschichten, Schmetterling, Pflanze: `ABLAUF`); sonst Bild zum Satz und „Welches Bild passt dazu?“. Eine Quizfrage kommt nur dran, wenn die
  Geschichte sie beantwortet: `hoer: [Szene, 'wörtliche Stelle']` an der Frage in `js/games/wissen/*.js` (der Test vergleicht die Stelle mit dem Szenentext). Kommen in der Geschichte Menschen
  vor (alle außer `OHNE_MENSCHEN`), zeigt kein falsches Bild bei „Welches Bild passt dazu?“ einen Menschen; zusammenfassende Szenen (`MEHRDEUTIG`) sind nie die Lösung von „Bild zum Satz“.
- **Antippbar** sind die Bilder, sobald der erste Satz der Frage durch ist. Bis dahin ruhen sie blass (`gs-ruht`); ein zu früher Tipp hebt 🔊 hervor, beim Ordnen den Streifen.
- **Fehler:** sofort die passende Szene noch einmal, nach dem zweiten leuchtet das richtige Bild.
- **Erzähler** (`LT.geschichten.erzaehler`): hält beim Ausblenden der App an und beginnt die Szene neu; Flo und 🔊 wiederholen sie (`ctx.nochmalHoeren(fn)`); kommt kein Ton, wartet ein großer
  ▶️-Knopf. Er spricht auch im Lesemodus „nur auf Tipp“, aber nur Aufnahmen. Grundlage: `LT.speech.say` gibt `true` zurück, wenn alles zu hören war. Fehlt eine Aufnahme
  (`LT.voice.need`), kommt eine andere Geschichte; geht gar nichts, stehen zwei andere Spiele der Insel zur Wahl.
- **Gehörtes:** `profile.geschichten[id] = { t, n }` (zuletzt, wie oft). Neues zuerst, dann aus Wissensreise oder „Was passiert zuerst?“ Bekanntes, dann was am längsten her ist. Für die Eltern zählen
  nur neue Geschichten als Zuhörleistung. `LT.geschichten.neue()` = Zahl der noch ganz neuen.
- **Dauer** aus den Clip-Längen gerechnet (Job `geschichten-logik`, mit `GESCHICHTEN_DAUER=1` als Tabelle): im Mittel 5 Minuten auf Stufe 1, 6 auf Stufe 7; langsam und mit vielen Fehlern unter 9.
- **Tests:** `node tests/smoke.js --suite=unit --job=geschichten-logik,geschichten-erzaehler,geschichten-spielen`, `--suite=layout --job=geschichten-layout` und
  `--game=geschichten`.

### Wort-Einführung (`js/core/vocab.js`, `LT.vocab`)
Ein Bildwort begegnet dem Kind nie zum ersten Mal in einer Abfrage: Flo stellt es vorher einmal vor
(großes Bild, hüpft, „Das ist der Hund.“ – ohne Lesen; Tippen auf das Bild wiederholt). Gemerkt wird
es in `profile.vocab` (Export/Import, Altprofile: gekonnte Wörter gelten als bekannt). Elternbereich:
„Neue Wörter vorstellen“ (`settings.wordIntro`, Standard an); Testmodus `?test` aus, `&words=1` an.
Zentrales Prinzip für jede Auswahlmenge (Kacheln einer Aufgabe): höchstens 3 unbekannte Wörter, alle vor der
Frage eingeführt; die Lösung ist nie das einzige neue Wort (ist sie neu, ist ein Ablenker auch neu; ist sie
bekannt, sind die Ablenker bekannt-bevorzugt); Reihenfolge gemischt, Ziel und Lösung nie direkt aufeinander.
```js
// am Anfang von task(ctx), vor dem Bau der Bühne (synchrone Wortwahl, kein await davor):
const dis = LT.vocab.steer(target, pool, 3);                 // Ablenker; steerSlots(target, [liste, …]) je Platz
await LT.vocab.introduce(ctx, LT.vocab.order([target, ...dis], target)); // order: gemischt, Lösung/Frage nie nebeneinander
if (!ctx.active) return;
LT.vocab.pending(items, { max: 3 }); LT.vocab.isMet(w); LT.vocab.markMet(w); LT.vocab.info(w); LT.vocab.sentence(info);
```
Artikel für Wörter ohne Lexikoneintrag: eine gemeinsame Tabelle `LT.vocab.ART`. Ohne Einführung (Testmodus ohne
`&words=1`) wählt `steer` rein zufällig. Tests: `tests/suites/vocab-steer.js` (je Spiel/Stufe, mehrere Läufe).
Die Szene läuft über `ctx.scene()` (Vormachen wartet darauf) und bricht beim Spielabbruch ab. Alle Sätze
liefert `LT.vocab.speechTexts()` (für `tools/collect-speech.js`). Vollständige API: Kopfkommentar der Datei.
Referenzintegration: `silben`, `roboter`, `anlaut` (Silben/Anlaut werden nie vorgesprochen – sie sind die Aufgabe).

### Speichern: wann, wohin, was darf verloren gehen (`js/core/storage.js`, `progress.js`, `merge.js`, `cloud.js`)
Ziel: Sterne, Sticker, Stationen, Karten, Kisten, Vokabeln und Einstellungen gehen **nie** verloren – auch nicht bei hartem
Beenden (Tab/App wird weggeräumt), schwachem Netz, zwei Geräten oder zwei Tabs. Es gibt drei Ablagen, jede mit eigener Schreibzeit:

| Wo | Wann geschrieben | Was ein hartes Ende (SIGKILL) davor verliert |
|---|---|---|
| **localStorage** | sofort (synchron) bei jeder Aufgabe, jeder Einstellung, jeder Vokabel, jedem Stern (`save(true)`); Rundenende, Kiste, Karte, Ausmalen flushen zusätzlich den Spiegel | – (der Browser schreibt ihn aber selbst verzögert auf die Platte, deshalb der Spiegel) |
| **IndexedDB-Spiegel** | 50 ms nach dem Schreiben (vorher 300 ms); **sofort** nach Rundenende, Schatzkiste, Forscherkarte, Ausmalen | das Restfenster ist **Sammelzeit (50 ms bzw. sofort) + Commit der Transaktion**, nicht nur die 50 ms: ab ≈ 70 ms nach dem Ereignis war in allen gemessenen Läufen nichts verloren (9 von 9); bei 1–8 ms nach Rundenende / Kiste / Karte / Ausmalen ging in einzelnen Läufen (≈ 1 von 5–6) der Spiegel-Eintrag verloren – localStorage kann dann ebenfalls veraltet sein (bei der Runde bleiben die Sterne über das Journal, Rundenzahl und Verlauf fehlen). „Gemessen 0“ gilt nicht |
| **Konto** (nur mit Artefakt-Konto) | **Kerndokument** (< 3 KB: Sterne, Bonus-Sticker, Sticker-Anzahl, bestandene Stationen, Kisten, Forscherkarten, Stufen) 0,8 s nach der letzten Änderung, spätestens nach 5 s; **ganzer Stand** 5 s nach der letzten Änderung, spätestens nach 15 s (`maxWait`) | Kern: gemessen ≈ 1–2 s (inkl. Lesen + Schreiben bei 80 ms Netz); alles andere (Einstellungen, Vokabeln, Aufgaben-Stand, Ausmalbilder): ≈ 5–7 s |

Gemessen (Skripte aus dem Audit, `SIGKILL` des Browsers, Konto-Stub mit 80 ms Netz; vorher = Stand vor dieser Änderung):

| | vorher | jetzt |
|---|---|---|
| lokal, Ende 0–8 ms nach Rundenende / Kiste / Karte / Ausmalen | alles verloren | meist nichts verloren, Restrisiko ≈ 1 von 5–6 Läufen (Transaktion in Flug); ab ≈ 70 ms sicher |
| lokal, Ende 0–150 ms nach Station / Einstellung / Vokabel / Aufgabe | verloren | ab ≈ 50 ms nichts verloren |
| lokal, Ende 500 ms nach Aufgabe / Vokabel | verloren (bis ≈ 1,5 s) | nichts verloren |
| Konto, Sterne/Sticker/Stationen/Kisten/Karten | 12 s (5 s Entprellung + Wiederholung fehlte) | ≈ 1,2–2 s |
| Konto, Einstellungen/Vokabeln/Aufgaben/Ausmalen | 12 s | ≈ 5–7 s (spätestens 15 s auch bei Dauerereignissen) |
| nach Seite schließen (`pagehide`) | praktisch nie angekommen (mehrere Anfragen) | genau **eine** Anfrage (Kerndokument) |
| Fehler im Betrieb (Netz weg) | kein Wiederholen bis zum nächsten Start | Wiederholen nach 2, 4, 8 … 60 s (bei erschöpftem Aufrufbudget 15 s … 5 min), sofort beim Ereignis `online`; während der Pause stößt kein Spielereignis neue Versuche an |
| zwei Geräte, getrennt gespielt | Bonus-Sticker, Stationen, Karten des „Verlierers“ weg | alles da (Vereinigung) |
| zwei Tabs | letzter Schreiber gewinnt alles | Zusammenführen vor jedem Schreiben, je Tab ein eigener Eintrag im Beitragsbuch mit genau einem Schreiber (je Schlüssel gilt das Maximum): auch bei 3–4 Tabs im dichten Takt, ohne Web-Locks und beim 17. Tab weder Verlust noch Aufblähung (getestet) |
| Profil neu angelegt | Name, Alter, Stufe, Einstellungen erst mit der ersten Runde | sofort |
| Runde mitten im Spiel hart beendet | ganze Runde weg | ab 3 Aufgaben Sterne gutgeschrieben (Journal; Teilrunde: halbe Sterne, aufgerundet; ruhige Übungen ab 1 Aufgabe) |
| Aufgaben-Stand (Wiederholungsplan) | bis ≈ 1,5 s verloren | ≈ 50 ms |

Die Spielzeit pro Tag (`profile.daily`) ist bewusst eine Ausnahme: sie wird nur in Abständen geschrieben und zählt nicht zum
Konto-Abgleich (sonst gälte der Stand wegen der laufenden Uhr „dauernd als geändert“).

**Runden-Journal.** `profile.round = { s, id, lv, n, r: [1|0 …], t, dev, done }`: `LT.progress.beginRound` legt es beim Start einer
Aufgaben-Runde an, `recordTask` hängt je Aufgabe ein Ergebnis an (gleich mit dem Aufgaben-Stand gespeichert), `finishRound` schließt es.
Verlässt das Kind die Runde (Zurück, `LT.engine.stopCurrent`) oder wird die App hart beendet (Neustart: `recoverRound`, nur wenn es die Runde
dieses Geräts ist und kein anderer Tab sie noch spielt – Web-Lock), werden ab **3 Aufgaben** Sterne gutgeschrieben: die **Hälfte der Sterne einer vollen
Runde mit derselben Trefferquote, aufgerundet** (volle Runde ≥ 80 % → 3, ≥ 50 % → 2, sonst 1; Teilrunde also 2 / 1 / 1 – nie mehr als eine ganze Runde, Kinder bekommen lieber
einen Stern zu viel als zu wenig); Stufe, Rundenzahl und Station ändern sich dabei **nicht** (das bleibt der vollen Runde vorbehalten). Das Journal geht nicht ins Konto
und nicht in Sicherungsdateien (der Export lässt `round` weg, ein Import ignoriert es – sonst würde ein Import denselben Stand beim nächsten Start noch einmal anrechnen).
Ohne Web-Locks (`file://`, Sandbox-Rahmen, alter Safari) weiß ein Neustart nicht, ob ein zweiter Tab die Runde noch spielt: dann wird **konservativ** erst angerechnet, wenn
die letzte Aufgabe mindestens 2 Minuten her ist (sonst später noch einmal nachgesehen, solange sich nichts getan hat), mit einem zufälligen Versatz von 0–500 ms und erneutem Lesen des Speichers davor.
**Genau einmal:** Starten mehrere Tabs gleichzeitig (Browser stellt die Sitzung wieder her), rechnet nur einer die Runde an – ein Idempotenz-Marker im `localStorage`
(`lt-rc-<Profil>` = Start der zuletzt angerechneten Runde, außerhalb des Profils, damit ihn ein anderer Tab nicht überschreiben kann) wird unter dem Web-Lock gesetzt und geprüft.

**Zusammenführen statt „höherer Fortschritt gewinnt“** (`js/core/merge.js`, `LT.merge`, rein, auch in Node nutzbar). Eine Funktion, drei
Einsatzorte: beim Einspielen aus dem Konto, **vor** dem Schreiben ins Konto (Lesen → Zusammenführen → Schreiben, bei Änderung dazwischen bis zu 3 Durchgänge)
und beim Schreiben in den lokalen Speicher (zweiter Tab; `LT.store.set` führt mit dem inzwischen gespeicherten Wert zusammen, `{replace: true}` überschreibt
bewusst: Zurücksetzen, Import, Wiederherstellen). Sie ist idempotent, vertauschbar und zusammensetzbar (Zufallstest mit 3000 Ständen in `tests/suites/speichern.js`),
also egal in welcher Reihenfolge und wie oft zusammengeführt wird:

| Daten | Regel |
|---|---|
| Sterne, Bonus-Sticker | **Beitragsbuch je Gerät** (siehe unten); Zähler sinken nie |
| Sticker | Vereinigung (Reihenfolge wie im Katalog); sonst aus den Sternen abgeleitet (`⌊Sterne/4⌋ + Bonus`) |
| Stationen (`done`), Kisten, Einführungen, Forscherkarten, Vokabeln, Freischaltungen | Vereinigung; Station „bestanden“ schlägt „nur versucht“ |
| Spiele | Stufe vom zuletzt gespielten Stand, Zähler (Runden, Aufgaben, Zeit, höchste Stufe) Maximum, Verlauf vereinigt (letzte 30) |
| Aufgaben-Stand je Inhalt (`items`) | der jüngere Stand (`t`) für Kästchen/Fälligkeit, Zähler Maximum |
| Einstellungen | je Schlüssel der jüngere Zeitstempel (`profile.settingsT`); **ohne Stempel** (Stand von vor der Umstellung) gilt `savedAt` des Profils als Stempel – das Profil mit dem späteren `savedAt` gewinnt (nicht der alphabetisch größere Wert). Ein Schlüssel, bei dem etwas zu entscheiden war, bekommt dabei den wirksamen Stempel (damit es zusammengesetzt stimmt); gleiche Werte ohne Stempel bleiben ohne. Im **Konto-Pfad** steht `savedAt` nicht im Konto-Text (sonst änderte jedes Speichern den Fingerabdruck); `LT.cloud` setzt es für das Zusammenführen auf beiden Seiten wieder ein (lokal `profile.savedAt`, Konto `meta.savedAt`) und entfernt es aus dem Ergebnis |
| Name | der nicht-leere gewinnt, sonst der des später gespeicherten Profils (wie eine Einstellung, Stempel `nameT`), erst bei Gleichstand der Text; ein Name lässt sich so nicht durch Zusammenführen löschen (Kinderliste `LT.profiles` ist maßgeblich) |
| Obergrenzen | Lerninhalte je Spiel und Wörter: die Werte der App (`LT.progress.ITEM_MAX` / `VOCAB_MAX`, 200 / 1500) – oder `itemMax` / `vocabMax` im Aufruf; Zusammenführen kappt nie stärker als die App selbst, `merge(a, a)` bleibt idempotent |
| Ausmalbilder | Flächen vereinigt, bei Streit gewinnt die jüngere Färbung |

*Sterne-Modell (Entscheidung).* `profile.led.stars = { b, d: { <Geräte-Id>: n } }`: `b` ist die Basis (alles, was da war, als das Buch angelegt wurde,
plus von Hand Gesetztes), `d[g]` die Sterne, die Gerät `g` seither selbst gesammelt hat; Wert = `b + Σd`, Zusammenführen: `b` Maximum, `d[g]` Maximum je Gerät.
Haben zwei Geräte von demselben Stand aus verschiedene Runden gespielt, zählen **beide** Beiträge, die gemeinsame Vorgeschichte nur einmal. Dasselbe für
Bonus-Sticker (`led.bonus`). **Jeder Tab hat einen eigenen Schlüssel mit genau einem Schreiber** (`LT.progress.tabId()`): `<Geräte-Id>.<Platz 0–f>`, der Platz wird per Web-Lock belegt (ein
neu geladener Tab behält ihn über sessionStorage, Plätze werden wiederverwendet – höchstens 16 gleichzeitig), oder – für einen Tab **ohne Platz** – ein Zufallsschlüssel
`<Geräte-Id>.r<5 Zeichen>`. Ohne Platz arbeiten: Browser ohne Web-Locks (`file://`, Sandbox-Rahmen, alter Safari), ein Tab, dessen Lock abgelehnt wird oder fehlschlägt, und ein 17. gleichzeitig offener Tab.
Der Zufallsschlüssel steht in sessionStorage (ein Neuladen desselben Tabs nimmt ihn wieder, es entsteht keine neue Zeile) und wird bei vorhandenen Web-Locks zusätzlich per Lock als einzigartig gesichert (ein
„Tab duplizieren“ kopiert sessionStorage: der zweite nimmt dann einen neuen). Beim Zusammenführen gilt für **jeden** solchen Schlüssel das **Maximum** – zwei gleichzeitig offene Tabs überschreiben sich nie und nichts
wird doppelt gezählt, auch nicht ohne Web-Locks und auch nicht beim 17. Tab (früher: gemeinsamer Schlüssel = Geräte-Id mit Summenregel über den Vorgänger; im dichten Takt ging ein Zuwachs verloren oder zählte
doppelt). Ein überschriebener Schreibvorgang heilt sich beim nächsten Abgleich, weil jeder Tab seinen Eintrag festhält. Die **Summenregel** gilt nur noch für das **alte Buchformat** (Schlüssel = Geräte-Id ohne Punkt, geschrieben von
alten App-Versionen, in denen sich mehrere Tabs eines Geräts einen Schlüssel teilten): dort kennt `LT.store` den gemeinsamen Vorgänger (zuletzt gelesen/geschrieben: der **gelesene Rohtext**, kein erneutes Lesen) und addiert die Zuwächse.
Die neue App schreibt nie mehr einen Schlüssel ohne Punkt; ein Bestandsnutzer mit nur einem `dev`-Eintrag und zwei alten Geräten verliert nichts (der alte Eintrag bleibt stehen, neue Beiträge kommen unter `dev.<Platz>` dazu; getestet).
Ein Stand **ohne** Buch (alte Version, z. B. der Bestandsnutzer mit 209 Sternen) bleibt unverändert, bis der erste neue Stern ein Buch anlegt.
Akzeptierte Ungenauigkeiten – immer zugunsten des Kindes („lieber zu viele Sticker als zu wenige“): spielen zwei Geräte gleichzeitig **ohne** Buch, gilt das Maximum
(der kleinere Beitrag geht verloren, bis beide aktualisiert sind); von Hand **höher** gesetzte Sterne werden neue Basis; **Absenken** wirkt nur lokal (ein Gerät mit
höherem Stand bringt den Wert zurück, Zähler sinken nie). Zwei Geräte, die gleichzeitig **dasselbe** Feld ausmalen, behalten die jüngere Farbe (nicht assoziativ bei drei
verschiedenen Farben; unkritisch).

**Bekannte Grenzen.**
- *Beitragsbuch wächst, wird nicht kompaktiert.* Jedes Gerät, jeder Tab-Platz und jeder Zufallsschlüssel eines Tabs ohne Platz ist ein Schlüssel (ca. 25 Byte); ein Browser, der seinen Speicher leert, gilt je Sitzung als neues Gerät.
  Zufallsschlüssel entstehen nur für Tabs **ohne Platz** (ohne Web-Locks, abgelehnter Lock, 17. Tab) und nur je **neu geöffnetem** Tab (ein Neuladen nimmt denselben über sessionStorage wieder): ein Gerät ohne Web-Locks, an dem täglich ein neuer Tab geöffnet wird, legt etwa
  365 Schlüssel im Jahr an (≈ 9 KB im Kerndokument nach einem Jahr, weit unter der Grenze, nichts geht verloren). Eine Obergrenze durch Zusammenfalten der ältesten Schlüssel ist **nicht** erlaubt (Doppelzählung gegenüber Geräten, die die Einzelschlüssel noch kennen),
  deshalb wird das Wachstum nur durch Wiederverwendung begrenzt (Plätze 0–f, Zufallsschlüssel je Sitzung). Ist sessionStorage nicht verfügbar, bekommt jedes Neuladen einen neuen Schlüssel (wie ein Browser, der seinen Speicher leert, ein neues Gerät ergibt).
  Ein dupliziert geöffneter Tab ohne Web-Locks (kopierte sessionStorage) teilt sich den Zufallsschlüssel mit dem Original: dann gilt das Maximum je Schlüssel, ein Zuwachs des einen kann bei dichtem gleichzeitigem Spielen verloren gehen (nie doppelt gezählt). Gemessen am Kerndokument:
  ≈ 2,2 KB bei 100 solchen Sitzungen, ≈ 6,5 KB bei 300, ≈ 21 KB bei 1000 – die Angabe „< 3 KB“ gilt also für **normale** Nutzung (wenige Geräte/Tabs, bis etwa 100 Sitzungen mit geleertem Speicher), nicht unbegrenzt. Das Dokument bleibt
  trotzdem weit unter der Dokumentgrenze (256 KiB), nichts geht verloren. Ein Falten alter Schlüssel in eine Sammelposition (`_c`) wurde bewusst **nicht** gebaut: Geräte, die noch die Einzelschlüssel kennen,
  ließen sich damit nicht ohne Doppelzählung zusammenführen (ein Grab/Epoche-Verfahren wäre nötig) – Sicherheit vor Größe.
- *Spielzähler* (Runden, Aufgaben, Zeit, richtig/falsch) werden beim Zusammenführen zweier Geräte als **Maximum** geführt, nicht addiert (zwei Geräte mit je +5 Runden ergeben 15 statt 20); das betrifft nur die Elternstatistik, die Freischaltung braucht nur „Runden > 0“.
- *Zurücksetzen / Datei-Import / Wiederherstellen / „Aus dem Konto laden“ ersetzen den Stand dieses Geräts*, nicht den eines **anderen Geräts**: ein anderes Gerät mit höherem Stand bringt ihn beim Abgleich zurück („Zähler sinken nie“). Ein zweiter offener Tab desselben Kindes
  **lädt neu** (Marker `lt-rep-<Profil>` im `localStorage`, außerhalb der Daten; er wird vor dem ersten Schreiben gesetzt, alle Schlüssel – auch Reise, Stationen, Kisten, Forscherkarten – werden mit `{ replace: true }` ohne Zusammenführen geschrieben), statt seinen älteren Stand wieder hineinzuführen. Ein Tab, der den Marker erst beim nächsten Schreiben bemerkt
  (Gerät oder Rahmen **ohne `storage`-Ereignisse**), verwirft dabei, was er zwischen Ersetzen und Bemerken noch gespielt hat (≈ die letzten Aufgaben): konzeptbedingt – das Ersetzen soll gewinnen –, und nur dort relevant, wo der Browser keine Ereignisse zwischen Tabs liefert.
  Der IndexedDB-Spiegel wird nach Zurücksetzen/Import sofort geschrieben; ein Neuladen unmittelbar danach führt einen Spiegel, der **älter ist als das Ersetzen** (Zeit des Markers `lt-rep-…` > letzter Spiegel-Zeitpunkt), nicht mehr in den Hauptspeicher zurück (sonst blähte das Zusammenführen mit dem veralteten Spiegel den ersetzten Stand sofort wieder auf); fehlende Schlüssel werden im Spiegel entfernt.

### Konto-Sicherung für das Artefakt (`js/core/cloud.js`, `LT.cloud`)
Als claude.ai-Artefakt läuft die App in einem eingebetteten Rahmen, in dem Browser localStorage **und**
IndexedDB gern verwerfen (der Spielstand ging verloren). Deshalb sichert `LT.cloud` den Stand zusätzlich
im Konto der angemeldeten Person über die Artefakt-Fähigkeiten `db` und `user`
(beim Veröffentlichen `capabilities: {db: {}, user: {}}`). Ohne `window.claude`, ohne Anmeldung oder ohne
die Fähigkeiten passiert nichts – die App arbeitet dann wie bisher nur mit dem Gerätespeicher. Das Kind
sieht davon nichts; die Statuszeile und die Knöpfe stehen nur im Elternbereich (Einstellungen → Daten).

- **Ablage:** Sammlung `data/users/<id>` (privat, auch die Besitzerin kann sie nicht lesen). Dokumente:
  `core/d/<Geräte-Id>` (Kerndokument **je Gerät**, < 3 KB bei normaler Nutzung – siehe „Bekannte Grenzen“ –, `{ v: 2, s, b, k, ls?, lb?, j?, w?, g?, t, d }`: Sterne, Bonus-Sticker, Sticker-Anzahl, bestandene Stationen und Kisten
  je Reise als 5-stellige Kürzel, Forscherkarten, Stufen je Spiel – **ein** Schreibvorgang; jedes Gerät schreibt nur sein eigenes Dokument, dessen Inhalt nur wächst, darum ist
  auch der Beacon beim Schließen der Seite ohne Lesen sicher; gelesen werden alle Dokumente der kleinen Untersammlung `core/d` und zusammengeführt, höchstens 8 bleiben –
  die ältesten fremden werden erst nach dem Übernehmen aufgeräumt – nur solche, die älter als 10 Minuten sind und sich beim erneuten Lesen unmittelbar vor dem Löschen nicht verändert haben; das frühere einzelne Dokument `core` wird weiter gelesen, nicht mehr geschrieben), `state` (Kopf: `v`, `savedAt`, `rev`, `hash`, `sig`, `parts`),
  `s-<hash>` (Teile des Stands, je ≤ 200 000 Byte wegen der 256-KiB-Grenze), `backup-<ms>` + `b<ms>-<i>` (Sicherheitskopien, **höchstens 10**).
  Der Stand ist ein JSON-Text mit allen `LT.store`-Schlüsseln außer gerätebezogenen (`voiceName`, `naturalVoiceOn`, `deviceId` …); der Kopf wird
  zuletzt geschrieben. `sig` ist der Fingerabdruck **ohne** Tageszeit (`profile.daily`), Zeitstempel und Runden-Journal. *Alte Konten* (Kopf `v: 1`
  ohne `sig`, ohne `core`) werden wie bisher gelesen, zusammengeführt und beim nächsten Schreiben als `v: 2` abgelegt – nichts muss umgestellt werden, nichts geht verloren.
- **Start:** `LT.cloud.start()` (aus `boot()`, nicht blockierend). Erst nach einer bestätigten Leseantwort
  (`fromCache: false`, 10-s-Zeitlimit) wird entschieden: Konto leer → lokal hochladen; lokal leer/frisch →
  Konto laden (Import) und die App **einmal** neu laden (Marker `#lt-cloud` bzw. `window.name` verhindert Schleifen);
  sonst (beide geändert, nur das Konto geändert, unbekannt) **zusammenführen** (`LT.merge`): Ergebnis still lokal übernehmen (auch mitten im Spiel,
  ohne Neuladen) und ins Konto schreiben; vor dem Schreiben wird der Kopf neu gelesen (anderes Gerät dazwischen → noch einmal zusammenführen, höchstens 3 Durchgänge).
  Ein verlustfreies Zusammenführen legt **keine** Sicherheitskopie an (zwei Geräte im Wechsel füllten sonst den Ring der 10 Kopien in Minuten); nur wenn der Vorgängerstand
  wirklich ersetzt wird (Fingerabdruck ändert sich **und** das Ergebnis enthält nicht alles davon, `LT.merge.covers`) oder beim allerersten Kontakt (Startschutz) kommt er als
  Sicherheitskopie ins Konto bzw. in die Kopien (lokal). „Aus dem Konto laden“, „Sicherheitskopie wiederherstellen“ und der Datei-Import **ersetzen** ausdrücklich – auch das
  Kerndokument im Konto (Marker `cloudSync.replace`, überlebt das Neuladen und das Schließen des Tabs; wiederherstellen/Datei: alle Kern-Dokumente, laden: das eigene). Wird dabei der Konto-Kopf überschrieben
  (Datei-Import, Wiederherstellen), liegt der bisherige Konto-Stand vorher als Sicherheitskopie (Art „server“) im Konto – **einmal je Stand**: eine Kopie mit gleicher Prüfsumme oder gleichem Fingerabdruck (`sig`, ohne Tageszeit) unter den letzten 5 wird nicht noch einmal angelegt (wiederholte Importe füllen den Ring der 10 nicht mit Doppelten).
  Die Ersetzen-Marker überleben Neuladen und Schließen und werden **auch bei unverändertem Stand** abgearbeitet (ein identischer Import verlangt einen Kern-Durchlauf und einen Kopf-Abgleich, die die Marker löschen). Der Marker `all` trägt den Zeitpunkt des Ersetzens (`rt`): er entfernt nur Kerndokumente anderer Geräte, die **nicht neuer** sind (und liest vor dem Löschen noch einmal nach); ein später geschriebenes Kerndokument wird übernommen statt gelöscht, ein Marker ohne Zeitpunkt wirkt wie `own` (nie ein fremdes Dokument löschen).
  **„Alles zurücksetzen“** gilt auch für das Konto (Kopf **und** alle Kerndokumente, auch wenn nie ein Kopf ankam; der Konto-Stand bleibt als Kopie). Dazu setzt `LT.progress.reset()` **zuerst** den Marker `cloudSync.wipe`, dann den Ersetzen-Marker für andere Tabs (die Reihenfolge ist wichtig: ein zweiter Tab desselben Kindes lädt danach neu, sein Start-Abgleich
  sieht den Marker und leert zuerst das Konto, statt den alten Stand zurückzuholen – früher machte er bei 80–150 ms Konto-Latenz das Zurücksetzen rückgängig). Solange der Marker steht, lädt und übernimmt niemand den alten Konto-Stand (auch die Kern-Spur nicht); der nächste Abgleich (Start, live, „Jetzt sichern“, `online`) leert das Konto und löscht den Marker.
  **Konto nicht erreichbar:** das lokale Zurücksetzen gelingt trotzdem sofort, der Marker bleibt, das Konto wird beim nächsten erfolgreichen Abgleich geleert (auch nach einem Neustart); bis dahin bleibt der alte Konto-Stand dort liegen (ein **anderes** Gerät kann ihn weiter laden, siehe „Bekannte Grenzen“). Ein ausdrückliches „Aus dem Konto laden“ / „Wiederherstellen“ hebt den Marker auf.
  Ein Tab, den ein anderer für ersetzt erklärt hat (er lädt gleich neu), schreibt nichts mehr ins Konto. Dass ein
  **anderes** Gerät mit höherem Stand ihn wieder einspielt, sobald es abgleicht, ist gewollt („Zähler sinken nie“). Startschutz: war der lokale Stand beim Start frisch und gab es noch nie
  einen Abgleich, wird ein nicht-leeres Konto nie überschrieben; der Start-Abgleich wird mit Wartezeiten wiederholt (auch die Wiederholung nach einem Netzfehler läuft als Start-Abgleich und lädt den Stand, sie meldet nie „anderer Stand im Konto“).
  Ein frisches Gerät, dessen Konto **nur Kerndokumente** enthält (der Kopf kam nie an), übernimmt sie beim Start (der Übernahme-Zyklus selbst schreibt nichts und räumt nichts auf); Spiel-Einträge daraus sind vollständig (Standardwerte wie `LT.progress.game()`).
  **Ändert die Übernahme den Stand, schreibt das Gerät danach wie nach jeder Änderung:** sein eigenes Kerndokument (nach 0,8 s) und nach 5 s den ganzen Stand (Kopf) – nicht „nichts“. Das erhöht die Zahl der Kerndokumente je neuem Browser um eines (höchstens 8 bleiben). Ist die Weltkarte oder der Elternbereich schon gezeichnet, wird sie nach der Übernahme neu aufgebaut (sonst stünde dort „⭐ 0“); Titelbild und „Wer spielt?“ bleiben stehen und lesen den Stand beim Weitergehen.
- **Speichern:** zwei Spuren. *Kern*: nach 0,8 s Ruhe (spätestens 5 s), eine Liste lesen (nur die kleinen Kern-Dokumente) + **ein** Schreiben; was das Konto mehr weiß (anderes Gerät), kommt nur aufwärts in
  den lokalen Stand. *Ganzer Stand*: 5 s Ruhe, spätestens 15 s (`maxWaitMs`), nur bei geändertem Fingerabdruck. Beim Verbergen/Schließen der Seite (`pagehide`,
  `visibilitychange`) geht genau **eine** Anfrage mit dem Kerndokument ohne Lesen hinaus (nur nach einem erfolgreichen Abgleich); scheitert sie, zählt sie nicht als gesendet (Pause, `online`, dann holt die App sie nach); bei „hidden“ zusätzlich der ganze Stand.
  Kinderwechsel und „Jetzt sichern“ (`saveNow`): erst Kern, dann ganzer Stand. Bei Fehlern wiederholt das Modul im Betrieb mit Pausen von 2, 4, 8 … 60 s und sofort beim
  Ereignis `online`; bei „Aufrufbudget erschöpft“ (`resource_exhausted`) oder „voll“ (`quota_exceeded`) länger (15 s … 5 min). Die Pausen gelten je Spur (Kern / ganzer Stand) getrennt,
  und während einer Pause wird nur vorgemerkt (kein Versuch pro Spielereignis). Je Dokument höchstens ein Schreibvorgang gleichzeitig.
- **Fehler/Timeout:** kein Schreiben, App läuft weiter, Statuszeile zeigt „Konto-Sicherung gerade nicht möglich“.
- **Tests:** Suite `storage`, Dateien `tests/suites/cloud.js` (Stub für `window.claude` mit `?test&cloud=stub`) und `tests/suites/speichern.js` (Zusammenführen als Eigenschaftstest, hartes Beenden, Kerndokument, Wiederholung, Höchstwartezeit, zwei Geräte, zwei Tabs im dichten Takt, altes Konto; außerdem Einstellungs-Stempel `savedAt`, Neuladen nach Wiederherstellen/Import/„Aus dem Konto laden“, Kerndokument je Gerät samt Aufräumen, Zurückhalten bei Fehlern mit künstlicher Uhr, Sicherungsring, Journal-Export/-Import, Wiederaufnahme ohne Web-Locks, Telefon-Ansicht des Wiederherstellen-Dialogs).

### Mehrere Kinder (`js/core/profiles.js`, `js/core/profiles-ui.js`, `LT.profiles`)
Zwei Kinder, zwei Geräte, ein Konto: Jedes Kind hat ein eigenes **Profil** mit eigenem Spielstand. Verwaltet wird
das nur im Elternbereich (hinter der Eltern-Schranke, Karte „Kinder“): anlegen (Name + Tier aus 12), umbenennen,
Tier ändern, löschen (zweistufig, vorher Angebot „Spielstand sichern“), „Dieses Gerät gehört fest: <Kind>“,
Wechsel; dazu das **Alter** (3 bis 12, in der Karte änderbar). Höchstens 6 Kinder, jedes mit **eigenem Tier** (vergebene Tiere sind im Auswahldialog gesperrt: ausgegraut
mit ✓ und dem Namen; beim Anlegen, Ändern und Vereinigen bekommt ein Duplikat automatisch ein freies Tier – das ältere
Kind behält seins). Das Kind selbst kann nichts anlegen oder löschen.

**Start: „Wer spielt?“ bei jedem Start (`LT.profiles.startMode()`)**
Zuerst steht sofort das **Ladebild** (`#lader` in `index.html`, vor den Stylesheets: Flo, Schriftzug, Balken; Marken `LT_LADER.auf(…)`
zwischen den Skripten; nach 25 s oder bei einer fehlenden Datei der Knopf „Noch einmal versuchen“). Es verschwindet mit dem ersten
`LT.ui.screen()`. Danach gibt es drei Fälle:
- **`pick` (Normalfall, auch mit nur einem Kind):** „Wer spielt?“ (Flo: „Wer spielt heute?“) mit den vorhandenen Kindern als
  große Tierbilder (≥ 96 px, Name klein darunter) und einer gleich großen Kachel **„➕ Neu“** (gestrichelter Rahmen, ohne
  Ansage). Dies ist gleich der **erste Bildschirm** (kein Titelbild davor): Der Tipp auf das Tier
  schaltet Ton und Stimme frei und startet das Kind. Flo fragt hier erst auf Tipp auf 🔊, vorher erlaubt der Browser keinen Ton. Bei sechs Kindern entfällt „➕ Neu“.
- **„➕ Neu“** ist durch die **Eltern-Schranke** geschützt (ein Kind kann keinen Namen tippen und keine Zufallsprofile
  anlegen). Danach das Anlage-Formular `UI.showForm`: **Tierbild** (vergebene gesperrt), **Name** (Pflicht, ≤ 20 Zeichen,
  Schrift ≥ 16 px gegen iOS-Zoom), **Alter** (große Zahlenknöpfe 3 bis 12, Pflicht). „Fertig“ legt das Kind an und startet es
  sofort (keine Zusatzfrage), „Abbrechen“ führt zurück zur Auswahl. Fehlt Name oder Alter, steht ein
  Hinweis unter dem Formular (der Knopf bleibt antippbar). Bei offener Tastatur bleibt unter der Karte Platz (Klasse `kb`: `margin-bottom: 55vh` an der Karte, nicht als Innenabstand des Scrollbereichs –
  sonst klebte die Aktionsleiste mitten auf dem Schirm), das Feld wird ohne Weichscrollen nur soweit nötig sichtbar gemacht
  (`scrollIntoView({ block: 'nearest' })`, `scroll-margin` lässt die Leiste frei), Enter schließt die Tastatur.
- **`first` (Erststart):** frische Installation (ein unbenanntes `p1`, nie gespielt, keine Einstellung geändert, kein Alter): statt der Auswahl
  dasselbe Formular, **ohne** Schranke davor („Willkommen!“). **Mit Konto** zeigt ein kurzer Wartebildschirm („Einen Moment …“, heller Kartengrund, hüpfende Punkte, bei „Bewegung reduzieren“ ohne Animation)
  zuerst die erste Konto-Lesung ab (`LT.cloud.registryState()`: `none`/`pending`/`read`/`failed`, höchstens 4 s,
  `LT.profiles.WAIT_MS`); er endet nur mit dem Ende der Lesung (`lt:cloudreg`) oder dem Zeitlimit, nicht schon bei der Kinderliste
  (danach folgt noch der Stand-Abgleich). Das gilt auch für ein frisches Gerät, dessen Liste schon da ist (`LT.profiles.waitForAccount()`:
  Lesung offen und noch nie gespielt). Bei mehreren Kindern liest der Start zuerst nur die Kinderliste (Ergebnis `'wahl'`); der Stand folgt
  für das gewählte Kind nach dem Tipp (`LT.cloud.kidStart`). Hat es auf diesem Gerät noch keinen Stand, wartet der Übergang (sein Tier mit
  hüpfenden Punkten) höchstens 8 s darauf. Der Import beim Start lädt die Seite nicht neu (Ausnahme: der Stand verlangt 3D an/aus anders).
  Zusätzlich hält `LT.profiles.switchTo()` die Wahl sofort fest (`profileActive`). Liegen im Konto schon Kinder, folgt die Auswahl, nie das Formular. Läuft die Lesung nach dem Zeitlimit
  noch (oder ist sie fehlgeschlagen), erscheint das Formular trotzdem, aber „Fertig“ füllt dann **nicht** `p1`, sondern legt ein
  neues Kind mit eigener Id an (`LT.profiles.canFillFirst()`): so überschreibt ein frisches Zweitgerät nie die Identität eines
  Kindes aus dem Konto. Ohne Konto oder nach erfolgreicher Lesung füllt „Fertig“ `p1`. Ein Profil, dessen Einstellungen schon
  von den Vorgaben abweichen (Lernstufe, Tageslimit …), gilt als eingerichtet (Auswahl statt Formular); die Startvoreinstellungen
  zum Alter ersetzen nur Werte, die noch der Vorgabe entsprechen. Ab Alter 7 (Klasse 1) setzt der Start die Freischaltung still
  (keine Feier „Hurra, jetzt sind alle Inseln aus Teil eins offen!“ beim ersten Besuch der Weltkarte). „Fertig“ füllt das Standardprofil `p1` (kein Neuladen,
  Spielstand und Schlüssel bleiben die bisherigen), „Später“ behält das unbenannte `p1` (nichts wird gespeichert; solange noch
  nichts gespielt wurde, erscheint das Formular beim nächsten Start wieder). **Bestandsnutzer** (Sterne, Sticker, Spiele,
  Name im Spielstand oder in der Liste, Reise-/Forscherbuch-Stand) sind nie „frisch“: sie sehen die Auswahl mit ihrem Kind
  + „➕ Neu“, der Spielstand bleibt unverändert, ein fehlendes Alter bleibt leer und ändert nie Einstellungen. Kommt die
  Kinderliste erst nach dem Start aus dem Konto (frisches Zweitgerät), wird ein noch leeres Formular zur Auswahl
  (nichts doppelt anlegen); ein schon begonnenes bleibt stehen. **Platzhalter-`p1`** (unbenannt, nie gespielt, kein Alter, neben anderen Kindern; Rest einer Anlage bei offener oder fehlgeschlagener Konto-Lesung): erscheint nicht in „Wer spielt?“, im Wechsel-Dialog und in der Kopfzeile (`LT.profiles.isGhost`/`shown`), bleibt aber in der Registry (nur Anzeige, **kein Grabstein**: ein Grabstein `p1` würde ein Konto-`p1` „Anna“ auf allen Geräten löschen). Im Elternbereich ist er als Zeile „Platzhalter, nie gespielt“ sichtbar (ohne Wechseln/Sichern; Löschen nur ohne Konto oder nach gelesenem Konto), die Obergrenze von 6 zählt ihn mit. Bekommt `p1` aus dem Konto einen Namen, ist es wieder ein echtes Kind und erscheint sofort. Ein einmal gesetztes Alter lässt sich im Elternbereich nur ändern, nicht auf „leer“ zurücksetzen (das Konto-Merge behält ein bekanntes Alter).
- **`play`:** das Gerät ist **fest** einem Kind zugeordnet („Dieses Gerät gehört fest“, bewusste Ausnahme, Standard aus,
  auch mit nur einem Kind einstellbar; der Elternbereich sagt, dass dies die Regel „beim Start immer fragen“ aufhebt) oder in
  dieser Sitzung wurde schon gewählt (auch nach Neuladen).
- **Testmodus:** `?test` bleibt unberührt (Auswahl nur bei mehreren Kindern, `?profile=<id>` wie bisher); der
  Test-Schalter **`&picker=1`** zeigt den echten Start auch bei einem Kind (Auswahl bzw. Erststart-Formular).
- **Titelbild nur noch, wenn es nichts zu wählen gibt** (Gerät fest zugeordnet, Erststart, in dieser Sitzung schon gewählt).

**Alter → Startvoreinstellungen** (`Pr.AGE_PRESETS`, `Pr.presetFor(age)`; Registry-Feld `age`, Konto-Dokument `profiles` und
Merge inklusive; ein bekanntes Alter geht beim Vereinigen nie verloren). Gilt nur für **neue** Kinder: beim ersten Laden ihres
Spielstands (`progress.js`, `seedName`) bzw. beim Erststart sofort. Im Elternbereich bleibt alles änderbar; das Alter dort zu
ändern ändert **keine** Einstellungen. Der Hinweis „Lernstufe und Tageslimit prüfen“ erscheint nur noch für Kinder ohne Alter.

| Alter | Lernstufe | Bewegungspause nach | Tageslimit | Gedanke |
|---|---|---|---|---|
| 3 | Vorschule | 10 Min. | 15 Min. | sehr kurze Einheiten |
| 4 | Vorschule | 10 Min. | 20 Min. | |
| 5 | Vorschule | 15 Min. | 30 Min. | Kita-Stoff, Flos Reise Teil 1 |
| 6 | Vorschule | 15 Min. | 30 Min. | letztes Vorschuljahr: Reise Teil 1 (Teil 2 öffnet danach von selbst) |
| 7 | Klasse 1 | 20 Min. | 30 Min. | Schulkind: Kita-Inseln frei, Reise Teil 2 inkl. „Startklar“ |
| 8 | Klasse 1 | 20 Min. | 45 Min. | Klasse 1 ist die höchste Stufe |
| 9 | Klasse 4 | 30 Min. | 45 Min. | Lesekind: Text sichtbar, Vorlesen nur auf Tipp, keine Kinderhilfen |
| 10 | Klasse 4 | 30 Min. | 45 Min. | wie 9 |
| 11 | Klasse 4 | 30 Min. | 45 Min. | wie 9 |
| 12 | Klasse 4 | 30 Min. | 45 Min. | wie 9 |

Es gibt die Lernstufen „Vorschule“, „Klasse 1“ und „Klasse 4“ (`settings.stage`, Rang 0/1/2 über `LT.progress.stageRank()`; alle
Stufen-Prüfungen der App laufen über den Rang). Bis Alter 8 bleibt „Sprechblasen-Text zeigen“ aus (Nichtleser-Vorgabe); ab 9 sind
Text sichtbar, Vorlesen nur auf Tipp und die Kinderhilfen (Vormachen, Wort-Einführung, Zwei-Tipp-Vorschau) aus (siehe „Klasse 4“).

**Hinweise für Eltern**
- **Geschwister können sich umentscheiden:** Wer nach „Wer spielt?“ ein anderes Tier antippt, wechselt. Damit
  sich niemand versehentlich in den Spielstand des anderen spielt, kann man bei Geräten, die immer einem Kind
  gehören, **„Dieses Gerät gehört fest: <Kind>“** (Elternbereich → Einstellungen → Kinder) bewusst einschalten. Dann startet das Gerät
  ohne Nachfrage mit diesem Kind (hebt „beim Start immer fragen“ für dieses Gerät auf; Standard: „Niemand“).
- **Neues Kind:** Lernstufe und Tageslimit gelten **je Kind** (Einstellungen liegen im Spielstand des Kindes). Mit Alter
  (Auswahl-Formular immer, in der Karte „Kinder“ optional) sind sie aus der Tabelle oben vorbelegt. Ohne Alter erinnert
  die Karte „Kinder“ (bis „Erledigt“): „Lernstufe/Tageslimit für <Kind> prüfen“ – erst zu dem Kind wechseln, dann einstellen.
- **Orientierung:** Bei ≥ 2 Kindern zeigt der Elternbereich (Überblick, Lernstand, Pädagogik, Einstellungen) oben eine feste
  Kopfzeile „🦊 <Name> (spielt gerade)“ mit „Wechseln“; die Rückfragen „Alles zurücksetzen“, „Aus dem Konto laden“,
  „Sicherheitskopie wiederherstellen“ und „Sicherung laden“ nennen Name und Tier. Auf der Weltkarte steht in der Kopfzeile
  ein kleines Tier-Chip (nur Bild, nicht antippbar), damit das Kind sich erkennt.

- **Start:** siehe „Start: Wer spielt? bei jedem Start“ oben (einmal je Sitzung; „Wer spielt heute?“ ist ein ganzer
  aufgenommener Satz, Paket `common-6`; die Kachel „➕ Neu“ und das Formular haben bewusst keine Ansage). Ist das Gerät fest
  zugeordnet, geht es direkt los (ein Wechsel im Elternbereich gilt trotzdem für die laufende Sitzung). Die Konto-Sicherung
  hält nur bei MEHREREN Kindern ohne Wahl Änderungen zurück (`Pr.ambiguous()`), mit einem Kind gibt es nichts zu verwechseln.
- **Zweitgerät (Kernszenario: 2 Geräte, 2 Kinder, ein Konto):** Ein frisches zweites Gerät startet zuerst als `p1`, lernt
  die Kinderliste erst aus dem Konto kennen. Sobald die Liste auf ≥ 2 Kinder wächst, in dieser Sitzung noch niemand
  gewählt hat und das Gerät nicht fest zugeordnet ist, erscheint **noch vor dem Spielen „Wer spielt?“** (auf der
  Weltkarte sofort, am Titelbild beim Tippen, aus einem Spiel erst bei der Rückkehr – nie mitten im Spiel). Bis zur Wahl
  **schreibt `LT.cloud` nichts** (`Pr.ambiguous()` → `unconfirmedKid`, Zähler `stats.held`): Der Stand von Kind 1 im Konto
  bleibt unberührt, zurückgehaltene Änderungen werden nach der Wahl (`lt:picked`) nachgeholt. Lesen/Importieren (Startschutz)
  bleibt erlaubt. Offen: Was ein Kind in dieser Zeit im Spiel lokal als `p1` gesammelt hat, bleibt lokal bei `p1`.
- **Wechsel ohne Neuladen (`LT.app.wechsleKind`), Reihenfolge ist Pflicht:** Offenes schreiben (und, wenn gespielt wurde, höchstens 3 s ins
  Konto sichern) → `LT.cloud.halt()` bricht jeden laufenden Abgleich ab und wartet, bis nichts mehr läuft → `LT.progress.entlade()` →
  `LT.store.useProfile(id)` → Stand laden → `LT.cloud.kidStart()` → Inseln tauschen (`LT.w3d.neueInseln`, nur bei anderer Lernstufe;
  Grafikspeicher der alten Inseln wird freigegeben) → Weltkarte → Ereignis **`lt:kind`**. Wer im Modul etwas **je Kind** merkt
  (z. B. „schon vorgestellt“), muss es bei `lt:kind` zurücksetzen. Misslingt ein Schritt oder braucht das Kind eine andere
  Grafik-Einstellung, lädt die Seite als Notweg neu und startet das gewählte Kind.
- **Schlüssel (zentral in `LT.store`, kein Spiel kennt das Schema):** `p1` nutzt die bisherigen unpräfixierten
  Schlüssel (`profile`, `reise`, `reise-schule`, `wissenKarten`, `ausmalen-*`, `texte`, `nlHints`, `cloudSync` …), jedes weitere
  Profil `p:<id>:<schlüssel>` für ALLE. Geräteweit (immer unpräfixiert, nie im Konto): `voiceName`,
  `naturalVoiceOn`, `profiles` (Liste), `profileActive` (aktives Kind), `profileDevice` (Gerät fest bei Kind X).
- **Liste** (`profiles`): `{ v, list: [{ id, name, avatar, age?, created, u }], extra, tombs: { id: ms }, purged, cpurged, savedAt }`.
  `u` = letzte Änderung von Name/Tier/Alter; `age` fehlt bei Bestandsprofilen. Ohne gespeicherte Liste gibt es virtuell nur `p1`. Obergrenze 6 gilt auch beim
  Vereinigen zweier Geräte: die **ältesten** (`created`) bleiben in `list`, **Überzählige liegen in `extra`** (gehen nie
  verloren, stehen als Hinweis in der Karte „Kinder“ und rücken nach dem Löschen eines Kindes nach; auch im Konto-Dokument).
  Sind alle Kinder gelöscht, entsteht ein Ersatzkind mit **stabiler Id** (`p1`, sonst `pz<letzter Grabstein>`; auf jedem Gerät
  und nach jedem Neuladen gleich).
- **Konto (`LT.cloud`):** je Profil ein eigener Stand. `p1`: Dokumente unverändert (`state`, `s-<hash>`,
  `backup-<ms>`, `b<ms>-<i>`); andere Kinder mit Präfix `<id>.` (`pk2.state`, `pk2.s-<hash>`, `pk2.backup-<ms>` …).
  Zusätzlich das Dokument `profiles` (Liste + Grabsteine). Abgeglichen wird nur das **aktive** Profil dieses Geräts
  plus die Liste; Marker `cloudSync`, „frisch“-Schutz, „Fortschritt entscheidet“, Sicherheitskopien, Wiederholung
  gelten je Profil. Listen werden nach `id` vereinigt (nie ein Kind verloren, die neueste Namens-/Tieränderung
  gewinnt); gelöscht wird nur mit Grabstein. Beim Löschen verliert das Kind seine Konto-Dokumente bis auf eine
  letzte Sicherheitskopie (`kind: 'deleted'`, mit Namen des Kindes); andere Geräte entfernen es beim nächsten Abgleich.
  Aus dieser Kopie holt der Elternbereich über **„↩ Gelöschtes Kind wiederherstellen“** (nur mit Konto und nur, wenn eine Kopie
  da ist) das Kind als **neues** Kind zurück (neue Id, der Grabstein bleibt; Sterne, Reise, Forscherbuch, Ausmalbilder;
  Tier neu vergeben). Die Kopie ist der Stand der letzten Konto-Sicherung – ohne Konto bleibt nur die Datei.
- **Löschen, Sichern und Laden:** „⬇ Spielstand sichern“ (vor dem Löschen und je Kind) schreibt den **kompletten** Stand
  des Kindes als Datei `{ lernwelt: 'kind', v: 2, kid: { id, name, avatar }, keys: { profile, reise, reise-schule,
  wissenKarten, ausmalen-*, texte, nlHints } }` (ohne Abgleich-Marker). „⬆ Sicherung laden“ liest diese Datei vollständig ein (alle
  Schlüssel des spielenden Kindes werden ersetzt; es behält seinen Namen) und weiterhin das bisherige reine Profil-Format
  (nur das Profil wird ersetzt). Bei mehreren Kindern fragt „Sicherung laden“ mit Name und Tier nach und **warnt**, wenn die
  Datei erkennbar zu einem anderen Kind gehört (Kennung/Name im Inhalt, sonst der Dateiname). Der Knopf „Fortschritt sichern“
  im Bereich „Daten“ schreibt weiter nur das Profil; stehen Texte im Schreibheft, den kompletten Stand. Die Dialogtexte sagen, was wirklich bleibt (mit Konto: letzte Kopie im
  Konto; ohne Konto: nur die Datei).
- **Zweites Gerät einrichten:** Gerät öffnen (es lernt die Kinder aus dem Konto kennen), im Elternbereich
  „Dieses Gerät gehört fest“ auf das Kind stellen – ab dann startet es direkt mit diesem Kind (bis dahin fragt es „Wer spielt?“, siehe Zweitgerät).
- **Testmodus:** `?test` ohne weiteres: ein Profil, unveränderte Schlüssel; `&profile=<id>` wählt nur im Testmodus
  einen Namensraum. Tests: Suite `storage`, Dateien `tests/suites/profiles*.js` (`--job=profiles,profiles-ui,profiles-cloud,profiles-start`;
  `profiles-start`: Auswahl bei jedem Start, „➕ Neu“ + Schranke, Formular, Altersabbildung, Erststart, Bestandsnutzer, Gerät fest,
  Konto-Liste mit Alter, Layout/Tastatur).

### Tests
```bash
cd vorschul-lernwelt
node tests/smoke.js --quiet             # alles, parallel; nur Fehler und Zusammenfassung
node tests/smoke.js --quiet --geaendert # nur, was zu den geänderten Dateien gehört (Arbeitsstand gegen HEAD) – für zwischendurch
node tests/smoke.js --quiet --geaendert=master   # … gegen einen anderen Git-Stand
node tests/smoke.js --suite=games,unit  # nur bestimmte Suiten
node tests/smoke.js --suite=storage --job=speichern,cloud   # nur bestimmte Prüfungen (Name, Gruppe oder gekürzter Name)
node tests/smoke.js --game=<id> --repeat=3   # nur dieses Spiel, jede Stufe dreimal
node tests/smoke.js --quiet --verbose   # dazu Sekunden und Prozessorzeit je Prüfung, am Ende die zehn langsamsten
node tests/smoke.js --workers=4         # Zahl der Arbeiter (Standard: einer je Prozessorkern)
node tests/smoke.js --frisch            # auch unveränderte Rechnungen neu rechnen
node tests/smoke.js --quiet --zeiten    # Laufzeiten festhalten (tests/lib/zeiten.json): danach laufen die langen Prüfungen zuerst
node tests/smoke.js --real              # echte Mausklicks statt Klicks im Seitenkontext (langsamer)
node tests/smoke.js --shots=out         # Screenshots je Spiel und Stufe (mit echten Klicks)
node tests/lint-alle.js                 # alle Lints (tests/lint-*.js) nebeneinander, eine Zeile je Lint; --nur=atlas,k4 für einzelne
node tests/lint-k4.js                   # Aufgaben-Erzeuger des Dojos prüfen (Schema, Lösung, Duplikate, Stufen), ohne Testlauf der App
```

**Warum der Lauf schnell ist (und was man beim Schreiben neuer Prüfungen beachtet):**
- **Zeitraffer** (`tests/lib/tempo.js`): Die Uhr der App läuft 6-mal so schnell. Auf Zustände warten (`waitForFunction`), nicht auf feste Zeiten; was nur kurz zu sehen ist
  (900 ms Rückmeldung = 150 ms echt), im Browser beobachten statt aus Node nachzufragen. Vor dem Messen von Größen `await window.__ruhe()` (wartet auf das Ende aller Einblendungen).
  Nur wo echte Zeit das Prüfobjekt ist, bekommt der Job in `tests/suites/checks.js` `tempo: 1` (z. B. `speichern-tabs…`: Schreibvorgänge und Sperren zwischen mehreren Tabs).
- **Arbeiter:** Jede Prüfung läuft in einem von mehreren Node-Prozessen mit eigenem Browser (Standard: einer je Prozessorkern; mit 4 und 6 Arbeitern auf 4 Kernen dauerte der volle Lauf gemessen 16 bis 19 Minuten, während andere Programme mitrechneten, vorher etwa 2,3 Stunden). Eine lange Prüfung wird in Teile zerlegt (`tests/lib/teile.js`), damit keine allein übrig bleibt;
  der gemeinsame Name (`gruppe`) startet alle Teile.
- **Seitenaufrufe** sind das Teuerste. Der Testserver (`tests/lib/server.js`) liefert `index.html` mit eingesetzten Skripten und Stylesheets und kurze Klänge statt der echten Aufnahmen.
  Ausnahmen am Job: `dateien: 'einzeln'` (Auslieferung wie im Betrieb), `stimmen: true` (echte Aufnahmen). `embed` und `sw` prüfen die echten Dateien.
- **Rechnungen ohne Browser** (Eigenschaftstests mit festen Startwerten: `code-regeln…`, `lesen-kern-…`, `lesen-speichern-rechnung`) werden nur neu gerechnet, wenn sich eine der gelesenen
  Dateien geändert hat (`tests/lib/gemerkt.js`, Ablage im Temp-Ordner, nur bestandene Ergebnisse). Die Zusammenfassung nennt, wie viele übernommen wurden.
- **Nichts malen:** Die Seite ist im Test durchsichtig (`unsichtbar` in `tests/lib/tempo.js`, nur `<html>`); Maße, Klicks, Animationen und berechnete Stile bleiben. Jobs mit Bildschirmfotos tragen `malen: true`.
- **Eine Uhr je Prüfung:** Das geraffte Datum läuft ab dem Beginn der Prüfung für alle ihre Seiten gleich und beim Neuladen nie rückwärts. Rechenzeit in Node mit `process.cpuUsage()` messen, nicht mit der Uhr.
- **3D** (`tests/lib/drei.js`): gezeichnet wird mit weniger Bildpunkten, übersetzte Shader bleiben beim Szenenwechsel erhalten; Draw-Calls, Dreiecke und Schilder sind unverändert. `start(page)` lässt
  außerdem Bilder aus, die niemand ansieht (`__sparsam(false)` zeichnet wieder jedes); `blind(page)` vor dem Laden zeichnet gar nichts, bis `sehend(page)` kommt – nur für Prüfungen, denen es um Schilder, Knöpfe oder Speicher geht.
- **Zweiter Versuch:** Was scheitert, läuft am Ende allein, in echter Zeit und mit einzelnen Dateien noch einmal. Erst dann zählt es als Fehler; sonst steht es unter „Erst im zweiten Versuch bestanden“.

| Suite | Prüft |
|---|---|
| `games` | jedes Spiel auf jeder Stufe automatisch durchspielen, ohne Konsolenfehler |
| `app` | Weltkarte, Inseln, Flos Reise Teil 1 und 2, Kino, Forscherbuch, Album, Elternbereich |
| `klasse4` | Lesekind (Klasse 4), dazu die Jobs `rundherum` (Lernstufe und Alter, Tagesabenteuer, Elternbereich, Malwerkstatt) und `stufenlogik` (Startstufen, „Gemischt“, Untergrenze, alte Stände); Geometrie, Wortarten und Schreib-Schmiede: `geo-…`, `wort4-…`, `schreiben-…` mit `logik` in Node und sieben Bildschirmgrößen auf einer Seite (Helfer `tests/lib/k4-station.js`); außerdem: Aufgaben-Erzeuger als Eigenschaftstest (je Fertigkeit ≥ 1000 Aufgaben, Lösung unabhängig nachgerechnet, keine Wiederholung in Folge, Stufen steigen), Zahlwörter, Treppe/Wiederholung, Zahlenblock, Zusammenführen der Fertigkeiten, Export/Import, Lesemodus, Karte je Lernstufe, Dojo spielen, Umstellknopf, Passwort echt (richtig/falsch/Sperre), Zeit freischalten (bleibt nach Neuladen, nur für das Kind), Layout in fünf Größen (iPhone/iPad, hoch/quer); je Klasse-4-Spiel eigene Jobs (`…-logik`, `…-spielen`, `…-layout`; die 3D-Inseln und Wahrzeichen gemeinsam in `mathe4-welt` und `k4-welt`), auch für Satz-Werkstatt, Lese-Labor, Kartenmeister (`atlas-…`), Fahrrad-Profi (`rad-…`) und English Corner (`english-…`) |
| `data` | Inseln ↔ Spiele, Metadaten jedes Spiels, Filme (Quiz mit genau einer richtigen Antwort, Video und Vorschaubild erreichbar), Reise-Stationen (Spiel + Stufe vorhanden, Spiralen ohne Lücke, Reihenfolge-Regeln, Buchstaben-Lehrgang vs. Wortliste von Erstes Lesen, neue Buchstaben-Pakete ≤ 5, Groß/klein nur mit eingeführten Buchstaben, P D K F W vor Silbenlesen, Uhr 1 gedeckelt), gesprochene Sätze (Startklar-Einleitung/-Geschichte, 🌱-Tipps, Vormachen in `speechTexts()`), Sticker |
| `unit` | Zahlwörter, Sterne/Sticker, Sterne nachtragen, Wiederholungsplan, Stufen-Grenzen, Export/Import, Rückfrage-Dialog, Dialoge und Fokus (Barrierefreiheit), Beschriftungen im Elternbereich, Doppeltipp-Schutz, Reise (Schlüssel mit params, Score < 0,6 bleibt offen und wird leichter – Stufe tiefer oder flow −1 mit Untergrenze –, 2. Runde schließt als „durchgespielt“, Ansage passt zu „Nochmal“, Startklar bei nur durchgespielten Grundlagen, ctx.params/Stufen-Deckel, alte Spielstände, Brücke, Teil 2 gesperrt, Voraussetzungen 🌱, 🌱-Tipp gesprochen/einmal am Tag/Spiel startet trotzdem), Vormachen beim ersten Kontakt (zählt nicht, danach volle Runde, Einstellung aus, im Testmodus aus, Ansage nur mit Ziel, mehrschrittig, Ziehen über `demoStep`), Startklar: Silben bauen als Brücken-Station vor erstes-lesen |
| `storage` | Fortschritt bleibt nach Neuladen, Wiederherstellen aus IndexedDB (ganz/teilweise geleert), Sofort-Sichern, Zurücksetzen; Konto-Sicherung mit Stub (`&cloud=stub`): Erstladen, Import (209 Sterne), Zusammenführen statt „höher gewinnt“, Sicherheitskopien (max. 10), Fehler/Timeout/`fromCache`, `db = null`, Drosselung, Doc-Aufteilung, Elternbereich; Speichern: Eigenschaftstest des Zusammenführens (idempotent, vertauschbar, zusammensetzbar), hartes Beenden nach Sticker/Stern/Kiste/Karte/Station/Einstellung/Vokabel/Runde, Kerndokument < 2 s und < 3 KB, Wiederholung/Backoff/`online`, Höchstwartezeit, `pagehide` = eine Anfrage, zwei Geräte, zwei Tabs, altes Konto-Format; Runde 4: Ersetzen mit zweitem Tab (Datei, Konto), Zurücksetzen mit zweitem Tab und Latenz, Zurücksetzen ohne Konto, identischer Import, hängender Marker, Zufallsschlüssel der Tabs (17 Tabs, ohne Locks, abgelehnter Lock), Start-Übernahme, doppelte Kopien, Zähler |
| `embed` | App eingebettet wie im Artefakt (fremder Ursprung, iframe ohne Pop-ups); kein `confirm()/alert()` im Code |
| `layout` | Handy, Tablet hoch/quer: kein Bildschirm und kein Spiel ragt seitlich heraus |
| `voice` | Stimmpakete vollständig und benutzt (Map ↔ Paketdateien), Spiel-Einleitungen und Film-Sätze aufgenommen, feste Reise-Sätze und `tests/voice-required.json` ganz aufgenommen |
| `gym` | Stationen der Klasse 5: Rahmen (Eingabe, Aufgabentypen, Runde) und je Station `…-logik`, `…-spielen`, `…-layout` |
| `3d` | 3D-Welt, Flos Reise und Spielinseln in 3D (`reise3d-…`, `inseln3d-…`), Kinderwechsel, Code-Labor in 3D, Budget (Draw-Calls, Dreiecke), Rückfall auf die flache Ansicht |
| `schrift` | Vorschule und Klasse 1: überall nur Großbuchstaben, jedes Spiel auf jeder Stufe |

Die vorgemerkte Fehlaufgabe (`rep`) speichert Art und Bauplan der Aufgabe, aus dem sie neu aufgebaut wird; ihre Größe im Profil wurde nicht gemessen. Die Abzeichen-Prüfung erlaubt 20 bis 60 Abzeichen (die Grenze gilt für die Liste der Klasse 4, nicht für die drei der Klasse 5; mit der Satz-Werkstatt von 40 auf 60 angehoben, weil dort das Abzeichen „Satzbaumeister“ dazukam; das Lese-Labor bringt „Leseratte“, der Kartenmeister „Kartenmeister“, jetzt 41 Abzeichen, mit Fahrrad-Profi 42 und Englisch-Profi 43): ein weiteres Spiel mit eigenem Abzeichen braucht eine bewusste Prüfung dieser Grenze in `tests/suites/sammeln.js`.

Voraussetzung: Node.js und Playwright mit Chromium.

### Design-Tokens (css/theme.css, css/base.css)
`css/theme.css` lädt nach der Spiel-CSS und legt den Glas-&-Bonbon-Look über alle Bildschirme.
Neue Oberflächen sollten diese Tokens benutzen statt eigener Werte:

| Token | Bedeutung |
|---|---|
| `--font-display` / `--font-ui` | Fredoka für Titel, Knöpfe, Zahlen / Systemschrift für den Elternbereich (Fließtext bleibt `--font`, Andika) |
| `--glass`, `--glass-strong`, `--glass-edge`, `--glass-blur`, `--glass-line` | Glasflächen: Füllung (normal/kräftig), heller Rand, Hintergrund-Unschärfe, innere Lichtkante |
| `--edge`, `--edge-dark` | „Bonbon“-Unterkante (der feste Schatten unter Karten und Knöpfen) |
| `--sh-1`, `--sh-2`, `--sh-3` | weiche Schatten klein/mittel/groß (Karten, Dialoge) |
| `--sh-chip`, `--sh-round`, `--sh-round-press` | Schatten für kleine Chips und runde Knöpfe (gedrückt) |
| `--drop-s` | kleiner Schlagschatten für Symbole/Emoji (`filter: drop-shadow` vermeiden – teuer) |
| `--gloss` | Glanzlicht oben links als Hintergrund-Ebene |
| `--btn-c`, `--btn-ink`, `--btn-edge` | Knopf-Farbe, Schrift, Unterkante – eine Knopfvariante setzt nur diese drei |
| `--topbar-h`, `--bar-top`, `--bar-bottom` | Höhe und Unterkante der Kopfleiste (Spielbühne und Overlays beginnen darunter) |
| `--radius-s/--radius/--radius-l`, `--spring`, `--ease-out` | Rundungen und Bewegungskurven |

Spielgrößen (`css/base.css`, auf Tablets in `theme.css` größer): `--tile`, `--tile-s`, `--tile-l`,
`--tile-label`, `--emoji-big/-mid/-small`, `--prompt-font`, `--prompt-min-h`, `--gap`.

### Bedienung für Kinderhände (js/core/ui.js)
- **Doppeltipp-/Geister-Klick-Schutz:** Nach jedem Bildschirmwechsel und jedem neuen Dialog
  verwirft `LT.ui` für `LT.ui.tapGuard` ms (450, im Testmodus 0) Klicks aus Finger/Maus –
  ein zweiter schneller Tipp startet so nicht das Spiel, das jetzt unter dem Finger liegt.
  Tastatur und programmatische Klicks (`element.click()`, Tests) bleiben unberührt.
- **Dialoge** (`LT.ui.overlay(content, { cancel })`): `role="dialog"`, `aria-modal`, Titel über
  `aria-labelledby`, Fokus springt hinein und bleibt dort (Tab), `cancel` = Escape; beim
  Schließen kehrt der Fokus zurück. Nach einem Bildschirmwechsel liegt der Fokus auf der
  Überschrift; Flo (`.mascot`) ist per Tab erreichbar und reagiert auf Enter/Leertaste.
- **`LT.ui.onLeave`** (einmalig): läuft vor dem nächsten Bildschirm (z. B. Nachtstimmung des
  Tageslimits beenden).
- Flo in der Ecke verdeckt beim Öffnen keine Kartentitel (Insel: `.area-hero` wird angepasst,
  auch flach; Album: Abstand oben und Platz in Flo-Höhe am Ende).

### 3D-Welt (three.js)
Die Lernwelt ist eine Inselwelt im Meer: Hinter der Oberfläche liegt eine Vollbild-Leinwand,
auf der Himmel, Meer, die Inseln der Lernbereiche und Flos Heimatinsel gerendert werden. Die
Kamera fliegt zwischen „Orten“: Start (Flos Insel als Bühne), Weltkarte (die Inseln *sind* die
Karte, mit schwebenden Namensschildern), Insel (oben die Insel, darunter die Spielkarten),
Spiel (Insel als ruhiger Hintergrund hinter einer Glas-Bühne), Flos Reise (Insel des Kapitels)
und ein ruhiger Himmel (Album, Forscherbuch, Pause, Elternbereich – dort ruht die Welt, um
Akku zu sparen). Alles Spielerische bleibt DOM: barrierearm, vorgelesen, testbar.
```
vendor/three.min.js          three.js r187 + Addons als klassisches Skript (window.THREE), wird bei Bedarf nachgeladen
js/world3d/core.js           Kern und VERTRAG (Kopfkommentar): Start, Kamera-Orte, Schilder, Antippen, Qualität
js/world3d/kit.js, env.js    gemeinsamer Bausatz, Himmel/Meer/Licht
js/world3d/islands/<id>.js   je Lernbereich eine Insel (hub = Flos Heimatinsel)
js/world3d/flo.js, fx.js     3D-Flo und Effekte
css/world3d.css              Ebenen im 3D-Modus (Durchklicken, Inselschilder, Glas-Flächen)
tools/three/build.mjs        baut vendor/three.min.js (cd tools/three && npm install && npm run build)
tools/three/preview.js       Vorschau als Bild, z. B. --screen=home --ui --w=390 --h=844 --out=bild.png
```
Jeder Bildschirm nennt seinen Ort über `LT.ui.screen({ place, frame })`; `frame` ist der freie
Bildbereich, in den die Kamera den Ort einpasst. Ohne WebGL, im Testmodus und mit der
Einstellung „Aus“ bleibt die flache Ansicht (alle Aufrufe sind dann harmlos).

**Weltkarte:** Die Inseln stehen in drei versetzten Reihen (vorne die mittleren Vorschul-Inseln,
in der Mitte Flos Insel mit je zwei Nachbarn, hinten Schule und Kino) – jede vor einer Lücke
der Reihe dahinter. Die Kamera blickt filmisch schräg (3/4-Blick wie der Startbildschirm): Quer
liegen der Horizont und die fernen Berge knapp unter bzw. hinter der HUD, alle Inseln sind im
Bild und unten angelegt. Hoch füllt ein mittlerer Streifen den freien Bereich, der Rest wird mit
Pfeilen oder Wischen geschoben. Der freie Bereich beginnt an der Unterkante der HUD-Karten (live
aus dem DOM). Die Schilder sind kompakte Glas-Pillen am Strand vor jeder Insel; sie weichen
einander, den Wahrzeichen und Flo in der Ecke aus, bleiben unter der HUD und neben den Pfeilen
und blenden aus, wenn ihre Insel seitlich aus dem Bild geschoben ist (`.w3d-off`, dazu
`data-w3d-off="left|right"` – die Pfeil-Knöpfe zeigen dann die Symbole dieser Inseln; per
Tastatur-Fokus schiebt die Karte wieder hin). Ihre unsichtbare Trefferfläche ist auch nach der
Tiefen-Skalierung mindestens 44 px hoch; ein Wischen, das auf einem Schild beginnt, schiebt die
Karte. Die Inseln selbst sind antippbar – ausgeführt im `click` der Leinwand (nicht schon bei
`pointerup`), damit der Kompatibilitäts-Klick des Browsers nicht auf dem neuen Bildschirm landet.
**Hochformat-Startlage:** vom Start aus steht zuerst die erste Kita-Insel (Zahlenland) links im
Bild, zurück von einer Insel deren Insel. **Handy quer** (Höhe ≤ 520 px): die HUD ist eine
Zeile kompakter Chips, die Schilder sind kleiner und weichen auch auf die eigene Insel aus.
**Insel:** unter mehreren Blickrichtungen die ruhigste Rahmung – keine nähere Insel verdeckt die
eigene oder liegt groß im Vordergrund, möglichst keine wird oben angeschnitten.
**Start hoch:** enger auf Flo, damit er groß und mittig steht. **Welt-Flo:** zwei Fassungen an
derselben Stelle, auf der Karte (Flo nur ~25 px) die leichte (`W.flo.lod()`: ~2,4k statt 6,3k
Dreiecke, 2 statt 9 Schattenwerfer). **Schatten:** weiche Kanten ohne Pixelrauschen (3×3-PCF
auf festem Raster statt der gedrehten Vogel-Scheibe von three.js; `W.smoothShadows`).
**Diagnose:** `W.debug()`, `W.debugPixels()`, `W.flo.lod()`, `W.flo.sleep(on)` (Nickerchen beim
Tageslimit), `W.fx.debug()` (u. a. `hole`: Rechteck des offenen Dialogs, hinter dem Konfetti
verschwindet).
**Schalter:** Elternbereich → Einstellungen → Grafik → „3D-Welt: Automatisch / An / Aus“
(Automatisch = nur mit Grafikbeschleunigung; wirkt nach kurzem Neuladen, Diagnose mit Qualität
und Bildrate). Für Entwickler: `?3d=1` erzwingt 3D (auch mit `?test`), `?3d=0` schaltet aus,
`?3d=auto` beachtet im Testmodus die Einstellung. Die Bildqualität (Auflösung, Schatten) passt
sich selbst an die Bildrate an. **Tests:** Suite `3d` (`node tests/smoke.js --suite=3d`) startet
die Welt per SwiftShader (WebGL ohne Grafikkarte) und prüft Inseln, Bilder, den Ort jedes
Bildschirms, Schilder der Weltkarte (quer alle im Bild, unter der HUD, nicht übereinander; hoch
nie angeschnitten und nicht unter den Pfeilen, Fokus schiebt die Karte, ausgeblendete nicht
antippbar; Handy quer kompakte HUD und antippbare Schilder), Antippen von Schild und Insel,
Ruhemodus, Bildinhalt und Budget (< 200 Draw-Calls, < 150 000 Dreiecke), den leichten Welt-Flo
sowie die Einstellung „Aus“. Mehrere Vorschaubilder: `tools/three/preview.js --screen=home --ui` je
Viewport (`--w/--h`).

### Sprachaufnahmen neu erzeugen
Nötig, wenn Texte geändert oder Spiele hinzugefügt wurden. Voraussetzung: Python 3.10+ mit
`pip install pocket-tts` (Stimme `juergen`, Sprache Deutsch – dieselbe Stimme wie alle Aufnahmen),
ffmpeg, Node.js mit Playwright; für die Hörprobe per Spracherkennung zusätzlich `pip install faster-whisper`.

**Neue Sätze ergänzen** (der normale Weg – vorhandene Aufnahmen bleiben unverändert):
```bash
node tools/collect-speech.js --repeat=15 --out=said.json       # alles einsammeln (Spiele, Reise-Stationen mit params, Bildschirme)
#   nur einzelne Spiele: --game=buchstaben,anlaut   nur Bildschirme/Reise: --no-games
node tools/build-voice.js missing --in=said.json --wav=wav --out=jobs.json   # Sätze ohne eigene Aufnahme
python3 tools/tts_generate.py --jobs jobs.json --voice juergen  # aufnehmen (parallel: --shard 0/2, 1/2)
python3 tools/voice-asr.py --jobs jobs.json --json asr.json     # prüfen: Spracherkennung + Länge/Stille/Clipping
node tools/build-voice.js add --in=said.json --wav=wav --pack=<neuer-name>   # neues Paket + index.js ergänzen
node tools/voice-check.js --in=said.json --only=fehlt,teile     # Kontrolle: ganz / nur aus Teilen / fehlt
```
- `missing --skip=teile` lässt Sätze weg, die sich schon aus aufgenommenen Teilen zusammensetzen lassen.
- `add` nimmt nur Sätze, deren Hash noch nicht in `js/voice/index.js` steht, kodiert sie wie bisher
  (−19 dB, 16 kHz, 24 kbit/s) und hängt sie an; über 14 MB entstehen `<name>-2`, … Paketnamen:
  `app-2`/`common-3` werden mit `app`/`common` beim Start vorgeladen, `<spiel-id>-2` beim Start des Spiels,
  andere Namen erst, wenn ein Satz daraus gebraucht wird. `--out-dir=DIR` zum Ausprobieren, `--dry` zeigt nur an.
- `voice-asr.py` meldet Sätze, deren Transkript (faster-whisper „small“, Deutsch) mehr als 35 % abweicht
  (Wort- bzw. bei kurzen Texten Zeichenfehler; Groß/klein, Satzzeichen, Zahlen normalisiert), dazu leere,
  stille, übersteuerte oder zur Textlänge unpassende Aufnahmen. Ohne faster-whisper (oder mit `--no-asr`)
  nur diese Plausibilitätsprüfung. Auffällige WAV löschen und neu erzeugen.
- Feste Sätze der Bildschirme, die im Testmodus nicht von selbst fallen (Vorschau „Tipp nochmal …“,
  Freischalt-Feiern, Nebelinsel, Insel- und Themen-Sätze, Rundenende, Kino-Vorschau), liefern
  `LT.app.speechTexts()`, `LT.app.gameSay(id)` (Spieltitel + Kurzbeschreibung aus `js/data/teaser.js`),
  `LT.reise.chapterSayTexts()`, `LT.engine.ROUND_SAY` und `LT.kino.SAY`. Sie gehören zusätzlich zu
  `collect-speech` in die Eingabe von `missing`/`add` und in `tests/voice-required.json`.
  Neue Kurzbeschreibungen in `js/data/teaser.js` (höchstens 8 Wörter) immer ganz aufnehmen.
- Sätze, die immer ganz aufgenommen sein müssen, in `tests/voice-required.json` eintragen; die
  Suite `voice` prüft sie und alle festen Sätze aus `LT.reise.speechTexts()` (Reise, Startklar,
  🌱-Tipps aus `LT.reise.sproutTexts()`, Vormachen-Sätze aus `LT.engine.DEMO_SAY`). Spiele mit
  zusammengesetzten Sätzen liefern alle Ausprägungen über `LT.games[id].speechTexts()`, die
  Anlauttabelle über `LT.s2.abcTexts()`.

**Alles neu bauen** (nur mit allen WAVs!): `build-voice.js jobs …` und `build-voice.js pack … --force`.
`pack` löscht alle Pakete in `js/voice` und bricht ohne `--force` ab, wenn dort schon Pakete liegen.

Deutsche Stimmen von Pocket TTS sind z. B. `juergen`, `anna` und `eve`. Bereits vorhandene
WAV-Dateien werden übersprungen.

## Lizenz
Code: Apache License 2.0 (wie dieses Repository).
Schrift „Andika“: © SIL International, SIL Open Font License 1.1 (`assets/fonts/OFL.txt`).
Emojis werden von der Systemschrift des Geräts dargestellt.
Sprachaufnahmen: erzeugt mit Kyutai Pocket TTS (Modell und Stimmen unter CC BY 4.0, © Kyutai).
