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
      ],
    },
    {
      id: 'zehn-minuten',
      title: 'Zehn Minuten am Tag',
      intro: 'Ein möglicher Ablauf. Lieber fünf gute Minuten als fünfzehn mit Streit.',
      rows: [
        ['2 Min', 'Laute aufwärmen', 'Vier bis sechs Buchstabenkarten (selbst gemalt). Karte zeigen, das Kind summt den Laut. Schnell und fröhlich.'],
        ['4 Min', 'Silbenrutsche', 'Zwei Karten nebeneinander. Der Finger gleitet darunter, „mmmaaa“. Erst Sie, dann zusammen, dann das Kind. Karten tauschen: ma, mo, mi, la, lo.'],
        ['2 Min', 'Ein Wort bauen', 'Aus den Silbenkarten: Ma + ma, O + ma, Li + mo. Das Kind liest, Sie staunen.'],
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
        ['Wörter legen.', 'Sie sagen ein Wort („Oma“), das Kind legt es aus Buchstabenkarten und liest es danach vor. Wörter selbst zu bauen hilft auch beim Lesen.'],
        ['Zettel im Alltag.', 'Kleine Zettel mit Wörtern, die das Kind schon kann: „Mama“, „Oma“, „Limo“ am Kühlschrank.'],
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
      ['Nach etwa sechs bis acht Wochen fast täglichen, ruhigen Übens gelingt das Verbinden von zwei Lauten immer noch nicht.', 'Lehrkraft (Förderangebote der Schule, Beratungslehrkraft, Schulpsychologie), Kinderarztpraxis'],
      ['Das Kind weint, verweigert oder klagt über Bauchweh, sobald es ums Lesen geht.', 'Tempo herausnehmen, Pause von mehreren Tagen, mit der Lehrkraft sprechen.'],
    ],
    outro: 'In der Schule ist die Klassenlehrkraft die erste Ansprechperson. Sie sieht das Kind im Vergleich und kennt die Förderwege. Fragen Sie auch, nach welcher Methode und in welcher Reihenfolge die Klasse lernt, damit zu Hause nichts dagegen arbeitet.',
  };

  /* Lesekarten: text = Schreibweise „wie im Buch“ (Silben klein, Wörter mit großem Anfang);
     GROSS wird daraus berechnet. say = Text, der als Aufnahme vorliegt (tools/voice-check.js
     „ganz aufgenommen“); die Seite prüft das zusätzlich zur Laufzeit und spielt sonst nichts ab. */
  const cards = {
    syllables: ['ma', 'mo', 'mi', 'la', 'lo', 'li', 'sa', 'so', 'si'].map((t) => ({ kind: 'Silbe', text: t, say: t.charAt(0).toUpperCase() + t.slice(1) + '.' })),
    words: ['Mama', 'Oma', 'Lama', 'Limo', 'Sofa'].map((t) => ({ kind: 'Wort', text: t, say: t })),
  };

  LT.lesenDaten = { guide, limits, ask, cards };
})();
