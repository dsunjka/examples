/* ==========================================================================
   3D-Reise, Kapitel „schloss“: zum Sternenschloss.
   Vertrag: js/world3d/reise/engine.js, Baukasten: js/world3d/reise/welt.js.

   Schlossgarten am Abend: geschnittene Hecken und Buchskugeln, Rosen,
   Springbrunnen, Banner und Wimpelketten, Feuerwerk; am Wegende das große
   Märchenschloss mit leuchtenden Fenstern. König, Königin und Hofgesinde.
   ========================================================================== */
(function () {
  'use strict';
  const W = window.LT && window.LT.w3d;
  if (!W) return;
  const TAU = Math.PI * 2;

  function baue(api) {
    const { T, rng, geo, netz, stoff } = api;
    const { kugel, blob, zylinder, kegel, kiste, rohr, faerbe, verlauf, setze, fuege, flach } = geo;
    const B = api.welt;

    const buchs = () => fuege([zylinder(0.3, 0.22, 0.45, 12, '#c8784a'), setze(faerbe(flach(new T.TorusGeometry(0.3, 0.04, 5, 16).rotateX(Math.PI / 2)), '#e8a060'), [0, 0.45, 0]), setze(verlauf(blob(0.42, 2, 0.05, 4), '#1f6a30', '#6ac04a', -0.42, 0.42), [0, 0.86, 0]), setze(zylinder(0.04, 0.05, 0.4, 5, '#6a4428'), [0, 1.2, 0]), setze(verlauf(blob(0.27, 2, 0.05, 5), '#1f6a30', '#6ac04a', -0.27, 0.27), [0, 1.72, 0])]);
    function brunnen() {
      const stein = '#ece4d8';
      const g = B.gruppe(B.bau([
        setze(zylinder(1.9, 2.05, 0.55, 28, stein), [0, 0, 0]), setze(faerbe(flach(new T.TorusGeometry(1.86, 0.14, 8, 36).rotateX(Math.PI / 2)), '#ffffff'), [0, 0.58, 0]),
        setze(zylinder(0.24, 0.34, 1.4, 14, stein), [0, 0.3, 0]), setze(zylinder(0.85, 0.3, 0.35, 22, stein), [0, 1.55, 0]), setze(zylinder(0.14, 0.18, 0.8, 10, stein), [0, 1.85, 0]), setze(kugel(0.22, '#ffd23f', 12), [0, 2.75, 0]),
      ]));
      const wasser = netz(faerbe(flach(new T.CircleGeometry(1.75, 30).rotateX(-Math.PI / 2)), '#5ac8f0'), stoff({ leuchten: 0.25, leuchtFarbe: '#2a9ae0', rand: 0.4 }));
      wasser.position.y = 0.53;
      g.add(wasser);
      if (!W.reducedMotion) {
        let zeit = 0;
        const v = new T.Vector3();
        api.animiere((dt) => {
          if ((zeit -= dt) > 0) return;
          zeit = 0.22;
          if (Math.abs(-g.position.z - api.sicht()) > 30) return;
          api.funken(v.set(g.position.x, g.position.y + 2.7, g.position.z), ['#e8fbff', '#8fe0ff'], 3, { gr: 0.3, kraft: 0.65 });
        });
      }
      return g;
    }
    function banner(farbe) {
      return B.bau([zylinder(0.07, 0.09, 3.6, 8, '#d8b060'), setze(kugel(0.15, '#ffd23f', 10), [0, 3.68, 0]), setze(kiste(1.0, 0.09, 0.09, '#d8b060', 0.03), [0, 3.4, 0.08]), setze(kiste(0.85, 1.7, 0.05, farbe, 0.02), [0, 2.5, 0.1]), setze(kiste(0.85, 0.12, 0.07, '#ffd23f', 0.02), [0, 3.1, 0.11]),
        setze(faerbe(flach(new T.OctahedronGeometry(0.26, 0)), '#ffe14a'), [0, 2.45, 0.16], [0, 0, 0], [1, 1, 0.3]), setze(kegel(0.3, 0.35, 3, farbe), [-0.22, 1.65, 0.1], [Math.PI, 0, 0], [1, 1, 0.12]), setze(kegel(0.3, 0.35, 3, farbe), [0.22, 1.65, 0.1], [Math.PI, 0, 0], [1, 1, 0.12])]);
    }
    function feuerwerk() {
      if (W.reducedMotion) return;
      let zeit = 1;
      const v = new T.Vector3();
      api.animiere((dt) => {
        if ((zeit -= dt) > 0) return;
        zeit = 0.9 + Math.random() * 1.1;
        const s = api.sicht() + 26 + Math.random() * 24;
        const q = api.punkt(s, (Math.random() - 0.5) * 30);
        const f = [['#ff5fa8', '#ffd0e8'], ['#ffd23f', '#fff6c0'], ['#62e8ff', '#e0fbff'], ['#9dff8a', '#eaffe0'], ['#b07aff', '#e8d8ff']][Math.floor(Math.random() * 5)];
        api.funken(v.set(q.x, 9 + Math.random() * 6, q.z), f, 22, { gr: 0.9, kraft: 2.2 });
      });
    }

    function wahrzeichen() {
      const g = new T.Group();
      const wand = '#fff0e0';
      const turm = (x, z, r, h, dach) => [setze(zylinder(r, r * 1.1, h, 18, wand), [x, 0, z]), setze(zylinder(r * 1.2, r * 1.2, 0.5, 18, '#e8d0c0'), [x, h - 0.1, z]), setze(kegel(r * 1.45, r * 3.2, 18, dach), [x, h + 0.3, z]), setze(kugel(r * 0.2, '#ffd23f', 8), [x, h + 0.35 + r * 3.2, z]), setze(kiste(r * 0.9, r * 0.5, 0.05, '#ff5f6d', 0), [x + r * 0.5, h + 0.7 + r * 3.2, z])];
      const l = [...turm(0, -2.5, 2.4, 14, '#5a4ac8'), ...turm(-7, 0, 1.8, 10, '#e8508a'), ...turm(7, 0, 1.8, 10, '#e8508a'), ...turm(-3.4, 1.2, 1.1, 9.5, '#5a4ac8'), ...turm(3.4, 1.2, 1.1, 9.5, '#5a4ac8'), ...turm(-10.6, 1.8, 1.1, 6.5, '#3a9ad8'), ...turm(10.6, 1.8, 1.1, 6.5, '#3a9ad8')];
      l.push(setze(kiste(14, 7, 2.4, wand, 0.2), [0, 3.5, 0]));
      for (let x = -6.3; x <= 6.3; x += 1.4) l.push(setze(kiste(0.75, 0.7, 2.5, wand, 0.1), [x, 7.3, 0]));
      l.push(rohr([[-1.75, 0, 1.3], [-1.7, 2.6, 1.32], [0, 4.1, 1.32], [1.7, 2.6, 1.32], [1.75, 0, 1.3]], 0.3, '#c8a080', 22, 8));
      g.add(netz(fuege(l), B.M.fern));
      const hell = [setze(kiste(3.1, 3.4, 0.15, '#ffcf6a', 1.4), [0, 1.7, 1.25])];
      [[-5, 3.2], [5, 3.2], [-5, 5.4], [5, 5.4], [-2.4, 5.6], [2.4, 5.6], [0, 5.9], [-7, 7.6], [7, 7.6], [0, 11.2], [-3.4, 7.6], [3.4, 7.6], [-10.6, 4.6], [10.6, 4.6]].forEach(([x, y]) => {
        const z = Math.abs(x) === 7 ? 1.85 : Math.abs(x) === 3.4 ? 2.32 : Math.abs(x) === 10.6 ? 2.95 : x === 0 && y > 9 ? -0.05 : 1.27;
        hell.push(setze(kiste(0.7, 1.15, 0.1, '#ffe08a', 0.35), [x, y, z]));
      });
      g.add(netz(fuege(hell), B.M.fernLicht, { empfang: false }));
      return g;
    }

    function bauen() {
      const ende = api.ende;
      const s1 = B.ort(0), s2 = B.ort(2), s3 = B.ort(4), s4 = B.ort(5);
      B.stelle(brunnen(), s2, -8, { r: 2.8, dreh: 0 });
      B.stelle(brunnen(), s4 + 2, 8.2, { r: 2.8, dreh: 0 });
      const bogen = B.tor('hecke', { blueten: ['#ff3a6a', '#ff86a8', '#ffffff'] });
      const rosenbogen = bogen(); api.add(rosenbogen);
      const sb = B.ort(0);
      rosenbogen.position.set(api.x(sb), api.basis(sb), -sb);
      rosenbogen.scale.set(1.05, 1.05, 1);
      B.nurVorn(rosenbogen, sb, 3);
      [[s1 + 3, -5.6, '#c8283a'], [s1 + 3, 5.6, '#3a4ac8'], [s3, -5.4, '#8a2ac0'], [s3, 5.4, '#c8283a'], [ende - 6, -5.6, '#3a4ac8'], [ende - 6, 5.6, '#8a2ac0']].forEach(([s, off, f]) => B.stelle(banner(f), s, off, { r: 0.8, dreh: off < 0 ? 0.5 : -0.5 }));
      B.girlanden([B.ort(1), B.ort(4), ende - 9], ['#c8283a', '#ffd23f', '#3a4ac8', '#ffffff']);
      B.laternen({ abstand: 15, licht: '#ffe08a', pfahl: '#c8a050' });
      feuerwerk();

      B.tier('koenigin', 13.4, -4.6, { hoehe: 2.4 });
      B.tier('koenig', 14.8, 5.2, { hoehe: 2.5 });
      B.herde('hase', s2 + 5, 6, 3, { hoehe: 1.0, radius: 0.7 });
      B.tier('maedchen', s3 + 3, -5.6, { hoehe: 2.0 });
      B.tier('junge', s3 + 3.8, -4.6, { hoehe: 2.0 });
      B.tier('pilzkoenig', s4 - 2, -6.4, { hoehe: 2.2, radius: 1.2 });
      B.tier('baer', s1 + 5, 7, { hoehe: 2.1, radius: 1.2 });
      // der Adler sitzt auf einer Säule
      const saeule = B.stelle(B.bau([zylinder(0.55, 0.65, 0.3, 14, '#b8b2c4'), setze(zylinder(0.3, 0.36, 2.6, 14, '#e8e2ee'), [0, 0.3, 0]), setze(zylinder(0.58, 0.42, 0.3, 14, '#b8b2c4'), [0, 2.9, 0])]), ende - 3, -5.6, { r: 1 });
      B.tier('horst', ende - 3, -5.6, { y: saeule.position.y + 3.2, hoehe: 1.5, frei: 0.2, hop: 0.3 });

      B.pflanze(buchs(), B.M.laub, { n: 40, dMin: 4.4, dMax: 7, luft: 4, frei: 0.6, skala: [0.85, 1.25], name: 'buchs', schatten: true, stueck: 60 });
      B.pflanze(B.busch(['#1a5a2a', '#62b048'], 70, '#ff2a5a'), B.M.laub, { n: 120, dMin: 6, dMax: 11, luft: 1.4, frei: 0.6, skala: [0.9, 1.5], name: 'rosen', stueck: 50 });
      const zypresse = B.pappel(['#14503a', '#4a9a58']);
      B.waldband({ nah: [zypresse, B.baumRund(['#1f6a3a', '#7ac050'])], mittel: [zypresse, B.baumRund(['#24603e', '#6aa850'])], fern: [B.baumRund(['#2a5a48', '#5a9460'])], n: [34, 70, 100], d: [[10, 16], [17, 30], [31, 48]] });
      B.wiese({ g: B.gras('#2f7a34', '#58a844', '#a8d868', 0.6), n: 1600, farben: ['#ffffff', '#e8ffd0'] });
      B.blumen({ n: 120, farben: ['#ff2a5a', '#ff86a8', '#ffffff', '#ffd23f', '#b98bff'] });
      B.kiesel(['#ffffff', '#ffe8d0', '#f0e0ff']);
      B.luft({ gluehen: 60, pollen: 60, falter: 6, strahlen: true, strahlFarbe: '#ffd0a0', funkelFarbe: '#ffe890' });
      B.wolken(5, '#ffd8e8');
    }

    return {
      himmel: { oben: '#1c1c66', mitte: '#8a5ab8', horizont: '#ffc0a0', sonne: [-0.34, 0.14, -0.93], sonnenFarbe: '#ffd090', wolken: 0.35, sterne: 0.75 },
      nebel: { farbe: '#d8a0b8', nah: 36, fern: 124 },
      licht: { himmel: '#e8d8ff', boden: '#6a6a4a', hemi: 1.6, sonne: 2.0, sonnenFarbe: '#ffc8a0', stand: [-15, 18, 10], belichtung: 1.04, glanz: 0.5 },
      gelaende: { gras: ['#27683a', '#458e44', '#74b454'], huegel: 2.6 },
      weg: { farbe: '#e8d0c0', fleck: '#c8a898', rand: '#c83a5a' },
      gastgeber: ['koenigin', 'hase'],
      schenker: 'koenig',
      markeAbstand: 30, markeRadius: 14,
      wahrzeichen,
      podest: B.podest('teppich'),
      tor: B.tor('stein', { licht: '#ffd23f' }),
      truhe() {
        const g = new T.Group();
        [-1, 1].forEach((v) => { const b = banner(v < 0 ? '#c8283a' : '#3a4ac8'); b.position.set(v * 3.3, 0, -1.2); b.rotation.y = -v * 0.4; g.add(b); });
        return g;
      },
      bauen,
    };
  }

  W.register('reiseThema', 'schloss', baue);
})();
