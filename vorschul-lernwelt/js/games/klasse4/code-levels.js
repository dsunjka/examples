/* ==========================================================================
   Code-Labor – Kampagne (36 Level in 8 Stufen). Reine Daten, kein DOM.
   Stufe 1 und 2 sind von Hand gezeichnet. Stufe 3 bis 8 wurden mit dem Generator (code-gen.js) erzeugt, ausgewählt
   und hier festgeschrieben: Karte, Lösung (sol) und Optimum (par) stehen fest und werden vom Test geprüft
   (tests/lint-code.js: Karte lesbar, Lösung gewinnt, par = Karten der Lösung oder besser, Löser findet nichts Kleineres).
   Karte: je Feld zwei Zeichen (Gelände, Ding), siehe code-core.js. dif = Schwierigkeit 1 bis 8 der Fertigkeit der Stufe.
   ========================================================================== */
(function (root) {
  'use strict';
  const C = (root && root.LT && root.LT.k4 && root.LT.k4.code) || (typeof module !== 'undefined' && module.exports && require('./code-core.js'));
  if (!C) return;
  C.CAMPAIGN = [
    { id: "1-1", stage: 1, dif: 1, name: "Erster Schritt", par: 3,
      sol: "F F F",
      map: ["~. ~. ~. ~.", "0> 0. 0. 0G", "~. ~. ~. ~."],
      tut: "Tippe auf die Karte VORWÄRTS, bis der Roboter beim Ziel ankommt. Dann auf LOS!" },
    { id: "1-2", stage: 1, dif: 1, name: "Um die Ecke", par: 5,
      sol: "F F R F F",
      map: ["0> 0. 0. ~. ~.", "~. ~. 0. ~. ~.", "~. ~. 0G ~. ~."],
      tut: "Mit RECHTS DREHEN schaut der Roboter nach rechts, mit LINKS DREHEN nach links. Gedreht wird nur auf der Stelle." },
    { id: "1-3", stage: 1, dif: 2, name: "Kristallpfad", par: 6,
      sol: "F F F R F F",
      map: ["0> 0c 0. 0. ~.", "~. ~. ~. 0c ~.", "~. ~. ~. 0G ~."],
      tut: "Kristalle sammelt der Roboter im Vorbeigehen ein. Erst wenn alle Kristalle im Beutel sind, zählt das Ziel." },
    { id: "1-4", stage: 1, dif: 2, name: "Zickzack", par: 9,
      sol: "F R F L F R F L F",
      map: ["0> 0. ~. ~.", "~. 0. 0. ~.", "~. ~. 0. 0G"] },
    { id: "1-5", stage: 1, dif: 3, name: "Der Rundweg", par: 10,
      sol: "F F F R F F R F F F",
      map: ["0> 0. 0. 0c ~.", "~. ~. ~. 0. ~.", "0G 0c 0. 0. ~."] },
    { id: "2-1", stage: 2, dif: 4, name: "Der Graben", par: 3,
      sol: "F J F",
      map: ["~. ~. ~. ~. ~.", "0> 0. ~. 0. 0G", "~. ~. ~. ~. ~."],
      tut: "Im Wasser landet der Roboter wieder am Start. SPRINGEN hüpft über das Feld vor ihm und landet auf dem übernächsten." },
    { id: "2-2", stage: 2, dif: 4, name: "Die Treppe", par: 3,
      sol: "J J F",
      map: ["~. ~. ~. ~.", "0> 1. 2. 2G", "~. ~. ~. ~."],
      tut: "Ein höheres Feld erreicht der Roboter nur mit SPRINGEN, eine Stufe hinauf. Hinunter geht er einfach zu Fuß." },
    { id: "2-3", stage: 2, dif: 5, name: "Berg und Tal", par: 4,
      sol: "F J J J",
      map: ["~. ~. ~. ~. ~. ~.", "0> 0. 1. 2c 1. 0G", "~. ~. ~. ~. ~. ~."] },
    { id: "2-4", stage: 2, dif: 5, name: "Zwei Sprünge", par: 5,
      sol: "F J J R F",
      map: ["0> 0. ~. 0c ~. 0.", "~. ~. ~. ~. ~. 0G"] },
    { id: "2-5", stage: 2, dif: 6, name: "Gipfelweg", par: 4,
      sol: "J J J J",
      map: ["~. ~. ~. ~. ~. ~. ~.", "0> 1. 2. ~. 2c 1. 0G", "~. ~. ~. ~. ~. ~. ~."] },
    { id: "3-1", stage: 3, dif: 1, name: "Wiederholung", par: 5,
      sol: "4×(F L F R)",
      map: ["0. #. ~. #. #.", "0v ~. ~. ~. ~.", "0. 0. #. ~. #.", "#. 0. 0. ~. #.", "~. ~. 0. 0. ~.", "~. ~. ~. 0. 0G"],
      tut: "WIEDERHOLE: Karten in der Schleife laufen mehrmals ab. Das spart Karten, und weniger Karten geben mehr Sterne." },
    { id: "3-2", stage: 3, dif: 2, name: "Treppenstufen", par: 4,
      sol: "3×(F J R)",
      map: ["~. 0. ~. ~. #.", "0. 0. ~. 0. ~.", "~. #. ~. 0. #.", "0. #. ~. ~. 0.", "0^ ~. ~. 0G #."] },
    { id: "3-3", stage: 3, dif: 3, name: "Hüpfreihe", par: 5,
      sol: "4×(F R F L)",
      map: ["0> 0. 0. ~. ~. 0.", "0. 0c 0. #. 0. ~.", "0. ~. 0. 0. #. ~.", "~. ~. #. 0. 0. ~.", "0. ~. ~. ~. 0G ~.", "#. #. ~. ~. ~. ~."] },
    { id: "3-4", stage: 3, dif: 4, name: "Doppelte Reihe", par: 8,
      sol: "3×(F L F R) 3×(L J)",
      map: ["0. ~. 0. 0c #. 0.", "~. ~. #. 0. 0. #.", "0c ~. 0G ~. 0. 0.", "0. ~. ~. ~. 0. 0^", "~. ~. #. ~. ~. ~."] },
    { id: "3-5", stage: 3, dif: 5, name: "Kristallkette", par: 9,
      sol: "3×(F J R) 3×(L F R F)",
      map: ["0. 0c ~. 0. #.", "~. 0. ~. 0. 0.", "0. #. ~. ~. #.", "0^ ~. ~. 0. ~.", "~. ~. 0. 0. #.", "~. 0. 0. ~. ~.", "0G 0. ~. ~. #."] },
    { id: "4-1", stage: 4, dif: 5, name: "Muster", par: 11,
      sol: "4×(J L F R) R 2×(J R F L)",
      map: ["~. 0. 0. ~. #. 0. #. #. ~.", "~. ~. ~. ~. ~. #. #. #. 0c", "~. #. #. ~. 0. ~. 0c 0. 0.", "~. ~. ~. #. 0. 0. 0c 0. 0.", "0. #. 0. 0. 0. #. #. 0. ~.", "0> 0. 0. ~. ~. 0. 0G 0. #."],
      tut: "Schleifen dürfen in Schleifen stehen. So entstehen Muster mit sehr wenigen Karten." },
    { id: "4-2", stage: 4, dif: 6, name: "Zickzackmuster", par: 10,
      sol: "R 4×(L 3×(F)) 2×(J R F L)",
      map: ["#. #. #. 0. ~. 0. 0. ~.", "0. 0. 0. 0c 0. ~. ~. ~.", "0c ~. #. 0c #. ~. #. #.", "0. #. 0. 0. ~. #. ~. 0.", "0. 0. 0. 0^ 0. 0. 0. #.", "~. 0. ~. #. ~. 0. 0. 0.", "~. 0. #. ~. #. #. #. 0G"] },
    { id: "4-3", stage: 4, dif: 7, name: "Teppich", par: 14,
      sol: "4×(2×(F) L F R) R 2×(2×(J) R 2×(F) L)",
      map: ["0c 0. 0. ~. 0. #. 0. 0. 0.", "~. 0. #. ~. 0. ~. #. #. #.", "~. 0. 0. #. 0c ~. 0. ~. 0.", "0. ~. 0. 0. #. ~. ~. ~. 0.", "0. 0. 0. 0c #. ~. #. 0. 0G", "#. ~. 0. 0. ~. ~. ~. ~. ~.", "#. ~. 0. 0. 0. #. 0. ~. ~.", "#. #. #. #. 0. 0. #. ~. #.", "#. ~. ~. 0. 0^ ~. 0. #. 0."] },
    { id: "4-4", stage: 4, dif: 8, name: "Labyrinth-Schleife", par: 11,
      sol: "4×(2×(F) R F L) R 2×(2×(F) R)",
      map: ["#. ~. #. 0. 0. 0. 0. 0.", "~. ~. #. #. 0. ~. 0. 0.", "0. ~. #. 0. 0. ~. #. 0G", "~. 0. #. 0. ~. #. ~. ~.", "#. 0. 0. 0. #. 0. ~. 0.", "~. ~. 0c #. #. #. ~. ~.", "#. 0c 0. ~. ~. 0. ~. 0.", "0. 0. ~. ~. #. ~. ~. ~.", "0. 0^ ~. #. ~. ~. ~. 0."] },
    { id: "5-1", stage: 5, dif: 1, name: "Der Wandfolger", par: 4,
      sol: "6×(F wenn wall (R))",
      map: ["#. #. #. #. #. #.", "#. #. #. #. #. #.", "#. #. #. 0> 0. #.", "#. #. #. #. 0. #.", "#. 0G 0. 0. 0. #.", "#. #. #. #. #. #."],
      tut: "WENN-Karte: Nur wenn die Bedingung stimmt, werden die Karten darin ausgeführt. Sonst kommt der SONST-Teil dran." },
    { id: "5-2", stage: 5, dif: 2, name: "Lücken erkennen", par: 4,
      sol: "7×(F wenn gap (R))",
      map: ["~. ~. ~. ~. ~. ~.", "~. ~. ~. 0> 0. ~.", "~. ~. ~. ~. 0. ~.", "~. ~. ~. ~. 0. ~.", "~. 0G 0. 0. 0. ~.", "~. ~. ~. ~. ~. ~."] },
    { id: "5-3", stage: 5, dif: 3, name: "Stufen erkennen", par: 4,
      sol: "7×(wenn wall (J | F))",
      map: ["#. 2G #. #. #. #.", "#. 1. #. #. #. #.", "#. 0. #. #. #. #.", "#. 0. #. #. #. #.", "#. 0. #. #. #. #.", "#. 1. #. #. #. #.", "#. 0. #. #. #. #.", "#. 0^ #. #. #. #."] },
    { id: "5-4", stage: 5, dif: 4, name: "Mischpfad", par: 4,
      sol: "5×(wenn gap (J | F))",
      map: ["~. ~. #. ~. ~. ~. 0. #.", "0> 0. ~. 0. ~. 0. 0c 0G", "~. ~. #. ~. 0. 0. 0. 0.", "~. ~. ~. ~. ~. #. ~. #.", "0. #. #. ~. 0. #. ~. ~.", "0. #. ~. ~. 0. ~. 0. #."] },
    { id: "5-5", stage: 5, dif: 5, name: "Alles im Blick", par: 4,
      sol: "8×(F wenn wall (R))",
      map: ["#. #. #. #. #. #.", "#. #. 0. 0. 0. 0.", "#. #. 0. #. #. 0G", "#. #. 0. #. #. #.", "#. #. 0. 0< #. #.", "#. #. #. #. #. #."] },
    { id: "6-1", stage: 6, dif: 4, name: "Der erste Schalter", par: 7,
      sol: "J 2×(L F L) 4×(F)",
      map: ["~. ~. 0k ~. ~. ~. ~.", "0> 0. 0. 0. 0d 0. 0G", "~. ~. ~. ~. ~. ~. ~."],
      tut: "Das Tor ist zu. Tritt zuerst auf den Schalter, dann öffnen sich alle Tore. Der Roboter darf dafür einen Umweg gehen." },
    { id: "6-2", stage: 6, dif: 5, name: "Torwächter", par: 10,
      sol: "L 6×(F R) 2×(L J) 3×(J R)",
      map: ["~. 0c ~. 0G ~. ~. 0.", "~. ~. ~. #. 0. #. ~.", "#. 0d ~. 0. 0. 0. #.", "~. ~. ~. ~. 0. 0. 0.", "#. 0. ~. ~. 0. 0. 0c", "#. #. 0. #. #. 0k 0^", "#. ~. 0. ~. ~. #. #."] },
    { id: "6-3", stage: 6, dif: 6, name: "Schalterweg", par: 13,
      sol: "2×(L L F) 8×(R wenn gap (J)) 2×(L 2×(J R))",
      map: ["0. ~. 0G 0. 0. ~. ~.", "#. ~. ~. ~. ~. ~. ~.", "0. ~. 0d ~. #. ~. 0.", "#. ~. ~. ~. ~. ~. 0.", "0. #. 0. ~. 0c ~. ~.", "~. ~. ~. 0. ~. ~. 0.", "~. #. 0^ #. 0c #. ~.", "~. 0. 0k ~. ~. #. #."] },
    { id: "6-4", stage: 6, dif: 7, name: "Doppeltor", par: 8,
      sol: "R 3×(F) 3×(F R F L)",
      map: ["0. 0. ~. 0. ~. 0. 0G", "~. ~. ~. 0. 0. 0. ~.", "0. ~. #. 0. 0c #. #.", "0. ~. ~. 0d #. ~. ~.", "0. 0. ~. 0. #. ~. 0.", "#. 0. 0. 0k ~. 0. #.", "#. ~. 0. 0< ~. ~. 0.", "~. ~. #. ~. #. #. ~."] },
    { id: "7-1", stage: 7, dif: 2, name: "Eigene Karte", par: 8,
      sol: "A F A A ; A: J R F L",
      map: ["0. #. ~. 0. ~. ~. 0.", "~. ~. ~. #. #. ~. 0v", "~. #. #. ~. 0. ~. ~.", "~. 0. ~. #. ~. 0. 0.", "0. #. ~. ~. ~. 0. ~.", "#. ~. #. 0. ~. ~. 0.", "#. ~. #. #. 0. 0. ~.", "0. ~. ~. ~. ~. ~. ~.", "#. ~. 0. 0G 0. ~. 0."],
      tut: "Baue dir eine eigene Funktion A aus Karten. Mit der Karte A rufst du sie so oft auf, wie du willst. In dieser Welt gibt es keine Wiederhole-Karte – die Funktion übernimmt." },
    { id: "7-2", stage: 7, dif: 3, name: "Zweimal dasselbe", par: 8,
      sol: "A F A A ; A: J J F L",
      map: ["~. 0G 0. ~. 0. ~. 0.", "0. ~. ~. #. #. ~. 0.", "0. #. ~. 0. #. 0. ~.", "~. 0. ~. 0. ~. 0. 0.", "~. #. ~. ~. 0. #. ~.", "~. 0. #. ~. #. ~. 0.", "#. 0> ~. 0. ~. 0. 0.", "~. ~. ~. ~. #. ~. #."] },
    { id: "7-3", stage: 7, dif: 4, name: "Baustein-Reihe", par: 9,
      sol: "A L F A F A ; A: R R J",
      map: ["~. ~. ~. #. ~. #. ~.", "0. #. ~. 0. ~. ~. #.", "~. 0. ~. ~. #. ~. ~.", "0. #. ~. 0. ~. 0. #.", "~. ~. #. ~. 0^ ~. ~.", "~. #. ~. ~. ~. 0. ~.", "#. 0. 0c 0. 0G 0c #."] },
    { id: "7-4", stage: 7, dif: 5, name: "Funktion mit Sprung", par: 9,
      sol: "A A A A ; A: J J J R F",
      map: ["0. 0. ~. 0. ~. 0. ~. 0.", "~. ~. ~. 0. ~. ~. #. 0c", "0. #. #. #. 0. #. ~. ~.", "~. ~. #. ~. #. #. ~. 0.", "0. 0. ~. ~. ~. #. ~. ~.", "~. ~. #. ~. ~. ~. 0. 0.", "0^ 0. ~. ~. 0. ~. #. ~.", "0G ~. 0. ~. 0. ~. 0. 0."] },
    { id: "8-1", stage: 8, dif: 5, name: "Meister-Parcours", par: 10,
      sol: "J 5×(J L) 2×(J) L 3×(J) F",
      map: ["~. 0. ~. ~. #. 2G 0. 0.", "~. ~. ~. ~. ~. 2. ~. ~.", "~. #. ~. #. ~. ~. ~. #.", "#. ~. #. 0. ~. 2c ~. #.", "0. 0. 0v #. ~. 2d ~. #.", "~. #. 1c 0k 0. 2. #. ~.", "0. ~. ~. 0. ~. ~. #. ~.", "#. ~. 1. 2. ~. 2. ~. ~."],
      tut: "Im Meisterlabor darfst du alles kombinieren: Schleifen, Bedingungen und eine eigene Funktion." },
    { id: "8-2", stage: 8, dif: 6, name: "Schalter und Schleife", par: 7,
      sol: "3×(F) 5×(L F) 5×(J)",
      map: ["0. ~. #. 0. 2G 0. ~. ~.", "0. 0. ~. ~. ~. 0. 0. #.", "~. ~. 0. ~. 2. 0. 0. 0.", "0. ~. ~. ~. ~. 0. ~. ~.", "0. #. ~. ~. 2c #. ~. ~.", "0. 0. #. ~. ~. ~. ~. ~.", "~. ~. 0. #. 2d ~. ~. ~.", "~. ~. #. 0. 1. #. #. #.", "~. ~. #. 0k 0. ~. ~. ~.", "#. 0> 0. 0. 0c ~. ~. #."] },
    { id: "8-3", stage: 8, dif: 7, name: "Das große Rätsel", par: 4,
      sol: "8×(F wenn wall (L))",
      map: ["#. #. #. #. #. #. #. #.", "#. #. #. #. #. #. #. #.", "#. #. #. #. #. #. #. #.", "#. #. #. #. #. #. #. #.", "#. #. #. #. #. #. #. #.", "#. 0. 0c 0< #. #. #. #.", "#. 0c #. #. 0G #. #. #.", "#. 0. 0. 0. 0. #. #. #."] },
    { id: "8-4", stage: 8, dif: 8, name: "Prüfung im Labor", par: 7,
      sol: "R J 5×(F R) 5×(J)",
      map: ["~. ~. 0. #. ~. ~. ~. ~. ~. #.", "~. ~. 0. ~. ~. 0. 0. #. ~. 0.", "0. ~. #. ~. ~. #. ~. ~. 0. #.", "~. #. ~. 0. #. 0. #. ~. ~. ~.", "0. 0. ~. ~. ~. 0. ~. #. 0. 0>", "~. 0. 0. #. ~. ~. ~. 0. 0. ~.", "~. ~. #. ~. ~. 0. ~. #. 0k 0.", "1G ~. 1c 0. 0. 0. ~. 0d 0. 0c"] }
  ];

  /**
   * Das nächste Level mit kurzem Weg: Wer 1-3 mit drei Sternen löst, bekommt 1-4 und 1-5 nicht mehr vorgeschlagen, sondern gleich 2-1 und 2-2 (dort werden SPRINGEN und Höhen erklärt).
   * Gelingen beide mit mindestens zwei Sternen, geht es mit 3-1 (erste Schleife) weiter. Ausgelassene Level bleiben frei und spielbar, Sterne gibt es dafür erst nach dem Lösen.
   * War das letzte Level der Familie mühsam (schwach(skill)), gilt der gewohnte Weg. lv, opts und Rückgabe wie C.suggest; `unlock` macht der Aufrufer frei.
   */
  C.nextLevel = function (code, lv, opts) {
    const ix = (id) => C.CAMPAIGN.findIndex((d) => d.id === id), st = (id) => C.starsOf(code, ix(id));
    const weak = (id) => !!(opts && opts.schwach && opts.schwach(C.skillOf(C.CAMPAIGN[ix(id)].stage)));
    const seen = Object.assign({}, code.st);
    if (st('1-3') === 3 && (st('2-1') || !weak('1-3'))) ['1-4', '1-5'].forEach((id) => { seen[id] = seen[id] || 1; });
    if (st('1-3') === 3 && st('2-1') >= 2 && st('2-2') >= 2 && (st('3-1') || !weak('2-2'))) ['2-3', '2-4', '2-5'].forEach((id) => { seen[id] = seen[id] || 1; });
    const view = Object.assign({}, code, { st: seen });
    const i = C.firstOpen(view), id = (C.CAMPAIGN[i] || {}).id;
    // Auf dem kurzen Weg kommt das Level selbst, kein Übungslevel davor
    const s = i > C.firstOpen(code) && ['2-1', '2-2', '3-1'].includes(id) && !weak(id) ? { kind: 'campaign', index: i, skipped: id !== '2-2' } : C.suggest(view, lv, opts);
    if (s.kind === 'campaign' && s.index > C.unlockedTo(code)) s.unlock = s.index;
    return s;
  };
})(typeof window !== 'undefined' ? window : globalThis);
