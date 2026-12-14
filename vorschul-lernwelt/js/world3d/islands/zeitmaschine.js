/* ==========================================================================
   js/world3d/islands/zeitmaschine.js – ergänzt die Sprach-Werkstatt (deutsch4) um die Zeitmaschine der „Zeitreise der Verben“

   Die Insel selbst baut js/world3d/islands/deutsch4.js (Buch, Lupe, Detektiv-Häuschen …). Diese Datei lädt danach und hängt ein einziges, ruhiges
   Wahrzeichen dazu: eine Plattform mit einem stehenden Zeitring (Uhr mit Zeigern) und einem Stundenglas davor. Ein Mesh, keine Bewegung, kein Blinken.
   Gleiches Muster wie js/world3d/islands/mathe4.js: den vorhandenen Bauer holen, erweitern, neu anmelden (Ladereihenfolge: nach deutsch4.js).
   ========================================================================== */
(function () {
  'use strict';
  const LT = window.LT;
  if (!LT || !LT.w3d) return;
  const prev = LT.w3d.builder && LT.w3d.builder('island', 'deutsch4');
  LT.w3d.register('island', 'deutsch4', (W, area) => {
    const res = prev ? prev(W, area) : null;
    if (!res || !res.group || !W.kit || !W.THREE) return res;
    try {
      const T = W.THREE, kit = W.kit, geo = kit.geo, xf = kit.xf;
      const ACC = (area && area.color) || '#7048e8';
      const P = new kit.Parts();
      // Plattform und zwei Pfeiler
      P.add(xf(geo.cyl(1.05, 1.15, 0.16, 18), [0, 0.08, 0]), '#d9cdfb', { gloss: true });
      [-0.8, 0.8].forEach((x) => P.add(xf(geo.roundBox(0.18, 0.7, 0.18, 0.05), [x, 0.5, 0]), '#8f78e8', { gloss: true }));
      // Zeitring (steht aufrecht), Zifferblatt, Zeiger
      P.add(xf(new T.TorusGeometry(0.82, 0.11, 10, 28), [0, 1.25, 0]), ACC, { gloss: true });
      P.add(xf(new T.CylinderGeometry(0.74, 0.74, 0.05, 28), [0, 1.25, 0], [Math.PI / 2, 0, 0]), '#efe8ff', { gloss: false });
      P.add(xf(geo.roundBox(0.06, 0.5, 0.03, 0.01), [0, 1.5, 0.04]), '#27304d');
      P.add(xf(geo.roundBox(0.38, 0.06, 0.03, 0.01), [0.19, 1.25, 0.04]), '#ef4444');
      [0, 1, 2, 3].forEach((i) => {
        const a = (i * Math.PI) / 2;
        P.add(xf(geo.roundBox(0.06, 0.06, 0.03, 0.01), [Math.sin(a) * 0.6, 1.25 + Math.cos(a) * 0.6, 0.04]), '#27304d');
      });
      // Stundenglas davor
      P.add(xf(geo.cyl(0.0, 0.26, 0.42, 10), [0, 0.37, 0.85]), '#ffd23f', { gloss: true });
      P.add(xf(geo.cyl(0.26, 0.0, 0.42, 10), [0, 0.79, 0.85]), '#ffe9a3', { gloss: true });
      P.add(xf(geo.cyl(0.3, 0.3, 0.05, 10), [0, 0.15, 0.85]), '#8a5a2b', { gloss: true });
      P.add(xf(geo.cyl(0.3, 0.3, 0.05, 10), [0, 1.0, 0.85]), '#8a5a2b', { gloss: true });
      const m = P.build();
      m.name = 'zeitmaschine';
      const gy = res.group.userData && typeof res.group.userData.groundAt === 'function' ? res.group.userData.groundAt(-2.5, -2.7) : 1;
      m.position.set(-2.5, Number.isFinite(gy) ? gy : 1, -2.7);
      m.rotation.y = 0.75; // der Ring schaut zur Mitte der Insel
      res.group.add(m);
    } catch (e) { /* ohne Zeitmaschine weiter: die Insel selbst bleibt */ }
    return res;
  });
})();
