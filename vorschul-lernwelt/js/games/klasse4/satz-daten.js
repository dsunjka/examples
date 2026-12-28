/* ==========================================================================
   Satz-Daten für die „Satz-Werkstatt“ (Deutsch Klasse 4, LehrplanPLUS Bayern Jahrgangsstufe 3/4: Sprache und Sprachgebrauch untersuchen –
   Satzarten, Satzglieder, Umstellprobe, Subjekt, Prädikat, Objekte, Orts- und Zeitangaben).
   Alles von Hand geschrieben und prüfbar: LT.k4.sgd = { NOUNS, NAMES, ADJ, DET, FRAMES, ORT, ZEIT, MODAL, IMP, … }.

   Grundsatz: Es gibt KEINE freie Satzerzeugung. Jeder Satz entsteht aus Satzgliedern (Subjekt, Prädikat, Dativobjekt, Akkusativobjekt, Ortsangabe,
   Zeitangabe), die aus Bausteinlisten mit Rollenetikett zusammengesetzt werden; damit steht die Rolle jedes Wortes durch den Bau fest.
   Die Bausteine kommen aus „Satzrahmen“ (FRAMES): ein Verb, wer es tun kann (Subjekt-Klasse) und welche Objekte dazu passen
   (z. B. malen: Person – Bild, Blume, Haus …), damit jeder Satz auch sinnvoll ist. Die Verbformen kommen aus der geprüften Verbtabelle der
   Zeitreise (verben-daten.js); Modalverben und Verben, die dort fehlen, stehen unten.
   Personen, Dinge und Themen passen zu Zehnjährigen (Training, Referat, Museum, Zelten, Forschung). Jeder Rahmen nennt seine Orts- und Zeitangaben
   selbst, damit Verb, Ort und Zeit immer zusammenpassen (kein „rechnet im Sommer“). Frühere Rahmen und Nomen (Kuh, Sandburg …) werden nicht mehr
   gezogen, bleiben aber stehen: Gespeicherte Wiederholungsaufgaben verweisen über Nummer und Nomen darauf (neue Rahmen nur hinten anfügen).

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

  /* ---------------- Nomen: Singular, Geschlecht, Plural, Dativ Plural, Klasse ----------------
     Klasse: P Person, T Tier, D Ding. Geschlecht m/f/n. „-“ = kein Plural (nur bestimmter Artikel im Singular). */
  const NOUNS = [];
  const N = (sg, gen, pl, dpl, cls) => NOUNS.push({ sg, gen, pl: pl === '-' ? null : pl, dpl: dpl === '-' ? null : dpl, cls });
  /* Nur noch für gespeicherte Aufgaben (und einzelne neue Rahmen) */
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
  N('Hund', 'm', 'Hunde', 'Hunden', 'T'); N('Katze', 'f', 'Katzen', 'Katzen', 'T');
  N('Vogel', 'm', 'Vögel', 'Vögeln', 'T'); N('Pferd', 'n', 'Pferde', 'Pferden', 'T');
  N('Kuh', 'f', 'Kühe', 'Kühen', 'T'); N('Fisch', 'm', 'Fische', 'Fischen', 'T');
  N('Maus', 'f', 'Mäuse', 'Mäusen', 'T'); N('Igel', 'm', 'Igel', 'Igeln', 'T');
  N('Esel', 'm', 'Esel', 'Eseln', 'T'); N('Schaf', 'n', 'Schafe', 'Schafen', 'T');
  N('Frosch', 'm', 'Frösche', 'Fröschen', 'T'); N('Hamster', 'm', 'Hamster', 'Hamstern', 'T');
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
  /* Neue Personen, Tiere und Dinge */
  N('Trainerin', 'f', 'Trainerinnen', 'Trainerinnen', 'P'); N('Torwart', 'm', 'Torwarte', 'Torwarten', 'P');
  N('Spieler', 'm', 'Spieler', 'Spielern', 'P'); N('Spielerin', 'f', 'Spielerinnen', 'Spielerinnen', 'P');
  N('Schiedsrichter', 'm', 'Schiedsrichter', 'Schiedsrichtern', 'P'); N('Schiedsrichterin', 'f', 'Schiedsrichterinnen', 'Schiedsrichterinnen', 'P');
  N('Forscher', 'm', 'Forscher', 'Forschern', 'P'); N('Forscherin', 'f', 'Forscherinnen', 'Forscherinnen', 'P');
  N('Reporter', 'm', 'Reporter', 'Reportern', 'P'); N('Reporterin', 'f', 'Reporterinnen', 'Reporterinnen', 'P');
  N('Sänger', 'm', 'Sänger', 'Sängern', 'P'); N('Sängerin', 'f', 'Sängerinnen', 'Sängerinnen', 'P');
  N('Zauberer', 'm', 'Zauberer', 'Zauberern', 'P'); N('Kellner', 'm', 'Kellner', 'Kellnern', 'P');
  N('Verkäuferin', 'f', 'Verkäuferinnen', 'Verkäuferinnen', 'P'); N('Gast', 'm', 'Gäste', 'Gästen', 'P');
  N('Cousine', 'f', 'Cousinen', 'Cousinen', 'P'); N('Klassensprecherin', 'f', 'Klassensprecherinnen', 'Klassensprecherinnen', 'P');
  N('Ärztin', 'f', 'Ärztinnen', 'Ärztinnen', 'P');
  N('Fuchs', 'm', 'Füchse', 'Füchsen', 'T'); N('Adler', 'm', 'Adler', 'Adlern', 'T');
  N('Biber', 'm', 'Biber', 'Bibern', 'T'); N('Eidechse', 'f', 'Eidechsen', 'Eidechsen', 'T'); N('Käfer', 'm', 'Käfer', 'Käfern', 'T');
  N('Pokal', 'm', 'Pokale', 'Pokalen', 'D'); N('Medaille', 'f', 'Medaillen', 'Medaillen', 'D');
  N('Trikot', 'n', 'Trikots', 'Trikots', 'D'); N('Helm', 'm', 'Helme', 'Helmen', 'D');
  N('Kamera', 'f', 'Kameras', 'Kameras', 'D'); N('Rucksack', 'm', 'Rucksäcke', 'Rucksäcken', 'D');
  N('Fahrkarte', 'f', 'Fahrkarten', 'Fahrkarten', 'D'); N('Eintrittskarte', 'f', 'Eintrittskarten', 'Eintrittskarten', 'D');
  N('Gitarre', 'f', 'Gitarren', 'Gitarren', 'D'); N('Schlüssel', 'm', 'Schlüssel', 'Schlüsseln', 'D');
  N('Taschenlampe', 'f', 'Taschenlampen', 'Taschenlampen', 'D'); N('Kompass', 'm', 'Kompasse', 'Kompassen', 'D');
  N('Landkarte', 'f', 'Landkarten', 'Landkarten', 'D'); N('Truhe', 'f', 'Truhen', 'Truhen', 'D');
  N('Münze', 'f', 'Münzen', 'Münzen', 'D'); N('Zelt', 'n', 'Zelte', 'Zelten', 'D');
  N('Fahrrad', 'n', 'Fahrräder', 'Fahrrädern', 'D'); N('Floß', 'n', 'Flöße', 'Flößen', 'D');
  N('Baumhaus', 'n', 'Baumhäuser', 'Baumhäusern', 'D'); N('Modell', 'n', 'Modelle', 'Modellen', 'D');
  N('Roboter', 'm', 'Roboter', 'Robotern', 'D'); N('Muschel', 'f', 'Muscheln', 'Muscheln', 'D');
  N('Pflanze', 'f', 'Pflanzen', 'Pflanzen', 'D'); N('Brücke', 'f', 'Brücken', 'Brücken', 'D');
  N('Burg', 'f', 'Burgen', 'Burgen', 'D'); N('Krimi', 'm', 'Krimis', 'Krimis', 'D');
  N('Bericht', 'm', 'Berichte', 'Berichten', 'D'); N('Nachricht', 'f', 'Nachrichten', 'Nachrichten', 'D');
  N('Referat', 'n', 'Referate', 'Referaten', 'D'); N('Versuch', 'm', 'Versuche', 'Versuchen', 'D');
  N('Vortrag', 'm', 'Vorträge', 'Vorträgen', 'D'); N('Ausflug', 'm', 'Ausflüge', 'Ausflügen', 'D');
  N('Reise', 'f', 'Reisen', 'Reisen', 'D'); N('Trick', 'm', 'Tricks', 'Tricks', 'D');
  N('Skizze', 'f', 'Skizzen', 'Skizzen', 'D'); N('Comic', 'm', 'Comics', 'Comics', 'D');
  N('Film', 'm', 'Filme', 'Filmen', 'D'); N('Hörspiel', 'n', 'Hörspiele', 'Hörspielen', 'D');
  N('Regel', 'f', 'Regeln', 'Regeln', 'D'); N('Plan', 'm', 'Pläne', 'Plänen', 'D');
  N('Foto', 'n', 'Fotos', 'Fotos', 'D'); N('Plakat', 'n', 'Plakate', 'Plakaten', 'D');
  N('Paket', 'n', 'Pakete', 'Paketen', 'D'); N('Rezept', 'n', 'Rezepte', 'Rezepten', 'D');
  N('Pizza', 'f', 'Pizzen', 'Pizzen', 'D'); N('Höhle', 'f', 'Höhlen', 'Höhlen', 'D');
  N('Spur', 'f', 'Spuren', 'Spuren', 'D'); N('Witz', 'm', 'Witze', 'Witzen', 'D');
  N('Heft', 'n', 'Hefte', 'Heften', 'D'); N('Regenjacke', 'f', 'Regenjacken', 'Regenjacken', 'D');
  N('Schrank', 'm', 'Schränke', 'Schränken', 'D'); N('Schreibtisch', 'm', 'Schreibtische', 'Schreibtischen', 'D');
  SD.NOUNS = NOUNS;
  SD.noun = new Map(NOUNS.map((n) => [n.sg, n]));
  /** Nomen ohne Plural stehen nur mit bestimmtem Artikel im Singular („das Wasser“, nie „ein Wasser“) */
  const uncount = (n) => n.pl === null;
  SD.uncount = uncount;

  SD.NAMES = ['Mia', 'Ben', 'Lena', 'Tom', 'Emma', 'Paul', 'Anna', 'Max', 'Lea', 'Finn', 'Nele', 'Jonas', 'Sophie', 'Leon'];
  /** Adjektive (regelmäßig, Stamm unverändert) nur bei Nomen, zu denen sie passen; Nomen ohne Eintrag stehen ohne Adjektiv. */
  SD.ADJ = {
    Trainer: 'erfahren streng geduldig neu', Trainerin: 'erfahren streng geduldig neu', Torwart: 'erfahren jung mutig neu',
    Spieler: 'ehrgeizig jung schnell neu', Spielerin: 'ehrgeizig jung schnell neu', Schiedsrichter: 'erfahren streng aufmerksam', Schiedsrichterin: 'erfahren streng aufmerksam',
    Forscher: 'neugierig berühmt erfahren', Forscherin: 'neugierig berühmt erfahren', Reporter: 'neugierig ungeduldig jung', Reporterin: 'neugierig ungeduldig jung',
    Sänger: 'berühmt nervös jung', Sängerin: 'berühmt nervös jung', Zauberer: 'berühmt geheimnisvoll', Kellner: 'freundlich aufmerksam', Verkäuferin: 'freundlich geduldig',
    Gast: 'berühmt ungeduldig', Cousine: 'älter jünger neugierig', Klassensprecherin: 'neu hilfsbereit', Ärztin: 'erfahren freundlich',
    Lehrer: 'neu geduldig streng', Lehrerin: 'neu geduldig streng', Schüler: 'neugierig aufmerksam neu', Schülerin: 'neugierig aufmerksam neu',
    Freund: 'neu hilfsbereit', Freundin: 'neu hilfsbereit', Bruder: 'älter jünger ungeduldig', Schwester: 'älter jünger ungeduldig',
    Onkel: 'hilfsbereit ungeduldig', Tante: 'hilfsbereit ungeduldig', Nachbarin: 'hilfsbereit neugierig freundlich',
    Vogel: 'selten klein', Fuchs: 'scheu jung', Adler: 'selten groß', Biber: 'scheu fleißig', Eidechse: 'flink klein', Käfer: 'selten klein',
    Ball: 'neu', Pokal: 'wertvoll groß', Medaille: 'wertvoll klein', Trikot: 'neu', Helm: 'neu stabil', Kamera: 'neu alt wasserdicht', Rucksack: 'neu schwer', Fahrkarte: 'gültig',
    Gitarre: 'neu alt', Schlüssel: 'klein alt', Taschenlampe: 'hell klein', Kompass: 'alt zuverlässig', Landkarte: 'alt genau', Truhe: 'alt schwer geheimnisvoll',
    Münze: 'alt selten wertvoll', Zelt: 'neu wasserdicht', Fahrrad: 'neu alt', Floß: 'stabil klein', Baumhaus: 'gemütlich klein', Hütte: 'gemütlich klein', Modell: 'genau klein',
    Roboter: 'klein schnell', Muschel: 'selten groß', Pflanze: 'selten giftig', Stein: 'schwer seltsam', Knochen: 'alt riesig', Brücke: 'alt lang', Turm: 'alt schief', Burg: 'alt geheimnisvoll',
    Krimi: 'spannend neu', Buch: 'spannend neu dick', Bericht: 'kurz spannend ausführlich', Geschichte: 'spannend gruselig lang', Brief: 'lang wichtig geheim', Nachricht: 'kurz wichtig geheim',
    Referat: 'lang schwierig wichtig', Versuch: 'schwierig spannend', Vortrag: 'lang spannend', Ausflug: 'spannend lang', Reise: 'spannend lang', Lied: 'neu schwierig', Trick: 'schwierig neu verblüffend',
    Skizze: 'genau klein', Comic: 'neu spannend', Film: 'spannend gruselig neu', Hörspiel: 'spannend neu', Aufgabe: 'schwierig knifflig', Rätsel: 'schwierig knifflig', Regel: 'wichtig neu',
    Plan: 'genau geheim', Foto: 'neu alt', Plakat: 'groß bunt', Paket: 'schwer groß', Rezept: 'neu einfach', Pizza: 'groß scharf', Suppe: 'heiß scharf', Höhle: 'geheimnisvoll riesig',
    Spur: 'seltsam frisch', Witz: 'neu kurz', Heft: 'neu', Regenjacke: 'neu', Schrank: 'alt groß', Schreibtisch: 'alt groß', Spiel: 'spannend schwierig', Zeitung: 'alt neu', Tür: 'alt schwer',
  };
  Object.keys(SD.ADJ).forEach((k) => { SD.ADJ[k] = SD.ADJ[k].split(' '); });
  /** Diese Menschen gehören zu jemandem: „mein Bruder“, nicht „der Bruder“ oder „ein Bruder“; die Klassensprecherin gibt es nur einmal (nur „die“) */
  SD.FAMILIE = 'Mutter Vater Bruder Schwester Onkel Tante Cousine Opa Freund Freundin Nachbarin'.split(' ');
  SD.NUR_DEF = ['Klassensprecherin'];
  /** Hier passt neben „der/die“ auch „mein/dein“ */
  SD.EIGEN = 'Lehrer Lehrerin Trainer Trainerin Kamera Rucksack Fahrkarte Gitarre Schlüssel Taschenlampe Fahrrad Helm Trikot Zelt Heft Regenjacke Schreibtisch'.split(' ');
  /** Diese Nomen stehen nur in der Einzahl (die Mehrzahl gibt es, sie klingt in den Rahmen aber unnatürlich) */
  SD.NUR_SG = 'Mutter Vater Opa Torwart Klassensprecherin Pokal Medaille Trikot Helm Ball Suppe Reise Ausflug Versuch Vortrag Referat Schreibtisch Heft Regenjacke Zelt Rucksack Kamera Gitarre Fahrrad Taschenlampe Kompass Floß Baumhaus Hütte Modell Burg Truhe'.split(' ');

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

  /* Pronomen: Subjekt mit Person (1–6) / Objekt nur eindeutige Formen */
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
  /** Verben, die in der Zeitreise-Tabelle fehlen: Präsens (Person 1–6, null = kommt nicht vor), Partizip II, Hilfsverb, trennbare Vorsilbe */
  const E = (inf, pr, pii, pre) => { SD.EXTRA[inf] = Object.assign({ inf, pr: pr.split(' ').map((x) => (x === '–' ? null : x)), pii, aux: 'h' }, pre ? { pre } : {}); };
  SD.EXTRA = {};
  E('danken', '– – dankt – – danken', 'gedankt');
  E('gehören', '– – gehört – – gehören', 'gehört');
  E('gefallen', '– – gefällt – – gefallen', 'gefallen');
  E('reichen', '– – reicht – – reichen', 'gereicht');
  E('winken', '– – winkt – – winken', 'gewinkt');
  E('trainieren', 'trainiere trainierst trainiert trainieren trainiert trainieren', 'trainiert');
  E('zelten', 'zelte zeltest zeltet zelten zeltet zelten', 'gezeltet');
  E('jubeln', '– jubelst jubelt jubeln jubelt jubeln', 'gejubelt');
  E('pfeifen', 'pfeife pfeifst pfeift pfeifen pfeift pfeifen', 'gepfiffen');
  E('üben', 'übe übst übt üben übt üben', 'geübt');
  E('reparieren', 'repariere reparierst repariert reparieren repariert reparieren', 'repariert');
  E('untersuchen', 'untersuche untersuchst untersucht untersuchen untersucht untersuchen', 'untersucht');
  E('beobachten', 'beobachte beobachtest beobachtet beobachten beobachtet beobachten', 'beobachtet');
  E('fotografieren', 'fotografiere fotografierst fotografiert fotografieren fotografiert fotografieren', 'fotografiert');
  E('planen', 'plane planst plant planen plant planen', 'geplant');
  E('programmieren', 'programmiere programmierst programmiert programmieren programmiert programmieren', 'programmiert');
  E('bestellen', 'bestelle bestellst bestellt bestellen bestellt bestellen', 'bestellt');
  E('begrüßen', 'begrüße begrüßt begrüßt begrüßen begrüßt begrüßen', 'begrüßt');
  E('loben', 'lobe lobst lobt loben lobt loben', 'gelobt');
  E('lösen', 'löse löst löst lösen löst lösen', 'gelöst');
  E('anfeuern', '– feuerst feuert feuern feuert feuern', 'angefeuert', 'an');
  E('aufbauen', 'baue baust baut bauen baut bauen', 'aufgebaut', 'auf');
  E('ausprobieren', 'probiere probierst probiert probieren probiert probieren', 'ausprobiert', 'aus');
  E('ausleihen', 'leihe leihst leiht leihen leiht leihen', 'ausgeliehen', 'aus');
  E('zurückgeben', 'gebe gibst gibt geben gebt geben', 'zurückgegeben', 'zurück');
  E('gratulieren', 'gratuliere gratulierst gratuliert gratulieren gratuliert gratulieren', 'gratuliert');
  E('vertrauen', 'vertraue vertraust vertraut vertrauen vertraut vertrauen', 'vertraut');
  E('empfehlen', 'empfehle empfiehlst empfiehlt empfehlen empfehlt empfehlen', 'empfohlen');
  E('überreichen', 'überreiche überreichst überreicht überreichen überreicht überreichen', 'überreicht');
  E('verkaufen', 'verkaufe verkaufst verkauft verkaufen verkauft verkaufen', 'verkauft');
  /** Du-Befehl (Aufforderung) je Verb; mit Satzklammer: Vorsilbe steht am Ende */
  SD.IMP = {
    holen: 'hol', malen: 'mal', zeichnen: 'zeichne', bauen: 'bau', lesen: 'lies', schreiben: 'schreib', essen: 'iss', trinken: 'trink', kochen: 'koch',
    kaufen: 'kauf', suchen: 'such', finden: 'finde', sehen: 'sieh', hören: 'hör', tragen: 'trag', werfen: 'wirf', fangen: 'fang', nehmen: 'nimm',
    rufen: 'ruf', fragen: 'frag', geben: 'gib', zeigen: 'zeig', schenken: 'schenk', bringen: 'bring', schicken: 'schick', helfen: 'hilf',
    antworten: 'antworte', spielen: 'spiel', füttern: 'füttere', öffnen: 'öffne', putzen: 'putz', singen: 'sing', rechnen: 'rechne',
    aufräumen: 'räum', anrufen: 'ruf', abholen: 'hol', mitbringen: 'bring', aufmachen: 'mach', zumachen: 'mach', aufschreiben: 'schreib',
    wegwerfen: 'wirf', anziehen: 'zieh', zuhören: 'hör', vorlesen: 'lies', mitspielen: 'spiel', basteln: 'bastle', leihen: 'leih', einkaufen: 'kauf',
    vorbereiten: 'bereite', lösen: 'lös', aufbauen: 'bau', einschalten: 'schalte', ausprobieren: 'probier', ausleihen: 'leih', zurückgeben: 'gib', erklären: 'erklär',
    erzählen: 'erzähl', gratulieren: 'gratulier', begrüßen: 'begrüß', fotografieren: 'fotografier',
  };

  /* ---------------- Orts- und Zeitangaben ---------------- */
  SD.ORT = ['auf dem Sportplatz', 'in der Sporthalle', 'im Stadion', 'im Klassenzimmer', 'auf dem Schulhof', 'im Computerraum', 'in der Bücherei', 'im Museum', 'im Labor',
    'im Theater', 'auf der Bühne', 'im Kino', 'im Restaurant', 'am Bahnhof', 'im Zug', 'in der Stadt', 'zu Hause', 'in der Küche', 'im Keller', 'auf dem Dachboden', 'in der Werkstatt', 'im Garten',
    'im Park', 'im Wald', 'am See', 'am Strand', 'in den Bergen', 'auf dem Campingplatz', 'am Lagerfeuer', 'im Zelt', 'draußen', 'hier', 'dort'];
  /** Text → Zeitformen: p Gegenwart, f Perfekt, u Zukunft (werden). Nie „gestern“ in der Gegenwart, nie „morgen“ im Perfekt. */
  const TAGE = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'].map((t) => 'am ' + t);
  SD.ZEIT = [
    ['heute', 'pfu'], ['jetzt', 'p'], ['gestern', 'f'], ['vorhin', 'f'], ['morgen', 'u'], ['heute Morgen', 'f'], ['heute Abend', 'pu'],
    ['am Morgen', 'pfu'], ['am Nachmittag', 'pfu'], ['am Abend', 'pfu'], ['am Wochenende', 'pfu'], ['in den Ferien', 'pfu'], ['im Sommer', 'pfu'], ['um acht Uhr', 'pfu'],
    ['nach der Schule', 'pfu'], ['nach dem Unterricht', 'pfu'], ['in der Pause', 'pfu'], ['nach dem Frühstück', 'pfu'], ['vor dem Spiel', 'pfu'], ['nach dem Spiel', 'pfu'],
  ].concat(TAGE.map((t) => [t, 'pfu']));
  /** Zeitangaben nach Lebensbereich; jeder Satzrahmen nennt die, die zu Verb und Ort passen */
  const WERKTAG = TAGE.slice(0, 5), WOCHENENDE = TAGE.slice(5).concat('am Wochenende');
  SD.WANN = {
    alltag: ['heute', 'jetzt', 'gestern', 'vorhin', 'morgen', 'heute Abend', 'am Nachmittag', 'am Abend'].concat(TAGE),
    frei: ['heute', 'gestern', 'morgen', 'am Nachmittag', 'nach der Schule', 'nach dem Frühstück', 'am Freitag', 'in den Ferien'].concat(WOCHENENDE),
    schule: ['heute', 'jetzt', 'gestern', 'vorhin', 'morgen', 'heute Morgen', 'nach dem Unterricht', 'in der Pause'].concat(WERKTAG),
    arbeit: ['heute', 'jetzt', 'gestern', 'vorhin', 'morgen', 'heute Morgen', 'am Nachmittag'].concat(WERKTAG),
    training: ['heute', 'jetzt', 'gestern', 'vorhin', 'morgen', 'nach der Schule', 'am Nachmittag', 'am Mittwoch', 'am Freitag'].concat(WOCHENENDE),
    vorSpiel: ['heute', 'gestern', 'morgen', 'vor dem Spiel', 'am Samstag', 'am Sonntag'],
    nachSpiel: ['heute', 'gestern', 'vorhin', 'nach dem Spiel', 'am Samstag', 'am Sonntag'],
    spieltag: ['heute', 'gestern', 'morgen', 'am Samstag', 'am Sonntag', 'am Wochenende'],
    reise: ['heute', 'gestern', 'morgen', 'im Sommer', 'in den Ferien'].concat(WOCHENENDE),
    abend: ['heute', 'gestern', 'morgen', 'am Abend', 'heute Abend', 'am Freitag', 'am Samstag', 'am Wochenende'],
    frueh: ['um acht Uhr', 'am Morgen', 'heute Morgen', 'am Sonntag', 'am Wochenende'],
  };

  /* ---------------- Satzrahmen ---------------- */
  const FR = [];
  const ws = (t) => (t ? t.split(' ') : []);
  /* Frühere Rahmen (alt: true): nur für gespeicherte Aufgaben – Reihenfolge nie ändern, nichts löschen. s: Klassen oder Nomen des Subjekts, a/d: Objekte */
  const P_DAT = 'Lehrer Lehrerin Mutter Vater Oma Opa Bruder Schwester Freund Freundin Kind Mädchen Nachbarin Onkel Tante';
  const A = (inf, s, a, d) => FR.push({ inf, s: ws(s), a: ws(a), d: ws(d), alt: true });
  A('spielen', 'P T', '', '');
  A('lachen', 'P', '', '');
  A('schlafen', 'P T', '', '');
  A('arbeiten', 'P', '', '');
  A('baden', 'P', '', '');
  A('tanzen', 'P', '', '');
  A('singen', 'P T', '', '');
  A('turnen', 'P', '', '');
  A('bellen', 'Hund', '', '');
  A('lächeln', 'P', '', '');
  A('wachsen', 'Blume Baum', '', '');
  A('mitspielen', 'P', '', '');
  A('aufwachen', 'P', '', '');
  A('einschlafen', 'P T', '', '');
  A('aufstehen', 'P', '', '');
  A('fernsehen', 'P', '', '');
  A('malen', 'P', 'Bild Blume Haus Baum Schiff', '');
  A('zeichnen', 'P', 'Haus Blume Baum Hund Katze Bild', '');
  A('bauen', 'P', 'Turm Haus Schiff Hütte Sandburg', '');
  A('basteln', 'P', 'Drachen Schiff Geschenk', '');
  A('lesen', 'P', 'Buch Zeitung Brief Geschichte Rätsel', '');
  A('schreiben', 'P', 'Brief Geschichte Aufgabe', '');
  A('essen', 'P', 'Apfel Kuchen Brot Eis Suppe', '');
  A('fressen', 'Hund', 'Knochen Fisch Brot', '');
  A('fressen', 'Pferd Esel Kuh Schaf', 'Gras Apfel', '');
  A('trinken', 'P', 'Milch Wasser Saft Tee', '');
  A('kochen', 'P', 'Suppe Tee', '');
  A('kaufen', 'P', 'Brot Kuchen Apfel Buch Eis Mütze Tasche', '');
  A('holen', 'P', 'Ball Buch Brot Tasche Mütze Zeitung', '');
  A('suchen', 'P', 'Ball Tasche Mütze Buch Katze Hund Geschenk', '');
  A('finden', 'P', 'Ball Geschenk Mütze Buch Tasche Stein', '');
  A('sehen', 'P', 'Hund Katze Vogel Pferd Schiff Turm Haus Baum Mann Frau Kind', '');
  A('hören', 'P', 'Lied Vogel Hund', '');
  A('tragen', 'P', 'Tasche Buch Kuchen Mütze', '');
  A('werfen', 'P', 'Ball Stein', '');
  A('fangen', 'P', 'Ball Fisch', '');
  A('schneiden', 'P', 'Brot Kuchen Apfel', '');
  A('nehmen', 'P', 'Ball Buch Apfel Tasche Mütze', '');
  A('rufen', 'P', 'Hund Katze Kind Freund Freundin Lehrer Lehrerin Schwester Bruder Mutter Vater Oma Opa', '');
  A('fragen', 'P', 'Lehrer Lehrerin Mutter Vater Freund Freundin Oma Opa', '');
  A('besuchen', 'P', 'Oma Opa Freundin Freund Onkel Tante', '');
  A('füttern', 'P', 'Hund Katze Pferd Vogel Kuh Schaf Esel Hamster', '');
  A('öffnen', 'P', 'Tür Fenster Brief Geschenk', '');
  A('putzen', 'P', 'Fenster Tisch Tür', '');
  A('singen', 'P', 'Lied', '');
  A('spielen', 'P', 'Spiel', '');
  A('rechnen', 'P', 'Aufgabe', '');
  A('vergessen', 'P', 'Buch Tasche Mütze Aufgabe', '');
  A('bekommen', 'P', 'Geschenk Brief Buch Zeitung', '');
  A('aufräumen', 'P', 'Tisch Tasche', '');
  A('anrufen', 'P', 'Oma Opa Freund Freundin Onkel Tante Mutter Vater Lehrerin', '');
  A('abholen', 'P', 'Kind Bruder Schwester Freund Freundin Oma Opa', '');
  A('mitbringen', 'P', 'Kuchen Buch Brot Ball Geschenk Apfel', '');
  A('anziehen', 'P', 'Mütze', '');
  A('aufmachen', 'P', 'Tür Fenster', '');
  A('zumachen', 'P', 'Tür Fenster', '');
  A('aufschreiben', 'P', 'Aufgabe Geschichte', '');
  A('wegwerfen', 'P', 'Zeitung Brief Apfel', '');
  A('einkaufen', 'P', 'Brot Kuchen Apfel', '');
  A('helfen', 'P', '', P_DAT);
  A('antworten', 'P', '', 'Lehrer Lehrerin Mutter Vater Freund Freundin');
  A('zuhören', 'P', '', 'Lehrer Lehrerin Oma Opa Mutter Vater Freund Freundin');
  A('danken', 'P', '', 'Lehrer Lehrerin Mutter Vater Oma Opa Freund Freundin');
  A('gehören', 'Ball Buch Mütze Tasche Drachen Geschenk', '', 'Lehrer Lehrerin Mutter Vater Oma Opa Bruder Schwester Freund Freundin Mädchen Kind');
  A('gefallen', 'Bild Geschenk Lied Haus Spiel Geschichte Blume', '', 'Lehrer Lehrerin Mutter Vater Oma Opa Bruder Schwester Freund Freundin Mädchen Kind');
  A('winken', 'P', '', 'Oma Opa Freund Freundin Lehrerin Lehrer Nachbarin Bruder Schwester Kind');
  A('geben', 'P', 'Knochen Brot Fisch', 'Hund');
  A('geben', 'P', 'Apfel Gras', 'Pferd Esel Kuh Schaf');
  A('geben', 'P', 'Fisch Milch', 'Katze');
  A('geben', 'P', 'Buch Ball Apfel Brot Kuchen Geschenk Brief Bild', P_DAT);
  A('zeigen', 'P', 'Bild Buch Haus Schiff Geschenk Turm Zimmer', P_DAT);
  A('schenken', 'P', 'Buch Blume Ball Mütze Bild Drachen Spiel', P_DAT);
  A('bringen', 'P', 'Zeitung Kuchen Brot Brief Tasche Buch Tee', P_DAT);
  A('schicken', 'P', 'Brief Geschenk Bild Zeitung', P_DAT);
  A('erzählen', 'P', 'Geschichte', P_DAT);
  A('leihen', 'P', 'Buch Ball Spiel Mütze Drachen', P_DAT);
  A('reichen', 'P', 'Brot Apfel Buch Tasche Kuchen', P_DAT);
  A('erklären', 'P', 'Aufgabe Spiel Rätsel', 'Kind Schüler Schülerin Freund Freundin Bruder Schwester Mädchen');
  A('vorlesen', 'P', 'Geschichte Buch Zeitung', 'Kind Bruder Schwester Oma Opa Mädchen');
  A('mitbringen', 'P', 'Kuchen Blume Buch Geschenk Apfel Brot', 'Oma Opa Mutter Vater Freund Freundin Lehrerin Bruder Schwester');
  A('schreiben', 'P', 'Brief', P_DAT);

  /* Rahmen, aus denen neue Aufgaben entstehen. wer: Nomen für das Subjekt; steht „+“ davor, gehen auch Namen und Pronomen („Mia“, „wir“).
     a/d: Nomen für Akkusativ-/Dativobjekt, wo: Ortsangaben (durch | getrennt), wann: Gruppe aus SD.WANN (leer = keine Zeitangabe).
     Zusatz: mod Modalverb möglich, perf Perfekt möglich, fut Zukunft möglich (Standard: ja). */
  const LEUTE = 'Freund Freundin Bruder Schwester Cousine Nachbarin Schülerin Schüler';
  const TEAM = 'Torwart Trainer Trainerin Spieler Spielerin';
  const KLASSE = 'Schüler Schülerin Freund Freundin Klassensprecherin';
  const FAMILIE = 'Bruder Schwester Cousine Onkel Tante Mutter Vater';
  const BEKANNTE = 'Freund Freundin Bruder Schwester Cousine Nachbarin Tante Onkel';
  const SPORT = 'auf dem Sportplatz|in der Sporthalle|im Stadion';
  const F = (inf, wer, a, d, wo, wann, extra) => {
    const plus = wer.charAt(0) === '+', nomen = ws(plus ? wer.slice(1) : wer);
    FR.push(Object.assign({ inf, s: plus ? ['P'] : nomen, wer: nomen, a: ws(a), d: ws(d), wo: wo ? wo.split('|') : [], wann }, extra || {}));
  };
  /* ohne Objekt */
  F('trainieren', '+' + TEAM, '', '', SPORT, 'training');
  F('spielen', '+' + TEAM, '', '', SPORT, 'spieltag');
  F('jubeln', '+Torwart Spieler Spielerin Trainerin', '', '', SPORT, 'nachSpiel', { mod: false, fut: false });
  F('pfeifen', 'Schiedsrichter Schiedsrichterin', '', '', SPORT, 'spieltag');
  F('zelten', '+' + FAMILIE + ' Freund Freundin', '', '', 'auf dem Campingplatz|am See|im Wald|in den Bergen', 'reise');
  F('baden', '+' + FAMILIE + ' Freund Freundin', '', '', 'am See|am Strand', 'reise');
  F('singen', '+Sänger Sängerin Schülerin Cousine', '', '', 'auf der Bühne|im Theater', 'abend');
  F('tanzen', '+Schülerin Schüler Freundin Cousine Schwester', '', '', 'auf der Bühne|im Theater', 'abend');
  F('üben', '+Sängerin Zauberer Schülerin Freund Schwester', '', '', 'zu Hause|auf der Bühne|im Keller', 'alltag');
  F('arbeiten', 'Forscher Forscherin Tante Onkel', '', '', 'im Labor|im Museum', 'arbeit');
  F('nachdenken', '+' + KLASSE + ' Lehrerin', '', '', 'im Klassenzimmer|auf dem Schulhof', 'schule');
  F('telefonieren', '+' + LEUTE + ' Reporterin', '', '', 'im Zug|am Bahnhof|zu Hause', 'alltag');
  F('lachen', '+' + LEUTE, '', '', 'im Kino|im Theater', 'abend');
  F('aufwachen', '+' + FAMILIE, '', '', 'im Zelt', 'frueh');
  F('aufstehen', '+' + FAMILIE + ' Opa Trainer', '', '', '', 'frueh');
  F('einschlafen', '+' + FAMILIE + ' Freundin', '', '', 'im Zug|im Zelt', 'abend');
  F('mitspielen', '+' + LEUTE, '', '', 'auf dem Sportplatz|in der Sporthalle|hier|dort', 'training');
  /* Akkusativobjekt */
  F('gewinnen', '+' + TEAM, 'Spiel Pokal Medaille', '', SPORT, 'spieltag');
  F('werfen', '+' + TEAM + ' Freund', 'Ball', '', 'auf dem Sportplatz|in der Sporthalle|im Park', 'training');
  F('fangen', '+Torwart Spieler Spielerin Freundin', 'Ball', '', 'auf dem Sportplatz|in der Sporthalle|im Park', 'training');
  F('tragen', '+' + TEAM, 'Trikot Helm', '', SPORT, 'spieltag');
  F('fragen', '+Reporter Reporterin Spieler', 'Trainer Trainerin Schiedsrichter Schiedsrichterin Torwart', '', SPORT, 'nachSpiel');
  F('loben', 'Trainer Trainerin Reporterin', 'Torwart Spieler Spielerin Schiedsrichterin', '', SPORT, 'nachSpiel');
  F('anfeuern', '+' + LEUTE + ' Trainerin', 'Torwart Spieler Spielerin', '', SPORT, 'spieltag');
  F('verlieren', '+' + LEUTE + ' Reporterin', 'Schlüssel Fahrkarte Eintrittskarte', '', 'im Zug|am Bahnhof|in der Stadt', 'alltag', { mod: false, fut: false });
  F('vergessen', '+' + LEUTE, 'Rucksack Regenjacke Helm Heft', '', 'im Zug|am Bahnhof|in der Bücherei', 'alltag', { mod: false, fut: false });
  F('suchen', '+' + LEUTE + ' Mutter Vater', 'Schlüssel Rucksack Kamera Taschenlampe', '', 'zu Hause|im Keller|im Zelt', 'alltag');
  F('finden', '+' + LEUTE + ' Onkel', 'Münze Landkarte Truhe Kompass Schlüssel', '', 'auf dem Dachboden|im Keller', 'frei');
  F('holen', '+' + LEUTE + ' Trainer', 'Rucksack Kamera Taschenlampe Gitarre Ball', '', '', 'alltag');
  F('reparieren', '+Vater Mutter Onkel Tante Nachbarin Freund', 'Fahrrad Taschenlampe Roboter', '', 'in der Werkstatt|im Keller|zu Hause', 'frei');
  F('untersuchen', '+Forscher Forscherin Schülerin', 'Stein Knochen Muschel Käfer Pflanze', '', 'im Labor|im Museum', 'arbeit');
  F('beobachten', '+Forscher Forscherin ' + LEUTE, 'Vogel Fuchs Adler Biber Eidechse', '', 'im Wald|am See|in den Bergen', 'reise');
  F('fotografieren', '+Reporter Reporterin ' + LEUTE, 'Adler Eidechse Burg Brücke', '', 'in den Bergen|am See', 'reise');
  F('besuchen', '+' + LEUTE, 'Onkel Tante Cousine Freund Freundin Opa', '', '', 'frei');
  F('anrufen', '+' + LEUTE + ' Mutter Vater', 'Onkel Tante Cousine Freund Freundin Ärztin Opa', '', '', 'alltag');
  F('abholen', '+Mutter Vater Onkel Tante Freundin', 'Bruder Schwester Cousine Freund Freundin Gast', '', 'am Bahnhof', 'alltag');
  F('begrüßen', '+Lehrer Lehrerin Klassensprecherin Schülerin', 'Gast Forscherin Reporterin Sängerin', '', 'auf der Bühne|im Museum', 'arbeit');
  F('lesen', '+' + LEUTE + ' Mutter Lehrer', 'Krimi Buch Zeitung Bericht Comic', '', 'im Zug|zu Hause|in der Bücherei', 'alltag');
  F('ausleihen', '+' + LEUTE + ' Lehrerin', 'Krimi Buch Comic Hörspiel Film', '', 'in der Bücherei', 'alltag');
  F('schreiben', '+Reporter Reporterin ' + LEUTE, 'Bericht Brief Nachricht Geschichte', '', 'zu Hause|im Zug|in der Bücherei', 'alltag');
  F('vorbereiten', '+' + KLASSE + ' Lehrer Lehrerin', 'Referat Vortrag Versuch', '', 'im Klassenzimmer', 'schule');
  F('planen', '+' + KLASSE + ' Lehrer Lehrerin', 'Ausflug Reise', '', 'im Klassenzimmer', 'schule');
  F('lösen', '+' + KLASSE, 'Rätsel Aufgabe', '', 'im Klassenzimmer|in der Bücherei', 'schule');
  F('zeichnen', '+' + LEUTE, 'Skizze Comic Burg Landkarte', '', 'im Klassenzimmer|draußen', 'schule');
  F('programmieren', '+' + KLASSE + ' Lehrer', 'Roboter Spiel', '', 'im Computerraum|im Klassenzimmer', 'schule');
  F('bauen', '+Vater Onkel Freund Freundin Schwester Cousine', 'Floß', '', 'am See', 'reise');
  F('bauen', '+Vater Tante Freund Freundin Bruder Nachbarin', 'Baumhaus Hütte', '', 'im Garten|im Wald', 'reise');
  F('bauen', '+Vater Tante Freund Schwester Schüler', 'Modell Roboter', '', 'in der Werkstatt|im Keller|zu Hause', 'frei');
  F('aufbauen', '+' + FAMILIE + ' Freund Freundin', 'Zelt', '', 'auf dem Campingplatz|am See|im Garten', 'reise');
  F('einschalten', '+' + LEUTE, 'Taschenlampe', '', 'im Zelt|im Keller|auf dem Dachboden', 'abend');
  F('entdecken', '+Forscher Forscherin ' + LEUTE, 'Höhle Spur Truhe', '', 'im Wald|in den Bergen|am Strand', 'reise', { mod: false });
  F('öffnen', '+' + LEUTE + ' Onkel', 'Truhe Paket Tür', '', 'auf dem Dachboden|im Keller', 'frei');
  F('kochen', '+' + FAMILIE + ' Freundin', 'Suppe', '', 'in der Küche|am Lagerfeuer', 'abend');
  F('essen', '+' + LEUTE, 'Pizza Suppe', '', 'im Restaurant|zu Hause', 'abend');
  F('bestellen', '+Gast ' + FAMILIE, 'Pizza Suppe Saft', '', 'im Restaurant', 'abend');
  F('kaufen', '+' + LEUTE + ' Reporterin', 'Fahrkarte Zeitung', '', 'am Bahnhof', 'alltag');
  F('kaufen', '+' + LEUTE + ' Mutter Vater', 'Rucksack Helm Krimi Kompass Regenjacke', '', 'in der Stadt', 'alltag');
  F('sehen', '+' + LEUTE + ' Vater', 'Film', '', 'im Kino', 'abend');
  F('hören', '+' + LEUTE, 'Hörspiel Lied', '', 'im Zug|zu Hause', 'alltag');
  F('üben', '+Sänger Sängerin Zauberer Cousine Freund', 'Lied Trick', '', 'auf der Bühne|zu Hause|im Keller', 'alltag');
  F('ausprobieren', '+' + LEUTE + ' Tante Vater', 'Rezept Trick Spiel', '', 'zu Hause', 'frei');
  F('aufräumen', '+' + LEUTE + ' Mutter Vater', 'Schrank Schreibtisch Zimmer', '', '', 'frei');
  F('aufschreiben', '+' + KLASSE + ' Reporter', 'Regel Aufgabe Rezept', '', 'zu Hause', 'alltag');
  F('mitbringen', '+' + LEUTE + ' Tante', 'Kamera Gitarre Pizza Spiel', '', '', 'frei');
  /* Dativobjekt */
  F('helfen', '+' + LEUTE + ' Vater', '', BEKANNTE + ' Opa', 'im Garten|in der Küche|in der Werkstatt', 'frei');
  F('zuhören', '+' + KLASSE, '', 'Forscherin Lehrerin Reporter Lehrer Sängerin', 'im Klassenzimmer|im Museum', 'arbeit');
  F('antworten', 'Trainer Trainerin Torwart Spielerin Sängerin', '', 'Reporter Reporterin Schülerin', '', 'nachSpiel');
  F('danken', 'Trainerin Torwart Klassensprecherin Schüler Forscherin', '', 'Lehrerin Schiedsrichterin Freund Freundin Nachbarin Ärztin', '', 'alltag', { mod: false });
  F('gratulieren', '+Trainer Trainerin Reporterin Schiedsrichter', '', 'Torwart Spieler Spielerin', SPORT, 'nachSpiel');
  F('gratulieren', '+' + LEUTE + ' Lehrerin', '', 'Sängerin Sänger Zauberer Klassensprecherin', 'auf der Bühne|im Theater', 'abend');
  F('winken', LEUTE + ' Mutter Vater Tante', '', 'Freund Freundin Cousine Onkel Schwester', 'am Bahnhof', 'alltag', { mod: false });
  F('vertrauen', '+' + TEAM + ' ' + LEUTE, '', 'Freund Freundin Trainerin Ärztin Schwester Bruder', '', '');
  F('gehören', 'Kamera Gitarre Helm Rucksack Fahrrad Zelt Taschenlampe Trikot', '', BEKANNTE + ' Trainer Reporterin', '', '', { mod: false, perf: false, fut: false });
  F('gefallen', 'Film Lied Krimi Referat Comic Plakat Trick Hörspiel', '', BEKANNTE + ' Lehrerin Reporter', '', '', { mod: false });
  /* Dativ- und Akkusativobjekt */
  F('geben', '+' + TEAM, 'Ball Trikot', 'Torwart Trainerin Spieler Spielerin Schiedsrichter', SPORT, 'vorSpiel');
  F('geben', '+' + BEKANNTE, 'Schlüssel Fahrkarte Eintrittskarte', BEKANNTE, 'am Bahnhof', 'alltag');
  F('überreichen', 'Trainerin Trainer Schiedsrichter Reporterin', 'Pokal Medaille', 'Torwart Spieler Spielerin', SPORT, 'nachSpiel');
  F('zeigen', '+' + KLASSE + ' Reporterin', 'Foto Plakat Modell Skizze', 'Lehrer Lehrerin Freund Freundin Klassensprecherin', 'im Klassenzimmer', 'schule');
  F('zeigen', 'Zauberer Schülerin Freund', 'Trick', 'Gast Reporterin Lehrerin Nachbarin', 'auf der Bühne|im Theater', 'abend');
  F('zeigen', 'Forscher Forscherin Lehrerin', 'Knochen Stein Muschel Landkarte', 'Schüler Schülerin Reporter Reporterin', 'im Museum|im Labor', 'arbeit');
  F('erklären', '+Lehrer Lehrerin Klassensprecherin Freund', 'Regel Aufgabe Versuch', 'Schüler Schülerin Freundin', 'im Klassenzimmer', 'schule');
  F('erklären', '+Trainer Trainerin Schiedsrichterin', 'Regel Plan', 'Torwart Spieler Spielerin', 'auf dem Sportplatz|in der Sporthalle', 'vorSpiel');
  F('leihen', '+' + BEKANNTE, 'Buch Fahrrad Kamera Gitarre Helm', BEKANNTE, '', 'frei');
  F('zurückgeben', '+' + LEUTE, 'Buch Schlüssel Kamera Krimi Fahrrad', BEKANNTE, '', 'alltag');
  F('schenken', '+' + BEKANNTE, 'Krimi Gitarre Comic Kompass Eintrittskarte', BEKANNTE, '', 'frei');
  F('schicken', '+' + BEKANNTE, 'Nachricht Brief Foto Paket', BEKANNTE, '', 'alltag');
  F('schreiben', '+' + LEUTE, 'Nachricht Brief', BEKANNTE + ' Opa', 'im Zug|zu Hause', 'alltag');
  F('erzählen', '+' + BEKANNTE, 'Geschichte Witz', BEKANNTE, 'am Lagerfeuer|im Zelt|im Zug', 'abend');
  F('vorlesen', '+Mutter Vater ' + LEUTE, 'Geschichte Krimi Bericht', BEKANNTE, 'im Zelt|im Zug|zu Hause', 'abend');
  F('bringen', 'Kellner', 'Suppe Pizza Saft', 'Gast Reporterin Sängerin Trainer', '', 'abend');
  F('bringen', '+' + LEUTE, 'Rucksack Schlüssel Zeitung Paket', BEKANNTE, '', 'alltag');
  F('empfehlen', '+Lehrerin Verkäuferin ' + LEUTE, 'Krimi Buch Film Hörspiel', 'Freund Freundin Schüler Schülerin Nachbarin', 'in der Bücherei', 'alltag', { mod: false });
  F('verkaufen', 'Verkäuferin', 'Eintrittskarte Zeitung Landkarte', 'Gast Reporter Forscherin Nachbarin', 'im Museum', 'arbeit', { mod: false });
  F('mitbringen', '+' + LEUTE, 'Pizza Krimi Muschel Comic', BEKANNTE, '', 'frei');
  SD.FRAMES = FR;

  /* ---------------- Satzarten ab Stufe 5: von Hand geschriebene Aufgaben (Nummern stehen in gespeicherten Wiederholungen: nur hinten anfügen) ---------------- */
  /** Umformen: [Ziel (frage | auff | aussage), Ausgangssatz, richtige Umformung, drei falsche] */
  SD.UMFORM = [
    ['frage', 'Die Trainerin hat den Spielplan geändert.', 'Hat die Trainerin den Spielplan geändert?', ['Wann hat die Trainerin den Spielplan geändert?', 'Ändert die Trainerin den Spielplan?', 'Hat die Trainerin den Spielplan geändert.']],
    ['frage', 'Im Museum darf man fotografieren.', 'Darf man im Museum fotografieren?', ['Wo darf man fotografieren?', 'Durfte man im Museum fotografieren?', 'Im Museum darf man fotografieren!']],
    ['frage', 'Der Zug nach Nürnberg fährt um neun Uhr ab.', 'Fährt der Zug nach Nürnberg um neun Uhr ab?', ['Wann fährt der Zug nach Nürnberg ab?', 'Fuhr der Zug nach Nürnberg um neun Uhr ab?', 'Der Zug nach Nürnberg fährt um neun Uhr ab!']],
    ['frage', 'Deine Schwester spielt seit drei Jahren Handball.', 'Spielt deine Schwester seit drei Jahren Handball?', ['Seit wann spielt deine Schwester Handball?', 'Spielte deine Schwester vor drei Jahren Handball?', 'Deine Schwester spielt seit drei Jahren Handball!']],
    ['frage', 'Ihr habt das Referat schon vorbereitet.', 'Habt ihr das Referat schon vorbereitet?', ['Wer hat das Referat schon vorbereitet?', 'Bereitet ihr das Referat schon vor?', 'Bereitet das Referat vor!']],
    ['frage', 'Die Forscher konnten die Spur lesen.', 'Konnten die Forscher die Spur lesen?', ['Können die Forscher die Spur lesen?', 'Was konnten die Forscher lesen?', 'Die Forscher konnten die Spur lesen!']],
    ['auff', 'Du nimmst deinen Helm mit.', 'Nimm deinen Helm mit!', ['Nehm deinen Helm mit!', 'Nimmst du deinen Helm mit?', 'Kannst du deinen Helm mitnehmen?']],
    ['auff', 'Du liest den Bericht laut vor.', 'Lies den Bericht laut vor!', ['Les den Bericht laut vor!', 'Liest du den Bericht laut vor?', 'Wer liest den Bericht laut vor?']],
    ['auff', 'Du gibst der Torhüterin die Handschuhe.', 'Gib der Torhüterin die Handschuhe!', ['Geb der Torhüterin die Handschuhe!', 'Gibst du der Torhüterin die Handschuhe?', 'Wem gibst du die Handschuhe?']],
    ['auff', 'Du hilfst deinem Bruder beim Packen.', 'Hilf deinem Bruder beim Packen!', ['Helf deinem Bruder beim Packen!', 'Hilfst du deinem Bruder beim Packen?', 'Du halfst deinem Bruder beim Packen.']],
    ['auff', 'Ihr räumt nach dem Versuch den Tisch auf.', 'Räumt nach dem Versuch den Tisch auf!', ['Räumt ihr nach dem Versuch den Tisch auf?', 'Wer räumt nach dem Versuch den Tisch auf?', 'Ihr habt nach dem Versuch den Tisch aufgeräumt.']],
    ['auff', 'Du wirfst die alten Batterien nicht in den Müll.', 'Wirf die alten Batterien nicht in den Müll!', ['Werf die alten Batterien nicht in den Müll!', 'Wirfst du die alten Batterien in den Müll?', 'Warum wirfst du die alten Batterien nicht in den Müll?']],
    ['aussage', 'Hat Jonas den Schlüssel im Zug verloren?', 'Jonas hat den Schlüssel im Zug verloren.', ['Jonas verliert den Schlüssel im Zug.', 'Wo hat Jonas den Schlüssel verloren?', 'Hat Jonas den Schlüssel im Zug verloren.']],
    ['aussage', 'Beginnt das Konzert heute eine Stunde später?', 'Das Konzert beginnt heute eine Stunde später.', ['Das Konzert begann eine Stunde später.', 'Wann beginnt heute das Konzert?', 'Beginnt das Konzert heute eine Stunde später.']],
    ['aussage', 'Dürfen wir die Kamera am Wochenende ausleihen?', 'Wir dürfen die Kamera am Wochenende ausleihen.', ['Wir müssen die Kamera am Wochenende ausleihen.', 'Wann dürfen wir die Kamera ausleihen?', 'Leiht die Kamera am Wochenende aus!']],
    ['aussage', 'Könnt ihr das Zelt allein aufbauen?', 'Ihr könnt das Zelt allein aufbauen.', ['Ihr wollt das Zelt allein aufbauen.', 'Wer kann das Zelt allein aufbauen?', 'Baut das Zelt allein auf!']],
    ['aussage', 'Wird der Versuch morgen wiederholt?', 'Der Versuch wird morgen wiederholt.', ['Der Versuch wurde gestern wiederholt.', 'Wann wird der Versuch wiederholt?', 'Wiederholt morgen den Versuch!']],
    ['aussage', 'Schmeckt die Suppe ohne Salz besser?', 'Die Suppe schmeckt ohne Salz besser.', ['Die Suppe schmeckt mit Salz besser.', 'Wie schmeckt die Suppe ohne Salz?', 'Schmeckt die Suppe ohne Salz besser.']],
    ['frage', 'Die Mannschaft trainiert heute in der Halle.', 'Trainiert die Mannschaft heute in der Halle?', ['Wo trainiert die Mannschaft heute?', 'Trainierte die Mannschaft gestern in der Halle?', 'Die Mannschaft trainiert heute in der Halle!']],
    ['frage', 'Du hast den Fahrplan schon nachgesehen.', 'Hast du den Fahrplan schon nachgesehen?', ['Siehst du den Fahrplan noch nach?', 'Wann hast du den Fahrplan nachgesehen?', 'Sieh den Fahrplan nach!']],
    ['frage', 'Im Herbst ziehen die Kraniche nach Süden.', 'Ziehen die Kraniche im Herbst nach Süden?', ['Wohin ziehen die Kraniche im Herbst?', 'Zogen die Kraniche im Herbst nach Süden?', 'Im Herbst ziehen die Kraniche nach Süden!']],
    ['frage', 'Wir müssen vor der Brücke links abbiegen.', 'Müssen wir vor der Brücke links abbiegen?', ['Wo müssen wir links abbiegen?', 'Dürfen wir vor der Brücke links abbiegen?', 'Biegt vor der Brücke links ab!']],
    ['auff', 'Du sprichst ein bisschen langsamer.', 'Sprich ein bisschen langsamer!', ['Sprech ein bisschen langsamer!', 'Sprichst du ein bisschen langsamer?', 'Kannst du ein bisschen langsamer sprechen?']],
    ['auff', 'Du vergisst dein Ladekabel nicht.', 'Vergiss dein Ladekabel nicht!', ['Vergess dein Ladekabel nicht!', 'Vergisst du dein Ladekabel?', 'Warum vergisst du dein Ladekabel nicht?']],
    ['auff', 'Du trittst nicht auf die Scherben.', 'Tritt nicht auf die Scherben!', ['Tret nicht auf die Scherben!', 'Trittst du auf die Scherben?', 'Du bist nicht auf die Scherben getreten.']],
    ['auff', 'Ihr stellt die Fahrräder in den Hof.', 'Stellt die Fahrräder in den Hof!', ['Stellt ihr die Fahrräder in den Hof?', 'Wohin stellt ihr die Fahrräder?', 'Ihr habt die Fahrräder in den Hof gestellt.']],
    ['aussage', 'Kann man den Mond auch am Tag sehen?', 'Man kann den Mond auch am Tag sehen.', ['Man konnte den Mond auch am Tag sehen.', 'Wann kann man den Mond sehen?', 'Kann man den Mond auch am Tag sehen.']],
    ['aussage', 'Hast du das Rätsel ohne Hilfe gelöst?', 'Du hast das Rätsel ohne Hilfe gelöst.', ['Du löst das Rätsel ohne Hilfe.', 'Wer hat das Rätsel gelöst?', 'Löse das Rätsel ohne Hilfe!']],
    ['aussage', 'Liegt das Schwimmbad hinter dem Bahnhof?', 'Das Schwimmbad liegt hinter dem Bahnhof.', ['Das Schwimmbad lag hinter dem Bahnhof.', 'Wo liegt das Schwimmbad?', 'Liegt das Schwimmbad hinter dem Bahnhof.']],
    ['aussage', 'Sollen die Gäste ihre Schuhe ausziehen?', 'Die Gäste sollen ihre Schuhe ausziehen.', ['Die Gäste wollen ihre Schuhe ausziehen.', 'Warum sollen die Gäste ihre Schuhe ausziehen?', 'Zieht eure Schuhe aus!']],
  ];
  /** Satzart und Absicht: w Fragesatz, der etwas wissen will; b Fragesatz als höfliche Bitte; f Aufforderungssatz; m Aussagesatz */
  SD.ZWECK_NAME = { w: 'Fragesatz: Er will etwas wissen.', b: 'Fragesatz: Er bittet höflich um etwas.', f: 'Aufforderungssatz: Er fordert direkt zu etwas auf.', m: 'Aussagesatz: Er teilt etwas mit.' };
  SD.ZWECK = [
    ['b', 'Könntest du mir bitte den Kleber geben?'], ['b', 'Würdest du bitte das Fenster schließen?'], ['b', 'Kannst du bitte kurz auf meinen Rucksack aufpassen?'], ['b', 'Dürfte ich bitte deine Skizze sehen?'],
    ['b', 'Würden Sie mir bitte den Weg zum Bahnhof zeigen?'], ['b', 'Könnt ihr bitte ein Stück zur Seite rücken?'], ['b', 'Kannst du mir bitte beim Aufbauen helfen?'], ['b', 'Könntet ihr bitte etwas leiser sprechen?'],
    ['w', 'Könnt ihr schon jonglieren?'], ['w', 'Kannst du Gitarre spielen?'], ['w', 'Hast du das Fenster geschlossen?'], ['w', 'Wohin geht euer nächster Ausflug?'],
    ['w', 'Können Eulen im Dunkeln sehen?'], ['w', 'Weiß deine Trainerin schon Bescheid?'], ['w', 'Wie lange dauert der Film?'], ['w', 'Könnt ihr das Ziel von hier aus erkennen?'],
    ['f', 'Schließ bitte das Fenster!'], ['f', 'Gebt eure Hefte bis Freitag ab!'], ['f', 'Zeig mir bitte deine Skizze!'], ['f', 'Sprecht bitte etwas leiser!'],
    ['f', 'Setz beim Klettern immer einen Helm auf!'], ['f', 'Warte am Bahnhof auf uns!'], ['f', 'Passt auf die nassen Stufen auf!'],
    ['m', 'Das Fenster im Flur lässt sich nicht öffnen.'], ['m', 'Der Film dauert fast zwei Stunden.'], ['m', 'Unser Ausflug geht dieses Jahr in die Berge.'], ['m', 'Am Montag bleibt das Museum geschlossen.'],
    ['m', 'Meine Cousine kann schon jonglieren.'], ['m', 'Der nächste Zug kommt in zehn Minuten.'],
  ];
  /** Höfliche Bitte: [Befehl, höfliche Frage mit demselben Anliegen, drei falsche (andere Bitte, echte Frage, schroffer Befehl)] */
  SD.BITTE = [
    ['Gib mir den Kleber!', 'Könntest du mir bitte den Kleber geben?', ['Könntest du bitte den Kleber wegräumen?', 'Hast du mir den Kleber gegeben?', 'Gib mir endlich den Kleber!']],
    ['Mach das Fenster zu!', 'Würdest du bitte das Fenster zumachen?', ['Würdest du bitte das Fenster aufmachen?', 'Warum machst du das Fenster zu?', 'Mach sofort das Fenster zu!']],
    ['Wartet auf mich!', 'Könntet ihr bitte auf mich warten?', ['Könntet ihr bitte ohne mich losgehen?', 'Wartet ihr schon lange auf mich?', 'Los, wartet jetzt auf mich!']],
    ['Zeig mir deine Skizze!', 'Dürfte ich bitte deine Skizze sehen?', ['Dürfte ich dir bitte meine Skizze zeigen?', 'Wem hast du deine Skizze gezeigt?', 'Zeig mir jetzt endlich deine Skizze!']],
    ['Sprecht leiser!', 'Könntet ihr bitte leiser sprechen?', ['Könntet ihr bitte lauter sprechen?', 'Sprecht ihr immer so leise?', 'Sprecht sofort leiser!']],
    ['Hilf mir beim Tragen!', 'Würdest du mir bitte beim Tragen helfen?', ['Würdest du bitte allein weitertragen?', 'Wer hat dir beim Tragen geholfen?', 'Hilf mir endlich beim Tragen!']],
    ['Leih mir dein Fahrrad!', 'Könnte ich bitte dein Fahrrad ausleihen?', ['Könntest du bitte dein Fahrrad putzen?', 'Leihst du dein Fahrrad oft aus?', 'Leih mir sofort dein Fahrrad!']],
    ['Ruf mich heute Abend an!', 'Kannst du mich bitte heute Abend anrufen?', ['Kannst du mich bitte heute Abend abholen?', 'Hast du mich gestern Abend angerufen?', 'Ruf mich heute Abend bloß an!']],
    ['Erklär mir die Regel noch einmal!', 'Könntest du mir bitte die Regel noch einmal erklären?', ['Könntest du dir bitte eine neue Regel ausdenken?', 'Wer hat dir die Regel erklärt?', 'Erklär mir die Regel jetzt sofort!']],
    ['Stell den Rucksack in den Schrank!', 'Stellst du bitte den Rucksack in den Schrank?', ['Nimmst du bitte den Rucksack aus dem Schrank?', 'Steht der Rucksack im Schrank?', 'Stell jetzt endlich den Rucksack in den Schrank!']],
    ['Bring den Müll runter!', 'Könntest du bitte den Müll runterbringen?', ['Könntest du bitte den Müll trennen?', 'Wer bringt heute den Müll runter?', 'Bring jetzt endlich den Müll runter!']],
    ['Halt mir einen Platz frei!', 'Würdest du mir bitte einen Platz freihalten?', ['Würdest du mir bitte deinen Platz überlassen?', 'Ist hier noch ein Platz frei?', 'Halt mir gefälligst einen Platz frei!']],
    ['Macht das Licht aus!', 'Könntet ihr bitte das Licht ausmachen?', ['Könntet ihr bitte das Licht anlassen?', 'Habt ihr das Licht ausgemacht?', 'Macht sofort das Licht aus!']],
    ['Lass mich durch das Fernrohr schauen!', 'Dürfte ich bitte einmal durch das Fernrohr schauen?', ['Dürfte ich dir bitte das Fernrohr zurückgeben?', 'Was hast du durch das Fernrohr gesehen?', 'Lass mich jetzt endlich durch das Fernrohr schauen!']],
    ['Sagen Sie mir die Uhrzeit!', 'Könnten Sie mir bitte die Uhrzeit sagen?', ['Könnten Sie mir bitte die Haltestelle zeigen?', 'Haben Sie heute keine Uhr dabei?', 'Nun sagen Sie mir schon die Uhrzeit!']],
    ['Pass auf meinen Hund auf!', 'Würdest du bitte kurz auf meinen Hund aufpassen?', ['Würdest du bitte mit meinem Hund spazieren gehen?', 'Wer passt sonst auf deinen Hund auf?', 'Pass jetzt gefälligst auf meinen Hund auf!']],
    ['Schreibt euren Namen auf das Blatt!', 'Könntet ihr bitte euren Namen auf das Blatt schreiben?', ['Könntet ihr bitte das Blatt leer lassen?', 'Habt ihr euren Namen auf das Blatt geschrieben?', 'Schreibt sofort euren Namen auf das Blatt!']],
    ['Spiel den Ball zu mir!', 'Kannst du bitte den Ball zu mir spielen?', ['Kannst du bitte den Ball aufpumpen?', 'Spielst du gern mit diesem Ball?', 'Spiel den Ball endlich zu mir!']],
    ['Räum deine Schuhe weg!', 'Könntest du bitte deine Schuhe wegräumen?', ['Könntest du bitte deine Schuhe anziehen?', 'Warum stehen deine Schuhe im Flur?', 'Räum sofort deine Schuhe weg!']],
    ['Schick mir das Foto!', 'Würdest du mir bitte das Foto schicken?', ['Würdest du bitte das Foto löschen?', 'Wann hast du das Foto gemacht?', 'Schick mir jetzt sofort das Foto!']],
  ];
  /** Kurze Texte ohne Schlusszeichen: [[Satz, Zeichen] …] – drei Sätze (Stufe 7) oder vier Sätze (Stufe 8) */
  SD.ZEICHENTEXT = [
    [['Morgen fahren wir ins Museum', '.'], ['Hast du deine Fahrkarte schon', '?'], ['Pack sie am besten gleich ein', '!']],
    [['Kommt alle in die Halle', '!'], ['Das Training beginnt in fünf Minuten', '.'], ['Wo ist eigentlich der Torwart', '?']],
    [['Wem gehört die Kamera auf der Bank', '?'], ['Ich habe sie schon gestern dort gesehen', '.'], ['Frag doch mal die Trainerin', '!']],
    [['Im Keller brennt noch Licht', '.'], ['Schau bitte kurz nach', '!'], ['Hörst du auch diese Schritte', '?']],
    [['Lies zuerst die Anleitung', '!'], ['Danach mischst du beide Flüssigkeiten', '.'], ['Welche Farbe entsteht dabei', '?']],
    [['Was steht auf dem Zettel', '?'], ['Die Schrift ist kaum zu lesen', '.'], ['Hol schnell die Taschenlampe', '!']],
    [['Unser Floß schwimmt tatsächlich', '.'], ['Haltet euch gut fest', '!'], ['Ist noch Platz für Finn', '?']],
    [['Vergiss deinen Helm nicht', '!'], ['Die Strecke ist heute rutschig', '.'], ['Fährst du zum ersten Mal mit', '?']],
    [['Die Vorstellung ist ausverkauft', '.'], ['Habt ihr eure Karten dabei', '?'], ['Stellt euch bitte links an', '!'], ['Der Einlass beginnt um sieben', '.']],
    [['Wer hat den Schlüssel zuletzt gehabt', '?'], ['Ben meint, er liegt noch im Zug', '.'], ['Ruf sofort im Fundbüro an', '!'], ['Vielleicht haben wir Glück', '.']],
    [['Leg das Fossil vorsichtig hin', '!'], ['Es ist viele Millionen Jahre alt', '.'], ['Woran erkennt man das', '?'], ['Die Forscherin untersucht die Schicht, in der es lag', '.']],
    [['Am Samstag spielen wir gegen Erlangen', '.'], ['Kannst du pünktlich da sein', '?'], ['Wir treffen uns am Bahnhof', '.'], ['Sag auch deinem Bruder Bescheid', '!']],
    [['Bist du schon einmal geklettert', '?'], ['Zieh zuerst den Gurt an', '!'], ['Dein Partner sichert dich am Seil', '.'], ['Schau nicht nach unten', '!']],
    [['Das Referat ist fast fertig', '.'], ['Uns fehlt noch ein gutes Bild', '.'], ['Such bitte im Lexikon', '!'], ['Wer zeichnet die Karte', '?']],
    [['Warum ist es hier so dunkel', '?'], ['Der Strom ist ausgefallen', '.'], ['Bleibt alle auf euren Plätzen', '!'], ['Hat jemand eine Taschenlampe', '?']],
    [['Rühr die Suppe um', '!'], ['Sie brennt sonst an', '.'], ['Fehlt noch Salz', '?'], ['Probier selbst einmal', '!']],
    [['Wie weit ist es noch bis zur Hütte', '?'], ['Auf dem Schild stehen zwei Kilometer', '.'], ['Trink vorher einen Schluck', '!']],
    [['Schalte den Roboter ein', '!'], ['Blinkt das grüne Licht', '?'], ['Dann kann er gleich losfahren', '.']],
    [['Die Bücherei schließt um sechs', '.'], ['Beeilt euch bitte', '!'], ['Findet ihr den dritten Band nicht', '?']],
    [['Kennst du den Trick mit der Münze', '?'], ['Schau genau auf meine Hände', '!'], ['Gleich ist sie verschwunden', '.']],
    [['Auf dem Dachboden steht eine alte Truhe', '.'], ['Wer hat sie dort hingestellt', '?'], ['Mach den Deckel vorsichtig auf', '!'], ['Darin liegen nur Briefe', '.']],
    [['Hört mal alle her', '!'], ['Morgen fällt das Training aus', '.'], ['Wer kann stattdessen am Freitag', '?'], ['Schreibt mir bis heute Abend', '!']],
    [['Im Labor gilt eine wichtige Regel', '.'], ['Setzt zuerst die Schutzbrillen auf', '!'], ['Habt ihr das alle verstanden', '?'], ['Dann beginnt der Versuch', '.']],
    [['Wo bleibt denn der Bus', '?'], ['Er sollte schon vor zehn Minuten kommen', '.'], ['Lies noch einmal den Fahrplan', '!'], ['Vielleicht haben wir uns geirrt', '.']],
    [['Unser Zelt steht noch schief', '.'], ['Wo sind die Heringe geblieben', '?'], ['Bring bitte den Hammer mit', '!']],
    [['Nimm lieber die Treppe', '!'], ['Der Aufzug ist seit gestern kaputt', '.'], ['Schaffst du das mit dem schweren Koffer', '?']],
    [['Wer hat das Tor geschossen', '?'], ['Von hier aus konnte ich nichts sehen', '.'], ['Erzähl mir alles', '!']],
    [['Der Akku ist fast leer', '.'], ['Steck das Handy bitte ans Ladekabel', '!'], ['Wann kommen wir eigentlich an', '?']],
    [['Weißt du, wie alt diese Burg ist', '?'], ['Auf der Tafel steht eine Jahreszahl', '.'], ['Rechne es selbst aus', '!']],
    [['Dreht die Musik leiser', '!'], ['Nebenan schläft schon jemand', '.'], ['Wie lange wollt ihr noch feiern', '?']],
    [['In der Pfanne liegen noch zwei Pfannkuchen', '.'], ['Möchtest du einen davon', '?'], ['Nimm dir einfach einen Teller', '!']],
    [['Gib mir mal das Fernglas', '!'], ['Siehst du den Vogel auf dem Mast', '?'], ['Das könnte ein Turmfalke sein', '.']],
    [['Warum knurrt der Hund so laut', '?'], ['Geh bitte zur Tür', '!'], ['Draußen steht bestimmt der Postbote', '.']],
    [['Mein Fahrrad hat einen Platten', '.'], ['Kannst du es mit mir flicken', '?'], ['Hol schon mal die Luftpumpe', '!']],
    [['Heute bauen wir eine Brücke aus Papier', '.'], ['Faltet zuerst die langen Streifen', '!'], ['Wie viel Gewicht hält sie wohl aus', '?'], ['Das testen wir am Ende mit Münzen', '.']],
    [['Hast du das Geräusch gehört', '?'], ['Es kam aus dem Schuppen', '.'], ['Mach die Lampe an', '!'], ['In der Ecke sitzt nur ein Igel', '.']],
    [['Komm schnell ans Fenster', '!'], ['Draußen zieht ein Gewitter auf', '.'], ['Sind die Fahrräder noch im Hof', '?'], ['Dann müssen wir sie hereinholen', '.']],
    [['Am Freitag hat Oma Geburtstag', '.'], ['Was schenken wir ihr', '?'], ['Frag doch mal Opa', '!'], ['Er kennt ihre Wünsche am besten', '.']],
    [['Welche Karte fehlt dir noch', '?'], ['Ich habe den Drachen doppelt', '.'], ['Gib mir dafür deinen Ritter', '!'], ['Dann haben wir beide alle Karten', '.']],
    [['Bleib bitte stehen', '!'], ['Vor uns liegt ein Ast quer über dem Weg', '.'], ['Können wir ihn allein wegziehen', '?'], ['Sonst fahren wir außen herum', '.']],
    [['Die Wanderung dauert vier Stunden', '.'], ['Packt genug Wasser ein', '!'], ['Habt ihr feste Schuhe an', '?'], ['Unterwegs gibt es keinen Kiosk', '.']],
    [['Wann beginnt das Halbfinale', '?'], ['Im Fernsehen läuft noch Werbung', '.'], ['Rück ein Stück zur Seite', '!'], ['Von hier aus sieht man fast nichts', '.']],
    [['Der Drucker blinkt rot', '.'], ['Fehlt vielleicht Papier', '?'], ['Öffne einmal die untere Klappe', '!'], ['Dort steckt noch ein zerknülltes Blatt', '.']],
    [['Stell den Wecker auf sechs Uhr', '!'], ['Unser Zug fährt sehr früh ab', '.'], ['Wer weckt eigentlich Jonas', '?'], ['Er hört seinen Wecker nie', '.']],
  ];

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
