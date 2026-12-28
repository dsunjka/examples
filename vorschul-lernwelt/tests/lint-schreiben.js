/* Prüfung der „Schreib-Schmiede“ ohne Browser:  node tests/lint-schreiben.js [--ganz | --gegenprobe]
   Baut ALLE Aufgaben aller Stufen und prüft Wiederaufbau, Lösung, Zeichenzahl, Steigerung, Texte, Tippfehler, Schreibweisen vom Gerät und die
   Bausteinform (tests/lib/schreib-props.js). Der UNABHÄNGIGE Satzprüfer (tests/lib/schreib-regeln.js: eigene Satzanalyse, eigene Beugung) muss jede
   richtige Fassung annehmen und falsche Verbstellung, Kommas und Redezeichen finden. Von Hand geschriebene Kinderantworten (schreib-faelle.json):
   Keine richtige Antwort gilt als falsch, höchstens 15 % der richtigen sind „nicht sicher“. Rückgang 0 bei Erfolg, 1 bei Fehlern.
   --ganz        Satzprüfer an allen richtigen Fassungen statt an bis zu 40 je Satz
   --gegenprobe  baut Fehler in Kern, Aufgaben und Daten ein; jeder muss auffallen */
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const ROOT = path.resolve(__dirname, '..');
const props = require('./lib/schreib-props');
const DATEIEN = ['verben-daten', 'schreib-daten', 'schreib-kern', 'schreib-tasks'].map((f) => `js/games/klasse4/${f}.js`);
const quelle = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');

/** tausch: [Datei, alt, neu] für die Gegenprobe */
function load(tausch) {
  const util = {
    pick: (a) => a[Math.floor(Math.random() * a.length)],
    chance: (p) => Math.random() < p,
    shuffle: (a) => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; },
    clamp: (v, lo, hi) => Math.max(lo, Math.min(hi, v)),
  };
  const win = { LT: { util, k4: { MAX_LEVEL: 8, START_CAP: {} } } };
  const ctx = vm.createContext({ window: win, console });
  DATEIEN.forEach((f) => {
    let s = quelle(f);
    if (tausch && f.endsWith(tausch[0] + '.js')) { if (!s.includes(tausch[1])) throw new Error('Gegenprobe findet die Stelle nicht: ' + tausch[1]); s = s.replace(tausch[1], () => tausch[2]); }
    vm.runInContext(s, ctx, { filename: f });
  });
  return win.LT.k4.schreib;
}
const kinder = () => JSON.parse(quelle('tests/lib/schreib-faelle.json'));

/** Was in js/ nicht vorkommen darf */
function lintQuelle() {
  const bad = [];
  DATEIEN.slice(1).forEach((f) => {
    const s = quelle(f);
    [[/\(\?<[=!]/, 'Lookbehind (Safari)'], [/\b(fetch|XMLHttpRequest|sendBeacon|WebSocket|localStorage)\b/, 'Netz oder Speicher'], [/console\./, 'console'], [/\b(TODO|FIXME)\b/, 'offene Stelle'], [/\.(at|findLast|replaceAll|toSorted)\(/, 'zu neue Methode']].forEach(([re, was]) => { if (re.test(s)) bad.push(`${f}: ${was}`); });
  });
  return bad;
}
function lintKopf(S) {
  const bad = [];
  if (S.SKILLS.length !== 6 || S.ids.join() !== S.SKILLS.map((x) => x.id).join()) bad.push('SKILLS: ' + S.ids);
  S.SKILLS.forEach((x) => { if (!x.id || !x.title || !x.icon) bad.push('Fertigkeit unvollständig: ' + JSON.stringify(x)); });
  if (new Set(S.SKILLS.map((x) => x.icon)).size !== 6) bad.push('Symbole doppelt');
  return bad;
}
function pruefe(S, o) {
  o = o || {};
  const col = props.collect(S, o), res = props.analyse(col, { ganz: !o.ids });
  if (o.faelle !== false) {
    let F = kinder();
    if (o.ids) F = Object.fromEntries(o.ids.map((id) => [id, Object.fromEntries((o.stufen || Object.keys(F[id])).map((lv) => [lv, F[id][lv]]))]));
    res.kinder = props.faelle(S, F);
    res.bad.push(...res.kinder.bad.map((b) => 'Kinderantwort ' + b));
  }
  res.zahl = col.zahl;
  return res;
}

/* Eingebaute Fehler: [was, Datei, alt, neu, Fertigkeit, Stufe] */
const GEGEN = [
  ['weil mit Verb vorn gilt als richtig', 'schreib-tasks', "fehl.forEach((f) => { m.fehler(komma(h).concat(konj, f), 'verbende', konj);", 'fehl.forEach((f) => { m.ok(komma(h).concat(konj, f));', 'swverb', 3],
  ['fehlendes Komma gilt als richtig', 'schreib-tasks', "if (als !== 'auftrag') m.fehler(h.concat(konj, n), als === 'sinn' ? 'sinn' : 'komma', als === 'sinn' ? o.text : konj);", 'm.ok(h.concat(konj, n));', 'swverb', 4],
  ['nach dem Nebensatz ohne Umstellung gilt als richtig', 'schreib-tasks', "m.fehler([konj].concat(komma(n), v), 'verbkomma');", 'm.ok([konj].concat(komma(n), v));', 'swverb', 5],
  ['denn mit Verb am Ende gilt als richtig', 'schreib-tasks', "m.fehler(komma(h).concat(konj, x), 'verbnormal', konj);", 'm.ok(komma(h).concat(konj, x));', 'swverb', 2],
  ['zwei Satzteile vor dem Verb gelten als richtig', 'schreib-tasks', "S1.forEach((l) => { m.fehler([a].concat(l), 'verbzwei');", 'S1.forEach((l) => { m.ok([a].concat(l));', 'swanfang', 4],
  ['Aufzählung ohne Komma gilt als richtig', 'schreib-tasks', "m.fehler(satz(v, `${g[a]} ${g[b]} und ${g[c]}`, n), 'kommaliste');", 'm.ok(satz(v, `${g[a]} ${g[b]} und ${g[c]}`, n));', 'swkurz', 4],
  ['Komma vor „und“ gilt als richtig', 'schreib-tasks', "m.fehler(satz(v, `${g[a]}, ${g[b]}, und ${g[c]}`, n), 'kommazuviel', 'und');", 'm.ok(satz(v, `${g[a]}, ${g[b]}, und ${g[c]}`, n));', 'swkurz', 4],
  ['falsche Verbform gilt als richtig', 'schreib-tasks', "if (z !== 'pf') fehlformen(inf, c.sub.p, z).forEach((f) => { st(x, z, { formen: [f] }).forEach((l) => m.fehler(l, 'form', formFehler(f.v, c.sub.n, z, inf)));", "if (z !== 'pf') fehlformen(inf, c.sub.p, z).forEach((f) => { st(x, z, { formen: [f] }).forEach((l) => m.ok(l));", 'swwort', 6],
  ['Anführungszeichen egal', 'schreib-kern', ".replace(/[‚‘’´`′]/g, \"'\");", ".replace(/[‚‘’´`′]/g, \"'\").replace(/\"/g, '');", 'swrede', 3],
  ['richtige Reihenfolge wird als falsch gewertet', 'schreib-kern', "if (A.has(n)) return { r: 'ok', n, v: A.get(n) };", '', 'swkurz', 3],
  ['Tippfehler gilt als falsch', 'schreib-kern', "if (m) return { r: 'versehen', art: 'wort', wort: m.wort, i: m.i, n: m.n, v: A.get(m.n) };", "if (m) return { r: 'falsch', n: m.n, v: { regel: 'satz' } };", 'swstich', 2],
  ['Verwechslung gilt als Tippfehler', 'schreib-kern', 'if (S.lexikon().has(t)) return false;', '', 'swstich', 4],
  ['falsche Beugung in den Daten', 'schreib-daten', 'anhalten hält hielt', 'anhalten haltet hielt', 'swverb', 7],
  ['Tipp verrät die Lösung', 'schreib-tasks', 'out.m = mass(', "out.tip += ' ' + out.voll; out.m = mass(", 'swwort', 2],
  ['Füllwort hinter dem falsch gestellten Verb macht den Satz richtig', 'schreib-tasks', 'verben.has(x.toLowerCase()))) return !neben;', 'verben.has(x.toLowerCase()))) return true;', 'swverb', 3],
  ['„seinen“ gilt in der Rede wie „meinen“', 'schreib-tasks', "t.skill === 'swrede' ? [] : [/", 'false ? [] : [/', 'swrede', 6],
  ['Umgestellter Satz gilt ohne Prüfung', 'schreib-tasks', "if (r.r !== 'unklar') return r;", "if (r.r !== 'unklar') return r;\n    if (/^[A-ZÄÖÜ].* .*[.]$/.test(eingabe)) return Object.assign({}, r, { r: 'ok' });", 'swanfang', 5],
  ['„den Elefant“', 'schreib-tasks', ".replace('Elefant', 'Elefanten')}.", '}.', 'swstich', 6],
  ['Kürzen: Satzteil muss angeblich bleiben', 'schreib-daten', "'der Gärtner | zersägen |", "'der Gärtner | mähen |", 'swkurz', 2],
  ['anderer Begleiter gilt ungeprüft als falscher Fall', 'schreib-tasks', "if (gut(l.join(' '))) return falsch(/^einen", "if (l) return falsch(/^einen", 'swstich', 2],
  ['Zeichengrenze zu hoch', 'schreib-tasks', '.laenge <= grenze(skill, lv))', '.laenge <= 999)', 'swverb', 3],
];

if (require.main === module) {
  const args = process.argv.slice(2);
  if (args.includes('--gegenprobe')) {
    let still = 0;
    // ohne eingebauten Fehler müssen dieselben Stufen sauber sein, sonst beweist die Gegenprobe nichts
    const S0 = load();
    Array.from(new Set(GEGEN.map((g) => g[4] + ' ' + g[5]))).forEach((x) => { const [id, lv] = x.split(' '), b = pruefe(S0, { ids: [id], stufen: [Number(lv)], jede: 1 }).bad; if (b.length) { still++; console.log(`  ✗ ${x} ist schon ohne eingebauten Fehler rot: ${b[0].slice(0, 170)}`); } });
    GEGEN.forEach(([was, f, alt, neu, id, lv]) => {
      let bad;
      try { bad = pruefe(load([f, alt, neu]), { ids: [id], stufen: [lv], jede: 1 }).bad; } catch (e) { bad = /Gegenprobe/.test(e.message) ? null : ['Abbruch: ' + e.message]; if (!bad) console.log('  ' + e.message); }
      if (!bad || !bad.length) { still++; console.log(`  ✗ ${was}: nicht bemerkt`); } else console.log(`  ✓ ${was}: ${bad.length} Meldungen, z. B. ${bad[0].slice(0, 170)}`);
    });
    if (still) { console.log(`\n${still} eingebaute Fehler nicht bemerkt.`); process.exit(1); }
    console.log(`\nAlle ${GEGEN.length} eingebauten Fehler bemerkt.`);
    return;
  }
  const S = load();
  const res = pruefe(S, { a: args.includes('--ganz') ? Infinity : 40, jede: args.includes('--ganz') ? 1 : 4 });
  res.bad.push(...lintQuelle(), ...lintKopf(S));
  console.log('Fertigkeit  Stufe  verschieden  Maß   Schreibmenge  Zeichen (Mittel)  Arten');
  res.rows.forEach(([id, lv, n, m, e, z, k]) => console.log(`${id.padEnd(11)} ${String(lv).padStart(5)} ${String(n).padStart(12)} ${String(m).padStart(5)} ${String(e).padStart(13)} ${String(z).padStart(17)}  ${k}`));
  res.mono.forEach((m) => console.log(`${m.id}: Spearman ${m.rho} (Schreibmenge allein ${m.eigen}), größter Rückgang ${m.drop}, Spanne ${m.span}`));
  const z = res.zahl;
  console.log(`Fassungen: ${z.A} richtig, ${z.F} falsch mit Regel, ${z.U} „anderer Auftrag“; Satzprüfer: ${res.geprueft} richtige gelesen, falsche Verbformen ${res.form[0] - res.form[1]} von ${res.form[0]} gefunden`);
  console.log(`Tippfehler: ${z.tippHilfe} von ${z.tipp} als Versehen erkannt, ${z.tippForm} zugleich falsche Verbform; Verwechslungen: ${z.paare}, falsche Fassungen leicht verändert: ${z.wackel}`);
  Object.keys(res.kinder.zahl).forEach((id) => { const k = res.kinder.zahl[id]; console.log(`Kinderantworten ${id}: ${k.alle}, davon richtig ${k.richtig}, nicht sicher ${k.unklar} (${Math.round((100 * k.unklar) / k.richtig)} %)`); });
  if (res.bad.length) { console.log(`\n${res.bad.length} Fehler:`); res.bad.slice(0, 40).forEach((b) => console.log('  ✗ ' + b)); process.exit(1); }
  console.log('\nIn Ordnung.');
}
module.exports = { load, kinder, pruefe, GEGEN };
