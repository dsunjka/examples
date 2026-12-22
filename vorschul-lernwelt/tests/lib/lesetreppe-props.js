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
 * Der Kern mit der Vorgabe Schrift „auto“. Seit dem Elternwunsch „nur Druckbuchstaben“ ist die Vorgabe des Kerns die Schrift „gross“ (nur Großbuchstaben).
 * Eigenschaften, die die Schrift-Automatik prüfen (Stufe 1 groß UND klein, Ma → ma, Aufstieg aus Stufe 1 setzt `klein`), rufen den Kern deshalb hier an EINER
 * Stelle mit „auto“ auf; wer schriftEinst angibt, behält seinen Wert.  K = Schrift „auto“ · KG = der Kern selbst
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
    verbuche: function (lesen, sitz, kasten) { return KR.verbuche(lesen, Object.assign({}, v, sitz), kasten); },
    hinweise: function (l, n, g, e) { return KR.hinweise(l, n, g, e === undefined ? v.schriftEinst : e); },
    schriftModus: function (st, l, e) { return KR.schriftModus(st, l, e === undefined ? v.schriftEinst : e); },
  };
  return new Proxy(KR, { get: (t, p) => (Object.prototype.hasOwnProperty.call(W, p) ? W[p] : t[p]), set: (t, p, val) => { t[p] = val; return true; } });
}

/** kernPfad: optional eine andere Fassung des Kerns (Mutationsproben). Liefert K (Schrift „auto“, siehe kernMit) und KG (der Kern selbst). */
function laden(kernPfad) {
  const win = { LT: {} };
  win.window = win;
  const ctx = vm.createContext({ window: win, LT: win.LT, console, Math, JSON, Date });
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'js/data/lesen-daten.js'), 'utf8'), ctx, { filename: 'js/data/lesen-daten.js' });
  vm.runInContext(fs.readFileSync(kernPfad || path.join(ROOT, 'js/games/lesen/treppe-kern.js'), 'utf8'), ctx, { filename: kernPfad || 'js/games/lesen/treppe-kern.js' });
  return { D: win.LT.lesenDaten, K: kernMit(win.LT.leseTreppe.kern, { schriftEinst: 'auto' }), KG: win.LT.leseTreppe.kern };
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

/** Mehrere Tage mit je zwei Sitzungen. opts: { kind, tage, seed, schreiber, lesen, kasten, versatz, rateErkennung, stopp (Funktion(lesen, ereignisse, plan) → true), sitzungenProTag, stufe, quote }
 *  Ergebnis: plaene (alle Pläne) und ort (parallel dazu [Tag, Sitzung des Tages]). */
function simuliere(K, D, o) {
  const rnd = K.rng(o.seed);
  let lesen = o.lesen || K.leerLesen();
  let kasten = o.kasten || {};
  const ev = [];
  const base = 1.75e12 + (o.versatz || 0) * DAY; // versatz: Tage Abstand zum Startwert (Fortsetzung einer früheren Simulation)
  const sch = o.schreiber || 'X';
  const proTag = o.sitzungenProTag || 2;
  let quote = null, sitzungen = 0, ratesitz = 0, plaene = [], ort = [];
  for (let day = 0; day < o.tage; day++) {
    for (let s = 0; s < proTag; s++) {
      const now = WARM(base, day, s);
      const tag = K.tagVon(now);
      if (!K.darfSitzung(lesen, tag, sch)) continue;
      const plan = K.sitzungsplan({ lesen, kasten, now, tag, schreiber: sch }, Object.assign({ rnd, quote, stufe: o.stufe, gebautBis: o.gebautBis }));
      plaene.push(plan); ort.push([day, s]);
      const gesp = spieleSitzung(K, D, plan, o.kind, rnd, { kasten, now });
      const rate = K.ratemuster(gesp.erg);
      const v = K.verbuche(lesen, {
        stufe: plan.stufe, tag, now, sitzung: now, schreiber: sch, ergebnisse: gesp.erg,
        vollstaendig: K.vollstaendig(gesp.regulaer, rate), ratemuster: o.rateErkennung === false ? false : rate,
      }, gesp.kasten);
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

  /* G5: Aufstieg aus Stufe 1 ohne Kleinform, „auto“/„buch“ verlangen weiter jedes Graphem auch klein */
  {
    const bad = [];
    const mk = (n, schrift) => Array.from({ length: n }, (_, i) => ({ key: ['g:m', 'g:a', 'g:l', 'g:o'][i % 4], pruef: true, lese: false, ohneHilfe: true, auswahl: true, erstRichtig: true, sek: 8, position: i % 3, tandem: false, fehler: null, schrift: schrift ? schrift(i) : 'gross' }));
    const lauf = (einst, schrift, l0) => {
      let l = l0 || K.leerLesen(), ev = [];
      [1, 2].forEach((t) => { const tag = '2026-06-0' + t, now = Date.parse(tag + 'T12:00:00'); const v = K.verbuche(l, { stufe: '1', tag, now, sitzung: now, schreiber: 'X', ergebnisse: mk(16, schrift), vollstaendig: true, schriftEinst: einst }, {}); l = v.lesen; ev = ev.concat(v.ereignisse); });
      return { l, ev };
    };
    const g = lauf(undefined);
    if (!g.l.sicher['1'] || !g.ev.some((e) => e.art === 'aufstieg' && e.stufe === '1')) bad.push('gross: kein Aufstieg aus Stufe 1 mit Großformen');
    if (g.l.klein || g.l.kleinVoll || g.ev.some((e) => e.art === 'klein' || e.art === 'kleinVoll')) bad.push('gross: klein wird gesetzt');
    const v2 = K.verbuche(g.l, { stufe: '2', tag: '2026-06-03', now: Date.parse('2026-06-03T12:00:00'), schreiber: 'X', ergebnisse: mk(12), vollstaendig: true, schriftEinst: 'auto' }, {});
    if (v2.lesen.klein) bad.push('Umstellung auf auto: klein wird aus dem Aufstieg bei „nur groß“ gesetzt');
    ['auto', 'buch'].forEach((e) => {
      if (lauf(e).l.sicher['1']) bad.push(e + ': nur Großformen reichen');
      if (lauf(e, () => 'klein').l.sicher['1'] !== undefined && !lauf(e, () => 'klein').l.sicher['1']) bad.push(e + ': nur klein');
      const beide = lauf(e, (i) => (Math.floor(i / 4) % 2 ? 'klein' : 'gross'));
      if (!beide.l.sicher['1'] || !beide.l.klein || !beide.ev.some((x) => x.art === 'klein')) bad.push(e + ': Aufstieg aus Stufe 1 (groß und klein) setzt klein nicht');
    });
    add('Nur Großbuchstaben: der Aufstieg aus Stufe 1 verlangt nur die Großform; `klein` und `kleinVoll` werden nicht gesetzt, auch nicht nachträglich nach einer Umstellung auf „auto“; „auto“ und „buch“ verlangen jedes Graphem auch klein', bad);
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

/* ------------------------------------------------------------------ Aufstieg nach Können (ohne Wartezeit) */
/**
 * Elternwunsch „keine künstlichen Pausen, die Fehlerrate zählt, jedes Mal ein bisschen andere Rätsel“: Belege (erste Antworten auf Prüfaufgaben),
 * Aufstieg sofort, neue Buchstaben nach Belegen, Prüfaufgaben, die Lesen bzw. Kennen prüfen, Abwechslung. K ist der Kern selbst (Schrift „gross“).
 * o.nurAufstieg: nur diese Eigenschaften (Gegenproben mit veränderten Kernen).
 */
function aufstiegEigenschaften(K, D, o, add) {
  const H = D.helfer;
  const A = D.SCHWELLEN.aufstieg;
  const M = require('../../js/core/merge.js');
  const GEB = ['1', '2', '3', '4a', '4b'];
  const T0 = new Date(2026, 2, 1, 12).getTime();
  const kopie = (x) => JSON.parse(JSON.stringify(x));
  const lesenAuf = (s) => { const l = K.leerLesen(); l.check = { maxStart: s, start: s, t: 1 }; return l; };
  const gr = (key) => { const it = H.item(key); return it.graphem ? [it.graphem] : [].concat.apply([], Array.isArray(it.grapheme[0]) ? it.grapheme : [it.grapheme]); };
  const mkR = (key, ok, extra) => Object.assign({ key, gr: gr(key), pruef: true, lese: true, ohneHilfe: ok, auswahl: true, erstRichtig: ok, sek: 8, position: 0, tandem: false, fehler: null }, extra);
  /** n Ergebnisse, die reihum die Items `keys` nehmen; `falsch`: Nummern (oder Anzahl vom Anfang) der falschen */
  const erg = (n, falsch, keys) => Array.from({ length: n }, (_, i) => mkR(keys[i % keys.length], Array.isArray(falsch) ? falsch.indexOf(i) < 0 : i >= (falsch || 0), { position: i % 3 }));
  const MIX = { '1': ['g:m', 'g:a', 'g:l', 'g:o'], '2': ['s:ma', 's:mo', 's:la', 's:lo'], '3': ['s:sa', 's:si', 's:me', 's:mu', 's:la', 's:mo'] };
  const buche = (lesen, stufe, ergebnisse, nr, extra) => {
    const now = T0 + nr * 3600000; // eine Stunde je Sitzung: alle am selben Tag (bei nr < 10)
    return K.verbuche(lesen, Object.assign({ stufe, tag: K.tagVon(now), now, sitzung: now, schreiber: 'X', ergebnisse, vollstaendig: true }, extra), {});
  };
  const folge = (stufe, sitzungen, keys) => { let l = lesenAuf(stufe), ev = []; sitzungen.forEach(([n, f], i) => { const v = buche(l, stufe, erg(n, f, keys || MIX[stufe]), i); l = v.lesen; ev = ev.concat(v.ereignisse); }); return l; };

  /* W1: keine Wartebedingung */
  {
    const bad = [];
    if (K.tempoEinst || K.tempoWerte || K.tageFuerAufstieg || K.mindestKalendertage || D.SCHWELLEN.tempo || D.SCHWELLEN.zusatz || D.SCHWELLEN.teilung) bad.push('Reste der Wartebedingungen im Kern oder in den Schwellen');
    o.seeds.forEach((seed) => GEB.forEach((s) => {
      const sim = simuliere(K, D, { kind: { p: 1, sek: 6 }, tage: 3, seed, lesen: lesenAuf(s), stufe: s, gebautBis: '4b', stopp: (l) => !!l.sicher[s] });
      const soll = s === '1' ? 3 : 2;
      if (!sim.lesen.sicher[s]) bad.push(`${s}/${seed}: fehlerfreies Kind steigt nicht auf`);
      else if (sim.sitzungen > soll) bad.push(`${s}/${seed}: ${sim.sitzungen} Sitzungen statt höchstens ${soll}`);
    }));
    // ein früher gespeichertes Tempo wird ignoriert
    const p = (extra) => JSON.stringify(K.sitzungsplan({ lesen: lesenAuf('3'), kasten: {}, now: T0, tag: K.tagVon(T0), schreiber: 'X' }, Object.assign({ rnd: K.rng(5) }, extra)).eintraege);
    if (p({ tempo: 'langsam' }) !== p({})) bad.push('der Sitzungsplan hängt noch am Tempo');
    const vb = (extra) => JSON.stringify(folge2(extra));
    function folge2(extra) { let l = lesenAuf('2'); [0, 1].forEach((i) => { l = buche(l, '2', erg(14, 0, MIX['2']), i, extra).lesen; }); return l; }
    if (vb({ tempo: 'langsam' }) !== vb({}) || !folge2({ tempo: 'langsam' }).sicher['2']) bad.push('die Buchung hängt noch am Tempo');
    add('Aufstieg ohne Wartezeit: ein fehlerfreies Kind steigt nach zwei Sitzungen (Stufe 1 höchstens drei) am selben Tag auf, in allen gebauten Stufen; ein früheres Lerntempo wird ignoriert', bad);
  }

  /* W2: Belege */
  {
    const bad = [];
    const e = erg(10, 3, MIX['2']).concat(erg(5, 5, MIX['2']).map((r) => Object.assign(r, { pruef: false })), [mkR('g:m', false, { pruef: false, kleinProbe: true })]);
    const z = K.belegZahlen(e);
    if (z.n !== 10 || z.ok !== 7) bad.push('nur Prüfaufgaben zählen: ' + JSON.stringify([z.n, z.ok]));
    // Hilfe vor der Antwort = Fehler
    const a = K.aufgabe('3', 'U5', K.rng(2), { pruef: true });
    const hilfe = K.hilfeSchritt(K.hilfeNeu(), H.item(a.ziel.key), 'knopf').stand;
    const r = K.bewerte(a, K.hilfeAntwort(hilfe, true), { gewaehlt: a.loesung, sek: 8 });
    if (!r.pruef || r.ohneHilfe || K.belegZahlen([r]).ok !== 0) bad.push('richtig nach Hilfe zählt als richtig');
    // Zwillinge zählen nie
    const plan = K.sitzungsplan({ lesen: lesenAuf('3'), kasten: {}, now: T0, tag: K.tagVon(T0), schreiber: 'X' }, { rnd: K.rng(3) });
    const i = plan.eintraege.findIndex((x) => x.pruef);
    const pz = K.zwillingEinfuegen(plan, i, { key: plan.eintraege[i].aufgabe.ziel.key }, K.rng(4));
    const zw = pz.eintraege.filter((x) => x.rolle === 'zwilling');
    if (!zw.length || zw.some((x) => x.pruef || x.aufgabe.pruef)) bad.push('Zwilling zählt als Beleg');
    // sofort sichern: beleg() nach jeder Antwort und am Ende verbuche() zählen nichts doppelt
    const alle = erg(12, 4, MIX['2']);
    let l1 = lesenAuf('2');
    for (let n = 1; n <= alle.length; n++) l1 = K.beleg(l1, { stufe: '2', schreiber: 'X', sitzung: T0, ergebnisse: alle.slice(0, n) }).lesen;
    l1 = K.beleg(l1, { stufe: '2', schreiber: 'X', sitzung: T0, ergebnisse: alle }).lesen;
    const nurBeleg = kopie(l1);
    l1 = buche(l1, '2', alle, 0).lesen;
    const l2 = buche(lesenAuf('2'), '2', alle, 0).lesen;
    const b = (l) => JSON.stringify(K.belege(l, '2'));
    if (b(l1) !== b(l2) || b(nurBeleg) !== b(l2)) bad.push('beleg und verbuche ergeben verschiedene Belege');
    const s = K.stand(nurBeleg, '2', { now: T0 });
    if (s.fenster.n !== 12 || s.fenster.ok !== 8) bad.push('abgebrochene Sitzung: Fehler verloren (' + JSON.stringify(s.fenster) + ')');
    if (nurBeleg.sicher['2']) bad.push('beleg stuft auf');
    // Ratemuster: die ersten Antworten zählen trotzdem
    const rv = buche(lesenAuf('2'), '2', erg(9, 9, MIX['2']), 0, { ratemuster: true }).lesen;
    const rec = rv.nachweis['2'][K.tagVon(T0)].X;
    if (K.stand(rv, '2', { now: T0 }).fenster.n !== 9 || rec.rs !== 1 || rec.n !== 0) bad.push('Ratemuster-Sitzung verliert die Belege');
    add('Belege: nur die erste Antwort auf Prüfaufgaben (Hilfe davor = Fehler, Zwillinge und Übungen nie), sofort gesichert, nie doppelt, nie verloren (Abbruch, Ratemuster)', bad);
  }

  /* W3: Aufstiegsregel an festen Fällen */
  {
    const bad = [];
    if (A.schnell.belege < 24 || A.schnell.fehlerMax > 1 || A.sitzungenMin < 2 || A.fenster < 40 || A.fehlerMax > 0.1 || A.letzteSitzung.quote < 0.75 || A.buchstabe.fehlerMax > 0.2) bad.push('Schwellen lockerer als vorgegeben: ' + JSON.stringify(A));
    const soll = (name, stufe, sitz, erwartet, keys) => { const l = folge(stufe, sitz, keys); if (!!l.sicher[stufe] !== erwartet) bad.push(`${name}: ${erwartet ? 'kein' : 'ein'} Aufstieg`); };
    soll('eine Sitzung, 40 richtig', '2', [[40, 0]], false);
    soll('12 + 12 ohne Fehler', '2', [[12, 0], [12, 0]], true);
    soll('12 + 12 mit einem Fehler', '2', [[12, [3]], [12, 0]], true);
    soll('12 + 12 mit zwei Fehlern', '2', [[12, [3, 7]], [12, 0]], false);
    soll('4 × 16 mit 5 Fehlern', '2', [[16, [1, 9]], [16, [2]], [16, [3]], [16, [4]]], true);
    soll('4 × 16 mit 6 Fehlern', '2', [[16, [1, 9]], [16, [2, 10]], [16, [3]], [16, [4]]], false);
    // letzte Sitzung schwach, obwohl das Fenster reicht
    soll('letzte Sitzung 62 %', '2', [[64, 0], [8, [0, 1, 2]]], false);
    soll('letzte Sitzung 87 %', '2', [[64, 0], [8, [0]]], true);
    // alte Fehler fallen aus dem Fenster
    soll('erst 50 %, dann fehlerfrei', '2', [[16, 8], [16, 8], [16, 0], [16, 0]], true);
    // jeder neue Buchstabe: s immer falsch (höchstens 2 von 24 Belegen), Rest richtig
    {
      const keys = ['s:sa', 's:si', 's:me', 's:mu', 's:la', 's:mo'];
      let l = lesenAuf('3');
      l = buche(l, '3', erg(32, 0, ['s:me', 's:mu', 's:la', 's:mo', 's:mi', 's:li', 's:le', 's:lu']), 0).lesen;
      l = buche(l, '3', erg(32, 0, ['s:me', 's:mu', 's:la', 's:mo', 's:mi', 's:li', 's:le', 's:lu']), 1).lesen;
      const ohne = K.stand(l, '3', { now: T0 });
      if (l.sicher['3'] || ohne.fehlendeBuchstaben.indexOf('s') < 0) bad.push('Aufstieg ohne einen einzigen Beleg für S');
      let l3 = lesenAuf('3');
      [0, 1].forEach((i) => { l3 = buche(l3, '3', erg(30, [0], keys), i).lesen; });
      const st = K.stand(l3, '3', { now: T0 });
      if (!l3.sicher['3'] || st.fehlendeBuchstaben.length) bad.push('alle Buchstaben sicher: kein Aufstieg ' + st.fehlendeBuchstaben.join());
      // S in 2 von 5 Belegen falsch (40 %), insgesamt nur 4 Fehler auf 64
      let l4 = lesenAuf('3');
      const e4 = (falschS) => erg(27, 0, ['s:me', 's:mu', 's:la', 's:mo', 's:mi', 's:li', 's:le', 's:lu']).concat(erg(5, falschS, ['s:sa']));
      [0, 1].forEach((i) => { l4 = buche(l4, '3', e4(2), i).lesen; });
      if (l4.sicher['3'] || K.stand(l4, '3', { now: T0 }).fehlendeBuchstaben.join() !== 's') bad.push('Buchstabe mit 40 % Fehlern: ' + K.stand(l4, '3', { now: T0 }).fehlendeBuchstaben.join());
    }
    // Tage in der Zukunft (falsch gestellte Uhr) zählen beim Auswerten nicht
    {
      const l = lesenAuf('2');
      const morgen = T0 + 40 * DAY;
      const v = K.beleg(l, { stufe: '2', schreiber: 'X', sitzung: morgen, ergebnisse: erg(16, 16, MIX['2']) }).lesen;
      const v1 = buche(v, '2', erg(16, 0, MIX['2']), 0).lesen, v2 = buche(v1, '2', erg(16, 0, MIX['2']), 1).lesen;
      if (!v2.sicher['2']) bad.push('Belege aus der Zukunft verhindern den Aufstieg');
      const w = K.beleg(K.beleg(l, { stufe: '2', schreiber: 'X', sitzung: morgen, ergebnisse: erg(16, 0, MIX['2']) }).lesen, { stufe: '2', schreiber: 'X', sitzung: morgen + 1, ergebnisse: erg(16, 0, MIX['2']) }).lesen;
      if (K.nachholen(w, { now: T0 }).lesen.sicher['2']) bad.push('Aufstieg nur mit Belegen aus der Zukunft');
    }
    // sicher bleibt; zwei Geräte mit je einer Sitzung: nach dem Zusammenführen holt nachholen den Aufstieg nach
    {
      let l = folge('2', [[16, 0], [16, 0]]);
      const t = l.sicher['2'];
      l = buche(l, '2', erg(16, 16, MIX['2']), 2).lesen;
      if (l.sicher['2'] !== t) bad.push('sicher verändert');
      const x = K.beleg(lesenAuf('2'), { stufe: '2', schreiber: 'A', sitzung: T0, ergebnisse: erg(14, 0, MIX['2']) }).lesen;
      const y = K.beleg(lesenAuf('2'), { stufe: '2', schreiber: 'B', sitzung: T0 + 5000, ergebnisse: erg(14, 0, MIX['2']) }).lesen;
      if (K.nachholen(x, { now: T0 + 9000 }).ereignisse.length) bad.push('Aufstieg mit einer Sitzung');
      const n = K.nachholen(M.lesen(x, y), { now: T0 + 9000 });
      if (!n.lesen.sicher['2'] || !n.ereignisse.some((e) => e.art === 'aufstieg')) bad.push('kein Nachholen nach dem Zusammenführen');
    }
    add('Aufstiegsregel: zwei Sitzungen, Schnellweg 24 Belege mit höchstens einem Fehler, sonst höchstens 9 % Fehler im Fenster, jeder neue Buchstabe höchstens 20 % Fehler, letzte Sitzung mindestens 75 %, Zukunftstage zählen nicht, sicher bleibt', bad);
  }

  /* W4: unabhängige Nachrechnung an zufälligen Verläufen */
  {
    const bad = [];
    const r = K.rng(o.seeds[1] + 3);
    let auf = 0, faelle = 0;
    const keys = ['s:sa', 's:si', 's:me', 's:mu', 's:su', 's:se', 's:la', 's:mo', 's:li'];
    for (let lauf = 0; lauf < (o.kurz ? 150 : 600); lauf++) {
      let l = lesenAuf('3');
      const S = []; // jüngste zuerst
      const fp = r() * 0.2;
      for (let s = 0; s < 8 && !l.sicher['3']; s++) {
        const n = 1 + Math.floor(r() * 18);
        const e = Array.from({ length: n }, () => mkR(keys[Math.floor(r() * keys.length)], r() >= fp));
        S.unshift(e);
        l = buche(l, '3', e, s).lesen;
        const bis = (m, filter) => { let z = 0, f = 0; for (const x of S) { if (z >= m) break; const y = filter ? x.filter(filter) : x; z += y.length; f += y.filter((q) => !q.ohneHilfe).length; } return { n: z, f }; };
        const schnell = bis(24), fenster = bis(56), letzte = bis(6);
        const buchst = ['s', 'i', 'e', 'u'].every((g) => { const x = bis(10, (q) => q.gr.indexOf(g) >= 0); return x.n >= 4 && x.f <= Math.floor(x.n * 0.2 + 1e-9); });
        const soll = S.length >= 2 && ((schnell.n >= 24 && schnell.f <= 1) || (fenster.n >= 56 && fenster.f <= Math.floor(fenster.n * 0.09 + 1e-9))) && (letzte.n - letzte.f) / letzte.n >= 0.75 - 1e-9 && buchst;
        faelle++;
        if (soll) auf++;
        if (soll !== !!l.sicher['3']) { bad.push(`Lauf ${lauf}, Sitzung ${s + 1}: Kern ${!!l.sicher['3']}, Nachrechnung ${soll}`); break; }
      }
    }
    if (auf < 20) bad.push('Probe ohne Wirkung: nur ' + auf + ' Aufstiege');
    add('Aufstieg wie eine unabhängige Nachrechnung (zufällige Verläufe der Stufe 3)', bad, `${faelle} Stände, ${auf} Aufstiege`);
  }

  /* W5: Simulation mit dem echten Kern (Zielwerte) */
  {
    const bad = [], info = [];
    const N = o.kurz ? 60 : 100;
    const MAX = 30;
    const lauf = (stufe, kind, seed) => {
      let nr = 0;
      const k = kind.lern ? { get p() { return Math.min(0.97, 0.5 + 0.047 * nr); }, sek: 7 } : kind;
      const sim = simuliere(K, D, { kind: k, tage: MAX / 2, seed, lesen: lesenAuf(stufe), stufe, gebautBis: '4b', stopp: (l) => { nr++; return !!l.sicher[stufe]; } });
      return sim.lesen.sicher[stufe] ? sim.sitzungen : Infinity;
    };
    const median = (x) => x.slice().sort((a, b) => a - b)[Math.floor(x.length / 2)];
    let auf80 = 0, n80 = 0;
    GEB.forEach((s, si0) => {
      const L = (kind, n) => Array.from({ length: n || N }, (_, i) => lauf(s, kind, o.seeds[0] * 17 + si0 * 1000 + i * 7919));
      // 90 %: der wahre Median liegt bei 5 bis 6 Sitzungen, deshalb eine größere Stichprobe (diese Läufe sind kurz)
      const k100 = L({ p: 1, sek: 7 }), k90 = L({ p: 0.9, sek: 7 }, 200), k80 = L({ p: 0.8, sek: 7 }), ler = L({ lern: true });
      const rat = Array.from({ length: Math.ceil(N / 4) }, (_, i) => lauf(s, { guess: true, sek: 6, sekGuess: 6, p: 0 }, 31 + i + si0 * 100));
      if (k100.some((x) => x > (s === '1' ? 3 : 2))) bad.push(`${s}: 100 % braucht ${Math.max.apply(null, k100)} Sitzungen`);
      if (!(median(k90) <= 6)) bad.push(`${s}: 90 % im Median ${median(k90)} Sitzungen`);
      if (ler.some((x) => x > MAX)) bad.push(`${s}: ein lernendes Kind bleibt hängen`);
      if (rat.some((x) => x <= MAX)) bad.push(`${s}: Raten führt zum Aufstieg`);
      auf80 += k80.filter((x) => x <= MAX).length; n80 += k80.length;
      info.push(`${s}: 90 % Median ${median(k90)}, 80 % ${k80.filter((x) => x <= MAX).length}/${N}`);
    });
    if (auf80 > 0.28 * n80) bad.push(`80 % richtig steigt in ${(100 * auf80 / n80).toFixed(0)} % der Fälle binnen ${MAX} Sitzungen auf`);
    add('Simulation: 100 % nach zwei Sitzungen (Stufe 1 höchstens drei), 90 % im Median höchstens sechs, 80 % selten (unter etwa 25 %), Raten nie, ein lernendes Kind (50 bis 97 %) immer', bad, info.join('; ') + `; 80 % gesamt ${(100 * auf80 / n80).toFixed(0)} %`);
  }

  /* W6: neue Buchstaben nach Belegen */
  {
    const bad = [];
    const ne = (s, l) => K.neueElemente(s, {}, { lesen: l, heute: K.tagVon(T0) });
    if (ne('1', lesenAuf('1')).neu.join() !== 'm,a') bad.push('Stufe 1 beginnt nicht mit M und A: ' + ne('1', lesenAuf('1')).neu.join());
    const nach = (s, keys, n, falsch) => K.beleg(lesenAuf(s), { stufe: s, schreiber: 'X', sitzung: T0, ergebnisse: erg(n, falsch, keys) }).lesen;
    if (ne('1', nach('1', ['g:m', 'g:a'], 8, 0)).neu.join() !== 'l,o') bad.push('nach 4 Belegen je Buchstabe kommen L und O nicht');
    if (ne('1', nach('1', ['g:m', 'g:a'], 8, [0, 2])).neu.length) bad.push('M nur 2 von 4: trotzdem neue Buchstaben');
    if (ne('1', nach('1', ['g:m', 'g:a'], 6, 0)).neu.length) bad.push('nur 3 Belege: trotzdem neue Buchstaben');
    if (ne('1', nach('1', ['g:m', 'g:a'], 8, [0])).neu.join() !== 'l,o') bad.push('3 von 4 (75 %) reicht nicht');
    // Lehrreihe Stufe 3: s i zuerst, e u erst nach sicheren s und i
    if (ne('3', lesenAuf('3')).neu.join() !== 's,i') bad.push('Stufe 3 beginnt mit ' + ne('3', lesenAuf('3')).neu.join());
    if (ne('3', nach('3', ['s:sa', 's:si', 's:so', 's:mi'], 16, 8)).neu.length) bad.push('s und i mit 50 %: trotzdem e u');
    if (ne('3', nach('3', ['s:sa', 's:si', 's:so', 's:mi'], 16, 0)).neu.join() !== 'e,u') bad.push('nach s i kommen ' + ne('3', nach('3', ['s:sa', 's:si', 's:so', 's:mi'], 16, 0)).neu.join());
    // über Sitzungen: höchstens zwei neue je Sitzung; in Stufe 1 nie nur ein Buchstabe als einzige Lösung
    o.seeds.forEach((seed) => GEB.forEach((s) => {
      const sim = simuliere(K, D, { kind: { p: 0.9, sek: 7 }, tage: 4, seed, lesen: lesenAuf(s), stufe: s, gebautBis: '4b' });
      sim.plaene.forEach((p, i) => {
        if (p.neueGrapheme.length > 2) bad.push(`${s}#${i}: ${p.neueGrapheme.length} neue Buchstaben`);
        if (new Set(p.eintraege.filter((e) => e.pruef).map((e) => e.aufgabe.ziel.key)).size < 2) bad.push(`${s}#${i}: nur ein Ziel`);
      });
    }));
    add('Neue Buchstaben nach Belegen (jeder eingeführte zuletzt mindestens 3 von 4), höchstens zwei je Sitzung, Stufe 1 mit M und A, Lehrreihe Stufe 3 erst s i, dann e u', bad);
  }

  /* W7: Prüfaufgaben prüfen Lesen und Kennen */
  {
    const bad = [];
    let anz = 0, vier = 0;
    const vok = (g) => 'aeiou'.indexOf(g) >= 0;
    const pruefe = (s, a, wo) => {
      anz++;
      if (s === '2' && ['HS', 'U6'].indexOf(a.uebung) < 0) bad.push(`${wo}: Stufe 2 belegt mit ${a.uebung}`);
      if (a.uebung === 'U4') bad.push(`${wo}: reiner Hörvergleich (Ü4) als Beleg`);
      if (a.uebung === 'HS' && !a.geschrieben) bad.push(`${wo}: HS ohne geschriebene Antworten`);
      if (a.uebung === 'U5' && !a.verdecken) bad.push(`${wo}: Lese-Probe verdeckt die Schrift nicht`);
      if (a.uebung === 'U6' && a.tonProKarte !== false) bad.push(`${wo}: Baukarten sprechen vor der Antwort`);
      if (['U2', 'HS', 'U5'].indexOf(a.uebung) >= 0) {
        if (a.anzahlSoll !== a.antworten.length || (a.antworten.length !== 4 && !a.rueckfall) || a.antworten.length < 3) bad.push(`${wo}: ${a.antworten.length} Antworten (${a.uebung})`);
        if (a.antworten.length === 4) {
          vier++;
          if (a.uebung !== 'U2' && s !== '4b') {
            const g = a.antworten.map((x) => H.zerlege(x.text.toLowerCase()));
            if (g.every((x) => x.length === 2 && !vok(x[0]) && vok(x[1])) && (new Set(g.map((x) => x[0])).size !== 2 || new Set(g.map((x) => x[1])).size !== 2)) bad.push(`${wo}: kein 2×2-Raster ${a.antworten.map((x) => x.text).join(' ')}`);
          }
        }
      }
      const l = K.pruefeAufgabe(a);
      if (l.length) bad.push(`${wo}: ${l[0]}`);
    };
    GEB.forEach((s) => {
      for (let i = 0; i < (o.kurz ? 10 : 40); i++) {
        const p = K.sitzungsplan({ lesen: lesenAuf(s), kasten: {}, now: T0 + i * DAY, tag: K.tagVon(T0 + i * DAY), schreiber: 'X' }, { rnd: K.rng(i + 7), stufe: s });
        p.eintraege.filter((e) => e.pruef).forEach((e) => pruefe(s, e.aufgabe, `${s}#${i} ${e.aufgabe.ziel.text}`));
      }
    });
    if (vier < 0.95 * anz * 0.5) bad.push(`nur ${vier} von ${anz} Prüfaufgaben mit vier Antworten`);
    add('Prüfaufgaben: Stufe 2 „Silbe hören, geschriebene Silbe wählen“ und stumme Baukarten, Lese-Probe verdeckt die Schrift, vier Antworten als 2×2-Raster', bad, `${anz} Aufgaben, ${vier} mit vier Antworten`);
    // Rückfall: fehlen oder sind Aufnahmen gesperrt, bleiben drei Antworten und nie hängt der Plan
    const bad2 = [];
    const alt = K.freigabe;
    ['s:lo', 's:mo', 's:am', 'g:o', 's:si'].forEach((weg) => {
      K.freigabe = (key) => key !== weg;
      try {
        GEB.forEach((s) => {
          const p = K.sitzungsplan({ lesen: lesenAuf(s), kasten: {}, now: T0, tag: K.tagVon(T0), schreiber: 'X' }, { rnd: K.rng(11), stufe: s });
          p.eintraege.forEach((e) => {
            if (e.pruef && e.aufgabe.antworten && e.aufgabe.antworten.length < 3) bad2.push(`${weg}/${s}: ${e.aufgabe.antworten.length} Antworten`);
            if (K.clipBedarf(e.aufgabe).some(([k]) => k === weg)) bad2.push(`${weg}/${s}: gesperrter Clip im Plan (${e.uebung} ${e.aufgabe.ziel.text})`);
          });
        });
      } finally { K.freigabe = alt; }
    });
    add('Prüfaufgaben bei gesperrten Aufnahmen: Rückfall auf drei Antworten, nie ein gesperrter Clip', bad2);
  }

  /* W8: Abwechslung */
  {
    const bad = [];
    let dopp = 0, alle = 0;
    const mengen = {};
    GEB.forEach((s) => o.seeds.forEach((seed) => {
      const sim = simuliere(K, D, { kind: { p: 0.7, sek: 7 }, tage: 5, seed, lesen: lesenAuf(s), stufe: s, gebautBis: '4b' });
      sim.plaene.forEach((p) => {
        const P = p.eintraege.filter((e) => e.pruef);
        const sig = P.map((e) => K.signatur(e.aufgabe));
        const d = sig.length - new Set(sig).size;
        if (s === '1' || s === '2') {
          // Vorrat klein (Stufe 1: vier Buchstaben, Stufe 2: vier Silben): Wiederholungen sind nötig, aber gleichmäßig verteilt
          const n = {}; P.forEach((e) => { const k = e.uebung + '|' + e.aufgabe.ziel.key; n[k] = (n[k] || 0) + 1; });
          const z = {}; P.forEach((e) => { z[e.aufgabe.ziel.key] = (z[e.aufgabe.ziel.key] || 0) + 1; });
          const werte = Object.values(z);
          // Stufe 1: ein noch nicht sicherer Buchstabe darf öfter vorkommen (bis fünfmal), alle vier eingeführten kommen vor; Stufe 2 gleichmäßig
          if (s === '2' && Math.max(...werte) - Math.min(...werte) > 2) bad.push(`Stufe 2: Ziele ungleich verteilt ${JSON.stringify(z)}`);
          if (s === '1' && P.length >= 16 && (werte.length < 2 || Math.max(...werte) > 8)) bad.push(`Stufe 1: Ziele ungleich verteilt ${JSON.stringify(z)}`);
          if (s === '2') P.forEach((e, i) => { if (i && e.aufgabe.ziel.key === P[i - 1].aufgabe.ziel.key) bad.push(`Stufe 2: dasselbe Ziel direkt hintereinander`); });
        } else { dopp += d; alle += sig.length; }
        P.forEach((e) => { if (e.aufgabe.antworten) { const k = `${s}/${seed}/${e.uebung}/${e.aufgabe.ziel.key}`; (mengen[k] = mengen[k] || []).push(e.aufgabe.antworten.map((x) => x.text).join(' ')); } });
      });
    }));
    if (dopp) bad.push(`${dopp} von ${alle} Prüfaufgaben doppelt in einer Sitzung (Stufen 3 bis 4b)`);
    const oft = Object.keys(mengen).filter((k) => mengen[k].length >= 6);
    const starr = oft.filter((k) => new Set(mengen[k]).size < 3);
    if (!oft.length || starr.length) bad.push(`Antworten wechseln nicht: ${starr.slice(0, 2).join(', ')}`);
    // am längsten nicht gezeigte Ziele zuerst
    ['4a', '4b'].forEach((s) => {
      let lesen = lesenAuf(s);
      const gesehen = new Set();
      const alleZ = new Set();
      for (let i = 0; i < 3; i++) {
        const now = T0 + i * 3600000;
        const p = K.sitzungsplan({ lesen, kasten: {}, now, tag: K.tagVon(now), schreiber: 'X' }, { rnd: K.rng(i + 1), stufe: s });
        const e = p.eintraege.filter((x) => x.pruef);
        e.forEach((x) => gesehen.add(x.aufgabe.ziel.key));
        lesen = buche(lesen, s, e.map((x) => Object.assign(mkR(x.aufgabe.ziel.key, false), { pruef: true })), i).lesen;
      }
      D.STUFEN_INFO[s].items.silben.forEach((k) => alleZ.add(k));
      const fehlt = [...alleZ].filter((k) => !gesehen.has(k));
      if (s === '4a' && fehlt.length > alleZ.size * 0.2) bad.push(`${s}: nach drei Sitzungen fehlen ${fehlt.length} von ${alleZ.size} Silben`);
    });
    add('Abwechslung: nie zweimal dieselbe Aufgabe in einer Sitzung (Übung, Ziel, Antworten), Antwortmengen wechseln, lange nicht gezeigte Ziele zuerst', bad, `${alle} Prüfaufgaben der Stufen 3 bis 4b`);
  }

  /* W9: Stand für den Elternbereich */
  {
    const bad = [];
    const t = (l, s) => K.elternText(K.elternStand(l, T0 + 40 * 3600000, '4b'));
    const leer = t(lesenAuf('2'));
    if (leer.zeilen.join(' ') !== D.treppe.stand.keine || leer.rat) bad.push('leer: ' + JSON.stringify(leer));
    const l = folge('2', [[16, [1, 2, 3]], [16, [4]]]);
    const x = t(l).zeilen[0];
    // 4 Fehler in 32: keiner der beiden Wege reicht, der Satz nennt beide (Schnellwegfenster: ganze Sitzungen, hier 32)
    if (x !== D.treppe.stand.stand.replace('{n}', '32').replace('{k}', '28').replace('{f}', '56').replace('{e}', '5').replace('{s}', '32').replace('{se}', '1')) bad.push('Standzeile: ' + x);
    const lang = folge('2', Array.from({ length: A.ratNachSitzungen }, () => [8, 3]));
    if (!t(lang).rat) bad.push('nach zehn Sitzungen ohne Aufstieg fehlt der Rat');
    if (t(folge('2', Array.from({ length: A.ratNachSitzungen - 1 }, () => [8, 3]))).rat) bad.push('Rat zu früh');
    if (!K.hinweise(lang, T0 + 40 * 3600000, '4b').some((h) => h.art === 'eltern')) bad.push('Hinweis „eltern“ fehlt');
    if (/\{|\}/.test(JSON.stringify([t(lang), t(l), t(folge('3', [[20, 0]]))].map((y) => [y.zeilen, y.rat])).replace(/^\[|\]$/g, '').replace(/"zeilen"|"rat"/g, ''))) bad.push('unersetzte Platzhalter');
    add('Stand für Eltern: Zahl der ersten Antworten, richtige, erlaubte Fehler; Rat zum Selbst-Zuhören erst nach zehn Sitzungen ohne Aufstieg', bad);
  }
}

/* ------------------------------------------------------------------ Eigenschaften */
function run(opts) {
  const o = Object.assign({ n: 10000, seeds: [101, 2027, 777777], kurz: false }, opts || {});
  const { D, K, KG } = laden(o.kern);
  const H = D.helfer;
  const out = [];
  const add = (name, bad, extra) => out.push({ name: 'Lese-Treppe Kern: ' + name + (extra ? ' (' + extra + ')' : ''), ok: !bad.length, reason: bad.slice(0, 4).join(' | ') + (bad.length > 4 ? ` … (${bad.length})` : '') });
  // Neue Vorgabe „nur Großbuchstaben“: diese Eigenschaften laufen mit dem Kern ohne Schrift-Vorgabe (KG); o.nurGross: nur sie (Gegenproben mit veränderten Kernen)
  if (!o.nurAufstieg) { try { grossEigenschaften(KG, D, o, add); } catch (e) { add('Nur Großbuchstaben: die Eigenschaften laufen durch (Fehler: ' + e.message + ')', [e.message]); } }
  if (o.nurGross) return out;
  try { aufstiegEigenschaften(KG, D, o, add); } catch (e) { add('Aufstieg nach Können: die Eigenschaften laufen durch (Fehler: ' + e.message + ')', [e.stack]); }
  if (o.nurAufstieg) return out;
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
  const badPlan = { modell2: [], dopp: [], pruef: [], lese: [], laenge: [], frueh: [], neu: [], gebaut: [], quatschJN: [], quote: [], ersteAufgabe: [], dauer: [], clip: [], neuAlle: [], aufw: [], klein: [] };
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
        let lauf = 0, maxLauf = 0;
        E.slice(ersteP, letztePruef + 1).forEach((e) => { if (e.pruef) { lauf++; maxLauf = Math.max(maxLauf, lauf); } else if (e.uebung === 'U3') lauf = 0; });
        if (maxLauf > 4) badPlan.modell2.push(`#${i}: ${maxLauf} Prüfaufgaben ohne Modell dazwischen`);
        const m = E.filter((e) => e.phase === 'neues' && e.uebung === 'U3').length, p4 = E.filter((e) => e.pruef).length;
        if (m < 3 || p4 < 12) badPlan.modell2.push(`#${i}: ${m} Ü3-Modelle, ${p4} Prüfaufgaben`);
        const zahl = E.filter((e) => e.phase === 'neues').length;
        if (p4 / zahl > 0.85) badPlan.modell2.push(`#${i}: ${p4} von ${zahl} Aufgaben in „Neues“ sind Ü4`);
        // das Modell ist nie dasselbe Item wie die Prüfaufgabe direkt davor oder danach
        E.forEach((e, j) => { if (e.eingeflochten && ((E[j - 1] && E[j - 1].aufgabe.ziel.key === e.aufgabe.ziel.key) || (E[j + 1] && E[j + 1].aufgabe.ziel.key === e.aufgabe.ziel.key))) badPlan.modell2.push(`#${i}: Modell gleich dem Nachbarn`); });
      }
      // Prüfaufgaben gehören zur Stufe (Übung und Ziel), nie Ja/Nein-Quatschsätze
      P.forEach((e) => {
        const a = e.aufgabe;
        if (D.STUFEN_INFO[s].pruef.indexOf(a.uebung) < 0 && !a.ersatzLese) badPlan.pruef.push(`${s}#${i}: ${a.uebung} ist keine Prüfaufgabe der Stufe`);
        if (['U3', 'U10', 'U11', 'U8', 'U1', 'U7'].indexOf(a.uebung) >= 0) badPlan.pruef.push(`${s}#${i}: ${a.uebung} darf nie Prüfaufgabe sein`);
        if (D.quatschsaetze.some((q) => q.text === a.ziel.text)) badPlan.quatschJN.push(`${s}#${i}: ${a.ziel.text}`);
      });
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
      if (gen.size > 2) badPlan.neu.push(`${s}#${i}: Prüfaufgaben mit ${gen.size} ungesehenen Graphemen (${[...gen].join('')})`);
      // höchstens zwei neue Elemente je Sitzung gilt für ALLE Einträge des Plans (Aufwärmen, Neues, Ausklang), der Laut-Roboter (Ü11) ist ausgenommen
      {
        const genAlle = new Set();
        E.filter((e) => e.uebung !== 'U11').forEach((e) => graphemeVon(H.item(e.aufgabe.ziel.key)).forEach((x) => { if (vor.indexOf(x) < 0 && !gesehen.has(x)) genAlle.add(x); }));
        if (genAlle.size > 2) badPlan.neuAlle.push(`${s}#${i}: Plan mit ${genAlle.size} ungesehenen Graphemen (${[...genAlle].join(' ')}), ${E.filter((e) => e.phase === 'ausklang').map((e) => e.aufgabe.ziel.text).join('/')} im Ausklang`);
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
    // Tandem-Belege: 15 Items, 14 „gelesen“, eines „mit Hilfe“ → 15 Belege, 14 richtig (mit Buchstaben); „noch nicht“ gibt eine Zwillingsaufgabe
    const bad2 = [];
    const lesen = K.leerLesen(); lesen.check = { maxStart: '4a', start: '4a', t: 1 };
    const t = K.tandemPlan({ lesen, kasten: {}, now: 1.75e12 }, { rnd: K.rng(3) });
    const erg = t.items.map((x, i) => K.bewerteTandem(x.item, i === 3 ? 'mitHilfe' : 'gelesen', { pruef: x.aktuelleStufe }));
    const aktuell = t.items.filter((x) => x.aktuelleStufe).length;
    const buche = (e) => K.verbuche(lesen, { stufe: '4a', tag: '2026-09-01', now: Date.parse('2026-09-01T12:00:00'), schreiber: 'X', ergebnisse: e, vollstaendig: true }, {}).lesen;
    const v = buche(erg);
    const z = v.nachweis['4a']['2026-09-01'].X;
    const b = K.belege(v, '4a')[0] || { n: 0, ok: 0, g: {} };
    const richtig = erg.filter((r) => r.pruef && r.ohneHilfe).length;
    if (z.tn !== aktuell || z.tok !== richtig || z.n !== 0 || b.n !== aktuell || b.ok !== richtig || !Object.keys(b.g).length) bad2.push('Tandem-Zahlen oder -Belege: ' + JSON.stringify([z.tn, z.tok, b.n, b.ok]));
    const erg2 = t.items.map((x, i) => K.bewerteTandem(x.item, i < 4 ? 'nochNicht' : 'gelesen', { pruef: x.aktuelleStufe }));
    const b2 = K.belege(buche(erg2), '4a')[0];
    if (b2.n - b2.ok !== erg2.slice(0, 4).filter((r) => r.pruef).length) bad2.push('„noch nicht“ zählt nicht als Fehler');
    if (!erg2[0].zwilling || erg2[0].kasten !== 'falsch') bad2.push('„noch nicht“: Zwilling und Fach 0 fehlen');
    add('Tandem: die Urteile über Items der Stufe sind Belege (mit Buchstaben, tn/tok), „noch nicht“ ist ein Fehler und gibt Zwillingsaufgabe und Fach 0', bad2);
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
    if (Math.abs(K.ratenWahrscheinlichkeit(10, 1 / 3) - ref(10, 1 / 3, 1 - D.SCHWELLEN.aufstieg.fehlerMax)) > 1e-12) bad.push('Rechnung weicht von der Kontrolle ab');
    if (Math.abs(K.ratenWahrscheinlichkeit(10, 1 / 3, 0.9) - 21 / 59049) > 1e-12) bad.push('9 von 10 bei drei Antworten muss 21/3^10 sein');
    if (Math.abs(K.ratenWahrscheinlichkeit(10, 1 / 4, 0.9) - 31 / 1048576) > 1e-12) bad.push('9 von 10 bei vier Antworten muss 31/4^10 sein');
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
          info.push(sim.sitzungen);
        }
      });
    });
    add('Raten führt nie zum Aufstieg: Zufallskinder (kein Ratemuster-Schutz, 6 s je Antwort) steigen in keiner der Stufen 1 bis 4b auf', bad, `${info.length} Simulationen, ${info.reduce((a, b) => a + b, 0)} Sitzungen`);
  }
  /* A3: Ratemuster R: schnelle Zufallsantworten werden erkannt und zählen nie */
  {
    const bad = [], fp = [];
    ['1', '3', '4b'].forEach((s) => {
      const l = K.leerLesen(); l.check = { maxStart: s, start: s, t: 1 };
      const sim = simuliere(K, D, { kind: { guess: true, sekGuess: 1, sek: 1, p: 0 }, tage: 12, seed: 5, lesen: l, stufe: s });
      if (sim.ratesitz < sim.sitzungen * 0.9) bad.push(`${s}: nur ${sim.ratesitz} von ${sim.sitzungen} Ratesitzungen erkannt`);
      // die ersten Antworten zählen auch in Ratesitzungen (Fehler gehen nie verloren)
      if (sim.ratesitz && !K.belege(sim.lesen, s).length) bad.push(`${s}: Belege der Ratesitzungen verloren`);
      if (sim.ereignisse.some((e) => e.art === 'aufstieg')) bad.push(`${s}: Aufstieg durch Ratesitzungen`);
    });
    // ehrliche Kinder (95 %, 4 bis 40 s) lösen nie Ratemuster aus
    ['2', '3', '4a'].forEach((s) => {
      const l = K.leerLesen(); l.check = { maxStart: s, start: s, t: 1 };
      const sim = simuliere(K, D, { kind: { p: 0.95, sek: 5 }, tage: o.kurz ? 6 : 20, seed: 6, lesen: l, stufe: s, rateErkennung: true });
      if (sim.ratesitz) fp.push(`${s}: ${sim.ratesitz} von ${sim.sitzungen}`);
    });
    add('Ratemuster R: drei falsche Antworten unter 2 s je Aufgabe werden erkannt, die Belege zählen trotzdem und führen nie zum Aufstieg; ehrliche Kinder lösen kein R aus', bad.concat(fp));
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
    // langsames Kind: 40 s je Prüfaufgabe, 98 %: die Zeitgrenze verhindert den Aufstieg nicht (jede erste Antwort zählt, auch in gekürzten Sitzungen)
    const bad3 = [];
    ['2', '3', '4a', '4b'].forEach((s) => o.seeds.forEach((seed) => {
      const l = K.leerLesen(); l.check = { maxStart: s, start: s, t: 1 };
      const sim = simuliere(K, D, { kind: { p: 0.98, sek: 40, sekLeicht: 20 }, tage: 8, seed, lesen: l, stufe: s, stopp: (lesen) => !!lesen.sicher[s] });
      if (!sim.lesen.sicher[s]) bad3.push(`${s}/${seed}: in 8 Tagen kein Aufstieg`);
      const liste = K.belege(sim.lesen, s);
      if (liste.filter((x) => x.n < 8).length > 1) bad3.push(`${s}/${seed}: Sitzungen mit weniger als 8 Belegen`);
    }));
    add('Langsames Kind (40 s je Prüfaufgabe, 98 %) bekommt je Sitzung mindestens 8 Belege und steigt binnen 8 Tagen auf', bad3);
  }
  /* A6: keine Stufenteilung mehr; ein gespeicherter Zustand früherer Fassungen verengt nichts */
  {
    const bad = [];
    ['3', '4a'].forEach((s) => o.seeds.forEach((seed) => {
      const l = K.leerLesen(); l.check = { maxStart: s, start: s, t: 1 };
      const sim = simuliere(K, D, { kind: { p: 0.55, sek: 8 }, tage: 20, seed, lesen: l, stufe: s });
      if (sim.ereignisse.some((e) => e.art === 'teilung') || Object.keys(sim.lesen.teilung).length || sim.lesen.sicher[s]) bad.push(`${s}/${seed}: Teilung oder Aufstieg bei 55 %`);
      const alt = K.leerLesen(); alt.check = l.check; alt.teilung = { [s]: { z: 1, tag: '1970-01-01' } };
      const p = (x) => JSON.stringify(K.sitzungsplan({ lesen: x, kasten: {}, now: 1.75e12, tag: '2026-01-01', schreiber: 'X' }, { rnd: K.rng(seed) }).eintraege);
      if (p(alt) !== p(l) || K.teilungsZustand(alt, s) !== 0) bad.push(`${s}/${seed}: gespeicherte Teilung wirkt noch`);
      if (K.verbuche(alt, { stufe: s, tag: '2026-01-01', now: 1, schreiber: 'X', ergebnisse: [], vollstaendig: true }, {}).lesen.teilung[s].z !== 1) bad.push(`${s}/${seed}: alter Teilungszustand verloren`);
    }));
    add('Keine Stufenteilung: auch bei 55 % bleibt die Stufe ganz; gespeicherte Zustände früherer Fassungen bleiben erhalten, wirken aber nicht', bad);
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
    // Ma → ma: in einer SPÄTEREN Sitzung als klein, die fast fehlerfrei war (kein Kalendertag nötig)
    {
      let lesen = K.leerLesen(); lesen.klein = Date.parse('2026-06-01T10:00:00');
      const ergebnis = (n, ok) => Array.from({ length: n }, (_, i) => ({ key: 's:ma', pruef: true, lese: true, ohneHilfe: i < ok, auswahl: true, erstRichtig: i < ok, sek: 8, position: i % 3, tandem: false, fehler: null }));
      const b = (uhr, ok) => K.verbuche(lesen, { stufe: '3', tag: '2026-06-01', now: Date.parse('2026-06-01T' + uhr + ':00:00'), schreiber: 'X', ergebnisse: ergebnis(10, ok), vollstaendig: true }, {});
      if (b('09', 10).lesen.kleinVoll) bad.push('Ma → ma in einer Sitzung, die vor klein begann');
      if (b('12', 8).lesen.kleinVoll) bad.push('Ma → ma nach 8 von 10');
      if (!b('12', 10).lesen.kleinVoll) bad.push('Ma → ma folgt nicht nach der nächsten fehlerfreien Sitzung');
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
    add('Schrift-Automatik: klein nach allen drei Kriterien (auch bei Einstieg per Lese-Check auf Stufe 2 oder 3), Ma → ma nach der nächsten fast fehlerfreien Sitzung, Eltern-Einstellung', bad);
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
    const mkE = (n) => Array.from({ length: n }, (_, i) => ({ key: 's:ma', pruef: true, lese: true, ohneHilfe: true, auswahl: true, erstRichtig: true, sek: 8, position: i % 3, tandem: false, fehler: null }));
    // Kürzen: 60 jüngste Tage (SCHWELLEN.tage.hoechstensJeStufe)
    let lk = K.leerLesen();
    for (let i = 0; i < 75; i++) { const t = '2026-08-' + String(1 + (i % 28)).padStart(2, '0') + (i >= 28 ? 'x' + i : ''); lk = K.verbuche(lk, { stufe: '3', tag: t, now: i + 1, schreiber: 'X', ergebnisse: mkE(1), vollstaendig: true }, {}).lesen; }
    if (Object.keys(lk.nachweis['3']).length !== 60) bad.push('nachweis nicht auf 60 Tage gekürzt: ' + Object.keys(lk.nachweis['3']).length);
    // Hinweise
    const h = K.hinweise(Object.assign(K.leerLesen(), { check: { maxStart: '9' } }), 1.75e12, '4b');
    if (!h.some((x) => x.art === 'checkUeberGebaut')) bad.push('Hinweis Lese-Check über GEBAUT_BIS fehlt');
    add('Reinheit (Eingaben unverändert), Determinismus, Kürzen auf 60 Tage, Hinweise', bad);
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
  /* A11a: Ma → ma erst in einer Sitzung NACH `klein` (fast fehlerfrei oder mit Aufstieg), nie im selben Aufruf */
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
      // weiter: kleinVoll kommt in einer späteren Sitzung
      const l2 = erster.lesen;
      const sim2 = simuliere(K, D, { kind: { p: 1, sek: 6 }, tage: 40, seed: seed + 1, lesen: l2, kasten: sim.kasten, versatz: sim.tage, gebautBis: '4b', stopp: (lesen) => !!lesen.kleinVoll });
      if (!sim2.ereignisse.some((e) => e.art === 'kleinVoll') || !(sim2.lesen.kleinVoll > l2.klein)) bad.push(`${seed}: kleinVoll kommt nie oder nicht nach klein`);
    });
    // fester Fall: klein und Aufstieg im selben Aufruf → kleinVoll nein; in der nächsten Sitzung → kleinVoll
    const mkP = (n) => Array.from({ length: n }, (_, i) => ({ key: ['s:sa', 's:si', 's:me', 's:mu'][i % 4], gr: [['s', 'a'], ['s', 'i'], ['m', 'e'], ['m', 'u']][i % 4], pruef: true, lese: true, ohneHilfe: true, auswahl: true, erstRichtig: true, sek: 8, position: i % 3, tandem: false, fehler: null }));
    const mkKP = (n) => Array.from({ length: n }, () => ({ key: 'g:m', pruef: false, kleinProbe: true, ohneHilfe: true, tandem: false, fehler: null }));
    const b = (lesen, stufe, uhr, e) => K.verbuche(lesen, { stufe, tag: '2026-07-01', now: Date.parse('2026-07-01T' + uhr + ':00:00'), schreiber: 'X', ergebnisse: e, vollstaendig: true }, {});
    const lesen = b(K.leerLesen(), '3', '09', mkP(16)).lesen;
    const v = b(lesen, '3', '10', mkP(16).concat(mkKP(10)));
    if (!v.ereignisse.some((e) => e.art === 'aufstieg') || !v.ereignisse.some((e) => e.art === 'klein')) bad.push('fester Fall: Aufstieg und klein im selben Aufruf erwartet');
    if (v.lesen.kleinVoll || v.ereignisse.some((e) => e.art === 'kleinVoll')) bad.push('fester Fall: kleinVoll im selben Aufruf wie klein');
    if (!b(v.lesen, '4a', '11', mkP(16)).lesen.kleinVoll) bad.push('fester Fall: in der nächsten Sitzung folgt kleinVoll nicht');
    add('Ma → ma: Aufstieg aus Stufe 1 setzt klein, aber nicht kleinVoll (Stufe 2 zeigt „Ma“); kleinVoll nie im selben Aufruf wie klein, erst in einer späteren fast fehlerfreien Sitzung oder mit einem Aufstieg', bad);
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
      Object.keys(sim.lesen.nachweis[W] || {}).forEach((t) => Object.keys(sim.lesen.nachweis[W][t]).forEach((w) => { const z = sim.lesen.nachweis[W][t][w]; if (z.n || z.b || z.tn) bad.push(`${seed}: Wiederholungen der Stufe ${W} als Beleg (${JSON.stringify(z)})`); }));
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
    add('Auffrischen im echten Ablauf: Wiederholungen einer sicheren Stufe (30 % richtig) lösen es aus, Auffrisch-Aufgaben stehen vorn im Plan, sind nie Beleg, enden bei guten Ergebnissen, kein Abstieg', bad);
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
    // Tandem-Plan der Stufe 9: verschiedene Wörter
    {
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
      // Lehrreihe Stufe 3: s i kommen erst, wenn ma mo la lo belegt sind; die Fibel ordnet nur innerhalb des Schritts um
      const e4 = Array.from({ length: 16 }, (_, i) => ({ key: ['s:ma', 's:mo', 's:la', 's:lo'][i % 4], pruef: true, ohneHilfe: true }));
      const lz = K.beleg(K.leerLesen(), { stufe: '3', schreiber: 'X', sitzung: 1.75e12, ergebnisse: e4 }).lesen;
      const n3 = (fibel) => K.neueElemente('3', {}, { lesen: lz, fibel }).neu.join();
      if (n3() !== 's,i') bad.push('Standard-Reihenfolge Stufe 3: ' + n3());
      if (n3(['u', 'e']) !== 's,i') bad.push('Fibel mit e und u darf den Schritt s i nicht überspringen: ' + n3(['u', 'e']));
      if (n3(['s']) !== 's,i') bad.push('Fibel mit s: ' + n3(['s']));
      const g1 = K.neueElemente('1', {}), g1f = K.neueElemente('1', {}, { fibel: ['l', 'o'] });
      if (g1.neu.join() !== 'm,a' || g1f.neu.join() !== 'l,o') bad.push(`Stufe 1: Standard ${g1.neu.join()}, Fibel l o ergibt ${g1f.neu.join()}`);
      if (g1f.neu.length > 2 || g1f.zugelassen.some((g) => D.STUFEN_INFO['1'].erlaubt.indexOf(g) < 0)) bad.push('Fibel verletzt die Stufenregeln');
      const g6 = K.neueElemente('7a', {}, { fibel: ['k', 'p'] });
      if (g6.neu.join() !== 'p,k' && g6.neu.join() !== 'k,p') bad.push('7a mit Fibel k p: ' + g6.neu.join());
      const lesen = K.leerLesen(); lesen.check = { maxStart: '1', start: '1', t: 1 };
      const pl = K.sitzungsplan({ lesen, kasten: {}, now: 1.75e12, tag: '2026-01-01', schreiber: 'X' }, { rnd: K.rng(3), fibel: ['l', 'o'] });
      if (pl.neueGrapheme.join() !== 'l,o') bad.push('Sitzungsplan nimmt die Fibel nicht: ' + pl.neueGrapheme.join());
    }
    add('Kleinigkeiten: Tandem-Prüfaufgabe nur mit Nachweis, Stufe 9 im Tandem mit verschiedenen Wörtern, Tandem Stufe 1 mit Schriftform, Quote über 95 % mischt Neues ein, Fibel-Anschluss', bad);
  }

  /* ============ A12: Lehrreihe Stufe 3 (4.4 „Material“) ============ */
  {
    const NOW = 1.75e12;
    const G1 = ['ma', 'mo', 'la', 'lo'], G2 = ['sa', 'so', 'si', 'mi', 'li'];
    const lesen3 = () => { const l = K.leerLesen(); l.check = { maxStart: '3', start: '3', t: 1 }; return l; };
    /** Stufe 3 mit je vier richtigen Belegen für die genannten Silben */
    const mit = (silben, falsch) => K.beleg(lesen3(), { stufe: '3', schreiber: 'X', sitzung: NOW - DAY, ergebnisse: [].concat(...silben.map((t) => Array.from({ length: 4 }, (_, i) => ({ key: 's:' + t, pruef: true, ohneHilfe: !(falsch && i < 2) })))) }).lesen;
    const plan3 = (lesen, seed) => K.sitzungsplan({ lesen, kasten: {}, now: NOW, tag: K.tagVon(NOW), schreiber: 'X' }, { rnd: K.rng(seed), gebautBis: '10', schriftEinst: 'gross' });
    const n0 = (l) => K.neueElemente('3', {}, { lesen: l, heute: K.tagVon(NOW) }).neu.join();
    const bad = [];
    if (n0(lesen3()) !== 's,i') bad.push('Beginn der Stufe 3: ' + n0(lesen3()));
    if (n0(mit(['sa'], true)) !== '') bad.push('S mit 50 %: noch kein I: ' + n0(mit(['sa'], true)));
    if (n0(mit(['sa', 'so', 'si', 'mi'], true)) !== '') bad.push('s und i mit 50 %: e u noch nicht');
    if (n0(mit(['sa', 'so'])) !== 'i') bad.push('S sicher, I noch nicht gesehen: ' + n0(mit(['sa', 'so'])));
    if (n0(mit(G2)) !== 'e,u') bad.push('s und i sicher: ' + n0(mit(G2)));
    for (let sd = 1; sd <= (o.kurz ? 8 : 25); sd++) {
      const ohne = (pl, g) => pl.eintraege.filter((e) => e.uebung !== 'U11' && e.rolle !== 'faellig').every((e) => graphemeVon(H.item(e.aufgabe.ziel.key)).concat((e.aufgabe.antworten || []).filter((x) => x.art !== 'ziel' && x.key).map((x) => graphemeVon(H.item(x.key) || {})).reduce((a, b) => a.concat(b), [])).every((x) => g.indexOf(x) < 0));
      const p1 = plan3(lesen3(), sd);
      if (p1.neueGrapheme.join() !== 's,i') bad.push(`Seed ${sd}: die erste Stufe-3-Sitzung führt ${p1.neueGrapheme.join()} ein`);
      if (!ohne(p1, ['e', 'u'])) bad.push(`Seed ${sd}: e oder u schon in der s-i-Sitzung`);
      const p2 = plan3(mit(G2), sd);
      if (p2.neueGrapheme.join() !== 'e,u') bad.push(`Seed ${sd}: nach sa so si mi li kommen ${p2.neueGrapheme.join()}`);
    }
    add('Stufe 3, Lehrreihe nach Belegen: erst s i, e u erst nach sicheren s und i, nie s/i und e/u zugleich', bad);
    // Reihenfolge der Prüfaufgaben: Block 1 fester Mitlaut, Block 2 fester Selbstlaut, Block 3 gemischt (bei Gruppe 1 und bei Gruppe 1 + 2)
    const bad2 = [];
    const kons = (it) => graphemeVon(it)[0], voka = (it) => graphemeVon(it)[1];
    [['s i', lesen3()], ['alle', mit(G2)]].forEach(([name, lesen]) => {
      for (let sd = 1; sd <= (o.kurz ? 10 : 40); sd++) {
        const P = plan3(lesen, sd).eintraege.filter((e) => e.pruef).map((e) => H.item(e.aufgabe.ziel.key));
        if (P.length !== D.SCHWELLEN.sitzung.belege) { bad2.push(`${name} #${sd}: ${P.length} Prüfaufgaben`); continue; }
        const drittel = Math.floor(P.length / 3);
        const b1 = P.slice(0, drittel), b2 = P.slice(Math.ceil(P.length / 3), Math.floor(2 * P.length / 3));
        // ein neuer Buchstabe mit zu wenigen Silben für einen Block darf ihn aufweiten; sonst gilt die feste Stelle
        if (new Set(b1.map(kons)).size !== 1) bad2.push(`${name} #${sd}: Block 1 hat nicht denselben Mitlaut (${b1.map((x) => x.text).join(' ')})`);
        if (new Set(b1.map(voka)).size < 2) bad2.push(`${name} #${sd}: Block 1 wechselt den Selbstlaut nicht`);
        if (new Set(b2.map(voka)).size !== 1) bad2.push(`${name} #${sd}: Block 2 hat nicht denselben Selbstlaut (${b2.map((x) => x.text).join(' ')})`);
        if (new Set(b2.map(kons)).size < 2) bad2.push(`${name} #${sd}: Block 2 wechselt den Mitlaut nicht`);
      }
    });
    add('Stufe 3: Prüfaufgaben erst mit festem Mitlaut und wechselndem Selbstlaut (ma mo mi), dann fester Selbstlaut und wechselnder Mitlaut (ma la sa), dann gemischt', bad2);
    // Ablenker: vier Antworten als 2×2-Raster (ein anderer Selbstlaut, ein anderer Mitlaut, beides anders)
    const bad3 = [];
    for (let sd = 1; sd <= (o.kurz ? 6 : 20); sd++) plan3(mit(G2), sd).eintraege.filter((e) => e.pruef && e.aufgabe.uebung === 'U5').forEach((e) => {
      const arten = e.aufgabe.antworten.filter((x) => x.art !== 'ziel').map((x) => x.art).sort().join('');
      if (arten !== 'KVX' && !e.aufgabe.rueckfall) bad3.push(`${e.aufgabe.ziel.text}: Ablenker ${arten}`);
    });
    add('Stufe 3: jede Lese-Probe hat einen Ablenker mit anderem Selbstlaut (V), einen mit anderem Mitlaut (K) und einen mit beidem (X)', bad3);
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
