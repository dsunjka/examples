/* Eigenschaftsprüfung des Zahlen-Zeppelins (js/games/klasse4/zeppelin-tasks.js). Die Funktion läuft IM BROWSER (page.evaluate) und wird von
   tests/lint-zeppelin.js (Kommandozeile) und tests/suites/zeppelin.js (Suite klasse4, Job „zeppelin“) gemeinsam benutzt.
   Prüft je Fertigkeit und Stufe n Aufgaben: Schema/Lint, Verifikation (genau eine richtige Antwort, Zahlenstrahl-Toleranz), unabhängiger Löser
   = Lösung, Wiederaufbau aus Art + Parametern, richtige Antwort wird angenommen, abgewandelte nicht, Vielfalt, Schwierigkeitsmaß steigt (Spearman). */
module.exports = function zeppelinProps(n) {
  const K = window.LT.k4, Z = K.zep, bad = [], rows = [], mono = [], total = {};
  const rank = (a) => a.map((v) => a.filter((x) => x < v).length + (a.filter((x) => x === v).length - 1) / 2);
  const spear = (a) => { const r = rank(a), l = a.map((_, i) => i), mr = (a.length - 1) / 2; let nn = 0, d1 = 0, d2 = 0; r.forEach((x, i) => { nn += (x - mr) * (l[i] - mr); d1 += (x - mr) ** 2; d2 += (l[i] - mr) ** 2; }); return nn / Math.sqrt(d1 * d2); };
  const asGiven = (t, x) => (t.ui === 'pad' && !Array.isArray(t.a) ? [x] : x); // Zahlenblock liefert immer eine Liste
  const wrongOf = (t) => {
    if (t.ui === 'choice') return t.opts.filter((o) => o !== t.a);
    if (t.ui === 'line') return [t.a + t.sc[1], t.a - t.sc[1]].filter((v) => v >= t.sc[0] && v <= t.sc[0] + t.sc[1] * Z.SC_N);
    if (t.ui === 'sort') { const r = t.a.slice().reverse(); const sw = t.a.slice(); [sw[0], sw[1]] = [sw[1], sw[0]]; return [r, sw].filter((x) => JSON.stringify(x) !== JSON.stringify(t.a)); }
    if (t.ui === 'cmp') return ['<', '=', '>'].filter((s) => s !== t.a);
    if (t.ui === 'chips') return [t.a.slice(1), t.a.concat([t.chips.find((c) => t.a.indexOf(c) < 0)])];
    if (Array.isArray(t.a)) return [[t.a[0] + 1].concat(t.a.slice(1)), t.a.slice(0, -1).concat([t.a[t.a.length - 1] + 1])];
    return [t.a + 1, t.a - 1, t.a * 10].filter((x) => x !== t.a).map((x) => [x]);
  };
  for (const s of Z.SKILLS) {
    const means = []; total[s.id] = 0;
    if (!s.title || !s.icon || s.levels.length !== 8) bad.push(s.id + ': Titel/Symbol/8 Stufenbeschreibungen fehlen');
    for (let lv = 1; lv <= 8; lv++) {
      let sum = 0; const seen = new Set(), kinds = {};
      for (let i = 0; i < n; i++) {
        let t;
        try { t = Z.gen(s.id, lv); } catch (e) { bad.push(`${s.id}${lv} gen ${e.message}`); continue; }
        total[s.id]++;
        seen.add(t.q + JSON.stringify(t.sc ? [t.sc, t.ti, t.k, t.p.o] : t.p.o ? [t.p.n] : t.p));
        kinds[t.k] = (kinds[t.k] || 0) + 1;
        if (t.skill !== s.id || t.lv !== lv) bad.push(`${s.id}${lv} Kopf`);
        const l = Z.lint(t); if (l.length) { bad.push(`${s.id}${lv} lint ${l.join()} ${t.q}`); continue; }
        const v = Z.verify(t); if (v.length) bad.push(`${s.id}${lv} verify ${v.join()} ${t.q}`);
        let sol; try { sol = Z.solve(t); } catch (e) { sol = 'FEHLER ' + e.message; }
        if (JSON.stringify(sol) !== JSON.stringify(t.a)) bad.push(`${s.id}${lv} Lösung ${t.q} → ${JSON.stringify(t.a)} ≠ ${JSON.stringify(sol)}`);
        const b = Z.build(s.id, t.k, t.p);
        if (b.q !== t.q || JSON.stringify(b.a) !== JSON.stringify(t.a) || JSON.stringify(b.opts) !== JSON.stringify(t.opts)) bad.push(`${s.id}${lv} Wiederaufbau weicht ab ${t.q}`);
        if (!Z.check(t, asGiven(t, t.a))) bad.push(`${s.id}${lv} richtige Antwort nicht angenommen ${t.q}`);
        for (const w of wrongOf(t)) if (Z.check(t, w)) bad.push(`${s.id}${lv} falsche Antwort angenommen ${t.q} ${JSON.stringify(w)}`);
        if (t.ui === 'choice') {
          if (t.opts.length !== 4 || new Set(t.opts).size !== 4 || t.opts.filter((o) => o === t.a).length !== 1) bad.push(`${s.id}${lv} Auswahl nicht eindeutig ${JSON.stringify(t.opts)}`);
        }
        if (t.skill === 'wort' && t.k === 'z') {
          // unabhängig vom Löser: die richtige Zahlwort-Auswahl ist die Schreibweise von K.words, kein anderes Wort liest sich als dieselbe Zahl
          const nn = t.p.n, right = K.words(nn);
          if (t.a !== right) bad.push(`wort${lv} richtige Option ≠ K.words(${nn}): ${t.a} / ${right}`);
          t.opts.forEach((o) => { if (o !== right && (Z.parseStrict(o) === nn || o.replace(/\s+/g, '') === right.replace(/\s+/g, '') && o === right)) bad.push(`wort${lv} Falschoption gilt auch als richtig: ${o}`); });
        }
        // Prüfbefunde: (1) Der Satz in der Aufgabe muss stimmen: „Genau ein Wort ist richtig geschrieben“ wäre falsch, wenn mehrere Optionen richtig geschriebene Zahlwörter (anderer Zahlen) sind
        if (t.skill === 'wort' && t.k === 'z' && /Genau ein Wort ist richtig geschrieben/.test(t.q) && t.opts.filter((o) => Z.parseStrict(o) !== null).length !== 1) bad.push(`wort${lv} falscher Satz in der Aufgabe: ${t.q}`);
        if (t.skill === 'wort' && t.k === 'z' && /Nur ein Wort passt zur Zahl/.test(t.q) && t.opts.filter((o) => Z.parseStrict(o) === t.p.n).length !== 1) bad.push(`wort${lv} „nur ein Wort passt“ stimmt nicht: ${t.q}`);
        // (2) Ablesen: der Pfeil zeigt nie auf einen beschrifteten Teilstrich (die Antwort stünde sonst direkt darunter)
        if (t.skill === 'strahl' && t.arrow && (t.ti % t.sc[2] === 0 || t.ti < 1 || t.ti > 9)) bad.push(`strahl${lv} Pfeil auf Beschriftung/Rand: Teilstrich ${t.ti}, Beschriftung alle ${t.sc[2]}`);
        if (t.skill === 'strahl' && lv >= 4 && t.sc[2] !== 5) bad.push(`strahl${lv} [Beschriftung] ab Stufe 4 ist nur jeder fünfte Teilstrich beschriftet, hier alle ${t.sc[2]}`);
        // (3) Vergleichsterme bleiben im Zahlenraum bis eine Million
        if (t.cmp) t.cmp.join(' ').match(/\d+(?:\.\d{3})*/g).forEach((x) => { if (Number(x.replace(/\./g, '')) > 1000000) bad.push(`ordnen${lv} Zahl über einer Million im Term: ${t.cmp.join(' ? ')}`); });
        sum += Z.metric(t);
      }
      if (s.id === 'ordnen' && lv === 1 && Z.termFor) {
        // Randfälle: Terme für Zahlen knapp unter einer Million enthalten nie eine Zahl über einer Million (999.999 + 1 = 1.000.000 ist erlaubt, 1.000.001 nicht)
        [999999, 999990, 999000, 999500, 1000000].forEach((V) => { for (let form = 0; form <= 5; form++) for (let k = 0; k < 40; k++) { const tm = Z.termFor(V, form); (tm.match(/\d+/g) || []).forEach((x) => { if (Number(x) > 1000000) bad.push(`ordnen Term für ${V} (Form ${form}) enthält ${x} über einer Million: ${tm}`); }); } });
      }
      means.push(sum / n);
      rows.push([s.id, lv, seen.size, Math.round(sum / n * 10) / 10, JSON.stringify(kinds)]);
      if (seen.size < 15) bad.push(`${s.id}${lv} nur ${seen.size} verschiedene Aufgaben`);
    }
    mono.push({ id: s.id, rho: Math.round(spear(means) * 100) / 100, drop: Math.round(Math.max(...means.slice(1).map((v, i) => means[i] - v)) * 10) / 10, span: Math.round((means[7] - means[0]) * 10) / 10 });
  }
  // Zahlwörter: Rundreise K.words ⇔ strenge Leseprüfung (zufällig und gezielt), von Hand geprüfte Beispiele
  const W = [[0, 'null'], [1, 'eins'], [11, 'elf'], [12, 'zwölf'], [16, 'sechzehn'], [17, 'siebzehn'], [20, 'zwanzig'], [21, 'einundzwanzig'], [30, 'dreißig'], [60, 'sechzig'], [70, 'siebzig'],
    [100, 'einhundert'], [101, 'einhunderteins'], [111, 'einhundertelf'], [116, 'einhundertsechzehn'], [200, 'zweihundert'], [999, 'neunhundertneunundneunzig'], [1000, 'eintausend'],
    [1001, 'eintausendeins'], [1100, 'eintausendeinhundert'], [2000, 'zweitausend'], [10000, 'zehntausend'], [11000, 'elftausend'], [12345, 'zwölftausenddreihundertfünfundvierzig'],
    [21000, 'einundzwanzigtausend'], [100000, 'einhunderttausend'], [101000, 'einhunderteintausend'], [305040, 'dreihundertfünftausendvierzig'],
    [999999, 'neunhundertneunundneunzigtausendneunhundertneunundneunzig'], [1000000, 'eine Million']];
  const vec = [];
  for (const [num, w] of W) { if (K.words(num) !== w) vec.push(`K.words(${num}) = ${K.words(num)} ≠ ${w}`); if (Z.parseStrict(w) !== num) vec.push(`parseStrict(${w}) = ${Z.parseStrict(w)} ≠ ${num}`); }
  let rt = 0;
  const trip = (num) => { rt++; const w = K.words(num), p = Z.parseStrict(w); if (p !== num) vec.push(`Rundreise ${num}: ${w} → ${p}`); };
  for (let i = 0; i < 20000; i++) { const mag = 1 + Math.floor(Math.random() * 6); let num = Math.floor(Math.random() * Math.pow(10, mag)); if (i % 3 === 0) num = num - (num % Math.pow(10, Math.floor(Math.random() * mag))); if (num >= 0 && num <= 1000000) trip(num); }
  for (let i = 0; i <= 1200; i++) trip(i);
  for (const sw of ['sechszehn', 'siebenzehn', 'sechszig', 'siebenzig', 'dreizig', 'einhundert eins', 'zwei und zwanzig', 'zwanzigzwei', 'hunderteinundzwanzig ', 'eintausend einhundert', 'zweitausendhundert1']) if (Z.parseStrict(sw) !== null && sw !== 'hunderteinundzwanzig ') vec.push(`Falschschreibung gilt als richtig: ${sw}`);
  return { rows, bad, mono, total, vec, roundTrips: rt };
};
