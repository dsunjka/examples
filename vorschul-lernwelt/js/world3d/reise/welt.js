/* ==========================================================================
   3D-Reise: gemeinsamer Baukasten der Themen → W.reiseWelt(api) = api.welt.
   Pflanzen, Steine, Häuser, Wasser, Tore, Podeste, Bewohner und Zauberluft –
   damit eine Themen-Datei nur noch beschreibt, was ihren Ort besonders macht.
   ========================================================================== */
(function () {
  'use strict';
  const LT = window.LT;
  const W = LT && LT.w3d;
  if (!W) return;
  const TAU = Math.PI * 2;

  /* ---------- Stimmen der Bewohner (Töne, keine gesprochenen Sätze) ---------- */
  const folge = (liste, opts) => (sfx) => { if (sfx.tone) liste.forEach(([hz, dauer, ziel, spaeter]) => sfx.tone(hz, dauer, Object.assign({ slideTo: ziel || hz, delay: spaeter || 0 }, opts))); };
  const TOENE = {
    muh: folge([[150, 0.55, 118], [128, 0.4, 100, 0.1]], { type: 'sawtooth', volume: 0.16 }),
    oink: folge([[260, 0.09, 180], [300, 0.14, 190, 0.16]], { type: 'square', volume: 0.16 }),
    maeh: folge([[420, 0.11, 390], [430, 0.11, 390, 0.13], [420, 0.16, 350, 0.26]], { type: 'sawtooth', volume: 0.13 }),
    gack: folge([[620, 0.07, 500], [640, 0.07, 500, 0.12], [820, 0.18, 560, 0.24]], { type: 'square', volume: 0.13 }),
    piep: folge([[1500, 0.07, 1900], [1600, 0.09, 2100, 0.11]], { type: 'sine', volume: 0.3 }),
    quak: folge([[180, 0.11, 300], [170, 0.2, 320, 0.16]], { type: 'square', volume: 0.22 }),
    summ: folge([[210, 0.45, 260], [260, 0.3, 200, 0.3]], { type: 'sawtooth', volume: 0.13 }),
    huhu: folge([[392, 0.32, 330], [349, 0.5, 262, 0.42]], { type: 'sine', volume: 0.45 }),
    keck: folge([[880, 0.075], [1175, 0.075, 0, 0.08], [988, 0.075, 0, 0.16], [1319, 0.12, 0, 0.24]], { type: 'triangle', volume: 0.33 }),
    tief: folge([[196, 0.22, 147], [147, 0.3, 131, 0.2]], { type: 'triangle', volume: 0.5 }),
    hoch: folge([[330, 0.18, 520], [520, 0.24, 390, 0.16]], { type: 'triangle', volume: 0.42 }),
    delfin: folge([[900, 0.12, 1600], [1100, 0.1, 1900, 0.14], [1500, 0.2, 900, 0.28]], { type: 'sine', volume: 0.3 }),
    robot: folge([[440, 0.08], [880, 0.08, 0, 0.1], [660, 0.08, 0, 0.2], [990, 0.14, 0, 0.3]], { type: 'square', volume: 0.14 }),
    hallo: folge([[523, 0.13], [659, 0.13, 0, 0.13], [784, 0.2, 0, 0.26]], { type: 'triangle', volume: 0.36 }),
    stern: folge([[784, 0.16], [1047, 0.16, 0, 0.1], [1319, 0.24, 0, 0.2]], { type: 'sine', volume: 0.3 }),
  };
  const STIMME = { kuh: 'muh', schwein: 'oink', schaf: 'maeh', huhn: 'gack', kueken: 'piep', ente: 'quak', frosch: 'quak', biene: 'summ', eule: 'huhu', eichhorn: 'keck', igel: 'piep', hase: 'keck', reh: 'hoch', adler: 'piep', horst: 'piep', delfin: 'delfin', pinguin: 'quak', kamel: 'tief', baer: 'tief', eisbaer: 'tief', roboter: 'robot', alien: 'robot', komet: 'stern', krabbe: 'keck', pilzkoenig: 'hallo', buecherwurm: 'hoch' };

  W.reiseWelt = function (api) {
    const { T, rng, geo, stoff, netz } = api;
    const { kugel, blob, zylinder, kegel, kiste, rohr, faerbe, verlauf, setze, fuege, flach } = geo;
    const V3 = (x, y, z) => new T.Vector3(x, y, z);
    const zwischen = (a, b) => a + rng() * (b - a);
    const wahl = (l) => l[Math.floor(rng() * l.length)];
    const still = W.reducedMotion;
    const PODEST = api.PODEST;

    /* ---------- Materialien ---------- */
    const M = {
      laub: stoff({ rand: 0.34, randFarbe: '#e8ffb0', wind: 0.005, windAb: 1.4, nah: true }),
      krautig: stoff({ rand: 0.22, randFarbe: '#f0ffc0', wind: 0.07, windAb: 0.08, doppel: true }),
      fest: stoff({ rand: 0.24, nah: true }),
      glanz: stoff({ rand: 0.45, randFarbe: '#ffffff', nah: true }),
      stein: stoff({ rand: 0.2, glatt: false, nah: true }),
      warm: stoff({ leuchten: 0.95, leuchtFarbe: '#ff9a1f' }),
      fern: stoff({ rand: 0.3, randFarbe: '#ffffff', nebelMax: 0.42 }),
      fernLicht: stoff({ leuchten: 1.1, leuchtFarbe: '#ffb338', nebelMax: 0.3 }),
    };

    /* ---------- freigehaltene Kreise ---------- */
    const belegt = [];
    const reserviere = (s, off, r) => { const p = api.punkt(s, off); belegt.push({ x: p.x, z: p.z, r }); return p; };
    const offen = (p, r = 0) => !belegt.some((b) => Math.hypot(p.x - b.x, p.z - b.z) < b.r + r);

    /* ==================================================================
       Bausteine (Geometrien, Ursprung am Boden)
       ================================================================== */
    const krone = (x, y, z, r, unten, oben, det = 1, saat = 1) => setze(verlauf(blob(r, det, 0.13, saat), unten, oben, -r * 0.9, r), [x, y, z]);
    const stammGeo = (h, r, farbe = '#8a5a36') => rohr([[0, 0, 0], [0.04, h * 0.4, 0.02], [-0.04, h * 0.75, 0], [0.02, h, 0]], (k) => r * (1 - 0.5 * k + 0.5 * Math.pow(1 - k, 5)), farbe, 5, 7);

    function baumLaub([u, o], { frucht = null, saat = 1 } = {}) {
      const l = [stammGeo(2.6, 0.32), krone(0, 3.45, 0, 1.3, u, o, 2, saat), krone(0.95, 2.95, 0.15, 0.8, u, o, 1, saat + 1), krone(-0.95, 3.05, -0.1, 0.86, u, o, 1, saat + 2), krone(0.1, 4.4, -0.15, 0.82, u, o, 1, saat + 3), krone(-0.15, 3.0, 0.8, 0.7, u, o, 1, saat + 4)];
      if (frucht) {
        for (let i = 0; i < 16; i++) {
          const a = i * 2.39996, h = 2.6 + (i % 7) * 0.3, r = 1.35 - Math.abs(h - 3.4) * 0.3;
          l.push(setze(faerbe(flach(new T.OctahedronGeometry(0.17, 1)), frucht), [Math.cos(a) * r, h, Math.sin(a) * r * 0.85]));
        }
      }
      return fuege(l);
    }
    /** runder Lutscher-Baum (Park, Schulhof) */
    function baumRund([u, o], saat = 3) {
      return fuege([stammGeo(2.2, 0.22), krone(0, 3.1, 0, 1.25, u, o, 2, saat)]);
    }
    function pappel([u, o]) {
      return fuege([stammGeo(1.2, 0.2), setze(verlauf(blob(0.75, 2, 0.09, 8), u, o, -0.75, 0.75), [0, 3.1, 0], [0, 0, 0], [1, 3, 1])]);
    }
    function tanne([u, o], { schnee = false, seg = 11 } = {}) {
      const l = [zylinder(0.13, 0.22, 0.9, 6, '#6a4428')];
      [[1.35, 1.5, 0.6], [1.08, 1.4, 1.45], [0.8, 1.25, 2.3], [0.52, 1.15, 3.05]].forEach(([r, h, y], n) => {
        let g = new T.ConeGeometry(r, h, seg, 1, true).translate(0, h / 2, 0);
        const p = g.attributes.position;
        for (let i = 0; i < p.count; i++) {
          if (p.getY(i) > 0.01) continue;
          const zacke = Math.round((Math.atan2(p.getX(i), p.getZ(i)) / TAU) * seg) & 1;
          p.setXYZ(i, p.getX(i) * (zacke ? 0.8 : 1.08), zacke ? 0.2 : -0.06, p.getZ(i) * (zacke ? 0.8 : 1.08));
        }
        g.computeVertexNormals();
        const ni = flach(g);
        if (schnee) { const A = new T.Color(u), B = new T.Color(o), S = new T.Color('#f4faff'); faerbe(ni, (x, yy) => (yy > h * 0.42 ? S : A.clone().lerp(B, yy / h))); }
        else verlauf(ni, u, o, 0, h * 0.85);
        l.push(setze(ni, [0, y, 0], [0, n * 0.5, 0]));
      });
      return fuege(l);
    }
    function palme() {
      const l = [faerbe(rohr([[0, 0, 0], [0.15, 1.3, 0], [0.55, 2.6, 0], [1.05, 3.8, 0]], (k) => 0.26 - 0.12 * k, '#ffffff', 14, 9), (x, y) => (Math.sin(y * 11) > 0.4 ? '#8a5a2e' : '#b07c44'))];
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * TAU + 0.3;
        const g = new T.PlaneGeometry(0.62, 2.1, 2, 7).translate(0, 1.05, 0);
        const p = g.attributes.position;
        for (let k = 0; k < p.count; k++) {
          const u = p.getY(k) / 2.1, zacke = Math.abs(p.getX(k)) > 0.2 && Math.round(u * 7) % 2 ? 0.62 : 1;
          p.setXYZ(k, p.getX(k) * (1 - u * 0.8) * zacke, Math.sin(u * 2.4) * 0.75 - Math.abs(p.getX(k)) * 0.35, u * 2.0);
        }
        g.computeVertexNormals();
        const ni = flach(g);
        const A = new T.Color('#1f7a3a'), B = new T.Color('#9ae04a'), c = new T.Color();
        faerbe(ni, (x, y, z) => c.copy(A).lerp(B, Math.min(1, Math.abs(z) / 1.9)));
        l.push(setze(ni, [1.05, 3.8, 0], [0, a, 0]));
      }
      [[0.9, 3.6, 0.18], [1.2, 3.58, -0.1], [1.05, 3.55, -0.22]].forEach((p) => l.push(setze(kugel(0.17, '#7a4a22', 10), p)));
      return fuege(l);
    }
    function kaktus(v = 0) {
      const gruen = (x, y, z) => (Math.sin(Math.atan2(x, z) * 16) > 0.5 ? '#54b04a' : '#2f8a3a');
      const l = [faerbe(rohr([[0, 0, 0], [0, 1.2, 0], [0, 2.3 + v * 0.5, 0]], 0.3, '#fff', 6, 12), gruen), setze(faerbe(kugel(0.3, '#fff', 12), () => '#3f9c42'), [0, 2.3 + v * 0.5, 0])];
      [[1, 1.0], [-1, 1.5 + v * 0.3]].slice(0, v ? 2 : 1).concat(v ? [] : [[-1, 1.45]]).forEach(([s, y]) => {
        l.push(faerbe(rohr([[0, y, 0], [s * 0.62, y + 0.05, 0], [s * 0.7, y + 0.8, 0]], 0.18, '#fff', 8, 10), gruen), setze(kugel(0.18, '#3f9c42', 10), [s * 0.7, y + 0.8, 0]));
      });
      l.push(setze(kugel(0.14, '#ff5fa8', 8), [0, 2.62 + v * 0.5, 0], [0, 0, 0], [1, 0.7, 1]));
      return fuege(l);
    }
    function busch([u, o], saat = 30, beeren = null) {
      const l = [krone(0, 0.32, 0, 0.45, u, o, 1, saat), krone(0.36, 0.22, 0.08, 0.3, u, o, 1, saat + 1), krone(-0.34, 0.24, -0.04, 0.33, u, o, 1, saat + 2)];
      if (beeren) for (let i = 0; i < 9; i++) { const a = i * 2.4, h = 0.22 + (i % 4) * 0.13, r = 0.46 - Math.abs(h - 0.35) * 0.35; l.push(setze(faerbe(flach(new T.OctahedronGeometry(0.08, 0)), beeren), [Math.cos(a) * r, h + 0.05, Math.sin(a) * r])); }
      return fuege(l);
    }
    /** Grasbüschel: spitze, gebogene Halme */
    function gras(u = '#3f8a2e', m = '#79bf3c', o = '#d8f070', hoch = 1) {
      const pos = [], col = [], nor = [];
      const cu = new T.Color(u), cm = new T.Color(m), co = new T.Color(o);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * TAU + i * 0.7, r = 0.04 + (i % 3) * 0.05;
        const x = Math.cos(a) * r, z = Math.sin(a) * r, h = (0.28 + ((i * 7) % 5) * 0.06) * hoch, b = 0.045;
        const nx = Math.cos(a) * 0.14, nz = Math.sin(a) * 0.14, qx = -Math.sin(a) * b, qz = Math.cos(a) * b;
        const P0 = [x - qx, 0, z - qz], P1 = [x + qx, 0, z + qz];
        const M0 = [x + nx * 0.5 - qx * 0.7, h * 0.62, z + nz * 0.5 - qz * 0.7], M1 = [x + nx * 0.5 + qx * 0.7, h * 0.62, z + nz * 0.5 + qz * 0.7];
        const Sp = [x + nx * 1.5, h, z + nz * 1.5];
        [[P0, cu], [P1, cu], [M1, cm], [P0, cu], [M1, cm], [M0, cm], [M0, cm], [M1, cm], [Sp, co]].forEach(([p, c]) => { pos.push(p[0], p[1], p[2]); col.push(c.r, c.g, c.b); nor.push(nx * 1.4, 0.95, nz * 1.4); });
      }
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
      g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3));
      g.setAttribute('color', new T.Float32BufferAttribute(col, 3));
      return g;
    }
    /** Blume: Stiel, weiße Blütenblätter (Farbe je Instanz), gelbe Mitte */
    function blume(blaetter = 6) {
      const pos = [], col = [], nor = [];
      const stiel = new T.Color('#3f8a2e'), weiss = new T.Color('#ffffff'), zart = new T.Color('#e8e8e8'), gelb = new T.Color('#ffbe14');
      const ecke = (p, c) => { pos.push(p[0], p[1], p[2]); col.push(c.r, c.g, c.b); nor.push(p[0] * 1.5, 1, p[2] * 1.5); };
      [[-0.022, 0, 0.022, 0], [0, -0.022, 0, 0.022]].forEach(([x0, z0, x1, z1]) => { ecke([x0, 0, z0], stiel); ecke([x1, 0, z1], stiel); ecke([0, 0.36, 0], stiel); });
      for (let i = 0; i < blaetter; i++) {
        const a = (i / blaetter) * TAU, d = 0.62 * (TAU / blaetter);
        const p = (w, r, y) => [Math.sin(w) * r, y, Math.cos(w) * r];
        const m = [0, 0.35, 0], l = p(a - d * 0.8, 0.12, 0.385), sp = p(a, 0.19, 0.4), r = p(a + d * 0.8, 0.12, 0.385);
        [[m, zart], [l, weiss], [sp, weiss], [m, zart], [sp, weiss], [r, weiss]].forEach(([q, c]) => ecke(q, c));
        ecke([0, 0.425, 0], gelb); ecke(p(a - d, 0.055, 0.39), gelb); ecke(p(a + d, 0.055, 0.39), gelb);
      }
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
      g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3));
      g.setAttribute('color', new T.Float32BufferAttribute(col, 3));
      return g;
    }
    const fels = (oben = '#9ab06a', seite = '#848a8e', fein = 1, v = 0) => faerbe(setze(blob(0.5, fein, 0.32, 40 + v), [0, 0.2, 0], [0, 0, 0], [1.2, 0.72, 1]), (x, y, z, nx, ny) => (ny > 0.62 ? oben : y > 0.25 ? new T.Color(seite).offsetHSL(0, 0, 0.09) : seite));
    function kristall([u, o]) {
      const l = [[0, 0, 0.2, 1.3, 0], [0.26, 0.06, 0.13, 0.8, -0.35], [-0.24, 0.1, 0.11, 0.65, 0.4], [0.04, -0.24, 0.1, 0.5, 0.1]].map(([x, z, r, h, n]) => {
        const g = fuege([zylinder(r, r * 1.1, h, 6, '#ffffff', 1, true), setze(kegel(r, r * 1.6, 6), [0, h, 0])]);
        verlauf(g, u, o, 0, h + r);
        return setze(g, [x, -0.05, z], [n * 0.3, 0, n]);
      });
      return fuege(l);
    }
    function pilz(hutFarbe = '#e8352c') {
      const hut = (r, h, x, z, neig) => {
        const l = [faerbe(flach(new T.SphereGeometry(r, 12, 6, 0, TAU, 0, Math.PI * 0.55)), hutFarbe), setze(faerbe(flach(new T.CircleGeometry(r * 0.99, 12).rotateX(Math.PI / 2)), '#ffe9c6'), [0, -r * 0.13, 0])];
        [[0, 0], [1.0, 0.75], [2.7, 0.8], [4.3, 0.7], [5.4, 0.95], [1.9, 0.45]].forEach(([a, w]) => l.push(setze(faerbe(flach(new T.OctahedronGeometry(r * 0.17, 0)), '#fffaf0'), [Math.sin(w) * Math.cos(a) * r, Math.cos(w) * r, Math.sin(w) * Math.sin(a) * r], [0, a, 0], [1, 0.5, 1])));
        return setze(fuege(l), [x, h, z], [neig, 0, neig * 0.6]);
      };
      return fuege([zylinder(0.085, 0.13, 0.42, 7, '#fff1d8', 1, true), hut(0.3, 0.42, 0, 0, 0.08), setze(zylinder(0.045, 0.065, 0.2, 5, '#fff1d8', 1, true), [0.3, 0, 0.12]), hut(0.14, 0.2, 0.3, 0.12, -0.2)]);
    }
    /** Häuschen: { fest, licht } (Fenster leuchten warm), Vorderseite +z */
    function haus({ wand = '#ffe2b8', dach = '#e8503c', tuer = '#8a5a32', breit = 3, hoch = 2.2, tief = 2.4, dachHoch = 1.5 } = {}) {
      const l = [kiste(breit, hoch, tief, wand, 0.08).translate(0, hoch / 2, 0)];
      const giebel = new T.Shape();
      giebel.moveTo(-breit / 2 - 0.25, 0); giebel.lineTo(0, dachHoch); giebel.lineTo(breit / 2 + 0.25, 0); giebel.closePath();
      const d = flach(new T.ExtrudeGeometry(giebel, { depth: tief + 0.45, bevelEnabled: false }));
      d.translate(0, hoch, -(tief + 0.45) / 2);
      d.computeVertexNormals();
      const c = new T.Color(dach), c2 = c.clone().multiplyScalar(0.82);
      faerbe(d, (x, y) => (Math.floor((y - hoch) * 6) % 2 ? c : c2));
      l.push(d, kiste(0.34, 0.8, 0.34, '#a8604a', 0.03).translate(breit * 0.25, hoch + dachHoch * 0.75, 0));
      l.push(setze(kiste(0.62, 1.05, 0.08, tuer, 0.06), [-breit * 0.2, 0.52, tief / 2]), setze(kugel(0.05, '#ffd34a', 8), [-breit * 0.2 + 0.18, 0.52, tief / 2 + 0.07]));
      const licht = [];
      [[breit * 0.22, 0.95], [0, hoch + dachHoch * 0.34]].forEach(([x, y], i) => {
        const z = i ? (tief + 0.45) / 2 + 0.02 : tief / 2 + 0.01;
        licht.push(setze(kiste(0.5, 0.5, 0.05, '#ffdc7a', 0.05), [x, y, z]));
        l.push(setze(kiste(0.62, 0.07, 0.09, '#ffffff', 0.02), [x, y - 0.3, z]), setze(kiste(0.05, 0.5, 0.07, '#ffffff', 0), [x, y, z + 0.01]), setze(kiste(0.5, 0.05, 0.07, '#ffffff', 0), [x, y, z + 0.01]));
      });
      return { fest: fuege(l), licht: fuege(licht) };
    }
    /** Haus an (s, off) aufstellen, Blick zum Weg */
    function stelleHaus(s, off, o = {}) {
      const p = reserviere(s, off, (o.breit || 3) * 0.8 * (o.skala || 1));
      const h = haus(o);
      const g = new T.Group();
      g.add(netz(h.fest, M.fest, { schatten: true }), netz(h.licht, M.warm, { empfang: false }));
      g.position.set(p.x, api.boden(p.x, p.z) - 0.08, p.z);
      g.rotation.y = o.dreh != null ? o.dreh : Math.atan2(api.x(s) - p.x, 4);
      g.scale.setScalar(o.skala || 1);
      api.add(g);
      return g;
    }
    /** Turmuhr / Zifferblatt als unbeleuchtete Scheibe */
    function zifferblatt(r) {
      const tex = api.textur(128, 128, (c) => {
        c.fillStyle = '#fffaf0'; c.beginPath(); c.arc(64, 64, 62, 0, TAU); c.fill();
        c.strokeStyle = '#8a5a32'; c.lineWidth = 7; c.stroke();
        c.fillStyle = '#2a2a46';
        for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; c.beginPath(); c.arc(64 + Math.sin(a) * 48, 64 - Math.cos(a) * 48, i % 3 ? 3 : 5.5, 0, TAU); c.fill(); }
        c.lineCap = 'round'; c.strokeStyle = '#2a2a46';
        c.lineWidth = 7; c.beginPath(); c.moveTo(64, 64); c.lineTo(64, 24); c.stroke();
        c.lineWidth = 9; c.beginPath(); c.moveTo(64, 64); c.lineTo(91, 50); c.stroke();
      });
      return new T.Mesh(new T.CircleGeometry(r, 36), new T.MeshBasicMaterial({ map: tex, color: '#eeeeee' }));
    }

    /* ---------- Einzelstücke ---------- */
    /** Teile zu einem Netz (mit Schatten) */
    const bau = (teile, m = M.fest, schatten = true) => netz(fuege(teile), m, { schatten });
    /** selbstleuchtendes Netz */
    const leuchten = (teile, farbe = '#ffb338', staerke = 1.1) => netz(fuege(teile), stoff({ leuchten: staerke, leuchtFarbe: farbe }), { empfang: false });
    const gruppe = (...netze) => { const g = new T.Group(); netze.forEach((n) => g.add(n)); return g; };
    /** an (s, off) aufstellen, Blick zum Weg; r = Platz, der frei bleibt */
    function stelle(obj, s, off, { r = 2, dreh = null, hoch = 0, skala = 1 } = {}) {
      const p = reserviere(s, off, r);
      obj.position.set(p.x, api.boden(p.x, p.z) + hoch, p.z);
      obj.rotation.y = dreh != null ? dreh : Math.atan2(api.x(s) - p.x, 5);
      obj.scale.setScalar(skala);
      api.add(obj);
      return obj;
    }

    /* ==================================================================
       Verteilen
       ================================================================== */
    /** viele gleiche Dinge entlang des Weges (instanziert) */
    function pflanze(g, m, o = {}) {
      const { n = 60, s0 = -18, s1 = api.ende + 30, dMin = 2, dMax = 12, seite = 0, luft = 0, frei = 0.4, skala = [0.8, 1.2], farben = null, dichte = 'deko', schatten = false, stueck = 48, name = '', hebe = -0.04, empfang = true, kipp = 0, rand = 1, nur = null } = o;
      const liste = api.streue({ n, sVon: s0, sBis: s1, dMin, dMax, seite, luft, frei, rand })
        .filter((p) => offen(p, Math.max(0, frei) * 0.5) && (!nur || nur(p)))
        .map((p) => ({ x: p.x, y: p.y + hebe, z: p.z, s: zwischen(skala[0], skala[1]), ry: rng() * TAU, rx: kipp ? (rng() - 0.5) * kipp : 0, rz: kipp ? (rng() - 0.5) * kipp : 0, farbe: farben ? wahl(farben) : '#ffffff' }));
      return api.instanzen(g, m, liste, { schatten, stueck, dichte, name, empfang });
    }
    /** Bäume in drei Tiefen: nah (mit Schatten), mittel, fern; dazu der Rand am Ende des Weges */
    function waldband({ nah = [], mittel = [], fern = [], n = [90, 170, 190], d = [[7.5, 14], [14, 27], [27, 50]], toene = ['#ffffff', '#f4ffd8', '#e4fff0', '#fff4d0'], seite = 0, rand = null, stoffe = M.laub, s0 = -18, s1 = api.ende + 42 } = {}) {
      const verteile = (arten, anzahl, [dMin, dMax], skala, extra) => {
        if (!arten.length) return;
        const je = Math.ceil(anzahl / arten.length);
        arten.forEach((g) => pflanze(g, stoffe, Object.assign({ n: je, s0, s1, dMin, dMax, seite, luft: 3.4, frei: 1.2, skala, farben: toene }, extra)));
      };
      verteile(nah, n[0], d[0], [0.8, 1.25], { schatten: true, dichte: 'baum', name: 'baum-nah', stueck: 48, hebe: -0.12 });
      verteile(mittel, n[1], d[1], [0.95, 1.5], { empfang: false, name: 'baum-mitte', stueck: 60, hebe: -0.15 });
      verteile(fern, n[2], d[2], [1.2, 2.1], { empfang: false, name: 'baum-fern', stueck: 90, frei: 0, hebe: -0.2 });
      const g = rand || fern[0] || mittel[0];
      if (g) {
        const liste = [];
        const marke = api.marke;
        for (let i = 0; i < 70; i++) {
          const s = i < 50 ? (marke ? marke.s + 12 : api.ende + 30) + rng() * 26 : -20 - rng() * 8;
          const off = (rng() - 0.5) * (i < 50 ? 60 : 44);
          if (seite && off * seite < 0 && Math.abs(off) > 6) continue;
          const p = api.punkt(s, off);
          liste.push({ x: p.x, z: p.z, y: api.boden(p.x, p.z) - 0.2, s: zwischen(1.2, 2.2), ry: rng() * TAU });
        }
        api.instanzen(g, stoffe, liste, { empfang: false, stueck: 90, name: 'waldrand' });
      }
    }
    /** Gras auf beiden Seiten und als Kranz um die Podeste */
    function wiese({ g = gras(), n = 2600, farben = ['#ffffff', '#eaffc8', '#fff6b8'], ringe = true, dMax = 12, nur = null } = {}) {
      pflanze(g, M.krautig, { n, s1: api.ende + 24, dMin: 1.3, dMax, rand: 1.35, frei: -0.1, skala: [0.7, 1.35], farben, dichte: 'gras', stueck: 40, name: 'gras', hebe: 0, nur });
      if (!ringe) return;
      const l = [];
      api.stationen.forEach((o) => {
        for (let i = 0; i < 20; i++) {
          const a = rng() * TAU, r = 2.1 + rng() * 0.8, x = o.x + Math.cos(a) * r, z = o.z + Math.sin(a) * r;
          if (Math.abs(api.abstand(x, z)) < 1.3) continue;
          l.push({ x, z, y: api.boden(x, z), s: zwischen(0.55, 1.0), ry: rng() * TAU, farbe: wahl(farben) });
        }
      });
      api.instanzen(g, M.krautig, l, { stueck: 60, dichte: 'gras', name: 'gras-ring' });
    }
    /** Blumen wachsen in Grüppchen */
    function blumen({ n = 110, farben = ['#ff6fa8', '#ffffff', '#ffe14a', '#b98bff', '#ff8a5c', '#6fc8ff'], dMin = 1.6, dMax = 9 } = {}) {
      const l = [];
      api.streue({ n, sVon: -14, sBis: api.ende + 18, dMin, dMax, rand: 1.4, frei: 0.1 }).filter((p) => offen(p)).forEach((p) => {
        const f = wahl(farben);
        for (let i = 0; i < 6; i++) {
          const x = p.x + (rng() - 0.5) * 1.3, z = p.z + (rng() - 0.5) * 1.3;
          if (api.frei(x, z, 0)) l.push({ x, z, y: api.boden(x, z) - 0.02, s: zwischen(0.7, 1.3), ry: rng() * TAU, rx: (rng() - 0.5) * 0.25, farbe: f });
        }
      });
      api.instanzen(blume(6), M.krautig, l, { stueck: 56, dichte: 'deko', name: 'blumen' });
    }
    /** Steinchen am Wegrand */
    function kiesel(farben = ['#ffffff', '#ffeed0', '#dfe6ee'], g = fels('#c8c2b4', '#9c968c', 0)) {
      const l = [];
      for (let i = 0; i < 280; i++) {
        const s = -12 + rng() * (api.ende + 30);
        const p = api.punkt(s, (rng() < 0.5 ? -1 : 1) * (1.2 + rng() * 0.32));
        l.push({ x: p.x, z: p.z, y: api.boden(p.x, p.z) + 0.01, s: zwischen(0.1, 0.24), ry: rng() * TAU, farbe: wahl(farben) });
      }
      api.instanzen(g, M.stein, l, { stueck: 60, dichte: 'deko', name: 'kiesel' });
    }
    /** Lattenzaun beidseits des Weges, mit Lücken bei Stationen, Truhe und Bach */
    function zaun({ d = 4.6, farbe = '#fff3de', pfosten = '#e8cfa4', s0 = -10, s1 = api.ende - 4 } = {}) {
      const feld = fuege([
        zylinder(0.09, 0.1, 0.95, 5, pfosten).translate(0, 0, -0.95),
        setze(faerbe(flach(new T.OctahedronGeometry(0.13, 1)), farbe), [0, 0.98, -0.95]),
        setze(kiste(0.07, 0.11, 1.95, farbe, 0.02), [0, 0.72, 0]),
        setze(kiste(0.07, 0.11, 1.95, farbe, 0.02), [0, 0.4, 0]),
      ]);
      const l = [];
      for (let s = s0; s < s1; s += 1.9) {
        [-1, 1].forEach((seite) => {
          const p = api.punkt(s, seite * d);
          if (!api.frei(p.x, p.z, 0.6) || !offen(p, 0.2)) return;
          const a = api.punkt(s - 0.95, seite * d), b = api.punkt(s + 0.95, seite * d);
          l.push({ x: p.x, z: p.z, y: api.boden(p.x, p.z) - 0.05, s: 1, ry: Math.atan2(b.x - a.x, b.z - a.z) });
        });
      }
      api.instanzen(feld, M.fest, l, { stueck: 48, name: 'zaun' });
    }
    /** nur zeigen, solange es nicht zwischen Kamera und Flo steht (sonst verdeckt es das Bild) */
    function nurVorn(obj, s, ab = 1.2) {
      api.animiere(() => { obj.visible = s - api.sicht() > ab && s - api.sicht() < 48; });
      return obj;
    }
    /** Wimpelketten quer über den Weg */
    function girlanden(liste, farben = ['#ff5f6d', '#ffd23f', '#3fa9ff', '#4fc75a', '#b77bff']) {
      const c = new T.Color();
      const tuch = stoff({ doppel: true, leuchten: 0.12, leuchtFarbe: '#ffffff', wind: 0.012, windAb: -2 });
      liste.forEach((s, i) => {
        const pos = [], col = [], holz = [];
        const a = api.punkt(s, -3.6), b = api.punkt(s, 3.6);
        const ya = api.boden(a.x, a.z), yb = api.boden(b.x, b.z);
        [[a, ya], [b, yb]].forEach(([p, y]) => holz.push(setze(zylinder(0.07, 0.1, 4.4, 8, '#a86a36'), [p.x, y - 0.1, p.z]), setze(kugel(0.15, '#ffd34a', 8), [p.x, y + 4.36, p.z])));
        const N = 13;
        const ort = (u) => [lerp(a.x, b.x, u), lerp(ya, yb, u) + 4.25 - Math.sin(Math.PI * u) * 0.75, lerp(a.z, b.z, u)];
        holz.push(rohr([0, 0.25, 0.5, 0.75, 1].map(ort), 0.018, '#f7efe0', 16, 4));
        for (let k = 0; k < N; k++) {
          const l = ort((k + 0.12) / N), r = ort((k + 0.88) / N), m = ort((k + 0.5) / N);
          c.set(farben[(k + i) % farben.length]);
          pos.push(l[0], l[1], l[2], m[0], m[1] - 0.55, m[2] + 0.02, r[0], r[1], r[2]);
          for (let j = 0; j < 3; j++) col.push(c.r, c.g, c.b);
        }
        const g = new T.BufferGeometry();
        g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
        g.setAttribute('color', new T.Float32BufferAttribute(col, 3));
        g.computeVertexNormals();
        const kette = gruppe(netz(g, tuch, { empfang: false }), netz(fuege(holz), M.fest, { schatten: true }));
        api.add(kette);
        nurVorn(kette, s);
      });
    }
    const lerp = (a, b, k) => a + (b - a) * k;
    /** Laternen am Wegrand */
    function laternen({ abstand = 19, s0 = 13, licht = '#ffe08a', pfahl = '#5b3b22' } = {}) {
      const orte = [];
      for (let s = s0, i = 0; s < api.ende - 4; s += abstand, i++) {
        const seite = i % 2 ? 1 : -1;
        const p = api.punkt(s, seite * 1.95);
        if (api.frei(p.x, p.z, 0.1)) orte.push({ x: p.x, y: api.boden(p.x, p.z), z: p.z, seite });
      }
      wegLeuchten(orte, licht, pfahl);
    }
    /** Weglaternen als Instanzen: dicht vor der Kamera ducken sie sich (nah) */
    function wegLeuchten(orte, licht = '#ffe08a', pfahl = '#5b3b22') {
      if (!orte.length) return;
      // Arm zeigt nach -x; auf der linken Seite um 180° gedreht
      const holz = fuege([rohr([[0, 0, 0], [0.02, 1.1, 0], [-0.12, 1.55, 0], [-0.42, 1.6, 0]], 0.065, pfahl, 10, 6), setze(kegel(0.22, 0.19, 8, pfahl), [-0.42, 1.35, 0])]);
      const hell = fuege([setze(kugel(0.16, licht, 10), [-0.42, 1.2, 0], [0, 0, 0], [1, 1.25, 1])]);
      const liste = orte.map((o) => ({ x: o.x, y: o.y - 0.05, z: o.z, ry: o.seite > 0 ? 0 : Math.PI }));
      api.instanzen(holz, M.fest, liste, { schatten: true, stueck: 400, name: 'laternen' });
      api.instanzen(hell, stoff({ leuchten: 1.4, leuchtFarbe: '#ffb338', nah: true }), liste, { empfang: false, stueck: 400, name: 'laternen-licht' });
    }

    /* ==================================================================
       Wasser
       ================================================================== */
    /** uv.x = Meter längs, uv.y = Meter vom Ufer (Schaum am Rand) */
    function wasserStoff({ tief = '#1b7fc0', flach: seicht = '#5fe0d8', schaum = '#f4ffff', breit = 6 } = {}) {
      const m = new T.ShaderMaterial({
        uniforms: T.UniformsUtils.merge([T.UniformsLib.fog, { uZeit: { value: 0 }, uTief: { value: new T.Color(tief) }, uFlach: { value: new T.Color(seicht) }, uSchaum: { value: new T.Color(schaum) }, uBreit: { value: breit } }]),
        vertexShader: `
          varying vec2 vU; varying vec3 vW;
          #include <fog_pars_vertex>
          void main() {
            vU = uv;
            vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz;
            vec4 mvPosition = viewMatrix * w;
            gl_Position = projectionMatrix * mvPosition;
            #include <fog_vertex>
          }`,
        fragmentShader: `
          uniform float uZeit, uBreit; uniform vec3 uTief, uFlach, uSchaum;
          varying vec2 vU; varying vec3 vW;
          #include <fog_pars_fragment>
          float h2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
          float vn(vec2 p) { vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
            return mix(mix(h2(i), h2(i + vec2(1.0, 0.0)), u.x), mix(h2(i + vec2(0.0, 1.0)), h2(i + vec2(1.0, 1.0)), u.x), u.y); }
          void main() {
            float t = uZeit;
            float n = vn(vW.xz * 0.55 + vec2(t * 0.35, t * 0.2));
            float n2 = vn(vW.xz * 1.5 - vec2(t * 0.5, -t * 0.3));
            vec3 c = mix(uFlach, uTief, smoothstep(0.3, uBreit, vU.y + (n - 0.5) * 1.6));
            vec3 v = normalize(cameraPosition - vW);
            c = mix(c, vec3(0.8, 0.93, 1.0), 0.35 * pow(1.0 - clamp(v.y, 0.0, 1.0), 2.0));
            c = mix(c, uSchaum, smoothstep(0.62, 0.8, n2) * smoothstep(0.5, 0.75, n) * 0.55);
            float welle = sin(vU.y * 5.0 - t * 2.2 + n * 3.0);
            float ufer = smoothstep(1.1, 0.25, vU.y + (n2 - 0.5) * 0.7) + smoothstep(0.82, 1.0, welle) * smoothstep(3.0, 1.0, vU.y);
            c = mix(c, uSchaum, clamp(ufer, 0.0, 1.0) * 0.85);
            c += vec3(step(0.972, vn(vW.xz * 7.0 + vec2(t * 1.6, 0.0))) * smoothstep(0.45, 0.8, n) * 0.8);
            gl_FragColor = vec4(c, 1.0);
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
            #include <fog_fragment>
          }`,
        fog: true,
      });
      m.uniforms.uZeit = api.zeit;
      return m;
    }
    /** runder Teich mit Uferkranz */
    function teich(s, off, r = 2.6, farben = {}) {
      const p = reserviere(s, off, r + 0.5);
      const y = api.boden(p.x, p.z) + 0.07;
      const g = new T.CircleGeometry(r, 32).rotateX(-Math.PI / 2);
      const uv = g.attributes.uv, pos = g.attributes.position;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, pos.getX(i), r - Math.hypot(pos.getX(i), pos.getZ(i)));
      const m = netz(g, wasserStoff(Object.assign({ breit: r }, farben)), { empfang: false });
      m.position.set(p.x, y, p.z);
      api.add(m);
      const rand = [];
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * TAU;
        rand.push(setze(blob(0.28 + rng() * 0.16, 1, 0.3, i), [p.x + Math.cos(a) * (r + 0.1), y - 0.04, p.z + Math.sin(a) * (r + 0.1)], [0, rng() * 3, 0], [1, 0.6, 1]));
      }
      api.add(netz(fuege(rand.map((x) => faerbe(x, wahl(['#c8c2b4', '#a8a298', '#d8d2c4'])))), M.stein, { schatten: true }));
      return { x: p.x, y, z: p.z, r };
    }
    /** Meer entlang einer Wegseite ab dem Abstand „ab“ (der Boden muss dort absinken) */
    function meer({ seite = 1, ab = 8.5, weit = 75, tiefe = -0.42, farben = {} } = {}) {
      const pos = [], uv = [], idx = [];
      const quer = [0, 1.5, 3.5, 7, 14, 30, weit - ab];
      const n = Math.ceil((api.ende + 110) / 3);
      for (let j = 0; j <= n; j++) {
        const s = -30 + j * 3;
        quer.forEach((q) => {
          const p = api.punkt(s, seite * (ab + q));
          pos.push(p.x, api.basis(s) + tiefe, p.z);
          uv.push(s, q);
        });
      }
      for (let j = 0; j < n; j++) for (let i = 0; i < quer.length - 1; i++) {
        const k = j * quer.length + i, l = k + quer.length;
        if (seite > 0) idx.push(k, k + 1, l, k + 1, l + 1, l); else idx.push(k, l, k + 1, k + 1, l, l + 1);
      }
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
      g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
      g.setIndex(idx);
      const m = netz(g, wasserStoff(Object.assign({ breit: 14 }, farben)), { empfang: false });
      m.name = 'meer';
      m.material.side = T.DoubleSide;
      api.add(m);
      return m;
    }
    /** Wegmeter zwischen Station i und der nächsten (bei kurzen Kapiteln: nach der letzten) */
    function ort(i) {
      const o = api.stationen;
      return i < o.length ? o[i].s + 4.8 : o[o.length - 1].s + 4.8 + (i - o.length + 1) * 6;
    }
    /** Wasserfall: senkrechte, fließende Bahn an einer Felswand */
    function wasserfall(s, off, { hoch = 7, breit = 2.2, fels: felsFarbe = '#8d9498', gruen = '#5fa845' } = {}) {
      const p = reserviere(s, off, breit + 2.4);
      const y = api.boden(p.x, p.z);
      const g = new T.Group();
      g.position.set(p.x, y - 0.2, p.z);
      g.rotation.y = Math.atan2(api.x(s) - p.x, 7);
      const steine = [];
      const stein1 = (x, yy, z, r, v) => steine.push(faerbe(setze(blob(r, 2, 0.24, v), [x, yy, z]), (a, b, c, nx, ny) => (ny > 0.66 ? gruen : new T.Color(felsFarbe).offsetHSL(0, 0, Math.sin(b * 3.1) * 0.04))));
      for (let i = 0; i < 5; i++) {
        const yy = (i / 4) * hoch;
        stein1(-breit / 2 - 0.9, yy * 0.95, -0.7, 1.5 - i * 0.12, 70 + i);
        stein1(breit / 2 + 0.9, yy * 0.9, -0.8, 1.45 - i * 0.12, 80 + i);
        stein1(0, yy - 0.6, -1.6, 1.6, 90 + i);
      }
      g.add(netz(fuege(steine), M.stein, { schatten: true }));
      const m = new T.ShaderMaterial({
        uniforms: T.UniformsUtils.merge([T.UniformsLib.fog, { uZeit: { value: 0 } }]),
        vertexShader: `varying vec2 vU;
          #include <fog_pars_vertex>
          void main() { vU = uv; vec4 mvPosition = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mvPosition;
          #include <fog_vertex>
          }`,
        fragmentShader: `uniform float uZeit; varying vec2 vU;
          #include <fog_pars_fragment>
          float h2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
          float vn(vec2 p) { vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
            return mix(mix(h2(i), h2(i + vec2(1.0, 0.0)), u.x), mix(h2(i + vec2(0.0, 1.0)), h2(i + vec2(1.0, 1.0)), u.x), u.y); }
          void main() {
            float n = vn(vec2(vU.x * 14.0, vU.y * 4.0 + uZeit * 3.2));
            float n2 = vn(vec2(vU.x * 30.0, vU.y * 9.0 + uZeit * 5.0));
            vec3 c = mix(vec3(0.16, 0.56, 0.86), vec3(0.93, 0.99, 1.0), smoothstep(0.45, 0.85, n * 0.7 + n2 * 0.45));
            c = mix(c, vec3(1.0), smoothstep(0.22, 0.0, vU.y));
            float a = smoothstep(0.0, 0.16, vU.x) * smoothstep(1.0, 0.84, vU.x);
            gl_FragColor = vec4(c, a * 0.95);
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
            #include <fog_fragment>
          }`,
        transparent: true, fog: true, side: T.DoubleSide,
      });
      m.uniforms.uZeit = api.zeit;
      const bahn = new T.Mesh(new T.PlaneGeometry(breit, hoch, 1, 1), m);
      bahn.position.set(0, hoch / 2, 0.25);
      g.add(bahn);
      api.add(g);
      g.updateMatrixWorld(true);
      const unten = V3(0, 0.25, 1.4).applyMatrix4(g.matrixWorld);
      const teichG = new T.CircleGeometry(breit * 1.05, 28).rotateX(-Math.PI / 2);
      const uv = teichG.attributes.uv, pos = teichG.attributes.position;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, pos.getX(i), breit * 1.05 - Math.hypot(pos.getX(i), pos.getZ(i)));
      const becken = netz(teichG, wasserStoff({ breit: 1.4 }), { empfang: false });
      becken.position.set(unten.x, y + 0.08, unten.z);
      api.add(becken);
      // Gischt
      if (!still) {
        let zeit = 0;
        api.animiere((dt) => {
          if ((zeit -= dt) > 0 || !g.visible) return;
          zeit = 0.3;
          api.funken(V3(unten.x + (rng() - 0.5) * breit, y + 0.3, unten.z - 0.6), ['#ffffff', '#cdf2ff'], 2, { gr: 0.34, kraft: 0.45 });
        });
      }
      return g;
    }

    /* ==================================================================
       Bewohner
       ================================================================== */
    /** Tier oder Mensch an (s, off): antippbar, mit Stimme. o: { hoehe, ton, update, y, dreh, hop, radius } */
    function tier(figur, s, off, o = {}) {
      reserviere(s, off, o.frei || 1.1);
      const ton = typeof o.ton === 'function' ? o.ton : TOENE[o.ton || STIMME[figur] || 'hallo'];
      return api.bewohner(Object.assign({ figur, s, off, hoehe: 1.5, radius: 1, hop: 0.55 }, o, { ton }));
    }
    /** eine kleine Herde dicht beieinander */
    function herde(figur, s, off, n = 3, o = {}) {
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU + rng();
        tier(figur, s + Math.sin(a) * 1.4, off + Math.cos(a) * 1.3, Object.assign({}, o, { hoehe: (o.hoehe || 1.4) * zwischen(0.82, 1.08), frei: 0.9 }));
      }
    }

    /* ==================================================================
       Zauberluft
       ================================================================== */
    function luft({ gluehen = 0, pollen = 90, schnee = 0, blasen = 0, blaetter = null, falter = 6, strahlen = true, funkelFarbe = '#e8ff7a', strahlFarbe = '#fff1b8' } = {}) {
      if (gluehen) api.partikel({ art: 'gluehwuermchen', n: gluehen, farbe: funkelFarbe, groesse: 0.2, hoehe: [0.3, 3.4], weite: 9 });
      if (pollen) api.partikel({ art: 'pollen', n: pollen, farbe: '#fffbe0', groesse: 0.085, hoehe: [0.3, 5], weite: 10 });
      if (schnee) api.partikel({ art: 'schnee', n: schnee, farbe: '#ffffff', groesse: 0.14, hoehe: [0.5, 9], weite: 14 });
      if (blasen) api.partikel({ art: 'blasen', n: blasen, farbe: '#d8f6ff', groesse: 0.2, hoehe: [0.5, 5], weite: 9 });
      if (blaetter) api.fallend({ n: 30, farben: blaetter, groesse: 0.22 });
      if (falter) api.schmetterlinge({ n: falter });
      if (strahlen) {
        const l = [];
        for (let s = 4, i = 0; s < api.ende + 20; s += 9.5, i++) l.push({ s, off: (i % 2 ? -1 : 1) * (4.5 + rng() * 3.5), breite: 1.5 + rng() * 2.2, hoch: 13, neigung: 0.42, staerke: 0.12 });
        api.lichtstrahlen(l, strahlFarbe);
      }
    }
    /** Wolken-, Ballon- oder Planeten-Kreiser: hält ein Objekt in der Luft in Bewegung */
    function schwebe(obj, weite = 0.4, takt = 0.6) {
      const y = obj.position.y, ph = rng() * 10;
      if (!still) api.animiere((dt, t) => { obj.position.y = y + Math.sin(t * takt + ph) * weite; });
      return obj;
    }

    /* ==================================================================
       Podeste (Oberkante bei y = PODEST)
       ================================================================== */
    /** Umriss unregelmäßig machen (gewachsen statt Teller) */
    const knorrig = (g, k) => {
      const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), z = p.getZ(i), a = Math.atan2(z, x);
        const w = 1 + k * (Math.sin(a * 5 + 1) * 0.65 + Math.sin(a * 11 + 3) * 0.35);
        p.setXYZ(i, x * w, p.getY(i), z * w);
      }
      g.computeVertexNormals();
      return g;
    };
    const sockel = (unten, oben, rand, k = 0) => [
      knorrig(zylinder(1.7, 1.95, PODEST - 0.1, 30, unten), k),
      knorrig(setze(zylinder(1.62, 1.7, 0.1, 30, oben), [0, PODEST - 0.1, 0]), k),
      knorrig(setze(faerbe(flach(new T.TorusGeometry(1.68, 0.09, 6, 40).rotateX(Math.PI / 2)), rand), [0, PODEST - 0.1, 0]), k),
    ];
    const kranz = (l, n, r, fn) => { for (let i = 0; i < n; i++) { const a = (i / n) * TAU + 0.2; l.push(fn(Math.cos(a) * r, Math.sin(a) * r, i, a)); } };
    const PODESTE = {
      wiese(l) {
        l.push(...sockel('#7a5836', '#6da844', '#5a9438', 0.09));
        kranz(l, 9, 1.88, (x, z, i) => faerbe(setze(blob(0.2 + (i % 3) * 0.08, 1, 0.32, i), [x, 0.08, z], [0, i, 0], [1, 0.75, 1]), i % 2 ? '#a8a294' : '#c2bcae'));
        // Grasbüschel und Blümchen am Rand
        kranz(l, 26, 1.62, (x, z, i) => setze(kegel(0.07, 0.24 + (i % 4) * 0.07, 4, i % 2 ? '#8fd04a' : '#5fa83a'), [x, PODEST - 0.03, z], [Math.sin(i * 7) * 0.35, 0, Math.cos(i * 5) * 0.35]));
        kranz(l, 7, 1.42, (x, z, i) => setze(faerbe(flach(new T.OctahedronGeometry(0.09, 1)), ['#ff6fa8', '#ffe14a', '#ffffff'][i % 3]), [x, PODEST + 0.04, z]));
      },
      holz(l) { l.push(...sockel('#7a4a26', '#c98a4c', '#8a5a2a')); for (let x = -1.35; x <= 1.4; x += 0.45) l.push(setze(kiste(0.04, 0.02, 2 * Math.sqrt(Math.max(0, 2.4 - x * x)), '#8a5a2a', 0), [x, PODEST + 0.005, 0])); kranz(l, 8, 1.82, (x, z) => setze(zylinder(0.13, 0.15, 0.55, 8, '#a86a36'), [x, 0, z])); },
      stein(l) { l.push(...sockel('#827c74', '#b4ae9e', '#9a9486')); kranz(l, 12, 1.82, (x, z, i, a) => setze(kiste(0.46, 0.3, 0.34, i % 2 ? '#c8c2b2' : '#a8a294', 0.08), [x, 0.15, z], [0, Math.PI / 2 - a, 0])); },
      sand(l) { l.push(...sockel('#d8ac68', '#f4d695', '#e8c078')); kranz(l, 9, 1.86, (x, z, i) => setze(kegel(0.2, 0.14, 7, ['#ff9ec0', '#fff4e4', '#ffb06a'][i % 3]), [x, 0.03, z], [0, i, 0])); },
      eis(l) { l.push(...sockel('#5a98d0', '#a8cdf0', '#d8ecff')); kranz(l, 10, 1.84, (x, z, i) => setze(faerbe(flach(new T.OctahedronGeometry(0.24, 0)), i % 2 ? '#bfe8ff' : '#ffffff'), [x, 0.2, z], [0, i, 0.2], [0.8, 1.6, 0.8])); },
      mond(l) { l.push(...sockel('#3e4668', '#9aa4cc', '#62e8ff')); kranz(l, 12, 1.86, (x, z, i) => setze(kugel(0.1, i % 2 ? '#62e8ff' : '#ff7ad8', 8), [x, 0.3, z])); },
      heu(l) {
        l.push(...sockel('#9a6c22', '#c89c3a', '#a87c28', 0.1));
        kranz(l, 40, 1.72, (x, z, i, a) => setze(kiste(0.045, 0.045, 0.7, i % 2 ? '#f0d466' : '#b08428', 0), [x, 0.12 + (i % 5) * 0.09, z], [(i % 3 - 1) * 0.3, Math.PI / 2 - a + (i % 7 - 3) * 0.18, 0]));
        kranz(l, 22, 1.2, (x, z, i) => setze(kiste(0.03, 0.02, 0.55, i % 2 ? '#e8c858' : '#a87c28', 0), [x, PODEST + 0.01, z], [0, i * 2.4, 0]));
      },
      teppich(l) { l.push(...sockel('#8a2438', '#d83a52', '#ffcf3a')); l.push(setze(faerbe(flach(new T.TorusGeometry(1.25, 0.04, 5, 36).rotateX(Math.PI / 2)), '#ffcf3a'), [0, PODEST, 0])); kranz(l, 8, 1.86, (x, z) => setze(kugel(0.14, '#ffcf3a', 10), [x, 0.36, z])); },
      beet(l) { l.push(...sockel('#7a5030', '#6a4228', '#c98a4c')); kranz(l, 16, 1.76, (x, z, i, a) => setze(kiste(0.68, 0.36, 0.14, i % 2 ? '#c98a4c' : '#b0743a', 0.04), [x, 0.18, z], [0, Math.PI / 2 - a, 0])); kranz(l, 10, 1.45, (x, z) => setze(blob(0.14, 1, 0.3, x), [x, PODEST, z], [0, 0, 0], [1, 0.8, 1])); l.slice(-10).forEach((g) => faerbe(g, '#5fbf3a')); },
      buch(l) {
        [['#2e7fd8', 0.0, 0.14, 0.1], ['#e8453c', 0.15, 0.13, -0.16], ['#22a05a', 0.29, 0.13, 0.07]].forEach(([f, y, h, a]) => {
          l.push(setze(kiste(3.3, h, 2.7, f, 0.04), [0, y + h / 2, 0], [0, a, 0]));
          l.push(setze(kiste(3.1, h * 0.62, 2.72, '#fff6df', 0.01), [0.14, y + h / 2, 0], [0, a, 0]));
        });
      },
      pflaster(l) { l.push(...sockel('#8a7a70', '#cdbcae', '#a89a8c')); [[0, 0], [0.75, 0.35], [-0.7, 0.45], [0.3, -0.8], [-0.6, -0.6], [0.1, 0.85], [1.15, -0.45], [-1.2, -0.1]].forEach(([x, z], i) => l.push(setze(zylinder(0.33, 0.35, 0.03, 9, i % 2 ? '#e0d2c4' : '#b8a898'), [x, PODEST - 0.02, z]))); },
    };
    const podest = (stil) => () => {
      const l = [];
      (PODESTE[stil] || PODESTE.wiese)(l);
      return netz(fuege(l), M.fest, { empfang: true });
    };

    /* ==================================================================
       Tore (Ursprung = Weg-Mitte)
       ================================================================== */
    function tor(stil, o = {}) {
      return () => {
        const g = new T.Group();
        const l = [], hell = [];
        const bogen = (farbe, dick) => rohr([[-2.35, 0, 0], [-2.35, 2.4, 0], [-1.65, 4.2, 0], [0, 4.85, 0], [1.65, 4.2, 0], [2.35, 2.4, 0], [2.35, 0, 0]], dick, farbe, 36, 9);
        const entlang = (n, fn) => { for (let i = 0; i <= n; i++) { const u = i / n; const a = Math.PI * u; const x = -Math.cos(a) * 2.4, y = u < 0.001 || u > 0.999 ? 0.2 : 2.2 + Math.sin(a) * 2.65; fn(x, y, i); } };
        if (stil === 'holz') {
          [-1, 1].forEach((s) => l.push(setze(zylinder(0.3, 0.38, 4.2, 10, '#9a6a3a'), [s * 2.35, 0, 0])));
          l.push(setze(kiste(5.8, 0.42, 0.5, '#b9773f', 0.1), [0, 4.0, 0]), setze(kiste(5.2, 0.3, 0.4, '#8a5a2a', 0.08), [0, 4.55, 0]));
          l.push(setze(kiste(1.9, 0.9, 0.16, '#fff3de', 0.08), [0, 3.3, 0.12]));
          [-1, 1].forEach((s) => hell.push(setze(kugel(0.22, '#ffe08a', 12), [s * 1.6, 3.45, 0.2], [0, 0, 0], [1, 1.25, 1])));
        } else if (stil === 'stein') {
          entlang(18, (x, y, i) => l.push(setze(kiste(0.66, 0.66, 0.8, i % 2 ? '#c8c0b0' : '#a89f90', 0.12), [x, y, 0], [0, 0, x * 0.2])));
          [-1, 1].forEach((s) => { for (let y = 0.3; y < 2.2; y += 0.62) l.push(setze(kiste(0.82, 0.58, 0.86, '#b4ab9c', 0.1), [s * 2.4, y, 0])); });
          hell.push(setze(faerbe(flach(new T.OctahedronGeometry(0.36, 0)), '#8ff4ff'), [0, 4.9, 0.4], [0, 0, 0], [1, 1.4, 1]));
        } else if (stil === 'eis') {
          entlang(16, (x, y, i) => l.push(setze(faerbe(flach(new T.OctahedronGeometry(0.52, 0)), i % 2 ? '#bfe8ff' : '#eefaff'), [x, y, 0], [0, i, x * 0.3], [0.85, 1.4, 0.85])));
          [-1, 1].forEach((s) => l.push(setze(faerbe(flach(new T.OctahedronGeometry(0.8, 0)), '#9fd4f8'), [s * 2.45, 0.9, 0], [0, s, 0], [0.8, 1.7, 0.8])));
          hell.push(setze(faerbe(flach(new T.OctahedronGeometry(0.3, 0)), '#ffffff'), [0, 5.3, 0]));
        } else if (stil === 'licht') {
          l.push(bogen('#8f9ac8', 0.26));
          entlang(20, (x, y, i) => hell.push(setze(kugel(0.17, i % 2 ? '#62e8ff' : '#ff7ad8', 8), [x * 1.0, y, 0.3])));
          [-1, 1].forEach((s) => l.push(setze(zylinder(0.55, 0.7, 0.45, 14, '#5a648a'), [s * 2.35, 0, 0])));
        } else if (stil === 'buecher') {
          [-1, 1].forEach((s) => { ['#e8453c', '#2e7fd8', '#22a05a', '#ffc21f', '#8b5cf6', '#e8453c'].forEach((f, i) => { l.push(setze(kiste(1.15, 0.5, 0.95, f, 0.06), [s * 2.4, 0.26 + i * 0.52, 0], [0, (i % 2 ? 0.18 : -0.14) * s, 0]), setze(kiste(1.0, 0.34, 0.97, '#fff6df', 0.02), [s * 2.4 + 0.1, 0.26 + i * 0.52, 0], [0, (i % 2 ? 0.18 : -0.14) * s, 0])); }); });
          entlang(14, (x, y, i) => { if (y > 3.1) l.push(setze(kiste(0.34, 0.82, 0.62, ['#e8453c', '#2e7fd8', '#22a05a', '#ffc21f', '#8b5cf6'][i % 5], 0.05), [x, y + 0.2, 0], [0, 0, -x * 0.28])); });
          hell.push(setze(kugel(0.3, '#ffe08a', 14), [0, 4.1, 0.3]));
        } else if (stil === 'ballon') {
          entlang(26, (x, y, i) => l.push(setze(kugel(0.42, ['#ff5f6d', '#ffd23f', '#3fa9ff', '#4fc75a', '#b77bff'][i % 5], 14), [x + Math.sin(i * 2.3) * 0.18, y + Math.cos(i * 1.7) * 0.18, (i % 2) * 0.3 - 0.15])));
          [-1, 1].forEach((s) => l.push(setze(zylinder(0.42, 0.5, 0.5, 12, '#fff3de'), [s * 2.4, 0, 0])));
        } else { // hecke: grüner Bogen mit Blüten
          l.push(bogen('#7a5034', 0.2));
          entlang(20, (x, y, i) => {
            l.push(krone(x, y, 0, 0.55, o.dunkel || '#1f6e35', o.hell || '#8fd24a', 1, 60 + i));
            l.push(setze(kugel(0.13, (o.blueten || ['#ff86c4', '#ffd23f', '#ffffff'])[i % 3], 8), [x * 0.98, y + 0.1, 0.55]));
          });
        }
        g.add(netz(fuege(l), stil === 'licht' || stil === 'eis' ? M.glanz : M.fest, { schatten: true }));
        if (hell.length) g.add(netz(fuege(hell), stoff({ leuchten: 1.2, leuchtFarbe: o.licht || (stil === 'licht' ? '#4a7aff' : stil === 'eis' || stil === 'stein' ? '#3ac8ff' : '#ffb338') }), { empfang: false }));
        return g;
      };
    }

    /** Berge rund um das Wegende (große Kegel mit Schneekappe, fern im Dunst) */
    function berge({ liste, farbe = '#6a8ab8', schnee = '#ffffff', grenze = 0.62 } = {}) {
      const l = [];
      liste.forEach(([s, off, r, h], i) => {
        const g = new T.ConeGeometry(r, h, 9, 5).translate(0, h / 2, 0);
        const p = g.attributes.position;
        for (let k = 0; k < p.count; k++) {
          const u = p.getY(k) / h;
          if (u > 0.98) continue;
          const w = 1 + Math.sin(p.getX(k) * 0.9 + i) * Math.sin(p.getZ(k) * 1.1 + i * 2) * 0.22;
          p.setXYZ(k, p.getX(k) * w, p.getY(k) + Math.sin(p.getX(k) * 1.7 + p.getZ(k) * 1.3) * h * 0.03, p.getZ(k) * w);
        }
        const ni = flach(g);
        ni.computeVertexNormals();
        const A = new T.Color(farbe), B = new T.Color(schnee), c = new T.Color();
        faerbe(ni, (x, y, z) => (schnee && y > h * (grenze + Math.sin(x * 1.9 + z) * 0.06) ? B : c.copy(A).offsetHSL(0, 0, (y / h) * 0.12)));
        const q = api.punkt(s, off);
        l.push(setze(ni, [q.x, -1.5, q.z]));
      });
      const m = netz(fuege(l), stoff({ glatt: false, nebelMax: 0.62, rand: 0.15 }), { empfang: false });
      m.name = 'berge';
      api.add(m);
      return m;
    }
    /** bauschige Wolken am Himmel */
    function wolken(n = 7, farbe = '#ffffff') {
      for (let i = 0; i < n; i++) {
        const l = [[0, 0, 0, 2.2], [2.1, -0.3, 0.2, 1.5], [-2.2, -0.4, 0, 1.6], [0.8, 1.0, -0.3, 1.4], [-0.9, 0.7, 0.3, 1.2]].map(([x, y, z, r], k) => setze(blob(r, 2, 0.08, i * 5 + k), [x, y, z]));
        const m = netz(faerbe(fuege(l), farbe), stoff({ leuchten: 0.35, leuchtFarbe: '#dfe8ff', nebelMax: 0.35 }), { empfang: false });
        const s = -5 + (i / n) * (api.ende + 90), off = (i % 2 ? -1 : 1) * (18 + rng() * 26);
        const q = api.punkt(s, off);
        m.position.set(q.x, 13 + rng() * 9, q.z - 20);
        m.scale.set(1.2, 0.75, 1);
        api.add(m);
        schwebe(m, 0.5, 0.25);
      }
    }

    return {
      M, TOENE, zwischen, wahl, reserviere, offen, bau, leuchten, gruppe, stelle, nurVorn,
      krone, stammGeo, baumLaub, baumRund, pappel, tanne, palme, kaktus, busch, gras, blume, fels, kristall, pilz, haus, stelleHaus, zifferblatt,
      pflanze, waldband, wiese, blumen, kiesel, zaun, girlanden, laternen, wegLeuchten,
      wasserStoff, teich, meer, ort, wasserfall, tier, herde, luft, schwebe, podest, tor, berge, wolken,
    };
  };
})();
