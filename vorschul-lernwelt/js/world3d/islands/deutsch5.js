/* ==========================================================================
   js/world3d/islands/deutsch5.js – Deutsch-Bibliothek (Klasse 5, weinrot)

   Wahrzeichen: ein heller Säulenbau mit breiter Treppe, Giebel (goldenes offenes Buch) und weinroter Kuppel. Davor eine riesige
   Schreibfeder im Tintenfass, ein Bücherstapel und drei Würfel mit Satzzeichen; ein Weg führt zur Treppe. Drei aufgeschlagene Bücher
   ziehen wie Vögel ganz ruhig ihre Kreise um die Kuppel (ein Mesh, kein Blinken; bei „reduzierte Bewegung“ fast still).
   ========================================================================== */
(function () {
  'use strict';
  const LT = window.LT;
  if (!LT || !LT.w3d) return;

  LT.w3d.register('island', 'deutsch5', (W, area) => {
    const T = W.THREE, kit = W.kit, geo = kit.geo, xf = kit.xf;
    const PI = Math.PI;
    const ACC = (area && area.color) || '#a61e4d';
    const STEIN = '#fbf3e4', STEIN2 = '#ecdcc2', GOLD = '#f2b632', SEITE = '#fffaf0';
    const base = kit.islandBase({ seed: 305, radius: 6.1, grassRadius: 4.8, grass: '#9ad07a', grassDark: '#78b45e', grassLight: '#c2e69a', stones: 4 });
    const g = base.group;

    /* ---------------- Bibliothek ---------------- */
    function bibliothek() {
      const P = new kit.Parts();
      // Treppe und Sockel
      [[4.5, 0.2, 3.5, 0.1], [4.1, 0.2, 3.1, 0.3]].forEach(([w, h, d, y]) => P.add(xf(geo.roundBox(w, h, d, 0.04), [0, y, 0]), STEIN2, { grad: [0.85, 1.02] }));
      [[2.2, 0.13, 2.05], [2.0, 0.33, 1.78]].forEach(([w, y, z]) => P.add(xf(geo.roundBox(w, 0.14, 0.42, 0.03), [0, y, z]), STEIN, { grad: [0.9, 1.04] }));
      // Halle mit Fenstern und Tor
      P.add(xf(geo.roundBox(3.3, 1.7, 2.1, 0.06), [0, 1.25, -0.3]), STEIN, { grad: [0.86, 1.04] });
      P.add(xf(geo.roundBox(0.74, 1.12, 0.12, 0.05), [0, 0.96, 0.78]), ACC, { gloss: true });
      P.add(xf(geo.box(0.04, 1.04, 0.14), [0, 0.95, 0.79]), GOLD, { gloss: true });
      const fenster = (x, z, ry) => {
        P.add(xf(geo.roundBox(0.5, 0.92, 0.08, 0.04), [x, 1.3, z], [0, ry, 0]), '#ffffff');
        P.addRaw(kit.paint(xf(geo.box(0.36, 0.78, 0.1), [x, 1.3, z], [0, ry, 0]), '#ffffff', { grad: [1, 1] }), 'window');
      };
      [-1.05, 1.05].forEach((x) => fenster(x, 0.76, 0));
      [-0.85, 0.2].forEach((z) => [-1.66, 1.66].forEach((x) => fenster(x, z, PI / 2)));
      // Säulen mit Fuß und Kopf
      [-1.62, -0.7, 0.7, 1.62].forEach((x) => {
        P.add(xf(geo.cyl(0.14, 0.17, 1.5, 10), [x, 1.2, 1.25]), '#ffffff', { grad: [0.86, 1.04] });
        [0.46, 1.98].forEach((y) => P.add(xf(geo.roundBox(0.44, 0.12, 0.44, 0.03), [x, y, 1.25]), STEIN2));
      });
      // Gebälk und Giebel mit goldenem Buch
      P.add(xf(geo.roundBox(4.0, 0.26, 3.0, 0.05), [0, 2.16, 0.05]), STEIN2, { grad: [0.9, 1.04] });
      const drei = new T.Shape();
      drei.moveTo(-1.95, 0); drei.lineTo(1.95, 0); drei.lineTo(0, 0.92); drei.lineTo(-1.95, 0);
      P.add(xf(new T.ExtrudeGeometry(drei, { depth: 0.5, bevelEnabled: false }), [0, 2.28, 0.98]), STEIN, { grad: [0.92, 1.03] });
      const schraege = Math.atan2(0.92, 1.95);
      [-1, 1].forEach((s) => P.add(xf(geo.roundBox(2.3, 0.13, 0.66, 0.03), [s * 1.0, 2.8, 1.23], [0, 0, -s * schraege]), ACC, { gloss: true }));
      [-1, 1].forEach((s) => P.add(xf(geo.roundBox(0.4, 0.34, 0.07, 0.03), [s * 0.2, 2.62, 1.51], [0, s * -0.22, s * 0.1]), GOLD, { gloss: true }));
      // Kuppel auf rundem Unterbau
      P.add(xf(geo.cyl(1.2, 1.25, 0.62, 16), [0, 2.6, -0.45]), STEIN, { grad: [0.88, 1.03] });
      for (let i = 0; i < 8; i++) { const a = (i / 8) * PI * 2 + PI / 8; P.addRaw(kit.paint(xf(geo.box(0.26, 0.34, 0.1), [Math.sin(a) * 1.2, 2.64, -0.45 + Math.cos(a) * 1.2], [0, a, 0]), '#ffffff', { grad: [1, 1] }), 'window'); }
      P.add(xf(new T.TorusGeometry(1.24, 0.08, 6, 20), [0, 2.93, -0.45], [PI / 2, 0, 0]), GOLD, { gloss: true });
      P.add(xf(new T.SphereGeometry(1.2, 18, 9, 0, PI * 2, 0, PI / 2), [0, 2.93, -0.45], [0, 0, 0], [1, 0.95, 1]), ACC, { gloss: true, grad: [0.86, 1.25] });
      P.add(xf(geo.cyl(0.2, 0.24, 0.26, 8), [0, 4.14, -0.45]), STEIN);
      P.add(xf(new T.SphereGeometry(0.2, 10, 8), [0, 4.36, -0.45]), GOLD, { gloss: true });
      const m = P.build();
      m.name = 'bibliothek';
      return m;
    }
    base.place(bibliothek(), 0, -1.35, { keep: 2.7 });

    /* ---------------- Schreibfeder im Tintenfass ---------------- */
    function feder() {
      const P = new kit.Parts();
      const TINTE = '#2c3270';
      P.add(xf(geo.cyl(0.62, 0.74, 0.66, 14), [0, 0.33, 0]), TINTE, { gloss: true, grad: [0.85, 1.3] });
      P.add(xf(geo.cyl(0.36, 0.55, 0.24, 14), [0, 0.76, 0]), '#4650a0', { gloss: true });
      P.add(xf(geo.cyl(0.42, 0.42, 0.1, 14), [0, 0.92, 0]), GOLD, { gloss: true });
      // Fahne: ein flaches, geschwungenes Blatt mit Einschnitten, dazu der helle Kiel
      const s = new T.Shape();
      s.moveTo(0, 0);
      s.bezierCurveTo(-0.5, 0.35, -0.62, 1.2, -0.42, 1.75);
      s.lineTo(-0.3, 1.62); s.lineTo(-0.36, 2.02);
      s.bezierCurveTo(-0.28, 2.4, -0.08, 2.75, 0.26, 2.95);
      s.bezierCurveTo(0.4, 2.5, 0.5, 2.0, 0.44, 1.5);
      s.lineTo(0.3, 1.56); s.lineTo(0.42, 1.24);
      s.bezierCurveTo(0.4, 0.7, 0.24, 0.3, 0, 0);
      const fahne = new T.ExtrudeGeometry(s, { depth: 0.09, bevelEnabled: false, curveSegments: 5 });
      P.add(xf(fahne, [0.06, 1.2, -0.045], [0, 0, -0.3]), '#e64980', { gloss: true, grad: [0.86, 1.18] });
      P.add(xf(geo.cyl(0.02, 0.05, 3.1, 6), [0.42, 2.38, 0], [0, 0, -0.35]), SEITE);
      P.add(xf(geo.cyl(0.05, 0.04, 0.9, 6), [-0.08, 1.05, 0], [0, 0, -0.3]), SEITE);
      const m = P.build();
      m.name = 'schreibfeder';
      return m;
    }
    base.place(feder(), -3.15, 1.45, { rotY: 0.3, keep: 1.1 });

    /* ---------------- Bücherstapel ---------------- */
    const stapel = new kit.Parts();
    [[1.5, 0.3, 1.1, '#1c7ed6', 0.1], [1.35, 0.26, 1.0, '#f2a900', -0.14], [1.2, 0.3, 0.92, '#2b8a3e', 0.22]].reduce((y, [w, h, d, f, r]) => {
      stapel.add(xf(geo.roundBox(w, h, d, 0.05), [0, y + h / 2, 0], [0, r, 0]), f, { gloss: true });
      stapel.add(xf(geo.box(w - 0.1, h * 0.62, d + 0.03), [0.07 * Math.cos(r), y + h / 2, -0.07 * Math.sin(r)], [0, r, 0]), SEITE);
      return y + h;
    }, 0);
    [-1, 1].forEach((s) => { // obenauf ein offenes Buch
      stapel.add(xf(geo.roundBox(0.56, 0.06, 0.78, 0.02), [s * 0.26, 0.98, 0], [0, 0, s * 0.2]), ACC, { gloss: true });
      stapel.add(xf(geo.roundBox(0.5, 0.07, 0.7, 0.02), [s * 0.25, 1.03, 0], [0, 0, s * 0.2]), SEITE);
      for (let i = 0; i < 4; i++) stapel.add(xf(geo.box(0.34, 0.015, 0.045), [s * 0.25, 1.075, -0.22 + i * 0.15], [0, 0, s * 0.2]), '#6b6f8d');
    });
    const buecher = stapel.build();
    buecher.name = 'buecherstapel';
    base.place(buecher, 3.05, 1.5, { rotY: -0.35, keep: 1.0 });

    /* ---------------- Satzzeichen, Weg, Pflanzen ---------------- */
    base.place(kit.block('?', '#4c6ef5', 0.72), -1.5, 3.0, { rotY: 0.3, keep: 0.5 });
    base.place(kit.block('!', '#f59f00', 0.62), 1.35, 3.15, { rotY: -0.25, keep: 0.45 });
    base.place(kit.block(',', '#0ca678', 0.56), 2.15, 2.75, { rotY: -0.5, keep: 0.4 });
    kit.path(base, [[0, 4.3], [0.15, 3.2], [-0.05, 2.0], [0, 1.0]], { width: 0.9, color: '#e8d3ae', seed: 305 });
    base.place(kit.tree({ type: 'pine', seed: 3051, scale: 1.05 }), -3.25, -1.0, { keep: 0.6 });
    base.place(kit.tree({ type: 'pine', seed: 3052, scale: 1.05 }), 3.25, -1.0, { keep: 0.6 });
    base.place(kit.tree({ type: 'blossom', seed: 3053, scale: 0.8 }), -2.9, -3.0, { keep: 0.7 });
    base.place(kit.tree({ type: 'round', seed: 3054, scale: 0.8, color: '#e8a13a' }), 2.9, -3.05, { keep: 0.7 });
    base.place(kit.bush({ seed: 3055, size: 0.6, berries: '#ff6b8a' }), 4.0, 0.35, { keep: 0.4 });
    kit.grassTufts(base, 40, 305);
    kit.flowers(base, 14, ['#ffffff', '#ff8fb8', '#ffd23f'], 305);

    /* ---------------- Fliegende Bücher ---------------- */
    const flug = new kit.Parts();
    [[0, 0, '#1c7ed6', 1], [2.2, 0.55, '#2b8a3e', 0.85], [4.1, -0.25, GOLD, 0.92]].forEach(([a, dy, f, k]) => {
      const x = Math.cos(a) * 3.3, z = Math.sin(a) * 3.3;
      [-1, 1].forEach((s) => {
        // Flügel: Deckel und Seiten, zur Flugrichtung (Tangente) ausgerichtet
        const lege = (gg, dx, y) => gg.applyMatrix4(new T.Matrix4().makeTranslation(dx, y, 0)).applyMatrix4(new T.Matrix4().makeRotationZ(s * 0.42)).applyMatrix4(new T.Matrix4().makeScale(k, k, k)).applyMatrix4(new T.Matrix4().makeRotationY(-a)).applyMatrix4(new T.Matrix4().makeTranslation(x, 4.6 + dy, z));
        flug.add(lege(geo.roundBox(0.62, 0.05, 0.74, 0.02), s * 0.31, 0), f, { gloss: true });
        flug.add(lege(geo.roundBox(0.55, 0.06, 0.66, 0.02), s * 0.29, 0.05), SEITE);
      });
    });
    const schwarm = flug.build();
    schwarm.name = 'fliegende-buecher';
    const bahn = new T.Group();
    bahn.name = 'buecher-bahn';
    bahn.position.set(0, 0, -1.2);
    bahn.add(schwarm);
    g.add(bahn);
    kit.spin(bahn, { speed: 0.1, axis: 'y' });

    kit.merge(g);
    kit.batchDynamic(g);

    return {
      group: g,
      anchors: {
        label: new T.Vector3(0, 6.6, -1.0),
        focus: new T.Vector3(0, 1.7, -0.2),
      },
    };
  });
})();
