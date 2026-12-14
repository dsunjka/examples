/* Prüfung der Verb-Daten der „Zeitreise der Verben“ (js/games/klasse4/verben-daten.js) – ohne Browser:  node tests/lint-verben.js
   1. Unabhängiger Regelkonjugator (tests/lib/verben-regeln.js) erzeugt für schwache Verben alle Formen; die Tabelle muss übereinstimmen.
   2. Starke und unregelmäßige Verben: zweite, getrennt geschriebene Liste + Endungsregeln müssen zur Tabelle passen (alle zwölf Formen,
      Partizip II, Hilfsverb, Typ).
   3. Abgleich mit dem Wiktionary-Datensatz (tests/lib/verben-online.json): Präteritum, Partizip II, Hilfsverb, Stamm mit Vokalwechsel.
   4. Trennbare Verben: Vorsilbe in der festen Liste, Formen = Grundverb, Partizip II = Vorsilbe + Partizip des Grundverbs; untrennbare/„-ieren“: ohne ge-.
   5. Satzrahmen: Verb vorhanden, Rest ohne Zeitwörter/Besitz/„sich“, Bewegung → Richtungsangabe (sein), mindestens zwei Rahmen je Verb, keine Dopplungen.
   Rückgabe: 0 bei Erfolg, 1 bei Fehlern.  Als Modul: require('./lint-verben').run() → { bad, info }. */
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const R = require('./lib/verben-regeln');
const ROOT = path.resolve(__dirname, '..');

function load() {
  const win = { LT: { k4: {} } };
  vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'js/games/klasse4/verben-daten.js'), 'utf8'), { window: win }, { filename: 'verben-daten.js' });
  return win.LT.k4.vd;
}

/* zweite Quelle für die Hilfsverben der trennbaren und der schwachen Verben (getrennt von der Tabelle getippt): alle anderen haben „haben“ */
const SEIN_WEAK = ['wandern', 'reisen', 'klettern', 'aufwachen'];
const SEIN_SEP = ['einsteigen', 'aussteigen', 'aufstehen', 'mitkommen', 'ankommen', 'zurückkommen', 'aufwachen', 'einschlafen', 'losfahren', 'abfahren', 'hinfallen', 'weggehen'];
const PREFIXES = ['ab', 'an', 'auf', 'aus', 'ein', 'fern', 'hin', 'los', 'mit', 'nach', 'vor', 'weg', 'zu', 'zurück'];
const UNTRENN = ['be', 'ver', 'er', 'ent', 'zer'];
/* Wörter, die in einem Satzrahmen nichts zu suchen haben: sie legen die Zeit fest oder passen nicht zu jeder Person */
const ZEITWORT = /\b(gestern|heute|morgen|jetzt|gerade|bald|später|früher|vorhin|vorgestern|übermorgen|nie|immer|oft|manchmal|schon|noch|bereits|dann|danach|zuerst|abends|morgens|nachts|damals|neulich|einst|sich|mich|dich|mein\w*|dein\w*|sein\w*|ihr\w*|unser\w*|euer\w*)\b/i;
const DIRECTION = /(^| )(nach|zu|zum|zur|in den|in die|in das|ins|über|durch|auf den|auf die|auf das|auf einen|an den|an die|ans)( |$)/;
const MOTION_SEIN = ['gehen', 'kommen', 'laufen', 'fahren', 'schwimmen', 'fliegen', 'springen', 'rennen', 'wandern', 'reisen', 'klettern', 'steigen', 'fallen', 'sinken', 'mitkommen', 'ankommen', 'zurückkommen', 'hinfallen', 'weggehen', 'einsteigen', 'aussteigen'];
const PHRASE_SUBJ_OK = /^[a-zäöüßA-ZÄÖÜ ]+$/;

function run() {
  const VD = load();
  const bad = [];
  const info = {};
  const err = (m) => bad.push(m);
  const online = JSON.parse(fs.readFileSync(path.join(__dirname, 'lib/verben-online.json'), 'utf8')).verben;
  const letters = /^[a-zäöüß]+$/;
  const seen = new Set();
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  info.verbs = VD.VERBS.length;
  info.typ = {};
  info.f = {};
  info.pre = 0;
  info.onlineChecked = 0;
  VD.VERBS.forEach((v) => {
    const id = v.inf;
    info.typ[v.typ] = (info.typ[v.typ] || 0) + 1;
    info.f[v.f] = (info.f[v.f] || 0) + 1;
    if (seen.has(id)) err('Verb doppelt: ' + id);
    seen.add(id);
    if (!letters.test(id) || !/en$|ern$|eln$/.test(id) && !['sein', 'tun'].includes(id)) err('Grundform ungewöhnlich: ' + id);
    if (!['schwach', 'stark', 'gemischt'].includes(v.typ)) err(id + ': Typ ' + v.typ);
    if (!['h', 's', 'b'].includes(v.aux)) err(id + ': Hilfsverb ' + v.aux);
    if (![1, 2, 3].includes(v.f)) err(id + ': Häufigkeit');
    if (v.pr.length !== 6 || v.pt.length !== 6) err(id + ': Formenzahl');
    [].concat(v.pr, v.pt, [v.pii]).forEach((x) => { if (x !== null && !letters.test(x)) err(`${id}: Zeichen in Form „${x}“`); });
    /* --- unabhängige Formen --- */
    const pre = v.pre || '';
    let c;
    try { c = R.conj(id, { pre, kind: v.kind }); } catch (e) { err(id + ': kein unabhängiger Vergleich möglich (' + e.message + ')'); return; }
    if (!same(v.pr, c.pr)) err(`${id}: Präsens ${v.pr.join(' ')} ≠ Regelformen ${c.pr.join(' ')}`);
    if (!same(v.pt, c.pt)) err(`${id}: Präteritum ${v.pt.join(' ')} ≠ Regelformen ${c.pt.join(' ')}`);
    if (v.pii !== c.pii) err(`${id}: Partizip II ${v.pii} ≠ ${c.pii}`);
    /* Typ */
    const base = pre ? id.slice(pre.length) : id;
    const isStrongList = !!(R.SECOND[base] || R.FULL[base]);
    const wantTyp = !isStrongList ? 'schwach' : R.FULL[base] ? 'gemischt' : /e$/.test(R.SECOND[base][1]) ? 'gemischt' : 'stark';
    if (v.typ !== wantTyp) err(`${id}: Typ ${v.typ}, erwartet ${wantTyp}`);
    /* Hilfsverb */
    let wantAux;
    if (pre) wantAux = SEIN_SEP.includes(id) ? 's' : 'h';
    else if (R.FULL[id]) wantAux = R.FULL[id].aux;
    else if (R.SECOND[id]) wantAux = R.SECOND[id][3];
    else wantAux = SEIN_WEAK.includes(id) ? 's' : 'h';
    if (v.aux !== wantAux) err(`${id}: Hilfsverb ${v.aux}, erwartet ${wantAux}`);
    /* Partizip-Gestalt */
    if (pre) {
      info.pre++;
      if (!PREFIXES.includes(pre)) err(`${id}: Vorsilbe ${pre} nicht in der Liste`);
      if (!id.startsWith(pre)) err(`${id}: beginnt nicht mit der Vorsilbe ${pre}`);
      if (!v.pii.startsWith(pre)) err(`${id}: Partizip beginnt nicht mit der Vorsilbe`);
      if (UNTRENN.some((u) => base.startsWith(u) && !['bereiten'].includes(base) && base !== 'erleben')) err(`${id}: Grundverb sieht untrennbar aus`);
    }
    if (v.kind === 'u' && !UNTRENN.some((u) => id.startsWith(u))) err(`${id}: Zusatz „u“ ohne untrennbare Vorsilbe`);
    if (v.kind === 'i' && !/ieren$/.test(id)) err(`${id}: Zusatz „i“ ohne -ieren`);
    if (!pre && !v.kind && !/^ge/.test(v.pii)) err(`${id}: Partizip ohne ge-`);
    if (!pre && v.kind && /^ge/.test(v.pii) && !/^gewonn|^geb/.test(v.pii)) err(`${id}: Partizip mit ge- trotz Vorsilbe/-ieren`);
    if (!pre && !v.kind && UNTRENN.some((u) => id.startsWith(u)) && !['beißen', 'bellen', 'bekommen', 'beginnen', 'bitten', 'binden', 'basteln', 'baden', 'bauen', 'beißen', 'bleiben', 'bringen', 'brauchen', 'erleben'].includes(id) && /^(be|ver|er|ent|zer)/.test(id)) {
      err(`${id}: sieht untrennbar aus, aber ohne Zusatz „u“`);
    }
    /* du-Formen: „–“ nur wo zwei Schreibungen üblich sind */
    if (v.pt[1] === null && !(/(s|ß|x|z|sch)$/.test(v.pt[2]) && v.typ !== 'schwach')) err(`${id}: Präteritum-du fehlt ohne Grund`);
    if (v.pr[1] === null && id !== 'waschen') err(`${id}: Präsens-du fehlt ohne Grund`);
    if (v.pt[1] !== null && /(s|ß|x|z|sch)$/.test(v.pt[2]) && v.typ === 'stark') err(`${id}: Präteritum-du müsste „–“ sein`);
    /* Wiktionary */
    const o = online[id];
    if (o) {
      info.onlineChecked++;
      if (v.pt[2] !== o.p) err(`${id}: Präteritum ${v.pt[2]} ≠ Wiktionary ${o.p}`);
      if (v.pii !== o.pii) err(`${id}: Partizip II ${v.pii} ≠ Wiktionary ${o.pii}`);
      const au = v.aux === 'h' ? ['haben'] : v.aux === 's' ? ['sein'] : ['haben', 'sein'];
      if (v.aux === 'b' ? !(o.aux.includes('haben') && o.aux.includes('sein')) : !o.aux.includes(au[0])) err(`${id}: Hilfsverb ${v.aux} laut Wiktionary nicht möglich ${o.aux}`);
      if (v.aux !== 'b' && o.aux.length > 1) info.zweifachHilfsverb = (info.zweifachHilfsverb || []).concat(id + ' (' + v.aux + ')');
      const st = o.v || o.s;
      if (!['sein', 'haben', 'werden'].includes(id)) {
        if (!v.pr[2].startsWith(st)) err(`${id}: er-Form ${v.pr[2]} passt nicht zum Stamm ${st} (Wiktionary)`);
        if (v.pr[1] && !v.pr[1].startsWith(st)) err(`${id}: du-Form ${v.pr[1]} passt nicht zum Stamm ${st} (Wiktionary)`);
      }
      if (o.alt) {
        const altDu = o.alt.some((a) => /\(du\)/.test(a));
        if (altDu && v.pr[1] !== null && v.pt[1] !== null && !['sein', 'werden'].includes(id)) err(`${id}: Wiktionary nennt Alternativformen ${o.alt.join(' / ')}, die du-Formen müssten „–“ sein`);
      }
    } else if (isStrongList && !pre && !v.kind || (isStrongList && !pre && v.kind)) err(`${id}: nicht im Wiktionary-Abgleich`);
  });
  info.onlineVerbs = Object.keys(online).length;
  Object.keys(online).forEach((k) => { if (!VD.byInf.has(k)) err('Wiktionary-Eintrag ohne Verb in der Tabelle: ' + k); });

  /* --- Formen, die zu zwei Verben gehören (Hinweis für die Grundform-Aufgabe: dort zählt nur, dass die falschen Antworten die Form nicht enthalten) --- */
  const formMap = new Map();
  VD.VERBS.forEach((v) => [].concat(v.pr, v.pt, [v.pii]).forEach((x) => { if (x) { if (!formMap.has(x)) formMap.set(x, new Set()); formMap.get(x).add(v.inf); } }));
  info.formen = formMap.size;

  /* --- Satzrahmen --- */
  info.zweifach = ['wandern', 'klettern', 'reisen', 'rennen', 'springen'].concat(VD.VERBS.filter((v) => v.aux !== 'b' && online[v.inf] && online[v.inf].aux.length > 1 && v.inf !== 'bekommen').map((v) => v.inf));
  info.frames = VD.FRAMES.length;
  const subjKeys = Object.keys(VD.SUBJ);
  const perVerb = {};
  const seenF = new Set();
  VD.FRAMES.forEach((f) => {
    const v = VD.byInf.get(f.inf);
    if (!v) { err('Satzrahmen für unbekanntes Verb ' + f.inf); return; }
    perVerb[f.inf] = (perVerb[f.inf] || 0) + 1;
    const key = f.inf + '|' + f.rest + '|' + f.subj;
    if (seenF.has(key)) err('Satzrahmen doppelt: ' + key);
    seenF.add(key);
    if (!subjKeys.includes(f.subj)) err(`${f.inf}: Subjektschlüssel ${f.subj}`);
    if (f.rest !== f.rest.trim() || / {2}/.test(f.rest) || /[.!?,;:]/.test(f.rest)) err(`${f.inf}: Rest „${f.rest}“ (Leerraum/Satzzeichen)`);
    if (!PHRASE_SUBJ_OK.test(f.rest)) err(`${f.inf}: Rest „${f.rest}“ (Zeichen)`);
    if (ZEITWORT.test(f.rest)) err(`${f.inf}: Rest „${f.rest}“ enthält ein Zeitwort/Besitzwort/„sich“`);
    if (/^[A-ZÄÖÜ]/.test(f.rest) === false && /^[a-zäöüß]/.test(f.rest) === false) err(`${f.inf}: Rest „${f.rest}“ beginnt seltsam`);
    /* Verben, bei denen die Quelle auch das andere Hilfsverb kennt (laufen, fahren, schwimmen, fliegen: „ist gelaufen“ bei Richtung, „hat Ski gelaufen“ ohne): nur mit Richtungsangabe */
    if (info.zweifach.includes(f.inf) && !DIRECTION.test(f.rest)) err(`${f.inf}: Rest „${f.rest}“ ohne Richtungsangabe (Hilfsverb sonst nicht eindeutig)`);
    const words = f.rest.split(' ').length;
    if (words > 7) err(`${f.inf}: Rest zu lang`);
  });
  VD.VERBS.forEach((v) => { if ((perVerb[v.inf] || 0) < 2) err(`${v.inf}: weniger als 2 Satzrahmen (${perVerb[v.inf] || 0})`); });
  info.framesPerVerb = Object.values(perVerb).reduce((a, b) => a + b, 0) / Object.keys(perVerb).length;
  /* Subjekte */
  Object.keys(VD.SUBJ).forEach((k) => VD.SUBJ[k].forEach(([s, p]) => {
    if (!(p >= 1 && p <= 6)) err('Subjekt-Person ' + s);
    if (/^(ich)$/.test(s) && p !== 1) err('ich ist Person 1');
    if (/^(du)$/.test(s) && p !== 2) err('du ist Person 2');
    if (/^(wir)$/.test(s) && p !== 4) err('wir ist Person 4');
    if (/^(ihr)$/.test(s) && p !== 5) err('ihr ist Person 5');
    if (/^(die |meine )/.test(s) && p !== 6 && !/(Katze|Sonne|Blume|Glocke)$/.test(s) && !/Hund$|Vogel$|Zug$|Boot$/.test(s)) err(`Subjekt ${s}: Mehrzahl erwartet`);
    if (/ und /.test(s) && p !== 6) err(`Subjekt ${s}: „und“ → Mehrzahl`);
    if (p === 6 && !/ und |^die |^meine /.test(s) && s !== 'sie') err(`Subjekt ${s}: Person 6 ohne Mehrzahlform`);
  }));
  /* Zeitangaben */
  Object.entries(VD.ADV).forEach(([t, l]) => l.forEach((a) => { if (!/^[A-ZÄÖÜ]/.test(a)) err('Zeitangabe klein: ' + a); }));
  ['Morgen', 'Bald', 'Nächste Woche', 'Im nächsten Jahr'].forEach((a) => { if (!VD.ADV.fut.includes(a)) err('Zukunft fehlt ' + a); });
  if (VD.ADV.pres.some((a) => VD.ADV.fut.includes(a) || VD.ADV.praet.includes(a))) err('Gegenwarts-Zeitangabe auch in anderer Zeit');
  if (VD.ADV.fut.some((a) => VD.ADV.praet.includes(a) || VD.ADV.perf.includes(a))) err('Zukunfts-Zeitangabe auch in der Vergangenheit');
  /* Häufigkeitsstufen und Schwierigkeit: je Typ Verben in mehreren Stufen */
  if ((info.f[1] || 0) < 40) err('zu wenige häufige Verben');
  return { bad, info };
}

module.exports = { run, load, SEIN_SEP, SEIN_WEAK, PREFIXES };

if (require.main === module) {
  const { bad, info } = run();
  console.log(`Verben: ${info.verbs} (Typ ${JSON.stringify(info.typ)}; Häufigkeit ${JSON.stringify(info.f)}; trennbar ${info.pre}); Formen ${info.formen}; Satzrahmen ${info.frames} (Ø ${info.framesPerVerb.toFixed(2)} je Verb)`);
  console.log(`Abgleich mit Wiktionary: ${info.onlineChecked} von ${info.onlineVerbs} Einträgen`);
  if (info.zweifachHilfsverb) console.log('Quelle nennt auch das andere Hilfsverb (nur mit Richtungsangabe abgefragt): ' + info.zweifachHilfsverb.join(', '));
  if (bad.length) { console.log(`\n${bad.length} Fehler:`); bad.slice(0, 80).forEach((b) => console.log('  ✗ ' + b)); process.exit(1); }
  console.log('\nIn Ordnung.');
}
