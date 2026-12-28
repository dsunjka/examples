/* ==========================================================================
   Größen-Markt 5 – Station M5.5 (Mathematik Klasse 5, LehrplanPLUS Gymnasium 5.4.1; Plan docs/gymnasium/KONZEPT.md 4.1).
   Erzeuger auf dem Stationsrahmen (_rahmen.js); Zeichnungen und Tabelle: m5-groessen-ui.js (vorher laden).
   Unabhängiger Löser und Eigenschaftstests: tests/lib/m5-groessen-loeser.js, tests/lib/m5-groessen-props.js (nicht Teil der App).

   Sieben Fertigkeiten, je acht Stufen: Längen, Massen, Zeit, Geld, Schätzen, Dreisatz, Maßstab.
   Stufen 1–2 eine Umrechnung (Bild oder Auswahl), 3–5 gemischte Einheiten, 6–8 Dreisatz, Maßstab und Sachaufgaben.

   Grenzen (mathe.md 5.4.1): mal und geteilt geht immer kommafrei (Kommazahlen erst in die kleinere Einheit umwandeln), keine Kommazahlen
   bei der Zeit, nur sinnvolle gemischte Angaben (benachbarte Einheiten). Alle Größen werden als ganze Zahl der kleinsten Einheit gerechnet
   (mm, mg, s, ct) – nie mit Gleitkomma.

   Jede Aufgabe trägt in gm die Daten für die Erklärung: traps = typische falsche Werte mit ihrer Erklärung.
   ========================================================================== */
(function () {
  'use strict';
  const LT = window.LT;
  const G = LT.gym;
  const Z = G.zahl;
  const M = G.gm5;

  /* ======================= Einheiten und Schreibweise ======================= */
  const RT = '\u00a0:\u00a0'; // Verhältnis 1 : 100 – geschützte Leerzeichen (wird nicht als „geteilt durch“ vorgelesen, bricht nicht um)
  const fac = (u) => Z.unit(u).f;
  const kindOf = (u) => Z.unit(u).kind;
  const num = (n) => Z.fmt(n);
  /** Wert (kleinste Einheit) in der Einheit u als Text mit Komma; Euro immer mit zwei Stellen */
  function dec(base, u) {
    let s = Z.dec(Z.q(base, fac(u)));
    if (u === '€' && s.includes(',')) { const [a, b] = s.split(','); s = a + ',' + b.padEnd(2, '0'); }
    return s;
  }
  const uw = (u, base) => (u === 'Tage' && base === fac('Tage') ? 'Tag' : u);
  const qs = (base, u) => dec(base, u) + ' ' + uw(u, base);
  /** gemischt: 3 m 25 cm (Teile mit 0 entfallen) */
  function mix(base, hi, lo) {
    const h = Math.floor(base / fac(hi)), l = (base - h * fac(hi)) / fac(lo);
    const out = [];
    if (h) out.push(num(h) + ' ' + uw(hi, h * fac(hi)));
    if (l) out.push(num(l) + ' ' + uw(lo, l * fac(lo)));
    return out.join(' ') || '0 ' + lo;
  }
  /** Lösung für das Eingabefeld: ganze Zahl oder Text mit Komma */
  const aval = (base, u) => (base % fac(u) === 0 ? base / fac(u) : dec(base, u).replace(/\./g, ''));

  const NAME = { laenge: 'Längen', masse: 'Massen', zeit: 'Zeiten', geld: 'Geldbeträge' };
  const ART = { laenge: 'eine Länge', masse: 'eine Masse (ein Gewicht)', zeit: 'eine Zeit', geld: 'ein Geldbetrag' };
  const FACT = {
    laenge: 'Merke: 1 km = 1.000 m, 1 m = 10 dm = 100 cm, 1 cm = 10 mm.',
    masse: 'Merke: 1 t = 1.000 kg, 1 kg = 1.000 g, 1 g = 1.000 mg.',
    zeit: 'Merke: 1 Tag = 24 h, 1 h = 60 min, 1 min = 60 s.',
    geld: 'Merke: 1 € = 100 ct.',
  };
  const UNITS = { laenge: ['mm', 'cm', 'dm', 'm', 'km'], masse: ['mg', 'g', 'kg', 't'], zeit: ['s', 'min', 'h'], geld: ['ct', '€'] };

  /** Fürs Vorlesen: Einheiten als Wörter, Verhältnis „1 zu 100“, Uhrzeit „8 Uhr 35“. */
  const SAY = { '€': 'Euro', ct: 'Cent', km: 'Kilometer', m: 'Meter', dm: 'Dezimeter', cm: 'Zentimeter', mm: 'Millimeter', t: 'Tonnen', kg: 'Kilogramm', g: 'Gramm', mg: 'Milligramm', h: 'Stunden', min: 'Minuten', s: 'Sekunden', l: 'Liter' };
  const ONE = { t: 'Tonne', h: 'Stunde', min: 'Minute', s: 'Sekunde' };
  const IN = { '€': 'Euro', ct: 'Cent', km: 'Kilometern', m: 'Metern', dm: 'Dezimetern', cm: 'Zentimetern', mm: 'Millimetern', t: 'Tonnen', kg: 'Kilogramm', g: 'Gramm', mg: 'Milligramm', h: 'Stunden', min: 'Minuten', s: 'Sekunden' };
  const U_END = '(km|mm|cm|dm|mg|kg|ct|€|min|m|g|t|h|s|l)(?![A-Za-zÄÖÜäöüß])';
  const speak = (s) => String(s)
    .replace(/(\d)\u00a0:\u00a0(\d|\?)/g, '$1 zu $2')
    .replace(/(\d{1,2}):(\d{2}) Uhr/g, (x, h, mi) => h + ' Uhr ' + (mi === '00' ? '' : Number(mi)))
    .replace(new RegExp('(\\d[\\d.,]*)[ \\u00a0]' + U_END, 'g'), (x, n, u) => n + ' ' + (n === '1' && ONE[u] ? ONE[u] : SAY[u]))
    .replace(new RegExp('\\?[ \\u00a0]' + U_END, 'g'), (x, u) => 'wie viel ' + SAY[u])
    .replace(new RegExp('\\bin ' + U_END, 'g'), (x, u) => 'in ' + IN[u])
    .replace(/ : /g, ' geteilt durch ').replace(/ \+ /g, ' plus ').replace(/= \?/g, 'gleich wie viel').replace(/ = /g, ' gleich ');

  /* ======================= Erklärungen ======================= */
  /** Typische falsche Werte (in der kleinsten Einheit): nur echte, ganze, vom richtigen Wert verschiedene, keine doppelt. */
  function traps(v, list) {
    const out = [];
    list.forEach(([x, text]) => { if (Number.isSafeInteger(x) && x >= 0 && x !== v && !out.some((o) => o[0] === x)) out.push([x, text]); });
    return out;
  }
  /** Ist der Wert um eine Zehnerpotenz daneben? → Satz dazu */
  function scaled(x, want, fact) {
    if (Z.sign(want) === 0) return null;
    for (let i = 1, k = 10; i <= 6; i++, k *= 10) {
      if (Z.eq(x, Z.mul(want, k))) return `Dein Ergebnis ist ${num(k)}-mal so groß wie richtig. ${fact}`;
      if (Z.eq(Z.mul(x, k), want)) return `Dein Ergebnis ist ${num(k)}-mal zu klein. ${fact}`;
    }
    return null;
  }
  const byTrap = (list, x) => { const hit = list.find(([v]) => Z.eq(x, v)); return hit ? hit[1] : null; };
  const offBy = (x, want, step) => (Z.cmp(x, want) > 0 ? 'Dein Ergebnis ist zu groß. ' : 'Dein Ergebnis ist zu klein. ') + step;

  /** Erklärung bei EINEM Feld. gm: { kind: Größenart oder 'zahl', v, traps, step, fact } */
  const explainOne = (t) => (given) => {
    const g = t.gm, p = Z.parse(given);
    if (!p.ok) return null;
    let x = p.q;
    if (g.kind !== 'zahl') {
      const name = p.unit || t.unit;
      const u = name && Z.unit(name);
      if (!u || u.kind !== g.kind) return `„${name}“ passt hier nicht: Gefragt ist ${ART[g.kind]}. Wähle eine Einheit für ${NAME[g.kind]}.`;
      x = Z.mul(p.q, u.f);
    }
    if (Z.eq(x, g.v)) return null;
    return byTrap(g.traps, x) || scaled(x, g.v, g.fact || FACT[g.kind] || 'Prüfe die Nullen.') || offBy(x, g.v, g.step);
  };

  /** Erklärung bei mehreren Feldern. gm: { weights (Wert jedes Feldes), limits (Obergrenze je Feld oder 0), labels, v, traps, step } */
  const explainMany = (t) => (given) => {
    const g = t.gm, list = [].concat(given).map((s) => Z.parse(s));
    if (list.some((p) => !p.ok)) return null;
    const total = list.reduce((s, p, i) => Z.add(s, Z.mul(p.q, g.weights[i])), Z.q(0));
    if (Z.eq(total, g.v)) {
      const i = g.limits.findIndex((lim, j) => lim && Z.cmp(list[j].q, lim) >= 0);
      if (i > 0) return `Zusammen ist das richtig viel, aber bei „${g.labels[i]}“ steht ${num(list[i].q)}: Ab ${num(g.limits[i])} wird daraus 1 mehr bei „${g.labels[i - 1]}“.`;
      return `Der Gesamtwert stimmt, aber die Aufteilung nicht. Trage bei „${g.labels[0]}“ so viel wie möglich ein.`;
    }
    const hit = byTrap(g.traps, total);
    if (hit) return hit;
    const wrong = list.map((p, i) => (Z.eq(p.q, t.fields[i].a) ? -1 : i)).filter((i) => i >= 0);
    return (wrong.length === 1 ? `Bei „${g.labels[wrong[0]]}“ stimmt die Zahl noch nicht. ` : '') + offBy(total, g.v, g.step);
  };

  /* ======================= Bausteine für Aufgaben ======================= */
  const finish = (t) => { t.say = speak(t.q); return t; };

  /** Antwort als Größe: unit = Einheit von a; units = wählbar (sonst feste Einheit hinter dem Feld). */
  function measure(o) {
    const kind = kindOf(o.unit);
    const t = {
      type: 'input', k: o.k, q: o.q, a: aval(o.base, o.unit), unit: o.unit, form: kind === 'zeit' ? 'int' : 'any',
      keys: kind === 'zeit' ? [] : ['comma'], tip: o.tip, sol: o.sol,
      gm: { kind, v: o.base, traps: traps(o.base, o.traps || []), step: o.step || o.tip, fact: FACT[kind] },
    };
    if (o.sel) t.units = o.units || UNITS[kind];
    if (o.pic) t.pic = o.pic;
    t.explain = explainOne(t);
    return finish(t);
  }
  /** Antwort als reine Zahl (Anzahl, Maßstabszahl) */
  function count(o) {
    const t = { type: 'input', k: o.k, q: o.q, a: o.n, form: 'int', keys: [], tip: o.tip, sol: o.sol, gm: { kind: 'zahl', v: o.n, traps: traps(o.n, o.traps || []), step: o.step || o.tip, fact: o.fact || 'Prüfe die Nullen und ob beide Angaben dieselbe Einheit haben.' } };
    if (o.pic) t.pic = o.pic;
    t.explain = explainOne(t);
    return finish(t);
  }
  /** Zwei Felder für eine gemischte Angabe: hi und lo */
  function split(o) {
    const h = Math.floor(o.base / fac(o.hi)), l = (o.base - h * fac(o.hi)) / fac(o.lo);
    const label = { km: 'Kilometer', m: 'Meter', dm: 'Dezimeter', cm: 'Zentimeter', mm: 'Millimeter', t: 'Tonnen', kg: 'Kilogramm', g: 'Gramm', mg: 'Milligramm', h: 'Stunden', min: 'Minuten', s: 'Sekunden', '€': 'Euro', ct: 'Cent' };
    const names = [label[o.hi] || o.hi, label[o.lo] || o.lo];
    const t = {
      type: 'input', k: o.k, q: o.q, tip: o.tip, sol: o.sol,
      fields: [{ label: names[0], a: h, unit: o.hi, form: 'int', keys: [] }, { label: names[1], a: l, unit: o.lo, form: 'int', keys: [] }],
      gm: { kind: kindOf(o.hi), v: o.base, weights: [fac(o.hi), fac(o.lo)], limits: [0, fac(o.hi) / fac(o.lo)], labels: names, traps: traps(o.base, o.traps || []), step: o.step || o.tip },
    };
    if (o.pic) t.pic = o.pic;
    t.explain = explainMany(t);
    return finish(t);
  }
  /** Uhrzeit als zwei Felder; base und traps in Minuten seit Mitternacht */
  function clockTime(o) {
    const t = {
      type: 'input', k: o.k, q: o.q, tip: o.tip, sol: o.sol,
      fields: [{ label: 'Stunde', a: Math.floor(o.min / 60), form: 'int', keys: [] }, { label: 'Minute', a: o.min % 60, form: 'int', keys: [] }],
      gm: { kind: 'uhr', v: o.min, weights: [60, 1], limits: [0, 60], labels: ['Stunde', 'Minute'], traps: traps(o.min, o.traps || []), step: o.step || o.tip },
    };
    t.explain = explainMany(t);
    return finish(t);
  }
  const clock = (min) => Math.floor(min / 60) + ':' + String(min % 60).padStart(2, '0');

  /** Auswahl „genauso viel wie“: n hi = n·f lo, falsche mit anderem Umrechnungsfaktor */
  function sameAs(R, k, q0, n, hi, lo) {
    const kind = kindOf(hi), base = n * fac(hi), right = base / fac(lo);
    const cand = R.shuffle([right * 10, right / 10, right * 100, right / 100, n, kind === 'zeit' ? n * 100 : right * 1000, kind === 'zeit' ? right / 2 : n * 100]);
    const wrong = [];
    cand.forEach((x) => { if (wrong.length < 3 && Number.isInteger(x) && x > 0 && x !== right && !wrong.includes(x)) wrong.push(x); });
    for (let x = right + n; wrong.length < 3; x += n) if (!wrong.includes(x)) wrong.push(x);
    const rel = `1 ${uw(hi, fac(hi))} = ${num(fac(hi) / fac(lo))} ${lo}`;
    const opt = (x) => ({ v: String(x), text: `${num(x)} ${uw(lo, x * fac(lo))}`, why: x === right ? null : `${rel}, also sind ${num(n)} ${uw(hi, base)} nicht ${num(x)} ${lo}.` });
    return finish({
      type: 'choice', k, q: q0.replace('*', qs(base, hi)), options: R.shuffle([right].concat(wrong)).map(opt), a: String(right),
      tip: `Wie viele ${lo} sind 1 ${uw(hi, fac(hi))}? Rechne dann mit der Zahl weiter.`, sol: `${rel}, also ${num(n)} ${uw(hi, base)} = ${num(right)} ${lo}.`,
    });
  }
  /** Zuordnen: drei bis vier gleich große Angaben, dazu eine, die übrig bleibt */
  function pairs(R, kind, list) {
    const chosen = R.sample(list, 3);
    const left = [], right = [], a = {}, why = {}, seen = new Set();
    chosen.forEach(([hi, lo], i) => {
      let n = R.int(2, 9);
      while (seen.has(n * fac(hi))) n += 1;
      seen.add(n * fac(hi));
      const base = n * fac(hi);
      left.push({ v: 'l' + i, text: qs(base, hi) });
      right.push({ v: 'r' + i, text: qs(base, lo) });
      a['l' + i] = 'r' + i;
      why['l' + i] = `1 ${uw(hi, fac(hi))} = ${num(fac(hi) / fac(lo))} ${lo}. Rechne ${qs(base, hi)} damit um.`;
    });
    const [hi, lo] = chosen[0];
    let extra = Number(left[0].text.split(' ')[0]) * fac(hi) / fac(lo) * 10;
    while (seen.has(extra * fac(lo))) extra *= 10; // die übrige Angabe darf zu keiner linken passen
    right.push({ v: 'x', text: `${num(extra)} ${lo}` });
    return finish({ type: 'match', k: 'paare', q: `Was ist gleich viel? Ordne zu. Eine Angabe bleibt übrig.`, left, right, a, why, reuse: false, tip: FACT[kind] + ' Rechne jede linke Angabe um.', sol: 'Gleich viel ist, was nach dem Umrechnen dieselbe Zahl mit derselben Einheit hat.' });
  }
  /** Ordnen: values = [{ base, text }] mit verschiedenen Werten */
  function sorted(R, kind, k, values, small, words) {
    const asc = R.chance(0.5);
    const s = values.slice().sort((x, y) => (asc ? x.base - y.base : y.base - x.base));
    const items = values.map((x, i) => ({ v: 'i' + i, text: x.text }));
    const a = s.map((x) => 'i' + values.indexOf(x));
    const same = (x) => x.text === qs(x.base, small);
    const conv = values.map((x) => (same(x) ? x.text : `${x.text} = ${qs(x.base, small)}`));
    const t = {
      type: 'order', k, q: asc ? `Ordne von der ${words[0]} zur ${words[1]} Angabe.` : `Ordne von der ${words[1]} zur ${words[0]} Angabe.`,
      items, a, sep: asc ? ' < ' : ' > ', ends: asc ? [words[2], words[3]] : [words[3], words[2]],
      tip: `Schreibe erst alle Angaben in derselben Einheit (${small}). Achtung: Mehr Ziffern heißt nicht mehr.`,
      sol: `In ${small}: ${conv.join('; ')}.`,
      gm: { kind, conv, unit: small },
    };
    t.explain = (given) => {
      const g = [].concat(given);
      const i = a.findIndex((v, j) => g[j] !== v);
      if (i < 0) return null;
      const x = Number(String(g[i]).slice(1));
      return `An Platz ${i + 1} passt „${values[x].text}“ noch nicht${same(values[x]) ? '' : `: Das sind ${qs(values[x].base, small)}`}. Vergleiche erst, wenn alle in ${small} stehen.`;
    };
    return finish(t);
  }
  /** Einheitentafel: base in die Spalten units (von groß nach klein) zerlegen */
  function chart(R, k, base, units, given) {
    const cells = units.map((u, i) => {
      let v = Math.floor(base / fac(u));
      if (i) v %= fac(units[i - 1]) / fac(u);
      return { a: v };
    });
    const last = units[units.length - 1];
    const t = {
      type: 'gm5-tabelle', k, q: `Trage ${given} in die Einheitentafel ein. In eine leere Spalte kommt eine 0.`, head: units.slice(), rows: [cells],
      tip: given.includes(',') ? `Die Ziffer direkt vor dem Komma gehört zur Einheit der Angabe. Oder wandle erst alles in ${last} um und fülle von rechts.` : `Fange links an: Wie viele ganze ${units[0]} stecken darin? Der Rest kommt in die Spalten weiter rechts.`,
      sol: `${given === qs(base, last) ? '' : `${given} = ${qs(base, last)}. `}In der Tafel: ${units.map((u, i) => num(cells[i].a) + ' ' + u).join(', ')}.`,
    };
    t.explain = (g) => {
      const vals = [].concat(g).map((s) => { const p = Z.parse(s); return p.ok ? p.q : null; });
      if (vals.some((x) => !x)) return null;
      const total = vals.reduce((s, x, i) => Z.add(s, Z.mul(x, fac(units[i]))), Z.q(0));
      if (Z.eq(total, base)) return 'Zusammen stimmt der Wert, aber in einer Spalte steht zu viel: Was in die nächstgrößere Einheit passt, gehört eine Spalte nach links.';
      return scaled(total, base, `Die Spalten sind verschoben. ${FACT[kindOf(last)]}`) || `Zusammen ergeben deine Spalten ${qs(Number(Z.floor(total).n), last)}, gefragt sind ${given}. Prüfe, in welcher Spalte jede Ziffer steht.`;
    };
    return finish(t);
  }

  const gcd = Z.gcd;
  /** zwei verschiedene Anzahlen mit gemeinsamem Teiler g ≥ 2: n1 = g·p, n2 = g·q, p und q teilerfremd und ≥ 2 */
  function twoCounts(R) {
    const g = R.int(2, 6), p = R.int(2, 6);
    let q = R.int(2, 9);
    for (let i = 0; i < 20 && (q === p || gcd(p, q) !== 1); i++) q = R.int(2, 9);
    if (q === p || gcd(p, q) !== 1) q = p + 1;
    return { g, p, q, n1: g * p, n2: g * q };
  }
  /** „dazugezählt“ oder „abgezogen“ – je nachdem, ob das Neue größer oder kleiner ist als das Alte */
  const addedWord = (from, to) => (to > from ? 'dazugezählt' : 'abgezogen');
  /** Dreisatz-Fallen: v1 gehört zu n1, gefragt n2; per = Wert für eins; unitBase = Einheit, in der additiv gerechnet würde */
  const ruleTraps = (v1, n1, n2, unitBase) => [
    [v1 / n1, `Das ist der Wert für 1 Stück. Gefragt ist der Wert für ${n2} Stück: Nimm ihn noch mal ${n2}.`],
    [v1 * n2, `Du hast gleich mit ${n2} malgenommen. Teile zuerst durch ${n1}, um auf 1 Stück zu schließen.`],
    [v1 + (n2 - n1) * unitBase, `Du hast nur den Unterschied ${Math.abs(n2 - n1)} ${addedWord(n1, n2)}. Beim Dreisatz wird mal und geteilt gerechnet, nicht plus oder minus.`],
  ];

  /* ======================= 1 Längen ======================= */
  const L_PAIRS = [['m', 'cm'], ['m', 'dm'], ['cm', 'mm'], ['km', 'm'], ['dm', 'cm'], ['m', 'mm'], ['dm', 'mm']];
  const LM_PAIRS = [['m', 'cm'], ['cm', 'mm'], ['km', 'm'], ['m', 'dm'], ['dm', 'cm']];
  function ruler(from, len, hard) {
    const to = from + len;
    return measure({
      k: hard ? 'lineal-versetzt' : 'lineal', q: 'Wie lang ist der Streifen auf dem Bild? Gib die Länge in mm an.', base: len, unit: 'mm', pic: M.lineal(from, to, 7),
      tip: hard ? 'Schau, wo der Streifen beginnt: Er beginnt nicht bei 0.' : 'Zwischen zwei Zahlen am Lineal liegt 1 cm, also 10 kleine Schritte zu je 1 mm.',
      sol: from ? `Ende bei ${num(to)} mm, Anfang bei ${num(from)} mm: ${num(to)} mm − ${num(from)} mm = ${num(len)} mm.` : `Der Streifen reicht ${Math.floor(len / 10)} cm und ${len % 10} mm weit, das sind ${num(len)} mm.`,
      step: 'Zähle die ganzen Zentimeter mal 10 und dann die kleinen Striche dazu.',
      traps: [
        [Math.floor(len / 10), 'Das sind nur die ganzen Zentimeter. Gefragt ist die Länge in mm: 1 cm = 10 mm.'],
        [Math.floor(len / 10) * 10, 'Du hast die kleinen Millimeter-Striche nach der letzten Zahl vergessen.'],
        [to, 'Das ist die Zahl am rechten Ende. Der Streifen beginnt aber nicht bei 0: Ziehe den Anfang ab.'],
        [to + from, 'Ziehe den Anfang ab, statt ihn dazuzuzählen.'],
      ],
    });
  }
  /** Gemischte Angabe in die kleinere Einheit */
  function mixedDown(k, a, r, hi, lo) {
    const f = fac(hi) / fac(lo), base = a * fac(hi) + r * fac(lo), res = a * f + r;
    return measure({
      k, q: `Wandle um: ${mix(base, hi, lo)} = ? ${lo}`, base, unit: lo,
      tip: `Wandle zuerst die ${hi} in ${lo} um. Zähle dann den Rest dazu.`,
      sol: `${num(a)} ${uw(hi, a * fac(hi))} = ${num(a * f)} ${lo}, dazu ${num(r)} ${lo}, zusammen ${num(res)} ${lo}.`,
      traps: [
        [(a + r) * fac(lo), `Du hast ${num(a)} und ${num(r)} einfach addiert. Erst die ${hi} in ${lo} umwandeln, dann addieren.`],
        [Number(String(a) + String(r)) * fac(lo), `Du hast die Ziffern aneinandergehängt. Zwischen ${hi} und ${lo} liegt der Faktor ${num(f)}: Fehlende Stellen werden 0.`],
        [a * 100 * fac(lo) + r * fac(lo), `Bei ${hi} und ${lo} ist die Umrechnungszahl ${num(f)}, nicht 100.`],
        [a * fac(hi), `Du hast die ${num(r)} ${lo} am Ende vergessen.`],
      ],
    });
  }
  /** Gemischte Angabe als Kommazahl der größeren Einheit */
  function commaUp(k, a, r, hi, lo) {
    const f = fac(hi) / fac(lo), places = String(f).length - 1, base = a * fac(hi) + r * fac(lo);
    const stellen = places === 1 ? 'eine Stelle' : places === 2 ? 'zwei Stellen' : 'drei Stellen';
    const stehen = places === 1 ? 'steht' : 'stehen';
    const tr = [];
    for (let p = 1; p <= 3; p++) if (p !== places && r < 10 ** p) tr.push([(a * 10 ** p + r) * fac(hi) / 10 ** p, `Achte auf die Stellen: Zwischen ${hi} und ${lo} ${stehen} nach dem Komma ${stellen}. Fehlende Stellen füllt eine 0.`]);
    tr.push([(a + r) * fac(hi), `Die ${num(r)} ${lo} sind keine ganzen ${hi}: Sie gehören hinter das Komma.`]);
    return measure({
      k, q: `Schreibe mit Komma in ${hi}: ${mix(base, hi, lo)}`, base, unit: hi,
      tip: `1 ${uw(hi, fac(hi))} = ${num(f)} ${lo}. Deshalb ${stehen} nach dem Komma ${stellen} für die ${lo}.`,
      sol: `Vor dem Komma stehen die ganzen ${hi}, dahinter ${places === 1 ? 'kommt' : 'kommen'} ${stellen} für die ${lo}: ${qs(base, hi)}.`,
      traps: tr,
    });
  }
  const laengen = [
    (R) => {
      if (R.chance(0.5)) return ruler(0, R.int(12, 68), false);
      const [hi, lo] = R.pick([['m', 'cm'], ['m', 'dm'], ['cm', 'mm'], ['km', 'm'], ['dm', 'cm']]);
      return sameAs(R, 'gleich', 'Welche Angabe ist genauso lang wie *?', R.int(2, 25), hi, lo);
    },
    (R) => {
      if (R.chance(0.3)) return pairs(R, 'laenge', L_PAIRS);
      const [hi, lo] = R.pick(L_PAIRS), f = fac(hi) / fac(lo), n = R.int(2, hi === 'km' || f >= 1000 ? 40 : 90), down = R.chance(0.65), base = n * fac(hi);
      const from = down ? hi : lo, to = down ? lo : hi;
      return measure({
        k: 'um', q: `Wandle um: ${qs(base, from)} = ? ${to}`, base, unit: to,
        tip: `1 ${hi} = ${num(f)} ${lo}. In die kleinere Einheit wird mal genommen, in die größere geteilt.`,
        sol: down ? `${num(n)} · ${num(f)} = ${num(n * f)}, also ${qs(base, to)}.` : `${num(n * f)} : ${num(f)} = ${num(n)}, also ${qs(base, to)}.`,
        traps: [[(down ? n : n * f) * fac(to), 'Du hast nur die Einheit ausgetauscht. Die Zahl muss sich auch ändern.']],
      });
    },
    (R) => {
      const [hi, lo] = R.pick(LM_PAIRS), f = fac(hi) / fac(lo);
      const a = R.int(1, 24), r = f === 10 ? R.int(1, 9) : R.chance(0.45) ? R.int(1, 9) : R.int(10, f - 1);
      const v = R.pick(['down', 'comma', 'split']);
      if (v === 'down') return mixedDown('gemischt', a, r, hi, lo);
      if (v === 'comma') return commaUp('komma', a, r, hi, lo);
      const base = a * fac(hi) + r * fac(lo);
      return split({
        k: 'teilen-auf', q: `Wandle um: ${qs(base, lo)} = ?\u00a0${hi} ?\u00a0${lo}`, base, hi, lo,
        tip: `Wie viele ganze ${hi} stecken darin? 1 ${hi} = ${num(f)} ${lo}. Der Rest bleibt in ${lo}.`,
        sol: `${num(a * f + r)} ${lo} = ${num(a)} · ${num(f)} ${lo} + ${num(r)} ${lo}, also ${mix(base, hi, lo)}.`,
      });
    },
    (R) => {
      if (R.chance(0.6)) {
        const units = R.pick([['km', 'm'], ['m', 'dm', 'cm'], ['dm', 'cm', 'mm'], ['m', 'dm', 'cm', 'mm'], ['m', 'cm']]);
        const last = units[units.length - 1];
        const total = units.reduce((s, u, i) => s + (i ? R.int(0, fac(units[i - 1]) / fac(u) - 1) : R.int(1, 9)) * fac(u), 0);
        const big = units[0];
        const given = R.chance(0.6) ? qs(total, big) : qs(total, last);
        return chart(R, 'tafel', total, units, given);
      }
      const m = R.int(1, 8), d = R.int(1, 9);
      const c = [m * 1000 + d * 100, m * 1000 + d * 10, m * 1000 + d * 100 + 50, m * 1000 + 90 + d, (m * 10 + d) * 10];
      const shown = [qs(c[0], 'm'), mix(c[1], 'm', 'cm'), qs(c[2], 'cm'), qs(c[3], 'mm'), qs(c[4], 'cm')];
      const idx = R.sample([0, 1, 2, 3, 4], 4);
      const vals = [];
      idx.forEach((i) => { if (!vals.some((x) => x.base === c[i])) vals.push({ base: c[i], text: shown[i] }); });
      return sorted(R, 'laenge', 'ordnen', vals, 'mm', ['kürzesten', 'längsten', 'kürzeste', 'längste']);
    },
    (R) => {
      const v = R.pick(['plus', 'minus', 'mal', 'geteilt', 'lineal']);
      if (v === 'lineal') return ruler(R.int(3, 24), R.int(12, 45), true);
      if (v === 'plus' || v === 'minus') {
        const x = R.int(2, 8) * 100 + R.int(1, 19) * 5, y = R.int(3, 19) * 5; // cm
        const xs = R.chance(0.5) ? mix(x * 10, 'm', 'cm') : qs(x * 10, 'm');
        const res = v === 'plus' ? x + y : x - y;
        return measure({
          k: v, q: `Rechne: ${xs} ${v === 'plus' ? '+' : '−'} ${qs(y * 10, 'cm')} = ?`, base: res * 10, unit: 'cm', sel: true,
          tip: 'Wandle zuerst beide Längen in cm um. Rechne dann.', sol: `${num(x)} cm ${v === 'plus' ? '+' : '−'} ${num(y)} cm = ${num(res)} cm = ${qs(res * 10, 'm')}.`,
          traps: [
            [(v === 'plus' ? x - y : x + y) * 10, v === 'plus' ? 'Hier wird addiert, nicht abgezogen.' : 'Hier wird abgezogen, nicht addiert.'],
            [(v === 'plus' ? Math.floor(x / 100) + y : Math.abs(Math.floor(x / 100) - y)) * 10, 'Du hast Meter und Zentimeter wie dieselbe Einheit verrechnet. Erst alles in cm umwandeln.'],
          ],
        });
      }
      if (v === 'mal') {
        const n = R.int(3, 9), x = R.int(1, 3) * 100 + R.int(1, 19) * 5; // cm
        const xs = R.chance(0.5) ? mix(x * 10, 'm', 'cm') : qs(x * 10, 'm');
        return measure({
          k: 'mal', q: `Rechne: ${n} · ${xs} = ?`, base: n * x * 10, unit: 'cm', sel: true,
          tip: 'Ohne Komma rechnen: Erst in cm umwandeln, dann malnehmen.', sol: `${n} · ${num(x)} cm = ${num(n * x)} cm = ${qs(n * x * 10, 'm')}.`,
          traps: [[(x + n) * 10, 'Hier wird malgenommen, nicht addiert.']],
        });
      }
      const n = R.int(3, 9), each = R.int(4, 24) * 5, x = n * each; // cm
      return measure({
        k: 'geteilt', q: `Rechne: ${qs(x * 10, 'm')} : ${n} = ?`, base: each * 10, unit: 'cm', sel: true,
        tip: 'Ohne Komma rechnen: Erst in cm umwandeln, dann teilen.', sol: `${qs(x * 10, 'm')} = ${num(x)} cm, ${num(x)} cm : ${n} = ${num(each)} cm.`,
        traps: [[x * n * 10, 'Hier wird geteilt, nicht malgenommen.']],
      });
    },
    (R) => {
      if (R.chance(0.5)) {
        const n = R.int(3, 9), part = R.int(1, 2) * 100 + R.int(1, 19) * 5, gate = R.int(16, 36) * 5, total = n * part + gate; // cm
        return measure({
          k: 'zaun', q: `Ein Zaun besteht aus ${n} Teilen, jedes ${mix(part * 10, 'm', 'cm')} lang, und einem Tor von ${qs(gate * 10, 'cm')}. Wie lang ist der ganze Zaun?`, base: total * 10, unit: 'cm', sel: true,
          tip: 'Erst alle Längen in cm. Dann zuerst die gleichen Teile malnehmen und das Tor dazuzählen.', sol: `${n} · ${num(part)} cm = ${num(n * part)} cm, dazu ${num(gate)} cm: zusammen ${num(total)} cm = ${qs(total * 10, 'm')}.`,
          traps: [[n * part * 10, 'Das ist nur der Zaun ohne das Tor.'], [(part + gate) * 10, `Du hast nur ein Zaunteil gerechnet. Es sind ${n} Teile.`], [(part + gate) * n * 10, 'Das Tor gibt es nur einmal. Nimm nur die Zaunteile mal.']],
        });
      }
      const n = R.int(3, 8), each = R.int(6, 30) * 5, rest = R.int(3, 30) * 5, total = n * each + rest;
      return measure({
        k: 'band', q: `Von einem ${qs(total * 10, 'm')} langen Band schneidet Mia ${n} Stücke zu je ${qs(each * 10, 'cm')} ab. Wie lang ist der Rest?`, base: rest * 10, unit: 'cm', sel: true,
        tip: 'Rechne zuerst, wie viel Band alle Stücke zusammen brauchen. Alles in cm.', sol: `${n} · ${num(each)} cm = ${num(n * each)} cm. ${num(total)} cm − ${num(n * each)} cm = ${num(rest)} cm.`,
        traps: [[n * each * 10, 'Das ist die Länge aller abgeschnittenen Stücke. Gefragt ist, was übrig bleibt.'], [(total - each) * 10, `Du hast nur ein Stück abgezogen. Es sind ${n} Stücke.`]],
      });
    },
    (R) => {
      const thing = R.pick([['Bücher', 'übereinander', 'hoch', 'Wie hoch ist ein Stapel', 12, 38], ['Fliesen', 'nebeneinander', 'lang', 'Wie lang ist eine Reihe', 90, 250], ['Kisten', 'nebeneinander', 'lang', 'Wie lang ist eine Reihe', 150, 320]]);
      const [name, how, adj, ask, lo, hi] = thing;
      const { n1, n2 } = twoCounts(R), per = R.int(lo, hi), v1 = n1 * per;
      return measure({
        k: 'dreisatz', q: `${n1} gleiche ${name} ${how} sind ${qs(v1, 'cm')} ${adj}. ${ask} aus ${n2} solchen ${name === 'Bücher' ? 'Büchern' : name}?`, base: n2 * per, unit: 'cm', sel: true,
        tip: `Schließe zuerst auf 1 Stück oder auf eine Anzahl, die in ${n1} und ${n2} steckt. Rechne in mm.`,
        sol: `${qs(v1, 'cm')} = ${num(v1)} mm. 1 Stück: ${num(v1)} mm : ${n1} = ${num(per)} mm. ${n2} Stück: ${num(n2 * per)} mm = ${qs(n2 * per, 'cm')}.`,
        traps: ruleTraps(v1, n1, n2, 10),
      });
    },
    (R) => {
      if (R.chance(0.5)) {
        const step = R.pick([50, 60, 75, 80]), n = R.int(4, 60) * 50, way = step * n; // cm
        const way_ = way >= 100000 ? qs(way * 10, 'km') : qs(way * 10, 'm');
        return count({
          k: 'schritte', q: `Ein Schritt von Ben ist ${qs(step * 10, 'cm')} lang. Wie viele Schritte braucht er für einen Weg von ${way_}?`, n,
          tip: 'Bringe Weg und Schritt in dieselbe Einheit. Wie oft passt der Schritt in den Weg?', sol: `${way_} = ${num(way)} cm. ${num(way)} cm : ${step} cm = ${num(n)}.`,
          traps: [[way, 'Das ist der Weg in cm. Teile ihn noch durch die Länge eines Schritts.'], [way * step, 'Teile den Weg durch die Schrittlänge, statt malzunehmen.']],
        });
      }
      const round = R.pick([200, 250, 300, 400]), n = R.int(3, 8), miss = R.int(2, 16) * 50, goal = n * round + miss; // m
      return measure({
        k: 'runden', q: `Jonas läuft ${n} Runden zu je ${qs(round * 1000, 'm')}. Wie viel fehlt ihm dann noch bis ${qs(goal * 1000, 'km')}?`, base: miss * 1000, unit: 'm', sel: true,
        tip: 'Rechne zuerst die gelaufene Strecke aus. Vergleiche dann in Metern.', sol: `${n} · ${round} m = ${num(n * round)} m. ${qs(goal * 1000, 'km')} = ${num(goal)} m. Es fehlen ${num(miss)} m.`,
        traps: [[n * round * 1000, 'Das ist die schon gelaufene Strecke. Gefragt ist, was noch fehlt.'], [(goal - round) * 1000, `Du hast nur eine Runde abgezogen. Es sind ${n} Runden.`], [(goal + n * round) * 1000, 'Ziehe die gelaufene Strecke ab, statt sie dazuzuzählen.']],
      });
    },
  ];

  /* ======================= 2 Massen ======================= */
  const M_PAIRS = [['kg', 'g'], ['t', 'kg'], ['g', 'mg']];
  const GRAM = 1000, KILO = 1000000, TON = 1000000000; // in mg
  const weigh = (base) => (base >= KILO && base % KILO === 0 ? qs(base, 'kg') : qs(base, 'g'));
  function balance(R, k, left, right, hard) {
    const sum = (l) => l.reduce((s, x) => s + x, 0), base = sum(right) - sum(left);
    const lw = left.map(weigh), rw = right.map(weigh);
    const bare = (l) => l.map((x) => Number(weigh(x).split(' ')[0])).reduce((s, x) => s + x, 0);
    return measure({
      k, q: 'Die Waage ist im Gleichgewicht. Wie viel wiegt das Paket? Gib das Ergebnis in g an.', base, unit: 'g', pic: M.waage(lw, rw, true),
      tip: hard ? 'Links liegt zum Paket noch ein Gewichtsstück: Beide Seiten sind gleich schwer. Rechne in g.' : 'Beide Seiten sind gleich schwer. Zähle die Gewichtsstücke in g zusammen.',
      sol: hard ? `Rechts ${rw.join(' + ')} = ${num(sum(right) / GRAM)} g. Links liegen schon ${num(sum(left) / GRAM)} g, das Paket wiegt ${num(base / GRAM)} g.` : `${rw.join(' + ')} = ${num(base / GRAM)} g.`,
      step: 'Rechne jedes kg zuerst in g um (1 kg = 1.000 g).',
      traps: [
        [sum(right), 'So viel liegt rechts. Links liegt neben dem Paket noch etwas: Ziehe es ab.'],
        [sum(right) + sum(left), 'Ziehe das Gewicht neben dem Paket ab, statt es dazuzuzählen.'],
        [(bare(right) - bare(left)) * GRAM, 'Du hast kg und g wie dieselbe Einheit zusammengezählt. 1 kg = 1.000 g.'],
      ],
    });
  }
  const massen = [
    (R) => {
      if (R.chance(0.35)) {
        const [hi, lo] = R.pick(M_PAIRS);
        return sameAs(R, 'gleich', 'Welche Angabe ist genauso schwer wie *?', R.int(2, 25), hi, lo);
      }
      const right = [R.pick([1, 2]) * KILO, R.pick([500, 200, 250]) * GRAM];
      if (R.chance(0.6)) right.push(R.pick([100, 50, 20, 200]) * GRAM);
      if (R.chance(0.3)) right.push(R.pick([1, 5]) * KILO);
      return balance(R, 'waage', [], right.sort((a, b) => b - a), false);
    },
    (R) => {
      if (R.chance(0.3)) return pairs(R, 'masse', M_PAIRS);
      const [hi, lo] = R.pick(M_PAIRS), f = 1000, n = R.int(2, 60), down = R.chance(0.65), base = n * fac(hi);
      const from = down ? hi : lo, to = down ? lo : hi;
      return measure({
        k: 'um', q: `Wandle um: ${qs(base, from)} = ? ${to}`, base, unit: to,
        tip: `1 ${hi} = 1.000 ${lo}. In die kleinere Einheit wird mal genommen, in die größere geteilt.`,
        sol: down ? `${num(n)} · 1.000 = ${num(n * f)}, also ${qs(base, to)}.` : `${num(n * f)} : 1.000 = ${num(n)}, also ${qs(base, to)}.`,
        traps: [[(down ? n : n * f) * fac(to), 'Du hast nur die Einheit ausgetauscht. Die Zahl muss sich auch ändern.']],
      });
    },
    (R) => {
      const [hi, lo] = R.pick(M_PAIRS), a = R.int(1, 24), r = R.chance(0.45) ? R.int(1, 99) : R.int(100, 999);
      const v = R.pick(['down', 'comma', 'split']);
      if (v === 'down') return mixedDown('gemischt', a, r, hi, lo);
      if (v === 'comma') return commaUp('komma', a, r, hi, lo);
      const base = a * fac(hi) + r * fac(lo);
      return split({
        k: 'teilen-auf', q: `Wandle um: ${qs(base, lo)} = ?\u00a0${hi} ?\u00a0${lo}`, base, hi, lo,
        tip: `Wie viele ganze ${hi} stecken darin? 1 ${hi} = 1.000 ${lo}. Der Rest bleibt in ${lo}.`,
        sol: `${num(a * 1000 + r)} ${lo} = ${num(a)} · 1.000 ${lo} + ${num(r)} ${lo}, also ${mix(base, hi, lo)}.`,
      });
    },
    (R) => {
      if (R.chance(0.6)) {
        const units = R.pick([['t', 'kg'], ['kg', 'g'], ['g', 'mg'], ['t', 'kg', 'g'], ['kg', 'g', 'mg']]);
        const last = units[units.length - 1];
        const digits = () => (R.chance(0.4) ? R.int(0, 99) : R.int(100, 999));
        const total = units.reduce((s, u, i) => s + (i ? digits() : R.int(1, 30)) * fac(u), 0);
        return chart(R, 'tafel', total, units, R.chance(0.6) && units.length === 2 ? qs(total, units[0]) : qs(total, last));
      }
      const a = R.int(1, 8), d = R.int(1, 9);
      const c = [a * KILO + d * 100 * GRAM, a * KILO + d * 10 * GRAM, a * KILO + d * GRAM, a * KILO + (d * 100 + 50) * GRAM, a * 100 * GRAM + d * 10 * GRAM];
      const shown = [qs(c[0], 'kg'), mix(c[1], 'kg', 'g'), qs(c[2], 'g'), qs(c[3], 'kg'), qs(c[4], 'g')];
      return sorted(R, 'masse', 'ordnen', R.sample([0, 1, 2, 3, 4], 4).map((i) => ({ base: c[i], text: shown[i] })), 'g', ['leichtesten', 'schwersten', 'leichteste', 'schwerste']);
    },
    (R) => {
      const v = R.pick(['waage', 'plus', 'minus', 'mal', 'geteilt']);
      if (v === 'waage') {
        const left = [R.pick([100, 200, 250, 500]) * GRAM];
        const right = [R.pick([1, 2, 5]) * KILO];
        if (R.chance(0.7)) right.push(R.pick([500, 200, 100, 50]) * GRAM);
        return balance(R, 'waage-zwei', left, right, true);
      }
      if (v === 'plus' || v === 'minus') {
        const x = R.int(2, 9) * 1000 + R.int(1, 19) * 50, y = R.int(2, 38) * 25; // g
        const xs = R.chance(0.5) ? mix(x * GRAM, 'kg', 'g') : qs(x * GRAM, 'kg');
        const res = v === 'plus' ? x + y : x - y;
        return measure({
          k: v, q: `Rechne: ${xs} ${v === 'plus' ? '+' : '−'} ${qs(y * GRAM, 'g')} = ?`, base: res * GRAM, unit: 'g', sel: true,
          tip: 'Wandle zuerst beide Angaben in g um. Rechne dann.', sol: `${num(x)} g ${v === 'plus' ? '+' : '−'} ${num(y)} g = ${num(res)} g.`,
          traps: [
            [(v === 'plus' ? x - y : x + y) * GRAM, v === 'plus' ? 'Hier wird addiert, nicht abgezogen.' : 'Hier wird abgezogen, nicht addiert.'],
            [(v === 'plus' ? Math.floor(x / 1000) + y : Math.abs(Math.floor(x / 1000) - y)) * GRAM, 'Du hast kg und g wie dieselbe Einheit verrechnet. Erst alles in g umwandeln.'],
          ],
        });
      }
      if (v === 'mal') {
        const n = R.int(3, 9), x = R.int(1, 3) * 1000 + R.int(1, 19) * 50;
        const xs = R.chance(0.5) ? mix(x * GRAM, 'kg', 'g') : qs(x * GRAM, 'kg');
        return measure({
          k: 'mal', q: `Rechne: ${n} · ${xs} = ?`, base: n * x * GRAM, unit: 'g', sel: true,
          tip: 'Ohne Komma rechnen: Erst in g umwandeln, dann malnehmen.', sol: `${n} · ${num(x)} g = ${num(n * x)} g.`,
          traps: [[(x + n) * GRAM, 'Hier wird malgenommen, nicht addiert.']],
        });
      }
      const n = R.pick([3, 4, 5, 6, 8]), each = R.int(5, 75) * 5, x = n * each; // mg
      return measure({
        k: 'geteilt', q: `Rechne: ${qs(x, 'g')} : ${n} = ?`, base: each, unit: 'mg', sel: true,
        tip: 'Ohne Komma rechnen: Erst in mg umwandeln, dann teilen.', sol: `${qs(x, 'g')} = ${num(x)} mg, ${num(x)} mg : ${n} = ${num(each)} mg.`,
        traps: [[x * n, 'Hier wird geteilt, nicht malgenommen.']],
      });
    },
    (R) => {
      if (R.chance(0.5)) {
        const n = R.int(6, 24), each = R.int(3, 12) * 5, free = R.int(3, 20) * 10, max = n * each + free; // kg
        return measure({
          k: 'laden', q: `Ein Lieferwagen darf ${qs(max * KILO, 't')} laden. Er hat schon ${n} Kisten zu je ${qs(each * KILO, 'kg')} geladen. Wie viel darf noch dazu?`, base: free * KILO, unit: 'kg', sel: true,
          tip: 'Rechne alles in kg: erst das Gewicht aller Kisten, dann den Unterschied.', sol: `${n} · ${each} kg = ${num(n * each)} kg. ${num(max)} kg − ${num(n * each)} kg = ${num(free)} kg.`,
          traps: [[n * each * KILO, 'Das ist das Gewicht der Kisten. Gefragt ist, was noch geladen werden darf.'], [(max - each) * KILO, `Du hast nur eine Kiste abgezogen. Es sind ${n} Kisten.`], [(max + n * each) * KILO, 'Ziehe die Ladung ab, statt sie dazuzuzählen.']],
        });
      }
      const n = R.int(4, 12), each = R.int(5, 18) * 25, empty = R.int(3, 24) * 50, total = empty + n * each; // g
      return measure({
        k: 'korb', q: `Ein Korb wiegt leer ${qs(empty * GRAM, 'g')}. Darin liegen ${n} Gläser zu je ${qs(each * GRAM, 'g')}. Wie schwer ist der volle Korb?`, base: total * GRAM, unit: 'g', sel: true,
        tip: 'Erst das Gewicht aller Gläser, dann den Korb dazu.', sol: `${n} · ${each} g = ${num(n * each)} g, dazu ${num(empty)} g: ${num(total)} g.`,
        traps: [[n * each * GRAM, 'Du hast den leeren Korb vergessen.'], [(empty + each) * GRAM, `Du hast nur ein Glas gerechnet. Es sind ${n} Gläser.`], [(empty + each) * n * GRAM, 'Den Korb gibt es nur einmal. Nimm nur die Gläser mal.']],
      });
    },
    (R) => {
      const [name, lo, hi, st] = R.pick([['Tafeln Schokolade', 16, 30, 5], ['Dosen', 40, 90, 5], ['Brötchen', 9, 18, 5], ['Äpfel', 24, 40, 5]]);
      const { n1, n2 } = twoCounts(R), per = R.int(lo, hi) * st, v1 = n1 * per;
      return measure({
        k: 'dreisatz', q: `${n1} gleiche ${name} wiegen zusammen ${weigh(v1 * GRAM)}. Wie viel wiegen ${n2} ${name}?`, base: n2 * per * GRAM, unit: 'g', sel: true,
        tip: `Schließe zuerst auf 1 Stück oder auf eine Anzahl, die in ${n1} und ${n2} steckt. Rechne in g.`,
        sol: `1 Stück: ${num(v1)} g : ${n1} = ${num(per)} g. ${n2} Stück: ${n2} · ${num(per)} g = ${num(n2 * per)} g.`,
        traps: ruleTraps(v1 * GRAM, n1, n2, GRAM),
      });
    },
    (R) => {
      if (R.chance(0.5)) {
        const mg = R.pick([20, 24, 25, 30, 34, 40]), n = R.pick([20000, 50000, 200000, 400000, 500000, 2000000, 3000000, 4000000]), base = mg * n;
        return measure({
          k: 'gold', q: `Angenommen, in jedem alten Handy stecken ${mg} mg Gold. Gesammelt werden ${num(n)} Handys. Wie viel Gold ist das zusammen?`, base, unit: base >= KILO ? 'kg' : 'g', sel: true,
          tip: 'Nimm die Masse für ein Handy mal die Anzahl. Wandle dann Schritt für Schritt um: mg, g, kg.', sol: `${num(n)} · ${mg} mg = ${num(base)} mg = ${qs(base, 'g')} = ${qs(base, 'kg')}.`,
          traps: [[n, 'Du hast nur die Anzahl der Handys genommen. Jedes Handy hat ' + mg + ' mg Gold.']],
        });
      }
      const n = R.pick([100, 200, 250, 500]), each = R.pick([4, 5, 6, 8]), cover = R.int(2, 12) * 5, total = n * each + cover; // g
      return measure({
        k: 'blatt', q: `Eine Packung mit ${n} Blatt Papier wiegt ${qs(total * GRAM, 'g')}. Die Hülle allein wiegt ${qs(cover * GRAM, 'g')}. Wie viel wiegt ein Blatt?`, base: each * GRAM, unit: 'g', sel: true,
        tip: 'Ziehe zuerst die Hülle ab. Verteile dann den Rest auf alle Blätter.', sol: `${num(total)} g − ${cover} g = ${num(n * each)} g. ${num(n * each)} g : ${n} = ${each} g.`,
        traps: [[Math.round(total * GRAM / n), 'Du hast die Hülle mit auf die Blätter verteilt. Ziehe sie zuerst ab.'], [n * each * GRAM, 'Das ist das Gewicht aller Blätter. Gefragt ist ein einziges Blatt.']],
      });
    },
  ];

  /* ======================= 3 Zeit ======================= */
  const T_PAIRS = [['h', 'min'], ['min', 's'], ['Tage', 'h']];
  const MIN = 60, H = 3600, DAY = 86400; // in s
  const span = (min) => mix(min * MIN, 'h', 'min');
  const zeiten = [
    (R) => {
      if (R.chance(0.4)) {
        const [hi, lo] = R.pick(T_PAIRS);
        return sameAs(R, 'gleich', 'Welche Angabe dauert genauso lang wie *?', R.int(2, 12), hi, lo);
      }
      const start = R.int(1, 9) * 60 + R.int(0, 11) * 5, dur = R.int(3, 23) * 5, end = start + dur;
      const fmt2 = (x) => Math.floor(x / 60) * 100 + (x % 60);
      return measure({
        k: 'uhren', q: 'Wie viele Minuten vergehen von der ersten bis zur zweiten Uhr? Es sind weniger als 2 Stunden.', base: dur * MIN, unit: 'min',
        pic: M.uhren([[Math.floor(start / 60), start % 60, 'Anfang'], [Math.floor(end / 60), end % 60, 'Ende']]),
        tip: 'Lies beide Uhren ab. Zähle dann erst bis zur nächsten vollen Stunde und von dort weiter.',
        sol: `Anfang ${clock(start)} Uhr, Ende ${clock(end)} Uhr: Das sind ${dur} min.`,
        traps: [[(fmt2(end) - fmt2(start)) * MIN, 'Eine Stunde hat 60 Minuten, nicht 100. Zähle über die volle Stunde in zwei Schritten.'], [((end % 60) - (start % 60) + 60) % 60 * MIN, 'Du hast nur den großen Zeiger verglichen und eine ganze Stunde vergessen.']],
      });
    },
    (R) => {
      if (R.chance(0.25)) return pairs(R, 'zeit', T_PAIRS);
      const [hi, lo] = R.pick(T_PAIRS), f = fac(hi) / fac(lo), n = R.int(2, hi === 'Tage' ? 10 : 25), down = R.chance(0.65), base = n * fac(hi);
      const from = down ? hi : lo, to = down ? lo : hi;
      return measure({
        k: 'um', q: `Wandle um: ${qs(base, from)} = ? ${to}`, base, unit: to,
        tip: `1 ${uw(hi, fac(hi))} = ${f} ${lo}. In die kleinere Einheit wird mal genommen, in die größere geteilt.`,
        sol: down ? `${n} · ${f} = ${num(n * f)}, also ${qs(base, to)}.` : `${num(n * f)} : ${f} = ${n}, also ${qs(base, to)}.`,
        traps: [
          [(down ? n * 100 : n * f / 100) * fac(to), `Bei der Zeit ist die Umrechnungszahl ${f}, nicht 100.`],
          [(down ? n : n * f) * fac(to), 'Du hast nur die Einheit ausgetauscht. Die Zahl muss sich auch ändern.'],
        ],
      });
    },
    (R) => {
      const [hi, lo] = R.pick(T_PAIRS), f = fac(hi) / fac(lo), a = R.int(1, hi === 'Tage' ? 6 : 12), r = R.int(1, f - 1), base = a * fac(hi) + r * fac(lo);
      if (R.chance(0.5)) {
        return measure({
          k: 'gemischt', q: `Wandle um: ${mix(base, hi, lo)} = ? ${lo}`, base, unit: lo,
          tip: `1 ${uw(hi, fac(hi))} = ${f} ${lo}. Wandle zuerst den großen Teil um und zähle den Rest dazu.`, sol: `${a} · ${f} ${lo} = ${num(a * f)} ${lo}, dazu ${r} ${lo}: ${num(a * f + r)} ${lo}.`,
          traps: [[(a * 100 + r) * fac(lo), `Bei der Zeit ist die Umrechnungszahl ${f}, nicht 100.`], [(a + r) * fac(lo), `Du hast ${a} und ${r} einfach addiert. Erst umwandeln, dann addieren.`], [a * fac(hi), `Du hast die ${r} ${lo} am Ende vergessen.`]],
        });
      }
      return split({
        k: 'teilen-auf', q: `Wandle um: ${qs(base, lo)} = ?\u00a0${hi} ?\u00a0${lo}`, base, hi, lo,
        tip: `Wie oft passen ${f} ${lo} hinein? Der Rest bleibt in ${lo}.`, sol: `${num(a * f + r)} ${lo} = ${a} · ${f} ${lo} + ${r} ${lo}, also ${mix(base, hi, lo)}.`,
        traps: [[Math.floor((a * f + r) / 100) * fac(hi) + ((a * f + r) % 100) * fac(lo), `Bei der Zeit ist die Umrechnungszahl ${f}, nicht 100.`]],
      });
    },
    (R) => {
      if (R.chance(0.65)) {
        const start = R.int(6, 17) * 60 + R.int(1, 11) * 5;
        let dur = R.int(70, 330);
        if ((start % 60) + (dur % 60) < 60 && R.chance(0.7)) dur += 60 - (dur % 60) + (60 - (start % 60)) - 5;
        if (dur % 60 === 0) dur += 5;
        const end = start + dur;
        const as100 = (x) => Math.floor(x / 60) * 100 + (x % 60), d = as100(end) - as100(start);
        return split({
          k: 'dauer', q: `Wie lange dauert es von ${clock(start)} Uhr bis ${clock(end)} Uhr?`, base: dur * MIN, hi: 'h', lo: 'min',
          tip: 'Gehe in Schritten: bis zur nächsten vollen Stunde, dann ganze Stunden, dann die restlichen Minuten.',
          sol: `Von ${clock(start)} Uhr bis ${clock(end)} Uhr sind es ${span(dur)}.`,
          traps: [[Math.floor(d / 100) * H + (d % 100) * MIN, 'Du hast die Uhrzeiten wie Kommazahlen abgezogen. Eine Stunde hat 60 Minuten, nicht 100.'], [dur * MIN + H, 'Eine Stunde zu viel: Die angefangene Stunde zählt erst, wenn sie voll ist.']],
        });
      }
      const a = R.int(1, 3), b = R.int(1, 5) * 10;
      const c = [a * 60 + b, a * 100 + b, a * 60 + b + 15, a * 60 + 5, (a + 1) * 60 - 5];
      const shown = [span(c[0]), qs(c[1] * MIN, 'min'), span(c[2]), qs(c[3] * MIN, 'min'), span(c[4])];
      const vals = [];
      R.sample([0, 1, 2, 3, 4], 5).forEach((i) => { if (vals.length < 4 && !vals.some((x) => x.base === c[i] * MIN)) vals.push({ base: c[i] * MIN, text: shown[i] }); });
      return sorted(R, 'zeit', 'ordnen', vals, 'min', ['kürzesten', 'längsten', 'kürzeste', 'längste']);
    },
    (R) => {
      const v = R.pick(['plus', 'minus', 'ende', 'mal', 'geteilt']);
      if (v === 'plus') {
        const x = R.int(1, 4) * 60 + R.int(6, 11) * 5, y = R.int(1, 3) * 60 + R.int(6, 11) * 5, sum = x + y;
        const h = Math.floor(x / 60) + Math.floor(y / 60), m = (x % 60) + (y % 60);
        return split({
          k: 'plus', q: `Rechne: ${span(x)} + ${span(y)} = ?`, base: sum * MIN, hi: 'h', lo: 'min',
          tip: 'Addiere Stunden und Minuten getrennt. Ab 60 Minuten wird daraus eine Stunde.', sol: `${h} h ${m} min = ${span(sum)}.`,
          traps: [[(h + Math.floor(m / 100)) * H + (m % 100) * MIN, '60 Minuten sind schon eine Stunde, nicht erst 100.'], [h * H + (m - 60) * MIN, 'Du hast die neue Stunde aus den Minuten vergessen.']],
        });
      }
      if (v === 'minus') {
        const x = R.int(3, 6) * 60 + R.int(0, 5) * 5, y = R.int(1, 2) * 60 + R.int(7, 11) * 5, d = x - y;
        return measure({
          k: 'minus', q: `Rechne: ${span(x)} − ${span(y)} = ? min`, base: d * MIN, unit: 'min',
          tip: 'Wandle beide Zeiten in Minuten um. Rechne dann.', sol: `${x} min − ${y} min = ${d} min = ${span(d)}.`,
          traps: [[(x + y) * MIN, 'Hier wird abgezogen, nicht addiert.'], [(d + 40) * MIN, 'Eine Stunde hat 60 Minuten, nicht 100.']],
        });
      }
      if (v === 'ende') {
        const start = R.int(9, 19) * 60 + R.int(3, 11) * 5, dur = R.int(1, 2) * 60 + R.int(5, 11) * 5, end = start + dur;
        return clockTime({
          k: 'ende', q: `Ein Film beginnt um ${clock(start)} Uhr und dauert ${span(dur)}. Wann ist er zu Ende?`, min: end,
          tip: 'Zähle zuerst die ganzen Stunden dazu, dann die Minuten. Über die volle Stunde geht es in die nächste.', sol: `${clock(start)} Uhr + ${span(dur)} = ${clock(end)} Uhr.`,
          traps: ((start % 60) + (dur % 60) >= 60 ? [[end - 60, 'Die Minuten gehen über die volle Stunde: Dann ist es eine Stunde später.']] : [])
            .concat([[start - dur, 'Die Dauer wird zur Anfangszeit dazugezählt.']]),
        });
      }
      if (v === 'mal') {
        const n = R.int(3, 9), x = R.int(3, 11) * 5;
        return measure({
          k: 'mal', q: `Rechne: ${n} · ${x} min = ? min`, base: n * x * MIN, unit: 'min',
          tip: 'Nimm die Minuten so oft, wie die erste Zahl sagt. Die Antwort bleibt in Minuten.', sol: `${n} · ${x} min = ${n * x} min = ${span(n * x)}.`,
          traps: [[(n + x) * MIN, 'Hier wird malgenommen, nicht addiert.']],
        });
      }
      const [hours, n] = R.pick([[1, 2], [1, 3], [1, 4], [1, 5], [1, 6], [2, 3], [2, 4], [2, 5], [2, 6], [2, 8], [3, 4], [3, 5], [3, 6], [3, 9], [4, 5], [4, 6], [4, 8], [5, 6], [6, 8], [7, 12]]);
      const each = hours * 60 / n;
      return measure({
        k: 'geteilt', q: `Rechne: ${hours} h : ${n} = ? min`, base: each * MIN, unit: 'min',
        tip: 'Wandle die Stunden zuerst in Minuten um, dann teile.', sol: `${hours} h = ${hours * 60} min. ${hours * 60} min : ${n} = ${each} min.`,
        traps: [[Math.round(hours * 100 / n) * MIN, 'Eine Stunde hat 60 Minuten, nicht 100.']],
      });
    },
    (R) => {
      const start = R.pick([450, 465, 480, 485, 495]), n = R.int(3, 6), m = R.int(1, 2), p = R.pick([10, 15, 20]), end = start + n * 45 + m * p;
      return clockTime({
        k: 'plan', q: `Der Unterricht beginnt um ${clock(start)} Uhr. Es folgen ${n} Unterrichtsstunden zu je 45 min und ${m === 1 ? `eine Pause von ${p} min` : `${m} Pausen zu je ${p} min`}. Wann ist Schluss?`, min: end,
        tip: 'Rechne erst, wie viele Minuten alles zusammen dauert. Wandle dann in Stunden und Minuten um.', sol: `${n} · 45 min + ${m} · ${p} min = ${n * 45 + m * p} min = ${span(n * 45 + m * p)}. Schluss ist um ${clock(end)} Uhr.`,
        traps: [[start + n * 45, 'Du hast die Pausen vergessen.'], [start + n * 60 + m * p, 'Eine Unterrichtsstunde dauert hier 45 min, nicht 60 min.'], [start + 45 + m * p, `Es sind ${n} Unterrichtsstunden, nicht nur eine.`]],
      });
    },
    (R) => {
      const [perMin, unitTime] = R.pick([[15, 1], [20, 1], [12, 1], [24, 1], [30, 1], [18, 1], [25, 1]]);
      const t1 = R.int(2, 4) * unitTime, n1 = perMin * t1;
      let t2 = R.int(5, 19);
      if (t2 === t1) t2 += 1;
      const n2 = perMin * t2;
      return measure({
        k: 'dreisatz', q: `Ein Drucker schafft ${n1} Seiten in ${t1} min. Wie viele Minuten braucht er für ${n2} Seiten?`, base: t2 * MIN, unit: 'min',
        tip: 'Wie viele Seiten schafft er in 1 min? Wie oft passt das in die neue Seitenzahl?', sol: `In 1 min: ${n1} : ${t1} = ${perMin} Seiten. ${n2} : ${perMin} = ${t2}, also ${t2} min.`,
        traps: [[(t1 + n2 - n1) * MIN, 'Du hast nur den Unterschied dazugerechnet. Beim Dreisatz wird mal und geteilt gerechnet.'], [perMin * MIN, 'Das ist die Seitenzahl für 1 Minute. Gefragt ist die Zeit für alle Seiten.'], [n2 * t1 * MIN, 'Teile zuerst durch die Seitenzahl, die du schon kennst.']],
      });
    },
    (R) => {
      if (R.chance(0.6)) {
        const start = R.int(19, 23) * 60 + R.int(1, 59), end = R.int(4, 8) * 60 + R.int(0, 59), dur = 24 * 60 - start + end;
        const as100 = (x) => Math.floor(x / 60) * 100 + (x % 60), d = 2400 - as100(start) + as100(end);
        return split({
          k: 'nacht', q: `Ein Nachtzug fährt um ${clock(start)} Uhr ab und kommt am nächsten Morgen um ${clock(end)} Uhr an. Wie lange ist er unterwegs?`, base: dur * MIN, hi: 'h', lo: 'min',
          tip: 'Teile den Weg der Uhr in zwei Stücke: bis Mitternacht (24:00 Uhr) und danach.', sol: `Bis Mitternacht ${span(24 * 60 - start)}, danach ${span(end)}. Zusammen ${span(dur)}.`,
          traps: [[Math.floor(d / 100) * H + (d % 100) * MIN, 'Eine Stunde hat 60 Minuten, nicht 100.'], [Math.abs(start - end) * MIN, 'Der Zug fährt über Mitternacht: Rechne bis 24:00 Uhr und dann weiter.']],
        });
      }
      const n = R.int(12, 20) * 5, q = R.pick([H, 2 * H, DAY, 30 * MIN, 12 * H]), min = q / MIN, total = n * min;
      const qt = q >= DAY ? '1 Tag' : q >= H ? qs(q, 'h') : qs(q, 'min');
      return count({
        k: 'herz', q: `Ein Herz schlägt ${n}-mal in 1 min. Wie oft schlägt es dann in ${qt}?`, n: total,
        tip: 'Wie viele Minuten hat die angegebene Zeit? So oft kommen die Schläge einer Minute vor.', sol: `${qt === `${num(min)} min` ? '' : `${qt} = ${num(min)} min. `}${num(min)} · ${n} = ${num(total)}.`,
        traps: q < H ? [] : [[n * (q / H), 'Rechne die Zeit erst in Minuten um: 1 h = 60 min.'], [n * 100 * (q / H), 'Eine Stunde hat 60 Minuten, nicht 100.']],
      });
    },
  ];

  /* ======================= 4 Geld ======================= */
  const EUR = 100;
  const money = (ct) => qs(ct, ct % EUR === 0 || ct >= EUR ? '€' : 'ct');
  const PIECES = [2000, 1000, 500, 200, 100, 50, 20, 10, 5];
  const geld = [
    (R) => {
      const list = R.sample(PIECES, R.int(3, 5));
      if (R.chance(0.5)) list.push(R.pick([200, 100, 50, 20, 10]));
      list.sort((a, b) => b - a);
      if (list[0] < EUR) list.unshift(EUR);
      const sum = list.reduce((s, x) => s + x, 0);
      const labels = list.map((x) => (x >= EUR ? x / EUR + ' €' : x + ' ct'));
      const bare = list.reduce((s, x) => s + (x >= EUR ? x / EUR : x), 0);
      return measure({
        k: 'muenzen', q: 'Wie viel Geld liegt hier? Gib den Betrag in ct an.', base: sum, unit: 'ct', pic: M.geld(labels),
        tip: 'Rechne jeden Euro als 100 ct. Zähle von den großen Stücken zu den kleinen.', sol: `${labels.join(' + ')} = ${num(sum)} ct.`,
        traps: [[bare, 'Du hast Euro und Cent wie dieselbe Einheit zusammengezählt. 1 € = 100 ct.'], [list.filter((x) => x < EUR).reduce((s, x) => s + x, 0), 'Die Euro-Stücke fehlen noch.'], [list.filter((x) => x >= EUR).reduce((s, x) => s + x, 0), 'Die Cent-Stücke fehlen noch.']],
      });
    },
    (R) => {
      const v = R.pick(['down', 'up', 'comma', 'match']);
      if (v === 'match') {
        const vals = [];
        while (vals.length < 3) { const x = R.pick([R.int(2, 9) * 100, R.int(2, 9) * 10, R.int(2, 9), R.int(1, 9) * 100 + R.int(1, 9)]); if (!vals.includes(x)) vals.push(x); }
        const left = vals.map((x, i) => ({ v: 'l' + i, text: qs(x, '€') })), right = vals.map((x, i) => ({ v: 'r' + i, text: qs(x, 'ct') }));
        let other = vals[0] * 10;
        while (vals.includes(other)) other += 1;
        right.push({ v: 'x', text: qs(other, 'ct') });
        const a = {}, why = {};
        vals.forEach((x, i) => {
          a['l' + i] = 'r' + i;
          why['l' + i] = x % EUR ? `1 € = 100 ct: Bei ${qs(x, '€')} zählen die zwei Stellen hinter dem Komma als Cent, die Euro davor je 100 ct.` : `1 € = 100 ct: Nimm die Zahl der Euro bei ${qs(x, '€')} mal 100.`;
        });
        return finish({ type: 'match', k: 'paare', q: 'Was ist gleich viel Geld? Ordne zu. Eine Angabe bleibt übrig.', left, right, a, why, reuse: false, tip: '1 € = 100 ct. Nach dem Komma stehen die Cent immer mit zwei Stellen.', sol: 'Euro mal 100 ergibt die Cent.' });
      }
      const cents = v === 'comma' ? R.int(1, 39) * 100 + R.int(1, 99) : R.int(2, 90) * 100;
      const from = v === 'up' || v === 'comma' ? 'ct' : '€', to = from === 'ct' ? '€' : 'ct';
      return measure({
        k: 'um', q: `Wandle um: ${qs(cents, from)} = ? ${to}`, base: cents, unit: to,
        tip: '1 € = 100 ct. Von € zu ct mal 100, von ct zu € durch 100.', sol: `${qs(cents, from)} = ${qs(cents, to)}.`,
        traps: [[from === 'ct' ? cents * EUR : cents / EUR, 'Du hast nur die Einheit ausgetauscht. Die Zahl muss sich auch ändern.']],
      });
    },
    (R) => {
      const e = R.int(1, 39), c = R.chance(0.45) ? R.int(1, 9) : R.int(10, 99), v = R.pick(['down', 'comma', 'split']);
      if (v === 'down') return mixedDown('gemischt', e, c, '€', 'ct');
      if (v === 'comma') return commaUp('komma', e, c, '€', 'ct');
      const base = e * EUR + c;
      return split({ k: 'teilen-auf', q: `Wandle um: ${qs(base, 'ct')} = ?\u00a0€ ?\u00a0ct`, base, hi: '€', lo: 'ct', tip: 'Jeweils 100 ct sind 1 €. Der Rest bleibt in ct.', sol: `${num(base)} ct = ${e} € ${c} ct.` });
    },
    (R) => {
      if (R.chance(0.6)) {
        const e = R.int(1, 7), d = R.int(3, 8);
        const c = [e * 100 + d * 10, e * 100 + (d - 1) * 10 + 4, e * 100 + d, e * 100 + d * 10 + 5, e * 100 + (d - 2) * 10 + 9];
        const shown = [qs(c[0], '€'), qs(c[1], '€'), mix(c[2], '€', 'ct'), qs(c[3], 'ct'), qs(c[4], '€')];
        const idx = [0, 1].concat(R.sample([2, 3, 4], 2));
        return sorted(R, 'geld', 'ordnen', R.shuffle(idx).map((i) => ({ base: c[i], text: shown[i] })), 'ct', ['kleinsten', 'größten', 'kleinste', 'größte']);
      }
      const x = R.int(3, 19) * 100 + R.int(1, 19) * 5, y = R.int(1, 2) * 100 + R.int(1, 19) * 5, minus = R.chance(0.5), res = minus ? x - y : x + y;
      return measure({
        k: minus ? 'minus' : 'plus', q: `Rechne: ${qs(x, '€')} ${minus ? '−' : '+'} ${R.chance(0.5) ? qs(y, 'ct') : mix(y, '€', 'ct')} = ?`, base: res, unit: '€', sel: true,
        tip: 'Komma unter Komma – oder alles in ct umwandeln und dann rechnen.', sol: `${num(x)} ct ${minus ? '−' : '+'} ${num(y)} ct = ${num(res)} ct = ${qs(res, '€')}.`,
        traps: [[minus ? x + y : x - y, minus ? 'Hier wird abgezogen, nicht addiert.' : 'Hier wird addiert, nicht abgezogen.']],
      });
    },
    (R) => {
      const [name, lo, hi] = R.pick([['Hefte', 13, 29], ['Stifte', 9, 24], ['Brezeln', 11, 22], ['Sticker', 5, 19]]);
      const n = R.int(3, 8), p = R.int(lo, hi) * 5, cost = n * p, note = [500, 1000, 2000, 5000].find((x) => x > cost);
      return measure({
        k: 'rueckgeld', q: `Du kaufst ${n} ${name} zu je ${money(p)} und bezahlst mit ${money(note)}. Wie viel Geld bekommst du zurück?`, base: note - cost, unit: '€', sel: true,
        tip: 'Erst den Preis für alle ausrechnen (in ct), dann vom bezahlten Betrag abziehen.', sol: `${n} · ${p} ct = ${num(cost)} ct. ${num(note)} ct − ${num(cost)} ct = ${num(note - cost)} ct = ${qs(note - cost, '€')}.`,
        traps: [[cost, 'Das ist der Preis. Gefragt ist das Rückgeld.'], [note - p, `Du hast nur ein Stück bezahlt. Es sind ${n}.`], [note + cost, 'Das Rückgeld ist der Unterschied: ziehe ab.']],
      });
    },
    (R) => {
      const n = R.int(2, 6), m = R.int(2, 5), p1 = R.int(9, 22) * 5, p2 = R.int(19, 45) * 5, sum = n * p1 + m * p2;
      return measure({
        k: 'einkauf', q: `Du kaufst ${n} Brezeln zu je ${money(p1)} und ${m} Säfte zu je ${money(p2)}. Wie viel bezahlst du zusammen?`, base: sum, unit: '€', sel: true,
        tip: 'Rechne jede Sorte für sich in ct aus und addiere dann.', sol: `${n} · ${p1} ct + ${m} · ${p2} ct = ${num(n * p1)} ct + ${num(m * p2)} ct = ${qs(sum, '€')}.`,
        traps: [[p1 + p2, 'Das ist je eine Brezel und ein Saft. Achte auf die Anzahlen.'], [(n + m) * (p1 + p2), 'Nimm jede Anzahl nur mit ihrem eigenen Preis mal.'], [n * p2 + m * p1, 'Du hast die beiden Anzahlen vertauscht.']],
      });
    },
    (R) => {
      const [name, lo, hi] = R.pick([['Eintrittskarten', 13, 29], ['Kinokarten', 15, 27], ['Fahrkarten', 7, 19]]);
      const { g, n1, n2 } = twoCounts(R), pg = R.int(lo, hi) * g * 25, v1 = (n1 / g) * pg, res = (n2 / g) * pg;
      return measure({
        k: 'dreisatz', q: `${n1} ${name} kosten zusammen ${money(v1)}. Wie viel kosten ${n2} ${name}?`, base: res, unit: '€', sel: true,
        tip: `Du musst nicht auf 1 Karte schließen: Welche Anzahl steckt in ${n1} und in ${n2}?`,
        sol: `${g} Karten: ${qs(v1, '€')} : ${n1 / g} = ${qs(pg, '€')}. ${n2} Karten: ${n2 / g} · ${qs(pg, '€')} = ${qs(res, '€')}.`,
        traps: ruleTraps(v1, n1, n2, EUR).concat([[pg, `Das ist der Preis für ${g} Karten. Gefragt sind ${n2} Karten.`]]),
      });
    },
    (R) => {
      if (R.chance(0.5)) {
        const name = R.pick(['Stifte', 'Radiergummis', 'Hefte', 'Kerzen', 'Muffins', 'Lose']);
        const counts = R.sample([2, 3, 4, 5, 6, 8, 10], 3);
        const units = R.sample([4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14], 3).map((x) => x * 5);
        const best = units.indexOf(Math.min(...units));
        const offers = counts.map((n, i) => ({ n, price: n * units[i], unit: units[i] }));
        const options = offers.map((o, i) => ({ v: 'a' + i, text: `${o.n} ${name} für ${money(o.price)}`, why: i === best ? null : `Hier kostet 1 Stück ${o.unit} ct. Bei einem anderen Angebot ist es weniger. Vergleiche den Preis für 1 Stück, nicht den ganzen Preis.` }));
        return finish({
          type: 'choice', k: 'angebot', q: `Gleiche ${name}: Bei welchem Angebot kostet ein einzelnes Stück am wenigsten?`, options, a: 'a' + best,
          tip: 'Rechne für jedes Angebot den Preis für 1 Stück in ct aus.', sol: offers.map((o) => `${num(o.price)} ct : ${o.n} = ${o.unit} ct`).join('; ') + '.',
        });
      }
      const n1 = R.pick([1, 2, 3]), k = R.int(2, 4), n2 = n1 === 1 ? k * 2 : n1 * k, per = R.int(9, 19) * 5, p1 = n1 * per, p2 = n2 * per - R.int(2, 12) * 5, save = (n2 / n1) * p1 - p2;
      return measure({
        k: 'sparen', q: `${n1 === 1 ? '1 Joghurt kostet' : n1 + ' Joghurts kosten'} ${money(p1)}. Im Angebot gibt es ${n2} Joghurts für ${money(p2)}. Wie viel sparst du mit dem Angebot?`, base: save, unit: 'ct', sel: true, units: UNITS.geld,
        tip: `Wie viel kosten ${n2} Joghurts zum normalen Preis? Vergleiche dann mit dem Angebot.`, sol: `Normal: ${n2} Joghurts = ${n2 / n1} · ${p1} ct = ${num((n2 / n1) * p1)} ct. Ersparnis: ${num((n2 / n1) * p1)} ct − ${num(p2)} ct = ${num(save)} ct.`,
        traps: [[(n2 / n1) * p1, 'Das ist der normale Preis. Gefragt ist, wie viel du sparst.'], [Math.abs(p2 - p1), 'Vergleiche gleich viele Joghurts: erst den normalen Preis für alle Joghurts aus dem Angebot ausrechnen.']],
      });
    },
  ];

  /* ======================= 5 Schätzen (gepflegte Daten) ======================= */
  /* [id, Frage nach dem Ding, richtige Größe, drei falsche, Vergleichsgröße, Kurzname] */
  const EST_LAENGE = [
    ['tuer', 'Wie hoch ist eine Zimmertür?', '2 m', ['20 cm', '20 m', '2 km'], 'Ein erwachsener Mensch passt aufrecht hindurch.', 'Höhe einer Zimmertür'],
    ['stift', 'Wie lang ist ein neuer Bleistift?', '18 cm', ['18 mm', '18 m', '80 cm'], 'Er passt gut in ein Federmäppchen.', 'Länge eines neuen Bleistifts'],
    ['ameise', 'Wie lang ist eine Ameise?', '5 mm', ['5 cm', '5 m', '50 cm'], 'Sie ist viel kleiner als ein Fingernagel.', 'Länge einer Ameise'],
    ['bett', 'Wie lang ist ein Bett für Erwachsene?', '2 m', ['2 dm', '20 m', '50 cm'], 'Ein erwachsener Mensch kann ausgestreckt darauf liegen.', 'Länge eines Bettes für Erwachsene'],
    ['heft', 'Wie breit ist ein Schulheft in Format A4?', '21 cm', ['21 mm', '21 m', '2 m'], 'Ein A4-Heft ist schmaler als dein Unterarm lang ist.', 'Breite eines A4-Hefts'],
    ['daumen', 'Wie breit ist dein Daumennagel?', '1 cm', ['1 mm', '1 m', '1 km'], 'Das ist eine gute Vorstellung für 1 Zentimeter.', 'Breite eines Daumennagels'],
    ['tafel', 'Wie breit ist eine große Tafel im Klassenzimmer?', '3 m', ['30 cm', '30 m', '3 km'], 'Mehrere Kinder können nebeneinander daran schreiben.', 'Breite einer großen Schultafel'],
    ['muenze', 'Wie dick ist eine 1-Euro-Münze?', '2 mm', ['2 cm', '2 dm', '2 m'], 'Sie ist sehr flach.', 'Dicke einer 1-Euro-Münze'],
    ['bus', 'Wie lang ist ein Linienbus?', '12 m', ['12 cm', '120 m', '12 km'], 'Er ist etwa so lang wie drei Autos hintereinander.', 'Länge eines Linienbusses'],
    ['schritt', 'Wie lang ist ein großer Schritt eines Erwachsenen?', '1 m', ['1 cm', '10 m', '1 km'], 'Ein Erwachsener ist ungefähr 1 m 70 cm groß. Ein großer Schritt ist etwas mehr als halb so lang.', 'Länge eines großen Schritts'],
    ['schuh', 'Wie lang ist der Schuh eines Zehnjährigen?', '22 cm', ['22 mm', '2 m', '22 m'], 'Ein Kinderschuh ist etwa so lang wie ein Heft breit ist.', 'Länge eines Kinderschuhs'],
    ['baum', 'Wie hoch ist ein ausgewachsener Laubbaum?', '20 m', ['20 cm', '2 km', '20 km'], 'Er ist höher als ein Haus mit drei Stockwerken.', 'Höhe eines großen Laubbaums'],
  ];
  const EST_MASSE = [
    ['apfel', 'Wie schwer ist ein Apfel?', '150 g', ['150 mg', '15 kg', '150 kg'], 'Sechs bis sieben Äpfel wiegen zusammen etwa 1 kg.', 'Gewicht eines Apfels'],
    ['mehl', 'Wie schwer ist eine übliche Packung Mehl?', '1 kg', ['1 g', '100 kg', '1 t'], 'So eine Packung trägt man leicht in einer Hand.', 'Gewicht einer Packung Mehl'],
    ['auto', 'Wie schwer ist ein Auto?', '1 t', ['1 kg', '10 kg', '100 t'], 'Ein Auto wiegt so viel wie viele Erwachsene zusammen.', 'Gewicht eines Autos'],
    ['kind', 'Wie schwer ist ein zehnjähriges Kind?', '35 kg', ['35 g', '350 kg', '3 t'], 'Ein Erwachsener kann das Kind noch hochheben.', 'Gewicht eines Zehnjährigen'],
    ['brief', 'Wie schwer ist ein Brief mit einem Blatt?', '10 g', ['10 mg', '10 kg', '1 t'], 'Ein Blatt Papier wiegt etwa 5 g.', 'Gewicht eines Briefs mit einem Blatt'],
    ['elefant', 'Wie schwer ist ein ausgewachsener Elefant?', '5 t', ['5 kg', '50 kg', '500 t'], 'Er wiegt so viel wie mehrere Autos.', 'Gewicht eines Elefanten'],
    ['ei', 'Wie schwer ist ein Hühnerei?', '60 g', ['60 mg', '6 kg', '600 g'], 'Ungefähr 17 Eier wiegen 1 kg.', 'Gewicht eines Hühnereis'],
    ['ranzen', 'Wie schwer ist ein gepackter Schulranzen?', '5 kg', ['5 g', '50 kg', '500 kg'], 'Er wiegt wie mehrere Packungen Mehl.', 'Gewicht eines gepackten Schulranzens'],
    ['schoko', 'Wie schwer ist eine Tafel Schokolade?', '100 g', ['1 g', '10 kg', '100 mg'], 'Zehn Tafeln wiegen zusammen 1 kg.', 'Gewicht einer Tafel Schokolade'],
    ['lkw', 'Wie schwer darf ein großer beladener Lastwagen sein?', '40 t', ['40 kg', '400 kg', '4.000 t'], 'Er wiegt so viel wie viele Autos zusammen.', 'Gewicht eines großen beladenen Lastwagens'],
    ['muecke', 'Wie schwer ist eine Stechmücke?', '2 mg', ['2 g', '2 kg', '200 g'], 'Sie ist so leicht, dass man sie kaum spürt.', 'Gewicht einer Stechmücke'],
    ['fahrrad', 'Wie schwer ist ein Kinderfahrrad?', '12 kg', ['12 g', '120 kg', '12 t'], 'Du kannst es kurz anheben.', 'Gewicht eines Kinderfahrrads'],
  ];
  const EST_ZEIT = [
    ['blink', 'Wie lange dauert ein Lidschlag?', 'weniger als 1 s', ['etwa 10 s', 'etwa 1 min', 'etwa 1 h'], 'Ein Lidschlag ist schneller, als du „eins“ sagen kannst.', 'Ein Lidschlag'],
    ['zahn', 'Wie lange soll man Zähne putzen?', '2 min', ['2 s', '2 h', '20 h'], 'Ein kurzes Lied ist etwa so lang.', 'Zähne putzen'],
    ['stunde', 'Wie lange dauert eine Unterrichtsstunde?', '45 min', ['45 s', '45 h', '4 min'], 'Sie ist etwas kürzer als eine ganze Stunde.', 'Eine Unterrichtsstunde'],
    ['schlaf', 'Wie lange schläft ein Kind in einer Nacht?', '10 h', ['10 min', '100 h', '1 h'], 'Von abends bis morgens vergehen viele Stunden.', 'Nachtschlaf eines Kindes'],
    ['100m', 'Wie lange braucht ein Kind für einen 100-m-Lauf?', '18 s', ['2 s', '18 min', '1 h'], 'Beim Sprint zählt man nur wenige Sekunden.', '100-m-Lauf eines Kindes'],
    ['film', 'Wie lange dauert ein Spielfilm im Kino?', '100 min', ['100 s', '10 h', '10 min'], 'Er ist länger als eine Stunde, aber kürzer als ein Schultag.', 'Ein Spielfilm im Kino'],
    ['ferien', 'Wie lange dauern die Sommerferien in Bayern ungefähr?', '6 Wochen', ['6 Tage', '6 h', '6 Jahre'], 'Sie gehen von Ende Juli oder Anfang August bis in den September.', 'Sommerferien in Bayern'],
    ['ei-kochen', 'Wie lange kocht man ein weiches Frühstücksei?', '5 min', ['5 s', '5 h', '50 min'], 'Das ist kürzer als eine Pause.', 'Ein weiches Ei kochen'],
    ['flug', 'Wie lange fliegt ein Flugzeug von München nach Berlin?', '1 h', ['1 min', '1 s', '1 Tag'], 'Mit dem Zug dauert die Strecke mehrere Stunden, das Flugzeug ist viel schneller.', 'Flug von München nach Berlin'],
    ['treppe', 'Wie lange brauchst du für eine Treppe mit 15 Stufen?', '10 s', ['10 min', '1 h', '10 h'], 'Du kannst dabei etwa bis zehn zählen.', 'Eine Treppe mit 15 Stufen'],
    ['brot', 'Wie lange bäckt ein Brot im Ofen?', '1 h', ['1 min', '10 s', '1 Tag'], 'Länger als ein Ei kochen, kürzer als ein halber Tag.', 'Ein Brot backen'],
    ['pause', 'Wie lange dauert eine große Pause?', '20 min', ['20 s', '20 h', '2 min'], 'Man kann in Ruhe essen und noch spielen.', 'Eine große Pause'],
  ];
  const EST_WEIT = [
    ['schulweg', 'Wie weit ist ein Schulweg, für den man zu Fuß 15 Minuten braucht?', '1 km', ['1 m', '100 km', '10 cm'], 'Zu Fuß schafft man in 1 Stunde etwa 4 bis 5 km.'],
    ['fussball', 'Wie lang ist ein großes Fußballfeld?', '100 m', ['10 cm', '10 m', '100 km'], 'Ein 100-m-Lauf passt gerade darauf.'],
    ['mb', 'Wie weit ist es ungefähr von München nach Berlin (mit dem Auto)?', '600 km', ['600 m', '6 km', '6.000 km'], 'Mit dem Auto ist man viele Stunden unterwegs.'],
    ['berg', 'Wie hoch ist ungefähr die Zugspitze?', '3.000 m', ['30 m', '300 km', '30 cm'], 'Sie ist der höchste Berg Deutschlands, viel höher als jeder Kirchturm.'],
    ['kirche', 'Wie hoch ist ein hoher Kirchturm?', '80 m', ['8 cm', '8 km', '800 km'], 'Das sind ungefähr 25 Stockwerke übereinander.'],
    ['rad', 'Wie weit kann man in 1 Stunde gemütlich Rad fahren?', '15 km', ['15 m', '1.500 km', '15 cm'], 'Mit dem Rad ist man etwa dreimal so schnell wie zu Fuß.'],
    ['bahn', 'Wie lang ist eine Runde auf der Laufbahn eines Sportplatzes?', '400 m', ['4 m', '40 cm', '400 km'], 'Zweieinhalb Runden sind 1 km.'],
    ['klasse', 'Wie lang ist ein Klassenzimmer?', '9 m', ['9 cm', '900 m', '9 km'], 'Ein paar große Schritte reichen von Wand zu Wand.'],
    ['haus', 'Wie hoch ist ein Haus mit zwei Stockwerken und Dach?', '8 m', ['8 cm', '80 cm', '8 km'], 'Ein Stockwerk ist etwa 3 m hoch.'],
    ['donau', 'Wie breit ist ein großer Fluss wie die Donau in Bayern ungefähr?', '100 m', ['10 cm', '1 m', '100 km'], 'Über den Fluss führt eine Brücke, die man zu Fuß leicht überquert.'],
    ['erde', 'Wie lang ist eine Reise einmal um die Erde am Äquator?', '40.000 km', ['400 m', '40 km', '40 m'], 'Selbst ein Flugzeug braucht dafür fast zwei Tage.'],
    ['mond', 'Wie weit ist der Mond von der Erde entfernt?', '380.000 km', ['380 m', '38 km', '380 cm'], 'Er ist viel weiter weg als jeder Ort auf der Erde.'],
  ];
  /* Einheit wählen: [id, Satz mit [[0]], richtige Einheit, Einheiten zur Wahl, Vergleich] */
  const EST_UNIT = [
    ['tuer', 'Eine Tür ist ungefähr 2 [[0]] hoch.', 'm', ['mm', 'cm', 'm', 'km'], 'Stell dir die Tür neben einem Erwachsenen vor.'],
    ['ameise', 'Eine Ameise ist ungefähr 5 [[0]] lang.', 'mm', ['mm', 'cm', 'm', 'km'], 'Sie ist viel kleiner als ein Fingernagel.'],
    ['auto', 'Ein Auto wiegt ungefähr 1 [[0]].', 't', ['mg', 'g', 'kg', 't'], 'So viel wie viele Erwachsene zusammen.'],
    ['apfel', 'Ein Apfel wiegt ungefähr 150 [[0]].', 'g', ['mg', 'g', 'kg', 't'], 'Sechs bis sieben Äpfel ergeben 1 kg.'],
    ['putzen', 'Zähneputzen dauert ungefähr 2 [[0]].', 'min', ['s', 'min', 'h'], 'Ein kurzes Lied ist ähnlich lang.'],
    ['schlaf', 'Ein Kind schläft ungefähr 10 [[0]] pro Nacht.', 'h', ['s', 'min', 'h'], 'Von abends bis morgens vergehen viele Stunden.'],
    ['weg', 'Ein kurzer Schulweg ist ungefähr 1 [[0]] lang.', 'km', ['mm', 'cm', 'm', 'km'], 'Zu Fuß braucht man dafür etwa 15 Minuten.'],
    ['muecke', 'Eine Stechmücke wiegt ungefähr 2 [[0]].', 'mg', ['mg', 'g', 'kg', 't'], 'Man spürt sie kaum.'],
    ['heft', 'Ein Schulheft ist ungefähr 30 [[0]] hoch.', 'cm', ['mm', 'cm', 'm', 'km'], 'Es passt in den Ranzen.'],
    ['ranzen', 'Ein gepackter Schulranzen wiegt ungefähr 5 [[0]].', 'kg', ['mg', 'g', 'kg', 't'], 'Wie mehrere Packungen Mehl.'],
    ['lauf', 'Ein Sprint über 100 m dauert ungefähr 18 [[0]].', 's', ['s', 'min', 'h'], 'Man kann die Zeit fast mitzählen.'],
    ['brett', 'Eine Scheibe Brot ist ungefähr 1 [[0]] dick.', 'cm', ['mm', 'cm', 'm', 'km'], 'Das ist ungefähr so viel, wie ein Daumennagel breit ist.'],
  ];
  /* Überschlagen mit Vergleichsgröße: [id, Text mit {n}, Einheit, Wert je Stück (kleinste Einheit), von, bis, Schritt, ein Stück als Text] */
  const EST_CALC = [
    ['stock', 'Ein Stockwerk ist ungefähr 3 m hoch. Wie hoch ist ungefähr ein Haus mit {n} Stockwerken?', 'm', 3000, 2, 12, 1, '3 m'],
    ['blatt', 'Ein Blatt Papier wiegt ungefähr 5 g. Wie viel wiegen ungefähr {n} Blätter?', 'g', 5000, 100, 1000, 100, '5 g'],
    ['schritte', 'Ein Kinderschritt ist ungefähr 50 cm lang. Wie weit kommt ein Kind ungefähr mit {n} Schritten?', 'm', 500, 100, 2000, 100, '50 cm'],
    ['herz', 'Ein Herzschlag dauert ungefähr 1 s. Wie viele Minuten dauern ungefähr {n} Herzschläge?', 'min', 1, 120, 1200, 60, '1 s'],
    ['stufen', 'Eine Treppenstufe ist ungefähr 18 cm hoch. Wie hoch ist ungefähr eine Treppe mit {n} Stufen?', 'cm', 180, 10, 60, 5, '18 cm'],
    ['wasser', 'Eine volle 1-Liter-Flasche wiegt ungefähr 1 kg. Wie viel wiegen ungefähr {n} volle Flaschen?', 'kg', 1000000, 4, 30, 1, '1 kg'],
    ['buecher', 'Ein Schulbuch ist ungefähr 2 cm dick. Wie hoch ist ungefähr ein Stapel aus {n} Schulbüchern?', 'cm', 20, 6, 40, 2, '2 cm'],
    ['eier', 'Ein Ei wiegt ungefähr 60 g. Wie viel wiegen ungefähr {n} Eier?', 'g', 60000, 6, 30, 2, '60 g'],
  ];
  /* Tipps je Größenart. Keiner nennt ein Ding, nach dem gefragt wird. */
  const EST_TIP = {
    'l:': 'Vergleiche mit etwas, das du messen kannst: Ein Lineal in der Schultasche ist oft 30 cm lang, von der Türklinke bis zum Boden ist es ungefähr 1 m.',
    'm:': 'Vergleiche mit etwas, das du kennst: 1 Liter Wasser wiegt 1 kg, eine Büroklammer ungefähr 1 g.',
    'z:': 'Vergleiche mit etwas, das du kennst: Einmal ruhig „einundzwanzig“ sagen dauert ungefähr 1 s. 60 s sind 1 min, 60 min sind 1 h.',
    'w:': 'Denke an 1 m als großen Schritt: 1.000 davon sind 1 km. Ist die gesuchte Strecke kürzer oder viel länger?',
  };
  /* Begründung für eine falsche Angabe: zu groß oder zu klein (bzw. zu schwer, zu lang …), dazu etwas Bekanntes in genau dieser
     Größenordnung. Die Vergleichsdinge liegen nahe an der FALSCHEN Angabe und verraten die richtige deshalb nicht. */
  const SIZE = { mm: ['l', 1], cm: ['l', 10], dm: ['l', 100], m: ['l', 1000], km: ['l', 1e6], mg: ['m', 1], g: ['m', 1e3], kg: ['m', 1e6], t: ['m', 1e9],
    s: ['z', 1], min: ['z', 60], h: ['z', 3600], Tag: ['z', 86400], Tage: ['z', 86400], Wochen: ['z', 604800], Jahre: ['z', 31536000] };
  /** „etwa 4.000 t“ → { kind: 'm', v: in mm, mg oder s } */
  const sizeOf = (text) => { const [, n, u] = /([\d.]+) (\S+)$/.exec(text); return { kind: SIZE[u][0], v: Number(n.replace(/\./g, '')) * SIZE[u][1] }; };
  const LIKE = {
    l: [[1, 'Eine Scheckkarte ist ungefähr 1 mm dick.'], [10, 'Ein Fingernagel ist ungefähr 1 cm breit.'], [100, 'Deine Hand ist ungefähr 10 cm breit.'], [300, 'Ein langes Lineal ist 30 cm lang.'],
      [1000, 'Ein großer Schritt ist ungefähr 1 m lang.'], [3000, 'Ein Zimmer ist ungefähr 2 bis 3 m hoch.'], [10000, 'Ein Haus mit drei Stockwerken ist ungefähr 10 m hoch.'],
      [25000, 'Ein Schwimmbecken zum Trainieren ist oft 25 m lang.'], [100000, 'Ein Fußballfeld ist ungefähr 100 m lang.'], [400000, 'Eine Runde auf der Laufbahn ist 400 m lang.'],
      [1e6, 'Für 1 km geht man zu Fuß ungefähr eine Viertelstunde.'], [5e6, 'Für 5 km geht man zu Fuß ungefähr eine Stunde.'], [15e6, 'Mit dem Fahrrad schafft man in 1 Stunde ungefähr 15 km.'],
      [4e7, 'Für 40 km fährt ein Auto ungefähr eine halbe Stunde.'], [1e8, 'Für 100 km fährt ein Auto ungefähr eine Stunde auf der Autobahn.'], [3e8, 'Für 300 km fährt ein Auto ungefähr drei Stunden.'],
      [1e9, 'Für 1.000 km fährt ein Auto mehr als einen halben Tag.'], [65e8, 'Von München bis New York sind es durch die Luft ungefähr 6.500 km.']],
    m: [[20, 'Ein Reiskorn wiegt ungefähr 20 mg.'], [100, 'Fünf Reiskörner wiegen ungefähr 100 mg.'], [1000, 'Eine Büroklammer wiegt ungefähr 1 g.'], [10000, 'Zwei Blätter Papier wiegen ungefähr 10 g.'],
      [60000, 'Ein Ei wiegt ungefähr 60 g.'], [150000, 'Ein Apfel wiegt ungefähr 150 g.'], [1e6, 'Eine Packung Mehl wiegt 1 kg.'], [5e6, 'Ein gepackter Schulranzen wiegt ungefähr 5 kg.'],
      [15e6, 'Ein voller Kasten mit Wasserflaschen wiegt ungefähr 15 kg.'], [35e6, 'Ein Kind in der 5. Klasse wiegt ungefähr 35 kg.'], [150e6, 'Zwei Erwachsene wiegen zusammen ungefähr 150 kg.'],
      [500e6, 'Ein großes Pferd wiegt ungefähr 500 kg.'], [1e9, 'Ein kleines Auto wiegt ungefähr 1 t.'], [5e9, 'Ein Elefant wiegt ungefähr 5 t.'], [40e9, 'Ein voll beladener großer Lastwagen wiegt ungefähr 40 t.'],
      [1e11, 'Eine Lokomotive wiegt ungefähr 100 t.'], [5e11, 'Ein sehr großes Flugzeug wiegt beim Start ungefähr 500 t.'], [3e12, 'Ein langer Güterzug wiegt mehrere tausend Tonnen.']],
    z: [[1, 'Ruhig „einundzwanzig“ sagen dauert ungefähr 1 s.'], [10, 'In 10 s kannst du ruhig bis zehn zählen.'], [30, 'Gründlich die Hände waschen dauert ungefähr 30 s.'],
      [60, 'In 1 min schlägt dein Herz ungefähr 80-mal.'], [180, 'Ein Lied dauert ungefähr 3 min.'], [1200, 'Eine große Pause dauert ungefähr 20 min.'], [2700, 'Eine Unterrichtsstunde dauert 45 min.'],
      [7200, 'Ein langer Spielfilm dauert ungefähr 2 h.'], [18000, 'Ein Schulvormittag dauert ungefähr 5 h.'], [36000, 'Ein Kind schläft in einer Nacht ungefähr 10 h.'], [86400, 'Ein ganzer Tag hat 24 h.'],
      [172800, 'Ein Wochenende hat 2 Tage, das sind 48 h.'], [604800, 'Eine Woche hat 7 Tage, das sind 168 h.'], [94608000, 'Ein Jahr hat 365 Tage. Mehrere Jahre sind eine sehr lange Zeit.']],
  };
  const TOO = { l: ['zu groß', 'zu klein'], m: ['zu schwer', 'zu leicht'], z: ['zu lang', 'zu kurz'] };
  function whyNot(wrong, right) {
    const w = sizeOf(wrong), r = right.startsWith('weniger') ? { v: 0.5 } : sizeOf(right);
    const off = (x) => Math.max(x / w.v, w.v / x); // nächstes Vergleichsding nach dem Verhältnis, nicht nach dem Unterschied
    const like = LIKE[w.kind].reduce((best, x) => (off(x[0]) < off(best[0]) ? x : best));
    const much = Math.max(w.v / r.v, r.v / w.v) >= 10 ? 'viel ' : '';
    return `„${wrong}“ ist ${much}${TOO[w.kind][w.v > r.v ? 0 : 1]}. Zum Vergleich: ${like[1]}`;
  }
  const estChoice = (data, prefix) => (R, fix) => {
    let e = R.pick(data);
    if (fix.id) e = data.find((x) => prefix + x[0] === fix.id) || e;
    const [id, q, right, wrong, vgl] = e;
    const options = R.shuffle([right].concat(wrong)).map((x) => ({ v: x, text: x, why: x === right ? null : whyNot(x, right) }));
    return finish({ type: 'choice', k: 'schaetzen', id: prefix + id, q, options, a: right, tip: EST_TIP[prefix], sol: `${right}. ${vgl}` });
  };
  /** Größenordnung einer Angabe wie „150 g“ (in der kleinsten Einheit) */
  const estSize = (text) => { const p = Z.parse(text); return { kind: kindOf(p.unit), base: Z.toNumber(Z.mul(p.q, fac(p.unit))) }; };
  /* ---- Schätzen mit Rechenweg (Stufen 5 bis 8). wert: gerundeter Schätzwert als Zahl (Anzahl oder Wert in der kleinsten Einheit),
     zeig: als Text, probe: was eine falsche Zahl bedeuten würde (nennt den Schätzwert nicht). Falsche Zahlen liegen um das 10- oder
     100-Fache daneben: So ist die Antwort eindeutig, auch wenn das Kind mit einer etwas anderen Vergleichsgröße rechnet. */
  const daneben = (R, x) => R.shuffle([x / 100, x / 10, x * 10, x * 100].filter((y) => Number.isInteger(y) && y >= 2)).slice(0, 3);
  const passend = (base, units) => { const u = units.filter((x) => base >= fac(x)).pop() || units[0]; return qs(base, u); };
  const weit = (mm) => passend(mm, ['mm', 'cm', 'm', 'km']), schwer = (mg) => passend(mg, ['mg', 'g', 'kg', 't']);
  const dauer = (min) => (min < 60 ? num(min) + ' min' : min % 60 ? mix(min * 60, 'h', 'min') : num(min / 60) + ' h');
  const takt = (x, per, name) => `Rechne nach: ${num(per)} ${name} dauern ungefähr 1 min, ${num(x)} ${name} ${x < per ? 'nicht einmal eine Minute' : 'also ' + (x % per ? 'etwas mehr als ' : '') + dauer(Math.floor(x / per))}.`;
  const stueck = (name) => (x) => num(x) + ' ' + name;
  const FERMI = [
    { id: 'stau', n: [3, 6, 9, 12], wert: (n) => n * 1000 / 6, zeig: stueck('Autos'), frage: (n) => `Wie viele Autos stehen ungefähr in einem ${n} km langen Stau auf einer Spur?`,
      satz: (n, x) => `In einem ${n} km langen Stau auf einer Spur stehen ungefähr ${x}.`, tip: 'Wie viele Meter braucht ein Auto mit dem Abstand zum nächsten? Wandle den Stau in m um und teile.',
      weg: (n, x) => `Ein Auto braucht mit Abstand ungefähr 6 m: ${num(n * 1000)} : 6 = ${num(x)}, also ungefähr ${num(x)} Autos.`, probe: (x) => `Rechne nach: ${num(x)} Autos zu je ungefähr 6 m (mit Abstand) sind ${weit(x * 6000)}.` },
    { id: 'herz', n: [1, 2, 5, 10], wert: (n) => n * 4800, zeig: stueck('Schläge'), frage: (n) => `Wie oft schlägt dein Herz ungefähr in ${n} h, wenn du ruhig sitzt?`,
      satz: (n, x) => `In ${n} h ruhigem Sitzen macht dein Herz ungefähr ${x}.`, tip: 'Zähle deinen Puls eine Minute lang oder überlege: Schlägt das Herz schneller oder langsamer als einmal in der Sekunde? Rechne dann auf Stunden hoch.',
      weg: (n, x) => `Ungefähr 80 Schläge in 1 min, ${num(n * 60)} min: ${num(n * 60)} · 80 = ${num(x)}, also ungefähr ${num(x)} Schläge.`, probe: (x) => takt(x, 80, 'Schläge') },
    { id: 'schritte', n: [1, 2, 3, 4, 5, 8], wert: (n) => n * 2000, zeig: stueck('Schritte'), frage: (n) => `Wie viele Schritte gehst du ungefähr auf einem ${n} km langen Weg?`,
      satz: (n, x) => `Auf einem ${n} km langen Weg geht ein Kind ungefähr ${x}.`, tip: 'Wie lang ist ungefähr einer deiner Schritte? Wie viele davon passen in 1 m und wie viele in 1 km?',
      weg: (n, x) => `Ein Kinderschritt ist ungefähr 50 cm lang, 1 m sind also 2 Schritte: ${num(n * 1000)} · 2 = ${num(x)} Schritte.`, probe: (x) => `Rechne nach: ${num(x)} Schritte zu je ungefähr 50 cm sind ${weit(x * 500)}.` },
    { id: 'papier', n: [300, 500, 700, 1000, 2000], wert: (n) => n / 10, zeig: weit, frage: (n) => `Wie hoch ist ungefähr ein Stapel aus ${n} Blatt Papier?`,
      satz: (n, x) => `Ein Stapel aus ${n} Blatt Papier ist ungefähr ${x} hoch.`, tip: 'Denke an einen Block mit 100 Blatt: Wie dick ist er ungefähr? Wie viele solche Blöcke liegen im Stapel?',
      weg: (n, x) => `100 Blatt sind ungefähr 1 cm hoch, ${num(n)} Blatt also ungefähr ${weit(x)}.`, probe: (x) => `Rechne nach: 100 Blatt sind ungefähr 1 cm hoch. ${weit(x)} hoch wäre ein Stapel aus ungefähr ${num(x * 10)} Blatt.` },
    { id: 'turm', n: [20, 40, 60, 80], wert: (n) => n * 5, zeig: stueck('Stufen'), frage: (n) => `Wie viele Stufen hat ungefähr die Treppe auf einen ${n} m hohen Turm?`,
      satz: (n, x) => `Auf einen ${n} m hohen Turm führen ungefähr ${x}.`, tip: 'Wie hoch ist ungefähr eine Stufe? Wie viele Stufen brauchst du dann für 1 m?',
      weg: (n, x) => `Eine Stufe ist ungefähr 20 cm hoch, für 1 m braucht man also 5 Stufen: ${n} · 5 = ${num(x)} Stufen.`, probe: (x) => `Rechne nach: ${num(x)} Stufen zu je ungefähr 20 cm sind ${weit(x * 200)} hoch.` },
    { id: 'reis', n: [100, 200, 500, 1000], wert: (n) => n * 50, zeig: stueck('Reiskörner'), frage: (n) => `Wie viele Reiskörner sind ungefähr in einer Packung mit ${n} g?`,
      satz: (n, x) => `In einer Packung mit ${n} g Reis sind ungefähr ${x}.`, tip: 'Ein Reiskorn ist viel leichter als 1 g. Überlege, wie viele Körner zusammen ungefähr 1 g wiegen, zum Beispiel so viel wie eine Büroklammer.',
      weg: (n, x) => `Ein Reiskorn wiegt ungefähr 20 mg, auf 1 g kommen also 50 Körner: ${num(n)} · 50 = ${num(x)} Reiskörner.`, probe: (x) => `Rechne nach: ${num(x)} Reiskörner zu je ungefähr 20 mg wiegen ${schwer(x * 20)}.` },
    { id: 'aepfel', n: [3, 6, 9, 12], wert: (n) => n * 1000 / 150, zeig: stueck('Äpfel'), frage: (n) => `Wie viele Äpfel sind ungefähr in einer Kiste mit ${n} kg?`,
      satz: (n, x) => `In einer Kiste mit ${n} kg sind ungefähr ${x}.`, tip: 'Ist ein Apfel leichter oder schwerer als eine Tafel Schokolade? Überlege, wie viele Äpfel ungefähr 1 kg wiegen.',
      weg: (n, x) => `Ein Apfel wiegt ungefähr 150 g: ${num(n * 1000)} : 150 = ${num(x)}, also ungefähr ${num(x)} Äpfel.`, probe: (x) => `Rechne nach: ${num(x)} Äpfel zu je ungefähr 150 g wiegen ${schwer(x * 150000)}.` },
    { id: 'atem', n: [1, 2, 5, 10], wert: (n) => n * 1200, zeig: stueck('Atemzüge'), frage: (n) => `Wie oft atmest du ungefähr in ${n} h Schlaf ein?`,
      satz: (n, x) => `In ${n} h Schlaf macht ein Kind ungefähr ${x}.`, tip: 'Wie oft atmest du ruhig in einer Minute ein? Rechne dann auf Stunden hoch.',
      weg: (n, x) => `Ungefähr 20 Atemzüge in 1 min, ${num(n * 60)} min: ${num(n * 60)} · 20 = ${num(x)}, also ungefähr ${num(x)} Atemzüge.`, probe: (x) => takt(x, 20, 'Atemzüge') },
    { id: 'kette', n: [2, 3, 5, 8], wert: (n) => n * 1000, zeig: stueck('Kinder'), frage: (n) => `Wie viele Kinder braucht man ungefähr für eine ${n} km lange Menschenkette?`,
      satz: (n, x) => `Für eine ${n} km lange Menschenkette braucht man ungefähr ${x}.`, tip: 'Wie viel Platz braucht ein Kind, das links und rechts jemanden an der Hand hält? Wie viele Kinder sind das auf 1 km?',
      weg: (n, x) => `Ein Kind in der Kette braucht ungefähr 1 m. ${n} km = ${num(x)} m, also ungefähr ${num(x)} Kinder.`, probe: (x) => `Rechne nach: ${num(x)} Kinder zu je ungefähr 1 m sind ${weit(x * 1000)}.` },
  ];
  /* [id, Text mit {x} = ganze Größe, Einheit im Text, Einheit zum Rechnen, ein Stück (kleinste Einheit), Anzahl von, bis, Schritt] */
  const EST_VIELE = [
    ['stau', 'In einem Stau braucht jedes Auto mit Abstand ungefähr 6 m. Wie viele Autos stehen ungefähr auf einer Spur in {x} Stau?', 'km', 'm', 6000, 150, 1500, 50],
    ['reis', 'Ein Reiskorn wiegt ungefähr 20 mg. Wie viele Reiskörner sind ungefähr in {x} Reis?', 'g', 'mg', 20, 250, 5000, 250],
    ['turm', 'Eine Treppenstufe ist ungefähr 18 cm hoch. Wie viele Stufen führen ungefähr auf einen {x} hohen Turm?', 'm', 'cm', 180, 50, 450, 50],
    ['schritte', 'Ein Kinderschritt ist ungefähr 50 cm lang. Wie viele Schritte sind es ungefähr auf einem {x} langen Weg?', 'km', 'cm', 500, 1000, 9000, 200],
    ['aepfel', 'Ein Apfel wiegt ungefähr 150 g. Wie viele Äpfel sind ungefähr in einer Kiste mit {x} Äpfeln?', 'kg', 'g', 150000, 20, 120, 10],
    ['kinder', 'Ein zehnjähriges Kind wiegt ungefähr 35 kg. Wie viele Kinder wiegen zusammen ungefähr {x}?', 't', 'kg', 35000000, 40, 400, 20],
    ['stifte', 'Ein Bleistift ist ungefähr 18 cm lang. Wie viele Bleistifte brauchst du ungefähr für eine {x} lange Reihe?', 'm', 'cm', 180, 50, 500, 50],
  ];
  /* zwei Rechenschritte: [id, Erzeuger] */
  const EST_SCHRITTE = [
    ['spuren', (R) => {
      const one = R.int(3, 20) * 50, k = R.int(2, 3), n = one * k;
      return count({ k: 'zwei-schritte', q: `Ein Stau ist ${qs(one * 6000, 'km')} lang. Die Autos stehen auf ${k} Spuren, jedes braucht mit Abstand ungefähr 6 m. Wie viele Autos sind es ungefähr?`, n,
        tip: 'Rechne zuerst aus, wie viele Autos auf einer Spur stehen. Achte auf die Einheiten.', sol: `Eine Spur: ${qs(one * 6000, 'm')} : 6 m = ${num(one)} Autos. ${k} Spuren: ${k} · ${num(one)} = ${num(n)} Autos.`,
        traps: [[one, 'Das sind die Autos auf einer Spur. Der Stau hat mehrere Spuren.'], [one * 6 * k, 'Du hast die Strecke noch nicht durch die Länge für ein Auto geteilt.']] });
    }],
    ['schulweg', (R) => {
      const m = R.pick([5, 10, 15, 20]), d = R.int(3, 5), way = m * 60, base = way * 2 * d * 1000;
      return measure({ k: 'zwei-schritte', q: `Zu Fuß schafft ein Kind ungefähr 60 m in 1 min. Dein Schulweg dauert ${m} min. Wie viele Kilometer gehst du ungefähr an ${d} Schultagen, hin und zurück?`, base, unit: 'km', sel: true,
        tip: 'Rechne zuerst einen Weg in m aus. Wie oft gehst du ihn an allen Tagen zusammen?', sol: `Ein Weg: ${m} · 60 m = ${num(way)} m. An ${d} Tagen hin und zurück sind es ${2 * d} Wege: ${qs(base, 'm')} = ${qs(base, 'km')}.`,
        traps: [[base / 2, 'Du gehst jeden Tag hin und auch wieder zurück.'], [base / d, 'Das ist der Weg an einem Tag. Gefragt sind alle Tage zusammen.'], [way * 1000, 'Das ist erst ein einziger Weg.']] });
    }],
    ['minuten', (R) => {
      const [what, per] = R.pick([['atmet ein Kind im Schlaf', 20], ['schlägt das Herz eines Kindes in Ruhe', 80]]), h = R.int(2, 10), n = per * 60 * h;
      return count({ k: 'zwei-schritte', q: `Ungefähr ${per}-mal in 1 min ${what}. Wie oft ungefähr in ${h} h?`, n, tip: 'Rechne zuerst aus, wie oft es in einer Stunde ist.', sol: `In 1 h: 60 · ${per} = ${num(per * 60)}. In ${h} h: ${h} · ${num(per * 60)} = ${num(n)}.`,
        traps: [[per * h, 'So oft ist es in so vielen Minuten. Gefragt sind Stunden.'], [per * 60, 'So oft ist es in einer Stunde. Es sind mehrere Stunden.']] });
    }],
    ['buch', (R) => {
      const b = R.int(4, 20) * 20, base = b * 5000;
      return measure({ k: 'zwei-schritte', q: `Ein Blatt Papier wiegt ungefähr 5 g. Ein großes Buch hat ${num(2 * b)} Seiten, jedes Blatt hat zwei Seiten. Wie viel wiegen ungefähr alle Blätter zusammen?`, base, unit: 'g', sel: true,
        tip: 'Rechne zuerst aus, wie viele Blätter das Buch hat.', sol: `${num(2 * b)} Seiten sind ${num(b)} Blätter. ${num(b)} · 5 g = ${qs(base, 'g')}.`, traps: [[base * 2, 'Du hast mit den Seiten gerechnet. Auf jedem Blatt sind zwei Seiten.'], [b * 1000, 'Das ist die Zahl der Blätter. Jedes Blatt wiegt aber mehr als 1 g.']] });
    }],
    ['treppe', (R) => {
      const f = R.int(2, 12), n = 15 * f;
      return count({ k: 'zwei-schritte', q: `Im Treppenhaus steigst du ${f} Stockwerke hinauf. Jedes ist ungefähr 3 m hoch, eine Stufe ungefähr 20 cm. Wie viele Stufen sind es ungefähr?`, n,
        tip: 'Rechne zuerst aus, wie viele Stufen es für ein Stockwerk sind. Wandle dafür in cm um.', sol: `Ein Stockwerk: 300 cm : 20 cm = 15 Stufen. ${f} Stockwerke: ${f} · 15 = ${num(n)} Stufen.`,
        traps: [[15, 'Das sind die Stufen für ein Stockwerk. Du steigst mehrere hinauf.'], [f * 300, 'Das ist die ganze Höhe in cm. Teile sie noch durch die Höhe einer Stufe.']] });
    }],
    ['flaschen', (R) => {
      const f = R.int(3, 8), w = R.int(2, 4), n = f * 7 * w;
      return measure({ k: 'zwei-schritte', q: `Eine Familie trinkt jeden Tag ungefähr ${f} große Flaschen Wasser. Eine volle Flasche wiegt ungefähr 1 kg 500 g. Wie viel wiegen ungefähr alle Flaschen für ${w} Wochen?`, base: n * 1500000, unit: 'kg', sel: true,
        tip: 'Rechne zuerst aus, wie viele Flaschen es in der ganzen Zeit sind.', sol: `${w} Wochen haben ${7 * w} Tage: ${7 * w} · ${f} = ${n} Flaschen. ${n} · 1.500 g = ${qs(n * 1500000, 'g')} = ${qs(n * 1500000, 'kg')}.`,
        traps: [[f * w * 1500000, 'Eine Woche hat 7 Tage. Hast du mit allen Tagen gerechnet?'], [n * 1000000, 'Eine Flasche wiegt mehr als 1 kg: Die 500 g fehlen noch.'], [f * 7 * 1500000, 'Das reicht für eine Woche. Es sind mehrere Wochen.']] });
    }],
  ];
  const schaetzen = [
    estChoice(EST_LAENGE, 'l:'),
    estChoice(EST_MASSE, 'm:'),
    estChoice(EST_ZEIT, 'z:'),
    estChoice(EST_WEIT, 'w:'),
    /* 5 Größenordnung: Vergleichsgröße selbst finden, dann rechnen */ (R, fix) => {
      let e = R.pick(FERMI);
      if (fix.id) e = FERMI.find((x) => x.id === fix.id) || e;
      const n = R.pick(e.n), right = e.wert(n), falsch = daneben(R, right);
      return finish({ type: 'choice', k: 'groessenordnung', id: e.id, q: e.frage(num(n)), a: String(right), tip: e.tip, sol: e.weg(n, right),
        options: R.shuffle([right].concat(falsch)).map((x) => ({ v: String(x), text: 'ungefähr ' + e.zeig(x), why: x === right ? null : e.probe(x) })) });
    },
    /* 6 Wie viele? Vergleichsgröße gegeben, umwandeln und teilen */ (R, fix) => {
      let e = R.pick(EST_VIELE);
      if (fix.id) e = EST_VIELE.find((x) => x[0] === fix.id) || e;
      const [id, text, unit, small, per, lo, hi, st] = e;
      const n = lo + R.int(0, Math.floor((hi - lo) / st)) * st, base = n * per;
      const t = count({ k: 'wie-viele', q: text.replace('{x}', qs(base, unit)), n, tip: `Wandle zuerst alles in ${small} um. Wie oft passt dann ein Stück in das Ganze?`,
        sol: `${qs(base, unit)} = ${qs(base, small)}. ${num(base / fac(small))} : ${num(per / fac(small))} = ${num(n)}.`,
        traps: [[base / fac(small), 'Du hast nur umgewandelt. Teile jetzt noch durch die Angabe für ein Stück.']], fact: 'Prüfe, ob beide Angaben beim Teilen dieselbe Einheit haben.' });
      t.id = id;
      return t;
    },
    /* 7 zwei Rechenschritte mit Vergleichsgröße */ (R, fix) => {
      let e = R.pick(EST_SCHRITTE);
      if (fix.id) e = EST_SCHRITTE.find((x) => x[0] === fix.id) || e;
      const t = e[1](R);
      t.id = e[0];
      return t;
    },
    /* 8 Behauptungen nachrechnen */ (R, fix) => {
      let list = R.sample(FERMI, 4);
      if (fix.id) { const found = fix.id.split('+').map((id) => FERMI.find((x) => x.id === id)); if (found.length === 4 && found.every(Boolean)) list = found; }
      const nGood = R.int(1, 3), good = [];
      const options = list.map((e, i) => {
        const n = R.pick(e.n), right = e.wert(n), x = daneben(R, right)[0];
        if (i < nGood) { good.push(e.weg(n, right)); return { v: e.id, text: e.satz(num(n), e.zeig(right)) }; }
        return { v: e.id, text: e.satz(num(n), e.zeig(x)), why: e.probe(x) };
      });
      return finish({ type: 'choice', k: 'behauptungen', id: list.map((e) => e.id).join('+'), q: 'Welche Behauptungen können stimmen? Rechne nach und wähle alle aus.', options: R.shuffle(options), a: list.slice(0, nGood).map((e) => e.id),
        tip: 'Überlege zu jedem Satz eine Vergleichsgröße, die du kennst, und rechne damit. Falsche Sätze liegen weit daneben.', sol: 'Das kann stimmen: ' + good.join(' ') });
    },
  ];
  /* Abgelöst (Stufen 5 bis 8 ohne Rechenweg): nur noch für gespeicherte Fehlaufgaben */
  const schaetzenFrueher = {
    zuordnen: (R) => {
      // nur Größen, die sich deutlich unterscheiden (mindestens das Dreifache), sonst wäre die Zuordnung Glückssache
      const chosen = [];
      R.shuffle(EST_LAENGE.concat(EST_MASSE)).forEach((e) => {
        const x = estSize(e[2]);
        if (chosen.length < 4 && !chosen.some((c) => { const y = estSize(c[2]); return y.kind === x.kind && Math.max(x.base, y.base) < 3 * Math.min(x.base, y.base); })) chosen.push(e);
      });
      const left = chosen.map((e, i) => ({ v: 'l' + i, text: e[5] }));
      const right = chosen.map((e, i) => ({ v: 'r' + i, text: e[2] }));
      const a = {}, why = {};
      chosen.forEach((e, i) => { a['l' + i] = 'r' + i; why['l' + i] = `${e[5]}: ${e[4]}`; });
      return finish({ type: 'match', k: 'zuordnen', q: 'Ordne jeder Angabe die passende Größe zu.', left, right, a, why, reuse: false, tip: 'Fange mit dem an, bei dem du dir am sichersten bist.', sol: 'Am besten vergleicht man mit etwas Bekanntem: 1 m ist ein großer Schritt, 1 kg eine Packung Mehl.' });
    },
    einheit: (R, fix) => {
      let list = R.sample(EST_UNIT, 2);
      if (fix.id) { const found = fix.id.split('+').map((id) => EST_UNIT.find((x) => x[0] === id)); if (found.length === 2 && found.every(Boolean)) list = found; }
      const [e, e2] = list;
      const two = e2[1].replace('[[0]]', '[[1]]');
      return finish({
        type: 'cloze', k: 'einheit', id: e[0] + '+' + e2[0], q: 'Welche Einheit passt? Setze in jede Lücke eine Einheit ein.', text: `${e[1]}\n${two}`,
        gaps: [e, e2].map((x) => ({ a: x[2], options: x[3], why: x[4] })),
        tip: 'Stell dir das Ding vor und sprich den Satz mit jeder Einheit: Was klingt möglich?', sol: `${e[1].replace('[[0]]', e[2])} ${two.replace('[[1]]', e2[2])}`,
      });
    },
    rechnen: (R, fix) => {
      let e = R.pick(EST_CALC);
      if (fix.id) e = EST_CALC.find((x) => x[0] === fix.id) || e;
      const [id, text, unit, per, lo, hi, st, one] = e;
      const n = lo + R.int(0, Math.floor((hi - lo) / st)) * st, base = n * per;
      const t = measure({
        k: 'rechnen', q: text.replace('{n}', num(n)), base, unit, sel: unit !== 'min',
        tip: 'Nimm die Vergleichsgröße so oft, wie es Stücke sind, und wandle dann passend um.', sol: `${num(n)} · ${one} = ${qs(base, one.split(' ')[1])}${one.split(' ')[1] === unit ? '' : ' = ' + qs(base, unit)}.`,
        traps: [[n * fac(unit), 'Du hast nur die Anzahl genommen. Jedes Stück hat die Vergleichsgröße.']],
      });
      t.id = id;
      return t;
    },
    pruefen: (R) => {
      const good = [], bad = [];
      const nGood = R.int(1, 3);
      R.sample(EST_LAENGE.concat(EST_MASSE, EST_ZEIT), 4).forEach((e, i) => {
        if (i < nGood) good.push({ v: e[0], text: `${e[5]}: ${e[2]}` });
        else {
          const w = R.pick(e[3]);
          bad.push({ v: e[0], text: `${e[5]}: ${w}`, why: `${e[5]}: ${whyNot(w, e[2])}` });
        }
      });
      return finish({ type: 'choice', k: 'pruefen', q: 'Welche Angaben können stimmen? Wähle alle aus.', options: R.shuffle(good.concat(bad)), a: good.map((x) => x.v), tip: 'Prüfe jede Angabe einzeln mit etwas, das du kennst.', sol: `Möglich: ${good.map((x) => x.text).join('; ')}.` });
    },
  };

  /* ======================= 6 Dreisatz (Tabelle) ======================= */
  /* [Dinge, Verb, Spalte, Einheit, Wert je Stück von–bis (in der Einheit), Schritt] */
  const RULE = [
    ['Hefte', 'kosten', 'Preis in €', '€', 2, 6, 1],
    ['Lose', 'kosten', 'Preis in €', '€', 2, 9, 1],
    ['Kinokarten', 'kosten', 'Preis in €', '€', 4, 12, 1],
    ['Brezeln', 'kosten', 'Preis in ct', 'ct', 55, 120, 5],
    ['Stifte', 'kosten', 'Preis in ct', 'ct', 45, 150, 5],
    ['Tafeln Schokolade', 'wiegen', 'Masse in g', 'g', 80, 150, 5],
    ['Dosen', 'wiegen', 'Masse in g', 'g', 200, 450, 10],
    ['Bretter', 'sind zusammen', 'Höhe in mm', 'mm', 12, 40, 1],
  ];
  function ruleText(n1, ding, verb, v1, unit, n2) {
    const val = `${num(v1)} ${unit}`;
    if (verb === 'sind zusammen') return `${n1} gestapelte ${ding} sind zusammen ${val} hoch. Wie hoch sind ${n2} ${ding}?`;
    return `${n1} ${ding} ${verb} zusammen ${val}. Wie viel ${verb} ${n2} ${ding}?`;
  }
  function ruleTable(o) {
    const t = { type: 'gm5-tabelle', k: o.k, q: o.q, head: [o.ding, o.col], rows: o.rows, tip: o.tip, sol: o.sol };
    if (o.accept) t.accept = o.accept;
    const list = M.blanks(t);
    t.gm = { traps: list.map((b, i) => traps(b.a, (o.traps && o.traps[i]) || [])) };
    t.explain = (given) => {
      const g = [].concat(given);
      const vals = g.map((s) => { const p = Z.parse(s); return p.ok ? p.q : null; });
      if (vals.some((x) => !x)) return null;
      if (o.why) return o.why(vals);
      for (let i = 0; i < list.length; i++) {
        if (Z.eq(vals[i], list[i].a)) continue;
        return byTrap(t.gm.traps[i], vals[i]) || `Prüfe die Zeile ${list[i].r + 1}: Was mit der Anzahl passiert (mal oder geteilt), muss genauso mit dem Wert passieren.`;
      }
      return null;
    };
    return finish(t);
  }
  function ruleCase(R, i0, i1) {
    const [ding, verb, col, unit, lo, hi, st] = RULE[R.int(i0, i1)];
    const per = lo + R.int(0, Math.floor((hi - lo) / st)) * st;
    return { ding, verb, col, unit, per };
  }
  const tableTip = 'Erst auf 1 schließen (beide Zeilen durch dieselbe Zahl teilen), dann mit der neuen Anzahl malnehmen.';
  function toOne(R, i0, i1, maxN, k) {
    const c = ruleCase(R, i0, i1), n1 = R.int(2, k === 'eins' ? 6 : 9);
    let n2 = R.int(3, maxN);
    if (n2 === n1) n2 += 1;
    const v1 = n1 * c.per, v2 = n2 * c.per;
    return ruleTable({
      k, q: ruleText(n1, c.ding, c.verb, v1, c.unit, n2) + ' Fülle die Tabelle aus.', ding: c.ding, col: c.col,
      rows: [[String(n1), num(v1)], ['1', { a: c.per }], [String(n2), { a: v2 }]], tip: tableTip,
      sol: `Auf 1: ${num(v1)} : ${n1} = ${num(c.per)}. Dann mal ${n2}: ${n2} · ${num(c.per)} = ${num(v2)} ${c.unit}.`,
      traps: [
        [[v1 * n1, `Von ${n1} auf 1 wird geteilt, nicht malgenommen.`], [v1 - (n1 - 1), 'Beim Dreisatz wird geteilt, nicht abgezogen.']],
        [[c.per, `Das ist der Wert für 1. In dieser Zeile stehen ${n2}: nimm mal ${n2}.`], [v1 + (n2 - n1), `Beim Dreisatz wird mal gerechnet, nicht der Unterschied ${addedWord(n1, n2)}.`], [v1 * n2, `Nimm den Wert für 1 mal ${n2}, nicht den Wert für ${n1}.`]],
      ],
    });
  }
  const dreisatz = [
    (R) => toOne(R, 0, 2, 9, 'eins'),
    (R) => toOne(R, 3, 7, 20, 'eins-gross'),
    (R) => {
      const c = ruleCase(R, 3, 4), n1 = R.int(3, 8);
      let n2 = R.int(4, 12);
      if (n2 === n1) n2 += 1;
      const v1 = n1 * c.per;
      return ruleTable({
        k: 'umwandeln', q: `${n1} ${c.ding} kosten zusammen ${qs(v1, '€')}. Wie viel kosten ${n2} ${c.ding}? Rechne in ct und fülle die Tabelle aus.`, ding: c.ding, col: 'Preis in ct',
        rows: [[String(n1), { a: v1 }], ['1', { a: c.per }], [String(n2), { a: n2 * c.per }]],
        tip: 'Wandle den Preis zuerst in ct um: So rechnest du ohne Komma.',
        sol: `${qs(v1, '€')} = ${num(v1)} ct. 1 Stück: ${num(v1)} : ${n1} = ${c.per} ct. ${n2} Stück: ${n2} · ${c.per} = ${num(n2 * c.per)} ct.`,
        traps: [
          [[v1 / 10, '1 € sind 100 ct, nicht 10 ct.'], [v1 / 100, 'Trage den Preis in ct ein, nicht in €.'], [v1 * 10, '1 € sind 100 ct, nicht 1.000 ct.']],
          [],
          [[c.per, `Das ist der Wert für 1. In dieser Zeile stehen ${n2}: nimm mal ${n2}.`], [v1 + (n2 - n1), `Beim Dreisatz wird mal gerechnet, nicht der Unterschied ${addedWord(n1, n2)}.`]],
        ],
      });
    },
    (R) => {
      const c = ruleCase(R, 0, 6), { g, p, q, n1, n2 } = twoCounts(R), vg = c.per * g, v1 = vg * p, v2 = vg * q;
      return ruleTable({
        k: 'zwischen', q: ruleText(n1, c.ding, c.verb, v1, c.unit, n2) + ` Schließe über ${g} und fülle die Tabelle aus.`, ding: c.ding, col: c.col,
        rows: [[String(n1), num(v1)], [String(g), { a: vg }], [String(n2), { a: v2 }]],
        tip: `Wie oft passt ${g} in ${n1}? Teile den Wert genauso. Wie oft passt ${g} in ${n2}? Nimm so oft mal.`,
        sol: `${num(v1)} : ${p} = ${num(vg)} (für ${g}). ${num(vg)} · ${q} = ${num(v2)} ${c.unit} (für ${n2}).`,
        traps: [
          [[v1 / g, `Von ${n1} auf ${g} teilst du durch ${p}, nicht durch ${g}.`], [c.per, `Das ist der Wert für 1. In dieser Zeile stehen ${g}.`]],
          [[vg, `Das ist der Wert für ${g}. In dieser Zeile stehen ${n2}: nimm mal ${q}.`], [v1 + (n2 - n1), 'Beim Dreisatz wird mal und geteilt gerechnet, nicht plus oder minus.'], [vg * n2, `Von ${g} auf ${n2} nimmst du mal ${q}, nicht mal ${n2}.`]],
        ],
      });
    },
    (R) => {
      const c = ruleCase(R, 0, 6), { g, p, q, n1, n2 } = twoCounts(R), vg = c.per * g, v1 = vg * p, v2 = vg * q;
      /* Jede Zwischenzeile zählt, von der man mit mal oder geteilt hin und weiter kommt: ein gemeinsamer Teiler oder ein gemeinsames Vielfaches */
      const divides = (x, y) => Z.isInt(Z.div(y, x));
      const helps = (m) => Z.isInt(m) && Z.cmp(m, 0) > 0 && ((divides(m, n1) && divides(m, n2)) || (divides(n1, m) && divides(n2, m)));
      const judge = (v) => {
        const [m, mv, end] = v;
        const wrong = [];
        const mOk = helps(m);
        if (!mOk) wrong.push(0);
        const mvOk = mOk && Z.eq(Z.mul(mv, n1), Z.mul(v1, m));
        if (!mvOk) wrong.push(1);
        if (!Z.eq(end, v2)) wrong.push(2);
        return wrong.length ? wrong : true;
      };
      return ruleTable({
        k: 'frei', q: ruleText(n1, c.ding, c.verb, v1, c.unit, n2) + ' Wähle selbst eine Zwischenzeile, die dir hilft, und fülle die Tabelle aus.', ding: c.ding, col: c.col,
        rows: [[String(n1), num(v1)], [{ a: g }, { a: vg }], [String(n2), { a: v2 }]], accept: judge,
        tip: `Die Zwischenzahl muss in ${n1} und in ${n2} ohne Rest passen. 1 geht immer, oft gibt es etwas Größeres.`,
        sol: `Zum Beispiel ${g}: ${num(v1)} : ${p} = ${num(vg)}, dann ${num(vg)} · ${q} = ${num(v2)} ${c.unit}.`,
        why(v) {
          const [m, mv, end] = v;
          const w = judge(v);
          if (w === true) return null;
          if (w.includes(0)) return `Die Zwischenzahl ${num(m)} hilft nicht: Sie muss in ${n1} und in ${n2} ohne Rest passen (oder ein Vielfaches von beiden sein).`;
          const up = Z.cmp(m, n1) > 0; // gemeinsames Vielfaches: erst mal, dann geteilt
          if (w.includes(1)) {
            return `Zu ${num(m)} gehört nicht ${num(mv)}: ` + (up ? `Nimm den Wert mit derselben Zahl mal wie die Anzahl (${n1} · ${num(Z.div(m, n1))} = ${num(m)}).`
              : `Teile den Wert durch dieselbe Zahl wie die Anzahl (${n1} : ${num(m)} = ${num(Z.div(n1, m))}).`);
          }
          const step = up ? `teile durch ${num(Z.div(m, n2))}` : `nimm mal ${num(Z.div(n2, m))}`;
          return Z.eq(end, mv) ? `Das ist noch der Wert für ${num(m)}. Jetzt ${step}.` : `Von ${num(m)} auf ${n2}: ${step}. Prüfe die letzte Zeile.`;
        },
      });
    },
    (R) => {
      const c = ruleCase(R, 0, 6), n1 = R.int(2, 8);
      let n2 = R.int(3, 15);
      if (n2 === n1) n2 += 1;
      const v1 = n1 * c.per, v2 = n2 * c.per;
      const q = c.verb === 'kosten' ? `${n1} ${c.ding} kosten zusammen ${num(v1)} ${c.unit}. Wie viele ${c.ding} bekommt man für ${num(v2)} ${c.unit}?`
        : `${n1} ${c.ding} wiegen zusammen ${num(v1)} ${c.unit}. Wie viele ${c.ding} wiegen zusammen ${num(v2)} ${c.unit}?`;
      return ruleTable({
        k: 'rueckwaerts', q: q + ' Fülle die Tabelle aus.', ding: c.ding, col: c.col,
        rows: [[String(n1), num(v1)], ['1', { a: c.per }], [{ a: n2 }, num(v2)]],
        tip: 'Zuerst der Wert für 1. Dann: Wie oft passt dieser Wert in den neuen Wert?', sol: `1 Stück: ${num(v1)} : ${n1} = ${num(c.per)}. ${num(v2)} : ${num(c.per)} = ${n2}.`,
        traps: [
          [[v1 * n1, `Von ${n1} auf 1 wird geteilt, nicht malgenommen.`]],
          [[v2, 'Gesucht ist eine Anzahl, nicht der Wert.'], [v2 / n1, `Teile den neuen Wert durch den Wert für 1 (${num(c.per)}), nicht durch ${n1}.`], [n1 + (v2 - v1), `Teile den neuen Wert durch den Wert für 1. Du hast nur den Unterschied ${addedWord(v1, v2)}.`]],
        ],
      });
    },
    (R) => {
      const mass = R.chance(0.5);
      const [name, lo, hi, st] = mass ? R.pick([['Müsliriegel', 5, 9, 5], ['Orangen', 30, 60, 5], ['Dosen', 40, 90, 5]]) : R.pick([['Hefte', 9, 24, 5], ['Brötchen', 7, 15, 5], ['Postkarten', 12, 30, 5]]);
      const per = R.int(lo, hi) * st, n1 = R.int(3, 8), n2 = R.int(3, 8) * R.pick([2, 3, 5]);
      const n2x = n2 === n1 ? n2 + 1 : n2;
      const v1 = n1 * per, v2 = n2x * per;
      return measure({
        k: 'sach', q: mass ? `${n1} ${name} wiegen zusammen ${qs(v1 * GRAM, 'g')}. Wie viel wiegen ${n2x} ${name}? Gib das Ergebnis in kg an.` : `${n1} ${name} kosten zusammen ${money(v1)}. Wie viel kosten ${n2x} ${name}? Gib das Ergebnis in € an.`,
        base: mass ? v2 * GRAM : v2, unit: mass ? 'kg' : '€',
        tip: mass ? 'Rechne erst in g auf 1 Stück, dann mal. Ganz am Ende wandle in kg um.' : 'Rechne erst in ct auf 1 Stück, dann mal. Ganz am Ende wandle in € um.',
        sol: mass ? `1 Stück: ${num(v1)} g : ${n1} = ${per} g. ${n2x} Stück: ${num(v2)} g = ${qs(v2 * GRAM, 'kg')}.` : `1 Stück: ${num(v1)} ct : ${n1} = ${per} ct. ${n2x} Stück: ${num(v2)} ct = ${qs(v2, '€')}.`,
        traps: ruleTraps(mass ? v1 * GRAM : v1, n1, n2x, mass ? GRAM : EUR),
      });
    },
    (R, fix) => {
      if (R.chance(0.5)) {
        let e = R.pick(RULE_NOT);
        if (fix.id) e = RULE_NOT.find((x) => x[0] === fix.id) || e;
        const [id, wrongQ, why] = e;
        const good = R.sample(RULE_YES, 3);
        const options = R.shuffle([{ v: id, text: wrongQ }].concat(good.map(([v, text]) => ({ v, text, why: 'Hier gehört zur doppelten Anzahl auch der doppelte Wert. Der Dreisatz passt also.' }))));
        return finish({ type: 'choice', k: 'passt', id, q: 'Bei welcher Frage hilft der Dreisatz NICHT weiter?', options, a: id, tip: 'Frage dich: Gehört zur doppelten Anzahl wirklich auch der doppelte Wert?', sol: `${wrongQ} – ${why}` });
      }
      const n1 = R.int(3, 6), per = R.int(12, 30) * 5, have = R.pick([500, 1000, 2000]);
      let k = Math.floor(have / per);
      let rest = have - k * per;
      let p = per;
      if (!rest) { p = per + 5; k = Math.floor(have / p); rest = have - k * p; }
      const t = {
        type: 'input', k: 'rest', q: `${n1} Sticker kosten zusammen ${money(n1 * p)}. Du hast ${money(have)}. Wie viele Sticker kannst du höchstens kaufen, und wie viel Geld bleibt übrig?`,
        fields: [{ label: 'Sticker', a: k, form: 'int', keys: [] }, { label: 'Rest', a: rest, unit: 'ct', form: 'int', keys: [] }],
        tip: 'Erst der Preis für 1 Sticker in ct. Dann: Wie oft passt er in dein Geld, und was bleibt?',
        sol: `1 Sticker: ${p} ct. ${num(have)} ct : ${p} ct = ${k} Rest ${rest} ct.`,
        gm: { price: p, have, k, rest },
      };
      t.explain = (given) => {
        const [a, b] = [].concat(given).map((s) => Z.parse(s));
        if (!a.ok || !b.ok) return null;
        if (Z.eq(a.q, k)) return `Die Anzahl stimmt. Zum Rest: ${k} Sticker kosten ${k} · ${p} ct; ziehe das von ${num(have)} ct ab.`;
        if (Z.eq(Z.add(Z.mul(a.q, p), b.q), have)) return Z.cmp(a.q, k) < 0 ? `Vom Rest kannst du noch einen Sticker kaufen: Er muss kleiner als ${p} ct sein.` : 'So viele Sticker kannst du nicht bezahlen.';
        return Z.cmp(a.q, k) > 0 ? `So viele Sticker kannst du nicht bezahlen: 1 Sticker kostet ${p} ct.` : `Du kannst mehr Sticker kaufen: Wie oft passen ${p} ct in ${num(have)} ct?`;
      };
      return finish(t);
    },
  ];
  const RULE_NOT = [
    ['ei', 'Ein Ei braucht 6 Minuten zum Kochen. Wie lange brauchen 4 Eier im selben Topf?', 'Die Eier kochen gleichzeitig: Es bleiben 6 Minuten.'],
    ['alter', 'Ein Kind ist mit 5 Jahren 110 cm groß. Wie groß ist es mit 20 Jahren?', 'Menschen wachsen nicht gleichmäßig und irgendwann gar nicht mehr.'],
    ['lied', 'Ein Lied dauert 3 Minuten, wenn 2 Kinder singen. Wie lange dauert es, wenn 10 Kinder singen?', 'Das Lied wird nicht länger, nur lauter.'],
    ['waesche', 'Ein nasses Handtuch trocknet in 2 Stunden an der Leine. Wie lange brauchen 5 Handtücher?', 'Die Handtücher trocknen gleichzeitig nebeneinander.'],
    ['zug', 'Ein Zug braucht mit 100 Fahrgästen 1 Stunde bis zur Stadt. Wie lange braucht er mit 200 Fahrgästen?', 'Die Fahrzeit hängt nicht von der Zahl der Fahrgäste ab.'],
    ['schuh', 'Mit 10 Jahren hat Tim Schuhgröße 36. Welche Schuhgröße hat er mit 40 Jahren?', 'Füße wachsen nicht immer weiter.'],
    ['film', 'Ein Film dauert 90 Minuten, wenn 1 Person zuschaut. Wie lange dauert er bei 3 Personen?', 'Alle schauen denselben Film zur selben Zeit.'],
    ['baum', 'Ein Bäumchen ist nach 1 Jahr 1 m hoch. Wie hoch ist es nach 100 Jahren?', 'Ein Baum wächst nicht jedes Jahr gleich viel.'],
  ];
  const RULE_YES = [
    ['y1', '3 Hefte kosten 2,40 €. Wie viel kosten 9 gleiche Hefte?'],
    ['y2', '2 Gläser Saft brauchen 4 Orangen. Wie viele Orangen brauchen 8 Gläser?'],
    ['y3', '5 gleiche Bücher wiegen 2 kg. Wie viel wiegen 15 Bücher?'],
    ['y4', 'Ein Drucker schafft 40 Seiten in 2 min bei gleichem Tempo. Wie viele Seiten in 6 min?'],
    ['y5', '4 gleiche Fliesen sind nebeneinander 80 cm lang. Wie lang sind 12 Fliesen?'],
    ['y6', 'Für 2 Personen braucht man 150 g Reis. Wie viel Reis für 6 Personen?'],
    ['y7', '6 Eier kosten 1,80 €. Wie viel kosten 18 Eier aus demselben Korb zum gleichen Stückpreis?'],
  ];

  /* ======================= 7 Maßstab ======================= */
  const SCALES_MAP = [10000, 20000, 25000, 50000, 100000, 200000];
  const SCALES_PLAN = [10, 20, 25, 50, 100, 200, 500];
  /** Weg auf dem Raster: abwechselnd nach rechts und hoch/runter, nie zurück. → Punkte */
  function route(R, legs) {
    let x = R.int(0, 1), y = R.int(0, 4);
    const pts = [[x, y]];
    let horiz = R.chance(0.5);
    for (let i = 0; i < legs; i++) {
      if (horiz) { const d = R.int(1, Math.min(3, 8 - x)); if (d < 1) break; x += d; }
      else { const up = y === 4 ? true : y === 0 ? false : R.chance(0.5); const d = R.int(1, Math.min(3, up ? y : 4 - y)); y += up ? -d : d; }
      pts.push([x, y]);
      horiz = !horiz;
    }
    return pts;
  }
  const cellsOf = (pts) => pts.slice(1).reduce((s, [x, y], i) => s + Math.abs(x - pts[i][0]) + Math.abs(y - pts[i][1]), 0);
  const ratio = (k) => `1${RT}${num(k)}`;
  const massstab = [
    (R) => {
      const step = R.pick([100, 200, 250, 500, 1000]), pts = route(R, R.int(2, 3)), n = cellsOf(pts), m = n * step;
      const st = step >= 1000 ? qs(step * 1000, 'km') : qs(step * 1000, 'm');
      return measure({
        k: 'raster', q: 'Wie lang ist der Weg von A nach B in Wirklichkeit? Unten steht, wie lang eine Kästchenseite ist.', base: m * 1000, unit: m >= 1000 ? 'km' : 'm', sel: true, units: ['m', 'km', 'cm'],
        pic: M.karte(pts, `1 Kästchenseite = ${st}`),
        tip: 'Zähle die Kästchenseiten entlang des Weges. Jede steht für dieselbe Strecke.', sol: `Der Weg ist ${n} Kästchenseiten lang: ${n} · ${st} = ${qs(m * 1000, m >= 1000 ? 'km' : 'm')}.`,
        traps: [[n * fac(m >= 1000 ? 'km' : 'm'), 'Du hast die Kästchenseiten gezählt. Nimm die Anzahl noch mal mit der Länge einer Kästchenseite.'], [step * 1000, 'Das ist nur eine Kästchenseite. Zähle alle entlang des Weges.'], [(m - step) * 1000, 'Du hast eine Kästchenseite zu wenig gezählt.'], [(m + step) * 1000, 'Du hast eine Kästchenseite zu viel gezählt.']],
      });
    },
    (R) => {
      const k = R.pick(SCALES_PLAN.concat(SCALES_MAP, [2, 5, 1000, 5000])), rv = R.chance(0.5);
      const [a1, auf] = k <= 5 ? ['Eine Zeichnung', 'der Zeichnung'] : k <= 500 ? ['Ein Plan', 'dem Plan'] : ['Eine Karte', 'der Karte'];
      const right = `1 cm auf ${auf} sind ${num(k)} cm in Wirklichkeit.`;
      const why = `Die erste Zahl (1) gehört zum Bild (${a1.split(' ')[1]}), die zweite (${num(k)}) zur Wirklichkeit, beide in derselben Einheit.`;
      const wrong = [`1 cm in Wirklichkeit sind ${num(k)} cm auf ${auf}.`, `1 cm auf ${auf} sind ${num(k)} m in Wirklichkeit.`, `${num(k)} cm auf ${auf} sind 1 cm in Wirklichkeit.`];
      if (!rv) {
        const options = R.shuffle([right].concat(wrong)).map((x) => ({ v: x, text: x, why: x === right ? null : why }));
        return finish({ type: 'choice', k: 'bedeutung', q: `${a1} hat den Maßstab ${ratio(k)}. Was bedeutet das?`, options, a: right, tip: 'Die erste Zahl steht für das Bild (Zeichnung, Plan oder Karte), die zweite für die Wirklichkeit.', sol: `Maßstab ${ratio(k)}: ${right}` });
      }
      const c = R.int(2, 9), real = c * k;
      const show = (cm) => (cm >= 100000 && cm % 1000 === 0 ? qs(cm * 10, 'km') : cm >= 100 && cm % 100 === 0 ? qs(cm * 10, 'm') : qs(cm * 10, 'cm'));
      const opts = [real, real * 10, real / 10, real * 100].filter((x) => Number.isInteger(x));
      const options = R.shuffle(opts).map((x) => ({ v: String(x), text: show(x), why: x === real ? null : `Nimm die ${c} cm mal ${num(k)} und wandle erst dann um.` }));
      return finish({ type: 'choice', k: 'wirklich', q: `Maßstab ${ratio(k)}: Wie lang sind ${c} cm auf ${auf} in Wirklichkeit?`, options, a: String(real), tip: 'Die Strecke in Wirklichkeit ist so viele Male länger, wie die zweite Zahl angibt.', sol: `${c} cm · ${num(k)} = ${num(real)} cm = ${show(real)}.` });
    },
    (R) => {
      const k = R.pick(SCALES_PLAN), c = R.int(2, 18), real = c * k; // cm
      const unit = real >= 100 && real % 10 === 0 ? 'm' : 'cm';
      return measure({
        k: 'plan', q: `Ein Plan hat den Maßstab ${ratio(k)}. Eine Strecke ist auf dem Plan ${c} cm lang. Wie lang ist sie in Wirklichkeit?`, base: real * 10, unit, sel: true,
        tip: `In Wirklichkeit ist die Strecke ${num(k)}-mal so lang wie auf dem Plan.`, sol: `${c} cm · ${num(k)} = ${num(real)} cm${unit === 'cm' ? '' : ` = ${qs(real * 10, unit)}`}.`,
        traps: [[c * 10, 'Das ist die Länge auf dem Plan. In Wirklichkeit ist sie viel länger.'], [(c + k) * 10, 'Nimm mal, nicht plus.']],
      });
    },
    (R) => {
      const K = R.pick(SCALES_MAP), c = R.int(2, 16), real = c * K; // cm
      const unit = real >= 100000 ? 'km' : 'm';
      return measure({
        k: 'karte', q: `Eine Karte hat den Maßstab ${ratio(K)}. Ein Weg ist auf der Karte ${c} cm lang. Wie lang ist er in Wirklichkeit?`, base: real * 10, unit, sel: true, units: ['cm', 'm', 'km'],
        tip: 'Erst mal die Maßstabszahl (das sind cm), dann in m und km umwandeln.', sol: `${c} cm · ${num(K)} = ${num(real)} cm = ${qs(real * 10, 'm')} = ${qs(real * 10, 'km')}.`,
        traps: [[c * K * 1000, 'Die Maßstabszahl gibt Zentimeter an, nicht Meter.'], [K * 10, `Du hast nur 1 cm umgerechnet. Der Weg ist ${c} cm lang.`]],
      });
    },
    (R) => {
      const K = R.pick(SCALES_MAP), c = R.int(2, 20), real = c * K; // cm
      const way = real >= 100000 ? qs(real * 10, 'km') : qs(real * 10, 'm');
      return measure({
        k: 'rueckwaerts', q: `Eine Karte hat den Maßstab ${ratio(K)}. Zwei Orte sind in Wirklichkeit ${way} voneinander entfernt. Wie weit sind sie auf der Karte voneinander entfernt?`, base: c * 10, unit: 'cm', sel: true, units: ['mm', 'cm', 'm'],
        tip: 'Wandle die wirkliche Strecke in cm um. Auf der Karte ist sie so viele Male kleiner.', sol: `${way} = ${num(real)} cm. ${num(real)} cm : ${num(K)} = ${c} cm.`,
        traps: [[c * 1000, 'Dein Ergebnis ist 100-mal so groß wie richtig. Prüfe die Nullen beim Umrechnen in cm (1 m = 100 cm) und beim Teilen durch die Maßstabszahl.'], [real * K * 10, 'Auf der Karte ist die Strecke kürzer: teilen, nicht malnehmen.']],
      });
    },
    (R) => {
      const K = R.pick([10000, 25000, 50000, 100000]), c = R.pick([1, 2, 3]), pts = route(R, R.int(3, 4)), n = cellsOf(pts), onMap = n * c, real = onMap * K;
      const unit = real >= 100000 ? 'km' : 'm';
      return measure({
        k: 'route', q: `Die Karte hat den Maßstab ${ratio(K)}. Wie lang ist der eingezeichnete Weg von A nach B in Wirklichkeit?`, base: real * 10, unit, sel: true, units: ['cm', 'm', 'km'],
        pic: M.karte(pts, `1 Kästchenseite = ${c} cm auf der Karte`),
        tip: 'Erst die Länge auf der Karte in cm (Kästchenseiten zählen), dann mit dem Maßstab rechnen.', sol: `Auf der Karte: ${n} · ${c} cm = ${onMap} cm. In Wirklichkeit: ${onMap} · ${num(K)} cm = ${qs(real * 10, unit)}.`,
        traps: [[onMap * 10, 'Das ist die Länge auf der Karte. Nimm noch die Maßstabszahl.'], [n * K * 10, `Eine Kästchenseite ist ${c} cm lang, nicht 1 cm.`], [c * K * 10, 'Zähle alle Kästchenseiten des Weges.']],
      });
    },
    (R) => {
      if (R.chance(0.55)) {
        const k = R.pick([20, 50, 100, 200, 500, 1000, 10000, 25000, 50000]), c = R.int(2, 9), real = c * k; // cm
        const way = real >= 100000 && real % 100 === 0 ? qs(real * 10, 'km') : real >= 100 ? qs(real * 10, 'm') : qs(real * 10, 'cm');
        return count({
          k: 'finden', q: `${c} cm auf einem Plan sind in Wirklichkeit ${way}. Welcher Maßstab ist das? Gib die Zahl für das Fragezeichen an: 1${RT}?`, n: k,
          tip: 'Bringe beide Längen in cm. Wie oft passt die Planlänge in die wirkliche Länge?', sol: `${way} = ${num(real)} cm. ${num(real)} : ${c} = ${num(k)}, also Maßstab ${ratio(k)}.`,
          traps: [[real, `Das ist die wirkliche Länge in cm. Teile noch durch die ${c} cm auf dem Plan.`], [real * c, 'Teile die wirkliche Länge durch die Planlänge.']],
          fact: 'Beide Längen müssen in derselben Einheit stehen (cm).',
        });
      }
      // [Ding, mögliche Maßstäbe, wirkliche Länge in mm von–bis]
      const [tier, scales, from, to] = R.pick([['Käfer', [2, 4, 5], 8, 25], ['Floh', [10, 20], 2, 4], ['Samen', [5, 10], 3, 12], ['Kristall', [2, 4, 5, 10], 3, 20]]);
      const k = R.pick(scales), real = R.int(from, to), img = real * k; // mm
      return measure({
        k: 'vergroessert', q: `Auf einem Bild im Maßstab ${k}${RT}1 ist ein ${tier} ${qs(img, 'cm')} lang. Wie lang ist er in Wirklichkeit?`, base: real, unit: 'mm', sel: true,
        tip: `Beim Maßstab ${k}${RT}1 ist das Bild größer als die Wirklichkeit.`, sol: `${qs(img, 'cm')} = ${num(img)} mm. ${num(img)} mm : ${k} = ${real} mm.`,
        traps: [[img * k, 'Das Bild ist vergrößert: In Wirklichkeit ist es kleiner, also teilen.'], [img, 'Das ist die Länge im Bild.']],
      });
    },
    (R) => {
      const K = R.pick([10000, 25000, 50000]), v = R.pick([3, 4, 5, 6]);
      let c = 0, mins = 0;
      const options = []; // nur ganze Kilometer: so lässt sich ohne Komma rechnen
      for (let x = 2; x <= 48; x++) { const km = (x * K) / 100000, m = (km * 60) / v; if (Number.isInteger(km) && km >= 2 && km <= 12 && Number.isInteger(m)) options.push([x, m]); }
      [c, mins] = R.pick(options);
      const dist = c * K; // cm
      return measure({
        k: 'wanderung', q: `Auf einer Karte im Maßstab ${ratio(K)} ist ein Rundweg ${c} cm lang. Lea geht ${v} km in 1 h. Wie viele Minuten braucht sie für den Rundweg?`, base: mins * MIN, unit: 'min',
        tip: 'Erst die wirkliche Länge ausrechnen, dann: Wie viele Minuten braucht sie für 1 km?', sol: `${c} cm · ${num(K)} = ${qs(dist * 10, 'km')}. Für 1 km: ${qs(3600 / v, 'min')}. Zusammen ${mins} min.`,
        traps: [[dist / 100000 * MIN, 'Das ist die Zahl der Kilometer, nicht die Zeit. Für 1 km braucht sie mehr als 1 Minute.'], [(dist / 100000) * v * MIN, 'Teile die Strecke durch die Kilometer pro Stunde, statt malzunehmen.']],
      });
    },
  ];

  /* ======================= Anmelden ======================= */
  const gen = (list) => (lv, R, fix) => list[lv - 1](R, fix || {});
  const card = (title, text, example, pic) => ({ title, text, example, pic });

  LT.gym.station({
    id: 'm5-groessen',
    title: 'Größen-Markt 5',
    icon: '⚖️',
    grade: 5,
    parent: {
      skill: 'Größen und ihre Einheiten (Geld, Länge, Masse, Zeit), Schätzen, Dreisatz und Maßstab',
      goal: 'Mathematik Klasse 5 am Gymnasium (LehrplanPLUS 5.4.1): Größen umwandeln (auch mit dm, t und mg), gemischte und Kommaschreibweise bei Geld, Länge und Masse, Rechnen mit Größen (mal und geteilt ohne Komma), Uhrzeiten und Zeitspannen, sinnvoll schätzen, Dreisatz als Tabelle und Aufgaben zum Maßstab. Nicht dabei: an echten Gegenständen messen und Rechenregeln selbst erklären.',
      tip: 'Lassen Sie Ihr Kind im Alltag schätzen und nachmessen, Rezepte umrechnen und auf einer Karte mit Maßstab Entfernungen bestimmen.',
    },
    card: card('Größen und Einheiten', ['Jede Größe hat eine Zahl und eine Einheit. Vor dem Rechnen bringst du alles in dieselbe Einheit.', 'Mal und geteilt rechnest du ohne Komma: erst in die kleinere Einheit umwandeln.'], ['1 m = 100 cm', '1 kg = 1.000 g', '1 h = 60 min']),
    skills: [
      {
        id: 'm5-groessen-laenge', title: 'Längen', icon: '📏',
        levels: ['Lineal ablesen, eine Umrechnung wählen', 'eine Umrechnung eingeben oder zuordnen', 'gemischte Einheiten und Komma', 'Einheitentafel, ordnen', 'rechnen mit Längen, Lineal nicht ab 0', 'Sachaufgaben in zwei Schritten', 'Dreisatz mit Längen', 'mehrschrittige Sachaufgaben'],
        card: card('Längen', ['Die Einheiten sind mm, cm, dm, m und km. Am Lineal ist der Abstand zwischen zwei Zahlen 1 cm, das sind 10 mm.'], ['1 km = 1.000 m', '1 m = 10 dm = 100 cm', '1 cm = 10 mm', '3 m 5 cm = 3,05 m'], M.lineal(0, 34, 7)),
        gen: gen(laengen),
      },
      {
        id: 'm5-groessen-masse', title: 'Massen', icon: '⚖️',
        levels: ['Waage ablesen, eine Umrechnung', 'eine Umrechnung eingeben oder zuordnen', 'gemischte Einheiten und Komma', 'Einheitentafel, ordnen', 'rechnen, Waage mit zwei Seiten', 'Sachaufgaben in zwei Schritten', 'Dreisatz mit Massen', 'große Anzahlen und kleine Massen'],
        card: card('Massen', ['Die Einheiten sind mg, g, kg und t. Von einer zur nächsten ist der Faktor immer 1.000.', 'Auf der Waage ist links und rechts gleich viel, wenn sie im Gleichgewicht ist.'], ['1 t = 1.000 kg', '1 kg = 1.000 g', '1 g = 1.000 mg', '2 kg 45 g = 2,045 kg'], M.waage([], ['1 kg', '500 g'], true)),
        gen: gen(massen),
      },
      {
        id: 'm5-groessen-zeit', title: 'Zeit', icon: '🕒',
        levels: ['Uhren ablesen, eine Umrechnung wählen', 'eine Umrechnung eingeben oder zuordnen', 'gemischte Zeitangaben', 'Zeitspannen, ordnen', 'rechnen mit Zeiten', 'Zeitplan mit Pausen', 'Dreisatz mit Zeiten', 'über Mitternacht, große Anzahlen'],
        card: card('Zeit', ['Bei der Zeit ist die Umrechnungszahl nicht 10 oder 100. Eine Stunde hat 60 Minuten, ein Tag 24 Stunden.', 'Zeitspannen rechnest du am besten in Schritten: erst bis zur vollen Stunde, dann weiter.'], ['1 h = 60 min', '1 min = 60 s', '1 Tag = 24 h', '2 h 15 min = 135 min']),
        gen: gen(zeiten),
      },
      {
        id: 'm5-groessen-geld', title: 'Geld', icon: '💶',
        levels: ['Münzen und Scheine zählen', 'Euro und Cent umwandeln', 'gemischte Angaben und Komma', 'Beträge ordnen und rechnen', 'Rückgeld', 'Einkaufen mit zwei Sorten', 'Dreisatz mit Preisen', 'Angebote vergleichen'],
        card: card('Geld', ['1 Euro sind 100 Cent. Nach dem Komma stehen die Cent mit zwei Stellen.', 'Achtung: 1,5 € sind 1,50 € und damit mehr als 1,40 €.'], ['1 € = 100 ct', '3 € 5 ct = 3,05 €'], M.geld(['5 €', '2 €', '50 ct'])),
        gen: gen(geld),
      },
      {
        id: 'm5-groessen-schaetzen', title: 'Schätzen', icon: '🤔',
        levels: ['Längen schätzen', 'Massen schätzen', 'Zeiten schätzen', 'große Entfernungen und Höhen', 'Vergleichsgröße finden und Größenordnung berechnen', 'umwandeln und teilen: Wie viele ungefähr?', 'mit Vergleichsgröße in zwei Schritten rechnen', 'Behauptungen nachrechnen'],
        card: card('Schätzen mit Vergleichsgrößen', ['Zum Schätzen vergleichst du mit etwas, das du kennst. Ein großer Schritt ist ungefähr 1 m, eine Packung Mehl wiegt 1 kg.', 'Frage dich immer: Kann diese Zahl mit dieser Einheit überhaupt stimmen?'], ['Daumennagel: ungefähr 1 cm', 'Tür: ungefähr 2 m hoch', 'Zähneputzen: ungefähr 2 min']),
        gen: gen(schaetzen), frueher: schaetzenFrueher,
      },
      {
        id: 'm5-groessen-dreisatz', title: 'Dreisatz', icon: '📋',
        levels: ['Tabelle mit Schluss auf 1 (kleine Zahlen)', 'Tabelle mit Schluss auf 1', 'erst in Cent umwandeln', 'Zwischenzeile ohne die 1', 'Zwischenzeile selbst wählen', 'rückwärts: gesuchte Anzahl', 'Sachaufgabe mit Umwandlung', 'passt der Dreisatz? Rest berechnen'],
        card: card('Dreisatz', ['Wenn zur doppelten Anzahl der doppelte Wert gehört, hilft der Dreisatz. In drei Zeilen: bekannte Angabe, Zwischenzeile, gesuchte Angabe.', 'Was du links mit der Anzahl machst (mal oder geteilt), machst du rechts mit dem Wert.'], ['3 Hefte → 6 €', '1 Heft → 2 €', '5 Hefte → 10 €']),
        gen: gen(dreisatz),
      },
      {
        id: 'm5-groessen-massstab', title: 'Maßstab', icon: '🗺️',
        levels: ['Weg im Kästchenraster', 'Was bedeutet der Maßstab?', 'vom Plan in die Wirklichkeit', 'von der Karte in die Wirklichkeit', 'von der Wirklichkeit auf die Karte', 'Weg auf der Karte ausrechnen', 'Maßstab finden, vergrößerte Bilder', 'Karte und Gehtempo'],
        card: card('Maßstab', [`Der Maßstab 1${RT}100 (sprich: 1 zu 100) heißt: 1 cm auf der Karte sind 100 cm in Wirklichkeit.`, `Beim Maßstab 10${RT}1 ist das Bild zehnmal so groß wie das Original.`], [`1${RT}100: 1 cm → 1 m`, `1${RT}25.000: 4 cm → 1 km`]),
        gen: gen(massstab),
      },
    ],
  });
})();
