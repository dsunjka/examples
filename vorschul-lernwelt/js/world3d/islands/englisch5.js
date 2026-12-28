/* ==========================================================================
   js/world3d/islands/englisch5.js – English Garden (Klasse 5, Englisch, grün)

   Wahrzeichen: eine Klappbrücke mit zwei hellen Türmen und blauen Trägern über einem Teich mit Schwan. Vorn links ein Gardist mit
   Bärenfellmütze vor seinem Wachhäuschen, vorn rechts geschnittene Hecken mit Rosen. Ein roter Doppeldecker fährt ganz ruhig auf einer
   Ringstraße um den Park (ein Mesh, kein Blinken; bei „reduzierte Bewegung“ fast still). Eigene Formen aus dem Bausatz, keine Marken,
   keine Schrift; anders als die English Corner der Klasse 4 (Telefonzelle, Uhrturm).
   ========================================================================== */
(function () {
  'use strict';
  const LT = window.LT;
  if (!LT || !LT.w3d) return;

  LT.w3d.register('island', 'englisch5', (W, area) => {
    const T = W.THREE, kit = W.kit, geo = kit.geo, xf = kit.xf;
    const PI = Math.PI;
    const ACC = (area && area.color) || '#2b7a3d';
    const STEIN = '#f4e8cd', STEIN2 = '#d9c59b', BLAU = '#2f86d6', HELLBLAU = '#8fd0f7', SCHIEFER = '#4a6a86', GOLD = '#f2b632', ROT = '#d9262f';
    const base = kit.islandBase({ seed: 512, radius: 6.1, grassRadius: 4.95, grass: '#7fcf6d', grassDark: '#57a94f', grassLight: '#aee88f', stones: 4 });
    const g = base.group;
    const boden = (x, z) => base.surfaceAt(x, z);

    /* ---------------- Ringstraße ---------------- */
    const RING = 3.98;
    const hoch = Math.max(...Array.from({ length: 24 }, (_, i) => boden(Math.sin((i / 24) * PI * 2) * RING, Math.cos((i / 24) * PI * 2) * RING))) + 0.03;
    const teer = new kit.Parts();
    // flacher Damm (die Wiese ist leicht uneben), darauf eine weiße Mittellinie
    teer.add(new T.LatheGeometry([[RING + 0.52, -0.42], [RING + 0.47, 0], [RING - 0.47, 0], [RING - 0.52, -0.42]].map(([r, y]) => new T.Vector2(r, y)), 36), '#8b94a8', { grad: [1, 1] });
    for (let i = 0; i < 18; i++) { const a = (i / 18) * PI * 2; teer.add(xf(new T.PlaneGeometry(0.5, 0.08), [Math.sin(a) * RING, 0.012, Math.cos(a) * RING], [-PI / 2, 0, a]), '#ffffff', { grad: [1, 1] }); }
    const strasse = teer.build(null, { castShadow: false });
    strasse.name = 'ringstrasse';
    strasse.position.y = hoch;
    g.add(strasse);

    /* ---------------- Klappbrücke mit zwei Türmen ---------------- */
    function bruecke() {
      const P = new kit.Parts();
      const D = 1.25; // Höhe der Fahrbahn
      [-1, 1].forEach((s) => {
        const x = s * 1.5;
        // Pfeiler, Turm mit Eckpfosten, Fenster ringsum
        P.add(xf(geo.roundBox(1.35, 1.0, 1.75, 0.12), [x, 0.4, 0]), STEIN2, { grad: [0.82, 1.03] });
        P.add(xf(geo.roundBox(1.0, 2.75, 1.15, 0.05), [x, 2.25, 0]), STEIN, { grad: [0.86, 1.06] });
        [-1, 1].forEach((a) => [-1, 1].forEach((b) => {
          P.add(xf(geo.cyl(0.13, 0.15, 3.1, 6), [x + a * 0.5, 2.4, b * 0.57]), STEIN2, { grad: [0.88, 1.06] });
          P.add(xf(new T.ConeGeometry(0.19, 0.55, 6), [x + a * 0.5, 4.22, b * 0.57]), SCHIEFER, { gloss: true });
        }));
        [1.95, 2.95].forEach((y) => P.add(xf(geo.box(1.12, 0.1, 1.27), [x, y, 0]), STEIN2));
        P.add(xf(geo.roundBox(1.2, 0.16, 1.35, 0.04), [x, 3.68, 0]), STEIN2);
        [-1, 1].forEach((b) => {
          [[-0.2, 2.45, 0.6], [0.2, 2.45, 0.6], [0, 3.3, 0.5]].forEach(([dx, y, h]) => P.addRaw(kit.paint(xf(geo.box(dx ? 0.2 : 0.34, h, 0.06), [x + dx, y, b * 0.59]), '#ffffff', { grad: [1, 1] }), 'window'));
          P.addRaw(kit.paint(xf(geo.box(0.06, 0.62, 0.3), [x + b * 0.51, 3.3, 0]), '#ffffff', { grad: [1, 1] }), 'window');
        });
        // Turmdach mit goldener Spitze
        P.add(xf(new T.ConeGeometry(0.78, 1.25, 4), [x, 4.36, 0], [0, PI / 4, 0]), SCHIEFER, { gloss: true, grad: [0.86, 1.14] });
        P.add(xf(geo.cyl(0.03, 0.04, 0.45, 6), [x, 5.1, 0]), GOLD, { gloss: true });
        P.add(xf(new T.SphereGeometry(0.1, 8, 6), [x, 5.36, 0]), GOLD, { gloss: true });
        // Rampe nach außen, blaue Tragseile
        P.add(xf(geo.roundBox(1.65, 0.16, 1.0, 0.04), [s * 2.72, 0.82, 0], [0, 0, -s * 0.52]), '#7d8798');
        [-1, 1].forEach((b) => {
          const seil = new T.QuadraticBezierCurve3(new T.Vector3(s * 1.95, 3.1, b * 0.46), new T.Vector3(s * 2.3, 1.5, b * 0.46), new T.Vector3(s * 3.35, 0.72, b * 0.46));
          P.add(new T.TubeGeometry(seil, 7, 0.055, 4), BLAU, { gloss: true });
          P.add(xf(geo.box(1.65, 0.16, 0.06), [s * 2.72, 0.96, b * 0.5], [0, 0, -s * 0.52]), HELLBLAU);
        });
        // Klappe: die beiden Fahrbahnhälften sind ein wenig geöffnet
        P.add(xf(geo.roundBox(1.0, 0.13, 1.0, 0.03).translate(-s * 0.5, 0, 0), [s * 1.0, D + 0.02, 0], [0, 0, -s * 0.3]), '#7d8798');
        [-1, 1].forEach((b) => P.add(xf(geo.box(1.0, 0.18, 0.06).translate(-s * 0.5, 0.12, 0), [s * 1.0, D + 0.02, b * 0.5], [0, 0, -s * 0.3]), BLAU, { gloss: true }));
      });
      // oberer Steg zwischen den Türmen
      [-0.32, 0.32].forEach((z) => {
        P.add(xf(geo.roundBox(2.1, 0.13, 0.26, 0.03), [0, 3.08, z]), BLAU, { gloss: true });
        P.add(xf(geo.box(2.1, 0.07, 0.1), [0, 3.5, z]), BLAU, { gloss: true });
        for (let i = 0; i < 4; i++) [-1, 1].forEach((s) => P.add(xf(geo.box(0.05, 0.5, 0.05), [-0.75 + i * 0.5, 3.3, z], [0, 0, s * 0.62]), '#ffffff'));
      });
      const m = P.build();
      m.name = 'klappbruecke';
      return m;
    }
    base.place(bruecke(), 0, -0.85, { keep: 2.0 });
    base.keep(-2.8, -0.85, 0.7); base.keep(2.8, -0.85, 0.7);

    /* ---------------- Teich mit Schwan ---------------- */
    const teich = new kit.Parts();
    const TX = 0, TZ = -0.15, TY = boden(TX, TZ);
    teich.add(xf(geo.cyl(1, 1.04, 0.1, 26), [0, 0.03, 0], [0, 0, 0], [1.72, 1, 1.95]), '#e9dcc0');
    teich.add(xf(geo.cyl(1, 1, 0.05, 26), [0, 0.075, 0], [0, 0, 0], [1.54, 1, 1.77]), '#4cb8e8', { gloss: true });
    [[-0.9, 1.05, 0.2], [1.0, 0.85, 0.16]].forEach(([x, z, r]) => teich.add(xf(geo.cyl(r, r, 0.03, 9), [x, 0.115, z]), '#3f9a48'));
    [[-0.9, 1.05], [1.0, 0.85]].forEach(([x, z]) => teich.add(xf(new T.SphereGeometry(0.08, 7, 5), [x, 0.17, z]), '#ff8fc0'));
    // Schwan
    teich.add(xf(new T.SphereGeometry(0.3, 12, 8), [0.05, 0.24, 1.0], [0, 0, 0.1], [1.35, 0.75, 0.85]), '#ffffff');
    teich.add(xf(new T.ConeGeometry(0.15, 0.34, 7), [0.45, 0.38, 1.0], [0, 0, -0.9]), '#ffffff');
    teich.add(new T.TubeGeometry(new T.CatmullRomCurve3([[-0.25, 0.28, 1.0], [-0.45, 0.45, 1.0], [-0.34, 0.68, 1.0], [-0.46, 0.84, 1.0]].map((p) => new T.Vector3(...p))), 8, 0.06, 6), '#ffffff');
    teich.add(xf(new T.SphereGeometry(0.1, 8, 6), [-0.48, 0.86, 1.0]), '#ffffff');
    teich.add(xf(new T.ConeGeometry(0.05, 0.17, 6), [-0.62, 0.83, 1.0], [0, 0, PI / 2 + 0.2]), '#ff8a1f');
    const see = teich.build();
    see.name = 'teich';
    see.position.set(TX, TY, TZ);
    g.add(see);
    [[0, -1.2], [0, 0.2], [0, 1.2], [-1, 0.5], [1, 0.5]].forEach(([x, z]) => base.keep(x, z, 1.0));

    /* ---------------- Gardist vor dem Wachhäuschen ---------------- */
    function wache() {
      const P = new kit.Parts();
      // Häuschen mit rotem Rand und spitzem Dach
      P.add(xf(geo.roundBox(1.05, 0.12, 0.95, 0.03), [0, 0.06, -0.15]), '#8d8d99');
      P.add(xf(geo.roundBox(0.9, 1.7, 0.12, 0.03), [0, 0.95, -0.52]), '#37435e');
      [-1, 1].forEach((s) => P.add(xf(geo.roundBox(0.12, 1.7, 0.8, 0.03), [s * 0.43, 0.95, -0.18]), ACC, { gloss: true }));
      P.add(xf(new T.ConeGeometry(0.8, 0.6, 4), [0, 2.08, -0.16], [0, PI / 4, 0]), ACC, { gloss: true, grad: [0.86, 1.14] });
      P.add(xf(new T.SphereGeometry(0.09, 8, 6), [0, 2.42, -0.16]), GOLD, { gloss: true });
      // Gardist: Hose, roter Rock, weißer Gürtel, Kopf, hohe schwarze Mütze
      [-1, 1].forEach((s) => {
        P.add(xf(geo.cyl(0.085, 0.09, 0.45, 8), [s * 0.11, 0.34, 0.42]), '#232842');
        P.add(xf(geo.roundBox(0.16, 0.1, 0.26, 0.03), [s * 0.11, 0.14, 0.47]), '#15182a', { gloss: true });
        P.add(xf(geo.cyl(0.065, 0.07, 0.48, 7), [s * 0.29, 0.82, 0.42], [0, 0, s * 0.12]), ROT);
        P.add(xf(new T.SphereGeometry(0.075, 7, 5), [s * 0.32, 0.56, 0.42]), '#ffffff');
        P.add(xf(new T.SphereGeometry(0.03, 6, 5), [s * 0.075, 1.2, 0.6]), '#2a1b2e');
      });
      P.add(xf(geo.cyl(0.2, 0.25, 0.56, 12), [0, 0.8, 0.42]), ROT, { gloss: true, grad: [0.88, 1.08] });
      P.add(xf(geo.cyl(0.24, 0.245, 0.08, 12), [0, 0.68, 0.42]), '#ffffff');
      [0.84, 0.94].forEach((y) => P.add(xf(new T.SphereGeometry(0.028, 6, 4), [0, y, 0.64]), GOLD, { gloss: true }));
      P.add(xf(new T.SphereGeometry(0.19, 12, 9), [0, 1.2, 0.42]), '#ffd3b0');
      P.add(xf(new T.SphereGeometry(0.235, 12, 9), [0, 1.52, 0.4], [0, 0, 0], [1, 1.3, 1]), '#1d1f2e');
      const m = P.build();
      m.name = 'gardist';
      return m;
    }
    base.place(wache(), -2.35, 1.35, { rotY: 0.45, keep: 0.95 });

    /* ---------------- Hecken, Rosen, Laterne, Bäume ---------------- */
    const garten = new kit.Parts();
    const HECKE = '#3f9a45', HECKE2 = '#2f8040';
    const auf = (x, z, y) => boden(x, z) + y;
    // zwei Kugelbäumchen am Weg, eine niedrige Hecke im Bogen, davor Rosen
    [[1.55, 2.35], [2.75, 1.15]].forEach(([x, z]) => {
      garten.add(xf(geo.cyl(0.24, 0.18, 0.32, 10), [x, auf(x, z, 0.15), z]), '#c8693f');
      garten.add(xf(geo.cyl(0.05, 0.05, 0.5, 6), [x, auf(x, z, 0.5), z]), '#8a5a32');
      garten.add(xf(new T.SphereGeometry(0.36, 9, 7), [x, auf(x, z, 0.92), z]), HECKE, { grad: [0.8, 1.2] });
      garten.add(xf(new T.SphereGeometry(0.22, 8, 6), [x, auf(x, z, 1.38), z]), HECKE, { grad: [0.85, 1.25] });
      base.keep(x, z, 0.4);
    });
    for (let i = 0; i < 5; i++) {
      const a = 0.42 + i * 0.24, x = Math.sin(a) * 2.35, z = Math.cos(a) * 2.35 + 0.25;
      garten.add(xf(geo.roundBox(0.62, 0.44, 0.34, 0.1), [x, auf(x, z, 0.2), z], [0, a, 0]), i % 2 ? HECKE : HECKE2, { grad: [0.82, 1.18] });
      [-0.16, 0.16].forEach((d, k) => {
        const rx = x + Math.cos(a) * d + Math.sin(a) * 0.2, rz = z - Math.sin(a) * d + Math.cos(a) * 0.2;
        garten.add(xf(new T.SphereGeometry(0.085, 6, 4), [rx, auf(x, z, 0.3 + k * 0.08), rz]), (i + k) % 3 ? '#ff4f7d' : '#fff2f6', { gloss: true });
      });
      base.keep(x, z, 0.4);
    }
    const beet = garten.build();
    beet.name = 'hecken';
    g.add(beet);
    base.place(kit.lamp({ height: 1.7 }), -0.95, 2.75, { keep: 0.35 });
    base.place(kit.tree({ type: 'round', seed: 5121, scale: 0.85, color: '#4fb45a' }), -2.0, -2.45, { keep: 0.6 });
    base.place(kit.tree({ type: 'blossom', seed: 5122, scale: 0.75 }), 1.9, -2.5, { keep: 0.6 });
    for (let i = 0; i < 24; i++) { const a = (i / 24) * PI * 2; base.keep(Math.sin(a) * RING, Math.cos(a) * RING, 0.55); }
    kit.grassTufts(base, 26, 512);
    kit.flowers(base, 14, ['#ffffff', '#ff6f9c', '#ffd23f'], 512);

    /* ---------------- Roter Doppeldecker ---------------- */
    function bus() {
      const P = new kit.Parts();
      P.add(xf(geo.roundBox(1.75, 0.55, 0.72, 0.09), [0, 0.5, 0]), ROT, { gloss: true, grad: [0.88, 1.05] });
      P.add(xf(geo.roundBox(1.75, 0.56, 0.72, 0.12), [0, 1.03, 0]), ROT, { gloss: true, grad: [0.95, 1.1] });
      P.add(xf(geo.box(1.77, 0.05, 0.74), [0, 0.77, 0]), '#fff3dc');
      P.add(xf(geo.roundBox(1.5, 0.05, 0.56, 0.02), [0, 1.32, 0]), '#fff3dc');
      [-1, 1].forEach((s) => {
        for (let i = 0; i < 4; i++) P.add(xf(geo.box(0.32, 0.26, 0.03), [-0.62 + i * 0.41, 1.07, s * 0.36]), '#d6f1ff', { gloss: true });
        for (let i = 0; i < 3; i++) P.add(xf(geo.box(0.32, 0.24, 0.03), [-0.62 + i * 0.41, 0.56, s * 0.36]), '#d6f1ff', { gloss: true });
        P.add(xf(geo.box(0.26, 0.42, 0.03), [0.62, 0.48, s * 0.36]), '#37435e');
        [-0.52, 0.5].forEach((x) => {
          P.add(xf(geo.cyl(0.19, 0.19, 0.12, 12), [x, 0.2, s * 0.32], [PI / 2, 0, 0]), '#23263a');
          P.add(xf(geo.cyl(0.09, 0.09, 0.14, 7), [x, 0.2, s * 0.325], [PI / 2, 0, 0]), '#dfe6f2');
        });
        P.add(xf(new T.SphereGeometry(0.06, 7, 5), [0.88, 0.36, s * 0.24]), '#fff0a0', { gloss: true });
        P.add(xf(geo.box(0.03, 0.26, 0.58), [s * 0.875, 1.07, 0]), '#d6f1ff', { gloss: true });
      });
      P.add(xf(geo.box(0.03, 0.24, 0.58), [0.875, 0.6, 0]), '#d6f1ff', { gloss: true });
      const m = P.build();
      m.name = 'doppeldecker';
      return m;
    }
    const wagen = bus();
    wagen.position.set(0, hoch + 0.01, RING);
    const runde = new T.Group();
    runde.name = 'bus-runde';
    runde.rotation.y = 0.55; // Start vorn rechts, gut zu sehen
    runde.add(wagen);
    g.add(runde);
    kit.spin(runde, { speed: 0.12, axis: 'y' });

    kit.merge(g);
    kit.batchDynamic(g);

    return {
      group: g,
      anchors: {
        label: new T.Vector3(0, 6.5, -0.9),
        focus: new T.Vector3(0, 1.7, -0.3),
      },
    };
  });
})();
