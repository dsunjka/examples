/* ==========================================================================
   js/world3d/islands/markt.js – ergänzt die Mathe-Arena (mathe4) um den Marktstand des „Größen-Markts“

   Die Insel baut js/world3d/islands/mathe4.js (Rechenschule, Rechenrakete, Zehnerfeld und das Luftschiff). Diese Datei lädt danach und hängt ein
   einziges, kleines Wahrzeichen dazu: einen Marktstand mit gestreifter Markise, Theke und drei Kisten mit Obst. Ein Mesh, keine Bewegung, kein Blinken.
   Gleiches Muster wie js/world3d/islands/zeitmaschine.js: den vorhandenen Bauer holen, erweitern, neu anmelden (Ladereihenfolge: nach mathe4.js).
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
      // vier Pfosten und die Theke
      [[-0.75, -0.4], [0.75, -0.4], [-0.75, 0.4], [0.75, 0.4]].forEach(([x, z]) => P.add(xf(geo.roundBox(0.09, 1.2, 0.09, 0.02), [x, 0.6, z]), '#b98a5a'));
      P.add(xf(geo.roundBox(1.7, 0.42, 0.5, 0.05), [0, 0.21, 0.35]), '#d9b27c', { gloss: true });
      // Markise: abwechselnd rote und helle Streifen, leicht nach vorn geneigt
      for (let i = 0; i < 6; i++) {
        P.add(xf(geo.roundBox(0.27, 0.06, 1.1, 0.02), [-0.67 + i * 0.268, 1.26, 0.02], [0.18, 0, 0]), i % 2 ? '#fff6ea' : '#e2574c', { gloss: true });
      }
      // drei Kisten mit Obst auf der Theke
      [[-0.5, '#e2574c'], [0, '#ffd23f'], [0.5, '#7bc96f']].forEach(([x, c]) => {
        P.add(xf(geo.roundBox(0.4, 0.14, 0.34, 0.03), [x, 0.49, 0.38]), '#b98a5a');
        P.add(xf(new T.SphereGeometry(0.11, 8, 6), [x - 0.08, 0.62, 0.38]), c, { gloss: true });
        P.add(xf(new T.SphereGeometry(0.11, 8, 6), [x + 0.08, 0.62, 0.34]), c, { gloss: true });
      });
      const m = P.build();
      m.name = 'markt-stand';
      const gy = res.group.userData && typeof res.group.userData.groundAt === 'function' ? res.group.userData.groundAt(-0.4, 0.2) : 1;
      m.position.set(-0.4, Number.isFinite(gy) ? gy : 1, 0.2);
      m.rotation.y = 2.4; // der Stand schaut zur Mitte der Insel
      res.group.add(m);
    } catch (e) { /* ohne Marktstand weiter: die Insel selbst bleibt */ }
    return res;
  });
})();
