# Ausbauplan Lern-App: Klasse 5, 6 und 7, bayerisches Gymnasium

Stand: 24.12.2026. Entwurf, noch nichts davon ist gebaut.

## 0. So ist der Plan zu lesen

- **LP** = verlangt der LehrplanPLUS Bayern (G9) oder die Stundentafel. Grundlage sind die fünf Recherchedateien `mathe.md`, `deutsch.md`, `englisch.md`, `nut.md`, `gege.md` im selben Ordner; dort stehen die Quellen.
- **V** = mein Vorschlag. Alles zu Inseln, Stationen, Arbeitsformen, Stufen, Prüfung, Wiederverwendung, Aufwand, Technik, Reihenfolge und Speicher ist V, auch wenn es nicht eigens markiert ist. Nur Zeilen mit "LP" geben den Lehrplan wieder (verkürzt).
- **Aufwand:** K = vorwiegend neue Daten auf vorhandener Oberfläche. M = neuer Aufgaben-Erzeuger mit Prüfer und etwas neue Oberfläche. G = neue Bedienart (Simulation, Konstruktion, Termeingabe) mit eigener Prüflogik.
- **Standard für knapp beschriebene Stationen:** Wo eine Station Stufen, Prüfung oder Wiederverwendung nicht eigens nennt, gilt: Stufen 1–2 Auswahl oder Bild, 3–5 selbst bauen oder eingeben, 6–8 mehrschrittig und gemischt; geprüft wird gegen die in den Daten gespeicherte Lösung (Auswahl, Reihenfolge, Zuordnung, Antippfläche); die Oberfläche kommt aus dem Stationsrahmen (B1).
- **Zeitbedarf** schätze ich nicht; dafür fehlt mir die Grundlage.
- **Termin-Annahme:** Das Kind ist jetzt in Klasse 4; Klasse 5 beginnt dann im September 2027, Klasse 6 2028, Klasse 7 2029.

## 1. Grundsätze (V)

1. **Üben, nicht Unterricht ersetzen.** Jede Station: kurze Erklärkarte (überspringbar), dann Runden zu 8 Aufgaben, je Fertigkeit 8 Stufen mit Wiederholung am Folgetag (vorhandenes Modell `LT.k4`).
2. **Ein Tag mit 45 Minuten:** etwa 15 Mathe, 10 Deutsch, 10 Englisch, 10 Natur/Gesellschaft. Die Tagesmissionen schlagen das vor, erzwingen es nicht.
3. **Jeder Fehler bekommt eine Erklärung** (welcher Schritt, welche Regel), nicht nur "falsch".
4. **Keine automatische Note für Freitext.** Aufsätze, freies Sprechen, Begründen in eigenen Worten, echte Versuche, Mikroskopieren, Zeichnen mit echtem Zirkel kann die App nicht prüfen. Ersatzformen (ordnen, auswählen, Fehlerzeile finden) üben nur einen Teil davon. Wo sinnvoll: Musterlösung mit Selbstkontroll-Liste, ohne Punkte.
5. **Lesen mit Gerätestimme** (`LT.speech.say`, Englisch `LT.speech.sayEn`), nur nach Antippen; fehlt eine englische Stimme, bleibt die Textfassung.
6. **Nur eigene Texte und Zeichnungen** (SVG). Amtliche Definitionen und Beispielaufgaben nicht wörtlich übernehmen.
7. **Lehrwerk der Schule unbekannt:** Stationen sind frei wählbar, keine feste Reihenfolge. Die Eltern können "gerade in der Schule dran" markieren; diese Station wird dann bevorzugt vorgeschlagen.

## 2. Inseln im Überblick

| Klasse | Mathe | Deutsch | Englisch | Natur und Technik | Gesellschaft | bleibt |
|---|---|---|---|---|---|---|
| 5 | `mathe5` | `deutsch5` | `englisch5` | `natur5` | `erde5` (nur Geographie) | Tüftler, Malwerkstatt |
| 6 | `mathe6` | `deutsch6` | `englisch6` | `natur6` (Biologie + Informatik) | `zeit6` (nur Geschichte) | Tüftler, Malwerkstatt |
| 7 | `mathe7` | `deutsch7` | `englisch7` | `technik7` (Physik + Informatik) | `zeit7` (Geschichte), `erde7` (Geographie) | Tüftler, Malwerkstatt |

LP (GSO Anlage 1): Geographie in 5 und 7, Geschichte in 6 und 7. Natur und Technik: 5 = naturwissenschaftliches Arbeiten + Biologie, 6 = Biologie + Informatik, 7 = Physik + Informatik. Mathematik je Jahrgang rund 112 Stunden.

Die Stationsanzahl richtet sich nach dem Stoff. Ein Zehntel Lehrplanstunden muss nicht ein Zehntel App sein: Was gut prüfbar ist (Rechnen, Grammatik, Rechtschreibung), bekommt mehr Aufgabenvielfalt.

## 3. Gemeinsame Bausteine (einmal bauen, oft nutzen)

| Baustein | Inhalt | gebraucht ab | Aufwand |
|---|---|---|---|
| B1 Stationsrahmen | Runde, Erklärkarte, Rückmeldung, Wiederholung; Aufgabentypen Auswahl, Ordnen, Zuordnen, Antippen im Bild, Eingabe, Lückentext. Neue Stationen sind dann meist Daten + Erzeuger statt eigener Spieloberfläche | P1 | G |
| B2 Antworteingabe | Tastenfeld mit Minus, Komma, Bruch, gemischter Zahl, Einheit; exaktes Rechnen mit Brüchen (keine Gleitkommavergleiche) | P1 | M |
| B3 Zeichenbrett | SVG: Raster, Koordinatensystem, Punkte/Strecken/Kreise, Geodreieck, später Zirkel und Lineal, Einrasten | P5 | G |
| B4 Kartenbrett | Verallgemeinerung von `atlas.js` (Antippen, Zonen, Wege, Zeitstände) | P5 | M |
| B5 Term-Werkzeug | eigener Parser ohne `eval`; Wertgleichheit durch Einsetzen exakter Brüche, dazu Formprüfung (ausmultipliziert, faktorisiert, zusammengefasst) | P10 | G |

Heute akzeptiert `K.lint.task` nur ganze Zahlen von 0 bis 999999999 (`_k4.js` um Zeile 316). Die neuen Module brauchen eigene Prüfer oder einen erweiterten Lint.

Prinzip der Prüfung wie bisher: Ein **unabhängiger Löser** rechnet die Lösung aus der Aufgabenstellung nach; Eigenschaftstests erzeugen viele Aufgaben. Bei handgeschriebenen Daten (Sätze, Fakten) steht die Lösung in den Daten; ein Lint prüft Form und Eindeutigkeit, die inhaltliche Richtigkeit muss ein Mensch gegenlesen.

## 4. Klasse 5

LP: Geschichte gibt es in Klasse 5 noch nicht.

### 4.1 Mathematik-Insel

**M5.1 Zahlen und Zahlenstrahl** · Aufwand: M
- LP 5.1.1: Zahlen über 1 Million, Stellenwert, Runden, ganze Zahlen, Betrag, Zahlenstrahl mit selbst gewählter Einteilung; römische Zahlen nur zum Vergleich.
- Form: Punkt setzen und ablesen auf zoombarem Zahlenstrahl, Stellenwerttafel legen, "größte Zahl, die gerundet 4700 ergibt", Gegenbeispiel antippen.
- Stufen: 1–2 natürliche Zahlen ordnen und runden; 3–5 große Zahlen, negative Zahlen, Einteilung ablesen; 6–8 Einteilung selbst wählen, Rückwärts-Runden, Betrag. Weiter: Brüche und Dezimalzahlen am selben Strahl (6).
- Prüfung: Position mit Toleranz einer halben Teilstrich-Breite, sonst Zahl exakt.
- Nutzt: `zeppelin-tasks.js`/`zeppelin.js` (Zahlenstrahl). Der heutige Strahl reicht nur von 0 bis 1 000 000; negative und größere Zahlen sind neu.

**M5.2 Plus und Minus, Rechenstrecke** · Aufwand: M
- LP 5.1.2: schriftlich addieren/subtrahieren (Abziehverfahren), Überschlag, Vorzeichenregeln, Gleichungen durch Probieren oder Umkehren (keine Äquivalenzumformung), Rechengesetze, Klammern.
- Form: Spalte für Spalte rechnen; Sprünge auf der Rechenstrecke; Fehler in einer fremden Rechnung finden; günstig zusammenfassen.
- Stufen: 1–2 kleine ganze Zahlen mit Bild; 3–5 schriftlich bis Millionen, doppelte Vorzeichen; 6–8 Klammerterme, x + a = b mit negativen Zahlen. Weiter: dieselben Regeln mit Brüchen (6), Termumformung (7).
- Prüfung: jeder Schritt gegen den Erzeuger; Gleichungen durch Einsetzen.
- Nutzt: `spalten-tasks.js`, `spaltenrechner.js`, `dojo-tasks.js` (`evalExpr`). Die Spaltenaufgaben bleiben heute unter 1 000 000; LP verlangt auch größere Zahlen.

**M5.3 Mal und Geteilt** · Aufwand: M
- LP 5.3.1: schriftlich multiplizieren/dividieren, Primfaktoren, Teilbarkeit durch 2, 3, 5, 10, Potenzen, Quadratzahlen bis 400, Zählprinzip, Vorzeichenregeln, Gleichungen a · x = b, x : a = b, a : x = b durch Probieren oder Umkehren; auch mehr als zweistellige Faktoren und Divisoren über zehn.
- Form: schriftliche Verfahren schrittweise; Faktorbaum bauen; Teilbarkeits-Sortierer; Baumdiagramm wachsen lassen; Quadratzahlen-Blitz.
- Stufen: 1–2 Einmaleins mit Vorzeichen; 3–5 mehrstellig, Faktorbäume; 6–8 Potenzen, Zählaufgaben mit drei Stufen.
- Prüfung: Zahl exakt; Faktorbaum über "alle Blätter prim und Produkt stimmt" (mehrere Wege richtig).
- Nutzt: `spalten-tasks.js`, Dojo, `knobel-tasks.js` (Aufgaben zum Kombinieren). Der Spalten-Erzeuger kann heute nur Divisoren 2–10 und ein- bis zweistellige Multiplikatoren; das muss erweitert werden.

**M5.4 Rechenbaum** · Aufwand: M
- LP 5.3.2: verbundene Grundrechenarten, Vorrangregeln, Distributivgesetz, Termbäume, vorwärts und rückwärts arbeiten.
- Form: Konstruieren (aus Kärtchen den Baum zum Text bauen), Term zum Baum wählen, Ausrechnen in Schritten.
- Stufen: 1–2 zwei Rechnungen; 3–5 Klammern und Punkt-vor-Strich; 6–8 Text in Term, vorteilhaft rechnen, Rückwärtsaufgaben. Weiter: Terme mit Variablen (7).
- Prüfung: Wert und Baumstruktur (vertauschte Summanden gelten).
- Nutzt: B1, `text-szenen.js`.

**M5.5 Größen-Markt 5** · Aufwand: M
- LP 5.4.1: Geld, Länge, Masse, Zeit (auch dm, t, mg), bei Mal/Geteilt muss nur kommafrei gerechnet werden, Schätzen, Dreisatz, Maßstab.
- Form: Waage, Lineal, Uhr; Einkauf; Dreisatz-Tabelle ausfüllen; Schätzen mit Vergleichsgröße.
- Stufen: 1–2 eine Umrechnung; 3–5 gemischte Einheiten; 6–8 Dreisatz und Maßstab in Sachaufgaben. Weiter: Komma auch bei Mal/Geteilt, Volumen (6).
- Prüfung: Zahl mit Einheit; gleichwertige Angaben (1,5 km = 1500 m) gelten, wenn die Einheit nicht vorgegeben ist.
- Nutzt: `groessen-tasks.js`, `groessen-markt.js` (dm und t vorhanden, mg fehlt).

**M5.6 Flächen-Baustelle** · Aufwand: M
- LP 5.4.2: Umfang und Flächeninhalt (Rechteck), Zerlegen, mm² bis km² mit a und ha, Oberfläche des Quaders (Netz, Schrägbild).
- Form: Fliesen legen, Figur durch Schnitte zerlegen, Quadernetz wählen oder zusammenklappen.
- Stufen: 1–2 Kästchen zählen; 3–5 Formel, zusammengesetzte Figuren, Einheiten; 6–8 fehlende Seite, Oberfläche, "gib ein Rechteck mit Umfang 14 m".
- Prüfung: Offene Aufgaben über die Eigenschaft, nicht über eine Musterlösung.
- Nutzt: B1, B3 (einfache Form).

**M5.7 Koordinaten und Figuren** · Aufwand: G
- LP 5.2: Punkt, Strecke, Gerade, Kreis im Koordinatensystem (vier Quadranten), Lagebeziehungen (auch Kreis–Gerade, Kreis–Kreis), parallel, senkrecht, Abstand, Lot, Tangente, Punkte mit Abstandsbedingung, Winkel bis 360 Grad messen und zeichnen, Vierecke; Kopfgeometrie.
- Form: Konstruieren auf dem Brett, virtuelles Geodreieck drehen und ablesen, Figuren im Kopf spiegeln oder drehen.
- Stufen: 1–2 erster Quadrant; 3–5 vier Quadranten, Lagebeziehungen; 6–8 Winkel messen und zeichnen, Viereck vervollständigen. Weiter: Spiegelungen und Konstruktionen (7).
- Prüfung: Koordinaten exakt (Einrasten); Winkel mit etwa 2 Grad Toleranz; bei "vervollständige zum Parallelogramm" die Eigenschaft.
- Nutzt: B3, `spiegel-atelier.js` (Raster-Logik).
- Grenze: Zeichnen auf Papier bleibt nötig.

**M5.8 Reporter-Aufgaben** · Aufwand: M
- LP: Modellieren quer durch 5.1 bis 5.4.
- Form: mehrschrittige Sachaufgabe; erst Frage und Rechenweg wählen, dann rechnen; überflüssige Angaben streichen.
- Stufen: 1–2 ein Schritt; 3–5 zwei bis drei Schritte; 6–8 mit Einheiten, Maßstab, negativen Zahlen.
- Prüfung: je Schritt.
- Nutzt: `text-tasks.js`, `textaufgaben.js`.

### 4.2 Deutsch-Insel

**D5.1 Wortarten-Sortierer** · Aufwand: M
- LP: alle Hauptwortarten mit lateinischen Begriffen (einschließlich Subjunktion), Deklination, Steigerung, Konjugation, Tempora, Wortbildung, Wortfelder, Synonyme, Antonyme, Homonyme.
- Form: Wörter in Körbe ziehen; Wort im Satz antippen; Formen bauen (Stamm + Endung); Wortfamilien-Baum.
- Stufen: 1–2 Nomen, Verb, Adjektiv; 3–5 Pronomen, Präposition, Adverb; 6–8 Konjunktion gegen Subjunktion, gleiches Wort in verschiedener Wortart, Tempusformen.
- Prüfung: kuratierte Sätze mit genau einer Lösung je Wort.
- Nutzt: `satz-daten.js`, `zeit-tasks.js`, `verben-daten.js`. `zeit-tasks.js` kennt nur Präsens, Präteritum, Perfekt und Futur I; Plusquamperfekt wäre neu.

**D5.2 Satzglied-Werkstatt** · Aufwand: M
- LP: Prädikat, Subjekt, Dativ- und Akkusativobjekt, Adverbiale (Ort, Zeit, Art, Grund), Satzarten, Haupt- und Nebensatz.
- Form: Satz an den Grenzen zerschneiden (Umstellprobe durch Verschieben), Glieder benennen, Sätze aus Gliedern bauen.
- Stufen: 1–2 Subjekt/Prädikat; 3–5 Objekte, mehrteiliges Prädikat; 6–8 Adverbiale, Nebensatz erkennen. Weiter: 6.
- Prüfung: gespeicherte Gliedergrenzen; zulässige Umstellungen als Liste.
- Nutzt: `satz-tasks.js`, `satzglieder.js`. Vorhanden: Satzarten, Umstellprobe, Subjekt, Prädikat, Objekte, Orts- und Zeitangaben. Neu: Adverbiale der Art und des Grundes, Haupt- und Nebensatz.

**D5.3 Rechtschreib-Detektiv 5** · Aufwand: M
- LP: Dehnung, Schärfung, s-Laute, Groß- und Kleinschreibung, gleich klingende Wörter, Silbentrennung; Strategien Ableiten, Verlängern, Artikelprobe.
- Form: Fehler finden und verbessern; erst die Strategie wählen, dann schreiben; Diktat mit Gerätestimme.
- Stufen: 1–2 Wortebene; 3–5 im Satz; 6–8 Text mit mehreren Fehlern, ohne Anzahlangabe.
- Prüfung: exakter Vergleich. Gleich klingende Wörter im Diktat nur im Satz, der die Schreibung eindeutig macht.
- Nutzt: `fehler-daten.js`, `fehler-tasks.js`, `fehlerfahnder.js`.

**D5.4 Zeichen-Setzer** · Aufwand: K
- LP: Satzschlusszeichen, wörtliche Rede, Komma bei Aufzählung und zwischen Haupt- und Nebensatz.
- Form: Zeichen antippen und setzen; Sinnunterschied durch Komma zeigen.
- Stufen: 1–2 Schlusszeichen; 3–5 Rede, Aufzählung; 6–8 Nebensatz, gemischt.
- Prüfung: Menge der Positionen; nur eindeutige Sätze.
- Nutzt: Fehlerfahnder (wörtliche Rede), B1.

**D5.5 Lesen und Hören** · Aufwand: M
- LP: Fabeln, Märchen, Spielszenen, Gedichte, Jugendbücher; Balkendiagramme und Tabellen; Bibliothek, Suchmaschinen; kurze Hörtexte.
- Form: Aussagen "richtig / falsch / steht nicht im Text"; Kerngedanke je Abschnitt; Hörrunde (Text nur vorgelesen, Antworten danach); Diagramm befragen; Bücher ordnen.
- Stufen: 1–2 Einzelinformation; 3–5 über Abschnitte verknüpfen; 6–8 schlussfolgern, Text gegen Diagramm prüfen.
- Prüfung: Auswahl mit gespeicherter Lösung und Belegstelle.
- Nutzt: `lese-tasks.js`, `lese-labor.js`; neue Texte.

**D5.6 Schreibwerkstatt** · Aufwand: M
- LP: erzählen, informieren (beides Schulaufgabenformen), Zustimmung/Ablehnung ausdrücken.
- Form: Erzählschritte ordnen; passenden Höhepunkt wählen; Bericht aus Stichpunkten zusammensetzen; unsachliche Sätze finden. Danach freiwillig selbst schreiben mit Selbstkontroll-Liste.
- Stufen: 1–2 Reihenfolge; 3–5 Sprache und Zeitform; 6–8 ganzen Text überarbeiten.
- Prüfung: nur die geschlossenen Teile. Der freie Text wird nicht bewertet.
- Nutzt: B1.

### 4.3 Englisch-Insel (LP: etwa A1; keine amtliche Wortliste)

**E5.1 Words** · Aufwand: M
- LP: Zahlen, Uhrzeit, Monate, Wochentage, Familie, Essen, Räume, Möbel, Kleidung, Schulfächer, Hobbys, Haustiere, Länder; Wortverbindungen, falsche Freunde.
- Form: Karteikasten mit Wiedervorlage; Bild–Wort, Deutsch–Englisch tippen; Wortnetz.
- Stufen: 1–2 wählen; 3–5 Buchstaben legen; 6–8 frei tippen, im Satz verwenden.
- Prüfung: Liste zulässiger Schreibungen; Groß/Klein und Apostroph-Varianten tolerant.
- Nutzt: Aufbau von `en-daten.js`/`en-tasks.js`. Ergänzung (V): eigene Wörter aus dem Schulbuch von den Eltern eintragen.

**E5.2 Grammar Workshop** · Aufwand: G
- LP: Plural, Artikel, 's/of, Pronomen, Demonstrativa und Possessivbegleiter, much/many/a lot of, some/any, be, have got, can, must/needn't/mustn't, Wortstellung, Verneinung, Frage, Befehl, Kurzantwort, einfache Nebensätze.
- Form: Satz aus Bausteinen bauen; Lücke füllen; Fehler finden; Frage zur Antwort bilden.
- Stufen: 1–2 wählen; 3–5 bauen; 6–8 selbst tippen, umformen.
- Prüfung: alle akzeptierten Sätze (Lang- und Kurzformen) gespeichert oder erzeugt.
- Nutzt: B1, `english.js` (Bausteine legen).

**E5.3 Time Machine 5** · Aufwand: M
- LP: simple present, present progressive, simple past.
- Form: Verbform bauen; Signalwörter zuordnen; Zeitleiste; unregelmäßige Verben als Sammelspiel.
- Stufen: 1–2 present; 3–5 progressive gegen simple; 6–8 past mit Frage und Verneinung, gemischt. Weiter: E6.3, E7.3.
- Prüfung: Formtabelle; Signal im Satz macht die Zeit eindeutig.
- Nutzt: Idee und Oberfläche der `zeitreise.js`; neue englische Verbdaten.

**E5.4 Listening Post** · Aufwand: M
- LP: Hörverstehen, Aussprache (Lautschrift, Minimalpaare), Zahlen und Uhrzeiten verstehen.
- Form: Hören mit Gerätestimme: Antwort wählen, Zahl/Uhr/Name eintragen, Stundenplan ausfüllen, Dialog ordnen.
- Stufen: 1–2 Einzelwort; 3–5 Satz und kurzer Dialog; 6–8 längerer Dialog, einmal Hören.
- Prüfung: wie E5.1/E5.2.
- Nutzt: `LT.speech.sayEn`, `en-tasks.js` (Hören).
- Risiko: Ob Minimalpaare mit der Gerätestimme sauber unterscheidbar sind, muss auf dem iPad geprüft werden.

**E5.5 Britain Trip** · Aufwand: M
- LP: Familie, Schule, Freizeit in Großbritannien; Britische Inseln, Nordamerika; London, Washington, New York; Englisch als Weltsprache; Sprachmittlung; Leseverstehen.
- Form: Kartenreise; Schilder und Mails lesen; "Sag deinem Bruder auf Deutsch, was hier steht" (passende Zusammenfassung wählen).
- Stufen: 1–2 Schilder; 3–5 kurze Texte; 6–8 Informationen auswählen und übertragen.
- Prüfung: Auswahl. Sprachmittlung ist damit nur vorbereitet.
- Nutzt: B4/`atlas.js`, `lese-labor.js`.

### 4.4 Natur und Technik 5

**N5.1 Labor-Führerschein** · Aufwand: M
- LP: Sicherheit, Geräte, Messskalen ablesen, Mikroskop (Teile, Präparat), Versuchsprotokoll, Modelle, Sammeln und Bestimmen, technisches Entwickeln. Die App prüft davon nur das Wissen darüber (Mikroskop beschriften, Schritte ordnen), nicht das Tun.
- Form: Gefahren im Laborbild antippen; Gerät zum Zweck zuordnen; Messzylinder, Thermometer, Waage ablesen; Protokollteile ordnen.
- Stufen: 1–2 erkennen; 3–5 Skalen mit Zwischenteilung; 6–8 Messfehler finden. Weiter: Dichte messen (7).
- Prüfung: Ablesewert mit Toleranz eines halben Teilstrichs.
- Nutzt: B1, Skalen aus `groessen-markt.js`.

**N5.2 Forscherlabor: Stoffe, Luft, Wasser, Energie** · Aufwand: G
- LP: Erkenntnisweg (Frage, Vermutung, Versuch, Beobachtung, Deutung); Nachweise (Stärke, Fett, Kalkwasser, Glimmspan); Licht (Zerlegung, Abbilden mit Linsen), Luft (Gemisch, Schall), Wasser (Aggregatzustände, Lösemittel), Stoffeigenschaften und Trennen von Gemischen, Umwelt; Boden und Gestein nur als Auswahlthema; Teilchenmodell; Energieumwandlung.
- Form: Versuch simulieren; Proben nachweisen; Teilchen bei Erwärmen beobachten; Energiekette legen.
- Stufen: 1–2 Beobachtung wählen; 3–5 Versuch planen; 6–8 Beobachtung von Deutung trennen, Planungsfehler finden.
- Prüfung: Zustände der Simulation, Zuordnungen.
- Nutzt: `forscher-exp.js`, `forscher-sim.js`, `forscher-svg.js`.

**N5.3 Körper-Atlas** · Aufwand: G
- LP: Lebewesen/Nichtlebendes, Zelle, Sinne und Reiz-Reaktions-Kette, Skelett und Gegenspieler, Ernährung, Verdauung, Atmung, Zellatmung, Blutkreislauf, Gesundheitsvorsorge (auch Rauchen), Fortpflanzung und Pubertät.
- Form: Bild beschriften; Weg eines Bissens oder eines Sauerstoffteilchens nachfahren; Gelenk bewegen; Zelle zusammensetzen.
- Stufen: 1–2 Teile benennen; 3–5 Wege und Aufgaben; 6–8 Zusammenhänge erklären (Begründung wählen).
- Prüfung: Antippflächen, Reihenfolgen.
- Nutzt: B1, neue SVG-Zeichnungen.
- V: Pubertät nur als sachliche Lesekarten, von den Eltern freizuschalten; kein Richtig/Falsch-Quiz. Missbrauchsprävention gehört ins Gespräch, nicht in die App.

**N5.4 Blumenwiese** · Aufwand: M
- LP: Samenpflanzen (Blütenbau, Bestäubung, Befruchtung, zwei Pflanzenfamilien im Vergleich), Ökosystem Grünland.
- Form: Blüte zerlegen; Bestäuber zuordnen; Nahrungsnetz bauen.
- Stufen: 1–2 benennen; 3–5 Abläufe ordnen; 6–8 Folgen eines Eingriffs vorhersagen.
- Prüfung: Zuordnung, gerichtete Verbindungen.
- Nutzt: B1.

### 4.5 Geographie 5

**G5.1 Kartenkurs** · Aufwand: M
- LP: Himmelsrichtungen, Gradnetz (Breiten- und Längenkreise), Höhendarstellung, Maßstab, Distanzen, Kartenarten, Diagramme.
- Form: Kartenarbeit: Planquadrat finden, Strecke messen, Legende, Diagramm aus Werten ziehen.
- Stufen: 1–2 Richtungen; 3–5 Legende, Planquadrat; 6–8 Maßstab rechnen (mit M5.5), zwei Karten vergleichen.
- Prüfung: Kartenfeld, Zahl mit Toleranz.
- Nutzt: `atlas-tasks.js` (Himmelsrichtungen, Legende, Planquadrate, Maßstab vorhanden; Gradnetz und Höhendarstellung sind neu).

**G5.2 Planet Erde** · Aufwand: M
- LP: Sonnensystem, Schalenbau, Kontinente und Ozeane, Einzigartigkeit und Schutz der Erde.
- Form: Planeten ordnen; Erde aufschneiden; Weltkarte antippen; Tag/Nacht drehen.
- Stufen: 1–2 benennen; 3–5 ordnen; 6–8 Lagebeziehungen beschreiben (Sätze bauen).
- Prüfung: Antippfläche, Reihenfolge.
- Nutzt: `atlas-daten.js` (Weltkarte), `forscher-sim.js` (`earth`).

**G5.3 Naturräume Bayern und Deutschland** · Aufwand: M
- LP: Alpen, Alpenvorland, Mittelgebirge, Küste und Wattenmeer; Entstehung der Oberflächenformen (Kräfte von innen und außen); Naturgefahren und Schutz.
- Form: Karte und Höhenprofil: Raum antippen, Profil zuordnen, Gefahr und Schutz zuordnen.
- Stufen: 1–2 benennen; 3–5 Merkmale; 6–8 Raum aus Steckbrief erschließen.
- Prüfung: Kartenzone, Zuordnung.
- Nutzt: `atlas-daten.js` (Bayern, Deutschland), B4.

**G5.4 Dorf und Stadt** · Aufwand: M
- LP: Wandel des ländlichen Raums, Naturfaktoren der Landwirtschaft, konventionell/ökologisch; Verwaltungsgliederung, Stadtviertel, Suburbanisierung, Pendeln, nachhaltiger Umbau der Städte.
- Form: Hof oder Stadtplan aus vorgegebenen Bausteinen belegen (keine freie Simulation, sonst Aufwand G); Pendlerströme lesen; Vor- und Nachteile sortieren.
- Stufen: 1–2 Begriffe; 3–5 Ursache und Wirkung; 6–8 Entscheidung mit passender Begründung.
- Prüfung: nur gegen ausdrücklich genannte Vorgaben (z. B. "Schule neben Wohngebiet"); reine Meinungsfragen werden nicht gewertet.
- Nutzt: B1.

## 5. Klasse 6

### 5.1 Mathematik

**M6.1 Bruch-Bäckerei 6** · Aufwand: M
- LP 6.1.1: Anteil und Bruchteil, Erweitern, Kürzen, gemeinsamer Nenner, Prozent als Bruch, Zahlenstrahl.
- Form: Teile färben, Brüche auf dem Strahl setzen, Kürzen als Zusammenlegen.
- Stufen: 1–2 wiederholt Klasse-4-Niveau; 3–5 Erweitern, Kürzen; 6–8 Hauptnenner, ordnen, Prozent.
- Prüfung: exakter Bruch; "vollständig gekürzt" wird an der Form geprüft.
- Nutzt: `brueche-svg.js`, `brueche-tasks.js`, B2.

**M6.2 Komma-Station** · Aufwand: M
- LP 6.1.2: Dezimalbrüche, periodische, sicher umwandeln (Halbe, Drittel, Viertel, Fünftel, Achtel).
- Form: Paare finden; Stellenwerttafel; Zoom am Strahl.
- Stufen: 1–2 Zehntel/Hundertstel; 3–5 umwandeln; 6–8 periodisch, gemischt ordnen.
- Prüfung: exakter Wert; Periode über eigene Taste.
- Nutzt: M5.1-Strahl, B2.

**M6.3 Rechnen mit rationalen Zahlen** · Aufwand: M
- LP 6.1.3, 6.1.4: vier Grundrechenarten mit Vorzeichen, Doppelbrüche als Division, Potenzen mit rationaler Basis, negative Exponenten als Stammbruch.
- Form: Schritt für Schritt (Hauptnenner, rechnen, kürzen); Fehler finden.
- Stufen: 1–2 gleicher Nenner; 3–5 ungleiche Nenner, Komma; 6–8 gemischte Zahlen und Vorzeichen.
- Prüfung: je Schritt, exakt.
- Nutzt: B2, Schrittlogik aus M5.2.

**M6.4 Rechenbaum 6** · Aufwand: K
- LP 6.1.5: verbundene Rechnungen mit rationalen Zahlen, Sachaufgaben mit Anteilen von Anteilen.
- Form, Stufen: wie M5.4, jetzt "erst klug umwandeln".
- Prüfung: Wert exakt, Baum.
- Nutzt: M5.4.

**M6.5 Flächen und Körper** · Aufwand: G
- LP 6.2: Parallelogramm, Dreieck, Trapez, Oberfläche von Prismen, Quadervolumen, l und ml.
- Form: Figur zerschneiden und zum Rechteck legen (Formel entdecken); Becken mit Würfeln füllen; Netz falten.
- Stufen: 1–2 Kästchen; 3–5 Formeln; 6–8 rückwärts, zusammengesetzte Körper, Einheiten.
- Prüfung: Zahl mit Einheit; Zerlegung über Flächengleichheit.
- Nutzt: B3, M5.6, `groessen-tasks.js` (l/ml).

**M6.6 Prozent-Laden und Daten** · Aufwand: G
- LP 6.3: Grundaufgaben der Prozentrechnung (noch keine verketteten Änderungen), Prozent gegen Prozentpunkte, Häufigkeiten, Kreis- und Säulendiagramm, manipulierte Diagramme, arithmetisches Mittel, Tabellenkalkulation (SUMME, ANZAHL, MITTELWERT).
- Form: Rabatt-Schilder; Diagramm bauen; Trick im Diagramm finden; Mini-Tabellenblatt mit drei Funktionen.
- Stufen: 1–2 bequeme Sätze; 3–5 alle drei Grundaufgaben; 6–8 Diagramme kritisch, Formeln selbst schreiben.
- Prüfung: Zahl; Formel durch Auswerten auf geänderten Testdaten.
- Nutzt: B1, B2.

### 5.2 Deutsch

**D6.1 Satzglieder und Satzbau 6** · Aufwand: M
- LP: Aktiv/Passiv, Prädikativ, alle Objekte, Adverbialsätze (Zeit, Grund, Zweck, Art), Subjekt- und Objektsatz, Attribut und Relativsatz.
- Form: Aktiv in Passiv umbauen; Satzglied zum Nebensatz ausbauen; Feldermodell legen.
- Stufen: 1–2 wiederholt D5.2; 3–5 Passiv, Attribut; 6–8 Gliedsätze bestimmen.
- Prüfung: kuratierte Sätze mit Varianten.
- Nutzt: D5.2.

**D6.2 Satzreihe, Satzgefüge, das/dass** · Aufwand: K
- LP: Komma in Satzreihen und -gefügen, das/dass.
- Form: zwei Sätze verbinden; Komma setzen; Ersatzprobe.
- Stufen: 1–2 Konjunktion wählen; 3–5 Komma; 6–8 eingeschobene Sätze.
- Prüfung: Positionen, Auswahl.
- Nutzt: D5.4, Fehlerfahnder (das/dass vorhanden).

**D6.3 Rechtschreib-Detektiv und Wortschatz 6** · Aufwand: K
- LP: Fremdwörter, Mehrzahlprobe, Dialekt und Standardsprache, Redewendungen, Aussageabsicht.
- Form: Fehler finden; Redensart zur Bedeutung; "Wie ist das gemeint?".
- Stufen: häufige zu seltenen Fremdwörtern; wörtlich zu übertragen.
- Prüfung: exakt, Auswahl.
- Nutzt: D5.3.

**D6.4 Lese-Labor 6** · Aufwand: M
- LP: Erzählungen, Sagen, Szenen, Gedichte (auch Antike), Layout, Seriosität von Quellen, Impressum, Kameraperspektiven, Hörbeiträge.
- Form: Webseite prüfen (Impressum antippen); Einstellungsgrößen zuordnen; Radiobeitrag hören; Struktur ordnen.
- Stufen: wie D5.5 mit längeren Texten.
- Prüfung: Auswahl, Antippfläche.
- Nutzt: D5.5.

**D6.5 Teste-dich-Runde** · Aufwand: K
- Termin: Der Jahrgangsstufentest Deutsch 6 wird **zu Beginn** von Klasse 6 geschrieben (ISB-Elterninformation) und prüft damit vor allem Früheres. Die Runde muss vor September 2028 bereitstehen (P7, Stufe zu Beginn der Sommerferien umstellen).
- LP: Der bayernweite Jahrgangsstufentest Deutsch 6 ist ein amtliches Vorbild für geschlossene Formate; 2025 waren Satzglieder, Tempusformen und Fehlerverbesserung am schwächsten.
- Form: gemischte Runde ohne Zwischenhilfen, Auswertung am Ende; bis zum Test nur aus D5-Stoff, danach D5/D6.
- Prüfung: wie die Quellstationen.
- Nutzt: alle Deutsch-Stationen; eigene Texte.

**D6.6 Schreibwerkstatt 6** · Aufwand: K
- LP: erzählen (auch inneres Geschehen), informieren, Meinung einfach begründen.
- Form, Prüfung: wie D5.6 (nur geschlossene Teile). Eigenes Spiel in `deutsch6`, weil ein Spiel nur eine Insel hat und die Klasse-5-Inseln nach dem Stufenwechsel ausgeblendet sind.
- Nutzt: D5.6.

### 5.3 Englisch (LP: etwa A1+)

**E6.1 Words 6** · Aufwand: K
- LP: Sport, Musik, Reisen, Bahnhof, Flughafen, Arzt, Wetter; Wortbildung un-, re-, -er. Nutzt E5.1. Prüfung wie dort.

**E6.2 Grammar 6** · Aufwand: M
- LP: Steigerung, Relativ- und Kontaktsätze, although/so that/while, could/may/might/should und Ersatzformen, weitere unbestimmte Begleiter und Pronomen, if I, question tags, Fragen mit Präposition.
- Form: zwei Sätze verbinden; Vergleich aus Datentabelle; if-Ketten legen.
- Stufen: wählen, bauen, tippen. Prüfung: Variantenliste.
- Nutzt: E5.2.

**E6.3 Time Machine 6** · Aufwand: M
- LP: present perfect (Ergebnis), past progressive, going to / will / Fahrplan-Futur.
- Form: Zeitleiste mit Ereignis und Dauer; Zimmer vorher/nachher ("has tidied"); Signalwörter.
- Stufen: einzeln, dann Kontraste, dann gemischt. Nutzt E5.3.
- Prüfung: Formtabelle, eindeutiger Kontext.

**E6.4 Find the way** · Aufwand: M
- LP: Wegbeschreibungen, Hören in Reisesituationen.
- Form: Hören mit Gerätestimme und auf dem Stadtplan laufen; selbst den Weg beschreiben (Bausteine).
- Stufen: eine Abzweigung bis fünf Schritte; einmal Hören.
- Prüfung: Zielfeld und Route. Nutzt B4, E5.4.

**E6.5 Trips** · Aufwand: K
- LP: Cornwall oder Lake District, Florida oder Rocky Mountains, Römer und Kelten (Hadrian's Wall, Bath).
- Form, Prüfung: wie E5.5.

### 5.4 Natur und Technik 6: Biologie

**B6.1 Keimlabor** · Aufwand: G
- LP: Samen, Verbreitung, Keimung, ungeschlechtliche Fortpflanzung, Bionik; kontrollierte Versuche mit Variablen; Linien- und Balkendiagramm.
- Form: Simulieren: Licht, Wasser, Wärme einstellen, nur eine Größe ändern, Ergebnis als Diagramm.
- Stufen: 1–2 Kontrolle erkennen; 3–5 Versuch planen; 6–8 fehlerhafte Versuche entlarven.
- Prüfung: unterscheiden sich die Ansätze in genau einer Größe; Diagrammwerte.
- Nutzt: N5.2, M6.6-Diagramme.

**B6.2 Pflanzen und Fotosynthese** · Aufwand: M
- LP: Fotosynthese und Atmung (vereinfacht), Pflanzenteile, Bewegungen zum Licht.
- Form: Stoffe in ein Blatt ziehen und Produkte erhalten; Tag/Nacht-Vergleich.
- Stufen: benennen, Wortgleichung legen, Alltagsfragen. Prüfung: Zuordnung. Nutzt B1.

**B6.3 Wirbeltier-Bestimmer** · Aufwand: M
- LP: fünf Klassen, Angepasstheit (Fortbewegung, Stoffwechsel, Überwinterung, Fortpflanzung, Metamorphose, Sinne), Verwandtschaft, Evolution, Züchtung.
- Form: Bestimmungsschlüssel durchlaufen und selbst bauen; Merkmalskarten; Stammbaum ordnen.
- Stufen: ein Merkmal bis Grenzfälle (Wal, Fledermaus, Pinguin). Prüfung: Weg im Schlüssel, Klasse; ein selbst gebauter Schlüssel ist richtig, wenn er jedes vorgegebene Tier allein an ein Ende führt und jede Frage auf die Tiere zutrifft.
- Nutzt: B1; Tiere als eigene SVG.

**B6.4 Teich-Netz** · Aufwand: K
- LP: Ökosystem Gewässer.
- Form, Prüfung: wie N5.4 (Nahrungsnetz, Art entfernen).

### 5.5 Natur und Technik 6: Informatik (gut prüfbar)

**I6.1 Objekt-Werkstatt** · Aufwand: G
- LP: Objekte, Klassen, Attribute, Methoden in Punktschreibweise in Grafik-, Text- und Multimediadokumenten; Vektor- und Pixelgrafik.
- Form: Befehle wie `rechteck1.FüllfarbeÄndern(rot)` tippen oder legen und die Zeichnung ändert sich; Zielbild nachbauen.
- Stufen: 1–2 Attribut ablesen; 3–5 Methode wählen; 6–8 Befehlsfolge selbst schreiben, Fehler finden.
- Prüfung: Endzustand der Objekte, nicht der Wortlaut.
- Nutzt: Darstellungsprinzip von `code-core.js`/`code-view.js`.

**I6.2 Klassenkarten** · Aufwand: M
- LP: Objekt- und Klassendiagramme (z. B. TEXTDOKUMENT, ABSATZ, ZEICHEN, FOLIE, BILD).
- Form: Diagramm aus Bausteinen bauen; Objekt der Klasse zuordnen; "enthält"-Beziehungen ziehen.
- Stufen: eine Klasse bis Beziehungsgeflecht. Prüfung: Graph-Vergleich. Nutzt B1.

**I6.3 Ordner-Baum** · Aufwand: M
- LP: Dateisystem, Pfad, Wurzel, Knoten, Kante, Blatt.
- Form: Dateien einsortieren; Pfad schreiben; Datei nach Pfad finden.
- Stufen: zwei Ebenen bis tiefe Bäume mit gleichnamigen Dateien; keine relativen Pfade (laut ISB nicht Teil des Lehrplans). Prüfung: Baum, Zeichenkette. Nutzt B1.

Multimedia-Projekt und Urheberrecht (LP): Checkliste und Lesekarte, keine Wertung.

### 5.6 Geschichte 6

**H6.1 Zeitleiste und Quellen** · Aufwand: M
- LP LB1: Mensch und Geschichte, Steinzeit; Zeitrechnung, Quellenarten.
- Form: Karten auf die Zeitleiste; Jahre v./n. Chr. rechnen; Fundstücke als Quellen sortieren.
- Stufen: Reihenfolge, Abstände, Jahrhunderte. Prüfung: Position, Zahl. Nutzt M5.1-Strahl.

**H6.2 Ägypten** · Aufwand: M
- LP LB2: Hochkultur ab etwa 3000 v. Chr., Pharao, Monarchie, Pyramide.
- Form: Nil-Jahr simulieren; Gesellschaftspyramide bauen; Karte.
- Stufen: Begriffe, Zusammenhänge, Schaubild lesen. Prüfung: Zuordnung. Nutzt B1, B4.

**H6.3 Griechenland** · Aufwand: M
- LP LB3: Polis, Aristokratie, Demokratie (5. Jh. v. Chr.), Verfassung, Migration, Perserkriege, Kultur (Mythen, Olympische Spiele, Theater).
- Form: Volksversammlung durchspielen; "wer darf mitbestimmen"; Kolonien auf der Karte.
- Stufen: benennen, vergleichen (damals/heute), Aussagen prüfen. Prüfung: Auswahl, Zuordnung; die eigene Stimme in der Volksversammlung wird nicht gewertet.

**H6.4 Rom** · Aufwand: M
- LP LB5: 753 v. Chr., Republik, Senat, Caesar, Augustus, Provinz, Limes, Romanisierung, Judentum, Christentum.
- Form: Kartenarbeit über Zeitstände; Verfassungsschaubild zusammensetzen; Limes in Bayern.
- Stufen: Daten, Ursachen, Schaubild. Prüfung: Karte, Schaubild-Graph.

**H6.5 Von der Antike zum Mittelalter** · Aufwand: K
- LP LB6: "Völkerwanderung", Franken um 500, Kaiserkrönung Karls des Großen 800, Islam, König, Kaiser.
- Form, Prüfung: Zeitleiste und Karte wie H6.1, H6.4.

**H6.6 Menschen und Familien (Längsschnitte)** · Aufwand: K
- LP LB4, LB7: Persönlichkeiten; Leben in der Familie durch die Zeit.
- Form: Steckbrief zuordnen; damals/heute sortieren. Prüfung: Zuordnung.

Urteils- und Erzählaufgaben (LP, Anforderungsbereich III) bleiben offen: höchstens "welche Begründung stützt die Aussage?".

## 6. Klasse 7

### 6.1 Mathematik

**M7.1 Term-Baukasten** · Aufwand: M
- LP 7.1.1: Terme aufstellen, deuten, Werte berechnen, Tabellen.
- Form: Term zu Streichholzmuster bauen; Tabelle füllen; Text und Term zuordnen.
- Stufen: ein Rechenschritt bis Klammern und zwei Variablen. Prüfung: B5 (Wertgleichheit). Nutzt M5.4.

**M7.2 Term-Umformer** · Aufwand: G
- LP 7.1.2: Potenzgesetze, Ausmultiplizieren, einfaches Faktorisieren, binomische Formeln; Schwierigkeiten nicht häufen.
- Form: Zeile für Zeile umformen; Flächenmodell für Binome; fehlerhafte Zeile finden.
- Stufen: 1–2 gleichartige Glieder; 3–5 Klammern; 6–8 Binome und Faktorisieren.
- Prüfung: jede Zeile wertgleich, Endform geprüft. Nutzt B5.

**M7.3 Gleichungs-Waage** · Aufwand: M
- LP 7.3: Gleichungen zu Sachaufgaben aufstellen, Äquivalenzumformungen, Probe.
- Form: Waage mit Gewichten, dann Umformungsschritt wählen, dann selbst schreiben.
- Stufen: ax + b = c bis Klammern und Brüche auf beiden Seiten; Sonderfälle. Prüfung: Lösungsmenge jeder Zeile. Nutzt B5.

**M7.4 Symmetrie und Winkel** · Aufwand: G
- LP 7.2: Konstruktionen mit Zirkel und Lineal (Spiegeln, Mittelsenkrechte, Lot, Winkelhalbierende), Haus der Vierecke, Winkelsätze, Winkelsumme.
- Form: Konstruieren mit virtuellem Zirkel; Winkel-Rätsel mit Satz wählen; Beweisschritte ordnen.
- Stufen: nachmachen, selbst wählen, Vielecke. Prüfung: Ergebnisobjekt fällt mit dem Ziel zusammen (Schnittpunkte rasten ein, daher rechnerisch exakt); verwendete Werkzeuge werden mitgeprüft; beim Ordnen von Beweisschritten gelten alle logisch möglichen Reihenfolgen. Nutzt B3, M5.7, `spiegel-atelier.js`.

**M7.5 Dreiecks-Werkstatt** · Aufwand: G
- LP 7.5: Kongruenzsätze, gleichschenklig/gleichseitig, Kehrsatz, Thales, Tangente, Höhen; dynamische Geometrie.
- Form: "eindeutig konstruierbar?" ausprobieren; konstruieren; Eckpunkte ziehen und beobachten.
- Stufen: Satz erkennen bis mehrschrittige Konstruktion. Prüfung: Seiten und Winkel des Ergebnisses; beide gespiegelten Lösungen gelten. Nutzt B3.

**M7.6 Daten-Detektiv** · Aufwand: M
- LP 7.4: Median, Mittelwert, Spannweite, Quartile, Boxplot.
- Form: Boxplot durch Ziehen bauen; Datensätze zuordnen; Ausreißer-Experiment.
- Stufen: Median bis Vergleich zweier Boxplots. Prüfung: Zahlen. V: Datenmengen der Größe 4k+1 meiden, wo die Quartil-Festlegung strittig wäre. Nutzt M6.6.

**M7.7 Prozent vertieft** · Aufwand: K
- LP 7.3: verkettete prozentuale Änderungen. Form: Preisschild zweimal ändern, "sind plus 20 und minus 20 Prozent null?". Nutzt M6.6.

### 6.2 Deutsch

**D7.1 Konjunktiv und indirekte Rede** · Aufwand: M
- LP: Modi, Konjunktiv I und II, indirekte Rede, Umschreiben. Form: Sprechblase in Bericht verwandeln. Stufen: erkennen, bilden, anwenden. Prüfung: Variantenliste. Nutzt D5.1.

**D7.2 Zusammenhänge und Kommas** · Aufwand: K
- LP: Bedingung, Folge, Einräumung, Gegensatz; Komma bei Infinitiv- und Partizipgruppen, Apposition. Form, Prüfung wie D6.2.

**D7.3 Getrennt oder zusammen** · Aufwand: K
- LP: Getrennt- und Zusammenschreibung, Abstrakta. Form: Fehler finden. Nutzt D5.3. Nur eindeutige Fälle.

**D7.4 Argument-Baukasten** · Aufwand: M
- LP: Behauptung, Begründung, Beispiel; lineare Stellungnahme; materialgestütztes Informieren; Brief.
- Form: Argumente aus Bausteinen bauen und reihen; passende Information aus drei Materialien auswählen; danach selbst schreiben mit Selbstkontrolle. Prüfung: nur Bausteine (Behauptung, Begründung, Beispiel zuordnen); eine Rangfolge der Argumente nur bei eindeutigen Fällen. Nutzt D5.6.

**D7.5 Lese-Labor 7** · Aufwand: M
- LP: Balladen, kurze Erzählformen, Mittelalter, Blogs und Erklärvideos, Information gegen Wertung, Suchbegriffe.
- Form: Ballade hören und in Szenen ordnen; wertende Wörter markieren; Suchanfrage bauen. Gemeinfreie Balladen nur nach Prüfung der Rechte und der Textfassung. Nutzt D5.5.

### 6.3 Englisch (LP: etwa A2; Passiv und Gerundium erst in Klasse 8)

Zu Beginn von Klasse 7 gibt es den Jahrgangsstufentest Englisch (ISB-Elterninformation). V: vorher, im Sommer 2029, eine gemischte Wiederholrunde aus dem Stoff von E5/E6 anbieten (noch nicht als Station gezählt).

**E7.1 Words 7** · Aufwand: K
- LP: Jugend in Nordamerika, Thanksgiving, Medien; -able, -ity; however/therefore; Lehnwörter. Nutzt E5.1.

**E7.2 Grammar 7** · Aufwand: M
- LP: Adverbien, Adjektiv gegen Adverb, Reflexiv- und reziproke Pronomen, one(s), Possessivpronomen. Form, Prüfung wie E5.2.

**E7.3 Time Machine 7** · Aufwand: M
- LP: present perfect progressive, past perfect, conditional, if II und III, gemischt, wish-Sätze.
- Form: Ursache-Folge-Ketten ("Was wäre gewesen, wenn"); Zeitleiste mit zwei Vergangenheitsstufen. Nutzt E6.3.

**E7.4 Media and Listening** · Aufwand: M
- LP: Hör- und Leseverstehen zu Medien und Jugendthemen. Form: Podcast mit Gerätestimme, zwei Meinungen zuordnen. Nutzt E5.4.

**E7.5 History Trip** · Aufwand: K
- LP: Wales, Desert South-West, 1066, Henry VIII, Elizabeth I, Mayflower. Form wie E5.5.

### 6.4 Natur und Technik 7: Physik

**P7.1 Magnet und Dichte** · Aufwand: M
- LP: Magnetismus, Dichte (etwa V = 42 ml, m = 113 g), Einheiten g/ml, kg/dm³, kg/m³.
- Form: Masse wiegen, Volumen durch Überlaufen messen, Stoff bestimmen. Stufen: ablesen bis Formel umstellen. Prüfung: Zahl mit Toleranz und Einheit. Nutzt N5.1, `forscher-sim.js` (`magnet`).

**P7.2 Licht und Schatten** · Aufwand: G
- LP: Farben, Kern- und Halbschatten, Mondphasen, Finsternisse.
- Form: Lampe und Gegenstand verschieben; Schatten vorhersagen, dann prüfen; Mond umkreisen lassen. Prüfung: gezeichneter Schattenbereich mit Toleranz (Strahlensatz im Erzeuger), Phase. Nutzt B3; Schatten- und Mondsimulation sind neu (`forscher-sim.js` hat keine).

**P7.3 Stromkreis-Baukasten** · Aufwand: G
- LP: elektrische Ladung, Kern-Hülle-Modell, Wirkungen des Stroms, Schalten mit zwei Schaltern.
- Form: Schaltung aus Bauteilen stecken; Schaltplan lesen; Fehler suchen. Prüfung: Wahrheitstabelle der gebauten Schaltung gleich der geforderten. `forscher-sim.js` (`circuit`, `lamps`) kennt nur einen Ring und Reihe/Parallel mit zwei Lampen; Wechselschalter und freies Stecken sind neu.

### 6.5 Natur und Technik 7: Informatik

**I7.1 Netz-Werkstatt** · Aufwand: M
- LP: Hypertext (Klasse VERWEIS), Graphen, Client, Server, Router, IP-Adresse, URL.
- Form: Verweise ziehen; Paket durchs Netz schicken, Router ausgefallen; URL zerlegen. Prüfung: Weg im Graphen. Nutzt I6.2.

**I7.2 Sicher im Netz** · Aufwand: M
- LP: sichere Passwörter, Firewall und Virenschutz, personenbezogene Daten, Recht am eigenen Bild, Viren, Trojaner, gefälschte Identität, Abofallen, Fake News, Cybermobbing. ("Phishing" steht nicht im Lehrplan; V: als Beispiel zur gefälschten Identität.)
- Form: verdächtige Stellen in erfundenen Nachrichten antippen; Passwort bauen (nie ein echtes eingeben). Prüfung: Antippflächen, gebautes Passwort gegen die genannten Regeln. Meinungs- und Gefühlsfragen ohne Wertung.

**I7.3 Code-Labor 7: Algorithmen** · Aufwand: M
- LP: Sequenz, ein- und zweiseitige Bedingung, Wiederholung mit fester Zahl und mit Bedingung; Projekt.
- Form: Programmieren; Ablauf von Hand nachspielen; Fehler im Programm finden. Stufen: bis verschachtelt. Prüfung: Simulation. Nutzt `code-core.js`, `code-gen.js`, `code-labor.js`. Vorhanden: Sequenz, ein-/zweiseitiges Wenn, Wiederholen mit fester Zahl. Die Wiederholung mit Bedingung fehlt und muss in Simulator, Löser und Erzeuger ergänzt werden.

### 6.6 Geschichte 7

**H7.1 König und Reich** · Aufwand: M
- LP: 962, Adel, Investiturstreit, Lehnswesen, Kurfürsten. Form: Lehnswesen-Schaubild bauen; Wer gibt wem was? Prüfung: Graph. Nutzt H6.4.

**H7.2 Leben im Mittelalter** · Aufwand: M
- LP: um 1200 Staufer, Stände, Grundherrschaft, Stadtrecht, Bürger, Kloster, Ghetto, höfische Kultur, Romanik und Gotik, äußere Bedrohungen (Seuchen). Form: Stadt und Dorf erkunden (Wimmelbild antippen); Tagesablauf ordnen. Stufen: Personen und Orte benennen, Rechte und Pflichten zuordnen, Stadt und Grundherrschaft vergleichen. Prüfung: Antippfläche, Reihenfolge. Nutzt B1.

**H7.3 Neue Horizonte** · Aufwand: M
- LP: Kreuzzüge, 1453, 1492, Renaissance und Humanismus, Buchdruck. Form: Reisen auf der Karte; alt/neu sortieren. Nutzt B4, H6.1.

**H7.4 Handel damals und heute** · Aufwand: K
- LP: Längsschnitt Wirtschaft (Limes, China, Hanse oder Fugger, Welthandel). Form: Handelssimulation light als Zuordnung; V: Eltern wählen Hanse oder Fugger. Stufen: Waren und Wege, Ursache und Folge, Vergleich mit heute. Prüfung: Zuordnung. Nutzt B1, B4.

**H7.5 Konfessionelles Zeitalter** · Aufwand: K
- LP: Krisen des 16. Jh. (u. a. Hexenverfolgung), 1517, Luther, Reformation, Bauernkrieg, 1618–1648, Westfälischer Friede. Form: Zeitleiste, Ursache-Folge-Ketten. Stufen: Daten, Ketten aus drei bis fünf Gliedern, Aussagen prüfen. Prüfung: Reihenfolge, Auswahl. Nutzt H6.1.

**H7.6 Absolutismus, Barock, Bauwerke** · Aufwand: M
- LP: 17./18. Jh., Versailles, Gleichgewicht und Hegemonie; Längsschnitt Bauwerke. Form: Schloss erkunden; Baustile an Merkmalen (eigene SVG) erkennen; Waage der Mächte. Stufen: benennen, Merkmale zuordnen, Bauwerk als Zeichen der Macht deuten (Auswahl). Prüfung: Antippfläche, Zuordnung. Nutzt B1, H6.1.

Für H7: "Heiliges Römisches Reich" im Mittelalter ohne den Zusatz "Deutscher Nation".

### 6.7 Geographie 7

**G7.1 Klima-Station** · Aufwand: M
- LP: Klimadiagramme, Satellitenbilder, Klima- und Vegetationszonen, Golfstrom. Form: Diagramm bauen und einem Ort zuordnen. Prüfung: Werte, Zuordnung. Nutzt M6.6-Diagramme.

**G7.2 Europa-Karte** · Aufwand: M
- LP: Europa in Vielfalt, EU, Gradnetz, Plattengrenzen, Vulkane, Beben. Form: Kartenarbeit. EU-Stand in den Daten datieren. Nutzt `atlas-daten.js` (Europa), B4.

**G7.3 Land, Metropolen, Meere** · Aufwand: M
- LP: intensive/extensive Landwirtschaft, Nachhaltigkeit von Lebensmitteln, periphere Räume, Arbeitsmigration, Standortfaktoren von Metropolen, Infrastrukturprojekte, Fischerei, Häfen, Tourismus, Plastik, Wattenmeer. Form: Standort wählen und begründen (Begründung auswählen); Stoffströme ziehen. Nutzt G5.4.

### 6.8 Was die App in allen drei Jahren nicht abdeckt (LP)

- Deutsch und Englisch: freies Sprechen, Vortrag, Referat, Gespräch, Vorlesen, szenisches Spiel; eigene Texte als Ganzes (auch Erzählen und Schildern in Klasse 7); Ganzschriften.
- Englisch: Sprachmittlung und Dialoge nur als Auswahl.
- Fächer mit Praxis: Versuche, Mikroskopieren, Freiland, Exkursion, Projekte, eigene Recherche, Arbeit mit echter Standardsoftware.
- Mathematik: Zeichnen auf Papier, Begründen und Beweisen in eigenen Worten.

## 7. Wie die Schwierigkeit über die Jahrgänge steigt (rote Fäden)

| Faden | 5 | 6 | 7 |
|---|---|---|---|
| Zahlen | ganze Zahlen | rationale Zahlen | Variablen |
| Gleichungen | probieren, umkehren | kein eigener Lernbereich (nur Grundgleichung der Prozentrechnung) | Äquivalenzumformung |
| Geometrie | Lage, Winkel, Rechteckfläche, Quaderoberfläche | Flächen, Volumen | konstruieren, begründen |
| Daten | ablesen | Mittelwert, Diagramme, Tabelle | Median, Quartile, Boxplot |
| Grammatik Deutsch | Wortarten, Satzglieder | Passiv, Gliedsätze | Konjunktiv, Infinitivgruppen |
| Zeiten Englisch | present, simple past | present perfect, Futur | past perfect, if II/III |
| Experimente | beobachten, nachweisen | eine Variable ändern | messen und rechnen |
| Informatik | (kein Schulfach; Code-Labor nur über den Wiederholen-Schalter) | Objekte, Klassen, Pfade | Netze, Algorithmen |

Innerhalb jeder Station (V): Stufe 1–2 mit Bild oder Auswahl, 3–5 selbst bauen oder eingeben, 6–8 mehrschrittig, gemischt, mit Fehlersuche. Neue Fertigkeiten aus 5–7 beginnen **fest bei Stufe 2** (Eintrag in `FIXED_START`), nicht nach Alter oder Klasse-4-Durchschnitt.

## 8. Technik: neue Lernstufen `klasse5`, `klasse6`, `klasse7`

Zeilennummern aus dem Arbeitsstand vom 24.12.2026 (Commit `b5fd0cb` plus uncommittete Änderungen eines parallelen Auftrags). Sie verschieben sich; vor dem Bau neu suchen.

### 8.1 Vorgehen

**Umgesetzt (P0, 25.12.2026), abweichend von Punkt 1:** Klasse 5 bis 7 wird als `settings.stage = 'klasse4'` plus `settings.jahrgang` gespeichert, weil eine ältere App-Fassung bei rohem `klasse5` die Kita-Ansicht zeigt. Einzelheiten im README.

1. In `js/core/progress.js` Ränge ergänzen: `klasse5: 3, klasse6: 4, klasse7: 5`. Alle numerischen Prüfungen `>= 2` und `< 2` gelten dann automatisch.
2. Alle **Zeichenketten-Vergleiche** auf `'klasse4'` ersetzen. Die sind die eigentliche Arbeit: Ohne Änderung fällt `klasse5` an mehreren Stellen auf Vorschule zurück.
3. Ein Helfer statt verstreuter Listen, z. B. `LT.stages.from('klasse4')` und `LT.stages.grade(stage)`.
4. **Erst Lesen können, dann anbieten:** Eine ältere, zwischengespeicherte Fassung liest eine unbekannte Stufe als Vorschule (`stageRank` und `stageNow`). Bei zwei Geräten würde das alte Gerät Kita-Inseln zeigen. Also zuerst eine Version ausliefern, die die neuen Stufen versteht, und erst später die Auswahl freischalten.
5. Frühere Inseln: Standard ausgeblendet (außer Tüftler und Malwerkstatt, deren `stages` erweitert werden). Neuer Elternschalter "frühere Jahrgänge zum Wiederholen zeigen". Ein Stufenwechsel zurück bleibt jederzeit möglich; Spielstände bleiben erhalten.
6. K4-Module werden in den neuen Inseln als **neue Spiele mit eigenen Fertigkeitsschlüsseln** (Präfixe `m5-`, `d5-` ...) angemeldet, die Erzeuger und Oberflächenteile mitbenutzen. Ein Spiel hat nur eine `area`.

### 8.2 Alle betroffenen Stellen

Muss geändert werden:

| Datei:Zeile | Heute | Änderung |
|---|---|---|
| `js/core/progress.js:25` | Kommentar zu den Stufen | ergänzen |
| `js/core/progress.js:35` | `STAGE_RANK` bis `klasse4: 2` | drei Ränge ergänzen |
| `js/core/areas.js:14-15` | `KITA`, `K4 = ['klasse4']` | Listen je Stufe |
| `js/core/areas.js:139-200` | Inseln mit `grade: 4, stages: K4` | neue Inseln; `tueftler` bis Klasse 7 |
| `js/core/areas.js:201-203` | `stageNow` kennt nur `klasse1`/`klasse4`, sonst Vorschule | über `STAGE_RANK` prüfen |
| `js/core/areas.js:278` | `isK4`: `stage === 'klasse4'` | Rang ≥ 2 |
| `js/core/unlock.js:116` | `gradeOf(id) === 4` | Spiele ab grade 4 bis zur aktuellen Stufe freigeben |
| `js/core/profiles.js:59-60` | `AGE_MAX = 12` | auf 14 (auch `cleanAge`, Zeile 96) |
| `js/core/profiles.js:64-77` | Alter 9–12 ergibt `klasse4` | 11: `klasse5`, 12: `klasse6`, 13: `klasse7`; gilt nur für neue Profile |
| `js/core/profiles.js:91` | `READER_PRESET` = Klasse-4-Vorgabe | Stufe des Kindes beibehalten |
| `js/core/profiles.js:17, 47` | Kommentare/Tabelle | nachziehen |
| `js/core/profiles-ui.js:25` | `STAGE_LABEL` bis Klasse 4 | ergänzen |
| `js/app.js:825-826` | Gruppen "Klasse 1", sonst "Klasse 3/4" | je `grade` eine Gruppe |
| `js/app.js:1511, 1523, 1527-1535` | Eltern-Reiter "Klasse 3/4" | Titel nach Stufe |
| `js/app.js:1692-1694` | Hinweistext "Klasse 4" | nach Stufe |
| `js/app.js` ab 1719 (`grp.title`) | Absatz "Schulstoff der ersten Klasse" für jede Gruppe mit Titel | Text je Gruppe |
| `js/app.js:1748-1752` | Fertigkeitstabelle braucht `LT.k4.dojo` | für neue Spiele mitprüfen, nach Fach gliedern |
| `js/app.js:1801` | Auswahlliste mit drei Stufen | drei Einträge ergänzen |
| `js/app.js:1803-1808` | Neuladen nur, wenn sich "Rang ≥ 2" ändert | Stufen-Zeichenkette vergleichen, sonst bleibt die alte 3D-Welt stehen |
| `js/app.js:1814-1817` | Erklärtext zu Klasse 4 | ergänzen |
| `js/app.js:1952` | Rückfall `stage: 'klasse4'`; Knopf "Lesekind-Einstellungen" setzt Klasse 4 | würde ein Klasse-5-Kind zurücksetzen; Stufe nicht anfassen |
| `js/games/klasse4/*.js` (18 Spiele) | `stages: ['klasse4']` | entscheiden je Spiel (Wiederholen-Schalter). Zeilen: atlas 507, bruch-baeckerei 522, code-labor 780, english 381, fahrrad-profi 275, fehlerfahnder 416, forscher4 307, groessen-markt 336, knobel-labor 337, kopfrechen-dojo 172, lese-labor 398, rechne-male 97, satzglieder 404, spaltenrechner 425, spiegel-atelier 97, textaufgaben 266, zeitreise 349, zeppelin 497 |
| `js/games/klasse4/_k4.js:33, 47-75` | Start nach Alter bzw. Mittel aller Fertigkeiten | neue Schlüssel in `FIXED_START` |
| `js/games/klasse4/_k4.js:97` und `_sammeln.js:467-485` | Tagesmission wählt die schwächste aller geübten Fertigkeiten | **nur sichtbare Spiele**, sonst unerfüllbare Missionen |
| `js/games/klasse4/_k4.js` um 310–317 | Antworten nur 0..999999999, ganzzahlig | neue Antwortarten |
| `js/core/insel3d.js:20-24` | `THEMA` je Insel (genutzt Zeile 56, 163) | neue Inseln auf vorhandene Themen abbilden |
| `js/core/engine.js:14-18` | Doku zu `stages`/`grade` | ergänzen |
| `sw.js:9` | `CACHE = 'lernwelt-v31'` | je Paket hochzählen |
| `index.html` ab 197 | Skripte der K4-Module | siehe 9. (Nachladen) |
| `tests/suites/klasse4.js:12, 193-205, 310-315` | erwartet genau drei Stufen, Alter 3–12 | anpassen |
| `tests/suites/profiles-start.js:3, 14` | Tabelle Alter 3–12 → Lernstufe | nachziehen; weitere Suiten und Lints nennen `klasse4` und sind zu prüfen |
| `README.md` ab 366 | Abschnitt Klasse 4 | Abschnitt 5–7 |

Voraussichtlich unverändert lauffähig (prüfen):

- `progress.js:86, 272, 281, 290-294, 512, 527, 531, 541, 579, 671`: numerisch (`body.stage-k4` und 24 Sterne je Sticker gelten weiter)
- `unlock.js:54-55, 114, 142, 198, 282-283, 324`; Zeile 301 meldet nur das Klasse-1-Ereignis
- `engine.js:1132`, `schrift.js:24`, `profiles.js:408`, `js/games/sach1/schulweg.js:43`, `_k4.js:338`, `_sammeln.js:44`
- `app.js:97, 480, 571, 623, 728, 811-815, 822, 832, 894, 966, 1167-1238, 1418-1427, 1489, 1529, 1561`
- `world3d/core.js:330-331, 875` (`grade >= 4` schließt 5–7 ein), `1877-1878` (nur sichtbare Inseln). Sechs Inseln plus Malwerkstatt in der Aufstellung am Handy ansehen. Ohne eigenen Inselbau erscheint die Ersatzinsel.
- `merge.js` (`mergeK4`, Zeile 601–618): Fertigkeiten werden je Schlüssel zusammengeführt, neue Schlüssel kommen ohne Änderung mit. Der Speicherort bleibt `profile.k4`; umbenennen lohnt nicht.

### 8.3 Falle bei Stickern

Mit 80 Stickern zu je 24 Sternen kann das Album in drei Jahren voll werden; neue Themen sind dann sinnvoll. Die Konto-Sicherung speichert die neuen Sticker als **Bitmaske nach Katalogposition**, höchstens 16 Hex-Zeichen = 64 Bit (`merge.js:996-1003`, auch 1052). Deshalb: neue Sticker nur **hinten** an `LT.stickersK4` anhängen (nicht in die Schleife über `THEMES_K4` in `areas.js` einfügen, das verschiebt Positionen), höchstens 40 weitere. Für mehr braucht es ein zweites Feld.

## 9. Speicherbudget

Gemessen am heutigen Arbeitsstand:

| Teil | Größe |
|---|---|
| alles, was `index.html` lädt, plus Schriften, Symbole, three.js (Grundlage des Offline-Caches) | 279 JS/CSS-Verweise, zusammen 10,0 MB |
| davon Klasse-4-Spiele (18 Spiele) | 2,44 MB JS (61 Dateien) + 0,24 MB CSS |
| Modulgrößen (JS + CSS) | Dojo 40 KB, Spalten 105, Zeit 122, Brüche 125, Satz 132, Größen 142, Text 154, Lese 180, Code 185, Englisch 194, Forscher 208, Atlas 269 |
| Sprachpakete | rund 325 MB im Repo; neue kommen nicht dazu |

Schätzung für den Ausbau (V, aus den Modulgrößen abgeleitet; K rund 40 KB, M rund 110 KB, G rund 230 KB):

| Jahrgang | Stationen | davon K / M / G | geschätzt JS + CSS |
|---|---|---|---|
| Klasse 5 | 27 | 1 / 22 / 4 | 3,4 MB |
| Klasse 6 | 30 | 10 / 16 / 4 | 3,1 MB |
| Klasse 7 | 32 | 7 / 20 / 5 | 3,6 MB |
| gemeinsame Bausteine B1–B5 | – | 0 / 2 / 3 | 0,9 MB |
| **Summe** | **89** Stationen | 18 / 60 / 16 (einschließlich der 5 Bausteine) | **rund 11 MB** |

Damit würde sich die Größe des Offline-Caches ohne Sprachpakete von 10 MB ungefähr verdoppeln. Die Spanne ist groß (plus/minus die Hälfte ist plausibel); Stationen auf dem Stationsrahmen B1 dürften kleiner ausfallen als die heutigen Klasse-4-Spiele, die mehrere Fertigkeiten bündeln.

Folgerungen (V):

- Ohne Gegenmaßnahme lädt jedes Gerät bei jedem Start auch die Jahrgänge mit, die das Kind nicht braucht. **Je Jahrgang nachladen** (Skript-Elemente beim Setzen der Stufe; funktioniert auch über `file://`).
- Dann muss `sw.js` die nachgeladenen Dateien über eine eigene Liste vorab speichern: heute liest es nur die Verweise aus `index.html`.
- Jede neue Cache-Version lädt heute alle Dateien neu (`cache: 'reload'`). Bei etwa doppelter Größe spürbar beim Update, offline unkritisch.
- Kartendaten für Geschichte (Reich um Augustus, Frankenreich, Entdeckerfahrten) je grob 50–100 KB (Schätzung).
- Spielstand: rund 89 Stationen mit mehreren Fertigkeiten ergeben vielleicht 200–300 Einträge zu je 100–300 Byte, also grob 20–90 KB in drei Jahren (nicht gemessen). Die Konto-Sicherung teilt in Blöcke zu 200 000 Byte; das Kerndokument unter 3 KB enthält keine Fertigkeiten. Mit einem erzeugten Drei-Jahres-Spielstand testen.

## 10. Baureihenfolge in Paketen

Jedes Paket ist für sich nutzbar (Ausnahme P0: Voraussetzung ohne neuen Inhalt).

| Paket | Inhalt | für das Kind danach | Zielzeit (V) |
|---|---|---|---|
| P0 | Stufen-Grundgerüst: Ränge, Vergleiche, Tests; Auswahl noch versteckt | nichts Neues, aber sicher für zwei Geräte | 1. Halbjahr 2027 |
| P1 | B1, B2; M5.1, M5.2, M5.5; Stufe "Klasse 5" wählbar, Klasse-4-Inseln als Wiederholung an | Mathe-Start, Sommerferien-Brücke | vor Sommer 2027 |
| P2 | D5.1–D5.4 (viel Wiederverwendung) | tägliches Deutsch | vor September 2027 |
| P3 | E5.1–E5.3 | Vokabeln und Grammatik zum Schulstart | vor September 2027 |
| P4 | M5.3, M5.4, M5.8, N5.1 | Rechnen vollständig bis auf Geometrie | Herbst 2027 |
| P5 | B3, B4; M5.6, M5.7, G5.1–G5.3 | Geometrie und Karten | Winter 2027 |
| P6 | N5.2–N5.4, G5.4, D5.5, D5.6, E5.4, E5.5 | Klasse 5 vollständig | Frühjahr 2028 |
| P7 | M6.1–M6.4, D6.1–D6.3, D6.5, E6.1–E6.3 | Start Klasse 6 | vor September 2028 |
| P8 | M6.5, M6.6, I6.1–I6.3, H6.1–H6.3 | Informatik, Geschichte | Herbst 2028 |
| P9 | B6.1–B6.4, H6.4–H6.6, D6.4, D6.6, E6.4, E6.5 | Klasse 6 vollständig | Winter 2028/29 |
| P10 | B5; M7.1–M7.3, D7.1–D7.3, E7.1–E7.3; Englisch-Wiederholrunde vor dem Jahrgangsstufentest | Start Klasse 7 | vor September 2029 |
| P11 | M7.4–M7.7, I7.1–I7.3, P7.1–P7.3 | Geometrie, Physik, Informatik | Herbst 2029 |
| P12 | D7.4, D7.5, E7.4, E7.5, H7.1–H7.6, G7.1–G7.3 | Klasse 7 vollständig | Winter 2029/30 |

Je Paket wie bisher: Datendatei, Erzeuger mit unabhängigem Löser, Oberfläche, CSS, Einbindung, Lint/Eigenschaftstests, Suite mit den Layout-Größen, README. Die 3D-Ausgestaltung neuer Inseln kann später kommen.

Nach P3 erst einige Wochen beobachten, was das Kind wirklich nutzt, bevor die Reihenfolge festgezurrt wird.

## 11. Offene Punkte und Risiken

- Die README nennt: Safari auf iPad/iPhone wurde nicht geprüft (nur Chromium). Vor P1 auf den echten Geräten testen, besonders Zeichenbrett (Ziehen mit Finger), Tastenfeld und englische Stimme. Geometrie auf dem iPhone ist eng.
- Lehrwerk der Schule (Reihenfolge, Vokabeln) nachfragen, sobald die Schule feststeht.
- Kuratierte Sätze und Fakten brauchen einen zweiten menschlichen Blick, besonders Geschichte, Biologie, Satzglieder, Kommas.
- Zeichnungen selbst erstellen oder Lizenzen belegen; Tierstimmen und Fotos nur mit Lizenz.
- Pubertät/Sexualkunde: Entscheidung der Eltern.
- Der Lehrplanstand kann sich bis 2029 ändern; vor P7 und P10 neu prüfen.
- Umfang: 89 Stationen sind viel. Wenn gekürzt werden muss: zuerst Längsschnitte, Reise-Stationen und Spezial-Simulationen, zuletzt Mathe, Grammatik, Rechtschreibung und Vokabeln.

## Prüfvermerk

Geprüft am 24.12.2026 (UTC). Gegengelesen: die fünf Recherchedateien; stichprobenartig direkt lehrplanplus.bayern.de (Fachlehrpläne Mathematik, Deutsch, Englisch, NuT 5–7, Geographie 5/7, Geschichte 6/7, Englisch 8, einzelne Servicematerialien), zwei ISB-Dokumente zum Jahrgangsstufentest und die genannten Code-Stellen im Repo (nur gelesen; keine Tests, nichts geändert).

**Korrigiert (belegt)**

- Falsch wiedergegeben: E6.5 "Florida **und** Rocky Mountains" (LP: oder). G5.1 "Gitternetz" (LP: Gradnetz). I6.3 relative Pfade (laut ISB, Aufgabe "Dateipfade", nicht Lehrplaninhalt). I7.2 "Phishing" als LP (kommt im Fachlehrplan NuT 7 nicht vor). Roter Faden "Gleichungen in Klasse 6 mit Brüchen" (Mathematik 6 hat keinen solchen Lernbereich).
- Progression: D6.5 lag in P9, also nach dem Jahrgangsstufentest, den es üben soll; jetzt P7. Der Englisch-Test zu Beginn von Klasse 7 fehlte. "Schreiben 6 in D5.6" wäre in Klasse 6 unsichtbar gewesen (Plan 8.1: ein Spiel, eine Insel, alte Inseln aus); jetzt eigene Station D6.6, Zählung 89.
- Fehlende Lehrplaninhalte ergänzt, vor allem: Gleichungen mit Mal/Geteilt (M5.3), Lagebeziehungen mit Kreis (M5.7), Linsen, Schall, Trennen (N5.2), Mikroskop (N5.1), Zellatmung (N5.3), Gradnetz, Höhendarstellung, Schutz der Erde, Entstehung der Naturräume (G5), Possessivbegleiter (E5.2), Anteile von Anteilen und Prozentpunkte (M6), Themen in H6/H7 und G7; neuer Abschnitt 6.8 zu dem, was offen bleibt.
- Prüfbarkeit enger gefasst: Stadt-/Hofgestaltung (G5.4), Rangfolge von Argumenten (D7.4), selbst gebauter Bestimmungsschlüssel (B6.3), Passwort (I7.2), Diktat gleich klingender Wörter (D5.3), Volksversammlung (H6.3), Reihenfolge von Beweisschritten (M7.4).
- Kleinigkeiten: Punktschreibweise in I6.1 mit kleingeschriebenem Objektnamen wie in den ISB-Beispielen; Klassenname TEXTDOKUMENT in I6.2.
- Wiederverwendung war zu günstig dargestellt: Spaltenrechner nur Divisoren 2–10, Multiplikator höchstens zweistellig, unter 1 000 000 (LP 5 verlangt mehr); Zahlenstrahl ohne negative Zahlen; Atlas ohne Gradnetz und Höhen; Satz-Werkstatt ohne Adverbiale der Art/des Grundes und ohne Haupt-/Nebensatz; keine bedingte Schleife im Code-Labor; `forscher-sim.js` ohne Schatten, Mond und Schalter-Schaltungen; `mg` und Plusquamperfekt fehlen.
- Code-Fundstellen: Die Zeilennummern in Abschnitt 8 passen bei den Stichproben zum heutigen Arbeitsstand. Berichtigt bzw. ergänzt: Beginn des Klasse-4-Abschnitts im README (366), voller Pfad von `schulweg.js`, Test `profiles-start.js`.

**Offen, nicht geändert**

- Die Aufwandsstufen wurden trotz der zusätzlichen Arbeit (Spaltenrechner, Code-Labor, Simulationen) nicht neu geschätzt; M5.3, I7.3, P7.2 und P7.3 können teurer werden. Größenschätzung in Abschnitt 9 ist nicht nachprüfbar.
- G7.3 bündelt drei der sechs Lernbereiche von Geographie 7 in einer M-Station; das ist vermutlich zu knapp.
- N5.3, N5.2 und G5.4 sind nach den Ergänzungen sehr breit; beim Bau teilen.
- Start Klasse 6 (P7) und 7 (P10) ohne Inseln für Natur/Technik und Gesellschaft; diese kommen erst im Herbst oder Winter.
- Nicht geprüft: Stundentafel (GSO) erneut, Mathematik 7 und die Geschichts- und Geographietexte Satz für Satz, Lautschrift/Minimalpaare mit Gerätestimme, Safari/iPad.
