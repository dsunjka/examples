/* Eigenschaftsprüfung der Station „Words“ (js/games/gym/e5-words*.js). Läuft ganz in Node: Stationsrahmen und Station werden in eine eigene
   Umgebung mit wenigen Attrappen geladen (keine Oberfläche). Benutzt von tests/lint-e5-words.js und tests/suites/e5-words.js (Job „e5-words-logik“).
   (1) LT.gym.lint: Form, wiederholbar, Lösung angenommen, falsche Antwort abgelehnt und erklärt, Vielfalt
   (2) nachpruefen(): eigene Lösung je Aufgabenart mit tests/lib/e5-words-regeln.js, nur aus der gezeigten Aufgabe. Zahlen, Uhrzeit, Datum, Rechen- und
       Zeitaufgaben werden nachgerechnet, Mehrzahl und Verbformen nach eigenen Regeln gebildet, Wendungen gegen eine eigene Verbliste geprüft.
   (3) erklaerungen(): jede einzelne falsche Möglichkeit und viele typische Tippfehler werden abgegeben; die Erklärung ist ein sauberer Satz, passt zum
       Fehler, und der Tipp nennt die Lösung nicht
   (4) daten(): Regeln für die gepflegten Daten (doppelte Einträge, Überschneidungen, a/an, Lücken, Bilder, zweites Wörterbuch)
   Bei reinen Wortschatzfragen kann ein Programm nur Form und Überschneidungen prüfen; ob Satz und Übersetzung gut sind, ist Lesearbeit
   (node tests/lint-e5-words.js --zeigen=3). */
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const X = require('./e5-words-regeln');

const ROOT = path.resolve(__dirname, '..', '..');
const FILES = ['js/games/gym/_zahl.js', 'js/games/gym/_eingabe.js', 'js/games/gym/_typen.js', 'js/games/gym/_rahmen.js',
  'js/games/gym/e5-words-daten.js', 'js/games/gym/e5-words-daten2.js', 'js/games/gym/e5-words-daten3.js', 'js/games/gym/e5-words-bilder.js', 'js/games/gym/e5-words-pruefen.js', 'js/games/gym/e5-words-tasks.js', 'js/games/gym/e5-words.js'];
const ID = 'e5-words';

function load() {
  const errors = [], window = {};
  window.LT = {
    util: { el: () => null, emoji: () => null, rand: (n) => Math.floor(Math.random() * n), clamp: (x, a, b) => Math.min(b, Math.max(a, x)) },
    k4: { MAX_LEVEL: 8, FIXED_START: {}, skillInfo: () => null, registerSkills: () => {} },
    speech: { hasEnglish: () => false },
    registerGame: () => {},
  };
  const ctx = vm.createContext({ window, console: { log: () => {}, warn: (...a) => errors.push(a.join(' ')), error: (...a) => errors.push(a.join(' ')) } });
  FILES.forEach((f) => vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), ctx, { filename: f }));
  return { G: window.LT.gym, W: window.LT.gym.e5words, D: window.LT.gym.e5words.daten, errors };
}

const uniq = (l) => Array.from(new Set(l));
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const klein = (s) => String(s).toLowerCase().replace(/[’']/g, '').replace(/-/g, ' ').trim();
const cap = (s) => s[0].toUpperCase() + s.slice(1);
const optionen = (t) => (t.options || []).map((o) => (typeof o === 'object' ? { v: String(o.v), text: o.text || '', svg: o.svg } : { v: String(o), text: String(o) }));
const genau = (t, ok) => { const r = optionen(t).filter((o) => ok(o.text)).map((o) => o.v); return eq(r, [String(t.a)]) ? null : `eigene Lösung ${JSON.stringify(r)}, gespeichert ${JSON.stringify(t.a)}`; };
const gleich = (a, b) => (eq(a, b) ? null : `eigene Lösung ${JSON.stringify(a)}, gespeichert ${JSON.stringify(b)}`);
const zeile = (t, s, k) => (t.zeig || []).filter((z) => z.s === s && (!k || z.k === k)).map((z) => z.t)[0];
const inText = (w, s) => new RegExp('(^|[^a-zäöüß])' + w.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '($|[^a-zäöüß])').test(s.toLowerCase());

/* ======================= eigene Lösung je Aufgabenart ======================= */
function nachpruefen(env, t) {
  const { D, G } = env, q = t.q, f = (t.felder || [t.feld])[0], n = () => Number(/(\d+)/.exec(q)[1]);
  const nimmt = (x) => G.check(t, t.type === 'e5-words-tippen' ? [x] : x).ok;
  const wort = (en) => D.woerter.find((w) => w.en === en);
  switch (t.k) {
    /* ---- Zahlen ---- */
    case 'ziffer-wort': return genau(t, (o) => X.zahl(o) === n());
    case 'wort-ziffer': return genau(t, (o) => Number(o) === X.zahl(zeile(t, 'en')));
    case 'zahl-paare': return t.left.every((l) => String(X.zahl(l)) === t.a[l]) ? null : 'Zuordnung falsch';
    case 'zahl-legen': case 'zahl-worte': case 'zahl-tippen': case 'hunderter-tippen': {
      const w = X.WORT[n()];
      if (f.a !== w) return `eigene Lösung ${w}, gespeichert ${f.a}`;
      if (!nimmt(w)) return 'eigene Lösung abgelehnt: ' + w;
      const v = [n() + 1, n() - 1, (n() * 7 + 3) % 999 || 5].find((x) => x > 0 && x < 1000 && x !== n() && nimmt(X.WORT[x]));
      if (v) return 'falsche Zahl angenommen: ' + X.WORT[v];
      if (t.type === 'e5-words-tippen' && [w.toUpperCase(), ' ' + w + ' ', w.replace(/-/g, ' '), w.replace(' and ', ' '), w.replace(/^one hundred/, 'a hundred')].some((x) => !nimmt(x))) return 'übliche Schreibweise abgelehnt';
      return null;
    }
    case 'ordnung-wahl': return genau(t, (o) => o === X.ordnung(n()));
    case 'endung': return genau(t, (o) => o === X.kurz(n()));
    case 'ordnung-legen': case 'ordnung-tippen': {
      const w = X.ordnung(n());
      if (f.a !== w || !nimmt(w)) return `eigene Lösung ${w}, gespeichert ${f.a}`;
      if (t.type === 'e5-words-tippen' && (!nimmt('the ' + w) || !nimmt(w.replace('-', ' ')))) return 'übliche Schreibweise abgelehnt';
      return nimmt(X.WORT[n()]) ? 'Grundzahl angenommen' : null;
    }
    case 'zahl-lesen': { const v = X.zahl(/\[([^\]]+)\]/.exec(zeile(t, 'en'))[1]); return nimmt(String(v)) && nimmt(X.WORT[v]) && f.wert === v && !nimmt(String(v + 1)) ? null : 'eigene Lösung ' + v; }
    case 'sach': { const v = X.sach(zeile(t, 'en')); return v !== null && v > 0 && Number.isInteger(v) && f.wert === v && nimmt(String(v)) && nimmt(X.WORT[v]) ? null : `eigene Lösung ${v}, gespeichert ${f.wert}: ${zeile(t, 'en')}`; }
    /* ---- Uhr und Kalender ---- */
    case 'uhr-bild': case 'uhr-de': case 'uhr-digital': case 'uhr-worte': case 'uhr-tippen': {
      const d = /(\d+):(\d\d)/.exec(q), s = /„([^“]+)“/.exec(q), v = t.pic ? X.zeiger(t.pic) : d ? (Number(d[1]) % 12) * 60 + Number(d[2]) : X.deUhr(s[1]);
      if (v === null) return 'Uhr nicht lesbar';
      if (t.options) return genau(t, (o) => X.liesUhr(o) === v);
      const w = X.uhr(v);
      if (f.a !== w || !nimmt(w)) return `eigene Lösung ${w}, gespeichert ${f.a}`;
      if (t.type !== 'e5-words-tippen') return null;
      const m = v % 60, h = Math.floor(v / 60) || 12, neben = X.WORT[(h % 12) + 1], gut = ['It’s ' + w, "it's " + w, 'at ' + w, w.replace('quarter', 'a quarter'), w.toUpperCase()].concat(m && m % 15 ? [w.replace(/ (past|to) /, ' minutes $1 ')] : [], m >= 10 ? [`${X.WORT[h]} ${X.WORT[m]}`] : [], m ? [] : [X.WORT[h]]);
      const x = gut.find((y) => !nimmt(y));
      if (x) return 'übliche Uhrzeit abgelehnt: ' + x;
      if (m && (nimmt(w + ' o’clock') || nimmt(w + ' o’clock in the morning'))) return '„o’clock“ bei Minuten angenommen';
      return m && (nimmt(w.replace(/\S+$/, neben) === w ? w.replace(/\S+$/, X.WORT[h]) : w.replace(/\S+$/, neben)) || (m !== 30 && nimmt(w.includes('past') ? w.replace('past', 'to') : w.replace(' to ', ' past ')))) ? 'falsche Uhrzeit angenommen' : null;
    }
    case 'tage-ordnen': case 'monate-ordnen': { const l = t.k === 'tage-ordnen' ? X.TAGE : X.MONATE; return gleich(l.filter((x) => t.items.includes(x)), t.a); }
    case 'folge': { const l = /Tag/.test(q) ? X.TAGE : X.MONATE, i = l.indexOf(zeile(t, 'en')); return genau(t, (o) => o === l[(i + (/davor/.test(q) ? -1 : 1) + l.length) % l.length]); }
    case 'praeposition': return genau(t, (o) => o === X.praep(zeile(t, 'en')));
    case 'datum-tippen': {
      const m = /: (\d+)\. (\S+?)\. /.exec(q), d = Number(m[1]), mon = X.MONATE[X.DE_MONATE.indexOf(m[2])], o = X.ordnung(d);
      const x = [`the ${o} of ${mon}`, `${o} of ${mon}`, `${mon} the ${o}`, `${mon} ${o}`].find((y) => !nimmt(y));
      return x ? 'übliches Datum abgelehnt: ' + x : nimmt(`the ${o} ${mon}`) || nimmt(`${o} ${mon}`) || nimmt(`the ${o} of ${mon.toLowerCase()}`) || nimmt(`the ${X.WORT[d]} of ${mon}`) ? 'falsches Datum angenommen' : null;
    }
    case 'zeit-raetsel': {
      const s = zeile(t, 'en'), r = X.zeitraetsel(s);
      if (!r) return 'Rätsel nicht lösbar: ' + s;
      const w = r.uhr !== undefined ? X.uhr(r.uhr) : r.tag || (r.zahl ? String(r.zahl) : `the ${X.ordnung(r.datum[0])} of ${r.datum[1]}`);
      return nimmt(w) && (r.zahl ? f.wert === r.zahl : f.a === w) ? null : `eigene Lösung ${w}, gespeichert ${f.a}: ${s}`;
    }
    /* ---- Mehrzahl ---- */
    case 'mehrzahl-wahl': case 'mehrzahl-legen': case 'mehrzahl-tippen': {
      const sg = /^one (.+), two/.exec(t.muster || zeile(t, 'en'))[1], pl = X.mehrzahl(sg);
      return t.options ? genau(t, (o) => o === pl) : f.a === pl && nimmt(pl) && (pl === sg || !nimmt(sg)) ? null : `eigene Mehrzahl ${pl}, gespeichert ${f.a}`;
    }
    case 'mehrzahl-aeste': { const x = t.worte.find((w) => { const p = X.mehrzahl(w), e = /ves$/.test(p) && /fe?$/.test(w) ? '-ves' : /ies$/.test(p) && /y$/.test(w) ? '-ies' : p === w + 'es' ? '-es' : p === w + 's' ? '-s' : '?'; return t.a[w] !== e; }); return x ? 'Mehrzahl falsch einsortiert: ' + x : null; }
    /* ---- Wendungen ---- */
    case 'verb-wahl': case 'verb-tippen': case 'verb-satz': case 'verb-legen': case 'wendung-legen': case 'wendung-satz': case 'verb-fehler': return wendung(env, t, f, nimmt);
    case 'partikel': { const p = D.paare.find((x) => x.id === t.id), s = zeile(t, 'en').replace('___', t.a); return s === p.ex.replace(/[[\]{}]/g, '') ? null : 'Satz mit dem kleinen Wort stimmt nicht: ' + s; }
    /* ---- Falsche Freunde, Gleichklang, Fehler ---- */
    case 'gleichklang': { const g = X.GLEICH.find((l) => l.includes(t.a.toLowerCase())); return !g ? 'Gleichklang fehlt in der eigenen Liste: ' + t.a : optionen(t).every((o) => g.includes(o.text.toLowerCase())) ? null : 'klingt nicht gleich: ' + optionen(t).map((o) => o.text).join('/'); }
    case 'fehler': case 'verwechselt': case 'falscher-freund': case 'freund-en': case 'freund-tippen': case 'schreib-legen': case 'schreib-tippen': case 'schreibung-wahl': break;
    /* ---- Wortschatz ---- */
    case 'en-de': case 'de-en': case 'bild-wort': case 'wort-bild': case 'satz-wahl': case 'umschreibung': {
      const w = wort((t.id && D.woerter.find((x) => x.id === t.id) || {}).en), o = optionen(t);
      if (!w) return 'Wort fehlt';
      if (o.length !== 4) return `nur ${o.length} Möglichkeiten`;
      const an = o.filter((x) => x.v !== String(t.a)).map((x) => D.woerter.find((y) => (t.k === 'en-de' ? y.de : y.en).toLowerCase() === x.v.toLowerCase()));
      const alle = (y) => [y.de].concat(y.de2 || []).map(klein), en = (y) => [y.en].concat(y.auch || [], y.nur || [], y.satz || []).map(klein);
      const doppelt = an.filter(Boolean).find((y) => alle(y).some((z) => alle(w).includes(z)) || en(y).some((z) => en(w).includes(z)) || (y.bild && y.bild === w.bild && /bild/.test(t.k)));
      if (doppelt) return `Ablenker ebenfalls richtig: ${w.en} / ${doppelt.en}`;
      if (X.BUCH[w.en] && !alle(w).some((z) => z === klein(X.BUCH[w.en]) || z.includes(klein(X.BUCH[w.en])))) return `zweites Wörterbuch: ${w.en} = ${X.BUCH[w.en]}, gespeichert ${w.de}`;
      return null;
    }
    case 'legen': case 'tippen': case 'legen-satz': case 'satz-tippen': case 'umschreibung-tippen': {
      const w = D.woerter.find((x) => x.id === t.id);
      if (t.type !== 'e5-words-tippen') return null;
      if (t.k !== 'satz-tippen') {
        if (/^n?$/.test(w.art || '') && !w.gross && !(nimmt((X.an(w.en) ? 'an ' : 'a ') + w.en) && nimmt('the ' + w.en) && nimmt('The ' + cap(w.en)))) return 'Wort mit Artikel abgelehnt: ' + w.en;
        if (w.art === 'p' && !nimmt('some ' + w.en)) return 'Wort mit some abgelehnt: ' + w.en;
      }
      if (/’/.test(f.a) && !nimmt(f.a.replace(/’/g, "'"))) return 'gerader Apostroph abgelehnt';
      return (w.auch || []).some((a) => !nimmt(a)) ? 'zweite Lösung abgelehnt: ' + w.auch : null;
    }
    case 'text': { const s = t.muster; if (t.bank.length !== 4) return 'Hilfswörter: ' + t.bank.length; return t.felder.every((x) => t.bank.includes(x.de[0])) && (s.match(/\{\d\}/g) || []).length === 3 ? null : 'Hilfswort zu einer Lücke fehlt'; }
    case 'zuordnen': case 'wendung-de': return uniq(t.right || optionen(t).map((o) => o.text)).length === (t.right || t.options).length ? null : 'doppelte Bedeutung';
    case 'netz': case 'aeste': return t.wendung ? netzWendung(t) : null;
    default: return 'Aufgabenart ohne Nachprüfung: ' + t.k;
  }
  return null;
}
/** passt das Verb zur Wendung? eigene Liste; zusätzlich die Verbform nach dem Satz vor der Lücke */
const formVon = (v) => { for (const b of VERBEN) { const f = X.formen(b), k = ['b', 's', 'i'].find((y) => f[y] === v); if (k) return [b, k]; } return null; };
const VERBEN = uniq([].concat(...Object.values(X.WENDUNG)).filter((v) => !v.includes(' ')).concat(['give', 'hear', 'speak', 'talk', 'let', 'be', 'paint', 'cover', 'stay', 'teach', 'lend', 'pull', 'open', 'close', 'laugh', 'think']));
/** Verben, die es mit diesen Wörtern gibt, aber mit anderer Bedeutung als der gezeigten deutschen: „make friends“ heißt nicht „Freunde treffen“ */
const ANDERS = { 'have breakfast': ['make', 'prepare', 'cook', 'get', 'fix'], 'have a cold': ['catch', 'get'], 'catch a cold': ['have'], 'meet friends': ['make', 'find', 'have'], 'make friends': ['meet', 'meet up with', 'see', 'have'], 'make breakfast': ['have', 'eat'] };
function geht(rest, verb) { const l = X.WENDUNG[rest]; return l ? l.includes(verb) : null; }
const gehtHier = (p, v) => geht(p.rest, v) && !(ANDERS[p.verb + ' ' + p.rest] || []).includes(v);
function wendung(env, t, f, nimmt) {
  const p = env.D.paare.find((x) => x.id === t.id), rest = p.rest;
  if (!X.WENDUNG[rest]) return 'Wendung fehlt in der eigenen Liste: ' + p.verb + ' ' + rest;
  if (!geht(rest, p.verb)) return `eigene Liste kennt „${p.verb} ${rest}“ nicht`;
  if (t.k === 'verb-tippen' || t.k === 'verb-wahl') {
    const kand = t.options ? optionen(t).map((o) => o.text) : VERBEN;
    for (const k of kand) {
      const v = t.options ? (formVon(k.toLowerCase()) || [k])[0] : k, ist = t.options ? k === t.a : nimmt(k);
      if (ist !== gehtHier(p, v)) return `„${k} ${rest}“: Station ${ist ? 'richtig' : 'falsch'}, eigene Liste ${gehtHier(p, v) ? 'richtig' : 'falsch'}`;
    }
    if (!t.options) return nimmt('to ' + p.verb) ? null : '„to“ vor dem Verb abgelehnt';
  }
  const davor = p.ex.split('[')[0], soll = X.verlangt(davor);
  if (soll === null) return `Verbform nicht bestimmbar: „${davor}“`;
  if (X.formen(p.verb)[soll] !== klein(/\[([^\]]+)\]/.exec(p.ex)[1])) return `Verbform: ${p.ex}, eigene Regel ${soll}`;
  if (t.k === 'verb-satz') for (const v of VERBEN) for (const k of ['b', 's', 'i']) {
    const x = X.formen(v)[k], gut = formVon(x) && gehtHier(p, v) && k === soll;
    if (nimmt(x) && !gut && !(p.form || []).includes(x)) return `„${x}“ angenommen in: ${p.ex}`;
    if (gut && !nimmt(x) && !UNPASSEND[p.id + ':' + v] && !UNPASSEND[rest + ':' + v]) return `„${x}“ abgelehnt in: ${p.ex}`;
  }
  return null;
}
/** Verben, die allein zur Wendung passen, im Beispielsatz aber nicht (von Hand geprüft) */
const UNPASSEND = {};
function netzWendung(t) {
  const pruef = t.k === 'netz' ? t.worte.map((w) => [w, t.mitte, t.a.includes(w)]) : [].concat(...t.worte.map((w) => t.aeste.map((a) => [w, a.v, t.a[w] === a.v])));
  for (const [w, v, soll] of pruef) { const g = geht(w, v.toLowerCase().replace(/[ .…]+$/, '')); if (g !== null && g !== soll) return `${v} + ${w}: Station ${soll}, eigene Liste ${g}`; }
  return null;
}

/* ======================= Fehler nachstellen ======================= */
/** alle einzelnen Fehler einer Aufgabe → [given] */
function fehler(t, W) {
  const out = [], tipp = (f) => {
    const a = f.ziffern ? String(f.wert) : f.a, l = [a.slice(0, -1), a + 's', a.slice(0, 1) + a.slice(2), a.slice(0, 2) + a.slice(1), 'the ' + a, 'a ' + a, 'an ' + a, 'some ' + a, 'to ' + a, a.toLowerCase(), 'banana', 'xyz', 'three', 'five past two', 'Friday', 'Haus'].concat(Object.keys(f.falsch || {}), (f.de || []).slice(0, 1));
    if (a.length > 3) l.push(a.slice(0, 1) + a[2] + a[1] + a.slice(3));
    return uniq(l).filter((x) => { const r = W.pruefe(f, x); return !r.ok && !W.HINWEIS.includes(r.code); });
  };
  if (optionen(t).length) optionen(t).forEach((o) => { if (o.v !== String(t.a)) out.push(o.v); });
  else if (t.type === 'match') t.left.forEach((l) => t.right.forEach((r) => { if (r !== t.a[l]) out.push(Object.assign({}, t.a, { [l]: r })); }));
  else if (t.type === 'order') t.a.forEach((_, i) => { if (i) { const g = t.a.slice(); [g[i], g[i - 1]] = [g[i - 1], g[i]]; out.push(g); } });
  else if (t.type === 'e5-words-netz') { t.worte.forEach((w) => { if (!t.a.includes(w)) out.push(t.a.concat(w)); }); if (t.a.length > 1) out.push(t.a.slice(1), t.a.slice(0, 1)); }
  else if (t.type === 'e5-words-aeste') t.worte.forEach((w) => t.aeste.forEach((x) => { if (x.v !== t.a[w]) out.push(Object.assign({}, t.a, { [w]: x.v })); }));
  else if (t.type === 'e5-words-legen') {
    if (t.art === 'worte') tippWorte(t).forEach((x) => out.push(x));
    else { const a = t.feld.a; for (let i = 1; i < a.length; i++) if (a[i] !== a[i - 1] && /[a-z]/i.test(a[i]) && /[a-z]/i.test(a[i - 1])) out.push(a.slice(0, i - 1) + a[i] + a[i - 1] + a.slice(i + 1)); }
  } else if (t.type === 'e5-words-tippen') { const a = W.types[t.type].solution(t); t.felder.forEach((f, i) => tipp(f).forEach((x) => { const g = a.slice(); g[i] = x; out.push(g); })); }
  else if (t.type === 'e5-words-fehler') { t.worte.forEach((_, i) => { if (i !== t.a) out.push({ i, t: t.feld.a }); }); tipp(t.feld).concat(W.wortKern(t.worte[t.a])).forEach((x) => out.push({ i: t.a, t: x })); }
  return out;
}
function tippWorte(t) { const k = t.kacheln, s = t.feld.a.split(/[ -]/); return uniq([k.join(' '), k.slice(0, 2).join(' '), s.slice(0, -1).join(' '), s.slice().reverse().join(' '), s.concat(k.find((x) => !s.includes(x)) || []).join(' '), s.map((x, i) => (i ? x : k.find((y) => !s.includes(y)) || x)).join(' ')]); }
const UNSAUBER = /undefined|null\b|NaN|\[object|\s{2}|„“|(^|[^.])\.\.([^.]|$)|\s[.,!?](\s|$)|…\w|\{|\}/;
/** Behauptungen in der Erklärung nachrechnen */
function behauptung(t, g, e, W) {
  const eing = t.type === 'e5-words-tippen' ? g.find((x, i) => !W.pruefe(t.felder[i], x).ok) : t.type === 'e5-words-fehler' ? g.t : t.type === 'e5-words-legen' ? g : null;
  const f = t.type === 'e5-words-tippen' ? t.felder[g.indexOf(eing)] : t.feld;
  let m = /^(?:Lücke \d: |Die Stelle hast du gefunden\. )?Das ist (\d+)\. |Du hast (\d+) geschrieben/.exec(e);
  if (m && eing && X.zahl(klein(eing).replace(/ (one|two|three|four|five|six|seven|eight|nine)$/, '-$1').replace('- ', '-')) !== Number(m[1] || m[2]) && X.zahl(eing) !== Number(m[1] || m[2])) return 'behauptete Zahl stimmt nicht';
  m = /Das ist (\d+):(\d\d) Uhr/.exec(e);
  if (m && eing && X.liesUhr(eing) !== null && X.liesUhr(eing) !== (Number(m[1]) % 12) * 60 + Number(m[2])) return 'behauptete Uhrzeit stimmt nicht';
  if (eing && f && /Ein Buchstabe fehlt|muss doppelt stehen/.test(e) && f.sorte === 'wort' && klein(eing).length >= Math.max(...[f.a].concat(f.auch || []).map((x) => klein(x).length)) + 1) return '„fehlt“, aber die Eingabe ist zu lang';
  if (eing && f && f.sorte === 'wort' && /Das ist die Mehrzahl/.test(e) && ![X.mehrzahl(klein(f.a)), klein(f.a) + 's'].includes(klein(eing).replace(/^(a|an|the|some|to|my) /, ''))) return '„Mehrzahl“ stimmt nicht';
  if (eing && f && /Das Wort stimmt/.test(e) && ![f.a].concat(f.auch || []).some((a) => klein(eing).endsWith(klein(a)) || klein(a) === 'the ' + klein(eing))) return '„Das Wort stimmt“ ist falsch';
  return null;
}
function erklaerungen(env, t) {
  const { G, W } = env;
  let n = 0;
  for (const g of fehler(t, W)) {
    const r = G.check(t, g);
    if (r.ok) { if (t.type === 'e5-words-legen' || t.type === 'e5-words-tippen') continue; return { n, bad: 'falsche Antwort angenommen: ' + JSON.stringify(g) }; }
    const e = G.explain(t, r, g); n++;
    if (typeof e !== 'string' || e.length < 12 || e.length > 420 || UNSAUBER.test(e) || !/^[A-ZÄÖÜ„(\d]/.test(e)) return { n, bad: `Erklärung zu ${JSON.stringify(g)}: ${JSON.stringify(e)}` };
    const b = behauptung(t, g, e, W);
    if (b) return { n, bad: `${b}: ${JSON.stringify(g)} ${JSON.stringify(e)}` };
    if (verraet(t, e) && !loesungen(t).some((a) => klein(typeof g === 'object' ? JSON.stringify(g) : g).includes(klein(a)))) return { n, bad: `Erklärung verrät die Lösung: ${JSON.stringify(g)} ${JSON.stringify(e)}` };
  }
  if (!n) return { n, bad: 'kein Fehler nachstellbar' };
  for (const f of ['q', 'tip', 'sol', 'say']) if (typeof t[f] === 'string' && UNSAUBER.test(t[f])) return { n, bad: `Text ${f}: ${t[f]}` };
  if (verraet(t, t.tip)) return { n, bad: `Tipp verrät die Lösung: ${t.tip}` };
  const sicht = [t.q, t.ton || ''].concat((t.zeig || []).map((z) => z.t), t.muster || '').join(' | ');
  if (!/^(zahl-lesen|wort-ziffer|sach|zeit-raetsel|fehler|verb-fehler|folge|wort-bild|falscher-freund|mehrzahl-wahl|mehrzahl-legen|mehrzahl-tippen|en-de|wendung-de|partikel|freund-en|verb-wahl)$/.test(t.k) && verraet(t, sicht)) return { n, bad: 'Aufgabe zeigt die Lösung: ' + sicht };
  // „Vorlesen“ spricht deutsch: Frage und Vorlesetext ohne englische Wörter der Aufgabe
  const engl = loesungen(t).filter((x) => x.length > 3 && !/^\d/.test(x) && t.k !== 'en-de' && t.k !== 'wendung-de' && t.k !== 'falscher-freund');
  if (engl.some((x) => inText(x, t.say || t.q) && !deutschGleich(t, x))) return { n, bad: `Vorlesetext enthält Englisch: ${t.say}` };
  return { n, bad: null };
}
/** Wörter, die auf Deutsch gleich geschrieben werden (Name, Arm, Zoo …), sind im deutschen Satz erlaubt */
const deutschGleich = (t, x) => (t.zeig || []).some((z) => z.s === 'de' && inText(x, z.t));
const loesungen = (t) => (t.felder ? t.felder.map((f) => f.a) : t.feld ? [t.feld.a] : t.options ? [String((optionen(t).find((o) => o.v === String(t.a)) || {}).text || '')] : []);
/** nennt ein Text die Lösung, ohne auch andere Möglichkeiten zu nennen? */
function verraet(t, s) {
  const andere = optionen(t).filter((o) => o.v !== String(t.a)).map((o) => o.text);
  return loesungen(t).some((a) => a.length > 3 && inText(a, s) && !andere.some((x) => x && inText(x, s)) && !(t.zeig || []).some((z) => z.s === 'de' && inText(a, z.t)));
}

/* ======================= Regeln für die gepflegten Daten ======================= */
function daten(env) {
  const { D, W } = env, bad = [], ohne = (s) => s.replace(/[[\]{}]/g, '');
  Object.entries(D).forEach(([n, l]) => { if (!Array.isArray(l) || !l[0] || l[0].id == null) return; const h = l.map((x) => x.id); if (uniq(h).length !== h.length) bad.push(`${n}: doppelte Kennung ${h.find((x, i) => h.indexOf(x) !== i)}`); });
  const satz = (wo, s, sprache) => {
    if (UNSAUBER.test(ohne(s).replace(/: \?$/, '?')) || !/^[A-ZÄÖÜ„“\[]/.test(s) || !/[.!?]”?“?$/.test(s)) bad.push(`${wo}: Satzform „${s}“`);
    if (sprache === 'en' && /[„‚äöüß]/i.test(s.replace(/Müller|München|Köln|Düsseldorf/g, ''))) bad.push(`${wo}: deutsche Zeichen „${s}“`);
    if (/'/.test(s)) bad.push(`${wo}: gerader Apostroph „${s}“`);
    // a/an vor dem nächsten Wort
    if (sprache === 'en') ohne(s).replace(/\b(a|an) ([A-Za-z]+)/gi, (m, a, w) => { if ((a.toLowerCase() === 'an') !== X.an(w)) bad.push(`${wo}: „${m}“`); return m; });
  };
  D.woerter.forEach((w) => {
    const l = (w.ex.match(/\[[^\]]+\]/g) || []), wo = 'Wort ' + w.en;
    if (l.length !== 1) bad.push(`${wo}: genau eine Lücke`);
    satz(wo, w.ex, 'en'); satz(wo, w.exDe, 'de');
    if (l[0] && klein(l[0].slice(1, -1)) !== klein(w.en)) bad.push(`${wo}: Lücke „${l[0]}“`);
    if (w.bild && !W.bild(w.bild)) bad.push(`${wo}: Bild ${w.bild} fehlt`);
    if (/\b(a|an) \[/i.test(w.ex)) [w.en].concat(w.auch || [], w.satz || []).forEach((x) => { if (/\ban \[/i.test(w.ex) !== X.an(x)) bad.push(`${wo}: „a/an“ passt nicht zu ${x}`); });
    if (w.h) { satz(wo, w.h[0], 'en'); if (inText(w.en, w.h[0])) bad.push(`${wo}: Umschreibung nennt das Wort`); if (w.h[1].length !== 3 || w.h[1].includes(w.en)) bad.push(`${wo}: drei andere Wörter`); w.h[1].forEach((x) => { if (!W.heisst(x)) bad.push(`${wo}: Bedeutung von ${x} fehlt`); if ((w.auch || []).concat(w.nur || [], w.satz || []).includes(x)) bad.push(`${wo}: Ablenker ${x} ist richtig`); }); }
    if (/^(Mon|Tues|Wednes|Thurs|Fri|Satur|Sun)day$/.test(w.en) !== (w.feld === 'tage')) bad.push(wo + ': Feld tage');
    if (X.BUCH[w.en] && ![w.de].concat(w.de2 || []).some((d) => klein(d).includes(klein(X.BUCH[w.en])))) bad.push(`${wo}: ${w.de}, zweites Wörterbuch ${X.BUCH[w.en]}`);
  });
  // feste Fälle: Die Fehlererklärung muss zur Eingabe passen („potatoe“ ist keine Einzahl, „fifteent“ hat keinen Buchstaben zu viel, „eight“ ist kein Zahlendreher)
  const mz = (x) => ({ sorte: 'wort', a: x, art: 'p', de: [] });
  [[mz('potatoes'), 'potato', /ist die Einzahl/], [mz('potatoes'), 'potatoe', /Buchstabe fehlt/], [mz('matches'), 'matche', /Buchstabe fehlt/], [mz('loaves'), 'loave', /Buchstabe fehlt/], [mz('loaves'), 'loaf', /ist die Einzahl/], [mz('countries'), 'countrie', /Buchstabe fehlt/], [mz('shoes'), 'shoe', /ist die Einzahl/], [mz('tights'), 'tight', /immer in der Mehrzahl/],
    [{ sorte: 'ordnung', wert: 15 }, 'fifteent', /Buchstabe fehlt/], [{ sorte: 'ordnung', wert: 7 }, 'sevent', /Buchstabe fehlt/], [{ sorte: 'ordnung', wert: 7 }, 'seventy', /Grundzahl 70/], [{ sorte: 'datum', wert: [6, 'May'] }, 'the sixt of May', /Buchstabe fehlt/],
    [{ sorte: 'zahl', wert: 80 }, 'eight', /nur 8.*-ty/], [{ sorte: 'zahl', wert: 34 }, 'forty-three', /zuerst den Zehner/], [{ sorte: 'zahl', wert: 60 }, 'sixteen', /-teen/], [{ sorte: 'zahl', wert: 20 }, 'twelve', /12 geschrieben/]]
    .forEach(([f, x, re]) => { const w = W.pruefe(f, x); if (w.ok || !re.test(w.why)) bad.push(`Erklärung zu „${x}“ (${f.a || f.wert}): ${w.why}`); });
  const enDoppelt = D.woerter.map((w) => w.en); if (uniq(enDoppelt).length !== enDoppelt.length) bad.push('Wort doppelt: ' + enDoppelt.find((x, i) => enDoppelt.indexOf(x) !== i));
  D.texte.forEach((t) => { satz('Text ' + t.titel, t.text, 'en'); if ((t.text.match(/\[[^\]]+\]/g) || []).length !== 3) bad.push('Text ohne drei Lücken: ' + t.titel); t.text.replace(/\[([^\]]+)\]/g, (m, x) => { if (!W.heisst(x) && !D.woerter.some((w) => w.en === x)) bad.push(`Text ${t.titel}: Bedeutung von ${x} fehlt`); return m; }); t.text.replace(/\b(a|an) \[([^\]]+)\]/gi, (m, a, x) => { const w = D.woerter.find((y) => y.en === x) || {}; [x].concat(w.auch || [], w.satz || []).forEach((y) => { if ((a.toLowerCase() === 'an') !== X.an(y)) bad.push(`Text ${t.titel}: „${a}“ passt nicht zu ${y}`); }); return m; }); });
  D.netze.forEach((n) => { if (n.ja.length < 5 || n.nein.length < 4 || n.ja.some((x) => n.nein.includes(x)) || uniq(n.ja.concat(n.nein)).length !== n.ja.length + n.nein.length) bad.push('Netz ' + n.id); n.ja.concat(n.nein).forEach((x) => { if (n.thema !== 'paare' && !W.heisst(x)) bad.push(`Netz ${n.id}: Bedeutung von ${x} fehlt`); }); });
  D.aeste.forEach((n) => { const l = [].concat(...n.aeste.map((a) => a.woerter)); if (uniq(l).length !== l.length) bad.push('Äste doppelt: ' + n.id); if (n.thema !== 'paare') l.forEach((x) => { if (!W.heisst(x)) bad.push(`Äste ${n.id}: Bedeutung von ${x} fehlt`); }); });
  D.paare.forEach((p) => { satz('Wendung ' + p.verb + ' ' + p.rest, p.ex, 'en'); satz('Wendung ' + p.verb, p.exDe, 'de'); if (p.no.length !== 3 || uniq(p.no).length !== 3) bad.push(`Wendung ${p.verb} ${p.rest}: drei andere Verben`); p.no.concat(Object.keys(p.nie || {})).forEach((v) => { const b = (formVon(klein(v)) || [klein(v)])[0]; if ((p.auch || []).includes(b) || gehtHier(p, b)) bad.push(`Wendung ${p.verb} ${p.rest}: ${v} ist auch richtig`); }); });
  wendungssaetze(env).forEach((x) => bad.push(x));
  // Was man heute gerade trägt, steht im present progressive (I’m wearing, nicht: I wear)
  D.texte.forEach((t) => ohne(t.text).split(/[.!?] /).forEach((x, i, l) => { if (/\btoday\b/i.test(l.slice(0, i + 1).join(' ')) && /\b(I|we|they|you) wear\b|\b(he|she) wears\b/i.test(x) && !/always|never|often|usually|every/.test(x)) bad.push(`Text ${t.titel}: „${x}“ (gerade jetzt, also mit ing)`); }));
  D.mehrzahl.forEach((m) => { if (X.mehrzahl(m.en) !== m.pl) bad.push(`Mehrzahl ${m.en}: ${m.pl}, eigene Regel ${X.mehrzahl(m.en)}`); });
  D.falsche.forEach((f) => { satz('Freund ' + f.fr, f.s1, 'en'); if (f.en) { satz('Freund ' + f.fr, f.s2, 'en'); satz('Freund ' + f.fr, f.d2, 'de'); if (f.enNo.length < 2 || f.enNo.includes(f.en) || (f.auch || []).some((x) => f.enNo.includes(x))) bad.push('Freund ' + f.fr + ': Ablenker'); } if (f.no.length < 2 || f.no.includes(f.heisst) || f.no.includes(f.de)) bad.push('Freund ' + f.fr + ': Ablenker'); });
  D.schreib.forEach((z) => { satz('Schreib ' + z.en, z.ex, 'en'); satz('Schreib ' + z.en, z.exDe, 'de'); if (z.falsche.length < 2 || z.falsche.some((x) => klein(x) === klein(z.en) || z.auch.map(klein).includes(klein(x)))) bad.push('Schreib ' + z.en + ': falsche Formen'); });
  D.gleich.concat(D.wechsel).forEach((z) => { satz('Verwechslung ' + z.id, z.ex, 'en'); satz('Verwechslung ' + z.id, z.exDe, 'de'); });
  W.FEHLER.forEach((z) => { satz('Fehlersatz ' + z.id, z.ex, 'en'); });
  uniq(W.bildNamen).forEach((b) => { if (!/<svg/.test(W.bild(b))) bad.push('Bild ' + b); });
  return bad;
}

/** ganze Wendungen in Sätzen (Stufe 8) und Verblücken (Stufe 6, 7): eigene Liste X.SATZ, dazu Regeln für alle Wendungen */
function wendungssaetze(env) {
  const { G, D, W } = env, bad = [], aufgabe = (lv, k, id) => { for (let s = 1; s < 400; s++) { const t = G.build(ID, ID + '-paare', lv, s, { id }); if (t && t.k === k && t.id === id) return t; } return null; };
  const erk = (t, g) => G.explain(t, G.check(t, [g]), [g]), offen = new Set(X.SATZ.map((z) => z[0]));
  D.paare.forEach((p) => {
    // Verblücke: wer die ganze Wendung mitschreibt, bekommt nur einen Hinweis (kein Fehlversuch, keine falsche Erklärung)
    const v = aufgabe(6, 'verb-tippen', p.id), s = aufgabe(7, 'verb-satz', p.id), form = /\[([^\]]+)\]/.exec(p.ex)[1], rest = /\{([^}]+)\}/.exec(p.ex)[1];
    if (G.check(v, [`${p.verb} ${p.rest}`]).code !== 'format' || !/nur dieses Wort in die Lücke/.test(W.pruefe(v.felder[0], `${p.verb} ${p.rest}`).why)) bad.push(`Verblücke ${p.id}: ganze Wendung ohne Hinweis`);
    if (/\] \{/.test(p.ex) && G.check(s, [`${form} ${rest}`]).code !== 'format') bad.push(`Satzlücke ${p.id}: ganze Wendung ohne Hinweis`);
    if (!/\] \{/.test(p.ex)) return;
    const t = aufgabe(8, 'wendung-satz', p.id), f = t.felder[0], nimmt = (x) => G.check(t, [x]).ok, wo = `Wendung im Satz „${t.muster}“`;
    const z = X.SATZ.find((y) => y[0] === t.muster.replace('{0}', '___'));
    if (z) { offen.delete(z[0]); z[1].forEach((x) => { if (!nimmt(x)) bad.push(`${wo}: „${x}“ abgelehnt`); }); z[2].forEach((x) => { if (nimmt(x)) bad.push(`${wo}: „${x}“ angenommen`); }); }
    // falsches Besitzwort ist falsch und wird als solches benannt
    const m = /\b(my|your|his)\b/.exec(rest);
    if (m) ['my', 'your', 'her'].filter((x) => x !== m[1]).forEach((x) => { const g = `${form} ${rest.replace(m[1], x)}`; if (nimmt(g)) bad.push(`${wo}: „${g}“ angenommen`); else if (!/^Das Verb stimmt\. .*kleine Wort/.test(erk(t, g))) bad.push(`${wo}: Erklärung zu „${g}“: ${erk(t, g)}`); });
    // fehlendes s: jede erlaubte Fassung ohne s bekommt den Hinweis auf he/she/it, nicht eine Rechtschreibmeldung
    if (X.verlangt(p.ex.split('[')[0]) === 's') [f.a].concat(f.auch).forEach((x) => { const w = x.split(' '), b = formVon(w[0]); if (!b || b[1] !== 's') return; const g = [b[0]].concat(w.slice(1)).join(' '); if (nimmt(g) || !/noch ein s\./.test(erk(t, g))) bad.push(`${wo}: Erklärung zu „${g}“: ${erk(t, g)}`); });
  });
  offen.forEach((x) => bad.push('eigene Satzliste ohne Aufgabe: ' + x));
  return bad;
}

module.exports = function props(n) {
  const env = load(), { G } = env, def = G.stations[ID], bad = env.errors.slice();
  if (!def) return { bad: bad.concat('Station fehlt'), alle: 1, count: 0, lintCount: 0, nulls: 0, kinds: [], fehler: 0 };
  daten(env).forEach((x) => bad.push('Daten: ' + x));
  const l = G.lint(def, { n: Math.min(n, 200) });
  l.bad.forEach((x) => bad.push('Rahmen: ' + x));
  const kinds = {}, sig = new Set();
  let count = 0, nulls = 0, nf = 0;
  def.skills.forEach((s) => {
    for (let lv = 1; lv <= 8; lv++) for (let i = 0; i < n; i++) {
      const seed = (i + 1) * 104729 + lv * 31 + count % 7, t = G.build(def, s.id, lv, seed), wo = `${s.id} ${lv} (${seed})`;
      if (!t) { nulls++; continue; }
      count++; kinds[t.k] = (kinds[t.k] || 0) + 1;
      let e; try { e = nachpruefen(env, t); } catch (x) { e = 'Nachprüfung bricht ab: ' + x.stack.split('\n').slice(0, 2).join(' '); }
      const f = erklaerungen(env, t); nf += f.n;
      [e, f.bad].forEach((x) => { if (x && !sig.has(t.k + x)) { sig.add(t.k + x); bad.push(`${wo} ${t.k}: ${x}`); } });
    }
  });
  if (nulls) bad.push(`Fehlversuche beim Erzeugen: ${nulls}`);
  return { bad: bad.slice(0, 80), alle: bad.length, count, lintCount: l.count, nulls, kinds: Object.entries(kinds).map(([k, v]) => `${k} ${v}`), fehler: nf };
};
module.exports.load = load;
/** verschiedene Aufgaben je Fertigkeit und Stufe: [Fertigkeit, Stufe, verschiedene Lösungsinhalte, verschiedene Aufgaben mit Ablenkern] */
module.exports.zaehlen = function (n) {
  const { G } = load(), def = G.stations[ID], rows = [];
  def.skills.forEach((s) => { for (let lv = 1; lv <= 8; lv++) { const voll = new Set(), kern = new Set(); for (let i = 0; i < n; i++) { const t = G.build(def, s.id, lv, (i + 1) * 48271 + lv); if (!t) continue; const f = G.types[t.type].solutionText(t); kern.add(t.k + '|' + [t.q, (t.zeig || []).map((z) => z.t).join(' ') || t.muster || '', f].join('|')); voll.add(t.k + '|' + t.q + '|' + JSON.stringify([t.zeig, t.muster, (t.options || t.worte || t.left || []).map((o) => o.v || o).sort()]) + '|' + f); } rows.push([s.id, lv, kern.size, voll.size]); } });
  return rows;
};
/** alle Wörter der Daten (für eine Rechtschreibprüfung von außen): { en, de } */
module.exports.woerter = function () {
  const { G } = load(), en = new Set(), de = new Set();
  const nimm = (set, s) => (s.replace(/[[\]{}]/g, '').match(/[A-Za-zÄÖÜäöüßÀ-ÿ’-]+/g) || []).forEach((w) => set.add(w));
  const misch = (s) => { let r = s; r = r.replace(/Beispiel: .*$/, (m) => { nimm(en, m.slice(10)); return ''; }).replace(/„([^“]*)“/g, ' '); nimm(de, r); };
  G.stations[ID].skills.forEach((s) => { s.levels.concat(s.card.text).forEach((x) => nimm(de, x)); for (let lv = 1; lv <= 8; lv++) for (let i = 1; i < 600; i++) { const t = G.build(ID, s.id, lv, i * 911); if (!t) continue; (t.zeig || []).forEach((z) => nimm(z.s === 'en' ? en : de, z.t)); [t.tonSol, t.muster, t.titel].forEach((x) => { if (x) nimm(en, x.replace(/\{\d\}/g, ' ')); }); (t.bank || []).forEach((x) => nimm(de, x)); misch(t.tip); misch(t.sol); misch(t.q); } });
  return { en: Array.from(en).sort(), de: Array.from(de).sort() };
};
