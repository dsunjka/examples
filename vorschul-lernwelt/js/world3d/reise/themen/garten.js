/* ==========================================================================
   3D-Reise, Kapitel „garten“: der Zaubergarten.
   Vertrag: js/world3d/reise/engine.js, Baukasten: js/world3d/reise/welt.js.

   Gemüsebeete mit Möhren und Salat, riesige Blumen, Sonnenblumen,
   Gießkannen, Rosenbögen, Seerosenteich, Gewächshaus, Vogelhäuschen; am
   Wegende das gläserne Palmenhaus. Igel, Bienen, Hasen, Frösche.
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

    /** Riesenblume */
    function riesenblume(farbe, h) {
      const l = [rohr([[0, 0, 0], [0.18, h * 0.5, 0], [0, h, 0.1]], 0.09, '#4a9a34', 12, 6), setze(kugel(1, '#62b83a', 8), [0.38, h * 0.38, 0], [0, 0, 0.55], [0.5, 0.06, 0.24]), setze(kugel(1, '#62b83a', 8), [-0.3, h * 0.6, 0], [0, 0, -0.55], [0.44, 0.06, 0.22])];
      for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; l.push(setze(kugel(1, farbe, 10), [Math.cos(a) * 0.5, h + Math.sin(a) * 0.5, 0.08], [0, 0, a], [0.4, 0.24, 0.1])); }
      l.push(setze(kugel(0.34, '#ffd21f', 14), [0, h, 0.2], [0, 0, 0], [1, 1, 0.55]));
      return fuege(l);
    }
    const moehre = () => fuege([setze(kegel(0.13, 0.3, 8, '#ff7a1f'), [0, 0.14, 0], [Math.PI, 0, 0]), ...[0, 1, 2, 3].map((i) => setze(kegel(0.035, 0.36, 4, '#4ab83a'), [0, 0.12, 0], [Math.sin(i * 1.7) * 0.5, 0, Math.cos(i * 1.7) * 0.5]))]);
    const salat = () => fuege([setze(blob(0.22, 1, 0.3, 2), [0, 0.14, 0], [0, 0, 0], [1, 0.75, 1]), setze(blob(0.13, 1, 0.25, 5), [0, 0.27, 0])].map((g, i) => faerbe(g, i ? '#c8f080' : '#7ac848')));
    function beet(art) {
      const l = [setze(kiste(3.2, 0.3, 1.9, '#6a4228', 0.08), [0, 0.15, 0])];
      [-1.65, 1.65].forEach((x) => l.push(setze(kiste(0.14, 0.42, 2.04, '#c98a4c', 0.04), [x, 0.21, 0])));
      [-1, 1].forEach((z) => l.push(setze(kiste(3.3, 0.42, 0.14, '#b0743a', 0.04), [0, 0.21, z])));
      for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) l.push(setze((art ? salat : moehre)(), [-1.2 + i * 0.6, 0.3, -0.55 + j * 0.55]));
      return B.bau(l);
    }
    function giesskanne() {
      return B.bau([zylinder(0.5, 0.55, 0.85, 18, '#2e9be8'), setze(faerbe(flach(new T.TorusGeometry(0.42, 0.07, 8, 18, Math.PI)), '#1f7ac8'), [-0.45, 0.55, 0], [0, 0, Math.PI / 2]), rohr([[0.45, 0.25, 0], [0.9, 0.6, 0], [1.2, 0.98, 0]], 0.09, '#2e9be8', 8, 8), setze(kegel(0.2, 0.22, 12, '#1f7ac8'), [1.3, 1.08, 0], [0, 0, 2.3]), setze(faerbe(flach(new T.TorusGeometry(0.32, 0.06, 8, 16, Math.PI)), '#1f7ac8'), [0, 0.85, 0])], B.M.glanz);
    }
    function vogelhaus() {
      const h = B.gruppe(B.bau([zylinder(0.09, 0.11, 2.2, 8, '#8a5a32'), setze(kiste(0.8, 0.65, 0.7, '#ffd890', 0.06), [0, 2.5, 0]), setze(kegel(0.7, 0.55, 4, '#e8503c').rotateY(Math.PI / 4), [0, 2.82, 0]), setze(kugel(0.14, '#4a2a18', 10), [0, 2.52, 0.34], [0, 0, 0], [1, 1, 0.3]), setze(zylinder(0.02, 0.02, 0.25, 5, '#8a5a32'), [0, 2.3, 0.45], [Math.PI / 2, 0, 0])]));
      return h;
    }

    function wahrzeichen() {
      const g = new T.Group();
      const l = [setze(kiste(17, 1.2, 7, '#e8d8c0', 0.2), [0, 0.6, -1])];
      const rippe = (r, x, y, n) => { for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI; l.push(setze(faerbe(flach(new T.TorusGeometry(r, 0.14, 6, 28, Math.PI)), '#f4fff8'), [x, y, -1], [0, a, 0])); } l.push(setze(faerbe(flach(new T.TorusGeometry(r, 0.16, 6, 36).rotateX(Math.PI / 2)), '#f4fff8'), [x, y, -1]), setze(faerbe(flach(new T.TorusGeometry(r * 0.7, 0.12, 6, 30).rotateX(Math.PI / 2)), '#f4fff8'), [x, y + r * 0.71, -1])); };
      rippe(6, 0, 6, 6); rippe(3.4, -8, 3, 4); rippe(3.4, 8, 3, 4);
      l.push(setze(zylinder(6, 6, 5, 30, '#d8f4e8'), [0, 1, -3.4], [0, 0, 0], [1, 1, 0.55]), setze(kugel(0.5, '#ffd23f', 12), [0, 12.3, -1]));
      g.add(netz(fuege(l), B.M.fern));
      const glas = new T.Mesh(new T.SphereGeometry(5.95, 32, 14, 0, TAU, 0, Math.PI / 2), new T.MeshBasicMaterial({ color: '#bff0ff', transparent: true, opacity: 0.32, depthWrite: false, fog: false }));
      glas.position.set(0, 6, -1);
      g.add(glas);
      const gruen = [];
      [[-3, 3.4, 0, 1.9], [2.6, 3.8, -0.4, 2.2], [0, 5.8, -1.5, 2], [-8, 2.8, -0.4, 1.7], [8, 2.6, -0.4, 1.6]].forEach(([x, y, z, r], i) => gruen.push(B.krone(x, y, z, r, '#1f6a3a', '#8fe06a', 1, 110 + i)));
      g.add(netz(fuege(gruen), B.M.fern));
      const hell = [setze(kiste(2.8, 3.4, 0.2, '#ffe08a', 1.2), [0, 2.7, 2.55])];
      [-5, -3, 3, 5].forEach((x) => hell.push(setze(kugel(0.45, '#ffe8a0', 10), [x, 3, 2.55], [0, 0, 0], [1, 1.3, 0.3])));
      g.add(netz(fuege(hell), B.M.fernLicht, { empfang: false }));
      return g;
    }

    function bauen() {
      const ende = api.ende;
      const s1 = B.ort(0), s2 = B.ort(2), s3 = B.ort(4), s4 = B.ort(5);
      B.stelle(beet(0), s1 + 1, -6.8, { r: 2.2, dreh: 0.55 });
      B.stelle(beet(1), s1 + 3, 6.6, { r: 2.2, dreh: -0.55 });
      B.teich(s2 + 1, -8, 3.2);
      B.stelle(beet(1), s3, -6.6, { r: 2.2, dreh: 0.55 });
      B.stelle(beet(0), s4, 7, { r: 2.2, dreh: -0.55 });
      B.stelle(giesskanne(), s1 - 1, 5, { r: 1.2, dreh: -0.6, skala: 1.2 });
      B.stelle(giesskanne(), s3 + 3, -4.8, { r: 1.2, dreh: 2.4, skala: 1.1 });
      B.stelle(vogelhaus(), s2 - 2, 5.6, { r: 0.8 });
      B.stelle(vogelhaus(), s4 + 3, -5.4, { r: 0.8 });
      const bogen = B.tor('hecke', { blueten: ['#ff86c4', '#ffd23f', '#ffffff'] });
      [B.ort(1), ende - 9].forEach((s) => { const b = bogen(); b.position.set(api.x(s), api.basis(s), -s); api.add(b); B.nurVorn(b, s, 3); });
      const farben = ['#ff6fa8', '#b98bff', '#ff8a3a', '#6fc8ff', '#ff5f6d'];
      [[13, -7.6, 3.2], [15, 7.8, 2.8], [s1 + 6, -9, 4], [s2 + 5, 8, 3.6], [s3 + 2, 8.6, 4.2], [s3 - 3, -9, 3], [s4 + 2, -8.6, 3.8], [ende - 4, 7.4, 3.4], [ende - 12, -7.6, 3]].forEach(([s, off, h], i) => B.stelle(B.bau([riesenblume(farben[i % 5], h)]), s, off, { r: 1.2, dreh: off < 0 ? 0.3 : -0.3 }));

      B.tier('igel', 13.6, -4.2, { hoehe: 1.2 });
      B.tier('igel', s3 - 1, 4.8, { hoehe: 1.0 });
      B.herde('hase', s1 + 5, 6.2, 3, { hoehe: 1.05, radius: 0.7 });
      B.tier('frosch', s2 + 1, -5, { hoehe: 0.95 });
      B.tier('frosch', s2 - 1.4, -6, { hoehe: 0.8 });
      B.tier('baeuerin', s4 - 2, -4.8, { hoehe: 2.3 });
      B.tier('eichhorn', ende - 7, -4.6, { hoehe: 1.2 });
      [[14.6, 4.6], [s2 + 3, 4.4], [s4 + 1, -4.4], [ende - 11, 4.6]].forEach(([s, off], i) => {
        const p = api.punkt(s, off);
        B.tier('biene', s, off, {
          y: api.boden(p.x, p.z) + 1.1, hoehe: 0.85, radius: 0.8, dreh: 0, frei: 0.2,
          update(dt, t, b) { if (W.reducedMotion) return; const a = t * 0.9 + i * 2; b.figur.position.set(Math.cos(a) * 0.8, Math.sin(t * 2.6) * 0.18, Math.sin(a) * 0.55); b.figur.rotation.y = Math.atan2(-Math.sin(a) * 0.8, Math.cos(a) * 0.55); },
        });
      });

      B.zaun({ d: 10.6 });
      B.waldband({ nah: [B.baumLaub(['#2a7a2e', '#9fe050'], { frucht: '#ff9a1f', saat: 15 }), B.baumRund(['#c85a8a', '#ffc0d8'], 16)], mittel: [B.baumRund(['#2f7430', '#94c848']), B.baumRund(['#b86a9a', '#f8c8e0'], 17)], fern: [B.baumRund(['#2a6a40', '#7ab458'])], n: [30, 64, 90], d: [[12, 17], [18, 31], [32, 50]] });
      B.pflanze(B.busch(['#2f7426', '#a8d84a'], 100, '#ff86c4'), B.M.laub, { n: 60, dMin: 3, dMax: 11, luft: 2, frei: 0.6, skala: [0.8, 1.4], name: 'busch' });
      B.wiese({ n: 1800, g: B.gras('#3f8a2e', '#72c23c', '#d4f468', 0.9) });
      B.blumen({ n: 170, farben: ['#ff6fa8', '#ffffff', '#ffe14a', '#b98bff', '#ff8a5c', '#6fc8ff', '#ff3a5a'] });
      B.kiesel(['#ffffff', '#ffe8d8']);
      B.luft({ pollen: 150, falter: 12, strahlen: true });
      B.wolken(6);
    }

    return {
      himmel: { oben: '#2f86e4', mitte: '#98dcf8', horizont: '#fff6d8', sonne: [-0.44, 0.38, -0.81], sonnenFarbe: '#fff2a8', wolken: 0.6 },
      nebel: { farbe: '#e0f2d0', nah: 34, fern: 118 },
      licht: { himmel: '#e8f8ff', boden: '#6a9a4a', hemi: 1.5, sonne: 2.4, sonnenFarbe: '#ffecc0', stand: [-13, 23, 10], belichtung: 1.0, glanz: 0.36 },
      gelaende: { gras: ['#388030', '#62b23e', '#a4da58'], huegel: 2.6 },
      weg: { farbe: '#e0b888', fleck: '#c0905c', rand: '#90bc48' },
      gastgeber: ['igel', 'hase'],
      schenker: 'igel',
      markeAbstand: 28, markeRadius: 14,
      wahrzeichen,
      podest: B.podest('beet'),
      tor: B.tor('hecke'),
      truhe() {
        const g = new T.Group();
        const k = giesskanne(); k.position.set(-3.1, 0, -0.8); k.rotation.y = -0.4; g.add(k);
        [[3.1, -0.9, '#ff6fa8', 2], [2.2, -2.1, '#b98bff', 2.6], [-2.4, -2.1, '#ff8a3a', 2.4]].forEach(([x, z, f, h]) => { const m = B.bau([riesenblume(f, h)]); m.position.set(x, 0, z); g.add(m); });
        return g;
      },
      bauen,
    };
  }

  W.register('reiseThema', 'garten', baue);
})();
