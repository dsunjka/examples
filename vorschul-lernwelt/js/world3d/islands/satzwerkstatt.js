/* ==========================================================================
   js/world3d/islands/satzwerkstatt.js – ergänzt die Sprach-Werkstatt (deutsch4) um die Werkbank der „Satz-Werkstatt“

   Die Insel selbst baut js/world3d/islands/deutsch4.js (Buch, Lupe, Detektiv-Häuschen …), die Zeitmaschine kommt aus zeitmaschine.js. Diese Datei lädt danach
   und hängt ein einziges, ruhiges Wahrzeichen dazu: eine kleine Werkbank mit vier bunten Satz-Bausteinen in einer Reihe (blau, rot, grün, gelb – die Farben
   der Satzglieder im Spiel). Ein Mesh, keine Bewegung, kein Blinken. Gleiches Muster wie zeitmaschine.js: den vorhandenen Bauer holen, erweitern, neu anmelden.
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
      const kit = W.kit, geo = kit.geo, xf = kit.xf;
      const P = new kit.Parts();
      // Tischplatte und vier Beine
      P.add(xf(geo.roundBox(1.5, 0.12, 0.7, 0.04), [0, 0.58, 0]), '#c8955a', { gloss: true });
      [[-0.62, -0.25], [0.62, -0.25], [-0.62, 0.25], [0.62, 0.25]].forEach(([x, z]) => P.add(xf(geo.roundBox(0.12, 0.54, 0.12, 0.03), [x, 0.27, z]), '#8a5a2b'));
      // vier Bausteine mit je zwei Noppen: Subjekt, Prädikat, Dativobjekt, Akkusativobjekt
      const bricks = [['#3b82f6', 0.42], ['#e05252', 0.34], ['#22a559', 0.42], ['#f2b705', 0.34]];
      let x = -0.62;
      bricks.forEach(([col, w]) => {
        const cx = x + w / 2;
        P.add(xf(geo.roundBox(w, 0.22, 0.3, 0.04), [cx, 0.75, 0]), col, { gloss: true });
        [-0.1, 0.1].forEach((dx) => P.add(xf(geo.cyl(0.05, 0.05, 0.06, 8), [cx + dx * (w / 0.34) * 0.8, 0.89, 0]), col, { gloss: true }));
        x += w + 0.06;
      });
      const m = P.build();
      m.name = 'satzwerkstatt';
      const gy = res.group.userData && typeof res.group.userData.groundAt === 'function' ? res.group.userData.groundAt(1.0, 3.4) : 1;
      m.position.set(1.0, Number.isFinite(gy) ? gy : 1, 3.4);
      m.rotation.y = -0.35; // die Bausteinreihe schaut zur Mitte der Insel
      res.group.add(m);
    } catch (e) { /* ohne Werkbank weiter: die Insel selbst bleibt */ }
    return res;
  });
})();
