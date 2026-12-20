#!/usr/bin/env node
/* Bestandsliste der Lese-Treppe: welche Laut-, Silben-, Teilverbindungs-, Wort- und Satz-Aufnahmen gibt es schon?
   NUR LESEND. Das Skript fragt das Aufnahme-Verzeichnis (js/voice/index.js) über tools/voice-check.js ab, mit derselben Satz-Zerlegung
   wie die App. Es erzeugt keine Aufnahmen, ruft weder tools/build-voice.js noch einen anderen Aufnahme-Erzeuger auf und schreibt
   nichts in js/voice/. Das Ergebnis geht nach stdout (umleiten, wenn man es ablegen will). Konzept: Abschnitt 5.2 und AP4.

   Aufruf (im Ordner vorschul-lernwelt):
     node tools/laut-bestand.js                  # alles als Text: Zusammenfassung, Lücken (AP10), Laute, Silben, Teilverbindungen,
                                                 #   gedehnte Wörter, Wörter, Quatschwörter, Sätze, Stufenübersicht, Anleitungssätze
     node tools/laut-bestand.js --liste=lücken,laute,silben,teil,gedehnt,woerter,quatsch,saetze,stufen,anleitung   # nur diese Abschnitte
     node tools/laut-bestand.js --json           # alles als JSON
     node tools/laut-bestand.js --fehlt          # nur, was fehlt (ohne Anleitungssätze)
     node tools/laut-bestand.js --pegel          # zusätzlich Pegel (Effektivwert/Spitze in dBFS) der vorhandenen Laut-/Silben-Clips
                                                 #   (nur lesend, braucht ffmpeg im Pfad)
     node tools/laut-bestand.js > docs/LAUT-BESTAND.txt   # die abgelegte Liste (Konzept 5.2); ein Test prüft, dass sie aktuell ist
   Quellen der Kandidaten: (1) Soll-Formen nach Konzept 5.2 („Taaa“, „Fffaaa.“, „Aaammm.“, „Fu“ …): sie zählen als gebraucht und
   stehen als FEHLT in der Liste, wenn es sie nicht gibt (das sind die Lücken für AP10); (2) Varianten der Schreibweise
   (2 bis 5 Wiederholungen, mit und ohne Punkt, Teilverbindungen mit Dauerlauten und sch/ch, Endlaut-Dehnung „Ommm“): sie stehen
   nur in der Liste, wenn es sie gibt; (3) alle Texte, die LT.lesenDaten kennt (Laute, Silben, Wörter, Quatschwörter, Sätze,
   Blitzwörter, Laut-Roboter 1b); (4) alle Texte der Zuordnung LT.lesenAudio. Der Prüfstatus (geprueft, unsauber, falsch,
   ungeprueft) kommt aus LT.lesenAudio.STATUS, der Pegelausgleich aus PEGEL_DB. Anleitungssätze: eine Wunschliste plus alle kurzen
   Anleitungs- und Lobsätze aus tests/voice-required.json (den gesammelten Sprechtexten der App, nur gelesen), die als ganze
   Aufnahme vorliegen.
   Als Modul: const { bestand } = require('./laut-bestand'); const b = await bestand(); */
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { loadVoice, classify } = require('./voice-check');

const ROOT = path.resolve(__dirname, '..');

function ladeDaten(root) {
  const win = { LT: {} };
  win.window = win;
  const ctx = vm.createContext({ window: win, LT: win.LT, console });
  ['js/data/lesen-daten.js', 'js/data/lesen-audio.js'].forEach((f) => vm.runInContext(fs.readFileSync(path.join(root, f), 'utf8'), ctx, { filename: f }));
  return { D: win.LT.lesenDaten, A: win.LT.lesenAudio };
}

const cap = (t) => t.charAt(0).toUpperCase() + t.slice(1);
const rep = (c, n) => c.repeat(n);
const lastCh = (g) => g.charAt(g.length - 1);
const VOK = ['a', 'o', 'i', 'e', 'u'];

/** Laut-Muster: „Mmm“ und „Mmmm.“, „Schhh“, „Eiii“. */
function lautFormen(g) {
  if (g === 'ie') g = 'i'; // „ie“ klingt wie „i“: dieselben Clips („Iii“)
  if (g === 'ß') g = 's'; // „ß“ klingt wie „s“
  return [cap(g) + rep(lastCh(g), 2), cap(g) + rep(lastCh(g), 3) + '.'];
}
/** Silben-Muster je Art. */
function silbeFormen(c, v) {
  return { n: [cap(c + v), cap(c + v) + '.'], g: [cap(c) + rep(lastCh(c), 2) + rep(v, 3) + '.', cap(c) + rep(lastCh(c), 2) + rep(v, 3)], t: [cap(c) + rep(v, 3)] };
}
function vkFormen(v, c) {
  return { n: [cap(v + c), cap(v + c) + '.'], g: [cap(v) + rep(v, 2) + rep(c, 3) + '.', cap(v) + rep(v, 2) + rep(c, 3)] };
}
/** Gedehntes Wort: der erste Selbstlaut-Block wird dreifach („Mooond“, „Naaase“). */
function wortGedehnt(w) {
  const m = /[aeiouäöü]+/i.exec(w);
  if (!m) return null;
  const i = m.index + m[0].length - 1;
  const r = w.slice(0, i) + rep(w.charAt(i).toLowerCase(), 3) + w.slice(i + 1); // „Ente“: „Eeente“, nicht „EEEnte“
  return w.charAt(0) === w.charAt(0).toUpperCase() ? cap(r) : r;
}

const ANLEITUNG = [
  'Lies laut!', 'Lies mit!', 'Lies das Wort!', 'Lies die Silbe!', 'Sprich mir nach.', 'Sprich mit!', 'Hör gut zu.', 'Hör gut zu!', 'Hör genau hin.',
  'Schau genau hin.', 'Fahr mit dem Finger unter den Buchstaben entlang.', 'Fahr mit dem Finger die Rutsche entlang.', 'Zieh den Finger nach unten.',
  'Noch einmal!', 'Noch einmal.', 'Versuch es noch einmal.', 'Probier es noch einmal.', 'Los geht\'s!', 'Weiter geht\'s!', 'Komm, wir üben!',
  'Wir lesen zusammen.', 'Was hörst du?', 'Welcher Laut ist das?', 'Welche Silbe ist das?', 'Welches Wort ist das?', 'Welches Bild passt?',
  'Tippe auf das richtige Bild.', 'Tippe auf das passende Bild.', 'Wo ist das Wort?', 'Mach mit!', 'Super!', 'Toll!', 'Prima!', 'Sehr gut!', 'Gut gemacht!',
  'Richtig!', 'Das war richtig!', 'Fast!', 'Das hast du toll gemacht!', 'Das war schwer.', 'Jetzt bist du dran.', 'Jetzt lese ich.', 'Ich lese vor.',
  'Das ist ein Quatschwort.', 'Das gibt es nicht.', 'Ist das Wort echt?', 'Fertig gelesen?', 'Bist du fertig?', 'Das reicht für heute.', 'Bis morgen!',
  'Welche Silbe ist das?', 'Hör zu: Mmmaaa.', 'Zieh die Laute zusammen.', 'Zusammen sprechen wir die Silbe.',
];

const KONS = ['m', 'l', 's', 'n', 'f', 'w', 'r', 't', 'h', 'p', 'k', 'd', 'g', 'b'];
const DAUER = ['m', 'l', 's', 'n', 'f', 'w', 'r'];
const STOPP = ['t', 'h', 'p', 'k', 'd', 'g', 'b'];
const VK_KONS = ['m', 'l', 's', 'n'];
const PUNKT = ['', '.'];

/** Alle Kandidaten sammeln: { text, art, klasse, key, quellen[] } (Texte sind eindeutig).
    quellen: 'soll' (Soll-Form nach 5.2), 'variante' (nur aufgeführt, wenn es sie gibt), 'daten', 'zuordnung'. */
function kandidaten(D, A) {
  const m = new Map();
  const add = (text, klasse, art, key, quelle) => {
    if (!text) return;
    const id = text.replace(/\s+/g, ' ').trim().toLowerCase(); // so schlägt das Aufnahme-Verzeichnis nach: „Sooo“ und „sooo“ sind dieselbe Aufnahme
    const e = m.get(id) || { text, klasse, art, key, quellen: [] };
    if (e.quellen.indexOf(quelle) < 0) e.quellen.push(quelle);
    m.set(id, e);
  };
  const SIL = (c, v) => 's:' + c + v;
  // 1. Soll-Formen nach Konzept 5.2 (gebraucht, auch wenn die Daten sie noch nicht kennen)
  Object.keys(D.GRAPHEME).forEach((g) => { if (D.GRAPHEME[g].dehnbar || /^(?:[aeiouäöü]|ei|au|eu|ie)$/.test(g)) lautFormen(g).forEach((t) => add(t, 'laut', 'l', 'g:' + g, 'soll')); });
  KONS.forEach((c) => VOK.forEach((v) => add(cap(c + v), 'silbe', 'n', SIL(c, v), 'soll'))); // „Fa“, „Fu“, „Ta“ … (Schlüsselform ohne Punkt, auch „Ma“)
  STOPP.forEach((c) => VOK.forEach((v) => add(cap(c) + rep(v, 3), 'teil', 't', SIL(c, v), 'soll'))); // „Taaa“: 35 Teilverbindungen
  ['f', 'w', 'r'].forEach((c) => VOK.forEach((v) => add(silbeFormen(c, v).g[0], 'silbe', 'g', SIL(c, v), 'soll'))); // „Fffaaa.“: 15 gedehnte KV
  VOK.forEach((v) => VK_KONS.forEach((c) => { add(cap(v + c), 'silbe', 'n', SIL(v, c), 'soll'); add(vkFormen(v, c).g[0], 'silbe', 'g', SIL(v, c), 'soll'); })); // „Am“, „Aaammm.“: 20 und 20
  // 2. Varianten der Schreibweise (zählen nicht als fehlend)
  const dehnLaute = Object.keys(D.GRAPHEME).filter((g) => D.GRAPHEME[g].dehnbar || /^(?:[aeiouäöü]|ei|au|eu|ie)$/.test(g));
  dehnLaute.forEach((g0) => {
    const g = g0 === 'ie' ? 'i' : g0 === 'ß' ? 's' : g0;
    const min = /^(?:[aeiouäöü]|ei|au|eu)$/.test(g) ? 2 : 1;
    for (let k = min; k <= 5; k++) PUNKT.forEach((p) => add(cap(g) + rep(lastCh(g), k) + p, 'laut', 'l', 'g:' + g0, 'variante'));
  });
  KONS.concat(['sch', 'ch']).forEach((c) => VOK.forEach((v) => {
    const key = SIL(c, v);
    PUNKT.forEach((p) => {
      add(cap(c + v) + p, 'silbe', 'n', key, 'variante');
      add(cap(c) + rep(v, 3) + p, 'teil', 't', key, 'variante'); // Teilverbindung, auch mit Dauerlauten und sch/ch (mehr als drei Buchstaben wären „Tee“, „Fee“ …)
      for (let a = 2; a <= 3; a++) for (let b = 2; b <= 4; b++) add(cap(c) + rep(lastCh(c), a) + rep(v, b) + p, 'silbe', 'g', key, 'variante');
    });
  }));
  VOK.forEach((v) => VK_KONS.concat(['f', 'w', 'r', 'sch', 'ch']).forEach((c) => {
    const key = SIL(v, c);
    PUNKT.forEach((p) => {
      for (let a = 1; a <= 3; a++) for (let b = 2; b <= 4; b++) add(cap(v) + rep(v, a) + c + rep(lastCh(c), b) + p, 'silbe', 'g', key, 'variante');
      for (let k = 3; k <= 4; k++) add(cap(v) + rep(c, k) + p, 'silbe', 'g', key, 'variante'); // Endlaut gedehnt: „Ommm“, „Ennn“, „Isss“
    });
  }));
  D.bild1b.forEach((w) => { const g = wortGedehnt(w.text); if (g) { add(g, 'gedehnt', 'g', w.key, 'variante'); add(g + '.', 'gedehnt', 'g', w.key, 'variante'); } });
  D.woerter.concat(D.blitz).forEach((w) => { const g = wortGedehnt(w.text); if (g) { add(g, 'gedehnt', 'g', w.key, 'variante'); add(g + '.', 'gedehnt', 'g', w.key, 'variante'); } });
  // 3. Daten
  D.laute.filter((l) => l.einzeln).forEach((l) => lautFormen(l.graphem).forEach((t) => add(t, 'laut', 'l', l.key, 'daten')));
  D.silben.forEach((s) => { add(cap(s.text), 'silbe', 'n', s.key, 'daten'); add(cap(s.text) + '.', 'silbe', 'n', s.key, 'daten'); });
  D.woerter.concat(D.blitz).forEach((w) => { add(cap(w.text), 'wort', 'n', w.key, 'daten'); add(cap(w.text) + '.', 'wort', 'n', w.key, 'daten'); });
  D.quatschwoerter.forEach((q) => { add(cap(q.text), 'quatsch', 'n', q.key, 'daten'); add(cap(q.text) + '.', 'quatsch', 'n', q.key, 'daten'); });
  D.saetze.forEach((s) => add(s.text, 'satz', 'n', s.key, 'daten'));
  D.quatschsaetze.forEach((s) => add(s.text, 'satz', 'n', null, 'daten'));
  D.bild1b.forEach((w) => { const g = wortGedehnt(w.text); if (g) { add(g, 'gedehnt', 'g', w.key, 'daten'); add(g + '.', 'gedehnt', 'g', w.key, 'daten'); } });
  // 4. Zuordnung
  Object.keys(A.ZUORDNUNG).forEach((k) => Object.keys(A.ZUORDNUNG[k]).forEach((a) => A.ZUORDNUNG[k][a].forEach((t) => {
    const kl = a === 'l' ? 'laut' : a === 't' ? 'teil' : k.indexOf('s:') === 0 ? 'silbe' : k.indexOf('q:') === 0 ? 'quatsch' : a === 'g' ? 'gedehnt' : 'wort';
    add(t, kl, a, k, 'zuordnung');
  })));
  return Array.from(m.values());
}

/** Pegel einer Aufnahme lesen (nur lesend, ffmpeg): { rmsDb, peakDb, dauer } oder null. */
function misse(V, map, text, root, cache) {
  const h = V.hash(V.key(text));
  const pn = map[h];
  if (!pn) return null;
  const file = path.join(root, 'js/voice', pn + '.js');
  if (!cache[pn]) {
    const s = fs.readFileSync(file, 'utf8');
    const mm = /LT\.voicePack\("[^"]+",\s*(\{[\s\S]*\})\);?\s*$/.exec(s);
    cache[pn] = mm ? JSON.parse(mm[1]) : {};
  }
  const b64 = cache[pn][h];
  if (!b64) return null;
  const r = require('child_process').spawnSync('ffmpeg', ['-v', 'error', '-i', 'pipe:0', '-f', 'f32le', '-ac', '1', '-ar', '24000', 'pipe:1'], { input: Buffer.from(b64, 'base64'), maxBuffer: 1 << 28 });
  if (!r.stdout || !r.stdout.length) return null;
  const f = new Float32Array(r.stdout.buffer.slice(r.stdout.byteOffset, r.stdout.byteOffset + r.stdout.length));
  let peak = 0;
  for (let i = 0; i < f.length; i++) peak = Math.max(peak, Math.abs(f[i]));
  let sum = 0, n = 0;
  for (let i = 0; i + 480 <= f.length; i += 480) {
    let s = 0;
    for (let j = 0; j < 480; j++) s += f[i + j] * f[i + j];
    if (10 * Math.log10(s / 480 + 1e-18) > -50) { sum += s; n += 480; }
  }
  return { rmsDb: +(n ? 10 * Math.log10(sum / n) : -99).toFixed(1), peakDb: +(20 * Math.log10(peak + 1e-9)).toFixed(1), dauer: +(f.length / 24000).toFixed(2) };
}

/** Kurze Anleitungs- und Lobsätze aus den gesammelten Sprechtexten der App (tests/voice-required.json, nur gelesen). */
const ANLEITUNG_WORT = /^(?:lies|lest|hör|hört|hoer|schau|schaut|tippe|tippt|tipp|zieh|zieht|fahr|sprich|sprecht|versuch|probier|noch einmal|nochmal|weiter|los|komm|richtig|super|toll|prima|klasse|gut|fast|genau|stark|bravo|geschafft|fertig|mach|jetzt bist|bis morgen|bis bald)\b/i;
function sprechtexte(root) {
  try { return JSON.parse(fs.readFileSync(path.join(root, 'tests/voice-required.json'), 'utf8')); } catch (e) { return []; }
}
function anleitungKandidaten(root) {
  const liste = ANLEITUNG.concat(sprechtexte(root).filter((t) => typeof t === 'string' && t.length <= 60 && t.split(/\s+/).length <= 7 && /[.!?]$/.test(t) && !/\d/.test(t) && !/[,:]/.test(t) && ANLEITUNG_WORT.test(t)));
  return liste.filter((x, i, a) => a.indexOf(x) === i);
}

/** Ergebnis als Objekt. opts: { root, index, pegel } */
async function bestand(opts = {}) {
  const root = opts.root || ROOT;
  const { D, A } = ladeDaten(root);
  const { V, map } = loadVoice({ root, index: opts.index });
  const kand = kandidaten(D, A);
  const status = (t) => (A.STATUS[t] ? A.helfer.norm(A.STATUS[t]) : 'ungeprueft');
  const zeilen = [];
  const cache = {};
  for (const k of kand) {
    const c = await classify(V, k.text);
    const ganz = c.status === 'ganz';
    // „teile“ zählt hier nicht als vorhanden: Laute und Silben werden nie zusammengesetzt (5.4 Nr. 5)
    // gebraucht: Soll-Form (5.2), Text der Daten, oder ein Text der Zuordnung, der keine bloße Schreibvariante ist. Die Zuordnung enthält auch
    // Varianten, die nur die Hörprobe braucht („Mm“, „Maaa“, „Ommm“): sie zählen weder als fehlend noch als eingeplant.
    const gebraucht = k.quellen.some((q) => q === 'soll' || q === 'daten') || (k.quellen.indexOf('zuordnung') >= 0 && (k.klasse === 'gedehnt' || k.quellen.indexOf('variante') < 0));
    const z = { text: k.text, klasse: k.klasse, art: k.art, key: k.key, quellen: k.quellen, gebraucht, vorhanden: ganz, nurTeile: c.status === 'teile', status: ganz ? status(k.text) : null, pegelDb: A.PEGEL_DB[k.text] || 0 };
    if (ganz && opts.pegel && /^(laut|silbe|teil|gedehnt)$/.test(k.klasse)) z.messung = misse(V, map, k.text, root, cache);
    zeilen.push(z);
  }
  // Varianten, die es nicht gibt, sind „nie gebraucht“: nicht aufführen, nicht als fehlend zählen
  const sichtbar = zeilen.filter((z) => z.gebraucht || z.vorhanden);
  const keyOf = (x) => (typeof x === 'string' ? x : x.key);
  const da = (t) => { const z = zeilen.find((x) => x.text === t); return !!(z && z.vorhanden); };
  const hat = (key, art) => !!(A.ZUORDNUNG[key] && A.ZUORDNUNG[key][art] && A.ZUORDNUNG[key][art].length);
  // Stufenübersicht: was braucht jede Stufe (Laute l, Silben n, Wörter n), dazu gedehnte Verbindungen (g, Rutsche und Hilfe H3),
  // Teilverbindungen (t, 7a/7b) und gedehnte Wörter (g, Hilfe H3 ab 5a)? Ist es da?
  const stufen = D.STUFEN.map((st) => {
    const info = D.STUFEN_INFO[st];
    const it = info.items || {};
    const fehlt = [];
    let anzahl = 0, vorh = 0;
    const zaehle = (liste, art, name) => (liste || []).map(keyOf).forEach((k) => { anzahl++; if (hat(k, art)) vorh++; else fehlt.push(`${k} (${name})`); });
    zaehle(it.laute, 'l', 'laut');
    zaehle(it.silben, 'n', 'Silbe');
    zaehle(it.woerter, 'n', 'Wort');
    zaehle(it.quatsch, 'n', 'Quatschwort');
    zaehle(it.blitz, 'n', 'Blitzwort');
    zaehle(it.saetze, 'n', 'Satz');
    const sil = (k) => D.silben.find((x) => x.key === k) || { key: k, grapheme: [], struktur: '' };
    const extra = (keys, art) => {
      const f = keys.filter((k) => !hat(k, art));
      return { items: keys.length, vorhanden: keys.length - f.length, fehlt: f.length, fehltListe: f };
    };
    const silbenKeys = (it.silben || []).map(keyOf);
    const stopp = (k) => STOPP.indexOf(sil(k).grapheme[0]) >= 0;
    const gedehnt = extra(silbenKeys.filter((k) => !stopp(k)), 'g'); // gedehnte Verbindung (Rutsche, Hilfe H3): Dauerlaut + Selbstlaut, auch umgekehrte Silben (4b)
    const teil = extra(silbenKeys.filter(stopp), 't'); // Teilverbindung (7a, 7b): Stopp-Laut + gedehnter Selbstlaut
    const gedWort = extra((it.woerter || []).map((x) => (typeof x === 'string' ? D.woerter.find((w) => w.key === x) || { key: x } : x)).filter((x) => x.gedehnt).map(keyOf), 'g'); // gedehntes Wort (Hilfe H3 ab 5a), soweit die Daten eines vorsehen
    return { stufe: st, items: anzahl, vorhanden: vorh, fehlt: fehlt.length, fehltListe: fehlt, gedehnt, teil, gedehntWort: gedWort, ohneGedehnteVerbindung: gedehnt.fehlt };
  });
  const anleitung = [];
  for (const t of anleitungKandidaten(root)) {
    const c = await classify(V, t);
    anleitung.push({ text: t, status: c.status, quelle: ANLEITUNG.indexOf(t) >= 0 ? 'wunsch' : 'app' });
  }
  const zusammen = {};
  sichtbar.forEach((z) => {
    const s = zusammen[z.klasse] || (zusammen[z.klasse] = { gesamt: 0, vorhanden: 0, fehlt: 0, geprueft: 0, unsauber: 0, falsch: 0, ungeprueft: 0, varianten: 0 });
    if (!z.gebraucht) { s.varianten++; return; }
    s.gesamt++;
    if (z.vorhanden) { s.vorhanden++; s[z.status]++; } else s.fehlt++;
  });
  // Lücken nach 5.2 (Soll-Formen, die es nicht gibt): die Arbeitsliste für AP10
  const soll = (klasse, art, filter) => {
    const rows = zeilen.filter((z) => z.quellen.indexOf('soll') >= 0 && z.klasse === klasse && z.art === art && filter(z));
    return { gesamt: rows.length, vorhanden: rows.filter((z) => z.vorhanden).length, fehlt: rows.filter((z) => !z.vorhanden).map((z) => z.text), da: rows.filter((z) => z.vorhanden).map((z) => z.text) };
  };
  const ersteVok = (z) => z.key.slice(2);
  const luecken = {
    teilStopp: soll('teil', 't', (z) => /^s:[thpkdgb]/.test(z.key)),
    kvGedehntFWR: soll('silbe', 'g', (z) => /^s:[fwr]/.test(z.key)),
    vkNormal: soll('silbe', 'n', (z) => /^s:[aeiou][mlsn]$/.test(z.key)),
    vkGedehnt: soll('silbe', 'g', (z) => /^s:[aeiou][mlsn]$/.test(z.key)),
    kvNormalFWR: soll('silbe', 'n', (z) => /^s:[fwr][aeiou]$/.test(z.key)),
    kvNormalTHPK: soll('silbe', 'n', (z) => /^s:[thpk][aeiou]$/.test(z.key)),
    kvNormalDGB: soll('silbe', 'n', (z) => /^s:[dgb][aeiou]$/.test(z.key)),
  };
  void ersteVok;
  return { stand: new Date().toISOString().slice(0, 10), eintraege: V.info && V.info.count, zusammen, luecken, zeilen: sichtbar, stufen, anleitung, da };
}

const LUECKEN_TEXT = {
  teilStopp: 'Teilverbindungen t h p k d g b (Form „Taaa“)',
  kvGedehntFWR: 'KV gedehnt f w r (Form „Fffaaa.“, Hilfe H3 ab 5a)',
  vkNormal: 'VK normal m l s n (Form „Am“, Stufe 4b)',
  vkGedehnt: 'VK gedehnt (Form „Aaammm.“, Ü3 und Hilfe H3 in 4b)',
  kvNormalFWR: 'KV normal f w r (Form „Fa“)',
  kvNormalTHPK: 'KV normal t h p k (Form „Ta“)',
  kvNormalDGB: 'KV normal d g b (Form „Da“)',
};

function drucke(b, liste, nurFehlt) {
  const out = [];
  const all = !liste;
  const will = (n) => all || liste.indexOf(n) >= 0;
  out.push(`Bestandsliste Lese-Treppe (nur lesend), Stand ${b.stand}, Verzeichnis mit ${b.eintraege} Einträgen`);
  out.push('');
  out.push('Zusammenfassung (vorhanden = eigene ganze Aufnahme für genau diesen Text; Status laut LT.lesenAudio.STATUS;');
  out.push('„Varianten“ = weitere vorhandene Schreibweisen, die nicht gebraucht werden, aber trotzdem in die Hörprobe kommen):');
  Object.keys(b.zusammen).forEach((k) => {
    const s = b.zusammen[k];
    out.push(`  ${k.padEnd(8)} ${String(s.gesamt).padStart(4)} Texte: ${s.vorhanden} vorhanden (geprüft ${s.geprueft}, unsauber ${s.unsauber}, falsch ${s.falsch}, ungeprüft ${s.ungeprueft}), ${s.fehlt} fehlen, dazu ${s.varianten} Varianten`);
  });
  if (will('lücken') || will('luecken')) {
    out.push('');
    out.push('== Lücken nach Konzept 5.2 (Arbeitsliste für AP10; nichts davon wird zusammengesetzt) ==');
    Object.keys(b.luecken).forEach((k) => {
      const l = b.luecken[k];
      out.push(`  ${LUECKEN_TEXT[k]}: ${l.vorhanden} von ${l.gesamt} vorhanden${l.fehlt.length ? ', es fehlen ' + l.fehlt.length + ': ' + l.fehlt.join(' ') : ''}`);
    });
  }
  const abschnitt = (name, titel, klassen) => {
    if (!will(name)) return;
    out.push('');
    out.push('== ' + titel + ' ==');
    const rows = b.zeilen.filter((z) => klassen.indexOf(z.klasse) >= 0).filter((z) => !nurFehlt || !z.vorhanden);
    rows.forEach((z) => {
      const st = z.vorhanden ? 'da ' : z.nurTeile ? 'TEILE' : 'FEHLT';
      const extra = [z.vorhanden ? z.status : '', z.gebraucht ? '' : 'Variante', z.pegelDb ? 'Pegel ' + (z.pegelDb > 0 ? '+' : '') + z.pegelDb + ' dB' : '', z.messung ? `gemessen ${z.messung.rmsDb}/${z.messung.peakDb} dBFS` : ''].filter(Boolean).join(', ');
      out.push(`  [${st}] ${z.text.padEnd(14)} ${(z.key || '').padEnd(10)} ${z.art || ''}${extra ? '  ' + extra : ''}`);
    });
    if (!rows.length) out.push('  (keine)');
  };
  abschnitt('laute', 'Laute (einzeln, gedehnt)', ['laut']);
  abschnitt('silben', 'Silben (normal, gedehnt verbunden)', ['silbe']);
  abschnitt('teil', 'Teilverbindungen (Stopp-Laut + gedehnter Selbstlaut)', ['teil']);
  abschnitt('gedehnt', 'Gedehnte Wörter (Laut-Roboter 1b, Hilfe H3)', ['gedehnt']);
  abschnitt('woerter', 'Wörter', ['wort']);
  abschnitt('quatsch', 'Quatschwörter', ['quatsch']);
  abschnitt('saetze', 'Sätze', ['satz']);
  if (will('stufen')) {
    out.push('');
    out.push('== Benötigte Clips je Stufe ==');
    out.push('  Hauptclips: Laute gedehnt (l), Silben normal (n), Wörter normal (n). Dazu: g = gedehnte Verbindung (Rutsche, Hilfe H3),');
    out.push('  t = Teilverbindung (7a, 7b), gW = gedehntes Wort (Hilfe H3 ab 5a). Fehllisten stehen vollständig.');
    b.stufen.forEach((s) => {
      const teile = [];
      if (s.gedehnt.items) teile.push(`g ${s.gedehnt.vorhanden} von ${s.gedehnt.items}`);
      if (s.teil.items) teile.push(`t ${s.teil.vorhanden} von ${s.teil.items}`);
      if (s.gedehntWort.items) teile.push(`gW ${s.gedehntWort.vorhanden} von ${s.gedehntWort.items}`);
      out.push(`  Stufe ${s.stufe.padEnd(3)} ${String(s.vorhanden).padStart(3)} von ${String(s.items).padStart(3)} vorhanden, ${s.fehlt} fehlen${s.fehlt ? ': ' + s.fehltListe.join(', ') : ''}${teile.length ? ' | ' + teile.join(', ') : ''}`);
      if (s.gedehnt.fehlt) out.push(`      g fehlt: ${s.gedehnt.fehltListe.join(', ')}`);
      if (s.teil.fehlt) out.push(`      t fehlt: ${s.teil.fehltListe.join(', ')}`);
      if (s.gedehntWort.fehlt) out.push(`      gW fehlt: ${s.gedehntWort.fehltListe.join(', ')}`);
    });
  }
  if (will('anleitung') && !nurFehlt) {
    out.push('');
    out.push('== Anleitungssätze: vorhandene Aufnahmen, die sich wiederverwenden lassen ==');
    out.push('  (Wunschliste und kurze Anleitungs- und Lobsätze aus tests/voice-required.json, jeweils als ganze Aufnahme. App-Sätze stammen aus anderen Spielen:');
    out.push('   ob einer zur Lese-Treppe passt, entscheidet die Durchsicht von Hand.)');
    const ganz = b.anleitung.filter((x) => x.status === 'ganz');
    ganz.forEach((x) => out.push(`  [ganz ${x.quelle === 'app' ? 'App' : 'Wunsch'}] ` + x.text));
    out.push('  nur aus Teilen zusammensetzbar: ' + (b.anleitung.filter((x) => x.status === 'teile').map((x) => x.text).join(' | ') || '(keine)'));
    out.push('  fehlen (Kandidaten für AP10): ' + (b.anleitung.filter((x) => x.status === 'fehlt' && x.quelle === 'wunsch').map((x) => x.text).join(' | ') || '(keine)'));
  }
  return out.join('\n');
}

module.exports = { bestand, drucke, kandidaten, ladeDaten, lautFormen, silbeFormen, vkFormen, wortGedehnt, anleitungKandidaten, ANLEITUNG };

if (require.main === module) {
  (async () => {
    const args = {};
    process.argv.slice(2).forEach((a) => { if (a.startsWith('--')) { const i = a.indexOf('='); args[i < 0 ? a.slice(2) : a.slice(2, i)] = i < 0 ? true : a.slice(i + 1); } });
    const b = await bestand({ pegel: !!args.pegel, index: args.index && path.resolve(args.index) });
    if (args.json) { const o = Object.assign({}, b); delete o.da; console.log(JSON.stringify(o, null, 1)); return; }
    console.log(drucke(b, args.liste ? String(args.liste).split(',') : null, !!args.fehlt));
  })().catch((e) => { console.error(e); process.exit(2); });
}
