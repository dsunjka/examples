/* ==========================================================================
   js/world3d/islands/englisch.js – English Corner (Klasse 4, Englisch, rot)

   Wahrzeichen: eine rote Telefonzelle (Fenstergitter, helles Dach) und ein Uhrturm mit Zifferblatt (zeigt drei Uhr), daneben ein roter Briefkasten,
   drei Buchstabenwürfel „ABC“, eine Bank, eine Laterne und ein paar Büsche. Alles eigene Formen aus dem Bausatz (keine Marken, keine Schilder mit Text),
   wenige Meshes (zusammengeführt), keine Bewegung außer dem Standard der Insel.
   ========================================================================== */
(function () {
  'use strict';
  const LT = window.LT;
  if (!LT || !LT.w3d) return;

  LT.w3d.register('island', 'englisch4', (W, area) => {
    const T = W.THREE, kit = W.kit, geo = kit.geo, xf = kit.xf;
    const PI = Math.PI;
    const ACC = (area && area.color) || '#b3262e';
    const base = kit.islandBase({ seed: 141, radius: 6.1, grassRadius: 4.75, grass: '#9bd98a', grassDark: '#78c26e', grassLight: '#b9eaa4', stones: 4 });
    const g = base.group;

    /* ---------------- Telefonzelle ---------------- */
    function phoneBox() {
      const P = new kit.Parts();
      const red = '#d62d3a', dark = '#9c1d28', glass = '#cfe9f5';
      P.add(xf(geo.roundBox(1.25, 0.16, 1.25, 0.04), [0, 0.08, 0]), '#8d8d99', { gloss: false });
      // vier Pfosten
      [[-0.55, -0.55], [0.55, -0.55], [-0.55, 0.55], [0.55, 0.55]].forEach(([x, z]) => P.add(xf(geo.roundBox(0.14, 2.2, 0.14, 0.03), [x, 1.26, z]), red, { gloss: true, grad: [0.85, 1.08] }));
      // Wand hinten und seitlich, Fensterflächen davor
      P.add(xf(geo.roundBox(1.0, 2.0, 0.07, 0.02), [0, 1.26, -0.55]), red, { gloss: true });
      [-1, 1].forEach((s) => P.add(xf(geo.roundBox(0.07, 2.0, 1.0, 0.02), [s * 0.55, 1.26, 0]), red, { gloss: true }));
      // Glasfelder mit Sprossen (vorn und seitlich)
      for (let r = 0; r < 3; r++) {
        const y = 0.72 + r * 0.62;
        P.add(xf(geo.roundBox(0.84, 0.46, 0.04, 0.01), [0, y + 0.3, 0.57]), glass, { gloss: true });
        [-1, 1].forEach((s) => P.add(xf(geo.roundBox(0.04, 0.46, 0.84, 0.01), [s * 0.57, y + 0.3, 0]), glass, { gloss: true }));
      }
      P.add(xf(geo.roundBox(0.08, 2.0, 0.07, 0.015), [0, 1.26, 0.58]), red);
      P.add(xf(geo.roundBox(0.84, 0.07, 0.06, 0.015), [0, 1.6, 0.58]), red);
      // Dach, Aufsatz und helle Krone
      P.add(xf(geo.roundBox(1.4, 0.16, 1.4, 0.05), [0, 2.44, 0]), dark, { gloss: true });
      P.add(xf(geo.roundBox(1.1, 0.14, 1.1, 0.05), [0, 2.58, 0]), red, { gloss: true });
      P.add(xf(geo.roundBox(0.8, 0.12, 0.8, 0.05), [0, 2.7, 0]), dark, { gloss: true });
      P.add(xf(geo.roundBox(0.52, 0.2, 0.04, 0.02), [0, 2.34, 0.62]), '#fff6d8', { gloss: true });
      const m = P.build();
      m.name = 'telefonzelle';
      return m;
    }
    const pb = phoneBox(); pb.userData.noMerge = true; // bleibt als eigenes, benanntes Netz stehen (Grundflächentest)
    base.place(pb, -2.2, -1.6, { rotY: 0.55, keep: 1.2 });

    /* ---------------- Uhrturm ---------------- */
    function tower() {
      const P = new kit.Parts();
      const stone = '#e7d3a6', stoneDark = '#cdb581', roof = '#5b7f95';
      P.add(xf(geo.roundBox(1.5, 0.5, 1.5, 0.06), [0, 0.25, 0]), stoneDark, { grad: [0.85, 1.05] });
      P.add(xf(geo.roundBox(1.15, 3.3, 1.15, 0.06), [0, 2.0, 0]), stone, { grad: [0.84, 1.08] });
      for (let i = 0; i < 4; i++) P.add(xf(geo.roundBox(0.34, 0.5, 0.05, 0.02), [i < 2 ? (i ? 0.25 : -0.25) : 0, 1.4, i < 2 ? 0.6 : 0]), '#6b5a3a');
      P.add(xf(geo.roundBox(1.4, 0.2, 1.4, 0.05), [0, 3.75, 0]), stoneDark, { gloss: false });
      // Uhrkasten und vier Zifferblätter
      P.add(xf(geo.roundBox(1.3, 1.3, 1.3, 0.08), [0, 4.5, 0]), stone, { grad: [0.86, 1.08] });
      for (let i = 0; i < 4; i++) {
        const a = i * PI / 2;
        const dx = Math.sin(a), dz = Math.cos(a);
        P.add(xf(new T.CylinderGeometry(0.52, 0.52, 0.06, 24), [dx * 0.66, 4.5, dz * 0.66], [PI / 2, 0, -a + 0]), '#fffaf0', { gloss: false });
        P.add(xf(new T.TorusGeometry(0.52, 0.045, 8, 24), [dx * 0.67, 4.5, dz * 0.67], [0, a, 0]), '#caa33a', { gloss: true });
        // Zeiger: 3 Uhr (großer Zeiger oben, kleiner nach rechts)
        const sx = (px, py, pz) => [dx * (0.7 + pz) + dz * px, 4.5 + py, dz * (0.7 + pz) - dx * px];
        P.add(xf(geo.roundBox(0.05, 0.4, 0.03, 0.01), sx(0, 0.18, 0), [0, a, 0]), '#27304d');
        P.add(xf(geo.roundBox(0.3, 0.06, 0.03, 0.01), sx(0.13, 0, 0.01), [0, a, 0]), '#27304d');
        [0, 1, 2, 3].forEach((k) => {
          const b = k * PI / 2;
          P.add(xf(geo.roundBox(0.05, 0.05, 0.03, 0.01), sx(Math.sin(b) * 0.42, Math.cos(b) * 0.42, 0), [0, a, 0]), '#27304d');
        });
      }
      // Dach und Spitze
      P.add(xf(new T.ConeGeometry(1.0, 1.4, 4), [0, 5.85, 0], [0, PI / 4, 0]), roof, { gloss: true, grad: [0.86, 1.1] });
      P.add(xf(geo.cyl(0.03, 0.03, 0.5, 6), [0, 6.8, 0]), '#6b7390');
      P.add(xf(new T.SphereGeometry(0.1, 8, 6), [0, 7.1, 0]), '#ffd23f', { gloss: true });
      const m = P.build();
      m.name = 'uhrturm';
      return m;
    }
    const tw = tower(); tw.userData.noMerge = true;
    base.place(tw, 1.9, -2.1, { rotY: -0.4, keep: 1.4 });

    /* ---------------- Briefkasten ---------------- */
    function postbox() {
      const P = new kit.Parts();
      P.add(xf(geo.cyl(0.36, 0.4, 1.0, 14), [0, 0.5, 0]), '#d62d3a', { gloss: true, grad: [0.84, 1.08] });
      P.add(xf(new T.SphereGeometry(0.37, 14, 8, 0, PI * 2, 0, PI / 2), [0, 1.0, 0]), '#d62d3a', { gloss: true });
      P.add(xf(geo.cyl(0.41, 0.41, 0.07, 14), [0, 0.04, 0]), '#27304d');
      P.add(xf(geo.cyl(0.405, 0.405, 0.09, 14), [0, 0.86, 0]), '#9c1d28');
      P.add(xf(geo.roundBox(0.42, 0.07, 0.05, 0.02), [0, 0.68, 0.38]), '#27304d');
      const m = P.build();
      m.name = 'briefkasten';
      return m;
    }
    const px = postbox(); px.userData.noMerge = true;
    base.place(px, -0.3, 1.2, { rotY: 0.3, keep: 0.7 });

    /* ---------------- Buchstabenwürfel ---------------- */
    base.place(kit.block('A', '#f2a900', 0.7), 2.5, 1.5, { rotY: 0.3, keep: 0.6 });
    base.place(kit.block('B', '#d62d3a', 0.7), 3.25, 1.9, { rotY: -0.35, keep: 0.6 });
    base.place(kit.block('C', '#2f9e44', 0.7), 2.85, 2.55, { rotY: 0.6, keep: 0.6 });

    /* ---------------- Bank, Laterne, Pflanzen ---------------- */
    base.place(kit.bench({ color: '#8a5a2b' }), 0.3, -2.9, { rotY: PI, keep: 0.8 });
    base.place(kit.lamp({ height: 2.0 }), -3.3, 0.8, { keep: 0.4 });
    base.place(kit.tree({ type: 'round', seed: 1411, color: '#5bbf7a' }), 3.9, -0.4, { keep: 0.8 });
    base.place(kit.tree({ type: 'round', seed: 1412, scale: 0.85 }), -3.9, -1.2, { keep: 0.7 });
    base.place(kit.bush({ seed: 1413, size: 0.8, berries: '#ff8fb8' }), -1.8, 2.3, { keep: 0.5 });
    base.place(kit.bush({ seed: 1414, size: 0.7 }), 1.3, 2.9, { keep: 0.5 });
    base.place(kit.rock({ size: 0.45, seed: 1415 }), 3.4, -3.0, { keep: 0.3 });
    kit.grassTufts(base, 44, 141);
    kit.flowers(base, 14, ['#ffffff', '#ffd23f', '#ff8fb8', '#d62d3a'], 141);

    kit.merge(g);
    kit.batchDynamic(g);

    return {
      group: g,
      anchors: {
        label: new T.Vector3(0, 6.3, -1.4),
        focus: new T.Vector3(0, 1.6, -0.5),
      },
    };
  });
})();
