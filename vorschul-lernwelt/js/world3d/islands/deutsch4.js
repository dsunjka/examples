/* ==========================================================================
   js/world3d/islands/deutsch4.js – Sprach-Werkstatt (Klasse 4, Deutsch, violett)

   Wahrzeichen: eine große Lupe auf einem Holzfuß, die über ein aufgeschlagenes Buch mit Textzeilen wacht (eine Zeile ist rot unterstrichen:
   der Fehler, den der Fehlerfahnder findet). Daneben ein Detektiv-Häuschen, Buchstabenwürfel, ein Stift, Bäume und Blumen.
   Wenige Meshes (Bausatz-Material, zusammengeführt); die Lupe schwebt nicht und dreht sich nicht: es gibt keine Dauer-Bewegung außer dem Wind im Gras.
   ========================================================================== */
(function () {
  'use strict';
  const LT = window.LT;
  if (!LT || !LT.w3d) return;

  LT.w3d.register('island', 'deutsch4', (W, area) => {
    const T = W.THREE, kit = W.kit, geo = kit.geo, xf = kit.xf;
    const PI = Math.PI;
    const ACC = (area && area.color) || '#7048e8';
    const base = kit.islandBase({ seed: 204, radius: 6.1, grassRadius: 4.75, grass: '#a6dc9a', grassDark: '#86c87c', grassLight: '#c4eeb4', stones: 4 });
    const g = base.group;

    /* ---------------- Aufgeschlagenes Buch ---------------- */
    function book() {
      const P = new kit.Parts();
      P.add(xf(geo.roundBox(2.7, 0.16, 1.9, 0.05), [0, 0.08, 0]), ACC, { gloss: true });
      [-1, 1].forEach((s) => {
        P.add(xf(geo.roundBox(1.28, 0.2, 1.7, 0.05), [s * 0.66, 0.26, 0], [0, 0, s * -0.04]), '#fffaf0', { gloss: false, grad: [0.92, 1.04] });
        for (let i = 0; i < 6; i++) {
          const len = i === 5 ? 0.6 : 0.92 - (i % 3) * 0.08;
          P.add(xf(geo.roundBox(len, 0.025, 0.07, 0.01), [s * (0.66 + (0.92 - len) * -0.06 * s), 0.4, -0.62 + i * 0.25]), '#4a4e69');
        }
      });
      // der versteckte Fehler: eine rote Linie unter einem Wort
      P.add(xf(geo.roundBox(0.3, 0.03, 0.045, 0.01), [0.45, 0.405, 0.15]), '#ef4444', { gloss: true });
      P.add(xf(geo.roundBox(0.1, 0.22, 1.74, 0.03), [0, 0.22, 0]), '#5b3fb5', { gloss: true });
      const m = P.build();
      m.name = 'buch';
      return m;
    }
    base.place(book(), -1.9, 0.35, { rotY: 0.35, keep: 1.7 });

    /* ---------------- Lupe auf Holzfuß ---------------- */
    function lupe() {
      const P = new kit.Parts();
      const wood = '#8a5a2b', woodDark = '#5b3a1a';
      P.add(xf(geo.roundBox(1.5, 0.16, 0.9, 0.06), [0.35, 0.08, 0]), wood, { gloss: true });
      P.add(xf(geo.cyl(0.09, 0.09, 1.1, 8), [0.1, 0.7, 0]), woodDark, { gloss: true });
      P.add(xf(new T.TorusGeometry(0.85, 0.12, 10, 28), [0, 2.1, 0]), wood, { gloss: true });
      P.add(xf(new T.CylinderGeometry(0.78, 0.78, 0.05, 28), [0, 2.1, 0], [PI / 2, 0, 0]), '#d4ecff', { gloss: true });
      P.add(xf(new T.CylinderGeometry(0.4, 0.4, 0.06, 20), [-0.28, 2.3, 0.02], [PI / 2, 0, 0]), '#ffffff', { gloss: false });
      P.add(xf(geo.cyl(0.11, 0.13, 1.3, 8), [0.95, 1.2, 0], [0, 0, 0.72]), woodDark, { gloss: true });
      const m = P.build();
      m.name = 'lupe';
      return m;
    }
    base.place(lupe(), 0.65, -0.85, { rotY: -0.25, keep: 1.5 });

    /* ---------------- Detektiv-Häuschen ---------------- */
    base.place(kit.house({ wall: '#efe8ff', roof: ACC, door: '#f2a900', scale: 0.95, chimney: true, seed: 204 }), 2.55, -2.3, { rotY: -0.5, keep: 1.3 });

    /* ---------------- Buchstabenwürfel und Stift ---------------- */
    const cubes = new kit.Parts();
    [[0, 0, 0.5, '#ffd23f', 0.2], [0.6, 0.1, 0.42, '#ff8fb8', -0.3], [0.25, 0.55, 0.38, '#7bd8c0', 0.5]].forEach(([x, z, s, col, r], i) => {
      cubes.add(xf(geo.roundBox(s, s, s, 0.06), [x, s / 2 + (i === 2 ? 0.45 : 0), z], [0, r, 0]), col, { gloss: true });
      cubes.add(xf(geo.roundBox(s * 0.5, 0.02, s * 0.12, 0.01), [x, s + 0.011 + (i === 2 ? 0.45 : 0), z], [0, r, 0]), '#ffffff');
    });
    base.place(cubes.build(), -0.6, 2.35, { rotY: 0.3, keep: 0.9 });
    const pencil = new kit.Parts();
    pencil.add(xf(geo.cyl(0.07, 0.07, 1.3, 6), [0, 0.07, 0], [0, 0, PI / 2]), '#ffd23f', { gloss: true });
    pencil.add(xf(geo.cyl(0.0, 0.07, 0.22, 6), [-0.76, 0.07, 0], [0, 0, PI / 2]), '#f1d5b0');
    pencil.add(xf(geo.cyl(0.0, 0.025, 0.08, 6), [-0.88, 0.07, 0], [0, 0, PI / 2]), '#27304d');
    pencil.add(xf(geo.cyl(0.075, 0.075, 0.16, 6), [0.7, 0.07, 0], [0, 0, PI / 2]), '#ef7a8a');
    base.place(pencil.build(), 1.9, 1.85, { rotY: 0.5, keep: 0.8 });

    /* ---------------- Pflanzen ---------------- */
    base.place(kit.tree({ type: 'round', seed: 2041, color: '#6bbf6b' }), 3.7, 0.9, { keep: 0.8 });
    base.place(kit.tree({ type: 'pine', seed: 2042, scale: 0.85 }), -3.9, -1.2, { keep: 0.6 });
    base.place(kit.tree({ type: 'round', seed: 2043, scale: 0.8, color: '#8cc96a' }), -3.2, 2.5, { keep: 0.7 });
    base.place(kit.bush({ seed: 2044, size: 0.75, berries: '#ffd23f' }), 0.4, -3.4, { keep: 0.5 });
    base.place(kit.rock({ size: 0.45, seed: 2045 }), 3.3, 2.6, { keep: 0.3 });
    kit.grassTufts(base, 44, 204);
    kit.flowers(base, 14, ['#ffffff', '#ffd23f', '#b197fc', '#ff8fb8'], 204);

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
