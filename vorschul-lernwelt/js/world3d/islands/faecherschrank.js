/* ==========================================================================
   js/world3d/islands/faecherschrank.js – ergänzt die Sprach-Werkstatt (deutsch4) um den schmalen Karteischrank der Station „Wortarten und Fälle“ (vier Fälle, vier Schubladen)
   Ein Mesh, keine Bewegung. Gleiches Muster wie leselampe.js: den vorhandenen Bauer holen, erweitern, neu anmelden (Ladereihenfolge: nach deutsch4.js und
   den anderen Ergänzungen dieser Insel).
   ========================================================================== */
(function () {
  'use strict';
  const LT = window.LT;
  if (!LT || !LT.w3d) return;
  const SPOT = [-0.43, 3.88]; // freier Platz auf der Insel (gemessen, geprüft in tests/suites/satz.js „welt“)
  const prev = LT.w3d.builder && LT.w3d.builder('island', 'deutsch4');
  LT.w3d.register('island', 'deutsch4', (W, area) => {
    const res = prev ? prev(W, area) : null;
    if (!res || !res.group || !W.kit || !W.THREE) return res;
    try {
      const kit = W.kit, geo = kit.geo, xf = kit.xf;
      const P = new kit.Parts();
      const holz = '#8d5a34', dunkel = '#6b4226', messing = '#f0c04a', papier = '#fffaf0';
      // Füße, Korpus und Deckplatte
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([x, z]) => P.add(xf(geo.cyl(0.05, 0.032, 0.16, 8), [x * 0.38, 0.08, z * 0.15]), dunkel, { gloss: true }));
      P.add(xf(geo.roundBox(0.92, 0.92, 0.44, 0.04), [0, 0.61, 0]), holz, { gloss: true, grad: [0.86, 1.06] });
      P.add(xf(geo.roundBox(1.0, 0.07, 0.52, 0.03), [0, 1.1, 0]), dunkel, { gloss: true, grad: [0.95, 1.15] });
      P.add(xf(geo.roundBox(0.82, 0.82, 0.02, 0.008), [0, 0.61, 0.222]), dunkel); // Schattenfuge hinter den Schubladen
      // vier Schubladen in den Farben der vier Fälle, jede mit Schild und Messingknopf; die vierte steht ein Stück offen
      [[-0.205, 0.81, '#3b7dd8'], [0.205, 0.81, '#ef8a34'], [-0.205, 0.41, '#7c5cd6'], [0.205, 0.41, '#22a559']].forEach(([x, y, c], i) => {
        const vor = i === 3 ? 0.17 : 0;
        P.add(xf(geo.roundBox(0.385, 0.375, 0.06, 0.03), [x, y, 0.25 + vor]), c, { gloss: true, grad: [0.92, 1.08] });
        P.add(xf(geo.roundBox(0.2, 0.09, 0.02, 0.01), [x, y + 0.07, 0.285 + vor]), papier);
        P.add(xf(geo.cyl(0.032, 0.032, 0.05, 12), [x, y - 0.07, 0.3 + vor], [Math.PI / 2, 0, 0]), messing, { gloss: true });
        if (!vor) return;
        P.add(xf(geo.roundBox(0.345, 0.25, 0.2, 0.01), [x, y - 0.045, 0.15 + vor]), '#c79a63');
        [0, 1, 2, 3].forEach((k) => P.add(xf(geo.roundBox(0.29, 0.2, 0.012, 0.004), [x, y + 0.045 + (k % 2) * 0.02, 0.1 + vor + k * 0.032], [-0.08, 0, 0]), k % 2 ? '#ffe9b8' : papier)); // Karteikarten
      });
      const m = P.build();
      m.name = 'faecherschrank';
      const gy = res.group.userData && typeof res.group.userData.groundAt === 'function' ? res.group.userData.groundAt(SPOT[0], SPOT[1]) : 1;
      m.position.set(SPOT[0], Number.isFinite(gy) ? gy : 1, SPOT[1]);
      m.rotation.y = -0.15;
      m.scale.setScalar(0.92); // knapp 1 m breit: Schreibpult links und Werkbank rechts behalten Abstand
      res.group.add(m);
    } catch (e) { /* ohne das Wahrzeichen weiter: die Insel selbst bleibt */ }
    return res;
  });
})();
