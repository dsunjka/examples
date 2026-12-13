/* ==========================================================================
   js/world3d/islands/tueftler.js – Tüftler-Insel (Klasse 4, Code-Labor, blaugrün)

   Wahrzeichen: ein großer freundlicher Roboter aus Blechwürfeln mit Antenne, daneben ein Mini-Spielfeld des Code-Labors
   (Blöcke in drei Höhen, ein Weg zur Zielfahne, Kristalle), zwei langsam drehende Zahnräder, ein Laborhäuschen und ein Kristallhaufen.
   Wenige Meshes (Bausatz-Material, zusammengeführt), ruhige Bewegung (Zahnräder, Kristalle schweben).
   ========================================================================== */
(function () {
  'use strict';
  const LT = window.LT;
  if (!LT || !LT.w3d) return;

  LT.w3d.register('island', 'tueftler', (W, area) => {
    const T = W.THREE, kit = W.kit, geo = kit.geo, xf = kit.xf;
    const PI = Math.PI, TAU = PI * 2;
    const ACC = (area && area.color) || '#0b7285';
    const base = kit.islandBase({ seed: 117, radius: 6.1, grassRadius: 4.75, grass: '#86d9b8', grassDark: '#5cc0a0', grassLight: '#a8ecd0', stones: 4 });
    const g = base.group;

    /* ---------------- Roboter (Wahrzeichen) ---------------- */
    function robot() {
      const P = new kit.Parts();
      const body = '#9fb4d4', dark = '#4a6fa5', white = '#ffffff';
      P.add(xf(geo.roundBox(1.5, 1.5, 1.1, 0.14), [0, 1.35, 0]), body, { gloss: true, grad: [0.82, 1.08] });
      P.add(xf(geo.roundBox(1.55, 0.16, 1.15, 0.05), [0, 0.95, 0]), ACC, { gloss: true });
      P.add(xf(geo.roundBox(0.7, 0.5, 0.08, 0.04), [0, 1.55, 0.56]), '#e8f4ff', { gloss: true });
      [-0.18, 0, 0.18].forEach((x, i) => P.add(xf(new T.CylinderGeometry(0.05, 0.05, 0.05, 8), [x, 1.55 + (i % 2 ? 0.08 : -0.08), 0.6], [PI / 2, 0, 0]), i === 1 ? '#ff6b6b' : '#46c95a', { gloss: true }));
      // Kopf
      P.add(xf(geo.roundBox(1.15, 0.9, 1.0, 0.14), [0, 2.65, 0]), body, { gloss: true, grad: [0.84, 1.1] });
      P.add(xf(geo.roundBox(0.9, 0.42, 0.06, 0.05), [0, 2.65, 0.51]), white, { gloss: true });
      [-0.22, 0.22].forEach((x) => P.add(xf(new T.SphereGeometry(0.1, 10, 8), [x, 2.67, 0.55]), '#27304d', { gloss: true }));
      P.add(xf(geo.roundBox(0.3, 0.06, 0.04, 0.02), [0, 2.5, 0.54]), ACC);
      // Antenne
      P.add(xf(geo.cyl(0.035, 0.035, 0.55, 6), [0, 3.35, 0]), '#6b7390');
      P.add(xf(new T.SphereGeometry(0.14, 10, 8), [0, 3.7, 0]), '#ffd23f', { gloss: true });
      // Arme und Beine
      [-1, 1].forEach((s) => {
        P.add(xf(geo.roundBox(0.34, 1.0, 0.4, 0.08), [s * 1.0, 1.25, 0]), dark, { gloss: true });
        P.add(xf(geo.roundBox(0.38, 0.3, 0.44, 0.1), [s * 1.0, 0.7, 0]), body, { gloss: true });
        P.add(xf(geo.roundBox(0.46, 0.6, 0.5, 0.08), [s * 0.4, 0.3, 0]), dark, { gloss: true });
        P.add(xf(geo.roundBox(0.6, 0.18, 0.7, 0.07), [s * 0.4, 0.09, 0.08]), ACC, { gloss: true });
      });
      const m = P.build();
      m.name = 'roboter';
      return m;
    }
    base.place(robot(), -1.7, -1.7, { rotY: 0.55, keep: 1.4 });

    /* ---------------- Mini-Spielfeld ---------------- */
    function field() {
      const P = new kit.Parts();
      const rows = ['0 0 1 2', '0 . . 2', '0 0 . 1'];
      const S = 0.72;
      const heights = [[0, 0, 1, 2], [0, -1, -1, 2], [0, 0, -1, 1]];
      const path = [[0, 0], [1, 0], [2, 0], [3, 0], [3, 1], [3, 2]];
      heights.forEach((row, z) => row.forEach((h, x) => {
        if (h < 0) return;
        const isPath = path.some(([px, pz]) => px === x && pz === z);
        const top = 0.12 + h * 0.2;
        P.add(xf(geo.roundBox(S * 0.94, top, S * 0.94, 0.05), [(x - 1.5) * S, top / 2, (z - 1) * S]), isPath ? '#f6eaa6' : ['#b5e39a', '#d4efa0', '#ecdc8b'][Math.min(h, 2)], { gloss: false, grad: [0.86, 1.05] });
      }));
      // Kristall
      P.add(xf(new T.OctahedronGeometry(0.16, 0), [(1 - 1.5) * S, 0.12 + 0.2 + 0.3, (0 - 1) * S], [0, 0.4, 0], [1, 1.5, 1]), '#5ad6e8', { gloss: true });
      const m = P.build();
      m.name = 'spielfeld';
      return m;
    }
    const f = field();
    base.place(f, 1.55, 0.25, { rotY: -0.35, keep: 1.4, y: 0.15 });
    const flag = kit.flag('#e8590c', { height: 1.3 });
    base.place(flag, 2.95, 0.85, { rotY: -0.35, keep: 0.4 });

    /* ---------------- Zahnräder ---------------- */
    function gear(r, teeth, color) {
      const P = new kit.Parts();
      P.add(xf(geo.cyl(r, r, 0.16, 16), [0, 0, 0], [PI / 2, 0, 0]), color, { gloss: true });
      for (let i = 0; i < teeth; i++) {
        const a = (i / teeth) * TAU;
        P.add(xf(geo.roundBox(0.2, 0.16, 0.2, 0.03), [Math.cos(a) * (r + 0.07), Math.sin(a) * (r + 0.07), 0], [0, 0, a]), color, { gloss: true });
      }
      P.add(xf(geo.cyl(r * 0.35, r * 0.35, 0.2, 10), [0, 0, 0], [PI / 2, 0, 0]), '#e8f4ff', { gloss: true });
      return P.build();
    }
    const g1 = gear(0.55, 8, '#f2a900');
    base.place(g1, -3.1, 1.2, { y: 0.8, rotY: 0.3, keep: 0.8 });
    kit.spin(g1, { speed: 0.5, axis: 'z' });
    const g2 = gear(0.38, 6, ACC);
    base.place(g2, -2.35, 1.7, { y: 0.55, rotY: 0.3, keep: 0.6 });
    kit.spin(g2, { speed: -0.75, axis: 'z' });

    /* ---------------- Häuschen, Pflanzen, Kristalle ---------------- */
    base.place(kit.house({ wall: '#e3f4f6', roof: ACC, door: '#f2a900', scale: 0.92, chimney: false, seed: 117 }), 2.4, -2.55, { rotY: -0.5, keep: 1.3 });
    const cry = new kit.Parts();
    [[0, 0, 0.9, 0.1], [0.28, 0.12, 0.6, -0.2], [-0.25, 0.1, 0.5, 0.25]].forEach(([x, z, h, tilt]) => {
      cry.add(xf(new T.OctahedronGeometry(0.22, 0), [x, h * 0.55, z], [tilt, 0.3, tilt], [1, h * 2.3, 1]), '#5ad6e8', { gloss: true });
    });
    base.place(cry.build(), -0.2, 1.9, { keep: 0.6 });
    base.place(kit.tree({ type: 'round', seed: 1171, color: '#4fbf93' }), 3.7, -1.1, { keep: 0.8 });
    base.place(kit.tree({ type: 'pine', seed: 1172, scale: 0.85 }), -3.8, -0.8, { keep: 0.6 });
    base.place(kit.bush({ seed: 1173, size: 0.75, berries: '#ffd23f' }), 0.5, -3.3, { keep: 0.5 });
    base.place(kit.rock({ size: 0.45, seed: 1174 }), 3.2, 2.7, { keep: 0.3 });
    kit.grassTufts(base, 44, 117);
    kit.flowers(base, 12, ['#ffffff', '#ffd23f', '#5ad6e8', '#ff8fb8'], 117);

    kit.merge(g);
    kit.batchDynamic(g);

    return {
      group: g,
      anchors: {
        label: new T.Vector3(0, 6.0, -1.2),
        focus: new T.Vector3(0, 1.5, -0.2),
      },
    };
  });
})();
