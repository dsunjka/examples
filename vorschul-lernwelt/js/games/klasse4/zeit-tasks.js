/* ==========================================================================
   Zeitreise der Verben – Aufgaben-Erzeuger (Deutsch 4, Bayern: LehrplanPLUS Jahrgangsstufe 3/4, Sprache untersuchen: Verb und Zeitformen).
   Reine Logik ohne Oberfläche: LT.k4.zeit = { SKILLS, byId, ids, gen, build, check, lint, verify, metric, realize, … }.
   Daten: LT.k4.vd (verben-daten.js): handgeschriebene Verbtabelle und Satzrahmen. Hier entstehen Sätze aus Rahmen + Subjekt + Zeitform
   (Satzklammer: Perfekt = haben/sein … Partizip II, Zukunft = werden … Grundform, trennbare Verben: Vorsilbe am Ende) – nur aus geprüften Formen.

   Sechs Fertigkeiten mit je acht Stufen:
     zeit   Zeit erkennen        (Satz → Zeitform wählen; 3 bis 4 Plaketten)
     bild   Zeiten bilden        (Personalform Präsens, Vokalwechsel-Falle, Präteritum, Partizip II, Zukunft: Form wählen)
     stamm  Stammformen          (Präteritum/Partizip II wählen, Grundform finden, ganze Zeile wählen)
     hilf   Hilfsverben          (haben oder sein im Perfekt, sein/haben/werden beugen, werden im Futur)
     trenn  Trennbare Verben     (Teile in die Satzklammer setzen, Partizip II, trennbar oder nicht?)
     reise  Sätze umformen       (Zeitreise: Satz in Mitvergangenheit, Perfekt, Zukunft oder Gegenwart umformen; Bausteine antippen)
   Eine Aufgabe: { skill, lv, k, p (nur Zahlen/Texte/Listen; enthält die Antwortauswahl, damit „morgen wieder“ dieselbe Aufgabe ergibt), ui
     ('plaque' | 'pick' | 'slots'), q, seg (Satz mit Lücken), opts, a (Text; bei 'slots' Liste je Lücke), tip („So geht’s“, verrät die Lösung nicht),
     rule (Regel nach dem Lösen), full (vollständiger Satz), m (Merkmale fürs Schwierigkeitsmaß) }.
   Die unabhängige Prüfung (eigener Konjugator, zweite Verbliste, Satzzeit-Erkennung) steht in tests/lib/zeit-pruefung.js.
   ========================================================================== */
(function () {
  'use strict';
  const LT = window.LT;
  const U = LT.util;
  const K = LT.k4;
  const VD = K.vd;
  const Z = (K.zeit = {});
  const pick = U.pick;
  const shuffle = U.shuffle;
  const chance = U.chance;
  const clampLv = (lv) => U.clamp(Math.round(lv), 1, 8);
  const cap1 = (s) => s.charAt(0).toUpperCase() + s.slice(1);

  /* ======================= Zeitformen ======================= */
  /** Reihenfolge wie auf der Zeitleiste: früher → jetzt → später */
  const TENSES = ['praet', 'perf', 'pres', 'fut'];
  const TN = {
    pres: { id: 'pres', name: 'Gegenwart', term: 'Präsens' },
    praet: { id: 'praet', name: 'Mitvergangenheit', term: 'Präteritum' },
    perf: { id: 'perf', name: 'vollendete Gegenwart', term: 'Perfekt' },
    fut: { id: 'fut', name: 'Zukunft', term: 'Futur I' },
  };
  Z.TENSES = TENSES;
  Z.TN = TN;
  const tname = (t) => `${TN[t].name} (${TN[t].term})`;
  const EXPLAIN = {
    pres: 'Gegenwart (Präsens): eine einzelne Verbform.',
    praet: 'Mitvergangenheit (Präteritum): eine einzelne Verbform der Vergangenheit.',
    perf: 'vollendeten Gegenwart (Perfekt): „haben“ oder „sein“ + Partizip II. Die beiden Teile bilden die Satzklammer.',
    fut: 'Zukunft (Futur I): „werden“ + Grundform (Infinitiv). Die beiden Teile bilden die Satzklammer.',
  };

  const byInf = VD.byInf;
  const SEIN = byInf.get('sein');
  const HABEN = byInf.get('haben');
  const WERDEN = byInf.get('werden');
  const isMain = (v) => v !== SEIN && v !== HABEN && v !== WERDEN;
  /** Verben, deren Perfekt in einem Satz seltsam klingt (heißen: „hat Bello geheißen“) */
  const NOPERF = new Set(['heißen']);
  /** Hilfsverb des Perfekts ist bei diesen Verben je nach Bedeutung verschieden: nur in Sätzen mit Richtung gefragt, nie als reine Verbfrage */
  const AMB = new Set(['laufen', 'fahren', 'schwimmen', 'springen', 'fliegen', 'wandern', 'reisen', 'klettern', 'rennen', 'tanzen', 'steigen', 'losfahren', 'abfahren']);

  /** Gebeugte Form (Person 1–6) in der Zeitform; Perfekt/Zukunft: das gebeugte Hilfsverb. null = nicht abfragbar. */
  function fin(v, tense, p) {
    switch (tense) {
      case 'pres': return v.pr[p - 1];
      case 'praet': return v.pt[p - 1];
      case 'perf': return (v.aux === 's' ? SEIN : HABEN).pr[p - 1];
      case 'fut': return WERDEN.pr[p - 1];
      default: throw new Error('Zeitform ' + tense);
    }
  }
  /** Teil am Satzende (Satzklammer): Vorsilbe, Partizip II oder Grundform */
  function endOf(v, tense) {
    switch (tense) {
      case 'pres': case 'praet': return v.pre || '';
      case 'perf': return v.pii;
      case 'fut': return v.inf;
      default: throw new Error('Zeitform ' + tense);
    }
  }
  function usable(v, tense, p) {
    if (fin(v, tense, p) == null) return false;
    if (tense === 'perf' && (v.aux === 'b' || NOPERF.has(v.inf))) return false;
    if (tense === 'fut' && v === WERDEN) return false;
    return true;
  }
  Z.fin = fin;
  Z.endOf = endOf;
  Z.usable = usable;

  /** Satz aus Rahmen, Subjekt [Text, Person], Zeitform und (optional) Zeitangabe am Anfang. words: [{ w, r }] r = 'fin' | 'end' */
  function realize(fr, subj, tense, adv) {
    const v = byInf.get(fr.inf);
    const f = fin(v, tense, subj[1]);
    const e = endOf(v, tense);
    const words = [];
    if (adv) { words.push({ w: adv }, { w: f, r: 'fin' }, { w: subj[0] }); } else { words.push({ w: cap1(subj[0]) }, { w: f, r: 'fin' }); }
    if (fr.rest) words.push({ w: fr.rest });
    if (e) words.push({ w: e, r: 'end' });
    return { words, text: words.map((x) => x.w).join(' ') + '.' };
  }
  Z.realize = realize;
  /** Satz mit Lücken für die Teile `roles` ('fin', 'end'); gap-Nummer in der Reihenfolge der Rollen */
  function segments(sent, roles) {
    const seg = [];
    const gi = {};
    roles.forEach((r, i) => { gi[r] = i; });
    sent.words.forEach((x) => { if (x.r && roles.includes(x.r)) seg.push({ gap: gi[x.r] }); else seg.push({ s: x.w }); });
    return seg;
  }
  const segText = (seg) => seg.map((x) => (x.gap !== undefined ? 'Lücke' : x.s)).join(' ');

  /* ======================= Merkmale der Verben ======================= */
  const EE = /([dt]|(?:[bcdfgkpqstvwxzß]|ch)[mn])$/;
  const infStem = (v) => (/(eln|ern)$/.test(v.inf) ? v.inf.slice(0, -1) : v.inf.slice(0, -2));
  /** Vokalwechsel in der du-/er-Form (essen: du isst; laufen: du läufst) – ohne wissen (weiß ist unregelmäßig anders) und ohne Hilfsverben */
  const baseOf = (v) => (v.pre ? v.inf.slice(v.pre.length) : v.inf);
  function wechsel(v) {
    if (!isMain(v) || v.inf === 'wissen' || v.pr[2] === null) return false;
    const st = infStem(v);
    const reg = st + (EE.test(st) ? 'et' : 't');
    return v.pr[2] !== reg && v.pr[2] !== st + 't';
  }
  VD.VERBS.forEach((v) => { v.wechsel = wechsel(v); });
  const dv = (v) => {
    let d = v.typ === 'schwach' ? 0 : v.typ === 'stark' ? 1.4 : 1.8;
    d += 0.5 * (v.f - 1);
    if (v.kind) d += 0.5;
    if (v.pre) d += 0.7;
    if (v === SEIN || v === HABEN || v === WERDEN) d += 0.6;
    return d;
  };
  const dp = (p) => [0, 0.3, 0.9, 0, 0.3, 0.9, 0.3][p] || 0; // Person 3 (er/sie/es, Name) am leichtesten, du/ihr am schwersten

  /* ======================= Wortformen für falsche Antworten (Distraktoren) ======================= */
  const ALL = new Set();
  VD.VERBS.forEach((v) => { v.pr.concat(v.pt, [v.pii, v.inf, v.pre + v.inf.slice(v.pre.length)]).forEach((x) => { if (x) ALL.add(x); }); });
  const isWord = (x) => ALL.has(x);
  /** Falsche, „regelmäßig gebaute“ Präteritum-Form (gehte statt ging) – nur wenn sie kein echtes Wort der Tabelle ist */
  function regularPrat(v, p) {
    const st = infStem(v);
    const ee = !/(eln|ern)$/.test(v.inf) && EE.test(st);
    const b = st + (ee ? 'ete' : 'te');
    return [b, b + 'st', b, b + 'n', b + 't', b + 'n'][p - 1];
  }
  /** Falsche Partizip-II-Formen */
  function wrongPii(v) {
    const st = infStem(v);
    const ee = !/(eln|ern)$/.test(v.inf) && EE.test(st);
    const pre = v.kind ? '' : 'ge';
    return [pre + st + (ee ? 'et' : 't'), pre + v.inf, pre + st + 'en'];
  }
  /** Zufällige Auswahl: erst aus der ersten Gruppe, dann der zweiten … ; ohne Wiederholung, ohne `correct` */
  function takeFrom(groups, n, correct) {
    const out = [];
    groups.forEach((g) => {
      shuffle(g.slice()).forEach((x) => { if (out.length < n && x && x !== correct && !out.includes(x)) out.push(x); });
    });
    return out;
  }
  const withAnswer = (correct, wrong) => shuffle([correct].concat(wrong));
  /** Pronomen zu einer Person (für „wir sahen“) */
  const PRON = [null, 'ich', 'du', 'er', 'wir', 'ihr', 'sie'];

  /* ======================= Subjekte und Rahmen ======================= */
  function subjectsOf(fr, persons) {
    const l = VD.SUBJ[fr.subj].filter((s) => !persons || persons.includes(s[1]));
    return l;
  }
  /** Verb + Rahmen + Subjekt + Zeitform finden, die zu den Wünschen passen */
  function choose(c) {
    for (let i = 0; i < 200; i++) {
      const pool = c.verbs();
      if (!pool.length) return null;
      const v = pick(pool);
      const frames = VD.framesOf(v.inf);
      if (!frames.length) continue;
      const fr = pick(frames);
      const tense = typeof c.tense === 'function' ? c.tense(v) : c.tense;
      const subs = subjectsOf(fr, c.persons).filter((s) => usable(v, tense, s[1]) && (!c.subjOk || c.subjOk(s, v)));
      if (!subs.length) continue;
      const s = pick(subs);
      if (c.verbOk && !c.verbOk(v, s)) continue;
      return { v, fr, s, tense };
    }
    return null;
  }
  /** Rahmen und Subjekt aus gespeicherten Parametern */
  const frameOf = (p) => ({ inf: p.v, rest: p.r, subj: 'h' });
  const advOf = (tense, rate, fr) => (chance(rate) ? pick(VD.advList(tense, fr)) : '');

  /* ======================= Verbpools (Stufen) ======================= */
  const verbs = (f) => VD.VERBS.filter(f);
  const plain = (v) => !v.pre && !v.kind && isMain(v);
  const P = {
    W1: verbs((v) => v.typ === 'schwach' && plain(v) && v.f === 1),
    W2: verbs((v) => v.typ === 'schwach' && plain(v) && v.f <= 2),
    WK: verbs((v) => v.typ === 'schwach' && !v.pre && v.kind),
    S1: verbs((v) => v.typ === 'stark' && plain(v) && v.f === 1),
    S1n: verbs((v) => v.typ === 'stark' && plain(v) && v.f === 1 && !v.wechsel),
    S2: verbs((v) => v.typ !== 'schwach' && plain(v) && v.f <= 2),
    S3: verbs((v) => v.typ !== 'schwach' && plain(v)),
    U: verbs((v) => v.kind && v.typ !== 'schwach'),
    SEP: verbs((v) => !!v.pre),
    SEPw: verbs((v) => !!v.pre && v.typ === 'schwach'),
    SEPs: verbs((v) => !!v.pre && v.typ !== 'schwach'),
    SEP1: verbs((v) => !!v.pre && v.f === 1),
    AUX: verbs((v) => !isMain(v)),
    WECH: verbs((v) => plain(v) && v.wechsel),
    MAIN: verbs((v) => isMain(v) && !v.pre),
  };
  const union = (...ps) => () => { const o = []; ps.forEach((p) => p.forEach((v) => { if (!o.includes(v)) o.push(v); })); return o; };
  const ALLP = [1, 2, 3, 4, 5, 6];

  /* ======================= Erklärungen ======================= */
  function phrase(v, tense, p) {
    const f = fin(v, tense, p), e = endOf(v, tense);
    return e ? `${f} … ${e}` : f;
  }
  function ruleFor(v, tense, p) {
    if (v.pre && (tense === 'pres' || tense === 'praet')) {
      return `„${phrase(v, tense, p)}“ steht in der ${TN[tense].name} (${TN[tense].term}). Bei „${v.inf}“ steht die Vorsilbe „${v.pre}“ am Satzende.`;
    }
    return `„${phrase(v, tense, p)}“ steht in der ${EXPLAIN[tense]}`;
  }
  const TIP = {
    zeit3: 'Suche das Verb im Satz. Stell dir vor: Passiert es jetzt, ist es schon passiert, oder wird es erst passieren? Achte auch auf das Wort am Satzanfang.',
    zeit4: 'Schau genau auf das Verb. „wird/werden“ mit der Grundform ist die Zukunft. „hat/ist/habe/sind“ mit einem Partizip II (zum Beispiel „gespielt“) ist das Perfekt. Steht nur eine einzelne Verbform da: Gegenwart oder Mitvergangenheit?',
    pers: 'Wer macht etwas? Jede Person (ich, du, er/sie/es, wir, ihr, sie) hat ihre eigene Endung. Finde zuerst das Subjekt.',
    vokal: 'Manche starken Verben ändern in der du- und er-Form den Stammvokal (e wird zu i oder ie, a wird zu ä). Bei wir, ihr und sie bleibt der Vokal. Welche Person ist hier gefragt?',
    prat: 'Die Mitvergangenheit ist eine einzelne Verbform. Schwache Verben bekommen -te (spielte), starke ändern meistens den Stammvokal (sang). Achte auch auf die Person.',
    pii: 'Das Partizip II steht am Satzende. Schwache Verben bilden es mit ge-…-t (gespielt), starke meistens mit ge-…-en (gesungen).',
    futinf: 'Nach „werden“ steht die Grundform (Infinitiv) des Verbs. Sie endet auf -en.',
    stamm_prat: 'Stammformen: Grundform – Präteritum (er-Form) – Partizip II. Schwache Verben bekommen -te, starke ändern den Stammvokal. Sprich den Satz „Gestern …“ laut.',
    stamm_pii: 'Das Partizip II sagst du mit „hat“ oder „ist“ davor. Schwache Verben: ge-…-t, starke meistens ge-…-en.',
    stamm_inf: 'Die Grundform endet auf -en. Welcher Wortstamm steckt in der Form? Starke Verben ändern oft den Vokal – denke an die Stammformen.',
    stamm_reihe: 'Stammformen: Grundform – Präteritum – Partizip II. Prüfe jede Zeile Wort für Wort. Schwache Verben haben -te und ge-…-t, starke ändern den Stammvokal.',
    aux: 'Mit „sein“ bildet man das Perfekt bei Bewegung von einem Ort zu einem anderen und bei einer Veränderung (einschlafen, werden). Auch „sein“ und „bleiben“ bilden das Perfekt mit „sein“. Sonst nimmt man „haben“. Achte auch auf die Person.',
    konj: 'Die Formen von sein, haben und werden musst du dir merken. Finde zuerst das Subjekt und achte auf die Zeitform.',
    fut: 'Die Zukunft (Futur I) bildet man mit dem Hilfsverb „werden“ und der Grundform. „werden“ richtet sich nach dem Subjekt.',
    vaux: 'Mit „sein“ bildet man das Perfekt bei Verben, die eine Bewegung oder eine Veränderung zeigen. Auch „sein“ und „bleiben“ nehmen „sein“. Bei den meisten anderen Verben nimmt man „haben“.',
    klam: 'Bei trennbaren Verben steht die Vorsilbe am Satzende, das Verb ohne Vorsilbe an zweiter Stelle. Das gebeugte Verb richtet sich nach dem Subjekt.',
    ptz: 'Bei trennbaren Verben steht „ge“ zwischen Vorsilbe und Verb (auf-ge-räumt). Verben mit be-, ver-, er-, ent- und Verben auf -ieren bekommen kein ge-.',
    wahl: 'Eine trennbare Vorsilbe (ab, an, auf, aus, ein, mit, vor, weg, zu …) steht im Satz am Ende. Die Vorsilben be-, ver-, er-, ent-, zer- trennt man nie. Verben ohne Vorsilbe sind nicht trennbar.',
    reise_pres: 'Die Gegenwart ist eine einzelne Verbform. Sie richtet sich nach dem Subjekt (ich, du, er, wir, ihr, sie).',
    reise_praet: 'Die Mitvergangenheit ist eine einzelne Verbform. Schwache Verben bekommen -te, starke ändern meistens den Vokal. Sie richtet sich nach dem Subjekt.',
    reise_perf: 'Das Perfekt hat zwei Teile: „haben“ oder „sein“ steht an zweiter Stelle, das Partizip II am Satzende. Die beiden Teile bilden die Satzklammer.',
    reise_fut: 'Die Zukunft hat zwei Teile: „werden“ steht an zweiter Stelle, die Grundform am Satzende. Die beiden Teile bilden die Satzklammer.',
  };

  /* ======================= Aufgabenbau ======================= */
  const SKILLS = [];
  const def = (s) => { SKILLS.push(s); return s; };
  const meta = (m) => Object.assign({ dv: 0, dp: 0, no: 2, adv: 1, sep: 0, gaps: 0, kw: 0 }, m);
  function base(skill, lv, k, ui, p) {
    p.lv = lv; // p wird später um die Antwortauswahl (p.o) ergänzt und gehört der Aufgabe
    return { skill, lv, k, ui, p };
  }
  const gapRoles = { pers: ['fin'], vokal: ['fin'], prat: ['fin'], pii: ['end'], futinf: ['end'] };

  /* ---------- zeit: Zeitform erkennen ---------- */
  function makeZeit(lv, p) {
    const v = byInf.get(p.v), fr = frameOf(p), subj = p.s;
    const sent = realize(fr, subj, p.t, p.a);
    const pl = p.pl;
    const t = base('zeit', lv, 'zeit', 'plaque', p);
    t.q = 'In welcher Zeit steht das Verb?';
    t.seg = [{ s: sent.text }];
    t.full = sent.text;
    t.opts = pl.slice();
    t.a = p.t;
    t.tip = pl.length === 3 ? TIP.zeit3 : TIP.zeit4;
    t.rule = ruleFor(v, p.t, subj[1]);
    t.verb = v.inf;
    t.speak = `${sent.text} ${t.q}`;
    t.m = meta({ dv: dv(v), dp: dp(subj[1]), no: pl.length, adv: p.a ? 1 : 0, sep: v.pre ? 1 : 0, kw: p.t === 'perf' || p.t === 'praet' ? 0.3 : 0 });
    return t;
  }
  const ZEIT = [null,
    { pl: ['praet', 'pres', 'fut'], adv: 1, v: union(P.W1), pers: [3] },
    { pl: ['praet', 'pres', 'fut'], adv: 1, v: union(P.W1, P.S1n), pers: [1, 3, 4, 6] },
    { pl: TENSES, adv: 0.65, v: union(P.W1, P.W2), pers: [3, 6] },
    { pl: TENSES, adv: 0.45, v: union(P.W2, P.S1), pers: [1, 3, 4, 6] },
    { pl: TENSES, adv: 0.25, v: union(P.W2, P.S1, P.S2), pers: ALLP },
    { pl: TENSES, adv: 0, v: union(P.W2, P.S2, P.SEP1, P.WK), pers: ALLP },
    { pl: TENSES, adv: 0, v: union(P.S2, P.S3, P.SEP, P.WK, P.U), pers: ALLP },
    { pl: TENSES, adv: 0, v: union(P.S3, P.SEP, P.WK, P.U, P.AUX), pers: ALLP },
  ];
  function genZeit(lv) {
    const c = ZEIT[lv];
    const r = choose({ verbs: c.v, tense: () => pick(c.pl), persons: c.pers });
    if (!r) throw new Error('zeit: nichts gefunden ' + lv);
    const p = { v: r.v.inf, r: r.fr.rest, s: r.s, t: r.tense, a: advOf(r.tense, c.adv, r.fr), pl: c.pl };
    return makeZeit(lv, p);
  }

  /* ---------- bild: Zeiten bilden ---------- */
  const ASK = {
    pers: (v) => `Welche Form von „${v.inf}“ passt zum Satz?`,
    vokal: (v) => `Welche Form von „${v.inf}“ passt? Achte auf den Vokal.`,
    prat: (v) => `Setze „${v.inf}“ in der Mitvergangenheit (Präteritum) ein.`,
    pii: (v) => `Perfekt von „${v.inf}“: Welches Partizip II fehlt?`,
    futinf: (v) => `Zukunft (Futur I) von „${v.inf}“: Welche Form fehlt?`,
  };
  const TENSE_OF = { pers: 'pres', vokal: 'pres', prat: 'praet', pii: 'perf', futinf: 'fut' };
  function optsBild(k, v, p, n) {
    const pr = v.pr, pt = v.pt;
    let correct, groups;
    if (k === 'pers' || k === 'vokal') {
      correct = pr[p - 1];
      const noChange = (() => { const st = infStem(v); const ee = EE.test(st); return [st + 'e', st + (/(s|ß|x|z)$/.test(st) ? 't' : ee ? 'est' : 'st'), st + (ee ? 'et' : 't'), v.inf, st + (ee ? 'et' : 't'), v.inf][p - 1]; })();
      const others = pr.filter((x, i) => i !== p - 1 && x);
      groups = k === 'vokal' ? [[noChange].filter((x) => x !== correct), others] : [others];
    } else if (k === 'prat') {
      correct = pt[p - 1];
      const rp = regularPrat(v, p);
      groups = [[pr[p - 1], v.pii], [!isWord(rp) ? rp : null], pt.filter((x, i) => i !== p - 1 && x)];
      if (v.typ === 'schwach') groups = [[pr[p - 1], v.pii], pt.filter((x, i) => i !== p - 1 && x)];
    } else if (k === 'pii') {
      correct = v.pii;
      const wp = wrongPii(v).filter((x) => !isWord(x));
      groups = [[pt[2], pr[2]], wp, [v.inf]];
    } else { // futinf
      correct = v.inf;
      groups = [[v.pii, pt[2], pr[2]]];
    }
    return { correct, wrong: takeFrom(groups, n - 1, correct) };
  }
  function makeBild(lv, p) {
    const v = byInf.get(p.v), fr = frameOf(p), subj = p.s, k = p.k;
    const tense = TENSE_OF[k];
    const sent = realize(fr, subj, tense, p.a);
    const roles = gapRoles[k];
    const t = base('bild', lv, k, 'pick', p);
    let correct;
    if (!p.o) {
      const o = optsBild(k, v, subj[1], p.n);
      correct = o.correct;
      p.o = withAnswer(o.correct, o.wrong);
    } else correct = optsBild(k, v, subj[1], 1).correct;
    t.seg = segments(sent, roles);
    t.full = sent.text;
    t.q = ASK[k](v);
    t.opts = p.o.slice();
    t.a = correct;
    t.tip = TIP[k === 'pers' ? 'pers' : k];
    t.rule = ruleFor(v, tense, subj[1]);
    t.verb = v.inf;
    t.person = subj[1];
    t.tense = tense;
    t.ask = k;
    t.speak = `${t.q} ${segText(t.seg)}`;
    t.m = meta({ dv: dv(v), dp: dp(subj[1]), no: p.o.length, adv: p.a ? 1 : 0, kw: { pers: 0, vokal: 1.4, prat: 0.5, pii: 0.9, futinf: 0.6 }[k] });
    return t;
  }
  const BILD = [null,
    { k: ['pers'], v: union(P.W1), pers: [1, 3, 4], n: 3, adv: 0.5 },
    { k: ['pers'], v: union(P.W1, P.W2), pers: [1, 2, 3, 4, 5], n: 3, adv: 0.4 },
    { k: ['prat', 'prat', 'vokal'], v: union(P.W1, P.W2, P.S1n), pers: [1, 3, 4, 6], n: 3, adv: 1, vokal: { v: union(P.S1, P.S2), pers: [2, 3] } },
    { k: ['prat', 'pii'], v: union(P.W2, P.S1n), pers: [1, 3, 4, 6], n: 3, adv: 1 },
    { k: ['vokal', 'prat', 'pii'], v: union(P.S1, P.S2, P.W2), pers: [2, 3, 5], n: 3, adv: 0.6 },
    { k: ['pii', 'futinf', 'prat', 'vokal'], v: union(P.S2), pers: ALLP, n: 4, adv: 0.5 },
    { k: ['pii', 'futinf', 'prat', 'vokal'], v: union(P.S2, P.S3, P.U, P.WK), pers: ALLP, n: 4, adv: 0.3 },
    { k: ['pii', 'futinf', 'prat', 'vokal'], v: union(P.S3, P.U, P.WK), pers: ALLP, n: 5, adv: 0 },
  ];
  function genBild(lv) {
    const c = BILD[lv];
    for (let i = 0; i < 60; i++) {
      const k = pick(c.k), e = (k === 'vokal' && c.vokal) || c; // eigene Verben und Personen für diese Art
      const tense = TENSE_OF[k];
      const persons = k === 'vokal' ? e.pers.filter((x) => [2, 3, 5].includes(x)) : c.pers;
      if (!persons.length) continue;
      const r = choose({ verbs: () => e.v().filter((v) => (k !== 'vokal' || v.wechsel) && !v.pre), tense, persons });
      if (!r) continue;
      const p = { k, v: r.v.inf, r: r.fr.rest, s: r.s, a: k === 'pers' || k === 'vokal' ? '' : advOf(tense, c.adv, r.fr), n: c.n };
      if (k === 'pers' || k === 'vokal') p.a = advOf('pres', c.adv * 0.6, r.fr);
      return makeBild(lv, p);
    }
    throw new Error('bild: nichts gefunden ' + lv);
  }

  /* ---------- stamm: Stammformen ---------- */
  function rowOf(v) { return `${v.pt[2]} – ${v.pii}`; }
  function wrongRows(v) {
    const rp = regularPrat(v, 3);
    const wp = wrongPii(v);
    const rows = [];
    if (v.typ !== 'schwach') {
      if (!isWord(rp)) rows.push(`${rp} – ${wp[0]}`);
      if (!isWord(wp[0])) rows.push(`${v.pt[2]} – ${wp[0]}`);
      if (!isWord(rp)) rows.push(`${rp} – ${v.pii}`);
      if (!isWord(wp[1])) rows.push(`${v.pt[2]} – ${wp[1]}`);
    } else {
      if (!isWord(wp[1])) rows.push(`${v.pt[2]} – ${wp[1]}`);
    }
    rows.push(`${v.pr[2]} – ${v.pii}`);
    rows.push(`${v.pt[2]} – ${v.pr[2]}`);
    rows.push(`${v.inf} – ${v.pii}`);
    rows.push(`${v.pt[2]} – ${v.inf}`);
    return rows.filter((r) => r !== rowOf(v));
  }
  /** Phrase „wir sahen“ / „er gibt“ / „gefunden“ zu einer Form; Person: 1, 3, 4, 6 (leicht), 2, 5 (schwer) */
  function formPhrase(v, kind, p) {
    if (kind === 'pii') return v.pii;
    const f = kind === 'praet' ? v.pt[p - 1] : v.pr[p - 1];
    return f ? `${PRON[p]} ${f}` : null;
  }
  const hasForm = (w, f) => w.pr.includes(f) || w.pt.includes(f) || w.pii === f || w.inf === f;
  function makeStamm(lv, p) {
    const v = byInf.get(p.v), k = p.k;
    const t = base('stamm', lv, k, 'pick', p);
    t.verb = v.inf;
    if (k === 'prat' || k === 'pii') {
      const correct = k === 'prat' ? v.pt[2] : v.pii;
      if (!p.o) {
        const wrong = takeFrom(k === 'prat'
          ? (v.typ === 'schwach' ? [[v.pii, v.pr[2]], [`${infStem(v)}en`]] : [[v.pii, v.pr[2]], [regularPrat(v, 3)].filter((x) => !isWord(x)), [v.pt[3]]])
          : (v.typ === 'schwach' ? [[v.pt[2], v.pr[2]], wrongPii(v).filter((x) => !isWord(x)), [v.inf]] : [[v.pt[2], v.pr[2]], wrongPii(v).filter((x) => !isWord(x)), [v.inf]]), p.n - 1, correct);
        p.o = withAnswer(correct, wrong);
      }
      t.seg = k === 'prat' ? [{ s: v.inf }, { s: '–' }, { gap: 0 }, { s: '–' }, { s: v.pii }] : [{ s: v.inf }, { s: '–' }, { s: v.pt[2] }, { s: '–' }, { gap: 0 }];
      t.q = k === 'prat' ? `Stammformen von „${v.inf}“: Welches Präteritum (er-Form) fehlt?` : `Stammformen von „${v.inf}“: Welches Partizip II fehlt?`;
      t.opts = p.o.slice();
      t.a = correct;
      t.tip = TIP[k === 'prat' ? 'stamm_prat' : 'stamm_pii'];
      t.rule = `Die Stammformen von „${v.inf}“: ${v.inf} – ${v.pt[2]} – ${v.pii}.`;
      t.full = `${v.inf} – ${v.pt[2]} – ${v.pii}`;
      t.m = meta({ dv: dv(v), no: p.o.length, kw: k === 'prat' ? 0.4 : 0.8 });
    } else if (k === 'reihe') {
      const correct = rowOf(v);
      if (!p.o) p.o = withAnswer(correct, takeFrom([wrongRows(v)], p.n - 1, correct));
      t.seg = [{ s: v.inf }, { s: '–' }, { gap: 0 }];
      t.q = `Welche Zeile zeigt die richtigen Stammformen von „${v.inf}“?`;
      t.opts = p.o.slice();
      t.a = correct;
      t.tip = TIP.stamm_reihe;
      t.rule = `Die Stammformen von „${v.inf}“: ${v.inf} – ${v.pt[2]} – ${v.pii}.`;
      t.full = `${v.inf} – ${v.pt[2]} – ${v.pii}`;
      t.m = meta({ dv: dv(v), no: p.o.length, kw: 1.4 });
    } else { // inf
      const ph = formPhrase(v, p.fk, p.fp);
      if (!p.o) {
        const f = p.fk === 'pii' ? v.pii : p.fk === 'praet' ? v.pt[p.fp - 1] : v.pr[p.fp - 1];
        const same = (w) => w.f <= Math.max(2, v.f) && !hasForm(w, f);
        const pool = VD.VERBS.filter((w) => w !== v && isMain(w) && !w.pre && same(w));
        const near = pool.filter((w) => w.typ === v.typ);
        const wrongV = takeFrom([near.map((w) => w.inf), pool.map((w) => w.inf)], p.n - 1, v.inf);
        p.o = withAnswer(v.inf, wrongV);
      }
      t.seg = [{ s: `„${ph}“` }];
      t.q = `Wie heißt die Grundform (Infinitiv) zu „${ph}“?`;
      t.opts = p.o.slice();
      t.a = v.inf;
      t.form = ph;
      t.tip = TIP.stamm_inf;
      t.rule = `„${ph}“ gehört zur Grundform „${v.inf}“ (${v.inf} – ${v.pt[2]} – ${v.pii}).`;
      t.full = ph;
      t.m = meta({ dv: dv(v), dp: p.fk === 'pii' ? 0.3 : dp(p.fp), no: p.o.length, kw: p.fk === 'pii' ? 0.9 : p.fk === 'praet' ? 0.7 : 1.1 });
    }
    t.speak = `${t.q}`;
    return t;
  }
  const STAMM = [null,
    { k: ['prat', 'pii'], v: union(P.W1), n: 3 },
    { k: ['prat', 'pii'], v: union(P.W1, P.W2, P.S1n), n: 3 },
    { k: ['prat', 'pii', 'inf'], v: union(P.W1, P.W2, P.S1n), n: 3, fk: ['praet', 'pii'], fp: [1, 3, 4, 6] },
    { k: ['prat', 'pii', 'inf'], v: union(P.S1, P.S2), n: 3, fk: ['praet', 'pii'], fp: [1, 3, 4, 6] },
    { k: ['reihe', 'prat', 'pii', 'inf'], v: union(P.S1, P.S2), n: 3, fk: ['praet', 'pii', 'pres'], fp: [1, 3, 4, 6] },
    { k: ['reihe', 'prat', 'pii', 'inf'], v: union(P.S2, P.S3), n: 4, fk: ['praet', 'pii', 'pres'], fp: [1, 2, 3, 4, 5, 6] },
    { k: ['reihe', 'prat', 'pii', 'inf'], v: union(P.S3, P.U, P.WK), n: 4, fk: ['praet', 'pii', 'pres'], fp: [1, 2, 3, 4, 5, 6] },
    { k: ['reihe', 'prat', 'pii', 'inf'], v: union(P.S3, P.U, P.WK), n: 5, fk: ['praet', 'pii', 'pres'], fp: [1, 2, 3, 4, 5, 6] },
  ];
  function genStamm(lv) {
    const c = STAMM[lv];
    for (let i = 0; i < 100; i++) {
      const k = pick(c.k);
      const pool = c.v().filter((v) => !v.pre && isMain(v) && (k !== 'reihe' || v.typ !== 'schwach' || lv >= 7));
      const v = pick(pool);
      const p = { k, v: v.inf, n: c.n };
      if (k === 'inf') {
        p.fk = pick(c.fk);
        if (p.fk === 'pii') p.fp = 0;
        else if (p.fk === 'pres') { if (!v.wechsel) continue; p.fp = pick([2, 3]); } // Präsens nur mit Vokalwechsel (er gibt, du läufst)
        else p.fp = pick(c.fp);
        const f = p.fk === 'pii' ? v.pii : p.fk === 'praet' ? v.pt[p.fp - 1] : v.pr[p.fp - 1];
        if (!f || f === v.inf) continue; // keine Form, die schon die Grundform ist (wir gehen)
      }
      return makeStamm(lv, p);
    }
    throw new Error('stamm: nichts gefunden ' + lv);
  }

  /* ---------- hilf: Hilfsverben ---------- */
  const AUXQ = { aux: 'Welches Hilfsverb fehlt im Perfekt?', konjP: (v, t) => `Welche Form von „${v.inf}“ passt? Zeit: ${tname(t)}.`, fut: 'Welches Hilfsverb fehlt in der Zukunft (Futur I)?' };
  function optsAux(k, v, p, n, tense) {
    const hv = v.aux === 's' ? SEIN : HABEN, ov = v.aux === 's' ? HABEN : SEIN;
    if (k === 'aux') {
      const correct = hv.pr[p - 1];
      const other = ov.pr[p - 1];
      const wrongPerson = hv.pr.filter((x, i) => i !== p - 1);
      const wrongPerson2 = ov.pr.filter((x, i) => i !== p - 1);
      return { correct, wrong: takeFrom([[other], wrongPerson, wrongPerson2], n - 1, correct) };
    }
    if (k === 'konj') {
      const form = tense === 'pres' ? v.pr : v.pt;
      const correct = form[p - 1];
      const others = form.filter((x, i) => i !== p - 1);
      const otherTense = (tense === 'pres' ? v.pt : v.pr)[p - 1];
      return { correct, wrong: takeFrom([others, [otherTense]], n - 1, correct) };
    }
    // fut: werden-Form
    const correct = WERDEN.pr[p - 1];
    const wrongPerson = WERDEN.pr.filter((x, i) => i !== p - 1);
    return { correct, wrong: takeFrom([[HABEN.pr[p - 1], SEIN.pr[p - 1]], wrongPerson, [WERDEN.pt[p - 1]]], n - 1, correct) };
  }
  function makeHilf(lv, p) {
    const v = byInf.get(p.v), k = p.k;
    const t = base('hilf', lv, k, 'pick', p);
    t.verb = v.inf;
    if (k === 'vaux') {
      const correct = v.aux === 's' ? 'sein' : 'haben';
      t.seg = [{ s: `Perfekt von „${v.inf}“:` }, { gap: 0 }, { s: '…' }];
      t.q = `Mit welchem Hilfsverb bildet man das Perfekt von „${v.inf}“?`;
      t.opts = ['haben', 'sein'];
      t.a = correct;
      t.tip = TIP.vaux;
      t.rule = `Das Perfekt von „${v.inf}“ bildet man mit „${correct}“: ${(correct === 'sein' ? SEIN : HABEN).pr[2]} … ${v.pii}.`;
      t.full = `${(correct === 'sein' ? SEIN : HABEN).pr[2]} ${v.pii}`;
      t.m = meta({ dv: dv(v) * 0.6, no: 2, kw: 1.0 });
      t.speak = t.q;
      return t;
    }
    const subj = p.s, fr = frameOf(p);
    const tense = k === 'aux' ? 'perf' : k === 'fut' ? 'fut' : p.t;
    const sent = realize(fr, subj, tense, p.a);
    let correct;
    if (!p.o) { const o = optsAux(k, v, subj[1], p.n, tense); correct = o.correct; p.o = withAnswer(o.correct, o.wrong); } else correct = optsAux(k, v, subj[1], 1, tense).correct;
    t.seg = segments(sent, ['fin']);
    t.full = sent.text;
    t.q = k === 'aux' ? AUXQ.aux : k === 'fut' ? AUXQ.fut : AUXQ.konjP(v, tense);
    t.opts = p.o.slice();
    t.a = correct;
    t.tip = TIP[k === 'aux' ? 'aux' : k === 'fut' ? 'fut' : 'konj'];
    t.rule = k === 'aux' ? `„${phrase(v, 'perf', subj[1])}“: Das Perfekt von „${v.inf}“ bildet man mit „${v.aux === 's' ? 'sein' : 'haben'}“.` : ruleFor(v, tense, subj[1]);
    t.person = subj[1];
    t.tense = tense;
    t.ask = k;
    t.speak = `${t.q} ${segText(t.seg)}`;
    t.m = meta({ dv: k === 'konj' ? 1.0 : dv(v) * 0.5, dp: dp(subj[1]), no: p.o.length, adv: p.a ? 1 : 0, kw: k === 'aux' ? 0.3 : k === 'konj' ? (tense === 'praet' ? 1.1 : 0.8) : 0.7 });
    return t;
  }
  /** Verben, bei denen das Hilfsverb eindeutig ist (Verbfrage ohne Satz): nie solche mit regional/je nach Bedeutung verschiedenem Hilfsverb */
  const VAUX = VD.VERBS.filter((v) => isMain(v) && v.aux !== 'b' && !AMB.has(v.inf) && !AMB.has(baseOf(v)) && !NOPERF.has(v.inf));
  const HILF = [null,
    { k: ['aux'], v: union(P.W1, P.S1n), pers: [3], n: 2, adv: 1 },
    { k: ['aux'], v: union(P.W1, P.W2, P.S1), pers: [1, 3, 4, 6], n: 2, adv: 0.7 },
    { k: ['aux'], v: union(P.W2, P.S1, P.S2, P.SEP1), pers: [1, 3, 4, 6], n: 3, adv: 0.5 },
    { k: ['konj', 'aux', 'aux', 'aux'], v: union(P.AUX, P.S2), pers: ALLP, n: 3, adv: 0.5, tense: ['pres'] },
    { k: ['konj', 'aux', 'fut'], v: union(P.AUX, P.S2, P.SEP), pers: ALLP, n: 3, adv: 0.4, tense: ['pres', 'praet'] },
    { k: ['fut', 'konj', 'aux', 'vaux'], v: union(P.AUX, P.S2, P.SEP, P.U), pers: ALLP, n: 4, adv: 0.4, tense: ['pres', 'praet'] },
    { k: ['fut', 'konj', 'aux', 'vaux'], v: union(P.AUX, P.S3, P.SEP, P.U, P.WK), pers: ALLP, n: 4, adv: 0.2, tense: ['pres', 'praet'] },
    { k: ['fut', 'konj', 'aux', 'vaux'], v: union(P.AUX, P.S3, P.SEP, P.U, P.WK), pers: ALLP, n: 5, adv: 0, tense: ['pres', 'praet'] },
  ];
  function genHilf(lv) {
    const c = HILF[lv];
    for (let i = 0; i < 100; i++) {
      const k = pick(c.k);
      if (k === 'vaux') {
        const v = pick(VAUX.filter((x) => !(x.f === 3) || lv >= 7));
        return makeHilf(lv, { k, v: v.inf });
      }
      const tense = k === 'aux' ? 'perf' : k === 'fut' ? 'fut' : pick(c.tense || ['pres']);
      const r = choose({
        verbs: () => (k === 'konj' ? P.AUX.filter((v) => tense === 'praet' || v === WERDEN) // im Präsens nur „werden“: ich bin, du hast sind für Zehnjährige keine Aufgabe mehr
          : c.v().filter((v) => !AUXSKIP(v, k))),
        tense, persons: c.pers,
      });
      if (!r) continue;
      const p = { k, v: r.v.inf, r: r.fr.rest, s: r.s, t: tense, a: advOf(tense, c.adv, r.fr), n: c.n };
      return makeHilf(lv, p);
    }
    throw new Error('hilf: nichts gefunden ' + lv);
  }
  /** Für „haben oder sein?“ und „werden“ eignen sich nur Verben, die nicht selbst Hilfsverb sind (Ausnahme: die Beugungsfrage) */
  function AUXSKIP(v, k) { return k !== 'konj' && !isMain(v); }

  /* ---------- trenn: trennbare Verben ---------- */
  const PFX_OK = ['ab', 'an', 'auf', 'aus', 'ein', 'fern', 'hin', 'los', 'mit', 'nach', 'vor', 'weg', 'zu', 'zurück'];
  function pieces(v, tense, p, nd) {
    const f = fin(v, tense, p);
    const e = v.pre;
    const st = baseOf(v);
    const pool = [[v.inf, f + e], [st], [fin(v, tense, p === 3 ? 4 : 3)], [v.pii], [fin(v, tense === 'pres' ? 'praet' : 'pres', p)], [fin(v, 'pres', 2) || fin(v, 'pres', 5)]];
    return { f, e, wrong: takeFrom(pool.map((g) => g.filter((x) => x !== e && x !== f)), nd, '') };
  }
  function makeTrenn(lv, p) {
    const v = byInf.get(p.v), k = p.k;
    const t = base('trenn', lv, k, k === 'klam' ? 'slots' : 'pick', p);
    t.verb = v.inf;
    if (k === 'klam') {
      const subj = p.s, fr = frameOf(p), tense = p.t;
      const sent = realize(fr, subj, tense, p.a);
      const pc = pieces(v, tense, subj[1], p.nd);
      if (!p.o) p.o = shuffle([pc.f, pc.e].concat(pc.wrong));
      t.seg = segments(sent, ['fin', 'end']);
      t.full = sent.text;
      t.q = `Setze die Teile von „${v.inf}“ ein. Zeit: ${tname(tense)}.`;
      t.opts = p.o.slice();
      t.a = [pc.f, pc.e];
      t.gaps = 2;
      t.tip = TIP.klam;
      t.rule = `${ruleFor(v, tense, subj[1])}`;
      t.person = subj[1];
      t.tense = tense;
      t.speak = `${t.q} ${segText(t.seg)}`;
      t.m = meta({ dv: dv(v) - 0.7 + 0.3, dp: dp(subj[1]), no: p.o.length - 1, adv: p.a ? 1 : 0, gaps: 2, kw: 1.2 + (tense === 'praet' ? 0.3 : 0) });
    } else if (k === 'ptz') {
      const correct = v.pii;
      if (!p.o) {
        const pre = v.pre;
        let wrong;
        if (pre) {
          const bv = byInf.get(baseOf(v));
          const bpii = bv ? bv.pii : v.pii.slice(pre.length);
          const stem = /(eln|ern)$/.test(v.inf) ? v.inf.slice(pre.length, -1) : v.inf.slice(pre.length, -2);
          wrong = [v.inf, 'ge' + v.pii, pre + 'ge' + stem + 't', pre + bpii.replace(/^ge/, ''), pre + v.pt[2]];
        } else {
          wrong = [v.inf, 'ge' + v.pii, v.pt[2], 'ge' + infStem(v) + 't', v.pr[2]];
        }
        wrong = wrong.filter((x) => x && x !== correct && (x === v.inf || x === v.pt[2] || !isWord(x)));
        p.o = withAnswer(correct, takeFrom([wrong], p.n - 1, correct));
      }
      t.seg = [{ s: v.inf }, { s: '→' }, { s: 'Perfekt:' }, { s: 'hat/ist …' }, { gap: 0 }];
      t.q = `Welches Partizip II gehört zu „${v.inf}“?`;
      t.opts = p.o.slice();
      t.a = correct;
      t.tip = TIP.ptz;
      t.rule = v.pre ? `Bei dem trennbaren Verb „${v.inf}“ steht „ge“ zwischen Vorsilbe und Verb: ${v.pii}.` : `Bei „${v.inf}“ steht kein „ge-“ vorn: ${v.pii}.`;
      t.full = v.pii;
      t.speak = t.q;
      t.m = meta({ dv: dv(v) + (v.pre ? 0 : 0.4), no: p.o.length, kw: 1.0 });
    } else { // wahl: Welches Verb ist trennbar?
      const correct = v.inf;
      if (!p.o) {
        const pool = VD.VERBS.filter((w) => !w.pre && w.f <= 2 && w.inf !== v.inf && isMain(w) && !/^(an|ab|auf|aus|ein|mit|vor|weg|zu|hin|los|nach)/.test(w.inf));
        const unt = pool.filter((w) => w.kind);
        const pl = pool.filter((w) => !w.kind);
        p.o = withAnswer(correct, takeFrom([shuffle(unt.map((w) => w.inf)).slice(0, 2).concat(pl.map((w) => w.inf))], p.n - 1, correct));
      }
      t.seg = [];
      t.q = 'Welches Verb ist trennbar?';
      t.opts = p.o.slice();
      t.a = correct;
      t.tip = TIP.wahl;
      t.rule = `„${v.inf}“ ist trennbar: „er ${v.pr[2]} … ${v.pre}“. Die Vorsilbe „${v.pre}“ steht am Satzende.`;
      t.full = v.inf;
      t.speak = t.q;
      t.m = meta({ dv: dv(v), no: p.o.length, kw: 0.9 });
    }
    return t;
  }
  const TRENN = [null,
    { k: ['wahl'], v: union(P.SEPw.filter((v) => v.f <= 2 && v.inf !== 'vorbereiten')), n: 3 }, // 11 schwache trennbare Verben (statt 6), damit sich in einer Runde keine wiederholen
    { k: ['klam'], v: union(P.SEP1.filter((v) => v.typ === 'schwach' && ['ein', 'aus', 'an', 'auf'].includes(v.pre))), t: ['pres'], pers: [3], nd: 1, adv: 0 },
    { k: ['klam'], v: union(P.SEP1), t: ['pres'], pers: [1, 3, 4, 6], nd: 1, adv: 0 },
    { k: ['ptz', 'wahl'], v: union(P.SEPw, P.SEP1), n: 3, t: ['pres'], pers: [3], nd: 1 },
    { k: ['wahl', 'klam'], v: union(P.SEP), t: ['pres'], pers: [1, 3, 4, 6], nd: 2, n: 3, adv: 0.3 },
    { k: ['klam', 'ptz'], v: union(P.SEP), t: ['pres', 'praet'], pers: [1, 3, 4, 6], nd: 2, n: 3, adv: 0.4 },
    { k: ['klam', 'ptz'], v: union(P.SEP, P.U, P.WK), t: ['pres', 'praet'], pers: ALLP, nd: 3, n: 4, adv: 0.2 },
    { k: ['klam', 'klam', 'ptz', 'wahl'], v: union(P.SEP, P.U, P.WK), t: ['pres', 'praet'], pers: ALLP, nd: 4, n: 5, adv: 0 },
  ];
  function genTrenn(lv) {
    const c = TRENN[lv];
    for (let i = 0; i < 100; i++) {
      const k = pick(c.k);
      if (k === 'klam') {
        const tense = pick(c.t);
        const r = choose({ verbs: () => c.v().filter((v) => v.pre), tense, persons: c.pers });
        if (!r) continue;
        return makeTrenn(lv, { k, v: r.v.inf, r: r.fr.rest, s: r.s, t: tense, a: advOf(tense, c.adv || 0, r.fr), nd: c.nd });
      }
      if (k === 'ptz') {
        const pool = c.v().filter((v) => v.pre || v.kind);
        const v = pick(lv < 7 ? pool.filter((x) => x.pre) : pool);
        return makeTrenn(lv, { k, v: v.inf, n: c.n || 3 });
      }
      // wahl: das richtige Verb ist trennbar
      const v = pick(c.v().filter((x) => x.pre && x.f <= 2));
      return makeTrenn(lv, { k, v: v.inf, n: c.n || 3 });
    }
    throw new Error('trenn: nichts gefunden ' + lv);
  }

  /* ---------- reise: Sätze umformen ---------- */
  const REISE_Q = {
    praet: 'Reise in die Vergangenheit: Sage den Satz in der Mitvergangenheit (Präteritum).',
    perf: 'Reise in die Vergangenheit: Sage den Satz im Perfekt (vollendete Gegenwart).',
    fut: 'Reise in die Zukunft: Sage den Satz in der Zukunft (Futur I).',
    pres: 'Reise zurück in die Gegenwart: Sage den Satz im Präsens.',
  };
  function bankFor(v, to, p, nd) {
    const pst = v.aux === 's' ? 'sein' : 'haben';
    if (to === 'perf') {
      const correct = fin(v, 'perf', p);
      const ov = (v.aux === 's' ? HABEN : SEIN).pr[p - 1];
      const wp = (v.aux === 's' ? SEIN : HABEN).pr.filter((x, i) => i !== p - 1);
      const wrong = takeFrom([[ov], [fin(v, 'pres', p), fin(v, 'praet', p)], wp, [v.pt[2], v.inf]].map((g) => g.filter((x) => x && x !== v.pii && x !== correct)), nd, '');
      return { slot1: correct, slot2: v.pii, wrong };
    }
    // fut
    const correct = WERDEN.pr[p - 1];
    const wrongA = takeFrom([[fin(v, 'pres', p), fin(v, 'praet', p)], WERDEN.pr.filter((x, i) => i !== p - 1), [v.pr[2], v.pt[2]]].map((g) => g.filter((x) => x && x !== v.inf && x !== correct)), nd, '');
    return { slot1: correct, slot2: v.inf, wrong: wrongA };
  }
  function makeReise(lv, p) {
    const v = byInf.get(p.v), fr = frameOf(p), subj = p.s, to = p.to, from = p.from;
    const src = realize(fr, subj, from, p.sa);
    const tgt = realize(fr, subj, to, p.a);
    const two = to === 'perf' || to === 'fut' || !!v.pre;
    const t = base('reise', lv, 'reise', two ? 'slots' : 'pick', p);
    t.verb = v.inf;
    t.src = src.text;
    t.srcTense = from;
    t.full = tgt.text;
    t.tense = to;
    t.person = subj[1];
    t.q = REISE_Q[to];
    if (two) {
      let a1, a2, wrong;
      if (to === 'perf' || to === 'fut') { const b = bankFor(v, to, subj[1], p.nd); a1 = b.slot1; a2 = b.slot2; wrong = b.wrong; } else { const pc = pieces(v, to, subj[1], p.nd); a1 = pc.f; a2 = pc.e; wrong = pc.wrong; }
      if (!p.o) p.o = shuffle([a1, a2].concat(wrong));
      t.seg = segments(tgt, ['fin', 'end']);
      t.opts = p.o.slice();
      t.a = [a1, a2];
      t.gaps = 2;
    } else {
      const o = optsBild(to === 'praet' ? 'prat' : 'pers', v, subj[1], p.n);
      const correct = fin(v, to, subj[1]);
      if (!p.o) {
        const extra = [fin(v, from, subj[1])].concat(from === 'perf' ? [v.pii] : from === 'fut' ? [v.inf] : []);
        const groups = [extra.filter((x) => x && x !== correct), o.wrong];
        p.o = withAnswer(correct, takeFrom(groups, p.n - 1, correct));
      }
      t.seg = segments(tgt, ['fin']);
      t.opts = p.o.slice();
      t.a = correct;
    }
    t.tip = TIP['reise_' + to];
    t.rule = ruleFor(v, to, subj[1]);
    t.speak = `${t.q} ${src.text}`;
    t.m = meta({ dv: dv(v), dp: dp(subj[1]), no: Math.max(2, (t.opts.length - (two ? 1 : 0))), adv: p.a ? 1 : 0, gaps: two ? 2 : 0, kw: { praet: 0.3, perf: 1.0, fut: 0.7, pres: 0.1 }[to] + (from !== 'pres' ? 0.6 : 0) });
    return t;
  }
  const REISE = [null,
    { to: ['praet'], from: ['pres'], v: union(P.W1), pers: [3], n: 3, nd: 1, adv: 1 },
    { to: ['fut', 'praet'], from: ['pres'], v: union(P.W1, P.W2), pers: [3, 6], n: 3, nd: 1, adv: 1 },
    { to: ['perf', 'fut', 'praet'], from: ['pres'], v: union(P.W1, P.W2, P.S1n), pers: [3, 6], n: 3, nd: 2, adv: 1 },
    { to: ['perf', 'fut', 'praet'], from: ['pres'], v: union(P.W2, P.S1), pers: [1, 3, 4, 6], n: 3, nd: 2, adv: 0.8 },
    { to: ['perf', 'fut', 'praet'], from: ['pres'], v: union(P.W2, P.S1, P.S2), pers: ALLP, n: 4, nd: 3, adv: 0.5 },
    { to: ['pres', 'praet', 'perf', 'fut'], from: ['perf', 'fut', 'pres'], v: union(P.W2, P.S1, P.S2, P.SEP1), pers: ALLP, n: 4, nd: 3, adv: 0.5 },
    { to: ['pres', 'praet', 'perf', 'fut'], from: ['perf', 'fut', 'praet', 'pres'], v: union(P.S2, P.S3, P.SEP, P.WK), pers: ALLP, n: 4, nd: 3, adv: 0.3 },
    { to: ['pres', 'praet', 'perf', 'fut'], from: ['perf', 'fut', 'praet', 'pres'], v: union(P.S3, P.SEP, P.U, P.WK, P.W2), pers: ALLP, n: 4, nd: 4, adv: 0 },
  ];
  function genReise(lv) {
    const c = REISE[lv];
    for (let i = 0; i < 200; i++) {
      const to = pick(c.to);
      const from = pick(c.from.filter((f) => f !== to));
      if (!from) continue;
      const r = choose({
        verbs: c.v,
        tense: () => to,
        persons: c.pers,
        verbOk: (v, s) => usable(v, from, s[1]) && usable(v, to, s[1]),
      });
      if (!r) continue;
      // Umformen ändert die Zeitform, nicht die Bedeutung: zwischen Mitvergangenheit und Perfekt bleibt das Zeitwort („Gestern …“ → „Gestern …“)
      const sa = advOf(from, from === 'pres' ? 0.5 : 1, r.fr);
      const bothPast = (from === 'praet' || from === 'perf') && (to === 'praet' || to === 'perf');
      const p = { v: r.v.inf, r: r.fr.rest, s: r.s, from, to, sa, a: bothPast ? sa : advOf(to, c.adv, r.fr), n: c.n, nd: c.nd };
      return makeReise(lv, p);
    }
    throw new Error('reise: nichts gefunden ' + lv);
  }

  /* ======================= Fertigkeiten ======================= */
  def({
    id: 'zeit', title: 'Zeit erkennen', icon: '🕰️',
    levels: [
      'Stufe 1: einfache Sätze, drei Zeiten (Gegenwart, Mitvergangenheit, Zukunft), ein Zeitwort am Satzanfang verrät die Zeit (gestern, jetzt, morgen)',
      'Stufe 2: dazu starke Verben, mehrere Personen',
      'Stufe 3: vier Zeiten – dazu das Perfekt (vollendete Gegenwart); nicht mehr jeder Satz hat ein Zeitwort',
      'Stufe 4: häufige starke und schwache Verben, nur noch etwa jeder zweite Satz hat ein Zeitwort',
      'Stufe 5: alle Personen, kaum noch Zeitwörter, die Form des Verbs entscheidet',
      'Stufe 6: trennbare Verben (Vorsilbe am Satzende), Verben mit be-, ver-, er-, ent- und auf -ieren',
      'Stufe 7: längere Sätze, seltene Verben, Mehrzahl',
      'Stufe 8: schwierigste Sätze ohne Zeitwort, auch sein, haben und werden als eigenständige Verben',
    ],
    gen: (lv) => genZeit(lv), build: (lv, k, p) => makeZeit(lv, JSON.parse(JSON.stringify(p))),
  });
  def({
    id: 'bild', title: 'Zeiten bilden', icon: '🔧',
    levels: [
      'Stufe 1: Personalform im Präsens (ich, er, wir) mit schwachen Verben, Auswahl aus drei Formen',
      'Stufe 2: alle Personen (auch du und ihr), häufige Verben',
      'Stufe 3: Mitvergangenheit (Präteritum) schwacher Verben, dazu der Vokalwechsel (er fängt, du liest)',
      'Stufe 4: Partizip II (Perfekt) und Präteritum, dazu einfache starke Verben (gehen – ging – gegangen)',
      'Stufe 5: Vokalwechsel-Falle (du isst, du läufst, er liest) und starke Verben in allen Zeiten',
      'Stufe 6: Zukunft (nach „werden“ steht die Grundform), Auswahl aus vier Formen',
      'Stufe 7: seltene und unregelmäßige Verben (bringen – brachte, wissen), Verben mit be-, ver-, er-, ent- und auf -ieren',
      'Stufe 8: alle Verben und alle Personen gemischt, kaum Hilfen im Satz',
    ],
    gen: (lv) => genBild(lv), build: (lv, k, p) => makeBild(lv, JSON.parse(JSON.stringify(p))),
  });
  def({
    id: 'stamm', title: 'Stammformen', icon: '🌳',
    levels: [
      'Stufe 1: schwache Verben (machen – machte – gemacht): fehlende Form wählen, Auswahl aus drei Formen',
      'Stufe 2: häufige schwache und erste starke Verben (gehen – ging – gegangen)',
      'Stufe 3: dazu „Wie heißt die Grundform?“ (zu „wir spielten“ oder „gesagt“)',
      'Stufe 4: starke Verben mit Vokalwechsel (sehen – sah – gesehen), Grundform zu starken Formen',
      'Stufe 5: ganze Zeile aus drei Stammformen-Zeilen wählen, Grundform auch zu Präsensformen (er gibt)',
      'Stufe 6: seltenere starke und unregelmäßige Verben (bringen – brachte – gebracht), vier Antworten',
      'Stufe 7: dazu Verben mit be-, ver-, er-, ent-: Partizip ohne ge- (verlieren – verlor – verloren)',
      'Stufe 8: alle Verben, Grundform zu jeder Person und Zeit, vier Antworten',
    ],
    gen: (lv) => genStamm(lv), build: (lv, k, p) => makeStamm(lv, JSON.parse(JSON.stringify(p))),
  });
  def({
    id: 'hilf', title: 'Hilfsverben', icon: '🧰',
    levels: [
      'Stufe 1: haben oder sein im Perfekt (er hat gespielt, er ist gegangen), nur dritte Person, zwei Antworten',
      'Stufe 2: mehrere Personen (ich habe, wir sind), zwei Antworten',
      'Stufe 3: drei Antworten, dazu falsche Personen als Fallen; Verben der Bewegung und der Veränderung',
      'Stufe 4: alle Personen, häufige starke Verben; dazu die Formen von „werden“ (du wirst) als Vorbereitung auf die Zukunft',
      'Stufe 5: dazu die Mitvergangenheit von sein, haben und werden (war, hatte, wurde) und das Hilfsverb „werden“ in der Zukunft',
      'Stufe 6: „Mit welchem Hilfsverb bildet man das Perfekt von …?“, vier Antworten',
      'Stufe 7: seltene Verben, trennbare und untrennbare Verben (ist eingeschlafen, hat besucht)',
      'Stufe 8: alles gemischt, vier Antworten, kein Zeitwort als Hilfe',
    ],
    gen: (lv) => genHilf(lv), build: (lv, k, p) => makeHilf(lv, JSON.parse(JSON.stringify(p))),
  });
  def({
    id: 'trenn', title: 'Trennbare Verben', icon: '✂️',
    levels: [
      'Stufe 1: „Welches Verb ist trennbar?“ – Verben mit Vorsilbe erkennen (einsteigen, aufräumen)',
      'Stufe 2: Verb und Vorsilbe in die Satzklammer setzen (Mia steigt in den Bus ein), schwache Verben, dritte Person',
      'Stufe 3: häufige trennbare Verben, mehrere Personen',
      'Stufe 4: Partizip II trennbarer Verben (aufgeräumt, abgeholt): ge steht in der Mitte, dazu „Welches Verb ist trennbar?“',
      'Stufe 5: „Welches Verb ist trennbar?“ und Satzklammer gemischt, mehr Vorsilben (ab, an, auf, aus, ein, mit, vor, weg, zu)',
      'Stufe 6: Satzklammer auch in der Mitvergangenheit (Sie stieg ein), alle trennbaren Verben',
      'Stufe 7: dazu untrennbare Verben und Verben auf -ieren: Partizip ohne ge- (besucht, telefoniert); alle Personen',
      'Stufe 8: alles gemischt, mehr falsche Bausteine zur Auswahl',
    ],
    gen: (lv) => genTrenn(lv), build: (lv, k, p) => makeTrenn(lv, JSON.parse(JSON.stringify(p))),
  });
  def({
    id: 'reise', title: 'Sätze umformen', icon: '🚀',
    levels: [
      'Stufe 1: Satz in die Mitvergangenheit umformen (Verbform wählen), schwache Verben',
      'Stufe 2: dazu Zukunft: „werden“ und Grundform in die Satzklammer setzen',
      'Stufe 3: dazu Perfekt: haben oder sein und Partizip II in die Satzklammer setzen',
      'Stufe 4: häufige starke Verben, mehrere Personen',
      'Stufe 5: alle Personen, mehr falsche Bausteine zur Auswahl',
      'Stufe 6: auch zurück: aus Perfekt oder Zukunft in die Gegenwart; trennbare Verben',
      'Stufe 7: von jeder Zeit in jede andere Zeit, seltenere Verben',
      'Stufe 8: alle Verben und Zeiten, viele falsche Bausteine',
    ],
    gen: (lv) => genReise(lv), build: (lv, k, p) => makeReise(lv, JSON.parse(JSON.stringify(p))),
  });
  SKILLS.forEach((sk) => { sk.solve = (t) => Z.solve(t); });
  Z.SKILLS = SKILLS;
  Z.byId = (id) => SKILLS.find((s) => s.id === id);
  Z.ids = SKILLS.map((s) => s.id);
  Z.gen = (id, lv) => Z.byId(id).gen(clampLv(lv));
  Z.build = (id, k, p) => Z.byId(id).build(clampLv((p && p.lv) || 1), k, p);
  Z.sample = (id, lv, n) => Array.from({ length: n }, () => Z.gen(id, lv));
  Z.PFX_OK = PFX_OK;
  Z.AMB = AMB;

  /* ======================= Antwort prüfen, Lint, Verify, Maß ======================= */
  Z.check = function (t, given) {
    if (t.ui === 'slots') return Array.isArray(given) && given.length === t.a.length && given.every((x, i) => x === t.a[i]);
    return given === t.a;
  };
  Z.lint = function (t) {
    const bad = [];
    if (!t || typeof t !== 'object') return ['keine Aufgabe'];
    if (typeof t.skill !== 'string' || !t.skill) bad.push('skill fehlt');
    if (!Number.isInteger(t.lv) || t.lv < 1 || t.lv > K.MAX_LEVEL) bad.push('lv ' + t.lv);
    if (typeof t.k !== 'string' || !t.k) bad.push('k fehlt');
    if (!t.p || typeof t.p !== 'object') bad.push('p fehlt');
    if (!['plaque', 'pick', 'slots'].includes(t.ui)) bad.push('ui ' + t.ui);
    if (typeof t.q !== 'string' || t.q.length < 8 || t.q.length > 140) bad.push('q Länge ' + (t.q && t.q.length));
    const all = JSON.stringify([t.q, t.tip, t.rule, t.opts, t.seg, t.full, t.src].map((x) => (x === undefined ? '' : x)));
    if (/undefined|NaN|null|\[object/.test(all)) bad.push('Text enthält undefined/NaN/null');
    if (typeof t.tip !== 'string' || t.tip.length < 30 || t.tip.length > 330) bad.push('tip Länge ' + (t.tip && t.tip.length));
    if (typeof t.rule !== 'string' || t.rule.length < 15 || t.rule.length > 330) bad.push('rule Länge ' + (t.rule && t.rule.length));
    if (/ {2}/.test(t.q) || /^\s|\s$/.test(t.q)) bad.push('q Leerraum');
    if (!Array.isArray(t.opts) || t.opts.length < 2 || t.opts.length > 7 || new Set(t.opts).size !== t.opts.length) bad.push('opts');
    if (!Array.isArray(t.seg) || (!t.seg.length && t.k !== 'wahl')) bad.push('seg');
    if (t.ui === 'slots') {
      if (!Array.isArray(t.a) || t.a.length !== 2 || t.a.some((x) => t.opts.indexOf(x) < 0) || t.a[0] === t.a[1]) bad.push('slots: Antwort nicht in der Auswahl');
      const gaps = (t.seg || []).filter((x) => x.gap !== undefined).length;
      if (gaps !== 2) bad.push('slots: Lücken ' + gaps);
    } else {
      if (t.opts && t.opts.indexOf(t.a) < 0) bad.push('a nicht in opts');
      const gaps = (t.seg || []).filter((x) => x.gap !== undefined).length;
      if (t.ui === 'pick' && t.k !== 'wahl' && t.k !== 'inf' && gaps !== 1) bad.push('pick: Lücken ' + gaps);
    }
    if (t.ui === 'plaque' && t.opts.some((x) => !TN[x])) bad.push('plaque: Zeitform');
    return bad;
  };
  /** Eigener Löser im Spiel: errechnet die Antwort aus Verb, Person und Zeit direkt aus der Verbtabelle (nicht aus t.a); Z.verify vergleicht beides.
      Die UNABHÄNGIGE Prüfung (eigener Konjugator, eigene Satzanalyse) steht in tests/lib/zeit-pruefung.js. */
  Z.solve = function (t) {
    const v = byInf.get(t.verb);
    const p = t.person;
    switch (t.k) {
      case 'zeit': return t.p.t;
      case 'pers': case 'vokal': case 'konj': return fin(v, t.tense, p);
      case 'prat': return t.skill === 'stamm' ? v.pt[2] : fin(v, t.tense, p);
      case 'pii': return v.pii;
      case 'futinf': return v.inf;
      case 'aux': return fin(v, 'perf', p);
      case 'fut': return WERDEN.pr[p - 1];
      case 'vaux': return v.aux === 's' ? 'sein' : 'haben';
      case 'inf': return v.inf;
      case 'reihe': return `${v.pt[2]} – ${v.pii}`;
      case 'wahl': return v.inf;
      case 'ptz': return v.pii;
      case 'klam': return [fin(v, t.tense, p), v.pre];
      case 'reise': {
        const e = endOf(v, t.tense);
        return e ? [fin(v, t.tense, p), e] : fin(v, t.tense, p);
      }
      default: throw new Error('Art ' + t.k);
    }
  };
  /** Innere Eindeutigkeit (die unabhängige Prüfung steht in tests/lib/zeit-pruefung.js). */
  Z.verify = function (t) {
    const bad = [];
    try {
      const sv = Z.solve(t);
      if (JSON.stringify(sv) !== JSON.stringify(t.a)) bad.push(`Löser ${JSON.stringify(sv)} ≠ Antwort ${JSON.stringify(t.a)}`);
    } catch (e) { bad.push('Löser: ' + e.message); }
    if (t.ui === 'slots') {
      const hits = [];
      t.opts.forEach((x, i) => t.opts.forEach((y, j) => { if (i !== j && x === t.a[0] && y === t.a[1]) hits.push([x, y]); }));
      if (hits.length !== 1) bad.push('Treffer in der Satzklammer: ' + hits.length);
    } else if (t.opts.filter((o) => o === t.a).length !== 1) bad.push('Antwort nicht genau einmal');
    if (t.ui === 'pick' && t.k !== 'wahl' && t.k !== 'inf' && t.k !== 'reihe' && t.k !== 'vaux') {
      const g = (t.seg || []).find((x) => x.gap !== undefined);
      if (!g) bad.push('keine Lücke');
    }
    return bad;
  };
  /** Schwierigkeitsmaß (nur Tests) */
  Z.metric = function (t) {
    const m = t.m;
    return m.dv + m.dp + 0.5 * (m.no - 2) + (m.adv ? 0 : 0.6) + m.sep * 0.2 + m.gaps * 0.3 + m.kw;
  };
})();
