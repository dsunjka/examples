/* ==========================================================================
   js/world3d/islands/sach4.js – Forscher-Insel (Klasse 4, Forscher-Labor, grün)

   Wahrzeichen: ein großer Hufeisenmagnet (rot und blau, weiße Spitzen), daneben eine Batterie mit Glühlampe, eine Wetterstation (Windfahne,
   Regenmesser, Wolke) und ein Globus mit geneigter Achse. Wenige Meshes (Bausatz-Material, zusammengeführt), keine Bewegung, kein Blinken.
   ========================================================================== */
(function () {
  'use strict';
  const LT = window.LT;
  if (!LT || !LT.w3d) return;

  LT.w3d.register('island', 'sach4', (W, area) => {
    const T = W.THREE, kit = W.kit, geo = kit.geo, xf = kit.xf;
    const PI = Math.PI;
    const ACC = (area && area.color) || '#2f9e44';
    const base = kit.islandBase({ seed: 204, radius: 6.1, grassRadius: 4.75, grass: '#8fd694', grassDark: '#62bf72', grassLight: '#b4eab8', stones: 4 });
    const g = base.group;

    /* ---------------- Hufeisenmagnet (Wahrzeichen) ---------------- */
    function magnet() {
      const P = new kit.Parts();
      const R = 0.85, cy = 1.05, tube = 0.2;
      P.add(xf(new T.TorusGeometry(R, tube, 8, 12, PI / 2), [0, cy, 0], [0, 0, PI]), '#e03131', { gloss: true });
      P.add(xf(new T.TorusGeometry(R, tube, 8, 12, PI / 2), [0, cy, 0], [0, 0, (3 * PI) / 2]), '#1c7ed6', { gloss: true });
      P.add(xf(geo.roundBox(0.4, 1.0, 0.4, 0.06), [-R, cy + 0.5, 0]), '#e03131', { gloss: true });
      P.add(xf(geo.roundBox(0.4, 1.0, 0.4, 0.06), [R, cy + 0.5, 0]), '#1c7ed6', { gloss: true });
      P.add(xf(geo.roundBox(0.44, 0.24, 0.44, 0.05), [-R, cy + 1.08, 0]), '#f1f3f5', { gloss: true });
      P.add(xf(geo.roundBox(0.44, 0.24, 0.44, 0.05), [R, cy + 1.08, 0]), '#f1f3f5', { gloss: true });
      const m = P.build();
      m.name = 'magnet';
      return m;
    }
    base.place(magnet(), -1.6, -1.5, { rotY: 0.5, keep: 1.3 });

    /* ---------------- Batterie mit Lampe ---------------- */
    function batterie() {
      const P = new kit.Parts();
      P.add(xf(geo.cyl(0.38, 0.38, 0.95, 14), [0, 0.5, 0]), '#f59f00', { gloss: true });
      P.add(xf(geo.cyl(0.38, 0.38, 0.28, 14), [0, 0.88, 0]), '#e8590c', { gloss: true });
      P.add(xf(geo.cyl(0.14, 0.14, 0.12, 10), [0, 1.08, 0]), '#adb5bd', { gloss: true });
      // Glühlampe daneben auf einem Sockel
      P.add(xf(geo.cyl(0.26, 0.3, 0.2, 10), [1.05, 0.1, 0.1]), '#868e96', { gloss: true });
      P.add(xf(geo.cyl(0.14, 0.2, 0.22, 10), [1.05, 0.3, 0.1]), '#adb5bd', { gloss: true });
      P.add(xf(new T.SphereGeometry(0.34, 14, 10), [1.05, 0.68, 0.1]), '#ffe066', { gloss: true });
      // Kabel (zwei flache Stücke am Boden)
      P.add(xf(geo.roundBox(0.7, 0.05, 0.05, 0.02), [0.52, 0.04, 0.32]), '#2b2d42');
      const m = P.build();
      m.name = 'batterie';
      return m;
    }
    base.place(batterie(), 1.7, -1.9, { rotY: -0.5, keep: 1.0 });

    /* ---------------- Wetterstation ---------------- */
    function wetter() {
      const P = new kit.Parts();
      P.add(xf(geo.cyl(0.05, 0.05, 2.0, 6), [0, 1.0, 0]), '#6b7390');
      P.add(xf(geo.roundBox(0.9, 0.16, 0.06, 0.03), [0, 2.05, 0]), '#e8590c', { gloss: true });
      P.add(xf(new T.ConeGeometry(0.16, 0.34, 8), [0.55, 2.05, 0], [0, 0, -PI / 2]), '#e03131', { gloss: true });
      P.add(xf(geo.roundBox(0.3, 0.3, 0.06, 0.03), [-0.5, 2.05, 0]), '#ffa94d', { gloss: true });
      // Regenmesser
      P.add(xf(geo.cyl(0.2, 0.2, 0.55, 10), [0.8, 0.28, 0.3]), '#a5d8ff', { gloss: true });
      P.add(xf(geo.cyl(0.22, 0.22, 0.06, 10), [0.8, 0.58, 0.3]), '#74c0fc', { gloss: true });
      // Wolke
      [[0, 2.95, 0, 0.34], [0.34, 2.85, 0.02, 0.27], [-0.34, 2.85, -0.02, 0.27]].forEach(([x, y, z, r]) => P.add(xf(new T.SphereGeometry(r, 10, 8), [x, y, z]), '#f1f3f5', { gloss: true }));
      const m = P.build();
      m.name = 'wetterstation';
      return m;
    }
    base.place(wetter(), 2.7, 1.0, { rotY: -0.3, keep: 1.2 });

    /* ---------------- Globus mit geneigter Achse ---------------- */
    function globus() {
      const P = new kit.Parts();
      P.add(xf(geo.cyl(0.5, 0.6, 0.14, 14), [0, 0.07, 0]), '#8a5a2b', { gloss: true });
      P.add(xf(geo.cyl(0.06, 0.06, 0.5, 6), [0, 0.38, 0]), '#8a5a2b');
      const tilt = (23.4 * PI) / 180;
      P.add(xf(new T.SphereGeometry(0.55, 16, 12), [0, 1.05, 0]), '#4dabf7', { gloss: true });
      [[0.2, 1.25, 0.45, 0.2], [-0.3, 0.9, 0.4, 0.17], [0.3, 0.85, -0.4, 0.16]].forEach(([x, y, z, r]) => P.add(xf(new T.SphereGeometry(r, 8, 6), [x, y, z], [0, 0, 0], [1, 0.75, 1]), '#69db7c'));
      P.add(xf(geo.cyl(0.03, 0.03, 1.5, 6), [0, 1.05, 0], [0, 0, -tilt]), '#c92a2a');
      const m = P.build();
      m.name = 'globus';
      return m;
    }
    base.place(globus(), -2.9, 1.4, { rotY: 0.4, keep: 0.9 });

    /* ---------------- Häuschen, Pflanzen ---------------- */
    base.place(kit.house({ wall: '#e9f7ea', roof: ACC, door: '#f2a900', scale: 0.92, chimney: false, seed: 204 }), 0.6, -3.0, { rotY: -0.2, keep: 1.3 });
    base.place(kit.tree({ type: 'round', seed: 2041, color: '#4fbf6a' }), 3.8, -0.4, { keep: 0.8 });
    base.place(kit.tree({ type: 'pine', seed: 2042, scale: 0.85 }), -3.9, -0.4, { keep: 0.6 });
    base.place(kit.bush({ seed: 2043, size: 0.75, berries: '#ffd23f' }), -0.4, 2.3, { keep: 0.5 });
    base.place(kit.rock({ size: 0.45, seed: 2044 }), 0.9, 3.1, { keep: 0.3 });
    kit.grassTufts(base, 44, 204);
    kit.flowers(base, 12, ['#ffffff', '#ffd23f', '#ff8fb8', '#74c0fc'], 204);

    kit.merge(g);
    kit.batchDynamic(g);

    return {
      group: g,
      anchors: {
        label: new T.Vector3(0, 6.0, -1.0),
        focus: new T.Vector3(0, 1.5, -0.2),
      },
    };
  });
})();
