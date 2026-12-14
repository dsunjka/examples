/* Prüfung der Inhalte der Forscherwelt ohne Browser:  node tests/lint-forscher.js
   Lädt Physik, Abbildungen und Inhalte in einer Node-vm und prüft:
   - Fragen: 4 Einheiten × 8 Stufen × 5 Fragen, genau EINE richtige Antwort, 1–3 falsche, keine doppelten Fragen oder Antworten, „Warum?“ und Tipp vorhanden,
     der Tipp verrät die Lösung nicht, Abbildungen existieren, Ausgewogenheit (Lage der richtigen Antwort nach dem Mischen, Länge der richtigen Antwort).
   - Texte (Karten, Fragen, Erklärungen, Tipps, Sammelkarten): keine Fehlvorstellungen (Sperrliste), Zahlen stimmen überein (340 m/s, 3 s ≈ 1 km, 23,4°, 230 V, 4,5 V),
     Tausenderpunkte statt Leerzeichen, keine Umschreibungen (ae/oe/ue/ss statt Umlaut/ß), keine alte Rechtschreibung.
   - Physik der Versuche gegen UNABHÄNGIGE Wahrheitstabellen (tests/lib/forscher-props.js): Stromkreis (alle Ringe), Magnete, Kompass, Jahreszeiten (alle 12 Stellungen), Saite, Echo,
     Kreislauf, Wetterstation, Zahlenaufgaben (≥ 1000), Mischen.
   Rückgabe 0 bei Erfolg, 1 bei Fehlern. */
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const ROOT = path.resolve(__dirname, '..');
const props = require('./lib/forscher-props');

function load() {
  const win = { LT: { util: {}, k4: { MAX_LEVEL: 8 } } };
  const ctx = vm.createContext({ window: win, console });
  ['forscher-sim.js', 'forscher-svg.js', 'forscher-daten.js', 'karten-daten.js'].forEach((f) => {
    const file = 'js/games/klasse4/' + f;
    vm.runInContext(fs.readFileSync(path.join(ROOT, file), 'utf8'), ctx, { filename: file });
  });
  return { FO: win.LT.k4.fo, cards: win.LT.k4.cardData };
}

/** Falsche Behauptungen, die in keinem Text (außer in falschen Antworten und im Fragetext) stehen dürfen */
const FEHLVORSTELLUNGEN = [
  [/im Sommer (ist|steht) die Erde (der Sonne )?(näher|dichter)/i, 'Sommer durch Nähe zur Sonne'],
  [/im Winter (ist|steht) die Erde (weiter|weit|ferner)/i, 'Winter durch Abstand'],
  [/Erde (ist|steht) im Winter (weiter|weit|ferner)/i, 'Winter durch Abstand'],
  [/weil die Erde (im Sommer )?(näher|dichter) an der Sonne (ist|steht)/i, 'Sommer durch Nähe'],
  [/Wolken (bestehen aus|sind) (reinem |unsichtbarem )?Wasserdampf/i, 'Wolken sind Wasserdampf'],
  [/Wasserdampf (ist|kann man) (sichtbar|sehen)/i, 'Wasserdampf ist sichtbar'],
  [/(Strom|Elektrizität) (wird|werden) (in der Lampe |im Verbraucher )?(verbraucht|aufgebraucht)/i, 'Strom wird verbraucht'],
  [/(Strom|Ladung) geht (in der Lampe )?verloren/i, 'Strom geht verloren'],
  [/Magnete? ziehen? (alle|jedes) Metalle?/i, 'Magnet zieht alle Metalle an'],
  [/Magnet(e)? zieht? (auch )?(Aluminium|Kupfer|Gold|Silber|Messing) an/i, 'Magnet zieht Aluminium/Kupfer an'],
  [/Kompass(nadel)? zeigt(e)? (zum|zur) (geografischen|geographischen)/i, 'Kompass zeigt zum geografischen Nordpol'],
  [/Schall ist schneller als (das )?Licht/i, 'Schall schneller als Licht'],
  [/Ohr (an|auf) (der|die|den) (Schiene|Gleis)/i, 'Ohr an die Schiene (nicht unbedenklich)'],
  [/Steckdose nur mit Erwachsenen/i, 'Steckdose nur mit Erwachsenen (Kinder: Finger weg)'],
  [/\b1 Sekunden\b/, 'Einzahl: 1 Sekunde'],
  [/Schall (breitet sich )?(auch )?im (Vakuum|leeren Raum|Weltall) aus/i, 'Schall im Vakuum'],
  [/Donner (kommt|ist) (früher|zuerst)/i, 'Donner vor Blitz'],
  [/der Blitz (ist|wird) lauter/i, 'Blitz ist lauter'],
  [/(?<!un)gleiche Pole ziehen sich an/i, 'gleiche Pole ziehen sich an'],
  [/\bungleiche Pole (stoßen|stossen) sich ab/i, 'ungleiche Pole stoßen sich ab'],
  [/Wasser (leitet|leiten) (den Strom )?nicht\b/i, 'Wasser leitet nicht'],
  [/(Holz|Glas|Gummi|Kunststoff|Plastik) leitet den Strom\b(?! nicht)/i, 'Nichtleiter leitet'],
  [/(Eisen|Kupfer|Metall) (ist ein )?Nichtleiter/i, 'Metall ist Nichtleiter'],
  [/Steckdose.{0,40}ungefährlich/i, 'Steckdose ist ungefährlich'],
  [/(unter|bei) (einem|dem) (einzelnen )?(Baum|Bäumen).{0,30}(sicher|Schutz)/i, 'Schutz unter dem Baum'],
  [/die Erde (ist|steht) (still|ruhig)/i, 'Erde steht still'],
  [/Sonne (geht|dreht sich|kreist)\b.*\bum die Erde/i, 'Sonne kreist um die Erde'],
  [/Mond (leuchtet|scheint) (von )?selbst/i, 'Mond leuchtet selbst'],
];
const UMSCHREIBUNGEN = /\b(fuer|ueber|koennen|koennte|muessen|waehrend|zurueck|Groesse|gross|grosse|Strasse|Fluesse|Loesung|moechte|natuerlich|Maedchen|Waerme|Stroemung|Saeule|Gewaesser|Aerger|Ueberblick|Kaefig|Buecher|Fuesse|schliesslich|heisst|heiss|weiss|Spass|Fuss|draussen|ausserdem|aeusser)\b/i;
const ALTE_SCHREIBUNG = /\b(daß|muß|muss(?=e)|Fluß|Schloß|Kuß|Faß|Roß|Haß|rauh|Stengel|Photo|Delphin|Mathematik-?Aufgabe)\b|\bdass?\b.*\bdaß\b/;

function texts(FO, cards) {
  const t = [];
  FO.UNITS.forEach((u) => {
    t.push({ where: u.id + ' Einleitung', text: u.blurb, own: true });
    u.cards.forEach((c, i) => t.push({ where: `${u.id} Karte ${i + 1}`, text: c.t + ' ' + c.text, own: true }));
    u.exps.forEach((e) => t.push({ where: `${u.id} Versuch ${e.id}`, text: e.title + ' ' + e.goal, own: true }));
    u.quiz.forEach((q) => {
      t.push({ where: q.id + ' Frage', text: q.q, own: false });
      t.push({ where: q.id + ' richtig', text: q.a, own: true });
      t.push({ where: q.id + ' Warum', text: q.why, own: true });
      t.push({ where: q.id + ' Tipp', text: q.tip, own: true });
      q.w.forEach((w, i) => t.push({ where: `${q.id} falsch ${i + 1}`, text: w, own: false }));
    });
  });
  ['f01', 'f02', 'f03', 'f04', 'f05', 'f06', 'f07', 'f08'].forEach((id) => { const c = cards.byId(id); if (c) t.push({ where: 'Karte ' + id, text: c.t + '. ' + c.f, own: true }); });
  return t;
}

function analyse(FO, cards, o = {}) {
  const bad = [];
  const norm = (s) => String(s).toLowerCase().replace(/[^a-zäöüß0-9]+/g, ' ').trim();
  const stat = { n: 0, perUnit: {}, longest: 0, shortest: 0, opts: { 2: 0, 3: 0, 4: 0 } };
  // ---- Aufbau
  if (FO.UNITS.length !== 4) bad.push('vier Einheiten erwartet');
  const ids = new Set(), qs = new Set();
  FO.UNITS.forEach((u) => {
    const per = {};
    u.quiz.forEach((q) => {
      stat.n++;
      per[q.lv] = (per[q.lv] || 0) + 1;
      if (ids.has(q.id)) bad.push('doppelte Kennung ' + q.id);
      ids.add(q.id);
      if (!/^[a-z]{2}[1-8][a-e]$/.test(q.id)) bad.push('Kennung ' + q.id);
      if (typeof q.a !== 'string' || !q.a.trim()) bad.push(q.id + ': richtige Antwort fehlt');
      if (!Array.isArray(q.w) || q.w.length < 1 || q.w.length > 3) bad.push(q.id + ': 1 bis 3 falsche Antworten erwartet (' + (q.w || []).length + ')');
      if (q.lv >= 3 && q.w.length < 2) bad.push(q.id + ': ab Stufe 3 mindestens zwei falsche Antworten');
      const all = [q.a].concat(q.w || []);
      const nn = all.map(norm);
      if (new Set(nn).size !== nn.length) bad.push(q.id + ': doppelte Antworten');
      if (all.some((x) => typeof x !== 'string' || !x.trim() || x.length > 110)) bad.push(q.id + ': Antwort leer oder zu lang');
      if (q.w.some((w) => norm(w) === norm(q.a))) bad.push(q.id + ': richtige Antwort steht unter den falschen');
      // keine Antwort ist reine Verneinung der anderen / „alle/keine der obigen“
      if (all.some((x) => /alle (genannten|oben)|keine der (obigen|genannten)|alles (davon|oben)/i.test(x))) bad.push(q.id + ': „alle/keine der Antworten“');
      const qn = norm(q.q);
      if (qs.has(qn)) bad.push('doppelte Frage ' + q.id + ': ' + q.q.slice(0, 40));
      qs.add(qn);
      if (!q.q || q.q.length < 12 || !/[?:.…)]$/.test(q.q.trim())) bad.push(q.id + ': Frage ohne Satzzeichen');
      if (!q.why || q.why.length < 30) bad.push(q.id + ': „Warum?“ fehlt oder zu kurz');
      if (!q.tip || q.tip.length < 12) bad.push(q.id + ': Tipp fehlt oder zu kurz');
      if (q.tip && norm(q.tip).includes(norm(q.a)) && norm(q.a).length >= 6) bad.push(q.id + ': Tipp verrät die Lösung');
      if (q.tip && q.tip === q.why) bad.push(q.id + ': Tipp = Erklärung');
      if (q.fig && FO.svgNames.indexOf(q.fig) < 0) bad.push(q.id + ': Abbildung ' + q.fig + ' fehlt');
      if (q.lv < 1 || q.lv > 8) bad.push(q.id + ': Stufe');
      // Länge
      const la = q.a.length, mx = Math.max(...all.map((x) => x.length)), mn = Math.min(...all.map((x) => x.length));
      if (la === mx && all.filter((x) => x.length === mx).length === 1) stat.longest++;
      if (la === mn && all.filter((x) => x.length === mn).length === 1) stat.shortest++;
      const key = q.id.slice(0, 2);
      stat.perUnit[key] = stat.perUnit[key] || { n: 0, longest: 0 };
      stat.perUnit[key].n++;
      if (la === mx && all.filter((x) => x.length === mx).length === 1) stat.perUnit[key].longest++;
      // Zahlen: „Wortformen“ mit Leerzeichen als Tausender
    });
    for (let lv = 1; lv <= 8; lv++) if (per[lv] !== 5) bad.push(`${u.id}: Stufe ${lv} hat ${per[lv] || 0} statt 5 Fragen`);
    if (u.quiz.length !== 40) bad.push(u.id + ': 40 Fragen erwartet');
    if (u.cards.length < 4 || u.cards.length > 5) bad.push(u.id + ': 4–5 Erklärkarten erwartet');
    u.cards.forEach((c, i) => {
      if (!c.figs || !c.figs.length) bad.push(`${u.id} Karte ${i + 1}: ohne Abbildung`);
      (c.figs || []).forEach((f) => { if (FO.svgNames.indexOf(f) < 0) bad.push(`${u.id} Karte ${i + 1}: Abbildung ${f} fehlt`); });
      if (c.text.length < 150 || c.text.length > 760) bad.push(`${u.id} Karte ${i + 1}: Länge ${c.text.length}`);
    });
    u.exps.forEach((e) => { if (!FO.exp && false) bad.push('Versuch'); });
  });
  // ---- Ausgewogenheit: Länge der richtigen Antwort (nicht verräterisch) und Lage nach dem Mischen
  const shareL = stat.longest / stat.n, shareS = stat.shortest / stat.n;
  if (shareL < 0.12 || shareL > 0.38) bad.push(`die richtige Antwort ist in ${(shareL * 100).toFixed(0)} % der Fragen die längste (erlaubt 12–38 %)`);
  if (shareS < 0.1 || shareS > 0.38) bad.push(`die richtige Antwort ist in ${(shareS * 100).toFixed(0)} % der Fragen die kürzeste (erlaubt 10–38 %)`);
  Object.entries(stat.perUnit).forEach(([k, v]) => { if (v.longest / v.n > 0.45) bad.push(`Einheit ${k}: richtige Antwort zu oft die längste (${v.longest} von ${v.n})`); });
  // Lage: FO.options mischt; über viele Würfe gleichmäßig auf alle Plätze, je Antwortzahl
  let rnd = 424242;
  const R = () => ((rnd = (rnd * 1664525 + 1013904223) % 4294967296) / 4294967296);
  const pos = { 2: [0, 0], 3: [0, 0, 0], 4: [0, 0, 0, 0] };
  FO.UNITS.forEach((u) => u.quiz.forEach((q) => { for (let i = 0; i < 60; i++) { const op = FO.options(q, R); pos[op.length][op.indexOf(q.a)]++; if (op.length < 2 || op.length > 4) bad.push(q.id + ': Anzahl der Antworten ' + op.length); } }));
  Object.entries(pos).forEach(([n, arr]) => { const tot = arr.reduce((a, b) => a + b, 0); if (tot) arr.forEach((c, i) => { if (Math.abs(c / tot - 1 / Number(n)) > 0.03) bad.push(`Lage der richtigen Antwort bei ${n} Antworten: Platz ${i + 1} hat ${(c / tot * 100).toFixed(1)} %`); }); });
  // Stufe 1–2: höchstens drei Antworten, ab Stufe 3 bis vier
  FO.UNITS.forEach((u) => u.quiz.forEach((q) => { const l = FO.options(q, R).length; if (q.lv <= 2 && l > 3) bad.push(q.id + ': zu viele Antworten für Stufe ' + q.lv); }));
  // ---- Texte
  const T = texts(FO, cards);
  T.forEach((t) => {
    if (!t.text) return;
    if (t.own) FEHLVORSTELLUNGEN.forEach(([re, name]) => { if (re.test(t.text)) bad.push(`${t.where}: Fehlvorstellung „${name}“ → ${t.text.slice(0, 70)}`); });
    if (UMSCHREIBUNGEN.test(t.text)) bad.push(`${t.where}: Umschreibung statt Umlaut/ß: ${t.text.match(UMSCHREIBUNGEN)[0]}`);
    if (ALTE_SCHREIBUNG.test(t.text)) bad.push(`${t.where}: alte Rechtschreibung: ${t.text.match(ALTE_SCHREIBUNG)[0]}`);
    if (/\d \d{3}(?!\d)/.test(t.text) && !/Uhr|Seite|Kapitel/.test(t.text)) bad.push(`${t.where}: Tausenderzahl mit Leerzeichen: ${t.text.match(/\d \d{3}/)[0]}`);
    if (/(\d{4,})(?!\d*[.,]\d)/.test(t.text.replace(/\d{4}\b/g, '')) && /\b\d{5,}\b/.test(t.text)) bad.push(`${t.where}: Zahl ohne Tausenderpunkt`);
    if (/  +|\s[,.;!?]|\s:(?!\s)|[,;]{2,}|\.\./.test(t.text.replace(/…/g, ''))) bad.push(`${t.where}: Leerzeichen/Zeichen: „${t.text.slice(0, 50)}“`);
    if (/[„“”"]/.test(t.text) && (t.text.match(/„/g) || []).length !== (t.text.match(/“/g) || []).length) bad.push(`${t.where}: Anführungszeichen nicht paarig`);
    if (/\b(\w+)\s+\1\b/i.test(t.text.replace(/\d/g, '')) && !/\b(der der|die die|das das|den den|dem dem|sie sie|wir wir|ein ein)\b/i.test(t.text) && !/(Mal|Hertz)/.test(t.text)) bad.push(`${t.where}: doppeltes Wort: ${t.text.match(/\b(\w+)\s+\1\b/i)[0]}`);
    if (/(?:^|[^A-Za-z])(Quatsch|doof|blöd|dumm)/.test(t.text)) bad.push(`${t.where}: unpassendes Wort`);
  });
  // ---- Zahlen stimmen überein (Karten, Fragen, Sammelkarten)
  const all = T.filter((t) => t.text).map((t) => ({ w: t.where, s: t.text }));
  const ownW = new Set(T.filter((t) => t.own).map((t) => t.where));
  all.filter((x) => ownW.has(x.w)).forEach(({ w, s }) => {
    // Schallgeschwindigkeit
    for (const m of s.matchAll(/([\d.]+)\s*(Meter pro Sekunde|m pro Sekunde|m\/s)/g)) {
      const v = Number(m[1].replace(/\./g, ''));
      if (v !== 340 && v !== 300000 && !/Licht/.test(s)) bad.push(`${w}: ${m[0]} (Schall: 340 m pro Sekunde)`);
    }
    for (const m of s.matchAll(/(\d+(?:,\d+)?)\s*Volt/g)) { if (!['230', '4,5', '1,5'].includes(m[1])) bad.push(`${w}: ${m[0]}`); }
    if (/Steckdose[^.]*?(\d+(?:,\d+)?) Volt/.test(s) && RegExp.$1 !== '230') bad.push(`${w}: Steckdose ≠ 230 Volt`);
    if (/Flachbatterie[^.]*?(\d+(?:,\d+)?) Volt/.test(s) && RegExp.$1 !== '4,5') bad.push(`${w}: Flachbatterie ≠ 4,5 Volt`);
    for (const m of s.matchAll(/(\d+(?:,\d+)?)\s*(Grad|°)/g)) {
      if (/Erdachse|Achse|geneigt|Neigung/.test(s) && /23/.test(m[1]) && m[1] !== '23,4') bad.push(`${w}: Neigung der Erdachse ${m[0]} (23,4 Grad)`);
    }
    // Blitz und Donner: n Sekunden ↔ k Kilometer im selben Satz
    s.split(/(?<=[.?!])\s+/).forEach((sent) => {
      const m = /(\d+) Sekunden[^.?!]*?(?:etwa |rund |ungefähr )?(\d+(?:,\d+)?) Kilometer/.exec(sent);
      if (m && /Gewitter|Blitz|Donner/.test(sent) && !/Je 3 Sekunden/.test(sent)) { const sec = Number(m[1]), km = Number(m[2].replace(',', '.')); if (Math.abs(sec / 3 - km) > 0.05) bad.push(`${w}: ${sec} Sekunden sind nicht ${km} Kilometer`); }
    });
    const hm = /\b(\d+) Stunden\b/.exec(s);
    if (hm && /Erde dreht sich|einmal (ganz )?herum|einmal um sich/.test(s) && hm[1] !== '24') bad.push(`${w}: die Erde braucht 24 Stunden für eine Drehung`);
  });
  // Karten und Quiz nennen dieselben Schlüsselzahlen
  const joined = all.map((x) => x.s).join(' ');
  [[/340 Meter pro Sekunde|340 m pro Sekunde/, 'Schall 340 m/s'], [/3 Sekunden/, '3 Sekunden ≈ 1 km'], [/23,4/, 'Neigung 23,4°'], [/230 Volt/, '230 Volt'], [/4,5 Volt/, '4,5 Volt']].forEach(([re, n]) => { if (!re.test(joined)) bad.push('Schlüsselzahl fehlt in den Texten: ' + n); });
  // Sammelkarten der Reihe f
  const fc = cards.CARDS.filter((c) => c.cat === 'f');
  if (fc.length !== 8) bad.push('Forscher-Labor: 8 Sammelkarten erwartet (' + fc.length + ')');
  fc.forEach((c) => { if (c.f.length < 100 || c.f.length > 220) bad.push(`Karte ${c.id}: Länge ${c.f.length}`); if (c.t.length > 18) bad.push(`Karte ${c.id}: Titel zu lang`); });
  stat.pos = pos;
  return { bad, stat };
}

function run() {
  const { FO, cards } = load();
  const out = [];
  const add = (name, bad, info) => out.push({ name, bad, info });
  const A = analyse(FO, cards);
  add('Inhalte', A.bad, `${A.stat.n} Fragen; richtige Antwort längste ${(A.stat.longest / A.stat.n * 100).toFixed(0)} % / kürzeste ${(A.stat.shortest / A.stat.n * 100).toFixed(0)} %`);
  const C = props.checkCircuit(FO.sim);
  add('Stromkreis (alle Ringe)', C.bad, C.n + ' Ringe');
  add('Magnete und Kompass', props.checkMagnet(FO.sim));
  add('Erde und Jahreszeiten (12 Stellungen)', props.checkEarth(FO.sim));
  add('Saite, Echo, Gewitter', props.checkSound(FO.sim));
  add('Wasserkreislauf (120 Reihenfolgen)', props.checkCycle(FO.sim));
  add('Wetterstation', props.checkStations(FO.sim));
  const G = props.checkGenerators(FO);
  add('Zahlenaufgaben (unabhängiger Rechner)', G.bad, JSON.stringify(G.total));
  add('Mischen', props.checkShuffle(FO));
  return out;
}

if (require.main === module) {
  const out = run();
  let fails = 0;
  out.forEach((o) => { console.log(`${o.bad.length ? '✗' : '✓'} ${o.name}${o.info ? ' – ' + o.info : ''}`); o.bad.slice(0, 40).forEach((b) => { console.log('    ' + b); }); fails += o.bad.length; });
  if (fails) { console.log(`\n${fails} Fehler.`); process.exit(1); }
  console.log('\nIn Ordnung.');
}
module.exports = { load, analyse, run, FEHLVORSTELLUNGEN };
