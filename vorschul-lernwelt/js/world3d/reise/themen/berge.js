/* ==========================================================================
   3D-Reise, Kapitel „berge“: hoch oben in den Bergen.
   Vertrag: js/world3d/reise/engine.js, Baukasten: js/world3d/reise/welt.js.

   Bergwiesen mit Enzian, Tannen und Felsen, Almhütte, Wasserfall, Bergsee,
   Seilbahn mit bunten Gondeln; am Wegende der große Gipfel mit Gipfelkreuz
   und flatternder Fahne. Adler, Hasen, Bären.
   ========================================================================== */
(function () {
  'use strict';
  const W = window.LT && window.LT.w3d;
  if (!W) return;
  const TAU = Math.PI * 2;

  function baue(api) {
    const { T, rng, geo, netz } = api;
    const { kugel, blob, zylinder, kegel, kiste, rohr, faerbe, verlauf, setze, fuege, flach } = geo;
    const B = api.welt;
    const schnee = new T.Color('#f4f8ff'), stein = new T.Color('#8a90a0');

    const edelweiss = () => { const l = [zylinder(0.02, 0.025, 0.28, 5, '#6a9a4a')]; for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU; l.push(setze(faerbe(flach(new T.OctahedronGeometry(1, 0)), '#fbfbf2'), [Math.cos(a) * 0.1, 0.3, Math.sin(a) * 0.1], [0, -a, 0], [0.12, 0.025, 0.04])); } l.push(setze(kugel(0.045, '#ffd23f', 6), [0, 0.33, 0])); return fuege(l); };

    /** Seilbahn: zwei Masten, Seil, fahrende Gondeln */
    function seilbahn(s0, s1, off) {
      const a = api.punkt(s0, off), b = api.punkt(s1, off);
      const A = new T.Vector3(a.x, api.boden(a.x, a.z) + 6.5, a.z), E = new T.Vector3(b.x, api.boden(b.x, b.z) + 9, b.z);
      const l = [];
      [A, E].forEach((p) => {
        const y = api.boden(p.x, p.z);
        l.push(setze(zylinder(0.14, 0.3, p.y - y + 0.2, 8, '#8a94a8'), [p.x, y - 0.1, p.z]), setze(kiste(1.4, 0.22, 0.22, '#5a647a', 0.05), [p.x, p.y + 0.15, p.z]));
      });
      l.push(rohr([[A.x, A.y, A.z], [(A.x + E.x) / 2, (A.y + E.y) / 2 - 0.5, (A.z + E.z) / 2], [E.x, E.y, E.z]], 0.035, '#3a3a48', 24, 4));
      api.add(B.bau(l));
      ['#e8453c', '#ffc21f', '#2e7fd8'].forEach((f, i) => {
        const g = B.bau([setze(kiste(1.15, 1.0, 0.95, f, 0.22), [0, -1.35, 0]), setze(kiste(0.85, 0.4, 0.99, '#dff6ff', 0.08), [0, -1.2, 0]), setze(zylinder(0.05, 0.05, 0.85, 5, '#3a3a48'), [0, -0.85, 0]), setze(kiste(1.2, 0.14, 1.0, '#ffffff', 0.05), [0, -0.8, 0])], B.M.glanz);
        api.add(g);
        const setzeAuf = (u) => { g.position.lerpVectors(A, E, u); g.position.y -= Math.sin(Math.PI * u) * 0.5; };
        setzeAuf(i / 3 + 0.1);
        if (!W.reducedMotion) api.animiere((dt, t) => setzeAuf((i / 3 + 0.1 + t * 0.025) % 1));
      });
    }
    const gipfelGeo = (r, h, saat) => {
      const g = new T.ConeGeometry(r, h, 11, 7).translate(0, h / 2, 0);
      const p = g.attributes.position;
      for (let k = 0; k < p.count; k++) {
        const u = p.getY(k) / h;
        if (u > 0.98) continue;
        const w = 1 + Math.sin(p.getX(k) * 1.3 + saat) * Math.sin(p.getZ(k) * 1.6 + u * 9) * 0.18;
        p.setXYZ(k, p.getX(k) * w, p.getY(k), p.getZ(k) * w);
      }
      const ni = flach(g);
      ni.computeVertexNormals();
      return faerbe(ni, (x, y, z) => (y > h * (0.58 + Math.sin(Math.atan2(z, x) * 7) * 0.07) ? '#ffffff' : y > h * 0.25 ? '#8a90a8' : '#6a8a5a'));
    };

    function wahrzeichen() {
      const g = new T.Group();
      g.add(netz(fuege([gipfelGeo(13, 21, 1), setze(gipfelGeo(8, 13, 4), [-9, 0, 2]), setze(gipfelGeo(7, 11, 7), [9.5, 0, 2])]), B.M.fern));
      g.add(netz(fuege([setze(kiste(0.45, 4.2, 0.45, '#8a5a2a', 0.08), [0, 22.4, 0]), setze(kiste(2.6, 0.45, 0.45, '#8a5a2a', 0.08), [0, 23.4, 0]), setze(zylinder(0.07, 0.07, 3, 5, '#e8e8f0'), [1.5, 19.6, 1.2])]), B.M.fern));
      g.add(netz(setze(kugel(0.55, '#ffe08a', 10), [0, 23.4, 0.35]), B.M.fernLicht, { empfang: false }));
      const fahne = netz(faerbe(flach(new T.PlaneGeometry(2.4, 1.3, 8, 3).translate(1.2, 0, 0)), '#e8353c'), api.stoff({ doppel: true, leuchten: 0.25, leuchtFarbe: '#e8353c', nebelMax: 0.4 }), { empfang: false });
      fahne.position.set(1.5, 22, 1.2);
      g.add(fahne);
      const p = fahne.geometry.attributes.position, x0 = Float32Array.from(p.array);
      if (!W.reducedMotion) api.animiere((dt, t) => { for (let i = 0; i < p.count; i++) p.setZ(i, x0[i * 3 + 2] + Math.sin(x0[i * 3] * 2.6 - t * 6) * 0.14 * x0[i * 3]); p.needsUpdate = true; });
      return g;
    }

    function bauen() {
      const ende = api.ende;
      const s1 = B.ort(0), s2 = B.ort(2), s3 = B.ort(4), s4 = B.ort(5);
      const huette = (s, off) => { const h = B.stelleHaus(s, off, { wand: '#b8763c', dach: '#7a3a2a', tuer: '#5a3420', breit: 3.8, hoch: 2.2, tief: 3 }); h.add(B.bau([setze(kiste(4.2, 0.14, 0.7, '#8a5228', 0.04), [0, 1.62, 1.8]), ...[-1.9, -0.95, 0, 0.95, 1.9].map((x) => setze(kugel(0.17, '#e8353c', 8), [x, 1.8, 2.0]))])); return h; };
      huette(s1 + 2, -9);
      B.wasserfall(s2, 9.5, { hoch: 7.5, breit: 2.6, fels: '#8a90a4', gruen: '#6ab04a' });
      B.teich(s3, -7.6, 3, { tief: '#1a6ab0', flach: '#68d8e8' });
      huette(s4 + 2, 9.5);
      seilbahn(s1, s3 + 6, -13);

      // Bewohner
      [[14, -4.4, 2.6], [s3 + 2, 4.6, 3.1], [ende - 20, -4.8, 2.4]].forEach(([s, off, y], i) => {
        B.tier('adler', s, off * 1.3, {
          y: api.boden(api.punkt(s, off).x, -s) + y, hoehe: 1.5, radius: 1.1, frei: 0.3,
          update(dt, t, b) {
            if (W.reducedMotion) return;
            const a = t * 0.55 + i * 2;
            // weite Kreise, das Gesicht bleibt dem Kind zugewandt
            b.figur.position.set(Math.cos(a) * 2.1, Math.sin(t * 1.3 + i) * 0.35, Math.sin(a) * 1.2);
            b.figur.rotation.y = -Math.sin(a) * 0.55;
          },
        });
      });
      B.herde('hase', 13, 5.4, 3, { hoehe: 1.05, radius: 0.7 });
      B.tier('baer', s2 + 5, -6, { hoehe: 2.2, radius: 1.3, hop: 0.35 });
      B.herde('schaf', s3 - 3, 7.2, 3, { hoehe: 1.3 });
      B.tier('kuh', s4 - 1, -6.4, { hoehe: 2.0, radius: 1.3, hop: 0.35 });
      B.tier('hase', ende - 8, 3.6, { hoehe: 1.1 });

      // Berge ringsum, Tannen, Felsen, Alpenblumen
      B.berge({ liste: [[30, -52, 20, 24], [62, 58, 24, 30], [96, -60, 26, 28], [ende + 70, 40, 22, 30], [ende + 74, -34, 20, 26], [8, 56, 18, 20]], farbe: '#6a7aa8' });
      const t1 = B.tanne(['#155a3a', '#6ac060']), t2 = B.tanne(['#1a6a4a', '#8ad470'], { seg: 9 });
      B.waldband({ nah: [t1, t2], mittel: [B.tanne(['#1a5a44', '#62b070'], { seg: 8 })], fern: [B.tanne(['#2a6a5a', '#6aaa80'], { seg: 6 })], n: [30, 70, 100], d: [[9, 15], [17, 30], [31, 46]] });
      B.pflanze(B.fels('#8ab858', '#8a8e9c', 1, 3), B.M.stein, { n: 70, dMin: 3, dMax: 16, luft: 3, frei: 0.8, skala: [0.5, 2.3], name: 'fels', schatten: false });
      B.wiese({ g: B.gras('#3a7a3a', '#6ab44a', '#c8ee80', 0.8), n: 1900, farben: ['#ffffff', '#e0ffd0', '#fff6b0'] });
      B.pflanze(edelweiss(), B.M.krautig, { n: 110, dMin: 1.8, dMax: 7, luft: 0.8, frei: 0.2, skala: [1, 1.8], name: 'edelweiss', stueck: 60, hebe: 0 });
      B.blumen({ n: 80, farben: ['#3a6aff', '#5a8aff', '#ffffff', '#ff8ab8', '#ffe14a'] });
      B.kiesel(['#ffffff', '#d8e0f0', '#c8c8d8']);
      B.zaun({ d: 4.8, farbe: '#c8935a', pfosten: '#8a5a32', s1: s2 });
      B.luft({ pollen: 110, falter: 7, strahlen: true });
      B.wolken(9);
    }

    return {
      himmel: { oben: '#1f5ec8', mitte: '#6abaf4', horizont: '#e4f2ff', sonne: [-0.5, 0.45, -0.74], sonnenFarbe: '#fff6d0', wolken: 0.7 },
      nebel: { farbe: '#cfe2f6', nah: 36, fern: 128 },
      licht: { himmel: '#e0eeff', boden: '#5a7a4a', hemi: 1.5, sonne: 2.4, sonnenFarbe: '#fff0d0', stand: [-14, 24, 9], belichtung: 0.96, glanz: 0.2 },
      gelaende: {
        gras: ['#35783c', '#64a846', '#a4d062'], huegel: 7,
        farbe(c, x, z, d, s) { const y = api.boden(x, z) - api.basis(s); if (y > 4.2) c.lerp(schnee, Math.min(1, (y - 4.2) * 0.6)); else if (y > 2.6) c.lerp(stein, 0.7); },
      },
      weg: { farbe: '#c8b49a', fleck: '#a08a72', rand: '#88b050' },
      gastgeber: ['hase', 'baer'],
      schenker: 'adler',
      markeAbstand: 30, markeRadius: 14,
      wahrzeichen,
      podest: B.podest('stein'),
      tor: B.tor('stein'),
      truhe() {
        const g = new T.Group();
        [[-3.2, -0.8, 2.4], [3.1, -0.4, 2], [2.4, -2, 1.4]].forEach(([x, z, k], i) => { const m = netz(B.fels('#8ab858', '#8a8e9c', 1, i), B.M.stein, { schatten: true }); m.position.set(x, 0, z); m.scale.setScalar(k); g.add(m); });
        return g;
      },
      bauen,
    };
  }

  W.register('reiseThema', 'berge', baue);
})();
