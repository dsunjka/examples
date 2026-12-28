/* Eigenschaftsprüfung der Station „Grammar Workshop“ (js/games/gym/e5-grammar-*.js). Läuft ganz in Node: Stationsrahmen und Station werden in
   eine eigene Umgebung mit wenigen Attrappen geladen (keine Oberfläche). Benutzt von tests/lint-e5-grammar.js und tests/suites/e5-grammar.js
   (Job „e5-grammar-logik“).
   (1) LT.gym.lint: Form, wiederholbar, Lösung angenommen, falsche Antwort abgelehnt und erklärt, Vielfalt
   (2) nachpruefen(): eigene Lösung je Aufgabenart mit tests/lib/e5-grammar-regeln.js, nur aus dem, was auf dem Schirm steht. Auswahl: ALLE
       Möglichkeiten werden bewertet, genau eine ist richtig. Bausteine: ALLE Reihenfolgen werden gebaut und mit der eigenen Wortstellungslehre
       verglichen (zu viel oder zu wenig angenommen fällt auf). Schreiben: Lang- und Kurzform, Apostroph-Arten, groß/klein, Satzzeichen
   (3) ohneFehler(): jeder als richtig geltende englische Satz (auch jede angenommene Nebenlösung) läuft durch eine kleine Fehlersuche
   (4) erklaerungen(): jede falsche Möglichkeit wird abgegeben; die Erklärung ist ein sauberer Satz, der Tipp nennt die Lösung nicht
   (5) sprache(): Frage, Ansage und Karte sind deutsch (die deutsche Stimme liest sie vor)
   (6) daten(): Regeln für die gepflegten Daten
   Ob ein Satz natürlich klingt, ob bei can/can't, must/needn't, a/the oder Fragewörtern wirklich nur eine Antwort vertretbar ist und ob die
   deutsche Bedeutung stimmt, kann ein Programm nicht prüfen: Das ist Lesearbeit (node tests/lint-e5-grammar.js --zeigen=3). */
const path = require('path');
const laden = require('./app-laden');
const X = require('./e5-grammar-regeln');

const ROOT = path.resolve(__dirname, '..', '..');
const FILES = ['_zahl', '_eingabe', '_typen', '_rahmen', 'e5-grammar-daten', 'e5-grammar-daten2', 'e5-grammar-kern', 'e5-grammar-tasks', 'e5-grammar-tasks2', 'e5-grammar'].map((f) => `js/games/gym/${f}.js`);
const ID = 'e5-grammar';

function load() {
  const errors = [];
  const window = {};
  window.LT = {
    util: { el: () => null, rand: (n) => Math.floor(Math.random() * n), clamp: (x, a, b) => Math.min(b, Math.max(a, x)) },
    k4: { MAX_LEVEL: 8, FIXED_START: {}, skillInfo: () => null, registerSkills: () => {} },
    registerGame: () => {},
  };
  const ctx = { window, console: { log: () => {}, warn: (...a) => errors.push(a.join(' ')), error: (...a) => errors.push(a.join(' ')) } };
  laden(ROOT, FILES, ctx);
  return { G: window.LT.gym, E: window.LT.gym.e5grammar, D: window.LT.gym.e5grammar.daten, errors };
}

const uniq = (l) => Array.from(new Set(l));
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const low = X.wort;
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const UNSAUBER = /undefined|NaN|\[object|null|  |\s[,.!?;:]|\.\.(?!\.)|[?!]\.|„[^“]*$|\*|~|§|\[\[|_/;
const optionen = (t) => (t.options || []).map((o) => ({ v: String(o.v), text: o.text }));
const genau = (t, ok) => { const r = optionen(t).filter((o) => ok(o.v)).map((o) => o.v); return eq(r, [String(t.a)]) ? null : `eigene Lösung ${JSON.stringify(r)}, gespeichert ${JSON.stringify(t.a)}`; };
const marke = (s) => { const m = /\[([^\]]+)\]/.exec(s); return m && m[1]; };
const nach = (s) => s.split('___')[1].trim();
const vor = (s) => s.split('___')[0].trim();

/* ======================= Fehlersuche in englischen Sätzen ======================= */
/** null oder Beschreibung eines Fehlers; arbeitet nur mit Nachbarwörtern, darum nie mit Fehlalarm bei richtigen Sätzen */
function ohneFehler(text) {
  const w = low(text).replace(/[.,!?–…:]/g, ' ').replace(/\s+/g, ' ').trim().split(' ');
  if (UNSAUBER.test(text.replace(/\[[^\]]*\]/g, 'x'))) return 'unsauber';
  for (let i = 0; i < w.length; i++) {
    const [z, a, b, c] = [w[i - 1] || '', w[i], w[i + 1] || '', w[i + 2] || ''], frage = /^(do|does|don't|doesn't|did|can|must|and|with|for|to|has|have|is|are|than|when|because|if|like|see|know|say|that)$/;
    if (a === b && !/^(do|her|that)$/.test(a)) return `doppelt: ${a}`;
    if (/^(a|an)$/.test(a) && b && !/^(few|lot|little|bit)$/.test(b) && X.artikel(b) !== a) return `${a} ${b}`;
    if (/^(he|she|it)$/.test(a) && /^(am|are|have|haven't|do|don't)$/.test(b) && !frage.test(z) && z !== 'and') return `${a} ${b}`;
    if (/^(we|they|i|you)$/.test(a) && /^(is|has|hasn't|does|doesn't|isn't)$/.test(b)) return `${a} ${b}`;
    if (/^(can|can't|must|mustn't|needn't|cannot)$/.test(a) && /^(is|has|does|to)$/.test(b)) return `${a} ${b}`;
    if (/^(do|does|don't|doesn't)$/.test(a) && /^(is|has|can)$/.test(b)) return `${a} ${b}`;
    if (/^(this|that|a|an)$/.test(a) && !/^(sheep|fish)$/.test(b) && X.person('the ' + b)[0] === 'they' && !X.verb(b) && !/^(is|has|does|was)$/.test(b) && !(a === 'that' && X.verb(z))) return `${a} ${b}`;
    if (/^(many|these|those)$/.test(a) && X.UNZAEHLBAR.includes(b)) return `${a} ${b}`;
    if (a === 'much' && !/^(is|has|does|do|are)$/.test(b) && X.person('the ' + b)[0] === 'they') return `${a} ${b}`;
    if (/^(isn't|aren't|don't|doesn't|hasn't|haven't|not|can't)$/.test(a) && /^(no|nobody|nothing|not)$/.test([b, c, w[i + 3] || ''].find((x) => /^(no|nobody|nothing|not)$/.test(x)) || '')) return 'doppelt verneint';
    if (/^(does|doesn't)$/.test(a)) { const v = w.slice(i + 1, i + 6).map((x) => X.verb(x)).find((x) => x && x.s && !/^(watch|book|smell|play)$/.test(x.v)); if (v && !/ (does|and|but|when|because|that) /.test(' ' + w.slice(i + 1).join(' ') + ' ')) return `${a} … ${X.s3(v.v)}`; }
  }
  return null;
}

/* ======================= Bausteine: alle Reihenfolgen ======================= */
function reihen(n, k) { // alle Folgen von k aus n Stellen
  let l = [[]];
  for (let i = 0; i < k; i++) l = [].concat(...l.map((x) => Array.from({ length: n }, (_, j) => j).filter((j) => !x.includes(j)).map((j) => x.concat(j))));
  return l;
}
const gemerkt = new Map();
/** gut(Folge der Texte) → true | false | null (offen gelassen). Muss mit der Prüfung der Station übereinstimmen. */
function alleReihen(G, t, gut) {
  const key = [t.k, t.loesung, t.steine.slice().sort().join('/')].join('|');
  if (gemerkt.has(key)) return gemerkt.get(key);
  // Zeit sparen: Was weder die eigene Regel erlaubt noch dieselben Wörter wie eine angenommene Lösung hat, muss die Station nicht prüfen
  const menge = (x) => low(x).replace(/[.,!?-]/g, ' ').replace(/can't|cannot/g, 'can not').replace(/n't/g, ' not').split(' ').filter(Boolean).sort().join(' '), meng = new Set(t.acc.map(menge));
  // dieselben Bausteine in anderer Folge haben dieselben Wörter: nur einmal je Auswahl bestimmen
  const auswahl = new Map(), gleicheWorte = (r, folge) => { const k = r.slice().sort().join(); if (!auswahl.has(k)) auswahl.set(k, meng.has(menge(folge.join(' ')))); return auswahl.get(k); };
  let bad = null, richtig = 0;
  for (const r of reihen(t.steine.length, t.a.length)) {
    const folge = r.map((i) => t.steine[i]), soll = gut(folge), ist = soll === false && !gleicheWorte(r, folge) ? false : G.check(t, r.map(String)).ok;
    if (ist) richtig++;
    if (soll !== null && soll !== ist) { bad = `„${folge.join(' ')}“: Station ${ist ? 'richtig' : 'falsch'}, eigene Regel ${soll ? 'richtig' : 'falsch'}`; break; }
  }
  if (!bad && !richtig) bad = 'keine Reihenfolge richtig';
  gemerkt.set(key, bad);
  return bad;
}
/** Satz mit vorangestelltem Schluss: „In the box there are no sweets“ */
const vorn = (l, ende) => (ende === '.' && /[ZP]/.test(X.art(l[l.length - 1])) && !/^(to|over there|outside)\b/.test(low(l[l.length - 1])) ? [[l[l.length - 1]].concat(l.slice(0, -1))] : []);

const DAZU = { is: "isn't", are: "aren't", am: "'m not", do: "don't", does: "doesn't", have: "haven't", has: "hasn't", can: "can't" };
/** Kurzantwort zu einer Frage: → alle richtigen (ja und nein) */
function kurz(frage) {
  const w = frage.replace(/\?.*$/, '').split(' '), aux = low(w[0]);
  let rest = w.slice(1).join(' ');
  if (/^you\b/i.test(rest) && !/^you and /i.test(rest)) rest = 'you';
  const L = /^(.*?) (got|can|behind|under|near|open|asleep|outside|a |an |the |in |at |on |two|three|four|six|eleven|seventy|forty|really|very|too|ill|tired|hungry|late|closed|yellow|green|boring|ready|scared|your new)/.exec(rest + ' ') || [];
  const v = rest.split(' ').findIndex((x, i) => i && X.verb(x) && !X.verb(x).s);
  const s = rest === 'you' ? 'you' : /^(do|does|can)$/.test(aux) ? rest.split(' ').slice(0, v).join(' ') : L[1] || rest;
  const p = s === 'you' ? ['I', 'we'] : X.person(s.replace(/^your/i, 'my'));
  const ja = [], nein = [];
  p.forEach((q) => { const a = s === 'you' && q === 'I' && aux === 'are' ? 'am' : aux; ja.push(low(`Yes, ${q} ${a}`)); nein.push(low(`No, ${q}${a === 'am' ? '' : ' '}${DAZU[a]}`)); });
  return { ja, nein, s, p, aux };
}
const auxAus = (oben) => { // Hilfsverb der Verneinung, nur aus dem bejahten Satz bestimmt
  const x = ' ' + low(oben).replace(/[.!?]/g, '') + ' ';
  return / can /.test(x) ? 'can' : / (has|have) got /.test(x) ? 'have' : / (is|am|are) /.test(x) ? 'be' : 'do';
};
const subjektVor = (s) => vor(s).replace(/^.*[.!?,] /, '');

/* ======================= Nachprüfen je Aufgabenart ======================= */
const TIER = /\b(dog|cat|horse|rabbit|hamster|parrot|lion|elephant|monkey|penguin|bird|mouse|baby|robot|ghost|dragon|bear|puppy|kitten)$/;
function nachpruefen(env, t) {
  const { G, D } = env, k = t.k;
  /* ---- Plural und Artikel ---- */
  if (k === 'plural') { const sg = /^one (.+) – /.exec(t.satz)[1]; return genau(t, (o) => o === X.plural(sg)); }
  if (k === 'plural-satz') { const sg = optionen(t).map((o) => o.v).filter((o) => X.plural(o) === t.a); return sg.length ? null : 'kein Singular dabei, eigener Plural anders'; }
  if (k === 'plural-tippen') return t.gaps.every((g) => g.a.length === 1 && g.a[0] === X.plural(g.hint)) ? null : 'eigener Plural ' + t.gaps.map((g) => X.plural(g.hint));
  if (k === 'plural-paare') { const x = t.left.find((l) => t.a[l] !== X.plural(l)); return x ? `eigener Plural ${X.plural(x)}` : null; }
  if (k === 'plural-sortieren') { const x = t.left.find((l) => t.a[l] !== (/ies$/.test(X.plural(l)) ? 'y → ies' : X.plural(l) === l + 's' ? '+ s' : '+ es')); return x ? `anders eingeordnet: ${x}` : null; }
  if (k === 'plural-fehler') { const f = low(t.worte[t.i]).replace(/[.,!?]/g, ''), soll = t.w[0]; return env.plurale.has(f) || soll === f || !env.plurale.has(low(soll)) ? `„${f}“ ist vielleicht nicht falsch` : null; }
  if (k === 'a-an') return genau(t, (o) => o === X.artikel(nach(t.satz).split(' ')[0]));
  if (k === 'a-an-sortieren') { const x = t.left.find((l) => t.a[l] !== X.artikel(l)); return x ? `anders: ${x}` : null; }
  if (k === 'a-an-fehler') { const a = X.artikel(t.worte[t.i + 1]); return low(t.worte[t.i]) !== a && t.w[0] === a ? null : 'Artikel ' + a; }
  if (k === 'artikel') { const a = X.artikel(nach(t.satz).split(' ')[0]); return /^an?$/.test(t.a) ? (t.a.toLowerCase() === a ? null : 'Artikel ' + a) : null; }
  if (k === 'umformen-plural') { const [s, n] = t.satz.split(' → '); return /\bis\b/.test(s) && !/\bare\b/.test(t.loesung) ? 'Verb nicht im Plural' : n && !new RegExp(`\\b${n}\\b`, 'i').test(t.loesung) ? 'Zahl fehlt' : null; }
  /* ---- Genitiv ---- */
  if (/^genitiv-(luecke|phrase|tippen|fehler|gehoert)$/.test(k)) {
    const [wer, was] = t.id.split(':'), soll = X.genitiv(wer, X.person(wer)[0] === 'they');
    if (k === 'genitiv-luecke') return genau(t, (o) => soll.map(low).includes(low(o)));
    if (k === 'genitiv-phrase') return genau(t, (o) => soll.some((x) => low(`${x} ${was}`) === low(o)));
    if (k === 'genitiv-fehler') { const e = soll.map((x) => low(x.split(' ').pop())); return eq(t.w.map(low).sort(), e.sort()) && !e.includes(low(t.worte[t.i])) ? null : 'eigener Genitiv ' + e; }
    const e = soll.map((x) => low(k === 'genitiv-gehoert' ? `${x} ${was}` : x)), fehlt = e.find((x) => !t.gaps[0].a.map(low).includes(x));
    return fehlt ? `„${fehlt}“ wird nicht angenommen` : t.gaps[0].a.some((x) => !e.includes(low(x))) ? 'angenommen: ' + t.gaps[0].a : null;
  }
  if (k === 'genitiv-sortieren') { const x = t.left.find((l) => t.a[l] !== (/s$/.test(l) ? (X.person(l)[0] === 'they' ? 'nur ’' : 'beides geht') : '’s')); return x ? `anders: ${x}` : null; }
  if (k === 'apostroph-s') { const r = t.satz.replace(/^.*\] ?/, ''), a = /^got\b/.test(r) ? /has/ : /^(a|an|the|at|in|on|very|really|not|too|late|ill|here|my|our|from|under|green|hungry|ready|two|three|four|five|seven|forty|seventy|open|closed|cold|tired|great|nice|funny|eleven|twelve|ten|out|asleep|raining|playing|broken|happy|angry|so|always|there|behind|over|boring|yellow|six|sleeping|reading)\b/.test(r) ? /is$/ : /Besitz/, o = optionen(t).filter((x) => a.test(x.text)); return o.length === 1 && o[0].v === String(t.a) ? null : `eigene Bestimmung ${a}: ${t.satz}`; }
  if (k === 'apostroph-fehler') return low(t.worte[t.i]).replace(/[.,!?]/g, '') === t.w[0].replace(/s$/, "'s") && X.person('the ' + t.w[0])[0] === 'they' ? null : 'kein Plural mit Apostroph';
  if (k === 'of') return genau(t, (o) => / of /.test(o) && !/ (from|by|with) /.test(o));
  if (k === 'of-fehler') return low(t.worte[t.i]) === 'from' && eq(t.w, ['of']) ? null : 'of';
  if (k === 'genitiv-umformen') return !/'/.test(t.loesung) ? 'kein Genitiv in der Lösung' : null;
  /* ---- Pronomen ---- */
  if (k === 'subjekt' || k === 'objekt' || k === 'besitzer') {
    const i = { subjekt: 0, objekt: 1, besitzer: 2 }[k], m = marke(t.satz).replace(/^And /, ''), p = X.person(m).map((x) => low(X.PRON[x][i]));
    if (k === 'subjekt' && TIER.test(low(m)) && t.a === 'It' && optionen(t).some((o) => /^(He|She)$/.test(o.v))) return `Tier oder Figur „${m}“: he und she gehen auch`;
    const r = optionen(t).filter((o) => p.includes(low(o.v))).map((o) => o.v);
    if (p.length > 1 && k !== 'subjekt') return r.includes(t.a) ? (r.length === 1 ? null : `mehrere passen: ${r}`) : `eigene Lösung ${r}`;
    if (p.length > 1) return t.a === 'It' ? null : `eigene Lösung ${r}`;
    return eq(r, [t.a]) ? null : `eigene Lösung ${r}, gespeichert ${t.a}`;
  }
  if (k === 'pronomen-text') { const p = X.person(marke(t.text)); return t.gaps.every((g) => p.some((x) => X.PRON[x].map(low).includes(low(g.a[0])))) ? null : `passt nicht zu ${marke(t.text)}`; }
  if (k === 'pronomen-fehler') { const p = X.person(t.bezug); return p.some((x) => X.PRON[x].map(low).includes(low(t.w[0]))) && low(t.worte[t.i]).replace(/[.,!?]/g, '') !== low(t.w[0]) ? null : `passt nicht zu ${t.bezug}`; }
  if (k === 'ersetzen') { const m = t.satz.match(/\[([^\]]+)\]/g).map((x) => x.slice(1, -1)), w = low(t.loesung).replace(/[.!?]/g, '').split(' '); return X.person(m[0]).some((p) => w[0] === low(X.PRON[p][0])) && X.person(m[1]).some((p) => w.slice(1).includes(low(X.PRON[p][1]))) ? null : 'eigene Pronomen ' + X.person(m[0]) + ', ' + X.person(m[1]); }
  if (k === 'zeigen' || k === 'zeigen-bild' || k === 'zeigen-fehler') {
    const s = k === 'zeigen-fehler' ? t.loesung.replace(/\b(this|that|these|those)\b/i, '___') : t.satz, r = nach(s).split(' ').slice(0, 3).map((x) => low(x).replace(/[.,!?]/g, ''));
    const viele = r.some((x) => /^(are|people|children|mice|men|women|feet|teeth|sheep|trousers)$/.test(x) || (X.person('the ' + x)[0] === 'they' && !/^(is|has|this)$/.test(x))) || /\b(are|gloves are) ___/.test(s) || /^What are ___/.test(s), ok = viele ? /^(these|those)$/ : /^(this|that)$/;
    if (k === 'zeigen-fehler') return t.w.every((x) => ok.test(low(x))) && t.w.length === 2 && !ok.test(low(t.worte[t.i]).replace(/[.,!?]/g, '')) ? null : 'Zahl passt nicht';
    if (!ok.test(low(t.a))) return 'Zahl passt nicht: ' + t.satz;
    if (k === 'zeigen' && /\bover there\b/.test(s) && !/^th(at|ose)$/.test(low(t.a))) return 'over there';
    if (k === 'zeigen' && /\bhere\b/.test(s) && !/^th(is|ese)$/.test(low(t.a))) return 'here';
    return optionen(t).filter((o) => ok.test(low(o.v))).length === 2 ? null : 'Möglichkeiten';
  }
  /* ---- Mengen ---- */
  const unz = (w) => X.UNZAEHLBAR.includes(low(w).replace(/[.,!?]/g, ''));
  if (k === 'zaehlbar') { const x = t.left.find((l) => t.a[l] !== (unz(l) ? 'much' : 'many')); return x ? `anders: ${x}` : null; }
  if (k === 'much-many') return genau(t, (o) => o === (unz(nach(t.satz).split(' ')[0]) ? 'much' : 'many'));
  if (k === 'much-many-fehler') { const n = t.worte[t.i + 1]; return t.w[0] === (unz(n) ? 'much' : 'many') && low(t.worte[t.i]) === (unz(n) ? 'many' : 'much') ? null : 'zählbar? ' + n; }
  if (k === 'some-any' || k === 'some-any-fehler') {
    const s = k === 'some-any' ? t.satz : t.loesung.replace(/\b(some|any)\b/, '___'), nein = /n['’]t\b|\bnot\b|\bnever\b/.test(s), fr = /\?$/.test(s), bitte = /^(Would you like|Can I|Can we|Can you|Could|Have some)/.test(s), a = nein || (fr && !bitte) ? 'any' : 'some';
    const w = nach(s).split(' ').slice(0, 3).map((x) => low(x).replace(/[.,!?]/g, '')), n = w.find((x) => unz(x) || X.person('the ' + x)[0] === 'they'), mehr = n && !unz(n);
    if (k === 'some-any-fehler') return t.w[0] === a && !fr ? null : 'eigene Lösung ' + a;
    if (t.a !== a) return 'eigene Lösung ' + a;
    const auch = optionen(t).map((o) => o.v).filter((o) => o !== t.a).find((o) => (o === 'many' && mehr) || (o === 'much' && n && !mehr && (nein || fr)) || (o === 'no' && !nein && !fr) || (/^(some|any)$/.test(o) && fr) || (o === 'a' && !n));
    return auch ? `„${auch}“ geht vielleicht auch (${n || 'Nomen nicht erkannt'})` : null;
  }
  if (k === 'something') { const nein = /n['’]t\b/.test(t.satz); return nein === /^any/i.test(t.a) ? (nein || !/^any/i.test(t.a) ? null : 'any ohne Verneinung') : 'eigene Regel: any- genau bei n’t'; }
  if (k === 'menge-tippen') { const g = t.gaps[0], n = t.text.split('[[0]] ')[1].split(' ')[0], a = g.a.map(low); return (a.includes('much') && !unz(n)) || (a.includes('many') && unz(n)) || (a.includes('any') && !/n't|not/.test(low(t.text))) || (a.includes('no') && /n't|not/.test(low(t.text))) ? 'passt nicht zu ' + n : null; }
  if (k === 'unzaehlbar-fehler') return unz(t.w[0]) && low(t.worte[t.i]).replace(/[.,!?]/g, '') === t.w[0] + 's' ? null : 'nicht unzählbar: ' + t.w[0];
  /* ---- Verben ---- */
  if (k === 'be' || k === 'have-got' || k === 'be-oder-have') {
    const s = subjektVor(t.satz), b = X.beForm(s), h = X.haveForm(s) + ' got';
    if (k === 'be') return genau(t, (o) => o === b);
    return t.a === (/got/.test(t.a) ? h : b) && optionen(t).filter((o) => o.v === b || o.v === h).length <= 2 && (/got/.test(t.a) || !/^(a|an|two|three|blue|long) /.test(nach(t.satz)) || /years old|swimmer|clown|teacher/.test(t.satz)) ? null : `eigene Formen ${b}, ${h}`;
  }
  if (/^(be|have|can)-fehler$/.test(k)) { const s = t.worte.slice(0, t.i).join(' ').replace(/ can$/, ''), f = low(t.worte[t.i]), a = k === 'be-fehler' ? X.beForm(s) : k === 'have-fehler' ? X.haveForm(s) : (X.verb(f) || {}).v; return t.w[0] === a && f !== a ? null : 'eigene Form ' + a; }
  if (k === 'be-statt-have') { const s = t.worte.slice(0, t.i).join(' '), a = X.beForm(s); return t.w[0] === a && low(t.worte[t.i]) === X.haveForm(s) ? null : 'eigene Form ' + a; }
  if (k === 'to-zuviel') return low(t.worte[t.i]) === 'to' && /^(can|must|mustn't|can't|needn't)$/.test(low(t.worte[t.i - 1])) && t.worte.filter((w, i) => low(w) === 'to' && /^(can|must|mustn't|can't|needn't)$/.test(low(t.worte[i - 1] || ''))).length === 1 ? null : 'to';
  if (k === 'can-form') return genau(t, (o) => { const v = X.verb(o); return !!v && !v.s; });
  if (k === 'can-cant' || k === 'must') return optionen(t).length === (k === 'must' ? 3 : 2) && optionen(t).some((o) => o.v === t.a) ? null : 'Möglichkeiten';
  if (k === 'verben-text') return null; // Formen: ohneFehler über alle Lösungen
  if (k === 'must-umformen') return /^You (must|mustn't|needn't) /.test(t.loesung) && /necessary|have to|need/.test(t.satz) === /needn't/.test(t.loesung) && X.verb(t.loesung.split(' ')[2].replace(/[.!]/, '')) !== undefined ? null : 'Umformung';
  if (k === 'subjekt-tauschen') return low(t.loesung).startsWith(low(t.neu)) ? null : 'neues Subjekt fehlt';
  /* ---- Satzbau ---- */
  if (k === 'haeufigkeit') { const w = t.worte.map((x) => low(x).replace(/[.!]/g, '')), b = w.findIndex((x) => /^(am|is|are)$/.test(x)); return b >= 0 ? (t.a === b + 1 ? null : 'nach be') : (X.verb(w[t.a]) && t.a > 0 && !w.slice(1, t.a).some((x) => { const v = X.verb(x); return v && v.s; }) ? null : 'vor dem Vollverb'); }
  if (k === 'haeufigkeit-tippen') { const w = low(t.loesung).replace(/[.!]/g, '').split(' '), i = w.indexOf(t.neu), be = /^(am|is|are)$/; return be.test(w[i - 1]) || (X.verb(w[i + 1]) && !w.some((x) => be.test(x))) ? null : 'Stelle'; }
  if (k === 'satz-waehlen' || k === 'langer-satz-waehlen') {
    const e = env.eintrag(t), st = e.teile;
    const zerlegt = (s) => { const x = ' ' + low(s).replace(/[.!?]$/, '') + ' ', p = st.map((c) => [x.indexOf(` ${low(c)} `), c]); return p.some((y) => y[0] < 0) ? null : p.sort((a, b) => a[0] - b[0]).map((y) => y[1]); };
    return genau(t, (o) => { const z = zerlegt(o); return !!z && X.satzOk(z, e.s, 'aussage', { tun: e.teile.some((x) => /^(do|does)$/.test(x)) }) === true; });
  }
  /* ---- Bausteine ---- */
  if (t.type === 'e5-grammar-bauen') {
    const richtig = t.a.map((i) => t.steine[i]), gleich = (x, y) => low(x.join(' ')) === low(y.join(' '));
    if (/^(satz-bauen|ort-vor-zeit|langer-satz|be-bauen|have-bauen|can-bauen|verneinung-bauen|frage-bauen|w-frage-bauen)$/.test(k)) {
      let s, be, form = 'aussage';
      const beIdx = richtig.findIndex((x) => /^(is|are|am|isn't|aren't|am not)$/.test(x));
      if (k === 'verneinung-bauen') { form = 'nein'; s = richtig.find((x) => low(t.oben).startsWith(low(x))); } else if (k === 'frage-bauen') { form = 'frage'; s = richtig[1]; be = richtig.slice(2); } else if (k === 'w-frage-bauen') { form = richtig[0] === 'who' && !(/^(do|does|is|are)$/.test(richtig[1]) && (/^(is|are)$/.test(richtig[1]) || X.verb(richtig[3] || ''))) ? 'wer' : richtig[0] === 'who' && /^(is|are)$/.test(richtig[1]) ? 'offen' : 'w'; s = richtig[2]; } else s = richtig[0];
      if (!s) return 'Subjekt nicht erkannt';
      if (beIdx >= 0 && !be) be = richtig.slice(beIdx + 1);
      if (form === 'wer') s = 'who';
      const o = { streng: k === 'ort-vor-zeit' || k === 'langer-satz', be, tun: richtig.slice(form === 'aussage' ? 0 : 1).some((x, i) => /^(do|does)$/.test(x) && (form !== 'w' || i > 0)) };
      if (form === 'offen' || (form === 'w' && beIdx >= 0)) return alleReihen(G, t, (f) => gleich(f, richtig));
      if (form === 'w') return alleReihen(G, t, (f) => (f[0] !== richtig[0] || (f.length > 1 && f.slice(1).some((x) => /^(who|what|where|when|how often|what time)$/.test(x))) ? false : /^how many/.test(f[0]) ? gleich(f, richtig) : X.satzOk(f.slice(1).concat(/^(what|who)$/.test(f[0]) ? [] : []), s, 'frage', o)));
      return alleReihen(G, t, (f) => X.satzOk(f, s, form, o));
    }
    const erlaubt = [richtig].concat(k === 'saetze-verbinden' ? [] : vorn(richtig, t.ende));
    if (k === 'saetze-verbinden') {
      const i = richtig.findIndex((x) => /^(because|when|that|but|so)$/.test(x)), [h, c, n] = [richtig.slice(0, i), richtig[i], richtig.slice(i + 1)];
      if (/^(because|when)$/.test(c)) { erlaubt.push([c].concat(n, h)); if (/^(he|she|it)$/.test(n[0]) && X.person(h[0]).includes(n[0])) erlaubt.push([c, h[0]].concat(n.slice(1), n[0], h.slice(1))); if (h[2] === 'this film') erlaubt.push([c, 'this film'].concat(n.slice(1), h.slice(0, 2), n[0])); }
      return alleReihen(G, t, (f) => erlaubt.some((x) => gleich(x, f)));
    }
    if (k === 'of-bauen') { // hier vollständig: please vorn, hinten oder hinter „can I“, now vorn, hinten oder hinter be, Ort und Zweck vorn (nicht in Fragen)
      erlaubt.length = 1;
      const last = low(richtig[richtig.length - 1]), rest = richtig.slice(0, -1), hinter = [rest[0], richtig[richtig.length - 1]].concat(rest.slice(1));
      if (last === 'please') { erlaubt.push([richtig[richtig.length - 1]].concat(rest)); if (/^can i$/.test(low(rest[0]))) erlaubt.push(hinter); }
      if (last === 'now') { erlaubt.push([richtig[richtig.length - 1]].concat(rest)); erlaubt.push(hinter); }
      if (/^(for|in|at) /.test(last) && t.ende !== '?' && !/of$/.test(low(rest[rest.length - 1]))) erlaubt.push([richtig[richtig.length - 1]].concat(rest));
      return alleReihen(G, t, (f) => erlaubt.some((x) => gleich(x, f)));
    }
    // übrige: die Lösung, Ort/Zeit/please vorn; weitere stehen einzeln in den Daten und werden hier nur gegen Fehler geprüft
    return alleReihen(G, t, (f) => (erlaubt.some((x) => gleich(x, f)) ? (gleich(richtig, f) ? true : null) : null)) || t.acc.map((x) => ohneFehler(x)).find(Boolean) || null;
  }
  /* ---- Verneinung, Befehle ---- */
  if (k === 'befehl') { const nein = /\b(nicht|kein|keine|keinen|nichts)\b/i.test(t.de); return genau(t, (o) => { const w = low(o).replace(/[.!]/g, '').split(' '), v = w[0] === "don't" ? w[1] : w[0]; return (w[0] === "don't") === nein && (v === 'be' || (!!X.verb(v) && !X.verb(v).s)); }); }
  if (k === 'verneinen-waehlen' || k === 'verneinung-tippen' || k === 'verneinung-fehler') {
    const oben = t.oben, art = oben ? auxAus(oben) : null;
    if (k === 'verneinung-tippen') { const h = /be$/.test(t.gaps[0].hint) ? 'be' : /got$/.test(t.gaps[0].hint) ? 'have' : /can$/.test(t.gaps[0].hint) ? 'can' : 'do', s = t.text.split(' [[0]]')[0], v = t.gaps[0].hint.split('/').pop().trim(); const soll = h === 'be' ? { is: "isn't", are: "aren't", am: 'am not' }[X.beForm(s)] : h === 'have' ? X.haveForm(s) + "n't got" : h === 'can' ? "can't" : X.doForm(s) + "n't " + v; return t.gaps[0].a.map(low).includes(soll) || t.gaps[0].a.some((x) => low(x).startsWith(soll)) ? null : `eigene Form ${soll}, Station ${t.gaps[0].a}`; }
    const s = k === 'verneinen-waehlen' ? vor(t.satz) : null;
    const soll = (sub) => ({ be: { is: "isn't", are: "aren't", am: 'am not' }[X.beForm(sub)], have: X.haveForm(sub) + "n't", can: "can't", do: X.doForm(sub) + "n't" }[art]);
    if (s) return genau(t, (o) => low(o).split(' ')[0] === soll(s).split(' ')[0] && (low(o).split(' ').length === 1 || low(o) === soll(s) || (art === 'do' && !!X.verb(low(o).split(' ')[1]) && !X.verb(low(o).split(' ')[1]).s && low(o).split(' ').length <= 3)));
    const w = low(t.loesung), sub = Object.keys({}).length ? '' : w.split(/ (?:isn't|aren't|am not|hasn't|haven't|can't|don't|doesn't)\b/)[0]; return w.includes(` ${soll(sub)}`) && low(oben).startsWith(sub) ? null : `eigene Form ${soll(sub)}`;
  }
  if (k === 'satz-verneinen') { const x = low(t.loesung), a = auxAus(t.satz), s = x.split(/ (?:isn't|aren't|'?i'm not|am not|hasn't|haven't|can't|don't|doesn't)\b/)[0]; if (/^i'm not/.test(x)) return a === 'be' ? null : 'be'; const soll = { be: X.beForm(s) + "n't", have: X.haveForm(s) + "n't", can: "can't", do: X.doForm(s) + "n't" }[a]; return x.startsWith(`${s} ${soll}`) && low(t.satz).startsWith(s) ? null : `eigene Form ${soll}`; }
  if (k === 'verbot') { const v = low(t.satz).replace(/^you mustn't /, '').replace(/[.!]$/, ''); return low(t.loesung).replace(/[.!]$/, '') === `don't ${v}` ? null : 'Verbot'; }
  if (k === 'menge-verneinen') return /n't .*\bany\b/.test(low(t.loesung)) && /\bsome\b/.test(t.satz) ? null : 'any fehlt';
  /* ---- Fragen ---- */
  if (k === 'kurzantwort') { const r = kurz(t.satz), gut = r.ja.concat(r.nein); return optionen(t).some((o) => /'s not|'re not/.test(low(o.v))) ? 'he’s not als Ablenker' : genau(t, (o) => gut.includes(low(o).replace(/\.$/, ''))); }
  if (k === 'kurzantwort-fehler') { const [f, a] = t.loesung.split(' – '), r = kurz(f); return r.ja.concat(r.nein).includes(low(a).replace(/\.$/, '')) ? null : `eigene Antwort ${r.ja}`; }
  if (k === 'frage-und-antwort') { const [f, a] = t.text.replace('[[0]]', cap(t.gaps[0].a[0])).split(' – '), r = kurz(f), ganz = low(a).replace(/\.$/, '').replace('[[1]]', low(t.gaps[1].a[0])); return r.ja.concat(r.nein).includes(ganz) ? null : `eigene Antwort ${r.ja} / ${r.nein}, Station ${ganz}`; }
  if (k === 'frage-fehler') { const w = low(t.loesung), r = kurz(t.loesung), a = auxAus(t.oben), soll = { be: X.beForm(r.s), have: X.haveForm(r.s === 'you' ? 'you' : r.s), can: 'can', do: X.doForm(r.s) }[a]; return w.split(' ')[0] === soll ? null : `eigene Form ${soll} (${r.s})`; }
  if (k === 'frage-antwort') return uniq(t.left.map((x) => low(x).split(' ').slice(0, 2).join(' '))).length === t.left.length && uniq(Object.values(t.a)).length === t.left.length ? null : 'nicht eindeutig';
  if (k === 'fragewort') return optionen(t).filter((o) => o.v === t.a).length === 1 ? null : 'Möglichkeiten';
  if (/^(w-frage-tippen|how-many|verbinden-tippen)$/.test(k)) return k === 'verbinden-tippen' ? verbinden(env, t) : /^(who|what|where|when|how|whose|which)\b/.test(low(t.loesung)) && /\?$/.test(t.loesung) && marke(t.satz) ? null : 'Fragewort';
  return 'unbekannte Aufgabenart ' + k;
}

/* ======================= Schreibweisen ======================= */
const LANG = [[/\bcan't\b/g, 'cannot'], [/\bcan't\b/g, 'can not'], [/(is|are|do|does|has|have|must|need)n't\b/g, '$1 not'], [/\bI'm\b/g, 'I am'], [/'re\b/g, ' are'], [/\b(is|are|do|does|has|have) not\b/g, "$1n't"], [/\bcannot\b/g, "can't"], [/\b(he|she|it) is\b/gi, "$1's"], [/\b(he|she|it) has got\b/gi, "$1's got"], [/\b(we|you|they) are\b/gi, "$1're"], [/\b(I|we|you|they) have got\b/gi, "$1've got"], [/\bI am\b/g, "I'm"], [/\bcolour/g, 'color'], [/\bfavourite/g, 'favorite'], [/\bneighbour/g, 'neighbor'], [/\bmum\b/g, 'mom'], [/\bpractis/g, 'practic']];
/** Sätze verbinden (Stufe 8): Bindewort nur aus dem Deutschen, Verb nur in der Grundform; beides muss das Kind selbst finden */
function verbinden({ G }, t) {
  const de = low(t.de), k = [[/\bweil\b/, 'because', 'as'], [/\bwenn\b/, 'when', 'if'], [/\bdass\b/, 'that', ''], [/\baber\b/, 'but', ''], [/\balso\b/, 'so', '']].find((x) => x[0].test(de)), l = low(t.loesung);
  if (!k || !l.includes(` ${k[1]} `)) return 'Bindewort passt nicht zum deutschen Satz';
  if (t.neu || low(t.satz).split(' + ')[1].includes(k[1] + ' ')) return 'Bindewort steht schon da';
  const m = /\+ (.+?) \((?:not \/ )?([a-z ]+)\)/.exec(t.satz);
  if (!m) return 'kein Verb in Klammern';
  const g = m[2], s = m[1], soll = g === 'be' ? X.beForm(s) : g === 'have got' ? X.haveForm(s) : g === 'can' ? 'can' : X.dritte(s) ? X.s3(g) : g;
  if (!l.includes(low(` ${s} ${soll}`))) return `eigene Form ${soll}`;
  const nimmt = (x) => G.check(t, x).ok, statt = (x) => t.loesung.replace(new RegExp(',? ' + k[1] + ' '), x ? ` ${x} ` : ' ');
  if (k[2] && !nimmt(statt(k[2]))) return `„${k[2]}“ abgelehnt`;
  if (k[1] === 'that' && !nimmt(statt(''))) return 'ohne that abgelehnt';
  for (const x of ['and', 'or', k[1] === 'but' ? 'because' : 'but']) { const y = statt(x); if (nimmt(y)) return `„${x}“ angenommen`; if (!/heißt „/.test(G.explain(t, G.check(t, y), y))) return `falsches Bindewort nicht erklärt: ${y}`; }
  if (k[1] !== 'that') { const y = statt(''), e = G.explain(t, G.check(t, y), y); if (nimmt(y) || !/fehlt noch das Bindewort/.test(e)) return 'fehlendes Bindewort: ' + e; }
  return null;
}
/** Ein richtig geschriebenes, aber hier falsches Wort darf nie als Schreibfehler erklärt werden (eigene Liste) */
const ECHT = 'any some many much no a few lots of|a lot of|those|these|this|that|have|has|is|are|do|does|not'.replace('any some many much no a few lots of', 'any|some|many|much|no|a few|lots of').split('|');
/** Einzelfälle, die beim Lesen aufgefallen sind: Annahme und Erklärung je Aufgabenart */
function einzelfaelle(G, t) {
  const sol = G.types[t.type].solution(t), er = (g) => { const r = G.check(t, g); return r.ok ? null : G.explain(t, r, g); }, nimmt = (g) => G.check(t, g).ok, nein = (s) => /n['’]t\b/.test(s);
  if (t.type === 'e5-grammar-luecken' || (t.type === 'e5-grammar-fehler' && t.tippen)) {
    const gib = (x) => (t.gaps ? [x].concat(sol.slice(1)) : [String(t.i), x]);
    for (const x of ECHT) { const e = er(gib(x)); if (e && /Schreibung/.test(e)) return `„${x}“ als Schreibfehler erklärt: ${e}`; }
  }
  if (t.k === 'umformen-plural' && / these /i.test(' ' + t.loesung)) { const x = t.loesung.replace(/These/, 'Those'), e = er(x); if (!e || /Schreibung/.test(e) || !/those/.test(e)) return 'those statt these: ' + e; }
  if (t.k === 'menge-tippen') {
    const cue = t.gaps[0].hint, n = /Kann man „([^“]+)“/.exec(t.tip), noun = n && n[1].split(' ').pop();
    if (n && !X.UNZAEHLBAR.includes(noun) && X.person('the ' + noun)[0] !== 'they') return `„${n[1]}“ ist nicht das Nomen`;
    for (const x of ['much', 'many', 'some', 'any', 'no', 'a few', 'a lot of']) { const e = er([x]); if (!e) continue; if (!/^viel/.test(cue) && /zählbar|im Plural/.test(e)) return `gesucht „${cue}“, „${x}“: ${e}`; if (/^viel/.test(cue) && /^(some|any|no|a few)$/.test(x) && !/heißt/.test(e)) return `gesucht „${cue}“, „${x}“: ${e}`; }
  }
  if (t.k === 'some-any-fehler') { const e = er([String(t.i), 'no']); if (/n’t/.test(e || '') !== nein(t.loesung)) return `no in „${t.loesung}“: ${e}`; }
  if (t.k === 'much-many-fehler' && nein(t.loesung) && !/\bnicht (mehr )?viel/.test(t.de || '')) return 'verneinter Satz ohne deutschen Satz: any wäre auch richtig';
  if (t.k === 'verneinung-tippen') { if (!/simple present/.test(t.q)) return 'Zeitform nicht genannt'; const e = er(["didn't leave"]); if (!/Vergangenheit/.test(e || '')) return `didn’t: ${e}`; }
  if (t.k === 'satz-verneinen' && /don't/.test(t.loesung) && !/ (get up|do) /.test(t.loesung)) { const x = t.loesung.replace(/don't (\w+)/, (m, v) => `don't ${X.s3(v)}`), e = er(x); if (!/Grundform/.test(e || '')) return `„${x}“: ${e}`; }
  if (t.k === 'kurzantwort' && /^No/.test(t.a) && /spiders|giraffes|penguins|kangaroos|bats|owls|hedgehogs|parrots|\bcats\b|elephants/.test(t.satz)) return `Tatsache verneint: ${t.satz} ${t.a}`;
  if (t.k === 'w-frage-tippen') {
    const m = /\b(\w+) (?:[\w' ]+ )?\[to [^\]]+\](.*)\.$/.exec(t.satz);
    if (m) { const [, zeit] = /\](.*)\.$/.exec(t.satz), x = t.loesung.replace('?', ''), y = zeit && x.endsWith(zeit) ? x.slice(0, -zeit.length) + ' to' + zeit : x + ' to'; if (!nimmt(y)) return `„${y}“ abgelehnt`; }
  }
  if (t.k === 'how-many' && /^There/.test(t.satz)) { const x = /^How many \w+ are there/.exec(t.loesung)[0]; if (!nimmt(x)) return `„${x}“ abgelehnt`; }
  if (/^genitiv-(phrase|luecke)$/.test(t.k)) for (const o of optionen(t)) { const w = (/([\w’']+)['’]s\b/.exec(o.v) || [])[1], pl = t.id.split(':')[0]; if (w && /s$/.test(pl) && X.person(pl)[0] === 'they' && X.plural(w) !== pl.split(' ').pop()) return `„${o.v}“: „${w}“ ist keine Einzahl von „${pl}“`; }
  if (/^(zaehlbar|much-many)$/.test(t.k)) { const e = JSON.stringify([t.why, t.options, t.sol]); if (/„(money|luggage)“[^"]*anders als/.test(e)) return 'Geld und Gepäck zählt man auch im Deutschen nicht'; }
  return null;
}
/** übliche Schreibweisen derselben Antwort, alle müssen gelten */
function schreibweisen(s) {
  const l = [s, s.replace(/'/g, '’'), s.replace(/'/g, '´'), s.toLowerCase(), s.toUpperCase(), s.replace(/[.!?]$/, ''), `  ${s.replace(/ /g, '  ')} `, s.replace(/,/g, '')];
  LANG.forEach(([a, b]) => { const x = s.replace(a, b); if (x !== s && !/(can|am|may)n't/.test(x) && !/^(who|what|where|when)[^ ]* .*'s\b/i.test(x)) { l.push(x); l.push(x.replace(/'/g, '’')); } });
  return uniq(l);
}
function schreibpruefung(G, t) {
  if (t.type === 'e5-grammar-tippen') {
    const f = schreibweisen(t.loesung).find((x) => !G.check(t, x).ok);
    if (f) return `„${f}“ wird abgelehnt`;
    const ohne = t.loesung.replace(/([a-z])'(t|s|re|m|ve)\b/gi, '$1$2').replace(/s' /g, 's ');
    if (ohne !== t.loesung) { const r = G.check(t, ohne); if (r.ok) return 'ohne Apostroph angenommen'; const e = G.explain(t, r, ohne); if (!/Apostroph/.test(e)) return `Apostroph fehlt, Erklärung: ${e}`; }
    const w = t.loesung.replace(/[.!?]$/, '').split(' ');
    for (const x of [w.slice(1).join(' '), w.slice(0, -1).join(' '), w.concat('banana').join(' '), w.slice().reverse().join(' ')]) if (G.check(t, x).ok && !t.acc.map(low).some((a) => low(a).replace(/[.,!?]/g, '') === low(x))) return `„${x}“ wird angenommen`;
  }
  if (t.type === 'e5-grammar-luecken' || (t.type === 'e5-grammar-fehler' && t.tippen)) {
    const gut = t.gaps ? t.gaps.map((g) => g.a) : [t.w], sol = G.types[t.type].solution(t);
    const gib = (i, x) => (t.gaps ? sol.map((y, j) => (j === i ? x : y)) : [String(t.i), x]);
    for (let i = 0; i < gut.length; i++) {
      for (const a of gut[i]) { const f = schreibweisen(a).filter((x) => !/'s$/.test(x) || /'s$/.test(a)).find((x) => !G.check(t, gib(i, x)).ok); if (f) return `„${f}“ wird abgelehnt`; }
      if (/'/.test(gut[i][0])) { const x = gut[i][0].replace(/'/g, ''), r = G.check(t, gib(i, x)); if (r.ok) return `„${x}“ ohne Apostroph angenommen`; const e = G.explain(t, r, gib(i, x)); if (!/Apostroph|’|falsche Wort|Mehrzahl|Plural|Besitzer/.test(e)) return `Apostroph fehlt: ${e}`; }
    }
  }
  return null;
}

/* ======================= Erklärungen, Sprache ======================= */
function fehler(G, t) {
  const sol = G.types[t.type].solution(t), w = [G.types[t.type].wrong(t)];
  if (t.options) optionen(t).forEach((o) => { if (o.v !== String(t.a)) w.push(o.v); });
  if (t.type === 'match') t.left.forEach((l) => t.right.forEach((r) => { if (r !== t.a[l]) w.push(Object.assign({}, t.a, { [l]: r })); }));
  if (t.type === 'e5-grammar-stelle') for (let i = 0; i <= t.worte.length; i++) w.push(String(i));
  if (t.type === 'e5-grammar-fehler') { t.worte.forEach((_, i) => { if (i !== t.i) w.push(t.tippen ? [String(i), 'xyz'] : [String(i)]); }); if (t.tippen) [t.worte[t.i].replace(/[.,!?]/g, ''), 'the', 'is', 'not', 'does', 'them', 'much', 'any'].forEach((x) => w.push([String(t.i), x])); }
  if (t.type === 'e5-grammar-luecken') t.gaps.forEach((g, i) => { [g.hint || 'the', 'is', 'the', 'does', "it's", 'dogs', 'much', 'xyz', "don't go", "doesn't go"].forEach((x) => w.push(sol.map((y, j) => (i === j ? x : y)))); });
  if (t.type === 'e5-grammar-bauen') { for (let i = 0; i < sol.length - 1; i++) { const x = sol.slice(); [x[i], x[i + 1]] = [x[i + 1], x[i]]; w.push(x); } t.steine.forEach((_, j) => { if (!t.a.includes(j)) sol.forEach((_x, i) => w.push(sol.map((y, n) => (n === i ? String(j) : y)))); }); }
  if (t.type === 'e5-grammar-tippen') {
    const s = t.loesung.replace(/[.!?]$/, ''), x = s.split(' ');
    for (let i = 0; i < x.length; i++) { w.push(x.filter((_, j) => j !== i).join(' ')); if (i) { const y = x.slice(); [y[i - 1], y[i]] = [y[i], y[i - 1]]; w.push(y.join(' ')); } w.push(x.map((y, j) => (j === i ? y.replace(/(,?)$/, 's$1') : y)).join(' ')); }
    w.push(t.satz ? t.satz.replace(/[[\]]/g, '') : 'yes', 'xyz', s.replace(/doesn't/, "don't"), s.replace(/don't/, "doesn't"), s.replace(/n't/, ''), s.replace(/^(?:Don't|Do not) /, 'Never '), s + ' ' + s);
  }
  return w;
}
const ENGL = /(^|[^a-zäöüß])(the|is|are|do|does|don't|doesn't|have|has|got|can|can't|must|mustn't|needn't|some|any|much|many|of|and|you|my|your|not|because|how|who|what|where|when|this|that|these|those|he|she|they)($|[^a-zäöüß])/i;
function sprache(t) {
  const s = t.say || t.q;
  if (ENGL.test(s)) return `englisches Wort in der Ansage: ${s}`;
  return null;
}
/** Aussagen der Erklärung, die sich am Text des Kindes prüfen lassen */
function behauptung(t, g, e) {
  const text = low(t.type === 'e5-grammar-bauen' ? g.map((i) => t.steine[Number(i)]).join(' ') : [].concat(g).join(' ')).replace(/[.,!?]/g, '').replace(/-/g, ' ');
  const m = /^In deinem Satz fehlt das (?:Wort|Bindewort) „([^“]+)“/.exec(e);
  if (m && (' ' + text + ' ').includes(` ${low(m[1])} `)) return `„${m[1]}“ steht aber da`;
  if (/noch nicht verneint/.test(e) && /n't|\bnot\b|\bno\b/.test(text)) return 'ist aber verneint';
  if (/kein Verbot/.test(e) && /n't|\bnot\b|\bnever\b/.test(text)) return 'ist aber ein Verbot';
  if (/^Alle Wörter (stimmen|sind richtig)/.test(e) && /tippen|bauen/.test(t.type)) { const srt = (s) => low(s).replace(/[.,!?]/g, '').replace(/-/g, ' ').replace(/can't|cannot/g, 'can not').replace(/n't/g, ' not').replace(/'m\b/g, ' am').replace(/'re\b/g, ' are').replace(/'s got/g, ' has got').split(' ').sort().join(' '); if (!t.acc.some((a) => srt(a) === srt(text))) return 'es stimmen aber nicht alle Wörter'; }
  const p = /^„([^“]+)“ (?:passt an dieser Stelle nicht|ist hier zu viel)/.exec(e);
  if (p && t.type === 'e5-grammar-tippen' && !String(g).includes(p[1]) && !/['’]/.test(String(g))) return `„${p[1]}“ steht so nicht im Text des Kindes`;
  if (p && !(' ' + text + ' ').includes(` ${low(p[1])} `) && !/n't|'/.test(text)) return `„${p[1]}“ hat das Kind gar nicht geschrieben`;
  return null;
}
function erklaerungen(G, t) {
  let n = 0;
  for (const g of fehler(G, t)) {
    const r = G.check(t, g);
    if (r.ok || r.code === 'leer') continue;
    const e = G.explain(t, r, g); n++;
    if (typeof e !== 'string' || e.length < 12 || e.length > 420 || UNSAUBER.test(e) || !(/^[A-ZÄÖÜ„(-]/.test(e) || /^(from|with|by|mustn’t|needn’t|can’t|some|any|much|many|not|be|have|has|do|does|can|must|this|that|these|those|he|she|it|of|a|an|nobody|no)\b/.test(e)) || /'/.test(e) || /^„[^“]+“ (Zu|Dazu) /.test(e)) return { n, bad: `Erklärung zu ${JSON.stringify(g)}: ${JSON.stringify(e)}` };
    const b = behauptung(t, g, e);
    if (b) return { n, bad: `${b}: ${JSON.stringify(g)} ${JSON.stringify(e)}` };
  }
  if (!n) return { n, bad: 'kein Fehler nachstellbar' };
  for (const f of ['q', 'tip', 'sol']) if (UNSAUBER.test(t[f]) || /'/.test(t[f])) return { n, bad: `Text ${f}: ${t[f]}` };
  const o = optionen(t).map((x) => x.text), a = (optionen(t).find((x) => x.v === String(t.a)) || {}).text;
  const drin = (w) => new RegExp('(^|[^a-zäöüß])' + w.replace(/'/g, '’').replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '($|[^a-zäöüß])', 'i').test(t.tip.replace(/„(on|in|of)“/g, ''));
  if (a && !/^an?$/.test(a) && drin(a) && !o.some((x) => x !== a && drin(x))) return { n, bad: `Tipp verrät die Lösung „${a}“: ${t.tip}` };
  const getippt = t.gaps ? [].concat(...t.gaps.map((g) => g.a)) : t.type === 'e5-grammar-fehler' ? t.w || [] : [];
  const verraten = getippt.find((x) => x.length > 1 && drin(x));
  if (verraten && !/Grundform|Hilfsverb/.test(t.tip) && (t.tip.match(/\b(much|many|some|any|a|an|his|her|do|does)\b/g) || []).length < 2) return { n, bad: `Tipp verrät „${verraten}“: ${t.tip}` };
  return { n, bad: null };
}
/** alle englischen Sätze, die als richtig gelten */
function richtige(G, t) {
  const l = [].concat(t.acc || [], t.loesung || [], t.en || [], t.enL || []);
  if (t.satz && t.satz.includes('___') && !/apostroph/.test(t.k) && t.a !== 'kein Artikel') l.push(t.satz.replace('___', optionen(t).length ? String(t.a) : ''));
  if (t.oben) l.push(t.oben);
  if (t.type === 'match' && t.k === 'frage-antwort') l.push(...t.left, ...Object.values(t.a));
  return l;
}

/** Regeln für die gepflegten Daten */
function daten({ D, E }) {
  const bad = [];
  Object.entries(D).forEach(([n, l]) => {
    if (!Array.isArray(l)) return;
    const h = l.map((x) => (typeof x === 'string' ? x : JSON.stringify(x)));
    if (uniq(h).length !== h.length) bad.push(`${n}: doppelte Zeile`);
    const s = l.map((x) => x && (x.satz || x.bau || x.text)).filter(Boolean).map((x) => low(x).replace(/\W/g, ''));
    if (n !== 'of' && uniq(s).length !== s.length) bad.push(`${n}: doppelter Satz ${s.find((x, i) => s.indexOf(x) !== i)}`);
    l.forEach((x) => { if (x && typeof x === 'object') Object.entries(x).forEach(([f, v]) => { if (typeof v === 'string' && (/[’‘]/.test(v) && f !== 'de' || /  |\s$|^\s/.test(v))) bad.push(`${n}.${f}: Zeichen in „${v}“`); }); if (x && x.de && ENGL.test(x.de) && !/^(sag|so)/i.test(x.de)) bad.push(`${n}: englisches Wort im deutschen Satz: ${x.de}`); });
  });
  D.nomen.forEach((e) => { if (X.plural(e.sg) !== e.pl) bad.push(`Plural ${e.sg}: ${e.pl}, Regel ${X.plural(e.sg)}`); if (X.DOPPELT.includes(e.sg)) bad.push(`${e.sg} hat zwei Plurale`); E.falschePlurale(e).forEach((f) => { if (f === e.pl || f === e.sg) bad.push(`falscher Plural ${f} ist richtig`); }); });
  D.zaehlbar.forEach((w) => { if (X.UNZAEHLBAR.includes(w) || X.person('the ' + w)[0] !== 'they') bad.push('zählbar? ' + w); });
  D.unzaehlbar.forEach((w) => { if (!X.UNZAEHLBAR.includes(w)) bad.push('nicht zählbar? ' + w); });
  D.aan.forEach((e) => { if (X.artikel(e.wort) !== e.a) bad.push('a/an: ' + e.satz); });
  ['tun', 'sein', 'haben', 'koennen'].forEach((n) => { const ids = D[n].map((e) => e.id); if (uniq(ids).length !== ids.length) bad.push(n + ': doppelte Kennung'); D[n].forEach((e) => { const p = X.person(e.s), q = E.pr(e); if (!q.some((x) => p.includes(x)) && !(q.includes('it') && TIER.test(low(e.s)))) bad.push(`${n} ${e.id}: Person ${q}, eigene ${p}`); if (e.v && n === 'tun' && E.s3(e.v) !== X.s3(e.v)) bad.push(`${e.v}: ${E.s3(e.v)}`); }); });
  return bad;
}

function umgebung() {
  const env = load(), { D } = env;
  env.plurale = new Set(D.nomen.map((e) => low(e.pl)));
  /** Bausteine des Satzes hinter einer Auswahl „welcher Satz ist richtig“ */
  env.eintrag = (t) => {
    if (t.k === 'langer-satz-waehlen') { const e = D.langsatz.find((x) => [x.s, x.v, x.o].join(' ') === t.id); return { s: e.s, teile: [e.s, e.adv, e.v, e.o, e.p, e.t] }; }
    const [l, id] = t.id.split(':'), e = D[l].find((x) => x.id === id), ohne = (x) => (x || '').replace(/^[>@]/, '');
    return { s: e.s, teile: (l === 'tun' ? [e.s, X.dritte(e.s) ? X.s3(e.v) : e.v, ohne(e.o), ohne(e.p), e.t] : [e.s, 'can', e.v, e.rest]).filter(Boolean) };
  };
  return env;
}

module.exports = function props(n) {
  const env = umgebung(), { G, errors } = env, bad = [], kinds = {}, def = G.stations[ID];
  const add = (b) => { if (bad.length < 400) bad.push(b); };
  errors.forEach((e) => add('Laden: ' + e));
  const lint = G.lint(ID, { n: Math.max(150, Math.min(400, n)) });
  lint.bad.slice(0, 20).forEach((b) => add('lint ' + b));
  daten(env).forEach(add);
  def.skills.concat(def).forEach((s) => { [s.card.title].concat(s.card.text, s.title === def.title ? [] : []).forEach((x) => { if (ENGL.test(x)) add(`Karte „${s.title}“: englisches Wort: ${x}`); if (/'/.test(x)) add('Karte: gerader Apostroph: ' + x); }); });
  if (uniq(def.skills.map((s) => s.title)).length !== def.skills.length) add('zwei Fertigkeiten mit gleichem Titel');
  let count = 0, fe = 0, nulls = 0;
  def.skills.forEach((s) => {
    for (let lv = 1; lv <= 8; lv++) for (let i = 1; i <= n; i++) {
      const seed = i * 1013 + lv * 7, t = G.build(def, s.id, lv, seed);
      if (!t) { nulls++; continue; }
      count++; kinds[t.k] = (kinds[t.k] || 0) + 1;
      const at = `${s.id} ${lv} ${t.k} [${t.id || seed}]: `;
      let b;
      try { b = nachpruefen(env, t); } catch (e) { b = 'Prüfer bricht ab: ' + e.message; }
      if (b) add(at + b);
      const s1 = schreibpruefung(G, t); if (s1) add(at + s1);
      const s2 = einzelfaelle(G, t); if (s2) add(at + s2);
      const f = richtige(G, t).map((x) => [x, ohneFehler(x)]).find((x) => x[1]); if (f) add(`${at}Fehler „${f[1]}“ in: ${f[0]}`);
      const sp = sprache(t); if (sp) add(at + sp);
      const e = erklaerungen(G, t); fe += e.n; if (e.bad) add(at + e.bad);
    }
  });
  return { bad: uniq(bad), count, lintCount: lint.count, fehler: fe, nulls, kinds: Object.keys(kinds).sort().map((k) => `${k} ${kinds[k]}`) };
};
module.exports.load = load;
/** verschiedene Aufgaben je Fertigkeit und Stufe unter n erzeugten (Kennung und Inhalt, ohne Reihenfolge der Antworten) */
module.exports.zaehlen = function (n) {
  const { G } = load(), def = G.stations[ID];
  return def.skills.map((s) => [s.id].concat(Array.from({ length: 8 }, (_, l) => { const h = new Set(); for (let i = 1; i <= n; i++) { const t = G.build(def, s.id, l + 1, i * 1013); if (t) h.add([t.k, t.oben, t.satz, t.de, t.bezug, t.neu, t.antwort, t.text, t.bild, t.loesung, t.a && t.type === 'match' ? Object.keys(t.a).sort().join() : typeof t.a === 'object' ? '' : t.a, t.steine ? t.steine.slice().sort().join() : '', t.worte ? t.worte.join(' ') : ''].join('|')); } return h.size; })));
};
/** alle Wörter der Datendateien, eines je Zeile: { en, de } */
module.exports.woerter = function () {
  const { D } = load(), en = new Set(), de = new Set();
  const sammle = (x, f) => { if (typeof x === 'string') x.replace(/[’]/g, "'").split(/[^A-Za-zÄÖÜäöüßé']+/).forEach((w) => { w = w.replace(/^'+|'+$/g, ''); if (w.length > 1) (/^(de|cue|nein)$/.test(f) ? de : en).add(w); }); else if (Array.isArray(x)) x.forEach((y) => sammle(y, f)); else if (x && typeof x === 'object') Object.entries(x).forEach(([k, y]) => sammle(y, k)); };
  Object.values(D).forEach((l) => { if (typeof l !== 'function') sammle(l, ''); });
  return { en: Array.from(en).sort(), de: Array.from(de).sort() };
};
