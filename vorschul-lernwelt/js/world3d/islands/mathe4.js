/* ==========================================================================
   js/world3d/islands/mathe4.js – Mathe-Arena (Klasse 4)

   Die Insel nutzt das Wahrzeichen der Rechenschule (Schulhaus mit Glockenturm, Rechenrakete, Zehnerfeld) in der Farbe der Mathe-Arena
   und trägt dazu das Luftschiff des „Zahlen-Zeppelins“: es zieht ganz ruhig seine Kreise über der Insel (ein Mesh, kein Blinken; bei
   „reduzierte Bewegung“ fast still). Für die Klasse-4-Inseln deutsch4 und sach4 greift der allgemeine Ersatz.
   ========================================================================== */
(function () {
  'use strict';
  const LT = window.LT;
  if (!LT || !LT.w3d) return;
  LT.w3d.register('island', 'mathe4', (W, area) => {
    const b = LT.w3d.builder && LT.w3d.builder('island', 'mathe1');
    const res = b ? b(W, area) : null; // null → allgemeine Ersatzinsel
    if (!res || !res.group || !W.kit || !W.THREE) return res;
    try {
      const T = W.THREE, kit = W.kit, geo = kit.geo, xf = kit.xf;
      const ACC = (area && area.color) || '#e8590c';
      const P = new kit.Parts();
      // Hülle (gestreckte Kugel), zwei Bänder, Heckflossen, Gondel, Propeller
      P.add(xf(new T.SphereGeometry(1, 18, 12), [0, 0, 0], [0, 0, 0], [1.55, 0.58, 0.58]), '#f6f1e6', { gloss: true, grad: [0.86, 1.08] });
      [-0.55, 0.55].forEach((x) => P.add(xf(new T.CylinderGeometry(0.585, 0.585, 0.09, 14), [x, 0, 0], [0, 0, Math.PI / 2]), ACC, { gloss: true }));
      [[0, 1], [0, -1], [1, 0], [-1, 0]].forEach(([y, z]) => P.add(xf(geo.roundBox(0.5, y ? 0.5 : 0.07, z ? 0.5 : 0.07, 0.02), [-1.45, y * 0.34, z * 0.34]), '#e3a3a3', { gloss: true }));
      P.add(xf(geo.roundBox(0.62, 0.2, 0.26, 0.06), [0.1, -0.68, 0]), '#b98a5a', { gloss: true });
      P.add(xf(new T.SphereGeometry(0.09, 8, 6), [1.58, 0, 0]), '#8a8fa8');
      const ship = P.build();
      ship.name = 'zeppelin';
      const pivot = new T.Group();
      pivot.name = 'zeppelin-bahn';
      ship.position.set(3.4, 5.2, 0);
      ship.rotation.y = Math.PI / 2; // die Nase zeigt in Flugrichtung (Bahn gegen den Uhrzeigersinn von oben)
      pivot.add(ship);
      res.group.add(pivot);
      kit.spin(pivot, { speed: 0.12, axis: 'y' });
    } catch (e) { /* ohne Luftschiff weiter: die Insel selbst bleibt */ }
    return res;
  });
})();
