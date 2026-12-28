/* ==========================================================================
   Fehlerfahnder – Aufgaben-Erzeuger (Deutsch 4, Bayern: LehrplanPLUS Jahrgangsstufe 3/4, Rechtschreibung).
   Reine Logik ohne Oberfläche: LT.k4.fehler = { SKILLS, byId, ids, gen, build, solve, check, metric, lint, verify, … }.
   Daten: LT.k4.fd (Wortlisten, fehler-daten.js) und LT.k4.fd.T (Sätze und Texte, fehler-texte.js).

   Zehn Fertigkeiten mit je acht Stufen:
     dk    Doppelte Mitlaute (Selbstlaut kurz: mm, tt …, ck, tz, z nach l/n/r)
     dehn  Lange Selbstlaute (ie, Dehnungs-h, aa/ee/oo)
     abl   Ableiten (ä/äu, b/d/g am Wortende)
     ssz   s, ss oder ß
     gross Groß oder klein? (Nomen, Namen, Satzanfang, Verben als Nomen)
     dass  das oder dass? (mit Ersatzprobe)
     bau   Wortbausteine (ver-/vor-, ent-, -ig/-lich, -ung, -heit/-keit)
     merk  Merkwörter (v, pf, x/chs/ks)
     rede  Wörtliche Rede (Doppelpunkt, Anführungszeichen, Komma, Schlusszeichen)
     text  Fehlerfahnder-Texte (kurze Texte mit gemischten Fehlern)
   Aufgabenarten (k): pick (richtige Schreibweise wählen), gap (Buchstabenkarte in die Lücke), trenn (Silbentrennung wählen),
     falsch (unter mehreren Wörtern das falsch geschriebene finden, ab Stufe 5), fahnd (Fehler-Lupe: verdächtige Wörter antippen, dann die richtige Schreibung wählen), caps (Großgeschriebenes antippen),
     das (das oder dass), rede (richtigen Satz mit wörtlicher Rede wählen).
   Eine Aufgabe: { skill, lv, k, p (nur Zahlen/Texte/Listen, p.lv = Stufe), ui, q, a, tip („So geht’s“, verrät die Lösung nicht), key, … }.
   build(skill, k, p) erzeugt dieselbe Aufgabe aus Art + Parametern (Wiederholung von gestern). solve(task) bestimmt die Lösung UNABHÄNGIG
   vom Erzeuger mit Regelprüfern (nicht mit den Fehlschreibungen der Liste); die Eigenschaftstests vergleichen gen().a mit solve().
   ========================================================================== */
(function () {
  'use strict';
  const LT = window.LT;
  const U = LT.util;
  const K = LT.k4;
  const FD = K.fd;
  const T = FD.T;
  const F = (K.fehler = {});
  const pick = U.pick;
  const shuffle = U.shuffle;
  const chance = U.chance;
  const clampLv = (lv) => U.clamp(Math.round(lv), 1, 8);
  const cap1 = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  const low1 = (s) => s.charAt(0).toLowerCase() + s.slice(1);

  /* ======================= Wortlisten ======================= */
  const byId = new Map();
  const byWord = new Map();
  FD.all.forEach((w) => { byId.set(w.id, w); byWord.set(w.w, w); });
  F.words = byId;
  F.byWord = byWord;

  /** Welche Gruppen gehören zu welcher Fertigkeit, und welche gelten ab welcher Stufe. */
  const GROUPS = {
    dk: ['dk', 'ck', 'tz', 'z'], dehn: ['ie', 'h', 'aa'], abl: ['ae', 'aeu', 'bdg'], ssz: ['ss', 'sz', 's'],
    bau: ['ver', 'ent', 'ig', 'ung', 'heit'], merk: ['v', 'pf', 'x'],
  };
  const AT = {
    dk: [['dk'], ['dk'], ['dk', 'ck'], ['dk', 'ck', 'tz'], ['dk', 'ck', 'tz', 'z'], ['dk', 'ck', 'tz', 'z'], ['dk', 'ck', 'tz', 'z'], ['dk', 'ck', 'tz', 'z']],
    dehn: [['ie'], ['ie'], ['ie', 'h'], ['ie', 'h'], ['ie', 'h', 'aa'], ['ie', 'h', 'aa'], ['ie', 'h', 'aa'], ['ie', 'h', 'aa']],
    abl: [['ae'], ['ae', 'aeu'], ['ae', 'aeu'], ['ae', 'aeu', 'bdg'], ['ae', 'aeu', 'bdg'], ['ae', 'aeu', 'bdg'], ['ae', 'aeu', 'bdg'], ['ae', 'aeu', 'bdg']],
    ssz: [['ss'], ['ss', 'sz'], ['ss', 'sz'], ['ss', 'sz', 's'], ['ss', 'sz', 's'], ['ss', 'sz', 's'], ['ss', 'sz', 's'], ['ss', 'sz', 's']],
    bau: [['ver'], ['ver', 'ig'], ['ver', 'ig'], ['ver', 'ig', 'ung'], ['ver', 'ent', 'ig', 'ung'], ['ver', 'ent', 'ig', 'ung', 'heit'], ['ver', 'ent', 'ig', 'ung', 'heit'], ['ver', 'ent', 'ig', 'ung', 'heit']],
    merk: [['v'], ['v', 'pf'], ['v', 'pf'], ['v', 'pf', 'x'], ['v', 'pf', 'x'], ['v', 'pf', 'x'], ['v', 'pf', 'x'], ['v', 'pf', 'x']],
  };
  /** Wahrscheinlichkeiten der Wortstufen 1–4 je Spielstufe */
  const TIERW = [null, [1, 0, 0, 0], [0.7, 0.3, 0, 0], [0.3, 0.7, 0, 0], [0, 0.6, 0.4, 0], [0, 0.3, 0.6, 0.1], [0, 0.15, 0.5, 0.35], [0, 0.1, 0.4, 0.5], [0, 0.05, 0.3, 0.65]];
  /** … und der Satzstufen (Sätze gibt es weniger, deshalb breiter gestreut); die kurzen Sätze der Stufe 1 kommen ab Spielstufe 4 nicht mehr */
  const SENTW = [null, [0.8, 0.2, 0, 0], [0.5, 0.5, 0, 0], [0.3, 0.5, 0.2, 0], [0, 0.7, 0.3, 0], [0, 0.4, 0.5, 0.1], [0, 0.2, 0.5, 0.3], [0, 0.1, 0.4, 0.5], [0, 0, 0.35, 0.65]];
  /** Glaubwürdige Fehlschreibungen: Ab Stufe 4 fallen Formen weg, die sofort ins Auge springen (Knahl, Kuu, OOr, hihr, Hande, Baume); ab Stufe 5 kommen
      Formen dazu, die an einer anderen Stelle des Wortes danebenliegen (FD.dritte). */
  const SCHRILL = { dk: /^h/, ie: /ih/, h: /uu|^UU$|^(AA|EE|OO)$/, ae: /^a$/i, aeu: /^au$/ };
  const wrongsAt = (w, lv) => {
    const list = lv < 4 || !SCHRILL[w.g] ? w.wrongWords.slice() : w.wrongWords.filter((x, i) => !SCHRILL[w.g].test(w.alts[i]));
    return lv >= 5 ? list.concat(FD.dritte.get(w.w) || []) : list;
  };
  const altsAt = (w, lv) => (lv < 4 || !SCHRILL[w.g] ? w.alts.slice() : w.alts.filter((a) => !SCHRILL[w.g].test(a)));
  F.wrongsAt = wrongsAt;
  const OPTN = [null, 2, 2, 2, 3, 3, 3, 4, 4];
  /** Anzahl versteckter Fehler im Satz/Text */
  function errCount(lv, avail) {
    const n = [0, 1, 1, chance(0.5) ? 2 : 1, 2, 2, chance(0.5) ? 3 : 2, 3, 3][lv];
    return Math.max(1, Math.min(n, avail));
  }
  /** Zufallswahl nach Stufen-Gewichten; gibt es keine passende Stufe, gilt die nächstliegende. */
  function pickTier(items, weights) {
    const have = [1, 2, 3, 4].filter((t) => items.some((x) => x.t === t));
    if (!have.length) return null;
    let sum = 0;
    have.forEach((t) => { sum += weights[t - 1]; });
    if (sum <= 0) { // keine Stufe mit Gewicht: nimm die nächstliegende
      const t = have.reduce((best, x) => { const d = Math.min(...[1, 2, 3, 4].filter((y) => weights[y - 1] > 0).map((y) => Math.abs(y - x))); return !best || d < best.d ? { x, d } : best; }, null).x;
      return pickLeastUsed(items.filter((x) => x.t === t));
    }
    return pickLeastUsed(items.filter((x) => weights[x.t - 1] > 0), weights, items);
  }
  /* Auswahl: Stufengewicht, verteilt auf die Einträge der Stufe (mindestens auf 4, damit ein einzelner Eintrag einer dünnen Stufe nicht fast immer kommt),
     mal 1/(1+Nutzung)²: selten benutzte Einträge werden bevorzugt, auf den oberen Stufen mit wenigen Wörtern und Texten kommen so nicht immer dieselben.
     Der Zähler gilt für die Sitzung und wird ab und zu halbiert. */
  const keyOf = (x) => x.id || x.w || x.src;
  const USED = new Map();
  let usedSum = 0;
  F.resetUsage = () => { USED.clear(); usedSum = 0; };
  function pickLeastUsed(list, weights, all) {
    if (!list.length) return null;
    if (list.length < 2) { bump(list[0]); return list[0]; }
    const cnt = {};
    list.forEach((x) => { cnt[x.t] = (cnt[x.t] || 0) + 1; });
    const w = list.map((x) => { const u = USED.get(keyOf(x)) || 0; const base = weights ? weights[x.t - 1] / Math.max(4, cnt[x.t]) : 1; return base / ((1 + u) * (1 + u)); });
    let r = Math.random() * w.reduce((a, b) => a + b, 0), chosen = list[list.length - 1];
    for (let i = 0; i < list.length; i++) { r -= w[i]; if (r <= 0) { chosen = list[i]; break; } }
    bump(chosen);
    return chosen;
  }
  function bump(x) {
    USED.set(keyOf(x), (USED.get(keyOf(x)) || 0) + 1);
    if (++usedSum > 400) { usedSum = 0; USED.forEach((v, k) => { if (v <= 1) USED.delete(k); else { USED.set(k, v >> 1); usedSum += v >> 1; } }); }
  }

  /* ======================= Erklärungen (Tipp = verrät nichts, Regel = nach dem Lösen) ======================= */
  const own = (w) => !!w.beleg && w.beleg.replace(/-/g, '') === w.w;
  const syl = (w) => (/-/.test(w.beleg) ? w.beleg : '');
  const RULE = {
    dk: (w) => ['Ist der Selbstlaut davor kurz? Suche die Silbengrenze: Gehört der Mitlaut zu beiden Silben, schreibt man ihn doppelt.',
      `Kurzer Selbstlaut, danach ein doppelter Mitlaut: ${w.w}.${syl(w) ? ` Silbengrenze: ${syl(w)}.` : ''}`],
    ck: (w) => ['Ist der Selbstlaut kurz? Dann schreibt man nach ihm nicht k, sondern ck. Es gibt kein „kk“.',
      `Nach kurzem Selbstlaut steht ck, nicht kk: ${w.w}.`],
    tz: (w) => ['Ist der Selbstlaut kurz? Dann schreibt man nach ihm nicht z, sondern tz. Es gibt kein „zz“.',
      `Nach kurzem Selbstlaut steht tz, nicht zz: ${w.w}.${syl(w) ? ` Silben: ${syl(w)}.` : ''}`],
    z: (w) => ['Was steht vor dem z-Laut? Nach l, n und r schreibt man kein „tz“.',
      `Nach l, n oder r steht nur z: ${w.w}.`],
    ie: (w) => ['Das lange i schreibt man meistens als ie. Sprich das Wort deutlich und höre auf den Selbstlaut.',
      `Das lange i schreibt man meistens ie: ${w.w}.${w.beleg ? ` Verwandt: ${w.beleg}.` : ''}`],
    h: (w) => ['Ein langer Selbstlaut hat manchmal ein Dehnungs-h. Suche ein Wort aus der Wortfamilie: Welche Buchstaben bleiben?',
      `Dieses Wort hat ein Dehnungs-h: ${w.w}.${w.beleg ? ` Wortfamilie: ${w.beleg}.` : ''} Das h merkt man sich.`],
    aa: () => ['Doppelte Selbstlaute (aa, ee, oo) gibt es nur in wenigen Wörtern. Es sind Merkwörter.',
      'Ein Merkwort mit doppeltem Selbstlaut.'],
    ae: (w) => ['Suche ein verwandtes Wort mit a. Gibt es eines, schreibt man ä. Die anderen Buchstaben des Wortstamms bleiben gleich.',
      `${w.beleg ? `${w.beleg} – ${w.w}: ` : ''}Es gibt ein verwandtes Wort mit a, darum schreibt man ä.`],
    aeu: (w) => ['Suche ein verwandtes Wort mit au. Gibt es eines, schreibt man äu. Die anderen Buchstaben des Wortstamms bleiben gleich.',
      `${w.beleg ? `${w.beleg} – ${w.w}: ` : ''}Es gibt ein verwandtes Wort mit au, darum schreibt man äu.`],
    bdg: (w) => ['Verlängere das Wort (Mehrzahl oder Grundform) und höre genau hin: Welchen Laut hörst du am Ende des Wortstamms?',
      `Verlängere: ${w.beleg}. Du hörst ${w.frag}, darum schreibt man ${w.frag}: ${w.w}.`],
    ss: (w) => ['Ist der Selbstlaut kurz? Dann steht danach oft ss.',
      `Kurzer Selbstlaut, darum ss: ${w.w}.${syl(w) ? ` Silben: ${syl(w)}.` : ''}`],
    sz: (w) => ['Ist der Selbstlaut lang oder ein Zwielaut (au, ei, eu)? Dann kommt es auf das s an: Verlängere das Wort. Klingt das s scharf, steht ß. Klingt es weich und summend, steht ein einfaches s.',
      `Langer Selbstlaut oder Zwielaut, und das s klingt scharf: darum ß, nicht ss: ${w.w}.${w.beleg && w.beleg.replace(/-/g, '') !== w.w ? ` Zur Probe verlängert: ${w.beleg.replace(/-/g, '')}.` : ''}`],
    s: (w) => ['Hörst du ein weiches, summendes s (wie in „Hase“)? Verlängere das Wort, wenn du unsicher bist.',
      `Beim Verlängern klingt das s weich und summend, darum ein einfaches s: ${w.w}.${w.beleg && !/-/.test(w.beleg) ? ` Verlängert: ${w.beleg}.` : ''}`],
    ver: (w) => ['Denke an den Wortbaustein am Anfang. Wie schreibt man ihn immer?',
      `Die Wortbausteine ver- und vor- schreibt man immer mit v: ${w.w}.`],
    ent: (w) => ['Erkenne den Wortbaustein am Anfang des Wortes.',
      `Der Wortbaustein heißt ent- (mit t): ${w.w}.`],
    ig: (w) => (w.frag === 'lich'
      ? ['Erkenne den Wortbaustein am Ende des Wortes.', `Der Wortbaustein heißt -lich${w.beleg ? ` (${w.beleg} → ${w.w})` : ''}: ${w.w}.`]
      : w.frag === 'ig'
        ? ['Verlängere das Wort und höre genau hin: Wie klingt das Ende?', `Verlängere: ${w.beleg || w.w + 'e'}. Du hörst g, darum -ig: ${w.w}.`]
        : ['Dieses Wort ist ein Merkwort. Verlängere es und höre genau hin.', `Merkwort mit -ich: ${w.w}${w.beleg ? ` (${w.beleg})` : ''}.`]),
    ung: (w) => ['Das Nomen wurde aus einem Verb gebildet. Welchen Baustein hängt man an?',
      `Aus dem Verb „${w.beleg}“ wird das Nomen ${w.w}: Der Baustein heißt -ung.`],
    heit: (w) => ['Wähle zwischen -heit und -keit. Nach -ig, -lich, -bar und -sam steht -keit, sonst meistens -heit.',
      `${w.w}${w.beleg ? ` (von „${w.beleg}“)` : ''}: ${w.frag === 'keit' ? 'Nach -ig, -lich, -bar, -sam steht -keit.' : 'Hier steht -heit.'}`],
    v: (w) => ['Manche Wörter schreibt man mit v, obwohl man f oder w spricht. Es sind Merkwörter.',
      `Merkwort mit v: ${w.w}.`],
    pf: (w) => ['Hörst du „pf“? Dann schreibt man beide Buchstaben. Meistens hilft ein Blick auf die Mehrzahl.',
      `Merkwort mit pf: ${w.w}.${w.beleg ? ` Mehrzahl oder verwandtes Wort: ${w.beleg}.` : ''}`],
    x: (w) => ['Den Laut „ks“ kann man als x, chs, ks oder cks schreiben. Das sind Merkwörter.',
      `Merkwort: ${w.w}${w.beleg ? ` (${w.beleg})` : ''}.`],
  };
  const MARK_RULE = {
    g: (r) => ['Nomen schreibt man groß. Probiere, ob „der, die, das“ davor passt.', `„${r}“ ist ein Nomen, darum schreibt man es groß.`],
    k: (r) => ['Verben und Adjektive schreibt man klein, auch mitten im Satz.', `„${r}“ ist hier ein Verb oder Adjektiv, darum schreibt man es klein.`],
    d: (r) => (/^dass$/i.test(r)
      ? ['Mache die Ersatzprobe: Kannst du „dieses“, „jenes“ oder „welches“ einsetzen? Dann ist es das. Wenn nicht: dass.', 'Hier passt „dieses“ nicht: Das Bindewort „dass“ leitet einen Nebensatz ein.']
      : ['Mache die Ersatzprobe: Kannst du „dieses“, „jenes“ oder „welches“ einsetzen? Dann ist es das. Wenn nicht: dass.', 'Hier passt „dieses“ oder „welches“: Es ist das Wort „das“ (Artikel oder Pronomen).']),
  };
  const GROUP_TITLE = {
    dk: 'doppelter Mitlaut', ck: 'ck', tz: 'tz', z: 'z nach l, n, r', ie: 'langes i', h: 'Dehnungs-h', aa: 'doppelter Selbstlaut', ae: 'ä oder e', aeu: 'äu oder eu',
    bdg: 'b, d, g am Ende', ss: 'ss', sz: 'ß', s: 's', ver: 'ver-/vor-', ent: 'ent-', ig: '-ig, -lich', ung: '-ung', heit: '-heit/-keit', v: 'v', pf: 'pf', x: 'x, chs, ks',
  };
  F.GROUP_TITLE = GROUP_TITLE;
  const wordRule = (w) => RULE[w.g](w);
  /** Steckt der Fehler der Form f nicht an der Übungsstelle (FD.dritte: Tierartzt, gnurren)? Dann erklärt die Übungsregel ihn nicht. */
  const daneben = (w, f) => (FD.dritte.get(w.w) || []).indexOf(f) >= 0;
  F.daneben = daneben;
  const einfach = (s) => s.replace(/([a-z])\1/g, '$1');
  /** [Tipp, Erklärung] zu genau dieser Fehlform: Übungsregel oder die Stelle, an der sie abweicht */
  function formRule(w, f) {
    if (!daneben(w, f)) return wordRule(w);
    const g = w.w;
    let a = 0, b = 0;
    while (a < g.length && a < f.length && g[a] === f[a]) a++;
    while (b < g.length - a && b < f.length - a && g[g.length - 1 - b] === f[f.length - 1 - b]) b++;
    const soll = g.slice(a, g.length - b), ist = f.slice(a, f.length - b), stelle = g.slice(Math.max(0, a - 2), g.length - Math.max(0, b - 1));
    const grund = einfach(g) === einfach(f) && soll && ist ? 'Der falsche Mitlaut ist verdoppelt.'
      : !soll ? `„${ist}“ ist zu viel.` : !ist ? `„${soll}“ fehlt.` : `Dort steht „${soll}“, nicht „${ist}“.`;
    return ['Vergleiche jeden Buchstaben, nicht nur die Stelle, die du gerade übst. Sprich das Wort dabei langsam mit.', `Richtig ist ${g}. Achte auf die Stelle „${stelle}“: ${grund}`];
  }
  F.formRule = formRule;

  /* ======================= Sätze und Texte zerlegen ======================= */
  /** Quelle „Der {Hund} {liegt}.“ → Wörter; Marken: { kind: w|g|k|d, right, e } */
  function parseSource(src) {
    return src.split(' ').map((tok) => {
      const m = /^([^{]*)\{([^}]+)\}(.*)$/.exec(tok);
      if (!m) return { pre: '', core: tok, post: '', mark: null };
      const x = m[2], mm = /^([gkd]):([^|]+)(?:\|(.+))?$/.exec(x);
      const mark = mm ? { kind: mm[1], right: mm[2], e: mm[3] || '' } : { kind: 'w', right: x, e: '' };
      return { pre: m[1], core: mark.right, post: m[3], mark };
    });
  }
  const SOURCES = {}; // key → Liste { id, t, src, toks, marks }
  const addSources = (key, list) => {
    SOURCES[key] = list.map(([t, src], i) => {
      const toks = parseSource(src);
      const marks = [];
      toks.forEach((x, ti) => { if (x.mark) marks.push(ti); });
      return { id: key + ':' + i, t, src, toks, marks };
    });
  };
  Object.keys(T.SENT).forEach((k) => addSources(k, T.SENT[k]));
  addSources('text', T.TEXT);
  F.sources = SOURCES;
  const srcById = (id) => { const [k, i] = String(id).split(':'); return SOURCES[k] && SOURCES[k][Number(i)]; };

  /** Fehlschreibungen und Auswahl für eine Marke: [{ right, wrongs[] }] */
  function markForms(x, lv) {
    const m = x.mark;
    if (m.kind === 'w') {
      const w = byWord.get(m.right);
      return { right: w.w, wrongs: wrongsAt(w, lv), word: w };
    }
    if (m.kind === 'g') return { right: m.right, wrongs: [low1(m.right)] };
    if (m.kind === 'k') return { right: m.right, wrongs: [cap1(m.right)] };
    const up = /^[A-ZÄÖÜ]/.test(m.right), isDass = /^dass$/i.test(m.right);
    return { right: m.right, wrongs: [up ? (isDass ? 'Das' : 'Dass') : (isDass ? 'das' : 'dass')] };
  }
  const markRule = (x, forms, shown) => (x.mark.kind === 'w' ? formRule(forms.word, shown) : MARK_RULE[x.mark.kind](x.mark.right));
  const tagOf = (x) => (x.mark.kind === 'w' ? byWord.get(x.mark.right).g : x.mark.kind);

  /** Baut eine Fahnd-Aufgabe. errs: [[Tokenindex, gezeigte Fehlschreibung, [Auswahl in Reihenfolge]]] */
  function makeFahnd(skill, lv, src, errs) {
    const errAt = new Map(errs.map((e) => [e[0], e]));
    const toks = src.toks.map((x, ti) => {
      const out = { pre: x.pre, post: x.post, core: x.core, i: ti };
      if (x.mark && !errAt.has(ti)) out.fixed = true; // markiertes Wort, hier ohne Fehler
      return out;
    });
    const list = [];
    errs.forEach(([ti, shown, opts]) => {
      const x = src.toks[ti], f = markForms(x, lv);
      const [tip, rule] = markRule(x, f, shown);
      toks[ti].core = shown;
      toks[ti].err = list.length;
      list.push({ ti, right: f.right, shown, opts: opts.slice(), tag: tagOf(x), tip, rule, kind: x.mark.kind });
    });
    const n = errs.length;
    const p = { lv, s: src.id, e: errs.map(([ti, shown, opts]) => [ti, shown, opts.slice()]) };
    return {
      skill, lv, k: 'fahnd', p, ui: 'fahnd', key: skill,
      // ab Stufe 6 bleibt offen, wie viele Fehler es sind
      q: lv >= 6 ? 'Im Text sind Fehler versteckt. Finde sie alle mit der Lupe.' : n === 1 ? 'Hier ist ein Fehler versteckt. Finde ihn mit der Lupe.' : `Hier sind ${n} Fehler versteckt. Finde sie mit der Lupe.`,
      a: list.map((e) => e.ti).sort((x, y) => x - y), toks, errs: list, n,
      tip: 'Tippe auf ein Wort, das dir falsch vorkommt. Bei einem richtigen Wort passiert nichts Schlimmes. Lies Wort für Wort und denke an die Regeln.',
      speak: src.toks.map((x) => x.core).join(' '),
    };
  }
  function genFahnd(skill, lv, key) {
    const taugt = (s) => s.marks.filter((ti) => markForms(s.toks[ti], lv).wrongs.length); // Stellen mit glaubwürdiger Fehlschreibung
    const pool = SOURCES[key].filter((s) => taugt(s).length >= (lv >= 6 ? 2 : 1)); // „Fehler“ in der Mehrzahl: ab Stufe 6 mindestens zwei
    const src = pickTier(pool, SENTW[lv]) || pick(pool);
    const marks = taugt(src), n = errCount(lv, marks.length);
    const chosen = shuffle(marks).slice(0, n);
    const errs = chosen.map((ti) => {
      const f = markForms(src.toks[ti], lv);
      const shown = pick(f.wrongs);
      const nopt = Math.min(OPTN[lv], 1 + f.wrongs.length);
      const others = shuffle(f.wrongs.filter((x) => x !== shown)).slice(0, nopt - 2);
      return [ti, shown, shuffle([f.right, shown, ...others])];
    });
    return makeFahnd(skill, lv, src, errs);
  }

  /* ======================= Wort-Aufgaben (pick, gap, trenn) ======================= */
  function poolFor(skill, lv) {
    const gs = AT[skill][lv - 1];
    return FD.all.filter((w) => gs.indexOf(w.g) >= 0 && wrongsAt(w, lv).length);
  }
  /** Für die Auswahl „Welche Schreibweise ist richtig?“: nur Formen, die der Regel im Tipp widersprechen */
  const pickWrongs = (w, lv) => wrongsAt(w, lv).filter((o) => !(OK[w.g](o, w) && F.stammRegel(o, w)));
  const optsOf = (w, lv) => {
    const f = pickWrongs(w, lv), n = Math.min(OPTN[lv], 1 + f.length);
    return shuffle([w.w, ...shuffle(f).slice(0, n - 1)]);
  };
  const cardsOf = (w, lv) => {
    const f = altsAt(w, lv), n = Math.min(OPTN[lv], 1 + f.length);
    return shuffle([w.frag, ...shuffle(f).slice(0, n - 1)]);
  };
  function makePick(skill, lv, w, opts) {
    const [tip, rule] = wordRule(w);
    return {
      skill, lv, k: 'pick', p: { lv, w: w.id, o: opts.slice() }, ui: 'pick', key: skill,
      q: 'Welche Schreibweise ist richtig?', a: w.w, opts: opts.slice(), word: w.id, tag: w.g, rule, tip,
      speak: 'Welche Schreibweise ist richtig?',
    };
  }
  /** Unter drei oder vier Wörtern das falsch geschriebene finden (p.f = gezeigte Fehlschreibung, p.o = alle Wörter der Reihe nach) */
  function makeFalsch(skill, lv, w, f, opts) {
    const [tip, rule] = formRule(w, f);
    return {
      skill, lv, k: 'falsch', p: { lv, w: w.id, f, o: opts.slice() }, ui: 'pick', key: skill,
      q: 'Welches Wort ist falsch geschrieben?', a: f, opts: opts.slice(), word: w.id, full: w.w, tag: w.g, rule: `Falsch war „${f}“. ${rule}`, tip: `Prüfe jedes Wort einzeln. ${tip}`,
      speak: 'Welches Wort ist falsch geschrieben?',
    };
  }
  function genFalsch(skill, lv, w) {
    // die übrigen Wörter kommen aus derselben Rechtschreibgruppe, dann passt die Regel im Tipp zu allen
    const rest = shuffle(poolFor(skill, lv).filter((x) => x.g === w.g && x.w !== w.w && x.t > 1)).slice(0, OPTN[lv] - 1).map((x) => x.w);
    const f = pick(wrongsAt(w, lv));
    return makeFalsch(skill, lv, w, f, shuffle([f, ...rest]));
  }
  function makeGap(skill, lv, w, cards) {
    const [tip, rule] = wordRule(w);
    return {
      skill, lv, k: 'gap', p: { lv, w: w.id, o: cards.slice() }, ui: 'gap', key: skill,
      q: 'Welche Buchstaben gehören in die Lücke?', a: w.frag, cards: cards.slice(), pre: w.pre, suf: w.suf, word: w.id, full: w.w, tag: w.g, rule, tip,
      speak: 'Welche Buchstaben gehören in die Lücke?',
    };
  }

  /* ---- Silbentrennung ---- */
  const VOWELS = 'aeiouäöüy';
  const isV = (c) => !!c && VOWELS.indexOf(c.toLowerCase()) >= 0;
  /** Eignung für „trenn“: Silbenform des Wortes selbst, ck bleibt unbeachtet (Trennung von ck nicht im Spiel) */
  const trennOk = (w) => own(w) && /-/.test(w.beleg) && w.g !== 'ck' && ['dk', 'tz', 'z', 'ss', 'sz', 's'].indexOf(w.g) >= 0 && !/ck/.test(w.w);
  /** Stelle der Silbengrenze, die das Spiel prüft (Index im Wort ohne Trennstriche): zwischen den doppelten Mitlauten, nach n vor z, nach t vor z, sonst vor dem Mitlaut */
  function focusCut(w) {
    const bare = w.w, parts = w.beleg.split('-');
    let pos = 0; const cuts = [];
    parts.slice(0, -1).forEach((p) => { pos += p.length; cuts.push(pos); });
    const f = cuts.find((c) => {
      const a = bare[c - 1], b = bare[c];
      if (w.g === 'dk' || w.g === 'ss') return a && b && a.toLowerCase() === b.toLowerCase() && !isV(a);
      if (w.g === 'tz') return a === 't' && b === 'z';
      if (w.g === 'z') return a !== undefined && b === 'z' && !isV(a);
      return !isV(b) && isV(a);
    });
    return f === undefined ? null : { cut: f, cuts };
  }
  const hyph = (bare, cuts) => { let s = '', last = 0; cuts.slice().sort((a, b) => a - b).forEach((c) => { s += bare.slice(last, c) + '-'; last = c; }); return s + bare.slice(last); };
  function trennOptions(w, lv) {
    const fc = focusCut(w);
    if (!fc) return null;
    const bare = w.w, others = fc.cuts.filter((c) => c !== fc.cut);
    const wrongs = [];
    [fc.cut - 1, fc.cut + 1].forEach((c) => { if (c > 0 && c < bare.length && others.indexOf(c) < 0) wrongs.push(hyph(bare, others.concat([c]))); });
    if (!wrongs.length) return null;
    const n = Math.min(lv <= 3 ? 2 : 3, 1 + wrongs.length);
    return shuffle([w.beleg, ...shuffle(wrongs).slice(0, n - 1)]);
  }
  function makeTrenn(skill, lv, w, opts) {
    return {
      skill, lv, k: 'trenn', p: { lv, w: w.id, o: opts.slice() }, ui: 'pick', key: skill,
      q: `Wie trennt man „${w.w}“ am Zeilenende?`, a: w.beleg, opts: opts.slice(), word: w.id, tag: 'trenn',
      tip: 'Suche die Silbengrenze: Sprich das Wort langsam. Zwei gleiche Mitlaute werden getrennt; ein einzelner Mitlaut kommt zur nächsten Silbe.',
      rule: `Silben: ${w.beleg}. Doppelte Mitlaute trennt man in der Mitte, tz trennt man zwischen t und z, ein einzelner Mitlaut zwischen Selbstlauten kommt zur nächsten Silbe.`,
      speak: `Wie trennt man ${w.w} am Zeilenende?`,
    };
  }
  /** Ist die Silbentrennung „h“ (Trennstriche in einem Wort) regelgerecht? (unabhängig von der Liste; ck wird nicht geprüft) */
  F.trennRegel = function (h) {
    const parts = h.split('-');
    if (parts.length < 2 || parts.some((p) => !p)) return false;
    for (let i = 0; i < parts.length - 1; i++) {
      const a = parts[i].slice(-1), b = parts[i + 1].charAt(0);
      if (isV(b) && !isV(a) && a !== '') return false; // Mitlaut + Strich + Selbstlaut: der Mitlaut gehört zur nächsten Silbe
      if (a === 'c' && b === 'k') return false;
      if (isV(a) && isV(b) && /^(ie|ei|au|eu|äu|ai|aa|ee|oo)$/i.test(a + b)) return false; // Zwielaut und ie nie trennen
      // zwei Mitlaute nach dem Strich: nur erlaubt, wenn sie zusammen eine Silbe beginnen können (Her-zog, tan-zen, aber nicht He-rzog)
      const next = parts[i + 1].toLowerCase();
      if (/^[bcdfghjklmnpqrstvwxzß][bcdfghjklmnpqrstvwxzß]/.test(next) && !/^(bl|br|ch|ck|dr|fl|fr|gl|gr|kl|kn|kr|pf|ph|pl|pr|qu|sc|sp|st|tr|zw)/.test(next)) return false;
    }
    const bare = parts.join('');
    // gleiche Mitlaute vor einem Selbstlaut werden getrennt (Kan-ne, aber Fass, Pass-wort); tz trennt zwischen t und z
    const cuts = [];
    parts.reduce((acc, p) => { acc += p.length; cuts.push(acc); return acc; }, 0);
    for (let i = 1; i < bare.length; i++) {
      const a = bare[i - 1], b = bare[i], c = bare[i + 1];
      const cut = cuts.indexOf(i) >= 0;
      if (!isV(a) && a.toLowerCase() === b.toLowerCase() && /[a-zäöü]/i.test(a)) {
        if (isV(c) && !cut) return false;
        if (!isV(c) && cut) return false;
      }
      if (a === 't' && b === 'z' && isV(c) && !cut) return false;
    }
    return true;
  };

  function genWord(skill, lv) {
    const w = pickTier(poolFor(skill, lv), TIERW[lv]);
    return w;
  }
  const KINDW = {
    1: { pick: 0.5, gap: 0.5 },
    2: { pick: 0.4, gap: 0.4, fahnd: 0.2 },
    3: { pick: 0.25, gap: 0.25, fahnd: 0.3, trenn: 0.2 },
    4: { pick: 0.2, gap: 0.2, fahnd: 0.4, trenn: 0.2 },
    5: { pick: 0.2, gap: 0.15, fahnd: 0.5, trenn: 0.15 },
    6: { pick: 0.2, gap: 0.1, fahnd: 0.6, trenn: 0.1 },
    7: { pick: 0.2, gap: 0.1, fahnd: 0.6, trenn: 0.1 },
    8: { pick: 0.2, gap: 0.1, fahnd: 0.6, trenn: 0.1 },
  };
  function weighted(map) {
    const ks = Object.keys(map); let sum = 0; ks.forEach((k) => { sum += map[k]; });
    let r = Math.random() * sum;
    for (const k of ks) { r -= map[k]; if (r <= 0) return k; }
    return ks[ks.length - 1];
  }
  function genWordSkill(skill, lv) {
    const hasTrenn = ['dk', 'ssz'].indexOf(skill) >= 0;
    const kw = Object.assign({}, KINDW[lv]);
    if (!hasTrenn) { kw.pick = (kw.pick || 0) + (kw.trenn || 0) * 0.5; kw.gap = (kw.gap || 0) + (kw.trenn || 0) * 0.5; delete kw.trenn; }
    const k = weighted(kw);
    if (k === 'fahnd') return genFahnd(skill, lv, skill);
    if (k === 'trenn') {
      for (let i = 0; i < 30; i++) {
        const pool = poolFor(skill, lv).filter(trennOk);
        const w = pickTier(pool, TIERW[lv]);
        if (!w) break;
        const o = trennOptions(w, lv);
        if (o) return makeTrenn(skill, lv, w, o);
      }
      return makePick(skill, lv, genWord(skill, lv), []);
    }
    const w = genWord(skill, lv);
    // ab Stufe 5 immer mindestens drei Möglichkeiten: Gibt es nur eine glaubwürdige Fehlschreibung, ist das falsche Wort unter mehreren zu finden
    if (lv >= 5 && ((k === 'gap' ? altsAt(w, lv) : pickWrongs(w, lv)).length < 2 || chance(0.25))) return genFalsch(skill, lv, w);
    if (k === 'gap') return makeGap(skill, lv, w, cardsOf(w, lv));
    return makePick(skill, lv, w, optsOf(w, lv));
  }

  /* ======================= Groß oder klein ======================= */
  const GROSS = T.GROSS.map(([t, s, ab], i) => {
    const toks = s.split(' ').map((x) => x.match(/^([„“"(]*)(.+?)([.,:;!?“”")]*)$/).slice(1, 4));
    return { id: 'gross:' + i, t, ab: ab || 1, src: s, toks: toks.map(([pre, core, post]) => ({ pre, core, post })) };
  });
  F.gross = GROSS;
  function makeCaps(skill, lv, g) {
    const toks = g.toks.map((x, i) => ({ i, pre: x.pre, core: low1(x.core), post: x.post }));
    const a = g.toks.map((x, i) => (/^[A-ZÄÖÜ]/.test(x.core) ? i : -1)).filter((i) => i >= 0);
    return {
      skill, lv, k: 'caps', p: { lv, s: g.id }, ui: 'caps', key: skill,
      q: lv >= 5 ? 'Tippe alle Wörter an, die großgeschrieben werden.' : `Tippe alle Wörter an, die großgeschrieben werden (${a.length}).`, // ab Stufe 5 ohne Anzahl
      a, toks, n: a.length,
      tip: lv >= 7 ? 'Prüfe jedes Wort: Satzanfang, Name oder Nomen? Nach „das“, „beim“, „zum“, „etwas“, „nichts“ oder „viel“ können auch Verben und Adjektive zu Nomen werden. Tageszeiten nach „heute“ oder „gestern“ sind Nomen.'
        : lv >= 5 ? 'Prüfe jedes Wort: Satzanfang, Name oder Nomen? Nomen erkennst du am Artikel. Nach „das“, „beim“, „zum“ oder „nach dem“ kann auch ein Verb zum Nomen werden.'
          : 'Nomen erkennst du am Artikel: der, die, das. Namen und das erste Wort im Satz schreibt man auch groß. Verben und Adjektive bleiben klein.',
      merk: lv >= 5 ? 'Groß schreibt man Satzanfänge, Namen und Nomen, auch Verben und Adjektive, die als Nomen gebraucht werden (das Laufen, etwas Neues).' : 'Nomen, Namen und der Satzanfang werden großgeschrieben.',
      rule: g.src, speak: g.toks.map((x) => x.core).join(' '),
    };
  }
  function genCaps(skill, lv) { return makeCaps(skill, lv, pickTier(GROSS.filter((g) => g.ab <= lv), SENTW[lv])); }

  /* ======================= das oder dass ======================= */
  const DASS = T.DASS.map(([t, s], i) => {
    const m = /^(.*)\[([^\]|]+)(?:\|([^\]]+))?\](.*)$/.exec(s);
    return { id: 'dass:' + i, t, src: s, before: m[1], right: m[2], e: m[3] || '', after: m[4] };
  });
  F.dass = DASS;
  function makeDas(skill, lv, d) {
    const up = /^[A-ZÄÖÜ]/.test(d.right), isDass = /^dass$/i.test(d.right);
    const opts = up ? ['Das', 'Dass'] : ['das', 'dass'];
    const ep = isDass ? (up ? 'Dieses' : 'dieses') : (up ? cap1(d.e) : d.e);
    return {
      skill, lv, k: 'das', p: { lv, s: d.id }, ui: 'das', key: skill,
      q: 'Das oder dass? Setze das richtige Wort ein.', a: d.right, opts, before: d.before, after: d.after,
      ep: d.before + ep + d.after, epWord: ep,
      tip: 'Mache die Ersatzprobe: Kannst du „dieses“, „jenes“ oder „welches“ einsetzen? Dann schreibt man das. Passt keines davon, schreibt man dass.',
      rule: isDass ? 'Hier passt „dieses“ nicht. „dass“ ist ein Bindewort und leitet einen Nebensatz ein (nach einem Komma).' : `Hier passt „${d.e}“: Es ist das Wort „das“ (Artikel oder Pronomen).`,
      speak: (d.before + 'wie' + d.after).replace(/\s+/g, ' '),
    };
  }
  function genDas(skill, lv) { return makeDas(skill, lv, pickTier(DASS, SENTW[lv])); }

  /* ======================= Wörtliche Rede ======================= */
  const REDE = T.REDE.map(([t, who, verb, text, end], i) => ({ id: 'rede:' + i, t, who, verb, text, end }));
  F.rede = REDE;
  const LQ = '„', RQ = '“';
  /** Sprecher hinter dem Redeverb: Artikel klein („ruft der Trainer“), Namen bleiben groß */
  const whoPost = (who) => (/^(Der|Die|Das) /.test(who) ? low1(who) : who);
  /** Richtig geschriebene Sätze: vorangestellt / nachgestellt */
  const redeRight = (r, pos) => (pos === 'v'
    ? `${r.who} ${r.verb}: ${LQ}${r.text}${r.end}${RQ}`
    : `${LQ}${r.text}${r.end === '.' ? '' : r.end}${RQ}, ${r.verb} ${whoPost(r.who)}.`);
  /** Typische Fehler (jeweils eine eindeutige Regelverletzung), nach Auffälligkeit sortiert */
  function redeWrongs(r, pos) {
    const t = r.text, e = r.end, W = r.who, V = r.verb;
    if (pos === 'v') {
      return [
        `${W} ${V} ${LQ}${t}${e}${RQ}`, // Doppelpunkt fehlt
        `${W} ${V}: ${LQ}${t}${RQ}${e}`, // Schlusszeichen außerhalb
        `${W} ${V}: ${t}${e}`, // keine Anführungszeichen
        `${W} ${V}: ${LQ}${low1(t)}${e}${RQ}`, // kleiner Anfang
        `${W} ${V}: ${LQ}${t}${RQ}`, // Schlusszeichen fehlt
      ];
    }
    const w = whoPost(W), inner = e === '.' ? '' : e;
    return [
      e === '.' ? `${LQ}${t}.${RQ}, ${V} ${w}.` : `${LQ}${t}${RQ}${e}, ${V} ${w}.`, // Punkt vor dem Komma / Zeichen hinter den Anführungszeichen
      `${LQ}${t}${inner}${RQ} ${V} ${w}.`, // Komma fehlt
      `${LQ}${t}${inner},${RQ} ${V} ${w}.`, // Komma innen
      `${LQ}${t}${inner}${RQ}, ${V} ${w}`, // Schlusspunkt fehlt
      `${LQ}${t}${inner}${RQ}, ${cap1(V)} ${w}.`, // Redebegleiter groß
    ];
  }
  /** Regelprüfer für wörtliche Rede (unabhängig vom Erzeuger): → true, wenn der Satz richtig ist */
  F.redeRegel = function (s) {
    const strict = (txt) => /^[A-ZÄÖÜ]/.test(txt) && !/\s{2,}/.test(txt);
    let m = /^(.+?) ([a-zäöüß]+): „([^„“]+?)([.!?])“$/.exec(s); // vorangestellt
    if (m) return strict(m[3]) && /^[A-ZÄÖÜ]/.test(m[1]);
    m = /^„([^„“]+?)([!?]?)“, ([a-zäöüß]+) (.+)\.$/.exec(s); // nachgestellt
    if (m) {
      if (/[.,!?:;]$/.test(m[1])) return false;
      // Aussagesatz: innen kein Zeichen; Frage/Ausruf: innen ? oder !
      return strict(m[1]);
    }
    return false;
  };
  function makeRede(skill, lv, r, pos, opts) {
    return {
      skill, lv, k: 'rede', p: { lv, s: r.id, pos, o: opts.slice() }, ui: 'pick', key: skill,
      q: 'Welcher Satz ist richtig geschrieben?', a: redeRight(r, pos), opts: opts.slice(), pos, tag: 'rede',
      tip: pos === 'v'
        ? 'Steht der Begleitsatz vorn, folgt ein Doppelpunkt. Die Rede steht zwischen Anführungszeichen; das Schlusszeichen kommt vor die Anführungszeichen oben.'
        : 'Steht der Begleitsatz hinten, steht nach der Rede ein Komma, aber nur nach den Anführungszeichen. Ein Punkt innen fällt weg; ? und ! bleiben.',
      rule: pos === 'v' ? 'Begleitsatz vorn: Doppelpunkt, dann „Rede“ mit Schlusszeichen vor den Anführungszeichen oben.' : 'Begleitsatz hinten: „Rede“ ohne Punkt, danach Komma, dann der Begleitsatz. Fragezeichen und Ausrufezeichen bleiben.',
      speak: 'Welcher Satz ist richtig geschrieben?',
    };
  }
  function genRede(skill, lv) {
    const r = pickTier(REDE, SENTW[lv]);
    const pos = lv <= 2 ? 'v' : lv <= 4 ? 'n' : chance(0.5) ? 'v' : 'n';
    const right = redeRight(r, pos);
    const wr = redeWrongs(r, pos).filter((x, i, a) => x !== right && a.indexOf(x) === i);
    const n = Math.min(OPTN[lv], 1 + wr.length);
    return makeRede(skill, lv, r, pos, shuffle([right, ...shuffle(wr).slice(0, n - 1)]));
  }

  /* ======================= Fertigkeiten ======================= */
  const SKILLS = [];
  const def = (s) => { SKILLS.push(s); return s; };
  def({
    id: 'dk', title: 'Doppelte Mitlaute', icon: '🔁',
    levels: [
      'Stufe 1: Wörter mit mm, nn, ll, tt, pp (Auswahl aus zwei Schreibungen, Lücke mit Buchstabenkarten)',
      'Stufe 2: mehr Wörter mit doppeltem Mitlaut, erste Sätze mit einem versteckten Fehler',
      'Stufe 3: dazu ck; Silbentrennung (Kan-ne)',
      'Stufe 4: dazu tz; Sätze mit zwei Fehlern',
      'Stufe 5: dazu z nach l, n, r (Konzert, Glanz); unter drei Wörtern das falsch geschriebene finden',
      'Stufe 6: Fehlerfahndung in Sätzen, die Zahl der Fehler wird nicht verraten',
      'Stufe 7: lange und zusammengesetzte Wörter, kaum Hilfen',
      'Stufe 8: schwierigste Wörter und Sätze, unter vier Wörtern das falsche finden',
    ],
  });
  def({
    id: 'dehn', title: 'Lange Selbstlaute', icon: '🎶',
    levels: [
      'Stufe 1: Wörter mit ie (Tier, Biene), Auswahl aus zwei Schreibungen',
      'Stufe 2: mehr ie-Wörter, erster Satz mit einem Fehler',
      'Stufe 3: dazu Wörter mit Dehnungs-h (Zahn, fahren)',
      'Stufe 4: Sätze mit zwei Fehlern, Auswahl aus drei Schreibungen',
      'Stufe 5: dazu Merkwörter mit aa, ee, oo (Haar, Meer, Boot)',
      'Stufe 6: längere Wörter, Fehlerfahndung mit bis zu drei Fehlern',
      'Stufe 7: lange und zusammengesetzte Wörter (Wiederholung, Zielscheibe)',
      'Stufe 8: Verben auf -ieren und schwierige Sätze, Auswahl aus vier Schreibungen',
    ],
  });
  def({
    id: 'abl', title: 'Ableiten', icon: '🔎',
    levels: [
      'Stufe 1: ä oder e? (Hände – Hand), Auswahl aus zwei Schreibungen',
      'Stufe 2: dazu äu oder eu (Bäume – Baum)',
      'Stufe 3: mehr Wörter mit ä und äu, erste Sätze mit einem Fehler',
      'Stufe 4: dazu b, d oder g am Wortende (Hund – Hunde), Auswahl aus drei Schreibungen',
      'Stufe 5: Sätze mit zwei Fehlern, Verben (sagt – sagen); der ganze Wortstamm muss stimmen (Schränke, nicht „Schräncke“)',
      'Stufe 6: längere Wörter, Fehlerfahndung mit bis zu drei Fehlern',
      'Stufe 7: seltene Wörter und Zusammensetzungen',
      'Stufe 8: schwierigste Sätze, Auswahl aus vier Schreibungen',
    ],
  });
  def({
    id: 'ssz', title: 's, ss oder ß', icon: '🐍',
    levels: [
      'Stufe 1: ss nach kurzem Selbstlaut (Wasser, Tasse), Auswahl aus zwei Schreibungen',
      'Stufe 2: dazu ß nach langem Selbstlaut (Straße, Fuß)',
      'Stufe 3: Zwielaute (heiß, draußen), Silbentrennung',
      'Stufe 4: dazu das einfache weiche s (Hase, lesen), Sätze mit zwei Fehlern',
      'Stufe 5: längere Wörter, Auswahl aus drei Schreibungen',
      'Stufe 6: Fehlerfahndung mit bis zu drei Fehlern',
      'Stufe 7: lange und zusammengesetzte Wörter (Wasserfall, Straßenschild)',
      'Stufe 8: schwierigste Sätze, Auswahl aus vier Schreibungen',
    ],
  });
  def({
    id: 'gross', title: 'Groß oder klein?', icon: '🔠',
    levels: [
      'Stufe 1: kurze Sätze: Nomen und Satzanfang antippen',
      'Stufe 2: dazu Namen und Wochentage',
      'Stufe 3: Eigennamen und Orte (München, Bodensee), längere Sätze',
      'Stufe 4: Verben und Adjektive bleiben klein, mehr Wörter im Satz',
      'Stufe 5: Verben als Nomen (Das Schwimmen, Beim Lesen); die Anzahl der Wörter wird nicht mehr genannt',
      'Stufe 6: längere Sätze mit vielen kleinen Wörtern',
      'Stufe 7: dazu Adjektive als Nomen (etwas Spannendes) und Tageszeiten (gestern Abend)',
      'Stufe 8: lange Sätze mit allen Fällen',
    ],
  });
  def({
    id: 'dass', title: 'das oder dass?', icon: '🧪',
    levels: [
      'Stufe 1: einfache Sätze: dass nach ich weiß, ich hoffe, ich glaube; das als Artikel',
      'Stufe 2: mehr Verben vor „dass“; die Ersatzprobe hilft',
      'Stufe 3: „das“ als Pronomen nach einem Komma (das Buch, das …)',
      'Stufe 4: längere Sätze, „dass“ nach Adjektiven (Es ist wichtig, dass …)',
      'Stufe 5: Sätze mit mehr Wörtern und Nebensätzen',
      'Stufe 6: „Dass“ am Satzanfang, „das“ als Relativpronomen',
      'Stufe 7: längere Sätze ohne Hilfe',
      'Stufe 8: schwierigste Sätze, in denen „das“ und „dass“ nahe beieinander stehen',
    ],
  });
  def({
    id: 'bau', title: 'Wortbausteine', icon: '🧱',
    levels: [
      'Stufe 1: ver- und vor- (verlieren, vorlesen)',
      'Stufe 2: dazu Endungen -ig und -lich (wichtig, freundlich)',
      'Stufe 3: Sätze mit einem Fehler, Auswahl aus drei Schreibungen',
      'Stufe 4: dazu -ung (Übung, Meinung)',
      'Stufe 5: dazu ent- (entdecken, Entscheidung), Sätze mit zwei Fehlern',
      'Stufe 6: dazu -heit und -keit (Gesundheit, Möglichkeit)',
      'Stufe 7: lange Wörter mit mehreren Bausteinen',
      'Stufe 8: schwierigste Sätze, Auswahl aus vier Schreibungen',
    ],
  });
  def({
    id: 'merk', title: 'Merkwörter', icon: '📌',
    levels: [
      'Stufe 1: Wörter mit v (Vater, Vogel, viel)',
      'Stufe 2: dazu Wörter mit pf (Pfanne, Kopf)',
      'Stufe 3: Sätze mit einem Fehler',
      'Stufe 4: dazu x, chs und ks (Hexe, Fuchs, Keks)',
      'Stufe 5: längere Wörter, Auswahl aus drei Schreibungen',
      'Stufe 6: Sätze mit bis zu drei Fehlern',
      'Stufe 7: seltene Merkwörter (Vulkan, Detektiv, Interview)',
      'Stufe 8: schwierigste Sätze, Auswahl aus vier Schreibungen',
    ],
  });
  def({
    id: 'rede', title: 'Wörtliche Rede', icon: '💬',
    levels: [
      'Stufe 1: Begleitsatz vorn mit Doppelpunkt (Mia sagt: „Ich habe Hunger.“), Auswahl aus zwei Sätzen',
      'Stufe 2: Fragen und Ausrufe, Begleitsatz vorn',
      'Stufe 3: Begleitsatz hinten (Komma nach den Anführungszeichen), drei Sätze zur Auswahl',
      'Stufe 4: Fragen und Ausrufe, Begleitsatz hinten',
      'Stufe 5: vorn und hinten gemischt, drei Sätze zur Auswahl',
      'Stufe 6: längere Reden, mehr Redebegleiter',
      'Stufe 7: vier Sätze zur Auswahl, feinere Fehler (Komma innen, Punkt vor dem Komma)',
      'Stufe 8: alle Fälle gemischt, vier Sätze zur Auswahl',
    ],
  });
  def({
    id: 'text', title: 'Fehlerfahnder-Texte', icon: '🕵️',
    levels: [
      'Stufe 1: kurzer Text, ein versteckter Fehler (Wörter aus den Wortlisten)',
      'Stufe 2: etwas längere Texte, ein Fehler, Auswahl aus zwei Schreibungen',
      'Stufe 3: Texte mit ein bis zwei Fehlern, dazu Groß-/Kleinschreibung und das/dass',
      'Stufe 4: zwei Fehler, Auswahl aus drei Schreibungen',
      'Stufe 5: längere Texte mit gemischten Fehlerarten',
      'Stufe 6: zwei bis drei Fehler, schwierigere Wörter; die Zahl der Fehler wird nicht verraten',
      'Stufe 7: drei Fehler in längeren Texten',
      'Stufe 8: die schwierigsten Texte, drei Fehler, Auswahl aus vier Schreibungen',
    ],
  });

  const GEN = {
    gross: genCaps, dass: genDas, rede: genRede,
    text: (skill, lv) => genFahnd(skill, lv, 'text'),
  };
  SKILLS.forEach((s) => {
    s.gen = (lv) => (GEN[s.id] ? GEN[s.id](s.id, lv) : genWordSkill(s.id, lv));
    s.build = (lv, k, p) => buildTask(s.id, lv, k, p);
    s.solve = (t) => solve(t);
  });

  /* ---------------- Wiederaufbau aus Art + Parametern ---------------- */
  function buildTask(skill, lv, k, p) {
    if (k === 'pick') return makePick(skill, lv, byId.get(p.w), p.o);
    if (k === 'falsch') return makeFalsch(skill, lv, byId.get(p.w), p.f, p.o);
    if (k === 'gap') return makeGap(skill, lv, byId.get(p.w), p.o);
    if (k === 'trenn') return makeTrenn(skill, lv, byId.get(p.w), p.o);
    if (k === 'fahnd') return makeFahnd(skill, lv, srcById(p.s), p.e);
    if (k === 'caps') return makeCaps(skill, lv, GROSS[Number(p.s.split(':')[1])]);
    if (k === 'das') return makeDas(skill, lv, DASS[Number(p.s.split(':')[1])]);
    if (k === 'rede') return makeRede(skill, lv, REDE[Number(p.s.split(':')[1])], p.pos, p.o);
    throw new Error('Unbekannte Art ' + k);
  }
  F.SKILLS = SKILLS;
  F.byId = (id) => SKILLS.find((s) => s.id === id);
  F.skill = F.byId;
  F.ids = SKILLS.map((s) => s.id);
  F.gen = (id, lv) => F.skill(id).gen(clampLv(lv));
  F.build = (id, k, p) => F.skill(id).build(clampLv((p && p.lv) || 1), k, p);

  /* ======================= Unabhängige Prüfer (Regeln statt Fehlerliste) ======================= */
  const NORM = (s) => s.toLowerCase().replace(/ä/g, 'a').replace(/ö/g, 'o').replace(/ü/g, 'u').replace(/ß/g, 's');
  /** Regelprüfer je Gruppe: ist die Schreibung o nach der Regel richtig? (arbeitet mit Regeln und Beleg, nicht mit der Fehlerliste) */
  const OK = {
    dk: (o) => /([bdfgklmnprst])\1/i.test(o),
    ck: (o) => o.indexOf('ck') >= 0,
    tz: (o) => o.indexOf('tz') >= 0,
    z: (o) => !/tz|ts|zz/.test(o),
    ie: (o) => o.indexOf('ie') >= 0,
    h: (o) => /[aeiouäöü]h/i.test(o),
    aa: (o) => /aa|ee|oo/i.test(o),
    ae: (o) => /[äÄ]/.test(o),
    aeu: (o) => o.indexOf('äu') >= 0,
    bdg: (o, w) => { const b = NORM(w.beleg), x = NORM(o); return b.startsWith(x) || (w.w.endsWith('t') && x.endsWith('t') && b.startsWith(x.slice(0, -1)) && /^(en|n)$/.test(b.slice(x.length - 1))); },
    ss: (o) => o.indexOf('ss') >= 0,
    sz: (o) => o.indexOf('ß') >= 0,
    s: (o) => !/ss|ß/.test(o),
    ver: (o) => /^[Vv]/.test(o),
    ent: (o) => /^[Ee]nt/.test(o),
    ig: (o, w) => o.endsWith(w.frag) && (w.frag !== 'ig' || o.endsWith('ig')),
    ung: (o) => o.endsWith('ung'),
    heit: (o, w) => o.endsWith(w.frag),
    v: (o) => /v/i.test(o),
    pf: (o) => /pf/i.test(o),
    x: (o, w) => o.indexOf(w.frag) >= 0,
  };
  F.regel = OK;
  /** Wortstamm bleibt gleich (Ableiten mit ä und äu): Buchstaben vor und nach dem Umlaut müssen zum verwandten Wort passen (Schrank – Schränke, nicht „Schräncke“) */
  F.stammRegel = function (o, w) {
    if (w.g !== 'ae' && w.g !== 'aeu') return true;
    const teile = (s) => { const m = /^(.*?)(äu|ä|au|a)([^aeiouäöü]*)/.exec(s.toLowerCase()); return m && [m[1], m[3]]; };
    const b0 = w.beleg.toLowerCase(), x = o.toLowerCase();
    // im verwandten Wort zählt das letzte a oder au (Zusammenhang, Verkauf)
    const bi = w.g === 'aeu' ? b0.lastIndexOf('au') : b0.lastIndexOf('a'), bv = b0.slice(0, bi), bn = /^[^aeiouäöü]*/.exec(b0.slice(bi + (w.g === 'aeu' ? 2 : 1)))[0];
    const xi = x.search(/ä/); if (xi < 0) return false;
    const t = [x.slice(0, xi), /^[^aeiouäöü]*/.exec(x.slice(xi + (w.g === 'aeu' ? 2 : 1)))[0]];
    if (!t[0].endsWith(bv) && !bv.endsWith(t[0])) return false;
    const n = bn.replace(/^(.)\1$/, '$1'); // schaffen – Geschäft
    if (!t[1].startsWith(bn) && !t[1].startsWith(n + 't')) return false;
    if (n && bn === n && t[1].charAt(n.length) === n.slice(-1)) return false; // ein Mitlaut zu viel
    if (/^h/.test(t[1]) && !/^h/.test(bn)) return false;
    return !/niss$|lig$/.test(x) && (!/dt/.test(x) || /dt/.test(b0));
  };
  function solve(t) {
    switch (t.k) {
      case 'pick': { const w = byId.get(t.word); return t.opts.filter((o) => OK[w.g](o, w) && F.stammRegel(o, w))[0]; }
      case 'falsch': return t.opts.filter((o) => !byWord.has(o))[0]; // die Wortlisten enthalten nur richtige Schreibungen
      case 'gap': { const w = byId.get(t.word); return t.cards.filter((c) => OK[w.g](t.pre + c + t.suf, w))[0]; }
      case 'trenn': return t.opts.filter((h) => F.trennRegel(h))[0];
      case 'rede': return t.opts.filter((o) => F.redeRegel(o))[0];
      case 'das': { // unabhängig: Ersatzprobe als Regel (Artikel/Pronomen vs. Bindewort nach Komma + Verb)
        const d = DASS[Number(t.p.s.split(':')[1])];
        const m = /^(.*)\[([^\]|]+)(?:\|([^\]]+))?\](.*)$/.exec(d.src);
        const pick1 = m[3] ? 'das' : 'dass';
        return /^[A-ZÄÖÜ]/.test(m[2]) ? cap1(pick1) : pick1;
      }
      case 'caps': { // Großschreibung aus dem Originalsatz: jedes Wort, das mit einem Großbuchstaben beginnt
        const g = GROSS[Number(t.p.s.split(':')[1])];
        return g.src.split(' ').map((x, i) => (/^[„“"(]*[A-ZÄÖÜ]/.test(x) ? i : -1)).filter((i) => i >= 0);
      }
      case 'fahnd': { // Positionen der Fehlerwörter: Leerzeichen-Zählung im Quelltext
        const s = srcById(t.p.s);
        const words = s.src.split(' ');
        return t.p.e.map(([ti]) => { if (!/\{/.test(words[ti])) throw new Error('keine Marke an Position ' + ti); return ti; }).sort((a, b) => a - b);
      }
      default: throw new Error('Unbekannte Art ' + t.k);
    }
  }
  /** Antwort prüfen: given je Art – pick/gap/trenn/rede/das: Zeichenkette; caps: Liste von Indizes; fahnd: Index → Auswahl je Fehler { ti: Zeichenkette } */
  F.check = function (t, given) {
    if (t.k === 'caps') { const g = (given || []).slice().sort((a, b) => a - b); return JSON.stringify(g) === JSON.stringify(t.a); }
    if (t.k === 'fahnd') { return t.errs.every((e) => given && given[e.ti] === e.right); }
    return given === t.a;
  };

  /* ======================= Schwierigkeitsmaß (nur Tests) ======================= */
  F.metric = function (t) {
    const wl = (w) => (w ? w.w.length : 6);
    const wTier = (id) => { const w = byId.get(id); return w ? w.t : 2; };
    const nOpt = (t.opts || t.cards || []).length;
    switch (t.k) {
      case 'falsch': return wTier(t.word) + 0.45 * (nOpt - 2) + wl(byId.get(t.word)) / 6 + 0.6;
      case 'pick': return wTier(t.word) + 0.45 * (nOpt - 2) + wl(byId.get(t.word)) / 6;
      case 'gap': return wTier(t.word) + 0.45 * (nOpt - 2) + wl(byId.get(t.word)) / 6 + 0.4;
      case 'trenn': return wTier(t.word) + 0.45 * (nOpt - 2) + 1;
      case 'fahnd': {
        const s = srcById(t.p.s);
        const words = s.toks.length;
        const nOptE = t.errs.reduce((m, e) => m + e.opts.length, 0) / t.errs.length;
        return s.t + 1.2 + 0.9 * t.n + 0.35 * (nOptE - 2) + words / 10;
      }
      case 'caps': { const g = GROSS[Number(t.p.s.split(':')[1])]; return g.t + 1 + g.toks.length / 4 + t.n * 0.3; }
      case 'das': { const d = DASS[Number(t.p.s.split(':')[1])]; return d.t * 1.4 + 1 + (d.before + d.after).length / 25 + (d.e === 'welches' ? 0.4 : 0); }
      case 'rede': { const r = REDE[Number(t.p.s.split(':')[1])]; return r.t + 0.5 * (nOpt - 2) + (t.pos === 'n' ? 0.8 : 0) + (r.end === '.' ? 0 : 0.4) + r.text.length / 20; }
      default: return 0;
    }
  };
  F.sample = (id, lv, n) => Array.from({ length: n }, () => F.gen(id, lv));

  /* ======================= Prüfungen für Erzeuger-Ergebnisse (Lint, Tests) ======================= */
  const UIS = ['pick', 'gap', 'fahnd', 'caps', 'das'];
  F.lint = function (t) {
    const bad = [];
    if (!t || typeof t !== 'object') return ['keine Aufgabe'];
    if (typeof t.skill !== 'string' || !t.skill) bad.push('skill fehlt');
    if (!Number.isInteger(t.lv) || t.lv < 1 || t.lv > K.MAX_LEVEL) bad.push('lv ' + t.lv);
    if (typeof t.k !== 'string' || !t.k) bad.push('k fehlt');
    if (!t.p || typeof t.p !== 'object') bad.push('p fehlt');
    if (UIS.indexOf(t.ui) < 0) bad.push('ui ' + t.ui);
    if (typeof t.q !== 'string' || t.q.length < 3 || t.q.length > 140) bad.push('q Länge');
    const all = JSON.stringify([t.q, t.tip, t.opts, t.cards, t.toks, t.before, t.after].filter((x) => x !== undefined));
    if (/undefined|NaN|null|\[object/.test(all)) bad.push('Text enthält undefined/NaN/null');
    if (typeof t.tip !== 'string' || t.tip.length < 20 || t.tip.length > 330) bad.push('tip Länge ' + (t.tip && t.tip.length));
    if (/ {2}/.test(t.q) || /\s$/.test(t.q) || /^\s/.test(t.q)) bad.push('q Leerraum');
    if (t.ui === 'pick') {
      if (!Array.isArray(t.opts) || t.opts.length < 2 || t.opts.length > 4 || new Set(t.opts).size !== t.opts.length) bad.push('opts');
      else if (t.opts.indexOf(t.a) < 0) bad.push('a nicht in opts');
    } else if (t.ui === 'gap') {
      if (!Array.isArray(t.cards) || t.cards.length < 2 || t.cards.length > 4 || new Set(t.cards).size !== t.cards.length) bad.push('cards');
      else if (t.cards.indexOf(t.a) < 0) bad.push('a nicht in cards');
    } else if (t.ui === 'das') {
      if (t.opts.length !== 2 || t.opts.indexOf(t.a) < 0) bad.push('das-Auswahl');
      if (!t.ep || t.ep === t.before + t.after) bad.push('Ersatzprobe');
    } else if (t.ui === 'caps') {
      if (!t.a.length || t.a.some((i) => i < 0 || i >= t.toks.length)) bad.push('caps a');
      if (t.toks.some((x) => /^[A-ZÄÖÜ]/.test(x.core))) bad.push('caps: Wort nicht klein');
    } else if (t.ui === 'fahnd') {
      if (!t.errs.length || t.errs.length > 3) bad.push('Fehleranzahl ' + t.errs.length);
      t.errs.forEach((e) => {
        if (e.opts.length < 2 || e.opts.length > 4 || new Set(e.opts).size !== e.opts.length) bad.push('Fehler-Auswahl');
        if (e.opts.indexOf(e.right) < 0 || e.opts.indexOf(e.shown) < 0 || e.shown === e.right) bad.push('Fehler-Auswahl enthält nicht richtig/gezeigt');
        if (e.tip.length < 20) bad.push('Fehler-Tipp');
      });
      if (new Set(t.errs.map((e) => e.ti)).size !== t.errs.length) bad.push('zwei Fehler im selben Wort');
      // keine zwei Fehler direkt nebeneinander (Lupe, kein Raten): erlaubt, aber nicht im selben Wort
    }
    return bad;
  };
  /** Eindeutigkeit: genau eine Option erfüllt die Regel; Falschoptionen sind keine anderen gültigen Wörter der Wortlisten. → Fehlerliste */
  F.verify = function (t) {
    const bad = [];
    if (t.k === 'pick' || t.k === 'gap') {
      const w = byId.get(t.word);
      if (!w) return ['Wort fehlt'];
      const forms = t.k === 'pick' ? t.opts : t.cards.map((c) => t.pre + c + t.suf);
      const hits = forms.filter((o) => OK[w.g](o, w) && F.stammRegel(o, w));
      if (hits.length !== 1) bad.push(`${hits.length} Optionen erfüllen die Regel für ${w.w}`);
      forms.forEach((o) => { if (o !== w.w && byWord.has(o)) bad.push(`Falschoption ${o} ist ein anderes Wort der Liste`); });
      if (forms.indexOf(w.w) < 0) bad.push('richtiges Wort fehlt');
    }
    if (t.k === 'falsch') {
      const w = byId.get(t.word);
      if (!w || t.a === w.w) bad.push('falsch: Wort');
      else if (OK[w.g](t.a, w) && F.stammRegel(t.a, w) && !(FD.dritte.get(w.w) || []).includes(t.a)) bad.push('falsch: Fehlform erfüllt die Regel: ' + t.a);
      const n = t.opts.filter((o) => !byWord.has(o)).length;
      if (n !== 1) bad.push(`falsch: ${n} Wörter stehen nicht in den Listen`);
      if (t.opts.includes(w.w)) bad.push('falsch: das richtige Wort steht daneben');
    }
    if (t.k === 'trenn') {
      const w = byId.get(t.word);
      const hits = t.opts.filter((h) => F.trennRegel(h));
      if (hits.length !== 1) bad.push(`${hits.length} Trennungen sind regelgerecht für ${w.w}`);
      t.opts.forEach((h) => { if (h.replace(/-/g, '') !== w.w) bad.push('Trennung verändert das Wort ' + h); });
    }
    if (t.k === 'rede') {
      const hits = t.opts.filter((o) => F.redeRegel(o));
      if (hits.length !== 1) bad.push(`${hits.length} Sätze sind regelgerecht`);
    }
    if (t.k === 'fahnd') {
      const s = srcById(t.p.s), words = s.src.split(' ');
      t.errs.forEach((e) => {
        const raw = words[e.ti];
        if (!/\{/.test(raw)) bad.push('Fehlerwort ohne Marke');
        if (e.kind === 'w') {
          const w = byWord.get(s.toks[e.ti].mark.right);
          const dritte = (FD.dritte.get(w.w) || []).includes(e.shown);
          if (e.shown === w.w || (w.wrongWords.indexOf(e.shown) < 0 && !dritte)) bad.push('gezeigter Fehler steht nicht in der Fehlerliste: ' + e.shown);
          if (!dritte && OK[w.g](e.shown, w)) bad.push('gezeigter Fehler erfüllt die Regel: ' + e.shown);
          e.opts.forEach((o) => { if (o !== w.w && byWord.has(o)) bad.push('Falschoption ist ein anderes Wort: ' + o); });
        }
      });
    }
    return bad;
  };
})();
