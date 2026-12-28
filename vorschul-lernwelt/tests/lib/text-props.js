/* Eigenschaftsprüfung des Rechen-Reporters (js/games/klasse4/text-szenen.js, text-tasks.js). Die Funktion läuft IM BROWSER (page.evaluate) und wird von
   tests/lint-text.js (Kommandozeile) und tests/suites/text.js (Suite klasse4, Job „text-logik“) gemeinsam benutzt.

   Je Fertigkeit und Stufe n Aufgaben (Standard 140, also 8 × 140 = 1120 je Fertigkeit):
   - Schema/Lint (genau eine Zahl je Satz, keine 0 und 1 im Satz, Tipp ohne Ziffern, Lesezeit ≤ 30 s), Verifikation des Erzeugers,
     Löser der Aufgabenart (aus dem sichtbaren Text) = Lösung, Wiederaufbau aus den gespeicherten Daten, JSON-fähig,
     richtige Antwort wird angenommen, falsche (±1, ×10, Ziffern vertauscht, andere Auswahl) werden abgelehnt
   - ZWEITER, UNABHÄNGIGER Weg für alle Aufgaben mit Rechenweg (Zahl eintragen, Rechnung wählen, Schätzen, Rechenwege): Der Ausdrucksbaum des Ziels
     kommt aus den Szenendaten, die Zahlen werden aus den Sätzen des Aufgabentextes gelesen (nicht aus den Erzeugerzahlen), gerechnet wird mit einem
     eigenen BigInt-Auswerter in diesem Test; ebenso werden Rechnungen der Auswahl mit einem eigenen Ausdrucksleser (Brüche aus BigInt) ausgewertet
   - Schwierigkeit steigt je Fertigkeit (Spearman, größter Rückgang, Spanne), Vielfalt je Stufe, Lücken (jede Art jeder Stufe liefert verlässlich)
   - Szenen: Sätze mit genau einer Zahl, Zahl im Satz = Zahl der Daten, alle Rechenwege eines Ziels gleich, Fragen und Kurznamen eindeutig,
     Ablenker, Nicht-Fragen, Paare; Diagramm-, Preis- und Tabellenthemen
   - Zeichnungen: Säulen, Balken, Strichlisten, Bilddiagramme, Tabellen werden als HTML/SVG erzeugt und IN DIESEM TEST GEOMETRISCH zurückgelesen
     (Gitterlinien, Balkenenden, Striche je Zeile, Bildchen × Legende, Zellen) = Daten; alles liegt im Zeichenbereich
   - von Hand gerechnete Aufgaben (Textlöser, Diagramm-, Preis- und Tabellenlöser) und abgelehnte Unsinnstexte
   - Rechtschreibung der Texte (keine Umschreibungen ue/oe, keine geraden Anführungszeichen, richtiges Minuszeichen) */
module.exports = function textProps(n) {
  const K = window.LT.k4, X = K.tx, bad = [], rows = [], mono = [], total = {}, hand = [], rejected = [], scn = [], rnd = [], spell = [], gaps = [], extra = {};
  const rank = (a) => a.map((v) => a.filter((x) => x < v).length + (a.filter((x) => x === v).length - 1) / 2);
  const spear = (a) => { const r = rank(a), l = a.map((_, i) => i), mr = (a.length - 1) / 2; let nn = 0, d1 = 0, d2 = 0; r.forEach((x, i) => { nn += (x - mr) * (l[i] - mr); d1 += (x - mr) ** 2; d2 += (l[i] - mr) ** 2; }); return nn / Math.sqrt(d1 * d2); };
  const NUMRE = /\d{1,3}(?:\.\d{3})+|\d+/g;
  const big = (s) => BigInt(String(s).replace(/\./g, ''));
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

  /* ---------- eigener Auswerter für Ausdrucksbäume (BigInt, ganze Zahlen) ---------- */
  function evalTree(d, num) {
    if (typeof d === 'string') return Object.prototype.hasOwnProperty.call(num, d) ? num[d] : undefined;
    const a = evalTree(d[1], num), b = evalTree(d[2], num);
    if (a === undefined || b === undefined || a === null || b === null) return a === undefined || b === undefined ? undefined : null;
    let r;
    switch (d[0]) {
      case '+': r = a + b; break;
      case '-': r = a - b; break;
      case '*': r = a * b; break;
      case '/': if (b === 0n || a % b !== 0n) return null; r = a / b; break;
      case 'div': if (b === 0n) return null; r = a / b; break;
      case 'mod': if (b === 0n) return null; r = a % b; break;
      case 'ceil': if (b === 0n) return null; r = (a + b - 1n) / b; break;
      default: return null;
    }
    return r >= 1n ? r : null;
  }
  /* ---------- eigener Ausdrucksleser: Zahlen, + − · : und Klammern; Brüche aus BigInt ---------- */
  const gcd = (a, b) => { a = a < 0n ? -a : a; b = b < 0n ? -b : b; while (b) { [a, b] = [b, a % b]; } return a; };
  const rat = (nn, dd) => { if (dd < 0n) { nn = -nn; dd = -dd; } const g = gcd(nn, dd) || 1n; return { n: nn / g, d: dd / g }; };
  function readExpr(s) {
    const clean = s.replace(/ /g, '').replace(/−/g, '-').replace(/·/g, '*').replace(/:/g, '/');
    const tok = clean.match(/\d{1,3}(?:\.\d{3})+|\d+|[-+*/()]/g) || [];
    if (tok.join('') !== clean) throw new Error('Zeichen im Ausdruck nicht lesbar: ' + s);
    let i = 0; const used = [];
    const fac = () => {
      const t = tok[i++];
      if (t === '(') { const v = ex(); if (tok[i++] !== ')') throw new Error('Klammer'); return v; }
      if (!/^\d/.test(t || '')) throw new Error('Zahl erwartet');
      used.push(big(t)); return rat(big(t), 1n);
    };
    const term = () => { let v = fac(); while (tok[i] === '*' || tok[i] === '/') { const o = tok[i++], w = fac(); if (o === '*') v = rat(v.n * w.n, v.d * w.d); else { if (w.n === 0n) throw new Error('durch null'); v = rat(v.n * w.d, v.d * w.n); } } return v; };
    const ex = () => { let v = term(); while (tok[i] === '+' || tok[i] === '-') { const o = tok[i++], w = term(); v = o === '+' ? rat(v.n * w.d + w.n * v.d, v.d * w.d) : rat(v.n * w.d - w.n * v.d, v.d * w.d); } return v; };
    const v = ex();
    if (i !== tok.length) throw new Error('Rest im Ausdruck: ' + s);
    return { v, used };
  }
  const isInt = (r) => r.d === 1n;
  const ratEq = (a, b) => a.n * b.d === b.n * a.d;

  /** zweiter Weg: Wert des Ziels aus den Szenendaten (Baum) und den Zahlen der SÄTZE; liefert { val, vals } oder wirft */
  function route(t) {
    const sc = X.scene(t.sc);
    if (!sc) throw new Error('Szene unbekannt');
    const num = {};
    t.have.forEach((id, i) => {
      const m = t.lines[i].match(NUMRE);
      if (!m || m.length !== 1) throw new Error('Satz ohne genau eine Zahl: ' + t.lines[i]);
      num[id] = big(m[0]);
      const f = sc.F[id] || sc.D[id];
      if (!f) throw new Error('Angabe ' + id + ' gibt es nicht');
      if (f.t(t.vars) !== t.lines[i]) throw new Error('Satz weicht von der Szene ab: ' + id);
      if (BigInt(t.vars[id]) !== num[id]) throw new Error('Zahl im Satz ≠ Zahl der Daten: ' + id);
    });
    const T = sc.T[t.r];
    if (!T) throw new Error('Ziel ' + t.r);
    const vals = [];
    T.a.forEach((d) => { const r = evalTree(d, num); if (r !== undefined) { if (r === null) throw new Error('Zwischenergebnis ungültig'); vals.push(r); } });
    if (!vals.length) throw new Error('kein Rechenweg mit den Angaben des Textes');
    if (vals.some((x) => x !== vals[0])) throw new Error('Rechenwege des Ziels ergeben Verschiedenes');
    if (t.ask.indexOf(T.ask(t.vars)) !== 0) throw new Error('Frage weicht von der Szene ab');
    return vals[0];
  }

  /** falsche Antworten, die nie angenommen werden dürfen */
  const wrongOf = (t) => {
    if (t.ui === 'choice') return t.opts.filter((o) => o !== t.a);
    const a = Number(t.a[0]), out = [[String(a + 1)], [String(a + 10)], [String(a * 10)], [String(a * 2)]];
    if (a > 1) out.push([String(a - 1)]);
    const rv = t.a[0].split('').reverse().join('');
    if (rv !== t.a[0] && rv[0] !== '0') out.push([rv]);
    out.push([], ['', ''], [t.a[0], t.a[0]], ['-' + t.a[0]], [t.a[0] + ',5'], [t.a[0] + 'x'], [' '], ['0']);
    return out.filter((w) => w.join('|') !== t.a.join('|'));
  };
  const same = (x, y) => JSON.stringify(x) === JSON.stringify(y);

  /* ============================ Fertigkeiten ============================ */
  if (!Array.isArray(X.ids) || X.ids.join() !== 'txfrage,txrechnung,txangabe,txdiagramm,txschritt,txmehr') bad.push('Fertigkeiten-Ids: ' + JSON.stringify(X.ids));
  const kindTotals = {};
  let readMax = 0;
  for (const s of X.SKILLS) {
    const means = []; total[s.id] = 0;
    if (!s.title || !s.icon || !s.levels || s.levels.length !== 8 || s.levels.some((x) => x.length < 15)) bad.push(s.id + ': Titel/Symbol/8 Stufenbeschreibungen fehlen');
    for (let lv = 1; lv <= 8; lv++) {
      let sum = 0; const seen = new Set(), kinds = {};
      for (let i = 0; i < n; i++) {
        let t;
        try { t = X.gen(s.id, lv); } catch (e) { bad.push(`${s.id}${lv} gen ${e.message}`); continue; }
        total[s.id]++;
        seen.add(t.q + JSON.stringify(t.opts || ''));
        kinds[t.k] = (kinds[t.k] || 0) + 1; kindTotals[t.k] = (kindTotals[t.k] || 0) + 1;
        if (t.skill !== s.id || t.lv !== lv || t.key !== s.id) bad.push(`${s.id}${lv} Kopf`);
        const l = X.lint(t); if (l.length) { bad.push(`${s.id}${lv} lint ${l.join()} ${t.q}`); continue; }
        const v = X.verify(t); if (v.length) bad.push(`${s.id}${lv} verify ${v.join()} ${t.q}`);
        readMax = Math.max(readMax, X.readTime(t));
        let sol; try { sol = X.solve(t); } catch (e) { sol = 'FEHLER ' + e.message; }
        if (!same(sol, t.a)) bad.push(`${s.id}${lv} Lösung ${t.q} → ${JSON.stringify(t.a)} ≠ ${JSON.stringify(sol)}`);
        const b = X.build(s.id, t.k, t.p);
        if (b.q !== t.q || !same(b.a, t.a) || !same(b.opts, t.opts) || !same(b.fig, t.fig) || b.ui !== t.ui || !same(b.way, t.way)) bad.push(`${s.id}${lv} Wiederaufbau weicht ab ${t.q}`);
        if (!same(JSON.parse(JSON.stringify(t.p)), t.p)) bad.push(`${s.id}${lv} p nicht als JSON speicherbar`);
        if (!X.check(t, t.ui === 'pad' ? t.a : t.a)) bad.push(`${s.id}${lv} richtige Antwort nicht angenommen ${t.q}`);
        if (t.ui === 'pad' && !X.check(t, ['0' + t.a[0]])) bad.push(`${s.id}${lv} führende Null müsste gelten ${t.q}`);
        for (const w of wrongOf(t)) if (X.check(t, w)) bad.push(`${s.id}${lv} falsche Antwort angenommen ${t.q} ${JSON.stringify(w)}`);
        // Wirklichkeitsnähe und Eindeutigkeit der Szenen (Korrekturrunde): eigene Prüfung an den Zahlen der Aufgabe
        if (t.vars && t.sc) {
          const v = t.vars, rb = (m) => bad.push(`${s.id}${lv} ${m}: ${t.q}`);
          if (t.sc === 'bus' && v.d1 !== undefined && ![40, 50, 60].includes((v.d2 * 60) / v.d1)) rb('[Bus Tempo] Fahrtdauer und Strecke ergeben kein glaubhaftes Tempo (' + v.d2 + ' km in ' + v.d1 + ' min)');
          if (t.sc === 'bus' && t.k === 'frage' && t.opts.includes('Wie schnell fährt der Bus?') && t.have.includes('d1') && t.have.includes('d2')) rb('[Bus Tempo] „Wie schnell?“ ist mit Dauer und Strecke beantwortbar');
          if (t.sc === 'eier' && (v.e < 4 || v.e > 6 || /Monat/.test(t.q))) rb('[Eier] ein Huhn legt etwa 5 bis 6 Eier in der Woche (300 im Jahr), nicht ' + v.e + ' im Monat');
          if (t.sc === 'sparen') {
            if (v.pr > 120 || v.g > 30 || v.w > 8 || v.a > 50 || v.d3 < 4 || v.d3 > 16) rb('[Sparen glaubwürdig] Preis ' + v.pr + ', Geschenk ' + v.g + ', Woche ' + v.w + ', Spardose ' + v.a + ', Spielfiguren ' + v.d3);
            if (t.k === 'frage' && t.opts.includes('Wie viele Spieler können mitspielen?') && t.have.includes('d3')) rb('[Sparen Spieler] „Wie viele Spieler?“ wäre mit den Spielfiguren zu erraten');
          }
          if (t.sc === 'sparen' && (v.d4 < 5 || v.d4 > 30)) rb('[Sparen glaubwürdig] der Spielwarenladen ist ' + v.d4 + ' Minuten entfernt');
          if (t.sc === 'backen' && (v.d1 < 160 || v.d1 > 200)) rb('[Backen glaubwürdig] der Ofen hat ' + v.d1 + ' Grad');
          if (t.k === 'frage' && lv >= 5) {
            // [Fragen nah] mindestens zwei falsche Fragen, zu denen GENAU EINE Angabe fehlt (eigene Zählung aus den Szenendaten)
            const sc = X.scene(t.sc), miss = (list) => list.filter((x) => !t.have.includes(x)).length;
            const lvs = (d) => (typeof d === 'string' ? [d] : [...new Set(d.slice(1).flatMap(lvs))]);
            const one = t.opts.filter((o) => o !== t.a && (sc.nah.some((x) => x.ask(v) === o && miss(x.need) === 1) || Object.values(sc.T).some((T) => T.ask(v) === o && Math.min(...T.a.map((d) => miss(lvs(d)))) === 1))).length;
            if (one < 2) rb('[Fragen nah] nur ' + one + ' nahe Fragen: ' + t.opts.join(' / '));
          }
          if (t.k === 'fehlt') {
            // [Fehlt glaubwürdig] höchstens eine falsche Antwort ist eine Nebensache, alle anderen sind Kernangaben der Szene
            const sc = X.scene(t.sc), core = Object.values(sc.F).map((f) => cap(f.l(v)));
            const side = t.opts.filter((o) => !core.includes(o)); if (side.length > 1) rb('[Fehlt glaubwürdig] ' + side.join(' / '));
          }
          if (t.sc === 'kauf' && v.pay !== undefined && (v.pay > 100 || v.pay > 3 * Math.min(v.n1 * v.p1, v.n2 * v.p2))) rb('[Kauf glaubwürdig] bezahlt ' + v.pay + ' € für ' + v.n1 * v.p1 + ' und ' + v.n2 * v.p2 + ' €');
          // [Fehlt eindeutig] Mit der Länge der ganzen Tour ließen sich Sonntag und Unterschied ebenfalls ausrechnen (Tour − Samstag)
          if (t.k === 'fehlt' && t.sc === 'rad' && /am Sonntag/.test(t.q) && t.opts.includes('Die Länge der ganzen Tour')) rb('[Fehlt eindeutig] auch die Länge der Tour würde helfen');
          if (t.sc === 'bus' && v.g && /Die Kinder sind \d+ Jahre alt/.test(t.q)) rb('[Schule glaubwürdig] eine ganze Schule ist nicht gleich alt');
          if (t.sc === 'lesen' && v.d3 !== undefined && (v.d3 < v.s - 10 || v.d3 > 2 * v.s)) rb('[Buch glaubwürdig] ' + v.d3 + ' g bei ' + v.s + ' Seiten');
          // [Wortlaut] Diese Fragen ließen offen, was mitzählt: nur die Neuen oder alle, nur eine Sorte oder beide
          const alles = [t.q].concat(t.opts || []).join(' ');
          if (/nimmt die Klasse insgesamt ein|kostet der ganze Einkauf|wenn alle Bücher einsortiert sind|alle Sticker einklebt|Wie viele Personen gehören zum Ausflug/.test(alles)) rb('[Wortlaut] mehrdeutige Frage');
          if (t.sc === 'rad' && (v.so > 60 || v.ziel > 120)) rb('[Rad glaubwürdig] Sonntag ' + v.so + ' km, Tour ' + v.ziel + ' km');
        }
        if (/Von jedem Baum|Freundinnen/.test(t.q)) bad.push(`${s.id}${lv} [Wortlaut] mehrdeutig oder falsches Genus: ${t.q}`);
        if (typeof t.tip !== 'string' || t.tip === t.show || (t.ui === 'choice' && t.opts.some((o) => t.tip.indexOf(o) >= 0 && o.length > 6))) bad.push(`${s.id}${lv} Tipp verrät die Lösung ${t.tip}`);
        // zweiter Weg
        if (t.r && t.sc && ['sch', 'meh', 'abl', 'rech', 'est', 'weg'].indexOf(t.k) >= 0) {
          try {
            const val = route(t);
            if (t.k === 'sch' || t.k === 'meh' || t.k === 'abl') { if (String(val) !== t.a[0]) bad.push(`${s.id}${lv} zweiter Weg ${val} ≠ ${t.a[0]} ${t.q}`); }
            else if (t.k === 'rech') {
              const fits = t.opts.filter((o) => { const e = readExpr(o); return isInt(e.v) && e.v.n === val; });
              if (fits.length !== 1 || fits[0] !== t.a) bad.push(`${s.id}${lv} zweiter Weg Rechnung ${t.q} ${JSON.stringify(fits)}`);
              t.opts.forEach((o) => readExpr(o).used.forEach((u) => { if (!t.lines.some((ln) => (ln.match(NUMRE) || []).some((m) => big(m) === u))) bad.push(`${s.id}${lv} Zahl ${u} der Rechnung steht nicht im Text`); }));
            } else if (t.k === 'est') {
              const x = Number(val), ratio = (o) => { const y = Number(big(o.match(NUMRE)[0])); return Math.max(x / y, y / x); };
              const rs = t.opts.map((o) => [o, ratio(o)]).sort((p, q) => p[1] - q[1]);
              if (rs[0][0] !== t.a || rs[0][1] > 1.12 || rs[1][1] < 1.7) bad.push(`${s.id}${lv} zweiter Weg Schätzen ${t.q} ${JSON.stringify(rs)}`);
            } else if (t.k === 'weg') {
              const wv = t.ways.map((wy) => { const e = readExpr(wy); return isInt(e.v) && e.v.n === val; });
              const exp = wv[0] && wv[1] ? 'Beide Wege' : wv[0] ? 'Nur Weg A' : wv[1] ? 'Nur Weg B' : 'Kein Weg';
              if (exp !== t.a) bad.push(`${s.id}${lv} zweiter Weg Rechenwege ${exp} ≠ ${t.a} ${t.q}`);
            }
          } catch (e) { bad.push(`${s.id}${lv} zweiter Weg ${e.message} ${t.q}`); }
        }
        sum += X.metric(t);
      }
      means.push(sum / Math.max(1, n));
      rows.push([s.id, lv, seen.size, Math.round(means[lv - 1] * 100) / 100, Object.keys(kinds).sort().map((k) => k + ':' + kinds[k]).join(' ')]);
      if (seen.size < 15) bad.push(`${s.id}${lv}: nur ${seen.size} verschiedene Aufgaben`);
    }
    mono.push({ id: s.id, rho: Math.round(spear(means) * 100) / 100, drop: Math.round(Math.max(...means.slice(1).map((v, i) => means[i] - v)) * 100) / 100, span: Math.round((means[7] - means[0]) * 100) / 100 });
  }
  extra.kinds = kindTotals; extra.readMax = Math.round(readMax * 10) / 10;

  /* ============================ Lücken: jede Art jeder Stufe liefert ============================ */
  for (const s of X.SKILLS) {
    for (let lv = 1; lv <= 8; lv++) {
      const wants = new Set();
      for (let i = 0; i < 300; i++) { const m = X.MIX[s.id](lv); wants.add(m[0] + '|' + (m[1] === undefined ? '' : JSON.stringify(m[1]))); }
      wants.forEach((w) => {
        const [kind, arg] = w.split('|');
        let ok = 0;
        for (let i = 0; i < 150 && !ok; i++) {
          let pl = null; try { pl = X.GEN[kind](lv, arg ? JSON.parse(arg) : undefined); } catch (e) { pl = null; }
          if (pl) ok = 1;
        }
        if (!ok) gaps.push(`${s.id}${lv}: Art ${kind} ${arg} liefert nie`);
      });
    }
  }
  gaps.forEach((g) => bad.push('Lücke ' + g));

  /* ============================ Szenen und Daten ============================ */
  X.CHARTS.forEach((ch) => { if (/Woche/.test(ch.head) && ch.pool.indexOf('So') < 0) scn.push('Diagramm ' + ch.id + ': [Woche] Überschrift sagt „Woche“, es fehlt aber Sonntag (zeigt nur einzelne Tage)'); });
  const allAsk = (sc, v) => Object.keys(sc.T).map((k) => sc.T[k].ask(v));
  X.SCENES.forEach((sc) => {
    const id = 'Szene ' + sc.id;
    if (!sc.id || !/^[a-z]+$/.test(sc.id)) scn.push(id + ': Id');
    const ids = Object.keys(sc.F), dids = Object.keys(sc.D);
    if (ids.some((x) => dids.indexOf(x) >= 0)) scn.push(id + ': Kern- und Ablenkerangaben mit gleicher Id');
    if (sc.order.slice().sort().join() !== ids.slice().sort().join()) scn.push(id + ': order ≠ Kernangaben');
    sc.X.forEach((pr) => { if (pr.length !== 2 || ids.indexOf(pr[0]) < 0 || ids.indexOf(pr[1]) < 0) scn.push(id + ': X-Paar ' + pr); });
    sc.sib.forEach((pr) => { if (pr.length !== 2 || !sc.T[pr[0]] || !sc.T[pr[1]]) scn.push(id + ': sib-Paar ' + pr); });
    if (!Array.isArray(sc.decoys) || sc.decoys.length < 3 || !Array.isArray(sc.decd) || sc.decd.length !== sc.decoys.length) scn.push(id + ': decoys/decd');
    else sc.decd.forEach((d) => { (d === null ? [] : Array.isArray(d) ? d : [d]).forEach((x) => { if (dids.indexOf(x) < 0) scn.push(id + ': decd ' + x); }); });
    if (!Array.isArray(sc.nah) || sc.nah.length < 3 || sc.nah.some((o) => typeof o.ask !== 'function' || !Array.isArray(o.need) || o.need.length < 2 || o.need.filter((x) => x === null).length > 1 || o.need.some((x) => x !== null && ids.concat(dids).indexOf(x) < 0))) scn.push(id + ': nah');
    if (Object.keys(sc.T).length < 4 || dids.length < 3 || ids.length < 3) scn.push(id + ': zu wenig Ziele/Angaben');
    let evaluated = 0;
    for (let lv = 1; lv <= 8; lv++) {
      for (let i = 0; i < 30; i++) {
        let v; try { v = sc.gen(lv); } catch (e) { scn.push(id + ' gen ' + e.message); break; }
        if (!v) continue;
        const labs = new Set(), txt = [];
        ids.concat(dids).forEach((f) => {
          const F = sc.F[f] || sc.D[f];
          if (!Number.isInteger(v[f]) || v[f] < 2) { scn.push(`${id}${lv} ${f} = ${v[f]} (ganze Zahl ≥ 2 erwartet)`); return; }
          const t = F.t(v), m = t.match(NUMRE) || [], l = F.l(v);
          txt.push(t);
          if (m.length !== 1 || big(m[0]) !== BigInt(v[f])) scn.push(`${id}${lv} ${f}: Satz „${t}“ hat nicht genau die Zahl ${v[f]}`);
          if (/\d/.test(l)) scn.push(`${id} ${f}: Kurzname mit Ziffer „${l}“`);
          if (labs.has(cap(l))) scn.push(`${id}${lv} Kurzname doppelt „${l}“`);
          labs.add(cap(l));
          if (!/^[A-ZÄÖÜ0-9].*[.]$/.test(t)) scn.push(`${id} ${f}: Satz beginnt klein/endet ohne Punkt „${t}“`);
        });
        if (/\d/.test(sc.intro(v))) scn.push(id + ': Zahl in der Einleitung');
        const asks = allAsk(sc, v);
        sc.nah.forEach((o) => { const q = o.ask(v); if (asks.indexOf(q) >= 0 || sc.decoys.some((d) => d(v) === q) || /\d/.test(q) || !/\?$/.test(q)) scn.push(`${id} nahe Frage „${q}“`); });
        if (new Set(asks).size !== asks.length) scn.push(`${id}${lv} Fragen doppelt ${asks.join(' | ')}`);
        sc.decoys.forEach((d) => { const q = d(v); if (asks.indexOf(q) >= 0) scn.push(`${id} Nicht-Frage ist eine echte Frage „${q}“`); if (/\d/.test(q) || !/\?$/.test(q)) scn.push(`${id} Nicht-Frage „${q}“`); });
        Object.keys(sc.T).forEach((tid) => {
          const T = sc.T[tid];
          if (/\d/.test(T.ask(v)) || !/\?$/.test(T.ask(v))) scn.push(`${id}.${tid} Frage „${T.ask(v)}“`);
          if (/\d/.test(T.tip(v)) || T.tip(v).length < 25) scn.push(`${id}.${tid} Tipp „${T.tip(v)}“`);
          if (!T.u || !(T.d >= 1 && T.d <= 3)) scn.push(`${id}.${tid} Einheit/Schwierigkeit`);
          const num = {}; ids.forEach((f) => { num[f] = BigInt(v[f]); });
          if (T.need && !T.need(v)) return;
          const vals = T.a.map((d) => evalTree(d, num));
          const ownOk = vals.every((x) => x !== undefined && x !== null && x === vals[0]);
          const theirs = X.valueOf(sc, v, tid);
          if (ownOk !== (theirs !== null)) scn.push(`${id}${lv}.${tid}: Auswerter uneinig (eigener ${vals.join('/')}, Erzeuger ${theirs})`);
          if (ownOk && theirs !== null && BigInt(theirs) !== vals[0]) scn.push(`${id}${lv}.${tid}: ${theirs} ≠ ${vals[0]}`);
          if (ownOk) evaluated++;
        });
      }
    }
    if (evaluated < 40) scn.push(id + ': zu selten gültige Ziele (' + evaluated + ')');
  });
  const ids2 = (a) => new Set(a).size === a.length;
  if (!ids2(X.SCENES.map((s) => s.id)) || X.SCENES.length < 8) scn.push('Szenen: Ids doppelt oder weniger als 8');
  X.CHARTS.forEach((c) => {
    const id = 'Diagramm ' + c.head;
    if (!c.head || !c.unit || !Array.isArray(c.pool) || !ids2(c.pool) || c.pool.length < 5) scn.push(id + ': Titel/Einheit/Beschriftungen');
    if (!(c.step >= 1 && c.fine >= 1 && c.step % c.fine === 0 && c.lo < c.hi)) scn.push(id + ': Skala');
    if (!c.per || !c.sym) scn.push(id + ': Bilddiagramm (per, sym)');
    if (c.pool.some((x) => /\d/.test(x))) scn.push(id + ': Ziffer in Beschriftung');
  });
  X.PRICES.forEach((p) => {
    const names = p.items.reduce((a, i) => a.concat([i[0], i[1]]), []);
    if (!p.head || p.items.length < 5 || p.items.some((i) => !(i[2] >= 2)) || !ids2(p.items.map((i) => i[0])) || !ids2(p.items.map((i) => i[1]))) scn.push('Preisliste ' + p.head);
    if (names.some((nm) => names.filter((o) => o !== nm && (o.indexOf(nm) >= 0 || nm.indexOf(o) >= 0)).length && p.items.filter((i) => i[0] === nm || i[1] === nm).length < 1)) scn.push('Preisliste Namen ' + p.head);
  });
  X.TABLES.forEach((tb) => { if (!tb.head || !tb.unit || !Array.isArray(tb.rows) || !Array.isArray(tb.cols) || tb.rows.length < 3 || tb.cols.length < 2 || !ids2(tb.rows) || !ids2(tb.cols)) scn.push('Tabelle ' + tb.head); });

  /* ============================ Zeichnungen zurücklesen ============================ */
  const num0 = (s) => parseInt(String(s).replace(/\./g, ''), 10);
  function readBack(f) {
    const box = document.createElement('div');
    box.innerHTML = X.figHtml(f);
    const out = [];
    const cap0 = box.querySelector('.tx-cap, caption');
    if (!cap0 || cap0.textContent !== f.head) out.push('Überschrift fehlt/falsch');
    const svg = box.querySelector('svg');
    const inside = () => {
      const vb = svg.getAttribute('viewBox').split(' ').map(Number);
      svg.querySelectorAll('rect,line,text').forEach((e) => {
        ['x', 'x1', 'x2'].forEach((a) => { if (e.hasAttribute(a) && (+e.getAttribute(a) < 0 || +e.getAttribute(a) > vb[2])) out.push('außerhalb (' + a + '): ' + e.outerHTML.slice(0, 60)); });
        ['y', 'y1', 'y2'].forEach((a) => { if (e.hasAttribute(a) && (+e.getAttribute(a) < 0 || +e.getAttribute(a) > vb[3])) out.push('außerhalb (' + a + '): ' + e.outerHTML.slice(0, 60)); });
      });
    };
    if (f.t === 'dgs' || f.t === 'dgb') {
      inside();
      const vert = f.t === 'dgs';
      const pos = (e, a, b) => +e.getAttribute(vert ? a : b);
      const lines = [...svg.querySelectorAll('line.tx-grid')], labels = [...svg.querySelectorAll('text.tx-ax')];
      const lp = lines.map((l) => pos(l, 'y1', 'x1'));
      if (lines.length !== f.max / f.g + 1) out.push('Gitterlinien: ' + lines.length + ' statt ' + (f.max / f.g + 1));
      const step = lp.length > 1 ? (lp[lp.length - 1] - lp[0]) / (lp.length - 1) : 0;
      lp.forEach((p, i) => { if (Math.abs(p - lp[0] - i * step) > 0.02) out.push('Gitterlinien nicht gleichmäßig'); });
      if (labels.length !== f.max / f.step + 1) out.push('Zahlen an der Achse: ' + labels.length);
      const lab = labels.map((tx) => ({ p: vert ? +tx.getAttribute('y') - 4 : +tx.getAttribute('x'), v: num0(tx.textContent) }));
      if (lab.length < 2) { out.push('zu wenig Achsenzahlen'); return out; }
      const slope = (lab[1].v - lab[0].v) / (lab[1].p - lab[0].p);
      const tol = 0.02 * Math.abs(slope) + 0.01; // die Zeichnung rundet Koordinaten auf 0,01
      lab.forEach((q) => { if (Math.abs(lab[0].v + (q.p - lab[0].p) * slope - q.v) > tol) out.push('Achsenzahl ' + q.v + ' liegt nicht auf der Skala'); if (!lp.some((p) => Math.abs(p - q.p) < 0.1)) out.push('Achsenzahl ohne Gitterlinie'); });
      lab.forEach((q) => { if (q.v % f.step !== 0) out.push('Achsenzahl ' + q.v + ' kein Vielfaches von ' + f.step); });
      const at = (p) => lab[0].v + (p - lab[0].p) * slope;
      const bars = [...svg.querySelectorAll('rect.tx-bar')], cats = [...svg.querySelectorAll('text.tx-cat')];
      if (bars.length !== f.vals.length || cats.length !== f.cats.length) out.push('Anzahl Balken/Beschriftungen');
      bars.forEach((b, i) => {
        const end = vert ? +b.getAttribute('y') : +b.getAttribute('x') + +b.getAttribute('width');
        const start = vert ? +b.getAttribute('y') + +b.getAttribute('height') : +b.getAttribute('x');
        const v = at(end);
        if (Math.abs(v - f.vals[i]) > tol) out.push(`Balken ${i}: gelesen ${v.toFixed(2)} statt ${f.vals[i]}`);
        if (Math.abs(at(start)) > tol) out.push(`Balken ${i} beginnt nicht bei 0`);
        if (!lp.some((p) => Math.abs(p - end) < 0.1)) out.push(`Balkenende ${i} liegt nicht auf einer Gitterlinie`);
        if (!cats[i] || cats[i].textContent !== f.cats[i]) out.push('Beschriftung ' + i + ' falsch');
        else {
          const mid = vert ? +b.getAttribute('x') + +b.getAttribute('width') / 2 : +b.getAttribute('y') + +b.getAttribute('height') / 2;
          const cm = vert ? +cats[i].getAttribute('x') : +cats[i].getAttribute('y') - 4;
          if (Math.abs(mid - cm) > 1.5) out.push('Beschriftung ' + i + ' steht nicht beim Balken');
        }
      });
      if (!vert) { // Balken untereinander ohne Überlappung
        const ys = bars.map((b) => [+b.getAttribute('y'), +b.getAttribute('y') + +b.getAttribute('height')]);
        ys.forEach((r, i) => { if (i && r[0] < ys[i - 1][1]) out.push('Balken überlappen'); });
      }
    } else if (f.t === 'dgt' || f.t === 'dgp') {
      inside();
      const rowsEl = [...svg.querySelectorAll('g.tx-row')];
      if (rowsEl.length !== f.cats.length) out.push('Zeilen ' + rowsEl.length);
      let per = 1;
      if (f.t === 'dgp') {
        const m = /= (\d+) /.exec((box.querySelector('.tx-dleg') || {}).textContent || '');
        per = m ? +m[1] : 0;
        if (!per || per !== f.per) out.push('Legende: ' + (m && m[0]));
        if ((box.querySelector('.tx-legsym') || {}).textContent !== f.sym) out.push('Legendensymbol');
      } else if (!/Strich steht für eins/.test((box.querySelector('.tx-dleg') || {}).textContent || '')) out.push('Legende der Strichliste');
      rowsEl.forEach((g, i) => {
        if (g.querySelector('text.tx-cat').textContent !== f.cats[i]) out.push('Zeilenname ' + i);
        if (f.t === 'dgt') {
          const ver = [...g.querySelectorAll('line.tl:not(.tl5)')], cross = [...g.querySelectorAll('line.tl5')];
          const v = ver.length + cross.length;
          if (v !== f.vals[i]) out.push(`Strichliste Zeile ${i}: gezählt ${v} statt ${f.vals[i]}`);
          if (cross.length !== Math.floor(f.vals[i] / 5)) out.push('Bündel falsch');
          cross.forEach((c, k) => { // der Querstrich überdeckt die vier Striche seiner Gruppe
            const grp = ver.slice(k * 4, k * 4 + 4).map((l) => +l.getAttribute('x1'));
            if (grp.length !== 4 || !(Math.min(+c.getAttribute('x1'), +c.getAttribute('x2')) < Math.min(...grp) && Math.max(+c.getAttribute('x1'), +c.getAttribute('x2')) > Math.max(...grp))) out.push('Querstrich liegt nicht über den vier Strichen');
          });
        } else {
          const sy = [...g.querySelectorAll('text.tx-sym')];
          if (sy.length * per !== f.vals[i]) out.push(`Bilddiagramm Zeile ${i}: ${sy.length} × ${per} ≠ ${f.vals[i]}`);
          if (sy.some((e) => e.textContent !== f.sym)) out.push('Symbol falsch');
        }
      });
    } else if (f.t === 'dgl') {
      const rs = [...box.querySelectorAll('tbody tr')];
      if (rs.length !== f.items.length) out.push('Preiszeilen');
      rs.forEach((r, i) => { if (r.querySelector('th').textContent !== f.items[i][0] || r.querySelector('td').textContent !== f.items[i][2] + ' €') out.push('Preiszeile ' + i); });
    } else if (f.t === 'dgz') {
      const cs = [...box.querySelectorAll('thead th')].map((e) => e.textContent), rs = [...box.querySelectorAll('tbody tr')];
      if (!same(cs, f.cols)) out.push('Spaltenköpfe');
      if (rs.length !== f.rows.length) out.push('Zeilen');
      rs.forEach((r, i) => { if (r.querySelector('th').textContent !== f.rows[i] || !same([...r.querySelectorAll('td')].map((e) => +e.textContent), f.vals[i])) out.push('Tabellenzeile ' + i); });
    } else out.push('Art ' + f.t);
    return out;
  }
  let figCount = 0; const figForm = {};
  X.SKILLS.forEach((s) => {
    for (let lv = 1; lv <= 8; lv++) {
      for (let i = 0; i < Math.min(n, 60); i++) {
        const t = X.gen(s.id, lv);
        if (!t.fig) continue;
        figCount++; figForm[t.fig.t] = (figForm[t.fig.t] || 0) + 1;
        readBack(t.fig).forEach((m) => rnd.push(`${s.id}${lv} ${t.fig.t} ${m}`));
      }
    }
  });
  extra.figs = figCount; extra.figForm = figForm;

  /* ============================ von Hand gerechnet ============================ */
  const mk = (k, intro, lines, ask, o) => Object.assign({ k, ui: 'pad', lines, nd: 0, intro, ask, q: [intro, lines.join(' '), o && o.note, ask].filter(Boolean).join(' ') }, o || {});
  const N = (i) => ['n', i];
  const P = (op, a, b) => [op, a, b];
  const solveOf = (t) => { try { return JSON.stringify(X.solve(t)); } catch (e) { return 'FEHLER ' + e.message; } };
  const G = (name, t, exp) => { const got = solveOf(t); if (got !== JSON.stringify(exp)) hand.push(`${name}: ${got} statt ${JSON.stringify(exp)}`); };
  const hs = (nm, ...a) => G(nm, ...a);
  const D = 'Im Garten ist Erntezeit.';
  // Zahl eintragen: Rechenplan über die Zahlen des Textes
  hs('12 Hefte zu 3 € = 36', mk('sch', 'Mia ist im Laden.', ['Mia kauft 12 Hefte.', 'Ein Heft kostet 3 €.'], 'Wie viel Euro kosten die Hefte zusammen?', { plan: P('*', N(0), N(1)) }), ['36']);
  hs('50 − 4 · 7 = 22', mk('sch', 'Lena ist im Laden.', ['Lena bezahlt mit 50 €.', 'Lena kauft 4 Blöcke.', 'Ein Block kostet 7 €.'], 'Wie viel Euro Rückgeld bekommt Lena?', { plan: P('-', N(0), P('*', N(1), N(2))) }), ['22']);
  hs('überflüssige Angabe: 6 · 4 = 24 (8 Regale zählen nicht)', mk('abl', 'Mia ist im Laden.', ['Der Laden hat 8 Regale.', 'Mia kauft 6 Blöcke.', 'Ein Block kostet 4 €.'], 'Wie viel Euro kosten die Blöcke zusammen?', { plan: P('*', N(1), N(2)), nd: 1, note: 'Nicht alle Angaben werden gebraucht.' }), ['24']);
  hs('aufrunden: 85 Äpfel, 12 je Kiste = 8 Kisten', mk('meh', D, ['Es werden 85 Äpfel gepflückt.', 'In eine Kiste passen 12 Äpfel.'], 'Wie viele Kisten werden mindestens gebraucht?', { plan: P('ceil', N(0), N(1)) }), ['8']);
  hs('Rest: 47 Murmeln, 6 je Beutel = 5 übrig', mk('meh', 'Jonas spielt mit Murmeln.', ['Jonas hat 47 Murmeln.', 'In einen Beutel kommen 6 Murmeln.'], 'Wie viele Murmeln bleiben übrig?', { plan: P('mod', N(0), N(1)) }), ['5']);
  hs('volle Beutel: 47 durch 6 = 7', mk('meh', 'Jonas spielt mit Murmeln.', ['Jonas hat 47 Murmeln.', 'In einen Beutel kommen 6 Murmeln.'], 'Wie viele Beutel werden voll?', { plan: P('div', N(0), N(1)) }), ['7']);
  hs('teilen ohne Rest: 96 Seiten in 8 Tagen = 12', mk('sch', 'Ben liest ein Buch.', ['Das Buch hat 96 Seiten.', 'Ben liest 8 Tage lang.'], 'Wie viele Seiten liest Ben jeden Tag?', { plan: P('/', N(0), N(1)) }), ['12']);
  hs('zwei Schritte mit Klammer: (45 + 38) · 2 = 166', mk('meh', 'Nele sammelt Karten.', ['Nele hat 45 Karten.', 'Ihre Freundin hat 38 Karten.', 'Alle Karten werden 2-mal gebraucht.'], 'Wie viele Karten sind es insgesamt?', { plan: P('*', P('+', N(0), N(1)), N(2)) }), ['166']);
  hs('Tausenderpunkt: 1.250 − 380 = 870', mk('sch', 'Der Zug fährt los.', ['Die Strecke ist 1.250 km lang.', 'Der Zug ist schon 380 km gefahren.'], 'Wie viele Kilometer sind es noch?', { plan: P('-', N(0), N(1)) }), ['870']);
  hs('Zahl mehrmals im Plan: 7 · 7 − 9 = 40', mk('meh', 'Lara baut ein Feld.', ['Das Feld hat 7 Reihen.', 'Das Feld hat 7 Beete.', 'Es fehlen 9 Beete.'], 'Wie viele Beete gibt es?', { plan: P('-', P('*', N(0), N(1)), N(2)) }), ['40']);
  // Rechnung wählen
  const rl = ['Es sind 128 Kerzen da.', 'Es werden 54 Kerzen verkauft.', 'Es werden 9 Kartons verkauft.', 'In jeden Karton kommen 7 Kerzen.'];
  const rp = P('-', N(0), P('+', N(1), P('*', N(2), N(3))));
  hs('Rechnung wählen: 128 − (54 + 9 · 7) = 11', mk('rech', 'Der Laden verkauft Kerzen.', rl, 'Welche Rechnung passt?', { ui: 'choice', plan: rp, opts: ['128 − (54 + 9 · 7)', '128 − 54 + 9 · 7', '(128 − 54) · 9 + 7', '(128 − 54 − 9) · 7'], a: '128 − (54 + 9 · 7)' }), '128 − (54 + 9 · 7)');
  // Schätzen
  const el = ['Eine Schule hat 19 Klassen.', 'In jeder Klasse sind 31 Kinder.'];
  hs('Schätzen: 19 · 31 = 589 ≈ 600', mk('est', 'In der Schule wird gezählt.', el, 'Welche Zahl passt ungefähr?', { ui: 'choice', plan: P('*', N(0), N(1)), opts: ['600 Kinder', '300 Kinder', '1.200 Kinder', '60 Kinder'] }), '600 Kinder');
  // Rechenwege
  const wl = ['Es gibt 17 Kisten.', 'In jeder Kiste sind 8 Birnen.', 'Es gibt 4 Taschen.', 'In jeder Tasche sind 6 Birnen.'];
  const wp = P('+', P('*', N(0), N(1)), P('*', N(2), N(3)));
  const weg = (a, b) => mk('weg', 'Auf dem Markt liegen Birnen.', wl, 'Wie viele Birnen sind es?', { ui: 'choice', plan: wp, ways: [a, b], note: 'Weg A: ' + a + ' Weg B: ' + b });
  hs('Weg: nur A (136 + 24 = 160)', weg('17 · 8 + 4 · 6', '(17 + 4) · (8 + 6)'), 'Nur Weg A');
  hs('Weg: nur B', weg('(17 + 4) · (8 + 6)', '4 · 6 + 17 · 8'), 'Nur Weg B');
  hs('Weg: beide', weg('4 · 6 + 17 · 8', '17 · 8 + 4 · 6'), 'Beide Wege');
  hs('Weg: keiner', weg('17 + 8 + 4 · 6', '(17 + 4) · 8 + 6'), 'Kein Weg');
  // Diagramme: Säulen mit den Werten 10, 20, 15, 30
  const fg = { t: 'dgs', head: 'Verkauf', unit: 'Stück', cats: ['A', 'B', 'C', 'D'], vals: [10, 20, 15, 30], step: 10, g: 5, max: 40 };
  const dg = (q, opts) => ({ k: 'dgs', ui: opts ? 'choice' : 'pad', q, fig: fg, opts });
  hs('Säulen: ablesen B = 20', dg('Wie viele Stück sind es bei „B“?'), ['20']);
  hs('Säulen: A und C = 25', dg('Wie viele Stück sind es bei „A“ und „C“ zusammen?'), ['25']);
  hs('Säulen: D mehr als A = 20', dg('Wie viele Stück mehr sind es bei „D“ als bei „A“?'), ['20']);
  hs('Säulen: insgesamt 75', dg('Wie viele Stück sind es insgesamt?'), ['75']);
  hs('Säulen: A, B, C = 45', dg('Wie viele Stück sind es bei „A“, „B“ und „C“ zusammen?'), ['45']);
  hs('Säulen: ohne B = 55', dg('Wie viele Stück sind es ohne „B“?'), ['55']);
  hs('Säulen: größter minus kleinster = 20', dg('Um wie viele Stück ist der größte Wert größer als der kleinste Wert?'), ['20']);
  hs('Säulen: A und B zusammen mehr als C = 15', dg('Wie viele Stück sind es bei „A“ und „B“ zusammen mehr als bei „C“?'), ['15']);
  hs('Säulen: größter Wert = D', dg('Welche Beschriftung gehört zum größten Wert?', ['A', 'B', 'C', 'D']), 'D');
  hs('Säulen: kleinster Wert = A', dg('Welche Beschriftung gehört zum kleinsten Wert?', ['A', 'B', 'C', 'D']), 'A');
  hs('Säulen: doppelt so groß wie A = B', dg('Welche Beschriftung gehört zu einem Wert, der doppelt so groß ist wie bei „A“?', ['B', 'C', 'D']), 'B');
  // Preisliste
  const pf = { t: 'dgl', head: 'Preisliste', unit: '€', items: [['Brezel', 'Brezeln', 2], ['Croissant', 'Croissants', 3], ['Apfeltasche', 'Apfeltaschen', 4]] };
  const pr = (q) => ({ k: 'dgl', ui: 'pad', q, fig: pf });
  hs('Preise: 3 Brezeln + 2 Croissants = 12 €', pr('Sara kauft 3 Brezeln und 2 Croissants. Wie viel Euro kostet das zusammen?'), ['12']);
  hs('Preise: 20 − 4 · 3 = 8 € Rückgeld', pr('Ben kauft 4 Croissants und bezahlt mit 20 €. Wie viel Euro Rückgeld bekommt Ben?'), ['8']);
  hs('Preise: 17 € durch 2 = 8 Brezeln', pr('Tim hat 17 €. Wie viele Brezeln kann Tim dafür höchstens kaufen?'), ['8']);
  hs('Preise: 5 Croissants − 3 Brezeln = 9 €', pr('Wie viel Euro kosten 5 Croissants mehr als 3 Brezeln?'), ['9']);
  // Tabelle
  const tf = { t: 'dgz', head: 'Kinder', unit: 'Kinder', cols: ['M', 'J'], rows: ['4a', '4b', '4c'], vals: [[11, 15], [16, 17], [11, 13]] };
  const tb = (q, opts) => ({ k: 'dgz', ui: opts ? 'choice' : 'pad', q, fig: tf, opts });
  hs('Tabelle: Zeile 4a, Spalte J = 15', tb('Lies in der Zeile „4a“ und der Spalte „J“ ab: Wie viele Kinder sind es?'), ['15']);
  hs('Tabelle: Zeile 4b = 33', tb('Wie viele Kinder sind es in der Zeile „4b“ zusammen?'), ['33']);
  hs('Tabelle: Spalte J = 45', tb('Wie viele Kinder sind es in der Spalte „J“ zusammen?'), ['45']);
  hs('Tabelle: Spalte J, 4b mehr als 4c = 4', tb('Lies in der Spalte „J“ ab: Wie viele Kinder mehr sind es in der Zeile „4b“ als in der Zeile „4c“?'), ['4']);
  hs('Tabelle: ganze Tabelle = 83', tb('Wie viele Kinder sind es in der ganzen Tabelle zusammen?'), ['83']);
  hs('Tabelle: meiste Zeile = 4b', tb('Welche Zeile hat insgesamt die meisten Kinder?', ['4a', '4b', '4c']), '4b');
  // Szene „kauf“: Fragen, Überflüssiges, Fehlendes – Zahlen von Hand gewählt
  const kauf = X.scene('kauf');
  // Szene „kauf“ mit Zahlen von Hand: Frage, überflüssige und fehlende Angabe
  if (kauf) {
    const v = Object.assign({}, kauf.gen(3), { nm: 0, n1: 12, p1: 3, n2: 5, p2: 4, pay: 50, has: 50, d1: 5, d2: 9, d3: 300, d4: 2 });
    const line = (id) => (kauf.F[id] || kauf.D[id]).t(v), lab = (id) => cap((kauf.F[id] || kauf.D[id]).l(v));
    const mkT = (k, have, ask, opts) => { const t = { k, ui: 'choice', sc: 'kauf', vars: v, have, intro: kauf.intro(v), lines: have.map(line), ask, opts }; t.q = [t.intro, t.lines.join(' '), ask].join(' '); return t; };
    const c1 = kauf.T.c1.ask(v), r1 = kauf.T.r1.ask(v), h1 = kauf.T.h1.ask(v);
    if (r1 !== 'Wie viel Euro Rückgeld bekommt Mia?' || kauf.decoys[0](v) !== 'Wie alt ist Mia?') hand.push('Szene kauf: Fragetexte unerwartet ' + r1);
    const SU = ' Welche Angabe im Text brauchst du dafür nicht?', SF = ' Eine Angabe fehlt, damit man das ausrechnen kann. Welche?';
    const t1 = mkT('frage', ['n1', 'p1'], 'Welche Frage lässt sich mit diesen Angaben beantworten?', [c1, r1, 'Wie alt ist Mia?', h1]); hs('Frage (voll): Gesamtpreis', t1, c1);
    const t2 = mkT('frage', ['n1', 'p1', 'd2'], 'Welche Frage lässt sich mit diesen Angaben beantworten?', ['Wie alt ist Mia?', r1, h1]); hs('Frage (voll): Alter', t2, 'Wie alt ist Mia?');
    const t3 = mkT('ueber', ['n1', 'p1', 'd1'], c1 + SU, [lab('n1'), lab('p1'), lab('d1')]); hs('Überflüssig (voll): Regale', t3, lab('d1'));
    const t4 = mkT('fehlt', ['n1', 'pay'], r1 + SF, [lab('p1'), lab('n2'), lab('has'), lab('d2')]); hs('Fehlt (voll): Preis pro Stück', t4, lab('p1'));
    // abgelehnt: zwei beantwortbare Fragen, keine beantwortbare, zwei überflüssige, zwei fehlende
    const rej = (name, t) => { const r = solveOf(t); if (!/^"?FEHLER/.test(r) && !/FEHLER/.test(r)) rejected.push(name + ' → ' + r); };
    rej('Frage mit zwei beantwortbaren Fragen', mkT('frage', ['n1', 'p1', 'd2'], 'Welche Frage lässt sich mit diesen Angaben beantworten?', [c1, 'Wie alt ist Mia?', r1]));
    rej('Frage ohne beantwortbare Frage', mkT('frage', ['n1', 'p1'], 'Welche Frage lässt sich mit diesen Angaben beantworten?', [r1, 'Wie alt ist Mia?', h1]));
    rej('Frage, deren Antwort schon im Text steht', mkT('frage', ['n1', 'p1', 'd2'], 'Welche Frage lässt sich mit diesen Angaben beantworten?', [kauf.T.c1.ask(v), 'Wie alt ist Mia?']));
    rej('Überflüssig mit zwei unnötigen Angaben', mkT('ueber', ['n1', 'p1', 'd1', 'd4'], c1 + SU, [lab('d1'), lab('d4'), lab('p1')]));
    rej('Überflüssig mit unbekannter Option', mkT('ueber', ['n1', 'p1', 'd1'], c1 + SU, [lab('d1'), lab('p1'), 'Das Wetter']));
    rej('Fehlt mit zwei fehlenden Angaben', mkT('fehlt', ['n1'], r1 + SF, [lab('p1'), lab('pay'), lab('d2')]));
    rej('Fehlt mit nötiger Angabe als Ablenker', mkT('fehlt', ['n1', 'pay'], r1 + SF, [lab('p1'), lab('n1'), lab('d2')]));
    rej('Fehlt ohne Frage-Schluss', Object.assign(mkT('fehlt', ['n1', 'pay'], r1 + SF, [lab('p1'), lab('d2'), lab('has')]), { ask: r1 }));
  }
  // abgelehnte Unsinnstexte der Zahlen-Aufgaben
  const rej2 = (name, t) => { const r = solveOf(t); if (!/FEHLER/.test(r)) rejected.push(name + ' → ' + r); };
  rej2('ungenutzte Zahl ohne Hinweis', mk('sch', 'Mia ist im Laden.', ['Der Laden hat 8 Regale.', 'Mia kauft 6 Blöcke.', 'Ein Block kostet 4 €.'], 'Wie viel Euro kosten die Blöcke zusammen?', { plan: P('*', N(1), N(2)) }));
  rej2('Satz mit zwei Zahlen', mk('sch', 'Mia ist im Laden.', ['Mia kauft 6 Blöcke zu 4 €.', 'Mia hat 3 Freunde.'], 'Wie viel Euro kosten die Blöcke?', { plan: P('*', N(0), N(1)) }));
  rej2('Angaben stehen nicht im Text', Object.assign(mk('sch', 'Mia ist im Laden.', ['Mia kauft 6 Blöcke.', 'Ein Block kostet 4 €.'], 'Wie viel Euro kosten die Blöcke?', { plan: P('*', N(0), N(1)) }), { q: 'Wie viel Euro kosten die Blöcke?' }));
  rej2('Rechenplan ohne Angaben', mk('sch', 'Mia ist im Laden.', [], 'Wie viel Euro?', { plan: P('*', N(0), N(1)) }));
  rej2('Rechnung: zwei passende', mk('rech', 'Der Laden verkauft Kerzen.', rl, 'Welche Rechnung passt?', { ui: 'choice', plan: rp, opts: ['128 − (54 + 9 · 7)', '128 − 54 − 9 · 7', '(128 − 54) · 9 + 7'] }));
  rej2('Rechnung: Zahl steht nicht im Text', mk('rech', 'Der Laden verkauft Kerzen.', rl, 'Welche Rechnung passt?', { ui: 'choice', plan: rp, opts: ['128 − (54 + 9 · 7)', '128 − (55 + 9 · 7)', '(128 − 54) · 9 + 7'] }));
  rej2('Rechnung: keine ganze Zahl', mk('rech', 'Der Laden verkauft Kerzen.', rl, 'Welche Rechnung passt?', { ui: 'choice', plan: rp, opts: ['128 − (54 + 9 · 7)', '128 : (54 + 9)', '(128 − 54) · 9 + 7'] }));
  rej2('Schätzen: zweitbeste Zahl zu nah', mk('est', 'In der Schule wird gezählt.', el, 'Welche Zahl passt ungefähr?', { ui: 'choice', plan: P('*', N(0), N(1)), opts: ['600 Kinder', '500 Kinder', '1.200 Kinder'] }));
  rej2('Schätzen: keine Zahl nah genug', mk('est', 'In der Schule wird gezählt.', el, 'Welche Zahl passt ungefähr?', { ui: 'choice', plan: P('*', N(0), N(1)), opts: ['300 Kinder', '1.200 Kinder', '60 Kinder'] }));
  rej2('Rechenwege: beide gleich', weg('17 · 8 + 4 · 6', '17 · 8 + 4 · 6'));
  rej2('Rechenwege stehen nicht im Text', Object.assign(weg('17 · 8 + 4 · 6', '(17 + 4) · (8 + 6)'), { q: 'Wie viele Birnen sind es?' }));
  rej2('Rechenwege: Zahl steht nicht im Text', weg('17 · 8 + 4 · 7', '(17 + 4) · (8 + 6)'));
  rej2('Diagramm: Unterschied wäre negativ', dg('Wie viele Stück mehr sind es bei „A“ als bei „D“?'));
  rej2('Diagramm: unbekannte Beschriftung', dg('Wie viele Stück sind es bei „Z“?'));
  rej2('Diagramm: Frage nicht lesbar', dg('Wie ist das Wetter bei „A“?'));
  rej2('Diagramm: zweimal dasselbe', dg('Wie viele Stück sind es bei „A“ und „A“ zusammen?'));
  rej2('Diagramm: größter Wert nicht eindeutig', Object.assign(dg('Welche Beschriftung gehört zum größten Wert?', ['A', 'B', 'C']), { fig: Object.assign({}, fg, { vals: [30, 20, 30, 10] }) }));
  rej2('Diagramm: doppelt so groß, Bezug unter den Optionen', dg('Welche Beschriftung gehört zu einem Wert, der doppelt so groß ist wie bei „A“?', ['A', 'B', 'C']));
  rej2('Preisliste: unbekannte Ware', pr('Sara kauft 3 Kuchen und 2 Croissants. Wie viel Euro kostet das zusammen?'));
  rej2('Preisliste: Frage nicht lesbar', pr('Wer kauft 3 Brezeln?'));
  rej2('Tabelle: unbekannte Zeile', tb('Wie viele Kinder sind es in der Zeile „5a“ zusammen?'));
  rej2('Tabelle: meiste Zeile nicht eindeutig', Object.assign(tb('Welche Zeile hat insgesamt die meisten Kinder?', ['4a', '4b']), { fig: Object.assign({}, tf, { vals: [[10, 10], [10, 10], [1, 2]] }) }));
  rej2('Tabelle: Unterschied nicht positiv', tb('Lies in der Spalte „J“ ab: Wie viele Kinder mehr sind es in der Zeile „4c“ als in der Zeile „4b“?'));
  rej2('Aufgabenart unbekannt', { k: 'xyz', q: 'Text' });
  // Lint lehnt schlechte Aufgaben ab
  const lintCase = (name, patch) => {
    const t = X.gen('txschritt', 3);
    Object.assign(t, patch(t));
    if (!X.lint(t).length) rejected.push('Lint nimmt an: ' + name);
  };
  lintCase('Tipp mit Ziffer', (t) => ({ tip: 'Rechne 3 mal 4 und ziehe das Ergebnis dann sorgfältig vom Anfang ab.' }));
  lintCase('Tipp zu kurz', () => ({ tip: 'Rechne.' }));
  lintCase('Antwort 0', () => ({ a: ['0'] }));
  lintCase('Antwort mit Komma', () => ({ a: ['3,5'] }));
  lintCase('Satz mit zwei Zahlen', (t) => ({ lines: [t.lines[0] + ' 5 Stück.'].concat(t.lines.slice(1)) }));
  lintCase('Satz mit der Zahl 1', (t) => ({ lines: ['Mia kauft 1 Heft.'].concat(t.lines.slice(1)) }));
  lintCase('Text zu lang zum Lesen', (t) => ({ q: t.q + ' ' + 'Das ist ein sehr langer Satz, der viele Wörter enthält. '.repeat(14) }));
  lintCase('Text mit undefined', (t) => ({ q: t.q + ' undefined' }));
  lintCase('Text mit doppeltem Leerzeichen', (t) => ({ q: t.q.replace(' ', '  ') }));
  lintCase('q passt nicht zu den Teilen', (t) => ({ q: t.q + ' Noch ein Satz.' }));
  lintCase('Zahl ab 1000 ohne Tausenderpunkt', (t) => ({ q: t.q.replace(/\d+/, '1500') }));

  /* ============================ Rechtschreibung ============================ */
  const corpus = new Set();
  X.SKILLS.forEach((s) => { for (let lv = 1; lv <= 8; lv++) { for (let i = 0; i < 40; i++) { const t = X.gen(s.id, lv); [t.q, t.tip, t.show, t.a && t.a.join, ...(t.opts || []), ...(t.way || []), (t.fig && t.fig.head)].forEach((x) => { if (typeof x === 'string') corpus.add(x); }); } } });
  X.SCENES.forEach((sc) => { const v = sc.gen(5); if (!v) return; corpus.add(sc.intro(v)); Object.keys(sc.F).forEach((k) => corpus.add(sc.F[k].t(v) + ' ' + sc.F[k].l(v))); Object.keys(sc.D).forEach((k) => corpus.add(sc.D[k].t(v) + ' ' + sc.D[k].l(v))); Object.keys(sc.T).forEach((k) => { corpus.add(sc.T[k].ask(v)); corpus.add(sc.T[k].tip(v)); }); sc.decoys.forEach((d) => corpus.add(d(v))); sc.nah.forEach((o) => corpus.add(o.ask(v))); });
  X.CHARTS.forEach((c) => { corpus.add(c.head); corpus.add(c.unit); c.pool.forEach((x) => corpus.add(x)); });
  X.PRICES.forEach((p) => { corpus.add(p.head); p.items.forEach((i) => { corpus.add(i[0]); corpus.add(i[1]); }); });
  X.TABLES.forEach((tb2) => { corpus.add(tb2.head); corpus.add(tb2.unit); tb2.rows.forEach((x) => corpus.add(x)); tb2.cols.forEach((x) => corpus.add(x)); });
  X.SKILLS.forEach((s) => { corpus.add(s.title); s.levels.forEach((l) => corpus.add(l)); });
  const TRANSLIT = /\b(fuer|ueber|Ueber|Uebung|Loesung|groesser|Groesse|naechste[nrsm]?|koennen|moechte|zurueck|pruefen|Zaehler|Maerz|Gruesse|Fuenf|fuenf|zwoelf|dreissig|Woerter|Raetsel|Aepfel|Baeume|Buecher|Kaese|Broetchen|Kuechen|Staedte|Schueler|Muetter|Saefte|Gaerten|waehlen|Waehle|gehoert|hoeren|noetig|moeglich|Tuer|Muell)\b/;
  corpus.forEach((x) => {
    if (TRANSLIT.test(x)) spell.push('Umschreibung: ' + x);
    if (/["']/.test(x)) spell.push('gerade Anführungszeichen: ' + x);
    if (/\s-\s|\d-\d/.test(x)) spell.push('Bindestrich statt Minuszeichen: ' + x);
    if (/ss\b.*\bgross|\bstrasse\b/i.test(x)) spell.push('ß: ' + x);
    if (/\.\.\.|\s[.,?!]|[,.;:?!][A-Za-zÄÖÜäöü]/.test(x.replace(/\d[.,]\d/g, '')) && !/\d\.\d{3}/.test(x)) spell.push('Satzzeichen: ' + x);
    if (/[„“]/.test(x) && (x.split('„').length !== x.split('“').length)) spell.push('Anführungszeichen paarweise: ' + x);
    if (/\b(Lena|Mia|Nele|Emma|Lara|Sara|Anna|Jonas|Ben|Paul|Finn|Tim|Luis|Max)s\b/.test(x)) spell.push('Genitiv-s am Namen: ' + x);
  });
  extra.corpus = corpus.size;
  return { rows, bad, mono, total, hand, rejected, scn, rnd, spell, gaps, extra };
};
