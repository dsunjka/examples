/* ==========================================================================
   3D-Reise, Kapitel „labor“: die Erfinderwiese.
   Vertrag: js/world3d/reise/engine.js, Baukasten: js/world3d/reise/welt.js.

   Riesige bunt blubbernde Kolben, drehende Zahnräder, Teleskop, Windspiele,
   Leuchtkugeln, schwebende Blasen; am Wegende die große Sternwarte mit
   Kuppel. Roboter und neugierige Freunde.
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

    /** Riesen-Kolben mit leuchtender Flüssigkeit und Bläschen */
    function kolben(farbe) {
      const g = B.gruppe(B.leuchten([setze(kugel(0.92, farbe, 22), [0, 0.98, 0], [0, 0, 0], [1, 0.9, 1])], farbe, 0.75));
      const glas = new T.Mesh(new T.SphereGeometry(1.08, 24, 16), new T.MeshBasicMaterial({ color: '#e8f8ff', transparent: true, opacity: 0.2, depthWrite: false }));
      glas.position.y = 1.05;
      const hals = new T.Mesh(new T.CylinderGeometry(0.3, 0.38, 0.95, 16, 1, true), glas.material);
      hals.position.y = 2.45;
      g.add(glas, hals, B.bau([setze(faerbe(flach(new T.TorusGeometry(0.33, 0.07, 8, 18).rotateX(Math.PI / 2)), '#c8d8f0'), [0, 2.92, 0]), setze(faerbe(flach(new T.TorusGeometry(0.7, 0.14, 8, 24).rotateX(Math.PI / 2)), '#8a92a8'), [0, 0.14, 0]), setze(kugel(0.14, '#ffffff', 8), [-0.5, 1.5, 0.82])], B.M.glanz, false));
      if (!W.reducedMotion) {
        let zeit = rng();
        const v = new T.Vector3();
        api.animiere((dt) => {
          if ((zeit -= dt) > 0) return;
          zeit = 0.7;
          if (Math.abs(-g.position.z - api.sicht()) > 28) return;
          api.funken(v.set(g.position.x, g.position.y + 3.1 * g.scale.y, g.position.z), [farbe, '#ffffff'], 2, { gr: 0.4, kraft: 0.5 });
        });
      }
      return g;
    }
    const zahnradGeo = (r, farbe) => { const l = [faerbe(flach(new T.CylinderGeometry(r, r, 0.3, 24).rotateX(Math.PI / 2)), farbe), faerbe(flach(new T.CylinderGeometry(r * 0.3, r * 0.3, 0.4, 14).rotateX(Math.PI / 2)), '#ffffff')]; for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; l.push(setze(kiste(r * 0.32, r * 0.3, 0.3, farbe, 0.05), [Math.cos(a) * r * 1.1, Math.sin(a) * r * 1.1, 0], [0, 0, a - Math.PI / 2])); } return fuege(l); };
    function raederwerk() {
      const g = B.gruppe(B.bau([setze(kiste(0.3, 1.6, 0.3, '#6a728a', 0.08), [-0.6, 0.8, -0.3]), setze(kiste(0.25, 2.5, 0.25, '#6a728a', 0.08), [0.95, 1.25, -0.3])]));
      [[-0.6, 1.5, 0.9, '#ff9a1f', 1], [0.95, 2.45, 0.6, '#2e9be8', -1.5]].forEach(([x, y, r, f, v]) => {
        const rad = B.bau([zahnradGeo(r, f)], B.M.glanz);
        rad.position.set(x, y, 0);
        g.add(rad);
        if (!W.reducedMotion) api.animiere((dt, t) => { rad.rotation.z = t * 0.7 * v; });
      });
      return g;
    }
    function teleskop() {
      return B.bau([rohr([[-0.6, 0, 0.4], [0, 1.25, 0]], 0.06, '#8a5a32', 4, 6), rohr([[0.6, 0, 0.4], [0, 1.25, 0]], 0.06, '#8a5a32', 4, 6), rohr([[0, 0, -0.65], [0, 1.25, 0]], 0.06, '#8a5a32', 4, 6),
        setze(zylinder(0.24, 0.3, 1.9, 16, '#3a5ac8').translate(0, -0.95, 0), [0, 1.5, 0], [0, 0, -0.85]), setze(faerbe(flach(new T.TorusGeometry(0.26, 0.06, 8, 18).rotateX(Math.PI / 2)), '#ffd23f'), [0.72, 2.12, 0], [0, 0, -0.85]), setze(zylinder(0.1, 0.1, 0.35, 10, '#ffd23f'), [-0.85, 0.82, 0], [0, 0, -0.85])], B.M.glanz);
    }

    function wahrzeichen() {
      const g = new T.Group();
      const l = [setze(zylinder(5.6, 6.2, 7.5, 28, '#e8e4f4'), [0, 0, 0]), setze(faerbe(flach(new T.TorusGeometry(5.7, 0.35, 8, 40).rotateX(Math.PI / 2)), '#8a6ac8'), [0, 7.5, 0]), setze(faerbe(flach(new T.SphereGeometry(5.7, 32, 16, 0, TAU, 0, Math.PI / 2)), '#5a7ac8'), [0, 7.5, 0])];
      l.push(setze(zylinder(0.85, 1.05, 6, 18, '#ffd23f'), [0, 9.8, 2.2], [0.75, 0, 0]));
      [-9, 9].forEach((x) => l.push(setze(zylinder(2.2, 2.5, 5, 18, '#d8d4ec'), [x, 0, 0]), setze(faerbe(flach(new T.SphereGeometry(2.35, 20, 10, 0, TAU, 0, Math.PI / 2)), '#3a9a8a'), [x, 5, 0])));
      g.add(netz(fuege(l), B.M.fern));
      const hell = [setze(kiste(2.6, 3.6, 0.2, '#ffd87a', 1.2), [0, 1.8, 6.1])];
      [-3.6, -2, 2, 3.6].forEach((x) => hell.push(setze(kugel(0.55, '#8ff4ff', 12), [x, 5, Math.sqrt(33 - x * x)], [0, x / 6, 0], [1, 1, 0.35])));
      [-9, 9].forEach((x) => hell.push(setze(kugel(0.6, '#ffe8a0', 12), [x, 2.6, 2.35], [0, 0, 0], [1, 1.2, 0.35])));
      g.add(netz(fuege(hell), B.M.fernLicht, { empfang: false }));
      return g;
    }

    function bauen() {
      const ende = api.ende;
      const s1 = B.ort(0), s2 = B.ort(2), s3 = B.ort(4), s4 = B.ort(5);
      [[s1, -7.6, '#ff4ac8', 1.35], [s1 + 3, -9.4, '#4ae8ff', 0.9], [s2 + 1, 8, '#7aff5a', 1.45], [s3 + 2, -8, '#ffd23f', 1.3], [s3, 9.6, '#b07aff', 1.0], [s4 + 3, 8, '#ff7a3a', 1.35], [ende - 7, -6.6, '#4ae8ff', 1.1]].forEach(([s, off, f, k]) => B.stelle(kolben(f), s, off, { r: 1.6 * k, skala: k }));
      [[s1 + 2, 7.4], [s2 - 1, -7.8], [s4, -8.4], [ende - 9, 7]].forEach(([s, off]) => B.stelle(raederwerk(), s, off, { r: 2, dreh: off < 0 ? 0.5 : -0.5, skala: 1.2 }));
      B.stelle(teleskop(), s2 + 5, -6, { r: 1.4, dreh: 0.4, skala: 1.15 });
      B.stelle(teleskop(), s3 - 2, 6.2, { r: 1.4, dreh: -2.4, skala: 1.15 });
      B.laternen({ abstand: 13, s0: 10, licht: '#a0fff0', pfahl: '#5a628a' });
      B.girlanden([B.ort(1), B.ort(4)], ['#ff4ac8', '#4ae8ff', '#7aff5a', '#ffd23f', '#b07aff']);

      B.tier('roboter', 13.4, -4.4, { hoehe: 1.9 });
      B.tier('roboter', s3 + 4, 5.4, { hoehe: 1.7 });
      B.tier('lehrerin', 15, 5.4, { hoehe: 2.4 });
      B.tier('junge', s1 + 5.6, -5, { hoehe: 2.0 });
      B.tier('maedchen', s2 + 3, 5.4, { hoehe: 2.0 });
      B.tier('alien', s4 - 2, 5.6, { hoehe: 1.4, hop: 0.9 });
      B.tier('eule', s2 - 3, -5, { hoehe: 1.4 });
      B.tier('frosch', s4 + 5, -4.6, { hoehe: 0.9 });
      B.tier('hase', ende - 13, 4.4, { hoehe: 1.1 });

      const rund = [B.baumRund(['#1f7a6a', '#7ae0a8'], 12), B.baumRund(['#3a6aa0', '#8ad0e8'], 13), B.baumRund(['#6a4aa8', '#c89ae8'], 14)];
      B.waldband({ nah: [rund[0], rund[1]], mittel: [rund[2], rund[0]], fern: [rund[1]], n: [30, 64, 90], d: [[11, 17], [18, 31], [32, 50]] });
      B.wiese({ n: 1600, g: B.gras('#2a7a5a', '#4ab87a', '#b8f0a0', 0.7), farben: ['#ffffff', '#d8fff0'] });
      B.blumen({ n: 90, farben: ['#ff4ac8', '#4ae8ff', '#ffd23f', '#b07aff', '#ffffff'] });
      B.pflanze(B.kristall(['#8a4ae8', '#8ff4ff']), B.M.glanz, { n: 30, dMin: 2.4, dMax: 9, luft: 4, frei: 0.5, skala: [0.5, 1.1], name: 'kristall', stueck: 80 });
      B.kiesel(['#ffffff', '#c8f0ff', '#e8d0ff']);
      B.luft({ blasen: 70, gluehen: 30, pollen: 40, falter: 4, strahlen: true, strahlFarbe: '#c8f0ff', funkelFarbe: '#a0fff0' });
      B.wolken(6, '#f0ecff');
    }

    return {
      himmel: { oben: '#4a48c0', mitte: '#8ab0f0', horizont: '#e0f8f4', sonne: [0.38, 0.36, -0.85], sonnenFarbe: '#e8f8ff', wolken: 0.5, sterne: 0.2 },
      nebel: { farbe: '#cce4ee', nah: 36, fern: 122 },
      licht: { himmel: '#e4ecff', boden: '#5a7a8a', hemi: 1.55, sonne: 2.1, sonnenFarbe: '#f0f4ff', stand: [-13, 22, 10], belichtung: 1.02, glanz: 0.46 },
      gelaende: { gras: ['#2a7256', '#48a66a', '#86d482'], huegel: 2.8 },
      weg: { farbe: '#c8c0e0', fleck: '#a8a0c8', rand: '#8ae8d8' },
      gastgeber: ['roboter', 'junge'],
      schenker: 'roboter',
      markeAbstand: 28, markeRadius: 13,
      wahrzeichen,
      podest: B.podest('stein'),
      tor: B.tor('licht'),
      portal: ['#ffffff', '#62e8ff'],
      truhe() {
        const g = new T.Group();
        [[-3.0, -0.7, '#ff4ac8', 0.75], [3.0, -0.9, '#4ae8ff', 0.9], [2.3, -2.1, '#7aff5a', 0.6]].forEach(([x, z, f, k]) => { const m = kolben(f); m.position.set(x, 0, z); m.scale.setScalar(k); g.add(m); });
        return g;
      },
      bauen,
    };
  }

  W.register('reiseThema', 'labor', baue);
})();
