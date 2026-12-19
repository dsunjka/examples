/* ==========================================================================
   Unabhängige Prüfregeln für die Wortlisten der Lese-Treppe
   (docs/LESEN-LERNEN-KONZEPT.md: 4.3 Graphem-Folge, 4.4 Stufen, 4.10 Kriterien, 6.5 Tests, 7 AP1).

   Dieses Modul kennt weder die Daten (js/data/lesen-daten.js) noch deren Erzeuger. Es setzt die Regeln aus dem Konzept
   selbständig um: eigene Zerlegung deutscher Wörter in Grapheme (sch, ch, ei, au, eu, ie, ck, ng, qu, Doppelmitlaute,
   Dehnungs-h …), eigene Silbenzerlegung einfacher Wörter, eigene Betonungsregel, eigene Klangschrift zum Erkennen
   gleich klingender Antworten, eigene Sperrliste. Eine Zerlegung, die die Daten mitbringen, wird nur VERGLICHEN.

   Aufbau
     analyse(wort)                 → { tokens, silben, ... }   Grapheme und Silben (Tokens mit Art und Einführungsstufe)
     pruefeWort(wort, stufe, opt)  → { bad:[], warn:[] }        Pflicht- und Sollregeln 4.10 für ein Wort / eine Silbe
     klang(text)                   → Klangschrift (gleich klingend = gleiche Zeichenfolge, Vokallänge bleibt unberücksichtigt)
     verwechselbar(a, b)           → true, wenn sich zwei Antworten nur in d/t, b/p oder g/k unterscheiden
     ablenker(item, pool, n)       → n Ablenker oder null (Regel 8)
     pruefeListe(items, extras)    → { bad:[], warn:[], stat:{} }  alle Regeln über eine ganze Liste (Mindestmengen, Ablenker …)
   Ein „Item“ (normalisiert, siehe tests/lint-lesetreppe.js): { id, art, stufe, text, bild?, name?, echt?, zerlegung?, say?, ton?, t? }
     art: 'laut' | 'silbe' | 'quatschsilbe' | 'wort' | 'quatschwort' | 'blitz' | 'satz' | 'bild1b'
   ========================================================================== */
'use strict';

/* ------------------------------------------------------------------ Stufen und Graphem-Sätze (4.3, 4.4) */
const STUFEN = ['1', '2', '3', '4a', '4b', '5a', '5b', '6', '7a', '7b', '8a', '8b', '9', '10'];
const idx = (s) => STUFEN.indexOf(String(s));

/** Ab welcher Stufe ein Graphem „eingeführt“ ist (kleine Buchstaben, Reihenfolge G1 bis G9). */
const EINFUEHRUNG = {
  m: '1', a: '1', l: '1', o: '1', // G1
  s: '3', i: '3', e: '3', u: '3', // G2
  n: '4a', // G3
  r: '5a', f: '5a', w: '5a', // G4
  t: '7a', h: '7a', p: '7a', k: '7a', // G6
  d: '7b', g: '7b', b: '7b', // G7
  ei: '8a', au: '8a', sch: '8a', ie: '8a', ch: '8a', eu: '8a', // G8
};
/**
 * G9 (Ausbau, „nach und nach“) ist eine eigene, geschlossene Menge nach 4.3: z j ä ö ü ß v pf, st/sp am Anfang,
 * Doppelmitlaute (ck und tz zählen bewusst dazu, siehe 4.10 Nr. 2) und die Endungen -er/-en/-el.
 * Alles andere, was das Konzept „vor ihrer Einführung“ verbietet, ist NIE eingeführt (Dehnungs-h, Doppel-Selbstlaute, ng, nk, qu,
 * x, y, c, ph, th, ai/ay/ey/oi/oy): solche Wörter sind in jeder Stufe ein Fehler, bis die Eltern oder das Konzept sie ausdrücklich freigeben.
 */
const G9 = '9';
const NIE = '99';
const G9_EINZEL = new Set(['z', 'j', 'ä', 'ö', 'ü', 'ß', 'v']);
/** Index der Einführungsstufe eines Graphems; „nie eingeführt“ liegt hinter jeder Stufe */
const abIdx = (ab) => (ab === NIE ? 999 : idx(ab));
const SCHWA_AB = '5b'; // G5: leises e am Wortende

/* ------------------------------------------------------------------ Zerlegung in Grapheme */
const VOKALE = 'aeiouäöü';
const TEAMS_V = ['ei', 'au', 'eu', 'äu', 'ie'];
/** Selbstlaut-Paare, die nicht eingeführt werden (Mais, Mayo, Hey, Moin): zählen als EIN Graphem, damit kein Hiatus „Ma-is“ entsteht */
const SONDER_V = ['ai', 'ay', 'ey', 'oi', 'oy'];
const TEAMS_K = ['sch', 'ch', 'ck', 'tz', 'ng', 'nk', 'qu', 'pf', 'ph', 'th'];
const TEAMS_K_G9 = new Set(['ck', 'tz', 'pf']);

/**
 * Zerlegt ein Wort (nur Buchstaben) in Grapheme.
 * Token: { g, v (Selbstlaut?), art: 'einzel'|'team'|'doppel'|'dehnung'|'sonder', ab (Einführungsstufe), pos }
 */
function tokenize(wort) {
  const w = String(wort).toLowerCase();
  const out = [];
  let i = 0;
  const vorher = () => out[out.length - 1];
  while (i < w.length) {
    const c = w[i];
    if (!/[a-zäöüß]/.test(c)) { out.push({ g: c, v: false, art: 'fremd', ab: '99', pos: i }); i++; continue; }
    const drei = w.slice(i, i + 3), zwei = w.slice(i, i + 2);
    if (drei === 'sch') { out.push({ g: 'sch', v: false, art: 'team', ab: EINFUEHRUNG.sch, pos: i }); i += 3; continue; }
    if (TEAMS_V.includes(zwei)) { out.push({ g: zwei, v: true, art: 'team', ab: EINFUEHRUNG[zwei] || G9, pos: i }); i += 2; continue; }
    if (SONDER_V.includes(zwei)) { out.push({ g: zwei, v: true, art: 'sonder', ab: NIE, pos: i }); i += 2; continue; }
    if (zwei === 'ch') { out.push({ g: 'ch', v: false, art: 'team', ab: EINFUEHRUNG.ch, pos: i }); i += 2; continue; }
    if (TEAMS_K.includes(zwei)) { out.push({ g: zwei, v: false, art: 'sonder', ab: TEAMS_K_G9.has(zwei) ? G9 : NIE, pos: i }); i += 2; continue; }
    if (zwei.length === 2 && zwei[0] === zwei[1]) { // Doppelbuchstabe: Doppelmitlaut erst G9, Doppel-Selbstlaut nie
      const v = VOKALE.includes(c);
      out.push({ g: zwei, v, art: 'doppel', ab: v ? NIE : G9, pos: i }); i += 2; continue;
    }
    if (c === 'h' && out.length && vorher().v) { out.push({ g: 'h', v: false, art: 'dehnung', ab: NIE, pos: i }); i++; continue; }
    const v = VOKALE.includes(c);
    const ab = EINFUEHRUNG[c] || (G9_EINZEL.has(c) ? G9 : NIE);
    out.push({ g: c, v, art: EINFUEHRUNG[c] ? 'einzel' : 'sonder', ab, pos: i });
    i++;
  }
  return out;
}

/** Doppelte und Sonder-Mitlaute für die Silbenzerlegung in einzelne Laute auflösen (nn → n|n, ck → k|k, tz → t|z). */
function laute(tok) {
  if (tok.art === 'doppel' && !tok.v) return [{ ...tok, g: tok.g[0], teil: 1 }, { ...tok, g: tok.g[1], teil: 2 }];
  if (tok.g === 'ck') return [{ ...tok, g: 'k', teil: 1 }, { ...tok, g: 'k', teil: 2 }];
  if (tok.g === 'tz') return [{ ...tok, g: 't', teil: 1 }, { ...tok, g: 'z', teil: 2 }];
  return [tok];
}

const STOPP_VOR_FLIESS = new Set(['b', 'p', 't', 'd', 'k', 'g', 'f']);
const FLIESS = new Set(['l', 'r']);

/**
 * Silbenzerlegung einfacher Wörter: jeder Selbstlaut-Token ist ein Kern; ein Mitlaut zwischen zwei Kernen gehört zur
 * folgenden Silbe, bei mehreren Mitlauten bleibt der erste Teil in der vorigen Silbe, außer Stopp+l/r (bl, br, tr …) bleibt zusammen.
 * Dehnungs-h hängt am Ende der vorigen Silbe. → null, wenn kein Selbstlaut vorkommt.
 */
function silben(tokens) {
  const kerne = [];
  tokens.forEach((t, i) => { if (t.v) kerne.push(i); });
  if (!kerne.length) return null;
  const sil = kerne.map((k) => ({ onset: [], kern: tokens[k], coda: [], dehn: [], k }));
  // Anfang
  tokens.slice(0, kerne[0]).forEach((t) => laute(t).forEach((l) => sil[0].onset.push(l)));
  // Zwischenräume
  for (let s = 0; s < kerne.length - 1; s++) {
    const zwischen = tokens.slice(kerne[s] + 1, kerne[s + 1]);
    const dehn = zwischen.filter((t) => t.art === 'dehnung');
    sil[s].dehn.push(...dehn);
    let l = [];
    zwischen.filter((t) => t.art !== 'dehnung').forEach((t) => l.push(...laute(t)));
    let onset = [];
    if (l.length >= 2 && STOPP_VOR_FLIESS.has(l[l.length - 2].g) && FLIESS.has(l[l.length - 1].g) && l[l.length - 2].art !== 'doppel') onset = l.splice(l.length - 2, 2);
    else if (l.length >= 1) onset = l.splice(l.length - 1, 1);
    sil[s].coda.push(...l);
    sil[s + 1].onset.push(...onset);
  }
  // Ende
  const rest = tokens.slice(kerne[kerne.length - 1] + 1);
  const last = sil[sil.length - 1];
  rest.forEach((t) => { if (t.art === 'dehnung') last.dehn.push(t); else last.coda.push(...laute(t)); });
  sil.forEach((s) => { s.muster = 'K'.repeat(s.onset.length) + 'V' + 'K'.repeat(s.coda.length); s.text = ''; });
  return sil;
}

/** Wörter, deren Betonung nicht auf der ersten Silbe liegt (nur Wörter, die für Kinder in Frage kommen). Zahl = betonte Silbe (1-basiert). */
const BETONUNG = {
  salami: 3, kamel: 2, pilot: 2, banane: 2, tomate: 2, melone: 2, telefon: 3, limonade: 3, lagune: 2,
  giraffe: 2, gitarre: 2, mimose: 2, ananas: 1, papagei: 3, marone: 2, kamera: 1, besen: 1, polizei: 3, tomaten: 2, bananen: 2,
  melonen: 2, kakao: 2, tapete: 2, tunnel: 1, rakete: 2, raketen: 2, motor: 1, kanone: 2, matrose: 2, kolibri: 2, kanu: 1,
  salat: 2, pirat: 2, zitrone: 2, roboter: 2, krokodil: 3, mikrofon: 3, delfin: 2, limone: 2, sirene: 2, hotel: 2, paket: 2,
  ramon: 2, rene: 2, marius: 2,
};
const UNBETONT_VORSILBEN = ['be', 'ge'];

function betonteSilbe(wort, sil) {
  const w = wort.toLowerCase();
  if (BETONUNG[w]) return BETONUNG[w];
  if (sil.length >= 2 && sil[0].coda.length === 0 && sil[0].onset.length === 1 && sil[0].kern.g === 'e' && UNBETONT_VORSILBEN.includes(w.slice(0, 2))) return 2;
  return 1;
}

/** Fremdwörter mit abweichender Aussprache (4.10 Nr. 2) und Wörter mit Besonderheiten, die sich nicht aus Graphemen ergeben */
const FREMD = new Set(['baby', 'pizza', 'computer', 'handy', 'clown', 'team', 'jeans', 'cafe', 'café', 'chef', 'chor', 'chips', 'tablet', 'pony', 'party', 'hobby', 'museum',
  'puzzle', 'chip', 'video', 'vase', // v klingt wie w, Puzzle klingt wie „Pasl“, Chip englisch
  'rene', 'gina', 'sam', 'ramon']); // Namen mit abweichender Aussprache (René, Dschina, Sämm, Ramón)

/* ------------------------------------------------------------------ Analyse */
function analyse(wort) {
  const tokens = tokenize(wort);
  const sil = silben(tokens);
  const r = { wort, tokens, silben: sil, betont: sil ? betonteSilbe(wort, sil) : 0 };
  r.grapheme = tokens.map((t) => t.g);
  r.buchstaben = String(wort).replace(/[^A-Za-zÄÖÜäöüß]/g, '').length;
  return r;
}

/* ------------------------------------------------------------------ Klang */
const KLANG = { sch: 'S', ch: 'x', ei: '1', ai: '1', ay: '1', ey: '1', au: '2', eu: '3', oi: '3', oy: '3', 'äu': '3', ie: 'i', qu: 'kv', v: 'f', w: 'v', z: 'ts', ß: 's', ck: 'k', tz: 'ts', ph: 'f', th: 't', ng: 'N', nk: 'Nk', c: 'k', x: 'ks', 'ä': 'e', 'ö': 'o', 'ü': 'u', y: 'i', j: 'j', pf: 'pf' };
function klang(text) {
  const out = [];
  String(text).toLowerCase().split(/[^a-zäöüß]+/).filter(Boolean).forEach((w) => {
    const tok = tokenize(w);
    const sil = silben(tok);
    const imCoda = (t) => !!sil && sil.some((x) => x.coda.some((l) => l.pos === t.pos));
    let r = '';
    tok.forEach((t) => {
      if (t.art === 'dehnung') return;
      let k = t.art === 'doppel' ? (KLANG[t.g[0]] || t.g[0]) : KLANG[t.g] !== undefined ? KLANG[t.g] : t.g;
      if (imCoda(t)) k = { b: 'p', d: 't', g: 'k' }[k] || k; // Auslautverhärtung
      r += k;
    });
    out.push(r);
  });
  return out.join(' ');
}

const PAARE = [['d', 't'], ['b', 'p'], ['g', 'k']];
/**
 * Zwei Hör-Antworten unterscheiden sich NUR in d/t, b/p oder g/k (gleich viele Grapheme, genau eine Stelle anders). Dialekt (4.6, 4.4 Stufe 7).
 * Auch Antworten, die nach Klangschrift gleich sind, gelten als verwechselbar.
 */
function verwechselbar(a, b) {
  const x = tokenize(a).map((t) => t.g), y = tokenize(b).map((t) => t.g);
  if (x.join('') === y.join('')) return true;
  if (x.length !== y.length) return false;
  const diff = [];
  for (let i = 0; i < x.length; i++) if (x[i] !== y[i]) diff.push(i);
  if (diff.length !== 1) return false;
  const [p, q] = [x[diff[0]], y[diff[0]]];
  return PAARE.some(([u, v]) => (p === u && q === v) || (p === v && q === u));
}
/** Zwei Antworten klingen gleich (nach Klangschrift) */
const gleichKlingend = (a, b) => klang(a) === klang(b);
/** Zwei Antworten unterscheiden sich nur in m/n an genau einer Stelle (Sollregel: nicht in den Stufen 3 bis 5) */
function nurMN(a, b) {
  const x = tokenize(a).map((t) => t.g), y = tokenize(b).map((t) => t.g);
  if (x.length !== y.length) return false;
  const d = [];
  for (let i = 0; i < x.length; i++) if (x[i] !== y[i]) d.push(i);
  return d.length === 1 && ((x[d[0]] === 'm' && y[d[0]] === 'n') || (x[d[0]] === 'n' && y[d[0]] === 'm'));
}

/**
 * Echte Wörter, die wie kurze Quatschwörter klingen (Klangschrift ohne Vokallänge und ohne Doppelmitlaut). Ergänzung zu lese-woerter.json,
 * das kaum Wörter mit Doppelmitlauten oder Dehnungs-h enthält: lam ~ Lamm, krum ~ krumm, dril ~ Drill, mul ~ Mull, sol ~ Sohle.
 */
const ECHT_ZUSATZ = ('lamm lahm kamm damm stamm klamm schlamm nahm sahn mahl mehl wahl wal fehl fiel viel kiel stiel spiel ' +
  'krumm brumm dumm stumm summ grimm schlimm trimm still drill grill brill krill will pille ' +
  'mull null voll troll roll rolle toll moll groll soll sohle mole sole wolle welle quelle zelle stelle helle ' +
  'ball fall gall hall knall wall mall stall schall krall all fell hell bell ' +
  'sack pack dick tick rock bock lock sock kick ' +
  'tipp topp kipp hopp stopp mopp rapp lapp ' +
  'riss biss kuss fuss muss pass fass nass kess mess bass ' +
  'bann dann wann kann rann sann mann wenn denn kenn renn brenn kinn sinn wen ' +
  'bett fett nett brett kette watt matt satt mitt ritt schritt tritt gott pott butt ' +
  'lahn kahn bahn mahn wahn ' +
  'mus muss ruß ruf los moos föhn sohn lohn ton ' +
  'maß lass was las ' +
  'rum nummer nimm').split(/\s+/).filter(Boolean);

/* ------------------------------------------------------------------ Sperrliste (Schimpf- und Körperwörter, Markennamen) */
const SPERR = ['muschi', 'fick', 'ficken', 'nutte', 'kack', 'kotz', 'rotz', 'pupu', 'lulu', 'busen', 'schlampe', 'hitler', 'bumsen',
  'kot', 'kaka', 'pipi', 'popo', 'po', 'pups', 'furz', 'arsch', 'hure', 'sau', 'mist', 'dumm', 'doof', 'blöd', 'pimmel', 'nippel', 'titte', 'penis', 'scheide',
  'sex', 'nazi', 'hass', 'tod', 'tot', 'mord', 'sterben', 'blut', 'wut', 'spast', 'idiot', 'trottel', 'depp', 'fotze', 'wichser', 'scheisse', 'scheiße', 'kacke', 'pisse', 'pinkel',
  'nutella', 'lego', 'haribo', 'coca', 'cola', 'fanta', 'sprite', 'nivea', 'adidas', 'nike', 'aldi', 'lidl', 'milka', 'duplo', 'barbie', 'pepsi', 'google', 'apple', 'ikea', 'puma', 'bmw', 'audi', 'opel', 'mama-mia-x'].filter((x) => x !== 'mama-mia-x');
const SPERR_KLANG = new Set(SPERR.map((w) => klang(w)));
const sperrwort = (w) => SPERR.includes(String(w).toLowerCase()) || SPERR_KLANG.has(klang(w));
/**
 * Klingt ein Wort NAHE an einem Sperrwort? Eine einzige Stelle der Klangschrift ist nach m/n, d/t, b/p oder g/k vertauscht
 * (Dialekt, Verwechslungspaar des Konzepts: nuschi ~ Muschi, gola ~ Cola). Liefert das Sperrwort oder null.
 */
const NAH_PAARE = { m: 'n', n: 'm', d: 't', t: 'd', b: 'p', p: 'b', g: 'k', k: 'g' };
function sperrNah(w, liste = SPERR) {
  const k = klang(w);
  const sk = new Map(liste.map((x) => [klang(x), x]));
  if (sk.has(k)) return sk.get(k);
  for (let i = 0; i < k.length; i++) {
    const t = NAH_PAARE[k[i]];
    if (!t) continue;
    const v = k.slice(0, i) + t + k.slice(i + 1);
    if (sk.has(v)) return sk.get(v);
  }
  return null;
}

/* ------------------------------------------------------------------ Silbenstruktur je Stufe (4.10 Nr. 3) */
/**
 * Erlaubte Silbenmuster je Stufe für ein Wort. Die Muster zählen Mitlaut-Grapheme (sch, ch zählen einfach).
 * Wörter an Podesten: 5a/5b: KV (am Wortanfang auch V), 6 und folgende: zusätzlich VK, KVK. 8b: bis zu zwei Mitlaute vor und nach dem Kern.
 */
function maxMitlaute(stufe) {
  const i = idx(stufe);
  if (i >= idx('9')) return 3;
  if (i >= idx('8b')) return 2;
  return 1;
}
const TEAM_ALLEIN = ['ei', 'au', 'eu']; // ein Team-Selbstlaut kann allein ein Wort sein (Ei)
function silbeErlaubt(muster, pos, n, stufe, kern) {
  const i = idx(stufe);
  const mm = maxMitlaute(stufe);
  const [on, co] = [muster.indexOf('V'), muster.length - muster.indexOf('V') - 1];
  if (on > mm || co > mm) return false;
  // Hiatus: eine Silbe ohne Anlaut mitten oder am Ende des Wortes (Le-a, Ma-ri-us, Ma-is) erst ab Stufe 9, auch mit Endlaut (VK)
  if (on === 0 && pos > 0 && i < idx('9')) return false;
  if (i <= idx('4a')) return muster === 'KV';
  if (i === idx('4b')) return muster === 'KV' || muster === 'VK';
  if (muster === 'KV') return true;
  if (muster === 'V') {
    if (n === 1 && TEAM_ALLEIN.includes(kern) && i >= idx('8a')) return true; // „Ei“
    return (pos === 0 && i >= idx('5a') && n >= 2) || i >= idx('9'); // Wörter wie „Lea“ erst in Stufe 9/10
  }
  if (i <= idx('5b')) return false; // V-KV und KV-KV(-KV) sind die einzigen Formen
  if (co >= 1 && on <= 1 && i >= idx('6')) return true; // VK, KVK
  if (on === 0 && co === 0) return pos === 0;
  return on >= 1 && co >= 0 && i >= idx('8b'); // Häufungen erst ab 8b
}
function maxBuchstaben(stufe, a) {
  const i = idx(stufe);
  if (i <= idx('4b')) return a.silben && a.silben.length === 1 ? 3 : 3;
  if (i <= idx('5b')) {
    const dreiKV = a.silben && a.silben.length === 3 && a.silben.every((s, k) => s.muster === 'KV' || (k === 0 && s.muster === 'V'));
    return dreiKV ? 8 : 6;
  }
  if (i <= idx('7b')) return 7;
  if (i <= idx('8b')) return 8;
  return 12;
}

/* ------------------------------------------------------------------ Prüfung eines Wortes oder einer Silbe */
/**
 * opt.art: 'silbe' | 'quatschsilbe' | 'wort' | 'quatschwort' | 'blitz' | 'satzwort'
 * opt.stress: betonte Silbe (1-basiert), überschreibt die eigene Regel (nur für Tests)
 * Blitzwörter sind von der Lauttreue ausgenommen (Ganzwort-Lesen, Stufe 9).
 */
function pruefeWort(wort, stufe, opt = {}) {
  const bad = [], warn = [];
  const art = opt.art || 'wort';
  const S = String(stufe);
  const i = idx(S);
  if (i < 0) return { bad: ['unbekannte Stufe ' + S], warn, analyse: null };
  const a = analyse(wort);
  if (!wort || !/^[A-Za-zÄÖÜäöüß]+$/.test(wort)) { bad.push(`„${wort}“: enthält andere Zeichen als Buchstaben`); return { bad, warn, analyse: a }; }
  if (art === 'blitz') return { bad, warn, analyse: a };
  const w = String(wort).toLowerCase();
  const sagt = (m) => bad.push(`„${wort}“ (${S}): ${m}`);
  const iEff = art === 'satzwort' ? Math.max(i, idx('9')) : i;
  const eff = STUFEN[iEff];

  if (FREMD.has(w)) sagt('Fremdwort mit abweichender Aussprache');
  // Nr. 1: eingeführte Grapheme
  const gemeldet = new Set();
  a.tokens.forEach((t) => {
    if (t.art === 'fremd') { sagt(`Zeichen „${t.g}“`); return; }
    if (abIdx(t.ab) > iEff && !gemeldet.has(t.g + t.art)) {
      gemeldet.add(t.g + t.art);
      const wasIst = t.art === 'doppel' ? (t.v ? 'Doppel-Selbstlaut' : 'Doppelmitlaut') : t.art === 'dehnung' ? 'Dehnungs-h' : t.art === 'sonder' ? 'Sonderschreibung' : 'Graphem';
      sagt(t.ab === NIE ? `${wasIst} „${t.g}“ ist nicht eingeführt (nur nach ausdrücklicher Freigabe)` : `${wasIst} „${t.g}“ erst ab Stufe ${t.ab}`);
    }
  });
  // st/sp am Wortanfang (klingen wie scht, schp)
  if (a.tokens.length >= 2 && a.tokens[0].g === 's' && ['t', 'p'].includes(a.tokens[1].g) && iEff < idx('9')) sagt('st/sp am Wortanfang klingt wie „scht“/„schp“ (erst Stufe 9)');
  if (!a.silben) { sagt('kein Selbstlaut: nicht aussprechbar'); return { bad, warn, analyse: a }; }
  const sil = a.silben;
  const n = sil.length;
  // Silbenstruktur (Nr. 3)
  sil.forEach((s, k) => { if (!silbeErlaubt(s.muster, k, n, eff, s.kern.g)) sagt(`Silbenmuster ${s.muster} (Silbe ${k + 1}) passt nicht zur Stufe`); });
  if (art === 'silbe' || art === 'quatschsilbe') { if (n !== 1) sagt('Silbe besteht aus mehr als einer Silbe'); }
  else if (i >= idx('5a') && i <= idx('5b') && n < 2) sagt('Stufe 5: Wörter mit mindestens zwei Silben');
  if (art !== 'silbe' && art !== 'quatschsilbe' && n > 3 && iEff <= idx('8b')) warn.push(`„${wort}“ (${S}): mehr als drei Silben`);
  if (i === idx('8b') && (art === 'wort' || art === 'quatschwort') && !sil.some((s) => s.onset.length > 1 || s.coda.length > 1)) warn.push(`„${wort}“ (8b): keine Häufung von Mitlauten (gehört nicht zu 8b)`);
  // Länge (Nr. 4)
  const mx = maxBuchstaben(eff, a);
  if (a.buchstaben > mx) sagt(`${a.buchstaben} Buchstaben, höchstens ${mx}`);
  // unbetontes e
  const bet = opt.stress || a.betont;
  sil.forEach((s, k) => {
    const betont = k + 1 === bet || n === 1;
    if (s.kern.g === 'e' && !betont) {
      const schlussE = k === n - 1 && s.coda.length === 0 && s.onset.length <= 1 && n >= 2;
      const endung = k === n - 1 && s.coda.length === 1 && ['l', 'n', 'r', 'm'].includes(s.coda[0].g);
      if (schlussE) { if (iEff < idx(SCHWA_AB)) sagt(`leises e am Wortende erst ab Stufe ${SCHWA_AB}`); }
      else if (endung) { if (iEff < idx('9')) sagt(`Endung -e${s.coda[0].g} (unbetontes e) erst Stufe 9`); }
      else if (iEff < idx('9')) sagt(k === 0 ? 'unbetontes e in der ersten Silbe' : 'unbetontes e mitten im Wort');
    }
  });
  // r nur am Silbenanfang
  sil.forEach((s, k) => {
    if (s.coda.some((l) => l.g === 'r')) {
      const erEnde = k === n - 1 && s.kern.g === 'e' && s.coda.length === 1 && k + 1 !== bet;
      if (!(erEnde && iEff >= idx('9'))) sagt('r nach Selbstlaut in derselben Silbe (klingt nicht wie r)');
    }
  });
  // b/d/g nur am Silbenanfang, Endung -ig
  sil.forEach((s) => {
    s.coda.forEach((l) => { if (['b', 'd', 'g'].includes(l.g)) sagt(`„${l.g}“ am Silbenende klingt wie ${{ b: 'p', d: 't', g: 'k' }[l.g]}`); });
  });
  if (/ig$/.test(w)) sagt('Endung -ig');
  // Sperrliste
  if (art !== 'silbe' && sperrwort(w)) sagt('steht auf der Sperrliste oder klingt wie ein Sperrwort');
  else if (sperrwort(w)) warn.push(`„${wort}“ (${S}): klingt wie ein Sperrwort (Silbe, im Konzept selbst vorgesehen)`);
  if (art === 'quatschwort' || art === 'quatschsilbe') {
    // Quatsch darf auch nicht NAHE an einem Sperrwort liegen (m/n, d/t, b/p, g/k vertauscht) und keine Silbe haben, die eins ist
    const nah = sperrNah(w);
    if (nah && !sperrwort(w)) sagt(`klingt fast wie das Sperrwort „${nah}“ (nur m/n, d/t, b/p oder g/k vertauscht)`);
    if (art === 'quatschwort') sil.forEach((s) => {
      const t = [...s.onset, s.kern, ...s.dehn, ...s.coda].map((x) => x.g).join('');
      if (sperrwort(t)) sagt(`die Silbe „${t}“ steht auf der Sperrliste`);
    });
  }
  return { bad, warn, analyse: a };
}

/* ------------------------------------------------------------------ Ablenker (Regel 8) */
const familie = (it) => (it.art === 'silbe' || it.art === 'quatschsilbe' ? 'silbe' : 'wort');
const zahlAblenker = (stufe) => (idx(stufe) >= idx('6') ? 3 : 2);

function vertraeglich(a, b) {
  const x = a.text, y = b.text;
  if (x.toLowerCase() === y.toLowerCase()) return false;
  if (klang(x) === klang(y)) return false;
  if (verwechselbar(x, y)) return false;
  if (a.bild && b.bild && a.bild === b.bild) return false; // zwei Antworten mit demselben Bild (Mama/Frau) wären nicht eindeutig
  return true;
}
function kerne(text) {
  const t = tokenize(text);
  const sil = silben(t);
  if (!sil || sil.length !== 1) return null;
  return { k: sil[0].onset.map((x) => x.g).join(''), v: sil[0].kern.g, c: sil[0].coda.map((x) => x.g).join(''), muster: sil[0].muster };
}
/**
 * Findet n paarweise verträgliche Ablenker für ein Prüf-Item. Für Silben (Stufe 3/4a/4b) werden die Arten aus 4.4 verlangt:
 * Silbe mit anderem Selbstlaut, Silbe mit anderem Mitlaut, in 4b zusätzlich die gedrehte Silbe.
 * Rückgabe: Liste der Ablenker-Items oder null.
 */
function ablenker(item, pool, n) {
  const me = idx(item.stufe);
  const kand = pool.filter((p) => p !== item && p.id !== item.id && familie(p) === familie(item) && idx(p.stufe) <= me && vertraeglich(item, p));
  if (familie(item) === 'wort' && item.art === 'wort' && item.bild) { /* Wort-Bild: die Ablenker brauchen ein Bild */ }
  const pflicht = [];
  if (familie(item) === 'silbe') {
    const k = kerne(item.text);
    if (k) {
      const info = kand.map((p) => ({ p, k: kerne(p.text) })).filter((x) => x.k);
      if (k.muster === 'KV') {
        const anderV = info.find((x) => x.k.muster === 'KV' && x.k.k === k.k && x.k.v !== k.v);
        const anderK = info.find((x) => x.k.muster === 'KV' && x.k.v === k.v && x.k.k !== k.k);
        if (!anderV) return null;
        if (!anderK) return null;
        pflicht.push(anderV.p, anderK.p);
      } else if (k.muster === 'VK') {
        const gedreht = info.find((x) => x.k.muster === 'KV' && x.k.k === k.c && x.k.v === k.v);
        const anders = info.find((x) => x.k.muster === 'VK' && x.k.v !== k.v);
        if (!gedreht || !anders) return null;
        pflicht.push(gedreht.p, anders.p);
      }
    }
  }
  const wahl = [];
  for (const p of pflicht) if (wahl.every((q) => vertraeglich(p, q))) wahl.push(p);
  if (wahl.length < pflicht.length) return null;
  const rest = kand.filter((p) => !wahl.includes(p));
  const such = (liste, start) => {
    if (wahl.length >= n) return true;
    for (let k = start; k < liste.length; k++) {
      const p = liste[k];
      if (wahl.every((q) => vertraeglich(p, q))) {
        wahl.push(p);
        if (such(liste, k + 1)) return true;
        wahl.pop();
      }
    }
    return false;
  };
  return such(rest, 0) ? wahl.slice(0, Math.max(n, pflicht.length)) : null;
}

/* ------------------------------------------------------------------ Regeln über ganze Listen */
const KV_ALLE = []; ['m', 'l', 's', 'n'].forEach((k) => ['a', 'o', 'i', 'e', 'u'].forEach((v) => KV_ALLE.push(k + v)));
const VK_ALLE = []; ['a', 'o', 'i', 'e', 'u'].forEach((v) => ['m', 'l', 's', 'n'].forEach((k) => VK_ALLE.push(v + k)));
const VK_VORHANDEN = ['am', 'an', 'im', 'in', 'um', 'em', 'en', 'el', 'es']; // neun Aufnahmen laut 5.2

/** Mindestmengen: Nr. 7 (hart) und die Mengen aus AP1 */
const MINDEST = [
  // [Name, Zähler, Soll, Quelle]
  ['Silben der Stufen 3 und 4a zusammen', (c) => c.silbe34, 20, '4.10 Nr. 7'],
  ['VK-Silben (4b)', (c) => c.vk, 9, '4.10 Nr. 7'],
  ['Wörter der Stufen 5 bis 8 zusammen', (c) => c.w58, 24, '4.10 Nr. 7'],
  ['Wörter 5a', (c) => c.w['5a'], 30, 'AP1 (4.10: je Podest ≥ 10)'],
  ['Wörter 5b', (c) => c.w['5b'], 12, 'AP1'],
  ['Wörter Stufe 6', (c) => c.w['6'], 30, 'AP1'],
  ['Wörter 7a und 7b zusammen', (c) => c.w['7a'] + c.w['7b'], 40, 'AP1'],
  ['Wörter 7a', (c) => c.w['7a'], 10, '4.10 Nr. 7 (je Podest)'],
  ['Wörter 7b', (c) => c.w['7b'], 10, '4.10 Nr. 7 (je Podest)'],
  ['Wörter 8a und 8b zusammen', (c) => c.w['8a'] + c.w['8b'], 50, 'AP1'],
  ['Wörter 8a', (c) => c.w['8a'], 10, '4.10 Nr. 7 (je Podest)'],
  ['Wörter 8b', (c) => c.w['8b'], 10, '4.10 Nr. 7 (je Podest)'],
  ['Quatschsilben und Quatschwörter zusammen', (c) => c.quatsch, 40, 'AP1'],
  ['Blitzwörter', (c) => c.blitz, 20, 'AP1'],
  ['Wörter mit Bild für Stufe 1b', (c) => c.b1b, 15, 'AP1'],
  ['Sätze (Stufe 10)', (c) => c.satz, 30, '4.10 Nr. 7'],
  ['Sätze (Stufe 10), Ziel AP1', (c) => c.satz, 40, 'AP1'],
];

function zaehle(items) {
  const c = { silbe34: 0, vk: 0, w58: 0, w: {}, quatsch: 0, blitz: 0, b1b: 0, satz: 0 };
  STUFEN.forEach((s) => { c.w[s] = 0; });
  items.forEach((it) => {
    if (it.art === 'silbe' || it.art === 'quatschsilbe') {
      if (it.stufe === '3' || it.stufe === '4a') c.silbe34++;
      if (it.stufe === '4b') c.vk++;
    }
    if (it.art === 'wort') { c.w[it.stufe]++; if (idx(it.stufe) >= idx('5a') && idx(it.stufe) <= idx('8b')) c.w58++; }
    if (it.art === 'quatschsilbe' || it.art === 'quatschwort') c.quatsch++;
    if (it.art === 'blitz') c.blitz++;
    if (it.art === 'bild1b') c.b1b++;
    if (it.art === 'satz') c.satz++;
  });
  return c;
}

/* Sätze: Wörter, Großschreibung, Satzzeichen (Nr. 9) */
function pruefeSatz(text, ctx) {
  const bad = [];
  const t = String(text);
  if (!/^[A-ZÄÖÜ]/.test(t)) bad.push(`Satz „${t}“: beginnt nicht mit Großbuchstaben`);
  if (!/[.?!]$/.test(t)) bad.push(`Satz „${t}“: Satzzeichen am Ende fehlt`);
  if (/\s{2,}|\s[.?!,]/.test(t)) bad.push(`Satz „${t}“: Leerzeichen vor Satzzeichen oder doppelt`);
  const woerter = t.replace(/[.?!,]/g, ' ').split(/\s+/).filter(Boolean);
  if (woerter.length < 2 || woerter.length > 5) bad.push(`Satz „${t}“: ${woerter.length} Wörter (2 bis 5 verlangt)`);
  woerter.forEach((w, k) => {
    const klein = w.toLowerCase();
    if (ctx.blitz.has(klein)) return;
    const bek = ctx.woerter.get(klein);
    if (bek) { // bekanntes Wort: Schreibweise (Groß/klein) wie in der Liste, außer am Satzanfang
      if (k > 0 && bek !== w) bad.push(`Satz „${t}“: „${w}“ ist in der Wortliste „${bek}“ (Großschreibung)`);
      if (k === 0 && bek.toLowerCase() !== bek && w !== bek) bad.push(`Satz „${t}“: „${w}“ ist in der Wortliste „${bek}“`);
      return;
    }
    const r = pruefeWort(w, '10', { art: 'satzwort' });
    r.bad.forEach((b) => bad.push(`Satz „${t}“: ${b}`));
  });
  return bad;
}

/**
 * Prüft eine ganze Liste normalisierter Items.
 * extras: { blitz:[...], sperr:[...], teilmengen:{ '3': { T1:[ids/texte], T2:[…] } }, grapheme?, echteWoerter:Set (kleingeschrieben) }
 * opt: { mindest:true (Mindestmengen prüfen), ablenkerProbe:true }
 */
function pruefeListe(items, extras = {}, opt = {}) {
  const bad = [], warn = [];
  const stat = {};
  const meldung = (it, art, m) => (art === 'bad' ? bad : warn).push(`${it.id || it.text} [${it.art} ${it.stufe}] ${m}`);
  const blitz = new Set(items.filter((x) => x.art === 'blitz').map((x) => x.text.toLowerCase()));
  (extras.blitz || []).forEach((x) => blitz.add(String(x).toLowerCase()));
  const woerter = new Map();
  items.filter((x) => x.art === 'wort' || x.art === 'blitz').forEach((x) => woerter.set(x.text.toLowerCase(), x.text));

  // gültige Stufe, Doppelungen
  const gesehen = new Map();
  items.forEach((it) => {
    if (idx(it.stufe) < 0 && !(['bild1b', 'laut'].includes(it.art) && ['1', '1b', '2'].includes(it.stufe))) meldung(it, 'bad', `unbekannte Stufe „${it.stufe}“`);
    const k = it.art + '|' + it.stufe + '|' + it.text.toLowerCase();
    if (gesehen.has(k)) meldung(it, 'bad', 'doppelt in derselben Stufe');
    gesehen.set(k, true);
  });
  // je Art: Wortregeln
  stat.verglichen = { zerlegung: 0, betonung: 0 };
  const echteKlang = new Set();
  (extras.echteWoerter ? Array.from(extras.echteWoerter) : []).forEach((w) => echteKlang.add(klang(w)));
  items.filter((x) => x.art === 'wort' || x.art === 'blitz').forEach((x) => echteKlang.add(klang(x.text)));
  (extras.satzwoerter || []).forEach((w) => echteKlang.add(klang(w)));
  ECHT_ZUSATZ.forEach((w) => echteKlang.add(klang(w)));
  const wortOderSilbe = items.filter((it) => ['silbe', 'quatschsilbe', 'wort', 'quatschwort', 'blitz'].includes(it.art) && idx(it.stufe) >= 0);
  wortOderSilbe.forEach((it) => {
    const r = pruefeWort(it.text, it.stufe, { art: it.art, stress: it.stress });
    r.bad.forEach((m) => meldung(it, 'bad', m.replace(/^„[^“]*“ \([^)]*\): /, '')));
    r.warn.forEach((m) => meldung(it, 'warn', m.replace(/^„[^“]*“ \([^)]*\): /, '')));
    // Betonung der Daten gegen die eigene Regel: weicht sie ab, ist eins von beiden falsch
    if (it.stress && r.analyse && r.analyse.silben && r.analyse.silben.length >= 2 && it.art !== 'blitz') {
      stat.verglichen.betonung++;
      if (it.stress > r.analyse.silben.length) meldung(it, 'bad', `Betonung (Silbe ${it.stress}) liegt hinter dem Wortende`);
      else if (it.stress !== r.analyse.betont) {
        const eigene = BETONUNG[it.text.toLowerCase()];
        meldung(it, eigene ? 'bad' : 'warn', `Betonung weicht ab: Daten Silbe ${it.stress}, eigene Regel Silbe ${r.analyse.betont}${eigene ? '' : ' (Standard: erste Silbe)'}`);
      }
    }
    // Zerlegung der Daten gegen die eigene
    if (it.zerlegung && r.analyse && r.analyse.silben && it.art !== 'blitz') {
      const z = it.zerlegung;
      stat.verglichen.zerlegung++;
      // Doppelbuchstaben, ck und tz stehen in den Daten als einzelne Buchstaben, beim Silbenschnitt auch getrennt: nur diese werden aufgelöst verglichen
      const auf = (liste) => liste.reduce((o, g) => o.concat(/^(.)\1$|^ck$|^tz$/.test(g) ? g.split('') : [g]), []);
      if (z.g && auf(z.g.map((x) => x.toLowerCase())).join('|') !== auf(r.analyse.grapheme).join('|')) meldung(it, 'bad', `Graphem-Zerlegung weicht ab: Daten „${z.g.join(' ')}“, eigene „${r.analyse.grapheme.join(' ')}“`);
      if (z.s) {
        const meine = r.analyse.silben.map((s) => silbeNachOriginal(it.text, r.analyse, s));
        const ihre = z.s.map((x) => x.toLowerCase());
        const fl = (v) => v.join('').replace(/(.)\1/g, '$1');
        if (fl(ihre) !== fl(r.analyse.silben.map((s) => [...s.onset, s.kern, ...s.dehn, ...s.coda].map((x) => x.g).join(''))) && ihre.join('') !== it.text.toLowerCase()) meldung(it, 'bad', `Silben ergeben nicht das Wort: ${z.s.join('-')}`);
        if (ihre.length !== meine.length) meldung(it, 'bad', `Silbenzahl weicht ab: Daten ${ihre.length} (${z.s.join('-')}), eigene ${meine.length} (${meine.join('-')})`);
      }
    }
    // echte Wörter: Bild oder Name oder Blitz
    if (it.art === 'wort' && !it.bild && !it.name) meldung(it, 'bad', 'echtes Wort ohne Bild und nicht als Name/Funktionswort markiert (Nr. 5)');
    // Quatsch: kein echtes Wort, auch nicht dem KLANG nach (lam ~ Lamm, krum ~ krumm, mul ~ Mull)
    if (it.art === 'quatschwort' || it.art === 'quatschsilbe') {
      const echt = extras.echteWoerter;
      if (it.art === 'quatschwort' && echt && echt.has(it.text.toLowerCase())) meldung(it, 'bad', 'Quatschwort ist ein echtes Wort');
      if (it.art === 'quatschwort' && woerter.has(it.text.toLowerCase())) meldung(it, 'bad', 'Quatschwort steht auch als echtes Wort in der Liste');
      if (it.art === 'quatschwort' && echteKlang.has(klang(it.text)) && !(echt && echt.has(it.text.toLowerCase()))) meldung(it, 'bad', 'Quatschwort klingt wie ein echtes Wort (gleiche Klangschrift)');
      if (it.art === 'quatschwort' && it.echt && !(it.stufe === '4b')) meldung(it, 'bad', 'als echtes Wort markiert');
    }
    (extras.sperr || []).forEach((s) => {
      if (!s) return;
      if (it.text.toLowerCase() === String(s).toLowerCase() || klang(it.text) === klang(s)) meldung(it, 'bad', `Sperrliste der Daten: „${s}“`);
      else if ((it.art === 'quatschwort' || it.art === 'quatschsilbe') && sperrNah(it.text, [String(s)])) meldung(it, 'bad', `Quatsch klingt fast wie „${s}“ (Sperrliste der Daten, m/n d/t b/p g/k vertauscht)`);
    });
  });
  // Sätze
  items.filter((it) => it.art === 'satz').forEach((it) => {
    pruefeSatz(it.text, { blitz, woerter }).forEach((m) => bad.push(`${it.id || it.text}: ${m}`));
    if (it.stufe !== '10') meldung(it, 'bad', 'Sätze gehören zu Stufe 10');
  });
  // Quatschsätze (Ja/Nein-Übung ohne Wertung): dieselben Regeln, aber nie gleichlautend mit einem gewerteten Satz
  const echteSaetze = new Set(items.filter((x) => x.art === 'satz').map((x) => x.text.toLowerCase()));
  items.filter((it) => it.art === 'quatschsatz').forEach((it) => {
    pruefeSatz(it.text, { blitz, woerter }).forEach((m) => bad.push(`${it.id || it.text}: ${m}`));
    if (echteSaetze.has(it.text.toLowerCase())) meldung(it, 'bad', 'Quatschsatz steht auch als gewerteter Satz');
    if (it.wahr !== undefined && typeof it.wahr !== 'boolean') meldung(it, 'bad', 'Wahrheitswert fehlt');
  });
  // Teilmengen: gegen das MATERIAL der Stufe (extras.material[stufe], sonst nur Items mit dieser Heimatstufe)
  const matTexte = (st) => {
    const m = extras.material && extras.material[st];
    if (!m) return new Set(items.filter((x) => x.stufe === st).map((x) => x.text.toLowerCase()));
    return new Set(Object.keys(m).reduce((o, k) => o.concat(m[k]), []).map((t) => String(t).toLowerCase()));
  };
  const heimat = new Map(); // Text → Items (alle Arten)
  items.forEach((x) => { const k = x.text.toLowerCase(); if (!heimat.has(k)) heimat.set(k, []); heimat.get(k).push(x); });
  Object.keys(extras.teilmengen || {}).forEach((st) => {
    const tm = extras.teilmengen[st];
    const inSt = matTexte(st);
    ['T1', 'T2'].forEach((k) => (tm[k] || []).forEach((t) => {
      if (!inSt.has(String(t).toLowerCase())) bad.push(`Teilmenge ${k} der Stufe ${st}: „${t}“ steht nicht im Material der Stufe`);
      (heimat.get(String(t).toLowerCase()) || []).filter((x) => x.spaet && x.stufe === st).forEach((x) => bad.push(`Teilmenge ${k} der Stufe ${st}: „${t}“ ist ein schweres Wort (zwei Mitlaute an der Silbengrenze) und gehört ans Ende des Podests`));
    }));
    if (tm.T1 && tm.T2 && !tm.T1.every((t) => tm.T2.map((x) => String(x).toLowerCase()).includes(String(t).toLowerCase()))) bad.push(`Stufe ${st}: T1 ist keine Teilmenge von T2`);
    if (tm.T2 && tm.T1 && tm.T2.length <= tm.T1.length) bad.push(`Stufe ${st}: T2 ist nicht größer als T1`);
    // Wiederholung: Besteht das Material aus Altem und Neuem, muss schon T1 Bekanntes enthalten (sonst übt gerade das Kind, das hier nicht weiterkommt, nur das Neue)
    if (extras.material && extras.material[st] && tm.T1) {
      const stoffe = Array.from(inSt);
      const alt = stoffe.filter((t) => (heimat.get(t) || []).some((x) => idx(x.stufe) >= 0 && idx(x.stufe) < idx(st)));
      const neu = stoffe.filter((t) => (heimat.get(t) || []).some((x) => x.stufe === st));
      if (alt.length && neu.length) {
        const t1 = tm.T1.map((x) => String(x).toLowerCase());
        if (!t1.some((t) => alt.includes(t))) bad.push(`Teilmenge T1 der Stufe ${st} enthält nur Neues (${tm.T1.join(' ')}), aber keine bekannte Silbe/kein bekanntes Wort aus einer früheren Stufe`);
      }
    }
  });
  // Mindestmengen
  const c = zaehle(items);
  if (extras.material && extras.material['3'] && extras.material['4a']) { // Silben 3 + 4a: das Material der Stufen, jede Silbe einmal
    c.silbe34 = new Set([].concat(extras.material['3'].silben || [], extras.material['4a'].silben || []).map((t) => String(t).toLowerCase())).size;
  }
  stat.zahlen = c;
  if (opt.mindest !== false) {
    MINDEST.forEach(([name, fn, soll, quelle]) => { const ist = fn(c); if (ist < soll) bad.push(`Mindestumfang: ${name}: ${ist} von ${soll} (${quelle})`); });
    // 4a: alle 20 KV-Silben
    const hat4a = new Set(items.filter((x) => (x.art === 'silbe' || x.art === 'quatschsilbe') && idx(x.stufe) <= idx('4a')).map((x) => x.text.toLowerCase()));
    const fehltKV = KV_ALLE.filter((s) => !hat4a.has(s));
    if (items.some((x) => x.stufe === '4a') && fehltKV.length) bad.push(`Stufe 4a: KV-Silben fehlen: ${fehltKV.join(' ')}`);
    const hat4b = new Set(items.filter((x) => (x.art === 'silbe' || x.art === 'quatschsilbe') && x.stufe === '4b').map((x) => x.text.toLowerCase()));
    const fehltVK = VK_VORHANDEN.filter((s) => !hat4b.has(s));
    if (fehltVK.length) bad.push(`Stufe 4b: vorhandene VK-Silben fehlen: ${fehltVK.join(' ')}`);
    const nochVK = VK_ALLE.filter((s) => !hat4b.has(s));
    if (nochVK.length) warn.push(`Stufe 4b: ${nochVK.length} der 20 VK-Silben fehlen noch (Aufnahmen: AP10): ${nochVK.join(' ')}`);
  }
  // Ablenker
  const ohneA = {};
  if (opt.ablenker !== false) {
    const pruef = items.filter((x) => ['silbe', 'quatschsilbe', 'wort', 'quatschwort'].includes(x.art) && ['2', '3', '4a', '4b', '5a', '5b', '6', '7a', '7b', '8a', '8b', '9'].includes(x.stufe));
    pruef.forEach((it) => {
      const n = zahlAblenker(it.stufe);
      const pool = pruef.filter((p) => familie(p) === familie(it));
      const r = ablenker(it, pool, n);
      if (!r) meldung(it, 'bad', `keine ${n} verträglichen Ablenker bildbar (verschieden, nicht gleich klingend, nicht nur d/t, b/p, g/k)`);
      else if (it.art === 'wort' && it.bild && it.ue9 !== false && idx(it.stufe) >= idx('5a')) {
        // Wort-Bild (Ü9): Ablenker nur aus Wörtern mit eigenem, verschiedenem Bild (ue9), Art A = gleicher Anfang, anderes Ende (4.7 Nr. 3)
        const bildPool = pool.filter((p) => p === it || (p.bild && p.ue9 !== false));
        const mitBild = ablenker(it, bildPool, n);
        if (!mitBild) meldung(it, 'bad', `für Wort-Bild: keine ${n} Ablenker mit verschiedenem Bild bildbar`);
        else {
          const erster = (t) => tokenize(t)[0].g;
          const gleicherAnfang = bildPool.filter((p) => p !== it && idx(p.stufe) <= idx(it.stufe) && erster(p.text) === erster(it.text) && vertraeglich(it, p));
          if (!gleicherAnfang.length) { ohneA[it.stufe] = (ohneA[it.stufe] || []).concat(it.text); }
        }
      }
    });
  }
  // Art A (gleicher Anfang, anderes Ende) für Wort-Bild: fehlt sie, ist das eine Warnung je Stufe (Rate-Schutz: gleicher Anfang)
  Object.keys(ohneA).forEach((st) => { if (ohneA[st].length) warn.push(`Sollregel: Stufe ${st}: ${ohneA[st].length} Wörter ohne Ablenker mit gleichem Anfang (Art A): ${ohneA[st].slice(0, 6).join(' ')}${ohneA[st].length > 6 ? ' …' : ''}`); });
  // Ü9-fähige Bildwörter je Stufe (ue9: eigenes Bild, kein Mehrzahlbild): Ü9 ist ab 5a die einzige Leseaufgabe, der Aufstieg braucht viele verschiedene Wörter
  const UE9_MIN = opt.ue9Min || 8;
  stat.ue9 = {};
  ['5a', '5b', '6', '7a', '7b', '8a', '8b'].forEach((st) => {
    const n = items.filter((x) => x.art === 'wort' && x.stufe === st && x.bild && x.ue9 !== false).length;
    stat.ue9[st] = n;
    if (items.some((x) => x.art === 'wort' && x.stufe === st) && n < UE9_MIN) (opt.ue9Streng ? bad : warn).push(`${opt.ue9Streng ? 'Mindestumfang' : 'Sollregel'}: Stufe ${st}: nur ${n} Ü9-fähige Bildwörter (verlangt ${UE9_MIN}); Lexikon vor AP7 erweitern (bildVorschlaege)`);
  });
  // Sollregeln: m/n in den Stufen 3 bis 5, Namen sparsam
  const mn = items.filter((x) => ['wort', 'quatschwort'].includes(x.art) && idx(x.stufe) >= idx('3') && idx(x.stufe) <= idx('5b'));
  for (let a = 0; a < mn.length; a++) for (let b = a + 1; b < mn.length; b++) {
    if (familie(mn[a]) === familie(mn[b]) && nurMN(mn[a].text, mn[b].text)) warn.push(`Sollregel: „${mn[a].text}“ (${mn[a].stufe}) und „${mn[b].text}“ (${mn[b].stufe}) unterscheiden sich nur in m/n`);
  }
  ['5a', '5b', '6', '7a', '7b', '8a', '8b'].forEach((s) => {
    const w = items.filter((x) => x.art === 'wort' && x.stufe === s);
    const nm = w.filter((x) => x.name);
    if (w.length && nm.length / w.length > 0.4) warn.push(`Sollregel: Stufe ${s}: ${nm.length} von ${w.length} Wörtern sind Namen (Bildwörter bevorzugen)`);
  });
  stat.anzahl = items.length;
  return { bad, warn, stat };
}

/** Silbe in der Schreibweise des Wortes (für den Vergleich der Silbenzahl): hier genügt die Länge */
function silbeNachOriginal(text, a, s) { return [...s.onset, s.kern, ...s.dehn, ...s.coda].map((x) => x.g).join(''); }

module.exports = {
  STUFEN, idx, NIE, EINFUEHRUNG, tokenize, silben, analyse, klang, verwechselbar, gleichKlingend, nurMN, sperrwort, sperrNah, SPERR, FREMD, BETONUNG,
  pruefeWort, pruefeSatz, ablenker, vertraeglich, pruefeListe, zaehle, MINDEST, KV_ALLE, VK_ALLE, VK_VORHANDEN, betonteSilbe, familie,
};
