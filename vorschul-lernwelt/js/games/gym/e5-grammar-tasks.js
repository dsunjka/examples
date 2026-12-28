/* ==========================================================================
   Station „Grammar Workshop“ (E5.2, Klasse 5): Erzeuger der acht Fertigkeiten mit je acht Stufen, Teil 1
   (Plural und Artikel, Genitiv, Pronomen, Mengenwörter). Teil 2 (Verben, Satzbau, Verneinung, Fragen): e5-grammar-tasks2.js.
   Vorher laden: e5-grammar-daten.js, e5-grammar-daten2.js, e5-grammar-kern.js.

   Regeln für Aufgaben: Die Frage (q) und say sind deutsch (die deutsche Gerätestimme liest sie vor); alles Englische steht in satz, oben,
   text, steine, worte. en = richtiger englischer Satz, den das Kind vorher anhören darf; enL = Satz zum Anhören nach der Auflösung.
   Zu jeder falschen Auswahl gehört ein eigenes why; getippte und gebaute Sätze erklärt E.diagnose mit den Regeln der Aufgabe.
   ========================================================================== */
(function () {
  'use strict';
  const LT = window.LT;
  const G = LT.gym;
  const E = G.e5grammar;
  const D = E.daten;
  const { cap, satz, passt, uniq } = E;
  const ZW = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];

  /* ======================= Werkzeug für alle Fertigkeiten ======================= */
  /** Eintrag ziehen; bei der Wiederholung (fix.id) genau den gemerkten. Zieht immer gleich viel Zufall. */
  const nimm = (R, liste, fix, id) => { const f = id || ((e) => e.satz || e.id || e.sg); let e = R.pick(liste); if (fix && fix.id != null) e = liste.find((x) => f(x) === fix.id) || e; return e; };
  /** Antworten: [[Text, Erklärung, warum falsch], …], die erste ist richtig */
  const auswahl = (R, liste) => R.shuffle(liste.filter((x, i) => liste.findIndex((y) => y[0] === x[0]) === i).map(([text, why]) => ({ v: text, text, why: why || null })));
  const wahl = (o) => Object.assign({ type: 'e5-grammar-wahl' }, o);
  const bauen = (R, o) => {
    // steine: richtige Folge; extra: überzählige Bausteine. Kein Baustein verrät durch einen Punkt oder Großbuchstaben seinen Platz.
    const alle = o.steine.map((w, i) => ({ w, i })).concat((o.extra || []).map((w) => ({ w, i: -1 })));
    let m = R.shuffle(alle);
    for (let n = 0; n < 6 && o.steine.every((_, i) => m[i].i === i); n++) m = R.shuffle(alle);
    const t = Object.assign({ type: 'e5-grammar-bauen' }, o, { steine: m.map((x) => x.w), a: o.steine.map((_, i) => m.findIndex((x) => x.i === i)), rest: (o.extra || []).length });
    delete t.extra; delete t.regeln; delete t.ordnung;
    t.explain = (given) => E.diagnose([].concat(given).map((i) => t.steine[Number(i)]).join(' '), t.acc, o.regeln, o.ordnung);
    t.enL = t.loesung;
    return t;
  };
  const tippen = (o) => {
    const t = Object.assign({ type: 'e5-grammar-tippen' }, o);
    delete t.regeln; delete t.ordnung;
    t.explain = (given) => E.diagnose(given, t.acc, o.regeln, o.ordnung);
    t.enL = t.loesung;
    return t;
  };
  /** Erklärung zu einem getippten Wort */
  function wortWhy(given, acc, regeln) {
    const g = E.roh(given), ohne = (s) => E.roh(s).replace(/'/g, '');
    if ([].concat(acc).some((a) => ohne(a) === ohne(g))) return 'Fast! Nur der Apostroph (’) fehlt oder steht an der falschen Stelle.';
    for (const f of regeln || []) { const x = f(g, given); if (x) return x; }
    const nah = [].concat(acc).some((a) => { const b = E.roh(a); return b.length > 3 && g.length > 2 && b !== g && nahe(g, b); }) && !g.split(' ').every(E.bekannt);
    return nah ? `Fast! Prüfe die Schreibung von „${String(given).trim()}“ Buchstabe für Buchstabe.` : `„${String(given).trim()}“ passt hier nicht.`;
  }
  /** höchstens zwei Buchstaben Unterschied */
  function nahe(a, b) {
    if (Math.abs(a.length - b.length) > 2) return false;
    let v = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) { const n = [i]; for (let j = 1; j <= b.length; j++) n[j] = Math.min(n[j - 1] + 1, v[j] + 1, v[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); v = n; }
    return v[b.length] <= (b.length > 5 ? 2 : 1);
  }
  /** Lücken: text mit [[0]], gaps [{ a, hint, regeln }] */
  const luecken = (o) => {
    const t = Object.assign({ type: 'e5-grammar-luecken' }, o, { gaps: o.gaps.map((g) => ({ a: g.a, hint: g.hint || '' })) });
    t.explain = (given, res) => (res.wrong.length > 1 ? `${res.wrong.length} Lücken stimmen noch nicht. Zur ersten davon: ` : t.gaps.length > 1 ? 'Eine Lücke stimmt noch nicht. ' : '') + wortWhy(given[res.wrong[0]], t.gaps[res.wrong[0]].a, o.gaps[res.wrong[0]].regeln);
    t.enL = T(t);
    return t;
  };
  const T = (t) => E.types.luecken.solutionText(t);
  /** Fehler finden: satz mit § an der falschen Stelle, falsch, richtig: [gültige Wörter]; tippen: verbessern */
  const fehler = (o) => {
    const s = o.satz, anfang = s.startsWith('§'), pos = s.split(' ').findIndex((w) => w.includes('§'));
    const f = anfang ? cap(o.falsch) : o.falsch;
    const t = Object.assign({ type: 'e5-grammar-fehler' }, o, { worte: s.replace('§', () => f).split(' '), i: pos, loesung: s.replace('§', () => (anfang ? cap(o.richtig[0]) : o.richtig[0])), w: o.richtig });
    ['satz', 'richtig', 'falsch', 'regeln', 'hier', 'vorher'].forEach((k) => delete t[k]);
    if (o.vorher) t.satz = o.vorher;
    t.explain = (given, res) => {
      if (res.code === 'stelle') return `„${t.worte[res.wrong[0]].replace(/[.,!?]+$/, '')}“ ist hier richtig. Der Fehler steckt an einer anderen Stelle.`;
      if (E.roh(given[1]) === E.roh(o.falsch)) return 'Die Stelle stimmt. Aber das ist noch das falsche Wort: Verbessere es.';
      return 'Die Stelle stimmt. ' + wortWhy(given[1], t.w, o.regeln);
    };
    t.enL = t.loesung;
    return t;
  };
  Object.assign(E, { nimm, auswahl, wahl, bauen, tippen, luecken, fehler, wortWhy, ZW });
  const FEHLER_Q = 'Ein Wort in diesem Satz ist falsch. Tippe es an und schreibe es richtig.';
  E.FEHLER_Q = FEHLER_Q;
  /** typografischer Apostroph in allem, was das Kind als Text liest; Vergleichswerte (acc, a, w, loesung) bleiben gerade */
  const schoen = (x) => (typeof x === 'string' ? x.replace(/'/g, '’') : x);
  const schoenAlle = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [schoen(k), schoen(v)]));
  function putzen(t) {
    if (!t) return t;
    t.tip = schoen(t.tip); t.sol = schoen(t.sol); t.q = schoen(t.q);
    if (t.options) t.options.forEach((o) => { o.why = schoen(o.why); });
    if (t.type === 'match') { t.left = t.left.map(schoen); t.right = t.right.map(schoen); t.a = schoenAlle(t.a); if (t.why) t.why = schoenAlle(t.why); }
    if (t.explain) { const f = t.explain; t.explain = (...x) => schoen(f(...x)); }
    return t;
  }
  const mix = (arten) => (lv, R, fix) => putzen(R.pick(arten[lv - 1])(R, fix, lv));
  E.mix = mix;
  /** Tafel mit englischen Beispielen für die Erklärkarte (als Zeichnung: Die deutsche Stimme liest sie nicht vor) */
  E.tafel = (zeilen) => {
    const h = zeilen.length * 30 + 20;
    return `<svg class="e5-grammar-tafel" viewBox="0 0 320 ${h}" xmlns="http://www.w3.org/2000/svg" lang="en" role="img" aria-label="Beispiele"><rect x="2" y="2" width="316" height="${h - 4}" rx="12" fill="#2f5d50" stroke="#a8703f" stroke-width="4"/>`
      + zeilen.map((z, i) => `<text x="160" y="${35 + i * 30 - 4}" text-anchor="middle" font-size="${z.length > 34 ? 15 : 17}" font-weight="700" fill="#fff">${schoen(z).replace(/ {3,}/g, '\u00a0\u00a0·\u00a0\u00a0').replace(/&/g, '&amp;').replace(/\*([^*]+)\*/g, '<tspan fill="#ffe08a">$1</tspan>')}</text>`).join('') + '</svg>';
  };

  /* ======================= 1. Plural und Artikel ======================= */
  const nomen = new Map(D.nomen.map((e) => [e.sg, e]));
  const UNREGEL = { child: ['childs', 'childrens'], man: ['mans', 'mens'], woman: ['womans', 'womens'], foot: ['foots', 'feets'], tooth: ['tooths', 'teeths'], mouse: ['mouses', 'mices'], goose: ['gooses', 'geeses'], snowman: ['snowmans', 'snowmens'], policeman: ['policemans', 'policemens'], sheep: ['sheeps', 'sheepes'] };
  /** typische falsche Plurale (keine englischen Wörter) */
  function falschePlurale(e) {
    const s = e.sg;
    if (e.art === 'un' || e.art === 'gl') return UNREGEL[s];
    if (e.art === 'ves') { const st = s.replace(/fe?$/, 'f'); return [st + 's', st + 'es']; }
    if (e.art === 'ies') return [s + 's', s + 'es'];
    if (e.art === 'ys') return [s.slice(0, -1) + 'ies'];
    if (e.art === 'os') return [s + 'es'];
    if (e.art === 'es') return /s$/.test(s) ? [] : [s + 's'];
    return /e$/.test(s) ? [] : [s + 'es'];
  }
  E.falschePlurale = falschePlurale;
  const PL_WHY = {
    s: 'Die Endung -es kommt nur nach einem Zischlaut (s, ss, sh, ch, x) und bei wenigen Wörtern auf -o. Hier reicht -s.',
    ys: 'Vor dem y steht ein Selbstlaut. Dann bleibt das y stehen und du hängst nur -s an.',
    os: 'Dieses Wort auf -o gehört zur großen Gruppe und bekommt nur ein -s.',
    ies: 'Vor dem y steht ein Mitlaut. Dann wird aus dem y die Endung -ies.',
    ves: 'Dieses Wort ändert im Plural seinen Schluss: Aus f oder fe wird -ves.',
    gl: 'Dieses Wort bekommt im Plural gar keine Endung.',
  };
  function pluralWhy(e, x) {
    x = E.roh(x);
    if (x === e.sg && e.art !== 'gl') return 'Das ist die Einzahl. Hier sind es mehrere, also brauchst du den Plural.';
    if (/'/.test(x)) return 'Ein Plural bekommt keinen Apostroph. Die Form mit ’s zeigt, wem etwas gehört.';
    if (e.art === 'un') return /^(childrens|mens|womens|feets|teeths|mices|geeses|snowmens|policemens)$/.test(x) ? 'Fast: Dieser Plural ist unregelmäßig, das zusätzliche -s ist zu viel.' : 'Dieses Wort bildet den Plural unregelmäßig, nicht mit -s.';
    if (e.art === 'es') return /o$/.test(e.sg) ? 'Dieses Wort auf -o gehört zu den wenigen, die -es bekommen.' : 'Nach einem Zischlaut (s, ss, sh, ch, x) kommt -es, damit man die Endung hört.';
    return PL_WHY[e.art];
  }
  const plRegeln = (e) => [(g) => (g === E.roh(e.sg) && e.art !== 'gl' || /'/.test(g) || falschePlurale(e).includes(g) ? pluralWhy(e, g) : null)];
  const PL_TIPP = {
    s: 'Die meisten Nomen bekommen im Plural einfach eine kurze Endung.',
    ys: 'Schau auf den Buchstaben vor dem y: Ist er ein Selbstlaut (a, e, i, o, u) oder ein Mitlaut?',
    os: 'Bei Wörtern auf -o gibt es zwei Gruppen. Hast du dieses Wort im Plural schon einmal gelesen? Die meisten bekommen -s, nur ganz wenige -es.',
    es: 'Sprich das Wort laut: Kann man am Ende ein einzelnes s noch hören?',
    ies: 'Schau auf den Buchstaben vor dem y: Ist er ein Selbstlaut (a, e, i, o, u) oder ein Mitlaut?',
    ves: 'Bei einigen Wörtern auf f oder fe verändert sich im Plural der Schluss.',
    un: 'Dieses Wort bildet den Plural nicht mit -s. Es verändert sich in der Mitte oder am Ende.',
    gl: 'Dieses Wort bildet den Plural nicht mit -s. Du kennst die Form vielleicht vom Bauernhof.',
  };
  const plTipp = (e) => (e.art === 'es' && /o$/.test(e.sg) ? PL_TIPP.os : PL_TIPP[e.art]);
  const plSol = (e) => `one ${e.sg}, two ${e.pl}: ` + (e.art === 'es' && /o$/.test(e.sg) ? 'Dieses Wort auf -o bekommt -es.' : { s: 'einfach -s anhängen.', ys: 'Selbstlaut vor dem y, darum nur -s.', os: 'Dieses Wort auf -o bekommt nur -s.', es: 'Nach einem Zischlaut kommt -es.', ies: 'Mitlaut vor dem y, darum -ies.', ves: 'Aus f oder fe wird -ves.', un: 'unregelmäßig, bitte merken.', gl: 'Einzahl und Plural sehen gleich aus.' }[e.art]);

  const einsViele = (arten) => (R, fix) => {
    const e = nimm(R, D.nomen.filter((x) => arten.includes(x.art)), fix), n = ZW[R.int(2, 9)];
    const l = [[e.pl]].concat(falschePlurale(e).map((x) => [x, pluralWhy(e, x)]), [[e.sg + "'s", pluralWhy(e, e.sg + "'s")], [e.sg, pluralWhy(e, e.sg)]].filter((x) => x[0] !== e.pl)).slice(0, 4);
    return wahl({ k: 'plural', id: e.sg, q: 'Eins und viele: Welche Form passt in die Lücke?', satz: `one ${e.sg} – ${n} ___`, de: e.de, options: auswahl(R, l), a: e.pl, tip: plTipp(e), sol: plSol(e), enL: `${n} ${e.pl}` });
  };
  const AAN = { v: 'beginnt mit einem Selbstlaut: an.', k: 'beginnt mit einem Mitlaut: a.', j: 'beginnt mit u oder eu, wird aber wie „ju“ gesprochen. Das ist kein Selbstlaut: a.', h: 'hat ein stummes h. Man hört zuerst einen Selbstlaut: an.', l: 'beginnt mit einem gesprochenen h: a.', w: 'wird am Anfang wie „w“ gesprochen (wie „won“): a.' };
  const AAN_TIPP = 'Achte auf den Klang, nicht auf den Buchstaben: Hörst du am Anfang des nächsten Wortes einen Selbstlaut?';
  const aan = (R, fix) => {
    const e = nimm(R, D.aan, fix), f = e.a === 'a' ? 'an' : 'a';
    return wahl({ k: 'a-an', id: e.satz, q: 'Was passt in die Lücke?', satz: e.satz, options: [{ v: 'a', text: 'a' }, { v: 'an', text: 'an' }].map((o) => (o.v === f ? Object.assign(o, { why: `„${e.wort}“ ${AAN[e.grund]}` }) : o)), shuffle: false, a: e.a, tip: AAN_TIPP, sol: `Entscheidend ist der Laut nach der Lücke: „${e.wort}“ ${AAN[e.grund]}`, enL: e.satz.replace('___', e.a) });
  };
  const LAUT_J = /^(uni|use|euro)/i, LAUT_H = /^(hour|honest)/;
  const sortA = (R) => {
    const l = R.shuffle(R.sample(D.gruppenA, 3).map((w) => [w, 'a']).concat(R.sample(D.gruppenAn, 3).map((w) => [w, 'an'])));
    const why = {};
    l.forEach(([w, a]) => { why[w] = LAUT_J.test(w) ? `„${w}“ beginnt wie „ju“, das ist kein Selbstlaut.` : LAUT_H.test(w) ? `Das h in „${w}“ ist stumm: Du hörst zuerst einen Selbstlaut.` : /^one-/.test(w) ? `„${w}“ beginnt wie „won“ mit einem w-Laut.` : a === 'an' ? `„${w}“ beginnt mit einem Selbstlaut.` : `„${w}“ beginnt mit einem Mitlaut. Es zählt nur das Wort direkt nach dem Artikel.`; });
    return { type: 'match', k: 'a-an-sortieren', q: 'Welcher unbestimmte Artikel gehört vor diese Wörter?', left: l.map((x) => x[0]), right: ['a', 'an'], a: Object.fromEntries(l), why, tip: AAN_TIPP, sol: 'an steht vor einem gesprochenen Selbstlaut, a vor allen anderen Lauten. Es zählt immer das Wort direkt danach.' };
  };
  const EST = { s: '+ s', ys: '+ s', os: '+ s', es: '+ es', ies: 'y → ies' };
  const sortPlural = (R) => {
    const aus = (a, n) => R.sample(D.nomen.filter((x) => a.includes(x.art)), n);
    const l = R.shuffle(aus(['ys', 'os', 's'], 2).concat(aus(['es'], 2), aus(['ies'], 2)));
    const why = {};
    l.forEach((e) => { why[e.sg] = `„${e.sg}“: ` + (e.art === 's' ? 'Es endet weder auf einen Zischlaut noch auf y.' : pluralWhy(e, 'x')); });
    return { type: 'match', k: 'plural-sortieren', q: 'Wie bilden diese Nomen den Plural?', left: l.map((e) => e.sg), right: ['+ s', '+ es', 'y → ies'], a: Object.fromEntries(l.map((e) => [e.sg, EST[e.art]])), why, tip: 'Prüfe den Schluss des Wortes: Zischlaut? Mitlaut + y? Sonst reicht meistens -s.', sol: l.map((e) => e.pl).join(', ') + '. Nach Zischlauten -es, nach Mitlaut + y wird es -ies.' };
  };
  const paareUnregel = (R) => {
    const l = R.sample(D.nomen.filter((x) => ['un', 'ves'].includes(x.art)), 5);
    return { type: 'match', k: 'plural-paare', q: 'Verbinde Einzahl und Plural.', left: l.map((e) => e.sg), right: l.map((e) => e.pl), a: Object.fromEntries(l.map((e) => [e.sg, e.pl])), why: Object.fromEntries(l.map((e) => [e.sg, `Suche zu „${e.sg}“ (${e.de}) die Form für mehrere.`])), tip: 'Die Anfangsbuchstaben bleiben gleich, nur die Mitte oder der Schluss ändert sich.', sol: 'Diese Plurale sind Lernwörter: ' + l.map((e) => `${e.sg} – ${e.pl}`).join(', ') + '.' };
  };
  const plSatz = (R, fix) => {
    const e = nimm(R, D.pluralsaetze.filter((x) => ['un', 'gl', 'ves'].includes(nomen.get(x.sg).art)), fix), n = nomen.get(e.sg);
    return wahl({ k: 'plural-satz', id: e.satz, q: 'Welche Pluralform passt in die Lücke?', satz: e.satz, de: `${n.de} → mehrere`, options: auswahl(R, [[n.pl]].concat(falschePlurale(n).map((x) => [x, pluralWhy(n, x)]), n.art === 'gl' ? [] : [[n.sg, pluralWhy(n, n.sg)]])), a: n.pl, tip: plTipp(n), sol: plSol(n), enL: e.satz.replace('___', n.pl) });
  };
  const ART_WHY = {
    beruf: ['Bei Berufen steht im Englischen ein unbestimmter Artikel (anders als im Deutschen).', 'Denke an Berufe: Sagt man auf Englisch wie im Deutschen einfach „Sie ist Ärztin“?'],
    zweit: ['Das Nomen kam gerade schon vor. Jetzt ist ein ganz bestimmtes gemeint, darum the.', 'Wurde das Tier oder die Sache im Satz davor schon genannt?'],
    einmalig: ['Davon gibt es hier nur genau eines (oder einen Höchsten), darum the.', 'Wie viele gibt es davon? Nur eines?'],
    tageszeit: ['Bei Tageszeiten heißt es in the morning, in the afternoon, in the evening.', 'Das ist ein fester Ausdruck für eine Tageszeit.'],
    nacht: ['Fester Ausdruck: at night, ganz ohne Artikel.', 'Achte auf das kleine Wort vor der Lücke. Mit „in“ wäre es anders.'],
    sport: ['Vor Sportarten steht kein Artikel: play football.', 'Vergleiche mit dem Deutschen: „Wir spielen Fußball.“'],
    essen: ['Vor den Mahlzeiten breakfast, lunch und dinner steht kein Artikel.', 'Es geht um eine Mahlzeit. Vergleiche: „zum Frühstück“, „Mittag essen“.'],
    verkehr: ['Nach by steht das Verkehrsmittel ohne Artikel: by bike, by train.', 'Achte auf das kleine Wort „by“.'],
    ausdruck: ['Fester Ausdruck ohne Artikel: go to bed, at home.', 'Vergleiche mit dem Deutschen: „ins Bett gehen“, „zu Hause“. Hier hilft nur Merken.'],
    fach: ['Schulfächer stehen ohne Artikel.', 'Es geht um ein Schulfach. Wie ist es im Deutschen?'],
    sprache: ['Sprachen stehen ohne Artikel.', 'Es geht um eine Sprache. Wie ist es im Deutschen?'],
    monat: ['Monate stehen im Englischen ohne Artikel: in April (deutsch: „im April“).', 'Es geht um einen Monat. Achtung, im Deutschen steckt in „im“ ein Artikel.'],
    tag: ['Wochentage stehen ohne Artikel: on Saturdays.', 'Es geht um einen Wochentag.'],
    pro: ['„Pro“ heißt hier a oder an: once a week, four times an hour.', 'Gemeint ist „pro“: zweimal pro Woche.'],
    ausruf: ['Ausrufe mit What … brauchen bei einem einzelnen Ding a oder an.', 'Im Deutschen heißt es: „Was für ein …!“'],
    krank: ['Es heißt I’ve got a headache, mit unbestimmtem Artikel.', 'Im Deutschen steht kein Artikel, im Englischen schon.'],
  };
  const artikel = (R, fix) => {
    const e = nimm(R, D.artikel, fix), [warum, tipp] = ART_WHY[e.grund], kein = 'kein Artikel';
    const richtig = e.a === '–' ? kein : e.a, nach = e.satz.split('___ ')[1].split(' ')[0].replace(/[!?.,]/g, '');
    const why = (o) => ((o === 'a' && e.a === 'an') || (o === 'an' && e.a === 'a') ? `Der unbestimmte Artikel ist richtig gedacht, aber achte auf den ersten Laut von „${nach}“.` : warum);
    const l = ['a', 'an', 'the', kein].filter((o) => o !== 'the' || !['beruf', 'ausruf', 'krank'].includes(e.grund));
    return wahl({ k: 'artikel', id: e.satz, q: 'Welcher Artikel passt in die Lücke? Oder steht dort gar keiner?', satz: e.satz, options: l.map((o) => ({ v: o, text: o, why: o === richtig ? null : why(o) })), shuffle: false, a: richtig, tip: tipp, sol: warum, enL: e.satz.replace(e.a === '–' ? '___ ' : '___', e.a === '–' ? '' : e.satz.startsWith('___') ? cap(e.a) : e.a) });
  };
  const plTippen = (R, fix) => {
    const e = nimm(R, D.pluralsaetze, fix), n = nomen.get(e.sg);
    return luecken({ k: 'plural-tippen', id: e.satz, q: 'Schreibe das Wort in Klammern in der richtigen Form in die Lücke.', text: e.satz.replace('___', '[[0]]'), gaps: [{ a: [n.pl], hint: n.sg, regeln: plRegeln(n) }], tip: plTipp(n), sol: plSol(n) });
  };
  const plFehler = (R, fix) => {
    const e = nimm(R, D.pluralsaetze.filter((x) => falschePlurale(nomen.get(x.sg)).length), fix), n = nomen.get(e.sg), f = R.pick(falschePlurale(n));
    return fehler({ k: 'plural-fehler', id: e.satz, q: FEHLER_Q, satz: e.satz.replace('___', '§'), falsch: f, richtig: [n.pl], tippen: true, regeln: plRegeln(n), tip: 'Suche alle Nomen im Plural und prüfe ihre Endungen.', sol: `Falsch war „${f}“. ${plSol(n)}` });
  };
  const aanFehler = (R, fix) => {
    const e = nimm(R, D.aan, fix), f = e.a === 'a' ? 'an' : 'a';
    return fehler({ k: 'a-an-fehler', id: e.satz, q: FEHLER_Q, satz: e.satz.replace('___', '§'), falsch: f, richtig: [e.a], tippen: true, regeln: [() => `Vor „${e.wort}“ steht ein unbestimmter Artikel, es gibt nur zwei Möglichkeiten.`], tip: 'Prüfe auch die ganz kleinen Wörter und sprich den Satz laut.', sol: `„${e.wort}“ ${AAN[e.grund]}` });
  };
  const umPlural = (R, fix) => {
    const e = nimm(R, D.umPlural, fix, (x) => x.sg + ':' + x.muster), n = nomen.get(e.sg), z = ZW[R.int(2, 9)];
    const [von, nach] = { d: [`the ${n.sg} is ${e.rest}`, `the ${n.pl} are ${e.rest}`], t: [`this ${n.sg} is ${e.rest}`, `these ${n.pl} are ${e.rest}`], g: [`there is a ${n.sg} ${e.rest}`, `there are ${z} ${n.pl} ${e.rest}`], k: [`I can see a ${n.sg} ${e.rest}`, `I can see ${z} ${n.pl} ${e.rest}`] }[e.muster];
    const mitZahl = /[gk]/.test(e.muster);
    return tippen({
      k: 'umformen-plural', id: e.sg + ':' + e.muster, q: mitZahl ? 'Aus eins mach viele: Schreibe den ganzen Satz mit der neuen Zahl.' : 'Aus eins mach viele: Schreibe den ganzen Satz im Plural.', satz: satz(von) + (mitZahl ? ` → ${z}` : ''), en: satz(von), acc: [nach], loesung: satz(nach),
      regeln: [
        (g) => { const f = falschePlurale(n).find((x) => g.roh.includes(x)); return f ? pluralWhy(n, f) : null; },
        (g) => (g.roh.includes(n.sg) && n.sg !== n.pl ? `„${n.sg}“ steht noch in der Einzahl.` : null),
        (g) => (e.muster === 't' && (g.hat('those') || g.hat('that')) ? `„${g.hat('those') ? 'those' : 'that'}“ zeigt auf etwas weiter weg. Im Satz steht this, also bleibt es nah: Du brauchst das Zeigewort für mehrere Dinge hier.` : null),
        (g) => (e.muster === 't' && g.hat('this') ? 'this steht nur bei einem einzelnen Ding. Im Plural ändert sich auch dieses Wort.' : null),
        (g) => (e.muster !== 'k' && g.hat('is') && !g.hat('are') ? 'Das Verb passt noch nicht: is gehört zur Einzahl.' : null),
        (g) => (mitZahl && g.hat('a') ? 'Neben einer Zahl steht kein unbestimmter Artikel.' : null),
      ],
      tip: e.muster === 'k' ? 'Hier ändern sich die Zahl und das Nomen. Der Rest bleibt.' : 'Nicht nur das Nomen ändert sich: Prüfe auch das Verb und das erste Wort.', sol: plSol(n) + (e.muster === 't' ? ' Aus this wird these, aus is wird are.' : e.muster === 'k' ? '' : ' Aus is wird are.'),
    });
  };
  const NOMEN = mix([
    [einsViele(['s', 'ys', 'os', 'es'])], [aan, aan, sortA], [sortPlural, einsViele(['es', 'ies', 'ys', 'os'])], [plSatz, paareUnregel, einsViele(['un', 'gl', 'ves'])],
    [artikel], [plTippen], [plFehler, plFehler, aanFehler], [umPlural],
  ]);

  /* ======================= 2. Genitiv ======================= */
  const genitiv = (e) => (e.art === 'm' ? [e.wer + "'"] : e.art === 'z' ? [e.wer + "'s", e.wer + "'"] : [e.wer + "'s"]);
  const GEN_SOL = { 1: 'Es ist ein einzelner Besitzer: ’s anhängen.', m: 'Es sind mehrere Besitzer und der Plural endet schon auf -s: Nur der Apostroph kommt dazu.', u: 'Dieser Plural endet nicht auf -s, darum kommt ’s wie bei einem einzelnen Besitzer.', z: 'Der Name endet auf -s: Man schreibt meistens ’s, nur der Apostroph ist auch erlaubt.' };
  const genRegel = (e) => (e.art === 'm' ? 'Es sind mehrere Besitzer. Ihr Plural endet schon auf -s: Wohin kommt dann der Apostroph?' : e.art === 'u' ? 'Dieser Plural endet nicht auf -s. Wie machst du es bei einem einzelnen Besitzer?' : e.art === 'z' ? 'Der Name behält sein -s. Danach kommt noch etwas.' : 'Es ist nur ein Besitzer. Wohin kommt der Apostroph, wohin das s?');
  const GEN_TIPP = 'Frage zuerst: Ist es ein Besitzer oder sind es mehrere? Endet das Wort schon auf ein Plural-s?';
  const falscheGen = (e) => {
    const w = e.wer, sg = w.split(' ').map((x, i, l) => (i < l.length - 1 ? x : (D.nomen.find((n) => n.pl === x) || { sg: x.replace(/s$/, '') }).sg)).join(' '); // the witches → the witch
    if (e.art === '1') return [[w + 's', 'Im Englischen trennt ein Apostroph das s vom Besitzer (anders als im Deutschen).'], [w + "s'", 'So sieht es bei mehreren Besitzern aus. Hier ist es nur einer.']];
    if (e.art === 'm') return [[sg + "'s", 'So wäre es nur ein Besitzer. Im deutschen Satz sind es mehrere.'], [w, 'Das ist nur der Plural. Es fehlt das Zeichen für den Besitzer.']];
    if (e.art === 'u') return [[w + "s'", 'Der Plural endet hier nicht auf -s, darum steht der Apostroph vor dem s.'], [w + 's', 'Es fehlt der Apostroph, der den Besitzer zeigt.']];
    return [[w, 'Das -s am Ende gehört zum Namen. Es fehlt das Zeichen für den Besitzer.'], [w.replace(/s$/, "'s"), 'Der Name ist länger: Das -s am Ende gehört zum Namen und darf nicht abgetrennt werden.']];
  };
  const besitzId = (x) => x.wer + ':' + x.was;
  const besitzSatz = (e, w) => satz(`${w} ${e.was} ${e.rest}`);
  const genPhrase = (arten) => (R, fix) => {
    const e = nimm(R, D.besitz.filter((x) => arten.includes(x.art)), fix, besitzId), a = genitiv(e)[0];
    const l = [[a]].concat(falscheGen(e), [['from', '']]).map(([x, why]) => (x === 'from' ? [`the ${e.was} from ${e.wer}`, 'from heißt „von (irgendwo) her“. Für den Besitzer benutzt man bei Personen und Tieren das Genitiv-s.'] : [`${x} ${e.was}`, why]));
    return wahl({ k: 'genitiv-phrase', id: besitzId(e), q: 'Wie heißt der markierte Teil auf Englisch?', de: deMark(e), options: auswahl(R, l), a: `${a} ${e.was}`, tip: GEN_TIPP, sol: GEN_SOL[e.art], enL: besitzSatz(e, a) });
  };
  /** Besitzer und Sache im deutschen Satz markieren: alles vor dem Verb */
  const deMark = (e) => e.de.replace(/^(.*?) (ist|sind|hasst|liegt|liegen|steht|stehen|kann|fehlt|singt|stinken|hat|beginnt|hängen|kommt|heißt|geht)\b/, '[$1] $2');
  E.deMark = deMark;
  const genLuecke = (arten) => (R, fix) => {
    const e = nimm(R, D.besitz.filter((x) => arten.includes(x.art)), fix, besitzId), a = genitiv(e)[0], gross = (x) => cap(x);
    const l = [[a]].concat(falscheGen(e), e.art === 'z' ? [] : [[e.wer, 'Hier fehlt das Zeichen für den Besitzer.']]).map(([x, why]) => [gross(x), why]);
    return wahl({ k: 'genitiv-luecke', id: besitzId(e), q: 'Wem gehört es? Wähle die richtige Form.', satz: besitzSatz(e, '___'), de: e.de, options: auswahl(R, l), a: gross(a), tip: GEN_TIPP, sol: GEN_SOL[e.art], enL: besitzSatz(e, a) });
  };
  /* ’s kann Besitz, is oder has heißen */
  const APO_S = [].concat(
    D.besitz.filter((e) => e.art === '1').map((e) => ({ id: 'b:' + besitzId(e), satz: besitzSatz(e, `[${cap(e.wer)}'s]`), a: 'b' })),
    D.sein.filter((e) => ['he', 'she', 'it'].includes(e.pr) && !/s$/.test(e.s)).map((e) => ({ id: 'i:' + e.id, satz: satz(`[${cap(e.s)}'s] ${e.c}${e.x ? ' ' + e.x : ''}`), a: 'i' })),
    D.haben.filter((e) => ['he', 'she'].includes(e.pr) && !/s$/.test(e.s)).map((e) => ({ id: 'h:' + e.id, satz: satz(`[${cap(e.s)}'s] got ${e.o}`), a: 'h' }))
  );
  const APO_T = { b: ['Besitz (wessen?)', 'Danach kommt ein Nomen, das jemandem gehört, und erst dann das Verb des Satzes.'], i: ['Kurzform von is', 'Danach kommt, wie, was oder wo jemand ist, und es gibt kein anderes Verb.'], h: ['Kurzform von has', 'Danach steht got.'] };
  const apoS = (R, fix) => {
    const e = nimm(R, APO_S, fix, (x) => x.id);
    return wahl({ k: 'apostroph-s', id: e.id, q: 'Was bedeutet das ’s an der markierten Stelle?', say: 'Was bedeutet die Endung an der markierten Stelle?', satz: e.satz, options: ['b', 'i', 'h'].map((x) => ({ v: x, text: APO_T[x][0], why: x === e.a ? null : { b: 'Bei „Besitz“ müsste direkt danach die Sache stehen, die jemandem gehört.', i: e.a === 'h' ? 'Lies weiter: Nach der markierten Stelle steht got. Dazu passt is nicht.' : 'Der Satz hat danach schon ein eigenes Verb. Ein zweites „is“ wäre zu viel.', h: 'Für „has got“ müsste danach got stehen.' }[x] })), shuffle: false, a: e.a, tip: 'Lies weiter: Kommt got? Kommt eine Sache, die jemandem gehört? Oder wie, was oder wo jemand ist?', sol: `${APO_T[e.a][0]}: ${APO_T[e.a][1]}`, en: e.satz.replace(/[[\]]/g, '') });
  };
  /** Rest des Satzes in Bausteine: Verb (mit got) und der Rest */
  const restTeile = (s) => { const m = /^(has got|is called|can \w+|is made of|\w+) (.*)$/.exec(s); return m ? [m[1], m[2]] : [s]; };
  const genBauen = (R, fix) => {
    const e = nimm(R, D.besitz.filter((x) => x.art === '1' || x.art === 'm'), fix, besitzId), a = genitiv(e)[0], f = R.pick(falscheGen(e))[0];
    const s = besitzSatz(e, a);
    return bauen(R, { k: 'genitiv-bauen', id: besitzId(e), q: 'Baue den englischen Satz. Ein Baustein bleibt übrig.', de: e.de, steine: [a, e.was].concat(restTeile(e.rest)), extra: [f], acc: [s], loesung: s, ende: '.', regeln: [(g) => (g.roh.join(' ').includes(E.roh(f)) && E.roh(f) !== E.roh(a) && !(' ' + g.roh.join(' ') + ' ').includes(' ' + E.roh(a) + ' ') ? falscheGen(e).find((x) => x[0] === f)[1] : null)], ordnung: 'Die Wörter stimmen. Der Besitzer steht direkt vor der Sache, erst danach kommt das Verb.', tip: GEN_TIPP, sol: GEN_SOL[e.art] });
  };
  const genPaare = (R) => {
    const l = R.shuffle([].concat(R.sample(D.besitz.filter((x) => x.art === '1' && /^(my|the|our) /.test(x.wer)), 1), R.sample(D.besitz.filter((x) => x.art === 'm'), 1), R.sample(uniq(D.besitz.filter((x) => x.art === 'u').map((x) => x.wer)).map((w) => D.besitz.find((x) => x.wer === w)), 2), R.sample(D.besitz.filter((x) => x.art === 'z'), 1)));
    return { type: 'match', k: 'genitiv-sortieren', q: 'Was hängst du an, wenn diesen Personen oder Tieren etwas gehört?', left: l.map((e) => e.wer), right: ['nur ’', '’s', 'beides geht'], a: Object.fromEntries(l.map((e) => [e.wer, e.art === 'm' ? 'nur ’' : e.art === 'z' ? 'beides geht' : '’s'])), reuse: true, why: Object.fromEntries(l.map((e) => [e.wer, `„${e.wer}“: ` + { 1: 'Das ist nur ein Besitzer.', m: 'Das ist ein Plural, der schon auf -s endet.', u: 'Das ist ein Plural, der nicht auf -s endet.', z: 'Das ist ein Name, der auf -s endet.' }[e.art]])), tip: 'Einer oder mehrere? Und endet das Wort schon auf -s?', sol: 'Ein Besitzer: ’s. Plural auf -s: nur ’. Plural ohne -s: ’s. Bei Namen auf -s ist ’s üblich, ’ allein auch erlaubt.' };
  };
  const ofSatz = (e, x) => satz(e.satz.replace('§', x), '').replace(/^./, (c) => c.toUpperCase());
  const ofId = (e) => e.kopf + ':' + e.rest;
  const ofWarum = (e) => (e.art === 'm' ? 'Bei Mengen und Gefäßen steht of zwischen Menge und Inhalt (deutsch: „ein Glas Wasser“ ohne Verbindungswort).' : 'Bei Dingen und Orten steht of: erst der Teil, dann das Ganze.');
  const ofWahl = (R, fix) => {
    const e = nimm(R, D.of, fix, ofId);
    const l = [[`${e.kopf} of ${e.rest}`], [`${e.kopf} from ${e.rest}`, 'Das deutsche „von“ heißt hier nicht from. from bedeutet „woher?“.'], [`${e.kopf} ${e.rest}`, 'Im Englischen fehlt hier noch ein Verbindungswort zwischen den beiden Teilen.'], e.art === 'm' ? [`${e.kopf} by ${e.rest}`, 'by heißt „neben“ oder „von (jemandem gemacht)“. Das passt hier nicht.'] : [`${e.kopf} with ${e.rest}`, 'with heißt „mit“. Das passt hier nicht.']];
    return wahl({ k: 'of', id: ofId(e), q: 'Was passt in die Lücke?', satz: ofSatz(e, '___'), de: e.de, options: auswahl(R, l), a: `${e.kopf} of ${e.rest}`, tip: 'Welches kleine Wort verbindet im Englischen zwei Nomen, wenn es um Dinge oder Mengen geht?', sol: ofWarum(e), enL: ofSatz(e, `${e.kopf} of ${e.rest}`) });
  };
  const ofBauen = (R, fix) => {
    const e = nimm(R, D.of, fix, ofId), [vor, nach] = e.satz.split('§').map((x) => x.trim()), ende = /[.!?]$/.exec(e.satz)[0];
    const s = ofSatz(e, `${e.kopf} of ${e.rest}`), hinten = nach.replace(/^,/, '').replace(/[.!?]$/, '').trim();
    const v = vor ? vor.split(' ') : [];
    const steine = (v.length > 2 ? [v.slice(0, 2).join(' '), v.slice(2).join(' ')] : v.length ? [v.join(' ')] : []).concat([e.kopf, 'of', e.rest], hinten ? [hinten] : []);
    const acc = [s];
    const ganz = `${e.kopf} of ${e.rest}`;
    if (hinten === 'please') acc.push(`please ${vor} ${ganz}`);
    if (hinten === 'please' && v[0] === 'Can') acc.push(`${v.slice(0, 2).join(' ')} please ${v.slice(2).join(' ')} ${ganz}`); // Can I please have …
    if (/^((for|at|in) |now$)/.test(hinten) && ende !== '?') acc.push(`${hinten} ${vor} ${ganz}`);
    if (hinten === 'now') acc.push(`${v.slice(0, 2).join(' ')} now ${v.slice(2).join(' ')} ${ganz}`); // We are now on …
    return bauen(R, { k: 'of-bauen', id: ofId(e), q: 'Baue den englischen Satz mit dem Ausdruck. Ein Baustein bleibt übrig.', de: e.de, steine, extra: ['from'], acc, loesung: s, ende, regeln: [(g) => (g.hat('from') ? 'Das deutsche „von“ heißt hier nicht from. from bedeutet „woher?“.' : null), (g) => ((' ' + g.text + ' ').includes(` ${E.lang(ganz).join(' ')} `) && g.w.length === E.lang(s).length ? `„${ganz}“ stimmt schon. Nur die anderen Bausteine stehen noch nicht richtig.` : null)], ordnung: 'Die Wörter stimmen. Achte darauf, was zuerst kommt: erst die Menge oder der Teil, dann das Ganze.', tip: 'Zwei Nomen gehören zusammen: Zwischen ihnen steht das kleine Verbindungswort.', sol: ofWarum(e) });
  };
  const genTippRegeln = (e) => [(g) => { const f = falscheGen(e).find((x) => E.roh(x[0]) === g); return f ? f[1] : null; }, (g) => (g === E.roh(e.wer) ? 'Das ist noch das Wort aus der Klammer. Es fehlt das Zeichen für den Besitzer.' : null), (g) => (/\bof\b|\bfrom\b/.test(g) ? 'Vor der Sache steht hier nur der Besitzer mit dem Genitiv-Zeichen.' : null), () => genRegel(e)];
  const genTippen = (R, fix) => {
    const e = nimm(R, D.besitz, fix, besitzId), a = genitiv(e);
    return luecken({ k: 'genitiv-tippen', id: besitzId(e), q: 'Wem gehört es? Schreibe die Wörter in Klammern in der richtigen Form in die Lücke.', de: e.de, text: satz(`[[0]] ${e.was} ${e.rest}`), gaps: [{ a: a.map(cap), hint: e.wer, regeln: genTippRegeln(e) }], tip: GEN_TIPP, sol: GEN_SOL[e.art] });
  };
  const gehoert = D.besitz.filter((e) => e.um);
  const genBelongs = (R, fix) => {
    const e = nimm(R, gehoert.filter((x) => !/^(brother|coach|name)/.test(x.was)), fix, besitzId), pl = e.um === 'pl', a = genitiv(e).map((x) => `${x} ${e.was}`);
    return luecken({ k: 'genitiv-gehoert', id: besitzId(e), q: 'Sage dasselbe kürzer: Schreibe Besitzer und Sache in die Lücke.', oben: `${pl ? 'These' : 'This'} ${e.was} ${pl ? 'belong' : 'belongs'} to ${e.wer}.`, text: `${pl ? 'They are' : 'It is'} [[0]].`, gaps: [{ a, hint: '', regeln: [(g) => (/\bthe [\w -]+ of\b/.test(g) ? 'Bei Personen und Tieren nimmt man das Genitiv-Zeichen, nicht of.' : null), (g) => (!g.includes(E.roh(e.was)) ? 'Schreibe auch dazu, was es ist: erst der Besitzer, dann die Sache.' : null), () => genRegel(e)] }], tip: 'Das Verb belong to heißt „gehören“. Setze den Besitzer mit dem Genitiv-Zeichen vor die Sache.', sol: GEN_SOL[e.art] });
  };
  const genFehler = (R, fix) => {
    const e = nimm(R, D.besitz, fix, besitzId), a = genitiv(e), f = R.pick(falscheGen(e))[0], vor = e.wer.split(' ').slice(0, -1).join(' ');
    const letzt = (x) => x.split(' ').pop();
    return fehler({ k: 'genitiv-fehler', id: besitzId(e), q: FEHLER_Q, de: e.de, satz: satz([vor, '§', e.was, e.rest].filter(Boolean).join(' ')), falsch: letzt(f), richtig: a.map(letzt), tippen: true, regeln: [(g) => { const x = falscheGen(e).find((y) => E.roh(letzt(y[0])) === g); return x ? x[1] : null; }, () => genRegel(e)], tip: 'Vergleiche mit dem deutschen Satz: Wem gehört hier etwas, und wie viele Besitzer sind es?', sol: GEN_SOL[e.art] });
  };
  const ofFehler = (R, fix) => {
    const e = nimm(R, D.of, fix, ofId);
    return fehler({ k: 'of-fehler', id: ofId(e), q: FEHLER_Q, de: e.de, satz: ofSatz(e, `${e.kopf} § ${e.rest}`), falsch: 'from', richtig: ['of'], tippen: true, regeln: [], tip: 'Achte auf die kleinen Wörter. Welches wurde aus dem Deutschen übernommen?', sol: ofWarum(e) });
  };
  const apoFehler = (R, fix) => {
    const e = nimm(R, D.apostroph, fix), sg = e.pl.slice(0, -1);
    return fehler({ k: 'apostroph-fehler', id: e.satz, q: FEHLER_Q, satz: e.satz, falsch: sg + "'s", richtig: [e.pl], tippen: true, regeln: [(g) => (/'$/.test(g) ? 'Hier gehört niemandem etwas: Es ist ein einfacher Plural, ganz ohne Apostroph.' : g === sg ? 'Das ist die Einzahl. Gemeint sind hier mehrere.' : null)], tip: 'Gibt es im Satz wirklich einen Besitzer? Oder ist nur „mehrere“ gemeint?', sol: `„${e.pl}“ ist hier ein einfacher Plural. Einen Apostroph gibt es nur beim Besitzer oder bei Kurzformen.` });
  };
  const genUm = (R, fix) => {
    const e = nimm(R, gehoert, fix, besitzId), h = /^(my|our|the) /.test(e.wer) && e.art !== '1' || e.art === 'm' || e.art === 'u' ? 'have got' : 'has got', pl = e.um === 'pl';
    const pron = { brother: 'He', coach: 'She' }[e.was] || (pl ? 'They' : 'It'), a = genitiv(e);
    return tippen({
      k: 'genitiv-umformen', id: besitzId(e), q: 'Verbinde beide Sätze zu einem Satz mit Genitiv.', satz: `${cap(e.wer)} ${h} ${pl ? '' : e.um + ' '}${e.was}. ${pron} ${e.rest}.`, en: `${cap(e.wer)} ${h} ${pl ? '' : e.um + ' '}${e.was}. ${pron} ${e.rest}.`,
      acc: [].concat(...a.map((x) => [e.rest, e.rest.replace(/^(has|have) got /, '$1 ')].map((r) => `${x} ${e.was} ${r}`))), loesung: besitzSatz(e, a[0]), 
      regeln: [
        (g) => { const f = falscheGen(e).find((x) => (' ' + g.roh.join(' ') + ' ').includes(` ${E.roh(x[0])} ${E.roh(e.was)} `)); return f ? f[1] : null; },
        (g) => (g.roh.join(' ').includes(`${E.roh(e.wer)} ${E.roh(e.was)}`) ? 'Es fehlt das Zeichen für den Besitzer.' : null),
        (g) => (/^(it|they|he|she)$/.test(g.roh.slice(-E.roh(e.rest).split(' ').length - 1)[0] || '') ? 'Das Pronomen aus dem zweiten Satz brauchst du nicht mehr: Besitzer und Sache sind schon das Subjekt.' : null),
        (g) => (g.hat('of') && /\bof\b/.test(g.text) && !/ of /.test(' ' + e.rest + ' ') ? 'Bei Personen und Tieren nimmt man das Genitiv-Zeichen, nicht of.' : null),
      ],
      tip: 'Beginne mit dem Besitzer, dann folgt die Sache und danach der Rest des zweiten Satzes.', sol: GEN_SOL[e.art] + ' Danach folgt der Rest des zweiten Satzes.',
    });
  };
  const GENITIV = mix([
    [genPhrase(['1']), genLuecke(['1'])], [genLuecke(['1', 'm']), genPhrase(['m']), apoS], [genBauen], [genPhrase(['u', 'z']), genLuecke(['u', 'z']), genPaare],
    [ofWahl, ofBauen], [genTippen, genTippen, genBelongs], [genFehler, genFehler, ofFehler, apoFehler], [genUm],
  ]);

  /* ======================= 3. Pronomen und Begleiter ======================= */
  const GRUPPE = { I: 1, me: 1, my: 1, you: 2, your: 2, he: 3, him: 3, his: 3, she: 4, her: 4, it: 5, its: 5, we: 6, us: 6, our: 6, they: 7, them: 7, their: 7 };
  const WER = { 1: 'ich', 2: 'du oder ihr', 3: 'ein Junge oder Mann', 4: 'ein Mädchen oder eine Frau', 5: 'eine Sache oder ein Tier', 6: 'wir', 7: 'mehrere' };
  const FORM = { subj: 'Hier steht das Subjekt (wer oder was?). Dafür gibt es eine eigene Form.', obj: 'Hier ist kein Subjekt gemeint: Nach dem Verb und nach Wörtern wie for, to, with steht die Objektform (wen? wem?).', poss: 'Hier fragst du „wessen?“: Vor dem Nomen steht ein Possessivbegleiter.' };
  const KF = { "it's": 'it is', "they're": 'they are', "you're": 'you are', "he's": 'he is', "she's": 'she is', "i'm": 'I am', "we're": 'we are' };
  function pronWhy(falsch, richtig, rolle) {
    let f = E.roh(falsch); if (f === 'i') f = 'I';
    let r = E.roh(richtig); if (r === 'i') r = 'I';
    if (KF[f]) return `„${f}“ ist die Kurzform von „${KF[f]}“. Setze die Langform ein und lies den Satz: Das passt nicht.`;
    if (f === 'there') return '„there“ heißt „dort“ oder „da“. Es klingt nur ähnlich.';
    if (!GRUPPE[f]) return null;
    if (GRUPPE[f] !== GRUPPE[r]) return `„${f}“ steht für: ${WER[GRUPPE[f]]}. Schau noch einmal, wer oder was markiert ist.`;
    return 'Die Person stimmt. ' + FORM[rolle];
  }
  E.pronWhy = pronWhy;
  const PRON_TIPP = 'Ersetze die markierte Stelle: Ist es ein Mann, eine Frau, eine Sache? Sind es mehrere? Gehörst du selbst dazu?';
  const DING = 'Dinge sind im Englischen immer „it“, auch wenn sie im Deutschen „der“ oder „die“ heißen.';
  const subjekt = (R, fix) => {
    const e = nimm(R, D.subjekt, fix), m = /\[([^\]]+)\]/.exec(e.satz)[1];
    const extra = /scissors|trousers|jeans/.test(m) ? 'Dieses Wort ist im Englischen immer Plural.' : /homework|information/.test(m) ? 'Dieses Wort ist im Englischen immer Einzahl.' : e.a === 'It' ? DING : e.a === 'We' ? 'Wenn „I“ dabei ist, heißt es zusammen „wir“.' : e.a === 'You' ? 'Wenn „you“ dabei ist, sprichst du die Leute an.' : e.a === 'They' ? 'Es sind mehrere, und du selbst gehörst nicht dazu.' : `Es geht um eine Person: ${e.a === 'He' ? 'er' : 'sie'}.`;
    return wahl({ k: 'subjekt', id: e.satz, q: 'Welches Pronomen kann die markierte Stelle ersetzen?', satz: e.satz, options: ['He', 'She', 'It', 'We', 'You', 'They'].map((x) => ({ v: x, text: x, why: x === e.a ? null : /scissors|trousers|jeans/.test(m) && /^(He|She|It)$/.test(x) || /homework|information/.test(m) && x === 'They' ? extra : pronWhy(x, e.a, 'subj') })), shuffle: false, a: e.a, tip: PRON_TIPP, sol: extra, en: e.satz.replace(/[[\]]/g, '') });
  };
  /* ---- this, that, these, those ---- */
  const DINGE = {
    ball: ['ball', 'balls', '<circle r="15" fill="#e8590c"/><path d="M-15 0H15M0 -15V15" stroke="#fff" stroke-width="2.5"/>'],
    book: ['book', 'books', '<rect x="-14" y="-15" width="28" height="30" rx="3" fill="#1971c2"/><rect x="-8" y="-9" width="16" height="6" fill="#fff"/>'],
    cup: ['cup', 'cups', '<path d="M-13 -12H9V6a8 8 0 0 1-8 8H-5a8 8 0 0 1-8-8Z" fill="#ae3ec9"/><path d="M9 -7h4a4 4 0 0 1 0 12H9" fill="none" stroke="#ae3ec9" stroke-width="3.5"/>'],
    flower: ['flower', 'flowers', '<path d="M0 2V16" stroke="#2f9e44" stroke-width="4"/><g fill="#f06595"><circle cx="0" cy="-11" r="6"/><circle cx="8" cy="-4" r="6"/><circle cx="-8" cy="-4" r="6"/><circle cx="5" cy="4" r="6"/><circle cx="-5" cy="4" r="6"/></g><circle cy="-3" r="5" fill="#fcc419"/>'],
    hat: ['hat', 'hats', '<rect x="-10" y="-14" width="20" height="21" rx="3" fill="#343a40"/><rect x="-10" y="0" width="20" height="5" fill="#e03131"/><rect x="-17" y="6" width="34" height="6" rx="3" fill="#343a40"/>'],
    fish: ['fish', '', '<ellipse rx="13" ry="8" fill="#15aabf"/><path d="M11 0L20 -8V8Z" fill="#15aabf"/><circle cx="-6" cy="-2" r="2" fill="#fff"/>'],
    balloon: ['balloon', 'balloons', '<path d="M0 10V20" stroke="#868e96" stroke-width="2"/><ellipse cy="-3" rx="11" ry="13" fill="#e03131"/>'],
    apple: ['apple', 'apples', '<path d="M0 -10V-16" stroke="#7f4f24" stroke-width="3"/><circle cx="-5" cy="0" r="10" fill="#37b24d"/><circle cx="5" cy="0" r="10" fill="#37b24d"/>'],
    star: ['star', 'stars', '<path d="M0 -16L4.5 -5.5L16 -5L7 2.5L10 14L0 7.5L-10 14L-7 2.5L-16 -5L-4.5 -5.5Z" fill="#f59f00"/>'],
    key: ['key', 'keys', '<circle cx="-8" r="7" fill="none" stroke="#e67700" stroke-width="4.5"/><path d="M-1 0H15M9 0V7M14 0V6" stroke="#e67700" stroke-width="4.5"/>'],
    bag: ['bag', 'bags', '<path d="M-7 -8V-12a7 7 0 0 1 14 0V-8" fill="none" stroke="#5f3dc4" stroke-width="3.5"/><rect x="-14" y="-8" width="28" height="23" rx="4" fill="#5f3dc4"/>'],
  };
  delete DINGE.fish; // „fish“ sieht in Einzahl und Plural gleich aus
  E.dinge = Object.keys(DINGE);
  function szene(ding, nah, mehr) {
    const x = nah ? [92, 128, 164] : [220, 254, 288], z = mehr ? x : [x[1]];
    return `<svg viewBox="0 0 320 120" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${mehr ? 'mehrere Dinge' : 'ein Ding'}, ${nah ? 'direkt bei dem Kind' : 'weit weg von dem Kind'}"><rect width="320" height="120" rx="14" fill="#e7f5ff"/><path d="M0 100H320V120H0Z" fill="#b2dfa0"/>`
      + `<g><circle cx="34" cy="34" r="14" fill="#ffd8a8"/><path d="M20 30a14 14 0 0 1 28 -2c-9 0-14 -4-16 -6c-2 4-7 7-12 8Z" fill="#7f4f24"/><rect x="22" y="49" width="24" height="30" rx="7" fill="#364fc7"/><path d="M28 78V100M40 78V100" stroke="#343a40" stroke-width="7"/><path d="M44 56L${nah ? '66 70' : '68 50'}" stroke="#ffd8a8" stroke-width="6" stroke-linecap="round"/></g>`
      + (nah ? '' : '<path d="M78 48H190" stroke="#5c6080" stroke-width="2.5" stroke-dasharray="5 6"/><path d="M188 43L198 48L188 53Z" fill="#5c6080"/>')
      + z.map((cx) => `<g transform="translate(${cx} 80)${nah ? '' : ' scale(0.85)'}">${DINGE[ding][2]}</g>`).join('') + '</svg>';
  }
  const ZEIG = { this: [1, 0], that: [0, 0], these: [1, 1], those: [0, 1] };
  function zeigWhy(f, r) {
    const [n1, m1] = ZEIG[f.toLowerCase()], [n2, m2] = ZEIG[r.toLowerCase()];
    return [m1 !== m2 ? (m2 ? 'Es sind mehrere, aber dieses Wort gehört zur Einzahl.' : 'Es ist nur eines, aber dieses Wort gehört zum Plural.') : '', n1 !== n2 ? (n2 ? 'Es ist ganz nah (hier), aber dieses Wort zeigt auf etwas weiter weg.' : 'Es ist weiter weg (dort drüben), aber dieses Wort zeigt auf etwas in der Nähe.') : ''].filter(Boolean).join(' ');
  }
  E.zeigWhy = zeigWhy;
  const ZEIG_TIPP = 'Zwei Fragen helfen: Ist es eins oder sind es mehrere? Ist es hier oder dort drüben?';
  const ZEIG_SOL = 'Nah: this (eins), these (mehrere). Weiter weg: that (eins), those (mehrere).';
  const zeigOpt = (a) => ['this', 'that', 'these', 'those'].map((x) => (/^[A-Z]/.test(a) ? cap(x) : x)).map((x) => ({ v: x, text: x, why: x === a ? null : zeigWhy(x, a) }));
  const zeigBild = (R) => {
    const d = DINGE[R.pick(E.dinge)], k = R.pick(E.dinge.filter((x) => DINGE[x] === d)), nah = R.chance(0.5), mehr = R.chance(0.5), a = nah ? (mehr ? 'these' : 'this') : mehr ? 'those' : 'that';
    const s = R.pick(['Look at ___ §!', 'I like ___ §.', 'Can you see ___ §?', 'What colour is ___ §?', 'Do you want ___ §?']);
    const ss = mehr ? s.replace('colour is', 'colour are') : s;
    return wahl({ k: 'zeigen-bild', q: 'Das Kind zeigt auf etwas. Was sagt es?', satz: ss.replace('§', mehr ? d[1] : d[0]), bild: szene(k, nah, mehr), options: zeigOpt(a), shuffle: false, a, tip: ZEIG_TIPP, sol: ZEIG_SOL, enL: ss.replace('§', mehr ? d[1] : d[0]).replace('___', a) });
  };
  const zeigSatz = (R, fix) => { const e = nimm(R, D.zeigen, fix); return wahl({ k: 'zeigen', id: e.satz, q: 'Welches Zeigewort passt?', satz: e.satz, options: zeigOpt(e.a), shuffle: false, a: e.a, tip: ZEIG_TIPP + ' Achte auf here und over there.', sol: ZEIG_SOL, enL: e.satz.replace('___', e.a) }); };
  const OBJ_OPT = { me: ['I', 'my', 'us'], you: ['your', 'they', 'us'], him: ['he', 'his', 'her'], her: ['she', 'him', 'it'], it: ['its', 'them', 'they'], us: ['we', 'our', 'them'], them: ['they', 'their', 'him'] };
  const objekt = (R, fix) => {
    const e = nimm(R, D.objekt, fix);
    return wahl({ k: 'objekt', id: e.satz, q: 'Welches Wort steht für die markierte Person oder Sache?', satz: e.satz, options: auswahl(R, [[e.a]].concat(OBJ_OPT[e.a].map((x) => [x, pronWhy(x, e.a, 'obj')]))), a: e.a, tip: 'Frage: wen? wem? Nach einem Verb und nach for, to, with brauchst du die Objektform.', sol: 'Subjektform – Objektform: I – me, he – him, she – her, we – us, they – them. „you“ und „it“ bleiben gleich.', enL: e.satz.replace(/[[\]]/g, '').replace('___', e.a) });
  };
  const POSS_OPT = { my: ['me', 'I', 'our'], your: ["you're", 'you', 'our'], his: ['her', 'him', "he's"], her: ['his', 'she', 'their'], its: ["it's", 'it', 'their'], our: ['us', 'we', 'their'], their: ["they're", 'there', 'them'] };
  const POSS_SOL = 'Der Begleiter richtet sich nach dem Besitzer: I – my, you – your, he – his, she – her, it – its, we – our, they – their.';
  const besitzer = (R, fix) => {
    const e = nimm(R, D.besitzer, fix), r = e.a.toLowerCase(), g = /^[A-Z]/.test(e.a) ? cap : (x) => x;
    return wahl({ k: 'besitzer', id: e.satz, q: 'Wessen? Der Begleiter gehört zur markierten Stelle. Was passt?', satz: e.satz, options: auswahl(R, [[e.a]].concat(POSS_OPT[r].map((x) => [g(x), pronWhy(x, r, 'poss')]))), a: e.a, tip: 'Es zählt nur, wem etwas gehört: his bei einem Mann oder Jungen, her bei einer Frau oder einem Mädchen. Das Nomen danach ist egal.', sol: POSS_SOL, enL: e.satz.replace(/[[\]]/g, '').replace('___', e.a) });
  };
  /** Bausteinsatz aus Daten: „a/b/c.“ | überzählig | deutsch | auch */
  const ausDaten = (R, e, o) => {
    const ende = /[.!?]$/.exec(e.bau)[0], st = e.bau.slice(0, -1).split('/'), s = satz(st.join(' '), ende);
    return bauen(R, Object.assign({ id: e.bau, q: 'Baue den englischen Satz. Ein Baustein bleibt übrig.', de: e.de, steine: st, extra: [e.extra], acc: [s].concat(e.auch ? e.auch.split('~') : []), loesung: s, ende }, o));
  };
  E.ausDaten = ausDaten;
  const fragt = (e) => /\?$/.test(e.bau);
  const ordnungText = (e) => (/^there\//.test(e.bau) ? 'Alle Wörter stimmen, nur die Reihenfolge noch nicht. Erst there und das Verb, dann die Menge mit dem Nomen, zuletzt Ort oder Zeit.' : /^how\//.test(e.bau) ? 'Alle Wörter stimmen, nur die Reihenfolge noch nicht. Nach How much oder How many kommt gleich das Nomen, danach das Verb und das Subjekt.' : fragt(e) ? 'Alle Wörter stimmen, nur die Reihenfolge noch nicht. In der Frage steht das (Hilfs-)Verb vor dem Subjekt.' : 'Alle Wörter stimmen, nur die Reihenfolge noch nicht. Im Aussagesatz gilt: Subjekt, Verb, Objekt.');
  E.ordnungText = ordnungText;
  const pronBau = (R, fix) => {
    const e = nimm(R, D.pronBau, fix, (x) => x.bau), x = E.roh(e.extra);
    return ausDaten(R, e, { k: 'pronomen-bauen', regeln: [(g) => (g.roh.includes(x) && !e.bau.replace(/[.,!?]/g, '').split('/').map(E.roh).includes(x) ? (ZEIG[x] ? `„${x}“ ist hier zu viel. Achte darauf, ob es eins oder mehrere sind.` : KF[x] ? `„${x}“ ist die Kurzform von „${KF[x]}“ und passt hier nicht.` : `„${x}“ ist der Baustein, der übrig bleibt. Prüfe: Subjekt, Objekt oder „wessen?“`) : null)], ordnung: ordnungText(e), tip: 'Lege zuerst Subjekt und Verb. Prüfe dann jedes Pronomen: Subjekt, Objekt oder „wessen?“', sol: 'Übrig bleibt „' + e.extra + '“. Subjekt: I, he, she, we, they. Objekt: me, him, her, us, them. Wessen: my, his, her, its, our, their.' });
  };
  const teileText = (t) => { const a = []; let i = 0; return { text: t.replace(/\{([^}]+)\}/g, (m, x) => { a.push(x); return `[[${i++}]]`; }), a }; };
  E.teileText = teileText;
  const rolle = (text, i) => { // Rolle der Lücke: steht danach ein Verb, ein Nomen oder nichts?
    const w = teileText(text).a[i].toLowerCase();
    if (/^(my|your|his|its|our|their)$/.test(w)) return 'poss';
    if (/^(i|he|she|we|they)$/.test(w)) return 'subj';
    if (/^(me|him|us|them)$/.test(w)) return 'obj';
    const [, nach] = teileText(text).text.split(`[[${i}]]`);
    if (w === 'her') return /^ (dog|house|cat|brother|way|teacher)\b/.test(nach) ? 'poss' : 'obj';
    return /^ (is|can|has)\b/.test(nach) ? 'subj' : 'obj';
  };
  const pronText = (R, fix) => {
    const e = nimm(R, D.pronText, fix, (x) => x.text), p = teileText(e.text);
    return luecken({ k: 'pronomen-text', id: e.text, q: 'Alle Lücken gehören zur markierten Stelle. Setze das passende Pronomen oder den passenden Begleiter ein.', text: p.text, gaps: p.a.map((a, i) => ({ a: [a], regeln: [(g) => pronWhy(g, a, rolle(e.text, i))] })), tip: 'Frage bei jeder Lücke: Wer? (Subjekt) Wen oder wem? (Objekt) Wessen? (Begleiter)', sol: `Die Lösung lautet der Reihe nach: ${p.a.join(', ')}. Alle Wörter gehören zu derselben Person oder Sache.` });
  };
  const VERWECHSELT = { I: ['me'], me: ['I'], my: ['me'], you: ['your'], your: ["you're"], he: ['him', 'she'], him: ['he', 'his'], his: ['him', "he's"], she: ['her', 'he'], it: ['its'], its: ["it's"], we: ['us'], us: ['we', 'our'], our: ['us', 'we'], they: ['them', 'their'], them: ['they', 'their'], their: ["they're", 'them', 'there'] };
  const pronFehler = (R, fix) => {
    const e = nimm(R, D.pronText, fix, (x) => x.text), p = teileText(e.text), i = R.int(0, p.a.length - 1), a = p.a[i], r = rolle(e.text, i), w = a.toLowerCase() === 'i' ? 'I' : a.toLowerCase();
    const f = R.pick(w === 'her' ? (r === 'poss' ? ['his', 'she'] : ['she', 'him']) : VERWECHSELT[w]), gross = /^[A-Z]/.test(a) && a !== 'I';
    const m = /^\[([^\]]+)\]/.exec(e.text)[1];
    const voll = p.text.replace(/\[\[(\d)\]\]/g, (x, j) => (Number(j) === i ? '§' : p.a[j])).replace(/\[([^\]]+)\]/, '$1');
    return fehler({ k: 'pronomen-fehler', id: e.text, q: FEHLER_Q, bezug: m, satz: voll, falsch: gross ? cap(f) : f, richtig: [a], tippen: true, regeln: [(g) => pronWhy(g, a, r)], tip: 'Alle Pronomen gehören hier zur selben Person oder Sache. Prüfe jedes: Wer? Wen oder wem? Wessen?', sol: (pronWhy(f, w, r) || 'Falsches Pronomen.').replace(' Schau noch einmal, wer oder was markiert ist.', ` Es geht aber um „${m}“.`) + ` Richtig ist „${a}“.` });
  };
  const zeigFehler = (R, fix) => {
    const e = nimm(R, D.zeigeFehler, fix), a = e.a.split('~');
    return fehler({ k: 'zeigen-fehler', id: e.satz, q: FEHLER_Q, satz: e.satz, falsch: e.f, richtig: a, tippen: true, regeln: [(g) => (ZEIG[g] ? zeigWhy(g, a[0]).split('. ')[0].replace(/\.?$/, '.') : null)], tip: 'Prüfe: Geht es um eins oder um mehrere? Das Zeigewort muss dazu passen.', sol: `Bei ${/^the/.test(a[0]) ? 'mehreren steht these oder those' : 'einem steht this oder that'}. „${e.f}“ passt nicht zum Nomen.` });
  };
  const ersetzen = (R, fix) => {
    const e = nimm(R, D.ersetzen, fix), m = e.satz.match(/\[([^\]]+)\]/g).map((x) => x.slice(1, -1)), soll = E.lang(e.a);
    const pron = soll.filter((w) => GRUPPE[w === 'i' ? 'I' : w]);
    return tippen({
      k: 'ersetzen', id: e.satz, q: 'Schreibe den ganzen Satz neu. Ersetze beide markierten Stellen durch Pronomen.', satz: e.satz, en: e.satz.replace(/[[\]]/g, ''), acc: [e.a], loesung: e.a,
      regeln: [
        (g) => { const da = m.find((x) => (' ' + g.roh.join(' ') + ' ').includes(` ${E.roh(x)} `)); return da ? `„${da}“ steht noch im Satz. Ersetze es durch ein Pronomen.` : null; },
        (g) => { const w = g.roh.filter((x) => GRUPPE[x === 'i' ? 'I' : x]); const i = w.findIndex((x, j) => x !== pron[j]); return w.length === pron.length && i >= 0 && g.roh.length === soll.length ? pronWhy(w[i], pron[i], i === 0 ? 'subj' : 'obj') : null; },
      ],
      tip: 'Die erste Stelle ist das Subjekt (wer?). Die zweite Stelle braucht die Objektform (wen? wem?).', sol: `${cap(m[0])} → ${E.roh(e.a.split(' ')[0]) === 'i' ? 'I' : e.a.split(' ')[0]}; ${m[1]} → ${pron[pron.length - 1]}. Subjekt und Objekt haben meist verschiedene Formen.`,
    });
  };
  const PRON = mix([[subjekt], [zeigBild, zeigBild, zeigSatz], [objekt], [besitzer], [pronBau], [pronText], [pronFehler, pronFehler, pronFehler, zeigFehler], [ersetzen]]);

  /* ======================= 4. Mengenwörter ======================= */
  const zaehlWhy = (w, viele) => (viele ? `Von „${w}“ gibt es eins, zwei, drei …: Man kann sie zählen.` : D.falle[w] ? `„${w}“ hat im Englischen keinen Plural und wird nicht gezählt, anders als im Deutschen „${D.falle[w]}“.` : `„${w}“ kann man nicht einzeln zählen (nicht „one ${w}, two …“).`);
  const MM_TIPP = 'Kannst du davor eins, zwei, drei sagen? Im Englischen gibt es zwei Wörter: eines für zählbare Dinge im Plural, eines für alles andere.';
  const MM_SOL = 'many steht bei zählbaren Dingen im Plural, much bei nicht zählbaren.';
  const sortMenge = (R) => {
    const l = R.shuffle(R.sample(D.zaehlbar, 3).map((w) => [w, 'many']).concat(R.sample(D.unzaehlbar, 3).map((w) => [w, 'much'])));
    return { type: 'match', k: 'zaehlbar', q: 'Welches Wort für „viel“ oder „viele“ passt in einer Frage oder Verneinung vor diese Nomen?', left: l.map((x) => x[0]), right: ['many', 'much'], a: Object.fromEntries(l), why: Object.fromEntries(l.map(([w, a]) => [w, zaehlWhy(w, a === 'many')])), tip: MM_TIPP, sol: MM_SOL };
  };
  const vielfrage = (R, fix) => {
    const e = nimm(R, D.vielfrage, fix);
    return wahl({ k: 'much-many', id: e.satz, q: 'Was passt in die Lücke?', satz: e.satz, options: [['much', zaehlWhy(e.wort, true)], ['many', zaehlWhy(e.wort, false)], ['a lot', 'Allein passt „a lot“ hier nicht: Vor einem Nomen heißt es „a lot of“, und nach How steht es nie.']].map(([v, why]) => ({ v, text: v, why: v === e.a ? null : why })), shuffle: false, a: e.a, tip: MM_TIPP, sol: zaehlWhy(e.wort, e.a === 'many') + ' ' + MM_SOL, enL: e.satz.replace('___', e.a) });
  };
  const SA = { j: 'In einem bejahten Aussagesatz steht some.', n: 'In einem verneinten Satz (n’t, not) steht any.', a: 'Wenn du etwas anbietest oder um etwas bittest, steht auch in der Frage some.', f: 'In einer normalen Frage steht any.' };
  const SA_TIPP = 'Schau auf den ganzen Satz: Ist er bejaht, verneint, eine normale Frage oder ein Angebot?';
  const someany = (R, fix) => {
    const e = nimm(R, D.someany, fix), why = { some: SA[e.grund], any: SA[e.grund], no: 'Der Satz ist mit n’t schon verneint. Zweimal verneinen geht im Englischen nicht.', a: 'Das Nomen ist nicht zählbar oder steht im Plural. Davor passt „a“ nicht.', much: 'Das Nomen steht im Plural. much passt nur zu nicht zählbaren Wörtern.', many: 'Das Nomen ist hier nicht zählbar. many passt nur zum Plural.' };
    return wahl({ k: 'some-any', id: e.satz, q: 'Was passt in die Lücke?', satz: e.satz, de: e.de, options: auswahl(R, [[e.a]].concat(e.andere.split(',').map((x) => [x, why[x]]))), a: e.a, tip: SA_TIPP, sol: SA[e.grund], enL: e.satz.replace('___', e.a) });
  };
  const mengeBau = (R, fix) => {
    const e = nimm(R, D.mengeBau, fix, (x) => x.bau), x = e.extra;
    const warum = { much: 'much passt nur zu nicht zählbaren Wörtern. Hier steht das Nomen im Plural.', many: 'many passt nur zum Plural. Dieses Nomen ist nicht zählbar.', no: 'Der Satz ist mit n’t schon verneint. Dann steht any.', any: 'Im Satz steht keine andere Verneinung. any allein heißt nicht „kein“.', a: '„a“ passt nur vor ein einzelnes zählbares Ding. Bei einer Bitte oder einem Angebot steht some.', some: 'some steht in bejahten Sätzen.' }[x];
    return ausDaten(R, e, { k: 'menge-bauen', regeln: [(g) => (g.roh.includes(x) && !e.bau.split('/').includes(x) ? warum : null)], ordnung: ordnungText(e), tip: 'Ist das Nomen zählbar? Ist der Satz bejaht, verneint oder eine Frage? Danach weißt du, welches Mengenwort übrig bleibt.', sol: `Übrig bleibt „${x}“. ${warum}` });
  };
  const teilW = (w) => { const l = w.toLowerCase(); return [/^some/.test(l) ? 'some' : /^any/.test(l) ? 'any' : 'no', /thing$/.test(l) ? 'thing' : 'body']; };
  const irgendwas = (R, fix) => {
    const e = nimm(R, D.irgendwas, fix), [r1, r2] = teilW(e.a), klein = E.roh(e.satz), verneint = /\b\w+n't\b/.test(klein);
    const why = (x) => { const [a, b] = teilW(x); return b !== r2 ? (r2 === 'body' ? 'Hier geht es um eine Person (jemand, niemand), nicht um eine Sache.' : 'Hier geht es um eine Sache (etwas, nichts), nicht um eine Person.') : r1 === 'any' ? (a === 'no' ? 'Im Satz steht schon eine Verneinung. Zweimal verneinen geht im Englischen nicht.' : 'Im Satz steht eine Verneinung. Dann nimmt man das Wort mit any-.') : r1 === 'no' ? (a === 'some' ? 'Lies auch den anderen Satz: „jemand“ oder „etwas“ passt nicht dazu.' : 'Ein Wort mit any- braucht eine Verneinung (n’t) im Satz. Hier fehlt sie.') : a === 'any' ? 'Wörter mit any- stehen in verneinten Sätzen und normalen Fragen. Hier ist etwas Bestimmtes da.' : 'Dieses Wort bedeutet „niemand“ oder „nichts“. Das passt nicht zum Rest.'; };
    return wahl({ k: 'something', id: e.satz, q: 'Jemand, niemand, etwas oder nichts: Was passt in die Lücke?', satz: e.satz, options: auswahl(R, [[e.a]].concat(e.andere.split(',').map((x) => [x, why(x)]))), a: e.a, tip: 'Person oder Sache? Und: Steht im Satz schon eine Verneinung mit n’t?', sol: r1 === 'any' ? 'Mit n’t im Satz steht any-: not … anything = nichts, not … anybody = niemand.' : r1 === 'no' ? 'nobody und nothing verneinen selbst. Darum steht kein not dabei.' : 'In bejahten Sätzen und bei Bitten um Hilfe steht some-: somebody = jemand, something = etwas.', enL: e.satz.replace('___', e.a) });
  };
  const MT_SOL = { fz: 'Das Nomen steht im Plural und ist zählbar: How many …?', fu: 'Das Nomen ist nicht zählbar: How much …?', jz: 'Zählbar und im Plural: many, a lot of oder lots of.', nu: 'Nicht zählbar und verneint: much (oder a lot of).', nz: 'Zählbar und verneint: many (oder a lot of).', sz: 'Bejahter Satz: some. Auch „a few“ passt.', su: 'Bejahter Satz oder Bitte: some.', kn: 'Im Satz steht schon n’t. „kein“ heißt dann any.', kj: 'Im Satz steht keine andere Verneinung. „kein“ heißt dann no.' };
  /* Mengenwort → deutsche Wörter, die es treffen kann, Bedeutung für die Erklärung */
  const MENGE_DE = [[/^(much|many)$/, ['viel', 'viele'], '„viel“ oder „viele“'], [/^(a lot of|lots of|plenty of|loads of)$/, ['viel', 'viele'], '„viel“ oder „viele“'], [/^(a few|several|a couple of)$/, ['ein paar'], '„ein paar“'], [/^(a little|a bit of|a little bit of)$/, ['etwas'], '„ein bisschen“'],
    [/^some$/, ['ein paar', 'etwas', 'kein', 'keine', 'keinen'], '„ein paar“ oder „etwas“'], [/^any$/, ['kein', 'keine', 'keinen', 'ein paar', 'etwas'], '„irgendwelche“ oder nach n’t „kein“'], [/^no$/, ['kein', 'keine', 'keinen'], '„kein“ oder „keine“'], [/^(few|little)$/, ['ein paar', 'etwas'], '„nur wenige“ oder „nur wenig“']];
  const mengeTippen = (R, fix) => {
    const e = nimm(R, D.mengeTippen, fix), a = e.a.split('~'), nach = e.nomen || e.satz.split('___ ')[1].split(' ')[0].replace(/[.,?!]/g, '');
    const voll = e.grund === 'sz' ? a.concat(['a couple of', 'several']) : /z$/.test(e.grund) && e.cue === 'viele' && e.grund !== 'fz' ? a.concat(['plenty of', 'loads of']) : e.grund === 'nu' ? a.concat(['loads of']) : e.grund === 'su' ? a.concat(['a little bit of']) : a;
    return luecken({
      k: 'menge-tippen', id: e.satz, q: 'Übersetze das Wort in Klammern so, dass es in den Satz passt.', text: e.satz.replace('___', '[[0]]'),
      gaps: [{ a: e.satz.startsWith('___') ? voll.map(cap) : voll, hint: e.cue, regeln: [
        (g) => (g === 'a lot' || g === 'lots' ? 'Fast! Vor einem Nomen fehlt noch ein kleines Wort: of.' : null),
        (g) => (/^(a lot of|lots of|loads of)$/.test(g) && /^f/.test(e.grund) ? 'Nach How steht nie „a lot of“. Hier brauchst du much oder many.' : null),
        (g) => { const x = MENGE_DE.find((y) => y[0].test(g)); return x && !x[1].includes(e.cue) ? `„${g}“ heißt ${x[2]}. Gesucht ist hier „${e.cue}“.` : null; },
        (g) => (g === 'much' ? `much passt nur zu nicht zählbaren Wörtern. Prüfe „${nach}“.` : g === 'many' ? `many passt nur zu Wörtern im Plural. Prüfe „${nach}“.` : null),
        (g) => (/^k/.test(e.grund) && /^(any|no|some|not)$/.test(g) ? (e.grund === 'kn' ? 'Der Satz ist mit n’t schon verneint. Welches Mengenwort gehört dann dazu?' : 'Im Satz steht noch keine Verneinung. Das Wort in der Lücke muss selbst verneinen.') : null),
        (g) => (/^s/.test(e.grund) && g === 'any' ? 'any steht in Verneinungen und normalen Fragen, nicht hier.' : null),
        (g) => (/^(few|little)$/.test(g) ? 'Ohne „a“ bedeutet das „nur wenig(e)“. Gemeint ist „ein paar“ oder „etwas“.' : null),
      ] }],
      tip: /^k/.test(e.grund) ? 'Steht im Satz schon eine Verneinung (n’t)?' : /^s/.test(e.grund) ? 'Der Satz ist bejaht oder eine Bitte. Welches kleine Mengenwort passt dazu?' : `Prüfe zuerst: Kann man „${nach}“ zählen?`, sol: MT_SOL[e.grund],
    });
  };
  const mmFehler = (R, fix) => {
    // „How many sugars?“ (Stücke Zucker) wäre auch richtig, darum nicht als Fehlersatz
    const e = nimm(R, D.vielfrage.filter((x) => x.wort !== 'sugar'), fix), f = e.a === 'many' ? 'much' : 'many', auch = /^How/.test(e.satz) ? [e.a] : [e.a, 'a lot of', 'lots of', 'loads of'];
    return fehler({ k: 'much-many-fehler', id: e.satz, q: FEHLER_Q, de: e.de || null, satz: e.satz.replace('___', '§'), falsch: f, richtig: auch, tippen: true, regeln: [(g) => (g === 'a lot' ? 'Fast! Vor einem Nomen fehlt noch ein kleines Wort: of.' : /^(a lot of|lots of|loads of)$/.test(g) ? 'Nach How steht nie „a lot of“.' : /^(any|no)$/.test(g) && e.de ? `Mit „${g}“ heißt es „kein“ oder „keine“. Im deutschen Satz steht aber „nicht viel“ oder „nicht viele“.` : g === 'some' ? '„some“ heißt „ein paar“ oder „etwas“. Gefragt ist hier das Wort für „viel“ oder „viele“.' : null)], tip: `Prüfe, ob man „${e.wort}“ im Englischen zählen kann.`, sol: zaehlWhy(e.wort, e.a === 'many') + ' ' + MM_SOL });
  };
  const saFehler = (R, fix) => {
    const e = nimm(R, D.someany.filter((x) => 'jn'.includes(x.grund)), fix), f = e.a === 'any' ? 'some' : 'any';
    return fehler({ k: 'some-any-fehler', id: e.satz, q: FEHLER_Q, de: e.de, satz: e.satz.replace('___', '§'), falsch: f, richtig: [e.a].concat(e.grund === 'j' && /ein paar/.test(e.de) ? ['a few', 'a couple of', 'several'] : e.grund === 'j' && /etwas/.test(e.de) ? ['a little', 'a bit of', 'a little bit of'] : []), tippen: true, regeln: [(g) => (g === 'no' ? (e.grund === 'n' ? 'Der Satz ist mit n’t schon verneint. Zweimal verneinen geht im Englischen nicht.' : '„no“ heißt „kein“ oder „keine“. Der deutsche Satz ist aber nicht verneint.') : /^(much|many|a lot of|lots of|loads of)$/.test(g) ? `„${g}“ heißt „viel“ oder „viele“. Das steht nicht im deutschen Satz.` : null)], tip: 'Ist der Satz bejaht oder verneint? Passt das Mengenwort dazu?', sol: SA[e.grund] });
  };
  const nomenFehler = (R, fix) => {
    const e = nimm(R, D.mengeNomen, fix);
    return fehler({ k: 'unzaehlbar-fehler', id: e.satz, q: FEHLER_Q, satz: e.satz, falsch: e.f, richtig: [e.a], tippen: true, regeln: [], tip: 'Prüfe alle Nomen: Welches hat im Englischen keinen Plural?', sol: `„${e.a}“ hat im Englischen keinen Plural, also auch kein -s.` });
  };
  const umId = (e) => e.id;
  const umSatz = (e, m) => (e.art === 't' ? `there ${zahlbar(e) ? 'are' : 'is'} ${m} ${e.was}` : e.art === 'h' ? `${e.wer} ${habe(e)} got ${m} ${e.was}` : `${e.wer} ${m} ${e.was}`) + (e.rest ? ' ' + e.rest : '');
  const zahlbar = (e) => /s$|children|mice/.test(e.was);
  const habe = (e) => (/^(we|I|our neighbours|my grandparents|the pirates)$/.test(e.wer) ? 'have' : 'has');
  /** verneinte Fassungen */
  function mengeNein(e) {
    const r = e.rest ? ' ' + e.rest : '', w = e.was;
    if (e.art === 't') { const b = zahlbar(e) ? 'are' : 'is', l = [`there ${b} not any ${w}${r}`, `there ${b} no ${w}${r}`]; return l.concat(l.map((x) => `${e.rest} ${x.slice(0, -r.length)}`)); }
    if (e.art === 'h') { const h = habe(e), d = h === 'has' ? 'does' : 'do'; return [`${e.wer} ${h} not got any ${w}`, `${e.wer} ${d} not have any ${w}`, `${e.wer} ${h} got no ${w}`, `${e.wer} ${h} no ${w}`]; }
    const m = /^(.*) (\w+)$/.exec(e.wer), v = { eats: 'eat', needs: 'need', drinks: 'drink' }[m[2]] || m[2], d = v !== m[2] ? 'does' : 'do';
    const l = [`${m[1]} ${d} not ${v} any ${w}${r}`, `${e.wer} no ${w}${r}`]; if (r) l.push(`${e.rest} ${m[1]} ${d} not ${v} any ${w}`, `${e.rest} ${e.wer} no ${w}`);
    return l;
  }
  const mengeNeinUm = (R, fix) => {
    const e = nimm(R, D.mengeUm, fix, umId), acc = mengeNein(e);
    return tippen({
      k: 'menge-verneinen', id: e.id, q: 'Verneine den Satz mit any oder no. Schreibe den ganzen Satz.', say: 'Verneine den Satz mit einem der beiden Mengenwörter von oben. Schreibe den ganzen Satz.', satz: satz(umSatz(e, 'some')), en: satz(umSatz(e, 'some')), acc, loesung: satz(E.kurz(acc[0])),
      regeln: [
        (g) => (g.hat('not') && g.hat('some') ? 'some passt nicht zu not. Im verneinten Satz brauchst du ein anderes Mengenwort.' : null),
        (g) => (g.hat('not') && g.hat('no') ? 'Zweimal verneinen geht im Englischen nicht: entweder n’t … any oder nur no.' : null),
        (g) => (!g.nein ? (g.hat('any') ? 'any allein verneint nicht. Es fehlt noch not oder n’t beim Verb.' : 'Dein Satz ist noch nicht verneint.') : null),
        (g) => (g.hat('not') && !g.hat('any') ? 'Bei der Verneinung fehlt noch any vor dem Nomen.' : null),
      ],
      tip: 'Zwei Dinge ändern sich: Das (Hilfs-)Verb wird verneint und aus some wird ein anderes Wort.', sol: 'not (n’t) beim Verb und any statt some. Oder kürzer mit no und ohne not, wo es passt.',
    });
  };
  const howMany = (R, fix) => {
    const e = nimm(R, D.mengeUm.filter((x) => x.zahl), fix, umId), r = e.rest ? ' ' + e.rest : '';
    let acc;
    if (e.art === 't') acc = [`how many ${e.was} are there${r}`, `how many ${e.was} are there`, `how many ${e.was} are${r}`];
    else { const h = habe(e), d = h === 'has' ? 'does' : 'do', wer = uniq([E.du(e.wer)].concat(e.wer === 'I' ? [] : [e.wer], h === 'has' && !/town/.test(e.wer) ? [/Emma|Zoe|aunt/.test(e.wer) ? 'she' : 'he'] : e.wer === 'I' ? [] : ['they'])); acc = [].concat(...wer.map((w) => [`how many ${e.was} ${h} ${w} got`, `how many ${e.was} ${d} ${w} have`])); }
    const s = satz(umSatz(e, `[${e.zahl}]`));
    return tippen({
      k: 'how-many', id: e.id, q: 'Frage nach der markierten Zahl. Schreibe die ganze Frage.' + (e.wer === 'I' ? ' Du fragst die Person, die das sagt.' : ''), satz: s, en: s.replace(/[[\]]/g, ''), acc, loesung: satz(acc[0], '?'),
      regeln: [
        (g) => (g.hat('much') ? 'Man kann diese Dinge zählen. Dann passt much nicht.' : null),
        (g) => (g.w[0] !== 'how' ? 'Die Frage nach der Zahl beginnt mit How.' : null),
        (g) => (g.w[1] !== 'many' ? 'Nach How fehlt noch das Wort für „viele“ bei zählbaren Dingen.' : null),
        (g) => (e.wer === 'I' && g.w.includes('i') ? 'Du fragst die Person selbst: Aus I wird you.' : null),
        (g) => (e.art === 't' && /there are/.test(g.text) ? 'In der Frage steht das Verb vor there.' : null),
        (g) => (e.art === 'h' && new RegExp(E.roh(e.wer) + ' (have|has)').test(g.text) ? 'In der Frage steht have oder has vor dem Subjekt.' : null),
      ],
      tip: 'Beginne mit dem Fragewort für die Anzahl, dann kommt das Nomen und danach das Verb.', sol: e.art === 't' ? 'How many + Nomen + are there …?' : 'How many + Nomen + have/has + Subjekt + got?',
    });
  };
  const MENGE = mix([[sortMenge], [vielfrage], [someany], [mengeBau], [irgendwas], [mengeTippen], [mmFehler, saFehler, nomenFehler], [mengeNeinUm, mengeNeinUm, howMany]]);
  Object.assign(E, { umSatz, mengeNein });

  E.skills = [
    {
      id: 'e5-grammar-nomen', title: 'Plural und Artikel (a, an, the)', icon: '🐑',
      levels: ['Eins und viele: regelmäßiger Plural (Auswahl)', 'a oder an nach dem Klang', 'Pluralendungen -s, -es, -ies ordnen und wählen', 'Unregelmäßiger Plural (children, mice, wolves)', 'a, an, the oder kein Artikel', 'Plural selbst schreiben, alle Regeln gemischt', 'Fehler bei Plural und a/an finden und verbessern', 'Ganze Sätze in den Plural setzen'],
      card: { title: 'Plural und Artikel', text: ['Die meisten Nomen bekommen im Plural ein -s, nach Zischlauten -es. Aus Mitlaut + y wird -ies. Einige Plurale sind unregelmäßig, die lernst du auswendig.', 'Welche Form des unbestimmten Artikels steht, entscheidet der Klang: Hörst du danach einen Selbstlaut, kommt ein n dazu.'], pic: E.tafel(['cat – *cats*   box – *boxes*   city – *cities*', 'mouse – *mice*   child – *children*', '*a* uniform   –   *an* hour', 'My mum is *a* doctor.']) },
      gen: NOMEN, start: 2, minVariety: 24,
    },
    {
      id: 'e5-grammar-genitiv', title: 'Genitiv: ’s, s’ und of', icon: '🔑',
      levels: ['Ein Besitzer: ’s (Auswahl)', 'Ein oder mehrere Besitzer; ’s als Kurzform erkennen', 'Sätze mit ’s und s’ aus Bausteinen bauen', 'Unregelmäßiger Plural und Namen auf -s', 'of bei Dingen und Mengen (a cup of tea)', 'Genitiv selbst schreiben', 'Falsche Apostrophe und of/from finden und verbessern', 'Zwei Sätze zu einem mit Genitiv verbinden'],
      card: { title: 'Genitiv: Wem gehört es?', text: ['Bei einem Besitzer kommen ein Apostroph und ein s dazu. Bei mehreren Besitzern, die schon auf -s enden, kommt nur der Apostroph dazu.', 'Bei Dingen und Mengen verbindest du die beiden Nomen mit dem kleinen Wort in der letzten Zeile der Tafel.'], pic: E.tafel(["Tom*'s* bike   (ein Besitzer)", "my parents*'* car   (mehrere)", "the children*'s* room", 'the end *of* the film   a cup *of* tea']) },
      gen: GENITIV, start: 2, minVariety: 24,
    },
    {
      id: 'e5-grammar-pron', title: 'Pronomen und Begleiter', icon: '👥',
      levels: ['Subjektpronomen: he, she, it, we, you, they', 'this, that, these, those', 'Objektpronomen: me, him, her, us, them', 'Possessivbegleiter: my, his, her, its, their', 'Sätze mit Pronomen aus Bausteinen bauen', 'Zwei Pronomen in einem Text selbst schreiben', 'Fehler finden: its/it’s, their/they’re, he/him', 'Sätze umschreiben: beide Nomen durch Pronomen ersetzen'],
      card: { title: 'Pronomen und Begleiter', text: ['Pronomen stehen für Personen und Dinge. Als Subjekt (wer?) und als Objekt (wen? wem?) haben sie oft verschiedene Formen.', 'Begleiter vor einem Nomen zeigen, wem etwas gehört. Zeigewörter unterscheiden nah und fern, eins und mehrere.'], pic: E.tafel(['*I* – *me* – *my*      *he* – *him* – *his*', '*she* – *her* – *her*   *it* – *it* – *its*', '*we* – *us* – *our*   *they* – *them* – *their*', '*this* / *these* here   *that* / *those* there']) },
      gen: PRON, start: 2, minVariety: 24,
    },
    {
      id: 'e5-grammar-menge', title: 'much, many, some, any', icon: '🍪',
      levels: ['Zählbar oder nicht: many oder much', 'much und many in Fragen und Verneinungen', 'some oder any', 'Sätze mit Mengenwörtern aus Bausteinen bauen', 'something, anybody, nobody …', 'Mengenwörter selbst schreiben (auch a lot of, no)', 'Fehler bei Mengenwörtern finden und verbessern', 'Sätze verneinen und nach der Menge fragen'],
      card: { title: 'Mengenwörter', text: ['Bei Dingen, die man zählen kann, steht im Plural ein anderes Wort für „viel“ als bei Wasser, Geld oder Zeit.', 'In bejahten Sätzen und Angeboten benutzt du ein anderes kleines Mengenwort als in Verneinungen und normalen Fragen.'], pic: E.tafel(['How *many* apples?   How *much* milk?', "We've got *some* eggs.", "We haven't got *any* milk.", 'Would you like *some* tea?']) },
      gen: MENGE, start: 2, minVariety: 24,
    },
  ];
})();
