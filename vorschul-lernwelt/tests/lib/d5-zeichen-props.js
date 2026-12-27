/* Eigenschaftsprüfung der Station „Zeichen-Setzer“ (js/games/gym/d5-zeichen-daten.js, d5-zeichen-tasks.js, d5-zeichen.js). Läuft ganz in Node: die
   Dateien werden in eine eigene Umgebung mit wenigen Attrappen geladen (keine Oberfläche). Benutzt von tests/lint-d5-zeichen.js und
   tests/suites/d5-zeichen.js (Teil „logik“).
   (1) daten(): JEDER Eintrag der Datensätze einmal gegen den unabhängigen Nachlöser tests/lib/d5-zeichen-regeln.js (eigenes Wörterverzeichnis,
       kein Code der Station): Satzart, Kommas und ihr Grund, wörtliche Rede (genau eine Lesart), Satzgrenzen in Texten ohne Zeichen.
   (2) je Fertigkeit und Stufe n erzeugte Aufgaben: LT.gym.lint, dann Nachrechnen allein aus dem Gezeigten (Wörter, feste Zeichen, Frage,
       Antwortmöglichkeiten); beim Sinnunterschied wird die Aufgabe aus dem Fragetext gelesen.
   (3) nachgestellte Fehler: jedes Zeichen fehlt, ist falsch oder steht zusätzlich: die Erklärung passt zur Stelle, jede Fehlerart kommt vor.
   (4) Vorgaben der acht Stufen, Vielfalt, „Verbessere“-Aufgaben sind wirklich falsch.
   Grenze der Prüfung: Ob ein Satz natürlich klingt und ob ein Text eine zweite Satzgrenze zulässt, entscheidet ein Mensch. Die wenigen Stellen,
   an denen der Nachlöser eine zweite Grenze nicht ausschließen kann, stehen in VON_HAND (gelesen und als falsch beurteilt, mit Grund). */
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const X = require('./d5-zeichen-regeln');

const ROOT = path.resolve(__dirname, '..', '..');
const FILES = ['js/games/gym/_zahl.js', 'js/games/gym/_eingabe.js', 'js/games/gym/_typen.js', 'js/games/gym/_rahmen.js',
  'js/games/gym/d5-zeichen-daten.js', 'js/games/gym/d5-zeichen-tasks.js', 'js/games/gym/d5-zeichen.js'];
const ID = 'd5-zeichen';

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
  return { G: window.LT.gym, Z: window.LT.gym.zeichen, D: window.LT.gym.zeichenDaten, errors };
}

/* ---------------- kleine Helfer, getrennt vom Code der Station ---------------- */
const nums = (o) => Object.keys(o).map(Number).sort((a, b) => a - b);
const J = (o) => nums(o).map((i) => i + o[i]).join(' ');
const gapsOf = (t, a) => { const g = []; for (let i = 0; i <= t.words.length; i++) g.push((t.fest[i] || '') + (a[i] || '')); return g; };
/** Satz mit Zeichen → { words, gaps } (eigener Zerleger: Zeichen vor und nach jedem Wort) */
function lesen(text) {
  const words = [], gaps = [''];
  text.split(/\s+/).forEach((tok) => {
    const m = /^([„]?)([^„“.,?!:]+)([“.,?!:]*)$/.exec(tok);
    if (!m) throw new Error('nicht lesbar: ' + tok);
    gaps[words.length] += m[1];
    words.push(m[2]);
    gaps[words.length] = m[3];
  });
  return { words, gaps };
}
/** Wörter so, wie das Kind sie anfangs sieht */
const gezeigt = (t) => t.words.map((w, i) => (t.klein && t.klein.includes(i) ? w[0].toLowerCase() + w.slice(1) : w));

/* Satzgrenzen, die der Nachlöser nicht ausschließt. Alle gelesen: Jede verlangt ein Subjekt oder Satzglied HINTER dem fertigen Satz
   („Es ist fast zwei Meter groß die Pflegerin“) oder trennt ein Verb von seinem Zusatz („vor“, „aus“) und ist daher kein richtiger Satz. */
const VON_HAND = [
  'groß die Pflegerin | füttert', 'darin Ida | schüttelt', 'warnt vor | der Gefahr geht', 'fehlt die Schrift | kommt', 'bekannt | vor ihre Cousine',
  'bald | aus Forscher', 'Bodens die Dörfer | in der Nähe', 'in der Ferne | eine Straße bleibt',
].map((s) => s.toLowerCase());

/* ---------------- (1) Datensätze ---------------- */
function daten(Z, D) {
  const bad = [];
  let count = 0;
  Object.keys(D.satz).forEach((k) => D.satz[k].forEach((s) => {
    count++;
    const p = lesen(s), z = X.satzzeichen(p.words);
    if (z !== s.slice(-1)) bad.push(`Satzart ${z}: ${s}`);
    if (new Set(D.satz[k]).size !== D.satz[k].length) bad.push('doppelt in ' + k);
  }));
  const ids = [];
  ['reihen', 'gegensatz', 'ohne', 'doppelt', 'dass', 'mitte', 'vorfeld', 'undneben', 'mix'].forEach((l) => D[l].forEach((_, i) => ids.push(`k:${l}:${i}:o`)));
  D.gefuege.forEach((e, i) => {
    e[1].forEach((_, n) => ids.push(`g:${i}:${n}:v:o`, `g:${i}:${n}:h:o`));
    e[2].forEach((_, j) => ids.push(`p:${i}:${j}:o`));
  });
  [['w', 'woerter'], ['g', 'gruppen']].forEach(([s, l]) => D[l].forEach((_, i) => ['0.1.2.3.4.5', '5.4.3.2.1.0', '2.4.0'].forEach((p) => ids.push(`w:${s}:${i}:${p}:u:o`))));
  D.rede.forEach((_, i) => ids.push(`r:v:${i}:x`, `r:h:${i}:x`));
  D.einschub.forEach((_, i) => ids.push(`r:e:${i}:x`));
  D.zweisatz.forEach((_, i) => ids.push(`r:z:${i}:x`));
  D.dialog.forEach((_, i) => ['v:v', 'v:h', 'h:v', 'h:h'].forEach((f) => ids.push(`d:${i}:${f}`)));
  ['texte', 'mixrede', 'redetexte'].forEach((l) => D[l].forEach((_, i) => ids.push(`x:${l}:${i}`)));
  D.saetze.forEach((s, i) => { for (let len = 3; len <= 5; len++) for (let f = 0; f <= 5 - len; f++) ids.push(`t:${i}:${f}:${len}:k`, `t:${i}:${f}:${len}:g`); });
  ids.forEach((id) => {
    count++;
    try { const m = nachrechnen(Z.bauen(id)); if (m) bad.push(id + ': ' + m); } catch (e) { bad.push(id + ': ' + e.message); }
  });
  return { bad, count };
}

/* ---------------- (2) eine Aufgabe aus dem Gezeigten nachrechnen → Fehlertext oder null ---------------- */
function nachrechnen(t) {
  if (t.type === 'choice') return auswahl(t);
  const n = t.words.length, voll = gapsOf(t, t.a), k = t.k;
  const same = (soll, name) => { const ist = {}; voll.forEach((g, i) => { if (g) ist[i] = g; }); return J(ist) === J(soll) ? null : `${name}: gespeichert ${J(ist)}, nachgerechnet ${J(soll)}`; };
  if (/^sinn/.test(k)) return sinn(t);
  if (k === 'schluss-liste') { // jeder Satz steht in einer eigenen Zeile
    const from = [0].concat(t.zeilen), soll = {};
    from.forEach((a, i) => { const b = i + 1 < from.length ? from[i + 1] : n; soll[b] = X.satzzeichen(t.words.slice(a, b)); });
    if (J(soll) !== J(t.a)) return `Schlusszeichen: gespeichert ${J(t.a)}, nachgerechnet ${J(soll)}`;
    return J(X.kommas(t.words.slice(0, from[1]))).replace(/\D+/g, ' ').trim() === nums(t.fest).filter((i) => i < from[1]).join(' ') || /^(Vorsicht|Los|Achtung|Halt|Hilfe|Bitte|Hey|Pst|Leute|Kinder|Stopp)/.test(t.words[0]) || nums(t.fest).length ? null : 'sichtbares Komma fehlt';
  }
  if (/^schluss-/.test(k)) {
    const w = gezeigt(t), len = nums(t.a).length;
    const zahl = /(drei|vier|fünf) Sätze/.exec(t.q);
    if (zahl && { drei: 3, vier: 4, fünf: 5 }[zahl[1]] !== len) return 'Zahl der Sätze stimmt nicht';
    // Großschreibung sichtbar: Der Nachlöser sucht ohne diese Hilfe; ein groß geschriebenes „kleines Wort“ muss dann ein Satzanfang sein
    const anfang = [];
    if (!t.klein) w.forEach((x, i) => { const l = x.toLowerCase(); if (i && X.istGross(x) && l !== 'leben' && (X.KLEIN.has(l) || X.FIN.has(l) || X.IMPERATIV.has(l))) { anfang.push(i); w[i] = l; } });
    const z = X.zerlegungen(w, len).filter((x) => anfang.every((i) => x.includes(i))), soll = nums(t.a).join();
    if (!z.some((x) => x.join() === soll)) return 'Satzgrenzen nicht bestätigt';
    const alt = z.filter((x) => x.join() !== soll).map((x) => x.map((e, q) => w.slice(q ? x[q - 1] : 0, e).join(' ')).join(' | ').toLowerCase()).filter((x) => !VON_HAND.some((h) => x.includes(h)));
    if (alt.length) return 'zweite Aufteilung möglich: ' + alt.join(' // ');
    let a = 0;
    for (const e of nums(t.a)) { const s = X.satzzeichen(t.words.slice(a, e)); if (s !== t.a[e]) return `Zeichen ${t.a[e]} statt ${s} nach ${t.words[e - 1]}`; a = e; }
    return null;
  }
  if (/^(rede|alles)-/.test(k)) {
    if (/^rede-/.test(k)) {
      // Der zweite Satz („Es gibt Pfannkuchen“) könnte auch erzählt sein: Die Frage muss sagen, dass beide gesprochen werden
      if ((k === 'rede-z') !== /Beide Sätze werden gesprochen/.test(t.q)) return 'Hinweis auf zwei gesprochene Sätze';
      const l = X.rede(t.words), ist = {};
      voll.forEach((g, i) => { if (g && g !== ',') ist[i] = g; });
      if (l.length !== 1) return l.length + ' Lesarten der Rede';
      return J(l[0]) === J(ist) ? null : `Rede: gespeichert ${J(ist)}, nachgerechnet ${J(l[0])}`;
    }
    const r = X.textPruefen(t.words, voll);
    if (r.bad.length) return r.bad.join(' ; ');
    const gr = {};
    nums(t.grund || {}).forEach((i) => { if (t.grund[i] !== 'r') gr[i] = t.grund[i]; });
    return J(gr) === J(r.grund) ? null : `Gründe: gespeichert ${J(gr)}, nachgerechnet ${J(r.grund)}`;
  }
  // Kommas in einem Satz
  const g = X.kommas(t.words);
  if (J(t.grund || {}) !== J(g)) return `Kommas: gespeichert ${J(t.grund || {})}, nachgerechnet ${J(g)}`;
  const soll = {};
  nums(g).forEach((i) => { soll[i] = ','; });
  soll[n] = X.satzzeichen(t.words);
  return same(soll, 'Satz');
}

function auswahl(t) {
  const v = t.options.map((o) => o.v);
  const genau = (ok) => { const r = v.filter(ok); return r.length === 1 && r[0] === t.a ? null : 'richtig wären ' + JSON.stringify(r) + ', gespeichert ' + JSON.stringify(t.a); };
  if (t.k === 'grund') {
    const p = lesen(t.q.split('\n')[1]);
    if (/Warum stehen hier Kommas/.test(t.q) !== (p.gaps.filter((g) => g.includes(',')).length > 1)) return 'Einzahl/Mehrzahl';
    const inRede = p.gaps.some((g) => g.includes('“,'));
    const gr = new Set(inRede ? ['r'].concat(Object.values(X.textPruefen(p.words, p.gaps).grund)) : Object.values(X.kommas(p.words)));
    if (gr.size !== 1) return 'Gründe ' + Array.from(gr);
    const wort = { a: /Glieder einer Aufzählung/, n: /Haupt- und Nebensatz/, g: /Gegensatz/, r: /Rede und Begleitsatz/ };
    return genau((o) => wort[Array.from(gr)[0]].test(t.options.find((x) => x.v === o).text));
  }
  if (t.k === 'richtig') {
    return genau((o) => {
      const p = lesen(t.options.find((x) => x.v === o).text), soll = nums(X.kommas(p.words)).join();
      const ist = p.gaps.map((g, i) => (g === ',' ? i : -1)).filter((i) => i >= 0).join();
      return ist === soll;
    });
  }
  return sinn(t);
}

/* ---------------- Sinnunterschied: Aufgabe aus dem Fragetext lesen ---------------- */
const TUT = { malen: 'gemalt', fotografiere: 'fotografiert', suchen: 'gesucht', zeichne: 'gezeichnet', filmen: 'gefilmt', rufe: 'gerufen', frage: 'gefragt', helfen: 'Hilfe', antworte: 'Antwort', schreibe: 'Post', schiebe: 'geschoben', fahre: 'gefahren' };
const klein = (s) => s[0].toLowerCase() + s.slice(1);
function sinn(t) {
  const setzen = t.type !== 'choice';
  const satz = setzen ? t.words.join(' ') : null;
  const ist = setzen ? nums(t.a).join() : null;
  const eq = (soll) => (ist === soll.join() ? null : `Sinn: gespeichert ${ist}, nachgerechnet ${soll}`);
  const wahl = (ok) => { const r = t.options.filter(ok); return r.length === 1 && r[0].v === t.a ? null : 'Wahl: ' + r.map((o) => o.text); };
  let m;
  switch (t.k.replace('-wahl', '')) {
    case 'sinn-anrede': {
      // Verb und Bedeutung müssen zusammenpassen: „… wird gemalt“ zu „malen“
      const w = (setzen ? satz : t.options[0].text).replace(/[.,]/g, '').split(' ');
      const name = w[3], ruf = /angesprochen/.test(t.q);
      if (w.length !== 4 || !/^(ich|wir)$/.test(w[2]) || /en$/.test(w[1]) !== (w[2] === 'wir')) return 'Form ' + w.join(' ');
      if (!t.q.includes(name)) return 'Name fehlt';
      if (!ruf && !t.q.includes(TUT[w[1]])) return 'Bedeutung passt nicht zum Verb ' + w[1];
      if (setzen) return eq(ruf ? [3] : []);
      return wahl((o) => o.text.includes(',') === ruf);
    }
    case 'sinn-personen': {
      const text = setzen ? satz : t.q.split('\n')[1];
      m = /^(Mein|Meine) (Schwester|Bruder|Freundin|Onkel|Cousin|Tante|Freund|Cousine)(,?) (\S+) und ich (.+)$/.exec(text);
      if (!m) return 'Form ' + text;
      if ((m[1] === 'Meine') !== /^(Schwester|Freundin|Tante|Cousine)$/.test(m[2])) return 'Geschlecht';
      if (setzen) return eq(/drei/.test(t.q) ? [2] : /zwei/.test(t.q) ? [] : [-1]);
      return wahl((o) => (/drei/.test(o.text)) === !!m[3]);
    }
    case 'sinn-wer': {
      if (setzen) {
        m = /^Gemeint ist: (.+?) spricht\. (.+)\.\nSetze/.exec(t.q);
        if (!m) return 'Form';
        const verb = t.words.findIndex((x) => /^(sagt|meint|behauptet|verrät|erzählt)$/.test(x));
        const vorn = t.words.slice(0, verb).join(' ');
        // Der genannte Sprecher steht vor dem Redeverb → ein Komma danach; sonst ist der Begleitsatz eingeschoben → zwei Kommas
        if (m[1] === vorn) return satz === `${m[1]} ${t.words[verb]} ${klein(m[2])}` || satz === `${m[1]} ${t.words[verb]} ${m[2]}` ? eq([verb + 1]) : 'Satz passt nicht zur Bedeutung';
        const len = m[1].split(' ').length;
        const hinten = t.words.slice(verb + 1, verb + 1 + len).join(' ').toLowerCase();
        if (hinten !== m[1].toLowerCase() || m[2] !== vorn + ' ' + t.words.slice(verb + 1 + len).join(' ')) return 'Satz passt nicht zur Bedeutung';
        return eq([verb, verb + 1 + len]);
      }
      const [q, text] = t.q.split('\n'), was = /„… (.+)“/.exec(q)[1];
      const teile = text.replace(/\.$/, '').split(', ');
      // ein Komma: die Aussage steht ganz hinter dem Komma; zwei Kommas: die Aussage umschließt den Begleitsatz
      const voll = teile.length === 2 ? teile[1] : teile[0] + ' ' + teile[2];
      return wahl((o) => voll.toLowerCase() === (o.text + ' ' + was).toLowerCase());
    }
    case 'sinn-nicht': {
      m = /^Gemeint ist: (Du sollst|Ihr sollt) (nicht|sofort) (\S+)\.\n/.exec(t.q);
      if (!m || m[3] !== t.words[2] || (m[1] === 'Du sollst') !== (t.words[0] === 'Warte')) return 'Form';
      return eq([m[2] === 'nicht' ? 1 : 2]);
    }
    case 'sinn-zu': {
      const text = setzen ? satz : t.q.split('\n')[1];
      const v = /^(.+?) (befahl|erlaubte|riet|empfahl)(,?) ((?:dem|den|der|meiner) \S+?)(,?) (.+?)\.?$/.exec(text);
      if (!v) return 'Form ' + text;
      const inf = v[6].replace(/ zu (\S+)$/, ' $1').replace(/(vor)zu(\S+)$/, '$1$2');
      const modal = v[2] === 'erlaubte' ? /^(darf|dürfen)$/ : /^(soll|sollen)$/;
      const kern = v[4].split(' ')[1].replace(/n$/, '');
      if (setzen) {
        m = /^Gemeint ist: (.+?) (soll|sollen|darf|dürfen) (selbst )?(.+)\.\n/.exec(t.q);
        if (!m || !modal.test(m[2])) return 'Form ' + t.q;
        const i1 = v[1].split(' ').length + 1;
        if (m[3]) return m[1].includes(kern) && m[4] === inf ? eq([i1 + 2]) : 'selbst: ' + t.q;
        return m[1] === 'Jemand anders' && m[4] === v[4] + ' ' + inf ? eq([i1]) : 'anders: ' + t.q;
      }
      m = /^Wer (soll|darf) (.+)\?\n/.exec(t.q);
      if (!m || !modal.test(m[1]) || m[2] !== inf || !!v[3] === !!v[5]) return 'Form ' + t.q;
      return wahl((o) => (v[5] ? o.text.includes(kern) : o.text === 'jemand anders'));
    }
    default: return 'unbekannte Art ' + t.k;
  }
}

/* ---------------- (3) Fehler nachstellen ---------------- */
const KAPUTT = /undefined|NaN|\[object|null|„“|  |\?\?|\.\.(?!\.)|“ und „“/;
/** Steht Lücke i hinter dem letzten Komma mit diesem Grund, und liegt das Bindewort (letztes Glied, Gegensatz) dazwischen? */
function nachLetztem(t, i, grund, wort) {
  const zeichen = (j) => (t.fest[j] || '') + (t.a[j] || '');
  for (let j = i - 1, gesehen = false; j >= 0; j--) {
    gesehen = gesehen || wort.test(t.words[j].toLowerCase());
    if (/[.?!„]/.test(zeichen(j))) return false;
    if (zeichen(j).includes(',')) return (t.grund || {})[j] === grund && gesehen;
  }
  return false;
}
const zeichenAn = (t, j) => (t.fest[j] || '') + (t.a[j] || '');
/** nächstes Zeichen vor und nach Lücke i */
const vorigesZeichen = (t, i) => { for (let j = i - 1; j >= 0; j--) if (zeichenAn(t, j)) return zeichenAn(t, j); return ''; };
const folgendesZeichen = (t, i) => { for (let j = i + 1; j <= t.words.length; j++) if (zeichenAn(t, j)) return zeichenAn(t, j); return ''; };
/** Grund des letzten Kommas davor im selben Satz */
const kommaVorher = (t, i) => { for (let j = i - 1; j > 0; j--) { const z = zeichenAn(t, j); if (/[.?!„]/.test(z)) return ''; if (z.includes(',')) return (t.grund || {})[j] || ''; } return ''; };
/** Kam das Wort des Gegensatzes nach dem letzten Komma schon? */
const gegenDanach = (t, i) => { for (let j = i - 1; j >= 0; j--) { if (/^(aber|sondern|doch|jedoch)$/.test(t.words[j])) return true; if (zeichenAn(t, j)) return false; } return false; };
/** Hat der Satz um Lücke i ein Komma mit diesem Grund? */
function imSatz(t, i, grund) {
  let a = i - 1, b = i;
  while (a > 0 && !/[.?!„]/.test(zeichenAn(t, a))) a--;
  while (b < t.words.length && !/[.?!“]/.test(zeichenAn(t, b))) b++;
  for (let j = a + 1; j < b; j++) if ((t.grund || {})[j] === grund) return true;
  return false;
}
const nImSatz = (t, i) => imSatz(t, i, 'n');
/** erstes Wort der Rede, die an Lücke i endet; ein eingeschobener Begleitsatz unterbricht sie nur */
function redeAnfang(t, i) {
  let j = i - 1;
  while (j > 0 && !zeichenAn(t, j).includes('„') && !/[.?!]/.test(zeichenAn(t, j))) j--;
  if (zeichenAn(t, j) === ',„') { j--; while (j > 0 && !zeichenAn(t, j).includes('„')) j--; }
  const w = t.words[j];
  return w[0].toUpperCase() + w.slice(1);
}
/** Zweiteilige Bindewörter werden ganz genannt */
const bindewortGanz = (t, text) => { const w = t.words.map((x) => x.toLowerCase()), s = text.split('.')[0]; return [['sowohl', '„sowohl – als auch“'], ['weder', '„weder – noch“'], ['entweder', '„entweder – oder“']].every(([a, b]) => w.includes(a) === s.includes(b)) && ['und', 'oder', 'sowie'].every((x) => !s.includes('„' + x + '“') || w.includes(x)); };
/** Behauptungen der Erklärung an der Stelle i nachprüfen → Fehlertext oder null */
function erklaerung(t, given, code, text) {
  if (!text || text.length < 12 || text.length > 460 || KAPUTT.test(text) || !/[.!?“]$|\)\.$/.test(text)) return 'Text kaputt: ' + text;
  const diff = t.offen.filter((i) => (given[i] || '') !== (t.a[i] || ''));
  const wrong = diff.filter((i) => given[i]), i = wrong.length ? wrong[0] : diff[0];
  const soll = t.a[i] || '', ist = given[i] || '', next = (t.words[i] || '').toLowerCase(), prev = (t.words[i - 1] || '').toLowerCase();
  // Genannte Wörter kommen in der Aufgabe vor (Regelwörter wie „und“ und „wie“ ausgenommen)
  const regel = /^(und|oder|wie|als|\)|, am Ende oben \(|sowie|noch|doch|aber|sondern|jedoch)$/;
  const zitate = text.replace(/\(„\)|\(“\)/g, '').match(/„[^“]+“/g) || [];
  for (const z of zitate) { const s = z.slice(1, -1); if (/^(sowohl – als auch|weder – noch|entweder – oder)$/.test(s) && s.split(/ – | /).every((x) => t.words.some((w) => w.toLowerCase() === x))) continue; if (!regel.test(s) && !t.words.some((w) => w.toLowerCase() === s.toLowerCase())) return 'Wort nicht in der Aufgabe: ' + z + ' in ' + text; }
  const need = {
    'vor-und': !soll && /^(und|oder|sowie|noch|als|bzw)$/.test(next),
    'nach-aber': !soll && /^(aber|sondern|doch|jedoch)$/.test(prev),
    'nach-subjunktion': !soll && nImSatz(t, i) && /^(weil|da|obwohl|wenn|als|während|nachdem|bevor|bis|sobald|solange|damit|falls|seit|dass|ob)$/.test(prev),
    vorfeld: !Object.keys(t.a).length && !soll,
    ohne: !Object.keys(t.a).length && !soll && bindewortGanz(t, text),
    'gegensatz-laeuft': !soll && !gegenDanach(t, i) && kommaVorher(t, i) === 'g' && t.words.slice(i).some((w) => /^(aber|sondern|doch|jedoch)$/.test(w)),
    'nach-aufzaehlung': !soll && nachLetztem(t, i, 'a', /^(und|oder|sowie|noch)$/), 'nach-gegensatz': !soll && nachLetztem(t, i, 'g', /^(aber|sondern|doch|jedoch)$/),
    'ohne-grund': !soll && !imSatz(t, i, 'a') && !imSatz(t, i, 'n') && !imSatz(t, i, 'g'),
    'satz-offen': !soll && nImSatz(t, i), 'glied-offen': !soll && (imSatz(t, i, 'a') || imSatz(t, i, 'g')) && !(/beginnt erst später/.test(text) && kommaVorher(t, i) === 'g') && !nachLetztem(t, i, 'a', /^(und|oder|sowie|noch)$/), mitten: !soll && !nachLetztem(t, i, 'a', /^(und|oder|sowie|noch)$/) && !nachLetztem(t, i, 'g', /^(aber|sondern|doch|jedoch)$/), zuviel: !soll, 'rede-stelle': true, 'grenze-zuviel': !soll,
    'aufzaehlung-fehlt': soll === ',' && !ist && t.grund[i] === 'a', 'gegensatz-fehlt': soll === ',' && !ist && t.grund[i] === 'g',
    'nebensatz-fehlt': soll === ',' && !ist && t.grund[i] === 'n', 'nur-eins': soll === ',' && !ist && t.grund[i] === 'n',
    'grenze-fehlt': /^[.?!]$/.test(soll) && !ist && i < t.words.length, 'schluss-am-ende': /^[.?!]$/.test(soll) && !ist && i === t.words.length && /Begleitsatz/.test(text) === /“,/.test(vorigesZeichen(t, i)), 'grenze-statt-komma': /^[.?!]$/.test(soll) && ist === ',',
    'satz-geht-weiter-komma': soll === ',' && /[.?!]/.test(ist),
    'frage-w': /\?/.test(soll), 'frage-v': /\?/.test(soll), ausruf: /!/.test(soll), aufforderung: /!/.test(soll), aussage: /\./.test(soll), indirekt: /\./.test(soll), 'begleitsatz-ende': soll === '.',
    'rede-anfang-fehlt': /„$/.test(soll) && !ist, 'rede-ende-fehlt': !ist && /“/.test(soll),
    'gaense-richtung': true, doppelpunkt: soll[0] === ':' && !ist.includes(':'), 'gaense-fehlt': (soll.includes('„') && !ist.includes('„')) || (soll.includes('“') && !ist.includes('“')),
    'zeichen-aussen': /[.?!]“/.test(soll) && /“.*[.?!]/.test(ist), 'komma-innen': soll.includes('“,') && /,.*“/.test(ist), 'punkt-zuviel': !/[.?!]/.test(soll) && ist.includes('.') && folgendesZeichen(t, i) !== ',„',
    'komma-vor-begleitsatz': soll.includes('“,') && !ist.includes(','), 'nur-gaense': soll === '„' && ist.length > 1, redezeichen: /[?!.]“/.test(soll) && (!/am Anfang/.test(text) || text.includes(`„${redeAnfang(t, i)}“ am Anfang`)), 'redezeichen-zuviel': /^“,/.test(soll) && /[?!]/.test(ist) && folgendesZeichen(t, i) !== ',„', 'rede-geht-weiter': /^“,/.test(soll) && /[.?!]/.test(ist) && folgendesZeichen(t, i) === ',„',
    'satz-geht-weiter': soll === ',„' && /[.?!]/.test(ist), 'komma-nach-begleitsatz': soll === ',„' && !ist.includes(','),
    'neuer-satz': soll === '.„' && ist.includes(','), 'punkt-nach-begleitsatz': soll === '.„' && !/[.?!]/.test(ist), 'schluss-fehlt': /[.?!]“/.test(soll) && !/[.?!]/.test(ist), 'komma-nach-rede': soll === '“' && ist.includes(','), reihenfolge: true,
    sinn: !!t.sinn, 'sinn-stelle': !!t.sinn && Object.keys(given).length > 0, 'sinn-leer': !!t.sinn && !Object.keys(given).length && Object.keys(t.a).length > 0,
  }[code];
  return need ? null : `Erklärung ${code} passt nicht: soll „${soll}“ ist „${ist}“ vor „${next}“: ${text}`;
}
const REDEFEHLER = ['„', '“', ':„', '„:', ',„', '„,', ':', '“,', ',“', '.“', '“.', '?“', '“?', '!“', '“!', '?“,', '“?,', '“,?', '!“,', '“!,', '.“,', '“.,', ',', '.', '?', '!', '.„', '„.', '?“„', '“?„', '.“„', '“.„', '!“„', '?„', '“„'];
function fehler(G, Z, t, i0) {
  const bad = [], codes = [];
  if (t.type === 'choice') {
    t.options.filter((o) => o.v !== t.a).forEach((o) => { if (!o.why || KAPUTT.test(o.why) || o.why.length < 12) bad.push('Erklärung zur Auswahl ' + o.text + ': ' + o.why); });
    return { bad, codes };
  }
  const versuche = [];
  const mit = (i, v) => { const g = Object.assign({}, t.a); if (v) g[i] = v; else delete g[i]; versuche.push(g); };
  nums(t.a).forEach((i) => mit(i, ''));
  t.offen.forEach((i, k) => {
    const list = t.max === 1 ? t.marks : REDEFEHLER.filter((s) => s.split('').every((c) => t.marks.includes(c)));
    if (t.a[i]) list.forEach((s) => { if (s !== t.a[i]) mit(i, s); });
    else if (t.max === 1 || (k + i0) % 4 === 0) mit(i, list[(k + i0) % list.length]);
  });
  versuche.push({ [t.offen[t.offen.length - 1]]: t.marks[0] });
  if (t.sinn) { versuche.push({}); if (t.k === 'sinn-personen') versuche.push({ 2: ',', 3: ',' }); }
  for (const g of versuche) {
    if (J(g) === J(t.a)) continue;
    const c = G.check(t, g);
    if (c.ok) { bad.push('falsch, aber angenommen: ' + J(g)); continue; }
    if (['leer', 'unvollstaendig'].includes(c.code)) continue;
    const d = Z.diagnose(t, g), e = G.explain(t, c, g);
    if (!d || e !== d.text) { bad.push('Erklärung fehlt: ' + J(g)); continue; }
    codes.push(d.code);
    const m = erklaerung(t, g, d.code, d.text);
    if (m) bad.push(m);
  }
  return { bad, codes };
}

/* ---------------- (4) Vorgaben der Stufen ---------------- */
const arten = (t) => nums(t.a).map((i) => t.a[i]).join('');
const anz = (t) => nums(t.a).length;
const STUFE = {
  schluss: [
    (t) => t.zeilen.length === 2 && !/!/.test(arten(t)) && /\./.test(arten(t)) && /\?/.test(arten(t)) && t.marks.length === 2,
    (t) => t.zeilen.length === 2 && ['.', '?', '!'].every((c) => arten(t).includes(c)),
    (t) => t.zeilen.length === 3 && /!/.test(arten(t)) && /\?/.test(arten(t)),
    (t) => t.zeilen.length === 3 && nums(t.fest).length >= 3,
    (t) => anz(t) === 3 && !t.klein && t.offen.length > 8, (t) => anz(t) === 3 && !!t.klein, (t) => anz(t) === 4 && !!t.klein, (t) => (anz(t) === 5 && !!t.klein) || !!t.start,
  ],
  rede: [
    (t) => t.k === 'rede-v' && t.marks.join('') === '„“', (t) => t.k === 'rede-v' && t.marks.length === 4, (t) => t.k === 'rede-v' && t.marks.length === 7, (t) => t.k === 'rede-h' && t.marks.length === 4,
    (t) => t.k === 'rede-h' && t.marks.length === 7, (t) => /^rede-[ez]$/.test(t.k) && t.marks.length === 4, (t) => /^rede-[vhez]$/.test(t.k) && t.marks.length === 7, (t) => t.k === 'rede-dialog' || !!t.start,
  ],
  aufzaehlung: [
    (t) => anz(t) === 1, (t) => anz(t) === 2, (t) => t.k === 'komma-gruppen' && anz(t) >= 1 && anz(t) <= 3, (t) => t.nix && (anz(t) === 0 || t.k !== 'komma-ohne'), (t) => t.k === 'komma-reihen' && anz(t) >= 1,
    (t) => t.nix, (t) => t.k === 'komma-doppelt' && anz(t) >= 2, (t) => !!t.start,
  ],
  nebensatz: [
    (t) => anz(t) === 1 && new RegExp('„' + t.words[nums(t.a)[0]] + '“').test(t.q), (t) => anz(t) === 1 && t.k !== 'neben-vorn', (t) => t.k === 'neben-vorn' && anz(t) === 1, (t) => t.nix && (anz(t) === 1) === (t.k !== 'komma-vorfeld'),
    (t) => t.k === 'komma-mitte' && anz(t) === 2, (t) => t.nix, (t) => anz(t) === 2, (t) => !!t.start,
  ],
  sinn: [
    (t) => t.k === 'sinn-anrede-wahl', (t) => t.k === 'sinn-anrede', (t) => /^sinn-personen/.test(t.k), (t) => t.k === 'sinn-wer-wahl', (t) => t.k === 'sinn-wer', (t) => /^sinn-(nicht|wer|personen)$/.test(t.k), (t) => /^sinn-zu/.test(t.k), (t) => t.type !== 'choice',
  ],
  gemischt: [
    (t) => t.k === 'grund', (t) => t.k === 'richtig' && t.options.length === 3, (t) => /^(komma|neben)-/.test(t.k), (t) => t.nix, (t) => t.k === 'komma-mix' && new Set(Object.values(t.grund)).size >= 2,
    (t) => t.k === 'alles-mixrede' && Object.values(t.a).some((s) => s === ','), (t) => t.k === 'alles-texte' && t.marks.length === 4, (t) => t.k === 'alles-redetexte' && t.marks.length === 7,
  ],
};
/* Fehlerarten, die beim Nachstellen vorkommen müssen */
const CODES = ['frage-w', 'frage-v', 'ausruf', 'aufforderung', 'indirekt', 'aussage', 'begleitsatz-ende', 'grenze-zuviel', 'grenze-fehlt', 'schluss-am-ende', 'grenze-statt-komma', 'vor-und', 'nach-aber', 'nach-subjunktion', 'vorfeld', 'ohne', 'satz-offen', 'nach-aufzaehlung', 'nach-gegensatz', 'glied-offen', 'gegensatz-laeuft', 'ohne-grund', 'mitten',
  'aufzaehlung-fehlt', 'gegensatz-fehlt', 'nebensatz-fehlt', 'nur-eins', 'rede-stelle', 'rede-anfang-fehlt', 'rede-ende-fehlt', 'gaense-richtung', 'doppelpunkt', 'gaense-fehlt', 'zeichen-aussen', 'komma-innen', 'punkt-zuviel', 'komma-vor-begleitsatz', 'redezeichen',
  'redezeichen-zuviel', 'rede-geht-weiter', 'satz-geht-weiter', 'satz-geht-weiter-komma', 'komma-nach-begleitsatz', 'neuer-satz', 'punkt-nach-begleitsatz', 'schluss-fehlt', 'komma-nach-rede', 'nur-gaense', 'reihenfolge', 'sinn', 'sinn-stelle', 'sinn-leer'];

module.exports = function props(n = 300) {
  const { G, Z, D, errors } = load();
  const bad = errors.map((e) => 'Laden: ' + e), seen = {}, kinds = new Set(), rows = [];
  const push = (m) => { if (bad.length < 60) bad.push(m); };
  const d = daten(Z, D);
  d.bad.forEach(push);
  const lint = G.lint(ID, { n: Math.min(n, 120) });
  lint.bad.slice(0, 20).forEach(push);
  let count = 0;
  G.stations[ID].skills.forEach((s) => {
    const name = s.id.slice(ID.length + 1);
    for (let lv = 1; lv <= 8; lv++) {
      const ids = new Set();
      for (let i = 0; i < n; i++) {
        const t = G.build(ID, s.id, lv, lv * 7001 + i * 104729 + 3), at = `${name} ${lv} ${t && t.id}: `;
        if (!t) { push(at + 'keine Aufgabe'); continue; }
        count++;
        // Eine Aufgabe ist verschieden, wenn Text, Frage oder Vorgabe anders ist
        ids.add([t.q, (t.words || []).join(' '), J(t.start || {}), (t.options || []).map((o) => o.text).sort().join('|')].join('§'));
        kinds.add(t.k);
        if (!STUFE[name][lv - 1](t)) push(at + 'passt nicht zur Stufe');
        let m;
        try { m = nachrechnen(t); } catch (e) { m = e.message; }
        if (m) push(at + m);
        if (KAPUTT.test([t.q, t.tip, t.sol].join(' '))) push(at + 'Text kaputt');
        if (/(^|[.:] )Vor aber, sondern/.test(t.tip)) push(at + 'Tipp: Das Komma steht vor dem Teil mit aber, nicht immer vor dem Wort');
        if (t.start) {
          if (J(t.start) === J(t.a)) push(at + 'Vorgabe ist richtig');
          if (J(G.types[t.type].wrong(t)) === J(t.start)) push(at + 'falsche Antwort des Testmodus gleicht der Vorgabe');
        }
        if (i < Math.max(40, n / 4)) {
          const f = fehler(G, Z, t, i);
          f.bad.forEach((x) => push(at + x));
          f.codes.forEach((c) => { seen[c] = (seen[c] || 0) + 1; });
        }
      }
      rows.push([name, lv, ids.size]);
      if (ids.size < Math.min(30, n * 0.7)) push(`${name} Stufe ${lv}: nur ${ids.size} verschiedene Aufgaben`);
    }
  });
  if (n >= 40) CODES.filter((c) => !seen[c]).forEach((c) => push('Fehlerart nie nachgestellt: ' + c));
  Object.keys(seen).filter((c) => !CODES.includes(c)).forEach((c) => push('unbekannte Fehlerart: ' + c));
  return { bad, count, daten: d.count, lintCount: lint.count, seen, kinds: Array.from(kinds), rows };
};
module.exports.load = load;
module.exports.daten = daten;
