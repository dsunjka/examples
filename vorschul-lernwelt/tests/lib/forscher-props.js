/* Unabhängige Prüfer für die Forscherwelt (Klasse 4): eigene Wahrheitstabellen und eigene Rechner – NICHTS davon ist aus js/games/klasse4/forscher-*.js abgeleitet.
   Wird von tests/lint-forscher.js (Node) und tests/suites/forscher.js benutzt. Jede Funktion liefert eine Liste von Fehlermeldungen (leer = in Ordnung). */

/* ---------------- Stromkreis: Wahrheitstabelle aus dem Wissen über Strom ---------------- */
const LEITER = new Set(['draht', 'batterie', 'lampe', 'schalter-zu', 'obj:nagel', 'obj:kupfer', 'obj:alu', 'obj:mine', 'obj:salz']);
const NICHT = new Set(['schalter-auf', 'leer', 'obj:holz', 'obj:glas', 'obj:gummi', 'obj:plastik', 'obj:papier']);
/** Erwartung für einen Ring: { lit, short, closed, dunkel } – eigene Auswertung (Teile einzeln durchgehen, Spannung je Lampe ausrechnen). */
function circuitTruth(ring) {
  let open = false, batteries = 0, lamps = 0;
  for (const p of ring) {
    if (NICHT.has(p)) open = true;
    else if (!LEITER.has(p)) throw new Error('unbekanntes Teil ' + p);
    if (p === 'batterie') batteries++;
    if (p === 'lampe') lamps++;
  }
  const closed = !open && ring.length > 0;
  const lit = closed && batteries >= 1 && lamps >= 1;
  const short = closed && batteries >= 1 && lamps === 0;
  // jede Batterie 1 Einheit Spannung, in Reihe addiert; jede Lampe bekommt Spannung / Anzahl der Lampen; hell, wenn mindestens 1 Einheit
  const dunkel = lit && batteries / lamps < 1;
  return { closed, lit, short, dunkel };
}
/** Alle Ringe: 5 Plätze aus den Teilen (6^5) plus je ein Gegenstand an jeder Stelle; kürzere Ringe (1–4 Plätze) ebenfalls. */
function* rings() {
  const parts = ['draht', 'batterie', 'lampe', 'schalter-auf', 'schalter-zu', 'leer'];
  const objs = ['obj:nagel', 'obj:kupfer', 'obj:alu', 'obj:mine', 'obj:salz', 'obj:holz', 'obj:glas', 'obj:gummi', 'obj:plastik', 'obj:papier'];
  for (let n = 1; n <= 5; n++) {
    const total = Math.pow(parts.length, n);
    for (let i = 0; i < total; i++) {
      const r = [];
      let x = i;
      for (let k = 0; k < n; k++) { r.push(parts[x % parts.length]); x = Math.floor(x / parts.length); }
      yield r;
    }
  }
  for (const o of objs) for (const base of [['batterie', 'lampe', 'draht', 'draht'], ['batterie', 'lampe', 'draht', 'schalter-zu'], ['batterie', 'draht', 'draht', 'draht']]) for (let at = 0; at < base.length; at++) { const r = base.slice(); r[at] = o; yield r; }
}
function checkCircuit(sim) {
  const bad = [];
  let n = 0;
  for (const ring of rings()) {
    n++;
    const t = circuitTruth(ring), c = sim.circuit(ring);
    const label = ring.join(',');
    if (c.closed !== t.closed) bad.push(`geschlossen ${label}: ${c.closed} statt ${t.closed}`);
    const anyLit = c.lit.some(Boolean), allLit = c.lit.every(Boolean);
    if (anyLit !== t.lit || (t.lit && !allLit)) bad.push(`leuchtet ${label}`);
    if (c.short !== t.short) bad.push(`Kurzschluss ${label}`);
    if (t.lit && (c.level === 'dunkel') !== t.dunkel) bad.push(`Helligkeit ${label}: ${c.level}`);
    if (!t.lit && c.level) bad.push(`Helligkeit ohne Licht ${label}`);
    if (c.lit.length !== ring.filter((p) => p === 'lampe').length) bad.push(`Lampenzahl ${label}`);
    if (bad.length > 12) break;
  }
  // zwei Lampen in Reihe / parallel (Wahrheitstabelle von Hand)
  const L = [['reihe', 0, [true, true], ['dunkel', 'dunkel']], ['reihe', 1, [false, false], [null, null]], ['reihe', 2, [false, false], [null, null]],
    ['parallel', 0, [true, true], ['hell', 'hell']], ['parallel', 1, [false, true], [null, 'hell']], ['parallel', 2, [true, false], ['hell', null]]];
  for (const [m, r, lit, lev] of L) {
    const x = sim.lamps(m, r);
    if (JSON.stringify(x.lit) !== JSON.stringify(lit) || JSON.stringify(x.level) !== JSON.stringify(lev)) bad.push(`Lampen ${m} ${r}: ${JSON.stringify(x)}`);
  }
  // Gegenstände: Leiter laut Wahrheitstabelle
  sim.MATERIALS.forEach((m) => { const want = LEITER.has('obj:' + m.id); if (m.leit !== want) bad.push('Leiter ' + m.id); if (!NICHT.has('obj:' + m.id) && !want) bad.push('Gegenstand unbekannt ' + m.id); });
  if (sim.MATERIALS.length !== 10) bad.push('zehn Gegenstände erwartet');
  return { bad, n };
}

/* ---------------- Magnet ---------------- */
function checkMagnet(sim) {
  const bad = [];
  const T = { NN: 'abstossen', SS: 'abstossen', NS: 'anziehen', SN: 'anziehen' };
  Object.keys(T).forEach((k) => { const r = sim.magnet.interaction(k[0], k[1]); if (r !== T[k]) bad.push('Pole ' + k + ': ' + r); });
  // Gegenstände: Eisen und Stahl werden angezogen, alles andere nicht (eigene Regel nach dem Namen)
  sim.MAGNETIC.forEach((m) => {
    const want = /Eisen|Stahl/.test(m.name);
    if (sim.magnet.attracts(m.id) !== want) bad.push('Magnet-Gegenstand ' + m.name);
  });
  if (sim.MAGNETIC.length !== 10) bad.push('zehn Gegenstände erwartet');
  if (new Set(sim.MAGNETIC.map((m) => m.id)).size !== sim.MAGNETIC.length) bad.push('doppelte Kennungen');
  // Kompass: Ziel genau in einer der acht Richtungen und dazwischen (±20°) → nächste Richtung, für jede Stellung der Rose
  const dirs = ['N', 'NO', 'O', 'SO', 'S', 'SW', 'W', 'NW'];
  for (let nord = 0; nord < 360; nord += 7) {
    for (let i = 0; i < 8; i++) {
      for (const off of [0, -20, 20]) {
        const ziel = (((nord + i * 45 + off) % 360) + 360) % 360;
        // eigener Weg: Richtung als Einheitsvektor, größtes Skalarprodukt gewinnt
        let best = -2, bi = -1;
        for (let j = 0; j < 8; j++) {
          const a = ((nord + j * 45) * Math.PI) / 180, b = (ziel * Math.PI) / 180;
          const dot = Math.cos(a - b);
          if (dot > best + 1e-9) { best = dot; bi = j; }
        }
        const got = sim.compass.cardinal(ziel, nord);
        if (got !== bi || got !== i) bad.push(`Kompass nord ${nord} ziel ${ziel}: ${dirs[got]} statt ${dirs[i]}`);
      }
    }
  }
  if (sim.DIR_SHORT.join() !== dirs.join()) bad.push('Kürzel der Himmelsrichtungen');
  return bad.slice(0, 15);
}

/* ---------------- Erde und Jahreszeiten: Vektorrechnung aus Bahn und Achse ---------------- */
function checkEarth(sim) {
  const bad = [];
  const E = sim.earth, eps = (23.44 * Math.PI) / 180;
  const axis = [0, Math.sin(eps), Math.cos(eps)]; // Achse im Raum fest, geneigt zur Richtung der Sonne im Juni (+y)
  const names = ['Frühling', 'Sommer', 'Herbst', 'Winter'];
  const noon = [], hours = [];
  for (let k = 0; k < 12; k++) {
    const lam = (k * 30 * Math.PI) / 180;
    const sun = [Math.cos(lam), Math.sin(lam), 0]; // Richtung Erde → Sonne
    const dec = (Math.asin(axis[0] * sun[0] + axis[1] * sun[1] + axis[2] * sun[2]) * 180) / Math.PI;
    if (Math.abs(E.declination(k) - dec) > 0.01) bad.push(`Deklination k=${k}: ${E.declination(k)} statt ${dec.toFixed(2)}`);
    const nord = Math.round(90 - 48.1 + dec);
    if (E.noonSun(k) !== nord) bad.push(`Mittagshöhe Bayern k=${k}: ${E.noonSun(k)} statt ${nord}`);
    noon.push(nord); hours.push(E.dayHours(k));
    // Jahreszeit nach dem Stand der Sonne (Länge 0–90 Frühling, …); Süden um zwei verschoben
    const sN = Math.floor(k / 3), sS = (sN + 2) % 4;
    if (E.seasonN(k) !== sN || E.seasonS(k) !== sS) bad.push(`Jahreszeit k=${k}: ${names[E.seasonN(k)]}/${names[E.seasonS(k)]}`);
    // zugeneigt: Achse und Sonnenrichtung bilden einen Winkel unter 90° (Skalarprodukt > 0)
    const toward = axis[1] * sun[1] + axis[0] * sun[0] > 1e-9; // Teil der Achse in der Bahnebene zeigt zur Sonne
    const equinox = Math.abs(sun[1]) < 1e-9;
    if (!equinox && E.northTowardSun(k) !== toward) bad.push(`zur Sonne geneigt k=${k}`);
    if (equinox && E.northTowardSun(k)) bad.push(`Tag-und-Nacht-gleich-Stellung k=${k} darf nicht „zugeneigt“ sein`);
    // Bild: Erde links der Sonne ⇒ Sonne rechts ⇒ rechts geneigte Achse zeigt zur Sonne; Mitte ⇒ weder noch
    const p = E.screen(k, 160, 100, 100, 0.4);
    const sx = 160 - p.x; // Richtung zur Sonne im Bild (nach rechts positiv)
    const bildZu = sx > 0.5, bildWeg = sx < -0.5;
    if ((bildZu && !(dec > 0.01)) || (bildWeg && !(dec < -0.01)) || (!bildZu && !bildWeg && Math.abs(dec) > 0.01)) bad.push(`Bild k=${k}: Neigung im Bild passt nicht zur Rechnung (dx ${sx}, dec ${dec.toFixed(1)})`);
  }
  if (noon[3] !== 65 || noon[9] !== 18 || noon[0] !== 42 || noon[6] !== 42) bad.push('Mittagshöhen: Sommer 65°, Winter 18°, Tag-und-Nacht-gleich 42°: ' + noon.join(','));
  if (hours[0] !== 12 || hours[6] !== 12 || hours[3] < 15 || hours[3] > 17 || hours[9] < 7 || hours[9] > 9) bad.push('Tageslängen: ' + hours.join(','));
  // Tage im Sommer länger, im Winter kürzer als im Frühling
  if (!(hours[3] > hours[0] && hours[9] < hours[0])) bad.push('Tageslänge Sommer/Winter');
  // genau zwölf verschiedene Stellungen, Monatsnamen
  if (sim.MONTHS.length !== 12 || new Set(sim.MONTHS).size !== 12) bad.push('Monatsnamen');
  // gegenüberliegende Stellungen haben entgegengesetzte Deklination
  for (let k = 0; k < 6; k++) if (Math.abs(E.declination(k) + E.declination(k + 6)) > 1e-6) bad.push('Gegenstellung k=' + k);
  // höchste Mittagssonne genau bei k=3 (nur dort), niedrigste bei k=9
  const mx = Math.max(...noon), mn = Math.min(...noon);
  if (noon.filter((v) => v === mx).length !== 1 || noon.indexOf(mx) !== 3 || noon.indexOf(mn) !== 9) bad.push('Höchster/niedrigster Sonnenstand');
  return bad.slice(0, 15);
}

/* ---------------- Schall, Echo, Gewitter, Kreislauf, Wetterstation ---------------- */
function checkSound(sim) {
  const bad = [];
  const S = sim.sound;
  let lo = Infinity, hi = 0;
  for (let len = S.L_MIN; len <= S.L_MAX; len++) for (let ten = S.T_MIN; ten <= S.T_MAX; ten++) {
    const f = S.freq(len, ten);
    lo = Math.min(lo, f); hi = Math.max(hi, f);
    if (len < S.L_MAX && !(S.freq(len, ten) > S.freq(len + 1, ten))) bad.push(`kürzer ist nicht höher bei ${len} cm, ${ten}`);
    if (ten < S.T_MAX && !(S.freq(len, ten + 1) > S.freq(len, ten))) bad.push(`straffer ist nicht höher bei ${len} cm, ${ten}`);
    // Formel einer schwingenden Saite: f ~ √Spannung / Länge
    const want = 262 * (40 / len) * Math.sqrt(ten / 3);
    if (Math.abs(S.freq(len, ten) - want) > 0.51) bad.push('Frequenzformel');
  }
  if (!(hi > 400) || !(lo < 200)) bad.push(`Ziele „über 400 Hz“ und „unter 200 Hz“ erreichbar? ${lo}–${hi}`);
  if (hi > 1200 || lo < 60) bad.push(`Frequenzbereich ${lo}–${hi} Hz ungewöhnlich`);
  if (S.freq(40, 3) !== 262) bad.push('Ausgangston 262 Hz');
  // halbe Länge = doppelte Frequenz (Oktave)
  if (S.freq(20, 3) !== 2 * S.freq(40, 3)) bad.push('halbe Länge ≠ Oktave');
  if (!(S.GAIN_MAX <= 0.12) || S.gain(5) > 0.12 || S.gain(-1) !== 0 || S.gain(0.5) <= 0 || S.gain(0.5) > S.gain(1)) bad.push('Lautstärkebegrenzung');
  // Echo und Gewitter
  const E = sim.echo;
  [85, 170, 340, 510, 680, 1020].forEach((d) => { if (Math.abs(E.delay(d) - (2 * d) / 340) > 1e-9 || Math.abs(E.dist(E.delay(d)) - d) > 1e-9) bad.push('Echo ' + d); });
  if (E.SPEED !== 340) bad.push('Schallgeschwindigkeit');
  [[3, 1], [6, 2], [9, 3], [15, 5], [30, 10]].forEach(([s, km]) => { if (Math.abs(sim.thunder.km(s) - km) > 0.05) bad.push(`Gewitter ${s} s`); });
  return bad;
}
function checkCycle(sim) {
  const bad = [];
  const order = ['verdunsten', 'aufsteigen', 'kondensieren', 'niederschlag', 'abfluss'];
  if (sim.CYCLE.map((c) => c.id).join() !== order.join()) bad.push('Reihenfolge des Kreislaufs');
  // alle 120 Reihenfolgen: genau die richtige ist überall wahr, die anderen haben mindestens eine falsche Stelle
  const perm = (a) => (a.length <= 1 ? [a] : a.flatMap((x, i) => perm(a.slice(0, i).concat(a.slice(i + 1))).map((p) => [x].concat(p))));
  const all = perm(order);
  if (all.length !== 120) bad.push('Permutationen');
  all.forEach((p) => { const ok = sim.cycle.check(p).every(Boolean); if (ok !== (p.join() === order.join())) bad.push('Kreislauf-Prüfung ' + p.join()); });
  sim.CYCLE.forEach((c) => { if (!/\.$/.test(c.text) || c.text.length < 30) bad.push('Kreislauf-Text ' + c.id); });
  return bad.slice(0, 8);
}
function checkStations(sim) {
  const bad = [];
  const Z = sim.station;
  if (sim.STATIONS.length < 6 || new Set(sim.STATIONS.map((s) => s.title)).size !== sim.STATIONS.length) bad.push('Wetterlagen');
  sim.STATIONS.forEach((s) => {
    if (!Number.isInteger(s.temp) || s.temp < -10 || s.temp > 40) bad.push('Temperatur ' + s.id);
    if (!Number.isInteger(s.rain) || s.rain < 0 || s.rain > 30) bad.push('Regen ' + s.id);
    if (!Number.isInteger(s.wind) || s.wind < 0 || s.wind > 7) bad.push('Wind ' + s.id);
    if (!['hoch', 'tief'].includes(s.druck)) bad.push('Druck ' + s.id);
    // Zeiger und Wert passen zusammen (Hin- und Rückweg)
    if (Z.tempFromFrac(Z.tempFrac(s.temp)) !== s.temp || Z.rainFromFrac(Z.rainFrac(s.rain)) !== s.rain) bad.push('Skala ' + s.id);
    // Wetterlage passt zum Titel: Regen bei Tief; Hoch trocken
    if (s.druck === 'hoch' && s.rain > 0) bad.push('Hoch mit Regen ' + s.id);
    if (s.rain >= 10 && s.druck !== 'tief') bad.push('Starker Regen bei Hoch ' + s.id);
    if (/Winter|Frost|eiskalt/.test(s.title + s.text) && s.temp > 3) bad.push('Winter zu warm ' + s.id);
    if (/Sommer|heiß/.test(s.title + s.text) && s.temp < 24) bad.push('Sommer zu kalt ' + s.id);
  });
  if (!(Z.hPa.hoch > 1013 && Z.hPa.tief < 1013)) bad.push('Hoch/Tief gegen 1013 hPa');
  return bad;
}

/* ---------------- Zahlenaufgaben: unabhängiger Rechner ---------------- */
const unfmt = (s) => Number(String(s).replace(/\./g, '').replace(',', '.'));
function solveGen(q) {
  let m;
  if ((m = /vergehen (\d+) Sekunden\. Wie weit/.exec(q.q))) return { kind: 'gewitter', text: `Etwa ${fmtDe(Number(m[1]) / 3)} Kilometer` };
  if ((m = /nach (\d+) Sekunden? zurück/.exec(q.q))) return { kind: 'echo', text: `Etwa ${fmtDe(Number(m[1]) * 340 / 2)} Meter` };
  if ((m = /explodiert ([\d.]+) Meter entfernt/.exec(q.q))) { const s = unfmt(m[1]) / 340; return { kind: 'dauer', text: `Nach etwa ${s} ${s === 1 ? 'Sekunde' : 'Sekunden'}` }; }
  return null;
}
function fmtDe(n) { return String(n).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }
function checkGenerators(FO, N = 1500) {
  const bad = [];
  const seen = { gewitter: new Set(), echo: new Set(), dauer: new Set() };
  let rnd = 12345;
  const R = () => ((rnd = (rnd * 1664525 + 1013904223) % 4294967296) / 4294967296);
  for (const u of FO.UNITS) for (let lv = 1; lv <= 8; lv++) for (let i = 0; i < N / 8; i++) {
    const q = FO.generate(u.id, lv, R);
    if (!q) continue;
    seen[q.kind].add(q.id);
    const sol = solveGen(q);
    if (!sol || sol.kind !== q.kind) { bad.push('kein Rechner für ' + q.id); continue; }
    if (sol.text !== q.a) bad.push(`${q.id}: ${q.a} statt ${sol.text}`);
    const all = [q.a].concat(q.w);
    if (new Set(all).size !== all.length) bad.push(q.id + ': doppelte Antworten');
    if (q.w.length < 1 || q.w.length > 3) bad.push(q.id + ': Anzahl falscher Antworten');
    if (q.w.some((w) => w === sol.text)) bad.push(q.id + ': richtige Antwort steht unter den falschen');
    if (/ 1 Sekunden|\b1 Sekunden/.test(all.join(' ') + q.q + q.why)) bad.push(q.id + ': „1 Sekunden“');
    if (!q.why.includes(q.a.replace(/^(Etwa|Nach etwa) /, '')) ) bad.push(q.id + ': Warum? nennt das Ergebnis nicht');
    if (q.tip.includes(q.a)) bad.push(q.id + ': Tipp verrät die Lösung');
    const back = FO.rebuild(q.gen && q.gen.g ? 'g' : 'q', q.gen);
    if (!back || back.id !== q.id || back.a !== q.a) bad.push(q.id + ': Wiederaufbau');
  }
  const total = Object.fromEntries(Object.entries(seen).map(([k, v]) => [k, v.size]));
  Object.entries(total).forEach(([k, n]) => { if (n < 4) bad.push(`Art ${k}: nur ${n} verschiedene Aufgaben`); });
  return { bad: bad.slice(0, 12), total };
}

/* ---------------- Mischen ---------------- */
function checkShuffle(FO) {
  const bad = [];
  let rnd = 987654321;
  const R = () => ((rnd = (rnd * 1664525 + 1013904223) % 4294967296) / 4294967296);
  const N = 24000, pos = [0, 0, 0, 0];
  for (let i = 0; i < N; i++) { const s = FO.shuffle([0, 1, 2, 3], R); pos[s.indexOf(0)]++; }
  pos.forEach((c, i) => { if (Math.abs(c / N - 0.25) > 0.015) bad.push(`Position ${i}: ${(c / N).toFixed(3)}`); });
  const s = [1, 2, 3, 4]; FO.shuffle(s); if (s.join() !== '1,2,3,4') bad.push('shuffle verändert die Eingabe');
  return bad;
}

module.exports = { circuitTruth, checkCircuit, checkMagnet, checkEarth, checkSound, checkCycle, checkStations, checkGenerators, checkShuffle, solveGen, rings, unfmt };
