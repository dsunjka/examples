/* ==========================================================================
   3D-Reise: die Gegenstände an den Stationen. Zu jedem Zeichen (game.icon) ein
   eigenes, anfassbar aussehendes Ding – das Kind erkennt die Station am Ort
   wieder, ohne zu lesen. → W.reiseSinnbilder(api) liefert { baue(info), zeichen }.

   baue(info) → THREE.Group, Ursprung = Mitte der Podest-Oberfläche, Vorderseite
   +z, höchstens 2.2 hoch. info.level bestimmt z. B. die Zahl der Äpfel.
   ========================================================================== */
(function () {
  'use strict';
  const W = window.LT && window.LT.w3d;
  if (!W) return;
  const TAU = Math.PI * 2;

  W.reiseSinnbilder = function (api) {
    const { T, geo, netz, stoff, rng } = api;
    const { kugel, blob, zylinder, kegel, kiste, rohr, faerbe, verlauf, setze, fuege, flach } = geo;
    const still = W.reducedMotion;
    const glanz = stoff({ rand: 0.4, randFarbe: '#ffffff' });
    const hell = stoff({ rand: 0.55, randFarbe: '#ffffff', leuchten: 0.22, leuchtFarbe: '#6a5a9a' });
    const texte = new Map();

    function schrift(text, farbe = '#ffffff', rand = '#6a3fc0') {
      const key = text + '|' + farbe + '|' + rand;
      let t = texte.get(key);
      if (!t) {
        t = api.textur(160, 160, (g) => {
          g.font = `700 ${text.length > 2 ? 72 : 118}px ${W.font || 'sans-serif'}`;
          g.textAlign = 'center';
          g.textBaseline = 'middle';
          g.lineJoin = 'round';
          g.lineWidth = 26;
          g.strokeStyle = rand;
          g.strokeText(text, 80, 86);
          g.fillStyle = farbe;
          g.fillText(text, 80, 86);
        });
        texte.set(key, t);
      }
      return t;
    }
    /** Wort als ebenes Schildchen (Schrift passt sich der Breite an) */
    const wort = (text, farbe = '#ffffff') => {
      const key = 'wort|' + text + '|' + farbe;
      let t = texte.get(key);
      if (!t) {
        t = api.textur(192, 96, (g) => {
          let gr = 68;
          g.font = `700 ${gr}px ${W.font || 'sans-serif'}`;
          const br = g.measureText(text).width;
          if (br > 176) { gr = Math.floor((gr * 176) / br); g.font = `700 ${gr}px ${W.font || 'sans-serif'}`; }
          g.textAlign = 'center';
          g.textBaseline = 'middle';
          g.fillStyle = farbe;
          g.fillText(text, 96, 51);
        });
        texte.set(key, t);
      }
      return new T.Mesh(new T.PlaneGeometry(0.72, 0.36), new T.MeshBasicMaterial({ map: t, color: '#efefef', transparent: true, depthWrite: false }));
    };
    const schild = (tex, gr) => {
      const s = new T.Sprite(new T.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
      s.scale.set(gr, gr, 1);
      return s;
    };
    const schwebe = (o, weite = 0.1, takt = 1.6, ph = 0) => { const y = o.position.y; if (!still) api.animiere((dt, t) => { if (o.parent && o.parent.visible) o.position.y = y + Math.sin(t * takt + ph) * weite; }); };
    const male = (w, h, fn) => api.textur(w, h, fn);
    /** ebene Tafel mit gemaltem Bild (unbeleuchtet) */
    const tafel = (tex, b, h) => new T.Mesh(new T.PlaneGeometry(b, h), new T.MeshBasicMaterial({ map: tex, color: '#efefef' }));

    /* ---------- kleine Bauteile (liefern Geometrie-Listen) ---------- */
    const apfel = (l, x, y, z, r = 0.18, f = '#e8303a') => {
      l.push(setze(kugel(r, f, 14), [x, y, z], [0, 0, 0], [1.05, 0.95, 1.05]));
      l.push(setze(zylinder(r * 0.09, r * 0.09, r * 0.5, 5, '#6a4428'), [x, y + r * 0.8, z], [0, 0, 0.25]));
      l.push(setze(kugel(r * 0.3, '#5fc03a', 8), [x + r * 0.35, y + r * 1.15, z], [0, 0, 0.5], [1.3, 0.35, 0.8]));
    };
    const korb = (l, x, z, r = 0.45, y = 0) => {
      l.push(setze(faerbe(flach(new T.CylinderGeometry(r, r * 0.75, r * 0.75, 16, 3, true)), (a, b) => (Math.sin(b * 42) > 0 ? '#c98a4a' : '#a96c33')), [x, y + r * 0.38, z]));
      l.push(setze(faerbe(flach(new T.TorusGeometry(r, r * 0.11, 6, 20).rotateX(Math.PI / 2)), '#8a5a2a'), [x, y + r * 0.76, z]));
      l.push(setze(zylinder(r * 0.76, r * 0.76, 0.06, 16, '#8a5a2a'), [x, y, z]));
    };
    const stamm = (l, x, z, h, r = 0.18) => l.push(setze(zylinder(r * 0.7, r, h, 8, '#8a5a32'), [x, 0, z]));
    const krone = (l, x, y, z, r, a = '#2f8a3a', b = '#9ade4a') => l.push(setze(verlauf(blob(r, 2, 0.1, x * 7 + y), a, b, -r, r), [x, y, z]));
    const wuerfel = (l, x, y, z, k, f, ry = 0) => l.push(setze(kiste(k, k, k, f, k * 0.14), [x, y, z], [0, ry, 0]));
    const augen = (l, x, y, z, r, weit) => [-1, 1].forEach((s) => {
      l.push(setze(kugel(r, '#ffffff', 10), [x + s * weit, y, z], [0, 0, 0], [1, 1.1, 0.55]));
      l.push(setze(kugel(r * 0.62, '#2a1b2e', 8), [x + s * weit, y, z + r * 0.45], [0, 0, 0], [1, 1.1, 0.5]));
      l.push(setze(kugel(r * 0.22, '#ffffff', 6), [x + s * weit + r * 0.2, y + r * 0.25, z + r * 0.78]));
    });
    const haus = (l, x, z, k, wand, dach) => {
      l.push(setze(kiste(0.8 * k, 0.7 * k, 0.6 * k, wand, 0.04), [x, 0.35 * k, z]));
      l.push(setze(faerbe(flach(new T.ConeGeometry(0.68 * k, 0.5 * k, 4)), dach), [x, 0.94 * k, z], [0, Math.PI / 4, 0], [1, 1, 0.82]));
      l.push(setze(kiste(0.2 * k, 0.32 * k, 0.04, '#8a5a32', 0.02), [x - 0.18 * k, 0.17 * k, z + 0.31 * k]));
      l.push(setze(kiste(0.22 * k, 0.2 * k, 0.04, '#ffe58a', 0.02), [x + 0.18 * k, 0.4 * k, z + 0.31 * k]));
    };
    const buchstabenKlotz = (g, l, x, y, z, k, f, zeichen, ry = 0) => {
      wuerfel(l, x, y, z, k, f, ry);
      const s = schild(schrift(zeichen, '#ffffff', f), k * 1.02);
      s.position.set(x + Math.sin(ry) * (k * 0.66), y, z + Math.cos(ry) * (k * 0.66));
      g.add(s);
    };
    const offenesBuch = (l, y, neig, deckel = '#8d3fb8') => [-1, 1].forEach((s) => {
      l.push(setze(kiste(0.95, 0.1, 1.08, deckel, 0.04), [s * 0.46, y, 0], [neig, 0, s * 0.18]));
      l.push(setze(kiste(0.85, 0.12, 0.96, '#fff6df', 0.04), [s * 0.44, y + 0.09, 0.01], [neig, 0, s * 0.18]));
      for (let i = 0; i < 4; i++) l.push(setze(kiste(0.56, 0.012, 0.05, '#b9a98a', 0), [s * 0.44, y + 0.17 - (i - 1.5) * 0.085, (i - 1.5) * 0.19 + 0.012], [neig, 0, s * 0.18]));
    });
    const tanzen = (o, i, takt = 3) => { if (!still) api.animiere((dt, t) => { const b = Math.max(0, Math.sin(t * takt + i * 2.1)); o.scale.set(1 + b * 0.05, 1 - b * 0.08, 1 + b * 0.05); }); };

    /* ==================================================================
       Ein Bauplan je Zeichen: (g = Gruppe, l = Geometrien für ein Netz, info)
       ================================================================== */
    const PLAN = {
      '🍎'(g, l, info) {
        stamm(l, -0.15, -0.35, 1.15, 0.24);
        krone(l, -0.15, 1.6, -0.45, 0.75);
        krone(l, -0.8, 1.35, -0.4, 0.45);
        krone(l, 0.5, 1.4, -0.4, 0.48);
        const n = Math.min(7, 1 + 2 * (info.level || 1));
        const orte = [[-0.55, 1.75, 0.27], [0.2, 1.8, 0.27], [-0.15, 1.35, 0.33], [-0.9, 1.3, 0.05], [0.62, 1.38, 0.08], [0.45, 1.05, 0.12], [-0.6, 1.05, 0.15]];
        orte.slice(0, n).forEach(([x, y, z]) => apfel(l, x, y, z, 0.17));
        korb(l, 0.72, 0.5, 0.36);
        apfel(l, 0.62, 0.38, 0.5, 0.15);
        apfel(l, 0.84, 0.4, 0.42, 0.15, '#f5b820');
      },
      '🌈'(g, l) {
        ['#ff4f5e', '#ff9a2e', '#ffd93b', '#4fc75a', '#3fa9ff', '#8b5cf6'].forEach((f, i) => l.push(setze(faerbe(flach(new T.TorusGeometry(1.2 - i * 0.12, 0.062, 8, 32, Math.PI)), f), [0, 0.3, -0.2])));
        [-1, 1].forEach((s) => [[0, 0.3, 0.32], [0.24, 0.24, 0.24], [-0.22, 0.22, 0.22]].forEach(([x, y, r]) => l.push(setze(kugel(r, '#ffffff', 14), [s * 0.9 + x, y, -0.12]))));
        [['#ff4f5e', -0.45], ['#ffd93b', 0], ['#3fa9ff', 0.45]].forEach(([f, x]) => {
          l.push(setze(zylinder(0.16, 0.13, 0.3, 14, '#ffffff'), [x, 0, 0.6]));
          l.push(setze(zylinder(0.17, 0.17, 0.07, 14, f), [x, 0.28, 0.6]));
          l.push(setze(zylinder(0.028, 0.028, 0.34, 6, '#c98a4c'), [x + 0.08, 0.3, 0.6], [0, 0, -0.4]));
        });
      },
      '🎵'(g, l) {
        l.push(setze(zylinder(0.55, 0.62, 0.22, 20, '#8b5cf6'), [0, 0, 0]));
        l.push(setze(zylinder(0.46, 0.46, 0.1, 20, '#ffd34a'), [0, 0.22, 0]));
        [['♪', '#ff5fa8', -0.75, 1.2, 0.85], ['♫', '#2e9bff', 0.05, 1.65, 1.1], ['♪', '#22b05a', 0.8, 1.15, 0.85]].forEach(([c, f, x, y, k], i) => {
          const s = schild(schrift(c, '#ffffff', f), k);
          s.position.set(x, y, 0);
          g.add(s);
          schwebe(s, 0.18, 2.6, i * 2);
        });
        [-0.6, 0.6].forEach((x, i) => { l.push(setze(kugel(0.2, i ? '#2e9bff' : '#ff5fa8', 14), [x, 0.2, 0.5])); augen(l, x, 0.25, 0.66, 0.055, 0.07); });
      },
      '🦋'(g, l) {
        l.push(rohr([[0, 0, -0.2], [0.1, 0.55, -0.25], [-0.05, 1.0, -0.15]], 0.09, '#3f9a3a', 10, 8));
        for (let i = 0; i < 9; i++) {
          const a = (i / 9) * TAU;
          l.push(setze(kugel(1, i % 2 ? '#ff7ab8' : '#ff98cb', 10), [-0.05 + Math.sin(a) * 0.46, 1.06, -0.15 + Math.cos(a) * 0.46], [0.18 * Math.cos(a), a, -0.18 * Math.sin(a)], [0.24, 0.07, 0.42]));
        }
        l.push(setze(kugel(0.28, '#ffc21f', 14), [-0.05, 1.11, -0.15], [0, 0, 0], [1, 0.6, 1]));
        [-1, 1].forEach((s) => l.push(setze(kugel(1, '#57b33e', 10), [s * 0.45, 0.3, -0.1], [0, 0, s * 0.5], [0.46, 0.07, 0.24])));
        const falter = new T.Group();
        const fl = [-1, 1].map((s) => {
          const f = new T.Group();
          f.add(netz(fuege([
            setze(kugel(1, '#3f7dff', 14), [s * 0.34, 0, -0.14], [0, s * 0.5, 0], [0.36, 0.03, 0.27]),
            setze(kugel(1, '#ffb31f', 12), [s * 0.25, 0, 0.19], [0, -s * 0.4, 0], [0.25, 0.03, 0.19]),
            setze(kugel(0.085, '#ffffff', 8), [s * 0.43, 0.025, -0.18], [0, 0, 0], [1, 0.4, 1]),
          ]), hell, { schatten: true }));
          falter.add(f);
          return f;
        });
        const kt = [setze(kugel(1, '#3b2c28', 10), [0, 0, 0], [0, 0, 0], [0.08, 0.09, 0.36]), setze(kugel(0.14, '#3b2c28', 10), [0, 0.05, 0.38])];
        augen(kt, 0, 0.1, 0.49, 0.045, 0.06);
        falter.add(netz(fuege(kt), glanz));
        falter.position.set(-0.05, 1.62, -0.05);
        falter.rotation.x = 0.6;
        g.add(falter);
        api.animiere((dt, t) => {
          if (!g.visible) return;
          const a = still ? 0.3 : 0.35 + Math.sin(t * 5) * 0.55;
          fl[0].rotation.z = -a;
          fl[1].rotation.z = a;
          if (!still) falter.position.y = 1.62 + Math.sin(t * 2.2) * 0.1;
        });
      },
      '🃏'(g, l) {
        const rueck = male(128, 160, (c, w, h) => {
          c.fillStyle = '#7a4fd6'; c.fillRect(0, 0, w, h);
          c.strokeStyle = '#ffe27a'; c.lineWidth = 8; c.strokeRect(10, 10, w - 20, h - 20);
          c.fillStyle = '#ffe27a'; c.font = `700 88px ${W.font || 'sans-serif'}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('?', w / 2, h / 2 + 4);
        });
        const vorn = (emoji) => male(128, 160, (c, w, h) => {
          c.fillStyle = '#fffaf0'; c.fillRect(0, 0, w, h);
          c.strokeStyle = '#7a4fd6'; c.lineWidth = 8; c.strokeRect(8, 8, w - 16, h - 16);
          c.font = `86px ${W.emojiFont || 'sans-serif'}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(emoji, w / 2, h / 2 + 6);
        });
        const karte = new T.PlaneGeometry(0.64, 0.8);
        const rm = new T.MeshBasicMaterial({ map: rueck });
        const karten = [['🦊', -0.82, 0.25], ['🦉', 0, -0.2], ['🦊', 0.82, 0.25]].map(([e, x, z], i) => {
          const k = new T.Group();
          const a = new T.Mesh(karte, rm), b = new T.Mesh(karte, new T.MeshBasicMaterial({ map: vorn(e) }));
          a.position.z = 0.04; b.rotation.y = Math.PI; b.position.z = -0.04;
          k.add(a, b, netz(kiste(0.7, 0.86, 0.06, '#e8dcff', 0.02), glanz, { schatten: true }));
          k.position.set(x, 0.56, z);
          const basis = -x * 0.3 + (i === 1 ? 0 : Math.PI);
          k.rotation.y = basis;
          g.add(k);
          return { k, basis, i };
        });
        if (!still) api.animiere((dt, t) => {
          if (!g.visible) return;
          karten.forEach((c) => {
            const u = (t * 0.45 + c.i * 0.9) % 4;
            const d = u < 0.5 ? u * 2 : u < 2 ? 1 : u < 2.5 ? 1 - (u - 2) * 2 : 0;
            c.k.rotation.y = c.basis + d * Math.PI;
            c.k.position.y = 0.56 + Math.sin(d * Math.PI) * 0.45;
          });
        });
      },
      '😊'(g, l) {
        const gesicht = (art) => male(128, 128, (c) => {
          c.lineCap = 'round'; c.lineWidth = 9; c.strokeStyle = '#3a2418'; c.fillStyle = '#3a2418';
          [42, 86].forEach((x) => { c.beginPath(); c.arc(x, 48, 8, 0, TAU); c.fill(); });
          c.beginPath();
          if (art === 0) c.arc(64, 68, 30, 0.2 * Math.PI, 0.8 * Math.PI);
          else if (art === 1) c.arc(64, 108, 26, 1.22 * Math.PI, 1.78 * Math.PI);
          else c.ellipse(64, 88, 13, 17, 0, 0, TAU);
          c.stroke();
        });
        [['#ffd23f', -0.85, 1.2, 0], ['#5cc8ff', 0.05, 1.65, 1], ['#ff86b8', 0.9, 1.3, 2]].forEach(([f, x, y, art]) => {
          const b = new T.Group();
          b.add(netz(fuege([setze(kugel(0.45, f, 20), [0, 0, 0], [0, 0, 0], [1, 1.14, 0.95]), setze(kegel(0.08, 0.12, 8, f), [0, -0.6, 0])]), hell, { schatten: true }));
          const s = schild(gesicht(art), 0.7);
          s.position.z = 0.48;
          b.add(s);
          b.position.set(x, y, 0);
          g.add(b);
          l.push(rohr([[x * 0.3, 0.05, 0.1], [x * 0.8, y * 0.4, 0.05], [x, y - 0.6, 0]], 0.014, '#f7efe0', 10, 4));
          schwebe(b, 0.09, 1.5, art * 2);
        });
        l.push(setze(zylinder(0.3, 0.36, 0.2, 12, '#e8a85a'), [0, 0, 0.1]));
      },
      '👏'(g, l) {
        [[-0.82, 0.6, '#ff6f61'], [0.02, 0.88, '#ffc93c'], [0.88, 0.68, '#38b8ff']].forEach(([x, h, f], i) => {
          const t = netz(fuege([
            zylinder(0.38, 0.44, h, 16, '#a96c33'),
            setze(zylinder(0.42, 0.42, 0.15, 18, f), [0, h - 0.08, 0]),
            setze(zylinder(0.36, 0.36, 0.035, 18, '#fff3d6'), [0, h + 0.055, 0]),
          ]), glanz, { schatten: true });
          t.position.set(x, 0, i === 1 ? -0.35 : 0.1);
          g.add(t);
          tanzen(t, i);
          const n = schild(schrift(['♪', '♫', '♪'][i], '#ffffff', f), 0.66);
          n.position.set(x, h + 0.66, 0);
          g.add(n);
          schwebe(n, 0.18, 3, i * 2);
        });
      },
      '🌳'(g, l) {
        stamm(l, -0.25, -0.2, 0.95, 0.2);
        krone(l, -0.25, 1.4, -0.2, 0.62);
        krone(l, -0.72, 1.12, -0.1, 0.34);
        krone(l, 0.22, 1.15, -0.1, 0.38);
        // Gießkanne und Setzling
        l.push(setze(zylinder(0.24, 0.27, 0.42, 16, '#38b8ff'), [0.72, 0, 0.35]));
        l.push(rohr([[0.55, 0.2, 0.4], [0.3, 0.42, 0.5], [0.18, 0.5, 0.55]], 0.05, '#38b8ff', 8, 8));
        l.push(setze(faerbe(flach(new T.TorusGeometry(0.17, 0.035, 8, 16, Math.PI)), '#2a8fd0'), [0.76, 0.42, 0.35]));
        l.push(setze(zylinder(0.19, 0.14, 0.24, 12, '#d9713c'), [-0.75, 0, 0.55]));
        [-1, 1].forEach((s) => l.push(setze(kugel(1, '#63c94a', 10), [-0.75 + s * 0.13, 0.42, 0.55], [0, 0, s * 0.6], [0.18, 0.055, 0.1])));
      },
      '✍️'(g, l) { staffelei(g, l, (c, w, h) => {
        c.strokeStyle = '#c9c2d8'; c.lineWidth = 9; c.setLineDash([2, 16]);
        c.beginPath(); for (let x = 22; x <= w - 22; x += 4) c.lineTo(x, 130 + Math.sin(x * 0.07) * 24); c.stroke();
        c.setLineDash([]);
        c.strokeStyle = '#ff5f7e'; c.lineWidth = 14;
        c.beginPath(); for (let x = 22; x <= w * 0.6; x += 4) c.lineTo(x, 130 + Math.sin(x * 0.07) * 24); c.stroke();
        c.fillStyle = '#ffc21f'; c.beginPath(); c.arc(62, 52, 26, 0, TAU); c.fill();
        c.strokeStyle = '#2e9bff'; c.lineWidth = 11; c.beginPath(); c.moveTo(140, 70); c.lineTo(178, 24); c.lineTo(216, 70); c.closePath(); c.stroke();
      }); },
      '🎲'(g, l) {
        const punkte = { 1: [[0, 0]], 3: [[-1, -1], [0, 0], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]] };
        const wuerfel1 = (x, y, z, k, n, ry, f) => {
          const w = [kiste(k, k, k, f, k * 0.16)];
          punkte[n].forEach(([px, py]) => w.push(setze(kugel(k * 0.085, '#2a2a46', 8), [px * k * 0.26, py * k * 0.26, k / 2], [0, 0, 0], [1, 1, 0.4])));
          punkte[n === 5 ? 3 : 5].forEach(([px, py]) => w.push(setze(kugel(k * 0.085, '#2a2a46', 8), [px * k * 0.26, k / 2, py * k * 0.26], [0, 0, 0], [1, 0.4, 1])));
          l.push(setze(fuege(w), [x, y, z], [0, ry, 0]));
        };
        wuerfel1(-0.42, 0.46, 0, 0.9, 5, 0.35, '#ffffff');
        wuerfel1(0.6, 0.34, 0.3, 0.66, 3, -0.4, '#ffe27a');
        wuerfel1(0.12, 1.22, -0.15, 0.6, 1, 0.1, '#ff8a8a');
      },
      '🐣'(g, l) {
        l.push(setze(faerbe(flach(new T.TorusGeometry(0.75, 0.24, 8, 26).rotateX(Math.PI / 2)), (x, y, z) => (Math.sin(Math.atan2(z, x) * 23 + y * 30) > 0 ? '#c99a52' : '#a9772f')), [0, 0.22, 0]));
        l.push(setze(zylinder(0.7, 0.7, 0.1, 20, '#d8ae66'), [0, 0, 0]));
        [[-0.34, 0.1], [0.36, -0.05]].forEach(([x, z], i) => {
          l.push(setze(kugel(0.28, '#ffd93b', 16), [x, 0.42, z]));
          l.push(setze(kugel(0.21, '#ffe36a', 16), [x, 0.75, z + 0.06]));
          l.push(setze(kegel(0.07, 0.13, 8, '#ff9a1f'), [x, 0.72, z + 0.27], [Math.PI / 2, 0, 0]));
          augen(l, x, 0.8, z + 0.24, 0.055, 0.085);
          if (i) return;
        });
        l.push(setze(kugel(0.27, '#fff7e8', 16), [0.02, 0.42, -0.4], [0, 0, 0], [1, 1.3, 1]));
        l.push(setze(kugel(0.23, '#d9f1ff', 16), [0.05, 0.34, 0.44], [0, 0, 0.3], [1, 1.25, 1]));
      },
      '👂'(g, l) {
        // großes, freundliches Ohr mit Klangbögen
        l.push(setze(zylinder(0.55, 0.65, 0.2, 18, '#a96c33'), [-0.15, 0, 0]));
        l.push(setze(kugel(0.62, '#ffc59a', 22), [-0.2, 1.05, 0], [0, 0, -0.18], [0.92, 1.3, 0.34]));
        l.push(setze(kugel(0.24, '#ffb286', 14), [-0.34, 0.42, 0.02], [0, 0, 0], [1, 1, 0.55]));
        const bogen = (r, dick, farbe, ort, von, weite) => l.push(setze(faerbe(flach(new T.TorusGeometry(r, dick, 8, 24, weite)), farbe), ort, [0, 0, von]));
        bogen(0.45, 0.09, '#ffd8b8', [-0.2, 1.15, 0.19], -0.55, Math.PI * 1.5);
        bogen(0.25, 0.075, '#e8906a', [-0.18, 1.1, 0.22], -1.3, Math.PI * 1.55);
        l.push(setze(kugel(0.12, '#c8684a', 12), [-0.12, 0.92, 0.19], [0, 0, 0], [1, 1.2, 0.6]));
        [0.28, 0.46, 0.64].forEach((r, i) => {
          const b = netz(setze(faerbe(flach(new T.TorusGeometry(r, 0.04, 6, 14, Math.PI * 0.6)), ['#ff5fa8', '#8b5cf6', '#2e9bff'][i]), [0, 0, 0], [0, 0, -Math.PI * 0.3]), hell);
          b.position.set(0.55 + i * 0.1, 1.45 + i * 0.04, 0.45);
          g.add(b);
          if (!still) api.animiere((dt, t) => { b.scale.setScalar(1 + 0.12 * Math.max(0, Math.sin(t * 4 - i))); });
        });
      },
      '🔷'(g, l) { formen(g, l); },
      '🌱'(g, l) {
        [[-0.85, 0.22, '#ff7ab8', 0], [0, 0.55, '#ffd23f', 1], [0.85, 0.95, '#8b5cf6', 2]].forEach(([x, h, f, n]) => {
          l.push(setze(zylinder(0.3, 0.22, 0.36, 14, '#d9713c'), [x, 0, 0.1]));
          l.push(setze(zylinder(0.33, 0.33, 0.07, 14, '#e8854a'), [x, 0.34, 0.1]));
          l.push(rohr([[x, 0.38, 0.1], [x + 0.03, 0.4 + h * 0.6, 0.1], [x, 0.4 + h, 0.1]], 0.04, '#3f9a3a', 6, 6));
          [-1, 1].forEach((s) => l.push(setze(kugel(1, '#63c94a', 10), [x + s * 0.17, 0.42 + h * 0.5, 0.1], [0, 0, s * 0.6], [0.2, 0.05, 0.11])));
          if (n) {
            for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; l.push(setze(kugel(0.1 + n * 0.04, f, 10), [x + Math.cos(a) * (0.11 + n * 0.05), 0.45 + h + Math.sin(a) * (0.11 + n * 0.05), 0.12], [0, 0, 0], [1, 1, 0.5])); }
            l.push(setze(kugel(0.09 + n * 0.03, '#ffae1f', 12), [x, 0.45 + h, 0.18]));
          } else l.push(setze(kugel(0.11, '#8ee05a', 10), [x, 0.45 + h, 0.1], [0, 0, 0], [1, 1.3, 1]));
        });
      },
      '3️⃣'(g, l) {
        buchstabenKlotz(g, l, -0.78, 0.36, 0.2, 0.7, '#ff5f6d', '1', 0.15);
        buchstabenKlotz(g, l, 0.0, 0.36, -0.1, 0.7, '#2e9bff', '2');
        buchstabenKlotz(g, l, 0.78, 0.36, 0.2, 0.7, '#22b05a', '3', -0.15);
        const gross = schild(schrift('3', '#ffffff', '#ff9a1f'), 1.15);
        gross.position.set(0.0, 1.45, -0.1);
        g.add(gross);
        schwebe(gross, 0.14, 1.8);
      },
      '🤔'(g, l) {
        // drei Bälle und ein Würfel: eins passt nicht
        [-0.95, -0.32, 0.95].forEach((x, i) => { l.push(setze(kugel(0.3, '#2e9bff', 16), [x, 0.3, i === 1 ? -0.1 : 0.15])); augen(l, x, 0.36, (i === 1 ? -0.1 : 0.15) + 0.26, 0.07, 0.1); });
        wuerfel(l, 0.32, 0.29, -0.1, 0.55, '#ff9a2e', 0.4);
        augen(l, 0.42, 0.36, 0.22, 0.07, 0.1);
        const q = schild(schrift('?', '#ffffff', '#ff9a2e'), 0.95);
        q.position.set(0.3, 1.25, 0);
        g.add(q);
        schwebe(q, 0.14, 2);
      },
      '🐱'(g, l) {
        // Katze oben auf, vor und neben der Kiste (Raum-Lage)
        l.push(setze(kiste(1.0, 0.8, 0.8, '#d99a52', 0.06), [-0.15, 0.4, -0.1]));
        [0.14, 0.66].forEach((y) => l.push(setze(kiste(1.03, 0.1, 0.83, '#a96c33', 0.02), [-0.15, y, -0.1])));
        const katze = (x, y, z, f) => {
          l.push(setze(kugel(0.24, f, 14), [x, y + 0.24, z], [0, 0, 0], [1, 1, 1.05]));
          l.push(setze(kugel(0.2, f, 14), [x, y + 0.56, z + 0.1]));
          [-1, 1].forEach((s) => l.push(setze(kegel(0.075, 0.15, 6, f), [x + s * 0.12, y + 0.7, z + 0.1], [0, 0, -s * 0.3])));
          augen(l, x, y + 0.58, z + 0.27, 0.052, 0.08);
          l.push(setze(kugel(0.025, '#ff7f9a', 6), [x, y + 0.5, z + 0.3]));
          l.push(rohr([[x, y + 0.14, z - 0.22], [x + 0.22, y + 0.2, z - 0.34], [x + 0.3, y + 0.46, z - 0.28]], 0.045, f, 8, 7));
        };
        katze(-0.15, 0.8, -0.15, '#ffa23c');
        katze(0.78, 0, 0.3, '#8a8fa8');
      },
      '⚖️'(g, l) {
        l.push(setze(zylinder(0.42, 0.52, 0.16, 18, '#c99a3a'), [0, 0, 0]));
        l.push(setze(zylinder(0.07, 0.1, 1.45, 10, '#f2c14a'), [0, 0.15, 0]));
        const balken = new T.Group();
        balken.position.set(0, 1.62, 0);
        const b = [setze(kiste(2.1, 0.1, 0.1, '#f2c14a', 0.04), [0, 0, 0]), setze(kugel(0.13, '#ff5f6d', 12), [0, 0.02, 0])];
        [-1, 1].forEach((s) => {
          [-1, 1].forEach((d) => b.push(rohr([[s * 0.98, 0, 0], [s * 0.98 + d * 0.36, -0.72, 0]], 0.014, '#a87a2a', 2, 4)));
          b.push(setze(zylinder(0.44, 0.3, 0.14, 18, '#e8b23a'), [s * 0.98, -0.85, 0]));
        });
        [[-1.1, -0.6, 0], [-0.86, -0.6, 0.06], [-0.98, -0.38, 0]].forEach(([x, y, z]) => apfel(b, x, y, z, 0.14));
        apfel(b, 0.98, -0.59, 0, 0.15, '#f5b820');
        balken.add(netz(fuege(b), glanz, { schatten: true }));
        g.add(balken);
        balken.rotation.z = 0.12;
        if (!still) api.animiere((dt, t) => { balken.rotation.z = 0.12 + Math.sin(t * 1.3) * 0.05; });
      },
      '🐿️'(g, l) {
        // drei kleine Zuhause: Baumhöhle, Teich, Höhle
        stamm(l, -0.8, -0.1, 1.2, 0.3);
        l.push(setze(kugel(0.17, '#2a1a10', 12), [-0.8, 0.7, 0.19], [0, 0, 0], [1, 1.2, 0.4]));
        krone(l, -0.8, 1.45, -0.1, 0.45);
        l.push(setze(zylinder(0.55, 0.6, 0.1, 20, '#4fc3ff'), [0.25, 0, 0.45]));
        l.push(setze(kugel(0.2, '#ff9a2e', 10), [0.25, 0.13, 0.45], [0, 0, 0], [1.4, 0.5, 0.8]));
        l.push(setze(blob(0.55, 2, 0.14, 4), [0.8, 0.25, -0.3], [0, 0, 0], [1, 0.95, 0.9]));
        faerbe(l[l.length - 1], '#a9a29a');
        l.push(setze(kugel(0.26, '#2a1a10', 14), [0.72, 0.24, 0.16], [0, 0, 0], [1, 1.1, 0.4]));
      },
      '📿'(g, l) {
        const farben = ['#ff4f5e', '#ffd23f', '#3fa9ff'];
        for (let i = 0; i < 9; i++) {
          const a = -1.15 + (i / 8) * 2.3;
          l.push(setze(kugel(0.19, farben[i % 3], 16), [Math.sin(a) * 1.25, 1.55 - Math.cos(a) * 0.75, 0]));
        }
        [-1, 1].forEach((s) => { stamm(l, s * 1.2, 0, 1.3, 0.11); l.push(setze(kugel(0.14, '#ffd34a', 10), [s * 1.2, 1.34, 0])); });
        ['#ff4f5e', '#ffd23f'].forEach((f, i) => l.push(setze(kugel(0.2, f, 16), [-0.25 + i * 0.5, 0.2, 0.6])));
      },
      '🦁'(g, l) {
        for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU; l.push(setze(kugel(0.24, i % 2 ? '#d9822a' : '#c26a1c', 12), [Math.cos(a) * 0.55, 0.92 + Math.sin(a) * 0.55, -0.08])); }
        l.push(setze(kugel(0.56, '#ffc84a', 22), [0, 0.92, 0], [0, 0, 0], [1, 1, 0.75]));
        l.push(setze(kugel(0.24, '#fff0cc', 14), [0, 0.76, 0.36], [0, 0, 0], [1.3, 0.85, 0.7]));
        l.push(setze(kugel(0.085, '#8a3a2a', 10), [0, 0.86, 0.55], [0, 0, 0], [1.3, 0.9, 0.7]));
        augen(l, 0, 1.07, 0.4, 0.1, 0.19);
        [-1, 1].forEach((s) => l.push(setze(kugel(0.15, '#ffc84a', 12), [s * 0.44, 1.38, 0.05], [0, 0, 0], [1, 1, 0.5])));
        l.push(setze(zylinder(0.4, 0.5, 0.3, 16, '#e8a85a'), [0, 0, 0]));
      },
      '👤'(g, l) {
        // Laterne, Figur und ihr Schatten an der Leinwand
        const bild = male(192, 192, (c, w, h) => {
          c.fillStyle = '#fff3c8'; c.fillRect(0, 0, w, h);
          c.fillStyle = '#3a3358';
          c.beginPath(); c.arc(96, 74, 38, 0, TAU); c.fill();
          [-1, 1].forEach((s) => { c.beginPath(); c.moveTo(96 + s * 36, 62); c.lineTo(96 + s * 42, 18); c.lineTo(96 + s * 8, 42); c.fill(); });
          c.beginPath(); c.ellipse(96, 146, 44, 48, 0, 0, TAU); c.fill();
        });
        const t = tafel(bild, 1.35, 1.35);
        t.position.set(-0.2, 1.0, -0.35);
        g.add(t);
        l.push(setze(kiste(1.5, 1.5, 0.08, '#a96c33', 0.03), [-0.2, 1.0, -0.42]));
        [-0.8, 0.4].forEach((x) => stamm(l, x, -0.42, 0.3, 0.09));
        l.push(setze(zylinder(0.16, 0.2, 0.5, 10, '#5b3b22'), [0.95, 0, 0.45]));
        l.push(setze(kugel(0.22, '#ffe58a', 14), [0.95, 0.68, 0.45]));
        l.push(setze(kugel(0.2, '#ff9a3d', 14), [0.3, 0.2, 0.3]), setze(kugel(0.16, '#ff9a3d', 14), [0.3, 0.48, 0.32]));
        augen(l, 0.3, 0.52, 0.44, 0.045, 0.065);
      },
      '👀'(g, l) {
        [-1, 1].forEach((s) => {
          l.push(setze(kugel(0.5, '#dfe6f4', 24), [s * 0.52, 0.95, 0]));
          l.push(setze(kugel(0.27, s < 0 ? '#3f9bff' : '#3f9bff', 18), [s * 0.5, 0.95, 0.34], [0, 0, 0], [1, 1, 0.6]));
          l.push(setze(kugel(0.14, '#1b1b33', 12), [s * 0.49, 0.95, 0.49], [0, 0, 0], [1, 1, 0.5]));
          l.push(setze(kugel(0.06, '#ffffff', 8), [s * 0.49 + 0.09, 1.05, 0.55]));
          l.push(setze(faerbe(flach(new T.TorusGeometry(0.38, 0.055, 6, 16, Math.PI * 0.75)), '#7a4a22'), [s * 0.52, 1.28, 0.3], [0, 0, Math.PI * 0.125]));
        });
        l.push(setze(zylinder(0.14, 0.3, 0.45, 12, '#e8a85a'), [0, 0, 0]));
        ['#ff5fa8', '#ffd23f', '#4fc75a'].forEach((f, i) => l.push(setze(kugel(0.14, f, 10), [-0.55 + i * 0.55, 0.14, 0.7])));
      },
      '🅰️'(g, l, info) {
        const wahl = info.level >= 4 ? ['E', 'I', 'O'] : info.level >= 3 ? ['A', window.LT.schrift.nurGross() ? 'E' : 'a', 'B'] : ['M', 'A', 'O'];
        buchstabenKlotz(g, l, -0.5, 0.37, 0.15, 0.72, '#ff5fa8', wahl[0], 0.2);
        buchstabenKlotz(g, l, 0.42, 0.37, 0.05, 0.72, '#2e9bff', wahl[2], -0.25);
        buchstabenKlotz(g, l, -0.05, 1.1, 0.0, 0.7, '#22b05a', wahl[1], 0.05);
      },
      '📏'(g, l) {
        [[-0.75, 0.5, '#ff5f6d'], [-0.2, 0.9, '#ffb31f'], [0.35, 1.3, '#22b05a'], [0.9, 1.7, '#2e9bff']].forEach(([x, h, f]) => {
          l.push(setze(zylinder(0.22, 0.24, h, 14, f), [x, 0, 0]));
          l.push(setze(kugel(0.22, f, 14), [x, h, 0], [0, 0, 0], [1, 0.6, 1]));
          augen(l, x, h - 0.16, 0.2, 0.06, 0.08);
        });
        l.push(setze(kiste(2.3, 0.14, 0.3, '#ffd86a', 0.03), [0.05, 0.08, 0.55]));
        for (let i = 0; i < 12; i++) l.push(setze(kiste(0.025, 0.02, i % 2 ? 0.1 : 0.17, '#7a5a22', 0), [-0.95 + i * 0.18, 0.16, 0.62]));
      },
      '🐘'(g, l) {
        const elefant = (x, z, k) => {
          const F = '#9fb4d8';
          const t = [setze(kugel(0.5, F, 20), [0, 0.62, -0.1], [0, 0, 0], [1, 0.95, 1.1]), setze(kugel(0.36, F, 18), [0, 0.98, 0.36])];
          [-1, 1].forEach((s) => { t.push(setze(kugel(0.3, F, 14), [s * 0.42, 1.02, 0.26], [0, s * 0.35, 0], [1, 1.1, 0.25])); t.push(setze(kugel(0.21, '#ffc2cf', 12), [s * 0.42, 1.02, 0.32], [0, s * 0.35, 0], [1, 1.1, 0.2])); });
          t.push(rohr([[0, 0.92, 0.66], [0, 0.6, 0.82], [0, 0.45, 0.92], [0, 0.55, 1.05]], (u) => 0.13 - 0.07 * u, F, 12, 9));
          [[-0.25, 0.2], [0.25, 0.2], [-0.25, -0.35], [0.25, -0.35]].forEach(([bx, bz]) => t.push(setze(zylinder(0.13, 0.14, 0.34, 10, F), [bx, 0, bz])));
          augen(t, 0, 1.08, 0.66, 0.08, 0.15);
          l.push(setze(fuege(t), [x, 0, z], [0, 0, 0], k));
        };
        elefant(-0.42, -0.1, 1.15);
        elefant(0.82, 0.35, 0.5);
      },
      '🙈'(g, l) {
        // drei Dinge auf dem Tisch, eines unter dem Tuch
        l.push(setze(kiste(2.2, 0.14, 0.9, '#c98a4c', 0.04), [0, 0.55, 0]));
        [-0.95, 0.95].forEach((x) => [-0.3, 0.3].forEach((z) => stamm(l, x, z, 0.55, 0.08)));
        apfel(l, -0.7, 0.83, 0, 0.2);
        l.push(setze(kugel(0.22, '#3fa9ff', 16), [0.75, 0.84, 0]));
        l.push(setze(kegel(0.34, 0.62, 18, '#e8453c'), [0.02, 0.6, 0]));
        l.push(setze(faerbe(flach(new T.TorusGeometry(0.28, 0.05, 6, 20).rotateX(Math.PI / 2)), '#ffd23f'), [0.02, 0.72, 0]));
        const q = schild(schrift('?', '#ffffff', '#e8453c'), 0.85);
        q.position.set(0, 1.65, 0);
        g.add(q);
        schwebe(q, 0.14, 2);
      },
      '🌦️'(g, l) {
        l.push(setze(kugel(0.36, '#ffd23f', 20), [0.55, 1.6, -0.35]));
        for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; l.push(setze(kegel(0.07, 0.24, 6, '#ffb31f'), [0.55 + Math.cos(a) * 0.52, 1.6 + Math.sin(a) * 0.52, -0.35], [0, 0, a - Math.PI / 2])); }
        [[0, 0, 0.4], [-0.38, -0.08, 0.3], [0.38, -0.1, 0.29], [0.12, 0.18, 0.3]].forEach(([x, y, r]) => l.push(setze(kugel(r, '#f4faff', 18), [-0.3 + x, 1.4 + y, 0])));
        augen(l, -0.3, 1.4, 0.37, 0.07, 0.13);
        const tropfen = [];
        [-0.62, -0.3, 0.02].forEach((x, i) => {
          const t = netz(fuege([setze(kugel(0.085, '#3fa9ff', 10), [0, 0, 0]), setze(kegel(0.075, 0.16, 10, '#3fa9ff'), [0, 0.03, 0])]), hell);
          t.position.set(x, 0.8, 0.05);
          g.add(t);
          tropfen.push({ t, i });
        });
        if (!still) api.animiere((dt, t) => tropfen.forEach((d) => { d.t.position.y = 0.95 - ((t * 0.8 + d.i * 0.33) % 1) * 0.8; }));
        l.push(setze(zylinder(0.5, 0.58, 0.08, 20, '#4fc3ff'), [-0.3, 0, 0.1]));
      },
      '🚂'(g, l, info) {
        const lok = [];
        lok.push(setze(zylinder(0.3, 0.3, 0.72, 16, '#e8453c').translate(0, -0.36, 0), [0.62, 0.58, 0], [0, 0, Math.PI / 2]));
        lok.push(setze(kiste(0.46, 0.66, 0.62, '#2e9bff', 0.07), [0.1, 0.62, 0]));
        lok.push(setze(kiste(0.54, 0.1, 0.72, '#ffd23f', 0.04), [0.1, 1.0, 0]));
        lok.push(setze(zylinder(0.11, 0.09, 0.34, 10, '#3a3a52'), [0.78, 0.8, 0]));
        lok.push(setze(kugel(0.3, '#ffd23f', 16), [0.99, 0.58, 0], [0, 0, 0], [0.35, 1, 1]));
        augen(lok, 0.62, 0.66, 0.3, 0.075, 0.12);
        [-1.02, -0.42].forEach((x, i) => {
          lok.push(setze(kiste(0.5, 0.36, 0.56, i ? '#22b05a' : '#8b5cf6', 0.06), [x, 0.46, 0]));
          apfel(lok, x, 0.76, 0, 0.14, i ? '#e8303a' : '#f5b820');
        });
        [-1.02, -0.42, 0.14, 0.72].forEach((x) => [-0.3, 0.3].forEach((z) => lok.push(setze(zylinder(0.15, 0.15, 0.08, 14, '#3a3a52').translate(0, -0.04, 0), [x, 0.19, z], [Math.PI / 2, 0, 0]))));
        [-0.24, 0.24].forEach((z) => lok.push(setze(kiste(2.6, 0.05, 0.07, '#8a8fa8', 0.01), [-0.1, 0.03, z])));
        l.push(...lok);
        [0, 1, 2].forEach((i) => { const d = netz(faerbe(blob(0.14, 1, 0.2, i), '#ffffff'), glanz); d.position.set(0.78, 1.25 + i * 0.25, 0); d.scale.setScalar(1 - i * 0.18); g.add(d); schwebe(d, 0.1, 2.4, i); });
        if (info.level > 1) { const z = schild(schrift('1 2 3', '#ffffff', '#2e9bff'), 1.1); z.position.set(-0.5, 1.5, 0); g.add(z); }
      },
      '🫀'(g, l) {
        const h = new T.Group();
        const t = [];
        [-1, 1].forEach((s) => t.push(setze(kugel(0.42, '#ff4f6d', 22), [s * 0.28, 0.2, 0])));
        t.push(setze(kegel(0.62, 0.78, 24, '#ff4f6d'), [0, 0.06, 0], [Math.PI, 0, 0], [1, 1, 0.68]));
        augen(t, 0, 0.2, 0.42, 0.09, 0.2);
        t.push(setze(faerbe(flach(new T.TorusGeometry(0.13, 0.028, 6, 14, Math.PI)), '#7a1f30'), [0, 0.0, 0.43], [0, 0, Math.PI]));
        h.add(netz(fuege(t), hell, { schatten: true }));
        h.position.set(0, 0.95, 0);
        g.add(h);
        if (!still) api.animiere((dt, tt) => { const p = Math.max(0, Math.sin(tt * 5.5)) * Math.max(0, Math.sin(tt * 2.75)); h.scale.setScalar(1 + p * 0.12); });
        l.push(setze(zylinder(0.4, 0.55, 0.2, 18, '#ffd0d8'), [0, 0, 0]));
      },
      '🥚'(g, l) {
        // erst das Ei, dann das Küken, dann die Henne
        [-0.85, 0, 0.85].forEach((x, i) => l.push(setze(zylinder(0.36, 0.4, 0.14 + i * 0.12, 16, ['#ff8a5c', '#ffd23f', '#4fc75a'][i]), [x, 0, 0])));
        l.push(setze(kugel(0.24, '#fff7e8', 18), [-0.85, 0.45, 0], [0, 0, 0], [1, 1.3, 1]));
        l.push(setze(kugel(0.21, '#ffd93b', 16), [0, 0.47, 0]), setze(kugel(0.16, '#ffe36a', 16), [0, 0.73, 0.05]), setze(kegel(0.055, 0.1, 8, '#ff9a1f'), [0, 0.7, 0.21], [Math.PI / 2, 0, 0]));
        augen(l, 0, 0.77, 0.18, 0.045, 0.065);
        l.push(setze(kugel(0.3, '#fffaf0', 18), [0.85, 0.68, -0.04]), setze(kugel(0.2, '#fffaf0', 16), [0.85, 1.05, 0.08]), setze(kegel(0.065, 0.12, 8, '#ff9a1f'), [0.85, 1.02, 0.28], [Math.PI / 2, 0, 0]));
        [0, 1, 2].forEach((i) => l.push(setze(kugel(0.065, '#e8453c', 8), [0.85, 1.25 - Math.abs(i - 1) * 0.02, -0.02 + i * 0.09])));
        augen(l, 0.85, 1.09, 0.24, 0.05, 0.08);
      },
      '🎹'(g, l) {
        ['#ff4f5e', '#ff9a2e', '#ffd93b', '#4fc75a', '#3fa9ff', '#8b5cf6'].forEach((f, i) => l.push(setze(kiste(0.3, 0.13, 1.25 - i * 0.12, f, 0.05), [-0.9 + i * 0.36, 0.62, 0])));
        [-0.36, 0.36].forEach((z) => l.push(setze(kiste(2.25, 0.12, 0.12, '#a96c33', 0.04), [0, 0.5, z], [0, z > 0 ? 0.13 : -0.13, 0])));
        [-0.9, 0.9].forEach((x) => stamm(l, x, 0, 0.5, 0.1));
        [-1, 1].forEach((s, i) => {
          const k = netz(fuege([zylinder(0.035, 0.035, 0.75, 8, '#e8cfa0'), setze(kugel(0.14, i ? '#2e9bff' : '#ff5f6d', 14), [0, 0.75, 0])]), glanz);
          k.position.set(s * 0.7, 0.75, 0.35);
          g.add(k);
          if (!still) api.animiere((dt, t) => { k.rotation.z = s * (0.5 + Math.max(0, Math.sin(t * 5 + i * Math.PI)) * 0.7); });
          else k.rotation.z = s * 0.7;
        });
        const n = schild(schrift('♫', '#ffffff', '#8b5cf6'), 0.8);
        n.position.set(0, 1.6, 0);
        g.add(n);
        schwebe(n, 0.18, 3);
      },
      '🦕'(g, l) {
        const F = '#5fc48a';
        l.push(setze(kugel(0.55, F, 22), [-0.15, 0.62, -0.1], [0, 0, 0], [1.25, 0.9, 0.95]));
        l.push(rohr([[0.35, 0.75, 0], [0.75, 1.1, 0.08], [0.72, 1.55, 0.14], [0.78, 1.78, 0.2]], (u) => 0.26 - 0.12 * u, F, 14, 10));
        l.push(setze(kugel(0.26, F, 16), [0.82, 1.85, 0.26], [0, 0, 0], [1.05, 0.9, 1.1]));
        augen(l, 0.82, 1.91, 0.5, 0.07, 0.1);
        l.push(rohr([[-0.7, 0.6, -0.1], [-1.15, 0.4, 0.05], [-1.3, 0.2, 0.4]], (u) => 0.24 - 0.2 * u, F, 12, 9));
        [[-0.5, 0.25], [0.2, 0.25], [-0.5, -0.4], [0.2, -0.4]].forEach(([x, z]) => l.push(setze(zylinder(0.14, 0.16, 0.45, 10, F), [x, 0, z])));
        [[-0.5, 1.07], [-0.2, 1.12], [0.1, 1.07]].forEach(([x, y]) => l.push(setze(kegel(0.11, 0.22, 8, '#ffb31f'), [x, y - 0.06, -0.1])));
        l.push(setze(kugel(0.2, '#fff3d6', 14), [0.7, 0.24, 0.6], [0, 0, 0.3], [1, 1.3, 1]));
      },
      '🏠'(g, l, info) {
        // Zahlenhaus: unten zwei Zimmer, oben die Zahl
        l.push(setze(kiste(1.5, 1.25, 0.7, '#ffe6b8', 0.05), [0, 0.64, 0]));
        l.push(setze(faerbe(flach(new T.ConeGeometry(1.25, 0.8, 4)), '#e8453c'), [0, 1.66, 0], [0, Math.PI / 4, 0], [1, 1, 0.55]));
        [[-0.37, 0.42], [0.37, 0.42]].forEach(([x, y]) => l.push(setze(kiste(0.6, 0.7, 0.05, '#7ec8ff', 0.03), [x, y, 0.36])));
        const ziel = info.level >= 3 ? '10' : info.level === 2 ? '7' : '5';
        const z = schild(schrift(ziel, '#ffffff', '#e8453c'), 0.72);
        z.position.set(0, 1.18, 0.47);
        g.add(z);
        [-0.5, -0.24].forEach((x) => apfel(l, x, 0.42, 0.45, 0.11));
        [0.2, 0.37, 0.54].forEach((x, i) => apfel(l, x, i === 1 ? 0.55 : 0.34, 0.45, 0.09, '#f5b820'));
      },
      '⭐'(g, l) {
        const stern = (r, t, f) => {
          const s = new T.Shape();
          for (let i = 0; i <= 10; i++) { const a = (i / 10) * TAU + Math.PI / 2, q = i % 2 ? r * 0.48 : r; if (i) s.lineTo(Math.cos(a) * q, Math.sin(a) * q); else s.moveTo(Math.cos(a) * q, Math.sin(a) * q); }
          return faerbe(flach(new T.ExtrudeGeometry(s, { depth: t, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 2 })), f);
        };
        const g1 = netz(fuege([stern(0.72, 0.16, '#ffc93c')]), stoff({ rand: 0.6, leuchten: 0.35, leuchtFarbe: '#ffae1f' }), { schatten: true });
        g1.position.set(0, 1.15, -0.1);
        g.add(g1);
        if (!still) api.animiere((dt, t) => { g1.rotation.y = Math.sin(t * 1.1) * 0.5; });
        const p = [[-0.95, 0.3], [-0.55, 0.75], [-0.1, 0.35], [0.4, 0.62], [0.95, 0.28]];
        p.forEach(([x, y], i) => {
          l.push(setze(kugel(0.1, '#3f7dff', 10), [x, y, 0.55]));
          if (i < p.length - 2) l.push(rohr([[x, y, 0.55], [p[i + 1][0], p[i + 1][1], 0.55]], 0.03, '#ff5f7e', 2, 5));
        });
        l.push(setze(zylinder(0.25, 0.35, 0.16, 12, '#e8cfa0'), [0, 0, 0]));
      },
      '🍂'(g, l) {
        // ein Baum, vier Jahreszeiten
        stamm(l, 0, -0.2, 0.95, 0.22);
        krone(l, -0.45, 1.42, -0.15, 0.48, '#4a9a3a', '#b8ea6a');
        krone(l, 0.45, 1.42, -0.15, 0.48, '#c95a14', '#ffc23c');
        krone(l, 0.0, 1.88, -0.25, 0.48, '#e86a9a', '#ffd0e4');
        krone(l, 0.0, 1.22, 0.08, 0.42, '#b8d8f0', '#ffffff');
        [['#ffb13b', -0.9, 0.5], ['#ff7a3d', -0.55, 0.75], ['#ffd84a', 0.7, 0.55], ['#e8552c', 0.98, 0.25], ['#ffb13b', 0.3, 0.75]].forEach(([f, x, z], i) => l.push(setze(kugel(0.16, f, 8), [x, 0.04, z], [0.2, i, 0.2], [1, 0.25, 0.65])));
      },
      '🤖'(g, l) {
        l.push(setze(kiste(0.85, 0.75, 0.55, '#c8d4ee', 0.18), [0, 0.72, 0]));
        l.push(setze(kiste(0.72, 0.52, 0.5, '#ffffff', 0.18), [0, 1.43, 0]));
        l.push(setze(kiste(0.56, 0.34, 0.06, '#1c2748', 0.12), [0, 1.43, 0.25]));
        [-1, 1].forEach((s) => {
          l.push(setze(kugel(0.07, '#8ff4ff', 12), [s * 0.13, 1.46, 0.3], [0, 0, 0], [1, 1.2, 0.4]));
          l.push(setze(zylinder(0.12, 0.12, 0.35, 10, '#8fa3c8'), [s * 0.22, 0, 0]));
          l.push(rohr([[s * 0.42, 0.95, 0], [s * 0.72, 0.8, 0.1], [s * 0.68, 1.15, 0.2]], 0.08, '#8fa3c8', 8, 8));
          l.push(setze(kugel(0.12, '#ffb13b', 10), [s * 0.68, 1.18, 0.2]));
        });
        l.push(setze(zylinder(0.025, 0.025, 0.25, 6, '#8fa3c8'), [0, 1.66, 0]), setze(kugel(0.09, '#ff5f6d', 10), [0, 1.95, 0]));
        ['#ff5f6d', '#ffd23f', '#4be38a'].forEach((f, i) => l.push(setze(kugel(0.065, f, 8), [-0.18 + i * 0.18, 0.72, 0.3])));
      },
      '🥦'(g, l) {
        korb(l, 0, 0, 0.85);
        l.push(setze(zylinder(0.13, 0.17, 0.5, 8, '#9ad85a'), [-0.3, 0.45, -0.1]));
        [[0, 0, 0.26], [-0.2, -0.08, 0.18], [0.2, -0.06, 0.18], [0.05, 0.14, 0.18]].forEach(([x, y, r]) => l.push(setze(faerbe(blob(r, 1, 0.3, x * 9), '#2f9a3a'), [-0.3 + x, 1.1 + y, -0.1])));
        apfel(l, 0.35, 0.85, 0.2, 0.25);
        l.push(setze(kegel(0.14, 0.7, 10, '#ff9a2e'), [0.3, 1.1, -0.25], [Math.PI, 0, -0.6]));
        [-1, 0, 1].forEach((i) => l.push(setze(kugel(0.06, '#4fbf3a', 8), [0.55 + i * 0.07, 1.42, -0.25], [0, 0, i * 0.4], [0.6, 2, 0.6])));
        l.push(rohr([[-0.65, 0.65, 0.4], [-0.35, 0.82, 0.55], [0.0, 0.75, 0.6]], (u) => 0.11 * Math.sin(Math.PI * (u * 0.8 + 0.1)), '#ffd93b', 12, 9));
      },
      '🧩'(g, l) {
        const teil = (x, y, f, a) => {
          const t = [kiste(0.62, 0.62, 0.18, f, 0.05), setze(zylinder(0.14, 0.14, 0.18, 14, f).translate(0, -0.09, 0), [0.36, 0, 0], [Math.PI / 2, 0, 0]), setze(zylinder(0.14, 0.14, 0.18, 14, f).translate(0, -0.09, 0), [0, 0.36, 0], [Math.PI / 2, 0, 0])];
          l.push(setze(fuege(t), [x, y, 0], [0, 0, a]));
        };
        teil(-0.55, 0.4, '#ff5f6d', 0);
        teil(0.18, 0.4, '#3fa9ff', 0);
        teil(-0.55, 1.13, '#ffd23f', 0);
        teil(0.55, 1.45, '#4fc75a', -0.45);
      },
      '🧺'(g, l) {
        korb(l, -0.7, 0, 0.46);
        korb(l, 0.7, 0, 0.46);
        apfel(l, -0.82, 0.45, 0.05, 0.18);
        apfel(l, -0.55, 0.47, -0.05, 0.18, '#f5b820');
        l.push(setze(kugel(0.22, '#3fa9ff', 14), [0.62, 0.48, 0]), setze(kiste(0.3, 0.3, 0.3, '#8b5cf6', 0.05), [0.88, 0.48, 0.05], [0, 0.5, 0]));
        apfel(l, 0, 0.18, 0.6, 0.2, '#e8303a');
      },
      '✂️'(g, l) {
        // Schere über einem Satzstreifen: drei Satzglieder, dazwischen Schnitte
        l.push(setze(kiste(2.5, 0.12, 0.9, '#8a5a32', 0.04), [0, 0.06, 0.2]));
        [[-0.83, 0.62, '#3fa9ff'], [0, 0.72, '#ff7a90'], [0.85, 0.66, '#4fc75a']].forEach(([x, b, f], i) => {
          l.push(setze(kiste(b, 0.16, 0.56, '#fff8e8', 0.03), [x, 0.2, 0.25], [0, i === 1 ? 0.05 : -0.03, 0]));
          l.push(setze(kiste(b * 0.72, 0.03, 0.12, f, 0.01), [x, 0.295, 0.25], [0, i === 1 ? 0.05 : -0.03, 0]));
        });
        const schere = [];
        [-1, 1].forEach((s) => {
          schere.push(setze(kegel(0.13, 0.95, 4, '#dfe6f2'), [0, 0, s * 0.03], [0, 0, Math.PI + s * 0.24], [1, 1, 0.4]));
          schere.push(setze(faerbe(flach(new T.TorusGeometry(0.25, 0.085, 8, 22)), s > 0 ? '#e8453c' : '#c92a5a'), [s * 0.3, 0.68, s * 0.03]));
          schere.push(rohr([[0, 0, s * 0.03], [s * 0.2, 0.45, s * 0.03]], 0.08, s > 0 ? '#e8453c' : '#c92a5a', 4, 8));
        });
        schere.push(setze(kugel(0.1, '#ffd23f', 10), [0, 0, 0.07], [0, 0, 0], [1, 1, 0.6]));
        const m = netz(fuege(schere), glanz, { schatten: true });
        m.position.set(-0.42, 1.28, 0.25);
        m.rotation.z = 0.1;
        g.add(m);
        schwebe(m, 0.07, 1.8);
      },
      '✒️'(g, l) {
        // Tintenfass mit Schreibfeder, daneben ein Blatt; darüber die Zeichen, um die es geht
        l.push(setze(kiste(1.5, 0.06, 1.05, '#fff8e8', 0.02), [0.35, 0.05, 0.25], [0, -0.18, 0]));
        for (let i = 0; i < 3; i++) l.push(setze(kiste(0.95 - i * 0.18, 0.02, 0.06, '#7b88b8', 0), [0.42 - i * 0.09, 0.09, 0.08 + i * 0.22], [0, -0.18, 0]));
        l.push(setze(zylinder(0.4, 0.46, 0.42, 18, '#2f3a78'), [-0.62, 0, -0.1]));
        l.push(setze(zylinder(0.24, 0.32, 0.16, 18, '#46539c'), [-0.62, 0.42, -0.1]));
        l.push(setze(zylinder(0.27, 0.27, 0.07, 18, '#ffd23f'), [-0.62, 0.57, -0.1]));
        l.push(rohr([[-0.62, 0.35, -0.1], [-0.42, 1.15, -0.1], [-0.02, 2.0, -0.1]], 0.035, '#fff8e8', 10, 6));
        for (let i = 0; i < 7; i++) { // Federfahne: schmale Blättchen entlang des Kiels
          const u = i / 6, x = -0.44 + u * 0.4, y = 1.1 + u * 0.82, w = 0.2 + Math.sin(u * Math.PI) * 0.2;
          [-1, 1].forEach((s) => l.push(setze(kugel(w, i % 2 ? '#e8527c' : '#f0769a', 10), [x + s * w * 0.55, y - s * 0.05, -0.1], [0, 0, 0.35 + s * 0.45], [1, 0.42, 0.16])));
        }
        [['!', 0.62, 1.35, 0.7, '#2e7fd8'], ['?', 1.02, 0.78, 0.75, '#22a05a']].forEach(([c, x, y, k, f], i) => {
          const s = schild(schrift(c, '#ffffff', f), k);
          s.position.set(x, y, 0.3);
          g.add(s);
          schwebe(s, 0.08, 1.7, i * 1.9);
        });
      },
      '📇'(g, l) {
        // Karteikasten mit Vokabelkarten: Registerreiter, zwei Karten fliegen heraus
        const HOLZ = '#b9793f', HOLZ2 = '#8a5426';
        l.push(setze(kiste(1.75, 0.1, 1.25, HOLZ2, 0.03), [0, 0.05, 0]));
        [-0.58, 0.58].forEach((z) => l.push(setze(kiste(1.75, z > 0 ? 0.62 : 0.86, 0.1, HOLZ, 0.04), [0, z > 0 ? 0.36 : 0.48, z])));
        [-0.83, 0.83].forEach((x) => l.push(setze(kiste(0.1, 0.62, 1.2, HOLZ, 0.04), [x, 0.36, 0])));
        l.push(setze(kiste(0.66, 0.3, 0.04, '#fff8e8', 0.02), [0, 0.38, 0.64]), setze(kiste(0.76, 0.4, 0.03, '#ffd23f', 0.02), [0, 0.38, 0.625]));
        ['#e8453c', '#ff9a1f', '#3fbf4a', '#2e9be8', '#8b5cf6'].forEach((f, i) => {
          const z = 0.36 - i * 0.18, y = 0.62 + i * 0.05;
          l.push(setze(kiste(1.5, 0.72, 0.035, i % 2 ? '#fff8e8' : '#fdeecb', 0.02), [0, y, z], [-0.12, 0, 0]));
          l.push(setze(kiste(0.27, 0.16, 0.045, f, 0.02), [-0.6 + i * 0.3, y + 0.42, z - 0.05], [-0.12, 0, 0]));
        });
        const schildchen = wort('ABC', '#2b7a3d');
        schildchen.scale.set(0.78, 0.78, 1);
        schildchen.position.set(0, 0.38, 0.67);
        g.add(schildchen);
        [['cat', -0.5, 1.62, 0.15, 0.16, '#e8453c'], ['tree', 0.5, 1.8, 0.02, -0.14, '#2e7fd8']].forEach(([text, x, y, z, dreh, f], i) => {
          const karte = new T.Group();
          karte.add(netz(fuege([kiste(0.92, 0.6, 0.05, '#ffffff', 0.06), setze(kiste(0.92, 0.1, 0.06, f, 0.02), [0, 0.25, 0])]), hell, { schatten: true }));
          const t = wort(text, '#2a2a46');
          t.position.set(0, -0.05, 0.04);
          karte.add(t);
          karte.position.set(x, y, z);
          karte.rotation.z = dreh;
          g.add(karte);
          schwebe(karte, 0.07, 1.6, i * 2.2);
        });
      },
      '🔧'(g, l) {
        // Werkbank: Satz aus Bausteinen („She is here.“), dahinter ein großer Schraubenschlüssel und Zahnräder
        l.push(setze(kiste(2.3, 0.14, 1.15, '#c98a4c', 0.04), [0, 0.5, 0]));
        [-0.95, 0.95].forEach((x) => [-0.4, 0.4].forEach((z) => l.push(setze(kiste(0.16, 0.46, 0.16, '#8a5a32', 0.03), [x, 0.22, z]))));
        l.push(setze(kiste(1.9, 0.08, 0.1, '#8a5a32', 0.02), [0, 0.2, 0.4]));
        [['She', -0.72, '#2e7fd8'], ['is', 0, '#e8453c'], ['here.', 0.72, '#22a05a']].forEach(([text, x, f], i) => {
          l.push(setze(kiste(0.68, 0.42, 0.34, f, 0.07), [x, 0.79, 0.3], [0, 0, i === 1 ? 0 : (i - 1) * 0.02]));
          [-0.16, 0.16].forEach((d) => l.push(setze(zylinder(0.075, 0.075, 0.08, 10, f), [x + d, 1.0, 0.3])));
          const t = wort(text, '#ffffff');
          t.scale.set(0.84, 0.84, 1);
          t.position.set(x, 0.79, 0.485);
          g.add(t);
        });
        const zahnrad = (r, n, f) => {
          const z = [setze(faerbe(flach(new T.TorusGeometry(r * 0.72, r * 0.2, 6, 22)), f), [0, 0, 0]), setze(kugel(r * 0.2, '#fff6df', 10), [0, 0, 0.02], [0, 0, 0], [1, 1, 0.6])];
          for (let i = 0; i < n; i++) { const a = (i / n) * TAU; z.push(setze(kiste(r * 0.3, r * 0.28, 0.16, f, 0.03), [Math.cos(a) * r, Math.sin(a) * r, 0], [0, 0, a])); }
          for (let i = 0; i < 3; i++) z.push(setze(kiste(r * 1.4, r * 0.16, 0.08, f, 0.01), [0, 0, 0], [0, 0, (i / 3) * Math.PI]));
          return netz(fuege(z), glanz, { schatten: true });
        };
        [[-0.78, 1.55, 0.42, 10, '#ffc21f', 1], [-0.28, 1.98, 0.27, 7, '#ff8a3a', -1.5]].forEach(([x, y, r, n, f, takt]) => {
          const z = zahnrad(r, n, f);
          z.position.set(x, y, -0.32);
          g.add(z);
          if (!still) api.animiere((dt, t) => { if (z.parent && z.parent.visible) z.rotation.z = t * 0.35 * takt; });
        });
        // Schraubenschlüssel: Griff, oben Ring, unten offenes Maul
        const S = '#cfd8e6', sx = 0.62, dreh = -0.32;
        const teile = [kiste(0.2, 1.15, 0.12, S, 0.05), setze(kiste(0.08, 0.8, 0.14, '#9aa8bd', 0.03), [0, 0, 0]), setze(faerbe(flach(new T.TorusGeometry(0.2, 0.085, 8, 20)), S), [0, -0.68, 0])];
        teile.push(setze(faerbe(flach(new T.TorusGeometry(0.24, 0.1, 8, 20, Math.PI * 1.42)), S), [0, 0.78, 0], [0, 0, Math.PI * 0.79]));
        teile.forEach((t) => l.push(setze(t, [sx, 1.42, -0.3], [0, 0, dreh])));
      },
      '🕰️'(g, l) {
        // Zeitmaschine: Kaminuhr mit rundem Bogen, Pendel im Glas, zwei Kristalle; das Zifferblatt hat drei Farben (vorbei, jetzt, immer)
        const HOLZ = '#9c5a2e', HOLZ2 = '#6f3d1c', G = '#ffd23f';
        l.push(setze(kiste(2.05, 0.2, 0.95, HOLZ2, 0.05), [0, 0.1, 0]), setze(kiste(1.8, 0.12, 0.8, HOLZ, 0.04), [0, 0.26, 0]));
        l.push(setze(kiste(1.36, 1.15, 0.6, HOLZ, 0.05), [0, 0.88, 0]), setze(zylinder(0.68, 0.68, 0.6, 30, HOLZ).translate(0, -0.3, 0), [0, 1.42, 0], [Math.PI / 2, 0, 0]));
        [-1, 1].forEach((s) => {
          l.push(setze(zylinder(0.09, 0.1, 0.98, 12, G), [s * 0.8, 0.32, 0.18]), setze(kiste(0.28, 0.1, 0.42, HOLZ2, 0.03), [s * 0.8, 1.33, 0.1]), setze(kugel(0.12, G, 12), [s * 0.8, 1.48, 0.14]));
        });
        l.push(setze(kiste(0.92, 0.5, 0.04, '#3a2416', 0.02), [0, 0.6, 0.31]), setze(faerbe(flach(new T.TorusGeometry(0.52, 0.06, 8, 34)), G), [0, 1.42, 0.32]));
        l.push(setze(kugel(0.12, '#ff5fa8', 12), [0, 2.16, 0]), setze(zylinder(0.05, 0.12, 0.1, 10, G), [0, 2.02, 0]));
        const blatt = male(256, 256, (c) => {
          [['#ffb86b', 0.5, 1.1667], ['#7fd48a', -0.1667, 0.5], ['#8cc4ff', 1.1667, 1.8333]].forEach(([f, a, b]) => { c.fillStyle = f; c.beginPath(); c.moveTo(128, 128); c.arc(128, 128, 126, a * Math.PI, b * Math.PI); c.fill(); });
          c.fillStyle = '#fffdf6'; c.beginPath(); c.arc(128, 128, 92, 0, TAU); c.fill();
          c.fillStyle = '#2a2a46'; c.font = `700 32px ${W.font || 'sans-serif'}`; c.textAlign = 'center'; c.textBaseline = 'middle';
          ['12', '3', '6', '9'].forEach((t, i) => { const a = (i / 4) * TAU; c.fillText(t, 128 + Math.sin(a) * 70, 130 - Math.cos(a) * 70); });
          c.beginPath(); c.arc(128, 128, 9, 0, TAU); c.fill();
        });
        const z = new T.Mesh(new T.CircleGeometry(0.5, 34), new T.MeshBasicMaterial({ map: blatt, color: '#f4f4f4' }));
        z.position.set(0, 1.42, 0.325);
        g.add(z);
        // Zeiger laufen rückwärts: eine Zeitmaschine
        [[0.34, 0.05, '#2e5fc0', -0.55, 1.1], [0.23, 0.07, '#d9262f', -0.08, 2.5]].forEach(([lang, dick, f, tempo, start], i) => {
          const zeiger = netz(setze(kiste(dick, lang, 0.02, f, 0.01), [0, lang / 2 - 0.03, 0]), glanz, {});
          zeiger.position.set(0, 1.42, 0.35 + i * 0.015);
          zeiger.rotation.z = -start;
          g.add(zeiger);
          if (!still) api.animiere((dt, t) => { if (zeiger.parent && zeiger.parent.visible) zeiger.rotation.z = -start - t * tempo; });
        });
        const pendel = netz(fuege([setze(kiste(0.03, 0.3, 0.02, G, 0), [0, -0.15, 0]), setze(kugel(0.1, G, 12), [0, -0.33, 0], [0, 0, 0], [1, 1, 0.4])]), glanz, {});
        pendel.position.set(0, 0.84, 0.35);
        g.add(pendel);
        if (!still) api.animiere((dt, t) => { if (pendel.parent && pendel.parent.visible) pendel.rotation.z = Math.sin(t * 2.4) * 0.5; });
      },
      '🚦'(g, l) {
        l.push(setze(zylinder(0.09, 0.11, 0.9, 10, '#5a6078'), [-0.45, 0, -0.1]));
        l.push(setze(kiste(0.55, 1.25, 0.4, '#2e3450', 0.14), [-0.45, 1.4, -0.1]));
        [['#ff4f5e', 1.8], ['#ffd23f', 1.4], ['#4be35a', 1.0]].forEach(([f, y], i) => {
          const birne = netz(setze(kugel(0.16, f, 14), [0, 0, 0], [0, 0, 0], [1, 1, 0.6]), stoff({ leuchten: 0.7, leuchtFarbe: f }));
          birne.position.set(-0.45, y, 0.12);
          g.add(birne);
          if (!still) api.animiere((dt, t) => { birne.scale.setScalar(Math.floor(t / 1.4) % 3 === i ? 1.18 : 0.82); });
        });
        for (let i = 0; i < 4; i++) l.push(setze(kiste(0.22, 0.04, 0.95, '#ffffff', 0.01), [0.15 + i * 0.34, 0.03, 0.2]));
        l.push(setze(kiste(1.5, 0.03, 1.1, '#5a6078', 0.01), [0.66, 0.0, 0.2]));
      },
      '➕'(g, l) {
        wuerfel(l, -0.95, 0.24, 0.2, 0.46, '#ff5f6d');
        wuerfel(l, -0.45, 0.24, 0.2, 0.46, '#ff5f6d');
        wuerfel(l, 0.72, 0.24, 0.2, 0.46, '#3fa9ff');
        const p = [kiste(0.62, 0.18, 0.18, '#ffc21f', 0.06), kiste(0.18, 0.62, 0.18, '#ffc21f', 0.06)];
        l.push(setze(fuege(p), [0.12, 0.45, 0.2]));
        const z = schild(schrift(info3(2, 1), '#ffffff', '#22a05a'), 1.25);
        z.position.set(-0.05, 1.35, 0);
        g.add(z);
        schwebe(z, 0.12, 1.8);
      },
      '🪐'(g, l) {
        const p = new T.Group();
        p.position.set(0, 1.15, 0);
        p.add(netz(faerbe(kugel(0.56, '#fff', 28), (x, y) => (Math.sin(y * 16) > 0.2 ? '#ffb05a' : '#f27a3a')), hell, { schatten: true }));
        const r = netz(setze(faerbe(flach(new T.TorusGeometry(0.92, 0.1, 6, 40)), '#ffe08a'), [0, 0, 0], [Math.PI / 2, 0, 0], [1, 1, 0.3]), hell);
        r.rotation.set(0.35, 0, 0.3);
        p.add(r);
        g.add(p);
        const mond = netz(faerbe(blob(0.18, 2, 0.14, 3), '#d8deee'), glanz, { schatten: true });
        p.add(mond);
        api.animiere((dt, t) => { const a = still ? 1 : t * 0.9; mond.position.set(Math.cos(a) * 1.15, Math.sin(a) * 0.25, Math.sin(a) * 0.6); });
        l.push(setze(zylinder(0.4, 0.55, 0.22, 16, '#8fa3c8'), [0, 0, 0]));
      },
      '🚒'(g, l) {
        l.push(setze(kiste(1.5, 0.6, 0.7, '#e8352c', 0.1), [-0.2, 0.6, 0]));
        l.push(setze(kiste(0.55, 0.8, 0.72, '#e8352c', 0.14), [0.78, 0.7, 0]));
        l.push(setze(kiste(0.3, 0.32, 0.74, '#bfeaff', 0.06), [0.92, 0.85, 0]));
        [-0.65, 0.65].forEach((x) => [-0.36, 0.36].forEach((z) => { l.push(setze(zylinder(0.24, 0.24, 0.14, 16, '#2e3450').translate(0, -0.07, 0), [x, 0.26, z], [Math.PI / 2, 0, 0])); l.push(setze(kugel(0.1, '#d8deee', 10), [x, 0.26, z + Math.sign(z) * 0.08], [0, 0, 0], [1, 1, 0.5])); }));
        [-0.16, 0.16].forEach((z) => l.push(rohr([[-0.95, 1.0, z], [0.35, 1.45, z]], 0.035, '#d8deee', 2, 6)));
        for (let i = 0; i < 6; i++) { const u = (i + 0.5) / 6; l.push(setze(kiste(0.05, 0.05, 0.34, '#d8deee', 0.01), [-0.95 + u * 1.3, 1.0 + u * 0.45, 0])); }
        augen(l, 0.78, 0.55, 0.37, 0.075, 0.12);
        const licht = netz(kugel(0.14, '#3f9bff', 12), stoff({ leuchten: 1.2, leuchtFarbe: '#2f7dff' }));
        licht.position.set(0.72, 1.2, 0);
        g.add(licht);
        if (!still) api.animiere((dt, t) => { licht.scale.setScalar(1 + 0.3 * Math.max(0, Math.sin(t * 7))); });
      },
      '📖'(g, l) {
        stamm(l, 0, 0, 0.45, 0.42);
        offenesBuch(l, 0.62, 0.45, '#2e7fd8');
        [['A', '#ff5fa8', -0.8, 1.4], ['B', '#2e9bff', 0.05, 1.85], ['C', '#22b05a', 0.82, 1.45]].forEach(([c, f, x, y], i) => { const s = schild(schrift(c, '#ffffff', f), 0.68); s.position.set(x, y, 0.1); g.add(s); schwebe(s, 0.14, 1.8, i * 2.1); });
      },
      '🧭'(g, l) {
        // Kompass auf einem Buch: schräg zum Kind geneigt, die Nadel pendelt ruhig
        offenesBuch(l, 0.16, 0.2, '#2e7fd8');
        const k = new T.Group();
        const t = [setze(zylinder(0.86, 0.86, 0.22, 32, '#e0a52a'), [0, -0.11, 0]), setze(zylinder(0.72, 0.72, 0.03, 32, '#fffdf6'), [0, 0.11, 0]), setze(faerbe(flach(new T.TorusGeometry(0.15, 0.045, 8, 20)), '#e0a52a'), [0, 0, -1.0], [Math.PI / 2, 0, 0])];
        for (let i = 0; i < 8; i++) { const w = (i / 8) * TAU, r = 0.6; t.push(setze(kiste(0.05, 0.03, i % 2 ? 0.1 : 0.18, i ? '#3b4a6b' : '#e8303a', 0), [Math.sin(w) * r, 0.15, -Math.cos(w) * r], [0, -w, 0])); }
        k.add(netz(fuege(t), glanz, { schatten: true }));
        const nadel = netz(fuege([setze(kegel(0.11, 0.46, 4, '#e8303a'), [0, 0, 0], [-Math.PI / 2, 0, 0]), setze(kegel(0.11, 0.46, 4, '#3b4a6b'), [0, 0, 0], [Math.PI / 2, 0, 0]), setze(kugel(0.09, '#e0a52a', 12), [0, 0.03, 0])]), glanz);
        nadel.position.y = 0.21;
        k.add(nadel);
        k.position.set(0, 1.32, 0.05);
        k.rotation.x = 1.05;
        g.add(k);
        api.animiere((dt, z) => { nadel.rotation.y = -0.5 + (still ? 0 : Math.sin(z * 0.9) * 0.18); });
      },
      '🕐'(g, l) { uhr(g, l, false); },
      '⏰'(g, l) { uhr(g, l, true); },
      '🔟'(g, l) {
        // Zehnerfeld: sieben Plättchen
        l.push(setze(kiste(2.2, 1.05, 0.12, '#8a5a32', 0.04), [0, 0.95, -0.05], [-0.18, 0, 0]));
        for (let i = 0; i < 10; i++) {
          const x = -0.8 + (i % 5) * 0.4, y = i < 5 ? 1.18 : 0.72, z = i < 5 ? -0.0 : 0.09;
          l.push(setze(kiste(0.36, 0.4, 0.06, '#fff6df', 0.04), [x, y, z], [-0.18, 0, 0]));
          if (i < 7) l.push(setze(kugel(0.14, i < 5 ? '#e8303a' : '#2e7fd8', 14), [x, y, z + 0.06], [-0.18, 0, 0], [1, 1, 0.5]));
        }
        [-0.85, 0.85].forEach((x) => stamm(l, x, -0.1, 0.5, 0.09));
      },
      '🏘️'(g, l, info) {
        haus(l, -0.85, 0.05, 0.85, '#ffd9a0', '#e8453c');
        haus(l, 0.0, -0.2, 1.05, '#cfe8ff', '#2e7fd8');
        haus(l, 0.88, 0.1, 0.85, '#d8f5c0', '#22a05a');
        const n = info.level >= 3 ? ['16', '17', '?'] : info.level === 2 ? ['12', '13', '?'] : ['4', '5', '?'];
        [[-0.85, 1.25], [0, 1.6], [0.88, 1.25]].forEach(([x, y], i) => { const s = schild(schrift(n[i], '#ffffff', ['#e8453c', '#2e7fd8', '#22a05a'][i]), 0.6); s.position.set(x, y, 0.2); g.add(s); });
      },
      '🚸'(g, l) {
        for (let i = 0; i < 5; i++) l.push(setze(kiste(0.24, 0.05, 1.3, '#ffffff', 0.01), [-0.85 + i * 0.42, 0.04, 0.1]));
        l.push(setze(kiste(2.3, 0.03, 1.4, '#5a6078', 0.01), [0, 0.0, 0.1]));
        l.push(setze(zylinder(0.07, 0.07, 1.1, 8, '#8fa3c8'), [-0.85, 0, -0.75]));
        const s = male(160, 160, (c) => {
          c.fillStyle = '#2e7fd8'; c.beginPath(); c.roundRect ? c.roundRect(4, 4, 152, 152, 20) : c.rect(4, 4, 152, 152); c.fill();
          c.fillStyle = '#ffffff'; c.beginPath(); c.moveTo(80, 22); c.lineTo(142, 132); c.lineTo(18, 132); c.closePath(); c.fill();
          c.font = `64px ${W.emojiFont || 'sans-serif'}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('🚶', 80, 98);
        });
        const t = tafel(s, 0.85, 0.85);
        t.position.set(-0.85, 1.45, -0.68);
        g.add(t);
      },
      '✏️'(g, l) { stifte(l); },
      '📝'(g, l) {
        staffelei(g, l, (c, w, h) => {
          c.fillStyle = '#2a2a46'; c.font = `700 56px ${W.font || 'sans-serif'}`; c.textAlign = 'center'; c.textBaseline = 'middle';
          c.fillText('MAMA', w / 2, 62);
          c.strokeStyle = '#b9b2c8'; c.lineWidth = 4;
          [100, 148].forEach((y) => { c.beginPath(); c.moveTo(24, y); c.lineTo(w - 24, y); c.stroke(); });
          c.fillStyle = '#e8453c'; c.fillText('OMA', w / 2 - 30, 126);
        });
      },
      '🎧'(g, l) {
        l.push(setze(faerbe(flach(new T.TorusGeometry(0.72, 0.11, 10, 32, Math.PI)), '#8b5cf6'), [0, 0.95, 0]));
        [-1, 1].forEach((s) => {
          l.push(setze(kiste(0.34, 0.66, 0.55, '#ff5f9e', 0.16), [s * 0.74, 0.68, 0]));
          l.push(setze(kiste(0.14, 0.5, 0.44, '#2e3450', 0.07), [s * 0.55, 0.68, 0]));
        });
        l.push(setze(zylinder(0.32, 0.45, 0.2, 14, '#e8cfa0'), [0, 0, 0]));
        [['♪', '#2e9bff', -0.2, 0.8], ['♫', '#22b05a', 0.22, 1.1]].forEach(([c, f, x, y], i) => { const s = schild(schrift(c, '#ffffff', f), 0.62); s.position.set(x, y, 0.1); g.add(s); schwebe(s, 0.16, 2.6, i * 2); });
      },
      '🦷'(g, l) {
        const z = [setze(kiste(0.95, 0.8, 0.6, '#ffffff', 0.3), [0, 1.05, 0])];
        [-1, 1].forEach((s) => z.push(rohr([[s * 0.24, 0.85, 0], [s * 0.3, 0.45, 0], [s * 0.2, 0.18, 0]], (u) => 0.22 - 0.14 * u, '#ffffff', 8, 10)));
        augen(z, 0, 1.15, 0.31, 0.085, 0.17);
        z.push(setze(faerbe(flach(new T.TorusGeometry(0.15, 0.03, 6, 14, Math.PI)), '#c23a5a'), [0, 0.95, 0.31], [0, 0, Math.PI]));
        l.push(...z);
        l.push(setze(kiste(1.3, 0.12, 0.14, '#3fa9ff', 0.05), [0.62, 0.9, 0.35], [0, 0, 1.05]));
        l.push(setze(kiste(0.34, 0.16, 0.2, '#ffffff', 0.04), [0.83, 1.45, 0.42], [0, 0, 1.05]));
        l.push(setze(kiste(0.3, 0.09, 0.16, '#6fe8a0', 0.03), [0.71, 1.5, 0.46], [0, 0, 1.05]));
        l.push(setze(zylinder(0.4, 0.55, 0.18, 14, '#bfeaff'), [0, 0, 0]));
      },
      '💶'(g, l) {
        const muenze = (x, y, z, r, f, liegend) => l.push(setze(zylinder(r, r, 0.09, 20, f).translate(0, -0.045, 0), [x, y, z], [liegend ? 0 : Math.PI / 2, 0, 0]));
        for (let i = 0; i < 6; i++) muenze(-0.65, 0.07 + i * 0.1, 0.05, 0.33, i % 2 ? '#ffd23f' : '#f2b21f', true);
        for (let i = 0; i < 3; i++) muenze(0.05, 0.07 + i * 0.1, 0.4, 0.28, i % 2 ? '#e8e8f0' : '#c8ccd8', true);
        muenze(0.55, 0.85, -0.1, 0.5, '#ffd23f');
        muenze(0.55, 0.85, -0.04, 0.34, '#ffe79a');
        const e = schild(schrift('€', '#ffffff', '#c98a12'), 0.72);
        e.position.set(0.55, 0.86, 0.12);
        g.add(e);
        stamm(l, 0.55, -0.1, 0.38, 0.08);
      },
      '🛒'(g, l) { stand(l); },
      '🪞'(g, l) {
        l.push(setze(faerbe(flach(new T.TorusGeometry(0.68, 0.09, 10, 36)), '#f2c14a'), [0, 1.15, -0.2], [0, 0, 0], [1, 1.25, 1]));
        l.push(setze(faerbe(flach(new T.CircleGeometry(0.68, 36)), (x, y) => (x + y > 0.3 ? '#e8faff' : '#a8e0f8')), [0, 1.15, -0.22], [0, 0, 0], [1, 1.25, 1]));
        stamm(l, 0, -0.22, 0.32, 0.12);
        apfel(l, -0.62, 0.22, 0.45, 0.2);
        apfel(l, 0.62, 0.22, 0.45, 0.2);
        apfel(l, -0.2, 1.05, -0.02, 0.17);
        apfel(l, 0.2, 1.05, -0.02, 0.17);
      },
      '🚀'(g, l) {
        const r = [zylinder(0.36, 0.36, 0.95, 20, '#f4f8ff'), setze(kegel(0.37, 0.55, 20, '#e8453c'), [0, 0.95, 0]),
          setze(faerbe(flach(new T.TorusGeometry(0.17, 0.045, 8, 20)), '#e8453c'), [0, 0.66, 0.36]), setze(faerbe(flach(new T.CircleGeometry(0.17, 20)), '#7ec8ff'), [0, 0.66, 0.37])];
        for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU + 0.5; r.push(setze(kiste(0.07, 0.5, 0.36, '#2e7fd8', 0.02), [Math.sin(a) * 0.45, 0.18, Math.cos(a) * 0.45], [0, a, 0])); }
        const rak = new T.Group();
        rak.add(netz(fuege(r), hell, { schatten: true }));
        const feuer = netz(fuege([setze(kegel(0.24, 0.5, 14, '#ffb31f'), [0, 0, 0], [Math.PI, 0, 0]), setze(kegel(0.13, 0.32, 10, '#fff07a'), [0, 0, 0.03], [Math.PI, 0, 0])]), stoff({ leuchten: 1.1, leuchtFarbe: '#ff8a1f' }));
        rak.add(feuer);
        rak.position.set(0, 0.55, 0);
        g.add(rak);
        schwebe(rak, 0.14, 1.7);
        if (!still) api.animiere((dt, t) => { feuer.scale.y = 1 + Math.sin(t * 23) * 0.18; });
        [[-0.45, 0.1], [0, 0.2], [0.45, 0.08], [-0.2, -0.3], [0.25, -0.28]].forEach(([x, z], i) => l.push(setze(blob(0.24 + (i % 2) * 0.07, 2, 0.15, i), [x, 0.14, z])));
      },
      '⚡'(g, l) {
        const s = new T.Shape();
        [[0.1, 1.0], [-0.45, 0.02], [-0.04, 0.05], [-0.2, -0.95], [0.5, 0.2], [0.07, 0.17], [0.42, 1.0]].forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
        const b = netz(fuege([faerbe(flach(new T.ExtrudeGeometry(s, { depth: 0.2, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 2 })), '#ffd21f')]), stoff({ rand: 0.6, leuchten: 0.45, leuchtFarbe: '#ffae1f' }), { schatten: true });
        b.position.set(0, 1.15, -0.1);
        g.add(b);
        if (!still) api.animiere((dt, t) => { b.scale.setScalar(1 + 0.1 * Math.max(0, Math.sin(t * 6))); });
        buchstabenKlotz(g, l, -0.75, 0.28, 0.3, 0.52, '#2e9bff', 'ja', 0.2);
        buchstabenKlotz(g, l, 0.75, 0.28, 0.3, 0.52, '#22b05a', 'da', -0.2);
      },
      '🛁'(g, l) {
        l.push(setze(faerbe(flach(new T.CylinderGeometry(0.95, 0.75, 0.6, 24, 1, true)), '#f4f8ff'), [0, 0.42, 0], [0, 0, 0], [1.15, 1, 0.8]));
        l.push(setze(faerbe(flach(new T.TorusGeometry(0.95, 0.08, 8, 30).rotateX(Math.PI / 2)), '#ffffff'), [0, 0.72, 0], [0, 0, 0], [1.15, 1, 0.8]));
        l.push(setze(faerbe(flach(new T.CircleGeometry(0.93, 30).rotateX(-Math.PI / 2)), '#4fc3ff'), [0, 0.64, 0], [0, 0, 0], [1.15, 1, 0.8]));
        [-0.75, 0.75].forEach((x) => [-0.4, 0.4].forEach((z) => l.push(setze(kugel(0.12, '#f2c14a', 10), [x, 0.1, z]))));
        const boot = new T.Group();
        boot.add(netz(fuege([setze(kiste(0.6, 0.18, 0.28, '#e8453c', 0.09), [0, 0, 0]), setze(zylinder(0.015, 0.015, 0.55, 5, '#8a5a32'), [0, 0.05, 0]), setze(faerbe(flach(new T.ConeGeometry(0.24, 0.4, 3)), '#ffd23f'), [0.13, 0.4, 0], [0, 0, 0], [1, 1, 0.12])]), glanz));
        boot.position.set(-0.3, 0.74, 0.1);
        g.add(boot);
        schwebe(boot, 0.05, 2.2);
        l.push(setze(kugel(0.2, '#ffd93b', 14), [0.55, 0.74, 0.15]), setze(kugel(0.14, '#ffd93b', 14), [0.62, 0.95, 0.24]), setze(kegel(0.06, 0.1, 8, '#ff9a1f'), [0.66, 0.93, 0.37], [Math.PI / 2, 0, 0]));
        augen(l, 0.62, 0.99, 0.36, 0.032, 0.055);
      },
      '🕵️'(g, l) {
        offenesBuch(l, 0.2, 0.3, '#22856a');
        l.push(setze(faerbe(flach(new T.TorusGeometry(0.52, 0.09, 10, 32)), '#3a3f63'), [0.1, 1.25, 0.15]));
        l.push(rohr([[0.46, 0.89, 0.15], [0.86, 0.46, 0.25]], 0.1, '#a96c33', 2, 10));
        const glas = new T.Mesh(new T.CircleGeometry(0.5, 32), new T.MeshBasicMaterial({ color: '#cdf2ff', transparent: true, opacity: 0.42, depthWrite: false }));
        glas.position.set(0.1, 1.25, 0.15);
        g.add(glas);
        const a = schild(schrift('A', '#ffffff', '#22856a'), 0.7);
        a.position.set(0.1, 1.25, 0.1);
        g.add(a);
      },
      '🌉'(g, l) {
        // Brücke über den Graben – bis zehn und weiter
        l.push(setze(kiste(2.5, 0.04, 0.9, '#4fc3ff', 0.01), [0, 0.02, 0.1], [0, 1.2, 0]));
        for (let i = 0; i < 9; i++) {
          const u = (i + 0.5) / 9, x = -1.1 + u * 2.2, y = 0.2 + Math.sin(Math.PI * u) * 0.5;
          l.push(setze(kiste(0.23, 0.11, 0.85, i % 2 ? '#c8884c' : '#b9773f', 0.03), [x, y, 0], [0, 0, Math.cos(Math.PI * u) * 0.55]));
        }
        [-0.42, 0.42].forEach((z) => l.push(rohr([[-1.15, 0.65, z], [-0.5, 1.02, z], [0, 1.14, z], [0.5, 1.02, z], [1.15, 0.65, z]], 0.05, '#7a4a26', 16, 6)));
        [-1.05, -0.4, 0.4, 1.05].forEach((x) => [-0.42, 0.42].forEach((z) => l.push(setze(zylinder(0.045, 0.055, 0.5, 7, '#7a4a26'), [x, 0.2 + Math.sin(Math.PI * ((x + 1.1) / 2.2)) * 0.45, z]))));
        const z = schild(schrift('10', '#ffffff', '#e8702a'), 0.85);
        z.position.set(0, 1.75, 0);
        g.add(z);
        schwebe(z, 0.12, 1.8);
      },
      '♻️'(g, l) {
        [['#2e7fd8', -0.82, '📄'], ['#ffc21f', 0, '🥫'], ['#22a05a', 0.82, '🍌']].forEach(([f, x, e]) => {
          l.push(setze(zylinder(0.36, 0.3, 0.9, 16, f), [x, 0, 0]));
          l.push(setze(zylinder(0.39, 0.39, 0.12, 16, f), [x, 0.9, 0]));
          l.push(setze(kugel(0.08, '#ffffff', 8), [x, 1.05, 0]));
          const t = male(96, 96, (c) => { c.fillStyle = '#ffffff'; c.beginPath(); c.arc(48, 48, 46, 0, TAU); c.fill(); c.font = `54px ${W.emojiFont || 'sans-serif'}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(e, 48, 52); });
          const s = schild(t, 0.46);
          s.position.set(x, 0.52, 0.42);
          g.add(s);
        });
      },
      '🗂️'(g, l) {
        [['#e8453c', -0.82], ['#2e7fd8', 0], ['#22a05a', 0.82]].forEach(([f, x], i) => {
          l.push(setze(kiste(0.68, 0.55, 0.6, f, 0.07), [x, 0.28, 0]));
          l.push(setze(kiste(0.52, 0.05, 0.46, '#2e3450', 0.02), [x, 0.56, 0]));
          l.push(setze(kiste(0.44, 0.5, 0.05, '#fff6df', 0.02), [x, 0.78 + i * 0.05, -0.05], [-0.15, 0, (i - 1) * 0.12]));
        });
        apfel(l, -0.82, 1.3, 0.1, 0.17);
        l.push(setze(kugel(0.2, '#ffd23f', 14), [0, 1.45, 0.05]));
        augen(l, 0, 1.49, 0.22, 0.05, 0.08);
        wuerfel(l, 0.82, 1.4, 0.05, 0.28, '#8b5cf6', 0.4);
      },
      '🪜'(g, l) {
        // Treppe aus drei Stufen: ein Buchstabe, eine Silbe, ein Wort
        [['M', '#ff5fa8', -0.72, 0.42], ['MA', '#ffb31f', 0, 0.84], ['OMA', '#2e9bff', 0.72, 1.26]].forEach(([text, f, x, h]) => {
          l.push(setze(kiste(0.72, h, 0.8, f, 0.06), [x, h / 2, 0]));
          l.push(setze(kiste(0.78, 0.08, 0.86, '#fff6df', 0.03), [x, h + 0.02, 0]));
          const t = wort(text);
          t.position.set(x, h - 0.21, 0.42);
          g.add(t);
        });
        l.push(setze(zylinder(0.035, 0.035, 0.75, 6, '#8a5a32'), [0.82, 1.3, 0]));
        l.push(setze(kiste(0.46, 0.28, 0.04, '#2fbf5a', 0.02), [1.05, 1.9, 0]));
      },
      '🧍'(g, l) {
        // ein Kind mit ausgestreckten Armen
        [-1, 1].forEach((s) => {
          l.push(rohr([[s * 0.17, 0.72, 0], [s * 0.24, 0.1, 0.02]], 0.13, '#3a5fc0', 3, 9));
          l.push(setze(kugel(0.16, '#8a3a2a', 10), [s * 0.25, 0.09, 0.07], [0, 0, 0], [1, 0.6, 1.4]));
          l.push(rohr([[s * 0.26, 1.22, 0], [s * 0.66, 1.1, 0.02], [s * 0.93, 1.3, 0.04]], 0.095, '#ffd8b4', 8, 8));
          l.push(setze(kugel(0.13, '#ffd8b4', 10), [s * 0.95, 1.33, 0.04]));
        });
        l.push(setze(zylinder(0.27, 0.38, 0.68, 16, '#ff5f5f'), [0, 0.68, 0]));
        l.push(setze(kugel(0.38, '#ffd8b4', 20), [0, 1.66, 0]));
        l.push(setze(faerbe(flach(new T.SphereGeometry(0.4, 18, 10, 0, TAU, 0, Math.PI * 0.42)), '#7a4a26'), [0, 1.69, -0.04], [-0.2, 0, 0]));
        augen(l, 0, 1.68, 0.33, 0.07, 0.13);
        l.push(setze(faerbe(flach(new T.TorusGeometry(0.11, 0.025, 6, 14, Math.PI)), '#a8404a'), [0, 1.54, 0.36], [0, 0, Math.PI]));
      },
      '🖍️'(g, l) {
        // Ausmalblatt: halb bunt, halb noch weiß
        staffelei(g, l, (c, w, h) => {
          c.strokeStyle = '#2a2a46'; c.lineWidth = 6;
          c.fillStyle = '#ffd93b'; c.beginPath(); c.arc(52, 46, 26, 0, TAU); c.fill(); c.stroke();
          c.fillStyle = '#ff7a5a'; c.beginPath(); c.moveTo(92, 92); c.lineTo(148, 44); c.lineTo(204, 92); c.closePath(); c.fill(); c.stroke();
          c.strokeRect(104, 92, 88, 62);
          c.fillStyle = '#4fc75a'; c.fillRect(16, 154, w - 32, 18); c.strokeRect(16, 154, w - 32, 18);
          c.strokeRect(134, 114, 28, 40);
        });
      },
      '🎨'(g, l) {
        // Farbpalette mit Pinsel, dazu die Rechnung, die die Farbe verrät
        l.push(setze(zylinder(0.9, 0.9, 0.12, 28, '#d9a066'), [0, 0.95, -0.1], [Math.PI / 2 - 0.12, 0, 0], [1.15, 1, 0.85]));
        [['#ff4f5e', -0.6, 1.14], ['#ff9a2e', -0.36, 1.47], ['#ffd93b', 0.08, 1.56], ['#4fc75a', 0.52, 1.42], ['#3fa9ff', 0.68, 1.06], ['#8b5cf6', 0.4, 0.66]].forEach(([f, x, y]) => l.push(setze(kugel(0.17, f, 12), [x, y, 0.04], [0, 0, 0], [1, 1, 0.35])));
        stamm(l, 0, -0.2, 0.45, 0.09);
        l.push(rohr([[-0.95, 0.15, 0.55], [0.15, 0.95, 0.25]], 0.055, '#a86a36', 3, 7));
        l.push(setze(kegel(0.11, 0.32, 8, '#3a2a3a'), [0.15, 0.95, 0.25], [0, 0, -0.95]));
        const z = schild(schrift('7+5', '#ffffff', '#e8704a'), 1.0);
        z.position.set(0.55, 1.95, 0.1);
        g.add(z);
        schwebe(z, 0.08, 2);
      },
      '❄️'(g, l) {
        // Eisstern, links und rechts gleich – davor die Spiegelachse
        const teile = [kugel(0.16, '#ffffff', 12)];
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * TAU;
          const arm = [setze(kiste(0.11, 0.78, 0.11, '#8fdcff', 0.04), [0, 0.42, 0]), setze(kugel(0.1, '#ffffff', 8), [0, 0.82, 0])];
          [-1, 1].forEach((v) => arm.push(setze(kiste(0.08, 0.32, 0.08, '#c8f0ff', 0.03), [v * 0.11, 0.6, 0], [0, 0, -v * 0.8])));
          teile.push(setze(fuege(arm), [0, 0, 0], [0, 0, a]));
        }
        const stern = netz(fuege(teile), hell, { schatten: true });
        stern.position.set(0, 1.25, 0);
        g.add(stern);
        schwebe(stern, 0.07, 1.4);
        for (let y = 0.2; y < 2.25; y += 0.3) l.push(setze(kiste(0.05, 0.17, 0.05, '#ff5fa8', 0), [0, y, 0.22]));
        [-1, 1].forEach((s) => l.push(setze(verlauf(blob(0.3, 2, 0.12, s + 3), '#bfe4ff', '#ffffff', -0.3, 0.3), [s * 0.55, 0.16, 0.2])));
      },
      '🥋'(g, l) {
        // Kämpfer im weißen Anzug mit schwarzem Gürtel
        [-1, 1].forEach((s) => {
          l.push(rohr([[s * 0.2, 0.7, 0], [s * 0.45, 0.12, 0.05]], 0.15, '#f4f4fa', 3, 9));
          l.push(setze(kugel(0.14, '#ffd8b4', 10), [s * 0.47, 0.08, 0.1], [0, 0, 0], [1, 0.6, 1.4]));
          l.push(rohr([[s * 0.28, 1.2, 0], [s * 0.62, 0.98, 0.15], [s * 0.45, 1.12, 0.48]], 0.11, '#f4f4fa', 8, 8));
          l.push(setze(kugel(0.14, '#ffd8b4', 10), [s * 0.42, 1.15, 0.52]));
        });
        l.push(setze(zylinder(0.28, 0.4, 0.7, 16, '#ffffff'), [0, 0.66, 0]));
        l.push(setze(zylinder(0.37, 0.39, 0.13, 16, '#22222e'), [0, 0.86, 0]));
        [-1, 1].forEach((s) => l.push(setze(kiste(0.09, 0.34, 0.06, '#22222e', 0.02), [s * 0.1, 0.72, 0.38], [0, 0, s * 0.3])));
        l.push(setze(kugel(0.37, '#ffd8b4', 20), [0, 1.65, 0]));
        l.push(setze(faerbe(flach(new T.SphereGeometry(0.39, 18, 10, 0, TAU, 0, Math.PI * 0.4)), '#2e2430'), [0, 1.68, -0.04], [-0.2, 0, 0]));
        l.push(setze(faerbe(flach(new T.TorusGeometry(0.34, 0.055, 6, 24).rotateX(Math.PI / 2)), '#e8303a'), [0, 1.83, -0.01], [-0.12, 0, 0]));
        augen(l, 0, 1.66, 0.33, 0.065, 0.13);
        const z = schild(schrift('7·8', '#ffffff', '#d9480f'), 0.85);
        z.position.set(0.88, 1.85, 0.1);
        g.add(z);
        schwebe(z, 0.09, 2.2);
      },
      '🎈'(g, l) {
        // Zahlen-Zeppelin
        const bau = [setze(kugel(0.62, '#ff6a5a', 24), [0, 0, 0], [0, 0, 0], [1.75, 0.95, 0.95])];
        bau.push(setze(faerbe(flach(new T.TorusGeometry(0.6, 0.05, 6, 28).rotateY(Math.PI / 2)), '#ffd23f'), [0, 0, 0]));
        [[0, 0.5, 0], [0, -0.5, 0]].forEach(([, y]) => bau.push(setze(kiste(0.42, 0.42, 0.07, '#ffd23f', 0.02), [-0.95, y * 0.85, 0], [0, 0, 0.5 * Math.sign(y)])));
        bau.push(setze(kiste(0.72, 0.28, 0.4, '#8a5a32', 0.08), [0.05, -0.74, 0]));
        [-0.18, 0.12, 0.34].forEach((x) => bau.push(setze(kiste(0.14, 0.11, 0.03, '#fff0a0', 0.02), [x, -0.72, 0.21])));
        const z = new T.Group();
        z.add(netz(fuege(bau), hell, { schatten: true }));
        const n = schild(schrift('100', '#ffffff', '#b8322a'), 0.8);
        n.position.set(0.15, 0.05, 1.0); // weit genug vor der Hülle, sonst schneidet sie die Zahl an
        z.add(n);
        z.position.set(0, 1.45, 0);
        g.add(z);
        schwebe(z, 0.13, 1.3);
        l.push(setze(zylinder(0.3, 0.42, 0.14, 16, '#e8dcc0'), [0, 0, 0]));
        l.push(rohr([[0, 0.1, 0], [0.05, 0.6, 0]], 0.02, '#6a4428', 4, 5));
      },
      '⚙️'(g, l) {
        // Rechenmaschine: Zahnräder und eine schriftliche Rechnung
        const rad = (r, f, x, y, z, tempo) => {
          const teile = [faerbe(flach(new T.TorusGeometry(r, r * 0.24, 8, 24)), f), kugel(r * 0.3, '#ffd23f', 12)];
          for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; teile.push(setze(kiste(r * 0.34, r * 0.4, r * 0.4, f, 0.03), [Math.sin(a) * r * 1.3, Math.cos(a) * r * 1.3, 0], [0, 0, -a])); }
          for (let i = 0; i < 4; i++) teile.push(setze(kiste(r * 0.12, r * 1.8, r * 0.12, f, 0), [0, 0, 0], [0, 0, (i / 4) * Math.PI]));
          const m = netz(fuege(teile), glanz, { schatten: true });
          m.position.set(x, y, z);
          g.add(m);
          if (!still) api.animiere((dt, t) => { m.rotation.z = t * tempo; });
        };
        rad(0.42, '#e8704a', -0.72, 0.62, 0.3, 0.6);
        rad(0.28, '#3fa9ff', -0.2, 0.34, 0.5, -0.9);
        const tex = male(192, 192, (c, w, h) => {
          c.fillStyle = '#fffdf6'; c.fillRect(0, 0, w, h);
          c.fillStyle = '#2a2a46'; c.font = `700 52px ${W.font || 'sans-serif'}`; c.textAlign = 'right'; c.textBaseline = 'middle';
          c.fillText('347', 160, 42); c.fillText('+285', 160, 96);
          c.fillRect(30, 126, 132, 7);
          c.fillStyle = '#e8453c'; c.fillText('632', 160, 164);
        });
        const t = tafel(tex, 1.15, 1.15);
        t.position.set(0.42, 1.3, -0.1);
        g.add(t);
        l.push(setze(kiste(1.3, 1.3, 0.1, '#8a5a32', 0.03), [0.42, 1.3, -0.17]));
        stamm(l, 0.42, -0.2, 0.7, 0.1);
      },
      '🥐'(g, l) {
        // Bäckerei: Hörnchen und eine Torte, aus der ein Viertel fehlt
        const torte = (dick, y, r, f) => l.push(setze(faerbe(flach(new T.CylinderGeometry(r, r, dick, 32, 1, false, Math.PI * 0.25, Math.PI * 1.5)), f), [-0.3, y, -0.1]));
        torte(0.26, 0.6, 0.78, '#f2c47a');
        torte(0.09, 0.775, 0.79, '#fff0f4');
        torte(0.2, 0.92, 0.78, '#f2c47a');
        torte(0.11, 1.07, 0.8, '#ff7a9a');
        for (let i = 0; i < 6; i++) { const a = Math.PI * 0.35 + (i / 6) * Math.PI * 1.5; l.push(setze(kugel(0.09, '#e8303a', 8), [-0.3 + Math.sin(a) * 0.55, 1.18, -0.1 + Math.cos(a) * 0.55])); }
        l.push(setze(zylinder(0.3, 0.45, 0.46, 16, '#e8dcc0'), [-0.3, 0, -0.1]));
        l.push(rohr([[0.3, 0.14, 0.45], [0.5, 0.24, 0.78], [0.85, 0.28, 0.82], [1.1, 0.16, 0.55]], (u) => 0.04 + 0.2 * Math.sin(Math.PI * u), '#e8a040', 20, 10));
        const z = schild(schrift('¾', '#ffffff', '#c2571a'), 0.95);
        z.position.set(0.6, 1.6, 0.1);
        g.add(z);
        schwebe(z, 0.09, 2);
      },
      '📰'(g, l) {
        // große Zeitung mit Stift und Kamera
        const tex = male(256, 200, (c, w, h) => {
          c.fillStyle = '#f6f1e2'; c.fillRect(0, 0, w, h);
          c.fillStyle = '#2a2a46'; c.font = `700 40px ${W.font || 'sans-serif'}`; c.textAlign = 'center'; c.textBaseline = 'middle';
          c.fillText('ZEITUNG', w / 2, 28);
          c.fillRect(14, 54, w - 28, 5);
          c.fillStyle = '#8fd0ff'; c.fillRect(18, 72, 100, 76);
          c.fillStyle = '#4fc75a'; c.beginPath(); c.moveTo(18, 148); c.lineTo(58, 104); c.lineTo(92, 134); c.lineTo(118, 112); c.lineTo(118, 148); c.fill();
          c.fillStyle = '#8a8598';
          for (let y = 76; y < 190; y += 18) c.fillRect(134, y, 104, 7);
          for (let y = 160; y < 190; y += 18) c.fillRect(18, y, 100, 7);
        });
        const t = tafel(tex, 1.6, 1.25);
        t.position.set(-0.2, 1.15, 0.02);
        t.rotation.x = -0.1;
        g.add(t);
        l.push(setze(kiste(1.7, 1.35, 0.07, '#d8d0bc', 0.02), [-0.2, 1.15, -0.05], [-0.1, 0, 0]));
        stamm(l, -0.2, -0.15, 0.55, 0.1);
        l.push(setze(kiste(0.62, 0.42, 0.34, '#2e3450', 0.08), [0.78, 0.23, 0.45]));
        l.push(setze(zylinder(0.15, 0.15, 0.14, 16, '#8fd0ff'), [0.78, 0.23, 0.62], [Math.PI / 2, 0, 0]));
        l.push(setze(kiste(0.16, 0.09, 0.14, '#ffd23f', 0.02), [0.62, 0.48, 0.45]));
      },
      '🧪'(g, l) {
        // Kolben mit blubbernder Farbe
        const kolben = (x, z, k, f) => {
          l.push(setze(zylinder(0.16 * k, 0.6 * k, 0.8 * k, 18, f), [x, 0, z]));
          l.push(setze(zylinder(0.16 * k, 0.16 * k, 0.55 * k, 14, '#e8f6ff'), [x, 0.8 * k, z]));
          l.push(setze(faerbe(flach(new T.TorusGeometry(0.17 * k, 0.04 * k, 6, 18).rotateX(Math.PI / 2)), '#bfe4ff'), [x, 1.35 * k, z]));
        };
        kolben(-0.35, -0.1, 1.15, '#4fc75a');
        kolben(0.6, 0.25, 0.8, '#b57bff');
        [['#8dff7a', -0.35, 1.75, 0.13], ['#8dff7a', -0.12, 2.05, 0.09], ['#d5a8ff', 0.62, 1.35, 0.1], ['#d5a8ff', 0.45, 1.65, 0.07]].forEach(([f, x, y, r], i) => {
          const b = netz(kugel(r, f, 10), hell);
          b.position.set(x, y, 0);
          g.add(b);
          schwebe(b, 0.12, 2.4, i * 1.7);
        });
      },
      '⏳'(g, l) {
        // Sanduhr
        [0.08, 1.98].forEach((y) => l.push(setze(zylinder(0.72, 0.72, 0.16, 24, '#a86a36'), [0, y - 0.08, 0])));
        [0, 1, 2].forEach((i) => { const a = (i / 3) * TAU + 0.5; l.push(setze(zylinder(0.06, 0.06, 1.8, 8, '#ffd23f'), [Math.sin(a) * 0.6, 0.12, Math.cos(a) * 0.6])); });
        l.push(setze(kegel(0.46, 0.44, 20, '#ffc84a'), [0, 0.16, 0]));
        l.push(setze(kegel(0.3, 0.3, 20, '#ffc84a'), [0, 1.34, 0], [Math.PI, 0, 0]));
        l.push(setze(zylinder(0.025, 0.025, 0.55, 6, '#ffc84a'), [0, 0.55, 0]));
        const glas = stoff({ klar: true, deck: 0.34, rand: 0.9, randFarbe: '#ffffff' });
        g.add(netz(fuege([setze(zylinder(0.08, 0.52, 0.9, 24, '#cfeeff', 1, true), [0, 0.14, 0]), setze(zylinder(0.52, 0.08, 0.9, 24, '#cfeeff', 1, true), [0, 1.04, 0])]), glas));
      },
      '🔍'(g, l) {
        // große Lupe über kleinen Dingen: unter dem Glas liegt der gesuchte rote Ball
        [['#3fa9ff', -0.95, 0.5, 0.3], ['#ffd23f', 0.95, -0.2, -0.4], ['#4fc75a', -0.55, 0.85, 0.9]].forEach(([f, x, z, ry]) => wuerfel(l, x, 0.15, z, 0.3, f, ry));
        [['#ffd23f', -0.15, 0.8], ['#8b5cf6', -1.0, -0.15]].forEach(([f, x, z]) => l.push(setze(kegel(0.18, 0.34, 16, f), [x, 0, z])));
        l.push(setze(kugel(0.17, '#3fa9ff', 14), [0.28, 0.17, 0.85]));
        l.push(setze(kugel(0.3, '#e8303a', 18), [-0.2, 1.38, -0.26]));
        const r = [setze(faerbe(flach(new T.TorusGeometry(0.66, 0.1, 12, 36)), '#ffc83a'), [0, 0, 0]), setze(zylinder(0.1, 0.1, 0.24, 12, '#ffc83a'), [0, -0.92, 0]), setze(zylinder(0.13, 0.16, 0.72, 14, '#8a4fd0'), [0, -1.56, 0]), setze(kugel(0.16, '#8a4fd0', 12), [0, -1.56, 0])];
        l.push(setze(fuege(r), [-0.2, 1.38, 0.1], [0, 0, 0.62]));
        const glas = netz(faerbe(flach(new T.CircleGeometry(0.62, 32)), '#cfeeff'), stoff({ klar: true, deck: 0.3, rand: 0.9, randFarbe: '#ffffff' }));
        glas.position.set(-0.2, 1.38, 0.12);
        g.add(glas);
      },
      '🔭'(g, l) {
        // Fernrohr auf drei Beinen, darüber Sterne
        [[0, 0.6], [-0.55, -0.35], [0.55, -0.35]].forEach(([x, z]) => l.push(rohr([[x, 0, z], [0, 1.05, 0]], 0.055, '#a86a36', 3, 7)));
        const r = [setze(zylinder(0.22, 0.22, 1.1, 18, '#3fa9ff'), [0, -0.45, 0]), setze(zylinder(0.3, 0.3, 0.45, 18, '#f4f8ff'), [0, 0.6, 0]),
          setze(zylinder(0.13, 0.13, 0.26, 12, '#2e3450'), [0, -0.7, 0]), setze(faerbe(flach(new T.TorusGeometry(0.3, 0.05, 8, 20).rotateX(Math.PI / 2)), '#ffd23f'), [0, 1.05, 0])];
        l.push(setze(fuege(r), [0, 1.2, 0], [0.25, 0, -0.95]));
        [[-0.65, 1.9, 0.5], [0.95, 2.05, 0.3], [-0.95, 1.25, 0.32]].forEach(([x, y, gr], i) => { const s = schild(schrift('★', '#ffe14a', '#c98a00'), gr); s.position.set(x, y, 0.05); g.add(s); schwebe(s, 0.08, 2.2, i * 2); });
      },
      '🗺️'(g, l) {
        // Landkarte mit Weg und Kreuz, daneben ein kleiner Globus
        const tex = male(256, 184, (c, w, h) => {
          c.fillStyle = '#9fdcff'; c.fillRect(0, 0, w, h);
          c.fillStyle = '#8fd46a';
          c.beginPath(); c.moveTo(20, 40); c.bezierCurveTo(70, -6, 130, 30, 150, 70); c.bezierCurveTo(176, 118, 120, 172, 66, 158); c.bezierCurveTo(16, 144, -4, 76, 20, 40); c.fill();
          c.beginPath(); c.ellipse(206, 64, 34, 46, 0.3, 0, TAU); c.fill();
          c.strokeStyle = '#c23a3a'; c.lineWidth = 7; c.setLineDash([13, 10]);
          c.beginPath(); c.moveTo(48, 122); c.bezierCurveTo(80, 60, 150, 150, 196, 66); c.stroke(); c.setLineDash([]);
          c.lineWidth = 10; c.beginPath(); c.moveTo(188, 50); c.lineTo(214, 76); c.moveTo(214, 50); c.lineTo(188, 76); c.stroke();
        });
        const t = tafel(tex, 1.6, 1.15);
        t.position.set(-0.3, 1.2, 0.0);
        t.rotation.x = -0.12;
        g.add(t);
        l.push(setze(kiste(1.74, 1.29, 0.07, '#f2e3bd', 0.02), [-0.3, 1.2, -0.07], [-0.12, 0, 0]));
        [-0.9, 0.3].forEach((x) => stamm(l, x, -0.2, 0.7, 0.07));
        l.push(setze(verlauf(blob(0.34, 3, 0.02, 4), '#2e7fd8', '#6fd0ff', -0.34, 0.34), [0.85, 0.66, 0.35]));
        [[0.74, 0.8, 0.6], [0.98, 0.6, 0.6], [0.8, 0.52, 0.64]].forEach(([x, y, z]) => l.push(setze(kugel(0.11, '#6fc24a', 8), [x, y, z], [0, 0, 0], [1.2, 0.8, 0.5])));
        l.push(setze(zylinder(0.18, 0.27, 0.32, 12, '#a86a36'), [0.85, 0, 0.35]));
      },
      '🚲'(g, l) {
        // Fahrrad
        [-0.72, 0.72].forEach((x) => {
          l.push(setze(faerbe(flach(new T.TorusGeometry(0.5, 0.085, 10, 32)), '#2e3450'), [x, 0.58, 0]));
          l.push(setze(kugel(0.09, '#ffd23f', 10), [x, 0.58, 0]));
          for (let i = 0; i < 4; i++) l.push(setze(kiste(0.025, 0.92, 0.025, '#c8d0e0', 0), [x, 0.58, 0], [0, 0, (i / 4) * Math.PI]));
        });
        const stange = (a, b, f = '#e8303a', r = 0.06) => l.push(rohr([[a[0], a[1], 0], [b[0], b[1], 0]], r, f, 3, 8));
        stange([-0.72, 0.58], [-0.1, 0.52]); stange([-0.1, 0.52], [-0.32, 1.22]); stange([-0.72, 0.58], [-0.3, 1.14]);
        stange([-0.3, 1.14], [0.48, 1.22]); stange([-0.1, 0.52], [0.48, 1.18]); stange([0.72, 0.58], [0.42, 1.42]);
        l.push(setze(kiste(0.36, 0.11, 0.18, '#2e3450', 0.05), [-0.35, 1.3, 0]));
        l.push(rohr([[0.42, 1.42, -0.3], [0.45, 1.5, 0], [0.42, 1.42, 0.3]], 0.045, '#2e3450', 8, 7));
        l.push(setze(zylinder(0.14, 0.14, 0.08, 12, '#c8d0e0'), [-0.1, 0.52, 0.06], [Math.PI / 2, 0, 0]));
        l.push(setze(kiste(0.14, 0.1, 0.12, '#ffe58a', 0.03), [0.6, 1.3, 0]));
      },
      '💬'(g, l) {
        // zwei Sprechblasen
        [[-0.42, 1.55, 0, '#ffffff', 'Hi!', '#b3262e', -1], [0.45, 0.78, 0.25, '#ffe58a', 'OK', '#2e5fc0', 1]].forEach(([x, y, z, f, text, farbe, seite], i) => {
          const blase = new T.Group();
          blase.add(netz(fuege([kiste(1.25, 0.78, 0.3, f, 0.3), setze(kegel(0.16, 0.36, 4, f), [seite * 0.3, -0.34, 0], [0, 0, Math.PI + seite * 0.5])]), hell, { schatten: true }));
          const t = wort(text, farbe);
          t.position.set(0, 0, 0.19);
          blase.add(t);
          blase.position.set(x, y, z);
          g.add(blase);
          schwebe(blase, 0.08, 1.8, i * 2.4);
        });
        l.push(setze(zylinder(0.3, 0.45, 0.18, 16, '#e8dcc0'), [0, 0, 0]));
      },
      '👨‍👩‍👧'(g, l) {
        [[-0.65, 1.0, '#3fa9ff'], [0.25, 1.15, '#ff5f9e'], [0.85, 0.65, '#ffc21f']].forEach(([x, k, f]) => {
          l.push(setze(kegel(0.36 * k, 0.95 * k, 16, f), [x, 0, 0]));
          l.push(setze(kugel(0.26 * k, '#ffd8b4', 18), [x, 1.03 * k, 0]));
          l.push(setze(faerbe(flach(new T.SphereGeometry(0.28 * k, 16, 8, 0, TAU, 0, Math.PI * 0.42)), '#7a4a26'), [x, 1.05 * k, -0.02]));
          augen(l, x, 1.05 * k, 0.23 * k, 0.05 * k, 0.09 * k);
        });
        const z = schild(schrift('3·4·7', '#ffffff', '#8b5cf6'), 1.3);
        z.position.set(0, 1.85, 0);
        g.add(z);
      },
      '🎭'(g, l) {
        const maske = (x, y, f, froh) => {
          const t = [setze(kugel(0.48, f, 22), [0, 0, 0], [0, 0, 0], [0.9, 1.1, 0.35])];
          augen(t, 0, 0.14, 0.18, 0.085, 0.16);
          t.push(setze(faerbe(flach(new T.TorusGeometry(0.17, 0.035, 6, 16, Math.PI)), '#5a2430'), [0, froh ? -0.14 : -0.3, 0.17], [0, 0, froh ? Math.PI : 0]));
          l.push(setze(fuege(t), [x, y, 0], [0, 0, froh ? 0.18 : -0.18]));
          stamm(l, x, -0.05, y - 0.45, 0.06);
        };
        maske(-0.55, 1.2, '#ffd23f', true);
        maske(0.55, 1.05, '#8fd0ff', false);
        l.push(setze(kiste(2.2, 0.22, 1.0, '#b9446a', 0.06), [0, 0.11, 0.05]));
      },
      '🧱'(g, l, info) {
        const f = ['#e8704a', '#f08a5c'];
        if (info.game === 'satzwerkstatt') { // Satzglieder als Bausteine
          [[['Der', 'Hund'], 0.22], [['bellt', 'laut'], 0.66]].forEach(([woerter, y], r) => woerter.forEach((w, i) => {
            const x = (i - 0.5) * 1.02 + (r ? 0.12 : -0.08);
            l.push(setze(kiste(0.98, 0.42, 0.5, f[(i + r) % 2], 0.06), [x, y, 0]));
            const t = wort(w);
            t.position.set(x, y, 0.27);
            g.add(t);
          }));
          l.push(setze(kiste(0.98, 0.42, 0.5, '#ffc84a', 0.06), [0.05, 1.1, 0]));
          const punkt = wort('!');
          punkt.position.set(0.05, 1.1, 0.27);
          g.add(punkt);
          return;
        }
        [[3, 0.22], [2, 0.66], [1, 1.1]].forEach(([n, y], r) => {
          for (let i = 0; i < n; i++) {
            const x = (i - (n - 1) / 2) * 0.72;
            l.push(setze(kiste(0.68, 0.42, 0.5, f[(i + r) % 2], 0.06), [x, y, 0]));
            const s = schild(schrift([['2', '3', '1'], ['5', '4'], ['9']][r][i], '#ffffff', '#a8402a'), 0.42);
            s.position.set(x, y, 0.34);
            g.add(s);
          }
        });
      },
      '📐'(g, l) { // Geometrie: Geodreieck, davor Würfel, Pyramide, Zylinder und ein Würfelnetz
        const tex = male(256, 136, (c, w, h) => {
          c.clearRect(0, 0, w, h);
          c.fillStyle = '#7fd4f5'; c.strokeStyle = '#1f6fae'; c.lineWidth = 6; c.lineJoin = 'round';
          c.beginPath(); c.moveTo(6, h - 6); c.lineTo(w - 6, h - 6); c.lineTo(w / 2, 8); c.closePath(); c.fill(); c.stroke();
          c.lineWidth = 3;
          for (let i = -9; i <= 9; i++) { c.beginPath(); c.moveTo(w / 2 + i * 11, h - 8); c.lineTo(w / 2 + i * 11, h - (i % 5 ? 17 : 25)); c.stroke(); }
          c.beginPath(); c.arc(w / 2, h - 8, 62, Math.PI, 0); c.stroke();
          c.beginPath(); c.moveTo(w / 2, h - 8); c.lineTo(w / 2, 24); c.stroke();
        });
        const drei = new T.Mesh(new T.PlaneGeometry(2.1, 1.12), new T.MeshBasicMaterial({ map: tex, color: '#efefef', transparent: true, side: T.DoubleSide }));
        drei.position.set(0, 1.42, -0.18);
        g.add(drei);
        l.push(setze(kiste(1.9, 0.14, 0.4, '#a86a36', 0.04), [0, 0.8, -0.25]));
        [-0.75, 0.75].forEach((x) => l.push(setze(zylinder(0.07, 0.09, 0.78, 8, '#8a5a2a'), [x, 0, -0.25])));
        l.push(setze(kiste(0.5, 0.5, 0.5, '#2e9bff', 0.03), [-0.62, 0.25, 0.35], [0, 0.5, 0]));
        l.push(setze(zylinder(0.24, 0.24, 0.52, 20, '#2fbf5a'), [0.05, 0, 0.4]));
        l.push(setze(faerbe(flach(new T.ConeGeometry(0.36, 0.56, 4)), '#ff9a2e'), [0.68, 0.28, 0.35], [0, 0.6, 0]));
        [[-1.5, 0], [-0.5, 0], [0.5, 0], [1.5, 0], [-0.5, 1], [-0.5, -1]].forEach(([x, z]) => l.push(setze(kiste(0.19, 0.03, 0.19, z ? '#ffd23f' : '#ff7a6e', 0.01), [0.1 + x * 0.2, 0.02, 0.92 + z * 0.2])));
      },
      '🗃️'(g, l) { // Wortarten und Fälle: Karteischrank mit vier Schubladen, eine steht offen
        l.push(setze(kiste(1.5, 1.6, 0.7, '#8d5a34', 0.06), [0, 0.92, -0.1]));
        l.push(setze(kiste(1.64, 0.12, 0.84, '#6b4226', 0.04), [0, 1.76, -0.1]));
        [-0.6, 0.6].forEach((x) => l.push(setze(kiste(0.16, 0.16, 0.6, '#6b4226', 0.03), [x, 0.08, -0.1])));
        [['wer?', '#3b7dd8', -1, 1.3], ['wessen?', '#ef8a34', 1, 1.3], ['wem?', '#7c5cd6', -1, 0.56], ['wen?', '#22a559', 1, 0.56]].forEach(([frage, f, s, y], i) => {
          const vor = i === 3 ? 0.4 : 0, x = s * 0.36;
          l.push(setze(kiste(0.66, 0.66, 0.1, f, 0.04), [x, y, 0.28 + vor]));
          l.push(setze(kugel(0.07, '#ffd23f', 10), [x, y - 0.18, 0.36 + vor]));
          const t = wort(frage);
          t.scale.setScalar(0.85);
          t.position.set(x, y + 0.1, 0.345 + vor);
          g.add(t);
          if (!vor) return;
          l.push(setze(kiste(0.58, 0.4, 0.42, '#c79a63', 0.02), [x, y - 0.08, 0.26 + vor / 2]));
          [0, 1, 2, 3].forEach((k) => l.push(setze(kiste(0.5, 0.36, 0.025, k % 2 ? '#ffe08a' : '#fffaf0', 0.01), [x, y + 0.2 + (k % 2) * 0.05, 0.31 + k * 0.08], [-0.08, 0, 0])));
        });
        [['#ff4f5e', -0.5], ['#fffaf0', -0.2]].forEach(([f, x], i) => l.push(setze(kiste(0.26, 0.2 + i * 0.05, 0.4, f, 0.03), [x, 1.92 + i * 0.02, -0.1], [0, 0.2, 0])));
      },
      '📓'(g, l) { // Schreibheft: ein Ringheft mit Schild steht angelehnt, davor liegt der Füller
        const neig = [-0.16, 0.18, 0], heft = [];
        heft.push(kiste(1.5, 1.86, 0.07, '#2f3f7a', 0.03));
        heft.push(setze(kiste(1.38, 1.76, 0.2, '#fffaf0', 0.02), [0.05, 0, 0.12]));
        heft.push(setze(kiste(1.5, 1.86, 0.06, '#3f55a8', 0.03), [0, 0, 0.25]));
        for (let i = 0; i < 8; i++) heft.push(setze(faerbe(flach(new T.TorusGeometry(0.15, 0.03, 6, 14)), '#cfd6e4'), [-0.75, -0.75 + i * 0.214, 0.12], [Math.PI / 2, 0, 0]));
        heft.push(setze(kiste(0.12, 1.86, 0.075, '#f0b93a', 0.01), [0.5, 0, 0.255])); // Gummiband
        l.push(setze(fuege(heft), [-0.1, 0.96, -0.25], neig));
        const schildchen = male(256, 160, (c, w, h) => {
          c.fillStyle = '#fffdf4'; c.fillRect(0, 0, w, h);
          c.strokeStyle = '#f0b93a'; c.lineWidth = 10; c.strokeRect(5, 5, w - 10, h - 10);
          c.strokeStyle = '#9fb0d8'; c.lineWidth = 4;
          [62, 96, 130].forEach((y) => { c.beginPath(); c.moveTo(26, y); c.lineTo(w - 26, y); c.stroke(); });
          c.strokeStyle = '#2f3f7a'; c.lineWidth = 7; c.lineCap = 'round';
          c.beginPath(); for (let x = 32; x <= 196; x += 3) c.lineTo(x, 50 + Math.sin(x * 0.19) * 11); c.stroke();
          c.beginPath(); for (let x = 32; x <= 140; x += 3) c.lineTo(x, 85 + Math.sin(x * 0.21) * 9); c.stroke();
        });
        const vorn = new T.Mesh(new T.PlaneGeometry(0.86, 0.54), new T.MeshBasicMaterial({ map: schildchen, color: '#efefef' }));
        vorn.position.set(-0.12, 0.36, 0.3);
        const lage = new T.Group();
        lage.position.set(-0.1, 0.96, -0.25); lage.rotation.set(neig[0], neig[1], neig[2]);
        lage.add(vorn);
        g.add(lage);
        const fueller = [setze(zylinder(0.085, 0.085, 0.72, 14, '#c0392f'), [0, 0, 0]), setze(zylinder(0.07, 0.07, 0.26, 14, '#2a2a46'), [0, 0.72, 0]), setze(kegel(0.07, 0.24, 14, '#f0b93a'), [0, 0.98, 0]), setze(kiste(0.03, 0.4, 0.05, '#f0b93a', 0.01), [0, 0.22, 0.09])];
        l.push(setze(fuege(fueller), [0.62, 0.1, 0.72], [0, -0.5, Math.PI / 2 - 0.03]));
      },
    };
    const info3 = (a, b) => a + '+' + b;

    function formen(g) {
      const teile = new T.Group();
      const liste = [
        [new T.SphereGeometry(0.34, 18, 12), '#ff4f5e'],
        [new T.addons.RoundedBoxGeometry(0.56, 0.56, 0.56, 2, 0.08), '#2e9bff'],
        [new T.ConeGeometry(0.4, 0.62, 4), '#ffc21f'],
        [new T.TorusGeometry(0.28, 0.13, 10, 20), '#2fbf5a'],
      ].map(([g0, f]) => { const m = netz(faerbe(flach(g0), f), hell, { schatten: true }); teile.add(m); return m; });
      g.add(teile);
      g.add(netz(fuege([zylinder(0.55, 0.68, 0.28, 16, '#e8dcc0'), setze(kugel(0.2, '#ffffff', 12), [0, 0.42, 0])]), glanz, { schatten: true }));
      api.animiere((dt, t) => {
        const tt = still ? 0.6 : t;
        liste.forEach((m, i) => {
          const a = tt * 0.55 + (i / liste.length) * TAU;
          m.position.set(Math.cos(a) * 1.0, 1.05 + Math.sin(tt * 1.7 + i * 1.6) * 0.16, Math.sin(a) * 0.55);
          m.rotation.set(tt * 0.7 + i, tt * 0.9 + i * 2, 0);
        });
      });
    }
    function staffelei(g, l, bild) {
      [[-0.6, 0.25], [0.6, 0.25], [0, -0.6]].forEach(([x, z]) => l.push(rohr([[x, 0, z], [x * 0.15, 1.9, -0.05]], 0.05, '#a86a36', 4, 6)));
      l.push(setze(kiste(1.62, 1.16, 0.08, '#c98a4c', 0.03), [0, 1.18, 0.1], [-0.12, 0, 0]));
      l.push(setze(kiste(1.74, 0.1, 0.2, '#a86a36', 0.03), [0, 0.56, 0.22]));
      const tex = male(256, 180, (c, w, h) => { c.fillStyle = '#fffdf6'; c.fillRect(0, 0, w, h); c.lineCap = 'round'; c.lineJoin = 'round'; bild(c, w, h); });
      const blatt = tafel(tex, 1.46, 1.02);
      blatt.position.set(0, 1.185, 0.15);
      blatt.rotation.x = -0.12;
      g.add(blatt);
      stifte(l, 1.15);
    }
    function stifte(l, weit = 0) {
      const stift = (f, x, z, neig, k = 1) => l.push(setze(fuege([zylinder(0.13, 0.13, 0.9, 6, f), setze(kegel(0.13, 0.26, 6, '#f0d2a4'), [0, 0.9, 0]), setze(kegel(0.055, 0.11, 6, f), [0, 1.05, 0])]), [x, 0, z], [0, 0, neig], k));
      if (weit) { stift('#ff4f5e', -weit, 0.35, 0.2, 0.8); stift('#2fbf5a', weit, 0.3, -0.16, 0.8); return; }
      stift('#ff4f5e', -0.6, 0.0, 0.14, 1.25);
      stift('#ffc21f', -0.1, -0.2, -0.03, 1.5);
      stift('#2fbf5a', 0.4, 0.0, -0.12, 1.2);
      stift('#2e9bff', 0.8, 0.25, -0.32);
      l.push(setze(kiste(0.6, 0.28, 0.36, '#ff86b8', 0.1), [-0.3, 0.15, 0.6], [0, 0.3, 0]));
    }
    function stand(l) {
      [-0.95, 0.95].forEach((x) => [-0.45, 0.35].forEach((z) => l.push(setze(zylinder(0.055, 0.065, 1.55, 8, '#a86a36'), [x, 0, z]))));
      l.push(setze(kiste(2.15, 0.5, 0.95, '#c98a4c', 0.05), [0, 0.45, -0.05]));
      for (let i = 0; i < 6; i++) l.push(setze(kiste(0.37, 0.08, 1.25, i % 2 ? '#ffffff' : '#e8453c', 0.03), [-0.93 + i * 0.372, 1.66, -0.05], [0.28, 0, 0]));
      [-0.7, -0.45, -0.57].forEach((x, i) => apfel(l, x, 0.82 + (i === 2 ? 0.2 : 0), 0.15, 0.15));
      [0.0, 0.26].forEach((x) => l.push(setze(kugel(0.17, '#ff9a2e', 12), [x, 0.86, 0.1], [0, 0, 0], [1.15, 0.8, 1.15])));
      [0.6, 0.78].forEach((x) => l.push(setze(kegel(0.09, 0.4, 8, '#ff7a1f'), [x, 0.8, 0.2], [Math.PI / 2, 0, 0])));
    }
    function uhr(g, l, wecker) {
      const tex = male(256, 256, (c) => {
        c.fillStyle = '#fffdf6'; c.beginPath(); c.arc(128, 128, 126, 0, TAU); c.fill();
        c.fillStyle = '#2a2a46'; c.font = `700 34px ${W.font || 'sans-serif'}`; c.textAlign = 'center'; c.textBaseline = 'middle';
        for (let i = 1; i <= 12; i++) { const a = (i / 12) * TAU; c.fillText(String(i), 128 + Math.sin(a) * 98, 130 - Math.cos(a) * 98); }
        c.lineCap = 'round';
        c.strokeStyle = '#2e7fd8'; c.lineWidth = 9; c.beginPath(); c.moveTo(128, 128); c.lineTo(128, 52); c.stroke();
        c.strokeStyle = '#e8453c'; c.lineWidth = 14; c.beginPath(); c.moveTo(128, 128); c.lineTo(178, 100); c.stroke();
        c.fillStyle = '#2a2a46'; c.beginPath(); c.arc(128, 128, 10, 0, TAU); c.fill();
      });
      const z = new T.Mesh(new T.CircleGeometry(0.72, 36), new T.MeshBasicMaterial({ map: tex, color: '#f2f2f2' }));
      z.position.set(0, 1.15, 0.2);
      g.add(z);
      const f = wecker ? '#e8453c' : '#a86a36';
      l.push(setze(zylinder(0.85, 0.85, 0.3, 32, f).translate(0, -0.15, 0), [0, 1.15, 0.03], [Math.PI / 2, 0, 0]));
      l.push(setze(faerbe(flach(new T.TorusGeometry(0.76, 0.07, 8, 36)), '#ffd23f'), [0, 1.15, 0.2]));
      if (wecker) {
        [-1, 1].forEach((s) => { l.push(setze(kugel(0.24, '#ffd23f', 16), [s * 0.55, 1.95, 0], [0, 0, -s * 0.6], [1, 0.7, 1])); l.push(setze(zylinder(0.06, 0.09, 0.4, 8, '#3a3a52'), [s * 0.45, 0.1, 0], [0, 0, -s * 0.4])); });
      } else { stamm(l, 0, 0, 0.4, 0.3); l.push(setze(faerbe(flach(new T.ConeGeometry(0.7, 0.4, 4)), '#e8453c'), [0, 2.1, 0.03], [0, Math.PI / 4, 0], [1, 1, 0.45])); }
    }

    /* Geschenk mit dem Zeichen des Spiels, falls ein neues Zeichen noch keinen Bauplan hat */
    function geschenk(g, l, info) {
      if (info.icon) {
        const z = schild(schrift(info.icon), 0.95);
        z.position.set(0, 1.85, 0);
        g.add(z);
        schwebe(z, 0.09, 1.8);
      }
      l.push(setze(kiste(1.0, 0.85, 1.0, '#8b5cf6', 0.08), [0, 0.43, 0]));
      l.push(setze(kiste(1.06, 0.2, 1.06, '#a97cff', 0.06), [0, 0.95, 0]));
      l.push(kiste(0.18, 1.08, 1.08, '#ffd23f', 0.03).translate(0, 0.54, 0), kiste(1.08, 1.08, 0.18, '#ffd23f', 0.03).translate(0, 0.54, 0));
      [-1, 1].forEach((s) => l.push(setze(faerbe(flach(new T.TorusGeometry(0.2, 0.07, 8, 18)), '#ffd23f'), [s * 0.18, 1.2, 0], [0, 0, s * 0.7])));
    }

    return {
      zeichen: Object.keys(PLAN),
      baue(info) {
        const g = new T.Group();
        const l = [];
        (PLAN[info.icon] || geschenk)(g, l, info);
        if (l.length) g.add(netz(fuege(l), glanz, { schatten: true }));
        return g;
      },
    };
  };
})();
