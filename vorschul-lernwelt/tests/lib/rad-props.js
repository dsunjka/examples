/* Eigenschaftsprüfung des Fahrrad-Profis (js/games/klasse4/rad-tasks.js, Daten rad-daten.js, Löser rad-solver.js, Bilder rad-svg.js).
   Die Funktion läuft IM BROWSER (page.evaluate) und wird von tests/lint-rad.js (Kommandozeile) und tests/suites/rad.js (Suite rad, Job „logik“) gemeinsam benutzt.

   Unabhängigkeit: Der Erzeuger würfelt Szenen und der Löser in rad-solver.js rechnet mit GEOMETRIE (Wege als Linienzüge, Abstand unter 0,22). Dieser Prüfer rechnet
   dagegen mit einem anderen Verfahren, einem Zellenmodell: Die Kreuzung hat fünf Zellen (vier Viertel und die Mitte); jede Fahrbewegung belegt feste Zellen
   (hier von Hand aufgeschrieben), zwei Fahrzeuge „kreuzen sich“, wenn sie eine Zelle teilen oder in dieselbe Ausfahrt führen. Den Vorrang bestimmt eine Tabelle
   (Rangklassen H/N/Y, Lage der Arme als Differenz, Abbiegeart) statt Programmzweigen des Lösers. Die Antworten werden NUR aus Fragetext, Antworttext und Bild
   (Szene) neu berechnet: jede Antwortmöglichkeit einzeln als wahr/falsch; genau eine muss wahr sein, und es muss die vom Erzeuger gemeinte sein.
   Dazu eigene Tabellen (Zeichennamen, Zeichengruppen nach Nummernkreis, Bedeutungen, Antworten der handgeschriebenen Aufgaben nach Kennung), die
   Quellenzählung der Fakten, Tipps dürfen die Antwort nicht verraten, Wiederaufbau aus Art + Bauplan, Annahme der richtigen und Ablehnung jeder falschen Antwort,
   Bild-Prüfung (Szene und Schilder als Markup), Schwierigkeitsmaß steigt (Spearman, Rückgang, Spanne), Vielfalt und Abdeckung. */
module.exports = function radProps(n) {
  const K = window.LT.k4, A = K.rad, bad = [], rows = [], mono = [], total = {}, stats = { checked: 0, scenes: 0, byKind: {}, hand: {}, kinds: {} };
  const rank = (a) => a.map((v) => a.filter((x) => x < v).length + (a.filter((x) => x === v).length - 1) / 2);
  const spear = (a) => { const r = rank(a), l = a.map((_, i) => i), mr = (a.length - 1) / 2; let nn = 0, d1 = 0, d2 = 0; r.forEach((x, i) => { nn += (x - mr) * (l[i] - mr); d1 += (x - mr) ** 2; d2 += (l[i] - mr) ** 2; }); return d1 && d2 ? nn / Math.sqrt(d1 * d2) : 0; };
  const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const ids = ['frzeichen', 'frvorfahrt', 'frabbiegen', 'frrad', 'frregeln', 'frszene'];
  const fail = (m) => { if (bad.length < 400) bad.push(m); };

  /* ------------------------------------------------------------------ eigene Tabellen ------------------------------------------------------------------ */
  // Zeichen: Nummer → amtlicher Name (nach der ADAC-Broschüre „Verkehrszeichen in Deutschland“ und Anlagen 1–3 StVO, anders geschrieben als im Spiel: Kleinbuchstaben verglichen)
  const NAME = { '101': 'gefahrstelle', '102': 'kreuzung oder einmündung mit vorfahrt von rechts', '123': 'arbeitsstelle', '131': 'lichtzeichenanlage', '133': 'fußgänger', '136': 'kinder',
    '138': 'radverkehr', '205': 'vorfahrt gewähren', '206': 'halt. vorfahrt gewähren', '208': 'vorrang des gegenverkehrs', '220': 'einbahnstraße', '237': 'radweg', '239': 'gehweg',
    '240': 'gemeinsamer geh- und radweg', '241': 'getrennter rad- und gehweg', '244.1': 'fahrradstraße', '250': 'verbot für fahrzeuge aller art', '254': 'verbot für radverkehr',
    '267': 'verbot der einfahrt', '306': 'vorfahrtstraße', '325.1': 'beginn eines verkehrsberuhigten bereichs', '350': 'fußgängerüberweg (zebrastreifen)' };
  // Gruppe nach Nummernkreis (StVO: Gefahrzeichen 100er, Vorschriftzeichen 200er außer den Richtzeichen, Richtzeichen 300er)
  const GRP = (no) => (no[0] === '1' ? 'Gefahrzeichen' : no[0] === '2' ? 'Vorschriftzeichen' : 'Richtzeichen');
  const MEAN = { '101': /Gefahr, für die es kein eigenes Zeichen gibt/, '102': /rechts vor links/, '123': /gearbeitet|Baustelle/, '131': /Ampel/, '133': /Fußgänger auf der Fahrbahn/, '136': /Kinder/, '138': /Radfahrern zu rechnen/, '205': /^Ich muss anderen die Vorfahrt lassen/,
    '206': /anhalten.*Vorfahrt lassen/, '208': /Gegenverkehr hat Vorrang/, '220': /nur in Pfeilrichtung/, '237': /Radweg.*müssen ihn benutzen/, '239': /Gehweg.*nur für Fußgänger/,
    '240': /teilen sich den Weg/, '241': /je eine eigene Seite/, '244.1': /Fahrradstraße/, '250': /kein Fahrzeug/, '254': /^Radfahrer dürfen hier nicht fahren, andere Fahrzeuge schon/, '267': /nicht hineinfahren/,
    '306': /Vorfahrt.*bis das Zeichen endet/, '325.1': /Schrittgeschwindigkeit/, '350': /Fußgänger.*überqueren.*durchlassen/ };
  // Antworten der handgeschriebenen Aufgaben: Kennung → Muster der richtigen Antwort (aus den Quellen des Faktenblatts, ohne die Antworttexte des Spiels abzuschreiben)
  const TRUTH = {
    'rg-gehweg7': /^Auf dem Gehweg$/, 'rg-gehweg9': /darf auf dem Gehweg fahren, muss aber nicht/, 'rg-gehweg10': /^Nein/, 'rg-gehweg-ruecksicht': /langsam.*Rücksicht.*Fußgänger haben Vortritt/,
    'rg-absteigen': /Absteigen.*schieben/, 'rg-pflicht-radweg': /blaues Schild.*(237.*240.*241)/, 'rg-237': /muss den Radweg benutzen/, 'rg-rechts': /weit rechts/,
    'rg-nebeneinander': /nicht behindern/, 'rg-abstand-in': /^1,5 Meter$/, 'rg-abstand-aus': /^2 Meter$/, 'rg-handy': /^Nein/, 'rg-navi': /halte an/, 'rg-kopfhoerer': /Warnsignale nicht/,
    'rg-freihaendig': /^Nein.*Hände/, 'rg-helm': /keine Pflicht.*empfohlen/, 'rg-helm-warum': /schützt den Kopf/, 'rg-rot': /^Halt vor der Kreuzung$/, 'rg-gelb': /warten/,
    'rg-ampel-welche': /Fahrzeugverkehr/, 'rg-zebra-halt': /halte an.*lasse ihn gehen/, 'rg-zebra-schieben': /Absteigen.*schieben/, 'rg-325': /Schrittgeschwindigkeit/, 'rg-325-aus': /normalen Straße.*warten/,
    'rg-244': /Fahrräder.*Zusatzschild/, 'rg-220': /Nur in Pfeilrichtung/, 'rg-267': /Einfahrt.*verboten/, 'rg-tw': /nicht einsehen/, 'rg-tw-spiegel': /nicht sehen/, 'rg-blickkontakt': /gesehen/,
    'rg-schieben11': /schiebe das Rad/, 'rg-206': /Anhalten.*Vorfahrt lassen/, 'rg-205': /Vorfahrt lassen.*niemanden gefährde/, 'rg-306': /Vorfahrt.*aufgehoben/, 'rg-rvl': /Fahrrad von rechts/,
    'ab-arm-rechts': /^Mit dem rechten Arm$/, 'ab-indirekt-warum': /rechten Rand.*Verkehr aus beiden Richtungen/, 'ab-rechts-rand': /^Am rechten Rand/, 'ab-mitte-warten': /^Ich warte, bis er vorbei ist$/,
    'rd-hupe': /Glocke/, 'rd-hinten-rot': /^Rot$/, 'rd-nebel': /^Ja, bei schlechter Sicht/,
    'sz-spiel': /Schrittgeschwindigkeit.*Rücksicht/, 'sz-rvl': /^Ich lasse das Auto zuerst/, 'sz-ampel-fuss': /^Ich warte, denn/,
    'rg-lenker': /hält den Lenker/, 'rg-zebra-wer': /^Die Fußgänger$/, 'rg-gehweg-frei': /^Ich darf dort fahren, muss aber langsam/, 'rg-land-zwei': /^Sie fahren hintereinander.*mindestens 2 Meter/,
    'ab-ankuendigen': /Rechtzeitig und deutlich/, 'ab-wozu-hand': /früh sehen/, 'ab-rechts': /nach hinten.*Arm/, 'ab-erst': /nach hinten/, 'ab-warum-schulter': /von hinten ein Fahrzeug/, 'ab-einordnen': /^B$/,
    'ab-nochmal': /noch einmal nach hinten/, 'ab-indirekt': /rechten Rand anhalten/, 'ab-gegen': /^Das Auto, ich warte$/, 'ab-fussgaenger': /warte, bis sie/,
    'rd-bremsen': /^Zwei$/, 'rd-klingel': /Glocke/, 'rd-farbe': /Vorn weiß, hinten rot/, 'rd-wann': /Dämmerung.*Dunkelheit/, 'rd-blinken': /^Nein/, 'rd-pedal': /^Gelb$/, 'rd-seite': /Reflexstreifen|Speichenstrahler/,
    'rd-akku': /Batterie und Akku sind erlaubt/, 'rd-abnehmbar': /Dämmerung und Dunkelheit/, 'rd-nicht-pflicht': /[Hh]elm/,
    'sz-tuer': /genug Abstand/, 'sz-lkw': /hinter ihm/, 'sz-lkw-ampel': /^Hinter den Lkw/, 'sz-zebra': /halte an.*Fußgänger/, 'sz-rot': /Haltlinie.*warte/, 'sz-gelb': /halte.*an/, 'sz-handy': /halte.*an.*dann/,
    'sz-kopf': /Besser nicht.*Hupen/,
    'rg-gehweg7-radweg': /^Auf dem Gehweg oder auf diesem Radweg$/, 'rg-gehweg-geschwister': /^Nur Paul$/, 'rg-gehweg-grenze': /10\. Geburtstag/, 'rg-240': /muss den Weg benutzen und auf Fußgänger Rücksicht/, 'rg-241': /Seite.*Fahrrad zeigt/,
    'rg-radweg-ohne': /darf den Radweg benutzen, muss aber nicht/, 'rg-239': /schieben$/, 'rg-250': /^Fahren ist verboten, schieben ist erlaubt$/, 'rg-254': /^Nur für den Radverkehr$/, 'rg-102': /rechts vor links/, 'rg-stopp-anders': /^Anhalten$/,
    'rg-stopp-linie': /andere Straße gut überblicken/, 'rg-267-ziel': /nicht hinein/, 'rg-325-wer': /^Die Fußgänger$/, 'rg-abstand-mehr': /^Einen halben Meter mehr$/, 'rg-sicht': /^Ich halte an/, 'rg-205-links': /^Das Auto, ich warte$/, 'rg-306-rechts': /^Ich, denn hier regeln die Schilder/,
    'ab-klingeln': /^Nein.*Arm/, 'ab-arm-links': /^Mit dem linken Arm$/, 'ab-zu-spaet': /zu spät/, 'ab-hand-lenker': /^Eine Hand bleibt am Lenker$/, 'ab-rechts-schulter': /^Ja, vor jedem/, 'ab-wie-oft': /^Zweimal/, 'ab-auto-ueberholt': /lasse es vorbei/,
    'ab-gegenfahrbahn': /^Nein.*meiner Seite/, 'ab-gegen-rad': /^Ich$/, 'ab-kind-links': /lasse das Kind/, 'ab-indirekt-wo': /rechten Rand aus, hinter der Kreuzung/,
    'rd-bremse-warum': /wenn eine ausfällt/, 'rd-bremse-kaputt': /repariert/, 'rd-vorn-weiss': /^Weiß$/, 'rd-vorn-rot': /falsch.*weißes Licht/, 'rd-was-rot': /^Rücklicht und Rückstrahler hinten$/, 'rd-laternen': /^Ja, ab der Dämmerung/,
    'rd-pedal-richtung': /^Nach vorn und nach hinten$/, 'rd-streifen': /^Weiß$/, 'rd-speichen-je': /^Zwei$/, 'rd-speichen-alle': /^Vier$/, 'rd-seite-abend': /Reflexstreifen oder Speichenstrahler/, 'rd-licht-mittag': /^Ja, am hellen Tag/ };
  // Fragetext-Muster (Pflicht-Stichwörter je Kennung, damit eine vertauschte Frage auffällt)
  const FRAGE = { 'rg-abstand-in': /Stadt/, 'rg-abstand-aus': /Landstraße|außerhalb/, 'rg-gehweg7': /7 Jahre/, 'rg-gehweg9': /9 Jahre/, 'rg-gehweg10': /10\. Geburtstag/, 'rg-helm': /[Hh]elm/, 'rd-pedal': /Pedal/, 'rd-bremsen': /Bremsen/,
    'rg-lenker': /andere Hand/, 'rg-gehweg-geschwister': /Paul ist 9, Klara ist 11/, 'rg-gehweg-grenze': /darfst/, 'rg-gehweg7-radweg': /7 Jahre.*baulich/, 'rg-abstand-mehr': /im Ort.*Landstraße/, 'rd-vorn-weiss': /vorn/, 'rd-speichen-je': /jedes Rad/, 'rd-speichen-alle': /zusammen/, 'rd-streifen': /Reflexstreifen/, 'ab-arm-links': /nach links/ };
  const NAMEK = { car: 'Auto', bike: 'Fahrrad', truck: 'Lkw' };
  const MAXSIGNS = Object.keys(NAME).length;

  /* ------------------------------------------------------------------ eigenes Zellenmodell der Kreuzung ------------------------------------------------------------------ */
  // Zellen: NO, NW, SW, SO und M (Mitte). Aus Süden (Index 0): geradeaus SO+NO, rechts SO, links SO+M+NW. Weitere Arme: Drehung im Uhrzeigersinn um 90° je Index.
  const CYC = ['SO', 'SW', 'NW', 'NO'];
  const rotCell = (c, k) => (c === 'M' ? 'M' : CYC[(CYC.indexOf(c) + k) % 4]);
  const BASE = { S: ['SO', 'NO'], R: ['SO'], L: ['SO', 'M', 'NW'] };
  const ARM = ['S', 'W', 'N', 'O']; // Süd, West, Nord, Ost (das Spiel schreibt „E“ für Ost)
  const armIdx = (a) => ARM.indexOf(a === 'E' ? 'O' : a);
  const exitIdx = (i, t) => (t === 'S' ? i + 2 : t === 'R' ? i + 3 : i + 1) % 4;
  const cells = (v) => { const i = armIdx(v.arm); return BASE[v.turn].map((c) => rotCell(c, i)); };
  const crossing = (u, v) => { if (u.arm === v.arm) return true; if (exitIdx(armIdx(u.arm), u.turn) === exitIdx(armIdx(v.arm), v.turn)) return true; const a = cells(u), b = cells(v); return a.some((c) => b.indexOf(c) >= 0); };
  const CLS = (sc, v) => (sc.light ? 'N' : sc.signs && sc.signs[v.arm] === '306' ? 'H' : sc.signs && (sc.signs[v.arm] === '205' || sc.signs[v.arm] === '206') ? 'Y' : 'N');
  const CRANK = { H: 3, N: 2, Y: 1 };
  /** Wer muss warten? 'u' wartet / 'v' wartet / null = nicht eindeutig geregelt */
  const waits = (sc, u, v) => {
    const cu = CLS(sc, u), cv = CLS(sc, v);
    if (cu !== cv) return CRANK[cu] < CRANK[cv] ? 'u' : 'v';
    const d = (armIdx(v.arm) - armIdx(u.arm) + 4) % 4; // v liegt von u aus gesehen: 3 = rechts, 1 = links, 2 = gegenüber
    if (d === 2) { if (u.turn === 'L' && v.turn === 'S') return 'u'; if (v.turn === 'L' && u.turn === 'S') return 'v'; return null; }
    if (cu !== 'N' || sc.light) return null;
    return d === 3 ? 'u' : 'v';
  };
  /** Ganze Szene: { ok, yields: {id:[…]}, first, orders, nconf } */
  const ind = (sc) => {
    const V = sc.veh, y = {}, all = V.map((v) => v.id).concat(sc.ped ? [sc.ped.id] : []);
    all.forEach((i) => { y[i] = new Set(); });
    let nconf = 0;
    if (sc.light) {
      if (!V.some((v) => sc.light[v.arm] === 'gruen')) return { ok: false, why: 'niemand grün' };
      V.forEach((u) => V.forEach((v) => { if (sc.light[u.arm] === 'rot' && sc.light[v.arm] === 'gruen') y[u.id].add(v.id); }));
    }
    for (let i = 0; i < V.length; i++) for (let j = i + 1; j < V.length; j++) {
      const u = V[i], v = V[j];
      if (sc.light && (sc.light[u.arm] === 'rot' || sc.light[v.arm] === 'rot')) continue;
      if (!crossing(u, v)) continue;
      nconf++;
      const w = waits(sc, u, v);
      if (!w) return { ok: false, why: 'nicht eindeutig ' + u.id + v.id };
      if (w === 'u') y[u.id].add(v.id); else y[v.id].add(u.id);
    }
    if (sc.ped) {
      const pi = armIdx(sc.ped.arm);
      for (const v of V) {
        const e = exitIdx(armIdx(v.arm), v.turn);
        if (armIdx(v.arm) === pi) return { ok: false, why: 'Fahrzeug am Fußgängerarm' };
        if (e === pi) { if (v.turn === 'S') return { ok: false, why: 'geradeaus zum Fußgänger' }; y[v.id].add(sc.ped.id); nconf++; }
      }
    }
    const orders = [];
    const go = (rest, cur) => { if (!rest.length) { orders.push(cur.join('')); return; } rest.forEach((x, i) => { if ([...y[x]].every((z) => cur.indexOf(z) >= 0)) go(rest.filter((_, k) => k !== i), cur.concat(x)); }); };
    go(all, []);
    if (!orders.length) return { ok: false, why: 'Patt' };
    const o = {}; all.forEach((i) => { o[i] = [...y[i]].sort(); });
    return { ok: true, yields: o, first: all.filter((i) => !y[i].size), orders, nconf };
  };

  /* ------------------------------------------------------------------ gemeinsame Prüfungen ------------------------------------------------------------------ */
  const norm = (s) => String(s).toLowerCase();
  const nameOfVeh = (sc, id) => { if (sc.ped && sc.ped.id === id) return 'Fußgänger ' + id; const v = sc.veh.find((x) => x.id === id); return v.me ? 'Fahrrad A (du)' : NAMEK[v.kind] + ' ' + id; };
  const perms = (s) => (s.length <= 1 ? [s] : s.split('').flatMap((c, i) => perms(s.slice(0, i) + s.slice(i + 1)).map((r) => c + r)));
  /** Auf wen wartet id, auch über Umwege (eigene Hüllenbildung über die Tabelle des Prüfers)? */
  const hull = (y, id) => { const out = new Set(); let grow = true; (y[id] || []).forEach((x) => out.add(x)); while (grow) { grow = false; [...out].forEach((x) => (y[x] || []).forEach((z) => { if (!out.has(z)) { out.add(z); grow = true; } })); } return out; };
  const optTexts = (t) => (t.optSigns ? t.opts.map((o) => NAME[o]) : t.opts);

  const checkScene = (t, tag) => {
    const sc = t.fig.scene, r = ind(sc), sv = A.solve ? null : null;
    void sv;
    stats.scenes++;
    if (!r.ok) { fail(tag + ': Szene für den unabhängigen Prüfer nicht eindeutig (' + r.why + ')'); return; }
    const s = K.rad.solve(sc);
    if (!s.ok) { fail(tag + ': Löser lehnt Szene ab ' + s.reason); return; }
    // beide Rechenwege müssen dieselben Wartepflichten ergeben
    Object.keys(r.yields).forEach((id) => { if (!eq(r.yields[id], (s.yields[id] || []).slice().sort())) fail(tag + ': Wartepflichten weichen ab für ' + id + ' ' + JSON.stringify([r.yields, s.yields])); });
    if (r.nconf !== s.conflicts.length) fail(tag + ': Zahl der Konflikte weicht ab ' + r.nconf + ' / ' + s.conflicts.length);
    // Aufbau der Szene
    const arms = new Set(sc.arms), seen = new Set();
    sc.veh.forEach((v) => { if (!arms.has(v.arm)) fail(tag + ': Fahrzeug an fehlendem Arm'); if (seen.has(v.arm)) fail(tag + ': zwei Fahrzeuge an einem Arm'); seen.add(v.arm); if (!arms.has(ARM[exitIdx(armIdx(v.arm), v.turn)] === 'O' ? 'E' : ARM[exitIdx(armIdx(v.arm), v.turn)])) fail(tag + ': Ausfahrt fehlt'); });
    if (new Set(sc.veh.map((v) => v.id)).size !== sc.veh.length) fail(tag + ': Kennungen doppelt');
    if (sc.light) { const g = sc.veh.filter((v) => sc.light[v.arm] === 'gruen').length; if (!g) fail(tag + ': Ampel ohne Grün'); }
    const A_ = sc.veh.find((v) => v.me);
    // Antwort aus Frage und Antworttext neu bestimmen
    if (t.ui === 'first') {
      if (r.first.length !== 1) fail(tag + ': „zuerst“ nicht eindeutig ' + r.first.join());
      else if (r.first[0] !== t.a) fail(tag + ': „zuerst“ falsch: Prüfer ' + r.first[0] + ', Aufgabe ' + t.a);
      if (!(t.an || '').startsWith(nameOfVeh(sc, t.a))) fail(tag + ': Name zur Antwort ' + t.an);
    } else if (t.ui === 'order') {
      if (r.orders.length !== 1) fail(tag + ': Reihenfolge nicht eindeutig ' + r.orders.join());
      else if (r.orders[0] !== t.a) fail(tag + ': Reihenfolge falsch: Prüfer ' + r.orders[0] + ', Aufgabe ' + t.a);
      const want = t.a.split('').map((c, i) => (i ? 'dann ' : '') + nameOfVeh(sc, c)).join(', ');
      if (t.an !== want) fail(tag + ': Text der Reihenfolge ' + t.an + ' / ' + want);
    } else {
      if (!A_) { fail(tag + ': „du“ fehlt'); return; }
      const yA = r.yields.A;
      if (yA.length > 1) fail(tag + ': du musst auf mehrere warten');
      // auch über Umwege (A wartet auf B, B auf C) darf kein zweiter dazukommen: sonst wäre „C“ auch eine vertretbare Antwort
      const hA = hull(r.yields, 'A');
      if (hA.size !== yA.length) fail(tag + ': du wartest auch über Umwege auf ' + [...hA].filter((x) => yA.indexOf(x) < 0).join() + ' (mehrere vertretbare Antworten)');
      const others = sc.veh.filter((v) => v !== A_).map((v) => v.id).concat(sc.ped ? [sc.ped.id] : []);
      if (/Wen musst du zuerst durchlassen/.test(t.q)) {
        const truthOf = (o) => {
          if (o === 'Niemanden, ich darf zuerst fahren') return yA.length === 0;
          if (o === 'Alle anderen') return yA.length === others.length && others.length > 1;
          if (o === 'Den, der zuerst an der Kreuzung war') return false; // Verwechslung „wer zuerst da ist“: gilt nicht
          if (/schnellsten/.test(o)) fail(tag + ': unplausibler Füller „' + o + '“');
          const m = /^(Auto|Fahrrad|Lkw|Fußgänger) ([B-DP])$/.exec(o);
          if (!m) return null;
          const id = m[2];
          if (others.indexOf(id) < 0) return null;
          if (nameOfVeh(sc, id) !== o) return null; // Fahrzeugart im Text muss zum Bild passen
          return yA.indexOf(id) >= 0;
        };
        const tv = t.opts.map(truthOf);
        if (tv.some((x) => x === null)) fail(tag + ': Antworttext nicht lesbar ' + JSON.stringify(t.opts));
        else if (tv.filter(Boolean).length !== 1) fail(tag + ': „Wen durchlassen“: ' + tv.filter(Boolean).length + ' wahre Antworten ' + JSON.stringify([t.opts, yA]));
        else if (t.opts[tv.indexOf(true)] !== t.a) fail(tag + ': „Wen durchlassen“ falsch gewertet: ' + t.a + ' / ' + t.opts[tv.indexOf(true)]);
      } else if (/Was ist richtig/.test(t.q)) {
        let via = false; // false: nur direkte Wartepflichten zählen; true: auch Umwege (beide Lesarten müssen dieselbe einzige richtige Antwort ergeben)
        const truthOf = (o) => {
          let m;
          if ((m = /^Ich muss auf (Auto|Fahrrad|Lkw|Fußgänger) ([B-DP]) warten\.$/.exec(o))) return nameOfVeh(sc, m[2]) === m[1] + ' ' + m[2] ? (via ? hull(r.yields, 'A').has(m[2]) : yA.indexOf(m[2]) >= 0) : null;
          if ((m = /^(Auto|Fahrrad|Lkw|Fußgänger) ([B-DP]) muss auf mich warten\.$/.exec(o))) return nameOfVeh(sc, m[2]) === m[1] + ' ' + m[2] ? (via ? hull(r.yields, m[2]).has('A') : (r.yields[m[2]] || []).indexOf('A') >= 0) : null;
          if (o === 'Ich darf zuerst fahren, ich muss niemanden durchlassen.') return yA.length === 0;
          if (o === 'Fahrräder haben immer Vorfahrt.' || o === 'Wer zuerst an der Kreuzung ist, darf zuerst fahren.') return false;
          if (o === 'Wir müssen beide aufeinander warten.') return false; // niemand wartet auf jemanden, der auf ihn wartet (kein Kreis erlaubt)
          return null;
        };
        const tv = t.opts.map(truthOf);
        via = true; const tvVia = t.opts.map(truthOf); via = false;
        if (!eq(tv, tvVia)) fail(tag + ': „Was ist richtig“: Antworten sind über Umwege anders wahr ' + JSON.stringify([t.opts, tv, tvVia]));
        if (tv.some((x) => x === null)) fail(tag + ': Antworttext nicht lesbar ' + JSON.stringify(t.opts));
        else if (tv.filter(Boolean).length !== 1) fail(tag + ': „Was ist richtig“: ' + tv.filter(Boolean).length + ' wahre Antworten ' + JSON.stringify([t.opts, r.yields]));
        else if (t.opts[tv.indexOf(true)] !== t.a) fail(tag + ': „Was ist richtig“ falsch gewertet');
      } else fail(tag + ': Fragetext der Szene unbekannt ' + t.q);
      // Frage zur Abbiegeart muss zum Bild passen
      const want = { S: 'geradeaus fahren', R: 'nach rechts abbiegen', L: 'nach links abbiegen' }[A_.turn];
      if (t.q.indexOf(want) < 0) fail(tag + ': Frage passt nicht zur Abbiegeart von A (' + A_.turn + ') ' + t.q);
    }
    // Bild: Markup der Szene
    const host = document.createElement('div');
    host.innerHTML = A.picSvg(t.fig);
    const vs = [...host.querySelectorAll('.fr-veh')];
    if (vs.length !== sc.veh.length) fail(tag + ': Bild zeigt ' + vs.length + ' Fahrzeuge statt ' + sc.veh.length);
    sc.veh.forEach((v) => { const e = host.querySelector('.fr-veh[data-veh="' + v.id + '"]'); if (!e || e.getAttribute('data-arm') !== v.arm || e.getAttribute('data-turn') !== v.turn || e.getAttribute('data-kind') !== v.kind) fail(tag + ': Bild und Szene weichen ab bei ' + v.id); });
    const sgn = [...host.querySelectorAll('.fr-scene-sign')].map((e) => e.getAttribute('data-arm') + e.getAttribute('data-sign')).sort();
    const sgnWant = Object.keys(sc.signs || {}).filter((a) => sc.signs[a]).map((a) => a + sc.signs[a]).sort();
    if (!eq(sgn, sgnWant)) fail(tag + ': Schilder im Bild ' + sgn + ' statt ' + sgnWant);
    const lights = [...host.querySelectorAll('.fr-light')].map((e) => e.getAttribute('data-arm') + e.getAttribute('data-light')).sort();
    const lwant = sc.light ? Object.keys(sc.light).map((a) => a + sc.light[a]).sort() : [];
    if (!eq(lights, lwant)) fail(tag + ': Ampeln im Bild ' + lights + ' statt ' + lwant);
    const ped = host.querySelectorAll('.fr-ped').length;
    if (ped !== (sc.ped ? 1 : 0)) fail(tag + ': Fußgänger im Bild ' + ped);
    const picks = [...host.querySelectorAll('.fr-hit[data-pick]')].map((e) => e.getAttribute('data-pick')).sort().join('');
    const pwant = sc.veh.map((v) => v.id).concat(sc.ped ? [sc.ped.id] : []).sort().join('');
    if (picks !== pwant) fail(tag + ': Tippflächen ' + picks + ' statt ' + pwant);
    const roads = host.querySelectorAll('.fr-arm').length;
    if (roads !== sc.arms.length) fail(tag + ': Straßenarme im Bild ' + roads + ' statt ' + sc.arms.length);
    // Schwierigkeitsmaß unabhängig nachgerechnet
    const turns = sc.veh.filter((v) => v.turn !== 'S').length, nn = sc.veh.length + (sc.ped ? 1 : 0);
    const sg = Object.keys(sc.signs || {}).map((a) => sc.signs[a]).filter(Boolean);
    const sTerm = sc.light ? 0.6 : sg.indexOf('306') >= 0 ? 1 : sg.length ? 0.5 : 0;
    const oTerm = t.ui === 'order' ? 1 : /Wen musst du|Was ist richtig/.test(t.q) ? 0.5 : 0;
    const val = Math.round((0.8 * nn + 0.5 * r.nconf + 0.6 * turns + sTerm + oTerm + (sc.ped ? 0.5 : 0)) * 100) / 100;
    if (Math.abs(val - t.m.val) > 0.011) fail(tag + ': Schwierigkeitsmaß ' + t.m.val + ' statt ' + val);
  };

  const checkSign = (t, tag) => {
    if (t.k === 'b2n') {
      const no = t.fig && t.fig.no;
      if (!NAME[no]) return fail(tag + ': unbekanntes Zeichen ' + no);
      const nm = (o) => norm(o) === NAME[no] || norm(o).indexOf(NAME[no] + ' (') === 0; // Anzeigename darf eine Erklärung in Klammern tragen
      const tv = t.opts.map(nm);
      if (tv.filter(Boolean).length !== 1 || !nm(t.a)) fail(tag + ': Name zum Zeichen ' + no + ' falsch: ' + t.a);
    } else if (t.k === 'n2b') {
      const m = /Welches Zeichen heißt „(.*)“\?/.exec(t.q);
      if (!m) return fail(tag + ': Frage n2b ' + t.q);
      const same = (o) => NAME[o] === norm(m[1]) || norm(m[1]).indexOf(NAME[o] + ' (') === 0;
      const hit = t.opts.filter(same);
      if (hit.length !== 1 || hit[0] !== t.a) fail(tag + ': Zeichen zum Namen „' + m[1] + '“: ' + hit.join() + ' / ' + t.a);
      t.opts.forEach((o) => { if (!NAME[o]) fail(tag + ': Zeichen ' + o + ' unbekannt'); });
    } else if (t.k === 'art') {
      const no = t.fig && t.fig.no;
      if (!NAME[no]) return fail(tag + ': unbekanntes Zeichen ' + no);
      const hit = t.opts.filter((o) => o.indexOf(GRP(no) + ':') === 0);
      if (hit.length !== 1 || hit[0] !== t.a) fail(tag + ': Gruppe zu ' + no + ' soll ' + GRP(no) + ' sein, Aufgabe: ' + t.a);
      if (!t.keepOrder) fail(tag + ': Gruppenaufgabe ohne feste Reihenfolge');
    } else if (t.k === 'bed') {
      const no = t.fig && t.fig.no;
      if (!MEAN[no]) return fail(tag + ': unbekanntes Zeichen ' + no);
      const hit = t.opts.filter((o) => MEAN[no].test(o));
      // Ablenker dürfen die Bedeutung eines anderen Zeichens sein; die Bedeutung des gezeigten Zeichens muss genau einmal vorkommen
      if (hit.length !== 1 || hit[0] !== t.a) fail(tag + ': Bedeutung zu ' + no + ': ' + hit.join(' | ') + ' / ' + t.a);
      // Wahr-für-Tabelle: eine allgemein gehaltene Bedeutung („hier ist eine Gefahr“, „Radfahrer dürfen hier nicht fahren“) trifft auch auf andere Zeichen zu;
      // dann wäre ein Ablenker ebenfalls richtig. Ein Ablenker darf also nie auf das gezeigte Zeichen zutreffen.
      const trueFor = (o) => {
        const set = new Set(Object.keys(MEAN).filter((k2) => MEAN[k2].test(o)));
        if (/^Achtung, hier (kann eine|ist eine) Gefahr(?!, für die)/.test(o)) Object.keys(NAME).filter((k2) => GRP(k2) === 'Gefahrzeichen').forEach((k2) => set.add(k2));
        if (/^Radfahrer dürfen hier nicht fahren(?!, andere)/.test(o)) { set.add('254'); set.add('250'); }
        if (/^Hier darf kein Fahrzeug fahren/.test(o)) set.add('250');
        return set;
      };
      t.opts.filter((o) => o !== t.a).forEach((o) => { if (trueFor(o).has(no)) fail(tag + ': Ablenker „' + o + '“ trifft auch auf Zeichen ' + no + ' zu (zwei richtige Antworten)'); });
      // kein Ablenker darf die Bedeutung eines ANDEREN Zeichens so beschreiben, dass er auch zum gezeigten passt (gleiche Bedeutung zweier Zeichen)
      t.opts.filter((o) => o !== t.a).forEach((o) => { if (Object.keys(MEAN).some((k2) => k2 === no && MEAN[k2].test(o))) fail(tag + ': Ablenker passt auch zu ' + no); });
    } else fail(tag + ': Art ' + t.k + ' unbekannt');
    // Zeichen im Bild vorhanden
    if (t.fig && t.fig.k === 'sign') {
      const host = document.createElement('div'); host.innerHTML = A.picSvg(t.fig);
      const sv = host.querySelector('svg[data-sign="' + t.fig.no + '"]');
      if (!sv || sv.querySelectorAll('*').length < 1) fail(tag + ': Zeichen ' + t.fig.no + ' wird nicht gezeichnet');
    }
  };

  const checkBike = (t, tag) => {
    const PARTS = ['scheinwerfer', 'ruecklicht', 'klingel', 'pedal', 'seite'];
    const LAB = { scheinwerfer: /Scheinwerfer/, ruecklicht: /Rücklicht/, klingel: /Klingel/, pedal: /Pedal/, seite: /Reflektoren|Reflex|Speichen/ };
    const miss = PARTS.filter((p) => t.fig.parts.indexOf(p) < 0);
    if (t.k === 'fehlt1') {
      if (miss.length !== 1) return fail(tag + ': fehlt1 mit ' + miss.length + ' fehlenden Teilen');
      const hit = t.opts.filter((o) => LAB[miss[0]].test(o));
      if (hit.length !== 1 || hit[0] !== t.a) fail(tag + ': fehlendes Teil ' + miss[0] + ' ↔ ' + t.a);
    } else if (t.k === 'fehlt2') {
      if (miss.length !== 2) return fail(tag + ': fehlt2 mit ' + miss.length + ' fehlenden Teilen');
      const hit = t.opts.filter((o) => miss.every((m) => LAB[m].test(o)) && PARTS.filter((p) => LAB[p].test(o)).length === 2);
      if (hit.length !== 1 || hit[0] !== t.a) fail(tag + ': fehlende Teile ' + miss + ' ↔ ' + t.a + ' / ' + hit.length);
    } else fail(tag + ': Fahrrad-Art ' + t.k);
    const host = document.createElement('div'); host.innerHTML = A.picSvg(t.fig);
    const drawn = [...host.querySelectorAll('[data-part]')].map((e) => e.getAttribute('data-part'));
    PARTS.forEach((p) => { const has = drawn.indexOf(p) >= 0; if (has !== (t.fig.parts.indexOf(p) >= 0)) fail(tag + ': Teil ' + p + ' im Bild ' + (has ? 'da, soll fehlen' : 'fehlt, soll da sein')); });
  };

  const checkHand = (t, tag) => {
    const id = t.k.slice(2), p = TRUTH[id];
    stats.hand[id] = (stats.hand[id] || 0) + 1;
    if (!p) return fail(tag + ': Aufgabe ' + id + ' fehlt in der Prüf-Tabelle');
    const hit = t.opts.filter((o) => p.test(o));
    if (hit.length !== 1 || hit[0] !== t.a) fail(tag + ': ' + id + ': Antwort laut Prüf-Tabelle ' + hit.length + 'x, gemeint ' + t.a);
    if (FRAGE[id] && !FRAGE[id].test(t.q)) fail(tag + ': ' + id + ': Frage ohne Stichwort');
    if (id === 'sz-tuer') {
      // Bild: die Tür muss auf der Fahrbahnseite des geparkten Autos sitzen (dort, wo der Radfahrer fährt) und in die Fahrbahn aufschwingen
      const h = document.createElement('div'); h.innerHTML = A.picSvg(t.fig);
      const pk = h.querySelector('.fr-parked'), dr = h.querySelector('.fr-door'), cy = h.querySelector('.fr-cyc');
      if (!pk || !dr || !cy) fail(tag + ': Türbild ohne Auto, Tür oder Radfahrer');
      else {
        const car = Number(pk.getAttribute('data-x')), bike = Number(cy.getAttribute('data-x')), hx = Number(dr.getAttribute('data-hinge').split(',')[0]), ox = Number(dr.getAttribute('data-open-x'));
        const side = bike < car ? -1 : 1; // auf welcher Seite des Autos fährt der Radfahrer?
        if (Math.sign(hx - car) !== side) fail(tag + ': Tür sitzt auf der falschen Seite des Autos (Bordsteinseite statt Fahrbahnseite)');
        if (Math.sign(ox - hx) !== side) fail(tag + ': Tür schwingt nicht zur Fahrbahn hin auf');
        if (Math.abs(hx - car) > 14) fail(tag + ': Scharnier der Tür sitzt nicht am Auto');
      }
      if (!/Fahrertür|Tür/.test(t.q)) fail(tag + ': Frage zur Tür ohne Tür');
    }
    if (id === 'ab-einordnen') { if (!t.fig || t.fig.k !== 'einordnen') fail(tag + ': ab-einordnen ohne Bild'); }
  };

  const checkHz = (t, tag) => {
    const side = t.fig && t.fig.side, want = { links: 'nach links abbiegen', rechts: 'nach rechts abbiegen' }[side];
    if (!want) return fail(tag + ': Handzeichen ohne Seite');
    const hit = t.opts.filter((o) => o.indexOf(want) >= 0);
    if (hit.length !== 1 || hit[0] !== t.a) fail(tag + ': Handzeichen ' + side + ' ↔ ' + t.a);
    const host = document.createElement('div'); host.innerHTML = A.picSvg(t.fig);
    const h = host.querySelector('[data-hand]');
    if (!h || h.getAttribute('data-hand') !== side) fail(tag + ': Handzeichen im Bild ' + (h && h.getAttribute('data-hand')));
  };

  /* ------------------------------------------------------------------ Aufgaben erzeugen und prüfen ------------------------------------------------------------------ */
  const SIGN_RX = /(\d{3}(\.\d)?)/;
  void SIGN_RX;
  const textOf = (t) => [t.q, t.tip, t.why, t.an].concat(t.optSigns ? [] : t.opts).join(' | ');
  const seenHand = {}, seenKinds = {}, sigSeen = {};
  ids.forEach((id) => {
    const means = [], cnt = [];
    for (let lv = 1; lv <= 8; lv++) {
      const vals = [], dist = new Set(), inhalt = new Set();
      for (let i = 0; i < n; i++) {
        let t;
        const tag = id + ' L' + lv + ' #' + i;
        try { t = A.gen(id, lv); } catch (e) { fail(tag + ': Ausnahme ' + e.message); continue; }
        stats.checked++;
        total[id] = (total[id] || 0) + 1;
        vals.push(t.m.val);
        dist.add(t.k + '/' + (t.fig && t.fig.scene ? JSON.stringify(t.fig.scene) : t.fig ? JSON.stringify(t.fig) : '') + '/' + t.q + '/' + (t.opts || []).join(','));
        // verschiedene INHALTE: Reihenfolge der Antworten und Verzierungen des Bildes zählen nicht mit
        inhalt.add(t.k + '/' + (t.fig && t.fig.scene ? JSON.stringify(t.fig.scene) : t.k.indexOf('fehlt') === 0 ? t.a : t.fig ? JSON.stringify(t.fig) : t.q));
        seenKinds[id + ':' + (t.k.indexOf('h:') === 0 ? 'h' : t.k)] = 1;
        stats.byKind[t.k.indexOf('h:') === 0 ? 'hand' : t.k] = (stats.byKind[t.k.indexOf('h:') === 0 ? 'hand' : t.k] || 0) + 1;
        const tg = tag + ' (' + t.k + ')';
        // Form
        const lint = A.lint(t); if (lint.length) fail(tg + ': Lint ' + lint.join('; '));
        if (t.skill !== id || t.lv !== lv) fail(tg + ': Fertigkeit/Stufe');
        // Wiederaufbau
        let again; try { again = A.build(t.skill, t.k, t.p); } catch (e) { fail(tg + ': Wiederaufbau wirft ' + e.message); again = null; }
        if (again && !eq(again, t)) fail(tg + ': Wiederaufbau ergibt eine andere Aufgabe');
        // richtige Antwort angenommen, jede falsche abgelehnt
        const wrongs = t.ui === 'order' ? perms(t.opts.join('')).filter((x) => x !== t.a) : t.opts.filter((o) => o !== t.a);
        if (!A.check(t, t.a)) fail(tg + ': richtige Antwort abgelehnt');
        wrongs.forEach((w) => { if (A.check(t, w)) fail(tg + ': falsche Antwort angenommen ' + w); });
        if (t.ui === 'choice' && !t.optSigns && !t.letters && /(^|\s)(richtig|falsch)(\s|$)/i.test(t.opts.join(' ')) && false) fail(tg);
        // Texte
        const tx = textOf(t);
        if (/\b(Sonnet|Opus|Haiku|Claude|GPT)\b/i.test(tx)) fail(tg + ': Modellname im Text');
        if (/Helm/.test(tx) && /Pflicht/.test(tx) && !/(keine|nicht|ohne) (Helm)?[A-Za-zß ]{0,25}Pflicht|keine Helmpflicht|Pflicht[^.]{0,40}(nicht|keine)|ist keine Pflicht/.test(tx) && !/Was gehört nicht zur vorgeschriebenen/.test(t.q)) fail(tg + ': Helm und „Pflicht“ ohne Verneinung: ' + tx.slice(0, 140));
        if (/Helm/.test(t.why + t.a) && /Pflicht für Kinder|Helmpflicht für Kinder/.test(t.why + t.a)) fail(tg + ': Helmpflicht behauptet');
        if (/Grünpfeil|Grünen Pfeil|grüner Pfeil/i.test(tx)) fail(tg + ': Grünpfeil (bewusst nicht im Spiel)');
        if (/Kopfhörer/.test(t.a + t.why) && /(verboten|Verbot|Gesetz)/.test(t.a + t.why.replace(/Das ist kein Gesetz/, ''))) fail(tg + ': Kopfhörer als Verbot dargestellt');
        if (/\b30 ?km\/h\b|30 Kilometer pro Stunde/.test(t.a + t.why) && /Fahrradstra/.test(t.q + t.why + t.a)) fail(tg + ': Tempo in der Fahrradstraße (nicht belegt)');
        // Tipp verrät die Antwort nicht (eigener Vergleich: jede Antwort ab 5 Zeichen, auch Teilwörter ab 8)
        if (!t.optSigns && !t.letters && t.ui === 'choice') {
          const a = norm(t.a), tip = norm(t.tip);
          if (a.length >= 5 && tip.indexOf(a) >= 0) fail(tg + ': Tipp enthält die Antwort');
          const key = a.replace(/[^a-zäöüß0-9, ]/g, '').split(/\s+/).filter((w) => w.length >= 9)[0];
          if (key && t.opts.filter((o) => norm(o).indexOf(key) >= 0).length === 1 && tip.indexOf(key) >= 0) fail(tg + ': Tipp enthält das Schlüsselwort „' + key + '“ der Antwort');
        }
        if (t.tip === t.why) fail(tg + ': Tipp und Erklärung gleich');
        if (t.why.length > 320) fail(tg + ': Erklärung zu lang für ein Kind (' + t.why.length + ')');
        (t.f || []).forEach((f) => { const F = A.FAKTEN[f]; if (!F) fail(tg + ': Fakt ' + f + ' fehlt'); else if (new Set(F.s).size < 2) fail(tg + ': Fakt ' + f + ' hat weniger als zwei Quellen'); });
        // Inhalt je Art
        if (t.fig && t.fig.k === 'scene') { checkScene(t, tg); }
        else if (t.k === 'fehlt1' || t.k === 'fehlt2') checkBike(t, tg);
        else if (t.k === 'hz') checkHz(t, tg);
        else if (['b2n', 'n2b', 'art', 'bed'].indexOf(t.k) >= 0) { checkSign(t, tg); if (t.fig && t.fig.no) sigSeen[t.fig.no] = 1; if (t.optSigns) t.opts.forEach((o) => { sigSeen[o] = 1; }); }
        else if (t.k.indexOf('h:') === 0) { checkHand(t, tg); seenHand[t.k.slice(2)] = 1; }
        else fail(tg + ': unbekannte Art ' + t.k);
        // Bilder dürfen keine fremden Dateien laden
        if (t.fig) { const mk = A.picSvg(t.fig); if (/<image|xlink:href|href=|data:image|url\(http|<script|onload=|<foreignObject/i.test(mk)) fail(tg + ': Bild enthält fremde Bestandteile'); if (!/^<svg/.test(mk.trim())) fail(tg + ': Bild ist kein SVG'); }
      }
      const mean = vals.reduce((a, b) => a + b, 0) / (vals.length || 1);
      means.push(mean); cnt.push(dist.size);
      rows.push([id, lv, dist.size, Math.round(mean * 100) / 100, inhalt.size]);
      if (dist.size < Math.min(15, n * 0.4)) fail(id + ' L' + lv + ': nur ' + dist.size + ' verschiedene Aufgaben');
      // Vorrat der Fertigkeiten mit handgeschriebenen Fragen: auf jeder Stufe mehr verschiedene Inhalte als eine Runde Aufgaben hat (8), ab Stufe 4 genug für fast zwei Runden,
      // bei den Regeln überall. (Zeichen: Auf Stufe 1 kommen mit Absicht nur die sechs bekanntesten.)
      const soll = id === 'frzeichen' ? 0 : id === 'frregeln' || lv >= 4 ? 13 : lv === 3 ? 11 : 9;
      if (n >= 150 && inhalt.size < soll) fail(id + ' L' + lv + ': nur ' + inhalt.size + ' verschiedene Inhalte (mindestens ' + soll + ')');
    }
    const rho = Math.round(spear(means) * 100) / 100;
    let drop = 0; for (let i = 1; i < means.length; i++) drop = Math.max(drop, means[i - 1] - means[i]);
    const span = means[7] - means[0];
    mono.push({ id, rho, drop: Math.round(drop * 100) / 100, span: Math.round(span * 100) / 100, means: means.map((m) => Math.round(m * 100) / 100) });
  });

  /* ------------------------------------------------------------------ Abdeckung ------------------------------------------------------------------ */
  const handAll = [].concat(...Object.keys(A.ITEMS).map((k) => A.ITEMS[k]));
  handAll.forEach((it) => { if (/\bnie(mals)?\b[^.]{0,30}Vorrang|immer Vorrang|stets Vorrang/.test(it.tip + ' ' + it.why) && !/Fahrräder haben immer/.test(it.a)) fail('Aufgabe ' + it.id + ': pauschale Vorrangaussage im Tipp oder Merksatz: ' + it.tip + ' / ' + it.why); });
  handAll.forEach((it) => { if (!TRUTH[it.id]) fail('Prüf-Tabelle: Aufgabe ' + it.id + ' fehlt'); });
  Object.keys(TRUTH).forEach((id) => { if (!handAll.some((it) => it.id === id)) fail('Prüf-Tabelle: Kennung ' + id + ' gibt es nicht'); });
  handAll.forEach((it) => { if (!seenHand[it.id] && n >= 40) fail('Handaufgabe ' + it.id + ' wurde nie gezogen'); });
  if (A.ZEICHEN.length !== MAXSIGNS || A.ZEICHEN.some((z) => !NAME[z.no] || norm(z.n) !== NAME[z.no])) fail('Zeichentabelle weicht von der Prüf-Tabelle ab');
  A.ZEICHEN.forEach((z) => { if (GRP(z.no).charAt(0).toLowerCase() !== { g: 'g', v: 'v', r: 'r' }[z.g]) fail('Gruppe von Zeichen ' + z.no + ' (' + z.g + ') weicht vom Nummernkreis ab'); if (!MEAN[z.no] || !MEAN[z.no].test(z.mean)) fail('Bedeutung von Zeichen ' + z.no + ' passt nicht zur Prüf-Tabelle'); });
  Object.keys(NAME).forEach((no) => { if (!sigSeen[no] && n >= 40) fail('Zeichen ' + no + ' kam in keiner Aufgabe vor'); });
  // alle Zeichen: eigene Zeichnung, paarweise verschieden, keine fremden Bilddateien
  const marks = {};
  Object.keys(NAME).forEach((no) => {
    const m = A.signSvg(no, '');
    if (/<image|href=|data:image|<script/i.test(m)) fail('Zeichen ' + no + ' enthält fremde Bestandteile');
    if (marks[m]) fail('Zeichen ' + no + ' und ' + marks[m] + ' sind gleich gezeichnet');
    marks[m] = no;
  });
  // Fakten
  Object.keys(A.FAKTEN).forEach((f) => { const F = A.FAKTEN[f]; if (new Set(F.s).size < 2) fail('Fakt ' + f + ': weniger als zwei Quellen'); F.s.forEach((q) => { if (!A.QUELLEN[q]) fail('Fakt ' + f + ': Quelle ' + q + ' fehlt'); }); });
  if (A.QUELLEN.stvzo66a) fail('Quelle § 66a StVZO: gilt nicht für Fahrräder (richtig: § 67 StVZO und § 17 StVO)');
  if (!A.FAKTEN.licht || A.FAKTEN.licht.s.indexOf('stvo17') < 0 || A.FAKTEN.licht.s.indexOf('stvzo67') < 0 || !A.QUELLEN.stvo17 || !/__17\.html/.test(A.QUELLEN.stvo17.u)) fail('Fakt Licht: braucht § 17 StVO und § 67 StVZO als Quellen');
  const F250 = A.FAKTEN.verbot250; if (!F250 || !/schieben/.test(F250.t) || F250.s.length < 2 || !F250.s.some((q) => A.QUELLEN[q] && A.QUELLEN[q].k === 'recht')) fail('Fakt Zeichen 250 (Rad schieben): zwei Quellen, davon eine Rechtsquelle, nötig');
  A.ZEICHEN.filter((z) => /schieben/.test(z.mean)).forEach((z) => { if (!(z.f || []).some((f) => A.FAKTEN[f] && /schieben/.test(A.FAKTEN[f].t))) fail('Zeichen ' + z.no + ': „schieben“ in der Bedeutung ohne belegenden Fakt'); });
  const FH = A.FAKTEN.helm; if (!FH || !/keine Helmpflicht/.test(FH.t) || !/empfohlen/.test(FH.t)) fail('Fakt Helm: muss „keine Helmpflicht“ und „empfohlen“ sagen');
  // Quellen: jede Rechtsregel stützt sich auf mindestens eine Rechtsquelle (Art „recht“) und eine zweite, unabhängige Quelle
  const LEGAL = ['rechtsVorLinks', 'vorfahrtZeichen', 'linksGegen', 'ampelRad', 'zebra', 'abstand', 'gehweg', 'licht', 'bremsen', 'klingel', 'pedal', 'seite', 'handy', 'freihaendig'];
  LEGAL.forEach((f) => { const F = A.FAKTEN[f]; if (!F) return fail('Rechtsfakt ' + f + ' fehlt'); if (!F.s.some((q) => A.QUELLEN[q] && A.QUELLEN[q].k === 'recht')) fail('Rechtsfakt ' + f + ' ohne Rechtsquelle'); if (F.s.filter((q) => A.QUELLEN[q] && A.QUELLEN[q].k !== 'recht').length < 1) fail('Rechtsfakt ' + f + ' ohne zweite Quelle anderer Art'); });
  Object.keys(seenKinds).forEach((k) => { stats.kinds[k] = 1; });
  ids.forEach((id) => { total[id] = total[id] || 0; });
  return { bad, rows, mono, total, stats: { checked: stats.checked, scenes: stats.scenes, byKind: stats.byKind, kinds: Object.keys(stats.kinds).length, hand: Object.keys(stats.hand).length } };
};
