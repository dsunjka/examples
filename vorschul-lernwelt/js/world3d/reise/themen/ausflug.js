/* ==========================================================================
   3D-Reise, Kapitel „ausflug“: der große Ausflug.
   Vertrag: js/world3d/reise/engine.js, Baukasten: js/world3d/reise/welt.js.

   Landstraße durch den Park: See mit Booten, Picknickdecken, Zelte,
   Wegweiser, Drachen am Himmel, der gelbe Schulbus; am Wegende der
   Aussichtsturm auf dem Berg mit Ballonfahrern.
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

    function bus() {
      const l = [setze(kiste(4.4, 1.7, 1.9, '#ffc81f', 0.35), [0, 1.45, 0]), setze(kiste(4.2, 0.18, 1.7, '#fff6df', 0.08), [0, 2.36, 0]), setze(kiste(4.45, 0.2, 1.93, '#2a2a3a', 0.04), [0, 1.05, 0])];
      [-1.45, -0.5, 0.45, 1.4].forEach((x) => [-0.97, 0.97].forEach((z) => l.push(setze(kiste(0.72, 0.62, 0.05, '#a8e4ff', 0.08), [x, 1.82, z]))));
      l.push(setze(kiste(0.05, 0.7, 1.5, '#a8e4ff', 0.02), [2.22, 1.8, 0]));
      [-1.4, 1.4].forEach((x) => [-0.95, 0.95].forEach((z) => l.push(setze(zylinder(0.5, 0.5, 0.34, 20, '#35323e').translate(0, -0.17, 0), [x, 0.5, z], [Math.PI / 2, 0, 0]), setze(zylinder(0.22, 0.22, 0.38, 12, '#e8e8f0').translate(0, -0.19, 0), [x, 0.5, z], [Math.PI / 2, 0, 0]))));
      const g = B.gruppe(B.bau(l, B.M.glanz));
      g.add(B.leuchten([setze(kugel(0.14, '#fff0a0', 10), [2.22, 1.05, 0.6]), setze(kugel(0.14, '#fff0a0', 10), [2.22, 1.05, -0.6])]));
      return g;
    }
    const zelt = (farbe) => { const d = flach(new T.ConeGeometry(1.6, 1.7, 4, 1).translate(0, 0.85, 0).rotateY(Math.PI / 4)); d.computeVertexNormals(); return B.bau([faerbe(d, (x, y, z) => (z > 0.5 && Math.abs(x) < 0.45 - y * 0.25 ? '#4a3a3a' : farbe)), setze(kiste(0.3, 0.2, 0.02, '#ffd23f', 0), [0.16, 1.92, 0]), setze(zylinder(0.02, 0.02, 0.45, 4, '#8a5a2a'), [0, 1.6, 0])]); };
    function decke(farbe) {
      const a = new T.Color(farbe), w = new T.Color('#ffffff');
      const d = flach(new T.PlaneGeometry(2.4, 2.0, 8, 6).rotateX(-Math.PI / 2));
      faerbe(d, (x, y, z) => ((Math.floor((x + 1.2) / 0.3) + Math.floor((z + 1) / 0.33)) % 2 ? a : w));
      return B.bau([setze(d, [0, 0.07, 0]), setze(zylinder(0.3, 0.24, 0.32, 12, '#c8924a'), [0.6, 0.08, -0.4]), setze(kugel(0.14, '#e8353c', 10), [0.55, 0.45, -0.38]), setze(kugel(0.14, '#ffd21f', 10), [0.74, 0.43, -0.46]), setze(zylinder(0.3, 0.3, 0.04, 18, '#ffffff'), [-0.4, 0.09, 0.2]), setze(kegel(0.17, 0.28, 3, '#f0b45a'), [-0.4, 0.12, 0.2]), setze(zylinder(0.1, 0.09, 0.3, 10, '#3fa9ff'), [-0.7, 0.08, -0.45])]);
    }
    const wegweiser = () => B.bau([zylinder(0.09, 0.11, 2.3, 8, '#8a5a32'), ...[[1.95, 0.3, '#ffd23f'], [1.5, -0.5, '#3fa9ff'], [1.05, 0.15, '#4fc75a']].flatMap(([y, a, f]) => [setze(kiste(1.15, 0.32, 0.09, f, 0.03), [Math.cos(a) * 0.45, y, Math.sin(a) * 0.45], [0, -a, 0]), setze(kegel(0.23, 0.3, 3, f).rotateZ(-Math.PI / 2), [Math.cos(a) * 1.05, y, Math.sin(a) * 1.05], [0, -a, 0], [1, 1, 0.3])])]);

    function drachen() {
      [['#ff5f6d', 14, -12, 9], ['#8b5cf6', 30, 11, 11], ['#4fc75a', 52, -9, 10], ['#ff9a1f', 74, 13, 12]].forEach(([f, s, off, h], i) => {
        const form = new T.Shape();
        form.moveTo(0, 1.1); form.lineTo(0.7, 0.15); form.lineTo(0, -1.1); form.lineTo(-0.7, 0.15); form.closePath();
        const l = [faerbe(flach(new T.ShapeGeometry(form)), (x, y) => (x * y > 0 ? f : '#ffd23f'))];
        for (let k = 1; k < 6; k++) l.push(setze(faerbe(flach(new T.OctahedronGeometry(0.13, 0)), k % 2 ? f : '#ffd23f'), [Math.sin(k * 1.9) * 0.3, -1.1 - k * 0.42, 0], [0, 0, k], [1.6, 0.8, 0.4]));
        const m = netz(fuege(l), stoff({ doppel: true, leuchten: 0.25, leuchtFarbe: '#ffffff' }), { empfang: false });
        const q = api.punkt(s, off);
        m.position.set(q.x, h, q.z);
        api.add(m);
        if (!W.reducedMotion) api.animiere((dt, t) => { m.position.set(q.x + Math.sin(t * 0.6 + i * 2) * 1.4, h + Math.sin(t * 1.1 + i) * 0.7, q.z); m.rotation.z = Math.sin(t * 0.9 + i) * 0.22; });
      });
    }

    function bodenballon() {
      const a = new T.Color('#ff5f6d'), w = new T.Color('#ffe14a');
      const l = [faerbe(setze(flach(new T.SphereGeometry(2.3, 24, 16)), [0, 5, 0], [0, 0, 0], [1, 1.12, 1]), (x, y, z) => (Math.floor((Math.atan2(z, x) / TAU + 0.5) * 10) % 2 ? a : w)),
        setze(zylinder(1.0, 0.55, 0.9, 14, '#e8453c'), [0, 2, 0]), setze(kiste(1.4, 1.1, 1.4, '#a86a36', 0.25), [0, 0.6, 0])];
      [-0.6, 0.6].forEach((x) => [-0.6, 0.6].forEach((z) => l.push(rohr([[x, 1.1, z], [x * 1.3, 2.3, z * 1.3]], 0.05, '#6a4a2a', 1, 4))));
      return B.bau(l, B.M.glanz);
    }

    function wahrzeichen() {
      const g = new T.Group();
      g.add(netz(fuege([faerbe(setze(blob(9, 3, 0.1, 9), [0, -4.5, -2], [0, 0, 0], [1.6, 0.75, 1]), (x, y, z, nx, ny) => (ny > 0.35 ? '#7ab848' : '#8a8a6a'))]), B.M.fern));
      const l = [];
      // Aussichtsturm: gedrungen, geschlossener Unterbau mit Tür und Fenstern – Plattform und
      // Dach bleiben auch von der Schatzkiste aus im Bild
      l.push(setze(zylinder(2.5, 3.3, 4.8, 8, '#c8a478'), [0, 1.4, 0]), setze(kiste(1.6, 2.3, 0.4, '#6a3a20', 0.3), [0, 3.3, 2.85]));
      [-1.3, 1.3].forEach((x) => l.push(setze(kiste(0.9, 0.9, 0.4, '#5ac8ff', 0.2), [x, 5.0, 2.5])));
      l.push(setze(kiste(7, 0.5, 5.6, '#a86a36', 0.15), [0, 6.4, 0]), setze(kegel(4.6, 2.8, 4, '#e8453c').rotateY(Math.PI / 4), [0, 9, 0]), setze(zylinder(0.08, 0.08, 1.4, 5, '#e8e8f0'), [0, 12.3, 0]), setze(kiste(1.5, 0.8, 0.08, '#ffd23f', 0), [0.78, 12.6, 0]));
      [-3, 3].forEach((x) => [-2.3, 2.3].forEach((z) => l.push(setze(zylinder(0.2, 0.2, 2.6, 6, '#a86a36'), [x, 6.4, z]))));
      for (let x = -3; x <= 3; x += 0.75) l.push(setze(kiste(0.18, 0.9, 0.14, '#e8c088', 0), [x, 7.1, 2.7]));
      l.push(setze(kiste(6.6, 0.2, 0.2, '#e8c088', 0), [0, 7.6, 2.7]));
      g.add(netz(fuege(l), B.M.fern));
      [['#ff5f6d', -12, 10, 1.0], ['#3fa9ff', 11.5, 11, 0.8]].forEach(([f, x, y, k], i) => {
        const a = new T.Color(f), w = new T.Color('#ffe14a');
        const ballon = netz(fuege([faerbe(setze(flach(new T.SphereGeometry(2.6, 24, 16)), [0, 0, 0], [0, 0, 0], [1, 1.15, 1]), (px, py, pz) => (Math.floor((Math.atan2(pz, px) / TAU + 0.5) * 10) % 2 ? a : w)), setze(kiste(1.1, 0.9, 1.1, '#a86a36', 0.2), [0, -4.3, 0]), rohr([[-0.5, -3.9, 0], [-1.2, -2.5, 0]], 0.04, '#6a4a2a', 1, 4), rohr([[0.5, -3.9, 0], [1.2, -2.5, 0]], 0.04, '#6a4a2a', 1, 4)]), B.M.fern);
        ballon.position.set(x, y, 0);
        ballon.scale.setScalar(k);
        g.add(ballon);
        if (!W.reducedMotion) api.animiere((dt, t) => { ballon.position.y = y + Math.sin(t * 0.5 + i * 3) * 0.9; });
      });
      return g;
    }

    function bauen() {
      const ende = api.ende;
      const s1 = B.ort(0), s2 = B.ort(2), s3 = B.ort(4), s4 = B.ort(5);
      B.stelle(bus(), s1 + 2, -8.2, { r: 3, dreh: 0.55, skala: 1.1 });
      B.teich(s2 + 1, 9, 3.8);
      B.tier('ente', s2, 8.2, { hoehe: 0.9, frei: 0.1 });
      B.tier('ente', s2 + 2, 9.8, { hoehe: 0.75, frei: 0.1 });
      B.stelle(decke('#e8353c'), s1, 6, { r: 1.8, dreh: -0.3 });
      B.stelle(decke('#2e9be8'), s3 + 1, -6, { r: 1.8, dreh: 0.4 });
      B.stelle(zelt('#3fbf4a'), s3, 8, { r: 2, dreh: -0.6, skala: 1.2 });
      B.stelle(zelt('#ff9a1f'), s4 + 1, -8, { r: 2, dreh: 0.6, skala: 1.3 });
      B.stelle(zelt('#8b5cf6'), s4 + 4, 8.6, { r: 2, dreh: -0.5 });
      [[13, -3.4], [s2 - 1, -3.4], [s4 - 1, 3.4], [ende - 8, -3.6]].forEach(([s, off]) => B.stelle(wegweiser(), s, off, { r: 0.7, dreh: 0 }));
      drachen();
      // am Reiseziel: ein großer Heißluftballon, startklar am Boden, und zwei Zelte
      B.stelle(bodenballon(), ende + 7, 7.6, { r: 3, dreh: 0 });
      B.stelle(zelt('#e8353c'), ende + 3, -7, { r: 2, dreh: 0.45, skala: 1.4 });
      B.stelle(zelt('#2e9be8'), ende + 11, -9.5, { r: 2, dreh: 0.3, skala: 1.2 });

      B.tier('busfahrer', 14.6, -5, { hoehe: 2.4 });
      B.tier('maedchen', s1 + 0.6, 4.8, { hoehe: 2.0 });
      B.tier('junge', s1 + 1.8, 7, { hoehe: 2.0 });
      B.tier('junge', s3 + 2.6, -4.6, { hoehe: 1.9 });
      B.tier('eichhorn', s2 + 5, -5, { hoehe: 1.2 });
      B.tier('reh', s3 - 2, -7.6, { hoehe: 2.3, radius: 1.4 });
      B.tier('hase', s4 - 2, -4.6, { hoehe: 1.1 });
      B.tier('lehrerin', ende - 5, 5, { hoehe: 2.4 });
      B.tier('igel', ende - 12, 4.2, { hoehe: 1.0 });

      B.zaun({ d: 4.6, farbe: '#c8935a', pfosten: '#8a5a32', s1: B.ort(1) });
      const tanne = B.tanne(['#1a5a3a', '#6ab860']);
      B.waldband({ nah: [B.baumRund(['#2f7a30', '#a8d84a']), tanne], mittel: [B.baumRund(['#2f7430', '#94c848']), B.pappel(['#2a6a34', '#86bc48'])], fern: [B.baumRund(['#2a6a40', '#7ab458']), B.tanne(['#2a6a5a', '#6aaa80'], { seg: 6 })], n: [36, 72, 96], d: [[10.5, 16], [18, 31], [32, 50]] });
      B.berge({ liste: [[50, -56, 18, 15], [90, 60, 24, 22], [ende + 76, -30, 22, 24]], farbe: '#6a8ab0', grenze: 0.7 });
      B.wiese({ n: 1800, g: B.gras('#43862f', '#74ba3e', '#d8f070', 0.9) });
      B.blumen({ n: 110 });
      B.pflanze(B.busch(['#2f7426', '#a8d84a'], 105, '#ff5a5a'), B.M.laub, { n: 46, dMin: 3, dMax: 12, luft: 2, frei: 0.6, skala: [0.7, 1.3], name: 'busch' });
      B.kiesel();
      B.luft({ pollen: 110, falter: 8, strahlen: true });
      B.wolken(9);
    }

    return {
      himmel: { oben: '#1f72e0', mitte: '#80ccfa', horizont: '#e8f6ff', sonne: [-0.4, 0.44, -0.8], sonnenFarbe: '#fff4b8', wolken: 0.65 },
      nebel: { farbe: '#d8ecee', nah: 38, fern: 130 },
      licht: { himmel: '#e8f4ff', boden: '#7a9a4a', hemi: 1.45, sonne: 2.45, sonnenFarbe: '#fff0c8', stand: [-13, 24, 10], belichtung: 1.0, glanz: 0.3 },
      gelaende: { gras: ['#3e822e', '#6cb23c', '#aad65a'], huegel: 3.8 },
      weg: { farbe: '#a8a4b0', fleck: '#8a8692', rand: '#e0cc98' },
      gastgeber: ['maedchen', 'junge'],
      schenker: 'busfahrer',
      markeAbstand: 30, markeRadius: 15,
      wahrzeichen,
      podest: B.podest('wiese'),
      tor: B.tor('holz'),
      truhe() {
        const g = new T.Group();
        const d = decke('#e8353c'); d.position.set(-3.2, 0, -0.6); g.add(d);
        const w = wegweiser(); w.position.set(3.2, 0, -0.9); g.add(w);
        return g;
      },
      bauen,
    };
  }

  W.register('reiseThema', 'ausflug', baue);
})();
