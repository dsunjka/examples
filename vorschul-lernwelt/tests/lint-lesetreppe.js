/* Prüfung der Wortlisten der Lese-Treppe ohne Browser:  node tests/lint-lesetreppe.js [--selbsttest] [--daten] [--streng]
   docs/LESEN-LERNEN-KONZEPT.md 4.10 (Kriterien für Silben- und Wortlisten), 4.3, 4.4, 6.5, AP1.
   Lädt js/data/lesen-daten.js in einer Node-vm (Objekt LT.lesenDaten) und prüft die Wortlisten mit den UNABHÄNGIGEN Regeln aus
   tests/lib/lesetreppe-regeln.js (eigene Graphem- und Silbenzerlegung, eigene Betonung, eigene Klangschrift, eigene Sperrliste):
     Graphem-Sätze je Stufe, Lauttreue, Silbenstruktur, Länge, unbetontes e, r nur am Silbenanfang, b/d/g nie am Ende, Sperrliste,
     Quatschwörter, Sätze (Stufe 10), Mindestmengen (4.10 Nr. 7 und AP1), Ablenker bildbar (verschieden, nie nur d/t, b/p, g/k),
     Teilmengen T1/T2, Aufnahme-Zuordnung gegen den Index (tools/voice-check.js, nur lesend).
   Aufrufe
     node tests/lint-lesetreppe.js                 Selbsttest der Regeln (Positiv-/Negativbeispiele, Mutationsprobe) + Daten
     node tests/lint-lesetreppe.js --selbsttest    nur der Selbsttest
     node tests/lint-lesetreppe.js --daten         nur die Daten
     node tests/lint-lesetreppe.js --wort=Nase,Rose --stufe=5b [--art=silbe]   einzelne Wörter gegen eine Stufe prüfen (Kandidatenliste)
     node tests/lint-lesetreppe.js --kandidaten=datei.txt --stufe=5b           ein Wort je Zeile
     --streng   fehlende Wortlisten sind ein Fehler (Standard: Hinweis, solange LT.lesenDaten noch keine Wortlisten enthält);
                ebenso 0 verglichene Zerlegungen/Betonungen oder 0 geprüfte Aufnahmen (Prüfung läuft ins Leere)
     --ue9      zu wenige Ü9-fähige Bildwörter je Stufe (Standard: Warnung, bis das Lexikon vor AP7 erweitert ist) sind ein Fehler
     --kandidatenliste   alle Texte ohne ganze Aufnahme ausgeben */
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const ROOT = path.resolve(__dirname, '..');
const R = require('./lib/lesetreppe-regeln');

/* ------------------------------------------------------------------ Daten laden */
function load() {
  const win = { LT: {} };
  win.window = win;
  const ctx = vm.createContext({ window: win, LT: win.LT, console });
  const f = 'js/data/lesen-daten.js';
  vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), ctx, { filename: f });
  return win.LT.lesenDaten || {};
}

/* ------------------------------------------------------------------ Normalisieren
   Gelesen wird die TATSÄCHLICHE Form der Daten (AP1), tolerant bei Namen, aber ohne stille Lücken:
     D.silben / D.woerter / D.quatschwoerter / D.blitz / D.saetze / D.quatschsaetze / D.laute / D.bild1b : Listen von Einträgen
   Ein Eintrag ist ein Objekt mit: key, Text (text|wort|silbe|…), stufe, bild, name, ue9, spaet,
     Zerlegung: zerlegung|z ({ g, s }) ODER grapheme (Wörter: Liste je Silbe, Silben: flach) + silben,
     Betonung: betonung (0-basiert, wie in den Daten) → stress (1-basiert),
     Aufnahme: D.audio[key] = { l|n|g|t: { 'Text': 1|0 } } → say/ton (bevorzugt Form n, 1 = ton).
   Dass wirklich verglichen und geprüft wurde, zählt der Lint mit (stat.verglichen, Aufnahme-Zahl); --streng macht 0 zum Fehler. */
const TEXTKEYS = ['text', 'wort', 'silbe', 'satz', 'w', 't', 's'];
const pick = (o, keys) => { for (const k of keys) if (o[k] !== undefined && o[k] !== null) return o[k]; return undefined; };
const ARTEN = { quatschsaetze: 'quatschsatz', quatschsatz: 'quatschsatz', silben: 'silbe', silbe: 'silbe', quatschsilben: 'quatschsilbe', quatschsilbe: 'quatschsilbe', woerter: 'wort', wort: 'wort', quatschwoerter: 'quatschwort', quatschwort: 'quatschwort',
  blitz: 'blitz', blitzwoerter: 'blitz', blitzwort: 'blitz', saetze: 'satz', satz: 'satz', laute: 'laut', laut: 'laut', bild1b: 'bild1b', hoer: 'bild1b', roboter: 'bild1b' };
const STANDARD_STUFE = { blitz: '9', satz: '10', quatschsatz: '10', bild1b: '1', laut: '1' };
const artVon = (k) => ARTEN[String(k).toLowerCase().replace(/[^a-z0-9]/g, '').replace('ö', 'oe')] || null;

function eintrag(e, art, stufe, quelle) {
  let o = e;
  if (typeof e === 'string') o = { text: e };
  else if (Array.isArray(e)) o = { text: e[0] };
  if (!o || typeof o !== 'object') return null;
  const text = pick(o, TEXTKEYS);
  if (typeof text !== 'string') return null;
  let z = pick(o, ['zerlegung', 'z']);
  // Form der Daten: Wörter { silben:[…], grapheme:[[…],…] }, Silben { grapheme:[…] }
  if (!z && Array.isArray(o.grapheme) && o.grapheme.length) {
    const flach = o.grapheme.some(Array.isArray) ? o.grapheme.reduce((a, g) => a.concat(g), []) : o.grapheme;
    z = { g: flach, s: Array.isArray(o.silben) ? o.silben : o.grapheme.some(Array.isArray) ? undefined : [text] };
  }
  const item = {
    id: o.id || quelle + ':' + text,
    key: o.key,
    stress: typeof o.betonung === 'number' && o.betonung >= 0 ? o.betonung + 1 : undefined,
    ue9: o.ue9,
    spaet: !!o.spaet,
    wahr: o.wahr,
    art: artVon(pick(o, ['art', 'typ', 'kind'])) || art,
    stufe: String(pick(o, ['stufe', 'st', 'stage']) !== undefined ? pick(o, ['stufe', 'st', 'stage']) : stufe !== undefined ? stufe : STANDARD_STUFE[artVon(pick(o, ['art', 'typ', 'kind'])) || art]),
    text,
    bild: pick(o, ['bild', 'emoji', 'e']) || undefined,
    name: !!pick(o, ['name', 'n']),
    echt: !!o.echt,
    say: o.say,
    ton: o.ton,
    t: o.t && /^T[12]$/.test(o.t) ? o.t : undefined,
  };
  if (z) item.zerlegung = Array.isArray(z) ? { g: z[0], s: z[1] } : { g: z.g || z.grapheme, s: z.s || z.silben };
  if (item.zerlegung && !Array.isArray(item.zerlegung.g)) delete item.zerlegung;
  if (o.name === undefined && item.art === 'wort' && /^(namen?|vorname)$/i.test(String(o.kategorie || o.kat || ''))) item.name = true;
  return item;
}

/** Sammelt alle Items aus LT.lesenDaten, ohne die Texte des Elternbereichs (guide, limits, ask, cards) */
function normalize(D) {
  const items = [];
  const extras = { blitz: [], sperr: [], teilmengen: {}, satzwoerter: [] };
  const SKIP = new Set(['guide', 'limits', 'ask', 'cards', 'coaching', 'eltern', 'grapheme', 'graphemSaetze', 'saetzeG', 'schwellen']);
  const leer = (v) => !v || (Array.isArray(v) ? !v.length : typeof v === 'object' && !Object.keys(v).length);
  const durch = (v, art, stufe, quelle) => {
    if (leer(v)) return;
    if (Array.isArray(v)) { v.forEach((e, k) => { const it = eintrag(e, art, stufe, quelle + '#' + k); if (it && it.art) items.push(it); }); return; }
    if (typeof v === 'object') Object.keys(v).forEach((k) => {
      if (/^T[12]$/.test(k)) return;
      const a2 = artVon(k);
      const sIdx = R.idx(k) >= 0;
      durch(v[k], a2 || art, sIdx ? k : stufe, quelle + '.' + k);
    });
  };
  Object.keys(D).forEach((k) => {
    if (SKIP.has(k)) return;
    const v = D[k];
    if (/sperr/i.test(k)) { (Array.isArray(v) ? v : [].concat((v && v.woerter) || [], (v && v.marken) || [])).forEach((x) => { if (typeof x === 'string') extras.sperr.push(x); }); return; }
    if (k === 'satzwoerter') { extras.satzwoerter = (v || []).map((x) => x.text).filter(Boolean); return; }
    if (/teilmenge/i.test(k)) { extras.teilmengen = v || {}; return; }
    if (k === 'items') { durch(v, null, undefined, 'items'); return; }
    const a = artVon(k);
    if (a) { durch(v, a, undefined, k); return; }
    if (/^stufen?$/i.test(k)) { // Stufe → Art → Liste
      Object.keys(v || {}).forEach((s) => durch(v[s], null, s, 'stufen.' + s));
    }
  });
  const gueltig = items.filter((it) => it.art);
  extras.blitz = extras.blitz.concat(gueltig.filter((x) => x.art === 'blitz').map((x) => x.text));
  return { items: gueltig, extras, ohneArt: items.length - gueltig.length };
}

/* ------------------------------------------------------------------ Aufnahme-Zuordnung (nur lesend)
   D.audio[key] = { l|n|g|t: { 'Text': 1|0 } }: je Item die bevorzugte Form (n, bei Hör-Wörtern g, bei Lauten l) als say/ton,
   dazu jede weitere Aufnahme, die die Daten als vorhanden (1) führen: sie muss der Index wirklich als „ganz“ kennen. */
const FORMEN = { bild1b: ['g', 'n'], laut: ['l', 'n', 'g', 't'] };
function zuordnen(items, audio) {
  let n = 0;
  items.forEach((it) => {
    const e = it.key && audio && audio[it.key];
    if (!e) return;
    const folge = FORMEN[it.art] || ['n', 'g', 't', 'l'];
    const form = folge.find((f) => e[f] && Object.keys(e[f]).length);
    if (!form) return;
    const texte = Object.keys(e[form]);
    const say = texte.find((t) => e[form][t] === 1) || texte[0];
    it.say = say;
    it.ton = e[form][say] === 1;
    it.aufnahmen = [{ say, ton: it.ton }];
    Object.keys(e).forEach((f) => Object.keys(e[f]).forEach((t) => { if (e[f][t] === 1 && t !== say) it.aufnahmen.push({ say: t, ton: true }); }));
    n++;
  });
  return n;
}
const kollabiert = (s) => String(s).toLowerCase().replace(/[^a-zäöüß]/g, '').replace(/(.)\1+/g, '$1');
async function pruefeAufnahmen(items) {
  const bad = [], warn = [], kandidaten = [];
  const mit = items.filter((x) => x.say);
  if (!mit.length) return { bad, warn, kandidaten, geprueft: 0, eintraege: 0 };
  const vc = require('../tools/voice-check');
  const { V } = vc.loadVoice();
  const cache = new Map();
  const klass = async (t) => { if (!cache.has(t)) cache.set(t, await vc.classify(V, t)); return cache.get(t); };
  let eintraege = 0;
  for (const it of mit) {
    // Der Aufnahmetext ist die Schreibweise der Aufnahme („Mmmaaa.“ für ma, „Iii“ für ie): gleich nach Zusammenziehen oder gleich nach Klangschrift
    const gleichText = kollabiert(it.say) === kollabiert(it.text) || kollabiert(R.klang(it.say)) === kollabiert(R.klang(it.text));
    if (!gleichText && it.art !== 'satz' && it.art !== 'bild1b') bad.push(`${it.id}: Aufnahmetext „${it.say}“ passt nicht zum Item „${it.text}“`);
    const ausdruecklichNein = it.ton === false || it.ton === 'nein' || it.ton === 0;
    for (const [k, a] of (it.aufnahmen || [{ say: it.say, ton: it.ton }]).entries()) {
      eintraege++;
      const c = await klass(a.say);
      const soll = a.ton === true || a.ton === 'ja' || a.ton === 'ganz' || a.ton === 1;
      if (soll && c.status !== 'ganz') bad.push(`${it.id}: als aufgenommen markiert, aber „${a.say}“ ist laut Index ${c.status}`);
      if (k === 0 && !soll && c.status === 'ganz' && ausdruecklichNein) warn.push(`${it.id}: „${a.say}“ gibt es als Aufnahme, ist aber als nicht aufgenommen markiert`);
      if (k === 0 && c.status !== 'ganz') kandidaten.push(a.say);
    }
  }
  return { bad, warn, kandidaten: Array.from(new Set(kandidaten)), geprueft: mit.length, eintraege };
}

/* ------------------------------------------------------------------ Lint über die Daten */
/** Material je Stufe (D.helfer.material) als Textlisten: ersetzt die Heimatstufe bei Teilmengen und Mindestmengen */
function materialTexte(D) {
  const out = {};
  if (!D || !D.helfer || typeof D.helfer.material !== 'function' || !Array.isArray(D.STUFEN)) return null;
  D.STUFEN.forEach((st) => {
    const m = D.helfer.material(st);
    out[st] = {};
    Object.keys(m).forEach((k) => { out[st][k] = (m[k] || []).map((x) => x.text); });
  });
  return out;
}

async function lint(D, opt = {}) {
  const { items, extras, ohneArt } = normalize(D || {});
  const echt = (() => { try { return new Set(require('./lib/lese-woerter.json').map((w) => w.toLowerCase())); } catch (e) { return null; } })();
  extras.echteWoerter = echt;
  extras.material = materialTexte(D);
  const res = { bad: [], warn: [], info: [], items, leer: !items.length };
  if (!items.length) {
    res.info.push('LT.lesenDaten enthält noch keine Wortlisten (Silben, Wörter, Sätze).');
    if (opt.streng) res.bad.push('keine Wortlisten in LT.lesenDaten');
    return res;
  }
  const zugeordnet = zuordnen(items, D.audio);
  const r = R.pruefeListe(items, extras, opt);
  res.bad.push(...r.bad); res.warn.push(...r.warn); res.stat = r.stat;
  res.info.push(`Zerlegung der Daten gegen die eigene verglichen: ${r.stat.verglichen.zerlegung} Items; Betonung verglichen: ${r.stat.verglichen.betonung} Items`);
  if (ohneArt) res.warn.push(`${ohneArt} Einträge ohne erkennbare Art wurden nicht geprüft`);
  res.geprueft = { zerlegung: r.stat.verglichen.zerlegung, betonung: r.stat.verglichen.betonung, aufnahmen: 0 };
  if (opt.aufnahmen !== false) {
    const a = await pruefeAufnahmen(items);
    res.bad.push(...a.bad); res.warn.push(...a.warn); res.kandidaten = a.kandidaten;
    res.geprueft.aufnahmen = a.geprueft;
    res.info.push(`Aufnahme-Zuordnung: ${a.geprueft} Items mit Text geprüft (${a.eintraege} Einträge gegen den Index), ${a.kandidaten.length} Texte ohne ganze Aufnahme (Kandidaten für AP10)`);
  }
  if (opt.streng) { // Prüfungen, die ins Leere laufen, sind selbst ein Fehler
    if (!res.geprueft.zerlegung) res.bad.push('Zerlegungsvergleich: 0 Items verglichen (Adapter liest die Zerlegung der Daten nicht)');
    if (!res.geprueft.betonung) res.bad.push('Betonungsvergleich: 0 Items verglichen (Adapter liest die Betonung der Daten nicht)');
    if (opt.aufnahmen !== false && !res.geprueft.aufnahmen) res.bad.push('Aufnahme-Prüfung: 0 Items geprüft (Adapter liest D.audio nicht)');
    if (!extras.material) res.bad.push('Material je Stufe (D.helfer.material) nicht lesbar: Teilmengen und Mindestmengen nur nach Heimatstufe geprüft');
  }
  return res;
}

/* ------------------------------------------------------------------ Selbsttest der Regeln */
/** Beispiele nach Konzept 4.4. [Text, Stufe, art] */
const POSITIV = [
  ...'Mama Oma Lama Limo Mimi Lola Lisa Salami lila Mona Lena Emu Uli Sofa Mofa Ufo Rosa Nora'.split(' ').map((w) => [w, '5a']),
  ...'Nase Rose Name'.split(' ').map((w) => [w, '5b']),
  ...'Mus mal los Wal Ruf nun im am um an in es Omas Lamas Sofas Limos Ufos Emil'.split(' ').map((w) => [w, '6']),
  ...'Tomate Papa Opa Kino Hase Hose Hut Foto Pilot Kamel Lupe Hupe'.split(' ').map((w) => [w, '7a']),
  ...'Dose Dino Banane Tuba Gabi'.split(' ').map((w) => [w, '7b']),
  ...'Eis Seil leise Maus Haus Auto Schaf Schule Fisch Tasche Wiese Biene Dach Buch ich Eule Heu neun'.split(' ').map((w) => [w, '8a']),
  ...'Blume Brot Flasche Film Wolf'.split(' ').map((w) => [w, '8b']),
  ...'ma mo la lo sa so si mi li'.split(' ').map((w) => [w, '3', 'silbe']),
  ...'am an im in um es en em el'.split(' ').map((w) => [w, '4b', 'silbe']),
  ...'ta to ti tu te ha ho hu pa po pi ka ko ki'.split(' ').map((w) => [w, '7a', 'silbe']),
  ...'da do di ga go ba bo'.split(' ').map((w) => [w, '7b', 'silbe']),
  ['lam', '6', 'quatschwort'], ['sol', '6', 'quatschwort'], ['nif', '6', 'quatschwort'],
  ['Ei', '8a'], ['Eis', '8a'],
  // Stufe 9 = G9: z j ä ö ü ß v pf, st/sp am Anfang, Doppelmitlaute (auch ck, tz), -er/-en/-el
  ...'Zebra Zelt Jacke Katze Käse Löwe Küken Vogel Pfau Stift Spinne Fuß Zwiebel Sonne Ball Affe Hammer Schnecke Wecker Roboter Tiger Esel Igel Besen'.split(' ').map((w) => [w, '9']),
];
/** Absichtlich falsche Wörter (Mutationsprobe, AP1): jedes muss auffallen. [Text, Stufe, Grund] */
const NEGATIV = [
  ['Melone', '5b', 'unbetontes e in der ersten Silbe'], ['Limonade', '7b', 'zu lang'], ['Telefon', '7a', 'unbetontes e'],
  ['Sonne', '5a', 'Doppelmitlaut'], ['Tor', '7a', 'r am Ende'], ['Hund', '8b', 'd am Ende'], ['Zahn', '5a', 'z und Dehnungs-h'],
  ['Tiger', '7b', 'r nach Selbstlaut, -er'], ['Boot', '8a', 'Doppel-Selbstlaut'], ['Baby', '7a', 'Fremdwort'], ['Nudel', '7b', 'Endung -el'],
  ['Stein', '8b', 'st am Anfang'], ['Mann', '6', 'Doppelmitlaut'], ['Rose', '5a', 'leises e vor 5b'], ['Korb', '7b', 'r und b am Ende'],
  ['Pizza', '7a', 'Fremdwort'], ['Jacke', '8b', 'ck'], ['Quatsch', '8a', 'qu'], ['Igel', '7b', 'Endung -el'], ['Regen', '7b', 'Endung -en'],
  ['Wolf', '6', 'zwei Mitlaute vor Stufe 8b'], ['Wiese', '7b', 'ie vor 8a'], ['Haus', '7b', 'au vor 8a'], ['Dose', '7a', 'd vor 7b'],
  ['Nase', '5a', 'leises e vor 5b'], ['Lamm', '5a', 'Doppelmitlaut und Struktur'], ['Kot', '6', 'Sperrliste (t, o, k vor 7a)'],
  ['Popo', '7a', 'Sperrliste'], ['Sofa', '3', 'Wort in Silbenstufe'], ['Ofen', '7a', 'Endung -en'],
  // Nachbesserung AP1: Hiatus, nicht eingeführte Grapheme in Stufe 9, Fremdwörter, Namen mit anderer Aussprache, unbetontes e
  ['Mais', '6', 'ai ist nicht eingeführt'], ['Marius', '6', 'Hiatus (Silbe ohne Anlaut mit Endlaut)'], ['Mia', '6', 'Hiatus'], ['Lea', '8b', 'Hiatus vor Stufe 9'],
  ['Stuhl', '9', 'Dehnungs-h'], ['Kuh', '9', 'Dehnungs-h'], ['Boot', '9', 'Doppel-Selbstlaut'], ['Ring', '9', 'ng'], ['Bank', '9', 'nk'], ['Fax', '9', 'x'],
  ['Quark', '9', 'qu'], ['Puzzle', '9', 'Fremdwort (klingt wie „Pasl“)'],
  ['Chip', '9', 'Fremdwort'], ['Video', '9', 'Fremdwort (v klingt wie w)'], ['Vase', '9', 'v klingt wie w'], ['Rene', '5b', 'Name mit anderer Aussprache (René)'],
  ['Gina', '7b', 'Name mit anderer Aussprache (Dschina)'], ['Sam', '6', 'Name mit anderer Aussprache'], ['Ramon', '6', 'Betonung auf der zweiten Silbe'],
  ['Delfin', '7b', 'unbetontes e in der ersten Silbe (Betonung auf -fin)'],
];
const NEGATIV_SILBE = [['am', '3', 'VK vor 4b'], ['ta', '4a', 't vor 7a'], ['mmo', '3', 'Doppelmitlaut'], ['ma', '8b', 'Silbe muss zu einsilbig bleiben (gültig!)']].slice(0, 3);

function selbsttest() {
  const bad = [];
  const t = (name, ok, detail) => { if (!ok) bad.push(name + (detail ? ': ' + detail : '')); };
  // Positiv
  POSITIV.forEach(([w, s, art]) => {
    const r = R.pruefeWort(w, s, { art: art || 'wort' });
    t(`Positivbeispiel „${w}“ (${s}) wird akzeptiert`, !r.bad.length, r.bad.join(' | '));
  });
  // Negativ
  NEGATIV.forEach(([w, s, grund]) => {
    const r = R.pruefeWort(w, s, { art: s === '3' ? 'silbe' : 'wort' });
    t(`Negativbeispiel „${w}“ (${s}: ${grund}) wird abgelehnt`, r.bad.length > 0);
  });
  NEGATIV_SILBE.forEach(([w, s, grund]) => t(`Negativbeispiel Silbe „${w}“ (${s}: ${grund}) wird abgelehnt`, R.pruefeWort(w, s, { art: 'silbe' }).bad.length > 0));
  // Zerlegung
  const z = (w) => R.analyse(w);
  t('Zerlegung „Schule“ = sch u l e', z('Schule').grapheme.join(' ') === 'sch u l e');
  t('Zerlegung „Eule“ = eu l e', z('Eule').grapheme.join(' ') === 'eu l e');
  t('Zerlegung „Fisch“ = f i sch', z('Fisch').grapheme.join(' ') === 'f i sch');
  t('Zerlegung „Biene“ = b ie n e', z('Biene').grapheme.join(' ') === 'b ie n e');
  t('Zerlegung „Jacke“ enthält ck', z('Jacke').grapheme.includes('ck'));
  t('Zerlegung „Ring“ enthält ng', z('Ring').grapheme.includes('ng'));
  t('Zerlegung „Quark“ beginnt mit qu', z('Quark').grapheme[0] === 'qu');
  t('Zerlegung „Zahn“ erkennt Dehnungs-h', z('Zahn').tokens.some((x) => x.art === 'dehnung'));
  t('Zerlegung „Ufo“: h in „Hase“ ist kein Dehnungs-h', !z('Hase').tokens.some((x) => x.art === 'dehnung'));
  t('Zerlegung „Mimi“ = m i m i', z('Mimi').grapheme.join(' ') === 'm i m i');
  t('Zerlegung „Sonne“ enthält nn', z('Sonne').grapheme.includes('nn'));
  t('Zerlegung „Boot“ enthält oo', z('Boot').grapheme.includes('oo'));
  const sil = (w) => R.analyse(w).silben.map((s) => s.muster).join('-');
  t('Silben „Limo“ KV-KV', sil('Limo') === 'KV-KV');
  t('Silben „Oma“ V-KV', sil('Oma') === 'V-KV');
  t('Silben „Salami“ KV-KV-KV', sil('Salami') === 'KV-KV-KV');
  t('Silben „Omas“ V-KVK', sil('Omas') === 'V-KVK');
  t('Silben „Blume“ KKV-KV', sil('Blume') === 'KKV-KV');
  t('Silben „Tasche“ KV-KV (sch ist ein Laut)', sil('Tasche') === 'KV-KV');
  t('Silben „Lampe“ KVK-KV', sil('Lampe') === 'KVK-KV');
  // Klang, Verwechslung
  t('d/t-Paar „Dose“/„Tose“ verwechselbar', R.verwechselbar('Dose', 'Tose'));
  t('b/p-Paar „Bo“/„po“ verwechselbar', R.verwechselbar('bo', 'po'));
  t('g/k-Paar „Gabi“/„Kabi“ verwechselbar', R.verwechselbar('Gabi', 'Kabi'));
  t('„ma“/„mo“ nicht verwechselbar', !R.verwechselbar('ma', 'mo'));
  t('„Tasche“/„Tusche“ nicht verwechselbar', !R.verwechselbar('Tasche', 'Tusche'));
  t('zwei Unterschiede d/t + b/p sind nicht „nur“ d/t', !R.verwechselbar('Dabo', 'Tapo'));
  t('„Ei“ und „ei“ klingen gleich', R.gleichKlingend('Ei', 'ei'));
  t('„Lamm“ und „Lam“ klingen gleich', R.gleichKlingend('Lamm', 'Lam'));
  t('„Rad“ und „Rat“ klingen gleich (Auslautverhärtung)', R.gleichKlingend('Rad', 'Rat'));
  t('„Mal“ und „Mahl“ klingen gleich', R.gleichKlingend('Mal', 'Mahl'));
  t('„ma“ und „mo“ klingen verschieden', !R.gleichKlingend('ma', 'mo'));
  t('m/n: „Mama“/„Nana“ nur m/n verschieden? (zwei Stellen: nein)', !R.nurMN('Mama', 'Nana') && R.nurMN('Mama', 'Nama'));
  // Sperrliste
  t('Sperrliste erkennt „Pipi“, „Kaka“, „Lego“', R.sperrwort('Pipi') && R.sperrwort('Kaka') && R.sperrwort('Lego'));
  t('Sperrliste erkennt Gleichklang „Popo“ ~ „Pobo“? nein, aber „Poppo“ ja', !R.sperrwort('Mama') && R.sperrwort('Poppo'));
  // Ablenker
  const mk = (text, stufe, art = 'silbe') => ({ id: text, text, stufe, art });
  const KV = R.KV_ALLE.map((s) => mk(s, '4a'));
  t('Ablenker für „ma“ in 4a bildbar (anderer Selbstlaut, anderer Mitlaut)', !!R.ablenker(KV[0], KV, 2));
  t('Ablenker: bei zwei Silben nicht bildbar', !R.ablenker(mk('ma', '3'), [mk('ma', '3'), mk('mo', '3')], 2));
  t('Ablenker: nur d/t-Verwechslung zählt nicht', !R.ablenker(mk('da', '7b'), [mk('da', '7b'), mk('ta', '7b'), mk('do', '7b')], 2));
  const VK = ['am', 'an', 'im', 'in', 'um', 'em', 'en', 'el', 'es'].map((s) => mk(s, '4b'));
  t('Ablenker für „am“ (4b) enthalten die gedrehte Silbe', (() => { const r = R.ablenker(VK[0], KV.concat(VK), 2); return !!r && r.some((x) => x.text === 'ma'); })());
  t('Ablenker für „am“ (4b) ohne „ma“ im Pool nicht bildbar', !R.ablenker(VK[0], VK.concat(KV.filter((k) => k.text !== 'ma')), 2));
  t('ab Stufe 6 sind drei Ablenker verlangt', !R.ablenker(mk('Mus', '6', 'wort'), [mk('Mus', '6', 'wort'), mk('mal', '6', 'wort'), mk('los', '6', 'wort'), mk('Wal', '6', 'wort')].slice(0, 3), 3));
  // Sätze
  const ctx = { blitz: new Set(['ist', 'und', 'ein', 'der', 'die', 'das', 'im', 'am', 'ich']), woerter: new Map([['mama', 'Mama'], ['oma', 'Oma'], ['lea', 'Lea'], ['auto', 'Auto'], ['uli', 'Uli'], ['momo', 'Momo'], ['rosen', 'Rosen'], ['lila', 'lila']]) };
  ['Mama ruft Lea.', 'Oma malt lila Rosen.', 'Wo ist Momo?', 'Uli hat ein rotes Auto.'].forEach((s) => t(`Satz „${s}“ wird akzeptiert`, !R.pruefeSatz(s, ctx).length, R.pruefeSatz(s, ctx).join(' | ')));
  ['mama ruft Lea.', 'Mama ruft Lea', 'Mama ruft lea.', 'Mama ruft Hund.', 'Oma .', 'Mama ruft Lea , Oma und Uli.'].forEach((s) => t(`Satz „${s}“ wird abgelehnt`, R.pruefeSatz(s, ctx).length > 0));
  // Liste: Mindestmengen, Bild/Name, Doppelungen
  const kleine = [mk('ma', '3'), mk('mo', '3'), mk('la', '3'), mk('lo', '3')];
  const rl = R.pruefeListe(kleine, {}, {});
  t('zu kleine Liste verletzt die Mindestmengen', rl.bad.some((b) => /Mindestumfang/.test(b)));
  const rb = R.pruefeListe([{ id: 'a', text: 'Mama', stufe: '5a', art: 'wort' }], {}, { mindest: false, ablenker: false });
  t('Wort ohne Bild und ohne Name wird abgelehnt (Nr. 5)', rb.bad.some((b) => /ohne Bild/.test(b)));
  const rd = R.pruefeListe([{ id: 'a', text: 'Mama', stufe: '5a', art: 'wort', name: true }, { id: 'b', text: 'Mama', stufe: '5a', art: 'wort', name: true }], {}, { mindest: false, ablenker: false });
  t('doppeltes Wort wird erkannt', rd.bad.some((b) => /doppelt/.test(b)));
  const rq = R.pruefeListe([{ id: 'q', text: 'Mama', stufe: '6', art: 'quatschwort' }], { echteWoerter: new Set(['mama']) }, { mindest: false, ablenker: false });
  t('Quatschwort, das ein echtes Wort ist, wird abgelehnt', rq.bad.some((b) => /echtes Wort/.test(b)));
  const rz = R.pruefeListe([{ id: 'z', text: 'Mama', stufe: '5a', art: 'wort', name: true, zerlegung: { g: ['m', 'a', 'm', 'a'], s: ['ma', 'ma'] } }], {}, { mindest: false, ablenker: false });
  t('richtige Zerlegung der Daten wird nicht beanstandet', !rz.bad.length, rz.bad.join(' | '));
  const rz2 = R.pruefeListe([{ id: 'z', text: 'Schule', stufe: '8a', art: 'wort', name: true, zerlegung: { g: ['s', 'c', 'h', 'u', 'l', 'e'], s: ['schu', 'le'] } }], {}, { mindest: false, ablenker: false });
  t('falsche Graphem-Zerlegung der Daten wird beanstandet', rz2.bad.some((b) => /Graphem-Zerlegung/.test(b)));
  const rt = R.pruefeListe([mk('ma', '3'), mk('mo', '3')], { teilmengen: { 3: { T1: ['ma', 'xx'], T2: ['ma', 'mo'] } } }, { mindest: false, ablenker: false });
  t('Teilmenge mit fremdem Element wird beanstandet', rt.bad.some((b) => /xx/.test(b)));
  // ---- Nachbesserung AP1: Grapheme, Hiatus, Klang, Betonung, Material
  t('Zerlegung „Mais“ = m ai s (ai ist EIN Graphem)', z('Mais').grapheme.join(' ') === 'm ai s');
  t('Zerlegung „Mayo“ enthält ay, „Hey“ enthält ey', z('Mayo').grapheme.includes('ay') && z('Hey').grapheme.includes('ey'));
  t('Silben „Mais“ = eine Silbe KVK (nicht Ma-is)', sil('Mais') === 'KVK');
  t('„Ei“ allein ist ab 8a ein Wort, in 5a nicht', !R.pruefeWort('Ei', '8a', { art: 'wort' }).bad.length && R.pruefeWort('Ei', '5a', { art: 'wort' }).bad.length > 0);
  t('Hiatus „Lea“ ist in Stufe 10 (Satzwort) erlaubt', !R.pruefeWort('Lea', '10', { art: 'satzwort' }).bad.length);
  t('G9 ist geschlossen: ck/tz zählen zu den Doppelmitlauten (Jacke, Katze), Dehnungs-h nicht', !R.pruefeWort('Jacke', '9', { art: 'wort' }).bad.length && R.pruefeWort('Zahn', '9', { art: 'wort' }).bad.length > 0);
  t('Betonung wird übernommen: Delfin mit stress 1 ist formal ok, mit stress 2 nicht', !R.pruefeWort('Delfin', '7b', { art: 'wort', stress: 1 }).bad.length && R.pruefeWort('Delfin', '7b', { art: 'wort', stress: 2 }).bad.length > 0);
  t('Sperrliste kennt „Muschi“; „nuschi“ ist NAH (m/n), „gola“ ~ „Cola“ (g/k), „Mama“ nicht', R.sperrwort('Muschi') && R.sperrNah('nuschi') === 'muschi' && R.sperrNah('gola') === 'cola' && !R.sperrNah('Mama'));
  t('Quatschwort mit Silbe „sau“ oder „po“ wird abgelehnt', R.pruefeWort('sauma', '8a', { art: 'quatschwort' }).bad.length > 0 && R.pruefeWort('tapo', '7a', { art: 'quatschwort' }).bad.length > 0);
  t('Quatschwort nah an Sperrwort wird abgelehnt (nuschi, gola)', R.pruefeWort('nuschi', '8a', { art: 'quatschwort' }).bad.length > 0 && R.pruefeWort('gola', '7b', { art: 'quatschwort' }).bad.length > 0);
  // Quatschwort klingt wie ein echtes Wort (Klangschrift, ohne Vokallänge und Doppelmitlaut)
  ['lam', 'krum', 'dril', 'grim', 'mul', 'sol'].forEach((q) => {
    const r = R.pruefeListe([{ id: q, text: q, stufe: q.length > 3 ? '8b' : '6', art: 'quatschwort' }], {}, { mindest: false, ablenker: false });
    t(`Quatschwort „${q}“ klingt wie ein echtes Wort und wird abgelehnt`, r.bad.some((b) => /klingt wie ein echtes Wort/.test(b)));
  });
  const rn = R.pruefeListe([{ id: 'n', text: 'lim', stufe: '6', art: 'quatschwort' }], {}, { mindest: false, ablenker: false });
  t('ein echtes Quatschwort („lim“) wird nicht beanstandet', !rn.bad.length, rn.bad.join(' | '));
  // Quatschsätze: gleiche Regeln, nie doppelt zu einem gewerteten Satz
  const rqs = R.pruefeListe([{ id: 's1', text: 'Die Rose ist rot.', stufe: '10', art: 'satz' }, { id: 'q1', text: 'Die Rose ist rot.', stufe: '10', art: 'quatschsatz' },
    { id: 'q2', text: 'die Rose ist rot', stufe: '10', art: 'quatschsatz' }], { satzwoerter: [] }, { mindest: false, ablenker: false });
  t('Quatschsatz doppelt zu einem Satz oder mit Formfehlern wird abgelehnt', rqs.bad.some((b) => /auch als gewerteter Satz/.test(b)) && rqs.bad.some((b) => /Satzzeichen|Großbuchstaben/.test(b)));
  // Betonung der Daten gegen die eigene Regel
  const rbt = R.pruefeListe([{ id: 'b1', text: 'Kamel', stufe: '7a', art: 'wort', bild: '🐫', stress: 1 }], {}, { mindest: false, ablenker: false });
  t('falsche Betonung in den Daten (Kamel auf Silbe 1) wird beanstandet', rbt.bad.some((b) => /Betonung weicht ab/.test(b)));
  const rbt2 = R.pruefeListe([{ id: 'b1', text: 'Kamel', stufe: '7a', art: 'wort', bild: '🐫', stress: 2 }], {}, { mindest: false, ablenker: false });
  t('richtige Betonung wird gezählt und nicht beanstandet', !rbt2.bad.length && rbt2.stat.verglichen.betonung === 1, rbt2.bad.join(' | '));
  // Teilmengen gegen das Material der Stufe, nicht gegen die Heimatstufe
  const matItems = [mk('ma', '2'), mk('mo', '2'), mk('sa', '3'), mk('so', '3'), mk('na', '4a'), mk('no', '4a')];
  const mat = { 3: { silben: ['ma', 'mo', 'sa', 'so'] }, '4a': { silben: ['ma', 'mo', 'sa', 'so', 'na', 'no'] } };
  const o = { mindest: false, ablenker: false };
  const r1 = R.pruefeListe(matItems, { material: mat, teilmengen: { 3: { T1: ['ma', 'mo'], T2: ['ma', 'mo', 'sa'] } } }, o);
  t('Teilmenge aus dem Material einer späteren Stufe (ma in Stufe 3, Heimat 2) ist erlaubt', !r1.bad.length, r1.bad.join(' | '));
  const r2 = R.pruefeListe(matItems, { material: mat, teilmengen: { '4a': { T1: ['na', 'no'], T2: ['na', 'no', 'sa'] } } }, o);
  t('4a: T1 nur aus neuen Silben (na no) wird abgelehnt', r2.bad.some((b) => /nur Neues/.test(b)));
  const r3 = R.pruefeListe(matItems, { material: mat, teilmengen: { '4a': { T1: ['ma', 'na'], T2: ['ma', 'na', 'sa'] } } }, o);
  t('4a: T1 mit bekannter und neuer Silbe ist in Ordnung', !r3.bad.length, r3.bad.join(' | '));
  const r4 = R.pruefeListe(matItems, { material: mat, teilmengen: { 3: { T1: ['ma', 'zz'], T2: ['ma', 'zz', 'sa'] } } }, o);
  t('Teilmenge mit Element, das nicht im Material steht, wird abgelehnt', r4.bad.some((b) => /zz/.test(b)));
  const rs = R.pruefeListe([{ id: 'w1', text: 'Panda', stufe: '7b', art: 'wort', bild: '🐼', spaet: true }, { id: 'w2', text: 'Dose', stufe: '7b', art: 'wort', bild: '🥫' }],
    { material: { '7b': { woerter: ['Panda', 'Dose'] } }, teilmengen: { '7b': { T1: ['Dose'], T2: ['Dose', 'Panda'] } } }, o);
  t('schweres Wort (spaet) in T2 wird abgelehnt', rs.bad.some((b) => /schweres Wort/.test(b)));
  // Mindestmenge 3 + 4a zählt das Material (jede Silbe einmal), nicht die Heimatstufe
  const heim = []; ['ma', 'mo', 'la', 'lo'].forEach((x) => heim.push(mk(x, '2')));
  const matKV = { 3: { silben: R.KV_ALLE.filter((x) => x[0] !== 'n') }, '4a': { silben: R.KV_ALLE } };
  const rm = R.pruefeListe(heim, { material: matKV }, { ablenker: false });
  t('Mindestmenge „Silben 3 und 4a“ zählt das Material (20), nicht die Heimatstufe', rm.stat.zahlen.silbe34 === 20 && !rm.bad.some((b) => /Silben der Stufen 3 und 4a/.test(b)), String(rm.stat.zahlen.silbe34));
  // Ablenker: nie zwei Antworten mit demselben Bild (Mama/Frau)
  t('Ablenker: gleiches Bild (Mama/Frau 👩) ist nicht verträglich', !R.vertraeglich({ text: 'Mama', bild: '👩' }, { text: 'Frau', bild: '👩' }) && R.vertraeglich({ text: 'Mama', bild: '👩' }, { text: 'Papa', bild: '👨' }));
  // Aufnahme-Zuordnung: Adapter liest D.audio (bevorzugte Form n, 1 = ton)
  const zi = [{ id: 'a', key: 's:ma', text: 'ma', art: 'silbe' }, { id: 'b', key: 'g:m', text: 'm', art: 'laut' }, { id: 'c', key: 'x:y', text: 'xy', art: 'wort' }];
  const zn = zuordnen(zi, { 's:ma': { n: { 'Ma.': 1, Ma: 0 }, g: { 'Mmmaaa.': 1 } }, 'g:m': { l: { Mmm: 0 } } });
  t('Aufnahme-Zuordnung liest D.audio (2 Items zugeordnet, ton aus 1/0, weitere vorhandene Formen mitgeprüft)', zn === 2 && zi[0].say === 'Ma.' && zi[0].ton === true && zi[0].aufnahmen.length === 2 && zi[1].ton === false && !zi[2].say);
  // Adapter: Zerlegung, Betonung, ue9, spaet aus der tatsächlichen Datenform
  const ni = normalize({ woerter: [{ key: 'w:kamel', text: 'Kamel', silben: ['Ka', 'mel'], grapheme: [['k', 'a'], ['m', 'e', 'l']], betonung: 1, bild: '🐫', stufe: '7a', ue9: true, spaet: true }],
    silben: [{ key: 's:ma', text: 'ma', grapheme: ['m', 'a'], stufe: '3' }] }).items;
  t('Adapter liest Zerlegung und Betonung der Daten (silben/grapheme/betonung → zerlegung/stress)', ni[0].zerlegung && ni[0].zerlegung.g.join('') === 'kamel' && ni[0].zerlegung.s.join('-') === 'Ka-mel' && ni[0].stress === 2 && ni[0].ue9 === true && ni[0].spaet === true
    && ni[1].zerlegung && ni[1].zerlegung.s.join('') === 'ma');
  return bad;
}

/* ------------------------------------------------------------------ Hauptprogramm */
module.exports = { load, normalize, lint, selbsttest, pruefeAufnahmen, zuordnen, POSITIV, NEGATIV };

if (require.main === module) {
  (async () => {
    const args = Object.fromEntries(process.argv.slice(2).map((a) => { const [k, v] = a.replace(/^--/, '').split('='); return [k, v === undefined ? true : v]; }));
    if (args.wort || args.kandidaten) {
      const woerter = args.wort ? String(args.wort).split(',') : fs.readFileSync(args.kandidaten, 'utf8').split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
      const stufe = String(args.stufe || '5a');
      let n = 0;
      woerter.forEach((w) => {
        const r = R.pruefeWort(w, stufe, { art: args.art || 'wort' });
        const a = r.analyse;
        console.log(`${r.bad.length ? '✗' : '✓'} ${w}  [${a && a.silben ? a.silben.map((s) => s.muster).join('-') : '?'}; ${a ? a.grapheme.join(' ') : ''}]${r.bad.length ? '  ' + r.bad.map((b) => b.replace(/^.*?\): /, '')).join('; ') : ''}`);
        if (!r.bad.length) n++;
      });
      console.log(`${n} von ${woerter.length} passen zu Stufe ${stufe}.`);
      return;
    }
    let fehler = 0;
    if (!args.daten) {
      const bad = selbsttest();
      console.log(`Selbsttest der Regeln: ${bad.length ? bad.length + ' Fehler' : 'in Ordnung'}`);
      bad.forEach((b) => console.log('  ✗ ' + b));
      fehler += bad.length;
    }
    if (!args.selbsttest) {
      const res = await lint(load(), { streng: !!args.streng, ue9Streng: !!args.ue9 });
      res.info.forEach((i) => console.log('  · ' + i));
      if (res.stat) console.log('  · Zahlen: ' + JSON.stringify(res.stat.zahlen));
      if (res.warn.length) { console.log(`\n${res.warn.length} Warnungen:`); res.warn.slice(0, 40).forEach((w) => console.log('  ! ' + w)); }
      if (res.bad.length) { console.log(`\n${res.bad.length} Fehler:`); res.bad.slice(0, 200).forEach((b) => console.log('  ✗ ' + b)); }
      if (res.kandidaten && res.kandidaten.length) console.log(`\nTexte ohne ganze Aufnahme (Kandidaten für AP10): ${res.kandidaten.length}` + (args.kandidatenliste ? '\n' + res.kandidaten.join(' | ') : ' (Liste: --kandidatenliste)'));
      fehler += res.bad.length;
    }
    if (fehler) process.exit(1);
    console.log('\nIn Ordnung.');
  })().catch((e) => { console.error(e); process.exit(2); });
}
