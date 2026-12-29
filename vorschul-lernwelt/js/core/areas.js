/* ==========================================================================
   Lernbereiche („Inseln“) und Sticker-Sammlung.
   Die Reihenfolge der Spiele in `games` bestimmt die Anordnung auf der
   Bereichsseite (vom Leichten zum Schweren). Nicht vorhandene Spiele
   werden einfach ausgeblendet.
   ========================================================================== */
(function () {
  'use strict';
  const LT = window.LT;

  /** Bereichsfilter „stages“: Inseln (und einzelne Spiele über def.stages) mit stages: [...] sind nur in diesen Lernstufen sichtbar –
      ausgeblendet, nicht gesperrt. Ohne stages: in jeder Lernstufe sichtbar (z. B. die Malwerkstatt). Kita- und Klasse-1-Inseln gelten für
      Vorschule und Klasse 1, die K4-Inseln für Klasse 4, mathe5, deutsch5 und englisch5 für Klasse 5 (ab Klasse 5 siehe contentStage und den Elternschalter showEarlier). */
  const KITA = ['vorschule', 'klasse1'];
  const K4 = ['klasse4'];

  LT.areas = [
    {
      id: 'zahlen',
      stages: KITA,
      title: 'Zahlenland',
      icon: '🔢',
      deco: ['1', '2', '3', '🍎'],
      color: '#ff8a3d',
      soft: '#ffe3cf',
      hello: 'Willkommen im Zahlenland! Hier zählen, vergleichen und rechnen wir.',
      parent:
        'Mathematische Vorläuferfähigkeiten: Zählen, Mengen auf einen Blick erfassen, Ziffern kennen, Mengen vergleichen, Zahlenreihe, Zahlzerlegung und erstes Rechnen bis 10 bzw. 20 – stets mit Bildern und Punktmustern (Mengen-Zahlen-Kompetenz nach Krajewski).',
      games: ['zaehlen', 'blitzblick', 'zahlen-erkennen', 'mengen-vergleich', 'zahlenreihe', 'zahlenhaus', 'rechnen'],
    },
    {
      id: 'sprache',
      stages: KITA,
      title: 'Buchstabenland',
      icon: '🔠',
      deco: ['A', 'B', 'C', '📖'],
      color: '#8e6cef',
      soft: '#e8e0ff',
      hello: 'Willkommen im Buchstabenland! Hier spielen wir mit Reimen, Silben, Lauten und Buchstaben.',
      parent:
        'Phonologische Bewusstheit (stärkster Prädiktor für den Lese-/Schreiberwerb): Reime, Silben, Anlaute, Lautverbindung – angelehnt an Trainingsprogramme wie „Hören, lauschen, lernen“. Dazu Buchstabenkenntnis, erstes Lesen und Wortschatz (Gegensätze, Oberbegriffe).',
      games: ['reime', 'silben', 'roboter', 'anlaut', 'buchstaben', 'erstes-lesen', 'gegensaetze', 'oberbegriffe'],
    },
    {
      id: 'formen',
      stages: KITA,
      title: 'Formen & Farben',
      icon: '🎨',
      deco: ['🔺', '🟦', '⚪', '⭐'],
      color: '#ff5fa2',
      soft: '#ffe0ee',
      hello: 'Willkommen bei Formen und Farben! Hier entdecken wir Kreise, Dreiecke, Farben und Muster.',
      parent:
        'Geometrische Grunderfahrungen und visuelle Wahrnehmung: Formen benennen und wiedererkennen, Farben und Farbmischung, Muster erkennen und fortsetzen (Vorstufe algebraischen Denkens), Ordnen nach Größe (Seriation).',
      games: ['formen', 'farben', 'muster', 'groessen'],
    },
    {
      id: 'denken',
      stages: KITA,
      title: 'Denk-Insel',
      icon: '🧩',
      deco: ['❓', '💡', '🃏', '🔍'],
      color: '#1fb5c9',
      soft: '#d3f4f8',
      hello: 'Willkommen auf der Denk-Insel! Hier trainieren wir Gedächtnis und schlaue Köpfe.',
      parent:
        'Exekutive Funktionen und logisches Denken: Arbeitsgedächtnis (visuell und auditiv), langes Zuhören und Behalten, Klassifizieren, Figur-Grund-Wahrnehmung, zeitlich-logische Reihenfolgen, Schlussfolgern (Bilder-Sudoku). Diese Fähigkeiten sagen Schulerfolg nachweislich vorher.',
      games: ['memory', 'passt-nicht', 'schatten', 'was-fehlt', 'reihenfolge', 'toene-merken', 'bilder-sudoku', 'suchen', 'geschichten'],
    },
    {
      id: 'welt',
      stages: KITA,
      title: 'Entdecker-Welt',
      icon: '🌍',
      deco: ['🦁', '🚦', '☀️', '⏰'],
      color: '#3dbe6b',
      soft: '#daf6e3',
      hello: 'Willkommen in der Entdecker-Welt! Hier erforschen wir Tiere, Körper, Gefühle und vieles mehr.',
      parent:
        'Sachwissen und Orientierung: Raum-Lage-Begriffe (oben, unter, neben …), Körperteile, Gefühle erkennen (sozial-emotionales Lernen), sicherer Schulweg, Tiere und ihre Lebensräume, Jahreszeiten, Tagesablauf, Wochentage und die Uhr.',
      games: ['raumlage', 'koerper', 'gefuehle', 'verkehr', 'tiere', 'jahreszeiten', 'uhr'],
    },
    {
      id: 'werkstatt',
      title: 'Malwerkstatt',
      icon: '✏️',
      deco: ['🖍️', '〰️', '✨', '🖌️'],
      color: '#f2a900',
      soft: '#fff0c7',
      hello: 'Willkommen in der Malwerkstatt! Hier malen wir, spuren nach und verbinden Punkte.',
      parent:
        'Feinmotorik und Graphomotorik als Vorbereitung auf das Schreiben: Schwungübungen, Ziffern und Buchstaben in richtiger Schreibrichtung nachspuren, Zahlen der Reihe nach verbinden, kreatives Ausmalen.',
      games: ['nachspuren', 'punkte-verbinden', 'ausmalen', 'rechne-male', 'spiegel-atelier'],
      // Ab Klasse 4 (…K4): ohne Nachspuren und Punkte-verbinden, die beiden Klasse-4-Spiele zuerst
      helloK4: 'Willkommen in der Malwerkstatt! Hier malst du mit Rechenaufgaben und zeichnest Spiegelmuster.',
      parentK4:
        'Kreatives mit Mathematik der Klasse 4: „Rechne & male“ übt Kopfrechnen (Einmaleins, Teilen, Plus und Minus, Rechentricks) auf der aktuellen Stufe Ihres Kindes, das Ergebnis bestimmt die Farbe. Im „Spiegel-Atelier“ entstehen eigene Muster mit Achsen- und Drehsymmetrie.',
      gamesK4: ['rechne-male', 'spiegel-atelier', 'ausmalen'],
    },
    /* ---- Schule (Brücke Vorschule → Ende Klasse 1). grade:1 = eigene Reihe auf der Weltkarte ---- */
    {
      id: 'mathe1', grade: 1,
      stages: KITA,
      title: 'Rechenschule',
      icon: '🧮',
      deco: ['10', '20', '+', '€'],
      color: '#e8590c',
      soft: '#ffe8d6',
      hello: 'Willkommen in der Rechenschule! Hier rechnen wir wie die Schulkinder – bis zwanzig und darüber hinaus.',
      parent:
        'Mathematik Klasse 1 (KMK-Leitideen Zahlen & Operationen, Muster & Strukturen, Größen): Zwanzigerraum strukturiert erfassen (Kraft der Fünf, Zehnerfeld), Nachbarzahlen, Plus/Minus bis 20, Zehnerübergang mit Zerlegungsstrategie, Verdoppeln/Halbieren, Tausch- und Umkehraufgaben, Zahlenmauern, Sachaufgaben und Rechnen mit Geld.',
      games: ['zehnerfeld', 'zahlen-nachbarn', 'rechenrakete', 'zehnerbruecke', 'verdoppeln', 'aufgabenfamilie', 'zahlenmauer', 'sachrechnen', 'kaufladen'],
    },
    {
      id: 'deutsch1', grade: 1,
      stages: KITA,
      title: 'Leseschule',
      icon: '📚',
      deco: ['Ma', 'Le', 'Ab', '✏️'],
      color: '#5f3dc4',
      soft: '#e5dbff',
      hello: 'Willkommen in der Leseschule! Hier lesen und schreiben wir unsere ersten Wörter und Sätze.',
      parent:
        'Deutsch Klasse 1 (KMK-Bereiche Lesen, Schreiben, Sprache untersuchen): Silbenlesen und Lautsynthese, lautgetreues Schreiben mit der Anlauttabelle, Lauthören (An-, In-, Auslaut, Lautanzahl), Blitzwörter aus dem Grundwortschatz, Sätze bauen (Großschreibung am Satzanfang, Punkt), Leseverständnis und erste Wortarten.',
      games: ['silbenlesen', 'schreibwerkstatt', 'hoerkoenig', 'blitzwoerter', 'satzbaumeister', 'lesedetektiv', 'wortarten'],
    },
    {
      id: 'sach1', grade: 1,
      stages: KITA,
      title: 'Sachkunde-Schule',
      icon: '🔬',
      deco: ['🚸', '🦷', '💧', '♻️'],
      color: '#2b8a3e',
      soft: '#d3f9d8',
      hello: 'Willkommen in der Sachkunde-Schule! Hier forschen wir wie richtige Schulkinder.',
      parent:
        'Sachunterricht Klasse 1: sicherer Schulweg (Verkehrszeichen, Notruf 112), Körper und Gesundheit (Sinne, Zähne, Ernährung), erste Experimente (Schwimmen und Sinken: Vermuten – Ausprobieren – Erklären) und Umwelt (Müll trennen und vermeiden).',
      games: ['schulweg', 'koerperlabor', 'schwimmen-sinken', 'muell'],
    },
  ];

  /* ---- Klasse 4 (grade:4): Bereiche werden erst mit ihrem ersten Spiel angemeldet (LT.registerGame): eine Insel ohne Spiel gibt es nicht.
     Mathe 4 / Deutsch 4 / Sachunterricht 4 (Lehrplan: LehrplanPLUS Bayern Jahrgangsstufe 3/4, neutrale Fachbegriffe). ---- */
  LT.areaDefs = {
    mathe4: {
      id: 'mathe4', grade: 4, stages: K4,
      title: 'Mathe-Arena',
      icon: '🥋',
      deco: ['×', '÷', '1000', '≈'],
      color: '#d9480f',
      soft: '#ffe8d6',
      hello: 'Willkommen in der Mathe-Arena! Hier trainierst du Kopfrechnen, Rechentricks und räumliches Denken.',
      parent:
        'Mathematik Klasse 3/4 (LehrplanPLUS Bayern: Zahlen und Operationen, Raum und Form, Größen und Messen, Daten und Zufall): Einmaleins sicher und umgekehrt, Division mit Rest, Rechenvorteile und Rechengesetze, Überschlag und Runden, Rechnen mit Zehnern, Hundertern und Tausendern, Zahlenraum bis eine Million, Größen und Messen (Geld, Längen, Gewichte, Hohlmaße, Zeit, auch mit Kommaschreibweise), schriftliche Rechenverfahren in Spalten (Addieren, Subtrahieren, Multiplizieren, Dividieren) mit Fehlersuche, Ziffernrätseln, Überschlag und Probe, Sachrechnen mit Textaufgaben (Frage finden, nötige und überflüssige Angaben, Rechnung wählen, Diagramme und Tabellen lesen, Überschlag, mehrschrittige Aufgaben und Rechenwege vergleichen), Knobeln und Problemlösen (Möglichkeiten zählen, Zufall und Chance, Muster und Folgen, Logik-, Waagen- und Zahlenrätsel), Geometrie (Würfelnetze und Würfelbauten, Symmetrie, Vergrößern und Verkleinern, Fläche und Umfang durch Auszählen, Körper; parallel und senkrecht als Vorbereitung auf Klasse 5), Brüche (Hälfte, Viertel, Dreiviertel gehören zum Lehrplan; Drittel bis Zehntel, Vergleichen, Bruchteile von Mengen und der Bruchstrahl sind ein freiwilliger Vorgriff auf die 6. Klasse). Die Aufgaben passen sich Fertigkeit für Fertigkeit automatisch dem Können Ihres Kindes an (Stufen 1 bis 8).',
      games: [],
    },
    deutsch4: {
      id: 'deutsch4', grade: 4, stages: K4,
      title: 'Sprach-Werkstatt',
      icon: '✒️',
      deco: ['Ä', 'ß', '„“', 'abc'],
      color: '#7048e8',
      soft: '#e5dbff',
      hello: 'Willkommen in der Sprach-Werkstatt! Hier knobeln wir an Wörtern, Sätzen und der Rechtschreibung.',
      parent:
        'Deutsch Klasse 3/4 (LehrplanPLUS Bayern: Lesen, Richtig schreiben, Sprache und Sprachgebrauch untersuchen): Rechtschreibstrategien, Zeitformen der Verben, Satzarten und Satzglieder (Subjekt, Prädikat, Objekt, Orts- und Zeitangabe), Texte verstehen und längeres Dranbleiben an mehreren Texten, Wortarten, die vier Fälle, Vergleichsstufen und Wortbausteine, eigene Sätze schreiben und umbauen. Eigene Texte plant, schreibt und überarbeitet Ihr Kind im Schreibheft. Die App bewertet sie nicht. Handschrift übt sie nicht; das braucht Heft und Stift.',
      games: [],
    },
    sach4: {
      id: 'sach4', grade: 4, stages: K4,
      title: 'Forscher-Labor',
      icon: '🧪',
      deco: ['⚡', '🧲', '🌦️', '🔬'],
      color: '#2f9e44',
      soft: '#d3f9d8',
      hello: 'Willkommen im Forscher-Labor! Hier erforschen wir Strom, Magnete, Wetter und vieles mehr.',
      parent:
        'Heimat- und Sachunterricht Klasse 3/4 (LehrplanPLUS Bayern): Natur und Umwelt (Strom, Magnetismus, Schall, Licht, Wetter), Körper und Gesundheit, Zeit und Wandel, Raum und Mobilität.',
      games: [],
    },
    tueftler: {
      id: 'tueftler', grade: 4, stages: K4,
      title: 'Tüftler-Insel',
      icon: '🤖',
      deco: ['{ }', '⚙️', '↻', '1 0'],
      color: '#0b7285',
      soft: '#c5f6fa',
      hello: 'Willkommen auf der Tüftler-Insel! Hier programmierst du einen kleinen Roboter.',
      parent:
        'Informatische Bildung und räumliches Denken (LehrplanPLUS Bayern, Jahrgangsstufe 3/4: Algorithmen und Muster, Problemlösen): Befehle in die richtige Reihenfolge bringen, Schleifen, Bedingungen und eine eigene Funktion nutzen, Wege in einer Welt mit Höhen planen. Kein Tippen von Programmtext: Das Kind baut Programme aus Karten.',
      games: [],
    },
    englisch4: {
      id: 'englisch4', grade: 4, stages: K4,
      title: 'English Corner',
      icon: '💬',
      deco: ['ABC', 'Hello', '🕒', '☎️'],
      color: '#b3262e',
      soft: '#fde3e5',
      hello: 'Welcome to English Corner! Hier übst du Englisch: Wörter, Hören, Sätze und kleine Gespräche.',
      parent:
        'Englisch (LehrplanPLUS Bayern, Fachlehrplan Englisch Jahrgangsstufe 3/4: Themen Freunde und Familie, Schule, Freizeit und Feste, Einkaufen; Sprachhandlungen wie begrüßen, sich vorstellen, bitten, danken, nach der Uhrzeit fragen; Hörverstehen, Leseverstehen, Schreiben als Abschreiben und Auswählen). Die Aufgaben sind durchgehend britisches Englisch (colour, Mum, have got, football). Zu jeder Aufgabe passt genau eine Antwort; Gleichklänge, mehrdeutige Wörter und amerikanische Formen werden vermieden.',
      games: [],
    },
    mathe5: {
      id: 'mathe5', grade: 5, stages: ['klasse5'],
      title: 'Mathe-Sternwarte',
      icon: '🔭',
      deco: ['−7', '10⁶', 'km', '📐'],
      color: '#364fc7',
      soft: '#dbe4ff',
      hello: 'Willkommen in der Mathe-Sternwarte! Hier rechnest du mit großen Zahlen, mit Plus und Minus und mit Größen.',
      parent:
        'Mathematik Klasse 5 am Gymnasium (LehrplanPLUS Bayern): Zahlen und Zahlenstrahl (große Zahlen, Runden, ganze Zahlen), Addieren und Subtrahieren (auch schriftlich und mit negativen Zahlen) und Größen (Einheiten, Dreisatz, Maßstab). Weitere Lernbereiche der Klasse 5 gibt es noch nicht.',
      games: [],
    },
    deutsch5: {
      id: 'deutsch5', grade: 5, stages: ['klasse5'],
      title: 'Deutsch-Bibliothek',
      icon: '🏛️',
      deco: ['„“', '?!', 'ie', 'ß'],
      color: '#a61e4d',
      soft: '#ffe3ec',
      hello: 'Willkommen in der Deutsch-Bibliothek! Hier erforschst du Wortarten, Satzglieder, Rechtschreibung und Satzzeichen.',
      parent:
        'Deutsch Klasse 5 am Gymnasium (LehrplanPLUS Bayern, Lernbereich „Sprachgebrauch und Sprache untersuchen und reflektieren“): Wortarten mit lateinischen Fachbegriffen, Deklination, Steigerung, Tempora und Wortbildung; Satzglieder, Satzarten, Haupt- und Nebensatz; Rechtschreibstrategien, s-Laute, Groß- und Kleinschreibung und Diktat; Satzschlusszeichen, wörtliche Rede und Komma. Aufsätze, Vorlesen und Literatur übt die App nicht, und eigene Stationen zum Leseverstehen gibt es für Klasse 5 noch nicht.',
      games: ['d5-wort', 'd5-satz', 'd5-recht', 'd5-zeichen'],
    },
    englisch5: {
      id: 'englisch5', grade: 5, stages: ['klasse5'],
      title: 'English Garden',
      icon: '💂',
      deco: ['the', '’s', 'to', '?'],
      color: '#2b7a3d',
      soft: '#ddf3df',
      hello: 'Willkommen im Englisch-Garten! Hier übst du englische Wörter, Grammatik und Zeitformen.', // ohne englische Wörter: das liest die deutsche Stimme
      parent:
        'Englisch Klasse 5 am Gymnasium (LehrplanPLUS Bayern, erstes Lernjahr der Sekundarstufe, etwa Niveau A1): Wortschatz mit Zahlen, Uhrzeit und Datum, Wortverbindungen, falschen Freunden und Schreibfallen; Grammatik mit Plural, Artikel, Genitiv, Pronomen, Mengenwörtern, be, have got, can und must, Wortstellung, Verneinung, Fragen und Kurzantworten; Zeitformen simple present, present progressive und simple past. Britische und amerikanische Schreibung gelten, ebenso Lang- und Kurzformen. Die Beispiele sind eigene Sätze und keinem Lehrwerk zugeordnet; die Reihenfolge der Wörter und Themen in der Schule kann abweichen. Hören, Aussprache, freies Sprechen, Lesetexte und Landeskunde übt die App für Klasse 5 noch nicht.',
      games: ['e5-words', 'e5-grammar', 'e5-time'],
    },
  };
  /** Lernstufe des spielenden Kindes ('vorschule' | 'klasse1' | 'klasse4' | … | 'klasse7'). */
  const stageNow = () => { try { return LT.progress.stage(); } catch (e) { return 'vorschule'; } };
  LT.stageNow = stageNow;
  /** Ab Klasse 5 bleiben diese Bereiche mit ihren Klasse-4-Spielen zusätzlich zum Jahrgang sichtbar (Tüftler-Insel, Malwerkstatt). */
  const CARRY = { tueftler: true, werkstatt: true };
  /** Hat irgendein Spiel die Stufe in seinem Filter (def.stages, sonst die Insel)? */
  const hasContent = (stage) => Object.keys(LT.games || {}).some((id) => {
    const g = LT.games[id];
    const list = Array.isArray(g.stages) && g.stages.length ? g.stages : (LT.areaById(g.area) || {}).stages;
    return Array.isArray(list) && list.indexOf(stage) >= 0;
  });
  /** Stufe, nach der gefiltert wird: die des Kindes. Gibt es für eine Stufe ab Klasse 5 noch kein eigenes Spiel, gilt die höchste darunter
      mit Inhalt (mindestens Klasse 4) – so sieht ein Kind nie eine fast leere Karte. */
  const contentStage = (stage) => {
    let st = stage || stageNow();
    while (LT.stages.atLeast(st, 'klasse5') && !hasContent(st)) st = LT.stages.below(st);
    return st;
  };
  LT.contentStage = contentStage;
  /** Elternschalter „Frühere Jahrgänge zum Wiederholen zeigen“ (settings.showEarlier, ohne Eintrag aus). Wirkt erst ab Klasse 5 und
      nur auf Klasse 4 und höher: Kita- und Klasse-1-Inseln kommen nie zurück. */
  const earlierOn = () => { try { return !!LT.progress.settings().showEarlier; } catch (e) { return false; } };
  /** Gilt der Filter stages (Liste) für die Lernstufe im Bereich areaId? Ohne Liste: immer. */
  const stageOk = (stages, stage, areaId) => {
    if (!Array.isArray(stages) || !stages.length) return true;
    const st = contentStage(stage);
    if (stages.indexOf(st) >= 0) return true;
    if (!LT.stages.atLeast(st, 'klasse5')) return false;
    if (CARRY[areaId] && stages.indexOf('klasse4') >= 0) return true;
    return earlierOn() && stages.some((x) => LT.stages.atLeast(x, 'klasse4') && !LT.stages.atLeast(x, st));
  };
  /** Ist die Insel für die Lernstufe sichtbar? (Flos Insel 'hub' immer) */
  LT.areaShown = function (areaId, stage) {
    if (areaId === 'hub') return true;
    const a = typeof areaId === 'object' ? areaId : LT.areaById(areaId);
    return !!a && stageOk(a.stages, stage, a.id);
  };
  /** Ist das Spiel für die Lernstufe sichtbar? (def.stages, sonst die Insel; def.sichtbar(stage) kann es zusätzlich ausblenden) */
  LT.gameShown = function (gameId, stage) {
    const g = typeof gameId === 'object' ? gameId : LT.games[gameId];
    if (!g) return false;
    if (typeof g.sichtbar === 'function' && !g.sichtbar(stage || stageNow())) return false;
    if (Array.isArray(g.stages) && g.stages.length) return stageOk(g.stages, stage, g.area);
    return LT.areaShown(g.area, stage);
  };

  LT.areaById = (id) => LT.areas.find((a) => a.id === id) || null;
  /** Spielt das Kind auf Klasse 4 oder höher? */
  const ab4 = () => LT.stages.atLeast(stageNow(), 'klasse4');
  /** Text einer Insel für das spielende Kind (feld: 'hello' | 'parent'); ab Klasse 4 gilt der eigene (…K4), falls es einen gibt. */
  LT.areaText = (a, feld) => (ab4() && a[feld + 'K4']) || a[feld];
  /** Inseln in Anzeige-Reihenfolge (Karte 2D und 3D). Ab Klasse 4 steht der höchste Jahrgang vorn, die Malwerkstatt hinten; darunter unverändert LT.areas. */
  LT.orderedAreas = () => (ab4() ? LT.areas.slice().sort((a, b) => (b.grade || 0) - (a.grade || 0)) : LT.areas);
  /** Vorhandene Spiele eines Bereichs in Anzeige-Reihenfolge. */
  LT.gamesOfArea = function (areaId) {
    const a = LT.areaById(areaId);
    if (!a) return [];
    const ordered = ((ab4() && a.gamesK4) || a.games).filter((id) => LT.games[id]);
    // Spiele, die registriert, aber nicht in der Liste sind, hinten anfügen
    LT.gameOrder.forEach((id) => {
      if (LT.games[id].area === areaId && !ordered.includes(id)) ordered.push(id);
    });
    return ordered.map((id) => LT.games[id]);
  };
  /** Nur die für die Lernstufe sichtbaren Spiele eines Bereichs (Filter stages). */
  LT.shownGamesOfArea = (areaId, stage) => LT.gamesOfArea(areaId).filter((g) => LT.gameShown(g, stage));

  /* --------------------------------------------------------------------
     Sticker-Album: 56 Sticker in 7 Themen. Alle 4 Sterne gibt es einen.
     -------------------------------------------------------------------- */
  const THEMES = [
    { id: 'tiere', title: 'Tierfreunde', icon: '🐾', items: [['🐶', 'Hund'], ['🐱', 'Katze'], ['🦁', 'Löwe'], ['🐯', 'Tiger'], ['🐼', 'Panda'], ['🐨', 'Koala'], ['🐸', 'Frosch'], ['🐵', 'Affe']] },
    { id: 'fahrzeuge', title: 'Fahrzeuge', icon: '🚦', items: [['🚒', 'Feuerwehrauto'], ['🚓', 'Polizeiauto'], ['🚑', 'Krankenwagen'], ['🚜', 'Traktor'], ['🚂', 'Lokomotive'], ['🚁', 'Hubschrauber'], ['🏎️', 'Rennauto'], ['🚀', 'Rakete']] },
    { id: 'dinos', title: 'Dinos & Fabelwesen', icon: '🦕', items: [['🦕', 'Langhals-Dino'], ['🦖', 'T-Rex'], ['🐉', 'Drache'], ['🦄', 'Einhorn'], ['🤖', 'Roboter'], ['👽', 'Außerirdischer'], ['👻', 'Gespenst'], ['🧙', 'Zauberer']] },
    { id: 'meer', title: 'Unterwasserwelt', icon: '🌊', items: [['🐳', 'Wal'], ['🐬', 'Delfin'], ['🦈', 'Hai'], ['🐙', 'Krake'], ['🐠', 'Tropenfisch'], ['🐢', 'Schildkröte'], ['🦀', 'Krabbe'], ['🐚', 'Muschel']] },
    { id: 'weltall', title: 'Weltall', icon: '🪐', items: [['🌍', 'Erde'], ['🌙', 'Mond'], ['☀️', 'Sonne'], ['⭐', 'Stern'], ['🪐', 'Saturn'], ['🛸', 'Ufo'], ['☄️', 'Komet'], ['🌈', 'Regenbogen']] },
    { id: 'sport', title: 'Sport & Musik', icon: '🏆', items: [['⚽', 'Fußball'], ['🏀', 'Basketball'], ['🎾', 'Tennisball'], ['🚲', 'Fahrrad'], ['🥇', 'Goldmedaille'], ['🏆', 'Pokal'], ['🎸', 'Gitarre'], ['🥁', 'Trommel']] },
    { id: 'lecker', title: 'Leckereien', icon: '🍓', items: [['🍕', 'Pizza'], ['🍦', 'Eis'], ['🍩', 'Donut'], ['🍉', 'Melone'], ['🍓', 'Erdbeere'], ['🧁', 'Muffin'], ['🍪', 'Keks'], ['🍭', 'Lutscher']] },
  ];
  LT.stickerThemes = THEMES;
  // Reihenfolge der Freischaltung: reihum aus den Themen, damit es abwechslungsreich bleibt
  LT.stickers = [];
  for (let i = 0; i < 8; i++) {
    THEMES.forEach((t) => {
      const [e, name] = t.items[i];
      LT.stickers.push({ id: `${t.id}-${i}`, e, name, theme: t.id });
    });
  }
  LT.stickerById = (id) => LT.stickers.find((s) => s.id === id) || LT.stickersK4.find((s) => s.id === id) || null;

  /* --------------------------------------------------------------------
     Klasse 4: drei zusätzliche Sticker-Themen (je GENAU 8, keine Marken oder Lizenzfiguren). Sie gelten erst ab der Lernstufe klasse4:
     LT.stickers (die 56 Sticker der Vorschule/Klasse 1) bleibt in Katalog und Reihenfolge unverändert. Für klasse4 gilt
     LT.stickersFor('klasse4'): zuerst die neuen Themen (reihum), danach die alten 56 (ein Kind der Stufe darf sie weiter sammeln).
     Das Tempo bestimmt LT.progress (Sterne je Sticker, siehe progress.js: P.starsPerSticker).
     -------------------------------------------------------------------- */
  const THEMES_K4 = [
    { id: 'erfinder', title: 'Erfinder & Entdecker', icon: '🔭', items: [['🔭', 'Teleskop'], ['🔬', 'Mikroskop'], ['🧪', 'Reagenzglas'], ['💡', 'Glühbirne'], ['⚙️', 'Zahnrad'], ['🧲', 'Magnet'], ['🧭', 'Kompass'], ['🔋', 'Batterie']] },
    { id: 'zeitreise', title: 'Zeitreise', icon: '🏺', items: [['🏺', 'Tonkrug'], ['🏛️', 'Tempel'], ['🗿', 'Steinfigur'], ['📜', 'Schriftrolle'], ['🏰', 'Burg'], ['⚔️', 'Ritterschwerter'], ['⛵', 'Segelschiff'], ['🗺️', 'Schatzkarte']] },
    { id: 'natur', title: 'Wetter & Natur', icon: '⛈️', items: [['⛈️', 'Gewitter'], ['🌪️', 'Wirbelsturm'], ['❄️', 'Schneeflocke'], ['🌋', 'Vulkan'], ['🌫️', 'Nebel'], ['☔', 'Regenschirm'], ['🏔️', 'Berggipfel'], ['🌵', 'Kaktus']] },
  ];
  LT.stickerThemesK4 = THEMES_K4;
  LT.stickersK4 = [];
  for (let i = 0; i < 8; i++) {
    THEMES_K4.forEach((t) => {
      const [e, name] = t.items[i];
      LT.stickersK4.push({ id: `${t.id}-${i}`, e, name, theme: t.id });
    });
  }
  /** Gilt die Lernstufe als Klasse 4 oder höher (Rang ≥ 2)? Ohne Angabe die des spielenden Kindes. */
  const isK4 = (stage) => (stage === undefined ? (LT.progress && LT.progress.profile ? LT.progress.stageRank() >= 2 : false) : LT.stages.atLeast(stage, 'klasse4'));
  /** Sticker-Katalog in Freischalt-Reihenfolge für die Lernstufe: klasse4 = neue Themen, dann die 56 alten; sonst unverändert die 56. */
  LT.stickersFor = (stage) => (isK4(stage) ? LT.stickersK4.concat(LT.stickers) : LT.stickers);
  /** Themen (Albumseiten) für die Lernstufe: klasse4 = neue Themen zuerst, dann die alten sieben. */
  LT.stickerThemesFor = (stage) => (isK4(stage) ? THEMES_K4.concat(THEMES) : THEMES);
  /** Alle Sticker, die es gibt (Konto-Katalog, Reihenfolge beim Zusammenführen): die alten 56, danach die neuen 24. */
  LT.stickersAll = () => LT.stickers.concat(LT.stickersK4);
})();
