/* Eigenschaftsprüfung des Spaltenrechners (js/games/klasse4/spalten-tasks.js). Die Funktion läuft IM BROWSER (page.evaluate) und wird von
   tests/lint-spalten.js (Kommandozeile) und tests/suites/spalten.js (Suite klasse4, Job „spalten-logik“) gemeinsam benutzt.
   Prüft je Fertigkeit und Stufe n Aufgaben (SP.genRaw, also OHNE den Wiederholungsfilter von SP.gen, damit Erzeuger und unabhängiger Löser
   einzeln verglichen werden): Schema/Lint, Gesamtprüfung SP.verify (unabhängiger BigInt-Löser = Lösung, zweiter Ziffernketten-Prüfer für
   Überträge/Entbündelungen/Reste, Wiederaufbau aus Art + Parametern, richtige Antwort angenommen), falsche Antworten abgelehnt, eine
   absichtlich verfälschte Lösung wird vom Löser erkannt (Gegenprobe), Lücken-Aufgaben genau eine Lösung (eigene Aufzählung), Fehler-Aufgaben
   genau ein Fehler, Überschlag/Probe eindeutig, Zahlenraum bis eine Million, Teiler nur 2 bis 10 (kein zweistelliger Teiler), höchstens
   sechs Spalten, Tipps ohne Ziffern, Vielfalt, Schwierigkeitsmaß steigt (Spearman, größter Rückgang, Spanne), von Hand gerechnete Aufgaben,
   abgelehnte Unsinnsaufgaben. */
module.exports = function spaltenProps(n) {
  const K = window.LT.k4, S = K.sp, bad = [], rows = [], mono = [], total = {}, extra = { kinds: {}, ui: {} };
  const rank = (a) => a.map((v) => a.filter((x) => x < v).length + (a.filter((x) => x === v).length - 1) / 2);
  const spear = (a) => { const r = rank(a), l = a.map((_, i) => i), mr = (a.length - 1) / 2; let nn = 0, d1 = 0, d2 = 0; r.forEach((x, i) => { nn += (x - mr) * (l[i] - mr); d1 += (x - mr) ** 2; d2 += (l[i] - mr) ** 2; }); return nn / Math.sqrt(d1 * d2); };
  const J = (x) => JSON.stringify(x);
  const numsIn = (s) => (String(s).match(/\d[\d.]*\d|\d/g) || []).map((x) => Number(x.replace(/\./g, '')));
  /** falsche Antworten, die nie angenommen werden dürfen */
  const wrongOf = (t) => {
    if (t.ui === 'choice') return t.opts.filter((o) => o !== t.a);
    if (t.ui === 'find') {
      const out = [];
      t.grid.rows.forEach((row, r) => row.cells.forEach((v, c) => { if (/^[0-9]$/.test(v) && row.k === 'res' && !(r === t.a.r && (t.a.c === null || c === t.a.c))) out.push({ r, c }); }));
      out.push({ r: t.a.r + 1, c: 0 }, null, {});
      return out;
    }
    const out = [];
    t.a.forEach((x, i) => { const w = t.a.slice(); w[i] = String((Number(x) + 1) % 10); out.push(w); const w2 = t.a.slice(); w2[i] = String((Number(x) + 9) % 10); out.push(w2); });
    out.push(t.a.slice(0, -1), t.a.concat('0'), t.a.slice().reverse().join('|') === t.a.join('|') ? t.a.map(() => '9') : t.a.slice().reverse());
    return out.filter((w) => J(w) !== J(t.a));
  };
  /** absichtlich falsch gespeicherte Lösung: der Löser (SP.verify) muss das merken */
  const corrupt = (t) => {
    const c = JSON.parse(J(t));
    if (t.ui === 'choice') { c.a = t.opts.find((o) => o !== t.a); }
    else if (t.ui === 'find') { const row = t.grid.rows.findIndex((r, i) => r.k === 'res' && i !== t.a.r); if (row >= 0) c.a = { r: row, c: 0 }; else c.a = { r: t.a.r, c: t.a.c === null ? 0 : (t.a.c + 1) % t.grid.n }; }
    else { const i = Math.floor(t.a.length / 2); c.a = t.a.slice(); c.a[i] = String((Number(t.a[i]) + 1) % 10); }
    return c;
  };
  /** Lücken: eigene Aufzählung über alle Ziffern der Lücken (jede Zelle ? kann 0 bis 9 sein, vorn keine Null), zählt Belegungen, die stimmen */
  const gapSolutions = (t, zeroLead) => {
    const cells = [];
    t.grid.rows.forEach((row, r) => row.cells.forEach((v, c) => { if (v === '?') cells.push([r, c]); }));
    const rowsOf = {};
    t.grid.rows.forEach((row) => { rowsOf[row.id] = row.cells.slice(); });
    let cnt = 0;
    const rec = (i) => {
      if (cnt > 1) return;
      if (i === cells.length) {
        const val = (id) => { const c = rowsOf[id]; return c ? BigInt(c.join('').replace(/#/g, '0') || '0') : null; };
        const nsRows = t.grid.rows.filter((r) => r.k === 'num' && r.id !== 'res');
        const op = t.op;
        const get = (id) => val(id);
        // keine führende Null in einer Zahl (die erste belegte Zelle einer Zeile, außer Rest-Zeile und einstelliger Zahl)
        for (const row of t.grid.rows) {
          if (row.id === 'r') continue;
          const cs = rowsOf[row.id].filter((x) => x !== ''); if (!zeroLead && cs.length > 1 && cs[0] === '0') return;
        }
        let ok = false;
        if (op === 'add') ok = nsRows.reduce((s, r) => s + get(r.id), 0n) === get('res');
        else if (op === 'sub') ok = nsRows.length === 2 && get(nsRows[0].id) - get(nsRows[1].id) === get('res');
        else if (op === 'mal1') { const f = BigInt(t.grid.rows[0].label.replace(/\D/g, '')); ok = get(t.grid.rows[0].id) * f === get('res'); }
        else if (op === 'div') { const b = BigInt(t.grid.rows[0].label.replace(/\D/g, '')); const a = get(t.grid.rows[0].id), q = get(rowsOf.q ? 'q' : 'res'), r = rowsOf.r ? get('r') : 0n; ok = q !== null && a === q * b + r && r < b; }
        if (ok) cnt++;
        return;
      }
      const [r, c] = cells[i];
      for (let d = 0; d <= 9; d++) { rowsOf[t.grid.rows[r].id][c] = String(d); rec(i + 1); }
      rowsOf[t.grid.rows[r].id][c] = '?';
    };
    rec(0);
    return cnt;
  };
  const tokensOk = (t, label) => {
    const all = [t.q, t.show].concat(t.opts || []);
    all.forEach((s) => numsIn(s).forEach((v) => { if (v >= 1000000 && !/Überschlag|ungefähr/.test(t.q)) bad.push(`${label} Zahl ${v} ≥ 1 Million: ${t.q}`); }));
    // Teiler: nach „ : “ steht nur 2 bis 10 (nie ein zweistelliger Teiler)
    const divs = [];
    all.concat(t.grid ? t.grid.rows.map((r) => r.label || '') : []).forEach((s) => { String(s).replace(/(?:^| ): (\d[\d.]*)/g, (m, d) => { divs.push(Number(d.replace(/\./g, ''))); return m; }); });
    divs.forEach((d) => { if (d < 2 || d > 10) bad.push(`${label} Teiler ${d} außerhalb 2 bis 10: ${t.q}`); });
  };
  for (const s of S.SKILLS) {
    const means = []; total[s.id] = 0;
    if (!s.title || !s.icon || s.levels.length !== 8 || s.levels.some((x) => x.length < 15)) bad.push(s.id + ': Titel/Symbol/8 Stufenbeschreibungen fehlen');
    for (let lv = 1; lv <= 8; lv++) {
      let sum = 0; const seen = new Set(), kinds = {};
      for (let i = 0; i < n; i++) {
        let t;
        try { t = S.genRaw(s.id, lv); } catch (e) { bad.push(`${s.id}${lv} gen ${e.message}`); continue; }
        total[s.id]++;
        const label = `${s.id}${lv}`;
        seen.add(t.q + J(t.grid ? t.grid.rows.map((r) => r.cells.join('')) : t.opts));
        kinds[t.k] = (kinds[t.k] || 0) + 1; extra.kinds[t.k] = (extra.kinds[t.k] || 0) + 1; extra.ui[t.ui] = (extra.ui[t.ui] || 0) + 1;
        if (t.skill !== s.id || t.lv !== lv || t.key !== s.id) bad.push(`${label} Kopf`);
        const l = S.lint(t); if (l.length) { bad.push(`${label} lint ${l.join()} ${t.q}`); continue; }
        const v = S.verify(t); if (v.length) bad.push(`${label} verify ${v.join()} ${t.q}`);
        let sol; try { sol = S.solve(t); } catch (e) { sol = 'FEHLER ' + e.message; }
        if (J(sol) !== J(t.a)) bad.push(`${label} Lösung ${t.q} → ${J(t.a)} ≠ ${J(sol)}`);
        if (J(JSON.parse(J(t.p))) !== J(t.p)) bad.push(`${label} p nicht als JSON speicherbar`);
        if (!S.check(t, t.a)) bad.push(`${label} richtige Antwort nicht angenommen ${t.q}`);
        for (const w of wrongOf(t)) if (S.check(t, w)) bad.push(`${label} falsche Antwort angenommen ${t.q} ${J(w)}`);
        // Gegenprobe: verfälschte Lösung wird vom unabhängigen Löser erkannt
        if (i % 3 === 0) { const c = corrupt(t); if (J(c.a) !== J(t.a) && S.verify(c).length === 0) bad.push(`${label} verfälschte Lösung nicht erkannt: ${t.q}`); }
        // Tippfelder: nur Ziffern; höchstens 6 Spalten; Zeilen gleich lang
        if (t.grid) { if (t.grid.n > 6) bad.push(`${label} mehr als 6 Spalten`); if (t.grid.rows.some((r) => r.cells.length !== t.grid.n)) bad.push(`${label} Zeilenlänge`); }
        // Merkzeile: nur bei Aufgaben mit Übertrag/Entbündeln und nie Teil der Antwortfelder
        if (t.grid && t.grid.notes && !(t.ui === 'col' && ['add', 'sub', 'mal1'].includes(t.op))) bad.push(`${label} Merkzeile an falscher Aufgabe`);
        if (t.grid && t.grid.rows.some((r) => r.k === 'note' && r.cells.includes('?'))) bad.push(`${label} Merkzeile enthält Antwortfeld`);
        tokensOk(t, label);
        // Lücken: genau eine Lösung nach eigener Aufzählung (nur Stichprobe, die Aufzählung ist langsam)
        if (t.ui === 'gap' && i % 4 === 0) {
          const c = gapSolutions(t); if (c !== 1) bad.push(`${label} Lücken: ${c} Lösungen ${J(t.grid.rows.map((r) => r.cells.join('')))}`);
          // [Lücke eindeutig auch mit Nullen vorn] ein Kind darf eine Null vorn eintippen: auch dann darf nur EINE Belegung passen
          const c0 = gapSolutions(t, true); if (c0 !== 1) bad.push(`${label} [Lücke eindeutig auch mit Nullen vorn] ${c0} Belegungen, wenn eine Null vorn erlaubt ist: ${J(t.grid.rows.map((r) => r.cells.join('')))}`);
        }
        // Fehler finden: genau ein Fehler im Ergebnis (Ziffern der Ergebniszeile ≠ richtige Ziffern an genau der erwarteten Stelle)
        if (t.ui === 'find') {
          const res = t.grid.rows.filter((r) => r.k === 'res');
          if (!res.length) bad.push(`${label} keine Ergebniszeile`);
          if (!/Fehler/.test(t.q) && !/verrechnet/.test(t.q)) bad.push(`${label} Frage ohne Fehlerhinweis`);
          // [Folgefehler] Hinweis steht in der Aufgabe: Reihenfolge der Prüfung und „Folgefehler zählen nicht“
          if (!/Folgefehler/.test(t.note || '')) bad.push(`${label} [Folgefehler] Hinweis auf Folgefehler fehlt: ${t.note}`);
          if (t.op === 'div' ? !/von links nach rechts/.test(t.note) : !/von oben nach unten/.test(t.note || '')) bad.push(`${label} [Folgefehler] Prüfreihenfolge fehlt: ${t.note}`);
          // [Subtraktion ohne führende Null] die Schülerrechnung zeigt keine Null vorn
          if (t.op === 'sub') { const rs = res[0].cells.filter((x) => x !== ''); if (rs.length > 1 && rs[0] === '0') bad.push(`${label} [Subtraktion ohne führende Null] Schülerergebnis beginnt mit 0: ${J(res[0].cells)}`); }
          // [Division ein Fehler je Spalte] erste abweichende Spalte (eigene Rechnung): genau EINE Zelle falsch, und zwar der Rest
          if (t.op === 'div') {
            const a0 = t.grid.rows.find((r) => r.id === 'n0'), qr = t.grid.rows.find((r) => r.id === 'q'), rr = t.grid.rows.find((r) => r.id === 'r');
            const b0 = Number(a0.label.replace(/\D/g, '')); let rem = 0, first = -1, nWrong = 0, wrongRow = '';
            a0.cells.forEach((d, c) => {
              rem = rem * 10 + Number(d); const qd = Math.floor(rem / b0); rem -= qd * b0;
              const qs = qr.cells[c], rs = rr.cells[c]; if (qs === '' && rs === '') { rem = rem; return; }
              const wq = qs !== String(qd), wr = rs !== String(rem);
              if (first < 0 && (wq || wr)) { first = c; nWrong = (wq ? 1 : 0) + (wr ? 1 : 0); wrongRow = wq ? 'q' : 'r'; }
              if (wr) rem = Number(rs);
            });
            if (first < 0) bad.push(`${label} [Division ein Fehler je Spalte] keine Abweichung`);
            else if (nWrong !== 1 || wrongRow !== 'r') bad.push(`${label} [Division ein Fehler je Spalte] erste falsche Spalte hat ${nWrong} falsche Zellen (${wrongRow}): ${J(t.grid.rows.map((r) => r.cells.join('')))}`);
            else if (t.a.r !== t.grid.rows.indexOf(rr) || t.a.c !== first) bad.push(`${label} [Division ein Fehler je Spalte] Lösung ${J(t.a)} ≠ erste Abweichung ${first}`);
          }
        }
        if (t.ui === 'choice' && t.k === 'probe') {
          // [Nullprobe] keine Antwort darf 0 ergeben (eine Probe, deren Wert 0 ist, wirkt wie ein Rechenfehler)
          t.opts.forEach((o) => { const m = String(o).replace(/\./g, '').match(/^(\d+) ([+−·:]) (\d+)$/); if (!m) return; const x = Number(m[1]), y = Number(m[3]); const v = m[2] === '+' ? x + y : m[2] === '−' ? x - y : m[2] === '·' ? x * y : y ? x / y : NaN; if (v === 0) bad.push(`${label} [Nullprobe] Antwort „${o}“ ergibt 0: ${t.q}`); });
        }
        if (t.ui === 'choice' && t.k === 'est') {
          // [Überschlag nach Standardrundung] gerundet auf 1 und auf 2 führende Stellen (eigene Rundung): die richtige Antwort ist die einzige nächste
          const rl = (x, dg) => { const len = String(x).length; if (len <= dg) return x; const f = 10 ** (len - dg); return Math.round(x / f + 1e-9) * f; };
          const ns = t.nums.map(Number), ov = (a, b) => (t.op === 'add' ? a + b : t.op === 'sub' ? a - b : t.op === 'div' ? a / b : a * b);
          const optv = t.opts.map((o) => Number(String(o).replace(/\./g, '')));
          [1, 2].forEach((dg) => {
            if (ns.length !== 2) return;
            const e = ov(rl(ns[0], dg), rl(ns[1], dg)), dist = optv.map((v) => Math.abs(v - e));
            const best = Math.min(...dist), who = optv.filter((v, k) => dist[k] === best);
            if (who.length !== 1 || who[0] !== Number(t.a.replace(/\./g, ''))) bad.push(`${label} [Überschlag nach Standardrundung] auf ${dg} Stelle(n) gerundet ist ${who.join('/')} am nächsten, nicht ${t.a}: ${t.q}`);
          });
          const ex = Number(t.show.match(/genau: ([\d.]+)/)[1].replace(/\./g, ''));
          const ar = Number(t.a.replace(/\./g, ''));
          if (Math.abs(ar - ex) > 0.1 * ex + 1) bad.push(`${label} Überschlag nicht nah genug: ${t.q} ${t.a} / ${ex}`);
          t.opts.filter((o) => o !== t.a).forEach((o) => { const v2 = Number(o.replace(/\./g, '')); if (Math.abs(v2 - ex) < 0.3 * ex) bad.push(`${label} falsche Überschlagsantwort zu nah: ${o} / ${ex}`); });
        }
        sum += S.metric(t);
      }
      means.push(sum / n);
      rows.push([s.id, lv, seen.size, Math.round(sum / n * 10) / 10, J(kinds)]);
      if (seen.size < 15) bad.push(`${s.id}${lv} nur ${seen.size} verschiedene Aufgaben`);
      if (Object.keys(kinds).length < 1) bad.push(`${s.id}${lv} Lücke: keine Aufgabenart`);
    }
    mono.push({ id: s.id, rho: Math.round(spear(means) * 100) / 100, drop: Math.round(Math.max(...means.slice(1).map((v, i) => means[i] - v)) * 10) / 10, span: Math.round((means[7] - means[0]) * 10) / 10 });
  }
  /* ---- SP.gen (fürs Spiel) liefert nur geprüfte Aufgaben ---- */
  for (const s of S.SKILLS) for (let lv = 1; lv <= 8; lv++) for (let i = 0; i < 6; i++) { const t = S.gen(s.id, lv); const v = S.verify(t); if (v.length) bad.push(`gen ${s.id}${lv}: ${v.join()}`); }
  /* ---- von Hand gerechnete Aufgaben: der unabhängige Löser muss genau diese Antwort liefern ---- */
  const G = (n0, rowsDef, op, q, extraT) => Object.assign({ ui: 'col', op, q, nums: [], grid: { n: n0, rows: rowsDef, notes: false } }, extraT || {});
  const R = (id, k, cells, o) => Object.assign({ id, k, cells, sign: '', label: '', line: false }, o || {});
  const H = [
    [G(4, [R('n0', 'num', ['', '2', '3', '2']), R('n1', 'num', ['', '7', '9', '1'], { sign: '+' }), R('res', 'num', ['?', '?', '?', '?'])], 'add', 'Rechne schriftlich: 232 + 791'), ['3', '2', '0', '1']],
    [G(4, [R('n0', 'num', ['', '8', '0', '5']), R('n1', 'num', ['', '3', '4', '7'], { sign: '−' }), R('res', 'num', ['', '?', '?', '?'])], 'sub', 'Rechne schriftlich: 805 − 347'), ['8', '5', '4']],
    [G(5, [R('a', 'num', ['', '9', '9', '9', '9'], { label: '· 9' }), R('res', 'num', ['?', '?', '?', '?', '?'], { line: true })], 'mal1', 'Rechne schriftlich: 9.999 · 9'), ['1', '9', '9', '9', '8']],
    [G(3, [R('n0', 'num', ['7', '2', '5'], { label: ': 3' }), R('q', 'num', ['?', '?', '?'], { label: 'Ergebnis', line: true }), R('r', 'num', ['?', '?', '?'], { label: 'Rest' })], 'div', 'Rechne schriftlich: 725 : 3'), ['2', '1', '4', '0', '1', '2']],
  ];
  const hand = [];
  H.forEach(([t, a]) => { let sol; try { sol = S.solve(t); } catch (e) { sol = 'FEHLER ' + e.message; } if (J(sol) !== J(a)) hand.push(`${t.q} → ${J(sol)} ≠ ${J(a)}`); });
  // Überschlag und Probe von Hand
  const E = [
    [{ ui: 'choice', k: 'est', op: 'mal1', q: 'Welches Ergebnis passt ungefähr zu 39 · 9?', nums: ['39', '9'], opts: ['3.500', '110', '880', '350'] }, '350'],
    [{ ui: 'choice', k: 'est', op: 'add', q: 'Welches Ergebnis passt ungefähr zu 4.912 + 3.087?', nums: ['4912', '3087'], opts: ['800', '8.000', '80.000', '12.000'] }, '8.000'],
    [{ ui: 'choice', k: 'probe', op: 'add', q: 'Du hast gerechnet: 484 + 668 = 1.152. Welche Rechnung ist eine Probe?', nums: [], opts: ['1.152 + 484', '668 − 484', '1.152 − 668', '484 − 1.152'] }, '1.152 − 668'],
    [{ ui: 'choice', k: 'probe', op: 'mal1', q: 'Du hast gerechnet: 126 · 4 = 504. Welche Rechnung ist eine Probe?', nums: [], opts: ['504 : 4', '504 · 4', '504 − 126', '126 : 504'] }, '504 : 4'],
  ];
  E.forEach(([t, a]) => { let sol; try { sol = S.solve(t); } catch (e) { sol = 'FEHLER ' + e.message; } if (sol !== a) hand.push(`${t.q} → ${J(sol)} ≠ ${J(a)}`); });
  // Lücken von Hand: 433 − 21 = 412 und ein Beispiel mit zwei Lösungen wird abgelehnt
  const gapOk = S.solve(G(3, [R('n0', 'num', ['4', '3', '3']), R('n1', 'num', ['', '?', '1'], { sign: '−' }), R('res', 'num', ['?', '1', '?'], { line: true })], 'sub', 'Ergänze die fehlenden Ziffern. Es passt genau eine Lösung.', { ui: 'gap' }));
  if (J(gapOk) !== J(['2', '2', '4'])) hand.push('Lücke 433 − ?1 = ?1?: ' + J(gapOk));
  /* ---- Gegenprobe: unsinnige Aufgaben muss der Löser ablehnen (nie raten) ---- */
  const REJ = [];
  REJ.push(['Zahl im Gitter weicht von der Frage ab', G(4, [R('n0', 'num', ['', '2', '3', '2']), R('n1', 'num', ['', '7', '9', '2'], { sign: '+' }), R('res', 'num', ['?', '?', '?', '?'])], 'add', 'Rechne schriftlich: 232 + 791')]);
  REJ.push(['Frage ohne Rechnung', G(4, [R('n0', 'num', ['', '2', '3', '2']), R('n1', 'num', ['', '7', '9', '1'], { sign: '+' }), R('res', 'num', ['?', '?', '?', '?'])], 'add', 'Rechne irgendetwas')]);
  REJ.push(['mehrdeutige Lücke (zwei Lösungen)', G(3, [R('n0', 'num', ['', '?', '5']), R('n1', 'num', ['', '1', '0'], { sign: '+' }), R('res', 'num', ['', '?', '?'], { line: true })], 'add', 'Ergänze die fehlenden Ziffern. Es passt genau eine Lösung.', { ui: 'gap' })]);
  REJ.push(['Lücke ohne Lösung', G(3, [R('n0', 'num', ['', '1', '5']), R('n1', 'num', ['', '1', '0'], { sign: '+' }), R('res', 'num', ['', '9', '9'], { line: true })], 'add', 'Ergänze die fehlenden Ziffern. Es passt genau eine Lösung.', { ui: 'gap' })]);
  REJ.push(['Überschlag mit zwei passenden Antworten', { ui: 'choice', k: 'est', op: 'add', q: 'Welches Ergebnis passt ungefähr zu 4.912 + 3.087?', nums: ['4912', '3087'], opts: ['8.000', '8.100', '800', '80.000'] }]);
  REJ.push(['Überschlag ohne passende Antwort', { ui: 'choice', k: 'est', op: 'add', q: 'Welches Ergebnis passt ungefähr zu 4.912 + 3.087?', nums: ['4912', '3087'], opts: ['800', '80.000', '12.000', '1.200'] }]);
  REJ.push(['zwei Proben', { ui: 'choice', k: 'probe', op: 'add', q: 'Du hast gerechnet: 484 + 668 = 1.152. Welche Rechnung ist eine Probe?', nums: [], opts: ['1.152 − 668', '1.152 − 484', '668 − 484', '484 − 1.152'] }]);
  REJ.push(['Probe, die eine Ausgangszahl liefert, aber nicht rückwärts rechnet', { ui: 'choice', k: 'probe', op: 'add', q: 'Du hast gerechnet: 484 + 668 = 1.152. Welche Rechnung ist eine Probe?', nums: [], opts: ['1.152 − 668', '668 + 0', '1.152 + 484', '484 − 1.152'] }]);
  REJ.push(['[Nullprobe] Probe mit einer Antwort, die 0 ergibt', { ui: 'choice', k: 'probe', op: 'add', q: 'Du hast gerechnet: 484 + 668 = 1.152. Welche Rechnung ist eine Probe?', nums: [], opts: ['1.152 − 668', '668 − 668', '1.152 + 484', '484 − 1.152'] }]);
  REJ.push(['[Überschlag nach Standardrundung] Überschlag, bei dem die gewertete Antwort nicht die nächste an der üblichen Rundung ist', { ui: 'choice', k: 'est', op: 'mal1', q: 'Welches Ergebnis passt ungefähr zu 46 · 9?', nums: ['46', '9'], opts: ['400', '450', '4.500', '40'] }]);
  const rejected = [];
  REJ.forEach(([what, t]) => { let r = 'KEIN FEHLER'; try { r = J(S.solve(t)); } catch (e) { r = null; } if (r !== null) rejected.push(`${what}: wurde nicht abgelehnt (${r})`); });
  /* ---- Fehler finden: von Hand ---- */
  const FT = { ui: 'find', op: 'add', q: 'Der Rechner hat sich verrechnet: 5.619 + 1.841. Tippe auf den ersten Fehler.', nums: ['5619', '1841'], grid: { n: 4, notes: false, rows: [R('n0', 'num', ['5', '6', '1', '9']), R('n1', 'num', ['1', '8', '4', '1'], { sign: '+' }), R('res', 'res', ['7', '4', '5', '0'], { line: true })] } };
  let fsol; try { fsol = S.solve(FT); } catch (e) { fsol = 'FEHLER ' + e.message; }
  if (J(fsol) !== J({ r: 2, c: 2 })) hand.push('Fehler finden 5.619 + 1.841 = 7.450: ' + J(fsol));
  const FT0 = JSON.parse(J(FT)); FT0.grid.rows[2].cells = ['7', '4', '6', '0'];
  let r0 = 'KEIN FEHLER'; try { r0 = J(S.solve(FT0)); } catch (e) { r0 = null; } if (r0 !== null) rejected.push('Rechnung ohne Fehler wurde nicht abgelehnt: ' + r0);
  return { rows, bad, mono, total, hand, rejected, extra };
};
