/* ==========================================================================
   3D-Reise, Kapitel „wald“: der Zauberwald (Musterkapitel).
   Vertrag und Helfer: js/world3d/reise/engine.js (Kopf der Datei).

   Kulisse: Laubbäume, Tannen, Birken und alte Zauberbäume mit leuchtenden
   Türchen, Büsche, Farne, Gras, Blumen, rote und türkis leuchtende Pilze,
   Bach mit Bogenbrücke und Seerosen, Glühwürmchen, Schmetterlinge, Blätter.
   Besondere Orte: der riesige Eulenbaum am Wegende, ein Pilzhaus mit
   Fenstern, ein Wasserfall und ein Blättertunnel mit Lichtflecken.
   Bewohner (antippbar): Eule, Eichhörnchen, Igel, Rehe, Frösche, Bienen,
   Pilzkönig.
   ========================================================================== */
(function () {
  'use strict';
  const W = window.LT && window.LT.w3d;
  if (!W) return;
  const TAU = Math.PI * 2;

  function baue(api) {
    const { T, rng, geo, stoff, netz, PODEST } = api;
    const { kugel, blob, zylinder, kegel, kiste, rohr, faerbe, verlauf, setze, fuege, flach } = geo;
    const V3 = (x, y, z) => new T.Vector3(x, y, z);
    const zwischen = (a, b) => a + rng() * (b - a);
    const wahl = (l) => l[Math.floor(rng() * l.length)];
    const still = W.reducedMotion;
    const orte = api.stationen;
    const ende = api.ende;
    const W_ = api.welt;

    const bachS = orte.length > 3 ? (orte[2].s + orte[3].s) / 2 : orte.length > 1 ? (orte[0].s + orte[1].s) / 2 : 14;

    /* ---------- Materialien ---------- */
    const laub = stoff({ rand: 0.34, randFarbe: '#d9ff8a', wind: 0.005, windAb: 1.4, nah: true });
    const krautig = stoff({ rand: 0.22, randFarbe: '#e4ffa8', wind: 0.07, windAb: 0.08, doppel: true });
    const fest = stoff({ rand: 0.22, nah: true });
    const glanz = stoff({ rand: 0.45, randFarbe: '#ffffff', nah: true });
    const stein = stoff({ rand: 0.2, glatt: false, nah: true });
    const leucht = stoff({ rand: 0.6, randFarbe: '#bff4ff', leuchten: 1.7, leuchtFarbe: '#35b7ff' });
    const laterne = stoff({ leuchten: 1.5, leuchtFarbe: '#ffb338' });

    /* ---------- freigehaltene Kreise (Bewohner, Zauberbäume) ---------- */
    const belegt = [];
    const reserviere = (s, off, r) => { const p = api.punkt(s, off); belegt.push({ x: p.x, z: p.z, r }); return p; };
    const offen = (p, r = 0) => !belegt.some((b) => Math.hypot(p.x - b.x, p.z - b.z) < b.r + r);

    /* ==================================================================
       Bäume
       ================================================================== */
    const krone = (x, y, z, r, unten, oben, det, saat) => setze(verlauf(blob(r, det, 0.13, saat), unten, oben, -r * 0.9, r), [x, y, z]);
    function laubbaum(v) {
      const farben = [['#1f6e35', '#8fd24a'], ['#1b6148', '#5fc063'], ['#3b7a24', '#b9dc48']][v];
      const [u, o] = farben;
      const teile = [
        verlauf(rohr([[0, 0, 0], [0.04, 0.9, 0.02], [-0.06, 1.8, 0], [0.02, 2.6, 0]], (k) => 0.34 - 0.2 * k + 0.2 * Math.pow(1 - k, 5), '#ffffff', 6, 7), '#5d3a22', '#9a6a40', 0, 2.6),
        rohr([[0, 1.5, 0], [0.5, 2.1, 0.1], [0.85, 2.7, 0.1]], (k) => 0.14 - 0.09 * k, '#7c5232', 4, 5),
        krone(0, 3.5, 0, 1.35, u, o, 2, 1 + v),
        krone(1.0, 2.95, 0.15, 0.82, u, o, 1, 2 + v),
        krone(-0.95, 3.05, -0.1, 0.88, u, o, 1, 3 + v),
        krone(0.15, 4.45, -0.15, 0.85, u, o, 1, 4 + v),
        krone(-0.2, 3.0, 0.8, 0.72, u, o, 1, 5 + v),
      ];
      return fuege(teile);
    }
    /** Tanne aus gewellten Kegelkränzen */
    function tanne(v, seg = 12) {
      const [u, o] = v ? ['#0f4a3c', '#3f9a68'] : ['#155a34', '#63b04a'];
      const teile = [zylinder(0.13, 0.22, 0.9, 6, '#6a4428')];
      [[1.35, 1.5, 0.6], [1.08, 1.4, 1.45], [0.8, 1.25, 2.3], [0.52, 1.15, 3.05]].forEach(([r, h, y], n) => {
        let g = new T.ConeGeometry(r, h, seg, 1, true).translate(0, h / 2, 0);
        const p = g.attributes.position;
        for (let i = 0; i < p.count; i++) {
          if (p.getY(i) > 0.01) continue;
          const a = Math.round((Math.atan2(p.getX(i), p.getZ(i)) / TAU) * seg);
          const zacke = a & 1;
          p.setXYZ(i, p.getX(i) * (zacke ? 0.8 : 1.08), zacke ? 0.2 : -0.06, p.getZ(i) * (zacke ? 0.8 : 1.08));
        }
        g.computeVertexNormals();
        const ni = flach(g);
        verlauf(ni, u, o, 0, h * 0.85);
        teile.push(setze(ni, [0, y, 0], [0, n * 0.5, 0]));
      });
      return fuege(teile);
    }
    function birke() {
      const teile = [
        faerbe(zylinder(0.11, 0.19, 3.1, 8, '#ffffff', 12), (x, y) => (Math.sin(y * 9) + Math.sin(y * 23 + x * 30) > 1.25 ? '#3d3a36' : '#f1ede2')),
        krone(0, 3.5, 0, 0.85, '#6b9a1f', '#e2ea58', 1, 9),
        krone(0.45, 2.85, 0.1, 0.55, '#6b9a1f', '#d8e452', 1, 10),
        krone(-0.4, 3.0, -0.1, 0.6, '#6b9a1f', '#d8e452', 1, 11),
        krone(0.05, 4.2, 0, 0.55, '#7aa826', '#f0f46a', 1, 12),
      ];
      return fuege(teile);
    }
    /** ferne Silhouetten-Bäume (sehr wenige Dreiecke) */
    function fernbaum() {
      return fuege([
        zylinder(0.18, 0.26, 1.4, 5, '#4f3a2a', 1, true),
        setze(verlauf(blob(1.5, 1, 0.15, 3), '#1f5a3a', '#6fb558', -1.3, 1.5), [0, 2.7, 0], [0, 0, 0], [1, 1.15, 1]),
      ]);
    }
    function ferntanne() {
      return fuege([
        setze(verlauf(kegel(1.25, 2.6, 8), '#123f36', '#3d8a5c', 0, 2.6), [0, 0.5, 0]),
        setze(verlauf(kegel(0.85, 2.1, 8), '#1a4d3e', '#54a46a', 0, 2.1), [0, 2.0, 0]),
      ]);
    }

    /* ==================================================================
       Alte Zauberbäume mit Türchen und Laternen
       ================================================================== */
    const laternenTeile = [], tuerTeile = [], laternenLicht = [];
    function laternchen(x, y, z, k = 1) {
      laternenTeile.push(setze(zylinder(0.012, 0.012, 0.5 * k, 4, '#4a3320'), [x, y, z]));
      laternenTeile.push(setze(kegel(0.19 * k, 0.16 * k, 8, '#5b3b22'), [x, y + 0.02, z]));
      laternenLicht.push(setze(kugel(0.14 * k, '#ffe08a', 10), [x, y - 0.1 * k, z], [0, 0, 0], [1, 1.2, 1]));
    }
    function zauberbaum(s, off, gross = 1, dreh = null) {
      const p = reserviere(s, off, 2.7 * gross);
      const y = api.boden(p.x, p.z);
      const zumWeg = dreh != null ? dreh : Math.atan2(api.x(s) - p.x, 3.5);
      const g = new T.Group();
      g.position.set(p.x, y - 0.1, p.z);
      g.rotation.y = zumWeg;
      g.scale.setScalar(gross);
      const rinde = (x, yy, z) => {
        const k = 0.5 + 0.5 * Math.sin(Math.atan2(x, z) * 13 + yy * 1.6);
        return k > 0.62 ? '#8d6142' : k > 0.25 ? '#73492f' : '#5c3823';
      };
      const teile = [faerbe(rohr([[0, 0, 0], [0.08, 1.4, -0.05], [-0.1, 2.9, 0], [0.05, 4.4, -0.1]], (k) => 1.05 - 0.62 * k + 0.55 * Math.pow(1 - k, 4), '#ffffff', 12, 14), rinde)];
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * TAU + 0.55;
        const dx = Math.sin(a), dz = Math.cos(a);
        teile.push(rohr([[dx * 0.6, 0.75, dz * 0.6], [dx * 1.35, 0.18, dz * 1.35], [dx * 2.0, -0.05, dz * 2.0]], (k) => 0.34 - 0.3 * k, '#6b442b', 8, 6));
      }
      // Äste; der rechte trägt Laterne bzw. Eule
      teile.push(rohr([[0.2, 2.5, 0.1], [1.3, 3.0, 0.45], [2.25, 3.05, 0.6]], (k) => 0.27 - 0.17 * k, '#6b442b', 10, 7));
      teile.push(rohr([[-0.2, 3.0, 0], [-1.2, 3.8, 0.1], [-2.0, 4.0, 0]], (k) => 0.26 - 0.17 * k, '#6b442b', 8, 6));
      [[0, 5.95, -0.3, 2.0], [-1.9, 5.0, 0, 1.25], [2.2, 5.55, -0.4, 1.3], [0.4, 7.1, -0.5, 1.3], [-1.2, 6.3, 0.8, 1.0]].forEach(([x, yy, z, r], i) => {
        teile.push(krone(x, yy, z, r, '#1d6a48', i % 2 ? '#8fd66a' : '#6cc872', i === 0 ? 2 : 1, 20 + i));
      });
      g.add(netz(fuege(teile), laub, { schatten: true }));
      api.add(g);
      // Türchen und Fensterchen (leuchten warm)
      g.updateMatrixWorld(true);
      const welt = (geoTeil) => geoTeil.applyMatrix4(g.matrixWorld);
      tuerTeile.push(welt(setze(kugel(1, '#ffd36a', 14), [0, 0.72, 1.12], [0, 0, 0], [0.38, 0.66, 0.12])));
      tuerTeile.push(welt(setze(kugel(0.16, '#ffe9a0', 10), [0.42, 2.0, 0.78], [0, 0.45, 0], [1, 1, 0.4])));
      laternenTeile.push(welt(rohr([[-0.46, 0.05, 1.12], [-0.44, 0.95, 1.16], [0, 1.46, 1.1], [0.44, 0.95, 1.16], [0.46, 0.05, 1.12]], 0.09, '#4f2f1c', 16, 5)));
      laternenTeile.push(welt(setze(kugel(0.05, '#ffd34a', 8), [0.2, 0.62, 1.26])));
      const ast = V3(2.15, 2.45, 0.6).applyMatrix4(g.matrixWorld);
      laternchen(ast.x, ast.y, ast.z, 1.2 * gross);
      return { gruppe: g, welt: (x, yy, z) => V3(x, yy, z).applyMatrix4(g.matrixWorld), dreh: zumWeg };
    }

    /* ==================================================================
       Unterholz
       ================================================================== */
    function busch(v) {
      const [u, o] = v ? ['#1f6b4a', '#74c95c'] : ['#2f7426', '#a8d84a'];
      return fuege([
        krone(0, 0.32, 0, 0.45, u, o, 1, 30 + v),
        krone(0.36, 0.22, 0.08, 0.3, u, o, 1, 31 + v),
        krone(-0.34, 0.24, -0.04, 0.33, u, o, 1, 32 + v),
      ]);
    }
    function beeren() {
      const teile = [busch(1)];
      for (let i = 0; i < 9; i++) {
        const a = i * 2.4, h = 0.22 + (i % 4) * 0.13, r = 0.46 - Math.abs(h - 0.35) * 0.35;
        teile.push(setze(faerbe(flach(new T.OctahedronGeometry(0.08, 0)), i % 3 ? '#ff4f72' : '#ffb13b'), [Math.cos(a) * r, h + 0.05, Math.sin(a) * r]));
      }
      return fuege(teile);
    }
    function farn() {
      const teile = [];
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * TAU + (i % 2) * 0.3;
        const g = new T.PlaneGeometry(0.34, 0.95, 2, 5).translate(0, 0.475, 0);
        const p = g.attributes.position;
        for (let k = 0; k < p.count; k++) {
          const u = p.getY(k) / 0.95;
          const zacke = Math.abs(p.getX(k)) > 0.12 && Math.round(u * 5) % 2 ? 0.55 : 1;
          p.setXYZ(k, p.getX(k) * (1 - u * 0.85) * zacke, Math.sin(u * 2.2) * 0.62, u * 0.95 - Math.abs(p.getX(k)) * 0.2);
        }
        g.computeVertexNormals();
        const ni = flach(g);
        faerbe(ni, (x, y, z) => new T.Color('#256b2c').lerp(new T.Color('#9cdc4e'), Math.min(1, Math.abs(z) / 0.85)));
        teile.push(setze(ni, [0, 0.02, 0], [0, a, 0]));
      }
      return fuege(teile);
    }
    /** Grasbüschel: gebogene, spitze Halme (je 3 Dreiecke) */
    function gras() {
      const pos = [], col = [], nor = [];
      const unten = new T.Color('#3f8a2e'), mitte = new T.Color('#79bf3c'), oben = new T.Color('#d8f070');
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * TAU + i * 0.7, r = 0.04 + (i % 3) * 0.05;
        const x = Math.cos(a) * r, z = Math.sin(a) * r;
        const h = 0.28 + ((i * 7) % 5) * 0.06, b = 0.045;
        const nx = Math.cos(a) * 0.14, nz = Math.sin(a) * 0.14;
        const qx = -Math.sin(a) * b, qz = Math.cos(a) * b;
        const P0 = [x - qx, 0, z - qz], P1 = [x + qx, 0, z + qz];
        const M0 = [x + nx * 0.5 - qx * 0.7, h * 0.62, z + nz * 0.5 - qz * 0.7], M1 = [x + nx * 0.5 + qx * 0.7, h * 0.62, z + nz * 0.5 + qz * 0.7];
        const Sp = [x + nx * 1.5, h, z + nz * 1.5];
        [[P0, unten], [P1, unten], [M1, mitte], [P0, unten], [M1, mitte], [M0, mitte], [M0, mitte], [M1, mitte], [Sp, oben]].forEach(([p, c]) => {
          pos.push(p[0], p[1], p[2]);
          col.push(c.r, c.g, c.b);
          nor.push(nx * 1.4, 0.95, nz * 1.4);
        });
      }
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
      g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3));
      g.setAttribute('color', new T.Float32BufferAttribute(col, 3));
      return g;
    }
    /** Blume: Stiel, Blütenblätter (weiß – Farbe kommt je Instanz), gelbe Mitte */
    function blume(blaetter) {
      const pos = [], col = [], nor = [];
      const stiel = new T.Color('#3f8a2e'), weiss = new T.Color('#ffffff'), zart = new T.Color('#e8e8e8'), gelb = new T.Color('#ffbe14');
      const ecke = (x, y, z, c) => { pos.push(x, y, z); col.push(c.r, c.g, c.b); nor.push(x * 1.5, 1, z * 1.5); };
      [[-0.022, 0, 0.022, 0], [0, -0.022, 0, 0.022]].forEach(([x0, z0, x1, z1]) => { ecke(x0, 0, z0, stiel); ecke(x1, 0, z1, stiel); ecke(0, 0.36, 0, stiel); });
      for (let i = 0; i < blaetter; i++) {
        const a = (i / blaetter) * TAU, d = 0.62 * (TAU / blaetter);
        const p = (w, r, y) => [Math.sin(w) * r, y, Math.cos(w) * r];
        const m = [0, 0.35, 0], l = p(a - d * 0.8, 0.12, 0.385), sp = p(a, 0.19, 0.4), r = p(a + d * 0.8, 0.12, 0.385);
        [[m, zart], [l, weiss], [sp, weiss], [m, zart], [sp, weiss], [r, weiss]].forEach(([q, c]) => ecke(q[0], q[1], q[2], c));
        const i0 = p(a - d, 0.055, 0.39), i1 = p(a + d, 0.055, 0.39);
        ecke(0, 0.425, 0, gelb); ecke(i0[0], i0[1], i0[2], gelb); ecke(i1[0], i1[1], i1[2], gelb);
      }
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
      g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3));
      g.setAttribute('color', new T.Float32BufferAttribute(col, 3));
      return g;
    }
    function glocke() {
      const teile = [rohr([[0, 0, 0], [0.02, 0.3, 0], [0.12, 0.45, 0], [0.22, 0.42, 0]], 0.016, '#3f8a2e', 4, 3)];
      [[0.21, 0.36], [0.08, 0.33], [-0.02, 0.2]].forEach(([x, y]) => teile.push(setze(kegel(0.075, 0.13, 6, '#ffffff'), [x, y - 0.07, 0])));
      return fuege(teile);
    }
    function fliegenpilz() {
      const punkt = (r) => flach(new T.OctahedronGeometry(r, 0));
      const hut = (r, h, x, z, neig) => {
        const l = [
          faerbe(flach(new T.SphereGeometry(r, 11, 5, 0, TAU, 0, Math.PI * 0.55)), '#e8352c'),
          setze(faerbe(flach(new T.CircleGeometry(r * 0.99, 11).rotateX(Math.PI / 2)), '#ffe9c6'), [0, -r * 0.13, 0]),
        ];
        [[0, 0], [1.0, 0.75], [2.7, 0.8], [4.3, 0.7], [5.4, 0.95], [1.9, 0.45]].forEach(([a, w]) => {
          l.push(setze(faerbe(punkt(r * 0.17), '#fffaf0'), [Math.sin(w) * Math.cos(a) * r, Math.cos(w) * r, Math.sin(w) * Math.sin(a) * r], [0, a, 0], [1, 0.5, 1]));
        });
        return setze(fuege(l), [x, h, z], [neig, 0, neig * 0.6]);
      };
      return fuege([
        setze(zylinder(0.085, 0.13, 0.42, 7, '#fff1d8', 1, true), [0, 0, 0]),
        hut(0.3, 0.42, 0, 0, 0.08),
        setze(zylinder(0.045, 0.065, 0.2, 5, '#fff1d8', 1, true), [0.3, 0, 0.12]),
        hut(0.14, 0.2, 0.3, 0.12, -0.2),
      ]);
    }
    /** Zauberpilze: runde Kappen mit Lamellen und hellen Tupfen, türkis bis violett */
    function zauberpilz() {
      const teile = [];
      [[0, 0, 0.5, 0.27, '#35c9c0', 0.08], [0.34, 0.12, 0.3, 0.18, '#8a6ae8', -0.22], [-0.26, 0.2, 0.22, 0.14, '#4fb4d8', 0.25]].forEach(([x, z, h, r, farbe, neig]) => {
        const hut = [
          faerbe(flach(new T.SphereGeometry(r, 9, 3, 0, TAU, 0, Math.PI * 0.52)), farbe),
          setze(faerbe(flach(new T.CircleGeometry(r * 0.99, 10).rotateX(Math.PI / 2)), '#dff6ff'), [0, -r * 0.06, 0]),
        ];
        [[0.4, 0.3], [1.2, 0.95], [3.4, 0.9], [5.3, 1.0]].forEach(([w, v]) => hut.push(setze(faerbe(flach(new T.OctahedronGeometry(r * 0.16, 0)), '#f2ffff'), [Math.sin(v) * Math.cos(w) * r, Math.cos(v) * r, Math.sin(v) * Math.sin(w) * r], [0, 0, 0], [1, 0.55, 1])));
        teile.push(setze(zylinder(r * 0.26, r * 0.38, h, 6, '#e6f6ff', 1, true), [x, 0, z]));
        teile.push(setze(fuege(hut), [x, h + r * 0.04, z], [neig, 0, neig * 0.7], [1, 0.82, 1]));
      });
      return fuege(teile);
    }
    const fels = (v, fein = 1) => faerbe(setze(blob(0.5, fein, 0.32, 40 + v), [0, 0.2, 0], [0, 0, 0], [1.2, 0.72, 1]), (x, y, z, nx, ny) => (ny > 0.62 ? '#6fa845' : y > 0.25 ? '#a9adb0' : '#848a8e'));
    function stumpf() {
      const teile = [
        faerbe(zylinder(0.36, 0.46, 0.48, 11, '#ffffff', 1, true), (x, y, z) => (Math.sin(Math.atan2(x, z) * 11) > 0.2 ? '#7a5034' : '#633e27')),
        setze(faerbe(flach(new T.CircleGeometry(0.36, 14).rotateX(-Math.PI / 2)), (x, y, z) => (Math.sin(Math.hypot(x, z) * 55) > 0.3 ? '#c99a62' : '#e6bd84')), [0, 0.48, 0]),
      ];
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * TAU + 0.4;
        teile.push(rohr([[Math.cos(a) * 0.3, 0.2, Math.sin(a) * 0.3], [Math.cos(a) * 0.62, 0.0, Math.sin(a) * 0.62]], (k) => 0.11 - 0.09 * k, '#6e4730', 3, 5));
      }
      return fuege(teile);
    }
    function stamm() {
      const ende0 = (x, s) => faerbe(flach(new T.CircleGeometry(0.3, 12).rotateY(s * Math.PI / 2).translate(x, 0.28, 0)), (a, y, z) => (Math.sin(Math.hypot(y - 0.28, z) * 60) > 0.3 ? '#c99a62' : '#e6bd84'));
      return fuege([
        faerbe(setze(zylinder(0.3, 0.3, 1.8, 11, '#ffffff', 5, true).translate(0, -0.9, 0), [0, 0.28, 0], [0, 0, Math.PI / 2]), (x, y, z) => (y > 0.5 && Math.sin(x * 4) > 0 ? '#6fa845' : Math.sin(Math.atan2(y - 0.28, z) * 9 + x * 2) > 0.2 ? '#7a5034' : '#633e27')),
        ende0(-0.9, -1), ende0(0.9, 1),
      ]);
    }

    /* ==================================================================
       Besondere Orte
       ================================================================== */
    /** großes Pilzhaus mit Tür und leuchtenden Fenstern */
    function pilzhaus(p, s) {
      const g = new T.Group();
      const hut = flach(new T.SphereGeometry(2.9, 28, 12, 0, TAU, 0, Math.PI * 0.5));
      const teile = [
        verlauf(zylinder(1.45, 1.8, 2.6, 22, '#ffffff', 1, true), '#f0d6a8', '#fff3da', 0, 2.6),
        setze(faerbe(hut, '#e8352c'), [0, 2.45, 0], [0, 0, 0], [1, 0.72, 1]),
        setze(faerbe(flach(new T.CircleGeometry(2.88, 28).rotateX(Math.PI / 2)), '#ffe2b4'), [0, 2.46, 0]),
        setze(faerbe(flach(new T.TorusGeometry(2.86, 0.12, 6, 36).rotateX(Math.PI / 2)), '#c8282a'), [0, 2.47, 0]),
        setze(zylinder(0.3, 0.34, 1.1, 10, '#b06a4a'), [1.1, 3.6, -0.6]),
        rohr([[-0.62, 0, 1.74], [-0.6, 1.0, 1.72], [0, 1.55, 1.68], [0.6, 1.0, 1.72], [0.62, 0, 1.74]], 0.11, '#6a4228', 16, 6),
        setze(kiste(1.05, 1.3, 0.12, '#9a6236', 0.05), [0, 0.65, 1.66]),
        setze(kugel(0.07, '#ffd34a', 8), [0.3, 0.7, 1.76]),
        setze(kiste(1.4, 0.14, 0.7, '#c8b8a0', 0.05), [0, 0.05, 2.1]),
      ];
      [[0.0, 1.05], [1.2, 0.75], [2.4, 1.15], [3.6, 0.8], [4.8, 1.1], [0.7, 0.45], [5.6, 0.7], [3.0, 0.4]].forEach(([a, w]) => teile.push(setze(kugel(0.36, '#fffaf0', 10), [Math.sin(w) * Math.cos(a) * 2.9, 2.45 + Math.cos(w) * 2.09, Math.sin(w) * Math.sin(a) * 2.9], [0, 0, 0], [1, 0.45, 1])));
      const licht = [];
      [-1, 1].forEach((x) => {
        licht.push(setze(kugel(0.34, '#ffdc6a', 14), [x * 1.12, 1.45, 1.2], [0, x * 0.7, 0], [1, 1, 0.45]));
        teile.push(setze(faerbe(flach(new T.TorusGeometry(0.36, 0.07, 6, 18)), '#8a5a32'), [x * 1.16, 1.45, 1.28], [0, x * 0.7, 0]));
        teile.push(setze(kiste(0.62, 0.05, 0.05, '#8a5a32', 0), [x * 1.18, 1.45, 1.34], [0, x * 0.7, 0]), setze(kiste(0.05, 0.62, 0.05, '#8a5a32', 0), [x * 1.18, 1.45, 1.34], [0, x * 0.7, 0]));
      });
      licht.push(setze(kugel(0.28, '#ffdc6a', 12), [0, 3.55, 2.06], [-0.6, 0, 0], [1, 1, 0.4]));
      g.add(netz(fuege(teile), glanz, { schatten: true }), netz(fuege(licht), stoff({ leuchten: 1.1, leuchtFarbe: '#ff9a1f' }), { empfang: false }));
      g.position.set(p.x, api.boden(p.x, p.z) - 0.1, p.z);
      g.rotation.y = Math.atan2(api.x(s) - p.x, 5);
      g.scale.setScalar(1.15);
      api.add(g);
      W_.tier('eichhorn', s + 1.8, -6.4, { hoehe: 1.1, radius: 0.8 });
    }
    /** Blättertunnel über dem Weg, darunter tanzen Lichtflecken */
    function blaettertunnel(s0) {
      const teile = [], bluete = [];
      for (let k = 0; k < 4; k++) {
        const s = s0 - 3.6 + k * 2.4;
        const p = api.punkt(s, 0), y = api.boden(p.x, p.z);
        const zweig = rohr([[-3.3, 0, 0], [-3.1, 2.6, 0], [-2.1, 4.6, 0], [0, 5.3, 0], [2.1, 4.6, 0], [3.1, 2.6, 0], [3.3, 0, 0]], 0.17, '#6b442b', 26, 6);
        teile.push(setze(zweig, [p.x, y - 0.1, p.z]));
        for (let i = 0; i < 9; i++) {
          const a = (i / 8) * Math.PI;
          const x = -Math.cos(a) * 3.15, h = 2.5 + Math.sin(a) * 2.95;
          teile.push(krone(p.x + x + (rng() - 0.5) * 0.3, y + h, p.z + (rng() - 0.5) * 0.9, 0.62 + rng() * 0.25, '#1f6e35', i % 2 ? '#a5e06a' : '#62bd58', 1, 80 + k * 9 + i));
          if ((i + k) % 3 === 0) bluete.push(setze(kugel(0.13, ['#ff86c4', '#ffd23f', '#9fd0ff'][i % 3], 7), [p.x + x * 0.88, y + h - 0.35, p.z + 0.5]));
        }
      }
      const bogen = W_.gruppe(netz(fuege(teile), laub, { schatten: true }), netz(fuege(bluete), stoff({ leuchten: 0.7, leuchtFarbe: '#ff9ad8' })));
      api.add(bogen);
      W_.nurVorn(bogen, s0, 0.5);
      const fleckGeo = new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
      const N = 22, L = [];
      const fleck = new T.InstancedMesh(fleckGeo, new T.MeshBasicMaterial({ map: api.weich(), color: '#fff3a8', transparent: true, opacity: 0.55, depthWrite: false, blending: T.AdditiveBlending }), N);
      for (let i = 0; i < N; i++) {
        const s = s0 - 4.5 + rng() * 9, p = api.punkt(s, (rng() - 0.5) * 3.2);
        L.push({ x: p.x, z: p.z, y: api.boden(p.x, p.z) + 0.1, g: 0.6 + rng() * 1.1, p: rng() * 9 });
      }
      const m4 = new T.Matrix4();
      const setzeFlecken = (t) => {
        L.forEach((f, i) => { const k = f.g * (0.8 + 0.2 * Math.sin(t * 1.7 + f.p)); fleck.setMatrixAt(i, m4.makeScale(k, 1, k).setPosition(f.x + Math.sin(t * 0.6 + f.p) * 0.12, f.y, f.z)); });
        fleck.instanceMatrix.needsUpdate = true;
      };
      setzeFlecken(0);
      fleck.computeBoundingSphere();
      api.add(fleck);
      if (!still) api.animiere((dt, t) => { if (Math.abs(s0 - api.sicht()) < 30) setzeFlecken(t); });
    }

    /* Wahrzeichen: der riesige Eulenbaum – schon vom ersten Schritt an zu sehen */
    function wahrzeichen() {
      const g = new T.Group();
      const fern = W_.M.fern, licht = W_.M.fernLicht;
      const rinde = (x, y, z) => { const k = 0.5 + 0.5 * Math.sin(Math.atan2(x, z) * 17 + y * 0.7); return k > 0.6 ? '#9a6a46' : k > 0.25 ? '#7c5034' : '#623e28'; };
      const holz = [faerbe(rohr([[0, 0, 0], [0.2, 4, 0], [-0.2, 8, 0], [0, 11.5, 0]], (k) => 3.4 - 1.5 * k + 2.2 * Math.pow(1 - k, 4), '#ffffff', 14, 20), rinde)];
      for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU + 0.45; holz.push(rohr([[Math.sin(a) * 2.6, 2.2, Math.cos(a) * 2.6], [Math.sin(a) * 4.8, 0.6, Math.cos(a) * 4.8], [Math.sin(a) * 7, -0.3, Math.cos(a) * 7]], (k) => 1.0 - 0.85 * k, '#6b442b', 8, 7)); }
      [-1, 1].forEach((v) => holz.push(rohr([[v * 1.2, 8, 0], [v * 4.6, 10.6, 0.8], [v * 7.6, 11, 1]], (k) => 0.9 - 0.55 * k, '#6b442b', 10, 8)));
      g.add(netz(fuege(holz), fern));
      const laubTeile = [[0, 17, -1.5, 6.2], [-6.2, 13.8, -0.5, 3.9], [6.3, 14.2, -0.8, 4.1], [-3.4, 18.6, -1, 3.8], [3.6, 19, -1.2, 3.9], [0, 21.4, -2, 3.6], [-8, 11.6, 1, 2.4], [8, 11.9, 1, 2.5]].map(([x, y, z, r], i) => krone(x, y, z, r, '#1c6a52', i % 2 ? '#9ce07a' : '#62c878', 2, 20 + i));
      g.add(netz(fuege(laubTeile), fern));
      // Eulenhöhle, Tür, Fenster und viele Laternen leuchten warm
      const hell = [
        setze(kugel(1, '#ffd36a', 20), [0, 2.0, 4.05], [-0.06, 0, 0], [1.25, 2.0, 0.3]),
        setze(kugel(0.7, '#ffe9a0', 14), [-1.6, 6.0, 2.5], [0, -0.5, 0], [1, 1, 0.3]),
        setze(kugel(0.7, '#ffe9a0', 14), [1.6, 6.0, 2.5], [0, 0.5, 0], [1, 1, 0.3]),
        setze(kugel(1.75, '#2f1c10', 20), [0, 9.6, 1.5], [0, 0, 0], [1, 1.1, 0.5]),
      ];
      const dunkel = hell.pop();
      g.add(netz(dunkel, fern));
      for (let i = 0; i < 26; i++) {
        const a = -1.45 + (i / 25) * 2.9;
        const y = 11.4 + Math.sin(i * 2.7) * 2.2 + Math.cos(a) * 1.5;
        hell.push(setze(kugel(0.26, i % 3 ? '#ffe08a' : '#8ff4ff', 8), [Math.sin(a) * 9.2, y, 2.2 + Math.cos(a) * 2.6]));
      }
      g.add(netz(fuege(hell), licht, { empfang: false }));
      g.add(netz(fuege([rohr([[-1.55, 0, 3.9], [-1.5, 2.6, 4.2], [0, 4.25, 4.15], [1.5, 2.6, 4.2], [1.55, 0, 3.9]], 0.3, '#4f2f1c', 20, 6), setze(faerbe(flach(new T.TorusGeometry(1.8, 0.34, 8, 30)), '#4f2f1c'), [0, 9.6, 2.35])]), fern));
      const eule = api.figuren.mache('eule');
      const sitz = new T.Group();
      sitz.add(eule.gruppe);
      sitz.scale.setScalar(2.1);
      sitz.position.set(0, 8.0, 2.35);
      g.add(sitz);
      api.animiere((dt, t) => { if (!still) eule.tick(dt, t); });
      return g;
    }

    /* ==================================================================
       Kulisse aufbauen
       ================================================================== */
    function bauen() {
      const S0 = -18, S1 = ende + 42;

      /* Zauberbäume an festen Plätzen */
      const eulenbaum = zauberbaum(6.5, -7.2, 1.0);
      if (orte.length > 4) zauberbaum(orte[3].s + 6, 8.2, 0.92);
      if (orte.length > 6) zauberbaum(orte[6].s + 3.5, -8.4, 1.08);
      zauberbaum(ende + 3, -8, 1.15);
      zauberbaum(ende + 6, 8.5, 1.05);

      /* Besondere Orte und Plätze der Bewohner freihalten */
      const rehe = [[orte[1] ? orte[1].s + 4 : 14, 6.4, 1.9], [orte[5] ? orte[5].s + 2 : 52, -6.8, 2.0], [ende - 4, 7.4, 2.0]];
      rehe.forEach(([s, off]) => reserviere(s, off, 2.3));
      const pilzhausS = orte.length > 1 ? orte[1].s - 1 : 18;
      const pilzhausP = reserviere(pilzhausS, -8.2, 3.4);
      const fallS = orte.length > 3 ? orte[3].s + 2 : 40;
      reserviere(fallS, 9.5, 5);
      const tunnelS = orte.length > 6 ? (orte[5].s + orte[6].s) / 2 : ende - 14;

      /* Bäume: nah (mit Schatten), dahinter dichter Wald, ganz hinten Silhouetten */
      const nah = api.streue({ n: 114, sVon: S0, sBis: S1, dMin: 7, dMax: 14, luft: 3.2, frei: 1.4 }).filter((p) => offen(p, 0.8));
      const toene = ['#ffffff', '#f4ffd8', '#d8fff0', '#fff2c4', '#e2f4a8', '#c4ecd8'];
      const eintrag = (p, k0, k1, extra = {}) => Object.assign({ x: p.x, y: p.y - 0.12, z: p.z, s: zwischen(k0, k1), ry: rng() * TAU, farbe: wahl(toene) }, extra);
      const arten = [[], [], [], []];
      nah.forEach((p) => {
        const r = rng();
        const a = r < 0.3 ? 0 : r < 0.52 ? 1 : r < 0.86 ? 2 : 3;
        arten[a].push(eintrag(p, a === 2 ? 0.95 : 0.75, a === 2 ? 1.45 : 1.15));
      });
      [laubbaum(0), laubbaum(1), tanne(0), birke()].forEach((g, i) => api.instanzen(g, laub, arten[i], { schatten: i < 2, stueck: 60, dichte: 'baum', name: 'baum-nah' }));

      const mittel = api.streue({ n: 240, sVon: S0, sBis: S1 + 14, dMin: 13.5, dMax: 27, luft: 3.2, frei: 1 }).filter((p) => offen(p, 0.5));
      const m1 = [], m2 = [];
      mittel.forEach((p) => (rng() < 0.55 ? m1 : m2).push(eintrag(p, 0.95, 1.55)));
      api.instanzen(tanne(1, 8), laub, m2, { empfang: false, stueck: 130, dichte: 'deko', name: 'baum-mitte' });
      api.instanzen(fernbaum(), laub, m1, { empfang: false, stueck: 130, dichte: 'deko', name: 'baum-mitte' });
      const weit = api.streue({ n: 230, sVon: S0, sBis: S1 + 28, dMin: 26, dMax: 50, luft: 3.5, frei: 0 });
      const w1 = [], w2 = [];
      weit.forEach((p) => (rng() < 0.5 ? w1 : w2).push(eintrag(p, 1.2, 2.1)));
      api.instanzen(fernbaum(), laub, w1, { empfang: false, stueck: 160, dichte: 'deko', name: 'baum-fern' });
      api.instanzen(ferntanne(), laub, w2, { empfang: false, stueck: 160, dichte: 'deko', name: 'baum-fern' });
      // Waldrand am Ende des Weges und hinter dem Anfang
      const rand = [];
      for (let i = 0; i < 80; i++) {
        const s = i < 56 ? ende + 30 + rng() * 34 : -20 - rng() * 8;
        const p = api.punkt(s, (rng() - 0.5) * (i < 56 ? 56 : 44));
        rand.push({ x: p.x, z: p.z, y: api.boden(p.x, p.z) - 0.2, s: zwischen(1.3, 2.3), ry: rng() * TAU });
      }
      api.instanzen(ferntanne(), laub, rand, { empfang: false, stueck: 70, name: 'waldrand' });

      /* Gras, Blumen, Unterholz */
      const bunt = (liste, k0, k1, farben, hebe = 0) => liste.filter((p) => offen(p)).map((p) => ({ x: p.x, y: p.y + hebe, z: p.z, s: zwischen(k0, k1), ry: rng() * TAU, farbe: farben ? wahl(farben) : '#ffffff' }));
      api.instanzen(gras(), krautig, bunt(api.streue({ n: 1650, sVon: S0, sBis: ende + 26, dMin: 1.3, dMax: 13, rand: 1.35, frei: -0.1 }), 0.7, 1.35, ['#ffffff', '#e8ffc8', '#fff6b8', '#d4f5d0']), { stueck: 72, dichte: 'gras', name: 'gras' });
      // Grasbüschel rund um Podeste
      const ringe = [];
      orte.forEach((o) => {
        for (let i = 0; i < 24; i++) {
          const a = rng() * TAU, r = 2.05 + rng() * 0.8;
          const x = o.x + Math.cos(a) * r, z = o.z + Math.sin(a) * r;
          if (Math.abs(api.abstand(x, z)) < 1.3) continue;
          ringe.push({ x, z, y: api.boden(x, z), s: zwischen(0.55, 1.0), ry: rng() * TAU });
        }
      });
      api.instanzen(gras(), krautig, ringe, { stueck: 48, dichte: 'gras', name: 'gras-ring' });

      const bluetenFarben = ['#ff6fa8', '#ffffff', '#ffe14a', '#b98bff', '#ff8a5c', '#6fc8ff'];
      // Blumen wachsen in Gruppen
      const blumen = [];
      api.streue({ n: 118, sVon: S0 + 4, sBis: ende + 18, dMin: 1.6, dMax: 9, rand: 1.4, frei: 0.1 }).filter((p) => offen(p)).forEach((p) => {
        const f = wahl(bluetenFarben);
        for (let i = 0; i < 7; i++) {
          const x = p.x + (rng() - 0.5) * 1.3, z = p.z + (rng() - 0.5) * 1.3;
          if (!api.frei(x, z, 0)) continue;
          blumen.push({ x, z, y: api.boden(x, z) - 0.02, s: zwischen(0.7, 1.25), ry: rng() * TAU, rx: (rng() - 0.5) * 0.25, farbe: f });
        }
      });
      api.instanzen(blume(6), krautig, blumen.filter((_, i) => i % 4 !== 0), { stueck: 170, dichte: 'deko', name: 'blumen' });
      api.instanzen(glocke(), krautig, blumen.filter((_, i) => i % 4 === 0), { stueck: 170, dichte: 'deko', name: 'glocken' });

      const sb = (o) => api.streue(Object.assign({ sVon: S0, sBis: ende + 30 }, o));
      api.instanzen(busch(0), laub, bunt(sb({ n: 58, dMin: 2.6, dMax: 12, luft: 1.5, frei: 0.55 }), 0.7, 1.5, ['#ffffff', '#eaffc4', '#d0ffe8']), { stueck: 160, dichte: 'deko', name: 'busch' });
      api.instanzen(beeren(), laub, bunt(sb({ n: 18, dMin: 2.4, dMax: 8, luft: 3, frei: 0.55 }), 0.8, 1.2), { stueck: 120, name: 'beeren' });
      api.instanzen(farn(), krautig, bunt(sb({ n: 62, dMin: 2.0, dMax: 12, luft: 1.2, frei: 0.4 }), 0.6, 1.25, ['#ffffff', '#e8ffc0', '#c8f8e0']), { stueck: 160, dichte: 'deko', name: 'farn' });
      api.instanzen(fliegenpilz(), glanz, bunt(sb({ n: 30, sVon: -6, dMin: 1.9, dMax: 8, luft: 3, frei: 0.35 }), 0.7, 1.6), { stueck: 160, dichte: 'deko', name: 'pilze' });
      // Zauberpilze in Grüppchen an den Füßen der nahen Bäume, dazu einige am Weg
      const fuesse = [];
      nah.filter((p) => Math.abs(p.d) < 11).forEach((p, i) => {
        if (i % 3 === 2) return;
        const x = p.x - Math.sign(p.d) * 0.9, z = p.z + 0.7;
        if (api.frei(x, z, 0.3)) fuesse.push({ x, z, y: api.boden(x, z) - 0.02, s: zwischen(0.75, 1.3), ry: rng() * TAU });
      });
      fuesse.push(...bunt(sb({ n: 9, sVon: -4, dMin: 1.9, dMax: 5, luft: 6, frei: 0.35 }), 0.7, 1.1));
      api.instanzen(zauberpilz(), leucht, fuesse, { stueck: 120, name: 'zauberpilze' });
      // weicher Lichtschein am Boden unter den Pilzen
      const scheinGeo = new T.PlaneGeometry(2.1, 2.1).rotateX(-Math.PI / 2);
      const schein = new T.InstancedMesh(scheinGeo, new T.MeshBasicMaterial({ map: api.weich(), color: '#3fe0e8', transparent: true, opacity: 0.34, depthWrite: false, blending: T.AdditiveBlending }), fuesse.length);
      const sm = new T.Matrix4();
      fuesse.forEach((p, i) => schein.setMatrixAt(i, sm.makeScale(p.s, 1, p.s).setPosition(p.x, p.y + 0.08, p.z)));
      schein.computeBoundingSphere();
      api.add(schein);
      api.instanzen(fels(0), stein, bunt(sb({ n: 44, dMin: 1.9, dMax: 13, luft: 2, frei: 0.5 }), 0.4, 1.3), { stueck: 160, name: 'fels' });
      api.instanzen(stumpf(), fest, bunt(sb({ n: 14, dMin: 3.5, dMax: 9, luft: 6, frei: 0.7 }), 0.8, 1.15), { stueck: 90, name: 'stumpf' });
      api.instanzen(stamm(), fest, bunt(sb({ n: 12, dMin: 4.2, dMax: 10, luft: 7, frei: 1 }), 0.8, 1.2), { stueck: 90, name: 'stamm' });

      /* Weg-Kiesel */
      const kiesel = [];
      for (let i = 0; i < 340; i++) {
        const s = -12 + rng() * (ende + 30);
        const p = api.punkt(s, (rng() < 0.5 ? -1 : 1) * (1.2 + rng() * 0.32));
        if (Math.abs(s - bachS) < 3.2) continue;
        kiesel.push({ x: p.x, z: p.z, y: api.boden(p.x, p.z) + 0.01, s: zwischen(0.1, 0.24), ry: rng() * TAU, farbe: wahl(['#ffffff', '#ffeed0', '#dfe6ee']) });
      }
      api.instanzen(fels(1, 0), stein, kiesel, { stueck: 80, dichte: 'deko', name: 'kiesel' });

      /* Bach: Seerosen, Schilf, Ufersteine */
      const seerose = [], schilf = [], ufer = [];
      for (let i = 0; i < 70; i++) {
        const x = api.x(bachS) + (rng() < 0.5 ? -1 : 1) * (2.6 + rng() * 18);
        const mitte = api.bachBei(x);
        const yw = api.basis(bachS) - 0.4;
        if (i < 22) seerose.push({ x, z: -(mitte + (rng() - 0.5) * 2.2), y: yw, s: zwischen(0.7, 1.3), ry: rng() * TAU, farbe: '#ffffff' });
        else {
          const seit = rng() < 0.5 ? -1 : 1, z = -(mitte + seit * (1.7 + rng() * 0.6));
          (i % 2 ? schilf : ufer).push({ x, z, y: api.boden(x, z) - 0.05, s: zwischen(0.5, 1.15), ry: rng() * TAU });
        }
      }
      const rosenBlatt = (() => {
        const b = flach(new T.CircleGeometry(0.42, 16, 0.3, TAU - 0.6).rotateX(-Math.PI / 2));
        faerbe(b, (x, y, z) => (Math.hypot(x, z) < 0.1 ? '#7fd05a' : '#3f9a48'));
        return b;
      })();
      api.instanzen(rosenBlatt, fest, seerose, { stueck: 900, name: 'seerosen' });
      const bluete = (() => {
        const t = [];
        for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; t.push(setze(faerbe(flach(new T.OctahedronGeometry(1, 0)), i % 2 ? '#ffd7ea' : '#ff9ec8'), [Math.sin(a) * 0.11, 0.07, Math.cos(a) * 0.11], [-0.5, a, 0], [0.06, 0.03, 0.13])); }
        t.push(setze(kugel(0.06, '#ffd23f', 8), [0, 0.1, 0]));
        return fuege(t);
      })();
      api.instanzen(bluete, fest, seerose.filter((_, i) => i % 3 === 0).map((e) => Object.assign({}, e, { y: e.y + 0.02 })), { stueck: 900, name: 'seerosenblueten' });
      const rohrkolben = (() => {
        const t = [];
        [[0, 0, 1.1], [0.14, 0.05, 0.85], [-0.12, 0.08, 0.95]].forEach(([x, z, h], i) => {
          t.push(setze(zylinder(0.016, 0.022, h, 4, '#5a9a3a', 1, true), [x, 0, z]));
          if (i < 2) t.push(setze(zylinder(0.05, 0.05, 0.24, 6, '#7a4a22'), [x, h - 0.1, z]));
          t.push(setze(kegel(0.035, h * 0.8, 3, '#6fb545'), [x + 0.07, 0, z - 0.05], [0, 0, -0.18]));
        });
        return fuege(t);
      })();
      api.instanzen(rohrkolben, krautig, schilf, { stueck: 900, name: 'schilf' });
      api.instanzen(fels(2), stein, ufer, { stueck: 900, name: 'ufer' });

      /* ---------- Bewohner ---------- */
      // Eule auf einem niedrigen Ast neben dem Weg (auch im Hochformat ganz im Bild)
      {
        // auf der Spielinsel weiter außen: dort verdeckte er sonst die zweite Station
        const off = api.insel ? -6.2 : -2.05;
        const p = reserviere(12.6, off, 1.4);
        const y = api.boden(p.x, p.z);
        api.add(netz(fuege([
          rohr([[-1.6, -0.2, -0.3], [-1.3, 1.1, -0.2], [-0.9, 1.7, 0]], (k) => 0.36 - 0.16 * k, '#6b442b', 8, 8),
          rohr([[-1.0, 1.55, 0], [-0.2, 1.5, 0.05], [0.75, 1.62, 0]], (k) => 0.2 - 0.09 * k, '#7c5232', 10, 8),
          krone(-1.55, 2.6, -0.5, 0.85, '#1d6a48', '#8fd66a', 2, 44),
          krone(-0.8, 3.15, -0.7, 0.62, '#1d6a48', '#a8e47a', 1, 45),
        ]), laub, { schatten: true }).translateX(p.x).translateY(y).translateZ(p.z));
        W_.tier('eule', 12.6, off, { y: y + 1.66, hoehe: 1.65, dreh: 0.45, hop: 0.45, radius: 1.2, frei: 0.2 });
      }

      // Eichhörnchen auf einem Baumstumpf
      const hoernchen = (s, off) => {
        const p = reserviere(s, off, 1.2);
        const y = api.boden(p.x, p.z);
        const st = netz(stumpf(), fest, { schatten: true });
        st.position.set(p.x, y - 0.05, p.z);
        api.add(st);
        W_.tier('eichhorn', s, off, { y: y + 0.42, hoehe: 1.25, radius: 0.95 });
      };
      hoernchen(14.6, 3.9);
      if (orte.length > 6) hoernchen(orte[6].s + 5, 3.9);

      // Igel trippeln am Wegrand
      [[orte[3] ? orte[3].s - 3.2 : 20, 3.0], [ende - 12, -3.4]].forEach(([s, off], i) => {
        reserviere(s, off, 1.3);
        W_.tier('igel', s, off, {
          hoehe: 1.0, radius: 0.85, hop: 0.45,
          update(dt, t, b) {
            if (still) return;
            const a = t * 0.45 + i * 2, geht = Math.abs(Math.cos(a)) > 0.35 && !b.hopp;
            b.figur.position.x = Math.sin(a) * 0.8;
            b.figur.rotation.y += ((geht ? Math.sign(Math.cos(a)) * 1.15 : 0.1) - b.figur.rotation.y) * Math.min(1, dt * 5);
            b.figur.position.y = geht ? Math.abs(Math.sin(t * 12)) * 0.05 : 0;
          },
        });
      });

      // Rehe
      rehe.forEach(([s, off, h]) => W_.tier('reh', s, off, { hoehe: h * 1.25, radius: 1.5, hop: 0.6 }));

      // Frösche: auf Seerosen im Bach und am Weg
      [[2.9, 0.1], [-3.7, -0.35]].forEach(([off, ds], i) => {
        const x = api.x(bachS) + off, z = -(api.bachBei(x) + ds);
        const b = netz(rosenBlatt.clone(), fest);
        b.position.set(x, api.basis(bachS) - 0.39, z);
        b.scale.setScalar(1.5);
        api.add(b);
        W_.tier('frosch', api.sVon(z), api.abstand(x, z), { y: api.basis(bachS) - 0.38, hoehe: i ? 0.8 : 1.0, radius: 0.75, hop: 0.8, frei: 0.1 });
      });
      W_.tier('frosch', orte[4] ? orte[4].s + 3.6 : 40, -3.4, { hoehe: 0.9, radius: 0.75, hop: 0.8 });

      // Pilzkönig mit goldener Krone auf seinem Moosthron
      {
        // hinter Station 5: davor füllte er riesig die Ecke und verdeckte das Podest
        const s = orte[4] ? orte[4].s + 4.2 : 30, off = 6;
        reserviere(s, off, 1.8);
        const k = W_.tier('pilzkoenig', s, off, { hoehe: 2.6, radius: 1.3, hop: 0.4 });
        const thron = netz(fuege([zylinder(1.0, 1.15, 0.12, 20, '#8a6a42'), setze(faerbe(flach(new T.TorusGeometry(1.0, 0.09, 6, 24).rotateX(Math.PI / 2)), '#6fa845'), [0, 0.11, 0])]), fest);
        thron.position.set(k.gruppe.position.x, k.y - 0.08, k.gruppe.position.z);
        api.add(thron);
      }

      // Bienen kreisen um Blüten
      [[orte[0] ? orte[0].s + 5.5 : 14.5, 4.6], [orte[7] ? orte[7].s - 3 : 70, 4.4]].forEach(([s, off], i) => {
        const p = api.punkt(s, off);
        W_.tier('biene', s, off, {
          y: api.boden(p.x, p.z) + 0.7, hoehe: 0.85, radius: 0.8, dreh: 0,
          update(dt, t, b) {
            if (still) return;
            const a = t * 0.9 + i * 3;
            b.figur.position.set(Math.cos(a) * 0.8, Math.sin(t * 2.6) * 0.18, Math.sin(a) * 0.55);
            b.figur.rotation.y = Math.atan2(-Math.sin(a) * 0.8, Math.cos(a) * 0.55);
          },
        });
      });

      /* ---------- besondere Orte ---------- */
      pilzhaus(pilzhausP, pilzhausS);
      W_.wasserfall(fallS, 9.5, { hoch: 6.5, breit: 2.4, fels: '#8a9490', gruen: '#5fa23c' });
      blaettertunnel(tunnelS);

      /* Laternen am Weg */
      const amWeg = [];
      for (let s = 13; s < ende - 4; s += 19) {
        if (Math.abs(s - bachS) < 5) continue;
        const seit = Math.round(s / 19) % 2 ? 1 : -1;
        const p = reserviere(s, seit * 1.95, 0.5);
        amWeg.push({ x: p.x, y: api.boden(p.x, p.z), z: p.z, seite: seit });
      }
      W_.wegLeuchten(amWeg);
      // Laternen an der Brücke
      [-1, 1].forEach((a) => [-1, 1].forEach((b) => {
        const s = bachS + a * 2.75, p = api.punkt(s, b * 1.36);
        laternchen(p.x, api.wegHoehe(s) + 0.82, p.z, 0.9);
      }));
      api.add(netz(fuege(laternenTeile), fest, { schatten: true }));
      api.add(netz(fuege(laternenLicht), laterne, { empfang: false }));
      if (tuerTeile.length) api.add(netz(fuege(tuerTeile), stoff({ leuchten: 0.95, leuchtFarbe: '#ff9a1f' }), { empfang: false }));

      /* Zauberluft */
      api.partikel({ art: 'gluehwuermchen', n: 200, farbe: '#e8ff7a', groesse: 0.2, hoehe: [0.3, 3.4], weite: 9 });
      api.partikel({ art: 'pollen', n: 130, farbe: '#fffbe0', groesse: 0.085, hoehe: [0.3, 5], weite: 10 });
      api.fallend({ n: 34, farben: ['#ffd23f', '#ff9a3d', '#b7e84a', '#ff7aa8'], groesse: 0.22 });
      api.schmetterlinge({ n: 5 });
      const strahlen = [];
      for (let s = 4, i = 0; s < ende + 20; s += 11, i++) strahlen.push({ s, off: (i % 2 ? -1 : 1) * (4.5 + rng() * 3.5), breite: 1.5 + rng() * 2.2, hoch: 13, neigung: 0.42, staerke: 0.13 });
      // jeder Strahl ist ein Zeichenaufruf: die dicht besetzte Spielinsel läge damit über dem Budget
      if (!api.insel) api.lichtstrahlen(strahlen);
    }

    /* Schmuck um die Schatzkiste */
    function truhe() {
      const g = new T.Group();
      [[-3.3, -0.7, 1.1], [3.3, -0.2, 1.3], [-1.9, -1.9, 0.9], [2.1, -1.7, 1.0]].forEach(([x, z, k], i) => {
        const m = netz(i % 2 ? fliegenpilz() : zauberpilz(), i % 2 ? glanz : leucht, { schatten: true });
        m.position.set(x, 0, z);
        m.scale.setScalar(k * 1.3);
        g.add(m);
      });
      return g;
    }

    /* Tor: verschlungene Stämme mit Laub und Laternen */
    function tor() {
      const g = new T.Group();
      const teile = [];
      [-1, 1].forEach((s) => {
        teile.push(rohr([[s * 2.5, -0.2, 0], [s * 2.35, 1.6, 0], [s * 2.45, 3.1, 0], [s * 1.6, 4.5, 0], [0, 5.0, 0], [-s * 0.7, 4.8, s * 0.3]], (k) => 0.55 - 0.42 * k, s > 0 ? '#7a5034' : '#684128', 30, 9));
        teile.push(rohr([[s * 3.3, 0, 0.3], [s * 2.55, 0.35, 0.1], [s * 2.4, 1.3, 0]], (k) => 0.12 + 0.3 * k, '#684128', 8, 7));
        teile.push(rohr([[s * 2.9, 0, 0.45], [s * 2.0, 0.7, 0.4], [s * 2.5, 1.7, 0.35], [s * 2.1, 2.8, 0.3]], 0.07, '#4f8a2c', 20, 5));
        [[2.6, 3.6, 0.85], [2.0, 4.65, 0.95], [3.1, 2.7, 0.55], [1.0, 5.25, 0.75]].forEach(([x, y, r], i) => teile.push(krone(s * x, y, -0.15, r, '#1d6a48', i % 2 ? '#a5e06a' : '#6cc872', 1, 60 + i)));
        const bluete = ['#ff86c4', '#ffd23f', '#9fd0ff'];
        for (let i = 0; i < 7; i++) teile.push(setze(kugel(0.11, bluete[i % 3], 7), [s * (1.5 + (i % 4) * 0.45), 3.4 + ((i * 3) % 5) * 0.4, 0.55]));
      });
      teile.push(krone(0, 5.5, -0.2, 0.8, '#1d6a48', '#8fd66a', 1, 70));
      g.add(netz(fuege(teile), laub, { schatten: true }));
      const holz = [], licht = [];
      [-1.45, 1.45].forEach((x) => {
        holz.push(setze(zylinder(0.015, 0.015, 0.75, 4, '#4a3320'), [x, 3.75, 0.15]));
        holz.push(setze(kegel(0.27, 0.24, 8, '#5b3b22'), [x, 3.74, 0.15]));
        licht.push(setze(kugel(0.2, '#ffe08a', 12), [x, 3.58, 0.15], [0, 0, 0], [1, 1.25, 1]));
      });
      g.add(netz(fuege(holz), fest));
      g.add(netz(fuege(licht), laterne));
      return g;
    }

    return {
      himmel: { oben: '#2f78d8', mitte: '#86d2f0', horizont: '#fdf0c4', sonne: [-0.42, 0.3, -0.86], sonnenFarbe: '#ffe9a8', wolken: 0.85 },
      nebel: { farbe: '#c3e6c4', nah: 31, fern: 104 },
      licht: { himmel: '#d8f0ff', boden: '#5c7f3a', hemi: 1.55, sonne: 2.45, sonnenFarbe: '#ffe6b4', stand: [-16, 22, 9], belichtung: 1.02, glanz: 0.38 },
      gelaende: { gras: ['#2c7436', '#55a93a', '#a3d650'], huegel: 4.6 },
      weg: { farbe: '#dcb77c', fleck: '#b58a58', rand: '#93b548' },
      bach: { s: bachS, breite: 3.1 },
      gastgeber: ['reh', 'frosch'],
      schenker: 'eule',
      markeAbstand: 24,
      markeRadius: 10,
      wahrzeichen,
      podest: W_.podest('wiese'),
      bauen,
      truhe,
      tor,
    };
  }

  W.register('reiseThema', 'wald', baue);
})();
