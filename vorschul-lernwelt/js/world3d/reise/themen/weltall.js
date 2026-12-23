/* ==========================================================================
   3D-Reise, Kapitel „weltall“: auf dem Sternenweg.
   Vertrag: js/world3d/reise/engine.js, Baukasten: js/world3d/reise/welt.js.

   Leuchtender Pfad über eine Mondlandschaft unter tausend Sternen, Krater,
   bunte Kristalle, Planeten mit Ringen, Antennen und Kuppeln; am Wegende
   die große Rakete auf der Startrampe. Roboter, Außerirdische, Kometen.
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

    const krater = () => fuege([faerbe(flach(new T.TorusGeometry(1, 0.22, 8, 22).rotateX(Math.PI / 2)), (x, y) => (y > 0.08 ? '#a8aed8' : '#7a80b0')), setze(faerbe(flach(new T.CircleGeometry(0.92, 22).rotateX(-Math.PI / 2)), '#4a4e7a'), [0, -0.02, 0])]);
    function planet(r, farben, ring) {
      const a = new T.Color(farben[0]), b = new T.Color(farben[1]), c = new T.Color();
      const l = [faerbe(flach(new T.SphereGeometry(r, 26, 18)), (x, y) => c.copy(a).lerp(b, 0.5 + 0.5 * Math.sin(y / r * 7 + Math.sin(x / r * 3))))];
      const g = B.gruppe(netz(fuege(l), stoff({ leuchten: 0.28, leuchtFarbe: farben[0], rand: 0.8, randFarbe: '#bfd8ff', nebelMax: 0.12 }), { empfang: false }));
      if (ring) g.add(netz(faerbe(flach(new T.TorusGeometry(r * 1.6, r * 0.14, 2, 44).rotateX(Math.PI / 2)), ring), stoff({ leuchten: 0.5, leuchtFarbe: ring, doppel: true, nebelMax: 0.12 }), { empfang: false }));
      g.rotation.z = 0.34;
      return g;
    }
    function kuppel() {
      const g = B.gruppe(B.bau([setze(zylinder(2.2, 2.4, 0.5, 26, '#8a92c0'), [0, 0, 0]), setze(faerbe(flach(new T.TorusGeometry(2.05, 0.1, 6, 32).rotateX(Math.PI / 2)), '#ffffff'), [0, 0.55, 0]), setze(zylinder(0.05, 0.05, 1.1, 6, '#c8d0ea'), [0, 2.45, 0])]));
      g.add(B.leuchten([setze(kiste(0.7, 0.95, 0.1, '#8ff4ff', 0.3), [0, 0.55, 2.28]), setze(kugel(0.16, '#ff7ad8', 10), [0, 3.55, 0]), setze(kugel(0.5, '#9dff8a', 14), [0.4, 0.95, 0.1]), setze(kugel(0.35, '#ffd23f', 12), [-0.8, 0.8, 0.4])], '#3ab8ff', 0.9));
      const glas = new T.Mesh(new T.SphereGeometry(2.05, 26, 12, 0, TAU, 0, Math.PI / 2), new T.MeshBasicMaterial({ color: '#8fd8ff', transparent: true, opacity: 0.24, depthWrite: false }));
      glas.position.y = 0.5;
      g.add(glas);
      return g;
    }
    function antenne() {
      const l = [setze(zylinder(0.14, 0.3, 2.2, 8, '#c8d0ea'), [0, 0, 0]), setze(faerbe(flach(new T.SphereGeometry(1.1, 20, 8, 0, TAU, 0, 0.9)), '#eef2ff'), [0, 3.45, 0.15], [Math.PI + 0.7, 0, 0]), setze(zylinder(0.035, 0.035, 0.9, 5, '#8a92c0'), [0, 2.35, 0], [0.7, 0, 0])];
      return B.bau(l, api.stoff({ doppel: true, rand: 0.3 }));
    }

    function wahrzeichen() {
      const g = new T.Group();
      const l = [
        setze(zylinder(7, 8, 0.9, 30, '#5a648a'), [0, 0, 0]),
        setze(verlauf(zylinder(2.2, 2.5, 11, 24, '#fff'), '#c8d0e8', '#ffffff', 0, 11), [0, 3.4, 0]),
        setze(kegel(2.2, 4.6, 24, '#ff4a5a'), [0, 14.4, 0]),
        setze(faerbe(flach(new T.TorusGeometry(2.36, 0.22, 8, 30).rotateX(Math.PI / 2)), '#ff4a5a'), [0, 5.4, 0]),
        setze(faerbe(flach(new T.TorusGeometry(1.3, 0.28, 8, 26)), '#ff4a5a'), [0, 11.4, 2.2]),
        setze(zylinder(1.3, 1.9, 1.2, 18, '#4a5070'), [0, 2.2, 0]),
      ];
      for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU + Math.PI / 4; l.push(setze(kiste(0.35, 4.6, 2.6, '#ff4a5a', 0.15), [Math.sin(a) * 2.9, 3.2, Math.cos(a) * 2.9], [0, a, 0])); }
      for (let y = 1; y < 13; y += 1.7) l.push(setze(kiste(0.3, 1.8, 0.3, '#ffb23a', 0), [-4.6, y, 0]), setze(kiste(1.6, 0.18, 0.18, '#ffb23a', 0), [-3.8, y + 0.8, 0]));
      g.add(netz(fuege(l), B.M.fern));
      g.add(netz(fuege([setze(kugel(1.15, '#8ff4ff', 20), [0, 11.4, 1.95], [0, 0, 0], [1, 1, 0.35]), setze(kugel(0.45, '#8ff4ff', 12), [0, 8.4, 2.35], [0, 0, 0], [1, 1, 0.35]), setze(faerbe(flach(new T.TorusGeometry(6.6, 0.16, 6, 40).rotateX(Math.PI / 2)), '#62e8ff'), [0, 0.95, 0])]), stoff({ leuchten: 1.2, leuchtFarbe: '#3ab8ff', nebelMax: 0.25 }), { empfang: false }));
      const feuer = netz(setze(verlauf(kegel(1.2, 2.6, 14, '#fff'), '#ffd23f', '#ff5a1f', 0, 2.6), [0, 0, 0], [Math.PI, 0, 0]), stoff({ leuchten: 1.1, leuchtFarbe: '#ff7a1f' }), { empfang: false });
      feuer.position.y = 2.4;
      g.add(feuer);
      if (!W.reducedMotion) api.animiere((dt, t) => feuer.scale.set(1, 0.75 + Math.sin(t * 17) * 0.12 + Math.sin(t * 7) * 0.1, 1));
      return g;
    }

    function bauen() {
      const ende = api.ende;
      const s1 = B.ort(0), s2 = B.ort(2), s3 = B.ort(4), s4 = B.ort(5);
      B.stelle(kuppel(), s1 + 2, -9.4, { r: 3.4, dreh: 0.7 });
      B.stelle(antenne(), s1 + 1, 7.6, { r: 1.6, dreh: -0.6, skala: 1.1 });
      B.stelle(kuppel(), s3, 9.6, { r: 3.4, dreh: -0.7 });
      B.stelle(antenne(), s3 - 1, -7.8, { r: 1.6, dreh: 0.5, skala: 1.3 });
      B.stelle(kuppel(), s4 + 5, -10, { r: 3.4, dreh: 0.7 });
      B.laternen({ abstand: 14, s0: 11, licht: '#8ff4ff', pfahl: '#6a72a0' });
      // Planeten hängen am Himmel
      [[34, -26, 13, 5, ['#ff9a4a', '#ffe0a0'], '#ffd880'], [70, 30, 17, 4, ['#8a6aff', '#62d8ff'], '#c8a8ff'], [ende + 30, -34, 24, 7, ['#3a9aff', '#9dff8a'], null], [8, 24, 16, 2.6, ['#ff6ab0', '#ffc0e0'], '#ffd0f0'], [52, -18, 9, 1.4, ['#c8d0ea', '#8a92c0'], null]].forEach(([s, off, h, r, farben, ring]) => {
        const p = planet(r, farben, ring);
        const q = api.punkt(s, off);
        p.position.set(q.x, h, q.z - 8);
        api.add(p);
        B.schwebe(p, 0.7, 0.3);
      });
      // Bewohner
      [[13, -4.4], [s2, 6.2], [s3 + 3, -5], [ende - 9, 4.6]].forEach(([s, off]) => B.tier('roboter', s, off, { hoehe: 1.8, radius: 1 }));
      [[15.5, 5.0], [s2 + 5, -5.4], [s4 - 2, 5.6], [ende - 14, -4.6]].forEach(([s, off]) => B.tier('alien', s, off, { hoehe: 1.45, radius: 0.85, hop: 0.9 }));
      [[s1 + 6, -7, 4.2], [s3 - 3, 7, 4.8], [ende - 19, -6, 4.4]].forEach(([s, off, y], i) => B.tier('komet', s, off, {
        y, hoehe: 1.3, radius: 1, frei: 0.2,
        update(dt, t, b) { if (!W.reducedMotion) b.figur.position.set(Math.sin(t * 0.6 + i * 2) * 1.6, Math.sin(t * 1.4 + i) * 0.5, Math.cos(t * 0.6 + i * 2) * 0.8); },
      }));

      // Krater, Mondfelsen, Leuchtkristalle
      B.pflanze(krater(), B.M.fest, { n: 70, dMin: 3, dMax: 18, luft: 4, frei: 0.8, skala: [0.5, 2.2], name: 'krater', stueck: 90, hebe: 0.02 });
      B.pflanze(B.fels('#c0c6ea', '#7a80b0', 1, 11), B.M.stein, { n: 90, dMin: 2.2, dMax: 24, luft: 2.5, frei: 0.4, skala: [0.3, 2.4], name: 'fels', stueck: 60 });
      const glimm = stoff({ rand: 0.7, leuchten: 0.55, leuchtFarbe: '#6a7aff' });
      B.pflanze(B.kristall(['#4a3ae0', '#7af4ff']), glimm, { n: 38, dMin: 2.3, dMax: 13, luft: 4, frei: 0.5, skala: [0.6, 1.8], name: 'kristall', stueck: 80, empfang: false });
      B.pflanze(B.kristall(['#a02ac0', '#ff9ae0']), stoff({ rand: 0.7, leuchten: 0.5, leuchtFarbe: '#c04ab0' }), { n: 24, dMin: 2.5, dMax: 12, luft: 5, frei: 0.5, skala: [0.6, 1.5], name: 'kristall-rosa', stueck: 90, empfang: false });
      B.kiesel(['#c8d0ff', '#8ff4ff', '#ff9ae0'], B.fels('#c0c6ea', '#7a80b0', 0, 4));
      B.luft({ gluehen: 90, pollen: 80, falter: 0, strahlen: false, funkelFarbe: '#8fe8ff' });
    }

    return {
      himmel: { oben: '#05041c', mitte: '#1a1458', horizont: '#4a2e8a', sonne: [-0.4, 0.34, -0.85], sonnenFarbe: '#b8a0ff', wolken: 0.18, sterne: 1 },
      nebel: { farbe: '#342670', nah: 36, fern: 124 },
      licht: { himmel: '#c8d0ff', boden: '#5a3a9a', hemi: 1.7, sonne: 2.1, sonnenFarbe: '#e0e4ff', stand: [-14, 22, 10], belichtung: 1.05, glanz: 0.55 },
      gelaende: {
        gras: ['#4a4a8a', '#6a6eae', '#9094cc'], huegel: 3.6,
        farbe(c, x, z) { c.offsetHSL(Math.sin(x * 0.09 + z * 0.05) * 0.04, 0, Math.sin(x * 0.8 + Math.sin(z * 0.5) * 2) * 0.018); },
      },
      weg: { farbe: '#8a7ad8', fleck: '#c0b0ff', rand: '#62e8ff' },
      gastgeber: ['roboter', 'alien'],
      schenker: 'komet',
      markeAbstand: 28, markeRadius: 11,
      wahrzeichen,
      podest: B.podest('mond'),
      tor: B.tor('licht'),
      portal: ['#ffffff', '#b07aff'],
      truhe() {
        const g = new T.Group();
        const k = B.kristall(['#4a3ae0', '#7af4ff']);
        [[-3.0, -0.6, 1.4], [3.0, -0.9, 1.7], [2.3, -2.1, 1.0]].forEach(([x, z, s]) => { const m = netz(k, B.M.glanz, { schatten: true }); m.position.set(x, 0, z); m.scale.setScalar(s); g.add(m); });
        return g;
      },
      bauen,
    };
  }

  W.register('reiseThema', 'weltall', baue);
})();
