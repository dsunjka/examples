/* Eigenschaftsprüfung der Aufgaben der „Satz-Werkstatt“ (js/games/klasse4/satz-tasks.js), gemeinsam benutzt von tests/lint-satz.js (Node)
   und tests/suites/satz.js (Browser: Aufgaben werden im Browser erzeugt, die Prüfung läuft in Node).
   collect(G, n)  → läuft dort, wo die Logik geladen ist: erzeugt je Fertigkeit und Stufe n Aufgaben, ruft Lint, eigenen Löser und den Wiederaufbau aus p auf,
                    prüft G.check (nur die gespeicherte Antwort gilt) und hängt das Schwierigkeitsmaß an.
   analyse(res)   → läuft in Node: unabhängiger Prüfer (tests/lib/satz-regeln.js), Schwierigkeit steigt, genug verschiedene Aufgaben. */
const spearman = (xs, ys) => {
  const rank = (a) => a.map((v) => a.filter((w) => w < v).length + (a.filter((w) => w === v).length + 1) / 2);
  const rx = rank(xs), ry = rank(ys), n = xs.length;
  const mx = rx.reduce((a, b) => a + b, 0) / n, my = ry.reduce((a, b) => a + b, 0) / n;
  let sxy = 0, sxx = 0, syy = 0;
  for (let i = 0; i < n; i++) { sxy += (rx[i] - mx) * (ry[i] - my); sxx += (rx[i] - mx) ** 2; syy += (ry[i] - my) ** 2; }
  return sxx && syy ? sxy / Math.sqrt(sxx * syy) : 0;
};

function collect(G, n) {
  const tasks = [], bad = [];
  G.ids.forEach((id) => {
    for (let lv = 1; lv <= 8; lv++) {
      for (let i = 0; i < n; i++) {
        let t;
        try { t = G.gen(id, lv); } catch (e) { bad.push(`${id}${lv}: Erzeugung fehlgeschlagen (${e.stack.split('\n').slice(0, 3).join(' | ')})`); continue; }
        const lint = G.lint(t).concat(G.verify(t));
        if (lint.length) bad.push(`${id}${lv} ${t.k}: ${lint.join('; ')}`);
        try {
          const again = G.build(id, t.k, JSON.parse(JSON.stringify(t.p)));
          if (JSON.stringify(again) !== JSON.stringify(t)) bad.push(`${id}${lv} ${t.k}: Wiederaufbau ergibt eine andere Aufgabe`);
        } catch (e) { bad.push(`${id}${lv} ${t.k}: Wiederaufbau fehlgeschlagen (${e.message})`); }
        if (!G.check(t, JSON.parse(JSON.stringify(t.a)))) bad.push(`${id}${lv} ${t.k}: richtige Antwort abgelehnt`);
        if (t.ui === 'pick' || t.ui === 'blocks') {
          t.opts.forEach((o) => { if (o !== t.a && G.check(t, o)) bad.push(`${id}${lv} ${t.k}: falsche Antwort ${o} angenommen`); });
        } else if (t.ui === 'words') {
          t.a.forEach((x) => { if (G.check(t, t.a.filter((y) => y !== x))) bad.push(`${id}${lv} ${t.k}: unvollständige Antwort angenommen`); });
          t.opts.forEach((_, x) => { if (!t.a.includes(x) && G.check(t, t.a.concat([x]))) bad.push(`${id}${lv} ${t.k}: zu viele Wörter angenommen`); });
          if (G.check(t, []) || G.check(t, 'x')) bad.push(`${id}${lv} ${t.k}: leere Antwort angenommen`);
        } else if (t.ui === 'join') {
          t.a.forEach((_, x) => { const g = t.a.slice(); g[x] = !g[x]; if (G.check(t, g)) bad.push(`${id}${lv} ${t.k}: geänderte Grenze ${x} angenommen`); });
        }
        const c = JSON.parse(JSON.stringify(t));
        c.metric = G.metric(t);
        tasks.push(c);
      }
    }
  });
  return { tasks, bad };
}

/* Wörter der früheren Kindersätze („Lena rechnet im Sommer zu Hause deine schöne Aufgabe.“): kommen in neu gezogenen Aufgaben nicht mehr vor */
const KINDERWORT = /(^| )(Mütze|Apfel|Kuchen|Sandburg|Esel|Kuh|Schaf|Spielplatz|Baby|[Dd]rinnen|bellt|turnt|malt|bastelt|lustigen?|netten?|braunen?|schönen?|schönes)(?=[ .?!]|$)/;

function analyse(res, n, opts) {
  const P = require('./satz-regeln');
  const bad = res.bad.slice();
  const rows = [], mono = [], total = {}, kinds = {};
  const by = {};
  res.tasks.forEach((t) => {
    (by[t.skill + '|' + t.lv] = by[t.skill + '|' + t.lv] || []).push(t);
    total[t.skill] = (total[t.skill] || 0) + 1;
    kinds[t.skill + ':' + t.k] = (kinds[t.skill + ':' + t.k] || 0) + 1;
    const kind = KINDERWORT.exec([t.sentence, t.full, t.src].filter((x) => typeof x === 'string').join(' '));
    if (kind) bad.push(`${t.skill}${t.lv}: Kinderwort „${kind[2]}“ in „${t.sentence || t.full}“`);
    // Satzarten ab Stufe 5 (Stufe 5 noch einzelne „Welche Satzart?“): umformen, Zweck, höfliche Bitte, Zeichen im Text statt „Welches Zeichen fehlt?“
    if (t.skill === 'sgart' && (['zeichen', 'welcher'].includes(t.k) || (t.k === 'art' && t.lv > 5)) && t.lv >= 5) bad.push(`sgart${t.lv}: Aufgabenart „${t.k}“ der unteren Stufen`);
    P.check(t).forEach((m) => { if (bad.length < 300) bad.push('Prüfer: ' + m); });
  });
  const ids = Array.from(new Set(res.tasks.map((t) => t.skill)));
  const o = Object.assign({ rho: 0.75, drop: 1, span: 2.5, distinct: 15 }, opts || {});
  ids.forEach((id) => {
    const ms = [];
    for (let lv = 1; lv <= 8; lv++) {
      const ts = by[id + '|' + lv] || [];
      const distinct = new Set(ts.map((t) => JSON.stringify(t.p))).size;
      const m = ts.reduce((a, t) => a + t.metric, 0) / (ts.length || 1);
      const ks = Array.from(new Set(ts.map((t) => t.k))).join(',');
      rows.push([id, lv, distinct, Number(m.toFixed(2)), ks]);
      ms.push(m);
      if (id === 'sgart' && ts.length >= 200) { // handgeschriebene Listen: genug Verschiedenes, keine Art überwiegt
        const listen = {}; ts.forEach((t) => { if (Number.isInteger(t.p.i)) (listen[t.k] = listen[t.k] || []).push(t.p.i); });
        if (lv >= 7 && listen.ztext && new Set(listen.ztext).size < 18) bad.push(`sgart${lv}: nur ${new Set(listen.ztext).size} verschiedene Texte ohne Satzzeichen`);
        if (listen.bitte && new Set(listen.bitte).size < 16) bad.push(`sgart${lv}: nur ${new Set(listen.bitte).size} verschiedene Bitten`);
        if (lv === 8 && (listen.ztext || []).length > ts.length * 0.5) bad.push(`sgart8: ${Math.round(((listen.ztext || []).length / ts.length) * 100)} % Texte ohne Satzzeichen (höchstens die Hälfte)`);
      }
      if (ts.length >= 200 && distinct < o.distinct) bad.push(`${id}${lv}: nur ${distinct} verschiedene Aufgaben`);
    }
    let drop = 0;
    for (let i = 1; i < ms.length; i++) drop = Math.max(drop, ms[i - 1] - ms[i]);
    const rho = spearman([1, 2, 3, 4, 5, 6, 7, 8], ms);
    mono.push({ id, rho: Number(rho.toFixed(2)), drop: Number(drop.toFixed(2)), span: Number((ms[7] - ms[0]).toFixed(2)) });
    if (rho < o.rho || drop > o.drop || ms[7] - ms[0] < o.span) bad.push(`${id}: Schwierigkeit steigt nicht ausreichend (Spearman ${rho.toFixed(2)}, Rückgang ${drop.toFixed(2)}, Spanne ${(ms[7] - ms[0]).toFixed(2)})`);
  });
  return { rows, mono, bad, total, kinds };
}
module.exports = { collect, analyse, spearman };
