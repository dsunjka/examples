/* Eigenschaftsprüfung der Station „Satzglied-Werkstatt“ (js/games/gym/d5-satz-*.js) ganz in Node: Rahmen und Station werden mit wenigen
   Attrappen geladen (keine Oberfläche). Benutzt von tests/lint-d5-satz.js und tests/suites/d5-satz.js (Job „d5-satz-logik“).
   (1) JEDER Satz, den die Daten in irgendeiner Verbindung und Reihenfolge zeigen können: zerlegt mit dem eigenen Satzprüfer
       (d5-satz-regeln.js) und mit den gespeicherten Gliedern verglichen.
   (2) Je Fertigkeit und Stufe n Aufgaben: LT.gym.lint und die Lösung aus dem gezeigten Text neu bestimmt; bei Auswahl alle Möglichkeiten:
       genau die gespeicherte ist richtig.
   (3) Umstellen: ALLE Reihenfolgen der Blöcke gegen eine eigene Regel geprüft (angenommen genau dann, wenn richtig).
   (4) Nachgestellte Fehler: passende Erklärung, die die Lösung nicht nennt.
   Nicht prüfbar: ob ein Satz natürlich klingt; Absicht eines Satzes (satzart, Stufe 8). Das wurde gegengelesen. */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const X = require('./d5-satz-regeln');

const ROOT = path.resolve(__dirname, '..', '..');
const FILES = ['_zahl', '_eingabe', '_typen', '_rahmen', 'd5-satz-daten', 'd5-satz-tasks', 'd5-satz'].map((f) => `js/games/gym/${f}.js`);
function load() {
  const errors = [];
  const window = {};
  window.LT = {
    util: { el: () => null, rand: (n) => Math.floor(Math.random() * n), clamp: (x, a, b) => Math.min(b, Math.max(a, x)) },
    k4: { MAX_LEVEL: 8, FIXED_START: {}, skillInfo: () => null, registerSkills: () => {} },
    registerGame: () => {},
  };
  const ctx = vm.createContext({ window, console: { log: () => {}, warn: (...a) => errors.push(a.join(' ')), error: (...a) => errors.push(a.join(' ')) } });
  FILES.forEach((f) => vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), ctx, { filename: f }));
  return { G: window.LT.gym, S: window.LT.gym.d5satz, errors };
}

/* ---------------- eigene Hilfen ---------------- */
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const low = (s) => s.charAt(0).toLowerCase() + s.slice(1);
const set = (s) => new Set(s.trim().split(/\s+/));
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
const NAMEN = { Subjekt: 'S', Prädikat: 'P', Dativobjekt: 'D', Akkusativobjekt: 'A', Lokaladverbiale: 'L', Temporaladverbiale: 'T', Modaladverbiale: 'M', Kausaladverbiale: 'K' };
const kurz = (r) => (r[0] === 'L' ? 'L' : r);
const rolleOk = (gefunden, soll) => gefunden === soll || (gefunden === 'A/D' && (soll === 'A' || soll === 'D'));
const SUBJ = set('weil da wenn sobald damit bis während nachdem bevor obwohl als falls dass ob seit seitdem');
/** Fragewörter und Rolle, nach der sie fragen */
const FW = { 'Wer oder was': 'S', Wem: 'D', 'Wen oder was': 'A', Wo: 'L', Wohin: 'Lw', Woher: 'Lh', Wann: 'T', 'Wie lange': 'T', 'Seit wann': 'T', 'Wie oft': 'T', Wie: 'M', Warum: 'K' };
const fwVon = (s) => Object.keys(FW).sort((a, b) => b.length - a.length).find((f) => s === f || s.startsWith(f + ' ') || s.startsWith(f + '?'));
/** gebeugte Formen, die nur in den Satzverbindungen und Satzarten vorkommen */
const FIN2 = set(`abschafft abfährt aufbrach aufzog auftauchte ausbricht begann beginnen besteht betritt bleibt brannte brüllte decken fehlt fehlte finden fror gehen geht grollte grüßte hatten hat hatte hielt holte hörte jagt kamen kehrten kann klatschten kletterte klettert klingelt knackt kocht kocht kochte lachte lernt lief macht
 notiert öffnet packte pflanzen regnet rückte ruft scheint schimpft schlafen schleicht schmeckt schnattern schrieb schwankte senkte sitzen spart spielten sprang stand stießen stiegen stolperte suchte trägt übt verschwand war wurde wird wartet weiß winkten zog hinunterging behauptet bemerkte gewann glaubt gruben feierte fragte erklärte erzählt fährt
 änderte arbeitet besuche bellt dürfen ging wollte regnete gingen begann öffnete kam riss wackelte erreichte rühren schälen heizen spuckte nahm lag fehlten klingelte rief schlief klemmte stiegen konnte bauten sammelten machten schneite trug bellte heulte flüchtete schrieb las ließ verlor fiel blieb wurden sang schwiegen setzten kaufte wartete scheute steht beginnt benutzten gefiel fragte zischte stieg zogen nahmen
 probierte hob schüttelte kletterte läutete rannte wollte kehrten packten sang miaute räumten fielen schliefen zufielen zeige kommst kommt bleibt floh eintraf quietschte knarrte einschaltete trainiert läuft schafft wandern spielte abbrach leuchtete arbeitete wagte besitzen wohnen beobachten ist versprach schont hilft fuhr hielten versperrte ausfiel mussten wusste umschlug stieg ausging schrie lachten lag begleitete spart will anfängt holen gab auftauchte liefen
 jubelten gehörte wanderten waren enthält nachließ klatschte brach tauchte blieben aufbrach auszog hebt
 saß flog legen verwischen bastelt stürmt bleiben kannte fragt spielten`);
const fin2 = (w) => X.isFin(w) || (FIN2.has(w));
/** Teilsatz → 'H' | 'N' | Fehlertext (nur nach Einleitewort und Stelle des gebeugten Verbs) */
function teilsatz(s, nachNS) {
  const w = s.replace(/[.,…]/g, '').trim().split(/\s+/);
  const w0 = low(w[0]), last = w[w.length - 1];
  if (SUBJ.has(w0)) return fin2(last) ? 'N' : 'Subjunktion, aber am Ende steht kein gebeugtes Verb: ' + s;
  if (fin2(last) && !(nachNS && w.length === 2)) return 'Hauptsatz endet mit dem gebeugten Verb: ' + s;
  if (nachNS && !fin2(w0)) return 'nach dem Nebensatz folgt nicht sofort das Verb: ' + s;
  return w.some((x, i) => fin2(i ? x : low(x))) ? 'H' : 'Hauptsatz ohne bekanntes Verb: ' + s;
}
const BEFEHL = set('Schließ Bringt Gib Räum Wartet Lies Füttere Gieße Klettert Kommt Hör Sieh Nehmt Holt Schreib Trag Halte Zieh Vergiss Verrate Lauft Stellt Probier Koste Ruf Halt Mach Zeichne Miss');
/** echte Fehler der Zerlegung (nicht: mögliche Beifügung, das ist für die Satzart ohne Belang) */
const hart = (w, form) => X.zerlege(w, form).fehler.some((f) => !/Beifügung|eindeutig|doppeldeutig/.test(f));
/** Satzart nach Bau: a Aussage, e Entscheidungsfrage, w Ergänzungsfrage, b Aufforderung, r Ausruf */
function satzart(s) {
  const w = s.split(' ');
  if (/^(So ein|Welch ein|Was für ein)/.test(s)) return 'r';
  if (/^W(ie|er|em|en|o|ann|arum|as|ohin|oher|eshalb|omit|elche[rsn]?)$/.test(w[0]) || /^Seit wann /.test(s)) {
    const letzt = w[w.length - 1];
    const zweite = w.findIndex((x, i) => i > 0 && (fin2(x) || FRAGEVERB.has(x)));
    return zweite === w.length - 1 && zweite > 1 && !(w.length <= 3 && w[0] === 'Wo') ? 'r' : zweite > 0 && letzt !== w[zweite] ? 'w' : '?';
  }
  if (BEFEHL.has(w[0]) && !(X.isFin(low(w[0])) && !hart(w, 'frage'))) return 'b';
  if (X.isFin(low(w[0]))) return hart(w, 'frage') ? '?' : 'e';
  return X.zerlege(w, 'aussage').fehler.length ? '?' : 'a';
}
const FRAGEVERB = set('liegt entspringt beginnt öffnet schlafen ist hat funktioniert entsteht führt ziehen kommt stammt frisst trinkt gehört gefällt hast läuft hält bellt bezahlten dauert schläft heißt gibt lernst versteckt steht rennt springst sieht fliegt besitzt spielst schmeckt übst quaken bist duftet klingt trägst kannst würde freue sind scheint fährt spritzt grüßt vergehen dauern liegen singt kriecht aussiehst schläfst werden wird nennt');

const INF_B = { schließt: 'schließen', räumt: 'räumen', lädt: 'laden', kommt: 'kommen', fährt: 'fahren', wacht: 'wachen', liest: 'lesen', hört: 'hören', schaut: 'schauen', weicht: 'weichen', bringt: 'bringen', zündet: 'zünden', leiht: 'leihen', setzt: 'setzen', schaltet: 'schalten', läuft: 'laufen', fahren: 'fahren', trocknet: 'trocknen', hängen: 'hängen', sammelt: 'sammeln',
  ruft: 'rufen', gibt: 'geben', laufen: 'laufen', hält: 'halten', stellt: 'stellen', bricht: 'brechen', schläft: 'schlafen', lächelt: 'lächeln', bauen: 'bauen', wirft: 'werfen', kippt: 'kippen' };
const INF_C = { verschlafen: 'verschlafen', gefunden: 'finden', geschrieben: 'schreiben', geholfen: 'helfen', gestohlen: 'stehlen', gefahren: 'fahren', gekocht: 'kochen', vergessen: 'vergessen', gebaut: 'bauen', verschwunden: 'verschwinden', gewonnen: 'gewinnen', aufgegessen: 'aufessen', verloren: 'verlieren', erfunden: 'erfinden', aufgewacht: 'aufwachen', versprochen: 'versprechen', gelandet: 'landen',
  gezeigt: 'zeigen', repariert: 'reparieren', gelaufen: 'laufen', geschmolzen: 'schmelzen', gefangen: 'fangen', geliehen: 'leihen', begegnet: 'begegnen', geputzt: 'putzen', ausgebrochen: 'ausbrechen' };

/** Satz zerlegen; Fehler als Ausnahme */
function zerlege(s, form) {
  const ws = Array.isArray(s) ? s : s.replace(/[.?!]$/, '').split(' ');
  const z = X.zerlege(ws, form || 'aussage');
  if (z.fehler.length) throw new Error(z.fehler[0] + ' („' + ws.join(' ') + '“)');
  return z.glieder;
}
const line = (t, i) => t.q.split('\n')[i];
const zitat = (s) => /„([^“]+)“/.exec(s)[1];
const finde = (gl, text) => { const g = gl.find((x) => low(x.text) === low(text)); if (!g) throw new Error('kein ganzes Satzglied: ' + text); return g; };

/** Alle Reihenfolgen einer Liste */
function perms(l) { if (l.length < 2) return [l]; const o = []; l.forEach((x, i) => perms(l.slice(0, i).concat(l.slice(i + 1))).forEach((p) => o.push([x].concat(p)))); return o; }
/** eigene Regel für das Umstellen: wo muss das gebeugte Verb stehen, was steht am Ende, was am Anfang */
function folgeOk(t, blocks, rollen) {
  const p = blocks.map((b) => rollen[b.v]);
  const v = p.indexOf('P1'), q = p.indexOf('P2'), n = p.indexOf('NS');
  if (t.form === 'wfrage' && p[0] !== 'W') return false;
  if (v !== (t.form === 'frage' ? 0 : 1)) return false;
  // „Vergessen hat Nora die Noten.“ gibt es, „Ein sammelt der Lehrer die Hefte.“ und „Ändern müssen hat er den Kurs.“ gelten nicht
  const vornOk = q === 0 && n < 0 && !/ /.test(blocks[0].text) && !/^(ab|an|auf|aus|ein|fest|los|mit|nach|um|vor|weg|zu|zurück|zusammen)$/.test(blocks[0].text);
  if (q >= 0 && !vornOk && q !== p.length - 1 && !(n === p.length - 1 && q === p.length - 2)) return false;
  const s = blocks.findIndex((b) => /^(ich|du|er|sie|wir|ihr)$/.test(b.text));
  if (s > 0 && s !== v + 1) return false;
  return true;
}

/** unabhängige Lösung → Fehlertext oder null */
/** Frage ohne Schlusszeichen, die auch eine Aufforderung an mehrere sein könnte („Schließt das Freibad am Montag“, „Bauen wir einen Staudamm“) */
const NUR_DRITTE = set('hat ist hilft fällt gefällt läuft hält fährt schläft spricht gibt liest trägt wächst lädt wirft bricht verrät befiehlt trifft wäscht fängt misst nimmt isst sieht lässt vergisst schmilzt');
function auchBefehl(satz) {
  const ws = satz.split(' '), gl = X.zerlege(ws, 'frage').glieder, v = low(ws[0]), s = gl.find((g) => g.r === 'S');
  if (!s) return null;
  if (/en$/.test(v)) return ['wir', 'sie'].includes(s.kopf) ? 'könnte auch eine Aufforderung sein: ' + satz : null;
  if (!/t$/.test(v) || NUR_DRITTE.has(v) || gl.some((g) => g.r === 'A' || g.r === 'A/D')) return null;
  return s.kopf === 'sie' || (s.faelle || []).some((f) => f[0] === 'a') ? 'könnte auch eine Aufforderung sein: ' + satz : null;
}
/** Verben, zu denen ein Dativ der Person passt: Dann darf kein weiblicher Genitiv danebenstehen („schreibt die Freundin meiner Schwester einen Roman“) */
const MIT_DATIV = set('schreiben reparieren stehlen bringen holen kaufen verkaufen backen kochen malen zeigen schenken bauen öffnen vorlesen erzählen leihen pflanzen waschen putzen zeichnen erklären verraten');
function genitivFalle(f) {
  if (!MIT_DATIV.has(f.inf) || f.items.some((x) => x.r === 'D')) return [];
  return [].concat(...f.items.filter((x) => x.r === 'S' || x.r === 'A').map((x) => x.alts)).filter((a) => / (der|einer|meiner|deiner|seiner|ihrer|unserer|dieser) ([a-zäöüß]+ )?[A-ZÄÖÜ]/.test(a) && !/ mit (der|einer) | aus (der|einer) /.test(a));
}
/** Häufigkeitsangaben („jeden Abend“, „jede Woche“) antworten auf „Wie oft?“, nicht nur auf „Wann?“ */
const haeufig = (f) => f.items.filter((x) => x.r === 'T' && x.alts.some((a) => /^jede[nsr]? /.test(a)));
function verify(t, stat) {
  const opts = t.type === 'choice' ? t.options.map((o) => o.v) : [];
  const exactly = (ok) => { const r = opts.filter((v) => ok(v, t.options.find((o) => o.v === v).text)), want = [].concat(t.a); return r.length === want.length && want.every((v) => r.includes(v)) ? null : `richtig wäre ${JSON.stringify(r)}, gespeichert ${JSON.stringify(want)}`; };
  const cmp = (a, b, was) => (eq(a, b) ? null : `${was || 'Lösung'}: berechnet ${JSON.stringify(a)}, gespeichert ${JSON.stringify(b)}`);
  switch (t.k) {
    case 'schnitt': return cmp(zerlege(t.units).slice(1).map((g) => g.von), t.a);
    case 'tipp-s': case 'tipp-p': case 'tipp-d': case 'tipp-a': case 'tipp-l': case 'tipp-t': case 'tipp-m': case 'tipp-k': {
      const ziel = NAMEN[Object.keys(NAMEN).find((n) => t.q.includes(n))];
      const gl = zerlege(t.units, t.end === '?' ? 'frage' : 'aussage');
      let g = gl.filter((x) => kurz(x.r) === ziel);
      if (!g.length) g = gl.filter((x) => x.r === 'A/D' && rolleOk('A/D', ziel));
      if (t.end === '?') { // Frage in der Grundordnung: Verb, Subjekt, …; unbestimmtes Akkusativobjekt nicht vor dem Dativobjekt, das Ziel zuletzt
        const f = gl.filter((x) => x.r !== 'P'), ia = f.findIndex((x) => x.r === 'A' || x.r === 'A/D'), id = f.findIndex((x) => x.r === 'D'), iw = f.findIndex((x) => x.r === 'Lw');
        if (f[0].r !== 'S') return 'Frage ohne Subjekt gleich nach dem Verb';
        if (id > 0 && ia > 0 && ia < id) return 'Frage: Akkusativobjekt vor dem Dativobjekt';
        if (iw >= 0 && iw < f.length - 1) return 'Frage: Zielangabe steht nicht am Ende';
      }
      if (ziel !== 'P' && g.length !== 1) return `${g.length} Satzglieder passen zu ${ziel}`;
      return cmp([].concat(...g.map((x) => range(x.von, x.bis))), t.a);
    }
    case 'um-auswahl': {
      const teile = zerlege(line(t, 0)).map((g) => low(g.text)).sort();
      return exactly((v, s) => { const z = X.zerlege(s.replace(/\.$/, '').split(' '), 'aussage'); return !z.fehler.length && eq(z.glieder.map((g) => low(g.text)).sort(), teile); });
    }
    case 'zahl': { const gl = zerlege(line(t, 0)); return cmp(String(gl.length - (gl.some((g) => g.nonfin) || gl[gl.length - 1].r === 'P' ? 1 : 0)), t.a); }
    case 'vorn': case 'vorn-klammer': case 'vorn-name': case 'bauen': case 'zur-frage': case 'w-frage': case 'ns-vorn': {
      const text = (vs) => vs.map((v) => t.blocks.find((b) => b.v === v).text).join(' ');
      const rollen = {};
      const lies = (vs, form) => { const gl = zerlege(cap(text(vs)).split(' '), form); let at = 0; vs.forEach((v) => { const b = t.blocks.find((x) => x.v === v), n = b.text.split(' ').length, g = gl.find((x) => x.von === at && x.bis === at + n - 1); if (!g) throw new Error('Block ist kein ganzes Satzglied: ' + b.text); rollen[v] = g.r === 'P' ? (g.nonfin ? 'P2' : 'P1') : g.r; at += n; }); };
      if (t.k === 'w-frage') {
        const w = t.blocks.find((b) => fwVon(cap(b.text)) === cap(b.text)), gl = zerlege(line(t, 0)), x = finde(gl, zitat(line(t, 1)));
        if (!w) return 'kein Fragewort unter den Blöcken';
        if (!rolleOk(x.r, FW[cap(w.text)]) && kurz(x.r) !== kurz(FW[cap(w.text)])) return `Fragewort ${w.text} passt nicht zu ${x.text} (${x.r})`;
        const soll = gl.filter((g) => g !== x).map((g) => low(g.text)).sort();
        const r = cmp(soll, t.blocks.filter((b) => b !== w).map((b) => low(b.text)).sort(), 'Blöcke');
        if (r) return r;
        t.blocks.forEach((b) => { const g = gl.find((y) => low(y.text) === low(b.text)); rollen[b.v] = b === w ? 'W' : g.r === 'P' ? (g.nonfin ? 'P2' : 'P1') : g.r; });
      } else if (t.k === 'ns-vorn') {
        t.blocks.forEach((b) => { rollen[b.v] = SUBJ.has(b.text.split(' ')[0]) && teilsatz(b.text) === 'N' ? 'NS' : null; });
        const hs = t.start.filter((v) => rollen[v] !== 'NS');
        const ns = t.blocks.find((b) => rollen[b.v] === 'NS');
        if (teilsatz(ns.text) !== 'N') return teilsatz(ns.text);
        rollen[hs[1]] = 'P1';
        if (!fin2(t.blocks.find((b) => b.v === hs[1]).text)) return 'zweiter Block ist kein bekanntes Verb: ' + text([hs[1]]);
        const lastB = t.blocks.find((b) => b.v === hs[hs.length - 1]).text;
        if (/^(ab|an|auf|aus|um|zu|ein|betreten)$/.test(lastB)) rollen[hs[hs.length - 1]] = 'P2';
        if (t.vorn !== ns.v) return 'vorn ist nicht der Nebensatz';
      } else if (t.k === 'zur-frage') { lies(t.start, 'aussage'); zerlegeMild(cap(text(t.a)).split(' '), 'frage'); } else lies(t.k === 'bauen' ? t.a : t.start, 'aussage');
      if (t.k === 'vorn' || t.k === 'vorn-klammer') { if (low(zitat(t.q)) !== low(t.blocks.find((b) => b.v === t.vorn).text)) return 'vorn passt nicht zur Frage'; }
      if (t.k === 'vorn-name') {
        const ziel = NAMEN[Object.keys(NAMEN).find((n) => t.q.includes(n))];
        const da = Object.keys(rollen).filter((v) => rolleOk(kurz(rollen[v]), ziel));
        if (!da.includes(t.vorn) || (da.length > 1 && !(ziel === 'A' || ziel === 'D'))) return `${da.length} Satzglieder passen zu ${ziel}`;
      }
      if (t.k === 'bauen' && rollen[t.nichtVorn] !== 'S') return 'nichtVorn ist nicht das Subjekt';
      // alle Reihenfolgen gegen die eigene Regel (bei sechs und mehr Blöcken eine Auswahl)
      const ids = t.blocks.map((b) => b.v), alle = ids.length <= 5 ? perms(ids) : perms(ids).filter((_, i) => i % 7 === 0).concat([t.a]);
      for (const p of alle) {
        const want = folgeOk(t, p.map((v) => t.blocks.find((b) => b.v === v)), rollen) && !(t.vorn && p[0] !== t.vorn) && !(t.nichtVorn && p[0] === t.nichtVorn);
        const got = stat.G.check(t, p);
        stat.folgen++;
        if (got.ok !== want) return `Reihenfolge „${text(p)}“: Station ${got.ok}, eigene Regel ${want}`;
        if (want) stat.gueltig++;
        else if (!got.why || got.why.length < 20) return 'keine Erklärung für „' + text(p) + '“';
      }
      return null;
    }
    case 'infinitiv': {
      const gl = zerlege(line(t, 0)), p = gl.find((g) => g.r === 'P' && !g.nonfin).fin, q = gl.find((g) => g.nonfin).text;
      const soll = q === 'gefallen' ? (/^(ist|war)$/.test(p) ? 'fallen' : 'gefallen') : INF_C[q] || (INF_B[p] ? q + INF_B[p] : null);
      return soll ? exactly((v) => v === soll) : `kein eigener Infinitiv zu ${p} … ${q}`;
    }
    case 'welches-objekt': case 'welches-falle': case 'welches-adverbiale': {
      const g = finde(zerlege(line(t, 0)), zitat(line(t, 1)));
      return g.r === 'A/D' ? null : exactly((v, s) => NAMEN[s.split(' ')[0]] === kurz(g.r));
    }
    case 'fragewort': {
      const g = finde(zerlege(line(t, 0)), zitat(line(t, 1)));
      if (g.r === 'A/D') return null;
      return exactly((v, s) => { const f = FW[fwVon(s)]; return kurz(f) === kurz(g.r); }) || (g.r[0] === 'L' && g.r !== 'L?' && FW[fwVon(t.options.find((o) => o.v === t.a).text)] !== g.r ? 'Wo/Wohin/Woher verwechselt: ' + t.q : null);
    }
    case 'ganze-frage': {
      const satz = zerlege(line(t, 0)), x = finde(satz, zitat(line(t, 1)));
      return exactly((v, s) => { const f = fwVon(s); return (rolleOk(x.r, FW[f]) || kurz(FW[f]) === kurz(x.r)) && ![x.text, low(x.text)].some((y) => s.slice(f.length).includes(y)); });
    }
    case 'fragen': {
      // Kurzfragen („Wem zeigt der Zauberer …?“): Das Fragewort bestimmt die Rolle, genau eine der Antworten hat sie; der Rest steht im Satz
      const satz = zerlege(line(t, 0));
      const verb = satz.find((g) => g.r === 'P' && !g.nonfin).text;
      for (const l of t.left) {
        const f = FW[fwVon(l.text)], rest = l.text.slice(fwVon(l.text).length).replace(/ …|\?$/g, '').trim();
        const pass = t.right.filter((r) => { const g = finde(satz, r.text); return rolleOk(g.r, f) || kurz(g.r) === kurz(f); });
        if (pass.length !== 1) return `auf „${l.text}“ passen ${pass.length} Antworten`;
        if (pass[0].v !== t.a[l.v]) return `„${l.text}“ → ${pass[0].text}, gespeichert ${t.a[l.v]}`;
        const erlaubt = satz.filter((g) => g.nonfin || g.r === 'S').map((g) => g.text.toLowerCase()).concat(verb.toLowerCase(), f === 'S' ? Object.values(stat.G.d5satz.EINZAHL) : []);
        let s = rest.toLowerCase() + ' ';
        erlaubt.sort((a, b) => b.length - a.length).forEach((x) => { if (s.includes(x + ' ')) s = s.replace(x + ' ', ''); });
        if (s.trim()) return `„${l.text}“ enthält etwas anderes als Fragewort, Prädikat und Subjekt: ${s}`;
      }
      return null;
    }
    case 'namen': case 'namen-objekte': case 'namen-adverbiale': {
      const gl = zerlege(t.blocks.map((b) => b.text).join(' ').split(' '));
      if (gl.length !== t.blocks.length) return 'Blöcke sind nicht die Satzglieder';
      for (let i = 0; i < gl.length; i++) {
        const b = t.blocks[i], name = b.v in t.a ? t.namen.find((n) => n.v === t.a[b.v]).text : t.fest[b.v];
        if (gl[i].text !== b.text || !rolleOk(kurz(gl[i].r), NAMEN[name])) return `${b.text}: berechnet ${gl[i].r}, gespeichert ${name}`;
      }
      return null;
    }
    case 'bauplan': {
      const soll = line(t, 1).split(' – ').map((n) => NAMEN[n.replace(' (2. Teil)', '')]);
      return exactly((v, s) => { const r = zerlege(s).map((g) => kurz(g.r)); return r.length === soll.length && r.every((x, i) => rolleOk(x, soll[i])); });
    }
    case 'vorhanden': {
      const r = zerlege(line(t, 0)).map((g) => kurz(g.r));
      if (r.includes('A/D')) return null;
      return exactly((v, s) => r.includes(NAMEN[s.split(' ')[0]]));
    }
    case 'praeposition': {
      for (const l of t.left) {
        const w = ('x ' + /\[([^\]]+)\]/.exec(l.text)[1]).split(' '), g = X.glied(w, 1);
        if (!g || g.unbekannt || g.bis !== w.length - 1) return 'Angabe nicht erkannt: ' + l.text + (g && g.unbekannt ? ' (' + g.unbekannt + ')' : '');
        if (g.falsch) return g.falsch;
        if (kurz(g.r) !== NAMEN[t.right.find((r) => r.v === t.a[l.v]).text.split(' ')[0]]) return `${l.text}: berechnet ${g.r}, gespeichert ${t.a[l.v]}`;
      }
      return new Set(Object.values(t.a)).size >= 3 ? null : 'weniger als drei Arten';
    }
    case 'satzart': case 'gegensatz': {
      const a = satzart(line(t, 0)), n = { a: ['Aussagesatz'], e: ['Entscheidungsfrage', 'Fragesatz'], w: ['Ergänzungsfrage', 'Fragesatz'], b: ['Aufforderungssatz'], r: ['Ausrufesatz'] }[a] || [];
      if (a === 'e' && t.options.some((o) => o.text === 'Aufforderungssatz')) { const d = auchBefehl(line(t, 0)); if (d) return d; }
      return exactly((v, s) => n.includes(s));
    }
    case 'verbstelle': { const a = satzart(line(t, 0)); return exactly((v, s) => s === { a: 'an zweiter Stelle', w: 'an zweiter Stelle', e: 'an erster Stelle', b: 'an erster Stelle', r: 'an letzter Stelle' }[a]); }
    case 'absicht': {
      if (/[„“]/.test(t.tip)) return 'Der Tipp zitiert einen Satz und verrät damit womöglich die Lösung';
      const s = zitat(t.q), form = !s.endsWith('?') ? 'ein Aussagesatz' : /^W(ann|o|ie|arum|elche[rs]?) /.test(s) ? 'eine Ergänzungsfrage' : 'eine Entscheidungsfrage';
      return cmp(form, t.right.find((r) => r.v === t.a.form).text);
    }
    case 'hs-wahl': { const soll = /ein Nebensatz\?/.test(t.q) ? 'N' : 'H'; const arten = t.options.map((o) => teilsatz(o.text.replace(/… ?/g, '').trim())); return arten.find((x) => x.length > 1) || exactly((v, s) => teilsatz(s.replace(/… ?/g, '').trim()) === soll); }
    case 'hs-ns': { const a = teilsatz(line(t, 0)); return exactly((v, s) => s === { H: 'Hauptsatz', N: 'Nebensatz' }[a]) && `${a}: ${line(t, 0)}`; }
    case 'subjunktion': case 'ns-woerter': case 'ns-ein': case 'ns-verb': {
      // Teilsätze an den Kommas trennen, der mit einer Subjunktion ist der Nebensatz
      const grenzen = [-1].concat(t.komma, [t.units.length - 1]), teile = [];
      for (let i = 1; i < grenzen.length; i++) teile.push([grenzen[i - 1] + 1, grenzen[i]]);
      const ns = teile.filter(([a]) => SUBJ.has(low(t.units[a])));
      if (ns.length !== 1) return ns.length + ' Nebensätze';
      const [a, b] = ns[0], txt = t.units.slice(a, b + 1).join(' ');
      if (teilsatz(txt) !== 'N') return teilsatz(txt);
      const rest = teile.filter((x) => x !== ns[0]);
      if (rest.length === 1) { const h = teilsatz(t.units.slice(rest[0][0], rest[0][1] + 1).join(' '), a === 0); if (h !== 'H') return h; }
      if (t.k === 'ns-ein' && rest.length !== 2) return 'nicht eingeschoben';
      return cmp(t.k === 'subjunktion' ? [a] : t.k === 'ns-verb' ? [b] : range(a, b), t.a);
    }
    case 'gefuege-art': {
      const p = line(t, 0).split(', ');
      if (p.length !== 2) return p.length + ' Teilsätze';
      const a = teilsatz(p[0]), b = teilsatz(p[1], a === 'N');
      if (a.length > 1 || b.length > 1) return a.length > 1 ? a : b;
      return exactly((v, s) => s === { H: 'Hauptsatz', N: 'Nebensatz' }[a] + ' + ' + { H: 'Hauptsatz', N: 'Nebensatz' }[b]);
    }
    case 'dreier': {
      let vor = '';
      for (const b of t.blocks) { const x = teilsatz(b.text, vor === 'N' && b === t.blocks[1]); if (x !== t.a[b.v]) return `${b.text}: ${x}`; vor = x; }
      return null;
    }
    default: return 'unbekannte Aufgabenart ' + t.k;
  }
}
/** wie zerlege, aber ohne die Hinweise zur Eindeutigkeit (für Fragen, bei denen die Glieder schon gezeigt sind) */
function zerlegeMild(ws, form) { const z = X.zerlege(ws, form), f = z.fehler.filter((x) => !/Beifügung|eindeutig|doppeldeutig/.test(x)); if (f.length) throw new Error(f[0] + ' („' + ws.join(' ') + '“)'); return z.glieder; }

/* ---------------- typische Fehler ---------------- */
function fehlversuche(t) {
  const out = [];
  if (t.type === 'choice') {
    if (t.multi) { const alle = t.options.map((o) => o.v); alle.filter((v) => !t.a.includes(v)).forEach((v) => out.push(['zuviel', t.a.concat(v)])); if (t.a.length > 1) out.push(['fehlt', t.a.slice(1)]); } else t.options.forEach((o) => { if (o.v !== t.a) out.push(['wahl', o.v]); });
  } else if (t.type === 'd5-satz-woerter') {
    const rest = t.units.map((_, i) => i).filter((i) => !t.a.includes(i));
    if (t.eins) rest.forEach((i) => out.push(['anderes', [i]]));
    else {
      if (t.a.length > 1) { out.push(['teil', t.a.slice(1)]); out.push(['teil', t.a.slice(0, -1)]); }
      out.push(['zuviel', t.a.concat(rest[0]).sort((a, b) => a - b)]);
      out.push(['gemischt', [rest[rest.length - 1]].concat(t.a.length > 1 ? [t.a[0]] : [rest[0]]).sort((a, b) => a - b)]);
      (t.glieder || []).forEach((g) => { const r = range(g.von, g.bis); if (!r.some((i) => t.a.includes(i))) { out.push(['anderes', r]); if (r.length > 1) out.push(['anderesTeil', [r[0]]]); } });
    }
  } else if (t.type === 'd5-satz-schnitt') {
    t.a.forEach((x) => { if (t.a.length > 1) out.push(['fehlt', t.a.filter((y) => y !== x)]); });
    t.units.forEach((_, i) => { if (i && !t.a.includes(i)) out.push(['zuviel', t.a.concat(i).sort((a, b) => a - b)]); });
  } else if (t.type === 'd5-satz-umstellen') out.push(['start', t.start]);
  else if (t.type === 'd5-satz-namen') Object.keys(t.a).forEach((k) => t.namen.forEach((n) => { if (n.v !== t.a[k]) out.push(['name', Object.assign({}, t.a, { [k]: n.v })]); }));
  else if (t.type === 'match') t.left.forEach((l) => t.right.forEach((r) => { if (r.v !== t.a[l.v]) out.push(['zuordnung', Object.assign({}, t.a, { [l.v]: r.v })]); }));
  return out;
}
/** Verrät die Erklärung die Lösung? Nur dort gemeint, wo sie wörtlich dastehen könnte. */
function verraet(t, e) {
  if (t.type === 'd5-satz-woerter' && !t.eins) { const s = t.a.map((i) => t.units[i]).join(' '); return t.a.length > 1 && t.a[t.a.length - 1] - t.a[0] === t.a.length - 1 && (e.includes('„' + s + '“') || e.includes('„' + low(s) + '“')); }
  if (t.k === 'infinitiv') return e.includes('„' + t.a + '“') && !/verschlafen|vergessen|gefallen/.test(t.a);
  if (t.type === 'd5-satz-umstellen') return e.includes(t.a.map((v) => t.blocks.find((b) => b.v === v).text).join(' '));
  return false;
}

/** (1) jeder mögliche Satz der Daten */
function alleSaetze(S) {
  const bad = [];
  let n = 0;
  S.FRAMES.forEach((f) => {
    genitivFalle(f).forEach((a) => bad.push(`${f.id}: Genitiv sieht hier wie ein Dativobjekt aus („${a}“ mit ${f.inf})`));
    haeufig(f).forEach((x) => bad.push(`${f.id}: „${x.alts.join('|')}“ ist eine Häufigkeitsangabe (Th)`));
    const rec = (i, parts) => {
      if (i < f.items.length) { f.items[i].alts.forEach((a) => rec(i + 1, parts.concat({ r: f.items[i].r, text: a }))); return; }
      const ok = S.ordnungen(parts);
      if (!ok.length) bad.push(`${f.id}: keine eindeutige Reihenfolge für „${parts.map((p) => p.text).join(' ')}“`);
      ok.forEach((o) => {
        n++;
        const ws = cap(o.map((p) => p.text).join(' ')).split(' '), z = X.zerlege(ws, 'aussage');
        if (z.fehler.length) { bad.push(`${f.id}: ${z.fehler[0]} („${ws.join(' ')}“)`); return; }
        let at = 0;
        const gleich = z.glieder.length === o.length && o.every((p, k) => { const l = p.text.split(' ').length, g = z.glieder[k], von = at; at += l; const soll = p.r === 'Q' ? 'P' : p.r[0] === 'T' ? 'T' : p.r; return g.von === von && g.bis === von + l - 1 && (rolleOk(g.r, soll) || (g.r === 'L?' && soll[0] === 'L')); });
        if (!gleich) bad.push(`${f.id}: berechnet ${z.glieder.map((g) => g.text + '=' + g.r).join(' | ')}, gespeichert ${o.map((p) => p.r).join(' ')}`);
      });
    };
    rec(0, []);
  });
  return { n, bad };
}

/** Was eine Stufe wirklich verlangt (aus dem gezeigten Satz gelesen, nicht aus dem Erzeuger) */
const teile = (gl) => gl.filter((g) => g.r === 'P').reduce((n, g) => n + g.bis - g.von + 1, 0);
const STUFE = {
  'umstellen-3': (gl) => teile(gl) === 1 && gl.length <= 4, 'umstellen-7': (gl) => teile(gl) === 2 && gl.length >= 5,
  'praedikat-1': (gl) => teile(gl) === 1 && gl[0].r === 'S', 'praedikat-2': (gl) => teile(gl) === 1 && gl[0].r !== 'S', 'praedikat-3': (gl) => teile(gl) === 2, 'praedikat-4': (gl, t) => teile(gl) === 2 && /^(hat|haben|hatte|hatten|ist|war)$/.test(t.units[t.a[0]]),
  'praedikat-5': (gl, t) => teile(gl) === 2 && !/^(hat|haben|hatte|hatten|ist|war)$/.test(t.units[t.a[0]]), 'praedikat-8': (gl) => teile(gl) === 3,
  'subjekt-1': (gl) => gl[0].r === 'S', 'subjekt-2': (gl) => gl[0].r !== 'S' && teile(gl) === 1, 'subjekt-3': (gl) => gl[0].r !== 'S' && teile(gl) === 2, 'subjekt-5': (gl, t) => t.a.length >= 3, 'subjekt-6': (gl) => /^(A|D|A\/D)$/.test(gl[0].r), 'subjekt-7': (gl, t) => t.end === '?' || t.a[0] > 3, 'subjekt-8': (gl, t) => t.a[0] > 0 && t.a.length >= 3,
  'objekt-1': (gl) => gl[0].r === 'S', 'objekt-5': (gl) => gl[0].r !== 'S', 'adverbiale-1': (gl) => gl.filter((g) => /^[LTMK]/.test(g.r)).length === 1, 'adverbiale-3': (gl) => gl.some((g) => g.r === 'T') && gl.some((g) => g.r[0] === 'L'),
};

/** sichtbarer Kern einer Aufgabe ohne Reihenfolge der Möglichkeiten: für die Zahl verschiedener Aufgaben */
const kern = (t) => t.k + '|' + t.q + '|' + (t.units || []).join(' ') + '|' + [].concat(t.options ? t.options.map((o) => o.text) : [], t.blocks ? t.blocks.map((b) => b.text) : [], t.left ? t.left.map((l) => l.text) : []).sort().join(';');

module.exports = function run(n, opt = {}) {
  const { G, S, errors } = load();
  const def = G.stations['d5-satz'];
  const bad = errors.map((e) => 'Laden: ' + e);
  const schon = new Set();
  /** gleiche Meldungen (bis auf den Startwert) nur einmal */
  const push = (s) => { const k = s.replace(/Startwert \d+/, '').replace(/, [a-z]+\d+,/, ''); if (schon.has(k) || bad.length >= 60) return; schon.add(k); bad.push(s); };
  const satz = opt.ohneSaetze ? { n: 0, bad: [] } : alleSaetze(S);
  satz.bad.slice(0, 40).forEach(push);
  const lint = G.lint(def, { n: Math.min(n, opt.lintN || 60) });
  lint.bad.slice(0, 20).forEach(push);
  const stat = { G, folgen: 0, gueltig: 0 };
  const kinds = new Set(), seen = {}, rows = [];
  let count = 0, nulls = 0;
  def.skills.forEach((skill, si) => {
    for (let lv = 1; lv <= 8; lv++) {
      const kerne = new Set(), ids = new Set();
      for (let i = 0; i < n; i++) {
        const seed = 1 + i * 7919 + lv * 104729 + si * 1299709;
        let t = null;
        try { t = G.build(def, skill.id, lv, seed); } catch (e) { push(`${skill.id} ${lv} (Startwert ${seed}): ${e.message}`); continue; }
        if (!t) { nulls++; continue; }
        count++;
        kinds.add(t.k); kerne.add(kern(t)); ids.add(t.id);
        const ort = `${skill.id} Stufe ${lv} (${t.k}, ${t.id}, Startwert ${seed})`;
        let r;
        try { r = verify(t, stat); } catch (e) { r = e.message; }
        if (r) push(`${ort}: ${r}`);
        if (t.type === 'd5-satz-umstellen' && S.ungewohnt(t, t.a)) push(`${ort}: die Musterlösung klingt nach eigener Regel ungewohnt: ${G.types[t.type].solutionText(t)}`);
        const st = STUFE[skill.id.replace('d5-satz-', '') + '-' + lv];
        const zg = st && t.units ? X.zerlege(t.units, t.end === '?' ? 'frage' : 'aussage').glieder : [];
        if (st && t.units && (!zg.length || !st(zg, t))) push(`${ort}: passt nicht zur Stufe („${t.units.join(' ')}“)`);
        if (i % 3 === 0) fehlversuche(t).forEach(([art, g]) => {
          const res = G.check(t, g);
          if (res.ok) { push(`${ort}: falsche Antwort angenommen ${JSON.stringify(g)}`); return; }
          const e = G.explain(t, res, g);
          const key = t.type + '/' + art;
          seen[key] = (seen[key] || 0) + 1;
          if (typeof e !== 'string' || e.length < 15 || e.length > 420 || /undefined|null|NaN|\[object/.test(e)) push(`${ort}: Erklärung „${e}“`);
          else if (verraet(t, e)) push(`${ort}: Erklärung nennt die Lösung: ${e}`);
        });
      }
      rows.push([skill.id, lv, kerne.size, ids.size]);
      if (n >= 200 && kerne.size < 30) push(`${skill.id} Stufe ${lv}: nur ${kerne.size} verschiedene Aufgaben`);
    }
  });
  return { bad, count, lintCount: lint.count, saetze: satz.n, nulls, kinds: Array.from(kinds).sort(), seen, rows, folgen: stat.folgen, gueltig: stat.gueltig };
};
module.exports.load = load;
module.exports.verify = verify;
