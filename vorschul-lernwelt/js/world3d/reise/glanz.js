/* ==========================================================================
   3D-Reise: Glanz – alles, was die Landschaft plastisch und lebendig macht,
   ohne Render-Ziele und ohne Nachbearbeitung (direkt auf die Leinwand):

   Weiche Schatten   echte Schattenkarte der Sonne. Die Welt teilt sich den
                     Renderer und erneuert ihre Schatten nur auf Anforderung
                     (autoUpdate = false): darum fordert die Reise ihre selbst
                     an. Alle Werfer (Flo, Figuren, Stationen, Bauten, Bäume als
                     schlanke Ersatzform) liegen vereinfacht in EINEM Netz, das
                     nur in die Schattenkarte gezeichnet wird: 1 Zeichenaufruf,
                     feste Dreiecks-Obergrenze, Auswahl nur nach der Lage am
                     Weg – nichts flackert, weil gerade Funken fliegen.
   Kontaktschatten   weiche Flecken unter Podesten, Bäumen und Figuren
                     (1 Zeichenaufruf; auch ohne Schattenkarte).
   Lichthöfe         um Laternen, Leuchtpilze und Fenster (1 Zeichenaufruf).
   Ferne             zwei Ketten Hügel/Berge/Dünen im Dunst (1 Zeichenaufruf).
   Vogelschwarm      am Tageshimmel (1 Zeichenaufruf).

   Sicherheit: Schlägt der Schatten fehl (WebGL-Fehler, Programm nicht
   übersetzbar, leere Leinwand) oder bricht die Bildrate ein, bleiben die
   Schatten für den Rest der Sitzung aus – die Szene läuft weiter, die
   Kontaktschatten werden dann kräftiger.

   W.reiseGlanz(api, Z) → { stufe(q), vorBild(dt, t, steht), nachBild(steht),
                            pruefe(r), ohneSchatten(grund), messe(ms), info() }
   ========================================================================== */
(function () {
  'use strict';
  const LT = window.LT;
  if (!LT || !LT.w3d) return;
  const W = LT.w3d;

  const MAX_AUFRUFE = 249, MAX_DREIECKE = 348000; // knapp unter dem Budget (250 / 350 000)
  // höchstens für den Schatten-Durchgang; die kleineren Stufen nur, wenn das Bild selbst sehr voll ist
  const SCHATTEN_DREIECKE = [44000, 32000, 22000, 13000];
  const BAUM_ANTEIL = 11000; // davon bleibt so viel für Bäume und Büsche
  const FEIN = 0.085; // m: Kleineres sieht man im weichen Schatten nicht
  const LANGSAM = 1000 / 30; // ms je Bild: darüber (über längere Zeit) gehen die Schatten aus

  /** Grund, warum in dieser Sitzung keine Schatten mehr gezeichnet werden ('' = sie laufen) */
  let aus = '';

  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  /** Lambert leuchtet von selbst nicht (Stärke 1, Farbe Schwarz): beides prüfen */
  const anzahl = (n) => (n.userData.anzahl != null ? n.userData.anzahl : n.count); // je Qualitätsstufe
  const leuchtet = (m) => !!m.emissive && m.emissiveIntensity >= 0.9 && m.emissive.r + m.emissive.g + m.emissive.b > 0.2;
  const glatt = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

  /* Ferne je Landschaft: Form, Farbe, die in den Dunst gemischt wird, Höhe; seite: nur eine Hälfte */
  const FERNE = {
    wald: { art: 'huegel', farbe: '#2f6f63' },
    hof: { art: 'huegel', farbe: '#3f7f72' },
    meer: { art: 'huegel', farbe: '#3d7f86', seite: -1 },
    berge: { art: 'berge', farbe: '#4a6a9c', hoehe: 1.35, schnee: true },
    wueste: { art: 'duenen', farbe: '#b9683f' },
    eis: { art: 'berge', farbe: '#5c82b8', schnee: true },
    weltall: { art: 'berge', farbe: '#7a62c8', hoehe: 0.8 },
    schloss: { art: 'huegel', farbe: '#6a4f8f' },
    start: { art: 'huegel', farbe: '#3f7f72' },
    klasse: { art: 'huegel', farbe: '#3f7f72' },
    buecherei: { art: 'huegel', farbe: '#7a5a80' },
    markt: { art: 'huegel', farbe: '#5a7a6a' },
    labor: { art: 'berge', farbe: '#4a5f92', hoehe: 0.8 },
    garten: { art: 'huegel', farbe: '#3f7f66' },
    ausflug: { art: 'berge', farbe: '#46789a', schnee: true },
    fest: { art: 'huegel', farbe: '#5a5a92' },
  };

  W.reiseGlanz = function (api, Z) {
    const T = W.THREE;
    const { scene, camera, sonne } = Z;
    const thema = (Z.kapitelThema || Z.id);
    const V = new T.Vector3(), M = new T.Matrix4(), Q = new T.Quaternion(), S3 = new T.Vector3(), HOCH = new T.Vector3(0, 1, 0);
    const nacht = (Z.sterne || 0) > 0.3;

    /* ==================================================================
       Bestandsaufnahme: wer wirft Schatten, was wird durch Ersatz geworfen
       ================================================================== */
    const wurzeln = new Map(); // Gruppe auf oberster Ebene → { o, netze, prio, ort }
    const pflanzen = new Map(); // Geometrie → { geo, nah, liste: [{ e, x, y, z, s, d, h, r }] }
    scene.updateMatrixWorld(true);

    const stationen = new Set(Z.stationen.map((o) => o.gruppe));
    const bewohner = new Map(Z.bewohner.map((b) => [b.gruppe, b]));
    const wirte = new Map(Z.wirte.map((w) => [w.huelle, w]));
    const floRoot = Z.flo.figur.root;
    const oberste = (o) => { while (o.parent && o.parent !== scene) o = o.parent; return o; };

    const netze = [];
    scene.traverse((o) => { if (o.isMesh) netze.push(o); });
    const dreiecke = (g) => (g.index ? g.index.count : g.attributes.position.count) / 3;
    const warnichtGras = (m) => !Z.dichten.some((d) => d.mesh === m && (d.art === 'gras' || d.art === 'partikel'));
    netze.forEach((o) => {
      if (o.isInstancedMesh) {
        const g = o.geometry;
        if (!g.boundingBox) g.computeBoundingBox();
        const b = g.boundingBox, bx = b.max.x - b.min.x, by = b.max.y - b.min.y, bz = b.max.z - b.min.z;
        // Pflanzen und Ähnliches: hoch genug, etwa rund (Zäune, Stämme nicht), nicht aus der Ferne
        const rund = bx > 0.1 && bz > 0.1 && bx / bz > 0.55 && bx / bz < 1.8;
        const fern = /baum-fern|waldrand/.test(o.name) || o.material.transparent || leuchtet(o.material);
        if (o.name && rund && !fern && warnichtGras(o)) {
          let P = pflanzen.get(g);
          if (!P) pflanzen.set(g, (P = { geo: g, nah: false, wirft: false, liste: [], box: b }));
          if (/:n$/.test(o.material.customProgramCacheKey ? o.material.customProgramCacheKey() : '')) P.nah = true;
          for (let i = 0; i < (o.userData.voll || o.count); i++) {
            const e = new T.Matrix4();
            o.getMatrixAt(i, e);
            const el = e.elements;
            const k = Math.hypot(el[0], el[1], el[2]), h = by * Math.hypot(el[4], el[5], el[6]);
            const x = el[12], z = el[14], d = api.abstand(x, z);
            if (Math.abs(d) > 17 || h < 0.6) continue;
            P.liste.push({ m: o, i, e, x, z, s: -z, d, h, r: 0.5 * Math.max(bx, bz) * k });
            if (h > 1.1) P.wirft = true;
          }
          if (P.liste.length) { o.castShadow = false; o.receiveShadow = false; return; }
        }
      }
      const root = oberste(o);
      // Figuren werfen Schatten, empfangen aber keine: sonst liegen dunkle Flecken im Gesicht
      if (root === floRoot || wirte.has(root) || bewohner.has(root)) o.receiveShadow = false;
      if (!o.castShadow) return;
      o.castShadow = false;
      let w = wurzeln.get(root);
      if (!w) wurzeln.set(root, (w = { o: root, netze: [], an: false }));
      w.netze.push(o);
    });

    /* Ersatzform je Pflanzen-Geometrie: Drehkörper aus dem Umriss, etwas schmaler als das Original.
       Sie wird nur in die Schattenkarte gezeichnet (im Bild selbst: Anzahl 0 = kein Zeichenaufruf). */
    const BAENDER = 6, ECKEN = 7;
    function umriss(g, box) {
      const p = g.attributes.position, idx = g.index;
      const y0 = box.min.y, hoch = Math.max(0.01, box.max.y - y0);
      const cx = (box.min.x + box.max.x) / 2, cz = (box.min.z + box.max.z) / 2;
      const sum = new Array(BAENDER).fill(0), n = new Array(BAENDER).fill(0);
      const lies = (i) => (idx ? idx.getX(i) : i);
      const anzahl = idx ? idx.count : p.count;
      for (let i = 0; i + 2 < anzahl; i += 3) {
        const a = lies(i), b = lies(i + 1), c = lies(i + 2);
        const x = (p.getX(a) + p.getX(b) + p.getX(c)) / 3 - cx, y = (p.getY(a) + p.getY(b) + p.getY(c)) / 3, z = (p.getZ(a) + p.getZ(b) + p.getZ(c)) / 3 - cz;
        const k = clamp(Math.floor(((y - y0) / hoch) * BAENDER), 0, BAENDER - 1);
        sum[k] += Math.hypot(x, z); n[k]++;
      }
      const r = sum.map((v, k) => (n[k] ? (v / n[k]) * 1.02 : 0));
      for (let k = 0; k < BAENDER; k++) if (!r[k]) r[k] = Math.min(r[k - 1] || 0.1, r[k + 1] || 0.1);
      const punkte = [new T.Vector2(0, y0)];
      for (let k = 0; k < BAENDER; k++) punkte.push(new T.Vector2(r[k], y0 + ((k + 0.5) / BAENDER) * hoch));
      punkte.push(new T.Vector2(0, box.max.y - hoch * 0.05));
      const lathe = new T.LatheGeometry(punkte, ECKEN);
      lathe.translate(cx, 0, cz);
      return lathe;
    }
    pflanzen.forEach((P) => { if (P.wirft) P.umriss = umriss(P.geo, P.box); });

    /* ==================================================================
       Kontaktschatten: ein weicher Fleck je Podest, Pflanze, Aufbau, Figur
       ================================================================== */
    const fleckTex = api.textur(64, 64, (g) => {
      const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      r.addColorStop(0, 'rgba(255,255,255,1)');
      r.addColorStop(0.45, 'rgba(255,255,255,0.72)');
      r.addColorStop(0.75, 'rgba(255,255,255,0.22)');
      r.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = r;
      g.fillRect(0, 0, 64, 64);
    });
    const imBach = (x, z) => !!Z.bach && Math.abs(-z - api.bachBei(x)) < Z.bach.breite / 2 + 0.7;
    const normale = new T.Vector3();
    /** Fleck auf den Boden legen (dem Hang angeschmiegt) */
    function fleck(m4, x, z, r, y = null) {
      const e = 0.5;
      normale.set(api.boden(x - e, z) - api.boden(x + e, z), 2 * e, api.boden(x, z - e) - api.boden(x, z + e)).normalize();
      Q.setFromUnitVectors(HOCH, normale);
      V.set(x, (y == null ? api.boden(x, z) : y) + 0.09, z);
      S3.set(r * 2, 1, r * 2);
      return m4.compose(V, Q, S3);
    }
    const fest = []; // { x, z, r, y, pflanze }
    Z.stationen.forEach((o) => fest.push({ x: o.x, z: o.z, r: 2.7 }));
    if (Z.truhe) fest.push({ x: Z.truhe.x, z: Z.truhe.z, r: 3.1 });
    const box = new T.Box3(), mass = new T.Vector3(), mitte = new T.Vector3();
    wurzeln.forEach((w) => {
      const o = w.o;
      if (stationen.has(o) || wirte.has(o) || bewohner.has(o) || o === floRoot || (Z.truhe && o === Z.truhe.gruppe) || (Z.tor && o === Z.tor.gruppe) || o.name === 'bruecke') return;
      box.setFromObject(o);
      box.getSize(mass);
      box.getCenter(mitte);
      const r = 0.55 * Math.max(mass.x, mass.z);
      if (mass.y < 0.5 || r > 3.6 || r < 0.15 || box.min.y > api.boden(mitte.x, mitte.z) + 0.6) return;
      fest.push({ x: mitte.x, z: mitte.z, r: r * 1.15 });
    });
    let pflanzenFlecken = 0;
    pflanzen.forEach((P) => P.liste.forEach((e) => {
      if (pflanzenFlecken >= 700 || imBach(e.x, e.z)) return;
      pflanzenFlecken++;
      const r = clamp(e.r * (e.h > 2 ? 0.95 : 1.15), 0.3, 2.3);
      e.fleck = fest.length;
      fest.push({ x: e.x, z: e.z, r });
    }));
    const beweglich = []; // { o: Object3D, r: () => Zahl, figur }
    beweglich.push({ o: floRoot, r: 0.95 });
    Z.wirte.forEach((w) => beweglich.push({ o: w.huelle, r: 0.62 * w.k }));
    Z.bewohner.forEach((b) => beweglich.push({ o: b.gruppe, r: clamp((b.hoehe || 1.2) * 0.55, 0.45, 1.6), y0: b.y }));
    const fleckStoff = new T.MeshBasicMaterial({ color: nacht ? '#04041a' : '#0d2218', map: fleckTex, transparent: true, opacity: 0.3, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5 });
    const flecken = new T.InstancedMesh(new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), fleckStoff, fest.length + beweglich.length);
    fest.forEach((f, i) => flecken.setMatrixAt(i, fleck(M, f.x, f.z, f.r)));
    const null0 = new T.Matrix4().makeScale(0, 0, 0);
    /** Kein Fleck ohne Pflanze: was die Qualitätsstufe nicht zeichnet, bekommt auch keinen */
    function fleckenJeStufe() {
      pflanzen.forEach((P) => P.liste.forEach((e) => {
        if (e.fleck == null) return;
        const f = fest[e.fleck];
        flecken.setMatrixAt(e.fleck, e.i < anzahl(e.m) ? fleck(M, f.x, f.z, f.r) : null0);
      }));
      flecken.instanceMatrix.needsUpdate = true;
    }
    beweglich.forEach((b, i) => flecken.setMatrixAt(fest.length + i, null0));
    flecken.frustumCulled = false;
    flecken.renderOrder = -1;
    flecken.name = 'kontaktschatten';
    scene.add(flecken);

    function legeFlecken() {
      beweglich.forEach((b, i) => {
        const o = b.o;
        if (!o.visible) { flecken.setMatrixAt(fest.length + i, null0); return; }
        const p = o.position, s = -p.z;
        const grund = Z.bach && Math.abs(s - Z.bach.s) < Z.bach.halb ? api.wegHoehe(s, api.abstand(p.x, p.z)) : api.boden(p.x, p.z);
        const hoch = Math.max(0, p.y - grund);
        const klein = clamp(1 - hoch * 0.28, 0.45, 1);
        flecken.setMatrixAt(fest.length + i, fleck(M, p.x, p.z, b.r * klein, grund));
      });
      flecken.instanceMatrix.needsUpdate = true;
    }

    /* ==================================================================
       Lichthöfe um alles, was leuchtet
       ================================================================== */
    let hoefePunkte = null, hoefeJeStufe = () => {};
    {
      const hoefe = []; // { x, y, z, g, farbe, netz, i }
      const ZELLE = 1.1;
      /** Leuchtende Teile einer Geometrie in Klumpen (Mitte, Größe) */
      const klumpen = (g) => {
        const p = g.attributes.position, m = new Map();
        for (let i = 0; i < p.count; i++) {
          const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
          const k = Math.round(x / ZELLE) + ',' + Math.round(y / ZELLE) + ',' + Math.round(z / ZELLE);
          let c = m.get(k);
          if (!c) m.set(k, (c = { n: 0, x: 0, y: 0, z: 0, min: [x, y, z], max: [x, y, z] }));
          c.n++; c.x += x; c.y += y; c.z += z;
          [x, y, z].forEach((v, j) => { c.min[j] = Math.min(c.min[j], v); c.max[j] = Math.max(c.max[j], v); });
        }
        return [...m.values()].filter((c) => c.n >= 12).map((c) => ({ x: c.x / c.n, y: c.y / c.n, z: c.z / c.n, g: Math.max(c.max[0] - c.min[0], c.max[1] - c.min[1], c.max[2] - c.min[2]) }));
      };
      scene.updateMatrixWorld(true);
      netze.forEach((o) => {
        const m = o.material;
        if (!m || !leuchtet(m) || m.transparent || !o.geometry) return;
        // was sich bewegt (Figuren, Stationen), bekommt keinen Hof: er bliebe in der Luft stehen
        const root = oberste(o);
        if (root === floRoot || wirte.has(root) || bewohner.has(root) || stationen.has(root)) return;
        const liste = klumpen(o.geometry);
        const farbe = m.emissive.clone().lerp(new T.Color('#fff4d0'), 0.25);
        const dazu = (matrix, i = 0) => liste.forEach((c) => {
          if (hoefe.length >= 420) return;
          V.set(c.x, c.y, c.z).applyMatrix4(matrix);
          if (Math.abs(api.abstand(V.x, V.z)) > 22) return;
          const k = matrix.getMaxScaleOnAxis();
          hoefe.push({ x: V.x, y: V.y, z: V.z, g: clamp(c.g * k * 3.0, 0.7, 3.0), farbe, netz: o.isInstancedMesh ? o : null, i });
        });
        if (o.isInstancedMesh) {
          for (let i = 0; i < (o.userData.voll || o.count); i++) { o.getMatrixAt(i, M); dazu(M.premultiply(o.matrixWorld), i); }
        } else dazu(o.matrixWorld);
      });
      if (hoefe.length) {
        const pos = new Float32Array(hoefe.length * 3), col = new Float32Array(hoefe.length * 3), gr = new Float32Array(hoefe.length);
        hoefe.forEach((h, i) => { pos.set([h.x, h.y, h.z], i * 3); col.set([h.farbe.r, h.farbe.g, h.farbe.b], i * 3); gr[i] = h.g; });
        const g = new T.BufferGeometry();
        g.setAttribute('position', new T.BufferAttribute(pos, 3));
        g.setAttribute('farbe', new T.BufferAttribute(col, 3));
        g.setAttribute('groesse', new T.BufferAttribute(gr, 1));
        const mat = new T.ShaderMaterial({
          uniforms: { uZeit: Z.zeit, uHoehe: { value: 600 }, uTex: { value: api.weich() }, uDeck: { value: nacht ? 0.46 : 0.34 }, uRuhe: Z.wind },
          vertexShader: `
            uniform float uZeit, uHoehe, uRuhe; attribute vec3 farbe; attribute float groesse;
            varying vec3 vF; varying float vA;
            void main() {
              vec4 mv = modelViewMatrix * vec4(position, 1.0);
              mv.xyz += normalize(-mv.xyz) * groesse * 0.3; // vor die Lampe, sonst halb verdeckt
              gl_Position = projectionMatrix * mv;
              gl_PointSize = min(groesse * uHoehe / -mv.z, 200.0);
              vF = farbe;
              vA = (0.86 + 0.14 * uRuhe * sin(uZeit * 2.3 + position.x * 3.0 + position.z)) * smoothstep(3.0, 9.0, -mv.z) * (1.0 - smoothstep(55.0, 100.0, -mv.z));
            }`,
          fragmentShader: `
            uniform sampler2D uTex; uniform float uDeck; varying vec3 vF; varying float vA;
            void main() {
              float a = texture2D(uTex, gl_PointCoord).a * vA * uDeck;
              if (a < 0.005) discard;
              gl_FragColor = vec4(vF, a);
              #include <colorspace_fragment>
            }`,
          transparent: true, depthWrite: false, blending: T.AdditiveBlending,
        });
        const pts = new T.Points(g, mat);
        pts.name = 'lichthoefe';
        pts.frustumCulled = false;
        pts.renderOrder = 5;
        scene.add(pts);
        Z.partikel.push({ pts, mat, voll: null });
        hoefePunkte = pts;
        hoefeJeStufe = () => {
          hoefe.forEach((h, i) => { gr[i] = h.netz && h.i >= anzahl(h.netz) ? 0 : h.g; });
          g.attributes.groesse.needsUpdate = true;
        };
      }
    }

    /* ==================================================================
       Ferne: zwei Ketten im Dunst, wandern mit der Kamera
       ================================================================== */
    let ferne = null;
    const F = Object.assign({ art: 'huegel', farbe: '#3f7f72', hoehe: 1 }, FERNE[thema], Z.thema && Z.thema.ferne);
    if (F.art !== 'keine') {
      const dunst = new T.Color(Z.dunst.farbe), ton = new T.Color(F.farbe), weiss = new T.Color('#eef6ff'), c = new T.Color();
      const pos = [], col = [], idx = [];
      const N = 160;
      const rng = W.rng(W.hash('ferne-' + thema));
      const wellen = Array.from({ length: 8 }, () => rng() * Math.PI * 2);
      const profil = (a, k) => {
        const s = (f, i) => Math.sin(a * f + wellen[i + k * 4]);
        if (F.art === 'berge') {
          const zack = (f, i) => 1 - Math.abs(s(f, i));
          return 0.18 + 0.55 * Math.pow(zack(3.5, 0), 2) + 0.3 * Math.pow(zack(9, 1), 2) + 0.1 * Math.pow(zack(23, 2), 2);
        }
        if (F.art === 'duenen') return 0.34 + 0.2 * s(7, 0) + 0.13 * s(13, 1) + 0.03 * s(31, 2);
        return 0.42 + 0.22 * s(6, 0) + 0.15 * s(14, 1) + 0.07 * s(33, 2) + 0.035 * s(71, 3);
      };
      // [Abstand, Grundhöhe des Kamms, Ausschlag, Anteil der Farbe]
      [[262, 7, 26, 0.3], [205, 0, 17, 0.52]].forEach(([R, grund, aus2, anteil], k) => {
        const start = pos.length / 3;
        for (let i = 0; i <= N; i++) {
          // nur der Bogen voraus (−z); seitlich bis gut über den Bildrand
          const a = -1.75 + (i / N) * 3.5;
          const x = Math.sin(a) * R, z = -Math.cos(a) * R;
          const seite = F.seite ? glatt(-0.05, 0.3, a * F.seite) : 1;
          const h = -14 + (14 + grund + aus2 * profil(a, k) * (F.hoehe || 1)) * seite;
          const kamm = Math.max(h, -14);
          pos.push(x, -14, z, x, Math.min(kamm, 2), z, x, kamm, z);
          // unten Dunstfarbe (geht ins Gelände über), zum Kamm hin dunkler bzw. verschneit
          c.copy(dunst); col.push(c.r, c.g, c.b);
          c.copy(dunst).lerp(ton, anteil * 0.35); col.push(c.r, c.g, c.b);
          c.copy(dunst).lerp(ton, anteil);
          if (F.schnee) c.lerp(weiss, glatt(grund + aus2 * 0.42, grund + aus2 * 0.8, h) * 0.75);
          col.push(c.r, c.g, c.b);
        }
        for (let i = 0; i < N; i++) {
          const a = start + i * 3, b = a + 3;
          idx.push(a, b, a + 1, a + 1, b, b + 1, a + 1, b + 1, a + 2, a + 2, b + 1, b + 2);
        }
      });
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
      g.setAttribute('color', new T.Float32BufferAttribute(col, 3));
      g.setIndex(idx);
      ferne = new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, fog: false, depthTest: false, depthWrite: false, side: T.DoubleSide }));
      ferne.name = 'ferne';
      ferne.frustumCulled = false;
      ferne.renderOrder = -999; // gleich nach dem Himmel, alles Übrige deckt sie zu
      scene.add(ferne);
    }

    /* ==================================================================
       Vogelschwarm (nur am Tag)
       ================================================================== */
    let voegel = null;
    if (!nacht) {
      const ANZAHL = 7;
      const g = new T.BufferGeometry();
      // zwei Flügel; aSpitze: wie weit außen (schlägt)
      g.setAttribute('position', new T.Float32BufferAttribute([0, 0, -0.18, -0.75, 0, 0.12, 0, 0, 0.1, 0, 0, -0.18, 0, 0, 0.1, 0.75, 0, 0.12], 3));
      const mat = new T.ShaderMaterial({
        uniforms: { uZeit: Z.zeit, uRuhe: Z.wind, uFarbe: { value: new T.Color(F.farbe).multiplyScalar(0.55) } },
        vertexShader: `
          uniform float uZeit, uRuhe;
          void main() {
            vec3 p = position;
            float ph = instanceMatrix[3].x * 0.7 + float(gl_InstanceID) * 1.9;
            p.y += abs(p.x) * sin(uZeit * (3.0 + 5.0 * uRuhe) + ph) * 0.7;
            gl_Position = projectionMatrix * viewMatrix * instanceMatrix * vec4(p, 1.0);
          }`,
        fragmentShader: `
          uniform vec3 uFarbe;
          void main() { gl_FragColor = vec4(uFarbe, 1.0);
            #include <colorspace_fragment>
          }`,
        side: T.DoubleSide,
      });
      const im = (voegel = new T.InstancedMesh(g, mat, ANZAHL));
      im.name = 'voegel';
      im.frustumCulled = false;
      scene.add(im);
      Z.anim.push((dt, t) => {
        const tt = t * (W.reducedMotion ? 0.12 : 1);
        const s = Z.sicht, cx = api.x(s);
        const a = tt * 0.11;
        const mx = cx + Math.sin(a) * 17, mz = -(s + 62) + Math.cos(a) * 12, vx = Math.cos(a) * 17, vz = -Math.sin(a) * 12;
        Q.setFromAxisAngle(HOCH, Math.atan2(-vx, -vz));
        for (let i = 0; i < ANZAHL; i++) {
          const reihe = Math.ceil(i / 2), seit = i % 2 ? -1 : 1;
          V.set(seit * reihe * 1.5, Math.sin(tt * 1.3 + i) * 0.35, reihe * 1.3).applyQuaternion(Q);
          V.x += mx; V.y += api.basis(s) + 12.5; V.z += mz;
          S3.set(0.95, 0.95, 0.95);
          im.setMatrixAt(i, M.compose(V, Q, S3));
        }
        im.instanceMatrix.needsUpdate = true;
      });
    }

    /* ==================================================================
       Schatten: ein Netz für alle Werfer, Auswahl nach der Lage am Weg
       ================================================================== */
    const MAX_ECKEN = 72000, MAX_INDEX = SCHATTEN_DREIECKE[0] * 3;
    const orte = new T.BufferAttribute(new Float32Array(MAX_ECKEN * 3), 3).setUsage(T.DynamicDrawUsage);
    const reihenfolge = new T.BufferAttribute(new Uint32Array(MAX_INDEX), 1).setUsage(T.DynamicDrawUsage);
    const werferGeo = new T.BufferGeometry();
    werferGeo.setAttribute('position', orte);
    werferGeo.setIndex(reihenfolge);
    werferGeo.setDrawRange(0, 0);
    // FrontSide: in die Karte kommen die Rückseiten – so wirft nichts Flecken auf sich selbst
    const netzWerfer = new T.InstancedMesh(werferGeo, new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false }), 1);
    netzWerfer.setMatrixAt(0, new T.Matrix4());
    netzWerfer.name = 'schatten-werfer';
    netzWerfer.frustumCulled = false;
    netzWerfer.castShadow = true;
    netzWerfer.receiveShadow = false;
    netzWerfer.count = 0; // im Bild selbst nie (Anzahl 0 = kein Zeichenaufruf)
    netzWerfer.onBeforeShadow = () => { netzWerfer.count = 1; };
    netzWerfer.onAfterShadow = () => { netzWerfer.count = 0; };
    scene.add(netzWerfer);

    /** Vergröberte Form (Ecken auf ein Raster zusammengelegt): ecken = Nummern im Original */
    function raster(g, zelle, dreieckNummern) {
      const p = g.attributes.position, idx = g.index;
      const karte = new Map(), ecken = [], ind = [], schon = new Set();
      const ecke = (v) => {
        const k = Math.round(p.getX(v) / zelle) + ',' + Math.round(p.getY(v) / zelle) + ',' + Math.round(p.getZ(v) / zelle);
        let n = karte.get(k);
        if (n == null) { karte.set(k, (n = ecken.length)); ecken.push(v); }
        return n;
      };
      const anzahl = dreieckNummern ? dreieckNummern.length : Math.floor(dreiecke(g));
      for (let j = 0; j < anzahl; j++) {
        const d = (dreieckNummern ? dreieckNummern[j] : j) * 3;
        const a = ecke(idx ? idx.getX(d) : d), b = ecke(idx ? idx.getX(d + 1) : d + 1), c = ecke(idx ? idx.getX(d + 2) : d + 2);
        if (a === b || b === c || a === c) continue;
        // gleiche Ecken in gleicher Drehrichtung nur einmal
        const k = a < b && a < c ? a + ',' + b + ',' + c : b < c ? b + ',' + c + ',' + a : c + ',' + a + ',' + b;
        if (schon.has(k)) continue;
        schon.add(k);
        ind.push(a, b, c);
      }
      return { ecken, ind };
    }

    /* Ein Werfer: ein Netz (oder eine Instanz, oder ein Wegstück eines langen Netzes).
       art: 0 Flo, 1 Gastgeber, 2 Station, 3 Kiste/Tor/Brücke, 4 Bewohner, 5 Kulisse, 7 Pflanze */
    const alle = [], baeume = [];
    const neuerWerfer = (o) => Object.assign({ netz: null, i: -1, root: null, art: 5, form: null, pos: null, stand: new Float64Array(16), version: -1, mitte: new T.Vector3(), welt: new T.Matrix4(), s: 0, fern: 0, rang: 0, drin: false, neu: false }, o);
    const zellen = new Map(); // Geometrie + Rasterweite → Form (Instanzen teilen sie)
    function teile(netz, root, art) {
      const g = netz.geometry;
      if (!g.boundingBox) g.computeBoundingBox();
      const lang = art === 5 && !netz.isInstancedMesh && !netz.isSkinnedMesh && new T.Box3().copy(g.boundingBox).applyMatrix4(netz.matrixWorld).getSize(V).z > 14;
      if (netz.isInstancedMesh) {
        for (let i = 0; i < netz.instanceMatrix.count; i++) alle.push(neuerWerfer({ netz, i, root, art, mitte: g.boundingBox.getCenter(new T.Vector3()) }));
      } else if (lang) {
        // lange Kulissen (Zäune, Häuserzeilen) nach Wegstücken teilen
        const p = g.attributes.position, idx = g.index, stuecke = new Map();
        for (let d = 0; d < Math.floor(dreiecke(g)); d++) {
          V.fromBufferAttribute(p, idx ? idx.getX(d * 3) : d * 3).applyMatrix4(netz.matrixWorld);
          const k = Math.floor(V.z / 8);
          let l = stuecke.get(k);
          if (!l) stuecke.set(k, (l = []));
          l.push(d);
        }
        stuecke.forEach((l) => {
          const b = new T.Box3();
          l.forEach((d) => b.expandByPoint(V.fromBufferAttribute(p, idx ? idx.getX(d * 3) : d * 3)));
          alle.push(neuerWerfer({ netz, root, art, stueck: l, mitte: b.getCenter(new T.Vector3()) }));
        });
      } else alle.push(neuerWerfer({ netz, root, art, mitte: g.boundingBox.getCenter(new T.Vector3()) }));
    }
    wurzeln.forEach((w) => {
      const o = w.o;
      const art = o === floRoot ? 0 : wirte.has(o) ? 1 : stationen.has(o) ? 2 : (Z.truhe && o === Z.truhe.gruppe) || (Z.tor && o === Z.tor.gruppe) || o.name === 'bruecke' ? 3 : bewohner.has(o) ? 4 : 5;
      w.netze.forEach((n) => teile(n, o, art));
    });
    pflanzen.forEach((P) => {
      if (!P.umriss) return;
      const g = P.umriss, form = { ecken: Array.from({ length: g.attributes.position.count }, (_, k) => k), ind: Array.from(g.index.array) };
      P.liste.forEach((e) => baeume.push(neuerWerfer({ pflanze: e, nah: P.nah, art: 7, geo: g, form, mitte: new T.Vector3() })));
    });

    const sichtbar = (o) => { for (let p = o; p && p !== scene; p = p.parent) if (!p.visible) return false; return true; };
    /** Lage in der Welt; false: wird gerade gar nicht gezeichnet */
    function lage3d(w) {
      if (w.pflanze) {
        const e = w.pflanze;
        if (e.i >= anzahl(e.m) || Math.abs(e.d) >= 14) return false;
        w.welt.copy(e.e);
        // wie das Original: dicht vor der Kamera geduckt
        if (w.nah) { const k = 0.16 + 0.84 * glatt(6.5, 12.5, camera.position.z - e.z); const el = w.welt.elements; for (const i of [0, 1, 2, 4, 5, 6, 8, 9, 10]) el[i] *= k; }
        w.s = e.s;
        return true;
      }
      const n = w.netz;
      if ((w.i >= 0 && w.i >= anzahl(n)) || n.material.visible === false || !sichtbar(n)) return false;
      if (w.i >= 0) w.welt.fromArray(n.userData.orig || n.instanceMatrix.array, w.i * 16).premultiply(n.matrixWorld);
      else w.welt.copy(n.matrixWorld);
      if (n.isSkinnedMesh) w.s = -w.root.position.z;
      else w.s = -V.copy(w.mitte).applyMatrix4(w.welt).z;
      return true;
    }
    /** Form beim ersten Gebrauch vergröbern */
    function formVon(w) {
      if (w.form) return w.form;
      const g = w.netz.geometry;
      const zelle = FEIN / clamp(w.welt.getMaxScaleOnAxis(), 0.4, 8);
      if (w.stueck) w.form = raster(g, zelle, w.stueck);
      else {
        const k = g.uuid + ':' + Math.round(zelle * 200);
        w.form = zellen.get(k);
        if (!w.form) zellen.set(k, (w.form = raster(g, zelle)));
      }
      return w.form;
    }
    /** Ecken in Welt-Koordinaten neu rechnen, falls sich etwas bewegt hat */
    function rechne(w) {
      const skin = !!(w.netz && w.netz.isSkinnedMesh);
      const geo = w.geo || w.netz.geometry, p = geo.attributes.position;
      const el = w.welt.elements;
      let gleich = !skin && w.pos && w.version === p.version;
      if (gleich) for (let i = 0; i < 16; i++) if (Math.abs(el[i] - w.stand[i]) > 1e-4) { gleich = false; break; }
      if (gleich) return false;
      w.stand.set(el);
      w.version = p.version;
      const ecken = w.form.ecken;
      if (!w.pos) w.pos = new Float32Array(ecken.length * 3);
      for (let k = 0; k < ecken.length; k++) {
        if (skin) w.netz.getVertexPosition(ecken[k], V);
        else V.fromBufferAttribute(p, ecken[k]);
        V.applyMatrix4(w.welt);
        w.pos[k * 3] = V.x; w.pos[k * 3 + 1] = V.y; w.pos[k * 3 + 2] = V.z;
      }
      return true;
    }
    /** Dreiecke eines Werfers (doppelseitige Stoffe: beide Seiten) */
    const tris = (w) => (w.form.ind.length / 3) * (w.netz && w.netz.material.side === T.DoubleSide ? 2 : 1);

    let belegung = []; // Werfer in der Reihenfolge, in der sie im Netz liegen
    const kandidaten = [];
    /** Wer wirft, und seine Ecken ins Netz. Hängt nur an der Lage am Weg (nicht am übrigen Bild). */
    function fuelle(grenze) {
      const s = Z.sicht;
      let benutzt = 0, ecken = 0, nBaum = 0;
      const nimm = (w) => {
        const t = tris(w), n = w.form.ecken.length;
        if (benutzt + t > grenze || ecken + n > MAX_ECKEN) return false;
        benutzt += t; ecken += n;
        w.neu = true;
        return true;
      };
      // Rang: Wichtigkeit, dann Nähe; wer schon wirft, behält seinen Platz eher (kein Hin und Her)
      const sammle = (liste, von, bis) => {
        kandidaten.length = 0;
        for (const w of liste) {
          if (!lage3d(w)) continue;
          const ab = w.s - s;
          // wer schon wirft, darf etwas über den Rand: Tiere, die dort hin und her laufen, flackern nicht
          const spiel = w.drin ? 2 : 0;
          if (w.art > 0 && (ab < von - spiel || ab > bis + spiel)) continue;
          const nahe = Math.abs(ab - 3);
          w.fern = nahe - (w.drin ? 2 : 0);
          w.rang = w.art === 2 && nahe >= 9 ? 6 : w.art;
          kandidaten.push(w);
        }
        kandidaten.sort((a, b) => a.rang - b.rang || a.fern - b.fern);
        return kandidaten;
      };
      alle.forEach((w) => { w.neu = false; });
      baeume.forEach((w) => { w.neu = false; });
      // erst alles Feste bis auf den Anteil der Bäume, dann die nächsten Bäume in den Rest
      const rahmen = grenze;
      grenze = rahmen - Math.min(BAUM_ANTEIL, rahmen * 0.3);
      if (!baeume.length) grenze = rahmen;
      for (const w of sammle(alle, -6, 24)) { formVon(w); nimm(w); }
      grenze = rahmen;
      for (const w of sammle(baeume, -5, 22)) if (nimm(w)) nBaum++; else break;

      let anders = false;
      for (const w of belegung) if (!w.neu) { anders = true; break; }
      const liste = [];
      for (const w of alle) if (w.neu) liste.push(w);
      for (const w of baeume) if (w.neu) liste.push(w);
      if (liste.length !== belegung.length) anders = true;
      else if (!anders) for (let i = 0; i < liste.length; i++) if (liste[i] !== belegung[i]) { anders = true; break; }
      alle.forEach((w) => { w.drin = w.neu; });
      baeume.forEach((w) => { w.drin = w.neu; });
      belegung = liste;

      const pos = orte.array, ind = reihenfolge.array;
      if (anders) { orte.clearUpdateRanges(); reihenfolge.clearUpdateRanges(); }
      let v = 0, n = 0, bewegt = false;
      for (const w of liste) {
        const geaendert = rechne(w);
        if (anders || geaendert) {
          pos.set(w.pos, v * 3);
          if (!anders) { orte.addUpdateRange(v * 3, w.pos.length); bewegt = true; }
        }
        if (anders) {
          const f = w.form.ind, seite = w.netz ? w.netz.material.side : T.FrontSide;
          // gespiegelte Teile drehen ihre Dreiecke um
          const dreh = (w.welt.determinant() < 0) !== (seite === T.BackSide);
          for (let i = 0; i < f.length; i += 3) { ind[n++] = v + f[i]; ind[n++] = v + f[i + (dreh ? 2 : 1)]; ind[n++] = v + f[i + (dreh ? 1 : 2)]; }
          if (seite === T.DoubleSide) for (let i = 0; i < f.length; i += 3) { ind[n++] = v + f[i]; ind[n++] = v + f[i + 2]; ind[n++] = v + f[i + 1]; }
        }
        v += w.pos.length / 3;
      }
      if (anders) {
        orte.needsUpdate = true;
        reihenfolge.needsUpdate = true;
        werferGeo.setDrawRange(0, n);
        info.dreiecke = n / 3;
        info.aufrufe = n ? 1 : 0;
        info.werfer = new Set(liste.map((w) => w.root || w.pflanze.m)).size;
        info.baeume = nBaum;
        info.wechsel++;
      } else if (bewegt) orte.needsUpdate = true;
    }

    const frustum = new T.Frustum(), funken = [];
    const info = { an: false, grund: '', werfer: 0, aufrufe: 0, dreiecke: 0, baeume: 0, wechsel: 0 };
    let stufe = { schatten: 0 }, zaehler = 0, geprueft = false;
    let engpass = 0, ruhe = 0, knapp = 0;
    const lage = { zeit: 0, n: 0, summe: 0, start: 0 };

    /** Was der Haupt-Durchgang gleich zeichnet (wie three.js zählt) */
    function hauptDurchgang() {
      frustum.setFromProjectionMatrix(M.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
      let aufrufe = 0, summe = 0;
      funken.length = 0;
      scene.traverseVisible((o) => {
        const g = o.geometry, m = o.material;
        if (!g || !m || (o.isInstancedMesh && !o.count)) return;
        if (o.isSprite) { if (o.frustumCulled && !frustum.intersectsSprite(o)) return; } else if (o.frustumCulled && !frustum.intersectsObject(o)) return;
        if (Array.isArray(m)) { aufrufe += g.groups.length; summe += dreiecke(g); return; }
        if (!m.visible) return;
        const mal = m.transparent && m.side === T.DoubleSide && !m.forceSinglePass ? 2 : 1;
        aufrufe += mal;
        if (o.userData.funke) funken.push(o);
        if (o.isMesh || o.isSprite) summe += Math.min(dreiecke(g), g.drawRange.count / 3) * (o.isInstancedMesh ? o.count : 1) * mal;
      });
      return { aufrufe, tris: summe };
    }

    /** Zierde (Vögel, Lichthöfe) weicht, wenn das Bild selbst fast das Budget braucht */
    function zierde(an) {
      if (voegel) voegel.visible = an;
      if (hoefePunkte) hoefePunkte.visible = an;
    }

    function ohneSchatten(grund) {
      aus = grund || 'aus';
      sonne.castShadow = false;
      const sh = sonne.shadow;
      if (sh.map) { sh.map.dispose(); sh.map = null; }
      fleckStoff.opacity = nacht ? 0.5 : 0.42;
    }

    function messe(ms) {
      if (!(ms > 0) || ms > 250) return; // Pause, anderer Tab, Ruckler beim Laden
      if (lage.n < 0) { lage.n++; return; }
      lage.n++;
      lage.summe += ms;
      if (lage.summe < 4000) return;
      if (lage.summe / lage.n > LANGSAM) ohneSchatten('Bildrate');
      lage.n = 0;
      lage.summe = 0;
    }
    lage.n = -45; // Anlauf nicht mitmessen

    return {
      /** Qualitätsstufe (Engine): { schatten: Kantenlänge der Karte, 0 = keine } */
      stufe(q) {
        stufe = q;
        const an = q.schatten > 0 && !aus;
        const sh = sonne.shadow;
        sonne.castShadow = an;
        if (!an && sh.map) { sh.map.dispose(); sh.map = null; }
        if (an && sh.mapSize.x !== q.schatten) {
          sh.mapSize.set(q.schatten, q.schatten);
          if (sh.map) { sh.map.dispose(); sh.map = null; }
        }
        engpass = 0;
        fleckenJeStufe();
        hoefeJeStufe();
        // mit Schattenkarte nur ein Hauch unter Bäumen und Figuren, ohne sie deutlich
        fleckStoff.opacity = an ? (nacht ? 0.34 : 0.26) : nacht ? 0.5 : 0.42;
      },
      /** nach Kamera und Animationen, vor dem Zeichnen. steht: Standbild (einfrieren) */
      vorBild(dt, t, steht) {
        legeFlecken();
        if (ferne) ferne.position.set(camera.position.x, api.basis(Z.sicht), camera.position.z);
        if (sonne.castShadow && aus) this.stufe(stufe);
        info.an = sonne.castShadow;
        info.grund = aus;
        if (!sonne.castShadow) {
          werferGeo.setDrawRange(0, 0);
          belegung = [];
          info.werfer = 0; info.aufrufe = 0; info.dreiecke = 0; info.baeume = 0;
          // ohne Schatten (schwache Geräte) auch ohne Zierde
          zierde(false);
          return false;
        }
        // Lage aller Teile wie gleich im Bild (auch neue Funken und Staubwölkchen)
        scene.updateMatrixWorld();
        camera.updateMatrixWorld();
        if (knapp > 0) knapp--;
        zierde(!knapp);
        const haupt = hauptDurchgang();
        if (!knapp && haupt.aufrufe + 1 > MAX_AUFRUFE) { knapp = 180; zierde(false); }
        // reicht das nicht (viele Staubwölkchen beim Laufen), verglühen ein paar Funken früher
        for (let zuviel = haupt.aufrufe + 1 - MAX_AUFRUFE; zuviel > 0 && funken.length; zuviel--) funken.pop().visible = false;
        // Schattenumfang: nur verkleinern, wenn es wirklich nicht passt, und erst später wieder größer
        const vorher = engpass;
        while (engpass < SCHATTEN_DREIECKE.length - 1 && haupt.tris + SCHATTEN_DREIECKE[engpass] > MAX_DREIECKE) engpass++;
        if (engpass !== vorher || !engpass || haupt.tris + SCHATTEN_DREIECKE[engpass - 1] > MAX_DREIECKE - 4000) ruhe = 0;
        else if (steht || ++ruhe > 150) { engpass--; ruhe = 0; }
        // auf mittlerer Stufe reicht jedes zweite Bild (Standbild: immer)
        zaehler++;
        if (!steht && stufe.schatten < 1500 && zaehler % 2 && sonne.shadow.map) return false;
        fuelle(SCHATTEN_DREIECKE[engpass]);
        return true;
      },
      /** nach dem ersten Bild mit Schatten: Fehler? → true, die Engine zeichnet noch einmal ohne */
      pruefe(r) {
        if (geprueft || !sonne.castShadow) return false;
        geprueft = true;
        const gl = r.getContext();
        const kaputt = (r.info.programs || []).some((p) => p.diagnostics && p.diagnostics.runnable === false);
        const fehler = gl.getError();
        if (kaputt || (fehler !== gl.NO_ERROR && fehler !== gl.CONTEXT_LOST_WEBGL)) { ohneSchatten(kaputt ? 'Programm' : 'WebGL-Fehler ' + fehler); return true; }
        return false;
      },
      /** Bildabstand messen (nicht im Standbild) */
      nachBild(steht) {
        const jetzt = performance.now();
        if (!steht && sonne.castShadow && lage.start) messe(jetzt - lage.start);
        lage.start = steht ? 0 : jetzt;
      },
      ohneSchatten,
      messe,
      info: () => Object.assign({}, info, { grund: aus, an: sonne.castShadow }),
    };
  };
  /** Diagnose/Tests: die Sperre der Sitzung wieder aufheben */
  W.reiseGlanz.zuruecksetzen = () => { aus = ''; };
})();
