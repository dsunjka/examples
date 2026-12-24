/* ==========================================================================
   3D-Reise, Kapitel „buecherei“: der Büchergarten.
   Vertrag: js/world3d/reise/engine.js, Baukasten: js/world3d/reise/welt.js.

   Abendlicht, riesige Bücherstapel, aufgeschlagene Bücher mit schwebenden
   Buchstaben, Lesesessel unter Lampen, Herbstbäume, Lampions; am Wegende die
   Bibliothek mit Kuppel. Bücherwurm, Eulen und Lesefreunde.
   ========================================================================== */
(function () {
  'use strict';
  const W = window.LT && window.LT.w3d;
  if (!W) return;
  const TAU = Math.PI * 2;
  const EINBAND = ['#e8453c', '#2e7fd8', '#22a05a', '#ffc21f', '#8b5cf6', '#e8784a'];

  function baue(api) {
    const { T, rng, geo, netz } = api;
    const { kugel, blob, zylinder, kegel, kiste, rohr, faerbe, verlauf, setze, fuege, flach } = geo;
    const B = api.welt;

    const buch = (farbe, y, dreh, b = 1.8, h = 0.34, t = 1.35, x = 0) => [setze(kiste(b, h, t, farbe, 0.04), [x, y + h / 2, 0], [0, dreh, 0]), setze(kiste(b - 0.14, h * 0.62, t + 0.02, '#fff6df', 0), [x + 0.1, y + h / 2, 0], [0, dreh, 0])];
    const stapel = (n, saat = 0) => { const l = []; let y = 0; for (let i = 0; i < n; i++) { const h = 0.26 + ((i * 7 + saat) % 3) * 0.08; l.push(...buch(EINBAND[(i + saat) % 6], y, Math.sin(i * 2.3 + saat) * 0.35, 1.8 - (i % 3) * 0.18, h)); y += h; } return fuege(l); };
    function aufgeschlagen() {
      const l = [setze(kiste(1.6, 0.12, 2.1, '#8b5cf6', 0.04), [-0.78, 0.55, 0], [0, 0, -0.2]), setze(kiste(1.6, 0.12, 2.1, '#8b5cf6', 0.04), [0.78, 0.55, 0], [0, 0, 0.2]), setze(kiste(1.45, 0.16, 1.9, '#fff8e8', 0.04), [-0.73, 0.68, 0], [0, 0, -0.2]), setze(kiste(1.45, 0.16, 1.9, '#fff8e8', 0.04), [0.73, 0.68, 0], [0, 0, 0.2]), zylinder(0.35, 0.55, 0.5, 14, '#a86a36')];
      for (let i = 0; i < 5; i++) [-1, 1].forEach((v) => l.push(setze(kiste(1.0, 0.012, 0.06, '#8a7a9a', 0), [v * 0.74, 0.775, -0.6 + i * 0.3], [0, 0, v * 0.2])));
      return B.bau(l);
    }
    /** schwebende Buchstaben über einem offenen Buch */
    function buchstaben(obj) {
      ['A', 'B', 'C', window.LT.schrift.nurGross() ? 'E' : 'a', 'M', 'O'].forEach((z, i) => {
        const tex = api.textur(96, 96, (c) => { c.font = 'bold 74px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 12; c.strokeStyle = '#ffffff'; c.strokeText(z, 48, 52); c.fillStyle = EINBAND[i]; c.fillText(z, 48, 52); });
        const sp = new T.Sprite(new T.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
        sp.scale.setScalar(0.5);
        obj.add(sp);
        const takt = (t) => { const u = (t * 0.16 + i / 6) % 1, a = i * 2.1 + t * 0.4; sp.position.set(Math.cos(a) * 0.8, 1.0 + u * 2.2, Math.sin(a) * 0.5); sp.material.opacity = Math.sin(u * Math.PI); };
        takt(2);
        if (!W.reducedMotion) api.animiere((dt, t) => takt(t));
      });
    }
    function sessel(farbe) {
      return B.gruppe(B.bau([setze(kiste(1.5, 0.5, 1.2, farbe, 0.2), [0, 0.55, 0]), setze(kiste(1.5, 1.3, 0.35, farbe, 0.16), [0, 1.3, -0.52]), setze(kiste(0.3, 0.75, 1.2, farbe, 0.14), [-0.8, 0.8, 0]), setze(kiste(0.3, 0.75, 1.2, farbe, 0.14), [0.8, 0.8, 0]), setze(zylinder(0.04, 0.05, 2.8, 8, '#c8a050'), [1.35, 0, -0.4]), ...buch('#22a05a', 0.82, 0.4, 0.6, 0.14, 0.45)]),
        B.leuchten([setze(zylinder(0.25, 0.5, 0.45, 16, '#ffe4a0'), [1.35, 2.7, -0.4])], '#ffb040', 0.9));
    }

    function wahrzeichen() {
      const g = new T.Group();
      const wand = '#f4e4cc';
      const l = [setze(kiste(14, 7, 5, wand, 0.2), [0, 3.5, -1]), setze(kiste(15, 0.7, 5.6, '#c8986a', 0.15), [0, 7.3, -1]), setze(zylinder(3.6, 3.6, 2, 26, wand), [0, 7.5, -1]), setze(faerbe(flach(new T.SphereGeometry(3.8, 30, 14, 0, TAU, 0, Math.PI / 2)), '#3a8a9a'), [0, 9.5, -1]), setze(kugel(0.45, '#ffd23f', 10), [0, 13.6, -1]), setze(kiste(9, 0.5, 2.4, '#d8c4a4', 0.1), [0, 0.25, 2.4])];
      [-5.4, -3.2, 3.2, 5.4].forEach((x) => l.push(setze(zylinder(0.42, 0.48, 6.2, 14, '#fff6e8'), [x, 0.5, 2.2])));
      const giebel = new T.Shape();
      giebel.moveTo(-6.4, 0); giebel.lineTo(0, 2.4); giebel.lineTo(6.4, 0); giebel.closePath();
      l.push(setze(faerbe(flach(new T.ExtrudeGeometry(giebel, { depth: 1.2, bevelEnabled: false })), '#c8986a'), [0, 6.8, 1.6]));
      g.add(netz(fuege(l), B.M.fern));
      const hell = [setze(kiste(3.2, 4.2, 0.15, '#ffd87a', 1.5), [0, 2.4, 1.55])];
      [-6.2, -4.3, 4.3, 6.2].forEach((x) => [2.3, 5].forEach((y) => hell.push(setze(kiste(0.9, 1.6, 0.1, '#ffe4a0', 0.4), [x, y, 1.55]))));
      hell.push(setze(kugel(0.8, '#fff0b0', 16), [0, 7.9, 2.85], [0, 0, 0], [1, 1, 0.2]));
      g.add(netz(fuege(hell), B.M.fernLicht, { empfang: false }));
      return g;
    }

    function bauen() {
      const ende = api.ende;
      const s1 = B.ort(0), s2 = B.ort(2), s3 = B.ort(4), s4 = B.ort(5);
      [[s1 + 2, -8, 9, 1.5], [s1 - 1, 7.4, 4, 1.2], [s2 + 2, 9, 11, 1.6], [s3 - 1, -7.4, 6, 1.35], [s3 + 3, 8, 8, 1.4], [s4 + 3, -9, 12, 1.5], [ende - 6, 6.6, 5, 1.2]].forEach(([s, off, n, k], i) => B.stelle(netz(stapel(n, i), B.M.fest, { schatten: true }), s, off, { r: 1.8 * k, skala: k, dreh: i }));
      [[s2, -7.4], [s4 - 1, 7.6]].forEach(([s, off]) => { const b = aufgeschlagen(); const g = B.gruppe(b); buchstaben(g); B.stelle(g, s, off, { r: 2.2, skala: 1.25 }); });
      B.stelle(sessel('#e8453c'), s1 + 3.5, 6, { r: 1.8, dreh: -0.7 });
      B.stelle(sessel('#2e7fd8'), s3 + 1, -5.8, { r: 1.8, dreh: 0.7 });
      B.laternen({ abstand: 13, s0: 10, licht: '#ffdc80', pfahl: '#4a3a5a' });
      B.girlanden([B.ort(1), B.ort(4), ende - 9], ['#ffdc80', '#ff8a6a', '#8fd0ff', '#d8a0ff']);

      B.tier('buecherwurm', 13.4, -4.4, { hoehe: 1.9 });
      B.tier('buecherwurm', s2 + 5, 5.6, { hoehe: 1.6 });
      B.tier('eule', 15, 5.2, { hoehe: 1.6 });
      B.tier('eule', s3 + 4, -5, { y: 2.4, hoehe: 1.3, frei: 0.2 });
      B.tier('maedchen', s1 + 6, -5.2, { hoehe: 2.0 });
      B.tier('junge', s4 + 1, -5.4, { hoehe: 2.0 });
      B.tier('lehrerin', ende - 4, -5.4, { hoehe: 2.4 });
      B.tier('igel', s3 - 3, 5, { hoehe: 1.0 });
      B.tier('hase', ende - 12, 4.4, { hoehe: 1.1 });

      const herbst = [['#a8481a', '#ffb83a'], ['#8a2a2a', '#ff7a4a'], ['#7a6a1a', '#ffd84a']];
      const baeume = herbst.map((f, i) => B.baumLaub(f, { saat: 8 + i }));
      B.waldband({ nah: [baeume[0], baeume[1]], mittel: [B.baumRund(herbst[2]), B.baumRund(herbst[0])], fern: [B.baumRund(['#6a3a4a', '#d8884a'])], n: [30, 66, 90], d: [[11, 17], [18, 31], [32, 50]], toene: ['#ffffff', '#fff0d0', '#ffe0e0'] });
      B.wiese({ n: 1600, g: B.gras('#4a6a2e', '#8aa844', '#e0d878', 0.7), farben: ['#ffffff', '#fff0c0'] });
      B.blumen({ n: 70, farben: ['#ff8a5c', '#ffd23f', '#b98bff', '#ffffff'] });
      // lose Bücher im Gras
      B.pflanze(fuege(buch('#ffffff', 0, 0, 0.62, 0.14, 0.46)), B.M.fest, { n: 46, dMin: 1.9, dMax: 8, luft: 2, frei: 0.4, skala: [0.8, 1.4], farben: ['#ff8a80', '#80b8ff', '#80e0a0', '#ffe080', '#c8a8ff'], name: 'buecher', stueck: 60 });
      B.kiesel(['#ffe8c8', '#e8d0b8']);
      B.luft({ gluehen: 70, pollen: 40, falter: 3, blaetter: ['#ffb83a', '#ff7a4a', '#ffd84a'], strahlen: true, strahlFarbe: '#ffd090', funkelFarbe: '#ffe890' });
      B.wolken(5, '#ffe0d8');
    }

    return {
      himmel: { oben: '#3a4ab0', mitte: '#b08ad0', horizont: '#ffd8a8', sonne: [-0.4, 0.18, -0.9], sonnenFarbe: '#ffc878', wolken: 0.45, sterne: 0.3 },
      nebel: { farbe: '#e8bca8', nah: 36, fern: 122 },
      licht: { himmel: '#f0dcff', boden: '#8a6a3a', hemi: 1.5, sonne: 2.2, sonnenFarbe: '#ffcc90', stand: [-16, 18, 9], belichtung: 1.02 },
      gelaende: { gras: ['#566a2e', '#83923a', '#bcae52'], huegel: 3 },
      weg: { farbe: '#c89a78', fleck: '#a87858', rand: '#e8c890' },
      gastgeber: ['buecherwurm', 'eule'],
      schenker: 'buecherwurm',
      markeAbstand: 28, markeRadius: 13,
      wahrzeichen,
      podest: B.podest('buch'),
      tor: B.tor('buecher'),
      portal: ['#fff0c0', '#ffb060'],
      truhe() {
        const g = new T.Group();
        [[-3.1, -0.6, 4, 0], [3.0, -0.9, 6, 2], [2.3, -2.1, 3, 4]].forEach(([x, z, n, s]) => { const m = netz(stapel(n, s), B.M.fest, { schatten: true }); m.position.set(x, 0, z); m.scale.setScalar(0.75); g.add(m); });
        return g;
      },
      bauen,
    };
  }

  W.register('reiseThema', 'buecherei', baue);
})();
