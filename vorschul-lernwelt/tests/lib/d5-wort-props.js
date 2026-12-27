/* Eigenschaftsprüfung der Station „Wortarten-Sortierer“ (js/games/gym/d5-wort-*.js). Läuft ganz in Node: Stationsrahmen, Verbtabelle und
   Station werden in eine eigene Umgebung mit wenigen Attrappen geladen (keine Oberfläche). Benutzt von tests/lint-d5-wort.js und
   tests/suites/d5-wort.js (Job „d5-wort-logik“).
   (1) LT.gym.lint: Form, wiederholbar, Lösung angenommen, falsche Antwort abgelehnt und erklärt, Vielfalt
   (2) nachpruefen(): eigene Lösung je Aufgabenart mit tests/lib/d5-wort-regeln.js (zweite Wortartenbestimmung, Deklinationsregeln,
       Steigerungsregeln, Regelkonjugator, Wortstellung). ALLE Antwortmöglichkeiten werden durchprobiert: genau die gespeicherte ist richtig.
   (3) erklaerungen(): jede einzelne falsche Möglichkeit wird abgegeben; die Erklärung ist ein sauberer Satz, der Tipp nennt die Lösung nicht
   (4) daten(): Regeln für die gepflegten Daten (doppelte Einträge, Überschneidungen, zweite Lösung, zweite Wortartenbestimmung)
   Bei Wortschatzfragen (Synonyme, Homonyme, Präfixe, Sinn der Bindewörter) kann ein Programm nur Form und Überschneidungen prüfen: ob es
   wirklich nur eine vertretbare Lösung gibt, ist Lesearbeit (node tests/lint-d5-wort.js --zeigen=3). */
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const X = require('./d5-wort-regeln');

const ROOT = path.resolve(__dirname, '..', '..');
const FILES = ['js/games/klasse4/verben-daten.js', 'js/games/gym/_zahl.js', 'js/games/gym/_eingabe.js', 'js/games/gym/_typen.js', 'js/games/gym/_rahmen.js',
  'js/games/gym/d5-wort-daten.js', 'js/games/gym/d5-wort-daten2.js', 'js/games/gym/d5-wort-tasks.js', 'js/games/gym/d5-wort.js'];
const ID = 'd5-wort';

function load() {
  const errors = [];
  const window = {};
  window.LT = {
    util: { el: () => null, rand: (n) => Math.floor(Math.random() * n), clamp: (x, a, b) => Math.min(b, Math.max(a, x)) },
    k4: { MAX_LEVEL: 8, FIXED_START: {}, skillInfo: () => null, registerSkills: () => {} },
    registerGame: () => {},
  };
  const ctx = vm.createContext({ window, console: { log: () => {}, warn: (...a) => errors.push(a.join(' ')), error: (...a) => errors.push(a.join(' ')) } });
  FILES.forEach((f) => vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), ctx, { filename: f }));
  return { G: window.LT.gym, W: window.LT.gym.d5wort, D: window.LT.gym.d5wort.daten, VD: window.LT.k4.vd, errors };
}

const uniq = (l) => Array.from(new Set(l));
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const KASUS = ['Nominativ', 'Genitiv', 'Dativ', 'Akkusativ'];
const TEMPUS = ['Präsens', 'Präteritum', 'Perfekt', 'Plusquamperfekt', 'Futur I'];
const KLASSE = { Nomen: 'N', Verb: 'V', Adjektiv: 'A', Artikel: 'R', Pronomen: 'P', Präposition: 'F', Adverb: 'D', Numerale: 'Z', Konjunktion: 'K', Subjunktion: 'S' };
const PERSON = { ich: [1], du: [2], er: [3], es: [3], sie: [3, 6], wir: [4], ihr: [5] };
const cap = (s) => s[0].toLocaleUpperCase('de') + s.slice(1);
const tokens = (satz) => satz.replace(/[[\]„“]/g, '').split(' ').map((w) => { const m = /^(.*?)([.,!?:;]*)$/.exec(w); return { w: m[1], p: m[2] }; });
const optionen = (t) => (t.options || []).map((o) => (typeof o === 'object' ? { v: String(o.v), text: o.text } : { v: String(o), text: String(o) }));
/** Welche Möglichkeiten sind nach eigener Rechnung richtig? Muss genau die gespeicherte sein. */
const genau = (t, ok) => { const r = optionen(t).filter((o) => ok(o.text)).map((o) => o.v); return eq(r, [].concat(t.a).map(String)) ? null : `eigene Lösung ${JSON.stringify(r)}, gespeichert ${JSON.stringify(t.a)}`; };
/** alle Kombinationen der Teile; gut(liste) → richtig? Muss mit der Prüfung der Station übereinstimmen. */
function kombis(G, t, gut) {
  let list = [[]];
  t.slots.forEach((s) => { list = [].concat(...list.map((x) => s.opts.map((o) => x.concat(o)))); });
  const r = list.filter(gut), s = list.filter((x) => G.check(t, x).ok);
  if (!r.length) return 'eigene Lösung: keine Kombination richtig';
  return eq(r, s) ? null : `eigene Lösung ${JSON.stringify(r)}, Station ${JSON.stringify(s)}`;
}
const fuelle = (m, g) => m.replace(/\{(\d)\}/g, (x, i) => (g[Number(i)] === '–' ? '' : g[Number(i)]));

function werkzeug({ D, VD }) {
  const verb = (inf) => VD.byInf.get(inf) || D.verben.find((v) => v.inf === inf);
  const z = (inf, tempus, p) => { const v = verb(inf); return X.zeit(inf, tempus, p, { pre: v.pre, kind: v.kind }); };
  const form = (inf, tempus, p) => { const f = z(inf, tempus, p); return f.fin == null ? null : [f.fin, f.ende].filter(Boolean).join(' '); };
  /** Nomen aus einer gezeigten Wortgruppe wiederfinden */
  const nomenVon = (w) => D.nomen.find((n) => [n.nom, n.pl, n.dpl].concat(n.gen, n.dat, n.akk).includes(w));
  /** welche Kasus/Numeri kann die Wortgruppe haben? */
  function lesarten(text) {
    const w = text.toLocaleLowerCase('de').split(' '), nom = nomenVon(text.split(' ').pop()), out = [];
    if (!nom) return out;
    const adj = w.length === 3 ? nom.adj.find((a) => w[1].startsWith(X.stamm(a))) : null;
    [false, true].forEach((plural) => [false, true].forEach((ein) => KASUS.forEach((k) => {
      if (plural && ein) return;
      if (X.gruppe(nom.nom, nom.g, nom.pl, { k, plural, ein, adj }).some((g) => g.toLocaleLowerCase('de') === w.join(' '))) out.push([k, plural ? 'Plural' : 'Singular']);
    })));
    return out;
  }
  return { verb, z, form, lesarten, nomenVon };
}
/** Welchen Kasus verlangt der Satz? Eigene Liste der Verben und Präpositionen, liest nur den Satz (§ = Wortgruppe). */
const PK = { mit: 'Dativ', von: 'Dativ', bei: 'Dativ', aus: 'Dativ', für: 'Akkusativ', ohne: 'Akkusativ', gegen: 'Akkusativ', durch: 'Akkusativ', um: 'Akkusativ', wegen: 'Genitiv', außerhalb: 'Genitiv', innerhalb: 'Genitiv' };
const WECHSEL = [[/setzt sich auf §|stelle mich neben §|lege den Zettel unter §/, 'Akkusativ'], [/[Ss]tehe neben §|^In § wohnt|^Unter § sitzt|klebt an §/, 'Dativ']];
const DATIV = /helf|hilft|gehört §|schreibe §|schmeckt|vertrauen|folgt|bringe §|schadet|nähern/;
const GENITIV = /(Stimme|Rucksack|Schuhe|Plan|Namen|Augen|Spuren|Futter|Schatten|Alter|Umrisse|Besitzerin|Größe) §/;
const AKK = /(Ich treffe|bewundern|besuche ich|suchen|weckt|beobachten|füttern|fotografiere|sehen wir|verdeckt|Ich suche|verkauft|Wir tragen) §/;
function verlangt(satz) {
  const w = WECHSEL.find((x) => x[0].test(satz));
  if (w) return w[1];
  const p = /(\S+) §/.exec(satz);
  if (p && PK[p[1].toLocaleLowerCase('de')]) return PK[p[1].toLocaleLowerCase('de')];
  if (GENITIV.test(satz)) return 'Genitiv';
  if (DATIV.test(satz)) return 'Dativ';
  if (AKK.test(satz)) return 'Akkusativ';
  return 'Nominativ';
}
/** Hauptsatz/Nebensatz: Platz der Personalform nach dem Bindewort. „denn“ → zweite Stelle, sonst Ende */
function stellungOk(satz, daten) {
  const m = /^(.*?), (\S+) (.*)\.$/.exec(satz);
  const e = daten.find((x) => x.hs === m[1]);
  if (!e) return null;
  const rest = m[3], ende = rest.endsWith(' ' + e.v), nachSubjekt = rest.startsWith(`${e.s} ${e.v} `);
  return X.KONJ.has(m[2]) ? nachSubjekt : ende && rest.startsWith(e.s + ' ');
}

/** Zweite, unabhängige Prüfung einer Aufgabe → Fehlertext oder null */
function nachpruefen(env, t) {
  const { G, D } = env, H = env.H;
  const k = t.k;
  if (/^satz-/.test(k) || k === 'finden') {
    const c = X.bestimme(t.tokens.map((x) => ({ w: x.w, p: x.p || '' })));
    const want = k === 'finden' ? ['K', 'S'] : [k.slice(5)];
    const r = c.map((x, i) => (want.includes(x) ? String(i) : null)).filter((x) => x !== null);
    return eq(r, t.a) ? null : `zweite Bestimmung ${r}, gespeichert ${t.a}`;
  }
  if (/^korb-/.test(k)) { const x = t.worte.find((w) => { const m = X.moeglich(w.text).filter((c) => t.koerbe.some((b) => KLASSE[b] === c)); return !eq(m, [KLASSE[t.a[w.v]]]); }); return x ? `„${x.text}“ passt nicht eindeutig: ${X.moeglich(x.text)}` : null; }
  if (/^gross-/.test(k)) { const x = t.worte.find((w) => { const l = w.text.toLocaleLowerCase('de'), v = X.moeglich(l).includes('V'); return (t.a[w.v] === 'Verb') !== v || /^(laut|dank|band|arm|weg|fest|ernst|recht)$/.test(l); }); return x ? `„${x.text}“ ist in Großbuchstaben nicht eindeutig` : null; }
  if (k === 'satzkorb' || k === 'geschichte-art') {
    const tok = tokens(t.satz), c = X.bestimme(tok), mark = t.satz.match(/\[([^\]]+)\]/g).map((x) => x.slice(1, -1));
    if (k === 'satzkorb') { const bad = t.worte.find((w) => { const i = Number(w.v.slice(1)); return X.lowf(tok[i].w) !== X.lowf(w.text) || c[i] !== KLASSE[t.a[w.v]]; }); return bad ? `„${bad.text}“ anders bestimmt` : mark.length === t.worte.length ? null : 'Markierung'; }
    const bad = t.worte.find((w) => { const x = w.text; return t.a[w.v] !== (X.KONJ.has(x) ? 'Konjunktion' : X.SUBJ.has(x) ? 'Subjunktion' : '?'); });
    return bad ? `„${bad.text}“ anders bestimmt` : null;
  }
  if (k === 'doppelt') return t.left.every((l) => /[A-ZÄÖÜ]{2,}/.test(l.text)) ? null : 'Großbuchstaben fehlen';
  /* ---- Formen ---- */
  if (/^kasus/.test(k)) {
    const text = /\[([^\]]+)\]/.exec(t.satz)[1], braucht = verlangt(t.satz.replace(/\[[^\]]+\]/, '§')), les = H.lesarten(text).filter((x) => x[0] === braucht);
    return genau(t, (o) => les.some((x) => o === x[0] || o === x.join(' ')));
  }
  if (/^bauen-/.test(k)) {
    const nenn = /„([^“]+)“/.exec(t.q)[1].split(' '), n = D.nomen.find((x) => x.nom === nenn[nenn.length - 1]), ein = /^ein/.test(nenn[0]), adj = nenn.length === 3 ? n.adj.find((a) => nenn[1].startsWith(X.stamm(a))) : null;
    const satz = t.muster.replace(/\{0\}.*\{\d\}/, '§'), ok = X.gruppe(n.nom, n.g, n.pl, { k: verlangt(satz), ein, adj });
    return kombis(G, t, (g) => ok.includes(X.lowf(g.join(' '))));
  }
  if (/^steigern-/.test(k)) { const a = /von „([^“]+)“/.exec(t.q)[1], f = X.steigere(a)[k.endsWith('K') ? 0 : 1]; return kombis(G, t, (g) => fuelle(t.muster, g) === (k.endsWith('K') ? f : 'am ' + f)); }
  if (k === 'stufe') { const w = /\[([^\]]+)\]/.exec(t.satz)[1], s = D.steigern.find((x) => X.lowf(w).startsWith(X.stamm(x.pos).slice(0, 3)) || (x.pos === 'gut' && /^be/.test(w)) || (X.steigere(x.pos).some((y) => w.startsWith(y.slice(0, 4)))));
    const alle = D.steigern.filter((x) => { const [ko, su] = X.steigere(x.pos); return [X.stamm(x.pos), ko, su.slice(0, -1)].some((y) => [y, y + 'er', y + 'e', y + 'es'].includes(w)); });
    const [ko, su] = X.steigere(alle[0].pos); const ist = w.startsWith(ko + 'e') || (w === ko && false) ? 'Komparativ' : w === su.slice(0, -1) ? 'Superlativ' : 'Positiv'; return s && alle.length === 1 ? genau(t, (o) => o === ist) : `Adjektiv nicht eindeutig: ${w}`; }
  if (k === 'absolut') return D.steigern.some((x) => x.pos === t.a) ? 'doch steigerbar' : genau(t, (o) => !D.steigern.some((x) => x.pos === o));
  if (/^vergleich-/.test(k)) {
    const a = /„([^“]+)“/.exec(t.q)[1], f = X.steigere(a)[/ als /.test(t.text) ? 0 : 1], g = t.gaps[0];
    if ((/ als /.test(t.text) ? 'K' : / am \[\[0\]\]/.test(t.text) ? 'S' : '?') !== k[10]) return 'Stufe passt nicht zum Satz';
    if (g.typed) return [].concat(g.a).includes(f) ? null : `eigene Form ${f}`;
    return eq(g.options.filter((o) => o === f), [f]) && [].concat(g.a)[0] === f && !g.options.some((o) => o !== f && [].concat(g.a).includes(o)) ? null : `eigene Form ${f}, Wahl ${g.options}`;
  }
  if (k === 'paradigma') {
    if (/Hier sind/.test(t.tip) !== /im Plural/.test(t.q)) return 'Tipp: Hier ist / Hier sind';
    const [, art, adjf, nom] = /„(\S+) (\S+) (\S+)“/.exec(t.q), pl = /im Plural/.test(t.q), n = D.nomen.find((x) => (pl ? x.pl : x.nom) === nom && (pl || X.ART[x.g].Nominativ === art)), adj = n.adj.find((a) => adjf.startsWith(X.stamm(a)));
    for (let i = 0; i < 4; i++) { const ok = X.gruppe(n.nom, n.g, n.pl, { k: KASUS[i], plural: pl, adj }), da = t.bank.filter((b) => ok.includes(b)); if (!eq(da, [t.gaps[i].a])) return `${KASUS[i]}: eigene Formen ${ok}, im Wortspeicher ${da}`; }
    return null;
  }
  if (k === 'np-tippen') { const nenn = /„([^“]+)“/.exec(t.q)[1].split(' '), n = D.nomen.find((x) => x.nom === nenn[2]), adj = n.adj.find((a) => nenn[1].startsWith(X.stamm(a))); const ok = X.gruppe(n.nom, n.g, n.pl, { k: verlangt(t.text.replace('[[0]]', '§')), adj }).sort(); return eq(ok, t.gaps[0].a.slice().sort()) ? null : `eigene Formen ${ok}, angenommen ${t.gaps[0].a}`; }
  /* ---- Verben ---- */
  const satzOhne = (inf, satz) => satz;
  if (k === 'person') {
    const m = /^\[(\S+) (.+)\]$/.exec(t.satz), v = env.W.verbListe.find((x) => PERSON[m[1]].some((p) => TEMPUS.some((te) => env.W.kenn(x.id) === t.id && H.form(x.id, te, p) === m[2])));
    if (!v) return 'Verbform nicht nachgebildet';
    const ps = PERSON[m[1]].filter((p) => TEMPUS.some((te) => H.form(v.id, te, p) === m[2]));
    return genau(t, (o) => ps.some((p) => o === `${((p - 1) % 3) + 1}. Person ${p > 3 ? 'Plural' : 'Singular'}`));
  }
  if (k === 'praesens' || /^praeteritum-/.test(k)) {
    const inf = /von „([^“]+)“/.exec(t.q)[1], pr = /für „([^“]+)“/.exec(t.q)[1], nr = /\((\d)\. Person (\S+)\)/.exec(t.q), p = nr ? Number(nr[1]) + (nr[2] === 'Plural' ? 3 : 0) : PERSON[pr][0];
    const f = H.form(inf, k === 'praesens' ? 'Präsens' : 'Präteritum', p);
    // Stamm und Endung an der richtigen Stelle getrennt: Der Stamm endet wie im Infinitiv (iss-t wie ess-en, nicht is-st)
    if (k === 'praesens' && t.a[0].slice(-1) !== inf.slice(0, -2).slice(-1)) return `falsch zerlegt: ${t.a.join(' + ')}`;
    if (p === 2 && k === 'praeteritum-stark' && X.kurzDu(f) && t.slots[t.slots.length - 1].opts.includes('st')) return `„${X.kurzDu(f)}“ wäre auch richtig und darf nicht als Fehler angeboten werden`;
    return kombis(G, t, (g) => fuelle(t.muster, g) === `${pr} ${f}`);
  }
  if (k === 'infinitiv') { const m = /von „(\S+) ([^“]+)“/.exec(t.q); return genau(t, (o) => PERSON[m[1]].some((p) => H.form(o, 'Präteritum', p) === m[2])); }
  if (k === 'tempus') {
    const r = env.W.verbRahmen.find((x) => env.W.kenn(x.id) === t.id), s = t.satz.replace(/[[\]]/g, '').replace(/\.$/, '');
    const passt = (te) => [1, 2, 3, 4, 5, 6].some((p) => { const f = H.z(r.f.inf, te, p); if (!f.fin) return false; const hinten = [f.fin, r.f.rest, f.ende].filter(Boolean).join(' '); return s.endsWith(' ' + hinten); });
    return genau(t, (o) => passt(o));
  }
  if (k === 'tempuskorb') {
    const bad = t.worte.find((w) => { const [pr, ...rest] = w.text.split(' '), f = rest.join(' '); const te = t.koerbe.filter((x) => env.W.verbListe.some((v) => v.v.aux !== 'b' && PERSON[pr].some((p) => H.form(v.id, x, p) === f))); return !eq(te, [t.a[w.v]]); });
    return bad ? `„${bad.text}“ nicht eindeutig oder falsch` : null;
  }
  if (/^luecke-/.test(k)) {
    const inf = /„([^“]+)“/.exec(t.q)[1], te = /ins (\S+)\./.exec(t.q)[1], subj = t.text.split(' [[0]]')[0], ps = subjPersonen(subj);
    const r0 = t.gaps[0].options.filter((o) => ps.some((p) => H.z(inf, te, p).fin === o)), r1 = t.gaps[1].options.filter((o) => H.z(inf, te, 1).ende === o);
    return eq(r0, [t.gaps[0].a]) && eq(r1, [t.gaps[1].a]) ? null : `eigene Formen ${r0} / ${r1}`;
  }
  if (/^umformen-/.test(k)) {
    const te = /ins (.+):\n/.exec(t.q)[1], r = env.W.verbRahmen.find((x) => env.W.kenn(x.id) === t.id), ps = subjPersonen(t.muster.split(' {0}')[0]);
    const alt = /„(.*)“/.exec(t.q)[1]; // die Personalform im gegebenen Satz entscheidet bei „sie“
    const p2 = ps.filter((p) => ['Präsens', 'Präteritum', 'Perfekt'].some((x) => { const f = H.z(r.f.inf, x, p); return f.fin && alt.includes(` ${[f.fin, r.f.rest, f.ende].filter(Boolean).join(' ')}.`); }));
    return kombis(G, t, (g) => p2.some((p) => { const f = H.z(r.f.inf, te, p); return f.fin === g[0] && f.ende === g[1]; }));
  }
  if (/^nachdem/.test(k)) {
    const e = D.nachdem.find((x) => env.W.kenn(x.id) === t.id), hs = k === 'nachdem-hs';
    const f1 = H.z(e.v1, 'Plusquamperfekt', e.p1), f2 = H.z(e.v2, 'Präteritum', e.p2);
    const s = t.text.replace('[[0]]', t.gaps[0].a), soll = `Nachdem ${e.s1} ${e.r1} ${f1.ende} ${f1.fin}, ${f2.fin} ${[e.s2, e.r2, f2.ende].filter(Boolean).join(' ')}.`;
    if (s !== soll) return `eigener Satz „${soll}“`;
    // „sie“ ist Singular und Plural: Keine falsche Antwort darf zu einer der beiden Personen passen
    if (hs) { const auch = t.gaps[0].options.find((o) => o !== t.gaps[0].a && subjPersonen(e.s2).some((p) => H.z(e.v2, 'Präteritum', p).fin === o)); if (auch) return `„${auch} ${e.s2}“ wäre auch richtig`; }
    return eq(t.gaps[0].options.filter((o) => o === (hs ? f2.fin : `${f1.ende} ${f1.fin}`)), [t.gaps[0].a]) ? null : 'Wahl nicht eindeutig';
  }
  if (k === 'bestimmung') {
    const m = /^\[(\S+) (.+)\]$/.exec(t.satz), v = env.W.verbListe.find((x) => env.W.kenn(x.id) === t.id).id;
    return genau(t, (o) => { const x = /^(\d)\. Person (\S+) (.+)$/.exec(o), p = Number(x[1]) + (x[2] === 'Plural' ? 3 : 0); return PERSON[m[1]].includes(p) && H.form(v, x[3], p) === m[2]; });
  }
  if (/^tippen-/.test(k)) {
    const m = /\n(\d)\. Person (\S+) (.+) von „([^“]+)“/.exec(t.q), p = Number(m[1]) + (m[2] === 'Plural' ? 3 : 0), f = H.form(m[4], m[3], p);
    const stark = m[3] === 'Präteritum' && p === 2 && H.verb(m[4]).typ === 'stark', formen = [f].concat((stark && X.kurzDu(f)) || []); // du fandest und du fandst
    if (/erfekt/.test(m[3]) && X.HABEN_SEIN.has(m[4])) return 'Hilfsverb nicht eindeutig: ' + m[4];
    const nur = (g) => G.check(t, [g]).ok, dritte = p === 3 ? ['er', 'sie', 'es', 'er/sie/es', 'er, sie, es', 'er / sie / es', 'er sie es'] : [['ich', 'du', '', 'wir', 'ihr', 'sie'][p - 1]];
    const nein = dritte.find((x) => !formen.every((y) => nur(`${x} ${y}`))) || (['ich', 'du', 'wir', 'ihr'].find((x) => !dritte.includes(x) && nur(`${x} ${f}`)));
    if (nein) return `Pronomen „${nein}“ falsch bewertet`;
    return t.gaps[0].a.every((x) => formen.some((y) => x === y || x.endsWith(' ' + y))) && formen.every((y) => t.gaps[0].a.includes(y)) ? null : `eigene Formen ${formen}, angenommen ${t.gaps[0].a}`;
  }
  /* ---- Bindewörter ---- */
  if (k === 'passt-K') return genau(t, (o) => o === t.a) || (X.KONJ.has(t.a) ? null : 'keine Konjunktion');
  if (k === 'passt-S') return optionen(t).every((o) => X.SUBJ.has(o.v)) ? null : 'nicht alle Möglichkeiten sind Subjunktionen';
  if (/^art-/.test(k)) {
    const bad = t.left.find((l) => { const m = l.text.replace(/\b[A-ZÄÖÜß]{2,}\b|[A-ZÄÖÜ]{2,}/g, (x) => x.toLocaleLowerCase('de')), tok = tokens(cap(m)), i = tokens(l.text).findIndex((x) => /^[A-ZÄÖÜ]{2,}$/.test(x.w)); return KLASSE[t.a[l.v]] !== artImSatz(tok, i); });
    return bad ? `anders bestimmt: ${bad.text}` : null;
  }
  const verbind = D.grund.concat(D.unter);
  if (k === 'stellung' || k === 'ein-richtiger') return genau(t, (o) => stellungOk(o, verbind));
  if (k === 'legen' || k === 'umbau') {
    const w = /mit „([^“]+)“/.exec(t.q)[1], e = verbind.find((x) => t.q.includes(`„${x.hs}${k === 'umbau' ? ',' : '.'}`));
    const perm = (l) => (l.length < 2 ? [l] : [].concat(...l.map((x, i) => perm(l.filter((_, j) => j !== i)).map((y) => [x].concat(y)))));
    const ok = perm(t.items.map(String)).filter((x) => x[0] === w && (X.KONJ.has(w) ? x[2] === e.v : x[3] === e.v && x[1] === e.s)), st = perm(t.items.map(String)).filter((x) => G.check(t, x).ok);
    return eq(ok.map(String).sort(), st.map(String).sort()) ? null : `eigene Reihenfolgen ${JSON.stringify(ok)}, Station ${JSON.stringify(st)}`;
  }
  if (k === 'geschichte') {
    // am Satzanfang groß, sonst klein; mit großem Lückenwort genau ein überzähliges, das vor „Nebensatz, Hauptsatz“ nicht stehen kann
    const soll = t.gaps.map((g) => g.a), rest = t.bank.filter((w) => !soll.includes(w)), gross = soll.some((w) => /^[A-ZÄÖÜ]/.test(w));
    if (uniq(t.bank).length !== t.bank.length || soll.some((w) => !t.bank.includes(w)) || rest.length !== (gross ? 1 : 0)) return 'Wortspeicher';
    if (rest.some((w) => !/^(Denn|Dass|Ob)$/.test(w) || new RegExp(`(^|[^a-zäöüß])${w}([^a-zäöüß]|$)`, 'i').test(t.text + ' ' + soll.join(' ')))) return 'überzähliges Wort';
    const falsch = soll.find((w, i) => { const v = t.text.slice(0, t.text.indexOf(`[[${i}]]`)).trim(); return (v === '' || /[.!?]$/.test(v)) !== /^[A-ZÄÖÜ]/.test(w); });
    return falsch ? 'Groß-/Kleinschreibung am Satzanfang: ' + falsch : gross === /bleibt übrig/.test(t.q) ? null : 'Frage';
  }
  /* ---- Wortbildung, Bedeutung ---- */
  if (k === 'kompositum') { const m = /^(\S+) (\S+) \+ (\S+) (\S+):/.exec(t.q), w = t.satz.slice(4); return w.toLocaleLowerCase('de').endsWith(m[4].toLocaleLowerCase('de')) && X.lowf(w).startsWith(X.lowf(m[2]).replace(/e$/, '').slice(0, 3)) ? genau(t, (o) => o === m[3]) : 'Zusammensetzung passt nicht zu den Teilen'; }
  if (/^baum/.test(k)) {
    const f = D.familien.find((x) => x.wort === t.stamm), r = t.tokens.map((x, i) => (f.ja.includes(x.w) ? String(i) : null)).filter((x) => x !== null);
    const fremd = k === 'baum' && t.tokens.filter((x) => !f.ja.includes(x.w)).find((x) => x.w.toLocaleLowerCase('de').includes(f.stamm));
    return fremd ? `„${fremd.w}“ enthält den Stamm` : eq(r, t.a) ? null : 'andere Lösung';
  }
  if (/^bausteine/.test(k)) { const pre = /^(un|ver|be|ent|miss|er|zer)$/i, suf = /^(lich|ung|bar|isch|ig|nis|heit)$/, want = Number(k.slice(-1)); const r = t.tokens.map((x, i) => ((i % 3 === 0 && pre.test(x.w) ? 0 : i % 3 === 2 && suf.test(x.w) ? 2 : i % 3 === 1 && !pre.test(x.w) && !suf.test(x.w) ? 1 : -1) === want ? String(i) : null)).filter((x) => x !== null); return eq(r, t.a) ? null : `eigene Lösung ${r}`; }
  if (k === 'suffix-adjektiv' || k === 'suffix-nomen') return t.slots[0].opts.filter((o) => G.check(t, [o]).ok).length === 1 ? null : 'nicht genau eine Lösung';
  if (k === 'ableitung') { const bad = t.worte.find((w) => { const teile = env.stuecke.has(w.text); return (t.a[w.v] === 'Zusammensetzung') !== teile; }); return bad ? `„${bad.text}“ anders eingeordnet` : null; }
  if (k === 'antonym' || k === 'synonym') { const wort = /„([^“]+)“\?$/.exec(t.q)[1]; const e = D.sinn.find((x) => x.wort === wort); return genau(t, (o) => o === (k === 'antonym' ? e.ant : e.syn)); }
  if (k === 'wortfeld') { const titel = /„([^“]+)“/.exec(t.q)[1], f = D.felder.find((x) => x.titel === titel); const zw = t.tokens.find((x) => !f.ja.includes(x.w) && (X.ZWEITFELD[x.w] || []).includes(titel)); if (zw) return `„${zw.w}“ passt auch zu „${titel}“`; const r = t.tokens.map((x, i) => (f.ja.includes(x.w) ? String(i) : null)).filter((x) => x !== null); return eq(r, t.a) ? null : 'andere Lösung'; }
  if (k === 'homonym-satz') { const w = /„([^“]+)“/.exec(t.q)[1], e = D.homonyme.find((x) => x.wort === w), x = optionen(t).find((o) => !e.b.includes(o.text) && (o.text.toLocaleLowerCase('de').includes(w.toLocaleLowerCase('de')) || (X.TEILMENGE[o.text] && X.TEILMENGE[o.text].has(w)))); if (x) return `„${x.text}“ passt auch zu „${w}“`; }
  if (k === 'homonym-satz') return /\[[^\]]+\]/.test(t.satz) && t.satz.match(/\[/g).length === 1 ? null : 'Wort im Satz nicht markiert';
  if (k === 'im-satz') return /\[[a-zäöüßA-ZÄÖÜ]+\]/.test(t.satz) && !/[A-ZÄÖÜ]{2}/.test(t.satz) ? null : 'Wort im Satz nicht markiert';
  // Datenaufgaben: aus dem gezeigten Text zurück zum Datensatz, dann gegen dessen Lösung (ob der Datensatz stimmt, prüft nur das Lesen)
  const anfuehrung = (/„([^“]+)“/.exec(t.q) || [])[1], luecke = (soll) => (t.gaps.length === soll.length && soll.every((a, n) => eq([].concat(t.gaps[n].a), [].concat(a))) ? null : `erwartet ${JSON.stringify(soll)}`);
  // genau diese Wörter, allein oder mit ihrem richtigen Artikel; der falsche Artikel wird abgelehnt
  const mitArtikel = (w) => { const soll = w.concat(...w.map((x) => X.artikel(x).map((y) => `${y} ${x}`))), ist = uniq([].concat(t.gaps[0].a).map(X.lowf).map((x) => x.replace(/ (.)/, (m, c) => ' ' + c.toLocaleUpperCase('de')))).map((x) => (/ /.test(x) ? x : cap(x))); const falsch = w.find((x) => ['der', 'die', 'das'].some((y) => G.check(t, [`${y} ${x}`]).ok !== X.artikel(x).includes(y))); return eq(ist.sort(), uniq(soll).sort()) && !falsch ? null : `erwartet ${soll}, angenommen ${ist}`; };
  if (k === 'homonym' || k === 'homonym-tippen') { const e = D.homonyme.filter((x) => x.b.every((b) => t.q.includes('. ' + b))); if (e.length !== 1) return 'Homonym nicht eindeutig'; if (e[0].b.some((b) => t.sol.includes(b + ' und '))) return 'Lösungstext: Bedeutungen mit „und“ verbunden, Komma fehlt'; return k === 'homonym' ? genau(t, (o) => o === e[0].wort) : mitArtikel([e[0].wort]); }
  if (k === 'gruppen') { const e = D.gruppen.find((x) => x.text === anfuehrung); return e ? genau(t, (o) => o === e.a) : 'Wortgruppe unbekannt'; }
  if (k === 'praefix') { const e = D.praefixe.find((x) => x.text === t.satz); return e ? genau(t, (o) => o === e.a + '-') : 'Satz unbekannt'; }
  if (k === 'reihenfolge') { const e = D.reihenfolge.find((x) => t.q === `Wie heißt ${x.text}?`); return e ? genau(t, (o) => o === e.a) : 'Umschreibung unbekannt'; }
  if (k === 'ablaut') { const e = D.ablaut.find((x) => x.text === t.text.replace('[[0]]', '___')); return e && e.verb === anfuehrung ? luecke([e.a]) : 'Satz und Verb passen nicht zusammen'; }
  if (k === 'suffix-nomen-tippen') { const e = D.suffixNomen.filter((x) => x.von === anfuehrung); const auch = { irren: ['Irrung', 'Irrnis'], hindern: ['Hinderung'], faul: ['Fäulnis'], gesund: ['Gesundung'], sauber: ['Säuberung'], krank: ['Erkrankung'], bereit: ['Bereitung'] }[anfuehrung]; return e.length ? mitArtikel(e.map((x) => x.stamm + x.suf).concat(auch || [])) : 'Wort unbekannt'; }
  if (k === 'paare') { const bad = t.worte.find((w) => { const [x, y] = w.text.split(' – '), e = D.sinn.find((z) => z.wort === x); return !e || t.a[w.v] !== (y === e.syn ? 'Synonyme' : y === e.ant ? 'Antonyme' : ''); }); return bad ? `„${bad.text}“ falsch eingeordnet` : null; }
  if (k === 'beides') { const w = t.text.split('\n').filter((_, n) => n % 2 === 0).map((x) => D.sinn.find((z) => z.wort === x)); return w.some((x) => !x) ? 'Wort unbekannt' : luecke([].concat(...w.map((x) => [x.syn, x.ant]))); }
  return 'Aufgabenart ohne Nachprüfung: ' + k + satzOhne('', '');
}
function subjPersonen(s) { const x = X.lowf(s); if (PERSON[x]) return PERSON[x]; return / und /.test(s) || /^alle$|^(die|meine) (Fahrgäste|Zwillinge|Eltern|Piraten|Kinder|Freunde|Hunde|Katzen|Vögel|Züge|Blumen|Boote|Glocken)$/i.test(s) ? [6] : [3]; }
/** Präposition, Konjunktion oder Subjunktion? Entscheidet nur nach Wortliste und Satzbau. */
function artImSatz(tok, i) {
  const w = X.lowf(tok[i].w), m = X.moeglich(w).filter((c) => /[FKS]/.test(c));
  if (m.length === 1) return m[0];
  let j = i; while (j < tok.length - 1 && !/[,.!?]/.test(tok[j].p)) j++;
  // Präposition: danach nur Artikel/Pronomen/Adjektiv + Nomen, dann folgt gleich das Verb des Hauptsatzes oder das Satzende
  const n = tok.slice(i + 1, j + 1).findIndex((x) => /^[A-ZÄÖÜ]/.test(x.w)) + i + 1, danach = tok[n + 1];
  return i === 0 ? (/,/.test(tok[j].p) ? 'S' : 'F') : danach && /,/.test(tok[i - 1].p) ? 'S' : !danach ? (/,/.test(tok[i - 1].p) ? 'S' : 'F') : /,/.test(tok[i - 1].p) ? 'S' : 'F';
}

/** alle einzelnen Fehler einer Aufgabe → [given] */
function fehler(t) {
  const out = [];
  if (optionen(t).length) optionen(t).forEach((o) => { if (o.v !== String(t.a)) out.push(o.v); });
  else if (t.type === 'd5-wort-tippen') { t.tokens.forEach((x, i) => { if (!t.a.includes(String(i))) out.push(t.a.concat(String(i))); }); if (t.a.length > 1) t.a.forEach((i) => out.push(t.a.filter((x) => x !== i))); }
  else if (t.type === 'd5-wort-koerbe') t.worte.forEach((w) => t.koerbe.forEach((k) => { if (k !== t.a[w.v]) out.push(Object.assign({}, t.a, { [w.v]: k })); }));
  else if (t.type === 'match') t.left.forEach((l) => t.right.forEach((r) => { if (r !== t.a[l.v]) out.push(Object.assign({}, t.a, { [l.v]: r })); }));
  else if (t.type === 'd5-wort-teile') { t.slots.forEach((s, i) => s.opts.forEach((o) => { const g = t.a.slice(); g[i] = o; out.push(g); })); out.push(t.slots.map((s, i) => s.opts.find((o) => o !== t.a[i]))); }
  else if (t.type === 'order') t.a.forEach((_, i) => t.a.forEach((__, j) => { if (i < j) { const g = t.a.slice(); [g[i], g[j]] = [g[j], g[i]]; out.push(g); } }));
  else if (t.type === 'cloze') {
    const a = t.gaps.map((g) => [].concat(g.a)[0]);
    t.gaps.forEach((g, i) => (g.options || t.bank || ['xyz', a[i] + 'e', a[i].toLocaleLowerCase('de'), a[i].slice(1), 'der alte Hund', 'er ' + a[i].split(' ').pop()]).forEach((o) => { const x = a.slice(); x[i] = o; if (t.bank && uniq(t.bank).length === t.gaps.length) x[a.indexOf(o)] = a[i]; out.push(x); }));
  }
  return out;
}
const UNSAUBER = /undefined|null|NaN|\[object|\s{2}|„“|\.\.|\s[.,!?]|…\w/;
/** Behauptungen in den Erklärungen nachrechnen: Possessivpronomen „ihr Bruder“, Genitiv statt Plural, richtige Endung mit falschem Hinweis */
function behauptung(D, t, g, e) {
  if (/^satz-/.test(t.k) && /^„ihr“/.test(e)) {
    const i = [].concat(g).map(Number).find((x) => !t.a.includes(String(x)) && X.lowf(t.tokens[x].w) === 'ihr'), n = t.tokens[i + 1];
    if (n && /Personal/.test(e) === /^[A-ZÄÖÜ]/.test(n.w)) return 'Art des Pronomens „ihr“ falsch';
  }
  if (/^bauen-/.test(t.k) && /nur einer oder eine gemeint/.test(e)) {
    const w = g[g.length - 1], nenn = /„([^“]+)“/.exec(t.q)[1].split(' ').pop(), n = D.nomen.find((x) => x.nom === nenn);
    if ([n.nom, n.dat, n.akk].concat(n.gen).includes(w)) return `„${w}“ ist Singular`;
  }
  return null;
}
function erklaerungen(D, G, t) {
  let n = 0;
  for (const g of fehler(t)) {
    const r = G.check(t, g);
    if (r.ok) continue;
    const e = G.explain(t, r, g); n++;
    if (typeof e !== 'string' || e.length < 12 || e.length > 420 || UNSAUBER.test(e) || !/^[A-ZÄÖÜ„(-]/.test(e)) return { n, bad: `Erklärung zu ${JSON.stringify(g)}: ${JSON.stringify(e)}` };
    const b = behauptung(D, t, g, e);
    if (b) return { n, bad: `${b}: ${JSON.stringify(g)} ${JSON.stringify(e)}` };
  }
  if (!n) return { n, bad: 'kein Fehler nachstellbar' };
  for (const f of ['q', 'tip', 'sol', 'satz', 'text']) if (typeof t[f] === 'string' && UNSAUBER.test(t[f])) return { n, bad: `Text ${f}: ${t[f]}` };
  // Der Tipp nennt die Lösung nicht – es sei denn, er nennt auch andere Möglichkeiten (dann ist es eine allgemeine Regel)
  const o = optionen(t).map((x) => x.text), a = optionen(t).filter((x) => x.v === String(t.a)).map((x) => x.text)[0];
  const drin = (w) => new RegExp('(^|[^a-zäöüß])' + w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '($|[^a-zäöüß])', 'i').test(t.tip);
  if (a && a.length > 3 && drin(a) && !o.some((x) => x !== a && drin(x))) return { n, bad: `Tipp verrät die Lösung „${a}“: ${t.tip}` };
  if (t.type === 'cloze' && t.gaps[0].typed && [].concat(t.gaps[0].a).some((x) => x.length > 3 && drin(x))) return { n, bad: `Tipp verrät die Lösung: ${t.tip}` };
  return { n, bad: null };
}

/** Regeln für die gepflegten Daten */
function daten(env) {
  const { D, W } = env, bad = [];
  D.saetze.forEach((s) => { const c = X.bestimme(s.tok); s.tok.forEach((t, i) => { if (t.c !== c[i]) bad.push(`Satz: „${t.w}“ ist ${t.c}, zweite Bestimmung ${c[i]}: ${s.id}`); }); });
  Object.entries(D).forEach(([n, l]) => {
    if (!Array.isArray(l) || !l[0] || l[0].id == null) return;
    const h = new Set(l.map((x) => W.kenn(x.id)));
    if (h.size !== l.length) bad.push(`${n}: doppelte Kennung`);
    l.forEach((e) => { const no = e.no; if (no && (uniq(no).length !== no.length || no.includes(e.a) || no.includes(e.w) || no.includes(e.suf))) bad.push(`${n}: falsche Antworten doppelt oder richtig: ${e.id}`); if (no && no.length < 3) bad.push(`${n}: weniger als drei falsche Antworten: ${e.id}`); });
  });
  D.nomen.forEach((n) => KASUS.forEach((k, i) => { const soll = X.gruppe(n.nom, n.g, n.pl, { k }).map((x) => x.split(' ')[1]).sort(), ist = (i === 1 ? n.gen : [[n.nom, '', n.dat, n.akk][i]]).slice().sort(); if (!eq(soll, ist)) bad.push(`Nomen ${n.nom} ${k}: ${ist}, Regel ${soll}`); const p = X.gruppe(n.nom, n.g, n.pl, { k, plural: true })[0].split(' ')[1]; if (p !== (k === 'Dativ' ? n.dpl : n.pl)) bad.push(`Nomen ${n.nom} ${k} Plural`); }));
  D.steigern.forEach((s) => { const [k, u] = X.steigere(s.pos); if (W.komp(s) !== k || W.sup(s) !== u) bad.push(`Steigerung ${s.pos}: ${W.komp(s)}, ${W.sup(s)}; Regel ${k}, ${u}`); });
  D.vergleiche.forEach((v) => { if (!D.steigern.some((s) => s.pos === v.adj)) bad.push('Vergleich ohne Adjektiv: ' + v.id); });
  D.rahmen.concat(D.rahmenPraep).forEach((r) => { const v = verlangt(r.text.replace(/\{([^/}]+)\/[^}]+\}/, '$1')); if (v !== r.k) bad.push(`Satzrahmen „${r.text}“: ${r.k}, eigene Liste ${v}`); });
  env.W.verbRahmen.concat(D.nachdem.map((e) => ({ v: env.H.verb(e.v1) })), D.nachdem.map((e) => ({ v: env.H.verb(e.v2), nurPt: true }))).forEach((r) => { if (r.nurPt) return; if ((r.v.aux === 's') !== X.mitSein(r.v.inf) || r.v.aux === 'b') bad.push(`Hilfsverb von ${r.v.inf}: ${r.v.aux}`); });
  env.W.verbRahmen.forEach((r) => { if (r.v.pre === 'hin' && /^(auf|in) (den|die|das)( |$)|^ins( |$)/.test(r.f.rest)) bad.push(`„${r.f.rest} ${r.v.inf}“: Richtung und „hin“ doppelt`); });
  D.verben.forEach((v) => [1, 2, 3, 4, 5, 6].forEach((p) => ['pr', 'pt'].forEach((z) => { const f = X.zeit(v.inf, z === 'pr' ? 'Präsens' : 'Präteritum', p, v).fin; if (v[z][p - 1] !== f && v[z][p - 1] !== null) bad.push(`${v.inf} ${z} ${p}: ${v[z][p - 1]}, Regel ${f}`); })));
  D.familien.forEach((f) => { if (f.nein.some((x) => f.ja.includes(x))) bad.push(`Familie ${f.stamm}: Wort auf beiden Seiten`); D.familien.forEach((g) => { if (g !== f) { const x = g.ja.find((y) => f.ja.includes(y) || y.toLocaleLowerCase('de').includes(f.stamm)); if (x) bad.push(`Familie ${f.stamm}: „${x}“ steht auch bei ${g.stamm}`); } }); });
  D.felder.forEach((f) => D.felder.forEach((g) => { if (f !== g) { const x = f.ja.find((y) => g.ja.includes(y)); if (x) bad.push(`Wortfeld ${f.titel}/${g.titel}: ${x}`); } }));
  D.sinn.forEach((e) => D.sinn.forEach((x) => { if (x === e || x.wa !== e.wa || x.feld === e.feld) return; const g = [x.wort, x.syn, x.ant].find((y) => [e.wort, e.syn, e.ant].includes(y)); if (g) bad.push(`Bedeutung: „${g}“ bei ${e.wort} und ${x.wort}, aber verschiedene Bereiche`); }));
  D.homonyme.forEach((h) => { if (uniq(h.b).length !== 2 || h.s.some((s) => !new RegExp(`${h.wort}(e?s)?(?![a-zäöüß])`).test(s))) bad.push('Homonym ' + h.wort); });
  D.gruppen.forEach((e) => { const n = e.text.split(' ')[2]; if ([e.a].concat(e.no).some((x) => x.split(' ')[2] !== n || x.split(' ').length !== 3)) bad.push('Wortgruppe ' + e.id); });
  D.geschichten.forEach((g) => { const w = W.teileText(g.text).woerter.map(X.lowf); if (w.length !== 4 || uniq(w).length !== 4 || w.some((x) => D.bindeArt[x] !== (X.KONJ.has(x) ? 'K' : 'S'))) bad.push('Geschichte ' + g.id); });
  D.bausteine.forEach((b) => { if (b.teile.length !== 3) bad.push('Bausteine ' + b.id); });
  return bad;
}
/** Zusammensetzungen für die Gegenprobe: aus den beiden Teilen der Liste neu zusammengesucht */
function zusammengesetzt(D) {
  const s = new Set();
  D.komposita.forEach((c) => { const a = c.best.split(' ')[1].toLocaleLowerCase('de').replace(/e$/, ''), b = c.grund.split(' ')[1].toLocaleLowerCase('de'), w = c.wort.toLocaleLowerCase('de'); if (w.startsWith(a) && w.endsWith(b) && w.length <= a.length + b.length + 2) s.add(c.wort); });
  D.adjKomposita.forEach((w) => s.add(w));
  return s;
}

function umgebung() { const e = load(); e.H = werkzeug(e); e.stuecke = zusammengesetzt(e.D); return e; }
module.exports = function props(n) {
  const env = umgebung(), { G } = env, def = G.stations[ID], bad = env.errors.slice();
  if (!def) return { bad: bad.concat('Station fehlt'), count: 0, lintCount: 0, nulls: 0, kinds: [], fehler: 0 };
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
      let e; try { e = nachpruefen(env, t); } catch (x) { e = 'Nachprüfung bricht ab: ' + x.message; }
      const f = erklaerungen(env.D, G, t); nf += f.n;
      [e, f.bad].forEach((x) => { if (x && !sig.has(t.k + x)) { sig.add(t.k + x); bad.push(`${wo} ${t.k}: ${x}`); } });
    }
  });
  if (nulls > count * 0.25) bad.push(`zu viele Fehlversuche: ${nulls}`);
  return { bad: bad.slice(0, 60), alle: bad.length, count, lintCount: l.count, nulls, kinds: Object.entries(kinds).map(([k, v]) => `${k} ${v}`), fehler: nf };
};
module.exports.load = load;
/** verschiedene Aufgaben (sichtbarer Inhalt ohne Mischung) und verschiedene Fragen je Fertigkeit und Stufe */
module.exports.zaehlen = function (n) {
  const { G } = load(), def = G.stations[ID], rows = [];
  def.skills.forEach((s) => { for (let lv = 1; lv <= 8; lv++) { const voll = new Set(), kern = new Set(); for (let i = 0; i < n; i++) { const t = G.build(def, s.id, lv, (i + 1) * 48271 + lv); if (!t) continue; const f = G.types[t.type].solutionText(t); kern.add([t.k, t.id || '', t.id ? '' : f].join('|')); voll.add([t.k, t.q, t.satz || t.text || t.muster || '', (t.tokens || t.left || []).map((x) => x.w || x.text).sort().join(), f].join('|')); } rows.push([s.id, lv, `Aufgaben ${voll.size}`, `Grunddaten ${kern.size}`]); } });
  return rows;
};
/** alle Wörter der Daten (für eine Rechtschreibprüfung von außen) */
module.exports.woerter = function () {
  const { D, W, G } = load(), out = new Set(), nimm = (x) => { if (typeof x === 'string') (x.match(/[A-Za-zÄÖÜäöüß]+/g) || []).forEach((w) => out.add(w)); else if (x && typeof x === 'object') Object.entries(x).forEach(([k, v]) => { if (!['id', 'teile', 'stamm', 'falsch', 'suf', 'feld', 'ks', 'ss', 'se', 'no', 'b_'].includes(k)) nimm(v); }); };
  nimm(D); nimm(W.WA); nimm(W.LOGIK); nimm(W.BAU);
  G.stations[ID].skills.forEach((s) => { nimm(s.levels); nimm(s.card); for (let lv = 1; lv <= 8; lv++) for (let i = 1; i < 150; i++) { const t = G.build(ID, s.id, lv, i * 911); if (t) { nimm(t.tip); nimm(t.sol); nimm(t.q); } } });
  return Array.from(out).sort();
};
