/* ==========================================================================
   Lese-Treppe: Speichern und Zusammenführen (AP3, Konzept 6.4, 6.5 „Zusammenführen“ und „Karteikasten“, 4.7)
   Jobs (in checks.js eingetragen, Suite storage, Gruppe lesen-speichern): lesen-speichern-rechnung (A), lesen-speichern-browser (B)
       A  Node:    Zusammenführen von profile.lesen – die drei Gesetze (idempotent, vertauschbar, zusammensetzbar) mit 400 Zufallsständen
                   (einschließlich Belege b, gezeigt, teilung, seit, klein, kleinVoll,
                   kleinProbe, unbekannter Felder); Simulationen mit mehreren Geräten
                   (echte Buchungen des Kerns, Synchronisation in zufälliger Reihenfolge): kein Beleg geht verloren oder wird doppelt
                   gezählt, kein erfundener Aufstieg, Stufe sinkt nie, Konvergenz; Kürzen auf 60 Tage verträgt Merge; alte Stände; beschädigte Stände; M.covers; Gegenbeispiel M1
      B  Browser: P.itemResult ohne opts unverändert (gegen eine Kopie der alten Fassung, 600 Zufallsfolgen), mit opts gegen das Modell
                   des Kerns (K.kastenSchritt) und feste Fälle aus 4.7; itemMax 400; P.lesen… (Belege sofort sichern, Aufstieg nachholen, altes Profil, altes Lerntempo ohne Wirkung); Export/Import; zwei und drei Tabs (mit und
                   ohne Web-Locks); Beispiel M1 über zwei echte Tabs
   Aufruf: node tests/smoke.js --suite=storage --job=lesen-speichern
           node tests/suites/lesen-speichern.js     (nur Teil A, ohne Browser)
   ========================================================================== */
const path = require('path');
const M = require('../../js/core/merge.js');
const gemerkt = require('../lib/gemerkt');
const props = require('../lib/lesetreppe-props');

const res = (name, ok, reason = '') => ({ name: 'Lese-Treppe Speichern: ' + name, ok: !!ok, reason: ok ? '' : String(reason).slice(0, 500) });
const ROOT = path.join(__dirname, '..', '..');
void ROOT;

/* ====================================================================== A  Node */
function nodeTests(add) {
  const { D, K } = props.laden();
  const ST = D.STUFEN;
  let seed = 90210;
  const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
  const ri = (n) => Math.floor(rnd() * n);
  let seed2 = 4711; // eigene Folge für Belege und gezeigt: die übrigen Zufallsstände bleiben, wie sie waren
  const ri2 = (n) => Math.floor(((seed2 = (seed2 * 1664525 + 1013904223) >>> 0) / 4294967296) * n);
  const pick = (a) => a[ri(a.length)];
  const eq = (a, b) => M.canon(a) === M.canon(b);
  const mm = (a, b, o) => M.lesen(a, b, o);
  const N = (x) => mm(x, x);
  const WR = ['A', 'B', 'C'];
  const rang = (s) => ST.indexOf(s);

  /* ---- Konstanten stimmen mit den Daten überein */
  add('Stufenfolge in merge.js = LT.lesenDaten.STUFEN, Kürzung = SCHWELLEN.tage.hoechstensJeStufe, Stufenrechnung stimmt mit dem Kern überein',
    eq(M.LESEN_STUFEN, ST) && D.SCHWELLEN.tage.hoechstensJeStufe === 60
      && (() => { for (let i = 0; i < 300; i++) { const l = genLesen(); if (M.lesenStufe(l) !== K.stufeBerechnet(l)) return false; } return true; })(),
    JSON.stringify([M.LESEN_STUFEN, D.STUFEN, D.SCHWELLEN.tage]));

  /* ---- Zufallsstände (roh, nicht aus dem Kern: auch Unmögliches wie mehr als 60 Tage) */
  function day(i) { return '2026-' + String(1 + Math.floor(i / 28)).padStart(2, '0') + '-' + String(1 + (i % 28)).padStart(2, '0'); }
  function rec() {
    const n = ri(14), ok = ri(n + 1), tn = ri(8);
    const r = { n, ok, nl: ri(n + 1), tn, tok: ri(tn + 1), s: ri(4), w: ri(2), wt: ri(2), rs: ri(2), an: ri(5), aok: ri(3) };
    if (!ri2(8)) { r.b = {}; // jeder achte Eintrag mit Belegen: Tausende je Lauf, ohne die Laufzeit zu vervielfachen
      ['1000', '2000', '3000'].filter(() => ri2(2)).forEach((sid) => { const x = 1 + ri2(16), y = 1 + ri2(x); r.b[sid] = { n: x, ok: ri2(x + 1), g: ri2(2) ? { m: { n: y, ok: ri2(y + 1) } } : { a: { n: y, ok: ri2(y + 1) }, m: { n: 1, ok: ri2(2) } } }; }); }
    return r;
  }
  /** Was beim Zusammenführen aus zwei Werten werden muss: Zahlen Maximum, Objekte je Schlüssel. */
  function maxTief(x, y) {
    if (typeof x !== 'object' && typeof y !== 'object') return Math.max(x || 0, y || 0);
    const o = {};
    Object.keys(Object.assign({}, x, y)).forEach((k) => { o[k] = maxTief((x || {})[k], (y || {})[k]); });
    return o;
  }
  function days(maxDays, mk) {
    const o = {};
    const k = ri(maxDays + 1);
    for (let i = 0; i < k; i++) { const t = day(ri(130)); o[t] = o[t] || {}; WR.filter(() => ri(2)).forEach((w) => { o[t][w] = mk(); }); }
    return o;
  }
  function genLesen() {
    const l = { v: 1 };
    if (ri(3)) { const start = pick(ST); l.check = { t: ri(40), start, maxStart: rang(start) >= 0 && ri(2) ? pick(ST.slice(rang(start))) : start }; }
    l.nachweis = {};
    ST.filter(() => ri(3) === 0).forEach((s) => { l.nachweis[s] = days(100, rec); });
    l.sicher = {}; l.seit = {}; l.teilung = {};
    ST.forEach((s) => { if (ri(4) === 0) l.sicher[s] = 1 + ri(50); if (ri(3) === 0) l.seit[s] = 1 + ri(50); if (ri(5) === 0) l.teilung[s] = { z: ri(4), tag: day(ri(70)) }; });
    if (ri(3) === 0) l.klein = 1 + ri(50);
    if (ri(4) === 0) l.kleinVoll = 1 + ri(50);
    l.kleinProbe = days(100, () => { const n = ri(9); return { n, ok: ri(n + 1) }; });
    if (ri(3) === 0) { l.wertTage = {}; ST.filter(() => ri(4) === 0).forEach((s) => { l.wertTage[s] = Array.from({ length: 1 + ri(4) }, () => day(ri(130))).filter((t, i, a) => a.indexOf(t) === i).sort(); }); }
    l.fehler = {}; l.paare = {};
    ['V', 'K', 'D', 'E'].filter(() => ri(2)).forEach((a) => { l.fehler[a] = {}; WR.filter(() => ri(2)).forEach((w) => { l.fehler[a][w] = ri(9); }); });
    ['a|b', 'd|t'].filter(() => ri(2)).forEach((a) => { l.paare[a] = {}; WR.filter(() => ri(2)).forEach((w) => { l.paare[a][w] = ri(9); }); });
    l.schatz = {}; ['limo', 'mama', 'oma'].filter(() => ri(2)).forEach((w) => { l.schatz[w] = 1 + ri(50); });
    l.tage = days(100, () => ri(4)); // Tage: je Schreiber Sitzungen (Zahl)
    Object.keys(l.tage).forEach((t) => { Object.keys(l.tage[t]).forEach((w) => { l.tage[t][w] = 1 + ri(3); }); });
    if (ri2(3)) { l.gezeigt = {}; ['s:ma', 'g:m', 'w:oma'].filter(() => ri2(2)).forEach((k) => { l.gezeigt[k] = 1 + ri2(5000); }); }
    if (ri(4) === 0) l.zukunft = { zaehler: ri(5), liste: [ri(3)] };
    return l;
  }
  const raw = [];
  for (let i = 0; i < 400; i++) raw.push([genLesen(), genLesen(), genLesen()]);

  /* ---- Gesetze */
  const bad = { idem: 0, comm: 0, assoc: 0, mono: 0, kuerz: 0, stufe: 0, wFlag: 0, ruest: 0 };
  raw.forEach(([a0, b0, c0]) => {
    const a = N(a0), b = N(b0), c = N(c0);
    if (!eq(mm(a, a), a)) bad.idem++;
    if (!eq(mm(a, b), mm(b, a))) bad.comm++;
    if (!eq(mm(mm(a, b), c), mm(a, mm(b, c)))) bad.assoc++;
    const ab = mm(a, b);
    // Stufe nach dem Zusammenführen ≥ Stufe beider Seiten
    if (rang(M.lesenStufe(ab)) < Math.max(rang(M.lesenStufe(a)), rang(M.lesenStufe(b)))) bad.stufe++;
    // nichts geht verloren, was nur wächst: sicher, seit (früher), Teilungszustand, Startstufe, klein
    const sub = (x, y) => Object.keys(x.sicher || {}).every((k) => y.sicher && y.sicher[k]);
    if (!sub(a, ab) || !sub(b, ab)) bad.mono++;
    ST.forEach((s) => {
      [a, b].forEach((x) => {
        if (x.teilung && x.teilung[s] && !(ab.teilung[s] && ab.teilung[s].z >= x.teilung[s].z)) bad.mono++;
        if (x.sicher && x.sicher[s] && ab.sicher[s] > x.sicher[s]) bad.mono++; // früherer Zeitpunkt
        if (x.seit && x.seit[s] && ab.seit[s] > x.seit[s]) bad.mono++;
      });
    });
    [a, b].forEach((x) => { if (x.check && x.check.maxStart && !(ab.check && rang(ab.check.maxStart) >= rang(x.check.maxStart))) bad.mono++; });
    // Kürzen verträgt sich: erst kürzen, dann zusammenführen = erst zusammenführen
    const ka = K.kuerze(JSON.parse(JSON.stringify(a))), kb = K.kuerze(JSON.parse(JSON.stringify(b)));
    if (!eq(mm(ka, kb), ab)) bad.kuerz++;
    // die gekürzte Form ist selbst ein Fixpunkt
    if (!eq(K.kuerze(JSON.parse(JSON.stringify(ab))), ab)) bad.kuerz++;
    if (Object.keys(ab.nachweis).some((s) => Object.keys(ab.nachweis[s]).length > 60) || Object.keys(ab.kleinProbe).length > 60 || Object.keys(ab.tage).length > 90) bad.kuerz++;
    // Flags w/wt werden nie erfunden: ein Flag im Ergebnis steht schon bei diesem Schreiber an diesem Tag in einer der beiden Seiten
    ST.forEach((s) => Object.keys(ab.nachweis[s] || {}).forEach((t) => Object.keys(ab.nachweis[s][t]).forEach((w) => {
      const r = ab.nachweis[s][t][w], x = ((a.nachweis[s] || {})[t] || {})[w] || {}, y = ((b.nachweis[s] || {})[t] || {})[w] || {};
      ['w', 'wt'].forEach((f) => { if (r[f] === 1 && x[f] !== 1 && y[f] !== 1) bad.wFlag++; });
      // Zahlen verschiedener Schreiber werden nie gemischt: der Eintrag eines Schreibers hängt nur von den Einträgen dieses Schreibers ab
      Object.keys(r).forEach((f) => { if (!eq(r[f], maxTief(x[f], y[f]))) bad.ruest++; });
    })));
  });
  /* ---- Rohe, nicht normalisierte Stände (auch mit mehr als 30 Tagen je Stufe): unabhängiges Orakel für Kürzen und Teilung.
     Die Gesetze oben laufen auf N(x) (schon durch das Zusammenführen gelaufen) und würden eine Kürzung der ÄLTESTEN statt der jüngsten Tage nicht bemerken. */
  const rb = { idem: 0, comm: 0, assoc: 0, orakel: 0, juengster: 0, top: 0, teilung: 0, wert: 0, beleg: 0, gezeigt: 0 };
  const keyTop = (o, k) => Object.keys(o || {}).sort().slice(-k);
  const unionKeys = (x, y) => Array.from(new Set(Object.keys(x || {}).concat(Object.keys(y || {}))));
  const topUnion = (x, y, k) => unionKeys(x, y).sort().slice(-k);
  raw.forEach(([a, b, c]) => {
    if (!eq(mm(a, a), N(a))) rb.idem++;
    if (!eq(mm(a, b), mm(b, a))) rb.comm++;
    if (!eq(mm(mm(a, b), c), mm(a, mm(b, c)))) rb.assoc++;
    const ab = mm(a, b);
    // Orakel 1: ungekürzte Vereinigung (lesenTage riesig) mit dem Kern-Kürzen gekürzt = Ergebnis
    const voll = mm(a, b, { lesenTage: 1e6 });
    if (!eq(K.kuerze(JSON.parse(JSON.stringify(voll))), ab)) rb.orakel++;
    // Orakel 2 (unabhängig vom Kern): die Tage je Stufe sind genau die 60 größten Schlüssel der Vereinigung (jüngste), tage: 90
    const stufen = unionKeys(a.nachweis, b.nachweis);
    stufen.forEach((s) => {
      const want = topUnion((a.nachweis || {})[s], (b.nachweis || {})[s], 60);
      if (Object.keys(ab.nachweis[s] || {}).sort().join() !== want.join()) rb.top++;
      // jüngster Tag jeder Eingabe steht im Ergebnis
      [a, b].forEach((x) => { const t = keyTop((x.nachweis || {})[s], 1)[0]; if (t && !ab.nachweis[s][t]) rb.juengster++; });
    });
    if (Object.keys(ab.kleinProbe).sort().join() !== topUnion(a.kleinProbe, b.kleinProbe, 60).join()) rb.top++;
    if (Object.keys(ab.tage).sort().join() !== topUnion(a.tage, b.tage, 90).join()) rb.top++;
    // wertTage (neues, additives Feld): je Stufe genau die Vereinigung der Listen beider Seiten und aller Tage mit w = 1 in nachweis (VOR dem Kürzen), nie gekürzt
    unionKeys(unionKeys(a.wertTage, b.wertTage).reduce((o, k) => { o[k] = 1; return o; }, {}), unionKeys(a.nachweis, b.nachweis).reduce((o, k) => { o[k] = 1; return o; }, {})).forEach((st) => {
      const w1 = (x) => Object.keys((x.nachweis || {})[st] || {}).filter((t) => Object.keys(x.nachweis[st][t]).some((w) => x.nachweis[st][t][w].w === 1));
      const want = Array.from(new Set(((a.wertTage || {})[st] || []).concat((b.wertTage || {})[st] || [], w1(a), w1(b)))).sort();
      const got = ((ab.wertTage || {})[st]) || [];
      if (want.join() !== got.join()) rb.wert++;
    });
    // Belege: in jedem behaltenen Tag steht jede Sitzung jeder Seite, je Zahl das Maximum (keine verloren, keine erfunden)
    Object.keys(ab.nachweis).forEach((st) => Object.keys(ab.nachweis[st]).forEach((t) => {
      const x = ((a.nachweis || {})[st] || {})[t] || {}, y = ((b.nachweis || {})[st] || {})[t] || {};
      unionKeys(x, y).forEach((w) => { if (!eq((ab.nachweis[st][t][w] || {}).b || {}, maxTief((x[w] || {}).b || {}, (y[w] || {}).b || {}))) rb.beleg++; });
    }));
    if (!eq(ab.gezeigt || {}, maxTief(a.gezeigt || {}, b.gezeigt || {}))) rb.gezeigt++;
    if (ab.wertTage && Object.keys(ab.wertTage).some((st) => !ab.wertTage[st].length)) rb.wert++;
    [a, b].forEach((x) => { const t = keyTop(x.kleinProbe, 1)[0]; if (t && !ab.kleinProbe[t]) rb.juengster++; });
    // Teilung: höherer Zustand gewinnt; bei gleichem Zustand der spätere Tag (6.4), sonst der Tag der Seite mit dem höheren Zustand
    unionKeys(a.teilung, b.teilung).forEach((s) => {
      const t = [a, b].map((x) => (x.teilung || {})[s]).filter(Boolean);
      const zmax = Math.max(...t.map((e) => e.z));
      const tagMax = t.filter((e) => e.z === zmax).map((e) => e.tag).sort().pop();
      if (!ab.teilung[s] || ab.teilung[s].z !== zmax || ab.teilung[s].tag !== tagMax) rb.teilung++;
    });
  });
  add('Rohe Stände (nicht normalisiert, mit mehr als 60 Tagen): idempotent, vertauschbar, zusammensetzbar (400 Fälle)', rb.idem === 0 && rb.comm === 0 && rb.assoc === 0, JSON.stringify(rb));
  add('Kürzen gegen Orakel: Ergebnis = Kern-Kürzen der ungekürzten Vereinigung; je Stufe/kleinProbe genau die 60 JÜNGSTEN Tage der Vereinigung, tage 90; der jüngste Tag jeder Eingabe bleibt (400 rohe Fälle)', rb.orakel === 0 && rb.top === 0 && rb.juengster === 0, JSON.stringify(rb));
  add('Teilung: höherer Zustand gewinnt, bei gleichem Zustand der spätere Tag (400 rohe Fälle)', rb.teilung === 0, JSON.stringify(rb));
  add('wertTage (Feld früherer Fassungen, die Daten bleiben erhalten): je Stufe genau die Vereinigung beider Seiten und aller w = 1 aus nachweis vor dem Kürzen, nie gekürzt (400 rohe Fälle)', rb.wert === 0, JSON.stringify(rb));
  add('Belege (b je Sitzung) und gezeigt beim Zusammenführen: in jedem behaltenen Tag jede Sitzung beider Seiten mit dem Maximum je Zahl, gezeigt je Schlüssel der spätere Zeitpunkt (400 rohe Fälle)', rb.beleg === 0 && rb.gezeigt === 0, JSON.stringify(rb));
  {
    const mkT = (z, tag) => ({ v: 1, teilung: { '3': { z, tag } } });
    const x = mkT(2, '2026-03-01'), y = mkT(2, '2026-03-05'), hoch = mkT(3, '2026-02-01');
    const f = [];
    if (mm(x, y).teilung['3'].tag !== '2026-03-05' || mm(y, x).teilung['3'].tag !== '2026-03-05') f.push('gleicher Zustand: späterer Tag');
    const h = mm(hoch, y).teilung['3'];
    if (h.z !== 3 || h.tag !== '2026-02-01') f.push('höherer Zustand gewinnt samt Tag: ' + JSON.stringify(h));
    add('Teilung, feste Fälle: bei gleichem Zustand bleibt der spätere Tag (alte Daten bleiben eindeutig), höherer Zustand gewinnt', !f.length, f.join(' | '));
  }

  add('Zusammenführen profile.lesen: idempotent (400 Zufallsstände)', bad.idem === 0, JSON.stringify(bad));
  add('Zusammenführen profile.lesen: vertauschbar (400 Zufallsstände)', bad.comm === 0, JSON.stringify(bad));
  add('Zusammenführen profile.lesen: zusammensetzbar ((a·b)·c = a·(b·c), 400 Zufallsstände)', bad.assoc === 0, JSON.stringify(bad));
  add('Zusammenführen: Stufe nach dem Zusammenführen ≥ Stufe beider Seiten (400 Fälle, Stufenrechnung unabhängig vom Kern)', bad.stufe === 0, JSON.stringify(bad));
  add('Zusammenführen: sicher, Teilungszustand, Startstufe nie kleiner; sicher/seit nehmen den früheren Zeitpunkt', bad.mono === 0, JSON.stringify(bad));
  add('Zusammenführen: kein Flag w/wt wird erfunden, jede Zahl (auch in den Belegen) eines Schreibers = Maximum nur seiner eigenen Einträge (keine Mischung über Schreiber)', bad.wFlag === 0 && bad.ruest === 0, JSON.stringify(bad));
  add('Kürzen auf 60 Tage (nachweis, kleinProbe; tage 90) verträgt Merge: merge(kürze(a), kürze(b)) = merge(a, b), das Ergebnis ist ein Fixpunkt des Kern-Kürzens, nie mehr als 60 Tage je Stufe', bad.kuerz === 0, JSON.stringify(bad));

  /** n Prüfaufgaben-Ergebnisse, davon die ersten ok richtig. */
  const erg = (n, ok, stufe) => Array.from({ length: n }, (_, i) => ({ key: 's:ma', pruef: true, lese: true, ohneHilfe: i < ok, auswahl: true, erstRichtig: i < ok, sek: 8, position: i % 3, tandem: false, fehler: null, stufe: stufe || '2' }));
  const basis = () => Object.assign(K.leerLesen(), { sicher: { '1': 1 } }); // Stufe 1 schon sicher: geübt wird Stufe 2
  const um = (tag) => Date.parse(tag + 'T12:00:00');
  const buche = (l, sch, tag, n, ok, voll, sitzung) => K.verbuche(l, { stufe: '2', tag, now: um(tag), sitzung: sitzung || um(tag), schreiber: sch, ergebnisse: erg(n, ok), vollstaendig: voll !== false, ratemuster: false }, {}).lesen;
  const summe = (l, stufe) => K.belege(l, stufe).reduce((a, x) => ({ n: a.n + x.n, ok: a.ok + x.ok, s: a.s + 1 }), { n: 0, ok: 0, s: 0 });

  /* ---- Gegenbeispiel M1 (Prüfbericht): 9 von 9 auf Gerät X, 3 von 10 auf Gerät Y */
  {
    const x = buche(basis(), 'dX.0', '2026-03-02', 9, 9), y = buche(basis(), 'dY.0', '2026-03-02', 10, 3);
    const m = mm(x, y), m2 = mm(y, x);
    const fehler = [];
    if (!eq(m, m2)) fehler.push('nicht vertauschbar');
    const recs = m.nachweis['2']['2026-03-02'];
    if (Object.keys(recs).length !== 2 || recs['dX.0'].n !== 9 || recs['dX.0'].ok !== 9 || recs['dY.0'].n !== 10 || recs['dY.0'].ok !== 3) fehler.push('Zähler vermischt: ' + JSON.stringify(recs));
    const sm = summe(m, '2');
    if (sm.n !== 19 || sm.ok !== 12 || sm.s !== 2) fehler.push('Belege nach dem Zusammenführen: ' + JSON.stringify(sm));
    if (!eq(summe(mm(m, x), '2'), sm) || !eq(summe(mm(m, m), '2'), sm)) fehler.push('erneuter Abgleich zählt doppelt');
    const st = K.stand(m, '2', { now: um('2026-03-02') });
    if (st.fenster.fehler !== 7 || st.bereit || m.sicher['2'] || K.nachholen(m, { now: um('2026-03-02') }).lesen.sicher['2']) fehler.push('Fehler zählen nicht: ' + JSON.stringify(st.fenster));
    // Aufstieg entsteht auch nicht über mehrere Tage, solange die Fehler im Fenster liegen
    let p = x, q = y;
    const nur = (l, sch, t, n, ok) => K.beleg(l, { stufe: '2', tag: t, sitzung: um(t), schreiber: sch, ergebnisse: erg(n, ok) }).lesen; // nur Belege: Gerät X allein stiege sonst zu Recht auf
    ['2026-03-03', '2026-03-04'].forEach((t) => { p = nur(p, 'dX.0', t, 9, 9); q = nur(q, 'dY.0', t, 10, 3); });
    const pq = mm(p, q);
    if (K.nachholen(pq, { now: um('2026-03-04') }).lesen.sicher['2']) fehler.push('Aufstieg trotz vieler Fehler eines Geräts');
    add('Gegenbeispiel M1: 9 von 9 auf Gerät X und 3 von 10 auf Gerät Y ergeben nach dem Zusammenführen 19 Belege mit 7 Fehlern (getrennte Schreiber, vertauschbar, nichts doppelt) und keinen Aufstieg', !fehler.length, fehler.join(' | '));
  }

  /* ---- Belege sofort sichern (K.beleg nach jeder Antwort) und später buchen: nichts doppelt, nichts verloren */
  {
    const fehler = [];
    const alle = erg(16, 12);
    const sid = um('2026-03-05');
    const kopf = { stufe: '2', tag: '2026-03-05', sitzung: sid, schreiber: 'dX.0' };
    let l = basis(), zwischen = null;
    for (let i = 1; i <= alle.length; i++) {
      l = K.beleg(l, Object.assign({}, kopf, { ergebnisse: alle.slice(0, i) })).lesen;
      const sm = summe(l, '2');
      if (sm.n !== i || sm.ok !== Math.min(i, 12) || sm.s !== 1) fehler.push('nach Antwort ' + i + ': ' + JSON.stringify(sm));
      if (i === 7) zwischen = JSON.parse(JSON.stringify(l));
      if (fehler.length > 3) break;
    }
    if (l.sicher['2']) fehler.push('beleg stuft auf');
    const fertig = K.verbuche(l, Object.assign({ now: sid + 1000, ergebnisse: alle, vollstaendig: true, ratemuster: false }, kopf), {}).lesen;
    if (!eq(summe(fertig, '2'), { n: 16, ok: 12, s: 1 })) fehler.push('Buchen zählt doppelt: ' + JSON.stringify(summe(fertig, '2')));
    const rec = fertig.nachweis['2']['2026-03-05']['dX.0'];
    if (rec.n !== 16 || rec.ok !== 12) fehler.push('Zähler: ' + JSON.stringify(rec));
    // ein Gerät mit dem Zwischenstand (Sitzung noch offen) ändert am Endstand nichts
    if (!eq(summe(mm(fertig, zwischen), '2'), summe(fertig, '2'))) fehler.push('Zwischenstand verfälscht den Endstand');
    // Ratemuster-Sitzung: die ersten Antworten zählen trotzdem
    const rate = K.verbuche(basis(), Object.assign({ now: sid, ergebnisse: erg(10, 2), vollstaendig: true, ratemuster: true }, kopf), {}).lesen;
    if (!eq(summe(rate, '2'), { n: 10, ok: 2, s: 1 })) fehler.push('Ratemuster verliert Fehler: ' + JSON.stringify(summe(rate, '2')));
    add('Belege sofort sichern und später buchen: jede Antwort steht sofort, das Buchen derselben Sitzung zählt nichts doppelt, ein Zwischenstand eines anderen Geräts ändert nichts, beleg stuft nie auf; auch eine Ratemuster-Sitzung behält ihre Fehler', !fehler.length, fehler.join(' | '));
  }

  /* ---- Simulation: mehrere Geräte mit echten Buchungen, Synchronisation in zufälliger Reihenfolge */
  {
    const fehler = [];
    const kastenFuer = (stufe) => {
      const k = {};
      if (stufe === '3') D.STUFEN_INFO['3'].kernsatz.forEach((t) => { k['s:' + t] = { b: 3, d: 0, n: 5, w: 0, t: 1 }; });
      return k;
    };
    const mkErg = (n, p, stufe) => Array.from({ length: n }, (_, i) => { const ok = rnd() < p; return { key: 's:ma', pruef: true, lese: true, ohneHilfe: ok, auswahl: true, erstRichtig: ok, sek: 8, position: i % 3, tandem: false, fehler: null, stufe }; });
    const stufeVon = (l) => rang(K.stufeBerechnet(l));
    /** Je Sitzung (Stufe, Tag, Schreiber, Beginn) die Zahlen ihrer Belege. */
    const sitzungen = (l) => { const o = {}; ST.forEach((s) => K.belege(l, s).forEach((x) => { o[[s, x.tag, x.schreiber, x.sitzung].join(' ')] = [x.n, x.ok]; })); return o; };
    let gesamtSync = 0, gesamtBelege = 0, gesamtSicher = 0, gesamtOffen = 0;
    for (let lauf = 0; lauf < 60 && fehler.length < 5; lauf++) {
      const ndev = 2 + ri(3);
      const dev = Array.from({ length: ndev }, (_, i) => ({ id: 'g' + i + '.0', l: K.leerLesen() }));
      const p = pick([0.55, 0.8, 0.95, 1]);
      const soll = {}; // was tatsächlich geantwortet wurde (je Sitzung)
      for (let schritt = 0; schritt < 70; schritt++) {
        const d = pick(dev), r = rnd();
        if (r < 0.62) {
          const stufe = K.stufeBerechnet(d.l);
          if (rang(stufe) > rang('4b')) continue;
          const tag = day(ri(26));
          const vorher = stufeVon(d.l);
          const e = mkErg(3 + ri(9), p, stufe);
          const kopf = { stufe, tag, sitzung: 1.7e12 + schritt, schreiber: d.id };
          const offen = rnd() < 0.2; // App geschlossen: nur die sofort gesicherten Belege, keine Buchung
          const bis = offen ? 1 + ri(e.length) : e.length;
          if (offen || rnd() < 0.5) { d.l = K.beleg(d.l, Object.assign({ ergebnisse: e.slice(0, bis) }, kopf)).lesen; }
          if (!offen) d.l = K.verbuche(d.l, Object.assign({ now: 1.7e12 + schritt, ergebnisse: e, vollstaendig: rnd() < 0.8, ratemuster: rnd() < 0.1 }, kopf), kastenFuer(stufe)).lesen;
          else gesamtOffen++;
          soll[[stufe, tag, d.id, String(kopf.sitzung)].join(' ')] = [bis, e.slice(0, bis).filter((x) => x.ohneHilfe).length];
          if (stufeVon(d.l) < vorher) fehler.push('Stufe sinkt durch eine Sitzung');
        } else if (r < 0.7) {
          const vorher = stufeVon(d.l);
          d.l = K.checkAnwenden(d.l, pick([{ a: true }, { a: true, c: true }, { a: true, c: true, d: true }, {}]), 1.7e12 + schritt);
          if (stufeVon(d.l) < vorher) fehler.push('Stufe sinkt durch einen wiederholten Lese-Check');
        } else {
          const o = pick(dev.filter((x) => x !== d)); gesamtSync++;
          const vd = stufeVon(d.l), vo = stufeVon(o.l);
          const s1 = sitzungen(d.l), s2 = sitzungen(o.l);
          const m = mm(d.l, o.l);
          const sm = sitzungen(m);
          if (!eq(sm, Object.assign({}, s1, s2))) fehler.push('Belege beim Abgleich verloren, erfunden oder vermischt (Lauf ' + lauf + ')');
          // jeder Schreibereintrag des Ergebnisses ist (nach Zeitfolge) einer der beiden Eingaben: Linie eines einzigen Schreibers, nie gemischt
          ST.forEach((s) => Object.keys(m.nachweis[s] || {}).forEach((t) => Object.keys(m.nachweis[s][t]).forEach((w) => {
            const x = ((d.l.nachweis[s] || {})[t] || {})[w], y = ((o.l.nachweis[s] || {})[t] || {})[w];
            if (!(x && eq(x, m.nachweis[s][t][w])) && !(y && eq(y, m.nachweis[s][t][w]))) fehler.push('gemischter Eintrag ' + s + t + w);
          })));
          Object.keys(m.sicher).forEach((s) => { if (!d.l.sicher[s] && !o.l.sicher[s]) fehler.push('erfundener Aufstieg ' + s); });
          if (stufeVon(m) < Math.max(vd, vo)) fehler.push('Stufe sinkt durch Zusammenführen');
          gesamtBelege = Math.max(gesamtBelege, Object.keys(sm).length);
          gesamtSicher = Math.max(gesamtSicher, Object.keys(m.sicher).length);
          if (rnd() < 0.7) { d.l = m; o.l = JSON.parse(JSON.stringify(m)); } else d.l = m;
        }
      }
      // Konvergenz: alle Geräte zusammenführen, Reihenfolge egal; am Ende steht jede Antwort genau einmal da
      const order1 = dev.map((x) => x.l), order2 = dev.map((x) => x.l).reverse();
      const f1 = order1.reduce((a, b) => mm(a, b)), f2 = order2.reduce((a, b) => mm(a, b));
      const rand = dev.map((x) => x.l).sort(() => rnd() - 0.5);
      const f3 = rand.slice(1).reduce((a, b) => mm(b, a), rand[0]);
      const tree = dev.length > 2 ? mm(mm(order1[0], order1[1]), order1.slice(2).reduce((a, b) => mm(a, b))) : f1;
      if (!eq(f1, f2) || !eq(f1, f3) || !eq(f1, tree)) fehler.push('keine Konvergenz bei Lauf ' + lauf);
      const ist = sitzungen(f1);
      if (Object.keys(soll).length !== Object.keys(ist).length || Object.keys(soll).some((k) => !eq(soll[k], ist[k]))) fehler.push('Endstand weicht von den gegebenen Antworten ab (Lauf ' + lauf + ')');
    }
    add('Simulation (60 Läufe, 2 bis 4 Geräte, echte Buchungen, offen gebliebene Sitzungen, Checks, zufällige Synchronisation, ' + gesamtSync + ' Zusammenführungen): jede erste Antwort steht am Ende genau einmal da, kein erfundener Aufstieg, kein gemischter Schreibereintrag, Stufe sinkt weder durch Sitzung noch durch wiederholten Check noch durch Zusammenführen, alle Geräte konvergieren',
      !fehler.length && gesamtSync > 500 && gesamtBelege > 10 && gesamtOffen > 50 && gesamtSicher > 0, fehler.slice(0, 4).join(' | ') + ' sync=' + gesamtSync + ' belege=' + gesamtBelege + ' offen=' + gesamtOffen + ' sicherMax=' + gesamtSicher);
  }

  /* ---- Mehr als 60 Übungstage auf einer Stufe: die neuen Tage überleben jeden Abgleich (Kürzen behält die jüngsten) */
  {
    const fehler = [];
    const mk = (n, ok) => { const e = []; for (let i = 0; i < n; i++) e.push({ key: 's:ma', pruef: true, lese: true, ohneHilfe: i < ok, auswahl: true, erstRichtig: i < ok, sek: 8, position: i % 3, tandem: false, fehler: null, stufe: '2' }); return e; };
    const tag = (i) => new Date(Date.UTC(2026, 0, 1 + i)).toISOString().slice(0, 10);
    const buche = (l, sch, i) => K.verbuche(l, { stufe: '2', tag: tag(i), now: Date.parse(tag(i) + 'T12:00:00Z'), schreiber: sch, ergebnisse: mk(6, 3), vollstaendig: false, ratemuster: false }, {}).lesen;
    const basis = () => Object.assign(K.leerLesen(), { sicher: { '1': 1 } });
    let x = basis(), y = basis();
    for (let i = 0; i < 45; i++) { x = buche(x, 'dX.0', i); if (i % 7 === 0) y = mm(y, x); } // Y bleibt zeitweise zurück
    for (let i = 45; i < 80; i++) {
      x = buche(x, 'dX.0', i);
      const frisch = Object.keys(x.nachweis['2']).sort().pop();
      if (frisch !== tag(i)) fehler.push('Tag ' + i + ' fehlt nach dem Buchen');
      if (i % 3 === 0) { y = buche(y, 'dY.0', i); x = mm(x, y); y = mm(y, x); }
      const m = mm(x, y);
      if (!m.nachweis['2'][tag(i)]) fehler.push('neuer Tag ' + tag(i) + ' geht beim Abgleich verloren');
      if (Object.keys(m.nachweis['2']).length > 60) fehler.push('mehr als 60 Tage');
      // ein zurückgebliebenes Gerät mit alten Tagen darf die neuen nicht verdrängen
      const alt = buche(basis(), 'dZ.0', 3);
      if (!mm(x, alt).nachweis['2'][tag(i)]) fehler.push('alter Stand verdrängt den neuen Tag ' + tag(i));
      if (fehler.length > 3) break;
    }
    const k = Object.keys(mm(x, y).nachweis['2']).sort();
    if (k[k.length - 1] !== tag(79) || k.length !== 60 || k[0] !== tag(20)) fehler.push('Endstand: ' + k[0] + ' … ' + k[k.length - 1] + ' (' + k.length + ')');
    add('Simulation über 80 Kalendertage auf einer Stufe (mehr als 60 Übungstage, zwei Geräte, zurückgebliebener Stand): jeder neue Tag überlebt den Abgleich, es bleiben die 60 jüngsten', !fehler.length, fehler.slice(0, 4).join(' | '));
  }

  /* ---- Ein echter Aufstieg bleibt erhalten, Belege mehrerer Geräte zählen gemeinsam */
  {
    const um = (tag) => Date.parse(tag + 'T12:00:00');
    const erg = (n) => Array.from({ length: n }, (_, i) => ({ key: 's:ma', pruef: true, lese: true, ohneHilfe: true, auswahl: true, erstRichtig: true, sek: 8, position: i % 3, tandem: false, fehler: null, stufe: '2' }));
    const buche = (l, sch, tag, n) => K.verbuche(l, { stufe: '2', tag, now: um(tag), sitzung: um(tag), schreiber: sch, ergebnisse: erg(n), vollstaendig: true, ratemuster: false }, {}).lesen;
    const basis = () => Object.assign(K.leerLesen(), { sicher: { '1': 1 } });
    const x = buche(basis(), 'dX.0', '2026-05-01', 16), y = buche(basis(), 'dY.0', '2026-05-02', 16);
    const fehler = [];
    if (x.sicher['2'] || y.sicher['2']) fehler.push('eine einzige Sitzung reicht zum Aufstieg');
    const m = mm(x, y);
    // der Aufstieg entsteht beim nächsten Prüfen (nachholen/verbuche aus dem zusammengeführten Stand), nicht im Zusammenführen
    if (m.sicher['2']) fehler.push('Zusammenführen setzt sicher selbst');
    const n2 = K.nachholen(m, { now: um('2026-05-02') });
    if (!n2.lesen.sicher['2'] || K.stufeBerechnet(n2.lesen) !== '3' || !n2.ereignisse.some((e) => e.art === 'aufstieg')) fehler.push('Aufstieg nach dem Zusammenführen kommt nicht zustande (Stufe ' + K.stufeBerechnet(n2.lesen) + ')');
    if (!buche(m, 'dX.0', '2026-05-03', 3).sicher['2']) fehler.push('Aufstieg beim nächsten Buchen kommt nicht zustande');
    // Aufstieg bleibt, wenn die alten Tage gekürzt werden
    let l = n2.lesen;
    for (let i = 0; i < 70; i++) l = buche(l, 'dX.0', day(i).replace('2026-', '2027-'), 2);
    const ml = mm(l, x);
    if (!ml.sicher['2'] || K.stufeBerechnet(ml) === '2' || K.stufeBerechnet(ml) === '1') fehler.push('Aufstieg geht durch das Kürzen verloren');
    if (Object.keys(ml.nachweis['2']).length !== 60 || Object.keys(l.nachweis['2']).length !== 60 || ml.nachweis['2']['2026-05-01']) fehler.push('Kürzung auf 60 Tage greift nicht: ' + Object.keys(ml.nachweis['2']).length);
    add('Aufstieg aus den Belegen zweier Geräte entsteht erst beim nächsten Prüfen; eine einzige Sitzung reicht nie; ein vermerkter Aufstieg bleibt, auch wenn alte Tage gekürzt wurden', !fehler.length, fehler.join(' | '));
  }

  /* ---- Lese-Check: höchste Startstufe wächst nur */
  {
    const fehler = [];
    let a = K.checkAnwenden(K.leerLesen(), { a: true, c: true, d: true }, 100);
    const hoch = a.check.maxStart;
    const b = K.checkAnwenden(a, {}, 200); // wiederholter, schlechterer Check
    if (b.check.maxStart !== hoch || b.check.start === hoch && rang(hoch) !== 0) { /* start darf sinken, maxStart nie */ }
    if (rang(b.check.maxStart) < rang(hoch)) fehler.push('maxStart sinkt durch wiederholten Check');
    const c1 = mm(a, b), c2 = mm(b, a);
    if (!eq(c1, c2) || c1.check.t !== 200 || rang(c1.check.maxStart) < rang(hoch)) fehler.push('Zusammenführen der Checks: ' + JSON.stringify(c1.check));
    if (rang(K.stufeBerechnet(c1)) < rang(K.stufeBerechnet(a))) fehler.push('Stufe sinkt durch Check-Merge');
    // zwei Geräte machen den Check mit verschiedenem Ergebnis
    const x = K.checkAnwenden(K.leerLesen(), { a: true }, 50), y = K.checkAnwenden(K.leerLesen(), { a: true, c: true, d: true }, 40);
    const xy = mm(x, y);
    if (xy.check.t !== 50 || xy.check.start !== x.check.start || rang(xy.check.maxStart) < rang(y.check.maxStart)) fehler.push('jüngerer Check gewinnt t/start, höhere maxStart bleibt: ' + JSON.stringify(xy.check));
    add('Lese-Check: t/start vom jüngeren Check (bei Gleichstand die höhere Startstufe), maxStart nur höher; ein wiederholter schwächerer Check senkt die Stufe weder lokal noch beim Zusammenführen', !fehler.length, fehler.join(' | '));
  }

  /* ---- alte und beschädigte Stände */
  {
    const fehler = [];
    const p0 = { version: 1, stars: 3, games: {}, items: {}, vocab: {}, settings: {}, daily: {}, stickers: [] };
    const alt = M.profile(p0, JSON.parse(JSON.stringify(p0)));
    if ('lesen' in alt) fehler.push('Profil ohne Lese-Treppe bekommt ein Feld lesen');
    const l = N(genLesen()); // ein schon zusammengeführter (gekürzter, mit wertTage ergänzter) Stand: ein einseitiges Zusammenführen gibt ihn unverändert zurück
    const mit = Object.assign({}, p0, { lesen: l });
    const a1 = M.profile(p0, mit), a2 = M.profile(mit, p0);
    if (!eq(a1.lesen, N(l)) || !eq(a1, a2)) fehler.push('alt + neu ≠ neu');
    [[], 'x', 5, null, true].forEach((kaputt) => {
      const r = M.profile(Object.assign({}, p0, { lesen: kaputt }), mit);
      if (!eq(r.lesen, N(l))) fehler.push('beschädigtes lesen verdrängt den gültigen Stand: ' + JSON.stringify(kaputt));
      const r2 = M.profile(Object.assign({}, p0, { lesen: kaputt }), Object.assign({}, p0, { lesen: kaputt }));
      void r2;
    });
    // Teilstände: fehlende Felder, Schreiber mit Müll
    const teil = { v: 1, nachweis: { '3': { '2026-01-01': { A: { n: 'x', ok: null }, B: 7 } }, 'zz': 5 }, sicher: { '3': 'kaputt', '4a': 0 }, teilung: { '3': 4 }, check: { t: 'x' } };
    let ok = true;
    teil.nachweis['4a'] = { '2026-01-01': { A: { b: 7 }, B: { b: { 5: 'x', 6: null } }, C: null } };
    try { const r = mm(teil, genLesen()); const r2 = mm(genLesen(), teil); ok = !!r && !!r2; K.stand(r, '4a', {}); K.stand(mm(teil, K.leerLesen()), '4a', {}); K.stand(teil, '3', {}); } catch (e) { ok = false; fehler.push('wirft bei Müll: ' + e.message); }
    void ok;
    // __proto__ als Schlüssel
    const gift = JSON.parse('{"v":1,"nachweis":{"3":{"__proto__":{"A":{"n":1}}}},"fehler":{"__proto__":{"A":1}},"sicher":{"__proto__":5}}');
    const g = mm(gift, K.leerLesen());
    if (({}).n === 1 || ({}).A === 1 || Object.prototype.A) fehler.push('Prototyp verschmutzt');
    void g;
    add('alte Stände ohne lesen bleiben ohne lesen; alt + neu = neu (vertauschbar); beschädigtes lesen (Liste, Text, Zahl, null) verdrängt nie den gültigen Stand; Müll in den Feldern wirft nicht; kein Prototyp-Schlüssel wirkt', !fehler.length, fehler.join(' | '));
  }

  /* ---- Karteikasten-Felder im Zusammenführen (u, sg, sk) und itemMax */
  {
    const fehler = [];
    const e1 = { b: 2, d: 10, n: 3, w: 0, t: 5, u: '2026-06-02', sg: 1 }, e2 = { b: 1, d: 20, n: 4, w: 1, t: 9, u: '2026-06-01', sk: 1 };
    const m1 = M.value('profile', { items: { lesetreppe: { 's:ma': e1 } } }, { items: { lesetreppe: { 's:ma': e2 } } }), m2 = M.value('profile', { items: { lesetreppe: { 's:ma': e2 } } }, { items: { lesetreppe: { 's:ma': e1 } } });
    const e = m1.items.lesetreppe['s:ma'];
    if (!eq(m1, m2)) fehler.push('Eintrag nicht vertauschbar');
    if (e.b !== 1 || e.t !== 9 || e.u !== '2026-06-02' || e.sg !== 1 || e.sk !== 1) fehler.push('Eintrag falsch: ' + JSON.stringify(e));
    const alt = M.value('profile', { items: { lesetreppe: { 's:ma': { b: 2, d: 1, n: 1, w: 0, t: 3 } } } }, { items: { lesetreppe: { 's:ma': e1 } } }).items.lesetreppe['s:ma'];
    if (alt.u !== '2026-06-02') fehler.push('Eintrag ohne u + Eintrag mit u');
    const kein = M.value('profile', { items: { x: { a: { b: 1, d: 1, n: 1, w: 0, t: 1 } } } }, { items: { x: { a: { b: 1, d: 1, n: 1, w: 0, t: 2 } } } }).items.x.a;
    if ('u' in kein) fehler.push('bestehende Spiele bekommen ein Feld u');
    const viele = (n) => { const o = {}; for (let i = 0; i < n; i++) o['w:k' + i] = { b: i % 6, d: 1, n: 1, w: 0, t: i }; return o; };
    const cap = M.value('profile', { items: { lesetreppe: viele(450) } }, { items: { lesetreppe: viele(300) } });
    const cap2 = M.value('profile', { items: { zaehlen: viele(450) } }, { items: { zaehlen: viele(300) } });
    if (Object.keys(cap.items.lesetreppe).length !== 400) fehler.push('itemMax lesetreppe: ' + Object.keys(cap.items.lesetreppe).length);
    if (Object.keys(cap2.items.zaehlen).length !== 200) fehler.push('Standard-Obergrenze anderer Spiele geändert: ' + Object.keys(cap2.items.zaehlen).length);
    add('Karteikasten beim Zusammenführen: Feld u (späterer Tag), sg/sk (Maximum), Kästchen vom jüngeren Stand; Einträge ohne u laufen; andere Spiele bekommen kein u; Obergrenze lesetreppe 400, andere 200', !fehler.length, fehler.join(' | '));
  }

  /* ---- M.covers (Sicherheitskopie nur bei Verlust) */
  {
    let schlecht = 0;
    raw.forEach(([a, b]) => {
      const pa = { stars: 1, games: {}, lesen: N(a) }, pb = { stars: 1, games: {}, lesen: N(b) };
      const m = M.profile(pa, pb);
      if (!M.covers({ profile: m }, { profile: pa }) || !M.covers({ profile: m }, { profile: pb })) schlecht++;
    });
    const ohne = M.covers({ profile: { stars: 1, games: {}, lesen: { sicher: {} } } }, { profile: { stars: 1, games: {}, lesen: { sicher: { '2': 5 } } } });
    add('M.covers: das Zusammenführen enthält alles Wesentliche beider Seiten (400 Fälle); fehlender Aufstieg wird als Verlust erkannt', schlecht === 0 && ohne === false, 'schlecht=' + schlecht + ' ohne=' + ohne);
  }
}

/* ====================================================================== B  Browser */
const KERN_URL = '/js/games/lesen/treppe-kern.js';

async function browserTests(env, boot, add) {
  const errs = [];
  const ladeKern = async (page) => { await page.addScriptTag({ url: env.url(KERN_URL) }); };
  const page = await boot(env);
  page.on('pageerror', (e) => errs.push(String(e)));
  await ladeKern(page);

  /* ---- P.itemResult */
  const r1 = await page.evaluate(() => {
    const P = LT.progress, K = LT.leseTreppe.kern, out = {};
    let seed = 5;
    const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
    const DAY = 864e5, DAYS = P.ITEM_DAYS;
    // A: ohne opts = Kopie der alten Fassung
    const ref = (it0, ok, now) => {
      const it = it0 ? Object.assign({}, it0) : { b: -1, d: 0, n: 0, w: 0, t: 0 };
      const fresh = it.b < 0;
      if (ok) it.b = fresh ? 2 : Math.min(5, it.b + 1); else { it.b = 0; it.w++; }
      it.d = now + DAYS[it.b] * DAY; it.n++; it.t = now;
      return it;
    };
    let badA = 0, badU = 0, nA = 0;
    for (let s = 0; s < 600; s++) {
      P.profile.items = {};
      let e = null, now = 1.78e12;
      for (let i = 0; i < 25; i++) {
        const ok = rnd() < 0.7; now += Math.floor(rnd() * 3 * DAY);
        e = ref(e, ok, now);
        const got = Object.assign({}, P.itemResult('refspiel', 'k', ok, now));
        nA++;
        if (JSON.stringify(got) !== JSON.stringify(e)) badA++;
        if ('u' in got || 'sg' in got || 'sk' in got) badU++;
      }
    }
    out.A = { badA, badU, nA };
    // B: mit opts = Modell des Kerns (K.kastenSchritt)
    let badB = 0, nB = 0, ex = '';
    for (let s = 0; s < 600; s++) {
      P.profile.items = {};
      let e = null, now = Date.parse('2026-06-01T07:00:00');
      for (let i = 0; i < 30; i++) {
        const r = rnd(), akt = r < 0.55 ? 'richtig' : r < 0.7 ? 'keep' : 'falsch';
        now += Math.floor(rnd() * 20 * 3600000) + (rnd() < 0.3 ? DAY : 0);
        const schrift = akt === 'richtig' && rnd() < 0.3 ? (rnd() < 0.5 ? 'gross' : 'klein') : undefined;
        e = K.kastenSchritt(e, akt, now, schrift ? { schrift } : undefined);
        const got = P.lesenKarte('g:m', akt, now, schrift);
        nB++;
        const pick = (x) => JSON.stringify({ b: x.b, d: x.d, n: x.n, w: x.w, t: x.t, u: x.u, sg: x.sg, sk: x.sk });
        if (pick(got) !== pick(e)) { badB++; if (!ex) ex = akt + ' ' + pick(got) + ' ≠ ' + pick(e); }
      }
    }
    out.B = { badB, nB, ex };
    // C: feste Fälle aus 4.7
    const fall = [];
    const T = Date.parse('2026-07-10T10:00:00'), h = 3600000;
    const f = (key, akt, t) => P.lesenKarte(key, akt, t);
    P.profile.items = {};
    if (f('a', 'keep', T).b !== 0) fall.push('neuer Inhalt mit keep → Fach 0');
    f('b', 'falsch', T); if (f('b', 'richtig', T + h).b !== 1) fall.push('falsch, dann richtig am selben Tag → Fach 1');
    if (f('c', 'richtig', T).b !== 1) fall.push('neu und richtig → Fach 1');
    if (f('c', 'richtig', T + h).b !== 1) fall.push('zweimal richtig am selben Tag → nur ein Fach');
    if (f('c', 'richtig', T + 24 * h).b !== 2) fall.push('am nächsten Tag richtig → Fach 2');
    if (f('c', 'keep', T + 48 * h).b !== 2) fall.push('keep: Fach bleibt');
    P.profile.items.lesetreppe.alt = { b: 3, d: 1, n: 3, w: 0, t: 1 };
    if (f('alt', 'richtig', T).b !== 4) fall.push('Eintrag ohne u läuft nicht');
    if (P.profile.items.lesetreppe.c.u !== '2026-07-12' && P.profile.items.lesetreppe.c.u !== '2026-07-11') fall.push('Feld u nicht gesetzt: ' + P.profile.items.lesetreppe.c.u);
    out.C = fall;
    // D: Obergrenzen
    out.D = { lese: P.itemMax('lesetreppe'), andere: P.itemMax('zaehlen'), unbekannt: P.itemMax('gibtsnicht') };
    P.profile.items = {};
    for (let i = 0; i < 450; i++) P.itemResult('lesetreppe', 'w:k' + i, i % 3 !== 0, T + i, { startBox: 1, maxPerDay: 1 });
    out.D.anzahl = Object.keys(P.profile.items.lesetreppe).length;
    // E: leeres opts = neue Regeln ohne Option: neu & richtig → Kästchen 2, jede richtige Antwort steigt (keine Tagesgrenze), u wird gesetzt
    P.profile.items = {};
    const e1 = Object.assign({}, P.itemResult('x', 'k', true, T, {})), e2 = Object.assign({}, P.itemResult('x', 'k', true, T + 1, {}));
    out.E = [e1.b, e2.b, e1.u, e2.u];
    P.profile.items = {};
    return out;
  });
  add('P.itemResult ohne opts: unverändert gegenüber der alten Fassung (' + r1.A.nA + ' Aufrufe in 600 Zufallsfolgen), keine neuen Felder (u, sg, sk) bei bestehenden Spielen', r1.A.badA === 0 && r1.A.badU === 0, JSON.stringify(r1.A));
  add('P.itemResult mit keep/startBox/maxPerDay/mark = Modell des Kerns K.kastenSchritt (' + r1.B.nB + ' Aufrufe in 600 Zufallsfolgen über mehrere Tage, mit Feld u und sg/sk)', r1.B.badB === 0, JSON.stringify(r1.B));
  add('Karteikasten, feste Fälle aus 4.7: neuer Inhalt mit keep → Fach 0; falsch, dann richtig am selben Tag → Fach 1; zweimal richtig am selben Tag → nur ein Fach (Feld u); nächster Tag → Fach 2; Einträge ohne u laufen', r1.C.length === 0, r1.C.join(' | '));
  add('P.itemResult mit leerem opts = {}: gilt als Regelwerk der Lese-Treppe (neuer Inhalt richtig → Kästchen 2, Feld u gesetzt; ohne maxPerDay zweimal richtig am selben Tag → Kästchen 3)', r1.E[0] === 2 && r1.E[1] === 3 && /^\d{4}-\d\d-\d\d$/.test(r1.E[2]) && r1.E[3] === r1.E[2], JSON.stringify(r1.E));
  add('itemMax: lesetreppe 400 (auch ohne Spieldefinition), andere Spiele unverändert 200, Eintragsgrenze greift in P.itemResult', r1.D.lese === 400 && r1.D.andere >= 200 && r1.D.unbekannt === 200 && r1.D.anzahl === 400, JSON.stringify(r1.D));

  /* ---- P.lesen…, Export/Import, alte Stände */
  const r2 = await page.evaluate(() => {
    const P = LT.progress, K = LT.leseTreppe.kern, f = [];
    P.reset();
    const heute = LT.util.today();
    const h0 = 'lesen' in P.profile;
    P.lesen(); P.lesenStufe(); K.hinweise(P.lesen(), Date.now());
    if ('lesen' in P.profile) f.push('Lesen legt profile.lesen an');
    const json0 = P.exportJSON();
    if (json0.indexOf('"lesen"') >= 0) f.push('Export eines Profils ohne Lese-Treppe enthält lesen');
    const mk = (n, ok) => { const e = []; for (let i = 0; i < n; i++) e.push({ key: 'g:m', pruef: true, lese: false, ohneHilfe: i < ok, auswahl: true, erstRichtig: i < ok, sek: 8, position: i % 3, tandem: false, fehler: null, stufe: '1' }); return e; };
    const sitzung = Date.now();
    if (P.lesenBeleg({ stufe: '1', ergebnisse: mk(3, 3) }) !== null) f.push('lesenBeleg ohne sitzung bucht');
    if ('lesen' in P.profile) f.push('abgelehnter Beleg legt lesen an');
    P.lesenBeleg({ stufe: '1', sitzung, ergebnisse: mk(4, 4) });
    const me = P.tabId();
    const sofort = JSON.parse(JSON.stringify(((LT.store.get('profile').lesen || {}).nachweis || {})['1'] || {}));
    const sb = sofort[heute] && sofort[heute][me] && sofort[heute][me].b && sofort[heute][me].b[sitzung];
    if (!sb || sb.n !== 4 || sb.ok !== 4) f.push('Beleg steht nicht sofort im Speicher: ' + JSON.stringify(sofort));
    const r = P.lesenSitzungBuchen({ stufe: '1', sitzung, ergebnisse: mk(10, 10), vollstaendig: true, ratemuster: false });
    const z = P.profile.lesen.nachweis['1'][heute][me];
    if (!z || z.n !== 10 || z.ok !== 10) f.push('Buchung unter dem Schreiber-Schlüssel fehlt: ' + JSON.stringify(P.profile.lesen && P.profile.lesen.nachweis));
    if (!z || Object.keys(z.b || {}).length !== 1 || z.b[sitzung].n !== 10) f.push('Beleg und Buchung derselben Sitzung doppelt: ' + JSON.stringify(z && z.b));
    if (r.ereignisse.some((e) => e.art === 'aufstieg')) f.push('eine einzige Sitzung stuft auf');
    P.lesenCheck({ a: true, c: true }, Date.now());
    const st = P.lesenStufe();
    if (!st || typeof st.angezeigt !== 'string') f.push('lesenStufe');
    const vor = JSON.parse(JSON.stringify(P.profile.lesen));
    // Export → Reset → Import
    const json = P.exportJSON();
    P.reset();
    if ('lesen' in P.profile) f.push('Reset lässt lesen stehen');
    P.importJSON(json);
    if (JSON.stringify(P.profile.lesen) !== JSON.stringify(vor)) f.push('Import stellt profile.lesen nicht wieder her');
    // altes Backup ohne lesen importieren: läuft fehlerfrei, Treppe startet leer
    const alt = JSON.parse(json0); alt.games = alt.games || {};
    P.importJSON(JSON.stringify(alt));
    if (P.lesen().check || Object.keys(P.lesen().sicher).length) f.push('Import ohne lesen: nicht leer');
    P.lesenSitzungBuchen({ stufe: '1', ergebnisse: mk(2, 2), vollstaendig: true, ratemuster: false });
    if (!P.profile.lesen) f.push('Buchen nach Import ohne lesen');
    // Konto: Fortschrittswert und Merge über LT.merge
    const cp = LT.cloud && LT.cloud._progress ? LT.cloud._progress({ profile: { stars: 0, lesen: { sicher: { 1: 1, 2: 2 } } } }) : -1;
    if (cp !== 2) f.push('Konto-Fortschrittswert ' + cp);
    // Konto-Abgleich: ein Profil mit NUR Lese-Treppen-Stand ist nicht „frisch“ (Startschutz, Übernahme des Konto-Stands)
    const C = LT.cloud, fr = (lesen) => C._isFresh({ profile: { version: 1, stars: 0, games: {}, items: {}, vocab: {}, lesen } });
    if (!fr(undefined)) f.push('Gegenprobe: leeres Profil muss frisch sein');
    if (!fr({ v: 1, nachweis: {}, sicher: {}, teilung: {} })) f.push('leere Lese-Treppe muss frisch bleiben');
    if (fr({ v: 1, nachweis: { '1': { '2026-01-01': { A: { n: 1, ok: 1 } } } } })) f.push('nur nachweis gilt als frisch');
    if (fr({ v: 1, sicher: { '1': 5 } })) f.push('nur sicher gilt als frisch');
    if (fr({ v: 1, check: { t: 1, start: '3', maxStart: '3' } })) f.push('nur check gilt als frisch');
    P.reset();
    if (!C._decideLocal().fresh) f.push('Gegenprobe: zurückgesetztes Profil ist nicht frisch');
    P.lesenCheck({ a: true, c: true }, Date.now());
    if (C._decideLocal().fresh) f.push('Profil mit nur Check gilt im Abgleich als frisch');
    // Entscheidung 6.4: das Kerndokument (schnelle Spur) enthält die Lese-Treppe nicht; die volle Sicherung trägt sie
    const kern0 = LT.merge.coreBuild({ profile: { stars: 3 } }), kern1 = LT.merge.coreBuild({ profile: { stars: 3, lesen: { v: 1, sicher: { '1': 5 }, check: { maxStart: '3' } } } });
    if (JSON.stringify(kern0) !== JSON.stringify(kern1)) f.push('Kerndokument enthält die Lese-Treppe (Entscheidung 6.4: nur volle Sicherung)');
    const mg = LT.merge.value('profile', JSON.parse(JSON.stringify(P.profile)), { lesen: JSON.parse(JSON.stringify(vor)) });
    if (!mg.lesen || !mg.lesen.check) f.push('LT.merge im Browser ohne lesen-Regel');
    P.reset();
    void h0;
    return f;
  });
  add('P.lesen…: lesen legt nichts im Profil an; lesenBeleg sichert sofort (nur mit sitzung), das Buchen derselben Sitzung zählt nicht doppelt, Schreiber-Schlüssel P.tabId(); Export → Reset → Import stellt profile.lesen wieder her; Backup ohne lesen läuft; Konto-Fortschrittswert zählt sicher; LT.merge kennt die Regel', r2.length === 0, r2.join(' | '));

  /* ---- Aufstieg nachholen, altes Lerntempo, Profil einer früheren Fassung */
  const r3 = await page.evaluate(() => {
    const P = LT.progress, f = [];
    P.reset();
    const heute = LT.util.today();
    const mk = (stufe) => Array.from({ length: 16 }, (_, i) => { const g = ['m', 'a', 'l', 'o'][i % 4]; return { key: 'g:' + g, pruef: true, lese: false, ohneHilfe: true, auswahl: true, erstRichtig: true, sek: 8, position: i % 3, tandem: false, fehler: null, stufe }; });
    // früher gespeichertes Lerntempo: ohne Wirkung
    P.setSetting('lesenTempo', 'langsam');
    const t = Date.now();
    if (P.lesenAufstiegPruefen({ now: t }).ereignisse.length || 'lesen' in P.profile) f.push('Prüfen ohne Belege schreibt etwas');
    P.lesenBeleg({ stufe: '1', sitzung: t - 2000, ergebnisse: mk('1') });
    if (P.lesenAufstiegPruefen({ now: t }).ereignisse.length) f.push('eine Sitzung stuft auf');
    P.lesenBeleg({ stufe: '1', sitzung: t - 1000, ergebnisse: mk('1') });
    if (P.lesen().sicher['1']) f.push('lesenBeleg stuft auf');
    const a = P.lesenAufstiegPruefen({ now: t });
    if (!a.ereignisse.some((e) => e.art === 'aufstieg' && e.stufe === '1') || !(LT.store.get('profile').lesen.sicher || {})['1'] || P.lesenStufe().angezeigt !== '2') f.push('zwei Sitzungen am selben Tag trotz altem Lerntempo: kein Aufstieg ' + JSON.stringify(a.ereignisse));
    if (P.lesenAufstiegPruefen({ now: t }).ereignisse.length) f.push('zweites Prüfen meldet den Aufstieg erneut');
    // Profil einer früheren Fassung: sicher und maxStart bleiben, alte Felder bleiben, alte Wertungen ohne Belege stufen nicht auf
    P.reset();
    const alt = JSON.parse(P.exportJSON());
    const wertung = { 'dA.0': { n: 12, ok: 12, nl: 12, tn: 0, tok: 0, s: 1, w: 1, wt: 0, rs: 0, an: 0, aok: 0 } };
    const lesen = { v: 1, check: { t: 1, start: '2', maxStart: '2' }, nachweis: { '3': { '2026-01-05': wertung, '2026-01-06': wertung } }, sicher: { '2': 7 }, teilung: { '3': { z: 2, tag: '2026-01-06' } }, seit: {}, fehler: {}, paare: {}, schatz: {}, tage: {}, kleinProbe: {}, wertTage: { '3': ['2026-01-04'] } };
    (alt.profile || alt).lesen = lesen;
    P.importJSON(JSON.stringify(alt));
    if (P.lesenStufe().angezeigt !== '3') f.push('alte Stufe: ' + P.lesenStufe().angezeigt);
    if (P.lesenAufstiegPruefen({ now: Date.now() }).ereignisse.length) f.push('alte Wertungen stufen ohne Belege auf');
    P.lesenSitzungBuchen({ stufe: '3', sitzung: Date.now(), ergebnisse: mk('3'), vollstaendig: true, ratemuster: false });
    const l = P.profile.lesen;
    if (l.sicher['2'] !== 7 || l.check.maxStart !== '2' || !l.teilung['3'] || (l.wertTage['3'] || []).indexOf('2026-01-04') < 0 || l.nachweis['3']['2026-01-05']['dA.0'].w !== 1) f.push('alte Daten gehen beim Buchen verloren: ' + JSON.stringify(l));
    if (P.lesenStufe().angezeigt !== '3' || !heute) f.push('nach einer Sitzung: Stufe ' + P.lesenStufe().angezeigt);
    P.setSetting('lesenTempo', undefined);
    P.reset();
    return f;
  });
  add('P.lesenAufstiegPruefen holt den Aufstieg nach (zwei Sitzungen am selben Tag, ein gespeichertes settings.lesenTempo ohne Wirkung), schreibt sonst nichts; Profil einer früheren Fassung behält sicher, maxStart und alte Felder, alte Wertungen allein stufen nicht auf', r3.length === 0, r3.join(' | '));

  /* ---- zwei Tabs (mit Web-Locks), Beispiel M1 über echte Tabs */
  async function tabs(n, ohneLocks) {
    const ctx = await env.newContext();
    const ps = [];
    for (let i = 0; i < n; i++) {
      const p = await ctx.newPage();
      p.on('pageerror', (e) => errs.push(String(e)));
      if (ohneLocks) await p.addInitScript(() => { Object.defineProperty(navigator, 'locks', { value: undefined, configurable: true }); });
      await p.goto(env.url('/index.html?test'));
      await p.waitForFunction(() => window.LT && LT.app && LT.progress && document.querySelector('#app').children.length);
      await p.evaluate(() => LT.store.ready);
      await ladeKern(p);
      ps.push(p);
    }
    return { ctx, ps };
  }
  const buchen = `(function (n, ok, stufe, key, voll, sitzung) { const e = []; for (let i = 0; i < n; i++) e.push({ key: key || 'g:m', pruef: true, lese: false, ohneHilfe: i < ok, auswahl: true, erstRichtig: i < ok, sek: 8, position: i % 3, tandem: false, fehler: null, stufe }); return LT.progress.lesenSitzungBuchen({ stufe, sitzung, ergebnisse: e, vollstaendig: voll !== false, ratemuster: false }); })`;
  {
    const { ctx, ps } = await tabs(2, false);
    const ids = [await ps[0].evaluate(() => LT.progress.tabId()), await ps[1].evaluate(() => LT.progress.tabId())];
    await ps[0].evaluate(`${buchen}(9, 9, '2', 'g:m')`);
    await ps[1].evaluate(`${buchen}(10, 3, '2', 'g:m')`);
    const heute = await ps[0].evaluate(() => LT.util.today());
    for (const p of ps) await p.evaluate(() => LT.progress.flush());
    for (const p of ps) await p.waitForFunction((d) => { const n = LT.progress.lesen().nachweis['2']; return n && n[d] && Object.keys(n[d]).length === 2; }, heute, { timeout: 12000 }).catch(() => {});
    const sicht = [];
    for (const p of ps) sicht.push(await p.evaluate((d) => { const l = LT.progress.lesen(), K = LT.leseTreppe.kern; const st = K.stand(l, '2', { now: Date.now() }); return { rec: l.nachweis['2'] && l.nachweis['2'][d], fenster: st.fenster, bereit: st.bereit, sicher: l.sicher['2'] || 0, gespeichert: Object.keys(LT.store.get('profile').lesen.nachweis['2'][d]).length }; }, heute));
    const gut = sicht.every((s) => s.rec && Object.keys(s.rec).length === 2 && s.gespeichert === 2 && s.fenster.n === 19 && s.fenster.fehler === 7 && !s.bereit && !s.sicher
      && s.rec[ids[0]].n === 9 && s.rec[ids[0]].ok === 9 && s.rec[ids[1]].n === 10 && s.rec[ids[1]].ok === 3);
    add('Beispiel M1 über zwei echte Tabs: 9 von 9 im Tab 1 und 3 von 10 im Tab 2 am selben Tag – beide Tabs und der Speicher zeigen zwei getrennte Schreiber, zusammen 19 Belege mit 7 Fehlern, kein Aufstieg', gut && ids[0] !== ids[1], JSON.stringify(sicht) + ' ' + JSON.stringify(ids));
    // der erste Tab antwortet weiter: der zweite sieht die neuen Belege, sein eigener Zähler bleibt
    await ps[0].evaluate(`${buchen}(1, 1, '2', 'g:m', true, Date.now() + 5)`);
    await ps[0].evaluate(() => LT.progress.flush());
    await ps[1].waitForFunction(() => LT.leseTreppe.kern.stand(LT.progress.lesen(), '2', { now: Date.now() }).fenster.n === 20, null, { timeout: 12000 }).catch(() => {});
    const w2 = await ps[1].evaluate(([d, a, b]) => { const l = LT.progress.lesen(); const x = l.nachweis['2'][d]; return { fenster: LT.leseTreppe.kern.stand(l, '2', { now: Date.now() }).fenster, erster: x[a].n + '/' + x[a].ok, eigen: x[b].n + '/' + x[b].ok, sicher: l.sicher['2'] || 0 }; }, [heute, ids[0], ids[1]]);
    add('zwei Tabs: eine weitere Antwort im Tab 1 erreicht als Beleg den anderen Tab (20 Belege, 7 Fehler), dessen eigener Zähler (3 von 10) unverändert bleibt', w2.fenster.n === 20 && w2.fenster.fehler === 7 && w2.erster === '10/10' && w2.eigen === '10/3' && !w2.sicher, JSON.stringify(w2));
    await ctx.close();
  }
  for (const ohne of [false, true]) {
    const N = 3, S = 4;
    const { ctx, ps } = await tabs(N, ohne);
    const ids = [];
    for (const p of ps) ids.push(await p.evaluate(() => LT.progress.tabId()));
    await Promise.all(ps.map((p) => p.evaluate(async ([b]) => { const f = eval(b); const t = Date.now(); for (let i = 0; i < 4; i++) { f(4, 4, '2', 'g:m', false, t + i); await new Promise((r) => setTimeout(r, i * 3)); } LT.progress.flush(); }, [buchen])));
    const heute = await ps[0].evaluate(() => LT.util.today());
    await ps[N - 1].waitForFunction(([d, n]) => { const x = LT.store.get('profile').lesen; return x && x.nachweis['2'] && x.nachweis['2'][d] && Object.keys(x.nachweis['2'][d]).length === n && Object.values(x.nachweis['2'][d]).every((r) => r.n === 16); }, [heute, N], { timeout: 15000 }).catch(() => {});
    await ps[0].waitForTimeout(500);
    const fin = [];
    for (const p of ps) fin.push(await p.evaluate((d) => { const l = LT.store.get('profile').lesen, m = LT.progress.lesen(); return { gesp: Object.values(l.nachweis['2'][d]).map((r) => [r.n, r.ok, r.s, Object.values(r.b || {}).filter((x) => x.n === 4 && x.ok === 4).length]), schl: Object.keys(l.nachweis['2'][d]).length, mem: Object.keys(m.nachweis['2'][d]).length, tage: Object.values(l.tage[d]).reduce((a, b) => a + b, 0) }; }, heute));
    const gut = fin.every((x) => x.schl === N && x.mem === N && x.gesp.every((r) => r[0] === 16 && r[1] === 16 && r[2] === 0 && r[3] === 4) && x.tage === N * S) && new Set(ids).size === N;
    add(`${N} Tabs ${ohne ? 'ohne Web-Locks' : 'mit Web-Locks'} buchen im dichten Takt (je ${S} Sitzungen, 16 Aufgaben): je Tab ein eigener Schreiber, nichts verloren, nichts doppelt, je Tab vier Sitzungen mit je vier Belegen`, gut, JSON.stringify(fin) + JSON.stringify(ids));
    await ctx.close();
  }
  add('keine Seitenfehler in den Browser-Prüfungen', errs.length === 0, errs.slice(0, 3).join(' | '));
}

/* ====================================================================== Einstieg */
module.exports = (teil) => async function lesenSpeichern(env, { boot } = {}) {
  const out = [];
  const add = (name, ok, reason) => out.push(res(name, ok, reason));
  if (teil !== 'browser') return gemerkt('tests/suites/lesen-speichern.js', 'rechnung');
  if (env && boot) {
    try { await browserTests(env, boot, add); } catch (e) { add('Browser-Teil abgebrochen', false, (e && e.stack) || e); }
  }
  return out;
};
/** Teil A als Liste (läuft über tests/lib/gemerkt.js im eigenen Prozess und nur, wenn sich eine beteiligte Datei geändert hat) */
module.exports.rechnung = () => { const out = []; nodeTests((name, ok, reason) => out.push(res(name, ok, reason))); return out; };

if (require.main === module) {
  const out = [];
  nodeTests((name, ok, reason) => out.push(res(name, ok, reason)));
  out.forEach((r) => console.log((r.ok ? 'ok   ' : 'FAIL ') + r.name + (r.ok ? '' : '\n     ' + r.reason)));
  process.exit(out.every((r) => r.ok) ? 0 : 1);
}
