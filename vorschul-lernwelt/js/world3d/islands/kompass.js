/* ==========================================================================
   js/world3d/islands/kompass.js – ergänzt die Sprach-Werkstatt (deutsch4) um den Kompass der „Lese-Expedition“

   Lädt nach deutsch4.js, zeitmaschine.js, satzwerkstatt.js und leselampe.js und stellt ein einziges, ruhiges Wahrzeichen dazu: einen Steinsockel mit schräg
   liegendem Messing-Kompass (Zifferblatt, rot-weiße Nadel). Ein Mesh, keine Bewegung. Gleiches Muster wie leselampe.js.
   ========================================================================== */
(function () {
  'use strict';
  const LT = window.LT;
  if (!LT || !LT.w3d) return;
  const SPOT = [0.95, 0.85]; // freier Platz auf der Insel (gemessen, siehe tests/suites/expedition.js „welt“)
  const prev = LT.w3d.builder && LT.w3d.builder('island', 'deutsch4');
  LT.w3d.register('island', 'deutsch4', (W, area) => {
    const res = prev ? prev(W, area) : null;
    if (!res || !res.group || !W.kit || !W.THREE) return res;
    try {
      const kit = W.kit, geo = kit.geo, xf = kit.xf;
      const P = new kit.Parts();
      const T = 0.5; // Neigung zum Betrachter
      // Teile des Kompasses liegen in einer Ebene, um T nach vorn gekippt
      const teil = (g, x, y, z, ry) => { const m = new W.THREE.Matrix4().makeRotationX(T); const n = new W.THREE.Matrix4().makeRotationY(ry || 0); n.setPosition(x, y, z); m.multiply(n); m.setPosition(new W.THREE.Vector3(x, y, z).applyAxisAngle(new W.THREE.Vector3(1, 0, 0), T).add(new W.THREE.Vector3(0, 0.62, 0))); return g.clone().applyMatrix4(m); };
      P.add(xf(geo.cyl(0.26, 0.34, 0.5, 8), [0, 0.25, 0]), '#a8a29e');
      P.add(teil(geo.cyl(0.4, 0.4, 0.1, 20), 0, 0, 0), '#c98f1e', { gloss: true });
      P.add(teil(geo.cyl(0.33, 0.33, 0.02, 20), 0, 0.06, 0), '#fffdf6');
      P.add(teil(geo.roundBox(0.075, 0.03, 0.26, 0.01), 0.055, 0.085, -0.115, -0.45), '#e05252', { gloss: true });
      P.add(teil(geo.roundBox(0.075, 0.03, 0.26, 0.01), -0.055, 0.085, 0.115, -0.45), '#3b4a6b', { gloss: true });
      P.add(teil(geo.cyl(0.045, 0.045, 0.05, 10), 0, 0.09, 0), '#c98f1e', { gloss: true });
      const m = P.build();
      m.name = 'kompass';
      const gy = res.group.userData && typeof res.group.userData.groundAt === 'function' ? res.group.userData.groundAt(SPOT[0], SPOT[1]) : 1;
      m.position.set(SPOT[0], Number.isFinite(gy) ? gy : 1, SPOT[1]);
      res.group.add(m);
    } catch (e) { /* ohne Kompass weiter: die Insel selbst bleibt */ }
    return res;
  });
})();
