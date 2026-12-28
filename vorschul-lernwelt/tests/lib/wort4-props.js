/* Eigenschaftsprüfung der Station „Wortarten und Fälle“ (Klasse 4, js/games/klasse4/wort-*.js). Läuft ganz in Node: Stationsrahmen, die
   Aufgabentypen des Wortarten-Sortierers und die Dateien der Station werden in eine eigene Umgebung geladen. Benutzt von tests/lint-wort4.js.
   (1) LT.gym.lint: Form, wiederholbar, Lösung angenommen, falsche Antwort abgelehnt und erklärt, 15 verschiedene Aufgaben je Stufe
   (2) nachpruefen(): eigener Löser aus tests/lib/wort4-regeln.js, liest nur den gezeigten Text. JEDE Antwort und jede Kombination wird
       eingesetzt: genau die gespeicherte darf gelten.
   (3) texte(): Tipp ohne Lösung und ohne Fallnummer, jede falsche Antwort hat eine Erklärung, keine Fachwörter der Klasse 5
   (4) daten(): Regeln für die gepflegten Daten (Konzept Abschnitt 6), kein Satz gleich einem der Klasse-5-Station oder der Satz-Werkstatt
   (5) Tun-Regel: ab Stufe 3 mindestens ein Drittel Aufgaben zum Tun
   (6) Beispiele aus dem Konzept (wort4-beispiele.js) laufen durch denselben Löser
   (7) gegenproben(): absichtlich falsche Aufgaben müssen gemeldet werden
   Ob es nur eine vertretbare Bedeutung gibt (Vorsilben, Wörter im Text), ist Lesearbeit: node tests/lint-wort4.js --zeigen=6 */
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const X = require('./wort4-regeln');

const ROOT = path.resolve(__dirname, '..', '..');
const FILES = ['js/games/klasse4/verben-daten.js', 'js/games/klasse4/satz-daten.js', 'js/games/gym/_zahl.js', 'js/games/gym/_eingabe.js', 'js/games/gym/_typen.js', 'js/games/gym/_rahmen.js',
  'js/games/gym/d5-wort-daten.js', 'js/games/gym/d5-wort-daten2.js', 'js/games/gym/d5-wort-tasks.js', 'js/games/gym/d5-wort.js', 'js/games/klasse4/wort-daten.js', 'js/games/klasse4/wort-tasks.js'];
const ID = 'k4-wort';

function load() {
  const errors = [], window = {};
  window.LT = {
    util: { el: () => null, rand: (n) => Math.floor(Math.random() * n), clamp: (x, a, b) => Math.min(b, Math.max(a, x)) },
    k4: { MAX_LEVEL: 8, FIXED_START: {}, skillInfo: () => null, registerSkills: () => {} },
    registerGame: () => {},
  };
  const ctx = vm.createContext({ window, console: { log: () => {}, warn: (...a) => errors.push(a.join(' ')), error: (...a) => errors.push(a.join(' ')) } });
  FILES.forEach((f) => vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), ctx, { filename: f }));
  const W = window.LT.k4.wort, G = window.LT.gym;
  // Anmeldung nur für die Prüfung; in der App macht das wortarten4.js
  const def = { id: ID, title: 'Wortarten und Fälle', icon: '🗃️', grade: 4, area: 'deutsch4', parent: { skill: '-', goal: '-', tip: '-' }, skills: W.skills };
  return { G, W, D: W.daten, def, d5: G.d5wort.daten, sgd: window.LT.k4.sgd, errors };
}

const uniq = (l) => Array.from(new Set(l));
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const { low, cap, words } = X;
const FRAGE = ['', 'Wer oder was?', 'Wessen?', 'Wem?', 'Wen oder was?'];
const KLASSE = { Nomen: 'N', Verb: 'V', Adjektiv: 'A', Artikel: 'R', Pronomen: 'P', Bindewort: 'K', 'sonstige Wörter': 'X' };
const DERDIEDAS = { m: 'der', f: 'die', n: 'das' };
const opts = (t) => t.options.map((o) => String(typeof o === 'object' ? o.text || o.v : o));
const marke = (s) => { const m = /\[([^\]]+)\]/.exec(s); return m && m[1]; };
const tokens = (s) => s.replace(/[[\]]/g, '').split(' ').map((w) => { const m = /^(.*?)([.,!?:]*)$/.exec(w); return { w: m[1], p: m[2] }; });
const satzAus = (t) => t.tokens.map((x) => x.w + (x.p || '')).join(' ');
/** genau die gespeicherte Antwort ist richtig */
const genau = (t, gut) => { const r = opts(t).filter(gut); return eq(r, [String(t.a)]) ? null : `eigene Lösung ${JSON.stringify(r)}, gespeichert ${JSON.stringify(t.a)}`; };
const fuelle = (m, g) => m.replace(/\{(\d)\}/g, (x, i) => g[Number(i)]);
function kombis(G, t, gut) {
  let list = [[]];
  t.slots.forEach((s) => { list = [].concat(...list.map((x) => s.opts.map((o) => x.concat(o)))); });
  const r = list.filter(gut), s = list.filter((x) => G.check(t, x).ok);
  return r.length && eq(r, s) ? null : `eigene Lösung ${JSON.stringify(r)}, Station ${JSON.stringify(s)}`;
}
/** Lücken: je Lücke genau die gespeicherte Antwort; bei getippten Lücken muss die erste angenommene Form die eigene sein */
function luecken(t, eigene) {
  for (let i = 0; i < t.gaps.length; i++) {
    const g = t.gaps[i], a = String([].concat(g.a)[0]), pool = g.typed ? null : g.options || t.bank;
    if (low(a) !== low(String(eigene[i]))) return `Lücke ${i + 1}: eigene Lösung ${eigene[i]}, gespeichert ${a}`;
    if (pool && pool.filter((x) => low(x) === low(a)).length !== 1) return `Lücke ${i + 1}: Auswahl ${pool}`;
    if (g.typed && /ß/.test(a)) return `Schreiblücke mit ß: ${a}`;
    if (g.typed && a.length > 14) return `Schreiblücke zu lang: ${a}`;
    if (t.text.indexOf(`[[${i}]]`) === 0 || /[.?!]\s*\n?$/.test(t.text.slice(0, t.text.indexOf(`[[${i}]]`)))) { if (pool && pool.some((x) => x !== cap(x))) return `Lücke ${i + 1} am Satzanfang: Auswahl beginnt klein`; }
  }
  return null;
}
/** kommt die Wortgruppe im Satz vor, dann deren Geschlecht: aus Artikel, Nomenliste und Fall */
const gattung = (gruppe, k) => { const l = uniq(X.lesarten(gruppe).filter((x) => x.k === k).map((x) => (x.pl ? 'p' : x.g))); return l.length === 1 ? l[0] : null; };
/** Fälle der Lücken in den kleinen Texten, zweites Mal getippt: A = das Kind, B = die anderen */
const TEXTFALL = [[/umarmt/, 'A1 B4 B3'], [/tröstet/, 'A1 B4 B3'], [/beobachtet/, 'A1 B4 B3'], [/Gruselgeschichte/, 'A1 B3 B4'], [/erkennt/, 'A1 B4 B3'], [/Sieg/, 'A1 B4 B3'], [/Zirkus/, 'A1 B3 B4'], [/Auto/, 'A1 B3 B4'], [/bürstet/, 'A1 B4 B3'], [/entgegen/, 'A1 B4 B3']];
const FEST = [[/seine Tante/, 'sie ihr ihm'], [/Meine Brüder/, 'sie es ihnen'], [/Papagei/, 'sie ihm er'], [/Unsere Klasse/, 'uns es es'], [/Schirm/, 'ihn ihn ihn'], [/Tom und ich/, 'uns uns wir']];
const PERSONB = { m: /Onkel|Opa|Igel|Cousin\b|Förster\b|Großvater|Paten|Nachbarn\b|Esel|Vater/, f: /Tante|Oma|Katze|Cousine|Försterin|Großmutter|Patin|Nachbarin|Ziege|Mutter/ };
const ENDUNG_ER = words('bitter sauber munter sicher finster tapfer lecker locker heiter mager teuer sauer');

/** Endung eines Adjektivs zwischen Artikel und Nomen in den Sätzen „Das ist der ___ Baum …“ */
function endungVor(satz) {
  const m = /(\S+) ___ (\S+?)[.,?]? /.exec(satz + ' '), a = low(m[1]), n = m[2];
  const pl = /^(Geschichten)$/.test(n), g = { Baum: 'm', Monat: 'm', Landtier: 'n', Hals: 'm', Weg: 'm', Tag: 'm', Tier: 'n', Stelle: 'f', Kind: 'n', Stein: 'm', Kissen: 'n', Stimme: 'f', Seil: 'n', Turm: 'm', Film: 'm', Stift: 'm', Kiste: 'f', Zimmer: 'n', Jacke: 'f', Koffer: 'm', Messer: 'n', Trick: 'm', Winter: 'm', Leiter: 'f', Versteck: 'n' }[n];
  if (pl) return 'en';
  if (!g) return null;
  if (a === 'den' || a === 'einen') return g === 'm' ? 'en' : null;
  if (a === 'der') return g === 'm' ? 'e' : null;
  if (a === 'das') return g === 'n' ? 'e' : null;
  if (a === 'die' || a === 'eine') return g === 'f' ? 'e' : null;
  return a === 'ein' ? (g === 'm' ? 'er' : g === 'n' ? 'es' : null) : null;
}
/** alle Formen aus dem Text zurücklesen: → Adjektiv */
const adjIn = (q) => /„([^“]+)“/.exec(q)[1];

/** Zweite, unabhängige Lösung einer Aufgabe → Fehlertext oder null */
function nachpruefen(env, t) {
  const { G } = env, k = t.k;
  /* ---- Wortarten ---- */
  if (/^(satz|gross)-/.test(k)) {
    const c = X.bestimme(k[0] === 'g' ? (env.D.saetze.find((s) => s.tok.map((x) => x.w.toLocaleUpperCase('de')).join() === t.tokens.map((x) => x.w).join()) || { tok: [] }).tok : t.tokens), was = t.q.split('(')[0], want = Object.keys(KLASSE).find((n) => (n === 'sonstige Wörter' ? /sonstige/ : n === 'Bindewort' ? /Bindew/ : new RegExp(n)).test(was));
    const r = c.map((x, i) => (x === KLASSE[want] ? String(i) : null)).filter(Boolean);
    if (c.includes('?')) return 'Wort in keiner eigenen Liste: ' + t.tokens.filter((x, i) => c[i] === '?').map((x) => x.w);
    if (/^Tippe das /.test(t.q) !== (r.length === 1 && t.lv === 2)) return 'Einzahl oder Mehrzahl in der Frage falsch';
    return eq(r, t.a) ? null : `eigene Bestimmung ${r}, gespeichert ${t.a}`;
  }
  if (k === 'karten') { const x = t.worte.find((w) => X.wortart(w.text) !== KLASSE[t.a[w.v]]); return x ? `anders bestimmt: ${x.text}` : null; }
  if (k === 'staemme') { const x = t.worte.find((w) => { const l = w.text.toLocaleLowerCase('de'), c = X.wortart(l) === 'A' ? 'A' : /(en|ern|eln)$/.test(l) ? 'V' : 'N'; return c !== KLASSE[t.a[w.v]] || /SS|ß/.test(w.text); }); return x ? `anders bestimmt: ${x.text}` : null; }
  if (k === 'satzkorb') {
    const tok = tokens(t.satz), c = X.bestimme(tok), i0 = [];
    t.satz.split(' ').forEach((w, i) => { if (w[0] === '[') i0.push(i); });
    if (i0.length !== t.worte.length) return 'Markierung und Wörter passen nicht zusammen';
    const x = t.worte.find((w, j) => low(tok[i0[j]].w) !== low(w.text) || c[i0[j]] !== KLASSE[t.a[w.v]]);
    return x ? `anders bestimmt: ${x.text}` : null;
  }
  if (k === 'doppel') {
    const c = X.doppelArt(t.satz);
    return t.a === c && opts(t).includes(c) && !/[a-zäöüß]/.test(t.satz) ? null : `eigene Bestimmung ${c}`;
  }
  if (k === 'doppelkorb') {
    const s = t.satz.split(/ ?\d: /).slice(1), m = s.map(marke);
    if (s.length !== 3 || !eq(t.worte.map((w) => w.text), m.map((w, i) => `${i + 1}: ${w}`)) || uniq(m).length !== 2) return 'Karten und Sätze passen nicht zusammen';
    if (uniq(m.map((w, i) => w + X.doppelArt(s[i]))).length !== 3) return 'gleiches Wort in gleicher Wortart';
    const x = t.worte.find((w, i) => t.a[w.v] !== X.doppelArt(s[i]));
    return x ? `anders bestimmt: ${x.text}` : null;
  }
  /* ---- Pronomen ---- */
  if (/^pron-[134]/.test(k)) { const g = marke(t.satz), f = X.fallVon(t.satz, g), gat = f && gattung(g, f); return gat ? genau(t, (o) => low(o) === X.pronomen(gat, f)) : `Fall oder Geschlecht nicht eindeutig: ${t.satz}`; }
  if (/^pron-schreiben/.test(k)) { const g = adjIn(t.q), [s1, s2] = t.text.split('\n'), f = X.fallVon(s1, g), gat = f && gattung(g, f); return !gat ? 'nicht eindeutig' : low(s2.replace('[[0]]', g)) !== low(s1) ? 'die beiden Sätze passen nicht zusammen' : luecken(t, [X.pronomen(gat, f)]); }
  if (/^gruppen-/.test(k)) { const g = marke(t.satz), p = /\bich\b/.test(g) ? 'wir' : /\bdu\b/i.test(g) ? 'ihr' : 'sie', v = words(t.satz.slice(t.satz.indexOf(']') + 2))[0]; if ((p === 'ihr') !== (/t$|^seid$/.test(v) && v !== 'sind')) return 'Verbform passt nicht'; return genau(t, (o) => low(o) === p); }
  if (/^bezug/.test(k)) {
    const p = low(adjIn(t.q)), g = { er: 'm', sie: 'f', es: 'n' }[p], von = (n) => Object.keys(X.BEZUG).find((y) => words(X.BEZUG[y]).includes(n));
    if (k === 'bezug') return genau(t, (o) => von(words(o).pop()) === g);
    const n = t.tokens.map((x, i) => ({ w: x.w, i })).filter((x) => von(x.w)), ziel = n.filter((x) => von(x.w) === g);
    return n.length > 1 && ziel.length === 1 && eq(t.a, [String(ziel[0].i - 1), String(ziel[0].i)]) ? null : `eigene Lösung ${JSON.stringify(ziel)}`;
  }
  if (/^person-(ich|du)$/.test(k)) { const p = /m[ie]|ich/.test(t.a) && !/^d/.test(t.a) ? 'ich' : 'du', f = X.WEM.test(t.satz) ? 3 : 4; return genau(t, (o) => o === X.PERSONAL[p].split(' ')[f - 1]); }
  if (k === 'person-schreiben') { const p = /mich/.test(t.q) ? 'ich' : 'du'; return luecken(t, t.text.split(/ und (?!be)|, und |, aber /).map((s) => X.PERSONAL[p].split(' ')[(X.WEM.test(s) ? 3 : 4) - 1])); }
  if (k === 'doppelersatz') {
    const s = t.q.split('\n')[1], r = X.analyse(s);
    if (r.loesungen.length !== 1) return 'Satz nicht eindeutig: ' + s;
    const f = r.frei.map((x, i) => ({ t: x.text, k: r.loesungen[0][i] })), p4 = f.find((x) => x.k === 4), p3 = f.find((x) => x.k === 3);
    return kombis(G, t, (g) => g[0] === X.pronomen(gattung(p4.t, 4), 4) && g[1] === X.pronomen(gattung(p3.t, 3), 3));
  }
  if (k === 'text-fest') return luecken(t, FEST.find((x) => x[0].test(t.text))[1].split(' '));
  if (k === 'text') {
    const s1 = t.text.split(/[.] /)[0], a = /^(Ben|Emil|Jonas)\b/.test(s1) ? 'm' : 'f', b = PERSONB.f.test(s1) ? 'f' : PERSONB.m.test(s1) && !/den Nachbarn (im|auf)|den (Eltern|Großeltern)/.test(s1) ? 'm' : 'p';
    if (a === b) return 'beide Personen haben dasselbe Geschlecht';
    const e = TEXTFALL.find((x) => x[0].test(t.text))[1].split(' '), soll = e.map((x) => X.pronomen(x[0] === 'A' ? a : b, Number(x[1])));
    // umgekehrte Lesart ausschließen: Für die Lücke des Kindes darf das Pronomen der anderen im 1. Fall nicht zur Wahl stehen
    const x = e.findIndex((y, i) => y === 'A1' && b !== 'p' && t.gaps[i].options.map(low).includes(X.pronomen(b, 1)));
    if (e.some((y, i) => y === 'A1' && t.gaps[i].options.map(low).includes('ihr'))) return '„ihr“ als Mehrzahl von „du“ wäre auch möglich';
    return x >= 0 ? 'umgekehrte Lesart möglich' : luecken(t, soll);
  }
  /* ---- Fälle ---- */
  if (/^(frage|fall)-/.test(k)) { const f = X.fallVon(t.satz, marke(t.satz)); return f ? genau(t, (o) => o.endsWith(FRAGE[f]) && (!/Fall/.test(o) || o.startsWith(f + '.'))) : `nicht eindeutig: ${t.satz} ${JSON.stringify(X.analyse(t.satz).loesungen)}`; }
  if (/^praep-/.test(k)) { const f = X.fallVon(t.satz, marke(t.satz)); return genau(t, (o) => o === `${f}. Fall`); }
  if (/^tippen-/.test(k)) {
    const f = Number(/im (\d)\. Fall/.exec(t.q)[1]), s = satzAus(t), r = X.analyse(s), a = [];
    if (r.fehler || !r.teile.length) return r.fehler || 'keine Wortgruppe';
    r.teile.forEach((x) => { if (X.fallVon(s, x.text) === f) for (let i = x.von; i <= x.bis; i++) a.push(String(i)); });
    return uniq(r.loesungen.map((x) => x.join())).length === 1 && eq(a, t.a) ? null : `eigene Lösung ${a}, gespeichert ${t.a}: ${s}`;
  }
  if (/^fallkorb-/.test(k)) { const x = t.worte.find((w) => X.fallVon(t.satz, w.text) !== Number(t.a[w.v][0])); return x ? `anders bestimmt: ${x.text} in ${t.satz}` : null; }
  if (/^gleich-/.test(k)) { const [, g, f] = /steht „([^“]+)“ im (\d)\. Fall/.exec(t.q), l = opts(t).map((o) => X.fallVon(o, g)); if (l.includes(null) || opts(t).some((o) => !o.includes(' ' + g))) return `Satz doppeldeutig oder Gruppe am Satzanfang: ${opts(t)[l.indexOf(null)]}`; return genau(t, (o) => X.fallVon(o, g) === Number(f)); }
  /* ---- Einsetzen ---- */
  if (/^artikel-\d/.test(k)) return genau(t, (o) => X.moeglich(t.satz.replace('___', o)));
  if (/^ein-schreiben/.test(k)) {
    const alle = [].concat(...['einen', 'einem'].map((a) => (t.gaps.length > 1 ? ['einen', 'einem'].map((b) => [a, b]) : [[a]]))).filter((g) => X.moeglich(t.text.replace(/\[\[(\d)\]\]/g, (m, i) => g[Number(i)])));
    // „dem Hund den Ball“: Die Reihenfolge der Fälle ist im Satz üblich (wem vor was), darum gilt nur diese
    const r = alle.length > 1 ? alle.filter((g) => g[0] === 'einem') : alle;
    return r.length === 1 ? luecken(t, r[0]) : 'nicht eindeutig: ' + t.text;
  }
  if (k === 'artikel-schreiben') { const r = t.text.split('\n').map((s) => ['der', 'die', 'das', 'den', 'dem'].filter((a) => X.moeglich(s.replace(/\[\[\d\]\]/, a)))); return r.every((x) => x.length === 1) ? luecken(t, r.map((x) => x[0])) : `nicht eindeutig: ${t.text} ${JSON.stringify(r)}`; }
  if (/^teile-/.test(k)) return kombis(G, t, (g) => X.moeglich(fuelle(t.muster, g)));
  if (k === 'vierer') {
    const s = t.text.split('\n');
    for (let i = 0; i < 4; i++) {
      const ja = t.gaps[i].options.filter((o) => X.moeglich(s[i].replace(`[[${i}]]`, o))), nur = uniq(ja.map((o) => X.fallVon(s[i].replace(`[[${i}]]`, o), low(o))));
      if (!eq(ja, [t.gaps[i].a]) || !eq(nur, [i + 1])) return `Satz ${i + 1}: eigene Lösung ${ja} (Fall ${nur}), gespeichert ${t.gaps[i].a}`;
    }
    return luecken(t, t.gaps.map((g) => g.a));
  }
  /* ---- Steigern ---- */
  if (/^steig-[ks]-/.test(k)) { const a = adjIn(t.q), f = X.steigere(a), st = / als /.test(t.satz) ? 0 : /am ___/.test(t.satz) ? 1 : -1; return st < 0 ? 'Stufe im Satz nicht erkennbar' : genau(t, (o) => o === f[st]); }
  if (/^steig-schreiben/.test(k)) { const f = X.steigere(adjIn(t.q)); return luecken(t, [f[/ als /.test(t.text) ? 0 : 1]]); }
  if (k === 'alswie-satz') return genau(t, (o) => / als /.test(o) && !/ (so|wie) /.test(o));
  if (k === 'alswie-gleich') return / (so|genauso) /.test(t.satz) ? genau(t, (o) => o === 'wie') : 'so oder genauso fehlt';
  if (k === 'alswie-schreiben') return luecken(t, t.text.split(/\n|, aber /).map((s) => (/ (so|genauso) /.test(s) ? 'wie' : 'als')));
  if (/^stufe-/.test(k)) {
    const w = marke(t.satz), treffer = [];
    Object.keys(env.D.steigern).forEach((a) => { const f = X.steigere(a), roh = a.replace(/e$/, ''), vorn = /\] [A-ZÄÖÜ]/.test(t.satz); [[a, roh], [f[0]], [f[1].slice(0, -2)]].forEach((l, i) => l.forEach((s) => (vorn ? ['e', 'er', 'es', 'en'] : ['']).forEach((e) => { if (s + e === w) treffer.push(i); }))); });
    const st = uniq(treffer); // vor dem Nomen immer mit Endung, hinter „ist“ immer ohne
    return st.length === 1 ? genau(t, (o) => o === ['Grundform', '1. Vergleichsstufe', '2. Vergleichsstufe'][st[0]]) : 'Stufe nicht eindeutig: ' + w;
  }
  if (k === 'ordnen') { const g = t.a[0], f = X.steigere(g); return eq(t.a, [g, f[0], 'am ' + f[1]]) ? null : `eigene Reihe ${f}`; }
  if (/^ende-er/.test(k)) { const grund = (o) => ENDUNG_ER.includes(words(o.replace('.', '')).pop()); return genau(t, (o) => grund(o) === /Grundform/.test(t.q)); }
  if (k === 'vor-nomen-schreiben') { const satz = t.text.replace('[[0]]', '___'), f = X.steigere(adjIn(t.q)), e = endungVor(satz); return e ? luecken(t, [(/ als /.test(satz) ? f[0] : f[1].slice(0, -2)) + e]) : 'Endung nicht bestimmbar: ' + satz; }
  if (/^vor-nomen/.test(k)) {
    const satz = (t.satz || t.muster).replace('{0}{1}', '___'), a = adjIn(t.q), f = X.steigere(a), e = endungVor(satz), form = (/ als /.test(satz) ? f[0] : f[1].slice(0, -2)) + e;
    if (!e) return 'Endung nicht bestimmbar: ' + satz;
    const zahl = uniq(opts(k === 'vor-nomen' ? t : { options: t.slots[0].opts }));
    // „der ältere Baum“ wäre möglich; mit „als“ ist der Satz dagegen eindeutig
    if (!/ als /.test(satz) && zahl.some((o) => o.startsWith(f[0]))) return 'die andere Vergleichsstufe steht als falsche Antwort da, wäre aber möglich';
    return k === 'vor-nomen' ? genau(t, (o) => o === form) : kombis(G, t, (g) => g.join('') === form);
  }
  if (k === 'reihe-schreiben') return luecken(t, X.steigere(t.text.split(' ')[0]));
  if (/^(alter|zwei)-schreiben$/.test(k)) {
    const s = t.text.split('\n').filter((x) => /\[\[/.test(x)).join(' ').match(/[^.]*?\[\[\d\]\][^)]*\(\S+\)/g);
    if (k === 'alter-schreiben') { const al = {}; t.text.replace(/(\S+) ist (\d+) Jahre/g, (m, n, j) => { al[n] = Number(j); }); if (s.some((x) => { const m = /(\S+) ist \[\[\d\]\] als (\S+) \((\S+)\)/.exec(x); return (al[m[1]] > al[m[2]]) !== (m[3] === 'alt'); })) return 'Alter und Satz passen nicht zusammen'; }
    return luecken(t, s.map((x) => X.steigere(/\((\S+)\)/.exec(x)[1])[/ als /.test(x) ? 0 : 1]));
  }
  /* ---- Wortbau ---- */
  if (/^familie-(karten|nomen)/.test(k)) {
    const f = X.FAMILIE[adjIn(t.q)], w = t.tokens ? t.tokens.map((x) => x.w) : opts(t);
    if (!f) return 'Wortfamilie fehlt in der eigenen Liste';
    return t.tokens ? (eq(w.map((x, i) => (f.test(x) ? String(i) : null)).filter(Boolean), t.a) ? null : `eigene Familie ${w.filter((x) => f.test(x))}`) : genau(t, (o) => f.test(o));
  }
  if (k === 'zusammen-artikel') { const w = adjIn(t.q), l = Object.keys(X.LETZTER).filter((x) => w.endsWith(low(x))).sort((a, b) => b.length - a.length)[0]; return l ? genau(t, (o) => o === X.LETZTER[l]) : 'letzter Teil unbekannt: ' + w; }
  if (k === 'zusammen-art' || k === 'zusammen-korb') {
    const teil = (w) => (Object.keys(X.LETZTER).some((x) => w.toLocaleLowerCase('de').endsWith(x.toLocaleLowerCase('de'))) ? 'Nomen' : /(süß|hoch|leicht|hart|kalt|grün|schnell|weich|blau|rund|klar|stark|scharf|groß|dunkel)$/i.test(w) ? 'Adjektiv' : /(heben|halten|kommen|nehmen|lassen|sitzen|lernen|rütteln|melden|gehen)$/i.test(w) ? 'Verb' : '?');
    if (k === 'zusammen-art') { const w = t.q.split(' = ')[1]; return genau(t, (o) => o === teil(w)); }
    const x = t.worte.find((w) => teil(w.text) !== t.a[w.v]);
    return x ? `anders bestimmt: ${x.text}` : null;
  }
  if (k === 'nachsilbe-nomen') return X.nachsilbenArt(t.a) === 'N' && opts(t).every((o) => o === cap(o)) ? null : 'Lösung ist kein Nomen mit Nachsilbe';
  if (k === 'nachsilbe-art') { const w = /Wort: ([^.]+)\./.exec(t.q); const c = X.nachsilbenArt(w ? w[1] : /neues Wort: (\S+)/.exec(t.q)[1]); return genau(t, (o) => KLASSE[o] === c); }
  if (k === 'gegenteil') return luecken(t, t.text.split('\n').map((x) => 'un' + x.split(' ')[0]));
  if (k === 'gegenteil-los') return luecken(t, t.text.split('\n').map((x) => { const [, was, w] = /^(nicht|ohne) (\S+) –/.exec(x); return was === 'nicht' ? 'un' + w : low(w.replace(/^(Wort|Haar|Schmerz|Hilf)e(n?)$/, '$1').replace(/^Zähne$/, 'Zahn').replace(/^Farbe$/, 'Farb')) + 'los'; }));
  if (k === 'ohne') return genau(t, (o) => /los$/.test(o));
  if (k === 'familie-schreiben') { const s = t.text.split('\n'), w = s.map(X.famWort); return s.length !== 2 || w[0] === w[1] ? 'zwei verschiedene Sätze erwartet' : s.some((x, i) => t.gaps[i].a.map(low).includes(low(adjIn(t.q)))) ? 'das Stammwort steht schon in der Frage' : luecken(t, w); }
  if (k === 'familie-text') { const x = luecken(t, t.text.split('\n').map(X.famWort)); if (x) return x; }
  if (k === 'familie-text') return t.bank.length === t.gaps.length + 1 && uniq(t.gaps.map((g) => g.a)).length === t.gaps.length ? null : 'Wortspeicher: genau ein Wort bleibt übrig';
  if (/^(vorsilbe|bedeutung|was-ist)$/.test(k)) return opts(t).filter((o) => o === t.a).length === 1 && opts(t).length >= 3 ? null : 'Auswahl';
  if (/^(nomen-bauen|dreiteilig)$/.test(k)) {
    const w = t.a.join(''), c = X.nachsilbenArt(w), gr = w === cap(w);
    if ((c === 'N') !== gr || c === '?') return `Großschreibung passt nicht zur Nachsilbe: ${w}`;
    return kombis(G, t, (g) => eq(g, t.a));
  }
  return 'keine unabhängige Prüfung für ' + k;
}

/* ======================= Texte ======================= */
const FACHWORT = /Subjekt|Objekt|Satzglied|Komparativ|Superlativ|Positiv\b|Präfix|Suffix|Präposition|Adverb|Numerale|Kasus|Dativ|Akkusativ|Genitiv|Nominativ|Singular|Plural|Konjunktion|Prädikat/;
const wortIn = (s, w) => new RegExp('(^|[^A-Za-zÄÖÜäöüß])' + String(w).replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '($|[^A-Za-zÄÖÜäöüß])', 'i').test(s);
function texte({ G, W }, t) {
  const bad = [], tip = t.tip, alles = [t.q, tip, t.sol, t.satz, t.text, t.muster].filter(Boolean).join(' ');
  if (FACHWORT.test(alles)) bad.push('Fachwort der Klasse 5: ' + FACHWORT.exec(alles)[0]);
  if (/ {2}|undefined|\bnull\b| [.,]/.test(alles.replace(/\n/g, ' '))) bad.push('kaputter Text: ' + alles);
  if (/\d\. Fall/.test(tip)) bad.push('Tipp nennt die Fallnummer');
  if (/^(frage|fall)-/.test(t.k)) { const f = String(t.a).replace(/^\d\. Fall: /, ''); if (tip.includes(f.replace('?', ''))) bad.push('Tipp nennt die richtige Frage'); }
  // Antwort im Tipp: nur erlaubt, wenn er mindestens zwei falsche Antworten ebenfalls nennt (Proben mit allen Möglichkeiten)
  const lsg = t.options ? [].concat(t.a) : t.gaps ? t.gaps.map((g) => [].concat(g.a)[0]) : t.slots ? t.a.filter((x) => x.length > 2).concat(t.a.join('')) : [];
  const falsch = t.options ? opts(t).filter((o) => o !== String(t.a)) : t.gaps ? ['wer', 'wem', 'wen', 'als', 'wie', 'mich', 'mir'] : [].concat(...t.slots ? t.slots.map((s) => s.opts.filter((o) => !t.a.includes(o))) : []);
  // kleine Wörter kommen in jedem Satz vor: Bei ihnen zählt nur, wenn sie allein in Anführungszeichen stehen
  const nennt = (a) => (String(a).length <= 3 ? tip.toLocaleLowerCase('de').includes(`„${String(a).toLocaleLowerCase('de')}“`) : wortIn(tip, a));
  lsg.forEach((a) => { if (nennt(a) && falsch.filter((o) => wortIn(tip, o)).length < 2) bad.push(`Tipp verrät „${a}“: ${tip}`); });
  // Körbe: Die Erklärung sagt, was am gewählten Korb nicht passt. Sie nennt nie den richtigen
  if (t.type === 'd5-wort-koerbe' && !/^fallkorb/.test(t.k)) t.worte.forEach((w) => t.koerbe.filter((k) => k !== t.a[w.v]).forEach((k) => {
    const g = Object.assign({}, t.a, { [w.v]: k }), e = G.explain(t, G.check(t, g), g);
    if (typeof e !== 'string' || !/[.“!?]$/.test(e) || new RegExp(`\\b(ist|sind) (ein|eine) |\\b${t.a[w.v]}\\b(?!en)`, 'i').test(e.replace(/„[^“]*“/g, ''))) bad.push(`Erklärung nennt den richtigen Korb: ${e}`);
  }));
  if (/^teile-adj/.test(t.k) && t.slots[1].opts.some((x) => X.GEBEUGT.test(x))) bad.push('Adjektiv mit doppeltem e: ' + t.slots[1].opts);
  if (/Sonstigen/.test(t.sol)) bad.push('Lösungssatz beginnt falsch: ' + t.sol);
  if (t.type === 'cloze' && t.gaps.every((g) => g.options && g.options.length < 2)) bad.push('Lücke ohne Auswahl');
  // jede einzelne falsche Antwort wird erklärt
  const gibts = t.options ? falsch.map((o) => (Array.isArray(t.a) ? [o] : o)) : t.type === 'd5-wort-tippen' ? t.tokens.map((_, i) => [String(i)]).filter((g) => !G.check(t, g).ok) : [G.types[t.type].wrong(t)];
  gibts.forEach((g) => { const r = G.check(t, g), e = G.explain(t, r, g); if (r.ok) bad.push('falsche Antwort gilt: ' + g); else if (typeof e !== 'string' || !/[.“!?]$/.test(e) || / {2}|undefined|null|NaN/.test(e) || FACHWORT.test(e)) bad.push(`Erklärung kaputt: ${e}`); else if (/^(fall|praep)-/.test(t.k) && e.includes(String(t.a).slice(0, 7))) bad.push('Erklärung nennt den richtigen Fall: ' + e); });
  if (t.options && t.options.length < 3) bad.push('weniger als drei Antworten');
  if (W.istTun(t) !== !/wahl|choice/.test(t.type)) bad.push('istTun');
  return bad;
}

/* ======================= Daten ======================= */
function daten({ D, W, d5, sgd }) {
  const bad = [], doppelt = (l, was) => { const s = new Set(); l.forEach((x) => { if (s.has(x)) bad.push(`${was} doppelt: ${x}`); s.add(x); }); };
  Object.keys(D).forEach((k) => { if (Array.isArray(D[k]) && D[k][0] && D[k][0].id) doppelt(D[k].map((x) => x.id), k); });
  Object.keys(D.nomen).forEach((w) => {
    const n = D.nomen[w], hat = (f, k, pl) => (X.FORMEN.get(f) || []).some((x) => x.w === w && x.k === k && x.pl === pl);
    if (X.GENUS[w] !== n.g) bad.push(`Nomen ${w}: Geschlecht ${n.g}, eigene Liste ${X.GENUS[w]}`);
    else if (!hat(n.gen, 2, false) || !hat(n.pl, 1, true) || !hat(n.dpl, 3, true)) bad.push(`Nomen ${w}: Formen ${n.gen}, ${n.pl}, ${n.dpl} weichen von den eigenen ab`);
  });
  // gebeugte Adjektive: kein doppeltes e (müde → des müden Igels)
  Object.keys(D.nomen).forEach((w) => D.nomen[w].adj.forEach((adj) => [1, 2, 3, 4].forEach((k) => [false, true].forEach((pl) => { const x = W.np({ n: D.nomen[w], pl }, k, { adj }); if (X.GEBEUGT.test(x.adj)) bad.push('falsch gebeugt: ' + x.text); }))));
  D.bautexte.forEach((b) => b.s.forEach((x, i) => { if (X.famWort(x.t) !== x.w) bad.push(`Familientext: „${x.t}“: eigene Lösung ${X.famWort(x.t)}, Daten ${x.w}`); if (!i && x.auch) bad.push('Stammwort zum Selbstschreiben: ' + x.w); }));
  D.doppel.forEach((e) => { if (X.doppelArt(e.N) !== 'Nomen' || X.doppelArt(e.s) !== { V: 'Verb', A: 'Adjektiv' }[e.c]) bad.push('gleiches Wort, andere Wortart: ' + e.w); });
  // Wendungen, in denen Artikel oder Vorwort verschmelzen, dürfen nicht vor der Zielgruppe stehen
  D.rahmen.forEach((r) => { if (r.text && /\b(zum|zur|beim|vom|im|am|ins|ans|in|auf|unter|neben|wegen|trotz|während) §/i.test(r.text)) bad.push('Wechselwort vor der Zielgruppe: ' + r.text); if (r.fall === 2 && !/^\S+ \S+ § [a-zäöü]/.test(r.text)) bad.push('2. Fall nicht direkt hinter seinem Nomen und vor dem Verb: ' + r.text); });
  // wechselt das Subjekt vor der Lücke, könnte dort auch das Kind selbst gemeint sein („die Partie gefällt ihm“)
  D.pron.texte.forEach((x) => { if (!/\[\[A1\]\][^.,]*\[\[B\d\]\][^.,]*\[\[B\d\]\]|\[\[B\d\]\][^.,]*\[\[A1\]\]/.test(x.s)) bad.push('Pronomentext: Subjektwechsel vor einer Lücke: ' + x.s); });
  D.saetze.forEach((s) => {
    const c = X.bestimme(s.tok);
    c.forEach((x, i) => { if (x !== s.tok[i].c) bad.push(`Wortart: „${s.tok[i].w}“ in „${s.tok.map((y) => y.w + y.p).join(' ')}“: eigene Liste ${x}, Daten ${s.tok[i].c}`); });
    // Bindewörter: „und“, „oder“, „aber“ allein sind für diese Stufe zu leicht
    if (s.set === 3 && !s.tok.some((x) => x.c === 'K' && !/^(und|oder|aber)$/i.test(x.w))) bad.push('nur leichte Bindewörter: ' + s.id);
    if (/\b(mein|dein|sein|unser|dieser|diese|sich|man|wer|kein|viele|alle)\b/i.test(s.id)) bad.push('Fürwort im Satz: ' + s.id);
  });
  ['N', 'A', 'V'].forEach((k) => D.staemme.forEach((s) => { if (/ß/.test(s[k]) || (k === 'V' && /^(stärken|träumen|reisen|fliegen|regeln|schwächen|fischen)$/.test(s[k]))) bad.push('Großbuchstaben-Karte: ' + s[k]); }));
  Object.keys(D.steigern).forEach((a) => {
    const s = D.steigern[a], f = X.steigere(a);
    if (!eq([s.k, s.s], f)) bad.push(`Steigern ${a}: ${s.k}, ${s.s}, eigene Regel ${f}`);
    if (/^(gesund|schmal|nass|glatt|blass|rot|fromm|krumm|tot|leer|einzig|gern|dunkel|teuer)$/.test(a)) bad.push('Steigern: nicht eindeutig ' + a);
    s.fk.concat(s.fs).forEach((x) => { if ([a, s.k, s.s].includes(x)) bad.push('falsche Form ist richtig: ' + x); });
  });
  // Gegensätze müssen in den Reihen dieselben Dinge andersherum ordnen
  [['klein', 'groß'], ['lang', 'kurz'], ['stark', 'schwach'], ['alt', 'jung'], ['kalt', 'warm'], ['leise', 'laut'], ['dick', 'dünn'], ['schwer', 'leicht'], ['schnell', 'langsam']].forEach(([a, b]) => D.reihen.filter((x) => x.adj === a).forEach((x) => D.reihen.filter((y) => y.adj === b).forEach((y) => {
    const g = x.d.map((d) => d.w).filter((w) => y.d.some((d) => d.w === w)), h = y.d.map((d) => d.w).filter((w) => g.includes(w)).reverse();
    if (!eq(g, h)) bad.push(`Reihen ${a}/${b} widersprechen sich: ${g} und ${h}`);
  })));
  D.familien.forEach((f) => { f.m.forEach((w) => { if (!X.FAMILIE[f.w].test(w)) bad.push(`Familie ${f.w}: „${w}“ passt nicht zum eigenen Muster`); }); f.f.forEach((w) => { if (X.FAMILIE[f.w].test(w) || /^(Würfel|Fährte|Gefahr|Werft|fertig|Gefährte)$/.test(w)) bad.push(`Familie ${f.w}: „${w}“ ist kein Fremder`); }); if (f.st === 5 && f.f.some((w) => w !== cap(w))) bad.push('Fremde der Stufe 5 sind Nomen: ' + f.w); });
  D.zusammen.forEach((z) => { if (z.g !== 'A' && z.g === z.g1) bad.push('Artikel verrät nichts, beide Teile gleich: ' + z.w); });
  /* gleiche Sätze in den Nachbarstationen */
  const norm = (s) => String(s).replace(/_[A-Z?-]/g, '').replace(/[^A-Za-zÄÖÜäöüß ]/g, '').replace(/\s+/g, ' ').trim().toLocaleLowerCase('de'), fremd = new Set(), sammle = (x, tiefe) => { if (typeof x === 'string') { if (x.trim().split(' ').length > 2) fremd.add(norm(x)); } else if (x && typeof x === 'object' && tiefe < 7) { if (Array.isArray(x.tok)) fremd.add(norm(x.tok.map((y) => y.w).join(' '))); Object.keys(x).forEach((k) => sammle(x[k], tiefe + 1)); } };
  sammle(d5, 0); sammle(sgd, 0);
  const eigen = D.saetze.map((s) => s.tok.map((x) => x.w).join(' ')).concat(D.rahmen.map((r) => r.text || ''), D.vergleiche.map((x) => x.s), D.vorNomen.map((x) => x.s), D.vorsilben.map((x) => x.s), D.bedeutung.map((x) => x.s), D.nomenBau.map((x) => x.s), D.dreiteilig.map((x) => x.s), ...D.bautexte.map((x) => x.s.map((y) => y.t)), D.pron.bezug.map((x) => x.s.replace(/\{.:|\}/g, '')), ...D.doppel.map((x) => [x.N, x.s]));
  eigen.forEach((s) => { const n = norm(s.replace(/[[\]]/g, '')); if (n.split(' ').length > 2 && fremd.has(n)) bad.push('Satz steht schon in einer anderen Station: ' + s); });
  return bad;
}

/* ======================= Gegenproben ======================= */
/** absichtlich falsche Aufgaben: Jede muss gemeldet werden */
function gegenproben(env) {
  const F = [1, 2, 3, 4].map((k) => `${k}. Fall: ${FRAGE[k]}`), sol = 'Das ist nur eine Gegenprobe.', b = { sol, tip: 'Stelle die Frage mit dem Verb.', q: 'In welchem Fall stehen die markierten Wörter?', shuffle: false };
  const wahl = (k, satz, a, options = F, o = {}) => Object.assign({ type: 'd5-wort-wahl', k, satz, a, options }, b, o);
  const proben = {
    'falscher Fall': wahl('fall-4', 'Der Arzt hilft [dem Kind].', F[3]),
    'doppeldeutiger Satz': wahl('fall-4', 'Die Tante weckt [die Katze].', F[3]),
    'zwei richtige Artikel': wahl('artikel-4', 'Der Trainer lobt ___ Schüler.', 'den', ['den', 'die', 'dem']),
    'Mehrzahl geht auch': { type: 'd5-wort-teile', k: 'teile-adj-3', muster: 'Der Arzt hilft {0} {1} Mädchen.', slots: [{ label: 'Artikel', opts: ['dem', 'den'] }, { label: 'Adjektiv', opts: ['kleinen', 'kleine'] }], a: ['dem', 'kleinen'], q: 'Setze „das kleine Mädchen“ richtig ein.', tip: b.tip, sol },
    'Tipp mit Lösung': wahl('artikel-3', 'Der Arzt hilft ___ Kind.', 'dem', ['dem', 'das', 'den'], { tip: 'Hier passt nur „dem“.' }),
    'Tipp mit Fallnummer': wahl('fall-3', 'Der Arzt hilft [dem Kind].', F[2], F, { tip: 'Es ist der 3. Fall.' }),
    'falsche Steigerung': wahl('steig-k-u', 'Ein Bus ist ___ als ein Besen.', 'langer', ['langer', 'lang', 'längsten'], { q: 'Setze „lang“ richtig ein.' }),
    'falsche Wortart': { type: 'd5-wort-tippen', art: 'satz', k: 'satz-A', lv: 4, q: 'Tippe alle Adjektive an.', tokens: ['Der', 'kleine', 'Igel', 'frisst', 'eine', 'fette', 'Raupe'].map((w) => ({ w })), a: ['1'], tip: b.tip, sol },
    'falsches Pronomen': wahl('pron-3', 'Der Hut passt [der Lehrerin].', 'ihm', ['ihm', 'ihr', 'sie', 'ihn']),
    'Korb-Erklärung mit Lösung': { type: 'd5-wort-koerbe', k: 'karten', q: 'Ordne nach Wortarten.', worte: [{ v: 'mutig', text: 'mutig' }], koerbe: ['Nomen', 'Verb', 'Adjektiv'], a: { mutig: 'Adjektiv' }, tip: b.tip, sol, explain: () => '„mutig“ ist ein Adjektiv.' },
    'doppeltes e': { type: 'd5-wort-teile', k: 'teile-adj-3', muster: 'Der Arzt hilft {0} {1} Kind.', slots: [{ label: 'Artikel', opts: ['dem', 'das'] }, { label: 'Adjektiv', opts: ['müdeen', 'müdee'] }], a: ['dem', 'müdeen'], q: 'Setze „das müde Kind“ richtig ein.', tip: b.tip, sol },
    'gleiches Wort, falsche Wortart': wahl('doppel', 'DER [JUNGE] HUND BELLT LAUT.', 'Nomen', ['Nomen', 'Verb', 'Adjektiv', 'Pronomen']),
    'Wortfamilie vertauscht': { type: 'cloze', k: 'familie-text', q: 'Setze die Wörter ein.', text: 'Lea strahlt vor Freude, sie ist [[0]].\nNach der Niederlage weint Tom, er ist [[1]].', bank: ['glücklich', 'unglücklich', 'Glück'], gaps: [{ a: 'unglücklich' }, { a: 'glücklich' }], tip: b.tip, sol },
    'Endung vor dem Nomen': { type: 'cloze', k: 'vor-nomen-schreiben', q: 'Schreibe „alt“ gesteigert.', text: 'Das ist der [[0]] Baum im ganzen Park.', gaps: [{ a: 'ältesten', typed: true }], tip: b.tip, sol },
    'verwandtes Wort als Fremder': { type: 'd5-wort-tippen', art: 'karten', k: 'familie-karten-5', q: 'Welche Wörter gehören zur Wortfamilie „werfen“?', tokens: ['Wurf', 'Werfer', 'Würfel', 'Wurm'].map((w) => ({ w })), a: ['0', '1'], tip: b.tip, sol },
  };
  // falsche Datensätze: Kopie der Daten ändern, die Datenprüfung muss mehr melden als vorher
  const vorher = daten(env).length, daneben = {
    'Steigerung mit falschem Umlaut': (D) => { D.steigern.laut.k = 'läuter'; },
    'falsches Geschlecht': (D) => { D.nomen.Koffer.g = 'n'; },
    'falsche Mehrzahl': (D) => { D.nomen.Hund.dpl = 'Hunde'; },
    'falsche Wortart im Satz': (D) => { D.saetze[0].tok[0].c = 'A'; },
    'verwandtes Wort als Fremder': (D) => { D.familien.find((f) => f.w === 'werfen').f[0] = 'Würfel'; },
    'Wechselwort vor der Wortgruppe': (D) => { D.rahmen.find((r) => r.fall === 3).text = 'Er sitzt neben §.'; },
    'Satz passt nicht zum Familienwort': (D) => { D.bautexte[0].s[1].w = 'unglücklich'; },
    'nur leichte Bindewörter': (D) => { D.saetze.find((s) => s.set === 3).tok.forEach((x) => { if (x.c === 'K') x.w = 'und'; }); },
    'widersprüchliche Reihe': (D) => { D.reihen.find((r) => r.adj === 'kurz').d.reverse(); },
  };
  const blind = Object.keys(daneben).filter((n) => { const D = JSON.parse(JSON.stringify(env.D)); daneben[n](D); return daten(Object.assign({}, env, { D })).length <= vorher; });
  return blind.map((n) => 'Gegenprobe nicht bemerkt: ' + n).concat(Object.keys(proben).filter((n) => { const t = proben[n]; let r = null; try { r = nachpruefen(env, t); } catch (e) { r = null; } return !r && !texte(env, t).length; }).map((n) => 'Gegenprobe nicht bemerkt: ' + n));
}

/** Inhalt ohne Reihenfolge der Antworten: So viele wirklich verschiedene Aufgaben gibt es */
const kern = (t) => JSON.stringify([t.k, t.q, t.satz, t.text, t.muster, t.tokens && (t.art === 'karten' ? t.tokens.map((x) => x.w).sort() : t.tokens.map((x) => x.w)), t.worte && t.worte.map((x) => x.text).sort(), t.items && t.items.slice().sort(), /^(gleich-|ende-er|alswie-satz)/.test(t.k) && opts(t).sort(), t.a && !t.worte && !t.tokens ? t.a : null]);
function zaehlen(n) {
  const { G, def } = load(), out = [];
  def.skills.forEach((s) => { const row = [s.id]; for (let lv = 1; lv <= 8; lv++) { const da = new Set(); for (let i = 0; i < n; i++) { const t = G.build(def, s.id, lv, i * 7919 + lv); if (t) da.add(kern(t)); } row.push(da.size); } out.push(row); });
  return out;
}

const TUN_AB = 3, OHNE_TUN = { 'k4-wort-faelle': [8] };
function props(n = 60) {
  const env = load(), { G, W, def } = env, bad = env.errors.slice(), arten = new Set(), melde = (x) => { if (bad.length < 300) bad.push(x); };
  // Der Rahmen nimmt Klasse 4 erst nach seiner Öffnung an (einbau.md, Schritt 1); diese eine Meldung gehört nicht hierher
  const l = G.lint(def, { n: Math.min(n, 40) });
  l.bad.filter((x) => !/^grade /.test(x)).forEach(melde);
  daten(env).forEach(melde);
  gegenproben(env).forEach(melde);
  let count = 0, nulls = 0;
  def.skills.forEach((s) => {
    for (let lv = 1; lv <= 8; lv++) {
      const da = new Set();
      let tun = 0, da2 = 0;
      for (let i = 0; i < n; i++) {
        const seed = i * 104729 + lv * 31 + 7, at = `${s.id} Stufe ${lv} Startwert ${seed}`;
        let t = null;
        try { t = G.build(def, s.id, lv, seed); } catch (e) { melde(`${at}: ${e.message}`); continue; }
        if (!t) { nulls++; continue; }
        count++; da2++; arten.add(t.k); da.add(kern(t));
        if (W.istTun(t)) tun++;
        // der Fehler von gestern bringt denselben Satz wieder
        if (t.id && i < 20) { const u = G.build(def, s.id, lv, seed, { id: t.id }); if (!u || kern(u) !== kern(t)) melde(`${at} ${t.k}: Kennung ${t.id} bringt eine andere Aufgabe`); }
        let r;
        try { r = nachpruefen(env, t); } catch (e) { r = 'Prüfer: ' + e.message; }
        if (r) melde(`${at} ${t.k}: ${r}`);
        texte(env, t).forEach((x) => melde(`${at} ${t.k}: ${x}`));
      }
      if (lv >= TUN_AB && !(OHNE_TUN[s.id] || []).includes(lv) && tun * 3 < da2) melde(`${s.id} Stufe ${lv}: nur ${tun} von ${da2} Aufgaben zum Tun`);
      if (n >= 60 && da.size < 25) melde(`${s.id} Stufe ${lv}: nur ${da.size} verschiedene Aufgaben unter ${da2}`);
    }
  });
  const b = require('./wort4-beispiele')(env, nachpruefen);
  b.bad.forEach(melde);
  return { bad, count, lintCount: l.count, nulls, arten: Array.from(arten).sort(), beispiele: b.count };
}
/** alle Wörter der Datendatei, für eine Rechtschreibprüfung von Hand */
props.woerter = () => uniq((fs.readFileSync(path.join(ROOT, FILES[10]), 'utf8').match(/[A-Za-zÄÖÜäöüß]+/g) || [])).sort();
props.load = load;
props.zaehlen = zaehlen;
props.kern = kern;
module.exports = props;
