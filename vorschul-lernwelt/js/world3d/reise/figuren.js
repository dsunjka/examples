/* ==========================================================================
   3D-Reise: die Figuren (alle selbst modelliert, im selben runden Stil wie Flo)
   → W.reiseFiguren(api) liefert { mache(name, opts), namen }.

   Jede Figur steht mit den Füßen im Ursprung und blickt nach +z. Sie hat große
   Augen mit Glanzpunkt, Bäckchen und meist einen Arm (Flügel, Flosse, Schere)
   zum Winken.

     mache(name) → { gruppe, hoehe, schwebt, winke(sekunden), tick(dt, t) }

   tick bewegt Blinzeln, Kopf, Winken, Schwanz und Flügel; W.reducedMotion
   hält sie fast still. Wenige Zeichenaufrufe: Leib, Kopf, Augen, Arm.
   ========================================================================== */
(function () {
  'use strict';
  const W = window.LT && window.LT.w3d;
  if (!W) return;
  const TAU = Math.PI * 2;

  W.reiseFiguren = function (api) {
    const { T, geo, netz, stoff } = api;
    const { kugel, blob, zylinder, kegel, kiste, rohr, faerbe, verlauf, setze, fuege, flach } = geo;
    const V3 = (x, y, z) => new T.Vector3(x, y, z);
    const haut = stoff({ rand: 0.4, randFarbe: '#ffffff' });
    const gluehen = stoff({ rand: 0.5, leuchten: 0.9, leuchtFarbe: '#ffb338' });
    const still = W.reducedMotion;

    /* ---------- Gesicht ---------- */
    /** Auge: Weiß, dunkle Pupille, zwei Glanzpunkte (x, y, z = Mitte, r = Größe) */
    const auge = (l, x, y, z, r) => {
      l.push(setze(kugel(r, '#ffffff', 12), [x, y, z], [0, 0, 0], [1, 1.08, 0.55]));
      l.push(setze(kugel(r * 0.66, '#2a1b2e', 10), [x * 0.96, y - r * 0.04, z + r * 0.42], [0, 0, 0], [1, 1.12, 0.5]));
      l.push(setze(kugel(r * 0.22, '#ffffff', 6), [x * 0.96 + r * 0.22, y + r * 0.26, z + r * 0.73]));
      l.push(setze(kugel(r * 0.1, '#ffffff', 5), [x * 0.96 - r * 0.2, y - r * 0.28, z + r * 0.72]));
    };
    const backe = (l, x, y, z, r, dreh = 0) => l.push(setze(kugel(r, '#ff8fa3', 10), [x, y, z], [0, dreh, 0], [1.2, 0.75, 0.32]));
    /** Lächeln: Bogen unter der Nase */
    const mund = (l, y, z, r, farbe = '#5a2430', dick = 0.2) => l.push(setze(faerbe(flach(new T.TorusGeometry(r, r * dick, 5, 12, Math.PI * 0.8)), farbe), [0, y, z], [0, 0, Math.PI * 1.1]));

    /**
     * Figur aus Teilen. o = { leib: [geo], kopf: [geo], kopfOrt: [x,y,z], augen: [geo] (relativ zu kopfOrt + augeY),
     * augeY, arme: [{ ort, teile, seite }], fluegel: [{ ort, teile, seite }], schwanz: { ort, teile }, hoehe, stoff }
     */
    function figur(o) {
      const g = new T.Group();
      const m = o.stoff || haut;
      if (o.leib) g.add(netz(fuege(o.leib), m, { schatten: true }));
      const kopf = new T.Group();
      const ko = o.kopfOrt || [0, 0, 0];
      kopf.position.set(ko[0], ko[1], ko[2]);
      if (o.kopf) kopf.add(netz(fuege(o.kopf), m, { schatten: true }));
      let augen = null;
      if (o.augen) {
        augen = netz(fuege(o.augen), m);
        augen.position.y = o.augeY || 0;
        kopf.add(augen);
      }
      g.add(kopf);
      const gelenk = (a) => {
        const d = new T.Group();
        d.position.set(a.ort[0], a.ort[1], a.ort[2]);
        d.add(netz(fuege(a.teile), a.stoff || m, { schatten: !!a.schatten }));
        g.add(d);
        return { d, seite: a.seite || 1 };
      };
      const arm = o.arm ? gelenk(o.arm) : null;
      const fluegel = (o.fluegel || []).map(gelenk);
      const schwanz = o.schwanz ? gelenk(o.schwanz) : null;
      const ph = Math.random() * 10;
      let winkt = 0;
      return {
        gruppe: g, kopf, augen, hoehe: o.hoehe || 1.3, schwebt: o.schwebt || 0,
        winke(sek = 1.8) { winkt = Math.max(winkt, sek); },
        tick(dt, t) {
          // nur ganz kurz: ein länger stehender Lidschlitz sieht mürrisch aus
          if (augen) augen.scale.y = !still && (t + ph) % 3.7 < 0.07 ? 0.12 : 1;
          if (!still) {
            kopf.rotation.y = Math.sin((t + ph) * 0.62) * 0.16;
            kopf.rotation.z = Math.sin((t + ph) * 0.41) * 0.07;
            if (schwanz) schwanz.d.rotation.y = Math.sin((t + ph) * 3.1) * 0.35;
            fluegel.forEach((f, i) => { f.d.rotation.z = f.seite * (0.12 + Math.sin(t * (o.schlag || 2.2) + i * 0.01 + ph) * (o.weite || 0.1) + (winkt > 0 ? 0.5 + 0.4 * Math.sin(t * 16) : 0)); });
            if (o.atmen !== false) g.scale.y = (o.masse || 1) * (1 + Math.sin((t + ph) * 2.3) * 0.015);
          }
          if (winkt > 0) winkt = Math.max(0, winkt - dt);
          if (arm) {
            const ziel = winkt > 0 ? arm.seite * (1.9 + (still ? 0 : Math.sin(t * 11) * 0.45)) : 0;
            arm.d.rotation.z += (ziel - arm.d.rotation.z) * Math.min(1, dt * 9 + (dt ? 0 : 1));
          }
          if (o.extra) o.extra(dt, t);
        },
      };
    }
    /** Arm: kurze Keule, hängt am Schultergelenk nach unten außen */
    const armTeile = (farbe, hand, laenge = 0.3, dick = 0.075, seite = 1) => [
      rohr([[0, 0, 0], [seite * laenge * 0.45, -laenge * 0.55, 0.04], [seite * laenge * 0.6, -laenge, 0.07]], (k) => dick * (1 - 0.15 * k), farbe, 6, 7),
      setze(kugel(dick * 1.15, hand || farbe, 10), [seite * laenge * 0.6, -laenge, 0.07]),
    ];
    const beine = (l, farbe, fuss, x, z, hoch, dick) => [[x, z], [-x, z], [x, -z], [-x, -z]].forEach(([bx, bz]) => {
      l.push(setze(zylinder(dick, dick * 0.85, hoch, 8, farbe), [bx, 0, bz]));
      l.push(setze(kugel(dick * 1.1, fuss, 8), [bx, dick * 0.5, bz + dick * 0.3], [0, 0, 0], [1, 0.62, 1.2]));
    });

    /* ==================================================================
       Die Tiere
       ================================================================== */
    const BAU = {
      eule() {
        const leib = [
          setze(faerbe(kugel(0.5, '#fff', 20), (x, y, z) => (z > 0.2 && y < 0.14 ? (Math.sin(y * 34) * Math.sin(x * 22 + 1) > 0.35 ? '#c9a06a' : '#f4dfb6') : '#8a5a3a')), [0, 0.55, 0], [0, 0, 0], [1, 1.12, 0.92]),
          setze(kugel(0.13, '#f2a12c', 8), [0.17, 0.02, 0.18], [0, 0, 0], [1, 0.5, 1.4]),
          setze(kugel(0.13, '#f2a12c', 8), [-0.17, 0.02, 0.18], [0, 0, 0], [1, 0.5, 1.4]),
          setze(kegel(0.16, 0.4, 7, '#6b4229'), [0, 0.3, -0.42], [-2.2, 0, 0], [1.4, 1, 0.5]),
        ];
        const kopf = [
          setze(kugel(0.48, '#96633f', 20), [0, 0.14, 0], [0, 0, 0], [1.08, 0.92, 0.95]),
          setze(kugel(0.24, '#f7e6c2', 14), [0.18, 0.15, 0.31], [0, 0.3, 0], [1, 1.05, 0.6]),
          setze(kugel(0.24, '#f7e6c2', 14), [-0.18, 0.15, 0.31], [0, -0.3, 0], [1, 1.05, 0.6]),
          setze(kegel(0.09, 0.2, 8, '#ffa726'), [0, 0.06, 0.46], [2.6, 0, 0]),
          setze(kegel(0.11, 0.32, 7, '#6b4229'), [0.33, 0.45, 0], [0, 0, -0.55]),
          setze(kegel(0.11, 0.32, 7, '#6b4229'), [-0.33, 0.45, 0], [0, 0, 0.55]),
        ];
        const augen = [];
        auge(augen, 0.18, 0, 0.43, 0.14);
        auge(augen, -0.18, 0, 0.43, 0.14);
        const fl = (s) => ({ ort: [s * 0.45, 0.86, 0], seite: s, schatten: true, teile: [
          setze(verlauf(kugel(0.3, '#fff', 12), '#5f3a24', '#8a5a3a'), [s * 0.04, -0.34, 0], [0, 0, s * 0.14], [0.42, 1.25, 0.82]),
          setze(kegel(0.09, 0.28, 6, '#5f3a24'), [s * 0.09, -0.62, -0.03], [Math.PI, 0, 0], [0.6, 1, 1]),
        ] });
        return figur({ leib, kopf, kopfOrt: [0, 1.12, 0.02], augen, augeY: 0.17, fluegel: [fl(-1), fl(1)], hoehe: 1.75 });
      },

      eichhorn() {
        const F = '#d8702a', H = '#f7dfb8', D = '#a9501c';
        const leib = [
          setze(kugel(0.3, F, 16), [0, 0.34, 0], [0.12, 0, 0], [0.95, 1.18, 0.95]),
          setze(kugel(0.22, H, 14), [0, 0.31, 0.13], [0, 0, 0], [0.85, 1.15, 0.8]),
          setze(kugel(0.14, F, 10), [0.2, 0.16, 0.03], [0, 0, 0], [0.8, 1, 1.25]),
          setze(kugel(0.14, F, 10), [-0.2, 0.16, 0.03], [0, 0, 0], [0.8, 1, 1.25]),
          setze(kugel(0.085, D, 8), [0.19, 0.05, 0.19], [0, 0, 0], [1, 0.6, 1.4]),
          setze(kugel(0.085, D, 8), [-0.19, 0.05, 0.19], [0, 0, 0], [1, 0.6, 1.4]),
          rohr([[-0.2, 0.46, 0.1], [-0.14, 0.36, 0.28], [-0.05, 0.37, 0.33]], 0.055, F, 5, 6),
          setze(kugel(0.1, '#c98d3f', 10), [-0.02, 0.4, 0.34], [0, 0, 0], [1, 1.2, 1]),
          setze(kugel(0.11, '#7a4a22', 10), [-0.02, 0.49, 0.34], [0, 0, 0], [1, 0.55, 1]),
        ];
        const kopf = [
          kugel(0.27, F, 16),
          setze(kugel(0.15, H, 12), [0, -0.08, 0.16], [0, 0, 0], [1.25, 0.85, 1]),
          setze(kugel(0.045, '#3a1f14', 8), [0, -0.03, 0.31]),
          setze(kegel(0.09, 0.25, 8, F), [0.16, 0.18, -0.02], [0, 0, -0.3], [1, 1, 0.6]),
          setze(kegel(0.09, 0.25, 8, F), [-0.16, 0.18, -0.02], [0, 0, 0.3], [1, 1, 0.6]),
          setze(kegel(0.042, 0.13, 6, D), [0.2, 0.39, -0.02], [0, 0, -0.3]),
          setze(kegel(0.042, 0.13, 6, D), [-0.2, 0.39, -0.02], [0, 0, 0.3]),
          setze(kiste(0.07, 0.07, 0.03, '#ffffff', 0.015), [0, -0.16, 0.27]),
        ];
        backe(kopf, 0.19, -0.05, 0.18, 0.055, 0.6);
        backe(kopf, -0.19, -0.05, 0.18, 0.055, -0.6);
        const augen = [];
        auge(augen, 0.115, 0, 0.215, 0.08);
        auge(augen, -0.115, 0, 0.215, 0.08);
        const schwanz = { ort: [0, 0.22, -0.22], schatten: true, teile: [faerbe(rohr([[0, 0, 0], [0, 0.12, -0.34], [0, 0.55, -0.5], [0, 0.98, -0.36], [0, 1.1, -0.08], [0, 0.95, 0.08]], (k) => 0.07 + 0.22 * Math.sin(Math.PI * Math.pow(k, 0.8)), F, 24, 11), (x, y, z, nx) => (Math.abs(nx) < 0.35 ? '#f0a055' : F))] };
        return figur({ leib, kopf, kopfOrt: [0, 0.76, 0.07], augen, augeY: 0.05, schwanz, arm: { ort: [0.19, 0.48, 0.1], seite: 1, teile: armTeile(F, D, 0.24, 0.06) }, hoehe: 1.3 });
      },

      igel() {
        const leib = [
          setze(kugel(0.36, '#6e4a33', 16), [0, 0.32, -0.04], [0, 0, 0], [1, 0.92, 1.1]),
          setze(kugel(0.24, '#f7dcae', 14), [0, 0.25, 0.24], [0, 0, 0], [1, 1, 0.95]),
        ];
        [0.17, -0.17].forEach((x) => leib.push(setze(kugel(0.09, '#4a3020', 8), [x, 0.05, 0.18], [0, 0, 0], [1, 0.62, 1.3])));
        const auf = V3(0, 1, 0), n = V3(0, 0, 0), q = new T.Quaternion();
        for (let i = 0; i < 130; i++) {
          const k = (i + 0.5) / 130, y = 1 - k * 1.55, r = Math.sqrt(Math.max(0, 1 - y * y)), a = i * 2.39996;
          n.set(Math.cos(a) * r, y, Math.sin(a) * r);
          if (n.z > 0.35 && n.y < 0.8) continue;
          const stachel = kegel(0.05, 0.22, 4, i % 3 ? '#8d6547' : '#e8cfa0');
          q.setFromUnitVectors(auf, V3(n.x, n.y + 0.15, n.z - 0.35).normalize());
          stachel.applyQuaternion(q);
          leib.push(setze(stachel, [n.x * 0.32, 0.32 + n.y * 0.29, -0.04 + n.z * 0.36]));
        }
        const kopf = [
          setze(kegel(0.11, 0.22, 10, '#f7dcae'), [0, -0.03, 0.08], [Math.PI / 2, 0, 0]),
          setze(kugel(0.056, '#2b1c14', 8), [0, -0.02, 0.31]),
          setze(kugel(0.07, '#8a5a3a', 8), [0.18, 0.2, -0.02], [0, 0, 0], [1, 1, 0.5]),
          setze(kugel(0.07, '#8a5a3a', 8), [-0.18, 0.2, -0.02], [0, 0, 0], [1, 1, 0.5]),
        ];
        backe(kopf, 0.15, 0, 0.1, 0.05, 0.5);
        backe(kopf, -0.15, 0, 0.1, 0.05, -0.5);
        const augen = [];
        auge(augen, 0.095, 0, 0.1, 0.065);
        auge(augen, -0.095, 0, 0.1, 0.065);
        return figur({ leib, kopf, kopfOrt: [0, 0.3, 0.36], augen, augeY: 0.09, arm: { ort: [0.2, 0.32, 0.3], seite: 1, teile: armTeile('#f7dcae', '#4a3020', 0.2, 0.05) }, hoehe: 0.9 });
      },

      reh() {
        const F = '#cd8a48', H = '#fbe6c4', D = '#8a5426';
        const leib = [
          setze(kugel(0.34, F, 18), [0, 0.66, -0.06], [0, 0, 0], [0.95, 0.9, 1.35]),
          setze(kugel(0.24, H, 14), [0, 0.6, 0.12], [0, 0, 0], [0.9, 0.85, 1.15]),
          setze(rohr([[0, 0.72, 0.26], [0, 0.95, 0.38], [0, 1.1, 0.4]], (k) => 0.15 - 0.04 * k, F, 6, 10), [0, 0, 0]),
          setze(kugel(0.11, '#ffffff', 10), [0, 0.82, -0.52], [0.4, 0, 0], [0.8, 1.1, 0.8]),
        ];
        beine(leib, F, D, 0.17, 0.25, 0.52, 0.062);
        [[0.16, 0.9, -0.1], [-0.19, 0.87, -0.22], [0.06, 0.95, -0.3], [-0.08, 0.96, -0.02], [0.24, 0.78, -0.32]].forEach(([x, y, z]) => leib.push(setze(kugel(0.045, '#fff3dc', 8), [x, y, z], [0, 0, 0], [1, 0.45, 1])));
        const kopf = [
          setze(kugel(0.27, F, 18), [0, 0.06, 0], [0, 0, 0], [1.02, 0.98, 0.95]),
          setze(kugel(0.16, H, 14), [0, -0.05, 0.2], [0, 0, 0], [0.95, 0.75, 1.05]),
          setze(kugel(0.055, '#3a1f14', 10), [0, 0.0, 0.37], [0, 0, 0], [1.2, 0.85, 0.8]),
          setze(kegel(0.04, 0.16, 7, '#a9743c'), [0.09, 0.3, -0.02], [0, 0, -0.25]),
          setze(kegel(0.04, 0.16, 7, '#a9743c'), [-0.09, 0.3, -0.02], [0, 0, 0.25]),
        ];
        [-1, 1].forEach((s) => {
          kopf.push(setze(kugel(0.13, F, 12), [s * 0.31, 0.2, -0.04], [0, 0, -s * 0.75], [0.62, 1.45, 0.35]));
          kopf.push(setze(kugel(0.09, '#ffc2b4', 10), [s * 0.31, 0.2, 0.0], [0, 0, -s * 0.75], [0.55, 1.35, 0.3]));
        });
        mund(kopf, -0.075, 0.358, 0.045);
        backe(kopf, 0.19, -0.02, 0.17, 0.055, 0.6);
        backe(kopf, -0.19, -0.02, 0.17, 0.055, -0.6);
        const augen = [];
        auge(augen, 0.12, 0, 0.2, 0.085);
        auge(augen, -0.12, 0, 0.2, 0.085);
        return figur({ leib, kopf, kopfOrt: [0, 1.2, 0.43], augen, augeY: 0.1, hoehe: 1.55 });
      },

      frosch() {
        const F = '#5ccb3f', H = '#e6f79a', D = '#37962c';
        const leib = [
          setze(kugel(0.44, F, 20), [0, 0.36, 0], [0, 0, 0], [1.05, 0.82, 0.95]),
          setze(kugel(0.33, H, 16), [0, 0.3, 0.16], [0, 0, 0], [1.05, 0.78, 0.85]),
        ];
        [-1, 1].forEach((s) => {
          leib.push(setze(kugel(0.19, D, 12), [s * 0.38, 0.17, -0.08], [0, 0, 0], [0.8, 0.82, 1.3]));
          leib.push(setze(kugel(0.11, F, 10), [s * 0.45, 0.05, 0.2], [0, 0, 0], [1.2, 0.4, 1.3]));
          if (s < 0) leib.push(rohr([[s * 0.24, 0.28, 0.3], [s * 0.26, 0.1, 0.4], [s * 0.26, 0.03, 0.44]], 0.06, F, 5, 7), setze(kugel(0.08, F, 8), [s * 0.26, 0.04, 0.46], [0, 0, 0], [1.2, 0.5, 1]));
        });
        const kopf = [];
        [-1, 1].forEach((s) => kopf.push(setze(kugel(0.19, F, 14), [s * 0.21, 0.25, 0.06])));
        mund(kopf, -0.02, 0.42, 0.17, '#1f5a1c', 0.12);
        backe(kopf, 0.27, 0.01, 0.32, 0.065, 0.55);
        backe(kopf, -0.27, 0.01, 0.32, 0.065, -0.55);
        const augen = [];
        auge(augen, 0.21, 0, 0.19, 0.13);
        auge(augen, -0.21, 0, 0.19, 0.13);
        return figur({ leib, kopf, kopfOrt: [0, 0.42, 0], augen, augeY: 0.28, arm: { ort: [0.25, 0.3, 0.3], seite: 1, teile: armTeile(F, F, 0.26, 0.06) }, hoehe: 1.0 });
      },

      pilzkoenig() {
        const stiel = '#fff0d4';
        const leib = [
          setze(verlauf(kugel(0.46, '#fff', 22), '#f6dcae', stiel, -0.3, 0.3), [0, 0.64, 0], [0, 0, 0], [1, 1.32, 0.95]),
          setze(kugel(0.17, '#a9642c', 10), [0.2, 0.08, 0.1], [0, 0, 0], [1, 0.62, 1.35]),
          setze(kugel(0.17, '#a9642c', 10), [-0.2, 0.08, 0.1], [0, 0, 0], [1, 0.62, 1.35]),
          rohr([[-0.38, 0.66, 0.1], [-0.56, 0.48, 0.2], [-0.58, 0.34, 0.26]], 0.085, stiel, 6, 8),
          setze(kugel(0.11, stiel, 10), [-0.58, 0.32, 0.26]),
          setze(faerbe(flach(new T.TorusGeometry(0.34, 0.07, 6, 22).rotateX(Math.PI / 2)), '#8b4ad6'), [0, 0.3, 0], [0, 0, 0], [1.22, 1, 1.18]),
        ];
        const kopf = [
          setze(faerbe(flach(new T.SphereGeometry(0.86, 24, 10, 0, TAU, 0, Math.PI * 0.5)), '#f0433a'), [0, 0, 0], [0, 0, 0], [1, 0.72, 1]),
          setze(faerbe(flach(new T.CircleGeometry(0.855, 24).rotateX(Math.PI / 2)), '#ffdcae'), [0, 0.005, 0]),
          setze(faerbe(flach(new T.TorusGeometry(0.84, 0.05, 6, 28).rotateX(Math.PI / 2)), '#d8302e'), [0, 0.02, 0]),
        ];
        [[0.0, 1.0], [1.1, 0.9], [2.2, 1.15], [3.3, 0.85], [4.3, 1.1], [5.3, 0.95], [0.6, 0.5], [3.9, 0.55]].forEach(([a, w]) => kopf.push(setze(kugel(0.12, '#fffaf0', 10), [Math.sin(w) * Math.cos(a) * 0.84, Math.cos(w) * 0.6, Math.sin(w) * Math.sin(a) * 0.84], [0, 0, 0], [1, 0.5, 1])));
        kopf.push(setze(faerbe(flach(new T.CylinderGeometry(0.3, 0.26, 0.2, 16, 1, true)), '#ffcf3a'), [0, 0.7, 0]));
        for (let i = 0; i < 7; i++) {
          const a = (i / 7) * TAU;
          kopf.push(setze(kegel(0.085, 0.24, 6, '#ffd94d'), [Math.sin(a) * 0.27, 0.77, Math.cos(a) * 0.27]));
          kopf.push(setze(kugel(0.045, ['#ff4f72', '#49d6ff', '#8dff7a'][i % 3], 8), [Math.sin(a) * 0.27, 1.02, Math.cos(a) * 0.27]));
        }
        // Gesicht auf dem Stiel (Kopf-Koordinaten: Hut liegt bei y = 0)
        mund(kopf, -0.54, 0.44, 0.11, '#7a2f2a', 0.2);
        backe(kopf, 0.29, -0.48, 0.34, 0.085, 0.65);
        backe(kopf, -0.29, -0.48, 0.34, 0.085, -0.65);
        const augen = [];
        auge(augen, 0.16, 0, 0.4, 0.13);
        auge(augen, -0.16, 0, 0.4, 0.13);
        return figur({ leib, kopf, kopfOrt: [0, 1.25, 0], augen, augeY: -0.33, arm: { ort: [0.38, 0.66, 0.1], seite: 1, teile: armTeile(stiel, stiel, 0.34, 0.085) }, hoehe: 2.15 });
      },

      biene() {
        const leib = [
          setze(faerbe(kugel(0.34, '#fff', 20), (x, y, z) => (Math.sin(z * 17 + 1.2) > 0.25 && z < 0.12 ? '#3a2a22' : '#ffcb2e')), [0, 0.45, -0.08], [0, 0, 0], [1, 0.95, 1.15]),
          setze(kegel(0.07, 0.18, 8, '#3a2a22'), [0, 0.45, -0.46], [-Math.PI / 2, 0, 0]),
        ];
        const kopf = [kugel(0.26, '#ffd84a', 16)];
        [-1, 1].forEach((s) => kopf.push(rohr([[s * 0.08, 0.2, 0.05], [s * 0.15, 0.4, 0.08], [s * 0.2, 0.42, 0.1]], 0.016, '#3a2a22', 6, 4), setze(kugel(0.055, '#3a2a22', 8), [s * 0.2, 0.42, 0.1])));
        mund(kopf, -0.09, 0.235, 0.06);
        backe(kopf, 0.17, -0.06, 0.17, 0.05, 0.6);
        backe(kopf, -0.17, -0.06, 0.17, 0.05, -0.6);
        const augen = [];
        auge(augen, 0.1, 0, 0.21, 0.08);
        auge(augen, -0.1, 0, 0.21, 0.08);
        const fl = (s) => ({ ort: [s * 0.14, 0.72, -0.1], seite: s, teile: [setze(kugel(0.2, '#dff6ff', 10), [s * 0.22, 0.08, 0], [0, 0, s * 0.3], [1.35, 0.16, 0.8])] });
        return figur({ leib, kopf, kopfOrt: [0, 0.52, 0.28], augen, augeY: 0.04, fluegel: [fl(-1), fl(1)], schlag: 26, weite: 0.55, atmen: false, schwebt: 0.7, hoehe: 0.95 });
      },

      kuh() {
        const fleck = (x, y, z) => (Math.sin(x * 7 + 1) * Math.sin(y * 6 + 2) * Math.sin(z * 5.5) + 0.35 * Math.sin(x * 11 + z * 9) > 0.22 ? '#4a3a3a' : '#fdf8f0');
        const leib = [
          setze(faerbe(kugel(0.5, '#fff', 24), fleck), [0, 0.78, -0.12], [0, 0, 0], [1, 0.9, 1.35]),
          setze(kugel(0.16, '#ffb0b8', 10), [0, 0.42, -0.3], [0, 0, 0], [1.2, 0.7, 1]),
          rohr([[0, 0.95, -0.78], [0, 0.8, -0.95], [0.04, 0.48, -0.95]], 0.035, '#fdf8f0', 8, 6),
          setze(kugel(0.08, '#4a3a3a', 8), [0.04, 0.44, -0.95], [0, 0, 0], [1, 1.5, 1]),
        ];
        beine(leib, '#fdf8f0', '#5a4438', 0.26, 0.34, 0.52, 0.11);
        const kopf = [
          setze(kugel(0.34, '#fdf8f0', 20), [0, 0.06, 0], [0, 0, 0], [1.05, 1, 0.92]),
          setze(kugel(0.2, '#4a3a3a', 14), [0.17, 0.2, 0.12], [0, 0, 0], [0.95, 1, 0.82]),
          setze(kugel(0.25, '#ffb6bd', 16), [0, -0.14, 0.2], [0, 0, 0], [1.12, 0.72, 0.9]),
          setze(kugel(0.04, '#8a4a52', 8), [0.09, -0.1, 0.43], [0, 0, 0], [1, 1.3, 0.6]),
          setze(kugel(0.04, '#8a4a52', 8), [-0.09, -0.1, 0.43], [0, 0, 0], [1, 1.3, 0.6]),
        ];
        [-1, 1].forEach((s) => {
          kopf.push(setze(kugel(0.13, '#4a3a3a', 10), [s * 0.4, 0.14, -0.06], [0, 0, -s * 1.15], [0.6, 1.3, 0.4]));
          kopf.push(rohr([[s * 0.18, 0.33, -0.02], [s * 0.27, 0.45, -0.02], [s * 0.26, 0.55, 0]], (k) => 0.065 - 0.05 * k, '#f2d79a', 6, 7));
        });
        mund(kopf, -0.2, 0.42, 0.08, '#8a4a52', 0.16);
        const augen = [];
        auge(augen, 0.14, 0, 0.27, 0.095);
        auge(augen, -0.14, 0, 0.27, 0.095);
        return figur({ leib, kopf, kopfOrt: [0, 1.12, 0.6], augen, augeY: 0.13, hoehe: 1.6 });
      },

      schwein() {
        const F = '#ffa9b4', D = '#f4808f';
        const leib = [
          setze(kugel(0.46, F, 22), [0, 0.58, -0.08], [0, 0, 0], [1, 0.95, 1.18]),
          rohr([[0, 0.68, -0.6], [0.09, 0.76, -0.68], [0.0, 0.86, -0.66], [-0.07, 0.76, -0.68], [0.02, 0.72, -0.72]], 0.028, D, 16, 5),
        ];
        beine(leib, F, D, 0.22, 0.26, 0.28, 0.095);
        const kopf = [
          setze(kugel(0.33, F, 20), [0, 0.02, 0], [0, 0, 0], [1.05, 0.98, 0.9]),
          setze(zylinder(0.15, 0.17, 0.16, 16, D), [0, -0.05, 0.22], [Math.PI / 2, 0, 0]),
          setze(kugel(0.035, '#a8404f', 8), [0.06, -0.05, 0.39], [0, 0, 0], [1, 1.4, 0.5]),
          setze(kugel(0.035, '#a8404f', 8), [-0.06, -0.05, 0.39], [0, 0, 0], [1, 1.4, 0.5]),
        ];
        [-1, 1].forEach((s) => kopf.push(setze(kegel(0.13, 0.24, 8, D), [s * 0.23, 0.24, -0.02], [0.25, 0, -s * 0.55], [1, 1, 0.5])));
        mund(kopf, -0.2, 0.25, 0.07);
        backe(kopf, 0.22, -0.08, 0.21, 0.065, 0.65);
        backe(kopf, -0.22, -0.08, 0.21, 0.065, -0.65);
        const augen = [];
        auge(augen, 0.13, 0, 0.25, 0.085);
        auge(augen, -0.13, 0, 0.25, 0.085);
        return figur({ leib, kopf, kopfOrt: [0, 0.8, 0.45], augen, augeY: 0.11, hoehe: 1.2 });
      },

      schaf() {
        const leib = [];
        [[0, 0.72, -0.1, 0.4], [0.24, 0.7, 0.1, 0.24], [-0.24, 0.7, 0.1, 0.24], [0.22, 0.72, -0.34, 0.25], [-0.22, 0.72, -0.34, 0.25], [0, 0.96, -0.2, 0.24], [0, 0.6, -0.45, 0.22]].forEach(([x, y, z, r], i) => leib.push(setze(blob(r, 2, 0.14, i), [x, y, z], [0, 0, 0], 1)));
        leib.forEach((g) => faerbe(g, '#fffdf6'));
        beine(leib, '#4a3d3a', '#2f2624', 0.2, 0.24, 0.45, 0.065);
        const kopf = [
          setze(kugel(0.23, '#5a4a46', 18), [0, 0, 0], [0, 0, 0], [1, 1.12, 0.95]),
          setze(blob(0.15, 2, 0.14, 9), [0, 0.24, 0.02]),
        ];
        faerbe(kopf[1], '#fffdf6');
        [-1, 1].forEach((s) => kopf.push(setze(kugel(0.1, '#5a4a46', 10), [s * 0.27, 0.06, -0.04], [0, 0, -s * 1.2], [0.55, 1.4, 0.45])));
        mund(kopf, -0.13, 0.215, 0.06, '#ffd9d0');
        backe(kopf, 0.15, -0.07, 0.17, 0.05, 0.6);
        backe(kopf, -0.15, -0.07, 0.17, 0.05, -0.6);
        const augen = [];
        auge(augen, 0.09, 0, 0.19, 0.078);
        auge(augen, -0.09, 0, 0.19, 0.078);
        return figur({ leib, kopf, kopfOrt: [0, 0.98, 0.42], augen, augeY: 0.05, hoehe: 1.35 });
      },

      huhn() { return vogel({ leib: '#fffaf0', fluegel: '#f1e7d4', kamm: true, hoehe: 1.1 }); },
      kueken() { return vogel({ leib: '#ffd93b', fluegel: '#f7b928', kamm: false, hoehe: 0.8, masse: 0.7 }); },
      ente() { return vogel({ leib: '#ffffff', fluegel: '#dfe8f2', kamm: false, breit: true, hoehe: 1.0 }); },

      pinguin() {
        const N = '#2c3550', H = '#ffffff', O = '#ffa122';
        const leib = [
          setze(kugel(0.4, N, 22), [0, 0.56, 0], [0, 0, 0], [1, 1.3, 0.9]),
          setze(kugel(0.33, H, 18), [0, 0.52, 0.12], [0, 0, 0], [0.94, 1.3, 0.75]),
          setze(kugel(0.14, O, 10), [0.17, 0.04, 0.16], [0, 0, 0], [1, 0.4, 1.5]),
          setze(kugel(0.14, O, 10), [-0.17, 0.04, 0.16], [0, 0, 0], [1, 0.4, 1.5]),
          rohr([[-0.36, 0.78, 0], [-0.52, 0.55, 0.03], [-0.56, 0.36, 0.06]], (k) => 0.11 - 0.07 * k, N, 8, 8),
          setze(faerbe(flach(new T.TorusGeometry(0.33, 0.075, 6, 22).rotateX(Math.PI / 2)), '#ff5a5a'), [0, 0.94, 0.01]),
          rohr([[0.16, 0.94, 0.3], [0.2, 0.76, 0.42], [0.22, 0.6, 0.44]], 0.06, '#ff5a5a', 6, 6),
        ];
        const kopf = [
          setze(kugel(0.31, N, 20), [0, 0.05, 0]),
          setze(kugel(0.17, H, 14), [0.11, 0.06, 0.16], [0, 0.3, 0], [1, 1.1, 0.85]),
          setze(kugel(0.17, H, 14), [-0.11, 0.06, 0.16], [0, -0.3, 0], [1, 1.1, 0.85]),
          setze(kegel(0.09, 0.2, 10, O), [0, -0.03, 0.27], [Math.PI / 2 + 0.15, 0, 0], [1.3, 1, 0.8]),
        ];
        backe(kopf, 0.2, -0.05, 0.23, 0.05, 0.6);
        backe(kopf, -0.2, -0.05, 0.23, 0.05, -0.6);
        const augen = [];
        auge(augen, 0.11, 0, 0.27, 0.085);
        auge(augen, -0.11, 0, 0.27, 0.085);
        return figur({ leib, kopf, kopfOrt: [0, 1.17, 0.02], augen, augeY: 0.09, arm: { ort: [0.36, 0.78, 0], seite: 1, schatten: true, teile: [rohr([[0, 0, 0], [0.16, -0.23, 0.03], [0.2, -0.42, 0.06]], (k) => 0.11 - 0.07 * k, N, 8, 8)] }, hoehe: 1.55 });
      },

      kamel() {
        const F = '#e0a957', H = '#f6d79a', D = '#8a5c2a';
        const leib = [
          setze(kugel(0.46, F, 20), [0, 1.05, -0.15], [0, 0, 0], [0.82, 0.78, 1.3]),
          setze(kugel(0.24, F, 14), [0, 1.42, 0.1], [0, 0, 0], [0.9, 1.05, 0.95]),
          setze(kugel(0.24, F, 14), [0, 1.42, -0.38], [0, 0, 0], [0.9, 1.05, 0.95]),
          rohr([[0, 1.22, 0.28], [0, 1.36, 0.6], [0, 1.62, 0.72], [0, 1.86, 0.69]], (k) => 0.25 - 0.1 * k, F, 14, 12),
          setze(faerbe(flach(new T.SphereGeometry(0.4, 16, 8, 0, TAU, 0, Math.PI * 0.36)), '#d8434f'), [0, 1.11, -0.14], [0, 0, 0], [1, 1.06, 1.12]),
          rohr([[0, 1.15, -0.72], [0, 0.95, -0.9], [0, 0.7, -0.88]], 0.04, F, 6, 6),
          setze(kugel(0.075, D, 8), [0, 0.66, -0.88]),
        ];
        // Beine unter dem Rumpf (dessen Mitte liegt etwas hinten)
        [[0.2, 0.15], [-0.2, 0.15], [0.2, -0.46], [-0.2, -0.46]].forEach(([x, z]) => leib.push(
          setze(zylinder(0.11, 0.095, 0.86, 8, F), [x, 0, z]), setze(kugel(0.12, D, 8), [x, 0.055, z + 0.035], [0, 0, 0], [1, 0.62, 1.2])));
        const kopf = [
          setze(kugel(0.23, F, 18), [0, 0.02, 0], [0, 0, 0], [1, 1, 0.95]),
          setze(kugel(0.17, H, 14), [0, -0.09, 0.19], [0, 0, 0], [1, 0.75, 1.2]),
          setze(kugel(0.028, D, 8), [0.07, -0.05, 0.38]),
          setze(kugel(0.028, D, 8), [-0.07, -0.05, 0.38]),
          setze(blob(0.09, 1, 0.2, 3), [0, 0.23, -0.02]),
        ];
        faerbe(kopf[4], D);
        [-1, 1].forEach((s) => kopf.push(setze(kegel(0.065, 0.16, 8, F), [s * 0.17, 0.17, -0.06], [0, 0, -s * 0.5], [1, 1, 0.6])));
        mund(kopf, -0.095, 0.38, 0.078, '#6a2a1c', 0.2);
        backe(kopf, 0.16, -0.04, 0.17, 0.05, 0.65);
        backe(kopf, -0.16, -0.04, 0.17, 0.05, -0.65);
        const augen = [];
        auge(augen, 0.105, 0, 0.19, 0.086);
        auge(augen, -0.105, 0, 0.19, 0.086);
        const f = figur({ leib, kopf, kopfOrt: [0, 2.0, 0.72], augen, augeY: 0.08, hoehe: 2.3 });
        f.gruppe.rotation.y = 0.6; // halb von der Seite: Höcker und Hals lesen sich als Kamel
        return f;
      },

      delfin() {
        const F = '#4aa8e8', H = '#eaf8ff';
        const rumpf = faerbe(rohr([[0, 0.3, -1.0], [0, 0.6, -0.55], [0, 1.0, -0.15], [0, 1.15, 0.3], [0, 1.08, 0.62], [0, 0.96, 0.82]], (k) => (k < 0.62 ? 0.08 + 0.3 * Math.sin((k / 0.62) * Math.PI * 0.5) : 0.38 * Math.sqrt(Math.max(0.06, 1 - Math.pow((k - 0.62) / 0.4, 2)))), F, 26, 14), (x, y, z, nx, ny) => (ny < -0.25 ? H : F));
        const leib = [rumpf,
          rohr([[0, 1.02, 0.78], [0, 0.93, 1.0], [0, 0.92, 1.13]], (k) => 0.12 - 0.05 * k, F, 6, 8),
          setze(kegel(0.19, 0.42, 8, F), [0, 1.36, -0.05], [-0.7, 0, 0], [0.3, 1, 1]),
          setze(kugel(0.22, F, 10), [0.17, 0.27, -1.08], [0, 0.6, 0], [1, 0.2, 0.55]),
          setze(kugel(0.22, F, 10), [-0.17, 0.27, -1.08], [0, -0.6, 0], [1, 0.2, 0.55]),
          setze(kugel(0.2, F, 10), [-0.36, 0.82, 0.25], [0, 0.4, 0.8], [1.3, 0.22, 0.6]),
        ];
        const kopf = [];
        mund(kopf, -0.09, 0.93, 0.1, '#1f4a72', 0.13);
        backe(kopf, 0.3, -0.06, 0.6, 0.07, 0.9);
        backe(kopf, -0.3, -0.06, 0.6, 0.07, -0.9);
        const augen = [];
        auge(augen, 0.25, 0, 0.7, 0.095);
        auge(augen, -0.25, 0, 0.7, 0.095);
        return figur({ leib, kopf, kopfOrt: [0, 1.05, 0], augen, augeY: 0.14, arm: { ort: [0.3, 0.9, 0.25], seite: 1, teile: [setze(kugel(0.2, F, 10), [0.18, -0.14, 0], [0, -0.4, -0.7], [1.3, 0.22, 0.6])] }, hoehe: 1.6 });
      },

      /** fliegend (Flügel breit in V-Form) */
      adler() { return adlerBau(false); },
      /** sitzend (Flügel angelegt), für Säulen und Felsen */
      horst() { return adlerBau(true); },

      buecherwurm() {
        const leib = [];
        [[0, 0.22, -0.95, 0.22], [0.14, 0.24, -0.62, 0.25], [0.02, 0.28, -0.3, 0.28], [-0.1, 0.36, 0.0, 0.3], [-0.03, 0.62, 0.16, 0.3]].forEach(([x, y, z, r], i) => leib.push(setze(kugel(r, i % 2 ? '#8ed94a' : '#6cc22e', 16), [x, y, z])));
        leib.push(setze(kiste(0.5, 0.09, 0.62, '#e8453c', 0.03), [0.55, 0.07, 0.15], [0, -0.4, 0]), setze(kiste(0.46, 0.05, 0.58, '#fff6df', 0.02), [0.55, 0.14, 0.15], [0, -0.4, 0]));
        const kopf = [setze(kugel(0.34, '#8ed94a', 20), [0, 0, 0])];
        [-1, 1].forEach((s) => {
          kopf.push(rohr([[s * 0.1, 0.3, 0], [s * 0.17, 0.5, 0.02], [s * 0.24, 0.52, 0.05]], 0.018, '#4a8a20', 6, 4), setze(kugel(0.06, '#ffd23f', 8), [s * 0.24, 0.52, 0.05]));
          kopf.push(setze(faerbe(flach(new T.TorusGeometry(0.13, 0.022, 6, 18)), '#7a4a22'), [s * 0.135, 0.04, 0.37]));
        });
        kopf.push(setze(kiste(0.07, 0.022, 0.02, '#7a4a22', 0.005), [0, 0.07, 0.38]));
        mund(kopf, -0.13, 0.3, 0.09);
        backe(kopf, 0.23, -0.09, 0.23, 0.065, 0.65);
        backe(kopf, -0.23, -0.09, 0.23, 0.065, -0.65);
        const augen = [];
        auge(augen, 0.13, 0, 0.27, 0.09);
        auge(augen, -0.13, 0, 0.27, 0.09);
        return figur({ leib, kopf, kopfOrt: [0, 1.0, 0.24], augen, augeY: 0.04, arm: { ort: [0.24, 0.6, 0.22], seite: 1, teile: armTeile('#6cc22e', '#8ed94a', 0.28, 0.06) }, hoehe: 1.45 });
      },

      hase() {
        const F = '#e9e2d8', H = '#ffffff';
        const leib = [
          setze(kugel(0.32, F, 18), [0, 0.38, -0.04], [0, 0, 0], [1, 1.1, 1.05]),
          setze(kugel(0.22, H, 14), [0, 0.34, 0.14], [0, 0, 0], [0.9, 1.1, 0.8]),
          setze(blob(0.13, 1, 0.2, 2), [0, 0.3, -0.4]),
          setze(kugel(0.11, H, 10), [0.17, 0.06, 0.2], [0, 0, 0], [1, 0.6, 1.6]),
          setze(kugel(0.11, H, 10), [-0.17, 0.06, 0.2], [0, 0, 0], [1, 0.6, 1.6]),
        ];
        faerbe(leib[2], H);
        const kopf = [
          kugel(0.28, F, 18),
          setze(kugel(0.14, H, 12), [0, -0.09, 0.18], [0, 0, 0], [1.2, 0.8, 1]),
          setze(kugel(0.042, '#ff7f9a', 8), [0, -0.04, 0.33]),
          setze(kiste(0.08, 0.09, 0.03, '#ffffff', 0.015), [0, -0.19, 0.27]),
        ];
        [-1, 1].forEach((s) => kopf.push(setze(kugel(0.1, F, 12), [s * 0.15, 0.46, -0.05], [0, 0, -s * 0.2], [0.75, 2.6, 0.45]), setze(kugel(0.065, '#ffb3c2', 10), [s * 0.15, 0.46, -0.01], [0, 0, -s * 0.2], [0.65, 2.8, 0.3])));
        mund(kopf, -0.12, 0.3, 0.055);
        backe(kopf, 0.18, -0.07, 0.2, 0.055, 0.6);
        backe(kopf, -0.18, -0.07, 0.2, 0.055, -0.6);
        const augen = [];
        auge(augen, 0.11, 0, 0.23, 0.083);
        auge(augen, -0.11, 0, 0.23, 0.083);
        return figur({ leib, kopf, kopfOrt: [0, 0.84, 0.08], augen, augeY: 0.05, arm: { ort: [0.22, 0.5, 0.12], seite: 1, teile: armTeile(F, H, 0.25, 0.065) }, hoehe: 1.5 });
      },

      eisbaer() { return BAU.baer('#f4f7ff', '#dde6f5'); },

      baer(F = '#a9713f', H = '#f0d2a0') {
        const leib = [
          setze(kugel(0.45, F, 22), [0, 0.6, 0], [0, 0, 0], [1, 1.15, 0.92]),
          setze(kugel(0.3, H, 16), [0, 0.56, 0.22], [0, 0, 0], [1, 1.15, 0.72]),
          rohr([[-0.36, 0.8, 0.08], [-0.55, 0.55, 0.18], [-0.55, 0.4, 0.28]], 0.12, F, 8, 9),
        ];
        [-1, 1].forEach((s) => leib.push(setze(kugel(0.2, F, 12), [s * 0.3, 0.16, 0.22], [0, 0, 0], [1, 0.85, 1.3]), setze(kugel(0.1, H, 10), [s * 0.3, 0.17, 0.46], [0, 0, 0], [1, 1, 0.35])));
        const kopf = [
          setze(kugel(0.36, F, 22), [0, 0.04, 0], [0, 0, 0], [1.05, 0.98, 0.95]),
          setze(kugel(0.18, H, 16), [0, -0.08, 0.27], [0, 0, 0], [1.15, 0.85, 0.85]),
          setze(kugel(0.062, '#3a1f14', 10), [0, -0.02, 0.43], [0, 0, 0], [1.3, 0.9, 0.8]),
        ];
        [-1, 1].forEach((s) => kopf.push(setze(kugel(0.14, F, 12), [s * 0.29, 0.33, -0.02], [0, 0, 0], [1, 1, 0.6]), setze(kugel(0.08, '#ffc2a8', 10), [s * 0.29, 0.33, 0.06], [0, 0, 0], [1, 1, 0.4])));
        mund(kopf, -0.14, 0.41, 0.065);
        backe(kopf, 0.25, -0.08, 0.24, 0.065, 0.65);
        backe(kopf, -0.25, -0.08, 0.24, 0.065, -0.65);
        const augen = [];
        auge(augen, 0.14, 0, 0.3, 0.09);
        auge(augen, -0.14, 0, 0.3, 0.09);
        return figur({ leib, kopf, kopfOrt: [0, 1.33, 0.04], augen, augeY: 0.09, arm: { ort: [0.36, 0.8, 0.08], seite: 1, schatten: true, teile: armTeile(F, H, 0.42, 0.12) }, hoehe: 1.8 });
      },

      roboter() {
        const leib = [
          setze(kiste(0.66, 0.6, 0.5, '#e8eef8', 0.16), [0, 0.62, 0]),
          setze(kiste(0.36, 0.26, 0.06, '#2b3658', 0.05), [0, 0.64, 0.25]),
          setze(kugel(0.045, '#ff5f6d', 8), [-0.09, 0.66, 0.29]),
          setze(kugel(0.045, '#ffd23f', 8), [0.02, 0.66, 0.29]),
          setze(kugel(0.045, '#4be38a', 8), [0.12, 0.66, 0.29]),
          rohr([[-0.34, 0.78, 0], [-0.52, 0.6, 0.05], [-0.54, 0.42, 0.1]], 0.07, '#8fa3c8', 6, 8),
          setze(kugel(0.1, '#ffb13b', 10), [-0.54, 0.4, 0.1]),
        ];
        [-1, 1].forEach((s) => leib.push(setze(zylinder(0.1, 0.1, 0.24, 10, '#8fa3c8'), [s * 0.17, 0.1, 0]), setze(kiste(0.24, 0.13, 0.34, '#ffb13b', 0.06), [s * 0.18, 0.07, 0.05])));
        const kopf = [
          setze(kiste(0.76, 0.54, 0.54, '#ffffff', 0.2), [0, 0.04, 0]),
          setze(kiste(0.6, 0.38, 0.06, '#1c2748', 0.14), [0, 0.04, 0.26]),
          setze(zylinder(0.02, 0.02, 0.22, 6, '#8fa3c8'), [0, 0.3, 0]),
          setze(kugel(0.075, '#ff5f6d', 10), [0, 0.55, 0]),
          setze(faerbe(flach(new T.TorusGeometry(0.08, 0.018, 5, 12, Math.PI)), '#6fe8ff'), [0, -0.05, 0.3], [0, 0, Math.PI]),
        ];
        [-1, 1].forEach((s) => kopf.push(setze(zylinder(0.11, 0.11, 0.08, 14, '#ffb13b'), [s * 0.38, 0.04, 0], [0, 0, s * -Math.PI / 2])));
        const augen = [];
        [-1, 1].forEach((s) => augen.push(setze(kugel(0.075, '#8ff4ff', 12), [s * 0.14, 0, 0.29], [0, 0, 0], [1, 1.2, 0.4]), setze(kugel(0.022, '#ffffff', 6), [s * 0.14 + 0.025, 0.03, 0.325])));
        return figur({ leib, kopf, kopfOrt: [0, 1.22, 0], augen, augeY: 0.11, arm: { ort: [0.34, 0.78, 0], seite: 1, teile: [rohr([[0, 0, 0], [0.18, -0.18, 0.05], [0.2, -0.36, 0.1]], 0.07, '#8fa3c8', 6, 8), setze(kugel(0.1, '#ffb13b', 10), [0.2, -0.38, 0.1])] }, hoehe: 1.75 });
      },

      alien() {
        const F = '#8be35a';
        const leib = [
          setze(kugel(0.33, F, 18), [0, 0.45, 0], [0, 0, 0], [1, 1.15, 0.9]),
          setze(faerbe(flach(new T.TorusGeometry(0.31, 0.06, 6, 22).rotateX(Math.PI / 2)), '#8b5cf6'), [0, 0.46, 0]),
          rohr([[-0.28, 0.58, 0.05], [-0.46, 0.45, 0.1], [-0.5, 0.3, 0.14]], 0.055, F, 6, 7),
          setze(kugel(0.07, F, 8), [-0.5, 0.29, 0.14]),
        ];
        [-1, 1].forEach((s) => leib.push(setze(kugel(0.12, F, 10), [s * 0.17, 0.07, 0.06], [0, 0, 0], [1, 0.65, 1.4])));
        const kopf = [setze(kugel(0.42, F, 22), [0, 0.02, 0], [0, 0, 0], [1.12, 0.92, 0.95])];
        [-1, 1].forEach((s) => kopf.push(rohr([[s * 0.14, 0.36, 0], [s * 0.24, 0.55, 0], [s * 0.34, 0.6, 0.03]], 0.022, F, 6, 5), setze(kugel(0.075, '#ffd23f', 10), [s * 0.34, 0.6, 0.03])));
        mund(kopf, -0.14, 0.375, 0.11);
        backe(kopf, 0.31, -0.08, 0.28, 0.075, 0.7);
        backe(kopf, -0.31, -0.08, 0.28, 0.075, -0.7);
        const augen = [];
        auge(augen, 0.16, 0, 0.34, 0.14);
        auge(augen, -0.16, 0, 0.34, 0.14);
        return figur({ leib, kopf, kopfOrt: [0, 1.05, 0], augen, augeY: 0.07, arm: { ort: [0.28, 0.58, 0.05], seite: 1, teile: armTeile(F, F, 0.3, 0.055) }, hoehe: 1.55 });
      },

      krabbe() {
        const F = '#ff6a45', D = '#d9452a';
        const leib = [
          setze(kugel(0.46, F, 22), [0, 0.45, 0], [0, 0, 0], [1.3, 0.72, 0.95]),
          setze(kugel(0.36, '#ffb58c', 14), [0, 0.38, 0.14], [0, 0, 0], [1.3, 0.62, 0.82]),
          rohr([[-0.5, 0.5, 0.15], [-0.75, 0.6, 0.25], [-0.8, 0.82, 0.3]], 0.075, D, 6, 8),
          setze(kugel(0.19, F, 12), [-0.82, 0.92, 0.32], [0, 0, 0.3], [1, 1.2, 0.75]),
          setze(kegel(0.07, 0.24, 8, F), [-0.73, 1.0, 0.32], [0, 0, -0.55]),
        ];
        [-1, 1].forEach((s) => [0, 1, 2].forEach((i) => leib.push(rohr([[s * 0.46, 0.36, -0.1 - i * 0.17], [s * 0.78, 0.36, -0.1 - i * 0.22], [s * 0.86, 0.02, -0.08 - i * 0.25]], 0.042, D, 6, 6))));
        const kopf = [];
        [-1, 1].forEach((s) => kopf.push(rohr([[s * 0.16, -0.16, 0], [s * 0.2, 0.1, 0.02]], 0.05, F, 2, 7)));
        mund(kopf, -0.3, 0.43, 0.11, '#7a2418');
        backe(kopf, 0.34, -0.24, 0.37, 0.07, 0.5);
        backe(kopf, -0.34, -0.24, 0.37, 0.07, -0.5);
        const augen = [];
        auge(augen, 0.2, 0, 0.04, 0.13);
        auge(augen, -0.2, 0, 0.04, 0.13);
        return figur({ leib, kopf, kopfOrt: [0, 0.78, 0.18], augen, augeY: 0.16, arm: { ort: [0.5, 0.5, 0.15], seite: 0.55, teile: [rohr([[0, 0, 0], [0.25, 0.1, 0.1], [0.3, 0.32, 0.15]], 0.075, D, 6, 8), setze(kugel(0.19, F, 12), [0.32, 0.42, 0.17], [0, 0, -0.3], [1, 1.2, 0.75]), setze(kegel(0.07, 0.24, 8, F), [0.23, 0.5, 0.17], [0, 0, 0.55])] }, hoehe: 1.1 });
      },

      komet() {
        const leib = [];
        [[0.34, -0.4, '#ffd84a'], [0.26, -0.82, '#ffab3a'], [0.19, -1.16, '#ff7a4a'], [0.12, -1.42, '#ff5a8a']].forEach(([r, z, f], i) => leib.push(setze(kugel(r, f, 12), [Math.sin(i) * 0.06, 0.75 + i * 0.08, z])));
        const kopf = [kugel(0.45, '#fff2a0', 22)];
        mund(kopf, -0.14, 0.4, 0.12);
        backe(kopf, 0.3, -0.09, 0.31, 0.08, 0.7);
        backe(kopf, -0.3, -0.09, 0.31, 0.08, -0.7);
        const augen = [];
        auge(augen, 0.16, 0, 0.37, 0.12);
        auge(augen, -0.16, 0, 0.37, 0.12);
        return figur({ leib, kopf, kopfOrt: [0, 0.72, 0], augen, augeY: 0.07, stoff: gluehen, atmen: false, schwebt: 0.6, hoehe: 1.2 });
      },
    };

    function adlerBau(sitzt) {
      const F = '#7a4a28', D = '#56301a', H = '#fdf8ee', O = '#ffb01f';
      const leib = [
        setze(kugel(0.34, F, 18), [0, 0.62, -0.05], [0.3, 0, 0], [1, 1.25, 0.95]),
        setze(kugel(0.22, '#a8703c', 14), [0, 0.56, 0.13], [0.3, 0, 0], [1, 1.2, 0.75]),
        setze(kegel(0.2, 0.55, 8, H), [0, 0.3, -0.34], [-2.35, 0, 0], [1.3, 1, 0.45]),
      ];
      [-1, 1].forEach((s) => leib.push(rohr([[s * 0.13, 0.32, 0.06], [s * 0.14, 0.1, 0.1], [s * 0.14, 0.04, 0.14]], 0.06, O, 4, 6), setze(kugel(0.1, O, 8), [s * 0.14, 0.04, 0.18], [0, 0, 0], [1, 0.45, 1.4])));
      const kopf = [
        setze(kugel(0.29, H, 18), [0, 0.04, 0]),
        rohr([[0, 0.0, 0.22], [0, 0.0, 0.42], [0, -0.12, 0.49]], (k) => 0.12 - 0.095 * k, O, 8, 8),
      ];
      backe(kopf, 0.18, -0.08, 0.2, 0.052, 0.6);
      backe(kopf, -0.18, -0.08, 0.2, 0.052, -0.6);
      const augen = [];
      auge(augen, 0.125, 0, 0.23, 0.09);
      auge(augen, -0.125, 0, 0.23, 0.09);
      // Schwungfedern als breite, nach außen länger werdende Blätter
      const feder = (s, x, y, laenge, breit, dreh, farbe) => setze(kugel(0.2, farbe, 10), [s * x, y, -0.06], [0, 0, s * dreh], [laenge, breit, 0.3]);
      const fl = (s) => ({ ort: [s * 0.29, 0.86, -0.04], seite: s, schatten: true, teile: sitzt
        ? [
          setze(kugel(0.26, D, 14), [s * 0.08, -0.25, -0.05], [0, 0, s * 0.18], [0.5, 1.35, 0.9]),
          ...[-0.06, 0.06, 0.17].map((x, i) => setze(kegel(0.07, 0.34, 6, D), [s * (0.08 + x * 0.6), -0.5 - i * 0.02, -0.1], [Math.PI, 0, -s * x], [0.7, 1, 0.5])),
        ]
        : [
          setze(kugel(0.3, F, 14), [s * 0.3, 0.14, -0.03], [0, 0, s * 0.45], [1.35, 0.55, 0.45]),
          feder(s, 0.66, 0.44, 1.7, 0.55, 0.75, D), feder(s, 0.73, 0.3, 1.75, 0.45, 0.45, D), feder(s, 0.68, 0.15, 1.55, 0.42, 0.15, D),
        ] });
      return figur({ leib, kopf, kopfOrt: [0, 1.14, 0.08], augen, augeY: 0.08, fluegel: [fl(-1), fl(1)], schlag: 3.4, weite: sitzt ? 0.05 : 0.22, atmen: sitzt, hoehe: 1.5 });
    }

    /* Menschen (Kinder, Lehrerin, Bäuerin …) im selben runden Stil */
    function mensch({ kleid, hose = '#4a5a8a', haar = '#7a4a22', haut: H = '#ffd2ac', hut = null, krone = false, zopf = false, schuerze = null, gross = 1.75 }) {
      const leib = [
        setze(kegel(0.42, 0.85, 20, kleid), [0, 0.32, 0]),
        setze(kugel(0.25, kleid, 16), [0, 0.86, 0], [0, 0, 0], [1, 0.95, 0.85]),
        rohr([[-0.2, 0.96, 0], [-0.4, 0.72, 0.06], [-0.44, 0.52, 0.12]], 0.075, kleid, 6, 8),
        setze(kugel(0.085, H, 10), [-0.45, 0.48, 0.13]),
      ];
      [-1, 1].forEach((s) => {
        leib.push(setze(zylinder(0.085, 0.085, 0.4, 10, hose), [s * 0.14, 0.04, 0]));
        leib.push(setze(kugel(0.11, '#6a3a2a', 10), [s * 0.14, 0.07, 0.05], [0, 0, 0], [1, 0.65, 1.45]));
      });
      if (schuerze) leib.push(setze(faerbe(flach(new T.CylinderGeometry(0.275, 0.4, 0.52, 20, 1, true, -0.8, 1.6)), schuerze), [0, 0.63, 0.012]));
      const kopf = [
        setze(kugel(0.34, H, 22), [0, 0.05, 0]),
        setze(faerbe(flach(new T.SphereGeometry(0.365, 22, 12, 0, TAU, 0, Math.PI * 0.5)), haar), [0, 0.08, -0.025], [-0.42, 0, 0]),
        setze(kugel(0.3, haar, 14), [0, 0.04, -0.13], [0, 0, 0], [1.14, 1.05, 0.9]),
        setze(kugel(0.04, H, 8), [0, -0.04, 0.34]),
      ];
      if (zopf) [-1, 1].forEach((s) => kopf.push(rohr([[s * 0.3, 0, -0.06], [s * 0.42, -0.18, -0.02], [s * 0.4, -0.36, 0.02]], (k) => 0.11 - 0.07 * k, haar, 8, 8), setze(kugel(0.055, '#ff5f8a', 8), [s * 0.4, -0.37, 0.02])));
      if (hut) kopf.push(setze(zylinder(0.56, 0.56, 0.05, 22, hut), [0, 0.29, -0.02], [-0.12, 0, 0]), setze(faerbe(flach(new T.SphereGeometry(0.31, 18, 8, 0, TAU, 0, Math.PI * 0.5)), hut), [0, 0.32, -0.02], [-0.12, 0, 0], [1, 0.85, 1]));
      if (krone) {
        kopf.push(setze(faerbe(flach(new T.CylinderGeometry(0.23, 0.2, 0.15, 16, 1, true)), '#ffcf3a'), [0, 0.42, -0.02]));
        for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; kopf.push(setze(kegel(0.065, 0.19, 6, '#ffd94d'), [Math.sin(a) * 0.205, 0.47, Math.cos(a) * 0.205 - 0.02]), setze(kugel(0.035, ['#ff4f72', '#49d6ff'][i % 2], 6), [Math.sin(a) * 0.205, 0.68, Math.cos(a) * 0.205 - 0.02])); }
      }
      mund(kopf, -0.1, 0.33, 0.08, '#a8404a', 0.18);
      backe(kopf, 0.2, -0.07, 0.265, 0.06, 0.6);
      backe(kopf, -0.2, -0.07, 0.265, 0.06, -0.6);
      const augen = [];
      auge(augen, 0.12, 0, 0.29, 0.082);
      auge(augen, -0.12, 0, 0.29, 0.082);
      const f = figur({ leib, kopf, kopfOrt: [0, 1.36, 0], augen, augeY: 0.08, arm: { ort: [0.2, 0.96, 0], seite: 1, teile: armTeile(kleid, H, 0.45, 0.075) }, hoehe: gross });
      return f;
    }
    Object.assign(BAU, {
      baeuerin: () => mensch({ kleid: '#e8564a', haar: '#c8742c', hut: '#f2cf6a', schuerze: '#fff4e0', zopf: true }),
      lehrerin: () => mensch({ kleid: '#3f8fd8', haar: '#5a3018', zopf: true, schuerze: null }),
      marktfrau: () => mensch({ kleid: '#4aa85a', haar: '#8a4a22', schuerze: '#ffe27a', hut: '#e8453c' }),
      busfahrer: () => mensch({ kleid: '#3550a8', hose: '#2a3050', haar: '#3a2414', haut: '#e8b48a', hut: '#26346e' }),
      koenigin: () => mensch({ kleid: '#b0379a', haar: '#e8a83a', krone: true, schuerze: '#ffd7f0' }),
      koenig: () => mensch({ kleid: '#c83a3a', hose: '#6a2030', haar: '#d8d8e8', krone: true, schuerze: '#fff4e0' }),
      maedchen: () => mensch({ kleid: '#ff7ab0', haar: '#3a2414', haut: '#c8885a', zopf: true, gross: 1.55 }),
      junge: () => mensch({ kleid: '#ffb13b', hose: '#2f6ac0', haar: '#e8b23a', gross: 1.55 }),
    });

    function vogel({ leib: F, fluegel: D, kamm, breit, hoehe, masse = 1 }) {
      const O = '#ffa122';
      const leib = [
        setze(kugel(0.36, F, 20), [0, 0.5, -0.06], [0, 0, 0], [1, 0.95, breit ? 1.25 : 1.05]),
        setze(kegel(0.2, 0.4, 8, D), [0, 0.6, -0.42], [-0.9, 0, 0], [1.2, 1, 0.5]),
      ];
      [-1, 1].forEach((s) => leib.push(setze(zylinder(0.03, 0.03, 0.22, 6, O), [s * 0.14, 0, 0]), setze(kugel(0.1, O, 8), [s * 0.14, 0.03, 0.08], [0, 0, 0], [1, 0.32, 1.45])));
      const kopf = [setze(kugel(0.26, F, 18), [0, 0, 0])];
      if (breit) kopf.push(setze(kugel(0.13, O, 12), [0, -0.07, 0.26], [0, 0, 0], [1.1, 0.42, 1.25]));
      else kopf.push(setze(kegel(0.085, 0.18, 8, O), [0, -0.04, 0.22], [Math.PI / 2, 0, 0], [1.2, 1, 0.85]));
      if (kamm) { [-0.07, 0.02, 0.11].forEach((z, i) => kopf.push(setze(kugel(0.075 - i * 0.008, '#f0433a', 8), [0, 0.27 - Math.abs(i - 1) * 0.03, z]))); kopf.push(setze(kugel(0.055, '#f0433a', 8), [0, -0.15, 0.22], [0, 0, 0], [0.8, 1.4, 0.8])); }
      backe(kopf, 0.17, -0.07, 0.17, 0.05, 0.65);
      backe(kopf, -0.17, -0.07, 0.17, 0.05, -0.65);
      const augen = [];
      auge(augen, 0.1, 0, 0.2, 0.078);
      auge(augen, -0.1, 0, 0.2, 0.078);
      const fl = (s) => ({ ort: [s * 0.32, 0.58, -0.04], seite: s, teile: [setze(kugel(0.2, D, 12), [s * 0.05, -0.08, -0.04], [0, 0, s * 0.4], [0.45, 1, 1.3])] });
      const f = figur({ leib, kopf, kopfOrt: [0, 0.94, 0.18], augen, augeY: 0.05, fluegel: [fl(-1), fl(1)], masse, hoehe });
      if (masse !== 1) f.gruppe.scale.setScalar(masse);
      return f;
    }

    return {
      namen: Object.keys(BAU),
      mache(name) {
        if (!BAU[name]) throw new Error('Reise: unbekannte Figur „' + name + '“');
        return BAU[name]();
      },
    };
  };
})();
