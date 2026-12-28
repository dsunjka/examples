/* ==========================================================================
   Bruch-Bäckerei – Aufgaben-Erzeuger (Mathe 4, Bayern: LehrplanPLUS Jahrgangsstufe 3/4, Lernbereich „Größen und Messen“, 3.2:
   „nutzen im Alltag gebräuchliche einfache Bruchzahlen (½, ¼, ¾) im Zusammenhang mit Größen“).
   Reine Logik ohne Oberfläche: LT.k4.br = { SKILLS, byId, ids, gen, build, solve, check, metric, lint, verify … }.

   WAS LEHRPLAN IST UND WAS VORGRIFF: Der Lehrplan der Grundschule kennt nur ½, ¼, ¾ (mit Größen: ½ l = 500 ml, ¼ h = 15 min). Alles darüber –
   weitere Brüche (Drittel … Zehntel), Fachwörter Zähler/Nenner/Bruchstrich, Vergleichen, Bruchstrahl, Bruchteile von Mengen, das zugehörige Ganze –
   ist ausdrücklich VORGRIFF auf Jahrgangsstufe 6 Gymnasium/Realschule (Bruchteile und Bruchzahlen) und im Elterntext so benannt.
   Stufen 1 bis 3 bleiben beim Lehrplan-Kern (½, ¼, ¾ und Größen), Vorgriff kommt langsam dazu. NICHT enthalten: Erweitern/Kürzen als Regel,
   Rechnen mit Brüchen (Addieren, Subtrahieren, Malnehmen), Dezimalbrüche und Prozent. Gleichwertige Brüche gibt es nur am Bild.

   Sechs Fertigkeiten mit je acht Stufen (Schlüssel mit Präfix „br“, kollidieren mit keiner anderen Fertigkeit):
     brsehen    Bruch am Bild erkennen und benennen (Bruchname, Zähler/Nenner, „Gleich groß?“, zwei Ganze)
     brfaerben  Bruch einfärben (Teile antippen; auch gleichwertig: ½ an acht Stücken)
     brvergl    Brüche vergleichen und ordnen (gleicher Nenner, gleicher Zähler, mit der Hälfte, am Bild gleich viel)
     brmenge    Bruchteile von Größen und Mengen (½ l = ? ml, ¾ von 20 €, Rest, das Ganze zum Bruchteil)
     brganz     das Ganze aus Teilen (wie viele Viertel sind 2 Ganze, Ganze und Teile, was bleibt übrig)
     brstrahl   einfacher Bruchstrahl von 0 bis 1 bzw. 0 bis 2 (ablesen, Marke setzen)

   Schreibweise im Text: Bruch = {Zähler/Nenner}; auf dem Schirm gestapelt (brueche-svg.js). Ein Bild ist die Angabe pic (Teile GLEICH GROSS, Test prüft die Geometrie
   aus der SVG-Zeichenkette). Eine Aufgabe: { skill, lv, key, k (Art), p ({ lv, t: Inhalt }, vollständig), ui, q, a, tip, show, pics, line … } mit
     ui: choice (Antippen), cmp (<, =, >), sort (Antippen-Ordnen), pad (Zahlenblock), paint (Teile antippen), mark (Marke auf dem Bruchstrahl setzen).

   UNABHÄNGIGER LÖSER (Abschnitt unten): liest NUR den sichtbaren Text, die Auswahl UND die ZEICHENKETTE der Bilder (Teile zählen, Winkel/Breiten
   messen) und rechnet mit BigInt-Brüchen (ggT), nie mit Gleitkomma. Er teilt keinen Code mit dem Erzeuger (anderer Weg: Text/Bild → Zahlen statt
   Zahlen → Text). Die Eigenschaftstests vergleichen gen().a mit solve().
   ========================================================================== */
(function () {
  'use strict';
  const LT = window.LT;
  const U = LT.util;
  const K = LT.k4;
  const SV = K.brsvg;
  const B = (K.br = {});
  const ri = U.randInt;
  const pick = U.pick;
  const chance = U.chance;
  const shuffle = U.shuffle;

  /* ======================= Bruch-Bausteine (Erzeuger-Seite, gewöhnliche Zahlen) ======================= */
  const gcd = (a, b) => { while (b) { const t = a % b; a = b; b = t; } return a; };
  const tok = (a, b) => `{${a}/${b}}`;
  const eqv = (a, b, c, d) => a * d === c * b; // a/b = c/d
  const sgn = (a, b, c, d) => { const x = a * d, y = c * b; return x < y ? '<' : x > y ? '>' : '='; };
  const NAME = SV.NAMES;
  const upper = (s) => s.charAt(0).toUpperCase() + s.slice(1);

  /* ---------------- Bilder ---------------- */
  const TAFEL = { 2: [1, 2], 3: [1, 3], 4: [2, 2], 5: [1, 5], 6: [2, 3], 8: [2, 4], 10: [2, 5], 12: [3, 4] };
  function mengeDims(n) {
    for (const c of [6, 5, 4, 3]) if (n % c === 0 && n > c && n / c <= 6) return [n / c, c];
    return n <= 6 ? [1, n] : null;
  }
  /** Teile, die gefärbt sind: zusammenhängend (Kuchen: rund herum, sonst von links nach rechts) */
  function onSet(shape, n, k) {
    if (k <= 0) return [];
    if (shape === 'kreis') { const s = ri(0, n - 1); return Array.from({ length: k }, (_, i) => (s + i) % n); }
    const s = ri(0, n - k);
    return Array.from({ length: k }, (_, i) => s + i);
  }
  function mkPic(shape, n, on, extra) {
    const p = { s: shape };
    if (shape === 'tafel') { const d = TAFEL[n]; if (!d) throw new Error('keine Tafel für ' + n); p.rows = d[0]; p.cols = d[1]; }
    else if (shape === 'menge') { const d = mengeDims(n); if (!d) throw new Error('keine Menge für ' + n); p.rows = d[0]; p.cols = d[1]; }
    else p.n = n;
    p.on = on.slice().sort((x, y) => x - y);
    return Object.assign(p, extra || {});
  }
  const objOf = (shape) => pick(SV.OBJ[shape]);
  /** Fälle für „Wiedergabe“ von Dingen: Genitiv („des Kuchens“), Dativ („vom Kuchen“), unbestimmter Artikel */
  const dat = (o) => (o.art === 'der' ? 'Vom ' + o.nom : 'Von der ' + o.nom);
  const ein = (o) => (o.art === 'der' ? 'Ein ' : 'Eine ') + o.nom;

  /** Antwortmöglichkeiten: Bruch-Zeichenketten; nie zwei mit gleichem WERT (sonst wären zwei Antworten richtig) */
  function fracOpts(ans, pool, count) {
    const seen = [ans], out = [];
    for (const c of shuffle(pool)) {
      const [a, b] = c;
      if (a < 1 || b < 2 || a > 40 || b > 12) continue;
      if (seen.some((s) => eqv(s[0], s[1], a, b))) continue;
      if (out.length >= count - 1) break;
      seen.push([a, b]);
      out.push([a, b]);
    }
    if (out.length < count - 1) return null;
    return shuffle(out.concat([ans]).map((x) => tok(x[0], x[1])));
  }
  const nonRed = (k, n) => gcd(k, n) === 1;
  const NOTE_ZN = 'Merke: Der Nenner (unten) sagt, in wie viele gleich große Teile das Ganze geteilt ist. Der Zähler (oben) sagt, wie viele Teile gemeint sind.';

  /* ======================= Aufgaben-Arten (Erzeuger) ======================= */
  const GEN = {};

  /* ---------- name: Welcher Bruchteil ist gefärbt? ---------- */
  GEN.name = (lv, s) => {
    const shape = pick(s.shapes), n = pick(s.n);
    const ks = [];
    for (let k = 1; k < n; k++) if (s.red || nonRed(k, n)) ks.push(k);
    if (s.red) { const rr = ks.filter((k) => !nonRed(k, n)); if (rr.length && chance(0.5)) { ks.length = 0; ks.push(...rr); } }
    if (!ks.length) return null;
    const k = pick(ks);
    const pic = mkPic(shape, n, onSet(shape, n, k));
    const pool = [[k, n - k], [n - k, n], [k + 1, n], [k - 1, n], [k, n + 1], [k, n - 1], [n, k], [k, n + 2]].filter((c) => c[0] < c[1] && c[1] <= 12);
    const opts = fracOpts([k, n], pool, 4);
    if (!opts) return null;
    const o = objOf(shape);
    return { k: 'name', ui: 'choice', q: shape === 'menge' ? 'Welcher Bruchteil der Brötchen ist gefärbt?' : `Welcher Bruchteil ${o.gen} ist gefärbt?`, a: tok(k, n), opts, pics: [pic],
      note: s.note ? NOTE_ZN : '', show: tok(k, n),
      tip: 'Zähle erst alle gleich großen Teile: Das ist der Nenner. Zähle dann die gefärbten Teile: Das ist der Zähler.' };
  };

  /* ---------- nameimp: zwei gleich große Bilder, jedes ein Ganzes ---------- */
  GEN.nameimp = (lv, s) => {
    const shape = pick(s.shapes), n = pick(s.n);
    const ks = [];
    for (let k = n + 1; k < 2 * n; k++) if (s.red || nonRed(k, n)) ks.push(k);
    if (!ks.length) return null;
    const k = pick(ks);
    const pics = [mkPic(shape, n, onSet(shape, n, n)), mkPic(shape, n, onSet(shape, n, k - n))];
    const pool = [[n, k], [k, 2 * n], [k - n, n], [k + 1, n], [k - 1, n], [k, n + 1], [k, n - 1]].filter((c) => c[1] <= 12 && c[1] >= 2);
    const opts = fracOpts([k, n], pool, 4);
    if (!opts) return null;
    return { k: 'nameimp', ui: 'choice', q: 'Beide Bilder sind gleich groß, jedes ist ein Ganzes. Welcher Bruch zeigt, wie viel insgesamt gefärbt ist?', a: tok(k, n), opts, pics, show: tok(k, n),
      tip: 'Zähle die gefärbten Teile in beiden Bildern zusammen: Das ist der Zähler. Der Nenner sagt, in wie viele Teile ein Ganzes geteilt ist.' };
  };

  /* ---------- wort: Wie heißt ein Stück? ---------- */
  GEN.wort = (lv, s) => {
    const shape = pick(s.shapes), n = pick(s.n);
    const pool = s.pool.filter((x) => x !== n);
    if (pool.length < 3) return null;
    const dis = shuffle(pool).slice(0, 3);
    const opts = shuffle(dis.concat([n]).map((x) => NAME[x][0]));
    const o = objOf(shape);
    const ex = shuffle([3, 4, 5, 6, 8].filter((x) => x !== n)).slice(0, 2);
    return { k: 'wort', ui: 'choice', q: `${ein(o)} wird in ${n} gleich große Stücke geteilt. Wie heißt ein Stück?`, a: NAME[n][0], opts, pics: [mkPic(shape, n, [0])], show: NAME[n][0],
      tip: n === 2
        ? `Die meisten Namen enthalten ein Zahlwort: Bei ${ex[0]} Teilen heißt es ${NAME[ex[0]][1]}, bei ${ex[1]} Teilen ${NAME[ex[1]][1]}. Nur ein Name ist anders: Er gehört zu dem Stück, das du beim gerechten Teilen unter zwei Kindern bekommst.`
        : `Im Namen steckt ein Zahlwort: Bei ${ex[0]} Teilen heißt es ${NAME[ex[0]][1]}, bei ${ex[1]} Teilen ${NAME[ex[1]][1]}. Welche Zahl gehört zu den Teilen hier?` };
  };

  /* ---------- tw / tz / ts: Zähler, Nenner, Bruchstrich ---------- */
  const proper = (s) => { const b = pick(s.n), a = ri(1, b - 1); return [a, b]; };
  GEN.tw = (lv, s) => {
    const [a, b] = proper(s);
    const up = chance(0.5);
    return { k: 'tw', ui: 'choice', q: `Wie heißt die Zahl ${up ? 'über' : 'unter'} dem Bruchstrich bei ${tok(a, b)}?`, a: up ? 'der Zähler' : 'der Nenner', opts: ['der Zähler', 'der Nenner', 'der Bruchstrich'], show: up ? 'der Zähler' : 'der Nenner',
      tip: 'Der Nenner nennt die Teile: in wie viele gleich große Teile das Ganze geteilt ist. Der Zähler zählt die Teile, die gemeint sind. Überlege: Welche Zahl steht oben, welche unten?' };
  };
  GEN.tz = (lv, s) => {
    const [a, b] = proper(s);
    const nen = chance(0.5);
    const ans = nen ? b : a;
    const cand = [a, b, b - a, b + 1, a + 1, a + b].filter((x, i, arr) => x >= 1 && arr.indexOf(x) === i);
    const dis = shuffle(cand.filter((x) => x !== ans)).slice(0, 3);
    if (dis.length < 3) return null;
    return { k: 'tz', ui: 'choice', q: `Welche Zahl ist der ${nen ? 'Nenner' : 'Zähler'} von ${tok(a, b)}?`, a: String(ans), opts: shuffle(dis.concat([ans]).map(String)), show: String(ans),
      tip: nen ? 'Der Nenner steht unter dem Bruchstrich. Er sagt, in wie viele gleich große Teile das Ganze geteilt ist.' : 'Der Zähler steht über dem Bruchstrich. Er sagt, wie viele Teile gemeint sind.' };
  };
  const sentN = (x) => `Das Ganze ist in ${x} gleich große Teile geteilt.`;
  const sentZ = (x) => (x === 1 ? '1 Teil ist gemeint.' : `${x} dieser Teile sind gemeint.`);
  GEN.ts = (lv, s) => {
    const [a, b] = proper(s);
    const nen = chance(0.5);
    const ans = nen ? b : a;
    const cand = nen ? [a, b - a, b + 1, b - 1, a + b, 2 * b].filter((x) => x >= 2) : [b, b - a, a + 1, b + 1, a + b, a - 1].filter((x) => x >= 1);
    const dis = shuffle(cand.filter((x, i, arr) => x !== ans && arr.indexOf(x) === i)).slice(0, 3);
    if (dis.length < 3) return null;
    const f = nen ? sentN : sentZ;
    return { k: 'ts', ui: 'choice', q: `Was sagt der ${nen ? 'Nenner' : 'Zähler'} bei ${tok(a, b)}?`, a: f(ans), opts: shuffle(dis.concat([ans]).map(f)), show: f(ans),
      tip: nen ? 'Der Nenner nennt die Teile: Er sagt, in wie viele gleich große Teile das Ganze geteilt ist.' : 'Der Zähler zählt die Teile: Er sagt, wie viele der gleich großen Teile gemeint sind.' };
  };

  /* ---------- gleich: „Gleich groß?“ (nur hier gibt es absichtlich ungleiche Teile) ---------- */
  function unequalWeights(shape, n, on) {
    for (let t = 0; t < 300; t++) {
      const w = Array.from({ length: n }, () => ri(1, 4));
      const S = w.reduce((x, y) => x + y, 0);
      if (shape === 'streifen' && 240 % S !== 0) continue;
      if (Math.max(...w) < 2 * Math.min(...w)) continue;
      const own = on.reduce((x, i) => x + w[i], 0) / S;
      return { w, own };
    }
    return null;
  }
  GEN.gleich = (lv, s) => {
    const shape = pick(s.shapes), n = pick(s.n);
    const mode = pick(s.modes); // 'ja', 'nein', 'ungleich'
    const k = ri(1, n - 1);
    const o = objOf(shape);
    const on = onSet(shape, n, k);
    let pic, ask, ans;
    if (mode === 'ja') { pic = mkPic(shape, n, on); ask = [k, n]; ans = 'Ja'; }
    else if (mode === 'nein') {
      const ks = []; for (let x = 1; x < n; x++) if (x !== k) ks.push(x);
      pic = mkPic(shape, n, on); ask = [pick(ks), n]; ans = 'Nein';
    } else {
      const u = unequalWeights(shape, n, on);
      if (!u) return null;
      // das Teilstück ist deutlich größer oder kleiner als k/n: sonst wäre die Antwort „Ja“ ungefähr richtig
      if (Math.abs(u.own - k / n) < 0.1) return null;
      pic = mkPic(shape, n, on, { w: u.w }); ask = [k, n]; ans = 'Nein';
    }
    return { k: 'gleich', ui: 'choice', q: `Ist hier ${tok(ask[0], ask[1])} ${o.gen} gefärbt?`, a: ans, opts: ['Ja', 'Nein'], pics: [pic], show: ans === 'Ja' ? 'Ja' : 'Nein',
      tip: 'Ein Bruchteil gilt nur, wenn alle Teile gleich groß sind. Prüfe zuerst die Stücke im Bild, zähle dann den Nenner und den Zähler.' };
  };

  /* ---------- faerb: Teile antippen ---------- */
  GEN.faerb = (lv, s) => {
    const [shape, n] = pick(s.combos);
    let p, q;
    if (s.eq) {
      const qs = []; for (let d = 2; d < n; d++) if (n % d === 0) qs.push(d);
      const qq = qs.filter((d) => (s.q || [2, 3, 4, 5, 6]).indexOf(d) >= 0);
      if (!qq.length) return null;
      q = pick(qq); p = ri(1, q - 1);
      if (!nonRed(p, q)) return null;
    } else {
      q = n; p = ri(1, n - 1);
      if (!s.red && !nonRed(p, q)) return null;
    }
    const c = (n / q) * p;
    let lock = [];
    if (s.pre && c >= 2) { const m = ri(1, c - 1); lock = onSet(shape, n, m); }
    const pic = mkPic(shape, n, [], lock.length ? { lock } : {});
    const o = objOf(shape);
    const qtext = lock.length ? `${upper(o.art)} ${o.nom} soll zu ${tok(p, q)} gefärbt sein. Färbe die fehlenden Stücke.` : `Färbe ${tok(p, q)} ${o.gen}.`;
    const tip = q === n ? `Der Nenner ${q} sagt: Das Ganze hat ${q} gleich große Teile. Der Zähler sagt, wie viele davon gefärbt werden.`
      : `Teile die ${n} Teile in ${q} gleich große Gruppen. Wie viele Teile liegen in einer Gruppe? Dann färbe so viele Gruppen, wie der Zähler sagt.`;
    return { k: 'faerb', ui: 'paint', q: qtext, a: [String(c)], pics: [pic], show: `${c} von ${n} Teilen`, tip };
  };

  /* ---------- Vergleichen ---------- */
  const SHAPES2 = ['kreis', 'streifen'];
  function cmpPair(k, left, right, pics, tip) {
    return { k, ui: 'cmp', q: 'Welches Zeichen passt zwischen den beiden Brüchen?', a: sgn(left[0], left[1], right[0], right[1]), cmp: [tok(left[0], left[1]), tok(right[0], right[1])], pics, show: '', tip };
  }
  const twoPics = (shape, l, r) => [mkPic(shape, l[1], onSet(shape, l[1], l[0])), mkPic(shape, r[1], onSet(shape, r[1], r[0]))];
  GEN.cn = (lv, s) => {
    const n = pick(s.n), top = s.imp ? 2 * n - 1 : n - 1;
    let a = ri(1, top), b = ri(1, top);
    if (a === b) return null;
    if (s.imp && !(a > n || b > n)) return null;
    const shape = pick(s.shapes || SHAPES2);
    const t = cmpPair('cn', [a, n], [b, n], s.pics && !s.imp ? twoPics(shape, [a, n], [b, n]) : [], 'Beide Brüche haben denselben Nenner: Die Teile sind gleich groß. Es kommt darauf an, wie viele Teile gemeint sind.');
    return t;
  };
  GEN.cz = (lv, s) => {
    const ns = shuffle(s.n).slice(0, 2);
    const [n, m] = ns;
    if (n === m) return null;
    const a = s.num ? ri(2, Math.min(n, m) - 1) : 1;
    if (a < 1 || a >= Math.min(n, m)) return null;
    const shape = pick(s.shapes || SHAPES2);
    return cmpPair('cz', [a, n], [a, m], s.pics ? twoPics(shape, [a, n], [a, m]) : [], 'Beide Brüche haben denselben Zähler: Es sind gleich viele Teile gemeint. Überlege: Wird ein Ganzes in mehr Teile geteilt, werden die Teile dann größer oder kleiner?');
  };
  GEN.chalf = (lv, s) => {
    const b = pick(s.n), a = ri(1, b - 1);
    if (!s.eq && 2 * a === b) return null;
    const shape = pick(s.shapes || SHAPES2);
    const flip = chance(0.5);
    const L = flip ? [1, 2] : [a, b], R = flip ? [a, b] : [1, 2];
    return cmpPair('chalf', L, R, s.pics ? twoPics(shape, L, R) : [], s.pics ? (s.eq ? 'Schau auf die Bilder: Ist mehr, weniger oder genau gleich viel gefärbt wie die Hälfte?' : 'Schau auf die Bilder: Ist mehr oder weniger gefärbt als die Hälfte?')
      : (s.eq ? 'Denke dir ein Bild dazu: Der Nenner sagt, wie viele Teile es sind. Wie viele davon wären die Hälfte? Ist der Bruch kleiner, größer oder genau gleich?' : 'Denke dir ein Bild dazu: Der Nenner sagt, wie viele Teile es sind. Wie viele davon wären die Hälfte?'));
  };
  /** gleich viel oder unterschiedlich, jeweils am Bild */
  GEN.cg = (lv, s) => {
    const dens = s.n;
    const shape = pick(s.shapes || SHAPES2);
    let L, R;
    if (chance(s.pEq == null ? 0.4 : s.pEq)) {
      const q = pick([2, 3, 4, 5].filter((x) => dens.some((d) => d % x === 0 && d > x)));
      if (!q) return null;
      const p = ri(1, q - 1);
      if (!nonRed(p, q)) return null;
      const ds = dens.filter((d) => d % q === 0);
      if (ds.length < 2) return null;
      const [d1, d2] = shuffle(ds).slice(0, 2);
      L = [(p * d1) / q, d1]; R = [(p * d2) / q, d2];
    } else {
      const d1 = pick(dens), d2 = pick(dens);
      if (d1 === d2) return null;
      const a = ri(1, d1 - 1), c = ri(1, d2 - 1);
      if (eqv(a, d1, c, d2) || Math.abs(a / d1 - c / d2) < 0.1) return null;
      L = [a, d1]; R = [c, d2];
    }
    return cmpPair('cg', L, R, twoPics(shape, L, R), 'Beide Bilder sind gleich groß. Vergleiche, wie viel von jedem Bild gefärbt ist. Gleich viel Fläche heißt: gleich viel.');
  };
  GEN.ord = (lv, s) => {
    const cnt = pick(s.cnt || [3]);
    const mode = pick(s.modes); // 'n' gleicher Nenner, 'z' gleicher Zähler
    const asc = chance(0.5);
    let fr = [];
    if (mode === 'n') {
      const n = pick(s.n), top = s.imp ? 2 * n - 1 : n - 1;
      const cand = Array.from({ length: top }, (_, i) => i + 1).filter((i) => i !== n);
      if (cand.length < cnt) return null;
      fr = shuffle(cand).slice(0, cnt).map((x) => [x, n]);
      if (s.imp && !fr.some((f) => f[0] > n)) return null;
    } else {
      const ns = shuffle(s.n.filter((d) => d >= 3)).slice(0, cnt);
      if (ns.length < cnt) return null;
      const a = s.num ? ri(2, Math.min(...ns) - 1) : 1;
      if (a >= Math.min(...ns)) return null;
      fr = ns.map((d) => [a, d]);
    }
    const items = fr.map((f) => tok(f[0], f[1]));
    const sorted = fr.slice().sort((x, y) => (x[0] * y[1] - y[0] * x[1]) * (asc ? 1 : -1)).map((f) => tok(f[0], f[1]));
    return { k: 'ord', ui: 'sort', q: `Ordne die Brüche. Beginne mit dem ${asc ? 'kleinsten' : 'größten'} Bruch.`, items: shuffle(items), a: sorted, asc, show: sorted.join(asc ? ' < ' : ' > '),
      tip: mode === 'n' ? 'Alle Brüche haben denselben Nenner, die Teile sind gleich groß. Je mehr Teile gemeint sind, desto größer ist der Bruch.' : 'Alle Brüche haben denselben Zähler. Je mehr Teile das Ganze hat, desto kleiner ist jedes einzelne Teil.' };
  };

  /* ---------- Größen und Mengen ---------- */
  /** Größe: [große Einheit, kleine Einheit, Umrechnungszahl] */
  const UNITS = [['l', 'ml', 1000], ['kg', 'g', 1000], ['m', 'cm', 100], ['km', 'm', 1000], ['h', 'min', 60], ['€', 'ct', 100], ['min', 's', 60]];
  GEN.gr = (lv, s) => {
    const [p, q] = pick(s.fr);
    const u = pick(s.units ? UNITS.filter((x) => s.units.indexOf(x[0]) >= 0) : UNITS);
    if ((u[2] * p) % q !== 0) return null;
    const v = (u[2] * p) / q;
    return { k: 'gr', ui: 'pad', q: `Wandle um: ${tok(p, q)} ${u[0]} = ? ${u[1]}`, a: [String(v)], fields: [u[1]], show: `${v} ${u[1]}`,
      tip: `Es gilt: 1 ${u[0]} = ${u[2]} ${u[1]}. Teile diese Menge in so viele gleich große Teile, wie der Nenner sagt, und nimm so viele Teile, wie der Zähler sagt.` };
  };
  const GOODS_UNIT = ['', '€', 'kg', 'l', 'm'];
  GEN.an = (lv, s) => {
    const [p, q] = pick(s.fr);
    const mult = s.maxW ? Math.floor(s.maxW / q) : 10;
    const m = ri(s.minM || 1, mult);
    const W = q * m, v = m * p;
    if (W < 2 || v > 99) return null;
    const withPic = !!s.pic && mengeDims(W);
    const unit = withPic ? 'Brötchen' : pick(s.units || GOODS_UNIT);
    const pics = withPic ? [mkPic('menge', W, [])] : [];
    return { k: 'an', ui: 'pad', q: `Berechne: ${tok(p, q)} von ${W}${unit ? ' ' + unit : ''} = ? ${unit}`.trim(), a: [String(v)], fields: [unit], pics, show: `${v}${unit ? ' ' + unit : ''}`,
      tip: `Teile ${W} in ${q} gleich große Teile: Das ist ${p === 1 ? 'schon die Lösung' : 'ein Teil'}.${p === 1 ? '' : ' Dann nimm so viele Teile, wie der Zähler sagt.'}` };
  };
  const COUNT_N = [['Brezen', 'verkauft sie am Vormittag'], ['Brötchen', 'verkauft sie am Vormittag'], ['Muffins', 'verkauft sie am Vormittag'], ['Croissants', 'verkauft sie am Vormittag'], ['Kekse', 'verkauft sie am Vormittag'], ['Berliner', 'verkauft sie am Vormittag']];
  const STUFF = [['Mehl', 'kg'], ['Zucker', 'kg'], ['Butter', 'kg'], ['Milch', 'l'], ['Sahne', 'l']];
  GEN.anw = (lv, s) => {
    const [p, q] = pick(s.fr);
    const mult = Math.floor((s.maxW || 60) / q);
    const m = ri(1, Math.max(1, mult));
    const W = q * m, v = m * p;
    if (W < 4 || v > 99) return null;
    const rest = !!s.rest;
    // glaubwürdige Mengen: in der Backstube stehen höchstens 60 kg oder l, eine Torte kostet höchstens 48 €
    const typ = pick(['count'].concat(W <= 60 ? ['stuff'] : [], W <= 48 ? ['geld'] : []));
    let q1, ans, unit;
    if (typ === 'count') {
      const [N, vb] = pick(COUNT_N);
      q1 = `Die Bäckerin backt ${W} ${N}. ${tok(p, q)} davon ${vb}. ${rest ? `Wie viele ${N} bleiben übrig?` : `Wie viele ${N} sind das?`} Antwort: ? ${N}`;
      unit = N;
    } else if (typ === 'stuff') {
      const [N, u] = pick(STUFF);
      q1 = `In der Backstube stehen ${W} ${u} ${N}. ${tok(p, q)} davon verbraucht die Bäckerin heute. ${rest ? `Wie viel ${N} bleibt übrig?` : `Wie viel ${N} ist das?`} Antwort: ? ${u}`;
      unit = u;
    } else {
      q1 = `Eine Torte kostet ${W} €. Mia zahlt ${tok(p, q)} des Preises. ${rest ? 'Wie viel Euro muss noch bezahlt werden?' : 'Wie viel Euro zahlt sie?'} Antwort: ? €`;
      unit = '€';
    }
    ans = rest ? W - v : v;
    if (ans < 1) return null;
    return { k: rest ? 'restm' : 'anw', ui: 'pad', q: q1, a: [String(ans)], fields: [unit], show: `${ans} ${unit}`,
      tip: rest ? `Rechne in zwei Schritten: Wie viel ist der Bruchteil? Zieh das dann vom Ganzen ab. Der Nenner sagt, in wie viele gleich große Teile du ${W} teilst.`
        : `Der Nenner sagt, in wie viele gleich große Teile du ${W} teilen musst. Der Zähler sagt, wie viele Teile du nimmst.` };
  };
  GEN.gesamt = (lv, s) => {
    const [p, q] = pick(s.fr);
    const typ = pick(['tafel', 'torte', 'korb']);
    let W, X, q1, unit;
    if (typ === 'korb') {
      const m = ri(1, Math.max(1, Math.floor((s.maxW || 100) / q)));
      W = q * m; X = m * p;
      if (W > 100 || W < 4) return null;
      unit = 'Brötchen';
      q1 = `Mohnbrötchen machen ${tok(p, q)} aller Brötchen aus. Das sind ${X} Brötchen. Wie viele Brötchen sind es insgesamt? Antwort: ? Brötchen`;
    } else {
      const scale = typ === 'torte' ? 10 : 5;
      const m = ri(2, typ === 'torte' ? 8 : 6);
      W = q * m * scale; X = m * p * scale;
      if (W > 999) return null;
      unit = 'g';
      q1 = typ === 'torte' ? `Ein Stück macht ${tok(p, q)} einer Torte aus und wiegt ${X} g. Wie viel wiegt die ganze Torte? Antwort: ? g`
        : `Ein Stück macht ${tok(p, q)} einer Schokoladentafel aus und wiegt ${X} g. Wie viel wiegt die ganze Tafel? Antwort: ? g`;
    }
    return { k: 'gesamt', ui: 'pad', q: q1, a: [String(W)], fields: [unit], show: `${W} ${unit}`,
      tip: p === 1 ? 'Ein Teil ist bekannt. Das Ganze besteht aus so vielen gleich großen Teilen, wie der Nenner sagt.' : 'Erst: Wie viel ist ein einzelnes Teil? Dann: Das Ganze besteht aus so vielen Teilen, wie der Nenner sagt.' };
  };

  /* ---------- brganz: das Ganze aus Teilen ---------- */
  const PL = (n) => NAME[n][1];
  const DATPL = { 2: 'Hälften', 3: 'Dritteln', 4: 'Vierteln', 5: 'Fünfteln', 6: 'Sechsteln', 8: 'Achteln', 10: 'Zehnteln' };
  /** „1 Hälfte“, „3 Hälften“, „1 Viertel“, „3 Viertel“ */
  const CNT = (n, r) => (n === 2 && r === 1 ? 'Hälfte' : PL(n));
  GEN.gzv = (lv, s) => {
    const n = pick(s.n), g = ri(1, s.gmax || 1);
    const pics = s.pic ? Array.from({ length: g }, () => mkPic(pick(['kreis', 'streifen']), n, [])) : [];
    if (pics.length) { const sh = pics[0].s; pics.forEach((p) => { p.s = sh; }); }
    return { k: 'gzv', ui: 'pad', q: `Wie viele ${PL(n)} sind ${g} ${g === 1 ? 'Ganzes' : 'Ganze'}? Antwort: ? ${PL(n)}`, a: [String(g * n)], fields: [PL(n)], pics, show: `${g * n} ${PL(n)}`,
      tip: `Ein Ganzes besteht aus so vielen ${PL(n)}, wie der Nenner sagt. ${g > 1 ? 'Dann so viele Ganze, wie gefragt sind.' : 'Überlege, in wie viele Teile ein Ganzes dann geteilt ist.'}` };
  };
  GEN.gganz = (lv, s) => {
    const n = pick(s.n), g = ri(2, s.gmax || 4);
    return { k: 'gganz', ui: 'pad', q: `Wie viele Ganze sind ${tok(g * n, n)}? Antwort: ? Ganze`, a: [String(g)], fields: ['Ganze'], show: `${g} Ganze`,
      tip: `Ein Ganzes sind so viele ${PL(n)}, wie der Nenner sagt. Wie oft passt das in die Zahl über dem Bruchstrich?` };
  };
  GEN.gmix = (lv, s) => {
    const n = pick(s.n), g = ri(1, s.gmax || 2), r = ri(1, n - 1);
    if (g * n + r > 24) return null;
    const A = g * n + r;
    const pics = s.pic ? (() => { const sh = pick(['kreis', 'streifen']); return Array.from({ length: g + 1 }, (_, i) => mkPic(sh, n, onSet(sh, n, i < g ? n : r))); })() : [];
    return { k: 'gmix', ui: 'pad', q: `${tok(A, n)} sind ? Ganze und ? ${PL(n)}.`, a: [String(g), String(r)], fields: ['Ganze', PL(n)], pics, note: `Schreibe so, dass bei den ${DATPL[n]} weniger als ${n} stehen.`, show: `${g} ${g === 1 ? 'Ganzes' : 'Ganze'} und ${r} ${CNT(n, r)}`,
      tip: `Packe immer ${n} ${PL(n)} zu einem Ganzen zusammen. Wie viele ganze Pakete gibt es, und wie viele ${PL(n)} bleiben übrig?` };
  };
  GEN.gback = (lv, s) => {
    const n = pick(s.n), g = ri(1, s.gmax || 2), r = ri(1, n - 1);
    const pics = s.pic ? (() => { const sh = pick(['kreis', 'streifen']); return Array.from({ length: g + 1 }, (_, i) => mkPic(sh, n, onSet(sh, n, i < g ? n : r))); })() : [];
    return { k: 'gback', ui: 'pad', q: `${g} ${g === 1 ? 'Ganzes' : 'Ganze'} und ${r} ${CNT(n, r)} sind wie viele ${PL(n)}? Antwort: ? ${PL(n)}`, a: [String(g * n + r)], fields: [PL(n)], pics, show: `${g * n + r} ${PL(n)}`,
      tip: `Ein Ganzes sind ${n} ${PL(n)}. Rechne erst die Ganzen in ${PL(n)} um, dann zähle die einzelnen ${PL(n)} dazu.` };
  };
  /** Rest zum Ganzen (anschaulich: die nicht gefärbten Teile) */
  GEN.rg = (lv, s) => {
    const shape = pick(s.shapes), n = pick(s.n);
    const ks = []; for (let k = 1; k < n; k++) if (s.red || nonRed(n - k, n)) ks.push(k);
    if (!ks.length) return null;
    const k = pick(ks);
    const o = objOf(shape);
    const pool = [[k, n], [n - k, k], [n - k + 1, n], [n - k - 1, n], [n - k, n + 1], [k, n - k]].filter((c) => c[0] >= 1 && c[1] >= 2 && c[0] < c[1] && c[1] <= 12);
    const opts = fracOpts([n - k, n], pool, 4);
    if (!opts) return null;
    if (s.pic) {
      return { k: 'rg', ui: 'choice', q: `Die gefärbten Stücke sind gegessen. Welcher Bruchteil ${o.gen} ist noch da?`, a: tok(n - k, n), opts, pics: [mkPic(shape, n, onSet(shape, n, k))], show: tok(n - k, n),
        tip: 'Zähle die Stücke, die nicht gefärbt sind: Sie sind noch da. Der Nenner sagt, in wie viele Teile das Ganze geteilt ist.' };
    }
    return { k: 'rg', ui: 'choice', q: `${dat(o)} sind ${tok(k, n)} gegessen. Welcher Bruchteil ist noch da?`, a: tok(n - k, n), opts, pics: [], show: tok(n - k, n),
      tip: `Das Ganze hat ${n} gleich große Teile. ${k} ${k === 1 ? 'Teil ist' : 'Teile sind'} gegessen. Wie viele Teile sind noch da? Das ist der Zähler.` };
  };

  /* ---------- Bruchstrahl ---------- */
  GEN.lies = (lv, s) => {
    const span = pick(s.spans || [1]), n = pick(s.n);
    const N = span * n;
    const cand = [];
    for (let i = 1; i < N; i++) if (i % n !== 0 && (s.red || nonRed(i, n))) cand.push(i);
    if (!cand.length) return null;
    const i = pick(cand);
    const pool = [[i - 1, n], [i + 1, n], [i, n + 1], [i, n - 1], [N - i, n], [i + n, n], [i - n, n]].filter((c) => c[0] >= 1 && c[1] >= 2 && c[1] <= 12 && c[0] % c[1] !== 0 && c[0] <= 2 * c[1]);
    const opts = fracOpts([i, n], pool, 4);
    if (!opts) return null;
    return { k: 'lies', ui: 'choice', q: 'Welche Bruchzahl zeigt der Pfeil?', a: tok(i, n), opts, line: { span, n, arrow: i }, show: tok(i, n),
      tip: `Zähle die Abschnitte zwischen 0 und 1: Das ist der Nenner. Zähle dann die Abschnitte von der 0 bis zum Pfeil: Das ist der Zähler.` };
  };
  GEN.setze = (lv, s) => {
    const span = pick(s.spans || [1]), n = pick(s.n);
    const N = span * n;
    const cand = [];
    for (let i = 1; i < N; i++) if (i % n !== 0 && (s.red || nonRed(i, n))) cand.push(i);
    if (!cand.length) return null;
    const i = pick(cand);
    return { k: 'setze', ui: 'mark', q: `Wo liegt ${tok(i, n)} auf dem Bruchstrahl? Tippe auf den Strahl und bestätige mit „Hier!“.`, a: [String(i)], line: { span, n }, show: tok(i, n),
      tip: `Der Strahl ist von 0 bis 1 in ${n} gleich große Abschnitte geteilt. Der Nenner sagt, wie viele Abschnitte ein Ganzes hat. Der Zähler sagt, wie weit du von der 0 aus zählst.` };
  };
  /** gleichwertiger Bruch: der Strahl hat andere Teilstriche als der Nenner der gesuchten Zahl */
  GEN.setzeq = (lv, s) => {
    const span = pick(s.spans || [1]), n = pick(s.n);
    const N = span * n;
    const cand = [];
    for (let i = 1; i < N; i++) {
      if (i % n === 0) continue;
      for (const d of s.d || [2, 4, 8]) { // gleichwertige Brüche nur mit Nennern aus der Halbierungsreihe (Hälfte, Viertel, Achtel): Zähler und Nenner bleiben im Lehrplanrahmen
        if (d === n) continue;
        // Wert i/n als Bruch mit Nenner d (nur wenn ganzzahlig)
        if ((i * d) % n === 0) cand.push([i, (i * d) / n, d]);
      }
    }
    if (!cand.length) return null;
    const [i, a, d] = pick(cand);
    if (a % d === 0) return null; // kein ganzzahliger Bruch (liegt auf einer Beschriftung)
    return { k: 'setze', ui: 'mark', q: `Wo liegt ${tok(a, d)} auf dem Bruchstrahl? Tippe auf den Strahl und bestätige mit „Hier!“.`, a: [String(i)], line: { span, n }, show: tok(a, d),
      tip: 'Der Strahl hat andere Teilstriche als der Bruch. Stelle dir vor: Ein Stück vom Strahl ist so groß wie ein Stück vom Bruch – oder passen zwei Stücke zusammen? Schau, wo gleich viel von 0 bis 1 liegt.' };
  };

  /* ======================= Stufen ======================= */
  const W_ = (f, spec, w) => [f, spec, w];
  const S1 = ['kreis', 'streifen'], S3 = ['kreis', 'streifen', 'tafel'], S4 = ['kreis', 'streifen', 'tafel', 'menge'];
  const FR1 = [[1, 2]], FR2 = [[1, 2], [1, 4], [3, 4]];
  const UF = [[1, 2], [1, 3], [1, 4], [1, 5], [1, 6], [1, 8], [1, 10]];
  const KF = [[2, 3], [3, 4], [2, 5], [3, 5], [4, 5], [3, 8], [5, 8], [3, 10], [7, 10], [5, 6], [3, 4]];
  const ALLF = UF.concat(KF);
  const LV = {
    brsehen: [
      [W_('name', { shapes: S1, n: [2, 4], note: true }, 4), W_('wort', { shapes: S1, n: [2, 4], pool: [2, 3, 4, 5] }, 1)],
      [W_('name', { shapes: S3, n: [2, 3, 4], note: true }, 3), W_('wort', { shapes: S1, n: [2, 3, 4], pool: [2, 3, 4, 5, 6] }, 2)],
      [W_('name', { shapes: S3, n: [2, 3, 4, 5, 6], note: true }, 3), W_('wort', { shapes: S3, n: [3, 4, 5, 6], pool: [2, 3, 4, 5, 6, 8] }, 1), W_('tw', { n: [3, 4, 5] }, 1)],
      [W_('name', { shapes: S4, n: [3, 4, 5, 6, 8] }, 2), W_('tz', { n: [3, 4, 5, 6, 8] }, 1), W_('wort', { shapes: S3, n: [5, 6, 8], pool: [3, 4, 5, 6, 8, 10] }, 1), W_('gleich', { shapes: S1, n: [3, 4, 5, 6], modes: ['ja', 'nein', 'ungleich'] }, 1)],
      [W_('name', { shapes: S4, n: [5, 6, 8, 10] }, 2), W_('ts', { n: [4, 5, 6, 8] }, 1), W_('gleich', { shapes: S1, n: [3, 4, 5, 6, 8], modes: ['nein', 'ungleich', 'ungleich'] }, 1)],
      [W_('name', { shapes: S4, n: [4, 6, 8, 10], red: true }, 2), W_('ts', { n: [5, 6, 8, 10] }, 1), W_('gleich', { shapes: S1, n: [4, 5, 6, 8], modes: ['nein', 'ungleich', 'ungleich'] }, 1), W_('nameimp', { shapes: S3, n: [2, 3, 4] }, 1)],
      [W_('name', { shapes: S4, n: [6, 8, 10], red: true }, 1), W_('nameimp', { shapes: S3, n: [3, 4, 5, 6] }, 2), W_('ts', { n: [6, 8, 10] }, 1), W_('gleich', { shapes: S1, n: [5, 6, 8], modes: ['nein', 'ungleich', 'ungleich'] }, 1)],
      [W_('nameimp', { shapes: S3, n: [4, 5, 6, 8, 10], red: true }, 3), W_('name', { shapes: S4, n: [8, 10], red: true }, 1), W_('ts', { n: [8, 10] }, 1)],
    ],
    brfaerben: [
      [W_('faerb', { combos: [['kreis', 2], ['kreis', 4], ['streifen', 2], ['streifen', 4], ['tafel', 2], ['tafel', 4]] }, 1)],
      [W_('faerb', { combos: [['kreis', 3], ['kreis', 4], ['streifen', 3], ['streifen', 4], ['tafel', 4]] }, 1)],
      [W_('faerb', { combos: [['kreis', 3], ['kreis', 4], ['kreis', 5], ['kreis', 6], ['streifen', 5], ['streifen', 6], ['tafel', 6]] }, 3), W_('faerb', { combos: [['kreis', 4], ['streifen', 4], ['tafel', 4]], eq: true, q: [2] }, 1)],
      [W_('faerb', { combos: [['kreis', 5], ['kreis', 6], ['kreis', 8], ['tafel', 6], ['tafel', 8]] }, 2), W_('faerb', { combos: [['kreis', 4], ['kreis', 6], ['kreis', 8], ['streifen', 4], ['streifen', 6], ['tafel', 8]], eq: true, q: [2] }, 2)],
      [W_('faerb', { combos: [['kreis', 8], ['tafel', 8], ['tafel', 10]] }, 1), W_('faerb', { combos: [['kreis', 6], ['kreis', 8], ['tafel', 8], ['tafel', 10], ['tafel', 12]], eq: true, q: [2, 3, 4, 5] }, 2), W_('faerb', { combos: [['kreis', 4], ['kreis', 8], ['tafel', 8]], pre: true }, 1)],
      [W_('faerb', { combos: [['kreis', 6], ['kreis', 8], ['tafel', 8], ['tafel', 10], ['tafel', 12]], eq: true, q: [2, 3, 4, 5, 6] }, 2), W_('faerb', { combos: [['kreis', 8], ['tafel', 8], ['tafel', 10], ['tafel', 12]], pre: true, eq: true, q: [2, 3, 4, 5] }, 2)],
      [W_('faerb', { combos: [['kreis', 6], ['kreis', 8], ['tafel', 10], ['tafel', 12]], pre: true, eq: true, q: [3, 4, 5, 6] }, 3), W_('faerb', { combos: [['tafel', 8], ['tafel', 10], ['tafel', 12]], eq: true, q: [4, 5, 6] }, 1)],
      [W_('faerb', { combos: [['tafel', 10], ['tafel', 12]], pre: true, eq: true, q: [3, 4, 5, 6] }, 3), W_('faerb', { combos: [['tafel', 12], ['kreis', 8]], pre: true, eq: true, q: [3, 4, 6] }, 1)],
    ],
    brvergl: [
      [W_('cn', { n: [4], pics: true }, 3), W_('chalf', { n: [4], pics: true }, 2)],
      [W_('cn', { n: [3, 4, 5, 6], pics: true }, 3), W_('chalf', { n: [3, 4, 5], pics: true }, 2)],
      [W_('cz', { n: [2, 3, 4, 5, 6], pics: true }, 2), W_('cn', { n: [5, 6, 8], pics: true }, 1), W_('ord', { n: [4, 5, 6], modes: ['n'], cnt: [3] }, 1)],
      [W_('cn', { n: [5, 6, 8] }, 1), W_('cz', { n: [2, 3, 4, 5, 6, 8] }, 1), W_('ord', { n: [5, 6, 8], modes: ['n'], cnt: [3] }, 1), W_('chalf', { n: [5, 6, 8], pics: true }, 1)],
      [W_('cz', { n: [3, 4, 5, 6, 8], num: true, pics: true }, 1), W_('cg', { n: [2, 4, 8], pEq: 0.5 }, 1), W_('ord', { n: [4, 5, 6, 8], modes: ['n', 'z'], cnt: [3, 4] }, 1), W_('cn', { n: [8, 10] }, 1)],
      [W_('cg', { n: [2, 3, 4, 6, 8], pEq: 0.5 }, 2), W_('cz', { n: [4, 5, 6, 8], num: true }, 1), W_('ord', { n: [5, 6, 8, 10], modes: ['n', 'z'], cnt: [3, 4], num: true }, 1), W_('chalf', { n: [6, 8, 10], eq: true, pics: true }, 1)],
      [W_('cg', { n: [2, 3, 4, 5, 6, 8, 10], pEq: 0.4 }, 2), W_('chalf', { n: [6, 8, 10] }, 1), W_('ord', { n: [6, 8, 10], modes: ['n', 'z'], cnt: [4], num: true }, 1)],
      [W_('cg', { n: [3, 4, 5, 6, 8, 10], pEq: 0.35 }, 1), W_('chalf', { n: [8, 10] }, 1), W_('ord', { n: [4, 5, 6, 8], modes: ['n'], cnt: [4], imp: true }, 1), W_('cn', { n: [4, 5, 6], imp: true }, 1)],
    ],
    brmenge: [
      [W_('gr', { fr: FR1, units: ['l', 'kg', 'm', 'km', 'h', '€', 'min'] }, 2), W_('an', { fr: FR1, maxW: 20, minM: 2, pic: true, units: [''] }, 2), W_('an', { fr: FR1, maxW: 20, minM: 1, units: ['€', 'kg', 'l', 'm'] }, 1)],
      [W_('gr', { fr: FR2, units: ['l', 'kg', 'h', 'm', '€'] }, 2), W_('an', { fr: FR2, maxW: 20, minM: 1, pic: true }, 1), W_('an', { fr: FR2, maxW: 40, units: ['', '€', 'kg'] }, 1)],
      [W_('gr', { fr: FR2, units: ['l', 'kg', 'h', 'm', 'km', '€', 'min'] }, 1), W_('an', { fr: FR2.concat([[1, 3]]), maxW: 40 }, 2), W_('anw', { fr: [[1, 2], [1, 4], [3, 4]], maxW: 40 }, 1)],
      [W_('an', { fr: UF, maxW: 60 }, 2), W_('gr', { fr: UF, units: ['l', 'kg', 'm', 'km', 'h', '€'] }, 1), W_('anw', { fr: UF, maxW: 60 }, 1)],
      [W_('an', { fr: ALLF, maxW: 80 }, 2), W_('gr', { fr: KF.concat(UF), units: ['l', 'kg', 'm', 'km', 'h', '€'] }, 1), W_('anw', { fr: ALLF, maxW: 80 }, 1)],
      [W_('an', { fr: KF, maxW: 100, units: ['€', 'kg', 'l', 'm'] }, 1), W_('anw', { fr: KF, maxW: 100 }, 1), W_('restm', {}, 1), W_('gr', { fr: KF, units: ['l', 'kg', 'm', 'km', 'h', '€'] }, 1)],
      [W_('anw', { fr: KF, maxW: 100, rest: true }, 2), W_('gesamt', { fr: UF, maxW: 80 }, 1), W_('an', { fr: KF, maxW: 100, units: ['€', 'kg', 'l', 'm'] }, 1)],
      [W_('anw', { fr: KF, maxW: 100, rest: true }, 2), W_('gesamt', { fr: UF.concat(KF), maxW: 100 }, 2), W_('an', { fr: KF, maxW: 100, units: ['€', 'kg', 'l', 'm'] }, 1)],
    ],
    brganz: [
      [W_('gzv', { n: [2, 4], gmax: 1, pic: true }, 3), W_('rg', { shapes: S1, n: [2, 4], pic: true }, 2)],
      [W_('gzv', { n: [2, 3, 4], gmax: 2, pic: true }, 3), W_('rg', { shapes: S1, n: [2, 3, 4], pic: true }, 2)],
      [W_('gzv', { n: [2, 3, 4, 5, 6], gmax: 2 }, 2), W_('rg', { shapes: S3, n: [3, 4, 5, 6], pic: true }, 2), W_('gganz', { n: [2, 3, 4], gmax: 3 }, 1)],
      [W_('gzv', { n: [3, 4, 5, 6, 8], gmax: 3 }, 2), W_('gganz', { n: [2, 3, 4, 5, 6], gmax: 4 }, 2), W_('rg', { shapes: S3, n: [5, 6, 8], pic: true }, 1)],
      [W_('gzv', { n: [5, 6, 8, 10], gmax: 3 }, 1), W_('gganz', { n: [4, 5, 6, 8], gmax: 4 }, 1), W_('gback', { n: [2, 3, 4], gmax: 2, pic: true }, 2), W_('rg', { shapes: S3, n: [6, 8, 10] }, 1)],
      [W_('gback', { n: [3, 4, 5, 6], gmax: 2 }, 1), W_('gmix', { n: [2, 3, 4], gmax: 2, pic: true }, 2), W_('gganz', { n: [6, 8, 10], gmax: 4 }, 1), W_('rg', { shapes: S3, n: [8, 10], red: true }, 1)],
      [W_('gmix', { n: [3, 4, 5, 6], gmax: 2, pic: true }, 1), W_('gmix', { n: [3, 4, 5, 6], gmax: 2 }, 1), W_('gback', { n: [4, 5, 6, 8], gmax: 3 }, 1), W_('rg', { shapes: S3, n: [8, 10], red: true }, 1)],
      [W_('gmix', { n: [4, 5, 6, 8, 10], gmax: 2 }, 2), W_('gback', { n: [5, 6, 8, 10], gmax: 2 }, 2), W_('gganz', { n: [6, 8, 10], gmax: 4 }, 1)],
    ],
    brstrahl: [
      // Halbe nie als Strahl mit einem einzigen Strich: 1/2 wird auf dem Strahl mit Vierteln gesucht
      [W_('lies', { n: [4] }, 2), W_('setze', { n: [4] }, 2), W_('setzeq', { n: [4], d: [2] }, 1)],
      [W_('lies', { n: [3, 4] }, 2), W_('setze', { n: [3, 4] }, 2), W_('setzeq', { n: [4], d: [2] }, 1)],
      [W_('lies', { n: [3, 4, 5, 6] }, 2), W_('setze', { n: [3, 4, 5, 6] }, 3)],
      [W_('lies', { n: [4, 5, 6, 8] }, 2), W_('setze', { n: [4, 5, 6, 8] }, 3)],
      [W_('lies', { n: [5, 6, 8, 10], red: true }, 2), W_('setze', { n: [5, 6, 8, 10] }, 3)],
      [W_('lies', { n: [2, 4], spans: [2] }, 2), W_('setze', { n: [2, 4], spans: [2] }, 2), W_('setzeq', { n: [4, 8] }, 1)],
      [W_('lies', { n: [2, 3, 4, 5], spans: [2] }, 2), W_('setze', { n: [3, 4, 5], spans: [2] }, 2), W_('setzeq', { n: [4, 5, 6, 8] }, 1)],
      [W_('lies', { n: [4, 5, 6, 8], spans: [2], red: true }, 1), W_('setze', { n: [4, 5, 6, 8], spans: [2] }, 1), W_('setzeq', { n: [4, 5, 6, 8], spans: [1, 2] }, 3)],
    ],
  };
  // „restm“ steht auf Stufe 6 für eine einfache Restaufgabe: Erzeuger = anw mit rest
  GEN.restm = (lv, s) => GEN.anw(lv, Object.assign({ fr: KF, maxW: 80, rest: true }, s));
  B.LV = LV;

  const SKDOC = {
    brsehen: { title: 'Bruch sehen', icon: '🍰', levels: [
      'Hälfte und Viertel am Bild erkennen (Kuchen, Streifen), Bruchname', 'Auch Drittel; Bruchteile an Schokoladentafeln; Namen der Stücke', 'Fünftel und Sechstel; Zähler und Nenner mit den Fachwörtern',
      'Achtel; Brötchen als Menge; „Gleich groß?“: Bruchteile brauchen gleich große Teile', 'Zehntel; „Was sagt der Nenner?“ und „Was sagt der Zähler?“', 'Mehrere Stücke, die sich kürzen ließen (4/8 am Bild); zwei Ganze als unechter Bruch',
      'Bilder mit mehr als einem Ganzen (zum Beispiel 7/4), Nenner bis 10', 'Unechte Brüche bis 19/10 am Bild, Achtel und Zehntel mit allen Stücken'] },
    brfaerben: { title: 'Bruch färben', icon: '🎨', levels: [
      'Hälfte, Viertel und Dreiviertel färben (Teile antippen)', 'Drittel dazu; Tafel mit vier Stücken', 'Fünftel und Sechstel; die Hälfte bei vier Teilen (gleich viel mit anderer Teilung)',
      'Achtel; die Hälfte bei sechs und acht Teilen', 'Zehntel an der Tafel; Drittel und Fünftel bei mehr Stücken; fehlende Stücke ergänzen', 'Brüche gleichwertig färben (zum Beispiel 3/4 an acht Stücken); Bild mit vorgefärbten Stücken',
      'Fünftel und Sechstel an zehn und zwölf Stücken; vorgefärbt und ergänzen', 'Zehn und zwölf Stücke, Brüche wie 3/5 oder 5/6; vorgefärbte Teile ergänzen'] },
    brvergl: { title: 'Brüche vergleichen', icon: '⚖️', levels: [
      'Viertel vergleichen (am Bild), mit der Hälfte vergleichen', 'Gleicher Nenner bis 6 am Bild; mit der Hälfte vergleichen (Drittel, Fünftel)', 'Gleicher Zähler (Stammbrüche) am Bild; drei Brüche ordnen',
      'Gleicher Nenner und gleicher Zähler ohne Bild, drei Brüche ordnen, mit der Hälfte am Bild', 'Zähler größer als 1 bei gleichem Zähler; gleich viel am Bild; vier Brüche ordnen', 'Gleichwertige Brüche am Bild (1/2 = 4/8); mit der Hälfte (auch Gleichstand am Bild)',
      'Alle Nenner bis 10 am Bild vergleichen; mit der Hälfte ohne Bild', 'Brüche größer als 1 vergleichen und ordnen; am Bild gleich viel oder mehr'] },
    brmenge: { title: 'Bruchteile von Größen', icon: '🧁', levels: [
      'Die Hälfte von Größen (1/2 l = 500 ml) und von Mengen mit Bild', '1/2, 1/4, 3/4 mit Größen (1/4 h = 15 min); Bruchteile von Mengen (1/4 von 12)', 'Größen mit Hälfte, Viertel, Dreiviertel; Drittel; erste Sachaufgabe in der Bäckerei',
      'Ein Teil: 1/5, 1/10, 1/8, 1/3 von Zahlen, Größen und Sachaufgaben', 'Mehrere Teile: 3/5, 3/4, 5/8 von Zahlen, Größen und Sachaufgaben', 'Bruchteile von Euro, Kilogramm, Litern, Metern; Rest nach dem Verkauf',
      'Rest nach dem Verkauf; aus dem Bruchteil das Ganze finden (1/5 sind 20 g)', 'Mehrschrittige Sachaufgaben; das Ganze aus mehreren Teilen (3/4 wiegen 450 g)'] },
    brganz: { title: 'Ganze und Teile', icon: '🥧', levels: [
      'Wie viele Halbe, Viertel sind ein Ganzes (am Bild)? Was bleibt übrig?', 'Wie viele Viertel sind zwei Ganze? Rest am Bild (Drittel, Viertel)', 'Wie viele Sechstel sind zwei Ganze? Wie viele Ganze sind 6/3?',
      'Bis drei Ganze, Achtel; wie viele Ganze sind 12/4?', 'Zehntel; Ganze und Teile in Teile umrechnen (2 Ganze und 3 Viertel = 11 Viertel)', 'Unechte Brüche in Ganze und Teile (7/4 = 1 Ganzes und 3 Viertel) am Bild',
      'Auch ohne Bild; Fünftel und Sechstel; Ganze und Teile bis zu drei Ganzen', 'Alle Nenner bis 10, Ganze und Teile in beide Richtungen'] },
    brstrahl: { title: 'Bruchstrahl', icon: '📏', levels: [
      'Bruchstrahl 0 bis 1: Pfeil ablesen und Marke setzen (Halbe und Viertel)', 'Drittel am Strahl', 'Fünftel und Sechstel am Strahl', 'Achtel am Strahl (0 bis 1)',
      'Zehntel, auch Brüche, die sich kürzen ließen (am Strahl)', 'Bruchstrahl von 0 bis 2 (Halbe und Viertel, Brüche über 1)', 'Bruchstrahl 0 bis 2 mit Dritteln, Vierteln und Fünfteln; gleicher Platz, anderer Bruch (1/2 bei Vierteln)',
      'Bruchstrahl 0 bis 2 mit Sechsteln und Achteln; gleichwertige Brüche am Strahl finden'] },
  };
  const SKILLS = Object.keys(SKDOC).map((id) => Object.assign({ id }, SKDOC[id]));
  B.SKILLS = SKILLS;
  SKILLS.forEach((s) => { s.gen = (lv) => B.gen(s.id, lv); s.solve = (t) => B.solve(t); }); // Pflichtfelder wie im Dojo und im Zeppelin
  B.byId = (id) => SKILLS.find((s) => s.id === id);
  B.ids = SKILLS.map((s) => s.id);
  B.GEN = GEN;

  /* ======================= Aufbau einer Aufgabe ======================= */
  const PAYLOAD_KEYS = ['k', 'ui', 'q', 'a', 'tip', 'fields', 'opts', 'items', 'cmp', 'pics', 'line', 'note', 'show', 'asc'];
  function finish(skill, lv, payload) {
    const t = { skill, lv, key: skill };
    const content = {};
    PAYLOAD_KEYS.forEach((k) => { if (payload[k] !== undefined) content[k] = payload[k]; });
    if (content.note === '') delete content.note;
    if (content.pics && !content.pics.length) delete content.pics;
    t.k = content.k;
    t.p = { lv, t: content };
    Object.assign(t, JSON.parse(JSON.stringify(content)));
    return t;
  }
  B.finish = finish;
  /** Aufgabe wieder aufbauen: p ist vollständig (Wiederholung von gestern) */
  B.build = (skill, k, p) => {
    if (!p || !p.t || typeof p.t !== 'object') throw new Error('Parameter fehlen');
    const lv = Math.max(1, Math.min(8, Math.round(p.lv || 1)));
    const t = { skill, lv, key: skill, k };
    Object.assign(t, JSON.parse(JSON.stringify(p.t)));
    t.p = p;
    t.k = k;
    return t;
  };
  function weighted(list) {
    const l = list.filter((e) => e[2] > 0);
    const tot = l.reduce((x, e) => x + e[2], 0);
    let r = Math.random() * tot;
    for (const e of l) { r -= e[2]; if (r <= 0) return e; }
    return l[l.length - 1];
  }
  /** Verrät der Tipp die Antwort? Eine Antwortzahl (ab zwei Stellen oder als Einzelzahl), die nur im Tipp und nicht in der Frage steht; bei Auswahl der Text selbst. */
  function tipLeaks(t) {
    const tip = String(t.tip);
    if (t.ui === 'choice') return tip.indexOf(String(t.a)) >= 0;
    if (t.ui === 'pad' || t.ui === 'paint' || t.ui === 'mark') {
      if (t.ui === 'mark') return false;
      const nums = (tip.replace(/(\d)\.(?=\d{3}\b)/g, '$1').match(/\d+/g) || []);
      const qn = (String(t.q) + ' ' + String(t.note || '')).match(/\d+/g) || [];
      return t.a.some((x) => nums.indexOf(x) >= 0 && qn.indexOf(x) < 0);
    }
    return false;
  }
  B.gen = function (skill, lv) {
    lv = Math.max(1, Math.min(8, Math.round(lv)));
    const list = LV[skill][lv - 1];
    for (let tries = 0; tries < 400; tries++) {
      const [f, spec] = weighted(list);
      let pl = null;
      try { pl = GEN[f](lv, spec); } catch (e) { pl = null; }
      if (!pl) continue;
      const t = finish(skill, lv, pl);
      if (tipLeaks(t)) continue;
      if (B.lint(t).length) continue;
      return t;
    }
    throw new Error('Keine Aufgabe erzeugt: ' + skill + lv);
  };

  /* ======================= Prüfen der Antwort ======================= */
  const sameList = (x, y) => Array.isArray(x) && Array.isArray(y) && x.length === y.length && x.every((v, i) => v === y[i]);
  const stripZ = (s) => String(s).replace(/^0+(?=\d)/, '');
  /** pad → Liste der Eingaben, choice/cmp → Text, sort → Liste, paint → Liste der gefärbten Teile (auch gesperrte), mark → Teilstrich */
  B.check = (t, given) => {
    if (t.ui === 'pad') return Array.isArray(given) && given.length === t.a.length && given.every((x, i) => /^\d+$/.test(String(x)) && stripZ(x) === t.a[i]);
    if (t.ui === 'sort') return sameList(given, t.a);
    if (t.ui === 'paint') {
      if (!Array.isArray(given)) return false;
      const n = SV.count(t.pics[0]);
      const set = new Set(given);
      if (set.size !== given.length || given.some((i) => !Number.isInteger(i) || i < 0 || i >= n)) return false;
      if ((t.pics[0].lock || []).some((i) => !set.has(i))) return false;
      return set.size === Number(t.a[0]);
    }
    if (t.ui === 'mark') return String(given) === t.a[0];
    return given === t.a;
  };

  /* ======================= Unabhängiger Löser (BigInt-Brüche, nur aus Text, Auswahl und Bild-Zeichenkette) ======================= */
  const hasBig = typeof BigInt === 'function';
  const big = (x) => BigInt(x);
  const Z0 = hasBig ? BigInt(0) : 0, Z1 = hasBig ? BigInt(1) : 1; // bewusst ohne BigInt-Schreibweise (Zahl mit n am Ende): ältere Safari-Versionen können sie nicht lesen
  const gcdB = (a, b) => { a = a < Z0 ? -a : a; b = b < Z0 ? -b : b; while (b) { const t = a % b; a = b; b = t; } return a; };
  const rat = (n, d) => { if (d === Z0) throw new Error('Nenner 0'); if (d < Z0) { n = -n; d = -d; } const g = gcdB(n, d) || Z1; return { n: n / g, d: d / g }; };
  const eqR = (x, y) => x.n * y.d === y.n * x.d;
  const cmpR = (x, y) => { const l = x.n * y.d, r = y.n * x.d; return l < r ? -1 : l > r ? 1 : 0; };
  const sameN = (x, y) => x.n === y.n && x.d === y.d;
  /** alle {a/b} im Text */
  function tokens(text) {
    const re = /\{(\d+)\/(\d+)\}/g, out = [];
    let m;
    while ((m = re.exec(String(text)))) out.push({ a: big(m[1]), b: big(m[2]), r: rat(big(m[1]), big(m[2])) });
    return out;
  }
  const noTok = (text) => String(text).replace(/\{\d+\/\d+\}/g, ' ');
  /** Zahlen im Text (ohne Brüche) */
  const numsOf = (text) => (noTok(text).match(/\d+/g) || []).map(big);
  const ONLY = (arr, what) => { if (arr.length !== 1) throw new Error(what + ': ' + arr.length + ' Treffer'); return arr[0]; };

  /* ---- Bilder aus der Zeichenkette lesen ---- */
  function readPic(svg) {
    const parts = [];
    const re = /<(path|rect|ellipse)\b([^>]*?)\/>/g;
    let m;
    while ((m = re.exec(svg))) {
      const attrs = m[2];
      const cl = /class="bf-part (on|off)( lock)?"/.exec(attrs);
      if (!cl) continue;
      const num = (name) => { const mm = new RegExp('\\b' + name + '="(-?[\\d.]+)"').exec(attrs); return mm ? Number(mm[1]) : NaN; };
      const part = { i: Number(/data-part="(\d+)"/.exec(attrs)[1]), on: cl[1] === 'on', lock: !!cl[2] };
      if (m[1] === 'path') {
        const d = /d="M([\d.]+) ([\d.]+) L([-\d.]+) ([-\d.]+) A([\d.]+) ([\d.]+) 0 (\d) 1 ([-\d.]+) ([-\d.]+) Z"/.exec(attrs);
        if (!d) throw new Error('Sektor nicht lesbar');
        const cx = Number(d[1]), cy = Number(d[2]);
        const a0 = Math.atan2(Number(d[4]) - cy, Number(d[3]) - cx), a1 = Math.atan2(Number(d[9]) - cy, Number(d[8]) - cx);
        let sw = a1 - a0; while (sw <= 1e-9) sw += 2 * Math.PI;
        part.area = sw / (2 * Math.PI); // Anteil an der ganzen Scheibe
      } else if (m[1] === 'rect') part.area = num('width') * num('height');
      else part.area = Math.PI * num('rx') * num('ry');
      parts.push(part);
    }
    parts.sort((x, y) => x.i - y.i);
    const total = parts.reduce((x, p) => x + p.area, 0);
    const equal = parts.length > 0 && parts.every((p) => Math.abs(p.area - total / parts.length) <= 0.002 * total / parts.length + 1e-9);
    return { parts, total, equal, n: parts.length, on: parts.filter((p) => p.on).length, share: parts.filter((p) => p.on).reduce((x, p) => x + p.area, 0) / total };
  }
  const picsOf = (t) => (t.pics || []).map((p) => readPic(SV.render(p)));
  const needEqual = (ps) => { ps.forEach((p) => { if (!p.equal) throw new Error('Teile nicht gleich groß'); }); };

  /* ---- Namen und Einheiten: eigene, getrennt geschriebene Tabellen ---- */
  const PLURX = { Hälfte: 2 };
  const BRNAME = { 'die Hälfte': 2, 'ein Drittel': 3, 'ein Viertel': 4, 'ein Fünftel': 5, 'ein Sechstel': 6, 'ein Achtel': 8, 'ein Zehntel': 10 };
  const PLUR = { Hälften: 2, Drittel: 3, Viertel: 4, Fünftel: 5, Sechstel: 6, Achtel: 8, Zehntel: 10 };
  const UNIT = { l: ['ml', 1000], kg: ['g', 1000], m: ['cm', 100], km: ['m', 1000], h: ['min', 60], '€': ['ct', 100], min: ['s', 60] };
  const SOLVE = {};
  SOLVE.name = (t) => {
    const ps = picsOf(t); needEqual(ps);
    const per = ps[0].n;
    if (ps.some((p) => p.n !== per)) throw new Error('verschiedene Teilung');
    const v = rat(big(ps.reduce((x, p) => x + p.on, 0)), big(per));
    return ONLY(t.opts.filter((o) => { const q = tokens(o); return q.length === 1 && eqR(q[0].r, v); }), 'Auswahl');
  };
  SOLVE.nameimp = SOLVE.name;
  SOLVE.wort = (t) => {
    const m = /in (\d+) gleich große Stücke geteilt/.exec(t.q);
    if (!m) throw new Error('Teilung nicht lesbar');
    const n = Number(m[1]);
    const ps = picsOf(t); needEqual(ps);
    if (ps.length !== 1 || ps[0].n !== n) throw new Error('Bild passt nicht zur Zahl der Teile');
    const hit = Object.keys(BRNAME).filter((w) => BRNAME[w] === n);
    return ONLY(t.opts.filter((o) => o === hit[0]), 'Name');
  };
  SOLVE.tw = (t) => {
    const up = /über dem Bruchstrich/.test(t.q), down = /unter dem Bruchstrich/.test(t.q);
    if (up === down) throw new Error('Lage nicht eindeutig');
    return ONLY(t.opts.filter((o) => o === (up ? 'der Zähler' : 'der Nenner')), 'Wort');
  };
  SOLVE.tz = (t) => {
    const tk = ONLY(tokens(t.q), 'Bruch');
    const wantN = /Nenner/.test(t.q), wantZ = /Zähler/.test(t.q);
    if (wantN === wantZ) throw new Error('Frage nicht eindeutig');
    const v = String(wantN ? tk.b : tk.a);
    return ONLY(t.opts.filter((o) => o === v), 'Zahl');
  };
  SOLVE.ts = (t) => {
    const tk = ONLY(tokens(t.q), 'Bruch');
    const wantN = /Was sagt der Nenner/.test(t.q), wantZ = /Was sagt der Zähler/.test(t.q);
    if (wantN === wantZ) throw new Error('Frage nicht eindeutig');
    const want = wantN ? `Das Ganze ist in ${tk.b} gleich große Teile geteilt.` : tk.a === Z1 ? '1 Teil ist gemeint.' : `${tk.a} dieser Teile sind gemeint.`;
    return ONLY(t.opts.filter((o) => o === want), 'Satz');
  };
  SOLVE.gleich = (t) => {
    const tk = ONLY(tokens(t.q), 'Bruch');
    const ps = picsOf(t);
    if (ps.length !== 1) throw new Error('ein Bild erwartet');
    const want = Number(tk.a) / Number(tk.b);
    const diff = Math.abs(ps[0].share - want);
    if (diff > 0.002 && diff < 0.05) throw new Error('Bild zu nah am Bruch: nicht entscheidbar');
    return diff <= 0.002 ? 'Ja' : 'Nein';
  };
  SOLVE.faerb = (t) => {
    const tk = ONLY(tokens(t.q), 'Bruch');
    const ps = picsOf(t); needEqual(ps);
    if (ps.length !== 1) throw new Error('ein Bild erwartet');
    const n = big(ps[0].n);
    const num = n * tk.a;
    if (num % tk.b !== Z0) throw new Error('Teile gehen nicht auf');
    const c = num / tk.b;
    if (big(ps[0].parts.filter((p) => p.lock).length) >= c && ps[0].parts.some((p) => p.lock)) throw new Error('schon zu viele gefärbt');
    return [String(c)];
  };
  const SIGN = (c) => (c < 0 ? '<' : c > 0 ? '>' : '=');
  SOLVE.cmp = (t) => {
    const tk = tokens(t.cmp.join(' '));
    if (tk.length !== 2) throw new Error('zwei Brüche erwartet');
    const ps = picsOf(t);
    if (ps.length) { // das Bild muss zeigen, was im Text steht
      needEqual(ps);
      if (ps.length !== 2) throw new Error('zwei Bilder erwartet');
      ps.forEach((p, i) => { if (!sameN(rat(big(p.on), big(p.n)), tk[i].r)) throw new Error('Bild zeigt einen anderen Bruch'); });
    }
    return SIGN(cmpR(tk[0].r, tk[1].r));
  };
  ['cn', 'cz', 'chalf', 'cg'].forEach((k) => { SOLVE[k] = SOLVE.cmp; });
  SOLVE.ord = (t) => {
    const asc = /kleinsten/.test(t.q), desc = /größten/.test(t.q);
    if (asc === desc) throw new Error('Richtung nicht eindeutig');
    const rs = t.items.map((x) => ONLY(tokens(x), 'Bruch'));
    for (let i = 0; i < rs.length; i++) for (let j = i + 1; j < rs.length; j++) if (eqR(rs[i].r, rs[j].r)) throw new Error('zwei gleich große Brüche');
    const order = rs.map((x, i) => i).sort((i, j) => (asc ? 1 : -1) * cmpR(rs[i].r, rs[j].r));
    return order.map((i) => t.items[i]);
  };
  SOLVE.gr = (t) => {
    const m = /^Wandle um: \{(\d+)\/(\d+)\} (l|kg|km|m|h|€|min) = \? (ml|min|cm|ct|g|s|m)$/.exec(t.q);
    if (!m) throw new Error('Umwandlung nicht lesbar');
    const [small, f] = UNIT[m[3]];
    if (small !== m[4]) throw new Error('Einheit passt nicht');
    const top = big(f) * big(m[1]);
    if (top % big(m[2]) !== Z0) throw new Error('nicht ganzzahlig');
    return [String(top / big(m[2]))];
  };
  SOLVE.an = (t) => {
    const m = /^Berechne: \{(\d+)\/(\d+)\} von (\d+)(?: [^=]+)? = \?/.exec(t.q);
    if (!m) throw new Error('Rechnung nicht lesbar');
    const top = big(m[1]) * big(m[3]);
    if (top % big(m[2]) !== Z0) throw new Error('nicht ganzzahlig');
    if (t.pics && t.pics.length) { const ps = picsOf(t); if (ps[0].n !== Number(m[3])) throw new Error('Bild zeigt nicht die Menge'); }
    return [String(top / big(m[2]))];
  };
  /** Sachaufgabe: Ganzes (erste Zahl), Bruch; „übrig“ oder „noch bezahlt“ = Rest */
  SOLVE.anw = (t) => {
    const tk = ONLY(tokens(t.q), 'Bruch');
    const W = numsOf(t.q)[0];
    const top = W * tk.a;
    if (top % tk.b !== Z0) throw new Error('nicht ganzzahlig');
    const part = top / tk.b;
    const rest = /übrig|noch bezahlt werden/.test(t.q);
    if (rest && /Wie viel(e)? .* sind das|Wie viel Euro zahlt sie/.test(t.q)) throw new Error('Frage nicht eindeutig');
    return [String(rest ? W - part : part)];
  };
  SOLVE.restm = SOLVE.anw;
  SOLVE.gesamt = (t) => {
    const tk = ONLY(tokens(t.q), 'Bruch');
    const X = numsOf(t.q)[0];
    const top = X * tk.b;
    if (top % tk.a !== Z0) throw new Error('nicht ganzzahlig');
    return [String(top / tk.a)];
  };
  SOLVE.gzv = (t) => {
    const m = /^Wie viele (Hälften|Drittel|Viertel|Fünftel|Sechstel|Achtel|Zehntel) sind (\d+) Ganze[s]?\?/.exec(t.q);
    if (!m) throw new Error('Frage nicht lesbar');
    return [String(big(PLUR[m[1]]) * big(m[2]))];
  };
  SOLVE.gganz = (t) => {
    const tk = ONLY(tokens(t.q), 'Bruch');
    if (tk.a % tk.b !== Z0) throw new Error('nicht ganzzahlig');
    return [String(tk.a / tk.b)];
  };
  SOLVE.gmix = (t) => {
    const tk = ONLY(tokens(t.q), 'Bruch');
    if (tk.a % tk.b === Z0) throw new Error('kein Rest');
    const ans = [String(tk.a / tk.b), String(tk.a % tk.b)];
    if (t.pics && t.pics.length) { // das Bild muss zeigen, was im Text steht
      const ps = picsOf(t); needEqual(ps);
      const sum = ps.reduce((x, p) => x + p.on, 0);
      if (ps.some((p) => p.n !== ps[0].n) || big(sum) !== tk.a || big(ps[0].n) !== tk.b) throw new Error('Bild zeigt einen anderen Bruch');
    }
    return ans;
  };
  SOLVE.gback = (t) => {
    const m = /^(\d+) Ganze[s]? und (\d+) (Hälften|Hälfte|Drittel|Viertel|Fünftel|Sechstel|Achtel|Zehntel) sind wie viele/.exec(t.q);
    if (!m) throw new Error('Frage nicht lesbar');
    const n = big(PLUR[m[3]] || PLURX[m[3]]);
    if (big(m[2]) >= n) throw new Error('Rest zu groß');
    if (t.pics && t.pics.length) {
      const ps = picsOf(t); needEqual(ps);
      if (big(ps.reduce((x, p) => x + p.on, 0)) !== big(m[1]) * n + big(m[2])) throw new Error('Bild zeigt andere Teile');
    }
    return [String(big(m[1]) * n + big(m[2]))];
  };
  SOLVE.rg = (t) => {
    let v;
    const tk = tokens(t.q);
    if (t.pics && t.pics.length) {
      const ps = picsOf(t); needEqual(ps);
      v = rat(big(ps[0].n - ps[0].on), big(ps[0].n));
    } else {
      const x = ONLY(tk, 'Bruch');
      v = rat(x.b - x.a, x.b);
    }
    return ONLY(t.opts.filter((o) => { const q = tokens(o); return q.length === 1 && eqR(q[0].r, v); }), 'Auswahl');
  };
  /** Bruchstrahl: Teilstriche und Beschriftungen aus der Zeichenkette zählen */
  function readLine(line) {
    const svg = SV.renderLine(line);
    const ticks = (svg.match(/class="bf-tick[^"]*"/g) || []).length;
    const labs = (svg.match(/class="bf-lab"/g) || []).length;
    const ar = /class="bf-arrow" data-i="(\d+)"/.exec(svg);
    const N = ticks - 1, span = labs - 1;
    if (N < 1 || span < 1 || N % span !== 0) throw new Error('Strahl nicht lesbar');
    return { N: big(N), span: big(span), n: big(N / span), arrow: ar ? big(ar[1]) : null };
  }
  SOLVE.lies = (t) => {
    const L = readLine(t.line);
    if (L.arrow === null) throw new Error('kein Pfeil');
    const v = rat(L.arrow, L.n);
    return ONLY(t.opts.filter((o) => { const q = tokens(o); return q.length === 1 && eqR(q[0].r, v); }), 'Auswahl');
  };
  SOLVE.setze = (t) => {
    const tk = ONLY(tokens(t.q), 'Bruch');
    const L = readLine(t.line);
    const idx = tk.r.n * L.n; // Teilstrich = Wert · n
    if (idx % tk.r.d !== Z0) throw new Error('liegt nicht auf einem Teilstrich');
    const i = idx / tk.r.d;
    if (i < Z1 || i >= L.N) throw new Error('außerhalb');
    return [String(i)];
  };
  /** Löst eine Aufgabe unabhängig vom Erzeuger (wie t.a; null, wenn BigInt fehlt) */
  B.solve = (t) => {
    if (!hasBig) return null;
    const f = SOLVE[t.k];
    if (!f) throw new Error('kein Löser für ' + t.k);
    return f(t);
  };
  B.rat = { rat, eqR, cmpR, tokens, readPic, readLine, BRNAME, PLUR };

  /* ======================= Schwierigkeitsmaß (nur Tests), aus dem sichtbaren Inhalt berechnet ======================= */
  const KBASE = { name: 1.0, nameimp: 2.4, wort: 0.8, tw: 0.8, tz: 1.1, ts: 1.8, gleich: 2.0, faerb: 1.0, cn: 1.0, cz: 1.5, chalf: 1.5, cg: 2.0, ord: 1.8, gr: 1.2, an: 1.4, anw: 2.2, restm: 2.8, gesamt: 3.2,
    gzv: 1.0, gganz: 1.8, gmix: 2.6, gback: 2.2, rg: 1.6, lies: 1.2, setze: 1.5, setzeq: 2.4 };
  const DEN = { 2: 0, 3: 0.7, 4: 0.3, 5: 1.1, 6: 1.3, 8: 1.4, 10: 1.8, 12: 1.9 };
  B.metric = (t) => {
    let x = KBASE[t.k] !== undefined ? KBASE[t.k] : 2;
    const text = [t.q, (t.opts || []).join(' '), (t.items || []).join(' '), (t.cmp || []).join(' ')].join(' ');
    const tk = []; const re = /\{(\d+)\/(\d+)\}/g; let m;
    while ((m = re.exec(text))) tk.push([Number(m[1]), Number(m[2])]);
    const dens = tk.map((f) => f[1]).concat((t.pics || []).map((p) => SV.count(p))).concat(t.line ? [t.line.n] : []);
    const maxDen = dens.length ? Math.max(...dens) : 0;
    x += 1.0 * (DEN[maxDen] !== undefined ? DEN[maxDen] : maxDen / 6);
    if (t.line && t.line.span === 2) x += 0.8;
    if (t.k === 'ord') x += 0.35 * ((t.items || []).length - 3);
    const nums = (noTok(text).match(/\d+/g) || []).map(Number);
    if (['an', 'anw', 'restm', 'gesamt'].indexOf(t.k) >= 0) {
      x += 0.5 * Math.max(0, Math.max(0, ...nums) >= 100 ? 2 : Math.max(0, ...nums) >= 50 ? 1.5 : Math.max(0, ...nums) >= 20 ? 1 : 0);
      x += 0.4 * tk.filter((f) => f[0] > 1).length;
      x += 0.5 * tk.filter((f) => f[1] === 3).length * 0;
      if (t.pics && t.pics.length) x -= 0.5;
    }
    if (['name', 'faerb', 'rg', 'gleich'].indexOf(t.k) >= 0) {
      const pic = t.pics && t.pics[0];
      if (pic && pic.s === 'tafel') x += 0.2;
      if (pic && pic.s === 'menge') x += 0.3;
      if (t.k === 'name' && tk.length) x += 0.25 * tk.filter((f) => f[0] > 1).length;
      if (t.k === 'name' && pic && SV.count(pic) > 0) { const k = pic.on.length, n = SV.count(pic); if (gcd(k, n) > 1) x += 0.6; }
      if (t.k === 'faerb') { const tkk = tk[0]; if (tkk && tkk[0] > 1) x += 0.3; if (pic && pic.lock && pic.lock.length) x += 0.5; const nn = SV.count(pic); if (tkk && nn !== tkk[1]) x += 0.9; }
    }
    if (['cn', 'cz', 'chalf', 'cg'].indexOf(t.k) >= 0) {
      if (!t.pics || !t.pics.length) x += 0.5;
      if (t.k === 'cz' && tk.some((f) => f[0] > 1)) x += 0.5;
      if (tk.some((f) => f[0] > f[1])) x += 0.6;
      if (t.k === 'chalf' && t.a === '=') x += 0.5;
      if (t.k === 'cg' && t.a === '=') x += 0.3;
    }
    if (t.ui === 'pad' && t.fields && t.fields.length === 2) x += 0.4;
    if (t.k === 'gzv' || t.k === 'gganz' || t.k === 'gback' || t.k === 'gmix') { x += 0.15 * Math.max(0, ...nums); if (t.pics && t.pics.length) x -= 0.3; }
    if (t.k === 'gr') { const f = tk[0]; if (f) { x += 0.3 * (f[0] > 1 ? 1 : 0) + (([2, 4].indexOf(f[1]) < 0) ? 0.5 : 0); } }
    return x;
  };
  B.sample = (id, lv, n) => Array.from({ length: n }, () => B.gen(id, lv));

  /* ======================= Prüfungen für Erzeuger-Ergebnisse (Lint, Tests) ======================= */
  const BADTEXT = /undefined|NaN|null|\[object|Infinity/;
  B.lint = function (t) {
    const bad = [];
    if (!t || typeof t !== 'object') return ['keine Aufgabe'];
    if (typeof t.skill !== 'string' || !t.skill) bad.push('skill fehlt');
    if (!Number.isInteger(t.lv) || t.lv < 1 || t.lv > K.MAX_LEVEL) bad.push('lv ' + t.lv);
    if (typeof t.k !== 'string' || !t.k) bad.push('k fehlt');
    if (!t.p || typeof t.p !== 'object' || !t.p.t) bad.push('p fehlt');
    if (['pad', 'choice', 'cmp', 'sort', 'paint', 'mark'].indexOf(t.ui) < 0) bad.push('ui ' + t.ui);
    if (typeof t.q !== 'string' || t.q.length < 8 || t.q.length > 300) bad.push('q Länge ' + (t.q && t.q.length));
    const all = JSON.stringify([t.q, t.tip, t.opts, t.items, t.cmp, t.note, t.show, t.a].filter((x) => x !== undefined));
    if (BADTEXT.test(all)) bad.push('Text enthält undefined/NaN/null');
    if (/ {2}/.test(t.q) || /\s$/.test(t.q) || /^\s/.test(t.q)) bad.push('q Leerraum');
    if (typeof t.tip !== 'string' || t.tip.length < 25 || t.tip.length > 330) bad.push('tip Länge ' + (t.tip && t.tip.length));
    // Bruch-Zeichen: nur wohlgeformte {a/b}, Nenner 2 bis 12, nirgends ein loses „/“ oder Klammer
    [t.q, t.tip, t.note, t.show, t.a, t.opts, t.items, t.cmp].filter((x) => x !== undefined).forEach((x) => {
      const s = JSON.stringify(x);
      const stripped = s.replace(/\{\d+\/\d+\}/g, '');
      if (/[{}]/.test(stripped)) bad.push('lose Klammer: ' + s.slice(0, 50));
      (s.match(/\{(\d+)\/(\d+)\}/g) || []).forEach((f) => { const [a, b] = f.slice(1, -1).split('/').map(Number); if (b < 2 || b > 12 || a < 1 || a > 40) bad.push('Bruch außerhalb: ' + f); });
    });
    if (/\d\/\d/.test(String(t.q).replace(/\{\d+\/\d+\}/g, ''))) bad.push('Bruch ohne Auszeichnung im Text');
    (t.pics || []).forEach((p, i) => {
      const n = SV.count(p);
      if (!(n >= 2 && n <= 24)) bad.push('Bild ' + i + ' Teile ' + n);
      if ((p.on || []).some((x) => !Number.isInteger(x) || x < 0 || x >= n) || new Set(p.on).size !== (p.on || []).length) bad.push('Bild ' + i + ' on');
      if ((p.lock || []).some((x) => (p.on || []).indexOf(x) >= 0)) bad.push('Bild ' + i + ' lock und on');
    });
    if (t.ui === 'pad') {
      if (!Array.isArray(t.a) || !t.a.length || t.a.length > 2 || t.a.some((x) => !/^(0|[1-9]\d{0,3})$/.test(x))) bad.push('a ' + JSON.stringify(t.a));
      if (!Array.isArray(t.fields) || t.fields.length !== (t.a && t.a.length)) bad.push('fields');
      if (typeof t.show !== 'string' || !t.show) bad.push('show');
      if (t.fields && t.fields.length === 2 && !t.note) bad.push('Hinweis zu zwei Feldern fehlt');
      if (tipLeaks(t)) bad.push('Tipp verrät die Antwort');
    } else if (t.ui === 'choice') {
      if (!Array.isArray(t.opts) || t.opts.length < 2 || t.opts.length > 4 || new Set(t.opts).size !== t.opts.length) bad.push('opts');
      else if (t.opts.indexOf(t.a) < 0) bad.push('a nicht in opts');
      if (tipLeaks(t)) bad.push('Tipp verrät die Antwort');
    } else if (t.ui === 'cmp') {
      if (['<', '>', '='].indexOf(t.a) < 0) bad.push('a ' + t.a);
      if (!Array.isArray(t.cmp) || t.cmp.length !== 2 || !t.cmp[0] || !t.cmp[1] || t.cmp[0] === t.cmp[1]) bad.push('cmp');
      if (t.pics && t.pics.length && t.pics.length !== 2) bad.push('zwei Bilder bei cmp');
    } else if (t.ui === 'sort') {
      if (!Array.isArray(t.items) || t.items.length < 3 || t.items.length > 4 || new Set(t.items).size !== t.items.length) bad.push('items');
      if (!Array.isArray(t.a) || t.a.length !== (t.items && t.items.length) || t.a.some((x) => t.items.indexOf(x) < 0)) bad.push('a');
    } else if (t.ui === 'paint') {
      if (!t.pics || t.pics.length !== 1 || !Array.isArray(t.a) || t.a.length !== 1 || !/^\d+$/.test(t.a[0])) bad.push('paint');
      else if (Number(t.a[0]) < 1 || Number(t.a[0]) >= SV.count(t.pics[0])) bad.push('paint a');
      if (tipLeaks(t)) bad.push('Tipp verrät die Antwort');
    } else if (t.ui === 'mark') {
      if (!t.line || !Array.isArray(t.a) || t.a.length !== 1 || !/^\d+$/.test(t.a[0])) bad.push('mark');
      else if (Number(t.a[0]) < 1 || Number(t.a[0]) >= t.line.span * t.line.n) bad.push('mark a');
    }
    return bad;
  };
  /** Gesamtprüfung einer Aufgabe: Lint, unabhängiger Löser stimmt, Wiederaufbau gleich, richtige Antwort wird angenommen → Fehlerliste */
  B.verify = (t) => {
    const bad = B.lint(t);
    if (bad.length) return bad;
    try {
      const sol = B.solve(t);
      if (sol !== null && JSON.stringify(sol) !== JSON.stringify(t.a)) bad.push(`Löser ${JSON.stringify(sol)} ≠ ${JSON.stringify(t.a)}`);
    } catch (e) { bad.push('Löser: ' + e.message); }
    const b = B.build(t.skill, t.k, t.p);
    if (b.q !== t.q || JSON.stringify(b.a) !== JSON.stringify(t.a)) bad.push('Wiederaufbau weicht ab');
    const right = t.ui === 'paint' ? (t.pics[0].lock || []).concat(Array.from({ length: SV.count(t.pics[0]) }, (_, i) => i).filter((i) => (t.pics[0].lock || []).indexOf(i) < 0).slice(0, Number(t.a[0]) - (t.pics[0].lock || []).length))
      : t.ui === 'mark' ? Number(t.a[0]) : t.a;
    if (!B.check(t, right)) bad.push('richtige Antwort wird nicht angenommen');
    return bad;
  };
})();
