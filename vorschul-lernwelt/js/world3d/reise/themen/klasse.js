/* ==========================================================================
   3D-Reise, Kapitel „klasse“: der Schulhof.
   Vertrag: js/world3d/reise/engine.js, Baukasten: js/world3d/reise/welt.js.

   Pflasterweg, Hüpfkästchen, Klettergerüst mit Rutsche, Schaukel, Tafel,
   Schultüten, Zahlenwürfel; am Wegende das große Schulhaus mit Uhrturm.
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
    const hof = new T.Color('#c8bcae'); // gepflasterter Hof neben dem Weg

    /** Schultüte: lange Tüte mit Stern, oben gerafftes Krepppapier mit Schleife, leicht angelehnt */
    function tuete(farbe, band) {
      const tuch = '#' + new T.Color(band).lerp(new T.Color('#ffffff'), 0.3).getHexString();
      const tuete0 = flach(new T.ConeGeometry(0.5, 1.9, 10, 20, true, Math.PI / 10).translate(0, 0.95, 0).rotateX(Math.PI).translate(0, 1.9, 0));
      faerbe(tuete0, (x, y) => ((y > 0.5 && y < 0.68) || y > 1.68 ? band : farbe));
      // Krepppapier: vom Rand zum Knoten gerafft, darüber offen und gewellt (außen und innen)
      const profil = [[0.5, 1.86], [0.43, 2.02], [0.2, 2.18], [0.17, 2.26], [0.3, 2.42], [0.5, 2.64]].map(([r, y]) => new T.Vector2(r, y));
      const krepp = (punkte, farbton) => {
        const g = flach(new T.LatheGeometry(punkte, 36));
        const p = g.attributes.position;
        for (let i = 0; i < p.count; i++) {
          const x = p.getX(i), z = p.getZ(i), y = p.getY(i), w = Math.sin(Math.atan2(z, x) * 9);
          const weit = 1 + 0.13 * w * Math.min(1, Math.abs(y - 2.22) * 3);
          p.setXYZ(i, x * weit, y + (y > 2.55 ? 0.07 * w : 0), z * weit);
        }
        g.computeVertexNormals();
        return faerbe(g, farbton);
      };
      const stern = new T.Shape();
      for (let i = 0; i < 10; i++) {
        const a = Math.PI / 2 + (i / 10) * TAU, r = i % 2 ? 0.11 : 0.26;
        stern[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r);
      }
      const schleife = [-1, 1].flatMap((v) => [
        setze(faerbe(flach(new T.TorusGeometry(0.13, 0.05, 6, 16)), farbe), [v * 0.15, 2.23, 0.22], [0, 0, v * 0.35], [1.25, 0.8, 1]),
        setze(kiste(0.09, 0.42, 0.04, farbe, 0.015), [v * 0.11, 1.99, 0.36], [-0.3, 0, v * 0.3]),
      ]);
      const g = fuege([tuete0, krepp(profil, tuch), krepp(profil.slice().reverse(), tuch), setze(faerbe(flach(new T.ShapeGeometry(stern)), '#fff06a'), [0, 1.2, 0.34], [0.26, 0, 0]),
        setze(faerbe(flach(new T.TorusGeometry(0.19, 0.06, 6, 16).rotateX(Math.PI / 2)), farbe), [0, 2.23, 0]), setze(kugel(0.09, farbe, 10), [0, 2.23, 0.25]), ...schleife]);
      return setze(g, [0, 0.03, 0], [0, 0, 0.22]);
    }
    function geruest() {
      const l = [];
      [[-1.1, -0.8], [1.1, -0.8], [-1.1, 0.8], [1.1, 0.8]].forEach(([x, z], i) => l.push(setze(zylinder(0.1, 0.1, 3.0, 8, BUNT[i]), [x, 0, z])));
      l.push(setze(kiste(2.5, 0.16, 1.9, '#c88c50', 0.05), [0, 1.6, 0]), setze(kegel(1.9, 1.0, 4, '#e8353c').rotateY(Math.PI / 4), [0, 3.0, 0]));
      for (let i = 0; i < 5; i++) l.push(setze(kiste(0.08, 0.08, 1.3, '#ffd23f', 0), [-1.3 - i * 0.04, 0.3 + i * 0.3, 0]));
      const bahn = rohr([[1.25, 1.65, 0], [1.9, 1.35, 0], [2.8, 0.45, 0], [3.5, 0.25, 0]], 0.42, '#2e9be8', 20, 10);
      l.push(setze(bahn, [0, 0, 0], [0, 0, 0], [1, 1, 1]));
      return B.bau(l, B.M.glanz);
    }
    function schaukel() {
      const holz = '#b9773f';
      const g = B.gruppe(B.bau([rohr([[-1.6, 0, -0.6], [-1.5, 2.8, 0], [-1.6, 0, 0.6]], 0.11, holz, 12, 7), rohr([[1.6, 0, -0.6], [1.5, 2.8, 0], [1.6, 0, 0.6]], 0.11, holz, 12, 7), setze(kiste(3.3, 0.18, 0.18, holz, 0.05), [0, 2.62, 0])]));
      [-0.6, 0.6].forEach((x, i) => {
        const sitz = B.bau([setze(zylinder(0.022, 0.022, 1.75, 5, '#e8e0d0'), [-0.25, -1.75, 0]), setze(zylinder(0.022, 0.022, 1.75, 5, '#e8e0d0'), [0.25, -1.75, 0]), setze(kiste(0.62, 0.09, 0.3, i ? '#e8353c' : '#3fbf4a', 0.04), [0, -1.78, 0])]);
        sitz.position.set(x, 2.58, 0);
        g.add(sitz);
        if (!W.reducedMotion) api.animiere((dt, t) => { sitz.rotation.x = Math.sin(t * 1.7 + i * 2.2) * 0.42; });
      });
      return g;
    }
    function tafel() {
      const tex = api.textur(256, 160, (c) => {
        c.fillStyle = '#2a6a4a'; c.fillRect(0, 0, 256, 160);
        c.strokeStyle = '#ffffff'; c.lineWidth = 6; c.lineCap = 'round';
        c.font = 'bold 58px sans-serif'; c.fillStyle = '#ffffff'; c.fillText('1 2 3', 22, 66);
        c.fillStyle = '#ffe14a'; c.fillText('A B C', 22, 132);
        c.beginPath(); c.arc(214, 52, 24, 0, TAU); c.stroke();
        for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; c.beginPath(); c.moveTo(214 + Math.cos(a) * 30, 52 + Math.sin(a) * 30); c.lineTo(214 + Math.cos(a) * 40, 52 + Math.sin(a) * 40); c.stroke(); }
      });
      const g = B.gruppe(B.bau([setze(kiste(3.0, 1.95, 0.14, '#b9773f', 0.06), [0, 2.0, -0.06]), setze(zylinder(0.09, 0.09, 1.2, 8, '#8a5a2a'), [-1.1, 0, -0.06]), setze(zylinder(0.09, 0.09, 1.2, 8, '#8a5a2a'), [1.1, 0, -0.06]), setze(kiste(3.0, 0.1, 0.3, '#8a5a2a', 0.03), [0, 1.02, 0.08])]));
      const bild = new T.Mesh(new T.PlaneGeometry(2.75, 1.72), new T.MeshBasicMaterial({ map: tex, color: '#e8e8e8' }));
      bild.position.set(0, 2.0, 0.02);
      g.add(bild);
      return g;
    }

    function wahrzeichen() {
      const g = new T.Group();
      const h = B.haus({ wand: '#ffd8a0', dach: '#c8403a', breit: 11, hoch: 7, tief: 4, dachHoch: 3 });
      g.add(netz(h.fest, B.M.fern), netz(h.licht, B.M.fernLicht));
      const l = [setze(kiste(3.6, 12.5, 3.6, '#ffe4b8', 0.2), [0, 6.25, 0.6]), setze(kegel(3.2, 4, 4, '#c8403a').rotateY(Math.PI / 4), [0, 12.5, 0.6]), setze(kugel(0.45, '#ffd23f', 10), [0, 16.7, 0.6]), setze(kiste(2.4, 3.2, 0.3, '#8a5a32', 0.8), [0, 1.6, 2.5])];
      [-7.2, 7.2].forEach((x) => l.push(setze(kiste(3.6, 5, 3.4, '#ffd098', 0.15), [x, 2.5, -0.3]), setze(kegel(3.0, 2.2, 4, '#c8403a').rotateY(Math.PI / 4), [x, 5, -0.3])));
      g.add(netz(fuege(l), B.M.fern));
      const hell = [];
      [-7.9, -6.5, -4, -2.8, 2.8, 4, 6.5, 7.9].forEach((x) => [1.6, 3.6].forEach((y) => hell.push(setze(kiste(0.8, 1.0, 0.1, '#ffe08a', 0.2), [x, y, Math.abs(x) > 5.4 ? 1.45 : 2.05]))));
      g.add(netz(fuege(hell), B.M.fernLicht, { empfang: false }));
      const uhr = B.zifferblatt(1.3);
      uhr.position.set(0, 10.3, 2.45);
      uhr.material.fog = false;
      g.add(uhr);
      return g;
    }

    function bauen() {
      const ende = api.ende;
      const s1 = B.ort(0), s2 = B.ort(2), s3 = B.ort(4), s4 = B.ort(5);
      B.stelle(geruest(), s1 + 2, -8.8, { r: 3.6, dreh: 0.4 });
      B.stelle(tafel(), s1 + 1, 6.8, { r: 2, dreh: -0.55 });
      B.stelle(schaukel(), s2 + 1, 8.6, { r: 2.6, dreh: -0.6 });
      B.stelle(geruest(), s3 + 1, 9.6, { r: 3.6, dreh: -2.6 });
      B.stelle(schaukel(), s4, -8.2, { r: 2.6, dreh: 0.6 });
      B.stelle(tafel(), s4 + 4, 7, { r: 2, dreh: -0.55 });
      [[s1 + 3.4, -4.8, 0], [s2 - 1, -5.4, 4], [s3 - 2, 5.2, 3], [ende - 8, -5, 5], [ende - 8, 5, 1]].forEach(([s, off, f]) => B.stelle(B.bau([tuete(BUNT[f], BUNT[(f + 2) % 6])], B.M.glanz), s, off, { r: 0.8, dreh: 0 }));
      B.girlanden([B.ort(1), B.ort(4), ende - 9]);
      // Hüpfkästchen auf dem Weg
      const k = [];
      [s1 - 2.6, s3 - 2.6].forEach((s0) => { [[0, 0], [1, 0], [2, -0.34], [2, 0.34], [3, 0], [4, -0.34], [4, 0.34]].forEach(([i, o], n) => { const p = api.punkt(s0 + i * 0.66, o); k.push(setze(kiste(0.58, 0.025, 0.56, BUNT[n % 6], 0), [p.x, api.boden(p.x, p.z) + 0.05, p.z])); }); });
      api.add(B.bau(k, B.M.fest, false));

      B.tier('lehrerin', 14.6, -5, { hoehe: 2.5 });
      B.tier('maedchen', 13.2, 4.8, { hoehe: 2.1 });
      B.tier('junge', s2 + 4.4, 5.6, { hoehe: 2.1 });
      B.tier('junge', s3 + 4, -5.4, { hoehe: 1.9 });
      B.tier('maedchen', s4 - 2, 5.6, { hoehe: 1.9 });
      B.tier('eule', s3 - 1, -5.6, { hoehe: 1.5 });
      B.tier('hase', ende - 12, -5, { hoehe: 1.1 });

      B.zaun({ d: 11.5, farbe: '#ffd23f', pfosten: '#e8a020' });
      B.waldband({ nah: [B.baumRund(['#2f7a30', '#a8d84a']), B.baumLaub(['#2a7a2e', '#8fd040'], { saat: 6 })], mittel: [B.baumRund(['#2f7430', '#94c848'])], fern: [B.baumRund(['#2a6a40', '#7ab458']), B.pappel(['#2a6a34', '#86bc48'])], n: [36, 60, 90], d: [[13, 18], [19, 32], [32, 50]] });
      B.wiese({ n: 1500, g: B.gras('#4a8a2e', '#86c43c', '#e0f078', 0.7) });
      B.blumen({ n: 80, dMin: 2, dMax: 11 });
      B.pflanze(B.busch(['#2f7426', '#a8d84a'], 90, '#ffd23f'), B.M.laub, { n: 40, dMin: 3, dMax: 12, luft: 2, frei: 0.6, skala: [0.7, 1.2], name: 'busch' });
      B.kiesel(['#ffffff', '#e8e0f0']);
      B.luft({ pollen: 80, falter: 5, strahlen: true });
      B.wolken(7);
    }

    return {
      himmel: { oben: '#2878e0', mitte: '#86d0fa', horizont: '#eef8ff', sonne: [-0.42, 0.42, -0.8], sonnenFarbe: '#fff2b8', wolken: 0.6 },
      nebel: { farbe: '#dcecf0', nah: 38, fern: 125 },
      licht: { himmel: '#e8f4ff', boden: '#8a8a5a', hemi: 1.45, sonne: 2.35, sonnenFarbe: '#fff0d0', stand: [-13, 24, 10], belichtung: 1.0, glanz: 0.3 },
      gelaende: {
        gras: ['#43862f', '#6eb43e', '#a8d45a'], huegel: 2.2,
        farbe(c, x, z, d) { if (Math.abs(d) < 5.5) c.lerp(hof, Math.min(0.9, (5.5 - Math.abs(d)) * 0.8)); },
      },
      weg: { farbe: '#c8785a', fleck: '#a85a40', rand: '#f0e8d8' },
      gastgeber: ['maedchen', 'junge'],
      schenker: 'lehrerin',
      markeAbstand: 28, markeRadius: 14,
      wahrzeichen,
      podest: B.podest('pflaster'),
      tor: B.tor('ballon'),
      truhe() {
        const g = new T.Group();
        [[-3.0, -0.6, 0], [3.0, -0.8, 4], [2.3, -2, 2]].forEach(([x, z, f]) => { const m = B.bau([tuete(BUNT[f], BUNT[(f + 2) % 6])], B.M.glanz, true); m.position.set(x, 0, z); g.add(m); });
        return g;
      },
      bauen,
    };
  }

  W.register('reiseThema', 'klasse', baue);
})();
