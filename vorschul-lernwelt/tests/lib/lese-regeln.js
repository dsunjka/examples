/* UNABHÄNGIGER Prüfer für das „Lese-Labor“ (js/games/klasse4/lese-tasks.js, lese-texte.js).
   Er benutzt keinen Code der Aufgaben-Logik: eigene Zerlegung der Texte (Unicode-Zerlegung statt Zeichentausch), eigene Schlüsselwort-Tests,
   eigene Merkmals-Erkenner der Textsorten, eigene Lesbarkeit (LIX), eigene Wortlisten. Geprüft werden
     checkData(LD)         die handgeschriebenen Daten: Schema, Längen, Lesezeit, Belegstellen, Schlüsselwörter der richtigen Antwort, Falschantworten
                            (kommen nach dem Text nicht vor), Überschriften, Reihenfolgen, Reime, Textsorten-Merkmale, Rechtschreibung (Wortliste)
     checkTask(t, LD)      eine fertige Aufgabe: Antwort aus den Rohdaten neu bestimmt, Optionen unverändert, genau eine richtige Antwort
     balance(tasks)        Antwortlängen und -stellen gleichmäßig, „die längste Antwort stimmt“ ist kein Muster
     spearman, lixOf, fold, tokens (Hilfen) */
const fs = require('fs');
const path = require('path');

const fold = (s) => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ß/g, 'ss').replace(/ /g, ' ').toLowerCase();
const tokens = (s) => fold(s).split(/[^a-z0-9]+/).filter(Boolean);
/** Schlüssel (Wortfolge) kommt in der Wortfolge vor: innere Wörter genau, das letzte als Wortanfang */
function hit(toks, key) {
  const k = tokens(key);
  if (!k.length) return false;
  for (let i = 0; i + k.length <= toks.length; i++) {
    let ok = true;
    for (let j = 0; j < k.length && ok; j++) ok = j < k.length - 1 ? toks[i + j] === k[j] : toks[i + j].startsWith(k[j]);
    if (ok) return true;
  }
  return false;
}
const flat = (abs) => abs.reduce((a, p) => a.concat(p), []);
const count = (s) => (String(s).replace(/ /g, '').match(/[A-Za-zÄÖÜäöüß0-9]+(?:[’'-][A-Za-zÄÖÜäöüß0-9]+)*/g) || []).length;
function lixOf(abs) {
  const units = flat(abs);
  let w = 0, long = 0;
  units.forEach((u) => (String(u).replace(/ /g, '').match(/[A-Za-zÄÖÜäöüß]+/g) || []).forEach((x) => { w++; if (x.length > 6) long++; }));
  return w / units.length + (100 * long) / Math.max(1, w);
}
const wordsOfText = (abs) => flat(abs).reduce((a, u) => a + count(u), 0);

/* ---------------- Optionen lesen (eigener Leser) ---------------- */
function readOpt(s) {
  const m = /^([+-])([^|]*)(?:\|(.*))?$/.exec(s);
  if (!m) return null;
  const o = { right: m[1] === '+', text: m[2].trim(), keys: [], absent: [], detail: false };
  let spec = (m[3] || '').trim();
  if (spec.startsWith('?')) { o.elsewhere = true; o.keys = spec.slice(1).trim().split(/\s+/).filter(Boolean); return o; }
  if (spec.startsWith('~')) { o.detail = true; o.keys = spec.slice(1).trim().split(/\s+/).filter(Boolean); return o; }
  const i = spec.indexOf('!');
  if (i >= 0) { o.absent = spec.slice(i + 1).split(',').map((x) => x.trim()).filter(Boolean); spec = spec.slice(0, i); }
  o.keys = spec.trim().split(/\s+/).filter(Boolean);
  return o;
}

/* ---------------- Merkmals-Erkenner der Textsorten ---------------- */
const IMPERATIVE_START = ['falte', 'klappe', 'knulle', 'stopfe', 'schiebe', 'giesse', 'stelle', 'lege', 'streue', 'verruhre', 'lass', 'gib', 'schneide', 'gestalte', 'stanze', 'fadele', 'tropfe', 'fulle', 'nimm', 'wende'];
const STEP_WORDS = ['zuerst', 'danach', 'dann', 'anschliessend', 'zuletzt', 'zum schluss', 'zunachst', 'nun'];
const PRAET = ['war', 'waren', 'hatte', 'hatten', 'wurde', 'wurden', 'sah', 'kam', 'ging', 'stand', 'sass', 'rief', 'nahm', 'fand', 'lief', 'lag', 'sagte', 'fragte', 'dachte', 'holte', 'legte', 'stellte', 'machte', 'konnte', 'wollte', 'sollte', 'musste', 'blieb', 'fiel', 'hielt', 'zog', 'gab', 'trug', 'liess', 'sprang', 'stieg', 'lachte', 'hoerte', 'zitterte', 'brannte', 'seufzte', 'nickte', 'lauschte', 'staunte', 'freute', 'lieh', 'ertonte', 'wachte', 'raschelte', 'schaute', 'lernte', 'schneite', 'regnete', 'klingelte', 'sagten', 'brachten', 'bauten', 'wollten', 'glaubten', 'hiess', 'sassen', 'kannte', 'verschwand', 'erschien', 'erzaehlte', 'tat'];
const ERSCHEINUNG = ['gross', 'grosse', 'grossen', 'klein', 'kleine', 'kleinen', 'rund', 'runde', 'weich', 'weiches', 'weiss', 'weisse', 'schwarz', 'schwarze', 'grau', 'grune', 'gruner', 'grunen', 'rot', 'rote', 'blaue', 'braune', 'goldbraunes', 'knallrot', 'silberne', 'helle', 'dunkel', 'kraftiger', 'kraftig', 'lange', 'langen', 'hohen', 'freundlich', 'freundliche', 'freundlichen', 'gemutlich', 'gemutliche', 'glanzend', 'steinerner', 'spitzen', 'gepolsterte', 'schmalen', 'hochgewachsen', 'getigertem', 'volles', 'vollem', 'schmal'];
function detect(tx) {
  const units = flat(tx.abs);
  const lines = units.map((u) => tokens(u));
  const full = tokens(units.join(' '));
  const outsideQuotes = tokens(units.map((u) => u.replace(/„[^“]*“/g, ' ')).join(' '));
  const share = (words) => lines.filter((tk) => tk.some((w) => words.includes(w) || /^[a-z]{3,}[^aeiou ]te$/.test(w) && !/ste$/.test(w))).length / lines.length;
  const past = share(PRAET);
  const ich = (arr) => arr.filter((w) => ['ich', 'mein', 'meine', 'meinen', 'meinem', 'unser', 'unsere', 'unseren'].includes(w)).length;
  const imp = units.filter((u) => IMPERATIVE_START.includes(tokens(u)[0]) || STEP_WORDS.some((w) => hit(tokens(u), w))).length;
  const first = units[0] || '';
  const lastPara = tx.abs[tx.abs.length - 1].join(' ');
  const rhymes = (tx.reim || []).length;
  const out = {};
  out.gedicht = tx.abs.length >= 2 && units.every((u) => count(u) <= 9) && rhymes >= Math.floor(units.length / 2) - 1;
  out.brief = units.some((u) => /^(Liebe|Lieber|Hallo|Sehr geehrte)/.test(u) && u.endsWith(',')) && /(Gr(ü|u)ß|Tschüss|Bis bald|Deine|Dein |Ihre )/.test(lastPara);
  out.anleit = imp >= 3;
  out.erz = past >= 0.5 && ich(outsideQuotes) === 0 && !out.gedicht && !out.brief;
  out.beschr = ich(full) >= 1 && full.filter((w) => ERSCHEINUNG.includes(w)).length >= 3 && past < 0.35;
  out.sach = !/[„“]/.test(units.join('')) && ich(full) === 0 && !full.includes('du') && past < 0.35 && !out.gedicht && !out.anleit && !out.brief && !out.beschr;
  void first;
  return out;
}

/* ---------------- Reim ---------------- */
function sound(w) {
  let x = fold(w).replace(/[^a-z]/g, '');
  x = x.replace(/dt$/, 't').replace(/d$/, 't').replace(/b$/, 'p').replace(/g$/, 'k').replace(/ck/g, 'k').replace(/ph/g, 'f').replace(/ie/g, 'i').replace(/ai/g, 'ei').replace(/eu/g, 'au').replace(/v/g, 'f').replace(/tz/g, 'z').replace(/ss/g, 's').replace(/([b-df-hj-np-tv-z])\1/g, '$1');
  const m = /[aeiou]+[^aeiou]*$/.exec(x);
  return m ? m[0] : x;
}
const lastWord = (line) => (tokens(line).slice(-1)[0] || '');
const rhymeOK = (a, b) => lastWord(a) !== lastWord(b) && sound(lastWord(a)) === sound(lastWord(b)) && sound(lastWord(a)).length >= 2;

/* ---------------- Rechtschreibung ---------------- */
const FORBIDDEN = [
  [/\b(?:fuer|ueber|koennen|koennte|moechte|waehrend|Maedchen|Gruesse|schoen|naechste|Groesse|Uebung|Aerger|Aepfel|Oel|Fruehling|Muehle|Baeume|Voegel|haeufig|waere|haette|muessen|duerfen|Haende|Fuesse|gruen|Gruen)\b/i, 'ue/oe/ae statt Umlaut'],
  [/\b(?:daß|muß|mußte|Schluß|Kuß|naß|Fluß|Haß|Faß|Roß|Schloß|Nuß|Paß|Genuß|bißchen|Mißerfolg|Hexenschuß)\b/, 'alte Rechtschreibung'],
  [/\b(?:Strasse|Grusse|Gruss|Fuss|Fussball|Spass|Masse|Strasse|Weiss|Heiss|Gross|Grosse|ausser|draussen|schliesslich|Fliessend)\b/, 'ss statt ß'],
  [/\b(?:Spaß[a-z]*ss|Maßß)\b/, 'ß doppelt'],
  [/ {2}/, 'doppeltes Leerzeichen'], [/^ | $/, 'Leerzeichen am Rand'], [/ [,.;:!?]/, 'Leerzeichen vor Satzzeichen'], [/[,;:][A-Za-zÄÖÜäöü]/, 'Leerzeichen nach Satzzeichen fehlt'],
  [/"/, 'gerades Anführungszeichen'], [/'/, 'gerader Apostroph'], [/\.\.\./, 'drei Punkte statt …'], [/[“”]\w/, 'Anführungszeichen unten fehlt'],
  [/\bbischen\b|\bgrad\b/i, 'Schreibung'], [/\bnähmlich|\bwiederspiegel|\bstandart|\binteresannt|\bvieleicht|\bwehrend\b|\bnämlich\b.*\bnämlich\b/i, 'Schreibfehler'],
];
function spellOf(str, known, where, out) {
  FORBIDDEN.forEach(([re, why]) => { if (re.test(str)) out.push(`${where}: ${why}: „${str.length > 60 ? str.slice(0, 60) + '…' : str}“`); });
  const qm = (str.match(/„/g) || []).length - (str.match(/“/g) || []).length;
  if (qm) out.push(`${where}: Anführungszeichen nicht paarig: „${str.slice(0, 50)}“`);
  if (known) (str.replace(/ /g, ' ').match(/[A-Za-zÄÖÜäöüß]+/g) || []).forEach((w) => { if (!known.has(w)) out.push(`${where}: unbekanntes Wort „${w}“`); });
}

/* ---------------- Daten ---------------- */
const LIMITS = {
  minWords: [25, 25, 30, 40, 55, 70, 90, 100],
  maxWords: [60, 80, 100, 125, 150, 185, 215, 230],
};
const KINDS = ['info', 'beleg', 'schluss', 'wort', 'folge', 'titel', 'haupt'];
const LANG = { min: 250, max: 350, minuten: 4.5 }; // lange Texte (lang: true), nur Stufe 7 und 8
const URTEIL = { r: 'richtig', f: 'falsch', n: 'steht nicht im Text' };
const READ_WPM = 100; // langsamer Leser der 4. Klasse: 100 Wörter je Minute (üblich 120–150)

function checkData(LD, opts = {}) {
  const bad = [];
  const known = opts.known ? new Set(opts.known) : null;
  const ids = new Set();
  const sorten = Object.keys(LD.SORTEN || {});
  if (sorten.length !== 6) bad.push('Textsorten: sechs erwartet');
  const checkedFakt = new Set();
  LD.TEXTS.forEach((tx) => {
    const W = (m) => bad.push(`${tx.id}: ${m}`);
    if (ids.has(tx.id)) W('doppelte Kennung');
    ids.add(tx.id);
    if (!/^[a-z]+-[a-z]+$/.test(tx.id)) W('Kennung ' + tx.id);
    if (!sorten.includes(tx.sorte)) W('Sorte ' + tx.sorte);
    if (!(tx.ts >= 1 && tx.ts <= 8)) W('Textstufe ' + tx.ts);
    if (!Array.isArray(tx.abs) || !tx.abs.length || tx.abs.some((p) => !Array.isArray(p) || !p.length || p.some((u) => typeof u !== 'string' || !u.trim()))) { W('Absätze/Einheiten'); return; }
    if (!tx.titel || tx.titel.length < 3) W('Titel');
    const units = flat(tx.abs);
    const words = wordsOfText(tx.abs);
    const lo = tx.lang ? LANG.min : tx.sorte === 'gedicht' ? 25 : LIMITS.minWords[tx.ts - 1], hi = tx.lang ? LANG.max : LIMITS.maxWords[tx.ts - 1];
    if (tx.lang && (tx.ts < 7 || !tx.aus || tx.aus.length < 6)) W('langer Text: Stufe 7 oder 8 und mindestens sechs Aussagen');
    if (words < lo || words > hi) W(`Länge ${words} Wörter passt nicht zu Stufe ${tx.ts} (${lo}–${hi})`);
    if (words > 215 && !tx.lang) W('Text zu lang: ' + words);
    if (units.some((u) => count(u) > (tx.sorte === 'gedicht' ? 10 : 40))) W('Einheit zu lang');
    if (units.length !== new Set(units).size) W('doppelte Einheit');
    if (tx.q.length < 2) W('weniger als zwei Fragen');
    if (tx.q.length > 8) W('mehr als acht Fragen');
    if (tx.sorte === 'sach') {
      if (!/^F\d\d$/.test(tx.fakt || '')) W('Faktenblatt-Kennung fehlt'); else if (checkedFakt.has(tx.fakt)) W('Faktenblatt-Kennung doppelt'); else checkedFakt.add(tx.fakt);
    } else if (tx.fakt) W('Faktenblatt-Kennung nur bei Sachtexten');
    // Rechtschreibung
    units.concat([tx.titel]).forEach((u) => spellOf(u, known, tx.id, bad));
    // Zerlegung
    const utok = units.map(tokens);
    const ptok = tx.abs.map((p) => tokens(p.join(' ')));
    const all = tokens(units.join(' '));
    const allJoined = ' ' + all.join(' ') + ' ';
    const upara = [];
    tx.abs.forEach((p, pi) => p.forEach(() => upara.push(pi)));
    const find = (piece, where) => {
      const hits = [];
      units.forEach((u, i) => { if (u.indexOf(piece) >= 0) hits.push(i); });
      if (hits.length !== 1) { W(`${where}: Belegstück „${piece}“ trifft ${hits.length} Einheiten`); return -1; }
      return hits[0];
    };
    // Textsorte
    const det = detect(tx);
    // Gedicht: Reime
    if (tx.sorte === 'gedicht') {
      if (tx.abs.length < 2) W('Gedicht: weniger als zwei Strophen');
      if (!tx.reim || !tx.reim.length) W('Gedicht: keine Reimpaare angegeben');
      (tx.reim || []).forEach(([a, b]) => {
        if (!units[a - 1] || !units[b - 1]) { W(`Reim ${a}/${b}: Zeile fehlt`); return; }
        if (!rhymeOK(units[a - 1], units[b - 1])) W(`Reim ${a}/${b} reimt sich nicht: „${lastWord(units[a - 1])}“ – „${lastWord(units[b - 1])}“`);
        if (upara[a - 1] !== upara[b - 1]) W(`Reim ${a}/${b}: Zeilen in verschiedenen Strophen`);
      });
      const used = new Set(); (tx.reim || []).forEach((p) => p.forEach((n) => used.add(n)));
      if (used.size < units.length * 0.75) W('Gedicht: zu wenige gereimte Zeilen');
    } else if (tx.reim) W('Reim nur bei Gedichten');
    if (!det[tx.sorte] && opts.sorteUsed && opts.sorteUsed.has(tx.id)) W(`Merkmale der Sorte ${tx.sorte} nicht erkannt`);
    // Zwischenüberschriften
    if (tx.zw) {
      if (tx.zw.length !== tx.abs.length) W('Zwischenüberschriften: je Absatz eine');
      const heads = tx.zw.map((z) => z.split('|')[0]);
      if (new Set(heads).size !== heads.length) W('Zwischenüberschriften doppelt');
      tx.zw.forEach((z, pi) => {
        const [h, k] = z.split('|');
        const keys = (k || '').trim().split(/\s+/).filter(Boolean);
        if (!h || !keys.length) { W(`Zwischenüberschrift ${pi + 1} unvollständig`); return; }
        spellOf(h, known, tx.id + ' Zwischenüberschrift', bad);
        const own = keys.filter((kk) => hit(ptok[pi], kk)).length;
        if (own !== keys.length) W(`Zwischenüberschrift ${pi + 1}: Schlüssel „${k}“ nicht alle im Absatz`);
        ptok.forEach((pt, pj) => { if (pj !== pi && keys.filter((kk) => hit(pt, kk)).length >= own) W(`Zwischenüberschrift ${pi + 1}: Schlüssel kommen auch in Absatz ${pj + 1} vor (nicht eindeutig)`); });
      });
    }
    // Aussagen „richtig / falsch / steht nicht im Text“
    if (tx.aus) {
      if (new Set(tx.aus.map((a) => a[1])).size !== tx.aus.length) W('Aussage doppelt');
      const n = { r: 0, f: 0, n: 0 };
      tx.aus.forEach(([art, satz, beleg, spec], i) => {
        const A = (m) => W(`Aussage ${i} „${satz}“: ${m}`);
        if (!URTEIL[art]) { A('Art ' + art); return; }
        n[art]++;
        spellOf(satz, known, `${tx.id} Aussage ${i}`, bad);
        if (!/[.]$/.test(satz) || satz.length > 100) A('kein kurzer Aussagesatz');
        const e = find(beleg, `Aussage ${i}`);
        if (e < 0) return;
        const [ks, ab] = String(spec || '').split('!');
        const keys = ks.trim().split(/\s+/).filter(Boolean), absent = (ab || '').split(',').map((x) => x.trim()).filter(Boolean);
        if (art !== 'n' && !keys.length) A('ohne Schlüssel in der Belegstelle');
        if (art === 'n' && keys.length) A('„steht nicht im Text“ hat keine Schlüssel');
        if ((art === 'r') !== !absent.length) A('Prüfwörter (!…) nur und immer bei „falsch“ und „steht nicht im Text“');
        keys.forEach((kk) => { if (!hit(utok[e], kk)) A(`Schlüssel „${kk}“ steht nicht in der Belegstelle`); });
        absent.forEach((a) => { const at = tokens(a).join(' '); if (allJoined.indexOf(' ' + at) >= 0) A(`„${a}“ kommt im Text vor`); if ((' ' + tokens(satz).join(' ')).indexOf(' ' + at) < 0) A(`„${a}“ fehlt in der Aussage`); });
        if (units.some((u) => fold(u).includes(fold(satz).replace(/[.]$/, '')))) A('steht wörtlich im Text');
      });
      if (n.r !== n.f || n.f !== n.n) W('Aussagen: richtig, falsch und „steht nicht im Text“ gleich oft erwartet');
    }
    // Fragen
    const qs = new Set();
    tx.q.forEach((q, qi) => {
      const Q = (m) => bad.push(`${tx.id}#${qi} (${q.s}, Stufe ${q.l}): ${m}`);
      if (!KINDS.includes(q.s)) { Q('Art ' + q.s); return; }
      if (!(q.l >= 1 && q.l <= 8)) Q('Stufe');
      if (typeof q.f !== 'string' || q.f.length < 12 || q.f.length > 130 || !/[?.]$/.test(q.f)) Q('Fragetext');
      if (qs.has(q.f)) Q('Frage doppelt im Text'); qs.add(q.f);
      spellOf(q.f, known, `${tx.id}#${qi} Frage`, bad);
      const needB = q.s !== 'titel' && q.s !== 'haupt';
      if (needB && (!Array.isArray(q.b) || !q.b.length)) { Q('Belegstelle fehlt'); return; }
      const ev = (q.b || []).map((b) => find(b, `Frage ${qi}`));
      if (ev.some((e) => e < 0)) return;
      if (q.s === 'beleg') {
        if (typeof q.o !== 'string' || ev.length !== 1) { Q('beleg: genau eine Belegstelle und Schlüsselwörter'); return; }
        const keys = q.o.split(/\s+/).filter(Boolean);
        if (!keys.every((kk) => hit(utok[ev[0]], kk))) Q('beleg: Schlüssel nicht in der Belegstelle');
        utok.forEach((ut, i) => { if (i !== ev[0] && keys.every((kk) => hit(ut, kk))) Q(`beleg: auch Einheit ${i + 1} enthält alle Schlüssel`); });
        return;
      }
      if (q.s === 'folge') {
        if (!Array.isArray(q.o) || q.o.length < 3 || q.o.length > 5 || q.o.length !== ev.length) { Q('folge: 3–5 Schritte, je einer mit Belegstück'); return; }
        if (new Set(ev).size !== ev.length) Q('folge: zwei Schritte in derselben Einheit');
        if (new Set(q.o).size !== q.o.length) Q('folge: Schritte doppelt');
        const inc = ev.every((e, i) => !i || e > ev[i - 1]);
        if (!q.zeit && !inc) Q('folge: Belegstellen nicht in Textreihenfolge (zeit: true setzen, wenn die Handlung eine andere Reihenfolge hat)');
        if (q.zeit && inc) Q('folge: zeit gesetzt, aber Reihenfolge = Textreihenfolge');
        q.o.forEach((s) => spellOf(s, known, `${tx.id}#${qi} Schritt`, bad));
        return;
      }
      // Auswahl
      if (!Array.isArray(q.o) || q.o.length < 3 || q.o.length > 4) { Q('3 oder 4 Antworten'); return; }
      const opts2 = q.o.map(readOpt);
      if (opts2.some((o) => !o)) { Q('Antwort nicht lesbar'); return; }
      if (opts2.filter((o) => o.right).length !== 1) Q('nicht genau eine richtige Antwort');
      if (new Set(opts2.map((o) => fold(o.text))).size !== opts2.length) Q('Antworten doppelt');
      opts2.forEach((o) => spellOf(o.text, known, `${tx.id}#${qi} Antwort`, bad));
      const right = opts2.find((o) => o.right);
      const evTok = flat([ev.map((e) => utok[e])]).reduce((a, t) => a.concat(t), []);
      if (needB) {
        if (!right.keys.length) Q('richtige Antwort ohne Schlüssel');
        right.keys.forEach((kk) => { if (!hit(evTok, kk)) Q(`Schlüssel „${kk}“ der richtigen Antwort steht nicht in der Belegstelle`); });
      } else {
        // Überschrift, Hauptaussage: die Schlüssel stehen in mindestens der Hälfte der Absätze
        if (!right.keys.length) Q('richtige Antwort ohne Schlüssel');
        const nPar = ptok.filter((pt) => right.keys.some((kk) => hit(pt, kk))).length;
        if (nPar < Math.ceil(tx.abs.length / 2)) Q(`Titel/Hauptaussage: Schlüssel nur in ${nPar} von ${tx.abs.length} Absätzen`);
        if (tx.abs.length < 2) Q('Titel/Hauptaussage braucht mehrere Absätze');
      }
      opts2.filter((o) => !o.right).forEach((o) => {
        if (o.elsewhere) {
          if (!needB) Q('? nur bei Fragen mit Belegstelle');
          if (!o.keys.length) Q(`„${o.text}“: ? ohne Schlüssel`);
          o.keys.forEach((kk) => { if (hit(evTok, kk)) Q(`„${o.text}“: Schlüssel „${kk}“ steht in der Belegstelle`); if (!hit(all, kk)) Q(`„${o.text}“: Schlüssel „${kk}“ steht nirgends im Text (dann ! benutzen)`); });
          return;
        }
        if (o.detail) {
          if (needB) Q('~ nur bei Titel/Hauptaussage');
          const where = ptok.map((pt, pi) => (o.keys.some((kk) => hit(pt, kk)) ? pi : -1)).filter((x) => x >= 0);
          if (where.length !== 1) Q(`„${o.text}“: Einzelheit steht in ${where.length} Absätzen (genau 1 erwartet)`);
          return;
        }
        if (!o.absent.length) Q(`„${o.text}“: falsche Antwort ohne Prüfmerkmal (!…)`);
        o.absent.forEach((a) => {
          const at = tokens(a).join(' ');
          if (!at) return;
          if (allJoined.indexOf(' ' + at) >= 0) Q(`„${o.text}“: Wort „${a}“ kommt im Text vor`);
        });
        const ow = tokens(o.text).filter((w) => w.length >= 3 || /^\d+$/.test(w));
        if (o.absent.length && !o.absent.some((a) => tokens(a).some((aw) => ow.some((w) => (aw.length >= 3 || /^\d+$/.test(aw)) && (w.startsWith(aw) || aw.startsWith(w)) && !['die', 'der', 'das', 'ein', 'eine', 'einen', 'mit', 'und', 'von', 'sie', 'ihr', 'sich', 'dem', 'den'].includes(w))))) Q(`„${o.text}“: Prüfwörter haben kein Wort mit der Antwort gemeinsam`);
        o.keys.forEach((kk) => { if (needB && !hit(evTok, kk)) Q(`„${o.text}“: gemeinsamer Schlüssel „${kk}“ nicht in der Belegstelle`); });
      });
      if (q.s === 'wort') {
        if (!q.w || !ev.some((e) => units[e].indexOf(q.w) >= 0)) Q('wort: Wort steht nicht in der Belegstelle');
        if (q.w && fold(q.f).indexOf(fold(q.w.split(' ')[0]).slice(0, 6)) < 0) Q('wort: Wort fehlt in der Frage');
      }
    });
  });
  // Faktenblatt
  const nfact = LD.TEXTS.filter((t) => t.sorte === 'sach').length;
  if (nfact < 12) bad.push(`nur ${nfact} Sachtexte`);
  return bad;
}

/* ---------------- Einzelne Aufgabe ---------------- */
function checkTask(t, LD) {
  const bad = [];
  const src = LD.TEXTS.concat(LD.EXP || []).find((x) => x.id === t.p.t);
  if (!src) return ['Text fehlt ' + t.p.t];
  const where = `${t.p.t}#${t.p.q}`;
  const units = flat(src.abs);
  if (JSON.stringify(t.tx.abs) !== JSON.stringify(src.abs)) bad.push(where + ': Text der Aufgabe ≠ Daten');
  const evTexts = (t.ev || []).map((i) => units[i]);
  if (t.ui === 'pick') {
    if (!t.opts.includes(t.a)) bad.push(where + ': Antwort nicht unter den Optionen');
    if (/^\d+$/.test(String(t.p.q))) {
      const q = src.q[Number(t.p.q)];
      const o = q.o.map(readOpt);
      const right = o.filter((x) => x.right)[0];
      if (right.text !== t.a) bad.push(`${where}: Antwort „${t.a}“ ≠ Rohdaten „${right.text}“`);
      if (JSON.stringify(t.opts.slice().sort()) !== JSON.stringify(o.map((x) => x.text).sort())) bad.push(where + ': Optionen ≠ Rohdaten');
      if (t.q !== q.f) bad.push(where + ': Frage ≠ Rohdaten');
      // Schlüsselwort-Probe an der fertigen Aufgabe: richtige Antwort gedeckt, jede falsche nicht
      const evTok = tokens(evTexts.join(' '));
      if (q.s !== 'titel' && q.s !== 'haupt') right.keys.forEach((kk) => { if (!hit(evTok, kk)) bad.push(`${where}: Schlüssel „${kk}“ nicht in der Belegstelle`); });
      const allTok = ' ' + tokens(units.join(' ')).join(' ') + ' ';
      o.filter((x) => !x.right).forEach((x) => x.absent.forEach((a) => { if (allTok.indexOf(' ' + tokens(a).join(' ')) >= 0 && tokens(a).join(' ')) bad.push(`${where}: „${x.text}“ enthält „${a}“, das im Text steht`); }));
    } else if (/^a\d+$/.test(t.p.q)) {
      const [art, satz, beleg] = src.aus[Number(t.p.q.slice(1))];
      const e = units.findIndex((u) => u.indexOf(beleg) >= 0);
      if (t.a !== URTEIL[art]) bad.push(`${where}: Urteil „${t.a}“ ≠ Rohdaten`);
      if (t.opts.join('|') !== 'richtig|falsch|steht nicht im Text') bad.push(where + ': Antworten der Aussage');
      if (!t.ask || t.ask.aussage !== satz) bad.push(where + ': Aussage ≠ Rohdaten');
      if (JSON.stringify(t.ev) !== JSON.stringify(art === 'n' ? [] : [e])) bad.push(where + ': Belegstelle der Aussage');
      if (t.evp.length !== 1 || !src.abs[t.evp[0]].some((u) => u.indexOf(beleg) >= 0)) bad.push(where + ': Der Tipp muss auch bei „steht nicht im Text“ einen Absatz nennen (sonst verrät er die Antwort)');
    } else if (/^z\d+$/.test(t.p.q)) {
      const pi = Number(t.p.q.slice(1));
      const own = src.zw[pi].split('|')[0];
      if (t.a !== own) bad.push(where + ': Zwischenüberschrift ≠ Rohdaten');
      if (t.opts.length < 3) bad.push(where + ': zu wenige Überschriften');
      t.opts.filter((x) => x !== own).forEach((x) => {
        const sib = src.zw.findIndex((z) => z.split('|')[0] === x);
        if (sib < 0) { // fremde Überschrift: ihre Schlüssel dürfen im Text nicht vorkommen
          let keys = [], von = '';
          LD.TEXTS.forEach((o) => (o.zw || []).forEach((z) => { if (z.split('|')[0] === x) { keys = z.split('|')[1].trim().split(/\s+/); von = o.id; } }));
          if (!LD.THEMA[src.id] || LD.THEMA[von] !== LD.THEMA[src.id]) bad.push(`${where}: fremde Überschrift „${x}“ aus einem Text zu einem anderen Thema (${von})`);
          const tt = tokens(units.join(' '));
          if (!keys.length || keys.some((kk) => hit(tt, kk))) bad.push(`${where}: fremde Überschrift „${x}“ passt vielleicht zum Text`);
        }
      });
      if (t.focus !== pi) bad.push(where + ': Absatz');
    } else if (t.p.q === 'sn' || t.p.q === 'sm') {
      const det = detect(src);
      const S = LD.SORTEN;
      if (!det[src.sorte]) bad.push(`${where}: Merkmale der Sorte ${src.sorte} nicht erkannt`);
      const key = t.p.q === 'sn' ? 'name' : 'merk';
      if (t.a !== S[src.sorte][key]) bad.push(where + ': Antwort');
      t.opts.filter((x) => x !== t.a).forEach((x) => {
        const s = Object.keys(S).find((k) => S[k][key] === x);
        if (!s) { bad.push(`${where}: Option „${x}“ ist keine Textsorte`); return; }
        if (det[s]) bad.push(`${where}: Merkmal der Sorte ${s} trifft auch zu`);
        if (src.sorte === 'anleit' && (s === 'sach' || s === 'beschr')) bad.push(`${where}: Anleitung neben ${s} (Merkmale sind nicht trennscharf)`);
                if ((s === 'sach' && src.sorte === 'beschr') || (s === 'beschr' && src.sorte === 'sach')) bad.push(`${where}: Sachtext und Beschreibung zusammen`);
        if ((s === 'erz' && (src.sorte === 'gedicht' || src.sorte === 'brief')) || (src.sorte === 'erz' && false)) bad.push(`${where}: ${s} neben ${src.sorte}`);
      });
    }
  } else if (t.ui === 'satz') {
    if (/^b\d+$/.test(t.p.q)) {
      const q = src.q[Number(t.p.q.slice(1))];
      const ev = q.b.map((b) => units.findIndex((u) => u.indexOf(b) >= 0));
      if (JSON.stringify(ev) !== JSON.stringify(t.a)) bad.push(where + ': Belegstelle ≠ Rohdaten');
      const right = q.o.map(readOpt).find((o) => o.right);
      const sup = units.map((u, i) => (right.keys.every((kk) => hit(tokens(u), kk)) ? i : -1)).filter((i) => i >= 0);
      if (sup.length !== 1 || sup[0] !== t.a[0]) bad.push(`${where}: ${sup.length} Einheiten stützen die Antwort`);
    } else {
      const q = src.q[Number(t.p.q)];
      const ev = units.findIndex((u) => u.indexOf(q.b[0]) >= 0);
      if (JSON.stringify([ev]) !== JSON.stringify(t.a)) bad.push(where + ': Belegstelle ≠ Rohdaten');
    }
  } else if (t.ui === 'order') {
    const q = src.q[Number(t.p.q)];
    if (JSON.stringify(q.o) !== JSON.stringify(t.a)) bad.push(where + ': Reihenfolge ≠ Rohdaten');
    if (JSON.stringify(t.opts.slice().sort()) !== JSON.stringify(q.o.slice().sort())) bad.push(where + ': Schritte ≠ Rohdaten');
    if (JSON.stringify(t.opts) === JSON.stringify(t.a)) bad.push(where + ': Schritte schon geordnet');
  }
  // Lesezeit
  const readWords = count(units.join(' ')) + count(t.q) + (t.opts || []).reduce((a, o) => a + count(o), 0) + (t.ask ? count(t.ask.aussage || t.ask.frage + ' ' + t.ask.antwort) : 0);
  const mins = readWords / READ_WPM;
  if (mins >= (src.lang ? LANG.minuten : 2.5)) bad.push(`${where}: Lesezeit ${mins.toFixed(1)} min`);
  return bad;
}

/* ---------------- Gleichmäßigkeit ---------------- */
function balance(tasks) {
  const bad = [];
  const pk = tasks.filter((t) => t.ui === 'pick' && t.opts);
  const by = {};
  pk.forEach((t) => { (by[t.skill] = by[t.skill] || []).push(t); });
  const all = Object.assign({ '*': pk }, by);
  Object.keys(all).forEach((sk) => {
    const list = all[sk];
    if (list.length < 40) return;
    // Stellen: je Stelle 1/n ± 8 Prozentpunkte
    [3, 4].forEach((n) => {
      const L = list.filter((t) => t.opts.length === n);
      if (L.length < 40) return;
      for (let p = 0; p < n; p++) {
        const share = L.filter((t) => t.opts.indexOf(t.a) === p).length / L.length;
        if (Math.abs(share - 1 / n) > 0.08) bad.push(`${sk}: richtige Antwort steht bei ${n} Antworten zu ${(share * 100).toFixed(0)} % an Stelle ${p + 1}`);
      }
    });
    // „die längste Antwort stimmt“
    const L4 = list.filter((t) => t.opts.length >= 3);
    const isLongest = (t) => t.opts.every((o) => o === t.a || o.length < t.a.length);
    const isShortest = (t) => t.opts.every((o) => o === t.a || o.length > t.a.length);
    const sl = L4.filter(isLongest).length / L4.length, ss = L4.filter(isShortest).length / L4.length;
    const base = L4.reduce((a, t) => a + 1 / t.opts.length, 0) / L4.length;
    if (sl > base + 0.12) bad.push(`${sk}: die richtige Antwort ist in ${(sl * 100).toFixed(0)} % die längste (Zufall ${(base * 100).toFixed(0)} %)`);
    if (ss < base - 0.15 && sk === '*') bad.push(`${sk}: die richtige Antwort ist nur in ${(ss * 100).toFixed(0)} % die kürzeste (Zufall ${(base * 100).toFixed(0)} %)`);
    // Rang der richtigen Antwort nach Länge (0 = längste): keine Rangstelle über 45 %, bei vier Antworten keine unter 5 % (gilt nicht für Textsorten: feste Namen)
    if (sk !== 'lssorte' && sk !== '*') {
      const L4n = L4.filter((t) => t.opts.length === 4);
      if (L4n.length >= 30) {
        const rk = (t) => t.opts.filter((o) => o.length > t.a.length).length + t.opts.filter((o) => o !== t.a && o.length === t.a.length).length / 2;
        for (let r = 0; r < 4; r++) {
          const share = L4n.filter((t) => Math.min(3, Math.round(rk(t) + 0.01)) === r).length / L4n.length;
          if (share > 0.45) bad.push(`${sk}: die richtige Antwort ist bei vier Antworten in ${(share * 100).toFixed(0)} % die ${r + 1}.-längste (höchstens 45 %)`);
          if (share < 0.05) bad.push(`${sk}: die richtige Antwort ist bei vier Antworten nur in ${(share * 100).toFixed(0)} % die ${r + 1}.-längste (mindestens 5 %)`);
        }
      }
    }
    // Länge und Richtigkeit: mittlere Länge der richtigen minus mittlere Länge der falschen Antworten
    const dl = L4.reduce((a, t) => a + t.a.length - t.opts.filter((o) => o !== t.a).reduce((x, o) => x + o.length, 0) / (t.opts.length - 1), 0) / L4.length;
    const mean = L4.reduce((a, t) => a + t.a.length, 0) / L4.length;
    if (dl > 0.22 * mean) bad.push(`${sk}: richtige Antworten im Mittel ${dl.toFixed(1)} Zeichen länger als die falschen (${(100 * dl / mean).toFixed(0)} %)`);
  });
  return bad;
}

const spearman = (xs, ys) => {
  const rank = (a) => a.map((v) => a.filter((w) => w < v).length + (a.filter((w) => w === v).length + 1) / 2);
  const rx = rank(xs), ry = rank(ys), n = xs.length;
  const mx = rx.reduce((a, b) => a + b, 0) / n, my = ry.reduce((a, b) => a + b, 0) / n;
  let sxy = 0, sxx = 0, syy = 0;
  for (let i = 0; i < n; i++) { sxy += (rx[i] - mx) * (ry[i] - my); sxx += (rx[i] - mx) ** 2; syy += (ry[i] - my) ** 2; }
  return sxx && syy ? sxy / Math.sqrt(sxx * syy) : 0;
};

/** Wortliste (geprüfte Schreibweisen) laden; fehlt die Datei, wird die Rechtschreibliste übersprungen */
function loadKnown() {
  try { return JSON.parse(fs.readFileSync(path.join(__dirname, 'lese-woerter.json'), 'utf8')); } catch (e) { return null; }
}
module.exports = { checkData, checkTask, balance, spearman, lixOf, fold, tokens, hit, detect, readOpt, loadKnown, wordsOfText, count, flat, sound, rhymeOK, READ_WPM };
