/* Zufallsprüfung des Speichers von „Mein Schreibheft“ (js/games/klasse4/heft-kern.js, LT.merge.texte…), benutzt von tests/lint-heft.js.
   Es läuft der ECHTE Kern in mehreren nachgebauten Tabs auf mehreren Geräten. Jeder getippte Text trägt eine eigene Marke (#17#), und die Prüfung führt
   selbst Buch, welche Marke jemand gesehen und danach ersetzt oder gelöscht hat. Alle übrigen, die einmal gespeichert waren, müssen am Ende noch da sein. */
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '..', '..');
const DATEIEN = { merge: 'js/core/merge.js', daten: 'js/games/klasse4/heft-daten.js', kern: 'js/games/klasse4/heft-kern.js' };

/** tausch: [Datei (merge/daten/kern), alt, neu] für die Gegenprobe */
function lade(tausch) {
  const q = {};
  Object.keys(DATEIEN).forEach((k) => {
    q[k] = fs.readFileSync(path.join(ROOT, DATEIEN[k]), 'utf8');
    if (tausch && tausch[0] === k) { if (!q[k].includes(tausch[1])) throw new Error('Gegenprobe findet die Stelle nicht: ' + tausch[1]); q[k] = q[k].replace(tausch[1], () => tausch[2]); }
  });
  const mod = { exports: {} };
  new Function('module', 'window', q.merge)(mod, { LT: {} });
  const M = mod.exports;
  const bau = new Function('window', 'setTimeout', 'clearTimeout', 'Date', 'Math', q.daten + '\n' + q.kern);
  /** Ein Tab: eigener Kern über dem gemeinsamen Browser-Speicher seines Geräts (ls = Map) */
  function tab(ls, name, uhr, o) {
    o = o || {};
    let zeiten = [], nr = 0, kind = 'p1';
    const T = { ls, name, voll: false, tot: false };
    const px = (id, k) => (id === 'p1' ? k : 'p:' + id + ':' + k), les = (k, f) => (ls.has(k) ? JSON.parse(ls.get(k)) : f);
    const roh = (k, v) => { if (!T.voll) ls.set(k, JSON.stringify(v)); }; // Speicher voll: LT.store schluckt den Fehler, im Browser bleibt der alte Stand
    const LT = { merge: M, k4: {}, util: {}, progress: { tabId: () => T.name },
      store: { persistent: true, profile: () => kind, get: (k, f) => les(px(kind, k), f), set: (k, v) => { roh(px(kind, k), v); return v; }, remove: (k) => { ls.delete(px(kind, k)); T.change(k); }, getFor: (id, k, f) => les(px(id, k), f), setFor: (id, k, v) => roh(px(id, k), v), flush() {}, onExternal: (f) => { T.extern = f; }, onChange: (f) => { T.change = f; } } };
    T.fenster = { LT }; bau(T.fenster, (f, ms) => { nr++; zeiten.push({ nr, f, ms }); return nr; }, (n) => { zeiten = zeiten.filter((z) => z.nr !== n); }, { now: uhr }, o.math || Math);
    T.H = LT.k4.heft; T.LT = LT; T.wechsle = (k) => { kind = k; };
    T.ticke = (ms) => { const f = zeiten.filter((z) => z.ms <= ms); zeiten = zeiten.filter((z) => z.ms > ms); f.forEach((z) => z.f()); };
    return T;
  }
  return { M, tab, H: tab(new Map(), 'pruef.0', () => 1.8e12).H };
}

function zufall(seed) { let s = seed >>> 0; const r = () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; return { r, n: (k) => Math.floor(r() * k), pick: (a) => a[Math.floor(r() * a.length)] }; }
const marken = (s) => (String(s).match(/#\d+#/g) || []);

/** Ein Ablauf: 3 bis 4 Geräte (eines mit der alten Regel deep), je bis zu 2 Tabs, ein Konto. → { bad: [..], staende: [Hefte], schritte } */
function ablauf(X, seed, o) {
  const { M } = X, R = zufall(seed), bad = [];
  const math = { random: R.r }; Object.getOwnPropertyNames(Math).forEach((k) => { if (k !== 'random') math[k] = Math[k]; });
  let welt = 1.8e12, mz = 0, konto = null, kopien = [];
  const alt = (a, b) => M.value('eine-alte-app-kennt-texte-nicht', a, b);
  const G = [0, -3600e3, 0, 7200e3].slice(0, 3 + R.n(2)).map((schief, i) => ({ i, ls: new Map(), schief, alt: i === 2, tabs: [], starts: 0, geist: null }));
  const uhr = (g) => () => welt + g.schief;
  const start = (g, n) => ({ g, T: X.tab(g.ls, 'geraet' + g.i + '.' + n, uhr(g), { math }), n, b: null, sicht: {}, offen: {} });
  G.forEach((g) => { if (!g.alt) g.tabs = [start(g, 0)].concat(R.n(2) ? [start(g, 1)] : []); });
  const alleTabs = G.reduce((a, g) => a.concat(g.tabs.map((t, i) => [g, i])), []);
  const da = {}; // Marke → Feld (Text|Feld), einmal gespeichert
  const weg = {}; // Marke → gesehen und danach ersetzt oder gelöscht
  const steht = (t, feld) => { const s = (t.g.ls.get('texte') || '') + (t.g.ls.get('texteEntwurf') || ''); return s.indexOf(t.offen[feld]) >= 0; };
  /** Buch führen: Was in diesem Tab getippt ist und jetzt im Browser steht, zählt; was dort vorher zu sehen war, ist ersetzt */
  const buche = (t) => Object.keys(t.offen).forEach((feld) => {
    if (!steht(t, feld)) return;
    const neu = t.offen[feld], key = t.b.id + '|' + feld;
    (t.sicht[feld] || []).forEach((m) => { if (neu.indexOf(m) < 0) weg[m] = 1; });
    marken(neu).forEach((m) => { da[m] = key; });
    t.sicht[feld] = marken(neu); delete t.offen[feld];
  });
  const sehe = (t) => { t.sicht = {}; const s = t.b.stand(); s.plan.forEach((x, i) => { t.sicht['p.' + i] = marken(x); }); s.teile.forEach((x, i) => { t.sicht['t.' + i] = marken(x); }); t.sicht.titel = marken(s.titel); };
  const FELD = ['t.0', 't.1', 't.2', 'p.0', 'titel'];
  const tu = {
    neu(t) { if (t.b) return; t.b = t.T.H.blatt({ sorte: R.pick(['erz', 'ber', 'bes', 'bri']), thema: 'e' }); if (t.b) t.sicht = {}; },
    oeffne(t) { if (t.b) return; const m = t.T.H.mappe(); if (!m.zahl) return; t.b = t.T.H.blatt({ id: R.pick(m.texte).id }); sehe(t); },
    tippe(t) {
      if (!t.b) return;
      const feld = R.pick(FELD), alterText = t.b.wert(feld);
      const vor = Object.keys(t.offen); // Feldwechsel speichert das vorige Feld
      t.b.tippe(feld, (R.n(3) ? alterText.slice(0, 60) + ' ' : '') + '#' + (++mz) + '#');
      if (vor.length) buche(t);
      if (t.offen[feld]) marken(t.offen[feld]).forEach((m) => { if (!da[m]) delete da[m]; });
      t.offen[feld] = t.b.wert(feld);
      if (R.n(3)) { t.T.ticke(400); buche(t); }
    },
    ruhe(t) { if (t.b) { t.T.ticke(20000); buche(t); } },
    weiter(t) { if (t.b) { t.b.weiter(true); buche(t); } },
    setze(t) { if (t.b) { t.b.setze(R.pick([{ umschlag: [R.n(8), R.n(24)] }, { ziel: R.n(4) }, { folge: [1, 0] }])); buche(t); } },
    ende(t) { if (t.b && t.b.ende()) { buche(t); t.b = null; t.offen = {}; } },
    waehle(t) {
      if (!t.b) return;
      const k = t.b.konflikte(); if (!k.length) return;
      const feld = R.pick(k), F = t.b.fassungen(feld), wahl = R.pick(['beide'].concat(F.map((f) => f.k)));
      if (t.T.voll) return;
      const text = t.b.waehle(feld, F, wahl);
      buche(t);
      F.forEach((f) => marken(f.text).forEach((m) => { if (text.indexOf(m) < 0) weg[m] = 1; }));
      t.sicht[feld] = marken(text);
      if (wahl === 'beide' && F.some((f) => text.indexOf(f.text) < 0)) bad.push('Beide untereinander verliert Text');
    },
    loesche(t) {
      if (t.T.voll) return;
      if (t.b && R.n(2)) { // im offenen Text: gelöscht ist, was dort zu sehen war (auch die Fassungen der Rückfrage) oder getippt wurde
        t.b.sichere(); buche(t);
        const sah = Object.values(t.sicht).concat(t.zwei || []).reduce((a, x) => a.concat(x), []);
        const ok = t.b.loesche(); sah.forEach((m) => { weg[m] = 1; });
        const rest = JSON.stringify(M.texteLebt((JSON.parse(t.g.ls.get('texte') || '{"d":{}}').d || {})[t.b.id])) === 'true';
        if (ok && rest) bad.push('Löschen meldet Erfolg, aber der Text ist noch da');
        t.b = null; t.offen = {}; t.sicht = {}; return;
      }
      if (t.b) return;
      const m = t.T.H.mappe(); if (!m.zahl) return;
      const x = R.pick(m.texte), st = JSON.parse(t.g.ls.get('texte')).d[x.id];
      const sah = marken(JSON.stringify(st));
      if (!t.T.H.loesche(x)) bad.push('Löschen aus der Mappe scheitert');
      sah.forEach((q) => { weg[q] = 1; });
    },
    /** hartes Schließen: kein Ereignis mehr, was nicht gespeichert war, ist weg; neuer Tab auf demselben oder einem anderen Platz */
    absturz(t) { const i = t.g.tabs.indexOf(t); if (R.n(4) === 0) t.g.geist = t.g.ls.get('texteEntwurf') || null; t.g.starts++; const frei = [0, 1, 2, 3].filter((n) => !t.g.tabs.some((q) => q !== t && q.n === n)); t.g.tabs[i] = start(t.g, R.pick(frei)); },
    voll(t) { if (t.g.tabs.length > 1) return; t.T.voll = !t.T.voll; if (!t.T.voll && t.b) { t.b.sichere(); buche(t); } },
    /** ein längst übernommener Entwurf taucht aus dem Spiegel (IndexedDB) wieder auf */
    geist(t) { if (t.g.geist && !t.g.ls.has('texteEntwurf') && !t.T.voll) t.g.ls.set('texteEntwurf', t.g.geist); },
    kopie(t) { const s = t.g.ls.get('texte'); if (s) kopien.push(s); },
    laden(t) {
      if (!kopien.length || t.T.voll || t.g.tabs.some((q) => q.b)) return;
      const k = JSON.parse(R.pick(kopien)), jetztDa = JSON.parse(t.g.ls.get('texte') || 'null');
      const neu = M.texteLaden(jetztDa, k, { w: t.T.name, jetzt: uhr(t.g)() });
      M.texteIds(k).forEach((id) => { if (!M.texteLebt(neu.d[id])) bad.push('Sicherung laden: ein Text der Datei fehlt'); });
      M.texteIds(jetztDa).forEach((id) => { if (!M.texteLebt(neu.d[id])) bad.push('Sicherung laden: ein Text des Geräts fehlt'); });
      t.g.ls.set('texte', JSON.stringify(neu));
    },
  };
  /** alle Fassungen im Heft eines Geräts. Was einmal ersetzt oder gelöscht ist, darf GENAU SO nie wiederkommen (neu geschrieben schon: Sicherung laden, anderswo weitergeschrieben) */
  const tot = {}, fass = (st) => { const s = new Set(), d = M.texte(st, null).d; Object.keys(d).forEach((id) => Object.keys(d[id].f || {}).forEach((f) => M.texteFassungen(d[id].f[f]).forEach((e) => s.add(id + '|' + f + '|' + e.k)))); return s; };
  const da0 = (g) => fass(g.ls.has('texte') ? JSON.parse(g.ls.get('texte')) : null);
  const abgleich = (g) => {
    if (g.tabs.some((t) => t.T.voll)) return;
    const lokal = g.ls.has('texte') ? JSON.parse(g.ls.get('texte')) : null, regel = g.alt ? alt : M.texte;
    if (!lokal && !konto) return;
    konto = konto && lokal ? regel(konto, lokal) : JSON.parse(JSON.stringify(konto || lokal));
    g.ls.set('texte', JSON.stringify(konto));
  };
  const namen = ['neu', 'neu', 'oeffne', 'oeffne', 'oeffne', 'tippe', 'tippe', 'tippe', 'tippe', 'tippe', 'tippe', 'ruhe', 'weiter', 'setze', 'ende', 'ende', 'waehle', 'waehle', 'loesche', 'absturz', 'voll', 'geist', 'kopie', 'laden'];
  const OHNE = ['neu', 'oeffne', 'loesche', 'absturz', 'voll', 'geist', 'kopie', 'laden'], MIT = ['tippe', 'ruhe', 'weiter', 'setze', 'ende', 'waehle', 'loesche', 'absturz', 'voll'];
  const schritte = (o && o.schritte) || 40, staende = [];
  for (let i = 0; i < schritte; i++) {
    welt += R.pick([5, 500, 30000, 600000]);
    if (R.n(o && o.selten ? 5 : 3) === 0) { abgleich(R.pick(G)); continue; }
    const [g, n] = R.pick(alleTabs), t = g.tabs[n], was = R.pick(namen.filter((x) => (t.b ? MIT : OHNE).indexOf(x) >= 0));
    if (o && o.zeige) console.log(i, 'G' + g.i + '.' + t.n, was, t.b && t.b.id);
    const vorher = da0(g);
    try {
      tu[was](t);
      const jetztDa = da0(g); vorher.forEach((k) => { if (!jetztDa.has(k)) tot[k] = 1; });
      if (o && o.zeige) console.log('   ', g.ls.get('texteEntwurf') || '', JSON.stringify(((JSON.parse(g.ls.get('texte') || '{}')).d)));
      if (t.b && (was === 'oeffne' || was === 'waehle')) t.zwei = t.b.konflikte().map((f) => marken(t.b.fassungen(f).map((x) => x.text).join(' ')));
      if (was === 'neu' || was === 'ende') t.zwei = null;
    } catch (e) { bad.push(was + ' stürzt ab: ' + (e.stack || e).toString().split('\n').slice(0, 3).join(' ')); break; }
    if (R.n(8) === 0 && g.ls.has('texte')) staende.push(JSON.parse(g.ls.get('texte')));
  }
  // Schluss: alles schließen, Entwürfe übernehmen, zweimal reihum abgleichen
  G.forEach((g) => { g.tabs.forEach((t) => { t.T.voll = false; if (t.b) { t.b.ende(); buche(t); } }); if (g.tabs[0]) g.tabs[0].T.H.mappe(); });
  G.forEach((g) => { if (g.ls.has('texte')) staende.push(JSON.parse(g.ls.get('texte'))); });
  for (let k = 0; k < 2; k++) G.forEach(abgleich);
  const E = M.texte(konto, null);
  Object.keys(da).forEach((m) => {
    const [id, feld] = da[m].split('|'), F = E.d[id] && E.d[id].f && E.d[id].f[feld], lebt = M.texteFassungen(F).some((f) => f.text.indexOf(m) >= 0);
    if (!lebt && !weg[m]) bad.push('verloren: ' + m + ' in ' + da[m]);
    if (lebt && !weg[m] && !M.texteVarianten(F).some((f) => f.text.indexOf(m) >= 0)) bad.push('nicht zu sehen: ' + m);
  });
  fass(E).forEach((k) => { if (tot[k]) bad.push('ersetzt oder gelöscht und trotzdem wieder da: ' + k); });
  G.forEach((g) => { if (konto && JSON.stringify(M.texte(JSON.parse(g.ls.get('texte')), null)) !== JSON.stringify(E)) bad.push('Geräte nicht gleich'); });
  return { bad, staende, E, marken: Object.keys(da).length, ersetzt: Object.keys(weg).length, G };
}

/** Kaputtes hineinmischen: falsche Typen an beliebiger Stelle */
function verdirb(R, st) {
  const c = JSON.parse(JSON.stringify(st)), orte = [];
  (function geh(o, tiefe) { if (o && typeof o === 'object') Object.keys(o).forEach((k) => { orte.push([o, k]); if (tiefe < 7) geh(o[k], tiefe + 1); }); })(c, 0);
  for (let i = 0; i < 3 && orte.length; i++) { const [o, k] = R.pick(orte); o[k] = R.pick([null, 5, -1, 'x', [], {}, true, 1.5e15, '1800000000000|a.0', { a: 1 }]); }
  if (R.n(3) === 0 && c.d && typeof c.d === 'object') c.d[R.pick(['x', '__proto__', 'constructor', 't123456'])] = R.pick([null, 3, { f: { 't.0': { d: { quatsch: 'x', '1800000000000|a.0': 7 } } } }]);
  return c;
}
/** Rechenregeln des Zusammenführens an echten und kaputten Ständen */
function gesetze(X, staende, seed, bad) {
  const { M } = X, R = zufall(seed), J = JSON.stringify, alt = (a, b) => M.value('eine-alte-app-kennt-texte-nicht', a, b);
  const nimm = () => { const s = staende.length ? R.pick(staende) : null; return R.n(4) === 0 ? verdirb(R, s || { v: 1, d: {} }) : s; };
  const a = nimm(), b = nimm(), c = nimm(), T = M.texte;
  if (J(T(a, b)) !== J(T(b, a))) bad.push('nicht vertauschbar');
  if (J(T(T(a, b), c)) !== J(T(a, T(b, c)))) bad.push('Reihenfolge nicht egal');
  if (J(T(T(a, b), b)) !== J(T(a, b)) || J(T(T(a, null), null)) !== J(T(a, null))) bad.push('nicht wiederholbar');
  const p = T(a, null), q = T(b, null);
  if (J(T(alt(p, q), null)) !== J(T(p, q))) bad.push('alte App-Fassung dazwischen ändert das Ergebnis');
  if (!M.covers({ texte: T(p, q) }, { texte: p })) bad.push('covers lehnt ein richtiges Ergebnis ab');
}
/** n Abläufe. → { bad, zahlen } */
function pruefe(X, n, seed0, o) {
  const bad = [], z = { ablaeufe: 0, marken: 0, ersetzt: 0, gesetze: 0, konflikte: 0 };
  for (let i = 0; i < n && bad.length < 12; i++) {
    const r = ablauf(X, seed0 + i, o);
    r.bad.slice(0, 3).forEach((b) => bad.push('Ablauf ' + (seed0 + i) + ': ' + b));
    const g = []; for (let k = 0; k < 3; k++) { gesetze(X, r.staende, (seed0 + i) * 7 + k, g); z.gesetze++; }
    g.slice(0, 2).forEach((b) => bad.push('Stände aus Ablauf ' + (seed0 + i) + ': ' + b));
    z.ablaeufe++; z.marken += r.marken; z.ersetzt += r.ersetzt;
    Object.values(r.E.d).forEach((t) => Object.values(t.f || {}).forEach((f) => { if (X.M.texteVarianten(f).length > 1) z.konflikte++; }));
  }
  return { bad, z };
}
module.exports = { lade, ablauf, gesetze, pruefe, zufall, marken, DATEIEN };
