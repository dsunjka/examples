/* ==========================================================================
   3D-Reise, Kapitel „eis“: die Schneewelt.
   Vertrag: js/world3d/reise/engine.js, Baukasten: js/world3d/reise/welt.js.

   Glitzernder Schnee unter Polarlicht, verschneite Tannen, Iglus mit warmem
   Licht, Schneemänner, Eiskristalle, ein Eisteich mit Pinguinen; am Wegende
   der große Eispalast. Pinguine, Eisbären, Hasen.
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

    function iglu() {
      const kalt = (x, y) => (Math.floor(y * 4.2) % 2 ? '#f6fbff' : '#dcecfc');
      const g = B.gruppe(B.bau([faerbe(flach(new T.SphereGeometry(2, 22, 10, 0, TAU, 0, Math.PI / 2)), kalt), setze(faerbe(flach(new T.CylinderGeometry(0.85, 0.85, 1.3, 16, 1, false, -Math.PI / 2, Math.PI).rotateX(-Math.PI / 2)), kalt), [0, 0, 2.1])], B.M.glanz));
      g.add(B.leuchten([setze(faerbe(flach(new T.CircleGeometry(0.66, 16, 0, Math.PI)), '#ffc860'), [0, 0, 2.76]), setze(kugel(0.24, '#ffdc80', 10), [-1.25, 0.95, 1.4], [0, -0.7, 0], [1, 1, 0.35])], '#ff9a2a'));
      return g;
    }
    function schneemann() {
      return B.bau([
        setze(kugel(0.62, '#fbfdff', 16), [0, 0.55, 0]), setze(kugel(0.46, '#fbfdff', 16), [0, 1.35, 0]), setze(kugel(0.33, '#fbfdff', 16), [0, 1.98, 0]),
        setze(kegel(0.07, 0.34, 8, '#ff8a1f').rotateX(Math.PI / 2), [0, 1.98, 0.3]),
        setze(kugel(0.045, '#2a2a3a', 8), [-0.11, 2.08, 0.29]), setze(kugel(0.045, '#2a2a3a', 8), [0.11, 2.08, 0.29]),
        ...[1.55, 1.3, 1.05].map((y) => setze(kugel(0.055, '#2a2a3a', 8), [0, y, 0.45 - Math.abs(y - 1.35) * 0.2])),
        setze(faerbe(flach(new T.TorusGeometry(0.29, 0.085, 6, 18).rotateX(Math.PI / 2)), '#e8353c'), [0, 1.73, 0]),
        setze(kiste(0.16, 0.55, 0.08, '#e8353c', 0.03), [0.2, 1.5, 0.36], [-0.2, 0, 0.2]),
        setze(zylinder(0.36, 0.36, 0.06, 16, '#2a3a7a'), [0, 2.22, 0]), setze(zylinder(0.22, 0.24, 0.42, 16, '#2a3a7a'), [0, 2.26, 0]),
        setze(rohr([[0.5, 1.45, 0], [0.95, 1.75, 0.05]], 0.035, '#8a5a32', 2, 5), [0, 0, 0]), setze(rohr([[-0.5, 1.45, 0], [-0.95, 1.6, 0.05]], 0.035, '#8a5a32', 2, 5), [0, 0, 0]),
      ]);
    }
    /** wehendes Polarlicht: Bänder hoch am Himmel */
    function polarlicht() {
      ['#4affc0', '#6ac8ff', '#c88aff'].forEach((farbe, i) => {
        const g = new T.PlaneGeometry(90, 13, 40, 1);
        const tex = api.textur(8, 64, (c) => { const gr = c.createLinearGradient(0, 0, 0, 64); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.7, 'rgba(255,255,255,0.9)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = gr; c.fillRect(0, 0, 8, 64); });
        const m = new T.Mesh(g, new T.MeshBasicMaterial({ map: tex, color: farbe, transparent: true, opacity: 0.42, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, fog: false }));
        m.frustumCulled = false;
        api.add(m);
        const p = g.attributes.position, x0 = Float32Array.from(p.array);
        const wehe = (t) => {
          for (let k = 0; k < p.count; k++) {
            const x = x0[k * 3];
            p.setY(k, x0[k * 3 + 1] + Math.sin(x * 0.11 + t * 0.35 + i * 2) * 3.2 + Math.sin(x * 0.27 - t * 0.5) * 1.1);
            p.setZ(k, Math.cos(x * 0.09 + t * 0.2 + i) * 5);
          }
          p.needsUpdate = true;
          // das Licht zieht mit, damit es immer am Horizont steht
          m.position.set((i - 1) * 16, 22 + i * 5, -api.sicht() - 95 - i * 6);
        };
        wehe(0);
        api.animiere((dt, t) => wehe(W.reducedMotion ? 0 : t));
      });
    }

    function wahrzeichen() {
      const g = new T.Group();
      const turm = (x, z, r, h) => [
        setze(verlauf(zylinder(r, r * 1.15, h, 10, '#fff'), '#8ac8f4', '#eaf8ff', 0, h), [x, 0, z]),
        setze(kegel(r * 1.4, r * 2.8, 10, '#5aa8f0'), [x, h, z]),
        setze(kugel(r * 0.22, '#ffffff', 8), [x, h + r * 2.85, z]),
      ];
      const l = [...turm(0, -1, 2.6, 13), ...turm(-5.6, 0, 1.7, 9), ...turm(5.6, 0, 1.7, 9), ...turm(-9.4, 1.5, 1.2, 6), ...turm(9.4, 1.5, 1.2, 6)];
      l.push(setze(kiste(13, 6.4, 3, '#cdeaff', 0.3), [0, 3.2, 0]));
      for (let x = -6; x <= 6; x += 1.5) l.push(setze(faerbe(flach(new T.OctahedronGeometry(0.55, 0)), '#eaf8ff'), [x, 6.9, 1.4], [0, 0, 0], [0.8, 1.6, 0.8]));
      g.add(netz(fuege(l), B.M.fern));
      const hell = [setze(kiste(2.6, 3.4, 0.3, '#ffe0a0', 1.2), [0, 1.7, 1.55])];
      [[-4, 4], [4, 4], [-5.6, 7], [5.6, 7], [0, 9], [-1.4, 4.6], [1.4, 4.6], [0, 12]].forEach(([x, y]) => hell.push(setze(kugel(0.42, '#ffe9a8', 10), [x, y, Math.abs(x) < 2 ? (y > 7 ? 1.7 : 1.6) : 1.65], [0, 0, 0], [0.8, 1.3, 0.4])));
      g.add(netz(fuege(hell), B.M.fernLicht, { empfang: false }));
      return g;
    }

    function bauen() {
      const ende = api.ende;
      const s1 = B.ort(0), s2 = B.ort(2), s3 = B.ort(4), s4 = B.ort(5);
      B.stelle(iglu(), s1 + 2, -9, { r: 3.4, dreh: 0.7 });
      B.stelle(schneemann(), s1 - 1, 5.6, { r: 1.4, dreh: -0.5, skala: 1.1 });
      B.teich(s2, 8.6, 3.4, { tief: '#3a8ac8', flach: '#bfeaff' });
      B.stelle(iglu(), s3 + 1, 9.4, { r: 3.4, dreh: -0.8 });
      B.stelle(schneemann(), s3 - 2, -5.8, { r: 1.4, dreh: 0.6, skala: 1.25 });
      B.stelle(iglu(), s4 + 4, -9.6, { r: 3.4, dreh: 0.7 });
      B.laternen({ abstand: 17, licht: '#9ff0ff', pfahl: '#4a5a8a' });
      polarlicht();

      // Bewohner
      B.herde('pinguin', s2, 6.6, 3, { hoehe: 1.25, radius: 0.8 });
      B.tier('pinguin', s2 + 1, 9.2, { hoehe: 1.1, frei: 0.1 });
      [[13, -4.6], [15.2, 5.0], [s3 + 3, -4.6], [ende - 20, 4.8]].forEach(([s, off]) => B.tier('pinguin', s, off, {
        hoehe: 1.45, radius: 0.85,
        update(dt, t, b) { if (!W.reducedMotion) b.figur.rotation.z = Math.sin(t * 3 + s) * 0.07; },
      }));
      B.tier('eisbaer', s1 + 5, 7, { hoehe: 2.2, radius: 1.3, hop: 0.35 });
      B.tier('eisbaer', s4, 7.4, { hoehe: 2.0, radius: 1.3, hop: 0.35 });
      B.tier('hase', ende - 13, -4, { hoehe: 1.1 });

      // verschneite Wälder, Berge, Eiskristalle
      B.berge({ liste: [[40, -50, 18, 18], [80, 54, 22, 22], [ende + 66, 36, 20, 24], [ende + 72, -40, 22, 22]], farbe: '#7a9ac8' });
      const t1 = B.tanne(['#1f5a70', '#5aa8a8'], { schnee: true }), t2 = B.tanne(['#245a7a', '#6ab4b8'], { schnee: true, seg: 9 });
      B.waldband({ nah: [t1, t2], mittel: [B.tanne(['#2a5a7a', '#5aa0b0'], { schnee: true, seg: 8 })], fern: [B.tanne(['#3a6a8a', '#7ab0c0'], { schnee: true, seg: 6 })], n: [30, 64, 90], d: [[9, 15], [17, 30], [31, 46]], toene: ['#ffffff', '#e8f4ff', '#d8f8ff'] });
      B.pflanze(B.kristall(['#4aa8f0', '#e8fbff']), B.M.glanz, { n: 56, dMin: 2.3, dMax: 12, luft: 3, frei: 0.5, skala: [0.6, 1.6], name: 'kristall', stueck: 60 });
      B.pflanze(B.fels('#ffffff', '#a8bcd8', 1, 9), B.M.stein, { n: 46, dMin: 3, dMax: 16, luft: 3, frei: 0.7, skala: [0.5, 2], name: 'fels' });
      // Schneewehen
      B.pflanze(faerbe(setze(blob(0.5, 2, 0.14, 3), [0, 0, 0], [0, 0, 0], [1.6, 0.5, 1.2]), '#f4f9ff'), B.M.fest, { n: 130, dMin: 1.9, dMax: 12, luft: 1.5, frei: 0.4, skala: [0.5, 1.5], name: 'schnee', stueck: 44, hebe: -0.05 });
      B.kiesel(['#ffffff', '#d8ecff', '#bfe0ff'], B.fels('#ffffff', '#c8dcf4', 0, 2));
      B.luft({ schnee: 240, pollen: 0, falter: 0, strahlen: false, gluehen: 30, funkelFarbe: '#bff4ff' });
    }

    return {
      himmel: { oben: '#101a4a', mitte: '#2e4a94', horizont: '#9ac0e8', sonne: [0.35, 0.3, -0.88], sonnenFarbe: '#e8f0ff', wolken: 0.15, sterne: 0.9 },
      nebel: { farbe: '#a8c4e8', nah: 34, fern: 118 },
      licht: { himmel: '#cfe0ff', boden: '#8aa0d0', hemi: 1.6, sonne: 1.7, sonnenFarbe: '#e4ecff', stand: [-12, 22, 10], belichtung: 0.92, glanz: 0.22 },
      gelaende: {
        gras: ['#8fa8d8', '#b8ceee', '#dcE8fa'], huegel: 4.2,
        farbe(c, x, z) { c.offsetHSL(0, 0, Math.sin(x * 0.7 + Math.sin(z * 0.3) * 2) * 0.02); },
      },
      weg: { farbe: '#6f8cc0', fleck: '#5a74a8', rand: '#e8f2ff' },
      gastgeber: ['pinguin', 'eisbaer'],
      schenker: 'pinguin',
      markeAbstand: 28, markeRadius: 13,
      wahrzeichen,
      podest: B.podest('eis'),
      tor: B.tor('eis'),
      portal: ['#ffffff', '#6ae0ff'],
      truhe() {
        const g = new T.Group();
        const k = B.kristall(['#4aa8f0', '#e8fbff']);
        [[-3.0, -0.6, 1.5], [3.0, -0.9, 1.8], [2.3, -2.1, 1.1], [-2.2, -2, 1.2]].forEach(([x, z, s]) => { const m = netz(k, B.M.glanz, { schatten: true }); m.position.set(x, 0, z); m.scale.setScalar(s); g.add(m); });
        return g;
      },
      bauen,
    };
  }

  W.register('reiseThema', 'eis', baue);
})();
