/* ==========================================================================
   js/world3d/islands/baeckerei.js – ergänzt die Mathe-Arena (mathe4) um die Backstube der „Bruch-Bäckerei“

   Die Insel baut js/world3d/islands/mathe4.js; markt.js und rechenmaschine.js hängen ihre Wahrzeichen dazu. Diese Datei lädt danach und fügt ein
   einziges, kleines Wahrzeichen hinzu: ein Backhäuschen mit Satteldach, Schornstein, Tür und einem aufgeschnittenen Kuchen auf dem Schild.
   Ein Mesh, keine Bewegung, kein Blinken. Gleiches Muster wie markt.js: den vorhandenen Bauer holen, erweitern, neu anmelden
   (Ladereihenfolge: nach rechenmaschine.js).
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
      // Häuschen und zwei Dachflächen (Satteldach)
      P.add(xf(geo.roundBox(1.1, 0.7, 0.8, 0.05), [0, 0.35, 0]), '#f3d9a8', { gloss: true });
      P.add(xf(geo.roundBox(1.3, 0.07, 0.55, 0.02), [0, 0.9, -0.2], [0.62, 0, 0]), '#c9695b', { gloss: true });
      P.add(xf(geo.roundBox(1.3, 0.07, 0.55, 0.02), [0, 0.9, 0.2], [-0.62, 0, 0]), '#c9695b', { gloss: true });
      // Schornstein und Tür
      P.add(xf(geo.roundBox(0.18, 0.4, 0.18, 0.03), [0.38, 1.0, -0.15]), '#a8654f');
      P.add(xf(geo.roundBox(0.26, 0.46, 0.05, 0.02), [-0.28, 0.23, 0.41]), '#8a5a2b');
      // Schaufenster mit zwei Broten
      P.add(xf(geo.roundBox(0.4, 0.26, 0.04, 0.02), [0.26, 0.38, 0.41]), '#bfe3f2', { gloss: true });
      P.add(xf(new T.SphereGeometry(0.07, 8, 6), [0.17, 0.3, 0.44], [0, 0, 0], [1.4, 0.8, 1]), '#d9953c', { gloss: true });
      P.add(xf(new T.SphereGeometry(0.07, 8, 6), [0.34, 0.3, 0.44], [0, 0, 0], [1.4, 0.8, 1]), '#d9953c', { gloss: true });
      // Schild: runde Torte, ein Stück fehlt (ein Teller und ein flacher Zylinder)
      P.add(xf(new T.CylinderGeometry(0.2, 0.2, 0.05, 16), [0, 0.62, 0.42], [Math.PI / 2, 0, 0]), '#fff6ea', { gloss: true });
      P.add(xf(new T.CylinderGeometry(0.15, 0.15, 0.06, 16, 1, false, 0.5, 5.3), [0, 0.62, 0.43], [Math.PI / 2, 0, 0]), '#e8708a', { gloss: true });
      const m = P.build();
      m.name = 'baeckerei';
      const x = 3.0, z = -2.0;
      const gy = res.group.userData && typeof res.group.userData.groundAt === 'function' ? res.group.userData.groundAt(x, z) : 1;
      m.position.set(x, Number.isFinite(gy) ? gy : 1, z);
      m.rotation.y = -2.2; // die Vorderseite schaut zur Mitte der Insel
      res.group.add(m);
    } catch (e) { /* ohne Backstube weiter: die Insel selbst bleibt */ }
    return res;
  });
})();
