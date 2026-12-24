/* ==========================================================================
   LT.reise – „Flos Reise“: ein schrittweiser Lernpfad durch acht Orte.

   Didaktik (Spiralcurriculum nach Bruner, Mastery-Lernpfad):
   - Jede Fähigkeit taucht zuerst auf der leichtesten Stufe auf und kommt in
     späteren Kapiteln auf höherer Stufe wieder (z. B. Zählen 1 → Zählen 2 →
     Mengen vergleichen → Zahlenhaus → Rechnen).
   - Jedes Kapitel mischt die Lernwelten (Zahlen, Sprache, Formen, Denken,
     Wissen, Malen) → verschachteltes Üben statt Block-Üben.
   - Können statt „eine Runde reicht“: Eine Station gilt als geschafft, wenn
     die Runde zu mindestens 60 % auf Anhieb gelöst ist (PASS_SCORE, gespeichert
     als done = 'pass') ODER nach der zweiten beendeten Runde dieser Station
     (niemand hängt fest; done = 'tries' = nur durchgespielt). Darunter bleibt
     sie offen und die zweite Runde startet leichter: bei Spielen, deren Stufe
     darunter dieselbe Fertigkeit übt (STEP_DOWN), eine Stufe tiefer, sonst auf
     derselben Stufe mit weniger Auswahl (Engine startet mit flow −1, die
     Aufgabenstufe bleibt mindestens die Stationsstufe). Sterne und Sticker gibt
     es weiter für jede Runde (angstfrei). Filme und unbewertete Spiele gelten
     nach einer Runde als geschafft. Alte Stände (done = true) zählen als 'pass'.
   - Kapitel-Einleitung und Schatzkisten-Geschichte geben einen roten Faden
     (narratives Lernen) und belohnen mit einem Bonus-Sticker.

   Persönlicher Teil – „Flos Tipp“ (bis zu drei freiwillige Extra-Stationen,
   oben auf dem Reise-Bildschirm, aus den Daten des Kindes berechnet):
   - Wiederholen: gespieltes Spiel mit den meisten fälligen Inhalten (≥ 2,
     verteiltes Wiederholen, siehe LT.progress.itemSummary),
   - Üben: gespieltes Spiel aus dem schwächsten Bereich (Status 'practice'
     bzw. geringste Trefferquote), auf der aktuellen Stufe des Kindes,
   - Stärke: Erfolgsspiel (Status 'solid' bzw. hohe Trefferquote) für ein
     sicheres Erfolgserlebnis.
   Die Auswahl bleibt für den Tag stabil, blockiert die Reise nie und gibt
   nach der Runde ganz normal Sterne. Vor neuen Kapitel-Stationen gibt es
   bewusst nichts zusätzlich: Das Aufwärmen mit Bekanntem macht die Engine.

   Teil 2 „Flos Schulabenteuer“ (SCHOOL_CHAPTERS, Klasse 1): sieben Kapitel
   mit den Schulspielen und Film-Stationen ['film', filmId] (= Spiel
   'film-<filmId>' aus Flos Kino) direkt vor dem passenden Übungsspiel.
   Frei, sobald die Lernstufe „Klasse 1“ eingestellt oder Teil 1 geschafft
   ist (R.schoolUnlocked). Für die Vorschul-Stufe ist der Reiter „Teil 2“
   bis dahin ausgeblendet (R.part2Visible; bei „Alles freischalten“ sichtbar,
   dann nur zum Hineinschauen). Teil 2 speichert unter LT.store('reise-schule'). Das erste
   Kapitel („Startklar“, bridge) enthält die Kern-Grundlagen aus Teil 1 für
   Einsteiger mit „Klasse 1“. Eine Brücken-Station gilt als erledigt, wenn
   sie in Teil 1 BESTANDEN wurde ('pass'). Nach Teil 1 wird das Kapitel
   übersprungen – außer eine Brücken-Station wurde in Teil 1 nur durchgespielt
   ('tries'): Dann kommen hier alle nicht bestandenen Grundlagen nochmal,
   gerade für Kinder, denen sie schwerfielen.

   Fehlende Spiele (z. B. noch nicht vorhandene Forscherwelt-Reisen) werden
   einfach übersprungen. Gespeichert wird (Teil 1) in LT.store('reise'):
     { done: { 'spiel@stufe[:zusatz]': 'pass' | 'tries' (alt: true = 'pass') }, tries: { schlüssel: beendete Runden ohne „geschafft“ },
       chests: { kapitelId: true }, intros: { kapitelId: true },
       tips: { date, picks: { art: spielId }, done: { art: true }, told: { art: true }, hello } }

   Freischaltung (js/core/unlock.js, LT.unlock): Im freien Spiel ist nur frei, was das
   Kind auf seiner Reise kennengelernt hat. Helfer dafür: R.firstStation, R.doneLevels,
   R.doneGames, R.chapterDone; nach jeder geschafften Station und Schatzkiste ruft die
   Reise LT.unlock.refresh() auf. REQUIRES/🌱 unten gilt nur noch bei „Alles freischalten“.

   Freies Spiel (P10, weich gelenkt): REQUIRES nennt kleine Voraussetzungen
   (z. B. erstes-lesen ← buchstaben 1). R.ready(spiel) sagt, ob sie erfüllt
   sind; app.js sortiert „noch nicht bereite“ Spiele nach hinten (🌱) und das
   Tagesabenteuer wählt nur bereite Spiele – gesperrt wird nichts. Tippt das
   Kind auf der Insel ein 🌱-Spiel an, sagt Flo vorher einmal pro Spiel und Tag
   einen kurzen Tipp (R.sproutHint, alle Sätze: R.sproutTexts()).

   ALLE gesprochenen Sätze sind feste Texte (vorab aufgenommene Stimme).
   ========================================================================== */
(function () {
  'use strict';
  const LT = window.LT;
  const U = LT.util;
  const el = U.el;

  /* ------------------------------------------------------------------
     Kapitel und Stationen  [Spiel-ID, Stufe] oder [Spiel-ID, Stufe, params]
     params (optional) geht als ctx.params an das Spiel (siehe stationKey):
       letters: 'MAOL'  – Buchstaben-Paket (Lehrgang); Schlüssel 'buchstaben@1:MAOL'
       key: ''          – Schlüssel-Zusatz selbst festlegen ('' = keiner, alte Stände bleiben gültig)
       capLevel: true   – Anpassung innerhalb der Runde nie über die Stationsstufe
                          (bei letters automatisch, siehe LT.engine)
       bridge: true     – Brücken-Station in Teil 2: gilt als geschafft, wenn dasselbe Spiel
                          auf derselben Stufe in Teil 1 geschafft wurde
     Buchstaben-Lehrgang (Teil 1), Pakete mit höchstens 5 Buchstaben (bei 5 Aufgaben je Runde
     ist so jeder Buchstabe einmal Ziel): Paket 1 M A O L (Berge) → Laut→Buchstabe mit Anlautbild
     (Wüste) → Paket 2 S I E U (Eiswelt) → Paket 3 R N T H, Wiederholung aller zwölf und Anlaut
     hören → Buchstabe (Weltraum) → Groß/klein, Silben bauen (Laute zusammenschieben), erstes
     Lesen nur mit diesen zwölf Buchstaben,
     Paket 4 P D K F W (Schloss). Schulstart: Groß/klein mit 16 Buchstaben (Teil 2, Klasse).
     ------------------------------------------------------------------ */
  const LETTERS_P1 = 'MAOLSIEURNTH';
  /** Paket 4 (Schloss): die Mitlaute, die Silbenlesen 1 und Schreibwerkstatt 1 zusätzlich brauchen. */
  const LETTERS_P4 = 'PDKFW';
  /** Schulstart: Groß/klein für alle bis dahin eingeführten Buchstaben (Lese-Strang). */
  const LETTERS_SCHOOL = 'MAOLSIENRHUDFKPW';
  const LESE = { letters: LETTERS_P1, key: '' }; // Schlüssel bleibt 'erstes-lesen@1' (alte Stände)
  // Wiederholung der zwölf Buchstaben (Weltraum): Schlüssel bleibt 'buchstaben@1' – genau diese
  // zwölf (FREQ) übte die frühere Weltraum-Station ohne Paket (alte Stände bleiben geschafft).
  const ABC12 = { letters: LETTERS_P1, key: '' };
  /**
   * Spiele, deren Stufe L − 1 DIESELBE Fertigkeit leichter übt (kleinerer Zahlraum,
   * weniger Auswahl, kürzere Wörter). Nur hier startet die zweite Runde einer nicht
   * geschafften Station eine Stufe tiefer. Sonst (z. B. zehnerbruecke 4 = Minus → 3 = Plus,
   * rechenrakete 3 = Minus → 2 = Plus, buchstaben 4 = Anlaut hören → 3 = groß/klein,
   * Wissensreisen) bleibt die Stufe, und die Engine startet leichter (flow −1, Untergrenze
   * = Stationsstufe) – das hilft auch den vielen Stationen auf Stufe 1.
   * Steht bewusst oben: playPlan liest sie, also nie vor ihrer Initialisierung (TDZ).
   */
  const STEP_DOWN = {
    zaehlen: [2, 3], reime: [2], anlaut: [2], blitzblick: [2], silben: [2, 3], 'zahlen-erkennen': [2],
    'mengen-vergleich': [2], zahlenreihe: [2], memory: [2], 'bilder-sudoku': [2], rechnen: [2, 4],
    zehnerfeld: [2], silbenlesen: [2], schreibwerkstatt: [2, 3], 'zahlen-nachbarn': [2],
    blitzwoerter: [2, 3], zehnerbruecke: [2, 3], kaufladen: [2], aufgabenfamilie: [2],
    zahlenmauer: [2], satzbaumeister: [2], verdoppeln: [2],
  };
  const B = { bridge: true };
  const CAP = { capLevel: true };
  const BCAP = { bridge: true, capLevel: true };
  const CHAPTERS = [
    {
      id: 'wald',
      title: 'Zauberwald',
      icon: '🌳',
      color: '#2f9e5f',
      soft: '#dcf5e4',
      deco: ['🍄', '🦉', '🌲', '🦔', '🍂', '🐿️'],
      intro: 'Wir sind im Zauberwald. Hier wohnen kluge Eulen und flinke Eichhörnchen. Hilf mir, die Rätsel zu lösen!',
      story: 'Hurra, du hast alle Rätsel im Zauberwald gelöst! Die kluge Eule ist sehr stolz auf dich. Sie schenkt dir einen glitzernden Schatz. Komm mit, wir wandern weiter zum Bauernhof!',
      focus: 'Erste Schritte: Zählen bis 5, Farben, Reime hören, Gefühle, Silben klatschen, Merken, Schwungübungen, die erste Wissensreise und Umweltschutz im Wald.',
      stations: [['zaehlen', 1], ['farben', 1], ['reime', 1], ['w-schmetterling', 1], ['memory', 1], ['gefuehle', 1], ['silben', 1], ['w-umwelt', 1], ['nachspuren', 1]],
    },
    {
      id: 'hof',
      title: 'Bauernhof',
      icon: '🚜',
      color: '#e07b24',
      soft: '#ffecd6',
      deco: ['🐄', '🐔', '🌻', '🐷', '🐑', '🌾'],
      intro: 'Wir sind auf dem Bauernhof. Hier leben Kühe, Hühner und viele Tierkinder. Die Bäuerin braucht heute deine Hilfe!',
      story: 'Toll, du hast der Bäuerin überall geholfen! Die Tiere sind satt und zufrieden. Als Dank bekommst du einen Schatz. Jetzt reisen wir weiter ans Meer!',
      focus: 'Mengen auf einen Blick, Anlaute hören (Bilder), Grundformen, Klassifizieren, Raum-Lage-Begriffe, Ziffern 1 bis 5 (vor dem Zählen bis 10, damit die Ziffer-Antworten lesbar sind) sowie Tierkinder und Pflanzenwachstum.',
      stations: [['blitzblick', 1], ['w-tierkinder', 1], ['anlaut', 1], ['formen', 1], ['w-pflanzen', 1], ['zahlen-erkennen', 1], ['passt-nicht', 1], ['raumlage', 1], ['zaehlen', 2]],
    },
    {
      id: 'meer',
      title: 'Meeresküste',
      icon: '🏖️',
      color: '#1a8fc4',
      soft: '#d6effb',
      deco: ['🐚', '🦀', '⛵', '🐬', '🌊', '🐠'],
      intro: 'Wir sind an der Meeresküste. Hier rauschen die Wellen und Krabben laufen über den Sand. Lass uns zusammen den Strand erforschen!',
      story: 'Wunderbar, du hast die ganze Küste erforscht! Ein freundlicher Delfin bringt dir eine Schatzkiste. Darin liegt ein Geschenk für dich. Am Horizont sehen wir schon hohe Berge!',
      focus: 'Spirale: Reime, Anlaute (drei Bilder), Zählen (bis 10 durcheinander) und Tierkinder auf Stufe 2 bzw. 3. Neu: Mengen vergleichen, Muster fortsetzen, Figur-Grund-Wahrnehmung, Tier-Wissen und Lebensräume.',
      stations: [['mengen-vergleich', 1], ['reime', 2], ['w-lebensraeume', 1], ['anlaut', 2], ['muster', 1], ['tiere', 1], ['zaehlen', 3], ['w-tierkinder', 2], ['schatten', 1]],
    },
    {
      id: 'berge',
      title: 'Berge',
      icon: '⛰️',
      color: '#6f5fd0',
      soft: '#e6e2ff',
      deco: ['🦅', '🌲', '🐐', '☁️', '🏔️', '🌼'],
      intro: 'Wir sind in den Bergen. Hier oben ist die Luft frisch und klar. Gemeinsam klettern wir bis zum Gipfel!',
      story: 'Juhu, wir sind auf dem Gipfel angekommen! Von hier oben kann man ganz weit sehen. Ein Adler hat dir einen Schatz gebracht. Dort unten glitzert schon der Sand der Wüste!',
      focus: 'Spirale: Blitzblick und Silben auf Stufe 2. Neu: die ersten vier Buchstaben M, A, O, L (Buchstaben-Lehrgang, Paket 1), Größen ordnen, Gegenteile, Kim-Spiel, Zahlenreihe sowie die fünf Sinne und das Wetter.',
      stations: [['blitzblick', 2], ['silben', 2], ['w-sinne', 1], ['buchstaben', 1, { letters: 'MAOL' }], ['groessen', 1], ['gegensaetze', 1], ['was-fehlt', 1], ['w-wetter', 1], ['zahlenreihe', 1]],
    },
    {
      id: 'wueste',
      title: 'Wüste',
      icon: '🏜️',
      color: '#c98a12',
      soft: '#fff0c9',
      deco: ['🐪', '🌵', '☀️', '🦎', '🌴', '🦂'],
      intro: 'Wir sind in der Wüste. Hier ist es heiß und sandig. Die Kamele zeigen uns den Weg zur Oase.',
      story: 'Geschafft, wir haben die Oase gefunden! Das Kamel freut sich über das frische Wasser. Im Sand hast du eine Schatzkiste entdeckt. Jetzt wird es kalt, wir reisen in die Eiswelt!',
      focus: 'Spirale: Ziffern bis 10 und die Schmetterlings-Reise auf Stufe 2 (Fachbegriffe). Buchstaben-Lehrgang: zum gehörten Anlaut den Buchstaben wählen (Anlautbild, nur M, A, O, L). Neu: was in unserem Körper passiert, zeitliche Reihenfolgen, Tonfolgen merken, Dinosaurier, Zahlzerlegung und Punkte verbinden.',
      stations: [['zahlen-erkennen', 2], ['anlaut', 3, { letters: 'MAOL' }], ['w-koerper-innen', 1], ['reihenfolge', 1], ['w-schmetterling', 2], ['toene-merken', 1], ['w-dinos', 1], ['zahlenhaus', 1], ['punkte-verbinden', 1]],
    },
    {
      id: 'eis',
      title: 'Eiswelt',
      icon: '❄️',
      color: '#2aa3bd',
      soft: '#d8f4fa',
      deco: ['🐧', '❄️', '⛄', '🐋', '🧊', '🌨️'],
      intro: 'Wir sind in der Eiswelt. Hier ist alles weiß von Schnee und Eis. Die Pinguine wollen mit dir spielen!',
      story: 'Prima, die Pinguine sind begeistert von dir! Du hast alle Aufgaben im Schnee geschafft. Unter dem Eis wartet ein funkelnder Schatz. Jetzt fliegen wir mit einer Rakete ins Weltall!',
      focus: 'Spirale: Mengenvergleich auf Stufe 2. Buchstaben-Lehrgang, Paket 2: S, I, E, U. Neu: Jahreszeiten, Silben verbinden, Gesundheit, logisches Schließen, Oberbegriffe, Verkehrserziehung und erstes Rechnen (Plus bis 5).',
      stations: [['mengen-vergleich', 2], ['jahreszeiten', 1], ['roboter', 1], ['buchstaben', 1, { letters: 'SIEU' }], ['w-gesund', 1], ['bilder-sudoku', 1], ['oberbegriffe', 1], ['verkehr', 1], ['rechnen', 1]],
    },
    {
      id: 'weltall',
      title: 'Weltraum',
      icon: '🚀',
      color: '#3d3f9a',
      soft: '#e3e4ff',
      deco: ['🌙', '⭐', '🪐', '☄️', '🛰️', '✨'],
      intro: 'Wir sind im Weltraum. Hier funkeln die Sterne und die Erde ist ganz klein. Schnall dich an, die Sternenreise beginnt!',
      story: 'Super, du kennst dich jetzt im Weltraum aus! Wir haben Planeten und Sterne besucht. Ein Komet bringt dir einen Schatz. Nun landen wir beim Schloss des Wissens!',
      focus: 'Spirale: Zahlenreihe, Memory, Zahlenhaus und Jahreszeiten (Tagesablauf) auf Stufe 2, Silben klatschen mit langen Wörtern. Buchstaben-Lehrgang, Paket 3: R, N, T, H; danach Wiederholung aller zwölf Buchstaben und zum gehörten Anlaut den Buchstaben finden. Neu: das Weltall.',
      stations: [['zahlenreihe', 2], ['buchstaben', 1, { letters: 'RNTH' }], ['w-weltall', 1], ['silben', 3], ['buchstaben', 1, ABC12], ['memory', 2], ['buchstaben', 4, { letters: LETTERS_P1 }], ['jahreszeiten', 2], ['zahlenhaus', 2]],
    },
    {
      id: 'schloss',
      title: 'Schloss des Wissens',
      icon: '🏰',
      color: '#cf4a86',
      soft: '#ffe0ee',
      deco: ['👑', '📚', '🔭', '🎈', '🦄', '🎺'],
      intro: 'Wir sind am Schloss des Wissens. Hier warten die schwierigsten Rätsel der ganzen Reise. Du hast schon so viel gelernt, du schaffst das!',
      story: 'Hurra, du hast die ganze Reise geschafft! Im Schloss des Wissens feiern alle ein großes Fest. Du hast so viel gelernt und nie aufgegeben. Dafür bekommst du den größten Schatz!',
      focus: 'Meisterstufe: Helfer und Notruf, Rechnen (Plus bis 10) und Bilder-Sudoku auf Stufe 2, Groß- und Kleinbuchstaben der zwölf gelernten Buchstaben, Laute zu Silben zusammenschieben (Silben bauen), erstes Lesen mit genau diesen Buchstaben, Zehnerfreunde im Zahlenhaus, Buchstaben-Paket 4 (P, D, K, F, W – die braucht das erste Silbenlesen in der Schule) und zum Schluss die Uhr (volle Stunden).',
      stations: [['w-helfer', 1], ['rechnen', 2], ['buchstaben', 3, { letters: 'MAOLSIEURNTH' }], ['bilder-sudoku', 2], ['buchstaben', 6, { letters: LETTERS_P1 }], ['erstes-lesen', 1, LESE], ['zahlenhaus', 3, CAP], ['buchstaben', 1, { letters: LETTERS_P4 }], ['uhr', 1, CAP]],
    },
  ];
  CHAPTERS.find((c) => c.id === 'weltall').dark = true;

  /* ------------------------------------------------------------------
     Teil 2 – „Flos Schulabenteuer“ (Brücke Vorschule → Ende Klasse 1)
     Stationen wie oben [Spiel-ID, Stufe]; ['film', filmId] ist eine
     Film-Station (Spiel 'film-<filmId>' aus Flos Kino) und steht direkt
     vor dem passenden Übungsspiel. Spirale ohne Lücke: Jede Stufe > 1
     eines Spiels steht erst, wenn die Stufe darunter schon vorkam (Teil 1
     zählt mit; geprüft in tests/suites/checks.js). Bausteine:
     - Kapitel „Startklar“ (bridge): Kern-Grundlagen aus Teil 1 für
       Einsteiger mit „Klasse 1“ (Anlaut→Buchstabe, Zahlenhaus 2/3, Plus,
       Silben verbinden, erstes Lesen); nach Teil 1 übersprungen.
     - Lesen: Groß-/Kleinbuchstaben der 16 gelernten Buchstaben (Pakete 1–4)
       vor Silbenlesen 1 (Silbenlesen 1/2 gedeckelt); Silbenlesen 1→4 bis zum Markt, Lautpakete (Silbenlesen 4, Schreibwerkstatt 4)
       vor Blitzwörtern und Lesedetektiv, die sie verlangen.
     - Rechnen: Minus bis 5 vor Minus bis 10; Zwanzigerfeld und Bündeln
       (Zehnerfeld 3, Nachbarzahlen 2/3) vor der Rechenrakete; Zehnerfreunde
       (Zahlenhaus 3/4) und „Wie viele fehlen bis 10?“ (Zehnerfeld 5 mit
       goal 10) vor der Zehnerbrücke, Zwanzigerfeld in zwei Farben (Zehnerfeld 4)
       erst danach; Minus bis 20 ohne Übergang (Rechenrakete 3) vor Minus über
       die 10 im Schulfest.
     Filme stehen vor dem Spiel, dessen Stufe genau den Filminhalt übt
     (Zähne → Körper-Labor 3, Uhrzeit → Uhr 3, Igel → Jahreszeiten 3).
     Noch fehlende Spiele/Filme werden übersprungen und erscheinen
     automatisch, sobald es sie gibt.
     ------------------------------------------------------------------ */
  const SCHOOL_CHAPTERS = [
    {
      // Brücke für Einsteiger mit „Klasse 1“ (ohne Teil 1): die Kern-Grundlagen aus Teil 1.
      // Einleitung und Schatzkisten-Geschichte wie die anderen Kapitel; wer Teil 1
      // geschafft hat, findet das Kapitel schon erledigt (Brücken-Stationen, Kiste übersprungen).
      id: 'start',
      title: 'Startklar',
      icon: '✏️',
      color: '#f08c00',
      soft: '#fff4e0',
      deco: ['🎒', '✏️', '🔠', '🔢', '📐', '🍎'],
      bridge: true,
      intro: 'Bald beginnt die Schule! Vorher packen wir zusammen deinen Schulranzen. Wir üben Buchstaben, Zahlen und das erste Lesen. Dann bist du startklar!',
      story: 'Super, dein Schulranzen ist fertig gepackt! Du kennst schon viele Buchstaben und kannst prima rechnen. In deiner Federmappe liegt ein Schatz für dich. Jetzt beginnt dein erster Schultag!',
      focus: 'Brücke für Einsteiger mit der Lernstufe „Klasse 1“: Anlaut → Buchstabe, Anlaut hören → Buchstabe, Silben verbinden, Zahlzerlegung bis 10 und Zehnerfreunde, Plus bis 10, Laute zu Silben zusammenschieben, erstes Lesen, die Buchstaben P, D, K, F, W. Wer Teil 1 mit sicher gelösten Runden geschafft hat, findet dieses Kapitel schon erledigt; nur „durchgespielte“ Grundlagen kommen hier nochmal.',
      stations: [['anlaut', 3, B], ['zahlenhaus', 2, B], ['buchstaben', 4, B], ['rechnen', 1, B], ['roboter', 1, B], ['zahlenhaus', 3, BCAP], ['rechnen', 2, B], ['buchstaben', 6, { letters: LETTERS_P1, bridge: true }], ['erstes-lesen', 1, B], ['buchstaben', 1, { letters: LETTERS_P4, bridge: true }]],
    },
    {
      id: 'klasse',
      title: 'Erster Schultag',
      icon: '🎒',
      color: '#e8590c',
      soft: '#ffe8d6',
      deco: ['✏️', '📏', '🍎', '🖍️', '📓', '🧮'],
      intro: 'Heute ist dein erster Schultag! Wir sind im Klassenzimmer. Hier lernen wir rechnen, lesen und den sicheren Schulweg. Ich bin schon ganz aufgeregt!',
      story: 'Hurra, dein erster Schultag war ein voller Erfolg! Die Lehrerin ist sehr stolz auf dich. In deiner Schultüte liegt ein Schatz. Jetzt gehen wir in die Bücherei!',
      focus: 'Schulstart: Zehnerfeld und Kraft der Fünf, Groß- und Kleinbuchstaben der 16 bis dahin gelernten Buchstaben (vor dem ersten Silbenlesen), Silben lesen (offene Silben), Minus bis 5, Nachbarzahlen bis 10, Zehnerfreunde im Zahlenhaus, sicherer Schulweg. Erklärfilme: Kraft der Zehn, Silben, Schulweg.',
      stations: [['film', 'kraft-der-zehn'], ['zehnerfeld', 1], ['buchstaben', 3, { letters: LETTERS_SCHOOL }], ['film', 'silben'], ['silbenlesen', 1, CAP], ['rechnen', 3], ['zahlen-nachbarn', 1], ['film', 'schulweg'], ['schulweg', 1], ['zahlenhaus', 4]],
    },
    {
      id: 'buecherei',
      title: 'Bücherei',
      icon: '📚',
      color: '#5f3dc4',
      soft: '#e5dbff',
      deco: ['📖', '🦉', '🔖', '🐛', '📚', '🪑'],
      intro: 'Wir sind in der Bücherei. Hier stehen ganz viele Bücher mit spannenden Geschichten. Der Bücherwurm zeigt uns, wie man Wörter liest und schreibt. Und in einem Sachbuch entdecken wir unsere Sinne.',
      story: 'Toll, du hast in der Bücherei schon richtig viel gelesen! Der Bücherwurm schenkt dir ein Lesezeichen und einen Schatz. Komm mit, wir gehen auf den Marktplatz!',
      focus: 'Wörter lautgetreu schreiben (Erklärfilm), dreisilbige Wörter lesen, Minus bis 10, Zehnerfeld schneller, Laute im Wort finden (Anfang, Mitte, Ende), Nachbarzahlen 10 bis 20, die fünf Sinne (mit Bild, dann nur mit Text).',
      stations: [['film', 'wort-schreiben'], ['schreibwerkstatt', 1], ['rechnen', 4], ['silbenlesen', 2, CAP], ['zehnerfeld', 2], ['hoerkoenig', 1], ['schreibwerkstatt', 2], ['zahlen-nachbarn', 2], ['koerperlabor', 1], ['koerperlabor', 2]],
    },
    {
      id: 'markt',
      title: 'Marktplatz',
      icon: '🛒',
      color: '#2f9e44',
      soft: '#d3f9d8',
      deco: ['🍎', '🥕', '🧀', '💶', '🌻', '🥨'],
      intro: 'Wir sind auf dem Marktplatz. Hier gibt es Äpfel, Brezeln und Blumen. Heute bezahlen wir mit Geld und rechnen ganz schlau.',
      story: 'Super, du hast auf dem Markt prima eingekauft und richtig bezahlt! Die Marktfrau schenkt dir einen roten Apfel und einen Schatz. Jetzt besuchen wir das Forscherlabor!',
      focus: 'Geld erkennen und bezahlen (Erklärfilm), Zwanzigerfeld und Bündeln (Zehner und Einer) als Grundlage, dann Plus bis 20 mit der „kleinen Schwester“-Aufgabe, Verdoppeln (Erklärfilm), geschlossene Silben und Lautpakete (sch, ei, au, ie) lesen, Konsonantenhäufungen schreiben.',
      stations: [['film', 'geld'], ['kaufladen', 1], ['zehnerfeld', 3], ['zahlen-nachbarn', 3], ['silbenlesen', 3], ['film', 'verdoppeln'], ['verdoppeln', 1], ['rechenrakete', 1], ['silbenlesen', 4], ['schreibwerkstatt', 3]],
    },
    {
      id: 'labor',
      title: 'Forscherlabor',
      icon: '🔬',
      color: '#1971c2',
      soft: '#d0ebff',
      deco: ['🧪', '🔍', '💧', '🧲', '🦷', '⚗️'],
      intro: 'Wir sind im Forscherlabor. Hier machen wir Experimente wie echte Forscher. Wir vermuten, probieren aus und erklären.',
      story: 'Wunderbar, du bist ein echter Forscher! Alle Experimente haben geklappt. Im Labor wartet ein glitzernder Schatz auf dich. Jetzt gehen wir in den Schulgarten!',
      focus: 'Lautpakete schreiben, Schwimmen und Sinken, Zähne putzen mit KAI und Zahnwissen (je mit Erklärfilm), erste Blitzwörter und Wort–Bild lesen (jetzt mit Lautpaketen), Plus bis 20 ohne Bild, Sätze bauen (Erklärfilm Satz-Zug: Großschreibung und Punkt).',
      stations: [['schreibwerkstatt', 4], ['film', 'schwimmen-sinken'], ['schwimmen-sinken', 1], ['blitzwoerter', 1], ['film', 'zaehne'], ['koerperlabor', 3], ['lesedetektiv', 1], ['rechenrakete', 2], ['film', 'satz-zug'], ['satzbaumeister', 1]],
    },
    {
      id: 'garten',
      title: 'Schulgarten',
      icon: '🌳',
      color: '#5c940d',
      soft: '#e9fac8',
      deco: ['🌱', '🐞', '🦔', '🍂', '🌻', '🐝'],
      intro: 'Wir sind im Schulgarten. Hier wachsen Blumen und Gemüse, und unter dem Laub wohnt ein kleiner Igel. Komm, wir helfen beim Gärtnern!',
      story: 'Prima, der Schulgarten blüht und der Igel hat ein warmes Nest! Du hast fleißig geholfen. Unter den Blättern liegt ein Schatz für dich. Jetzt machen wir einen Klassenausflug!',
      focus: 'Vor dem Zehnerübergang: „Wie viele fehlen bis 10?“ (Ergänzen bis 10), dann die Brücke 9 + x (Erklärfilm) und zwei Farben im Zwanzigerfeld („erst die Zehn voll“), Tiere im Winter (Erklärfilm) und der Jahreskreislauf, Müll trennen, Namenwörter erkennen, Tausch- und Umkehraufgaben, mehr Blitzwörter.',
      stations: [['zehnerfeld', 5, { goal: 10 }], ['film', 'ueber-die-zehn'], ['zehnerbruecke', 1], ['zehnerfeld', 4], ['film', 'igel-winter'], ['jahreszeiten', 3], ['muell', 1], ['wortarten', 1], ['aufgabenfamilie', 1], ['blitzwoerter', 2]],
    },
    {
      id: 'ausflug',
      title: 'Klassenausflug',
      icon: '🚌',
      color: '#e67700',
      soft: '#fff3bf',
      deco: ['🚌', '🗺️', '🥪', '⏰', '🦆', '🌳'],
      intro: 'Heute machen wir einen Klassenausflug! Wir fahren mit dem Bus in den Park. Damit wir den Bus zurück nicht verpassen, schauen wir oft auf die Uhr.',
      story: 'Juhu, was für ein schöner Ausflug! Alle Kinder sind pünktlich wieder am Bus. Der Busfahrer hat einen Schatz für dich. Jetzt feiern wir das große Schulfest!',
      focus: 'Uhr ablesen mit vollen Stunden, dann volle und halbe Stunden (Erklärfilm), Zehnerübergang mit 7 und 8, Rechengeschichten, Sätze sinnentnehmend lesen, Zahlenmauern bis 10, Geld mit Schein, Aufgabenfamilien ohne Bilder, Selbstlaute und Lautzahl hören.',
      stations: [['uhr', 2], ['film', 'uhrzeit'], ['uhr', 3], ['zehnerbruecke', 2], ['sachrechnen', 1], ['lesedetektiv', 2], ['zahlenmauer', 1], ['kaufladen', 2], ['aufgabenfamilie', 2], ['hoerkoenig', 2]],
    },
    {
      id: 'fest',
      title: 'Schulfest',
      icon: '🏆',
      color: '#d6336c',
      soft: '#ffdeeb',
      deco: ['🎈', '🎪', '🎉', '🥇', '🎵', '🍰'],
      intro: 'Heute ist das große Schulfest! Es gibt Spiele, Musik und Kuchen. Hier warten die schwierigsten Aufgaben des Schuljahres. Du hast so viel gelernt, du schaffst das!',
      story: 'Hurra, du hast das ganze Schulabenteuer geschafft! Beim Schulfest jubeln alle Kinder für dich. Du hast so viel gelernt und nie aufgegeben. Dafür bekommst du den größten Schatz!',
      focus: 'Meisterstufe Klasse 1: Zehnerübergang frei, Minus mit der „kleinen Schwester“ (17 − 4, ohne Übergang), Zahlenmauern bis 20, Blitzwörter, Präpositionen lesen, Rechengeschichten mit Wegnehmen, dann Minus über die 10 (13 − 5) und Aufgabenfamilien bis 20, längere Sätze bauen, Verdoppeln bis 10 + 10.',
      stations: [['zehnerbruecke', 3], ['rechenrakete', 3], ['blitzwoerter', 3], ['zahlenmauer', 2], ['lesedetektiv', 3], ['sachrechnen', 2], ['zehnerbruecke', 4], ['aufgabenfamilie', 3], ['satzbaumeister', 2], ['verdoppeln', 2]],
    },
  ];

  /* Teile der Reise. Teil 1 speichert weiter unter 'reise' (bestehender
     Fortschritt bleibt erhalten), Teil 2 unter 'reise-schule'. */
  const JOURNEYS = {
    reise: {
      id: 'reise', part: 1, store: 'reise', title: 'Flos Reise', tab: 'Teil 1: Flos Reise', icon: '🗺️', goal: '🏰',
      area: '#ef7d32', areaSoft: '#ffe6d3', className: '', chapters: CHAPTERS, say: {},
    },
    schule: {
      id: 'schule', part: 2, store: 'reise-schule', title: 'Flos Schulabenteuer', tab: 'Teil 2: Schulabenteuer', icon: '🎒', goal: '🏆',
      area: '#1c7ed6', areaSoft: '#dbeafe', className: 'is-schule', chapters: SCHOOL_CHAPTERS,
      say: {
        welcome: 'Das ist unser Schulabenteuer! Tippe auf die leuchtende Station.',
        back: 'Weiter geht unser Schulabenteuer! Tippe auf die leuchtende Station.',
        tap: 'Tippe auf die leuchtende Station! Dort geht unser Schulabenteuer weiter.',
        finished: 'Du hast das ganze Schulabenteuer geschafft! Du bist ein echtes Schulkind. Du kannst jede Station nochmal spielen.',
        tipThanks: 'Toll, du hast meinen Tipp gespielt! Weiter geht unser Schulabenteuer.',
      },
    },
  };
  const JOURNEY_IDS = Object.keys(JOURNEYS);
  const J = (jid) => JOURNEYS[jid] || JOURNEYS.reise;

  /* ------------------------------------------------------------------
     Feste Sätze
     ------------------------------------------------------------------ */
  const SAY = {
    welcome: 'Das ist unsere große Reise! Tippe auf die leuchtende Station.',
    back: 'Weiter geht unsere Reise! Tippe auf die leuchtende Station.',
    hop: [
      'Super gemacht! Ich hüpfe schon zur nächsten Station.',
      'Toll, wieder eine Station geschafft! Weiter geht es!',
      'Prima! Komm mit, wir gehen weiter!',
      'Klasse! Siehst du, wie ich hüpfe? Auf zur nächsten Station!',
    ],
    tap: 'Tippe auf die leuchtende Station! Dort geht unsere Reise weiter.',
    locked: 'Diese Station ist noch verschlossen. Spiel zuerst die leuchtende Station!',
    veiled: 'Dieser Ort ist noch hinter den Wolken versteckt. Schaffe zuerst die Stationen davor!',
    chestLocked: 'Diese Schatzkiste öffnet sich, wenn du alle Stationen geschafft hast.',
    chestReady: 'Du hast alle Stationen geschafft! Tippe auf die Schatzkiste!',
    chestOpened: 'Diese Schatzkiste hast du schon geöffnet.',
    sticker: 'Du bekommst einen Bonus-Sticker für dein Album!',
    stickerFull: 'Du hast schon alle Sticker gesammelt! Du bist ein Superstar!',
    reveal: 'Schau mal, ein neuer Ort ist aufgetaucht!',
    finished: 'Du hast die ganze Reise geschafft! Du kannst jede Station nochmal spielen.',
    replay: 'Das hast du schon geschafft. Wir spielen es gerne nochmal!',
    // Flos Tipp (persönliche Extra-Stationen)
    tipsHello: 'Oben habe ich heute Extra-Tipps für dich. Tippe darauf, wenn du magst.',
    tipsHead: 'Das sind meine Tipps für dich. Du kannst sie spielen, wenn du magst. Die Reise geht auch ohne sie weiter.',
    tipReview: 'Hier üben wir etwas, das du schon kennst, damit du es nicht vergisst.',
    tipPractice: 'Hier üben wir noch ein bisschen. Mit jedem Üben wird es leichter.',
    tipStrength: 'Das kannst du schon richtig gut! Zeig mir, wie toll du das machst.',
    tipDone: 'Diesen Tipp hast du heute schon gespielt. Wir spielen ihn gerne nochmal!',
    tipThanks: 'Toll, du hast meinen Tipp gespielt! Weiter geht unsere Reise.',
    // Teil 1 / Teil 2
    part1: 'Das ist Teil eins: Flos große Reise.',
    part2: 'Das ist Teil zwei: Flos Schulabenteuer.',
    part2Locked: 'Das Schulabenteuer ist für Schulkinder. Schaffe zuerst Teil eins. Hineinschauen darfst du aber schon!',
    part2Reveal: 'Und weißt du was? Jetzt beginnt Teil zwei: Flos Schulabenteuer!',
    // Ziel-Knoten antippen (Konzept „Nichtleser“ 3.7, S-RE2; ganz aufgenommen in app-6)
    goal: 'Hier wartet der Schatz.',
  };
  /* Neue, noch nicht ganz aufgenommene Sätze stehen hier statt in SAY, damit R.speechTexts()
     (Stimm-Test „ganz aufgenommen“) grün bleibt. Nach der Aufnahme in SAY verschieben.
     Liste: R.newSpeechTexts(). */
  const SAY_NEW = {};
  const sayOf = (jid, k) => J(jid).say[k] || SAY[k];
  const TIP_KINDS = [
    { kind: 'review', badge: '🔁', label: 'Wiederholen', say: 'tipReview', color: '#2f9e5f' },
    { kind: 'practice', badge: '💪', label: 'Üben', say: 'tipPractice', color: '#1a8fc4' },
    { kind: 'strength', badge: '⭐', label: 'Stärke', say: 'tipStrength', color: '#e0a100' },
  ];

  /* ------------------------------------------------------------------
     Zustand
     ------------------------------------------------------------------ */
  function load(jid) {
    const s = LT.store.get(J(jid).store, null);
    if (LT.store.track) LT.store.track(J(jid).store); // Grundlage, um einen zweiten Tab zu erkennen (LT.store.set führt zusammen)
    const st = s && typeof s === 'object' ? s : {};
    st.done = st.done || {};
    st.chests = st.chests || {};
    st.intros = st.intros || {};
    st.tries = st.tries && typeof st.tries === 'object' ? st.tries : {};
    return st;
  }
  /** Tages-Zustand der Tipps (gemeinsam für beide Teile, gespeichert bei Teil 1). */
  function tipState() {
    const st = S('reise');
    const today = U.today();
    if (!st.tips || typeof st.tips !== 'object' || st.tips.date !== today) st.tips = { date: today, picks: {}, done: {}, told: {}, hello: false };
    const t = st.tips;
    t.picks = t.picks || {};
    t.done = t.done || {};
    t.told = t.told || {};
    return t;
  }
  const states = {};
  const S = (jid = 'reise') => { jid = J(jid).id; return states[jid] || (states[jid] = load(jid)); };
  const save = (jid = 'reise') => {
    const id = J(jid).id;
    const w = LT.store.set(J(jid).store, S(jid)); // hat ein anderer Tab inzwischen geschrieben, kommt der zusammengeführte Stand zurück
    if (w && w !== states[id]) states[id] = w;
    return w;
  };

  /** Mindest-Trefferquote (auf Anhieb), ab der eine Station als geschafft gilt. */
  const PASS_SCORE = 0.6;
  /** Spätestens nach so vielen beendeten Runden gilt eine Station als geschafft. */
  const MAX_TRIES = 2;
  /** params, die den Fortschrittsschlüssel nicht verändern (Steuerung, kein anderer Inhalt). */
  const KEY_SKIP = ['capLevel', 'bridge', 'key'];
  /**
   * Fortschrittsschlüssel einer Station: 'spiel@stufe' bzw. mit Parametern
   * 'spiel@stufe:zusatz'. Zusatz = params.key (falls angegeben, '' = keiner),
   * sonst params.letters, sonst die übrigen Werte (ohne KEY_SKIP) nach Namen sortiert.
   */
  function stationKey(game, level, params) {
    const base = game + '@' + level;
    const p = params && typeof params === 'object' ? params : null;
    if (!p) return base;
    let extra;
    if (p.key != null) extra = String(p.key);
    else if (p.letters != null) extra = String(p.letters);
    else extra = Object.keys(p).filter((k) => !KEY_SKIP.includes(k)).sort().map((k) => String(p[k])).join(',');
    return extra ? base + ':' + extra : base;
  }
  const keyOf = stationKey;
  /** Station aus der Liste: [spiel, stufe, params?] oder ['film', filmId]. */
  const parseStation = ([g, lv, params]) => (g === 'film'
    ? { game: 'film-' + lv, level: 1, kind: 'film', params: null }
    : { game: g, level: lv, kind: 'game', params: params && typeof params === 'object' ? params : null });
  /** params, die das Spiel bekommt (ohne reine Reise-Steuerung). */
  function gameParams(params) {
    const out = {};
    if (params) Object.keys(params).forEach((k) => { if (k !== 'bridge' && k !== 'key') out[k] = params[k]; });
    return out;
  }

  /** Kapitel mit den vorhandenen Stationen (fehlende Spiele werden übersprungen). */
  function chapters(jid = 'reise') {
    return J(jid).chapters.map((ch, index) => {
      const stations = ch.stations
        .map(parseStation)
        .filter((s) => LT.games[s.game] && LT.games[s.game].type !== 'free')
        .map((s) => ({
          game: s.game, kind: s.kind, level: U.clamp(s.level, 1, LT.games[s.game].levels || 1),
          key: keyOf(s.game, s.level, s.params), params: s.params, bridge: !!(s.params && s.params.bridge),
          def: LT.games[s.game], journey: J(jid).id,
        }));
      return Object.assign({}, ch, { index, stations, journey: J(jid).id });
    }).filter((ch) => ch.stations.length);
  }

  /** Gespeicherter done-Wert = bestanden? ('pass'; alte Stände: true) – 'tries' = nur durchgespielt. */
  const isPass = (v) => v === true || v === 'pass';
  /**
   * Brücken-Station: in Teil 1 dasselbe Spiel auf derselben Stufe BESTANDEN?
   * Mit Buchstaben-Paket (params.letters) zählt nur genau dieses Paket, sonst jedes.
   */
  function part1Value(s) {
    const d = S('reise').done;
    const letters = s.params && s.params.letters;
    const base = s.game + '@' + s.level;
    const keys = letters ? [stationKey(s.game, s.level, { letters })] : Object.keys(d).filter((k) => k === base || k.startsWith(base + ':'));
    const vals = keys.map((k) => d[k]).filter(Boolean);
    return vals.some(isPass) ? 'pass' : vals.length ? 'tries' : null;
  }
  const doneInPart1 = (s) => part1Value(s) === 'pass';
  /** Brücken-Station, die in Teil 1 nur durchgespielt (nicht bestanden) wurde? */
  const onlyTriedInPart1 = (s) => part1Value(s) === 'tries';
  /** Station geschafft (eigener Fortschritt, bei Brücken-Stationen auch aus Teil 1). */
  function isDone(st, s) {
    return !!st.done[s.key] || (s.bridge && s.journey !== 'reise' && doneInPart1(s));
  }

  /** Vollständige Lage eines Teils der Reise: Status je Kapitel und Station. */
  function situation(jid = 'reise') {
    const st = S(jid);
    const chs = chapters(jid);
    let current = null; // { chapter, station | 'chest' }
    const p1 = jid !== 'reise' && part1Done();
    chs.forEach((ch, i) => {
      // Brücken-Kapitel: nach geschafftem Teil 1 übersprungen (ohne Kiste) – aber nicht, solange
      // eine seiner Stationen in Teil 1 nur durchgespielt wurde ('tries', unter 60 %): Dann bleibt es
      // das aktuelle Kapitel, und genau diese Grundlagen (alles nicht Bestandene) kommen nochmal.
      // (Alte Stände kennen kein 'tries' – wer Teil 1 dort geschafft hat, überspringt es weiter.)
      ch.skipped = !!(ch.bridge && p1 && !st.chests[ch.id] && !ch.stations.some((s) => !st.done[s.key] && onlyTriedInPart1(s)));
      ch.opened = !!st.chests[ch.id] || ch.skipped;
      // Ein schon erreichtes Kapitel bleibt erreichbar, auch wenn davor neue Stationen
      // oder ein neues Kapitel dazugekommen sind (geänderte Stationslisten, alte Spielstände).
      ch.reached = !!(st.chests[ch.id] || st.intros[ch.id]);
      ch.unlocked = i === 0 || chs[i - 1].opened || ch.reached;
      ch.doneCount = ch.stations.filter((s) => isDone(st, s)).length;
      ch.complete = ch.doneCount === ch.stations.length;
      const isCur = !current && ch.unlocked && !ch.opened;
      const firstOpen = ch.stations.findIndex((s) => !isDone(st, s));
      ch.stations.forEach((s, k) => {
        if (isDone(st, s)) s.state = 'done';
        else if (!ch.unlocked) s.state = 'locked';
        else if (ch.opened) s.state = 'open'; // nachträglich hinzugekommenes Spiel in einem fertigen Kapitel
        else if (k === firstOpen) s.state = isCur ? 'current' : 'open';
        else s.state = 'locked';
        s.tries = st.tries[s.key] || 0;
      });
      if (isCur) {
        ch.isCurrent = true;
        current = { chapter: ch, station: ch.complete ? 'chest' : ch.stations[firstOpen] };
      }
    });
    const all = chs.flatMap((c) => c.stations);
    return {
      journey: J(jid).id,
      chapters: chs,
      current,
      total: all.length,
      done: all.filter((s) => isDone(st, s)).length,
      finished: !current,
    };
  }

  /** Teil 1 ganz geschafft? (alle Schatzkisten der acht Kapitel geöffnet) */
  function part1Done() {
    const st = S('reise');
    return CHAPTERS.every((c) => st.chests[c.id]);
  }
  /** Schul-Reihe und Teil 2 frei: Lernstufe „Klasse 1“ oder höher (Rang ≥ 1) ODER Teil 1 geschafft. */
  function schoolUnlocked() {
    const s = LT.progress && LT.progress.settings ? LT.progress.settings() : {};
    return (LT.progress.STAGE_RANK[s.stage] || 0) >= 1 || part1Done();
  }

  /* ------------------------------------------------------------------
     Voraussetzungen fürs freie Spiel (weich: sortieren und Tagesabenteuer, nie sperren)
     spiel: [[vorher-spiel, mindest-stufe], …] – erfüllt, wenn JEDE Voraussetzung erfüllt ist:
     das Vorher-Spiel wurde auf dieser Stufe (oder höher) gespielt bzw. die Stufe erreicht,
     oder eine Reise-Station dieses Spiels ab dieser Stufe ist geschafft.
     ------------------------------------------------------------------ */
  const REQUIRES = {
    'erstes-lesen': [['buchstaben', 1]],
    buchstaben: [['anlaut', 1]],
    rechnen: [['zahlenhaus', 1]],
    'zahlenhaus': [['zaehlen', 2]],
    'silbenlesen': [['buchstaben', 3]],
    'blitzwoerter': [['buchstaben', 3]],
    'lesedetektiv': [['silbenlesen', 2]],
    'schreibwerkstatt': [['anlaut', 3]],
    'satzbaumeister': [['blitzwoerter', 1]],
    'rechenrakete': [['zehnerfeld', 3]],
    'zehnerbruecke': [['zahlenhaus', 3], ['zehnerfeld', 1]],
    'zahlenmauer': [['rechnen', 2]],
    'aufgabenfamilie': [['rechnen', 3]],
    'sachrechnen': [['rechnen', 2]],
    'uhr': [['zahlen-erkennen', 2]],
  };
  /** Wurde gameId mindestens auf Stufe level gespielt (Fortschritt oder Reise-Station)? */
  function reachedLevel(gameId, level) {
    const P = LT.progress;
    const rec = P && P.profile && P.profile.games ? P.profile.games[gameId] : null;
    if (rec && rec.rounds > 0) {
      if ((rec.maxLevelReached || rec.level || 1) >= level) return true;
      if ((rec.history || []).some((h) => h && h.level >= level)) return true;
    }
    return JOURNEY_IDS.some((jid) => {
      const d = S(jid).done;
      return Object.keys(d).some((k) => {
        if (!d[k]) return false;
        const m = /^(.+)@(\d+)/.exec(k);
        return !!m && m[1] === gameId && Number(m[2]) >= level;
      });
    });
  }
  /** { ready, missing: [[spiel, stufe], …] } – Voraussetzungen von gameId erfüllt? */
  function readiness(gameId) {
    const req = (REQUIRES[gameId] || []).filter(([g]) => LT.games[g]);
    const missing = req.filter(([g, lv]) => !reachedLevel(g, lv));
    return { ready: !missing.length, missing };
  }

  /* ------------------------------------------------------------------
     Flos Tipp: persönliche Extra-Stationen aus den Lerndaten
     ------------------------------------------------------------------ */
  function playedGames() {
    const recs = LT.progress.profile.games || {};
    return LT.gameOrder.map((id) => LT.games[id])
      .filter((d) => d && d.type !== 'free' && d.area !== 'kino' && recs[d.id] && recs[d.id].rounds > 0);
  }
  const accOf = (id) => {
    const a = LT.progress.accuracy(id);
    return a == null ? 0.5 : a;
  };
  const CHOOSE = {
    // meiste fällige Inhalte (mindestens 2)
    review(cands) {
      let best = null;
      let bestDue = 1;
      cands.forEach((d) => {
        const due = LT.progress.itemSummary(d.id).due;
        if (due > bestDue) { best = d; bestDue = due; }
      });
      return best;
    },
    // schwächster Bereich: zuerst Spiele mit Status „üben“, dann geringste Trefferquote
    practice(cands, all) {
      const P = LT.progress;
      const areaAcc = {};
      all.forEach((d) => { (areaAcc[d.area] = areaAcc[d.area] || []).push(accOf(d.id)); });
      Object.keys(areaAcc).forEach((a) => { areaAcc[a] = U.sum(areaAcc[a]) / areaAcc[a].length; });
      const list = cands.filter((d) => P.status(d.id) !== 'solid');
      list.sort((a, b) => (P.status(a.id) === 'practice' ? 0 : 1) - (P.status(b.id) === 'practice' ? 0 : 1)
        || areaAcc[a.area] - areaAcc[b.area]
        || accOf(a.id) - accOf(b.id));
      return list[0] || null;
    },
    // Erfolgsspiel: sicher gekonnt oder hohe Trefferquote, gern oft gespielt
    strength(cands) {
      const P = LT.progress;
      const recs = P.profile.games;
      const list = cands.filter((d) => P.status(d.id) === 'solid' || (P.accuracy(d.id) != null && P.accuracy(d.id) >= 0.75));
      list.sort((a, b) => (P.status(a.id) === 'solid' ? 0 : 1) - (P.status(b.id) === 'solid' ? 0 : 1)
        || accOf(b.id) - accOf(a.id)
        || (recs[b.id].rounds || 0) - (recs[a.id].rounds || 0));
      return list[0] || null;
    },
  };

  /**
   * Bis zu drei Tipps für heute: [{ kind, badge, label, say, color, game, def, done }].
   * Einmal gewählte Tipps bleiben den ganzen Tag gleich (auch nach dem Spielen).
   */
  function tips(sit) {
    const all = playedGames();
    if (!all.length) return [];
    const t = tipState();
    sit = sit || situation();
    const curGame = sit.current && sit.current.station !== 'chest' ? sit.current.station.game : null;
    let changed = false;
    // ungültig gewordene Tipps verwerfen (Spiel fehlt oder ist „frei“)
    Object.keys(t.picks).forEach((k) => {
      const d = LT.games[t.picks[k]];
      if (!d || d.type === 'free') { delete t.picks[k]; changed = true; }
    });
    TIP_KINDS.forEach(({ kind }) => {
      if (t.picks[kind]) return;
      const used = new Set(Object.values(t.picks));
      const cands = all.filter((d) => !used.has(d.id) && d.id !== curGame);
      const pick = CHOOSE[kind](cands, all);
      if (pick) { t.picks[kind] = pick.id; changed = true; }
    });
    if (changed) save();
    return TIP_KINDS.filter((k) => t.picks[k.kind]).map((k) => Object.assign({}, k, { game: t.picks[k.kind], def: LT.games[t.picks[k.kind]], done: !!t.done[k.kind] }));
  }

  /* ------------------------------------------------------------------
     Pfad-Geometrie: geschwungene Schlange
     ------------------------------------------------------------------ */
  const xAt = (i, phase) => 50 + 27 * Math.sin(i * 0.95 + phase);

  function buildPath(points) {
    // points in Einheiten: x 0..100, y 0..(n*100)
    let d = `M ${points[0][0]} ${points[0][1]}`;
    for (let i = 1; i < points.length; i++) {
      const [x0, y0] = points[i - 1];
      const [x1, y1] = points[i];
      const my = (y0 + y1) / 2;
      d += ` C ${x0} ${my}, ${x1} ${my}, ${x1} ${y1}`;
    }
    return d;
  }

  /* ------------------------------------------------------------------
     Bildschirm
     ------------------------------------------------------------------ */
  const R = { chapters: CHAPTERS, schoolChapters: SCHOOL_CHAPTERS, journeys: JOURNEYS, SAY };
  let run = null; // laufende Station { key, game, level, journey } oder Tipp { tip, game, journey }
  let justDone = null; // zuletzt geschaffte Station (für die Hüpf-Animation)
  let justTip = false; // gerade einen Tipp gespielt (für Flos Dank)
  let viewing = null; // gerade angezeigter Teil ('reise' | 'schule')
  let hint = SAY.tap;

  function stationNode(s, ch) {
    const area = LT.areaById(s.def.area);
    const film = s.kind === 'film';
    const pips = el('span.reise-pips', { 'aria-hidden': 'true' });
    if (!film) for (let i = 0; i < Math.min(s.level, 5); i++) pips.appendChild(el('i'));
    const btn = el('button.reise-station.' + s.state + (film ? '.is-film' : ''), {
      type: 'button',
      'aria-label': (film ? 'Film: ' : '') + s.def.title + (s.state === 'locked' ? ' – verschlossen' : ''),
      title: (film ? 'Film: ' : '') + s.def.title,
      data: { key: s.key },
      style: { '--world': area ? area.color : ch.color },
      on: { click: () => onStation(s, btn, ch) },
    },
      U.emoji(s.def.icon, 'reise-st-icon'),
      film ? el('span.reise-film-badge.emoji', { 'aria-hidden': 'true' }, '🎬') : pips,
      s.state === 'locked' ? el('span.reise-lock.emoji', '🔒') : null,
      s.state === 'done' ? el('span.reise-check', '✓') : null
    );
    if (s.state === 'current' && LT.config.test) btn.setAttribute('data-test-station', '1');
    return btn;
  }

  /** Kapitelname als ganzer Satz: der erste Satz der Einleitung („Wir sind im Zauberwald.“). */
  function chapterSay(ch) {
    const m = /^.*?[.!?](?=\s|$)/.exec(ch.intro || '');
    return m ? m[0] : ch.title;
  }
  R.chapterSay = chapterSay;

  function chapterNode(ch) {
    const n = ch.stations.length;
    const phase = ch.index * 1.3;
    const sec = el('section.reise-chapter' + (ch.isCurrent ? '.is-current' : '') + (ch.opened ? '.is-opened' : '') + (ch.dark ? '.is-dark' : ''), {
      data: { chapter: ch.id },
      style: { '--ch': ch.color, '--ch-soft': ch.soft, '--rows': String(n + 1) },
    });
    sec.appendChild(
      el('header.reise-ch-head',
        el('span.reise-ch-num', String(ch.index + 1)),
        U.emoji(ch.icon, 'reise-ch-icon'),
        el('h2', { role: 'button', tabindex: '0', on: { click: () => LT.speech.say(chapterSay(ch)) } }, ch.title),
        el('span.reise-ch-count', { 'aria-label': `${ch.doneCount} von ${n} Stationen` }, U.emoji(ch.opened ? '🏆' : '👣'), ` ${ch.doneCount}/${n}`)
      )
    );
    const path = el('div.reise-path');
    const pts = [];
    for (let i = 0; i <= n; i++) pts.push([i === n ? 50 : xAt(i, phase), i * 100 + 50]);
    const svg = el('svg.reise-trail', { viewBox: `0 0 100 ${(n + 1) * 100}`, preserveAspectRatio: 'none', 'aria-hidden': 'true' });
    svg.appendChild(el('path.reise-trail-bg', { d: buildPath(pts) }));
    // geschaffter Teil des Weges
    const doneUntil = ch.stations.findIndex((s) => s.state !== 'done');
    const upto = doneUntil === -1 ? n : doneUntil;
    if (upto > 0) svg.appendChild(el('path.reise-trail-done', { d: buildPath(pts.slice(0, upto + 1)) }));
    path.appendChild(svg);

    // Deko am Wegesrand (gegenüber der Station)
    for (let i = 0; i <= n; i++) {
      if (i % 2 === 1 && i !== n) continue;
      const x = pts[i][0];
      const left = x > 50 ? 4 + ((i * 7) % 8) : 84 + ((i * 5) % 8);
      path.appendChild(el('span.reise-deco.emoji', { 'aria-hidden': 'true', style: { left: left + '%', top: `calc(var(--row) * ${i + 0.15})` } }, ch.deco[i % ch.deco.length]));
    }

    ch.stations.forEach((s, i) => {
      const node = stationNode(s, ch);
      node.style.left = pts[i][0] + '%';
      node.style.top = `calc(var(--row) * ${i + 0.5})`;
      path.appendChild(node);
    });

    // Schatzkiste am Kapitelende
    const chest = chestNode(ch);
    chest.style.left = '50%';
    chest.style.top = `calc(var(--row) * ${n + 0.5})`;
    path.appendChild(chest);
    sec.appendChild(path);
    return sec;
  }

  function chestNode(ch) {
    const chestState = ch.opened ? 'opened' : ch.complete ? 'ready' : 'locked';
    const chest = el('button.reise-chest.' + chestState, {
      type: 'button',
      'aria-label': 'Schatzkiste',
      title: 'Schatzkiste',
      on: { click: () => onChest(ch, chestState) },
    }, U.emoji(ch.opened ? '🎉' : '🎁'));
    if (chestState === 'ready' && LT.config.test) chest.setAttribute('data-test-station', '1');
    return chest;
  }

  /* ------------------------------------------------------------------
     3D-Reise (js/world3d/reise): ein Kapitel als Wanderung durch eine
     Landschaft. Nur wenn die 3D-Welt an ist UND das Kapitel ein Thema hat;
     sonst (und bei jedem Fehler) die flache Reise.
     ------------------------------------------------------------------ */
  const buehne3d = () => {
    const W = LT.w3d;
    return W && W.reise && W.reise.moeglich() ? W.reise : null;
  };
  /** Kapitel, das in 3D gezeigt wird (gewünscht, sonst aktuell) – oder null */
  function kapitel3d(sit, opts) {
    const R3 = buehne3d();
    if (!R3 || opts.flat) return null;
    const open = sit.chapters.filter((c) => c.unlocked);
    const ch = open.find((c) => c.id === opts.chapter) || (sit.current && sit.current.chapter) || open[open.length - 1];
    return ch && R3.hat(ch.id) ? ch : null;
  }
  let zurueckZu = null; // beim Wiederholen aus der 3D-Reise: { chapter, station } zum Zurückkehren
  const FEIER_GRENZE = 12000; // ms: länger bleibt der Bildschirm für die 3D-Feier nicht gesperrt

  function veiledNode(ch) {
    return el('section.reise-chapter.is-veiled', {
      data: { chapter: ch.id },
      style: { '--ch': ch.color, '--ch-soft': ch.soft },
      role: 'button',
      'aria-label': 'Verborgener Ort',
      on: { click: (e) => { LT.sfx.play('pop'); LT.ui.animate(e.currentTarget, 'shake'); LT.speech.say(SAY.veiled); } },
    },
      el('span.reise-ch-num', String(ch.index + 1)),
      el('div.reise-clouds', { 'aria-hidden': 'true' }, U.emoji('☁️'), U.emoji('❓'), U.emoji('☁️')),
      el('span.reise-veil-lock.emoji', { 'aria-hidden': 'true' }, '🔒')
    );
  }

  function tipsNode(list) {
    const head = el('button.reise-tips-flo', {
      type: 'button',
      'aria-label': 'Flos Tipps',
      title: 'Flos Tipps',
      on: { click: () => { LT.sfx.play('pop'); LT.ui.animate(head, 'reise-flo-joy'); LT.speech.say(SAY.tipsHead); } },
    }, el('span.reise-tips-face', { html: LT.ui.floSVG() }), el('span.reise-tips-bulb.emoji', { 'aria-hidden': 'true' }, '💡'));
    const row = el('div.reise-tips-row');
    list.forEach((t) => {
      const btn = el('button.reise-tip.' + t.kind + (t.done ? '.done' : ''), {
        type: 'button',
        'aria-label': `Flos Tipp – ${t.label}: ${t.def.title}`,
        title: `${t.label}: ${t.def.title}`,
        style: { '--tip': t.color },
        data: { tip: t.kind },
        on: { click: () => onTip(t, btn) },
      },
        U.emoji(t.def.icon, 'reise-tip-icon'),
        el('span.reise-tip-badge.emoji', { 'aria-hidden': 'true' }, t.badge),
        t.done ? el('span.reise-check', '✓') : null
      );
      row.appendChild(btn);
    });
    return el('div.reise-tips', { role: 'group', 'aria-label': 'Flos Tipps' }, head, row);
  }

  const goalIcon = (jid) => (J(jid).goal === '🏰' ? '🏆' : '🎓');

  function finishNode(jid) {
    const n = el('div.reise-goal', {
      role: 'button', tabindex: '0', 'aria-label': 'Ziel',
      on: { click: () => { LT.sfx.play('pop'); LT.ui.animate(n, 'bump'); LT.speech.say(SAY.goal); } },
    }, U.emoji(goalIcon(jid), 'reise-goal-icon'));
    return n;
  }

  /** Umschalter Teil 1 / Teil 2 oben auf dem Reise-Bildschirm. */
  function partsNode(jid, opts) {
    const open = schoolUnlocked();
    const box = el('div.reise-parts', { role: 'tablist', 'aria-label': 'Teile der Reise' });
    // Vorschul-Stufe: Teil 2 erst nach Teil 1 zeigen (dann mit Feier, LT.unlock 'part2')
    const ids = JOURNEY_IDS.filter((id) => J(id).part === 1 || id === jid || part2Visible());
    if (ids.length < 2) return null;
    ids.forEach((id) => {
      const j = J(id);
      const locked = j.part === 2 && !open;
      const btn = el('button.reise-part' + (id === jid ? '.active' : '') + (locked ? '.locked' : ''), {
        type: 'button',
        role: 'tab',
        'aria-selected': id === jid ? 'true' : 'false',
        data: { journey: id },
        on: { click: () => {
          LT.sfx.play('click');
          if (id === jid) { LT.speech.say(j.part === 2 ? SAY.part2 : SAY.part1); return; }
          viewing = id;
          R.show(Object.assign({}, opts, { journey: id, chapter: null, station: null, partSay: locked ? SAY.part2Locked : j.part === 2 ? SAY.part2 : SAY.part1 }));
        } },
      },
        U.emoji(j.icon, 'reise-part-icon'),
        el('span.reise-part-label', j.tab),
        locked ? el('span.reise-part-lock', { 'aria-label': 'ab Schulkind-Stufe' }, U.emoji('🔒')) : null
      );
      box.appendChild(btn);
    });
    return box;
  }

  /** Welcher Teil öffnet sich vom Startbildschirm aus? Teil 2, sobald er frei ist. */
  R.defaultJourney = () => (schoolUnlocked() ? 'schule' : 'reise');
  R.schoolUnlocked = schoolUnlocked;
  R.part1Done = part1Done;
  R.REQUIRES = REQUIRES;
  R.readiness = readiness;
  R.ready = (gameId) => readiness(gameId).ready;

  /* ------------------------------------------------------------------
     Flos 🌱-Tipp: Tippt das Kind im freien Spiel ein Spiel an, dessen Voraussetzung
     fehlt, spielt es trotzdem – Flo sagt vorher einmal (pro Spiel und Tag) kurz, was
     helfen würde. Genannt wird das (erste) fehlende Vorher-Spiel mit kindgerechtem Namen.
     Alle möglichen Sätze: R.sproutTexts() (auch in R.speechTexts()).
     ------------------------------------------------------------------ */
  const SPROUT_NAMES = {
    anlaut: 'Anlaute hören',
    buchstaben: 'den ABC-Entdecker',
    zahlenhaus: 'das Zahlenhaus',
    zaehlen: 'das Zählspiel',
    'zahlen-erkennen': 'den Zahlen-Detektiv',
    zehnerfeld: 'den Zehnerfeld-Blitz',
    rechnen: 'Rechengeschichten',
    silbenlesen: 'Silben-Lesen',
    blitzwoerter: 'Blitzwörter',
  };
  /** Satz für das Vorher-Spiel prevId. */
  function sproutSay(prevId) {
    const d = LT.games[prevId];
    const name = SPROUT_NAMES[prevId] || (d && d.title) || prevId;
    return `Tipp: Spiel vorher ${name}. Dann klappt das hier leichter.`;
  }
  /** Tipp-Satz für gameId, wenn eine Voraussetzung fehlt (sonst null) – ohne Merker. */
  R.sproutText = function (gameId) {
    const r = readiness(gameId);
    return r.ready ? null : sproutSay(r.missing[0][0]);
  };
  /** Wie sproutText, aber höchstens einmal pro Spiel und Tag (danach null). */
  R.sproutHint = function (gameId) {
    const t = R.sproutText(gameId);
    if (!t || !LT.progress.oncePerDay('sprout', gameId)) return null;
    return t;
  };
  /** Alle möglichen 🌱-Sätze (ein Satz je Vorher-Spiel aus REQUIRES). */
  R.sproutTexts = () => Array.from(new Set(Object.values(REQUIRES).flat().map(([g]) => g).filter((g) => LT.games[g]).map(sproutSay)));
  R.stationKey = stationKey;
  R.PASS_SCORE = PASS_SCORE;
  R.MAX_TRIES = MAX_TRIES;
  R.current = () => viewing || R.defaultJourney();

  /* 3D-Welt (js/world3d): vor welcher Insel steht die Kamera im jeweiligen Kapitel?
     Thematisch passend (Wald → Entdecker-Welt, Weltraum → Forscherwelt …),
     die Abschluss-Kapitel enden bei Flos Heimatinsel bzw. im Kino (Schulfest). */
  const ISLAND_OF = {
    wald: 'welt', hof: 'zahlen', meer: 'denken', berge: 'sprache', wueste: 'formen', eis: 'werkstatt', weltall: 'wissen', schloss: 'hub',
    start: 'deutsch1', klasse: 'deutsch1', buecherei: 'deutsch1', markt: 'mathe1', labor: 'wissen', garten: 'sach1', ausflug: 'welt', fest: 'kino',
  };
  R.islandOf = (chapterId) => ISLAND_OF[chapterId] || 'hub';

  /* ------------------------------------------------------------------
     Helfer für die Freischaltung (LT.unlock, js/core/unlock.js)
     ------------------------------------------------------------------ */
  /** Erste Station eines Spiels (Teil 1 vor Teil 2): { journey, chapter, index, level } oder null. */
  R.firstStation = function (gameId) {
    for (const jid of JOURNEY_IDS) {
      for (const ch of chapters(jid)) {
        const index = ch.stations.findIndex((s) => s.game === gameId);
        if (index >= 0) return { journey: jid, chapter: ch.id, index, level: ch.stations[index].level };
      }
    }
    return null;
  };
  /**
   * BESTANDENE Reise-Stufen eines Spiels (beide Teile, aufsteigend, ohne Doppelte) – für den
   * Stufen-Deckel (2.5). Nur durchgespielt ('tries') zählt hier nicht, sonst stiege der Deckel
   * ohne Können. (Fürs Weiterkommen auf der Reise und für U1 zählt 'tries' weiter als erledigt.)
   */
  R.doneLevels = function (gameId) {
    const out = new Set();
    JOURNEY_IDS.forEach((jid) => {
      const d = S(jid).done;
      Object.keys(d).forEach((k) => {
        if (!isPass(d[k])) return;
        const m = /^(.+)@(\d+)(?::|$)/.exec(k);
        if (m && m[1] === gameId) out.add(Number(m[2]));
      });
    });
    return Array.from(out).sort((a, b) => a - b);
  };
  /** Spiele mit mindestens einer geschafften Station (beide Teile, auch Filme 'film-…'). */
  R.doneGames = function () {
    const out = new Set();
    JOURNEY_IDS.forEach((jid) => {
      const d = S(jid).done;
      Object.keys(d).forEach((k) => { const m = /^(.+)@\d+/.exec(k); if (d[k] && m) out.add(m[1]); });
    });
    return Array.from(out);
  };
  /** Kapitel geschafft: Schatzkiste geöffnet (bzw. Brücke übersprungen) oder alle Stationen geschafft. */
  R.chapterDone = function (chapterId) {
    for (const jid of JOURNEY_IDS) {
      const ch = situation(jid).chapters.find((c) => c.id === chapterId);
      if (ch) return !!(ch.opened || ch.complete);
    }
    return false;
  };
  const refreshUnlock = () => { if (LT.unlock && LT.unlock.refresh) LT.unlock.refresh(); };
  /** Teil 2 als Reiter zeigen? Für die Vorschul-Stufe erst nach Teil 1 (bzw. bei „Alles freischalten“). */
  const part2Visible = () => schoolUnlocked() || !!(LT.unlock && LT.unlock.all && LT.unlock.all());
  R.part2Visible = part2Visible;

  /**
   * Reise-Bildschirm zeigen.
   * opts: { onBack (Standard: Weltkarte), journey: 'reise' | 'schule' (Standard: zuletzt gezeigter bzw. aktueller Teil),
   *         chapter: Kapitel zeigen (Standard: das aktuelle), station: Schlüssel, an dem Flo bei
   *         einem Besuch steht (Standard: die erste), flat: true = flache Ansicht auch mit 3D }
   */
  R.show = function (opts = {}) {
    const A = LT.app;
    if (A && A.gate && !A.gate(() => R.show(opts))) return;
    if (A) A.screen = 'reise';
    LT.engine.stop();
    const jid = J(opts.journey || viewing || R.defaultJourney()).id;
    const jr = J(jid);
    viewing = jid;
    zurueckZu = null; // gilt nur für das Spiel, das aus dieser Anzeige heraus startet
    const back = () => (opts.onBack || A.showHome)();
    const sit = situation(jid);
    if (LT.w3d && LT.w3d.reise) LT.w3d.reise.pause();
    const replay = LT.ui.speakButton(() => hint, { cls: 'reise-replay' });
    const { screen } = LT.ui.screen({
      className: 'reise-screen' + (jr.className ? ' ' + jr.className : ''),
      title: jr.title,
      icon: jr.icon,
      onBack: () => { viewing = null; back(); },
      right: [LT.ui.starCounter(), replay],
      place: { kind: 'reise', id: R.islandOf(sit.current ? sit.current.chapter.id : null) },
    });
    screen.style.setProperty('--area', jr.area);
    screen.style.setProperty('--area-soft', jr.areaSoft);
    screen.dataset.journey = jid;
    LT.ui.setMascot({ hidden: true });
    LT.ui.onMascotTap = () => LT.speech.say(hint);

    const content = el('div.content.reise-content');
    screen.appendChild(content);
    const hopped = justDone; // eben geschaffte Station (Flo zieht weiter)
    justDone = null;
    const view = kapitel3d(sit, opts);

    /* ---------- flache Ansicht: Kapitel-Orte untereinander ---------- */
    const zeigeFlach = () => {
      const parts = partsNode(jid, opts);
      if (parts) content.appendChild(parts);

      // Fortschritt (nur Anzeige)
      const pct = sit.total ? Math.round((sit.done / sit.total) * 100) : 0;
      content.appendChild(
        el('div.reise-progress', { 'aria-label': `${sit.done} von ${sit.total} Stationen geschafft` },
          U.emoji('🦊'),
          el('div.reise-meter', el('i', { style: { width: pct + '%' } })),
          U.emoji(jr.goal),
          el('span.reise-progress-num', `${sit.done}/${sit.total}`)
        )
      );

      // Flos Tipp: persönliche Extra-Stationen (freiwillig)
      if (tipList.length) content.appendChild(tipsNode(tipList));

      const map = el('div.reise-map');
      content.appendChild(map);
      if (!sit.chapters.length) {
        map.appendChild(el('div.reise-empty', U.emoji('🚧', 'reise-empty-icon'), el('p', 'Hier wird noch gebaut. Bald geht es los!')));
      }
      const later = [];
      sit.chapters.forEach((ch) => {
        if (ch.unlocked) {
          const sec = map.appendChild(chapterNode(ch));
          const R3 = buehne3d();
          if (R3 && !opts.flat && R3.hat(ch.id)) {
            sec.querySelector('.reise-ch-head').appendChild(el('button.reise-ch-3d', {
              type: 'button', 'aria-label': ch.title + ' in 3D ansehen', title: 'In 3D ansehen',
              on: { click: () => { LT.sfx.play('whoosh'); R.show(Object.assign({}, opts, { journey: jid, chapter: ch.id, station: null, partSay: null })); } },
            }, U.emoji('🏞️')));
          }
        }
        else if (!map.querySelector('.is-veiled')) map.appendChild(veiledNode(ch));
        else later.push(ch);
      });
      if (later.length) {
        map.appendChild(el('div.reise-later', later.map((ch) => el('button.reise-later-cloud', {
          type: 'button',
          'aria-label': 'Verborgener Ort',
          on: { click: (e) => { LT.sfx.play('pop'); LT.ui.animate(e.currentTarget, 'shake'); LT.speech.say(SAY.veiled); } },
        }, U.emoji('☁️'), el('span', String(ch.index + 1))))));
      }
      if (sit.chapters.length) map.appendChild(finishNode(jid));

      // Flo, die Reisefigur
      const flo = el('div.reise-flo', { html: LT.ui.floSVG(), role: 'button', 'aria-label': 'Flo', on: { click: () => { LT.sfx.play('pop'); LT.ui.animate(flo, 'reise-flo-joy'); LT.speech.say(hint); } } });
      if (sit.chapters.length) map.appendChild(flo);

      const targetNode = () => {
        if (!sit.current) return map.querySelector('.reise-chapter:last-of-type .reise-chest') || map.querySelector('.reise-goal');
        if (sit.current.station === 'chest') return map.querySelector(`[data-chapter="${sit.current.chapter.id}"] .reise-chest`);
        return map.querySelector(`[data-key="${sit.current.station.key}"]`);
      };
      const fromNode = hopped ? map.querySelector(`[data-key="${hopped}"]`) : null;

      const place = (node, animate) => {
        if (!node || !flo.isConnected) return;
        const m = map.getBoundingClientRect();
        const r = node.getBoundingClientRect();
        const fw = flo.offsetWidth;
        const fh = flo.offsetHeight;
        // Flo steht neben der Station – auf der Seite mit mehr Platz
        const cx = r.left - m.left + r.width / 2;
        const right = cx < m.width / 2;
        const x = right ? cx + r.width * 0.42 : cx - r.width * 0.42 - fw;
        const y = r.top - m.top + r.height / 2 - fh * 0.78;
        flo.classList.toggle('look-left', !right);
        const prev = flo._pos;
        flo._pos = { x, y };
        if (animate && prev && flo.animate) {
          const midX = (prev.x + x) / 2;
          const midY = Math.min(prev.y, y) - Math.max(60, Math.abs(prev.y - y) * 0.35);
          flo.animate(
            [
              { transform: `translate(${prev.x}px, ${prev.y}px)` },
              { transform: `translate(${midX}px, ${midY}px)`, offset: 0.5 },
              { transform: `translate(${x}px, ${y}px)` },
            ],
            { duration: LT.config.test ? 30 : 900, easing: 'ease-in-out' }
          );
        }
        flo.style.transform = `translate(${x}px, ${y}px)`;
      };

      // gewünschtes anderes Kapitel (z. B. vom Tor der 3D-Reise): dorthin blättern
      const wunsch = opts.chapter && !(sit.current && sit.current.chapter.id === opts.chapter)
        ? map.querySelector(`.reise-chapter[data-chapter="${opts.chapter}"] .reise-ch-head`) : null;
      const target = targetNode();
      requestAnimationFrame(() => {
        if (!flo.isConnected) return;
        if (fromNode && target && fromNode !== target) {
          place(fromNode, false);
          scrollTo(content, fromNode, false);
          setTimeout(() => {
            if (!flo.isConnected) return;
            LT.sfx.play('star');
            place(target, true);
            scrollTo(content, target, true);
          }, LT.config.test ? 20 : 650);
        } else {
          place(target, false);
          scrollTo(content, wunsch || target, false);
        }
      });
      const onResize = () => { if (!flo.isConnected) { window.removeEventListener('resize', onResize); if (R._onResize === onResize) R._onResize = null; return; } place(targetNode(), false); };
      // Nur EIN Listener: den der vorigen Anzeige zuerst entfernen (sonst Speicherleck)
      if (R._onResize) window.removeEventListener('resize', R._onResize);
      R._onResize = onResize;
      window.addEventListener('resize', onResize);
    };

    /* ---------- 3D: Landschaft mit Schildern über den Orten ---------- */
    const zeige3d = () => {
      const W3 = LT.w3d.reise;
      const ch = view;
      screen.classList.add('reise3d', 'reise3d-warten');
      const flaeche = el('div.reise3d-feld', { 'aria-hidden': 'true' });
      const laden = el('div.reise3d-laden', { 'aria-hidden': 'true' }, U.emoji(ch.icon, 'reise3d-laden-icon'), el('span.reise3d-punkte', el('i'), el('i'), el('i')));
      const kopf = el('div.reise3d-kopf');
      content.appendChild(kopf);
      const parts = partsNode(jid, opts);
      if (parts) {
        parts.querySelectorAll('.reise-part').forEach((b) => b.setAttribute('aria-label', J(b.dataset.journey).tab));
        kopf.appendChild(parts);
      }
      const zeigeKapitel = (id) => R.show(Object.assign({}, opts, { journey: jid, chapter: id, station: null, partSay: null }));
      const verborgen = (e) => { LT.sfx.play('pop'); LT.ui.animate(e.currentTarget, 'shake'); LT.speech.say(SAY.veiled); };

      // Kapitel-Kopf; dahinter (ab zwei offenen Orten) die Leiste aller offenen Kapitel
      kopf.style.setProperty('--ch', ch.color);
      const titel = el('div.reise3d-titel', { style: { '--ch': ch.color, '--ch-soft': ch.soft } },
        el('header.reise-ch-head',
          el('span.reise-ch-num', String(ch.index + 1)),
          U.emoji(ch.icon, 'reise-ch-icon'),
          el('h2', { role: 'button', tabindex: '0', on: { click: () => LT.speech.say(chapterSay(ch)) } }, ch.title),
          el('span.reise-ch-count', { 'aria-label': `${ch.doneCount} von ${ch.stations.length} Stationen` }, U.emoji(ch.opened ? '🏆' : '👣'), ` ${ch.doneCount}/${ch.stations.length}`)
        )
      );
      kopf.appendChild(titel);
      // Orte (alle offenen Kapitel) und Gesamt-Fortschritt liegen in einer Schublade unter der Kopfzeile
      const lade = el('div.reise3d-lade');
      const offen = sit.chapters.filter((c) => c.unlocked);
      const mehr = el('button.reise3d-knopf.reise3d-mehr', { type: 'button', 'aria-label': 'Orte der Reise', title: 'Orte der Reise', 'aria-expanded': 'false' }, U.emoji('🧭'));
      const tipps = tipList.length ? tipsNode(tipList) : null;
      const schublade = (auf) => {
        kopf.classList.toggle('offen', auf);
        mehr.setAttribute('aria-expanded', auf ? 'true' : 'false');
        if (auf && tipps) tipps.classList.remove('offen');
      };
      mehr.addEventListener('click', () => { LT.sfx.play('click'); schublade(!kopf.classList.contains('offen')); });
      if (offen.length > 1) {
        const leiste = el('nav.reise3d-orte', { 'aria-label': 'Orte der Reise' }, offen.map((c) => el('button.reise3d-ort' + (c.id === ch.id ? '.active' : ''), {
          type: 'button', 'aria-label': c.title, title: c.title, 'aria-current': c.id === ch.id ? 'true' : null,
          data: { ort: c.id },
          style: { '--ch': c.color },
          on: { click: () => { LT.sfx.play('click'); if (c.id === ch.id) LT.speech.say(chapterSay(c)); else zeigeKapitel(c.id); } },
        }, U.emoji(c.icon))));
        const zu = sit.chapters.find((c) => !c.unlocked);
        if (zu) leiste.appendChild(el('button.reise3d-ort.verborgen', { type: 'button', 'aria-label': 'Verborgener Ort', on: { click: verborgen } }, U.emoji('☁️')));
        lade.appendChild(leiste);
      }
      // der Kompass ist immer da: in der Schublade liegt auch der Gesamt-Fortschritt
      kopf.appendChild(mehr);

      // Fortschritt und Flos Tipps
      const pct = sit.total ? Math.round((sit.done / sit.total) * 100) : 0;
      lade.appendChild(
        el('div.reise-progress', { 'aria-label': `${sit.done} von ${sit.total} Stationen geschafft` },
          U.emoji('🦊'),
          el('div.reise-meter', el('i', { style: { width: pct + '%' } })),
          U.emoji(jr.goal),
          el('span.reise-progress-num', `${sit.done}/${sit.total}`)
        )
      );
      if (tipps) {
        tipps.querySelector('.reise-tips-flo').addEventListener('click', () => { if (tipps.classList.toggle('offen')) schublade(false); });
        kopf.appendChild(tipps);
      }
      // Sternezähler: aus der Titelleiste in die Kopfzeile (oben ist in 3D kein Platz daneben)
      const sterne = screen.querySelector('.topbar .star-counter');
      if (sterne) kopf.appendChild(sterne);
      kopf.appendChild(lade);
      flaeche.addEventListener('pointerdown', () => { schublade(false); if (tipps) tipps.classList.remove('offen'); });

      // Schilder: dieselben Knöpfe wie auf der flachen Reise
      const ort = el('div.reise3d-schilder', { data: { chapter: ch.id } });
      const schilder = ch.stations.map((s) => {
        const b = stationNode(s, ch);
        b.classList.add('reise3d-schild');
        b.addEventListener('click', () => { zurueckZu = s.state === 'done' ? { chapter: ch.id, station: s.key } : null; }, true);
        return ort.appendChild(b);
      });
      const truhe = ort.appendChild(chestNode(ch));
      truhe.classList.add('reise3d-schild');
      // Tor hinter der Schatzkiste: weiter zum nächsten Ort
      const naechstes = sit.chapters.find((c) => c.index === ch.index + 1);
      let tor = null;
      if (naechstes) {
        tor = ort.appendChild(el('button.reise3d-schild.reise3d-tor' + (naechstes.unlocked ? '.offen' : '.zu'), {
          type: 'button',
          'aria-label': naechstes.unlocked ? 'Weiter: ' + naechstes.title : 'Verborgener Ort',
          title: naechstes.unlocked ? naechstes.title : 'Verborgener Ort',
          style: { '--ch': naechstes.color },
          on: { click: (e) => { if (!naechstes.unlocked) { verborgen(e); return; } LT.sfx.play('whoosh'); zeigeKapitel(naechstes.id); } },
        }, U.emoji(naechstes.unlocked ? naechstes.icon : '☁️'), el('span.reise3d-tor-zeichen.emoji', { 'aria-hidden': 'true' }, naechstes.unlocked ? '➡️' : '🔒')));
      } else {
        // letzter Ort: hinter der Schatzkiste liegt das Ziel der Reise
        tor = ort.appendChild(el('button.reise3d-schild.reise3d-tor.reise3d-ziel', {
          type: 'button', 'aria-label': 'Ziel', title: 'Ziel', style: { '--ch': ch.color },
          on: { click: (e) => { LT.sfx.play('pop'); LT.ui.animate(e.currentTarget, 'bump'); LT.speech.say(SAY.goal); } },
        }, U.emoji(goalIcon(jid))));
      }
      const zurueck = el('button.reise3d-zurueck', { type: 'button', 'aria-label': 'Zurück zu Flo', title: 'Zurück zu Flo', hidden: true },
        el('span.reise3d-gesicht', { html: LT.ui.floSVG() }), el('span.reise3d-pfeil', { 'aria-hidden': 'true' }, '↩'));
      screen.append(flaeche, ort, laden, zurueck);

      // jede Ansicht dieses Bildschirms wieder abbauen und flach zeigen
      const rueckfall = () => {
        if (!screen.isConnected) return;
        W3.pause();
        screen.classList.remove('reise3d', 'reise3d-warten');
        [flaeche, ort, laden, zurueck].forEach((n) => n.remove());
        const leiste = screen.querySelector('.topbar');
        if (sterne && leiste) leiste.insertBefore(sterne, replay);
        content.textContent = '';
        zeigeFlach();
      };

      const cur = sit.current;
      const hier = cur && cur.chapter.id === ch.id;
      const von = hopped ? ch.stations.findIndex((s) => s.key === hopped) : -1;
      // Besuch eines anderen Ortes: Flo steht an der eben wiederholten Station, sonst an der ersten
      // (dort sieht man Stationen); ohne gewünschten Ort (Reise geschafft) bei der Kiste
      const besucht = Math.max(0, ch.stations.findIndex((s) => s.key === opts.station));
      const ziel = hier ? (cur.station === 'chest' ? 'truhe' : ch.stations.findIndex((s) => s.key === cur.station.key)) : von >= 0 ? von : opts.chapter ? besucht : 'truhe';
      W3.oeffne({
        kapitel: ch,
        schilder, truhe, tor, flaeche, zurueck,
        ziel,
        von: von >= 0 && von !== ziel ? von : null,
        torOffen: !!(naechstes && naechstes.unlocked),
        torZiel: !naechstes,
        hud: () => kopf.getBoundingClientRect().bottom,
        sperr: () => (zurueck.hidden ? [] : [zurueck.getBoundingClientRect()]),
        tippStation: (i) => schilder[i].click(),
        tippTruhe: () => truhe.click(),
        tippTor: () => { if (tor) tor.click(); },
        tippFlo: () => LT.speech.say(hint),
        angekommen: () => LT.sfx.play('pop'),
        erstesBild: () => screen.classList.remove('reise3d-warten'),
        fehler: rueckfall,
      }).then((ok) => { if (!ok) rueckfall(); });
    };

    const tipList = tips(sit);
    if (view) zeige3d();
    else zeigeFlach();

    // Sprechen / Einleitung
    const cur = sit.current;
    if (!sit.chapters.length) hint = SAY.veiled;
    else if (!cur) hint = sayOf(jid, 'finished');
    else if (cur.station === 'chest') hint = SAY.chestReady;
    else hint = sayOf(jid, 'tap');

    const st = S(jid);
    const fromTip = justTip;
    justTip = false;
    const ts = tipList.length ? tipState() : null;
    const tipsHello = ts && !ts.hello && tipList.some((t) => !t.done);
    const greeted = R._greeted && R._greeted[jid];
    R._greeted = Object.assign({}, R._greeted, { [jid]: true });
    if (cur && !st.intros[cur.chapter.id] && !cur.chapter.intro) {
      // Kapitel ohne Einleitung (derzeit keins; früher die Brücke „Startklar“): nur als gesehen merken
      st.intros[cur.chapter.id] = true;
      save(jid);
    }
    // anderes Kapitel angesehen (3D: Kapitel-Leiste, Tor): dessen Namen nennen, keine Einleitung
    const besuch = opts.chapter && !(cur && cur.chapter.id === opts.chapter) && sit.chapters.find((c) => c.id === opts.chapter && c.unlocked);
    if (besuch) {
      LT.speech.say(chapterSay(besuch));
    } else if (cur && !st.intros[cur.chapter.id]) {
      // Als gesehen gilt die Einleitung erst, wenn sie wirklich erscheint (siehe showIntro)
      setTimeout(() => { if (screen.isConnected) showIntro(cur.chapter, cur.chapter.index > 0); }, hopped ? 900 : 250);
    } else if (opts.partSay) {
      LT.speech.say(opts.partSay);
    } else if (fromTip) {
      LT.speech.say(sayOf(jid, 'tipThanks'));
    } else if (hopped) {
      LT.speech.say(cur && cur.station === 'chest' ? SAY.chestReady : U.pickFresh('reise-hop', SAY.hop, 2));
    } else if (!sit.chapters.length) {
      LT.speech.say(SAY.veiled);
    } else if (!cur) {
      LT.speech.say(sayOf(jid, 'finished'));
    } else if (cur.station === 'chest') {
      LT.speech.say(SAY.chestReady);
    } else if (tipsHello) {
      // einmal am Tag auf die Tipps hinweisen
      ts.hello = true;
      save('reise');
      LT.speech.say((greeted ? sayOf(jid, 'back') : sayOf(jid, 'welcome')) + ' ' + SAY.tipsHello);
    } else {
      LT.speech.say(greeted ? sayOf(jid, 'back') : sayOf(jid, 'welcome'));
    }
  };

  function scrollTo(content, node, smooth) {
    if (!node) return;
    const c = content.getBoundingClientRect();
    const r = node.getBoundingClientRect();
    const top = content.scrollTop + (r.top - c.top) - c.height * 0.45;
    try { content.scrollTo({ top: Math.max(0, top), behavior: smooth && !LT.config.test ? 'smooth' : 'auto' }); } catch (e) { content.scrollTop = Math.max(0, top); }
  }

  /* ------------------------------------------------------------------
     Interaktion
     ------------------------------------------------------------------ */
  function onStation(s, btn, ch) {
    const jid = (ch && ch.journey) || s.journey || 'reise';
    if (J(jid).part === 2 && !schoolUnlocked()) {
      // Teil 2 nur zum Hineinschauen, solange er nicht frei ist
      LT.sfx.play('wrong');
      LT.ui.animate(btn, 'shake');
      LT.speech.say(SAY.part2Locked);
      return;
    }
    if (s.state === 'locked') {
      LT.sfx.play('wrong');
      LT.ui.animate(btn, 'shake');
      LT.speech.say(SAY.locked);
      return;
    }
    LT.sfx.play('click');
    if (s.state === 'done') {
      // Erst den Satz ausreden lassen, dann starten (sonst schneidet das Spiel ihn ab).
      // Wird die Ansage unterbrochen (anderes Antippen, Bildschirmwechsel), startet nichts.
      const p = LT.speech.say(SAY.replay);
      const tok = LT.speech._token;
      p.then(() => {
        if (LT.speech._token === tok && btn.isConnected && LT.app && LT.app.screen === 'reise') R.startStation(s);
      });
      return;
    }
    R.startStation(s);
  }

  /** Tipp antippen: beim ersten Mal am Tag erklärt Flo kurz, warum; danach startet das Spiel. */
  function onTip(t, btn) {
    LT.sfx.play('click');
    LT.ui.animate(btn, 'bump');
    const ts = tipState();
    let text = null;
    if (t.done) text = SAY.tipDone;
    else if (!ts.told[t.kind]) text = SAY[t.say];
    if (!text) { R.startTip(t); return; }
    ts.told[t.kind] = true;
    save('reise');
    const p = LT.speech.say(text);
    const tok = LT.speech._token;
    p.then(() => {
      if (LT.speech._token === tok && btn.isConnected && LT.app && LT.app.screen === 'reise') R.startTip(t);
    });
  }

  /** Tipp starten: Spiel auf der aktuellen Stufe des Kindes (keine feste Stufe). */
  R.startTip = function (t) {
    zurueckZu = null; // ein Tipp ist keine Wiederholung: danach zum aktuellen Ort
    run = { tip: t.kind, game: t.game, journey: R.current() };
    const A = LT.app;
    if (!A || !A.startGame) return;
    A.startGame(t.game, { from: 'reise' });
  };

  R.STEP_DOWN = STEP_DOWN; // Tabelle steht oben bei den Konstanten (vor jeder Benutzung)
  /**
   * Wie eine Station gespielt wird: { level, startFlow, floor }. Normal auf der
   * Stationsstufe; nach einer nicht geschafften Runde leichter (siehe STEP_DOWN).
   */
  function playPlan(s, tries, done) {
    const plain = { level: s.level, startFlow: 0, floor: 0 };
    if (done || !tries || s.kind === 'film') return plain;
    if (s.level > 1 && (STEP_DOWN[s.game] || []).includes(s.level)) return { level: s.level - 1, startFlow: 0, floor: 0 };
    return { level: s.level, startFlow: -1, floor: s.level };
  }

  /** Station starten (Stationsstufe; nach einem Fehlversuch leichter, siehe playPlan). */
  R.startStation = function (s) {
    const jid = s.journey || R.current();
    const st = S(jid);
    const plan = playPlan(s, st.tries[s.key] || 0, st.done[s.key]);
    run = { key: s.key, game: s.game, level: plan.level, stationLevel: s.level, kind: s.kind, journey: jid, station: s };
    const A = LT.app;
    if (!A || !A.startGame) return;
    A.startGame(s.game, { from: 'reise', level: plan.level, params: gameParams(s.params), startFlow: plan.startFlow, floor: plan.floor });
  };

  /**
   * Von app.js nach jeder beendeten Runde aufgerufen (result.score 0..1 oder null).
   * Rückgabe für eine Station: { passed, done, nextLevel, startFlow, floor } – so startet
   * „Nochmal“ (leichter, solange die Station offen bleibt, siehe playPlan); sonst null.
   */
  R.onRoundFinished = function (gameId, result) {
    if (!run || run.game !== gameId) return null;
    if (run.tip) {
      const ts = tipState();
      if (!ts.done[run.tip]) {
        ts.done[run.tip] = true;
        justTip = true;
        save('reise');
      }
      return null;
    }
    const st = S(run.journey);
    const score = result && typeof result.score === 'number' ? result.score : null;
    const passed = run.kind === 'film' || score == null || score >= PASS_SCORE;
    const station = run.station || { game: run.game, level: run.stationLevel || run.level, kind: run.kind };
    const prev = st.done[run.key];
    const out = { passed, done: !!prev, nextLevel: run.level, startFlow: 0, floor: 0 };
    if (prev) {
      // schon geschafft: Wiederholen zählt nicht neu – nur „durchgespielt“ wird zu „bestanden“
      if (passed && !isPass(prev)) { st.done[run.key] = 'pass'; save(run.journey); }
      Object.assign(out, playPlan(station, 0, true), { nextLevel: station.level });
    } else {
      const tries = (st.tries[run.key] || 0) + 1;
      if (passed || tries >= MAX_TRIES) {
        st.done[run.key] = passed ? 'pass' : 'tries';
        delete st.tries[run.key];
        justDone = run.key;
        out.done = true;
        save(run.journey);
        refreshUnlock();
      } else {
        st.tries[run.key] = tries;
      }
      const plan = playPlan(station, out.done ? 0 : tries, out.done);
      out.nextLevel = plan.level;
      out.startFlow = plan.startFlow;
      out.floor = plan.floor;
      save(run.journey);
    }
    run.level = out.nextLevel;
    return out;
  };
  /** Von app.js beim Verlassen eines Spiels aufgerufen, das aus der Reise kam. */
  R.onGameExit = function () {
    const jid = run && run.journey;
    run = null;
    const ort = zurueckZu; // Wiederholung aus der 3D-Reise: wieder an denselben Ort, an dieselbe Station
    zurueckZu = null;
    R.show(Object.assign(jid ? { journey: jid } : {}, ort));
  };

  function onChest(ch, chestState) {
    if (chestState === 'locked') {
      LT.sfx.play('wrong');
      LT.speech.say(SAY.chestLocked);
      return;
    }
    if (chestState === 'opened') {
      LT.sfx.play('pop');
      LT.speech.say(SAY.chestOpened);
      return;
    }
    feiere(ch);
  }

  /** In der 3D-Reise öffnet sich die Kiste erst in der Landschaft, dann kommt die Karte (unten). */
  function feiere(ch) {
    const screen = document.querySelector('#app .reise-screen.reise3d:not(.reise3d-warten)');
    const R3 = buehne3d();
    if (!screen || !R3 || !R3.oeffneTruhe) { openChest(ch); return; }
    if (screen.classList.contains('reise3d-feier')) return;
    screen.classList.add('reise3d-feier');
    // während der Feier nichts antippbar (kein zweites Öffnen, kein Verlassen mitten im Funkenregen)
    const sperre = el('div.reise3d-sperre', { 'aria-hidden': 'true' });
    screen.appendChild(sperre);
    LT.sfx.play('levelup');
    let vorbei = false, uhr = 0;
    const ende = (gefeiert) => {
      if (vorbei) return;
      vorbei = true;
      clearTimeout(uhr);
      sperre.remove();
      screen.classList.remove('reise3d-feier');
      if (screen.isConnected) openChest(ch, gefeiert);
    };
    // bleiben die Bilder aus (Grafikkontext weg) oder geht etwas schief: die Karte kommt trotzdem
    uhr = setTimeout(() => ende(false), R3.feierGrenze || FEIER_GRENZE);
    R3.oeffneTruhe().then(ende, () => ende(false));
  }

  function openChest(ch, unten) {
    const jid = ch.journey || 'reise';
    const st = S(jid);
    st.chests[ch.id] = true;
    save(jid);
    refreshUnlock();
    const fresh = LT.progress.giveBonusSticker();
    LT.progress.save(true);
    LT.progress.flushMirror(); // Kiste + Bonus-Sticker sofort auch in die Sicherung (IndexedDB)
    const sticker = fresh.length ? LT.stickerById(fresh[fresh.length - 1]) : null;
    LT.sfx.play('win');
    LT.ui.confetti(150);
    const lid = el('span.reise-chest-big.emoji', '🎁');
    const reward = el('div.reise-reward');
    const next = situation(jid);
    const isLast = !next.current;
    // Ende von Teil 1: weiter ins Schulabenteuer
    const toSchool = isLast && jid === 'reise' && situation('schule').chapters.length > 0;
    const story = ch.story || ch.storyText || '';
    const btn = LT.ui.button(toSchool ? 'Zum Schulabenteuer' : isLast ? 'Juhu!' : 'Weiter reisen', () => {
      ov.remove();
      LT.speech.stop();
      if (toSchool) { viewing = 'schule'; R.show({ journey: 'schule' }); } else R.show({ journey: jid });
    }, { icon: toSchool ? '🎒' : isLast ? '🎉' : '🗺️', cls: 'btn-gold', big: true });
    btn.disabled = true;
    const ov = LT.ui.overlay([
      el('h2', 'Schatzkiste!'),
      lid,
      el('p.reise-story', story),
      reward,
      el('div.actions', btn),
    ], { className: 'reise-chest-overlay' + (unten ? '.reise-unten' : '') });
    ov.style.setProperty('--ch', ch.color);
    ov.style.setProperty('--ch-soft', ch.soft);
    if (LT.config.test) ov.dataset.test = 'reise-chest';
    (async () => {
      await U.sleep(600);
      lid.textContent = '✨';
      lid.classList.add('open');
      LT.sfx.play('sticker');
      if (sticker) {
        reward.appendChild(el('span.sticker-reveal.emoji', sticker.e));
      } else {
        reward.appendChild(el('span.sticker-reveal.emoji', '🏆'));
      }
      btn.disabled = false;
      if (LT.config.test) btn.setAttribute('data-test-station', '1');
      if (ch.story) await LT.speech.say(ch.story); // storyText (Kapitel ohne story) wird nur angezeigt
      if (!ov.isConnected) return;
      if (sticker) {
        await LT.speech.say(SAY.sticker);
        if (ov.isConnected) await LT.speech.say(sticker.name);
      } else {
        await LT.speech.say(SAY.stickerFull);
      }
      if (ov.isConnected && toSchool) LT.speech.say(SAY.part2Reveal);
      else if (ov.isConnected && !isLast) LT.speech.say(SAY.reveal);
    })();
  }

  function showIntro(ch, reveal) {
    const jid = ch.journey || 'reise';
    S(jid).intros[ch.id] = true;
    save(jid);
    const deco = el('div.reise-intro-deco', { 'aria-hidden': 'true' }, ch.deco.slice(0, 4).map((d) => U.emoji(d)));
    const btn = LT.ui.button('Los geht’s!', () => {
      ov.remove();
      LT.speech.stop();
      LT.speech.say(sayOf(jid, 'tap'));
    }, { icon: '▶️', cls: 'btn-primary', big: true });
    if (LT.config.test) btn.setAttribute('data-test-station', '1');
    const ov = LT.ui.overlay([
      el('div.reise-intro-place', U.emoji(ch.icon, 'reise-intro-icon')),
      el('h2', ch.title),
      deco,
      el('p.reise-story', ch.intro),
      el('div.actions', btn),
    ], { className: 'reise-intro' + (jid === 'schule' ? '.is-schule' : '') + (document.querySelector('#app .reise-screen.reise3d') ? '.reise-unten' : '') });
    ov.style.setProperty('--area', ch.color);
    ov.style.setProperty('--ch', ch.color);
    ov.style.setProperty('--ch-soft', ch.soft);
    LT.sfx.play(reveal ? 'levelup' : 'pop');
    LT.speech.say(reveal ? SAY.reveal + ' ' + ch.intro : ch.intro);
  }

  /* ------------------------------------------------------------------
     Für Startseite und Elternbereich
     ------------------------------------------------------------------ */
  /** Zusammenfassung eines Teils (Standard: der Teil, den der Startknopf öffnet). */
  R.summary = function (jid) {
    jid = J(jid || R.defaultJourney()).id;
    const sit = situation(jid);
    const jr = J(jid);
    return {
      journey: jid,
      part: jr.part,
      title: jr.title,
      icon: jr.icon,
      goal: jr.goal,
      unlocked: jr.part === 1 || schoolUnlocked(),
      done: sit.done,
      total: sit.total,
      finished: sit.finished,
      chapter: sit.current ? sit.current.chapter : null,
      chapters: sit.chapters.map((c) => ({ id: c.id, title: c.title, icon: c.icon, focus: c.focus, bridge: !!c.bridge, skipped: !!c.skipped, done: c.doneCount, total: c.stations.length, unlocked: c.unlocked, opened: c.opened, stations: c.stations.map((s) => ({ game: s.game, kind: s.kind, level: s.level, key: s.key, params: s.params, title: s.def.title, icon: s.def.icon, state: s.state, passed: isPass(S(jid).done[s.key]) || !!(s.bridge && jid !== 'reise' && doneInPart1(s)), tries: s.tries || 0 })) })),
      missing: jr.chapters.flatMap((c) => c.stations.map(parseStation).filter((s) => !LT.games[s.game]).map((s) => s.game)),
    };
  };
  // Ein anderer Tab hat Reise-Daten geschrieben: den Zwischenspeicher dieses Teils verwerfen (alles ist sofort gespeichert)
  if (LT.store && LT.store.onExternal) LT.store.onExternal((key) => { JOURNEY_IDS.forEach((id) => { if (J(id).store === key) delete states[id]; }); });
  /** Zwischengespeicherten Stand verwerfen und neu aus LT.store lesen (nach einem Import aus dem Konto). */
  R.reloadState = function () {
    JOURNEY_IDS.forEach((id) => { delete states[id]; });
    run = null;
    justDone = null;
    justTip = false;
    viewing = null;
  };
  /** Nur den Zwischenspeicher der Reise-Stände verwerfen (neu aus LT.store lesen); der laufende Besuch bleibt unberührt (Abgleich im Konto). */
  R.dropStates = function () { JOURNEY_IDS.forEach((id) => { delete states[id]; }); };
  /** Katalog der Stationen je Speicherschlüssel { reise: [Schlüssel …], 'reise-schule': […] } (LT.cloud: Kerndokument lesen). */
  R.stationCatalog = function () {
    const out = {};
    JOURNEY_IDS.forEach((id) => { const ks = []; chapters(id).forEach((ch) => ch.stations.forEach((s) => ks.push(s.key))); out[J(id).store] = ks; });
    return out;
  };
  /** Liste der Teile (für Elternbereich). */
  R.journeyList = () => JOURNEY_IDS.map((id) => J(id));
  /** Heutige Tipps (für Startseite und Elternbereich). */
  R.tips = () => tips(situation(R.current()));
  /** Zurücksetzen: ein Teil (jid) oder alle Teile (ohne Angabe). Tipps gehören zu Teil 1. */
  R.reset = function (jid) {
    const ids = jid ? [J(jid).id] : JOURNEY_IDS;
    ids.forEach((id) => {
      states[id] = { done: {}, chests: {}, intros: {}, tries: {} };
      save(id);
    });
    run = null;
    justDone = null;
    justTip = false;
    viewing = null;
    R._greeted = {};
  };
  /** Neue, noch aufzunehmende Sätze (siehe SAY_NEW) und die Kapitelkopf-Sätze. */
  R.newSpeechTexts = () => Object.values(SAY_NEW);
  R.chapterSayTexts = () => JOURNEY_IDS.flatMap((id) => J(id).chapters.map(chapterSay));
  /** Alle festen Sätze (z. B. für das Einsammeln der Sprachaufnahmen). */
  R.speechTexts = function () {
    const out = [];
    Object.values(SAY).forEach((v) => (Array.isArray(v) ? out.push(...v) : out.push(v)));
    JOURNEY_IDS.forEach((id) => {
      const jr = J(id);
      Object.values(jr.say).forEach((v) => out.push(v));
      jr.chapters.forEach((c) => {
        if (c.intro) out.push(c.intro, SAY.reveal + ' ' + c.intro);
        if (c.story) out.push(c.story);
      });
      out.push(sayOf(id, 'welcome') + ' ' + SAY.tipsHello, sayOf(id, 'back') + ' ' + SAY.tipsHello);
    });
    out.push(...R.chapterSayTexts()); // Kapitelkopf antippen (erster Satz der Einleitung)
    // freies Spiel: 🌱-Tipps und Flos Vormachen beim ersten Kontakt (LT.engine)
    out.push(...R.sproutTexts());
    if (LT.engine && LT.engine.DEMO_SAY) out.push(...LT.engine.DEMO_SAY);
    (LT.stickers || []).forEach((s) => out.push(s.name));
    return Array.from(new Set(out));
  };

  /* Test-Helfer (nur ?test) */
  if (LT.config.test) {
    R.test = {
      completeChapter(idx, jid = 'reise') {
        const ch = chapters(jid)[idx];
        if (!ch) return false;
        const st = S(jid);
        ch.stations.forEach((s) => { st.done[s.key] = true; });
        st.intros[ch.id] = true;
        save(jid);
        return true;
      },
      /** Teil 1 komplett (alle Kisten offen) – schaltet Teil 2 frei. */
      completePart1() {
        const st = S('reise');
        chapters('reise').forEach((ch) => { ch.stations.forEach((s) => { st.done[s.key] = true; }); st.intros[ch.id] = true; st.chests[ch.id] = true; });
        CHAPTERS.forEach((c) => { st.chests[c.id] = true; });
        save('reise');
      },
      situation,
      tips,
      chapters,
      stationKey,
      /** Station (Schlüssel) wie nach dem Antippen starten. */
      startKey(key, jid = 'reise') {
        const s = chapters(jid).flatMap((c) => c.stations).find((x) => x.key === key);
        if (!s) return false;
        R.startStation(s);
        return true;
      },
      /** Rundenende für die laufende Station simulieren (ohne Spiel). */
      finish(gameId, score) { return R.onRoundFinished(gameId, { score }); },
      state: (jid = 'reise') => S(jid),
      /** Gespeicherten Stand neu laden (wie nach dem Neustart der App). */
      reload() { JOURNEY_IDS.forEach((id) => { delete states[id]; }); },
      /** Stationslisten roh (für Datenprüfungen): { reise: [[kapitelId, [station…]]…], schule: … } */
      raw: () => ({ reise: CHAPTERS.map((c) => [c.id, c.stations]), schule: SCHOOL_CHAPTERS.map((c) => [c.id, c.stations]) }),
    };
  }

  LT.reise = R;
})();
