/* ==========================================================================
   js/world3d/islands/geometrie.js – ergänzt die Mathe-Arena (mathe4) um das Wahrzeichen der Station „Geometrie“
   Ein großer Messingzirkel steht auf einem runden Sockel über drei gestapelten Körpern (Würfel, Zylinder, Pyramide); davor lehnt ein Zeichenbrett mit einem
   Würfelnetz, daneben liegt eine Kugel. Ein Mesh, keine Bewegung. Gleiches Muster wie leselampe.js: den vorhandenen Bauer holen, erweitern, neu anmelden (Ladereihenfolge: nach mathe4.js und
   den anderen Ergänzungen dieser Insel).
   ========================================================================== */
(function () {
  'use strict';
  const LT = window.LT;
  if (!LT || !LT.w3d) return;
  const SPOT = [-2.5, 2.95]; // freier Platz auf der Insel (gemessen, geprüft in tests/suites/knobel.js „welt“)
  const prev = LT.w3d.builder && LT.w3d.builder('island', 'mathe4');
  LT.w3d.register('island', 'mathe4', (W, area) => {
    const res = prev ? prev(W, area) : null;
    if (!res || !res.group || !W.kit || !W.THREE) return res;
    try {
      const T = W.THREE, kit = W.kit, geo = kit.geo, xf = kit.xf;
      const P = new kit.Parts();
      const glanz = { gloss: true }, rund = { gloss: true, smooth: true };
      const MESSING = '#e0ab3c', STAHL = '#d5dde8';
      // Sockel: zwei runde Stufen
      P.add(xf(geo.cyl(0.52, 0.55, 0.12, 24), [0, 0.06, 0]), '#f4efe4', glanz);
      P.add(xf(geo.cyl(0.46, 0.46, 0.08, 24), [0, 0.16, 0]), '#27528f', glanz);
      // Zirkel: zwei Schenkel vom Gelenk zum Sockel, unten Spitze und Mine
      const oben = [0, 1.62], neigung = Math.atan2(0.34, 1.42), lang = Math.hypot(0.34, 1.42);
      [-1, 1].forEach((s) => {
        const auf = (d) => [s * Math.sin(neigung) * d, oben[1] - Math.cos(neigung) * d, -0.06], dreh = [0, 0, s * neigung];
        P.add(xf(geo.roundBox(0.085, lang * 0.72, 0.075, 0.02), auf(lang * 0.36), dreh), MESSING, glanz);
        P.add(xf(geo.cyl(0.052, 0.052, 0.12, 12), auf(lang * 0.74), dreh), STAHL, rund);
        P.add(xf(geo.cyl(0.034, 0.03, lang * 0.13, 10), auf(lang * 0.845), dreh), s < 0 ? STAHL : '#d9483f', rund);
        P.add(xf(geo.cyl(0.03, 0.005, lang * 0.09, 10), auf(lang * 0.955), dreh), s < 0 ? STAHL : '#2b3350', rund);
      });
      P.add(xf(geo.cyl(0.13, 0.13, 0.13, 18), [0, oben[1], -0.06], [Math.PI / 2, 0, 0]), MESSING, rund);
      P.add(xf(geo.cyl(0.06, 0.06, 0.16, 12), [0, oben[1], -0.06], [Math.PI / 2, 0, 0]), STAHL, rund);
      P.add(xf(geo.cyl(0.036, 0.046, 0.2, 12), [0, oben[1] + 0.21, -0.06]), MESSING, rund);
      // Körper unter dem Zirkel: Würfel, Zylinder, Pyramide
      P.add(xf(geo.roundBox(0.32, 0.32, 0.32, 0.02), [0, 0.36, -0.08], [0, 0.5, 0]), '#3f86d8', glanz);
      P.add(xf(geo.cyl(0.13, 0.13, 0.24, 20), [0, 0.64, -0.08]), '#3dae86', rund);
      P.add(xf(new T.ConeGeometry(0.17, 0.27, 4), [0, 0.895, -0.08], [0, 0.5, 0]), '#ef8a3a', glanz);
      // Kugel und Zeichenbrett mit Würfelnetz
      P.add(xf(new T.SphereGeometry(0.105, 18, 12), [0.33, 0.305, 0.14]), '#d9483f', rund);
      const kipp = -0.62, brett = (x, y, h) => [x - 0.05, 0.345 + y * Math.cos(kipp) + h * Math.sin(-kipp), 0.27 + y * Math.sin(kipp) + h * Math.cos(kipp)];
      P.add(xf(geo.roundBox(0.5, 0.38, 0.03, 0.01), brett(0, 0, 0), [kipp, 0, 0]), '#ffffff', glanz);
      [[-1.5, 0], [-0.5, 0], [0.5, 0], [1.5, 0], [-0.5, 1], [-0.5, -1]].forEach(([x, y]) => P.add(xf(geo.roundBox(0.1, 0.1, 0.02, 0.005), brett(x * 0.106, y * 0.106, 0.022), [kipp, 0, 0]), y ? '#f0a45d' : '#3f86d8', glanz));
      const m = P.build();
      m.name = 'geometrie';
      const gy = res.group.userData && typeof res.group.userData.groundAt === 'function' ? res.group.userData.groundAt(SPOT[0], SPOT[1]) : 1;
      m.position.set(SPOT[0], Number.isFinite(gy) ? gy : 1, SPOT[1]);
      m.rotation.y = 0.15;
      m.scale.setScalar(0.86); // Sockel 0,95 breit: passt zwischen Zehnerfeld, Hüpfkästchen und Grasbüschel
      res.group.add(m);
    } catch (e) { /* ohne das Wahrzeichen weiter: die Insel selbst bleibt */ }
    return res;
  });
})();
