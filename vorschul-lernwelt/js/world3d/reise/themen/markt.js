/* ==========================================================================
   3D-Reise, Kapitel „markt“: der Wochenmarkt.
   Vertrag: js/world3d/reise/engine.js, Baukasten: js/world3d/reise/welt.js.

   Kopfsteinpflaster, bunte Marktstände mit Obst, Gemüse, Brot und Blumen,
   Fachwerkhäuser, Brunnen, Körbe und Wimpel; am Wegende das Rathaus mit
   großer Uhr. Marktfrau, Kundschaft und Tiere sind Flos Freunde.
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
    const stein1 = new T.Color('#c8bcb0'), stein2 = new T.Color('#b4a89c'); // Pflaster des Marktplatzes

    const frucht = (farbe, x, y, z, r = 0.14) => setze(faerbe(flach(new T.IcosahedronGeometry(r, 1)), farbe), [x, y, z]);
    function korbObst(farbe, x, y, z, l) {
      l.push(setze(zylinder(0.34, 0.26, 0.24, 12, '#c8924a'), [x, y, z]));
      [[0, 0.3, 0], [-0.17, 0.24, 0.06], [0.17, 0.24, 0.02], [0.02, 0.24, 0.18], [-0.05, 0.24, -0.17], [0.13, 0.33, 0.1]].forEach(([a, b, c]) => l.push(frucht(farbe, x + a, y + b, z + c)));
    }
    function stand(dach, waren) {
      const a = new T.Color(dach), w = new T.Color('#ffffff');
      const l = [setze(kiste(2.7, 0.14, 1.3, '#c88c50', 0.04), [0, 1.0, 0]), setze(kiste(2.6, 0.85, 0.08, '#a86a36', 0.03), [0, 0.5, 0.55])];
      [[-1.3, -0.6], [1.3, -0.6], [-1.3, 0.6], [1.3, 0.6]].forEach(([x, z]) => l.push(setze(zylinder(0.07, 0.07, 2.6, 8, '#8a5a2a'), [x, 0, z])));
      const markise = flach(new T.PlaneGeometry(3.1, 1.75, 12, 1).rotateX(-Math.PI / 2 + 0.26));
      faerbe(markise, (x) => (Math.floor((x + 1.55) / 0.52) % 2 ? a : w));
      l.push(setze(markise, [0, 2.72, 0.05]));
      for (let i = 0; i < 6; i++) l.push(setze(faerbe(flach(new T.CircleGeometry(0.26, 8, Math.PI, Math.PI)), i % 2 ? dach : '#ffffff'), [-1.29 + i * 0.516, 2.5, 0.9]));
      waren.forEach((f, i) => korbObst(f, -0.86 + i * 0.86, 1.07, 0.05, l));
      return netz(fuege(l), api.stoff({ doppel: true, rand: 0.25 }), { schatten: true });
    }
    function brunnen() {
      const g = B.gruppe(B.bau([zylinder(1.6, 1.75, 0.7, 10, '#c8c0b0'), setze(faerbe(flach(new T.TorusGeometry(1.55, 0.14, 6, 20).rotateX(Math.PI / 2)), '#e8e0d0'), [0, 0.72, 0]), setze(zylinder(0.2, 0.26, 2.0, 10, '#c8c0b0'), [0, 0.3, 0]), setze(zylinder(0.55, 0.2, 0.28, 14, '#e8e0d0'), [0, 1.9, 0]), setze(kugel(0.24, '#ffd23f', 12), [0, 2.55, 0]), setze(faerbe(flach(new T.CircleGeometry(1.45, 24).rotateX(-Math.PI / 2)), '#4ab8f0'), [0, 0.66, 0])]));
      return g;
    }
    const korb = () => { const l = []; korbObst('#ffffff', 0, 0, 0, l); return fuege(l); };

    function wahrzeichen() {
      const g = new T.Group();
      const h = B.haus({ wand: '#f6d8a8', dach: '#a83a3a', breit: 12, hoch: 6.5, tief: 4, dachHoch: 4 });
      g.add(netz(h.fest, B.M.fern), netz(h.licht, B.M.fernLicht));
      const l = [setze(kiste(3.4, 14, 3.4, '#fbe4bc', 0.2), [0, 7, 0.4]), setze(kegel(3.0, 4.6, 4, '#3a7a6a').rotateY(Math.PI / 4), [0, 14, 0.4]), setze(kugel(0.4, '#ffd23f', 10), [0, 18.7, 0.4])];
      for (let x = -5.4; x <= 5.4; x += 1.8) l.push(setze(kiste(0.16, 6.5, 0.1, '#7a4a2a', 0), [x, 3.25, 2.02]));
      [3.2, 6.3].forEach((y) => l.push(setze(kiste(12, 0.18, 0.1, '#7a4a2a', 0), [0, y, 2.03])));
      g.add(netz(fuege(l), B.M.fern));
      const hell = [setze(kiste(2.4, 3.2, 0.12, '#ffd87a', 1.1), [0, 1.6, 2.14])];
      [-4.5, -2.7, 2.7, 4.5].forEach((x) => [1.8, 4.8].forEach((y) => hell.push(setze(kiste(0.9, 1.1, 0.1, '#ffe8a0', 0.2), [x, y, 2.08]))));
      g.add(netz(fuege(hell), B.M.fernLicht, { empfang: false }));
      const uhr = B.zifferblatt(1.35);
      uhr.position.set(0, 11.4, 2.15);
      uhr.material.fog = false;
      g.add(uhr);
      return g;
    }

    function bauen() {
      const ende = api.ende;
      const s1 = B.ort(0), s2 = B.ort(2), s3 = B.ort(4), s4 = B.ort(5);
      const sorten = [['#e8353c', '#ff9a1f', '#ffd21f'], ['#5fbf3a', '#8b5cf6', '#e8353c'], ['#d8943a', '#f0b45a', '#c8782a'], ['#ff6fa8', '#ffffff', '#b98bff'], ['#ffd21f', '#5fbf3a', '#ff9a1f']];
      const dach = ['#e8353c', '#2e9be8', '#3fbf4a', '#8b5cf6', '#ff9a1f'];
      // der erste Stand: auf der Spielinsel weiter außen, seine Markise verdeckte die zweite Station
      [api.insel ? [12.4, -9] : [13, -6.4], [s1 + 2, 6.8], [s2, -7], [s2 + 4, 7.2], [s3 + 1, -6.6], [s4, 7], [s4 + 5, -7]].forEach(([s, off], i) => B.stelle(stand(dach[i % 5], sorten[i % 5]), s, off, { r: 2.2, dreh: off < 0 ? 0.65 : -0.65, skala: 1.08 }));
      B.stelle(brunnen(), s3 + 3, 7.4, { r: 2.4 });
      const wand = ['#ffe2b8', '#cfe8ff', '#ffd4e0', '#e0f4c8', '#fff0b0'], rot = ['#a83a3a', '#5a5a8a', '#8a4a2a', '#3a7a6a', '#b8502a'];
      for (let s = 6, i = 0; s < ende + 8; s += 8.5, i++) {
        [-1, 1].forEach((v) => B.stelleHaus(s + (v > 0 ? 4 : 0), v * (12.4 + (i % 2)), { wand: wand[(i + (v > 0 ? 2 : 0)) % 5], dach: rot[(i * 2 + (v > 0 ? 1 : 0)) % 5], breit: 3.6, hoch: 3 + (i % 3) * 0.5, dachHoch: 2 }));
      }
      B.girlanden([B.ort(0), B.ort(2), B.ort(4), B.ort(6), ende - 9]);
      B.laternen({ abstand: 19, licht: '#ffe08a', pfahl: '#3a3a4a' });

      B.tier('marktfrau', 14.6, 4.8, { hoehe: 2.4 });
      B.tier('marktfrau', s2 + 2, -5, { hoehe: 2.3 });
      B.tier('maedchen', s1 + 5, -4.6, { hoehe: 2.0 });
      B.tier('junge', s3 - 2, 5, { hoehe: 2.0 });
      B.tier('baeuerin', s4 + 2.4, 5, { hoehe: 2.3 });
      B.tier('huhn', s3 + 5, -4.4, { hoehe: 1.0 });
      B.tier('schwein', s2 + 6, 5.4, { hoehe: 1.2 });
      B.tier('hase', ende - 9, -4.8, { hoehe: 1.1 });
      B.tier('busfahrer', ende - 5, 5.4, { hoehe: 2.3 });

      B.pflanze(korb(), B.M.fest, { n: 44, dMin: 2.4, dMax: 6, luft: 3, frei: 0.5, skala: [0.8, 1.3], farben: ['#ffffff'], name: 'koerbe', stueck: 60 });
      B.pflanze(B.busch(['#2f7426', '#a8d84a'], 95, '#ff6fa8'), B.M.laub, { n: 44, dMin: 5, dMax: 10, luft: 2.5, frei: 0.6, skala: [0.8, 1.3], name: 'busch' });
      B.pflanze(B.baumRund(['#2f7a30', '#a8d84a']), B.M.laub, { n: 70, dMin: 17, dMax: 40, luft: 3, frei: 0.5, skala: [1.1, 1.8], name: 'baum-fern', stueck: 90, empfang: false });
      B.wiese({ n: 500, g: B.gras('#4a8a2e', '#86c43c', '#e0f078', 0.6), dMax: 10, ringe: false });
      B.blumen({ n: 50, dMin: 3, dMax: 10 });
      B.kiesel(['#d8ccc0', '#b8aca0', '#f0e8e0']);
      B.luft({ pollen: 70, falter: 4, strahlen: true, strahlFarbe: '#ffe8b0' });
      B.wolken(6);
    }

    return {
      himmel: { oben: '#2e7ad8', mitte: '#8ed0f8', horizont: '#fff0d4', sonne: [-0.45, 0.32, -0.83], sonnenFarbe: '#ffe8a8', wolken: 0.55 },
      nebel: { farbe: '#f0e4cc', nah: 36, fern: 122 },
      licht: { himmel: '#eef4ff', boden: '#9a7a5a', hemi: 1.45, sonne: 2.35, sonnenFarbe: '#ffe4b8', stand: [-14, 22, 10], belichtung: 1.0, glanz: 0.32 },
      gelaende: {
        gras: ['#4a8434', '#74b044', '#a8d060'], huegel: 2,
        farbe(c, x, z, d) { if (Math.abs(d) < 9) c.lerp(Math.sin(x * 2.6) * Math.sin(z * 2.6) > 0 ? stein1 : stein2, Math.min(0.92, (9 - Math.abs(d)) * 0.7)); },
      },
      weg: { farbe: '#9a8a84', fleck: '#7a6a66', rand: '#e8dccc' },
      gastgeber: ['marktfrau', 'hase'],
      schenker: 'marktfrau',
      markeAbstand: 28, markeRadius: 13,
      wahrzeichen,
      podest: B.podest('pflaster'),
      tor: B.tor('holz'),
      truhe() {
        const g = new T.Group();
        const l = [];
        korbObst('#e8353c', -3.0, 0, -0.5, l); korbObst('#ffd21f', 3.0, 0, -0.8, l); korbObst('#5fbf3a', 2.4, 0, -2, l); korbObst('#ff9a1f', -2.4, 0, -2, l);
        g.add(B.bau(l));
        return g;
      },
      bauen,
    };
  }

  W.register('reiseThema', 'markt', baue);
})();
