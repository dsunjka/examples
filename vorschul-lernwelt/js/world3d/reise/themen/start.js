/* ==========================================================================
   3D-Reise, Kapitel „start“ (Federmappe): der Weg zur Schule.
   Vertrag: js/world3d/reise/engine.js, Baukasten: js/world3d/reise/welt.js.

   Morgensonne, Häuser mit Gärten, Zebrastreifen, riesige Buntstifte, Bälle,
   Luftballons; am Wegende die geöffnete Riesen-Federmappe vor dem Dorf.
   ========================================================================== */
(function () {
  'use strict';
  const W = window.LT && window.LT.w3d;
  if (!W) return;
  const TAU = Math.PI * 2;
  const BUNT = ['#e8353c', '#ff9a1f', '#ffd21f', '#3fbf4a', '#2e9be8', '#8b5cf6'];

  function baue(api) {
    const { T, rng, geo, netz } = api;
    const { kugel, blob, zylinder, kegel, kiste, rohr, faerbe, verlauf, setze, fuege, flach } = geo;
    const B = api.welt;

    /** Buntstift, Spitze oben */
    const stift = (farbe, h = 2.4, r = 0.24) => fuege([
      zylinder(r, r, h, 6, farbe), setze(zylinder(r * 0.42, r, r * 1.6, 6, '#ffd9a0'), [0, h, 0]), setze(kegel(r * 0.42, r * 0.75, 6, farbe), [0, h + r * 1.6, 0]),
      setze(zylinder(r * 1.04, r * 1.04, 0.14, 6, '#ffffff'), [0, 0.35, 0]),
    ]);
    function ball(farbe, r = 0.6) {
      const a = new T.Color(farbe), w = new T.Color('#ffffff');
      return fuege([setze(faerbe(flach(new T.SphereGeometry(r, 18, 12)), (x, y, z) => (Math.floor((Math.atan2(z, x) / TAU + 0.5) * 6) % 2 ? a : w)), [0, r, 0])]);
    }
    const ballon = (farbe) => fuege([setze(kugel(0.5, farbe, 14), [0, 3, 0], [0, 0, 0], [1, 1.18, 1]), setze(kegel(0.1, 0.14, 6, farbe), [0, 2.32, 0]), zylinder(0.015, 0.015, 2.4, 4, '#ffffff')]);

    function wahrzeichen() {
      const g = new T.Group();
      // Riesen-Federmappe: offene Schale mit Stiften, die herausschauen
      // hoch gebaut, damit das Gesicht über Tor und Schild herausschaut
      const l = [setze(kiste(13, 9, 2.6, '#e8454c', 0.9), [0, 4.5, 0]), setze(kiste(13.4, 0.7, 2.9, '#ffd23f', 0.3), [0, 9, 0]), setze(faerbe(flach(new T.TorusGeometry(0.7, 0.2, 8, 20)), '#d0d8e8'), [6.9, 8.2, 1.2])];
      BUNT.forEach((f, i) => l.push(setze(stift(f, 4.4 + (i % 3) * 0.9, 0.75), [-5 + i * 2, 7.4, 0], [0, 0, (i - 2.5) * -0.045])));
      // Gesicht wie bei den Figuren: große Augen mit dunklen Pupillen und Glanzpunkt, Bäckchen, Lächeln
      [-2.1, 2.1].forEach((x) => l.push(
        setze(kugel(1.05, '#ffffff', 18), [x, 6.9, 1.3], [0, 0, 0], [1, 1.12, 0.4]),
        setze(kugel(0.66, '#22182e', 16), [x * 0.95, 6.8, 1.68], [0, 0, 0], [1, 1.12, 0.35]),
        setze(kugel(0.22, '#ffffff', 10), [x * 0.95 + 0.24, 7.1, 1.92], [0, 0, 0], [1, 1, 0.3]),
        setze(kugel(0.55, '#ff9aa8', 12), [x * 1.9, 5.5, 1.3], [0, 0, 0], [1.2, 0.7, 0.2])));
      l.push(rohr([[-1.9, 5.3, 1.4], [-1.1, 4.45, 1.45], [0, 4.15, 1.45], [1.1, 4.45, 1.45], [1.9, 5.3, 1.4]], 0.24, '#5a0c1c', 24, 8));
      g.add(netz(fuege(l), B.M.fern));
      return g;
    }

    function bauen() {
      const ende = api.ende;
      const s1 = B.ort(0), s2 = B.ort(2), s3 = B.ort(4), s4 = B.ort(5);
      const wand = ['#ffe2b8', '#cfe8ff', '#ffd4e0', '#e0f4c8', '#fff0b0'], dach = ['#e8503c', '#4a7ac8', '#3a9a5a', '#8a5ac0', '#d87a2a'];
      [[s1 + 2, -9.6], [s2 + 1, 9.8], [s3 - 1, -10], [s4 + 3, 9.6], [ende - 3, -10.4], [13, 10.4]].forEach(([s, off], i) => B.stelleHaus(s, off, { wand: wand[i % 5], dach: dach[i % 5], breit: 3.2 }));
      [[s1, 5.6, 0, 1.2], [s1 + 0.7, 6.3, 2, 1.0], [s2 + 4, -6, 4, 1.25], [s3 + 3, 6, 1, 1.1], [s3 + 3.6, 6.8, 5, 0.95], [ende - 8, -5.8, 3, 1.15]].forEach(([s, off, f, k]) => B.stelle(B.bau([stift(BUNT[f])]), s, off, { r: 0.7, skala: k, dreh: s }));
      [[s2, -5, '#e8353c'], [s4 - 1, -5.2, '#2e9be8'], [15, 4.8, '#3fbf4a']].forEach(([s, off, f]) => B.stelle(B.bau([ball(f)], B.M.glanz), s, off, { r: 0.9 }));
      [[s1 + 4, -5, 0], [s2 - 2, 5, 3], [s4 + 1, 5.4, 4], [ende - 12, 5, 1]].forEach(([s, off, f]) => { const b = B.stelle(B.bau([ballon(BUNT[f])], B.M.glanz), s, off, { r: 0.5 }); B.schwebe(b, 0.18, 1.3); });
      B.girlanden([B.ort(1), B.ort(4)]);
      // Zebrastreifen
      const z = [];
      [s1 - 1.2, s3 - 1.2].forEach((s) => { for (let i = -2; i <= 2; i++) { const p = api.punkt(s, i * 0.5); z.push(setze(kiste(0.3, 0.02, 1.5, '#ffffff', 0), [p.x, api.boden(p.x, p.z) + 0.05, p.z])); } });
      api.add(B.bau(z, B.M.fest, false));

      B.tier('junge', 13.4, -4.6, { hoehe: 2.1 });
      B.tier('maedchen', 14.8, 5.6, { hoehe: 2.1 });
      B.tier('maedchen', ende - 17, -5, { hoehe: 2.1 });
      B.herde('hase', s2 + 5, -6.4, 3, { hoehe: 1.0, radius: 0.7 });
      B.tier('eichhorn', s3 + 5, -5.4, { hoehe: 1.2 });
      B.tier('igel', s4 - 3, 5, { hoehe: 1.0 });
      B.tier('busfahrer', s1 + 5.4, 6.4, { hoehe: 2.3 });

      B.zaun({ d: 5.2 });
      const apfel = B.baumLaub(['#2a7a2e', '#8fd040'], { frucht: '#f0353a', saat: 4 });
      B.waldband({ nah: [apfel, B.baumRund(['#2f7a30', '#a8d84a'])], mittel: [B.baumRund(['#2f7430', '#94c848']), B.pappel(['#2a6a34', '#86bc48'])], fern: [B.baumRund(['#2a6a40', '#7ab458'])], n: [30, 70, 90], d: [[13, 18], [19, 32], [32, 50]] });
      B.wiese({ n: 1700, g: B.gras('#4a8a2e', '#86c43c', '#e0f078', 0.8) });
      B.blumen({ n: 110 });
      B.pflanze(B.busch(['#2f7426', '#a8d84a'], 80, '#ff86c4'), B.M.laub, { n: 46, dMin: 3, dMax: 13, luft: 2, frei: 0.6, skala: [0.7, 1.2], name: 'busch' });
      B.kiesel();
      B.luft({ pollen: 100, falter: 7, strahlen: true });
      B.wolken(7);
    }

    return {
      himmel: { oben: '#3a86e8', mitte: '#9ad8fc', horizont: '#fff2d8', sonne: [-0.5, 0.26, -0.82], sonnenFarbe: '#ffe8a0', wolken: 0.55 },
      nebel: { farbe: '#e8eed8', nah: 36, fern: 122 },
      licht: { himmel: '#eaf4ff', boden: '#8a8a4a', hemi: 1.45, sonne: 2.4, sonnenFarbe: '#ffe4b8', stand: [-15, 20, 10], belichtung: 1.0, glanz: 0.3 },
      gelaende: { gras: ['#43862f', '#70b63e', '#acd65c'], huegel: 2.8 },
      weg: { farbe: '#b8b4c0', fleck: '#94909e', rand: '#e8d8b0' },
      gastgeber: ['hase', 'junge'],
      schenker: 'lehrerin',
      markeAbstand: 28, markeRadius: 12,
      wahrzeichen,
      podest: B.podest('holz'),
      tor: B.tor('ballon'),
      truhe() {
        const g = new T.Group();
        [[-3.1, -0.6, 0], [3.0, -0.8, 4], [2.4, -1.9, 2]].forEach(([x, z, f]) => { const m = B.bau([stift(BUNT[f], 1.8)]); m.position.set(x, 0, z); g.add(m); });
        return g;
      },
      bauen,
    };
  }

  W.register('reiseThema', 'start', baue);
})();
