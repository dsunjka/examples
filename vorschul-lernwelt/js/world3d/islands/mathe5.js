/* ==========================================================================
   js/world3d/islands/mathe5.js – Mathe-Sternwarte (Klasse 5)

   Die Insel nutzt das Wahrzeichen der Rechenschule (Schulhaus mit Glockenturm, Rechenrakete, Zehnerfeld) in der Farbe der Sternwarte
   und trägt dazu einen Ringplaneten, der ganz ruhig seine Kreise über der Insel zieht (ein Mesh, kein Blinken; bei
   „reduzierte Bewegung“ fast still).
   ========================================================================== */
(function () {
  'use strict';
  const LT = window.LT;
  if (!LT || !LT.w3d) return;
  LT.w3d.register('island', 'mathe5', (W, area) => {
    const b = LT.w3d.builder && LT.w3d.builder('island', 'mathe1');
    const res = b ? b(W, area) : null; // null → allgemeine Ersatzinsel
    if (!res || !res.group || !W.kit || !W.THREE) return res;
    try {
      const T = W.THREE, kit = W.kit, xf = kit.xf;
      const ACC = (area && area.color) || '#364fc7';
      const P = new kit.Parts();
      // Planet, schräger Ring, kleiner Mond
      P.add(xf(new T.SphereGeometry(0.72, 18, 12), [0, 0, 0]), ACC, { gloss: true, grad: [0.86, 1.12] });
      P.add(xf(new T.TorusGeometry(1.15, 0.09, 6, 28), [0, 0, 0], [Math.PI / 2.4, 0.3, 0]), '#ffd43b', { gloss: true });
      P.add(xf(new T.SphereGeometry(0.2, 10, 8), [1.45, 0.55, 0.2]), '#dbe4ff', { gloss: true });
      const planet = P.build();
      planet.name = 'ringplanet';
      const pivot = new T.Group();
      pivot.name = 'planeten-bahn';
      planet.position.set(3.4, 5.2, 0);
      pivot.add(planet);
      res.group.add(pivot);
      kit.spin(pivot, { speed: 0.1, axis: 'y' });
    } catch (e) { /* ohne Planeten weiter: die Insel selbst bleibt */ }
    return res;
  });
})();
