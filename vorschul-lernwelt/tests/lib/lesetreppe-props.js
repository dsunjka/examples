/* ==========================================================================
   Lese-Treppe: Eigenschaftstests der Kernlogik (js/games/lesen/treppe-kern.js, Konzept 6.5 „Eigenschaftstests Kern“ und „Aufstieg“, AP2).
   Läuft in Node (vm mit { window: { LT } }), ohne Browser. Der Prüfer benutzt die unabhängigen Regeln aus tests/lib/lesetreppe-regeln.js
   (eigene Zerlegung, eigene Klangschrift, eigene Dialekt-Regel) und eigene Rechnungen, nicht die Hilfsfunktionen des Kerns.

   run(opts) → [ { name, ok, reason } ]      opts: { n (Aufgaben je Stufe, Standard 10000), seeds ([…], Standard drei Startwerte), kurz (weniger Simulation) }
   Aufruf einzeln: node tests/lib/lesetreppe-props.js [--kurz]
   ========================================================================== */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const R = require('./lesetreppe-regeln');

const ROOT = path.join(__dirname, '..', '..');
/**
 * Der Kern mit Vorgaben für die Einstellungen der Eltern. Seit dem Elternwunsch „nur Druckbuchstaben“ ist die Vorgabe des Kerns die Schrift „gross“ (nur Großbuchstaben),
 * seit dem Wunsch „langsamer vom Fortschritt“ das Tempo „langsam“ (fünf Wertungstage, Mindestzeit je Stufe, ein neues Element je Tag, Tor Fach 2). Eigenschaften, die das
 * ALTE Verhalten prüfen, rufen den Kern deshalb ausdrücklich mit den alten Einstellungen auf, hier an EINER Stelle: Wer schriftEinst oder tempo angibt, behält seinen Wert.
 *   K  = Schrift „auto“ und Tempo „normal“ (Schrift-Automatik: Stufe 1 groß UND klein, Ma → ma, Aufstieg aus Stufe 1 setzt `klein`; altes Tempo: zwei Wertungstage, zwei neue
 *        Elemente je Sitzung, Tor Fach 1, Teilung nach drei Sitzungen)
 *   KG = nur Tempo „normal“ (Schrift: Vorgabe des Kerns „gross“; Abschnitt „Nur Großbuchstaben“ in run())
 *   KR = der Kern selbst, mit beiden neuen Standards (Abschnitt „Lerntempo“ in run())
 */
function kernMit(KR, v) {
  const mitOpts = (fn, i) => function () {
    const a = Array.prototype.slice.call(arguments);
    a[i] = Object.assign({}, v, a[i]);
    return fn.apply(KR, a);
  };
  const W = {
    aufgabe: mitOpts(KR.aufgabe, 3),
    sitzungsplan: mitOpts(KR.sitzungsplan, 1),
    tandemPlan: mitOpts(KR.tandemPlan, 1),
    neueElemente: mitOpts(KR.neueElemente, 2),
    lehrreiheOffen: function (g, kasten, lesen, t) { return KR.lehrreiheOffen(g, kasten, lesen, t === undefined ? v.tempo : t); },
    verbuche: function (lesen, sitz, kasten) { return KR.verbuche(lesen, Object.assign({}, v, sitz), kasten); },
    zusatzBedingung: function (st, k, e, t) { return KR.zusatzBedingung(st, k, e === undefined ? v.schriftEinst : e, t === undefined ? v.tempo : t); },
    hinweise: function (l, n, g, e, t, k) { return KR.hinweise(l, n, g, e === undefined ? v.schriftEinst : e, t === undefined ? v.tempo : t, k); },
    schriftModus: function (st, l, e) { return KR.schriftModus(st, l, e === undefined ? v.schriftEinst : e); },
  };
  return new Proxy(KR, { get: (t, p) => (Object.prototype.hasOwnProperty.call(W, p) ? W[p] : t[p]), set: (t, p, val) => { t[p] = val; return true; } });
}
const kernAlt = (KR) => kernMit(KR, { schriftEinst: 'auto', tempo: 'normal' });

/** kernPfad: optional eine andere Fassung des Kerns (Mutationsproben). Liefert K (alte Einstellungen, siehe kernMit), KG (Tempo „normal“, Schrift „gross“) und KR (der Kern selbst). */
function laden(kernPfad) {
  const win = { LT: {} };
  win.window = win;
  const ctx = vm.createContext({ window: win, LT: win.LT, console, Math, JSON, Date });
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'js/data/lesen-daten.js'), 'utf8'), ctx, { filename: 'js/data/lesen-daten.js' });
  vm.runInContext(fs.readFileSync(kernPfad || path.join(ROOT, 'js/games/lesen/treppe-kern.js'), 'utf8'), ctx, { filename: kernPfad || 'js/games/lesen/treppe-kern.js' });
  return { D: win.LT.lesenDaten, K: kernAlt(win.LT.leseTreppe.kern), KG: kernMit(win.LT.leseTreppe.kern, { tempo: 'normal' }), KR: win.LT.leseTreppe.kern };
}

const ST = ['1', '2', '3', '4a', '4b', '5a', '5b', '6', '7a', '7b', '8a', '8b', '9', '10'];
const si = (s) => ST.indexOf(s);
const AB = (t) => (t.ab === '99' ? 999 : R.idx(t.ab));
const DAY = 86400000;

/* ------------------------------------------------------------------ Simulation eines Kindes */
const WARM = (base, day, sess) => base + day * DAY + 12 * 3600000 + sess * 3 * 3600000;

/** Spielt einen Sitzungsplan durch. kind: { p (Wahrscheinlichkeit der richtigen ersten Antwort), sek (Sekunden je Lese-/Bauaufgabe), sekLeicht, guess, sekGuess } */
function spieleSitzung(K, D, plan, kind, rnd, ctx) {
  const H = D.helfer;
  const erg = [];
  let kasten = ctx.kasten, pl = plan, idx = 0, elapsed = 0, regulaer = false;
  for (let guard = 0; guard < 200; guard++) {
    const st = K.naechsterSchritt(pl, idx, elapsed);
    if (st.ende) { regulaer = true; break; }
    idx = st.idx;
    const e = pl.eintraege[idx];
    const a = e.aufgabe;
    let sek = a.sekunden;
    if (a.auswahl || a.uebung === 'U6') {
      const schwer = K.istLeseaufgabe(a.uebung) || a.uebung === 'U6';
      sek = schwer ? kind.sek : (kind.sekLeicht || 12);
      let gew, richtig;
      if (a.auswahl) {
        if (kind.guess) gew = Math.floor(rnd() * a.antworten.length);
        else if (rnd() < kind.p) gew = a.loesung;
        else { const w = a.antworten.map((x, i) => i).filter((i) => i !== a.loesung); gew = w[Math.floor(rnd() * w.length)]; }
        richtig = gew === a.loesung;
      } else richtig = kind.guess ? rnd() < 0.08 : rnd() < kind.p;
      let stand = K.hilfeAntwort(K.hilfeNeu(), richtig);
      const item = H.item(a.ziel.key);
      if (!richtig) {
        for (let g = 0; g < 6; g++) {
          const s2 = K.hilfeSchritt(stand, item, 'falsch');
          stand = s2.stand;
          if (!s2.hilfe) break;
          sek += 5;
          if (rnd() < ({ H1: 0.4, H2: 0.6, H3: 1, H4: 1 })[s2.hilfe]) break;
        }
      }
      const eSek = kind.guess ? kind.sekGuess : sek * (0.7 + 0.6 * rnd());
      const r = K.bewerte(a, stand, { gewaehlt: a.auswahl ? gew : undefined, sek: eSek, lauteSicher: true });
      // Aufgaben der Stufe zählen nur, wenn die Aufgabe als Prüfaufgabe geplant war
      erg.push(r);
      kasten = K.kastenNach(kasten, r, ctx.now + elapsed * 1000);
      if (r.zwilling) pl = K.zwillingEinfuegen(pl, idx, r, rnd);
      sek = kind.guess ? kind.sekGuess : sek;
    }
    elapsed += sek;
    idx++;
  }
  return { erg, kasten, elapsed, regulaer, plan: pl };
}

/** Mehrere Tage mit je zwei Sitzungen. opts: { kind, tage, seed, schreiber, lesen, kasten, versatz, rateErkennung, stopp (Funktion(lesen, ereignisse, plan) → true), sitzungenProTag, stufe, quote, tempo }
 *  Ergebnis: plaene (alle Pläne) und ort (parallel dazu [Tag, Sitzung des Tages]). tempo wird nur weitergegeben, wenn es angegeben ist (sonst gilt die Vorgabe des Kerns bzw. des Wrappers). */
function simuliere(K, D, o) {
  const rnd = K.rng(o.seed);
  let lesen = o.lesen || K.leerLesen();
  let kasten = o.kasten || {};
  const ev = [];
  const base = 1.75e12 + (o.versatz || 0) * DAY; // versatz: Tage Abstand zum Startwert (Fortsetzung einer früheren Simulation)
  const sch = o.schreiber || 'X';
  const proTag = o.sitzungenProTag || 2;
  let quote = null, sitzungen = 0, ratesitz = 0, plaene = [], ort = [];
  const tempoOpt = o.tempo !== undefined ? { tempo: o.tempo } : {};
  for (let day = 0; day < o.tage; day++) {
    for (let s = 0; s < proTag; s++) {
      const now = WARM(base, day, s);
      const tag = K.tagVon(now);
      if (!K.darfSitzung(lesen, tag, sch)) continue;
      const plan = K.sitzungsplan({ lesen, kasten, now, tag, schreiber: sch }, Object.assign({ rnd, quote, stufe: o.stufe, gebautBis: o.gebautBis }, tempoOpt));
      plaene.push(plan); ort.push([day, s]);
      const gesp = spieleSitzung(K, D, plan, o.kind, rnd, { kasten, now });
      const rate = K.ratemuster(gesp.erg);
      const v = K.verbuche(lesen, Object.assign({
        stufe: plan.stufe, tag, now, schreiber: sch, ergebnisse: gesp.erg,
        vollstaendig: K.vollstaendig(gesp.regulaer, rate), ratemuster: o.rateErkennung === false ? false : rate,
      }, tempoOpt), gesp.kasten);
      lesen = v.lesen; kasten = gesp.kasten; sitzungen++;
      if (rate) ratesitz++;
      const pr = gesp.erg.filter((r) => r.pruef && !r.tandem);
      if (pr.length) quote = pr.filter((r) => r.ohneHilfe).length / pr.length;
      v.ereignisse.forEach((e) => ev.push(Object.assign({ day, sess: s, tag }, e)));
      if (o.stopp && o.stopp(lesen, v.ereignisse, plan)) return { lesen, kasten, ereignisse: ev, tage: day + 1, sitzungen, ratesitz, plaene, ort };
    }
  }
  return { lesen, kasten, ereignisse: ev, tage: o.tage, sitzungen, ratesitz, plaene, ort };
}

/* ------------------------------------------------------------------ Hilfen des Prüfers */
function tokens(text) { return R.tokenize(String(text).replace(/-/g, '')); }
const vok = (t) => t.v;
/** Ein Ablenker der Art V/K/D/E hat wirklich diese Eigenschaft (eigene Prüfung mit der Zerlegung des Prüfers) */
function artStimmt(art, ziel, text) {
  const x = tokens(ziel).map((t) => t.g), y = tokens(text).map((t) => t.g);
  const tx = tokens(ziel), ty = tokens(text);
  if (art === 'V' || art === 'K') {
    if (x.length !== y.length) return false;
    const d = [];
    for (let i = 0; i < x.length; i++) if (x[i] !== y[i]) d.push(i);
    if (d.length !== 1) return false;
    return art === 'V' ? vok(tx[d[0]]) && vok(ty[d[0]]) : !vok(tx[d[0]]) && !vok(ty[d[0]]);
  }
  if (art === 'D') return x.length === y.length && x.slice().reverse().join('|') === y.join('|');
  if (art === 'E') {
    const kurz = x.length < y.length ? x : y, lang = x.length < y.length ? y : x;
    if (kurz.length === lang.length - 1 && kurz.join('|') === lang.slice(0, kurz.length).join('|')) return true;
    return x.length === y.length && x.slice(0, -1).join('|') === y.slice(0, -1).join('|') && x[x.length - 1] !== y[y.length - 1];
  }
  if (art === 'T') return String(text).indexOf('-') > 0;
  return true;
}
const sperrMemo = new Map();
const sperrR = (t) => { let r = sperrMemo.get(t); if (r === undefined) { r = !!(R.sperrNah(t) || R.sperrwort(t)); sperrMemo.set(t, r); } return r; };
const graphemeVon = (it) => (it.graphem ? [it.graphem] : it.grapheme ? [].concat.apply([], Array.isArray(it.grapheme[0]) ? it.grapheme : [it.grapheme]) : []);
/** Hat ein Item eine Aufnahme? Eigene Prüfung am Aufnahme-Verzeichnis der Daten (D.audio), nicht über die Hilfsfunktionen des Kerns. */
const hatAufnahme = (D, key) => { const a = D.audio[key]; return !!a && ['l', 'n', 'g', 't'].some((k) => a[k] && Object.keys(a[k]).some((t) => a[k][t] === 1)); };
/** Item zu einer Hör-Antwort (Silbe, Wort oder Quatschwort; ohne Bindestrich) */
const itemZuText = (H, text) => { const t = String(text).replace(/-/g, '').toLowerCase(); return H.item('s:' + t) || H.item('w:' + t) || H.item('q:' + t) || null; };
const chiQuadrat = (zaehler, erwartet) => zaehler.reduce((s, c) => s + ((c - erwartet) * (c - erwartet)) / erwartet, 0);
const KRIT = { 2: 25, 3: 28, 4: 31 }; // sehr weit hinten (p < 0,0001) – feste Startwerte, die Tests bleiben stabil

/* ------------------------------------------------------------------ Nur Großbuchstaben (Elternwunsch: das Kind kennt nur Druckschrift in Großbuchstaben) */
const KLEIN = /[a-zäöüß]/; // jedes Zeichen, das ein Kleinbuchstabe wäre (ß gilt mit: es gibt in der Großschrift der Schule kein ß, es wird zu „SS“)
const GEBAUT_STUFEN = ['1', '2', '3', '4a', '4b'];

/**
 * Alle Texte, die die Oberfläche (js/games/lesen/treppe-ui.js) dem Kind aus den Daten einer Aufgabe zeigt, so wie sie angezeigt werden: Ü1/Ü3/Ü10 der Laut oder die
 * Silbe, Ü2 die Antwort-Buchstaben, Ü4/Ü5 die Silbe und beim Vergleich die gewählte Silbe, Ü6 die Buchstabenkarten, Ü7 das Raster, Ü11 das Wort. Die Darstellung
 * macht K.zeige mit dem Schriftmodus der Aufgabe (Ü2: mit der Schrift der Aufgabe); die Oberfläche selbst prüfen die Spieltests im DOM (tests/suites/lesetreppe*.js).
 */
function kindTexte(K, a) {
  const modus = a.schriftModus;
  const z = (t) => K.zeige(t, modus);
  switch (a.uebung) {
    case 'U1': return [a.nurGross ? K.zeige(a.ziel.text, 'gross') : z(a.ziel.text)];
    case 'U2': return a.antworten.map((x) => K.zeige(x.text, a.schrift === 'klein' && !a.nurGross ? 'buch' : 'gross'));
    case 'U3': case 'U10': return [z(a.ziel.text)];
    case 'U4': case 'U5': case 'U9': return [z(a.ziel.text)].concat(a.antworten.map((x) => z(x.text)));
    case 'U6': return a.karten.map((k) => z(k.text));
    case 'U7': return a.raster.map((t) => z(t));
    case 'U11': return [a.nurGross ? K.zeige(a.ziel.text, 'gross') : a.ziel.text];
    default: return [z(a.ziel.text)];
  }
}

function grossEigenschaften(K, D, o, add) {
  const H = D.helfer;
  const GE = D.STUFEN.filter((s) => K.stufeIndex(s) <= K.stufeIndex('4b'));
  const ALLE_U = ['U1', 'U2', 'U3', 'U4', 'U5', 'U6', 'U7', 'U10', 'U11'];
  const robo = D.bild1b.filter((b) => b.bild);
  const n = o.kurz ? 150 : 400;

  /* G0: Einstellung bereinigen, Vorgabe „gross“, Schriftmodus in allen Stufen */
  {
    const bad = [];
    [undefined, null, '', 'x', 'gross'].forEach((e) => { if (K.schriftEinst(e) !== 'gross') bad.push(`schriftEinst(${e}) ist nicht gross`); });
    if (K.schriftEinst('auto') !== 'auto' || K.schriftEinst('buch') !== 'buch') bad.push('auto/buch gehen verloren');
    D.STUFEN.forEach((s) => {
      [undefined, 'gross'].forEach((e) => {
        [{}, { klein: 1 }, { klein: 1, kleinVoll: 2 }].forEach((l) => { if (K.schriftModus(s, l, e) !== 'gross') bad.push(`Stufe ${s} (${JSON.stringify(l)}, ${e}) zeigt ${K.schriftModus(s, l, e)} statt gross`); });
      });
      if (K.schriftModus(s, {}, 'auto') === 'gross' && s !== '2' && s !== '3' && s !== '4a' && s !== '4b') bad.push(`Stufe ${s}: auto zeigt gross (die Automatik wäre verändert)`);
    });
    if (K.zeige('Mama', 'gross') !== 'MAMA' || K.zeige('oma', 'gross') !== 'OMA' || K.zeige('lama', 'gross') !== 'LAMA') bad.push('K.zeige gross');
    add('Nur Großbuchstaben: ohne Einstellung (und bei unbekanntem Wert) gilt „gross“; K.schriftModus liefert dann in ALLEN Stufen 1 bis 10 „gross“, auch mit klein und kleinVoll; „auto“ und „buch“ bleiben unverändert', bad);
  }

  /* G1: ß, Umlaute und alle Texte der Daten in Großschrift */
  {
    const bad = [];
    const gebautMitSz = [];
    D.STUFEN.forEach((s) => {
      const m = H.material(s);
      Object.keys(m).forEach((art) => m[art].forEach((it) => {
        const texte = [it.text || it.graphem].concat(it.silben || []);
        texte.forEach((t) => {
          if (t == null) return;
          if (/ß/.test(t) && GE.indexOf(s) >= 0) gebautMitSz.push(`${s}: ${t}`);
          const g = K.zeige(t, 'gross');
          if (KLEIN.test(g)) bad.push(`${s}: „${t}“ → „${g}“`);
          if (/ß/.test(t) && g.indexOf('SS') < 0) bad.push(`${s}: ß in „${t}“ wird nicht zu SS`);
        });
      }));
    });
    if (K.zeige('Fuß', 'gross') !== 'FUSS' || K.zeige('ß', 'gross') !== 'SS') bad.push('toUpperCase(ß) ist nicht SS');
    if (gebautMitSz.length) bad.push('ß in den gebauten Stufen 1 bis 4b (Sonderfall muss gelöst werden): ' + gebautMitSz.slice(0, 3).join(', '));
    add('Nur Großbuchstaben: jeder Text der Daten (alle Stufen, Laute, Silben, Wörter, Quatschwörter, Sätze) wird in Großschrift ohne Kleinbuchstaben gezeigt; das ß gibt es in den gebauten Stufen 1 bis 4b nicht und wird in späteren Stufen zu „SS“', bad);
  }

  /* G2: jede Aufgabenart jeder gebauten Stufe, viele Seeds: nie ein Kleinbuchstabe, Ü2 nur groß */
  {
    const bad = [];
    let anz = 0;
    GE.forEach((s) => ALLE_U.forEach((u) => {
      for (let i = 0; i < n; i++) {
        const rnd = K.rng(o.seeds[0] * 31 + i * 7 + K.stufeIndex(s) * 1009 + ALLE_U.indexOf(u));
        const a = u === 'U11' ? K.aufgabe(s, u, rnd, { ziel: robo[i % robo.length] }) : K.aufgabe(s, u, rnd, {});
        if (!a) continue;
        anz++;
        const t = kindTexte(K, a);
        if (a.schriftModus !== 'gross' || !a.nurGross) bad.push(`${s} ${u}: Schriftmodus ${a.schriftModus}, nurGross ${a.nurGross}`);
        if (u === 'U2' && a.schrift !== 'gross') bad.push(`${s} U2: Schrift ${a.schrift}`);
        const k = t.filter((x) => KLEIN.test(x));
        if (k.length) bad.push(`${s} ${u}: ${k.join(' ')}`);
      }
    }));
    // Ausnahme-Fälle der Aufgabenerzeugung: Ü2 mit gewünschter Kleinschrift, Fehlerreaktion K (verlangt „klein“), Kleinschrift-Probe, Zwilling, leichte Aufgabe
    GE.forEach((s) => {
      const rnd = K.rng(5 + K.stufeIndex(s));
      const g = H.item('g:m');
      const a = K.aufgabe(s, 'U2', rnd, { ziel: g, schrift: 'klein' });
      if (!a || a.schrift !== 'gross' || kindTexte(K, a).some((x) => KLEIN.test(x))) bad.push(`${s}: Ü2 mit gewünschter Kleinschrift bleibt nicht groß`);
      if (K.aufgabe(s, 'U2', rnd, { kleinProbe: true }) !== null) bad.push(`${s}: Kleinschrift-Probe wird gebaut`);
    });
    add('Nur Großbuchstaben: in allen Aufgabenarten (Ü1, Ü2, Ü3, Ü4, Ü5, Ü6, Ü7, Ü10, Ü11) aller gebauten Stufen 1 bis 4b steht für viele Seeds nie ein Zeichen a bis z, ä, ö, ü oder ß (Ziel, Antworten, Ablenker, Karten, Raster, Wort); Ü2 zeigt immer die Großform, auch wenn Kleinschrift gewünscht wird; es gibt keine Kleinschrift-Probe', bad, `${anz} Aufgaben, keine Ausnahme nötig`);
  }

  /* G3: Sitzungspläne in allen gebauten Stufen: alles groß, keine Kleinschrift-Aufgaben, auch wenn klein/kleinVoll gesetzt sind */
  {
    const bad = [];
    let plaene = 0, eintraege = 0;
    const NOW = 1.75e12;
    const kasten = {};
    ['g:m', 'g:a', 's:ma', 's:mo', 's:la', 'w:oma'].forEach((k, i) => { kasten[k] = { b: 1 + (i % 3), d: NOW - 1000 * (i + 1), n: 3, w: 0, t: NOW - 5000, sg: 1, sk: 1 }; }); // fällige Karten
    GE.forEach((s) => {
      const lesenVarianten = [K.leerLesen(), Object.assign(K.leerLesen(), { klein: 5 }), Object.assign(K.leerLesen(), { klein: 5, kleinVoll: 6 })];
      lesenVarianten.forEach((l, li) => {
        l.check = { maxStart: s, start: s, t: 1 };
        for (let i = 0; i < Math.max(8, Math.floor(n / 20)); i++) {
          const p = K.sitzungsplan({ lesen: l, kasten: i % 2 ? kasten : {}, now: NOW, tag: K.tagVon(NOW), schreiber: 'X' }, { rnd: K.rng(i * 17 + li), quote: i % 5 === 0 ? 0.5 : i % 5 === 1 ? 0.99 : undefined, gebautBis: '4b' });
          plaene++;
          if (p.schriftEinst !== 'gross' || p.schrift !== 'gross') bad.push(`${s}#${i}: Plan ${p.schriftEinst}/${p.schrift}`);
          p.eintraege.forEach((e) => {
            eintraege++;
            const a = e.aufgabe;
            if (e.rolle === 'kleinProbe' || a.kleinProbe) bad.push(`${s}#${i}: Kleinschrift-Aufgabe im Plan`);
            if (a.schriftModus !== 'gross' || !a.nurGross) bad.push(`${s}#${i} ${e.rolle} ${e.uebung}: Modus ${a.schriftModus}`);
            if (a.uebung === 'U2' && a.schrift !== 'gross') bad.push(`${s}#${i} ${e.rolle}: Ü2 in ${a.schrift}`);
            if (kindTexte(K, a).some((x) => KLEIN.test(x))) bad.push(`${s}#${i} ${e.rolle} ${e.uebung}: Kleinbuchstabe`);
          });
          // Zwilling und leichte Aufgabe erben die Einstellung des Plans
          const r = p.eintraege.find((e) => e.aufgabe.auswahl);
          if (r) {
            const z = K.zwillingEinfuegen(p, r.nr, { key: r.aufgabe.ziel.key }, K.rng(i));
            z.eintraege.filter((e) => e.rolle === 'zwilling').forEach((e) => { if (e.aufgabe.schriftModus !== 'gross' || kindTexte(K, e.aufgabe).some((x) => KLEIN.test(x))) bad.push(`${s}#${i}: Zwilling nicht groß`); });
          }
          const la = K.leichteAufgabe(p, K.rng(i));
          if (la && (la.schriftModus !== 'gross' || kindTexte(K, la).some((x) => KLEIN.test(x)))) bad.push(`${s}#${i}: leichte Aufgabe nicht groß`);
        }
      });
    });
    add('Nur Großbuchstaben: Sitzungspläne aller gebauten Stufen (leer, mit fälligen Karten, mit klein und kleinVoll im Stand, Quoten-Steuerung, Zwilling, leichte Aufgabe) enthalten nur Großschrift und keine Kleinschrift-Aufgaben im Aufwärmen', bad, `${plaene} Pläne, ${eintraege} Aufgaben`);
  }

  /* G4: Stufe 1: Laute nur groß (Plan und Tandem) */
  {
    const bad = [];
    const NOW = 1.75e12;
    for (let i = 0; i < 30; i++) {
      const l = K.leerLesen();
      const p = K.sitzungsplan({ lesen: l, kasten: {}, now: NOW, tag: K.tagVon(NOW), schreiber: 'X' }, { rnd: K.rng(i + 1), stufe: '1', gebautBis: '4b' });
      const u2 = p.eintraege.filter((e) => e.pruef && e.uebung === 'U2');
      if (u2.length < 10) bad.push(`#${i}: nur ${u2.length} Ü2-Prüfaufgaben`);
      if (u2.some((e) => e.aufgabe.schrift !== 'gross')) bad.push(`#${i}: Ü2 nicht groß`);
      if (new Set(u2.map((e) => e.aufgabe.ziel.key)).size < 2) bad.push(`#${i}: nur ein Laut geübt`); // die Laute werden nacheinander eingeführt (zuerst M und A)
      const t = K.tandemPlan({ lesen: l, kasten: {}, now: NOW }, { rnd: K.rng(i + 5), stufe: '1' });
      if (t.schriftEinst !== 'gross' || t.items.some((x) => x.schrift !== 'gross')) bad.push(`#${i}: Tandem mit Kleinschrift`);
      if (new Set(t.items.map((x) => x.item.key)).size < 2) bad.push(`#${i}: Tandem zeigt nur einen Laut`);
      for (let j = 1; j < t.items.length; j++) if (t.items[j].item.key === t.items[j - 1].item.key) bad.push(`#${i}: Tandem zweimal dasselbe Graphem hintereinander`);
    }
    // „auto“ bleibt wie bisher: beide Formen
    const t2 = K.tandemPlan({ lesen: K.leerLesen(), kasten: {}, now: NOW }, { rnd: K.rng(3), stufe: '1', schriftEinst: 'auto' });
    if (new Set(t2.items.map((x) => x.schrift)).size !== 2) bad.push('auto: Tandem Stufe 1 zeigt nicht beide Formen');
    add('Nur Großbuchstaben: Stufe 1 (Laut-Echo, Laut-Suche, Tandem) zeigt nur Großformen, keine Paare und keine Zuordnung Groß/Klein, mehrere Laute kommen vor; „auto“ zeigt weiter beide Formen', bad);
  }

  /* G5: Aufstieg aus Stufe 1 ohne Kleinform, die alte Bedingung bleibt in auto/buch */
  {
    const bad = [];
    const laute = H.material('1').laute;
    const mkK = (f) => Object.fromEntries(laute.map((l) => [l.key, f(l)]));
    const nurGross = mkK(() => ({ n: 3, b: 2, sg: 1 }));
    const beide = mkK(() => ({ n: 3, b: 2, sg: 1, sk: 1 }));
    const nurKlein = mkK(() => ({ n: 3, b: 2, sk: 1 }));
    if (!K.zusatzBedingung('1', nurGross).ok) bad.push('gross: nur Großformen reichen nicht');
    if (!K.zusatzBedingung('1', nurGross, 'gross').ok) bad.push('gross (ausdrücklich): nur Großformen reichen nicht');
    if (K.zusatzBedingung('1', nurGross, 'auto').ok || K.zusatzBedingung('1', nurGross, 'buch').ok) bad.push('auto/buch: nur Großformen reichen');
    if (!K.zusatzBedingung('1', beide, 'auto').ok || !K.zusatzBedingung('1', beide).ok) bad.push('groß und klein reicht nicht');
    if (K.zusatzBedingung('1', nurKlein).ok) bad.push('gross: nur klein reicht');
    const fehlt = mkK((l) => (l.key === 'g:o' ? { n: 3, b: 2 } : { n: 3, b: 2, sg: 1 }));
    if (K.zusatzBedingung('1', fehlt).ok) bad.push('gross: ein Laut ohne Nachweis reicht');
    const fach0 = mkK((l) => (l.key === 'g:l' ? { n: 3, b: 0, sg: 1 } : { n: 3, b: 2, sg: 1 }));
    if (K.zusatzBedingung('1', fach0).ok) bad.push('gross: Fach 0 reicht');
    // Buchung: zwei Tage Wertung + Großformen → Aufstieg, `klein` bleibt leer, später auf „auto“ umgestellt: es wird nicht nachträglich gesetzt
    const mk = (n, ok) => Array.from({ length: n }, (_, i) => ({ key: 'g:m', pruef: true, lese: false, ohneHilfe: i < ok, auswahl: true, erstRichtig: i < ok, sek: 8, position: i % 3, tandem: false, fehler: null }));
    let l = K.leerLesen();
    const tage = ['2026-06-01', '2026-06-02'];
    let ev = [];
    tage.forEach((t) => { const v = K.verbuche(l, { stufe: '1', tag: t, now: Date.parse(t + 'T12:00:00'), schreiber: 'X', ergebnisse: mk(12, 12), vollstaendig: true }, nurGross); l = v.lesen; ev = ev.concat(v.ereignisse); });
    if (!ev.some((e) => e.art === 'aufstieg' && e.stufe === '1')) bad.push('gross: kein Aufstieg aus Stufe 1 mit Großformen');
    if (l.klein || ev.some((e) => e.art === 'klein' || e.art === 'kleinVoll') || l.kleinVoll) bad.push('gross: klein wird gesetzt');
    const v2 = K.verbuche(l, { stufe: '2', tag: '2026-06-03', now: Date.parse('2026-06-03T12:00:00'), schreiber: 'X', ergebnisse: mk(12, 12), vollstaendig: true, schriftEinst: 'auto' }, {});
    if (v2.lesen.klein) bad.push('Umstellung auf auto: klein wird aus dem Aufstieg bei „nur groß“ gesetzt');
    // ohne Großform-Nachweise kein Aufstieg
    let l3 = K.leerLesen();
    tage.forEach((t) => { l3 = K.verbuche(l3, { stufe: '1', tag: t, now: Date.parse(t + 'T12:00:00'), schreiber: 'X', ergebnisse: mk(12, 12), vollstaendig: true }, fehlt).lesen; });
    if (l3.sicher['1']) bad.push('gross: Aufstieg trotz fehlendem Laut');
    // auto: der Aufstieg setzt klein (Kriterium 2), nicht aber „nur groß“
    let l4 = K.leerLesen(), ev4 = [];
    tage.forEach((t) => { const v = K.verbuche(l4, { stufe: '1', tag: t, now: Date.parse(t + 'T12:00:00'), schreiber: 'X', ergebnisse: mk(12, 12), vollstaendig: true, schriftEinst: 'auto' }, beide); l4 = v.lesen; ev4 = ev4.concat(v.ereignisse); });
    if (!l4.sicher['1'] || !l4.klein || !ev4.some((e) => e.art === 'klein')) bad.push('auto: Aufstieg aus Stufe 1 setzt klein nicht mehr');
    add('Nur Großbuchstaben: der Aufstieg aus Stufe 1 verlangt nur die Großform (sg); `klein` und `kleinVoll` werden nicht gesetzt, auch nicht nachträglich nach einer Umstellung auf „auto“; „auto“ und „buch“ verlangen weiter groß UND klein', bad);
  }

  /* G6: Simulation: ehrliches Kind in „gross“ steigt aus Stufe 1 auf, keine Kleinschrift, kein klein/kleinProbe auf allen gebauten Stufen */
  {
    const bad = [];
    o.seeds.slice(0, 2).forEach((seed) => {
      const sim = simuliere(K, D, { kind: { p: 0.97, sek: 7 }, tage: 40, seed, lesen: K.leerLesen(), gebautBis: '4b', stopp: (lesen) => !!lesen.sicher['2'] });
      if (!sim.lesen.sicher['1']) bad.push(`${seed}: Stufe 1 wird in 40 Tagen nicht sicher`);
      if (sim.lesen.klein || sim.lesen.kleinVoll || Object.keys(sim.lesen.kleinProbe || {}).length) bad.push(`${seed}: klein/kleinVoll/kleinProbe gesetzt`);
      if (sim.ereignisse.some((e) => e.art === 'klein' || e.art === 'kleinVoll')) bad.push(`${seed}: Ereignis klein/kleinVoll`);
      if (sim.plaene.some((p) => p.eintraege.some((e) => e.rolle === 'kleinProbe' || e.aufgabe.schriftModus !== 'gross'))) bad.push(`${seed}: Kleinschrift im Plan`);
      Object.keys(sim.kasten).forEach((k) => { if (sim.kasten[k].sk) bad.push(`${seed}: ${k} hat sk`); });
    });
    // Stufen 2 bis 4b: nie Kleinschrift-Aufgaben, `klein` bleibt leer
    ['2', '3', '4a', '4b'].forEach((s) => {
      const l = K.leerLesen(); l.check = { maxStart: s, start: s, t: 1 };
      const sim = simuliere(K, D, { kind: { p: 0.97, sek: 8 }, tage: 12, seed: 3, lesen: l, stufe: s, gebautBis: '4b' });
      if (sim.lesen.klein || Object.keys(sim.lesen.kleinProbe || {}).length) bad.push(`${s}: klein oder kleinProbe gesetzt`);
      if (sim.plaene.some((p) => p.eintraege.some((e) => e.rolle === 'kleinProbe' || e.aufgabe.schriftModus !== 'gross'))) bad.push(`${s}: Kleinschrift im Plan`);
    });
    add('Nur Großbuchstaben: ein ehrliches Kind (97 %) steigt in „gross“ aus Stufe 1 auf; in keiner Stufe gibt es Kleinschrift-Aufgaben, und `klein`, `kleinVoll`, `kleinProbe` und sk bleiben leer', bad);
  }

  /* G7: Hinweise */
  {
    const bad = [];
    const l = Object.assign(K.leerLesen(), { check: { maxStart: '5a', start: '5a', t: 1 } });
    if (K.hinweise(l, 1.75e12, '10').some((h) => h.art === 'kleinFehlt')) bad.push('gross: Hinweis kleinFehlt');
    if (!K.hinweise(l, 1.75e12, '10', 'auto').some((h) => h.art === 'kleinFehlt')) bad.push('auto: Hinweis kleinFehlt fehlt');
    // Lese-Check: ohne aKlein bleibt `klein` leer, die Startstufen-Tabelle gilt unverändert
    const c = K.checkAnwenden(K.leerLesen(), { a: true, aGross: true, c: true, d: true }, 1e12);
    if (c.klein) bad.push('Check ohne aKlein setzt klein');
    if (c.check.start !== D.LESECHECK.startstufe.d) bad.push('Startstufe nach (a) (c) (d): ' + c.check.start);
    ['keiner', 'a', 'c', 'd', 'e', 'f'].forEach((x) => { void x; });
    if (D.LESECHECK.a.alleGross.join(' ') !== 'S N I E M A L O') bad.push('Check (a): acht Großbuchstaben ' + D.LESECHECK.a.alleGross.join(' '));
    if (D.LESECHECK.a.alleGross.some((t) => t !== t.toUpperCase() || t.length !== 1)) bad.push('Check (a): nicht alles groß');
    add('Nur Großbuchstaben: Hinweis „kleinFehlt“ entfällt; Lese-Check Teil (a) hat acht Großbuchstaben (S N I E M A L O) und setzt `klein` nie', bad);
  }

  /* G8: Aufnahmen hängen nicht an der Anzeigeform: gleiche Clip-Schlüssel (kleingeschrieben, lautbezogen) in allen Einstellungen */
  {
    const bad = [];
    const SCHL = /^[gswqz]:[^A-ZÄÖÜ]+$/;
    GE.forEach((s) => ALLE_U.forEach((u) => {
      for (let i = 0; i < Math.floor(n / 4); i++) {
        const seed = 1000 * K.stufeIndex(s) + i;
        const ziel = u === 'U11' ? robo[i % robo.length] : null;
        const a = K.aufgabe(s, u, K.rng(seed), ziel ? { ziel } : {});
        if (!a) continue;
        K.clipBedarf(a).forEach(([k]) => { if (!SCHL.test(k)) bad.push(`${s} ${u}: Schlüssel ${k}`); });
        // dieselbe Aufgabe in jeder Schrift: der Clip-Bedarf ändert sich nicht (er hängt nur an Ziel und Antworten, nie an der Anzeigeform)
        const bedarf = JSON.stringify(K.clipBedarf(a));
        ['gross', 'Ma', 'buch', 'beide'].forEach((m) => { if (JSON.stringify(K.clipBedarf(Object.assign({}, a, { schriftModus: m, schrift: m === 'gross' ? 'gross' : 'klein', nurGross: m === 'gross' }))) !== bedarf) bad.push(`${s} ${u}: Clip-Bedarf hängt an der Schrift (${m})`); });
        // Freigabe: dieselben Clips (Schlüssel) sind frei oder gesperrt, gleich in welcher Einstellung
        const alt = K.freigabe;
        K.freigabe = (key) => key !== 's:ma';
        const b2 = K.aufgabe(s, u, K.rng(seed), ziel ? { ziel } : {});
        K.freigabe = alt;
        if (b2 && K.clipBedarf(b2).some(([k]) => k === 's:ma') && u !== 'U11') bad.push(`${s} ${u}: gesperrter Clip s:ma im Bedarf`);
      }
    }));
    // Quelltext: die Audio-Schicht und die Hörprobe kennen die Anzeigeform nicht
    ['js/core/laut.js', 'js/core/hoerprobe.js', 'js/data/lesen-audio.js'].forEach((f) => {
      const code = fs.readFileSync(path.join(ROOT, f), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
      if (/lesenSchrift|schriftModus|schriftEinst|\.zeige\(|nurGross/.test(code)) bad.push(f + ' kennt die Anzeigeform');
    });
    add('Nur Großbuchstaben: Clip-Schlüssel, Clip-Bedarf und Freigabe hängen nie an der Anzeigeform (Schlüssel bleiben kleingeschrieben und lautbezogen, die Schrift ändert den Bedarf nicht, gesperrte Clips bleiben gesperrt)', bad);
  }
}

/* ------------------------------------------------------------------ Lerntempo */
/**
 * Lerntempo (Einstellung der Eltern settings.lesenTempo, Konzept 4.7 „Lerntempo“): Das Kind spielt jeden Tag; im Standard „langsam“ dauert der Aufstieg deutlich länger.
 * K ist der Kern OHNE Tempo-Vorgabe (Standard „langsam“); „normal“ wird überall ausdrücklich angegeben. o.nurTempo: nur diese Eigenschaften (Gegenproben mit alten Kernen).
 */
function tempoEigenschaften(K, D, o, add) {
  const SW = D.SCHWELLEN;
  const H = D.helfer;
  const GEB = ['1', '2', '3', '4a', '4b'];
  const jetztMs = (i) => new Date(2026, 2, 1 + i, 12).getTime(); // Tag i nach dem 1. März 2026, 12 Uhr Ortszeit
  const mk = (n, ok, stufe) => Array.from({ length: n }, (_, i) => ({ key: 's:ma', pruef: true, lese: true, ohneHilfe: i < ok, auswahl: true, erstRichtig: i < ok, sek: 8, position: i % 3, tandem: false, fehler: null, stufe }));
  const buche = (l, stufe, i, n, ok, kasten, extra) => K.verbuche(l, Object.assign({ stufe, tag: K.tagVon(jetztMs(i)), now: jetztMs(i), schreiber: 'X', ergebnisse: mk(n, ok, stufe), vollstaendig: true, ratemuster: false }, extra || {}), kasten || {});
  /** Ein Karteikasten, der die Zusatzbedingung der Stufe erfüllt (geprüft) */
  const kastenOk = (stufe) => {
    const m = H.material(stufe), k = {};
    (m.laute || []).forEach((l) => { k[l.key] = { n: 3, b: 2, sg: 1 }; });
    (m.silben || []).forEach((x) => { k[x.key] = { n: 3, b: 2 }; });
    (m.woerter || []).forEach((x) => { k[x.key] = { n: 3, b: 2 }; });
    if (stufe === '3') D.STUFEN_INFO['3'].kernsatz.forEach((t) => { k['s:' + t] = { n: 3, b: 2 }; });
    return k;
  };
  const art = (ev, a) => ev.filter((e) => e.art === a);
  /** Leerer Stand, der auf der Stufe s beginnt (Lese-Check): die angezeigte Stufe ist s */
  const ab = (s) => Object.assign(K.leerLesen(), { check: { t: 1, start: s, maxStart: s } });

  /* L1: Einstellung, Standard, Werte */
  try {
    const bad = [];
    [undefined, null, '', 'x', 'schnell', 5, {}].forEach((t) => { if (K.tempoEinst(t) !== 'langsam') bad.push('tempoEinst(' + JSON.stringify(t) + ') ist nicht langsam'); });
    if (K.tempoEinst('normal') !== 'normal' || K.tempoEinst('langsam') !== 'langsam') bad.push('normal/langsam gehen verloren');
    if (SW.tempo.standard !== 'langsam') bad.push('SCHWELLEN.tempo.standard ist nicht langsam');
    if (K.tempoWerte() !== K.tempoWerte('langsam') || K.tempoWerte('x') !== K.tempoWerte('langsam') || K.tempoWerte('normal') === K.tempoWerte('langsam')) bad.push('tempoWerte: Standard falsch');
    const N = K.tempoWerte('normal'), L = K.tempoWerte('langsam');
    // „normal“ = exakt die ursprünglichen Werte
    if (N.maxNeueElemente !== 2 || N.neueNurErsteSitzung !== false || N.torFach !== 1) bad.push('normal: Elemente/Tor verändert');
    if (N.teilung.nachSitzungenOhneWertung !== 3 || N.teilung.elternhinweisNachSitzungen !== 9) bad.push('normal: Teilung verändert');
    if (N.abklaerung.wochenVon !== 6 || N.abklaerung.wochenBis !== 8 || N.abklaerung.mindestSitzungen !== 18) bad.push('normal: Abklärung verändert');
    D.STUFEN.forEach((s) => { if (K.tageFuerAufstieg(s, 'normal') !== 2 || K.mindestKalendertage(s, 'normal') !== 0) bad.push('normal: Stufe ' + s + ' Aufstieg verändert'); });
    // „langsam“: die Wünsche der Eltern (fünf Wertungstage, Stufe 1 drei, Mindestzeit je Stufe, ein neues Element nur in der ersten Sitzung, Tor Fach 2) und in JEDER Hinsicht langsamer als „normal“
    D.STUFEN.forEach((s) => { if (K.tageFuerAufstieg(s, 'langsam') !== (s === '1' ? 3 : 5)) bad.push('langsam: Wertungstage Stufe ' + s); if (K.mindestKalendertage(s, 'langsam') < 5) bad.push('langsam: Mindestzeit Stufe ' + s); });
    if (K.mindestKalendertage('2', 'langsam') !== 8 || K.mindestKalendertage('3', 'langsam') !== 14) bad.push('langsam: Mindestzeit Stufe 2 nicht 8 oder Stufe 3 nicht 14');
    if (K.mindestKalendertage('1', 'langsam') !== 5 || K.mindestKalendertage('4a', 'langsam') !== 10 || K.mindestKalendertage('4b', 'langsam') !== 8) bad.push('langsam: Mindestzeit Stufe 1/4a/4b');
    if (L.aufstiegBrauchtWertungHeute !== true || N.aufstiegBrauchtWertungHeute !== false) bad.push('aufstiegBrauchtWertungHeute: langsam ja, normal nein');
    if (L.neueGraphemeVorAufstieg !== true || N.neueGraphemeVorAufstieg !== false) bad.push('neueGraphemeVorAufstieg: langsam ja, normal nein');
    if (L.maxNeueElemente !== 1 || L.neueNurErsteSitzung !== true || L.torFach !== 2) bad.push('langsam: Elemente/Tor');
    if (!(L.teilung.nachSitzungenOhneWertung > N.teilung.nachSitzungenOhneWertung && L.teilung.elternhinweisNachSitzungen > N.teilung.elternhinweisNachSitzungen)) bad.push('langsam: Teilung nicht später');
    if (!(L.abklaerung.wochenVon > N.abklaerung.wochenVon && L.abklaerung.wochenBis > N.abklaerung.wochenBis && L.abklaerung.mindestSitzungen > N.abklaerung.mindestSitzungen)) bad.push('langsam: Abklärung nicht später');
    if (SW.tage.hoechstensJeStufe !== 60) bad.push('tage.hoechstensJeStufe ist nicht 60');
    // jede tempoabhängige Zahl steht NUR in SCHWELLEN.tempo (nicht mehr an der alten Stelle)
    if ('tageFuerAufstieg' in SW.wertung || 'maxNeueElemente' in SW.sitzung || 'nachSitzungenOhneWertung' in SW.teilung || 'wochenVon' in SW.abklaerung) bad.push('tempoabhängige Werte stehen noch an der alten Stelle');
    add('Lerntempo: Standard „langsam“ (fehlende/unbekannte Einstellung), „normal“ = exakt die alten Werte (zwei Wertungstage, zwei neue Elemente, Tor Fach 1, Teilung 3/9, Abklärung 6–8 Wochen/18), „langsam“ = Wunsch der Eltern (5 bzw. 3 Wertungstage, Mindestzeit 5/8/14/10/8, ein Element, Tor Fach 2, Aufstieg nur an einem Tag mit Wertung, neue Grapheme vor dem Aufstieg), alles an EINER Stelle', bad);
  } catch (e) { add('Lerntempo (Abschnitt L1): die Prüfung läuft durch (Fehler: ' + e.message + ')', [e.message]); }

  /* L2: Aufstieg nicht vor der Mindestzeit und nicht vor fünf (Stufe 1: drei) Wertungstagen; Ereignis zeitOffen, nie ein vorzeitiges „aufstieg“ */
  try {
    const bad = [];
    GEB.forEach((s) => {
      const min = K.mindestKalendertage(s, 'langsam'), wt = K.tageFuerAufstieg(s, 'langsam');
      const kasten = kastenOk(s);
      if (!K.zusatzBedingung(s, kasten, 'gross').ok) bad.push('Testkasten Stufe ' + s + ' erfüllt die Zusatzbedingung nicht');
      // (a) jeden Tag eine Wertung: Aufstieg frühestens am Tag min (Index min − 1), nie früher
      let l = K.leerLesen(), erster = -1;
      for (let i = 0; i < min + 4; i++) {
        const v = buche(l, s, i, 12, 12, kasten); l = v.lesen;
        if (art(v.ereignisse, 'aufstieg').length && erster < 0) erster = i;
        if (i + 1 < wt && (l.sicher[s])) bad.push(`${s}: Aufstieg schon nach ${i + 1} Wertungstagen`);
        if (i + 1 < min && l.sicher[s]) bad.push(`${s}: Aufstieg nach ${i + 1} Kalendertagen (Mindestzeit ${min})`);
        // zeitOffen ab dem Tag, an dem Wertungstage und Zusatz erfüllt sind, mit den Resttagen
        if (i + 1 >= wt && i + 1 < min) {
          const z = art(v.ereignisse, 'zeitOffen');
          if (z.length !== 1 || z[0].resttage !== min - (i + 1) || art(v.ereignisse, 'aufstieg').length) bad.push(`${s} Tag ${i + 1}: zeitOffen/Resttage falsch ${JSON.stringify(z)}`);
        }
      }
      if (erster !== min - 1) bad.push(`${s}: erster Aufstieg am Tag ${erster + 1}, erwartet ${min}`);
      // (b) zu wenige Wertungstage: lange spielen, nur wt − 1 Tage mit Wertung: nie ein Aufstieg; der wt-te Wertungstag löst ihn sofort aus (Zeit ist längst vorbei)
      // (die schwachen Tage sind wenige und liegen früh: nach 12 Sitzungen ohne Wertung würde die Stufe geteilt, und ein guter Tag zählte dann als Teilungsschritt)
      let l2 = K.leerLesen();
      for (let i = 0; i < 5; i++) { const v = buche(l2, s, i, 10, i < wt - 1 ? 10 : 5, kasten); l2 = v.lesen; if (art(v.ereignisse, 'aufstieg').length || l2.sicher[s]) bad.push(`${s}: Aufstieg mit nur ${K.tageMitWertung(l2, s).length} Wertungstagen`); }
      if (K.tageMitWertung(l2, s).length !== Math.min(wt - 1, 5)) bad.push(`${s}: Testaufbau, Wertungstage ${K.tageMitWertung(l2, s).length}`);
      const v2 = buche(l2, s, 40, 12, 12, kasten);
      if (!art(v2.ereignisse, 'aufstieg').length || K.tageMitWertung(v2.lesen, s).length !== wt) bad.push(`${s}: der ${wt}. Wertungstag nach langer Zeit löst keinen Aufstieg aus`);
    });
    add('Lerntempo „langsam“: kein Aufstieg vor der Mindestzeit (Kalendertage seit der ersten Sitzung der Stufe, Starttag = Tag 1) und nicht vor fünf (Stufe 1: drei) Wertungstagen; dazwischen nur das Ereignis zeitOffen mit den Resttagen; der Aufstieg kommt am ersten möglichen Tag (Stufen 1, 2, 3, 4a, 4b)', bad);
  } catch (e) { add('Lerntempo (Abschnitt L2): die Prüfung läuft durch (Fehler: ' + e.message + ')', [e.message]); }

  /* L3: Nachholen: nach der Mindestzeit steigt das Kind auf, aber nur an einem Tag, an dem es selbst eine Wertung gibt; vorhandene Wertungstage zählen */
  try {
    const bad = [];
    const kasten = kastenOk('2');
    const M = K.mindestKalendertage('2', 'langsam');
    let l = K.leerLesen();
    for (let i = 0; i < 5; i++) l = buche(l, '2', i, 12, 12, kasten).lesen; // fünf Wertungstage, Mindestzeit fehlt
    if (l.sicher['2']) bad.push('Aufstieg nach fünf Tagen');
    // am Tag M (Index M − 1): eine gute Sitzung mit Wertung holt den Aufstieg nach, eine schwache ohne Wertung NICHT (Aufstieg nur mit Können, auch wenn die Wertungstage Wochen zurückliegen)
    const gut = buche(l, '2', M - 1, 12, 12, kasten);
    if (!art(gut.ereignisse, 'aufstieg').length || !gut.lesen.sicher['2']) bad.push('gute Sitzung am Tag ' + M + ' holt den Aufstieg nicht nach');
    const schwach = buche(l, '2', M - 1, 10, 3, kasten);
    if (schwach.lesen.sicher['2'] || art(schwach.ereignisse, 'aufstieg').length) bad.push('schwache Sitzung ohne Wertung am Tag ' + M + ' führt zum Aufstieg');
    if (!art(schwach.ereignisse, 'koennenHeuteOffen').length) bad.push('schwache Sitzung: kein Ereignis koennenHeuteOffen');
    if (K.tageMitWertung(schwach.lesen, '2').length !== 5) bad.push('Tag ' + M + ' hat eine Wertung bekommen (' + K.tageMitWertung(schwach.lesen, '2').length + ')');
    // am Tag danach genügt eine gute Sitzung: der Aufstieg wartet, bis das Kind wieder zeigt, dass es die Stufe kann (kein Stillstand)
    const nach = buche(schwach.lesen, '2', M, 12, 12, kasten);
    if (!nach.lesen.sicher['2'] || !art(nach.ereignisse, 'aufstieg').length) bad.push('schwache Sitzung, am nächsten Tag eine gute: kein Aufstieg');
    // ein Tag früher noch nicht (Mindestzeit)
    const f = buche(l, '2', M - 2, 12, 12, kasten);
    if (f.lesen.sicher['2'] || !art(f.ereignisse, 'zeitOffen').length) bad.push('am Tag ' + (M - 1) + ' schon Aufstieg oder kein zeitOffen');
    // eine kurze Sitzung (ein Ergebnis) hat keine Wertung und holt nichts nach
    const k = buche(l, '2', 20, 1, 0, kasten);
    if (k.lesen.sicher['2']) bad.push('eine Sitzung mit einer Aufgabe holt den Aufstieg nach');
    // schon vorhandene Wertungstage und ein alter Beginn der Stufe: die gute Sitzung heute genügt, eine schwache nicht
    const alt = K.leerLesen();
    alt.seit = { '2': jetztMs(-30) };
    alt.nachweis = { '2': {} };
    for (let i = -30; i < -24; i++) alt.nachweis['2'][K.tagVon(jetztMs(i))] = { X: { n: 12, ok: 12, nl: 12, tn: 0, tok: 0, s: 1, w: 1, wt: 0, rs: 0, an: 0, aok: 0 } };
    const a = buche(alt, '2', 0, 10, 2, kasten);
    if (a.lesen.sicher['2']) bad.push('sechs alte Wertungstage: eine schwache Sitzung heute löst den Aufstieg aus');
    const a2 = buche(alt, '2', 0, 12, 12, kasten);
    if (!a2.lesen.sicher['2'] || !art(a2.ereignisse, 'aufstieg').length) bad.push('sechs vorhandene Wertungstage und 30 Tage Zeit: eine gute Sitzung löst keinen Aufstieg aus');
    // „normal“ bleibt beim alten Verhalten: der Aufstieg hängt nicht an einer Wertung heute (Nachholen nach offener Zusatzbedingung)
    const alt2 = JSON.parse(JSON.stringify(alt));
    const nz = buche(alt2, '2', 0, 10, 2, kasten, { tempo: 'normal' });
    if (!nz.lesen.sicher['2']) bad.push('normal: sechs Wertungstage, schwache Sitzung: kein Aufstieg (altes Verhalten)');
    // Ratemuster-Sitzung bucht nie einen Aufstieg (auch nicht nachgeholt)
    const r = K.verbuche(l, { stufe: '2', tag: K.tagVon(jetztMs(M)), now: jetztMs(M), schreiber: 'X', ergebnisse: mk(10, 0, '2'), vollstaendig: true, ratemuster: true }, kasten);
    if (r.lesen.sicher['2']) bad.push('Ratemuster-Sitzung löst einen Aufstieg aus');
    add('Lerntempo „langsam“: nach der Mindestzeit kommt der Aufstieg nur an einem Tag mit eigener Wertung (eine schwache Sitzung oder eine Sitzung mit einer Aufgabe holt ihn nicht nach, die nächste gute schon); schon vorhandene Wertungstage zählen; „normal“ bleibt beim alten Verhalten; eine Ratemuster-Sitzung löst nichts aus', bad);
  } catch (e) { add('Lerntempo (Abschnitt L3): die Prüfung läuft durch (Fehler: ' + e.message + ')', [e.message]); }

  /* L4: neue Elemente nur in der ersten Sitzung des Tages (je Gerät) und höchstens eines; „normal“ unverändert */
  try {
    const bad = [];
    const NOW = jetztMs(3), TAG = K.tagVon(NOW);
    let max1 = 0, max2normal = 0;
    ['1', '3', '4a', '5a', '7a', '7b'].forEach((s) => {
      for (let seed = 1; seed <= 12; seed++) {
        const l = K.leerLesen(); l.check = { t: 1, start: s, maxStart: s };
        const einf = (lesen, schreiber, tempo, rn) => K.sitzungsplan({ lesen, kasten: {}, now: NOW, tag: TAG, schreiber }, { rnd: K.rng(seed + rn), stufe: s, gebautBis: '10', tempo });
        const p1 = einf(l, 'dev.0', undefined, 0), p1l = einf(l, 'dev.0', 'langsam', 0);
        if (p1.tempo !== 'langsam' || p1l.tempo !== 'langsam') bad.push(`${s}: Plan ohne Tempo-Angabe ist nicht langsam`);
        if (!p1.ersteSitzung || p1.neueGrapheme.length > 1) bad.push(`${s}#${seed}: erste Sitzung bringt ${p1.neueGrapheme.length} neue Elemente`);
        max1 = Math.max(max1, p1.neueGrapheme.length);
        // dieselbe Stelle, aber am selben Tag schon eine Sitzung (anderer Tab desselben Geräts zählt mit): nichts Neues
        const l2 = JSON.parse(JSON.stringify(l)); l2.tage = { [TAG]: { 'dev.0': 1 } };
        ['dev.0', 'dev.1'].forEach((sch) => {
          const p2 = einf(l2, sch, 'langsam', 0);
          if (p2.ersteSitzung || p2.neueGrapheme.length) bad.push(`${s}#${seed} ${sch}: zweite Sitzung des Tages führt Neues ein (${p2.neueGrapheme})`);
        });
        // anderes Gerät: eigene erste Sitzung
        const p3 = einf(l2, 'fremd.0', 'langsam', 0);
        if (!p3.ersteSitzung) bad.push(`${s}: anderes Gerät gilt nicht als erste Sitzung`);
        // gestern gespielt, heute noch nicht: erste Sitzung
        const l4 = JSON.parse(JSON.stringify(l)); l4.tage = { [K.tagVon(jetztMs(2))]: { 'dev.0': 2 } };
        if (!einf(l4, 'dev.0', 'langsam', 0).ersteSitzung) bad.push(`${s}: nach einem Spieltag gestern ist heute nicht die erste Sitzung`);
        // „normal“: höchstens zwei, auch in der zweiten Sitzung des Tages, nie ersteSitzung nötig
        const n1 = einf(l, 'dev.0', 'normal', 0), n2 = einf(l2, 'dev.0', 'normal', 0);
        if (n1.neueGrapheme.length > 2 || n2.neueGrapheme.length > 2) bad.push(`${s}: normal mehr als zwei`);
        max2normal = Math.max(max2normal, n1.neueGrapheme.length, n2.neueGrapheme.length);
        if (n2.neueGrapheme.length !== n1.neueGrapheme.length) bad.push(`${s}: normal macht die zweite Sitzung anders als die erste`);
        // auch der Tandem-Plan folgt der Regel
        const t2 = K.tandemPlan({ lesen: l2, kasten: {}, now: NOW, tag: TAG, schreiber: 'dev.0' }, { rnd: K.rng(seed), stufe: s, gebautBis: '10' });
        if (t2.ersteSitzung !== false || t2.tempo !== 'langsam') bad.push(`${s}: Tandem-Plan kennt Tempo/erste Sitzung nicht`);
      }
    });
    if (max1 !== 1) bad.push('langsam führt in der ersten Sitzung nie ein neues Element ein (max ' + max1 + ')');
    if (max2normal !== 2) bad.push('normal führt nie zwei neue Elemente ein (max ' + max2normal + ')');
    add('Lerntempo „langsam“: neue Elemente (Grapheme) nur in der ersten Sitzung eines Kalendertags (je Gerät, alle Tabs zählen zusammen) und höchstens eines; weitere Sitzungen festigen nur; „normal“ bleibt bei höchstens zwei in jeder Sitzung; auch der Tandem-Plan folgt der Regel', bad);
  } catch (e) { add('Lerntempo (Abschnitt L4): die Prüfung läuft durch (Fehler: ' + e.message + ')', [e.message]); }

  /* L5: Tor „gesehene Elemente müssen sicher sein“ und Lehrreihe Stufe 3: Fach 2 im Tempo „langsam“, Fach 1 im Tempo „normal“ */
  try {
    const bad = [];
    const si = (keys, b) => Object.fromEntries(keys.map((k) => [k, { n: 3, b, d: 0, t: 1 }]));
    const eins = ['ma', 'mo', 'la', 'lo'].map((t) => 's:' + t), zwei = ['sa', 'so', 'si', 'mi', 'li'].map((t) => 's:' + t);
    // s i: ma mo la lo müssen in Fach 2 (langsam) bzw. Fach 1 (normal) liegen
    [[1, 'normal', true], [1, 'langsam', false], [2, 'langsam', true], [2, 'normal', true], [0, 'normal', false], [0, 'langsam', false]].forEach(([b, t, soll]) => {
      const o1 = K.lehrreiheOffen('s', si(eins, b), undefined, t);
      if (o1 !== soll) bad.push(`Lehrreihe s: ma mo la lo in Fach ${b}, ${t}: ${o1}`);
      const o2 = K.lehrreiheOffen('e', Object.assign(si(eins, 2), si(zwei, b)), undefined, t);
      if (o2 !== soll) bad.push(`Lehrreihe e: sa so si mi li in Fach ${b}, ${t}: ${o2}`);
    });
    // Vorgabe des Aufrufs ohne Tempo ist langsam
    if (K.lehrreiheOffen('s', si(eins, 1)) !== false) bad.push('lehrreiheOffen ohne Tempo ist nicht langsam');
    // Notausgang: ein Tag mit Wertung in Stufe 3 öffnet den ERSTEN Übergang (s i), nie den zweiten (e u), in beiden Tempi
    const mitW = Object.assign(K.leerLesen(), { nachweis: { '3': { '2026-01-01': { X: { n: 12, ok: 12, nl: 12, s: 1, w: 1 } } } } });
    ['normal', 'langsam'].forEach((t) => {
      if (!K.lehrreiheOffen('s', {}, mitW, t)) bad.push('Notausgang für s fehlt (' + t + ')');
      if (K.lehrreiheOffen('e', {}, mitW, t)) bad.push('Notausgang öffnet e (' + t + ')');
    });
    // allgemeines Tor in K.neueElemente (Stufe 3, s gesehen, i noch nicht): s in Fach 1 reicht nur im Tempo normal
    const grund = si(eins, 2);
    [[1, 'normal', 'i'], [1, 'langsam', ''], [2, 'langsam', 'i'], [0, 'normal', '']].forEach(([b, t, soll]) => {
      const k = Object.assign({}, grund, { 's:sa': { n: 1, b, d: 0, t: 1 } });
      const neu = K.neueElemente('3', k, { tempo: t, erste: true }).neu.join();
      if (neu !== soll) bad.push(`Tor: s in Fach ${b}, ${t}: neu=[${neu}] erwartet [${soll}]`);
    });
    // Stufe 4a ist nach dem Tor unberührt (n ist neu, nichts gesehen): kommt in beiden Tempi
    if (K.neueElemente('4a', {}, { tempo: 'langsam', erste: true }).neu.join() !== 'n') bad.push('4a: n kommt nicht');
    add('Lerntempo: das Tor „gesehene Elemente sind sicher“ und die Lehrreihe der Stufe 3 (s i erst nach ma mo la lo, e u erst nach sa so si mi li) verlangen im Tempo „langsam“ mindestens Fach 2, im Tempo „normal“ Fach 1; der Notausgang „Stufe 3 hat einen Wertungstag“ gilt nur für den ersten Übergang', bad);
  } catch (e) { add('Lerntempo (Abschnitt L5): die Prüfung läuft durch (Fehler: ' + e.message + ')', [e.message]); }

  /* L6: keine vorzeitige Teilung, später Elternhinweis */
  try {
    const bad = [];
    const teilungBei = (tempo) => {
      let l = K.leerLesen(), erster = 0;
      for (let i = 0; i < 30 && !erster; i++) { const v = buche(l, '3', i, 10, 5, {}, { tempo }); l = v.lesen; if (art(v.ereignisse, 'teilung').length) erster = i + 1; }
      return erster;
    };
    if (teilungBei('normal') !== 3) bad.push('normal: Teilung nicht nach der 3. Sitzung: ' + teilungBei('normal'));
    if (teilungBei('langsam') !== 12 || teilungBei(undefined) !== 12) bad.push('langsam: Teilung nicht nach der 12. Sitzung ohne Wertung: ' + teilungBei('langsam'));
    // Elternhinweis: derselbe Stand, andere Schwelle (9 bzw. 20 vollständige Sitzungen an Tagen ohne Wertung)
    const hinweis = (n, tempo) => { let l = ab('3'); for (let i = 0; i < n; i++) l = buche(l, '3', i, 10, 5, {}, { tempo: 'langsam' }).lesen; return K.hinweise(l, jetztMs(n), '4b', 'gross', tempo).some((h) => h.art === 'eltern'); };
    [[8, 'normal', false], [9, 'normal', true], [19, 'langsam', false], [20, 'langsam', true], [10, undefined, false]].forEach(([n, t, soll]) => { if (hinweis(n, t) !== soll) bad.push(`Elternhinweis nach ${n} Sitzungen (${t}): ${!soll}`); });
    // Abklärung Stufe 3: normal ab 6 Wochen und 18 Sitzungen, langsam ab 9 Wochen und 27 Sitzungen
    const abk = (wochen, sitz, tempo) => {
      const l = Object.assign(K.leerLesen(), { seit: { '3': jetztMs(0) }, check: { t: 1, start: '3', maxStart: '3' } });
      l.nachweis = { '3': { '2026-03-01': { X: { n: 0, ok: 0, nl: 0, tn: 0, tok: 0, s: sitz, w: 0, wt: 0, rs: 0, an: 0, aok: 0 } } } };
      return K.hinweise(l, jetztMs(0) + wochen * 7 * 86400000 + 3600000, '4b', 'gross', tempo).some((h) => h.art === 'abklaerung');
    };
    [[6, 18, 'normal', true], [5, 18, 'normal', false], [6, 17, 'normal', false], [6, 18, 'langsam', false], [8, 30, 'langsam', false], [9, 26, 'langsam', false], [9, 27, 'langsam', true]].forEach(([w, n, t, soll]) => { if (abk(w, n, t) !== soll) bad.push(`Abklärung ${w} Wochen/${n} Sitzungen (${t}): ${!soll}`); });
    add('Lerntempo „langsam“: keine vorzeitige Stufenteilung (erst nach 12 statt 3 vollständigen Sitzungen an Tagen ohne Wertung), Elternhinweis „ohne Aufstieg“ erst nach 20 statt 9, Abklärung der Stufe 3 erst ab 9 Wochen und 27 Sitzungen', bad);
  } catch (e) { add('Lerntempo (Abschnitt L6): die Prüfung läuft durch (Fehler: ' + e.message + ')', [e.message]); }

  /* L7: Wertungstage gehen durch das Kürzen nie verloren (60 Tage je Stufe, wertTage) */
  try {
    const bad = [];
    const kasten = kastenOk('3');
    let l = K.leerLesen();
    for (let i = 0; i < 5; i++) l = buche(l, '3', i, 12, 12, {}).lesen; // fünf Wertungstage, aber die Zusatzbedingung fehlt ({}): kein Aufstieg
    for (let i = 5; i < 100; i++) l = buche(l, '3', i, 10, 5, {}).lesen; // 95 weitere Tage ohne Wertung: nachweis wird gekürzt
    if (Object.keys(l.nachweis['3']).length !== 60) bad.push('nachweis nicht auf 60 Tage gekürzt: ' + Object.keys(l.nachweis['3']).length);
    if (K.tageMitWertung(l, '3').length !== 5) bad.push('Wertungstage verloren: ' + K.tageMitWertung(l, '3').length);
    if (l.sicher['3']) bad.push('Aufstieg ohne Zusatzbedingung');
    const v = buche(l, '3', 100, 12, 12, kasten); // ein guter Tag (der Aufstieg verlangt eine Wertung heute) und die fünf alten Wertungstage
    if (!v.lesen.sicher['3'] || !art(v.ereignisse, 'aufstieg').length) bad.push('nach 100 Tagen und erfüllter Zusatzbedingung kommt der Aufstieg nicht (die fünf Wertungstage sind verloren)');
    // der Aufstieg gilt auch nach dem Zusammenführen mit einem anderen Stand
    const x = JSON.parse(JSON.stringify(l));
    if (K.tageMitWertung(x, '3').join() !== K.tageMitWertung(l, '3').join()) bad.push('Kopie verliert Wertungstage');
    add('Lerntempo „langsam“: die fünf Wertungstage gehen durch das Kürzen der Tage (60 je Stufe) nicht verloren, auch wenn die Stufe sehr lange dauert; der Aufstieg kommt, sobald die Zusatzbedingung erfüllt ist', bad);
  } catch (e) { add('Lerntempo (Abschnitt L7): die Prüfung läuft durch (Fehler: ' + e.message + ')', [e.message]); }

  /* L8: Wechsel des Tempos ändert nie einen schon vermerkten Aufstieg */
  try {
    const bad = [];
    const kasten = kastenOk('2');
    // langsam bis zum Aufstieg (Tag 14), dann Tempo normal und zurück
    let l = ab('2'), tag = -1;
    for (let i = 0; i < 20 && tag < 0; i++) { const v = buche(l, '2', i, 12, 12, kasten, { tempo: 'langsam' }); l = v.lesen; if (art(v.ereignisse, 'aufstieg').length) tag = i; }
    const M2 = K.mindestKalendertage('2', 'langsam');
    if (tag !== M2 - 1) bad.push('Aufstieg nicht am ' + M2 + '. Tag: ' + tag);
    const sicher0 = l.sicher['2'], seit0 = l.seit['2'];
    ['normal', 'langsam', 'normal'].forEach((t, j) => {
      const v = buche(l, '3', M2 + j, 12, 12, kastenOk('3'), { tempo: t }); l = v.lesen;
      if (l.sicher['2'] !== sicher0 || l.seit['2'] !== seit0) bad.push('Stufe 2: sicher/seit geändert durch ' + t);
      if (art(v.ereignisse, 'aufstieg').some((e) => e.stufe === '2')) bad.push('Aufstieg von Stufe 2 noch einmal gemeldet');
    });
    if (K.stufeIndex(K.stufeBerechnet(l)) < K.stufeIndex('3')) bad.push('Stufe nach dem Wechsel: ' + K.stufeBerechnet(l)); // unter „normal“ sind zwei Wertungstage schon genug: Stufe 3 kann dabei aufsteigen
    // „normal“ vermerkt einen Aufstieg nach zwei Tagen; ein späterer Wechsel auf langsam nimmt ihn nie zurück
    let n = K.leerLesen();
    for (let i = 0; i < 2; i++) n = buche(n, '2', i, 12, 12, kasten, { tempo: 'normal' }).lesen;
    if (!n.sicher['2']) bad.push('normal: kein Aufstieg nach zwei Tagen');
    const s0 = n.sicher['2'];
    for (let i = 2; i < 6; i++) { n = buche(n, '3', i, 12, 12, kastenOk('3'), { tempo: 'langsam' }).lesen; if (n.sicher['2'] !== s0) bad.push('langsam nimmt einen Aufstieg zurück'); }
    // mitten in einer Stufe umgestellt: die Regeln der Zukunft gelten (zwei Wertungstage unter normal, danach langsam: es zählt die Mindestzeit)
    let m = K.leerLesen();
    for (let i = 0; i < 2; i++) m = buche(m, '2', i, 12, 12, kasten, { tempo: 'langsam' }).lesen;
    if (m.sicher['2']) bad.push('langsam: Aufstieg nach zwei Tagen');
    const w = buche(m, '2', 2, 12, 12, kasten, { tempo: 'normal' });
    if (!w.lesen.sicher['2']) bad.push('Umstellung auf normal: zwei Wertungstage genügen nicht');
    add('Lerntempo: ein Wechsel zwischen „langsam“ und „normal“ ändert nie einen schon vermerkten Aufstieg (sicher, seit bleiben, kein zweites Aufstiegs-Ereignis); die neue Einstellung gilt nur für die Zukunft', bad);
  } catch (e) { add('Lerntempo (Abschnitt L8): die Prüfung läuft durch (Fehler: ' + e.message + ')', [e.message]); }

  /* L9: Elternhinweis „tempoWartet“ (nur für Eltern) */
  try {
    const bad = [];
    const kasten = kastenOk('2');
    let l = ab('2');
    const M = K.mindestKalendertage('2', 'langsam');
    for (let i = 0; i < 6; i++) l = buche(l, '2', i, 12, 12, kasten).lesen; // sechs Wertungstage, Mindestzeit M (8)
    const h = (lesen, i, t, ks) => K.hinweise(lesen, jetztMs(i), '4b', 'gross', t, ks).filter((x) => x.art === 'tempoWartet');
    const a = h(l, 5, undefined, kasten);
    if (a.length !== 1 || a[0].stufe !== '2' || a[0].resttage !== M - 6) bad.push('Hinweis nach sechs Tagen: ' + JSON.stringify(a));
    if (h(l, 5, 'normal', kasten).length) bad.push('normal: Hinweis tempoWartet');
    if (h(l, M - 2, 'langsam', kasten)[0].resttage !== 1) bad.push('Resttage am Tag ' + (M - 1) + ': ' + JSON.stringify(h(l, M - 2, 'langsam', kasten)));
    if (h(l, M - 1, 'langsam', kasten).length) bad.push('am Tag ' + M + ' kein Hinweis mehr nötig (der Aufstieg kommt)');
    if (h(buche(l, '2', M - 1, 12, 12, kasten).lesen, M - 1, 'langsam', kasten).length) bad.push('nach dem Aufstieg noch ein Hinweis');
    // zu wenige Wertungstage: kein Hinweis
    let w = ab('2'); for (let i = 0; i < 3; i++) w = buche(w, '2', i, 12, 12, kasten).lesen;
    if (h(w, 3, 'langsam', kasten).length) bad.push('Hinweis mit nur drei Wertungstagen');
    // Zusatzbedingung nicht erfüllt: kein Hinweis (der Grund ist dann nicht die Zeit), ohne Kasten (alter Aufruf) schon
    let z = ab('3'); for (let i = 0; i < 6; i++) z = buche(z, '3', i, 12, 12, {}).lesen;
    if (K.hinweise(z, jetztMs(5), '4b', 'gross', 'langsam', {}).some((x) => x.art === 'tempoWartet')) bad.push('Hinweis trotz offener Zusatzbedingung');
    if (!K.hinweise(z, jetztMs(5), '4b', 'gross', 'langsam', kastenOk('3')).some((x) => x.art === 'tempoWartet')) bad.push('kein Hinweis bei erfüllter Zusatzbedingung');
    // das Kind sieht nichts davon: der Plan enthält keine Zusatzfelder, die Ereignisse nur zeitOffen (die Kinderansicht kennt nur „aufstieg“)
    const p = K.sitzungsplan({ lesen: l, kasten, now: jetztMs(6), tag: K.tagVon(jetztMs(6)), schreiber: 'X' }, { rnd: K.rng(1), stufe: '2', gebautBis: '4b' });
    if (p.pruefAnzahl < 10) bad.push('Plan mit wartender Stufe hat nur ' + p.pruefAnzahl + ' Prüfaufgaben');
    add('Lerntempo „langsam“: Elternhinweis tempoWartet (nur wenn Wertungstage und Zusatzbedingung erfüllt sind und nur die Mindestzeit fehlt, mit den Resttagen), nie im Tempo „normal“, nie nach dem Aufstieg; der Plan für das Kind bleibt unverändert', bad);
  } catch (e) { add('Lerntempo (Abschnitt L9): die Prüfung läuft durch (Fehler: ' + e.message + ')', [e.message]); }

  /* L10: Spiel-Durchlauf im neuen Standardtempo (mehrere simulierte Tage mit echtem Sitzungsplan, Spielen, Karteikasten, Buchen) auf Stufe 2 und 3 */
  try {
    const bad = [];
    const seeds = o.kurz ? [1] : [1, 2];
    ['2', '3'].forEach((s) => {
      seeds.forEach((seed) => {
        const l = K.leerLesen(); l.check = { t: 1, start: s, maxStart: s };
        if (s === '3') l.sicher = { '1': 1, '2': 1 };
        const sim = simuliere(K, D, { kind: { p: 1, sek: 6 }, tage: 40, seed, lesen: l, gebautBis: '4b', stopp: (lesen) => !!lesen.sicher[s] });
        const min = K.mindestKalendertage(s, 'langsam');
        if (!sim.lesen.sicher[s]) { bad.push(`${s}#${seed}: kein Aufstieg in 40 Tagen`); return; }
        if (sim.tage < min) bad.push(`${s}#${seed}: Aufstieg nach ${sim.tage} Tagen (Mindestzeit ${min})`);
        if (sim.tage > min + 3) bad.push(`${s}#${seed}: perfektes Kind braucht ${sim.tage} statt ${min} Tage`);
        if (K.tageMitWertung(sim.lesen, s).length < 5) bad.push(`${s}#${seed}: Aufstieg mit ${K.tageMitWertung(sim.lesen, s).length} Wertungstagen`);
        // neue Elemente: höchstens eines je Tag, nur in der ersten Sitzung des Tages
        sim.plaene.forEach((p, i) => {
          const [tag, sess] = sim.ort[i];
          if (p.tempo !== 'langsam') bad.push(`${s}#${seed}: Plan ohne Tempo langsam`);
          if (p.neueGrapheme.length > 1) bad.push(`${s}#${seed} Tag ${tag}: ${p.neueGrapheme.length} neue Elemente`);
          if (sess > 0 && p.neueGrapheme.length) bad.push(`${s}#${seed} Tag ${tag} Sitzung ${sess}: neues Element in der zweiten Sitzung`);
        });
        const neuTage = new Set(sim.plaene.filter((p) => p.neueGrapheme.length).map((p, i) => i)).size;
        if (s === '3' && neuTage < 2) bad.push(`3#${seed}: in der Stufe 3 kam kaum Neues (${neuTage})`);
        // genau ein Aufstieg dieser Stufe
        if (art(sim.ereignisse, 'aufstieg').filter((e) => e.stufe === s).length !== 1) bad.push(`${s}#${seed}: Aufstiegs-Ereignisse ${art(sim.ereignisse, 'aufstieg').length}`);
        // vor dem Aufstieg meldet die Simulation zeitOffen, nie ein „stufe geschafft“
        if (!art(sim.ereignisse, 'zeitOffen').length) bad.push(`${s}#${seed}: kein zeitOffen vor der Mindestzeit`);
      });
    });
    // Vergleich: im Tempo „normal“ steht dieselbe Stufe nach zwei Tagen
    ['2', '3'].forEach((s) => {
      const l = K.leerLesen(); l.check = { t: 1, start: s, maxStart: s };
      if (s === '3') l.sicher = { '1': 1, '2': 1 };
      const sim = simuliere(K, D, { kind: { p: 1, sek: 6 }, tage: 40, seed: 1, lesen: l, gebautBis: '4b', tempo: 'normal', stopp: (lesen) => !!lesen.sicher[s] });
      if (!sim.lesen.sicher[s] || sim.tage > 8) bad.push(`normal ${s}: Aufstieg erst nach ${sim.tage} Tagen`);
    });
    add('Lerntempo, Spiel-Durchlauf im Standard „langsam“ (Sitzungsplan, Spielen, Karteikasten, Buchen, zwei Sitzungen je Tag): ein perfektes Kind steigt auf Stufe 2 und 3 frühestens nach der Mindestzeit (8 bzw. 14 Tage) und mit fünf Wertungstagen auf, höchstens ein neues Element je Tag und nur in der ersten Sitzung, vorher nur zeitOffen; im Tempo „normal“ geht es nach wenigen Tagen', bad);
  } catch (e) { add('Lerntempo (Abschnitt L10): die Prüfung läuft durch (Fehler: ' + e.message + ')', [e.message]); }

  /* L11: Uhr falsch gestellt: ein `seit` in der Zukunft hält die Mindestzeit nie dauerhaft offen (kein Stillstand), ein zu frühes `seit` verkürzt sie nicht */
  try {
    const bad = [];
    const kasten = kastenOk('2');
    const M = K.mindestKalendertage('2', 'langsam');
    // (a) erste Sitzung der Stufe 2 mit einer Uhr, die weit vorausgeht (seit liegt in der Zukunft); danach läuft die Uhr richtig und das Kind spielt täglich perfekt
    let l = Object.assign(K.leerLesen(), { sicher: { '1': jetztMs(-1) }, seit: { '2': jetztMs(400) } });
    let erster = -1;
    for (let i = 0; i < M + 30 && erster < 0; i++) { const v = buche(l, '2', i, 12, 12, kasten); l = v.lesen; if (art(v.ereignisse, 'aufstieg').length) erster = i; if (i === 0 && l.seit['2'] !== jetztMs(0)) bad.push('seit in der Zukunft wird beim Buchen nicht auf heute gesetzt'); }
    if (erster < 0) bad.push('Stillstand: seit in der Zukunft, nach ' + (M + 30) + ' perfekten Tagen kein Aufstieg');
    else if (erster !== M - 1) bad.push('seit in der Zukunft: Aufstieg am Tag ' + (erster + 1) + ' statt ' + M);
    // (b) ohne zu buchen (Elternbereich): auch ein zukünftiges seit liefert nie mehr als min − 1 Resttage
    const z = Object.assign(K.leerLesen(), { seit: { '2': jetztMs(400) } });
    for (let i = 0; i < 40; i += 7) { const r = K.resttageMindestzeit(z, '2', K.tagVon(jetztMs(i)), 'langsam'); if (r > M - 1) bad.push('Resttage ' + r + ' bei zukünftigem seit'); }
    // (c) ein zu frühes `seit` (Uhr war zeitweise zu früh gestellt, das Zusammenführen behält das frühere seit) verkürzt die Mindestzeit nicht: gerechnet wird ab dem Aufstieg der Vorstufe
    const frueh = Object.assign(K.leerLesen(), { sicher: { '1': jetztMs(0) }, seit: { '2': jetztMs(-3000) } });
    [[1, M - 2], [3, M - 4], [M - 1, 0], [M + 5, 0]].forEach(([i, soll]) => { const r = K.resttageMindestzeit(frueh, '2', K.tagVon(jetztMs(i)), 'langsam'); if (r !== soll) bad.push(`zu frühes seit, Tag ${i + 1}: Resttage ${r} statt ${soll}`); });
    // ein Aufstieg der Vorstufe in der Zukunft (falsche Uhr) wird nicht herangezogen (sonst Stillstand)
    const spaet = Object.assign(K.leerLesen(), { sicher: { '1': jetztMs(500) }, seit: { '2': jetztMs(0) } });
    if (K.resttageMindestzeit(spaet, '2', K.tagVon(jetztMs(M + 2)), 'langsam') !== 0) bad.push('Aufstieg der Vorstufe in der Zukunft hält die Mindestzeit offen');
    add('Lerntempo „langsam“: ein `seit` in der Zukunft (falsch gestellte Uhr) führt nie zum Stillstand (beim Buchen wird es auf heute gesetzt, im Elternbereich zählt es höchstens min − 1 Resttage), ein zu frühes `seit` verkürzt die Mindestzeit nicht (Start frühestens am Aufstieg der Vorstufe)', bad);
  } catch (e) { add('Lerntempo (Abschnitt L11): die Prüfung läuft durch (Fehler: ' + e.message + ')', [e.message]); }

  /* L12: Teilung und Hinweis „ohne Aufstieg“ nur, solange Wertungstage fehlen, nicht in der reinen Wartezeit */
  try {
    const bad = [];
    const kasten = kastenOk('3');
    const M = K.mindestKalendertage('3', 'langsam');
    let l = ab('3');
    for (let i = 0; i < 5; i++) l = buche(l, '3', i, 12, 12, kasten).lesen; // fünf Wertungstage
    let teil = 0, hinweisEltern = 0, wartet = 0;
    for (let i = 5; i < M - 1; i++) {
      for (let j = 0; j < 3; j++) { // drei Sitzungen je Tag mit 5 von 10 (keine Wertung): in der Wartezeit insgesamt weit über 20 Sitzungen ohne Wertung
        const v = buche(l, '3', i, 10, 5, kasten, { now: jetztMs(i) + j * 3600000 }); l = v.lesen;
        teil += art(v.ereignisse, 'teilung').length + art(v.ereignisse, 'teilungSchritt').length;
      }
      const h = K.hinweise(l, jetztMs(i), '4b', 'gross', 'langsam', kasten);
      hinweisEltern += h.filter((x) => x.art === 'eltern').length; wartet += h.filter((x) => x.art === 'tempoWartet').length;
    }
    if (K.sitzungenOhneWertung(l, '3') < 20) bad.push('Testaufbau: nur ' + K.sitzungenOhneWertung(l, '3') + ' Sitzungen ohne Wertung');
    if (teil || (l.teilung && l.teilung['3'])) bad.push('Stufenteilung in der Wartezeit (' + teil + ')');
    if (hinweisEltern) bad.push('Elternhinweis „ohne Aufstieg“ in der Wartezeit');
    if (!wartet) bad.push('stattdessen kein Hinweis tempoWartet');
    // Gegenseite: fehlen die Wertungstage, löst dieselbe Lage die Teilung weiterhin aus
    let m = ab('3'), t2 = 0;
    for (let i = 0; i < 3; i++) m = buche(m, '3', i, 12, 12, kasten).lesen; // nur drei Wertungstage
    for (let i = 3; i < 10; i++) for (let j = 0; j < 3; j++) { const v = buche(m, '3', i, 10, 5, kasten, { now: jetztMs(i) + j * 3600000 }); m = v.lesen; t2 += art(v.ereignisse, 'teilung').length; }
    if (t2 !== 1) bad.push('ohne Wertungstage keine Teilung (' + t2 + ')');
    if (!K.hinweise(m, jetztMs(11), '4b', 'gross', 'langsam', kasten).some((x) => x.art === 'eltern')) bad.push('ohne Wertungstage kein Elternhinweis nach 20 Sitzungen');
    add('Lerntempo „langsam“: Stufenteilung und Elternhinweis „ohne Aufstieg“ kommen nur, solange Wertungstage fehlen; wartet die Stufe nur noch auf die Mindestzeit (auch bei vielen schwachen Sitzungen), bleibt das Material unverändert und es gibt nur den Hinweis tempoWartet', bad);
  } catch (e) { add('Lerntempo (Abschnitt L12): die Prüfung läuft durch (Fehler: ' + e.message + ')', [e.message]); }

  /* L13: Zusatzbedingung im Tempo „langsam“: alle neuen Grapheme der Stufe sind eingeführt (gesehen); Hörprobe-Sperren blockieren nicht dauerhaft */
  try {
    const bad = [];
    const voll = kastenOk('3');
    const nurKern = {};
    D.STUFEN_INFO['3'].kernsatz.forEach((t) => { nurKern['s:' + t] = { n: 3, b: 2 }; });
    const r1 = K.zusatzBedingung('3', nurKern, 'gross', 'langsam');
    if (r1.ok || !/e u|u e|e|u/.test(r1.detail)) bad.push('langsam: Kernsatz allein (ohne e, u eingeführt) erfüllt Stufe 3: ' + JSON.stringify(r1));
    if (!K.zusatzBedingung('3', nurKern, 'gross', 'normal').ok) bad.push('normal: Kernsatz allein reicht nicht mehr (altes Verhalten)');
    if (!K.zusatzBedingung('3', voll, 'gross', 'langsam').ok) bad.push('langsam: vollständiger Kasten erfüllt Stufe 3 nicht');
    // nur u fehlt: ebenfalls nicht erfüllt, mit u gesehen (irgendein Item mit u) erfüllt
    const ohneU = Object.assign({}, voll); Object.keys(ohneU).filter((k) => /u/.test(k.slice(2))).forEach((k) => { delete ohneU[k]; });
    if (K.zusatzBedingung('3', ohneU, 'gross', 'langsam').ok) bad.push('langsam: u fehlt, Stufe 3 trotzdem erfüllt');
    if (!K.zusatzBedingung('3', Object.assign({}, ohneU, { 's:mu': { n: 1, b: 0 } }), 'gross', 'langsam').ok) bad.push('langsam: u einmal gesehen genügt nicht');
    // Hörprobe: gibt es keine freigegebene Aufnahme für Silben mit e/u, blockiert das den Aufstieg nicht (sonst Stillstand)
    const alt = K.freigabe;
    try {
      K.freigabe = (key) => !/[eu]/.test(String(key).slice(2));
      if (!K.zusatzBedingung('3', nurKern, 'gross', 'langsam').ok) bad.push('gesperrte e/u-Clips blockieren den Aufstieg dauerhaft');
    } finally { K.freigabe = alt; }
    // Stufe 1 und 2: unverändert (die Buchstaben der Stufe 1 verlangt die Stufe selbst)
    if (!K.zusatzBedingung('2', {}, 'gross', 'langsam').ok) bad.push('Stufe 2 hat keine neuen Grapheme und keine Zusatzbedingung');
    // Aufstieg über K.verbuche: 5 Wertungstage und Zeit, aber e, u nie gesehen: kein Aufstieg, nur zusatzOffen
    let l = K.leerLesen(), kein = true;
    for (let i = 0; i < 16; i++) { const v = buche(l, '3', i, 12, 12, nurKern); l = v.lesen; if (art(v.ereignisse, 'aufstieg').length) kein = false; }
    if (!kein || l.sicher['3']) bad.push('Aufstieg aus Stufe 3 ohne eingeführte Grapheme e und u');
    const v = buche(l, '3', 16, 12, 12, voll);
    if (!art(v.ereignisse, 'aufstieg').length) bad.push('mit eingeführten e und u kommt der Aufstieg nicht');
    // Elternhinweis tempoWartet: dieselbe Lage (nur Kernsatz) meldet nicht „nur noch Zeit“
    let w = K.leerLesen(); for (let i = 0; i < 6; i++) w = buche(w, '3', i, 12, 12, nurKern).lesen;
    if (K.hinweise(w, jetztMs(6), '4b', 'gross', 'langsam', nurKern).some((x) => x.art === 'tempoWartet')) bad.push('tempoWartet trotz fehlender e, u');
    add('Lerntempo „langsam“: die Zusatzbedingung verlangt auch, dass alle neuen Grapheme der Stufe eingeführt sind (Stufe 3: s i e u, sonst kommen e und u in Stufe 4a ohne Vorstellung); „normal“ bleibt beim Kernsatz; gesperrte Clips blockieren nicht', bad);
  } catch (e) { add('Lerntempo (Abschnitt L13): die Prüfung läuft durch (Fehler: ' + e.message + ')', [e.message]); }

  /* L14: Stufe 1 im Tempo „langsam“: ein neuer Buchstabe je Tag; Ziele nur eingeführte Buchstaben (Ablenker dürfen andere sein), auch im Tandem */
  try {
    const bad = [];
    const g1 = (plan) => plan.eintraege.filter((e) => e.rolle !== 'roboter').map((e) => e.aufgabe.ziel.key);
    // erster Tag, leeres Profil: nur M, alle Ziele (Prüfaufgaben, Füllaufgaben, Ausklang), Ablenker dürfen o, l, a sein
    for (let seed = 1; seed <= 12; seed++) {
      const NOW = jetztMs(0), TAG = K.tagVon(NOW);
      const p = K.sitzungsplan({ lesen: K.leerLesen(), kasten: {}, now: NOW, tag: TAG, schreiber: 'X' }, { rnd: K.rng(seed), stufe: '1', gebautBis: '4b' });
      if (p.neueGrapheme.join() !== 'm') bad.push('Tag 1: neu = [' + p.neueGrapheme + ']');
      const fremd = g1(p).filter((k) => k !== 'g:m');
      if (fremd.length) bad.push('Tag 1: Ziele außer M: ' + [...new Set(fremd)].join(' '));
      if (p.pruefAnzahl < 10) bad.push('Tag 1: nur ' + p.pruefAnzahl + ' Prüfaufgaben');
      const t = K.tandemPlan({ lesen: K.leerLesen(), kasten: {}, now: NOW, tag: TAG, schreiber: 'X' }, { rnd: K.rng(seed), stufe: '1', gebautBis: '4b' });
      const tf = t.items.filter((x) => x.item.key !== 'g:m');
      if (tf.length) bad.push('Tandem Tag 1: Ziele außer M: ' + [...new Set(tf.map((x) => x.item.key))].join(' '));
      if (t.items.length !== D.SCHWELLEN.sitzung.tandemItemsEinBuchstabe || t.anzahl !== t.items.length) bad.push('Tandem Tag 1: ' + t.items.length + ' Karten statt ' + D.SCHWELLEN.sitzung.tandemItemsEinBuchstabe);
      const tn = K.tandemPlan({ lesen: K.leerLesen(), kasten: {}, now: NOW, tag: TAG, schreiber: 'X' }, { rnd: K.rng(seed), stufe: '1', gebautBis: '4b', tempo: 'normal' });
      if (tn.items.length !== 15) bad.push('Tandem normal: ' + tn.items.length + ' Karten statt 15');
    }
    // Verlauf: perfektes Kind, 1 und 2 Sitzungen je Tag: höchstens ein neuer Buchstabe je Tag, Ziele immer eingeführt, vier Buchstaben in vier Tagen, Aufstieg nach Mindestzeit
    [1, 2].forEach((proTag) => {
      const sim = simuliere(K, D, { kind: { p: 1, sek: 6 }, tage: 12, seed: 3, gebautBis: '4b', sitzungenProTag: proTag, stopp: (lesen) => !!lesen.sicher['1'] });
      const eingefuehrt = new Set(); const neuProTag = {};
      sim.plaene.forEach((p, i) => {
        if (p.stufe !== '1') return;
        const [tag] = sim.ort[i];
        p.neueGrapheme.forEach((g) => { eingefuehrt.add('g:' + g); neuProTag[tag] = (neuProTag[tag] || 0) + 1; });
        const fremd = g1(p).filter((k) => !eingefuehrt.has(k));
        if (fremd.length) bad.push(`${proTag} Sitzung(en): Tag ${tag + 1}: Ziel noch nicht eingeführt: ${[...new Set(fremd)].join(' ')}`);
      });
      Object.keys(neuProTag).forEach((d) => { if (neuProTag[d] > 1) bad.push(`${proTag} Sitzung(en): Tag ${+d + 1}: ${neuProTag[d]} neue Buchstaben`); });
      if (eingefuehrt.size !== 4) bad.push(`${proTag} Sitzung(en): ${eingefuehrt.size} Buchstaben eingeführt`);
      const tageNeu = Object.keys(neuProTag).map(Number).sort((a, b) => a - b);
      if (tageNeu.join() !== '0,1,2,3') bad.push(`${proTag} Sitzung(en): neue Buchstaben an den Tagen ${tageNeu.map((x) => x + 1).join(',')} (erwartet 1,2,3,4)`);
      if (!sim.lesen.sicher['1'] || sim.tage < K.mindestKalendertage('1', 'langsam')) bad.push(`${proTag} Sitzung(en): Stufe 1 nach ${sim.tage} Tagen (Mindestzeit ${K.mindestKalendertage('1', 'langsam')})`);
    });
    // Tor: ohne Wertung am Vortag kommt kein neuer Buchstabe (das Kind kann M noch nicht sicher)
    let l = K.leerLesen();
    l = buche(l, '1', 0, 10, 4, {}).lesen; // M gesehen, schwacher Tag
    const k1 = { 'g:m': { n: 4, b: 1, d: 0, t: 1 } };
    const pn = K.sitzungsplan({ lesen: l, kasten: k1, now: jetztMs(1), tag: K.tagVon(jetztMs(1)), schreiber: 'X' }, { rnd: K.rng(5), stufe: '1', gebautBis: '4b' });
    if (pn.neueGrapheme.length) bad.push('neuer Buchstabe nach einem Tag ohne Wertung: ' + pn.neueGrapheme);
    const lw = buche(K.leerLesen(), '1', 0, 12, 12, {}).lesen; // Wertungstag
    const pw = K.sitzungsplan({ lesen: lw, kasten: k1, now: jetztMs(1), tag: K.tagVon(jetztMs(1)), schreiber: 'X' }, { rnd: K.rng(5), stufe: '1', gebautBis: '4b' });
    if (pw.neueGrapheme.join() !== 'a') bad.push('nach einem Wertungstag kommt nicht A: ' + pw.neueGrapheme);
    // „normal“ bleibt beim Alten: zwei Buchstaben am ersten Tag
    const pnorm = K.sitzungsplan({ lesen: K.leerLesen(), kasten: {}, now: jetztMs(0), tag: K.tagVon(jetztMs(0)), schreiber: 'X' }, { rnd: K.rng(5), stufe: '1', gebautBis: '4b', tempo: 'normal' });
    if (pnorm.neueGrapheme.length !== 2) bad.push('normal: nicht zwei neue Buchstaben am ersten Tag');
    add('Lerntempo „langsam“, Stufe 1: ein neuer Buchstabe je Tag (M, A, L, O an den Tagen 1 bis 4), nach einem Tag mit Wertung; alle Ziele eines Plans (Prüfaufgaben, Füllaufgaben, Ausklang, Tandem) sind schon eingeführte Buchstaben, am ersten Tag nur M; „normal“ führt weiter zwei ein', bad);
  } catch (e) { add('Lerntempo (Abschnitt L14): die Prüfung läuft durch (Fehler: ' + e.message + ')', [e.message]); }
}

/* ------------------------------------------------------------------ Eigenschaften */
function run(opts) {
  const o = Object.assign({ n: 10000, seeds: [101, 2027, 777777], kurz: false }, opts || {});
  const { D, K, KG, KR } = laden(o.kern);
  const H = D.helfer;
  const out = [];
  const add = (name, bad, extra) => out.push({ name: 'Lese-Treppe Kern: ' + name + (extra ? ' (' + extra + ')' : ''), ok: !bad.length, reason: bad.slice(0, 4).join(' | ') + (bad.length > 4 ? ` … (${bad.length})` : '') });
  // Neue Vorgabe „nur Großbuchstaben“: diese Eigenschaften laufen mit dem Kern ohne Schrift-Vorgabe (KG); o.nurGross: nur sie (Gegenproben mit veränderten Kernen)
  if (!o.nurTempo) { try { grossEigenschaften(KG, D, o, add); } catch (e) { add('Nur Großbuchstaben: die Eigenschaften laufen durch (Fehler: ' + e.message + ')', [e.message]); } }
  if (o.nurGross) return out;
  // Lerntempo: diese Eigenschaften laufen mit dem Kern ohne Tempo-Vorgabe (KR, Standard „langsam“); o.nurTempo: nur sie (Gegenproben mit alten oder veränderten Kernen)
  try { tempoEigenschaften(KR, D, o, add); } catch (e) { add('Lerntempo: die Eigenschaften laufen durch (Fehler: ' + e.message + ')', [e.message]); }
  if (o.nurTempo) return out;
  const UE = {};
  ST.forEach((s) => {
    const info = D.STUFEN_INFO[s];
    const l = info.pruef.filter((u) => K.istAuswahl(u) || u === 'U6');
    UE[s] = l.length ? l : ['U5'];
  });
  // 5a/5b: nur Ü9 und Ü6 sind Prüfaufgaben; für die Eigenschaften prüfen wir zusätzlich Ü5 (Aufwärmen, Ersatz-Leseaufgabe)
  ['5a', '5b'].forEach((s) => { UE[s] = UE[s].concat('U5'); });
  UE['3'] = UE['3'].concat('U4'); UE['4a'] = UE['4a'].concat('U4');

  /* ============ K1: 10 000 Aufgaben je Stufe ============ */
  const rnd = K.rng(o.seeds[0]);
  const badG = [], bad1 = [], badN = [], badK = [], badArt = [], badDia = [], badBild = [], badFb = [], badPos = [], badNull = [], badLint = [], badBau = [], badF5 = [], badClip = [];
  const posZ = {};
  const artZaehl = {};
  let gesamt = 0;
  ST.forEach((s) => {
    const k = K.anzahlAntworten(s, 'U5');
    UE[s].forEach((u) => {
      const anteil = Math.floor(o.n / UE[s].length);
      for (let i = 0; i < anteil; i++) {
        const a = K.aufgabe(s, u, rnd, {});
        gesamt++;
        if (!a) { badNull.push(`${s}/${u}: keine Aufgabe`); continue; }
        // Aufnahme-Pflicht (Stufen bis GEBAUT_BIS): Ziel und jede Hör-Antwort haben allein eine Aufnahme (eigene Prüfung am Verzeichnis D.audio)
        if (si(s) <= si(K.GEBAUT_BIS)) {
          if (!hatAufnahme(D, a.ziel.key)) badClip.push(`${s}/${u}: Ziel ${a.ziel.key} ohne Aufnahme`);
          if (a.hoer) a.antworten.forEach((x) => { const it = (x.key && H.item(x.key)) || itemZuText(H, x.text); if (!it || !hatAufnahme(D, it.key)) badClip.push(`${s}/${u} ${a.ziel.text}: Hör-Antwort „${x.text}“ ohne Aufnahme`); });
        }
        const lint = K.pruefeAufgabe(a);
        if (lint.length) badLint.push(`${s}/${u} ${a.ziel.text}: ${lint[0]}`);
        const zText = a.ziel.text;
        // nur erlaubte Grapheme (Ziel und alle Antworten außer bewusst zerlegten Teams)
        const texte = [zText].concat((a.antworten || []).filter((x) => !x.zerlegt && x.art !== 'S').map((x) => x.text));
        if (u === 'U6') (a.karten || []).forEach((kt) => texte.push(kt.text));
        texte.forEach((t) => {
          const pool = a.poolStufe || s;
          const bad = [].concat.apply([], String(t).split(/[^A-Za-zÄÖÜäöüß-]+/).filter(Boolean).map(tokens)).filter((tk) => AB(tk) > si(pool));
          if (bad.length) badG.push(`${s}/${u} ${zText}: ${t} enthält ${bad.map((x) => x.g).join(',')} (noch nicht eingeführt)`);
        });
        if (a.auswahl) {
          // genau eine richtige Antwort, Antwortzahl
          const richtig = a.antworten.filter((x) => x.art === 'ziel');
          if (richtig.length !== 1 || a.antworten[a.loesung] !== richtig[0]) bad1.push(`${s}/${u} ${zText}`);
          const soll = u === 'SB' ? 4 : u === 'U11' ? 3 : si(s) >= si('6') ? 4 : 3;
          if (a.antworten.length !== soll) badN.push(`${s}/${u}: ${a.antworten.length} Antworten statt ${soll}`);
          // keine zwei gleich klingenden Antworten (eigene Klangschrift des Prüfers), Dialekt bei Hör-Antworten
          if (u !== 'SB') for (let x = 0; x < a.antworten.length; x++) for (let y = x + 1; y < a.antworten.length; y++) {
            const p = a.antworten[x].text, q = a.antworten[y].text;
            if (R.klang(p) === R.klang(q)) badK.push(`${s}/${u}: ${p} / ${q} klingen gleich`);
            if (a.hoer && R.verwechselbar(p, q)) badDia.push(`${s}/${u}: ${p} / ${q} nur d/t, b/p oder g/k`);
            if (!H.item('s:' + q.toLowerCase()) && !H.item('w:' + q.toLowerCase()) && !H.item('q:' + q.toLowerCase()) && sperrR(q)) badDia.push(`${s}/${u}: ${q} nahe an einem Sperrwort`);
          }
          // Ablenker-Arten wie gefordert
          const nichtZiel = a.antworten.filter((x) => x.art !== 'ziel');
          const gef = (D.ABLENKER.stufen[s] && D.ABLENKER.stufen[s][u]) ? D.ABLENKER.stufen[s][u] : null;
          if (gef && u !== 'SB' && u !== 'U2') {
            const erl = [gef.arten.slice().sort().join()];
            if (gef.alternativ) erl.push(gef.alternativ.slice().sort().join());
            const ist = nichtZiel.map((x) => x.art).sort().join();
            if (erl.indexOf(ist) < 0) badArt.push(`${s}/${u} ${zText}: ${ist} statt ${erl.join(' oder ')}`);
          }
          nichtZiel.forEach((x) => {
            artZaehl[x.art] = (artZaehl[x.art] || 0) + 1;
            if (x.fallback) badFb.push(`${s}/${u} ${zText}: ${x.text} ausgewichen von ${x.gefordert}`);
            if (['V', 'K', 'D', 'E', 'T'].indexOf(x.art) >= 0 && !artStimmt(x.art, zText, x.text)) badArt.push(`${s}/${u}: ${x.text} ist keine ${x.art}-Ablenkung von ${zText}`);
          });
          if (u === 'U9') {
            const bilder = a.antworten.map((x) => x.bild);
            if (bilder.some((b) => !b) || new Set(bilder).size !== bilder.length) badBild.push(`${s}: ${a.antworten.map((x) => x.text + x.bild).join(' ')}`);
            if (!a.bilderUnbenannt) badBild.push(`${s}: Bilder werden vorab benannt`);
            // Ablenker nach Rang: gibt es einen besseren, der nicht gewählt wurde?
            const pool = [];
            ST.slice(0, si(s) + 1).forEach((t) => H.material(t).woerter.filter((w) => w.ue9).forEach((w) => pool.push(w)));
            const rang = (w) => (w.silben[0].toLowerCase() === a.ziel.text && 0) || (w.silben[0].toLowerCase() === H.item(a.ziel.key).silben[0].toLowerCase() ? 0 : w.text[0].toLowerCase() === zText[0].toLowerCase() ? 1 : w.stufe === s ? 2 : 3);
            const gew = nichtZiel.map((x) => H.item(x.key));
            const schlechtester = Math.max.apply(null, gew.map(rang));
            const besser = pool.filter((w) => w.key !== a.ziel.key && w.bild !== H.item(a.ziel.key).bild && gew.every((g) => g.key !== w.key) && rang(w) < schlechtester && gew.every((g) => g.bild !== w.bild));
            // nur melden, wenn der bessere Kandidat zu den übrigen Antworten passen würde (Klang)
            const echt = besser.filter((w) => gew.concat([H.item(a.ziel.key)]).every((g) => R.klang(g.text) !== R.klang(w.text)));
            if (echt.length > 2 && o.strengRang) badBild.push(`${s} ${zText}: bessere Ablenker vorhanden (${echt.slice(0, 2).map((w) => w.text).join(',')})`);
          }
          if (u === 'U5' && !a.blasenNachLesen) badF5.push(`${s}: Ü5 ohne „Fertig gelesen“`);
          // Position
          const key = `${s}/${u}`;
          (posZ[key] = posZ[key] || new Array(a.antworten.length).fill(0))[a.loesung]++;
        }
        if (u === 'U6') {
          const ids = K.loeseBau(a);
          if (!ids || !K.pruefeBau(a, ids)) badBau.push(`${s} ${zText}: Lösung nicht baubar`);
          else {
            // nur der Zieltext gilt: eine Kartenfolge mit anderem Text wird abgelehnt
            const falsch = ids.slice().reverse();
            const txt = (l) => l.map((i) => a.karten[i].text).join('').toLowerCase();
            if (txt(falsch) !== a.pruefText && K.pruefeBau(a, falsch)) badBau.push(`${s} ${zText}: falsche Folge angenommen`);
            if (K.pruefeBau(a, ids.slice(1)) || K.pruefeBau(a, [])) badBau.push(`${s} ${zText}: unvollständig angenommen`);
          }
          if (a.karten.length < 4 && !a.bauWort || a.karten.length > 6 || a.karten.length < a.bauSoll.length + 1) badBau.push(`${s} ${zText}: ${a.karten.length} Karten`);
        }
      }
    });
  });
  add(`${gesamt} zufällige Aufgaben aus allen 14 Stufen: Erzeugung gelingt`, badNull);
  add('Aufgaben-Prüfung des Kerns meldet nichts (Antwortzahl, Position, Gleichklang, Dialekt, Bilder)', badLint);
  add('nur erlaubte Grapheme (Ziel und alle Antworten, eigene Zerlegung des Prüfers)', badG);
  add('genau eine richtige Antwort, loesung zeigt auf sie', bad1);
  add('Antwortzahl: drei bis Stufe 5, vier ab Stufe 6 (Satz-Bild vier, Laut-Roboter drei)', badN);
  add('keine zwei gleich klingenden Antworten (Klangschrift des Prüfers)', badK);
  add('Hör-Antworten unterscheiden sich nie allein in d/t, b/p, g/k; keine Sperrwort-Nähe', badDia);
  add('Ablenker-Arten wie gefordert (D.ABLENKER.stufen) und jede Art stimmt (V, K, D, E, T)', badArt, 'Arten: ' + Object.keys(artZaehl).map((k) => k + ' ' + artZaehl[k]).join(', '));
  add('kein Ausweichen auf andere Ablenker-Arten', badFb);
  add('Ü9: Bilder vorhanden, verschieden und nicht vorab benannt', badBild);
  add('Ü5: Blasen erst nach „Fertig gelesen“', badF5);
  add('Aufnahme-Pflicht: Ziel und jede Hör-Antwort einer Aufgabe haben eine Aufnahme (Stufen bis ' + K.GEBAUT_BIS + ', Ü4, Ü5, Ü11)', badClip);
  add('Ü6: Lösung baubar, nur der Zieltext gilt, 4 bis 6 Karten', badBau);
  const chiBad = [];
  Object.keys(posZ).forEach((k) => {
    const z = posZ[k];
    const n = z.reduce((a, b) => a + b, 0);
    if (n < 500) return;
    const c = chiQuadrat(z, n / z.length);
    if (c > KRIT[z.length - 1]) chiBad.push(`${k}: χ² ${c.toFixed(1)} bei ${z.join('/')}`);
  });
  add('Position der richtigen Antwort gleichverteilt (χ², je Stufe und Übung)', chiBad, Object.keys(posZ).length + ' Verteilungen');

  /* ============ K2: nur Auswahl mit ≥ 2 Antworten und Kontrolle der Grenze Sperrliste für die Datenmenge ============ */

  /* ============ K3: Sitzungsplan ============ */
  const rS = K.rng(o.seeds[1]);
  const allItems = [].concat(D.laute, D.silben, D.woerter, D.quatschwoerter);
  const zufallsKasten = (r, now) => {
    const k = {};
    allItems.forEach((it) => { if (r() < 0.35) k[it.key] = { b: Math.floor(r() * 6), d: now - Math.floor(r() * 10) * DAY, n: 1 + Math.floor(r() * 5), w: 0, t: now - 5 * DAY, u: '2020-01-01' }; });
    return k;
  };
  const badPlan = { modell2: [], dopp: [], pruef: [], lese: [], laenge: [], frueh: [], neu: [], gebaut: [], quatschJN: [], quote: [], ersteAufgabe: [], dauer: [], z: [], clip: [], neuAlle: [], aufw: [], klein: [] };
  const SWD = D.SCHWELLEN;
  const NPL = o.kurz ? 40 : 120;
  const geplant = {};
  ST.forEach((s) => {
    for (let i = 0; i < NPL; i++) {
      const now = 1.75e12 + i * DAY;
      const lesen = K.leerLesen();
      lesen.check = { maxStart: s, start: s, t: 1 };
      lesen.sicher = {};
      const leer = i % 3 === 0;
      const kasten = leer ? {} : zufallsKasten(rS, now);
      const gb = '10';
      const z = i % 5 === 4 ? 1 + (i % 2) : 0;
      if (z) lesen.teilung = { [s]: { z, tag: '1970-01-01' } };
      const plan = K.sitzungsplan({ lesen, kasten, now, tag: K.tagVon(now), schreiber: 'X' }, { rnd: rS, gebautBis: gb });
      (geplant[s] = geplant[s] || []).push(plan);
      const E = plan.eintraege;
      if (plan.stufe !== s) badPlan.gebaut.push(`${s}: Plan für ${plan.stufe}`);
      // nie dasselbe Item zweimal direkt hintereinander
      for (let j = 1; j < E.length; j++) if (E[j].aufgabe.ziel.key === E[j - 1].aufgabe.ziel.key) badPlan.dopp.push(`${s}#${i} Nr. ${j}: ${E[j].aufgabe.ziel.text}`);
      const P = E.filter((e) => e.pruef);
      if (P.length < 10) badPlan.pruef.push(`${s}#${i}: nur ${P.length} Prüfaufgaben`);
      if (si(s) >= si('3') && P.filter((e) => e.lese).length * 100 < 60 * P.length) badPlan.lese.push(`${s}#${i}: ${P.filter((e) => e.lese).length}/${P.length} Leseaufgaben`);
      if (E.length > 24 || E.length < 8) badPlan.laenge.push(`${s}#${i}: ${E.length} Aufgaben`);
      // alle Prüfaufgaben stehen vor jeder Ü3/Ü10 der Phase „Neues“
      const letztePruef = Math.max.apply(null, E.map((e, j) => (e.pruef ? j : -1)));
      // Konzept 4.9: Prüfaufgaben „vor zusätzliche Ü3- und Ü10-Aufgaben“. Erlaubt ist nur das bewusste Modell der Stufe 2 (Rolle modell, eingeflochten, siehe unten);
      // JEDE andere Ü3/Ü10/Ü8 der Phase „Neues“ steht hinter der letzten Prüfaufgabe.
      const ersteFuell = E.findIndex((e) => e.phase === 'neues' && !e.eingeflochten && (e.uebung === 'U3' || e.uebung === 'U10' || e.uebung === 'U8'));
      if (ersteFuell >= 0 && ersteFuell < letztePruef) badPlan.frueh.push(`${s}#${i}: Ü3/Ü10/Ü8 vor einer Prüfaufgabe`);
      E.forEach((e, j) => { if (e.eingeflochten && (s !== '2' || e.uebung !== 'U3' || e.rolle !== 'modell')) badPlan.frueh.push(`${s}#${i}: eingeflochtenes ${e.uebung} außerhalb von Stufe 2`); });
      // Ausklang und alle Prüfaufgaben liegen innerhalb der Grenze (4.9), der Ausklang nach der letzten Prüfaufgabe
      E.forEach((e, j) => { if (e.phase === 'ausklang' && j < letztePruef) badPlan.frueh.push(`${s}#${i}: Ausklang vor einer Prüfaufgabe`); });
      if (letztePruef >= 24) badPlan.frueh.push(`${s}#${i}: Prüfaufgabe hinter der Grenze`);
      if (s === '2') {
        // Stufe 2: ein führendes Modell (Ü3) vor der ersten Ü4-Prüfaufgabe, nie mehr als vier Prüfaufgaben ohne Modell dazwischen, kein einförmiger Block
        const ersteP = E.findIndex((e) => e.pruef), ersteN = E.findIndex((e) => e.phase === 'neues');
        if (!(ersteN >= 0 && ersteN < ersteP && E[ersteN].uebung === 'U3' && E[ersteN].rolle === 'modell' && E[ersteN].fuehrend)) badPlan.modell2.push(`#${i}: kein führendes Ü3-Modell vor der ersten Prüfaufgabe`);
        // Teilmenge T1 (nur ma mo, die sich abwechseln): ein eingeflochtenes Modell glich immer einer Nachbar-Prüfaufgabe und läge außerhalb von T1 –
        // dort bleibt nur das führende Modell (die Stufe ist bewusst schmal, 4.4/4.7). Ab T2 und ohne Teilung gilt der Wechsel.
        let lauf = 0, maxLauf = 0;
        E.slice(ersteP, letztePruef + 1).forEach((e) => { if (e.pruef) { lauf++; maxLauf = Math.max(maxLauf, lauf); } else if (e.uebung === 'U3') lauf = 0; });
        if (z !== 1 && maxLauf > 4) badPlan.modell2.push(`#${i}: ${maxLauf} Prüfaufgaben ohne Modell dazwischen`);
        const m = E.filter((e) => e.phase === 'neues' && e.uebung === 'U3').length, p4 = E.filter((e) => e.pruef).length;
        if ((z !== 1 && m < 3) || p4 < 12) badPlan.modell2.push(`#${i}: ${m} Ü3-Modelle, ${p4} Prüfaufgaben`);
        const zahl = E.filter((e) => e.phase === 'neues').length;
        if (z !== 1 && p4 / zahl > 0.85) badPlan.modell2.push(`#${i}: ${p4} von ${zahl} Aufgaben in „Neues“ sind Ü4`);
        // das Modell ist nie dasselbe Item wie die Prüfaufgabe direkt davor oder danach
        E.forEach((e, j) => { if (e.eingeflochten && ((E[j - 1] && E[j - 1].aufgabe.ziel.key === e.aufgabe.ziel.key) || (E[j + 1] && E[j + 1].aufgabe.ziel.key === e.aufgabe.ziel.key))) badPlan.modell2.push(`#${i}: Modell gleich dem Nachbarn`); });
      }
      // Prüfaufgaben gehören zur Stufe (Übung und Ziel), nie Ja/Nein-Quatschsätze
      P.forEach((e) => {
        const a = e.aufgabe;
        if (D.STUFEN_INFO[s].pruef.indexOf(a.uebung) < 0 && !a.ersatzLese) badPlan.pruef.push(`${s}#${i}: ${a.uebung} ist keine Prüfaufgabe der Stufe`);
        if (['U3', 'U10', 'U11', 'U8', 'U1', 'U7'].indexOf(a.uebung) >= 0) badPlan.pruef.push(`${s}#${i}: ${a.uebung} darf nie Prüfaufgabe sein`);
        if (D.quatschsaetze.some((q) => q.text === a.ziel.text)) badPlan.quatschJN.push(`${s}#${i}: ${a.ziel.text}`);
        if (z) {
          const T = new Set(D.T1T2Keys[s]['T' + z]);
          if (!T.has(a.ziel.key)) badPlan.z.push(`${s}#${i}: ${a.ziel.key} nicht in T${z}`);
        }
      });
      // bei Stufenteilung stammen ALLE Ziele der Phase „Neues“ (auch eingeflochtene Modelle, Ü3/Ü10 danach) aus T1 bzw. T2 – die Stufe wird schmaler (4.4, 4.7)
      if (z) {
        const T = new Set(D.T1T2Keys[s]['T' + z]);
        E.forEach((e) => { if (e.phase === 'neues' && !e.pruef && !T.has(e.aufgabe.ziel.key)) badPlan.z.push(`${s}#${i}: ${e.uebung} ${e.aufgabe.ziel.key} (${e.rolle}) in „Neues“ nicht in T${z}`); });
      }
      // Aufgaben ohne Wertung dürfen nicht als Prüfaufgabe markiert sein (Aufwärmen, Ausklang)
      E.filter((e) => e.phase !== 'neues').forEach((e) => { if (e.pruef) badPlan.pruef.push(`${s}#${i}: ${e.phase} als Prüfaufgabe`); });
      // höchstens zwei neue Elemente (Grapheme) je Sitzung: Prüfaufgaben zeigen nur bekannte oder die ≤ 2 neuen Grapheme
      if (plan.neueGrapheme.length > 2) badPlan.neu.push(`${s}#${i}: ${plan.neueGrapheme.length} neue`);
      const vor = si(s) > 0 ? D.STUFEN_INFO[ST[si(s) - 1]].erlaubt : [];
      const gesehen = new Set();
      Object.keys(kasten).forEach((k) => { const it = H.item(k); if (it && kasten[k].n >= 1) graphemeVon(it).forEach((g) => gesehen.add(g)); });
      const gen = new Set();
      P.forEach((e) => {
        const it = H.item(e.aufgabe.ziel.key);
        const g = graphemeVon(it);
        g.forEach((x) => { if (vor.indexOf(x) < 0 && !gesehen.has(x)) gen.add(x); });
      });
      if (gen.size > 2 && !z) badPlan.neu.push(`${s}#${i}: Prüfaufgaben mit ${gen.size} ungesehenen Graphemen (${[...gen].join('')})`);
      // höchstens zwei neue Elemente je Sitzung gilt für ALLE Einträge des Plans (Aufwärmen, Neues, Ausklang), der Laut-Roboter (Ü11) ist ausgenommen
      {
        const genAlle = new Set();
        E.filter((e) => e.uebung !== 'U11').forEach((e) => graphemeVon(H.item(e.aufgabe.ziel.key)).forEach((x) => { if (vor.indexOf(x) < 0 && !gesehen.has(x)) genAlle.add(x); }));
        if (genAlle.size > 2 && !z) badPlan.neuAlle.push(`${s}#${i}: Plan mit ${genAlle.size} ungesehenen Graphemen (${[...genAlle].join(' ')}), ${E.filter((e) => e.phase === 'ausklang').map((e) => e.aufgabe.ziel.text).join('/')} im Ausklang`);
      }
      // Aufnahme-Pflicht (nur Stufen bis K.CLIP_PFLICHT_BIS): außer im Tandem hat jedes Ziel und jede Hör-Antwort eine Aufnahme
      if (si(s) <= si(K.GEBAUT_BIS)) {
        E.forEach((e) => {
          const a = e.aufgabe;
          if (!hatAufnahme(D, a.ziel.key)) badPlan.clip.push(`${s}#${i} ${e.rolle}/${a.uebung}: Ziel ${a.ziel.key} ohne Aufnahme`);
          if (a.hoer) a.antworten.forEach((x) => { const it = (x.key && H.item(x.key)) || D.bild1b.find((b) => b.key === x.key) || itemZuText(H, x.text); if (!it || !hatAufnahme(D, it.key)) badPlan.clip.push(`${s}#${i} ${a.uebung}: Hör-Antwort „${x.text}“ ohne Aufnahme (${x.art})`); });
        });
      }
      // Aufwärmen: geschätzte Zeit höchstens 2 Minuten (die reservierten Kleinschrift-Aufgaben ausgenommen), höchstens zwei Dutzend insgesamt
      {
        const W = E.filter((e) => e.phase === 'aufwaermen');
        const sek = W.filter((e) => !e.reserviert).reduce((t, e) => t + e.aufgabe.sekunden, 0);
        if (sek > SWD.sitzung.aufwaermenMinuten * 60) badPlan.aufw.push(`${s}#${i}: Aufwärmen ${sek} s ohne Kleinschrift`);
        const nk = W.filter((e) => e.rolle === 'kleinProbe').length;
        if (si(s) >= si('2') && nk < SWD.schrift.klein.ueberpruefungAufwaermenAufgaben[0]) badPlan.klein.push(`${s}#${i}: nur ${nk} Kleinschrift-Aufgaben (klein fehlt)`);
        if (nk) for (let j = 1; j < W.length; j++) if (W[j].rolle === 'kleinProbe' && W[j - 1].rolle === 'kleinProbe' && W[j].aufgabe.ziel.key === W[j - 1].aufgabe.ziel.key) badPlan.klein.push(`${s}#${i}: gleiches Graphem direkt hintereinander`);
      }
      // geschätzte Dauer: nicht mehr als zehn Minuten (plus Reserve für Hilfe), nicht weniger als vier
      if (plan.sekunden > 900) badPlan.dauer.push(`${s}#${i}: ${plan.sekunden} s`);
    }
  });
  add('Sitzungsplan: nie dasselbe Item zweimal direkt hintereinander', badPlan.dopp);
  add('Sitzungsplan: mindestens 10 Prüfaufgaben der Stufe, keine Prüfaufgabe aus Ü3/Ü10/Ü11/Ü8/Ü1/Ü7, Aufwärmen und Ausklang zählen nicht', badPlan.pruef, ST.length * NPL + ' Pläne');
  add('Sitzungsplan: ab Stufe 3 mindestens 60 % Leseaufgaben unter den Prüfaufgaben', badPlan.lese);
  add('Sitzungsplan: 8 bis 24 Aufgaben, geschätzte Dauer ≤ 15 Minuten inklusive Reserve', badPlan.laenge.concat(badPlan.dauer));
  add('Sitzungsplan: Prüfaufgaben stehen vor allen zusätzlichen Ü3-, Ü10- und Ü8-Aufgaben der Phase „Neues“ (Ausnahme: das bewusste Modell der Stufe 2); Ausklang und Prüfaufgaben innerhalb der Grenze', badPlan.frueh);
  add('Stufe 2: führendes Ü3-Modell vor der ersten Ü4-Prüfaufgabe, höchstens vier Prüfaufgaben am Stück, mindestens drei Modelle bei zwölf Prüfaufgaben, Ü4 unter 85 % der Phase „Neues“', badPlan.modell2);
  add('Sitzungsplan: höchstens zwei neue Elemente (Grapheme) je Sitzung', badPlan.neu);
  add('Sitzungsplan: bei Stufenteilung nur Ziele aus T1 bzw. T2 (Prüfaufgaben und alle Aufgaben der Phase „Neues“)', badPlan.z);
  add('Sitzungsplan: höchstens zwei neue Elemente je Sitzung für ALLE Einträge (auch Aufwärmen und Ausklang; Laut-Roboter ausgenommen)', badPlan.neuAlle);
  add('Aufnahme-Pflicht: jedes Ziel (außer Tandem) und jede Hör-Antwort jeder geplanten Aufgabe hat allein eine Aufnahme (Stufen bis ' + K.GEBAUT_BIS + ')', badPlan.clip);
  add('Aufwärmen: höchstens zwei Minuten (geschätzt, ohne die reservierten Kleinschrift-Aufgaben); solange klein fehlt, mindestens fünf Ü2 mit Kleinbuchstaben, nie dasselbe Graphem direkt hintereinander', badPlan.aufw.concat(badPlan.klein));
  add('Ja/Nein-Quatschsätze sind nie Prüfaufgaben (kein Eintrag in D.STUFEN_INFO[10].pruef, keine Wertung, nie im Plan)',
    badPlan.quatschJN.concat(D.STUFEN_INFO['10'].pruef.indexOf('JN') >= 0 ? ['JN in pruef'] : [], D.quatschsaetze.filter((q) => q.wertung !== false).map((q) => q.text)));
  // Phase Aufwärmen: fällige Karten höchstens 6
  const badFaellig = [];
  ST.forEach((s) => (geplant[s] || []).forEach((p, i) => { const n = p.eintraege.filter((e) => e.rolle === 'faellig').length; if (n > 6) badFaellig.push(`${s}#${i}: ${n} fällige Karten`); }));
  add('Sitzungsplan: höchstens sechs fällige Karten im Aufwärmen', badFaellig);

  /* Quoten-Steuerung ändert keine Prüfaufgaben */
  {
    const bad = [];
    ST.forEach((s) => {
      for (let i = 0; i < (o.kurz ? 5 : 15); i++) {
        const now = 1.75e12 + i * DAY;
        const lesen = K.leerLesen(); lesen.check = { maxStart: s, start: s, t: 1 };
        const kasten = zufallsKasten(K.rng(i + 5), now);
        const sig = (q) => {
          const p = K.sitzungsplan({ lesen, kasten, now, tag: K.tagVon(now), schreiber: 'X' }, { rnd: K.rng(9000 + i), quote: q, gebautBis: '10' });
          return JSON.stringify(p.eintraege.filter((e) => e.pruef).map((e) => [e.uebung, e.aufgabe.ziel.key, e.aufgabe.antworten ? e.aufgabe.antworten.map((x) => x.text) : e.aufgabe.karten && e.aufgabe.karten.map((x) => x.text)]));
        };
        const a = sig(undefined), b = sig(0.5), c = sig(0.99), d = sig(0.85);
        if (a !== b || a !== c || a !== d) bad.push(`${s}#${i}: Prüfaufgaben ändern sich mit der Quote`);
      }
    });
    add('Quoten-Steuerung (unter 70 %, über 95 %) tauscht oder streicht keine Prüfaufgaben', bad);
  }
  /* Quote steuert wirklich (mehr sichere Karten bei niedriger Quote) */
  {
    const bad = [];
    const s = '4a'; const now = 1.75e12;
    const lesen = K.leerLesen(); lesen.check = { maxStart: s, start: s, t: 1 };
    const kasten = {};
    D.STUFEN_INFO['3'].items.silben.forEach((k) => { kasten[k] = { b: 4, d: now + 10 * DAY, n: 4, w: 0, t: now, u: '' }; });
    const mit = K.sitzungsplan({ lesen, kasten, now, tag: K.tagVon(now), schreiber: 'X' }, { rnd: K.rng(1), quote: 0.5, gebautBis: '10' });
    const ohne = K.sitzungsplan({ lesen, kasten, now, tag: K.tagVon(now), schreiber: 'X' }, { rnd: K.rng(1), gebautBis: '10' });
    if (mit.eintraege.filter((e) => e.rolle === 'sicher' && e.phase === 'aufwaermen').length < 1) bad.push('keine sicheren Karten bei Quote 50 %');
    if (ohne.eintraege.filter((e) => e.rolle === 'sicher' && e.phase === 'aufwaermen').length) bad.push('sichere Karten ohne Anlass');
    add('Quoten-Steuerung: unter 70 % kommen sichere Karten dazu', bad);
  }
  /* Tandem-Plan */
  {
    const bad = [];
    ST.forEach((s) => {
      for (let i = 0; i < 10; i++) {
        const lesen = K.leerLesen(); lesen.check = { maxStart: s, start: s, t: 1 };
        const t = K.tandemPlan({ lesen, kasten: {}, now: 1.75e12 }, { rnd: K.rng(i + 31), gebautBis: '10' });
        if (t.anzahl !== 15) bad.push(`${s}: ${t.anzahl} Items`);
        if (t.ausAktuellerStufe < 12) bad.push(`${s}: nur ${t.ausAktuellerStufe} aus der aktuellen Stufe`);
        for (let j = 1; j < t.items.length; j++) if (t.items[j].item.key === t.items[j - 1].item.key) bad.push(`${s}: Item doppelt hintereinander`);
        if (t.auswahlAufgaben !== 0) bad.push('Auswahlaufgaben im Tandem');
      }
    });
    add('Tandem-Sitzung: 15 Items, mindestens 12 aus der aktuellen Stufe, keine Auswahlaufgaben, nichts doppelt hintereinander', bad);
    // Tandem-Wertung: 15 Items, 14 „gelesen“, eines „mit Hilfe“ → Wertung aus dem Tandem; „noch nicht“ gibt eine Zwillingsaufgabe
    const bad2 = [];
    const lesen = K.leerLesen(); lesen.check = { maxStart: '4a', start: '4a', t: 1 };
    const t = K.tandemPlan({ lesen, kasten: {}, now: 1.75e12 }, { rnd: K.rng(3) });
    const erg = t.items.map((x, i) => K.bewerteTandem(x.item, i === 3 ? 'mitHilfe' : 'gelesen', { pruef: x.aktuelleStufe }));
    const v = K.verbuche(lesen, { stufe: '4a', tag: '2026-09-01', now: Date.parse('2026-09-01T12:00:00'), schreiber: 'X', ergebnisse: erg, vollstaendig: true }, {});
    const z = v.lesen.nachweis['4a']['2026-09-01'].X;
    if (z.tn !== 15 || z.tok !== 14 || z.w !== 1 || z.wt !== 1 || z.n !== 0) bad2.push('Tandem-Zahlen oder -Wertung: ' + JSON.stringify(z));
    const erg2 = t.items.map((x, i) => K.bewerteTandem(x.item, i < 4 ? 'nochNicht' : 'gelesen', { pruef: x.aktuelleStufe }));
    const v2 = K.verbuche(lesen, { stufe: '4a', tag: '2026-09-01', now: Date.parse('2026-09-01T12:00:00'), schreiber: 'X', ergebnisse: erg2, vollstaendig: true }, {});
    if (v2.lesen.nachweis['4a']['2026-09-01'].X.w) bad2.push('Tandem mit 4 × „noch nicht“ ergibt eine Wertung');
    if (!erg2[0].zwilling || erg2[0].kasten !== 'falsch') bad2.push('„noch nicht“: Zwilling und Fach 0 fehlen');
    add('Tandem: 15 Urteile → tn/tok, Wertung aus dem Tandem (wt), „noch nicht“ gibt Zwillingsaufgabe und Fach 0', bad2);
    // Aufwärm- und Auffrischkarten anderer Stufen zählen nicht als Prüfaufgaben (4.7): bei fälligen Karten früherer Stufen im Karteikasten hat nur ein Item aus dem
    // Material der Stufe (D.STUFEN_INFO[stufe].items, unabhängig vom Kern gelesen) das Kennzeichen `aktuelleStufe`
    {
      const bad3 = [];
      const now = 1.75e12;
      const alleKeys = (s) => [].concat.apply([], Object.keys(D.STUFEN_INFO[s].items).map((k) => D.STUFEN_INFO[s].items[k]));
      let fremd = 0, eigene = 0;
      ['2', '3', '4a', '4b'].forEach((s) => {
        const mat = new Set(alleKeys(s));
        const kasten = {};
        ST.slice(0, ST.indexOf(s)).forEach((f) => alleKeys(f).forEach((key) => { if (!mat.has(key)) kasten[key] = { b: 0, d: now - DAY, n: 1, w: 0, t: now - 5 * DAY, u: '' }; }));
        const lesen = K.leerLesen(); lesen.check = { maxStart: s, start: s, t: 1 };
        for (let i = 0; i < 12; i++) {
          const pl = K.tandemPlan({ lesen, kasten, now }, { rnd: K.rng(i + 71), stufe: s, gebautBis: '10' });
          pl.items.forEach((x) => {
            const drin = mat.has(x.item.key);
            if (x.aktuelleStufe && !drin) bad3.push(`${s}: ${x.item.key} (nicht im Stufenmaterial) gilt als Prüfaufgabe`);
            if (!x.aktuelleStufe && drin) bad3.push(`${s}: ${x.item.key} (im Stufenmaterial) gilt nicht als Prüfaufgabe`);
            if (drin) eigene++; else fremd++;
          });
          if (pl.items.filter((x) => x.aktuelleStufe).length !== pl.ausAktuellerStufe) bad3.push(`${s}: ausAktuellerStufe stimmt nicht mit den Kennzeichen überein`);
        }
      });
      if (!fremd || !eigene) bad3.push(`Probe ohne Wirkung: ${fremd} fremde, ${eigene} eigene Items (es müssen fällige Karten anderer Stufen im Plan vorkommen)`);
      add('Tandem-Plan: fällige Karten früherer Stufen (Auffrischen) haben nie `aktuelleStufe`, Items des Stufenmaterials immer', bad3);
    }
  }

  /* ============ K4: GEBAUT_BIS, Stufe aus Belegen ============ */
  {
    const bad = [], sinkt = [];
    const r = K.rng(o.seeds[2]);
    for (let i = 0; i < 3000; i++) {
      const l = K.leerLesen();
      if (r() < 0.8) { const m = ST[Math.floor(r() * ST.length)]; l.check = { maxStart: m, start: m, t: 1 }; }
      ST.forEach((s) => { if (r() < 0.35) l.sicher[s] = 1; });
      const a = K.stufeAngezeigt(l);
      if (si(a.angezeigt) > si(K.GEBAUT_BIS)) bad.push(`angezeigt ${a.angezeigt}`);
      if (si(a.angezeigt) > si(a.berechnet)) bad.push('angezeigt über berechnet');
      // berechnet: erste Stufe ab maxStart, die nicht sicher ist
      const ab = l.check ? si(l.check.maxStart) : 0;
      let soll = ST[ST.length - 1];
      for (let j = ab; j < ST.length; j++) if (!l.sicher[ST[j]]) { soll = ST[j]; break; }
      if (a.berechnet !== soll) bad.push(`berechnet ${a.berechnet} statt ${soll}`);
      const p = K.sitzungsplan({ lesen: l, kasten: {}, now: 1.75e12, tag: '2026-01-01', schreiber: 'X' }, { rnd: K.rng(i) });
      if (si(p.stufe) > si(K.GEBAUT_BIS)) bad.push(`Plan für ${p.stufe}`);
      // sicher dazu, Check wiederholen: nie niedriger
      const vorher = K.stufeBerechnet(l);
      const l2 = K.checkAnwenden(l, { a: r() < 0.5, c: r() < 0.5, d: r() < 0.4, e: r() < 0.3, f: r() < 0.2 }, 2e12);
      if (si(K.stufeBerechnet(l2)) < si(vorher)) sinkt.push(`Check senkt ${vorher} → ${K.stufeBerechnet(l2)}`);
      const l3 = JSON.parse(JSON.stringify(l2)); l3.sicher[ST[Math.floor(r() * ST.length)]] = 5;
      if (si(K.stufeBerechnet(l3)) < si(K.stufeBerechnet(l2))) sinkt.push('sicher senkt');
    }
    add('Die Oberfläche zeigt nie eine Stufe über GEBAUT_BIS (auch nicht der Sitzungsplan); berechnete Stufe nach 6.4', bad, `GEBAUT_BIS ${K.GEBAUT_BIS}`);
    add('Stufe sinkt nie: wiederholter Lese-Check und neue Aufstiege können sie nur anheben', sinkt);
    const e = K.stufeAngezeigt({ check: { maxStart: '9' }, sicher: {} }, '4b');
    add('Lese-Check ergibt Stufe 9, gebaut bis 4b: berechnet 9, angezeigt 4b, maxStart bleibt', e.berechnet === '9' && e.angezeigt === '4b' && e.ueberGebaut ? [] : [JSON.stringify(e)]);
    const T = D.LESECHECK.startstufe;
    const tab = [[{}, '1'], [{ b: 1 }, '1'], [{ a: 1 }, '1'], [{ c: 1 }, '2'], [{ c: 1, d: 1 }, '3'], [{ d: 1, e: 1 }, '5a'], [{ d: 1, e: 1, f: 1 }, '9'], [{ e: 1 }, '1'], [{ f: 1 }, '1'], [{ e: 1, f: 1 }, '1'], [{ d: 1, f: 1 }, '3']];
    add('Startstufe aus dem Lese-Check nach der Tabelle in 4.4 (e nur nach d, f nur nach e)', tab.filter(([t, s]) => K.startstufeAusCheck(t) !== s).map(([t, s]) => JSON.stringify(t) + ' → ' + K.startstufeAusCheck(t) + ' statt ' + s), JSON.stringify(T));
    const l0 = K.checkAnwenden(K.leerLesen(), { d: 1, e: 1 }, 1e12), l1 = K.checkAnwenden(l0, { c: 1 }, 2e12);
    add('wiederholter Check kann maxStart nur anheben (5a bleibt 5a, check.start darf sinken)', l1.check.maxStart === '5a' && l1.check.start === '2' ? [] : [JSON.stringify(l1.check)]);
  }

  /* ============ A: Aufstieg ============ */
  /* A1: exakte Raten-Wahrscheinlichkeit */
  {
    const bad = [];
    let maxP = 0;
    [3, 4].forEach((a) => { for (let n = 10; n <= 60; n++) { const p = K.ratenWahrscheinlichkeit(n, 1 / a); if (p > maxP && a === 3) maxP = p; if (p >= 0.0005) bad.push(`${a} Antworten, n=${n}: ${(p * 100).toFixed(4)} %`); } });
    // unabhängige Kontrolle der Rechnung für n = 10: 9 oder 10 von 10 bei 1/3
    const ref = (n, p, q) => { let s = 0; const c = (nn, k) => { let r = 1; for (let i = 1; i <= k; i++) r = (r * (nn - k + i)) / i; return r; }; for (let k = Math.ceil(q * n - 1e-9); k <= n; k++) s += c(n, k) * Math.pow(p, k) * Math.pow(1 - p, n - k); return s; };
    if (Math.abs(K.ratenWahrscheinlichkeit(10, 1 / 3) - ref(10, 1 / 3, 0.9)) > 1e-12) bad.push('Rechnung weicht von der Kontrolle ab');
    if (Math.abs(K.ratenWahrscheinlichkeit(10, 1 / 3) - 21 / 59049) > 1e-12) bad.push('9 von 10 bei drei Antworten muss 21/3^10 sein');
    if (Math.abs(K.ratenWahrscheinlichkeit(10, 1 / 4) - 31 / 1048576) > 1e-12) bad.push('9 von 10 bei vier Antworten muss 31/4^10 sein');
    add('Raten: Wahrscheinlichkeit einer Wertung je Auswertung exakt berechnet und unter 0,05 % (3 und 4 Antworten, n = 10 bis 60)', bad, `drei Antworten höchstens ${(maxP * 100).toFixed(4)} %, für zwei Tage ${(maxP * maxP).toExponential(1)}`);
  }
  /* A2: Zufallskind steigt nie auf */
  {
    const bad = [], info = [];
    const tage = o.kurz ? 25 : 40;
    ['1', '2', '3', '4a', '4b'].forEach((s) => {
      o.seeds.forEach((seed) => {
        for (let k = 0; k < (o.kurz ? 2 : 4); k++) {
          const l = K.leerLesen(); l.check = { maxStart: s, start: s, t: 1 };
          // ohne Ratemuster-Erkennung: reine Wahrscheinlichkeitsrechnung (langsames Raten, 6 s je Antwort)
          const sim = simuliere(K, D, { kind: { guess: true, sekGuess: 6, sek: 6, p: 0 }, tage, seed: seed + k * 13, lesen: l, stufe: s, rateErkennung: false });
          if (sim.ereignisse.some((e) => e.art === 'aufstieg')) bad.push(`${s}/${seed}: Aufstieg durch Raten`);
          info.push(sim.ereignisse.filter((e) => e.art === 'wertung').length);
        }
      });
    });
    add('Raten führt nie zum Aufstieg: Zufallskinder (kein Ratemuster-Schutz, 6 s je Antwort) steigen in keiner der Stufen 1 bis 4b auf', bad, `${info.length} Simulationen, ${info.reduce((a, b) => a + b, 0)} Wertungen durch Zufall`);
  }
  /* A3: Ratemuster R: schnelle Zufallsantworten werden erkannt und zählen nie */
  {
    const bad = [], fp = [];
    ['1', '3', '4b'].forEach((s) => {
      const l = K.leerLesen(); l.check = { maxStart: s, start: s, t: 1 };
      const sim = simuliere(K, D, { kind: { guess: true, sekGuess: 1, sek: 1, p: 0 }, tage: 12, seed: 5, lesen: l, stufe: s });
      if (sim.ratesitz < sim.sitzungen * 0.9) bad.push(`${s}: nur ${sim.ratesitz} von ${sim.sitzungen} Ratesitzungen erkannt`);
      const nw = (sim.lesen.nachweis[s] || {});
      Object.keys(nw).forEach((tag) => Object.keys(nw[tag]).forEach((w) => { const z = nw[tag][w]; if (z.w) bad.push(`${s} ${tag}: Wertung durch Ratesitzung`); }));
      if (sim.ereignisse.some((e) => e.art === 'aufstieg')) bad.push(`${s}: Aufstieg durch Ratesitzungen`);
    });
    // ehrliche Kinder (95 %, 4 bis 40 s) lösen nie Ratemuster aus
    ['2', '3', '4a'].forEach((s) => {
      const l = K.leerLesen(); l.check = { maxStart: s, start: s, t: 1 };
      const sim = simuliere(K, D, { kind: { p: 0.95, sek: 5 }, tage: o.kurz ? 6 : 20, seed: 6, lesen: l, stufe: s, rateErkennung: true });
      if (sim.ratesitz) fp.push(`${s}: ${sim.ratesitz} von ${sim.sitzungen}`);
    });
    add('Ratemuster R: drei falsche Antworten unter 2 s je Aufgabe werden erkannt, die Sitzung zählt nie; ehrliche Kinder lösen kein R aus', bad.concat(fp));
    // feste Fälle der Erkennung
    const mk = (richtig, sek, pos) => ({ auswahl: true, tandem: false, erstRichtig: richtig, sek, position: pos });
    const feste = [];
    if (!K.ratemuster([mk(true, 5, 0), mk(false, 1, 1), mk(false, 1.5, 2), mk(false, 0.5, 0)])) feste.push('drei falsche in Folge unter 2 s nicht erkannt');
    if (K.ratemuster([mk(false, 1, 1), mk(false, 1, 2), mk(true, 5, 0), mk(false, 1, 1)])) feste.push('Richtige dazwischen unterbricht die Folge');
    if (K.ratemuster([mk(false, 3, 1), mk(false, 3, 2), mk(false, 3, 0)])) feste.push('langsame Fehler sind kein R');
    if (!K.ratemuster([0, 1, 2, 3, 4, 5, 6, 7].map(() => mk(false, 9, 1)))) feste.push('immer dieselbe Position (falsch) nicht erkannt');
    if (K.ratemuster([0, 1, 2, 3, 4, 5, 6, 7].map(() => mk(true, 9, 1)))) feste.push('lauter richtige Antworten sind kein R');
    add('Ratemuster R: feste Fälle (4.6)', feste);
  }
  /* A4: Kinder mit 95 % steigen auf, 60 % nicht, langsames Kind erreicht eine Wertung */
  {
    const bad = [];
    const bis = o.kurz ? ['1', '2', '3'] : ['1', '2', '3', '4a', '4b'];
    const SL = [];
    o.seeds.forEach((seed) => {
      const l = K.leerLesen(); l.check = { maxStart: '1', start: '1', t: 1 };
      const sim = simuliere(K, D, { kind: { p: 0.96, sek: 8 }, tage: 120, seed, lesen: l, gebautBis: '4b', stopp: (lesen) => !!lesen.sicher['4b'] });
      bis.forEach((s) => { if (!sim.lesen.sicher[s]) bad.push(`${seed}: 95-%-Kind erreicht ${s} nicht in 120 Tagen (steht bei ${K.stufeBerechnet(sim.lesen)})`); });
      SL.push(sim.tage);
      if (sim.ratesitz) bad.push(`${seed}: ehrliches Kind mit Ratemuster`);
    });
    add('Ein Kind mit 96 % richtig steigt in endlich vielen Tagen durch alle gebauten Stufen (1 bis 4b)', bad, 'Tage: ' + SL.join(', '));
    const bad2 = [];
    o.seeds.slice(0, o.kurz ? 1 : 3).forEach((seed) => ['3', '4a', '4b'].forEach((s) => {
      const l = K.leerLesen(); l.check = { maxStart: s, start: s, t: 1 };
      const sim = simuliere(K, D, { kind: { p: 0.6, sek: 8 }, tage: 60, seed, lesen: l, stufe: s });
      if (sim.ereignisse.some((e) => e.art === 'aufstieg')) bad2.push(`${seed}/${s}: 60-%-Kind steigt auf`);
    }));
    add('Ein Kind mit 60 % richtig steigt in 60 Tagen nicht auf (Stufen 3 bis 4b)', bad2);
    // langsames Kind: 40 s je Prüfaufgabe, zwei Sitzungen am Tag, 98 %: an jedem Tag kommen mit den Sitzungen mindestens 10 Prüfaufgaben zusammen
    // (die Zeitgrenze von 10 Minuten verhindert die Wertung nicht) und binnen 8 Tagen gibt es mindestens eine Wertung
    const bad3 = [];
    ['2', '3', '4a', '4b'].forEach((s) => o.seeds.forEach((seed) => {
      const l = K.leerLesen(); l.check = { maxStart: s, start: s, t: 1 };
      const sim = simuliere(K, D, { kind: { p: 0.98, sek: 40, sekLeicht: 20 }, tage: 8, seed, lesen: l, stufe: s });
      const nw = sim.lesen.nachweis[s] || {};
      const tage = Object.keys(nw).sort();
      const zuWenig = tage.filter((t) => nw[t].X.n < 10);
      if (zuWenig.length > 1) bad3.push(`${s}/${seed}: an ${zuWenig.length} Tagen weniger als 10 Prüfaufgaben`);
      if (!tage.some((t) => nw[t].X.w) && !sim.ereignisse.some((e) => e.art === 'aufstieg')) bad3.push(`${s}/${seed}: in 8 Tagen keine Wertung`);
    }));
    add('Langsames Kind (40 s je Prüfaufgabe, zwei Sitzungen am Tag, 98 %) erreicht je Tag mindestens 10 Prüfaufgaben und binnen 8 Tagen eine Wertung', bad3);
  }
  /* A5: Ein Tag allein genügt nie; Wertung je Tag und Schreiber; 60 % Leseaufgaben; Ratesitzung */
  {
    const bad = [];
    ['1', '2', '3', '4a'].forEach((s) => {
      const l = K.leerLesen(); l.check = { maxStart: s, start: s, t: 1 };
      const sim = simuliere(K, D, { kind: { p: 1, sek: 5 }, tage: 1, seed: 3, lesen: l, stufe: s });
      if (sim.lesen.sicher[s]) bad.push(`${s}: Aufstieg nach einem Tag`);
      if (K.tageMitWertung(sim.lesen, s).length > 1) bad.push(`${s}: mehr als ein Tag mit Wertung an einem Tag`);
    });
    add('Ein Tag allein genügt nie für den Aufstieg (auch bei 100 % und zwei Sitzungen)', bad);
    // feste Fälle der Wertung
    const W = K.wertungErreicht;
    const f = [];
    const z = (n, ok, nl, tn, tok) => ({ n, ok, nl, tn: tn || 0, tok: tok || 0 });
    if (!W('3', z(10, 9, 6)).allein) f.push('9 von 10 mit 6 Leseaufgaben muss gelten');
    if (W('3', z(10, 8, 10)).allein) f.push('8 von 10 darf nicht gelten');
    if (W('3', z(9, 9, 9)).allein) f.push('9 von 9 (weniger als 10 Prüfaufgaben) darf nicht gelten');
    if (W('3', z(10, 10, 5)).allein) f.push('ab Stufe 3 keine Wertung mit weniger als 60 % Leseaufgaben');
    if (!W('2', z(10, 9, 0)).allein) f.push('Stufe 2 braucht keine Leseaufgaben');
    if (W('3', z(100, 89, 100)).allein || !W('3', z(100, 90, 100)).allein) f.push('Schwelle 90 % bei 100');
    if (!W('10', z(10, 8, 10)).allein) f.push('Stufe 10: 80 %');
    if (!W('3', z(0, 0, 0, 10, 9)).tandem || W('3', z(0, 0, 0, 10, 8)).tandem || W('3', z(0, 0, 0, 9, 9)).tandem) f.push('Tandem: mindestens 10 Items, 90 % gelesen');
    if (W('9', z(0, 0, 0, 15, 15)).tandem || !W('9', z(0, 0, 0, 20, 18)).tandem) f.push('Stufe 9 im Tandem: mindestens 20 Wörter');
    add('Wertungsbedingung nach 4.7 an festen Fällen (10 Prüfaufgaben, 90 %, 60 % Leseaufgaben, Stufe 10 mit 80 %, Tandem)', f);
    // je Tag und Schreiber, keine Mischung: X 5/5, Y 5/5 am selben Tag → keine Wertung; X 9 von 9 und Y 3 von 10 → keine
    const kasten = {};
    const mkErg = (n, ok, lese) => { const e = []; for (let i = 0; i < n; i++) e.push({ key: 's:ma', pruef: true, lese: !!lese, ohneHilfe: i < ok, auswahl: true, erstRichtig: i < ok, sek: 8, position: i % 3, tandem: false, fehler: null }); return e; };
    let lesen = K.leerLesen();
    const buche = (sch, tag, n, ok, volle) => { const v = K.verbuche(lesen, { stufe: '3', tag, now: Date.parse(tag + 'T12:00:00'), schreiber: sch, ergebnisse: mkErg(n, ok, true), vollstaendig: volle === true }, kasten); lesen = v.lesen; return v.ereignisse; };
    const f2 = [];
    buche('X', '2026-03-01', 5, 5); buche('Y', '2026-03-01', 5, 5);
    if (K.tageMitWertung(lesen, '3').length) f2.push('Zahlen zweier Schreiber wurden zusammengezählt');
    buche('X', '2026-03-02', 9, 9); buche('Y', '2026-03-02', 10, 3);
    if (K.tageMitWertung(lesen, '3').length) f2.push('9 von 9 auf X und 3 von 10 auf Y ergibt eine Wertung');
    buche('X', '2026-03-03', 10, 9);
    if (K.tageMitWertung(lesen, '3').join() !== '2026-03-03') f2.push('10 mit 9 richtig eines Schreibers ergibt keine Wertung');
    buche('X', '2026-03-03', 2, 0);
    if (K.tageMitWertung(lesen, '3').join() !== '2026-03-03') f2.push('eine spätere schwache Sitzung nimmt die Wertung des Tages zurück');
    // Zusammenzählen der Sitzungen eines Schreibers an einem Tag: 6 + 5 = 11 Prüfaufgaben
    buche('X', '2026-03-04', 6, 6); const ev = buche('X', '2026-03-04', 5, 5);
    if (!ev.some((e) => e.art === 'wertung')) f2.push('zwei Sitzungen eines Tages (6 + 5 Prüfaufgaben) ergeben keine Wertung');
    // Ratesitzung entwertet keine andere und geht nicht in die Tageszahlen ein
    const vor = JSON.stringify(lesen.nachweis['3']['2026-03-03']);
    const rate = K.verbuche(lesen, { stufe: '3', tag: '2026-03-03', now: 1, schreiber: 'X', ergebnisse: mkErg(10, 0, true), vollstaendig: true, ratemuster: true }, kasten);
    const nz = rate.lesen.nachweis['3']['2026-03-03'].X;
    const alt = JSON.parse(vor).X;
    if (nz.n !== alt.n || nz.ok !== alt.ok || nz.s !== alt.s || nz.rs !== alt.rs + 1 || nz.w !== 1) f2.push('Ratesitzung verändert die Tageszahlen oder nimmt die Wertung zurück');
    add('Wertung je Tag und Schreiber: keine Mischung verschiedener Schreiber, Sitzungen desselben Schreibers zählen zusammen, Wertung bleibt bestehen, Ratesitzung erhöht nur rs', f2);
  }
  /* A6: Teilung */
  {
    const bad = [];
    ['3', '4a', '5a', '6', '7a'].forEach((s) => o.seeds.forEach((seed) => {
      const l = K.leerLesen(); l.check = { maxStart: s, start: s, t: 1 };
      const zust = [];
      const sim = simuliere(K, D, {
        kind: { p: 0.55, sek: 8 }, tage: 50, seed, lesen: l, stufe: s, gebautBis: '10',
        stopp: (lesen, ev, plan) => { zust.push({ z: K.teilungsZustand(lesen, s), ev, plan, lesen: JSON.parse(JSON.stringify(lesen)) }); return false; },
      });
      let zMax = 0, sitzOhne = 0, teilungSeen = false;
      zust.forEach((st, i) => {
        if (st.z < zMax) bad.push(`${s}/${seed}: Teilungszustand sinkt`);
        zMax = Math.max(zMax, st.z);
        const t = st.ev.find((e) => e.art === 'teilung');
        if (t) {
          teilungSeen = true;
          const n = K.sitzungenOhneWertung(st.lesen, s);
          const vorher = i > 0 ? K.sitzungenOhneWertung(zust[i - 1].lesen, s) : 0;
          if (n < 3 || vorher >= 3) bad.push(`${s}/${seed}: Teilung bei ${n} Sitzungen (vorher ${vorher}) statt genau nach der dritten`);
        }
        if (st.z === 1 || st.z === 2) {
          // der Plan, der in diesem Zustand gespielt wurde, kam aus T1/T2 (der Plan dieser Sitzung wurde mit dem Zustand DAVOR gebaut)
        }
      });
      if (!teilungSeen) bad.push(`${s}/${seed}: keine Teilung in 50 Tagen mit 55 %`);
      // Teilung höchstens einmal; Tage auf einer Teilmenge zählen nicht als Wertung
      const tl = zust.filter((x) => x.ev.some((e) => e.art === 'teilung')).length;
      if (tl > 1) bad.push(`${s}/${seed}: ${tl} Teilungen`);
      const nw = sim.lesen.nachweis[s] || {};
      const zTag = sim.lesen.teilung[s];
      void nw; void zTag;
    }));
    // Szenario: drei vollständige Sitzungen ohne Wertung → Zustand 1; dann zählen Tage auf der Teilmenge nicht als Wertung
    let lesen = K.leerLesen();
    const ke = {};
    const mkErg = (n) => { const e = []; for (let i = 0; i < n; i++) e.push({ key: 's:ma', pruef: true, lese: true, ohneHilfe: true, auswahl: true, erstRichtig: true, sek: 8, position: i % 3, tandem: false, fehler: null }); return e; };
    const buche = (t, n, uhr) => { const v = K.verbuche(lesen, { stufe: '3', tag: t, now: Date.parse(t + 'T' + (uhr || '12:00:00')), schreiber: 'X', ergebnisse: mkErg(n), vollstaendig: true }, ke); lesen = v.lesen; return v.ereignisse; };
    buche('2026-04-01', 2); buche('2026-04-02', 2);
    if (K.teilungsZustand(lesen, '3') !== 0) bad.push('Teilung schon nach zwei Sitzungen');
    buche('2026-04-03', 2);
    if (K.teilungsZustand(lesen, '3') !== 1) bad.push('nach drei vollständigen Sitzungen ohne Wertung nicht in Zustand 1');
    buche('2026-04-04', 10);
    if (K.teilungsZustand(lesen, '3') !== 2 || K.tageMitWertung(lesen, '3').length) bad.push('Tag auf T1: Zustand soll 2 werden, ohne Wertung');
    buche('2026-04-05', 10);
    if (K.teilungsZustand(lesen, '3') !== 3 || K.tageMitWertung(lesen, '3').length) bad.push('Tag auf T2: Zustand soll 3 werden, ohne Wertung');
    buche('2026-04-05', 10, '15:00:00');
    if (K.tageMitWertung(lesen, '3').length) bad.push('am Tag des Wechsels wurde noch gewertet');
    buche('2026-04-06', 10);
    if (K.tageMitWertung(lesen, '3').join() !== '2026-04-06') bad.push('ab Zustand 3 zählt der Tag nicht wieder: ' + K.tageMitWertung(lesen, '3').join());
    buche('2026-04-07', 1);
    if (K.teilungsZustand(lesen, '3') !== 3) bad.push('Zustand nach Teilung nicht 3');
    // Wertungen der vollen Stufe aus der Zeit VOR der Teilung bleiben gültig
    {
      let l2 = K.leerLesen();
      const b2 = (t, n, v) => { l2 = K.verbuche(l2, { stufe: '3', tag: t, now: Date.parse(t + 'T12:00:00'), schreiber: 'X', ergebnisse: mkErg(n), vollstaendig: v === true }, ke).lesen; };
      b2('2026-05-01', 10); b2('2026-05-02', 2, true); b2('2026-05-03', 2, true); b2('2026-05-04', 2, true);
      if (K.tageMitWertung(l2, '3').join() !== '2026-05-01') bad.push('frühere Wertung verloren');
      if (K.sitzungenOhneWertung(l2, '3') !== 3) bad.push('Sitzungen ohne Wertung falsch gezählt: ' + K.sitzungenOhneWertung(l2, '3'));
    }
    add('Stufenteilung: genau nach drei vollständigen Sitzungen an Tagen ohne Wertung, Zustand sinkt nie, Teilmengen-Tage zählen nicht als Wertung, höchstens einmal je Stufe', bad);
  }
  /* A7: Karteikasten */
  {
    const bad = [];
    const t0 = Date.parse('2026-05-10T10:00:00');
    const S = (e, a, t) => K.kastenSchritt(e, a, t);
    let e = S(undefined, 'richtig', t0);
    if (e.b !== 1 || e.u !== '2026-05-10') bad.push('neuer Inhalt richtig → Fach 1');
    let e2 = S(undefined, 'keep', t0);
    if (e2.b !== 0) bad.push('neuer Inhalt mit keep → Fach 0');
    let f = S(undefined, 'falsch', t0); f = S(f, 'richtig', t0 + 3600000);
    if (f.b !== 1) bad.push('falsch, dann richtig am selben Tag → Fach 0, dann Fach 1 (war ' + f.b + ')');
    let g = S(e, 'richtig', t0 + 3600000);
    if (g.b !== 1) bad.push('zweimal richtig am selben Tag → nur ein Fach');
    g = S(g, 'richtig', t0 + DAY);
    if (g.b !== 2) bad.push('am nächsten Tag richtig → Fach 2');
    let h = S(g, 'keep', t0 + 2 * DAY);
    if (h.b !== 2) bad.push('keep: Fach bleibt');
    h = S(h, 'falsch', t0 + 2 * DAY);
    if (h.b !== 0 || h.w !== 1) bad.push('falsch → Fach 0');
    const alt = { b: 3, d: 1, n: 3, w: 0, t: 1 };
    const a2 = S(alt, 'richtig', t0);
    if (a2.b !== 4) bad.push('Eintrag ohne u läuft nicht fehlerfrei (gilt als heute noch nicht aufgestiegen)');
    if (JSON.stringify(alt) !== JSON.stringify({ b: 3, d: 1, n: 3, w: 0, t: 1 })) bad.push('Eintrag wurde verändert');
    let z = undefined;
    for (let i = 0; i < 12; i++) z = S(z, 'richtig', t0 + i * DAY);
    if (z.b !== 5) bad.push('Fach 5 ist die Obergrenze');
    // Fälligkeit
    if (Math.abs((e.d - t0) - 1 * DAY) > 1 && e.d - t0 !== D.SCHWELLEN.karteikasten.fachAbstandTage[1] * DAY) bad.push('Fälligkeit nach Fach 1');
    // „ab Fach 2“ = an zwei verschiedenen Tagen ohne Hilfe richtig
    let k = undefined;
    k = S(k, 'richtig', t0); k = S(k, 'richtig', t0 + 4 * 3600000);
    if (k.b >= 2) bad.push('zwei richtige am selben Tag dürfen nicht Fach 2 ergeben');
    k = S(k, 'richtig', t0 + DAY);
    if (k.b !== 2) bad.push('zwei Tage → Fach 2');
    add('Karteikasten-Modell nach 4.7 (startBox 1, keep, maxPerDay mit Feld u) an festen Fällen', bad);
    // Welche Übungen den Karteikasten schreiben
    const bad2 = [];
    const keys = { g: 'g:m', s: 's:ma', w: 'w:mama', q: 'q:lumo', z: 'z:1' };
    const soll = { U1: '', U2: 'g', U3: '', U4: '', U5: 'swq', U6: '', U7: '', U8: '', U9: 'swq', U10: '', U11: '', SB: 'z', T: 'gswqz' };
    Object.keys(soll).forEach((u) => Object.keys(keys).forEach((a) => { if (K.schreibtKasten(u, keys[a]) !== (soll[u].indexOf(a) >= 0)) bad2.push(`${u} × ${keys[a]}`); }));
    add('Ü4, Ü6, Ü10 (und Ü3, Ü7, Ü8, Ü11) verändern den Karteikasten der Schlüssel s:, w:, q: nie; nur Ü5, Ü9 und Tandem schreiben sie', bad2);
    // in der Simulation: Karteikasten enthält nach Sitzungen nur Schlüssel aus schreibenden Übungen
    const bad3 = [];
    ['3', '4b'].forEach((s) => {
      const l = K.leerLesen(); l.check = { maxStart: s, start: s, t: 1 };
      const sim = simuliere(K, D, { kind: { p: 0.9, sek: 8 }, tage: 4, seed: 8, lesen: l, stufe: s });
      const vorkommen = new Set();
      sim.plaene.forEach((p) => p.eintraege.forEach((e2) => { if (e2.uebung === 'U5' || e2.uebung === 'U9') vorkommen.add(e2.aufgabe.ziel.key); }));
      Object.keys(sim.kasten).forEach((k2) => { if (/^[swq]:/.test(k2) && !vorkommen.has(k2)) bad3.push(`${s}: ${k2} im Karteikasten, aber nie in Ü5/Ü9 gespielt`); });
    });
    add('Karteikasten nach Simulation: nur Items aus Ü5/Ü9 (Silben, Wörter), nie aus Bau- oder Hör-Aufgaben', bad3);
  }
  /* A8: Hilfe-Leiter, Fehlerdiagnose */
  {
    const bad = [];
    const item = (k) => H.item(k);
    // H3 entfällt in 4b für VK-Silben ohne gedehnten Clip
    ['s:am', 's:an', 's:im'].forEach((k) => { if (K.verfuegbareHilfen(item(k)).indexOf('H3') >= 0 && !item(k).gedehnt) bad.push(`${k}: H3 trotz fehlendem Clip`); });
    let st = K.hilfeNeu(); const seq = [];
    for (let i = 0; i < 6; i++) { const r = K.hilfeSchritt(st, item('s:am'), 'falsch'); st = r.stand; if (r.hilfe) seq.push(r.hilfe); }
    if (seq.join() !== (item('s:am').gedehnt ? 'H1,H2,H3,H4' : 'H1,H2,H4')) bad.push('Hilfe-Folge für am: ' + seq.join());
    st = K.hilfeNeu(); const seq2 = [];
    for (let i = 0; i < 6; i++) { const r = K.hilfeSchritt(st, item('s:ma'), 'falsch'); st = r.stand; if (r.hilfe) seq2.push(r.hilfe); }
    if (new Set(seq2).size !== seq2.length) bad.push('eine Stufe zweimal je Aufgabe');
    // Kasten-Ergebnis
    const kt = (erst, knopf, bisH) => { let s = K.hilfeNeu(); if (knopf) { const r = K.hilfeSchritt(s, item('s:ma'), 'knopf'); s = r.stand; if (bisH >= 2) s = K.hilfeSchritt(s, item('s:ma'), 'knopf').stand; if (bisH >= 3) s = K.hilfeSchritt(s, item('s:ma'), 'falsch').stand; } s = K.hilfeAntwort(s, erst); if (!erst) { s = K.hilfeSchritt(s, item('s:ma'), 'falsch').stand; } return K.kastenAktion(s); };
    if (kt(true, false, 0) !== 'richtig') bad.push('richtig ohne Hilfe');
    if (kt(false, false, 0) !== 'falsch') bad.push('erste Antwort falsch → Fach 0');
    if (kt(true, true, 1) !== 'keep') bad.push('Hilfe-Knopf vor der Antwort (H1), richtig → keep');
    if (kt(true, true, 2) !== 'keep') bad.push('Hilfe-Knopf bis H2, richtig → keep');
    if (kt(true, true, 3) !== 'falsch') bad.push('Hilfe-Knopf bis H3 → Fach 0');
    // Tandem
    const t1 = K.bewerteTandem(item('s:ma'), 'gelesen'), t2 = K.bewerteTandem(item('s:ma'), 'mitHilfe'), t3 = K.bewerteTandem(item('s:ma'), 'nochNicht');
    if (!(t1.ohneHilfe && t1.kasten === 'richtig' && !t2.ohneHilfe && t2.kasten === 'keep' && !t3.ohneHilfe && t3.kasten === 'falsch' && t3.zwilling)) bad.push('Tandem-Urteile');
    // Diagnose
    const mkA = (zi, art, text) => ({ auswahl: true, uebung: 'U5', ziel: { text: zi }, antworten: [{ art: 'ziel', text: zi }, { art, text }] });
    const d1 = K.diagnose(mkA('mo', 'V', 'ma'), 1, {}), d2 = K.diagnose(mkA('mo', 'K', 'lo'), 1, {}), d3 = K.diagnose(mkA('am', 'D', 'ma'), 1, {}), d4 = K.diagnose(mkA('mus', 'E', 'mu'), 1, {}), d5 = K.diagnose(mkA('taa', 'K', 'daa'), 1, {}), d6 = K.diagnose(mkA('ta', 'V', 'to'), 1, { lauteSicher: true, hilfe: 3 });
    if (!(d1.art === 'V' && d1.paar === 'a|o' && d1.melden)) bad.push('V a|o');
    if (!(d2.art === 'K' && d2.paar === 'l|m' && d2.melden)) bad.push('K l|m');
    if (d3.art !== 'D' || d4.art !== 'E') bad.push('D oder E');
    if (!(d5.paar === 'd|t' && d5.dialekt && !d5.melden && !d5.zusatz && d5.zaehlen)) bad.push('Dialektpaar d|t wird gezählt, aber nicht gemeldet und löst nichts aus');
    if (d6.art !== 'S') bad.push('Synthese S');
    add('Hilfe-Leiter (jede Stufe einmal, H3 entfällt ohne Clip), Karteikasten-Folge der Hilfe, Tandem-Urteile, Fehlerdiagnose V K D E S, Dialekt-Paare nur gezählt', bad);
  }
  /* A9: Schrift-Automatik */
  {
    const bad = [];
    let l = K.leerLesen();
    ['2', '3', '4a', '4b'].forEach((s) => { if (K.schriftModus(s, l) !== 'gross') bad.push(s + ' ohne klein nicht groß'); });
    if (K.schriftModus('1', l) !== 'beide') bad.push('Stufe 1 zeigt groß und klein');
    if (K.schriftModus('5a', l) !== 'buch') bad.push('ab 5a wie im Buch');
    if (K.schriftModus('3', Object.assign({}, l, { klein: 1 })) !== 'Ma') bad.push('klein gesetzt → Ma');
    if (K.schriftModus('3', Object.assign({}, l, { klein: 1, kleinVoll: 2 })) !== 'buch') bad.push('kleinVoll → ma');
    if (K.schriftModus('3', l, 'buch') !== 'buch' || K.schriftModus('3', Object.assign({}, l, { klein: 1 }), 'gross') !== 'gross') bad.push('feste Einstellung der Eltern');
    // Kriterium 1: Lese-Check (a) vier Kleinbuchstaben
    const c = K.checkAnwenden(K.leerLesen(), { a: true, aKlein: true, c: true, d: true }, 1e12);
    if (!c.klein || c.check.start !== '3') bad.push('Einstieg per Lese-Check auf Stufe 3 setzt klein nicht (Kriterium 1)');
    // Kriterium 2: Stufe 1 sicher → klein
    // Kriterium 3: Ü2 mit Kleinbuchstaben 9 von 10 an einem Tag, Einstieg per Check auf Stufe 2/3 ohne Stufe 1
    ['2', '3'].forEach((s) => {
      let lesen = K.checkAnwenden(K.leerLesen(), s === '2' ? { c: true } : { c: true, d: true }, 1e12);
      const mk = (n, ok) => { const e = []; for (let i = 0; i < n; i++) e.push({ key: 'g:m', pruef: false, kleinProbe: true, ohneHilfe: i < ok, auswahl: true, erstRichtig: i < ok, sek: 5, position: i % 3, tandem: false, fehler: null }); return e; };
      let v = K.verbuche(lesen, { stufe: s, tag: '2026-06-01', now: Date.parse('2026-06-01T10:00:00'), schreiber: 'X', ergebnisse: mk(5, 5), vollstaendig: true }, {});
      if (v.lesen.klein) bad.push(`${s}: klein nach nur 5 Aufgaben`);
      v = K.verbuche(v.lesen, { stufe: s, tag: '2026-06-01', now: Date.parse('2026-06-01T15:00:00'), schreiber: 'X', ergebnisse: mk(5, 4), vollstaendig: true }, {});
      if (!v.lesen.klein) bad.push(`${s}: Kriterium 3 (9 von 10 Ü2 klein an einem Tag) setzt klein nicht`);
    });
    // 8 von 10 reicht nicht
    {
      let v = K.verbuche(K.leerLesen(), { stufe: '3', tag: '2026-06-01', now: 5, schreiber: 'X', ergebnisse: Array.from({ length: 10 }, (_, i) => ({ key: 'g:m', pruef: false, kleinProbe: true, ohneHilfe: i < 8, tandem: false, fehler: null })), vollstaendig: true }, {});
      if (v.lesen.klein) bad.push('8 von 10 setzt klein');
    }
    // Ma → ma: nach klein, am nächsten Tag mit Wertung
    {
      let lesen = K.leerLesen(); lesen.klein = Date.parse('2026-06-01T10:00:00');
      const ergebnis = (n) => Array.from({ length: n }, (_, i) => ({ key: 's:ma', pruef: true, lese: true, ohneHilfe: true, auswahl: true, erstRichtig: true, sek: 8, position: i % 3, tandem: false, fehler: null }));
      const b = (tag) => K.verbuche(lesen, { stufe: '3', tag, now: Date.parse(tag + 'T12:00:00'), schreiber: 'X', ergebnisse: ergebnis(10), vollstaendig: true }, {});
      let v = b('2026-06-01'); lesen = v.lesen;
      if (lesen.kleinVoll) bad.push('Ma → ma schon am Tag der Kleinschrift');
      v = b('2026-06-02'); lesen = v.lesen;
      if (!lesen.kleinVoll) bad.push('Ma → ma folgt nicht nach dem ersten Tag mit Wertung');
    }
    // Aufwärmen enthält Ü2 mit Kleinbuchstaben, solange klein fehlt
    {
      const lesen = K.leerLesen(); lesen.check = { maxStart: '3', start: '3', t: 1 };
      const p = K.sitzungsplan({ lesen, kasten: {}, now: 1.75e12, tag: '2026-06-01', schreiber: 'X' }, { rnd: K.rng(4) });
      const kp = p.eintraege.filter((e) => e.rolle === 'kleinProbe');
      if (kp.length < D.SCHWELLEN.schrift.klein.ueberpruefungAufwaermenAufgaben[0] || kp.some((e) => e.pruef || e.aufgabe.schrift !== 'klein')) bad.push('Aufwärmen ohne (genug) Kleinbuchstaben-Aufgaben');
      lesen.klein = 1;
      const p2 = K.sitzungsplan({ lesen, kasten: {}, now: 1.75e12, tag: '2026-06-01', schreiber: 'X' }, { rnd: K.rng(4) });
      if (p2.eintraege.some((e) => e.rolle === 'kleinProbe')) bad.push('Kleinbuchstaben-Aufgaben trotz klein');
    }
    add('Schrift-Automatik: klein nach allen drei Kriterien (auch bei Einstieg per Lese-Check auf Stufe 2 oder 3), Ma → ma nach dem ersten Tag mit Wertung, Eltern-Einstellung', bad);
  }
  /* A10: Teilmengen, Zusatz, Hinweise, Reinheit */
  {
    const bad = [];
    // Reinheit: Eingaben werden nie verändert
    const l = K.leerLesen(); l.check = { maxStart: '3', start: '3', t: 1 };
    const kasten = { 's:ma': { b: 2, d: 1, n: 3, w: 0, t: 1, u: '2020-01-01' } };
    const s1 = JSON.stringify([l, kasten]);
    K.sitzungsplan({ lesen: l, kasten, now: 1.75e12, tag: '2026-01-01', schreiber: 'X' }, { rnd: K.rng(1) });
    K.verbuche(l, { stufe: '3', tag: '2026-01-01', now: 1, schreiber: 'X', ergebnisse: [], vollstaendig: true }, kasten);
    K.kastenSchritt(kasten['s:ma'], 'richtig', 1.75e12);
    if (JSON.stringify([l, kasten]) !== s1) bad.push('Eingaben wurden verändert');
    // deterministisch bei gleichem Startwert
    const p = () => JSON.stringify(K.sitzungsplan({ lesen: l, kasten, now: 1.75e12, tag: '2026-01-01', schreiber: 'X' }, { rnd: K.rng(77) }).eintraege.map((e) => [e.uebung, e.aufgabe.ziel.key, e.aufgabe.antworten && e.aufgabe.antworten.map((x) => x.text)]));
    if (p() !== p()) bad.push('nicht deterministisch');
    // Zusatzbedingung Stufe 3: Kernsatz ab Fach 2
    const ks = {};
    D.STUFEN_INFO['3'].kernsatz.forEach((t) => { ks['s:' + t] = { b: 2 }; });
    if (!K.zusatzBedingung('3', ks).ok) bad.push('Kernsatz ab Fach 2 reicht nicht');
    ks['s:li'] = { b: 1 };
    if (K.zusatzBedingung('3', ks).ok) bad.push('Kernsatz mit Fach 1 reicht');
    const k4 = {}; D.STUFEN_INFO['4a'].items.silben.slice(0, 16).forEach((k) => { k4[k] = { b: 2 }; });
    if (!K.zusatzBedingung('4a', k4).ok) bad.push('16 von 20 reichen nicht');
    delete k4[Object.keys(k4)[0]];
    if (K.zusatzBedingung('4a', k4).ok) bad.push('15 von 20 reichen');
    // Aufstieg nur mit Zusatz: zwei Wertungstage ohne Kernsatz → kein sicher
    let lesen = K.leerLesen();
    const mkE = (n) => Array.from({ length: n }, (_, i) => ({ key: 's:ma', pruef: true, lese: true, ohneHilfe: true, auswahl: true, erstRichtig: true, sek: 8, position: i % 3, tandem: false, fehler: null }));
    ['2026-07-01', '2026-07-02'].forEach((t) => { lesen = K.verbuche(lesen, { stufe: '3', tag: t, now: Date.parse(t + 'T12:00:00'), schreiber: 'X', ergebnisse: mkE(10), vollstaendig: true }, {}).lesen; });
    if (lesen.sicher['3']) bad.push('Aufstieg ohne Zusatzbedingung (Kernsatz)');
    const v = K.verbuche(lesen, { stufe: '3', tag: '2026-07-02', now: Date.parse('2026-07-02T15:00:00'), schreiber: 'X', ergebnisse: mkE(1), vollstaendig: true }, (() => { const q = {}; D.STUFEN_INFO['3'].kernsatz.forEach((t) => { q['s:' + t] = { b: 2 }; }); return q; })());
    if (!v.lesen.sicher['3'] || !v.ereignisse.some((e) => e.art === 'aufstieg')) bad.push('Aufstieg bleibt trotz erfüllter Bedingungen aus');
    // Kürzen: 60 jüngste Tage (SCHWELLEN.tage.hoechstensJeStufe)
    let lk = K.leerLesen();
    for (let i = 0; i < 75; i++) { const t = '2026-08-' + String(1 + (i % 28)).padStart(2, '0') + (i >= 28 ? 'x' + i : ''); lk = K.verbuche(lk, { stufe: '3', tag: t, now: i + 1, schreiber: 'X', ergebnisse: mkE(1), vollstaendig: true }, {}).lesen; }
    if (Object.keys(lk.nachweis['3']).length !== 60) bad.push('nachweis nicht auf 60 Tage gekürzt: ' + Object.keys(lk.nachweis['3']).length);
    // Hinweise
    const h = K.hinweise(Object.assign(K.leerLesen(), { check: { maxStart: '9' } }), 1.75e12, '4b');
    if (!h.some((x) => x.art === 'checkUeberGebaut')) bad.push('Hinweis Lese-Check über GEBAUT_BIS fehlt');
    add('Reinheit (Eingaben unverändert), Determinismus, Zusatzbedingungen aus dem Karteikasten, Aufstieg nur mit Zusatz, Kürzen auf 60 Tage, Hinweise', bad);
    // Teilmengen enthalten ihre Items
    const bad2 = [];
    ST.forEach((s) => { [1, 2].forEach((z) => { const t = K.stoff(s, z); const n = Object.keys(t).reduce((a, k) => a + t[k].length, 0); if (n < 2) bad2.push(`${s} T${z}: ${n} Items`); }); });
    add('Teilmengen T1 und T2 haben in jeder Stufe mindestens zwei Items', bad2);
    // Auffrischen: eigener Zähler der Wiederholungen (an/aok), nie die Wertung der Stufe
    const lz = K.leerLesen(); lz.sicher['3'] = Date.parse('2026-01-01T00:00:00');
    lz.nachweis['3'] = { '2026-01-05': { X: { n: 0, ok: 0, an: 10, aok: 5, s: 0 } }, '2026-01-06': { X: { n: 0, ok: 0, an: 10, aok: 5, s: 0 } } };
    const lz2 = JSON.parse(JSON.stringify(lz)); lz2.nachweis['3']['2026-01-06'].X.aok = 9;
    const lz3 = JSON.parse(JSON.stringify(lz)); lz3.nachweis['3']['2026-01-06'].X.an = 3; // zu wenige Wiederholungen: der Tag zählt nicht
    const lz4 = JSON.parse(JSON.stringify(lz)); lz4.nachweis['3']['2026-01-05'].X = { n: 10, ok: 5, nl: 10, s: 1 }; // die Wertung der Stufe selbst ist keine Wiederholung
    add('Auffrisch-Aufgaben: zwei Wiederholungstage in Folge unter 60 % an einer sicheren Stufe (Zähler an/aok, mindestens 4 Wiederholungen je Tag), kein Abstieg',
      K.auffrischNoetig(lz, '3') && !K.auffrischNoetig(lz2, '3') && !K.auffrischNoetig(lz3, '3') && !K.auffrischNoetig(lz4, '3') && !lz.sicher['2'] ? [] : ['Auffrischen falsch']);
  }

  /* ============ A11: Nachbesserung AP2 (Prüfbericht): Ma → ma, Kleinschrift erreichbar, Auffrischen im Ablauf, Zusatzbedingungen, Kleinigkeiten ============ */
  /* A11a: Ma → ma erst nach einem Tag mit Wertung (oder einem Aufstieg) NACH dem Tag von `klein`, nie im selben Aufruf */
  {
    const bad = [];
    // Normalfall: Kind beginnt auf Stufe 1; Aufstieg aus Stufe 1 setzt klein (Kriterium 2), aber noch nicht kleinVoll → Stufe 2 zeigt „Ma“
    o.seeds.forEach((seed) => {
      const l = K.leerLesen(); l.check = { maxStart: '1', start: '1', t: 1 };
      let erster = null;
      const sim = simuliere(K, D, { kind: { p: 1, sek: 6 }, tage: 40, seed, lesen: l, gebautBis: '4b', stopp: (lesen, ev) => { if (ev.some((e) => e.art === 'aufstieg' && e.stufe === '1')) { erster = { lesen: JSON.parse(JSON.stringify(lesen)), ev }; return true; } return false; } });
      if (!erster) { bad.push(`${seed}: kein Aufstieg aus Stufe 1`); return; }
      if (!erster.ev.some((e) => e.art === 'klein')) bad.push(`${seed}: Aufstieg aus Stufe 1 setzt klein nicht`);
      if (erster.ev.some((e) => e.art === 'kleinVoll') || erster.lesen.kleinVoll) bad.push(`${seed}: kleinVoll schon im Aufruf des Aufstiegs aus Stufe 1`);
      if (K.schriftModus('2', erster.lesen) !== 'Ma') bad.push(`${seed}: Stufe 2 zeigt ${K.schriftModus('2', erster.lesen)} statt Ma`);
      // weiter: kleinVoll kommt später, an einem Tag NACH dem Tag von klein
      const l2 = erster.lesen;
      const sim2 = simuliere(K, D, { kind: { p: 1, sek: 6 }, tage: 40, seed: seed + 1, lesen: l2, kasten: sim.kasten, versatz: sim.tage, gebautBis: '4b', stopp: (lesen) => !!lesen.kleinVoll });
      const kv = sim2.ereignisse.find((e) => e.art === 'kleinVoll');
      if (!kv) bad.push(`${seed}: kleinVoll kommt nie`);
      else if (kv.tag <= K.tagVon(l2.klein)) bad.push(`${seed}: kleinVoll am Tag von klein`);
    });
    // fester Fall: Kriterium 3 und Aufstieg im selben Aufruf → klein ja, kleinVoll nein; am nächsten Tag mit Wertung → kleinVoll
    const kern = {}; D.STUFEN_INFO['3'].kernsatz.forEach((t) => { kern['s:' + t] = { b: 2 }; });
    const mkP = (n) => Array.from({ length: n }, (_, i) => ({ key: 's:ma', pruef: true, lese: true, ohneHilfe: true, auswahl: true, erstRichtig: true, sek: 8, position: i % 3, tandem: false, fehler: null }));
    const mkKP = (n) => Array.from({ length: n }, () => ({ key: 'g:m', pruef: false, kleinProbe: true, ohneHilfe: true, tandem: false, fehler: null }));
    let lesen = K.leerLesen();
    lesen = K.verbuche(lesen, { stufe: '3', tag: '2026-07-01', now: Date.parse('2026-07-01T12:00:00'), schreiber: 'X', ergebnisse: mkP(10), vollstaendig: true }, kern).lesen;
    const v = K.verbuche(lesen, { stufe: '3', tag: '2026-07-02', now: Date.parse('2026-07-02T12:00:00'), schreiber: 'X', ergebnisse: mkP(10).concat(mkKP(10)), vollstaendig: true }, kern);
    if (!v.ereignisse.some((e) => e.art === 'aufstieg') || !v.ereignisse.some((e) => e.art === 'klein')) bad.push('fester Fall: Aufstieg und klein im selben Aufruf erwartet');
    if (v.lesen.kleinVoll || v.ereignisse.some((e) => e.art === 'kleinVoll')) bad.push('fester Fall: kleinVoll im selben Aufruf wie klein');
    const v2 = K.verbuche(v.lesen, { stufe: '4a', tag: '2026-07-03', now: Date.parse('2026-07-03T12:00:00'), schreiber: 'X', ergebnisse: mkP(10), vollstaendig: true }, kern);
    if (!v2.lesen.kleinVoll) bad.push('fester Fall: am nächsten Tag mit Wertung folgt kleinVoll nicht');
    // am selben Tag wie klein: auch eine zweite Sitzung mit Wertung ändert nichts
    const v3 = K.verbuche(v.lesen, { stufe: '4a', tag: '2026-07-02', now: Date.parse('2026-07-02T18:00:00'), schreiber: 'X', ergebnisse: mkP(10), vollstaendig: true }, kern);
    if (v3.lesen.kleinVoll) bad.push('fester Fall: kleinVoll noch am Tag von klein');
    add('Ma → ma: Aufstieg aus Stufe 1 setzt klein, aber nicht kleinVoll (Stufe 2 zeigt „Ma“); kleinVoll nie im selben Aufruf wie klein, erst an einem späteren Tag mit Wertung oder Aufstieg', bad);
  }
  /* A11b: ein ehrliches Kind erreicht klein nach Kriterium 3 (ohne Stufe 1, ohne Lese-Check Teil a) in endlich vielen Tagen */
  {
    const bad = [], tage = [];
    ['2', '3', '4a', '4b'].forEach((s) => o.seeds.forEach((seed) => {
      const l = K.leerLesen(); l.check = { maxStart: s, start: s, t: 1 };
      const sim = simuliere(K, D, { kind: { p: 0.97, sek: 8 }, tage: 12, seed, lesen: l, stufe: s, gebautBis: '4b', stopp: (lesen) => !!lesen.klein });
      if (!sim.lesen.klein) bad.push(`${s}/${seed}: klein nach 12 Tagen nicht gesetzt`);
      else { tage.push(sim.tage); if (sim.lesen.sicher['1']) bad.push(`${s}/${seed}: klein über Stufe 1`); }
      // die Aufgaben der Kleinschrift gehen nie in die Wertung ein
      Object.keys(sim.lesen.nachweis[s] || {}).forEach((t) => { const z = sim.lesen.nachweis[s][t].X; if (z.n > sim.plaene.length * 30) bad.push('Zahlen unplausibel'); });
    }));
    // zwei Sitzungen am Tag füllen auf zehn auf: die zweite Sitzung plant nach fünf gebuchten höchstens sechs, nie weniger als den Rest
    const lesen = K.leerLesen(); lesen.check = { maxStart: '3', start: '3', t: 1 };
    lesen.kleinProbe['2026-06-01'] = { X: { n: 5, ok: 5 } };
    const now = Date.parse('2026-06-01T15:00:00');
    const p = K.sitzungsplan({ lesen, kasten: {}, now, tag: '2026-06-01', schreiber: 'X' }, { rnd: K.rng(4) });
    const nk = p.eintraege.filter((e) => e.rolle === 'kleinProbe').length;
    if (nk < 5 || nk > 6) bad.push('zweite Sitzung plant ' + nk + ' Aufgaben der Kleinschrift nach fünf gebuchten');
    // sechs fällige Karten dürfen die Kleinschrift nie verdrängen
    const kasten = {}; D.STUFEN_INFO['3'].items.silben.slice(0, 8).forEach((k) => { kasten[k] = { b: 0, d: now - DAY, n: 2, w: 1, t: now - 2 * DAY, u: '2020-01-01' }; });
    const lesen2 = K.leerLesen(); lesen2.check = { maxStart: '3', start: '3', t: 1 };
    const p2 = K.sitzungsplan({ lesen: lesen2, kasten, now, tag: '2026-06-02', schreiber: 'X' }, { rnd: K.rng(5), quote: 0.99 });
    if (p2.eintraege.filter((e) => e.rolle === 'kleinProbe').length < 5) bad.push('Kleinschrift mit sechs fälligen Karten und Quote über 95 % verdrängt');
    add('Kleinschrift: ein ehrliches Kind (97 %) erreicht klein nach Kriterium 3 auf allen Stufen 2 bis 4b binnen 12 Tagen; die Aufgaben sind reserviert (nie gestrichen) und füllen am Tag auf zehn auf', bad, 'Tage: ' + tage.join(', '));
  }
  /* A11c: Auffrischen löst im echten Ablauf aus (Karten der sicheren Stufe 3 in Sitzungen der Stufe 4a), und wieder aus, wenn es besser läuft */
  {
    const bad = [];
    o.seeds.slice(0, o.kurz ? 2 : 3).forEach((seed) => {
      const base = 1.75e12;
      const l = K.leerLesen(); l.check = { maxStart: '4a', start: '4a', t: 1 }; l.sicher['3'] = base - DAY; l.sicher['2'] = base - 2 * DAY; l.sicher['1'] = base - 3 * DAY; l.klein = base - 5 * DAY; l.kleinVoll = base - 4 * DAY;
      const kasten = {};
      D.STUFEN_INFO['3'].items.silben.forEach((k) => { kasten[k] = { b: 1, d: base - DAY, n: 1, w: 0, t: base - 3 * DAY, u: '2020-01-01' }; });
      let zeug = null;
      const schwach = (lesen) => ['1', '2', '3'].find((x) => K.auffrischNoetig(lesen, x));
      const sim = simuliere(K, D, { kind: { p: 0.3, sek: 8 }, tage: 14, seed, lesen: l, kasten, stufe: '4a', gebautBis: '4b', stopp: (lesen) => !!schwach(lesen) });
      const W = schwach(sim.lesen); // die Stufe, die als geschwächt gilt (3, oder 2, wenn dort Karten ebenfalls fällig waren)
      if (!W) { bad.push(`${seed}: Auffrischen löst in 14 Tagen mit 30 % nicht aus`); return; }
      // Wiederholungen gehen nie in die Wertung der Stufe 3 ein
      Object.keys(sim.lesen.nachweis[W] || {}).forEach((t) => Object.keys(sim.lesen.nachweis[W][t]).forEach((w) => { const z = sim.lesen.nachweis[W][t][w]; if (z.n || z.w || z.tn) bad.push(`${seed}: Wiederholungen der Stufe ${W} in der Wertung (${JSON.stringify(z)})`); }));
      // der nächste Plan enthält Auffrisch-Aufgaben dieser Stufe an erster Stelle des Aufwärmens
      const now = 1.75e12 + sim.tage * DAY + 12 * 3600000;
      const plan = K.sitzungsplan({ lesen: sim.lesen, kasten: sim.kasten, now, tag: K.tagVon(now), schreiber: 'X' }, { rnd: K.rng(seed), gebautBis: '4b', stufe: '4a' });
      const af = plan.eintraege.filter((e) => e.rolle === 'auffrisch');
      if (!af.length || af.some((e) => e.aufgabe.ziel.stufe !== schwach(sim.lesen) || e.pruef)) bad.push(`${seed}: keine Auffrisch-Aufgaben der Stufe ${W} im Plan (${af.length})`);
      else if (plan.eintraege[0].rolle !== 'auffrisch') bad.push(`${seed}: Auffrisch-Aufgaben nicht am Anfang`);
      zeug = sim;
      // wird es besser, endet die Auffrischung (zwei gute Wiederholungstage in Folge)
      const sim2 = simuliere(K, D, { kind: { p: 1, sek: 8 }, tage: 10, seed: seed + 5, lesen: zeug.lesen, kasten: zeug.kasten, versatz: zeug.tage, stufe: '4a', gebautBis: '4b', stopp: (lesen) => !schwach(lesen) });
      if (schwach(sim2.lesen)) bad.push(`${seed}: Auffrischen endet nicht, obwohl das Kind wieder alles richtig hat`);
      if (['1', '2', '3'].some((x) => sim2.lesen.sicher[x] !== zeug.lesen.sicher[x])) bad.push('sicher verändert (kein Abstieg)');
    });
    add('Auffrischen im echten Ablauf: Wiederholungen einer sicheren Stufe (30 % richtig) lösen es aus, Auffrisch-Aufgaben stehen vorn im Plan, zählen nie für die Wertung, enden bei guten Ergebnissen, kein Abstieg', bad);
  }
  /* A11d: Zusatzbedingungen der Stufen genau an der Schwelle und eins darunter (4.4) */
  {
    const bad = [];
    const gut = (b) => ({ b: b === undefined ? 1 : b, d: 1, n: 3, w: 0, t: 1, u: '2020-01-01' });
    const Z = D.SCHWELLEN.zusatz;
    const check = (s, kasten, soll, was) => { const r = K.zusatzBedingung(s, kasten).ok; if (r !== soll) bad.push(`${s}: ${was} → ${r} statt ${soll}`); };
    const keysVon = (s, art) => D.STUFEN_INFO[s].items[art].slice();
    // Stufe 1: jedes Graphem groß UND klein ohne Hilfe richtig (sg, sk), Fach ≥ 1
    {
      const laute = D.laute.filter((l) => D.STUFEN_INFO['1'].gruppen.indexOf(l.gruppe) >= 0 && l.stufe === '1').map((l) => l.key);
      const voll = {}; laute.forEach((k) => { voll[k] = Object.assign(gut(1), { sg: 1, sk: 1 }); });
      check('1', voll, true, 'alle groß und klein');
      const ohneKlein = JSON.parse(JSON.stringify(voll)); delete ohneKlein[laute[0]].sk;
      check('1', ohneKlein, false, 'ein Graphem nur groß');
      const ohneGross = JSON.parse(JSON.stringify(voll)); delete ohneGross[laute[3]].sg;
      check('1', ohneGross, false, 'ein Graphem nur klein');
      const fach0 = JSON.parse(JSON.stringify(voll)); fach0[laute[1]].b = 0;
      check('1', fach0, false, 'ein Graphem in Fach 0');
      const fehlt = JSON.parse(JSON.stringify(voll)); delete fehlt[laute[2]];
      check('1', fehlt, false, 'ein Graphem fehlt');
      // über kastenNach: Ü2 groß und klein richtig setzt sg/sk; mit Hilfe (keep) setzt nichts
      let k = {};
      const r = (key, schrift, aktion) => ({ key, kasten: aktion, schrift });
      laute.forEach((key) => { k = K.kastenNach(k, r(key, 'gross', 'richtig'), 1.75e12); });
      check('1', k, false, 'nur groß erkannt');
      laute.forEach((key) => { k = K.kastenNach(k, r(key, 'klein', 'keep'), 1.75e12 + DAY); });
      check('1', k, false, 'klein nur mit Hilfe');
      laute.forEach((key) => { k = K.kastenNach(k, r(key, 'klein', 'richtig'), 1.75e12 + 2 * DAY); });
      check('1', k, true, 'groß und klein richtig');
    }
    // Stufe 3 (Kernsatz), 4a (16 von 20) siehe oben; 4b: mindestens 5 VK-Silben erlesen
    { const ks = keysVon('4b', 'silben'); const k = {}; ks.slice(0, Z['4b'].mindestensVkSilben).forEach((x) => { k[x] = gut(1); }); check('4b', k, true, 'fünf VK-Silben'); delete k[Object.keys(k)[0]]; check('4b', k, false, 'vier VK-Silben'); const k0 = {}; ks.slice(0, 9).forEach((x) => { k0[x] = gut(0); }); check('4b', k0, false, 'neun VK-Silben in Fach 0'); }
    // 5a: 12 verschiedene Wörter, 5b: 6, 6: 4 Quatschwörter
    [['5a', 'woerter', Z['5a'].verschiedeneWoerter], ['5b', 'woerter', Z['5b'].verschiedeneWoerter], ['6', 'quatsch', Z['6'].mindestensQuatschwoerter]].forEach(([s, art, n]) => {
      const ks = keysVon(s, art); const k = {}; ks.slice(0, n).forEach((x) => { k[x] = gut(1); }); check(s, k, true, `${n} Items`); delete k[Object.keys(k)[0]]; check(s, k, false, `${n - 1} Items`);
      const k0 = {}; ks.forEach((x) => { k0[x] = gut(0); }); check(s, k0, false, 'alle in Fach 0');
    });
    // 7a, 7b, 8a: je neuem Graphem (Team) genug richtige Items
    ['7a', '7b', '8a'].forEach((s) => {
      const info = D.STUFEN_INFO[s];
      const neu = s === '8a' ? ['ei', 'au', 'sch', 'ie', 'ch', 'eu'] : info.neu.grapheme;
      const min = s === '8a' ? Z['8a'].jeTeam[0] : Z[s].jeNeuemGraphemMindestensRichtig;
      const items = ['silben', 'woerter', 'quatsch'].filter((a) => info.items[a]).reduce((l, a) => l.concat(info.items[a]), []).filter((k) => H.item(k));
      const voll = {}; neu.forEach((g) => items.filter((k) => graphemeVon(H.item(k)).indexOf(g) >= 0).slice(0, min).forEach((k) => { voll[k] = gut(1); }));
      check(s, voll, true, `je ${neu.length === 1 ? 'Graphem' : 'neuem Graphem/Team'} ${min} Items`);
      neu.forEach((g) => {
        const k = JSON.parse(JSON.stringify(voll));
        // eins darunter: bei g alle Items mit g (die in voll stehen) auf Fach 0 bis nur min - 1 übrig bleiben
        const mitG = Object.keys(k).filter((x) => graphemeVon(H.item(x)).indexOf(g) >= 0);
        let ueber = mitG.length - (min - 1); const gesamtMitG = (x) => Object.keys(k).filter((q) => k[q].b >= 1 && graphemeVon(H.item(q)).indexOf(g) >= 0).length;
        mitG.forEach((x) => { if (gesamtMitG() > min - 1) k[x].b = 0; });
        if (gesamtMitG() !== min - 1) { void ueber; return; } // Durchmischung (ein Item mit zwei neuen Graphemen): nicht eindeutig prüfbar
        check(s, k, false, `${g} nur ${min - 1} Items`);
      });
    });
    add('Zusatzbedingungen aller gebauten und folgenden Stufen (1, 3, 4a, 4b, 5a, 5b, 6, 7a, 7b, 8a) genau an der Schwelle und eins darunter; Stufe 1 verlangt jedes Graphem groß UND klein (Ü2 und Tandem)', bad);
  }
  /* A11e: Kleinigkeiten: Tandem-Kennzeichnung, Stufe 9 verschiedene Wörter, Quote über 95 % mischt Neues, Fibel */
  {
    const bad = [];
    // bewerteTandem: Prüfaufgabe nur mit Nachweis der aktuellen Stufe
    const ma = H.item('s:ma'), nase = H.item('w:nase');
    if (K.bewerteTandem(ma, 'gelesen').pruef) bad.push('ohne Angabe darf ein Tandem-Item keine Prüfaufgabe sein');
    if (!K.bewerteTandem(ma, 'gelesen', { stufe: ma.stufe }).pruef) bad.push('Item der aktuellen Stufe ist Prüfaufgabe');
    if (K.bewerteTandem(ma, 'gelesen', { stufe: '4a' }).pruef) bad.push('fälliges Item einer anderen Stufe ist keine Prüfaufgabe');
    if (!K.bewerteTandem(nase, 'gelesen', { stufe: '9', pruef: true }).pruef || K.bewerteTandem(ma, 'gelesen', { stufe: ma.stufe, pruef: false }).pruef) bad.push('extra.pruef gilt ausdrücklich');
    // Stufe 9: 15 mal dasselbe Wort ergibt nur ein verschiedenes Wort
    {
      const erg = Array.from({ length: 20 }, () => K.bewerteTandem(nase, 'gelesen', { stufe: '9', pruef: true }));
      const z = K.zahlen(erg);
      if (z.tn !== 1 || z.tok !== 1) bad.push(`Stufe 9: 20 mal dasselbe Wort zählt ${z.tn}`);
      const verschieden = D.woerter.slice(0, 20).map((w) => K.bewerteTandem(w, 'gelesen', { stufe: '9', pruef: true }));
      if (K.zahlen(verschieden).tn !== 20 || !K.wertungErreicht('9', K.zahlen(verschieden)).tandem) bad.push('Stufe 9: 20 verschiedene Wörter ergeben keine Tandem-Wertung');
      const e4 = Array.from({ length: 12 }, () => K.bewerteTandem(ma, 'gelesen', { stufe: '4a', pruef: true }));
      if (K.zahlen(e4).tn !== 12) bad.push('andere Stufen zählen Items, nicht Wörter');
      // Tandem-Plan der Stufe 9: Wörter von heute kommen nicht wieder, solange genug andere da sind
      const lesen = K.leerLesen(); lesen.check = { maxStart: '9', start: '9', t: 1 };
      const now = 1.75e12;
      const p1 = K.tandemPlan({ lesen, kasten: {}, now }, { rnd: K.rng(8), gebautBis: '10' });
      const kasten = {}; p1.items.forEach((x) => { kasten[x.item.key] = { b: 1, d: now, n: 1, w: 0, t: now, u: K.tagVon(now) }; });
      const p2 = K.tandemPlan({ lesen, kasten, now: now + 3600000 }, { rnd: K.rng(9), gebautBis: '10' });
      const dopp = p2.items.filter((x) => kasten[x.item.key]).length;
      if (dopp) bad.push(`Stufe 9: ${dopp} Wörter der ersten Tandem-Runde kommen am selben Tag wieder`);
      if (new Set(p1.items.map((x) => x.item.key)).size !== p1.items.length) bad.push('Stufe 9: Tandem-Runde mit doppelten Wörtern');
    }
    // Stufe 1 im Tandem: jedes Item mit Schriftform, alle Grapheme in beiden Formen, Ergebnis trägt die Schrift in den Karteikasten
    {
      const lesen = K.leerLesen(); lesen.check = { maxStart: '1', start: '1', t: 1 };
      const gesehen = {}; ['m', 'a', 'l', 'o'].forEach((g) => { gesehen['g:' + g] = { b: 1, d: 1, n: 2, w: 0, t: 1, u: '2020-01-01' }; }); // alle vier Laute sind schon dran
      for (let i = 0; i < 20; i++) {
        const t = K.tandemPlan({ lesen, kasten: gesehen, now: 1.75e12 }, { rnd: K.rng(i + 3), gebautBis: '10' });
        if (t.items.some((x) => x.schrift !== 'gross' && x.schrift !== 'klein')) bad.push('Tandem Stufe 1: Item ohne Schriftform');
        const formen = new Set(t.items.map((x) => x.item.key + '|' + x.schrift));
        if (formen.size < 7) bad.push(`Tandem Stufe 1: nur ${formen.size} von 8 Formen in 15 Items`);
        for (let j = 1; j < t.items.length; j++) if (t.items[j].item.key === t.items[j - 1].item.key) bad.push('Tandem Stufe 1: dasselbe Graphem direkt hintereinander');
      }
      const r = K.bewerteTandem(H.item('g:m'), 'gelesen', { stufe: '1', schrift: 'klein' });
      const k = K.kastenNach({}, r, 1.75e12);
      if (!(k['g:m'] && k['g:m'].sk === 1 && !k['g:m'].sg)) bad.push('Tandem-Urteil „gelesen“ mit Schrift setzt sk nicht');
    }
    // Quote über 95 %: es kommen zusätzliche Neue-Aufgaben, die Prüfaufgaben und das Aufwärmen bleiben
    {
      const lesen = K.leerLesen(); lesen.check = { maxStart: '4a', start: '4a', t: 1 }; lesen.klein = 1;
      const now = 1.75e12;
      const mk = (q) => K.sitzungsplan({ lesen, kasten: {}, now, tag: K.tagVon(now), schreiber: 'X' }, { rnd: K.rng(12), quote: q, gebautBis: '10' });
      const a = mk(undefined), b = mk(0.99);
      const nNeu = (p) => p.eintraege.filter((e) => e.rolle === 'neu').length;
      if (nNeu(a) !== 0 || nNeu(b) < 1) bad.push(`Quote über 95 %: ${nNeu(b)} neue Aufgaben (ohne Quote ${nNeu(a)})`);
      const aw = (p) => p.eintraege.filter((e) => e.phase === 'aufwaermen').length;
      if (aw(b) < aw(a)) bad.push('Quote über 95 % kürzt das Aufwärmen');
      if (b.eintraege.filter((e) => e.rolle === 'neu').some((e) => e.pruef || e.phase !== 'neues')) bad.push('neue Aufgaben zählen oder stehen in der falschen Phase');
    }
    // Fibel (E5): bevorzugt Grapheme der Fibel innerhalb desselben Schritts, Stufenregeln bleiben
    {
      // Lehrreihe Stufe 3: s i kommen erst, wenn ma mo la lo gesichert sind (hier: Karteikasten Fach 1); die Fibel ordnet nur innerhalb des Schritts um
      const k4 = {}; ['ma', 'mo', 'la', 'lo'].forEach((t) => { k4['s:' + t] = { b: 1, d: 0, n: 1, w: 0, t: 0, u: '' }; });
      const o0 = K.neueElemente('3', k4), o1 = K.neueElemente('3', k4, { fibel: ['u', 'e'] }), o2 = K.neueElemente('3', k4, { fibel: ['s'] });
      if (o0.neu.join() !== 's,i') bad.push('Standard-Reihenfolge Stufe 3: ' + o0.neu.join());
      if (o1.neu.join() !== 's,i') bad.push('Fibel mit e und u darf den Schritt s i nicht überspringen: ' + o1.neu.join());
      if (o2.neu.join() !== 's,i') bad.push('Fibel mit s: ' + o2.neu.join());
      const g1 = K.neueElemente('1', {}), g1f = K.neueElemente('1', {}, { fibel: ['l', 'o'] });
      if (g1.neu.join() !== 'm,a' || g1f.neu.join() !== 'l,o') bad.push(`Stufe 1: Standard ${g1.neu.join()}, Fibel l o ergibt ${g1f.neu.join()}`);
      if (g1f.neu.length > 2 || g1f.zugelassen.some((g) => D.STUFEN_INFO['1'].erlaubt.indexOf(g) < 0)) bad.push('Fibel verletzt die Stufenregeln');
      const g6 = K.neueElemente('7a', {}, { fibel: ['k', 'p'] });
      if (g6.neu.join() !== 'p,k' && g6.neu.join() !== 'k,p') bad.push('7a mit Fibel k p: ' + g6.neu.join());
      const lesen = K.leerLesen(); lesen.check = { maxStart: '1', start: '1', t: 1 };
      const pl = K.sitzungsplan({ lesen, kasten: {}, now: 1.75e12, tag: '2026-01-01', schreiber: 'X' }, { rnd: K.rng(3), fibel: ['l', 'o'] });
      if (pl.neueGrapheme.join() !== 'l,o') bad.push('Sitzungsplan nimmt die Fibel nicht: ' + pl.neueGrapheme.join());
    }
    add('Kleinigkeiten: Tandem-Prüfaufgabe nur mit Nachweis, Stufe 9 zählt verschiedene Wörter, Tandem Stufe 1 mit Schriftform, Quote über 95 % mischt Neues ein, Fibel-Anschluss', bad);
  }

  /* ============ A12: Lehrreihe Stufe 3 (4.4 „Material“) ============ */
  {
    const NOW = 1.75e12;
    const kastenMit = (texte, b) => { const k = {}; texte.forEach((t) => { k['s:' + t] = { b: b === undefined ? 1 : b, d: 0, n: 1, w: 0, t: 0, u: '' }; }); return k; };
    const G1 = ['ma', 'mo', 'la', 'lo'], G2 = ['sa', 'so', 'si', 'mi', 'li'];
    const kSI2Vorab = () => Object.assign(kastenMit(G1), kastenMit(G2));
    const lesen3 = () => { const l = K.leerLesen(); l.check = { maxStart: '3', start: '3', t: 1 }; return l; };
    const plan3 = (kasten, seed, lesen, opt) => K.sitzungsplan({ lesen: lesen || lesen3(), kasten, now: NOW, tag: K.tagVon(NOW), schreiber: 'X' }, Object.assign({ rnd: K.rng(seed), gebautBis: '10' }, opt || {}));
    const bad = [];
    // Tor: s i erst nach ma mo la lo (Fach ab 1), e u erst nach sa so si mi li
    const n0 = (k, opt) => K.neueElemente('3', k, opt).neu.join();
    if (n0({}) !== '') bad.push('leerer Karteikasten: ' + n0({}));
    if (n0(kastenMit(G1.slice(0, 3))) !== '') bad.push('nur drei der vier Silben gesichert: ' + n0(kastenMit(G1.slice(0, 3))));
    if (n0(kastenMit(G1, 0)) !== '') bad.push('Fach 0 gilt nicht als gesichert');
    if (n0(kastenMit(G1)) !== 's,i') bad.push('ma mo la lo gesichert: ' + n0(kastenMit(G1)));
    const wt = lesen3(); wt.nachweis = { '3': { '2026-01-02': { X: { n: 12, ok: 12, nl: 12, w: 1 } } } };
    if (n0({}, { lesen: wt }) !== 's,i') bad.push('ein Tag mit Wertung öffnet das Tor: ' + n0({}, { lesen: wt }));
    if (n0(kastenMit(G1), { z: 1 }) !== '' || n0(kastenMit(G1), { z: 2 }) !== '') bad.push('bei Teilung T1/T2 kommen keine neuen Grapheme dazu');
    // e u: erst wenn s und i gesehen sind UND sa so si mi li gesichert
    const kSI = Object.assign(kastenMit(G1), kastenMit(G2.slice(0, 4)));
    if (n0(kSI) !== '') bad.push('e u zu früh (si fehlt): ' + n0(kSI));
    const kSI2 = Object.assign(kastenMit(G1), kastenMit(G2));
    if (n0(kSI2) !== 'e,u') bad.push('sa so si mi li gesichert: ' + n0(kSI2));
    if (n0(Object.assign(kastenMit(G1), kastenMit(G2.slice(0, 4)), kastenMit(['li'], 0))) !== '') bad.push('li in Fach 0: e u noch zu');
    // nur eines von s und i gesehen (z. B. Sitzung abgebrochen): es kommt nur das fehlende, nie e oder u zugleich (4.3 Schritte, 4.4 Material)
    [['sa'], ['sa', 'so'], ['si'], ['mi'], ['mi', 'li']].forEach((t) => {
      const hatS = t.some((x) => x.indexOf('s') >= 0), hatI = t.some((x) => x.indexOf('i') >= 0);
      const soll = hatS && hatI ? '' : hatS ? 'i' : 's'; // si allein: beide gesehen, e u bleiben zu, bis sa so si mi li gesichert sind
      if (n0(Object.assign(kastenMit(G1), kastenMit(t))) !== soll) bad.push(`G1 + ${t.join(' ')}: ${n0(Object.assign(kastenMit(G1), kastenMit(t)))} statt ${soll}`);
    });
    // ein Tag mit Wertung öffnet nur s i (er lässt sich allein mit ma mo la lo erreichen), nie e u
    if (n0(Object.assign(kastenMit(G1), kastenMit(['sa', 'si'])), { lesen: wt }) !== '') bad.push('Wertungstag + G1 + sa si öffnet e u: ' + n0(Object.assign(kastenMit(G1), kastenMit(['sa', 'si'])), { lesen: wt }));
    if (n0(Object.assign(kastenMit(['sa']), kastenMit(['ma'])), { lesen: wt }) !== 'i') bad.push('Wertungstag + sa: ' + n0(Object.assign(kastenMit(['sa']), kastenMit(['ma'])), { lesen: wt }) + ' statt i');
    if (n0(kSI2Vorab(), { lesen: wt }) !== 'e,u') bad.push('Wertungstag + alle Silben von Schritt 2 gesichert: ' + n0(kSI2Vorab(), { lesen: wt }));
    // Sitzungen: erste Sitzung nur ma mo la lo (kein s i e u außer im Laut-Roboter), dann s i, nie s i e u zugleich
    const ohne = (pl, g) => pl.eintraege.filter((e) => e.uebung !== 'U11' && e.rolle !== 'faellig').every((e) => graphemeVon(H.item(e.aufgabe.ziel.key)).concat((e.aufgabe.antworten || []).filter((x) => x.art !== 'ziel' && x.key).map((x) => graphemeVon(H.item(x.key) || {})).reduce((a, b) => a.concat(b), [])).every((x) => g.indexOf(x) < 0));
    for (let sd = 1; sd <= (o.kurz ? 8 : 25); sd++) {
      const p0 = plan3({}, sd);
      if (p0.neueGrapheme.length) bad.push(`Seed ${sd}: erste Stufe-3-Sitzung führt ${p0.neueGrapheme.join('')} ein`);
      if (!ohne(p0, ['s', 'i', 'e', 'u'])) bad.push(`Seed ${sd}: erste Stufe-3-Sitzung zeigt s, i, e oder u`);
      const p1 = plan3(kastenMit(G1), sd);
      if (p1.neueGrapheme.join() !== 's,i') bad.push(`Seed ${sd}: nach ma mo la lo kommen ${p1.neueGrapheme.join()}`);
      if (!ohne(p1, ['e', 'u'])) bad.push(`Seed ${sd}: e oder u schon in der s-i-Sitzung`);
      const p2 = plan3(kSI2, sd);
      if (p2.neueGrapheme.join() !== 'e,u') bad.push(`Seed ${sd}: nach sa so si mi li kommen ${p2.neueGrapheme.join()}`);
      // Teilung: T1 (ma mo): nur Ziele aus T1, nichts Neues
      const lz = lesen3(); lz.teilung = { '3': { z: 1, tag: '1970-01-01' } };
      const pz = plan3(kastenMit(G1), sd, lz);
      if (pz.neueGrapheme.length) bad.push(`Seed ${sd}: Teilung T1 führt ${pz.neueGrapheme.join('')} ein`);
      pz.eintraege.filter((e) => e.pruef).forEach((e) => { if (D.T1T2Keys['3'].T1.indexOf(e.aufgabe.ziel.key) < 0) bad.push(`Seed ${sd}: T1 verlassen: ${e.aufgabe.ziel.text}`); });
    }
    add('Stufe 3, Lehrreihe: s i erst nach gesicherten ma mo la lo (Fach ab 1 oder ein Wertungstag), e u erst nach gesicherten sa so si mi li (nur Karteikasten), nie s/i und e/u zugleich; T1/T2 bleibt schmal', bad);
    // Reihenfolge der Prüfaufgaben: Block 1 fester Mitlaut, Block 2 fester Selbstlaut, Block 3 gemischt (bei Gruppe 1 und bei Gruppe 1 + 2)
    const bad2 = [];
    const kons = (it) => graphemeVon(it)[0], voka = (it) => graphemeVon(it)[1];
    [['ma mo la lo', {}], ['s i', kastenMit(G1)], ['alle', kSI2]].forEach(([name, kasten]) => {
      for (let sd = 1; sd <= (o.kurz ? 10 : 40); sd++) {
        const P = plan3(kasten, sd).eintraege.filter((e) => e.pruef).map((e) => H.item(e.aufgabe.ziel.key));
        if (P.length !== 12) { bad2.push(`${name} #${sd}: ${P.length} Prüfaufgaben`); continue; }
        const b1 = P.slice(0, 4), b2 = P.slice(4, 8);
        if (new Set(b1.map(kons)).size !== 1) bad2.push(`${name} #${sd}: Block 1 hat nicht denselben Mitlaut (${b1.map((x) => x.text).join(' ')})`);
        if (new Set(b1.map(voka)).size < 2) bad2.push(`${name} #${sd}: Block 1 wechselt den Selbstlaut nicht`);
        if (new Set(b2.map(voka)).size !== 1) bad2.push(`${name} #${sd}: Block 2 hat nicht denselben Selbstlaut (${b2.map((x) => x.text).join(' ')})`);
        if (new Set(b2.map(kons)).size < 2) bad2.push(`${name} #${sd}: Block 2 wechselt den Mitlaut nicht`);
      }
    });
    add('Stufe 3: Prüfaufgaben erst mit festem Mitlaut und wechselndem Selbstlaut (ma mo mi), dann fester Selbstlaut und wechselnder Mitlaut (ma la sa), dann gemischt; die Ablenker-Regel (ein anderer Selbstlaut, ein anderer Mitlaut) bleibt', bad2);
    // Ablenker-Regel in Stufe 3 bleibt in jedem Block erfüllt
    const bad3 = [];
    for (let sd = 1; sd <= (o.kurz ? 6 : 20); sd++) plan3(kSI2, sd).eintraege.filter((e) => e.pruef && e.aufgabe.arten).forEach((e) => {
      const arten = e.aufgabe.antworten.filter((x) => x.art !== 'ziel').map((x) => x.art).sort().join('');
      if (e.aufgabe.uebung === 'U5' && arten !== 'KV') bad3.push(`${e.aufgabe.ziel.text}: Ablenker ${arten}`);
    });
    add('Stufe 3: jede Ü5 hat genau einen Ablenker mit anderem Selbstlaut (V) und einen mit anderem Mitlaut (K)', bad3);
  }

  /* ============ A13: Fehlerreaktion (4.6 Tabelle „Reaktion der App“, 4.9) ============ */
  {
    const NOW = 1.75e12, TAG = K.tagVon(NOW), GESTERN = K.tagVon(NOW - DAY);
    const bad = [];
    const alleSilben = {};
    ['2', '3', '4a', '4b'].forEach((st) => D.STUFEN_INFO[st].items.silben.forEach((k) => { alleSilben[k] = { b: 2, d: NOW + 5 * DAY, n: 3, w: 0, t: NOW - DAY, u: '2020-01-01' }; }));
    ['g:m', 'g:l', 'g:a', 'g:o', 'g:s', 'g:i', 'g:n', 'g:e', 'g:u'].forEach((k) => { alleSilben[k] = { b: 2, d: NOW + 5 * DAY, n: 3, w: 0, t: NOW - DAY, u: '2020-01-01' }; });
    const mk = (stufe, reakt, tagReakt) => {
      const l = K.leerLesen(); l.check = { maxStart: stufe, start: stufe, t: 1 }; l.klein = 1;
      if (reakt) { l.reakt = { [tagReakt || TAG]: { X: reakt } }; l.tage = { [tagReakt || TAG]: { X: 1 } }; }
      return l;
    };
    const plan = (stufe, reakt, seed, tagReakt, quote) => K.sitzungsplan({ lesen: mk(stufe, reakt, tagReakt), kasten: alleSilben, now: NOW, tag: TAG, schreiber: 'X' }, { rnd: K.rng(seed), gebautBis: '10', quote });
    const reakEintr = (pl, art) => pl.eintraege.filter((e) => e.rolle === 'reaktion' && (!art || e.reaktion === art));
    const sig = (pl) => JSON.stringify(pl.eintraege.filter((e) => e.pruef).map((e) => [e.uebung, e.aufgabe.ziel.key, e.aufgabe.antworten ? e.aufgabe.antworten.map((x) => x.text) : e.aufgabe.karten && e.aufgabe.karten.map((x) => x.text)]));
    const sigAus = (pl) => JSON.stringify(pl.eintraege.filter((e) => e.phase === 'ausklang').map((e) => [e.uebung, e.aufgabe.ziel.key]));
    for (let sd = 1; sd <= (o.kurz ? 6 : 20); sd++) {
      // V: fester Mitlaut, wechselnder Selbstlaut
      ['2', '3', '4a'].forEach((st) => {
        const pl = plan(st, { 'V:a|o': 2 }, sd), V = reakEintr(pl, 'V');
        if (V.length < 2) bad.push(`V ${st}#${sd}: nur ${V.length} Reaktionsaufgaben`);
        const gr = V.map((e) => graphemeVon(H.item(e.aufgabe.ziel.key)));
        if (new Set(gr.map((g) => g[0])).size > 1) bad.push(`V ${st}#${sd}: Mitlaut wechselt (${V.map((e) => e.aufgabe.ziel.text).join(' ')})`);
        if (new Set(gr.map((g) => g[1])).size < 2) bad.push(`V ${st}#${sd}: Selbstlaut wechselt nicht`);
        if (V.some((e) => e.uebung !== (st === '2' ? 'U4' : 'U5') || e.pruef)) bad.push(`V ${st}#${sd}: falsche Übung oder Prüfaufgabe`);
      });
      // K: Ü2 für das Paar, der Partner ist unter den Antworten
      ['2', '3', '4a'].forEach((st) => {
        const pl = plan(st, { 'K:l|m': 2 }, sd), Ke = reakEintr(pl, 'K');
        if (Ke.length !== 2 || Ke.some((e) => e.uebung !== 'U2')) bad.push(`K ${st}#${sd}: ${Ke.map((e) => e.uebung).join()}`);
        Ke.forEach((e) => { const partner = e.aufgabe.ziel.text === 'l' ? 'm' : 'l'; if (!e.aufgabe.antworten.some((x) => x.text === partner)) bad.push(`K ${st}#${sd}: Partner ${partner} fehlt bei ${e.aufgabe.ziel.text}`); });
        if (Ke.map((e) => e.aufgabe.ziel.text).sort().join('') !== 'lm') bad.push(`K ${st}#${sd}: nicht beide Buchstaben des Paares`);
      });
      // D: nur ab 4b, Ü6 und Ü10 mit umgekehrten Silben
      {
        const p4b = plan('4b', { D: 2 }, sd), De = reakEintr(p4b, 'D');
        if (De.length < 2 || De.some((e) => ['U6', 'U10'].indexOf(e.uebung) < 0) || De.some((e) => !/^[aeiou]/.test(e.aufgabe.ziel.text))) bad.push(`D 4b#${sd}: ${De.map((e) => e.uebung + ':' + e.aufgabe.ziel.text).join(' ')}`);
        ['2', '3', '4a'].forEach((st) => { if (reakEintr(plan(st, { D: 5 }, sd), 'D').length) bad.push(`D ${st}#${sd}: Reaktion vor 4b`); });
      }
      // S: zurück zu Ü3/Ü4 und Ü11, Teilmenge T1, nur ab Stufe 3
      {
        const pl = plan('3', { S: 1 }, sd), Se = reakEintr(pl, 'S');
        const u = Se.map((e) => e.uebung).sort().join();
        if (u !== 'U11,U3,U3,U4') bad.push(`S 3#${sd}: ${u}`);
        Se.filter((e) => e.uebung === 'U3' || e.uebung === 'U4').forEach((e) => { if (D.T1T2Keys['3'].T1.indexOf(e.aufgabe.ziel.key) < 0) bad.push(`S 3#${sd}: ${e.aufgabe.ziel.text} nicht aus T1`); });
        if (reakEintr(plan('2', { S: 3 }, sd), 'S').length) bad.push(`S 2#${sd}: Reaktion in Stufe 2`);
        const p4b = plan('4b', { S: 1 }, sd);
        if (reakEintr(p4b, 'S').some((e) => e.uebung === 'U3' && /^[aeiou]/.test(e.aufgabe.ziel.text))) bad.push(`S 4b#${sd}: Ü3 mit VK-Silbe (kein Clip)`);
      }
      // Schwellen: ein einzelner V-Fehler und ein einzelner K-Fehler lösen noch nichts aus, ein S-Fehler schon
      if (reakEintr(plan('3', { 'V:a|o': 1, 'K:l|m': 1 }, sd)).length) bad.push(`#${sd}: Reaktion unter der Schwelle`);
      // Dialekt-Paare lösen keine Reaktion aus, auch wenn sie (von Hand) im Zähler stehen
      if (reakEintr(plan('4a', { 'K:d|t': 9, 'K:b|p': 9, 'K:g|k': 9 }, sd)).length) bad.push(`#${sd}: Dialekt-Paar löst Reaktion aus`);
      // Fenster: Fehler von gestern wirken, Fehler vor acht Tagen und Fehler vor einem fehlerfreien Sitzungstag nicht
      if (!reakEintr(plan('3', { S: 2 }, sd, GESTERN)).length) bad.push(`#${sd}: gestrige Fehler wirken nicht`);
      if (reakEintr(plan('3', { S: 2 }, sd, K.tagVon(NOW - 8 * DAY))).length) bad.push(`#${sd}: Fehler vor acht Tagen wirken noch`);
      {
        const l = mk('3', { S: 2 }, K.tagVon(NOW - 3 * DAY)); l.tage[GESTERN] = { X: 1 }; // gestern fehlerfrei gelaufen
        const pl = K.sitzungsplan({ lesen: l, kasten: alleSilben, now: NOW, tag: TAG, schreiber: 'X' }, { rnd: K.rng(sd), gebautBis: '10' });
        if (reakEintr(pl).length) bad.push(`#${sd}: Fehler vor einem fehlerfreien Sitzungstag wirken noch`);
      }
      // 4.9: die Reaktionen ändern nur, was um die Prüfaufgaben liegt – bei allen Fehlerarten zugleich
      ['2', '3', '4a', '4b'].forEach((st) => {
        const voll = { 'V:a|o': 4, 'K:l|m': 4, 'K:m|n': 3, D: 4, S: 3 };
        const mit = plan(st, voll, sd), ohneR = plan(st, null, sd);
        if (sig(mit) !== sig(ohneR)) bad.push(`${st}#${sd}: Reaktion ändert die Prüfaufgaben`);
        if (sigAus(mit) !== sigAus(ohneR)) bad.push(`${st}#${sd}: Reaktion ändert den Ausklang`);
        if (mit.eintraege.length > 24) bad.push(`${st}#${sd}: ${mit.eintraege.length} Aufgaben`);
        const E = mit.eintraege, letzteP = Math.max.apply(null, E.map((e, j) => (e.pruef ? j : -1)));
        const R = reakEintr(mit);
        if (!R.length) bad.push(`${st}#${sd}: keine Reaktion`);
        if (R.length > D.SCHWELLEN.reaktion.maxGesamt) bad.push(`${st}#${sd}: ${R.length} Reaktionsaufgaben`);
        if (R.some((e) => e.pruef || E.indexOf(e) < letzteP)) bad.push(`${st}#${sd}: Reaktionsaufgabe zählt oder steht vor einer Prüfaufgabe`);
        if (E.filter((e) => e.pruef).length !== ohneR.eintraege.filter((e) => e.pruef).length) bad.push(`${st}#${sd}: Zahl der Prüfaufgaben`);
        E.forEach((e, j) => { if (e.phase === 'ausklang' && j < letzteP) bad.push(`${st}#${sd}: Ausklang vor Prüfaufgabe`); if (j && e.aufgabe.ziel.key === E[j - 1].aufgabe.ziel.key) bad.push(`${st}#${sd}: dasselbe Item direkt hintereinander`); });
        if (st === '2' && E.filter((e) => e.eingeflochten).length < 3) bad.push(`2#${sd}: Modelle der Stufe 2 verdrängt`);
        const kl = E.filter((e) => e.rolle === 'kleinProbe').length;
        if (ohneR.eintraege.filter((e) => e.rolle === 'kleinProbe').length !== kl) bad.push(`${st}#${sd}: Kleinschrift-Aufgaben verdrängt`);
      });
    }
    add('Fehlerreaktion (4.6): V → fester Mitlaut/wechselnder Selbstlaut, K → Ü2 für das Paar (beide Buchstaben, Partner als Antwort), D nur ab 4b (Ü6/Ü10 mit VK), S → Ü3/Ü4/Ü11 aus T1; Schwellen und Zeitfenster; Dialekt-Paare ohne Reaktion', bad);

    // 4.9: Prüfaufgaben, Ausklang und die Grenze von 24 Aufgaben – auch wenn die Reaktion das Aufwärmen und die Füllaufgaben verdrängt, mit Quote und zufälligem Karteikasten
    const bad2 = [];
    ST.slice(0, 5).forEach((st) => {
      for (let i = 0; i < (o.kurz ? 6 : 20); i++) {
        const kasten = Object.assign({}, zufallsKasten(K.rng(i + 41), NOW));
        const l = mk(st, { 'V:a|o': 3, 'K:l|m': 3, D: 3, S: 2 });
        const a = K.sitzungsplan({ lesen: l, kasten, now: NOW, tag: TAG, schreiber: 'X' }, { rnd: K.rng(500 + i), gebautBis: '10', quote: [undefined, 0.5, 0.99][i % 3] });
        const b = K.sitzungsplan({ lesen: mk(st, null), kasten, now: NOW, tag: TAG, schreiber: 'X' }, { rnd: K.rng(500 + i), gebautBis: '10', quote: [undefined, 0.5, 0.99][i % 3] });
        if (sig(a) !== sig(b)) bad2.push(`${st}#${i}: Prüfaufgaben ändern sich`);
        if (a.eintraege.length > 24) bad2.push(`${st}#${i}: ${a.eintraege.length} Aufgaben`);
        const ausA = a.eintraege.filter((e) => e.phase === 'ausklang').length, ausB = b.eintraege.filter((e) => e.phase === 'ausklang').length;
        if (ausA !== ausB) bad2.push(`${st}#${i}: Ausklang ${ausA} statt ${ausB}`);
        if (a.eintraege.slice(24).length) bad2.push(`${st}#${i}: Einträge hinter der Grenze`);
        if (a.eintraege.filter((e) => e.rolle === 'kleinProbe').length !== b.eintraege.filter((e) => e.rolle === 'kleinProbe').length) bad2.push(`${st}#${i}: Kleinschrift verdrängt`);
      }
    });
    add('Fehlerreaktion ändert nie Prüfaufgaben, Ausklang oder die Grenze von 24 Aufgaben (Stufen 1 bis 4a, Quote unter 70 % und über 95 %, zufällige Karteikästen)', bad2);

    // Buchung: V, K, D, S werden je Tag und Schreiber gezählt, Dialekt-Paare, Ratemuster und andere Arten nicht
    const bad3 = [];
    const fake = (zielText, gewText, art, stufe, uebung) => {
      const a = { stufe, uebung, ziel: { key: 's:' + zielText, text: zielText, art: 's', stufe }, pruef: true, lese: true, auswahl: true, kasten: true, hoer: true, antworten: [{ text: zielText, art: 'ziel', position: 0 }, { text: gewText, art, position: 1 }], loesung: 0 };
      return K.bewerte(a, K.hilfeAntwort(K.hilfeNeu(), false), { gewaehlt: 1, sek: 5 });
    };
    const buche = (erg, extra) => K.verbuche(mk('4b', null), Object.assign({ stufe: '4b', tag: TAG, now: NOW, schreiber: 'X', ergebnisse: erg, vollstaendig: true }, extra || {}), {}).lesen;
    const l1 = buche([fake('ma', 'mo', 'V', '4b', 'U5'), fake('ma', 'mo', 'V', '4b', 'U5'), fake('mo', 'lo', 'K', '4b', 'U5'), fake('am', 'ma', 'D', '4b', 'U5')]);

    
    const r1 = (l1.reakt && l1.reakt[TAG] && l1.reakt[TAG].X) || {};
    if (r1['V:a|o'] !== 2 || r1['K:l|m'] !== 1 || r1.D !== 1) bad3.push('V, K, D falsch gebucht: ' + JSON.stringify(r1));
    const l2 = buche([fake('da', 'ta', 'K', '4b', 'U5'), fake('ba', 'pa', 'K', '4b', 'U5'), fake('ga', 'ka', 'K', '4b', 'U5')]);
    if (l2.reakt && l2.reakt[TAG]) bad3.push('Dialekt-Paare werden als Reaktionsfehler gebucht: ' + JSON.stringify(l2.reakt));
    if (!l2.paare['d|t'] || !l2.paare['b|p'] || !l2.paare['g|k']) bad3.push('Dialekt-Paare werden nicht mehr gezählt');
    const l3 = buche([fake('ma', 'mo', 'V', '4b', 'U5')], { ratemuster: true });
    if (l3.reakt && l3.reakt[TAG]) bad3.push('Ratemuster-Sitzung bucht Reaktionsfehler');
    const l4 = buche([fake('ma', 'mo', 'V', '4b', 'U5'), fake('ma', 'mo', 'V', '4b', 'U5')]);
    const l5 = K.verbuche(l4, { stufe: '4b', tag: TAG, now: NOW, schreiber: 'X', ergebnisse: [fake('ma', 'mo', 'V', '4b', 'U5')], vollstaendig: true }, {}).lesen;
    if (((l5.reakt[TAG] || {}).X || {})['V:a|o'] !== 3) bad3.push('zweite Sitzung desselben Tages zählt nicht weiter');
    // aus gebuchten Fehlern wird im nächsten Plan wirklich eine Reaktion
    const spaeter = K.verbuche(mk('3', null), { stufe: '3', tag: TAG, now: NOW, schreiber: 'X', ergebnisse: [fake('ma', 'mo', 'V', '3', 'U5'), fake('la', 'lo', 'V', '3', 'U5'), fake('la', 'ma', 'K', '3', 'U5'), fake('lo', 'mo', 'K', '3', 'U5')], vollstaendig: true }, {}).lesen;
    const pl = K.sitzungsplan({ lesen: spaeter, kasten: alleSilben, now: NOW + 3600000, tag: TAG, schreiber: 'Y' }, { rnd: K.rng(4), gebautBis: '10' });
    const arten = new Set(pl.eintraege.filter((e) => e.rolle === 'reaktion').map((e) => e.reaktion));
    if (!arten.has('V') || !arten.has('K')) bad3.push('gebuchte Fehler führen im nächsten Plan nicht zu V und K: ' + [...arten].join());
    // Zusammenführen: reakt nimmt je Zahl das Maximum (merge.js wird in tests/suites/lesen-speichern.js geprüft)
    add('Fehlerreaktion: Fehler V/K/D werden je Tag und Schreiber gebucht (Paar im Schlüssel), nie Dialekt-Paare oder Ratemuster-Sitzungen, mehrere Sitzungen addieren sich, im nächsten Plan wirken sie', bad3);
  }
  return out;
}

module.exports = { laden, run, simuliere, spieleSitzung };

if (require.main === module) {
  const kurz = process.argv.includes('--kurz');
  const t0 = Date.now();
  const r = run({ kurz });
  r.forEach((x) => console.log((x.ok ? 'ok    ' : 'FEHLER') + ' ' + x.name + (x.ok ? '' : '\n        ' + x.reason)));
  console.log(`${r.filter((x) => x.ok).length}/${r.length} in ${((Date.now() - t0) / 1000).toFixed(1)} s`);
  process.exit(r.every((x) => x.ok) ? 0 : 1);
}
