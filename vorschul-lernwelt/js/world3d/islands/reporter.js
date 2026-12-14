/* ==========================================================================
   js/world3d/islands/reporter.js – ergänzt die Mathe-Arena (mathe4) um den Zeitungskiosk des „Rechen-Reporters“

   Die Insel baut js/world3d/islands/mathe4.js; markt.js, rechenmaschine.js und baeckerei.js hängen ihre Wahrzeichen dazu. Diese Datei lädt danach und
   fügt ein einziges, kleines Wahrzeichen hinzu: einen Zeitungskiosk mit Satteldach, Theke und einem Stapel Zeitungen. Ein Mesh, keine Bewegung, kein Blinken.
   Gleiches Muster wie markt.js: den vorhandenen Bauer holen, erweitern, neu anmelden (Ladereihenfolge: nach mathe4.js).
   ========================================================================== */
(function () {
  'use strict';
  const LT = window.LT;
  if (!LT || !LT.w3d) return;
  const prev = LT.w3d.builder && LT.w3d.builder('island', 'mathe4');
  LT.w3d.register('island', 'mathe4', (W, area) => {
    const res = prev ? prev(W, area) : null;
    if (!res || !res.group || !W.kit || !W.THREE) return res;
    try {
      const T = W.THREE, kit = W.kit, geo = kit.geo, xf = kit.xf;
      const P = new kit.Parts();
      // Häuschen: Sockel, Rückwand, zwei Seitenwände, Theke vorn
      P.add(xf(geo.roundBox(1.1, 0.08, 0.8, 0.02), [0, 0.04, 0]), '#8a8fa8');
      P.add(xf(geo.roundBox(1.0, 1.0, 0.08, 0.02), [0, 0.58, -0.34]), '#d8cfb4');
      [-0.5, 0.5].forEach((x) => P.add(xf(geo.roundBox(0.08, 1.0, 0.7, 0.02), [x, 0.58, 0]), '#d8cfb4'));
      P.add(xf(geo.roundBox(1.1, 0.32, 0.22, 0.04), [0, 0.24, 0.34]), '#5b9bd5', { gloss: true });
      // Satteldach aus zwei geneigten Platten
      [-1, 1].forEach((s) => P.add(xf(geo.roundBox(1.3, 0.06, 0.55, 0.02), [0, 1.2, s * 0.24], [s * -0.42, 0, 0]), '#b24a3a', { gloss: true }));
      // Zeitungen: ein Stapel auf der Theke, eine hängt als Schild an der Wand
      [0, 1, 2].forEach((i) => P.add(xf(geo.roundBox(0.42, 0.04, 0.3, 0.01), [-0.22 + i * 0.01, 0.43 + i * 0.045, 0.34], [0, 0.06 * i, 0]), i % 2 ? '#ffffff' : '#fff6ea'));
      P.add(xf(geo.roundBox(0.3, 0.38, 0.03, 0.01), [0.2, 0.62, 0.38]), '#ffffff', { gloss: true });
      [0, 1, 2].forEach((i) => P.add(xf(geo.roundBox(0.22, 0.025, 0.02, 0.005), [0.2, 0.7 - i * 0.08, 0.4]), '#8a8fa8'));
      const m = P.build();
      m.name = 'reporter-kiosk';
      const x = 1.0, z = 3.5;
      const gy = res.group.userData && typeof res.group.userData.groundAt === 'function' ? res.group.userData.groundAt(x, z) : 1;
      m.position.set(x, Number.isFinite(gy) ? gy : 1, z);
      m.rotation.y = -0.8; // die Vorderseite schaut zur Kamera (Blickrichtung der Weltkarte)
      res.group.add(m);
    } catch (e) { /* ohne Kiosk weiter: die Insel selbst bleibt */ }
    return res;
  });
})();
