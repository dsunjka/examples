/* ==========================================================================
   Satz-Daten für die „Satz-Werkstatt“ (Deutsch Klasse 4, LehrplanPLUS Bayern Jahrgangsstufe 3/4: Sprache und Sprachgebrauch untersuchen –
   Satzarten, Satzglieder, Umstellprobe, Subjekt, Prädikat, Objekte, Orts- und Zeitangaben).
   Alles von Hand geschrieben und prüfbar: LT.k4.sgd = { NOUNS, NAMES, ADJ, DET, FRAMES, ORT, ZEIT, MODAL, IMP, … }.

   Grundsatz: Es gibt KEINE freie Satzerzeugung. Jeder Satz entsteht aus Satzgliedern (Subjekt, Prädikat, Dativobjekt, Akkusativobjekt, Ortsangabe,
   Zeitangabe), die aus Bausteinlisten mit Rollenetikett zusammengesetzt werden; damit steht die Rolle jedes Wortes durch den Bau fest.
   Die Bausteine kommen aus „Satzrahmen“ (FRAMES): ein Verb, wer es tun kann (Subjekt-Klasse) und welche Objekte dazu passen
   (z. B. malen: Person – Bild, Blume, Haus …), damit jeder Satz auch sinnvoll ist. Die Verbformen kommen aus der geprüften Verbtabelle der
   Zeitreise (verben-daten.js); Modalverben und ein paar Verben mit nur dritter Person stehen unten.

   Bewusst ausgelassen (damit jede Rolle eindeutig ist): Genitivobjekt, Präpositionalobjekt (warten auf …), Verben mit fester Raumergänzung
   (wohnen, legen, stellen: „in Berlin“), sein/werden/bleiben als Vollverb (Prädikativ), Adverbiale der Art und Weise und des Grundes
   (Lehrplan 3/4 nennt nur „Orts- und Zeitangaben“), Nomen mit n-Deklination (der Junge, den Jungen), Pronomen sie/es/uns/euch als Objekt (Form
   gleich Nominativ oder Dativ/Akkusativ). Das Subjekt-Verb-Passung, der Fall der Objekte und die Beugung von Artikel und Adjektiv entstehen aus
   Tabellen; die unabhängige Prüfung (tests/lib/satz-regeln.js) analysiert jeden Satz mit einer eigenen Tabelle und einem eigenen Satzanalysator.
   ========================================================================== */
(function () {
  'use strict';
  const LT = window.LT;
  const K = LT.k4;
  const SD = (K.sgd = {});

  /* ---------------- Nomen: [Singular, Geschlecht, Plural, Dativ Plural, Klasse] ----------------
     Klasse: P Person, T Tier, D Ding. Geschlecht m/f/n. „-“ = kein Plural (nur bestimmter Artikel im Singular). */
  const NOUNS = [];
  const N = (sg, gen, pl, dpl, cls) => NOUNS.push({ sg, gen, pl: pl === '-' ? null : pl, dpl: dpl === '-' ? null : dpl, cls });
  /* Personen */
  N('Lehrer', 'm', 'Lehrer', 'Lehrern', 'P'); N('Lehrerin', 'f', 'Lehrerinnen', 'Lehrerinnen', 'P');
  N('Mutter', 'f', 'Mütter', 'Müttern', 'P'); N('Vater', 'm', 'Väter', 'Vätern', 'P');
  N('Oma', 'f', 'Omas', 'Omas', 'P'); N('Opa', 'm', 'Opas', 'Opas', 'P');
  N('Bruder', 'm', 'Brüder', 'Brüdern', 'P'); N('Schwester', 'f', 'Schwestern', 'Schwestern', 'P');
  N('Freund', 'm', 'Freunde', 'Freunden', 'P'); N('Freundin', 'f', 'Freundinnen', 'Freundinnen', 'P');
  N('Kind', 'n', 'Kinder', 'Kindern', 'P'); N('Mädchen', 'n', 'Mädchen', 'Mädchen', 'P');
  N('Mann', 'm', 'Männer', 'Männern', 'P'); N('Frau', 'f', 'Frauen', 'Frauen', 'P');
  N('Schüler', 'm', 'Schüler', 'Schülern', 'P'); N('Schülerin', 'f', 'Schülerinnen', 'Schülerinnen', 'P');
  N('Bäcker', 'm', 'Bäcker', 'Bäckern', 'P'); N('Gärtner', 'm', 'Gärtner', 'Gärtnern', 'P');
  N('Onkel', 'm', 'Onkel', 'Onkeln', 'P'); N('Tante', 'f', 'Tanten', 'Tanten', 'P');
  N('Trainer', 'm', 'Trainer', 'Trainern', 'P'); N('Nachbarin', 'f', 'Nachbarinnen', 'Nachbarinnen', 'P');
  /* Tiere */
  N('Hund', 'm', 'Hunde', 'Hunden', 'T'); N('Katze', 'f', 'Katzen', 'Katzen', 'T');
  N('Vogel', 'm', 'Vögel', 'Vögeln', 'T'); N('Pferd', 'n', 'Pferde', 'Pferden', 'T');
  N('Kuh', 'f', 'Kühe', 'Kühen', 'T'); N('Fisch', 'm', 'Fische', 'Fischen', 'T');
  N('Maus', 'f', 'Mäuse', 'Mäusen', 'T'); N('Igel', 'm', 'Igel', 'Igeln', 'T');
  N('Esel', 'm', 'Esel', 'Eseln', 'T'); N('Schaf', 'n', 'Schafe', 'Schafen', 'T');
  N('Frosch', 'm', 'Frösche', 'Fröschen', 'T'); N('Hamster', 'm', 'Hamster', 'Hamstern', 'T');
  /* Dinge */
  N('Ball', 'm', 'Bälle', 'Bällen', 'D'); N('Buch', 'n', 'Bücher', 'Büchern', 'D');
  N('Brief', 'm', 'Briefe', 'Briefen', 'D'); N('Bild', 'n', 'Bilder', 'Bildern', 'D');
  N('Kuchen', 'm', 'Kuchen', 'Kuchen', 'D'); N('Apfel', 'm', 'Äpfel', 'Äpfeln', 'D');
  N('Brot', 'n', 'Brote', 'Broten', 'D'); N('Geschichte', 'f', 'Geschichten', 'Geschichten', 'D');
  N('Lied', 'n', 'Lieder', 'Liedern', 'D'); N('Spiel', 'n', 'Spiele', 'Spielen', 'D');
  N('Geschenk', 'n', 'Geschenke', 'Geschenken', 'D'); N('Blume', 'f', 'Blumen', 'Blumen', 'D');
  N('Zeitung', 'f', 'Zeitungen', 'Zeitungen', 'D'); N('Aufgabe', 'f', 'Aufgaben', 'Aufgaben', 'D');
  N('Rätsel', 'n', 'Rätsel', 'Rätseln', 'D'); N('Turm', 'm', 'Türme', 'Türmen', 'D');
  N('Haus', 'n', 'Häuser', 'Häusern', 'D'); N('Schiff', 'n', 'Schiffe', 'Schiffen', 'D');
  N('Suppe', 'f', 'Suppen', 'Suppen', 'D'); N('Tasche', 'f', 'Taschen', 'Taschen', 'D');
  N('Mütze', 'f', 'Mützen', 'Mützen', 'D'); N('Tür', 'f', 'Türen', 'Türen', 'D');
  N('Fenster', 'n', 'Fenster', 'Fenstern', 'D'); N('Zimmer', 'n', 'Zimmer', 'Zimmern', 'D');
  N('Knochen', 'm', 'Knochen', 'Knochen', 'D'); N('Drachen', 'm', 'Drachen', 'Drachen', 'D');
  N('Stein', 'm', 'Steine', 'Steinen', 'D'); N('Baum', 'm', 'Bäume', 'Bäumen', 'D');
  N('Eis', 'n', '-', '-', 'D'); N('Tee', 'm', '-', '-', 'D'); N('Saft', 'm', '-', '-', 'D');
  N('Milch', 'f', '-', '-', 'D'); N('Wasser', 'n', '-', '-', 'D'); N('Gras', 'n', '-', '-', 'D');
  N('Hütte', 'f', 'Hütten', 'Hütten', 'D'); N('Sandburg', 'f', 'Sandburgen', 'Sandburgen', 'D');
  N('Tisch', 'm', 'Tische', 'Tischen', 'D');
  SD.NOUNS = NOUNS;
  SD.noun = new Map(NOUNS.map((n) => [n.sg, n]));
  /** Nomen ohne Plural stehen nur mit bestimmtem Artikel im Singular („das Wasser“, nie „ein Wasser“) */
  const uncount = (n) => n.pl === null;
  SD.uncount = uncount;

  SD.NAMES = ['Mia', 'Ben', 'Lena', 'Tom', 'Emma', 'Paul', 'Anna', 'Max', 'Lea', 'Finn', 'Nele', 'Jonas', 'Sophie', 'Leon'];
  /** Eigenschaftswörter (regelmäßig, Stamm unverändert): je Klasse die, die zu den Nomen passen */
  SD.ADJ = {
    P: ['nett', 'freundlich', 'lustig', 'klug', 'alt', 'jung', 'klein', 'groß'],
    T: ['klein', 'groß', 'lustig', 'braun', 'schnell', 'frech'],
    D: ['neu', 'alt', 'bunt', 'groß', 'klein', 'schön', 'lecker'],
  };
  /** Eigenschaftswörter nur bei passenden Nomen (Weiße Liste); wer nicht genannt ist, darf jedes Wort der Klasse tragen. Stoffnamen (Wasser, Gras, Milch …)
      tragen nur „lecker“ (siehe ADJ_OK in der Aufgabendatei). */
  SD.ADJ_ONLY = {
    lecker: ['Kuchen', 'Apfel', 'Brot', 'Suppe', 'Eis', 'Tee', 'Saft', 'Milch'],
    jung: ['Lehrer', 'Lehrerin', 'Mann', 'Frau', 'Trainer', 'Bäcker', 'Gärtner', 'Nachbarin', 'Freund', 'Freundin', 'Schüler', 'Schülerin', 'Bruder', 'Schwester', 'Mutter', 'Vater', 'Hund', 'Katze', 'Pferd', 'Hamster', 'Igel', 'Esel', 'Schaf', 'Kuh', 'Maus', 'Frosch', 'Vogel'],
    klein: ['Kind', 'Mädchen', 'Bruder', 'Schwester', 'Freund', 'Freundin', 'Schüler', 'Schülerin', 'Hund', 'Katze', 'Pferd', 'Hamster', 'Igel', 'Esel', 'Schaf', 'Kuh', 'Maus', 'Frosch', 'Vogel', 'Fisch',
      'Ball', 'Buch', 'Brief', 'Bild', 'Kuchen', 'Apfel', 'Brot', 'Geschichte', 'Lied', 'Spiel', 'Geschenk', 'Blume', 'Zeitung', 'Aufgabe', 'Rätsel', 'Turm', 'Haus', 'Schiff', 'Suppe', 'Tasche', 'Mütze', 'Tür', 'Fenster', 'Zimmer', 'Knochen', 'Drachen', 'Stein', 'Baum', 'Hütte', 'Sandburg', 'Küche', 'Tisch'],
    alt: ['Oma', 'Opa', 'Lehrer', 'Lehrerin', 'Mann', 'Frau', 'Onkel', 'Tante', 'Nachbarin', 'Bäcker', 'Gärtner', 'Trainer', 'Hund', 'Pferd', 'Esel', 'Katze', 'Schaf', 'Kuh', 'Hamster',
      'Ball', 'Buch', 'Brief', 'Bild', 'Haus', 'Schiff', 'Lied', 'Spiel', 'Zeitung', 'Rätsel', 'Turm', 'Fenster', 'Zimmer', 'Tür', 'Tasche', 'Mütze', 'Hütte', 'Stein', 'Baum', 'Tisch', 'Drachen', 'Knochen', 'Küche'],
    neu: ['Ball', 'Buch', 'Brief', 'Bild', 'Haus', 'Schiff', 'Lied', 'Spiel', 'Geschenk', 'Zeitung', 'Aufgabe', 'Rätsel', 'Geschichte', 'Turm', 'Fenster', 'Zimmer', 'Tür', 'Tasche', 'Mütze', 'Hütte', 'Tisch', 'Drachen', 'Küche', 'Blume'],
    groß: ['Lehrer', 'Lehrerin', 'Mutter', 'Vater', 'Oma', 'Opa', 'Bruder', 'Schwester', 'Freund', 'Freundin', 'Mann', 'Frau', 'Schüler', 'Schülerin', 'Bäcker', 'Gärtner', 'Onkel', 'Tante', 'Trainer', 'Nachbarin', 'Kind', 'Mädchen',
      'Hund', 'Katze', 'Vogel', 'Pferd', 'Kuh', 'Fisch', 'Maus', 'Igel', 'Esel', 'Schaf', 'Frosch', 'Hamster',
      'Ball', 'Buch', 'Brief', 'Bild', 'Kuchen', 'Apfel', 'Brot', 'Geschichte', 'Lied', 'Spiel', 'Geschenk', 'Blume', 'Zeitung', 'Aufgabe', 'Rätsel', 'Turm', 'Haus', 'Schiff', 'Suppe', 'Tasche', 'Mütze', 'Tür', 'Fenster', 'Zimmer', 'Knochen', 'Drachen', 'Stein', 'Baum', 'Hütte', 'Sandburg', 'Küche', 'Tisch'],
    schnell: ['Hund', 'Katze', 'Pferd', 'Vogel', 'Maus', 'Fisch', 'Frosch', 'Hamster'],
    braun: ['Hund', 'Katze', 'Pferd', 'Kuh', 'Esel', 'Igel', 'Maus', 'Hamster'],
    frech: ['Hund', 'Katze', 'Maus', 'Vogel', 'Frosch', 'Hamster', 'Esel'],
  };
  SD.ADJ_NOT = { bunt: ['Brot', 'Kuchen', 'Suppe', 'Tee', 'Saft', 'Milch', 'Wasser', 'Gras', 'Knochen', 'Eis', 'Apfel', 'Stein', 'Küche', 'Tisch', 'Zimmer', 'Fenster', 'Tür'] };

  /* Artikel (Nominativ, Akkusativ, Dativ je Geschlecht; Mehrzahl) */
  SD.DET = {
    def: { m: ['der', 'den', 'dem'], f: ['die', 'die', 'der'], n: ['das', 'das', 'dem'], pl: ['die', 'die', 'den'] },
    indef: { m: ['ein', 'einen', 'einem'], f: ['eine', 'eine', 'einer'], n: ['ein', 'ein', 'einem'] },
    mein: { m: ['mein', 'meinen', 'meinem'], f: ['meine', 'meine', 'meiner'], n: ['mein', 'mein', 'meinem'], pl: ['meine', 'meine', 'meinen'] },
    dein: { m: ['dein', 'deinen', 'deinem'], f: ['deine', 'deine', 'deiner'], n: ['dein', 'dein', 'deinem'], pl: ['deine', 'deine', 'deinen'] },
  };
  /** Endung des Adjektivs: nach „der/die/das“ (schwach) und nach „ein/mein/dein“ (gemischt); Fälle 0 Nominativ, 1 Akkusativ, 2 Dativ */
  SD.ADJEND = {
    def: { m: ['e', 'en', 'en'], f: ['e', 'e', 'en'], n: ['e', 'e', 'en'], pl: ['en', 'en', 'en'] },
    mixed: { m: ['er', 'en', 'en'], f: ['e', 'e', 'en'], n: ['es', 'es', 'en'], pl: ['en', 'en', 'en'] },
  };
  SD.CASES = ['Nominativ', 'Akkusativ', 'Dativ'];

  /* Fürwörter: Subjekt mit Person (1–6) / Objekt nur eindeutige Formen */
  SD.PRON_S = [['ich', 1], ['du', 2], ['er', 3], ['sie', 3], ['wir', 4], ['ihr', 5], ['sie', 6]];
  SD.PRON_A = ['mich', 'dich', 'ihn'];
  SD.PRON_D = ['mir', 'dir', 'ihm'];

  /* ---------------- Verben ---------------- */
  /** Modalverben (Präsens, Person 1–6) – mit einer Grundform bilden sie die zweiteilige Satzklammer („Mia kann malen“) */
  SD.MODAL = {
    können: ['kann', 'kannst', 'kann', 'können', 'könnt', 'können'],
    wollen: ['will', 'willst', 'will', 'wollen', 'wollt', 'wollen'],
    müssen: ['muss', 'musst', 'muss', 'müssen', 'müsst', 'müssen'],
    dürfen: ['darf', 'darfst', 'darf', 'dürfen', 'dürft', 'dürfen'],
    sollen: ['soll', 'sollst', 'soll', 'sollen', 'sollt', 'sollen'],
  };
  /** Verben, die in der Zeitreise-Tabelle fehlen (nur dritte Person; Person 1, 2, 4, 5 = null): [Grundform, er, sie (Mehrzahl), Partizip II, Hilfsverb] */
  SD.EXTRA = {
    danken: { inf: 'danken', pr: [null, null, 'dankt', null, null, 'danken'], pii: 'gedankt', aux: 'h' },
    gehören: { inf: 'gehören', pr: [null, null, 'gehört', null, null, 'gehören'], pii: 'gehört', aux: 'h' },
    gefallen: { inf: 'gefallen', pr: [null, null, 'gefällt', null, null, 'gefallen'], pii: 'gefallen', aux: 'h' },
    reichen: { inf: 'reichen', pr: [null, null, 'reicht', null, null, 'reichen'], pii: 'gereicht', aux: 'h' },
    winken: { inf: 'winken', pr: [null, null, 'winkt', null, null, 'winken'], pii: 'gewinkt', aux: 'h' },
  };
  /** Du-Befehl (Aufforderung) je Verb; mit Satzklammer: Vorsilbe steht am Ende */
  SD.IMP = {
    holen: 'hol', malen: 'mal', zeichnen: 'zeichne', bauen: 'bau', lesen: 'lies', schreiben: 'schreib', essen: 'iss', trinken: 'trink', kochen: 'koch',
    kaufen: 'kauf', suchen: 'such', finden: 'finde', sehen: 'sieh', hören: 'hör', tragen: 'trag', werfen: 'wirf', fangen: 'fang', nehmen: 'nimm',
    rufen: 'ruf', fragen: 'frag', geben: 'gib', zeigen: 'zeig', schenken: 'schenk', bringen: 'bring', schicken: 'schick', helfen: 'hilf',
    antworten: 'antworte', spielen: 'spiel', füttern: 'füttere', öffnen: 'öffne', putzen: 'putz', singen: 'sing', rechnen: 'rechne',
    aufräumen: 'räum', anrufen: 'ruf', abholen: 'hol', mitbringen: 'bring', aufmachen: 'mach', zumachen: 'mach', aufschreiben: 'schreib',
    wegwerfen: 'wirf', anziehen: 'zieh', zuhören: 'hör', vorlesen: 'lies', mitspielen: 'spiel', basteln: 'bastle', leihen: 'leih', einkaufen: 'kauf',
  };

  /* ---------------- Orts- und Zeitangaben ---------------- */
  /** [Text, Gruppen]: G draußen, H Haus, B Schlafen/Wohnen, K Küche, S Schule, W Wasser, L Stadt, T Tiere/Stall. Gruppen steuern, welche Ortsangabe zu welchem Satz passt. */
  SD.ORT = [
    ['im Garten', 'G'], ['im Park', 'G'], ['im Wald', 'G'], ['auf der Wiese', 'G T'], ['auf dem Hof', 'G T'], ['am See', 'G W'], ['auf dem Spielplatz', 'G'],
    ['draußen', 'G'], ['hier', 'G H S Y'], ['dort', 'G H S Y'], ['zu Hause', 'H B K'], ['in der Küche', 'H K'], ['im Wohnzimmer', 'H B'], ['im Zimmer', 'H B'],
    ['drinnen', 'H'], ['im Bad', 'X'], ['in der Schule', 'S'], ['im Klassenzimmer', 'S'], ['auf dem Schulhof', 'S'], ['in der Bücherei', 'U'],
    ['in der Turnhalle', 'Y'], ['im Schwimmbad', 'X'], ['am Strand', 'W'], ['in der Stadt', 'L'], ['im Dorf', 'L'], ['im Stall', 'T'],
  ];
  /** [Text, Zeitformen]: p Gegenwart, f Perfekt, u Zukunft (werden). Nie „gestern“ in der Gegenwart, nie „morgen“ im Perfekt. */
  const TAGE = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'];
  SD.ZEIT = [
    ['heute', 'pfu'], ['jetzt', 'p'], ['gestern', 'f'], ['vorhin', 'f'], ['morgen', 'u'],
    ['am Abend', 'pfu'], ['am Morgen', 'pfu'], ['am Nachmittag', 'pfu'], ['nach der Schule', 'pfu'], ['in der Pause', 'pfu'], ['am Wochenende', 'pfu'],
    ['in den Ferien', 'pfu'], ['im Sommer', 'pfu'], ['im Winter', 'pfu'], ['um acht Uhr', 'pfu'], ['heute Morgen', 'f'], ['heute Abend', 'pu'],
    ['vor dem Essen', 'pfu'], ['nach dem Frühstück', 'pfu'],
  ].concat(TAGE.map((t) => ['am ' + t, 'pfu']));

  /* ---------------- Satzrahmen ----------------
     s: Klassen des Subjekts (P Person, T Tier, D Ding) oder bestimmte Nomen (Großbuchstabe + Rest), a/d: Nomen für Akkusativ-/Dativobjekt,
     o: Gruppen der Ortsangabe (leer = keine), z: Zeitangabe möglich, mod: Modalverb möglich (Standard ja), perf: Perfekt möglich (Standard ja),
     fut: Zukunft möglich (Standard ja). Objekte: a = Wen oder was?, d = Wem?. */
  const P_DAT = 'Lehrer Lehrerin Mutter Vater Oma Opa Bruder Schwester Freund Freundin Kind Mädchen Nachbarin Onkel Tante';
  const FR = [];
  const F = (inf, s, a, d, o, extra) => FR.push(Object.assign({ inf, s: s.split(' '), a: a ? a.split(' ') : [], d: d ? d.split(' ') : [], o: o ? o.split(' ') : [], z: true }, extra || {}));
  /* ohne Objekt */
  F('spielen', 'P T', '', '', 'G H S Y');
  F('lachen', 'P', '', '', 'G H S');
  F('schlafen', 'P T', '', '', 'B T');
  F('arbeiten', 'P', '', '', 'G H S U');
  F('baden', 'P', '', '', 'W X');
  F('tanzen', 'P', '', '', 'H S G Y');
  F('singen', 'P T', '', '', 'G H S');
  F('turnen', 'P', '', '', 'Y');
  F('bellen', 'Hund', '', '', 'G H');
  F('lächeln', 'P', '', '', 'G H S');
  F('wachsen', 'Blume Baum', '', '', 'G', { mod: false });
  F('mitspielen', 'P', '', '', 'G S Y');
  F('aufwachen', 'P', '', '', 'B');
  F('einschlafen', 'P T', '', '', 'B');
  F('aufstehen', 'P', '', '', '');
  F('fernsehen', 'P', '', '', 'B');
  /* Akkusativobjekt */
  F('malen', 'P', 'Bild Blume Haus Baum Schiff', '', 'H S G');
  F('zeichnen', 'P', 'Haus Blume Baum Hund Katze Bild', '', 'H S G');
  F('bauen', 'P', 'Turm Haus Schiff Hütte Sandburg', '', 'G');
  F('basteln', 'P', 'Drachen Schiff Geschenk', '', 'H S');
  F('lesen', 'P', 'Buch Zeitung Brief Geschichte Rätsel', '', 'H S G U');
  F('schreiben', 'P', 'Brief Geschichte Aufgabe', '', 'H S U');
  F('essen', 'P', 'Apfel Kuchen Brot Eis Suppe', '', 'H G S');
  F('fressen', 'Hund', 'Knochen Fisch Brot', '', 'G H');
  F('fressen', 'Pferd Esel Kuh Schaf', 'Gras Apfel', '', 'G T');
  F('trinken', 'P', 'Milch Wasser Saft Tee', '', 'H G S');
  F('kochen', 'P', 'Suppe Tee', '', 'K');
  F('kaufen', 'P', 'Brot Kuchen Apfel Buch Eis Mütze Tasche', '', 'L');
  F('holen', 'P', 'Ball Buch Brot Tasche Mütze Zeitung', '', 'H G');
  F('suchen', 'P', 'Ball Tasche Mütze Buch Katze Hund Geschenk', '', 'H G S U');
  F('finden', 'P', 'Ball Geschenk Mütze Buch Tasche Stein', '', 'H G S U');
  F('sehen', 'P', 'Hund Katze Vogel Pferd Schiff Turm Haus Baum Mann Frau Kind', '', 'G');
  F('hören', 'P', 'Lied Vogel Hund', '', 'H G');
  F('tragen', 'P', 'Tasche Buch Kuchen Mütze', '', 'G H S');
  F('werfen', 'P', 'Ball Stein', '', 'G');
  F('fangen', 'P', 'Ball Fisch', '', 'G W');
  F('schneiden', 'P', 'Brot Kuchen Apfel', '', 'K');
  F('nehmen', 'P', 'Ball Buch Apfel Tasche Mütze', '', 'H G S');
  F('rufen', 'P', 'Hund Katze Kind Freund Freundin Lehrer Lehrerin Schwester Bruder Mutter Vater Oma Opa', '', 'G H');
  F('fragen', 'P', 'Lehrer Lehrerin Mutter Vater Freund Freundin Oma Opa', '', 'S H');
  F('besuchen', 'P', 'Oma Opa Freundin Freund Onkel Tante', '', '');
  F('füttern', 'P', 'Hund Katze Pferd Vogel Kuh Schaf Esel Hamster', '', 'G T');
  F('öffnen', 'P', 'Tür Fenster Brief Geschenk', '', 'H');
  F('putzen', 'P', 'Fenster Tisch Tür', '', 'H');
  F('singen', 'P', 'Lied', '', 'S H G');
  F('spielen', 'P', 'Spiel', '', 'H G');
  F('rechnen', 'P', 'Aufgabe', '', 'S H');
  F('vergessen', 'P', 'Buch Tasche Mütze Aufgabe', '', 'S H U');
  F('bekommen', 'P', 'Geschenk Brief Buch Zeitung', '', 'H');
  F('aufräumen', 'P', 'Tisch Tasche', '', 'H');
  F('anrufen', 'P', 'Oma Opa Freund Freundin Onkel Tante Mutter Vater Lehrerin', '', '');
  F('abholen', 'P', 'Kind Bruder Schwester Freund Freundin Oma Opa', '', '');
  F('mitbringen', 'P', 'Kuchen Buch Brot Ball Geschenk Apfel', '', '');
  F('anziehen', 'P', 'Mütze', '', 'H');
  F('aufmachen', 'P', 'Tür Fenster', '', 'H S');
  F('zumachen', 'P', 'Tür Fenster', '', 'H S');
  F('aufschreiben', 'P', 'Aufgabe Geschichte', '', 'S H');
  F('wegwerfen', 'P', 'Zeitung Brief Apfel', '', 'H');
  F('einkaufen', 'P', 'Brot Kuchen Apfel', '', 'L');
  /* Dativobjekt */
  F('helfen', 'P', '', P_DAT, 'G H S');
  F('antworten', 'P', '', 'Lehrer Lehrerin Mutter Vater Freund Freundin', 'S H');
  F('zuhören', 'P', '', 'Lehrer Lehrerin Oma Opa Mutter Vater Freund Freundin', 'S H');
  F('danken', 'P', '', 'Lehrer Lehrerin Mutter Vater Oma Opa Freund Freundin', '', { mod: false });
  F('gehören', 'Ball Buch Mütze Tasche Drachen Geschenk', '', 'Lehrer Lehrerin Mutter Vater Oma Opa Bruder Schwester Freund Freundin Mädchen Kind', '', { z: false, mod: false, perf: false, fut: false });
  F('gefallen', 'Bild Geschenk Lied Haus Spiel Geschichte Blume', '', 'Lehrer Lehrerin Mutter Vater Oma Opa Bruder Schwester Freund Freundin Mädchen Kind', '', { z: false, mod: false });
  F('winken', 'P', '', 'Oma Opa Freund Freundin Lehrerin Lehrer Nachbarin Bruder Schwester Kind', 'G');
  /* Dativ- und Akkusativobjekt */
  F('geben', 'P', 'Knochen Brot Fisch', 'Hund', 'G H');
  F('geben', 'P', 'Apfel Gras', 'Pferd Esel Kuh Schaf', 'G T');
  F('geben', 'P', 'Fisch Milch', 'Katze', 'H');
  F('geben', 'P', 'Buch Ball Apfel Brot Kuchen Geschenk Brief Bild', P_DAT, 'H G');
  F('zeigen', 'P', 'Bild Buch Haus Schiff Geschenk Turm Zimmer', P_DAT, 'H S');
  F('schenken', 'P', 'Buch Blume Ball Mütze Bild Drachen Spiel', P_DAT, 'H');
  F('bringen', 'P', 'Zeitung Kuchen Brot Brief Tasche Buch Tee', P_DAT, 'H');
  F('schicken', 'P', 'Brief Geschenk Bild Zeitung', P_DAT, 'H');
  F('erzählen', 'P', 'Geschichte', P_DAT, 'H S');
  F('leihen', 'P', 'Buch Ball Spiel Mütze Drachen', P_DAT, 'H S');
  F('reichen', 'P', 'Brot Apfel Buch Tasche Kuchen', P_DAT, 'H', { mod: true });
  F('erklären', 'P', 'Aufgabe Spiel Rätsel', 'Kind Schüler Schülerin Freund Freundin Bruder Schwester Mädchen', 'S H');
  F('vorlesen', 'P', 'Geschichte Buch Zeitung', 'Kind Bruder Schwester Oma Opa Mädchen', 'H S');
  F('mitbringen', 'P', 'Kuchen Blume Buch Geschenk Apfel Brot', 'Oma Opa Mutter Vater Freund Freundin Lehrerin Bruder Schwester', '');
  F('schreiben', 'P', 'Brief', P_DAT, 'H');
  SD.FRAMES = FR;

  /** Sinn bei Tieren: Welches Tier macht was, und wo? (nur für Rahmen, in denen die Klasse T das Subjekt liefert; sonst gilt die Rahmenliste) */
  const TIER_ALLE = 'Hund Katze Pferd Kuh Fisch Maus Igel Esel Schaf Frosch Hamster Vogel';
  SD.TIER_VERB = {
    spielen: 'Hund Katze Maus Hamster', schlafen: 'Hund Katze Pferd Kuh Schaf Esel Igel Maus Hamster Vogel',
    einschlafen: 'Hund Katze Pferd Kuh Schaf Esel Igel Maus Hamster Vogel', singen: 'Vogel',
  };
  /** Orte, an denen man das Tier in einem Satz erwartet (Fisch nur am See, Weidetiere nicht im Park) */
  SD.TIER_ORT = {
    Hund: ['im Garten', 'im Park', 'im Wald', 'auf der Wiese', 'auf dem Hof', 'draußen', 'hier', 'dort'],
    Katze: ['im Garten', 'auf der Wiese', 'auf dem Hof', 'draußen', 'hier', 'dort'],
    Hamster: ['im Garten', 'draußen', 'hier', 'dort'],
    Maus: ['im Garten', 'auf der Wiese', 'auf dem Hof', 'im Stall', 'draußen', 'hier', 'dort'],
    Igel: ['im Garten', 'im Wald', 'auf der Wiese', 'draußen', 'hier', 'dort'],
    Vogel: ['im Garten', 'im Park', 'im Wald', 'auf der Wiese', 'auf dem Hof', 'draußen', 'hier', 'dort'],
    Frosch: ['am See', 'im Garten', 'auf der Wiese', 'draußen', 'hier', 'dort'],
    Fisch: ['am See', 'hier', 'dort'],
    Pferd: ['auf der Wiese', 'auf dem Hof', 'im Stall', 'draußen', 'hier', 'dort'],
    Kuh: ['auf der Wiese', 'auf dem Hof', 'im Stall', 'draußen', 'hier', 'dort'],
    Schaf: ['auf der Wiese', 'auf dem Hof', 'im Stall', 'draußen', 'hier', 'dort'],
    Esel: ['auf der Wiese', 'auf dem Hof', 'im Stall', 'draußen', 'hier', 'dort'],
  };
  void TIER_ALLE;

  /** Farben der Satzglieder (Bausteine): Rolle → [Name, Frage, Farbe-Klasse] */
  SD.ROLE = {
    S: { id: 'S', name: 'Subjekt', alt: 'Satzgegenstand', frage: 'Wer oder was?' },
    P: { id: 'P', name: 'Prädikat', alt: 'Satzaussage', frage: 'Was tut …? Was geschieht?' },
    D: { id: 'D', name: 'Dativobjekt', alt: '3. Fall', frage: 'Wem?' },
    A: { id: 'A', name: 'Akkusativobjekt', alt: '4. Fall', frage: 'Wen oder was?' },
    O: { id: 'O', name: 'Ortsangabe', alt: 'adverbiale Bestimmung des Ortes', frage: 'Wo?' },
    Z: { id: 'Z', name: 'Zeitangabe', alt: 'adverbiale Bestimmung der Zeit', frage: 'Wann?' },
  };
})();
