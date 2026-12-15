/* Eigenschaftsprüfung des Kartenmeisters (js/games/klasse4/atlas-tasks.js, Daten in atlas-daten.js). Die Funktion läuft IM BROWSER (page.evaluate) und wird von
   tests/lint-atlas.js (Kommandozeile) und tests/suites/atlas.js (Suite atlas, Job „logik“) gemeinsam benutzt.

   Unabhängiger Löser: Der Erzeuger zieht seine Antworten aus den Tabellen von atlas-daten.js (A.RBZ, A.LAENDER, A.EU_NB …). Dieser Prüfer benutzt dagegen
   - eigene Faktentabellen (hier unten, von Hand aus amtlichen Quellen geschrieben, andere Schreibweise: nach Namen statt nach Kennungen),
   - die Geometrie der ausgelieferten Karten (Punkt-im-Vieleck mit eigenem Pfad-Leser, gemeinsame Eckpunkte für Nachbarschaft, Abstand zu Flussläufen),
   - Winkelrechnung für Himmelsrichtungen und gedrehte Pläne (Bildschirmwinkel minus Nordpfeil),
   - und liest die Aufgabe nur aus Fragetext und Bild (nicht aus t.a): Frage → Antwort wird neu berechnet, jede Antwortmöglichkeit einzeln als wahr/falsch bewertet.
   Genau eine Antwort muss wahr sein, und sie muss die vom Erzeuger gemeinte sein. Dazu: Wiederaufbau aus Art + Bauplan, Annahme der richtigen und Ablehnung jeder falschen
   Antwort, Tipp verrät die Lösung nicht (Lint), Tippaufgaben haben eine gleichwertige Auswahlaufgabe als Ersatz, Vielfalt, Schwierigkeitsmaß steigt (Spearman, Rückgang, Spanne). */
module.exports = function atlasProps(n) {
  const K = window.LT.k4, A = K.at, bad = [], rows = [], mono = [], total = {}, stats = { checked: 0, byKind: {} };
  const rank = (a) => a.map((v) => a.filter((x) => x < v).length + (a.filter((x) => x === v).length - 1) / 2);
  const spear = (a) => { const r = rank(a), l = a.map((_, i) => i), mr = (a.length - 1) / 2; let nn = 0, d1 = 0, d2 = 0; r.forEach((x, i) => { nn += (x - mr) * (l[i] - mr); d1 += (x - mr) ** 2; d2 += (l[i] - mr) ** 2; }); return d1 && d2 ? nn / Math.sqrt(d1 * d2) : 0; };
  const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const fmt = (v) => String(v).replace('.', ',');

  /* ------------------------------------------------------------------ eigene Geometrie ------------------------------------------------------------------ */
  const parseRings = (d) => { // SVG-Pfad (M m L l H h V v Z z) → Liste von Ringen [[x,y] …]
    const tk = d.match(/[a-zA-Z]|-?\d*\.?\d+(?:e-?\d+)?/g) || [], out = []; let cur = null, x = 0, y = 0, cmd = '', i = 0, sx = 0, sy = 0;
    const num = () => Number(tk[i++]);
    while (i < tk.length) {
      if (/[a-zA-Z]/.test(tk[i])) cmd = tk[i++];
      if (cmd === 'z' || cmd === 'Z') { if (cur) { out.push(cur); cur = null; } x = sx; y = sy; continue; }
      if (cmd === 'M' || cmd === 'm') { const a = num(), b = num(); if (cur) out.push(cur); x = cmd === 'm' ? x + a : a; y = cmd === 'm' ? y + b : b; sx = x; sy = y; cur = [[x, y]]; cmd = cmd === 'm' ? 'l' : 'L'; continue; }
      if (cmd === 'l' || cmd === 'L') { const a = num(), b = num(); x = cmd === 'l' ? x + a : a; y = cmd === 'l' ? y + b : b; } else if (cmd === 'h' || cmd === 'H') { const a = num(); x = cmd === 'h' ? x + a : a; } else if (cmd === 'v' || cmd === 'V') { const b = num(); y = cmd === 'v' ? y + b : b; } else { i++; continue; }
      if (!cur) cur = [[x, y]]; else cur.push([x, y]);
    }
    if (cur) out.push(cur);
    return out;
  };
  const inRing = (px, py, r) => { let c = false; for (let a = 0, b = r.length - 1; a < r.length; b = a++) { const [x1, y1] = r[a], [x2, y2] = r[b]; if ((y1 > py) !== (y2 > py) && px < ((x2 - x1) * (py - y1)) / (y2 - y1) + x1) c = !c; } return c; };
  const MAPS = A.maps, cache = {};
  const polys = (m, id) => { const k = m + id; if (!cache[k]) { const r = MAPS[m].reg.find((x) => x.id === id); cache[k] = r ? parseRings(r.d) : null; } return cache[k]; };
  const inside = (m, id, x, y) => { const rs = polys(m, id); return !!rs && rs.reduce((c, r) => (inRing(x, y, r) ? !c : c), false); };
  const area = (m, id) => { const r = MAPS[m].reg.find((x) => x.id === id); return r ? (r.bb[2] - r.bb[0]) * (r.bb[3] - r.bb[1]) : 1e12; };
  const pt = (m, id) => MAPS[m].pts.find((p) => p.id === id);
  const regOf = (m, id) => MAPS[m].reg.find((x) => x.id === id);
  const nameOfId = (m, id) => { const p = pt(m, id), r = regOf(m, id), l = MAPS[m].lak && MAPS[m].lak.find((x) => x.id === id), v = MAPS[m].riv && MAPS[m].riv.find((x) => x.id === id); return (p || r || l || v || {}).n; };
  /** kleinstes Gebiet (nicht Umgebung bei Land-Karten gleichwertig, Meer ausgenommen), das den Punkt enthält */
  const regionAt = (m, x, y, filter) => { let best = null; MAPS[m].reg.forEach((r) => { if (r.sea || (filter && !filter(r))) return; if (inside(m, r.id, x, y) && (!best || area(m, r.id) < area(m, best))) best = r.id; }); return best; };
  const verts = (m, id) => { const s = new Set(); (polys(m, id) || []).forEach((r) => r.forEach(([x, y]) => s.add(Math.round(x) + ',' + Math.round(y)))); return s; };
  const sharedVerts = (m, a, b) => { const va = verts(m, a), vb = verts(m, b); let c = 0; va.forEach((k) => { if (vb.has(k)) c++; }); return c; };
  const minDist = (m, a, b) => { let best = 1e9; (polys(m, a) || []).forEach((ra) => ra.forEach(([x1, y1]) => (polys(m, b) || []).forEach((rb) => rb.forEach(([x2, y2]) => { const d = Math.hypot(x1 - x2, y1 - y2); if (d < best) best = d; })))); return best; };
  const segDist = (px, py, x1, y1, x2, y2) => { const dx = x2 - x1, dy = y2 - y1, l = dx * dx + dy * dy; let t = l ? ((px - x1) * dx + (py - y1) * dy) / l : 0; t = Math.max(0, Math.min(1, t)); return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy)); };
  const riverDist = (m, rid, x, y) => { const r = MAPS[m].riv.find((q) => q.id === rid); if (!r) return 1e9; let best = 1e9; parseRings(r.d).forEach((p) => { for (let i = 1; i < p.length; i++) best = Math.min(best, segDist(x, y, p[i - 1][0], p[i - 1][1], p[i][0], p[i][1])); }); return best; };

  /* ------------------------------------------------------------------ eigene Fakten (nach Namen) ------------------------------------------------------------------ */
  // Quelle: Bayerische Staatsregierung / Regierungen der Bezirke (Sitz der Regierung), Statistik der Länder (Landeshauptstädte), Grundwissen Hauptstädte Europas
  const SEAT = { Oberbayern: 'München', Niederbayern: 'Landshut', Oberpfalz: 'Regensburg', Oberfranken: 'Bayreuth', Mittelfranken: 'Ansbach', Unterfranken: 'Würzburg', Schwaben: 'Augsburg' };
  const RBZ_NB = { Oberbayern: ['Mittelfranken', 'Niederbayern', 'Oberpfalz', 'Schwaben'], Niederbayern: ['Oberbayern', 'Oberpfalz'], Oberpfalz: ['Mittelfranken', 'Niederbayern', 'Oberbayern', 'Oberfranken'],
    Oberfranken: ['Mittelfranken', 'Oberpfalz', 'Unterfranken'], Mittelfranken: ['Oberbayern', 'Oberfranken', 'Oberpfalz', 'Schwaben', 'Unterfranken'], Unterfranken: ['Mittelfranken', 'Oberfranken'], Schwaben: ['Mittelfranken', 'Oberbayern'] };
  const CITY_RBZ = { 'München': 'Oberbayern', 'Nürnberg': 'Mittelfranken', 'Augsburg': 'Schwaben', 'Regensburg': 'Oberpfalz', 'Würzburg': 'Unterfranken', 'Ingolstadt': 'Oberbayern', 'Passau': 'Niederbayern', 'Bamberg': 'Oberfranken',
    'Bayreuth': 'Oberfranken', 'Landshut': 'Niederbayern', 'Rosenheim': 'Oberbayern', 'Kempten (Allgäu)': 'Schwaben', 'Garmisch-Partenkirchen': 'Oberbayern', 'Aschaffenburg': 'Unterfranken', 'Schweinfurt': 'Unterfranken', 'Erlangen': 'Mittelfranken',
    'Fürth': 'Mittelfranken', 'Ansbach': 'Mittelfranken', 'Hof': 'Oberfranken', 'Coburg': 'Oberfranken', 'Straubing': 'Niederbayern', 'Amberg': 'Oberpfalz', 'Weiden': 'Oberpfalz', 'Memmingen': 'Schwaben',
    'Lindau (Bodensee)': 'Schwaben', 'Neu-Ulm': 'Schwaben', 'Freising': 'Oberbayern', 'Berchtesgaden': 'Oberbayern', 'Deggendorf': 'Niederbayern', 'Kelheim': 'Niederbayern' };
  const CITY_RIVER = { 'München': 'Isar', 'Landshut': 'Isar', 'Freising': 'Isar', 'Würzburg': 'Main', 'Schweinfurt': 'Main', 'Aschaffenburg': 'Main', 'Regensburg': 'Donau', 'Ingolstadt': 'Donau', 'Neu-Ulm': 'Donau', 'Donauwörth': 'Donau',
    'Kelheim': 'Donau', 'Straubing': 'Donau', 'Rosenheim': 'Inn', 'Füssen': 'Lech', 'Landsberg am Lech': 'Lech' };
  const RIVER_MOUTH = { Main: 'in den Rhein', Isar: 'in die Donau', Inn: 'in die Donau', Lech: 'in die Donau', Donau: 'in das Schwarze Meer', Rhein: 'in die Nordsee', Elbe: 'in die Nordsee' };
  const MOUTH_ART = { 'den Rhein': 'Rhein', 'die Donau': 'Donau', 'das Schwarze Meer': 'Schwarzes Meer', 'die Nordsee': 'Nordsee' };
  const LAND_CAP = { 'Bayern': 'München', 'Baden-Württemberg': 'Stuttgart', 'Niedersachsen': 'Hannover', 'Nordrhein-Westfalen': 'Düsseldorf', 'Brandenburg': 'Potsdam', 'Mecklenburg-Vorpommern': 'Schwerin', 'Sachsen': 'Dresden',
    'Schleswig-Holstein': 'Kiel', 'Hessen': 'Wiesbaden', 'Thüringen': 'Erfurt', 'Sachsen-Anhalt': 'Magdeburg', 'Rheinland-Pfalz': 'Mainz', 'Saarland': 'Saarbrücken', 'Berlin': 'Berlin', 'Hamburg': 'Hamburg', 'Bremen': 'Bremen' };
  // Landgrenzen zwischen Bundesländern (amtliche Gebietsgrenzen; Stadtstaaten mit ihren Umlandländern)
  const LAND_NB = { 'Schleswig-Holstein': ['Hamburg', 'Mecklenburg-Vorpommern', 'Niedersachsen'], 'Hamburg': ['Niedersachsen', 'Schleswig-Holstein'], 'Mecklenburg-Vorpommern': ['Brandenburg', 'Niedersachsen', 'Schleswig-Holstein'],
    'Niedersachsen': ['Brandenburg', 'Bremen', 'Hamburg', 'Hessen', 'Mecklenburg-Vorpommern', 'Nordrhein-Westfalen', 'Sachsen-Anhalt', 'Schleswig-Holstein', 'Thüringen'], 'Bremen': ['Niedersachsen'],
    'Brandenburg': ['Berlin', 'Mecklenburg-Vorpommern', 'Niedersachsen', 'Sachsen', 'Sachsen-Anhalt'], 'Berlin': ['Brandenburg'], 'Sachsen-Anhalt': ['Brandenburg', 'Niedersachsen', 'Sachsen', 'Thüringen'],
    'Sachsen': ['Brandenburg', 'Bayern', 'Sachsen-Anhalt', 'Thüringen'], 'Thüringen': ['Bayern', 'Hessen', 'Niedersachsen', 'Sachsen', 'Sachsen-Anhalt'], 'Hessen': ['Baden-Württemberg', 'Bayern', 'Niedersachsen', 'Nordrhein-Westfalen', 'Rheinland-Pfalz', 'Thüringen'],
    'Nordrhein-Westfalen': ['Hessen', 'Niedersachsen', 'Rheinland-Pfalz'], 'Rheinland-Pfalz': ['Baden-Württemberg', 'Hessen', 'Nordrhein-Westfalen', 'Saarland'], 'Saarland': ['Rheinland-Pfalz'],
    'Baden-Württemberg': ['Bayern', 'Hessen', 'Rheinland-Pfalz'], 'Bayern': ['Baden-Württemberg', 'Hessen', 'Sachsen', 'Thüringen'] };
  // Hamburg liegt an der Elbe (nicht am Meer), Bremen hat mit Bremerhaven Küste: beide werden in Küstenfragen nie als Antwort oder Ablenker gebraucht (Stadtstaaten)
  const NORDSEE = ['Schleswig-Holstein', 'Niedersachsen', 'Bremen'], OSTSEE = ['Schleswig-Holstein', 'Mecklenburg-Vorpommern']; // Bremen hat mit Bremerhaven Küste, Hamburg liegt an der Elbe; Stadtstaaten kommen in Küstenfragen nie vor
  // Staaten an der Landgrenze eines Bundeslandes (ohne Bodensee: dort ist die Grenze nicht festgelegt)
  const LAND_STAAT = { 'Schleswig-Holstein': ['Dänemark'], 'Mecklenburg-Vorpommern': ['Polen'], 'Brandenburg': ['Polen'], 'Sachsen': ['Polen', 'Tschechien'], 'Bayern': ['Österreich', 'Tschechien'], 'Baden-Württemberg': ['Frankreich', 'Schweiz'],
    'Rheinland-Pfalz': ['Frankreich', 'Luxemburg', 'Belgien'], 'Saarland': ['Frankreich', 'Luxemburg'], 'Nordrhein-Westfalen': ['Belgien', 'Niederlande'], 'Niedersachsen': ['Niederlande'] };
  const BY_STAAT = ['Österreich', 'Tschechien'];
  const EU_CAP = { 'Frankreich': 'Paris', 'Spanien': 'Madrid', 'Italien': 'Rom', 'Deutschland': 'Berlin', 'Vereinigtes Königreich': 'London', 'Polen': 'Warschau', 'Schweden': 'Stockholm', 'Norwegen': 'Oslo', 'Finnland': 'Helsinki',
    'Portugal': 'Lissabon', 'Österreich': 'Wien', 'Griechenland': 'Athen', 'Irland': 'Dublin', 'Dänemark': 'Kopenhagen', 'Ungarn': 'Budapest', 'Tschechien': 'Prag', 'Niederlande': 'Amsterdam', 'Belgien': 'Brüssel', 'Schweiz': 'Bern', 'Luxemburg': 'Luxemburg' };
  // Landgrenzen (amtlich, ohne Zwergstaaten außerhalb der Auswahl); Vereinigtes Königreich / Irland werden bewusst nicht gefragt
  // Staaten nur durch einen schmalen Meeresarm getrennt (Öresund, Skagerrak, Ostsee, Straße von Otranto): kein Staat dieser Paare darf in einer Nachbarschaftsfrage neben dem anderen als Antwort stehen
  const SEA_NEAR = [['Dänemark', 'Schweden'], ['Dänemark', 'Norwegen'], ['Deutschland', 'Schweden'], ['Polen', 'Schweden'], ['Dänemark', 'Polen'], ['Griechenland', 'Italien'], ['Deutschland', 'Norwegen']];
  const seaNear = (a, b) => SEA_NEAR.some((p) => p.indexOf(a) >= 0 && p.indexOf(b) >= 0);
  const EU_NB = { 'Frankreich': ['Belgien', 'Deutschland', 'Italien', 'Luxemburg', 'Schweiz', 'Spanien'], 'Spanien': ['Frankreich', 'Portugal'], 'Italien': ['Frankreich', 'Österreich', 'Schweiz'],
    'Deutschland': ['Belgien', 'Dänemark', 'Frankreich', 'Luxemburg', 'Niederlande', 'Österreich', 'Polen', 'Schweiz', 'Tschechien'], 'Polen': ['Deutschland', 'Tschechien'], 'Schweden': ['Finnland', 'Norwegen'], 'Norwegen': ['Finnland', 'Schweden'],
    'Finnland': ['Norwegen', 'Schweden'], 'Portugal': ['Spanien'], 'Österreich': ['Deutschland', 'Italien', 'Schweiz', 'Tschechien', 'Ungarn'], 'Griechenland': [], 'Dänemark': ['Deutschland'], 'Ungarn': ['Österreich'],
    'Tschechien': ['Deutschland', 'Österreich', 'Polen'], 'Niederlande': ['Belgien', 'Deutschland'], 'Belgien': ['Deutschland', 'Frankreich', 'Luxemburg', 'Niederlande'], 'Schweiz': ['Deutschland', 'Frankreich', 'Italien', 'Österreich'],
    'Luxemburg': ['Belgien', 'Deutschland', 'Frankreich'] };
  const KONT = ['Afrika', 'Südamerika', 'Nordamerika', 'Asien', 'Australien (Ozeanien)', 'Europa', 'Antarktis'];
  const OBJ = { baeckerei: 'Bäckerei', bahnhof: 'Bahnhof', bauernhof: 'Bauernhof', brunnen: 'Brunnen', feuerwehr: 'Feuerwehr', kirche: 'Kirche', rathaus: 'Rathaus', schule: 'Schule', schwimmbad: 'Schwimmbad', spielplatz: 'Spielplatz', sportplatz: 'Sportplatz', teich: 'Teich' };
  const D8 = { 'Norden': 0, 'Nordosten': 45, 'Osten': 90, 'Südosten': 135, 'Süden': 180, 'Südwesten': 225, 'Westen': 270, 'Nordwesten': 315 };
  const ROSE = { N: 'Norden', NO: 'Nordosten', O: 'Osten', SO: 'Südosten', S: 'Süden', SW: 'Südwesten', W: 'Westen', NW: 'Nordwesten' };
  const dirName = (deg) => { const a = ((Math.round(deg) % 360) + 360) % 360; return Object.keys(D8).find((k) => D8[k] === a); };
  const mod = (v) => ((v % 360) + 360) % 360;
  const SHAPE = { kreis: 'der Kreis', quadrat: 'das Quadrat', dreieck: 'das Dreieck', stern: 'der Stern', raute: 'die Raute', kreuz: 'das Kreuz' };
  const COL = { rot: 'rote', blau: 'blaue', gruen: 'grüne', gelb: 'gelbe', violett: 'violette', orange: 'orange' };
  const symWord = (s) => { const sh = SHAPE[s.s], art = sh.split(' ')[0], nm = sh.split(' ')[1]; return art + ' ' + COL[s.c] + (s.c === 'orange' ? '' : '') + ' ' + nm; };
  const FARBE_BED = { Blau: 'Wasser', 'Grün': 'Wald', Braun: 'Gebirge' };
  const FARBE_VON = { Wasser: 'Blau', 'Wälder': 'Grün', Wald: 'Grün', 'hohe Berge': 'Braun' };
  const ZEICHEN = { 'ein Fluss': 'als blaue Linie', 'ein See': 'als blaue Fläche', 'ein Wald': 'als grüne Fläche', 'eine Stadt': 'als Punkt oder kleiner Kreis' };
  const TYP = { 'Du suchst in einer fremden Stadt den Weg zum Schwimmbad.': 'ein Stadtplan', 'Du willst wissen, wo die Länder der Erde liegen.': 'eine Weltkarte', 'Du willst im Gebirge wandern': 'eine Wanderkarte',
    'Welche Karte zeigt Gebirge, Tiefland und Meere': 'eine physische Karte', 'Welche Karte zeigt die Grenzen der Staaten': 'eine politische Karte' };
  const GEB = { 'B_alpen': 'Alpen', 'B_bayrwald': 'Bayerischer Wald', 'B_fichtel': 'Fichtelgebirge', 'B_frankenwald': 'Frankenwald', 'B_rhoen': 'Rhön', 'B_spessart': 'Spessart' };
  const strip = (s) => s.replace(/ /g, ' ');
  const byName = (names, s) => names.filter((nm) => s.indexOf(nm) >= 0).sort((a, b) => b.length - a.length)[0]; // längster Treffer (Sachsen / Sachsen-Anhalt)
  const objIn = (s) => Object.keys(OBJ).find((id) => s.indexOf(OBJ[id]) >= 0);
  const artIn = (name) => name; // Fragen nennen den Namen mit oder ohne Artikel; wir suchen den Namen im Text

  /* ------------------------------------------------------------------ Löser je Art: liefert { ok(option|Kennung) → Wahrheit, exp } ------------------------------------------------------------------ */
  const items = (t) => (t.fig && t.fig.items) || [];
  const itemById = (t, id) => items(t).find((i) => i.id === id);
  const at = (t, x, y) => items(t).filter((i) => i.x === x && i.y === y);
  const screenVec = (deg) => [Math.round(Math.sin((deg * Math.PI) / 180)), -Math.round(Math.cos((deg * Math.PI) / 180))];
  const bearing = (t, a, b) => { const dx = b.x - a.x, dy = b.y - a.y, scr = (Math.atan2(dx, -dy) * 180) / Math.PI; return mod(scr - (t.fig.arrow || 0)); };
  const cellOf = (s) => { const m = s.match(/([A-F]) ([1-5])/); return m ? [m[1].charCodeAt(0) - 65, Number(m[2]) - 1] : null; };
  const cellName = (x, y) => String.fromCharCode(65 + x) + ' ' + (y + 1);
  const SOLVE = {
    /* ------------------------------ Himmelsrichtungen ------------------------------ */
    'atrichtung/sun'(t) { const e = /geht die Sonne auf/.test(t.q) ? 'Osten' : /geht die Sonne unter/.test(t.q) ? 'Westen' : /mittags/.test(t.q) ? 'Süden' : /oben/.test(t.q) ? 'Norden' : null; return { exp: e, ok: (o) => o === e }; },
    'atrichtung/rose4'(t) { const e = ROSE[t.fig.hi]; return { exp: e, ok: (o) => o === e }; },
    'atrichtung/opp4'(t) { return SOLVE['atrichtung/dir8'](t); },
    'atrichtung/dir8'(t) {
      let e;
      if (t.fig && t.fig.t === 'rose') e = ROSE[t.fig.hi];
      else if (/gegenüber von/.test(t.q)) { const nm = Object.keys(D8).filter((k) => t.q.indexOf('von ' + k + '?') >= 0)[0]; e = dirName(D8[nm] + 180); }
      else { const m = t.q.match(/zwischen ([A-Za-zÄÖÜäöüß]+) und ([A-Za-zÄÖÜäöüß]+)\?/); const a = (D8[m[1]] * Math.PI) / 180, b = (D8[m[2]] * Math.PI) / 180; e = dirName((Math.atan2(Math.sin(a) + Math.sin(b), Math.cos(a) + Math.cos(b)) * 180) / Math.PI); }
      return { exp: e, ok: (o) => o === e };
    },
    'atrichtung/turn'(t) {
      let a = D8[t.q.match(/schaust nach ([A-Za-zÄÖÜäöüß]+)\./)[1]], rest = t.q.replace(/^Du schaust nach [A-Za-zÄÖÜäöüß]+\./, '');
      const re = /eine (Vierteldrehung|halbe Drehung|Dreivierteldrehung)( nach (links|rechts))?/g; let m;
      while ((m = re.exec(rest))) { const q = m[1] === 'Vierteldrehung' ? 90 : m[1] === 'Dreivierteldrehung' ? 270 : 180; a += m[3] === 'links' ? -q : q; }
      const e = dirName(mod(a)); return { exp: e, ok: (o) => o === e };
    },
    'atrichtung/adj'(t) {
      const s = itemById(t, t.fig.hi[0]), dir = D8[t.q.match(/direkt im ([A-Za-zÄÖÜäöüß]+)\?/)[1]];
      const v = screenVec(dir + (t.fig.arrow || 0)), cell = at(t, s.x + v[0], s.y + v[1]), e = cell.length === 1 ? cell[0].id : null;
      return { exp: e, expName: e && OBJ[e], ok: (o) => o === e, okName: (o) => e && o === OBJ[e], startName: OBJ[s.id] };
    },
    'atrichtung/between'(t) {
      const a = itemById(t, t.fig.hi[0]), tail = t.q.split('liegt')[1] || '', b = items(t).find((i) => i.id !== a.id && tail.indexOf(OBJ[i.id]) >= 0);
      const deg = bearing(t, a, b); if (deg % 45 > 1e-6 && 45 - (deg % 45) > 1e-6) return { err: 'Winkel kein Vielfaches von 45: ' + deg };
      const e = dirName(deg); return { exp: e, ok: (o) => o === e, startName: OBJ[a.id] };
    },
    'atrichtung/rot'(t) { return SOLVE['atrichtung/between'](t); },
    'atrichtung/route'(t) {
      const s = items(t).find((i) => i.id === t.fig.hi[0]); let x = s.x, y = s.y;
      const re = /(\d+) Feld(?:er)? nach (Norden|Osten|Süden|Westen)/g; let m, nst = 0;
      while ((m = re.exec(t.q))) { const v = screenVec(D8[m[2]] + (t.fig.arrow || 0)); x += v[0] * Number(m[1]); y += v[1] * Number(m[1]); nst++; }
      const cell = at(t, x, y), e = cell.length === 1 ? cell[0].id : null;
      return { exp: e, expName: e && OBJ[e], ok: (o) => o === e, okName: (o) => e && o === OBJ[e], startName: OBJ[s.id], steps: nst };
    },
    /* ------------------------------ Karten lesen ------------------------------ */
    'atkarte/farbe'(t) {
      let e = null;
      let m;
      if ((m = t.q.match(/Welche Farbe (?:hat|haben) (Wasser|Wälder|hohe Berge)/))) e = FARBE_VON[m[1]];
      else if ((m = t.q.match(/Was bedeutet die Farbe (\S+) meistens/))) e = FARBE_BED[m[1]];
      else if ((m = t.q.match(/Wie wird (ein \S+|eine \S+) auf einer Karte meistens gezeichnet/))) e = ZEICHEN[m[1]];
      return { exp: e, ok: (o) => o === e };
    },
    'atkarte/legende'(t) {
      const lg = t.fig.legend; let e;
      const sym = (id) => (lg.find((l) => l.id === id) || {}).sym;
      if (/markierte Zeichen/.test(t.q)) { const it = itemById(t, t.fig.hi[0]); const l = lg.find((x) => eq(x.sym, it.sym)); e = l && OBJ[l.id]; return { exp: e, ok: (o) => o === e }; }
      const id = objIn(t.q.replace('Lies die Legende.', '')); e = id;
      if (t.ui === 'tap') return { exp: id, ok: (o) => o === id, okName: (o) => o === OBJ[id], altExp: symWord(sym(id)), altOk: (o) => o === symWord(sym(id)) };
      return { exp: symWord(sym(id)), ok: (o) => o === symWord(sym(id)) };
    },
    'atkarte/typ'(t) { const k = Object.keys(TYP).find((s) => t.q.indexOf(s) >= 0), e = TYP[k]; const low = (o) => o.charAt(0).toLowerCase() + o.slice(1); return { exp: e.charAt(0).toUpperCase() + e.slice(1), ok: (o) => low(o) === e }; },
    'atkarte/raster'(t) {
      let m;
      if ((m = t.q.match(/^In welchem Feld liegt (.+)\?$/))) { const id = objIn(m[1]), it = itemById(t, id), e = cellName(it.x, it.y); return { exp: e, ok: (o) => o === e }; }
      if ((m = t.q.match(/^Was liegt in Feld (.+)\?$/))) { const c = cellOf(m[1]), l = at(t, c[0], c[1]), e = l.length === 1 ? OBJ[l[0].id] : null; return { exp: e, ok: (o) => o === e }; }
      m = t.q.match(/^Tippe auf das Feld (.+)\.$/); const c = cellOf(m[1]), e = 'c' + c[0] + '_' + c[1];
      const l = at(t, c[0], c[1]), obj = l.length === 1 ? OBJ[l[0].id] : null;
      return { exp: e, ok: (o) => o === e, altExp: obj, altOk: (o) => o === obj };
    },
    'atkarte/legraster'(t) {
      const lg = t.fig.legend; let m;
      if ((m = t.q.match(/^In welchem Feld liegt (.+)\? Lies die Legende\.$/))) { const id = objIn(m[1]), l = lg.find((x) => x.id === id), cand = items(t).filter((i) => eq(i.sym, l.sym)), e = cand.length === 1 ? cellName(cand[0].x, cand[0].y) : null; return { exp: e, ok: (o) => o === e }; }
      m = t.q.match(/^Was liegt in Feld (.+)\? Lies die Legende\.$/); const c = cellOf(m[1]), cell = at(t, c[0], c[1]);
      const e = cell.length === 1 ? OBJ[(lg.find((x) => eq(x.sym, cell[0].sym)) || {}).id] : null; return { exp: e, ok: (o) => o === e };
    },
    'atkarte/leiste'(t) {
      const m = t.q.match(/von (?:dem |der |dem )?(?:Bäckerei|.+?) bis /); const parts = t.q.replace(/^Lies die Legende\. /, '').match(/Wirklichkeit (?:vom|von der|von dem) (.+?) bis (?:zum|zur|zu dem|zu der) (.+?) \(Luftlinie\)/);
      const lg = t.fig.legend;
      const idOf = (nm) => { if (!lg) return objIn(nm); const l = lg.find((x) => x.n === nm); const it = l && items(t).find((i) => eq(i.sym, l.sym)); return it && it.id; };
      const a = itemById(t, idOf(parts[1])), b = itemById(t, idOf(parts[2]));
      if (!a || !b || a.id === b.id) return { err: 'Orte nicht zu finden' };
      if (!(a.x === b.x || a.y === b.y)) return { err: 'Orte nicht in einer Reihe: Luftlinie ≠ Kästchenzahl' };
      const cells = Math.abs(a.x - b.x) + Math.abs(a.y - b.y), km = (cells * t.fig.bar.km) / t.fig.bar.cells, e = fmt(km) + ' km';
      return { exp: e, ok: (o) => o === e, m: m && 0 };
    },
    'atkarte/kombi'(t) { return SOLVE['atkarte/leiste'](t); },
    'atkarte/massstab'(t) {
      const sc = Number(strip(t.q).match(/1 : ([\d ]+)\./)[1].replace(/ /g, '')); let e, mm;
      if ((mm = t.q.match(/auf der Karte (\d+) cm lang/))) { const km = (Number(mm[1]) * sc) / 100000; e = fmt(km) + ' km'; } else { mm = strip(t.q).match(/Wirklichkeit ([\d,]+) km/); const km = Number(mm[1].replace(',', '.')); e = fmt((km * 100000) / sc) + ' cm'; }
      return { exp: e, ok: (o) => o === e };
    },
    /* ------------------------------ Bayern ------------------------------ */
    'atbayern/landesh'() { return { exp: 'München', ok: (o) => o === 'München' }; },
    'atbayern/tapRbz'(t) { const nm = byName(Object.keys(SEAT), t.q); return { expName: nm, ok: (id) => nameOfId('bayern', id) === nm, region: true }; },
    'atbayern/nameRbz'(t) { const id = t.fig.hi[0], x = regOf('bayern', id).c; const g = regionAt('bayern', x[0], x[1], (r) => /^R_/.test(r.id)); return { exp: nameOfId('bayern', g), ok: (o) => o === nameOfId('bayern', g) }; },
    'atbayern/tapCity'(t) { const nm = byName(Object.keys(CITY_RBZ), t.q.replace(' in der Oberpfalz', ' in der Oberpfalz')); return { expName: nm, ok: (id) => nameOfId('bayern', id) === nm, point: true }; },
    'atbayern/cityRbz'(t) {
      const nm = byName(Object.keys(CITY_RBZ), t.q), p = pt('bayern', t.fig.ring[0]); const g = regionAt('bayern', p.x, p.y, (r) => /^R_/.test(r.id));
      if (nameOfId('bayern', t.fig.ring[0]) !== nm) return { err: 'Ring zeigt nicht ' + nm };
      const e = CITY_RBZ[nm]; if (nameOfId('bayern', g) !== e) return { err: 'Geometrie: ' + nm + ' liegt in ' + nameOfId('bayern', g) + ', Tabelle sagt ' + e };
      return { exp: e, ok: (o) => o === e };
    },
    'atbayern/sitz'(t) {
      let m;
      if ((m = t.q.match(/^Welche Stadt ist der Sitz der Regierung von (.+)\?$/))) { const e = SEAT[m[1]]; return { exp: e, ok: (o) => o === e }; }
      m = t.q.match(/^(.+) ist der Sitz der Regierung\. Für welchen Regierungsbezirk\?$/); const e = Object.keys(SEAT).find((k) => SEAT[k] === m[1]); return { exp: e, ok: (o) => o === e };
    },
    'atbayern/tapSitz'(t) { const m = t.q.match(/^In (.+) sitzt die Regierung/), e = Object.keys(SEAT).find((k) => SEAT[k] === m[1]); return { expName: e, ok: (id) => nameOfId('bayern', id) === e, region: true }; },
    'atbayern/fluss'(t) { const e = nameOfId('bayern', t.fig.rvHi); return { exp: e, ok: (o) => o === e }; },
    'atbayern/stadtFluss'(t) {
      const nm = byName(Object.keys(CITY_RIVER), t.q), p = pt('bayern', t.fig.ring[0]), e = CITY_RIVER[nm];
      if (nameOfId('bayern', t.fig.ring[0]) !== nm) return { err: 'Ring zeigt nicht ' + nm };
      // Geometrie: der richtige Fluss ist der nächste und liegt nahe, jeder andere gezeigte Fluss ist deutlich weiter weg
      const ds = t.fig.rv.map((rid) => [nameOfId('bayern', rid), riverDist('bayern', rid, p.x, p.y)]).sort((a, b) => a[1] - b[1]);
      if (ds[0][0] !== e) return { err: 'Geometrie: nächster Fluss von ' + nm + ' ist ' + ds[0][0] + ', Tabelle ' + e };
      if (ds[0][1] > 30) return { err: nm + ' liegt ' + Math.round(ds[0][1]) + ' Einheiten vom Fluss ' + e };
      if (ds[1][1] < 45) return { err: nm + ' liegt auch nah an ' + ds[1][0] + ' (' + Math.round(ds[1][1]) + ')' };
      return { exp: e, ok: (o) => o === e };
    },
    'atbayern/muend'(t) { const fl = t.q.match(/mündet (?:der|die) (\w+)\?/)[1], e = RIVER_MOUTH[fl].replace(/^in (den|die|das) /, ''); return { exp: e, ok: (o) => o === e }; },
    'atbayern/gebirge'(t) { const e = GEB[t.fig.ring[0]]; return { exp: e, ok: (o) => o === e }; },
    'atbayern/tapGebirge'(t) { const nm = byName(Object.values(GEB), t.q.replace('Die Punkte zeigen die Mitte der Gebirge.', '')); return { expName: nm, ok: (id) => GEB[id] === nm, point: true }; },
    'atbayern/see'(t) { const id = t.fig.ring[0], names = { E_CHI: 'Chiemsee', E_STA: 'Starnberger See', E_AMM: 'Ammersee', E_BOD: 'Bodensee' }; return { exp: names[id], ok: (o) => o === names[id] }; },
    'atbayern/zugspitze'() { return { exp: '2962 m', ok: (o) => o === '2962 m' }; },
    'atbayern/nachbar'(t) {
      if (/^Welcher Staat/.test(t.q)) return { exp: null, ok: (o) => BY_STAAT.indexOf(o) >= 0, multi: false };
      return { exp: null, ok: (o) => LAND_NB.Bayern.indexOf(o) >= 0 };
    },
    'atbayern/rbzNicht'(t) { const nm = t.q.match(/NICHT an (.+)\?$/)[1], nb = RBZ_NB[nm]; return { exp: null, ok: (o) => o !== nm && nb.indexOf(o) < 0, rbzNm: nm }; },
    /* ------------------------------ Deutschland ------------------------------ */
    'atland/capDE'() { return { exp: 'Berlin', ok: (o) => o === 'Berlin' }; },
    'atland/tapLand'(t) { const nm = byName(Object.keys(LAND_CAP), t.q); return { expName: nm, ok: (id) => nameOfId('deutschland', id) === nm, region: true }; },
    'atland/nameLand'(t) { const id = t.fig.hi[0], c = regOf('deutschland', id).c, g = regionAt('deutschland', c[0], c[1], (r) => /^L_/.test(r.id)); return { exp: nameOfId('deutschland', g), ok: (o) => o === nameOfId('deutschland', g) }; },
    'atland/capLand'(t) {
      let m, e;
      if ((m = t.q.match(/^Wie heißt die Hauptstadt (?:von|vom|des|der) (?:dem |das )?(.+?)(?:es|s)?\?$/)) || (m = t.q.match(/^Wie heißt die Hauptstadt (?:von|vom|des) (.+)\?$/))) { const nm = byName(Object.keys(LAND_CAP), t.q); e = LAND_CAP[nm]; return { exp: e, ok: (o) => o === e }; }
      m = t.q.match(/^(.+) ist eine Landeshauptstadt/); e = Object.keys(LAND_CAP).find((k) => LAND_CAP[k] === m[1] && k !== 'Berlin' || LAND_CAP[k] === m[1]); return { exp: e, ok: (o) => LAND_CAP[o] === m[1] };
    },
    'atland/tapCap'(t) { const nm = byName(Object.keys(LAND_CAP), t.q), cap = LAND_CAP[nm]; return { expName: cap, ok: (id) => nameOfId('deutschland', id) === cap, point: true }; },
    'atland/tapSea'(t) { const nm = /Nordsee/.test(t.q) ? 'Nordsee' : 'Ostsee'; return { expName: nm, ok: (id) => nameOfId('deutschland', id) === nm, region: true, sea: true }; },
    'atland/meerLand'(t) {
      const both = /und an der Ostsee/.test(t.q), nOnly = /an der Nordsee, aber nicht an der Ostsee/.test(t.q), oOnly = /an der Ostsee, aber nicht an der Nordsee/.test(t.q);
      return { exp: null, ok: (o) => { const n = NORDSEE.indexOf(o) >= 0, os = OSTSEE.indexOf(o) >= 0; return both ? n && os : nOnly ? n && !os : oOnly ? os && !n : false; } };
    },
    'atland/fluss'(t) { const e = nameOfId('deutschland', t.fig.rvHi); return { exp: e, ok: (o) => o === e }; },
    'atland/muendMeer'(t) { const fl = t.q.match(/mündet (?:der|die) (\w+)\?/)[1], e = RIVER_MOUTH[fl]; return { exp: e, ok: (o) => o === e }; },
    'atland/stadtstaat'() { return { exp: null, ok: (o) => ['Berlin', 'Hamburg', 'Bremen'].indexOf(o) >= 0 }; },
    'atland/nbLand'(t) {
      let m;
      if (/einzige Nachbar/.test(t.q)) { const nm = byName(Object.keys(LAND_NB), t.q.replace(/^.*Nachbar (?:von|vom)/, '')), nb = LAND_NB[nm]; if (nb.length !== 1) return { err: nm + ' hat mehr als einen Nachbarn' }; return { exp: nb[0], ok: (o) => o === nb[0] }; }
      m = byName(Object.keys(LAND_NB), t.q.replace(/^Welches Bundesland grenzt an (?:das )?/, '')); return { exp: null, ok: (o) => LAND_NB[m].indexOf(o) >= 0, subj: m };
    },
    'atland/nbNicht'(t) { const nm = byName(Object.keys(LAND_NB), t.q.replace(/^Welches Bundesland grenzt NICHT an (?:das )?/, '')); return { exp: null, ok: (o) => o !== nm && LAND_NB[nm].indexOf(o) < 0, subj: nm }; },
    'atland/landStaat'(t) { const nm = byName(Object.keys(LAND_STAAT).concat(['Hamburg', 'Berlin', 'Bremen', 'Hessen', 'Thüringen', 'Sachsen-Anhalt']), t.q.replace(/^An welchen Staat grenzt (?:das )?/, '')); const st = LAND_STAAT[nm] || []; return { exp: null, ok: (o) => st.indexOf(o) >= 0, subj: nm }; },
    'atland/staatLand'(t) { const nm = byName(['Dänemark', 'Polen', 'Tschechien', 'Österreich', 'Schweiz', 'Frankreich', 'Luxemburg', 'Belgien', 'Niederlande'], t.q); return { exp: null, ok: (o) => (LAND_STAAT[o] || []).indexOf(nm) >= 0, subj: nm }; },
    'atland/tapStaat'(t) { const nm = byName(['Dänemark', 'Polen', 'Tschechien', 'Österreich', 'Schweiz', 'Frankreich', 'Luxemburg', 'Belgien', 'Niederlande'], t.q); return { expName: nm, ok: (id) => nameOfId('deutschland', id) === nm, region: true }; },
    /* ------------------------------ Europa und die Welt ------------------------------ */
    'ateuropa/tapKont'(t) { const nm = byName(KONT, t.q); return { expName: nm, ok: (id) => nameOfId('welt', id) === nm, region: true }; },
    'ateuropa/nameKont'(t) { return { exp: null, ok: (o) => o === nameOfId('welt', t.fig.hi[0]), kont: true }; },
    'ateuropa/ozean'(t) { return { exp: null, ok: (o) => o === nameOfId('welt', t.fig.ring[0]), ozean: true }; },
    'ateuropa/tapOzean'(t) { const nm = ['Atlantischen Ozean', 'Pazifischen Ozean', 'Indischen Ozean'].find((s) => t.q.indexOf(s) >= 0).replace('en Ozean', 'er Ozean'); return { expName: nm, ok: (id) => nameOfId('welt', id) === nm, point: true }; },
    'ateuropa/tapLand'(t) { const nm = byName(Object.keys(EU_CAP), t.q.replace('Tippe auf das Vereinigte Königreich', 'Tippe auf Vereinigtes Königreich').replace('Tippe auf die ', 'Tippe auf ')); return { expName: nm, ok: (id) => nameOfId('europa', id) === nm, region: true }; },
    'ateuropa/nameLand'(t) { const id = t.fig.hi[0], c = regOf('europa', id).c, g = regionAt('europa', c[0], c[1], (r) => /^C_/.test(r.id)); return { exp: nameOfId('europa', g), ok: (o) => o === nameOfId('europa', g) }; },
    'ateuropa/capEu'(t) {
      let m;
      const cap = (m = t.q.match(/^(.+) ist eine Hauptstadt\./)) ? m[1] : null;
      if (cap) { const e = Object.keys(EU_CAP).find((k) => EU_CAP[k] === cap); return { exp: e, ok: (o) => EU_CAP[o] === cap }; }
      const nm = byName(Object.keys(EU_CAP), t.q.replace('Vereinigten Königreichs', 'Vereinigtes Königreich').replace('der Schweiz', 'Schweiz').replace('der Niederlande', 'Niederlande')); return { exp: EU_CAP[nm], ok: (o) => o === EU_CAP[nm] };
    },
    'ateuropa/tapCapEu'(t) { const nm = byName(Object.keys(EU_CAP), t.q.replace('Vereinigten Königreichs', 'Vereinigtes Königreich').replace('der Schweiz', 'Schweiz').replace('der Niederlande', 'Niederlande')); const cap = EU_CAP[nm]; return { expName: cap, ok: (id) => nameOfId('europa', id) === cap, point: true }; },
    'ateuropa/meer'(t) { return { exp: null, ok: (o) => o === nameOfId('europa', t.fig.ring[0]) }; },
    'ateuropa/tapMeer'(t) { const nm = /Mittelmeer/.test(t.q) ? 'Mittelmeer' : /Nordsee/.test(t.q) ? 'Nordsee' : /Ostsee/.test(t.q) ? 'Ostsee' : 'Atlantischer Ozean'; return { expName: nm, ok: (id) => nameOfId('europa', id) === nm, point: true }; },
    'ateuropa/nbEu'(t) { const nm = byName(Object.keys(EU_NB), t.q.replace('die Schweiz', 'Schweiz').replace('die Niederlande', 'Niederlande')); return { exp: null, ok: (o) => EU_NB[nm].indexOf(o) >= 0, subj: nm, seaBad: (o) => seaNear(nm, o) }; },
    'ateuropa/nbEuNicht'(t) { const nm = byName(Object.keys(EU_NB), t.q.replace('die Schweiz', 'Schweiz').replace('die Niederlande', 'Niederlande')); return { exp: null, ok: (o) => o !== nm && EU_NB[nm].indexOf(o) < 0, subj: nm, seaBad: (o) => seaNear(nm, o) }; },
  };

  /* ------------------------------------------------------------------ Kartenfakten (einmalig) ------------------------------------------------------------------ */
  const mapBad = [];
  { // 1. Orte liegen in ihrem Gebiet (Geometrie gegen eigene Tabellen)
    Object.keys(CITY_RBZ).forEach((c) => { const p = MAPS.bayern.pts.find((q) => q.n === c); if (!p) { mapBad.push('Karte Bayern: ' + c + ' fehlt'); return; } const g = regionAt('bayern', p.x, p.y, (r) => /^R_/.test(r.id)); if (nameOfId('bayern', g) !== CITY_RBZ[c]) mapBad.push('Karte Bayern: ' + c + ' liegt im Gebiet ' + nameOfId('bayern', g) + ' statt ' + CITY_RBZ[c]); });
    Object.keys(SEAT).forEach((r) => { const p = MAPS.bayern.pts.find((q) => q.n === SEAT[r]); const g = p && regionAt('bayern', p.x, p.y, (q) => /^R_/.test(q.id)); if (!p || nameOfId('bayern', g) !== r) mapBad.push('Karte Bayern: Sitz ' + SEAT[r] + ' nicht in ' + r); });
    Object.keys(LAND_CAP).forEach((l) => { const p = MAPS.deutschland.pts.find((q) => q.n === LAND_CAP[l]); if (!p) { mapBad.push('Karte Deutschland: ' + LAND_CAP[l] + ' fehlt'); return; } const g = regionAt('deutschland', p.x, p.y, (r) => /^L_/.test(r.id)); if (nameOfId('deutschland', g) !== l) mapBad.push('Karte Deutschland: ' + LAND_CAP[l] + ' liegt in ' + nameOfId('deutschland', g) + ' statt ' + l); });
    Object.keys(EU_CAP).forEach((c) => { const p = MAPS.europa.pts.find((q) => q.n === EU_CAP[c]); if (!p) { mapBad.push('Karte Europa: ' + EU_CAP[c] + ' fehlt'); return; } const g = regionAt('europa', p.x, p.y, (r) => /^C_/.test(r.id)); if (nameOfId('europa', g) !== c) mapBad.push('Karte Europa: ' + EU_CAP[c] + ' liegt in ' + nameOfId('europa', g) + ' statt ' + c); });
    // Koordinaten: Hauptstädte stimmen auf 0,1 Grad mit dem Erdgitter (Bayern/Länder/Europa)
    const GEO = { 'München': [11.58, 48.14], 'Nürnberg': [11.08, 49.45], 'Würzburg': [9.93, 49.79], 'Regensburg': [12.1, 49.02], 'Augsburg': [10.9, 48.37], 'Berlin': [13.4, 52.52], 'Hamburg': [10.0, 53.55], 'Stuttgart': [9.18, 48.78], 'Kiel': [10.14, 54.32],
      'Paris': [2.35, 48.86], 'Rom': [12.5, 41.9], 'Madrid': [-3.7, 40.42], 'Warschau': [21.0, 52.23], 'Wien': [16.37, 48.21], 'Athen': [23.73, 37.98], 'Oslo': [10.75, 59.91], 'Bern': [7.45, 46.95] };
    Object.keys(GEO).forEach((c) => { Object.keys(MAPS).forEach((mk) => { const p = MAPS[mk].pts.find((q) => q.n === c); if (p && p.lon !== undefined && (Math.abs(p.lon - GEO[c][0]) > 0.15 || Math.abs(p.lat - GEO[c][1]) > 0.15)) mapBad.push('Koordinate ' + mk + ' ' + c + ': ' + p.lon + '/' + p.lat); }); });
    // 2. Nachbarschaft über gemeinsame Eckpunkte (Bundesländer, Regierungsbezirke)
    const adj = (m, filter) => { const ids = MAPS[m].reg.filter((r) => filter(r.id)).map((r) => r.id), out = {}; ids.forEach((a) => { out[nameOfId(m, a)] = ids.filter((b) => b !== a && sharedVerts(m, a, b) >= 2).map((b) => nameOfId(m, b)).sort(); }); return out; };
    const aR = adj('bayern', (id) => /^R_/.test(id));
    Object.keys(RBZ_NB).forEach((r) => { if (!eq(aR[r], RBZ_NB[r].slice().sort())) mapBad.push('Nachbarn Regierungsbezirk ' + r + ': Geometrie ' + (aR[r] || []).join('/') + ' ≠ Tabelle ' + RBZ_NB[r].join('/')); });
    const aL = adj('deutschland', (id) => /^L_/.test(id));
    Object.keys(LAND_NB).forEach((l) => { if (!eq(aL[l], LAND_NB[l].slice().sort())) mapBad.push('Nachbarn Bundesland ' + l + ': Geometrie ' + (aL[l] || []).join('/') + ' ≠ Tabelle ' + LAND_NB[l].join('/')); });
    // 3. Staaten Europas: Landgrenze = Abstand der Eckpunkte unter 0,5 Einheiten (Grenzlinien teilen ihre Eckpunkte; Meerengen wie der Öresund bleiben bei 2 Einheiten und mehr) (Vereinigtes Königreich / Irland nicht gefragt)
    const cs = Object.keys(EU_CAP).filter((c) => c !== 'Vereinigtes Königreich' && c !== 'Irland'), idOf = (nm) => MAPS.europa.reg.find((r) => r.n === nm && /^C_/.test(r.id)).id;
    cs.forEach((a) => { const near = cs.filter((b) => b !== a && minDist('europa', idOf(a), idOf(b)) < 0.5).sort(); const tab = EU_NB[a].slice().sort(); if (!eq(near, tab)) mapBad.push('Nachbarn Staat ' + a + ': Geometrie ' + near.join('/') + ' ≠ Tabelle ' + tab.join('/')); });
    // 4. Flüsse: jede Stadt am Fluss liegt nahe am Lauf des Flusses, die anderen Flüsse sind weiter weg
    A.FLUESSE.forEach((f) => f.orte.forEach((o) => { const p = pt('bayern', o), nm = p.n, e = CITY_RIVER[nm]; if (e !== f.n) mapBad.push('Fluss ' + f.n + ': ' + nm + ' gehört nach eigener Tabelle zu ' + e); const best = MAPS.bayern.riv.map((r) => [r.n, riverDist('bayern', r.id, p.x, p.y)]).sort((a, b) => a[1] - b[1]); if (best[0][0] !== f.n) mapBad.push('Fluss ' + f.n + ': ' + nm + ' liegt näher an ' + best[0][0]); if (best[0][1] > 30) mapBad.push('Fluss ' + f.n + ': ' + nm + ' ' + Math.round(best[0][1]) + ' Einheiten entfernt'); if (best[1][1] < 45) mapBad.push('Fluss ' + f.n + ': ' + nm + ' auch nah an ' + best[1][0]); }));
    // 5. Welt: Ozeanmarken im Wasser, Lage der Kontinente zueinander
    ['O_AT', 'O_PA', 'O_IN'].forEach((id) => { const p = pt('welt', id); if (regionAt('welt', p.x, p.y)) mapBad.push('Ozeanmarke ' + id + ' liegt auf Land: ' + regionAt('welt', p.x, p.y)); });
    const C = (id) => regOf('welt', id).c; const ct = (nm) => C(MAPS.welt.reg.find((r) => r.n === nm).id);
    if (!(ct('Antarktis')[1] > 430 && ct('Südamerika')[0] < ct('Afrika')[0] && ct('Nordamerika')[0] < ct('Südamerika')[0] + 150 && ct('Europa')[1] < ct('Afrika')[1] && ct('Asien')[0] > ct('Afrika')[0] && ct('Australien (Ozeanien)')[0] > ct('Asien')[0] && ct('Australien (Ozeanien)')[1] > ct('Asien')[1])) mapBad.push('Welt: Lage der Kontinente unplausibel');
    const o = (id) => pt('welt', id).x; if (!(ct('Südamerika')[0] < o('O_AT') && o('O_AT') < ct('Afrika')[0] && ct('Afrika')[0] < o('O_IN') && o('O_IN') < ct('Australien (Ozeanien)')[0] && o('O_PA') < ct('Südamerika')[0])) mapBad.push('Welt: Lage der Ozeanmarken unplausibel');
    // 6. Kartenregeln: Gebiete eines Landes sind Vielecke mit mindestens drei Eckpunkten, jede Region hat Mittelpunkt und Schranke
    Object.keys(MAPS).forEach((mk) => MAPS[mk].reg.forEach((r) => { if (r.ctx && !r.d) return; if (!polys(mk, r.id) || !polys(mk, r.id).length || !r.c || !r.bb) mapBad.push('Karte ' + mk + ': Gebiet ' + r.id + ' unvollständig'); }));
    // 6b. Die Tabellen des Erzeugers stimmen Eintrag für Eintrag mit den eigenen Tabellen dieser Prüfung überein (zwei getrennt eingegebene Fassungen)
    const nmB = (id) => nameOfId('bayern', id), nmD = (id) => nameOfId('deutschland', id), nmE = (id) => nameOfId('europa', id);
    A.RBZ.forEach((r) => { if (SEAT[r.n] !== nmB(r.sitz)) mapBad.push('Tabelle Sitz ' + r.n + ': ' + nmB(r.sitz) + ' ≠ ' + SEAT[r.n]); if (!eq(r.nb.map(nmB).sort(), RBZ_NB[r.n].slice().sort())) mapBad.push('Tabelle Nachbarbezirke ' + r.n + ': ' + r.nb.map(nmB).sort().join('/') + ' ≠ ' + RBZ_NB[r.n].join('/')); });
    A.ORTE.forEach(([c, rbz]) => { if (CITY_RBZ[nmB(c)] !== A.RBZ.find((r) => r.id === rbz).n) mapBad.push('Tabelle Ort ' + nmB(c) + ': ' + rbz + ' ≠ ' + CITY_RBZ[nmB(c)]); });
    // 6c. Der Name eines Ortes verrät seinen Regierungsbezirk nicht (Frage „In welchem Regierungsbezirk liegt …?“): kein Bezirksname und kein Bundeslandname im Ortsnamen
    A.ORTE.forEach(([c]) => { const nm = nmB(c).toLowerCase(); Object.keys(RBZ_NB).concat(['Bayern', 'Franken', 'Schwaben']).forEach((r) => { if (nm.indexOf(r.toLowerCase()) >= 0) mapBad.push('Ortsname „' + nmB(c) + '“ enthält „' + r + '“ und verrät den Regierungsbezirk'); }); });
    // 6d. Kein Ort liegt näher als 15 Karteneinheiten (rund 4,5 Bildschirmpunkte bei Maßstab 0,3) an der Grenze eines anderen Regierungsbezirks: sonst ist beim Ring nicht zu erkennen, in welchem Bezirk der Ort liegt
    const segD = (px, py, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((px - a[0]) * dx + (py - a[1]) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(px - a[0] - t * dx, py - a[1] - t * dy); };
    A.ORTE.forEach(([c, rbz]) => { const q = pt('bayern', c); let md = Infinity; MAPS.bayern.reg.filter((x) => /^R_/.test(x.id) && x.id !== rbz).forEach((o) => polys('bayern', o.id).forEach((ring) => { for (let i = 0; i < ring.length; i++) md = Math.min(md, segD(q.x, q.y, ring[i], ring[(i + 1) % ring.length])); })); if (md < 15) mapBad.push('Ort ' + nmB(c) + ' liegt nur ' + md.toFixed(1) + ' Einheiten von der Grenze eines anderen Regierungsbezirks'); });
    A.LAENDER.forEach((l) => { if (LAND_CAP[l.n] !== nmD(l.cap)) mapBad.push('Tabelle Hauptstadt ' + l.n + ': ' + nmD(l.cap) + ' ≠ ' + LAND_CAP[l.n]); if (!eq(l.nb.map(nmD).sort(), LAND_NB[l.n].slice().sort())) mapBad.push('Tabelle Nachbarländer ' + l.n + ': ' + l.nb.map(nmD).sort().join('/') + ' ≠ ' + LAND_NB[l.n].join('/')); const st = (A.LAND_STAAT[l.id] || []).map(nmD).sort(), mine = (l.n === 'Bayern' ? BY_STAAT : LAND_STAAT[l.n] || []).slice().sort(); if (!eq(st, mine)) mapBad.push('Tabelle Nachbarstaaten ' + l.n + ': ' + st.join('/') + ' ≠ ' + mine.join('/')); const meer = (NORDSEE.indexOf(l.n) >= 0 ? 'N' : '') + (OSTSEE.indexOf(l.n) >= 0 ? 'O' : ''); if (['Hamburg', 'Bremen'].indexOf(l.n) < 0 && (l.meer || '') !== meer) mapBad.push('Tabelle Küste ' + l.n + ': ' + (l.meer || '-') + ' ≠ ' + (meer || '-')); });
    A.EUROPA.forEach((c) => { if (EU_CAP[c.n] !== nmE(c.cap) && !c.nocap) mapBad.push('Tabelle Hauptstadt ' + c.n + ': ' + nmE(c.cap) + ' ≠ ' + EU_CAP[c.n]); });
    Object.keys(A.EU_NB).forEach((id) => { const nmC = nmE(id), mine = (EU_NB[nmC] || []).slice().sort(); if (!eq(A.EU_NB[id].map(nmE).sort(), mine)) mapBad.push('Tabelle Nachbarstaaten ' + nmC + ': ' + A.EU_NB[id].map(nmE).sort().join('/') + ' ≠ ' + mine.join('/')); });
    Object.keys(A.MUENDUNG).forEach((id) => { const fl = nameOfId('bayern', id) || nameOfId('deutschland', id), e = RIVER_MOUTH[fl].replace(/^in /, ''); if (A.MUENDUNG[id] !== e) mapBad.push('Tabelle Mündung ' + fl + ': ' + A.MUENDUNG[id] + ' ≠ ' + e); });
    A.GEBIRGE.forEach((g) => { if (GEB[g.id] !== g.n) mapBad.push('Tabelle Gebirge ' + g.id); });
    // 7. Zugspitze
    if (!A.ZUGSPITZE || A.ZUGSPITZE.m !== 2962) mapBad.push('Zugspitze nicht 2962 m');
  }
  mapBad.forEach((b) => bad.push(b));

  /* ------------------------------------------------------------------ Aufgaben prüfen ------------------------------------------------------------------ */
  const wrongOf = (t) => (t.ui === 'choice' ? t.opts.filter((o) => o !== t.a) : (t.cands || []).filter((c) => c !== t.a));
  const checkOne = (t, tag, sk, lv) => {
    const key = sk + '/' + t.k, S = SOLVE[key];
    stats.checked++; stats.byKind[key] = (stats.byKind[key] || 0) + 1;
    if (!S) { bad.push(`${tag} keine unabhängige Prüfung für ${key}`); return; }
    let r; try { r = S(t); } catch (e) { bad.push(`${tag} Löser-Fehler ${e.message} :: ${t.q}`); return; }
    if (r.err) { bad.push(`${tag} ${r.err} :: ${t.q}`); return; }
    const tapT = t.ui === 'tap', choice = t.ui === 'choice';
    if (choice) {
      const okOpts = t.opts.filter((o) => r.ok(o));
      if (okOpts.length !== 1) { bad.push(`${tag} ${okOpts.length} richtige Antworten statt einer (${JSON.stringify(okOpts)}) :: ${t.q} ${JSON.stringify(t.opts)}`); return; }
      if (r.seaBad && t.opts.some((o) => r.seaBad(o))) bad.push(`${tag} Staat mit nur schmalem Meeresarm zum Fragestaat unter den Antworten ${JSON.stringify(t.opts)} :: ${t.q}`);
      if (okOpts[0] !== t.a) bad.push(`${tag} Erzeuger meint „${t.a}“, unabhängiger Löser „${okOpts[0]}“ :: ${t.q}`);
      if (r.exp && r.exp !== t.a) bad.push(`${tag} Löser erwartet „${r.exp}“, Erzeuger „${t.a}“ :: ${t.q}`);
    } else if (tapT) {
      // Tippaufgabe: unter den antippbaren Zielen genau ein richtiges (nach Kennung); die Auswahl-Ersatzaufgabe wird gesondert geprüft
      const cands = t.cands || [];
      if (r.ok) {
        const good = cands.filter((c) => (r.expName !== undefined || r.region || r.point ? r.ok(c) : r.ok(c)));
        if (good.length !== 1) bad.push(`${tag} ${good.length} richtige Tippziele (${JSON.stringify(good)}) :: ${t.q}`);
        else if (good[0] !== t.a) bad.push(`${tag} Erzeuger meint ${t.a}, Löser ${good[0]} :: ${t.q}`);
        if (r.expName && t.an !== r.expName && !(r.sea) && !(t.k === 'tapOzean')) bad.push(`${tag} Anzeigename „${t.an}“ ≠ „${r.expName}“ :: ${t.q}`);
      }
      // Geometrie der Tippaufgabe
      if (t.fig && t.fig.t === 'map') {
        const m = t.fig.map, tgt = t.a;
        if (r.region && !r.sea) {
          const g = regOf(m, tgt), x = g.c[0], y = g.c[1];
          const filt = (rr) => cands.indexOf(rr.id) >= 0 || /^X_|^L_.*\*/.test(rr.id);
          const win = regionAt(m, x, y, (rr) => cands.indexOf(rr.id) >= 0);
          if (win !== tgt) bad.push(`${tag} Mittelpunkt von ${tgt} liegt (nach eigener Prüfung) in ${win} :: ${t.q}`);
        }
        if (r.point) {
          const pts = cands.map((c) => pt(m, c));
          if (pts.some((p) => !p)) bad.push(`${tag} Ziel ohne Punkt auf der Karte :: ${t.q}`);
          else for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) { const d = Math.hypot(pts[i].x - pts[j].x, pts[i].y - pts[j].y); if (d < 100) bad.push(`${tag} Tippziele ${pts[i].id}/${pts[j].id} nur ${Math.round(d)} Einheiten auseinander :: ${t.q}`); }
        }
        // Tippen auf die Mitte des Ziels trifft das Ziel (Treffer-Logik des Spiels gegen eigene Geometrie)
        const s = 0.34, tp = r.point ? pt(m, tgt) : regOf(m, tgt) && { x: regOf(m, tgt).c[0], y: regOf(m, tgt).c[1] };
        // „sicher antippbar“ heißt unabhängig nachgerechnet: mindestens 11 Bildschirmpunkte Halbmesser (22 Punkte Durchmesser) um das Ziel, bei Gebieten Innenkreis oder Tippfläche, bei Punkten die Tippfläche (höchstens halber Abstand zum nächsten Ziel)
        [0.25, 0.34].forEach((sc) => {
          if (!tp || !A.tapSafe(t, sc)) return;
          let near = Infinity;
          cands.forEach((o) => { if (o === tgt) return; const q = r.point ? pt(m, o) : regOf(m, o) && { x: regOf(m, o).c[0], y: regOf(m, o).c[1] }; if (q) near = Math.min(near, Math.hypot(q.x - tp.x, q.y - tp.y)); });
          const halo = Math.min(22 / sc, near / 2) * sc, eff = r.point ? halo : Math.max(regOf(m, tgt).r * sc, halo);
          if (eff < 11) bad.push(`${tag} als sicher gezeigt, aber nur ${eff.toFixed(1)} Punkte Halbmesser bei Maßstab ${sc} :: ${t.q}`);
        });
        if (tp && A.tapSafe(t, s)) { const h = A.hit(m, cands, tp.x, tp.y, s); if (!h || h.id !== tgt) bad.push(`${tag} Treffer-Logik: Tippen auf die Mitte von ${tgt} ergibt ${h && h.id} :: ${t.q}`); }
      }
      if (t.fig && t.fig.t === 'mini' && t.fig.tapMode === 'item') { if (!cands.every((c) => itemById(t, c))) bad.push(`${tag} Tippziel nicht auf dem Plan :: ${t.q}`); }
      if (t.fig && t.fig.tapMode === 'cell') {
        if (cands.length !== t.fig.cols * t.fig.rows || new Set(cands).size !== cands.length) bad.push(`${tag} Felder unvollständig :: ${t.q}`);
      }
      // Ersatz: gleiche Frage als Auswahl, genau eine richtige Antwort
      const alt = t.alt;
      if (!alt) bad.push(`${tag} keine Ersatzaufgabe`);
      else {
        const altT = Object.assign({}, alt, { skill: sk, k: t.k, fig: alt.fig || t.fig, q: alt.q });
        let okAlt;
        if (r.altOk) okAlt = r.altOk;
        else if (r.okName) okAlt = r.okName;
        else if (r.expName !== undefined) okAlt = (o) => o === r.expName || (r.region && false);
        else okAlt = r.ok;
        const ALTK = { 'atbayern/tapCity': 'atbayern/cityRbz' }; // Ersatz eines Ortes ist die Frage nach seinem Regierungsbezirk (gleiche Karte, Ring statt Tippziel)
        if (ALTK[key]) { let ra; try { ra = SOLVE[ALTK[key]](Object.assign({}, alt, { fig: alt.fig || t.fig })); } catch (e) { ra = { err: e.message }; } if (ra.err) { bad.push(`${tag} Ersatzaufgabe: ${ra.err} :: ${alt.q}`); return; } okAlt = ra.ok; }
        const good = alt.opts.filter((o) => okAlt(o));
        if (good.length !== 1 || good[0] !== alt.a) bad.push(`${tag} Ersatzaufgabe: richtige Antworten ${JSON.stringify(good)}, Erzeuger „${alt.a}“ :: ${alt.q} ${JSON.stringify(alt.opts)}`);
        if (alt.opts.length !== 4 || new Set(alt.opts).size !== 4) bad.push(`${tag} Ersatzaufgabe: Antworten nicht vier verschiedene`);
      }
    }
    // Hinweis nennt nie die Antwort (nach Fall: auch ein Wortteil von mindestens 5 Buchstaben, der eine Ortsangabe verrät, zählt über den Lint des Erzeugers)
  };

  for (const s of A.SKILLS) {
    const means = []; total[s.id] = 0;
    if (!s.title || !s.icon || !s.goal || s.levels.length !== 8) bad.push(s.id + ': Titel/Symbol/Ziel/8 Stufenbeschreibungen fehlen');
    const kindsOfSkill = new Set();
    for (let lv = 1; lv <= 8; lv++) {
      let sum = 0; const seen = new Set(), kinds = {};
      A.LV[s.id][lv - 1].forEach((e) => kindsOfSkill.add(e[0]));
      for (let i = 0; i < n; i++) {
        let t;
        try { t = A.gen(s.id, lv); } catch (e) { bad.push(`${s.id}${lv} gen ${e.message}`); continue; }
        total[s.id]++;
        const tag = `${s.id}${lv}/${t.k}`;
        seen.add(t.q + '|' + JSON.stringify(t.fig && t.fig.items ? t.fig.items : t.fig && [t.fig.hi, t.fig.ring, t.fig.cands]) + '|' + JSON.stringify(t.opts));
        kinds[t.k] = (kinds[t.k] || 0) + 1;
        if (t.skill !== s.id || t.lv !== lv) bad.push(`${tag} Kopf`);
        const l = A.lint(t); if (l.length) { bad.push(`${tag} lint ${l.join()} :: ${t.q}`); continue; }
        const v = A.verify(t); if (v.length) bad.push(`${tag} verify ${v.join()} :: ${t.q}`);
        if (A.solve(t) !== t.a) bad.push(`${tag} solve ≠ a`);
        const b = A.build(s.id, t.k, t.p);
        if (!eq(b, t)) bad.push(`${tag} Wiederaufbau weicht ab :: ${t.q}`);
        if (!A.check(t, t.a)) bad.push(`${tag} richtige Antwort nicht angenommen :: ${t.q}`);
        for (const w of wrongOf(t)) if (A.check(t, w)) bad.push(`${tag} falsche Antwort angenommen ${w} :: ${t.q}`);
        if (t.alt && !A.check(t.alt, t.alt.a)) bad.push(`${tag} Ersatzaufgabe: richtige Antwort nicht angenommen`);
        checkOne(t, tag, s.id, lv);
        // Hinweis (Tipp) bleibt neutral: weder Antwort noch Lösungssatz
        if (t.tip && t.why && t.tip === t.why) bad.push(`${tag} Tipp = Begründung`);
        // Grammatik der Meere und Ozeane: nach Artikel oder Verhältniswort schwach gebeugt („den Atlantischen Ozean“), und die Begründung der Ersatzaufgabe passt zu ihrer eigenen Abbildung (Ring statt Tippziel)
        [t.q, t.tip, t.why, t.alt && t.alt.q, t.alt && t.alt.tip, t.alt && t.alt.why].filter(Boolean).forEach((x) => {
          if (/\b(der|den|dem|im|zum|vom|am|ein|einen) (Atlantischer|Pazifischer|Indischer)\b|^(Atlantischer|Pazifischer|Indischer) Ozean (liegt|ist)/.test(x)) bad.push(`${tag} Beugung: „${x}“`);
        });
        if (t.alt && (t.k === 'tapOzean' || t.k === 'tapMeer') && !/^Der Ring liegt (im|in der) [A-Z]/.test(t.alt.why || '')) bad.push(`${tag} Ersatzaufgabe: Begründung passt nicht zur Abbildung (${t.alt.why})`);
        sum += A.metric(t);
      }
      const dm = Math.round((sum / n) * 100) / 100; means.push(dm);
      const distinct = seen.size;
      rows.push([s.id, lv, distinct, dm, Object.keys(kinds).map((k) => k + ':' + kinds[k]).join(' ')]);
      if (distinct < 15) bad.push(`${s.id}${lv}: nur ${distinct} verschiedene Aufgaben in ${n} Ziehungen (mindestens 15 verlangt)`);
    }
    const rho = Math.round(spear(means) * 1000) / 1000, drop = Math.round(Math.max(0, ...means.slice(1).map((m, i) => means[i] - m)) * 100) / 100, span = Math.round((means[7] - means[0]) * 100) / 100;
    mono.push({ id: s.id, rho, drop, span, means });
    // Jede Art der Stufentabelle wurde in der Stichprobe auch gezogen und von einem Löser geprüft
    kindsOfSkill.forEach((k) => { if (!stats.byKind[s.id + '/' + k]) bad.push(`${s.id}: Art ${k} nie gezogen`); });
  }
  return { bad, total, rows, mono, stats, mapChecks: mapBad.length };
};
