/* Eigenschaftsprüfung der Zeitreise-Aufgaben (js/games/klasse4/zeit-tasks.js), gemeinsam benutzt von tests/lint-zeit.js (Kommandozeile, Node)
   und tests/suites/zeit.js (Browser: die Aufgaben werden im Browser erzeugt, die Prüfung läuft in Node).
   collect(Z, n)  → läuft dort, wo die Logik geladen ist (Node-vm oder Browser, per page.evaluate): erzeugt je Fertigkeit und Stufe n Aufgaben,
                    ruft Lint, innere Eindeutigkeit und den Wiederaufbau aus p auf und hängt das Schwierigkeitsmaß an.
   analyse(res)   → läuft in Node: unabhängiger Löser (tests/lib/zeit-pruefung.js), Schwierigkeit steigt, genug verschiedene Aufgaben. */
const spearman = (xs, ys) => {
  const rank = (a) => a.map((v) => a.filter((w) => w < v).length + (a.filter((w) => w === v).length + 1) / 2);
  const rx = rank(xs), ry = rank(ys), n = xs.length;
  const mx = rx.reduce((a, b) => a + b, 0) / n, my = ry.reduce((a, b) => a + b, 0) / n;
  let sxy = 0, sxx = 0, syy = 0;
  for (let i = 0; i < n; i++) { sxy += (rx[i] - mx) * (ry[i] - my); sxx += (rx[i] - mx) ** 2; syy += (ry[i] - my) ** 2; }
  return sxx && syy ? sxy / Math.sqrt(sxx * syy) : 0;
};

/* läuft im Browser oder in Node: nur Logik, keine Prüfer */
function collect(Z, n) {
  const tasks = [], bad = [];
  Z.ids.forEach((id) => {
    for (let lv = 1; lv <= 8; lv++) {
      for (let i = 0; i < n; i++) {
        let t;
        try { t = Z.gen(id, lv); } catch (e) { bad.push(`${id}${lv}: Erzeugung fehlgeschlagen (${e.message})`); continue; }
        const lint = Z.lint(t).concat(Z.verify(t));
        if (lint.length) bad.push(`${id}${lv} ${t.k}: ${lint.join('; ')}`);
        // Wiederaufbau aus p (morgen wieder dieselbe Aufgabe)
        try {
          const again = Z.build(id, t.k, JSON.parse(JSON.stringify(t.p)));
          if (JSON.stringify(again) !== JSON.stringify(t)) bad.push(`${id}${lv} ${t.k}: Wiederaufbau ergibt eine andere Aufgabe`);
        } catch (e) { bad.push(`${id}${lv} ${t.k}: Wiederaufbau fehlgeschlagen (${e.message})`); }
        // Z.check: nur die gespeicherte Antwort gilt, jede andere Wahl (bei Satzklammern jedes andere Paar) wird abgelehnt
        if (t.ui === 'slots') {
          if (!Z.check(t, t.a.slice())) bad.push(`${id}${lv} ${t.k}: richtige Antwort abgelehnt`);
          t.opts.forEach((x) => t.opts.forEach((y) => { if (x !== y && !(x === t.a[0] && y === t.a[1]) && Z.check(t, [x, y])) bad.push(`${id}${lv} ${t.k}: falsches Paar ${x}+${y} angenommen`); }));
          if (Z.check(t, [t.a[0]]) || Z.check(t, 'x')) bad.push(`${id}${lv} ${t.k}: unvollständige Antwort angenommen`);
        } else {
          if (!Z.check(t, t.a)) bad.push(`${id}${lv} ${t.k}: richtige Antwort abgelehnt`);
          t.opts.forEach((o) => { if (o !== t.a && Z.check(t, o)) bad.push(`${id}${lv} ${t.k}: falsche Antwort ${o} angenommen`); });
        }
        const c = JSON.parse(JSON.stringify(t));
        c.metric = Z.metric(t);
        tasks.push(c);
      }
    }
  });
  return { tasks, bad };
}

function analyse(res, n, opts) {
  const P = require('./zeit-pruefung');
  const bad = res.bad.slice();
  const rows = [], mono = [], total = {}, kinds = {};
  const by = {};
  res.tasks.forEach((t) => {
    (by[t.skill + '|' + t.lv] = by[t.skill + '|' + t.lv] || []).push(t);
    total[t.skill] = (total[t.skill] || 0) + 1;
    kinds[t.skill + ':' + t.k] = (kinds[t.skill + ':' + t.k] || 0) + 1;
    // Altersgemäß: „ich mache, du machst“ nur auf Stufe 1 und 2, im Präsens von den Hilfsverben nur noch „werden“
    if (t.k === 'pers' && t.lv > 2) bad.push(`${t.skill}${t.lv}: Personalform einfacher Verben über Stufe 2`);
    if (t.k === 'konj' && t.tense === 'pres' && t.verb !== 'werden') bad.push(`${t.skill}${t.lv}: Präsens von „${t.verb}“`);
    if (/\bgroß\b/.test(t.full || '')) bad.push(`${t.skill}${t.lv}: „${t.full}“ (Erwachsene werden nicht groß)`);
    P.check(t).forEach((m) => { if (bad.length < 200) bad.push('Prüfer: ' + m); });
  });
  const ids = Array.from(new Set(res.tasks.map((t) => t.skill)));
  // „Zeit erkennen“: Ab Stufe 3 verrät nicht mehr in jedem Satz eine Zeitangabe die Lösung
  [[3, 0.4, 0.85], [4, 0.2, 0.7]].forEach(([lv, lo, hi]) => {
    const ts = by['zeit|' + lv] || [], q = ts.filter((t) => t.p.a).length / (ts.length || 1);
    if (ts.length >= 100 && (q < lo || q > hi)) bad.push(`zeit${lv}: ${Math.round(q * 100)} % der Sätze mit Zeitangabe`);
  });
  ids.forEach((id) => {
    const ms = [];
    for (let lv = 1; lv <= 8; lv++) {
      const ts = by[id + '|' + lv] || [];
      const distinct = new Set(ts.map((t) => JSON.stringify(t.p))).size;
      const m = ts.reduce((a, t) => a + t.metric, 0) / (ts.length || 1);
      const ks = Array.from(new Set(ts.map((t) => t.k))).join(',');
      rows.push([id, lv, distinct, Number(m.toFixed(2)), ks]);
      ms.push(m);
      if (ts.length >= 200 && distinct < 15) bad.push(`${id}${lv}: nur ${distinct} verschiedene Aufgaben`);
    }
    let drop = 0;
    for (let i = 1; i < ms.length; i++) drop = Math.max(drop, ms[i - 1] - ms[i]);
    const rho = spearman([1, 2, 3, 4, 5, 6, 7, 8], ms);
    const o = Object.assign({ rho: 0.75, drop: 1, span: 2.5 }, opts || {});
    mono.push({ id, rho: Number(rho.toFixed(2)), drop: Number(drop.toFixed(2)), span: Number((ms[7] - ms[0]).toFixed(2)) });
    if (rho < o.rho || drop > o.drop || ms[7] - ms[0] < o.span) bad.push(`${id}: Schwierigkeit steigt nicht ausreichend (Spearman ${rho.toFixed(2)}, Rückgang ${drop.toFixed(2)}, Spanne ${(ms[7] - ms[0]).toFixed(2)})`);
  });
  return { rows, mono, bad, total, kinds };
}
module.exports = { collect, analyse, spearman };
