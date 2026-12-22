/* ==========================================================================
   3D-Reise, Kapitel „hof“: der Bauernhof.
   Vertrag: js/world3d/reise/engine.js, Baukasten: js/world3d/reise/welt.js.

   Wiesen und Weizenfelder, Lattenzaun, Apfelbäume, Heuballen, Kürbisse,
   Sonnenblumen, Ententeich, Windrad, Traktor; am Wegende die große rote
   Scheune mit Silo. Tiere (antippbar): Kühe, Schweine, Schafe, Hühner,
   Küken, Enten; die Bäuerin bringt den Schatz.
   ========================================================================== */
(function () {
  'use strict';
  const W = window.LT && window.LT.w3d;
  if (!W) return;
  const TAU = Math.PI * 2;

  function baue(api) {
    const { T, rng, geo, stoff, netz } = api;
    const { kugel, blob, zylinder, kegel, kiste, rohr, faerbe, verlauf, setze, fuege, flach } = geo;
    const B = api.welt;

    const sonnenblume = () => {
      const l = [zylinder(0.045, 0.06, 1.5, 6, '#4f8a2a'), setze(kugel(1, '#5aa832', 6), [0.22, 0.7, 0], [0, 0, 0.5], [0.3, 0.05, 0.16]), setze(kugel(1, '#5aa832', 6), [-0.2, 1.0, 0], [0, 0, -0.5], [0.27, 0.05, 0.14])];
      for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU; l.push(setze(faerbe(flach(new T.OctahedronGeometry(1, 0)), '#ffd21f'), [Math.cos(a) * 0.27, 1.55 + Math.sin(a) * 0.27, 0.02], [0, 0, a], [0.19, 0.1, 0.05])); }
      l.push(setze(kugel(0.19, '#7a4418', 9), [0, 1.55, 0.04], [0, 0, 0], [1, 1, 0.45]));
      return fuege(l);
    };
    const kuerbis = () => {
      const l = [];
      for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU; l.push(setze(kugel(0.2, i % 2 ? '#ff9a1f' : '#f57f12', 8), [Math.cos(a) * 0.14, 0.22, Math.sin(a) * 0.14], [0, -a, 0], [1.15, 1.05, 0.85])); }
      l.push(setze(zylinder(0.035, 0.05, 0.16, 6, '#5a7a2a'), [0, 0.4, 0], [0, 0, 0.3]));
      return fuege(l);
    };
    const heuballen = () => fuege([
      faerbe(zylinder(0.62, 0.62, 0.9, 20, '#fff', 6).translate(0, -0.45, 0).rotateZ(Math.PI / 2).translate(0, 0.62, 0), (x, y, z) => (Math.sin(Math.atan2(y - 0.62, z) * 17 + x * 9) > 0.2 ? '#f0cc58' : '#d8ac3c')),
      setze(faerbe(flach(new T.TorusGeometry(0.63, 0.025, 4, 22).rotateY(Math.PI / 2)), '#8a5a2a'), [-0.22, 0.62, 0]),
      setze(faerbe(flach(new T.TorusGeometry(0.63, 0.025, 4, 22).rotateY(Math.PI / 2)), '#8a5a2a'), [0.22, 0.62, 0]),
    ]);

    /** rote Scheune mit weißen Kanten, Vorderseite +z */
    function scheune(k = 1) {
      const l = [], hell = [];
      const bretter = (x) => (Math.sin(x * 9 / k) > 0.86 ? '#a8261e' : '#d8382c');
      l.push(faerbe(kiste(8 * k, 5 * k, 5 * k, '#fff', 0.1).translate(0, 2.5 * k, 0), bretter));
      // Mansarddach
      const form = new T.Shape();
      [[-4.5, 0], [-3.2, 2.1], [0, 3.4], [3.2, 2.1], [4.5, 0]].forEach(([x, y], i) => (i ? form.lineTo(x * k, y * k) : form.moveTo(x * k, y * k)));
      form.closePath();
      const d = flach(new T.ExtrudeGeometry(form, { depth: 5.6 * k, bevelEnabled: false }));
      d.translate(0, 5 * k, -2.8 * k);
      d.computeVertexNormals();
      faerbe(d, (x, y, z, nx, ny, nz) => (Math.abs(nz) > 0.9 ? bretter(x) : '#5a4a58'));
      l.push(d);
      [[-4.5, 0, -3.2, 2.1], [-3.2, 2.1, 0, 3.4], [0, 3.4, 3.2, 2.1], [3.2, 2.1, 4.5, 0]].forEach(([x0, y0, x1, y1]) => l.push(rohr([[x0 * k, (5 + y0) * k, 2.85 * k], [x1 * k, (5 + y1) * k, 2.85 * k]], 0.16 * k, '#ffffff', 2, 6)));
      [-4, 4].forEach((x) => l.push(setze(kiste(0.28 * k, 5 * k, 0.2, '#ffffff', 0.05), [x * k, 2.5 * k, 2.52 * k])));
      // großes Tor mit Kreuzen, halb offen: warmes Licht
      hell.push(setze(kiste(2.6 * k, 3 * k, 0.1, '#ffd36a', 0.04), [0, 1.5 * k, 2.52 * k]));
      [-1, 1].forEach((v) => {
        l.push(setze(kiste(1.3 * k, 3 * k, 0.16, '#b8302a', 0.04), [v * 1.9 * k, 1.5 * k, 2.62 * k]));
        [0.75, -0.75].forEach((w) => l.push(setze(kiste(0.14 * k, 3.1 * k, 0.1, '#ffffff', 0.02), [v * 1.9 * k, 1.5 * k, 2.74 * k], [0, 0, w * 0.55])));
        l.push(setze(kiste(1.45 * k, 0.16 * k, 0.1, '#ffffff', 0.02), [v * 1.9 * k, 3.05 * k, 2.74 * k]));
      });
      l.push(setze(kiste(5.6 * k, 0.22 * k, 0.2, '#ffffff', 0.04), [0, 3.4 * k, 2.55 * k]));
      hell.push(setze(kugel(0.75 * k, '#ffe58a', 18), [0, 6.2 * k, 2.82 * k], [0, 0, 0], [1, 1, 0.12]));
      l.push(setze(faerbe(flach(new T.TorusGeometry(0.78 * k, 0.12 * k, 8, 28)), '#ffffff'), [0, 6.2 * k, 2.9 * k]));
      return { l, hell };
    }
    /** Windrad auf einem Turm; die Flügel drehen sich */
    function windrad(stoffTurm) {
      const g = new T.Group();
      g.add(netz(fuege([
        faerbe(zylinder(1.0, 1.7, 7, 14, '#fff', 6), (x, y) => (Math.sin(y * 2.6) > 0.55 ? '#e8d8bc' : '#fff6e4')),
        setze(kegel(1.35, 1.5, 14, '#c83a30'), [0, 7, 0]),
        setze(kiste(0.8, 1.4, 0.2, '#8a5a32', 0.08), [0, 0.7, 1.6], [-0.1, 0, 0]),
        setze(kugel(0.35, '#7a4a26', 12), [0, 6.6, 1.25]),
      ]), stoffTurm, { schatten: true }));
      const fl = [];
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * TAU;
        const blatt = [setze(kiste(0.14, 3.6, 0.1, '#8a5a32', 0.02), [0, 1.8, 0]), setze(kiste(0.85, 2.7, 0.06, '#fffaf0', 0.02), [0.5, 2.15, 0])];
        for (let j = 0; j < 4; j++) blatt.push(setze(kiste(0.85, 0.06, 0.08, '#c8a878', 0), [0.5, 1.1 + j * 0.65, 0.02]));
        fl.push(setze(fuege(blatt), [0, 0, 0], [0, 0, a]));
      }
      const rad = netz(fuege(fl), stoffTurm, { schatten: true });
      rad.position.set(0, 6.6, 1.55);
      g.add(rad);
      if (!W.reducedMotion) api.animiere((dt, t) => { rad.rotation.z = -t * 0.7; });
      return g;
    }
    function traktor() {
      const l = [
        setze(kiste(1.5, 0.75, 1.1, '#e8352c', 0.18), [0.7, 1.05, 0]),
        setze(kiste(1.2, 0.3, 1.4, '#c82a24', 0.08), [-0.6, 0.95, 0]),
        setze(kiste(1.1, 0.12, 1.2, '#e8352c', 0.05), [-0.7, 2.55, 0]),
        setze(zylinder(0.1, 0.1, 0.9, 8, '#3a3a48'), [1.0, 1.4, 0.3]),
        setze(kiste(0.12, 0.6, 0.8, '#d8d8e0', 0.04), [1.5, 1.0, 0]),
      ];
      [-1.2, -0.15].forEach((x) => [-0.55, 0.55].forEach((z) => l.push(setze(zylinder(0.05, 0.05, 1.45, 6, '#3a3a48'), [x, 1.1, z]))));
      [[-0.75, 0.82, 0.82], [0.95, 0.5, 0.5]].forEach(([x, y, r]) => [-0.78, 0.78].forEach((z) => {
        l.push(setze(zylinder(r, r, 0.38, 22, '#35323e').translate(0, -0.19, 0), [x, y, z], [Math.PI / 2, 0, 0]));
        l.push(setze(zylinder(r * 0.48, r * 0.48, 0.42, 16, '#ffd23f').translate(0, -0.21, 0), [x, y, z], [Math.PI / 2, 0, 0]));
      }));
      return B.bau(l, B.M.glanz);
    }

    function wahrzeichen() {
      const g = new T.Group();
      const s = scheune(1.15);
      g.add(netz(fuege(s.l), B.M.fern), netz(fuege(s.hell), B.M.fernLicht));
      // Silo mit Kuppel
      g.add(netz(fuege([
        faerbe(zylinder(2.1, 2.1, 12, 24, '#fff', 10), (x, y) => (Math.sin(y * 3.4) > 0.8 ? '#9fb0c8' : '#dce6f4')),
        setze(faerbe(flach(new T.SphereGeometry(2.2, 24, 10, 0, TAU, 0, Math.PI / 2)), '#e8453c'), [0, 12, 0]),
        setze(kugel(0.45, '#ffd23f', 12), [0, 14.4, 0]),
      ]), B.M.fern).translateX(7.6).translateZ(-1));
      const w = windrad(B.M.fern);
      w.position.set(-10.5, 0, -2);
      w.scale.setScalar(1.55);
      g.add(w);
      // Wetterhahn auf dem Dach
      const hahn = api.figuren.mache('huhn');
      hahn.gruppe.position.set(0, 9.7, 3.1);
      hahn.gruppe.scale.setScalar(1.4);
      g.add(hahn.gruppe);
      return g;
    }

    function bauen() {
      const ende = api.ende;
      B.zaun({ d: 4.7 });
      // Besondere Orte
      const s1 = B.ort(0), s2 = B.ort(2), s3 = B.ort(4), s4 = B.ort(5);
      const rot = scheune(0.62);
      B.stelle(B.gruppe(B.bau(rot.l), B.leuchten(rot.hell)), s1 + 2, -10.5, { r: 5, dreh: 0.62 });
      B.teich(s2 - 1, 7.6, 2.8);
      B.tier('ente', s2 - 1.6, 7.0, { hoehe: 0.9, frei: 0.1 });
      B.tier('ente', s2 + 0.2, 8.4, { hoehe: 0.75, frei: 0.1 });
      B.tier('ente', s2 - 0.4, 6.4, { hoehe: 0.6, frei: 0.1 });
      B.stelle(windrad(B.M.fest), s3, -8.6, { r: 3, dreh: 0.45 });
      B.stelle(traktor(), s4, 7.2, { r: 2.6, dreh: -0.65, skala: 1.15 });
      B.stelleHaus(s4 + 9, -8.8, { wand: '#ffe8c0', dach: '#4a7ac8', breit: 3.6, hoch: 2.6, tief: 3 });

      // Tiere am Weg
      B.tier('kuh', 14, -5.9, { hoehe: 2.1, radius: 1.3, hop: 0.35 });
      B.tier('kuh', s2 + 6, -7, { hoehe: 2.0, radius: 1.3, hop: 0.35 });
      B.tier('kuh', ende - 6, 6.6, { hoehe: 2.1, radius: 1.3, hop: 0.35 });
      B.herde('huhn', 13, 5.6, 3, { hoehe: 1.0 });
      B.herde('kueken', 15.4, 4.9, 3, { hoehe: 0.55, radius: 0.6 });
      B.herde('schaf', s3 + 5, 6.8, 3, { hoehe: 1.35 });
      B.herde('schwein', s1 + 6, 6.0, 3, { hoehe: 1.25 });
      B.herde('huhn', s4 - 2, -5.8, 3, { hoehe: 1.0 });
      B.tier('kueken', ende - 12, -3.3, { hoehe: 0.6 });

      // Pflanzen
      const apfel = B.baumLaub(['#2a7a2e', '#8fd040'], { frucht: '#f0353a' });
      B.waldband({
        nah: [apfel, B.pappel(['#2f7a30', '#a8d84a'])], mittel: [B.baumRund(['#2f7430', '#94c848']), B.pappel(['#2a6a34', '#86bc48'])], fern: [B.baumRund(['#2a6a40', '#7ab458'])],
        n: [40, 80, 96], d: [[9.5, 16], [18, 32], [32, 52]],
      });
      B.wiese({ g: B.gras('#4a8a2e', '#86c43c', '#e0f078'), n: 1500, farben: ['#ffffff', '#eaffc8', '#fff0a8'] });
      // Weizen in den Feldern
      const weizen = B.gras('#b88a20', '#e8be3c', '#ffe98a', 2.1);
      B.pflanze(weizen, B.M.krautig, { n: 1750, dMin: 9.5, dMax: 20, frei: 0.6, skala: [0.9, 1.3], dichte: 'gras', stueck: 40, name: 'weizen', nur: (p) => feld(p.x, p.z) === 1 });
      B.pflanze(sonnenblume(), B.M.fest, { n: 46, dMin: 5.4, dMax: 9, luft: 1, frei: 0.8, skala: [0.8, 1.3], name: 'sonnenblumen', stueck: 56 });
      B.pflanze(kuerbis(), B.M.glanz, { n: 30, dMin: 2.3, dMax: 6, luft: 2.4, frei: 0.4, skala: [0.8, 1.5], name: 'kuerbis', stueck: 70 });
      B.pflanze(heuballen(), B.M.fest, { n: 21, dMin: 6, dMax: 17, luft: 4, frei: 1, schatten: true, hebe: -0.08, name: 'heu', stueck: 80 });
      B.pflanze(B.busch(['#2f7426', '#a8d84a'], 40, '#ff4f72'), B.M.laub, { n: 60, dMin: 2.8, dMax: 10, luft: 2, frei: 0.6, skala: [0.7, 1.3], name: 'busch' });
      B.blumen({ n: 100, farben: ['#ff6fa8', '#ffffff', '#ffe14a', '#ff5f5f', '#8fb8ff'] });
      B.kiesel(['#ffffff', '#ffe8c0', '#e8d8c0']);
      B.luft({ pollen: 140, falter: 8, strahlen: true });
      B.wolken(7);
    }
    /* Flickenteppich der Felder: 0 Wiese, 1 Weizen, 2 Acker */
    const feld = (x, z) => {
      if (Math.abs(api.abstand(x, z)) < 9) return 0;
      const a = Math.floor((-z + (x > 0 ? 7 : 0)) / 15), b = Math.floor(Math.abs(x) / 13);
      return [1, 0, 2, 1, 0][(((a * 3 + b * 2 + (x > 0 ? 1 : 0)) % 5) + 5) % 5];
    };
    const weizenBoden = new T.Color('#e0b84a'), acker = new T.Color('#9a6a3e'), furche = new T.Color('#7e5430');

    return {
      himmel: { oben: '#2f7fe0', mitte: '#8fd2f8', horizont: '#fff0c8', sonne: [-0.45, 0.34, -0.82], sonnenFarbe: '#fff0b0', wolken: 0.55 },
      nebel: { farbe: '#dcebc4', nah: 36, fern: 125 },
      licht: { himmel: '#e4f2ff', boden: '#8a8a3a', hemi: 1.45, sonne: 2.5, sonnenFarbe: '#ffe8b8', stand: [-14, 24, 10], belichtung: 1.0, glanz: 0.3 },
      gelaende: {
        gras: ['#46862c', '#74b83a', '#b4d85a'], huegel: 3.4,
        farbe(c, x, z) {
          const f = feld(x, z);
          if (f === 1) c.lerp(weizenBoden, 0.85);
          else if (f === 2) c.lerp(Math.sin(x * 3.2) > 0 ? acker : furche, 0.9);
        },
      },
      weg: { farbe: '#d8a86a', fleck: '#ab7844', rand: '#8fb04a' },
      gastgeber: ['kuh', 'schwein'],
      schenker: 'baeuerin',
      markeAbstand: 26, markeRadius: 13,
      wahrzeichen,
      podest: B.podest('heu'),
      tor: B.tor('holz'),
      truhe() {
        const g = new T.Group();
        [[-3.3, -0.9, 1], [3.2, -0.6, 1.2], [2.5, -1.9, 0.9]].forEach(([x, z, k]) => { const m = netz(kuerbis(), B.M.glanz, { schatten: true }); m.position.set(x, 0, z); m.scale.setScalar(k * 1.6); g.add(m); });
        const h = netz(heuballen(), B.M.fest, { schatten: true });
        h.position.set(-2.2, 0, -2.3);
        g.add(h);
        return g;
      },
      bauen,
    };
  }

  W.register('reiseThema', 'hof', baue);
})();
