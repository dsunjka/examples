/* ==========================================================================
   3D-Reise, Kapitel „meer“: der Strand.
   Vertrag: js/world3d/reise/engine.js, Baukasten: js/world3d/reise/welt.js.

   Sandweg am türkisfarbenen Meer (rechts), Palmen, Muscheln, Sonnenschirme,
   Sandburg, Bootssteg, Segelschiffe und springende Delfine; am Wegende der
   große rot-weiße Leuchtturm auf seinem Felsen.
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
    const gruen = new T.Color('#6aaa4a'), nass = new T.Color('#c89a5a'); // Dünengras / nasser Sand

    const muschel = () => fuege([0, 1, 2, 3, 4].map((i) => setze(kugel(0.2, i % 2 ? '#ffd9e6' : '#ffb3cc', 8), [(i - 2) * 0.08, 0.04, -Math.abs(i - 2) * 0.03], [0, (i - 2) * 0.4, 0], [0.32, 0.24, 1])));
    const seestern = () => fuege([0, 1, 2, 3, 4].map((i) => { const a = (i / 5) * TAU; return setze(kegel(0.1, 0.34, 6, '#ff8a3a').rotateX(Math.PI / 2), [Math.sin(a) * 0.05, 0.05, Math.cos(a) * 0.05], [0, a, 0], [1, 0.55, 1]); }));
    const duene = () => B.gras('#8a9a3a', '#b8c45a', '#ecf0a0', 1.4);

    function schirm(farbe) {
      const l = [setze(zylinder(0.05, 0.05, 2.5, 6, '#fff3de'), [0, 0, 0], [0, 0, 0.14])];
      const dach = flach(new T.ConeGeometry(1.35, 0.6, 16, 1, true));
      const a = new T.Color(farbe), w = new T.Color('#ffffff');
      faerbe(dach, (x, y, z) => (Math.floor((Math.atan2(z, x) / TAU + 0.5) * 8) % 2 ? a : w));
      l.push(setze(dach, [-0.34, 2.55, 0], [0, 0, 0.14]), setze(kugel(0.09, farbe, 8), [-0.39, 2.9, 0]));
      l.push(setze(kiste(1.5, 0.06, 0.95, farbe, 0.02), [0.7, 0.06, 0.5], [0, 0.5, 0]), setze(kiste(1.5, 0.07, 0.18, '#ffffff', 0.02), [0.7, 0.07, 0.5], [0, 0.5, 0]));
      return B.bau(l);
    }
    function sandburg() {
      const sand = '#f2cf86', l = [setze(kiste(1.7, 0.6, 1.3, sand, 0.1), [0, 0.3, 0])];
      [[-0.9, -0.65], [0.9, -0.65], [-0.9, 0.65], [0.9, 0.65], [0, -0.1]].forEach(([x, z], i) => {
        const h = i === 4 ? 1.7 : 1.05;
        l.push(setze(zylinder(0.3, 0.36, h, 10, sand), [x, 0, z]), setze(kegel(0.36, 0.45, 10, '#e8a85a'), [x, h, z]));
        l.push(setze(zylinder(0.012, 0.012, 0.42, 4, '#8a5a2a'), [x, h + 0.4, z]), setze(kiste(0.26, 0.15, 0.02, ['#ff5f6d', '#3fa9ff', '#4fc75a', '#ffd23f', '#ff5f6d'][i], 0), [x + 0.14, h + 0.73, z]));
      });
      l.push(setze(kugel(0.28, '#8a5a2a', 10), [0, 0.2, 0.62], [0, 0, 0], [1, 1.3, 0.3]));
      return B.bau(l);
    }
    function schiff(segel = '#ffffff', stoffe = B.M.fern) {
      const rumpf = [verlauf(setze(kugel(1, '#fff', 18), [0, 0.2, 0], [0, 0, 0], [2.6, 0.75, 0.9]), '#8a3a24', '#d86a3a', -0.5, 0.9), setze(kiste(4.6, 0.16, 1.5, '#e8c088', 0.06), [0, 0.72, 0]), setze(zylinder(0.09, 0.11, 4.6, 8, '#8a5a2a'), [0, 0.7, 0])];
      const s = new T.Shape();
      s.moveTo(0, 0); s.quadraticCurveTo(2.5, 1.3, 0.1, 3.5); s.lineTo(0, 0);
      const s2 = new T.Shape();
      s2.moveTo(0, 0); s2.lineTo(-1.8, 0); s2.quadraticCurveTo(-1.0, 1.6, 0, 3.0); s2.lineTo(0, 0);
      [[s, 0.14, segel], [s2, -0.14, '#ffd23f']].forEach(([form, x, f]) => rumpf.push(setze(faerbe(flach(new T.ExtrudeGeometry(form, { depth: 0.06, bevelEnabled: false })), f), [x, 1.4, -0.03])));
      rumpf.push(setze(kiste(0.6, 0.3, 0.03, '#ff5f6d', 0), [0.32, 5.2, 0]));
      return netz(fuege(rumpf), stoffe);
    }
    function steg() {
      const l = [];
      for (let i = 0; i < 12; i++) l.push(setze(kiste(0.55, 0.12, 2, i % 2 ? '#c88c50' : '#b0763c', 0.04), [i * 0.6, 0.42, 0]));
      for (let i = 0; i < 4; i++) [-1, 1].forEach((z) => l.push(setze(zylinder(0.13, 0.13, 1.8, 8, '#8a5a2a'), [i * 2.1 + 0.2, -0.9, z])));
      return B.bau(l);
    }

    function wahrzeichen() {
      const g = new T.Group();
      const felsen = [];
      [[0, 0.5, 0, 6], [-4, 0, 1, 3.4], [4.2, 0, 0, 3.6], [1, 0.2, 3, 3]].forEach(([x, y, z, r], i) => felsen.push(faerbe(setze(blob(r, 2, 0.22, 5 + i), [x, y, z], [0, 0, 0], [1, 0.62, 1]), (a, b, c, nx, ny) => (ny > 0.7 && b > 2 ? '#8ac058' : '#a89a86'))));
      g.add(netz(fuege(felsen), B.M.fern));
      const turm = [faerbe(zylinder(1.6, 2.5, 13, 22, '#fff', 26), (x, y) => (Math.floor((y - 0.2) / 2.6) % 2 ? '#ffffff' : '#e8353c')).translate(0, 3.4, 0),
        setze(zylinder(2.2, 2.2, 0.35, 22, '#4a4a60'), [0, 16.4, 0]),
        setze(faerbe(flach(new T.TorusGeometry(2.15, 0.09, 6, 26).rotateX(Math.PI / 2)), '#4a4a60'), [0, 17.4, 0]),
        setze(kegel(1.75, 1.8, 18, '#e8353c'), [0, 18.9, 0]),
        setze(kugel(0.35, '#ffd23f', 10), [0, 20.9, 0]),
        setze(kiste(1.0, 1.9, 0.3, '#8a5a32', 0.3), [0, 4.4, 2.3], [-0.06, 0, 0])];
      for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; turm.push(setze(zylinder(0.07, 0.07, 2.2, 5, '#4a4a60'), [Math.cos(a) * 1.4, 16.7, Math.sin(a) * 1.4])); }
      g.add(netz(fuege(turm), B.M.fern));
      g.add(netz(fuege([setze(kugel(1.2, '#fff0a0', 18), [0, 17.8, 0], [0, 0, 0], [1, 0.9, 1]), setze(kugel(0.45, '#ffe08a', 10), [0, 9.6, 1.95]), setze(kugel(0.45, '#ffe08a', 10), [0, 13.4, 1.7])]), B.M.fernLicht, { empfang: false }));
      const strahl = new T.Mesh(new T.ConeGeometry(2.4, 17, 18, 1, true).translate(0, -8.5, 0).rotateZ(Math.PI / 2), new T.MeshBasicMaterial({ color: '#fff3b0', transparent: true, opacity: 0.16, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, fog: false }));
      strahl.position.set(0, 17.8, 0);
      g.add(strahl);
      if (!W.reducedMotion) api.animiere((dt, t) => { strahl.rotation.y = t * 0.5; });
      return g;
    }

    function bauen() {
      const ende = api.ende;
      B.meer({ seite: 1, ab: 9, weit: 85 });
      const s1 = B.ort(0), s2 = B.ort(2), s3 = B.ort(4), s4 = B.ort(5);
      B.stelle(schirm('#ff5f6d'), s1, -6.6, { r: 2, dreh: 0.4 });
      B.stelle(sandburg(), s1 + 3, 6.2, { r: 2, dreh: -0.5, skala: 1.2 });
      B.stelle(steg(), s2, 7.4, { r: 1.5, dreh: 0 });
      B.stelle(schirm('#3fa9ff'), s3, 6.4, { r: 2, dreh: -0.6 });
      B.stelleHaus(s3 + 4, -9, { wand: '#bfeaf2', dach: '#ff8a5a', tuer: '#2f7fb8', breit: 3.2 });
      B.stelle(sandburg(), s4, -6.2, { r: 2, dreh: 0.5 });
      // Schiffe und springende Delfine draußen auf dem Meer
      [[18, 20, '#ffffff'], [46, 27, '#ff9ad1'], [ende - 6, 22, '#9fe8ff']].forEach(([s, off, f], i) => {
        const boot = schiff(f, B.M.fest);
        const p = api.punkt(s, off);
        boot.position.set(p.x, api.basis(s) - 0.5, p.z);
        boot.rotation.y = -0.5 + i * 0.4;
        api.add(boot);
        if (!W.reducedMotion) api.animiere((dt, t) => { boot.rotation.z = Math.sin(t * 0.9 + i) * 0.05; boot.position.y = api.basis(s) - 0.5 + Math.sin(t * 1.2 + i * 2) * 0.1; });
      });
      [[24, 12.5, 0], [s3 - 4, 13.5, 2.2], [s4 + 8, 12, 4.1]].forEach(([s, off, ph]) => {
        const p = api.punkt(s, off);
        B.tier('delfin', s, off, {
          y: api.basis(s) - 0.6, hoehe: 1.6, radius: 1.3, dreh: -0.6, frei: 0.2,
          update(dt, t, b) {
            if (W.reducedMotion) { b.figur.position.y = 0.4; return; }
            const u = ((t + ph) % 5) / 1.7;
            b.figur.position.y = u < 1 ? Math.sin(u * Math.PI) * 2.2 - 0.3 : -0.45;
            b.figur.rotation.z = u < 1 ? (0.5 - u) * 1.5 : 0;
            if (u >= 1 && !b.nass) api.funken(new T.Vector3(p.x, api.basis(s) - 0.2, p.z), ['#ffffff', '#bfefff'], 8, { gr: 0.5 });
            b.nass = u >= 1;
          },
        });
      });

      // Krabben, Enten, Strandkinder
      [[13, -4.6], [15, 5.2], [s2 + 5, -4.4], [s4 - 3, 4.8], [ende - 8, 5.4]].forEach(([s, off]) => B.tier('krabbe', s, off, {
        hoehe: 0.85, radius: 0.8,
        update(dt, t, b) { if (!W.reducedMotion) b.figur.position.x = Math.sin(t * 0.8 + s) * 0.55; },
      }));
      B.tier('ente', s2 + 2, 10.4, { y: api.basis(s2) - 0.45, hoehe: 0.9, frei: 0.1 });
      B.tier('maedchen', s1 + 1.5, -5.4, { hoehe: 2.0 });
      B.tier('junge', s3 - 2, -5.8, { hoehe: 2.0 });

      // Palmen, Felsen, Strandgut
      const palme = B.palme();
      B.pflanze(palme, B.M.laub, { n: 42, seite: -1, dMin: 8, dMax: 17, luft: 4.5, frei: 1.2, skala: [0.85, 1.35], schatten: true, dichte: 'baum', name: 'palme', hebe: -0.1 });
      B.pflanze(palme, B.M.laub, { n: 9, seite: 1, dMin: 6.5, dMax: 8, luft: 7, frei: 1.2, skala: [0.8, 1.1], schatten: true, name: 'palme-ufer', hebe: -0.1 });
      B.pflanze(B.baumRund(['#1f7a4a', '#8fd058']), B.M.laub, { n: 90, seite: -1, dMin: 17, dMax: 42, luft: 3, frei: 0, skala: [1.1, 1.8], name: 'baum-fern', stueck: 90, empfang: false, farben: ['#ffffff', '#e8ffc8', '#d0ffe8'] });
      B.pflanze(B.busch(['#2a8a4a', '#a8e060'], 50, '#ff6fa8'), B.M.laub, { n: 50, seite: -1, dMin: 3, dMax: 14, luft: 2, frei: 0.6, skala: [0.7, 1.4], name: 'busch' });
      B.pflanze(B.fels('#e0d8c4', '#a89a86'), B.M.stein, { n: 44, seite: 1, dMin: 6.8, dMax: 9.6, luft: 2, frei: 0.3, skala: [0.5, 1.7], name: 'fels' });
      B.pflanze(muschel(), B.M.glanz, { n: 90, dMin: 1.8, dMax: 7.5, luft: 1.2, frei: 0.2, skala: [0.7, 1.5], name: 'muscheln', stueck: 60, hebe: 0, farben: ['#ffffff', '#ffe8b0', '#d8c8ff'] });
      B.pflanze(seestern(), B.M.glanz, { n: 36, dMin: 2, dMax: 8, luft: 2, frei: 0.3, skala: [0.8, 1.5], name: 'seesterne', stueck: 80, hebe: 0, farben: ['#ffffff', '#ffd0e8', '#ffff90'] });
      B.pflanze(duene(), B.M.krautig, { n: 520, seite: -1, dMin: 2, dMax: 16, frei: 0.1, skala: [0.6, 1.3], dichte: 'gras', name: 'gras', stueck: 44, hebe: 0 });
      B.blumen({ n: 26, farben: ['#ff6fa8', '#ffffff', '#ffd23f'], dMin: 3, dMax: 12 });
      B.kiesel(['#ffffff', '#ffe0ee', '#fff0c8']);
      B.luft({ pollen: 60, blasen: 46, falter: 4, strahlen: true, strahlFarbe: '#fff6c8' });
      B.wolken(8);
    }

    return {
      himmel: { oben: '#1f74e0', mitte: '#78d4fa', horizont: '#e8fbff', sonne: [0.35, 0.36, -0.86], sonnenFarbe: '#fff4b8', wolken: 0.5 },
      nebel: { farbe: '#cfeefa', nah: 40, fern: 135 },
      licht: { himmel: '#e8f8ff', boden: '#d8b070', hemi: 1.4, sonne: 2.3, sonnenFarbe: '#fff0c8', stand: [10, 24, 8], belichtung: 0.98, glanz: 0.3 },
      gelaende: {
        gras: ['#e2bc74', '#f2d28e', '#fbe5ae'], huegel: 1.7,
        hoehe: (x, z, d) => (d > 7.5 ? -Math.min(3.2, (d - 7.5) * 0.55) : 0),
        farbe(c, x, z, d) {
          if (d < -11) c.lerp(gruen, Math.min(1, (-d - 11) * 0.25));
          else if (d > 8) c.lerp(nass, Math.min(0.85, (d - 8) * 0.4));
        },
      },
      weg: { farbe: '#d89a5a', fleck: '#b87a42', rand: '#f8e2a8' },
      gastgeber: ['ente', 'krabbe'],
      schenker: 'delfin',
      markeAbstand: 24, markeRadius: 9,
      wahrzeichen,
      podest: B.podest('sand'),
      tor: B.tor('holz'),
      truhe() {
        const g = new T.Group();
        const sb = sandburg();
        sb.position.set(-3.1, 0, -1.4);
        sb.scale.setScalar(0.85);
        g.add(sb);
        [[2.7, 0.3, 2.2], [3.2, -1.2, 1.6], [-2.2, 1.2, 1.4]].forEach(([x, z, k], i) => { const m = netz(i % 2 ? seestern() : muschel(), B.M.glanz); m.position.set(x, 0.02, z); m.scale.setScalar(k); g.add(m); });
        return g;
      },
      bauen,
    };
  }

  W.register('reiseThema', 'meer', baue);
})();
