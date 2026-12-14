/* ==========================================================================
   js/world3d/islands/rechenmaschine.js – ergänzt die Mathe-Arena (mathe4) um die Rechenmaschine des „Spaltenrechners“

   Die Insel baut js/world3d/islands/mathe4.js; markt.js hängt den Marktstand dazu. Diese Datei lädt danach und fügt ein einziges, kleines
   Wahrzeichen hinzu: eine Maschine mit einem großen Zahnrad, drei Ziffernwalzen und einem Papierstreifen. Ein Mesh, keine Bewegung, kein Blinken.
   Gleiches Muster wie markt.js: den vorhandenen Bauer holen, erweitern, neu anmelden (Ladereihenfolge: nach markt.js).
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
      // Gehäuse und Sockel
      P.add(xf(geo.roundBox(1.1, 0.7, 0.6, 0.06), [0, 0.35, 0]), '#8a93b2', { gloss: true });
      P.add(xf(geo.roundBox(1.25, 0.1, 0.72, 0.03), [0, 0.05, 0]), '#5c6080');
      // drei Ziffernwalzen auf der Vorderseite
      [-0.3, 0, 0.3].forEach((x) => {
        P.add(xf(geo.roundBox(0.24, 0.3, 0.08, 0.03), [x, 0.5, 0.32]), '#fff6ea', { gloss: true });
        P.add(xf(geo.roundBox(0.1, 0.16, 0.02, 0.01), [x, 0.5, 0.37]), '#2b2d42');
      });
      // Tastenreihe darunter
      for (let i = 0; i < 4; i++) P.add(xf(geo.roundBox(0.18, 0.07, 0.06, 0.02), [-0.36 + i * 0.24, 0.2, 0.33]), i === 3 ? '#e2574c' : '#d9dcea');
      // großes Zahnrad an der Seite (Scheibe mit acht Zähnen)
      P.add(xf(new T.CylinderGeometry(0.3, 0.3, 0.1, 14), [0.62, 0.62, 0], [0, 0, Math.PI / 2]), '#e8a400', { gloss: true });
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        P.add(xf(geo.roundBox(0.1, 0.12, 0.1, 0.02), [0.62, 0.62 + Math.cos(a) * 0.34, Math.sin(a) * 0.34], [a, 0, 0]), '#e8a400', { gloss: true });
      }
      // Papierstreifen oben
      P.add(xf(geo.roundBox(0.5, 0.04, 0.3, 0.01), [-0.1, 0.95, -0.05], [0.35, 0, 0]), '#fffdf6');
      const m = P.build();
      m.name = 'rechenmaschine';
      const x = 2.7, z = 2.6;
      const gy = res.group.userData && typeof res.group.userData.groundAt === 'function' ? res.group.userData.groundAt(x, z) : 1;
      m.position.set(x, Number.isFinite(gy) ? gy : 1, z);
      m.rotation.y = -2.4; // die Vorderseite schaut zur Mitte der Insel
      res.group.add(m);
    } catch (e) { /* ohne Rechenmaschine weiter: die Insel selbst bleibt */ }
    return res;
  });
})();
