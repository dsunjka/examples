/* Eigenschaftsprüfung der Station „Time Machine 5“ (js/games/gym/e5-time-*.js). Läuft ganz in Node: Stationsrahmen und Station werden in eine
   eigene Umgebung mit wenigen Attrappen geladen (keine Oberfläche). Benutzt von tests/lint-e5-time.js und tests/suites/e5-time.js.
   (1) LT.gym.lint: Form, wiederholbar, Lösung angenommen, falsche Antwort abgelehnt und erklärt, Vielfalt (30 je Stufe)
   (2) nachpruefen(): Person, Zeit und Form aus dem GEZEIGTEN Text mit tests/lib/e5-time-regeln.js neu bestimmt; alle Antwortmöglichkeiten durchprobiert
   (3) fehlerwege(): typische Fehler werden abgelehnt und mit dem passenden Grund erklärt; Lang- und Kurzformen, Apostrophe, Schreibungen angenommen
   (4) daten(): Formtabelle nachgerechnet, Sätze, Signale, doppelte Einträge
   Ob ein Satz natürlich klingt und ob es wirklich nur eine vertretbare Zeit gibt, ist Lesearbeit (node tests/lint-e5-time.js --zeigen=5). */
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const X = require('./e5-time-regeln');

const ROOT = path.resolve(__dirname, '..', '..');
const FILES = ['_zahl', '_eingabe', '_typen', '_rahmen', 'e5-time-daten', 'e5-time-saetze', 'e5-time-formen', 'e5-time-tasks', 'e5-time'].map((f) => `js/games/gym/${f}.js`);
const ID = 'e5-time';

function load() {
  const errors = [], window = {};
  window.LT = {
    util: { el: () => null, rand: (n) => Math.floor(Math.random() * n), clamp: (x, a, b) => Math.min(b, Math.max(a, x)) },
    k4: { MAX_LEVEL: 8, FIXED_START: {}, skillInfo: () => null, registerSkills: () => {} },
    registerGame: () => {},
  };
  const ctx = vm.createContext({ window, console: { log: () => {}, warn: (...a) => errors.push(a.join(' ')), error: (...a) => errors.push(a.join(' ')) } });
  FILES.forEach((f) => vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), ctx, { filename: f }));
  return { G: window.LT.gym, T: window.LT.gym.e5time, errors };
}

const uniq = (l) => Array.from(new Set(l));
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const esc = (x) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const wortIn = (text, w) => new RegExp(`(^|[^A-Za-z’'])${esc(w).replace(/'/g, "['’]")}(?![A-Za-z’'])`, 'i').test(text);
const NAMEN = { pres: 'simple present', prog: 'present progressive', past: 'simple past' };
/** eigene Säuberung: Apostroph, Groß/Klein, Leerzeichen */
const glatt = (x) => x.replace(/[’‘´`]/g, "'").replace(/\s+/g, ' ').trim().toLowerCase();

/* ---------- aus dem gezeigten Text ---------- */
const ADV = /\s+(always|usually|often|sometimes|never)$/i;
/** Wer steht vor der Lücke? Das Fürwort direkt davor, sonst die längste Wortfolge am Ende, die eine Person nennt. */
function subjektVor(text) {
  const w = text.replace(/\n/g, ' ').trim().split(/[.!?,:“”–]\s+|\s–\s|“/).pop().replace(/^[–“]\s*/, '').replace(/\b(once|twice|\w+ times) a \w+ /i, '').trim().replace(ADV, '').split(' ');
  const l = w[w.length - 1];
  if (/^(he|she|it|they|we|you|I|there)$/i.test(l) && w[w.length - 2] !== 'and') return l;
  for (let n = Math.min(5, w.length); n > 0; n--) { const x = w.slice(-n).join(' '); if (X.person(x)) return x; }
  return w.join(' ');
}
const subjektNach = (text) => { const m = /^((?:your|the|my|mr|mrs|a|an) (?:two |old |new |ice )?[\w']+|zoe and ben|harry and leo|ben and leo|[\w']+(?: and (?:you|i|[A-Z]\w+))?)/i.exec(text.trim()); return m ? m[1] : null; };

function gleicheFormen(F, z, info) {
  const eigen = X.formen(z), gezeigt = F.formen(z)[0];
  if (!eigen.includes(gezeigt)) return `${info}: Lösung „${gezeigt}“, eigene Rechnung ${eigen.join(' / ')}`;
  const nicht = eigen.find((f) => !F.gilt(z, f) || !F.gilt(z, f.toUpperCase()) || !F.gilt(z, f.replace(/'/g, '’')) || !F.gilt(z, ` ${f.replace(/'/g, '´')} . `));
  if (nicht) return `${info}: richtige Form „${nicht}“ wird abgelehnt`;
  return null;
}
/** Passt eine beliebige angebotene Form nach eigener Rechnung? */
const passt = (z, w) => X.formen(z).includes(glatt(w));

function pruefeZiel(T, t, z, vor, nach, zeitText, o = {}) {
  const bad = [], info = `${t.k} „${(vor + ' ___ ' + nach).replace(/\n/g, ' | ').slice(0, 120)}“`;
  const g = gleicheFormen(T.form, z, info);
  if (g) bad.push(g);
  if (o.person !== false) {
    const sub = z.teil === 'aux' ? subjektNach(nach) : subjektVor(vor), p = sub && (/^there$/i.test(sub) ? z.p : X.person(sub));
    if (p !== z.p) bad.push(`${info}: Person ${p} (${sub}), Station ${z.p}`);
  }
  if (zeitText != null) {
    const q = Object.keys(NAMEN).filter((k) => t.q.includes(NAMEN[k])), s = X.zeit(zeitText), zeit = s || (q.length === 1 ? q[0] : null);
    if (zeit !== z.z && !(z.statisch && z.z === 'pres')) bad.push(`${info}: Zeit ${zeit}, Station ${z.z}`);
    if (s && q.length === 1 && s !== q[0]) bad.push(`${info}: Signal ${s} passt nicht zur Aufgabe ${q[0]}`);
  }
  return bad;
}
const fragezeit = (f) => (/^– (What )?did\b/i.test(f) ? 'past' : /^– (What )?(do|does)\b/i.test(f) ? 'pres' : /^– (What )?(am|is|are)\b/i.test(f) ? 'prog' : null);
const kombis = (slots) => slots.reduce((l, s) => [].concat(...l.map((x) => s.opts.map((o) => x.concat(o)))), [[]]);

/* ---------- je Aufgabenart ---------- */
function nachpruefen({ G, T }, t) {
  const F = T.form, D = T.daten, bad = [];
  if (t.type === 'e5-time-wahl') {
    const z = t.z, [vor, nach] = t.satz.split('___');
    if (t.k.startsWith('signal-wahl')) {
      // Verb steht da, das Signal fehlt: eigene Zeitbestimmung am Verb, genau ein Signal passt
      const zz = /\b(am|is|are)\b \w+ing\b/.test(vor) ? 'prog' : X.past(z.v).some((p) => wortIn(vor, p)) ? 'past' : 'pres';
      if (zz !== z.z) bad.push(`${t.k}: Verb steht im ${zz}`);
      const r = t.options.filter((o) => X.zeit(o) === zz);
      if (!eq(r, [t.a])) bad.push(`${t.k} „${t.satz}“: passende Signale ${r}`);
      return bad;
    }
    if (/^– What/.test(t.satz)) {
      if (fragezeit(t.satz) !== z.z || X.zeit(t.satz.split('\n')[0]) !== z.z) bad.push(`${t.k}: Zeit der Frage „${t.satz}“`);
      bad.push(...pruefeZiel(T, t, z, vor, nach, null));
    } else if (t.k === 'did-wahl-frage' || t.k === 'did-wahl-nicht' || t.k === 'did-verb') {
      const frage = /\?$/.test(t.satz), aux = z.teil !== 'haupt';
      if (X.zeit(t.satz) !== 'past') bad.push(`${t.k}: kein Vergangenheitssignal „${t.satz}“`);
      if (aux && !wortIn(nach, z.v)) bad.push(`${t.k}: Grundform fehlt im Satz`);
      if (aux) bad.push(...pruefeZiel(T, t, z, vor, nach, t.satz)); else if (!/\b(Did .*|didn't )$/.test(vor)) bad.push(`${t.k}: did fehlt vor der Lücke „${vor}“`); else bad.push(...pruefeZiel(T, t, z, vor, nach, t.satz, { person: false }));
      if (frage && /\b(my|our|I|we)\b/.test(t.satz)) bad.push(`Frage mit my/our/I: ${t.satz}`);
    } else if (/schreib$/.test(t.k)) {
      const m = /^(\w+)( (?:am|is|are))? ___ \((\w+)\)$/.exec(t.satz);
      if (!m || X.person(m[1]) !== z.p || m[3] !== z.v || (m[2] && m[2].trim() !== X.formen(Object.assign({}, z, { teil: 'aux' }))[0])) bad.push(`${t.k}: ${t.satz}`);
      const g = gleicheFormen(F, z, t.satz); if (g) bad.push(g);
    } else if (z.v === 'be' && /^There /.test(t.satz)) {
      const p = /^(a|an|one|no) /.test(nach.trim()) ? 3 : 6;
      if (p !== z.p) bad.push(`There: ${t.satz}`);
    } else if (z.teil === 'aux') bad.push(...pruefeZiel(T, t, z, vor, nach, t.satz, { person: false }), ...(X.person(subjektVor(vor)) === z.p ? [] : [`Person: ${t.satz}`]));
    else bad.push(...pruefeZiel(T, t, z, vor, nach, z.statisch || (/^pres/.test(t.k) && !X.zeit(t.satz)) ? null : t.satz));
    const r = t.options.filter((o) => passt(z, o)), s = t.options.filter((o) => G.check(t, o).ok);
    if (r.length !== 1 || !eq(r, s)) bad.push(`${t.k} „${t.satz}“: eigene Lösung ${JSON.stringify(r)}, Station ${JSON.stringify(s)}`);
    return bad;
  }
  if (t.type === 'e5-time-teile') {
    const [vor, nach] = t.satz.split('___');
    bad.push(...pruefeZiel(T, t, t.z, vor, nach, t.satz));
    kombis(t.slots).forEach((g) => {
      const w = t.bau.replace(/\{(\d)\}/g, (m, i) => (g[Number(i)] === '–' ? '' : g[Number(i)])).trim();
      if (passt(t.z, w) !== G.check(t, g).ok) bad.push(`${t.k}: ${JSON.stringify(g)} = „${w}“ falsch bewertet`);
    });
    if (t.vorher) { const pos = X.formen(Object.assign({}, t.z, { neg: false })); if (!pos.some((f) => t.vorher === vor + f + nach)) bad.push(`${t.k}: Ausgangssatz „${t.vorher}“`); }
    return bad;
  }
  if (t.type === 'e5-time-legen') {
    const w = t.ok[0];
    if (t.buchstaben) { const v = /^(\w+) →/.exec(t.satz)[1]; if (!eq(X.past(v), [w.join('')])) bad.push(`${v}: ${w.join('')}`); const da = t.tiles.filter((x) => !t.a.includes(x.v)).map((x) => x.text); if (da.length !== 2 || da.some((c) => w.includes(c))) bad.push(`${v}: überzählige Buchstaben ${da}`); return bad; }
    const satz = [w.join(' ') + t.nach].join(''), frage = /\?$/.test(satz), i = /^(why|what|where|who)$/.test(w[0]) ? 1 : 0, aux = frage ? w[i] : w[1], sub = frage ? w[i + 1] : w[0], p = X.person(sub);
    if (frage && /\b(my|our|I|we|us|me)\b/.test(satz)) bad.push(`Frage mit my/our/I: ${satz}`);
    const war = /^(was|were)/.test(aux), zz = war || aux === 'did' ? 'past' : /^(am|is|are)$/.test(aux) ? 'prog' : 'pres', s = X.zeit(satz);
    if (s ? s !== zz : !(i && zz === 'prog')) bad.push(`Zeit ${s}/${zz}: ${satz}`);
    if (aux.replace("n't", '') !== (war ? X.formen({ v: 'be', z: 'past', p })[0] : X.formen({ v: 'play', z: zz, p, teil: 'aux' })[0])) bad.push(`Hilfsverb: ${satz}`);
    if (!war) { const h = w[i + 2]; if (!Object.keys(D.verben).some((v) => (zz === 'prog' ? X.ing(v).includes(h) : v === h))) bad.push(`Verbform nach dem Hilfsverb: ${satz}`); }
    // Frage nach einem Satzteil: aus dem Satz oben neu gebildet
    if (t.k === 'did-frage-wort') {
      const m = /^(.*)\[(.*)\](.*)\.$/.exec(t.satz), v = w[i + 2], vz = X.past(v).find((f) => m[1].includes(` ${f} `)) || X.past(v).find((f) => new RegExp(` ${f}$`).test(m[1].trimEnd()));
      const [a, r] = m[1].trim().split(new RegExp(` ${vz}(?: |$)`)), du = /^(I|We)$| and I$/.test(a) ? 'you' : a.replace(/^(My|Our) /, 'your ').replace(/^The /, 'the ').replace(/^A /, 'a ');
      const soll = `${w[0]} did ${du} ${v} ${r} ${m[3]}`.replace(/\s+/g, ' ').trim() + '?';
      if (satz.replace(/\s+/g, ' ') !== soll) bad.push(`Frage „${satz}“, eigene „${soll}“`);
      const wer = /^(a famous singer|their new teacher|twenty people)$/.test(m[2]), wo = /^(to|in|on|under|behind) /.test(m[2]);
      if (w[0] !== (wer ? 'who' : wo ? 'where' : 'what')) bad.push(`Fragewort ${w[0]} zu „${m[2]}“`);
    }
    return bad;
  }
  if (t.type === 'e5-time-text') {
    if (t.tabelle) {
      t.text.split('\n').forEach((l) => {
        const [a, b] = l.split(' → '), i = Number(/\[\[(\d+)\]\]/.exec(l)[1]), v = /\[\[/.test(b) ? a : Object.keys(X.UNREG).filter((k) => X.UNREG[k].past.includes(b));
        const r = /\[\[/.test(b) ? X.past(a) : v;
        const mitZwei = Array.isArray(v) && v.length !== 1;
        if (mitZwei || !r.every((w) => G.check(t, G.types[t.type].solution(t).map((y, j) => (j === i ? w : y))).ok)) bad.push(`Tabelle ${l}: ${r}`);
      });
      return bad;
    }
    if (t.gaps[0].saetze) return satzPruefen({ G, T }, t);
    const zeilen = t.text.split('\n'), voll = t.text.replace(/\[\[(\d+)\]\](?: \((not \/ )?[a-z]+\))?/g, (m, i) => X.formen(t.gaps[i].z)[0]);
    if (/ {2}|\bundefined\b/.test(voll)) bad.push('Text: ' + voll);
    t.gaps.forEach((g, i) => {
      const [vor, rest_] = t.text.split(`[[${i}]]`), h = /^ \((not \/ )?([a-z]+)\)/.exec(rest_), nach = rest_.replace(/^ \([^)]*\)/, '');
      const teil = g.z.teil || 'voll', zeile = zeilen.find((l) => l.includes(`[[${i}]]`));
      if (h ? h[2] !== g.z.v || !!h[1] !== !!g.z.neg : teil === 'voll' || teil === 'haupt') bad.push(`${t.k}: Hinweis zur Lücke ${i}`);
      let person = true, zeit = zeile;
      if (/geschichte|bericht|drei-text/.test(t.k)) { person = false; zeit = null; const s = satzUm(t.text, i); const e = X.zeit(s); if (e && e !== g.z.z && !/drei-text/.test(t.k) && !(e === 'pres' && g.z.z === 'past')) bad.push(`${t.titel}: Signal ${e} im Satz „${s}“`); }
      if (/gespraech|telefon/.test(t.k)) zeit = null;
      if (/^drei-(tippen|nicht)/.test(t.k)) { zeit = null; if (fragezeit(zeilen[0]) !== g.z.z || X.zeit(zeilen[0]) !== g.z.z) bad.push(`${t.k}: Zeit der Frage „${zeilen[0]}“`); }
      if (/^gegensatz/.test(t.k)) zeit = zeile.split(', but ')[i % 2];
      if (t.k === 'drei-person') zeit = zeile;
      if (teil === 'haupt') { person = false; }
      if (/^There /.test(zeile)) person = false;
      const vorL = vor.replace(/\[\[(\d+)\]\](?: \([^)]*\))?/g, (m, j) => X.formen(t.gaps[j].z)[0]);
      bad.push(...pruefeZiel(T, t, g.z, vorL, nach, zeit, { person }));
    });
    return bad;
  }
  if (t.type === 'e5-time-fehler') {
    const c = [].concat(...t.saetze), falsch = c.filter((x) => x.z && !passt(x.z, x.w));
    if (falsch.length !== 1 || c.indexOf(falsch[0]) !== Number(t.a.i)) bad.push(`${t.k}: falsche Verben ${falsch.map((x) => x.w)}`);
    t.saetze.forEach((s) => {
      const text = s.map((x) => x.w + x.p).join(' '), z = s.find((x) => x.z).z, e = X.zeit(text), q = Object.keys(NAMEN).filter((k) => t.q.includes(NAMEN[k]));
      if ((e || q[0]) !== z.z) bad.push(`${t.k}: Zeit ${e} in „${text}“`);
      if (!/^[A-Z].*[.?!]$/.test(text)) bad.push(`${t.k}: Satzform „${text}“`);
      const i = s.findIndex((x) => x.z), vor = s.slice(0, i).map((x) => x.w + x.p).join(' '), aux = s[i].z.teil === 'aux' && !vor;
      const p = X.person(aux ? subjektNach(s.slice(i + 1).map((x) => x.w).join(' ')) : subjektVor(vor + ' '));
      if (!s.some((x) => x.w === 'There') && p !== z.p) bad.push(`${t.k}: Person ${p}/${z.p} in „${text}“`);
    });
    c.forEach((x, i) => {
      const r = { i: String(i), w: t.a.w };
      if (G.check(t, r).ok !== (i === Number(t.a.i))) bad.push(`${t.k}: Stelle ${x.w}`);
    });
    X.formen(falsch[0] ? falsch[0].z : c[0].z || { v: 'play', z: 'pres', p: 1 }).forEach((f) => { if (falsch[0] && !G.check(t, { i: t.a.i, w: f }).ok) bad.push(`${t.k}: „${f}“ abgelehnt`); });
    return bad;
  }
  if (t.type === 'e5-time-linie') {
    const Z = { pres: 'oft', prog: 'jetzt', past: 'past' };
    t.karten.forEach((x) => {
      let soll;
      if (t.k.startsWith('signale')) soll = Z[X.zeit(x.text)];
      else if (t.k === 'unreg-regel') soll = X.UNREG[x.v] ? 'unreg' : 'reg';
      else if (t.k === 'unreg-muster') soll = muster(x.v);
      else {
        // nur am Verb: be + -ing, did/simple past, sonst Gegenwart
        const s = x.text, n = X.zeit(s);
        const zz = /\b(am|is|are)(n't| not)? (\w+ing|[a-z]+ [a-z]+ \w+ing)\b/i.test(s) || /^(Am|Is|Are) .*ing\b/.test(s) ? 'prog' : /\bdid(n't)?\b/i.test(s) || vergangen(D, s) ? 'past' : 'pres';
        soll = Z[zz];
        if (n && Z[n] !== soll) bad.push(`${t.k}: Signal ${n}, Verb ${zz}: ${s}`);
        if (!n && !t.k.endsWith('form')) bad.push(`${t.k}: ohne Signal: ${s}`);
      }
      if (soll !== t.a[x.v]) bad.push(`${t.k}: „${x.text}“ eigene ${soll}, Station ${t.a[x.v]}`);
    });
    return bad;
  }
  if (t.type === 'e5-time-paare') { t.left.forEach((x) => { if (!eq(X.past(x.v), [t.a[x.v]])) bad.push(`Paar ${x.v}`); }); if (uniq(Object.values(t.a)).length !== t.left.length) bad.push('Paare: doppelte Form'); return bad; }
  if (t.k === 'drei-zuordnen') {
    // jede Form in jeden Satz: nur die eigene passt
    t.left.forEach((x) => { const zz = X.zeit(x.text), p = X.person(subjektVor(x.text.split('___')[0])); const v = Object.keys(D.verben).find((k) => X.past(k).includes(t.a.P) && X.ing(k).some((i) => t.a.N.endsWith(' ' + i))); const r = t.right.filter((w) => X.formen({ v, z: zz, p }).includes(w)); if (!eq(r, [t.a[x.v]])) bad.push(`${x.text}: ${r}`); });
    return bad;
  }
  if (t.k === 'zeitleiste-ordnen') { const n = t.a.map(dauer); if (n.some((x) => x == null) || n.some((x, i) => i && x > n[i - 1] / 1.5)) bad.push(`Reihenfolge ${t.a}`); return bad; }
  return [`${t.type}/${t.k}: keine zweite Lösung hinterlegt`];
}
const ZW = { a: 1, an: 1, two: 2, three: 3, four: 4, five: 5, six: 6, ten: 10, fifty: 50, 'a million': 1e6, 'a thousand': 1000, 'two hundred': 200, half: 0.5 };
function dauer(x) {
  if (x === 'now') return 1e-9;
  if (x === 'yesterday') return 24;
  if (x === 'half an hour ago') return 0.5;
  const m = /^(.+) (minute|hour|day|week|month|year)s? ago$/.exec(x);
  return m && ZW[m[1]] ? ZW[m[1]] * { minute: 1 / 60, hour: 1, day: 24, week: 168, month: 730, year: 8760 }[m[2]] : null;
}
function muster(v) {
  const p = X.past(v)[0];
  if (p === v) return 'gleich';
  if (/(ought|aught)$/.test(p)) return 'aught';
  if (/ew$/.test(p)) return 'ew';
  if (/i/.test(v) && /a/.test(p) && !/a/.test(v)) return 'ia';
  if (/o[a-z]+e$/.test(p)) return 'oe';
  return /ee/.test(v) && /e/.test(p) && !/ee/.test(p) ? 'eee' : '?';
}
/** Steht im Satz ein Verb im simple past, das nicht auch Grundform ist? */
function vergangen(D, s) { return s.replace(/[.!?]/g, '').split(' ').some((w) => Object.keys(D.verben).some((v) => v !== w && X.s(v) !== w && X.past(v).includes(w) && !D.verben[w])); }
const satzUm = (text, i) => { const p = text.indexOf(`[[${i}]]`), a = Math.max(...['. ', '! ', '? ', '\n', '“'].map((x) => text.lastIndexOf(x, p))), b = Math.min(...['. ', '! ', '? ', '\n', '”'].map((x) => { const y = text.indexOf(x, p); return y < 0 ? text.length : y; })); return text.slice(a + 1, b + 1).trim(); };

/** Ganzer Satz: aus dem gezeigten Satz neu gebildet; übliche Varianten angenommen, typische Fehler abgelehnt */
function satzPruefen({ G }, t) {
  const bad = [], g = t.gaps[0], v = g.z.v, art = t.k.split('-').pop(), text = t.satz.replace(/\.$/, '');
  const m = /\[(.*)\]/.exec(text), glattS = text.replace(/[[\]]/g, ''), vz = X.past(v).find((f) => glattS.includes(` ${f}`));
  const i = glattS.indexOf(` ${vz}`), a = glattS.slice(0, i), r = glattS.slice(i + vz.length + 1).trim(), du = /^(I|We)$| and I$/.test(a) ? 'you' : a.replace(/^(My|Our) /, 'your ').replace(/^(The|A) /, (x) => x.toLowerCase());
  let soll;
  if (art === 'nicht') soll = `${a} didn't ${v} ${r}.`;
  else if (art === 'frage') soll = `Did ${du} ${v} ${r}?`;
  else soll = `${/^(to|in|on|under|behind) /.test(m[1]) ? 'Where' : /^(a famous singer|their new teacher|twenty people)$/.test(m[1]) ? 'Who' : 'What'} did ${du} ${v} ${r.replace(m[1], '').replace(/\s+/g, ' ').trim()}?`;
  if (X.zeit(text) !== 'past') bad.push('kein Signal: ' + text);
  if (X.zeit(soll) !== 'past') bad.push('kein Signal in der Lösung: ' + soll);
  const ok = (s) => G.check(t, [s]).ok;
  // Ein Satz ohne das letzte Wort ist falsch. Nur wenn dieses Wort die ganze Zeitangabe ist (yesterday), bleibt eine vollständige Frage übrig.
  const zeitw = (/ ((?:yesterday|last \w+|(?:a|an|\w+|three hundred|twenty) \w+ ago|when (?:he|she|I) was \w+))\?$/.exec(soll) || [])[1], kurzF = zeitw && soll.replace(` ${zeitw}?`, '?');
  const ohneEnde = art !== 'nicht' && zeitw === 'yesterday' ? soll.split(' ').slice(0, -2).join(' ') : soll.split(' ').slice(0, -1).join(' ');
  if (art !== 'nicht' && !zeitw) bad.push('Zeitangabe nicht erkannt: ' + soll);
  const wer = X.person(a), fuer = wer === 6 ? ['they'] : wer === 3 ? ['he', 'she', 'it'] : [];
  if (fuer.length) { // das passende Fürwort statt der Person
    const l = fuer.filter((p) => ok(art === 'nicht' ? soll.replace(a, p) : soll.replace(` ${du} `, ` ${p} `)));
    if (l.length !== 1) bad.push(`Fürwort statt „${a}“: ${l.join(', ') || 'keines'} angenommen (${soll})`);
  }
  if (art !== 'nicht' && !ok(kurzF || '')) bad.push(`Frage ohne Zeitangabe abgelehnt: „${kurzF}“`);
  if (art === 'wort' && /^to /.test(m[1])) [soll.replace(` ${zeitw}?`, ` to ${zeitw}?`), kurzF.replace('?', ' to?')].forEach((s) => { if (!ok(s)) bad.push(`richtige Frage abgelehnt: „${s}“`); });
  if (/neighbours/.test(soll) && !ok(soll.replace('neighbours', 'neighbors'))) bad.push('amerikanische Schreibung abgelehnt: ' + soll);
  if (/\b(who|where|what)\b/i.test(t.tip) || (art === 'wort' && /Fragewort ist/.test(t.tip))) bad.push('Tipp nennt das Fragewort: ' + t.tip);
  // Meldungen zeigen die Wörter so, wie sie im Satz stehen
  const woertlich = (s, quelle) => { const r = G.check(t, [s]); if (r.ok) return; const e = G.explain(t, r, [s]); (e.match(/„[^“]+“/g) || []).forEach((x) => x.slice(1, -1).split(' ').forEach((y) => { if (y !== 'did' && !quelle.includes(y)) bad.push(`Meldung zeigt „${y}“, das so nicht dasteht: ${e}`); })); };
  soll.replace(/[.?]$/, '').split(' ').forEach((y, k, l) => { if (!/^did/i.test(y) && y !== v) woertlich(l.filter((_, n) => n !== k).join(' '), soll); });
  woertlich(soll.replace(/[.?]$/, ' Two'), soll + ' Two');
  [soll, soll.toLowerCase(), soll.replace(/[.?]$/, ''), soll.replace(/'/g, '’'), soll.replace(/n't/, ' not'), '  ' + soll.replace(/ /g, '  ')].forEach((s) => { if (!ok(s)) bad.push(`richtiger Satz abgelehnt: „${s}“`); });
  [soll.replace(` ${v} `, ` ${vz} `), soll.replace(/did/i, 'does'), text, ohneEnde, soll.replace(/did(n't)? /i, ''), soll + ' today'].forEach((s) => { if (s !== soll && ok(s)) bad.push(`falscher Satz angenommen: „${s}“`); });
  if (art !== 'nicht' && / and I$/.test(a)) { const x = a.replace(/ and I$/, '').replace(/^My /, 'your '); [`you and ${x}`, `${x} and you`].forEach((y) => { const s = soll.replace(/did you /i, (m) => m.slice(0, 4) + y + ' '); if (!ok(s)) bad.push(`richtiger Satz abgelehnt: „${s}“`); }); }
  if (art !== 'nicht') { const u = `${du} did ${v}`; if (ok(soll.replace(new RegExp(`did ${esc(du)} ${v}`, 'i'), u))) bad.push('falsche Wortstellung angenommen'); }
  return bad;
}

/* ---------- typische Fehler je Ziel ---------- */
const FALSCH_ERLAUBT = /undefined|NaN|\[object|\bnull\b|„“| {2}|\.\.|\?\./;
function fehlerListe(z, D) {
  const l = [], v = z.v, teil = z.teil || 'voll', be = z.p === 1 ? 'am' : z.p === 3 ? 'is' : 'are', falschBe = be === 'is' ? 'are' : 'is', ing = X.ing(v)[0], past = X.past(v)[0], pp = X.UNREG[v] ? X.UNREG[v].pp[0] : past;
  const add = (w, ...codes) => { if (!X.formen(z).includes(w)) l.push([w, codes]); };
  if (v === 'be') { const f = z.p === 3 || z.p === 1 ? 'were' : 'was'; add(z.neg ? f + "n't" : f, 'was-were'); add(be, 'zeit'); add('did', 'be-did'); if (!z.neg) add(X.formen(z)[0] + "n't", 'neg-zuviel'); else add(X.formen(z)[0].slice(0, -3), 'neg-fehlt'); return l; }
  if (teil === 'aux') {
    if (z.z === 'prog') { add(falschBe, 'be-person'); add('does', 'aux-art'); add(z.p === 6 ? 'were' : 'was', 'zeit'); } else { add(be, 'aux-art'); if (z.z === 'pres') { add(z.p === 3 ? 'do' : 'does', 'do-person'); add('did', 'zeit'); } else { add('does', 'zeit'); add('do', 'zeit'); } }
  } else if (teil === 'neg' || teil === 'kurz') {
    const a = z.z === 'prog' ? be : z.z === 'past' ? 'did' : z.p === 3 ? 'does' : 'do';
    add(a, 'neg-fehlt');
    if (z.z === 'pres') add(z.p === 3 ? "don't" : "doesn't", teil === 'neg' ? 'do-person' : 'kurz-person'); if (z.z === 'prog') add(falschBe + "n't", teil === 'neg' ? 'be-person' : 'kurz-person');
    if (z.z === 'past') add("doesn't", teil === 'neg' ? 'zeit' : 'kurz-aux');
    if (a !== 'am') add(a + 'nt', 'apostroph');
    if (teil === 'kurz') add(X.formen(z)[0] + ' ' + v, 'kurz');
  } else if (teil === 'haupt') {
    if (z.z === 'prog') { add(v, 'ing-fehlt'); add(past, 'ing-fehlt'); add(be + ' ' + ing, 'doppelt'); } else { add(X.s(v), 'doppel-s'); add(past, 'doppel-past'); add(ing, 'nach-do'); }
  } else if (z.z === 'prog') {
    const n = z.neg ? (be === 'am' ? ' not' : "n't") : '', f = z.neg ? "n't" : '';
    add(falschBe + f + ' ' + ing, 'be-person'); add(be + n + ' ' + v, 'ing-fehlt');
    if (z.neg) { add(be + ' ' + ing, 'neg-fehlt'); add((z.p === 3 ? "doesn't " : "don't ") + v, 'zeit'); add("didn't " + v, 'zeit'); } else { add(ing, 'be-fehlt'); add(z.p === 3 ? X.s(v) : v, 'zeit'); add(past, 'zeit'); if (be !== 'am') add(be + "n't " + ing, 'neg-zuviel'); add((z.p === 6 ? 'were ' : 'was ') + ing, 'zeit'); if (v !== 'do') add('do ' + ing, 'aux-art'); }
  } else if (z.z === 'pres') {
    if (z.neg) { const a = z.p === 3 ? "doesn't" : "don't"; add(`${z.p === 3 ? "don't" : "doesn't"} ${v}`, 'do-person'); add(`${a} ${X.s(v)}`, 'doppel-s'); add(`${a} ${ing}`, 'nach-do'); add('not ' + v, 'do-fehlt'); add(`${be === 'am' ? 'am not' : be + "n't"} ${ing}`, z.statisch ? 'statisch' : 'zeit'); add("didn't " + v, 'zeit'); add(`${a.replace("'", '')} ${v}`, 'apostroph'); add(z.p === 3 ? X.s(v) : v, 'neg-fehlt'); if (be !== 'am') add(`${be}n't ${v}`, 'be-zuviel'); }
    else { if (z.p === 3) add(v, 's-fehlt'); else add(X.s(v), 's-zuviel'); add(`${be} ${ing}`, z.statisch ? 'statisch' : 'zeit'); add(ing, 'ing-falsch'); if (past !== v) add(past, 'zeit'); add(`${be} ${v}`, 'be-zuviel'); if (v !== 'do') add(`${z.p === 3 ? 'does' : 'do'} ${v}`, 'do-zuviel'); if (z.p === 3 && /[^aeiou]y$/.test(v)) add(v + 's', 'schreib-s'); if (z.p === 3 && /(ch|sh|x|ss)$/.test(v)) add(v + 's', 'schreib-s'); }
  } else if (z.neg) { add("didn't " + (past === v ? X.s(v) : past), past === v ? 'nach-do' : 'doppel-past'); add("didn't " + ing, 'nach-do'); add("doesn't " + v, 'zeit'); add('didnt ' + v, 'apostroph'); add('not ' + v, 'do-fehlt'); add("wasn't " + v, 'be-zuviel'); add(past, 'neg-fehlt'); }
  else {
    add(v, 'zeit'); add(X.s(v), 'zeit'); add(`did ${v}`, 'do-zuviel'); add(`${z.p === 3 || z.p === 1 ? 'was' : 'were'} ${ing}`, 'war-ing'); add(`${be} ${ing}`, 'zeit'); add(past + 's', ...(past === v ? ['zeit'] : ['past-s']));
    if (X.UNREG[v]) { add(X.ed(v)[0], 'unregel'); if (pp !== past && pp !== v) add(pp, 'partizip'); } else { if (X.doppelt(v)) add(v + 'ed', 'schreib-ed'); if (/[^aeiou]y$/.test(v)) add(v + 'ed', 'schreib-ed'); if (/e$/.test(v)) add(v + 'ed', 'schreib-ed'); }
  }
  add('xqz', ...(teil === 'aux' || teil === 'neg' ? [teil === 'neg' ? 'neg-fehlt' : 'hilfsverb'] : teil === 'kurz' ? ['neg-fehlt'] : ['unbekannt'])); // Unsinn
  void D;
  return l;
}
function fehlerwege({ T }, z, gesehen, codes) {
  const F = T.form, key = JSON.stringify([z.v, z.z, z.p, z.neg, z.teil, z.statisch]);
  if (gesehen.has(key)) return [];
  gesehen.add(key);
  const bad = [];
  const du = z.s && z.s.pr;
  if (du && !z.teil && z.v !== 'be') {
    // Wer die Person mitschreibt, auch in Kurzform, wird verstanden
    const l = X.formen(z).map((f) => `${du} ${f}`);
    if (z.z === 'prog') { const k = { 1: "'m", 2: "'re", 3: "'s", 4: "'re", 6: "'re" }[z.p]; l.push(`${du}${k}${z.neg ? ' not' : ''} ${X.ing(z.v)[0]}`, `${k}${z.neg ? ' not' : ''} ${X.ing(z.v)[0]}`); }
    if (!/,/.test(du)) l.forEach((x) => { if (!F.gilt(z, x)) bad.push(`richtige Antwort abgelehnt: ${x} (${key})`); });
  }
  fehlerListe(z, T.daten).forEach(([w, soll]) => {
    if (F.gilt(z, w)) { bad.push(`falsche Form angenommen: ${w} (${key})`); return; }
    const d = F.diagnose(z, w);
    codes.add(d.code);
    if (!soll.includes(d.code)) bad.push(`${key} „${w}“: erklärt als ${d.code}, erwartet ${soll}`);
    if (!/[.!)]$/.test(d.text) || d.text.length < 25 || FALSCH_ERLAUBT.test(d.text)) bad.push(`Erklärung: ${d.text}`);
    const l = X.formen(z).find((f) => (f.includes(' ') || !z.teil) && f !== z.v && wortIn(d.text.replace(/„[^“]*“|, was vorbei/g, ''), f));
    if (l && !['was-were', 'be-did'].includes(d.code)) bad.push(`Erklärung verrät die Lösung „${l}“: ${d.text}`);
  });
  return bad;
}

/* ---------- Tipps zu den unregelmäßigen Verben: Jede Aussage wird an der eigenen Verbliste nachgeprüft ---------- */
const VOK_ = /[aeiou]/g, gerippe = (w) => w.replace(VOK_, '');
const AUSSAGE = [
  [/verändern sich im simple past gar nicht/, (v, p) => p.every((x) => x === v)], [/endet auf -ought oder -aught/, (v, p) => /(ought|aught)$/.test(p[0])], [/endet auf -(ew|old|aid)\./, (v, p, m) => p[0].endsWith(m[1])],
  [/Nur ein Vokal ändert sich/, (v, p) => gerippe(v) === gerippe(p[0]) && v.length === p[0].length && v.split('').filter((c, i) => c !== p[0][i]).length === 1], [/ein o in der Mitte und ein -e am Ende/, (v, p) => /o[a-z]+e$/.test(p[0])],
  [/Aus ee wird ein einfaches e/, (v, p) => /ee/.test(v) && /^[^e]+e[^e]+$/.test(p[0])], [/am Ende steht (ein )?-(t|w)\b/, (v, p, m) => p[0].endsWith(m[2])], [/einfaches e\.$/, (v, p) => !/t$/.test(p[0]) || /t$/.test(v)],
  [/Nur der letzte Buchstabe ändert sich/, (v, p) => p[0] === v.slice(0, -1) + 't'], [/eine mit -ed und eine mit -t/, (v, p) => p.length === 2 && p.some((x) => /ed$/.test(x)) && p.some((x) => /t$/.test(x))], [/doppelter Vokal/, (v, p) => /([aeiou])\1/.test(p[0]) && !/([aeiou])\1/.test(v)],
  [/einen Buchstaben kürzer/, (v, p) => p[0].length === v.length - 1], [/Nur ein Konsonant ändert sich/, (v, p) => v.length === p[0].length && v.replace(/[^aeiou]/g, '') === p[0].replace(/[^aeiou]/g, '')], [/kommt am Ende dazu/, (v, p) => p[0].slice(0, -1) === v],
  [/Aus einem Vokal werden zwei/, (v, p) => /ou/.test(p[0]) && gerippe(v) === gerippe(p[0])], [/dieselben Buchstaben/, (v, p) => v.split('').sort().join() === p[0].split('').sort().join()], [/beginnt mit w/, (v, p) => /^w/.test(p[0]) && !/^w/.test(v)], [/Hilfsverb der Vergangenheit/, (v) => v === 'do'],
];
function hilfen(D) {
  const bad = [];
  D.album.forEach((v) => {
    const h = D.hilfe[v] || '', p = X.past(v), l = AUSSAGE.map((x) => [x[0].exec(h), x[1]]).filter((x) => x[0]);
    if (!l.length) bad.push(`Hilfe zu ${v} fehlt oder ist unbekannt: ${h}`);
    if (l.some((x) => !x[1](v, p, x[0]))) bad.push(`Hilfe zu ${v} (${p}) stimmt nicht: ${h}`);
    if (p.some((x) => wortIn(h, x))) bad.push(`Hilfe zu ${v} verrät die Form: ${h}`);
    if (p[0] === v && !/gar nicht/.test(h)) bad.push(`${v} bleibt gleich, die Hilfe sagt es nicht`);
  });
  Object.values(D.verben).forEach((v) => T_mitEd(v.v).forEach((w) => { if (/eed$/.test(w) && !/ee$/.test(v.v)) bad.push(`Falschform mit doppeltem e: ${w}`); }));
  return bad;
}
let T_mitEd = () => [];
/** Eine richtige Form eines anderen Verbs ist kein Schreibfehler (brought bei buy, fell bei feel) */
function verwechselt({ T }) {
  const bad = [], F = T.form, l = Object.keys(T.daten.verben);
  l.forEach((v) => l.forEach((u) => X.past(u).concat(u).forEach((w) => {
    const z = { v, z: 'past', p: 3, s: { t: 'Emma', pr: 'she' } };
    if (v === u || w === v || X.past(v).includes(w) || F.gilt(z, w) || (X.UNREG[v] && X.UNREG[v].pp.includes(w)) || w === X.s(v)) return;
    const d = F.diagnose(z, w);
    if (!['anderes-verb', 'unregel', 'schreib-ed'].includes(d.code) && !/^(do|have)$/.test(u)) bad.push(`${v} mit „${w}“ (${u}): ${d.text}`);
  })));
  return bad;
}
/** Weitere Regeln je Aufgabe */
function einzelfaelle({ T }, t) {
  const bad = [], D = T.daten;
  if (t.k === 'unreg-wahl') { if (t.options.length < 3) bad.push('zu wenige Möglichkeiten'); t.options.forEach((o) => { if (/[^aeiou]eed$/.test(o) && !/^(feed|need|seed)$/.test(o)) bad.push(`Ablenker mit doppeltem e: ${o}`); }); }
  if (/^unreg-(wahl|satz|buchstaben)$/.test(t.k) && !t.tip.includes(D.hilfe[t.album[0]])) bad.push('Tipp passt nicht zum Verb: ' + t.tip);
  if (t.type === 'e5-time-text' && /^Lücke/.test(t.tip)) (t.tip.match(/Lücke \d: .*?(?=( Lücke \d:|$))/g) || []).forEach((x) => { const i = Number(x[6]) - 1; if (x.slice(9) !== D.hilfe[t.gaps[i].z.v]) bad.push(`Tipp zu Lücke ${i + 1} passt nicht: ${x}`); });
  if (t.k === 'unreg-regel') t.karten.forEach((c) => { const p = X.past(c.v)[0], w = t.why[c.v]; if (!X.UNREG[c.v] && (!w.includes(p) || (X.doppelt(c.v) && !/verdoppelt/.test(w)) || (/[^aeiou]y$/.test(c.v) && !/-ied/.test(w)))) bad.push(`Erklärung zu ${c.v}: ${w}`); });
  if (t.k === 'drei-person' && / because /.test(t.text)) bad.push('Begründung aus zufälligen Teilen: ' + t.text);
  if (t.k === 'pres-gespraech') { const l = t.text.split('\n'), f = X.zeit(l[0]), w = (/ ((?:every|on|twice a) \w+)\?$/.exec(l[0]) || [])[1]; if (f !== 'pres' || !w || !l[1].endsWith(` ${w}.`) || /\bBut\b/.test(l[1])) bad.push('Gespräch ohne gemeinsame Zeitangabe: ' + t.text); }
  if (t.type === 'e5-time-wahl' && /\bonly\b/.test(t.satz) && !/\bonly ___/.test(t.satz) && /___ only/.test(t.satz)) bad.push('only steht hinter dem Verb: ' + t.satz);
  return bad;
}

/* ---------- Texte ---------- */
const ENGL = /\b(simple|present|progressive|past|did|does|do|to|were|is|are|every|now|didn.t|ing|ed|who|what)\b/i;
function texte({ G, T }, t) {
  const bad = [], ty = G.types[t.type];
  if (!t.say) bad.push('say fehlt');
  const say = String(t.say);
  if (ENGL.test(say)) bad.push('„Vorlesen“ enthält Englisch: ' + t.say);
  [['q', t.q], ['tip', t.tip], ['sol', t.sol], ['say', t.say], ['wort', t.wort || 'x.']].forEach(([n, x]) => { if (FALSCH_ERLAUBT.test(x) || /\s[.,;!?](\s|$)/.test(x.replace(/\. \. \./g, ''))) bad.push(`${n}: ${x}`); if (n !== 'wort' && !/[.!?“)]$/.test(x)) bad.push(`${n} ohne Satzende: ${x}`); });
  if (t.satz && (/ {2}|\{|\}|\bundefined\b/.test(t.satz) || /\.\.|\s[.,?!]/.test(t.satz.replace(' → ?', '')))) bad.push('Satz: ' + t.satz);
  // Tipp verrät die Lösung nicht (Paare wie was/were dürfen beide genannt sein)
  const PAAR = { was: 'were', were: 'was' };
  const loes = t.type === 'e5-time-wahl' ? [t.a] : t.type === 'e5-time-text' ? t.gaps.map((g) => (g.saetze ? null : T.loes(g))) : t.type === 'e5-time-teile' ? [T.zusammen(t, t.a)] : t.type === 'e5-time-fehler' ? [t.a.w] : t.type === 'e5-time-legen' && t.buchstaben ? [t.ok[0].join('')] : [];
  loes.filter(Boolean).forEach((l) => { if (wortIn(t.tip, l) && !(PAAR[l] && wortIn(t.tip, PAAR[l]))) bad.push(`Tipp verrät „${l}“: ${t.tip}`); });
  const st = ty.solutionText(t);
  if (/'|undefined|\{|\[\[/.test(st) || (t.type !== 'match' && st.includes('___'))) bad.push('Lösungstext: ' + st);
  if (/^e5-time-(text|legen)$/.test(t.type) && !t.tabelle && !t.buchstaben && /(^|\n|– |[.?!] )[a-z]/.test(st)) bad.push('Lösungstext beginnt klein: ' + st);
  return bad;
}
/** Alle Erklärungen, die durch Antippen entstehen können */
function erklaerungen({ G }, t, max) {
  const bad = [], ty = G.types[t.type];
  let l = [];
  if (t.type === 'e5-time-wahl') l = t.options.slice();
  else if (t.type === 'e5-time-teile') l = kombis(t.slots);
  else if (t.type === 'e5-time-fehler') l = [].concat(...t.saetze).map((c, i) => ({ i: String(i), w: c.w }));
  else if (t.type === 'e5-time-linie') l = [].concat(...t.karten.map((k) => t.zonen.map((z) => Object.assign({}, t.a, { [k.v]: z.v }))));
  else if (t.type === 'e5-time-legen') { const s = ty.solution(t); l = s.map((_, i) => { const g = s.slice(); const u = t.tiles.find((x) => !s.includes(x.v)); if (i === 0) g[0] = u.v; else [g[i], g[i - 1]] = [g[i - 1], g[i]]; return g; }); } else l = [ty.wrong(t)];
  let n = 0;
  l.slice(0, max || 60).forEach((g) => {
    const r = G.check(t, g);
    if (r.ok) return;
    n++;
    const e = G.explain(t, r, g);
    if (!e || e.length < 12 || !/[.!?)“]$/.test(e) || FALSCH_ERLAUBT.test(e)) bad.push(`Erklärung zu ${JSON.stringify(g)}: ${e}`);
  });
  return { bad, n };
}

/* ---------- Daten ---------- */
function daten({ T }) {
  const D = T.daten, F = T.form, bad = [];
  const einmal = (name, l) => { const s = new Set(); l.forEach((x) => { if (s.has(x)) bad.push(`${name} doppelt: ${x}`); s.add(x); }); };
  Object.values(D.verben).forEach((v) => {
    if (v.s !== X.s(v.v)) bad.push(`${v.v}: ${v.s}, Regel ${X.s(v.v)}`);
    if (!eq(v.ing.slice().sort(), X.ing(v.v).slice().sort())) bad.push(`${v.v}: ${v.ing}, Regel ${X.ing(v.v)}`);
    if (!eq(v.past.slice().sort(), X.past(v.v).slice().sort())) bad.push(`${v.v}: ${v.past}, Regel/Liste ${X.past(v.v)}`);
    if (v.reg !== !X.UNREG[v.v]) bad.push(`${v.v}: regelmäßig?`);
    if (!v.de || v.de.length > 40) bad.push(`${v.v}: Übersetzung`);
    [F.falschS(v.v), F.falschIng(v.v), F.falschEd(v.v), F.mitEd(v.v)].forEach((l, i) => { l.forEach((x) => { if ([v.v, X.s(v.v)].concat(X.ing(v.v), X.past(v.v)).includes(x)) bad.push(`${v.v}: „${x}“ ist gar nicht falsch`); }); if (l.length < 2 && i !== 3 && !(i === 2 && !v.reg)) bad.push(`${v.v}: zu wenige Falschschreibungen (${i})`); });
  });
  T_mitEd = F.mitEd;
  bad.push(...hilfen(D), ...verwechselt({ T }));
  if (D.album.length !== 72 || D.album.some((v) => !X.UNREG[v])) bad.push(`Album: ${D.album.length}`);
  D.muster.forEach((m) => m.v.forEach((v) => { if (muster(v) !== m.id) bad.push(`Muster ${v}: ${muster(v)} statt ${m.id}`); if (m.unter.includes(v + ',')) bad.push(`Muster ${m.id}: Beispiel steht unter den Kärtchen`); }));
  D.personen.forEach((s) => { if (X.person(s.t) !== s.p) bad.push(`Person ${s.t}: ${X.person(s.t)} statt ${s.p}`); });
  Object.entries(D.zeit.H).forEach(([k, l]) => l.forEach((w) => { if (X.zeit(w) !== 'pres') bad.push(`Zeit H ${k} ${w}`); }));
  Object.entries(D.zeit.P).forEach(([k, l]) => l.forEach((w) => { if (X.zeit(w) !== 'past') bad.push(`Zeit P ${k} ${w}`); }));
  D.zeit.N.forEach((w) => { if (X.zeit(w) !== 'prog') bad.push(`Zeit N ${w}`); });
  D.signale.forEach((x) => { if (X.zeit(x.w) !== { oft: 'pres', jetzt: 'prog', past: 'past' }[x.art]) bad.push(`Signal ${x.w}`); });
  D.gruppen.forEach((g) => { if (!D.verben[g.v]) bad.push('Verb fehlt ' + g.v); if (g.n.length && X.ZUSTAND.includes(g.v)) bad.push(`${g.id}: Zustandsverb in der Verlaufsform`); if (!g.r && g.v !== 'cry') bad.push(`${g.id}: leer`); });
  D.gestern.forEach((e) => { if (X.person(e.s.t) !== e.s.p) bad.push(`${e.s.t}: Person`); if (X.zeit(e.zeit) !== 'past') bad.push(`${e.id}: ${e.zeit}`); if (e.w && !e.r.includes(e.ziel)) bad.push(`${e.id}: Ziel`); if (!!e.w !== !!e.ziel) bad.push(`${e.id}: Fragewort`); });
  D.war.forEach((e) => { if (e.s.t !== 'There' && X.person(e.s.t) !== e.s.p) bad.push(`${e.s.t}: Person ${X.person(e.s.t)}`); if (X.zeit(e.zeit) !== 'past') bad.push(`${e.id}: ${e.zeit}`); });
  D.zustand.forEach((e) => { if (X.person(e.s.t.replace(/ “.*”$/, '')) !== e.s.p) bad.push(`${e.s.t}: Person`); if (!X.ZUSTAND.concat('have').includes(e.v)) bad.push(`${e.v}: kein Zustandsverb`); });
  D.kontrast.forEach((k) => { if (X.ZUSTAND.includes(k.v2)) bad.push(`${k.id}: Zustandsverb`); });
  [['Gruppen', D.gruppen], ['Sätze', D.gestern], ['be', D.war], ['Zustand', D.zustand], ['Kontrast', D.kontrast], ['Fakten', D.fakten]].forEach(([n, l]) => einmal(n, l.map((x) => x.id)));
  ['geschichten', 'berichte', 'gemischt'].forEach((k) => D[k].forEach((e) => D.stuecke(e.t).forEach((x) => { if (typeof x === 'string') { if (/[{}]| {2}/.test(x)) bad.push(`${e.titel}: ${x}`); } else { if (x.v !== 'be' && !D.verben[x.v]) bad.push(`${e.titel}: ${x.v}`); if (x.z === 'prog' && X.ZUSTAND.includes(x.v)) bad.push(`${e.titel}: ${x.v} -ing`); if (k !== 'gemischt' && x.z !== 'past') bad.push(`${e.titel}: ${x.v} ${x.z}`); } })));
  T.skills.forEach((s) => [s.card.title].concat(s.card.text).forEach((x) => { if (ENGL.test(x)) bad.push('Karte enthält Englisch (wird deutsch vorgelesen): ' + x); }));
  return bad;
}

const alleZiele = (t) => { const l = []; if (t.z && !t.k.startsWith('signal-wahl')) l.push(t.z); (t.gaps || []).forEach((g) => { if (g.z && !g.saetze) l.push(g.z); }); (t.saetze || []).forEach((s) => s.forEach((c) => { if (c.z) l.push(c.z); })); return l; };
module.exports = function pruefe(n = 400) {
  const K = load(), { G } = K, def = G.stations[ID], bad = [], kinds = new Set(), gesehen = new Set(), codes = new Set();
  const lint = G.lint(ID, { n: 60 });
  bad.push(...lint.bad, ...daten(K));
  let count = 0, nulls = 0, fehler = 0;
  def.skills.forEach((s) => {
    for (let lv = 1; lv <= 8; lv++) for (let i = 0; i < n; i++) {
      const t = G.build(def, s.id, lv, i * 104729 + lv * 31 + 7);
      if (!t) { nulls++; continue; }
      count++;
      kinds.add(`${s.id.slice(8)}:${t.k}`);
      const b = [];
      try { b.push(...nachpruefen(K, t), ...einzelfaelle(K, t), ...texte(K, t)); const e = erklaerungen(K, t); fehler += e.n; b.push(...e.bad); alleZiele(t).forEach((z) => b.push(...fehlerwege(K, z, gesehen, codes))); } catch (e) { b.push(String(e && e.stack).split('\n').slice(0, 3).join(' ')); }
      b.forEach((x) => bad.push(`${s.id} ${lv} (${t.seed}): ${x}`));
    }
  });
  bad.push(...K.errors);
  return { bad: uniq(bad), count, lintCount: lint.count, nulls, fehler, ziele: gesehen.size, codes: Array.from(codes).sort(), kinds: Array.from(kinds) };
};
module.exports.load = load;
/** Verschiedene Aufgaben je Fertigkeit und Stufe unter n erzeugten: gezählt wird die Aufgabe selbst (Satz, Lücken, Karten), nicht die Reihenfolge der Knöpfe. */
module.exports.zaehlen = function (n) {
  const { G } = load(), def = G.stations[ID];
  const kern = (t) => { const l = t.type === 'e5-time-linie' ? t.karten.map((x) => x.text).sort() : t.type === 'e5-time-paare' ? Object.keys(t.a).sort() : t.k === 'drei-zuordnen' ? t.left.map((x) => x.text).sort() : t.type === 'e5-time-fehler' ? t.saetze.map((s) => s.map((c) => c.w).join(' ')).sort() : t.type === 'order' ? t.a : t.type === 'e5-time-legen' ? t.ok[0].concat(t.nach) : [t.vorher || t.satz || '', t.text || '']; return t.k + JSON.stringify(l); };
  return def.skills.map((s) => [s.id].concat(Array.from({ length: 8 }, (_, i) => { const m = new Set(); for (let j = 0; j < n; j++) { const t = G.build(def, s.id, i + 1, j * 7919 + 3); if (t) m.add(kern(t)); } return m.size; })));
};
/** Alle englischen Wörter der Daten (für eine Rechtschreibprüfung) */
module.exports.woerter = function () {
  const D = load().T.daten, l = [];
  Object.values(D.verben).forEach((v) => l.push(v.v, v.s, ...v.ing, ...v.past, v.pp || ''));
  D.gruppen.forEach((g) => l.push(g.r)); D.fakten.forEach((e) => l.push(e.s.t, e.r)); D.personen.forEach((s) => l.push(s.t));
  D.gestern.concat(D.war).forEach((e) => l.push(e.s.t, e.r, e.zeit)); D.zustand.forEach((e) => l.push(e.vor, e.s.t, e.r, e.nach)); D.kontrast.forEach((e) => l.push(e.r1, e.r2));
  [].concat(D.geschichten, D.berichte, D.gemischt).forEach((e) => l.push(e.titel, ...D.stuecke(e.t).filter((x) => typeof x === 'string')));
  D.signale.concat(D.vorbei).forEach((x) => l.push(x.w));
  return uniq(l.join(' ').split(/[^A-Za-z'’-]+/).filter((w) => w.length > 1)).sort();
};
