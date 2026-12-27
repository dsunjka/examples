/* Prüfung der „Lese-Expedition“ ohne Browser:  node tests/lint-expedition.js [Runden je Thema und Stufe, Standard 20] [--stat]
   Lädt Texte, Themen, Verbindungsfragen und Logik in einer Node-vm und prüft mit dem UNABHÄNGIGEN Prüfer tests/lib/expedition-regeln.js:
   neue Texte (Regeln des Lese-Labors, Wortliste lese-woerter.json + expedition-woerter.json, Faktenblatt im README), jede Aufgabe daraus (lese-regeln.js checkTask),
   Verbindungsfragen (in beiden Texten gedeckt), Themen, zusammengestellte Expeditionen je Stufe (Länge 6 bis 18 Minuten, Vorrat je Stufe). */
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const ROOT = path.resolve(__dirname, '..');
const P = require('./lib/lese-regeln');
const R = require('./lib/expedition-regeln');

function load() {
  const util = {
    pick: (a) => a[Math.floor(Math.random() * a.length)],
    chance: (p) => Math.random() < p,
    shuffle: (a) => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; },
    clamp: (v, lo, hi) => Math.max(lo, Math.min(hi, v)),
  };
  const progress = { profile: { k4: { v: 1, skills: {} } }, save() {} };
  const win = { LT: { util, progress, k4: { MAX_LEVEL: 8 } } };
  const ctx = vm.createContext({ window: win, console });
  ['lese-texte', 'lese-expedition-daten', 'lese-tasks', 'lese-expedition-tasks'].forEach((f) => {
    const p = 'js/games/klasse4/' + f + '.js';
    vm.runInContext(fs.readFileSync(path.join(ROOT, p), 'utf8'), ctx, { filename: p });
  });
  return { G: win.LT.k4.lese, LD: win.LT.k4.ld, X: win.LT.k4.expedition, LT: win.LT };
}
const loadKnown = () => (P.loadKnown() || []).concat(JSON.parse(fs.readFileSync(path.join(__dirname, 'lib/expedition-woerter.json'), 'utf8')));

function pruefe(N = 20) {
  const { G, LD, X } = load();
  const known = loadKnown();
  const bad = [], zeilen = [];
  G.dataErrors.forEach((m) => bad.push('Daten: ' + m));
  R.checkTexte(LD, known).forEach((m) => bad.push('Text: ' + m));
  R.checkLinks(LD, known).forEach((m) => bad.push('Verbindung: ' + m));
  R.checkThemen(LD, known).forEach((m) => bad.push(m));
  const readme = fs.readFileSync(path.join(ROOT, 'README.md'), 'utf8');
  LD.EXP.filter((t) => t.fakt).forEach((t) => { if (readme.indexOf('| ' + t.fakt + ' |') < 0) bad.push(`${t.id}: Faktenblatt ${t.fakt} fehlt im README`); });
  // jede Frage zu den neuen Texten als fertige Aufgabe
  const EXPLD = { TEXTS: LD.EXP, SORTEN: LD.SORTEN };
  G.expItems.forEach((it) => {
    const t = G.make(it);
    G.lint(t).concat(G.verify(t), P.checkTask(t, EXPLD)).forEach((m) => bad.push(`${it.t}#${it.q}: ${m}`));
    if (JSON.stringify(G.build(t.skill, t.k, t.p)) !== JSON.stringify(t)) bad.push(`${it.t}#${it.q}: Wiederaufbau ergibt eine andere Aufgabe`);
  });
  const auswahl = LD.EXP.reduce((a, t) => a.concat(t.q.filter((q) => Array.isArray(q.o) && q.s !== 'folge').map((q) => q.o.map(P.readOpt))), []);
  const lang = auswahl.filter((o) => { const r = o.find((x) => x.right).text.length; return o.every((x) => x.right || x.text.length < r); }).length;
  if (lang / auswahl.length > 0.45) bad.push(`neue Texte: die richtige Antwort ist in ${lang} von ${auswahl.length} Fragen die längste`);
  // Verbindungsfragen als Aufgabe
  LD.LINKS.forEach((l) => {
    const t = X.linkFrage([l.id, 5]);
    if (t.opts.length !== 4 || t.opts.filter((o) => o === t.a).length !== 1) bad.push(l.id + ': Antworten der Aufgabe');
    if (Object.values(t.ev).some((e) => !e.length || e.some((i) => i < 0))) bad.push(l.id + ': Belegstelle der Aufgabe');
  });
  // Expeditionen je Stufe
  for (let lv = 1; lv <= X.LEVELS; lv++) {
    const s = X.STUFEN[lv], minuten = [], themen = [], woerter = [];
    LD.THEMEN.forEach((th) => {
      const g = X.gruppen(th, lv, () => true);
      if (!g.length) return;
      themen.push(th.id + ':' + g.length);
      for (let i = 0; i < Math.max(N, g.length); i++) {
        const e = X.baue({ thema: th.id, ids: g[i % g.length] }, lv);
        const r = R.checkRunde(e, s, LD);
        r.bad.forEach((m) => bad.push(`Stufe ${lv}, ${th.id} (${e.ids.join(', ')}): ${m}`));
        if (!X.gueltig(JSON.parse(JSON.stringify(e)))) bad.push(`Stufe ${lv}: Zwischenstand ungültig`);
        e.ids.forEach((id) => e.q[id].forEach((q, j) => e.q[id].slice(0, j).forEach((p) => { if (G.reveals(G.item(id, p[0]), G.item(id, q[0])) && !G.reveals(G.item(id, q[0]), G.item(id, p[0]))) bad.push(`Stufe ${lv}: ${id}#${p[0]} verrät ${id}#${q[0]}`); })));
        minuten.push(r.min); woerter.push(X.woerter(e.ids));
      }
    });
    if (themen.length < 5) bad.push(`Stufe ${lv}: nur ${themen.length} Themen (${themen.join(' ')})`);
    // Wie viele Expeditionen hintereinander, ohne einen Text zu wiederholen? (schlechtester von 30 Verläufen)
    let folge = 99;
    for (let k = 0; k < 30; k++) {
      const weg = new Set();
      let n = 0;
      for (;;) {
        const l = LD.THEMEN.map((t) => ({ t, g: X.gruppen(t, lv, (id) => !weg.has(id)) })).filter((x) => x.g.length);
        if (!l.length) break;
        const w = l[Math.floor(Math.random() * l.length)];
        w.g[Math.floor(Math.random() * w.g.length)].forEach((id) => weg.add(id));
        n++;
      }
      folge = Math.min(folge, n);
    }
    if (folge < 3) bad.push(`Stufe ${lv}: im schlechtesten Fall nur ${folge} Expeditionen ohne Wiederholung`);
    const mi = (a) => a.reduce((x, y) => x + y, 0) / a.length;
    zeilen.push([lv, s.n, `${Math.min(...woerter)}–${Math.max(...woerter)}`, s.fragen + '+' + s.links, `${Math.min(...minuten).toFixed(1)}–${Math.max(...minuten).toFixed(1)} (Ø ${mi(minuten).toFixed(1)})`, folge, themen.join(' ')]);
  }
  return { bad, zeilen, texte: LD.EXP.length, fragen: G.expItems.length, links: LD.LINKS.length, themen: LD.THEMEN.length };
}
if (require.main === module) {
  const r = pruefe(Number(process.argv.slice(2).find((a) => /^\d+$/.test(a)) || 20));
  console.log('Stufe  Texte  Wörter  Fragen  Minuten  ohne Wiederholung  Themen (mögliche Textgruppen)');
  r.zeilen.forEach((z) => console.log(z.join('  |  ')));
  console.log(`${r.texte} neue Texte, ${r.fragen} Fragen dazu, ${r.themen} Themen, ${r.links} Verbindungsfragen`);
  if (r.bad.length) { console.log(`\n${r.bad.length} Fehler:`); r.bad.slice(0, 200).forEach((b) => console.log('  ✗ ' + b)); process.exit(1); }
  console.log('\nIn Ordnung.');
}
module.exports = { load, loadKnown, pruefe };
