/* ==========================================================================
   js/world3d/islands/mathe4.js – Mathe-Arena (Klasse 4)

   Die Insel nutzt vorerst das Wahrzeichen der Rechenschule (Schulhaus mit
   Glockenturm, Rechenrakete, Zehnerfeld) in der Farbe der Mathe-Arena; für
   die Klasse-4-Inseln deutsch4 und sach4 greift der allgemeine Ersatz
   (die Insel hat ohnehin erst Spiele, wenn sie dazukommen).
   ========================================================================== */
(function () {
  'use strict';
  const LT = window.LT;
  if (!LT || !LT.w3d) return;
  LT.w3d.register('island', 'mathe4', (W, area) => {
    const b = LT.w3d.builder && LT.w3d.builder('island', 'mathe1');
    return b ? b(W, area) : null; // null → allgemeine Ersatzinsel
  });
})();
