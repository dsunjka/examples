/* Prüfung von Daten und Aufgaben der „English Corner“ ohne Browser:  node tests/lint-english.js [Aufgaben je Stufe, Standard 120]
   1. Datenprüfung (js/games/klasse4/en-daten.js): Wortschatz (einmalige englische und deutsche Wörter, ≥ 250 Wörter, Wortarten, Großschreibung, a/an in den Beispielen,
      britische Schreibung, Bilder eindeutig), Sätze, Dialoge, Situationen, Texte (Zitate stehen im Text, geschlossener Wortschatz), Rätseltabelle, Wörter-ordnen-Liste
      (alle Anordnungen durchprobiert), falsche Schreibformen (unbekannt im Wörterbuch).
   2. Wörterbuch: ist Hunspell mit en_GB und en_US verfügbar (Umgebungsvariable EN_DICT = Ordner mit en_GB.aff/.dic und en_US.aff/.dic, oder ein installiertes
      Hunspell), werden alle englischen Texte geprüft: in en_GB bekannt, amerikanische Schreibungen nur als Fehler. Sonst Hinweis und Überspringen.
   3. Stufen: Jede in den Tabellen des Erzeugers angekündigte Art kommt auf ihrer Stufe wirklich vor; Untergrenzen (Zahlen ab 11, kaum Anfängerwörter ab Stufe 7, lange Sätze, lange Texte …).
   4. Aufgaben: je Fertigkeit und Stufe n Aufgaben (beide Modi: hören/lesen), Lint, Wiederaufbau, UNABHÄNGIGE Prüfung (tests/lib/en-regeln.js) und Schwierigkeit
      steigt (Spearman ≥ 0,75, Rückgang ≤ 1, Spanne ≥ 2,5 – eigene Skala).
   Rückgabe 0 bei Erfolg, 1 bei Fehlern. */
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { execSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..');
const props = require('./lib/en-props');
const R = require('./lib/en-regeln');

function load() {
  const util = {
    pick: (a) => a[Math.floor(Math.random() * a.length)],
    chance: (p) => Math.random() < p,
    shuffle: (a) => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; },
    clamp: (v, lo, hi) => Math.max(lo, Math.min(hi, v)),
  };
  const win = { LT: { util, k4: { MAX_LEVEL: 8 } } };
  const ctx = vm.createContext({ window: win, console });
  ['js/games/klasse4/en-daten.js', 'js/games/klasse4/en-tasks.js'].forEach((f) => {
    vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), ctx, { filename: f });
  });
  return win.LT.k4;
}

/* ---------------- Datenprüfung ---------------- */
const POS = ['n', 'nu', 'np', 'v', 'adj', 'adv', 'prep', 'num', 'x', 'prop'];
const AMERICAN = ['color', 'colors', 'favorite', 'soccer', 'gray', 'mom', 'candy', 'cookie', 'cookies', 'movie', 'movies', 'vacation', 'apartment', 'fall', 'liter', 'math', 'sidewalk', 'trash', 'truck', 'elevator', 'pants', 'sneakers', 'diaper', 'french fries', 'eraser', 'recess', 'zip code', 'gas'];
const FUNCTION_WORDS = `children teeth feet men women mice people time well get up munich berlin london paris first second third fourth fifth sixth seventh eighth ninth tenth doing animals baker nurse a an the i you he she it we they me him her us them my your his its our their this that these those am is are was be do does did not no yes can cannot have has got and or but so too very of in on at to from with by for under behind next between near up down out after before when where what who how why which many much some any one all every each there here please thank thanks oh o’clock clock past quarter half then today now just also don’t doesn’t isn’t aren’t haven’t hasn’t can’t i’m let s about than more most only again always never often sometimes would like want lot lots other another into over off back away bigger smaller soon done flies`.split(/\s+/);
const PLACE_NAMES = ['Munich', 'Berlin', 'London', 'Paris', 'Max', 'Lucy', 'Kate', 'Emma', 'Leo', 'Mrs', 'Mr', 'Brown', 'Green', 'Anna', 'Tom', 'Ben', 'Mia', 'Lily', 'Jack', 'Paul'];

function dataLint(K) {
  const ED = K.ed;
  const bad = [];
  const note = [];
  const V = ED.V;
  if (V.length < 250) bad.push(`Wortschatz zu klein: ${V.length}`);
  const seenEn = new Map(), seenDe = new Map();
  const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  const picOf = new Map();
  V.forEach((w) => {
    if (typeof w.en !== 'string' || !w.en || typeof w.de !== 'string' || !w.de) bad.push(`Wort ohne en/de: ${JSON.stringify(w)}`);
    if (!POS.includes(w.pos)) bad.push(`${w.en}: pos ${w.pos}`);
    if (!ED.TOPICS[w.topic]) bad.push(`${w.en}: Thema ${w.topic}`);
    if (![1, 2, 3].includes(w.lv)) bad.push(`${w.en}: Stufe ${w.lv}`);
    if (seenEn.has(w.en.toLowerCase())) bad.push(`englisch doppelt: ${w.en}`);
    seenEn.set(w.en.toLowerCase(), w);
    if (seenDe.has(w.de)) bad.push(`deutsch doppelt: ${w.de} (${seenDe.get(w.de)} / ${w.en})`);
    seenDe.set(w.de, w.en);
    if (/\s{2}|^\s|\s$/.test(w.en + w.de + w.ex)) bad.push(`${w.en}: Leerraum`);
    if (AMERICAN.includes(w.en.toLowerCase())) bad.push(`amerikanische Schreibung: ${w.en}`);
    // Großschreibung: Eigennamen, Wochentage, Monate, Länder, Fächer, Feste; sonst klein (Anfang eines Satzes ausgenommen)
    const shouldCap = !!w.cap || MONTHS.includes(w.en) || DAYS.includes(w.en);
    const isCap = /^[A-Z]/.test(w.en);
    if (shouldCap !== isCap && !(w.en === 'TV' || w.en === 'PE' || w.en === 'T-shirt')) bad.push(`${w.en}: Großschreibung passt nicht zum Merkmal cap`);
    if (MONTHS.includes(w.en) || DAYS.includes(w.en)) { if (!w.cap) bad.push(`${w.en}: Monat/Wochentag ohne cap`); }
    if (!/[.!?]$/.test(w.ex || '')) bad.push(`${w.en}: Beispielsatz ohne Satzzeichen`);
    if (/\b(a|an) ([a-z]+)/i.test(w.ex || '')) {
      const re = /\b(a|an) ([A-Za-z-]+)/gi; let m;
      while ((m = re.exec(w.ex))) { if ((m[1].toLowerCase() === 'an') !== R.needsAn(m[2])) bad.push(`${w.en}: Beispielsatz „${w.ex}“: ${m[1]} ${m[2]}`); }
    }
    if (w.pic) { if (picOf.has(w.pic)) bad.push(`Bild doppelt: ${w.pic} (${picOf.get(w.pic)} / ${w.en})`); picOf.set(w.pic, w.en); }
    if (w.pos === 'n' && !/\s|-/.test(w.en) && !w.pl && /[a-z]$/.test(w.en)) { /* regelmäßige Mehrzahl: nicht geprüft */ }
    if (w.pl && w.pos !== 'np' && R.plural(w.en) !== w.pl) bad.push(`${w.en}: pl ${w.pl} ≠ Regel ${R.plural(w.en)}`);
  });
  // Lieblings-Falle: Wörter, die mehrdeutig sind und nicht im Wortschatz stehen dürfen
  ['light', 'right', 'saw', 'bat', 'orange', 'chips', 'crisps', 'biscuit', 'cookie', 'sweets', 'bank', 'chicken', 'watch', 'date', 'second', 'left', 'turtle', 'tortoise', 'boat', 'jacket', 'letter', 'number', 'break', 'cousin', 'fly', 'can'].forEach((x) => { if (seenEn.has(x)) bad.push(`mehrdeutiges Wort im Wortschatz: ${x}`); });
  // Falsche Schreibformen
  Object.entries(ED.MISS).forEach(([en, list]) => {
    if (!seenEn.has(en.toLowerCase())) bad.push(`MISS: ${en} nicht im Wortschatz`);
    if (list.length < 2 || new Set(list).size !== list.length) bad.push(`MISS ${en}: zu wenige/doppelte Formen`);
    list.forEach((x) => { if (x.toLowerCase() === en.toLowerCase() || seenEn.has(x.toLowerCase()) || /[^A-Za-z]/.test(x) || (x[0] === x[0].toUpperCase()) !== (en[0] === en[0].toUpperCase())) bad.push(`MISS ${en}: ${x}`); });
  });
  Object.entries(ED.PLW).forEach(([sg, list]) => list.forEach((x) => { if (seenEn.has(x) || x === R.plural(sg)) bad.push(`PLW ${sg}: ${x}`); }));
  // Mehrzahl-Liste: eigene Regel gegen die Daten
  ED.LEX.plurals.forEach(([sg, pl]) => { if (R.plural(sg) !== pl) bad.push(`Mehrzahl ${sg}: Daten ${pl} ≠ Regel ${R.plural(sg)}`); });
  ED.LEX.verbs.forEach(([b, t, g]) => { if (R.third(b) !== t) bad.push(`3. Person ${b}: ${t} ≠ ${R.third(b)}`); if (R.ing(b) !== g) bad.push(`-ing ${b}: ${g} ≠ ${R.ing(b)}`); });
  ED.LEX.nounsSg.forEach((n) => { if (!/^[a-zA-Z -]+$/.test(n)) bad.push('Nomen ' + n); });
  // Gleichklang und Gleichbedeutung
  ED.HOM.forEach((g) => { if (g.length < 2) bad.push('HOM: Gruppe zu klein'); });
  ED.SYN.forEach((g) => g.forEach((x) => { if (!seenEn.has(x.toLowerCase())) note.push(`SYN: ${x} nicht im Wortschatz (nur Vorsorge)`); }));
  // Sätze
  const known = new Set(FUNCTION_WORDS);
  V.forEach((w) => w.en.toLowerCase().split(/[\s-]+/).forEach((t) => known.add(t)));
  const extraKnown = ['fly'];
  const ok = (t) => {
    t = t.toLowerCase().replace(/’s$/, '');
    if (known.has(t)) return true;
    const c = [t.replace(/s$/, ''), t.replace(/es$/, ''), t.replace(/ies$/, 'y'), t.replace(/ing$/, ''), t.replace(/ing$/, 'e'), t.replace(/(.)\1ing$/, '$1'), t.replace(/ed$/, ''), t.replace(/ves$/, 'f'), t.replace(/ves$/, 'fe')];
    return c.some((x) => known.has(x));
  };
  const closed = (s, where) => String(s).replace(/[“”.,!?]/g, ' ').split(/\s+/).filter(Boolean).forEach((t) => { if (!ok(t) && !/^\d+$/.test(t) && !PLACE_NAMES.includes(t.replace(/’s$/, '')) && !extraKnown.includes(t)) bad.push(`${where}: unbekanntes Wort „${t}“`); });
  const seenDeS = new Set(), seenEnS = new Set();
  ED.SENT.forEach((s, i) => {
    closed(s[0], 'SENT ' + (i + 1));
    if (seenDeS.has(s[1])) bad.push('SENT deutsch doppelt: ' + s[1]); seenDeS.add(s[1]);
    if (seenEnS.has(s[0])) bad.push('SENT englisch doppelt: ' + s[0]); seenEnS.add(s[0]);
    if (![1, 2, 3, 4].includes(s[2])) bad.push('SENT Stufe');
    const j = R.judge(s[0], false);
    if (!j.ok && !j.unknown) bad.push(`SENT „${s[0]}“ vom Prüfer abgelehnt: ${j.why.join(', ')}`);
    const re = /\b(a|an) ([A-Za-z-]+)/gi; let m;
    while ((m = re.exec(s[0]))) { if ((m[1].toLowerCase() === 'an') !== R.needsAn(m[2])) bad.push(`SENT ${s[0]}: ${m[1]} ${m[2]}`); }
  });
  ED.ORD.forEach(([en, de]) => {
    const body = en.replace(/[.?!]$/, '').split(' ');
    const v = R.validOrders(body, en.slice(-1));
    if (!v || v.length !== 1 || v[0].join(' ') !== body.join(' ')) bad.push(`ORD „${en}“: ${v ? v.length : '?'} gültige Anordnungen`);
    if (!ED.SENT.some((s) => s[0] === en) && !seenDeS.has(de)) seenDeS.add(de);
  });
  const ordDe = ED.ORD.map((o) => o[1]);
  if (new Set(ordDe).size !== ordDe.length) bad.push('ORD: deutsche Übersetzung doppelt');
  if (ED.ORD.length < 25) bad.push('ORD: zu wenige Sätze ' + ED.ORD.length);
  // Dialoge: Typen mit eigenem Klassifizierer
  ED.QA.forEach((it) => {
    const qt = R.qType(it.q);
    if (!qt) bad.push(`QA „${it.q}“: Prüfer kennt die Frage nicht`);
    it.a.concat(it.neg || []).forEach((a) => {
      closed(a, 'QA');
      if (!R.fits(qt, R.aType(a))) bad.push(`QA „${it.q}“ – „${a}“: Prüfer sieht die Antwort nicht als passend (${qt} / ${R.aType(a)})`);
    });
    closed(it.q, 'QA');
    // ähnlich klingende Ablenker (ab Stufe 5): jeder vom Prüfer eingeordnet, keiner passt auf die Frage
    if (it.x && (it.x.length < 3 || new Set(it.x.concat(it.a)).size !== it.x.length + it.a.length)) bad.push(`QA „${it.q}“: zu wenige oder doppelte Ablenker`);
    if (it.lv >= 3 && !it.x && !it.neg) bad.push(`QA „${it.q}“: Ablenker (x) fehlen`);
    (it.x || []).forEach((a) => { closed(a, 'QA x'); const at = R.aType(a); if (!at) bad.push(`QA „${it.q}“: Prüfer kennt den Ablenker „${a}“ nicht`); else if (R.fits(qt, at)) bad.push(`QA „${it.q}“: Ablenker „${a}“ passt auch`); });
  });
  const allAnswers = [];
  ED.QA.forEach((it) => it.a.concat(it.neg || []).forEach((a) => allAnswers.push([it.q, a])));
  ED.QA.forEach((it) => {
    const qt = R.qType(it.q);
    const fitting = allAnswers.filter(([, a]) => R.fits(qt, R.aType(a))).map(([, a]) => a);
    const mine = new Set(it.a.concat(it.neg || []));
    // alle Antworten anderer Fragen gleichen Typs sind ebenfalls passend (dieselbe Frageart); Antworten anderer Typen passen nie
    fitting.forEach((a) => {
      const owners = ED.QA.filter((o) => o.a.concat(o.neg || []).includes(a));
      if (owners.some((o) => R.qType(o.q) === qt)) return;
      // zweite vertretbare Antwort: nur zulässig, wenn der Erzeuger sie nie als Ablenker zieht (ED.QA_CONFLICT)
      const clash = (t1, t2) => ED.QA_CONFLICT.some((c) => (c[0] === t1 && c[1] === t2) || (c[0] === t2 && c[1] === t1));
      if (!owners.every((o) => clash(it.t, o.t))) bad.push(`QA „${it.q}“: fremde Antwort passt: ${a}`);
    });
  });
  const acts = new Set();
  ED.SIT.forEach((s) => {
    closed(s.u, 'SIT');
    const a = R.actOf(s.u);
    if (!a) bad.push(`SIT „${s.u}“: Prüfer kennt die Äußerung nicht`);
    else if (a !== s.act) bad.push(`SIT „${s.u}“: Handlung ${s.act} ≠ ${a}`);
    if (s.lv >= 2 && (!s.x || s.x.length < 3 || new Set(s.x.concat(s.u)).size !== s.x.length + 1)) bad.push(`SIT „${s.u}“: drei verschiedene Ablenker (x) fehlen`);
    (s.x || []).forEach((u) => { closed(u, 'SIT x'); const b = R.actOf(u); if (!b) bad.push(`SIT „${s.u}“: Prüfer kennt den Ablenker „${u}“ nicht`); else if (R.sameAct(a, b)) bad.push(`SIT „${s.u}“: Ablenker „${u}“ passt auch`); });
    if (acts.has(s.act)) bad.push('SIT: Handlung doppelt ' + s.act); acts.add(s.act);
    // Handlungen, die sich überschneiden, müssen in ED.ACT_CLUSTER stehen (sonst gäbe es zwei passende Äußerungen)
    if (R.sameAct(s.act, 'greet') && !ED.ACT_CLUSTER.some((c) => c.includes(s.act))) bad.push('SIT: überschneidende Handlung nicht in ED.ACT_CLUSTER: ' + s.act);
  });
  // Texte
  const ids = new Set();
  ED.TEXTS.forEach((t) => {
    if (ids.has(t.id)) bad.push('TEXT id doppelt ' + t.id); ids.add(t.id);
    closed(t.text, 'TEXT ' + t.id);
    if (!t.qs.length) bad.push('TEXT ohne Fragen ' + t.id);
    const words = t.text.split(/\s+/).length;
    if (t.lv >= 5 && (words < 50 || words > 80)) bad.push(`TEXT ${t.id}: ${words} Wörter (Stufe 5 bis 8: 50 bis 80)`);
    if (t.lv >= 5 && t.qs.filter((q) => q.ev2).length < 2) bad.push(`TEXT ${t.id}: weniger als zwei Fragen über zwei Textstellen`);
    t.qs.forEach((q, i) => {
      if (!t.text.includes(q.ev)) bad.push(`TEXT ${t.id} Frage ${i + 1}: Zitat „${q.ev}“ steht nicht im Text`);
      if (q.ev2 !== undefined && (!t.text.includes(q.ev2) || q.ev.includes(q.ev2) || q.ev2.includes(q.ev))) bad.push(`TEXT ${t.id} Frage ${i + 1}: zweites Zitat „${q.ev2}“ fehlt im Text oder ist dieselbe Stelle`);
      if (t.lv >= 5 && q.tf === undefined && q.x.length !== 3) bad.push(`TEXT ${t.id} Frage ${i + 1}: drei falsche Antworten nötig`);
      closed(q.q || q.tf, `TEXT ${t.id} Frage`);
      if (q.tf === undefined) {
        const all = [q.a].concat(q.x);
        if (new Set(all).size !== all.length || q.x.length < 2) bad.push(`TEXT ${t.id} Frage ${i + 1}: Antworten doppelt oder zu wenige`);
        all.forEach((a) => closed(a, `TEXT ${t.id} Antwort`));
        // der Beleg darf nicht zugleich eine falsche Antwort stützen: falsche Antworten kommen nicht wörtlich im Beleg vor.
        // Bei zwei Textstellen darf eine Stelle allein auf die falsche Fährte führen (nur wer beide liest, findet die Lösung), aber nicht beide.
        q.x.forEach((x) => { const core = x.replace(/[.]$/, '').toLowerCase(); if (core.length > 3 && q.ev.toLowerCase().includes(core) && (!q.ev2 || q.ev2.toLowerCase().includes(core))) bad.push(`TEXT ${t.id} Frage ${i + 1}: falsche Antwort „${x}“ steht im Beleg`); });
      } else if (![0, 1].includes(q.ok)) bad.push(`TEXT ${t.id}: ok fehlt`);
    });
  });
  if (ED.TEXTS.filter((t) => t.lv >= 5).length < 6) bad.push('TEXTS: weniger als sechs lange Texte (Stufe 5 bis 8)');
  { const long = (n) => ED.ORD.filter((o) => o[0].split(' ').length >= n).length; if (long(7) < 20 || long(8) < 15) bad.push(`ORD: zu wenige lange Sätze (ab 7 Wörtern ${long(7)}, ab 8 Wörtern ${long(8)})`); }
  // Rätsel über Tiere, Berufe, Orte, Dinge
  const rids = new Set();
  ED.RAET.forEach((r) => {
    const w = 'RAET ' + r.id;
    if (rids.has(r.id)) bad.push(w + ' doppelt'); rids.add(r.id);
    if (![1, 2].includes(r.lv) || !['Tier', 'Beruf', 'Ort', 'Ding'].includes(r.art) || r.t.length < 3 || r.t.length > 4 || r.x.length !== 3) bad.push(w + ': Aufbau');
    r.t.forEach((l) => { closed(l, w); if (new RegExp('\\b' + r.a + '\\b', 'i').test(l)) bad.push(`${w}: Hinweis nennt die Lösung`); });
    if (/woof|miaow|moo\b|neigh|quack|oink|tweet/i.test(r.t.join(' '))) bad.push(`${w}: Tierlaut als Hinweis`);
    [r.a].concat(r.x.map((x) => x[0])).forEach((x) => { if (!seenEn.has(x.toLowerCase())) bad.push(`${w}: ${x} nicht im Wortschatz`); });
    if (new Set([r.a].concat(r.x.map((x) => x[0]))).size !== 4 || r.x.some((x) => !r.t[x[1]])) bad.push(w + ': Ablenker doppelt oder ohne Hinweis');
    if (new Set(r.x.map((x) => x[1])).size < 2) bad.push(w + ': ein einziger Hinweis schließt schon alle Ablenker aus');
  });
  [['Tier', 8], ['Beruf', 8], ['Ort', 6], ['Ding', 8]].forEach(([a, n]) => { if (ED.RAET.filter((r) => r.art === a).length < n) bad.push(`RAET: zu wenige Rätsel „${a}“`); });
  [1, 2].forEach((lv) => { if (ED.RAET.filter((r) => r.lv === lv).length < 12) bad.push('RAET: zu wenige Rätsel der Stufe ' + lv); });
  // Rätsel: Tabelle vollständig für die benutzten Eigenschaften, Wörter im Wortschatz
  Object.entries(ED.RID).forEach(([k, o]) => {
    if (!seenEn.has(k)) bad.push('RID: ' + k + ' nicht im Wortschatz');
    ['legs', 'fly', 'farm', 'water', 'grass', 'big'].forEach((f) => { if (o[f] === undefined) bad.push(`RID ${k}: ${f} fehlt`); });
    if (o.sound !== undefined) bad.push(`RID ${k}: Tierlaute sind kein Hinweis mehr`);
  });
  // Britisch und idiomatisch (Prüfbericht): Amerikanismen in ganzen Sätzen, uneinheitliches „have got“, unnatürliche Fragen
  const SENT_BAD = [[/\btake a (shower|bath)\b/i, 'take a shower/bath ist amerikanisch (britisch: have a shower)'], [/\b(do|does) (you|he|she|they|we) have a\b/i, 'Do you have a …? uneinheitlich zu have got (britisch: Have you got a …?)'],
    [/\bhave got a (party|lunch|breakfast|dinner|shower)\b/i, 'have got bei Ereignissen und Mahlzeiten unnatürlich (I have a party)'], [/^What is the (dad|mum|brother|sister|teacher)\?$/, 'unidiomatische Frage (What does the dad do?)'],
    [/\b(is|am|are) born\b/, 'be born: Vergangenheit (was/were born)'], [/\b(is|am|are) liking\b/, 'Zustandsverb like hat keine -ing-Form']];
  const allTexts = [];
  ED.V.forEach((w) => allTexts.push(['Wort ' + w.en, w.ex]));
  ED.SENT.concat(ED.ORD).forEach((x) => allTexts.push(['Satz', x[0]]));
  ED.QA.forEach((x) => { allTexts.push(['QA', x.q]); x.a.concat(x.neg || [], x.x || []).forEach((a) => allTexts.push(['QA', a])); });
  ED.SIT.forEach((x) => [x.u].concat(x.x || []).forEach((u) => allTexts.push(['SIT', u])));
  ED.RAET.forEach((r) => r.t.forEach((l) => allTexts.push(['RAET ' + r.id, l])));
  ED.TEXTS.forEach((t) => { allTexts.push(['TEXT ' + t.id, t.text]); t.qs.forEach((x) => allTexts.push(['TEXT ' + t.id, x.q || x.tf])); });
  allTexts.forEach(([where, txt]) => SENT_BAD.forEach(([re, why]) => { if (txt && re.test(txt)) bad.push(`${where}: „${txt}“: ${why}`); }));
  // Gleichbedeutende deutsche Wörter (gehen = zu Fuß gehen): die englischen Wörter dürfen nie zusammen angeboten werden (ED.SYN)
  R.DE_SAME.forEach((grp) => {
    const ws = V.filter((w) => grp.includes(w.de));
    for (let i = 0; i < ws.length; i++) for (let j = i + 1; j < ws.length; j++) {
      if (!ED.SYN.some((g) => g.includes(ws[i].en) && g.includes(ws[j].en))) bad.push(`SYN: ${ws[i].en} (${ws[i].de}) und ${ws[j].en} (${ws[j].de}) bedeuten beide „${grp[0]}“, stehen aber nicht zusammen in ED.SYN`);
    }
  });
  // Bilder, die zu zwei Wörtern passen (Zunge im Mund): beide Wörter gehören in dieselbe Gruppe (grp), sonst stünden sie zusammen in der Auswahl
  [['👅', ['tongue', 'mouth']]].forEach(([emo, ens]) => { const ws = ens.map((e) => seenEn.get(e)).filter(Boolean); if (ws.length === 2 && (!ws[0].grp || ws[0].grp !== ws[1].grp)) bad.push(`Bild ${emo}: ${ens.join(' und ')} brauchen dieselbe grp`); });
  // Rätsel: unklare Eigenschaften sind ausdrücklich null (Affe: Beine; Pferd, Hund, Katze: Bauernhof)
  [['monkey', 'legs'], ['horse', 'farm'], ['dog', 'farm'], ['cat', 'farm']].forEach(([a, f]) => { if (ED.RID[a] && ED.RID[a][f] !== null) bad.push(`RID ${a}: ${f} ist je nach Sicht verschieden und muss null (unklar) sein`); });
  // Namen
  ED.NAMES.m.concat(ED.NAMES.f).forEach((n) => { if (!/^[A-Z][a-z]+$/.test(n)) bad.push('Name ' + n); });
  return { bad, note };
}

/* ---------------- Wörterbuch (optional) ---------------- */
function dictLint(K) {
  const ED = K.ed;
  const bad = [], note = [];
  let dir = process.env.EN_DICT || '';
  const have = (cmd) => { try { execSync(cmd, { stdio: 'ignore' }); return true; } catch (e) { return false; } };
  if (!have('hunspell -v')) { note.push('Hunspell nicht installiert: Wörterbuchprüfung übersprungen'); return { bad, note }; }
  const dflag = (n) => (dir ? `-d ${path.join(dir, n)}` : `-d ${n}`);
  if (!have(`echo test | hunspell ${dflag('en_GB')} -l`) || !have(`echo test | hunspell ${dflag('en_US')} -l`)) { note.push('Wörterbücher en_GB/en_US nicht gefunden (EN_DICT setzen): Wörterbuchprüfung übersprungen'); return { bad, note }; }
  const texts = [];
  ED.V.forEach((w) => { texts.push(['Wort ' + w.en, w.en]); texts.push(['Beispiel ' + w.en, w.ex]); });
  ED.SENT.forEach((s) => texts.push(['SENT', s[0]]));
  ED.ORD.forEach((s) => texts.push(['ORD', s[0]]));
  ED.QA.forEach((q) => { texts.push(['QA', q.q]); q.a.concat(q.neg || [], q.x || []).forEach((a) => texts.push(['QA', a])); });
  ED.SIT.forEach((s) => [s.u].concat(s.x || []).forEach((u) => texts.push(['SIT', u])));
  ED.RAET.forEach((r) => texts.push(['RAET ' + r.id, r.t.join(' ')]));
  ED.TEXTS.forEach((t) => { texts.push(['TEXT ' + t.id, t.text]); t.qs.forEach((q) => { texts.push(['TEXT', q.q || q.tf]); (q.x || []).concat(q.a || []).forEach((a) => texts.push(['TEXT', a])); }); });
  const L = ED.LEX;
  Object.values(L).forEach((v) => (Array.isArray(v) ? v : []).forEach((x) => { if (typeof x === 'string') texts.push(['LEX', x]); else if (Array.isArray(x)) x.forEach((y) => { if (typeof y === 'string') texts.push(['LEX', y]); }); }));
  const words = new Map();
  texts.forEach(([w, t]) => String(t).replace(/[“”.,!?:;()]/g, ' ').replace(/’/g, "'").split(/\s+/).filter(Boolean).forEach((x) => { x = x.replace(/^'+|'+$/g, ''); if (x && !words.has(x)) words.set(x, w); }));
  const tmp = path.join(require('os').tmpdir(), 'en-lint-' + process.pid + '.txt');
  fs.writeFileSync(tmp, Array.from(words.keys()).join('\n') + '\n');
  const unknown = (d) => execSync(`hunspell ${dflag(d)} -l < ${tmp}`, { maxBuffer: 1e8 }).toString().split('\n').filter(Boolean);
  const gb = unknown('en_GB').filter((x) => !/^(isn|doesn|aren|hasn|haven|don|can|couldn|wouldn)$/.test(x));
  const us = unknown('en_US').filter((x) => !/^(isn|doesn|aren|hasn|haven|don|can|couldn|wouldn)$/.test(x));
  fs.unlinkSync(tmp);
  gb.forEach((x) => bad.push(`Wörterbuch en_GB kennt „${x}“ nicht (${words.get(x)})`));
  // Wörter, die nur in en_US stehen, sind amerikanisch: darf nicht vorkommen. Umgekehrt (nur en_GB) sind die britischen Schreibungen, gewollt.
  us.filter((x) => !gb.includes(x)).forEach((x) => note.push(`britische Schreibung (en_US kennt sie nicht): ${x}`));
  // Falsche Schreibformen müssen in BEIDEN Wörterbüchern unbekannt sein
  const miss = [];
  Object.values(ED.MISS).forEach((l) => l.forEach((x) => miss.push(x)));
  Object.values(ED.PLW).forEach((l) => l.forEach((x) => miss.push(x)));
  fs.writeFileSync(tmp, miss.join('\n') + '\n');
  const ug = new Set(unknown('en_GB')), uu = new Set(unknown('en_US'));
  fs.unlinkSync(tmp);
  miss.forEach((x) => { if (!ug.has(x) || !uu.has(x)) bad.push(`falsche Schreibform „${x}“ ist in einem Wörterbuch bekannt`); });
  note.push(`Wörterbuchprüfung: ${words.size} Wörter, ${miss.length} falsche Formen`);
  return { bad, note };
}

/* ---------------- Stufenprüfung: Kommt jede angekündigte Art vor? Sind die Untergrenzen eingehalten? ---------------- */
function levelLint(K, n = 600) {
  const E = K.en, ED = K.ed, bad = [], info = {};
  const share = (l, f) => l.filter(f).length / (l.length || 1);
  const numOf = (t) => (t.k === 'hnum' ? Number(t.a) : t.k === 'z2w' ? Number(t.fig.text) : Number(t.a));
  const voice = E.voice;
  E.voice = 'hear';
  for (const id of E.ids) for (let lv = 1; lv <= 8; lv++) {
    const spec = (E.parts.TAB[id] || [])[lv];
    if (!spec) { bad.push(`${id}${lv}: keine Tabelle der Arten`); continue; }
    const ts = Array.from({ length: n }, () => E.gen(id, lv));
    const want = Array.from(new Set(spec.map((x) => x[0]))).sort(), got = Array.from(new Set(ts.map((t) => t.k))).sort();
    want.filter((k) => !got.includes(k)).forEach((k) => bad.push(`${id}${lv}: angekündigte Art „${k}“ kommt nie vor`));
    got.filter((k) => !want.includes(k)).forEach((k) => bad.push(`${id}${lv}: Art „${k}“ ist nicht angekündigt`));
    const of = (...ks) => ts.filter((t) => ks.includes(t.k));
    const say = (ok, msg) => { if (!ok) bad.push(`${id}${lv}: ${msg}`); };
    if (id === 'enzahl' && lv >= 3) say(of('z2w', 'w2z').every((t) => numOf(t) >= 11), 'Zahlwort unter 11');
    if (id === 'enhoer' && lv >= 3) say(of('hnum').every((t) => numOf(t) >= 11), 'gehörte Zahl unter 11');
    if (id === 'enhoer' && lv === 4) { info.saetze4 = share(ts, (t) => t.k === 'hsent'); say(info.saetze4 > 0.5, `nur ${Math.round(info.saetze4 * 100)} % Sätze (gewollt: überwiegend)`); }
    if (id === 'enwort' && lv >= 4) say(!of('bild').length, 'Bild antippen gehört auf Stufe 1 und 2');
    if (id === 'enwort') of('en2de').forEach((t) => { const w = ED.byEn[t.p.w]; if (t.fig || (w.pic || '') !== t.after) bad.push(`${id}${lv}: „Was bedeutet …?“ zeigt das Bild vor der Antwort (${t.p.w})`); });
    if (id === 'enwort' && lv >= 7) { info['leicht' + lv] = share(ts, (t) => ED.byEn[t.p.w].lv === 1); say(info['leicht' + lv] <= 0.2, `${Math.round(info['leicht' + lv] * 100)} % Anfängerwörter (höchstens ein Fünftel)`); say(info['leicht' + lv] > 0, 'gar keine leichten Wörter mehr'); }
    if (id === 'enwort' && lv >= 7) say(of('spell', 'letters').every((t) => t.p.w.length >= 5), 'Wort mit weniger als fünf Buchstaben zu schreiben');
    if (id === 'enhoer' && lv >= 6) { // Diktat: Stufe 6 ab fünf, Stufe 7 ab sechs, Stufe 8 ab sieben Wörtern
      const o = of('dikt'); say(o.every((t) => t.a.length >= lv - 1), 'Satz zum Diktat zu kurz'); info['diktat' + lv] = new Set(o.map((t) => t.full)).size; say(info['diktat' + lv] >= 14, `nur ${info['diktat' + lv]} verschiedene Sätze zum Diktat`);
    }
    if (id === 'ensatz' && lv >= 7) { const o = of('ordnen'); say(o.every((t) => t.a.length >= lv - 1), 'Satz zum Ordnen zu kurz'); info['ordnen' + lv] = new Set(o.map((t) => t.full)).size; say(info['ordnen' + lv] >= 14, `nur ${info['ordnen' + lv]} verschiedene Sätze zum Ordnen`); }
    if (id === 'endialog' && lv >= 5) ts.forEach((t) => { // ab Stufe 5 nur ähnlich klingende Ablenker
      const it = t.k === 'sit' ? ED.SIT.find((x) => x.u === t.a) : ED.QA.find((x) => x.q === t.fig.bubble);
      if (!t.opts.every((o) => o === t.a || (it.x ? it.x.includes(o) : /^(Yes|No), /.test(o)))) bad.push(`${id}${lv}: fremder Ablenker bei „${it.q || it.u}“: ${t.opts.join(' | ')}`);
    });
    if (id === 'enlesen' && lv >= 5) {
      say(!ts.some((t) => /woof|miaow|moo\b|neigh|quack|oink|tweet| says “/.test(t.k === 'rid' || t.k === 'raet' ? t.fig.text : '')), 'Tierlaut als Hinweis');
      of('mc', 'tf').forEach((t) => { const c = t.fig.text.split(/\s+/).length; if (c < 50 || c > 80) bad.push(`${id}${lv}: Text mit ${c} Wörtern`); });
      const two = share(of('mc', 'tf'), (t) => { const x = ED.TEXTS.find((y) => y.id === t.p.tid).qs[t.p.qi]; return !!x.ev2; });
      info['zwei' + lv] = two;
      say(two >= (lv === 8 ? 1 : 0.4), `nur ${Math.round(two * 100)} % Fragen über zwei Textstellen`);
      if (lv >= 5) say(of('raet').length > 0, 'keine Rätsel über Berufe, Orte und Dinge');
    }
  }
  E.voice = voice;
  return { bad: Array.from(new Set(bad)), info };
}

if (require.main === module) {
  const N = Math.max(20, Number(process.argv[2] || 120));
  const K = load();
  let fail = 0;
  const d = dataLint(K);
  console.log(`Daten: ${K.ed.V.length} Wörter, ${K.ed.SENT.length} Sätze, ${K.ed.ORD.length} Sätze zum Ordnen, ${K.ed.QA.length} Fragen, ${K.ed.SIT.length} Situationen, ${K.ed.TEXTS.length} Texte, ${Object.keys(K.ed.RID).length} Rätseltiere, ${K.ed.RAET.length} Rätsel`);
  d.note.forEach((n) => console.log('  Hinweis: ' + n));
  if (d.bad.length) { fail = 1; console.log(`${d.bad.length} Datenfehler:`); d.bad.slice(0, 60).forEach((b) => console.log('  ✗ ' + b)); }
  const w = dictLint(K);
  w.note.forEach((n) => console.log('  ' + n));
  if (w.bad.length) { fail = 1; console.log(`${w.bad.length} Wörterbuchfehler:`); w.bad.slice(0, 40).forEach((b) => console.log('  ✗ ' + b)); }
  const lvl = levelLint(K);
  console.log('Stufen: ' + Object.entries(lvl.info).map(([k, v]) => `${k} ${v < 1.01 ? Math.round(v * 100) + ' %' : v}`).join(', '));
  if (lvl.bad.length) { fail = 1; console.log(`${lvl.bad.length} Stufenfehler:`); lvl.bad.slice(0, 40).forEach((b) => console.log('  ✗ ' + b)); }
  const res = props.analyse(props.collect(K.en, N), N);
  console.log('Fertigkeit  Stufe  verschieden  Schwierigkeitsmaß (Mittel)  Arten');
  res.rows.forEach(([id, lv, dd, m, k]) => console.log(`${id.padEnd(9)} ${String(lv).padStart(5)} ${String(dd).padStart(12)} ${String(m).padStart(27)}  ${k}`));
  res.mono.forEach((m) => console.log(`${m.id}: Spearman ${m.rho}, größter Rückgang ${m.drop}, Spanne ${m.span}`));
  console.log(`Aufgaben je Fertigkeit (beide Modi): ${JSON.stringify(res.total)}`);
  if (res.bad.length) { fail = 1; console.log(`\n${res.bad.length} Aufgabenfehler:`); res.bad.slice(0, 40).forEach((b) => console.log('  ✗ ' + b)); }
  if (fail) process.exit(1);
  console.log('\nIn Ordnung.');
}
module.exports = { load, dataLint, dictLint, levelLint };
