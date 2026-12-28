/* Eigenschaftsprüfung der Station „Geometrie“ (Klasse 4). Ganz in Node, ohne Browser: Stationsrahmen und geo-Dateien werden in eine eigene
   Umgebung mit wenigen Attrappen geladen. Benutzt von tests/lint-geo.js.
   (1) Kern gegen den unabhängigen Prüfer tests/lib/geo-regeln.js: alle 35 Sechslinge in allen Lagen, Kippen, Sichtbarkeit im Schrägbild,
       Symmetrieachsen von Zufallsvielecken, Umfang, Fläche, rechte Winkel, kleinste Würfelzahl.
   (2) alle 112 Beispiele des Konzepts (S1a bis S8b je Fertigkeit) als feste Fälle.
   (3) je Fertigkeit und Stufe n Aufgaben: Form, wiederholbar, Lösung vom Prüfer nachgerechnet und genau diese, veränderte Eingaben werden von
       Station und Prüfer gleich beurteilt, falsche Antwort erklärt, Tipp verrät nichts, Rechnungen in den Texten stimmen, Vielfalt, Stufenvorgaben.
   Ob ein Text gut formuliert ist, prüft das nicht; dafür: node tests/lint-geo.js --zeigen=3 */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const X = require('./geo-regeln');

const ROOT = path.resolve(__dirname, '..', '..');
const FILES = ['js/games/gym/_zahl.js', 'js/games/gym/_eingabe.js', 'js/games/gym/_typen.js', 'js/games/gym/_rahmen.js', 'js/games/klasse4/geo-kern.js', 'js/games/klasse4/geo-svg.js', 'js/games/klasse4/geo-tasks.js'];
const SOLL = 40; // so viele verschiedene Aufgaben mindestens je Fertigkeit und Stufe

/** → { G, A, K, S, def }: def ist die Station, wie sie geometrie.js anmeldet */
function load() {
  const window = {};
  window.LT = {
    util: { el: () => null, rand: (n) => Math.floor(Math.random() * n), clamp: (x, a, b) => Math.min(b, Math.max(a, x)) },
    k4: { MAX_LEVEL: 8, FIXED_START: {}, skillInfo: () => null, registerSkills: () => {} },
    registerGame: () => {},
  };
  const ctx = vm.createContext({ window, console });
  FILES.forEach((f) => vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), ctx, { filename: f }));
  const G = window.LT.gym, geo = window.LT.k4.geo, A = geo.tasks;
  Object.keys(A.types).forEach((n) => { if (!G.types[n]) G.type(n, Object.assign({}, A.types[n])); });
  return { G, A, K: geo.kern, S: geo.svg, def: { id: 'geometrie', title: 'Geometrie', icon: '📐', grade: 4, parent: A.parent, card: A.card, skills: A.skills } };
}

const str = (x) => JSON.stringify(x);
const gleich = (a, b) => str(a) === str(b);
const sortiert = (l) => l.map(String).sort();
/** Zahlenfolge für die Zufallsproben, unabhängig vom Rahmen */
function zufall(seed) { let s = seed; const r = (n) => { s = (s * 1103515245 + 12345) % 2147483648; return Math.floor((s / 2147483648) * n); }; r.aus = (l) => l[r(l.length)]; return r; }
const plan = (s) => s.split('/').map((z) => Array.from(z).map(Number));
const planText = (H) => H.map((z) => z.join('')).join('/');
/** Figur mit Buchstaben: '.A./BCD' → { c, n } */
const netz = (s) => { const c = [], n = []; s.split('/').forEach((z, y) => Array.from(z).forEach((b, x) => { if (b !== '.') { c.push([x, y]); n.push(b); } })); return { c, n }; };

/* ======================= (1) Kern gegen Prüfer ======================= */
function kern({ K }, bad) {
  const m = K.sechslinge(), alle = Object.values(m).reduce((a, b) => a.concat(b), []);
  const zahl = { sechslinge: alle.length, netze: 0, lagen: 0, bilder: 0, achsen: 0 };
  const soll = (ok, text) => { if (!ok) bad.push('Kern: ' + text); };
  soll(alle.length === 35 && m.vierer.length === 6 && m.andere.length === 5 && m.block.length === 8 && m.lang.length === 4 && m.falle.length === 12, 'Zahl der Sechslinge');
  soll(K.NETZE.length === 11 && K.NETZE.every((s) => X.istNetz(X.cells(s))), 'Liste der 11 Netze');
  alle.forEach((s) => {
    let netzJa = false;
    K.lagen(s).forEach((l) => {
      const c = X.cells(l), app = K.istNetz(c), test = X.istNetz(c);
      zahl.lagen++;
      soll(app === test, `Netz ${l}: Station ${app}, gefaltet ${test}`);
      netzJa = test;
      if (!test) return;
      c.forEach((_, i) => { soll(K.gegenueber(c, i) === X.gegen(c, i), `Gegenfläche ${l} Feld ${i}`); ['N', 'O', 'S', 'W'].forEach((r) => { if (!c.some((q) => q[0] - c[i][0] === { N: 0, O: 1, S: 0, W: -1 }[r] && q[1] - c[i][1] === { N: -1, O: 0, S: 1, W: 0 }[r])) soll(K.anKante(c, i, r) === X.kante(c, i, r), `Kante ${l} Feld ${i} ${r}`); }); });
      const b = K.wuerfelbilder(c), t = new Set();
      c.forEach((_, o) => c.forEach((__, v) => c.forEach((___, r) => { if (X.zuSehen(c, [o, v, r])) t.add([o, v, r].join()); })));
      soll(t.size === 24 && gleich(sortiert(Array.from(b)), sortiert(Array.from(t))), 'Würfelbilder ' + l);
    });
    if (netzJa) zahl.netze++;
  });
  soll(zahl.netze === 11, 'genau 11 Netze, gefaltet: ' + zahl.netze);
  // sechstes Quadrat: 8 von 12 Fünflingen, immer 4 Stellen
  const f5 = K.figuren(5).map((s) => X.cells(s)), stellen = f5.map((c) => { const s = new Set(); c.forEach(([x, y]) => [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]].forEach((q) => { if (!c.some((p) => p[0] === q[0] && p[1] === q[1]) && X.istNetz(c.concat([q]))) s.add(q.join()); })); return Array.from(s); });
  soll(f5.length === 12 && stellen.filter((s) => s.length === 4).length === 8 && stellen.filter((s) => !s.length).length === 4, 'Ergänzungen der Fünflinge');
  f5.forEach((c, i) => soll(gleich(sortiert(K.ergaenzungen(c)), sortiert(stellen[i])), 'Ergänzungen ' + str(c)));
  // Kippen: alle Folgen aus drei Schritten
  const D = ['rechts', 'links', 'vorn', 'hinten'];
  D.forEach((a) => D.forEach((b) => D.forEach((c) => { const w = { o: 1, v: 2, r: 3 }, k = [a, b, c].reduce((x, d) => K.kippe(x, d), w), t = X.kippe(w, [a, b, c]); soll(k.o === t.oben && k.v === t.vorn && k.r === t.rechts, 'Kippen ' + [a, b, c]); })));
  // Schrägbild: Formel gegen Strahlen; kein Bild gehört zu zwei Gebäuden, bei denen jede Deckfläche zu sehen ist
  const bilder = new Map();
  [[2, 2, 3], [3, 2, 2], [2, 3, 2]].forEach(([b, t, h]) => {
    for (let i = 0; i < (h + 1) ** (b * t); i++) {
      let r = i;
      const H = Array.from({ length: t }, () => Array.from({ length: b }, () => { const v = r % (h + 1); r = (r - v) / (h + 1); return v; })), s = X.strahlen(H), sicht = K.sicht(H);
      const wuerfel = new Set(Array.from(s.values()).filter((x) => x !== 'boden').map((x) => x.replace(/[a-z]+$/, ''))).size, da = H.flat().reduce((x, y) => x + y, 0);
      zahl.bilder++;
      soll(X.deckel(H, s) === sicht, `Sichtbarkeit ${planText(H)}: Formel ${sicht}, Strahlen ${X.deckel(H, s)}`);
      soll(K.versteckt(H) === da - wuerfel, `versteckte Würfel ${planText(H)}`);
      if (!sicht) continue;
      const bild = b + '×' + t + Array.from(s, ([o, w]) => o + w.replace(/^[\d,]+/, '')).join(';');
      soll(!bilder.has(bild), `gleiches Bild: ${planText(H)} und ${bilder.get(bild)}`);
      bilder.set(bild, planText(H));
    }
  });
  // Zufallsvielecke: Achsen, Fläche, rechte Winkel
  const r = zufall(4711);
  for (let i = 0; i < 60000 && zahl.achsen < 2000; i++) {
    const n = 3 + r(4), P = Array.from({ length: n }, () => [r(6), r(6)]);
    // jede zweite Figur aus einer Hälfte gespiegelt, damit genug symmetrische dabei sind
    const Q = i % 2 ? P : P.concat(P.slice().reverse().map(([x, y]) => (i % 4 ? [10 - x, y] : [x, 10 - y])));
    const v = K.vieleck(K.stuecke(K.strecken(Q, true)));
    if (v.code !== 'ok') continue;
    zahl.achsen++;
    const E = v.ecken, k = (l) => sortiert(l.map((a) => X.geradeKey(a[0], a[1])));
    soll(gleich(k(K.achsen(E)), k(X.achsen(E))), 'Achsen ' + str(E));
    soll(K.flaeche2(E) === 2 * X.flaeche(E), 'Fläche ' + str(E));
    soll(gleich(K.rechte(E), X.rechte(E)), 'rechte Winkel ' + str(E));
    if (E.length === 4) soll(K.parallelPaare(E) === X.paare(E), 'Parallelenpaare ' + str(E));
  }
  soll(zahl.achsen === 2000, 'zu wenige Zufallsvielecke');
  [4, 5, 6, 7].forEach((n) => K.figuren(n).forEach((s) => { const c = X.cells(s); soll(K.umfang(c) === X.umfang(c), 'Umfang ' + s); soll((K.zellAchsen(c).length || 0) === X.zellSymmetrisch(c), 'Kästchenachsen ' + s); }));
  for (let i = 1; i < 64; i++) for (let j = 1; j < 64; j++) {
    const a = [i >> 4, (i >> 2) & 3, i & 3].join(''), b = [j >> 4, (j >> 2) & 3, j & 3].join('');
    if (/0/.test(a + b) || Math.max(...a) !== Math.max(...b)) continue;
    const H = K.sparplan(a, b);
    soll(K.wenigste(a, b) === X.wenigste(a, b), `kleinste Würfelzahl ${a}/${b}`);
    soll(X.vonVorn(H).join('') === a && X.vonRechts(H).join('') === b && H.flat().reduce((x, y) => x + y, 0) === X.wenigste(a, b), `Sparplan ${a}/${b}`);
  }
  [['wuerfel', X.prisma(4)], ['quader', X.prisma(4)], ['prisma', X.prisma(3)], ['pyramide', X.pyramide(4)]].forEach(([k, F]) => { const z = X.zaehle(F), q = K.KOERPER[k]; soll(z.ecken === q.ecken && z.kanten === q.kanten && z.flaechen === q.flaechen && z.ecken - z.kanten + z.flaechen === 2, 'Körper ' + k); });
  return zahl;
}

/* ======================= (2) Beispiele aus dem Konzept ======================= */
const HAUS = [[0, 2], [2, 0], [4, 2], [4, 5], [0, 5]], R4 = (b, h) => [[0, 0], [b, 0], [b, h], [0, h]];
/** → Liste [Name, Sollwert, Istwerte …]; Istwerte kommen aus Station und Prüfer */
function beispiele({ G, K, S }) {
  const out = [], fall = (name, soll, ...ist) => out.push([name, soll, ist]);
  const loese = (k, q, mehr) => X.loese(Object.assign({ k, q, type: 'input' }, mehr));
  const bild = (P, mehr) => S.gitterbild(Object.assign({ b: Math.max(...P.map((p) => p[0])), h: Math.max(...P.map((p) => p[1])), vielecke: [{ P, namen: 'ABCDEFGH'.split('') }] }, mehr));
  const wahl = (l) => l.map((svg, i) => ({ v: 'ABCDEF'[i], text: 'ABCDEF'[i], svg }));
  const figur = (s) => S.figur(X.cells(s), { raster: true });
  /** offene Aufgabe: alle Eingaben, einmal von der Station und einmal vom Prüfer beurteilt */
  const urteil = (name, t, richtig, falsch) => { const pr = X.loese(t), l = richtig.concat(falsch); fall(name, l.map((_, i) => i < richtig.length), l.map((g) => G.types[t.type].check(t, g).ok), l.map(pr)); };
  const zellen = (q, b, h, regel, mehr) => Object.assign({ type: 'geo-zellen', q, spalten: b, zeilen: h, max: 1, regel }, mehr);
  const punkte = (q, regel, mehr) => Object.assign({ type: 'geo-punkte', q, modus: 'strecken', breite: 6, hoehe: 6, regel }, mehr);
  const zug = (P, zu) => K.strecken(P, zu);
  const setze = (b, h, l) => Array.from({ length: h }, (_, y) => Array.from({ length: b }, (__, x) => (l.some((p) => p[0] === x && p[1] === y) ? 1 : 0)).join('')).join('/');

  /* ---- Netze ---- */
  const netzWahl = (name, l) => fall(name, [0], l.map((s, i) => (K.istNetz(X.cells(s)) ? i : -1)).filter((i) => i >= 0), l.map((s, i) => (X.istNetz(X.cells(s)) ? i : -1)).filter((i) => i >= 0));
  netzWahl('geonetz S1a', ['.#./###/.#./.#.', '##/##/##', '######']);
  netzWahl('geonetz S1b', ['#.../####/#...', '.#./###/.#.', '#..../#####']);
  netzWahl('geonetz S2b', ['.#../####/..#.', '###./..##/...#', '#.#/###/.#.']);
  netzWahl('geonetz S4a', ['##../.###/.#..', '###./..##/...#', '#../###/#.#', '##./.##/##.']);
  [['S2a', '.A./BCD/.E./.F.', 'C', 'F'], ['S3b', 'A.../BCDE/...F', 'E', 'C'], ['S5a', 'AB./.C./.DE/..F', 'C', 'F']].forEach(([s, f, a, b]) => { const { c, n } = netz(f), i = n.indexOf(a); fall('geonetz ' + s, b, n[K.gegenueber(c, i)], n[X.gegen(c, i)]); });
  [['S3a', '#.../####', 1, 1, 6, 5, [[0, 2], [1, 2], [2, 2], [3, 2]], [[1, 0], [3, 0], [4, 1]]], ['S4b', '#../##./.##', 1, 1, 5, 5, [[-1, 0], [-1, 1], [1, 3], [2, 3]], [[1, 0], [2, 1], [0, 2]]]].forEach(([s, f, dx, dy, b, h, ja, nein]) => {
    const fest = setze(b, h, X.cells(f).map(([x, y]) => [x + dx, y + dy])).replace(/0/g, '.').replace(/1/g, '#'), g = (p) => setze(b, h, [[p[0] + dx, p[1] + dy]]);
    urteil('geonetz ' + s, zellen('Ergänze ein Quadrat, sodass ein Würfelnetz entsteht.', b, h, { art: 'netz' }, { fest }), ja.map(g), nein.map(g));
  });
  { const v = '#../###/.#./.#.', l = ['..##/###./..#.', '.#./###/.#./.#.', '#.../####/..#.', '##../.###/..#.']; fall('geonetz S5b', [true, false, false, false], l.map((c) => K.kongruent(c, v)), l.map((c) => X.kongruent(X.cells(c), X.cells(v)))); }
  const kipp = (name, w, l, seite, soll) => { const e = l.reduce((x, d) => K.kippe(x, d), w); fall('geonetz ' + name, soll, seite === 'oben' ? e.o : 7 - e.o, X.kippe(w, l)[seite]); };
  kipp('S6a', { o: 1, v: 2, r: 3 }, ['rechts', 'vorn'], 'oben', 5);
  kipp('S7a', { o: 6, v: 4, r: 5 }, ['rechts', 'rechts', 'vorn'], 'oben', 3);
  kipp('S8b', { o: 2, v: 3, r: 1 }, ['vorn', 'rechts', 'hinten', 'rechts'], 'unten', 4);
  fall('geonetz S6b', [5], loese('augen-netz', '', { pic: S.figur(netz('1.../23?_/..._').c, { texte: ['1', '2', '3', '?', '', ''] }) }).map(Number));
  { const { c, n } = netz('A.../BCDE/..F.'), l = ['ABC', 'ACB', 'ABD', 'AFC'].map((s) => Array.from(s).map((b) => n.indexOf(b))); fall('geonetz S7b', [true, false, false, false], l.map((x) => K.wuerfelbilder(c).has(x.join())), l.map((x) => X.zuSehen(c, x))); }
  { const { c, n } = netz('AB../.CD./..EF'); fall('geonetz S8a', 'F', n[K.anKante(c, 0, 'N')], n[X.kante(c, 0, 'N')]); }

  /* ---- Bauten ---- */
  const zaehl = (name, h, a) => fall('geobau ' + name, a, K.wuerfel(plan(h)), loese('zaehlen-1', '', { pic: S.bau(plan(h)) })[0]);
  [['S1a', '21/10', 4], ['S1b', '22/11', 6], ['S2a', '221/110', 7], ['S6a', '312/201', 9]].forEach((x) => zaehl(...x));
  [['S2b', '31/11', '13/11'], ['S3a', '321/210', '210/321'], ['S5a', '333/221/210', '333/122/012'], ['S6b', '323/212/101', '323/212/111']].forEach(([s, h, f]) => urteil('geobau ' + s, zellen('Tippe den Bauplan ein. In jedes Feld gehört die Höhe der Säule.', plan(h)[0].length, plan(h).length, { art: 'genau' }, { max: 3, pic: S.bau(plan(h)), solution: h }), [h], [f]));
  { const pic = S.bau(plan('322/211')); fall('geobau S3b', ['A'], X.loese({ type: 'choice', k: 'ansicht-wahl', q: '', pic, options: wahl(['322', '223', '211', '23'].map((s) => S.saeulen(Array.from(s).map(Number)))) })); fall('geobau S3b Säulen', '322', K.vonVorn(plan('322/211')).join(''), X.vonVorn(plan('322/211')).join('')); }
  [['S4a', '332/221/110', 'rechts', '123'], ['S4b', '321/210', 'vorn', '321'], ['S7a', '213/112', 'rechts', '23']].forEach(([s, h, wo, a]) => { const H = plan(h); fall('geobau ' + s, a, (wo === 'vorn' ? K.vonVorn(H) : K.vonRechts(H)).join(''), (wo === 'vorn' ? X.vonVorn(H) : X.vonRechts(H)).join('')); });
  fall('geobau S5a Zahl', 17, K.wuerfel(plan('333/221/210')));
  fall('geobau S5b', [9], loese('fehlende', 'Wie viele Würfel fehlen, damit ein voller Quader entsteht (3 breit, 2 tief, 3 hoch)?', { pic: S.bau(plan('321/210')) }));
  fall('geobau S7b', 3, K.versteckt(plan('322/211')), loese('versteckt', '', { pic: S.bau(plan('322/211')) })[0]);
  { const t = (wenigste, r) => zellen('Tippe einen Bauplan ein, der zu beiden Ansichten passt.' + (wenigste ? ' Nimm so wenige Würfel wie möglich.' : ''), 3, 3, { art: 'ansichten', vorn: '321', rechts: r, wenigste }, { max: 3, pic: S.ansichten([3, 2, 1], Array.from(r).map(Number)) });
    urteil('geobau S8a', t(false, '132'), ['020/300/001', '221/321/111'], ['020/300/000', '300/020/001']);
    urteil('geobau S8b', t(true, '321'), ['001/020/300'], ['111/221/321', '001/021/300']); fall('geobau S8b Zahl', 6, K.wenigste('321', '321'), X.wenigste('321', '321')); }

  /* ---- Symmetrie ---- */
  const achsBild = (P, p, q) => bild(P, { geraden: [{ p, q, art: 'achse' }] }), anzahl = (name, P, a) => fall('geosym ' + name, a, K.achsen(P).length, X.achsen(P).length);
  fall('geosym S1a', ['A'], X.loese({ type: 'choice', k: 'achse-wahl', q: '', options: wahl([achsBild(HAUS, [2, 0], [2, 5]), achsBild(HAUS, [0, 3], [4, 3]), achsBild(HAUS, [0, 4], [4, 0])]) }));
  const kaestchen = (name, fest, achse, ja, nein) => urteil('geosym ' + name, zellen('Spiegle die Figur.', fest.split('/')[0].length, fest.split('/').length, { art: 'genau' }, { fest, achse, solution: ja }), [ja], [nein]);
  kaestchen('S1b', '.##.../..#.../..#...', { art: 's', c: 3 }, '000110/000100/000100', '000011/000001/000001');
  kaestchen('S2a', '###/.#./.../...', { art: 'w', c: 2 }, '000/000/010/111', '000/000/111/010');
  anzahl('S2b', HAUS, 1); anzahl('S3b', R4(4, 2), 2); anzahl('S5b', [[1, 0], [5, 0], [4, 2], [0, 2]], 0);
  const spiegel = (name, achsen, vorgabe, soll, falsch) => { const t = punkte('Spiegle die Figur.', { art: 'stuecke' }, { achsen, vorgabe, solution: soll }); urteil('geosym ' + name, t, [soll, soll.map((s) => s.slice().reverse()).reverse()], [falsch, soll.slice(1)]); const st = (l) => sortiert(Array.from(X.stuecke(l))); if (achsen.length === 1) fall('geosym ' + name + ' Kern', st(soll), st(vorgabe.map((s) => s.map((p) => K.spiegle(p, achsen[0]))))); };
  spiegel('S3a', [{ art: 's', c: 3 }], zug([[3, 1], [1, 1], [1, 3], [2, 3], [2, 5], [3, 5]]), zug([[3, 1], [5, 1], [5, 3], [4, 3], [4, 5], [3, 5]]), zug([[3, 1], [5, 1], [5, 3], [4, 3], [4, 4], [3, 4]]));
  spiegel('S4a', [{ art: 'w', c: 3 }], zug([[1, 2], [3, 0], [5, 2]], true), zug([[1, 4], [3, 6], [5, 4]], true), zug([[1, 3], [3, 5], [5, 3]], true));
  spiegel('S5a', [{ art: 's', c: 3 }], zug([[1, 1], [4, 1], [4, 3], [2, 4]], true), zug([[5, 1], [2, 1], [2, 3], [4, 4]], true), zug([[5, 1], [4, 1], [4, 3], [4, 4]], true));
  spiegel('S6a', [{ art: 'd', c: 0 }], zug([[0, 0], [3, 0], [4, 2], [2, 2]]), zug([[0, 0], [0, 3], [2, 4], [2, 2]]), zug([[0, 0], [0, 3], [1, 4], [2, 2]]));
  spiegel('S8a', [{ art: 's', c: 3 }, { art: 'w', c: 3 }], zug([[3, 0], [1, 1], [0, 3]]), zug([[3, 0], [5, 1], [6, 3], [5, 5], [3, 6], [1, 5], [0, 3]]), zug([[3, 0], [5, 1], [6, 3]]));
  const achsen = (name, P, ja) => urteil('geosym ' + name, punkte('Zeichne alle Symmetrieachsen ein.', { art: 'geraden' }, { modus: 'geraden', vorgabe: zug(P, true), solution: ja }), [ja], [ja.slice(1), ja.concat([[[0, 0], [1, 0]]])]);
  achsen('S4b', [[2, 0], [4, 3], [2, 6], [0, 3]], [[[2, 0], [2, 6]], [[0, 3], [4, 3]]]);
  achsen('S6b', R4(4, 4), [[[2, 0], [2, 4]], [[0, 2], [4, 2]], [[0, 0], [4, 4]], [[0, 4], [4, 0]]]);
  [['S7a', '#../###/.#.', [[1, 0], [2, 0]]], ['S7b', '###/#../##.', [[2, 1], [2, 2]]]].forEach(([s, f, ja]) => {
    const c = X.cells(f).map(([x, y]) => [x + 1, y + 1]), fest = setze(5, 5, c).replace(/0/g, '.').replace(/1/g, '#'), alle = []; for (let y = 0; y < 5; y++) for (let x = 0; x < 5; x++) if (!c.some((p) => p[0] === x && p[1] === y)) alle.push([x, y]);
    const ist = (p) => ja.some((q) => q[0] + 1 === p[0] && q[1] + 1 === p[1]);
    urteil('geosym ' + s, zellen('Setze ein Kästchen an die Figur, sodass sie achsensymmetrisch wird.', 5, 5, { art: 'symmetrisch' }, { fest }), alle.filter(ist).map((p) => setze(5, 5, [p])), alle.filter((p) => !ist(p)).map((p) => setze(5, 5, [p])));
  });
  urteil('geosym S8b', punkte('Zeichne ein Viereck mit genau einer Symmetrieachse.', { art: 'vieleck', ecken: 4, achsen: 1 }), [zug([[2, 0], [3, 2], [2, 6], [1, 2]], true), zug([[0, 0], [4, 0], [3, 2], [1, 2]], true)], [zug(R4(4, 2), true), zug(R4(3, 3), true), zug([[1, 0], [5, 0], [4, 2], [0, 2]], true), zug([[0, 0], [4, 0], [2, 3]], true)]);

  /* ---- Maßstab ---- */
  const mass = (name, P, m, Q, start, falsch) => urteil('geomass ' + name, punkte(/zum/.test(m) ? 'Diese Figur ist schon 2:1 vergrößert. Zeichne sie so, dass sie im Maßstab 3:1 zum Original steht.' : `Zeichne die Figur im Maßstab ${m}.`, { art: 'stuecke' }, { pic: bild(P, { punkte: [{ p: P[0] }] }), start: start || Q[0], solution: zug(Q, true) }), [zug(Q, true)], [zug(falsch || P, true)]);
  fall('geomass S1a', ['A'], X.loese({ type: 'choice', k: 'bild-wahl', q: '', pic: bild(R4(2, 1)), options: wahl([R4(4, 2), R4(4, 1), R4(2, 2), R4(3, 2)].map((P) => bild(P))) }));
  mass('S1b', R4(1, 2), '2:1', R4(2, 4)); mass('S2a', R4(3, 2), '2:1', R4(6, 4)); mass('S2b', R4(4, 2), '1:2', R4(2, 1));
  mass('S3a', [[0, 0], [1, 0], [1, 2], [3, 2], [3, 3], [0, 3]], '2:1', [[0, 0], [2, 0], [2, 4], [6, 4], [6, 6], [0, 6]]);
  mass('S3b', [[0, 0], [6, 0], [6, 2], [4, 2], [4, 6], [0, 6]], '1:2', [[0, 0], [3, 0], [3, 1], [2, 1], [2, 3], [0, 3]]);
  mass('S4a', [[0, 1], [1, 0], [2, 1], [2, 3], [0, 3]], '2:1', [[0, 2], [2, 0], [4, 2], [4, 6], [0, 6]]);
  fall('geomass S4b', ['1:3'], X.loese({ type: 'choice', k: 'massstab', q: '', pic: S.paar(R4(6, 3), R4(2, 1)), options: ['1:3', '3:1', '1:2', '1:4'].map((v) => ({ v, text: v })) }));
  mass('S5a', [[0, 0], [2, 0], [2, 1], [1, 1], [1, 2], [0, 2]], '3:1', [[0, 0], [6, 0], [6, 3], [3, 3], [3, 6], [0, 6]]);
  mass('S5b', [[0, 3], [3, 0], [6, 3], [6, 6], [0, 6]], '1:3', [[0, 1], [1, 0], [2, 1], [2, 2], [0, 2]]);
  fall('geomass S6a', [5], loese('grundriss-real', 'Ein Grundriss hat den Maßstab 1:100. Das Zimmer ist im Plan 5 cm lang.'));
  fall('geomass S6b', [4], loese('grundriss-plan', 'Plan im Maßstab 1:50, in Wirklichkeit ist der Schrank 2 m lang.'));
  fall('geomass S7a', [24], loese('kaestchen-zahl', 'Ein Rechteck ist 3 Kästchen breit und 2 hoch. Es wird im Maßstab 2:1 vergrößert.'));
  fall('geomass S7b', ['e3'], X.loese({ type: 'tap', k: 'falsche-ecke', q: '', pic: bild([[0, 0], [2, 0], [3, 1], [1, 2]]), svg: bild([[0, 0], [4, 0], [6, 2], [2, 3]]) }));
  mass('S8a', [[0, 0], [4, 0], [4, 2], [2, 2], [2, 4], [0, 4]], 'zum', [[0, 0], [6, 0], [6, 3], [3, 3], [3, 6], [0, 6]]);
  fall('geomass S8b', ['1:50'], X.loese({ type: 'choice', k: 'massstab-laengen', q: 'Eine Wand ist 3 m lang. Im Plan misst sie 6 cm.', options: ['1:50', '1:2', '1:5', '1:500'].map((v) => ({ v, text: v })) }));

  /* ---- Winkel und Geraden ---- */
  const S1 = [[0, 0], [3, 0], [5, 3], [0, 3]], winkel = (name, P, a) => fall('geolage ' + name, a, K.rechte(P).map((i) => 'ABCDE'[i]).join(''), X.rechte(P).map((i) => 'ABCDE'[i]).join(''));
  winkel('S1a', S1, 'AD'); winkel('S2a', [[0, 0], [4, 0], [0, 4]], 'A'); winkel('S3a', [[0, 2], [2, 0], [4, 2], [4, 5], [0, 5]], 'BDE'); winkel('S6b', [[0, 1], [4, 3], [3, 5]], 'B');
  fall('geolage S1b', ['A'], X.loese({ type: 'choice', k: 'welche-figur', q: 'Welche Figur hat genau einen rechten Winkel?', options: wahl([[[0, 0], [4, 0], [0, 4]], R4(4, 2), [[0, 3], [1, 0], [5, 3]], S1].map((P) => bild(P))) }));
  const gb = (g, h) => S.gitterbild({ b: 6, h: 5, geraden: [{ p: g[0], q: g[1], art: 'vorgabe', name: 'g' }, { p: h[0], q: h[1] }] }), parWahl = (name, g, l) => fall('geolage ' + name, ['A'], X.loese({ type: 'choice', k: 'parallel-gitter', q: 'Bei welchem Bild ist die schwarze Gerade parallel zu g?', options: wahl(l.map((h) => gb(g, h))) }), l.map((h, i) => (K.parallel(g, h) ? 'ABCD'[i] : '')).filter(Boolean));
  parWahl('S2b', [[0, 1], [6, 1]], [[[0, 3], [6, 3]], [[2, 0], [2, 5]], [[0, 3], [6, 4]], [[0, 0], [5, 5]]]);
  parWahl('S5b', [[0, 1], [2, 2]], [[[0, 3], [4, 5]], [[0, 2], [1, 3]], [[0, 4], [2, 3]], [[0, 2], [3, 3]]]);
  fall('geolage S3b', ['senkrecht'], loese('seiten-lage', 'Wie liegen die Seiten AB und BC zueinander?', { pic: bild(R4(4, 2)) }));
  const linie = (name, wort, g, P, ja, nein) => { const t = punkte(`Zeichne die ${wort} zu g durch den Punkt P.`, { art: 'geraden' }, { modus: 'geraden', geraden: [{ p: g[0], q: g[1], name: 'g' }], punkte: [{ p: P, name: 'P' }], solution: [ja[0]] }); urteil('geolage ' + name, t, ja.map((s) => [s]), nein.map((s) => [s])); };
  linie('S4a', 'Parallele', [[0, 4], [4, 0]], [5, 2], [[[3, 4], [6, 1]], [[4, 3], [5, 2]]], [[[5, 2], [6, 3]], [[2, 4], [5, 1]]]);
  linie('S4b', 'Senkrechte', [[0, 4], [4, 0]], [4, 4], [[[0, 0], [4, 4]], [[2, 2], [4, 4]]], [[[4, 4], [5, 3]], [[4, 4], [4, 0]]]);
  linie('S5a', 'Parallele', [[0, 1], [4, 3]], [1, 4], [[[3, 5], [5, 6]]], [[[1, 4], [2, 5]], [[1, 4], [3, 3]]]);
  linie('S6a', 'Senkrechte', [[0, 2], [4, 4]], [3, 1], [[[3, 1], [1, 5]], [[2, 3], [3, 1]]], [[[3, 1], [5, 2]], [[3, 1], [4, 3]]]);
  { const l = [R4(4, 2), [[2, 0], [4, 3], [2, 6], [0, 3]], [[1, 0], [5, 0], [4, 2], [0, 2]], [[0, 2], [1, 0], [3, 0], [5, 2]], [[2, 0], [4, 2], [2, 6], [0, 2]]]; fall('geolage S7a', [2, 2, 2, 1, 0], l.map(K.parallelPaare), l.map(X.paare)); }
  fall('geolage S7b', [true, false, false], ['Jedes Quadrat ist auch ein Rechteck.', 'Jedes Rechteck ist auch ein Quadrat.', 'Ein Rechteck kann genau zwei rechte Winkel haben.'].map((s) => X.WAHR.includes(s)));
  { const P = [[1, 0], [5, 2], [4, 4], [0, 2]], s = zug(P, true); urteil('geolage S8a', punkte('Ergänze die beiden Seiten AB und BC zu einem Rechteck.', { art: 'stuecke' }, { vorgabe: s.slice(0, 2), punkte: P.slice(0, 3).map((p, i) => ({ p, name: 'ABC'[i] })), solution: s.slice(2) }), [s.slice(2)], [zug([[4, 4], [1, 3], [1, 0]]), zug([[4, 4], [1, 0]])]); }
  urteil('geolage S8b', punkte('Zeichne ein Viereck mit genau zwei rechten Winkeln.', { art: 'vieleck', ecken: 4, rechte: 2 }), [zug(S1, true)], [zug(R4(3, 2), true), zug([[0, 0], [3, 0], [5, 3], [1, 3]], true), zug([[0, 0], [4, 0], [1, 1], [0, 4]], true)]);

  /* ---- Fläche und Umfang ---- */
  const fl = (name, s, a) => fall('geoflaeche ' + name, a, X.cells(s).length, loese('flaeche-1', '', { pic: figur(s) })[0]), um = (name, s, a) => fall('geoflaeche ' + name, a, K.umfang(X.cells(s)), loese('umfang-l', '', { pic: figur(s) })[0]);
  fl('S1a', '####/##../#...', 7); um('S1b', '###/###', 10); um('S2a', '###/#../#..', 12); fl('S2b', '####/####', 8); fl('S3a', '###/##./#..', 6); um('S3a Umfang', '###/##./#..', 12); um('S6a', '#####/#...#', 16); um('S6b', '###/#../###', 16);
  const feld = (s, x, y) => setze(7, 6, X.cells(s).map((p) => [p[0] + x, p[1] + y]));
  urteil('geoflaeche S3b', zellen('Zeichne ein Rechteck aus genau 8 Kästchen.', 7, 6, { art: 'flaeche', flaeche: 8, rechteck: true }), [feld('####/####', 0, 0), feld('##/##/##/##', 5, 2)], [feld('###/###', 0, 0), feld('####/###./#...', 1, 1), feld('########'.slice(0, 7) + '/#', 0, 0)]);
  const ganze = (name, P, a) => fall('geoflaeche ' + name, a, K.flaeche2(P) / 2, X.flaeche(P)); ganze('S4a', [[0, 3], [3, 0], [6, 3]], 9); ganze('S4b', HAUS, 16);
  fall('geoflaeche S4a Kästchen', { ganz: 6, halb: 6, sonst: 0 }, X.halbe([[0, 3], [3, 0], [6, 3]]));
  { const t = zellen('Lege eine zusammenhängende Figur: Flächeninhalt 6 Kästchen, Umfang 10 Kästchenlängen.', 7, 6, { art: 'flaeche', flaeche: 6, umfang: 10 }); urteil('geoflaeche S5a', t, [feld('###/###', 0, 0), feld('##/##/##', 3, 1)], [feld('####/##', 0, 0), feld('######', 0, 0), feld('##/##/../##', 0, 0)]); }
  urteil('geoflaeche S5a getrennt', zellen('Lege eine zusammenhängende Figur: Flächeninhalt 8 Kästchen, Umfang 16 Kästchenlängen.', 7, 6, { art: 'flaeche', flaeche: 8, umfang: 16 }), [feld('######/##', 0, 0)], [feld('##.##/##.##', 0, 0), feld('##../##../..##/..##', 0, 0)]);
  fall('geoflaeche S5b', ['A'], X.loese({ type: 'choice', k: 'umfang-vergleich', q: '', pic: figur('###/###/###'), options: wahl(['###/#../#..', '###/###', '####/####/##..', '####/##../#...'].map(figur)) }));
  [['S7a', '##../####', 0, [2, 0]], ['S7b', '###/#.#', -2, [1, 1]]].forEach(([s, f, d, ja]) => { const c = X.cells(f).map(([x, y]) => [x + 1, y + 1]), alle = []; for (let y = 0; y < 4; y++) for (let x = 0; x < 6; x++) if (!c.some((p) => p[0] === x && p[1] === y) && !(ja[0] + 1 === x && ja[1] + 1 === y)) alle.push([x, y]); urteil('geoflaeche ' + s, zellen(`Setze ein Kästchen an die Figur. Der Umfang soll dabei ${d ? 'um 2 kleiner werden' : 'gleich bleiben'}.`, 6, 4, { art: 'umfang', um: d }, { fest: setze(6, 4, c).replace(/0/g, '.').replace(/1/g, '#') }), [setze(6, 4, [[ja[0] + 1, ja[1] + 1]])], alle.map((p) => setze(6, 4, [p]))); });
  urteil('geoflaeche S8a', zellen('Zeichne ein Rechteck: Umfang 14 Kästchenlängen, Flächeninhalt 12 Kästchen.', 7, 6, { art: 'flaeche', flaeche: 12, umfang: 14, rechteck: true }), [feld('####/####/####', 0, 0), feld('###/###/###/###', 2, 1)], [feld('######/######', 0, 0), feld('#####/#####', 0, 0)]);
  fall('geoflaeche S8b', [16], loese('zaun', 'Ein Zaun ist 16 m lang.'));

  /* ---- Körper ---- */
  const opt = (l) => ({ type: 'choice', options: l.map((v) => ({ v, text: v })) });
  fall('geokoerper S1a', ['Zylinder'], loese('benennen', 'Eine Konservendose hat ungefähr diese Form.')); fall('geokoerper S1b', ['Quader'], loese('benennen', 'Ein Schuhkarton hat ungefähr diese Form.'));
  fall('geokoerper S2a', [12], loese('teile-quader', 'Wie viele Kanten hat ein Quader?'), [K.KOERPER.quader.kanten]); fall('geokoerper S3a', [8], loese('teile-quader', 'Wie viele Kanten hat eine Pyramide mit quadratischer Grundfläche?'), [K.KOERPER.pyramide.kanten]); fall('geokoerper S4b', [5], loese('teile-quader', 'Wie viele Flächen hat ein Prisma mit dreieckiger Grundfläche?'), [K.KOERPER.prisma.flaechen]);
  fall('geokoerper S2b', ['Kugel', 'Zylinder', 'Kegel'], loese('eigenschaft', 'Welche Körper können rollen?', opt(['Kugel', 'Zylinder', 'Kegel', 'Würfel', 'Pyramide mit Quadrat'])));
  fall('geokoerper S3b', [true, false, false], ['Jeder Würfel ist auch ein Quader.', 'Jeder Quader ist auch ein Würfel.', 'Ein Quader hat mehr Kanten als ein Würfel.'].map((s) => X.WAHR.includes(s)));
  fall('geokoerper S4a', ['Prisma mit Dreieck'], loese('steckbrief', 'Ein Körper hat 6 Ecken, 9 Kanten und 5 Flächen.', opt(['Prisma mit Dreieck', 'Quader', 'Pyramide mit Quadrat', 'Würfel'])));
  fall('geokoerper S5a', [48], loese('draht-wuerfel', 'Ein Würfel aus Draht hat 4 cm lange Kanten.')); fall('geokoerper S5b', [40], loese('draht-quader', 'Ein Quader aus Stäben ist 5 cm lang, 3 cm breit und 2 cm hoch.'));
  const kante = (k) => [0, 5, 9].map((i) => loese(k, '', { pic: S.quader(150, 80, 100, { rot: K.QUADERKANTEN.findIndex((x) => !x.includes(4) && K.QUADERKANTEN.indexOf(x) >= i) }) })[0]);
  fall('geokoerper S6a', [3, 3, 3], kante('kante-parallel')); fall('geokoerper S6b', [4, 4, 4], kante('kante-senkrecht'));
  fall('geokoerper S7a', ['2 cm × 1 cm'], loese('fehlende-flaeche', 'Ein Quader ist 3 cm lang, 2 cm breit und 1 cm hoch. Schon ausgeschnitten: 3 cm × 2 cm, 3 cm × 1 cm, 3 cm × 2 cm, 3 cm × 1 cm, 2 cm × 1 cm.', opt(['2 cm × 1 cm', '3 cm × 2 cm', '3 cm × 1 cm', '1 cm × 1 cm'])));
  { const n = K.quadernetz(X.cells('.#./###/.#./.#.'), 3, 2, 1), r = (l) => l.map((q) => [q.x, q.y, q.b, q.h]), gut = r(n), l = [gut, gut.map((q, i) => (i === 0 ? [q[0], q[1] - 1, q[2], q[3] + 1] : q)), gut.slice(1), r(K.quadernetz(X.cells('.#./###/.#./.#.'), 3, 2, 2))]; fall('geokoerper S7b', [true, false, false, false], l.map((x) => X.quadernetz(x, [3, 2, 1]))); }
  fall('geokoerper S8a', [5], loese('rueckwaerts', 'Eine Pyramide hat 10 Kanten. Wie viele Ecken hat ihre Grundfläche?'), [K.pyramide(5).kanten / 2]);
  fall('geokoerper S8b', [10], loese('abgeschnitten', 'Von einem Würfel wird eine Ecke gerade abgeschnitten, sodass dort ein kleines Dreieck entsteht. Wie viele Ecken hat der Körper jetzt?'));
  return out;
}

/* ======================= (3) erzeugte Aufgaben ======================= */
const inhalt = (t) => str([t.q, t.pic, t.svg, t.options && t.options.map((o) => o.svg || o.text).sort(), t.fest, t.vorgabe, t.geraden, t.punkte, t.spalten, t.zeilen, t.regel]);
const texte = (t) => [t.q, t.tip, t.sol].concat((t.options || []).map((o) => o.why), Object.values(t.why || {})).filter(Boolean);
/** Rechnungen in Texten: '3 + 2 = 5', '12 : 4 = 3', '2 · 5 cm = 10 cm' */
function rechnungen(s) {
  const bad = [], re = /(\d+(?: (?:cm|m))?(?: [+−·:] \d+(?: (?:cm|m))?)+)((?: = \d+(?: (?:cm|m))?)+)/g;
  let m;
  while ((m = re.exec(s))) {
    const w = m[1].replace(/ (?:cm|m)/g, '').replace(/−/g, '-').replace(/·/g, '*').replace(/:/g, '/'), v = Function('return ' + w)();
    const ziele = m[2].split(' = ').slice(1);
    ziele.forEach((z, i) => { const n = Number(z.split(' ')[0]), meter = i > 0 && / m$/.test(z) && / cm$/.test(ziele[0]) ? 100 : 1; if (n * meter !== v) bad.push(m[0]); });
  }
  return bad;
}
/** Verrät der Tipp die Antwort? Maßstäbe wie 2:1 zählen nicht. */
function verraten(t) {
  const tip = t.tip.replace(/\d+:\d+/g, ' ');
  if (t.type === 'input') return (t.fields || [t]).map((f) => f.a).filter((a) => new RegExp('(^|\\D)' + a + '(\\D|$)').test(tip)).join();
  if (t.type === 'choice') return [].concat(t.a).filter((a) => { const o = t.options.find((x) => x.v === a); return new RegExp('(^|[^A-Za-zÄÖÜäöüß\\d])' + (o.svg ? o.v : o.text).replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '($|[^A-Za-zÄÖÜäöüß\\d])').test(tip); }).join();
  if (t.type === 'tap') return [].concat(t.a).map((a) => (t.labels[a] || '').split(' ').pop()).filter((n) => /^[A-H]$/.test(n) && new RegExp('(^|\\W)' + n + '($|\\W)').test(tip)).join();
  return '';
}
/** veränderte Eingaben für die offenen Typen: Station und Prüfer müssen gleich urteilen */
function varianten(t, r) {
  const out = [];
  if (t.type === 'geo-zellen') {
    const z = (t.fest || '').split('/'), g = (t.gesperrt || '').split('/'), frei = (x, y) => !(z[y] && z[y][x] === '#') && !(g[y] && g[y][x] === '#');
    for (let i = 0; i < 8; i++) {
      const s = t.solution.split('/').map((l) => Array.from(l).map((c) => (t.neu && i % 2 ? '0' : c)));
      for (let k = 0; k <= i % 3; k++) { const x = r(t.spalten), y = r(t.zeilen); if (frei(x, y)) s[y][x] = String(r(t.max + 1)); }
      if (i > 5 && !t.fest) { const v = i === 6 ? s.slice().reverse() : s.map((l) => l.slice().reverse()); s.splice(0, s.length, ...v); }
      out.push(s.map((l) => l.join('')).join('/'));
    }
    return out.filter((s) => /[1-9]/.test(s));
  }
  const punkt = () => [r(t.breite + 1), r(t.hoehe + 1)], L = t.solution;
  for (let i = 0; i < 4; i++) { const a = punkt(), b = punkt(); if (str(a) !== str(b)) out.push(L.concat([[a, b]]), L.map((s, j) => (j === i % L.length ? [s[0], a] : s))); }
  out.push(L.slice(1), L.slice().reverse().map((s) => s.slice().reverse()), L.map((s) => s.map(([x, y]) => [t.breite - x, y])));
  if (t.regel.art === 'vieleck') { const [a, b] = t.vorgabe[0]; for (let i = 0; i < 12; i++) { const c = punkt(), d = punkt(); out.push(t.regel.ecken === 3 ? [[b, c], [c, a]] : [[b, c], [c, d], [d, a]]); } }
  return out.filter((l) => l.length && l.every((s) => str(s[0]) !== str(s[1])));
}
/** Vorgaben je Fertigkeit, die man an der fertigen Aufgabe ablesen kann */
function vorgaben(id, lv, t) {
  const bad = [], figuren = (t.options || []).filter((o) => o.svg).map((o) => (t.k === 'quadernetz' ? [] : X.felder(o.svg))).filter((c) => c.length);
  if (t.type === 'choice' && t.options.length < 3) bad.push('weniger als drei Antworten');
  figuren.forEach((c, i) => figuren.slice(i + 1).forEach((d) => { if (X.kongruent(c, d)) bad.push('zwei deckungsgleiche Antwortbilder'); }));
  const bilder = (t.options || []).map((o) => o.svg).filter(Boolean);
  if (new Set(bilder).size !== bilder.length) bad.push('zwei gleiche Antwortbilder');
  if (id === 'geolage') [t.pic, t.svg].concat(bilder).filter(Boolean).forEach((s) => X.vielecke(s).forEach((P) => P.forEach((_, i) => { const g = X.grad(P, i); if (g > 75.5 && g < 104.5 && Math.abs(g - 90) > 0.01) bad.push('Winkel zu nah an 90°: ' + g.toFixed(1)); })));
  if (id === 'geobau' && t.pic && /geo-oben/.test(t.pic)) { const H = X.bau(t.pic), d = X.deckel(H), m = Math.max(...H.flat()); if (d < (lv < 6 && lv !== 4 ? 2 : 1)) bad.push('Säule nicht zu erkennen: ' + planText(H)); if (lv === 4 && X.halbeDeckel(H) > 2) bad.push('mehr als zwei Säulen halb verdeckt: ' + planText(H)); if (m > 3) bad.push('höher als 3'); if (new Set(H.flat()).size < 2) bad.push('lauter gleich hohe Säulen: ' + planText(H)); }
  // gleicher Ausschnitt: sonst wirken Kästchen, Umfang und Länge in den Antwortbildern verschieden groß
  const maß = (s) => /viewBox="\S+ \S+ (\S+ \S+)"/.exec(s)[1];
  if (new Set(bilder.map(maß)).size > 1) bad.push('Antwortbilder mit verschiedenem Maßstab');
  if (t.type === 'geo-punkte' && t.pic && t.start) { const x = X.linienEnde(t.pic); if (x[0] !== t.breite || x[1] !== t.hoehe) bad.push('Vorlage und Zeichenfeld verschieden groß: ' + x); }
  [t.pic, t.svg].concat(bilder).filter(Boolean).forEach((s) => X.namenFrei(s).forEach((x) => bad.push('Name liegt auf einer Linie oder einem anderen Namen: ' + x)));
  [t.pic, t.svg].concat(bilder).filter(Boolean).forEach((s) => X.abgeschnitten(s).forEach((x) => bad.push('Beschriftung ragt über den Rand: ' + x)));
  if (t.k === 'raetsel' && !X.raetselGrund(t)) bad.push('Rätsel: Rückmeldung oder Auswahl passt nicht zu den Sätzen');
  // Texte, die zur Zeichnung passen müssen
  if (t.k === 'zellen-senkrecht') { const nah = t.fest.split('/').some((z) => z[2] === '#' || z[3] === '#'); if (/direkt an der Achse/.test(t.tip) !== nah) bad.push('Tipp passt nicht zum Abstand: ' + t.fest); }
  if (t.k === 'vieleck-achsen' && t.regel.ecken === 4 && t.regel.achsen === 1) { const P = X.ring(X.stuecke(t.vorgabe.concat(t.solution))), a = X.achsen(P)[0], drachen = P.some((p) => (a[1][0] - a[0][0]) * (2 * p[1] - a[0][1]) === (a[1][1] - a[0][1]) * (2 * p[0] - a[0][0])); if (/Drachen/.test(t.sol) !== drachen) bad.push('Lösungstext nennt die falsche Figur: ' + str(P)); }
  if (t.k === 'grundriss-real' || t.k === 'grundriss-plan') { const z = t.q.match(/\d+/g).map(Number), m = t.k === 'grundriss-plan' ? z[2] : t.a; if (m < 2 || m > 9) bad.push('unwahrscheinliche Länge: ' + t.q); }
  if (t.k === 'massstab-laengen') { const m = Number(/(\d+) m lang/.exec(t.q)[1]), [lo, hi] = { Wand: [2, 9], Balken: [2, 6], Boot: [3, 8], Mauer: [4, 30], Zaun: [6, 45], Bus: [10, 18], Schulhof: [25, 60], Gartenweg: [6, 20] }[/^Eine? (\S+)/.exec(t.q)[1]]; if (m < lo || m > hi) bad.push('unwahrscheinliche Länge: ' + t.q); }
  if (id === 'geoflaeche' && /Umfang/.test(t.q)) [t.pic].concat(bilder).filter(Boolean).forEach((s) => { if (X.vielecke(s).length) bad.push('Umfang bei schrägen Seiten'); });
  if (t.type === 'geo-zellen' && (t.spalten > 7 || t.zeilen > 6)) bad.push('Gitter zu groß');
  return bad;
}

function props(n = 60) {
  const L = load(), { G, A, def } = L, bad = [], arten = {}, zeilen = [];
  // Ein Absturz soll als Fund erscheinen und den Rest nicht verhindern
  const versuch = (was, f, sonst) => { try { return f(); } catch (e) { bad.push(`${was} abgestürzt: ${e && e.message}`); return sonst; } };
  const zahl = versuch('Kern', () => kern(L, bad), {}), bsp = versuch('Beispiele', () => beispiele(L), []);
  bsp.forEach(([name, soll, ist]) => ist.forEach((x, i) => { if (!gleich(x, soll)) bad.push(`Beispiel ${name}: verlangt ${str(soll)}, ${i ? 'zweites' : 'erstes'} Ergebnis ${str(x)}`); }));
  // Ist schon der Kern falsch, suchen die Erzeuger oft lange vergeblich: dann gleich melden
  if (bad.length) { bad.push('Kern oder Beispiele falsch: erzeugte Aufgaben nicht geprüft'); return { bad, count: 0, eingaben: 0, beispiele: 0, zahl, arten, zeilen }; }
  // Der Rahmen kennt Klasse 4 erst, wenn die Oberfläche dazukommt; alles andere an der Station muss schon stimmen.
  G.lintStation(def).filter((x) => !/^grade/.test(x)).forEach((x) => bad.push('Station: ' + x));
  def.skills.map((s) => s.card).concat(A.card).filter((c) => c.pic).forEach((c) => X.abgeschnitten(c.pic).forEach((x) => bad.push(`Karte ${c.title}: Beschriftung ragt über den Rand: ${x}`)));
  const r = zufall(99), genutzt = new Set();
  let count = 0, eingaben = 0;
  for (const s of def.skills) for (let lv = 1; lv <= 8; lv++) {
    const seen = new Set(), hier = {}, kurz = [], eins = [], antwort = [];
    for (let i = 0; i < n; i++) {
      const seed = lv * 100003 + i * 7919 + 1, at = `${s.id} ${lv} Startwert ${seed}: `;
      let t = null;
      try {
        t = G.build(def, s.id, lv, seed);
        if (!t) { bad.push(at + 'keine Aufgabe'); continue; }
        const typ = G.types[t.type], nein = (x) => bad.push(`${at}(${t.k}) ${x}`);
        count++; hier[t.k] = 1; arten[t.k] = (arten[t.k] || 0) + 1; seen.add(inhalt(t));
        G.lintTask(t).forEach(nein);
        const again = G.build(def, s.id, lv, seed, t.p);
        if (!again || inhalt(again) !== inhalt(t)) nein('nicht wiederholbar');
        // Lösung
        const e = X.loese(t), loesung = typ.solution(t);
        if (!typ.check(t, loesung).ok) nein('eigene Lösung abgelehnt');
        if (typeof e === 'function') {
          if (!e(loesung)) nein('Prüfer lehnt die Lösung ab: ' + str(loesung));
          if (A.hinweis(t, loesung)) nein('Hinweis bei richtiger Lösung');
          varianten(t, r).forEach((g) => { eingaben++; const a = typ.check(t, g), b = e(g); if (a.code === 'format') nein('Form der Eingabe ' + str(g)); else if (a.ok !== b) nein(`Eingabe ${str(g)}: Station ${a.ok}, Prüfer ${b}`); });
        } else {
          const a = t.type === 'input' ? (t.fields || [t]).map((f) => f.a) : [].concat(t.a);
          if (!e.length || !gleich(t.type === 'input' ? a.map(String) : sortiert(a), t.type === 'input' ? e.map(String) : sortiert(e))) nein(`gerechnet ${str(e)}, gespeichert ${str(a)}`);
        }
        const falsch = typ.wrong(t), res = typ.check(t, falsch);
        if (res.ok) nein('falsche Antwort angenommen: ' + str(falsch));
        else if (!G.explain(t, res, falsch)) nein('Fehler ohne Erklärung');
        // jede falsche Auswahl hat eine eigene Begründung
        if (t.type === 'choice') t.options.forEach((o) => { if (![].concat(t.a).includes(o.v) && !o.why) nein('ohne Begründung: ' + o.text); });
        // Texte
        texte(t).forEach((x) => {
          if (/undefined|null|NaN|\[object|\$\{|  | [.,;!?](?!\S)/.test(x)) nein('Text kaputt: ' + x);
          if (!/[.?!]$/.test(x)) nein('Text ohne Schlusszeichen: ' + x);
          if (/(^|[^\d.,])1 (Symmetrieachsen|Ecken|Kanten|Flächen|Reihen|ganze |Kästchenlängen|Quadrate|Würfeln)/.test(x)) nein('Einzahl: ' + x);
          rechnungen(x).forEach((z) => nein('falsche Rechnung: ' + z));
        });
        const v = verraten(t);
        if (v) nein(`Tipp verrät ${v}: ${t.tip}`);
        if (t.type === 'input' && !t.fields && !new RegExp('(^|\\D)' + t.a + '(\\D|$)').test(t.sol)) nein('Lösungsweg ohne Ergebnis: ' + t.sol);
        if (t.k === 'halbe') { const z = X.halbe(X.poly(t.pic)), m = t.sol.match(/\d+/g).map(Number); if (z.sonst || z.ganz !== m[0] || z.halb !== m[1]) nein('ganze und halbe Kästchen: ' + str(z) + ' ' + t.sol); }
        vorgaben(s.id, lv, t).forEach(nein);
        if (t.type === 'input' || (t.type === 'choice' && !t.options[0].svg)) antwort.push([].concat(t.fields ? t.fields.map((f) => f.a) : t.a).join(' + '));
        if (t.darstellung === 'saeulen' && t.pic && /geo-oben/.test(t.pic)) { const H = X.bau(t.pic); kurz.push((/von vorn/.test(t.q) ? H[0].join('') : H.map((z) => z[0]).reverse().join('')) === t.solution); }
        if (/^grundriss/.test(t.k)) eins.push(new RegExp('(^|\\D)' + t.a + ' ').test(t.q));
        if (t.regel) genutzt.add(t.regel.art);
      } catch (e) { bad.push(at + (t ? `(${t.k}) ` : '') + (e && e.message)); }
    }
    // Abkürzungen und auswendig gelernte Antworten: Anteile je Stufe
    if (n >= 30) {
      const anteil = (l) => l.filter(Boolean).length / (l.length || 1);
      if (s.id === 'geobau' && lv === 4 && anteil(kurz) > 0.75) bad.push('geobau 4: fast immer reicht die hintere Reihe oder die linke Spalte');
      if (s.id === 'geomass' && lv === 6 && anteil(eins) > 0.35) bad.push('geomass 6: Antwort steht zu oft schon in der Aufgabe');
      const wie = {}; antwort.forEach((a) => { wie[a] = (wie[a] || 0) + 1; });
      Object.keys(wie).forEach((a) => { if (wie[a] > 0.45 * n) bad.push(`${s.id} ${lv}: Antwort „${a}“ bei ${wie[a]} von ${n} Aufgaben`); });
    }
    let gebaut = n;
    if (n >= 30) for (; seen.size < SOLL && gebaut < 12 * SOLL; gebaut++) { const t = versuch(`${s.id} ${lv}`, () => G.build(def, s.id, lv, lv * 7 + gebaut * 104729), null); if (t) seen.add(inhalt(t)); }
    if (n >= 30 && seen.size < SOLL) bad.push(`${s.id} Stufe ${lv}: nur ${seen.size} verschiedene Aufgaben`);
    if (n >= 30 && Object.keys(hier).length < 2) bad.push(`${s.id} Stufe ${lv}: nur eine Aufgabenart`);
    zeilen.push([s.id, lv, seen.size, gebaut, Object.keys(hier).length]);
  }
  // Hinweise, die nicht als Fehlversuch zählen
  const h = (t, g, re) => { const x = A.hinweis(t, g); if (re ? !re.test(x || '') : x) bad.push(`Hinweis: ${str(x)} statt ${re}`); };
  const spar = { type: 'geo-zellen', spalten: 3, zeilen: 3, max: 3, regel: { art: 'ansichten', vorn: '321', rechts: '321', wenigste: true } };
  h(spar, '111/221/321', /mit weniger/); h(spar, '001/020/300'); h(spar, '000/000/300');
  const drei = { type: 'geo-punkte', modus: 'strecken', breite: 6, hoehe: 6, vorgabe: [[[0, 0], [4, 0]]], regel: { art: 'vieleck', ecken: 3, achsen: 1 } };
  h(drei, [[[4, 0], [2, 3]]], /nicht geschlossen/); h(drei, [[[4, 0], [2, 3]], [[2, 3], [0, 0]]]);
  const dazu = { type: 'geo-zellen', spalten: 5, zeilen: 4, max: 1, neu: 1, fest: '...../.#.../.###./.....', regel: { art: 'netz' } };
  h(dazu, '00001/00000/00000/00000', /anliegen|an der Figur liegen/); h(dazu, '00000/00100/00000/00000');
  ['genau', 'netz', 'symmetrisch', 'umfang', 'flaeche', 'ansichten', 'stuecke', 'geraden', 'vieleck'].forEach((x) => { if (n >= 30 && !genutzt.has(x)) bad.push('Regel kommt nie vor: ' + x); });
  return { bad, count, eingaben, beispiele: new Set(bsp.map((b) => b[0].split(' ').slice(0, 2).join(' '))).size, zahl, arten, zeilen };
}

module.exports = props;
module.exports.load = load;
