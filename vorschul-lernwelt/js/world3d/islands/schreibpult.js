/* ==========================================================================
   js/world3d/islands/schreibpult.js – ergänzt die Sprach-Werkstatt (deutsch4) um das Schreibpult. Es gehört beiden Schreibspielen: der
   „Schreib-Schmiede“ (Amboss) und „Mein Schreibheft“ (Blatt und Feder).
   Ein schmales Stehpult: Der Fuß ist ein kleiner, glänzender Amboss, darauf liegt eine schräge Holzplatte mit Messingleiste und einem beschriebenen Blatt,
   daneben steht eine große Schreibfeder im Tintenfass. Eine Gruppe, keine Bewegung. Gleiches Muster wie leselampe.js: den vorhandenen Bauer holen, erweitern,
   neu anmelden (Ladereihenfolge: nach deutsch4.js und den anderen Ergänzungen dieser Insel).
   ========================================================================== */
(function () {
  'use strict';
  const LT = window.LT;
  if (!LT || !LT.w3d) return;
  const SPOT = [-1.5, 3.1]; // freier Platz auf der Insel (gemessen, geprüft in tests/suites/schreiben.js „welt“)
  const STAHL = '#4a5a78', HELL = '#8fa3c4', HOLZ = '#c98d55', DUNKEL = '#8a5a34', MESSING = '#f0b93a', PAPIER = '#fffdf4', TINTE = '#3d3192', VIOLETT = '#7048e8';
  const NEIGUNG = 0.5, HOCH = 0.86; // Platte: Schräge und Höhe der Mitte
  const prev = LT.w3d.builder && LT.w3d.builder('island', 'deutsch4');
  LT.w3d.register('island', 'deutsch4', (W, area) => {
    const res = prev ? prev(W, area) : null;
    if (!res || !res.group || !W.kit || !W.THREE) return res;
    try {
      const kit = W.kit, geo = kit.geo, xf = kit.xf, T = W.THREE, glanz = { gloss: true }, rund = { gloss: true, smooth: true };
      const P = new kit.Parts();
      // Amboss: Sockel, Taille, Bahn mit heller Kante, rundes Horn und Schwanz
      P.add(xf(geo.roundBox(0.56, 0.12, 0.42, 0.035), [0, 0.06, 0]), STAHL, glanz);
      P.add(xf(geo.cyl(0.13, 0.23, 0.2, 14), [0, 0.21, 0], [0, 0, 0], [1.05, 1, 0.8]), STAHL, rund);
      P.add(xf(geo.cyl(0.2, 0.13, 0.08, 14), [0, 0.35, 0], [0, 0, 0], [1.05, 1, 0.8]), STAHL, rund);
      P.add(xf(geo.roundBox(0.44, 0.13, 0.26, 0.03), [0.03, 0.445, 0]), STAHL, glanz);
      P.add(xf(geo.roundBox(0.45, 0.025, 0.27, 0.01), [0.03, 0.515, 0]), HELL, glanz);
      P.add(xf(geo.cyl(0.012, 0.1, 0.24, 14), [-0.3, 0.465, 0], [0, 0, Math.PI / 2]), HELL, rund);
      // Säule und Kopf aus Holz, Messingring
      P.add(xf(geo.cyl(0.05, 0.065, 0.32, 12), [0.03, 0.67, 0]), DUNKEL, rund);
      P.add(xf(geo.cyl(0.085, 0.085, 0.03, 14), [0.03, 0.54, 0]), MESSING, rund);
      // schräge Platte; auf(x, y, z) rechnet Punkte der Platte um
      const c = Math.cos(NEIGUNG), s = Math.sin(NEIGUNG), auf = (x, y, z) => [x, HOCH + y * c - z * s, y * s + z * c];
      const platte = (w, h, d, r, x, y, z, farbe, o) => P.add(xf(geo.roundBox(w, h, d, r), auf(x, y, z), [NEIGUNG, 0, 0]), farbe, o || glanz);
      platte(0.82, 0.06, 0.58, 0.025, 0, 0, 0, HOLZ);
      platte(0.86, 0.03, 0.62, 0.012, 0, -0.035, 0, DUNKEL);
      platte(0.82, 0.07, 0.035, 0.012, 0, 0.045, 0.285, MESSING); // Leiste: Das Blatt rutscht nicht
      platte(0.5, 0.014, 0.43, 0.004, -0.08, 0.038, 0.02, PAPIER, {});
      [[0.36, -0.13], [0.4, -0.05], [0.33, 0.03], [0.22, 0.11]].forEach(([w, z], i) => platte(w, 0.006, 0.016, 0.002, -0.28 + w / 2, 0.047, z, i ? TINTE : VIOLETT, {}));
      // Tintenfass rechts oben auf der Platte (steht gerade)
      const fass = auf(0.3, 0.05, -0.16);
      P.add(xf(geo.cyl(0.065, 0.08, 0.1, 14), [fass[0], fass[1] + 0.03, fass[2]]), TINTE, rund);
      P.add(xf(geo.cyl(0.045, 0.045, 0.03, 12), [fass[0], fass[1] + 0.09, fass[2]]), MESSING, rund);
      // Schreibfeder: Kiel und geschwungene Fahne mit zwei Kerben
      const form = new T.Shape();
      form.moveTo(0, 0);
      form.bezierCurveTo(0.13, 0.08, 0.17, 0.3, 0.06, 0.62);
      form.lineTo(0.0, 0.66);
      form.bezierCurveTo(-0.06, 0.5, -0.12, 0.42, -0.1, 0.32);
      form.lineTo(-0.045, 0.29); form.lineTo(-0.105, 0.24);
      form.bezierCurveTo(-0.11, 0.14, -0.07, 0.05, 0, 0);
      const fahne = new T.ExtrudeGeometry(form, { depth: 0.018, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 1, curveSegments: 7 });
      const kipp = [0.05, -0.25, -0.32], an = [fass[0], fass[1] + 0.08, fass[2]], e = new T.Euler(kipp[0], kipp[1], kipp[2]);
      const lang = (y) => { const v = new T.Vector3(0, y, 0).applyEuler(e); return [an[0] + v.x, an[1] + v.y, an[2] + v.z]; };
      P.add(xf(fahne, lang(0.13), kipp), VIOLETT, Object.assign({ grad: [0.85, 1.25] }, glanz));
      P.add(xf(geo.cyl(0.008, 0.014, 0.72, 8), lang(0.34), kipp), PAPIER, rund);
      const m = P.build();
      m.name = 'schreibpult';
      const gy = res.group.userData && typeof res.group.userData.groundAt === 'function' ? res.group.userData.groundAt(SPOT[0], SPOT[1]) : 1;
      m.position.set(SPOT[0], Number.isFinite(gy) ? gy : 1, SPOT[1]);
      m.rotation.y = -0.15;
      m.scale.setScalar(0.9); // mit Feder knapp 1 m breit
      res.group.add(m);
    } catch (e) { /* ohne das Wahrzeichen weiter: die Insel selbst bleibt */ }
    return res;
  });
})();
