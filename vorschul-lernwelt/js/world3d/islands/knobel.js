/* ==========================================================================
   js/world3d/islands/knobel.js – ergänzt die Mathe-Arena (mathe4) um die Labor-Werkbank des „Knobel-Labors“

   Die Insel baut js/world3d/islands/mathe4.js; markt.js, rechenmaschine.js, baeckerei.js und reporter.js hängen ihre Wahrzeichen dazu. Diese Datei lädt danach
   und fügt ein einziges, kleines Wahrzeichen hinzu: eine Werkbank mit einem Kolben (blaue Flüssigkeit), einem Reagenzglasständer und einem Würfel.
   Ein Mesh, keine Bewegung, kein Blinken. Gleiches Muster wie reporter.js: den vorhandenen Bauer holen, erweitern, neu anmelden (Ladereihenfolge: nach mathe4.js).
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
      // Werkbank: Platte auf vier Beinen
      P.add(xf(geo.roundBox(1.5, 0.08, 0.7, 0.03), [0, 0.52, 0]), '#c8a26b', { gloss: true });
      [[-0.62, -0.26], [0.62, -0.26], [-0.62, 0.26], [0.62, 0.26]].forEach(([x, z]) => P.add(xf(geo.roundBox(0.09, 0.5, 0.09, 0.02), [x, 0.25, z]), '#9a7a4e'));
      // Kolben: Kugel mit Hals, Flüssigkeit darin
      P.add(xf(new T.SphereGeometry(0.26, 14, 10), [-0.38, 0.82, 0]), '#dff3f7', { gloss: true });
      P.add(xf(new T.SphereGeometry(0.22, 14, 8), [-0.38, 0.78, 0]), '#3fa6c9', { gloss: true });
      P.add(xf(new T.CylinderGeometry(0.07, 0.07, 0.3, 10), [-0.38, 1.17, 0]), '#dff3f7', { gloss: true });
      // Ständer mit drei Reagenzgläsern
      P.add(xf(geo.roundBox(0.5, 0.06, 0.18, 0.02), [0.3, 0.59, 0.05]), '#7b8aa8');
      [0, 1, 2].forEach((i) => {
        P.add(xf(new T.CylinderGeometry(0.055, 0.055, 0.34, 8), [0.12 + i * 0.18, 0.78, 0.05]), '#eaf7f4', { gloss: true });
        P.add(xf(new T.CylinderGeometry(0.045, 0.045, 0.16 + i * 0.03, 8), [0.12 + i * 0.18, 0.69 + i * 0.015, 0.05]), ['#52b69a', '#e8b923', '#d9483f'][i], { gloss: true });
      });
      // Würfel (Zufall) vorn auf der Bank
      P.add(xf(geo.roundBox(0.17, 0.17, 0.17, 0.03), [0.02, 0.65, 0.22], [0, 0.5, 0]), '#ffffff', { gloss: true });
      const m = P.build();
      m.name = 'knobel-labor';
      const x = -3.0, z = -1.6;
      const gy = res.group.userData && typeof res.group.userData.groundAt === 'function' ? res.group.userData.groundAt(x, z) : 1;
      m.position.set(x, Number.isFinite(gy) ? gy : 1, z);
      m.rotation.y = 0.7; // die Vorderseite schaut zur Kamera (Blickrichtung der Weltkarte)
      res.group.add(m);
    } catch (e) { /* ohne Werkbank weiter: die Insel selbst bleibt */ }
    return res;
  });
})();
