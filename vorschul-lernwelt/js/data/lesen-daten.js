/* ==========================================================================
   Lesen lernen – Texte für den Elternbereich (Tab „Lesen lernen“, js/app.js: renderLesen)
   Quelle: docs/LESEN-LERNEN-KONZEPT.md, Abschnitt 8 (Leitfaden), 8.3 (Wann nachfragen?),
   4.11 (Was die App nicht leisten kann) und Sofortpaket AP-S (Lesekarten).

   Alles in diesem Block wird GELESEN, nicht vorgelesen: Es gibt hier keine gesprochenen
   Sätze und keine neuen Aufnahmen. Die Lesekarten spielen nur dann einen Ton ab, wenn
   für genau diesen Text schon eine Aufnahme im Verzeichnis steht (`say`); sonst bleiben
   sie stumm (nie die Gerätestimme für Laute oder Silben).

   Ton der Texte: Erwachsene werden mit „Sie“ angesprochen, keine Diagnose-Aussagen,
   keine Wirkversprechen.
   Aufbau (alles reine Daten, kein Zustand):
     LT.lesenDaten.guide      acht Karten { id, title, intro?, paras?, steps?, rows? }
     LT.lesenDaten.limits     „Was die App nicht kann“ { title, items }
     LT.lesenDaten.ask        „Wann nachfragen?“ { title, intro, rows, outro }
     LT.lesenDaten.cards      Lesekarten { syllables, words } (Text klein/groß je nach Umschalter)
     LT.lesenDaten.treppe     „Flos Lese-Treppe für Ihr Kind“ { title, items: [[fett, text]] } (wo das Spiel steht, Hörprobe zuerst, Lese-Check, Tandem)
     LT.lesenDaten.STUFEN_INFO[stufe].lesekartenListe  Lesekarten je Stufe (AP6, spielintern und Elternbereich)
   ========================================================================== */
(function () {
  'use strict';
  window.LT = window.LT || {};

  const guide = [
    {
      id: 'verbinden',
      title: 'Mein Kind kennt Buchstaben, kann sie aber nicht verbinden',
      paras: [
        'Mit sechs Jahren Buchstaben zu kennen und noch nicht zu verbinden, ist häufig und meist eine Frage von Übung und Zeit. Das Verbinden ist ein eigener Schritt: Das Kind muss zwei Laute ohne Pause aneinanderhängen („mmmaaa“), bis eine Silbe entsteht.',
        'Was dabei hilft: kurz, ruhig und fast täglich üben, am besten mit dem Finger unter den Buchstaben und mit Ihrer Stimme als Vorbild. Wenn nur Zeit für eines ist: täglich fünf Minuten Silbenrutsche mit Karten (siehe Karte „Zehn Minuten am Tag“ und „Laute dehnen, Silbenrutsche“). Das lohnt mehr als zusätzliche Bildschirmzeit.',
        'Die Lesekarten weiter unten sind dafür gedacht: Das Kind liest laut, Sie hören zu. Ohne Wertung und ohne Punkte, zunächst ohne Ton.',
        'Schreiben Sie selbst gemachte Karten in GROSSBUCHSTABEN (Druckschrift). Ihr Kind geht noch nicht zur Schule und kennt nur Großbuchstaben; die App zeigt deshalb ebenfalls nur Großbuchstaben.',
      ],
    },
    {
      id: 'zehn-minuten',
      title: 'Zehn Minuten am Tag',
      intro: 'Ein möglicher Ablauf. Lieber fünf gute Minuten als fünfzehn mit Streit.',
      rows: [
        ['2 Min', 'Laute aufwärmen', 'Vier bis sechs Buchstabenkarten (selbst gemalt, Großbuchstaben in Druckschrift). Karte zeigen, das Kind summt den Laut. Schnell und fröhlich.'],
        ['4 Min', 'Silbenrutsche', 'Zwei Karten nebeneinander. Der Finger gleitet darunter, „mmmaaa“. Erst Sie, dann zusammen, dann das Kind. Karten tauschen: MA, MO, MI, LA, LO.'],
        ['2 Min', 'Ein Wort bauen', 'Aus den Silbenkarten: MA + MA, O + MA, LI + MO. Das Kind liest, Sie staunen.'],
        ['2 Min', 'Robotersprache', 'Sie sprechen gedehnt, das Kind errät: „Gib mir die Nnn-aaa-sss-e.“ Dann tauschen.'],
      ],
      paras: [
        'Zusätzlich, zu einer anderen Tageszeit: Vorlesen. Jeden Tag. Das Kind muss dabei nichts leisten.',
        'Zur Bildschirmzeit: Die deutsche Leitlinie empfiehlt für Kinder unter 6 Jahren höchstens 30 Minuten an einzelnen Tagen, für 6- bis 9-Jährige höchstens 30 bis 45 Minuten, möglichst gemeinsam mit einem Erwachsenen. Das Üben mit Karten und das Vorlesen zählen nicht dazu.',
      ],
    },
    {
      id: 'dehnen',
      title: 'Laute dehnen, Silbenrutsche',
      steps: [
        ['Laute dehnen.', 'Laute wie Kaugummi ziehen: „Wie lange kannst du mmm?“ Wichtig: ohne „e“ am Ende. Bei T, P und K gibt es nichts zu ziehen. Die kommen später, und zwar so: kurz ansetzen und gleich in den langen Selbstlaut gleiten („t-aaa“, dann „ta“).'],
        ['Silbenrutsche auf Papier.', 'Eine schräge Linie malen, oben der Mitlaut, unten der Selbstlaut. Ein Spielzeugauto fährt hinunter. Solange es fährt, klingt der erste Laut, unten kommt der zweite dazu.'],
        ['Arm-Rutsche.', 'Hand auf die Schulter: erster Laut. Die Hand gleitet zum Handgelenk: der zweite Laut kommt dazu. Dann schnell: die Silbe.'],
      ],
    },
    {
      id: 'roboter',
      title: 'Robotersprache und Silben-Hüpfen',
      steps: [
        ['Robotersprache (auch „Pilotsprache“).', 'Wörter gedehnt oder in Silben sprechen, das Kind setzt sie zusammen. Erst Silben („So-fa“), dann gedehnte Laute („Sss-ooo-fff-aaa“).'],
        ['Silben-Hüpfen.', 'Silbenkarten auf den Boden legen, das Kind hüpft und liest. Zwei Karten hintereinander ergeben ein Wort oder ein Quatschwort.'],
        ['Lautgebärden.', 'Wenn die Schule Handzeichen zu den Lauten benutzt, dieselben zu Hause verwenden. Keine eigenen dazu erfinden. Sie können beim Merken der Laute helfen. Ob sie auch beim Verbinden helfen, ist nicht untersucht.'],
      ],
    },
    {
      id: 'woerter',
      title: 'Wörter legen, Zettel, gemeinsames Lesen',
      steps: [
        ['Wörter legen.', 'Sie sagen ein Wort („Oma“), das Kind legt es aus Buchstabenkarten (Großbuchstaben) und liest es danach vor. Wörter selbst zu bauen hilft auch beim Lesen.'],
        ['Zettel im Alltag.', 'Kleine Zettel mit Wörtern, die das Kind schon kann, in Großbuchstaben: „MAMA“, „OMA“, „LIMO“ am Kühlschrank.'],
        ['Gemeinsames Lesen.', 'Sie lesen einen Satz, das Kind liest ein einzelnes Wort darin, das es schon schaffen kann. Später abwechselnd.'],
      ],
    },
    {
      id: 'fehler',
      title: 'So reagieren Sie auf Fehler',
      ordered: [
        'Drei Sekunden warten.',
        '„Lass uns rutschen“: Finger unter das Wort, den ersten Laut gemeinsam lang summen.',
        'Wenn es nicht klappt: selbst gedehnt vormachen, das Kind macht nach. Dann weiter.',
        'Kein „Das hatten wir doch schon“. Kein Raten statt Lesen („Was könnte es denn sein?“ mit Blick aufs Bild). Nach dem Lesen ist die Frage hilfreich: „Welches Wort kennst du, das so ähnlich klingt?“',
        'Loben, was das Kind getan hat: „Du hast die Laute zusammengezogen.“',
      ],
    },
    {
      id: 'aussprache',
      title: 'Zur Aussprache',
      paras: [
        'Sprechen Sie die Laute so, wie Sie zu Hause sprechen. Wie das S am Wortanfang klingt und wie deutlich sich d und t, b und p, g und k unterscheiden, hängt von der Region ab. Im Süden sind solche Verwechslungen meist Aussprache und kein Lesefehler.',
        'Die Stimme der App ist erzeugt. Einzelne Laute können unsauber klingen. Im Zweifel sind Sie als Vorbild besser.',
      ],
    },
    {
      id: 'schadet',
      title: 'Was eher schadet',
      list: [
        'Buchstabennamen beim Lesen („Em-A“) statt Lauten („mmmaaa“)',
        'Laute mit Pausen einzeln aufsagen lassen',
        'Lange Sitzungen und Üben bei Müdigkeit',
        'Vergleiche mit anderen Kindern',
        'Lesen als Bedingung für etwas Schönes',
      ],
    },
  ];

  const limits = {
    title: 'Was die App nicht kann',
    items: [
      ['Sie hört nicht zu.', 'Ob Ihr Kind laut und richtig liest, weiß nur der Mensch daneben. Aufgaben in der App zeigen, ob das Kind Schrift und Klang richtig zuordnet. Das ist ein guter Hinweis, aber kein Beweis für das Zusammenschleifen und keiner für flüssiges lautes Lesen.'],
      ['Sie stellt keine Diagnose.', 'Ob eine Lese-Rechtschreib-Störung, ein Hör- oder Sehproblem vorliegt, können nur Fachleute klären.'],
      ['Sie kennt das einzelne Kind nicht.', 'Kinder lernen das Verbinden in sehr unterschiedlichem Tempo. Zeitangaben auf dieser Seite sind grobe Richtwerte.'],
      ['Sie ersetzt weder Unterricht noch Förderung noch das Vorlesen.', ''],
      ['Sie hat keinen Wirksamkeitsnachweis.', 'Die Übungen orientieren sich an Forschungsergebnissen, einige Spiele werden noch überarbeitet.'],
      ['Die Stimme ist erzeugt.', 'Einzelne Laute können unsauber klingen. Im Zweifel sind Sie das bessere Vorbild.'],
    ],
  };

  const ask = {
    title: 'Wann nachfragen?',
    intro: [
      'Zuerst die Einordnung: Mit sechs Jahren Buchstaben zu kennen und noch nicht zu verbinden, ist häufig und meist eine Frage von Übung und Zeit. Eine Lese-Rechtschreib-Störung lässt sich so früh gar nicht feststellen. Aussagekräftig wird eine solche Untersuchung frühestens gegen Ende der 1. Klasse, meist in der 2. Klasse.',
      'Auch wenn eine Diagnose erst später möglich ist: Früh und regelmäßig üben lohnt sich. Abwarten ist keine gute Strategie.',
      'Es lohnt sich trotzdem, ein paar Dinge im Blick zu haben. Jedes einzelne ist harmlos erklärbar. Es sind Anlässe zum Nachfragen, keine Befunde.',
    ],
    head: ['Beobachtung', 'Wen fragen'],
    rows: [
      ['Das Kind fragt oft nach, hört bei Nebengeräuschen schlecht, verwechselt ähnlich klingende Wörter, hatte häufig Mittelohrentzündungen.', 'Kinderarztpraxis, Hörprüfung (HNO-Praxis, Pädaudiologie)'],
      ['Es geht sehr nah an Buch oder Bildschirm, kneift die Augen zusammen, reibt sie, klagt über Kopfweh beim Schauen.', 'Augenarztpraxis oder Sehschule (Orthoptik)'],
      ['Es spricht mehrere Laute noch nicht richtig, bildet auffällig kurze oder fehlerhafte Sätze, wird von Fremden schwer verstanden.', 'Kinderarztpraxis, Logopädie'],
      ['Reimen, Silben klatschen und den Anfangslaut heraushören gelingen auch nach einigen Wochen Üben kaum.', 'Lehrkraft; Kinderarztpraxis'],
      ['Eltern oder Geschwister hatten selbst große Mühe mit Lesen und Schreiben.', 'Kein Grund zur Sorge, aber ein Grund, früh und regelmäßig zu üben und die Lehrkraft zu informieren.'],
      ['Nach etwa sechs bis acht Wochen fast täglichen, ruhigen Übens gelingt das Verbinden von zwei Lauten immer noch nicht. (Im langsamen Tempo der App: nach etwa neun bis zwölf Wochen.)', 'Lehrkraft (Förderangebote der Schule, Beratungslehrkraft, Schulpsychologie), Kinderarztpraxis'],
      ['Das Kind weint, verweigert oder klagt über Bauchweh, sobald es ums Lesen geht.', 'Tempo herausnehmen, Pause von mehreren Tagen, mit der Lehrkraft sprechen.'],
    ],
    outro: 'In der Schule ist die Klassenlehrkraft die erste Ansprechperson. Sie sieht das Kind im Vergleich und kennt die Förderwege. Fragen Sie auch, nach welcher Methode und in welcher Reihenfolge die Klasse lernt, damit zu Hause nichts dagegen arbeitet.',
  };

  /* Lesekarten: text = Schreibweise „wie im Buch“ (Silben klein, Wörter mit großem Anfang);
     GROSS wird daraus berechnet (Standard: die Seite zeigt nur Großbuchstaben, solange settings.lesenSchrift nicht „auto“ ist). say = Text, der als Aufnahme vorliegt (tools/voice-check.js
     „ganz aufgenommen“); die Seite prüft das zusätzlich zur Laufzeit und spielt sonst nichts ab. */
  const cards = {
    syllables: ['ma', 'mo', 'mi', 'la', 'lo', 'li', 'sa', 'so', 'si'].map((t) => ({ kind: 'Silbe', text: t, say: t.charAt(0).toUpperCase() + t.slice(1) + '.' })),
    words: ['Mama', 'Oma', 'Lama', 'Limo', 'Sofa'].map((t) => ({ kind: 'Wort', text: t, say: t })),
  };

  /* „So findet Ihr Kind Flos Lese-Treppe“ (Meilenstein 1, Karte oben im Tab „Lesen lernen“): wo das Spiel steht, warum zuerst die Hörprobe,
     wo Lese-Check und Tandem liegen. Nur zum Lesen für Erwachsene (nichts davon wird gesprochen). */
  const treppe = {
    title: 'Flos Lese-Treppe für Ihr Kind',
    items: [
      ['Wo?', 'Im Buchstabenland, Kachel 🪜 „Flos Lese-Treppe“. Sie erscheint zusammen mit dem ABC-Entdecker (Flos Reise, Kapitel „Berge“) oder sofort mit Einstellungen → „Alles freischalten“.'],
      ['Zuerst die Hörprobe.', 'Allein mit Flo spielt die Lese-Treppe nur Laute und Silben, die Sie angehört und freigegeben haben (Karte „Hörprobe“ gleich darunter). Für die ersten vier Stufen genügen die ersten fünf Blöcke (102 Clips in zwei Durchgängen, etwa 50 Minuten; alle Stufen zusammen etwa 2,5 Stunden). „Weiter hören“ beginnt genau damit. Bis dahin sieht Ihr Kind einen Hinweis für Erwachsene.'],
      ['Wo beginnen?', 'Auf der Startkarte der Lese-Treppe stehen für Erwachsene der Lese-Check (drei bis fünf Minuten, am besten zu zweit) und die Lesekarten.'],
      ['Nur Großbuchstaben.', 'Ihr Kind geht noch nicht zur Schule und kennt Buchstaben in Druckschrift. Deshalb zeigt die Lese-Treppe bewusst nur GROSSBUCHSTABEN (MA, OMA, LAMA), in allen Stufen, im Lese-Check und auf den Lesekarten. Die Einstellung „Schrift: automatisch“ (später kleine Buchstaben wie in der Fibel) ist vorbereitet; Sie finden sie gleich unten in dieser Karte.'],
      ['Zu zweit.', 'Mit „Zu zweit“ liest Ihr Kind laut vor und Sie urteilen. Das geht auch ohne Hörprobe.'],
      ['Langsames Tempo.', 'Ihr Kind spielt täglich und geht noch nicht zur Schule. Deshalb steigt es langsam auf: Eine Stufe gilt erst nach mehreren Tagen mit sicherem Können UND nach einer Mindestzeit als geschafft (je nach Stufe ein bis zwei Wochen), neue Buchstaben kommen nur einer pro Tag dazu (und erst, wenn der vorige Buchstabe an einem späteren Tag wieder gekonnt wurde). Ihr Kind sieht davon nichts, es spielt einfach weiter. Bei täglichem Spielen dauern die ersten vier Stufen (bis zu den ersten kleinen Wörtern) im besten Fall etwa sechs bis sieben Wochen, mit mehr Wiederholungen etwa zwölf bis sechzehn Wochen. Wollen Sie schneller vorankommen, stellen Sie das Tempo gleich unten in dieser Karte auf „Normal“ (dann sind es im besten Fall ein bis zwei Wochen). Alle Zeitangaben sind grobe Richtwerte.'],
    ],
    /* Auswahlfeld „Tempo“ im Elternbereich (js/app.js lesenEinstellungen) und Hinweis, wenn nur noch die Mindestzeit fehlt (K.hinweise, art „tempoWartet“) */
    tempoHilfe: 'Langsam (Standard): Eine Stufe gilt erst nach fünf Tagen mit sicherem Können (in der ersten Stufe drei) und einer Mindestzeit von ein bis zwei Wochen als geschafft; neue Buchstaben kommen nur einer pro Tag dazu. So hat Ihr Kind Zeit zum Festigen, auch wenn es jeden Tag spielt. Normal: schneller, nach zwei Tagen mit sicherem Können, ohne Mindestzeit. Ihr Kind sieht von dieser Einstellung nichts. Bereits Erreichtes bleibt bei einem Wechsel erhalten.',
    tempoWartet: {
      eins: 'Ihr Kind hat für {stufe} schon genug Tage mit sicherem Können. Das langsame Tempo verlangt noch {n} Tag Zeit zum Festigen, dann steigt es auf, wenn es dann sicher spielt. Es spielt einfach weiter.',
      mehr: 'Ihr Kind hat für {stufe} schon genug Tage mit sicherem Können. Das langsame Tempo verlangt noch {n} Tage Zeit zum Festigen, dann steigt es auf, wenn es dann sicher spielt. Es spielt einfach weiter.',
    },
  };

  LT.lesenDaten = { guide, limits, ask, cards, treppe };
})();

/* ==========================================================================
   Lese-Treppe – Daten (AP1, Teil „Daten“)
   Quelle: docs/LESEN-LERNEN-KONZEPT.md, Abschnitt 4.3 (Graphem-Folge, Variante 2),
   4.4 (Stufen 0 bis 10 mit Podesten), 4.6 (Fehlerarten, Dialekt), 4.7 (Teilmengen T1/T2),
   4.8 (Coaching), 4.10 (Kriterien), 5.2 (vorhandene Aufnahmen), 6.4 (Stufenkennungen).

   REINE DATEN, kein Zustand, keine Oberfläche, kein Zufall. Lädt in der App und in Node
   (vm mit { window: { LT: {} } }, wie die anderen js/data-Dateien). Die Listen stehen unten
   kompakt als Text („Li-mo“, Silben mit Bindestrich) und werden beim Laden zu Objekten
   ausgebaut. Die Prüfregeln (Lint) gehören NICHT hierher (tests/lib/lesetreppe-regeln.js).

   Namensraum: LT.lesenDaten (die Texte des Sofortpakets bleiben unverändert).

   ---- Überblick der neuen Felder -------------------------------------------------------
   version, stand
   STUFEN            ['1','2','3','4a','4b','5a','5b','6','7a','7b','8a','8b','9','10'] (feste Reihenfolge)
   STUFEN_INFO[id]   { sichtbar, name, podest, gruppen[], struktur[], antworten, maxBuchstaben,
                       uebungen[], pruef[], lese[], schritte[], neu{…} }
   GRUPPEN           [{ id:'G1'…'G9', name, grapheme[], schritte?, reise, … }]
   GRAPHEME          { 'm': { gruppe, art, dehnbar, reise, ab, gross, klein, … }, … }
   laute             Stufe 1: [{ key:'g:m', graphem, gross, klein, … }]
   silben            [{ key:'s:ma', text, grapheme[], struktur, stufe (Heimatstufe, jede Silbe genau einmal), kern?, echt?, quatsch?, nurTandem }]
   woerter           [{ key:'w:limo', text, silben[], grapheme[][], struktur, betonung (0-basiert, Index der betonten Silbe), name,
                        art ('bild'|'name'|'funktion'), bild, quelle, stufe, ue9 (eigenes Bild, kein Mehrzahlbild: als Ü9-Ziel/Ablenker zulässig),
                        spaet? (schweres Wort: zwei Mitlaute an der Silbengrenze, steht zuletzt im Podest und nie in T1/T2),
                        grundwort, nurTandem, … }]
   quatschwoerter    [{ key:'q:lumo', text, silben[], grapheme[][], struktur, stufe, nurTandem }]
   blitz             [{ key:'w:ist', text, … }]  (Stufe 9)
   saetze            [{ key:'z:1', nr, text, woerter[], familie, … }]
   satzwoerter       [{ text, art, silben[] }]  (Verben, Eigenschaftswörter, Namen, die nur in Sätzen vorkommen)
   quatschsaetze     Stufe 10, Übung ohne Wertung
   bild1b            Stufe 1b (Laut-Roboter): Wörter mit Bild und gedehntem Clip
   teilmengen[id]    { T1: [key…], T2: [key…] }  (Stufenteilung 4.7)
   ABLENKER          Regeln für Ablenker (Arten, Anzahl, Verbote, Dialekt-Paare, Verwechslungspaare)
   FEHLERARTEN       V K D E A T R S mit Elternhinweis (4.6)
   COACHING          Sätze für das Tandem (4.8), je mit Auswahl nach Stufe/Art
   SCHWELLEN         alle Startwerte aus 4.1 Nr. 10 (eine Stelle, nach AP-P anzupassen)
   LESECHECK         Material und Startstufen-Tabelle der Stufe 0
   SPERRLISTE        verbotene Quatschwörter und Klang-Normalisierung
   audio[key]        Aufnahme-Schlüssel je Item: { l|n|g|t: { 'Text': 1|0 } } (1 = im Verzeichnis, nur lesend geprüft)
   bildVorschlaege   Wörter, die lauttreu sind, aber im Bildwortschatz fehlen (für AP7), NICHT in woerter
   helfer            reine Funktionen: zerlege, struktur, stufeIndex, material, item
   ========================================================================== */
(function () {
  'use strict';
  window.LT = window.LT || {};
  const D = window.LT.lesenDaten = window.LT.lesenDaten || {};

  D.version = 1;
  D.stand = '2026-12';

  /* ------------------------------------------------------------------
     4.2 / 6.4: Stufen in fester Reihenfolge. Das Hör-Podest 1b steht NICHT hier (ohne Wertung).
     ------------------------------------------------------------------ */
  const STUFEN = ['1', '2', '3', '4a', '4b', '5a', '5b', '6', '7a', '7b', '8a', '8b', '9', '10'];
  D.STUFEN = STUFEN;

  /* ------------------------------------------------------------------
     4.3 Graphem-Gruppen G1 bis G9 (Variante 2 aus Anhang A: G2 = s i e u, G3 = n).
     reise = Nummer des Buchstaben-Pakets der Reise, in dem der Buchstabe dran ist (null = in keinem Paket).
     ------------------------------------------------------------------ */
  const GRUPPEN = [
    { id: 'G1', name: 'm a l o', grapheme: ['m', 'a', 'l', 'o'], stufe: '1', reise: { m: 1, a: 1, l: 1, o: 1 },
      grund: 'Zwei Dauerlaute, zwei gut unterscheidbare Selbstlaute.' },
    { id: 'G2', name: 's i e u', grapheme: ['s', 'i', 'e', 'u'], stufe: '3', reise: { s: 2, i: 2, e: 2, u: 2 },
      schritte: [['s', 'i'], ['e', 'u']],
      grund: 'In zwei Schritten (höchstens zwei neue Elemente je Sitzung). e zunächst nur betont (E-mu, Le-na).' },
    { id: 'G3', name: 'n', grapheme: ['n'], stufe: '4a', reise: { n: 3 },
      grund: 'Bewusst nach m und getrennt davon (Verwechslung m/n).' },
    { id: 'G4', name: 'r f w', grapheme: ['r', 'f', 'w'], stufe: '5a', reise: { r: 3, f: 4, w: 4 },
      grund: 'Dauerlaute. r nur am Silbenanfang vor Selbstlaut (Ro-se), nie am Ende (Tor klingt wie „Toa“).' },
    { id: 'G5', name: 'leises e am Wortende', grapheme: [], stufe: '5b', reise: {}, klang: 'schwa',
      grund: 'Kein neuer Buchstabe, aber ein neuer Klang (Na-se, Ro-se). Eigener Schritt (Stufe 5b).' },
    { id: 'G6', name: 't h p k', grapheme: ['t', 'h', 'p', 'k'], stufe: '7a', reise: { t: 3, h: 3, p: 4, k: 4 },
      grund: 'Stopp-Laute und Hauchlaut, immer mit Selbstlaut verbunden (Teilverbindung „t-aaa“).' },
    { id: 'G7', name: 'd g b', grapheme: ['d', 'g', 'b'], stufe: '7b', reise: { d: 4, g: null, b: null },
      reihenfolge: ['d', 'g', 'b'],
      grund: 'Stopp-Laute, getrennt eingeführt: d, dann g, zuletzt b (b/d-Verwechslung). Nur am Silbenanfang. g und b stehen in keinem Reise-Paket.' },
    { id: 'G8', name: 'ei au sch ie ch eu', grapheme: ['ei', 'au', 'sch', 'ie', 'ch', 'eu'], stufe: '8a', reise: {},
      schritte: [['ei', 'au'], ['sch', 'eu'], ['ch', 'ie']],
      grund: 'Je eine Einheit (eine Karte). ei und ie nicht in derselben Woche: darum ei im ersten, ie im letzten Schritt.' },
    { id: 'G9', name: 'Ausbau', grapheme: ['z', 'j', 'ä', 'ö', 'ü', 'ß', 'v', 'pf'], stufe: '9', reise: {},
      zusatz: ['st/sp am Anfang', 'Doppelmitlaute', '-er/-en/-el'],
      grund: 'Ausbau, Reihenfolge nach Fibel der Schule (E5). Kommt nach und nach in Stufe 9.' },
  ];
  D.GRUPPEN = GRUPPEN;

  const DEHNBAR = { m: 1, l: 1, s: 1, n: 1, f: 1, w: 1, r: 1, sch: 1, ch: 1 };
  const VOKALE = ['a', 'e', 'i', 'o', 'u', 'ä', 'ö', 'ü', 'ei', 'au', 'eu', 'ie'];
  const GRAPHEME = {};
  GRUPPEN.forEach((g) => {
    g.grapheme.forEach((x) => {
      const vok = VOKALE.indexOf(x) >= 0;
      const team = ['ei', 'au', 'sch', 'ie', 'ch', 'eu', 'pf'].indexOf(x) >= 0;
      GRAPHEME[x] = {
        gruppe: g.id,
        art: team ? 'team' : vok ? 'vokal' : DEHNBAR[x] ? 'dauer' : x === 'h' ? 'hauch' : ['t', 'p', 'k', 'd', 'g', 'b'].indexOf(x) >= 0 ? 'stopp' : 'sonst',
        dehnbar: !!DEHNBAR[x] || vok,
        reise: g.reise[x] === undefined ? null : g.reise[x],
        ab: g.stufe,
        gross: x.charAt(0).toUpperCase() + x.slice(1),
        klein: x,
      };
    });
  });
  GRAPHEME.ß.gross = 'ß'; // kein Großbuchstabe in der Schule
  GRAPHEME.e.hinweis = 'zunächst nur betont (E-mu, Le-na); leises e am Wortende ist G5';
  GRAPHEME.r.hinweis = 'nur am Silbenanfang vor Selbstlaut, nie nach Selbstlaut in derselben Silbe';
  D.GRAPHEME = GRAPHEME;
  // höchste Gruppe, die bis zu einer Stufe (einschließlich) eingeführt ist
  const BIS_GRUPPE = { '1': 1, '2': 1, '3': 2, '4a': 3, '4b': 3, '5a': 4, '5b': 5, '6': 5, '7a': 6, '7b': 7, '8a': 8, '8b': 8, '9': 9, '10': 9 };
  const erlaubteGrapheme = (stufe) => {
    const out = [];
    for (let i = 0; i < BIS_GRUPPE[stufe]; i++) GRUPPEN[i].grapheme.forEach((x) => out.push(x));
    return out;
  };

  /* ------------------------------------------------------------------
     4.4 Stufen: Ziel, Übungsformen (Ü1..Ü11, T), Prüfaufgaben, Antwortzahl, Längen (4.10 Nr. 3/4)
     ------------------------------------------------------------------ */
  const STUFEN_INFO = {
    '1':  { sichtbar: 1, name: 'Laute statt Namen', podest: false, gruppen: ['G1'], struktur: [], antworten: 3, maxBuchstaben: 1,
            uebungen: ['U1', 'U2', 'U10'], pruef: ['U2'], lese: [], schrift: 'beide', materialArt: 'laute',
            ziel: 'Zu M A L O und m a l o sofort den gedehnten Laut sagen, ohne angehängtes „e“.' },
    '2':  { sichtbar: 2, name: 'Hör-Rutsche mit Schrift', podest: false, gruppen: ['G1'], struktur: ['KV'], antworten: 3, maxBuchstaben: 2,
            uebungen: ['U3', 'U4'], pruef: ['U4'], lese: [], schrift: 'auto', materialArt: 'silben',
            ziel: 'Aus zwei gedehnten Lauten die Silbe heraushören und mitsprechen; die Schrift ist sichtbar.' },
    '3':  { sichtbar: 3, name: 'Silben-Rutsche: selbst verbinden', podest: false, gruppen: ['G1', 'G2'], struktur: ['KV'], antworten: 3, maxBuchstaben: 2,
            uebungen: ['U11', 'U3', 'U10', 'U5', 'U6', 'T'], pruef: ['U5', 'U6'], lese: ['U5'], schrift: 'auto', materialArt: 'silben',
            kernsatz: ['ma', 'mo', 'la', 'lo', 'sa', 'so', 'si', 'mi', 'li'],
            ziel: 'Eine geschriebene Silbe aus Dauerlaut und Selbstlaut selbst und laut verbinden.' },
    '4a': { sichtbar: 4, name: 'Zaubersilben', podest: 'a', gruppen: ['G1', 'G2', 'G3'], struktur: ['KV'], antworten: 3, maxBuchstaben: 2,
            uebungen: ['U5', 'U6', 'U10', 'U7', 'T'], pruef: ['U5', 'U6'], lese: ['U5'], schrift: 'auto', materialArt: 'silben',
            ziel: 'Jede Silbe aus m, l, s, n und a, o, i, e, u erlesen, auch unbekannte (Zaubersilben).' },
    '4b': { sichtbar: 4, name: 'Umgekehrte Silben', podest: 'b', gruppen: ['G1', 'G2', 'G3'], struktur: ['KV', 'VK'], antworten: 3, maxBuchstaben: 2,
            uebungen: ['U5', 'U6', 'U10', 'T'], pruef: ['U5', 'U6'], lese: ['U5'], schrift: 'auto', materialArt: 'silben',
            hinweis: 'U3 mit VK und die Hilfe-Stufe H3 gibt es erst mit AP10 (keine gedehnte VK-Verbindung als Clip); bis dahin nur im Tandem.',
            ziel: 'am im um von ma mi mu unterscheiden: die Leserichtung entscheidet.' },
    '5a': { sichtbar: 5, name: 'Zwei Silben werden ein Wort', podest: 'a', gruppen: ['G1', 'G2', 'G3', 'G4'], struktur: ['KV-KV', 'V-KV', 'KV-KV-KV'], antworten: 3, maxBuchstaben: 6,
            uebungen: ['U8', 'U9', 'U6', 'U10', 'T'], pruef: ['U9', 'U6'], lese: ['U9'], schrift: 'buch', materialArt: 'woerter',
            ziel: 'Zwei erlesene Silben zu einem bekannten Wort verbinden und verstehen (volle Selbstlaute).' },
    '5b': { sichtbar: 5, name: 'Leises e am Ende', podest: 'b', gruppen: ['G1', 'G2', 'G3', 'G4', 'G5'], struktur: ['KV-KV', 'V-KV', 'KV-KV-KV'], antworten: 3, maxBuchstaben: 6,
            uebungen: ['U8', 'U9', 'U6', 'U10', 'T'], pruef: ['U9', 'U6'], lese: ['U9'], schrift: 'buch', materialArt: 'woerter',
            ziel: 'Wörter mit leisem e am Ende (Na-se, Ro-se) erlesen.' },
    '6':  { sichtbar: 6, name: 'Der Laut am Ende', podest: false, gruppen: ['G1', 'G2', 'G3', 'G4', 'G5'], struktur: ['KVK', 'VK', 'KV-KVK', 'KV-KV-KVK', 'KV-KV'], antworten: 4, maxBuchstaben: 7,
            uebungen: ['U8', 'U5', 'U9', 'U10', 'T'], pruef: ['U5', 'U9'], lese: ['U5', 'U9'], schrift: 'buch', materialArt: 'woerter',
            ziel: 'Einen Schlusslaut anhängen, ohne die Silbe zu verlieren (schrittweises Anhängen).' },
    '7a': { sichtbar: 7, name: 'Stopp-Laute: t h p k', podest: 'a', gruppen: ['G1', 'G2', 'G3', 'G4', 'G5', 'G6'], struktur: ['KV', 'KVK', 'VK', 'KV-KV', 'KV-KVK', 'KVK-KV', 'KV-KV-KV'], antworten: 4, maxBuchstaben: 7,
            uebungen: ['U5', 'U9', 'U6', 'U7', 'U10', 'T'], pruef: ['U5', 'U9', 'U6'], lese: ['U5', 'U9'], schrift: 'buch', materialArt: 'silben+woerter',
            technik: 'Stopp-Laut kurz ansetzen, sofort in den gedehnten Selbstlaut gleiten („t-aaa“ wird „ta“); zwei Karten, Teilverbindung.',
            ziel: 'Silben und Wörter mit t, h, p, k lesen.' },
    '7b': { sichtbar: 7, name: 'Stopp-Laute: d g b', podest: 'b', gruppen: ['G1', 'G2', 'G3', 'G4', 'G5', 'G6', 'G7'], struktur: ['KV', 'KVK', 'VK', 'KV-KV', 'KV-KVK', 'KVK-KV', 'KV-KV-KV'], antworten: 4, maxBuchstaben: 7,
            uebungen: ['U5', 'U9', 'U6', 'U7', 'U10', 'T'], pruef: ['U5', 'U9', 'U6'], lese: ['U5', 'U9'], schrift: 'buch', materialArt: 'silben+woerter',
            technik: 'wie 7a; Reihenfolge der Einführung d, dann g, zuletzt b; nur am Silbenanfang.',
            ziel: 'Silben und Wörter mit d, g, b lesen.' },
    '8a': { sichtbar: 8, name: 'Buchstaben-Teams', podest: 'a', gruppen: ['G1', 'G2', 'G3', 'G4', 'G5', 'G6', 'G7', 'G8'], struktur: ['KV', 'KVK', 'VK', 'KV-KV', 'KV-KVK', 'KVK-KV', 'KV-KV-KV'], antworten: 4, maxBuchstaben: 8,
            uebungen: ['U5', 'U9', 'U6', 'T'], pruef: ['U5', 'U9', 'U6'], lese: ['U5', 'U9'], schrift: 'buch', materialArt: 'woerter',
            ziel: 'ei au sch ie ch eu als eine Einheit lesen (eine Karte mit Rahmen).' },
    '8b': { sichtbar: 8, name: 'Enge Nachbarn', podest: 'b', gruppen: ['G1', 'G2', 'G3', 'G4', 'G5', 'G6', 'G7', 'G8'], struktur: ['KKV', 'KKVK', 'KVKK', 'KKV-KV', 'KV-KKV', 'KKV-KV-KV'], antworten: 4, maxBuchstaben: 8,
            uebungen: ['U5', 'U9', 'U6', 'T'], pruef: ['U5', 'U9', 'U6'], lese: ['U5', 'U9'], schrift: 'buch', materialArt: 'woerter',
            ziel: 'Zwei Mitlaute hintereinander verbinden (der erste wird gedehnt in den zweiten gezogen).' },
    '9':  { sichtbar: 9, name: 'Flüssig werden', podest: false, gruppen: ['G1', 'G2', 'G3', 'G4', 'G5', 'G6', 'G7', 'G8', 'G9'], struktur: [], antworten: 4, maxBuchstaben: null,
            uebungen: ['U9', 'T'], pruef: ['U9'], lese: ['U9'], schrift: 'buch', materialArt: 'woerter+blitz',
            ziel: 'Bekannte Wörter ohne hörbares Dehnen lesen; häufige kleine Wörter sofort erkennen.' },
    '10': { sichtbar: 10, name: 'Mini-Sätze', podest: false, gruppen: ['G1', 'G2', 'G3', 'G4', 'G5', 'G6', 'G7', 'G8', 'G9'], struktur: [], antworten: 4, maxBuchstaben: null,
            uebungen: ['SB', 'T'], pruef: ['SB', 'T'], lese: ['SB'], schrift: 'buch', materialArt: 'saetze',
            ziel: 'Sätze aus zwei bis fünf Wörtern lesen und verstehen (vier Bilder, die sich in einem Satzteil unterscheiden).' },
  };
  STUFEN.forEach((id) => { STUFEN_INFO[id].id = id; STUFEN_INFO[id].erlaubt = erlaubteGrapheme(id); });
  D.STUFEN_INFO = STUFEN_INFO;

  /* Hör-Podest 1b (ohne Wertung, nicht in STUFEN) */
  D.PODEST_1B = { id: '1b', name: 'Laut-Roboter', uebung: 'U11', inStufen: ['1', '2', '3'], aufgabenJeSitzung: [2, 3], wertung: false };

  /* ------------------------------------------------------------------
     Hilfsfunktionen (rein)
     ------------------------------------------------------------------ */
  const TEAMS = ['sch', 'ch', 'ei', 'au', 'eu', 'ie', 'pf'];
  /** Silbe oder Wort (ohne Bindestrich) in Grapheme zerlegen: 'schu' → ['sch','u'] */
  function zerlege(text) {
    const s = String(text).toLowerCase();
    const out = [];
    let i = 0;
    while (i < s.length) {
      const t = TEAMS.find((x) => s.startsWith(x, i));
      if (t) { out.push(t); i += t.length; } else { out.push(s.charAt(i)); i += 1; }
    }
    return out;
  }
  const istVokal = (g) => VOKALE.indexOf(g) >= 0;
  /** 'ma' → 'KV', 'schaf' → 'KVK' */
  const strukturSilbe = (silbe) => zerlege(silbe).map((g) => (istVokal(g) ? 'V' : 'K')).join('');
  const cap = (t) => t.charAt(0).toUpperCase() + t.slice(1);

  /* ------------------------------------------------------------------
     Bildwortschatz: Wort → [Emoji, Quelle in der App]. Wird beim Erzeugen aus den vorhandenen
     Spielen gezogen (lexikon, Hörkönig, Silben-Lesen, Erstes Lesen …), nie neu erfunden.
     ------------------------------------------------------------------ */
  const BILDER = {
    "Wal": ["🐳","lexikon"],
    "Mais": ["🌽","lexikon"],
    "Ananas": ["🍍","lexikon"],
    "Oma": ["👵","silbenlesen"],
    "Lama": ["🦙","hoerkoenig"],
    "Sofa": ["🛋️","hoerkoenig"],
    "Limo": ["🥤","silbenlesen"],
    "Ufo": ["🛸","erstes-lesen"],
    "Mama": ["👩","silbenlesen"],
    "Mofa": ["🛵","silbenlesen"],
    "Nase": ["👃","hoerkoenig"],
    "Rose": ["🌹","lexikon"],
    "Papa": ["👨","silbenlesen"],
    "Opa": ["👴","silbenlesen"],
    "Tomate": ["🍅","lexikon"],
    "Hase": ["🐰","lexikon"],
    "Hose": ["👖","lexikon"],
    "Hut": ["🎩","lexikon"],
    "Kamel": ["🐫","lexikon"],
    "Lupe": ["🔍","hoerkoenig"],
    "Kanu": ["🛶","lexikon"],
    "Kiwi": ["🥝","lexikon"],
    "Rakete": ["🚀","lexikon"],
    "Salat": ["🥬","lexikon"],
    "Pirat": ["🏴‍☠️","hoerkoenig"],
    "Kuli": ["🖊️","silbenlesen"],
    "Ente": ["🦆","lexikon"],
    "Wolke": ["☁️","lexikon"],
    "Palme": ["🌴","silbenlesen"],
    "Tulpe": ["🌷","lexikon"],
    "Maske": ["🎭","silbenlesen"],
    "Kaktus": ["🌵","lexikon"],
    "Dose": ["🥫","silbenlesen"],
    "Dino": ["🦕","lexikon"],
    "Banane": ["🍌","lexikon"],
    "Bus": ["🚌","lexikon"],
    "Panda": ["🐼","lexikon"],
    "Eis": ["🍦","lexikon"],
    "Reis": ["🍚","hoerkoenig"],
    "Bein": ["🦵","hoerkoenig"],
    "Seife": ["🧼","lexikon"],
    "Maus": ["🐭","lexikon"],
    "Haus": ["🏠","lexikon"],
    "Auto": ["🚗","lexikon"],
    "Auge": ["👁️","erstes-lesen"],
    "Raupe": ["🐛","lexikon"],
    "Taube": ["🕊️","sprache1"],
    "Baum": ["🌳","lexikon"],
    "Schaf": ["🐑","lexikon"],
    "Schal": ["🧣","lexikon"],
    "Schule": ["🏫","silbenlesen"],
    "Fisch": ["🐟","lexikon"],
    "Tasche": ["👜","silbenlesen"],
    "Schere": ["✂️","lexikon"],
    "Biene": ["🐝","lexikon"],
    "Buch": ["📖","lexikon"],
    "Eule": ["🦉","lexikon"],
    "Euro": ["💶","sprache1"],
    "Blume": ["🌸","hoerkoenig"],
    "Brot": ["🍞","lexikon"],
    "Brief": ["✉️","lexikon"],
    "Krake": ["🐙","lexikon"],
    "Kran": ["🏗️","hoerkoenig"],
    "Krone": ["👑","lexikon"],
    "Traube": ["🍇","lexikon"],
    "Drache": ["🐉","areas"],
    "Flasche": ["🍾","silbenlesen"],
    "Frosch": ["🐸","lexikon"],
    "Wolf": ["🐺","lexikon"],
    "Fleisch": ["🍖","welt"],
    "Milch": ["🥛","lexikon"],
    "Saft": ["🧃","lexikon"],
    "Keks": ["🍪","lexikon"],
    "Frau": ["👩","reime"],
    "Krokodil": ["🐊","lexikon"],
    "Mikrofon": ["🎤","lexikon"],
    "Zebra": ["🦓","lexikon"],
    "Zelt": ["⛺","hoerkoenig"],
    "Ziege": ["🐐","lexikon"],
    "Zitrone": ["🍋","lexikon"],
    "Zwiebel": ["🧅","lexikon"],
    "Jacke": ["🧥","lexikon"],
    "Käse": ["🧀","lexikon"],
    "Löwe": ["🦁","lexikon"],
    "Küken": ["🐥","lexikon"],
    "Fuß": ["🦶","sprache1"],
    "Vogel": ["🐦","sprache1"],
    "Pfau": ["🦚","sprache1"],
    "Stift": ["✏️","lexikon"],
    "Spinne": ["🕷️","lexikon"],
    "Sonne": ["☀️","lexikon"],
    "Ball": ["⚽","lexikon"],
    "Affe": ["🐵","lexikon"],
    "Tasse": ["☕","hoerkoenig"],
    "Brille": ["👓","lexikon"],
    "Hammer": ["🔨","lexikon"],
    "Katze": ["🐱","lexikon"],
    "Schnecke": ["🐌","lexikon"],
    "Wecker": ["⏰","lexikon"],
    "Roboter": ["🤖","lexikon"],
    "Tiger": ["🐯","lexikon"],
    "Esel": ["🫏","erstes-lesen"],
    "Igel": ["🦔","lexikon"],
    "Löffel": ["🥄","lexikon"],
    "Regen": ["🌧️","welt"],
    "Besen": ["🧹","lexikon"],
    "Mond": ["🌙","lexikon"],
  };

  /* ------------------------------------------------------------------
     Material: kompakte Listen. Wort: Silben-Bindestrich / Art / Betonung / Grundwort.
       Art: b = Bildwort (Pflicht: Eintrag in BILDER), n = Vorname, f = kleines Funktionswort
       Betonung: Index der betonten Silbe (Standard 0)
       Grundwort: Mehrzahl, die das Bild des Grundworts teilt („O-mas“ → Oma)
     ------------------------------------------------------------------ */
  const WOERTER_QUELLE = {
    // 5a: volle Selbstlaute, KV-KV (G1 bis G4). Bildwörter zuerst: Namen haben kein Bild (nur Tandem, Ü8, Ü5).
    '5a': 'Ma-ma La-ma O-ma So-fa U-fo Li-mo Mo-fa'
      + ' Ma-ra/n Lu-na/n Sa-ra/n Mi-mi/n U-li/n Lo-la/n Li-sa/n Mo-na/n Le-na/n No-ra/n Ro-sa/n Mi-la/n Ni-na/n Ni-no/n Li-lo/n Mo-mo/n A-li/n'
      + ' Si-na/n Le-ni/n Fi-fi/n I-na/n Su-si/n Sa-mi/n Ro-mi/n',
    // 5b: leises e am Wortende (G5)
    '5b': 'Na-se Ro-se Wa-le/b/0/Wal Ne-le/n O-le/n U-we/n Le-ne/n Lo-re/n Li-se/n Fi-ne/n Mi-ne/n Li-ne/n',
    // 6: der Laut am Ende (KVK, KV-KVK). Mehrzahlformen teilen das Bild des Grundworts.
    '6': 'Wal A-na-nas/b/0 O-mas/b/0/Oma La-mas/b/0/Lama So-fas/b/0/Sofa Li-mos/b/0/Limo U-fos/b/0/Ufo Ma-mas/b/0/Mama'
      + ' E-mil/n Ro-man/n Sa-lim/n O-laf/n Li-nus/n Ru-fus/n A-lan/n A-nis/n E-lif/n Ma-lin/n'
      + ' wo/f im/f am/f um/f an/f in/f es/f nun/f mal/f was/f man/f so/f',
    // 7a: t h p k (G6)
    '7a': 'Pa-pa O-pa To-ma-te/b/1 Ha-se Ho-se Hut Ka-mel/b/1 Lu-pe Ka-nu Ki-wi Ra-ke-te/b/1 Sa-lat/b/1 Pi-rat/b/1'
      + ' Ku-li En-te Wol-ke Pal-me Tul-pe Mas-ke Kak-tus'
      + ' Tom/n Tim/n Ti-na/n Ka-ti/n To-ni/n Ki-ra/n U-te/n',
    // 7b: d g b (G7)
    '7b': 'Do-se Di-no Ba-na-ne/b/1 Bus Pan-da'
      + ' Ga-bi/n Bi-bi/n I-da/n U-do/n Do-ra/n Da-na/n Bo-ris/n Ben/n E-di/n',
    // 8a: Buchstaben-Teams (G8). Funktionswörter nur dort, wo ein Team sonst zu wenige Beispiele hätte.
    '8a': 'Eis Reis Bein Sei-fe Maus Haus Au-to Au-ge Rau-pe Tau-be Baum'
      + ' Schaf Schal Schu-le Fisch Ta-sche Sche-re Bie-ne Lie-se/n die/f sie/f wie/f nie/f'
      + ' Buch ich/f auch/f nach/f mich/f dich/f sich/f Eu-le Eu-ro neu/f neun/f heu-te/f',
    // 8b: enge Nachbarn (Häufungen aus höchstens zwei Mitlauten)
    '8b': 'Blu-me Brot Brief Kra-ke Kran Kro-ne Trau-be Dra-che Fla-sche Frosch Wolf Fleisch Milch Saft Keks Frau'
      + ' Kro-ko-dil/b/2 Mi-kro-fon/b/2',
  };

  // Stufe 9: Ausbau G9, nach Untergruppen (Wörter mit Bild; Schreibweise wie im Buch)
  const G9_QUELLE = {
    z: 'Ze-bra Zelt Zie-ge Zi-tro-ne/b/1 Zwie-bel/b/0',
    j: 'Ja-cke',
    umlaut: 'Kä-se Lö-we Kü-ken',
    ss: 'Fuß',
    v: 'Vo-gel',
    pf: 'Pfau',
    stsp: 'Stift Spin-ne',
    doppel: 'Son-ne Ball Af-fe Tas-se Bril-le Ham-mer Kat-ze Schne-cke We-cker',
    endung: 'Ro-bo-ter/b/1 Ti-ger E-sel I-gel Löf-fel/b/0 Re-gen Be-sen',
  };

  /* Silben (Text klein). Hinter dem Stern: echtes kleines Wort. „kern“ = die im Konzept (4.4) genannte Lehrreihenfolge. */
  const SILBEN_QUELLE = {
    '2': 'ma mo la lo',
    '3': 'sa so* si mi li me mu le lu se su',                        // plus die vier aus Stufe 2
    '4a': 'na* no ni ne nu*',                                         // plus die 15 aus 2/3 = alle 20 KV
    '4b': 'am* an* im* in* um* es* en em el  al as ol om os on il is ul us un', // 9 vorhanden | 11 neu (AP10)
    '7a': 'ta to ti tu te ha ho hu hi he pa po pi pu pe ka ko ki ku ke',
    '7b': 'da do di du de ga go gi gu ge ba bo bi bu be',
  };
  const SILBEN_KERN = {
    '3': ['ma', 'mo', 'la', 'lo', 'sa', 'so', 'si', 'mi', 'li'],
    '7a': ['ta', 'to', 'ti', 'tu', 'te', 'ha', 'ho', 'hu', 'pa', 'po', 'pi', 'ka', 'ko', 'ki'],
    '7b': ['da', 'do', 'di', 'ga', 'go', 'ba', 'bo'],
  };
  // Stufe 3 in drei Schritten (4.3: höchstens zwei neue Elemente je Sitzung)
  const SCHRITTE_3 = [['ma', 'mo', 'la', 'lo'], ['sa', 'so', 'si', 'mi', 'li'], ['me', 'mu', 'le', 'lu', 'se', 'su']];

  /* Quatschwörter (keine echten Wörter, aussprechbar, nicht auf der Sperrliste) */
  const QUATSCH_QUELLE = {
    '5a': 'lu-mo ni-sa su-lo mo-lu fe-lu ra-su we-la fu-mo le-nu nu-fa mu-lo si-lu wa-fo ri-lu se-fa',
    '5b': 'lu-me ni-se su-le lu-fe fe-ne ra-fe wi-le mi-le',
    '6': 'lim sul nif mif fes ras wul rof sen lof nef fum wus nol',
    '7a': 'ta-pu ki-to hu-pa pa-ta ko-pu hi-ta pu-ko to-ki pe-lu ha-mo tu-mi',
    '7b': 'do-la ga-bo bi-mu du-gi ba-do bi-la du-mo bu-gi di-gu',
    '8a': 'schi-lo lau-mo fei-sa rau-si schu-fa ma-schu leu-na wei-su',
    '8b': 'brol klum trof klef plos blif fral frul trul',
  };

  /* Blitzwörter (Stufe 9): häufige kleine Wörter, die das Kind sofort erkennen soll (nicht alle lauttreu) */
  const BLITZ_QUELLE = 'ich du er sie es wir ist und der die das ein eine im am an in auf mit nicht ja nein wo was wie so da bin hat';

  /* Wörter, die nur in Sätzen vorkommen (Stufe 10): Verben, Eigenschaftswörter, Namen. Alle lauttreu nach 4.10 Nr. 1/2. */
  const SATZWOERTER_QUELLE = {
    verb: 'malt ruft hat lacht macht kocht liest baut sucht holt weint kauft schaut hilft tut',
    adj: 'rot blau lila bunt klein neu alt kalt heiß laut leise weich fein gut',
    name: 'Le-a',
    funktion: 'dem bei aus um',
  };

  /* Sätze (Stufe 10). Je Familie vier Sätze, die sich in genau einem Satzteil unterscheiden
     (für die Satz-Bild-Aufgabe mit vier Bildern): rahmen = Emoji des festen Teils, alt = [Wort(e), Emoji]. */
  const FAMILIEN = [
    { id: 'malt', satz: 'Oma malt eine {}.', rahmen: '👵🖌️', alt: [['Rose', '🌹'], ['Blume', '🌸'], ['Wolke', '☁️'], ['Tulpe', '🌷']] },
    { id: 'kauft', satz: 'Mama kauft {}.', rahmen: '👩🛒', alt: [['Brot', '🍞'], ['Milch', '🥛'], ['Saft', '🧃'], ['Eis', '🍦']] },
    { id: 'farbe', satz: 'Das Auto ist {}.', rahmen: '🚗', alt: [['rot', '🔴'], ['blau', '🔵'], ['lila', '🟣'], ['bunt', '🌈']] },
    { id: 'kocht', satz: 'Papa kocht {}.', rahmen: '👨🍳', alt: [['Reis', '🍚'], ['Fisch', '🐟'], ['Fleisch', '🍖'], ['Milch', '🥛']] },
    { id: 'hat', satz: 'Uli hat ein {}.', rahmen: '🧒', alt: [['Auto', '🚗'], ['Buch', '📖'], ['Eis', '🍦'], ['Sofa', '🛋️']] },
    { id: 'hase', satz: 'Der Hase ist {}.', rahmen: '🐰', alt: [['im Haus', '🏠'], ['im Auto', '🚗'], ['im Kanu', '🛶'], ['am Baum', '🌳']] },
    { id: 'wo', satz: 'Wo ist das {}?', rahmen: '❓', alt: [['Lama', '🦙'], ['Schaf', '🐑'], ['Kamel', '🐫'], ['Krokodil', '🐊']] },
    { id: 'mila', satz: 'Mila hat eine {}.', rahmen: '👧', alt: [['Tasche', '👜'], ['Krone', '👑'], ['Dose', '🥫'], ['Lupe', '🔍']] },
    { id: 'baut', satz: 'Papa baut ein {}.', rahmen: '👨🔨', alt: [['Haus', '🏠'], ['Auto', '🚗'], ['Kanu', '🛶'], ['Ufo', '🛸']] },
    { id: 'maus', satz: 'Die Maus hat {}.', rahmen: '🐭', alt: [['Eis', '🍦'], ['Brot', '🍞'], ['Saft', '🧃'], ['Milch', '🥛']] },
  ];
  const SAETZE_EINZEL = [
    'Wo ist Momo?', 'Das Lama lacht.', 'Lisa weint.', 'Tom lacht laut.', 'Der Wal ist blau.', 'Nina liest ein Buch.',
    'Die Eule ist leise.', 'Mimi hat eine Maus.', 'Der Frosch ist klein.', 'Uli holt Milch.',
    'Mama hilft Opa.', 'Das Kamel ist alt.', 'Die Rose ist rot.',
  ];
  /* Ja/Nein-Quatschsätze: Übung OHNE Wertung (nur zwei Antworten, 4.4 Stufe 10) */
  const QUATSCHSAETZE = [
    ['Die Oma ist lila.', 0], ['Der Hase liest ein Buch.', 0], ['Der Wal ist im Kanu.', 0], ['Die Sonne ist heiß.', 1],
    ['Der Baum ist im Haus.', 0], ['Das Eis ist kalt.', 1], ['Die Maus ist klein.', 1], ['Das Lama ist blau.', 0],
    ['Mama kocht Reis.', 1], ['Das Haus ist im Ei.', 0], ['Opa liest ein Buch.', 1], ['Das Eis ist heiß.', 0],
  ];

  /* Laut-Roboter (Stufe 1b): Wörter mit Bild, bei denen ein gedehnter Clip im Verzeichnis steht (Form wie im Hörkönig) */
  const LAUTWOERTER_1B = 'Mond Nase Sofa Lama Rose Wal Maus Haus Hase Hose Hut Eis Reis Seife Lupe Kiwi Dose Dino Bus Schal Schaf Biene Eule Baum Bein Fisch Salat Mais';

  /* Wörter, die lauttreu und kindgemäß sind, aber im Bildwortschatz der App FEHLEN. Nicht in woerter!
     Vorschlag für die Erweiterung des Lexikons (AP7); das Emoji ist nur ein Vorschlag. */
  const BILD_VORSCHLAEGE = [
    ['Sa-la-mi/1', '5a', '🥓'], ['Li-mo-ne/1', '5b', '🍋'], ['Si-re-ne/1', '5b', '🚨'], ['Mi-ne', '5b', '✏️'],
    ['Fo-to', '7a', '📸'], ['Ki-no', '7a', '🎬'], ['Pi-lot', '7a', '🧑‍✈️'], ['Hu-pe', '7a', '📯'], ['Pu-te', '7a', '🦃'], ['Pa-ket', '7a', '📦'],
    ['Ho-tel/1', '7a', '🏨'], ['Ra-be', '7b', '🐦'], ['Tu-ba', '7b', '🎺'], ['Da-me', '7b', '👸'],
    ['Du-sche', '8a', '🚿'], ['Tisch', '8a', '🍽️'], ['Dach', '8a', '🏠'], ['Teich', '8a', '🏞️'], ['Heu', '8a', '🌾'], ['Wie-se', '8a', '🌼'],
    ['Lam-pe', '8b', '💡'], ['Glas', '8b', '🥛'], ['Gras', '8b', '🌱'], ['Brei', '8b', '🥣'], ['Flie-ge', '8b', '🪰'], ['Tin-te', '8b', '🖋️'], ['Film', '8b', '🎞️'],
  ];

  /* Teilmengen T1 (eng) und T2 (größer) je Stufe für die Stufenteilung (4.7). Die Ziele der Aufgaben kommen aus der Teilmenge,
     die Ablenker dürfen aus dem ganzen Material der Stufe kommen. Stufe 10 wird nach Satzlänge gebildet (T1 bis 3, T2 bis 4 Wörter). */
  const TEIL_QUELLE = {
    '1': ['m a', 'm a l'],
    '2': ['ma mo', 'ma mo la'],
    '3': ['ma mo', 'ma mo la lo'],
    '4a': ['ma mo la lo sa so na no', 'ma mo mi la lo li sa so si na no ni'],
    '4b': ['am im um', 'am an im in um'],
    '5a': ['Mama Oma Lama Sofa', 'Mama Oma Lama Sofa Ufo Limo Mofa Mimi Lola Lisa'],
    '5b': ['Nase Rose', 'Nase Rose Wale Nele Ole Uwe'],
    '6': ['Wal im am um an in es', 'Wal im am um an in es Omas Lamas Sofas Limos Ufos Mamas Ananas'],
    '7a': ['ta to ti ha ho hu Papa Opa Hase Hose Hut', 'ta to ti tu te ha ho hu pa po pi ka ko ki Papa Opa Hase Hose Hut Kanu Kiwi Lupe Tomate Kamel Tom Tim'],
    '7b': ['da do di Dose Dino Bus', 'da do di ga go ba bo Dose Dino Bus Banane Gabi Bibi'],
    '8a': ['Eis Maus Haus Auto Schaf Schal', 'Eis Reis Bein Seife Maus Haus Auto Auge Raupe Schaf Schal Schule Fisch Buch Eule'],
    '8b': ['Blume Brot Kran Frosch Wolf', 'Blume Brot Brief Krake Kran Krone Traube Drache Frosch Wolf Milch Saft'],
    '9': ['ich du ist und der die das ein', 'ich du er sie es wir ist und der die das ein eine im am'],
  };

  /* ------------------------------------------------------------------
     Aufnahmen: wird beim Erzeugen aus dem Verzeichnis (js/voice/index.js) nur LESEND abgefragt
       (tools/voice-check.js). { Schlüssel des Items: { l|n|g|t: { 'Text': 1|0 } } }
       l = einzelner gedehnter Laut, n = normal gesprochen, g = gedehnt/verbunden, t = Teilverbindung (Stopp-Laut + gedehnter Selbstlaut)
       1 = im Verzeichnis vorhanden, 0 = fehlt. Der Klang ist NICHT geprüft (Hörprobe AP0). Mehrere Formen = mehrere Schreibweisen
       (mit und ohne Punkt sind verschiedene Aufnahmen). Die Zuordnung zur endgültigen Form trifft AP4 nach der Hörprobe.
     ------------------------------------------------------------------ */
  const AUDIO = {
    "g:m": {"l":{"Mmm":1,"Mmmm.":1}},
    "g:a": {"l":{"Aaa":1,"Aaaa.":1}},
    "g:l": {"l":{"Lll":1,"Llll.":1}},
    "g:o": {"l":{"Ooo":1,"Oooo.":1}},
    "g:s": {"l":{"Sss":1,"Ssss.":1}},
    "g:i": {"l":{"Iii":1,"Iiii.":1}},
    "g:e": {"l":{"Eee":1,"Eeee.":1}},
    "g:u": {"l":{"Uuu":1,"Uuuu.":1}},
    "g:n": {"l":{"Nnn":1,"Nnnn.":1}},
    "g:r": {"l":{"Rrr":1,"Rrrr.":0}},
    "g:f": {"l":{"Fff":1,"Ffff.":0}},
    "g:w": {"l":{"Www":1,"Wwww.":0}},
    "g:ei": {"l":{"Eiii":1}},
    "g:au": {"l":{"Auuu":1}},
    "g:sch": {"l":{"Schhh":1}},
    "g:ie": {"l":{"Iii":1}},
    "g:ch": {"l":{"Chhh":1}},
    "g:eu": {"l":{"Euuu":1}},
    "g:ä": {"l":{"Äää":0,"Ääää.":0}},
    "g:ö": {"l":{"Ööö":0,"Öööö.":0}},
    "g:ü": {"l":{"Üüü":0,"Üüüü.":0}},
    "s:ma": {"n":{"Ma.":1,"Ma":1},"g":{"Mmmaaa.":1,"Mmmaaa":0}},
    "s:mo": {"n":{"Mo.":1,"Mo":1},"g":{"Mmmooo.":1,"Mmmooo":0}},
    "s:la": {"n":{"La.":1,"La":1},"g":{"Lllaaa.":1,"Lllaaa":0}},
    "s:lo": {"n":{"Lo.":1,"Lo":1},"g":{"Lllooo.":1,"Lllooo":0}},
    "s:sa": {"n":{"Sa.":1,"Sa":1},"g":{"Sssaaa.":1,"Sssaaa":0}},
    "s:so": {"n":{"So.":1,"So":1},"g":{"Sssooo.":1,"Sssooo":0}},
    "s:si": {"n":{"Si.":1,"Si":0},"g":{"Sssiii.":1,"Sssiii":0}},
    "s:mi": {"n":{"Mi.":1,"Mi":1},"g":{"Mmmiii.":1,"Mmmiii":0}},
    "s:li": {"n":{"Li.":1,"Li":1},"g":{"Llliii.":1,"Llliii":0}},
    "s:me": {"n":{"Me.":1,"Me":1},"g":{"Mmmeee.":1,"Mmmeee":0}},
    "s:mu": {"n":{"Mu.":1,"Mu":1},"g":{"Mmmuuu.":1,"Mmmuuu":0}},
    "s:le": {"n":{"Le.":1,"Le":1},"g":{"Llleee.":1,"Llleee":0}},
    "s:lu": {"n":{"Lu.":1,"Lu":1},"g":{"Llluuu.":1,"Llluuu":0}},
    "s:se": {"n":{"Se.":1,"Se":1},"g":{"Ssseee.":1,"Ssseee":0}},
    "s:su": {"n":{"Su.":1,"Su":0},"g":{"Sssuuu.":1,"Sssuuu":0}},
    "s:na": {"n":{"Na.":1,"Na":1},"g":{"Nnnaaa.":1,"Nnnaaa":0}},
    "s:no": {"n":{"No.":1,"No":1},"g":{"Nnnooo.":1,"Nnnooo":0}},
    "s:ni": {"n":{"Ni.":1,"Ni":1},"g":{"Nnniii.":1,"Nnniii":0}},
    "s:ne": {"n":{"Ne.":1,"Ne":1},"g":{"Nnneee.":1,"Nnneee":0}},
    "s:nu": {"n":{"Nu.":1,"Nu":1},"g":{"Nnnuuu.":1,"Nnnuuu":0}},
    "s:am": {"n":{"Am.":0,"Am":1},"g":{"Aaammm.":0,"Aaammm":0}},
    "s:an": {"n":{"An.":1,"An":1},"g":{"Aaannn.":0,"Aaannn":0}},
    "s:im": {"n":{"Im.":1,"Im":1},"g":{"Iiimmm.":0,"Iiimmm":0}},
    "s:in": {"n":{"In.":1,"In":1},"g":{"Iiinnn.":0,"Iiinnn":0}},
    "s:um": {"n":{"Um.":0,"Um":1},"g":{"Uuummm.":0,"Uuummm":0}},
    "s:es": {"n":{"Es.":1,"Es":1},"g":{"Eeesss.":0,"Eeesss":0}},
    "s:en": {"n":{"En.":0,"En":1},"g":{"Eeennn.":0,"Eeennn":0}},
    "s:em": {"n":{"Em.":0,"Em":1},"g":{"Eeemmm.":0,"Eeemmm":0}},
    "s:el": {"n":{"El.":0,"El":1},"g":{"Eeelll.":0,"Eeelll":0}},
    "s:al": {"n":{"Al.":0,"Al":0},"g":{"Aaalll.":0,"Aaalll":0}},
    "s:as": {"n":{"As.":0,"As":0},"g":{"Aaasss.":0,"Aaasss":0}},
    "s:ol": {"n":{"Ol.":0,"Ol":0},"g":{"Ooolll.":0,"Ooolll":0}},
    "s:om": {"n":{"Om.":0,"Om":0},"g":{"Ooommm.":0,"Ooommm":0}},
    "s:os": {"n":{"Os.":0,"Os":0},"g":{"Ooosss.":0,"Ooosss":0}},
    "s:on": {"n":{"On.":0,"On":0},"g":{"Ooonnn.":0,"Ooonnn":0}},
    "s:il": {"n":{"Il.":0,"Il":0},"g":{"Iiilll.":0,"Iiilll":0}},
    "s:is": {"n":{"Is.":0,"Is":0},"g":{"Iiisss.":0,"Iiisss":0}},
    "s:ul": {"n":{"Ul.":0,"Ul":0},"g":{"Uuulll.":0,"Uuulll":0}},
    "s:us": {"n":{"Us.":0,"Us":0},"g":{"Uuusss.":0,"Uuusss":0}},
    "s:un": {"n":{"Un.":0,"Un":0},"g":{"Uuunnn.":0,"Uuunnn":0}},
    "s:ta": {"n":{"Ta.":0,"Ta":1},"t":{"Taaa":1,"Taaa.":0}},
    "s:to": {"n":{"To.":0,"To":1},"t":{"Tooo":1,"Tooo.":0}},
    "s:ti": {"n":{"Ti.":0,"Ti":1},"t":{"Tiii":0,"Tiii.":0}},
    "s:tu": {"n":{"Tu.":0,"Tu":1},"t":{"Tuuu":1,"Tuuu.":0}},
    "s:te": {"n":{"Te.":0,"Te":1},"t":{"Teee":0,"Teee.":0}},
    "s:ha": {"n":{"Ha.":0,"Ha":1},"t":{"Haaa":1,"Haaa.":0}},
    "s:ho": {"n":{"Ho.":0,"Ho":1},"t":{"Hooo":1,"Hooo.":0}},
    "s:hu": {"n":{"Hu.":0,"Hu":1},"t":{"Huuu":1,"Huuu.":0}},
    "s:hi": {"n":{"Hi.":0,"Hi":0},"t":{"Hiii":0,"Hiii.":0}},
    "s:he": {"n":{"He.":0,"He":0},"t":{"Heee":0,"Heee.":0}},
    "s:pa": {"n":{"Pa.":0,"Pa":1},"t":{"Paaa":1,"Paaa.":0}},
    "s:po": {"n":{"Po.":0,"Po":1},"t":{"Pooo":0,"Pooo.":0}},
    "s:pi": {"n":{"Pi.":0,"Pi":1},"t":{"Piii":1,"Piii.":0}},
    "s:pu": {"n":{"Pu.":0,"Pu":0},"t":{"Puuu":0,"Puuu.":0}},
    "s:pe": {"n":{"Pe.":0,"Pe":1},"t":{"Peee":0,"Peee.":0}},
    "s:ka": {"n":{"Ka.":0,"Ka":1},"t":{"Kaaa":1,"Kaaa.":0}},
    "s:ko": {"n":{"Ko.":0,"Ko":1},"t":{"Kooo":0,"Kooo.":0}},
    "s:ki": {"n":{"Ki.":0,"Ki":1},"t":{"Kiii":0,"Kiii.":0}},
    "s:ku": {"n":{"Ku.":0,"Ku":1},"t":{"Kuuu":1,"Kuuu.":0}},
    "s:ke": {"n":{"Ke.":0,"Ke":1},"t":{"Keee":0,"Keee.":0}},
    "s:da": {"n":{"Da.":0,"Da":1},"t":{"Daaa":0,"Daaa.":0}},
    "s:do": {"n":{"Do.":0,"Do":1},"t":{"Dooo":1,"Dooo.":0}},
    "s:di": {"n":{"Di.":0,"Di":1},"t":{"Diii":1,"Diii.":0}},
    "s:du": {"n":{"Du.":1,"Du":1},"t":{"Duuu":0,"Duuu.":0}},
    "s:de": {"n":{"De.":0,"De":1},"t":{"Deee":0,"Deee.":0}},
    "s:ga": {"n":{"Ga.":0,"Ga":1},"t":{"Gaaa":0,"Gaaa.":0}},
    "s:go": {"n":{"Go.":0,"Go":1},"t":{"Gooo":0,"Gooo.":0}},
    "s:gi": {"n":{"Gi.":0,"Gi":1},"t":{"Giii":0,"Giii.":0}},
    "s:gu": {"n":{"Gu.":0,"Gu":1},"t":{"Guuu":1,"Guuu.":0}},
    "s:ge": {"n":{"Ge.":0,"Ge":1},"t":{"Geee":0,"Geee.":0}},
    "s:ba": {"n":{"Ba.":0,"Ba":1},"t":{"Baaa":1,"Baaa.":0}},
    "s:bo": {"n":{"Bo.":0,"Bo":1},"t":{"Booo":0,"Booo.":0}},
    "s:bi": {"n":{"Bi.":0,"Bi":0},"t":{"Biii":0,"Biii.":0}},
    "s:bu": {"n":{"Bu.":0,"Bu":0},"t":{"Buuu":1,"Buuu.":0}},
    "s:be": {"n":{"Be.":0,"Be":1},"t":{"Beee":0,"Beee.":0}},
    "w:wal": {"n":{"Wal":1,"Wal.":1},"g":{"Waaal":1,"Waaal.":1}},
    "w:mais": {"n":{"Mais":1,"Mais.":1},"g":{"Maiiis":1,"Maiiis.":1}},
    "w:ananas": {"n":{"Ananas":1,"Ananas.":1},"g":{"Aaananas":0,"Aaananas.":0}},
    "w:omas": {"n":{"Omas":1,"Omas.":0},"g":{"Ooomas":0,"Ooomas.":0}},
    "w:lamas": {"n":{"Lamas":0,"Lamas.":0},"g":{"Laaamas":0,"Laaamas.":0}},
    "w:sofas": {"n":{"Sofas":0,"Sofas.":0},"g":{"Sooofas":0,"Sooofas.":0}},
    "w:limos": {"n":{"Limos":0,"Limos.":0},"g":{"Liiimos":0,"Liiimos.":0}},
    "w:ufos": {"n":{"Ufos":0,"Ufos.":0},"g":{"Uuufos":0,"Uuufos.":0}},
    "w:mamas": {"n":{"Mamas":0,"Mamas.":0},"g":{"Maaamas":0,"Maaamas.":0}},
    "w:emil": {"n":{"Emil":1,"Emil.":0}},
    "w:roman": {"n":{"Roman":0,"Roman.":0}},
    "w:salim": {"n":{"Salim":0,"Salim.":0}},
    "w:olaf": {"n":{"Olaf":0,"Olaf.":0}},
    "w:linus": {"n":{"Linus":0,"Linus.":0}},
    "w:rufus": {"n":{"Rufus":0,"Rufus.":0}},
    "w:wo": {"n":{"Wo":1,"Wo.":1},"g":{"wooo":1,"wooo.":0}},
    "w:im": {"n":{"Im":1,"Im.":1},"g":{"iiim":0,"iiim.":0}},
    "w:am": {"n":{"Am":1,"Am.":0},"g":{"aaam":0,"aaam.":0}},
    "w:um": {"n":{"um":1,"um.":0},"g":{"uuum":0,"uuum.":0}},
    "w:an": {"n":{"An":1,"An.":1},"g":{"aaan":0,"aaan.":0}},
    "w:in": {"n":{"In":1,"In.":1},"g":{"iiin":0,"iiin.":0}},
    "w:es": {"n":{"Es":1,"Es.":1},"g":{"eees":0,"eees.":0}},
    "w:nun": {"n":{"nun":1,"nun.":0},"g":{"nuuun":0,"nuuun.":0}},
    "w:mal": {"n":{"mal":1,"mal.":0},"g":{"maaal":0,"maaal.":0}},
    "w:was": {"n":{"Was":1,"Was.":1},"g":{"waaas":0,"waaas.":0}},
    "w:man": {"n":{"man":1,"man.":0},"g":{"maaan":0,"maaan.":0}},
    "w:so": {"n":{"So":1,"So.":1},"g":{"sooo":1,"sooo.":0}},
    "w:mama": {"n":{"Mama":1,"Mama.":1},"g":{"Maaama":0,"Maaama.":0}},
    "w:lama": {"n":{"Lama":1,"Lama.":1},"g":{"Laaama":1,"Laaama.":1}},
    "w:oma": {"n":{"Oma":1,"Oma.":1},"g":{"Oooma":0,"Oooma.":0}},
    "w:sofa": {"n":{"Sofa":1,"Sofa.":1},"g":{"Sooofa":1,"Sooofa.":1}},
    "w:ufo": {"n":{"Ufo":1,"Ufo.":1},"g":{"Uuufo":0,"Uuufo.":0}},
    "w:limo": {"n":{"Limo":1,"Limo.":0},"g":{"Liiimo":0,"Liiimo.":0}},
    "w:mofa": {"n":{"Mofa":1,"Mofa.":0},"g":{"Mooofa":0,"Mooofa.":0}},
    "w:mara": {"n":{"Mara":0,"Mara.":0}},
    "w:luna": {"n":{"Luna":0,"Luna.":0}},
    "w:sara": {"n":{"Sara":0,"Sara.":0}},
    "w:mimi": {"n":{"Mimi":0,"Mimi.":0}},
    "w:uli": {"n":{"Uli":0,"Uli.":0}},
    "w:lola": {"n":{"Lola":0,"Lola.":0}},
    "w:lisa": {"n":{"Lisa":0,"Lisa.":0}},
    "w:mona": {"n":{"Mona":0,"Mona.":0}},
    "w:lena": {"n":{"Lena":1,"Lena.":0}},
    "w:nora": {"n":{"Nora":1,"Nora.":0}},
    "w:rosa": {"n":{"Rosa":1,"Rosa.":0}},
    "w:mila": {"n":{"Mila":1,"Mila.":0}},
    "w:nina": {"n":{"Nina":1,"Nina.":0}},
    "w:nino": {"n":{"Nino":0,"Nino.":0}},
    "w:lilo": {"n":{"Lilo":0,"Lilo.":0}},
    "w:momo": {"n":{"Momo":0,"Momo.":0}},
    "w:ali": {"n":{"Ali":1,"Ali.":0}},
    "w:sina": {"n":{"Sina":0,"Sina.":0}},
    "w:leni": {"n":{"Leni":1,"Leni.":0}},
    "w:fifi": {"n":{"Fifi":0,"Fifi.":0}},
    "w:ina": {"n":{"Ina":0,"Ina.":0}},
    "w:susi": {"n":{"Susi":0,"Susi.":0}},
    "w:sami": {"n":{"Sami":0,"Sami.":0}},
    "w:romi": {"n":{"Romi":0,"Romi.":0}},
    "w:nase": {"n":{"Nase":1,"Nase.":1},"g":{"Naaase":1,"Naaase.":1}},
    "w:rose": {"n":{"Rose":1,"Rose.":1},"g":{"Rooose":1,"Rooose.":1}},
    "w:wale": {"n":{"Wale":1,"Wale.":0},"g":{"Waaale":0,"Waaale.":0}},
    "w:nele": {"n":{"Nele":0,"Nele.":0}},
    "w:ole": {"n":{"Ole":0,"Ole.":0}},
    "w:uwe": {"n":{"Uwe":0,"Uwe.":0}},
    "w:lene": {"n":{"Lene":0,"Lene.":0}},
    "w:lore": {"n":{"Lore":0,"Lore.":0}},
    "w:lise": {"n":{"Lise":0,"Lise.":0}},
    "w:fine": {"n":{"Fine":0,"Fine.":0}},
    "w:mine": {"n":{"Mine":0,"Mine.":0}},
    "w:papa": {"n":{"Papa":1,"Papa.":1},"g":{"Paaapa":0,"Paaapa.":0}},
    "w:opa": {"n":{"Opa":1,"Opa.":1},"g":{"Ooopa":0,"Ooopa.":0}},
    "w:tomate": {"n":{"Tomate":1,"Tomate.":1},"g":{"Tooomate":1,"Tooomate.":0}},
    "w:hase": {"n":{"Hase":1,"Hase.":1},"g":{"Haaase":1,"Haaase.":1}},
    "w:hose": {"n":{"Hose":1,"Hose.":1},"g":{"Hooose":1,"Hooose.":1}},
    "w:hut": {"n":{"Hut":1,"Hut.":1},"g":{"Huuut":1,"Huuut.":1}},
    "w:kamel": {"n":{"Kamel":1,"Kamel.":1},"g":{"Kaaamel":1,"Kaaamel.":0}},
    "w:lupe": {"n":{"Lupe":1,"Lupe.":1},"g":{"Luuupe":1,"Luuupe.":1}},
    "w:kanu": {"n":{"Kanu":1,"Kanu.":1},"g":{"Kaaanu":0,"Kaaanu.":0}},
    "w:kiwi": {"n":{"Kiwi":1,"Kiwi.":1},"g":{"Kiiiwi":1,"Kiiiwi.":1}},
    "w:rakete": {"n":{"Rakete":1,"Rakete.":1},"g":{"Raaakete":1,"Raaakete.":0}},
    "w:salat": {"n":{"Salat":1,"Salat.":1},"g":{"Saaalat":1,"Saaalat.":0}},
    "w:pirat": {"n":{"Pirat":1,"Pirat.":1},"g":{"Piiirat":1,"Piiirat.":0}},
    "w:kuli": {"n":{"Kuli":1,"Kuli.":0},"g":{"Kuuuli":0,"Kuuuli.":0}},
    "w:ente": {"n":{"Ente":1,"Ente.":1},"g":{"Eeente":1,"Eeente.":0}},
    "w:wolke": {"n":{"Wolke":1,"Wolke.":1},"g":{"Wooolke":1,"Wooolke.":0}},
    "w:palme": {"n":{"Palme":1,"Palme.":1},"g":{"Paaalme":0,"Paaalme.":0}},
    "w:tulpe": {"n":{"Tulpe":1,"Tulpe.":1},"g":{"Tuuulpe":1,"Tuuulpe.":0}},
    "w:maske": {"n":{"Maske":1,"Maske.":0},"g":{"Maaaske":0,"Maaaske.":0}},
    "w:kaktus": {"n":{"Kaktus":1,"Kaktus.":1},"g":{"Kaaaktus":1,"Kaaaktus.":0}},
    "w:tom": {"n":{"Tom":1,"Tom.":0}},
    "w:tim": {"n":{"Tim":1,"Tim.":1}},
    "w:tina": {"n":{"Tina":0,"Tina.":0}},
    "w:kati": {"n":{"Kati":0,"Kati.":0}},
    "w:toni": {"n":{"Toni":0,"Toni.":0}},
    "w:kira": {"n":{"Kira":0,"Kira.":0}},
    "w:ute": {"n":{"Ute":0,"Ute.":0}},
    "w:dose": {"n":{"Dose":1,"Dose.":1},"g":{"Dooose":1,"Dooose.":1}},
    "w:dino": {"n":{"Dino":1,"Dino.":1},"g":{"Diiino":1,"Diiino.":1}},
    "w:banane": {"n":{"Banane":1,"Banane.":1},"g":{"Baaanane":1,"Baaanane.":0}},
    "w:bus": {"n":{"Bus":1,"Bus.":1},"g":{"Buuus":1,"Buuus.":0}},
    "w:panda": {"n":{"Panda":1,"Panda.":1},"g":{"Paaanda":1,"Paaanda.":0}},
    "w:gabi": {"n":{"Gabi":0,"Gabi.":0}},
    "w:bibi": {"n":{"Bibi":0,"Bibi.":0}},
    "w:ida": {"n":{"Ida":1,"Ida.":0}},
    "w:udo": {"n":{"Udo":0,"Udo.":0}},
    "w:dora": {"n":{"Dora":0,"Dora.":0}},
    "w:dana": {"n":{"Dana":0,"Dana.":0}},
    "w:boris": {"n":{"Boris":0,"Boris.":0}},
    "w:ben": {"n":{"Ben":1,"Ben.":1}},
    "w:edi": {"n":{"Edi":0,"Edi.":0}},
    "w:eis": {"n":{"Eis":1,"Eis.":1},"g":{"Eiiis":1,"Eiiis.":1}},
    "w:reis": {"n":{"Reis":1,"Reis.":1},"g":{"Reiiis":1,"Reiiis.":1}},
    "w:bein": {"n":{"Bein":1,"Bein.":1},"g":{"Beiiin":1,"Beiiin.":1}},
    "w:seife": {"n":{"Seife":1,"Seife.":1},"g":{"Seiiife":1,"Seiiife.":1}},
    "w:maus": {"n":{"Maus":1,"Maus.":1},"g":{"Mauuus":1,"Mauuus.":1}},
    "w:haus": {"n":{"Haus":1,"Haus.":1},"g":{"Hauuus":1,"Hauuus.":1}},
    "w:auto": {"n":{"Auto":1,"Auto.":1},"g":{"Auuuto":0,"Auuuto.":0}},
    "w:auge": {"n":{"Auge":1,"Auge.":0},"g":{"Auuuge":0,"Auuuge.":0}},
    "w:raupe": {"n":{"Raupe":1,"Raupe.":1},"g":{"Rauuupe":0,"Rauuupe.":0}},
    "w:taube": {"n":{"Taube":1,"Taube.":1},"g":{"Tauuube":0,"Tauuube.":0}},
    "w:baum": {"n":{"Baum":1,"Baum.":1},"g":{"Bauuum":1,"Bauuum.":1}},
    "w:schaf": {"n":{"Schaf":1,"Schaf.":1},"g":{"Schaaaf":1,"Schaaaf.":1}},
    "w:schal": {"n":{"Schal":1,"Schal.":1},"g":{"Schaaal":1,"Schaaal.":1}},
    "w:schule": {"n":{"Schule":1,"Schule.":1},"g":{"Schuuule":0,"Schuuule.":0}},
    "w:fisch": {"n":{"Fisch":1,"Fisch.":1},"g":{"Fiiisch":1,"Fiiisch.":0}},
    "w:tasche": {"n":{"Tasche":1,"Tasche.":1},"g":{"Taaasche":1,"Taaasche.":0}},
    "w:schere": {"n":{"Schere":1,"Schere.":1},"g":{"Scheeere":0,"Scheeere.":0}},
    "w:biene": {"n":{"Biene":1,"Biene.":1},"g":{"Biiiene":1,"Biiiene.":1}},
    "w:liese": {"n":{"Liese":0,"Liese.":0}},
    "w:die": {"n":{"Die":1,"Die.":1},"g":{"diiie":0,"diiie.":0}},
    "w:sie": {"n":{"Sie":1,"Sie.":1},"g":{"siiie":0,"siiie.":0}},
    "w:wie": {"n":{"Wie":1,"Wie.":1},"g":{"wiiie":0,"wiiie.":0}},
    "w:nie": {"n":{"nie":1,"nie.":0},"g":{"niiie":0,"niiie.":0}},
    "w:buch": {"n":{"Buch":1,"Buch.":1},"g":{"Buuuch":0,"Buuuch.":0}},
    "w:ich": {"n":{"Ich":1,"Ich.":1},"g":{"iiich":0,"iiich.":0}},
    "w:auch": {"n":{"auch":1,"auch.":1},"g":{"auuuch":0,"auuuch.":0}},
    "w:nach": {"n":{"nach":1,"nach.":0},"g":{"naaach":0,"naaach.":0}},
    "w:mich": {"n":{"mich":1,"mich.":0},"g":{"miiich":0,"miiich.":0}},
    "w:dich": {"n":{"dich":1,"dich.":0},"g":{"diiich":0,"diiich.":0}},
    "w:sich": {"n":{"sich":1,"sich.":0},"g":{"siiich":0,"siiich.":0}},
    "w:eule": {"n":{"Eule":1,"Eule.":1},"g":{"Euuule":1,"Euuule.":1}},
    "w:euro": {"n":{"Euro":1,"Euro.":0},"g":{"Euuuro":0,"Euuuro.":0}},
    "w:neu": {"n":{"neu":1,"neu.":0},"g":{"neuuu":0,"neuuu.":0}},
    "w:neun": {"n":{"neun":1,"neun.":1},"g":{"neuuun":0,"neuuun.":0}},
    "w:heute": {"n":{"heute":1,"heute.":1},"g":{"heuuute":0,"heuuute.":0}},
    "w:blume": {"n":{"Blume":1,"Blume.":1},"g":{"Bluuume":1,"Bluuume.":1}},
    "w:brot": {"n":{"Brot":1,"Brot.":1},"g":{"Brooot":1,"Brooot.":1}},
    "w:brief": {"n":{"Brief":1,"Brief.":1},"g":{"Briiief":1,"Briiief.":1}},
    "w:krake": {"n":{"Krake":1,"Krake.":1},"g":{"Kraaake":0,"Kraaake.":0}},
    "w:kran": {"n":{"Kran":1,"Kran.":1},"g":{"Kraaan":1,"Kraaan.":1}},
    "w:krone": {"n":{"Krone":1,"Krone.":1},"g":{"Krooone":1,"Krooone.":1}},
    "w:traube": {"n":{"Traube":1,"Traube.":1},"g":{"Trauuube":0,"Trauuube.":0}},
    "w:drache": {"n":{"Drache":1,"Drache.":0},"g":{"Draaache":0,"Draaache.":0}},
    "w:flasche": {"n":{"Flasche":1,"Flasche.":1},"g":{"Flaaasche":0,"Flaaasche.":0}},
    "w:frosch": {"n":{"Frosch":1,"Frosch.":1},"g":{"Frooosch":1,"Frooosch.":0}},
    "w:wolf": {"n":{"Wolf":1,"Wolf.":1},"g":{"Wooolf":0,"Wooolf.":0}},
    "w:fleisch": {"n":{"Fleisch":1,"Fleisch.":0},"g":{"Fleiiisch":0,"Fleiiisch.":0}},
    "w:milch": {"n":{"Milch":1,"Milch.":1},"g":{"Miiilch":1,"Miiilch.":0}},
    "w:saft": {"n":{"Saft":1,"Saft.":1},"g":{"Saaaft":0,"Saaaft.":0}},
    "w:keks": {"n":{"Keks":1,"Keks.":1},"g":{"Keeeks":1,"Keeeks.":1}},
    "w:frau": {"n":{"Frau":1,"Frau.":1},"g":{"Frauuu":0,"Frauuu.":0}},
    "w:krokodil": {"n":{"Krokodil":1,"Krokodil.":1},"g":{"Kroookodil":0,"Kroookodil.":0}},
    "w:mikrofon": {"n":{"Mikrofon":1,"Mikrofon.":1},"g":{"Miiikrofon":0,"Miiikrofon.":0}},
    "w:zebra": {"n":{"Zebra":1,"Zebra.":1},"g":{"Zeeebra":1,"Zeeebra.":0}},
    "w:zelt": {"n":{"Zelt":1,"Zelt.":1},"g":{"Zeeelt":1,"Zeeelt.":0}},
    "w:ziege": {"n":{"Ziege":1,"Ziege.":1},"g":{"Ziiiege":1,"Ziiiege.":1}},
    "w:zitrone": {"n":{"Zitrone":1,"Zitrone.":1},"g":{"Ziiitrone":0,"Ziiitrone.":0}},
    "w:zwiebel": {"n":{"Zwiebel":1,"Zwiebel.":1},"g":{"Zwiiiebel":0,"Zwiiiebel.":0}},
    "w:jacke": {"n":{"Jacke":1,"Jacke.":1},"g":{"Jaaacke":0,"Jaaacke.":0}},
    "w:käse": {"n":{"Käse":1,"Käse.":1},"g":{"Käääse":0,"Käääse.":0}},
    "w:löwe": {"n":{"Löwe":1,"Löwe.":1},"g":{"Löööwe":0,"Löööwe.":0}},
    "w:küken": {"n":{"Küken":1,"Küken.":1},"g":{"Küüüken":0,"Küüüken.":0}},
    "w:fuß": {"n":{"Fuß":1,"Fuß.":1},"g":{"Fuuuß":0,"Fuuuß.":0}},
    "w:vogel": {"n":{"Vogel":1,"Vogel.":1},"g":{"Vooogel":0,"Vooogel.":0}},
    "w:pfau": {"n":{"Pfau":1,"Pfau.":1},"g":{"Pfauuu":0,"Pfauuu.":0}},
    "w:stift": {"n":{"Stift":1,"Stift.":1},"g":{"Stiiift":0,"Stiiift.":0}},
    "w:spinne": {"n":{"Spinne":1,"Spinne.":1},"g":{"Spiiinne":0,"Spiiinne.":0}},
    "w:sonne": {"n":{"Sonne":1,"Sonne.":1},"g":{"Sooonne":1,"Sooonne.":0}},
    "w:ball": {"n":{"Ball":1,"Ball.":1},"g":{"Baaall":1,"Baaall.":0}},
    "w:affe": {"n":{"Affe":1,"Affe.":1},"g":{"Aaaffe":1,"Aaaffe.":0}},
    "w:tasse": {"n":{"Tasse":1,"Tasse.":1},"g":{"Taaasse":1,"Taaasse.":0}},
    "w:brille": {"n":{"Brille":1,"Brille.":1},"g":{"Briiille":0,"Briiille.":0}},
    "w:hammer": {"n":{"Hammer":1,"Hammer.":1},"g":{"Haaammer":1,"Haaammer.":0}},
    "w:katze": {"n":{"Katze":1,"Katze.":1},"g":{"Kaaatze":1,"Kaaatze.":0}},
    "w:schnecke": {"n":{"Schnecke":1,"Schnecke.":1},"g":{"Schneeecke":0,"Schneeecke.":0}},
    "w:wecker": {"n":{"Wecker":1,"Wecker.":0},"g":{"Weeecker":0,"Weeecker.":0}},
    "w:roboter": {"n":{"Roboter":1,"Roboter.":1},"g":{"Roooboter":0,"Roooboter.":0}},
    "w:tiger": {"n":{"Tiger":1,"Tiger.":1},"g":{"Tiiiger":1,"Tiiiger.":1}},
    "w:esel": {"n":{"Esel":1,"Esel.":0},"g":{"Eeesel":0,"Eeesel.":0}},
    "w:igel": {"n":{"Igel":1,"Igel.":1},"g":{"Iiigel":1,"Iiigel.":1}},
    "w:löffel": {"n":{"Löffel":1,"Löffel.":1},"g":{"Löööffel":0,"Löööffel.":0}},
    "w:regen": {"n":{"Regen":1,"Regen.":1},"g":{"Reeegen":0,"Reeegen.":0}},
    "w:besen": {"n":{"Besen":1,"Besen.":1},"g":{"Beeesen":1,"Beeesen.":1}},
    "w:du": {"n":{"Du":1,"Du.":1}},
    "w:er": {"n":{"Er":1,"Er.":1}},
    "w:wir": {"n":{"Wir":1,"Wir.":1}},
    "w:ist": {"n":{"Ist":1,"Ist.":1}},
    "w:und": {"n":{"Und":1,"Und.":1}},
    "w:der": {"n":{"Der":1,"Der.":1}},
    "w:das": {"n":{"Das":1,"Das.":1}},
    "w:ein": {"n":{"Ein":1,"Ein.":1}},
    "w:eine": {"n":{"Eine":1,"Eine.":1}},
    "w:auf": {"n":{"Auf":1,"Auf.":1}},
    "w:mit": {"n":{"Mit":1,"Mit.":1}},
    "w:nicht": {"n":{"Nicht":1,"Nicht.":1}},
    "w:ja": {"n":{"Ja":1,"Ja.":1}},
    "w:nein": {"n":{"Nein":1,"Nein.":1}},
    "w:da": {"n":{"Da":1,"Da.":0}},
    "w:bin": {"n":{"Bin":1,"Bin.":0}},
    "w:hat": {"n":{"Hat":1,"Hat.":1}},
    "q:nif": {"n":{"Nif":0,"Nif.":0}},
    "q:fes": {"n":{"Fes":0,"Fes.":0}},
    "q:ras": {"n":{"Ras":0,"Ras.":0}},
    "q:wul": {"n":{"Wul":0,"Wul.":0}},
    "q:sen": {"n":{"Sen":1,"Sen.":0}},
    "q:lof": {"n":{"Lof":0,"Lof.":0}},
    "q:wus": {"n":{"Wus":0,"Wus.":0}},
    "q:nol": {"n":{"Nol":0,"Nol.":0}},
    "q:lumo": {"n":{"Lumo":0,"Lumo.":0}},
    "q:nisa": {"n":{"Nisa":0,"Nisa.":0}},
    "q:sulo": {"n":{"Sulo":0,"Sulo.":0}},
    "q:molu": {"n":{"Molu":0,"Molu.":0}},
    "q:felu": {"n":{"Felu":0,"Felu.":0}},
    "q:rasu": {"n":{"Rasu":0,"Rasu.":0}},
    "q:wela": {"n":{"Wela":0,"Wela.":0}},
    "q:fumo": {"n":{"Fumo":0,"Fumo.":0}},
    "q:lenu": {"n":{"Lenu":0,"Lenu.":0}},
    "q:nufa": {"n":{"Nufa":0,"Nufa.":0}},
    "q:mulo": {"n":{"Mulo":0,"Mulo.":0}},
    "q:silu": {"n":{"Silu":0,"Silu.":0}},
    "q:wafo": {"n":{"Wafo":0,"Wafo.":0}},
    "q:rilu": {"n":{"Rilu":0,"Rilu.":0}},
    "q:sefa": {"n":{"Sefa":0,"Sefa.":0}},
    "q:lume": {"n":{"Lume":0,"Lume.":0}},
    "q:nise": {"n":{"Nise":0,"Nise.":0}},
    "q:sule": {"n":{"Sule":0,"Sule.":0}},
    "q:fene": {"n":{"Fene":0,"Fene.":0}},
    "q:rafe": {"n":{"Rafe":0,"Rafe.":0}},
    "q:wile": {"n":{"Wile":0,"Wile.":0}},
    "q:mile": {"n":{"Mile":0,"Mile.":0}},
    "q:kito": {"n":{"Kito":0,"Kito.":0}},
    "q:hupa": {"n":{"Hupa":0,"Hupa.":0}},
    "q:pata": {"n":{"Pata":0,"Pata.":0}},
    "q:kopu": {"n":{"Kopu":0,"Kopu.":0}},
    "q:hita": {"n":{"Hita":0,"Hita.":0}},
    "q:puko": {"n":{"Puko":0,"Puko.":0}},
    "q:toki": {"n":{"Toki":0,"Toki.":0}},
    "q:pelu": {"n":{"Pelu":0,"Pelu.":0}},
    "q:hamo": {"n":{"Hamo":0,"Hamo.":0}},
    "q:tumi": {"n":{"Tumi":0,"Tumi.":0}},
    "q:dola": {"n":{"Dola":0,"Dola.":0}},
    "q:gabo": {"n":{"Gabo":0,"Gabo.":0}},
    "q:bimu": {"n":{"Bimu":0,"Bimu.":0}},
    "q:dugi": {"n":{"Dugi":0,"Dugi.":0}},
    "q:bado": {"n":{"Bado":0,"Bado.":0}},
    "q:bila": {"n":{"Bila":0,"Bila.":0}},
    "q:dumo": {"n":{"Dumo":0,"Dumo.":0}},
    "q:digu": {"n":{"Digu":0,"Digu.":0}},
    "q:schilo": {"n":{"Schilo":0,"Schilo.":0}},
    "q:feisa": {"n":{"Feisa":0,"Feisa.":0}},
    "q:rausi": {"n":{"Rausi":0,"Rausi.":0}},
    "q:maschu": {"n":{"Maschu":0,"Maschu.":0}},
    "q:leuna": {"n":{"Leuna":0,"Leuna.":0}},
    "q:weisu": {"n":{"Weisu":0,"Weisu.":0}},
    "q:brol": {"n":{"Brol":0,"Brol.":0}},
    "q:klum": {"n":{"Klum":0,"Klum.":0}},
    "q:trof": {"n":{"Trof":0,"Trof.":0}},
    "q:plos": {"n":{"Plos":0,"Plos.":0}},
    "q:blif": {"n":{"Blif":0,"Blif.":0}},
    "q:fral": {"n":{"Fral":0,"Fral.":0}},
    "w:mond": {"g":{"Mooond":1,"Mooond.":1},"n":{"Mond":1,"Mond.":1}},
    "q:lim": {"n":{"Lim":0,"Lim.":0}},
    "q:sul": {"n":{"Sul":0,"Sul.":0}},
    "q:mif": {"n":{"Mif":0,"Mif.":0}},
    "q:nef": {"n":{"Nef":0,"Nef.":0}},
    "q:fum": {"n":{"Fum":0,"Fum.":0}},
    "q:lufe": {"n":{"Lufe":0,"Lufe.":0}},
    "q:tapu": {"n":{"Tapu":0,"Tapu.":0}},
    "q:bugi": {"n":{"Bugi":0,"Bugi.":0}},
    "q:laumo": {"n":{"Laumo":0,"Laumo.":0}},
    "q:schufa": {"n":{"Schufa":0,"Schufa.":0}},
    "q:klef": {"n":{"Klef":0,"Klef.":0}},
    "q:frul": {"n":{"Frul":0,"Frul.":0}},
    "q:trul": {"n":{"Trul":0,"Trul.":0}},
    "w:alan": {"n":{"Alan":0,"Alan.":0}},
    "w:anis": {"n":{"Anis":0,"Anis.":0}},
    "w:elif": {"n":{"Elif":1,"Elif.":0}},
    "w:malin": {"n":{"Malin":0,"Malin.":0}},
    "w:line": {"n":{"Line":0,"Line.":0}},
    "z:1": {"n":{"Oma malt eine Rose.":0}},
    "z:2": {"n":{"Oma malt eine Blume.":0}},
    "z:3": {"n":{"Oma malt eine Wolke.":0}},
    "z:4": {"n":{"Oma malt eine Tulpe.":0}},
    "z:5": {"n":{"Mama kauft Brot.":0}},
    "z:6": {"n":{"Mama kauft Milch.":0}},
    "z:7": {"n":{"Mama kauft Saft.":0}},
    "z:8": {"n":{"Mama kauft Eis.":0}},
    "z:9": {"n":{"Das Auto ist rot.":1}},
    "z:10": {"n":{"Das Auto ist blau.":0}},
    "z:11": {"n":{"Das Auto ist lila.":0}},
    "z:12": {"n":{"Das Auto ist bunt.":0}},
    "z:13": {"n":{"Papa kocht Reis.":0}},
    "z:14": {"n":{"Papa kocht Fisch.":0}},
    "z:15": {"n":{"Papa kocht Fleisch.":0}},
    "z:16": {"n":{"Papa kocht Milch.":0}},
    "z:17": {"n":{"Uli hat ein Auto.":0}},
    "z:18": {"n":{"Uli hat ein Buch.":0}},
    "z:19": {"n":{"Uli hat ein Eis.":0}},
    "z:20": {"n":{"Uli hat ein Sofa.":0}},
    "z:21": {"n":{"Der Hase ist im Haus.":0}},
    "z:22": {"n":{"Der Hase ist im Auto.":0}},
    "z:23": {"n":{"Der Hase ist im Kanu.":0}},
    "z:24": {"n":{"Der Hase ist am Baum.":0}},
    "z:25": {"n":{"Wo ist das Lama?":0}},
    "z:26": {"n":{"Wo ist das Schaf?":0}},
    "z:27": {"n":{"Wo ist das Kamel?":0}},
    "z:28": {"n":{"Wo ist das Krokodil?":0}},
    "z:29": {"n":{"Mila hat eine Tasche.":0}},
    "z:30": {"n":{"Mila hat eine Krone.":0}},
    "z:31": {"n":{"Mila hat eine Dose.":0}},
    "z:32": {"n":{"Mila hat eine Lupe.":0}},
    "z:33": {"n":{"Papa baut ein Haus.":0}},
    "z:34": {"n":{"Papa baut ein Auto.":0}},
    "z:35": {"n":{"Papa baut ein Kanu.":0}},
    "z:36": {"n":{"Papa baut ein Ufo.":0}},
    "z:37": {"n":{"Die Maus hat Eis.":0}},
    "z:38": {"n":{"Die Maus hat Brot.":0}},
    "z:39": {"n":{"Die Maus hat Saft.":0}},
    "z:40": {"n":{"Die Maus hat Milch.":0}},
    "z:41": {"n":{"Wo ist Momo?":0}},
    "z:42": {"n":{"Das Lama lacht.":0}},
    "z:43": {"n":{"Lisa weint.":0}},
    "z:44": {"n":{"Tom lacht laut.":0}},
    "z:45": {"n":{"Der Wal ist blau.":1}},
    "z:46": {"n":{"Nina liest ein Buch.":0}},
    "z:47": {"n":{"Die Eule ist leise.":0}},
    "z:48": {"n":{"Mimi hat eine Maus.":0}},
    "z:49": {"n":{"Der Frosch ist klein.":0}},
    "z:50": {"n":{"Uli holt Milch.":0}},
    "z:51": {"n":{"Mama hilft Opa.":0}},
    "z:52": {"n":{"Das Kamel ist alt.":0}},
    "z:53": {"n":{"Die Rose ist rot.":0}},
    "q:rof": {"n":{"Rof":0,"Rof.":0}},
  };
  D.audio = AUDIO;
  /** Erste vorhandene Aufnahme-Form einer Art (l, n, g, t) oder null. */
  function clip(key, art) {
    const e = AUDIO[key] && AUDIO[key][art];
    if (!e) return null;
    const k = Object.keys(e).find((t) => e[t] === 1);
    return k === undefined ? null : k;
  }

  /* ------------------------------------------------------------------
     Ausbau der kompakten Listen zu Objekten
     ------------------------------------------------------------------ */
  const gleich = (a, b) => a.join('|') === b.join('|');
  const hatClip = (key, art) => clip(key, art) !== null;

  const laute = [];
  Object.keys(GRAPHEME).forEach((x) => {
    const g = GRAPHEME[x];
    const key = 'g:' + x;
    laute.push({ key, text: x, graphem: x, gross: g.gross, klein: g.klein, gruppe: g.gruppe, art: g.art, dehnbar: g.dehnbar, reise: g.reise,
      stufe: g.ab, einzeln: g.art !== 'stopp' && g.art !== 'hauch', nurTandem: g.art !== 'stopp' && g.art !== 'hauch' && !hatClip(key, 'l') });
  });
  D.laute = laute;

  const silben = [];
  const silbenIndex = {};
  const silbenMaterial = {};
  const setzeSilbe = (text, stufe, echt) => {
    if (silbenIndex[text]) return silbenIndex[text];
    const key = 's:' + text;
    const gr = zerlege(text);
    const struktur = gr.map((g) => (istVokal(g) ? 'V' : 'K')).join('');
    const s = { key, text, grapheme: gr, struktur, stufe, kern: false, echt: !!echt, quatsch: !echt,
      nurTandem: !hatClip(key, 'n'), gedehnt: hatClip(key, 'g'), teil: hatClip(key, 't') };
    silbenIndex[text] = s;
    silben.push(s);
    return s;
  };
  ['2', '3', '4a', '4b', '7a', '7b'].forEach((stufe) => {
    SILBEN_QUELLE[stufe].split(/\s+/).filter(Boolean).forEach((roh) => {
      const text = roh.replace('*', '');
      const s = setzeSilbe(text, stufe, roh.indexOf('*') >= 0);
      if ((SILBEN_KERN[stufe] || []).indexOf(text) >= 0) s.kern = true;
    });
  });
  SCHRITTE_3.forEach((liste, i) => liste.forEach((t) => { silbenIndex[t].schritt = i + 1; }));
  silbenIndex.ma.kern = true; // Stufe 2: ma mo la lo sind die Lehrreihe
  ['mo', 'la', 'lo'].forEach((t) => { silbenIndex[t].kern = true; });
  const KV_ALLE = [];
  ['m', 'l', 's', 'n'].forEach((k) => ['a', 'o', 'i', 'e', 'u'].forEach((v) => KV_ALLE.push(k + v)));
  silbenMaterial['2'] = SILBEN_QUELLE['2'].split(' ');
  silbenMaterial['3'] = KV_ALLE.filter((t) => t.charAt(0) !== 'n');
  silbenMaterial['4a'] = KV_ALLE.slice();
  silbenMaterial['4b'] = SILBEN_QUELLE['4b'].split(/\s+/).filter(Boolean).map((t) => t.replace('*', ''));
  silbenMaterial['7a'] = SILBEN_QUELLE['7a'].split(' ');
  silbenMaterial['7b'] = SILBEN_QUELLE['7b'].split(' ');
  // Stufe 2 und 3: Silben, die in den Lehrreihen vorkommen, behalten ihre Heimatstufe
  silbenIndex.ma.stufe = '2'; silbenIndex.mo.stufe = '2'; silbenIndex.la.stufe = '2'; silbenIndex.lo.stufe = '2';
  // Jede Silbe steht genau einmal in D.silben (Heimatstufe). Dass ma mo la lo auch zum Material der Stufe 3 gehören
  // (alle 15 KV-Silben), steht in silbenMaterial / helfer.material('3'), nicht in einer zweiten Kopie.
  D.silben = silben;

  const woerter = [];
  const woerterIndex = {};
  function bauWort(roh, stufe, extra) {
    const [teile, artK = 'b', tonK = '0', basis] = roh.split('/');
    const silbenText = teile.split('-');
    const text = silbenText.join('');
    const art = { b: 'bild', n: 'name', f: 'funktion' }[artK];
    const lowT = text.toLowerCase();
    const grundwort = basis || null;
    const bildInfo = art === 'bild' ? BILDER[grundwort || text] || null : null;
    const gr = silbenText.map((s) => zerlege(s));
    // schwer: eine Silbe vor der letzten endet auf einen Mitlaut (Wol-ke, Pan-da, En-te): kurze Selbstlaute, zwei Mitlaute an der Silbengrenze
    const schwer = silbenText.length >= 2 && silbenText.slice(0, -1).some((x) => /K$/.test(strukturSilbe(x)));
    const w = {
      key: 'w:' + lowT, text, silben: silbenText, grapheme: gr,
      struktur: gr.map((g) => g.map((x) => (istVokal(x) ? 'V' : 'K')).join('')).join('-'),
      betonung: +tonK, name: art !== 'bild', art, bild: bildInfo ? bildInfo[0] : null, quelle: bildInfo ? bildInfo[1] : null,
      grundwort, stufe, laenge: text.length,
      ue9: art === 'bild' && !!bildInfo && !grundwort,
      nurTandem: !(hatClip('w:' + lowT, 'n')), gedehnt: hatClip('w:' + lowT, 'g'),
    };
    if (schwer && ['5a', '5b', '6', '7a', '7b', '8a', '8b'].indexOf(stufe) >= 0) w.spaet = true; // erst gegen Ende des Podests anbieten, nie in T1/T2
    if (extra) Object.keys(extra).forEach((k) => { w[k] = extra[k]; });
    return w;
  }
  Object.keys(WOERTER_QUELLE).forEach((stufe) => {
    WOERTER_QUELLE[stufe].split(/\s+/).filter(Boolean).forEach((roh) => {
      const w = bauWort(roh, stufe);
      if (!woerterIndex[w.key + '@' + stufe]) { woerterIndex[w.key + '@' + stufe] = w; woerter.push(w); }
    });
  });
  Object.keys(G9_QUELLE).forEach((gruppe) => {
    G9_QUELLE[gruppe].split(/\s+/).filter(Boolean).forEach((roh) => {
      const w = bauWort(roh, '9', { g9: gruppe });
      woerter.push(w);
    });
  });
  D.woerter = woerter;

  const quatsch = [];
  Object.keys(QUATSCH_QUELLE).forEach((stufe) => {
    QUATSCH_QUELLE[stufe].split(/\s+/).filter(Boolean).forEach((roh) => {
      const silbenQ = roh.split('-');
      const text = silbenQ.join('');
      const key = 'q:' + text;
      quatsch.push({ key, text, silben: silbenQ, grapheme: silbenQ.map(zerlege), struktur: silbenQ.map(strukturSilbe).join('-'), stufe,
        nurTandem: !hatClip(key, 'n') });
    });
  });
  D.quatschwoerter = quatsch;

  const blitz = BLITZ_QUELLE.split(' ').map((t) => ({ key: 'w:' + t, text: t, stufe: '9', art: 'funktion', nurTandem: !hatClip('w:' + t, 'n') }));
  D.blitz = blitz;

  const satzwoerter = [];
  Object.keys(SATZWOERTER_QUELLE).forEach((art) => {
    SATZWOERTER_QUELLE[art].split(' ').forEach((roh) => {
      const silbenText = roh.split('-');
      satzwoerter.push({ text: silbenText.join(''), art, silben: silbenText, grapheme: silbenText.map(zerlege) });
    });
  });
  D.satzwoerter = satzwoerter;

  const saetze = [];
  const addSatz = (text, extra) => {
    const nr = saetze.length + 1;
    const wo = text.replace(/[.?!]/g, '').split(' ');
    const s = { key: 'z:' + nr, nr, text, woerter: wo, anzahl: wo.length, stufe: '10', nurTandem: !hatClip('z:' + nr, 'n') };
    if (extra) Object.keys(extra).forEach((k) => { s[k] = extra[k]; });
    saetze.push(s);
  };
  FAMILIEN.forEach((f) => {
    f.alt.forEach((a, i) => addSatz(f.satz.replace('{}', a[0]), { familie: f.id, position: i, rahmen: f.rahmen, bild: a[1], szene: f.rahmen + a[1] }));
  });
  SAETZE_EINZEL.forEach((t) => addSatz(t, { familie: null }));
  D.saetze = saetze;
  D.quatschsaetze = QUATSCHSAETZE.map(([text, wahr]) => ({ text, wahr: !!wahr, wertung: false }));
  D.familien = FAMILIEN.map((f) => ({ id: f.id, satz: f.satz, rahmen: f.rahmen, alt: f.alt.map((a) => ({ text: a[0], bild: a[1] })) }));

  D.bild1b = LAUTWOERTER_1B.split(' ').map((t) => {
    const b = BILDER[t];
    const gestreckt = clip('w:' + t.toLowerCase(), 'g');
    return { key: 'w:' + t.toLowerCase(), text: t, bild: b ? b[0] : null, quelle: b ? b[1] : null, gedehnt: gestreckt };
  });

  D.bildVorschlaege = BILD_VORSCHLAEGE.map(([roh, stufe, emoji]) => {
    const [teile, ton = '0'] = roh.split('/');
    const sy = teile.split('-');
    return { text: sy.join(''), silben: sy, betonung: +ton, stufe, emoji, hinweis: 'lauttreu, aber ohne Bild im Bildwortschatz' };
  });

  /* Material je Stufe/Podest: was „Items der aktuellen Stufe“ sind (Prüfaufgaben, Wertung) */
  const index = {};
  const alle = [].concat(laute, silben, woerter, quatsch, blitz, saetze);
  alle.forEach((it) => { index[it.key + '@' + it.stufe] = it; if (!index[it.key]) index[it.key] = it; });
  function material(stufe) {
    const out = { laute: [], silben: [], woerter: [], quatsch: [], blitz: [], saetze: [] };
    if (stufe === '1') out.laute = laute.filter((l) => l.stufe === '1');
    if (silbenMaterial[stufe]) out.silben = silbenMaterial[stufe].map((t) => silbenIndex[t]);
    out.woerter = woerter.filter((w) => w.stufe === stufe).sort((a, b) => (a.spaet ? 1 : 0) - (b.spaet ? 1 : 0)); // schwere Wörter (spaet) zuletzt
    out.quatsch = quatsch.filter((q) => q.stufe === stufe);
    if (stufe === '9') out.blitz = blitz.slice();
    if (stufe === '10') out.saetze = saetze.slice();
    return out;
  }
  function item(key, stufe) { return index[key + '@' + stufe] || index[key] || null; }

  /* Teilmengen auflösen: Text → Schlüssel (Silben zuerst in den Stufen 1 bis 4b und 7, sonst Wörter) */
  const teilmengen = {};
  STUFEN.forEach((id) => {
    const m = material(id);
    const find = (t) => {
      let it = null;
      if (id === '1') it = m.laute.find((l) => l.text === t);
      else if (['2', '3', '4a', '4b'].indexOf(id) >= 0) it = m.silben.find((s) => s.text === t);
      else {
        it = m.woerter.find((w) => w.text === t) || m.silben.find((s) => s.text === t) || m.blitz.find((b) => b.text === t);
      }
      return it || null;
    };
    if (id === '10') {
      teilmengen[id] = { T1: saetze.filter((s) => s.anzahl <= 3), T2: saetze.filter((s) => s.anzahl <= 4) };
      return;
    }
    const q = TEIL_QUELLE[id];
    teilmengen[id] = { T1: q[0].split(' ').map(find), T2: q[1].split(' ').map(find) };
  });
  /* teilmengen: je Stufe T1/T2 als Texte (lesbar, so prüft es auch der Lint); T1T2Keys: dieselben Mengen als Item-Schlüssel (Karteikasten) */
  D.teilmengen = {}; D.T1T2Keys = {};
  Object.keys(teilmengen).forEach((id) => {
    D.teilmengen[id] = {}; D.T1T2Keys[id] = {};
    ['T1', 'T2'].forEach((k) => {
      const l = teilmengen[id][k].filter(Boolean);
      D.teilmengen[id][k] = l.map((it) => it.text);
      D.T1T2Keys[id][k] = l.map((it) => it.key);
    });
  });

  STUFEN.forEach((id) => {
    const m = material(id);
    const info = STUFEN_INFO[id];
    info.neu = { grapheme: [] };
    const keys = {};
    Object.keys(m).forEach((k) => { keys[k] = m[k].map((it) => it.key); });
    info.items = keys;
    const gewoehnlich = m.silben.concat(m.woerter, m.quatsch, m.blitz, m.saetze, m.laute);
    info.lesekarten = gewoehnlich.slice(0, 12).map((it) => (id === '1' ? it.gross + ' ' + it.klein : it.text));
    /* Lesekarten je Stufe (4.8 Variante ohne Wertung, AP6): höchstens 12 Karten { kind, text, beide? }. Stufe 1: der Laut, groß und klein zugleich (`beide`). */
    // Stufe 3: die Lehrreihe aus 4.4 (ma mo la lo, dann sa so si mi li, dann die Silben mit e und u), nicht die Reihenfolge der Daten
    const reihe3 = [].concat.apply([], SCHRITTE_3);
    const pos3 = (it) => { const i = reihe3.indexOf(it.text); return i < 0 ? 99 : i; };
    const lehrreihe3 = (x, y) => pos3(x) - pos3(y);
    const art = [['Silbe', m.silben], ['Wort', m.woerter], ['Wort', m.quatsch], ['Wort', m.blitz], ['Satz', m.saetze], ['Laut', m.laute]];
    info.lesekartenListe = [].concat.apply([], art.map(([kind, l]) => l.slice().sort(id === '3' && kind === 'Silbe' ? lehrreihe3 : (x, y) => (y.stufe === id ? 1 : 0) - (x.stufe === id ? 1 : 0)).map((it) => ({ kind, text: id === '1' && kind === 'Laut' ? it.klein : it.text, beide: id === '1' && kind === 'Laut' })))).slice(0, 12); // Karten der eigenen Stufe zuerst
  });
  // neue Grapheme je Stufe (Einführung)
  GRUPPEN.forEach((g) => { if (g.grapheme.length) STUFEN_INFO[g.stufe].neu.grapheme = STUFEN_INFO[g.stufe].neu.grapheme.concat(g.grapheme); });
  // Reihenfolge der Einführung innerhalb einer Stufe (höchstens zwei neue Elemente je Sitzung)
  D.schritte = { '3': SCHRITTE_3, '7a': [['t', 'h'], ['p', 'k']], '7b': [['d'], ['g'], ['b']], '8a': GRUPPEN[7].schritte };

  /* ------------------------------------------------------------------
     4.7 Anti-Raten, 4.6 Ablenker: Regeln als Daten (die Erzeugung selbst ist Sache der Kernlogik, AP2)
     ------------------------------------------------------------------ */
  D.ABLENKER = {
    arten: {
      V: { name: 'anderer Selbstlaut', beispiel: ['mo', 'ma'], hinweis: 'gleicher Mitlaut, anderer Selbstlaut' },
      K: { name: 'anderer Mitlaut', beispiel: ['lo', 'mo'], hinweis: 'gleicher Selbstlaut, anderer Mitlaut' },
      D: { name: 'gedrehte Silbe', beispiel: ['ma', 'am'], hinweis: 'nur ab 4b: VK statt KV und umgekehrt' },
      E: { name: 'Ende fehlt oder anders', beispiel: ['Mu', 'Mus'], hinweis: 'ab Stufe 6: gleicher Anfang, Schlusslaut fehlt oder ist ein anderer' },
      A: { name: 'gleicher Anfang, anderes Ende', beispiel: ['Mama', 'Mofa'], hinweis: 'Wörter und Bilder (Ü9): gleicher erster Buchstabe, besser gleiche erste Silbe, anderes Ende' },
      G: { name: 'anderes Graphem', hinweis: 'Ü2 in Stufe 1: ähnliche Buchstaben bevorzugt (siehe aehnlich)' },
      T: { name: 'Team zerlegt', beispiel: ['ei', 'e i'], hinweis: 'Stufe 8a: Silbe/Wort mit dem einzelnen Buchstabenpaar statt des Teams' },
    },
    /* Antworten je Prüfaufgabe: drei bis Stufe 5, vier ab Stufe 6 (Raten darf sich nie lohnen). */
    antwortenBisStufe5: 3,
    antwortenAbStufe6: 4,
    /* je Stufe und Übung: welche Ablenker-Arten (Anzahl = Antworten − 1). Reihenfolge = Bevorzugung. */
    stufen: {
      '1':  { U2: { arten: ['G', 'G'], aus: 'laute der Stufe' } },
      '2':  { U4: { arten: ['V', 'K'] } },
      '3':  { U5: { arten: ['V', 'K'] }, U6: { karten: [4, 6], arten: ['V', 'K'] } },
      '4a': { U5: { arten: ['V', 'K'] }, U6: { karten: [4, 6], arten: ['V', 'K'] } },
      '4b': { U5: { arten: ['D', 'V'] , alternativ: ['D', 'K'] }, U6: { karten: [4, 6], arten: ['D', 'V'] } },
      '5a': { U9: { arten: ['A', 'A'] }, U6: { karten: [4, 6] } },
      '5b': { U9: { arten: ['A', 'A'] }, U6: { karten: [4, 6] } },
      '6':  { U5: { arten: ['E', 'V', 'K'] }, U9: { arten: ['A', 'A', 'A'] } },
      '7a': { U5: { arten: ['V', 'K', 'E'] }, U9: { arten: ['A', 'A', 'A'] } },
      '7b': { U5: { arten: ['V', 'K', 'E'] }, U9: { arten: ['A', 'A', 'A'] } },
      '8a': { U5: { arten: ['T', 'V', 'K'] }, U9: { arten: ['A', 'A', 'A'] } },
      '8b': { U5: { arten: ['E', 'V', 'K'] }, U9: { arten: ['A', 'A', 'A'] } },
      '9':  { U9: { arten: ['A', 'A', 'A'], aehnlich: true } },
      '10': { SB: { arten: [], hinweis: 'vier Bilder aus einer Familie (saetze[].familie): genau ein Satzteil unterscheidet sich' } },
    },
    /* Ü9: Bilder dürfen nicht vorab benannt werden; Ablenker nur aus Wörtern mit Bild (woerter[].ue9). Reihenfolge der Auswahl:
       1. gleiche erste Silbe, 2. gleicher erster Buchstabe, 3. beliebig aus derselben Stufe, 4. aus einer Stufe davor. */
    wortAblenker: ['erste-silbe', 'erster-buchstabe', 'gleiche-stufe', 'stufe-davor'],
    /* Bayern (4.6, M11): Hör-Antworten (Ü4, Ü5) unterscheiden sich nie allein in einem dieser Paare. */
    dialektPaare: [['d', 't'], ['b', 'p'], ['g', 'k']],
    /* ähnliche Laute: werden in Ü2 und als Ablenker bevorzugt (Paare nicht für Hör-Antworten verwenden, wenn sie Dialektpaare sind) */
    aehnlich: [['m', 'n'], ['a', 'o'], ['e', 'i'], ['o', 'u'], ['l', 'r'], ['f', 'w'], ['s', 'sch'], ['ch', 'sch'], ['ei', 'ie'], ['ei', 'au'], ['eu', 'au'], ['b', 'd'], ['d', 't'], ['b', 'p'], ['g', 'k']],
    /* Klänge, die gleich klingen: zwei Antworten dürfen sich nie nur darin unterscheiden */
    gleichklang: [['ie', 'i'], ['ei', 'ai'], ['eu', 'äu'], ['ph', 'f'], ['v', 'f'], ['ck', 'k'], ['ß', 'ss']],
    verbote: [
      'keine zwei gleich klingenden Antworten',
      'keine Hör-Antworten, die sich nur in d/t, b/p oder g/k unterscheiden',
      'genau eine richtige Antwort',
      'Position der richtigen Antwort gleichverteilt',
      'Bilder erscheinen nicht vor dem Lesen (Ü5, Ü9, Ü8)',
      'Ja/Nein-Quatschsätze sind nie Prüfaufgaben (nur zwei Antworten)',
      'keine zwei Antworten mit demselben Bild (Mama und Frau zeigen beide 👩): nie gemeinsam anbieten',
    ],
  };

  /* 4.6 Fehlerdiagnose. hinweis = Satz für den Elternbereich (Sie-Form, beobachtend, keine Diagnose); meldung:false = nur zählen */
  D.FEHLERARTEN = {
    V: { name: 'Selbstlaut verwechselt', beispiel: 'ma statt mo', ab: '3', reaktion: 'mehr Aufgaben mit festem Mitlaut und wechselndem Selbstlaut',
         hinweis: 'Die Selbstlaute a und o sind noch unsicher.', tipp: 'Zwei Karten mit demselben Mitlaut legen (ma, mo) und den Selbstlaut lange summen lassen.', meldung: true },
    K: { name: 'Mitlaut verwechselt', beispiel: 'lo statt mo', ab: '3', reaktion: 'Ü2 für das Paar einschieben',
         hinweis: 'Die Buchstaben m und l werden noch verwechselt.', tipp: 'Die beiden Buchstaben einzeln summen lassen: mmm mit geschlossenen Lippen, lll mit der Zunge oben.', meldung: true },
    D: { name: 'Dreher', beispiel: 'ma statt am', ab: '4b', reaktion: 'Rutsche mit Richtungspfeil, Ü6',
         hinweis: 'Die Leserichtung ist noch unsicher: Silben wie am und ma werden vertauscht.', tipp: 'Mit dem Finger von links nach rechts unter der Silbe entlangfahren, der erste Buchstabe wird zuerst gesprochen.', meldung: true },
    E: { name: 'Ende fehlt oder falsch', beispiel: 'Mu statt Mus', ab: '6', reaktion: 'schrittweises Anhängen',
         hinweis: 'Beim Lesen geht das Wortende noch manchmal verloren.', tipp: 'Erst die Silbe lesen, dann den letzten Buchstaben anhängen: Mu … Mus.', meldung: true },
    A: { name: 'nur der Anfang gelesen', beispiel: 'Bild mit gleichem Anfang gewählt', ab: '5a', reaktion: 'Ablenker mit gleichem Anfang häufiger, Tandem empfehlen',
         hinweis: 'Heute wurde eher nach dem ersten Buchstaben geraten als das ganze Wort gelesen.', tipp: 'Gemeinsam lesen und das Wort zu Ende lesen lassen, bevor das Bild gesucht wird.', meldung: true },
    T: { name: 'Team zerlegt', beispiel: 'e-i statt ei', ab: '8a', reaktion: 'Team-Karte pulsiert, Flo sagt den Team-Laut',
         hinweis: 'Buchstabenpaare wie ei werden noch Buchstabe für Buchstabe gelesen.', tipp: 'Das Paar mit einem Rahmen oder Bogen markieren und gemeinsam als einen Laut sprechen: ei wie in Eis.', meldung: true },
    R: { name: 'Ratemuster', beispiel: 'drei falsche Antworten in Folge in unter 2 Sekunden oder immer dieselbe Position', ab: '1', reaktion: 'Pause, eine leichte Aufgabe, dann weiter; diese Sitzung zählt nicht zur Wertung des Tages',
         hinweis: 'Heute wurde eher geraten. Besser eine Pause machen oder gemeinsam üben.', tipp: 'Kurz aufhören, morgen weitermachen. Im Tandem lesen lassen und zuhören.', meldung: true },
    S: { name: 'Verbinden gelingt noch nicht', beispiel: 'Laute einzeln richtig (Ü2 sicher), Ü5 nach H2 weiter falsch', ab: '3', reaktion: 'zurück zu Ü3/Ü4 und Ü11, Stufe schmaler',
         hinweis: 'Die Laute sind bekannt, das Verbinden zu Silben fällt noch schwer. Das ist ein häufiger Zwischenschritt.', tipp: 'Siehe im Leitfaden: „Laute dehnen, Silbenrutsche“ und „Zehn Minuten am Tag“.', meldung: true },
  };
  /* Verwechslungspaare werden je Paar gezählt (alphabetisch sortiert: 'a|o', 'm|n'); diese drei nie als Elternhinweis melden */
  D.FEHLERARTEN.dialektPaare = { 'b|p': { zaehlen: true, meldung: false }, 'd|t': { zaehlen: true, meldung: false }, 'g|k': { zaehlen: true, meldung: false },
    hinweis: 'Im bairischen Sprachraum sind d/t, b/p und g/k in der Aussprache oft kaum unterschieden: kein Lesefehler, keine Zusatzübung, kein Elternhinweis.' };

  /* 4.8 Coaching-Sätze für den Erwachsenen im Tandem (feste Texte, nur zum Lesen). wann: Auswahl nach Stufen/Art des Items. */
  D.COACHING = {
    allgemein: [
      { id: 'warten', text: 'Erst drei Sekunden warten. Nicht vorsagen.' },
      { id: 'finger', text: 'Tipp: Finger unter die Buchstaben, den ersten Laut lang summen lassen.' },
      { id: 'laute', text: 'Laute, keine Namen: mmm, nicht Em.' },
      { id: 'langsam', text: 'Langsam und richtig zählt als gelesen.' },
      { id: 'frust', text: 'Bei Frust: aufhören, morgen weiter. Das ist in Ordnung.' },
    ],
    je: [
      { id: 'stopp', text: 'T, P, K kurz ansetzen und gleich in den langen Selbstlaut gleiten: t-aaa, ta.', stufen: ['7a', '7b'] },
      { id: 'wort', text: 'Nach dem Erlesen fragen: Welches Wort ist das?', stufen: ['5a', '5b', '6', '7a', '7b', '8a', '8b', '9'], art: ['w'] },
      { id: 'wortnormal', text: 'Bei Wörtern das Wort zum Schluss einmal normal aussprechen lassen.', stufen: ['5a', '5b', '6', '7a', '7b', '8a', '8b'], art: ['w'] },
      { id: 'kennst', text: 'Hilfreiche Frage nach dem Lesen: Welches Wort kennst du, das so ähnlich klingt?', stufen: ['5a', '5b', '6', '7a', '7b'], art: ['w'] },
      { id: 'dreher', text: 'Bei am, im, um: Der Finger startet links beim Selbstlaut. Erst der Selbstlaut, dann der Mitlaut.', stufen: ['4b'], art: ['s'] },
      { id: 'ende', text: 'Zuerst die Silbe lesen, dann den letzten Buchstaben anhängen: Mu … Mus.', stufen: ['6'], art: ['w', 'q'] },
      { id: 'team', text: 'ei, au, sch, ie, ch, eu sind Teams: eine Karte, ein Laut. Nicht Buchstabe für Buchstabe lesen.', stufen: ['8a'] },
      { id: 'haeufung', text: 'Bei zwei Mitlauten hintereinander den ersten Laut halten und in den zweiten ziehen: fff-lll.', stufen: ['8b'] },
      { id: 'schwa', text: 'Das e am Wortende ist leise: Na-se, nicht Na-se-e.', stufen: ['5b'] },
      { id: 'zauber', text: 'Zaubersilben sind Quatsch und müssen nicht „Sinn“ ergeben: einfach Laut für Laut verbinden.', stufen: ['4a'], art: ['s'] },
      { id: 'quatsch', text: 'Quatschwörter sind keine echten Wörter. Hier kommt es nur darauf an, jeden Laut zu lesen.', art: ['q'] },
      { id: 'blitz', text: 'Blitzwörter sollen wiedererkannt werden. Kein Dehnen nötig, wiederholen ist erlaubt.', stufen: ['9'] },
      { id: 'satz', text: 'Satz zweimal lesen lassen: erst Wort für Wort, dann zusammen. Dann nach dem Inhalt fragen.', stufen: ['10'] },
      { id: 'dialekt', text: 'Die Aussprache der Familie gilt als richtig (d/t, b/p, g/k werden nicht als Fehler gewertet).', stufen: ['7a', '7b'] },
    ],
  };

  /* 4.1 Nr. 10: Alle Schwellen an EINER Stelle, Startwerte [C/M]; nach der Erprobung (AP-P) anpassen. */
  D.SCHWELLEN = {
    hinweis: 'Startwerte, keine Gewissheiten (Konzept 4.1 Nr. 10). Änderungen ändern keine schon vermerkten Wertungen und Aufstiege.',
    wertung: {
      minPruefaufgaben: 10,           // je Tag und Schreiber, nur Aufgaben der aktuellen Stufe
      quoteOhneHilfe: 0.9,            // ab 90 % ohne Hilfe
      quoteOhneHilfeStufe10: 0.8,     // Stufe 10: 80 %
      leseAnteilAb: '3',              // ab dieser Stufe mindestens leseAnteil Leseaufgaben (Ü5, Ü9, Satz-Bild)
      leseAnteil: 0.6,
      // tageFuerAufstieg (Wertungstage bis zum Aufstieg) steht je nach Lerntempo in SCHWELLEN.tempo
      tandemMinItems: 10, tandemQuote: 0.9,
    },
    /* Lerntempo (Einstellung der Eltern settings.lesenTempo, Konzept 4.7 „Lerntempo“): ALLE Werte, die bestimmen, wie schnell das Kind auf der Treppe aufsteigt, an EINER Stelle.
       Ohne Einstellung gilt `standard`. Der Kern bekommt den Namen als Argument (sitz.tempo, opts.tempo) und liest die Zahlen über K.tempoWerte(name).
       normal  = die ursprünglichen Werte (zwei Tage mit Wertung, zwei neue Elemente je Sitzung, Tor „Fach 1“, keine Mindestzeit).
       langsam = Standard: Das Kind spielt jeden Tag (ein bis zwei Sitzungen); der Aufstieg dauert deutlich länger, damit es nicht vom Material überholt wird (Startwerte bis AP-P).
       Ein Wechsel des Tempos ändert nie einen schon vermerkten Aufstieg (`sicher`), nur die Regeln für die Zukunft.
       tageFuerAufstieg / mindestKalendertage: je Stufe (Schlüssel `standard` für alle anderen). mindestKalendertage zählt ab dem Kalendertag der ersten Sitzung der Stufe
       (lesen.seit[stufe], der Starttag ist Tag 1). maxNeueElemente: neue Grapheme je Sitzung; neueNurErsteSitzung: nur die erste Sitzung eines Kalendertags (je Gerät) führt
       Neues ein. torFach: Fach im Karteikasten, in dem schon gesehene Elemente liegen müssen, bevor ein neues kommt (Fach 2 = an einem späteren Tag wiederholt richtig).
       aufstiegBrauchtWertungHeute: der Aufstieg (auch das Nachholen nach der Mindestzeit) geschieht nur an einem Tag, der selbst ein Tag mit Wertung ist: ein Kind, das an dem Tag
       versagt, steigt nicht auf, nur weil die Wertungstage Wochen zurückliegen.
       neueGraphemeVorAufstieg: die Zusatzbedingung verlangt zusätzlich, dass alle neuen Grapheme der Stufe eingeführt (im Karteikasten gesehen) sind. */
    tempo: {
      standard: 'langsam',
      namen: { normal: 'Normal', langsam: 'Langsam' },
      werte: {
        normal: {
          tageFuerAufstieg: { standard: 2 },
          mindestKalendertage: { standard: 0 },
          maxNeueElemente: 2, neueNurErsteSitzung: false, torFach: 1, aufstiegBrauchtWertungHeute: false, neueGraphemeVorAufstieg: false,
          teilung: { nachSitzungenOhneWertung: 3, elternhinweisNachSitzungen: 9 },
          abklaerung: { wochenVon: 6, wochenBis: 8, mindestSitzungen: 18 },
        },
        langsam: {
          tageFuerAufstieg: { standard: 5, '1': 3 },
          mindestKalendertage: { standard: 10, '1': 5, '2': 8, '3': 14, '4a': 10, '4b': 8 },
          maxNeueElemente: 1, neueNurErsteSitzung: true, torFach: 2, aufstiegBrauchtWertungHeute: true, neueGraphemeVorAufstieg: true,
          teilung: { nachSitzungenOhneWertung: 12, elternhinweisNachSitzungen: 20 },
          abklaerung: { wochenVon: 9, wochenBis: 12, mindestSitzungen: 27 },
        },
      },
    },
    antworten: { bisStufe5: 3, abStufe6: 4, quatschsatzAntworten: 2 },
    ratemuster: { falscheInFolge: 3, sekundenJeAufgabe: 2, gleichePosition: true },
    sitzung: {
      minutenMin: 8, minutenMax: 10, maxAufgaben: 24, tandemItems: 15, tandemAusAktuellerStufe: 12,
      tandemItemsEinBuchstabe: 5, // Tandem in Stufe 1, solange nur ein Buchstabe eingeführt ist (Tempo „langsam“, erster Tag): fünf statt fünfzehn gleiche Karten
      aufwaermenMinuten: 2, neuesMinuten: [4, 5], ausklangMinuten: 2,
      maxFaelligeKarten: 6, lautRoboterAufgaben: [2, 3], // neue Elemente je Sitzung: je nach Lerntempo in SCHWELLEN.tempo
      modellStufe2: { vor: [0, 4, 8] }, // Stufe 2: Ü3-Modell vor der 1., 5. und 9. Ü4-Prüfaufgabe (4.9: Wechsel aus Modell und Prüfaufgaben)
      sitzungenProTagAngeboten: 2, quoteZiel: [0.8, 0.9], quoteMischtSichereKartenUnter: 0.7, quoteMischtNeueKartenUeber: 0.95,
    },
    /* 4.6 „Reaktion der App“ (Konzept 4.6 Tabelle, 4.9): Fehler der letzten Sitzungstage lösen Zusatzaufgaben UM die Prüfaufgaben herum aus.
       fensterTage: der heutige Tag und der letzte frühere Sitzungstag, wenn er höchstens so viele Kalendertage zurückliegt.
       schwelle: Fehler je Art im Fenster, ab der reagiert wird (V und K je Paar). anzahl: Zusatzaufgaben je Art. maxGesamt: Obergrenze je Sitzung. */
    reaktion: { fensterTage: 7, schwelle: { V: 2, K: 2, D: 2, S: 1 }, anzahl: { V: 3, K: 2, D: 3, S: 4 }, maxGesamt: 6, tageAufbewahren: 14 },
    teilung: { maxZustand: 3, jeStufeHoechstensEinmal: true }, // nachSitzungenOhneWertung und elternhinweisNachSitzungen: je nach Lerntempo in SCHWELLEN.tempo
    abklaerung: { stufe: '3', hinweisText: 'Siehe LT.lesenDaten.ask, Zeile „sechs bis acht Wochen“ (je nach Lerntempo: Wochen, Sitzungen in SCHWELLEN.tempo).' },
    karteikasten: { fachAbstandTage: [0, 1, 2, 4, 8, 16], faecher: 6, startFach: 1, hoechstensFaecherProTag: 1, itemMax: 400, aufstiegAbFach: 2 },
    abstieg: { gibtEs: false, auffrischNachWiederholungenUnter: 0.6, wiederholungenInFolge: 2, mindestensAufgabenJeTag: 4 }, // mindestens 4 Wiederholungen einer sicheren Stufe an einem Tag, damit der Tag zählt
    tage: { hoechstensJeStufe: 60 }, // nachweis und kleinProbe behalten die 60 jüngsten Tage je Stufe (plus, solange eine Stufe nicht sicher ist, ihre Wertungstage); merge.js hält dieselbe Grenze
    zusatz: {
      '1': { tandemAlleGrapheme: true, ohneTandemUe2: [9, 10], jedesGraphemGrossUndKlein: true },
      '3': { kernsatzAbFach: 2 },
      '4a': { kvImKastenAbFach2: 16, von: 20 },
      '4b': { mindestensVkSilben: 5 },
      '5a': { verschiedeneWoerter: 12 },
      '5b': { verschiedeneWoerter: 6 },
      '6': { mindestensQuatschwoerter: 4 },
      '7a': { jeNeuemGraphemMindestensRichtig: 3 },
      '7b': { jeNeuemGraphemMindestensRichtig: 3 },
      '8a': { jeTeam: [4, 5], gesamt: [9, 10], hoechstensNeueTeamsJeSitzung: 2 },
      '8b': {},
      '9': { tandemVerschiedeneWoerter: 20, tandemMaxSitzungen: 2, tandemQuote: 0.9 },
      '10': { saetze: [8, 10] },
    },
    tandem: { knopfVerzoegerungMs: 1000, knoepfe: ['gelesen', 'mit Hilfe', 'noch nicht'], wertung: { gelesen: 'H0', mitHilfe: 'H2', nochNicht: 'H4' } },
    schrift: { klein: { ueberpruefungKleinProbe: [9, 10], ueberpruefungAufwaermenAufgaben: [5, 6] /* 5 je Sitzung, höchstens 6 beim Auffüllen auf 10 am Tag; das Konzept nennt „drei bis vier“, das ergäbe bei zwei Sitzungen höchstens 8 von nötigen 10 */ }, stufenAutomatik: ['2', '3', '4a', '4b'], buchAb: '5a' },
    hilfe: { stufen: ['H0', 'H1', 'H2', 'H3', 'H4'], zaehltAlsOhneHilfe: 'H0', zwillingsaufgabeNachAufgaben: [1, 2], uebersprungenWennClipFehlt: true },
    check: { dauerMinuten: [3, 5], nurAnheben: true },
    gebautBis: { nachAP6: '4b', nachAP7: '7b', nachAP11: '10' },
  };

  /* 4.4 Stufe 0: Lese-Check. Material und Startstufen-Tabelle. */
  D.LESECHECK = {
    teile: ['a', 'b', 'c', 'd', 'e', 'f'],
    // alleGross: Teil (a) bei „nur Großbuchstaben“ (Standard, Einstellung lesenSchrift): dieselben acht Buchstaben, alle in Großschrift, kein Kriterium `klein`
    a: { gross: ['S', 'N', 'I', 'E'], klein: ['m', 'a', 'l', 'o'], alleGross: ['S', 'N', 'I', 'E', 'M', 'A', 'L', 'O'], hinweis: 'Kleinbuchstaben m a l o: Kriterium 1 für `klein` (4.3), nur bei der Schrift „automatisch“' },
    b: { aufgaben: [{ wort: 'Mond', laut: 'm' }, { wort: 'Lama', laut: 'l' }, { wort: 'Oma', laut: 'o' }], frage: 'Womit fängt … an?' },
    c: { aufgaben: [{ clip: 'Mmmaaa.', ziel: 'ma', ablenker: ['mo', 'la'] }, { clip: 'Lllooo.', ziel: 'lo', ablenker: ['la', 'mo'] }, { clip: 'Sssiii.', ziel: 'si', ablenker: ['so', 'mi'] }] },
    d: { silben: ['sa', 'li', 'lu'], art: 'U5' }, // nie dieselben Silben wie in (c) (ma, lo, si und ihre Ablenker): sonst läse das Kind (d) aus dem Gedächtnis
    e: { woerter: ['Oma', 'Lama', 'Nase'], art: 'U9' },
    f: { saetze: ['Mama ruft Lea.', 'Wo ist Momo?'], art: 'SB' },
    /* höchster fehlerfreier Teil → Startstufe (e zählt nur, wenn d gelang; f nur, wenn e gelang) */
    startstufe: { keiner: '1', b: '1', a: '1', c: '2', d: '3', e: '5a', f: '9' },
    abbruch: 'Misslingt ein Leseteil (d, e, f), endet der Check dort mit einer leichten Aufgabe.',
    allein: { bis: 'd', nachAP7: 'e', nachAP11: 'f' },
  };

  /* 4.10 Nr. 6: Sperrliste für Quatschwörter und Klang-Normalisierung (Gleichklang mit Sperrwort verboten) */
  D.SPERRLISTE = {
    woerter: ['arsch', 'kack', 'kacke', 'kaka', 'pups', 'pipi', 'popo', 'titte', 'busen', 'scheisse', 'scheiss', 'mist', 'pimmel', 'penis', 'muschi', 'sex', 'fick', 'ficken', 'nutte', 'hure', 'sau', 'schlampe', 'idiot', 'doof', 'dumm', 'blod', 'trottel', 'depp', 'spast', 'nazi', 'hitler', 'tod', 'blut', 'kotz', 'kotzen', 'pisse', 'pinkel', 'furz', 'rotz', 'bumsen', 'pupu', 'lulu'],
    marken: ['nutella', 'lego', 'haribo', 'milka', 'nike', 'adidas', 'puma', 'fanta', 'cola', 'pepsi', 'sprite', 'lidl', 'aldi', 'rewe', 'netto', 'ikea', 'apple', 'iphone', 'google', 'tesla', 'kitkat', 'twix', 'snickers', 'playmobil', 'barbie', 'pokemon', 'disney', 'nintendo', 'sony', 'ritter', 'duplo', 'mars'],
    /* Klang-Normalisierung (in dieser Reihenfolge, auf Kleinschreibung ohne Umlautpunkte): danach doppelte Buchstaben zu einem,
       b/d/g am Wortende zu p/t/k. Zwei Wörter mit gleichem Ergebnis gelten als gleichklingend. */
    klang: [['sch', 'S'], ['ph', 'f'], ['ck', 'k'], ['ie', 'i'], ['ei', 'ai'], ['ey', 'ai'], ['eu', 'oi'], ['au', 'ao'], ['ss', 's'], ['ß', 's'], ['v', 'f'], ['y', 'i'], ['c', 'k'], ['dt', 't'], ['tz', 'z']],
    gleichklangRegel: 'Quatschwort darf nach der Klang-Normalisierung nicht mit einem Sperrwort oder echten Wort aus woerter, saetze, satzwoerter, blitz übereinstimmen.',
    /* Auch NAHE Klänge sind verboten: an genau einer Stelle m/n, d/t, b/p oder g/k vertauscht (nuschi ~ muschi, gola ~ cola),
       und keine Silbe eines Quatschworts darf selbst ein Sperrwort sein (sau-ma, ta-po). Bayern: g/k und d/t sind nicht sicher zu unterscheiden. */
    nahe: [['m', 'n'], ['d', 't'], ['b', 'p'], ['g', 'k']],
  };

  /* Reine Hilfsfunktionen für Kern, Lint-Aufruf und Tests */
  D.helfer = {
    zerlege, strukturSilbe, istVokal,
    /** 'Li-mo' → { text:'Limo', silben:['Li','mo'], grapheme:[['l','i'],['m','o']] } */
    zerlegeWort(wort) { const s = String(wort).split('-'); return { text: s.join(''), silben: s, grapheme: s.map(zerlege) }; },
    stufeIndex(id) { return STUFEN.indexOf(id); },
    erlaubteGrapheme,
    material,
    item,
    clip,
    /** erste vorhandene Aufnahme-Form (Text) einer Art für einen Item-Schlüssel, sonst null */
    aufnahme: clip,
    /** Gibt es für diese Stufe schon alle nötigen normalen Clips? (für „nur Tandem“ ) */
    nurTandem(key) { return !hatClip(key, 'n') && !hatClip(key, 'l'); },
  };
  D.BILDER = BILDER;
})();
