/* ==========================================================================
   Forscherwelt (Klasse 4, Forscher-Labor): die Inhalte – alles von Hand geschrieben und geprüft (Faktenblatt mit Quellen: siehe README).

   Vier Einheiten (Lehrplan Heimat- und Sachunterricht Bayern Jahrgangsstufe 3/4, Lernbereich „Natur und Umwelt“ und „Technik und Kultur“):
     STROM · MAGNET · SCHALL · WETTER & ERDACHSE
   Je Einheit: 4 bis 5 Erklärkarten (Text + selbstgezeichnete Abbildung), Versuche (js/games/klasse4/forscher-exp.js), 40 Quizfragen
   (je Stufe 1 bis 8 genau 5; Stufen 1–2 Wissen, 3–5 Anwenden, 6–8 Schlussfolgern) und zwei Sammelkarten (karten-daten.js, Reihe „Forscher-Labor“).

   Regeln für jede Frage (tests/lint-forscher.js prüft, was sich prüfen lässt):
   - GENAU eine richtige Antwort (a); w sind die falschen (1 bis 3, plausibel, aber eindeutig falsch).
   - why = „Warum?“-Erklärung (nach der Antwort), tip = Hinweis nach dem ersten Fehler (verrät die Lösung nicht).
   - Zahlen nur, wo sie sicher sind (Schallgeschwindigkeit in Luft etwa 340 m/s, 3 s ≈ 1 km, Erdachse 23,4°, 24 h, Steckdose 230 V, Flachbatterie 4,5 V).
   - Keine Fehlvorstellungen (Sperrliste im Lint): z. B. „Jahreszeiten durch Abstand“, „Wolken sind Wasserdampf“, „Strom wird verbraucht“.
   - Die Ids ('st1a' …) stehen im Spielstand (Wiederholung von gestern): Fragen nie umnummerieren; neue Fragen hinten anfügen, schlechte ersetzen statt löschen.

   Daten + unabhängiger Prüfer: tests/lint-forscher.js, tests/lib/forscher-props.js.
   ========================================================================== */
(function () {
  'use strict';
  const LT = window.LT;
  const K = (LT.k4 = LT.k4 || {});
  const FO = (K.fo = K.fo || {});

  /** Eine Quizfrage: [Stufe, Frage, richtige Antwort, falsche Antworten, Warum, Tipp, Abbildung (optional)] */
  const Q = (lv, q, a, w, why, tip, fig) => ({ lv, q, a, w, why, tip, fig: fig || null });

  /* ======================================================================= STROM */
  const STROM = [
    // ---- Stufe 1 (Wissen)
    Q(1, 'Welcher Teil eines einfachen Stromkreises ist die Quelle?', 'Die Batterie', ['Die Lampe', 'Der Schalter'],
      'Die Batterie liefert den Strom: Sie ist die Quelle. Die Lampe ist der Verbraucher, der Schalter öffnet und schließt den Kreis.', 'Die Quelle liefert den Strom für alle anderen Teile.'),
    Q(1, 'Was ist in einem Stromkreis mit Batterie, Schalter und Lampe der Verbraucher?', 'Die Lampe', ['Die Batterie', 'Der Schalter', 'Das Kabel'],
      'Der Verbraucher ist das Bauteil, das den Strom „nutzt“: Die Lampe wandelt elektrische Energie in Licht und Wärme um.', 'Welches Teil macht etwas, das du sehen kannst?'),
    Q(1, 'Der Schalter ist offen. Leuchtet die Lampe?', 'Nein, der Kreis ist nicht geschlossen.', ['Ja, sie leuchtet.', 'Ja, aber nur schwach.'],
      'Ein offener Schalter unterbricht den Stromkreis. Nur in einem geschlossenen Kreis fließt Strom.', 'Strom fließt nur im Kreis, wenn nirgends eine Lücke ist.', 'kreis-offen'),
    Q(1, 'Welches Material leitet den Strom?', 'Eisen', ['Holz', 'Gummi', 'Glas'],
      'Eisen ist ein Metall, und Metalle leiten den Strom. Holz, Gummi und Glas sind Nichtleiter.', 'Denk an Kabel und Drähte: Woraus bestehen sie?'),
    Q(1, 'Vor welcher Stromquelle musst du dich besonders in Acht nehmen?', 'Vor der Steckdose', ['Vor einer Flachbatterie', 'Vor einer Taschenlampe mit Batterie'],
      'Die Steckdose liefert 230 Volt und ist lebensgefährlich. Eine Flachbatterie hat nur 4,5 Volt und ist für Versuche ungefährlich.', 'Wie viele Volt hat eine Batterie, wie viele die Steckdose?'),

    // ---- Stufe 2 (Wissen)
    Q(2, 'Welches Material ist ein Nichtleiter?', 'Kunststoff', ['Kupfer', 'Aluminiumfolie', 'Graphit'],
      'Kunststoff leitet den Strom nicht. Darum sind Kabel außen mit Kunststoff umhüllt: Er schützt uns vor dem Strom.', 'Metalle und Graphit leiten. Was ist weder das eine noch das andere?'),
    Q(2, 'Was macht ein Schalter im Stromkreis?', 'Er öffnet und schließt den Stromkreis.', ['Er liefert den Strom.', 'Er macht das Licht heller.'],
      'Mit dem Schalter unterbrichst du den Kreis (aus) oder schließt ihn (an).', 'Was geschieht, wenn man ihn drückt oder umlegt?'),
    Q(2, 'Die Mine eines Bleistifts besteht aus Graphit. Leitet sie den Strom?', 'Ja, Graphit leitet den Strom.', ['Nein, nur Metalle leiten den Strom.', 'Nein, sie besteht ja aus Holz.'],
      'Graphit ist kein Metall und leitet trotzdem. Es gibt also auch Leiter, die keine Metalle sind. Das Holz außen herum leitet nicht.', 'Es gibt Leiter, die keine Metalle sind.'),
    Q(2, 'Womit kann man aus Sonnenlicht Strom gewinnen?', 'Mit einer Solarzelle', ['Mit einem Dynamo', 'Mit einem Schalter'],
      'Eine Solarzelle wandelt Licht in elektrische Energie um. Ein Dynamo braucht Bewegung.', 'Solar kommt von „Sonne“.'),
    Q(2, 'Was erzeugt bei einem Fahrrad ohne Batterie den Strom für das Licht, wenn man tritt?', 'Der Dynamo', ['Die Solarzelle', 'Der Schalter'],
      'Der Dynamo wird vom Rad gedreht und wandelt die Bewegung in elektrische Energie um.', 'Es braucht Bewegung, nicht Sonne.'),

    // ---- Stufe 3 (Anwenden)
    Q(3, 'Die Lampe in diesem Stromkreis leuchtet nicht. Warum?', 'Der Kreis hat eine Lücke und ist nicht geschlossen.', ['Die Lampe ist im Vergleich zur Batterie viel zu klein.', 'Das Kabel ist zu lang.'],
      'Strom fließt nur, wenn der Kreis ganz geschlossen ist. Eine Lücke unterbricht ihn.', 'Folge dem Weg des Stroms mit dem Finger. Wo hört er auf?', 'kreis-luecke'),
    Q(3, 'In die Lücke eines Stromkreises mit Batterie und Lampe legst du einen Holzstab. Was geschieht?', 'Die Lampe bleibt dunkel.', ['Die Lampe leuchtet hell.', 'Die Lampe leuchtet schwach.'],
      'Trockenes Holz ist ein Nichtleiter: Es schließt den Stromkreis nicht.', 'Ist Holz ein Leiter oder ein Nichtleiter?'),
    Q(3, 'In die Lücke eines Stromkreises mit Batterie und Lampe legst du einen Kupferdraht. Was geschieht?', 'Die Lampe leuchtet.', ['Die Lampe bleibt dunkel.', 'Die Batterie wird ausgeschaltet.'],
      'Kupfer ist ein Metall und leitet sehr gut. Der Kreis ist nun geschlossen.', 'Ist Kupfer ein Metall?'),
    Q(3, 'Warum sind Kabel außen mit Kunststoff umhüllt?', 'Kunststoff leitet nicht und schützt uns vor dem Strom.', ['Damit der Strom besser fließt.', 'Damit das Kabel schwerer wird.'],
      'Innen leitet das Kupfer den Strom, außen isoliert der Kunststoff. So bekommen wir keinen Schlag, wenn wir ein Kabel anfassen.', 'Leiter oder Nichtleiter: Was soll man gefahrlos anfassen können?'),
    Q(3, 'Welche Aussage über die Steckdose stimmt?', 'Sie liefert 230 Volt: Das ist lebensgefährlich.', ['Sie ist so ungefährlich wie eine Flachbatterie.', 'Mit einem Draht darf man sie prüfen.'],
      'Nie etwas in die Steckdose stecken! Die Spannung von 230 Volt kann tödlich sein. Experimente macht man nur mit Batterien.', 'Vergleiche 4,5 Volt mit 230 Volt.'),

    // ---- Stufe 4 (Anwenden)
    Q(4, 'Welcher Aufbau bringt die Lampe zum Leuchten?', 'Batterie, Lampe und ein ganz geschlossener Kreis aus Drähten', ['Batterie und Lampe, aber ein Draht fehlt', 'Lampe und Drähte, aber keine Batterie', 'Batterie, Lampe und Drähte, aber der Schalter im Kreis ist offen'],
      'Es braucht eine Quelle, einen Verbraucher und einen geschlossenen Kreis. In den anderen Aufbauten fehlt etwas oder der Kreis ist unterbrochen.', 'Prüfe nacheinander: Quelle? Verbraucher? Kreis geschlossen?'),
    Q(4, 'Zwei gleiche Lampen sind in Reihe an eine Batterie angeschlossen. Wie leuchten sie?', 'Beide leuchten schwächer als eine einzelne Lampe.', ['Beide leuchten heller als eine einzelne Lampe.', 'Nur die erste Lampe leuchtet.', 'Beide leuchten genauso hell wie eine einzelne Lampe.'],
      'In der Reihenschaltung teilen sich die Lampen die Spannung der Batterie. Jede bekommt weniger und leuchtet schwächer.', 'Beide müssen sich dieselbe Batterie teilen.'),
    Q(4, 'Zwei gleiche Lampen sind parallel angeschlossen. Du drehst eine heraus. Was geschieht mit der anderen?', 'Sie leuchtet weiter.', ['Sie geht auch aus.', 'Sie blinkt.'],
      'Bei der Parallelschaltung hat jede Lampe einen eigenen Stromweg. Fällt eine aus, bleibt der Weg der anderen geschlossen.', 'Jede Lampe hat ihren eigenen Weg.'),
    Q(4, 'Welcher Stoff leitet den Strom, ist aber kein Metall?', 'Graphit', ['Glas', 'Gummi aus einem Fahrradschlauch', 'Holz'],
      'Graphit (zum Beispiel die Bleistiftmine) leitet den Strom, obwohl es kein Metall ist. Glas, Gummi und trockenes Holz sind Nichtleiter.', 'Denk an ein Schreibgerät.'),
    Q(4, 'In einer Glühlampe wird elektrische Energie umgewandelt in …', 'Licht und Wärme', ['nur Licht', 'nur Wärme', 'Schall'],
      'Eine Glühlampe leuchtet und wird dabei auch heiß: Aus elektrischer Energie werden Licht und Wärme.', 'Wenn du eine leuchtende Glühlampe berührst, was spürst du?'),

    // ---- Stufe 5 (Anwenden)
    Q(5, 'Der Glühfaden in einer Lampe ist gerissen. Was bedeutet das für den Stromkreis?', 'Er ist an dieser Stelle unterbrochen.', ['Er ist weiter geschlossen.', 'Der Schalter ist offen.', 'Die Batterie ist aufgeladen.'],
      'Reißt der Draht in der Lampe, ist die Leitung unterbrochen. Dann fließt kein Strom mehr.', 'Der Strom muss durch die Lampe hindurch.'),
    Q(5, 'Du testest nacheinander Nagel, Kupferdraht und Gummiband in der Lücke eines Stromkreises. Bei wie vielen leuchtet die Lampe?', 'Bei zwei Gegenständen', ['Bei einem Gegenstand', 'Bei allen drei Gegenständen', 'Bei keinem'],
      'Nagel (Eisen) und Kupferdraht leiten, das Gummiband nicht.', 'Welche der drei Dinge sind Metalle?'),
    Q(5, 'Das Kabel eines Elektrogeräts ist beschädigt, das blanke Metall liegt frei. Was tust du?', 'Nichts anfassen und einen Erwachsenen rufen.', ['Mit Klebeband umwickeln und dann einfach weiterbenutzen.', 'Mit nassen Fingern prüfen, ob es noch geht.'],
      'Ein beschädigtes Kabel kann lebensgefährlich sein. Nur Erwachsene dürfen so etwas reparieren lassen.', 'Wer darf mit Netzstrom arbeiten?'),
    Q(5, 'Eine Solarzelle wandelt um:', 'Licht in elektrische Energie', ['elektrische Energie in Licht', 'Wärme in Schall', 'Bewegung in Licht'],
      'Die Solarzelle macht aus Sonnenlicht elektrische Energie. Die Lampe macht es umgekehrt.', 'Was „schluckt“ die Solarzelle, und was gibt sie ab?'),
    Q(5, 'Ein Dynamo wandelt um:', 'Bewegung in elektrische Energie', ['elektrische Energie in Bewegung', 'Licht in Bewegung', 'Wärme in elektrische Energie'],
      'Wird der Dynamo gedreht, entsteht elektrische Energie. Ein Elektromotor macht es umgekehrt.', 'Was muss man beim Dynamo tun, damit er Strom liefert?'),

    // ---- Stufe 6 (Schlussfolgern)
    Q(6, 'Bei einer alten Lichterkette geht eine Lampe aus, und alle anderen gehen auch aus. Was schließt du daraus?', 'Die Lampen sind in Reihe geschaltet.', ['Die Lampen sind parallel geschaltet.', 'Die Batterie ist zu stark.', 'Die Lampen bestehen aus Metall.'],
      'Nur in einer Reihenschaltung unterbricht eine ausgefallene Lampe den ganzen Kreis.', 'Was passiert bei einer Reihenschaltung, wenn eine Stelle unterbrochen ist?'),
    Q(6, 'In deinem Zimmer fällt eine Lampe aus, die anderen im Haus leuchten weiter. Was folgt daraus?', 'Die Lampen im Haus sind parallel geschaltet.', ['Die Lampen im Haus sind in Reihe geschaltet.', 'Die Lampen hängen an Batterien.', 'Der Strom ist aufgebraucht.'],
      'Parallel geschaltete Lampen haben jeweils einen eigenen Stromweg und arbeiten unabhängig voneinander.', 'Jede Lampe hat bei dieser Schaltung ihren eigenen Weg.'),
    Q(6, 'Du willst prüfen, ob ein Gegenstand den Strom leitet. Wie gehst du vor?', 'Ich setze ihn in einen Kreis mit Batterie und Lampe ein.', ['Ich verbinde ihn direkt mit beiden Polen der Batterie, ohne Lampe.', 'Ich halte ihn an die Steckdose.', 'Ich wiege ihn.'],
      'Mit Batterie und Lampe ist der Versuch gefahrlos. Ohne Lampe gäbe es einen Kurzschluss, und die Steckdose ist lebensgefährlich.', 'Du brauchst etwas, an dem du erkennst, ob Strom fließt – und nichts Gefährliches.'),
    Q(6, 'Warum ist ein Kreis nur aus Batterie und Draht (ohne Lampe) keine gute Idee?', 'Es fließt sehr viel Strom: Draht und Batterie werden heiß (Kurzschluss).', ['Ohne Lampe fließt gar kein Strom, weil der Kreis dann keinen Verbraucher hat.', 'Der Draht leitet dann nicht.', 'Die Batterie lädt sich auf.'],
      'Ohne Verbraucher ist der Widerstand sehr klein, der Strom wird groß, und Draht und Batterie erhitzen sich. Das nennt man Kurzschluss.', 'Der Verbraucher begrenzt den Strom.'),
    Q(6, 'Warum ist Leitungswasser in Verbindung mit Strom gefährlich?', 'Wasser, in dem Stoffe gelöst sind, leitet den Strom.', ['Wasser ist ein Nichtleiter, man wird nur nass.', 'Wasser macht den Strom stärker.', 'Wasser verbraucht den Strom.'],
      'Im Leitungswasser sind Salze und andere Stoffe gelöst, darum leitet es. Elektrogeräte gehören nie ins Wasser, auch nicht in die Nähe der Badewanne.', 'Denk an Salzwasser im Versuch.'),

    // ---- Stufe 7 (Schlussfolgern)
    Q(7, 'Schalter geschlossen, Lampe dunkel. Du setzt eine neue Batterie ein, und die Lampe leuchtet. Was war die Ursache?', 'Die alte Batterie war leer.', ['Der Schalter war kaputt.', 'Die Lampe war vorher zu hell.', 'Der Stromkreis war vorher offen.'],
      'Mit der neuen Batterie leuchtet die Lampe, und sonst wurde nichts geändert. Also konnte die alte Batterie keinen Strom mehr liefern.', 'Was hast du geändert? Das muss es gewesen sein.'),
    Q(7, 'Welche Aussage über Leiter stimmt?', 'Alle Metalle leiten den Strom.', ['Alles, was glänzt, leitet den Strom.', 'Nur Kupfer leitet den Strom.', 'Nichts Festes leitet den Strom.'],
      'Alle Metalle sind Leiter, aber nicht nur Kupfer. Glänzendes wie Glas kann ein Nichtleiter sein.', 'Denk an Eisen, Aluminium und Kupfer.'),
    Q(7, 'Ein Kind sagt: „In der Lampe wird der Strom verbraucht, auf dem Rückweg fließt nichts mehr.“ Was stimmt?', 'Der Strom fließt im ganzen Kreis, in der Lampe wird Energie umgewandelt.', ['Das stimmt: In der Lampe verschwindet der Strom, auf dem Rückweg fließt nichts.', 'Das stimmt: Die Lampe speichert den Strom.', 'Der Strom fließt nur, wenn die Lampe ausgeschaltet ist.'],
      'Strom fließt im ganzen geschlossenen Kreis. Was die Lampe „braucht“, ist elektrische Energie: Sie wird in Licht und Wärme umgewandelt.', 'Strom fließt im Kreis herum.'),
    Q(7, 'Welche Aussage über Stromquellen stimmt?', 'Eine Batterie speichert Energie, eine Solarzelle wandelt Licht um.', ['Eine Solarzelle speichert Strom für Jahre.', 'Ein Dynamo braucht Sonnenlicht.', 'Die Steckdose erzeugt selbst Strom.'],
      'Die Batterie speichert chemische Energie, die Solarzelle macht aus Licht Strom, der Dynamo aus Bewegung. Der Strom der Steckdose kommt aus Kraftwerken.', 'Was geht in die Quelle hinein, und was kommt heraus?'),
    Q(7, 'Welche Regel gilt immer, wenn du etwas über Strom ausprobierst?', 'Mit der Steckdose experimentiere ich nie.', ['Mit der Steckdose experimentiere ich nur, wenn die Hände trocken sind.', 'Mit der Steckdose darf ich experimentieren, wenn ich Gummistiefel trage.', 'Mit der Steckdose experimentiere ich nur, wenn ich es schnell mache.'],
      'Netzstrom ist lebensgefährlich. Es gibt keinen sicheren Trick. Experimentiere nur mit Batterien.', 'Gibt es Ausnahmen bei Netzstrom?'),

    // ---- Stufe 8 (Schlussfolgern)
    Q(8, 'Schalter geschlossen, Batterie in Ordnung, Lampe dunkel, ein Kabel liegt lose neben der Klemme. Was ist wahrscheinlich?', 'Der Stromkreis ist an der Klemme unterbrochen.', ['Die Lampe ist zu hell eingestellt.', 'Der Schalter leitet den Strom zurück.', 'Die Batterie hat zu viel Strom.'],
      'Ein loses Kabel ist eine Lücke im Stromkreis. Dort fließt kein Strom, also bleibt die Lampe dunkel.', 'Wo ist der Kreis nicht geschlossen?'),
    Q(8, 'Eine Batterie und drei gleiche Lampen sind in Reihe geschaltet. Eine Lampe wird herausgedreht. Was geschieht?', 'Die beiden anderen Lampen gehen aus.', ['Die beiden anderen leuchten heller.', 'Nichts ändert sich.', 'Die beiden anderen leuchten weiter, aber schwächer.'],
      'In der Reihenschaltung gibt es nur einen Weg. Ohne die dritte Lampe ist er unterbrochen.', 'Wie viele Wege hat der Strom in einer Reihenschaltung?'),
    Q(8, 'Drei gleiche Lampen sind parallel an eine Batterie angeschlossen. Wie hell leuchtet jede im Vergleich zu einer einzelnen Lampe an derselben Batterie?', 'Jede leuchtet genauso hell.', ['Jede leuchtet nur ein Drittel so hell.', 'Jede leuchtet dreimal so hell.', 'Nur eine leuchtet.'],
      'Parallel bekommt jede Lampe die volle Spannung der Batterie und leuchtet wie allein. Die Batterie wird dafür aber schneller leer.', 'Jede hat ihren eigenen Weg zur Batterie.'),
    Q(8, 'Welche Reihenfolge der Energieumwandlungen passt zu einem Fahrrad mit Dynamo-Licht?', 'Bewegung → elektrische Energie → Licht', ['Licht → Bewegung → elektrische Energie', 'Wärme → elektrische Energie → Bewegung', 'elektrische Energie → Bewegung → Licht'],
      'Das Treten dreht den Dynamo (Bewegung), er erzeugt elektrische Energie, und die Lampe macht daraus Licht und etwas Wärme.', 'Was passiert zuerst, wenn du in die Pedale trittst?'),
    Q(8, 'Wie stellst du sicher fest, ob eine Lampe kaputt ist?', 'Ich teste sie in einem funktionierenden Stromkreis.', ['Ich halte sie an die Steckdose.', 'Das kann man nie feststellen, man muss immer eine neue kaufen.'],
      'Leuchtet sie dort nicht, ist sie defekt. Mit der Steckdose würdest du dich in Lebensgefahr bringen.', 'Ändere nur einen Teil des Aufbaus und beobachte.'),
  ];

  /* ======================================================================= MAGNET */
  const MAGNET = [
    Q(1, 'Wie heißen die zwei Pole eines Magneten?', 'Nordpol und Südpol', ['Pluspol und Minuspol', 'Rotpol und Blaupol'],
      'Jeder Magnet hat einen Nordpol und einen Südpol. Plus und Minus gibt es bei der Batterie.', 'Magnetpole sind nach Himmelsrichtungen benannt.'),
    Q(1, 'Was zieht ein Magnet an?', 'Einen Eisennagel', ['Ein Stück Holz', 'Ein Stück Glas', 'Ein Gummiband'],
      'Ein Magnet zieht Eisen an. Holz, Glas und Gummi werden nicht angezogen.', 'Welches der Dinge ist aus Metall?'),
    Q(1, 'Zwei Magnete nähern sich mit gleichen Polen (zum Beispiel Nord an Nord). Was geschieht?', 'Sie stoßen sich ab.', ['Sie ziehen sich an.', 'Nichts geschieht.'],
      'Gleiche Pole stoßen sich ab, ungleiche Pole ziehen sich an.', 'Gleich und gleich gesellt sich hier nicht.'),
    Q(1, 'Was zeigt die Nadel eines Kompasses?', 'Die Himmelsrichtung Norden', ['Die Uhrzeit', 'Das Wetter', 'Die Höhe über dem Meer'],
      'Die Nadel ist ein kleiner Magnet. Sie richtet sich im Magnetfeld der Erde aus und zeigt ungefähr nach Norden.', 'Kompass und Himmelsrichtung gehören zusammen.'),
    Q(1, 'Ein Magnet liegt unter einem dünnen Blatt Papier, auf dem eine Büroklammer liegt. Was geschieht?', 'Die Büroklammer wird durch das Papier angezogen.', ['Das Papier schirmt den Magneten ab, nichts geschieht.', 'Die Büroklammer wird vom Papier abgestoßen.'],
      'Das Magnetfeld wirkt durch dünne Stoffe wie Papier hindurch.', 'Das Magnetfeld ist unsichtbar. Hält Papier es auf?'),

    Q(2, 'Welches Material zieht ein Magnet an?', 'Eisen', ['Aluminium', 'Kupfer', 'Glas'],
      'Eisen (und Nickel und Kobalt) werden von einem Magneten angezogen. Aluminium und Kupfer sind zwar Metalle, aber nicht magnetisch.', 'Nicht jedes Metall ist magnetisch.'),
    Q(2, 'Welche Pole ziehen sich an?', 'Nordpol und Südpol', ['Nordpol und Nordpol', 'Südpol und Südpol'],
      'Ungleiche Pole ziehen sich an.', 'Es müssen zwei verschiedene Pole sein.'),
    Q(2, 'Wo ist die Kraft eines Stabmagneten am stärksten?', 'An den Polen', ['In der Mitte', 'Überall gleich stark'],
      'An den beiden Enden, den Polen, ist die Kraft am größten. In der Mitte ist sie am schwächsten.', 'Die Eisenspäne hängen an einer bestimmten Stelle besonders dicht.'),
    Q(2, 'Was ist ein Magnetfeld?', 'Der Raum um einen Magneten, in dem seine Kraft wirkt', ['Die glatte Oberfläche eines Magneten, an der er klebt', 'Ein Magnet aus Eisenspänen'],
      'Das Magnetfeld ist der unsichtbare Bereich um den Magneten, in dem er Kräfte ausübt.', 'Es ist größer als der Magnet selbst.'),
    Q(2, 'Wie macht man ein Magnetfeld sichtbar?', 'Mit Eisenfeilspänen', ['Mit Wasser', 'Mit Kreide', 'Mit Sand'],
      'Eisenfeilspäne werden im Magnetfeld selbst zu kleinen Magneten und ordnen sich zu Linien.', 'Der Stoff muss selbst vom Magneten beeinflusst werden.'),

    Q(3, 'Du teilst einen Stabmagneten in der Mitte durch. Was hast du dann?', 'Zwei kleinere Magnete mit je zwei Polen', ['Einen Nordpol und einen Südpol, getrennt', 'Zwei Stücke Eisen ohne Magnetkraft', 'Nur noch einen Magneten'],
      'Jedes Stück eines geteilten Magneten hat wieder einen Nordpol und einen Südpol. Einzelne Pole gibt es nicht.', 'Kann man einen Pol allein abtrennen?'),
    Q(3, 'Ein Magnet liegt neben einem Eisennagel, einer Alufolie, einem Holzklotz und einem Kupferdraht. Wie viele Dinge zieht er an?', 'Nur einen', ['Zwei', 'Alle vier', 'Keinen'],
      'Nur der Eisennagel wird angezogen. Aluminium und Kupfer sind Metalle, aber nicht magnetisch, und Holz ebenfalls nicht.', 'Geh die Dinge einzeln durch: Ist es Eisen?'),
    Q(3, 'Du hältst einen Kompass ruhig. Wohin zeigt die rote Spitze der Nadel?', 'Ungefähr nach Norden', ['Nach Süden, dorthin, wo mittags die Sonne steht', 'Zur Sonne', 'Nach oben'],
      'Die rote Spitze ist der Nordpol der Nadel. Er zeigt ungefähr zum geografischen Norden.', 'Der Kompass richtet sich nach der Erde, nicht nach der Sonne.'),
    Q(3, 'Du willst kleine Eisenspäne aus einem Sandhaufen holen. Was hilft?', 'Ein Magnet, denn er zieht nur das Eisen an.', ['Ein Sieb mit Wasser, denn Eisen ist leichter als Sand.', 'Ein Magnet, denn er zieht Sand an.', 'Ein Kompass, denn er sammelt das Eisen.'],
      'Der Magnet zieht die Eisenspäne an und lässt den Sand liegen.', 'Was zieht ein Magnet an, was nicht?'),
    Q(3, 'Zwei Magnete kleben aneinander. Welche Pole berühren sich?', 'Ein Nordpol und ein Südpol', ['Zwei Nordpole', 'Zwei Südpole'],
      'Nur ungleiche Pole ziehen sich an und bleiben aneinander haften.', 'Welche Pole ziehen sich an?'),

    Q(4, 'Zwei Magnete liegen so, dass sich ein Nordpol und ein Nordpol gegenüberstehen. Was spürst du?', 'Sie stoßen sich ab.', ['Sie ziehen sich an.', 'Sie drehen sich beide mit.'],
      'Gleichnamige Pole (Nord–Nord oder Süd–Süd) stoßen sich ab.', 'Sind die Pole gleich oder ungleich?'),
    Q(4, 'Du brauchst einen Gegenstand, den der Magnet nicht anzieht. Welchen nimmst du?', 'Einen Kupferdraht', ['Einen Eisennagel', 'Eine Eisenschraube', 'Eine Büroklammer aus Stahl'],
      'Kupfer wird nicht angezogen. Eisen und Stahl schon.', 'Eisen und Stahl sind magnetisch. Was ist es nicht?'),
    Q(4, 'Die rote Nadelspitze eines Kompasses zeigt auf deiner Karte nach oben, die Richtung Norden ist oben. Wo liegt Westen?', 'Links', ['Rechts', 'Unten'],
      'Norden oben, Osten rechts, Süden unten, Westen links.', 'Stell dir die Windrose vor: Norden oben, dann im Uhrzeigersinn weiter.'),
    Q(4, 'Du hältst einen starken Magneten neben einen Kompass. Was geschieht mit der Nadel?', 'Sie dreht sich zum Magneten und zeigt falsch.', ['Sie zeigt weiter genau nach Norden.', 'Sie bricht ab.', 'Sie fängt an, sich schnell und ohne Ende im Kreis zu drehen.'],
      'Der Magnet in der Nähe wirkt stärker auf die Nadel als die Erde. Darum zeigt sie falsch. Halte Magnete und Eisen vom Kompass fern.', 'Zwei Magnete beeinflussen sich.'),
    Q(4, 'Wo wirkt ein Hufeisenmagnet besonders stark?', 'An und zwischen seinen beiden Enden, den Polen', ['In der Mitte des Bogens', 'Nur außen am Bogen'],
      'Die beiden Pole liegen dicht beieinander. Zwischen ihnen ist das Magnetfeld besonders stark.', 'Wo sitzen die Pole?'),

    Q(5, 'Mit einem Magneten unter einer Pappe bewegst du eine Büroklammer auf der Pappe. Warum klappt das?', 'Das Magnetfeld wirkt durch die dünne Pappe hindurch.', ['Die Pappe ist selbst ein Magnet.', 'Die Klammer ist leichter als die Pappe und rutscht deshalb mit.', 'Der Magnet schmilzt die Pappe.'],
      'Magnetfelder gehen durch dünne Stoffe wie Papier und Pappe. Die Klammer wird durch die Pappe hindurch angezogen.', 'Magnetfelder lassen sich nicht leicht abschirmen.'),
    Q(5, 'An einem Magneten hängt ein Eisennagel, und an dem Nagel hängt eine Büroklammer. Was hat der Nagel dann zeitweise?', 'Er ist selbst zum Magneten geworden.', ['Er ist rostig geworden.', 'Er ist schwerer geworden.', 'Nichts hat sich geändert.'],
      'Der Magnet macht den Nagel für eine Zeit selbst magnetisch. Darum kann er die Klammer halten.', 'Warum hält der Nagel die Büroklammer?'),
    Q(5, 'Zwei Magnete stoßen sich ab. Du drehst einen um 180 Grad um. Was geschieht jetzt?', 'Sie ziehen sich an.', ['Sie stoßen sich weiter ab.', 'Sie lösen sich auf.'],
      'Nach dem Umdrehen stehen sich ungleiche Pole gegenüber, und ungleiche Pole ziehen sich an.', 'Was passiert mit den Polen, die sich gegenüberstehen?'),
    Q(5, 'Welcher Pol der Kompassnadel ist meist rot gefärbt?', 'Der Nordpol der Nadel', ['Der Südpol der Nadel', 'Beide Pole der Nadel gleichzeitig', 'Keiner'],
      'Die rote Spitze ist der Nordpol der Nadel: Sie zeigt ungefähr nach Norden.', 'Die Farbe hilft, Norden zu finden.'),
    Q(5, 'Woran erkennen wir, dass die Erde wie ein riesiger Magnet wirkt?', 'Daran, dass sich Kompassnadeln ausrichten', ['Daran, dass Eisen zu Boden fällt', 'Daran, dass es Tag und Nacht gibt', 'Daran, dass es Jahreszeiten gibt'],
      'Die Kompassnadel richtet sich im Magnetfeld der Erde aus. Eisen fällt wegen der Schwerkraft nach unten, Tag und Nacht und Jahreszeiten haben andere Ursachen.', 'Was richtet sich bei der Erde aus?'),

    Q(6, 'Du bewegst einen Magneten unter einem Blatt, auf dem Eisenspäne liegen. Was siehst du?', 'Die Späne bewegen sich mit und ordnen sich zu Linien.', ['Nichts, denn Papier schirmt ab.', 'Die Späne schmelzen.', 'Die Späne fliegen weg und kommen nie zurück.'],
      'Das Magnetfeld wirkt durch das Papier. Die Späne zeigen den Verlauf des Feldes.', 'Das Feld wirkt durch dünnes Papier.'),
    Q(6, 'Ein Stab wird vom Nordpol eines Magneten angezogen und vom Südpol abgestoßen. Was ist der Stab?', 'Ein Magnet', ['Ein Stück Eisen', 'Ein Stück Holz', 'Ein Stück Kupfer'],
      'Abgestoßen wird nur etwas, das selbst ein Magnet ist. Ein Stück Eisen würde von beiden Polen angezogen.', 'Abstoßen können nur Magnete.'),
    Q(6, 'Du streichst eine Nadel mit einem Magneten und lässt sie auf einem Blättchen im Wasser schwimmen. Sie dreht sich und bleibt in einer Richtung stehen. Warum?', 'Die Nadel ist magnetisch geworden und richtet sich nach der Erde aus.', ['Das Wasser strömt immer in diese eine Richtung und nimmt die Nadel einfach mit.', 'Die Nadel ist zu schwer.', 'Die Nadel sucht die Sonne.'],
      'So baut man einen einfachen Kompass: Die magnetisierte Nadel richtet sich im Magnetfeld der Erde aus.', 'Was wird mit der Nadel durch das Streichen?'),
    Q(6, 'Warum verfälscht ein Eisenträger in der Nähe die Anzeige eines Kompasses?', 'Das Eisen zieht die Nadel an.', ['Eisen ist zu schwer.', 'Eisen leitet den Strom.', 'Eisen schaltet den Kompass aus.'],
      'Eisen wird von der Magnetnadel angezogen und lenkt sie vom Norden ab.', 'Was zieht ein Magnet an?'),
    Q(6, 'Ein Stabmagnet wird in vier Stücke zerteilt. Wie viele Pole haben alle Stücke zusammen?', 'Acht', ['Zwei', 'Vier', 'Sechs'],
      'Jedes Stück ist wieder ein vollständiger Magnet mit zwei Polen: 4 · 2 = 8.', 'Wie viele Pole hat jedes Stück?'),

    Q(7, 'Im Recycling sortiert ein Magnet Dosen aus Stahl von Dosen aus Aluminium. Wie funktioniert das?', 'Stahl wird angezogen, Aluminium nicht.', ['Aluminium wird angezogen, Stahl nicht.', 'Beide werden gleich stark angezogen.', 'Der Magnet schmilzt das Aluminium.'],
      'Stahl enthält Eisen und wird angezogen. Aluminium ist nicht magnetisch.', 'Eisen ja, Aluminium nein.'),
    Q(7, 'Du näherst den Nordpol eines Stabmagneten dem Nordpol einer Kompassnadel. Was geschieht?', 'Die Nadel dreht sich weg: Gleiche Pole stoßen sich ab.', ['Die Nadel dreht sich hin: Gleiche Pole ziehen sich an.', 'Nichts, denn die Nadel ist zu klein.'],
      'Nord stößt Nord ab. Die Nadel weicht aus.', 'Nord und Nord: gleich oder ungleich?'),
    Q(7, 'Die rote Spitze deines Kompasses zeigt nach rechts. Wo liegt dann die Richtung Osten?', 'Unten', ['Oben', 'Links', 'Rechts'],
      'Die rote Spitze zeigt nach Norden, also ist Norden rechts. Von dort aus im Uhrzeigersinn: Osten ist unten, Süden links, Westen oben.', 'Drehe die Windrose im Kopf, bis Norden rechts liegt.'),
    Q(7, 'Ein Magnet haftet an einer Kühlschranktür. Was folgt daraus?', 'Die Tür besteht zumindest zum Teil aus Eisen oder Stahl.', ['Die Tür besteht aus Aluminium.', 'Die Tür besteht aus Glas und Kunststoff, ganz ohne Metall.', 'Die Tür besteht aus Holz.'],
      'Ein Magnet haftet nur an Dingen aus Eisen, Nickel oder Kobalt (und den meisten Stahlsorten).', 'Woran haftet ein Magnet?'),
    Q(7, 'Warum richten sich Eisenfeilspäne um einen Stabmagneten in Linien aus?', 'Sie werden selbst zu kleinen Magneten und richten sich aus.', ['Sie sind zu schwer zum Liegen.', 'Sie suchen Wasser.', 'Sie werden warm.'],
      'Im Magnetfeld werden die Späne kurz selbst zu winzigen Magneten und ordnen sich entlang der Feldlinien.', 'Was passiert mit Eisen in der Nähe eines Magneten?'),

    Q(8, 'Dein Kompass zeigt in einem Raum plötzlich in eine ganz andere Richtung als draußen. Was ist die wahrscheinlichste Erklärung?', 'In der Nähe liegen ein Magnet oder große Eisenteile.', ['Die Erde hat in diesem Moment ihren Magnetpol gewechselt.', 'Der Kompass ist im Haus kaputtgegangen.', 'Es ist Abend.'],
      'Magnete und Eisen in der Nähe lenken die Nadel ab. Darum hält man Kompass und Magnete auseinander.', 'Was kann die Nadel außer der Erde noch beeinflussen?'),
    Q(8, 'Der Nordpol von Magnet A zieht den Pol x von Magnet B an und stößt den Pol y von Magnet C ab. Was sind x und y?', 'x ist ein Südpol, y ist ein Nordpol.', ['x ist ein Nordpol, y ist ein Südpol.', 'x und y sind beide Südpole.', 'x und y sind beide Nordpole.'],
      'Ungleiche Pole ziehen sich an: x muss ein Südpol sein. Gleiche Pole stoßen sich ab: y muss ein Nordpol sein.', 'Prüfe einzeln: Anziehen heißt ungleich, abstoßen heißt gleich.'),
    Q(8, 'Wenn die Sonne bei uns am höchsten steht, ist sie im Süden. Du schaust zur Sonne. Wo zeigt die rote Nadelspitze deines Kompasses hin?', 'Hinter dich', ['Auf die Sonne zu', 'Nach links', 'Nach rechts'],
      'Die Sonne steht im Süden. Die rote Spitze zeigt nach Norden, also in die entgegengesetzte Richtung: hinter dich.', 'Norden liegt gegenüber von Süden.'),
    Q(8, 'Ein Eisenstab wird mit einem Magneten oft in einer Richtung bestrichen. Was ist das Ergebnis?', 'Der Stab wird selbst zu einem schwachen Magneten.', ['Der Stab wird schwerer.', 'Der Stab verliert Eisen.', 'Nichts, denn ein Eisenstab kann niemals magnetisch werden.'],
      'Durch das Streichen richten sich die kleinen Magnetteilchen im Eisen aus. Der Stab wird schwach magnetisch.', 'So baut man auch einen einfachen Kompass.'),
    Q(8, 'Welche Aussage über Magnete stimmt?', 'Jeder Magnet hat immer zwei Pole.', ['Alle Metalle sind magnetisch.', 'Ein Nordpol zieht einen Nordpol an.', 'Ein Magnet wirkt nur, wenn er den Gegenstand berührt.'],
      'Es gibt keinen Magneten mit nur einem Pol. Nicht alle Metalle sind magnetisch, gleiche Pole stoßen sich ab, und das Magnetfeld wirkt auch ohne Berührung.', 'Kann man einen Pol allein bekommen?'),
  ];

  /* ======================================================================= SCHALL */
  const SCHALL = [
    Q(1, 'Wodurch entsteht Schall?', 'Durch Schwingungen', ['Durch Stillstand', 'Durch Licht'],
      'Wenn etwas schnell hin und her schwingt, entsteht Schall.', 'Was tut eine gezupfte Saite?'),
    Q(1, 'Was ist eine Schallquelle?', 'Eine gezupfte Gitarrensaite', ['Ein ruhender Stein', 'Ein stilles Buch'],
      'Die schwingende Saite erzeugt den Ton. Ein ruhender Stein schwingt nicht.', 'Eine Schallquelle schwingt.'),
    Q(1, 'Wo breitet sich Schall im Alltag meist aus?', 'In der Luft', ['Nur im Wasser', 'Nur in Eisen'],
      'Meist erreicht der Schall unser Ohr durch die Luft.', 'Was ist rings um dich im Zimmer?'),
    Q(1, 'Wie nennt man den Schall, der von einer Wand zurückgeworfen wird?', 'Echo', ['Blitz', 'Dynamo', 'Kompass'],
      'Trifft Schall auf eine glatte, harte Wand, wird er zurückgeworfen. Wir hören ihn ein zweites Mal: ein Echo.', 'Man hört es in den Bergen.'),
    Q(1, 'Was schützt dein Gehör an sehr lauten Orten?', 'Gehörschutz', ['Eine Sonnenbrille', 'Handschuhe'],
      'Gehörschutz (zum Beispiel Ohrstöpsel) macht laute Geräusche leiser, bevor sie das Ohr erreichen.', 'Es muss etwas für die Ohren sein.'),

    Q(2, 'Ein Lineal ragt über die Tischkante, du tippst es an. Warum hörst du einen Ton?', 'Das Lineal schwingt.', ['Das Lineal leuchtet.', 'Das Lineal wird warm.'],
      'Das schwingende Lineal bringt die Luft in Bewegung, und wir hören das als Ton.', 'Was kannst du am Lineal sehen?'),
    Q(2, 'Wo gibt es keinen Schall?', 'Im leeren Raum (Vakuum)', ['Unter Wasser', 'In einem Zimmer', 'Auf einem Berg'],
      'Schall braucht einen Stoff, der schwingen kann. Im luftleeren Raum gibt es keinen.', 'Schall braucht etwas, das mitschwingt.'),
    Q(2, 'Was ist ein hoher Ton?', 'Viele Schwingungen in einer Sekunde', ['Wenige Schwingungen in einer Sekunde', 'Eine sehr große Schwingung'],
      'Je schneller etwas schwingt, desto höher ist der Ton.', 'Hoch heißt schnell schwingen.'),
    Q(2, 'Wovon hängt die Lautstärke ab?', 'Von der Größe der Schwingung', ['Von der Zahl der Schwingungen pro Sekunde', 'Von der Farbe der Schallquelle'],
      'Eine große Schwingung ergibt einen lauten Ton, eine kleine einen leisen.', 'Die Tonhöhe hängt an der Schnelligkeit. Was ist es bei der Lautstärke?'),
    Q(2, 'Wie schnell ist Schall in der Luft ungefähr?', 'Etwa 340 Meter pro Sekunde', ['Etwa 34 Meter pro Sekunde', 'Etwa 3.400 Meter pro Sekunde', 'Etwa 300.000 Kilometer pro Sekunde'],
      'In Luft legt Schall etwa 340 Meter in einer Sekunde zurück. 300.000 Kilometer pro Sekunde ist die Geschwindigkeit des Lichts.', 'Schall ist schnell, aber viel langsamer als Licht.'),

    Q(3, 'Du zupfst eine Gitarrensaite stärker. Was ändert sich?', 'Der Ton wird lauter, aber nicht höher.', ['Der Ton wird höher, aber nicht lauter.', 'Der Ton wird tiefer.', 'Es ändert sich nichts.'],
      'Stärkeres Zupfen macht die Schwingung größer: Der Ton wird lauter. Die Tonhöhe bleibt gleich.', 'Lautstärke und Tonhöhe sind zwei verschiedene Dinge.'),
    Q(3, 'Zwei gleich dicke, gleich straff gespannte Saiten sind verschieden lang. Welche klingt höher?', 'Die kürzere Saite', ['Die längere Saite', 'Beide gleich'],
      'Eine kürzere Saite schwingt schneller und klingt höher.', 'Auf der Gitarre greift man weiter oben, um höhere Töne zu spielen.'),
    Q(3, 'Zwei gleich lange Saiten: Eine ist straff gespannt, die andere locker. Welche klingt höher?', 'Die straffer gespannte', ['Die lockerere', 'Beide gleich'],
      'Eine straff gespannte Saite schwingt schneller und klingt höher. Beim Stimmen der Gitarre dreht man an den Wirbeln.', 'Was macht man, wenn man eine Gitarre stimmt?'),
    Q(3, 'Warum hört man im Weltall keinen Knall?', 'Dort gibt es keine Luft, in der sich Schall ausbreiten kann.', ['Dort ist es zu kalt.', 'Dort ist es zu hell.', 'Dort knallt es nie.'],
      'Ohne Luft (und ohne anderen Stoff) kann sich Schall nicht ausbreiten.', 'Was braucht Schall zum Ausbreiten?'),
    Q(3, 'Du rufst gegen eine Felswand und hörst das Echo nach 1 Sekunde. Wie weit ist die Wand ungefähr entfernt? (Schall in Luft: etwa 340 m pro Sekunde)', 'Etwa 170 Meter', ['Etwa 340 Meter', 'Etwa 17 Meter', 'Etwa 680 Meter'],
      'In 1 Sekunde legt der Schall hin und zurück etwa 340 Meter zurück. Zur Wand sind es also die Hälfte: etwa 170 Meter.', 'Der Schall muss hin und zurück.'),

    Q(4, 'Warum siehst du einen Blitz früher, als du den Donner hörst?', 'Licht ist viel schneller als Schall.', ['Der Donner entsteht später.', 'Der Blitz ist viel lauter als der Donner.', 'Schall ist schneller als Licht.'],
      'Das Licht erreicht uns fast sofort, der Schall braucht etwa 3 Sekunden für 1 Kilometer.', 'Was ist schneller: Licht oder Schall?'),
    Q(4, 'Eine Stimmgabel schwingt 440-mal in der Sekunde, eine andere 220-mal. Welche klingt höher?', 'Die mit 440 Schwingungen', ['Die mit 220 Schwingungen', 'Beide gleich hoch'],
      'Mehr Schwingungen pro Sekunde ergeben einen höheren Ton.', 'Viele Schwingungen: hoch oder tief?'),
    Q(4, 'In welchem Stoff breitet sich Schall am schnellsten aus?', 'In Metall', ['In Luft', 'In Wasser', 'Im Vakuum'],
      'Im Metall ist Schall am schnellsten, im Wasser langsamer, in Luft noch langsamer. Im Vakuum breitet er sich gar nicht aus.', 'Je dichter gepackt die Teilchen, desto schneller geht es meist.'),
    Q(4, 'Ein Kind klopft an das eine Ende eines langen Metallrohrs, du hältst das Ohr ans andere Ende. Wie kommt der Schall zu dir?', 'Durch das Metall und die Luft, durch das Metall schneller.', ['Nur durch die Luft.', 'Gar nicht.', 'Nur durch das Metall, durch die Luft kommt gar kein Schall an.'],
      'Schall breitet sich in beiden Stoffen aus. Im Metall ist er schneller. Darum hört man das Klopfen durch das Rohr zuerst.', 'Welche Stoffe liegen zwischen dir und dem Kind?'),
    Q(4, 'Wie bringst du eine Saite dazu, höher zu klingen?', 'Man spannt sie straffer.', ['Man lockert sie.', 'Man macht sie länger.'],
      'Straffer gespannt oder kürzer: beides macht den Ton höher.', 'Was macht man an den Wirbeln einer Gitarre?'),

    Q(5, 'Warum hallt es in einem leeren Raum mit kahlen Wänden mehr als in einem Zimmer mit Teppichen und Vorhängen?', 'Glatte, harte Wände werfen den Schall gut zurück, weiche Stoffe schlucken ihn.', ['Teppiche und Vorhänge erzeugen viel zusätzlichen Schall, der sich im Raum verteilt.', 'Leere Räume sind wärmer.', 'Vorhänge leiten Strom.'],
      'Harte, glatte Flächen werfen Schall zurück, weiche Stoffe schlucken ihn. Darum klingt es in Möbelzimmern ruhiger.', 'Wie ist die Oberfläche, die den Schall zurückwirft?'),
    Q(5, 'Ein Echo kehrt nach 4 Sekunden zurück. Wie weit ist das Hindernis etwa entfernt? (Schall: etwa 340 m pro Sekunde)', 'Etwa 680 Meter', ['Etwa 1.360 Meter', 'Etwa 340 Meter', 'Etwa 4 Meter'],
      'In 4 Sekunden legt der Schall etwa 1.360 Meter zurück, aber hin und zurück. Das Hindernis ist also halb so weit entfernt: etwa 680 Meter.', 'Der Schall legt den Weg zweimal zurück.'),
    Q(5, 'Fledermäuse rufen sehr hohe Töne (Ultraschall), die wir nicht hören. Wozu?', 'Sie orientieren sich am zurückkommenden Echo.', ['Sie wollen damit nur möglichst laut sein und Menschen wecken.', 'Sie wärmen sich damit und halten so den Körper warm.', 'Sie verscheuchen damit andere Tiere und rufen ihre Feinde herbei.'],
      'Fledermäuse hören das Echo ihrer Rufe und erkennen so Hindernisse und Beute, auch in völliger Dunkelheit.', 'Was geschieht mit Schall, der auf ein Hindernis trifft?'),
    Q(5, 'Ein Ton ist hoch und leise. Was gilt für die Schwingung?', 'Viele Schwingungen pro Sekunde, jede nur klein', ['Wenige Schwingungen pro Sekunde, jede groß', 'Viele Schwingungen pro Sekunde, jede groß', 'Wenige Schwingungen pro Sekunde, jede nur klein'],
      'Hoch bedeutet viele Schwingungen pro Sekunde, leise bedeutet kleine Schwingungen.', 'Hoch und leise hängen an zwei verschiedenen Eigenschaften.'),
    Q(5, 'Warum sollte man bei lauter Musik über Kopfhörer Pausen machen?', 'Das Ohr braucht Ruhe, sonst kann es dauerhaft Schaden nehmen.', ['Die Musik wird sonst leiser.', 'Die Ohren werden sonst größer.', 'Die Kopfhörer werden sonst heiß.'],
      'Dauerhafter Lärm kann das Gehör schädigen. Ein geschädigtes Gehör erholt sich oft nicht wieder.', 'Was ist besser für das Gehör: Dauerlärm oder Pausen?'),

    Q(6, 'Wale hören einander im Wasser über sehr große Entfernungen. Warum?', 'Schall breitet sich im Wasser gut und schnell aus.', ['Im Wasser ist Schall deutlich langsamer als in der Luft, deshalb hört man weniger.', 'Wale können weit sehen.', 'Im Wasser gibt es keinen Schall.'],
      'Wasser leitet Schall gut, und er ist dort sogar schneller als in der Luft.', 'Wasser ist ein Stoff, in dem Schall sich ausbreitet.'),
    Q(6, 'Zwei Saiten sind gleich lang und gleich straff, eine ist dünn, eine dick. Welche klingt tiefer?', 'Die dicke', ['Die dünne', 'Beide gleich'],
      'Eine dicke Saite ist schwerer und schwingt langsamer: Sie klingt tiefer. Darum haben tiefe Instrumente dicke Saiten.', 'Schwere Dinge schwingen langsamer.'),
    Q(6, 'Wie lange braucht Schall in der Luft für 1.700 Meter? (etwa 340 m pro Sekunde)', 'Etwa 5 Sekunden', ['Etwa 1 Sekunde', 'Etwa 17 Sekunden', 'Etwa 50 Sekunden'],
      '1.700 : 340 = 5. In 5 Sekunden legt der Schall 1.700 Meter zurück.', 'Teile den Weg durch die Strecke pro Sekunde.'),
    Q(6, 'Wie müsste ein Instrument gebaut sein, damit es besonders tiefe Töne spielt?', 'Mit langen, dicken Saiten', ['Mit kurzen, dünnen, straffen Saiten', 'Mit kurzen, dünnen Saiten', 'Mit sehr straff gespannten Saiten'],
      'Lang, dick und locker gespannt macht tiefe Töne. Kurz, dünn und straff macht hohe Töne.', 'Wie sieht ein Kontrabass im Vergleich zu einer Geige aus?'),
    Q(6, 'Ein Feuerwerk explodiert 680 Meter entfernt. Wie lange nach dem Aufleuchten hörst du den Knall? (Schall: etwa 340 m pro Sekunde)', 'Nach etwa 2 Sekunden', ['Sofort', 'Nach etwa 1 Sekunde', 'Nach etwa 20 Sekunden'],
      'Das Licht ist praktisch sofort da. Der Schall braucht 680 : 340 = 2 Sekunden.', 'Das Licht braucht fast keine Zeit.'),

    Q(7, 'Warum gibt es im Weltall keinen Schall, obwohl dort manchmal etwas explodiert?', 'Ohne einen Stoff, der schwingen kann, kann sich Schall nicht ausbreiten.', ['Explosionen im Weltall sind so weit weg, dass der Knall zu leise für uns ist.', 'Im Weltall ist Schall zu schnell.', 'Im Weltall gibt es keine Explosionen.'],
      'Schall ist eine Schwingung in einem Stoff. Im leeren Raum fehlt der Stoff.', 'Woraus besteht der leere Raum?'),
    Q(7, 'Zwei Becher sind mit einer straff gespannten Schnur verbunden (Becher-Telefon). Du sprichst in den einen Becher, und dein Freund hört dich am anderen. Warum klappt das?', 'Die Schnur gibt die Schwingungen deiner Stimme weiter.', ['Durch die Schnur fließt Strom.', 'Die Schnur ist innen hohl, und die Stimme fliegt hindurch.', 'Die Becher verstärken die Stimme mit einem kleinen Lautsprecher.'],
      'Schall ist eine Schwingung. Der Becher fängt sie auf, die straffe Schnur gibt sie weiter, und der andere Becher macht sie wieder hörbar. Schall läuft also auch durch feste Stoffe.', 'Woraus besteht Schall, und was kann ihn weitergeben?'),
    Q(7, 'Ton A hat 200 Schwingungen pro Sekunde, Ton B hat 400. Ton B ist …', 'höher als Ton A.', ['tiefer als Ton A.', 'gleich hoch wie Ton A.', 'lauter als Ton A.'],
      'Mehr Schwingungen pro Sekunde ergeben einen höheren Ton. Über die Lautstärke sagen die Zahlen nichts.', 'Tonhöhe oder Lautstärke: Was sagt die Schwingungszahl?'),
    Q(7, 'Eine Straße ist laut. Was hilft, damit es im Haus leiser ist?', 'Dicke Wände und dichte Fenster', ['Dünne Glasscheiben', 'Offene Fenster', 'Ein Metallblech an der Wand'],
      'Dicke, dichte Bauteile schwächen den Schall ab. Offene Fenster lassen ihn ungehindert herein.', 'Was soll dem Schall im Weg stehen?'),
    Q(7, 'Was haben Stimmbänder, Gitarrensaite und die Membran eines Lautsprechers gemeinsam?', 'Sie schwingen und erzeugen dadurch Schall.', ['Sie bestehen alle aus demselben Metall wie ein Kabel.', 'Sie leuchten.', 'Sie leiten Strom.'],
      'Alle drei sind Schallquellen. Schall entsteht immer durch Schwingungen.', 'Was tun alle Schallquellen?'),

    Q(8, 'Ein Echo kommt nach 6 Sekunden zurück. Wie weit ist die Wand etwa entfernt? (Schall: etwa 340 m pro Sekunde)', 'Etwa 1.020 Meter', ['Etwa 2.040 Meter', 'Etwa 340 Meter', 'Etwa 510 Meter'],
      'In 6 Sekunden legt der Schall 2.040 Meter zurück, hin und zurück. Die Wand ist halb so weit entfernt: 1.020 Meter.', 'Welche Strecke ist das: nur hin oder hin und zurück?'),
    Q(8, 'Du verkürzt die schwingende Länge einer Saite auf die Hälfte. Wie ändert sich der Ton?', 'Er wird deutlich höher.', ['Er wird tiefer.', 'Er bleibt gleich.', 'Er wird nur lauter, aber nicht höher.'],
      'Eine halb so lange Saite schwingt doppelt so schnell: Der Ton ist eine Oktave höher.', 'Kurz heißt schnell schwingen.'),
    Q(8, 'Ein Radio spielt im Nebenzimmer, aber du hörst es nur leise. Was folgt daraus?', 'Die Wand schwächt den Schall ab.', ['Die Wand verstärkt den Schall, aber nur ein bisschen.', 'Durch Wände geht kein Schall.', 'Das Radio ist kaputt.'],
      'Schall geht durch feste Stoffe, wird aber schwächer. Darum hörst du das Radio leise, aber du hörst es.', 'Du hörst es ja trotzdem.'),
    Q(8, 'Welche Aussage über Schall stimmt?', 'Schall ist eine Schwingung, die sich in Stoffen ausbreitet.', ['Schall breitet sich in der Luft schneller aus als Licht und braucht keinen Stoff.', 'Schall braucht keinen Stoff.', 'Schall besteht aus Strom.'],
      'Schall braucht einen Stoff (Luft, Wasser, Metall). Er ist viel langsamer als Licht und hat mit Strom nichts zu tun.', 'Was braucht Schall, was nicht?'),
    Q(8, 'Blitz und Donner kommen fast gleichzeitig. Was bedeutet das?', 'Das Gewitter ist sehr nah, der Schall hat einen kurzen Weg.', ['Das Gewitter ist weit weg.', 'Das Gewitter ist sehr weit weg, aber das Licht hat einen kurzen Weg.', 'Der Donner kommt früher als der Blitz.'],
      'Das Licht ist sofort da. Kommt der Donner auch fast sofort, war sein Weg sehr kurz, das Gewitter also ganz nah.', 'Was braucht für die Strecke mehr Zeit?'),
  ];

  /* ======================================================================= WETTER & ERDACHSE */
  const WETTER = [
    Q(1, 'Wodurch entstehen Tag und Nacht?', 'Durch die Drehung der Erde um sich selbst', ['Dadurch, dass die Sonne um die Erde wandert', 'Durch die Mondphasen'],
      'Die Erde dreht sich einmal in etwa 24 Stunden um sich selbst. Die Seite zur Sonne hat Tag, die andere Nacht.', 'Was bewegt sich wirklich: die Sonne oder die Erde?'),
    Q(1, 'Wie lange dauert eine Drehung der Erde um sich selbst ungefähr?', '24 Stunden', ['12 Stunden', '365 Tage', '1 Stunde'],
      'Ein Tag dauert etwa 24 Stunden.', 'Ein Tag und eine Nacht zusammen.'),
    Q(1, 'Wie lange braucht die Erde für einen Umlauf um die Sonne?', 'Ein Jahr', ['Einen Tag', 'Einen Monat'],
      'Die Erde umkreist die Sonne in etwa 365 Tagen, also in einem Jahr.', 'Denk an die vier Jahreszeiten: Wie lange dauert es, bis sie einmal alle vorbei sind?'),
    Q(1, 'Wie nennt man Regen, Schnee und Hagel zusammen?', 'Niederschlag', ['Verdunstung', 'Luftdruck'],
      'Alles Wasser, das aus den Wolken auf die Erde fällt, heißt Niederschlag.', 'Es fällt nieder.'),
    Q(1, 'In welcher Himmelsrichtung geht die Sonne auf?', 'Im Osten', ['Im Westen', 'Im Süden', 'Im Norden'],
      'Die Sonne geht im Osten auf und im Westen unter. Mittags steht sie bei uns im Süden.', 'Wo geht sie abends unter? Dort ist es das Gegenteil.'),

    Q(2, 'Wie heißt das Gerät, das die Temperatur misst?', 'Thermometer', ['Barometer', 'Regenmesser'],
      'Das Thermometer misst die Temperatur in Grad Celsius.', 'Therm- erinnert an Wärme.'),
    Q(2, 'Welches Gerät misst den Luftdruck?', 'Barometer', ['Thermometer', 'Windfahne'],
      'Das Barometer misst den Luftdruck. Er wird in Hektopascal angegeben.', 'Bar- erinnert an Druck.'),
    Q(2, 'Wie lautet die richtige Reihenfolge der Jahreszeiten?', 'Frühling, Sommer, Herbst, Winter', ['Frühling, Herbst, Sommer, Winter', 'Sommer, Frühling, Winter, Herbst'],
      'Auf den Frühling folgt der Sommer, dann der Herbst und der Winter. Danach beginnt es wieder von vorn.', 'Auf den Winter folgt wieder der Frühling.'),
    Q(2, 'Welche Wolke bringt oft Gewitter?', 'Cumulonimbus (Gewitterwolke)', ['Cirrus (Federwolke)', 'Stratus (flache Schichtwolke)'],
      'Die hoch aufgetürmte Cumulonimbus-Wolke ist die Gewitterwolke.', 'Sie ist hoch und dunkel.'),
    Q(2, 'Was tut die Sonne im Wasserkreislauf?', 'Sie lässt Wasser verdunsten.', ['Sie lässt Wasser gefrieren.', 'Sie macht Wasser salzig.'],
      'Die Wärme der Sonne lässt Wasser verdunsten. Es steigt als Wasserdampf auf.', 'Wärme verändert das Wasser.'),

    Q(3, 'Welche Aussage über die Jahreszeiten stimmt?', 'Sie entstehen, weil die Erdachse geneigt ist.', ['Sie entstehen, weil die Erde im Sommer der Sonne näher ist.', 'Sie entstehen durch die Drehung der Erde in 24 Stunden.', 'Sie entstehen, weil der Mond die Sonne verdeckt.'],
      'Die Erdachse ist um 23,4 Grad geneigt. Darum treffen die Sonnenstrahlen im Lauf des Jahres unterschiedlich steil auf.', 'Was ist an der Erdachse besonders?'),
    Q(3, 'Wann steht die Sonne bei uns mittags am höchsten?', 'Im Sommer', ['Im Winter', 'Im Herbst', 'Immer gleich hoch'],
      'Im Sommer steht die Mittagssonne hoch am Himmel, im Winter niedrig.', 'Denk an die Schatten: Wann sind sie kurz?'),
    Q(3, 'Wie sind die Tage im Sommer bei uns im Vergleich zum Winter?', 'Länger', ['Kürzer', 'Gleich lang'],
      'Im Sommer ist es bei uns bis zu etwa 16 Stunden hell, im Winter nur etwa 8 Stunden.', 'Wann wird es abends spät dunkel?'),
    Q(3, 'Auf der Südhalbkugel: Wie ist es, wenn bei uns im Juli Sommer ist?', 'Dort ist Winter.', ['Dort ist auch Sommer.', 'Dort ist immer Sommer.', 'Dort ist Herbst.'],
      'Wenn die Nordhalbkugel der Sonne zugeneigt ist, ist die Südhalbkugel von ihr abgeneigt. Die Jahreszeiten sind dort umgekehrt.', 'Wenn eine Halbkugel zur Sonne geneigt ist, ist es die andere nicht.'),
    Q(3, 'Was geschieht beim Kondensieren?', 'Wasserdampf wird zu winzigen Wassertröpfchen.', ['Wasser wird zu Wasserdampf.', 'Wasser wird zu Eis.'],
      'Kühlt Wasserdampf ab, kondensiert er zu Tröpfchen. So entstehen Wolken und Nebel.', 'Der Dampf wird kalt.'),

    Q(4, 'Woraus bestehen Wolken?', 'Aus Wassertröpfchen und (hoch oben) Eiskristallen', ['Aus reinem, unsichtbarem Wasserdampf', 'Aus Rauch und Staub, die vom Boden hoch in den Himmel aufsteigen', 'Aus Watte'],
      'Wasserdampf ist unsichtbar. Wolken sind sichtbar, weil sie aus winzigen Tröpfchen oder Eiskristallen bestehen.', 'Was ist sichtbar: Dampf oder Tröpfchen?'),
    Q(4, 'Welche Wolkenart sieht aus wie dünne weiße Federn hoch am Himmel?', 'Cirrus', ['Cumulus', 'Stratus', 'Cumulonimbus'],
      'Cirrus heißt Federwolke. Sie liegt sehr hoch und besteht aus Eiskristallen.', 'Diese Wolken liegen ganz hoch und sind sehr dünn.'),
    Q(4, 'Du zählst 6 Sekunden zwischen Blitz und Donner. Wie weit ist das Gewitter etwa entfernt?', '2 Kilometer', ['6 Kilometer', '3 Kilometer', '1 Kilometer'],
      'Je 3 Sekunden sind etwa 1 Kilometer. 6 Sekunden sind also etwa 2 Kilometer.', 'Teile die Sekunden durch 3.'),
    Q(4, 'Wo suchst du bei einem Gewitter am besten Schutz?', 'In einem Haus oder in einem Auto', ['Unter einem einzelnen Baum', 'Auf einem freien Feld', 'Am Seeufer'],
      'Ein Gebäude oder ein Auto schützt am besten. Einzelne Bäume, freie Flächen und Gewässer sind gefährlich.', 'Wo ist man von einem festen Dach geschützt?'),
    Q(4, 'Was zeigt ein Regenmesser an?', 'Wie viel Niederschlag gefallen ist', ['Wie stark der Wind weht', 'Wie warm es ist', 'Wie hoch der Luftdruck an diesem Ort gerade ist'],
      'Der Regenmesser fängt Regen auf. Man liest in Millimetern ab: 1 mm entspricht 1 Liter Wasser pro Quadratmeter.', 'Es fängt etwas auf, das von oben kommt.'),

    Q(5, 'Bei uns ist Juni. Wie steht die Nordhalbkugel zur Sonne?', 'Sie ist der Sonne zugeneigt.', ['Sie ist von der Sonne abgeneigt.', 'Sie liegt im Schatten der Südhalbkugel.', 'Sie ist der Sonne genau abgewandt.'],
      'Im Juni ist die Nordhalbkugel zur Sonne geneigt. Darum ist bei uns Sommer.', 'Im Sommer scheint die Sonne steil.'),
    Q(5, 'Im Januar ist die Erde der Sonne etwas näher als im Juli. Trotzdem ist bei uns im Januar Winter. Warum?', 'Weil die Nordhalbkugel dann von der Sonne weggeneigt ist.', ['Weil die Sonne im Januar deutlich weniger Licht und Wärme aussendet.', 'Weil die Erde im Januar stillsteht.', 'Weil im Januar der Mond vor der Sonne steht.'],
      'Nicht der Abstand, sondern die Neigung der Erdachse bestimmt die Jahreszeiten. Der Unterschied im Abstand ist klein.', 'Was bestimmt die Jahreszeiten: Abstand oder Neigung?'),
    Q(5, 'Welcher Schritt kommt im Wasserkreislauf direkt nach dem Verdunsten?', 'Der Wasserdampf steigt auf und kühlt ab.', ['Es regnet.', 'Das Wasser versickert.', 'Das Wasser gefriert.'],
      'Erst steigt der Dampf auf und kühlt ab, dann kondensiert er zu Wolken, dann fällt Niederschlag.', 'Zuerst muss der Dampf nach oben.'),
    Q(5, 'Was zeigt eine Windfahne an?', 'Woher der Wind kommt', ['Wohin der Wind weht', 'Wie schnell der Wind ist', 'Wie warm der Wind ist'],
      'Die Spitze der Windfahne zeigt in die Richtung, aus der der Wind kommt. Ein Westwind kommt also aus Westen.', 'Die Fahne dreht sich in den Wind.'),
    Q(5, 'Ein Hochdruckgebiet (Hoch) bringt bei uns meist …', 'freundliches, trockenes Wetter', ['dichte Wolken und tagelang Dauerregen', 'Sturm und Gewitter', 'Hagel und Schnee'],
      'Bei Hochdruck sinkt die Luft ab, Wolken lösen sich auf. Ein Tief dagegen bringt oft Wolken, Regen und Wind.', 'Hoch klingt gut. Was bringt dann das Tief?'),

    Q(6, 'Warum ist es bei uns im Sommer wärmer als im Winter?', 'Die Sonne steht höher, ihre Strahlen treffen steiler auf, und die Tage sind länger.', ['Die Erde ist der Sonne näher.', 'Die Sonne ist im Sommer stärker.', 'Die Erde dreht sich im Sommer viel schneller um ihre eigene Achse als im Winter, deshalb ist es heißer.'],
      'Steil auftreffende Strahlen und lange Tage erwärmen den Boden stärker. Mit dem Abstand hat es nichts zu tun.', 'Denk an Sonnenhöhe und Tageslänge.'),
    Q(6, 'Du fliegst im Januar nach Australien. Welche Jahreszeit erwartet dich dort?', 'Sommer', ['Winter', 'Herbst', 'Frühling'],
      'Im Januar ist die Südhalbkugel der Sonne zugeneigt. In Australien ist dann Sommer.', 'Dort ist es umgekehrt wie bei uns.'),
    Q(6, 'Angenommen, die Erdachse wäre nicht geneigt. Was wäre dann anders?', 'Es gäbe keine Jahreszeiten wie heute.', ['Es gäbe keinen Tag und keine Nacht mehr.', 'Die Erde würde nicht mehr um die Sonne laufen.', 'Es wäre immer Nacht.'],
      'Ohne Neigung wäre das ganze Jahr über die Sonnenhöhe etwa gleich. Tag und Nacht entstehen aber durch die Drehung der Erde und gäbe es weiter.', 'Wofür ist die Neigung verantwortlich?'),
    Q(6, 'Aus dem Kühlschrank genommen beschlägt eine kalte Glasflasche draußen. Warum?', 'Der Wasserdampf der Luft kondensiert an der kalten Flasche.', ['Das Wasser dringt von innen durch das Glas nach außen und tropft ab.', 'Das Glas hat winzige Löcher.', 'Die Kälte erzeugt Wasser aus dem Nichts.'],
      'Warme Luft enthält unsichtbaren Wasserdampf. An der kalten Fläche kühlt er ab und kondensiert zu Tröpfchen, wie in der Wolke.', 'Wo kommt das Wasser her, wenn nicht aus der Flasche?'),
    Q(6, 'In einem Wasserkreislauf-Modell tropft es an einer kalten Folie. Was stellt die kalte Folie dar?', 'Die kalte Luft in der Höhe, wo Wolken entstehen', ['Das warme Meer, aus dem das Wasser langsam verdunstet', 'Die Sonne, die das Wasser erwärmt', 'Den Boden, in den das Wasser versickert'],
      'Am kalten Teil kondensiert der Dampf zu Tröpfchen. In der Natur passiert das in der kalten Höhe.', 'Wo kühlt der Dampf ab?'),

    Q(7, 'Das Barometer fällt schnell. Was erwartest du?', 'Das Wetter wird schlechter, ein Tief nähert sich.', ['Das Wetter wird besser.', 'Es bleibt auf jeden Fall gleich.', 'Es wird heiß.'],
      'Fallender Luftdruck zeigt oft ein herannahendes Tief an, mit Wolken, Regen und Wind.', 'Tief heißt niedriger Luftdruck.'),
    Q(7, 'Am 21. Juni steht die Sonne mittags bei uns im Vergleich zum 21. Dezember …', 'viel höher am Himmel.', ['viel niedriger am Himmel.', 'genau gleich hoch.', 'genau senkrecht über uns.'],
      'Im Sommer erreicht die Sonne bei uns über 60 Grad Höhe, im Winter nur unter 20 Grad. Senkrecht über uns steht sie bei uns nie.', 'Vergleiche die Schattenlänge im Sommer und im Winter.'),
    Q(7, 'Zwischen Blitz und Donner liegen 15 Sekunden. Was ist am vernünftigsten?', 'Das Gewitter ist etwa 5 Kilometer weg, ich gehe vorsichtshalber ins Gebäude.', ['Es ist noch viel zu weit weg, deshalb bleibe ich in Ruhe draußen auf dem freien Hügel.', 'Ich stelle mich unter einen einzelnen Baum.', 'Ich gehe zum See und warte dort.'],
      '15 Sekunden sind etwa 5 Kilometer. Ein Gewitter kann schnell näher kommen. Gehe in ein Gebäude oder ein Auto, nie unter einen einzelnen Baum.', 'Rechne zuerst die Entfernung aus.'),
    Q(7, 'Der Himmel ist von einer gleichmäßigen grauen Wolkendecke bedeckt, es nieselt. Welche Wolkenart ist das wahrscheinlich?', 'Stratus (Schichtwolke)', ['Cirrus (Federwolke)', 'Cumulonimbus (Gewitterwolke)', 'Cumulus (Haufenwolke)'],
      'Stratus bildet eine graue, gleichmäßige Decke und bringt oft Niesel.', 'Eine Schicht oder ein Haufen?'),
    Q(7, 'Warum steht das Thermometer einer Wetterstation im Schatten?', 'Die Sonne würde es aufheizen, es soll die Lufttemperatur messen.', ['Die Sonne würde das Thermometer zerstören.', 'Im Schatten ist es immer viel kälter als in der Sonne, deshalb misst man dort.', 'Es soll nicht nass werden.'],
      'In der Sonne würde das Thermometer sich selbst aufwärmen und zu viel anzeigen. Man misst die Temperatur der Luft.', 'Was soll das Thermometer anzeigen: die Luft oder sich selbst?'),

    Q(8, 'Die Nordhalbkugel ist von der Sonne weggeneigt. Welche Jahreszeit ist dann auf der Südhalbkugel?', 'Sommer', ['Winter', 'Frühling', 'Herbst'],
      'Wenn die Nordhalbkugel Winter hat, ist die Südhalbkugel der Sonne zugeneigt und hat Sommer.', 'Die Südhalbkugel ist das Gegenstück.'),
    Q(8, 'Warum sind die Tage im Sommer länger?', 'Weil die Nordhalbkugel zur Sonne geneigt ist, liegt unser Ort länger im Licht.', ['Weil die Erde sich im Sommer langsamer um ihre Achse dreht und der Tag so länger dauert.', 'Weil die Uhr im Sommer umgestellt wird.', 'Weil die Sonne im Sommer größer ist.'],
      'Durch die Neigung ist unser Ort im Sommer länger auf der Sonnenseite. Die Uhrumstellung ändert die Tageslänge nicht.', 'Es liegt an der Neigung der Erdachse.'),
    Q(8, 'Welche Aussage über das Wasser auf der Erde stimmt?', 'Es bleibt insgesamt im Kreislauf erhalten.', ['Bei Regen entsteht neues Wasser aus dem Nichts.', 'Verdunstetes Wasser verschwindet für immer.', 'Bei jedem Kreislauf wird das Wasser weniger.'],
      'Im Wasserkreislauf wechselt das Wasser nur seinen Zustand und Ort: Dampf, Wolke, Regen, Fluss, Meer.', 'Wohin geht das verdunstete Wasser?'),
    Q(8, 'Das Barometer steht auf „Tief“, die Windfahne zeigt nach Westen, dunkle Wolken ziehen auf. Was ist die beste Vorhersage?', 'Regen steht bevor.', ['Es bleibt trocken und sonnig.', 'Es gibt eine Hitzewelle.', 'Es schneit sicher.'],
      'Tiefdruck, dunkle Wolken und Westwind sprechen bei uns für Regen.', 'Tief und dunkle Wolken passen zusammen.'),
    Q(8, 'Der Wetterbericht meldet 10 mm Niederschlag. Was bedeutet das?', '10 Liter Wasser sind auf jeden Quadratmeter gefallen.', ['Das Wasser steht 10 Zentimeter hoch.', 'Es hat 10 Minuten geregnet.', 'Es sind 10 Regentropfen gefallen.'],
      '1 mm Niederschlag entspricht 1 Liter Wasser auf einem Quadratmeter.', 'Millimeter: Wie viele Liter gehören dazu?'),
  ];

  /* ======================================================================= Erklärkarten */
  const CARDS_STROM = [
    { t: 'Der Stromkreis', figs: ['kreis'], text: 'Eine Lampe leuchtet nur, wenn Strom durch sie fließt. Dafür braucht man einen geschlossenen Stromkreis: eine Quelle (zum Beispiel eine Batterie), Leitungen (Kabel), einen Verbraucher (zum Beispiel eine Lampe) und oft einen Schalter. Der Strom fließt im Kreis von der Quelle durch den Verbraucher und wieder zurück. Ist der Kreis irgendwo unterbrochen, zum Beispiel durch einen offenen Schalter, fließt kein Strom, und die Lampe bleibt dunkel.' },
    { t: 'Leiter und Nichtleiter', figs: ['leiter'], text: 'Manche Stoffe leiten den elektrischen Strom, andere nicht. Leiter sind alle Metalle (zum Beispiel Eisen, Kupfer, Aluminium), außerdem Graphit (die Mine im Bleistift) und Salzwasser. Nichtleiter sind zum Beispiel Kunststoff, Gummi, Glas sowie trockenes Holz und trockenes Papier. Darum bestehen Kabel innen aus Kupfer und sind außen mit Kunststoff umhüllt: Der Kunststoff schützt uns.' },
    { t: 'Zwei Lampen: in Reihe oder parallel?', figs: ['reihe'], text: 'Man kann zwei Lampen auf zwei Arten anschließen. In Reihe (hintereinander) teilen sie sich die Spannung der Batterie: Beide leuchten schwächer. Fällt eine Lampe aus, ist der Kreis unterbrochen, und beide gehen aus. Bei der Parallelschaltung hat jede Lampe ihren eigenen Weg: Jede leuchtet hell, und wenn eine ausfällt, leuchtet die andere weiter. Die Lampen im Haus sind deshalb parallel geschaltet.' },
    { t: 'Woher kommt der Strom?', figs: ['quellen', 'energie'], text: 'Stromquellen sind zum Beispiel die Batterie (sie speichert Energie), die Solarzelle (sie wandelt Licht in elektrische Energie um), der Dynamo am Fahrrad (er wandelt Bewegung um) und die Steckdose (der Strom kommt aus Kraftwerken). Im Verbraucher wird elektrische Energie umgewandelt: Die Lampe macht Licht und Wärme, der Toaster Wärme, der Motor Bewegung, der Lautsprecher Schall. Energie geht dabei nicht verloren.' },
    { t: 'Sicher mit Strom', figs: ['sicher'], text: 'Eine Flachbatterie mit 4,5 Volt ist ungefährlich: Mit ihr darfst du experimentieren. Der Strom aus der Steckdose (230 Volt) ist lebensgefährlich! Darum: Stecke nie etwas in eine Steckdose, fasse keine beschädigten Kabel an und bringe Strom nie mit Wasser zusammen. Verbindest du beide Pole einer Batterie nur mit einem Draht, entsteht ein Kurzschluss: Es fließt sehr viel Strom, und der Draht wird heiß. Baue darum immer einen Verbraucher, zum Beispiel eine Lampe, in den Kreis ein.' },
  ];
  const CARDS_MAGNET = [
    { t: 'Pole und Kräfte', figs: ['pole'], text: 'Jeder Magnet hat zwei Pole: den Nordpol (N) und den Südpol (S). An den Polen ist die Kraft am stärksten. Ungleiche Pole ziehen sich an (N und S), gleiche Pole stoßen sich ab (N und N oder S und S). Teilst du einen Magneten, bekommst du nicht einen Nordpol und einen Südpol getrennt: Jedes Stück ist wieder ein vollständiger Magnet mit zwei Polen.' },
    { t: 'Was zieht ein Magnet an?', figs: ['stoffe'], text: 'Ein Magnet zieht Dinge aus Eisen an, außerdem Nickel und Kobalt. Auch Nägel und Büroklammern aus Stahl werden angezogen. Nicht jedes Metall ist magnetisch: Aluminium und Kupfer werden nicht angezogen, ebenso wenig Holz, Glas, Kunststoff und Papier. Ein Magnet wirkt auch durch dünne Dinge hindurch, zum Beispiel durch ein Blatt Papier.' },
    { t: 'Das Magnetfeld', figs: ['feld'], text: 'Um jeden Magneten herum gibt es ein Magnetfeld. Man kann es nicht sehen, aber man kann es sichtbar machen: Streut man Eisenfeilspäne auf ein Blatt über einen Magneten, ordnen sie sich in Linien an. Beim Hufeisenmagneten liegen die beiden Pole dicht beieinander. Zwischen ihnen ist das Magnetfeld besonders stark.' },
    { t: 'Kompass und Erde', figs: ['kompass'], text: 'Die Erde wirkt wie ein riesiger Magnet. Darum richtet sich eine frei bewegliche Magnetnadel aus: Ihre Nordspitze (meist rot) zeigt ungefähr nach Norden. So kannst du dich mit einem Kompass orientieren. Halte keinen Magneten und kein Eisen in die Nähe des Kompasses, sonst zeigt die Nadel falsch.' },
  ];
  const CARDS_SCHALL = [
    { t: 'Schall entsteht durch Schwingungen', figs: ['schwing'], text: 'Schall entsteht, wenn etwas schwingt, also schnell hin und her geht. Zupfst du ein Lineal, das über den Tischrand ragt, schwingt es, und du hörst einen Ton. Dinge, die schwingen und dabei Schall erzeugen, heißen Schallquellen: zum Beispiel Gitarrensaiten, Lautsprecher und deine Stimmbänder. Hältst du das Lineal fest, hört die Schwingung auf, und der Ton verstummt.' },
    { t: 'Wie kommt der Schall zum Ohr?', figs: ['ausbreitung'], text: 'Schall braucht einen Stoff, in dem er sich ausbreiten kann: Luft, Wasser oder feste Stoffe. Meist hören wir ihn durch die Luft. In Wasser und in Metall breitet er sich schneller aus als in Luft. Im leeren Raum (Vakuum), zum Beispiel im Weltall, gibt es keinen Stoff, darum gibt es dort keinen Schall. In Luft legt Schall etwa 340 Meter in einer Sekunde zurück.' },
    { t: 'Hoch und tief, laut und leise', figs: ['wellen'], text: 'Die Tonhöhe hängt davon ab, wie schnell etwas schwingt: Viele Schwingungen pro Sekunde ergeben einen hohen Ton, wenige einen tiefen. Eine kurze, straff gespannte Saite klingt höher als eine lange, lockere, und eine dünne höher als eine dicke. Die Lautstärke hängt davon ab, wie weit etwas schwingt: Eine große Schwingung ergibt einen lauten Ton, eine kleine einen leisen. Zupfst du eine Saite stärker, wird der Ton lauter, aber nicht höher.' },
    { t: 'Das Echo', figs: ['echo'], text: 'Trifft Schall auf eine glatte, harte Wand, wird er zurückgeworfen. Wir hören ihn dann ein zweites Mal: ein Echo. Weil Schall etwa 340 Meter pro Sekunde schafft, kann man damit Entfernungen schätzen. Hörst du dein Echo nach 2 Sekunden, ist der Schall 680 Meter weit gelaufen, hin und zurück. Die Wand ist also etwa 340 Meter entfernt. Fledermäuse und Delfine nutzen Echos, um sich zu orientieren.' },
    { t: 'Lärm und Hörschutz', figs: ['hoerschutz'], text: 'Sehr laute Geräusche, zum Beispiel Feuerwerk, laute Musik über Kopfhörer oder eine Disco, können das Ohr schädigen. Die Schäden können bleiben. Schütze deine Ohren: Stelle Kopfhörer nicht zu laut, mache Pausen von lauter Musik, gehe bei sehr lauten Geräuschen weg oder trage Gehörschutz. Auch Lärm über viele Stunden macht müde und kann krank machen.' },
  ];
  const CARDS_WETTER = [
    { t: 'Tag und Nacht', figs: ['tagnacht'], text: 'Die Erde dreht sich um sich selbst, und zwar in etwa 24 Stunden einmal ganz herum. Die Sonne beleuchtet immer nur die Hälfte der Erde. Dort, wo die Sonne scheint, ist Tag, auf der anderen Seite ist Nacht. Weil sich die Erde dreht, wandert dein Wohnort im Lauf eines Tages in die Sonnenseite hinein und wieder hinaus. Es sieht nur so aus, als ob die Sonne am Himmel wandert: Sie geht im Osten auf und im Westen unter.' },
    { t: 'Die Jahreszeiten', figs: ['jahreszeiten'], text: 'In einem Jahr läuft die Erde einmal um die Sonne. Dabei bleibt ihre Achse immer gleich geneigt, um 23,4 Grad. Ist die Nordhalbkugel zur Sonne geneigt, steht die Sonne bei uns mittags hoch, die Strahlen treffen steil auf, und die Tage sind lang: Sommer. Ist sie von der Sonne weggeneigt, steht die Sonne tief, und die Tage sind kurz: Winter. Auf der Südhalbkugel ist es umgekehrt. Nicht der Abstand zur Sonne macht die Jahreszeiten: Im Januar ist die Erde der Sonne sogar etwas näher als im Juli.' },
    { t: 'Der Wasserkreislauf', figs: ['kreislauf'], text: 'Das Wasser auf der Erde wandert im Kreis. Die Sonne lässt Wasser aus Meeren, Seen und Flüssen verdunsten: Es wird zu unsichtbarem Wasserdampf und steigt auf. In der Höhe ist es kalt, der Dampf kondensiert zu winzigen Tröpfchen, und es entstehen Wolken. Werden die Tröpfchen zu schwer, fallen sie als Regen, Schnee oder Hagel auf die Erde (Niederschlag). Das Wasser sickert in den Boden oder fließt über Bäche und Flüsse zurück ins Meer. Dabei geht nichts verloren.' },
    { t: 'Wolken und Gewitter', figs: ['wolken', 'blitz'], text: 'Wolken bestehen aus winzigen Wassertröpfchen, in großer Höhe auch aus Eiskristallen. Es gibt vier wichtige Arten: Cirrus (Federwolken) liegen sehr hoch, Cumulus (Haufenwolken) sehen aus wie Wattebäusche, Stratus (Schichtwolken) bilden eine graue Decke, und Cumulonimbus (Gewitterwolken) türmen sich hoch auf. Bei Gewitter zählst du die Sekunden zwischen Blitz und Donner: Je 3 Sekunden sind etwa 1 Kilometer. Geh dann in ein Gebäude oder ein Auto, aber nie unter einen einzelnen Baum.' },
    { t: 'Das Wetter beobachten', figs: ['messen'], text: 'Meteorologen messen das Wetter: Das Thermometer zeigt die Temperatur in Grad Celsius, der Regenmesser den Niederschlag in Millimetern (1 mm sind 1 Liter pro Quadratmeter), die Windfahne zeigt, woher der Wind kommt, und das Barometer misst den Luftdruck. Ein Hoch (hoher Luftdruck) bringt bei uns meist freundliches, trockenes Wetter. Ein Tief (niedriger Luftdruck) bringt oft Wolken, Regen und Wind. Das Thermometer steht im Schatten, damit es die Lufttemperatur misst.' },
  ];

  /* ======================================================================= Einheiten */
  const UNITS = [
    { id: 'strom', skill: 'f-strom', title: 'Strom', icon: '⚡', color: '#f08c00', blurb: 'Stromkreis, Leiter, Schaltungen, Sicherheit',
      quiz: STROM, cards: CARDS_STROM, prefix: 'st', cardIds: ['f01', 'f05'],
      exps: [{ id: 'bauen', title: 'Stromkreis bauen', goal: 'Lass die Lampe leuchten. Baue auch einen Kreis mit Schalter.' }, { id: 'leiter', title: 'Was leitet?', goal: 'Teste alle zehn Gegenstände.' }, { id: 'reihe', title: 'Hell oder dunkel?', goal: 'Vergleiche Reihe und parallel.' }] },
    { id: 'magnet', skill: 'f-magnet', title: 'Magnet', icon: '🧲', color: '#e03131', blurb: 'Pole, Anziehung, Stoffe, Kompass',
      quiz: MAGNET, cards: CARDS_MAGNET, prefix: 'ma', cardIds: ['f02', 'f06'],
      exps: [{ id: 'anziehen', title: 'Was zieht er an?', goal: 'Finde alle Dinge, die der Magnet anzieht.' }, { id: 'pole', title: 'Zwei Magnete', goal: 'Finde heraus, wann sie sich anziehen und wann sie sich abstoßen.' }, { id: 'kompass', title: 'Kompass zum Ziel', goal: 'Finde dreimal die richtige Himmelsrichtung.' }] },
    { id: 'schall', skill: 'f-schall', title: 'Schall', icon: '🔔', color: '#7048e8', blurb: 'Schwingung, Ausbreitung, Tonhöhe, Echo',
      quiz: SCHALL, cards: CARDS_SCHALL, prefix: 'sc', cardIds: ['f03', 'f07'],
      exps: [{ id: 'saite', title: 'Saite zupfen', goal: 'Stelle einen hohen und einen tiefen Ton ein und zupfe leise und laut.' }, { id: 'echo', title: 'Echo-Entfernung', goal: 'Lies die Echo-Zeit ab und bestimme die Entfernung.' }] },
    { id: 'wetter', skill: 'f-wetter', title: 'Wetter & Erdachse', icon: '🌦️', color: '#1c7ed6', blurb: 'Jahreszeiten, Wasserkreislauf, Wolken, Wetter',
      quiz: WETTER, cards: CARDS_WETTER, prefix: 'we', cardIds: ['f04', 'f08'],
      exps: [{ id: 'jahr', title: 'Erde und Sonne', goal: 'Bringe die Erde auf ihrer Bahn in alle vier Jahreszeiten-Stellungen.' }, { id: 'kreis', title: 'Wasserkreislauf', goal: 'Bringe die fünf Schritte in die richtige Reihenfolge.' }, { id: 'station', title: 'Wetterstation', goal: 'Lies drei Wetterlagen richtig ab.' }] },
  ];
  /* Ids der Fragen vergeben: Einheit-Kürzel + Stufe + Buchstabe (st1a, st1b, …) */
  UNITS.forEach((u) => {
    const seen = {};
    u.quiz.forEach((q) => { seen[q.lv] = (seen[q.lv] || 0); q.id = u.prefix + q.lv + 'abcdefghij'[seen[q.lv]++]; q.unit = u.id; });
  });
  /** Zwei Sammelkarten je Einheit: [Einheitskarte, Meisterkarte] (Texte: karten-daten.js, Reihe „f“) */
  FO.UNITS = UNITS;
  FO.byId = (id) => UNITS.find((u) => u.id === id) || null;
  FO.bySkill = (skill) => UNITS.find((u) => u.skill === skill) || null;
  FO.ids = UNITS.map((u) => u.skill);
  FO.question = (id) => { for (const u of UNITS) { const q = u.quiz.find((x) => x.id === id); if (q) return q; } return null; };
  FO.SKILLS = UNITS.map((u) => ({ id: u.skill, title: u.title, icon: u.icon }));
  FO.THRESH = { MASTER_LV: 6, MASTER_N: 20, UNIT_N: 8 }; // Meisterkarte: Stufe 6 erreicht und 20 Aufgaben; Einheitskarte: alles gelesen, alle Versuche, 8 Aufgaben

  /* ======================================================================= Rechenaufgaben (Generatoren) */
  /* Aufgaben mit Zahlen werden gebaut (Blitz–Donner, Echo, Schalldauer). Jede liefert dieselbe Form wie eine Frage und hat GENAU eine richtige Antwort;
     der unabhängige Rechner steht in tests/lib/forscher-props.js. Die Zahlen stehen im Spielstand ({ g: Art, t: Zahl }) und bauen morgen dieselbe Aufgabe. */
  const fmt = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const uniq = (list) => list.filter((x, i) => list.indexOf(x) === i);
  FO.GEN = {
    unit: { gewitter: 'wetter', echo: 'schall', dauer: 'schall' },
    levels: { gewitter: [4, 8], echo: [3, 8], dauer: [6, 8] },
    /** mögliche Zahlen je Art und Stufe */
    nums: (kind, lv) => {
      if (kind === 'gewitter') return lv <= 5 ? [3, 6, 9, 12] : [6, 9, 15, 18, 21, 24, 30];
      if (kind === 'echo') return lv <= 4 ? [1, 2, 3, 4] : [2, 3, 4, 5, 6, 8, 10];
      return lv <= 6 ? [2, 3, 4, 5] : [3, 4, 5, 6, 8, 10];
    },
  };
  /** Frage bauen: kind 'gewitter' (t Sekunden), 'echo' (t Sekunden), 'dauer' (t Sekunden = Weg : 340) */
  FO.build = function (kind, t) {
    let q, a, w, why, tip, lv;
    if (kind === 'gewitter') {
      const km = t / 3;
      q = `Zwischen Blitz und Donner vergehen ${t} Sekunden. Wie weit ist das Gewitter etwa entfernt?`;
      a = `Etwa ${fmt(km)} Kilometer`;
      w = uniq([t, km + 2, Math.max(1, km - 1), km * 2].filter((x) => x !== km && x > 0)).slice(0, 3).map((x) => `Etwa ${fmt(x)} Kilometer`);
      why = `Je 3 Sekunden sind etwa 1 Kilometer: ${t} : 3 = ${fmt(km)}. Das Gewitter ist etwa ${fmt(km)} Kilometer entfernt.`;
      tip = 'Teile die Sekunden durch 3.';
      lv = 4;
    } else if (kind === 'echo') {
      const m = 170 * t;
      q = `Du rufst gegen eine Felswand. Dein Echo kommt nach ${t} ${t === 1 ? 'Sekunde' : 'Sekunden'} zurück. Wie weit ist die Wand entfernt? (Schall: etwa 340 m pro Sekunde)`;
      a = `Etwa ${fmt(m)} Meter`;
      w = uniq([340 * t, 85 * t, 170 * (t + 1), 340 * (t + 1)].filter((x) => x !== m)).slice(0, 3).map((x) => `Etwa ${fmt(x)} Meter`);
      why = `In ${t} ${t === 1 ? 'Sekunde' : 'Sekunden'} läuft der Schall etwa ${fmt(340 * t)} Meter: hin und zurück. Die Wand ist halb so weit entfernt: etwa ${fmt(m)} Meter.`;
      tip = 'Der Schall läuft zur Wand und wieder zurück. Wie oft legt er den Weg zurück?';
      lv = 3;
    } else {
      const d = 340 * t;
      q = `Ein Feuerwerk explodiert ${fmt(d)} Meter entfernt. Wie lange nach dem Aufleuchten hörst du den Knall? (Schall: etwa 340 m pro Sekunde)`;
      const sek = (x) => `Nach etwa ${x} ${x === 1 ? 'Sekunde' : 'Sekunden'}`;
      a = sek(t);
      w = uniq([t + 2, t * 2, Math.max(1, t - 1), t + 1].filter((x) => x !== t && x > 0)).slice(0, 3).map(sek);
      why = `Das Licht ist sofort da. Der Schall braucht für ${fmt(d)} Meter: ${fmt(d)} : 340 = ${t}. Also etwa ${t} Sekunden.`;
      tip = 'Wie oft passen 340 Meter in den Weg?';
      lv = 6;
    }
    return { id: `g:${kind}:${t}`, kind, lv, q, a, w, why, tip, fig: null, gen: { g: kind, t } };
  };
  /** Zufällige Generator-Aufgabe der Einheit bei Stufe lv (oder null, wenn die Einheit hier keine hat) */
  FO.generate = function (unitId, lv, rnd = Math.random) {
    const kinds = Object.keys(FO.GEN.unit).filter((k) => FO.GEN.unit[k] === unitId && lv >= FO.GEN.levels[k][0] && lv <= FO.GEN.levels[k][1]);
    if (!kinds.length) return null;
    const kind = kinds[Math.floor(rnd() * kinds.length)];
    const nums = FO.GEN.nums(kind, lv);
    return FO.build(kind, nums[Math.floor(rnd() * nums.length)]);
  };
  /** Mischen (Fisher–Yates); rnd liefert 0 ≤ x < 1 */
  FO.shuffle = function (list, rnd = Math.random) {
    const a = list.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); const x = a[i]; a[i] = a[j]; a[j] = x; }
    return a;
  };
  /** Antworten einer Frage in der Reihenfolge, wie sie angezeigt werden (anzahl nach Stufe: Stufe 1–2 höchstens 3, danach bis 4) */
  FO.options = function (q, rnd = Math.random) {
    const max = q.lv <= 2 ? 3 : 4;
    const wrongs = FO.shuffle(q.w, rnd).slice(0, max - 1);
    return FO.shuffle([q.a].concat(wrongs), rnd);
  };
  /** Frage zu einem Spielstand-Eintrag zurückbauen: { k: 'q', p: { i } } oder { k: 'g', p: { g, t } } */
  FO.rebuild = function (k, p) {
    if (k === 'q' && p && p.i) return FO.question(p.i);
    if (k === 'g' && p && FO.GEN.unit[p.g] && Number.isFinite(Number(p.t)) && FO.GEN.nums(p.g, 8).concat(FO.GEN.nums(p.g, 1)).indexOf(Number(p.t)) >= 0) return FO.build(p.g, Number(p.t));
    return null;
  };

  /* ======================================================================= Spielstand: profile.k4.fo */
  /* { <Einheit>: { c: [gelesene Karten (Nummern)], x: [geschaffte Versuche (Kennungen)] } }. Listen wachsen nur (Vereinigung beim Zusammenführen). */
  const isObj = (o) => !!o && typeof o === 'object' && !Array.isArray(o);
  const base = () => { const p = LT.progress && LT.progress.profile; return p && isObj(p.k4) && isObj(p.k4.fo) ? p.k4.fo : {}; };
  const grow = () => {
    const p = LT.progress.profile;
    if (!isObj(p.k4)) p.k4 = { v: 1, skills: {} };
    if (!isObj(p.k4.skills)) p.k4.skills = {};
    if (!isObj(p.k4.fo)) p.k4.fo = {};
    return p.k4.fo;
  };
  FO.state = {
    /** gelesene Karten der Einheit (nur gültige Nummern) */
    cards(unitId) {
      const u = FO.byId(unitId), r = base()[unitId];
      if (!u || !isObj(r) || !Array.isArray(r.c)) return [];
      return r.c.filter((i) => Number.isInteger(i) && i >= 0 && i < u.cards.length).filter((x, i, l) => l.indexOf(x) === i).sort((a, b) => a - b);
    },
    /** geschaffte Versuche der Einheit (nur bekannte Kennungen) */
    exps(unitId) {
      const u = FO.byId(unitId), r = base()[unitId];
      if (!u || !isObj(r) || !Array.isArray(r.x)) return [];
      const ids = u.exps.map((e) => e.id);
      return r.x.filter((x) => ids.indexOf(x) >= 0).filter((x, i, l) => l.indexOf(x) === i);
    },
    readCard(unitId, i) {
      const u = FO.byId(unitId);
      if (!u || !Number.isInteger(i) || i < 0 || i >= u.cards.length || FO.state.cards(unitId).indexOf(i) >= 0) return false;
      const fo = grow();
      if (!isObj(fo[unitId])) fo[unitId] = {};
      fo[unitId].c = (Array.isArray(fo[unitId].c) ? fo[unitId].c : []).concat(i).sort((a, b) => a - b);
      try { LT.progress.save(true); } catch (e) { /* egal */ }
      return true;
    },
    doneExp(unitId, id) {
      const u = FO.byId(unitId);
      if (!u || !u.exps.some((e) => e.id === id) || FO.state.exps(unitId).indexOf(id) >= 0) return false;
      const fo = grow();
      if (!isObj(fo[unitId])) fo[unitId] = {};
      fo[unitId].x = (Array.isArray(fo[unitId].x) ? fo[unitId].x : []).concat(id);
      try { LT.progress.save(true); } catch (e) { /* egal */ }
      return true;
    },
    /** alle Karten gelesen und alle Versuche geschafft? */
    explored(unitId) { const u = FO.byId(unitId); return !!u && FO.state.cards(unitId).length >= u.cards.length && FO.state.exps(unitId).length >= u.exps.length; },
    /** Anzahl Lern-Dinge insgesamt (für die Zusammenführung zweier Geräte, Fortschrittswert) */
    count() { return UNITS.reduce((n, u) => n + FO.state.cards(u.id).length + FO.state.exps(u.id).length, 0); },
  };
})();
