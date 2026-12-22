/* ==========================================================================
   3D-Reise, Kapitel „fest“: das große Sommerfest.
   Vertrag: js/world3d/reise/engine.js, Baukasten: js/world3d/reise/welt.js.

   Abendfest mit Wimpelketten, Lampions, Luftballons, Karussell, Buden,
   Torten, Konfetti und Feuerwerk; am Wegende das große leuchtende
   Riesenrad. Alle Freunde feiern mit.
   ========================================================================== */
(function () {
  'use strict';
  const W = window.LT && window.LT.w3d;
  if (!W) return;
  const TAU = Math.PI * 2;
  const BUNT = ['#e8353c', '#ff9a1f', '#ffd21f', '#3fbf4a', '#2e9be8', '#8b5cf6', '#ff5fa8'];

  function baue(api) {
    const { T, rng, geo, netz, stoff } = api;
    const { kugel, blob, zylinder, kegel, kiste, rohr, faerbe, verlauf, setze, fuege, flach } = geo;
    const B = api.welt;

    function ballons(saat) {
      const l = [], schnur = [];
      [[0, 3.4, 0], [-0.55, 2.9, 0.2], [0.55, 2.95, -0.1], [0.15, 2.7, 0.45]].forEach(([x, y, z], i) => {
        const f = BUNT[(i * 2 + saat) % 7];
        l.push(setze(kugel(0.42, f, 14), [x, y, z], [0, 0, 0], [1, 1.2, 1]), setze(kegel(0.08, 0.12, 6, f), [x, y - 0.58, z]));
        schnur.push(rohr([[0, 0.3, 0], [x * 0.6, y * 0.55, z * 0.6], [x, y - 0.55, z]], 0.012, '#ffffff', 8, 3));
      });
      return B.bau(l.concat(schnur, [zylinder(0.14, 0.2, 0.35, 8, '#8a5a32')]), B.M.glanz);
    }
    function karussell() {
      const a = new T.Color('#e8353c'), w = new T.Color('#fff6df');
      const g = B.gruppe(B.bau([zylinder(2.6, 2.8, 0.45, 28, '#8b5cf6'), setze(zylinder(0.25, 0.3, 3.2, 12, '#ffd23f'), [0, 0.4, 0])]));
      const dreh = new T.Group();
      const dach = flach(new T.ConeGeometry(2.9, 1.5, 24, 1, true));
      faerbe(dach, (x, y, z) => (Math.floor((Math.atan2(z, x) / TAU + 0.5) * 12) % 2 ? a : w));
      const l = [setze(dach, [0, 4.25, 0]), setze(kugel(0.24, '#ffd23f', 10), [0, 5.1, 0]), setze(faerbe(flach(new T.TorusGeometry(2.85, 0.11, 6, 36).rotateX(Math.PI / 2)), '#ffd23f'), [0, 3.5, 0])];
      for (let i = 0; i < 6; i++) {
        const p = (i / 6) * TAU, x = Math.cos(p) * 1.9, z = Math.sin(p) * 1.9, f = BUNT[i];
        l.push(setze(zylinder(0.045, 0.045, 3.1, 6, '#ffd23f'), [x, 0.45, z]), setze(kugel(0.42, f, 12), [x, 1.35 + (i % 2) * 0.35, z], [0, -p, 0], [0.7, 0.75, 1.3]), setze(kugel(0.25, f, 10), [x - Math.sin(p) * 0.5, 1.75 + (i % 2) * 0.35, z + Math.cos(p) * 0.5]));
      }
      dreh.add(netz(fuege(l), stoff({ doppel: true, rand: 0.35 }), { schatten: true }));
      const lichter = [];
      for (let i = 0; i < 16; i++) { const p = (i / 16) * TAU; lichter.push(setze(kugel(0.12, '#fff0a0', 6), [Math.cos(p) * 2.88, 3.36, Math.sin(p) * 2.88])); }
      dreh.add(B.leuchten(lichter));
      g.add(dreh);
      if (!W.reducedMotion) api.animiere((dt, t) => { dreh.rotation.y = t * 0.5; });
      return g;
    }
    const torte = () => B.bau([zylinder(0.75, 0.8, 0.7, 10, '#c8924a'), setze(zylinder(0.7, 0.7, 0.5, 22, '#ffd0e0'), [0, 0.7, 0]), setze(zylinder(0.5, 0.5, 0.42, 20, '#fff3e0'), [0, 1.2, 0]), setze(faerbe(flach(new T.TorusGeometry(0.69, 0.07, 6, 24).rotateX(Math.PI / 2)), '#ff5fa8'), [0, 1.2, 0]), ...[0, 1, 2, 3, 4].flatMap((i) => { const a = (i / 5) * TAU; return [setze(zylinder(0.03, 0.03, 0.3, 5, BUNT[i]), [Math.cos(a) * 0.3, 1.62, Math.sin(a) * 0.3]), setze(kegel(0.045, 0.13, 6, '#ffd21f'), [Math.cos(a) * 0.3, 1.92, Math.sin(a) * 0.3])]; })], B.M.glanz);
    function feuerwerk() {
      if (W.reducedMotion) return;
      let zeit = 0.6;
      const v = new T.Vector3();
      api.animiere((dt) => {
        if ((zeit -= dt) > 0) return;
        zeit = 0.6 + Math.random() * 0.8;
        const s = api.sicht() + 24 + Math.random() * 26;
        const q = api.punkt(s, (Math.random() - 0.5) * 30);
        const f = BUNT[Math.floor(Math.random() * 7)];
        api.funken(v.set(q.x, 9 + Math.random() * 7, q.z), [f, '#ffffff'], 24, { gr: 0.9, kraft: 2.3 });
      });
    }

    function wahrzeichen() {
      const g = new T.Group();
      const R = 9, hoch = 11;
      g.add(netz(fuege([rohr([[-4.6, 0, 1.3], [0, hoch, 0.9]], 0.34, '#c8c0e8', 2, 8), rohr([[4.6, 0, 1.3], [0, hoch, 0.9]], 0.34, '#c8c0e8', 2, 8), setze(kiste(11, 0.8, 4, '#8b5cf6', 0.2), [0, 0.4, 0])]), B.M.fern));
      const rad = new T.Group();
      rad.position.set(0, hoch, 0);
      const l = [faerbe(flach(new T.TorusGeometry(R, 0.24, 6, 56)), '#ffffff'), faerbe(flach(new T.TorusGeometry(R * 0.62, 0.14, 6, 44)), '#ffffff')];
      for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; l.push(rohr([[0, 0, 0], [Math.cos(a) * R, Math.sin(a) * R, 0]], 0.09, '#e8e0ff', 1, 5)); }
      l.push(setze(kugel(1, '#ffd23f', 16), [0, 0, 0.2]));
      rad.add(netz(fuege(l), B.M.fern));
      const lichter = [];
      for (let i = 0; i < 36; i++) { const a = (i / 36) * TAU; lichter.push(setze(kugel(0.3, BUNT[i % 7], 6), [Math.cos(a) * R, Math.sin(a) * R, 0.35])); }
      rad.add(netz(fuege(lichter), stoff({ leuchten: 0.9, leuchtFarbe: '#ffc880', nebelMax: 0.25 }), { empfang: false }));
      g.add(rad);
      const gondeln = [];
      for (let i = 0; i < 12; i++) {
        const k = netz(fuege([setze(kiste(1.5, 1.1, 1.2, BUNT[i % 7], 0.4), [0, -0.9, 0]), setze(kegel(1.1, 0.5, 8, BUNT[(i + 3) % 7]), [0, -0.3, 0])]), B.M.fern);
        g.add(k);
        gondeln.push(k);
      }
      const drehe = (t) => {
        rad.rotation.z = t * 0.12;
        gondeln.forEach((k, i) => { const a = (i / 12) * TAU + rad.rotation.z; k.position.set(Math.cos(a) * R, hoch + Math.sin(a) * R, 0.6); });
      };
      drehe(0);
      if (!W.reducedMotion) api.animiere((dt, t) => drehe(t));
      return g;
    }

    function bauen() {
      const ende = api.ende;
      const s1 = B.ort(0), s2 = B.ort(2), s3 = B.ort(4), s4 = B.ort(5);
      B.stelle(karussell(), s2, -9.6, { r: 3.6, dreh: 0 });
      B.stelle(karussell(), s4 + 2, 10, { r: 3.6, dreh: 0 });
      B.stelle(torte(), s1 + 2, 5.8, { r: 1.4, skala: 1.3 });
      B.stelle(torte(), s3 + 2, -5.8, { r: 1.4, skala: 1.2 });
      [[s1, -6.4, 0], [13, 5.4, 3], [s2 + 3, 6.6, 1], [s3 - 2, 6, 4], [s4, -5.8, 2], [ende - 7, -5.4, 5], [ende - 7, 5.4, 6]].forEach(([s, off, f]) => { const b = B.stelle(ballons(f), s, off, { r: 0.7, dreh: 0 }); B.schwebe(b, 0.12, 1.4); });
      B.girlanden([B.ort(0), B.ort(1), B.ort(2), B.ort(3), B.ort(4), B.ort(5), ende - 9], BUNT);
      B.laternen({ abstand: 9.5, s0: 9, licht: '#ffd070', pfahl: '#5a3a6a' });
      feuerwerk();
      api.fallend({ n: 60, farben: BUNT, groesse: 0.17 });

      B.tier('junge', 13.6, -4.6, { hoehe: 2.1, hop: 0.9 });
      B.tier('maedchen', 15.4, -5.4, { hoehe: 2.1, hop: 0.9 });
      B.tier('baer', s1 + 5, 6.4, { hoehe: 2.3, radius: 1.3, hop: 0.8 });
      B.tier('koenig', s2 + 5, -5, { hoehe: 2.4 });
      B.tier('pinguin', s2 + 1, 5, { hoehe: 1.4, hop: 0.9 });
      B.tier('alien', s3 + 4, 5.2, { hoehe: 1.4, hop: 0.9 });
      B.tier('roboter', s3 - 3, -5.4, { hoehe: 1.8 });
      B.tier('kuh', s4 - 1, -7.6, { hoehe: 2.0, radius: 1.3 });
      B.herde('hase', ende - 13, 5.6, 3, { hoehe: 1.05, radius: 0.7, hop: 0.9 });

      B.waldband({ nah: [B.baumRund(['#1f6a4a', '#7ac060'], 18), B.baumRund(['#3a5a8a', '#80b0d0'], 19)], mittel: [B.baumRund(['#24604e', '#6aa870']), B.pappel(['#24504e', '#5a9a68'])], fern: [B.baumRund(['#2a4a58', '#5a8a78'])], n: [32, 66, 90], d: [[13, 18], [19, 32], [32, 50]] });
      B.wiese({ n: 1500, g: B.gras('#2f7a3a', '#56a848', '#b8e070', 0.7), farben: ['#ffffff', '#fff0c0'] });
      B.blumen({ n: 110 });
      B.kiesel(['#ffffff', '#ffe0f0', '#fff0c8', '#d8f0ff']);
      B.luft({ gluehen: 80, pollen: 30, falter: 4, strahlen: false, funkelFarbe: '#ffe070' });
      B.wolken(4, '#ffc8e0');
    }

    return {
      himmel: { oben: '#141252', mitte: '#4a3a98', horizont: '#ff9ab0', sonne: [-0.38, 0.1, -0.92], sonnenFarbe: '#ffb060', wolken: 0.25, sterne: 0.95 },
      nebel: { farbe: '#a86a9e', nah: 36, fern: 124 },
      licht: { himmel: '#e0d0ff', boden: '#7a5a5a', hemi: 1.65, sonne: 1.9, sonnenFarbe: '#ffc090', stand: [-14, 18, 11], belichtung: 1.06, glanz: 0.6 },
      gelaende: { gras: ['#276040', '#438a4c', '#72b25c'], huegel: 2.4 },
      weg: { farbe: '#d8a8a0', fleck: '#b88088', rand: '#ffd070' },
      gastgeber: ['junge', 'baer'],
      schenker: 'maedchen',
      markeAbstand: 30, markeRadius: 13,
      wahrzeichen,
      podest: B.podest('teppich'),
      tor: B.tor('ballon'),
      portal: ['#fff2b0', '#ff7ad8'],
      truhe() {
        const g = new T.Group();
        [-1, 1].forEach((v) => { const b = ballons(v > 0 ? 3 : 0); b.position.set(v * 3.3, 0, -1); g.add(b); });
        const k = torte(); k.position.set(2.4, 0, -2.2); g.add(k);
        return g;
      },
      bauen,
    };
  }

  W.register('reiseThema', 'fest', baue);
})();
