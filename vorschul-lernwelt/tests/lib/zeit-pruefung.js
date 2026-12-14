/* Unabhängige Prüfung der Aufgaben der „Zeitreise der Verben“ (js/games/klasse4/zeit-tasks.js).
   Diese Datei benutzt weder die Verbtabelle noch den Satzbauer der Aufgabendatei. Sie hat:
     – einen eigenen Regelkonjugator (tests/lib/verben-regeln.js, dazu die Wiktionary-Hilfsverben aus tests/lib/verben-online.json),
     – eine eigene Liste der trennbaren und untrennbaren Verben,
     – einen eigenen Satzanalysator: erkennt Zeitwort-Angabe, Subjekt, Person und Zeitform eines fertigen Satzes allein aus den Wörtern.
   Für jede Aufgabe wird JEDE mögliche Antwort (bei Satzklammern jedes Paar) in den Satz eingesetzt und analysiert.
   Eine Aufgabe ist nur in Ordnung, wenn genau eine Antwort einen gültigen Satz der gefragten Zeit ergibt und diese die gespeicherte ist.
   check(t) → Liste der Fehler (leer = in Ordnung). */
const fs = require('fs');
const path = require('path');
const R = require('./verben-regeln');

const ONLINE = JSON.parse(fs.readFileSync(path.join(__dirname, 'verben-online.json'), 'utf8')).verben;

/* ---------- eigene Listen (von Hand getippt, nicht aus der Verbtabelle) ---------- */
const SEPARABLE = ['einsteigen', 'aussteigen', 'aufstehen', 'anrufen', 'mitkommen', 'ankommen', 'zurückkommen', 'einkaufen', 'aufräumen', 'abholen', 'mitnehmen',
  'zumachen', 'aufmachen', 'anziehen', 'aufwachen', 'einschlafen', 'losfahren', 'abfahren', 'anfangen', 'aufhören', 'zuhören', 'mitspielen', 'fernsehen',
  'aufpassen', 'einschalten', 'vorlesen', 'wegwerfen', 'mitbringen', 'aufschreiben', 'abschreiben', 'nachdenken', 'hinfallen', 'weggehen', 'vorbereiten'];
const SEIN_WEAK = ['wandern', 'reisen', 'klettern'];
const SEIN_SEP = ['einsteigen', 'aussteigen', 'aufstehen', 'mitkommen', 'ankommen', 'zurückkommen', 'aufwachen', 'einschlafen', 'losfahren', 'abfahren', 'hinfallen', 'weggehen'];
const PREFIXES = ['ab', 'an', 'auf', 'aus', 'ein', 'fern', 'hin', 'los', 'mit', 'nach', 'vor', 'weg', 'zu', 'zurück'];
const UNTRENN_KIND = { besuchen: 'u', erzählen: 'u', erklären: 'u', bezahlen: 'u', erleben: 'u', entdecken: 'u', beginnen: 'u', verlieren: 'u', vergessen: 'u', verstehen: 'u', bekommen: 'u' };

function sepInfo(inf) {
  if (!SEPARABLE.includes(inf)) return null; // auch „antworten“ (sieht nach „an-“ aus) ist nicht trennbar
  const pre = PREFIXES.slice().sort((x, y) => y.length - x.length).find((q) => inf.startsWith(q));
  return { pre, base: inf.slice(pre.length) };
}
const isIeren = (inf) => /ieren$/.test(inf);

/* ---------- Formen ---------- */
const cache = new Map();
function forms(inf) {
  if (cache.has(inf)) return cache.get(inf);
  const sep = sepInfo(inf);
  let kind = '';
  if (UNTRENN_KIND[inf]) kind = 'u';
  else if (isIeren(inf)) kind = 'i';
  let c;
  if (sep) {
    const baseKind = /^(be|ver|er|ent|zer)/.test(sep.base) ? 'u' : '';
    c = R.conj(inf, { pre: sep.pre, kind: baseKind });
  } else c = R.conj(inf, { kind });
  const code = sep ? (SEIN_SEP.includes(inf) ? 's' : 'h') : (c.aux || (SEIN_WEAK.includes(inf) ? 's' : 'h'));
  let aux = { h: ['haben'], s: ['sein'], b: ['haben', 'sein'] }[code];
  /* bekommen: „ist bekommen“ gibt es nur im Sinn von „zuträglich sein“ (Das Essen ist mir gut bekommen) – im Sinn von „erhalten“ nur „hat“ */
  const on = !sep && inf !== 'bekommen' && ONLINE[inf];
  if (on && on.aux) {
    aux = Array.from(new Set(aux.concat(on.aux.filter((x) => x === 'haben' || x === 'sein'))));
  }
  const r = { inf, pre: sep ? sep.pre : '', pr: c.pr, pt: c.pt, pii: c.pii, aux, auxCode: code };
  cache.set(inf, r);
  return r;
}
const SEIN = R.conj('sein');
const HABEN = R.conj('haben');
const WERDEN = R.conj('werden');

/* ---------- Satzbausteine für die Analyse (eigene Listen) ---------- */
const ADVS = [
  ['Im nächsten Jahr', 'fut'], ['Nächste Woche', 'fut'], ['Morgen', 'fut'], ['Bald', 'fut'],
  ['Vor drei Tagen', 'past'], ['Letzte Woche', 'past'], ['Gestern', 'past'], ['Vorhin', 'past'],
  ['Im Moment', 'pres'], ['Gerade', 'pres'], ['Jetzt', 'pres'], ['Heute', 'pres'],
];
const SUBJ = [
  ['unsere Lehrerin', 3], ['meine Freunde', 6], ['Tom und Mia', 6], ['die Kinder', 6], ['der Hund', 3], ['die Hunde', 6], ['die Katzen', 6], ['die Katze', 3],
  ['der Vogel', 3], ['die Vögel', 6], ['die Sonne', 3], ['der Zug', 3], ['die Züge', 6], ['die Blumen', 6], ['die Blume', 3], ['das Boot', 3], ['die Boote', 6],
  ['die Glocken', 6], ['die Glocke', 3], ['Mama', 3], ['Opa', 3], ['Mia', 3], ['Tom', 3], ['Lena', 3], ['Paul', 3], ['Bello', 3], ['Max', 3],
  ['ich', 1], ['du', 2], ['er', 3], ['es', 3], ['wir', 4], ['ihr', 5],
];
const DIRECTION = /(^| )(nach|zu|zum|zur|in den|in die|in das|ins|über|durch|auf den|auf die|auf das|auf einen|an den|an die|ans)( |$)/;

function findAdv(text) {
  for (const [a, k] of ADVS) if (text === a || text.startsWith(a + ' ')) return { adv: a, kind: k, rest: text.slice(a.length).trim() };
  return null;
}
function findSubj(text) {
  const low = text.toLowerCase();
  for (const [s, p] of SUBJ) {
    const sl = s.toLowerCase();
    if (low === sl || low.startsWith(sl + ' ')) return { s, p, rest: text.slice(s.length).trim() };
  }
  return null;
}

/** Zerlegt einen Satz (ohne Satzzeichen am Ende): { adv, advKind, subj, person, fin, mid, end } oder { err } */
function parse(sentence) {
  let text = sentence.trim().replace(/[.!?]$/, '');
  if (/undefined|null|NaN|＿/.test(text)) return { err: 'Lücke nicht gefüllt' };
  const a = findAdv(text);
  let adv = null, advKind = null;
  if (a) { adv = a.adv; advKind = a.kind; text = a.rest; }
  let fin, subj, rest;
  if (adv) {
    const sp = text.indexOf(' ');
    if (sp < 0) return { err: 'Satz zu kurz' };
    fin = text.slice(0, sp);
    subj = findSubj(text.slice(sp + 1));
    if (!subj) return { err: 'Subjekt nicht erkannt: ' + text };
    rest = subj.rest;
  } else {
    subj = findSubj(text);
    if (!subj) return { err: 'Subjekt nicht erkannt: ' + text };
    const r = subj.rest;
    const sp = r.indexOf(' ');
    fin = sp < 0 ? r : r.slice(0, sp);
    rest = sp < 0 ? '' : r.slice(sp + 1).trim();
  }
  const tokens = rest ? rest.split(' ') : [];
  const end = tokens.length ? tokens[tokens.length - 1] : '';
  return { adv, advKind, subj: subj.s, person: subj.p, fin, mid: tokens.slice(0, -1).join(' '), rest, end, tokens };
}

/** Welche Zeitformen kann der Satz für das Verb `inf` sein? → { tenses: [...], parse, problems: [...] } */
function analyze(sentence, inf) {
  const P = parse(sentence);
  if (P.err) return { tenses: [], problems: [P.err], parse: P };
  const f = forms(inf);
  const p = P.person - 1;
  const tenses = [];
  const problems = [];
  // Zeitwort und Handlung müssen zusammenpassen („Vorhin“ = vor ein paar Stunden; „Jetzt“ nie mit „den ganzen Tag“) – eigene Regeln, unabhängig von den Satzrahmen des Spiels
  const longThing = /(den ganzen Tag|die ganze Nacht|bis acht Uhr|nach (Spanien|Italien|Berlin)|ans Meer|zum Gipfel|über die Berge|im dritten Stock|in einer kleinen Stadt)/.test(P.rest || '') || ['wohnen', 'reisen', 'regnen', 'scheinen', 'wachsen'].includes(inf) || (inf === 'haben' && /einen Hund/.test(P.rest || '')) || (inf === 'werden' && /groß/.test(P.rest || ''));
  if (P.adv === 'Vorhin' && longThing) problems.push('„Vorhin“ passt nicht zu einer langen Handlung: ' + sentence);
  if (['Jetzt', 'Gerade', 'Im Moment'].includes(P.adv) && /(den ganzen Tag|die ganze Nacht|bis acht Uhr)/.test(P.rest || '')) problems.push('Gegenwarts-Zeitwort passt nicht zu einer Dauer: ' + sentence);
  const lastIsParticiple = P.end === f.pii || P.end === f.inf;
  // Gegenwart
  if (f.pr[p] !== null && P.fin === f.pr[p]) {
    if (f.pre ? P.end === f.pre : !lastIsParticiple) tenses.push('pres');
  }
  // Mitvergangenheit
  if (f.pt[p] !== null && P.fin === f.pt[p]) {
    if (f.pre ? P.end === f.pre : !lastIsParticiple) tenses.push('praet');
  }
  // Perfekt: Hilfsverb passend zum Verb (bei zwei Möglichkeiten entscheidet die Richtungsangabe)
  if (P.end === f.pii) {
    let auxList = f.aux;
    if (f.aux.length > 1) {
      if (f.auxCode === 'b') auxList = []; // regional verschieden: nie abgefragt
      else if (DIRECTION.test(' ' + P.rest + ' ')) auxList = ['sein'];
      else { auxList = []; problems.push('Hilfsverb nicht eindeutig (kein Richtungswort): ' + inf); }
    }
    const okAux = auxList.some((x) => P.fin === (x === 'sein' ? SEIN : HABEN).pr[p]);
    if (okAux) tenses.push('perf');
  }
  // Zukunft
  if (P.end === f.inf && P.fin === WERDEN.pr[p]) tenses.push('fut');
  // Zeitwort am Satzanfang muss zur Zeitform passen
  if (P.adv && tenses.length === 1) {
    const t = tenses[0];
    const ok = (P.advKind === 'pres' && t === 'pres') || (P.advKind === 'past' && (t === 'praet' || t === 'perf')) || (P.advKind === 'fut' && t === 'fut');
    if (!ok) problems.push(`Zeitangabe „${P.adv}“ passt nicht zu ${t}`);
  }
  const t0 = tenses[0];
  const core = (t0 === 'perf' || t0 === 'fut' || f.pre) ? P.mid : P.rest;
  return { tenses, problems, parse: P, core: `${P.subj}|${core}` };
}

/** Ist `sentence` ein gültiger Satz für Verb `inf` in der Zeit `tense`? */
function valid(sentence, inf, tense) {
  const r = analyze(sentence, inf);
  return r.tenses.length === 1 && r.tenses[0] === tense && !r.problems.length;
}

const TENSE_BY_ASK = { prat: 'praet', pii: 'perf', futinf: 'fut', pers: 'pres', vokal: 'pres', aux: 'perf', fut: 'fut' };

function fill(seg, vals) {
  return seg.map((x) => (x.gap !== undefined ? vals[x.gap] : x.s)).join(' ');
}

/** Prüft eine Aufgabe; Rückgabe: Liste der Fehler */
function check(t) {
  const bad = [];
  const err = (m) => bad.push(`${t.skill}${t.lv} ${t.k}: ${m}`);
  try {
    if (new Set(t.opts).size !== t.opts.length) err('Auswahl doppelt');
    switch (t.ui) {
      case 'plaque': return checkZeit(t, err), bad;
      case 'slots': return checkSlots(t, err), bad;
      default: return checkPick(t, err), bad;
    }
  } catch (e) {
    err('Prüfer abgestürzt: ' + e.message);
    return bad;
  }
}

function checkZeit(t, err) {
  const sentence = t.seg[0].s;
  const r = analyze(sentence, t.verb);
  if (r.problems.length) err(r.problems.join('; '));
  if (r.tenses.length !== 1) return err(`Zeitform nicht eindeutig (${r.tenses.join(',') || 'keine'}): ${sentence}`);
  if (r.tenses[0] !== t.a) err(`Antwort ${t.a}, Satz ist ${r.tenses[0]}: ${sentence}`);
  if (!t.opts.includes(t.a)) err('Antwort nicht in der Auswahl');
  if (t.opts.some((o) => !['pres', 'praet', 'perf', 'fut'].includes(o))) err('unbekannte Zeitform in der Auswahl');
  // Subjekt/Verb-Übereinstimmung ist durch die Analyse geprüft (Form muss zur Person passen)
}

function targetTense(t) {
  if (t.k === 'konj') return t.tense;
  if (t.k === 'klam') return t.tense;
  if (t.k === 'reise') return t.tense;
  return TENSE_BY_ASK[t.k];
}

function checkPick(t, err) {
  if (t.skill === 'stamm') return checkStamm(t, err);
  const f = (t.verb && !['wahl'].includes(t.k)) ? forms(t.verb) : null;
  switch (t.k) {
    case 'pers': case 'vokal': case 'prat': case 'pii': case 'futinf': case 'aux': case 'fut': case 'konj': case 'reise': {
      const tense = targetTense(t);
      if (!tense) return err('Zielzeit unbekannt');
      const hits = t.opts.filter((o) => valid(fill(t.seg, [o]), t.verb, tense));
      // Hilfsverben (sein, haben, werden als Hauptverb) laufen über dieselbe Analyse
      if (hits.length !== 1) err(`${hits.length} gültige Antworten (${hits.join(', ')}) in „${fill(t.seg, ['＿'])}“`);
      else if (hits[0] !== t.a) err(`gültig ist „${hits[0]}“, gespeichert „${t.a}“`);
      const full = fill(t.seg, [t.a]);
      const r = analyze(full, t.verb);
      if (r.problems.length) err(r.problems.join('; '));
      if (t.full && t.full.replace(/[.]$/, '') !== full) err(`full „${t.full}“ ≠ Satz „${full}“`);
      if (t.k === 'reise') checkReise(t, err, r, tense);
      // Frage nach Vokalwechsel: das Verb muss wirklich einen Vokalwechsel in der er-Form haben
      if (t.k === 'vokal' && f) {
        const stem = (s) => s.replace(/(est|st|et|t|en|e)$/, '');
        if (stem(f.pr[2]).replace(/ß|ss/g, 's') === stem(t.verb).replace(/ß|ss/g, 's')) err('Vokalwechsel-Frage ohne Vokalwechsel: ' + t.verb);
      }
      break;
    }
    case 'vaux': {
      if (f.auxCode === 'b' || f.aux.length !== 1) return err('Hilfsverb des Verbs nicht eindeutig: ' + t.verb);
      const want = f.aux[0];
      if (t.a !== want) err(`Hilfsverb ${want}, gespeichert ${t.a}`);
      if (t.opts.slice().sort().join() !== 'haben,sein') err('Auswahl muss haben/sein sein');
      break;
    }
    case 'pii2': break;
    default: break;
  }
  switch (t.k) {
    case 'prat': case 'pii': case 'inf': case 'reihe': break;
    default: break;
  }
  if (t.skill === 'trenn' && t.k === 'ptz') {
    const hits = t.opts.filter((o) => o === f.pii);
    if (hits.length !== 1 || t.a !== f.pii) err(`Partizip II: erwartet ${f.pii}, gespeichert ${t.a}`);
    if (!f.pre && !isIeren(t.verb) && !UNTRENN_KIND[t.verb]) err('ptz-Aufgabe zu einem Verb ohne Besonderheit: ' + t.verb);
  }
  if (t.k === 'wahl') {
    const sep = t.opts.filter((o) => SEPARABLE.includes(o));
    if (sep.length !== 1) err(`trennbare Verben in der Auswahl: ${sep.join(', ') || 'keins'}`);
    else if (sep[0] !== t.a) err(`trennbar ist ${sep[0]}, gespeichert ${t.a}`);
    t.opts.filter((o) => !SEPARABLE.includes(o)).forEach((o) => {
      if (PREFIXES.some((p) => o.startsWith(p) && !['antworten'].includes(o))) err('Ablenker sieht trennbar aus: ' + o);
      if (!/^[a-zäöüß]+en$|^[a-zäöüß]+ern$|^[a-zäöüß]+eln$/.test(o)) err('Ablenker ist kein Verb: ' + o);
    });
  }
}

function checkStamm(t, err) {
  const f = forms(t.verb);
  const pt3 = f.pt[2];
  switch (t.k) {
    case 'prat': {
      const hits = t.opts.filter((o) => o === pt3);
      if (hits.length !== 1 || t.a !== pt3) err(`Präteritum erwartet ${pt3}, gespeichert ${t.a}`);
      if (t.full !== `${t.verb} – ${pt3} – ${f.pii}`) err('Stammformen-Zeile: ' + t.full);
      break;
    }
    case 'pii': {
      const hits = t.opts.filter((o) => o === f.pii);
      if (hits.length !== 1 || t.a !== f.pii) err(`Partizip II erwartet ${f.pii}, gespeichert ${t.a}`);
      if (t.full !== `${t.verb} – ${pt3} – ${f.pii}`) err('Stammformen-Zeile: ' + t.full);
      break;
    }
    case 'reihe': {
      const hits = t.opts.filter((o) => o === `${pt3} – ${f.pii}`);
      if (hits.length !== 1 || t.a !== `${pt3} – ${f.pii}`) err(`Reihe erwartet „${pt3} – ${f.pii}“, gespeichert „${t.a}“`);
      break;
    }
    case 'inf': {
      const word = (t.form || '').split(' ').pop();
      const matches = t.opts.filter((o) => {
        const g = forms(o);
        return g.pr.includes(word) || g.pt.includes(word) || g.pii === word || g.inf === word;
      });
      if (matches.length !== 1) err(`„${t.form}“ passt zu ${matches.length} Grundformen (${matches.join(', ')})`);
      else if (matches[0] !== t.a) err(`Grundform ${matches[0]}, gespeichert ${t.a}`);
      // Person und Form stimmen
      const pron = (t.form || '').split(' ')[0];
      const idx = { ich: 0, du: 1, er: 2, sie: 5, wir: 3, ihr: 4 }[pron];
      if (idx !== undefined) {
        const ok = [f.pr[idx], f.pt[idx]].includes(word) || (pron === 'sie' && [f.pr[5], f.pt[5]].includes(word)) || (pron === 'er' && [f.pr[2], f.pt[2]].includes(word));
        if (!ok) err(`Form „${t.form}“ gehört nicht zu ${t.verb}`);
      } else if (word !== f.pii) err(`Form „${t.form}“ ist kein Partizip II von ${t.verb}`);
      // Grundform selbst darf nicht als Aufgabe erscheinen (wir gehen)
      if (word === t.verb) err('Form = Grundform: ' + t.form);
      break;
    }
    default: break;
  }
}

function checkSlots(t, err) {
  const verb = t.verb;
  const tense = targetTense(t);
  const pairs = [];
  t.opts.forEach((x, i) => t.opts.forEach((y, j) => {
    if (i !== j && valid(fill(t.seg, [x, y]), verb, tense)) pairs.push([x, y]);
  }));
  if (pairs.length !== 1) err(`${pairs.length} gültige Paare (${pairs.map((p) => p.join('+')).join(' | ')}) in „${fill(t.seg, ['＿', '＿'])}“`);
  else if (pairs[0][0] !== t.a[0] || pairs[0][1] !== t.a[1]) err(`gültig ist ${pairs[0].join(' + ')}, gespeichert ${t.a.join(' + ')}`);
  const full = fill(t.seg, t.a);
  const r = analyze(full, verb);
  if (r.problems.length) err(r.problems.join('; '));
  if (t.full && t.full.replace(/[.]$/, '') !== full) err(`full „${t.full}“ ≠ Satz „${full}“`);
  if (t.k === 'reise') checkReise(t, err, r, tense);
  if (t.k === 'klam' && !forms(verb).pre) err('Satzklammer mit untrennbarem Verb: ' + verb);
}

/** Reise: Ausgangssatz hat die behauptete Zeit und denselben Inhalt (ohne Zeitangabe, Verbform und Schlussteil) wie der Zielsatz */
function checkReise(t, err, r, tense) {
  const verb = t.verb;
  const a = analyze(t.src, verb);
  if (a.problems.length) err('Ausgangssatz: ' + a.problems.join('; '));
  if (a.tenses.length !== 1 || a.tenses[0] !== t.srcTense) err(`Ausgangssatz ist ${a.tenses.join(',')}, behauptet ${t.srcTense}`);
  if (a.tenses[0] === tense) err('Ausgangszeit = Zielzeit');
  if (a.core !== r.core) err(`Kern verändert: „${a.core}“ ≠ „${r.core}“`);
  // Umformen ändert die Zeitform, nicht die Bedeutung: zwischen Mitvergangenheit und Perfekt bleibt das Zeitwort gleich
  const adv0 = a.parse && a.parse.adv, adv1 = r.parse && r.parse.adv;
  if (['praet', 'perf'].includes(t.srcTense) && ['praet', 'perf'].includes(tense) && adv0 !== adv1) err(`Zeitwort wechselt beim Umformen: „${adv0}“ → „${adv1}“`);
  if (!t.q.includes({ praet: 'Mitvergangenheit', perf: 'Perfekt', pres: 'Präsens', fut: 'Zukunft' }[tense])) err('Frage nennt die Zielzeit nicht: ' + t.q);
}

module.exports = { check, analyze, parse, valid, forms, SEPARABLE, ADVS, SUBJ };
