/* Eigenschaftsprüfung der Aufgaben des „Lese-Labors“ (js/games/klasse4/lese-tasks.js), gemeinsam benutzt von tests/lint-lese.js (Node)
   und tests/suites/lese.js (Browser: Aufgaben werden im Browser erzeugt, die Prüfung läuft in Node).
   collect(G, n)  → läuft dort, wo die Logik geladen ist: baut je Frage n Aufgaben (verschiedene Antwortreihenfolgen), ruft Lint, eigenen Löser und den
                    Wiederaufbau aus p auf und prüft G.check (nur die richtige Antwort gilt; jede falsche wird abgelehnt).
   analyse(res, LD) → läuft in Node: unabhängiger Prüfer (tests/lib/lese-regeln.js) je Aufgabe, Gleichmäßigkeit der Antworten, Lesbarkeit je Stufe
                    (eigenes Maß aus LIX und Länge: Spearman ≥ 0,75, Rückgang ≤ 1), genug verschiedene Fragen je Stufenfenster. */
const P = require('./lese-regeln');

function collect(G, n) {
  const tasks = [], bad = [];
  G.items.forEach((it) => {
    for (let i = 0; i < n; i++) {
      let t;
      try { t = G.make(it); } catch (e) { bad.push(`${it.t}#${it.q}: Erzeugung fehlgeschlagen (${e.stack.split('\n').slice(0, 3).join(' | ')})`); return; }
      const where = `${it.t}#${it.q} ${t.k} L${t.lv}`;
      const lint = G.lint(t).concat(G.verify(t));
      if (lint.length) bad.push(`${where}: ${lint.join('; ')}`);
      try {
        const again = G.build(t.skill, t.k, JSON.parse(JSON.stringify(t.p)));
        if (JSON.stringify(again) !== JSON.stringify(t)) bad.push(`${where}: Wiederaufbau ergibt eine andere Aufgabe`);
      } catch (e) { bad.push(`${where}: Wiederaufbau fehlgeschlagen (${e.message})`); }
      const sol = JSON.parse(JSON.stringify(t.a));
      if (!G.check(t, t.ui === 'satz' ? sol[0] : sol)) bad.push(`${where}: richtige Antwort abgelehnt`);
      if (t.ui === 'pick') t.opts.forEach((o) => { if (o !== t.a && G.check(t, o)) bad.push(`${where}: falsche Antwort ${o} angenommen`); });
      else if (t.ui === 'satz') t.tx.abs.reduce((a, p) => a.concat(p), []).forEach((_, u) => { if (!t.a.includes(u) && G.check(t, u)) bad.push(`${where}: falsche Einheit ${u} angenommen`); });
      else if (t.ui === 'order') {
        for (let x = 0; x + 1 < t.a.length; x++) { const g = t.a.slice(); const y = g[x]; g[x] = g[x + 1]; g[x + 1] = y; if (G.check(t, g)) bad.push(`${where}: vertauschte Schritte angenommen`); }
        if (G.check(t, t.a.slice(0, -1)) || G.check(t, []) || G.check(t, 'x')) bad.push(`${where}: unvollständige Antwort angenommen`);
      }
      const c = JSON.parse(JSON.stringify(t));
      c.metric = G.metric(t);
      tasks.push(c);
    }
  });
  const wins = {};
  G.ids.forEach((id) => {
    wins[id] = [];
    for (let lv = 1; lv <= 8; lv++) wins[id].push({ exact: G.items.filter((x) => x.skill === id && x.lv === lv).length, ring: G.ring(id, lv).length });
  });
  return { tasks, bad, wins, est: G.items.map((x) => [x.est, x.lv]), dataErrors: G.dataErrors.slice() };
}

/** Eigenes Maß der Lesbarkeit eines Aufgabentextes in „Stufen“: (LIX − 15) / 5 + (Wörter − 30) / 25 */
const own = (t) => (P.lixOf(t.tx.abs) - 15) / 5 + (P.wordsOfText(t.tx.abs) - 30) / 25;

function analyse(res, LD, opts) {
  const o = Object.assign({ rho: 0.75, drop: 1, window: 8 }, opts || {});
  const bad = res.bad.slice();
  res.dataErrors.forEach((m) => bad.push('Daten: ' + m));
  const rows = [], mono = [], total = {};
  const by = {};
  res.tasks.forEach((t) => {
    (by[t.skill + '|' + t.lv] = by[t.skill + '|' + t.lv] || []).push(t);
    total[t.skill] = (total[t.skill] || 0) + 1;
    P.checkTask(t, LD).forEach((m) => { if (bad.length < 300) bad.push('Prüfer: ' + m); });
  });
  P.balance(res.tasks).forEach((m) => bad.push('Verteilung: ' + m));
  const ids = Array.from(new Set(res.tasks.map((t) => t.skill)));
  ids.forEach((id) => {
    const ms = [];
    for (let lv = 1; lv <= 8; lv++) {
      const ts = by[id + '|' + lv] || [];
      const distinct = new Set(ts.map((t) => t.p.t + '#' + t.p.q)).size;
      const m = ts.reduce((a, t) => a + own(t), 0) / (ts.length || 1);
      const mg = ts.reduce((a, t) => a + t.metric, 0) / (ts.length || 1);
      rows.push([id, lv, distinct, Number(m.toFixed(2)), Number(mg.toFixed(2)), res.wins[id][lv - 1].ring]);
      ms.push(m);
      if (!distinct) bad.push(`${id}${lv}: keine Frage auf dieser Stufe`);
      const need = lv === 1 || lv === 8 ? o.window - 2 : o.window;
      if (res.wins[id][lv - 1].ring < need) bad.push(`${id}${lv}: nur ${res.wins[id][lv - 1].ring} Fragen im Stufenfenster (mindestens ${need})`);
    }
    let drop = 0;
    for (let i = 1; i < ms.length; i++) drop = Math.max(drop, ms[i - 1] - ms[i]);
    const rho = P.spearman([1, 2, 3, 4, 5, 6, 7, 8], ms);
    mono.push({ id, rho: Number(rho.toFixed(2)), drop: Number(drop.toFixed(2)), span: Number((ms[7] - ms[0]).toFixed(2)) });
    if (rho < o.rho || drop > o.drop) bad.push(`${id}: Lesbarkeit steigt nicht ausreichend (Spearman ${rho.toFixed(2)}, größter Rückgang ${drop.toFixed(2)})`);
  });
  // handgeschätzte Stufe und errechnete Stufe: im Mittel nicht weit auseinander
  const dev = res.est.reduce((a, [e, l]) => a + Math.abs(e - l), 0) / res.est.length;
  return { rows, mono, bad, total, dev: Number(dev.toFixed(2)) };
}
module.exports = { collect, analyse, own };
