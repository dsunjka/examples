/* ==========================================================================
   Station „Wortarten und Fälle“ (Klasse 4): Erzeuger und Erklärungen, ohne Oberfläche. LT.k4.wort = { daten, skills, np, istTun, … }.
   Vorher laden: js/games/gym/_rahmen.js, js/games/gym/d5-wort-tasks.js und d5-wort.js (Aufgabentypen d5-wort-…), wort-daten.js.
   Prüfung mit eigenem Löser: tests/lib/wort4-props.js (node tests/lint-wort4.js).

   Aufgabentypen: d5-wort-wahl und choice (Auswahl), d5-wort-tippen, d5-wort-koerbe, d5-wort-teile, cloze (Lücken, auch zum Schreiben), order.
   Ab Stufe 3 ist etwa jede zweite Aufgabe eine zum Tun (istTun), soweit die Stufe eine hat.
   Jeder gezogene Eintrag hinterlässt eine Kennung in aufgabe.id, damit der Fehler von gestern denselben Satz wiederbringt, auch wenn die
   Daten inzwischen gewachsen sind (ziehe).
   ========================================================================== */
(function () {
  'use strict';
  const LT = window.LT;
  const W = LT.k4.wort;
  const D = W.daten;

  /* ======================= Hilfen ======================= */
  const cap = (s) => (s ? s[0].toLocaleUpperCase('de') + s.slice(1) : s);
  const low = (s) => (s ? s[0].toLocaleLowerCase('de') + s.slice(1) : s);
  const uniq = (l) => Array.from(new Set(l));
  const gross = (s) => s.toLocaleUpperCase('de');
  const ohneMarke = (s) => s.replace(/[[\]]/g, '');
  const und = (l) => (l.length > 1 ? l.slice(0, -1).join(', ') + ' und ' + l[l.length - 1] : l[0]);
  /** kurze Kennung eines Eintrags (FNV-1a) */
  const kenn = (text) => { let h = 2166136261; for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h.toString(36); };
  W.kenn = kenn;
  /** Einträge der Reihe nach ziehen; mit fix.id genau dieselben wie damals, bei gleich vielen Zufallszahlen */
  function ziehe(R, fix) {
    const soll = fix && fix.id ? String(fix.id).split('.') : [], ist = [];
    const z = (list) => {
      const e = R.pick(list), k = soll[ist.length], x = (k && list.find((y) => kenn(y.id) === k)) || e;
      ist.push(kenn(x.id));
      return x;
    };
    z.id = () => ist.join('.');
    return z;
  }
  /** Aufgabe zum Tun (tippen, legen, bauen, ordnen, schreiben) statt Auswahl? */
  W.istTun = (t) => !/^(choice|d5-wort-wahl)$/.test(t.type);
  const vorlesen = (q, satz) => `${q} ${ohneMarke(satz.replace(/\[\[\d+\]\]|___|\{\d\}/g, ' … ')).replace(/\n/g, ' ')}`;
  /** Beim Schreiben gilt auch ae, oe, ue */
  const schreibform = (w) => { const x = w.replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue'); return x === w ? w : [w, x]; };

  /* ======================= Beugen ======================= */
  const DEF = { m: ['der', 'des', 'dem', 'den'], f: ['die', 'der', 'der', 'die'], n: ['das', 'des', 'dem', 'das'], pl: ['die', 'der', 'den', 'die'] };
  const EIN = { m: ['ein', 'eines', 'einem', 'einen'], f: ['eine', 'einer', 'einer', 'eine'], n: ['ein', 'eines', 'einem', 'ein'] };
  const FALL = ['', '1. Fall', '2. Fall', '3. Fall', '4. Fall'];
  const FRAGE = ['', 'Wer oder was?', 'Wessen?', 'Wem?', 'Wen oder was?'];
  const FALLFRAGE = [1, 2, 3, 4].map((k) => `${FALL[k]}: ${FRAGE[k]}`);
  /** Adjektiv ohne das -e der Grundform: müde → müd-e, müd-en */
  const adjStamm = (a) => a.replace(/e$/, '');
  const art = (x) => (x.pl ? 'pl' : x.n.g);
  /** Form des Nomens x = { n, pl } im Fall 1 bis 4 */
  const form = (x, k) => (x.pl ? (k === 3 ? x.n.dpl : x.n.pl) : k === 2 ? x.n.gen : x.n.schwach && k > 2 ? x.n.gen : x.n.w);
  /** Wortgruppe: o = { ein, adj } → { art, adj, nomen, text } */
  function np(x, k, o = {}) {
    const g = art(x), a = (o.ein && !x.pl ? EIN : DEF)[g][k - 1];
    const e = !x.pl && (k === 1 || (k === 4 && g !== 'm')) ? 'e' : 'en';
    const adj = o.adj ? adjStamm(o.adj) + e : null, nomen = form(x, k);
    return { art: a, adj, nomen, text: [a, adj, nomen].filter(Boolean).join(' ') };
  }
  W.np = np;
  W.form = form;
  /** Wortgruppe in den Satzrahmen setzen; vorn: Platz am Satzanfang (nur 1. Fall) */
  const satzbau = (r, x, vorn) => (r.fall === 1 && r.vorn ? (vorn ? r.vorn : r.hinten).replace('{v}', x.pl ? r.pl : r.sg) : r.text);
  const setze = (text, was) => (text.startsWith('§') ? text.replace('§', () => was.replace(/^(\[?)(.)/, (m, a, b) => a + b.toLocaleUpperCase('de'))) : text.replace('§', () => was));
  const PAARE = [].concat(...D.rahmen.concat(D.leicht).map((r) => r.wer.map((x) => ({ id: r.id + x.id, r, x }))));
  const paare = (k, wahl) => PAARE.filter((p) => p.r.fall === k && wahl(p.x, p.r));
  W.PAARE = PAARE;
  const ez = (g) => (x) => !x.pl && g.includes(x.n.g);
  const ganz = (r, k) => r.frage.replace('…', FRAGE[k].replace('?', ''));
  const HUNDE = ['', 'der Hund', 'des Hundes', 'dem Hund', 'den Hund'];
  const HUND = '„der Hund“, „des Hundes“, „dem Hund“ oder „den Hund“';

  /* ======================= Fertigkeit 1: Wortarten ======================= */
  const WA = {
    N: { name: 'Nomen', alle: 'alle Nomen', ein: 'ein Nomen', regel: 'Es nennt ein Lebewesen, ein Ding oder etwas Gedachtes und kann einen Artikel haben.' },
    V: { name: 'Verb', alle: 'alle Verben', ein: 'ein Verb', regel: 'Es sagt, was jemand tut oder was geschieht, und verändert sich mit der Person.' },
    A: { name: 'Adjektiv', alle: 'alle Adjektive', ein: 'ein Adjektiv', regel: 'Es sagt, wie jemand oder etwas ist.' },
    R: { name: 'Artikel', alle: 'alle Artikel', ein: 'ein Artikel', regel: 'Er begleitet ein Nomen.' },
    P: { name: 'Pronomen', alle: 'alle Pronomen', ein: 'ein Pronomen', regel: 'Es steht für eine Person oder Sache.' },
    K: { name: 'Bindewort', alle: 'alle Bindewörter', ein: 'ein Bindewort', regel: 'Es verbindet Wörter oder Sätze.' },
    X: { name: 'sonstige Wörter', alle: 'alle sonstigen Wörter', ein: 'ein sonstiges Wort', regel: 'Es passt in keine der anderen Wortarten.' },
  };
  W.WA = WA;
  const NAMEN = ['Lena', 'Mia', 'Tim', 'Lea', 'Ben', 'Bamberg'].reduce((o, n) => { o[n] = o[gross(n)] = 1; return o; }, {});
  const warum = (w, c) => (c === 'N' && NAMEN[w] ? `„${w}“ ist ein Nomen. Auch Namen sind Nomen.` : c === '-' ? `„${w}“ zählt hier nicht mit.` : `„${w}“ ist ${WA[c].ein}. ${WA[c].regel}`);
  /** Wort liegt im falschen Korb: sagen, was dort nicht passt, nicht wohin es gehört */
  const NICHT = {
    Nomen: 'kein Nomen: Es nennt kein Lebewesen, kein Ding und nichts Gedachtes.',
    Verb: 'kein Verb: Es verändert sich nicht, wenn du „ich“ oder „wir“ einsetzt.',
    Adjektiv: 'kein Adjektiv: Es sagt nicht, wie jemand oder etwas ist.',
    Artikel: 'kein Artikel. Dazu gehören nur „der“, „die“, „das“, „ein“, „eine“ und ihre Formen.',
    Pronomen: 'kein Pronomen: Es vertritt hier keine Person oder Sache.',
    Bindewort: 'kein Bindewort: Es verbindet hier keine Wörter oder Sätze.',
    'sonstige Wörter': 'kein sonstiges Wort: Es passt in eine der anderen Wortarten.',
  };
  const warumNicht = (w, korb) => `„${w}“ ist ${NICHT[korb]}`;
  const TIPP = {
    N: 'Schiebe ein Adjektiv ein. Es rutscht immer direkt vor das Nomen.',
    V: 'Das Verb verändert sich, wenn du „wir“ oder „ich“ einsetzt. Probiere es aus.',
    A: 'Frage: Wie ist jemand oder etwas? Adjektive stehen nicht nur vor dem Nomen, sondern auch hinter „ist“.',
    P: 'Welche Wörter stehen für eine Person oder Sache, ohne sie zu nennen?',
    K: 'Ein Bindewort verbindet Wörter oder Sätze. Suche die Nahtstellen.',
    X: 'Schließe der Reihe nach aus: Nomen, Artikel, Verb, Adjektiv, Pronomen, Bindewort.',
  };
  const klein = (x, i) => (i === 0 && x.c !== 'N' ? low(x.w) : x.w);
  const satzText = (s) => s.tok.map((x) => x.w + x.p).join(' ');
  const zahl = (s, c) => s.tok.filter((x) => x.c === c).length;
  /** Lösungssatz: Wörter einer Wortart nennen, dahinter einmal die Regel */
  const nenne = (c, l) => `${l.length > 1 ? (c === 'X' ? 'Sonstige Wörter' : WA[c].alle.slice(5)) : c === 'X' ? 'Sonstiges Wort' : WA[c].name}: ${und(l.map((w) => `„${w}“`))}. ${{ N: 'Ein Nomen kann einen Artikel haben.', V: 'Ein Verb verändert sich mit der Person.', A: 'Ein Adjektiv sagt, wie jemand oder etwas ist.', R: 'Ein Artikel begleitet ein Nomen.', P: 'Ein Pronomen steht für eine Person oder Sache.', K: 'Ein Bindewort verbindet Wörter oder Sätze.', X: 'Das passt in keine der sechs anderen Wortarten.' }[c]}`;
  function tippeSatz(R, fix, c, liste, o = {}) {
    const z = ziehe(R, fix), s = z(liste), zeig = (x, i) => (o.gross ? gross(x.w) : klein(x, i));
    const a = s.tok.map((x, i) => (x.c === c ? String(i) : null)).filter(Boolean), eines = o.eines && a.length === 1;
    const frage = `Tippe ${eines ? 'das ' + WA[c].name : WA[c].alle} an${c === 'X' ? ' (kein Nomen, Verb, Adjektiv, Artikel, Pronomen, Bindewort)' : ''}.`;
    return {
      type: 'd5-wort-tippen', art: 'satz', k: (o.gross ? 'gross-' : 'satz-') + c, id: z.id(), q: frage,
      tokens: s.tok.map((x) => ({ w: o.gross ? gross(x.w) : x.w, p: x.p })), a, zeig: s.tok.map(zeig),
      egal: s.tok.map((x, i) => (x.c === '-' ? String(i) : null)).filter(Boolean),
      tip: c === 'A' && o.eines ? 'Frage bei jedem Nomen: Wie ist es?' : TIPP[c],
      sol: nenne(c, a.map((i) => zeig(s.tok[i], Number(i)))),
      say: `${frage} ${satzText(s)}`,
      explain(given, res) {
        const i = Number(res.wrong[0]);
        if (res.wrong.length) return warum(zeig(s.tok[i], i), s.tok[i].c);
        return res.missing === 1 ? 'Alles Angetippte stimmt, aber ein Wort fehlt noch.' : `Alles Angetippte stimmt, aber es fehlen noch ${res.missing} Wörter.`;
      },
    };
  }
  function karten(R) {
    const worte = [], a = {};
    ['N', 'V', 'A'].forEach((k) => R.sample(D.karten[k], 2).forEach((w) => { worte.push({ v: w, text: w }); a[w] = WA[k].name; }));
    return {
      type: 'd5-wort-koerbe', k: 'karten', q: 'Ordne nach Wortarten.', worte: R.shuffle(worte), koerbe: ['Nomen', 'Verb', 'Adjektiv'], a,
      tip: 'Passt ein Artikel davor? Kann man es tun? Kann man es steigern oder fragen: Wie ist etwas?',
      sol: 'Ein Nomen kann einen Artikel haben, ein Verb sagt, was man tut, ein Adjektiv sagt, wie etwas ist.',
      explain: (given, res) => warumNicht(res.wrong[0], given[res.wrong[0]]),
    };
  }
  function staemme(R, fix) {
    const z = ziehe(R, fix), s1 = z(D.staemme), s2 = z(D.staemme.filter((x) => x !== s1)), worte = [], a = {};
    [s1, s2].forEach((s) => ['N', 'A', 'V'].forEach((k) => { const w = gross(s[k]); worte.push({ v: w, text: w }); a[w] = WA[k].name; }));
    return {
      type: 'd5-wort-koerbe', k: 'staemme', id: z.id(), q: 'Alle Wörter stehen in Großbuchstaben, Verben und Adjektive in der Grundform. Ordne nach Wortarten.',
      worte: R.shuffle(worte), koerbe: ['Nomen', 'Verb', 'Adjektiv'], a,
      tip: 'Gleicher Wortstamm, andere Wortart. Prüfe mit einem Artikel, mit „wir …“ und mit Steigern.',
      sol: [s1, s2].map((s) => `Nomen: ${s.N}, Adjektiv: ${s.A}, Verb: ${s.V}.`).join(' '),
      explain: (given, res) => warumNicht(res.wrong[0], given[res.wrong[0]]),
    };
  }
  /** n Wörter eines Satzes in Körbe; koerbe: erlaubte Wortarten, o.immer muss vorkommen */
  function satzKoerbe(R, fix, liste, klassen, n, o) {
    const wahl = (s) => { const da = new Set(); return s.tok.map((x, i) => ({ v: 'w' + i, i, text: klein(x, i), c: x.c })).filter((x) => { if (!klassen.includes(x.c) || da.has(x.text)) return false; da.add(x.text); return true; }); };
    const z = ziehe(R, fix), s = z(liste.filter((x) => { const w = wahl(x), kl = uniq(w.map((y) => y.c)); return w.length >= n && kl.length >= o.arten && kl.includes(o.immer); }));
    const alle = R.shuffle(wahl(s)), kl = klassen.filter((c) => alle.some((x) => x.c === c)).slice();
    // je Wortart mindestens ein Wort, dann auffüllen; höchstens fünf Körbe
    const erlaubt = [o.immer].concat(R.shuffle(kl.filter((c) => c !== o.immer))).slice(0, 5);
    const passend = alle.filter((x) => erlaubt.includes(x.c)), erst = erlaubt.map((c) => passend.find((x) => x.c === c));
    const w = erst.concat(passend.filter((x) => !erst.includes(x))).slice(0, n), a = {};
    if (w.length < n) return null;
    w.forEach((x) => { a[x.v] = WA[x.c].name; });
    const auf = (o.koerbe || klassen).filter((k) => w.some((x) => x.c === k) || (o.koerbe && o.koerbe.includes(k))), ids = new Set(w.map((x) => x.i));
    const satz = s.tok.map((x, i) => (ids.has(i) ? `[${x.w}]` : x.w) + x.p).join(' '), q = 'Welche Wortart haben die markierten Wörter?';
    return {
      type: 'd5-wort-koerbe', k: 'satzkorb', id: z.id(), q, satz, worte: w.slice().sort((x, y) => x.i - y.i).map((x) => ({ v: x.v, text: x.text })), koerbe: auf.slice(0, 5).map((k) => WA[k].name), a,
      tip: o.tip,
      sol: nenne(o.immer, w.filter((x) => x.c === o.immer).sort((x, y) => x.i - y.i).map((x) => x.text)),
      say: `${q} ${satzText(s)}`,
      explain: (given, res) => warumNicht(w.find((x) => x.v === res.wrong[0]).text, given[res.wrong[0]]),
    };
  }
  const DOPPELTIPP = (c) => `Dasselbe Wort kann verschiedene Wortarten haben. ${c === 'V' ? 'Setze eine andere Person ein: Verändert sich das Wort mit?' : 'Nennt es etwas, oder sagt es, wie etwas ist?'}`;
  function doppel(R, fix) {
    const z = ziehe(R, fix), e = z(D.doppel), c = R.pick(['N', e.c]), satz = c === 'N' ? e.N : e.s, q = 'Welche Wortart hat das markierte Wort?';
    return {
      type: 'd5-wort-wahl', k: 'doppel', id: z.id(), q, satz, options: ['Nomen', 'Verb', 'Adjektiv', 'Pronomen'], shuffle: false, a: WA[c].name, tip: DOPPELTIPP(e.c),
      sol: `${{ N: `Hier ist es ein Nomen, im Satz mit Groß- und Kleinschreibung steht „${e.w}“ mit großem Anfangsbuchstaben.`, V: 'Hier ist es ein Verb: Es sagt, was jemand tut oder was geschieht.', A: 'Hier ist es ein Adjektiv: Es sagt, wie jemand oder etwas ist.' }[c]} In einem anderen Satz kann es ${WA[c === 'N' ? e.c : 'N'].ein} sein.`,
      say: `${q} ${ohneMarke(satz).toLocaleLowerCase('de')}`,
      explain: (given) => ({ Nomen: 'Ein Nomen nennt ein Lebewesen, ein Ding oder etwas Gedachtes. Das tut das Wort hier nicht.', Verb: 'Ein Verb verändert sich, wenn du eine andere Person einsetzt. Dieses Wort bleibt gleich.', Adjektiv: 'Ein Adjektiv sagt, wie jemand oder etwas ist. Das passt hier nicht.', Pronomen: 'Ein Pronomen steht für eine Person oder Sache, zum Beispiel er, wir oder ihm.' }[given]),
    };
  }
  /** dasselbe Wort in zwei Sätzen und ein zweites Wort: Karten 1 bis 3 in Körbe legen */
  function doppelKorb(R, fix) {
    const z = ziehe(R, fix), e = z(D.doppel), f = z(D.doppel.filter((x) => x !== e && x.c !== e.c)), c = R.pick(['N', f.c]);
    const l = R.shuffle([{ w: e.w, c: 'N', s: e.N }, { w: e.w, c: e.c, s: e.s }, { w: f.w, c, s: c === 'N' ? f.N : f.s }]), a = {}, q = 'Dasselbe Wort, aber nicht immer dieselbe Wortart: Ordne die markierten Wörter zu.';
    l.forEach((x, i) => { a['s' + i] = WA[x.c].name; });
    return {
      type: 'd5-wort-koerbe', k: 'doppelkorb', id: z.id(), q, satz: l.map((x, i) => `${i + 1}: ${x.s}`).join(' '), worte: l.map((x, i) => ({ v: 's' + i, text: `${i + 1}: ${gross(x.w)}` })), koerbe: ['Nomen', 'Verb', 'Adjektiv'], a,
      tip: 'Prüfe jeden Satz für sich: Nennt das Wort etwas, sagt es, was jemand tut, oder sagt es, wie etwas ist?',
      sol: l.map((x, i) => `Satz ${i + 1}: ${WA[x.c].name}.`).join(' '), say: `${q} ${l.map((x) => ohneMarke(x.s).toLocaleLowerCase('de')).join(' ')}`,
      explain(given, res) { const i = Number(res.wrong[0][1]); return `In Satz ${i + 1} ist „${gross(l[i].w)}“ ${NICHT[given[res.wrong[0]]]}`; },
    };
  }
  const satzSet = (...n) => D.saetze.filter((s) => n.includes(s.set));
  const mit = (l, c, n) => l.filter((s) => zahl(s, c) >= n);
  const GROSSTAUGLICH = satzSet(1, 2, 4).filter((s) => !/ß/.test(s.id));
  function genArten(lv, R, fix) {
    if (lv === 1) return karten(R);
    if (lv === 2) { const c = R.pick(['V', 'A']); return tippeSatz(R, fix, c, c === 'A' ? mit(satzSet(1), 'A', 1) : satzSet(1), { eines: true }); }
    if (lv === 3) return R.chance(0.6) ? satzKoerbe(R, fix, satzSet(2, 4).filter((s) => zahl(s, 'K') === 0), ['N', 'V', 'A', 'R', 'P'], 5, { arten: 4, immer: R.pick(['R', 'P']), koerbe: ['N', 'V', 'A', 'R', 'P'], tip: 'Ein Artikel begleitet ein Nomen. Ein Pronomen steht allein für ein Nomen.' }) : staemme(R, fix);
    if (lv === 4) { const c = R.pick(['P', 'A']); return tippeSatz(R, fix, c, mit(satzSet(2), c, 2)); }
    // alle Sätze der Gruppe 3 haben mindestens ein Bindewort außer und, oder, aber
    if (lv === 5) return R.chance(0.5) ? tippeSatz(R, fix, 'K', satzSet(3)) : satzKoerbe(R, fix, satzSet(3), ['N', 'V', 'P', 'K'], 5, { arten: 3, immer: 'K', koerbe: ['N', 'V', 'P', 'K'], tip: 'Lass das Wort weg. Fallen dann zwei Teile auseinander, war es ein Bindewort.' });
    if (lv === 6) return R.chance(0.5) ? tippeSatz(R, fix, 'X', satzSet(4)) : satzKoerbe(R, fix, satzSet(4), ['N', 'V', 'A', 'P', 'K', 'X'], 5, { arten: 4, immer: 'X', tip: 'Prüfe zuerst die Wortarten, die du kennst. Was in keine passt, kommt zu den sonstigen Wörtern.' });
    if (lv === 7) {
      if (R.chance(0.5)) return satzKoerbe(R, fix, satzSet(2, 4), ['N', 'V', 'A', 'R', 'P', 'X'], 7, { arten: 5, immer: 'A', tip: 'Suche zuerst die Nomen. Was davor steht, gehört meist dazu.' });
      const c = R.pick(['N', 'N', 'A', 'V']);
      return tippeSatz(R, fix, c, mit(GROSSTAUGLICH, c, 2), { gross: true });
    }
    return R.chance(0.6) ? doppelKorb(R, fix) : doppel(R, fix);
  }

  /* ======================= Fertigkeit 2: Pronomen ======================= */
  const PRON = { m: ['', 'er', '', 'ihm', 'ihn'], f: ['', 'sie', '', 'ihr', 'sie'], n: ['', 'es', '', 'ihm', 'es'], pl: ['', 'sie', '', 'ihnen', 'sie'] };
  const pro = (x, k) => PRON[art(x)][k];
  const GESCHLECHT = { m: 'männlich (der)', f: 'weiblich (die)', n: 'sächlich (das)', pl: 'Mehrzahl' };
  // „das Mädchen“ lassen wir weg: es und sie sind beide üblich
  const ersetzbar = (x) => x.n.w !== 'Mädchen';
  const pronSol = (x, k, r) => `„${np(x, k).text}“: ${GESCHLECHT[art(x)]}. Frage: „${ganz(r, k)}“ Das passende Pronomen ist „${pro(x, k)}“.`;
  function pronWahl(R, fix, k, wahl, falsch, tip) {
    const z = ziehe(R, fix), p = z(paare(k, (x, r) => ersetzbar(x) && !r.leicht && wahl(x))), x = p.x, a = pro(x, k), g = np(x, k).text, q = 'Ersetze die markierten Wörter durch ein Pronomen.';
    const satz = setze(satzbau(p.r, x, true), `[${g}]`), f = (w) => (k === 1 ? cap(w) : w);
    const opts = [a].concat(falsch(x).filter((w) => w !== a).slice(0, k === 1 ? 2 : 3)).map(f);
    return {
      type: 'd5-wort-wahl', k: 'pron-' + k + (x.pl ? 'pl' : ''), id: z.id(), q, satz, options: k === 1 ? ['Er', 'Sie', 'Es'] : R.shuffle(opts), shuffle: k === 1 ? false : undefined, a: f(a),
      tip: tip(x, p.r), sol: pronSol(x, k, p.r), say: vorlesen(q, satz),
      explain(given) {
        const w = low(given);
        if (k > 1 && [1, 3, 4].some((j) => j !== k && pro(x, j) === w)) return `${x.pl ? 'Die Mehrzahl stimmt' : 'Geschlecht und Zahl stimmen'}, aber „${w}“ steht nicht im selben Fall wie „${g}“.`;
        if (k > 1 && w === 'euch') return '„euch“ passt nur, wenn du mit diesen Personen sprichst.';
        return `„${w}“ passt nicht zu „${np(x, 1).text}“: ${x.pl ? 'Hier sind es mehrere.' : 'Achte auf das Geschlecht.'}`;
      },
    };
  }
  function pronSchreiben(R, fix, k, tip) {
    const z = ziehe(R, fix), p = z(paare(k, (x, r) => ersetzbar(x) && !r.leicht && !x.pl)), x = p.x, g = np(x, k).text, q = `Schreibe das passende Pronomen für „${g}“.`;
    return {
      type: 'cloze', k: 'pron-schreiben-' + k, id: z.id(), q, text: `${setze(p.r.text, g)}\n${p.r.text.replace('§', '[[0]]')}`, gaps: [{ a: pro(x, k), typed: true }],
      tip: tip(x, p.r), sol: pronSol(x, k, p.r), say: `${q} ${setze(p.r.text, g)}`,
      explain: (given) => { const w = low(String(given[0]).trim()); return [1, 3, 4].some((j) => pro(x, j) === w) ? `Das Geschlecht stimmt, aber „${w}“ steht nicht im selben Fall wie „${g}“.` : `Das passt noch nicht zu „${g}“: Achte auf Geschlecht und Fall.`; },
    };
  }
  const NAME = { m: 'männlich', f: 'weiblich', n: 'sächlich' };
  function gruppen(R, fix) {
    const p = R.pick(['wir', 'ihr', 'sie']), z = ziehe(R, fix), g = z(D.pron.gruppen.filter((x) => x.p === p)), t = z(D.pron.tun), v = p === 'ihr' ? t.b : t.a, q = 'Ersetze die markierten Wörter durch ein Pronomen.', satz = `[${g.w}] ${v} ${t.r}.`;
    return {
      type: 'd5-wort-wahl', k: 'gruppen-' + p, id: z.id(), q, satz, options: R.shuffle({ wir: ['Wir', 'Ihr', 'Sie', 'Ich'], ihr: ['Ihr', 'Wir', 'Sie', 'Du'], sie: ['Sie', 'Wir', 'Ihr', 'Er'] }[p]), a: cap(p),
      tip: { wir: 'Wer spricht? Gehört die Person, die spricht, selbst dazu?', ihr: 'Hören diese Personen gerade zu, weil du mit ihnen sprichst? Oder erzählst du nur von ihnen?', sie: 'Hören diese Personen gerade zu, weil du mit ihnen sprichst? Oder erzählst du nur von ihnen? Gehörst du selbst dazu?' }[p],
      sol: { wir: `Ich gehöre selbst dazu, also „wir“: Wir ${v} ${t.r}.`, ihr: `Ich spreche mit diesen Personen, also „ihr“: Ihr ${v} ${t.r}.`, sie: `Ich spreche über mehrere andere, also „sie“: Sie ${v} ${t.r}.` }[p],
      say: vorlesen(q, satz),
      explain: (given) => ({ Wir: '„Wir“ passt nur, wenn die Person, die spricht, selbst dazugehört.', Ihr: '„Ihr“ passt nur, wenn du mit mehreren Personen sprichst.', Sie: '„Sie“ passt nur, wenn du über andere sprichst.' }[given] || `„${given}“ steht für eine einzelne Person. Hier sind es mehrere.`),
    };
  }
  const BEZUG = [].concat(...D.pron.bezug.map((b) => b.f.map((f) => ({ id: b.s + f.t, b, f }))));
  const gruppenIn = (s) => s.match(/\{[^}]+\}/g).map((x) => ({ g: x[1], t: x.slice(3, -1) }));
  function bezug(R, fix, tippen) {
    const z = ziehe(R, fix), e = z(BEZUG.filter((x) => tippen || gruppenIn(x.b.s).length > 2)), g = gruppenIn(e.b.s), ziel = g.find((x) => x.g === e.f.g), p = /\[(.+)\]/.exec(e.f.t)[1];
    const s1 = e.b.s.replace(/\{.:([^}]+)\}/g, '$1'), s2 = ohneMarke(e.f.t), sol = `„${p}“ steht für ein Nomen, das ${NAME[e.f.g]} ist. Das ist nur „${low(ziel.t)}“.`;
    const anders = (t) => { const x = g.find((y) => y.t.split(' ').includes(t) || low(y.t) === t); return x ? `„${low(x.t)}“ ist ${NAME[x.g]}. Dazu passt „${low(p)}“ nicht.` : `„${t}“ gehört zu keiner Wortgruppe, für die „${low(p)}“ stehen kann.`; };
    if (tippen) {
      const tok = s1.split(' ').map((w) => { const m = /^(.*?)([.,]?)$/.exec(w); return { w: m[1], p: m[2] }; }), start = s1.slice(0, s1.indexOf(ziel.t)).split(' ').length - 1, a = ziel.t.split(' ').map((_, i) => String(start + i)), q = `Tippe im ersten Satz die Wörter an, für die „${p}“ steht.\n${s1} ${s2}`;
      return {
        type: 'd5-wort-tippen', art: 'satz', k: 'bezug-tippen', id: z.id(), q, tokens: tok, a, zeig: tok.map((x, i) => (i ? x.w : low(x.w))), tip: 'Prüfe alle Nomen des ersten Satzes: der, die oder das?', sol,
        explain: (given, res) => (res.wrong.length ? anders(tok[Number(res.wrong[0])].w) : 'Es fehlt noch ein Wort: Artikel und Nomen gehören zusammen.'),
      };
    }
    const q = `Wofür steht „${p}“?`;
    return { type: 'd5-wort-wahl', k: 'bezug', id: z.id(), q, satz: `${s1} ${e.f.t}`, options: g.map((x) => low(x.t)), shuffle: false, a: low(ziel.t), tip: 'Welches Nomen hat das Geschlecht, das zum Pronomen passt?', sol, say: `${q} ${s1} ${s2}`, explain: (given) => anders(given) };
  }
  const PERSON = { ich: { 1: 'ich', 3: 'mir', 4: 'mich' }, du: { 1: 'du', 3: 'dir', 4: 'dich' } };
  const PERSONSATZ = [].concat(...D.pron.person.map((s) => ['ich', 'du'].map((p) => ({ id: s.id + p, s: s.s, p, fall: s.fall, f: s.f }))), D.pron.fest.map((s) => { const p = /^m/.test(s.a) ? 'ich' : 'du'; return { id: s.id, s: s.s, p, fall: PERSON[p][3] === s.a ? 3 : 4, f: s.f }; }));
  const fragt = (f, k) => f.replace('…', FRAGE[k].replace('?', '').replace(' oder was', ''));
  function mirMich(R, fix) {
    const z = ziehe(R, fix), e = z(PERSONSATZ), P = PERSON[e.p], q = 'Welches Wort passt?';
    return {
      type: 'd5-wort-wahl', k: 'person-' + e.p, id: z.id(), q, satz: e.s, options: R.shuffle([P[1], P[3], P[4]]), a: P[e.fall],
      tip: 'Das Verb bestimmt den Fall. Setze probeweise „dem Hund“ und „den Hund“ ein: Was klingt richtig?',
      sol: `Frage: „${fragt(e.f, e.fall)}“ Antwort: ${P[e.fall]}. Probe: ${HUNDE[e.fall]}.`, say: vorlesen(q, e.s),
      explain: (given) => (given === P[1] ? `„${given}“ steht nur im 1. Fall. Hier tut jemand anderes etwas.` : `Mit „${given}“ müsste auch „${HUNDE[given === P[3] ? 3 : 4]}“ in den Satz passen. Das klingt falsch.`),
    };
  }
  function mirMichSchreiben(R, fix) {
    const z = ziehe(R, fix), e = z(D.pron.zwei), P = PERSON[R.pick(['ich', 'du'])], q = `Schreibe „${P[4]}“ oder „${P[3]}“ in die Lücken.`;
    return {
      type: 'cloze', k: 'person-schreiben', id: z.id(), q, text: e.s, gaps: e.k.map((k) => ({ a: P[k], typed: true })), tip: `Zwei Verben, zwei Fragen: Wen oder wem?`,
      sol: `${fragt(e.f[0], e.k[0])} ${cap(P[e.k[0]])}. ${fragt(e.f[1], e.k[1])} ${cap(P[e.k[1]])}.`, say: vorlesen(q, e.s),
      explain: (given, res) => `Prüfe die ${res.wrong[0] ? 'zweite' : 'erste'} Lücke: Setze probeweise „dem Hund“ und „den Hund“ ein.`,
    };
  }
  /** Satz aus wer, Verb, wem, was. „Die Tante“ und „das Buch“ nie zusammen: Eine der beiden Gruppen ist männlich. */
  const maennl = (x) => !x.pl && x.n.g === 'm';
  const gibt = (z, liste, wem, was) => {
    const e = z(liste), d = z(e.wem.filter(wem)), s = z(e.wer), a = z(e.was.filter((x) => (maennl(s) || maennl(x)) && (!was || was(x))));
    return { e, s, d, a };
  };
  const GEBEN = (wem) => D.geben.filter((e) => e.wem.some(wem));
  function doppelErsatz(R, fix) {
    const z = ziehe(R, fix), { e, s, d, a } = gibt(z, GEBEN(ersetzbar), ersetzbar), kopf = `${cap(np(s, 1).text)} ${e.v}`, dt = np(d, 3).text, at = np(a, 4).text, pa = pro(a, 4), pd = pro(d, 3);
    return {
      type: 'd5-wort-teile', k: 'doppelersatz', id: z.id(), q: `Ersetze beide Wortgruppen durch Pronomen:\n${kopf} ${dt} ${at}.`, muster: `${kopf} {0} {1}.`,
      slots: [{ label: `„${at}“`, opts: R.shuffle(['ihn', 'sie', 'es', 'er']) }, { label: `„${dt}“`, opts: R.shuffle(['ihm', 'ihr', 'ihnen', 'ihn']) }], a: [pa, pd],
      tip: 'Bestimme für jede Wortgruppe Geschlecht und Fall einzeln.', sol: `„${at}“ wird zu „${pa}“, „${dt}“ wird zu „${pd}“: ${kopf} ${pa} ${pd}.`,
      explain: (given, res) => { const i = res.wrong[0]; return `„${given[i]}“ passt nicht zu „${i ? dt : at}“: Achte auf ${i ? 'Geschlecht, Zahl und Fall' : 'Geschlecht und Fall'}.`; },
    };
  }
  function pronText(R, fix) {
    const z = ziehe(R, fix), nur = R.chance(0.2), tip = 'Wer ist jeweils gemeint? Frage dann: wer, wem oder wen? Auch das Verb hilft dir.', q = 'Setze die passenden Pronomen ein.';
    if (nur) {
      const e = z(D.pron.lueckentexte), text = e.s;
      return { type: 'cloze', k: 'text-fest', id: z.id(), q, text, gaps: e.g.map((o) => ({ a: o[0], options: R.shuffle(o) })), tip, sol: `Richtig sind der Reihe nach: ${e.g.map((o) => `„${low(o[0])}“`).join(', ')}.`, say: vorlesen(q, text), explain: (given, res) => `Lücke ${res.wrong[0] + 1} passt noch nicht: Wer oder was ist dort gemeint?` };
    }
    const e = z(D.pron.texte), [ga, gb] = R.pick([['m', 'f'], ['m', 'pl'], ['f', 'm']]), name = R.pick(D.pron.namen[ga]), gaps = [], wer = [];
    const kopf = e.s.replace('{A}', name).replace('{B}', e.b[gb === 'pl' ? 'p' : gb]);
    const text = kopf.replace(/\[\[([AB])(\d)\]\]/g, (m, p, k, pos) => {
      const g = p === 'A' ? ga : gb, a = PRON[g][k], gr = /\. $/.test(kopf.slice(0, pos)) ? cap : (x) => x;
      // Lücke für das Kind selbst: nie das Pronomen der anderen Person im 1. Fall anbieten, sonst ginge auch der umgekehrte Satz
      // „ihr“ nicht bei einem Mädchen: „Dort tröstet ihr ihn“ wäre auch ein richtiger Satz
      const rest = p === 'A' ? ['ihm', 'ihn'] : [PRON[g][k === '3' ? 4 : 3], PRON[ga][k]];
      gaps.push({ a: gr(a), options: R.shuffle(uniq([a].concat(rest))).map(gr) });
      wer.push(p === 'A' ? name : e.b[gb === 'pl' ? 'p' : gb]);
      return `[[${gaps.length - 1}]]`;
    });
    if (gaps.some((g) => g.options.length < 2)) return null;
    return {
      type: 'cloze', k: 'text', id: z.id(), q, text, gaps, tip, sol: `Richtig sind der Reihe nach: ${gaps.map((g, i) => `„${low(g.a)}“ für „${wer[i]}“`).join(', ')}.`, say: vorlesen(q, text),
      explain: (given, res) => `Lücke ${res.wrong[0] + 1} passt noch nicht: Dort ist ${wer[res.wrong[0]] === name ? name : 'die andere Seite'} gemeint. Achte auf den Fall.`,
    };
  }
  function genPron(lv, R, fix) {
    const tun = lv > 2 && R.chance(0.55);
    if (lv === 1) return pronWahl(R, fix, 1, ez('mfn'), () => ['er', 'sie', 'es'], () => 'Der Artikel zeigt das Geschlecht: der, die oder das?');
    if (lv === 2) return gruppen(R, fix);
    if (lv === 3) return tun ? pronSchreiben(R, fix, 4, (x) => `Bestimme zuerst das Geschlecht: Das Nomen ist ${NAME[x.n.g]}. Frage dann: Wen oder was?`)
      : pronWahl(R, fix, 4, ez('mfn'), (x) => ({ m: ['er', 'ihm', 'es'], f: ['ihr', 'ihn', 'er'], n: ['ihn', 'ihm', 'sie'] }[x.n.g]), (x, r) => `Bestimme das Geschlecht des Nomens. Frage dann: „${ganz(r, 4)}“ Das Pronomen steht im selben Fall.`);
    if (lv === 4) return tun ? pronSchreiben(R, fix, 3, (x, r) => `Frage: „${ganz(r, 3)}“ Welches Geschlecht hat das Nomen?`)
      : pronWahl(R, fix, 3, ez('mfn'), (x) => ({ m: ['ihn', 'er', 'ihr'], f: ['sie', 'ihm', 'ihn'], n: ['ihn', 'es', 'ihr'] }[x.n.g]), (x, r) => (x.n.g === 'f' ? '„der“ gehört hier nicht zu einem männlichen Nomen. Frage nach dem Fall.' : `Frage: „${ganz(r, 3)}“`));
    if (lv === 5) {
      if (tun) return bezug(R, fix, true);
      if (R.chance(0.4)) return bezug(R, fix, false);
      const k = R.pick([3, 3, 4]);
      return pronWahl(R, fix, k, (x) => x.pl, () => (k === 3 ? ['sie', 'ihr', 'euch'] : ['ihnen', 'ihr', 'es']), (x, r) => `Einzahl oder Mehrzahl? Frage dann: „${ganz(r, k)}“`);
    }
    if (lv === 6) return tun ? mirMichSchreiben(R, fix) : mirMich(R, fix);
    return lv === 7 ? doppelErsatz(R, fix) : pronText(R, fix);
  }

  /* ======================= Fertigkeit 3: Fälle erkennen ======================= */
  const HUNDPROBE = 'Mache die Probe: Setze ein männliches Nomen ein, zum Beispiel ' + HUND + '.';
  function fallWahl(R, fix, k, wahl, o) {
    const z = ziehe(R, fix), p = z(paare(k, (x, r) => (o.leicht || !r.leicht) && wahl(x))), x = p.x, g = np(x, k), vorn = R.chance(0.5), satz = setze(satzbau(p.r, x, vorn), `[${g.text}]`);
    const einfach = o.leicht, q = einfach ? 'Mit welcher Frage findest du die markierten Wörter?' : 'In welchem Fall stehen die markierten Wörter?';
    return {
      type: 'd5-wort-wahl', k: (einfach ? 'frage-' : 'fall-') + k, id: z.id(), q, satz, options: einfach ? [1, 3, 4].map((j) => FRAGE[j]) : FALLFRAGE, shuffle: false, a: einfach ? FRAGE[k] : FALLFRAGE[k - 1],
      tip: o.tip(x, p.r, g), say: vorlesen(q, satz),
      sol: `Frage: „${ganz(p.r, k)}“ Antwort: ${g.text}. Das ist der ${FALL[k]}.${o.probe ? ` Probe: ${HUNDE[k]}.` : ''}`,
      explain(given) { const j = FRAGE.findIndex((f) => f && given.endsWith(f)); if (k === 2) return `„${g.text}“ gehört zu dem Nomen davor. Mit „${FRAGE[j]}“ findest du diese Wörter nicht.`; return `Setze deine Frage ein: „${ganz(p.r, j)}“ Darauf ist „${g.text}“ nicht die Antwort.`; },
    };
  }
  /** Teile eines Satzes → Wörter zum Antippen */
  const inWorte = (teile) => [].concat(...teile.map((t) => t.t.split(' ').map((w) => ({ w, f: t.f, t: t.t })))).map((x, i, l) => ({ w: i ? x.w : cap(x.w), p: i === l.length - 1 ? '.' : '', f: x.f, t: x.t }));
  function tippeFall(R, fix, teile, k, o) {
    const tok = inWorte(teile), a = tok.map((x, i) => (x.f === k ? String(i) : null)).filter(Boolean), q = `Tippe alle Wörter an, die im ${FALL[k]}${o.frage === false ? '' : ` (${FRAGE[k]})`} stehen.`, ziel = teile.find((t) => t.f === k).t;
    return {
      type: 'd5-wort-tippen', art: 'satz', k: o.k + k, id: o.id, q, tokens: tok.map((x) => ({ w: x.w, p: x.p })), a, zeig: tok.map((x, i) => (i ? x.w : low(x.w))), tip: o.tip, sol: o.sol(ziel),
      say: `${q} ${tok.map((x) => x.w + x.p).join(' ')}`,
      explain(given, res) {
        if (!res.wrong.length) return 'Es fehlt noch ein Wort: Artikel und Nomen gehören zusammen.';
        const x = tok[Number(res.wrong[0])];
        if (!x.f) return o.verb && x.w === o.verb ? `„${x.w}“ ist das Verb. Stelle damit die Frage aus der Aufgabe.` : `„${low(x.w)}“ steht in keinem Fall. Gesucht sind Artikel und Nomen.`;
        return o.falsch ? o.falsch(x) : `„${x.t}“ ist die Antwort auf „${FRAGE[x.f]}“ Gesucht sind die Wörter im ${FALL[k]}.`;
      },
    };
  }
  const gibtFrage = (k, v, s, d, a) => `${FRAGE[k].replace('?', '')} ${v} ${[k !== 1 && s, k !== 3 && d, k !== 4 && a].filter(Boolean).join(' ')}?`;
  function tippeGibt(R, fix, lv) {
    const wem = lv === 3 ? ez('mn') : lv === 4 ? ez('f') : (x) => x.pl, z = ziehe(R, fix), k = R.pick(lv === 3 ? [3, 4, 2] : [3, 3, 2]);
    if (k === 2) {
      const e = z(D.besitz.filter((x) => x.wessen.some(wem))), b = z(e.wessen.filter(wem)), a = z(e.was), s = np(e.wer[0], 1).text, bt = np(b, 2).text, at = np(a, 4, { ein: false }).text;
      return tippeFall(R, fix, [{ t: s, f: 1 }, { t: bt, f: 2 }, { t: e.v }, { t: at, f: 4 }], 2, { k: 'tippen-fall-', id: z.id(), verb: e.v, tip: 'Eine Wortgruppe gehört zu dem Nomen davor. Stelle die Frage aus der Aufgabe mit diesem Nomen.', sol: (w) => `Frage: „Wessen ${s.split(' ')[1]} ${e.v} ${at}?“ Antwort: ${w}. Das ist der 2. Fall.` });
    }
    const { e, s, d, a } = gibt(z, GEBEN(wem), wem, lv === 3 ? (x) => !x.pl : null), ein = R.chance(0.5), wemVorn = R.chance(0.3) && art(d) !== 'f';
    const st = np(s, 1).text, dt = np(d, 3).text, at = np(a, 4, { ein }).text, teile = wemVorn ? [{ t: dt, f: 3 }, { t: e.v }, { t: st, f: 1 }, { t: at, f: 4 }] : [{ t: st, f: 1 }, { t: e.v }, { t: dt, f: 3 }, { t: at, f: 4 }];
    return tippeFall(R, fix, teile, k, {
      k: 'tippen-fall-', id: z.id(), verb: e.v, tip: lv === 4 && maennl(s) ? 'Zweimal steht „der“ im Satz. Stelle die Frage aus der Aufgabe zusammen mit dem Verb.' : `Suche zuerst das Verb „${e.v}“. Stelle dann die Frage aus der Aufgabe.`,
      sol: (w) => `Frage: „${gibtFrage(k, e.v, st, dt, at)}“ Antwort: ${w}. Das ist der ${FALL[k]}.`,
    });
  }
  const KORBFALL = ['', '1. Fall (Wer oder was?)', '2. Fall (Wessen?)', '3. Fall (Wem?)', '4. Fall (Wen oder was?)'];
  function fallKoerbe(R, fix) {
    const z = ziehe(R, fix), was = R.pick(['geben', 'besitz', 'vier']), wohin = (l) => { const g = l.map((x, i) => ({ v: 'g' + i, text: x.t, f: x.f })); return g; };
    let teile, fragen;
    if (was === 'geben') {
      const { e, s, d, a } = gibt(z, D.geben, () => true), t = [np(s, 1).text, np(d, 3).text, np(a, 4).text];
      teile = [{ t: t[0], f: 1 }, { t: e.v }, { t: t[1], f: 3 }, { t: t[2], f: 4 }]; fragen = [1, 3, 4].map((k) => gibtFrage(k, e.v, ...t));
    } else {
      const e = z(was === 'besitz' ? D.besitz : D.alleVier), b = z(e.wessen), d = e.wem ? z(e.wem) : null, a = z(e.was), s = np(e.wer[0], 1).text, bt = np(b, 2).text, dt = d ? np(d, 3).text : null, at = np(a, 4).text;
      if (d && d.n === b.n) return null;
      teile = [{ t: s, f: 1 }, { t: bt, f: 2 }, { t: e.v }].concat(d ? { t: dt, f: 3 } : [], { t: at, f: 4 });
      fragen = [`Wessen ${s.split(' ')[1]} ${e.v} ${d ? 'etwas' : at}?`];
    }
    const g = wohin(teile.filter((x) => x.f)), a = {}, q = 'In welchem Fall stehen die markierten Wortgruppen?', satz = `${cap(teile.map((x) => x.t).join(' '))}.`;
    g.forEach((x) => { a[x.v] = KORBFALL[x.f]; });
    return {
      type: 'd5-wort-koerbe', k: 'fallkorb-' + was, id: z.id(), q, satz: `${teile.map((x, i) => (x.f ? `[${i ? x.t : cap(x.t)}]` : x.t)).join(' ')}.`, worte: g.map((x) => ({ v: x.v, text: x.text })), koerbe: KORBFALL.slice(1), a,
      tip: was === 'geben' ? 'Beginne mit: Wer oder was tut etwas? Frage dann mit dem Verb weiter.' : 'Eine Wortgruppe gehört zu dem Nomen davor. Wie fragst du nach ihr? Frage dann mit dem Verb weiter.',
      sol: was === 'geben' ? fragen.map((f, i) => `${f} ${cap(g[i].text)}.`).join(' ') : `${fragen[0]} ${cap(teile[1].t)}. Das ist der 2. Fall. Nach den anderen fragst du mit dem Verb „${teile[2].t}“.`,
      say: `${q} ${satz}`,
      explain: (given, res) => { const x = g.find((y) => y.v === res.wrong[0]); return `„${x.text}“ liegt noch falsch. Auf „${FRAGE[KORBFALL.indexOf(given[x.v])]}“ ist das hier nicht die Antwort.`; },
    };
  }
  const nachWort = (w, k, x) => `Nach „${w}“ steht der ${FALL[k]}: ${w} ${HUNDE[k]}, ${w} ${np(x, k).text}.`;
  function praepWahl(R, fix) {
    const z = ziehe(R, fix), e = z(D.praep), x = z(e.wer), k = e.fall, g = np(x, k).text, satz = setze(e.text, `[${g}]`), q = 'In welchem Fall stehen die markierten Wörter?';
    return {
      type: 'd5-wort-wahl', k: 'praep-' + k, id: z.id(), q, satz, options: FALL.slice(1), shuffle: false, a: FALL[k], tip: `Setze „Hund“ ein: ${e.wort} der, des, dem oder den Hund?`, sol: nachWort(e.wort, k, x), say: vorlesen(q, satz),
      explain: (given) => `Im ${given} müsste es „${e.wort} ${HUNDE[Number(given[0])]}“ heißen. Das klingt falsch.`,
    };
  }
  function praepTippen(R, fix) {
    const z = ziehe(R, fix), e = z(D.praep2), g1 = z(e.g1.wer), s = z(e.wer), g2 = z(e.g2.wer), k = R.pick([3, 4]), setz = { '§1': { t: np(g1, e.g1.fall).text, f: e.g1.fall }, '§2': { t: np(g2, e.g2.fall).text, f: e.g2.fall }, '§': { t: np(s, 1).text, f: 1 } };
    const teile = e.text.replace('.', '').split(/(§[12]?)/).filter((x) => x.trim()).map((x) => setz[x] || { t: x.trim() }), da = e.g1.fall === k ? g1 : g2, wort = e.g1.fall === k ? low(e.text.split(' ')[0]) : / (\S+) §2/.exec(e.text)[1];
    return tippeFall(R, fix, teile, k, { k: 'tippen-praep-', id: z.id(), frage: false, tip: 'Mache bei jeder Wortgruppe die Probe mit „Hund“: der, des, dem oder den Hund?', sol: () => nachWort(wort, k, da), falsch: (x) => `Bei „${x.t}“ zeigt die Probe „${HUNDE[x.f]}“. Das ist nicht der ${FALL[k]}.` });
  }
  /** gleiche Form, verschiedene Fälle: Nomen, für die es in beiden Fällen genug Sätze gibt */
  const GLEICH = [];
  uniq(PAARE.filter((p) => !p.r.leicht && !maennl(p.x)).map((p) => p.x.id)).forEach((id) => {
    const l = PAARE.filter((p) => p.x.id === id && !p.r.leicht), x = l[0].x;
    (art(x) === 'f' ? [[2, 3], [1, 4]] : [[1, 4]]).forEach(([a, b]) => [[a, b], [b, a]].forEach(([k, j]) => {
      const ja = l.filter((p) => p.r.fall === k), nein = l.filter((p) => p.r.fall === j);
      if (ja.length && nein.length > 1) GLEICH.push({ id: id + k, x, k, j, ja, nein });
    }));
  });
  W.GLEICH = GLEICH;
  function gleich(R, fix) {
    const z = ziehe(R, fix), e = z(GLEICH), ja = z(e.ja), n1 = z(e.nein), n2 = z(e.nein.filter((p) => p !== n1)), g = np(e.x, e.k).text, s = (p) => setze(satzbau(p.r, e.x, false), g);
    return {
      type: 'choice', k: 'gleich-' + e.k, id: z.id(), q: `In welchem Satz steht „${g}“ im ${FALL[e.k]}?`, options: R.shuffle([ja, n1, n2].map(s)), a: s(ja),
      tip: e.k === 4 || e.k === 1 ? `Wer tut etwas, und mit wem oder was geschieht etwas? Stelle in jedem Satz die Frage nach „${g}“.` : `Stelle in jedem Satz die Frage nach „${g}“. Oder mache die Probe mit „Hund“.`,
      sol: `Frage: „${ganz(ja.r, e.k)}“ Antwort: ${g}. In den beiden anderen Sätzen fragst du „${FRAGE[e.j]}“`,
      explain(given) { const p = [n1, n2].find((y) => s(y) === given); return p ? `Hier fragst du: „${ganz(p.r, e.j)}“ Das ist der ${FALL[e.j]}.` : 'Dieser Satz passt nicht.'; },
    };
  }
  function genFaelle(lv, R, fix) {
    const stelle = (x, r) => `Stelle die Frage mit dem ganzen Satz: „${r.frage}“`, suche = () => 'Suche die Frage, auf die genau die markierten Wörter antworten.';
    if (lv === 1) return fallWahl(R, fix, R.pick([1, 4]), ez('m'), { leicht: true, tip: stelle });
    if (lv === 2) return fallWahl(R, fix, R.pick([3, 3, 4, 1]), ez('m'), { leicht: true, tip: stelle });
    if (lv <= 5 && R.chance(0.5)) return tippeGibt(R, fix, lv);
    const k = R.pick([1, 2, 3, 4]);
    if (lv === 3) return fallWahl(R, fix, k, (x) => ez(k === 2 || k === 3 ? 'mn' : 'm')(x) && !(x.n.schwach && k === 4), { tip: suche });
    if (lv === 4) return fallWahl(R, fix, k, ez(k === 1 || k === 4 ? 'fn' : 'f'), { probe: true, tip: (x, r, g) => `„${g.art}“ verrät den Fall nicht. ${HUNDPROBE}` });
    if (lv === 5) return fallWahl(R, fix, k, (x) => x.pl, { probe: true, tip: (x, r, g) => `„${g.art}“ allein reicht nicht. Stelle die Frage mit dem ganzen Satz: „${r.frage}“` });
    if (lv === 6) return fallKoerbe(R, fix);
    if (lv === 7) return R.chance(0.5) ? praepTippen(R, fix) : praepWahl(R, fix);
    return gleich(R, fix);
  }

  /* ======================= Fertigkeit 4: im richtigen Fall einsetzen ======================= */
  /** „den Jungen“ kann auch Mehrzahl im 3. Fall sein, „die Lehrer“ Mehrzahl im 4. Fall: solche Nomen nicht, wo beides angeboten wird */
  const eindeutig = (x, k) => !(k === 3 && x.n.dpl === form(x, 3)) && !(k === 4 && x.n.pl === form(x, 4));
  const verbVon = (r) => r.frage.replace('…', '').replace('?', '').trim();
  const formSol = (p, k, g) => `Frage: „${ganz(p.r, k)}“ Das ist der ${FALL[k]}: ${g}. Probe: ${HUNDE[k]}.`;
  const zeigt = (w) => ({ der: '„der“ steht bei männlichen Nomen im 1. Fall und bei weiblichen im 2. und 3. Fall.', den: '„den“ passt zu männlichen Nomen im 4. Fall.', dem: '„dem“ passt zum 3. Fall bei männlichen und sächlichen Nomen.', die: '„die“ passt zu weiblichen Nomen im 1. und 4. Fall.', das: '„das“ passt zu sächlichen Nomen im 1. und 4. Fall.', einen: '„einen“ passt zu männlichen Nomen im 4. Fall.', einem: '„einem“ passt zum 3. Fall.', ein: '„ein“ passt bei männlichen Nomen nur zum 1. Fall.' }[low(w)]);
  /* Sätze mit Namen kommen hier nicht vor: „Tom hilft ___ Bäcker“ ginge auch mit „der“ */
  function artikelWahl(R, fix, kasus, wahl, arts, o = {}) {
    const k = R.pick(kasus), z = ziehe(R, fix), p = z(paare(k, (x, r) => !r.leicht && !x.pl && wahl(x) && (o.ein || k === 1 || k === 4 && !arts(x).includes('die') || eindeutig(x, k)))), g = np(p.x, k, { ein: o.ein }), roh = satzbau(p.r, p.x, R.chance(0.6));
    const vorn = roh.startsWith('§'), satz = roh.replace('§', `___ ${g.nomen}`), f = (w) => (vorn ? cap(w) : w), q = o.ein ? 'Welches Wort passt?' : 'Welcher Artikel passt?';
    return {
      type: 'd5-wort-wahl', k: 'artikel-' + k + (o.ein ? 'ein' : ''), id: z.id(), q, satz, options: R.shuffle([g.art].concat(R.shuffle(arts(p.x).filter((w) => w !== g.art)).slice(0, o.n || 2))).map(f), a: f(g.art),
      tip: o.tip(p.x, p.r, k), sol: formSol(p, k, g.text), say: vorlesen(q, satz), explain: (given) => `${zeigt(given)} Hier brauchst du etwas anderes.`,
    };
  }
  const probeTipp = (x, r) => `Das Verb entscheidet. Setze in Gedanken „der Hund“ in den Satz ein und sprich ihn deutlich: „${r.frage}“`;
  function einSchreiben(R, fix) {
    const z = ziehe(R, fix), q = 'Schreibe „einen“ oder „einem“.', tip = 'Das Verb entscheidet. Setze „dem Hund“ oder „den Hund“ ein und sprich den Satz deutlich.';
    if (R.chance(0.5)) {
      const k = R.pick([3, 4]), p = z(paare(k, (x, r) => !r.leicht && ez('m')(x))), text = p.r.text.replace('§', `[[0]] ${form(p.x, k)}`);
      return { type: 'cloze', k: 'ein-schreiben-' + k, id: z.id(), q, text, gaps: [{ a: np(p.x, k, { ein: true }).art, typed: true }], tip, sol: formSol(p, k, np(p.x, k, { ein: true }).text), say: vorlesen(q, text), explain: (given) => zeigt(String(given[0]).trim()) || 'Hier passt nur „einen“ oder „einem“.' };
    }
    const { e, s, d, a } = gibt(z, GEBEN(ez('m')), ez('m'), maennl), text = `${cap(np(s, 1).text)} ${e.v} [[0]] ${form(d, 3)} [[1]] ${form(a, 4)}.`;
    return { type: 'cloze', k: 'ein-schreiben-34', id: z.id(), q, text, gaps: [{ a: 'einem', typed: true }, { a: 'einen', typed: true }], tip: 'Im Satz gibt es zwei Fragen: Wer bekommt etwas? Und was?', sol: `Wem? Einem ${form(d, 3)}. Wen oder was? Einen ${form(a, 4)}.`, say: vorlesen(q, text), explain: (given, res) => `Lücke ${res.wrong[0] + 1} passt noch nicht. Setze dort probeweise „dem Hund“ und „den Hund“ ein.` };
  }
  function artikelSchreiben(R, fix) {
    const z = ziehe(R, fix), ks = R.shuffle([3, 4]), p = ks.map((k) => z(paare(k, (x, r) => !r.leicht && !x.pl && eindeutig(x, k)))), g = p.map((y, i) => np(y.x, ks[i])), q = 'Schreibe die passenden Artikel: der, die, das, den oder dem.';
    if (p[0].x.n === p[1].x.n) return null;
    const text = p.map((y, i) => y.r.text.replace('§', `[[${i}]] ${g[i].nomen}`)).join('\n');
    return {
      type: 'cloze', k: 'artikel-schreiben', id: z.id(), q, text, gaps: g.map((x) => ({ a: x.art, typed: true })), tip: `Welches Geschlecht hat das Nomen? Mache dann in jedem Satz die Probe mit ${HUNDE.slice(3).map((x) => `„${x}“`).join(' und ')}.`,
      sol: p.map((y, i) => `${FRAGE[ks[i]]} ${cap(g[i].text)}.`).join(' '), say: vorlesen(q, text), explain: (given, res) => { const i = res.wrong[0]; return `Prüfe „${g[i].nomen}“: ${zeigt(String(given[i]).trim()) || 'Gesucht ist ein bestimmter Artikel.'}`; },
    };
  }
  const nenn = (x, adj) => np(x, 1, { adj }).text;
  function teileAdj(R, fix) {
    const k = R.pick([3, 4]), z = ziehe(R, fix), p = z(paare(k, (x, r) => !r.leicht && !x.pl && eindeutig(x, k))), adj = R.pick(p.x.n.adj), g = np(p.x, k, { adj });
    const arts = R.shuffle(uniq(['der', 'den', 'dem', DEF[p.x.n.g][0]]).filter((w) => w !== g.art)).slice(0, 2), adjs = R.shuffle(['e', 'en', 'er', 'em'].map((e) => adjStamm(adj) + e).filter((w) => w !== g.adj)).slice(0, 2), muster = p.r.text.replace('§', `{0} {1} ${g.nomen}`);
    return {
      type: 'd5-wort-teile', k: 'teile-adj-' + k, id: z.id(), q: `Setze „${nenn(p.x, adj)}“ richtig ein.`, muster, slots: [{ label: 'Artikel', opts: R.shuffle(arts.concat(g.art)) }, { label: 'Adjektiv', opts: R.shuffle(adjs.concat(g.adj)) }], a: [g.art, g.adj],
      tip: `Artikel und Adjektiv ändern sich gemeinsam. Bestimme zuerst den Artikel mit der Frage „${p.r.frage}“`, sol: formSol(p, k, g.text),
      explain: (given, res) => (res.wrong[0] === 0 ? `${zeigt(given[0])} Hier brauchst du etwas anderes.` : `Der Artikel stimmt. Nach „${g.art}“ hat das Adjektiv hier eine andere Endung.`),
    };
  }
  function teileNomen(R, fix, lv) {
    const z = ziehe(R, fix), wessen = lv === 6;
    let p, k = 2;
    if (wessen) p = z(paare(2, (x) => ez('mn')(x) && !x.n.schwach));
    else {
      const mehr = (x, fall) => x.pl && (fall === 3 ? x.n.g !== 'f' && x.n.dpl !== x.n.pl : x.n.g === 'n' && x.n.dpl !== x.n.pl);
      p = z(paare(3, (x) => mehr(x, 3)).concat(...D.praep.map((r) => r.wer.filter((x) => mehr(x, r.fall)).map((x) => ({ id: r.id + x.id, r, x })))));
      k = p.r.fall;
    }
    const x = p.x, g = np(x, k), nomen = uniq([g.nomen].concat(wessen ? [x.n.w, k === 2 && x.n.pl !== x.n.w ? x.n.pl : x.n.dpl] : [x.n.pl, x.n.dpl, x.n.w])).slice(0, 3), arts = wessen ? ['des', 'dem', x.n.g === 'n' ? 'das' : 'den'] : ['den', 'die', 'der'], ein = nenn(x), pw = p.r.wort;
    return {
      type: 'd5-wort-teile', k: wessen ? 'teile-2' : 'teile-pl-' + k + (pw ? 'praep' : ''), id: z.id(), q: `Setze „${ein}“ richtig ein.`, muster: p.r.text.replace('§', '{0} {1}'), slots: [{ label: 'Artikel', opts: R.shuffle(arts) }, { label: 'Nomen', opts: R.shuffle(nomen) }], a: [g.art, g.nomen],
      tip: wessen ? `Wessen ${p.r.frage.split(' ')[1]}? Hier verändert sich auch das Nomen.` : pw ? `Sprich: ${low(pw)} … ${x.n.w === 'Hund' ? 'Pferde oder Pferden' : 'Hunde oder Hunden'}? Übertrage das auf das andere Nomen.` : `„${p.r.frage}“ Es sind mehrere. Oft verändert sich auch das Nomen.`,
      sol: pw ? `Nach „${pw}“ steht der ${FALL[k]}, hier in der Mehrzahl: ${pw} ${g.text}.` : `Frage: „${ganz(p.r, k)}“ Antwort: ${g.text}. Das ist der ${FALL[k]}${wessen ? '' : ' in der Mehrzahl'}.`,
      explain: (given, res) => (res.wrong[0] === 0 ? `Der Artikel „${given[0]}“ passt hier nicht. ${wessen ? 'Frage: Wessen?' : 'Achte darauf, dass es mehrere sind.'}` : `Der Artikel stimmt, aber das Nomen „${given[1]}“ braucht hier eine andere Endung.`),
    };
  }
  function vierer(R, fix) {
    const z = ziehe(R, fix), e = z(D.viererlei), adj = R.pick(e.adj), x = { n: D.nomen[e.w], pl: false }, f = [1, 2, 3, 4].map((k) => np(x, k, { adj }).text), wahl = uniq(f).concat(x.n.g === 'f' ? `die ${adj}en ${e.w}` : []);
    return {
      type: 'cloze', k: 'vierer', id: z.id(), q: `Setze „${f[0]}“ überall richtig ein.`, text: e.s.map((s, i) => s.replace('§', `[[${i}]]`)).join('\n'),
      gaps: f.map((a, i) => { const v = e.s[i].startsWith('§') ? cap : (w) => w; return { a: v(a), options: R.shuffle(wahl).map(v) }; }),
      tip: x.n.g === 'm' ? 'Stelle in jedem Satz eine eigene Frage: Wer oder was? Wessen? Wem? Wen oder was?' : 'Zwei Fälle können gleich aussehen. Mache die Probe mit „der alte Hund“.',
      sol: f.map((a, i) => `${FRAGE[i + 1]} ${cap(a)}.`).join(' '), say: vorlesen(`Setze „${f[0]}“ überall richtig ein.`, e.s.map((s) => s.replace('§', '___')).join(' ')),
      explain: (given, res) => `Satz ${res.wrong[0] + 1} stimmt noch nicht. Setze dort „der alte Hund“ in der passenden Form ein und übertrage sie.`,
    };
  }
  function genForm(lv, R, fix) {
    const tun = R.chance(0.55), dreiVier = (x, r, k) => (k === 1 ? `Frage nach „${form(x, 1)}“: Tut er etwas, oder geschieht etwas mit ihm?` : `Achte auf das Verb und stelle die Frage: „${r.frage}“`);
    if (lv === 1) return artikelWahl(R, fix, [1, 4], ez('m'), () => ['der', 'den', 'dem'], { tip: dreiVier });
    if (lv === 2) return artikelWahl(R, fix, [3, 3, 4], ez('m'), () => ['der', 'den', 'dem'], { tip: dreiVier });
    if (lv === 3) return tun ? einSchreiben(R, fix) : artikelWahl(R, fix, [3, 4], ez('m'), () => ['einen', 'einem', 'ein'], { ein: true, tip: probeTipp });
    if (lv === 4) return tun ? artikelSchreiben(R, fix) : artikelWahl(R, fix, [3, 4], ez('mfn'), () => ['der', 'die', 'das', 'den', 'dem'], { n: 3, tip: (x, r) => `Welchen Artikel hat „${x.n.w}“ in der Grundform? Wie verändert er sich in diesem Satz? „${r.frage}“` });
    if (lv === 5) return teileAdj(R, fix);
    return lv === 8 ? vierer(R, fix) : teileNomen(R, fix, lv);
  }

  /* ======================= Fertigkeit 5: Steigern ======================= */
  const ST = D.steigern;
  const reihe = (s) => `${s.w}, ${s.k}, am ${s.s}`;
  const ding = (x) => (x.g === '0' ? x.w : `${x.best ? DEF[x.g][0] : EIN[x.g][0]} ${x.w}`);
  const best = (x) => (x.g === '0' ? x.w : `${DEF[x.g][0]} ${x.w}`);
  /** Vergleichssatz aus einer Reihe; st = 'k' oder 's' */
  function ausReihe(R, z, filter, st) {
    const e = z(D.reihen.filter(filter)), idx = R.sample(e.d.map((_, i) => i), st === 'k' ? 2 : 3), hoch = Math.max(...idx), x = e.d[hoch], ist = 'ist';
    if (st === 'k') return { adj: e.adj, satz: `${cap(ding(x))} ${ist} ___ als ${ding(e.d[Math.min(...idx)])}.` };
    return { adj: e.adj, satz: `Von ${und(idx.map((i) => e.d[i].w))} ${ist} ${best(x)} am ___.` };
  }
  const STIPP = { k: 'Zwei Dinge werden verglichen, „als“ steht dahinter. Welche Endung kommt dazu?', s: 'Hier wird aus allen das eine herausgesucht. Achte auf „am“.' };
  function steigErklaer(s, st, w) {
    if (w === s.w) return 'Das ist die Grundform. Hier wird aber verglichen.';
    if (st === 'k' && (w === s.s || w === 'am ' + s.s)) return 'Das ist die 2. Vergleichsstufe. Zu „als“ passt sie nicht.';
    if (st === 's' && w === s.k) return 'Das ist die 1. Vergleichsstufe. Nach „am“ steht die 2. Vergleichsstufe.';
    return `„${w}“ ist keine Vergleichsstufe von „${s.w}“. ${s.art === 'u' ? 'Achte auf den Selbstlaut.' : s.art === 'x' ? 'Dieses Adjektiv wird unregelmäßig gesteigert.' : 'Achte auf die Endung.'}`;
  }
  function steigWahl(R, z, v, st, o) {
    const s = ST[v.adj], q = `Setze „${s.w}“ richtig ein.`, a = st === 'k' ? s.k : s.s, falsch = (o.falsch ? (st === 'k' ? s.fk : s.fs) : []).concat(st === 'k' ? [o.falsch && s.art !== 'x' ? s.s : 'am ' + s.s, s.w] : [s.k, s.w]);
    return { type: 'd5-wort-wahl', k: `steig-${st}-${s.art}`, id: z.id(), q, satz: v.satz, options: R.shuffle([a].concat(uniq(falsch).filter((x) => x !== a).slice(0, o.falsch ? 3 : 2))), a, tip: o.tip(st, s), sol: `Die Reihe heißt: ${reihe(s)}. ${st === 'k' ? 'Vor „als“ steht die 1. Vergleichsstufe.' : 'Nach „am“ steht die 2. Vergleichsstufe.'}`, say: vorlesen(q, v.satz), explain: (given) => steigErklaer(s, st, given) };
  }
  const tippbar = (s) => !/ß/.test(s.w + s.k + s.s);
  const alle = (s, st) => { const l = [].concat(schreibform(st === 'k' ? s.k : s.s)); if (s.w === 'früh' && st === 's') l.push('frühsten', 'fruehsten'); return l.length > 1 ? l : l[0]; };
  function steigSchreiben(R, z, v, st, tip) {
    const s = ST[v.adj], q = `Schreibe „${s.w}“ in der richtigen Stufe.`;
    return { type: 'cloze', k: `steig-schreiben-${st}`, id: z.id(), q, text: v.satz.replace('___', '[[0]]'), gaps: [{ a: alle(s, st), typed: true }], tip: tip(st, s), sol: `Die Reihe heißt: ${reihe(s)}.`, say: vorlesen(q, v.satz), explain: (given) => { const w = low(String(given[0]).trim()); return [s.w, s.k, s.s, 'am ' + s.s].includes(w) ? steigErklaer(s, st, w) : 'Das ist noch nicht die gesuchte Form. Sprich alle drei Stufen laut.'; } };
  }
  const VGL = (filter) => D.vergleiche.filter(filter).map((x) => ({ id: x.id, satz: x.s, adj: x.adj, st: x.st }));
  function alsWie(R, fix, tun) {
    const z = ziehe(R, fix), tip = 'Sind beide gleich oder verschieden? Davon hängt das kleine Wort ab.', dialekt = 'Im Dialekt hört man oft „wie“. In der Schule schreibst du „als“.';
    const versch = () => { if (R.chance(0.5)) { const v = z(D.alltag); return { a: `${v.a}`, k: ST[v.adj].k, b: v.b }; } const v = ausReihe(R, z, () => true, 'k'), m = /^(.+) ___ als (.+)\.$/.exec(v.satz); return { a: m[1], k: ST[v.adj].k, b: m[2] }; };
    if (tun) {
      const v = versch(), g = z(D.gleich), l = R.shuffle([{ s: `${v.a} ${v.k} §${v.b === '' ? '' : ' ' + v.b}.`, a: 'als' }, { s: `${g.s} § ${g.r}.`, a: 'wie' }]), text = l.map((x, i) => x.s.replace('§', `[[${i}]]`)).join('\n'), q = 'Schreibe „als“ oder „wie“.';
      return { type: 'cloze', k: 'alswie-schreiben', id: z.id(), q, text, gaps: l.map((x) => ({ a: x.a, typed: true })), tip: 'Einmal sind beide verschieden, einmal gleich. Achte auf „so“ und „genauso“.', sol: 'Nach der 1. Vergleichsstufe steht „als“. Nach „so“ und „genauso“ steht „wie“.', say: vorlesen(q, text), explain: (given, res) => `Satz ${res.wrong[0] + 1} stimmt noch nicht. Sind dort beide gleich oder verschieden?` };
    }
    if (R.chance(0.55)) {
      const v = versch(), a = `${v.a} ${v.k} als ${v.b}.`;
      return { type: 'choice', k: 'alswie-satz', id: z.id(), q: 'Welcher Satz ist richtig?', options: R.shuffle([a, `${v.a} ${v.k} wie ${v.b}.`, `${v.a} so ${v.k} als ${v.b}.`]), a, tip, sol: `Beide sind verschieden, also „${v.k} als“. ${dialekt}`, explain: (given) => (/ wie /.test(given) ? '„wie“ passt nur, wenn beide gleich sind.' : '„so“ passt nur, wenn beide gleich sind.') };
    }
    const g = z(D.gleich), satz = `${g.s} ___ ${g.r}.`, wort = /genauso/.test(g.s) ? 'genauso' : 'so', q = 'Welches Wort passt?';
    return { type: 'd5-wort-wahl', k: 'alswie-gleich', id: z.id(), q, satz, options: R.shuffle(['wie', 'als', 'als wie']), a: 'wie', tip: `Achte auf „${wort}“: Sind beide gleich oder verschieden?`, sol: `Beide sind gleich, also „${wort} … wie“.`, say: vorlesen(q, satz), explain: (given) => (given === 'als' ? '„als“ steht nach der 1. Vergleichsstufe, wenn beide verschieden sind.' : '„als wie“ gibt es in der Schriftsprache nicht. Es steht immer nur eines der beiden Wörter.') };
  }
  function stufe(R, fix) {
    const z = ziehe(R, fix), n = z(D.stufenNomen), s = ST[R.pick(n.adj)], st = R.pick(['g', 'k', 's']), der = st === 's' || R.chance(0.4), e = der ? 'e' : { m: 'er', f: 'e', n: 'es' }[n.g], q = 'Welche Stufe hat das markierte Wort?';
    const wort = st === 'g' ? (s.w + e).replace('ee', 'e') : st === 'k' ? s.k + e : s.s.slice(0, -1), NAMEN = { g: 'Grundform', k: '1. Vergleichsstufe', s: '2. Vergleichsstufe' }, satz = `Das ist ${der ? DEF[n.g][0] : EIN[n.g][0]} [${wort}] ${n.w}.`;
    return { type: 'd5-wort-wahl', k: 'stufe-' + st, id: z.id(), q, satz, options: Object.keys(NAMEN).map((x) => NAMEN[x]), shuffle: false, a: NAMEN[st], tip: `Bilde alle drei Stufen und suche das Wort in der Reihe. Die Endung vor „${n.w}“ zählt nicht mit.`, sol: `Die Reihe heißt: ${reihe(s)}. „${wort}“ gehört zur ${NAMEN[st]}.`, say: vorlesen(q, satz), explain: () => `Lass die Endung weg, die nur zu „${n.w}“ passt. Vergleiche dann mit „${s.w}“.` };
  }
  function ordnen(R, fix) {
    const z = ziehe(R, fix), s = z(Object.keys(ST).map((k) => ST[k]).filter((x) => x.art !== 'r')), a = [s.w, s.k, 'am ' + s.s];
    return { type: 'order', k: 'ordnen', id: z.id(), q: 'Ordne von der Grundform bis zur 2. Vergleichsstufe.', items: R.shuffle(a), a, ends: ['Grundform', '2. Vergleichsstufe'], tip: 'Bilde einen Satz mit „als“. Welches Wort passt hinein?', sol: `Grundform: ${s.w}. 1. Vergleichsstufe: ${s.k}. 2. Vergleichsstufe: am ${s.s}.`, explain: () => 'Die Reihenfolge stimmt noch nicht. Die 1. Vergleichsstufe steht in der Mitte.' };
  }
  function endeEr(R, fix) {
    const z = ziehe(R, fix), um = R.chance(0.4), satz = (x) => `${x.a} ist ${ST[x.w].k}.`;
    const gleiche = um ? z(D.endeEr) : z(D.ohneAls), l = um ? D.ohneAls : D.endeEr, f1 = z(l), f2 = z(l.filter((x) => x !== f1)), t = (x) => x.s || satz(x), a = t(gleiche), grund = [gleiche, f1, f2].filter((x) => x.s);
    return {
      type: 'choice', k: um ? 'ende-er-grund' : 'ende-er', id: z.id(), q: um ? 'In welchem Satz steht die Grundform?' : 'In welchem Satz steht die 1. Vergleichsstufe?', options: R.shuffle([a, t(f1), t(f2)]), a,
      tip: 'Nicht jedes Wort mit -er am Ende ist gesteigert. Lass „-er“ weg: Bleibt ein Adjektiv übrig? Ein Umlaut wird dabei oft wieder zu a, o oder u.', sol: `${und(grund.map((x) => `„${x.w}“`))} ${grund.length > 1 ? 'enden' : 'endet'} schon in der Grundform auf -er. ${um ? 'Die anderen Wörter sind gesteigert' : `„${ST[gleiche.w].k}“ kommt von „${gleiche.w}“`}.`,
      explain(given) { const x = [f1, f2].find((y) => t(y) === given); return x.s ? `„${x.w}“ ist die Grundform. Gesteigert heißt es „${x.w === 'sauer' || x.w === 'teuer' || x.w === 'finster' ? { sauer: 'saurer', teuer: 'teurer', finster: 'finsterer' }[x.w] : x.w + 'er'}“.` : `„${ST[x.w].k}“ ist gesteigert, es kommt von „${x.w}“.`; },
    };
  }
  /** Adjektiv vor einem Nomen beugen */
  function vorNomen(R, fix, tun) {
    const z = ziehe(R, fix), e = z(D.vorNomen), s = ST[e.adj], sup = e.st === 's', stamm = sup ? s.s.slice(0, -2) : s.k, wort = stamm + e.e, q = tun ? `Baue „${s.w}“ in der richtigen Form.` : `Setze „${s.w}“ richtig ein.`, sol = `Die Reihe heißt: ${reihe(s)}. Vor dem Nomen kommt die passende Endung dazu: ${wort}.`;
    const tip = sup ? 'Hier wird aus allen etwas herausgesucht. Das drückt die letzte Stufe der Reihe aus. Vor dem Nomen bekommt das Adjektiv eine passende Endung.' : 'Bilde zuerst die Stufe, die zu „als“ passt. Hänge dann die Endung an, die vor dem Nomen steht.';
    if (tun) {
      const falsch = uniq(sup ? s.fs.map((x) => x.slice(0, -2)).concat(s.s.slice(0, -3)) : s.fk.concat(s.w)).filter((x) => x !== stamm).slice(0, 2);
      return { type: 'd5-wort-teile', k: 'vor-nomen-teile', id: z.id(), wort: true, q, muster: e.s.replace('___', '{0}{1}'), slots: [{ label: 'Stufe', opts: R.shuffle([stamm].concat(falsch)) }, { label: 'Endung', opts: R.shuffle([e.e].concat(['e', 'en', 'er', 'es'].filter((x) => x !== e.e)).slice(0, 3)) }], a: [stamm, e.e], tip: sup ? 'Zuerst die 2. Vergleichsstufe, dann die Endung vor dem Nomen.' : 'Zuerst die 1. Vergleichsstufe, dann die Endung vor dem Nomen.', sol, explain: (given, res) => (res.wrong[0] === 0 ? `„${given[0]}“ ist nicht die richtige Stufe von „${s.w}“.` : `Die Stufe stimmt. Sprich den Satz laut: Mit „-${given[1]}“ passt das Wort nicht vor das Nomen.`) };
    }
    const falsch = sup ? [s.fs[0] ? s.fs[0].slice(0, -2) + e.e : null, stamm + (e.e === 'e' ? 'en' : 'e'), 'am ' + s.s] : [s.art === 'r' || s.art === 'x' ? null : s.fk[0] + e.e, (s.w + e.e).replace('ee', 'e'), s.k, s.s];
    return { type: 'd5-wort-wahl', k: 'vor-nomen', id: z.id(), q, satz: e.s, options: R.shuffle([wort].concat(uniq(falsch.filter(Boolean)).filter((x) => x !== wort).slice(0, 3))), a: wort, tip, sol, say: vorlesen(q, e.s), explain: (given) => (given === 'am ' + s.s ? 'Die Form mit „am“ steht nie vor einem Nomen.' : given === s.k && !sup ? 'Die Stufe stimmt, aber vor dem Nomen fehlt noch eine Endung.' : sup && given.startsWith(stamm) ? 'Die Stufe stimmt, aber die Endung passt nicht vor das Nomen.' : `„${given}“ ist hier nicht die gesuchte Form von „${s.w}“.`) };
  }
  /** gesteigerte Form vor dem Nomen ganz schreiben */
  function vorNomenSchreiben(R, fix) {
    const z = ziehe(R, fix), e = z(D.vorNomen), s = ST[e.adj], sup = e.st === 's', stamm = sup ? s.s.slice(0, -2) : s.k, wort = stamm + e.e, q = `Schreibe „${s.w}“ gesteigert und in der passenden Form.`;
    return {
      type: 'cloze', k: 'vor-nomen-schreiben', id: z.id(), q, text: e.s.replace('___', '[[0]]'), gaps: [{ a: schreibform(wort), typed: true }],
      tip: 'Steht „als“ im Satz oder wird aus allen etwas herausgesucht? Bestimme die Stufe und hänge dann die Endung an, die vor dem Nomen steht.',
      sol: `Die Reihe heißt: ${reihe(s)}. Vor dem Nomen kommt die passende Endung dazu: ${wort}.`, say: vorlesen(q, e.s),
      explain(given) { const w = low(String(given[0]).trim()); return w.startsWith(stamm) || w.startsWith([].concat(schreibform(stamm)).pop()) ? 'Die Stufe stimmt. Prüfe noch die Endung vor dem Nomen.' : `Bilde zuerst alle drei Stufen von „${s.w}“. Welche passt zum Satz?`; },
    };
  }
  /** regelmäßig, aber beim Schreiben schwierig: eingeschobenes e oder ein d/t, das man nicht hört */
  const HEIKEL = (s) => s.art !== 'r' || /^(leise|spät|früh|leicht|breit|laut)$/.test(s.w);
  function reiheSchreiben(R, fix) {
    const was = R.pick(['reihe', 'reihe', 'alter', 'zwei', 'zwei', 'zwei', 'nomen', 'nomen', 'nomen']), q = 'Schreibe die fehlenden Formen.';
    if (was === 'nomen') return vorNomenSchreiben(R, fix);
    const z = ziehe(R, fix);
    if (was === 'reihe') {
      const s = z(Object.keys(ST).map((k) => ST[k]).filter((x) => tippbar(x) && HEIKEL(x))), text = `${s.w} – [[0]] – am [[1]]`;
      return { type: 'cloze', k: 'reihe-schreiben', id: z.id(), q, text, gaps: [{ a: alle(s, 'k'), typed: true }, { a: alle(s, 's'), typed: true }], tip: { r: 'Der Wortstamm bleibt in beiden Stufen gleich.', u: 'Der Selbstlaut ändert sich in beiden Stufen gleich.', x: 'Dieses Adjektiv wird unregelmäßig gesteigert. Bilde Sätze mit „als“ und mit „am“.' }[s.art], sol: `Die Reihe heißt: ${reihe(s)}.`, say: `Wie heißen die beiden Vergleichsstufen von „${s.w}“?`, explain: (given, res) => `Die ${res.wrong[0] + 1}. Vergleichsstufe stimmt noch nicht. ${res.wrong[0] ? 'Sie steht nach „am“.' : 'Sie passt zu „als“.'}` };
    }
    const luecke = (v, i) => v.satz.replace('___', `[[${i}]]`).replace(/\.$/, ` (${v.adj}).`);
    let v, vor = '';
    if (was === 'alter') {
      const [a, b] = R.sample(['Ben', 'Lea', 'Emil', 'Mia', 'Jonas', 'Jana'], 2), j = R.int(8, 11), alt = j + R.int(1, 3);
      vor = `${a} ist ${alt} Jahre alt, ${b} ist ${j} Jahre alt.\n`;
      v = [{ satz: `${a} ist ___ als ${b}.`, adj: 'alt' }, { satz: `${b} ist ___ als ${a}.`, adj: 'jung' }];
    } else {
      const eins = ausReihe(R, z, (x) => tippbar(ST[x.adj]) && ST[x.adj].art !== 'r', 'k');
      v = [eins, ausReihe(R, z, (x) => tippbar(ST[x.adj]) && HEIKEL(ST[x.adj]) && x.adj !== eins.adj, 's')];
    }
    const text = vor + v.map(luecke).join('\n');
    return { type: 'cloze', k: was + '-schreiben', id: z.id(), q: was === 'alter' ? 'Schreibe die Wörter in Klammern in der 1. Vergleichsstufe.' : 'Schreibe die Wörter in Klammern in der richtigen Stufe.', text, gaps: v.map((x, i) => ({ a: alle(ST[x.adj], was === 'alter' || !i ? 'k' : 's'), typed: true })), tip: was === 'alter' ? 'Steigere jedes Adjektiv um eine Stufe. Achte auf die Selbstlaute.' : 'Achte auf „als“ und auf „am“. Prüfe auch, ob sich der Selbstlaut ändert.', sol: v.map((x) => `${cap(reihe(ST[x.adj]))}.`).join(' '), say: vorlesen('Schreibe die Wörter in Klammern in der richtigen Stufe.', text), explain: (given, res) => `Lücke ${res.wrong[0] + 1} stimmt noch nicht: Bilde alle drei Stufen von „${v[res.wrong[0]].adj}“.` };
  }
  function genSteigern(lv, R, fix) {
    const tun = lv > 2 && R.chance(0.55), regel = (e) => ST[e.adj].art === 'r', st = R.pick(['k', 's']);
    if (lv < 3) { const z = ziehe(R, fix), a = lv === 1 ? 'k' : 's', v = ausReihe(R, z, regel, a); return steigWahl(R, z, v, a, { tip: () => STIPP[a] }); }
    if (lv === 3) {
      const z = ziehe(R, fix), tip = (s) => (s === 'k' ? 'Bei manchen kurzen Adjektiven verändert sich auch der Selbstlaut. Sprich beide Wörter laut.' : 'Zwei Dinge sind zu beachten: der Selbstlaut und die Endung nach „am“.'), u = (e) => ST[e.adj].art === 'u' && (!tun || tippbar(ST[e.adj]));
      const v = R.chance(0.85) ? ausReihe(R, z, u, st) : z(VGL((e) => u(e) && e.st === 'k')), s = v.st || st;
      return tun ? steigSchreiben(R, z, v, s, () => 'Sprich die drei Stufen laut: Bleibt der Selbstlaut gleich?') : steigWahl(R, z, v, s, { falsch: true, tip });
    }
    if (lv === 4) return alsWie(R, fix, tun);
    if (lv === 5) {
      if (tun) return ordnen(R, fix);
      if (R.chance(0.6)) return stufe(R, fix);
      const z = ziehe(R, fix), v = z(VGL((e) => /^(gut|viel)$/.test(e.adj)));
      return steigWahl(R, z, v, v.st, { falsch: true, tip: () => 'Dieses Adjektiv wechselt beim Steigern den ganzen Wortstamm.' });
    }
    if (lv === 6) {
      if (!tun && R.chance(0.6)) return endeEr(R, fix);
      const z = ziehe(R, fix), tip = (s, a) => ({ hoch: 'Dieses Adjektiv verändert Selbstlaut und Schreibweise. Denke daran, was du zu „ganz oben“ sagst.', nah: s === 'k' ? 'Der Selbstlaut ändert sich. Den Mitlaut nach dem Selbstlaut hörst du kaum, geschrieben wird er trotzdem.' : 'Der Selbstlaut ändert sich, und ein Mitlaut wird ausgetauscht.', viel: 'Dieses Adjektiv wechselt beim Steigern den ganzen Wortstamm.', gut: 'Dieses Adjektiv wechselt beim Steigern den ganzen Wortstamm.', 'groß': s === 'k' ? 'Bei manchen kurzen Adjektiven verändert sich auch der Selbstlaut.' : 'Der Selbstlaut ändert sich. Achte nach „am“ auch auf die Endung.' }[a.w]);
      const v = z(VGL((e) => (tun ? tippbar(ST[e.adj]) && ST[e.adj].art === 'x' : /^(hoch|nah|groß|viel)$/.test(e.adj))));
      return tun ? steigSchreiben(R, z, v, v.st, tip) : steigWahl(R, z, v, v.st, { falsch: true, tip });
    }
    return lv === 7 ? vorNomen(R, fix, tun) : reiheSchreiben(R, fix);
  }

  /* ======================= Fertigkeit 6: Wortbau ======================= */
  const DER = { m: 'der', f: 'die', n: 'das' };
  function familie(R, fix, st, kartenArt) {
    const z = ziehe(R, fix), e = z(D.familien.filter((x) => x.st === st));
    const q = kartenArt ? `Welche Wörter gehören zur Wortfamilie „${e.w}“?` : `Welches Nomen gehört zur Wortfamilie „${e.w}“?`, fremd = (w) => `„${w}“ sieht nur ähnlich aus. Mit „${e.w}“ hat es nichts zu tun.`;
    if (!kartenArt) {
      return { type: 'choice', k: 'familie-nomen', id: z.id(), q, options: R.shuffle([e.m[0]].concat(R.sample(e.f, 3))), a: e.m[0], tip: 'Der Selbstlaut darf sich ändern, die Mitlaute bleiben meist. Prüfe auch die Bedeutung.', sol: `„${e.m[0]}“ gehört zu „${e.w}“, der Selbstlaut im Wortstamm hat sich geändert. Auch „${e.m[1]}“ gehört dazu.`, explain: fremd };
    }
    const n = R.int(3, 4), m = R.sample(e.m, n), l = R.shuffle(m.concat(R.sample(e.f, 3))), a = l.map((w, i) => (m.includes(w) ? String(i) : null)).filter(Boolean);
    return {
      type: 'd5-wort-tippen', art: 'karten', k: 'familie-karten-' + st, id: z.id(), q, tokens: l.map((w) => ({ w })), a,
      tip: st === 1 ? 'Suche den Wortstamm. Hat das Wort auch von der Bedeutung her etwas damit zu tun?' : `Der Selbstlaut darf sich ändern. Hat das Wort von der Bedeutung her mit „${e.w}“ zu tun?`,
      sol: `Zur Wortfamilie „${e.w}“ gehören: ${und(m)}.`, explain: (given, res) => (res.wrong.length ? fremd(l[Number(res.wrong[0])]) : 'Alles Angetippte stimmt, aber es fehlt noch mindestens ein Wort.'),
    };
  }
  const NOMENWORT = D.zusammen.filter((x) => /[mfn]/.test(x.g)), ADJWORT = D.zusammen.filter((x) => x.g === 'A'), VERBWORT = D.zusammen.filter((x) => x.g === 'V');
  function artikelZusammen(R, fix) {
    const z = ziehe(R, fix), e = z(NOMENWORT);
    return { type: 'choice', k: 'zusammen-artikel', id: z.id(), q: `Welcher Artikel gehört zu „${e.w}“?`, options: ['der', 'die', 'das'], shuffle: false, a: DER[e.g], tip: 'Zerlege das Wort. Der letzte Teil bestimmt den Artikel.', sol: `Der letzte Teil ist „${e.b}“: ${DER[e.g]} ${e.b}, also ${DER[e.g]} ${e.w}.`, explain: (given) => (e.g1 === { der: 'm', die: 'f', das: 'n' }[given] ? `„${given}“ gehört zum ersten Teil „${e.a}“. Achte auf den anderen Teil.` : `„${given}“ passt nicht zum letzten Teil des Wortes.`) };
  }
  function vorsilbe(R, fix) {
    const z = ziehe(R, fix), e = z(D.vorsilben), teil = /___(\S*?)[.,?]?(\s|$)/.exec(e.s)[1], q = 'Welche Vorsilbe passt?';
    return { type: 'd5-wort-wahl', k: 'vorsilbe', id: z.id(), q, satz: e.s, options: R.shuffle([e.a].concat(e.f)), a: e.a, tip: { ver: 'Sprich das ganze Wort mit jeder Vorsilbe. Welches kennst du, und welches passt zum Rest des Satzes?', zer: 'Denke dir das Ende der Geschichte: Ist etwas noch ganz oder in Stücken? Welche Vorsilbe drückt das aus?', ent: 'Etwas ist danach weg oder nicht mehr verborgen. Welche Vorsilbe drückt das aus?' }[e.a] || 'Sprich das ganze Wort mit jeder Vorsilbe. Welches passt zum Rest des Satzes?', sol: `Richtig ist „${e.a}${teil}“: ${e.s.replace('___', e.a)}`, say: vorlesen(q, e.s), explain: (given) => `Lies den ganzen Satz mit „${given}${teil}“. Das ergibt hier keinen Sinn.` };
  }
  function nachsilbe(R, fix, tun) {
    const z = ziehe(R, fix);
    if (tun) {
      const e = z(D.nomenBau), q = 'Baue ein Nomen, das in den Satz passt.', muster = e.s.replace('{}', '{0}{1}');
      return { type: 'd5-wort-teile', k: 'nomen-bauen', id: z.id(), wort: true, q, muster, slots: [{ label: 'Wortstamm', opts: R.shuffle([e.a].concat(e.st)) }, { label: 'Nachsilbe', opts: R.shuffle([e.e].concat(e.en)) }], a: [e.a, e.e], tip: e.tipp, sol: `${e.a} + ${e.e} = ${e.a}${e.e}. ${e.s.replace('{}', e.a + e.e)}`, say: vorlesen(q, muster.replace('{0}{1}', '___')), explain: (given, res) => (res.wrong[0] === 0 ? `Der Wortstamm „${given[0]}“ passt nicht zum Sinn des Satzes.` : `Der Wortstamm stimmt. Aber „${given.join('')}“ gibt es nicht.`) };
    }
    if (R.chance(0.55)) {
      const e = z(D.nachNomen);
      return { type: 'choice', k: 'nachsilbe-nomen', id: z.id(), q: `Mache aus „${e.w}“ ein ${e.w === cap(e.w) ? 'neues ' : ''}Nomen.`, options: R.shuffle([e.a].concat(e.f)), a: e.a, tip: 'Sprich jede Möglichkeit laut in einem Satz. Welche hast du schon einmal gehört oder gelesen?', sol: `Aus „${e.w}“ wird „${e.a}“. Mit dieser Nachsilbe entsteht ein Nomen, darum wird es großgeschrieben.`, explain: (given) => `„${given}“ gibt es nicht. Probiere eine andere Nachsilbe.` };
    }
    const e = z(D.nachArt), sagt = { A: 'Es sagt, wie etwas ist, und lässt sich zwischen Artikel und Nomen schieben', N: 'Es kann einen Artikel haben' }[e.c];
    return { type: 'choice', k: 'nachsilbe-art', id: z.id(), q: `Aus „${e.w}“ wird mit -${e.e} ein neues Wort: ${gross(e.neu)}. Welche Wortart hat es?`, options: ['Nomen', 'Verb', 'Adjektiv'], shuffle: false, a: WA[e.c].name, tip: `Setze das neue Wort ein: ${e.probe}. Was für ein Wort steht an dieser Stelle?`, sol: `${sagt}: ${e.probe.replace('…', e.neu + (e.c === 'A' ? { ein: /(Kind|Reh)$/.test(e.probe) ? 'es' : 'er', eine: 'e' }[e.probe.split(' ')[0]] : ''))}. Also ist es ${WA[e.c].ein}.`, explain: (given) => (given === 'Verb' ? 'Ein Verb verändert sich mit der Person: ich …, du … Das geht mit diesem Wort nicht.' : given === 'Nomen' ? 'Ein Nomen kann einen eigenen Artikel haben. Dieses Wort beschreibt nur ein anderes.' : 'Ein Adjektiv lässt sich steigern und sagt, wie etwas ist. Das passt hier nicht.') };
  }
  function bedeutung(R, fix, tun) {
    const z = ziehe(R, fix);
    if (tun) {
      const l = D.un.map((w) => ({ id: w, w })), a = z(l), los = R.chance(0.7) ? z(D.los.filter((x) => x.tippen)) : null, b = los || z(l.filter((x) => x !== a)), q = 'Bilde das Gegenteil mit einer Vorsilbe.';
      if (los) {
        const l2 = R.shuffle([{ q: `nicht ${a.w}`, a: 'un' + a.w, h: 'Das Adjektiv bleibt ganz, nur vorn kommt etwas dazu.' }, { q: los.w, a: los.a, h: 'Nimm das Nomen und hänge hinten etwas an. Sprich das neue Wort laut.' }]), q2 = 'Schreibe je ein Wort. Einmal brauchst du eine Vorsilbe, einmal eine Nachsilbe.';
        return { type: 'cloze', k: 'gegenteil-los', id: z.id(), q: q2, text: l2.map((x, i) => `${x.q} – [[${i}]]`).join('\n'), gaps: l2.map((x) => ({ a: schreibform(x.a), typed: true })), tip: 'Für „nicht“ gibt es eine Vorsilbe, für „ohne“ eine Nachsilbe.', sol: `Die Vorsilbe „un-“ bedeutet hier „nicht“, die Nachsilbe „-los“ bedeutet „ohne“: ${l2[0].a}, ${l2[1].a}.`, say: `${q2} ${l2[0].q}, ${l2[1].q}.`, explain: (given, res) => `Lücke ${res.wrong[0] + 1} stimmt noch nicht. ${l2[res.wrong[0]].h}` };
      }
      return { type: 'cloze', k: 'gegenteil', id: z.id(), q, text: `${a.w} – [[0]]\n${b.w} – [[1]]`, gaps: [a, b].map((x) => ({ a: schreibform('un' + x.w), typed: true })), tip: 'Dieselbe Vorsilbe passt zu beiden Wörtern.', sol: `Die Vorsilbe „un-“ bedeutet hier „nicht“: un${a.w}, un${b.w}.`, say: `${q} ${a.w}, ${b.w}.`, explain: (given, res) => `Lücke ${res.wrong[0] + 1} stimmt noch nicht. Das Wort bleibt ganz, nur vorn kommt etwas dazu.` };
    }
    if (R.chance(0.5)) {
      const e = z(D.bedeutung), q = 'Welches Wort passt?';
      return { type: 'd5-wort-wahl', k: 'bedeutung', id: z.id(), q, satz: e.s, options: R.shuffle([e.a].concat(e.f)), a: e.a, tip: `${e.h} Welche Vorsilbe passt dazu?`, sol: `Richtig ist „${e.a}“: ${e.s.replace('___', e.a)}`, say: vorlesen(q, e.s), explain: (given) => `„${given}“ passt nicht zum Sinn. Achte auf den ganzen Text.` };
    }
    const e = z(D.los);
    return { type: 'choice', k: 'ohne', id: z.id(), q: `Welches Wort bedeutet „${e.w}“?`, options: R.shuffle([e.a].concat(e.f)), a: e.a, tip: 'Eine Nachsilbe bedeutet „ohne“.', sol: `Die Nachsilbe „-los“ bedeutet „ohne“: ${e.a}.`, explain: (given) => `„${given}“ bedeutet nicht „${e.w}“.` };
  }
  const passtGross = (e) => !/ß/.test(e.w), ART = (e) => (/[AV]/.test(e.g) ? e.g : 'N');
  function zusammen(R, fix, tun) {
    const z = ziehe(R, fix), tip = 'Welcher Teil bestimmt die Wortart: der erste oder der letzte?', letzte = (e) => `Der letzte Teil „${e.b}“ ist ${WA[ART(e)].ein}, also auch „${e.w}“.`;
    if (tun) {
      const nur = (x) => x.filter(passtGross), l = [], a = {};
      l[0] = z(nur(ADJWORT)); l[1] = z(nur(ADJWORT).filter((x) => x !== l[0])); l[4] = z(VERBWORT);
      // ein Nomen beginnt mit einem Verb oder Adjektiv: Der Anfang des Wortes führt dort in die Irre
      l[2] = z(nur(NOMENWORT).filter((x) => /[mfn]/.test(x.g1))); l[3] = z(nur(NOMENWORT).filter((x) => /[av]/.test(x.g1)));
      l.forEach((e) => { a[gross(e.w)] = WA[ART(e)].name; });
      return { type: 'd5-wort-koerbe', k: 'zusammen-korb', id: z.id(), q: 'Welche Wortart hat das zusammengesetzte Wort? Verben stehen in der Grundform.', worte: R.shuffle(l).map((e) => ({ v: gross(e.w), text: gross(e.w) })), koerbe: ['Nomen', 'Verb', 'Adjektiv'], a, tip, sol: `Der letzte Teil bestimmt die Wortart: ${l.map((e) => `${e.w} (${e.b})`).join(', ')}.`, explain: (given, res) => { const e = l.find((x) => gross(x.w) === res.wrong[0]); return `Zerlege „${gross(e.w)}“ in seine beiden Teile und achte auf den hinteren.`; } };
    }
    if (R.chance(0.6)) {
      const e = z(R.pick([ADJWORT, NOMENWORT, VERBWORT])), G = passtGross(e) ? gross : (x) => x;
      return { type: 'choice', k: 'zusammen-art', id: z.id(), q: `Welche Wortart hat das neue Wort? Verben stehen in der Grundform.\n${G(e.a)} + ${G(e.b)} = ${G(e.w)}`, options: ['Nomen', 'Verb', 'Adjektiv'], shuffle: false, a: WA[ART(e)].name, tip, sol: letzte(e), explain: (given) => (given === 'Verb' ? 'Kann man das neue Wort tun? Setze „wir“ davor und prüfe.' : 'Du hast wohl auf den falschen Teil geachtet. Zerlege das Wort noch einmal.') };
    }
    const e = z(D.wasIst);
    return { type: 'choice', k: 'was-ist', id: z.id(), q: `Was ist ${e.w}?`, options: R.shuffle([e.a].concat(e.f)), a: e.a, tip: 'Lies von hinten: Der letzte Teil sagt, was es ist.', sol: `Der letzte Teil sagt, was es ist, der erste beschreibt es genauer: ${e.a}.`, explain: () => 'Der hintere Teil nennt die Sache selbst. Prüfe, ob das bei deiner Antwort stimmt.' };
  }
  function dreiteilig(R, fix) {
    const z = ziehe(R, fix), e = z(D.dreiteilig), wort = e.t.join(''), q = 'Baue das passende Wort.', opts = [[e.t[0]].concat(e.v), [e.t[1]].concat(e.st), [e.t[2]].concat(e.n)];
    return { type: 'd5-wort-teile', k: 'dreiteilig', id: z.id(), wort: true, q, muster: e.s.replace('{}', '{0}{1}{2}'), slots: ['Vorsilbe', 'Wortstamm', 'Nachsilbe'].map((label, i) => ({ label, opts: R.shuffle(opts[i]) })), a: e.t, tip: `${e.tipp} Beginne mit dem Wortstamm.`, sol: `${e.t.join(' + ')} = ${wort}. ${e.s.replace('{}', wort)}`, say: vorlesen(q, e.s.replace('{}', '___')), explain: (given, res) => { const i = res.wrong.includes(1) ? 1 : res.wrong[0]; return `${['Die Vorsilbe', 'Der Wortstamm', 'Die Nachsilbe'][i]} „${given[i]}“ passt hier nicht. ${i === 1 ? 'Lies den Satz noch einmal genau.' : 'Der Wortstamm stimmt schon.'}`; } };
  }
  function bautext(R, fix) {
    const z = ziehe(R, fix), e = z(D.bautexte), weg = R.int(0, 3), s = R.shuffle(e.s.filter((_, i) => i !== weg)), text = s.map((x, i) => x.t.replace('§', `[[${i}]]`)).join('\n'), q = 'Setze die Wörter ein. Eines bleibt übrig.';
    return { type: 'cloze', k: 'familie-text', id: z.id(), q, text, bank: R.shuffle(e.s.map((x) => x.w)), gaps: s.map((x) => ({ a: x.w })), tip: 'Welche Wortart braucht jede Lücke? Achte dann auf die Bedeutung.', sol: `Alle Wörter gehören zu einer Wortfamilie. Der Reihe nach passen: ${s.map((x) => x.w).join(', ')}.`, say: vorlesen(q, text), explain: (given, res) => `Satz ${res.wrong[0] + 1} stimmt noch nicht. Lies ihn mit „${given[res.wrong[0]]}“ laut und achte auf den Hinweis im Satz.` };
  }
  const FAMSATZ = [].concat(...D.bautexte.map((e) => e.s.filter((x) => x.auch).map((x) => ({ id: e.id + x.w, e, x }))));
  /** ohne Wortspeicher: zwei Wörter der Familie selbst bilden */
  function familieSchreiben(R, fix) {
    const z = ziehe(R, fix), a = z(FAMSATZ), b = z(FAMSATZ.filter((y) => y.e === a.e && y !== a)), s = [a.x, b.x], text = s.map((x, i) => x.t.replace('§', `[[${i}]]`)).join('\n'), q = `Schreibe Wörter aus der Wortfamilie „${a.e.id}“. „${a.e.id}“ selbst kommt nicht vor.`;
    return {
      type: 'cloze', k: 'familie-schreiben', id: z.id(), q, text, gaps: s.map((x) => ({ a: uniq([].concat(schreibform(x.w), ...x.auch.map(schreibform))), typed: true })),
      tip: 'Welche Wortart braucht die Lücke? Verändere den Wortstamm mit einer Vorsilbe oder einer Nachsilbe.', sol: `Der Reihe nach passen: ${s.map((x) => x.w).join(', ')}.`, say: vorlesen(q, text),
      explain: (given, res) => `Satz ${res.wrong[0] + 1} stimmt noch nicht. Welche Wortart passt dort, und was soll das Wort bedeuten?`,
    };
  }
  function genBau(lv, R, fix) {
    const tun = R.chance(0.55);
    if (lv === 1) return R.chance(0.5) ? familie(R, fix, 1, true) : artikelZusammen(R, fix);
    if (lv === 2) return vorsilbe(R, fix);
    if (lv === 3) return nachsilbe(R, fix, tun);
    if (lv === 4) return bedeutung(R, fix, tun);
    if (lv === 5) return familie(R, fix, 5, tun);
    if (lv === 6) return zusammen(R, fix, tun);
    return lv === 7 ? dreiteilig(R, fix) : tun ? familieSchreiben(R, fix) : bautext(R, fix);
  }

  /* ======================= Fertigkeiten ======================= */
  // Karten: Die erste Zeile eines Beispiels ist seine Überschrift; jede Karte hat eine eigene Klasse (css/k4-wort.css)
  const skill = (id, title, icon, gen, card, levels) => ({ id, title, icon, gen, card: Object.assign({ cls: 'k4w-karte-' + id.slice(8) }, card), levels, minVariety: 15 });
  W.skills = [
    skill('k4-wort-arten', 'Wortarten bestimmen', '🗃️', genArten, {
      title: 'Wortarten bestimmen', text: ['Jedes Wort gehört zu einer Wortart. Du findest sie mit einer Probe, nicht am Aussehen. Was in keine der sechs passt, heißt hier „sonstiges Wort“.'],
      example: ['Nomen:\nder Hund, die Freude', 'Verb:\nich laufe, wir laufen', 'Adjektiv:\nWie ist er? schnell', 'Artikel:\nder, die, das, ein, eine', 'Pronomen:\nich, er, sie, ihm', 'Bindewort:\nund, aber, weil'],
    }, ['Nomen, Verben und Adjektive sortieren', 'eine Wortart im Satz finden', 'Artikel und Pronomen dazu; Wörter in Großbuchstaben sortieren', 'alle Pronomen oder alle Adjektive in einem längeren Satz finden', 'Bindewörter erkennen, auch weil, dass und obwohl', 'sonstige Wörter (heute, auf, dort) erkennen', 'fast alle Wörter eines Satzes bestimmen, auch in Großbuchstaben', 'Ausblick: gleiches Wort, andere Wortart (der ARM, er ist ARM)']),
    skill('k4-wort-pron', 'Pronomen einsetzen', '👤', genPron, {
      title: 'Pronomen einsetzen', text: ['Ein Pronomen steht für ein Nomen. Es richtet sich nach dem Geschlecht, nach Einzahl oder Mehrzahl und nach dem Fall.'],
      example: ['1. Fall:\nDer Hund bellt.\nEr bellt.', '3. Fall:\nIch folge dem Hund.\nIch folge ihm.', '4. Fall:\nIch rufe den Hund.\nIch rufe ihn.'],
    }, ['er, sie oder es für ein Nomen am Satzanfang', 'wir, ihr oder sie für mehrere Personen', 'Pronomen im 4. Fall (ihn, sie, es)', 'Pronomen im 3. Fall (ihm, ihr)', 'Mehrzahl (sie, ihnen); wofür steht ein Pronomen?', 'mir oder mich, dir oder dich', 'Ausblick: zwei Wortgruppen auf einmal ersetzen', 'Ausblick: Pronomen in einem kleinen Text']),
    skill('k4-wort-faelle', 'Die vier Fälle erkennen', '🗝️', genFaelle, {
      title: 'Die vier Fälle', text: ['Der Fall zeigt, welche Aufgabe das Nomen im Satz hat. Du findest ihn mit einer Frage.'],
      example: ['1. Fall\n(Nominativ):\nWer oder was?\nDer Hund bellt.', '2. Fall\n(Genitiv):\nWessen?\nDas Fell des Hundes ist nass.', '3. Fall\n(Dativ):\nWem?\nIch folge dem Hund.', '4. Fall\n(Akkusativ):\nWen oder was?\nIch rufe den Hund.'],
    }, ['1. oder 4. Fall: Wer oder was? Wen oder was?', 'der 3. Fall kommt dazu: Wem?', 'alle vier Fälle bei der, des, dem, den', 'alle vier Fälle bei die und das, wo Formen gleich aussehen', 'alle vier Fälle in der Mehrzahl', 'drei oder vier Fälle in einem Satz', 'Ausblick: Fälle nach Wörtern wie mit, bei, für, ohne', 'Ausblick: gleiche Form, verschiedene Fälle']),
    skill('k4-wort-form', 'Im richtigen Fall einsetzen', '🧷', genForm, {
      title: 'Im richtigen Fall einsetzen', text: ['Artikel, Adjektiv und Nomen verändern sich mit dem Fall. Bist du unsicher, setze „der Hund“ in den Satz ein und übertrage die Form.'],
      example: ['3. Fall:\nWir helfen dem Hund.\nWir helfen dem alten Nachbarn.', '4. Fall:\nWir sehen den Hund.\nWir sehen den alten Turm.'],
    }, ['der oder den', 'dem oder den', 'einen oder einem', 'der, die, das, den, dem für alle Nomen', 'Artikel und Adjektiv zusammen', 'der 2. Fall mit verändertem Nomen (des Hundes)', 'Ausblick: Mehrzahl, auch nach Wörtern wie mit und bei', 'Ausblick: ein Nomen durch alle vier Fälle']),
    skill('k4-wort-steigern', 'Adjektive vergleichen', '📶', genSteigern, {
      title: 'Adjektive vergleichen', text: ['Mit Adjektiven kannst du vergleichen. Sind beide gleich, sagst du „so alt wie“. Sind sie verschieden, sagst du „älter als“.'],
      example: ['Grundform:\nschnell, kalt', '1. Vergleichsstufe:\nschneller, kälter', '2. Vergleichsstufe:\nam schnellsten, am kältesten'],
    }, ['1. Vergleichsstufe (schneller als)', '2. Vergleichsstufe (am schnellsten)', 'Steigern mit Umlaut (lang, länger, am längsten)', 'als oder wie', 'die Stufe bestimmen; gut und viel steigern', 'hoch, nah, groß; Grundformen, die auf -er enden', 'Ausblick: gesteigerte Adjektive vor einem Nomen', 'Ausblick: alle Stufen selbst schreiben, auch vor einem Nomen']),
    skill('k4-wort-bau', 'Wortbausteine und Wortfamilien', '🌳', genBau, {
      title: 'Wortbausteine und Wortfamilien', text: ['Viele Wörter bestehen aus Bausteinen: Vorsilbe, Wortstamm und Nachsilbe. Ein neuer Baustein kann die Bedeutung und die Wortart ändern.'],
      example: ['Bausteine:\nun + freund + lich\n= unfreundlich', 'Andere Wortart:\nklug, die Klugheit', 'Wortfamilie:\nsingen, der Sänger, der Gesang'],
    }, ['Wortfamilien erkennen; Artikel zusammengesetzter Nomen', 'Vorsilben nach der Bedeutung wählen', 'Nachsilben ändern die Wortart (klug, Klugheit)', 'Bausteine ändern die Bedeutung (verlernen, wolkenlos, unglücklich)', 'Wortfamilien mit anderem Selbstlaut (singen, Gesang)', 'Zusammensetzungen: Wortart und Bedeutung', 'Ausblick: Wörter aus drei Bausteinen bauen', 'Ausblick: Wörter einer Familie einsetzen und selbst bilden']),
  ];
})();
