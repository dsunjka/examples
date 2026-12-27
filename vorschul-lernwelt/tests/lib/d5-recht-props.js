/* Eigenschaftsprüfung der Station „Rechtschreib-Detektiv 5“ (js/games/gym/d5-recht-*.js). Läuft ganz in Node: Stationsrahmen, Daten und
   Erzeuger werden in eine eigene Umgebung geladen (keine Oberfläche). Benutzt von tests/lint-d5-recht.js und tests/suites/d5-recht.js.
   Unabhängig vom Code der Station sind hier: der Leser der Daten (Lesen der Marken), die Wortliste (d5-recht-woerter.json: von einem
   Wörterbuch und von Hand bestätigte richtige Wörter und bestätigte Nichtwörter), die Einordnung der Fehlerart aus dem Unterschied der
   Schreibungen, die Trennstellen (zweite Quelle) und das Durchprobieren aller Antwortmöglichkeiten (genau eine ist richtig).
   Je Fertigkeit und Stufe n Aufgaben. Ob ein Satz schön klingt oder ein Fachbegriff glücklich ist, prüft das nicht (von Hand gelesen). */
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.resolve(__dirname, '..', '..');
const LISTE = path.join(__dirname, 'd5-recht-woerter.json');
const FILES = ['js/games/klasse4/fehler-daten.js', 'js/games/gym/_zahl.js', 'js/games/gym/_eingabe.js', 'js/games/gym/_typen.js', 'js/games/gym/_rahmen.js',
  'js/games/gym/d5-recht-daten.js', 'js/games/gym/d5-recht-texte.js', 'js/games/gym/d5-recht-tasks.js', 'js/games/gym/d5-recht.js'];
const STATION = 'd5-recht';

/** Station in Node laden → { G, D, FD, errors } */
function load() {
  const errors = [];
  const window = {};
  window.LT = {
    util: { el: () => null, rand: (n) => Math.floor(Math.random() * n), clamp: (x, a, b) => Math.min(b, Math.max(a, x)) },
    k4: { MAX_LEVEL: 8, FIXED_START: {}, skillInfo: () => null, registerSkills: () => {} },
    registerGame: () => {},
  };
  const ctx = vm.createContext({ window, console: { log: () => {}, warn: (...a) => errors.push(a.join(' ')), error: (...a) => errors.push(a.map(String).join(' ')) } });
  FILES.forEach((f) => vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), ctx, { filename: f }));
  return { G: window.LT.gym, D: window.LT.gym.d5recht, FD: window.LT.k4.fd, errors };
}

/* ---------------- eigener Leser der Daten ---------------- */
const zeilen = (s) => s.split('\n').map((x) => x.trim()).filter(Boolean);
const gross = (w) => /^[A-ZÄÖÜ]/.test(w);
const WORT = '[A-Za-zÄÖÜäöüß-]+';
/** ausgezeichneter Text → { text, worte: [{ w, art: { Kennung: { falsch, beleg } } }] } */
function lese(src) {
  const worte = [];
  const text = src.replace(new RegExp(`(${WORT})(?:\\{([^}]*)\\})?`, 'g'), (m, w, marken) => {
    const art = {};
    (marken || '').split('|').filter(Boolean).forEach((x) => { const [vorn, beleg] = x.split('~'), [k, f] = vorn.split(':'); art[f === undefined && k === 'k' ? 'klein' : k] = { falsch: f ? f.split(',') : [], beleg: beleg || '' }; });
    worte.push({ w, art });
    return w;
  });
  return { text, worte };
}
/** Einordnung aus dem Unterschied der beiden Schreibungen (bewusst anders gebaut als D.diagnose) */
function fehlerart(r, f) {
  if (r.toLowerCase() === f.toLowerCase()) return 'gross';
  const a = r.toLowerCase(), b = f.toLowerCase();
  let i = 0, j = 0;
  while (a[i] === b[i] && i < a.length) i++;
  while (a[a.length - 1 - j] === b[b.length - 1 - j] && j < Math.min(a.length, b.length) - i) j++;
  const x = a.slice(i, a.length - j), y = b.slice(i, b.length - j), vor = a[i - 1] || '', beide = x + y;
  const nur = (re) => re.test(x) && re.test(y);
  if (/^[sß]*$/.test(beide)) return 'slaute';
  if (/^[aeiouäöüh]*$/.test(beide)) {
    if ((x === 'ä' && y === 'e') || (x === 'äu' && y === 'eu')) return 'strategie';
    return 'dehnung';
  }
  const nach = a[a.length - j] || '';
  if ((nach === 'z' && /^[tz]{1,2}$/.test(beide)) || (nach === 'k' && /^[ck]{1,2}$/.test(beide)) || (beide.length === 1 && (beide === vor || beide === nach))) return 'schaerfung';
  if (nur(/^(b|p|d|t|dt|g|k|ch|)$/)) return 'strategie';
  if (/^[bcdfghjklmnpqrtvwxz]*$/.test(beide)) return 'schaerfung';
  return '?';
}
const VON = { ie: 'dehnung', h: 'dehnung', aa: 'dehnung', l: 'dehnung', dk: 'schaerfung', ck: 'schaerfung', tz: 'schaerfung', z: 'schaerfung', k: 'schaerfung', ss: 'slaute', sz: 'slaute', s: 'slaute', ae: 'strategie', aeu: 'strategie', bdg: 'strategie' };
const DIAG = { dehnung: ['dehnung'], schaerfung: ['schaerfung'], slaute: ['s'], strategie: ['ae', 'bdg'], gross: ['gross'], klang: ['klang'] };
const FAMILIE = { 'd5-recht-dehnung': 'dehnung', 'd5-recht-schaerfung': 'schaerfung', 'd5-recht-slaute': 'slaute', 'd5-recht-gross': 'gross', 'd5-recht-klang': 'klang' };

/** Alle Wörter der Daten: { richtig: Set, falsch: Map(falsch → [richtig, Kennung]) }. Falsch sind nur Schreibungen, die es nirgends geben darf. */
function sammle(D, FD) {
  const richtig = new Set(), falsch = new Map();
  const satz = (src) => { const x = lese(src); x.worte.forEach((y) => { richtig.add(y.w); Object.entries(y.art).forEach(([k, m]) => { m.falsch.forEach((f) => falsch.set(f, [y.w, k])); if (m.beleg) richtig.add(m.beleg); }); }); };
  const wortzeile = (w) => { richtig.add(w.w); w.wrongWords.forEach((f) => falsch.set(f, [w.w, w.g])); if (w.beleg && !w.beleg.includes('-')) w.beleg.split(' ').forEach((b) => richtig.add(b)); };
  let g = '';
  const eigene = new Set();
  zeilen(D.WOERTER).forEach((l) => { if (l[0] === '@') { g = l.slice(1); return; } const w = FD.parseLine(l, g); eigene.add(w.w); wortzeile(w); });
  // Klasse-4-Wörter: nur Falschschreibungen, die zur Regel der Gruppe passen (nicht a statt ä, nicht ts statt z)
  FD.all.filter((w) => w.t >= 3 && VON[w.g] && !eigene.has(w.w)).forEach((w) => {
    const f = w.wrongWords.filter((x) => (/^ae/.test(w.g) ? /e/i.test(x.charAt(w.pre.length)) : w.g === 'z' ? x.slice(w.pre.length, w.pre.length + 2) === 'tz' : true));
    if (f.length) wortzeile(Object.assign({}, w, { wrongWords: f }));
  });
  Object.values(D.SAETZE).forEach((s) => zeilen(s).forEach(satz));
  zeilen(D.TEXTE).forEach((l) => { const i = l.indexOf(' | '); lese(l.slice(0, i)).worte.forEach((y) => richtig.add(y.w)); satz(l.slice(i + 3)); });
  zeilen(D.PAARE).forEach((l) => l.split(' || ').forEach((h) => h.split(' | ').forEach((x) => lese(x.replace('*', '')).worte.forEach((y) => richtig.add(y.w)))));
  zeilen(D.GROSSKLEIN).forEach((l) => l.split(/ \| |, /).forEach((w) => richtig.add(w)));
  zeilen(D.SILBEN).filter((l) => l[0] !== '@').forEach((l) => l.split(/\s+/).forEach((w) => richtig.add(w.replace(/-/g, ''))));
  return { richtig, falsch };
}

/* ---------------- Datenprüfung ---------------- */
// Doppelkonsonant nach unbetontem Vokal: Die Regel „kurzer betonter Vokal“ erklärt diese Wörter nicht, sie sind Merkwörter
const UNBETONT = /^(Ballett|Ballon|Porzellan|Grammatik|Kolleg|Appetit|Korrekt|Terrasse|Allee|Luftballon|Karriere|Kommission|Millionen?$|[A-ZÄÖÜ][a-zäöüß]*innen$)/;
/** Fremdwörter mit betonter Endung: Der Vokal davor ist unbetont und kurz (Student, Piraten), die Regel „langer Vokal“ gilt dort nicht */
const FREMDENDUNG = /(ent|enten|aten?|ant|anten|isten?|ion|ionen|tät|ell|ett|eur|ie|ier|iert|ieren|and|enz|ur|ör)$/i;
const vorBetonung = (r, f) => { const m = FREMDENDUNG.exec(r); let i = 0; while (r[i] === f[i]) i++; return !!m && /[aeiouäöü]/i.test(r.slice(0, m.index)) && i <= m.index; };
/** Wörter, die nur so aussehen, als wären sie verwandt */
const NICHT_VERWANDT = { Dienstag: /Dienst\b/ };
/** Beweiswörter müssen beweisen: hinter b, d, g steht ein Vokal (oder l, r und Vokal), zu ä und äu gehört ein Wort mit a und au */
function belege(D, bad) {
  const pruef = (c, r, f, b, wo) => {
    const x = r.toLowerCase(), y = f.toLowerCase(), z = b.replace(/-/g, '').toLowerCase();
    let i = 0;
    while (x[i] === y[i]) i++;
    if (c === 'bdg') {
      if (!z) bad.push(`Beweiswort fehlt: ${r} (${wo})`);
      else if (!new RegExp(x[i] + '[lr]?[aeiouäöü]').test(z.slice(1))) bad.push(`Beweiswort hilft nicht: ${r}/${b} (${wo})`);
    }
    if (c === 'ae' && !/a/.test(z)) bad.push(`kein verwandtes Wort mit a: ${r}/${b} (${wo})`);
    if (c === 'aeu' && !/au/.test(z)) bad.push(`kein verwandtes Wort mit au: ${r}/${b} (${wo})`);
    if (c === 's' && z && z !== x && !/s[aeiouäöü]/.test(z.slice(1))) bad.push(`im Beweiswort summt kein s: ${r}/${b} (${wo})`);
    if (c === 'l' && vorBetonung(r, f)) bad.push(`Vokal ist unbetont, also nicht lang: ${r}/${f} (${wo})`);
    if (NICHT_VERWANDT[r] && NICHT_VERWANDT[r].test(b)) bad.push(`nicht verwandt: ${r}/${b} (${wo})`);
    if (c === 'dk' && UNBETONT.test(r)) bad.push(`Doppelkonsonant nach unbetontem Vokal: ${r} (${wo})`);
  };
  D.woerter.forEach((w) => { if (w.g === 'bdg' && w.wrongWords.every((f) => /dt$/.test(f))) bad.push('nur „dt“ als Alternative: ' + w.w); pruef(w.g, w.w, w.wrongWords[0], w.beleg || '', 'Wort'); });
  const toks = (list, wo) => list.forEach((t) => t.marks.forEach((m) => { if (VON[m.c]) pruef(m.c, t.r, m.f[0], m.b || '', wo); }));
  Object.values(D.saetze).forEach((l) => l.forEach((e) => toks(e.toks, e.text)));
  D.texte.forEach((t) => toks(t.toks, t.titel));
}
/** Regelsätze der Lösung: „getrennt“ nur beim Wort selbst, ie-Beleg mit ie, Bausteine nur echte Vor- und Nachsilben */
function regelText(sol) {
  const bad = [];
  const fam = /(Oma|Opa|Papa|Mama): Eigenname/.exec(sol);
  if (fam) bad.push('Nomen als Eigenname erklärt: ' + fam[1]);
  for (const m of sol.matchAll(/([A-Za-zÄÖÜäöüß]+): [^:]*?\(getrennt: ([^)]*)\)/g)) if (m[2].replace(/-/g, '') !== m[1]) bad.push(`„getrennt“ bei fremdem Wort: ${m[0]}`);
  for (const m of sol.matchAll(/schreibt man hier ie \([^)]*: ([^)]*)\)/g)) if (!/ie/i.test(m[1])) bad.push('ie-Beleg ohne ie: ' + m[0]);
  for (const m of sol.matchAll(/([A-Za-zÄÖÜäöüß]+): h wie im verwandten Wort \(([^)]*)\)/g)) if (!/[aeiouäöü]h/i.test(m[2]) || m[2] === m[1]) bad.push('h-Beleg ohne h: ' + m[0]);
  const wort = (/^([A-Za-zÄÖÜäöüß]+(?:-[A-Za-zÄÖÜäöüß]+)+):/.exec(sol) || [])[1];
  if (wort) {
    const w = wort.replace(/-/g, '').toLowerCase();
    for (const m of sol.matchAll(/„([a-zäöü]+)“ ist ein eigener Baustein/g)) {
      const nachsilbe = /^(lich|heit|keit|bar)$/.test(m[1]);
      if (nachsilbe ? !w.endsWith(m[1]) : !w.startsWith(m[1]) || (m[1] === 'un' && w.startsWith('unter')) || (!nachsilbe && w.length - m[1].length < 3)) bad.push('kein Baustein: ' + m[0] + ' in ' + wort);
    }
  }
  return bad;
}

function daten({ D, FD }, L, bad) {
  const { richtig, falsch } = sammle(D, FD);
  const gut = new Set(L.richtig), schlecht = new Set(L.falsch);
  richtig.forEach((w) => { if (!gut.has(w)) bad.push('Wort nicht bestätigt (tests/lint-d5-recht.js --woerter): ' + w); });
  falsch.forEach(([r, k], f) => {
    if (!schlecht.has(f)) bad.push(`Falschschreibung nicht als Nichtwort bestätigt: ${f} (${r})`);
    if (gut.has(f)) bad.push(`Falschschreibung kommt anderswo als richtiges Wort vor: ${f} (${r})`);
    const soll = VON[k], ist = fehlerart(r, f);
    if (soll !== ist) bad.push(`Fehlerart ${k} passt nicht zum Unterschied (${ist}): ${r}/${f}`);
    const d = D.diagnose(r, f).code;
    if (soll && !DIAG[soll].includes(d)) bad.push(`Diagnose ${d} statt ${soll}: ${r}/${f}`);
  });
  belege(D, bad);
  // Trennstellen gegen die zweite Quelle; Sperre: Wörter mit zwei erlaubten Trennungen
  zeilen(D.SILBEN).filter((l) => l[0] !== '@').forEach((l) => l.split(/\s+/).forEach((w) => {
    if (L.trennung[w.replace(/-/g, '')] !== w) bad.push('Trennung nicht bestätigt: ' + w);
    if (/-$|^-|--|c-k|c-h(?!en)|s-ch(?!en)|^[aeiouäöü]-/i.test(w)) bad.push('Trennung verdächtig: ' + w);
  }));
  // Sätze: Satzzeichen am Ende, keine Doppelungen, Länge; Marken nur an vorhandenen Wörtern
  const gesehen = new Set();
  const pruefe = (text, wo) => { if (gesehen.has(text)) bad.push(wo + ' doppelt: ' + text); gesehen.add(text); if (!/[.!?]$/.test(text) || !gross(text) || /\s\s|[{}|~*]/.test(text)) bad.push(wo + ' Form: ' + text); };
  Object.entries(D.SAETZE).forEach(([f, s]) => zeilen(s).forEach((src) => {
    const x = lese(src);
    pruefe(x.text, 'Satz');
    if (f !== 'gross' && !x.worte.some((y) => Object.keys(y.art).some((k) => VON[k] === f))) bad.push('Satz ohne eigene Marke: ' + x.text);
    const n = x.worte.length;
    if (n < 4 || n > 15) bad.push(`Satz mit ${n} Wörtern: ` + x.text);
  }));
  zeilen(D.TEXTE).forEach((l) => {
    const i = l.indexOf(' | '), x = lese(l.slice(i + 3)), n = x.worte.length;
    pruefe(x.text, 'Text');
    if (n < 45 || n > 95) bad.push(`Text mit ${n} Wörtern: ` + l.slice(0, i));
  });
  zeilen(D.PAARE).forEach((l) => {
    const h = l.split(' || ');
    if (h.length !== 2) { bad.push('Paar: ' + l.slice(0, 40)); return; }
    h.forEach((s) => { const [w, , ...saetze] = s.split(' | '); if (saetze.length !== 2) bad.push('Paar braucht zwei Sätze: ' + w); saetze.forEach((x) => { const m = x.match(new RegExp('\\*(' + WORT + ')', 'g')) || []; if (m.length !== 1 || m[0].slice(1) !== w) bad.push('Paarsatz: ' + x); pruefe(x.replace('*', ''), 'Paarsatz'); }); });
  });
  return { richtig: richtig.size, falsch: falsch.size };
}

/** Haben zwei Wörter einen gemeinsamen Stamm? Vergleich ohne Umlaut und Endung: mindestens vier gleiche Buchstaben am Ende oder einer der kurzen Stämme */
const stamm = (w) => w.toLowerCase().replace(/äu/g, 'au').replace(/ä/g, 'a').replace(/ö/g, 'o').replace(/ü/g, 'u').replace(/(en|er|es|e|n)$/, '');
const KURZ = ['zug', 'zeug', 'flug', 'rat', 'tag', 'bau'];
function selbeFamilie(a, b) {
  const x = stamm(a), y = stamm(b);
  if (KURZ.some((s) => x.endsWith(s) && y.endsWith(s))) return true;
  let n = 0;
  while (n < x.length && x[x.length - 1 - n] === y[y.length - 1 - n]) n++;
  return n >= 4 && !(n === 4 && x.endsWith('raum') && x.endsWith('traum') !== y.endsWith('traum')); // Raum und Traum reimen sich nur
}
/* ---------------- Aufgabenprüfung ---------------- */
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// Wörter der festen Rückmeldesätze: dass sie dort stehen, verrät nichts
const ALLTAG = ['es', 'stimmt', 'war', 'ist', 'viel', 'stelle', 'schon', 'richtig', 'was', 'du', 'das', 'wort', 'noch', 'hier', 'in', 'aber', 'bei', 'wie', 'und', 'laut', 'ein', 'satz', 'text', 'anfang', 'art'];
const nennt = (text, w) => !ALLTAG.includes(w.toLowerCase()) && new RegExp('(^|[^A-Za-zÄÖÜäöüß-])' + esc(w) + '($|[^A-Za-zÄÖÜäöüß-])').test(text);
const klein = (w) => w.charAt(0).toLowerCase() + w.slice(1);
const wechsel = (w) => (gross(w) ? klein(w) : w.charAt(0).toUpperCase() + w.slice(1));

module.exports = function (n = 200) {
  const env = load(), { G, D, errors } = env, L = JSON.parse(fs.readFileSync(LISTE, 'utf8'));
  const bad = [], add = (s) => { if (bad.length < 200) bad.push(s); };
  const menge = daten(env, L, bad);
  const def = G.stations[STATION];
  const lint = G.lint(STATION, { n: Math.min(n, 60) });
  lint.bad.forEach(add);
  const gut = new Set(L.richtig), schlecht = new Set(L.falsch);
  const nomen = new Set(), kleine = new Set();
  zeilen(D.GROSSKLEIN).forEach((l) => { const [a, b] = l.split(' | '); nomen.add(a.toLowerCase()); b.split(', ').forEach((w) => { kleine.add(w); if (gross(w)) bad.push('großes Wort in der Kleinliste: ' + w); }); });
  kleine.forEach((w) => { if (nomen.has(w)) bad.push('Wort in beiden Listen: ' + w); });
  const texte = new Set(), paare = new Map();
  Object.values(D.SAETZE).forEach((s) => zeilen(s).forEach((x) => texte.add(lese(x).text)));
  const lang = zeilen(D.TEXTE).map((l) => lese(l.slice(l.indexOf(' | ') + 3)).text);
  zeilen(D.PAARE).forEach((l) => { const [a, b] = l.split(' || ').map((h) => h.split(' | ')); paare.set(a[0].toLowerCase(), b[0].toLowerCase()); paare.set(b[0].toLowerCase(), a[0].toLowerCase()); a.slice(2).concat(b.slice(2)).forEach((x) => texte.add(x.replace('*', ''))); });
  const bekannt = (text) => texte.has(text) || lang.some((t) => t.includes(text));
  const saetzeVon = (text) => text.split(/(?<=[.!?]) (?=[A-ZÄÖÜ])/);
  const kinds = new Set(), rows = [], codes = {};
  let count = 0, nulls = 0;

  for (const s of def.skills) {
    for (let lv = 1; lv <= 8; lv++) {
      const verschieden = new Set();
      const anzahl = new Set();
      for (let i = 0; i < n; i++) {
        const seed = lv * 1000003 + i * 104729 + 7, at = `${s.id} ${lv} #${seed}: `;
        let t;
        try { t = G.build(def, s.id, lv, seed); } catch (e) { add(at + e.message); continue; }
        if (!t) { nulls++; continue; }
        count++;
        kinds.add(t.k);
        const type = G.types[t.type], nein = (x) => add(at + x);
        const form = G.lintTask(t);
        if (form.length) { nein(form.join(', ')); continue; }
        verschieden.add(t.id + '|' + JSON.stringify([t.tokens && t.tokens.map((x) => x.w), t.platz, t.a, t.luecken]));
        const ok = (g) => type.check(t, g).ok;
        /** falsche Antwort: abgelehnt, erklärt, ohne die Lösung zu nennen */
        const falsch = (g, geheim, code) => {
          const r = type.check(t, g);
          if (r.ok) { nein('falsche Antwort angenommen: ' + JSON.stringify(g)); return; }
          codes[r.code] = (codes[r.code] || 0) + 1;
          if (code && r.code !== code) nein(`Code ${r.code} statt ${code} bei ${JSON.stringify(g)}`);
          const why = G.explain(t, r, g);
          if (typeof why !== 'string' || why.length < 12 || /undefined|null|\[object/.test(why)) nein('Erklärung kaputt: ' + why);
          else if (t.tries !== 1 && !(type.tries && type.tries(t) === 1)) (geheim || []).forEach((w) => { if (nennt(why, w)) nein(`Erklärung verrät „${w}“: ${why}`); });
        };
        if (!ok(type.solution(t))) nein('Lösung abgelehnt');
        regelText(t.sol).forEach(nein);
        if (/^klang-(bedeutung|paare)$/.test(t.k) && /Lies den ganzen Satz/.test(t.tip)) nein('Tipp spricht von einem Satz, der nicht dasteht');
        if (t.k === 'detektiv-strategie' && /mitten im Wort|letzte Buchstabe/.test(t.tip)) nein('Tipp ordnet nach der Stelle im Wort');
        if (/__/.test(t.say || '') || (t.say == null && /__/.test(t.q))) nein('Vorlesetext enthält eine Lücke');

        if (t.type === 'd5-recht-wahl') {
          const opt = t.options.map((o) => (typeof o === 'string' ? o : o.v));
          if (opt.filter(ok).length !== 1) nein('nicht genau eine richtige Antwort');
          opt.filter((o) => o !== t.a).forEach((o) => falsch(o, [t.a]));
          if (/-wort$/.test(t.k) && s.id !== 'd5-recht-gross') { const g = opt.filter((o) => gut.has(o)); if (g.length !== 1 || g[0] !== t.a || opt.some((o) => o !== t.a && !schlecht.has(o))) nein('Wortliste: ' + opt.join('/')); }
          if (t.k === 'gross-wort') { const l = (o) => o.toLowerCase(), g = opt.filter((o) => nomen.has(l(o))); if (g.length !== 1 || g[0] !== t.a || opt.some((o) => o !== o.toUpperCase() || (o !== t.a && !kleine.has(l(o))))) nein('Nomen nicht eindeutig: ' + opt.join('/') + ' ' + g); }
          if (t.k === 'silben-wahl') opt.forEach((o) => { if ((L.trennung[o.replace(/-/g, '')] === o) !== (o === t.a)) nein('Trennung: ' + o); });
          if (t.k === 'klang-bedeutung' && paare.get(opt[0].toLowerCase()) !== opt[1].toLowerCase()) nein('kein Paar');
        } else if (t.type === 'match') {
          const left = t.left, right = t.right;
          if (t.k === 'detektiv-beweis') right.forEach((r, j) => right.slice(j + 1).forEach((q) => { if (selbeFamilie(r, q)) nein(`zwei Beweiswörter derselben Familie: ${r}/${q}`); }));
          // jede einzelne Änderung macht die Antwort falsch
          left.forEach((l) => right.forEach((r) => { if (r === t.a[l]) return; const g = Object.assign({}, t.a, { [l]: r }); falsch(g, /beweis/.test(t.k) ? [t.a[l]] : []); }));
          if (/-korb$/.test(t.k) && s.id !== 'd5-recht-gross') left.forEach((l) => right.forEach((r) => { const w = l.replace('__', r); if ((r === t.a[l]) ? !gut.has(w) : !schlecht.has(w)) nein('Korb nicht eindeutig: ' + w); }));
          if (t.k === 'gross-korb') left.forEach((l) => { const w = l.toLowerCase(), ist = nomen.has(w) ? 'groß' : kleine.has(w) ? 'klein' : '?'; if (ist !== t.a[l]) nein('groß/klein: ' + l); });
        } else if (t.type === 'cloze') {
          const sol = type.solution(t);
          const text = t.text.replace(/\[\[(\d+)\]\]/g, (m, j) => sol[j]);
          text.split('\n').forEach((x) => { if (!bekannt(x)) nein('Satz unbekannt: ' + x); });
          t.gaps.forEach((g, j) => g.options.forEach((o) => {
            if (o === g.a) return;
            const x = sol.slice(); x[j] = o;
            falsch(x, s.id === 'd5-recht-gross' || g.options.length === 2 ? [] : [g.a]);
            const fam = FAMILIE[s.id];
            if (fam === 'klang' ? paare.get(o.toLowerCase()) !== g.a.toLowerCase() : fam === 'gross' ? wechsel(o) !== g.a : !schlecht.has(o)) nein('Auswahl: ' + o + '/' + g.a);
          }));
        } else if (t.type === 'd5-recht-text') {
          const soll = t.tokens.map((x) => x.v + x.r + x.n).join(' ');
          if (!(t.titel ? lang.includes(soll) : saetzeVon(soll).every(bekannt))) nein('Text unbekannt: ' + soll);
          const f = t.tokens.map((x, j) => ({ x, j })).filter(({ x }) => (x.si ? !D.trennOk(x.r, x.si, x.w) : x.w !== x.r));
          anzahl.add(f.length);
          if (f.length !== t.tokens.filter((x) => x.c).length || !f.length) nein('Fehlermarken');
          const fam = FAMILIE[s.id], arten = f.map(({ x }) => { if (x.si) return 'trenn'; const a = fehlerart(x.r, x.w); return paare.get(x.r.toLowerCase()) === x.w.toLowerCase() ? 'klang' : a; });
          f.forEach(({ x }, j) => {
            const a = arten[j];
            if (a === 'trenn') { const T = L.trennung[Object.keys(L.trennung).find((w) => w.toLowerCase() === x.r.toLowerCase())]; if (!T) nein('Trennwort unbekannt ' + x.r); return; }
            if (a !== 'gross' && a !== 'klang' && !schlecht.has(x.w)) nein('Fehlerwort: ' + x.w);
            if (a === '?' ) nein('Fehlerart unklar: ' + x.w);
          });
          if (fam) { const fremd = arten.filter((a) => a !== fam).length; if (lv < 8 && fremd) nein('fremde Fehlerart auf Stufe ' + lv + ': ' + arten); if (lv === 8 && !fremd) nein('keine fremde Fehlerart auf Stufe 8'); }
          if (lv === 5 && f.length !== 1) nein('Stufe 5 braucht genau einen Fehler');
          if (lv >= 6 && !/Wie viele/.test(t.q)) nein('Hinweis zur Anzahl fehlt');
          if (lv >= 6 && f.length > 1 && new RegExp(`\\b${f.length}\\b`).test(t.q + t.tip)) nein('Anzahl verraten');
          const sol = type.solution(t);
          f.forEach(({ x, j }) => { const g = Object.assign({}, sol); delete g[j]; falsch(g, t.modus === 'marke' ? [] : [x.r], Object.keys(g).length ? 'fehlt' : 'fehlt'); });
          const j0 = t.tokens.findIndex((x) => !x.c && !x.si);
          falsch(Object.assign({}, sol, { [j0]: t.modus === 'marke' ? true : wechsel(t.tokens[j0].w) }), t.modus === 'marke' ? [] : f.map(({ x }) => x.r).filter((w) => w !== t.tokens[j0].w), 'heil');
          if (t.modus === 'schreiben') {
            const { x, j } = f[i % f.length];
            falsch(Object.assign({}, sol, { [j]: x.r + 'q' }), x.si ? [] : [x.r], 'daneben');
            if (x.si) x.si.forEach((p) => { if (!ok(Object.assign({}, sol, { [j]: x.r.slice(0, p) + '-' + x.r.slice(p) }))) nein('erlaubte Trennung abgelehnt'); });
          }
        } else if (t.type === 'd5-recht-schreib') {
          const satz = t.tokens.map((x) => x.v + x.r + x.n).join(' ');
          if (!texte.has(satz)) nein('Satz unbekannt: ' + satz);
          const a = fehlerart(t.a, t.falsch), sol = type.solution(t);
          if (a !== 'gross' && !schlecht.has(t.falsch)) nein('Fehlerwort: ' + t.falsch);
          if (t.strategie) {
            const richtig = a === 'gross' ? 'artikel' : /ä/i.test(t.a) && t.a.toLowerCase().replace(/äu/g, 'eu').replace(/ä/g, 'e') === t.falsch.toLowerCase() ? 'ableiten' : 'verlaengern';
            if (richtig !== t.strategie) nein(`Strategie ${t.strategie} statt ${richtig}: ${t.a}/${t.falsch}`);
            ['ableiten', 'verlaengern', 'artikel'].forEach((x) => { if (x !== richtig) falsch(Object.assign({}, sol, { strategie: x }), [t.a], 'strategie'); });
          } else if (a !== FAMILIE[s.id]) nein('Fehlerart ' + a);
          (t.beweise || []).forEach((x) => { if (x !== t.beweis && selbeFamilie(x, t.beweis)) nein(`falsches Beweiswort ist verwandt: ${x}/${t.beweis}`); if (x !== t.beweis) falsch(Object.assign({}, sol, { beweis: x }), [t.a, t.beweis], 'beweis'); });
          (t.wahl || [t.falsch, t.a + 'e', wechsel(t.a)]).forEach((x) => { if (x !== t.a) falsch(Object.assign({}, sol, { w: x }), [t.a], 'w'); });
        } else if (t.type === 'd5-recht-trenn') {
          const soll = L.trennung[t.w];
          if (!soll) { nein('Trennung unbekannt: ' + t.w); continue; }
          const m = t.w.length - 1, erlaubt = [];
          let p = 0;
          soll.split('-').slice(0, -1).forEach((x) => { p += x.length; erlaubt.push(p); });
          if (t.modus === 'zeile') {
            const best = erlaubt.filter((x) => x + 1 <= t.platz).pop();
            for (let q = 1; q <= m; q++) { if (ok([q]) !== (q === best)) nein('Zeilenende ' + q); if (q !== best) falsch([q], [t.w.slice(0, best) + '-']); }
          } else {
            let treffer = 0;
            for (let b = 1; b < 1 << Math.min(m, 13); b++) { const g = []; for (let q = 1; q <= m; q++) if (b & (1 << (q - 1))) g.push(q); if (ok(g)) { treffer++; if (g.join() !== erlaubt.join()) nein('Trennung ' + g); } }
            if (treffer !== 1 && m <= 13) nein('Trennungen: ' + treffer);
            for (let q = 1; q <= m; q++) if (!erlaubt.includes(q)) falsch(erlaubt.concat(q), [soll], 'fuge');
          }
        } else if (t.type === 'd5-recht-diktat') {
          const text = t.saetze.join(' ');
          if (!bekannt(text)) nein('Satz unbekannt: ' + text);
          if (/\d/.test(text)) nein('Ziffern im Diktat');
          const worte = text.replace(/[^A-Za-zÄÖÜäöüß -]/g, '').split(' ');
          if (t.luecken) {
            const sol = t.luecken.map((x) => worte[x]);
            if (!ok(sol)) nein('Lücken falsch');
            sol.forEach((w, j) => { const g = sol.slice(); g[j] = wechsel(w); falsch(g, [w], 'wort'); g[j] = w + 'e'; falsch(g, [w], 'wort'); });
          } else {
            if (!ok([text.replace(/[.,]/g, '')]) || !ok(['  ' + text.replace(/ /g, '  ')])) nein('Satzzeichen oder Leerzeichen werden gewertet');
            const j = i % worte.length, g = worte.slice();
            g[j] = wechsel(g[j]); falsch([g.join(' ')], [], 'wort');
            g.splice(j, 1); falsch([g.join(' ')], [], null);
            falsch([worte.slice(0, j).concat('xylofon', worte.slice(j)).join(' ')], [], null);
          }
        }
      }
      if (/^d5-recht-(dehnung|schaerfung|slaute|gross|klang|detektiv)$/.test(s.id) && lv >= 6 && n >= 100 && anzahl.size < 2) add(`${s.id} ${lv}: Fehlerzahl immer gleich`);
      rows.push([s.id, lv, verschieden.size]);
      if (n >= 100 && verschieden.size < 30) add(`${s.id} Stufe ${lv}: nur ${verschieden.size} verschiedene Aufgaben`);
    }
  }
  errors.forEach((e) => add('Meldung: ' + e));
  return { bad, count, lintCount: lint.count, nulls, kinds: Array.from(kinds), rows, codes, menge };
};
Object.assign(module.exports, { load, sammle, fehlerart, LISTE, zeilen });
