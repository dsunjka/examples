/* Unabhängige Verbformen für die Prüfung der Verbtabelle (js/games/klasse4/verben-daten.js) und der Aufgaben der „Zeitreise der Verben“.
   Wichtig: Diese Datei benutzt die Verbtabelle NICHT. Sie hat zwei getrennte Quellen:
     1. weak(): ein Regelkonjugator für schwache Verben (Endungen -e, -st/-est, -t/-et, -en; -te/-ete; ge-…-t),
     2. SECOND: eine zweite, getrennt geschriebene Liste starker und unregelmäßiger Verben (nur die Stammformen: er-Form Präsens,
        er-Form Präteritum, Partizip II, Hilfsverb) – aus ihr bildet strong() mit den Endungsregeln alle zwölf Formen.
   conj(inf, { pre, kind }) → { pr: [6], pt: [6], pii, aux } (null = Form wird nie abgefragt, weil zwei Schreibungen üblich sind).
   Dritte Quelle: tests/lib/verben-online.json (Abgleich mit dem Wiktionary-Flexionsdatensatz, siehe tests/lint-verben.js). */

/* erPräsens / erPräteritum / Partizip II / Hilfsverb (h = haben, s = sein, b = beides regional üblich) */
const SECOND = {
  gehen: ['geht', 'ging', 'gegangen', 's'],
  kommen: ['kommt', 'kam', 'gekommen', 's'],
  laufen: ['läuft', 'lief', 'gelaufen', 's'],
  essen: ['isst', 'aß', 'gegessen', 'h'],
  lesen: ['liest', 'las', 'gelesen', 'h'],
  fahren: ['fährt', 'fuhr', 'gefahren', 's'],
  sehen: ['sieht', 'sah', 'gesehen', 'h'],
  geben: ['gibt', 'gab', 'gegeben', 'h'],
  nehmen: ['nimmt', 'nahm', 'genommen', 'h'],
  sprechen: ['spricht', 'sprach', 'gesprochen', 'h'],
  helfen: ['hilft', 'half', 'geholfen', 'h'],
  schwimmen: ['schwimmt', 'schwamm', 'geschwommen', 's'],
  singen: ['singt', 'sang', 'gesungen', 'h'],
  trinken: ['trinkt', 'trank', 'getrunken', 'h'],
  finden: ['findet', 'fand', 'gefunden', 'h'],
  schreiben: ['schreibt', 'schrieb', 'geschrieben', 'h'],
  bleiben: ['bleibt', 'blieb', 'geblieben', 's'],
  schlafen: ['schläft', 'schlief', 'geschlafen', 'h'],
  fallen: ['fällt', 'fiel', 'gefallen', 's'],
  tragen: ['trägt', 'trug', 'getragen', 'h'],
  waschen: ['wäscht', 'wusch', 'gewaschen', 'h'],
  halten: ['hält', 'hielt', 'gehalten', 'h'],
  lassen: ['lässt', 'ließ', 'gelassen', 'h'],
  rufen: ['ruft', 'rief', 'gerufen', 'h'],
  heißen: ['heißt', 'hieß', 'geheißen', 'h'],
  treffen: ['trifft', 'traf', 'getroffen', 'h'],
  werfen: ['wirft', 'warf', 'geworfen', 'h'],
  schneiden: ['schneidet', 'schnitt', 'geschnitten', 'h'],
  steigen: ['steigt', 'stieg', 'gestiegen', 's'],
  fliegen: ['fliegt', 'flog', 'geflogen', 's'],
  springen: ['springt', 'sprang', 'gesprungen', 's'],
  schließen: ['schließt', 'schloss', 'geschlossen', 'h'],
  beißen: ['beißt', 'biss', 'gebissen', 'h'],
  ziehen: ['zieht', 'zog', 'gezogen', 'b'],
  schieben: ['schiebt', 'schob', 'geschoben', 'h'],
  wachsen: ['wächst', 'wuchs', 'gewachsen', 's'],
  fangen: ['fängt', 'fing', 'gefangen', 'h'],
  schlagen: ['schlägt', 'schlug', 'geschlagen', 'h'],
  leihen: ['leiht', 'lieh', 'geliehen', 'h'],
  scheinen: ['scheint', 'schien', 'geschienen', 'h'],
  riechen: ['riecht', 'roch', 'gerochen', 'h'],
  sinken: ['sinkt', 'sank', 'gesunken', 's'],
  binden: ['bindet', 'band', 'gebunden', 'h'],
  bitten: ['bittet', 'bat', 'gebeten', 'h'],
  klingen: ['klingt', 'klang', 'geklungen', 'h'],
  fressen: ['frisst', 'fraß', 'gefressen', 'h'],
  lügen: ['lügt', 'log', 'gelogen', 'h'],
  gießen: ['gießt', 'goss', 'gegossen', 'h'],
  stehen: ['steht', 'stand', 'gestanden', 'b'],
  sitzen: ['sitzt', 'saß', 'gesessen', 'b'],
  liegen: ['liegt', 'lag', 'gelegen', 'b'],
  beginnen: ['beginnt', 'begann', 'begonnen', 'h'],
  gewinnen: ['gewinnt', 'gewann', 'gewonnen', 'h'],
  verlieren: ['verliert', 'verlor', 'verloren', 'h'],
  vergessen: ['vergisst', 'vergaß', 'vergessen', 'h'],
  verstehen: ['versteht', 'verstand', 'verstanden', 'h'],
  bekommen: ['bekommt', 'bekam', 'bekommen', 'h'],
  bringen: ['bringt', 'brachte', 'gebracht', 'h'],
  denken: ['denkt', 'dachte', 'gedacht', 'h'],
  kennen: ['kennt', 'kannte', 'gekannt', 'h'],
  nennen: ['nennt', 'nannte', 'genannt', 'h'],
  rennen: ['rennt', 'rannte', 'gerannt', 's'],
};
/* ganz unregelmäßige Verben: alle Formen ausgeschrieben (getrennt von der Tabelle getippt) */
const FULL = {
  sein: { pr: ['bin', 'bist', 'ist', 'sind', 'seid', 'sind'], pt: ['war', 'warst', 'war', 'waren', 'wart', 'waren'], pii: 'gewesen', aux: 's' },
  haben: { pr: ['habe', 'hast', 'hat', 'haben', 'habt', 'haben'], pt: ['hatte', 'hattest', 'hatte', 'hatten', 'hattet', 'hatten'], pii: 'gehabt', aux: 'h' },
  werden: { pr: ['werde', 'wirst', 'wird', 'werden', 'werdet', 'werden'], pt: ['wurde', 'wurdest', 'wurde', 'wurden', 'wurdet', 'wurden'], pii: 'geworden', aux: 's' },
  wissen: { pr: ['weiß', 'weißt', 'weiß', 'wissen', 'wisst', 'wissen'], pt: ['wusste', 'wusstest', 'wusste', 'wussten', 'wusstet', 'wussten'], pii: 'gewusst', aux: 'h' },
};

const SIB = /(s|ß|x|z)$/; // Stamm auf Zischlaut: du-Endung nur -t (du liest, du heißt)
/* -est/-et nach Stamm auf d/t oder auf m/n nach Mitlaut (außer l, r; „ch“ zählt als Mitlaut: du rechnest, aber du wohnst, du lernst) */
const EE = /([dt]|(?:[bcdfgkpqstvwxzß]|ch)[mn])$/;

/** Schwaches Verb nach den Regeln. inf ohne Vorsilbe (bei trennbaren Verben: das Grundverb). kind: 'u'/'i' = Partizip ohne ge-. */
function weak(inf, kind) {
  let stem;
  if (/(eln|ern)$/.test(inf)) stem = inf.slice(0, -1); else if (/en$/.test(inf)) stem = inf.slice(0, -2); else throw new Error('Infinitiv? ' + inf);
  const lnEr = /(eln|ern)$/.test(inf);
  const ee = !lnEr && EE.test(stem);
  const ich = inf.endsWith('eln') ? stem.slice(0, -2) + 'le' : stem + 'e';
  const t = ee ? 'et' : 't';
  const du = SIB.test(stem) ? stem + 't' : stem + (ee ? 'est' : 'st');
  const pr = [ich, du, stem + t, inf, stem + t, inf];
  const pstem = stem + (ee ? 'ete' : 'te');
  const pt = [pstem, pstem + 'st', pstem, pstem + 'n', pstem + 't', pstem + 'n'];
  const pii = (kind === 'u' || kind === 'i' ? '' : 'ge') + stem + (ee ? 'et' : 't');
  return { pr, pt, pii, aux: null };
}

/** Starkes/gemischtes Verb aus der zweiten Liste + Endungsregeln. */
function strong(inf) {
  if (FULL[inf]) return JSON.parse(JSON.stringify(FULL[inf]));
  const s = SECOND[inf];
  if (!s) throw new Error('nicht in der zweiten Liste: ' + inf);
  const [er, pt3, pii, aux] = s;
  const stem = inf.replace(/en$/, ''); // Stamm des Infinitivs
  const ee = /[dt]$/.test(stem); // finden, halten, binden: ihr findet, ihr haltet
  const hasEt = /et$/.test(er);
  let stem2; // Stamm mit Vokalwechsel
  if (hasEt) stem2 = er.slice(0, -2); else if (/t$/.test(stem) && /t$/.test(er)) stem2 = er; else stem2 = er.replace(/t$/, '');
  let du;
  if (hasEt) du = stem2 + 'est'; else if (SIB.test(stem2)) du = stem2 + 't'; else if (/sch$/.test(stem2)) du = null; // du wäschst / wäscht: beides üblich
  else du = stem2 + 'st';
  const pr = [stem + 'e', du, er, inf, stem + (ee ? 'et' : 't'), inf];
  let pt;
  if (/e$/.test(pt3)) pt = [pt3, pt3 + 'st', pt3, pt3 + 'n', pt3 + 't', pt3 + 'n'];
  else {
    const dup = /(s|ß|x|z|sch)$/.test(pt3) ? null : pt3 + (/[dt]$/.test(pt3) ? 'est' : 'st');
    pt = [pt3, dup, pt3, pt3 + 'en', pt3 + (/[dt]$/.test(pt3) ? 'et' : 't'), pt3 + 'en'];
  }
  return { pr, pt, pii, aux };
}

/** Alle Formen eines Verbs der Tabelle: inf = Grundform (mit Vorsilbe), pre = trennbare Vorsilbe (oder ''), kind = 'u'/'i'/''.
    Rückgabe: Formen des gebeugten Verbs OHNE Vorsilbe (wie in der Tabelle) und das vollständige Partizip II. */
function conj(inf, opts) {
  const pre = (opts && opts.pre) || '';
  const kind = (opts && opts.kind) || '';
  const base = pre ? inf.slice(pre.length) : inf;
  if (!base) throw new Error('Grundverb fehlt: ' + inf);
  const isStrong = !!(SECOND[base] || FULL[base]);
  const r = isStrong ? strong(base) : weak(base, pre ? '' : kind);
  // Grundverb mit eigener untrennbarer Vorsilbe (bereiten: Partizip ohne ge-): bei Vorsilbe + schwach nach der Regel für „be-“-Verben
  if (pre && !isStrong && /^(be|ver|er|ent|zer)/.test(base)) r.pii = weak(base, 'u').pii;
  return { pr: r.pr, pt: r.pt, pii: pre + r.pii, aux: r.aux };
}

module.exports = { conj, weak, strong, SECOND, FULL, SIB, EE };
