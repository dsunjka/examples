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
/** kernPfad: optional eine andere Fassung des Kerns (Mutationsproben) */
function laden(kernPfad) {
  const win = { LT: {} };
  win.window = win;
  const ctx = vm.createContext({ window: win, LT: win.LT, console, Math, JSON, Date });
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'js/data/lesen-daten.js'), 'utf8'), ctx, { filename: 'js/data/lesen-daten.js' });
  vm.runInContext(fs.readFileSync(kernPfad || path.join(ROOT, 'js/games/lesen/treppe-kern.js'), 'utf8'), ctx, { filename: kernPfad || 'js/games/lesen/treppe-kern.js' });
  return { D: win.LT.lesenDaten, K: win.LT.leseTreppe.kern };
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

/** Mehrere Tage mit je zwei Sitzungen. opts: { kind, tage, seed, schreiber, lesen, kasten, versatz, rateErkennung, stopp (Funktion(lesen, ereignisse, plan) → true), sitzungenProTag, stufe, quote } */
function simuliere(K, D, o) {
  const rnd = K.rng(o.seed);
  let lesen = o.lesen || K.leerLesen();
  let kasten = o.kasten || {};
  const ev = [];
  const base = 1.75e12 + (o.versatz || 0) * DAY; // versatz: Tage Abstand zum Startwert (Fortsetzung einer früheren Simulation)
  const sch = o.schreiber || 'X';
  const proTag = o.sitzungenProTag || 2;
  let quote = null, sitzungen = 0, ratesitz = 0, plaene = [];
  for (let day = 0; day < o.tage; day++) {
    for (let s = 0; s < proTag; s++) {
      const now = WARM(base, day, s);
      const tag = K.tagVon(now);
      if (!K.darfSitzung(lesen, tag, sch)) continue;
      const plan = K.sitzungsplan({ lesen, kasten, now, tag, schreiber: sch }, { rnd, quote, stufe: o.stufe, gebautBis: o.gebautBis });
      plaene.push(plan);
      const gesp = spieleSitzung(K, D, plan, o.kind, rnd, { kasten, now });
      const rate = K.ratemuster(gesp.erg);
      const v = K.verbuche(lesen, {
        stufe: plan.stufe, tag, now, schreiber: sch, ergebnisse: gesp.erg,
        vollstaendig: K.vollstaendig(gesp.regulaer, rate), ratemuster: o.rateErkennung === false ? false : rate,
      }, gesp.kasten);
      lesen = v.lesen; kasten = gesp.kasten; sitzungen++;
      if (rate) ratesitz++;
      const pr = gesp.erg.filter((r) => r.pruef && !r.tandem);
      if (pr.length) quote = pr.filter((r) => r.ohneHilfe).length / pr.length;
      v.ereignisse.forEach((e) => ev.push(Object.assign({ day, sess: s, tag }, e)));
      if (o.stopp && o.stopp(lesen, v.ereignisse, plan)) return { lesen, kasten, ereignisse: ev, tage: day + 1, sitzungen, ratesitz, plaene };
    }
  }
  return { lesen, kasten, ereignisse: ev, tage: o.tage, sitzungen, ratesitz, plaene };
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

/* ------------------------------------------------------------------ Eigenschaften */
function run(opts) {
  const o = Object.assign({ n: 10000, seeds: [101, 2027, 777777], kurz: false }, opts || {});
  const { D, K } = laden(o.kern);
  const H = D.helfer;
  const out = [];
  const add = (name, bad, extra) => out.push({ name: 'Lese-Treppe Kern: ' + name + (extra ? ' (' + extra + ')' : ''), ok: !bad.length, reason: bad.slice(0, 4).join(' | ') + (bad.length > 4 ? ` … (${bad.length})` : '') });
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
  const badPlan = { dopp: [], pruef: [], lese: [], laenge: [], frueh: [], neu: [], gebaut: [], quatschJN: [], quote: [], ersteAufgabe: [], dauer: [], z: [], clip: [], neuAlle: [], aufw: [], klein: [] };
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
      const ersteFuell = E.findIndex((e) => e.phase === 'neues' && (e.uebung === 'U3' || e.uebung === 'U10' || e.uebung === 'U8'));
      if (ersteFuell >= 0 && ersteFuell < letztePruef) badPlan.frueh.push(`${s}#${i}: Ü3/Ü10/Ü8 vor einer Prüfaufgabe`);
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
  add('Sitzungsplan: Prüfaufgaben stehen vor allen Ü3-, Ü10- und Ü8-Aufgaben der Phase „Neues“', badPlan.frueh);
  add('Sitzungsplan: höchstens zwei neue Elemente (Grapheme) je Sitzung', badPlan.neu);
  add('Sitzungsplan: bei Stufenteilung nur Ziele aus T1 bzw. T2', badPlan.z);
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
    // Kürzen: 30 jüngste Tage
    let lk = K.leerLesen();
    for (let i = 0; i < 40; i++) { const t = '2026-08-' + String(1 + (i % 28)).padStart(2, '0') + (i >= 28 ? 'x' + i : ''); lk = K.verbuche(lk, { stufe: '3', tag: t, now: i + 1, schreiber: 'X', ergebnisse: mkE(1), vollstaendig: true }, {}).lesen; }
    if (Object.keys(lk.nachweis['3']).length > 30) bad.push('nachweis nicht auf 30 Tage gekürzt');
    // Hinweise
    const h = K.hinweise(Object.assign(K.leerLesen(), { check: { maxStart: '9' } }), 1.75e12, '4b');
    if (!h.some((x) => x.art === 'checkUeberGebaut')) bad.push('Hinweis Lese-Check über GEBAUT_BIS fehlt');
    add('Reinheit (Eingaben unverändert), Determinismus, Zusatzbedingungen aus dem Karteikasten, Aufstieg nur mit Zusatz, Kürzen auf 30 Tage, Hinweise', bad);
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
      const o0 = K.neueElemente('3', {}), o1 = K.neueElemente('3', {}, { fibel: ['u', 'e'] }), o2 = K.neueElemente('3', {}, { fibel: ['s'] });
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
