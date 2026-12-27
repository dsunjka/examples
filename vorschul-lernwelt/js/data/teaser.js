/* Kurzbeschreibung je Spiel (Konzept „Nichtleser“, Paket D): ein kurzer, ganz aufgenommener
   Satz (höchstens 8 Wörter), was man in dem Spiel tut. Flo sagt ihn in der Vorschau nach dem
   Spieltitel und vor „Tipp nochmal, dann geht es los!“ (js/app.js gameSay).
   Jeder Satz muss in tests/voice-required.json stehen (Stimm-Test „ganz aufgenommen“). */
(function () {
  'use strict';
  window.LT = window.LT || {};
  LT.teaser = {
    // Zahlenland
    'zaehlen': 'Hier zählen wir Sachen.',
    'blitzblick': 'Hier siehst du ganz kurz Punkte.',
    'zahlen-erkennen': 'Hier suchen wir die richtige Zahl.',
    'mengen-vergleich': 'Hier schauen wir, wo mehr ist.',
    'zahlenreihe': 'Hier fehlen Zahlen im Zug.',
    'zahlenhaus': 'Hier wohnen Zahlen in einem Haus.',
    'rechnen': 'Hier rechnen wir mit kleinen Geschichten.',
    // Buchstabenland
    'reime': 'Hier suchen wir Wörter, die sich reimen.',
    'silben': 'Hier klatschen wir Wörter in Silben.',
    'roboter': 'Hier spricht ein Roboter ganz komisch.',
    'anlaut': 'Hier hören wir, wie Wörter anfangen.',
    'buchstaben': 'Hier lernen wir Buchstaben kennen.',
    'erstes-lesen': 'Hier liest du die ersten Wörter.',
    'gegensaetze': 'Hier suchen wir Gegenteile, wie groß und klein.',
    'oberbegriffe': 'Hier sortieren wir, was zusammengehört.',
    // Formen und Farben
    'formen': 'Hier suchen wir Kreise, Dreiecke und Vierecke.',
    'farben': 'Hier suchen wir die richtige Farbe.',
    'muster': 'Hier schauen wir, wie die Kette weitergeht.',
    'groessen': 'Hier vergleichen wir groß und klein.',
    // Denk-Insel
    'memory': 'Hier suchen wir zwei gleiche Bilder.',
    'passt-nicht': 'Hier findest du, was nicht dazugehört.',
    'schatten': 'Hier suchen wir den passenden Schatten.',
    'was-fehlt': 'Hier merkst du dir Sachen.',
    'reihenfolge': 'Hier legen wir Bilder in die richtige Reihenfolge.',
    'toene-merken': 'Hier merkst du dir Töne.',
    'bilder-sudoku': 'Hier knobeln wir mit Bildern.',
    'geschichten': 'Hör dir die Geschichte an.',
    'suchen': 'Schau genau hin!',
    // Entdecker-Welt
    'raumlage': 'Hier sagst du, wo etwas ist.',
    'koerper': 'Hier lernst du deinen Körper kennen.',
    'gefuehle': 'Hier schauen wir, wie sich jemand fühlt.',
    'verkehr': 'Hier lernst du, wie man sicher geht.',
    'tiere': 'Hier lernen wir viel über Tiere.',
    'jahreszeiten': 'Hier geht es um Jahreszeiten und Wochentage.',
    'uhr': 'Hier lernen wir die Uhr kennen.',
    // Malwerkstatt
    'nachspuren': 'Hier fährst du Linien mit dem Finger nach.',
    'punkte-verbinden': 'Hier verbindest du Punkte zu einem Bild.',
    'ausmalen': 'Hier malst du Bilder bunt an.',
    // Forscherwelt
    'w-schmetterling': 'Hier wird aus einem Ei ein Schmetterling.',
    'w-pflanzen': 'Hier schauen wir, wie Pflanzen wachsen.',
    'w-lebensraeume': 'Hier schauen wir, wo Tiere wohnen.',
    'w-tierkinder': 'Hier suchen wir Tiermamas und ihre Kinder.',
    'w-sinne': 'Hier geht es ums Sehen, Hören und Riechen.',
    'w-koerper-innen': 'Hier schauen wir in deinen Körper hinein.',
    'w-gesund': 'Hier lernst du, was dich gesund hält.',
    'w-helfer': 'Hier lernst du, wer im Notfall hilft.',
    'w-wetter': 'Hier geht es um Regen, Sonne und Wolken.',
    'w-weltall': 'Hier fliegen wir zu Sonne, Mond und Sternen.',
    'w-umwelt': 'Hier lernst du, wie wir die Natur schützen.',
    'w-dinos': 'Hier lernst du alles über Dinosaurier.',
    // Rechenschule
    'zehnerfeld': 'Hier siehst du ganz kurz ein Zehnerfeld.',
    'zahlen-nachbarn': 'Hier suchen wir die Nachbarn einer Zahl.',
    'rechenrakete': 'Hier rechnest du, dann fliegt die Rakete.',
    'zehnerbruecke': 'Hier rechnen wir über die Zehn.',
    'verdoppeln': 'Hier verdoppeln wir Zahlen mit einem Spiegel.',
    'aufgabenfamilie': 'Hier wohnen drei Zahlen zusammen.',
    'zahlenmauer': 'Hier bauen wir Mauern aus Zahlen.',
    'sachrechnen': 'Hier rechnen wir mit kleinen Theaterstücken.',
    'kaufladen': 'Hier kaufen wir ein und bezahlen.',
    // Leseschule
    'silbenlesen': 'Hier lesen wir Wörter mit bunten Silben.',
    'schreibwerkstatt': 'Hier schreiben wir Wörter mit Buchstaben.',
    'hoerkoenig': 'Hier hörst du ganz genau auf Laute.',
    'blitzwoerter': 'Hier merkst du dir wichtige Wörter.',
    'satzbaumeister': 'Hier bauen wir Sätze wie einen Zug.',
    'lesedetektiv': 'Hier liest du ganz genau wie ein Detektiv.',
    'wortarten': 'Hier sortieren wir Wörter.',
    // Sachkunde-Schule
    'schulweg': 'Hier übst du den Weg zur Schule.',
    'koerperlabor': 'Hier erforschen wir deinen Körper.',
    'schwimmen-sinken': 'Hier testen wir, was schwimmt und was sinkt.',
    'muell': 'Hier sortieren wir Müll in die richtige Tonne.',
    // Flos Kino
    'film-kraft-der-zehn': 'Ein kleiner Film über die Zehn.',
    'film-ueber-die-zehn': 'Ein kleiner Film über das Rechnen bis zwanzig.',
    'film-verdoppeln': 'Ein kleiner Film über das Verdoppeln.',
    'film-uhrzeit': 'Ein kleiner Film über die Uhr.',
    'film-geld': 'Ein kleiner Film über Geld.',
    'film-silben': 'Ein kleiner Film über Silben.',
    'film-wort-schreiben': 'Ein kleiner Film über das Schreiben.',
    'film-satz-zug': 'Ein kleiner Film über Sätze.',
    'film-schulweg': 'Ein kleiner Film über den Schulweg.',
    'film-igel-winter': 'Ein kleiner Film über Igel im Winter.',
    'film-schwimmen-sinken': 'Ein kleiner Film über Schwimmen und Sinken.',
    'film-zaehne': 'Ein kleiner Film über das Zähneputzen.',
  };
})();
