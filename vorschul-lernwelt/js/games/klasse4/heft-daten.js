/* ==========================================================================
   Daten von „Mein Schreibheft“ (Deutsch Klasse 4, LehrplanPLUS Bayern Deutsch 3/4: Texte planen, schreiben, überarbeiten).
   Alles von Hand geschrieben: LT.k4.heft.D. Der Kern (Ablauf, Hinweise, Speicher) steht in heft-kern.js.
   Gespeichert werden NUMMERN (Thema, Farbe, Zeichen, Ziel) und die Nummern der Planfelder: Listen nur hinten verlängern, nie umsortieren.
   ========================================================================== */
(function () {
  'use strict';
  const LT = window.LT;
  const H = (LT.k4.heft = {});
  const D = (H.D = {});

  /** Drei Sitzungen mit je drei Schritten; gespeichert wird 0 bis 8, 9 = fertig */
  D.SITZUNGEN = [
    { k: 'planen', name: 'Planen', schritte: [
      { k: 'thema', name: 'Textsorte und Thema' }, { k: 'plan', name: 'Stichpunkte' }, { k: 'ordnen', name: 'Ordnen und Wörter merken' }] },
    { k: 'schreiben', name: 'Schreiben', schritte: [{ k: 'teil', teil: 0 }, { k: 'teil', teil: 1 }, { k: 'teil', teil: 2 }] },
    { k: 'ueberarbeiten', name: 'Überarbeiten', schritte: [
      { k: 'ziel', name: 'Lesen und Ziel wählen' }, { k: 'hinweise', name: 'Hinweise ansehen' }, { k: 'rueckblick', name: 'Rückblick' }] },
  ];

  /** Feste Sätze, damit sie überall gleich lauten */
  D.TEXT = {
    eltern: 'Gut zu wissen: Deine Eltern können deine Texte im Elternbereich lesen.',
    ehrlich: 'Die App kann deinen Text nicht verstehen und gibt keine Note. Sie zeigt nur ein paar Dinge, die man zählen kann.',
    adresse: 'Schreib keine Adresse und keine Telefonnummer hinein.',
    brief: 'Schreib keine Adresse und keine Telefonnummer hinein. Der Brief bleibt im Heft, die App verschickt ihn nicht.',
    leer: 'Hier steht noch nichts. Trotzdem weiter?',
    ohneText: 'In deinem Text steht noch nichts. Ins Regal kommt er, sobald du etwas geschrieben hast.',
    nichts: 'Die Liste hat nichts gefunden. Sie prüft aber nur wenige Dinge. Rechtschreibung, Kommas und Inhalt musst du selbst prüfen oder jemandem zeigen.',
    schluss: 'Dein Text ist im Heft. Lies ihn jemandem vor und frag: Was hast du dir vorgestellt? Wo wolltest du mehr wissen?',
    konflikt: 'Auf zwei Geräten wurde hier geschrieben.',
    loeschen: 'Diesen Text wirklich löschen? Er ist dann weg.',
    speicher: 'Der Speicher ist voll. Dein Text ist noch da, solange du hier bleibst.',
    zeit: 'Deine Zeit für heute ist um. Schreib den Satz noch fertig, alles ist gespeichert.',
    zeitSonst: 'Deine Zeit für heute ist um. Mach diesen Schritt noch fertig, alles ist gespeichert.', // kein Schreibfeld auf dem Bildschirm
    zeitVoll: 'Deine Zeit für heute ist um.', // der Speicher ist voll: „alles ist gespeichert“ wäre falsch
    elternseite: 'Keine KI, keine Auswertung, kein Versand an andere. Die Texte liegen auf diesem Gerät, in der Sicherungsdatei und, wenn Sie die Sicherung im Konto nutzen, in Ihrem eigenen Konto. Gelöschte Texte können dort noch in älteren Sicherheitskopien stehen.',
  };

  /** Umschlag eines fertigen Texts: Farbe (Name, Grundton) und Zeichen */
  D.FARBEN = [['Rot', '#b3433f'], ['Orange', '#ad5a16'], ['Gelb', '#8f6d00'], ['Grün', '#3d7a3f'], ['Türkis', '#1f7a7a'], ['Blau', '#2f62ad'], ['Lila', '#7450a8'], ['Grau', '#59636e']];
  D.ZEICHEN = ['📖', '⭐', '🌙', '☀️', '🌧️', '⚡', '🌳', '🌻', '🐶', '🐱', '🐴', '🦊', '🦉', '🐟', '⚽', '🚲', '⛺', '🏰', '🚀', '⛵', '🎂', '🎵', '🔍', '💌'];

  /* plan: [Frage, kurzer Name]; teile: [Name, Hilfsfrage unter dem Feld]; ziele: [Name, was genau zu tun ist]; rueck: drei Aussagen, zu denen das Kind selbst
     ja, zum Teil oder noch nicht sagt, dazu der Abschnitt, zu dem „noch nicht“ zurückführt.
     themen: [Titel, Anregung, Hilfsfrage (, Art)]; Art nur bei bes: 'anl' Anleitung, 'bes' Beschreibung (eigener Plan).
     beispiel: ein ganzer Text zu einem Thema, das nicht angeboten wird. */
  D.SORTEN = {
    erz: {
      name: 'Erlebniserzählung', icon: '📖', kurz: 'Erzähle etwas Spannendes, Lustiges oder Besonderes.',
      plan: [['Wer war dabei?', 'Wer'], ['Wo und wann war es?', 'Wo und wann'], ['Was passierte zuerst?', 'Zuerst'], ['Was war das Besondere?', 'Das Besondere'],
        ['Was hast du gehört, gesehen oder gefühlt?', 'Sinne und Gefühle'], ['Wie ging es aus?', 'Ausgang']],
      teile: [['Anfang', 'Wer war dabei, wo und wann war es?'], ['Mitte', 'Was hast du in diesem Moment gehört, gesehen oder gedacht?'], ['Schluss', 'Wie ging es aus, und wie war dir danach zumute?']],
      ziele: [['Den Höhepunkt genauer erzählen', 'Such die spannendste Stelle. Erzähle dort in zwei Sätzen mehr: Was hörst, siehst oder denkst du?'],
        ['Wörtliche Rede einbauen', 'Lass an einer Stelle jemanden selbst sprechen.'],
        ['Treffende Verben suchen', 'Tausche zwei Verben gegen genauere aus. Der Wortspeicher hilft dir.'],
        ['Satzanfänge abwechseln', 'Stelle zwei Sätze um, damit sie anders anfangen.'],
        ['Den Schluss überprüfen', 'Erfährt man, wie es ausging? Ergänze, was noch fehlt.']],
      rueck: [['Man erfährt, wer dabei war, wo und wann es war.', 0], ['Die spannendste Stelle ist genau erzählt.', 1], ['Man erfährt, wie es ausging.', 2]],
      themen: [
        ['Allein im Regen', 'Du bist unterwegs, und plötzlich schüttet es.', 'Wo warst du, als die ersten Tropfen fielen?'],
        ['Das Geräusch in der Nacht', 'Mitten in der Nacht hörst du etwas Seltsames.', 'Wie klang das Geräusch genau?'],
        ['Als alles schiefging', 'An manchen Tagen klappt einfach gar nichts.', 'Womit fing das Pech an?'],
        ['Verlaufen!', 'Auf einmal kommt dir der Weg ganz fremd vor.', 'Woran hast du gemerkt, dass du falsch warst?'],
        ['Mein mutigster Moment', 'Du hast dich etwas getraut, vor dem du Angst hattest.', 'Was ging dir kurz davor durch den Kopf?'],
        ['Der verschwundene Hund', 'Die Leine liegt da, aber der Hund ist weg.', 'Wo habt ihr zuerst gesucht?'],
        ['Eine Nacht im Zelt', 'Draußen zu schlafen ist etwas Besonderes.', 'Was war anders als zu Hause im Bett?'],
        ['Der seltsame Fund', 'Du hebst etwas auf, das hier gar nicht hingehört.', 'Wie sah dein Fund aus?'],
        ['Die missglückte Überraschung', 'Eigentlich sollte es niemand vorher merken.', 'Wodurch flog alles auf?'],
        ['Stromausfall', 'Mit einem Schlag ist es im ganzen Haus dunkel.', 'Wer war bei dir, und was habt ihr gemacht?'],
        ['Mein erster Tag im Verein', 'Neue Gesichter, und du kennst noch niemanden.', 'Wer hat dich als Erstes angesprochen?'],
        ['Rettung in letzter Minute', 'Beinahe wäre etwas schlimm ausgegangen.', 'Wer hat im richtigen Moment geholfen?'],
      ],
      woerter: [
        ['Satzanfänge', ['Zuerst', 'Plötzlich', 'Auf einmal', 'Kurz darauf', 'Im selben Moment', 'Vorsichtig', 'Zum Glück', 'Leider', 'Wenig später', 'Nach einer Weile', 'Schließlich', 'Am Ende', 'Seitdem']],
        ['Verben', ['flüsterte', 'rief', 'murmelte', 'antwortete', 'schlich', 'rannte', 'stolperte', 'kletterte', 'entdeckte', 'lauschte', 'zitterte', 'erschrak', 'umklammerte', 'atmete auf']],
        ['Gefühle und Sinne', ['aufgeregt', 'erleichtert', 'ängstlich', 'neugierig', 'enttäuscht', 'stolz', 'stockdunkel', 'eiskalt', 'mucksmäuschenstill', 'ein leises Knacken', 'ein lauter Knall', 'der Geruch von Rauch']],
        ['Wendungen', ['mir stockte der Atem', 'mein Herz klopfte bis zum Hals', 'ich traute meinen Augen nicht', 'mir fiel ein Stein vom Herzen', 'ich bekam eine Gänsehaut', 'ohne lange zu überlegen', 'so schnell ich konnte', 'vor lauter Aufregung', 'mit klopfendem Herzen', 'wie angewurzelt', 'zu meiner Überraschung']],
      ],
      beispiel: { titel: 'Eingesperrt im Schwimmbad', plan: ['Jana und ich', 'Hallenbad, letzten Freitag', 'zu lange geduscht', 'Tür war abgeschlossen', 'Tropfen, kalte Füße, Bauchkribbeln', 'Bademeister hatte einen Schlüssel'],
        teile: ['Letzten Freitag war ich mit Jana im Hallenbad. Nach dem Schwimmen standen wir noch lange unter der warmen Dusche und sangen.',
          'Als wir zur Umkleide wollten, rührte sich die Tür nicht. „Die ist abgeschlossen!“, flüsterte Jana. Irgendwo tropfte ein Hahn. Meine Füße wurden eiskalt, und in meinem Bauch kribbelte es. Mit beiden Fäusten trommelten wir gegen die Tür.',
          'Endlich klapperte draußen ein Schlüssel. Der Bademeister staunte, als er uns sah. Seitdem duschen wir immer ganz schnell.'] },
    },
    ber: {
      name: 'Bericht', icon: '📰', kurz: 'Schreibe genau auf, was wirklich geschehen ist.',
      plan: [['Wann war es?', 'Wann'], ['Wo war es?', 'Wo'], ['Wer war beteiligt?', 'Wer'], ['Was geschah zuerst?', 'Was 1'], ['Was geschah danach?', 'Was 2'], ['Was geschah zuletzt?', 'Was 3'], ['Welche Folgen hatte es?', 'Folgen']],
      teile: [['Einleitung', 'Beantworte in ein bis zwei Sätzen: Wann, wo, wer, was?'], ['Ablauf', 'Was geschah der Reihe nach?'], ['Folgen', 'Wie ging es aus? Was geschah danach?']],
      ziele: [['Alle W-Fragen beantworten', 'Such in deinem Text die Antworten auf: Wann? Wo? Wer? Was? Ergänze, was fehlt.'],
        ['Die Reihenfolge prüfen', 'Lies nach, ob alles in der Reihenfolge steht, in der es geschah.'],
        ['Nur schreiben, was wirklich war', 'Streiche Sätze, in denen nur steht, wie du etwas findest oder was du vermutest.'],
        ['In der Vergangenheit bleiben', 'Schau dir jedes Verb an. Steht es in der Vergangenheit?']],
      rueck: [['Man erfährt, wann und wo es war und wer dabei war.', 0], ['Alles steht in der richtigen Reihenfolge.', 1], ['Man erfährt, welche Folgen es hatte.', 2]],
      themen: [
        ['Unser Ausflug', 'Berichte für die Klassenseite, was ihr unternommen habt.', 'Welche Stationen hatte der Tag?'],
        ['Ein Unfall in der Pause', 'Jemand hat sich verletzt, und die Schule braucht einen Bericht.', 'Was geschah unmittelbar vor dem Unfall?'],
        ['Das Sportfest', 'Viele Klassen sind gegeneinander angetreten.', 'Welche Wettbewerbe gab es?'],
        ['Besuch bei der Feuerwehr', 'Berichte, was ihr dort sehen und ausprobieren durftet.', 'Wer hat euch herumgeführt?'],
        ['Unser Schulfest', 'Berichte für alle, die nicht dabei sein konnten.', 'Was gab es an den Ständen?'],
        ['Die kaputte Fensterscheibe', 'Es klirrt, und alle fragen: Wie ist das passiert?', 'Wer hat es gesehen?'],
        ['Ein Tag im Museum', 'Berichte, was ihr der Reihe nach angeschaut habt.', 'Wie lange wart ihr dort?'],
        ['Das Fußballspiel', 'Berichte über ein Spiel, das du gesehen oder mitgespielt hast.', 'Wie stand es zur Halbzeit und am Ende?'],
        ['Unsere Müllsammelaktion', 'Eine Gruppe macht einen Platz oder einen Weg sauber.', 'Wie viel Müll kam zusammen?'],
        ['Der Fahrradunfall', 'Berichte genau, damit man den Hergang versteht.', 'Aus welcher Richtung kamen die Beteiligten?'],
        ['Der Vorlesetag', 'Jemand kam in die Schule und las vor.', 'Welches Buch wurde vorgelesen?'],
        ['Das Konzert in der Turnhalle', 'Berichte über die Probe und den Auftritt.', 'Wer hat gespielt oder gesungen?'],
      ],
      woerter: [
        ['Satzanfänge', ['Am Montag', 'Gegen 10 Uhr', 'Zu Beginn', 'Zunächst', 'Anschließend', 'Danach', 'Kurze Zeit später', 'Währenddessen', 'Gleichzeitig', 'Zum Schluss', 'Am Nachmittag', 'Insgesamt']],
        ['Verben', ['stattfinden', 'teilnehmen', 'beobachten', 'verletzen', 'stürzen', 'zusammenstoßen', 'helfen', 'verständigen', 'eintreffen', 'untersuchen', 'berichten', 'erreichen', 'beenden']],
        ['Genaue Angaben', ['auf dem Pausenhof', 'an der Kreuzung', 'vor der Turnhalle', 'im Klassenzimmer', 'die Beteiligten', 'die Zeugin', 'der Zeuge', 'die Aufsicht', 'etwa 20 Minuten', 'ungefähr 50 Personen', 'am linken Arm', 'der Rettungsdienst']],
        ['Wendungen', ['aus diesem Grund', 'zur gleichen Zeit', 'nach Angaben der Zeugin', 'ohne nach links zu schauen', 'aus noch unbekannter Ursache', 'zum Glück wurde niemand verletzt', 'mit leichten Verletzungen', 'unter der Leitung von', 'im Anschluss daran', 'bis zum Ende der Veranstaltung']],
      ],
      beispiel: { titel: 'Wasserschaden in der Bücherei', plan: ['Dienstag, 4. März, gegen 9 Uhr', 'Schulbücherei', 'Frau Bach und die Klasse 3b', 'Wasser tropfte von der Decke', 'Bücher in den Gang getragen', 'Hausmeister drehte das Wasser ab', '30 Bücher nass, zwei Tage geschlossen'],
        teile: ['Am Dienstag, dem 4. März, tropfte gegen 9 Uhr Wasser von der Decke der Schulbücherei. Die Klasse 3b war mit Frau Bach gerade im Raum.',
          'Zuerst bemerkte ein Schüler eine Pfütze vor dem Regal. Danach trugen die Kinder die Bücher in den Gang. Anschließend drehte der Hausmeister das Wasser ab.',
          'Etwa 30 Bücher wurden nass. Die Bücherei blieb zwei Tage geschlossen. Verletzt wurde niemand.'] },
    },
    bes: {
      name: 'Beschreibung und Anleitung', icon: '🔧', kurz: 'Erkläre, wie etwas geht oder wie etwas aussieht.',
      plan: [['Was brauchst du?', 'Du brauchst'], ['Schritt 1', 'Schritt 1'], ['Schritt 2', 'Schritt 2'], ['Schritt 3', 'Schritt 3'], ['Schritt 4', 'Schritt 4'], ['Schritt 5', 'Schritt 5'], ['Worauf muss man achten?', 'Achtung']],
      planBes: [['Was oder wen beschreibst du?', 'Was'], ['Welchen Eindruck macht es im Ganzen?', 'Gesamteindruck'], ['Wie sieht es oben aus?', 'Oben'], ['Wie sieht es in der Mitte aus?', 'Mitte'], ['Wie sieht es unten aus?', 'Unten'], ['Was ist besonders daran?', 'Besonderes']],
      teile: [['Einleitung', 'Worum geht es, und was braucht man dafür?'], ['Hauptteil', 'Was macht man der Reihe nach? Versteht es jemand, der es noch nie gemacht hat?'], ['Schluss', 'Worauf muss man achten, oder was hat man am Ende?']],
      teileBes: [['Einleitung', 'Was oder wen beschreibst du? Welchen Eindruck hat man zuerst?'], ['Hauptteil', 'Welche Einzelheiten sieht man, der Reihe nach von oben nach unten?'], ['Schluss', 'Was ist das Besondere?']],
      ziele: [['Die Reihenfolge prüfen', 'Stell dir vor, du machst oder siehst es zum ersten Mal. Stimmt die Reihenfolge?'],
        ['Genaue Wörter suchen', 'Tausche zwei ungenaue Wörter wie „Ding“ oder „machen“ gegen genaue aus.'],
        ['Satzanfänge abwechseln', 'Fang nicht jeden Satz mit „Dann“ an. Der Wortspeicher hilft dir.'],
        ['Nichts vergessen', 'Vergleiche deinen Text mit deinem Plan. Fehlt etwas?']],
      rueck: [['Man weiß gleich am Anfang, worum es geht.', 0], ['Die Reihenfolge stimmt.', 1], ['Jemand, der es nicht kennt, könnte alles verstehen.', 1]],
      themen: [
        ['Mein Lieblingsspiel erklären', 'Jemand möchte mitspielen und kennt die Regeln noch nicht.', 'Wann hat man gewonnen?', 'anl'],
        ['So pflanzt man Kresse', 'Kresse wächst sogar auf der Fensterbank.', 'Worauf streut man die Samen?', 'anl'],
        ['Ein Tier beschreiben', 'Beschreibe ein Tier so genau, dass man es wiedererkennt.', 'Welche Farbe haben Fell, Federn oder Schuppen?', 'bes'],
        ['So bastelt man einen Papierflieger', 'Mit ein paar Knicken wird aus einem Blatt ein Flieger.', 'Welche Kante faltet man zuerst?', 'anl'],
        ['Mein Zimmer', 'Beschreibe dein Zimmer so, dass man es zeichnen könnte.', 'Was sieht man von der Tür aus zuerst?', 'bes'],
        ['Mein Pausenbrot', 'Erkläre, wie dein liebstes Pausenbrot entsteht.', 'Was kommt ganz nach unten?', 'anl'],
        ['Mein Rucksack', 'Dein Rucksack ist verloren gegangen. Wie sieht er aus?', 'Woran erkennt man ihn sofort?', 'bes'],
        ['Einen Obstsalat machen', 'Erkläre es so, dass man es allein nachmachen kann.', 'Welches Obst muss man schälen?', 'anl'],
        ['Ein Fahrradschlauch wird geflickt', 'Der Reifen ist platt. Was ist zu tun?', 'Wie findet man das Loch?', 'anl'],
        ['Eine Figur aus einem Buch', 'Beschreibe eine Figur, die du dir gut vorstellen kannst.', 'Welche Kleidung trägt sie?', 'bes'],
        ['So putzt man einen Käfig', 'Kaninchen, Hamster oder Vogel sollen es sauber haben.', 'Wohin kommt das Tier in dieser Zeit?', 'anl'],
        ['Mein liebster Platz draußen', 'Beschreibe einen Ort, an dem du gern bist.', 'Was hört und riecht man dort?', 'bes'],
      ],
      woerter: [
        ['Satzanfänge', ['Zuerst', 'Als Nächstes', 'Danach', 'Nun', 'Anschließend', 'Währenddessen', 'Sobald', 'Ganz oben', 'In der Mitte', 'Darunter', 'Auf der Rückseite', 'Zum Schluss']],
        ['Verben', ['falten', 'schneiden', 'kleben', 'mischen', 'verrühren', 'befestigen', 'umdrehen', 'verteilen', 'abmessen', 'glatt streichen', 'besteht aus', 'befindet sich', 'erkennt man']],
        ['Eigenschaften', ['länglich', 'rundlich', 'eckig', 'glatt', 'rau', 'gestreift', 'gefleckt', 'dunkelblau', 'hellgrün', 'so groß wie eine Hand', 'etwa 10 Zentimeter lang', 'aus Holz', 'aus Stoff']],
        ['Wendungen', ['Du brauchst dafür', 'Achte darauf, dass', 'Pass auf, dass', 'von oben nach unten', 'von links nach rechts', 'der Länge nach', 'Schritt für Schritt', 'auf den ersten Blick', 'besonders auffällig ist', 'Wenn alles trocken ist']],
      ],
      beispiel: { titel: 'So macht man eine Lupe aus Wasser', plan: ['Glas, Folie, Gummiband, Wasser', 'Münze ins Glas legen', 'Folie locker darüberlegen', 'Gummiband um den Rand spannen', 'Folie in der Mitte eindrücken', 'Wasser in die Mulde gießen', 'Folie darf kein Loch haben'],
        teile: ['Mit Wasser und Folie kannst du eine Lupe bauen. Du brauchst dafür ein Glas, durchsichtige Folie, ein Gummiband, Wasser und eine Münze.',
          'Lege zuerst die Münze in das Glas. Danach legst du die Folie locker darüber und spannst das Gummiband um den Rand. Drücke die Folie in der Mitte vorsichtig ein. Nun gießt du etwas Wasser in die Mulde.',
          'Schau von oben hindurch: Die Münze sieht größer aus. Achte darauf, dass die Folie kein Loch hat.'] },
    },
    bri: {
      name: 'Brief', icon: '✉️', kurz: 'Schreibe jemandem, was du erzählen oder erreichen möchtest.',
      plan: [['An wen schreibst du?', 'An wen'], ['Warum schreibst du?', 'Warum'], ['Was erzählst du, oder was möchtest du?', 'Was'], ['Welchen Grund oder welches Beispiel nennst du?', 'Grund'], ['Was fragst du am Ende?', 'Frage']],
      teile: [['Ort, Datum und Anrede', 'Wo und wann schreibst du? Wie sprichst du die Person an?'], ['Brieftext', 'Was soll die Person erfahren, und was möchtest du von ihr wissen?'], ['Gruß', 'Wie verabschiedest du dich? Vergiss deinen Vornamen nicht.']],
      ziele: [['Den Empfänger ansprechen', 'Lies nach, ob du die Person an zwei Stellen direkt ansprichst.'],
        ['Einen Grund nennen', 'Such deinen Wunsch oder deine Meinung. Steht dabei, warum?'],
        ['Höflich bleiben', 'Lies den Brief so, als hättest du ihn bekommen. Klingt etwas unfreundlich?'],
        ['Anrede und Gruß prüfen', 'Passen Anrede und Gruß zueinander und zu der Person?']],
      rueck: [['Anrede und Gruß passen zu der Person.', 0], ['Man versteht, warum ich schreibe.', 1], ['Ich habe einen Grund oder ein Beispiel genannt.', 1]],
      themen: [
        ['An die Großeltern', 'Erzähle, was du in letzter Zeit erlebt hast.', 'Worüber freuen sie sich bestimmt?'],
        ['Bitte an die Gemeinde: ein neues Spielgerät', 'Auf dem Spielplatz fehlt etwas.', 'Warum wäre es für viele Kinder gut?'],
        ['Einladung an eine Freundin', 'Du planst etwas und möchtest sie dabeihaben.', 'Was muss sie wissen, damit sie kommen kann?'],
        ['Post aus den Ferien', 'Schreibe jemandem, der zu Hause geblieben ist.', 'Was gibt es dort, was es bei euch nicht gibt?'],
        ['Ein Dankeschön', 'Jemand hat dir geholfen oder etwas geschenkt.', 'Was hast du mit dem Geschenk schon gemacht?'],
        ['Entschuldigung!', 'Es tut dir leid, und du möchtest es wiedergutmachen.', 'Was würdest du heute anders machen?'],
        ['An meine Lehrerin oder meinen Lehrer', 'Du hast einen Vorschlag für die Klasse.', 'Was würde dadurch besser?'],
        ['Gute Besserung', 'Ein Kind aus deiner Klasse ist schon lange krank.', 'Was hat es in der Schule verpasst?'],
        ['An mein späteres Ich', 'Schreibe dir selbst einen Brief für in fünf Jahren.', 'Was soll dein späteres Ich nicht vergessen?'],
        ['Frage an eine Forscherin', 'Du möchtest etwas wissen, das in keinem deiner Bücher steht.', 'Warum interessiert dich das?'],
        ['An die Bücherei', 'Es gibt ein Buch, das unbedingt ins Regal gehört.', 'Wem würde es gefallen?'],
        ['An ein Kind in einem anderen Land', 'Ihr kennt euch noch nicht. Stell dich vor.', 'Was möchtest du über das andere Land wissen?'],
      ],
      woerter: [
        ['Satzanfänge', ['Heute schreibe ich dir', 'Stell dir vor', 'Weißt du noch', 'Außerdem', 'Übrigens', 'Deshalb', 'Zum Beispiel', 'Besonders schön', 'Neulich', 'Hoffentlich', 'Vielleicht', 'Am liebsten']],
        ['Verben', ['wünschen', 'bitten', 'vorschlagen', 'erzählen', 'danken', 'einladen', 'hoffen', 'berichten', 'vermissen', 'sich freuen', 'sich entschuldigen', 'erklären']],
        ['Anrede und Gruß', ['Liebe', 'Lieber', 'Hallo', 'Sehr geehrte Frau', 'Sehr geehrter Herr', 'Sehr geehrte Damen und Herren', 'Viele Grüße', 'Liebe Grüße', 'Herzliche Grüße', 'Mit freundlichen Grüßen', 'Bis bald', 'Dein', 'Deine']],
        ['Wendungen', ['Vielen Dank für', 'Ich würde mich freuen, wenn', 'Könnten Sie bitte', 'Es wäre schön, wenn', 'Der Grund dafür ist', 'Ich finde das wichtig, weil', 'Wie geht es dir?', 'Hast du Lust', 'Ich freue mich auf deine Antwort', 'Was meinst du dazu?']],
      ],
      beispiel: { titel: 'An meinen Onkel: Danke für das Fernglas', plan: ['an Onkel Karl', 'Dank für das Fernglas', 'Specht am Baum gesehen', 'rote Federn genau erkannt', 'Kommst du im Mai?'],
        teile: ['Lindau, den 12. April\n\nLieber Onkel Karl,',
          'vielen Dank für das Fernglas! Gestern habe ich damit einen Specht entdeckt. Sogar die roten Federn an seinem Kopf konnte ich erkennen. Du hattest recht: Man muss nur lange genug still sitzen. Kommst du im Mai mit in den Wald?',
          'Viele Grüße\ndeine Ida'] },
    },
  };

  /* ---------------- Sichere Falschschreibungen ----------------
     Nur Formen, die KEIN anderes deutsches Wort sind (der Lint prüft das gegen ein Wörterbuch, wenn eines da ist). falsch: richtig, klein geschrieben; große Anfangsbuchstaben übernimmt der Kern. */
  D.FALSCH = {
    vieleicht: 'vielleicht', villeicht: 'vielleicht', vileicht: 'vielleicht', vielleich: 'vielleicht', nähmlich: 'nämlich', nemlich: 'nämlich', warscheinlich: 'wahrscheinlich', wahrscheinlig: 'wahrscheinlich',
    farrad: 'Fahrrad', fahrad: 'Fahrrad', fahrat: 'Fahrrad', ziehmlich: 'ziemlich', zimlich: 'ziemlich', plözlich: 'plötzlich', plötslich: 'plötzlich', plötzlig: 'plötzlich', plötztlich: 'plötzlich',
    endlig: 'endlich', entlich: 'endlich', ferig: 'fertig', fertich: 'fertig', wiso: 'wieso', daruf: 'darauf', schpielen: 'spielen', schpielte: 'spielte', schpiel: 'Spiel', schtein: 'Stein', schtand: 'stand',
    nehmlich: 'nämlich', intressant: 'interessant', interesant: 'interessant', interressant: 'interessant', apfell: 'Apfel', geburstag: 'Geburtstag', geburtztag: 'Geburtstag', gebursttag: 'Geburtstag',
    weinachten: 'Weihnachten', weihnachen: 'Weihnachten', gefunen: 'gefunden', gefundn: 'gefunden', erschrack: 'erschrak', aufeinmal: 'auf einmal', garnicht: 'gar nicht', garnichts: 'gar nichts', garkein: 'gar kein', garkeine: 'gar keine',
    trozdem: 'trotzdem', trotsdem: 'trotzdem', jezt: 'jetzt', jetz: 'jetzt', jetst: 'jetzt', numer: 'Nummer', famielie: 'Familie', familje: 'Familie', papir: 'Papier', bischen: 'bisschen', bißchen: 'bisschen',
    rükwärts: 'rückwärts', zurük: 'zurück', zurrück: 'zurück', stük: 'Stück', glüklich: 'glücklich', glücklig: 'glücklich', schreklich: 'schrecklich', schrecklig: 'schrecklich', komplet: 'komplett',
    freuhte: 'freute', frölich: 'fröhlich', gefärlich: 'gefährlich', gefehrlich: 'gefährlich', ungefär: 'ungefähr', zimmlich: 'ziemlich', verükt: 'verrückt', verrükt: 'verrückt', kaput: 'kaputt', naturlich: 'natürlich', natürlig: 'natürlich', eigendlich: 'eigentlich', eigentlig: 'eigentlich',
    wärend: 'während', draussen: 'draußen', drausen: 'draußen', schlieslich: 'schließlich', schließlig: 'schließlich', schmeterling: 'Schmetterling', lererin: 'Lehrerin',
  };
})();
