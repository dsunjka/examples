/* ==========================================================================
   Station „Geometrie“ (Klasse 4) – reine Rechnung ohne Oberfläche, Zufall und Texte: LT.k4.geo.kern, in Node module.exports.
   Danach laden: geo-svg.js, geo-tasks.js, geometrie.js.

   SCHREIBWEISEN
     Figur, Netz   Zeilen von oben nach unten: '.#./###/.#.'; als Liste [[x, y], …] (x nach rechts, y nach unten, ab 0)
     Bauplan       hintere Reihe zuerst: '321/210'; als Liste [[3, 2, 1], [2, 1, 0]]
     Gitterpunkt   [x, y], y nach unten        Strecke / Gerade   [[x, y], [x, y]]
     Achse         { art: 's' | 'w' | 'd' | 'e', c }: s senkrecht x = c, w waagerecht y = c, d von links oben nach rechts unten
                   (y = x + c), e von links unten nach rechts oben (x + y = c)
   Alles ganzzahlig: keine Vergleiche mit Kommazahlen.
   ========================================================================== */
(function (root) {
  'use strict';
  const K = {};
  const abs = Math.abs;
  const ggt = (a, b) => { a = abs(a); b = abs(b); while (b) { const t = a % b; a = b; b = t; } return a; };
  const summe = (l) => l.reduce((a, b) => a + b, 0);
  const key = (p) => p[0] + ',' + p[1];
  K.ggt = ggt; K.summe = summe; K.key = key;

  /* ======================= Kästchenfiguren ======================= */
  const lies = (s) => { const out = []; s.split('/').forEach((z, y) => z.split('').forEach((c, x) => { if (c !== '.' && c !== '0') out.push([x, y]); })); return out; };
  const masse = (c) => ({ b: Math.max(...c.map((p) => p[0])) + 1, h: Math.max(...c.map((p) => p[1])) + 1 });
  /** nach links oben schieben und ordnen */
  const schiebe = (c) => { const mx = Math.min(...c.map((p) => p[0])), my = Math.min(...c.map((p) => p[1])); return c.map(([x, y]) => [x - mx, y - my]).sort((a, b) => a[1] - b[1] || a[0] - b[0]); };
  const zeig = (c) => { const { b, h } = masse(c), s = new Set(c.map(key)); return Array.from({ length: h }, (_, y) => Array.from({ length: b }, (__, x) => (s.has(x + ',' + y) ? '#' : '.')).join('')).join('/'); };
  /** die 8 Lagen: 4 Drehungen, 4 Spiegelungen */
  const D4 = [([x, y]) => [x, y], ([x, y]) => [-y, x], ([x, y]) => [-x, -y], ([x, y]) => [y, -x], ([x, y]) => [-x, y], ([x, y]) => [x, -y], ([x, y]) => [y, x], ([x, y]) => [-y, -x]];
  const lagen = (s) => Array.from(new Set(D4.map((f) => zeig(schiebe(lies(s).map(f))))));
  const normal = (s) => lagen(s).sort()[0];
  const kongruent = (a, b) => normal(a) === normal(b);
  const RICHT = { O: [1, 0], W: [-1, 0], S: [0, 1], N: [0, -1] };
  const nachbarn = (p) => ['O', 'W', 'S', 'N'].map((r) => [p[0] + RICHT[r][0], p[1] + RICHT[r][1]]);
  function verbunden(c) {
    if (!c.length) return false;
    const s = new Set(c.map(key)), weg = [c[0]];
    s.delete(key(c[0]));
    while (weg.length) nachbarn(weg.pop()).forEach((q) => { if (s.delete(key(q))) weg.push(q); });
    return !s.size;
  }
  /** freie Nachbarfelder einer Figur */
  function rand(c) {
    const s = new Set(c.map(key)), out = new Map();
    c.forEach((p) => nachbarn(p).forEach((q) => { if (!s.has(key(q))) out.set(key(q), q); }));
    return Array.from(out.values());
  }
  const umfang = (c) => { const s = new Set(c.map(key)); return summe(c.map((p) => nachbarn(p).filter((q) => !s.has(key(q))).length)); };
  function hatLoch(c) {
    const { b, h } = masse(schiebe(c)), s = new Set(schiebe(c).map(key)), leer = [];
    for (let y = -1; y <= h; y++) for (let x = -1; x <= b; x++) if (!s.has(x + ',' + y)) leer.push([x, y]);
    return !verbunden(leer);
  }
  const istRechteck = (c) => { const n = schiebe(c), m = masse(n); return n.length === m.b * m.h; };
  /** Kästchenfigur an einer Spiegelachse gleich? → Arten der Achsen ('s', 'w', 'd', 'e') */
  const zellAchsen = (c) => { const z = zeig(schiebe(c)); return [['s', 4], ['w', 5], ['d', 6], ['e', 7]].filter(([, i]) => zeig(schiebe(c.map(D4[i]))) === z).map((x) => x[0]); };
  /** Randlinie einer Kästchenfigur ohne Loch und ohne reine Eckberührung → Eckpunkte oder null */
  function umriss(c) {
    const s = new Set(c.map(key)), nach = new Map();
    const seite = (a, b) => { if (nach.has(key(a))) nach.set(key(a), null); else nach.set(key(a), b); };
    c.forEach(([x, y]) => {
      if (!s.has(x + ',' + (y - 1))) seite([x, y], [x + 1, y]);
      if (!s.has((x + 1) + ',' + y)) seite([x + 1, y], [x + 1, y + 1]);
      if (!s.has(x + ',' + (y + 1))) seite([x + 1, y + 1], [x, y + 1]);
      if (!s.has((x - 1) + ',' + y)) seite([x, y + 1], [x, y]);
    });
    if (Array.from(nach.values()).includes(null)) return null;
    const p0 = c.slice().sort((a, b) => a[1] - b[1] || a[0] - b[0])[0], weg = [];
    let p = p0;
    do { weg.push(p); p = nach.get(key(p)); } while (key(p) !== key(p0));
    return weg.length === nach.size ? ecken(weg) : null;
  }
  Object.assign(K, { lies, zeig, masse, schiebe, lagen, normal, kongruent, nachbarn, verbunden, rand, umfang, hatLoch, istRechteck, zellAchsen, umriss, RICHT, D4 });

  /* ======================= Würfelnetze: Würfel abrollen ======================= */
  /* Würfelzustand { u oben, d unten, n, s, e, w }; auf dem Netz ist n die Seite zur Zeile darüber. */
  const ROLL = {
    O: (z) => ({ u: z.w, e: z.u, d: z.e, w: z.d, n: z.n, s: z.s }),
    W: (z) => ({ u: z.e, w: z.u, d: z.w, e: z.d, n: z.n, s: z.s }),
    S: (z) => ({ u: z.n, s: z.u, d: z.s, n: z.d, e: z.e, w: z.w }),
    N: (z) => ({ u: z.s, n: z.u, d: z.n, s: z.d, e: z.e, w: z.w }),
  };
  /** Zustand des Würfels auf jedem Feld. Die Nummern 0..5 sind so vergeben, dass Gegenflächen zusammen 5 ergeben. */
  function abrollen(c) {
    const s = new Set(c.map(key)), auf = new Map([[key(c[0]), { u: 0, d: 5, n: 1, s: 4, e: 2, w: 3 }]]), weg = [c[0]];
    while (weg.length) {
      const p = weg.pop(), z = auf.get(key(p));
      Object.keys(RICHT).forEach((r) => {
        const q = [p[0] + RICHT[r][0], p[1] + RICHT[r][1]];
        if (s.has(key(q)) && !auf.has(key(q))) { auf.set(key(q), ROLL[r](z)); weg.push(q); }
      });
    }
    return auf;
  }
  const flaechen = (c) => { const a = abrollen(c); return c.map((p) => (a.has(key(p)) ? a.get(key(p)).d : null)); };
  const istNetz = (c) => c.length === 6 && verbunden(c) && new Set(flaechen(c)).size === 6;
  const gegenueber = (c, i) => { const f = flaechen(c); return f.indexOf(5 - f[i]); };
  /** Welches Feld stößt nach dem Falten an die Kante r ('N', 'O', 'S', 'W') von Feld i? */
  const anKante = (c, i, r) => flaechen(c).indexOf(abrollen(c).get(key(c[i]))[{ N: 'n', O: 'e', S: 's', W: 'w' }[r]]);
  /** Felder, an denen ein sechstes Quadrat das Netz fertig macht */
  const ergaenzungen = (c) => rand(c).filter((q) => istNetz(c.concat([q])));
  /** Liegen zwei Felder in einer Reihe mit genau einem Feld dazwischen? */
  const inReihe = (c, i, j) => { const [a, b] = c[i], [x, y] = c[j]; return (a === x && abs(b - y) === 2 || b === y && abs(a - x) === 2) && c.some((p) => p[0] * 2 === a + x && p[1] * 2 === b + y); };
  const NETZE = ['.#./###/.#./.#.', '#.../####/#...', '#.../####/.#..', '#.../####/..#.', '#.../####/...#', '.#./##./.##/.#.',
    '#../###/.#./.#.', '#../##./.##/.#.', '#../##./.#./.##', '#../##./.##/..#', '#./#./##/.#/.#'];
  Object.assign(K, { abrollen, flaechen, istNetz, gegenueber, anKante, ergaenzungen, inReihe, ROLL });

  /** alle freien Figuren aus n Kästchen (Normalformen), nur einmal berechnet */
  const FERTIG = { 1: ['#'] };
  function figuren(n) {
    if (!FERTIG[n]) {
      const s = new Set();
      figuren(n - 1).forEach((f) => { const c = lies(f); rand(c).forEach((q) => s.add(normal(zeig(schiebe(c.concat([q])))))); });
      FERTIG[n] = Array.from(s);
    }
    return FERTIG[n];
  }
  K.figuren = figuren;
  const block = (c) => { const s = new Set(c.map(key)); return c.some(([x, y]) => [[x + 1, y], [x, y + 1], [x + 1, y + 1]].every((q) => s.has(key(q)))); };
  const reihe = (c) => { const s = new Set(c.map(key)); return Math.max(...c.map(([x, y]) => Math.max(...[[1, 0], [0, 1]].map(([a, b]) => { let k = 1; while (s.has((x + a * k) + ',' + (y + b * k))) k++; return k; })))); };
  K.block = block; K.reihe = reihe;
  /** Sechslinge nach Art: Netze (vierer = mit Viererreihe, andere), Nicht-Netze: block (2×2), lang (5 oder 6 in einer Reihe), falle (falsch, aber unauffällig) */
  K.sechslinge = (function () {
    let m = null;
    return () => {
      if (m) return m;
      m = { vierer: [], andere: [], block: [], lang: [], falle: [] };
      figuren(6).forEach((s) => { const c = lies(s); m[istNetz(c) ? (reihe(c) === 4 ? 'vierer' : 'andere') : block(c) ? 'block' : reihe(c) >= 5 ? 'lang' : 'falle'].push(s); });
      return m;
    };
  })();
  K.NETZE = NETZE;

  /* ======================= Würfel kippen und Würfelbilder ======================= */
  /* Würfel { o, v, r }: oben, vorn, rechts. Gegenüber liegt s − Zahl (Augen: s = 7, Netznummern: s = 5). */
  const KIPP = {
    rechts: (w, s) => ({ o: s - w.r, v: w.v, r: w.o }),
    links: (w, s) => ({ o: w.r, v: w.v, r: s - w.o }),
    vorn: (w, s) => ({ o: s - w.v, v: w.o, r: w.r }),
    hinten: (w, s) => ({ o: w.v, v: s - w.o, r: w.r }),
  };
  const kippe = (w, richtung, s) => KIPP[richtung](w, s == null ? 7 : s);
  /** alle 24 Lagen des Würfels, der aus dem Netz entsteht (Zeichen außen): 'oben,vorn,rechts' als Feldnummern des Netzes */
  function wuerfelbilder(c) {
    const f = flaechen(c), z = abrollen(c).get(key(c[0])), out = new Set(), weg = [{ o: z.n, v: z.d, r: z.e }];
    while (weg.length) {
      const w = weg.pop(), k = [w.o, w.v, w.r].map((x) => f.indexOf(x)).join();
      if (out.has(k)) continue;
      out.add(k);
      Object.keys(KIPP).forEach((r) => weg.push(kippe(w, r, 5)));
    }
    return out;
  }
  Object.assign(K, { kippe, wuerfelbilder });

  /* ======================= Würfelbauten ======================= */
  const plan = (s) => s.split('/').map((z) => z.split('').map(Number));
  const planText = (H) => H.map((z) => z.join('')).join('/');
  const wuerfel = (H) => summe(H.map(summe));
  const vonVorn = (H) => H[0].map((_, x) => Math.max(...H.map((z) => z[x])));
  /** von rechts gesehen liegt vorn links */
  const vonRechts = (H) => H.map((z) => Math.max(...z)).reverse();
  /** Höhe über Grundfeld (x, y), y = 0 vorn; außerhalb 0 */
  const hoehe = (H, x, y) => { const z = H[H.length - 1 - y]; return (z && z[x]) || 0; };
  /** Sichtbarkeit der Deckfläche von Feld (x, y): 0, 1 (halb) oder 2 (ganz). Blick von vorn rechts oben. */
  function deckel(H, x, y) {
    const h = hoehe(H, x, y), W = H[0].length;
    let re = 1, li = 1;
    for (let j = 0; j <= W + H.length; j++) {
      const diag = hoehe(H, x + 1 + j, y - 1 - j) > h + j;
      if (diag || hoehe(H, x + 1 + j, y - j) > h + j) re = 0;
      if (diag || hoehe(H, x + j, y - 1 - j) > h + j) li = 0;
    }
    return re + li;
  }
  /** kleinste Sichtbarkeit aller Felder: 2 = alles ganz zu sehen, 1 = jedes Feld mindestens halb, 0 = nicht eindeutig */
  const sicht = (H) => Math.min(...H.map((z, i) => Math.min(...z.map((_, x) => deckel(H, x, H.length - 1 - i)))));
  /** Schrägbild als Dreiecke: welche Fläche welches Würfels ist wo zu sehen? → Map Dreieck → { art, w } */
  function dreiecke(H) {
    const T = H.length, W = H[0].length, bild = new Map(), felder = [];
    const pr = (x, y, z) => [x + y, y - x + 2 * z];
    const male = (a, b, c, d, art, w) => { // Viereck a b c d, geteilt an der kurzen Diagonale b–d
      [[a, b, d], [b, c, d]].forEach((t) => bild.set([0, 1].map((i) => t.reduce((m, p) => m + p[i], 0)).join(), { art, w }));
    };
    for (let y = T - 1; y >= 0; y--) for (let x = 0; x < W; x++) felder.push([x, y]);
    felder.sort((a, b) => (a[0] - a[1]) - (b[0] - b[1]));
    felder.forEach(([x, y]) => {
      male(pr(x, y, 0), pr(x + 1, y, 0), pr(x + 1, y + 1, 0), pr(x, y + 1, 0), 'boden', null);
    });
    felder.forEach(([x, y]) => {
      for (let z = 0; z < hoehe(H, x, y); z++) {
        const w = [x, y, z].join();
        male(pr(x, y, z + 1), pr(x + 1, y, z + 1), pr(x + 1, y + 1, z + 1), pr(x, y + 1, z + 1), 'oben', w);
        male(pr(x, y, z + 1), pr(x + 1, y, z + 1), pr(x + 1, y, z), pr(x, y, z), 'vorn', w);
        male(pr(x + 1, y, z), pr(x + 1, y + 1, z), pr(x + 1, y + 1, z + 1), pr(x + 1, y, z + 1), 'rechts', w);
      }
    });
    return bild;
  }
  /** Würfel, von denen im Schrägbild keine Fläche zu sehen ist */
  const versteckt = (H) => wuerfel(H) - new Set(Array.from(dreiecke(H).values()).map((d) => d.w).filter(Boolean)).size;
  /** Grundfläche zusammenhängend, keine leere Randreihe */
  function ordentlich(H) {
    const c = [];
    H.forEach((z, y) => z.forEach((h, x) => { if (h) c.push([x, y]); }));
    return verbunden(c) && H[0].some(Boolean) && H[H.length - 1].some(Boolean) && H.some((z) => z[0]) && H.some((z) => z[z.length - 1]);
  }
  const passt = (H, vorn, rechts) => vonVorn(H).join('') === vorn && vonRechts(H).join('') === rechts;
  /** kleinste Würfelzahl zu zwei Ansichten: gleiche Höhen teilen sich eine Säule */
  const wenigste = (vorn, rechts) => { const zahl = (s, h) => s.split('').filter((c) => Number(c) === h).length; return summe([1, 2, 3].map((h) => h * Math.max(zahl(vorn, h), zahl(rechts, h)))); };
  /** ein Bauplan mit der kleinsten Würfelzahl */
  function sparplan(vorn, rechts) {
    const v = vorn.split('').map(Number), r = rechts.split('').map(Number), H = r.map(() => v.map(() => 0));
    const offenV = v.map((_, i) => i), offenR = r.map((_, i) => i);
    const setze = (x, y, h) => { H[r.length - 1 - y][x] = h; };
    [3, 2, 1].forEach((h) => {
      const a = offenV.filter((i) => v[i] === h), b = offenR.filter((i) => r[i] === h);
      for (let i = 0; i < Math.max(a.length, b.length); i++) {
        const x = i < a.length ? a[i] : v.findIndex((q, k) => q >= h && !H[r.length - 1 - b[i]][k]);
        const y = i < b.length ? b[i] : r.findIndex((q, k) => q >= h && !H[r.length - 1 - k][x]);
        setze(x, y, h);
      }
    });
    return H;
  }
  Object.assign(K, { plan, planText, wuerfel, vonVorn, vonRechts, hoehe, deckel, sicht, dreiecke, versteckt, ordentlich, passt, wenigste, sparplan });

  /* ======================= Vielecke und Achsen ======================= */
  const kreuz = (u, v) => u[0] * v[1] - u[1] * v[0];
  const skalar = (u, v) => u[0] * v[0] + u[1] * v[1];
  const von = (a, b) => [b[0] - a[0], b[1] - a[1]];
  const im = (P, i) => P[((i % P.length) + P.length) % P.length];
  /** Zwischenpunkte auf geraden Seiten weglassen */
  function ecken(P) { return P.filter((p, i) => kreuz(von(im(P, i - 1), p), von(p, im(P, i + 1))) !== 0); }
  const flaeche2 = (P) => abs(summe(P.map((p, i) => kreuz(p, im(P, i + 1))))); // doppelter Flächeninhalt
  /** Symmetrieachsen als Paare von Punkten in halben Kästchen (Koordinaten verdoppelt) */
  function achsen(P0) {
    const P = ecken(P0), n = P.length, folge = [], punkt = [];
    P.forEach((p, i) => {
      const u = von(im(P, i - 1), p), q = im(P, i + 1), v = von(p, q);
      folge.push('E' + skalar(u, v) + '/' + kreuz(u, v), 'K' + skalar(v, v));
      punkt.push([2 * p[0], 2 * p[1]], [p[0] + q[0], p[1] + q[1]]);
    });
    const m = 2 * n, out = [];
    for (let j = 0; j < n; j++) {
      let ok = true;
      for (let k = 1; k < n && ok; k++) ok = folge[(j + k) % m] === folge[(j - k + m) % m];
      if (ok) out.push([punkt[j], punkt[j + n]]);
    }
    return out;
  }
  /** gekürzte Richtung mit festem Vorzeichen */
  const richtung = (a, b) => { const [x, y] = von(a, b), g = ggt(x, y), s = x < 0 || (x === 0 && y < 0) ? -1 : 1; return [s * x / g + 0, s * y / g + 0]; };
  /** Kennung einer Geraden durch zwei Punkte; halb = Koordinaten sind verdoppelt */
  const gerade = (a, b, halb) => { const [x, y] = richtung(a, b); return x + ',' + y + ',' + (a[0] * y - a[1] * x) * (halb ? 1 : 2); };
  const parallel = (g, h) => kreuz(von(g[0], g[1]), von(h[0], h[1])) === 0;
  const senkrecht = (g, h) => skalar(von(g[0], g[1]), von(h[0], h[1])) === 0;
  /** Gitterpunkte einer Geraden (Kennung) im Feld 0..b × 0..h, geordnet */
  function gitterpunkte(kenn, b, h) {
    const [dx, dy, c] = kenn.split(',').map(Number), out = [];
    for (let x = 0; x <= b; x++) for (let y = 0; y <= h; y++) if ((x * dy - y * dx) * 2 === c) out.push([x, y]);
    return out;
  }
  /** Ecken mit rechtem Winkel (nur nach außen zeigende; 270° zählt nicht) */
  function rechte(P) {
    const dreh = summe(P.map((p, i) => kreuz(p, im(P, i + 1)))) > 0 ? 1 : -1, out = [];
    P.forEach((p, i) => { const u = von(im(P, i - 1), p), v = von(p, im(P, i + 1)); if (skalar(u, v) === 0 && kreuz(u, v) * dreh > 0) out.push(i); });
    return out;
  }
  /** Ist jeder Winkel klar zu erkennen: genau 90° oder höchstens 75° beziehungsweise mindestens 105°? cos² 75° ≈ 0,067 */
  const klar = (u, v) => { const s = skalar(u, v); return s === 0 || s * s * 1000 >= 67 * skalar(u, u) * skalar(v, v); };
  const klareWinkel = (P) => P.every((p, i) => klar(von(p, im(P, i - 1)), von(p, im(P, i + 1))));
  const konvex = (P) => { const s = P.map((p, i) => Math.sign(kreuz(von(im(P, i - 1), p), von(p, im(P, i + 1))))); return s.every((x) => x === s[0] && x !== 0); };
  /** Zahl der Paare paralleler Gegenseiten eines Vierecks */
  const parallelPaare = (P) => [0, 1].filter((i) => parallel([P[i], P[i + 1]], [P[i + 2], im(P, i + 3)])).length;
  Object.assign(K, { kreuz, skalar, von, im, ecken, flaeche2, achsen, richtung, gerade, parallel, senkrecht, gitterpunkte, rechte, klar, klareWinkel, konvex, parallelPaare });

  /* ======================= Spiegeln und Strecken im Gitter ======================= */
  const spiegle = (p, a) => (a.art === 's' ? [2 * a.c - p[0], p[1]] : a.art === 'w' ? [p[0], 2 * a.c - p[1]] : a.art === 'd' ? [p[1] - a.c, p[0] + a.c] : [a.c - p[1], a.c - p[0]]);
  const aufAchse = (p, a) => key(spiegle(p, a)) === key(p);
  /** Vieleck (geschlossen) oder Streckenzug → Liste von Strecken */
  const strecken = (P, zu) => P.slice(1).map((q, i) => [P[i], q]).concat(zu ? [[P[P.length - 1], P[0]]] : []);
  const stueckKey = (a, b) => [key(a), key(b)].sort().join('-');
  /** Strecken in kleinste Gitterstücke zerlegt → Menge */
  function stuecke(l) {
    const s = new Set();
    l.forEach(([a, b]) => { const [x, y] = von(a, b), g = ggt(x, y); for (let i = 0; i < g; i++) s.add(stueckKey([a[0] + (x / g) * i, a[1] + (y / g) * i], [a[0] + (x / g) * (i + 1), a[1] + (y / g) * (i + 1)])); });
    return s;
  }
  const stueckPunkte = (k) => k.split('-').map((s) => s.split(',').map(Number));
  const seite = (a, b, c) => Math.sign(kreuz(von(a, b), von(a, c)));
  /** Kreuzen sich zwei kleinste Stücke (gemeinsame Endpunkte zählen nicht)? */
  const kreuzen = (k, l) => { const [a, b] = stueckPunkte(k), [c, d] = stueckPunkte(l); return seite(a, b, c) * seite(a, b, d) < 0 && seite(c, d, a) * seite(c, d, b) < 0; };
  /** Menge von Stücken → { code: 'ok', ecken } oder { code: 'leer' | 'offen' | 'kreuzt' } */
  function vieleck(menge) {
    const l = Array.from(menge), an = new Map();
    if (!l.length) return { code: 'leer' };
    l.forEach((k) => { const [a, b] = k.split('-'); [[a, b], [b, a]].forEach(([p, q]) => an.set(p, (an.get(p) || []).concat(q))); });
    if (Array.from(an.values()).some((x) => x.length === 1)) return { code: 'offen' };
    if (Array.from(an.values()).some((x) => x.length > 2)) return { code: 'kreuzt' };
    const start = l[0].split('-')[0], weg = [start];
    let vor = start, p = an.get(start)[0];
    while (p !== start) { weg.push(p); const q = an.get(p).find((x) => x !== vor) || start; vor = p; p = q; }
    if (weg.length !== an.size || l.some((k, i) => l.slice(i + 1).some((m) => kreuzen(k, m)))) return { code: 'kreuzt' };
    return { code: 'ok', ecken: ecken(weg.map((s) => s.split(',').map(Number))) };
  }
  Object.assign(K, { spiegle, aufAchse, strecken, stuecke, stueckKey, stueckPunkte, vieleck });

  /* ======================= Körper ======================= */
  const PLATT = { 3: 'dreieckig', 4: 'viereckig', 5: 'fünfeckig', 6: 'sechseckig', 8: 'achteckig' };
  K.PLATT = PLATT;
  const prisma = (n) => ({ ecken: 2 * n, kanten: 3 * n, flaechen: n + 2 });
  const pyramide = (n) => ({ ecken: n + 1, kanten: 2 * n, flaechen: n + 1 });
  K.prisma = prisma; K.pyramide = pyramide;
  /** eben: nur ebene Flächen. Ecken, Kanten und Flächen werden nur bei ebenen Körpern gefragt. */
  K.KOERPER = {
    wuerfel: Object.assign({ name: 'Würfel', eben: true }, prisma(4)),
    quader: Object.assign({ name: 'Quader', eben: true }, prisma(4)),
    prisma: Object.assign({ name: 'Prisma mit Dreieck', eben: true }, prisma(3)),
    pyramide: Object.assign({ name: 'Pyramide mit Quadrat', eben: true }, pyramide(4)),
    zylinder: { name: 'Zylinder' },
    kegel: { name: 'Kegel' },
    kugel: { name: 'Kugel' },
  };
  /** Kanten des Quaders: Ecken 0..7 = Bit 0 rechts, Bit 1 oben, Bit 2 hinten */
  K.QUADERKANTEN = [];
  for (let a = 0; a < 8; a++) [1, 2, 4].forEach((b) => { if (!(a & b)) K.QUADERKANTEN.push([a, a | b]); });
  /** Quadernetz: Würfelnetz mit den Maßen a (Breite von Feld 0), b (Höhe von Feld 0), c → [{ x, y, b, h, f }] oder null bei Überlappung */
  function quadernetz(c, a, b, t) {
    const auf = abrollen(c), mass = (f) => (f === 2 || f === 3 ? a : f === 1 || f === 4 ? b : t); // Abstand der Fläche f von ihrer Gegenfläche
    const gross = (p) => { const z = auf.get(key(p)); return { b: mass(z.e), h: mass(z.n), f: z.d }; };
    const out = new Map(), weg = [c[0]], s = new Set(c.map(key));
    out.set(key(c[0]), Object.assign({ x: 0, y: 0 }, gross(c[0])));
    while (weg.length) {
      const p = weg.pop(), r = out.get(key(p));
      nachbarn(p).forEach((q) => {
        if (!s.has(key(q)) || out.has(key(q))) return;
        const g = gross(q);
        out.set(key(q), Object.assign({ x: q[0] > p[0] ? r.x + r.b : q[0] < p[0] ? r.x - g.b : r.x, y: q[1] > p[1] ? r.y + r.h : q[1] < p[1] ? r.y - g.h : r.y }, g));
        weg.push(q);
      });
    }
    const l = c.map((p) => out.get(key(p)));
    if (l.some((r, i) => l.slice(i + 1).some((q) => r.x < q.x + q.b && q.x < r.x + r.b && r.y < q.y + q.h && q.y < r.y + r.h))) return null;
    const mx = Math.min(...l.map((r) => r.x)), my = Math.min(...l.map((r) => r.y));
    return l.map((r) => Object.assign({}, r, { x: r.x - mx, y: r.y - my }));
  }
  K.quadernetz = quadernetz;

  if (typeof module !== 'undefined' && module.exports) module.exports = K;
  if (root) {
    root.LT = root.LT || {};
    root.LT.k4 = root.LT.k4 || {};
    root.LT.k4.geo = root.LT.k4.geo || {};
    root.LT.k4.geo.kern = K;
  }
})(typeof window !== 'undefined' ? window : null);
