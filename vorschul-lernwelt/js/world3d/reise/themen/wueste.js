/* ==========================================================================
   3D-Reise, Kapitel „wueste“: durch die Wüste.
   Vertrag: js/world3d/reise/engine.js, Baukasten: js/world3d/reise/welt.js.

   Goldene Dünen, Kakteen, Palmen, Oase mit Wasser, Zelte mit bunten Lampen,
   Tonkrüge, warmer Abendhimmel; am Wegende die große Pyramide mit goldener
   Spitze. Kamele, Geckos und Freunde aus dem Oasendorf.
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

    const krug = () => fuege([setze(kugel(0.34, '#d8742e', 14), [0, 0.36, 0], [0, 0, 0], [1, 1.1, 1]), setze(zylinder(0.14, 0.17, 0.22, 12, '#b85a1e'), [0, 0.68, 0]), setze(faerbe(flach(new T.TorusGeometry(0.16, 0.04, 6, 16).rotateX(Math.PI / 2)), '#8a3a10'), [0, 0.9, 0]), setze(faerbe(flach(new T.TorusGeometry(0.33, 0.035, 4, 20).rotateX(Math.PI / 2)), '#2e9fb8'), [0, 0.4, 0])]);
    function zelt(farbe) {
      const a = new T.Color(farbe), w = new T.Color('#fff0d0');
      const dach = flach(new T.ConeGeometry(2.3, 2.0, 12, 1, true));
      faerbe(dach, (x, y, z) => (Math.floor((Math.atan2(z, x) / TAU + 0.5) * 12) % 2 ? a : w));
      const wand = flach(new T.CylinderGeometry(1.95, 1.95, 1.3, 12, 1, true, 0.55, TAU - 1.1));
      faerbe(wand, (x, y, z) => (Math.floor((Math.atan2(z, x) / TAU + 0.5) * 12) % 2 ? a : w));
      const g = B.gruppe(netz(fuege([setze(dach, [0, 2.3, 0]), setze(wand, [0, 0.65, 0]), setze(kugel(0.18, '#ffd23f', 10), [0, 3.42, 0]), setze(kiste(0.4, 0.25, 0.02, farbe, 0), [0.22, 3.7, 0]), setze(zylinder(0.03, 0.03, 0.5, 5, '#8a5a2a'), [0, 3.35, 0])]), api.stoff({ doppel: true, rand: 0.25 }), { schatten: true }));
      g.add(B.leuchten([setze(kugel(0.2, '#ffdc6a', 10), [0, 1.35, 1.1]), setze(kiste(1.2, 0.05, 0.9, '#ffb04a', 0.02), [0, 0.05, 0.9])]));
      return g;
    }
    function pyramide(r, h, saat = 0) {
      const g = flach(new T.ConeGeometry(r, h, 4, 14).translate(0, h / 2, 0).rotateY(Math.PI / 4 + saat));
      g.computeVertexNormals();
      return faerbe(g, (x, y, z) => (Math.floor(y / h * 14) % 2 ? '#e8b866' : '#d8a250'));
    }

    function wahrzeichen() {
      const g = new T.Group();
      g.add(netz(fuege([pyramide(14, 17), setze(pyramide(8, 10), [-12, 0, 3]), setze(pyramide(6, 7), [11, 0, 5])]), B.M.fern));
      g.add(netz(fuege([setze(kegel(2.2, 2.7, 4, '#ffd23f').rotateY(Math.PI / 4), [0, 14.4, 0]), setze(kiste(2.2, 3.2, 0.5, '#ffb23a', 0.6), [0, 1.6, 9.3], [-0.6, 0, 0])]), B.M.fernLicht, { empfang: false }));
      return g;
    }

    function bauen() {
      const ende = api.ende;
      const s1 = B.ort(0), s2 = B.ort(2), s3 = B.ort(4), s4 = B.ort(5);
      // Oase
      B.teich(s2, -8.4, 3.6, { tief: '#127a9a', flach: '#52e0c8' });
      const palme = netz(B.palme(), B.M.laub, { schatten: true });
      [[s2 - 3, -11.5, 1.2], [s2 + 2, -12.4, 1.4], [s2 + 4, -10, 1.0]].forEach(([s, off, k]) => B.stelle(netz(palme.geometry, B.M.laub, { schatten: true }), s, off, { r: 0.6, skala: k, dreh: s }));
      B.stelle(zelt('#e8453c'), s1 + 1, 8.4, { r: 3, dreh: -0.8 });
      B.stelle(zelt('#8b5cf6'), s3, -9, { r: 3, dreh: 0.8 });
      B.stelle(zelt('#2e9fb8'), s4 + 3, 8.6, { r: 3, dreh: -0.8 });
      [[s1 + 3, 6], [s3 - 2, -6], [s3 + 1.5, -5.8], [s4, 5.6]].forEach(([s, off], i) => B.stelle(netz(krug(), B.M.glanz, { schatten: true }), s, off, { r: 0.6, skala: 1 + (i % 2) * 0.35 }));
      B.girlanden([B.ort(1), B.ort(3)], ['#e8453c', '#ffd23f', '#2e9fb8', '#8b5cf6']);

      // Bewohner
      B.tier('kamel', 14, -6.2, { hoehe: 2.7, radius: 1.5, hop: 0.3 });
      B.tier('kamel', s2 + 5, 7, { hoehe: 2.5, radius: 1.5, hop: 0.3 });
      B.tier('kamel', ende - 6, -6.4, { hoehe: 2.6, radius: 1.5, hop: 0.3 });
      B.tier('ente', s2 + 1, -7.4, { hoehe: 0.8, frei: 0.1 });
      B.tier('frosch', s2 - 2.6, -6.2, { hoehe: 0.8 });
      B.tier('junge', s1 + 3.6, 7.4, { hoehe: 2.0 });
      B.tier('marktfrau', s3 + 2.6, -7, { hoehe: 2.3 });
      B.tier('adler', s4 - 2, -6, { y: 3.4, hoehe: 1.4, frei: 0.2, update(dt, t, b) { if (!W.reducedMotion) { b.figur.position.set(Math.cos(t * 0.5) * 1.6, Math.sin(t) * 0.4, Math.sin(t * 0.5)); b.figur.rotation.y = Math.atan2(-Math.sin(t * 0.5) * 1.6, Math.cos(t * 0.5)); } } });

      // Kakteen, Palmen, Steine, trockenes Gras
      B.pflanze(B.kaktus(0), B.M.fest, { n: 44, dMin: 7, dMax: 17, luft: 4, frei: 1, skala: [0.8, 1.6], schatten: true, name: 'kaktus', stueck: 80 });
      B.pflanze(B.kaktus(1), B.M.fest, { n: 46, dMin: 8, dMax: 30, luft: 4, frei: 1, skala: [0.9, 1.9], name: 'kaktus-fern', stueck: 90, empfang: false });
      B.pflanze(palme.geometry, B.M.laub, { n: 26, dMin: 9, dMax: 24, luft: 6, frei: 1.4, skala: [0.9, 1.5], name: 'palme', stueck: 90 });
      B.pflanze(B.fels('#f0c478', '#c88a4a', 1, 7), B.M.stein, { n: 70, dMin: 2.6, dMax: 20, luft: 3, frei: 0.5, skala: [0.3, 1.8], name: 'fels' });
      B.pflanze(B.gras('#a8862a', '#d0aa3a', '#f4d870', 1.1), B.M.krautig, { n: 560, dMin: 1.6, dMax: 14, frei: 0.1, skala: [0.6, 1.2], dichte: 'gras', name: 'gras', stueck: 44, hebe: 0 });
      B.pflanze(B.busch(['#5a7a2a', '#b8c84a'], 60, '#ff7a3a'), B.M.laub, { n: 34, dMin: 3, dMax: 13, luft: 3, frei: 0.6, skala: [0.6, 1.1], name: 'busch' });
      B.blumen({ n: 20, farben: ['#ff5fa8', '#ff8a3a', '#ffd23f'] });
      B.kiesel(['#ffe0b0', '#e8b878', '#fff0d0']);
      B.luft({ pollen: 120, falter: 3, gluehen: 24, funkelFarbe: '#ffd870', strahlen: true, strahlFarbe: '#ffd890' });
      B.wolken(4, '#ffe8d8');
    }

    return {
      himmel: { oben: '#4a5ac8', mitte: '#f0a0a0', horizont: '#ffe0a8', sonne: [-0.28, 0.16, -0.94], sonnenFarbe: '#ffd070', wolken: 0.25, sterne: 0.25 },
      nebel: { farbe: '#f6cca0', nah: 34, fern: 122 },
      licht: { himmel: '#ffe4d0', boden: '#c07a3a', hemi: 1.3, sonne: 2.5, sonnenFarbe: '#ffc880', stand: [-18, 16, 8], belichtung: 0.98, glanz: 0.42 },
      gelaende: {
        gras: ['#d8963f', '#ecb458', '#f8d27e'], huegel: 4.4,
        hoehe: (x, z, d) => (Math.abs(d) > 9 ? Math.max(0, Math.sin(x * 0.19 + z * 0.11) * 1.7) * Math.min(1, (Math.abs(d) - 9) / 6) : 0),
        farbe(c, x, z) { c.offsetHSL(0, 0, Math.sin(x * 1.1 + Math.sin(z * 0.45) * 2.4) * 0.022); },
      },
      weg: { farbe: '#c8823e', fleck: '#a86428', rand: '#f0c070' },
      gastgeber: ['kamel', 'junge'],
      schenker: 'kamel',
      markeAbstand: 30, markeRadius: 15,
      wahrzeichen,
      podest: B.podest('sand'),
      tor: B.tor('stein', { licht: '#ffb020' }),
      portal: ['#fff0b0', '#ff9a40'],
      truhe() {
        const g = new T.Group();
        [[-3.0, -0.4, 1.3], [3.1, -0.8, 1.6], [2.4, -1.9, 1.0], [-2.3, -1.9, 1.1]].forEach(([x, z, k]) => { const m = netz(krug(), B.M.glanz, { schatten: true }); m.position.set(x, 0, z); m.scale.setScalar(k); g.add(m); });
        return g;
      },
      bauen,
    };
  }

  W.register('reiseThema', 'wueste', baue);
})();
