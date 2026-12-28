/* ==========================================================================
   Station „Words“ (E5.1, Klasse 5): Prüflogik der sechs eigenen Aufgabentypen und Erzeuger der acht Fertigkeiten mit je acht Stufen.
   Vorher laden: e5-words-daten.js, -daten2.js, -daten3.js, e5-words-bilder.js, e5-words-pruefen.js. Oberfläche und Anmeldung: e5-words.js.

   ZUSÄTZLICHE FELDER JEDER AUFGABE
     zeig    [{ s: 'de'|'en', t: Text, k?: 'wort'|'satz' }]  Anzeige unter der Frage; [so] markiert, ___ ist eine Lücke
     ton     englischer Text für „Anhören“ (nur mit englischer Gerätestimme), wenn er die Lösung nicht verrät
     tonSol  englischer Text für „Anhören“, der erst mit der Lösung erscheint
   Frage (q), Vorlesetext (say) und Karten enthalten nie Englisch, weil „Vorlesen“ mit der deutschen Stimme spricht.

   TYPEN (given = Antwort)
     e5-words-wahl    wie „choice“: options, a                                                             given: Text
     e5-words-netz    mitte, mitteDe, worte: [Wort], a: [Wörter, die dazugehören]                          given: [Wort …]
     e5-words-aeste   mitte, mitteDe, aeste: [{ v, de }], worte: [Wort], a: { Wort: Ast }                  given: { Wort: Ast }
     e5-words-legen   art 'buchstaben' | 'worte', kacheln: [Text], feld (siehe e5-words-pruefen.js)        given: gelegter Text
                      Buchstaben: Zahl der Plätze = Länge von feld.a, Leerzeichen, Bindestrich und Apostroph stehen schon da
     e5-words-tippen  felder: [feld …], muster: Text mit {0}, {1}, {2} (oder null), bank: [deutsches Wort]  given: [Text …]
     e5-words-fehler  worte: [Wort …] (Satz), a: Nummer des falschen Worts, feld                           given: { i: Nummer, t: Text }
   ========================================================================== */
(function () {
  'use strict';
  const LT = window.LT;
  const G = LT.gym;
  const W = G.e5words, D = W.daten;
  const glatt = W.glatt;
  const THEMEN = { familie: 'Familie und Leute', kleidung: 'Kleidung', wohnen: 'Räume und Möbel', essen: 'Essen und Trinken', schule: 'Schule', hobby: 'Hobbys', tiere: 'Tiere', laender: 'Länder und Landkarte', tage: 'Wochentage', monate: 'Monate', zeitwort: 'Zeit' };

  /* ======================= Kleine Helfer ======================= */
  const luecke = (ex, x = '___') => ex.replace(/\[[^\]]+\]/, x);
  const ohne = (ex) => ex.replace(/[[\]{}]/g, '');
  const drin = (ex) => (/\[([^\]]+)\]/.exec(ex) || [])[1];
  const grossAnfang = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  const nur400 = (s) => (s.length <= 400 ? s : s.slice(0, 397).replace(/\s\S*$/, '') + ' …');
  W.luecke = luecke; W.ohne = ohne;
  /** Eintrag wählen; bei der Wiederholung (fix.id) genau den alten, nach gleich vielen Zufallszügen */
  const waehle = (R, liste, fix) => { const e = R.pick(liste); return (fix && fix.id && liste.find((x) => x.id === fix.id)) || e; };
  const de = (t, k) => ({ s: 'de', t, k: k || 'satz' });
  const en = (t, k) => ({ s: 'en', t, k: k || 'satz' });
  /** Aufgabe fertig machen: Vorlesetext aus Frage und deutschen Zeilen, Lösungstext kürzen */
  const fertig = (t) => {
    const d = (t.zeig || []).filter((z) => z.s === 'de').map((z) => z.t.replace(/___/g, 'Lücke').replace(/[[\]]/g, ''));
    t.say = [t.q].concat(d).join(' ').slice(0, 400);
    t.sol = nur400(t.sol);
    return t;
  };
  const buchstaben = (w) => w.replace(/[^A-Za-zÀ-ÿ]/g, '').length;
  /** „Es beginnt mit …“: hilft, ohne das Wort zu nennen */
  function anfang(w) {
    const s = w.replace(/^the /, ''), t = s.split(' ');
    const vorn = s === w ? '' : 'Vorne steht „the“. Danach geht es so: ';
    return vorn + (t.length > 1 ? `Es sind ${t.length === 2 ? 'zwei' : 'drei'} Wörter. Das erste beginnt mit „${s[0]}“.` : `Das Wort beginnt mit „${s[0]}“ und hat ${buchstaben(s)} Buchstaben.`);
  }
  W.anfang = anfang;
  /** „X“ heißt „Y“; schreibt man beides gleich (September), wird das gesagt */
  const heisst = (a, b) => (glatt(a) === glatt(b) ? `„${a}“ schreibt man auf Deutsch und Englisch gleich.` : `„${a}“ heißt „${b}“.`);
  const solWort = (w) => `${heisst(w.en, w.de)} ${w.m ? w.m + ' ' : ''}Beispiel: ${ohne(w.ex)}`;
  /** deutscher Beispielsatz mit Lücke statt der Bedeutung, wenn sie wörtlich darin steht */
  function deLuecke(w) {
    for (const d of [w.de].concat(w.de2 || []).map((x) => x.replace(/ \(.*/, ''))) {
      const re = new RegExp('(^|[ „])' + d + '(?=$|[ ,.!?“])');
      if (re.test(w.exDe)) return w.exDe.replace(re, '$1___');
    }
    return null;
  }
  const alleDe = (w) => [w.de].concat(w.de2 || []).map(glatt);
  const alleEn = (w) => [w.en].concat(w.auch || [], w.nur || [], w.satz || []).map(glatt);
  const ueber = (a, b) => a.some((x) => b.includes(x));
  /** dürfen a und b nebeneinander zur Auswahl stehen? */
  const fremd = (a, b) => a !== b && !ueber(alleDe(a), alleDe(b)) && !ueber(alleEn(a), alleEn(b));
  const bildFremd = (a, b) => fremd(a, b) && a.bild !== b.bild && (!a.g || a.g !== b.g || a.g === 'land');
  /** n Ablenker: erst gleiches Wortfeld und ähnliche Schwierigkeit, untereinander ebenfalls verschieden */
  function ablenker(R, w, n, pool, ok) {
    const test = ok || fremd, out = [];
    const rang = (x) => (x.feld === w.feld ? 0 : 4) + ((x.art === 'p') === (w.art === 'p') ? 0 : 1) + ((x.g === 'land') === (w.g === 'land') ? 0 : 2) + Math.abs(x.stufe - w.stufe) * 0.5;
    R.shuffle(pool).map((x, i) => [rang(x) + (i % 5) * 0.3, x]).sort((a, b) => a[0] - b[0]).forEach(([, x]) => { if (out.length < n && test(w, x) && out.every((y) => test(x, y))) out.push(x); });
    return out;
  }
  const pool = (thema, stufen, ok) => D.woerter.filter((w) => w.thema === thema && stufen.includes(w.stufe) && (!ok || ok(w)));

  /** Wörter hinter der Lücke eines Satzes (für Eingaben, die sie noch einmal mitschreiben) */
  const nachLuecke = (ex) => [ohne(ex.split(']').slice(1).join(']')).replace(/[.,!?].*$/, '').trim()].filter(Boolean);
  /* Prüffeld eines Worts: allein oder in seinem Satz */
  const feldWort = (w) => ({ sorte: 'wort', a: w.en, auch: (w.auch || []).concat(w.nur || []), art: w.art, de: [w.de].concat(w.de2 || []), falsch: w.falsch || {}, gross: !!w.gross });
  const feldSatz = (w, a) => ({ sorte: 'wort', a: a || w.en, auch: (w.auch || []).concat(w.satz || []), art: w.art, de: [w.de].concat(w.de2 || []), falsch: w.falsch || {}, gross: !!w.gross, davor: w.ex.split('[')[0], danach: nachLuecke(w.ex) });

  /* ======================= Prüflogik der Typen ======================= */
  const liste = (x) => (Array.isArray(x) ? x : []);
  const zeigBad = (t) => {
    const bad = [];
    if (t.zeig !== undefined && (!Array.isArray(t.zeig) || t.zeig.some((z) => !/^(de|en)$/.test(z.s) || typeof z.t !== 'string' || !z.t || /undefined|NaN|\[object/.test(z.t)))) bad.push('zeig');
    [t.ton, t.tonSol].forEach((x) => { if (x !== undefined && (typeof x !== 'string' || !x || /[[\]{}_]|undefined/.test(x))) bad.push('ton'); });
    return bad;
  };
  const dup = (l) => new Set(l).size !== l.length;
  const feldBad = (f) => {
    if (!f || typeof f.a !== 'string' || !f.a) return ['feld.a fehlt'];
    const bad = [];
    [f.a].concat(f.auch || []).forEach((x) => { if (!W.pruefe(f, x).ok) bad.push('eigene Lösung abgelehnt: ' + x); });
    Object.keys(f.falsch || {}).forEach((k) => { if (W.pruefe(f, k).ok) bad.push('typischer Fehler wird angenommen: ' + k); });
    return bad;
  };
  /** eine sicher falsche Eingabe zu einem Feld (für die Prüfungen) */
  const falscheEingabe = (f) => {
    const a = f.ziffern ? String(f.wert + 1) : f.a;
    return [a.slice(0, -1), a + 'x', a.slice(1), 'qqq'].find((x) => { const r = W.pruefe(f, x); return !r.ok && !W.HINWEIS.includes(r.code); });
  };
  W.falscheEingabe = falscheEingabe;
  /** „noch nicht fertig“: kein Fehlversuch */
  const offen = (r) => (r.code === 'leer' ? 'leer' : W.HINWEIS.includes(r.code) ? 'format' : null);

  const typen = (W.types = {});
  const wahlTyp = {
    lint: (t) => G.types.choice.lint(t).concat(zeigBad(t)),
    check: (t, g) => G.types.choice.check(t, g),
    solution: (t) => G.types.choice.solution(t),
    wrong: (t) => G.types.choice.wrong(t),
    solutionText: (t) => t.loesung || G.types.choice.solutionText(t),
    say: (t, res) => G.types.choice.say(t, res),
    tries: (t) => G.types.choice.tries(t),
  };
  typen['e5-words-wahl'] = wahlTyp;

  typen['e5-words-netz'] = {
    lint(t) {
      const bad = zeigBad(t);
      if (!t.mitte || !t.mitteDe) bad.push('mitte');
      if (liste(t.worte).length < 6 || t.worte.length > 10 || dup(t.worte)) bad.push('worte: 6 bis 10 verschiedene');
      if (!liste(t.a).length || t.a.length >= t.worte.length || t.a.some((x) => !t.worte.includes(x))) bad.push('a');
      return bad;
    },
    check(t, given) {
      const g = liste(given), wrong = g.filter((x) => !t.a.includes(x)), fehlt = t.a.filter((x) => !g.includes(x));
      const ok = !wrong.length && !fehlt.length;
      let why = null;
      if (wrong.length) why = (W.satzHeisst(wrong[0]) || `„${wrong[0]}“`) + (t.wendung ? ' Mit diesem Verb sagt man das aber nicht.' : ' Das gehört nicht dazu.');
      else if (!ok) why = fehlt.length === 1 ? 'Alles richtig bis hierher, aber ein Wort fehlt noch.' : `Alles richtig bis hierher, aber ${fehlt.length} Wörter fehlen noch.`;
      if (why && t.wendung && !wrong.length) why = why.replace('ein Wort fehlt', 'eine Wendung fehlt').replace('Wörter fehlen', 'Wendungen fehlen');
      return { ok, code: ok ? 'ok' : wrong.length ? 'wert' : 'fehlt', wrong, missing: fehlt.length, why };
    },
    solution: (t) => t.a.slice(),
    wrong: (t) => [t.worte.find((x) => !t.a.includes(x))].concat(t.a.slice(1)),
    solutionText: (t) => `${t.mitte}: ${t.a.join(', ')}`,
    say: () => 'Das passt noch nicht ganz.',
  };

  typen['e5-words-aeste'] = {
    lint(t) {
      const bad = zeigBad(t), v = liste(t.aeste).map((x) => x.v);
      if (v.length < 2 || v.length > 4 || dup(v) || t.aeste.some((x) => !x.de)) bad.push('aeste');
      if (liste(t.worte).length < 4 || t.worte.length > 9 || dup(t.worte)) bad.push('worte: 4 bis 9 verschiedene');
      if (liste(t.worte).some((w) => !v.includes(t.a[w])) || Object.keys(t.a).length !== t.worte.length) bad.push('a');
      if (v.some((x) => !Object.values(t.a).includes(x))) bad.push('leerer Ast');
      return bad;
    },
    check(t, given) {
      const g = given || {}, wrong = t.worte.filter((w) => g[w] !== t.a[w]);
      return { ok: !wrong.length, code: wrong.length ? 'wert' : 'ok', wrong, why: wrong.length ? (t.warum && t.warum[wrong[0]]) || null : null };
    },
    solution: (t) => Object.assign({}, t.a),
    wrong(t) { const g = Object.assign({}, t.a), w = t.worte[0]; g[w] = t.aeste.find((x) => x.v !== t.a[w]).v; return g; },
    solutionText: (t) => t.aeste.map((x) => `${x.v}: ${t.worte.filter((w) => t.a[w] === x.v).join(', ')}`).join('\n'),
    say: (t, res) => (res.wrong.length === 1 ? 'Ein Wort hängt noch am falschen Ast.' : `${res.wrong.length} Wörter hängen noch am falschen Ast.`),
  };

  typen['e5-words-legen'] = {
    lint(t) {
      const bad = zeigBad(t).concat(feldBad(t.feld)), k = liste(t.kacheln);
      const soll = t.art === 'worte' ? W.stuecke(t.feld.a) : W.plaetze(t.feld.a).filter((x) => !x.fest).map((x) => x.c);
      if (!/^(buchstaben|worte)$/.test(t.art)) bad.push('art');
      if (k.length < 2 || k.length > 20 || k.some((x) => !x)) bad.push('kacheln: 2 bis 20');
      const rest = k.slice();
      soll.forEach((c) => { const i = rest.indexOf(c); if (i < 0) bad.push('Kachel fehlt: ' + c); else rest.splice(i, 1); });
      return bad;
    },
    check(t, given) {
      const r = W.pruefe(t.feld, given);
      if (r.ok) return { ok: true, code: 'ok', wrong: [], why: null };
      if (t.art === 'buchstaben') { // wie weit stimmt der Anfang?
        const g = String(given || ''), a = t.feld.a;
        let i = 0;
        while (i < g.length && g[i] === a[i]) i++;
        const n = g.slice(0, i).replace(/[^A-Za-zÀ-ÿ]/g, '').length;
        const eigen = /^(falsch|anderes|deutsch|mehrzahl|einzahl)$/.test(r.code) ? r.why + ' ' : '';
        return { ok: false, code: 'wert', wrong: [i], bis: n, why: eigen + (n ? `Bis „${g.slice(0, i).trim()}“ stimmt es. Diese Buchstaben bleiben liegen.` : 'Schon der erste Buchstabe stimmt noch nicht.') };
      }
      return { ok: false, code: r.code, wrong: [], why: r.why };
    },
    solution: (t) => t.feld.a,
    wrong(t) {
      if (t.art === 'worte') { const s = W.stuecke(t.feld.a); const kandidaten = [s.slice(0, -1).join(' '), s.slice().reverse().join(' '), t.kacheln[0]]; return kandidaten.find((x) => x && !W.pruefe(t.feld, x).ok) || 'qqq'; }
      const x = t.feld.a.split(''), i = x.findIndex((c, j) => j && x[j] !== x[j - 1] && /[a-z]/i.test(c) && /[a-z]/i.test(x[j - 1]));
      [x[i], x[i - 1]] = [x[i - 1], x[i]];
      return x.join('');
    },
    solutionText: (t) => t.feld.a,
    say: () => 'Das passt noch nicht.',
  };
  /** Plätze eines Worts: [{ c: Buchstabe, fest: Leerzeichen/Bindestrich/Apostroph steht schon da }] */
  W.plaetze = (w) => w.split('').map((c) => ({ c, fest: !/[A-Za-zÀ-ÿ]/.test(c) }));
  /** Wortkacheln eines Ausdrucks */
  W.stuecke = (s) => s.split(/[ -]/).filter(Boolean);

  typen['e5-words-tippen'] = {
    lint(t) {
      const bad = zeigBad(t), f = liste(t.felder);
      if (!f.length || f.length > 3) bad.push('felder: 1 bis 3');
      f.forEach((x) => bad.push(...feldBad(x)));
      if (t.muster) f.forEach((_, i) => { if (t.muster.split(`{${i}}`).length !== 2) bad.push(`muster: {${i}} genau einmal`); });
      else if (f.length > 1) bad.push('muster fehlt');
      return bad;
    },
    check(t, given) {
      const g = Array.isArray(given) ? given : [given];
      const rs = t.felder.map((f, i) => W.pruefe(f, g[i]));
      const o = rs.map(offen).find(Boolean);
      if (o) return { ok: false, code: o, wrong: [], why: null };
      const wrong = rs.map((r, i) => (r.ok ? -1 : i)).filter((i) => i >= 0);
      if (!wrong.length) return { ok: true, code: 'ok', wrong, why: null };
      return { ok: false, code: rs[wrong[0]].code, wrong, why: (t.felder.length > 1 ? `Lücke ${wrong[0] + 1}: ` : '') + rs[wrong[0]].why };
    },
    solution: (t) => t.felder.map((f) => (f.ziffern ? String(f.wert) : f.a)),
    wrong: (t) => t.felder.map((f, i) => (i ? (f.ziffern ? String(f.wert) : f.a) : falscheEingabe(f))),
    solutionText: (t) => t.felder.map((f) => (f.ziffern ? `${f.wert} (${W.zahl(f.wert)})` : f.a)).join(', '),
    say: () => 'Das ist noch nicht das gesuchte Wort.',
  };

  typen['e5-words-fehler'] = {
    lint(t) {
      const bad = zeigBad(t).concat(feldBad(t.feld));
      if (liste(t.worte).length < 3 || t.worte.length > 16) bad.push('worte: 3 bis 16');
      if (!Number.isInteger(t.a) || !t.worte[t.a]) bad.push('a');
      else if (W.pruefe(t.feld, t.worte[t.a]).ok) bad.push('das „falsche“ Wort ist richtig');
      return bad;
    },
    check(t, given) {
      const g = given || {};
      if (g.i == null) return { ok: false, code: 'leer', wrong: [], why: null };
      if (Number(g.i) !== t.a) return { ok: false, code: 'stelle', wrong: ['i'], why: `„${W.wortKern(t.worte[g.i])}“ ist hier richtig. Der Fehler steckt in einem anderen Wort.` };
      const r = W.pruefe(t.feld, g.t), o = offen(r);
      if (o) return { ok: false, code: o, wrong: [], why: null };
      if (r.ok) return { ok: true, code: 'ok', wrong: [], why: null };
      const gleich = glatt(g.t) === glatt(W.wortKern(t.worte[t.a]));
      return { ok: false, code: r.code, wrong: ['t'], why: 'Die Stelle hast du gefunden. ' + (gleich ? 'Du hast aber wieder das falsche Wort geschrieben.' : r.why) };
    },
    solution: (t) => ({ i: t.a, t: t.feld.a }),
    wrong: (t) => ({ i: t.a ? 0 : 1, t: t.feld.a }),
    solutionText: (t) => `statt „${W.wortKern(t.worte[t.a])}“ richtig: ${t.feld.a}`,
    say: () => 'Das passt noch nicht.',
  };
  W.wortKern = (w) => String(w).replace(/^[“„"]+|[.,!?:;”“"]+$/g, '');

  /* ======================= Bausteine ======================= */
  const wahl = (o) => fertig(Object.assign({ type: 'e5-words-wahl' }, o));
  const tippen = (o) => fertig(Object.assign({ type: 'e5-words-tippen', muster: null }, o));
  const optEn = (w, richtig) => ({ v: w.en, text: w.en, why: w === richtig ? null : heisst(w.en, w.de) });
  const optDe = (w, richtig) => ({ v: w.de, text: w.de, why: w === richtig ? null : heisst(w.de, w.en) });
  const NAH = 'abcdefghiklmnoprstuwy';
  /** Kacheln zu einem Wort: seine Buchstaben, dazu n fremde; gemischt und nicht schon richtig */
  function kacheln(R, w, n) {
    const soll = W.plaetze(w).filter((x) => !x.fest).map((x) => x.c), extra = [];
    for (let i = 0; i < 40 && extra.length < n; i++) { const c = R.pick(NAH.split('')); if (!soll.includes(c) && !extra.includes(c)) extra.push(c); }
    let k = R.shuffle(soll.concat(extra));
    for (let i = 0; i < 6 && k.slice(0, 3).join('') === soll.slice(0, 3).join(''); i++) k = R.shuffle(k);
    return k;
  }
  const legbar = (w) => w.legen !== 0 && buchstaben(w.en) >= 3 && buchstaben(w.en) <= 15;
  const legen = (R, feld, n, o) => fertig(Object.assign({ type: 'e5-words-legen', art: 'buchstaben', feld, kacheln: kacheln(R, feld.a, n), tip: anfang(feld.a) }, o));

  /** „cooker = Herd“; mit Verb: „do judo = Judo machen“ (die Wendung), sonst nur die Wörter */
  const bedeutet = (x, verb) => { const p = verb && D.paare.find((y) => y.verb === verb && y.rest === x); return p ? `${verb} ${x} = ${p.de}` : `${x} = ${W.heisst(x)}`; };
  const netzAufgabe = (R, thema, fix, o = {}) => {
    const n = waehle(R, D.netze.filter((x) => x.thema === thema), fix), jaN = R.int(4, 5), ja = R.sample(n.ja, jaN), nein = R.sample(n.nein, 8 - jaN + (o.mehr ? 1 : 0));
    const w = thema === 'paare';
    return fertig({ type: 'e5-words-netz', k: 'netz', id: n.id, q: w ? 'Welche Wendungen bildet man mit dem Verb in der Mitte? Tippe alle an.' : 'Welche Wörter gehören zum Thema in der Mitte? Tippe alle an.', mitte: n.mitte, mitteDe: n.de, wendung: w,
      worte: R.shuffle(ja.concat(nein)), a: ja,
      tip: w ? 'Sprich jede Wendung zusammen mit dem Verb. Es gibt feste Paare, die man nicht Wort für Wort aus dem Deutschen übersetzen kann.' : `In der Mitte steht das Thema „${n.de}“. Prüfe jedes Wort einzeln: Passt es dazu?`,
      sol: `Auf Deutsch: ${ja.map((x) => bedeutet(x, w ? n.mitte.replace(/ …$/, '') : null)).join('; ')}.` });
  };
  const astAufgabe = (R, thema, je, fix) => {
    const n = waehle(R, D.aeste.filter((x) => x.thema === thema), fix), a = {}, warum = {};
    const worte = R.shuffle([].concat(...n.aeste.map((x) => R.sample(x.woerter, je).map((w) => { a[w] = x.en; return w; }))));
    const w = thema === 'paare';
    worte.forEach((x) => { warum[x] = w ? `„${x}“ hängt noch am falschen Verb. Lies das Verb und die Wörter laut zusammen.` : `${W.satzHeisst(x) || `„${x}“ hängt noch falsch.`} Überlege noch einmal, zu welchem Ast das gehört.`; });
    return fertig({ type: 'e5-words-aeste', k: 'aeste', id: n.id, q: w ? 'Welches Verb gehört zu welcher Wendung? Hänge jede an den richtigen Ast.' : 'Hänge jedes Wort an den richtigen Ast.', mitte: n.mitte, mitteDe: n.de, aeste: n.aeste.map((x) => ({ v: x.en, de: x.de })), worte, a, warum, wendung: w,
      tip: `Die Äste heißen auf Deutsch: ${n.aeste.map((x) => `${x.en} = ${x.de}`).join('; ')}.`,
      sol: `Auf Deutsch: ${n.aeste.map((x) => worte.filter((y) => a[y] === x.en).map((y) => bedeutet(y, w ? x.en : null)).join(', ')).join('; ')}.` });
  };
  /** fünf Paare Englisch – Deutsch zuordnen */
  function paareAufgabe(R, liste5, frage, was) {
    const a = {}, why = {};
    liste5.forEach((w) => { a[w.en] = w.de; why[w.en] = `„${w.en}“ heißt anders. Beginne mit den ${was}, die du sicher kennst.`; });
    return fertig({ type: 'match', k: 'zuordnen', q: frage, left: liste5.map((w) => w.en), right: liste5.map((w) => w.de), a, why, tip: `Beginne mit den ${was}, die du sicher kennst. Dann bleiben für den Rest nur wenige übrig.`, sol: liste5.map((w) => `${w.en} = ${w.de}`).join('; ') + '.' });
  }
  /** fünf verschiedene, gut unterscheidbare Einträge */
  const fuenf = (R, l, ok) => { const out = []; R.shuffle(l).forEach((x) => { if (out.length < 5 && out.every((y) => (ok || fremd)(x, y))) out.push(x); }); return out; };

  /* ======================= Wortschatz-Fertigkeiten (vier Themenpaare) ======================= */
  const deTip = (w) => { const l = deLuecke(w); return l ? `So heißt der Beispielsatz auf Deutsch: „${l}“` : `Das Wort gehört zum Thema „${THEMEN[w.feld]}“. Lies den Beispielsatz noch einmal ganz.`; };
  const enTip = (w) => `Setze die Wörter in diesen Satz ein: ${luecke(w.ex)}`;
  const V = {
    enDe(R, w, alle) { const o = ablenker(R, w, 3, alle); return wahl({ k: 'en-de', id: w.id, q: 'Was bedeutet das markierte Wort?', zeig: [en(w.en, 'wort'), en(w.ex)], ton: ohne(w.ex), options: [w].concat(o).map((x) => optDe(x, w)), a: w.de, tip: deTip(w), sol: solWort(w) }); },
    deEn(R, w, alle) { const o = ablenker(R, w, 3, alle); return wahl({ k: 'de-en', id: w.id, q: 'Wie heißt das auf Englisch?', zeig: [de(w.de, 'wort')], tonSol: ohne(w.ex), options: [w].concat(o).map((x) => optEn(x, w)), a: w.en, tip: enTip(w), sol: solWort(w) }); },
    bildWort(R, w, alle) {
      const o = ablenker(R, w, 3, alle.filter((x) => x.bild), bildFremd), land = w.g === 'land';
      return wahl({ k: 'bild-wort', id: w.id, q: land ? 'Zu welchem Land gehört diese Flagge?' : 'Welches Wort passt zum Bild?', pic: W.bild(w.bild, land ? 'Flagge' : 'Bild'), tonSol: ohne(w.ex), options: [w].concat(o).map((x) => optEn(x, w)), a: w.en, tip: enTip(w), sol: solWort(w) });
    },
    wortBild(R, w, alle) {
      const o = ablenker(R, w, 3, alle.filter((x) => x.bild), bildFremd);
      return wahl({ k: 'wort-bild', id: w.id, q: w.g === 'land' ? 'Welche Flagge gehört zu diesem Land?' : 'Welches Bild passt zum Wort?', zeig: [en(w.en, 'wort')], ton: w.en,
        shuffle: false, loesung: `das Bild zu „${w.de}“`, options: R.shuffle([w].concat(o)).map((x, i) => ({ v: x.en, svg: W.bild(x.bild), label: `Bild ${i + 1}`, why: x === w ? null : `Dieses Bild zeigt etwas anderes, nämlich „${x.de}“.` })), a: w.en, tip: deTip(w), sol: solWort(w) });
    },
    netz: (R, thema, fix) => netzAufgabe(R, thema, fix),
    legen(R, w, n, satz) {
      const mitBild = !satz && w.bild && w.g !== 'land';
      return legen(R, satz ? feldSatz(w) : feldWort(w), n, { k: satz ? 'legen-satz' : 'legen', id: w.id, q: satz ? 'Welches Wort fehlt? Lege es aus den Buchstaben.' : 'Lege das englische Wort aus den Buchstaben.' + (n ? ' Einige Buchstaben bleiben übrig.' : ''), pic: mitBild ? W.bild(w.bild, 'Bild') : undefined,
        zeig: satz ? [en(luecke(w.ex)), de(w.exDe)] : [de(w.de, 'wort')], tonSol: ohne(w.ex), sol: solWort(w) });
    },
    raten(R, w) { // Umschreibung, vier Wörter
      return wahl({ k: 'umschreibung', id: w.id, q: 'Welches Wort ist hier beschrieben?', zeig: [en(w.h[0])], ton: w.h[0], options: [w.en].concat(w.h[1]).map((x) => ({ v: x, text: x, why: x === w.en ? null : `${W.satzHeisst(x)} Das passt nicht zur Beschreibung.` })), a: w.en,
        tip: `Gesucht ist etwas aus dem Thema „${THEMEN[w.feld]}“. ${hinweisH(w)}`, sol: solWort(w) });
    },
    satzWahl(R, w, alle) {
      const o = ablenker(R, w, 3, alle);
      return wahl({ k: 'satz-wahl', id: w.id, q: 'Welches Wort fehlt im Satz?', zeig: [en(luecke(w.ex)), de(w.exDe)], tonSol: ohne(w.ex), options: [w].concat(o).map((x) => { const v = w.ex[0] === '[' ? grossAnfang(x.en) : x.en; return { v, text: v, why: x === w ? null : `„${x.en}“ heißt „${x.de}“.` }; }), a: drin(w.ex),
        tip: `Vergleiche beide Sätze: Welches deutsche Wort hat im englischen Satz noch keinen Partner? ${anfang(w.en)}`, sol: solWort(w) });
    },
    tippen(R, w) {
      return tippen({ k: 'tippen', id: w.id, q: 'Schreibe das Wort auf Englisch.', pic: w.bild && w.g !== 'land' ? W.bild(w.bild, 'Bild') : undefined, zeig: [de(w.de, 'wort')], tonSol: ohne(w.ex), felder: [feldWort(w)], tip: anfang(w.en), sol: solWort(w) });
    },
    satzTippen(R, w) {
      return tippen({ k: 'satz-tippen', id: w.id, q: 'Ergänze das fehlende Wort auf Englisch.', zeig: [de(w.exDe)], muster: luecke(w.ex, '{0}'), tonSol: ohne(w.ex), felder: [feldSatz(w, w.en)], tip: anfang(w.en), sol: solWort(w) });
    },
    ratenTippen(R, w) {
      return tippen({ k: 'umschreibung-tippen', id: w.id, q: `Welches Wort ist beschrieben? Es beginnt mit ${w.en[0].toUpperCase()} und hat ${buchstaben(w.en)} Buchstaben${w.en.includes(' ') ? ' (zwei Wörter)' : ''}.`, zeig: [en(w.h[0])], ton: w.h[0], felder: [feldWort(w)],
        tip: glatt(w.de) === glatt(w.en) ? `Das Wort schreibt man auf Deutsch genauso. ${hinweisH(w)}` : `Auf Deutsch heißt das gesuchte Wort „${w.de}“.`, sol: solWort(w) });
    },
    text(R, t) { return textAufgabe(R, t); },
  };
  /** deutsche Hilfe zur Umschreibung: das Thema genügt oft nicht, deshalb der Beispielsatz mit Lücke */
  const hinweisH = (w) => (luecke(w.ex).length < 90 ? `Es passt auch hier: ${luecke(w.ex)}` : 'Lies die Beschreibung Wort für Wort.');
  /** Bedeutung einer Lückenform (auch Mehrzahl): Eintrag im Wortschatz oder Glossar */
  function nachschlagen(x) { return D.woerter.find((w) => w.en === x) || { en: x, de: W.heisst(x), art: /s$/.test(x) ? 'p' : 'n', auch: [], falsch: {} }; }
  function textAufgabe(R, t) {
    const l = []; let i = 0;
    const muster = t.text.replace(/\[([^\]]+)\]/g, (m, x) => { l.push(nachschlagen(x)); return `{${i++}}`; });
    const teile = muster.split(/\{\d\}/);
    return tippen({ k: 'text', id: t.id, q: 'Ergänze die drei Wörter auf Englisch. Die deutschen Wörter helfen dir. Eins bleibt übrig.', muster, titel: t.titel, bank: R.shuffle(l.map((w) => w.de).concat(t.zuviel)), tonSol: ohne(t.text),
      felder: l.map((w, j) => ({ sorte: 'wort', a: w.en, auch: (w.auch || []).concat(w.satz || []), art: w.art, de: [w.de].concat(w.de2 || []), falsch: w.falsch || {}, davor: teile[j].slice(-40) })),
      tip: 'Lies erst den ganzen Text. ' + l.map((w, j) => `Lücke ${j + 1} beginnt mit „${w.en.replace(/^the /, '')[0]}“`).join(', ') + '.', sol: l.map((w) => `${w.en} = ${w.de}`).join(', ') + '. ' + (l.map((w) => w.m).filter(Boolean)[0] || '') });
  }

  const vokabel = (thema) => (lv, R, fix) => {
    const s = (st, ok) => waehle(R, pool(thema, st, ok), fix), a = (st) => pool(thema, st), x = R.next();
    const texte = D.texte.filter((t) => t.thema === thema);
    switch (lv) {
      case 1: return x < 0.4 ? V.enDe(R, s([1]), a([1, 2])) : x < 0.72 ? V.bildWort(R, s([1, 2], (w) => w.bild), a([1, 2])) : V.wortBild(R, s([1, 2], (w) => w.bild), a([1, 2]));
      case 2: return x < 0.5 ? V.deEn(R, s([1, 2]), a([1, 2])) : x < 0.75 ? paareAufgabe(R, fuenf(R, a([1, 2])), 'Was gehört zusammen? Ordne zu.', 'Wörtern') : V.netz(R, thema, fix);
      case 3: return x < 0.7 ? V.legen(R, s([1], (w) => legbar(w) && buchstaben(w.en) <= 10), 0) : astAufgabe(R, thema, 2, fix);
      case 4: return x < 0.5 ? V.legen(R, s([2], legbar), 3) : V.raten(R, s([1, 2], (w) => w.h));
      case 5: return x < 0.5 ? V.legen(R, s([2, 3], (w) => legbar(w) && buchstaben(w.en) >= 5), 2, true) : V.satzWahl(R, s([2, 3]), a([2, 3]));
      case 6: return V.tippen(R, s([1, 2]));
      case 7: return V.satzTippen(R, s([1, 2, 3], (w) => w.stufe > 1 || w.m));
      default: return x < 0.6 ? V.ratenTippen(R, s([1, 2, 3], (w) => w.h)) : V.text(R, waehle(R, texte, fix));
    }
  };

  /* ======================= Zahlen ======================= */
  const zahlWarum = (v) => `Das ist ${v} (${W.zahl(v)}).`;
  /** nahe liegende falsche Zahlen: 13/30, vertauschte Ziffern, Nachbarn */
  function zahlAblenker(R, n, lo, hi) {
    const z = Math.floor(n / 10), e = n % 10, l = [];
    if (n > 12 && n < 20) l.push(e * 10);
    if (n >= 30 && n < 100 && !e) l.push(10 + z);
    if (n > 20 && n < 100 && e && e !== z) l.push(e * 10 + z);
    if (n > 20 && n < 100 && e) l.push(z * 10 + (e % 9) + 1, 10 + e);
    if (n < 13) l.push(n + 10, n + 1, n > 1 ? n - 1 : 3);
    for (let i = 0; i < 30 && l.length < 8; i++) l.push(R.int(lo, hi));
    return Array.from(new Set(l.filter((x) => x !== n && x >= 1 && x <= hi))).slice(0, 3);
  }
  const zahlTip = (n) => (n < 13 ? 'Die Zahlen bis zwölf muss man auswendig wissen. Zähle leise auf Englisch mit.' : n < 20 ? 'Die Endung „-teen“ gehört zu den Zahlen von 13 bis 19.' : n % 10 ? 'Im Englischen kommt erst der Zehner, dann der Einer, dazwischen steht ein Bindestrich.' : 'Die Zehner enden auf „-ty“. Achte auf den Wortanfang.');
  const FALLE = { 13: 'thirteen und thirty: „thir“ statt „three“.', 15: 'fifteen und fifty: „fif“ statt „five“.', 40: 'forty schreibt man ohne u, four und fourteen mit u.', 14: 'fourteen schreibt man mit u, forty ohne.', 18: 'eighteen hat nur ein t in der Mitte.', 80: 'eighty hat nur ein t.', 30: 'thirty: „thir“ statt „three“.', 50: 'fifty: „fif“ statt „five“.', 20: 'twenty beginnt wie twelve.', 90: 'ninety behält das e von nine.', 19: 'nineteen behält das e von nine.', 12: 'twelve hat eine eigene Form ohne „-teen“.' };
  const solZahl = (n) => `${n} heißt „${W.zahl(n)}“. ${FALLE[n] || FALLE[Math.floor(n / 10) * 10 < 100 ? Math.floor(n / 10) * 10 : 0] || (n > 99 && n % 100 === 0 ? '„hundred“ bekommt kein s, auch wenn es mehrere Hunderter sind.' : n > 100 ? 'Nach „hundred“ steht im britischen Englisch „and“.' : n > 20 && n % 10 ? 'Erst der Zehner, dann der Einer.' : n > 12 && n < 20 ? 'Erst der Einer, dann „-teen“.' : n < 13 ? 'Diese Zahl hat ein eigenes Wort.' : 'Erst der Einer, dann „-ty“.')}`;
  const solOrd = (n) => `${W.kurzOrdnung(n)} heißt „${W.ordnung(n)}“. ` + (n % 100 > 10 && n % 100 < 14 ? '11, 12 und 13 bekommen alle „th“.' : n % 10 === 1 ? 'Die Endung st kommt von „first“.' : n % 10 === 2 ? 'Die Endung nd kommt von „second“.' : n % 10 === 3 ? 'Die Endung rd kommt von „third“.' : 'Die meisten Ordnungszahlen enden auf „th“.') + ({ 5: ' Aus five wird fifth.', 8: ' eight + h, nur ein t.', 9: ' Bei ninth fehlt das e.', 12: ' Aus twelve wird twelfth.' }[n < 20 ? n : n % 10] || '') + (n % 10 === 0 ? ' Bei den Zehnern wird aus y „ieth“.' : '');
  const feldZahl = (n, o) => Object.assign({ sorte: 'zahl', a: W.zahl(n), wert: n }, o || {});
  const feldOrd = (n) => ({ sorte: 'ordnung', a: W.ordnung(n), wert: n });
  const ORDTIP = 'Bei den meisten Ordnungszahlen hängt man „th“ an. Die ersten drei haben eigene Formen, und manche Wörter ändern dabei einen Buchstaben.';
  const ZSATZ = [['This castle is ', ' years old.'], ['There are ', ' steps in this tower.'], ['Our school has got ', ' pupils.'], ['The mountain hut is ', ' metres above the lake.'], ['My favourite book has got ', ' pages.'], ['There are ', ' seats in this cinema.'], ['The baby elephant weighs ', ' kilos.'], ['We need ', ' chairs for the concert.'], ['There are ', ' animals in this zoo.'], ['It is ', ' kilometres to the sea.']];
  /** englische Sachaufgaben: [Text mit {a}, {b}, {c}, Zahlen, Rechnung, Rechenweg auf Deutsch, Tipp] */
  const SACH = [
    ['There are {a} girls and {b} boys in a class. {C} children are ill today. How many children are at school today?', (R) => [R.int(11, 16), R.int(11, 16), R.int(2, 6)], (a, b, c) => a + b - c, (a, b, c, x) => `${a} + ${b} = ${a + b} Kinder, davon sind ${c} krank (ill): ${a + b} − ${c} = ${x}.`, 'Rechne erst alle Kinder zusammen. „ill“ heißt „krank“.'],
    ['Tom has got {a} stickers. He gives {b} stickers to his sister and buys {c} new ones. How many stickers has he got now?', (R) => [R.int(30, 60), R.int(8, 19), R.int(11, 20)], (a, b, c) => a - b + c, (a, b, c, x) => `${a} − ${b} = ${a - b}, dann ${a - b} + ${c} = ${x}.`, '„gives“ heißt, er gibt etwas weg, „buys“, er kauft etwas dazu.'],
    ['A ticket for the zoo is {a} pounds for adults and {b} pounds for children. Two adults and three children go to the zoo. How many pounds do they pay?', (R) => [R.int(11, 18), R.int(5, 9)], (a, b) => 2 * a + 3 * b, (a, b, c, x) => `2 · ${a} = ${2 * a} und 3 · ${b} = ${3 * b}, zusammen ${x} Pfund.`, 'Rechne die Erwachsenen (adults) und die Kinder getrennt aus und dann zusammen.'],
    ['There are {a} bags. There are {b} apples in every bag. {C} apples are bad. How many apples are good?', (R) => [R.int(4, 8), R.int(6, 9), R.int(3, 9)], (a, b, c) => a * b - c, (a, b, c, x) => `${a} · ${b} = ${a * b} Äpfel, davon sind ${c} schlecht: ${a * b} − ${c} = ${x}.`, 'Wie viele Äpfel sind es in allen Tüten zusammen? „bad“ heißt „schlecht“.'],
    ['Emma is {a} years old. Her brother is {b} years younger. Their grandma is ten times as old as the brother. How old is their grandma?', (R) => [R.int(10, 12), R.int(3, 5)], (a, b) => (a - b) * 10, (a, b, c, x) => `Der Bruder ist ${a} − ${b} = ${a - b}. Die Oma ist zehnmal so alt: ${x}.`, 'Rechne zuerst aus, wie alt der Bruder ist. „younger“ heißt „jünger“.'],
    ['Leo’s book has got {a} pages. He reads {b} pages every day for {c} days. How many pages are left?', (R) => [R.int(12, 19) * 10, R.int(11, 15), R.int(4, 6)], (a, b, c) => a - b * c, (a, b, c, x) => `${c} · ${b} = ${b * c} Seiten gelesen. ${a} − ${b * c} = ${x}.`, '„left“ heißt hier „übrig“. Rechne erst aus, wie viel er schon gelesen hat.'],
    ['A farmer has got {a} cows and {b} hens. How many legs have the animals got?', (R) => [R.int(6, 14), R.int(9, 18)], (a, b) => 4 * a + 2 * b, (a, b, c, x) => `Kühe: 4 · ${a} = ${4 * a} Beine. Hühner: 2 · ${b} = ${2 * b} Beine. Zusammen ${x}.`, 'Wie viele Beine hat eine Kuh (cow), wie viele ein Huhn (hen)?'],
    ['A pizza is {a} pounds and a drink is {b} pounds. Mia buys two pizzas and one drink. She has got {c} pounds. How many pounds has she got left?', (R) => [R.int(7, 12), R.int(2, 4), R.int(4, 6) * 10], (a, b, c) => c - 2 * a - b, (a, b, c, x) => `2 · ${a} + ${b} = ${2 * a + b} Pfund. ${c} − ${2 * a + b} = ${x}.`, 'Rechne erst aus, was alles zusammen kostet. „left“ heißt „übrig“.'],
    ['There are {a} rows in the cinema with {b} seats in every row. {C} seats are empty. How many people are in the cinema?', (R) => [R.int(5, 9), R.int(11, 14), R.int(13, 25)], (a, b, c) => a * b - c, (a, b, c, x) => `${a} · ${b} = ${a * b} Plätze, davon sind ${c} leer (empty): ${a * b} − ${c} = ${x}.`, '„row“ heißt „Reihe“, „empty“ heißt „leer“.'],
    ['Ben runs {a} kilometres every day. How many kilometres does he run in {b} weeks?', (R) => [R.int(2, 6), R.int(2, 4)], (a, b) => a * 7 * b, (a, b, c, x) => `Eine Woche hat 7 Tage: 7 · ${a} = ${7 * a} km. In ${b} Wochen: ${b} · ${7 * a} = ${x} km.`, 'Wie viele Tage hat eine Woche (week)?'],
    ['Grandpa is {a} years old. Grandma is {b} years younger. How old are they together?', (R) => [R.int(65, 80), R.int(2, 9)], (a, b) => 2 * a - b, (a, b, c, x) => `Oma ist ${a} − ${b} = ${a - b}. Zusammen: ${a} + ${a - b} = ${x}.`, 'Rechne zuerst das Alter der Oma aus. „together“ heißt „zusammen“.'],
    ['{A} children go on a school trip. {B} children go by bike. The others go in two cars, with the same number of children in each car. How many children are in one car?', (R) => { const c = R.int(3, 5), b = R.int(12, 20); return [b + 2 * c, b]; }, (a, b) => (a - b) / 2, (a, b, c, x) => `${a} − ${b} = ${a - b} Kinder fahren im Auto. Auf zwei Autos verteilt: ${a - b} : 2 = ${x}.`, 'Rechne erst aus, wie viele Kinder nicht mit dem Rad (bike) fahren.'],
  ];
  W.SACH = SACH;
  const gross = grossAnfang;

  function zahlen(lv, R, fix) {
    const x = R.next();
    const wortWahl = (n, lo, hi) => { const o = zahlAblenker(R, n, lo, hi); return wahl({ k: 'ziffer-wort', q: `Welches Zahlwort gehört zu ${n}?`, options: [n].concat(o).map((v) => ({ v: W.zahl(v), text: W.zahl(v), why: v === n ? null : zahlWarum(v) })), a: W.zahl(n), tonSol: W.zahl(n), tip: zahlTip(n), sol: solZahl(n) }); };
    const zifferWahl = (n, lo, hi) => { const o = zahlAblenker(R, n, lo, hi); return wahl({ k: 'wort-ziffer', q: 'Welche Zahl ist das?', zeig: [en(W.zahl(n), 'wort')], ton: W.zahl(n), options: [n].concat(o).map((v) => ({ v: String(v), text: String(v), why: v === n ? null : `${v} heißt „${W.zahl(v)}“.` })), a: String(n), tip: zahlTip(n), sol: solZahl(n) }); };
    if (lv === 1) { const n = R.chance(0.7) ? R.int(1, 20) : R.int(2, 9) * 10; return x < 0.5 ? wortWahl(n, 1, 20) : zifferWahl(n, 1, 20); }
    if (lv === 2) {
      const n = R.int(21, 99);
      if (x < 0.4) return wortWahl(n, 21, 99);
      if (x < 0.75) return zifferWahl(n, 21, 99);
      const z = R.int(2, 9), e = z === 9 ? 3 : z + 1; // absichtlich mit Zahlendreher und -teen/-ty
      const l = Array.from(new Set([z * 10 + e, e * 10 + z, e * 10, 10 + e, z * 10 + (e % 9) + 1].concat(R.shuffle([27, 48, 66, 72, 95])))).slice(0, 5);
      const a = {}, why = {};
      l.forEach((v) => { a[W.zahl(v)] = String(v); why[W.zahl(v)] = `Lies „${W.zahl(v)}“ noch einmal: erst der Zehner, dann der Einer.`; });
      return fertig({ type: 'match', k: 'zahl-paare', q: 'Welche Zahl gehört zu welchem Zahlwort?', left: l.map(W.zahl), right: l.map(String), a, why, tip: 'Im Englischen steht der Zehner vorn. „-teen“ gehört zu 13 bis 19, „-ty“ zu den Zehnern.', sol: l.map((v) => `${v} = ${W.zahl(v)}`).join('; ') + '.' });
    }
    if (lv === 3) { const n = x < 0.45 ? R.int(3, 20) : x < 0.65 ? R.int(2, 9) * 10 : R.int(21, 99); return legen(R, feldZahl(n), x < 0.65 ? 1 : 0, { k: 'zahl-legen', q: `Lege das Zahlwort zu ${n}.`, tonSol: W.zahl(n), tip: zahlTip(n), sol: solZahl(n) }); }
    if (lv === 4) {
      if (x < 0.6) {
        const n = R.int(1, 9) * 100 + (R.chance(0.3) ? R.int(1, 19) : R.int(21, 99)), soll = W.stuecke(W.zahl(n)), rest = n % 100;
        const extra = R.shuffle([W.EINS[R.int(2, 9)], W.ZEHN[R.int(2, 9)], rest % 10 && rest > 20 ? W.EINS[10 + (rest % 10)] || 'eleven' : W.EINS[R.int(13, 19)]]).filter((y, i, l) => !soll.includes(y) && l.indexOf(y) === i).slice(0, 2);
        return fertig({ type: 'e5-words-legen', art: 'worte', k: 'zahl-worte', q: `Baue das Zahlwort zu ${n}. Einige Wörter bleiben übrig.`, feld: feldZahl(n), kacheln: R.shuffle(soll.concat(extra)), tonSol: W.zahl(n), tip: 'Erst die Hunderter mit „hundred“, dann „and“, dann der Rest.', sol: solZahl(n) });
      }
      const n = R.int(1, 20), l = Array.from(new Set([n < 11 ? n + 10 : n - 10, n < 20 ? n + 1 : 12, n > 2 ? n - 1 : 5, R.int(3, 19)].filter((v) => v > 0 && v !== n))).slice(0, 3);
      return wahl({ k: 'ordnung-wahl', q: `Welches Wort steht für „${n}.“ (der wievielte)?`, options: l.map((v) => ({ v: W.ordnung(v), text: W.ordnung(v), why: `„${W.ordnung(v)}“ gehört zu ${v}.` })).concat({ v: W.ordnung(n), text: W.ordnung(n) }), a: W.ordnung(n), tonSol: W.ordnung(n), tip: ORDTIP, sol: solOrd(n) });
    }
    if (lv === 5) {
      if (x < 0.5) {
        const n = R.pick([1, 2, 3, 4, 5, 8, 9, 10, 11, 12, 13, 20, 21, 22, 23, 24, 25, 30, 31]), r = W.kurzOrdnung(n);
        return wahl({ k: 'endung', q: `Welche Kurzform der Ordnungszahl stimmt für ${n}?`, shuffle: false, options: ['st', 'nd', 'rd', 'th'].map((e) => ({ v: n + e, text: n + e, why: n + e === r ? null : n % 100 > 10 && n % 100 < 14 ? '11, 12 und 13 sind Ausnahmen. Sprich das ganze Wort und höre auf das Ende.' : `Die Endung ${e} gehört zu ${e === 'st' ? '„first“' : e === 'nd' ? '„second“' : e === 'rd' ? '„third“' : 'Wörtern wie „fourth“'}.` })), a: r, tip: 'Sprich das ganze Zahlwort: Seine letzten zwei Buchstaben sind die Endung.', sol: solOrd(n) });
      }
      const n = R.int(1, 31);
      return legen(R, feldOrd(n), 2, { k: 'ordnung-legen', q: `Lege die Ordnungszahl zu ${n}. (Der wievielte?) Einige Buchstaben bleiben übrig.`, tonSol: W.ordnung(n), tip: ORDTIP, sol: solOrd(n) });
    }
    if (lv === 6) { const n = R.chance(0.45) ? R.int(11, 20) : R.chance(0.3) ? R.int(3, 9) * 10 : R.int(21, 99); return tippen({ k: 'zahl-tippen', q: `Schreibe ${n} als englisches Zahlwort.`, felder: [feldZahl(n)], tonSol: W.zahl(n), tip: zahlTip(n), sol: solZahl(n) }); }
    if (lv === 7) {
      if (x < 0.4) { const n = R.int(1, 31); return tippen({ k: 'ordnung-tippen', q: `Schreibe die Ordnungszahl zu ${n}. mit Buchstaben. (Der wievielte?)`, felder: [feldOrd(n)], tonSol: W.ordnung(n), tip: ORDTIP, sol: solOrd(n) }); }
      const n = R.int(101, 999);
      if (x < 0.7) return tippen({ k: 'hunderter-tippen', q: `Schreibe ${n} als englisches Zahlwort.`, felder: [feldZahl(n)], tonSol: W.zahl(n), tip: n % 100 ? 'Baue die Zahl so: Hunderter mit „hundred“, dann „and“, dann Zehner und Einer.' : 'Es sind glatte Hunderter: Du brauchst nur zwei Wörter.', sol: solZahl(n) });
      const s = R.pick(ZSATZ);
      return tippen({ k: 'zahl-lesen', q: 'Welche Zahl steht im Satz? Schreibe sie mit Ziffern.', zeig: [en(`${s[0]}[${W.zahl(n)}]${s[1]}`)], ton: s[0] + W.zahl(n) + s[1], ziffern: true, felder: [feldZahl(n, { ziffern: true })], tip: n % 100 ? 'Lies Stück für Stück: erst die Hunderter vor „hundred“, dann den Rest nach „and“.' : 'Vor „hundred“ steht, wie viele Hunderter es sind. Danach kommt hier nichts mehr.', sol: solZahl(n) });
    }
    const i = R.int(0, SACH.length - 1), k = fix && /^sach:\d+$/.test(fix.id || '') ? Number(fix.id.slice(5)) : i, s = SACH[k] || SACH[i], z = s[1](R), v = s[2](...z), [a, b, c] = z;
    const text = s[0].replace(/\{([abcABC])\}/g, (m, q) => { const w = W.zahl({ a, b, c }[q.toLowerCase()]); return q < 'a' ? gross(w) : w; });
    return tippen({ k: 'sach', id: 'sach:' + k, q: 'Lies die Aufgabe und rechne. Die Antwort darf eine Zahl oder ein englisches Zahlwort sein.', zeig: [en(text)], ton: text, felder: [feldZahl(v, { ziffern: true, falschwert: 'Das Ergebnis stimmt noch nicht. Lies die Aufgabe Satz für Satz und prüfe jede Rechnung.' })], tip: s[4], sol: s[3](a, b, c, v) });
  }

  /* ======================= Uhrzeit und Kalender ======================= */
  const feldUhr = (t, o) => Object.assign({ sorte: 'uhr', a: W.uhr(t), wert: t }, o || {});
  const T = (h, m) => (h % 12) * 60 + m;
  const uhrTip = (t) => { const m = t % 60; return m === 0 ? 'Der große Zeiger steht auf der 12, also ist es eine volle Stunde.' : m === 30 ? '„half past“ heißt „halb nach“: Es zählt die Stunde, die schon vorbei ist.' : m < 30 ? 'Bis zur halben Stunde sagt man „past“ (nach) und nennt die Stunde, die schon vorbei ist.' : 'Nach der halben Stunde sagt man „to“ (vor) und nennt die nächste volle Stunde.'; };
  const solUhr = (t) => `${W.digital(t)} heißt „${W.uhr(t)}“, auf Deutsch „${W.uhrDe(t)}“. ${t % 60 === 30 ? 'Im Englischen zählt die Stunde, die vorbei ist, im Deutschen die nächste.' : t % 60 > 30 ? 'Nach der halben Stunde: „to“ + nächste Stunde.' : t % 60 ? 'Bis zur halben Stunde: „past“ + Stunde, die vorbei ist.' : 'Nur bei vollen Stunden steht „o’clock“.'}`;
  const uhrWarum = (v) => `„${W.uhr(v)}“ ist ${W.digital(v)} Uhr.`;
  /** falsche Uhrzeiten: Nachbarstunde, past/to vertauscht, andere Minuten */
  const uhrAblenker = (R, t) => { const m = t % 60, h = Math.floor(t / 60); return Array.from(new Set([T(h + 1, m), m ? T(h, 60 - m) : T(h, 30), m && m !== 30 ? T(h + 1, 60 - m) : T(h, 15), T(h + 11, m), T(h + 6, m)])).filter((v) => v !== t).slice(0, 3); };
  const uhrWahl = (R, t, wie) => wahl({ k: 'uhr-' + wie, q: wie === 'bild' ? 'Wie spät ist es?' : wie === 'de' ? `Wie sagt man auf Englisch: „${W.uhrDe(t)}“?` : `Wie liest man ${W.digital(t)} Uhr auf Englisch?`, pic: wie === 'bild' ? W.uhrbild(Math.floor(t / 60), t % 60) : undefined, tonSol: 'It’s ' + W.uhr(t) + '.',
    options: [t].concat(uhrAblenker(R, t)).map((v) => ({ v: W.uhr(v), text: W.uhr(v), why: v === t ? null : uhrWarum(v) })), a: W.uhr(t), tip: uhrTip(t), sol: solUhr(t) });
  const zeitWort = (st, felder) => D.woerter.filter((w) => w.thema === 'zeit' && st.includes(w.stufe) && (!felder || felder.includes(w.feld)));
  const PRAEP = [].concat(
    ['Monday', 'Wednesday', 'Friday', 'Saturday', 'Monday morning', 'Sunday evening', 'my birthday', 'the third of May', 'the first of April', 'the last day of school'].map((x, i) => [['We play football ___ @.', 'My aunt is coming ___ @.', 'There’s a party ___ @.'][i % 3].replace('@', x), 'on', 'Vor Tagen und vor einem Datum steht „on“.']),
    ['March', 'August', 'December', 'summer', 'winter', 'the morning', 'the afternoon', 'the evening', '2040', 'the summer holidays'].map((x, i) => [x === '2040' ? 'We want to fly to the moon ___ 2040.' : ['We often go swimming ___ @.', 'It’s very quiet here ___ @.', 'I like reading ___ @.'][i % 3].replace('@', x), 'in', 'Vor Monaten, Jahreszeiten, Jahren und Tageszeiten mit „the“ steht „in“.']),
    ['six o’clock', 'half past seven', 'a quarter to nine', 'midnight', 'night', 'lunchtime', 'ten past three', 'five to two', 'noon', 'eleven o’clock'].map((x, i) => [['The bus leaves ___ @.', 'The dog wakes up ___ @.', 'I phone my friend ___ @.'][i % 3].replace('@', x), 'at', 'Vor Uhrzeiten steht „at“, auch bei „at midnight“ und „at night“.']),
  ).map((z) => ({ id: 'pr:' + z[0], ex: z[0], a: z[1], m: z[2] }));
  W.PRAEP = PRAEP;
  const DAUER = [['twenty minutes', 20], ['half an hour', 30], ['forty minutes', 40], ['three quarters of an hour', 45], ['an hour', 60], ['an hour and a half', 90], ['two hours', 120], ['an hour and ten minutes', 70]];
  const MONATSTAGE = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  const LESEN = 'Lies den Text und beantworte die Frage auf Englisch.';
  /** mehrschrittige Zeitaufgaben → { text, feld, tip, sol } */
  const ZEITRAETSEL = [
    (R) => { const t = R.int(12, 119) * 5, d = R.pick(DAUER), z = (t + d[1]) % 720, was = R.pick(['film', 'concert', 'match', 'show']); return { text: `The ${was} starts at ${W.uhr(t)}. It is ${d[0]} long. What time does it finish?`, feld: feldUhr(z), tip: `Rechne vom Anfang aus weiter. „${d[0]}“ sind ${d[1]} Minuten.`, sol: `${W.digital(t)} + ${d[1]} Minuten = ${W.digital(z)} Uhr: ${W.uhr(z)}.` }; },
    (R) => { const t = R.int(12, 119) * 5, d = R.pick(DAUER), z = (t - d[1] + 720) % 720, was = R.pick(['train', 'bus', 'boat']), wo = { train: 'station', bus: 'bus stop', boat: 'harbour' }[was]; return { text: `My ${was} leaves at ${W.uhr(t)}. I need ${d[0]} to get to the ${wo}. What time do I have to leave home?`, feld: feldUhr(z), tip: `Du musst vor der Abfahrt von zu Hause los, also rechne zurück. „${d[0]}“ sind ${d[1]} Minuten.`, sol: `${W.digital(t)} − ${d[1]} Minuten = ${W.digital(z)} Uhr: ${W.uhr(z)}.` }; },
    (R) => { const t = R.int(12, 119) * 5, d = R.pick([5, 10, 15, 20]), f = R.chance(0.5), z = (t + (f ? -d : d) + 720) % 720; return { text: `My watch says ${W.uhr(t)}, but it is ${W.zahl(d)} minutes ${f ? 'fast' : 'slow'}. What is the right time?`, feld: feldUhr(z), tip: f ? '„fast“ heißt: Die Uhr geht vor. Die richtige Zeit ist also früher.' : '„slow“ heißt: Die Uhr geht nach. Die richtige Zeit ist also später.', sol: `Die Uhr geht ${f ? 'vor' : 'nach'}: ${W.digital(t)} ${f ? '−' : '+'} ${d} Minuten = ${W.digital(z)} Uhr, also ${W.uhr(z)}.` }; },
    (R) => { const i = R.int(0, 6), d = R.int(3, 6), z = D.tage[(i + d) % 7]; return { text: `Today is ${D.tage[i]}. ${R.pick(['Grandma is coming', 'The school trip is', 'My birthday is'])} in ${W.zahl(d)} days. What day is that?`, feld: feldTag(z), tip: 'Zähle die Tage an den Fingern weiter. Heute zählt nicht mit.', sol: `Von ${D.tage[i]} aus ${d} Tage weiter ist ${z} (${W.heisst(z)}).` }; },
    (R) => { const i = R.int(0, 6), f = R.pick([['The day before yesterday was', 3, 'What day is tomorrow?', 'vorgestern → morgen sind 3 Tage'], ['Yesterday was', 3, 'What day is the day after tomorrow?', 'gestern → übermorgen sind 3 Tage'], ['Tomorrow is', 5, 'What day was the day before yesterday?', 'morgen → vorgestern sind 3 Tage zurück']]), z = D.tage[(i + (f[1] === 5 ? 4 : f[1])) % 7]; return { text: `${f[0]} ${D.tage[i]}. ${f[2]}`, feld: feldTag(z), tip: 'Finde zuerst heraus, welcher Tag heute ist. „yesterday“ heißt „gestern“, „tomorrow“ heißt „morgen“.', sol: `${D.tage[i]}, ${f[3]}: ${z} (${W.heisst(z)}).` }; },
    (R) => { const i = R.int(0, 11), d = R.int(2, 5), vor = R.chance(0.4), z = D.monate[(i + (vor ? -d : d) + 12) % 12]; return { text: `Sam’s birthday is ${W.zahl(d)} months ${vor ? 'before' : 'after'} ${D.monate[i]}. What month is it in?`, feld: feldTag(z), tip: vor ? '„before“ heißt „vor“: Zähle die Monate rückwärts.' : '„after“ heißt „nach“: Zähle die Monate vorwärts.', sol: `Von ${D.monate[i]} aus ${d} Monate ${vor ? 'zurück' : 'weiter'}: ${z} (${W.heisst(z)}).` }; },
    (R) => { const mi = R.pick([0, 2, 3, 4, 5, 6, 7, 8, 9, 10]), n = MONATSTAGE[mi], a = R.int(n - 4, n - 1), d = n - a + R.int(1, 5), z = a + d - n, m2 = D.monate[mi + 1]; return { text: `Today is the ${W.ordnung(a)} of ${D.monate[mi]}. The test is in ${W.zahl(d)} days. What date is that?`, feld: feldDatum(z, m2), tip: `${W.heisst(D.monate[mi])} hat ${n} Tage. Danach beginnt der nächste Monat. Antworte mit Tag und Monat in Wörtern.`, sol: `Vom ${a}. ${W.heisst(D.monate[mi])} (${n} Tage) aus ${d} Tage weiter ist der ${z}. ${W.heisst(m2)}: the ${W.ordnung(z)} of ${m2}.` }; },
    (R) => { const t = R.int(12, 113) * 5, d = R.int(3, 11) * 5; return { text: `It’s ${W.uhr(t)}. The bus leaves at ${W.uhr(t + d)}. How many minutes have we got?`, feld: feldZahl(d, { ziffern: true, falschwert: 'Die Zahl der Minuten stimmt noch nicht. Rechne erst bis zur nächsten vollen Stunde.' }), tip: 'Schreibe beide Uhrzeiten mit Ziffern auf und rechne den Unterschied aus.', sol: `Von ${W.digital(t)} bis ${W.digital((t + d) % 720)} Uhr sind es ${d} Minuten.` }; },
  ];
  W.ZEITRAETSEL = ZEITRAETSEL;
  const feldTag = (z) => ({ sorte: 'tag', a: z, auch: [], de: [], falsch: {}, gross: true, falschwert: 'Zähle noch einmal nach.', anders: 'Das ist kein englischer Wochentag oder Monat, den ich lesen kann.' });
  const feldDatum = (n, m) => ({ sorte: 'datum', a: `the ${W.ordnung(n)} of ${m}`, wert: [n, m] });

  function zeit(lv, R, fix) {
    const x = R.next(), h = R.int(1, 12);
    if (lv === 1) {
      if (x < 0.55) return uhrWahl(R, T(h, R.chance(0.5) ? 0 : 30), 'bild');
      const w = waehle(R, zeitWort([1]), fix), l = R.sample(zeitWort([1], [w.feld]).filter((y) => y !== w), 3);
      const t = V.enDe(R, w, l); t.q = w.feld === 'tage' ? 'Welcher Wochentag ist markiert?' : 'Welcher Monat ist markiert?';
      return fertig(t);
    }
    if (lv === 2) {
      if (x < 0.4) return uhrWahl(R, T(h, R.chance(0.5) ? 15 : 45), 'bild');
      const tage = x < 0.7, l = tage ? D.tage : D.monate, n = l.length;
      if (R.chance(0.45)) {
        const g = R.sample(l, 5), out = l.filter((y) => g.includes(y));
        return fertig({ type: 'order', k: tage ? 'tage-ordnen' : 'monate-ordnen', q: tage ? 'Ordne die Wochentage. Die Woche beginnt mit Montag.' : 'Ordne die Monate vom Anfang bis zum Ende des Jahres.', items: out.slice(), a: out.slice(), tip: tage ? 'Sage die Tage auf Deutsch auf und suche dazu das englische Wort.' : 'Sage die Monate auf Deutsch auf. Viele englische Namen klingen ähnlich.', sol: 'Richtige Reihenfolge: ' + out.map((y) => `${y} (${W.heisst(y)})`).join(', ') + '.' });
      }
      const i = R.int(0, n - 1), vor = R.chance(0.4), z = l[(i + (vor ? n - 1 : 1)) % n], o = R.sample(l.filter((y) => y !== z && y !== l[i]), 2).concat(l[(i + (vor ? 1 : n - 1)) % n]);
      return wahl({ k: 'folge', q: `Welcher ${tage ? 'Tag' : 'Monat'} kommt direkt ${vor ? 'davor' : 'danach'}?`, zeig: [en(l[i], 'wort')], ton: l[i], options: Array.from(new Set([z].concat(o))).map((y) => ({ v: y, text: y, why: y === z ? null : heisst(y, W.heisst(y)) })), a: z, tip: `${heisst(l[i], W.heisst(l[i]))} Sage die ${tage ? 'Tage' : 'Monate'} der Reihe nach auf.`, sol: `Direkt ${vor ? 'vor' : 'nach'} ${l[i]} (${W.heisst(l[i])}) kommt ${z} (${W.heisst(z)}).` });
    }
    if (lv === 3) { const w = waehle(R, zeitWort([1, 2]).filter(legbar), fix); return V.legen(R, w, w.stufe === 1 ? 0 : 1); }
    if (lv === 4) {
      const t = T(h, R.pick([5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55])), soll = W.stuecke(W.uhr(t)), std = Math.floor(t / 60);
      const extra = [soll.includes('past') ? 'to' : 'past', W.EINS[(std + 11) % 12 + 1], W.EINS[(std + 12) % 12 + 1], R.pick(['half', 'quarter', 'ten', 'twenty'])].filter((y, i, l) => !soll.includes(y) && l.indexOf(y) === i);
      return fertig({ type: 'e5-words-legen', art: 'worte', k: 'uhr-worte', q: 'Wie spät ist es? Baue die Uhrzeit. Einige Wörter bleiben übrig.', pic: W.uhrbild(std, t % 60), feld: feldUhr(t), kacheln: R.shuffle(soll.concat(extra)), tonSol: 'It’s ' + W.uhr(t) + '.', tip: uhrTip(t), sol: solUhr(t) });
    }
    if (lv === 5) {
      if (x < 0.55) return uhrWahl(R, T(h, R.pick([10, 15, 20, 25, 30, 30, 35, 40, 45, 50])), R.chance(0.6) ? 'de' : 'digital');
      const p = waehle(R, PRAEP, fix);
      return wahl({ k: 'praeposition', id: p.id, q: 'Welches kleine Wort fehlt vor der Zeitangabe?', zeig: [en(p.ex)], shuffle: false, tonSol: p.ex.replace('___', p.a), options: ['at', 'in', 'on'].map((y) => ({ v: y, text: y, why: y === p.a ? null : { at: '„at“ steht vor Uhrzeiten.', in: '„in“ steht vor Monaten, Jahreszeiten und Tageszeiten mit „the“.', on: '„on“ steht vor Tagen und vor einem Datum.' }[y] + ' Welche Art von Zeitangabe steht hier?' })), a: p.a, tip: 'Frage dich: Ist es eine Uhrzeit, ein bestimmter Tag oder ein längerer Zeitraum?', sol: `${p.m} ${p.ex.replace('___', p.a)}` });
    }
    if (lv === 6) {
      const w = waehle(R, zeitWort([1, 2]), fix), t = V.tippen(R, w);
      if (w.gross) t.q = w.feld === 'tage' ? 'Schreibe den Wochentag auf Englisch. Achte auf den großen Anfangsbuchstaben.' : 'Schreibe den Monat auf Englisch. Achte auf den großen Anfangsbuchstaben.';
      return fertig(t);
    }
    if (lv === 7) {
      if (x < 0.6) {
        const t = T(h, R.pick([5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55])), wie = R.int(0, 2);
        return tippen({ k: 'uhr-tippen', q: wie === 0 ? 'Wie spät ist es? Schreibe die Uhrzeit mit englischen Wörtern.' : `Schreibe „${wie === 1 ? W.uhrDe(t) : W.digital(t) + ' Uhr'}“ mit englischen Wörtern.`, pic: wie === 0 ? W.uhrbild(Math.floor(t / 60), t % 60) : undefined, felder: [feldUhr(t)], tonSol: 'It’s ' + W.uhr(t) + '.', tip: uhrTip(t), sol: solUhr(t) });
      }
      const mi = R.int(0, 11), n = R.int(1, MONATSTAGE[mi]), m = D.monate[mi];
      return tippen({ k: 'datum-tippen', q: `Schreibe das Datum mit englischen Wörtern: ${n}. ${W.heisst(m)}. Achte auf den großen Anfangsbuchstaben.`, felder: [feldDatum(n, m)], tonSol: `the ${W.ordnung(n)} of ${m}`, tip: 'Baue es so: „the“, dann die Ordnungszahl (der wievielte?), dann „of“ und der Monat.', sol: `${n}. ${W.heisst(m)} heißt „the ${W.ordnung(n)} of ${m}“. ${solOrd(n)}` });
    }
    const i = R.int(0, ZEITRAETSEL.length - 1), k = fix && /^rz:\d+$/.test(fix.id || '') ? Number(fix.id.slice(3)) : i, z = (ZEITRAETSEL[k] || ZEITRAETSEL[i])(R);
    const wie = { uhr: ' Schreibe die Uhrzeit mit Wörtern.', tag: ' Achte auf den großen Anfangsbuchstaben.', datum: ' Schreibe Tag und Monat mit Wörtern.', zahl: ' Eine Zahl genügt.' }[z.feld.sorte];
    return tippen({ k: 'zeit-raetsel', id: 'rz:' + k, q: LESEN + wie, zeig: [en(z.text)], ton: z.text, felder: [z.feld], tip: z.tip, sol: z.sol });
  }

  /* ======================= Wortverbindungen ======================= */
  const wendung = (p) => `${p.verb} ${p.rest}`;
  const pForm = (p) => W.verbform(p.verb, drin(p.ex)) || 'b';
  const pSatz = (p) => ohne(p.ex);
  const pMark = (p) => p.ex.replace(/[{}]/g, '');
  const solPaar = (p) => `„${wendung(p)}“ heißt „${p.de}“. ${p.m ? p.m + ' ' : ''}Beispiel: ${pSatz(p)}`;
  const nebeneinander = (p) => /\] \{/.test(p.ex);
  const BASIS = Array.from(new Set(D.paare.map((p) => p.verb).concat(['give', 'hear', 'see', 'speak', 'talk', 'eat', 'cover', 'paint', 'stay', 'teach'])));
  /** Grundform zu einer Form wie „makes“, „Doing“ */
  W.basis = (form) => BASIS.find((v) => W.verbform(v, form)) || glatt(form);
  /** falsche Formen des richtigen Verbs mit Erklärung */
  function formFehler(verb, form) {
    const o = {}, s = W.beugen(verb, 's'), i = W.beugen(verb, 'i');
    if (form === 's') { o[verb] = 'Das Verb stimmt. Vor der Lücke steht aber eine einzelne Person (he, she, it oder ein Name): Dann braucht das Verb noch ein s.'; o[i] = 'Das Verb stimmt, aber nicht die Form. Für „ing“ müsste ein „is“ davor stehen.'; if (/es$/.test(s)) o[verb + 's'] = 'Fast! Nach o, s, sh und ch hängt man „es“ an, nicht nur s.'; if (/ies$/.test(s)) o[verb + 's'] = 'Fast! Hier wird das y zu ie, bevor das s kommt.'; }
    if (form === 'b') { o[s] = 'Das Verb stimmt. Das s am Ende gehört aber nur zu he, she und it.'; o[i] = 'Das Verb stimmt, aber die Form mit „ing“ passt hier nicht.'; }
    if (form === 'i') { o[verb] = 'Das Verb stimmt. Nach „am“, „is“ oder „are“ braucht es hier die Endung „ing“.'; o[s] = o[verb]; if (/e$/.test(verb) && !/ee$/.test(verb)) o[verb + 'ing'] = 'Fast! Vor „ing“ fällt das e weg.'; }
    delete o[W.beugen(verb, form)];
    return o;
  }
  W.formFehler = formFehler;
  function feldVerb(p, imSatz) {
    const f = imSatz ? pForm(p) : 'b', a = imSatz ? glatt(drin(p.ex)) : p.verb;
    const auch = (p.auch || []).map((v) => W.beugen(v, f)).concat(imSatz ? p.form || [] : []), falsch = {};
    if (f !== 'b' || imSatz) [p.verb].concat(p.auch || []).forEach((v) => Object.assign(falsch, formFehler(v, f)));
    else Object.assign(falsch, { [W.beugen(p.verb, 's')]: 'Das Verb stimmt. Hier genügt die Grundform ohne s.', [W.beugen(p.verb, 'i')]: 'Das Verb stimmt. Hier genügt die Grundform ohne „ing“.' });
    Object.keys(p.nie || {}).forEach((v) => { falsch[v] = p.nie[v]; falsch[W.beugen(v, f)] = p.nie[v]; });
    p.no.forEach((n) => { const b = W.basis(n); if (!falsch[W.beugen(b, f)]) falsch[W.beugen(b, f)] = verbWarum(b, p); });
    [a].concat(auch).forEach((x) => Object.keys(falsch).forEach((k) => { if (glatt(k) === glatt(x)) delete falsch[k]; }));
    return { sorte: 'wort', a, auch, verb: true, de: [], falsch, davor: imSatz ? p.ex.split('[')[0] : undefined, danach: imSatz ? nachLuecke(p.ex).concat(p.rest) : [p.rest].concat(p.rests || []), anders: 'Dieses Verb verwendet man in dieser Wendung nicht.' };
  }
  const BED = { do: 'machen, tun', make: 'machen, herstellen', take: 'nehmen', have: 'haben', go: 'gehen, fahren', play: 'spielen', drive: 'ein Auto fahren', give: 'geben', say: 'sagen', speak: 'sprechen', talk: 'reden', tell: 'erzählen', look: 'schauen', see: 'sehen', hear: 'hören', watch: 'anschauen', get: 'bekommen, werden', put: 'legen, stellen', be: 'sein', ride: 'reiten, Rad fahren', let: 'lassen', eat: 'essen', cover: 'zudecken', paint: 'malen', stay: 'bleiben', teach: 'unterrichten', ask: 'fragen', listen: 'zuhören', lay: 'legen, den Tisch decken', learn: 'lernen', meet: 'treffen', spend: 'ausgeben', lend: 'verleihen' };
  W.BED = BED;
  const verbWarum = (b, p) => { const k = b === 'is' ? 'be' : b; return (p.nie && p.nie[b]) || (BED[k] ? `„${b}“ heißt „${BED[k]}“. ` : '') + 'In dieser festen Wendung steht im Englischen ein anderes Verb.'; };
  const PARTIKEL = ['to', 'for', 'at', 'after', 'on', 'off', 'by', 'up', 'with', 'in'];
  const pPraep = D.paare.filter((p) => nebeneinander(p) && PARTIKEL.includes((/\{(\w+)/.exec(p.ex) || [])[1]) || /\{(by|on) /.test(p.ex));
  const PNEIN = { to: ['at', 'by', 'off'], for: ['by', 'to', 'up'], at: ['to', 'by', 'off'], after: ['to', 'by', 'on'], on: ['at', 'by', 'to'], off: ['on', 'at', 'to'], by: ['at', 'to', 'for'], up: ['to', 'at', 'by'] };

  const paarFeld = (p) => ({ en: wendung(p), de: p.de, auch: (p.ganz || []).concat((p.auch || []).map((v) => `${v} ${p.rest}`)) });
  const paarFremd = (a, b) => a.rest !== b.rest && !ueber(alleEn(paarFeld(a)), alleEn(paarFeld(b))) && a.de.split(' ').pop() + a.rest !== b.de.split(' ').pop() + b.rest && !(/kälte/.test(a.de) && /kälte/.test(b.de)) && !(/Freunde/.test(a.de) && /Freunde/.test(b.de));
  function paare(lv, R, fix) {
    const x = R.next();
    if (lv === 1) {
      const p = waehle(R, D.paare, fix), o = [];
      R.shuffle(D.paare).sort((a, b) => (a.verb === p.verb ? 0 : 1) - (b.verb === p.verb ? 0 : 1)).forEach((y) => { if (o.length < 3 && y !== p && paarFremd(p, y) && o.every((z) => paarFremd(z, y))) o.push(y); });
      return wahl({ k: 'wendung-de', id: p.id, q: 'Was bedeutet diese Wendung?', zeig: [en(wendung(p), 'wort'), en(pMark(p))], ton: pSatz(p), options: [p].concat(o).map((y) => ({ v: y.de, text: y.de, why: y === p ? null : `„${y.de}“ heißt „${wendung(y)}“.` })), a: p.de, tip: 'Übersetze nicht Wort für Wort. Lies den ganzen Satz: Was tut die Person?', sol: solPaar(p) });
    }
    if (lv === 2) {
      const p = waehle(R, D.paare, fix), a = drin(p.ex);
      return wahl({ k: 'verb-wahl', id: p.id, q: 'Welches Verb passt in den Satz?', zeig: [en(luecke(p.ex).replace(/[{}]/g, '')), de(p.exDe)], tonSol: pSatz(p), options: [a].concat(p.no).map((v) => ({ v, text: v, why: v === a ? null : verbWarum(W.basis(v), p) })), a, tip: `Gesucht ist die Wendung für „${p.de}“. Das deutsche Verb hilft dir hier nicht immer weiter.`, sol: solPaar(p) });
    }
    if (lv === 3) {
      if (x < 0.5) return netzAufgabe(R, 'paare', fix, { mehr: true });
      return paareAufgabe(R, fuenf(R, D.paare, paarFremd).map((p) => ({ en: wendung(p), de: p.de })), 'Welche Wendung bedeutet was? Ordne zu.', 'Wendungen');
    }
    if (lv === 4) {
      if (x < 0.35) return astAufgabe(R, 'paare', 3, fix);
      const p = waehle(R, D.paare, fix), soll = W.stuecke(wendung(p)), no = p.no.map(W.basis).filter((v) => v !== 'is' && !soll.includes(v)).slice(0, 2);
      const feld = { sorte: 'wort', a: wendung(p), auch: ganzeWendungen(p), verb: true, de: [], falsch: {}, anders: 'So sagt man es im Englischen nicht. Prüfe das Verb und die Reihenfolge.' };
      return fertig({ type: 'e5-words-legen', art: 'worte', k: 'wendung-legen', id: p.id, q: `Baue die englische Wendung für: „${p.de}“. Einige Wörter bleiben übrig.`, feld, kacheln: R.shuffle(soll.concat(no)), tonSol: pSatz(p), tip: `Das Verb steht vorn. Es beginnt mit „${p.verb[0]}“.`, sol: solPaar(p) });
    }
    if (lv === 5) {
      if (x < 0.4) {
        const p = waehle(R, pPraep, fix), r = /\{(\w+)/.exec(p.ex)[1];
        return wahl({ k: 'partikel', id: p.id, q: 'Welches kleine Wort gehört in die Lücke?', zeig: [en(p.ex.replace(/\{\w+/, '___').replace(/[[\]{}]/g, '')), de(p.exDe)], tonSol: pSatz(p), options: [r].concat(PNEIN[r]).map((v) => ({ v, text: v, why: v === r ? null : `Mit „${v}“ heißt es nicht „${p.de}“.` })), a: r, tip: `Lerne solche Wendungen immer am Stück. Das Verb darin heißt „${p.verb}“.`, sol: solPaar(p) });
      }
      const l = D.paare.filter((p) => drin(p.ex).length >= 4), p = waehle(R, l, fix), f = feldVerb(p, true), a = drin(p.ex);
      f.a = a;
      return legen(R, f, 2, { k: 'verb-legen', id: p.id, q: 'Welches Verb fehlt? Lege es in der richtigen Form. Einige Buchstaben bleiben übrig.', zeig: [en(luecke(p.ex).replace(/[{}]/g, '')), de(p.exDe)], tonSol: pSatz(p), sol: solPaar(p) });
    }
    if (lv === 6) {
      const p = waehle(R, D.paare, fix);
      return tippen({ k: 'verb-tippen', id: p.id, q: 'Welches Verb gehört zu dieser Wendung? Schreibe es in der Grundform.', zeig: [de(p.de, 'wort')], muster: `{0} ${p.rest}`, felder: [feldVerb(p, false)], tonSol: wendung(p), tip: `Das Verb beginnt mit „${p.verb[0]}“ und hat ${p.verb.length} Buchstaben.`, sol: solPaar(p) });
    }
    if (lv === 7) {
      const p = waehle(R, D.paare, fix), f = pForm(p);
      return tippen({ k: 'verb-satz', id: p.id, q: 'Ergänze das Verb in der richtigen Form.', zeig: [de(p.exDe)], muster: p.ex.replace(/[{}]/g, '').replace(/\[[^\]]+\]/, '{0}'), felder: [feldVerb(p, true)], tonSol: pSatz(p), tip: `Die Wendung für „${p.de}“ beginnt mit einem Verb mit „${p.verb[0]}“. ${f === 's' ? 'Wer tut es? Bei he, she und it ändert sich das Verb.' : f === 'i' ? 'Vor der Lücke steht eine Form von „be“. Welche Endung braucht das Verb?' : 'Hier steht das Verb in der Grundform.'}`, sol: solPaar(p) });
    }
    if (x < 0.5) {
      const p = waehle(R, D.paare.filter(nebeneinander), fix), f = pForm(p), m = /\[([^\]]+)\] \{([^}]+)\}/.exec(p.ex);
      const auch = satzWendungen(p, f, m[2]), a = glatt(m[1]) + ' ' + m[2];
      const feld = { sorte: 'wort', a, auch, verb: true, de: [], falsch: ganzeFehler(p, f, m[2], auch), davor: p.ex.split('[')[0], danach: [ohne(p.ex.split('}')[1]).replace(/[.,!?].*$/, '').trim()].filter(Boolean), diagnose: satzDiagnose(p, f, [a].concat(auch)), anders: 'Diese Wendung passt noch nicht. Prüfe erst das Verb, dann die Wörter danach.' };
      return tippen({ k: 'wendung-satz', id: p.id, q: 'Ergänze die ganze Wendung auf Englisch. Es fehlen mehrere Wörter.', zeig: [de(p.exDe)], muster: p.ex.replace(/\[[^\]]+\] \{[^}]+\}/, '{0}'), felder: [feld], tonSol: pSatz(p), tip: `Gesucht ist die Wendung für „${p.de}“. Es fehlen ${m[2].split(' ').length + 1} Wörter, das Verb beginnt mit „${p.verb[0]}“.`, sol: solPaar(p) });
    }
    const p = waehle(R, D.paare.filter((y) => y.statt), fix), f = feldVerb(p, true);
    return fehlerAufgabe(p.ex.replace(/[{}]/g, ''), p.statt, f, { k: 'verb-fehler', id: p.id, de: p.exDe, q: 'Im Satz steht ein falsches Verb. Tippe es an und schreibe das richtige.', tip: `Suche die Wendung für „${p.de}“. Welches Verb gehört dorthin?`, tonSol: pSatz(p), sol: solPaar(p) });
  }
  /** alle richtigen Schreibungen der ganzen Wendung in der Grundform (ohne Satz) */
  function ganzeWendungen(p) {
    const l = [];
    [p.verb].concat(p.auch || []).forEach((v) => [p.rest].concat(p.rests || []).forEach((r) => l.push(`${v} ${r}`)));
    return Array.from(new Set(l.concat(p.ganz || []))).filter((y) => glatt(y) !== glatt(wendung(p)));
  }
  /** dasselbe im Beispielsatz: rest = Wörter im Satz („my teeth“, nicht „your teeth“); dazu p.satz (nur in diesem Satz richtig) */
  function satzWendungen(p, f, rest) {
    const verben = [p.verb].concat(p.auch || []).map((v) => W.beugen(v, f)).concat(p.form || []), reste = [rest].concat(rest === p.rest ? p.rests || [] : []), l = [];
    verben.forEach((v) => reste.forEach((r) => l.push(`${v} ${r}`)));
    if (rest === p.rest || !/\b(my|your|his|me|us)\b/.test(rest + p.rest)) (p.ganz || []).forEach((g) => l.push(W.beugen(g, f)));
    const a = glatt(`${W.beugen(p.verb, f)} ${rest}`), da = new Set([a]);
    return l.concat(p.satz || []).filter((y) => !da.has(glatt(y)) && da.add(glatt(y)));
  }
  function ganzeFehler(p, f, rest, auch) {
    const o = {}, ff = formFehler(p.verb, f), gut = auch.concat(`${W.beugen(p.verb, f)} ${rest}`).map(glatt);
    Object.keys(ff).forEach((v) => { o[`${v} ${rest}`] = ff[v]; });
    p.no.forEach((n) => { const b = W.basis(n); o[`${W.beugen(b, f)} ${rest}`] = verbWarum(b, p); });
    if (rest !== p.rest && !gut.includes(glatt(`${W.beugen(p.verb, f)} ${p.rest}`))) { const x = `${W.beugen(p.verb, f)} ${p.rest}`; o[x] = satzDiagnose(p, f, gut)(glatt(x)) || 'Das Verb stimmt. Vergleiche die Wörter danach mit dem deutschen Satz.'; }
    Object.keys(o).forEach((k) => { if (gut.includes(glatt(k))) delete o[k]; });
    return o;
  }
  const KLEIN = /^(a|an|the|my|your|his|her|its|our|their|some)$/;
  /** Was ist an einer ganzen Wendung falsch: Verb, Verbform oder die Wörter danach? gut = alle richtigen Wendungen */
  function satzDiagnose(p, f, gut) {
    const liste = gut.map(glatt), erste = Array.from(new Set(liste.map((x) => x.split(' ')[0])));
    const kern = (s) => s.split(' ').filter((w) => !KLEIN.test(w)).join(' ');
    const grund = [].concat(...erste.map((e) => BASIS.concat(e, e.replace(/s$/, ''), e.replace(/es$/, ''), e.replace(/ies$/, 'y'), e.replace(/ing$/, ''), e.replace(/ing$/, 'e')).filter((b) => W.beugen(b, f) === e)));
    return (n) => {
      const w = n.split(' '), v = w[0];
      if (!erste.includes(v)) for (const g of grund) for (const k of ['b', 's', 'i']) if (k !== f && v === W.beugen(g, k)) return formFehler(g, f)[v] || null; // richtiges Verb, falsche Form
      if (!erste.includes(v)) { const b = W.basis(v); return (p.nie && p.nie[b]) || BED[b] ? verbWarum(b, p) : null; }
      if (w.length === 1) return 'Das Verb kann stimmen. Es fehlen aber noch die Wörter danach.';
      const nah = liste.filter((x) => x.split(' ')[0] === v);
      if (nah.some((x) => W.abstand(x, n) === 1)) return null; // Schreibfehler
      const t = nah.find((x) => kern(x) === kern(n));
      if (t) {
        const s = t.split(' '), i = s.findIndex((x, j) => x !== w[j]), was = w.slice(i).find((x) => !KLEIN.test(x)) || w[w.length - 1];
        return w.length < s.length ? `Das Verb stimmt. Vor „${was}“ fehlt aber noch ein kleines Wort.` : `Das Verb stimmt. Vergleiche das kleine Wort vor „${was}“ mit dem deutschen Satz.`;
      }
      if (nah.some((x) => W.abstand(x, n) === 2)) return null;
      let j = 0; // nur ein Teil der Wendung?
      if (nah.some((x) => { j = 0; x.split(' ').forEach((y) => { if (y === w[j]) j++; }); return j === w.length; })) return 'Was dasteht, stimmt. Es fehlt aber noch etwas aus dem deutschen Satz.';
      return 'Das Verb kann stimmen. Die Wörter danach passen aber noch nicht zum deutschen Satz.';
    };
  }
  /** Satz mit [Lücke], falsches Wort dafür einsetzen → Aufgabe „Fehler finden“ */
  function fehlerAufgabe(ex, falsch, feld, o) {
    const i = ex.slice(0, ex.indexOf('[')).split(' ').length - 1;
    const worte = ex.replace(/\[[^\]]+\]/, falsch).split(' ');
    const t = Object.assign({ type: 'e5-words-fehler', worte, a: i, feld, zeig: [de(o.de)] }, o);
    delete t.de;
    delete feld.davor;
    return fertig(t);
  }

  /* ======================= Falsche Freunde und Schreibfallen ======================= */
  const fr2 = D.falsche.filter((f) => f.en);
  const solFf = (f) => `„${f.fr}“ heißt „${f.heisst}“.` + (f.en ? ` „${f.de}“ heißt „${f.en}“. Beispiel: ${ohne(f.s2)}` : ` Es klingt nur wie „${f.de}“. Beispiel: ${ohne(f.s1)}`);
  /** falsche Mehrzahlformen, wie sie Kinder bilden */
  function falscheMehrzahl(m) {
    const w = m.en, l = [w + 's', w + 'es', m.regel === 'irr' ? m.pl + 's' : w + '’s', w];
    if (/y$/.test(w)) l.unshift(w.slice(0, -1) + 'ies', w.slice(0, -1) + 'is');
    if (/fe?$/.test(w)) l.unshift(w.replace(/fe?$/, 'ves'), w.replace(/fe?$/, 'vs'));
    if (/an$/.test(w)) l.unshift(w.replace(/an$/, 'en') + 's');
    if (m.regel === 'irr') l.unshift(w.replace(/oo/, 'ee') + 's');
    if (/ss$/.test(w)) l.unshift(w.slice(0, -1) + 'es');
    const gut = [m.pl].concat(m.auch).map(glatt);
    return Array.from(new Set(l)).filter((x) => !gut.includes(glatt(x)) && x !== 'dais' && !/(.)\1\1|[^f]ees$|fees$/.test(x)).slice(0, 3); // „glasss“ und „mousees“ schließt man auch ohne Regel aus
  }
  W.falscheMehrzahl = falscheMehrzahl;
  const mzWarum = (m, x) => (x === m.en ? `„${x}“ ist die Einzahl.` : /’/.test(x) ? 'In der Mehrzahl steht kein Apostroph. ' + D.mehrRegel[m.regel] : `„${x}“ stimmt nicht. ` + D.mehrRegel[m.regel]);
  const feldMehrzahl = (m) => {
    const f = { sorte: 'wort', a: m.pl, auch: m.auch, art: 'p', mehrzahl: true, vorn: ['two', `one ${m.en}, two`], de: [], falsch: {}, anders: 'Das ist nicht die gesuchte Mehrzahl.' };
    falscheMehrzahl(m).concat([m.en, m.en + 's', m.en + 'es']).forEach((x) => { if (glatt(x) !== glatt(m.pl) && !m.auch.map(glatt).includes(glatt(x))) f.falsch[x] = mzWarum(m, x); });
    return f;
  };
  const solMz = (m) => `one ${m.en}, two ${m.pl}. ${D.mehrRegel[m.regel]}`;
  const mzTip = (m) => ({ irr: 'Dieses Wort bekommt kein s. Es hat eine eigene Form.', gleich: 'Bei manchen Tieren ändert sich in der Mehrzahl gar nichts.', ves: 'Schau auf das f am Ende: Es verändert sich, bevor das s kommt.', ies: 'Schau auf den Buchstaben vor dem y: Ist es ein Mitlaut oder ein Selbstlaut?', ys: 'Schau auf den Buchstaben vor dem y: Ist es ein Mitlaut oder ein Selbstlaut?', es: 'Sprich die Mehrzahl laut: Hörst du am Ende eine Silbe mehr?', oes: 'Manche Wörter auf o bekommen „es“, manche nur ein s. Bei Kartoffel, Tomate und Held ist es die längere Endung.', os: 'Manche Wörter auf o bekommen „es“, manche nur ein s. Kurzwörter und Wörter auf zwei Selbstlaute bekommen die kurze Endung.', s: 'Nicht jedes f verändert sich. Dieses Wort bleibt, wie es ist.' }[m.regel]);
  const ENDUNG = { s: ['-s', 'nur s'], es: ['-es', '„es“ anhängen'], ies: ['-ies', 'y wird ie'], ves: ['-ves', 'f wird v'] };
  const endungVon = (m) => ({ ies: 'ies', ves: 'ves', es: 'es', oes: 'es', ys: 's', os: 's', s: 's' }[m.regel]);
  const solSchreib = (z) => `${z.en} = ${z.de}. ${z.m} Beispiel: ${ohne(z.ex)}`;
  const feldSchreib = (z, satz) => {
    const f = { sorte: 'wort', a: z.en, auch: z.auch, art: 'x', de: [z.de], falsch: Object.assign({}, z.falsch), gross: false };
    z.falsche.forEach((x) => { f.falsch[x] = 'So klingt es vielleicht, aber so schreibt man es nicht. Denk an die Stelle, die man nicht hört oder leicht vertauscht.'; });
    if (satz) f.davor = z.ex.split('[')[0];
    return f;
  };
  const LANG = { 'it’s': 'it is', 'they’re': 'they are', 'you’re': 'you are', 'who’s': 'who is' };
  const langform = (w) => { const l = LANG[w.toLowerCase()]; return l ? [l] : []; };
  /** alle Fehlersätze der Stufe 8: { id, ex: Satz mit [richtig], falsch, exDe, feld, tip, sol } */
  const FEHLER = [].concat(
    fr2.filter((f) => glatt(drin(f.s2)) !== glatt(f.fr)).map((f) => ({ id: 'f' + f.id, ex: f.s2, falsch: /^\[/.test(f.s2) ? grossAnfang(f.fr) : f.fr, exDe: f.d2, feld: () => ({ sorte: 'wort', a: f.en, auch: f.auch || [], art: 'n', de: [f.de], falsch: {} }), tip: `Ein Wort ist ein falscher Freund: Es sieht aus wie „${f.de}“, heißt aber etwas anderes.`, sol: solFf(f) })),
    D.mehrFehler.map((z) => { const m = D.mehrzahl.find((y) => y.en === z.sg), fa = /\{([^}]+)\}/.exec(z.ex)[1]; return { id: z.id, ex: z.ex.replace(/\{[^}]+\}/, `[${m.pl}]`), falsch: fa, exDe: z.exDe, feld: () => feldMehrzahl(m), tip: 'Prüfe die Wörter in der Mehrzahl. ' + mzTip(m), sol: solMz(m) }; }),
    D.gleich.map((z) => ({ id: 'f' + z.id, ex: z.ex, falsch: z.no[0], exDe: z.exDe, feld: () => ({ sorte: 'wort', a: drin(z.ex), auch: langform(drin(z.ex)), art: 'x', de: [], falsch: {} }), tip: 'Lies den Satz laut. Ein Wort klingt richtig, ist hier aber falsch geschrieben.', sol: z.m })),
    D.wechsel.map((z) => ({ id: 'f' + z.id, ex: z.ex, falsch: z.statt, exDe: z.exDe, feld: () => ({ sorte: 'wort', a: drin(z.ex), auch: z.auch, art: 'x', de: [], falsch: {} }), tip: 'Vergleiche mit dem deutschen Satz. Zwei englische Wörter werden hier leicht verwechselt.', sol: z.m })),
  );
  W.FEHLER = FEHLER;

  /** ohne Wörter, die im Deutschen genauso geschrieben werden (die Frage würde sonst die Lösung zeigen) */
  const schreibNeu = D.schreib.filter((z) => glatt(z.de) !== glatt(z.en));

  function fallen(lv, R, fix) {
    const x = R.next();
    if (lv === 1) {
      const f = waehle(R, D.falsche, fix);
      return wahl({ k: 'falscher-freund', id: f.id, q: 'Was bedeutet das markierte Wort wirklich?', zeig: [en(f.s1)], ton: ohne(f.s1), options: [{ v: f.heisst, text: f.heisst }, { v: f.de, text: f.de, why: `Vorsicht, falscher Freund! Es sieht nur so aus wie „${f.de}“.` + (f.en ? ` Dafür sagt man „${f.en}“.` : '') }].concat(f.no.map((n) => ({ v: n, text: n, why: `„${f.fr}“ heißt nicht „${n}“. Lies den ganzen Satz noch einmal.` }))), a: f.heisst,
        tip: 'Das Wort ähnelt einem deutschen Wort, heißt aber etwas anderes. Die Antwort, die ihm am ähnlichsten sieht, ist hier also falsch.', sol: solFf(f) });
    }
    if (lv === 2) {
      if (x < 0.5) {
        const f = waehle(R, fr2, fix);
        return wahl({ k: 'freund-en', id: f.id, q: 'Wie heißt das markierte Wort auf Englisch?', zeig: [de(markDe(f)), en(luecke(f.s2))], tonSol: ohne(f.s2), options: [{ v: f.en, text: f.en }, { v: f.fr, text: f.fr, why: `Vorsicht, falscher Freund! „${f.fr}“ heißt „${f.heisst}“.` }].concat(f.enNo.map((n) => ({ v: n, text: n, why: `„${n}“ heißt etwas anderes.` }))), a: f.en, tip: 'Das Wort, das am ähnlichsten aussieht, ist nicht immer das richtige.', sol: solFf(f) });
      }
      const m = waehle(R, D.mehrzahl, fix);
      return wahl({ k: 'mehrzahl-wahl', id: m.id, q: 'Welche Mehrzahl ist richtig?', zeig: [en(`one ${m.en}, two ___`, 'wort'), de(m.de)], ton: m.en, options: [m.pl].concat(falscheMehrzahl(m)).map((y) => ({ v: y, text: y, why: y === m.pl ? null : mzWarum(m, y) })), a: m.pl, tip: mzTip(m), sol: solMz(m) });
    }
    if (lv === 3) {
      if (x < 0.5) { const m = waehle(R, D.mehrzahl.filter((y) => y.regel !== 's' && y.regel !== 'gleich'), fix); return legen(R, feldMehrzahl(m), 2, { k: 'mehrzahl-legen', id: m.id, q: 'Lege die Mehrzahl. Zwei Buchstaben bleiben übrig.', zeig: [en(`one ${m.en}, two …`, 'wort'), de(m.de)], tonSol: `one ${m.en}, two ${m.pl}`, tip: mzTip(m), sol: solMz(m) }); }
      const z = waehle(R, schreibNeu, fix);
      return legen(R, feldSchreib(z), 0, { k: 'schreib-legen', id: z.id, q: 'Lege das Wort. Es hat eine schwierige Stelle.', zeig: [de(z.de, 'wort')], tonSol: ohne(z.ex), sol: solSchreib(z) });
    }
    if (lv === 4) {
      if (x < 0.65) {
        const z = waehle(R, schreibNeu, fix);
        return wahl({ k: 'schreibung-wahl', id: z.id, q: `Welche Schreibung ist richtig? Gesucht: „${z.de}“`, options: [z.en].concat(z.falsche).map((y) => ({ v: y, text: y, why: y === z.en ? null : W.schreibfehler(glatt(y), glatt(z.en)).replace('Fast! ', '') })), a: z.en, tonSol: ohne(z.ex), tip: 'Vergleiche die Wörter Buchstabe für Buchstabe. Wo unterscheiden sie sich? Manche Buchstaben hört man nicht.', sol: solSchreib(z) });
      }
      const arten = R.chance(0.5) ? ['s', 'es', 'ies'] : R.chance(0.5) ? ['s', 'ies', 'ves'] : ['s', 'es', 'ves'], a = {}, warum = {};
      const l = R.shuffle([].concat(...arten.map((e) => R.sample(D.mehrzahl.filter((m) => endungVon(m) === e && !m.auch.length), e === 's' ? 3 : 2))));
      l.forEach((m) => { a[m.en] = ENDUNG[endungVon(m)][0]; warum[m.en] = `„${m.en}“ (${m.de}) hängt noch falsch. ${mzTip(m)}`; });
      return fertig({ type: 'e5-words-aeste', k: 'mehrzahl-aeste', q: 'Wie bildet man die Mehrzahl? Hänge jedes Wort an den richtigen Ast.', mitte: 'plural', mitteDe: 'Mehrzahl', aeste: arten.map((e) => ({ v: ENDUNG[e][0], de: ENDUNG[e][1] })), worte: l.map((m) => m.en), a, warum, tip: 'Schau auf das Ende des Worts: y nach Mitlaut, f oder ein Zischlaut (s, x, ch, sh)?', sol: l.map((m) => m.pl).join(', ') + '.' });
    }
    if (lv === 5) {
      if (x < 0.7) {
        const z = waehle(R, D.gleich, fix), r = drin(z.ex);
        return wahl({ k: 'gleichklang', id: z.id, q: 'Welches Wort gehört in die Lücke? Beim Sprechen klingen alle gleich.', zeig: [en(luecke(z.ex)), de(z.exDe)], tonSol: ohne(z.ex), options: [r].concat(z.no).map((y) => ({ v: y, text: y, why: y === r ? null : `„${y}“ klingt genauso, bedeutet aber etwas anderes.` })), a: r, tip: 'Vergleiche mit dem deutschen Satz: Welche Bedeutung brauchst du in der Lücke?', sol: `${z.m} Hier: ${ohne(z.ex)}` });
      }
      const z = waehle(R, D.wechsel, fix), r = drin(z.ex);
      return wahl({ k: 'verwechselt', id: z.id, q: 'Welches Wort passt in den Satz?', zeig: [en(luecke(z.ex)), de(z.exDe)], tonSol: ohne(z.ex), options: [r, { v: z.statt, text: z.statt, why: 'Diese beiden Wörter werden oft verwechselt.' }], a: r, tip: 'Vergleiche genau mit dem deutschen Satz.', sol: `${z.m} Hier: ${ohne(z.ex)}` });
    }
    if (lv === 6) { const m = waehle(R, D.mehrzahl, fix); return tippen({ k: 'mehrzahl-tippen', id: m.id, q: 'Schreibe die Mehrzahl.', zeig: [de(m.de, 'wort')], muster: `one ${m.en}, two {0}`, felder: [feldMehrzahl(m)], tonSol: `one ${m.en}, two ${m.pl}`, tip: mzTip(m), sol: solMz(m) }); }
    if (lv === 7) {
      if (x < 0.5) {
        const f = waehle(R, fr2, fix), falsch = { [f.fr]: `Vorsicht, falscher Freund! „${f.fr}“ heißt „${f.heisst}“.` };
        return tippen({ k: 'freund-tippen', id: f.id, q: 'Ergänze das fehlende Wort. Vorsicht, hier lauert ein falscher Freund.', zeig: [de(markDe(f))], muster: luecke(f.s2, '{0}'), felder: [{ sorte: 'wort', a: f.en, auch: f.auch || [], art: 'n', de: f.de.toLowerCase() === f.fr ? [] : [f.de], falsch, davor: f.s2.split('[')[0] }], tonSol: ohne(f.s2), tip: anfang(f.en), sol: solFf(f) });
      }
      const z = waehle(R, D.schreib, fix);
      return tippen({ k: 'schreib-tippen', id: z.id, q: 'Ergänze das fehlende Wort. Achte auf die schwierige Stelle.', zeig: [de(z.exDe)], muster: luecke(z.ex, '{0}'), felder: [feldSchreib(z, true)], tonSol: ohne(z.ex), tip: anfang(z.en), sol: solSchreib(z) });
    }
    const z = waehle(R, FEHLER, fix);
    return fehlerAufgabe(z.ex, z.falsch, z.feld(), { k: 'fehler', id: z.id, de: z.exDe, q: 'Ein Wort im englischen Satz passt nicht zum deutschen Satz oder ist falsch geschrieben. Tippe es an und verbessere es.', tip: z.tip, tonSol: ohne(z.ex), sol: z.sol });
  }
  /** deutscher Satz mit markiertem Wort (falls es genau so vorkommt) */
  function markDe(f) { const re = new RegExp('(^|[ „])(' + f.de + ')(?=$|[ ,.!?“])', 'i'); return re.test(f.d2) ? f.d2.replace(re, '$1[$2]') : f.d2; }

  /* ======================= Erklärkarten ======================= */
  /** Tafel mit englischen Beispielen: als Bild, damit „Vorlesen“ sie nicht deutsch ausspricht */
  const tafel = (zeilen) => {
    const h = zeilen.length * 30 + 14;
    return `<svg viewBox="0 0 330 ${h}" role="img" aria-label="Beispiele"><rect x="1" y="1" width="328" height="${h - 2}" rx="12" fill="#fff" stroke="#d5d9ea" stroke-width="2"/>` +
      zeilen.map((z, i) => `<text x="12" y="${i * 30 + 27}" font-size="15" font-weight="700" fill="#1c5fa8" font-family="inherit">${z[0]}</text><text x="${z[2] || 172}" y="${i * 30 + 27}" font-size="14" fill="#2b2d42" font-family="inherit">${z[1]}</text>`).join('') + '</svg>';
  };
  const wortKarte = (title, thema, zeilen) => ({ title, text: [`Hier übst du Wörter rund um ${thema}. Lerne ein Wort immer mit seinem Beispielsatz, dann vergisst du es nicht so leicht.`, 'Beim Tippen darfst du den Artikel mitschreiben oder weglassen. Britische und amerikanische Wörter gelten beide.', 'Hat dein Gerät eine englische Stimme, siehst du bei vielen Aufgaben den Knopf „Anhören“.'], pic: tafel(zeilen) });

  const LV = {
    vok: ['ein Wort einem Bild oder einer deutschen Bedeutung zuordnen (vier zur Auswahl)', 'das englische Wort auswählen, fünf Paare zuordnen, ein Wortnetz füllen', 'kurze Wörter aus Buchstaben legen, Wörter an die Äste eines Wortnetzes hängen', 'längere Wörter mit überzähligen Buchstaben legen, eine englische Umschreibung verstehen', 'das fehlende Wort im Satz auswählen oder aus Buchstaben legen', 'Wörter ohne Auswahl frei schreiben', 'das fehlende Wort im Satz frei schreiben, auch schwierige Wörter', 'Wörter nach englischer Umschreibung schreiben, Texte mit drei Lücken ergänzen'],
  };
  W.skills = [
    { id: 'e5-words-zahlen', title: 'Zahlen', icon: '🔢', gen: zahlen, minVariety: 20,
      levels: ['Zahlen bis 20 und Zehner erkennen, zum Beispiel 13 und 30 unterscheiden', 'Zahlen bis 99 lesen, ohne die Ziffern zu vertauschen', 'Zahlwörter bis 99 aus Buchstaben legen', 'Zahlen bis 999 aus Wörtern bauen, Ordnungszahlen bis 20 erkennen', 'Ordnungszahlen bis 31: Kurzform und Schreibung', 'Zahlwörter bis 99 frei schreiben', 'Ordnungszahlen und Zahlen bis 999 frei schreiben, Zahlwörter im Satz lesen', 'kleine englische Sachaufgaben mit mehreren Schritten lösen'],
      card: { title: 'Zahlen auf Englisch', text: ['Im Englischen kommt immer erst der Zehner und dann der Einer. Dazwischen steht ein Bindestrich.', 'Die Zahlen von 13 bis 19 haben eine andere Endung als die Zehner. Nach den Hundertern steht im britischen Englisch noch ein kleines Wort für „und“.', 'Die Ordnungszahlen (der erste, der zweite …) enden meistens auf th. Nur 1, 2 und 3 sind anders.'], pic: tafel([['13 thirteen', '30 thirty'], ['47 forty-seven', '74 seventy-four'], ['305', 'three hundred and five', 60], ['1st first', '2nd second'], ['3rd third', '4th fourth']]) } },
    { id: 'e5-words-zeit', title: 'Uhrzeit und Kalender', icon: '🕰️', gen: zeit, minVariety: 20,
      levels: ['volle und halbe Stunden ablesen, Wochentage und Monate erkennen', 'Viertelstunden ablesen, Reihenfolge der Tage und Monate', 'Tage, Monate und Zeitwörter aus Buchstaben legen', 'Uhrzeiten in Fünf-Minuten-Schritten aus Wörtern bauen', 'deutsche Uhrzeiten übertragen (halb sieben!), at, in oder on wählen', 'Tage, Monate und Zeitwörter frei schreiben, mit großem Anfangsbuchstaben', 'Uhrzeiten und Datum mit Wörtern schreiben', 'Zeitaufgaben mit mehreren Schritten: Dauer, falsch gehende Uhr, Datum über das Monatsende'],
      card: { title: 'Uhrzeit und Kalender', text: ['Bis zur halben Stunde zählt man die Minuten nach der vollen Stunde, danach die Minuten vor der nächsten.', 'Vorsicht bei „halb“: Im Englischen nennt man die Stunde, die schon vorbei ist, im Deutschen die nächste.', 'Wochentage und Monate schreibt man immer groß.'], pic: tafel([['ten past six', '6:10', 200], ['half past six', '6:30 (halb sieben)', 160], ['a quarter to seven', '6:45', 200], ['on Monday, in May, at six', '', 300], ['the third of May', '3. Mai', 200]]) } },
    { id: 'e5-words-menschen', title: 'Familie und Kleidung', icon: '👕', gen: vokabel('menschen'), levels: LV.vok, minVariety: 20, card: wortKarte('Familie und Kleidung', 'Familie, Leute und Kleidung', [['my aunt', 'meine Tante'], ['our neighbour', 'unser Nachbar'], ['these trousers', 'diese Hose'], ['a jumper', 'ein Pullover']]) },
    { id: 'e5-words-haus', title: 'Zuhause und Essen', icon: '🏠', gen: vokabel('haus'), levels: LV.vok, minVariety: 20, card: wortKarte('Zuhause und Essen', 'Räume, Möbel, Essen und Trinken', [['the kitchen', 'die Küche'], ['a wardrobe', 'ein Kleiderschrank'], ['chips', 'Pommes frites'], ['crisps', 'Kartoffelchips']]) },
    { id: 'e5-words-schule', title: 'Schule und Hobbys', icon: '🎒', gen: vokabel('schule'), levels: LV.vok, minVariety: 20, card: wortKarte('Schule und Hobbys', 'Schule, Schulsachen und Hobbys', [['a ruler', 'ein Lineal'], ['my timetable', 'mein Stundenplan'], ['homework', 'Hausaufgaben (ohne s)'], ['swimming', 'Schwimmen']]) },
    { id: 'e5-words-welt', title: 'Tiere und Länder', icon: '🌍', gen: vokabel('welt'), levels: LV.vok, minVariety: 20, card: wortKarte('Tiere und Länder', 'Tiere, Länder und Landkarten', [['a hedgehog', 'ein Igel'], ['an eagle', 'ein Adler'], ['Austria', 'Österreich'], ['Greece – Greek', 'Land – Sprache']]) },
    { id: 'e5-words-paare', title: 'Wörter, die zusammengehören', icon: '🧲', gen: paare, minVariety: 20,
      levels: ['feste Wendungen verstehen', 'das passende Verb im Satz auswählen', 'Wendungen zu einem Verb sammeln und Bedeutungen zuordnen', 'do, make, take und andere Verben unterscheiden, Wendungen aus Wörtern bauen', 'kleine Wörter wie to, for und on ergänzen, Verben im Satz aus Buchstaben legen', 'das Verb zu einer Wendung frei schreiben', 'das Verb im Satz in der richtigen Form schreiben', 'ganze Wendungen im Satz schreiben, falsche Verben finden und verbessern'],
      card: { title: 'Wörter, die zusammengehören', text: ['Manche Wörter gehören im Englischen fest zusammen. Wer sie einzeln aus dem Deutschen übersetzt, nimmt oft das falsche Verb.', 'Lerne deshalb immer die ganze Wendung, nicht nur das einzelne Wort.', 'Im Satz musst du noch auf die Person achten: Bei er, sie und es bekommt das Verb ein s.'], pic: tafel([['do homework', 'Hausaufgaben machen'], ['make a mistake', 'einen Fehler machen'], ['take photos', 'Fotos machen'], ['have fun', 'Spaß haben'], ['She takes photos.', 'mit s bei she']]) } },
    { id: 'e5-words-fallen', title: 'Falsche Freunde und Schreibfallen', icon: '🪤', gen: fallen, minVariety: 20,
      levels: ['falsche Freunde im Satz erkennen', 'das richtige Wort statt des falschen Freundes wählen, die richtige Mehrzahl wählen', 'Mehrzahlformen und schwierige Wörter aus Buchstaben legen', 'die richtige Schreibung erkennen, Mehrzahl nach Regeln ordnen', 'gleich klingende und leicht verwechselte Wörter im Satz unterscheiden', 'die Mehrzahl frei schreiben, auch unregelmäßige', 'schwierige Wörter und falsche Freunde im Satz frei schreiben', 'den Fehler in einem Satz finden und verbessern'],
      card: { title: 'Falsche Freunde und Schreibfallen', text: ['Falsche Freunde sehen aus wie ein deutsches Wort, heißen aber etwas anderes. Prüfe immer, ob die Bedeutung in den Satz passt.', 'Bei der Mehrzahl hängt man meistens ein s an. Nach Zischlauten hängt man „es“ an, y nach einem Mitlaut wird zu ie, und f wird oft zu v. Einige Wörter haben eine ganz eigene Form.', 'Manche Buchstaben schreibt man, hört sie aber nicht.'], pic: tafel([['a gift', 'ein Geschenk (nicht: Gift)', 120], ['a chef', 'ein Koch (nicht: Chef)', 120], ['one baby, two babies', 'y wird ie', 210], ['one knife, two knives', 'f wird v', 210], ['one mouse, two mice', 'eigene Form', 210]]) } },
  ];
})();
