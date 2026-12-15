/* ==========================================================================
   js/world3d/islands/leselampe.js – ergänzt die Sprach-Werkstatt (deutsch4) um die Leselampe des „Lese-Labors“

   Die Insel selbst baut js/world3d/islands/deutsch4.js; satzwerkstatt.js und zeitmaschine.js hängen schon ihre Wahrzeichen an. Diese Datei lädt danach und
   stellt ein einziges, ruhiges Wahrzeichen dazu: einen Stapel aus drei Büchern mit einer kleinen Leselampe (Fuß, Stab, Schirm). Ein Mesh, keine Bewegung, kein
   Blinken. Gleiches Muster wie satzwerkstatt.js: den vorhandenen Bauer holen, erweitern, neu anmelden.
   ========================================================================== */
(function () {
  'use strict';
  const LT = window.LT;
  if (!LT || !LT.w3d) return;
  const SPOT = [1.6, 2.1]; // freier Platz auf der Insel (gemessen, siehe tests/suites/lese.js „welt“)
  const prev = LT.w3d.builder && LT.w3d.builder('island', 'deutsch4');
  LT.w3d.register('island', 'deutsch4', (W, area) => {
    const res = prev ? prev(W, area) : null;
    if (!res || !res.group || !W.kit || !W.THREE) return res;
    try {
      const kit = W.kit, geo = kit.geo, xf = kit.xf;
      const P = new kit.Parts();
      // drei Bücher übereinander, leicht versetzt
      P.add(xf(geo.roundBox(0.8, 0.16, 0.56, 0.03), [0, 0.08, 0]), '#3b82f6', { gloss: true });
      P.add(xf(geo.roundBox(0.7, 0.14, 0.5, 0.03), [0.04, 0.23, 0.02]), '#e05252', { gloss: true });
      P.add(xf(geo.roundBox(0.62, 0.13, 0.46, 0.03), [-0.03, 0.365, -0.02]), '#22a559', { gloss: true });
      // Lampe: Fuß, Stab, Schirm (warmes Gelb)
      P.add(xf(geo.cyl(0.12, 0.14, 0.05, 10), [-0.12, 0.455, 0]), '#8a5a2b');
      P.add(xf(geo.cyl(0.025, 0.025, 0.5, 8), [-0.12, 0.7, 0]), '#8a5a2b');
      P.add(xf(geo.cyl(0.07, 0.22, 0.2, 10), [-0.12, 1.02, 0]), '#f2b705', { gloss: true });
      const m = P.build();
      m.name = 'leselampe';
      const gy = res.group.userData && typeof res.group.userData.groundAt === 'function' ? res.group.userData.groundAt(SPOT[0], SPOT[1]) : 1;
      m.position.set(SPOT[0], Number.isFinite(gy) ? gy : 1, SPOT[1]);
      m.rotation.y = 0.5;
      res.group.add(m);
    } catch (e) { /* ohne Leselampe weiter: die Insel selbst bleibt */ }
    return res;
  });
})();
