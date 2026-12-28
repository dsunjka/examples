/* ==========================================================================
   Station „Wortarten-Sortierer“ (D5.1, Klasse 5): Erzeuger, Prüflogik und Erklärungen (ohne Oberfläche; die steht in d5-wort.js).
   Daten: d5-wort-daten.js, d5-wort-daten2.js; Verbformen: js/games/klasse4/verben-daten.js (LT.k4.vd). Alle vorher einbinden, dazu _rahmen.js.
   LT.gym.d5wort = { daten, types, skills, np, verbform, … }. Prüfung: tests/lib/d5-wort-props.js (node tests/lint-d5-wort.js).

   Eigene Aufgabentypen (given = Antwort des Kindes):
     d5-wort-tippen  tokens: [{ w, vor, p, neu }] Wörter oder Wortbausteine zum Antippen, a: ['0','3'] (Indizes), art: 'satz' | 'karten' | 'baum' | 'teile',
                     stamm (nur art 'baum': Aufschrift am Baumstamm). neu: beginnt ein neues Wort (nur 'teile'). given: Liste der Indizes
     d5-wort-koerbe  worte: [{ v, text }], koerbe: ['Nomen', …], a: { v: Korb }, satz: Satz darüber (optional, [markiert]). given: { v: Korb }
     d5-wort-teile   slots: [{ label, opts: ['…'] }], muster: 'Die Augen {0} {1} leuchten.' (Platzhalter), a: ['…'], ok: [weitere gültige
                     ausgefüllte Muster]. '–' = keine Endung. given: Liste der gewählten Teile
     d5-wort-wahl    wie choice, darüber ein Satz: satz: 'Wir helfen [dem Kind].' ([ ] = markiert, ___ = Lücke)
   Ein Eintrag aus den Daten bekommt eine kurze Kennung (id), damit eine Fehlaufgabe am Folgetag denselben Eintrag zeigt.
   ========================================================================== */
(function () {
  'use strict';
  const LT = window.LT;
  const G = LT.gym;
  const W = G.d5wort;
  const D = W.daten;
  const VD = LT.k4.vd;

  /* ======================= Hilfen ======================= */
  const cap = (s) => (s ? s[0].toLocaleUpperCase('de') + s.slice(1) : s);
  const low = (s) => (s ? s[0].toLocaleLowerCase('de') + s.slice(1) : s);
  const uniq = (list) => Array.from(new Set(list));
  const same = (a, b) => a.length === b.length && a.every((x) => b.includes(x));
  /** kurze Kennung eines Eintrags (FNV-1a) */
  const kenn = (text) => { let h = 2166136261; for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h.toString(36); };
  W.kenn = kenn;
  /** einen / n Einträge wählen; beim Wiederholen (fix.id) genau dieselben, mit gleich vielen Zufallszahlen */
  const eins = (R, list, fix) => { const e = R.pick(list); return (fix && fix.id && list.find((x) => kenn(x.id) === fix.id)) || e; };
  const einige = (R, list, n, fix) => {
    const s = R.sample(list, n);
    if (!fix || !fix.id) return s;
    const f = fix.id.split('.').map((k) => list.find((x) => kenn(x.id) === k));
    return f.length === n && f.every(Boolean) ? f : s;
  };
  const idOf = (list) => [].concat(list).map((x) => kenn(x.id)).join('.');

  /* ======================= Wortarten ======================= */
  const WA = {
    N: { name: 'Nomen', jede: 'jedes Nomen', ein: 'ein Nomen', regel: 'Es wird großgeschrieben und kann einen Artikel haben.', probe: 'Artikelprobe: Kannst du „der“, „die“ oder „das“ davorsetzen? Namen gehören auch dazu.' },
    V: { name: 'Verb', jede: 'jedes Verb', ein: 'ein Verb', regel: 'Es sagt, was jemand tut oder was geschieht, und lässt sich konjugieren (ich …, du …).', probe: 'Setze „ich“ und „du“ davor: Ändert sich die Endung? Auch Hilfsverben, Modalverben, Infinitive und Partizipien im Prädikat gehören dazu.' },
    A: { name: 'Adjektiv', jede: 'jedes Adjektiv', ein: 'ein Adjektiv', regel: 'Es beschreibt, wie jemand oder etwas ist, und kann zwischen Artikel und Nomen stehen.', probe: 'Frage „Wie ist es?“ und setze das Wort zwischen Artikel und Nomen.' },
    R: { name: 'Artikel', jede: 'jeden Artikel', ein: 'ein Artikel', regel: 'Er begleitet ein Nomen und zeigt Genus, Numerus und Kasus.', probe: 'Suche bestimmte Artikel (der, die, das, dem …) und unbestimmte Artikel (ein, eine, einen …).' },
    P: { name: 'Pronomen', jede: 'jedes Pronomen', ein: 'ein Pronomen', regel: 'Es vertritt oder begleitet ein Nomen.', probe: 'Suche Wörter, die für ein Nomen stehen (ich, ihm, niemand) oder zeigen, zu wem oder zu was etwas gehört (mein, dieser).' },
    F: { name: 'Präposition', jede: 'jede Präposition', ein: 'eine Präposition', regel: 'Sie steht vor einem Nomen oder Pronomen und bestimmt dessen Kasus.', probe: 'Suche kleine Wörter vor einer Nomengruppe, zum Beispiel für Ort, Zeit oder Grund. Sie bestimmen den Kasus.' },
    D: { name: 'Adverb', jede: 'jedes Adverb', ein: 'ein Adverb', regel: 'Es sagt, wo, wann, wie oder warum etwas geschieht, und verändert seine Form nicht.', probe: 'Frage „Wo?“, „Wann?“, „Wie oft?“ oder „Warum?“ und suche ein einzelnes Wort, das sich nicht beugen lässt.' },
    Z: { name: 'Numerale', jede: 'jedes Numerale', ein: 'ein Numerale', regel: 'Es nennt eine Zahl.', probe: 'Frage „Wie viele?“ und suche ein Zahlwort.' },
    K: { name: 'Konjunktion', jede: 'jede Konjunktion', ein: 'eine Konjunktion', regel: 'Sie verbindet Wörter oder gleichrangige Sätze; das Verb bleibt danach an der zweiten Stelle.', probe: 'Suche ein Verbindungswort, nach dem kein Nebensatz kommt: Das gebeugte Verb steht nicht am Ende.' },
    S: { name: 'Subjunktion', jede: 'jede Subjunktion', ein: 'eine Subjunktion', regel: 'Sie leitet einen Nebensatz ein; das gebeugte Verb steht dort am Ende.', probe: 'Suche das Wort am Anfang eines Nebensatzes. Im Nebensatz steht das gebeugte Verb am Ende.' },
  };
  W.WA = WA;
  const PRON = [
    [/^(mein|dein|sein|unser|euer|eur|ihre)/, 'Possessivpronomen'], [/^(dies|jen)/, 'Demonstrativpronomen'], [/^(jemand|niemand|man|nichts|jede)/, 'Indefinitpronomen'], [/^(wer|wem|wen)$/, 'Fragepronomen'], [/^sich$/, 'Reflexivpronomen'],
  ];
  /** Reflexiv, wenn das Subjekt desselben Teilsatzes dieselbe Person ist: Wir treffen uns, ich wasche mich */
  const RUECK = { mich: 'ich', mir: 'ich', dich: 'du', dir: 'du', uns: 'wir', euch: 'ihr' };
  /** tok, i: Satz und Stelle des Wortes; nur so lässt sich „ihr Bruder“ (Possessivpronomen) von „ihr könnt“, „es ihr“ unterscheiden */
  const pronArt = (w, tok, i) => {
    const p = PRON.find((x) => x[0].test(low(w)));
    if (p) return p[1];
    if (low(w) === 'ihr' && tok && !tok[i].p && tok[i + 1] && /[NA]/.test(tok[i + 1].c)) return 'Possessivpronomen';
    if (RUECK[low(w)] && tok) { let j = i - 1; while (j >= 0 && !tok[j].p) { if (low(tok[j].w) === RUECK[low(w)]) return 'Reflexivpronomen'; j--; } }
    return 'Personalpronomen';
  };
  W.pronArt = pronArt;
  /** „es“ ohne Bedeutung: es regnet, es schneit, es gibt */
  const LEER_ES = /^(regnet|geregnet|schneit|geschneit|donnert|blitzt|gibt|gab)$/;
  const PLUSART = /^(im|am|zum|zur|beim|vom|ins|ans)$/i;
  /** Merksatz unter der Lösung */
  const MERK = { N: 'Nomen schreibt man groß, und man kann einen Artikel davorsetzen.', V: 'Verben lassen sich konjugieren. Alle Teile des Prädikats sind Verbformen.', A: 'Adjektive beschreiben, wie jemand oder etwas ist.', R: 'Artikel begleiten ein Nomen und zeigen Genus, Numerus und Kasus.', P: 'Pronomen vertreten oder begleiten ein Nomen.', F: 'Präpositionen stehen vor einem Nomen oder Pronomen und bestimmen dessen Kasus.', D: 'Adverbien sagen, wo, wann, wie oder warum etwas geschieht. Man kann sie nicht beugen.', Z: 'Numeralien nennen eine Zahl.', K: 'Konjunktionen verbinden Wörter oder gleichrangige Sätze.', S: 'Subjunktionen leiten einen Nebensatz ein. Dort steht das gebeugte Verb am Ende.' };
  /** „w“ ist …: Begründung für eine Wortart. tok, i: Satz und Stelle, falls das Wort in einem Satz steht */
  function warum(w, c, tok, i) {
    if (c === '?') return `„${w}“ gehört hier nicht dazu.`;
    if (c === 'P') { const a = pronArt(w, tok, i); if (low(w) === 'es' && tok && tok.some((x) => LEER_ES.test(x.w))) return `„${w}“ ist ein Pronomen (Personalpronomen). Hier füllt es nur den Platz des Subjekts.`; return a === 'Personalpronomen' ? `„${w}“ ist ein Pronomen (Personalpronomen): Es steht für eine Person oder Sache.` : `„${w}“ ist ein Pronomen (${a}).`; }
    if (c === 'F' && PLUSART.test(w)) return `„${w}“ ist eine Präposition, die mit dem Artikel verschmolzen ist.`;
    return `„${w}“ ist ${WA[c].ein}. ${WA[c].regel}`;
  }

  /* ======================= Aufgabentypen: Prüflogik ======================= */
  const T = (W.types = {});
  const strs = (x) => [].concat(x == null ? [] : x).map(String);
  T['d5-wort-tippen'] = {
    lint(t) {
      const bad = [], n = (t.tokens || []).length, a = strs(t.a);
      if (n < 3 || n > 18) bad.push('tokens: 3 bis 18');
      if ((t.tokens || []).some((x) => !x || !x.w || /\s/.test(x.w))) bad.push('tokens: jedes ein Wort');
      if (!a.length || a.length >= n || uniq(a).length !== a.length || a.some((i) => !(Number(i) >= 0 && Number(i) < n))) bad.push('a: Indizes');
      if (!['satz', 'karten', 'baum', 'teile'].includes(t.art)) bad.push('art');
      if (t.art === 'baum' && !t.stamm) bad.push('stamm fehlt');
      return bad;
    },
    check(t, given) {
      const a = strs(t.a), g = strs(given), egal = strs(t.egal);
      const wrong = g.filter((i) => !a.includes(i) && !egal.includes(i));
      const missing = a.filter((i) => !g.includes(i)).length;
      const ok = !wrong.length && !missing;
      return { ok, code: ok ? 'ok' : 'wert', wrong, missing, why: null };
    },
    solution: (t) => strs(t.a),
    wrong(t) { const a = strs(t.a); return [String(t.tokens.findIndex((_, i) => !a.includes(String(i)) && !strs(t.egal).includes(String(i))))]; },
    solutionText: (t) => strs(t.a).map((i) => (t.zeig ? t.zeig[Number(i)] : t.tokens[Number(i)].w)).join(', '),
    say: (t, res) => (res.wrong.length ? 'Rot markiert ist, was nicht passt.' + (res.missing ? ' Und es fehlt noch etwas.' : '') : 'Es fehlt noch mindestens ein Wort.'),
    tries: () => 2,
  };
  T['d5-wort-koerbe'] = {
    lint(t) {
      const bad = [], w = t.worte || [], k = t.koerbe || [];
      if (w.length < 3 || w.length > 8) bad.push('worte: 3 bis 8');
      if (k.length < 2 || k.length > 5 || uniq(k).length !== k.length) bad.push('koerbe: 2 bis 5');
      if (uniq(w.map((x) => x.v)).length !== w.length || uniq(w.map((x) => x.text)).length !== w.length) bad.push('worte: doppelt');
      if (!t.a || Object.keys(t.a).length !== w.length || w.some((x) => !k.includes(t.a[x.v]))) bad.push('a: je Wort ein Korb');
      if (uniq(Object.values(t.a || {})).length < 2) bad.push('alle Wörter im selben Korb');
      return bad;
    },
    check(t, given) {
      const g = given || {}, wrong = t.worte.filter((x) => g[x.v] !== t.a[x.v]).map((x) => x.v);
      return { ok: !wrong.length, code: wrong.length ? 'wert' : 'ok', wrong, why: null };
    },
    solution: (t) => Object.assign({}, t.a),
    wrong(t) { const g = Object.assign({}, t.a), v = t.worte[0].v; g[v] = t.koerbe.find((k) => k !== t.a[v]); return g; },
    solutionText: (t) => t.koerbe.map((k) => [k, t.worte.filter((x) => t.a[x.v] === k).map((x) => x.text)]).filter((x) => x[1].length).map((x) => `${x[0]}: ${x[1].join(', ')}`).join('\n'),
    say: (t, res) => (res.wrong.length === 1 ? 'Ein Wort liegt noch im falschen Korb.' : `${res.wrong.length} Wörter liegen noch im falschen Korb.`),
    tries: () => 2,
  };
  const teil = (x) => (x === '–' ? '' : x);
  const fuelle = (t, g) => t.muster.replace(/\{(\d)\}/g, (m, i) => teil(g[Number(i)] || ''));
  W.fuelle = fuelle;
  T['d5-wort-teile'] = {
    lint(t) {
      const bad = [], s = t.slots || [];
      if (!s.length || s.length > 3) bad.push('slots: 1 bis 3');
      if (s.some((x) => !x.label || !Array.isArray(x.opts) || x.opts.length < 2 || x.opts.length > 6 || uniq(x.opts).length !== x.opts.length || x.opts.some((o) => !o))) bad.push('slots: label und 2 bis 6 verschiedene opts');
      if (typeof t.muster !== 'string' || s.some((_, i) => t.muster.split(`{${i}}`).length !== 2)) bad.push('muster: jeder Platzhalter einmal');
      if (!Array.isArray(t.a) || t.a.length !== s.length || t.a.some((x, i) => !s[i] || !s[i].opts.includes(x))) bad.push('a nicht unter den opts');
      return bad;
    },
    check(t, given) {
      const g = strs(given);
      if (g.length !== t.slots.length || g.some((x) => !x)) return { ok: false, code: 'unvollstaendig', wrong: [], why: null };
      const ok = [fuelle(t, t.a)].concat(t.ok || []).includes(fuelle(t, g));
      const wrong = ok ? [] : g.map((x, i) => (x === t.a[i] ? -1 : i)).filter((i) => i >= 0);
      return { ok, code: ok ? 'ok' : 'wert', wrong, why: null };
    },
    solution: (t) => t.a.slice(),
    wrong(t) {
      for (let i = t.slots.length - 1; i >= 0; i--) for (const o of t.slots[i].opts) { const g = t.a.slice(); g[i] = o; if (!this.check(t, g).ok) return g; }
      return t.a.map(() => 'x');
    },
    solutionText: (t) => fuelle(t, t.a),
    say: (t, res) => `Prüfe noch einmal: ${res.wrong.map((i) => t.slots[i].label).join(' und ')}.`,
    tries: () => 2,
  };
  T['d5-wort-wahl'] = {
    lint(t) { const bad = G.types.choice.lint(t); if (typeof t.satz !== 'string' || t.satz.length < 3 || t.satz.split('[').length !== t.satz.split(']').length) bad.push('satz'); return bad; },
    check: (t, g) => G.types.choice.check(t, g),
    solution: (t) => G.types.choice.solution(t),
    wrong: (t) => G.types.choice.wrong(t),
    solutionText: (t) => G.types.choice.solutionText(t),
    say: (t, res) => G.types.choice.say(t, res),
    tries: (t) => (t.options.length <= 2 ? 1 : 2),
  };

  /* ======================= Fertigkeit 1: Wortarten ======================= */
  const EIN = /^(ein|eine|einen|einem|einer|eines)$/i;
  const VERSCHMOLZEN = /^(im|am|zum|zur|beim|vom|ins|ans)$/i;
  /** Darf in diesem Satz nach der Wortart gefragt werden? */
  function fragbar(s, c) {
    const has = (re) => s.tok.some((x) => re.test(x.w));
    if (!s.tok.some((x) => x.c === c)) return false;
    if (s.tok.some((x) => x.c === '?') && /[DPR]/.test(c)) return false;
    if (c === 'R' && has(VERSCHMOLZEN)) return false;
    if (c === 'Z' && has(EIN)) return false;
    return true;
  }
  W.fragbar = fragbar;
  /** Wort so zeigen, wie es ohne Satzanfang geschrieben wird */
  const klein = (x, i) => (i === 0 && x.c !== 'N' ? low(x.w) : x.w);
  const satzText = (s) => s.tok.map((x) => x.w + x.p).join(' ');
  function tippeSatz(R, fix, sets, klassen) {
    const c = R.pick(klassen);
    const liste = D.saetze.filter((s) => sets.includes(s.set) && fragbar(s, c));
    const s = eins(R, liste, fix);
    const a = s.tok.map((x, i) => (x.c === c ? String(i) : null)).filter((x) => x !== null);
    const gesucht = a.map((i) => `„${klein(s.tok[Number(i)], Number(i))}“`);
    return {
      type: 'd5-wort-tippen', art: 'satz', k: 'satz-' + c, id: idOf(s), q: `Tippe im Satz ${WA[c].jede} an.`,
      tokens: s.tok.map((x) => ({ w: x.w, p: x.p })), a, zeig: s.tok.map(klein),
      tip: WA[c].probe,
      sol: `${WA[c].name}: ${gesucht.length > 1 ? gesucht.slice(0, -1).join(', ') + ' und ' + gesucht[gesucht.length - 1] : gesucht[0]}. ${MERK[c]}`,
      say: `Tippe im Satz ${WA[c].jede} an. ${satzText(s)}`,
      explain(given, res) {
        const falsch = res.wrong.map(Number);
        if (falsch.length) return warum(klein(s.tok[falsch[0]], falsch[0]), s.tok[falsch[0]].c, s.tok, falsch[0]) + (res.missing && falsch.length < 2 ? ' Und es fehlt noch etwas.' : '');
        if (c === 'V') return 'Es fehlt noch ein Verb. Das Prädikat kann aus zwei Teilen bestehen, und jeder Teilsatz hat ein eigenes Prädikat.';
        return res.missing === 1 ? `Es fehlt noch eines: ${WA[c].probe}` : `Es fehlen noch ${res.missing}. ${WA[c].probe}`;
      },
    };
  }
  /** Körbe mit einzelnen Wörtern; gross: Wörter in Großbuchstaben */
  function koerbe(R, klassen, n, gross) {
    const quelle = gross ? D.gross : D.koerbe;
    const eng = klassen.includes('D') || klassen.includes('S');
    const je = klassen.map(() => 1);
    for (let i = klassen.length; i < n; i++) je[R.int(0, klassen.length - 1)]++;
    const worte = [], a = {}, c = {};
    klassen.forEach((k, i) => R.sample(k === 'F' && eng ? D.engF : quelle[k], je[i]).forEach((w) => { worte.push({ v: w, text: w }); a[w] = WA[k].name; c[w] = k; }));
    return {
      type: 'd5-wort-koerbe', k: (gross ? 'gross-' : 'korb-') + klassen.join(''),
      q: gross ? 'Hier ist alles großgeschrieben. Welches Wort gehört in welchen Korb?' : 'Welches Wort gehört in welchen Korb?',
      worte: R.shuffle(worte), koerbe: klassen.map((k) => WA[k].name), a,
      tip: gross ? 'Setze das Wort in einen Satz: „Ich habe …“ passt zu Nomen, „Sie …“ zu gebeugten Verben, „Es ist …“ zu Adjektiven.' : klassen.map((k) => PROBE[k]).join(' '),
      sol: klassen.map((k) => `${WA[k].name}: ${kurz[k]}`).join(' '),
      explain: (given, res) => warum(res.wrong[0], c[res.wrong[0]]),
    };
  }
  const PROBE = { N: 'Nomen: Artikel davor.', V: 'Verb: „ich“ oder „du“ davor.', A: 'Adjektiv: Frage „Wie ist es?“', P: 'Pronomen: steht für ein Nomen oder zeigt, wem etwas gehört.', F: 'Präposition: probiere „… dem Haus“ oder „… das Haus“.', D: 'Adverb: Frage „Wo?“, „Wann?“ oder „Warum?“.', Z: 'Numerale: Frage „Wie viele?“', K: 'Konjunktion: verbindet Wörter oder Hauptsätze.', S: 'Subjunktion: danach Nebensatz mit dem Verb am Ende.' };
  const kurz = { N: 'hat einen Artikel.', V: 'lässt sich konjugieren.', A: 'beschreibt, wie etwas ist.', P: 'steht für ein Nomen oder begleitet es.', F: 'steht vor einer Nomengruppe und bestimmt den Kasus.', D: 'sagt wo, wann, wie oder warum und bleibt immer gleich.', Z: 'nennt eine Zahl.', K: 'verbindet Gleichrangiges.', S: 'leitet einen Nebensatz ein.', R: 'begleitet ein Nomen.' };
  /** n Wörter eines Satzes ihren Wortarten zuordnen */
  function satzKoerbe(R, fix, sets, n, maxKoerbe) {
    const liste = D.saetze.filter((s) => sets.includes(s.set) && s.tok.length >= n + 1 && uniq(s.tok.map((x) => x.c)).length >= 4);
    const s = eins(R, liste, fix);
    // Artikel nur, wenn nichts Verschmolzenes im Satz steht; Numerale nie neben „ein“
    let kl = R.shuffle(uniq(s.tok.map((x) => x.c)).filter((c) => c !== '?' && fragbar(s, c)));
    const vorn = kl.filter((c) => /[KSDFPZ]/.test(c));
    kl = vorn.concat(kl.filter((c) => !vorn.includes(c))).slice(0, maxKoerbe);
    const seen = new Set();
    const alle = s.tok.map((x, i) => ({ v: 'w' + i, text: klein(x, i), c: x.c })).filter((x) => { if (!kl.includes(x.c) || seen.has(x.text)) return false; seen.add(x.text); return true; });
    const erst = kl.map((c) => R.pick(alle.filter((x) => x.c === c)));
    const rest = R.shuffle(alle.filter((x) => !erst.includes(x)));
    const w = erst.concat(rest).slice(0, n);
    if (w.length < 4 || uniq(w.map((x) => x.c)).length < 3) return null;
    const a = {}, c = {}, ids = new Set(w.map((x) => x.v));
    w.forEach((x) => { a[x.v] = WA[x.c].name; c[x.v] = x; });
    return {
      type: 'd5-wort-koerbe', k: 'satzkorb', id: idOf(s), q: 'Bestimme die Wortarten der markierten Wörter.',
      satz: s.tok.map((x, i) => (ids.has('w' + i) ? `[${x.w}]` : x.w) + x.p).join(' '),
      worte: R.shuffle(w.map((x) => ({ v: x.v, text: x.text }))), koerbe: kl.filter((k) => w.some((x) => x.c === k)).map((k) => WA[k].name), a,
      tip: 'Schau auf die Aufgabe im Satz: Steht das Wort vor einem Nomen? Verbindet es Sätze? Lässt es sich beugen?',
      sol: w.filter((x) => /[KSDF]/.test(x.c)).slice(0, 2).map((x) => warum(x.text, x.c)).join(' ') || warum(w[0].text, w[0].c, s.tok, Number(w[0].v.slice(1))),
      say: 'Bestimme die Wortarten der markierten Wörter. ' + satzText(s),
      explain: (given, res) => warum(c[res.wrong[0]].text, c[res.wrong[0]].c, s.tok, Number(res.wrong[0].slice(1))),
    };
  }
  /** gleiches Wort, andere Wortart */
  function doppelt(R, fix) {
    const [x, y] = einige(R, D.doppelt.map((e) => ({ id: e[0], s: e.slice(1) })), 2, fix);
    const zeilen = R.shuffle(R.shuffle(x.s).slice(0, 2).map((z) => [x.id, z]).concat([[y.id, R.pick(y.s)]]));
    const kl = uniq(zeilen.map((z) => z[1][0]));
    const mehr = R.shuffle(['N', 'V', 'A', 'F', 'D', 'S'].filter((c) => !kl.includes(c))).slice(0, Math.max(1, 4 - kl.length));
    const a = {};
    zeilen.forEach((z, i) => { a['s' + i] = WA[z[1][0]].name; });
    return {
      type: 'match', k: 'doppelt', id: idOf([x, y]), q: 'Welche Wortart hat das Wort in GROSSBUCHSTABEN?',
      left: zeilen.map((z, i) => ({ v: 's' + i, text: z[1][1] })), right: kl.concat(mehr).map((c) => WA[c].name), a, reuse: true,
      tip: 'Gleiche Wörter können verschiedene Wortarten haben. Entscheidend ist, was das Wort in diesem Satz tut.',
      sol: zeilen.map((z) => `${gr(z[0])}: ${WA[z[1][0]].name}`).join(', ') + '. Es kommt darauf an, was das Wort in seinem Satz tut.',
      explain: (given, res) => { const z = zeilen[Number(res.wrong[0].slice(1))]; return `In „${z[1][1]}“ ist ${gr(z[0])} ${WA[z[1][0]].ein}. ${WA[z[1][0]].regel}`; },
    };
  }
  const gr = (w) => w.replace(/ß/g, 'ss').toLocaleUpperCase('de');
  function genArten(lv, R, fix) {
    const satz = R.chance([0.55, 0.55, 0.6, 0.6, 0.6, 0.6, 0.75, 0.5][lv - 1]);
    if (lv === 1) return satz ? tippeSatz(R, fix, [1], ['N']) : koerbe(R, ['N', 'V', 'A'], 6);
    if (lv === 2) return satz ? tippeSatz(R, fix, [1, 2], ['V', 'V', 'A']) : koerbe(R, ['N', 'V', 'A'], 6, true);
    if (lv === 3) return satz ? tippeSatz(R, fix, [1, 2], ['R', 'P', 'P']) : koerbe(R, R.pick([['P', 'V', 'A'], ['P', 'Z', 'V'], ['P', 'Z', 'A'], ['P', 'Z', 'V', 'A']]), 6);
    if (lv === 4) return satz ? tippeSatz(R, fix, [1, 2], ['F']) : koerbe(R, R.pick([['F', 'P', 'A'], ['F', 'P', 'V'], ['F', 'P', 'Z'], ['F', 'P', 'N']]), 7);
    if (lv === 5) return satz ? tippeSatz(R, fix, [2], ['D', 'D', 'Z']) : koerbe(R, R.pick([['D', 'F', 'A', 'Z'], ['D', 'F', 'P', 'A'], ['D', 'F', 'A', 'V'], ['D', 'F', 'P', 'Z']]), 7);
    if (lv === 6) return satz ? tippeSatz(R, fix, [3], ['K', 'S']) : koerbe(R, R.pick([['K', 'S', 'F'], ['K', 'S', 'F', 'P'], ['K', 'S', 'D', 'F']]), 7);
    if (lv === 7) return satz ? satzKoerbe(R, fix, [2, 3], 5, 5) : tippeSatz(R, fix, [3], ['V', 'P']);
    return satz ? doppelt(R, fix) : satzKoerbe(R, fix, [2, 3], 7, 5);
  }

  /* ======================= Fertigkeit 2: Deklination und Steigerung ======================= */
  const KASUS = ['Nominativ', 'Genitiv', 'Dativ', 'Akkusativ'];
  const FRAGE = { Nominativ: 'Wer oder was?', Genitiv: 'Wessen?', Dativ: 'Wem?', Akkusativ: 'Wen oder was?' };
  W.KASUS = KASUS;
  const DEF = { m: ['der', 'des', 'dem', 'den'], f: ['die', 'der', 'der', 'die'], n: ['das', 'des', 'dem', 'das'], pl: ['die', 'der', 'den', 'die'] };
  const INDEF = { m: ['ein', 'eines', 'einem', 'einen'], f: ['eine', 'einer', 'einer', 'eine'], n: ['ein', 'eines', 'einem', 'ein'] };
  const beuge = (adj, end) => (D.adjStamm[adj] || adj) + end;
  /** Nomengruppe: [Artikel, Adjektiv|null, Nomen] und die übliche zweite Genitivform */
  function np(e, o) {
    const i = KASUS.indexOf(o.k), pl = o.num === 'Plural', g = pl ? 'pl' : e.g;
    const nomen = pl ? (o.k === 'Dativ' ? e.dpl : e.pl) : [e.nom, e.gen[0], e.dat, e.akk][i];
    const art = (o.ein ? INDEF : DEF)[g][i];
    let end = 'en';
    if (!pl && (i === 0 || (i === 3 && g !== 'm'))) end = o.ein ? { m: 'er', f: 'e', n: 'es' }[g] : 'e';
    const adj = o.adj ? beuge(o.adj, end) : null;
    const text = [art, adj, nomen].filter(Boolean).join(' ');
    const alt = !pl && o.k === 'Genitiv' ? e.gen.slice(1).map((x) => [art, adj, x].filter(Boolean).join(' ')) : [];
    return { art, adj, nomen, text, alt };
  }
  W.np = np;
  const rahmenFuer = (e, list, k) => list.filter((r) => r.k === k && r.cls.includes(e.cls) && !r.ohne.includes(e.nom));
  const einsetzen = (r, num, text) => { const s = r.text.replace(/\{([^/}]+)\/([^}]+)\}/, (m, a, b) => (num === 'Plural' ? b : a)); return s.startsWith('§') ? s.replace('§', () => cap(text)) : s.replace('§', () => text); };
  W.einsetzen = einsetzen;
  /** Nomen, Kasus, Rahmen, Adjektiv wählen */
  function gruppe(R, fix, o) {
    const e = eins(R, D.nomen.filter(o.nomen || (() => true)), fix);
    const k = R.pick(o.kasus);
    const list = o.praep === true ? D.rahmenPraep : o.praep ? D.rahmen.concat(D.rahmenPraep) : D.rahmen;
    const r = rahmenFuer(e, list, k);
    if (!r.length) return null;
    const rahmen = R.pick(r), adj = R.pick(e.adj), num = o.num ? R.pick(o.num) : 'Singular', ein = !!o.ein && num === 'Singular' && R.chance(0.5);
    const form = { k, num, adj: o.adj ? adj : null, ein };
    return { e, k, num, rahmen, form, np: np(e, form), nenn: np(e, Object.assign({}, form, { k: 'Nominativ' })) };
  }
  const warumKasus = (x) => (x.rahmen.praep ? `${x.rahmen.frage}` : `Frage: „${x.rahmen.frage}“ Das ist der ${x.k}.`);
  function kasus(R, fix, o) {
    const x = gruppe(R, fix, o);
    if (!x) return null;
    const satz = einsetzen(x.rahmen, x.num, '[' + x.np.text + ']').replace(/^\[(.)/, (m, c) => '[' + c.toLocaleUpperCase('de'));
    const mitNum = o.num && o.num.length > 1;
    const name = (k, n) => (mitNum ? `${k} ${n}` : k);
    let options = KASUS.slice();
    if (mitNum) {
      const andere = x.num === 'Singular' ? 'Plural' : 'Singular';
      const rest = R.sample(KASUS.filter((k) => k !== x.k), 2);
      options = R.shuffle([name(x.k, x.num), name(x.k, andere), name(rest[0], x.num), name(rest[1], andere)]);
    }
    return {
      type: 'd5-wort-wahl', k: 'kasus' + (mitNum ? '-numerus' : ''), id: idOf(x.e), q: mitNum ? 'Bestimme Kasus und Numerus der markierten Wortgruppe.' : 'In welchem Kasus steht die markierte Wortgruppe?', satz,
      options, shuffle: false, a: name(x.k, x.num),
      tip: x.rahmen.praep ? 'Die Präposition bestimmt den Kasus. Ersetze die Gruppe in Gedanken durch „der Hund“ und achte auf den Artikel.' : 'Stelle die Kasusfrage: Wer oder was? Wessen? Wem? Wen oder was?',
      sol: `${x.rahmen.praep ? x.rahmen.frage : `Frage: „${x.rahmen.frage}“`} „${x.np.text}“ steht im ${name(x.k, x.num)}.`,
      say: 'In welchem Kasus steht die markierte Wortgruppe? ' + satz.replace(/[[\]]/g, ''),
      explain(given) {
        const [k, n] = String(given).split(' ');
        if (k === x.k && n) return n === 'Plural' ? `Der Kasus stimmt, aber „${x.np.text}“ nennt nur einen oder eine: Achte auf Artikel und Endung.` : `Der Kasus stimmt, aber „${x.np.text}“ nennt mehrere: Achte auf Artikel und Endung.`;
        if (x.rahmen.praep) return `Nach der Präposition richtet sich der Kasus. Der ${k} passt hier nicht zum Artikel „${x.np.art}“${artikelKann(x, k) ? ' oder nicht zur Präposition' : ''}.`;
        return `Im ${k} müsste man „${FRAGE[k]}“ fragen können. Bilde die Frage zu diesem Satz.`;
      },
    };
  }
  /** „steht im Dativ“ oder „kann Genitiv oder Dativ sein“ */
  const kannSein = (list) => (list.length > 1 ? `kann ${list.join(' oder ')} sein` : `steht im ${list[0]}`);
  const artikelKann = (x, k) => np(x.e, Object.assign({}, x.form, { k })).art === x.np.art;
  /** Nomengruppe aus Teilen bauen */
  function bauen(R, fix, o) {
    const x = gruppe(R, fix, o);
    if (!x) return null;
    const arts = R.shuffle((x.form.ein ? uniq([].concat(INDEF.m, INDEF.f)) : uniq([].concat(DEF.m, DEF.f, DEF.n))).filter((a) => a !== x.np.art)).slice(0, 3);
    const e = x.e;
    const nomen = uniq([x.np.nomen].concat(R.shuffle(uniq([e.nom, e.gen[0], e.dat, e.akk, e.pl, e.dpl])))).slice(0, 4);
    const slots = [{ label: 'Artikel', opts: R.shuffle(arts.concat(x.np.art)) }];
    const a = [x.np.art];
    if (o.adj) {
      const st = beuge(x.form.adj, '');
      const adjs = R.shuffle(['e', 'en', 'er', 'em', 'es'].map((en) => st + en).filter((f) => f !== x.np.adj)).slice(0, 2);
      slots.push({ label: 'Adjektiv', opts: R.shuffle(adjs.concat(x.np.adj)) });
      a.push(x.np.adj);
    }
    slots.push({ label: 'Nomen', opts: R.shuffle(nomen) });
    a.push(x.np.nomen);
    const muster = einsetzen(x.rahmen, x.num, slots.map((_, i) => `{${i}}`).join(' '));
    const vorn = muster.startsWith('{');
    if (vorn) { slots[0].opts = slots[0].opts.map(cap); a[0] = cap(a[0]); }
    return {
      type: 'd5-wort-teile', k: 'bauen-' + (x.rahmen.praep ? 'praep' : x.k), id: idOf(e), q: `Setze „${x.nenn.text}“ im richtigen Kasus ein (Singular).`, slots, muster, a,
      tip: x.rahmen.praep ? 'Welchen Kasus verlangt die Präposition? Bei „in, an, auf, neben, unter“ hilft die Frage „Wo?“ oder „Wohin?“.' : 'Finde zuerst den Kasus: Wer oder was? Wessen? Wem? Wen oder was?',
      sol: `${warumKasus(x)} Richtig ist: ${x.np.text}.`.replace(/\s+/g, ' '),
      explain(given, res) {
        const g = given.map(low), i = res.wrong[0], label = slots[i].label;
        const sag = low(FRAGE[x.k]);
        // passt die ganze Gruppe zu einem anderen Kasus, ist der Kasus das Problem, sonst die Endung
        const voll = given.map((v, j) => (j === 0 ? low(v) : v)).join(' ');
        const pl = KASUS.find((k) => np(e, Object.assign({}, x.form, { k, num: 'Plural', ein: false })).text === voll);
        if (pl && !KASUS.some((k) => np(e, Object.assign({}, x.form, { k })).text === voll)) return `„${voll}“ ist Plural. Gesucht ist der Singular.`;
        const and = KASUS.filter((k) => k !== x.k && np(e, Object.assign({}, x.form, { k })).text === voll);
        if (and.length) return x.rahmen.praep ? `„${voll}“ ${kannSein(and)}. ${x.rahmen.frage}` : `„${voll}“ ${kannSein(and)}. Hier fragt man aber „${cap(sag)}“`;
        if (label === 'Artikel') return `Der Artikel „${g[0]}“ passt nicht: ${x.rahmen.praep ? x.rahmen.frage : `Hier fragt man „${cap(sag)}“, das ist der ${x.k}.`}`;
        if (label === 'Adjektiv') return `Der Artikel stimmt, aber die Endung des Adjektivs nicht. ${x.form.ein ? 'Nach „ein“ zeigt manchmal das Adjektiv den Kasus.' : 'Nach dem bestimmten Artikel gibt es nur die Endungen -e und -en.'}`;
        if (x.k !== 'Genitiv' && e.gen.includes(given[i]) && ![e.nom, e.dat, e.akk].includes(given[i])) return `Der Artikel stimmt, aber die Form des Nomens nicht. „${given[i]}“ ist Genitiv: ${x.rahmen.praep ? x.rahmen.frage : `Hier fragt man aber „${cap(sag)}“, das ist der ${x.k}.`}`;
        return `Der Artikel stimmt, aber die Form des Nomens nicht. ${x.k === 'Genitiv' && e.g !== 'f' ? 'Im Genitiv Singular bekommen männliche und sächliche Nomen meist -s oder -es, einige -n oder -en.' : e.dat !== e.nom ? `„${e.nom}“ bekommt in allen Fällen außer dem Nominativ die Endung -n oder -en.` : 'Achte darauf, dass nur einer oder eine gemeint ist.'}`;
      },
    };
  }
  /* ---- Steigerung ---- */
  const ST = {}; D.steigern.forEach((s) => { ST[s.pos] = s; });
  const komp = (s) => s.ks + 'er', sup = (s) => s.ss + s.se;
  W.komp = komp; W.sup = sup; W.steigern = ST;
  /** Adjektive nach Bauart */
  const regel = (s) => s.pos.replace(/e$/, '') === s.ks && s.ks === s.ss;
  const unregel = (s) => /^(gut|hoch|nah|groß)$/.test(s.pos);
  /** Der Stamm stimmt, die Endung nicht: gesucht ist Komparativ (K) oder Superlativ (S) */
  function endung(s, stufe, e) {
    if (stufe === 'K') return e === 'en' ? '-en ist nur eine Beugungsendung. Der Komparativ endet auf -er.' : e === 'ten' ? '-ten ist keine Endung der Steigerung. Der Komparativ endet auf -er.' : `-${e} gehört zum Superlativ. Der Komparativ endet auf -er.`;
    if (e === 'er') return '-er gehört zum Komparativ. Gesucht ist die oberste Stufe.';
    if (e === 'en' || (e === 'ten' && s.se !== 'ten')) return `-${e} genügt nicht: Zum Superlativ gehört ein -st-.`;
    return s.se === 'esten' ? 'Nach d, t, s, ß und z braucht der Superlativ ein e zum Sprechen: -esten.' : s.se === 'ten' ? 'Hier steckt das s schon im Stamm, darum genügt -ten.' : 'Hier lässt sich -sten gut sprechen, ein zusätzliches e ist nicht nötig.';
  }
  function steigerBau(R, fix, liste, stufe) {
    const s = eins(R, D.steigern.filter((x) => liste(x) && !/^(dunkel|teuer)$/.test(x.pos)), fix);
    const st = stufe === 'K' ? s.ks : s.ss, end = stufe === 'K' ? 'er' : s.se;
    const falsch = uniq(s.falsch.concat(regel(s) ? [] : [stufe === 'K' ? s.ss : s.ks])).filter((x) => x !== st).slice(0, 3);
    const ends = R.shuffle(['er', 'sten', 'esten', 'ten', 'en'].filter((x) => x !== end)).slice(0, 3);
    const slots = [], a = [];
    if (falsch.length) { slots.push({ label: 'Stamm', opts: R.shuffle([st].concat(falsch)) }); a.push(st); }
    slots.push({ label: 'Endung', opts: R.shuffle([end].concat(ends)) }); a.push(end);
    const wort = stufe === 'K' ? 'Komparativ' : 'Superlativ', loes = stufe === 'K' ? komp(s) : 'am ' + sup(s);
    const muster = (stufe === 'K' ? '' : 'am ') + (falsch.length ? '{0}{1}' : st + '{0}');
    return {
      type: 'd5-wort-teile', k: 'steigern-' + stufe, id: idOf(s), q: `Bilde den ${wort} von „${s.pos}“.`, slots, muster, a, wort: true,
      tip: stufe === 'K' ? 'Der Komparativ vergleicht zwei („… als“). Seine Endung ist -er. Manche kurzen Adjektive bekommen einen Umlaut.' : 'Der Superlativ nennt die oberste Stufe. Er steht hier mit „am“ und endet meist auf -sten oder -esten.',
      sol: `${s.pos}, ${komp(s)}, am ${sup(s)}.`,
      explain(given, res) {
        const i = res.wrong[0];
        if (slots[i].label === 'Stamm') return regel(s) ? `„${s.pos}“ behält seinen Stamm, es bekommt keinen Umlaut.` : unregel(s) ? `„${s.pos}“ wird unregelmäßig gesteigert: Der Stamm ändert sich.` : `Beim Steigern von „${s.pos}“ ändert sich der Vokal zum Umlaut.`;
        return endung(s, stufe, given[given.length - 1]);
      },
    };
  }
  function stufe(R, fix) {
    const n = R.pick(D.stufenNomen), s = eins(R, n.adj.map((x) => ST[x]), fix), z = R.pick(['P', 'K', 'S']);
    const end = { m: 'er', f: 'e', n: 'es' }[n.g], art = { m: 'der', f: 'die', n: 'das' }[n.g], ein = n.g === 'f' ? 'eine' : 'ein';
    const wort = z === 'P' ? beuge(s.pos, end).replace(/ee/, 'e') : z === 'K' ? komp(s) + end : s.ss + s.se.replace(/n$/, '');
    const NAME = { P: 'Positiv', K: 'Komparativ', S: 'Superlativ' };
    return {
      type: 'd5-wort-wahl', k: 'stufe', id: idOf(s), q: 'In welcher Steigerungsstufe steht das markierte Adjektiv?', satz: `${z === 'S' ? art : ein} [${wort}] ${n.nom}`,
      options: ['Positiv', 'Komparativ', 'Superlativ'], shuffle: false, a: NAME[z],
      tip: 'Nimm die Beugungsendung weg und vergleiche mit der Grundform: Steckt noch ein -er oder ein -st darin?',
      sol: `„${wort}“ gehört zur Reihe ${s.pos}, ${komp(s)}, am ${sup(s)}: Das ist der ${NAME[z]}.`,
      explain: (given) => (z === 'P' ? `„${wort}“ ist nur gebeugt, nicht gesteigert. Die Endung richtet sich nach „${n.nom}“.` : z === 'K' ? `In „${wort}“ steckt das -er der Steigerung und dazu eine Beugungsendung.` : `In „${wort}“ steckt das -st der obersten Stufe.`) + (given === 'Superlativ' && z !== 'S' ? ' Ein Superlativ enthält -st.' : ''),
    };
  }
  function absolut(R, fix) {
    const e = eins(R, D.absolut, fix), rest = R.sample(D.steigern.filter((s) => s.pos !== 'schwarz'), 3).map((s) => s.pos);
    return {
      type: 'choice', k: 'absolut', id: idOf(e), q: 'Welches Adjektiv lässt sich nicht sinnvoll steigern?', options: [e.adj].concat(rest), a: e.adj,
      tip: 'Probiere: Kann etwas mehr oder weniger so sein? Bilde den Komparativ und prüfe, ob er einen Sinn ergibt.',
      sol: `„${e.adj}“ kann man nicht steigern: ${cap(e.why)}.`,
      explain: (given) => `Doch, das geht: ${given}, ${komp(ST[given])}, am ${sup(ST[given])}.`,
    };
  }
  function vergleich(R, fix, tippen) {
    const e = eins(R, D.vergleiche, fix), s = ST[e.adj], f = e.stufe === 'K' ? komp(s) : sup(s);
    const roh = s.pos.replace(/e$/, '');
    // „dunkel“ und „teuer“ haben eine seltenere zweite Form (dunkeler, teuerer): sie wird beim Tippen angenommen und nie als falsch angeboten
    const zweit = /^(dunkel|teuer)$/.test(s.pos) && e.stufe === 'K' ? s.pos + 'er' : null;
    const opts = uniq([s.pos, komp(s), sup(s), roh + 'er', roh + 'sten', roh + 'esten', s.ks + 'sten']).filter((x) => x !== f && !(/^(dunkel|teuer)$/.test(s.pos) && x === s.pos + 'er'));
    const gap = { a: zweit ? [f, zweit] : f };
    if (tippen) gap.typed = true; else gap.options = R.shuffle([f].concat(R.sample(opts, 3)));
    return {
      type: 'cloze', k: 'vergleich-' + e.stufe + (tippen ? '-tippen' : ''), id: idOf(e), q: `Setze „${e.adj}“ in der richtigen Steigerungsstufe ein.`, text: e.text.replace('___', '[[0]]'), gaps: [gap],
      tip: 'Mit „als“ werden zwei verglichen: Komparativ. Mit „am“ geht es um die oberste Stufe: Superlativ.',
      sol: `${s.pos}, ${komp(s)}, am ${sup(s)}. Hier steht ${e.stufe === 'K' ? '„als“, also der Komparativ' : '„am“, also der Superlativ'}.`,
      explain(given) {
        const g = low(String(given[0]).trim());
        if (g === s.pos) return 'Das ist der Positiv, also die Grundform. Hier wird aber verglichen.';
        if (e.stufe === 'K' && g === sup(s)) return 'Das ist der Superlativ. Das Wort „als“ verlangt den Komparativ.';
        if (e.stufe === 'S' && g === komp(s)) return 'Das ist der Komparativ. Nach „am“ steht der Superlativ.';
        // Endung abtrennen: Stimmt der Stamm, liegt es an der Endung (kürz-sten statt kürz-esten), sonst am Stamm
        const e2 = ['esten', 'sten', 'ten', 'er', 'en'].find((x) => g === (e.stufe === 'K' ? s.ks : s.ss) + x);
        if (e2) return endung(s, e.stufe, e2);
        return regel(s) ? 'Die Endung stimmt noch nicht.' : 'Beim Steigern ändert sich hier auch der Stamm.';
      },
    };
  }
  function paradigma(R, fix) {
    const e = eins(R, D.nomen, fix), adj = R.pick(e.adj), num = R.pick(['Singular', 'Singular', 'Plural']);
    const f = KASUS.map((k) => np(e, { k, num, adj }));
    const richtig = uniq(f.map((x) => x.text));
    const g = num === 'Plural' ? 'pl' : e.g, st = beuge(adj, '');
    const falsch = uniq([
      `${DEF[g][1]} ${st}e ${f[1].nomen}`, `${DEF[g][2]} ${st}e ${f[2].nomen}`, num === 'Plural' ? `den ${st}en ${e.pl}` : `${DEF[g][1]} ${st}en ${e.pl}`, `${DEF[g][2]} ${st}em ${f[2].nomen}`,
      num === 'Singular' && e.dat !== e.nom ? `dem ${st}en ${e.nom}` : `${DEF[g][3]} ${st}er ${f[3].nomen}`,
    ]).filter((x) => !richtig.includes(x) && !f.some((y) => y.alt.includes(x)));
    const bank = R.shuffle(richtig.concat(R.sample(falsch, 6 - richtig.length)));
    return {
      type: 'cloze', k: 'paradigma', id: idOf(e), q: `Dekliniere „${f[0].text}“ im ${num}. Eine Form kann zweimal vorkommen.`,
      text: KASUS.map((k, i) => `${k}: [[${i}]]`).join('\n'), gaps: f.map((x) => ({ a: x.text })), bank,
      tip: `Bilde Sätze: Hier ${num === 'Plural' ? 'sind' : 'ist'} … / Das Alter … / Ich vertraue … / Ich sehe …${num === 'Plural' ? ' Im Dativ Plural enden fast alle Nomen auf -n.' : ''}`,
      sol: `Nach dem bestimmten Artikel hat das Adjektiv nur die Endungen -e und -en.${e.dat !== e.nom && num === 'Singular' ? ` „${e.nom}“ endet überall außer im Nominativ auf -n oder -en.` : ''}`,
      explain(given, res) { const k = KASUS[res.wrong[0]]; return `Beim ${k} stimmt es noch nicht. Frage „${FRAGE[k]}“ und achte auf Artikel, Adjektiv und Nomen.`; },
    };
  }
  function npTippen(R, fix) {
    const x = gruppe(R, fix, { kasus: ['Genitiv', 'Dativ', 'Akkusativ'], adj: true, praep: 'auch' });
    if (!x || x.np.text === x.nenn.text) return null;
    return {
      type: 'cloze', k: 'np-tippen', id: idOf(x.e), q: `Schreibe „${x.nenn.text}“ in der richtigen Form in die Lücke (Singular).`, text: einsetzen(x.rahmen, 'Singular', '[[0]]'),
      gaps: [{ a: [x.np.text].concat(x.np.alt), typed: true }],
      tip: 'Bestimme erst den Kasus, dann beuge Artikel, Adjektiv und Nomen.',
      sol: `${warumKasus(x)} ${x.np.alt.length ? `Auch möglich: ${x.np.alt[0]}.` : ''}`.trim(),
      explain(given) {
        const g = String(given[0]).trim().toLocaleLowerCase('de').split(/\s+/), a = x.np.text.toLocaleLowerCase('de').split(' ');
        if (g.length !== 3) return `Schreibe alle drei Wörter: Artikel, Adjektiv und Nomen.`;
        const and = KASUS.filter((k) => k !== x.k && np(x.e, Object.assign({}, x.form, { k })).text.toLocaleLowerCase('de') === g.join(' '));
        if (and.length) return `Das ${and.length > 1 ? kannSein(and) : 'ist der ' + and[0]}. ${x.rahmen.praep ? x.rahmen.frage : `Hier fragt man „${FRAGE[x.k]}“`}`;
        if (g[0] !== a[0]) return `Der Artikel stimmt noch nicht. ${x.rahmen.praep ? x.rahmen.frage : `Hier fragt man „${FRAGE[x.k]}“`}`;
        return g[1] !== a[1] ? 'Der Artikel stimmt, das Adjektiv noch nicht.' : 'Artikel und Adjektiv stimmen, das Nomen noch nicht.';
      },
    };
  }
  function genFormen(lv, R, fix) {
    const x = R.chance(0.6);
    const auto = (s) => regel(s), umlaut = (s) => !regel(s) && !unregel(s);
    if (lv === 1) return x ? kasus(R, fix, { kasus: ['Nominativ', 'Akkusativ'], nomen: (e) => e.g === 'm' }) : steigerBau(R, fix, auto, 'K');
    if (lv === 2) return x ? kasus(R, fix, { kasus: ['Nominativ', 'Akkusativ', 'Dativ', 'Dativ'], nomen: (e) => e.g !== 'f' }) : R.chance(0.5) ? steigerBau(R, fix, auto, 'S') : steigerBau(R, fix, umlaut, 'K');
    if (lv === 3) return x ? kasus(R, fix, { kasus: KASUS, adj: true }) : stufe(R, fix);
    if (lv === 4) return x ? bauen(R, fix, { kasus: ['Genitiv', 'Genitiv', 'Dativ', 'Akkusativ'] }) : steigerBau(R, fix, (s) => !regel(s), R.pick(['K', 'S', 'S']));
    if (lv === 5) return R.chance(0.8) ? bauen(R, fix, { kasus: ['Genitiv', 'Dativ', 'Akkusativ'], adj: true }) : absolut(R, fix);
    if (lv === 6) return x ? kasus(R, fix, { kasus: KASUS, adj: true, num: ['Singular', 'Plural', 'Plural'] }) : vergleich(R, fix, false);
    if (lv === 7) return x ? bauen(R, fix, { kasus: ['Genitiv', 'Dativ', 'Akkusativ', 'Akkusativ'], adj: true, praep: true, ein: true }) : R.chance(0.5) ? vergleich(R, fix, true) : kasus(R, fix, { kasus: ['Genitiv', 'Dativ', 'Akkusativ'], adj: true, praep: true });
    return x ? paradigma(R, fix) : npTippen(R, fix);
  }

  /* ======================= Fertigkeit 3: Konjugation und Tempora ======================= */
  const TEMPUS = ['Präsens', 'Präteritum', 'Perfekt', 'Plusquamperfekt', 'Futur I'];
  W.TEMPUS = TEMPUS;
  const verbVon = (inf) => VD.byInf.get(inf) || D.verben.find((v) => v.inf === inf);
  W.verbVon = verbVon;
  const HABEN = VD.byInf.get('haben'), SEIN = VD.byInf.get('sein'), WERDEN = VD.byInf.get('werden');
  /** { fin, ende }: gebeugtes Verb und das, was am Satzende steht. person 1–6. null = Form wird nicht abgefragt */
  function verbform(v, tempus, person) {
    const i = person - 1, hv = v.aux === 's' ? SEIN : HABEN;
    if (tempus === 'Präsens') return v.pr[i] && { fin: v.pr[i], ende: v.pre };
    if (tempus === 'Präteritum') return v.pt[i] && { fin: v.pt[i], ende: v.pre };
    if (tempus === 'Futur I') return { fin: WERDEN.pr[i], ende: v.inf };
    if (v.aux === 'b') return null;
    return { fin: (tempus === 'Perfekt' ? hv.pr : hv.pt)[i], ende: v.pii };
  }
  W.verbform = verbform;
  /** Starke Verben auf -d/-t haben im Präteritum bei „du“ zwei richtige Formen: du fandest und (heute üblicher) du fandst. → zweite Form | null */
  const kurzForm = (v, tempus, person) => (tempus === 'Präteritum' && person === 2 && v.typ === 'stark' && /[dt]est$/.test(v.pt[1] || '') ? v.pt[1].replace(/est$/, 'st') : null);
  W.kurzForm = kurzForm;
  const SUBJ = [['ich', 1], ['du', 2], ['er', 3], ['sie', 3], ['Jonas', 3], ['Lea', 3], ['die Detektivin', 3], ['mein Onkel', 3], ['der Kapitän', 3], ['unsere Nachbarin', 3],
    ['wir', 4], ['ihr', 5], ['sie', 6], ['die Zwillinge', 6], ['meine Eltern', 6], ['Lea und Jonas', 6], ['die Piraten', 6]];
  const TABU = /^(heißen|sein|haben|werden|wissen|lügen|nennen|lassen|kennen|glauben|wohnen)$/;
  /** Satzrahmen der Zeitreise mit eindeutigem Hilfsverb */
  const RAHMEN = VD.FRAMES.filter((f) => !TABU.test(f.inf) && VD.byInf.get(f.inf) && VD.byInf.get(f.inf).aux !== 'b').map((f) => ({ id: f.inf + ' ' + f.rest, f, v: VD.byInf.get(f.inf) }));
  W.verbRahmen = RAHMEN;
  const satzVerb = (subj, fo, rest, mark) => { const m = (x) => (mark && x ? `[${x}]` : x); return cap([subj, m(fo.fin), rest, m(fo.ende)].filter(Boolean).join(' ')) + '.'; };
  function szene(R, fix, filter) {
    const e = eins(R, filter ? RAHMEN.filter(filter) : RAHMEN, fix);
    const [subj, p] = R.pick(e.f.subj === 'h' ? SUBJ : VD.SUBJ[e.f.subj]);
    return { e, v: e.v, subj, p, rest: e.f.rest };
  }
  const PERSON = ['1. Person Singular', '2. Person Singular', '3. Person Singular', '1. Person Plural', '2. Person Plural', '3. Person Plural'];
  const PRONOMEN = [['ich'], ['du'], ['er', 'sie', 'es'], ['wir'], ['ihr'], ['sie']];
  const VERBEN = VD.VERBS.filter((v) => !/^(heißen|sein|haben|werden|regnen|scheinen|klingen|sinken|wachsen|bellen)$/.test(v.inf)).map((v) => ({ id: v.inf, v }));
  W.verbListe = VERBEN;
  /** ohne Satz gezeigt („du wirst …“): Verben, die allein unvollständig klingen, bleiben weg */
  const ALLEIN = VERBEN.filter((x) => !/^(lassen|legen|stellen|brauchen|besuchen|bekommen|kennen|nennen|halten|geben|nehmen|mitnehmen|bringen|mitbringen|anziehen|leihen|schieben)$/.test(x.id));
  /** „haben“ und „sein“ sind beide üblich oder möglich (ich bin / habe geschwommen, bin / habe das Rad gefahren): ohne Satz nie nach dem Hilfsverb fragen */
  const ZWEIFACH = /^(schwimmen|klettern|fahren|fliegen|laufen|springen|rennen)$/;
  const BAU = { Präsens: 'Präsens: die einfache Form der Gegenwart, ohne Hilfsverb.', Präteritum: 'Präteritum: die einfache Form der Vergangenheit, ohne Hilfsverb.', Perfekt: 'Perfekt: „haben“ oder „sein“ im Präsens + Partizip II.', Plusquamperfekt: 'Plusquamperfekt: „hatte“ oder „war“ + Partizip II.', 'Futur I': 'Futur I: „werden“ im Präsens + Infinitiv.' };
  W.BAU = BAU;
  const TIPP_TEMPUS = 'Sieh auf die gebeugte Form: ein Wort oder zwei? Bei zwei Teilen verrät das Hilfsverb (hat, hatte, ist, war, wird) das Tempus.';

  function person(R, fix, tempora) {
    const e = eins(R, ALLEIN.filter((x) => x.v.aux !== 'b'), fix), p = R.int(1, 6), t = R.pick(tempora), pr = R.pick(PRONOMEN[p - 1]);
    const fo = verbform(e.v, t, p);
    if (!fo) return null;
    const form = [pr, fo.fin, fo.ende].filter(Boolean).join(' ');
    return {
      type: 'd5-wort-wahl', k: 'person', id: idOf(e), q: 'Bestimme Person und Numerus.', satz: `[${form}]`, options: PERSON, shuffle: false, a: PERSON[p - 1],
      tip: 'Die 1. Person spricht (ich, wir), die 2. Person wird angesprochen (du, ihr), über die 3. Person wird gesprochen (er, sie, es, sie).',
      sol: `„${form}“: ${p <= 3 ? 'nur einer oder eine, also Singular' : 'mehrere, also Plural'}. „${pr}“ ist die ${((p - 1) % 3) + 1}. Person.`,
      explain(given) {
        const [n, , num] = String(given).split(' ');
        if (n === PERSON[p - 1].split(' ')[0]) return pr === 'sie' ? 'Die Person stimmt. „sie“ kann Singular oder Plural sein: Das zeigt die gebeugte Verbform.' : `Die Person stimmt, aber „${pr}“ steht nicht im ${num}.`;
        return `„${pr}“ ist nicht die ${n} Person. Frage dich: Wer spricht, wer wird angesprochen, über wen wird gesprochen?`;
      },
    };
  }
  const END_PR = ['e', 'st', 't', 'en', 't', 'en'];
  const schneide = (form, ends) => { const e = ends.find((x) => form.endsWith(x) && form.length > x.length + 1); return e ? [form.slice(0, -e.length), e] : null; };
  /** Präsens aus Stamm und Endung */
  function praesensBau(R, fix) {
    const e = eins(R, VERBEN.filter((x) => x.v.typ === 'stark' && !x.v.pre && x.v.pr[1] && x.v.pr[2] !== x.v.pr[4] && /en$/.test(x.v.inf)), fix), v = e.v;
    const p = R.pick([2, 3, 3, 5]), pr = PRONOMEN[p - 1][0], stamm = v.inf.slice(0, -2);
    // Stamm auf s, ss, ß: Von der Endung -st bleibt nur -t (du lies-t, du iss-t). Stamm auf d, t: „er hält“ hat keine eigene Endung und wird nicht gefragt.
    const zisch = /[sßxz]$/.test(stamm);
    if (p === 3 && /[dt]$/.test(stamm)) return null;
    const cut = p === 5 ? schneide(v.pr[4], ['et', 't']) : schneide(v.pr[p - 1], p === 2 && !zisch ? ['st'] : ['t']);
    if (!cut) return null;
    const st2 = p === 5 ? (schneide(v.pr[1], zisch ? ['t'] : ['st']) || [])[0] : stamm;
    if (!st2 || st2 === cut[0]) return null;
    return {
      type: 'd5-wort-teile', k: 'praesens', id: idOf(e), wort: true, q: `Bilde das Präsens von „${v.inf}“ für „${pr}“.`, muster: `${pr} {0}{1}`, a: cut,
      slots: [{ label: 'Stamm', opts: R.shuffle([cut[0], st2]) }, { label: 'Endung', opts: R.shuffle(uniq([cut[1]].concat(R.shuffle(['e', 'st', 't', 'en']))).slice(0, 4)) }],
      tip: 'Viele starke Verben ändern im Präsens den Vokal, aber nur bei „du“ und „er, sie, es“.',
      sol: `ich ${v.pr[0]}, du ${v.pr[1]}, er ${v.pr[2]}, ihr ${v.pr[4]}.`,
      explain: (given, res) => (res.wrong.includes(0) ? (p === 5 ? 'Bei „ihr“ bleibt der Vokal wie im Infinitiv.' : `Bei „${pr}“ ändert sich hier der Vokal im Stamm.`) : p === 2 && zisch && given[1] === 'st' ? 'Fast: Der Stamm endet schon auf s. Darum bleibt von der Endung -st nur das -t.' : `Die Endung -${given[1]} passt nicht zu „${pr}“.`),
    };
  }
  function tempus(R, fix, auswahl) {
    const s = szene(R, fix), t = R.pick(auswahl), fo = verbform(s.v, t, s.p);
    if (!fo) return null;
    return {
      type: 'd5-wort-wahl', k: 'tempus', id: idOf(s.e), q: 'In welchem Tempus steht der Satz?', satz: satzVerb(s.subj, fo, s.rest, true), options: auswahl, shuffle: false, a: t,
      tip: TIPP_TEMPUS, sol: BAU[t],
      explain: (given) => `Das wäre anders gebaut. ${BAU[given]}`,
    };
  }
  /** Präteritum aus Stamm und Endung: starke Verben mit Ablaut, schwache mit -te */
  function praeteritumBau(R, fix) {
    const e = eins(R, VERBEN.filter((x) => !x.v.pre && /en$/.test(x.v.inf) && !(x.v.typ === 'schwach' && /[dt]en$|[^aeiouäöülrhm][mn]en$/.test(x.v.inf))), fix), v = e.v;
    const p = R.pick([1, 2, 3, 4, 5, 6]), form = v.pt[p - 1], pr = R.pick(PRONOMEN[p - 1]), kurz = kurzForm(v, 'Präteritum', p); // kurz: „-st“ wäre auch richtig, also nie als falsche Endung anbieten
    if (!form) return null;
    const schwachArt = v.typ !== 'stark', stamm = v.inf.slice(0, -2);
    const ends = schwachArt ? ['te', 'test', 'te', 'ten', 'tet', 'ten'] : [null, null, null, null, null, null];
    let cut;
    if (schwachArt) cut = [form.slice(0, -ends[p - 1].length), ends[p - 1]];
    else { const st = v.pt[0]; cut = [st, form.slice(st.length) || '–']; }
    const pii = v.pii.replace(/^ge(?=.{4,})/, '').replace(/en$|t$/, '');
    const falsch = uniq([stamm, pii].concat(schwachArt && v.typ === 'schwach' ? [] : [])).filter((x) => x !== cut[0] && x + cut[1] !== form).slice(0, 2);
    const eopts = R.shuffle(uniq((schwachArt ? ['te', 'ten', 'test', 'tet', '–', 'en'] : ['–', 'te', 'en', 'st', 't', 'ten'])).filter((x) => x !== cut[1] && !(kurz && x === 'st'))).slice(0, 3);
    const slots = [], a = [];
    if (falsch.length) { slots.push({ label: 'Stamm', opts: R.shuffle([cut[0]].concat(falsch)) }); a.push(cut[0]); }
    slots.push({ label: 'Endung', opts: R.shuffle([cut[1]].concat(eopts)) }); a.push(cut[1]);
    return {
      type: 'd5-wort-teile', k: 'praeteritum-' + v.typ, id: idOf(e), wort: true, q: `Bilde das Präteritum von „${v.inf}“ für „${pr}“ (${PERSON[p - 1]}).`, muster: `${pr} ` + (falsch.length ? '{0}{1}' : cut[0] + '{0}'), slots, a,
      tip: 'Schwache Verben bilden das Präteritum mit -te-. Starke Verben ändern den Vokal im Stamm und haben kein -te-.',
      sol: `„${v.inf}“ ist ein ${v.typ === 'stark' ? 'starkes' : v.typ === 'schwach' ? 'schwaches' : 'unregelmäßiges'} Verb: ${v.inf}, ${v.pt[2]}, ${v.pii}.${kurz ? ` Auch richtig ist „du ${kurz}“.` : ''}`,
      explain(given, res) {
        const l = slots[res.wrong[0]].label, en = given[given.length - 1];
        if (v.typ === 'stark' && /^t[e]/.test(en)) return `„${v.inf}“ ist ein starkes Verb. Es bekommt kein -te-, sondern einen anderen Vokal im Stamm.`;
        if (l === 'Stamm') return v.typ === 'schwach' ? 'Bei einem schwachen Verb bleibt der Stamm gleich.' : `Der Stamm „${given[0]}-“ gehört nicht zum Präteritum. Denke an den Vokalwechsel.`;
        if (v.typ !== 'stark' && !/^te/.test(en)) return `„${v.inf}“ braucht im Präteritum ein -te- vor der Personalendung.`;
        return `Die Endung passt nicht zu „${pr}“ (${PERSON[p - 1]}).`;
      },
    };
  }
  function grundform(R, fix) {
    const l = VERBEN.filter((x) => x.v.typ !== 'schwach'), e = eins(R, l, fix), p = R.pick([3, 6]), pr = p === 3 ? 'er' : 'sie';
    const form = [pr, e.v.pt[p - 1], e.v.pre].filter(Boolean).join(' ');
    const nah = l.filter((x) => x !== e && x.v.pt[2] !== e.v.pt[2] && (x.id[0] === e.id[0] || x.id.length === e.id.length)).map((x) => x.id);
    return {
      type: 'choice', k: 'infinitiv', id: idOf(e), q: `Wie heißt der Infinitiv von „${form}“?`, options: [e.id].concat(R.sample(nah, 3)), a: e.id,
      tip: 'Sage die Form im Präsens: Heute … er? Dann findest du den Infinitiv leichter.',
      sol: `${e.v.inf}, ${e.v.pt[2]}${e.v.pre ? ' ' + e.v.pre : ''}, ${e.v.pii}.`,
      explain: (given) => { const g = verbVon(given); return `Das Präteritum von „${given}“ ist „${pr} ${g.pt[p - 1]}${g.pre ? ' ' + g.pre : ''}“.`; },
    };
  }
  function tempusKoerbe(R) {
    const kb = R.pick([['Perfekt', 'Plusquamperfekt', 'Futur I'], ['Präteritum', 'Perfekt', 'Plusquamperfekt'], ['Präsens', 'Präteritum', 'Plusquamperfekt']]);
    const l = R.sample(ALLEIN.filter((x) => x.v.aux !== 'b'), 6), a = {}, worte = [], t = {};
    l.forEach((e, i) => {
      const te = kb[i % 3], p = R.int(1, 6), fo = verbform(e.v, te, p);
      if (!fo) return;
      const text = [R.pick(PRONOMEN[p - 1]), fo.fin, fo.ende].filter(Boolean).join(' ');
      worte.push({ v: 'f' + i, text }); a['f' + i] = te; t['f' + i] = text;
    });
    if (worte.length < 6) return null;
    return {
      type: 'd5-wort-koerbe', k: 'tempuskorb', q: 'Welches Tempus? Ordne die Verbformen zu.', worte: R.shuffle(worte), koerbe: kb, a, tip: TIPP_TEMPUS,
      sol: kb.map((x) => BAU[x]).join(' '),
      explain: (given, res) => `„${t[res.wrong[0]]}“ liegt falsch: Es ist kein ${given[res.wrong[0]] || 'solches Tempus'}. ${BAU[given[res.wrong[0]]] || TIPP_TEMPUS}`,
    };
  }
  /** falsche Partizipien */
  function falschePartizipien(v, p) {
    const basis = v.pre ? v.inf.slice(v.pre.length) : v.inf, st = basis.replace(/en$|n$/, '');
    const ge = v.kind ? '' : 'ge';
    return uniq([v.inf, v.pre + (v.pt[p - 1] || v.pt[2]), v.pre + ge + st + 't', v.pre + 'ge' + st + 't', v.pre + 'ge' + st + 'en', v.pre + st + 't']).filter((x) => x && x !== v.pii && x !== v.pre + 'geet');
  }
  function luecke(R, fix) {
    const s = szene(R, fix), t = R.pick(['Perfekt', 'Plusquamperfekt', 'Plusquamperfekt']), fo = verbform(s.v, t, s.p), i = s.p - 1;
    if (!fo) return null;
    const hv = uniq([HABEN.pr[i], HABEN.pt[i], SEIN.pr[i], SEIN.pt[i]]);
    const hilf = s.v.aux === 's' ? 'sein' : 'haben';
    return {
      type: 'cloze', k: 'luecke-' + t, id: idOf(s.e), q: `Setze „${s.v.inf}“ ins ${t}.`, text: cap([s.subj, '[[0]]', s.rest, '[[1]]'].filter(Boolean).join(' ')) + '.',
      gaps: [{ a: fo.fin, options: R.shuffle(hv) }, { a: s.v.pii, options: R.shuffle([s.v.pii].concat(R.sample(falschePartizipien(s.v, s.p), 3))) }],
      tip: `${BAU[t]} Verben der Bewegung zu einem Ziel und der Veränderung bilden es meist mit „sein“.`,
      sol: `${s.v.inf}: mit „${hilf}“, Partizip II „${s.v.pii}“. ${BAU[t]}`,
      explain(given, res) {
        if (res.wrong[0] === 0) {
          const g = given[0], hab = HABEN.pr[i] === g || HABEN.pt[i] === g, zeit = HABEN.pr[i] === g || SEIN.pr[i] === g ? 'Perfekt' : 'Plusquamperfekt';
          return hab !== (hilf === 'haben') ? `„${s.v.inf}“ bildet die zusammengesetzten Tempora nicht mit „${hab ? 'haben' : 'sein'}“.` : `„${g}“ gehört zum ${zeit}. Gefragt ist das ${t}.`;
        }
        return `„${given[1]}“ ist nicht das Partizip II von „${s.v.inf}“.`;
      },
    };
  }
  /** Satz in ein anderes Tempus setzen: Hilfsverb und Verbform wählen */
  function umformen(R, fix, trennbar) {
    const s = szene(R, fix, (e) => (trennbar ? !!e.v.pre : !e.v.pre)), i = s.p - 1;
    const ziel = R.pick(trennbar ? ['Plusquamperfekt', 'Plusquamperfekt', 'Perfekt', 'Präteritum'] : ['Plusquamperfekt', 'Perfekt', 'Futur I']);
    const von = R.pick(ziel === 'Präteritum' ? ['Präsens', 'Perfekt'] : ['Präsens', 'Präteritum']);
    const f1 = verbform(s.v, von, s.p), f2 = verbform(s.v, ziel, s.p);
    if (!f1 || !f2 || !f2.ende) return null;
    const hv = ziel === 'Präteritum' ? uniq([f2.fin, s.v.pr[i], HABEN.pt[i], WERDEN.pr[i], SEIN.pt[i]].filter(Boolean)).slice(0, 4) : uniq([f2.fin].concat(R.shuffle([HABEN.pr[i], HABEN.pt[i], SEIN.pr[i], SEIN.pt[i], WERDEN.pr[i]]))).slice(0, 4);
    const wf = uniq([f2.ende].concat(ziel === 'Präteritum' ? [s.v.pii, s.v.inf] : [ziel === 'Futur I' ? s.v.pii : s.v.inf].concat(R.shuffle(falschePartizipien(s.v, s.p))))).slice(0, ziel === 'Präteritum' ? 3 : 4);
    if (wf.length < 2) return null;
    return {
      type: 'd5-wort-teile', k: 'umformen-' + ziel, id: idOf(s.e), q: `Setze den Satz ins ${ziel}:\n„${satzVerb(s.subj, f1, s.rest)}“`, muster: cap([s.subj, '{0}', s.rest, '{1}'].filter(Boolean).join(' ')) + '.', a: [f2.fin, f2.ende],
      slots: [{ label: 'gebeugtes Verb', opts: R.shuffle(hv) }, { label: 'am Satzende', opts: R.shuffle(wf) }],
      tip: BAU[ziel], sol: `${BAU[ziel]} ${s.v.inf}, ${s.v.pt[2]}${s.v.pre ? ' ' + s.v.pre : ''}, ${s.v.aux === 's' ? 'ist' : 'hat'} ${s.v.pii}.`,
      explain(given) {
        const [g, w] = given;
        if (g === f2.fin) return `Das gebeugte Verb stimmt. „${w}“ passt aber nicht dazu. ${BAU[ziel]}`;
        const hab = [HABEN.pr[i], HABEN.pt[i]].includes(g), sei = [SEIN.pr[i], SEIN.pt[i]].includes(g);
        if (g === WERDEN.pr[i]) return `Mit „${g}“ bildet man das Futur I. Gefragt ist das ${ziel}.`;
        if (ziel === 'Präteritum' || ziel === 'Futur I') return `„${g}“ passt nicht zum ${ziel}. ${BAU[ziel]}`;
        if ((hab && s.v.aux === 's') || (sei && s.v.aux !== 's')) return `„${s.v.inf}“ braucht das andere Hilfsverb: ${s.v.aux === 's' ? 'sein' : 'haben'}.`;
        return `Mit „${g}“ entsteht das ${ziel === 'Perfekt' ? 'Plusquamperfekt' : 'Perfekt'}. Gefragt ist das ${ziel}.`;
      },
    };
  }
  /** Zeitenfolge: Plusquamperfekt im nachdem-Satz, Präteritum im Hauptsatz */
  function nachdem(R, fix) {
    const e = eins(R, D.nachdem, fix), v1 = verbVon(e.v1), v2 = verbVon(e.v2), hs = R.chance(0.35);
    const p1 = verbform(v1, 'Plusquamperfekt', e.p1), p0 = verbform(v1, 'Perfekt', e.p1), g1 = verbform(v1, 'Präsens', e.p1), h = verbform(v2, 'Präteritum', e.p2), h0 = verbform(v2, 'Präsens', e.p2);
    if (!p1 || !g1 || !h || !h0) return null;
    const ns = `${p1.ende} ${p1.fin}`, ende = [e.r2, h.ende].filter(Boolean).join(' ');
    // „sie“ kann Singular und Plural sein: „feierte sie“ und „feierten sie“ wären beide richtig. Dann steht die ihr-Form als falsche Person zur Wahl.
    const andere = e.s2 === 'sie' ? v2.pt[4] : e.p2 > 3 ? v2.pt[2] : v2.pt[5];
    const text = hs ? `Nachdem ${e.s1} ${e.r1} ${ns}, [[0]] ${e.s2}${ende ? ' ' + ende : ''}.` : `Nachdem ${e.s1} ${e.r1} [[0]], ${h.fin} ${e.s2}${ende ? ' ' + ende : ''}.`;
    const richtig = hs ? h.fin : ns;
    const opts = hs ? uniq([h.fin, h0.fin, andere, 'wird']).slice(0, 4) : [ns, `${p0.ende} ${p0.fin}`, (v1.pre || '') + g1.fin, `${v1.inf} ${WERDEN.pr[e.p1 - 1]}`];
    return {
      type: 'cloze', k: 'nachdem' + (hs ? '-hs' : ''), id: idOf(e), q: `Was passt in die Lücke? (${hs ? v2.inf : v1.inf})`, text, gaps: [{ a: richtig, options: R.shuffle(opts) }],
      tip: hs ? 'Im nachdem-Satz steht das Plusquamperfekt. Das spätere Geschehen wird im Präteritum erzählt.' : 'Was zuerst geschah, steht eine Zeitstufe früher: Erzählt der Hauptsatz im Präteritum, braucht der nachdem-Satz das Plusquamperfekt.',
      sol: 'Zuerst geschieht, was im nachdem-Satz steht: Plusquamperfekt. Danach folgt der Hauptsatz: Präteritum.',
      explain(given) {
        const g = given[0];
        if (hs) return g === andere ? `Das Tempus stimmt, aber die Endung passt nicht zu „${e.s2}“.` : 'Der nachdem-Satz steht im Plusquamperfekt. Dazu gehört im Hauptsatz das Präteritum.';
        if (g === `${p0.ende} ${p0.fin}`) return 'Das ist das Perfekt. Es passt nur, wenn der Hauptsatz im Präsens steht.';
        return `Der Hauptsatz steht im Präteritum („${h.fin}“). Was vorher geschah, muss noch weiter zurückliegen.`;
      },
    };
  }
  const bestimmt = (p, t) => `${PERSON[p - 1]} ${t}`;
  function bestimmung(R, fix) {
    const e = eins(R, ALLEIN.filter((x) => x.v.aux !== 'b'), fix), p = R.int(1, 6), t = R.pick(TEMPUS.slice(1)), fo = verbform(e.v, t, p);
    if (!fo) return null;
    const pr = R.pick(PRONOMEN[p - 1]), form = [pr, fo.fin, fo.ende].filter(Boolean).join(' ');
    const p2 = p <= 3 ? p + 3 : p - 3, p3 = (p % 6) + 1, t2 = { Präteritum: 'Perfekt', Perfekt: 'Plusquamperfekt', Plusquamperfekt: 'Perfekt', 'Futur I': 'Präsens' }[t];
    const opts = [bestimmt(p, t), bestimmt(p2, t), bestimmt(p, t2), bestimmt(p3, t2)];
    return {
      type: 'd5-wort-wahl', k: 'bestimmung', id: idOf(e), q: 'Bestimme die Verbform vollständig.', satz: `[${form}]`, options: opts, a: opts[0],
      tip: 'Gehe der Reihe nach vor: erst die Person, dann Singular oder Plural, dann das Tempus.',
      sol: `Infinitiv „${e.v.inf}“. ${BAU[t]}`,
      explain: (given) => (String(given).endsWith(' ' + t) ? 'Das Tempus stimmt. Prüfe Person und Numerus am Pronomen und an der Endung.' : `Das Tempus stimmt nicht. ${BAU[TEMPUS.find((x) => String(given).endsWith(' ' + x))]}`),
    };
  }
  function formTippen(R, fix) {
    const e = eins(R, ALLEIN.filter((x) => x.v.aux !== 'b'), fix), p = R.int(1, 6), t = R.pick(['Präteritum', 'Perfekt', 'Plusquamperfekt', 'Plusquamperfekt', 'Futur I']), fo = verbform(e.v, t, p);
    if (!fo || (/erfekt/.test(t) && ZWEIFACH.test(e.v.inf))) return null;
    const kurz = kurzForm(e.v, t, p), form = (fin) => [fin, fo.ende].filter(Boolean).join(' ');
    const mitPron = (kern) => [PRONOMEN[p - 1][0] + ' ' + kern].concat(PRONOMEN[p - 1].map((x) => x + ' ' + kern), PRONOMEN[p - 1].length > 1 ? ['er/sie/es ', 'er, sie, es ', 'er / sie / es ', 'er sie es ', 'er, sie oder es '].map((x) => x + kern) : [], [kern]);
    const a = uniq(mitPron(form(fo.fin)).concat(kurz ? mitPron(form(kurz)) : []));
    return {
      type: 'cloze', k: 'tippen-' + t, id: idOf(e), q: `Bilde die Verbform mit Pronomen:\n${bestimmt(p, t)} von „${e.v.inf}“`, text: '[[0]]', gaps: [{ a, typed: true }], tip: BAU[t],
      sol: `${e.v.inf}, ${e.v.pt[2]}${e.v.pre ? ' ' + e.v.pre : ''}, ${e.v.aux === 's' ? 'ist' : 'hat'} ${e.v.pii}. ${BAU[t]}`,
      explain(given) {
        // „er, sie, es …“ (Schreibweise im Heft) und „er/sie/es …“ wie ein einzelnes Pronomen behandeln
        const g = String(given[0]).trim().toLocaleLowerCase('de').replace(/\s+/g, ' ').replace(/^er[ ,/]+sie([ ,/]+|,? oder )es(?= )/, 'er');
        const ohne = g.replace(/^(ich|du|er|sie|es|wir|ihr) /, '');
        if (ohne !== g && [form(fo.fin)].concat(kurz ? [form(kurz)] : []).some((x) => x.toLocaleLowerCase('de') === ohne)) return `Die Verbform stimmt, aber das Pronomen passt nicht zur ${PERSON[p - 1]}.`;
        for (const x of TEMPUS) if (x !== t) { const f = verbform(e.v, x, p); if (f && [f.fin, f.ende].filter(Boolean).join(' ').toLocaleLowerCase('de') === ohne) return `Das ist das ${x}. Gefragt ist das ${t}.`; }
        for (let q = 1; q <= 6; q++) if (q !== p) { const f = verbform(e.v, t, q); if (f && g.endsWith([f.fin, f.ende].filter(Boolean).join(' ').toLocaleLowerCase('de'))) return `Das Tempus stimmt, aber gefragt ist die ${PERSON[p - 1]}.`; }
        if (fo.ende && !g.includes(fo.ende.toLocaleLowerCase('de'))) return t === 'Futur I' ? 'Am Ende muss der Infinitiv stehen.' : t === 'Präteritum' ? 'Bei diesem Verb steht der erste Teil am Ende.' : 'Das Partizip II stimmt noch nicht.';
        return t === 'Präteritum' ? 'Die Form des Präteritums stimmt noch nicht. Wird der Vokal im Stamm verändert?' : 'Prüfe das Hilfsverb.';
      },
    };
  }
  function genVerben(lv, R, fix) {
    const x = R.chance(0.6);
    if (lv === 1) return x ? person(R, fix, ['Präsens', 'Präteritum']) : praesensBau(R, fix);
    if (lv === 2) return x ? tempus(R, fix, ['Präsens', 'Präteritum', 'Perfekt', 'Futur I']) : person(R, fix, ['Perfekt', 'Futur I']);
    if (lv === 3) return x ? praeteritumBau(R, fix) : grundform(R, fix);
    if (lv === 4) return x ? tempus(R, fix, TEMPUS) : tempusKoerbe(R);
    if (lv === 5) return luecke(R, fix);
    if (lv === 6) return umformen(R, fix, false);
    if (lv === 7) return x ? nachdem(R, fix) : umformen(R, fix, true);
    return x ? formTippen(R, fix) : bestimmung(R, fix);
  }

  /* ======================= Fertigkeit 4: Konjunktion und Subjunktion ======================= */
  const ns = (w, s, v, r) => `${w} ${[s, r, v].filter(Boolean).join(' ')}`; // Verb am Ende
  const hs2 = (w, s, v, r) => `${w} ${[s, v, r].filter(Boolean).join(' ')}`; // Verb an zweiter Stelle
  const LOGIK = {
    aber: 'nennt einen Gegensatz', doch: 'nennt einen Gegensatz', denn: 'nennt einen Grund', und: 'zählt auf', oder: 'nennt eine andere Möglichkeit', sondern: 'berichtigt etwas nach „nicht“ oder „kein“',
    weil: 'nennt einen Grund', obwohl: 'nennt einen Gegengrund, der nichts ändert', damit: 'nennt ein Ziel', dass: 'leitet den Inhalt ein (was jemand glaubt, sagt, hofft)', ob: 'leitet eine Frage ein, auf die man ja oder nein antwortet',
    nachdem: 'sagt, was vorher geschah', bevor: 'sagt, was danach geschieht', falls: 'nennt eine Bedingung', wenn: 'nennt eine Bedingung oder einen wiederholten Zeitpunkt', sobald: 'nennt den Zeitpunkt, ab dem etwas geschieht', als: 'nennt einen einmaligen Zeitpunkt in der Vergangenheit',
    während: 'nennt etwas Gleichzeitiges', seit: 'nennt den Anfang eines Zeitraums', bis: 'nennt das Ende eines Zeitraums',
  };
  W.LOGIK = LOGIK;
  function findeBinde(R, fix) {
    const s = eins(R, D.saetze.filter((x) => x.set === 3), fix);
    const a = s.tok.map((x, i) => (/[KS]/.test(x.c) ? String(i) : null)).filter((x) => x !== null);
    return {
      type: 'd5-wort-tippen', art: 'satz', k: 'finden', id: idOf(s), q: 'Welche Wörter verbinden hier? Tippe jede Konjunktion und jede Subjunktion an.', tokens: s.tok.map((x) => ({ w: x.w, p: x.p })), a, zeig: s.tok.map(klein),
      tip: 'Verbindungswörter stehen zwischen zwei Teilen (und, aber, denn …) oder ganz vorn im Nebensatz (weil, wenn, obwohl …).',
      sol: a.map((i) => { const x = s.tok[Number(i)], w = low(x.w); return `„${w}“ ist eine ${WA[x.c].name} und ${LOGIK[w]}.`; }).join(' '),
      say: 'Tippe jede Konjunktion und jede Subjunktion an. ' + satzText(s),
      explain: (given, res) => (res.wrong.length ? warum(klein(s.tok[Number(res.wrong[0])], Number(res.wrong[0])), s.tok[Number(res.wrong[0])].c) : 'Es fehlt noch ein Verbindungswort. Schau auch auf den Satzanfang und auf Aufzählungen.'),
    };
  }
  const passtSay = (satz) => 'Welches Wort passt? ' + satz.replace('___', 'Lücke');
  function passtK(R, fix) {
    const alle = D.neben.concat(D.grund.map((g) => ({ id: g.id, vorn: g.hs, w: 'denn', hinten: hs2('', g.s, g.v, g.r).trim() + '.', no: ['oder', 'sondern', 'ob'] })));
    const w0 = R.pick(['aber', 'oder', 'sondern', 'und', 'denn', 'denn']);
    const e = eins(R, fix && fix.id ? alle : alle.filter((x) => x.w === w0), fix);
    const satz = `${e.vorn}${D.komma(e.w)} ___ ${e.hinten}`;
    return {
      type: 'd5-wort-wahl', k: 'passt-K', id: idOf(e), q: 'Welches Verbindungswort passt in den Satz?', satz, options: [e.w].concat(e.no), a: e.w,
      tip: 'Lies beide Teile und vergleiche: Grund? Gegensatz? Andere Möglichkeit? Berichtigung? Einfach das Nächste?',
      sol: `„${e.w}“ ist eine Konjunktion und ${LOGIK[e.w]}.`, say: passtSay(satz),
      explain: (given) => (['ob', 'dass', 'weil'].includes(given) ? `Nach „${given}“ käme ein Nebensatz mit dem gebeugten Verb am Ende. Das ist hier nicht so.` : `„${given}“ ${LOGIK[given]}. Das passt hier nicht.`),
    };
  }
  function passtS(R, fix) {
    const alle = D.unter.concat(D.grund.map((g) => ({ id: g.id, hs: g.hs, w: 'weil', s: g.s, v: g.v, r: g.r, no: ['obwohl', 'ob', 'dass'] })));
    const e = eins(R, alle, fix), satz = `${e.hs}, ${ns('___', e.s, e.v, e.r)}.`;
    return {
      type: 'd5-wort-wahl', k: 'passt-S', id: idOf(e), q: 'Welche Subjunktion passt in den Satz?', satz, options: [e.w].concat(e.no), a: e.w,
      tip: 'Frage nach dem Zusammenhang: Grund, Gegengrund, Ziel, Bedingung, Zeit, Inhalt oder Ja-nein-Frage?',
      sol: `„${e.w}“ ${LOGIK[e.w]}.`, say: passtSay(satz),
      explain: (given) => `„${given}“ ${LOGIK[given]}. Das passt hier nicht.`,
    };
  }
  function artZeilen(R, fix, klassen, n) {
    const l = einige(R, D.dreierlei.filter((x) => klassen.includes(x.c)), n, fix);
    if (uniq(l.map((x) => x.c)).length < Math.min(klassen.length, n - 1, 2)) return null;
    const a = {};
    l.forEach((x, i) => { a['s' + i] = WA[x.c].name; });
    const GRUND = { F: 'Danach kommt nur eine Nomengruppe ohne eigenes gebeugtes Verb.', S: 'Es leitet einen Nebensatz ein: Das gebeugte Verb steht am Ende.', K: 'Es verbindet Gleichrangiges: Danach steht das Verb nicht am Ende.' };
    return {
      type: 'match', k: 'art-' + klassen.join(''), id: idOf(l), q: `${klassen.map((c) => WA[c].name).join(', ').replace(/, ([^,]*)$/, ' oder $1')}? Bestimme das Wort in GROSSBUCHSTABEN.`,
      left: l.map((x, i) => ({ v: 's' + i, text: x.text })), right: klassen.map((c) => WA[c].name), a, reuse: true,
      tip: klassen.includes('F') ? 'Kommt nach dem Wort nur eine Nomengruppe? Oder ein ganzer Satz? Und wo steht dort das gebeugte Verb?' : 'Suche das gebeugte Verb nach dem Verbindungswort: Steht es am Ende, ist es ein Nebensatz.',
      sol: klassen.map((c) => `${WA[c].name}: ${{ F: 'vor einer Nomengruppe', S: 'gebeugtes Verb am Ende', K: 'Verb nicht am Ende' }[c]}.`).join(' '),
      explain: (given, res) => { const x = l[Number(res.wrong[0].slice(1))]; return `„${x.text}“ ${GRUND[x.c]}`; },
    };
  }
  /** Beide Sätze stehen da; das Kind legt den zweiten Teil in die richtige Reihenfolge. Nur Pronomen als Subjekt: sonst wären mehrere Stellungen möglich.
      Ohne „damit“: Es kann auch Adverb sein (…, damit findet er den Schatz). Ohne „dass“ und „ob“: Ihr Hauptsatz ist allein unvollständig (Oma möchte wissen.). */
  const PRON_S = /^(ich|du|er|sie|es|wir|ihr)$/;
  const LEGBAR = D.grund.map((g) => ({ id: g.id, hs: g.hs, s: g.s, v: g.v, r: g.r, w: null })).concat(D.unter.map((g) => ({ id: g.id, hs: g.hs, s: g.s, v: g.v, r: g.r, w: g.w }))).filter((g) => PRON_S.test(g.s) && g.r && !/^(damit|dass|ob)$/.test(g.w || ''));
  function legen(R, fix, umbau) {
    const e = eins(R, umbau ? LEGBAR.filter((x) => !x.w) : LEGBAR, fix), w = e.w || (R.chance(0.5) ? 'weil' : 'denn'), sub = w !== 'denn';
    const a = sub ? [w, e.s, e.r, e.v] : [w, e.s, e.v, e.r];
    const andere = w === 'weil' ? hs2('denn', e.s, e.v, e.r) : ns('weil', e.s, e.v, e.r);
    return {
      type: 'order', k: umbau ? 'umbau' : 'legen', id: idOf(e), q: umbau ? `Sage es mit „${w}“:\n„${e.hs}, ${andere}.“\n${e.hs}, …` : `Verbinde mit „${w}“:\n„${e.hs}. ${cap(hs2('', e.s, e.v, e.r).trim())}.“\n${e.hs}, …`,
      items: R.shuffle(a), a, sep: ' ',
      alt: sub ? [] : [[w, e.r, e.v, e.s]], // „denn Fieber habe ich“ ist auch ein richtiger Hauptsatz
      tip: 'Überlege zuerst: Kommt ein Hauptsatz oder ein Nebensatz? Davon hängt der Platz des gebeugten Verbs ab.',
      sol: sub ? `„${w}“ ist eine Subjunktion: Das gebeugte Verb „${e.v}“ steht am Ende des Nebensatzes.` : `„denn“ ist eine Konjunktion: Es folgt ein Hauptsatz, das gebeugte Verb „${e.v}“ steht nach dem Subjekt.`,
      explain(given) {
        if (given[0] !== w) return `Der zweite Teil beginnt mit dem Verbindungswort „${w}“.`;
        const p = given.indexOf(e.v);
        if (sub && p !== 3) return `„${w}“ leitet einen Nebensatz ein. Wohin gehört dort das gebeugte Verb?`;
        if (!sub && p === 3) return 'Nach „denn“ steht ein Hauptsatz. Das gebeugte Verb darf nicht ans Ende.';
        return 'Das Subjekt steht hier gleich nach dem Verbindungswort.';
      },
    };
  }
  /** Eine Verbindung, drei Wortstellungen */
  function stellung(R, fix) {
    const alle = D.grund.map((g) => Object.assign({ w: null }, g)).concat(D.unter).filter((g) => g.w !== 'damit');
    const e = eins(R, alle, fix), w = e.w || (R.chance(0.5) ? 'weil' : 'denn'), sub = w !== 'denn';
    const s = [ns(w, e.s, e.v, e.r), hs2(w, e.s, e.v, e.r), `${w} ${[e.v, e.s, e.r].join(' ')}`].map((x) => `${e.hs}, ${x}.`);
    const a = sub ? s[0] : s[1];
    return {
      type: 'choice', k: 'stellung', id: idOf(e), q: `Welcher Satz mit „${w}“ ist richtig gebaut?`, options: s, a,
      tip: 'Achte nur auf das gebeugte Verb. Im Nebensatz steht es am Ende, im Hauptsatz an der zweiten Stelle nach dem Subjekt.',
      sol: sub ? `„${w}“ ist eine Subjunktion, „${e.v}“ steht am Ende.` : `„denn“ ist eine Konjunktion, „${e.v}“ steht direkt nach dem Subjekt.`,
      explain: (given) => (given === s[2] ? 'Das gebeugte Verb darf hier nicht direkt nach dem Verbindungswort stehen.' : sub ? `Nach der Subjunktion „${w}“ gehört das gebeugte Verb ans Ende.` : 'Nach „denn“ kommt ein Hauptsatz, das gebeugte Verb steht nicht am Ende.'),
    };
  }
  /** Vier Verbindungen, genau eine richtig gebaut */
  function einRichtiger(R, fix) {
    const alle = D.grund.map((g) => Object.assign({ w: null }, g)).concat(D.unter).filter((g) => g.r);
    const l = einige(R, alle, 4, fix);
    const w = l.map((e) => e.w || (R.chance(0.5) ? 'weil' : 'denn'));
    const gut = (e, i) => (w[i] === 'denn' ? hs2 : ns)(w[i], e.s, e.v, e.r), falsch = (e, i) => (w[i] === 'denn' ? ns : hs2)(w[i], e.s, e.v, e.r);
    const opt = l.map((e, i) => `${e.hs}, ${i ? falsch(e, i) : gut(e, i)}.`);
    return {
      type: 'choice', k: 'ein-richtiger', id: idOf(l), q: 'Nur in einem Satz steht das gebeugte Verb an der richtigen Stelle. In welchem?', options: opt, a: opt[0],
      tip: 'Prüfe jeden Satz: Nach „denn“ kommt ein Hauptsatz. Alle anderen Verbindungswörter hier leiten Nebensätze ein.',
      sol: w[0] === 'denn' ? `Nach „denn“ folgt ein Hauptsatz mit „${l[0].v}“ nach dem Subjekt.` : `Nach „${w[0]}“ folgt ein Nebensatz mit „${l[0].v}“ am Ende.`,
      explain: (given) => { const i = opt.indexOf(given); return w[i] === 'denn' ? 'Nach „denn“ steht ein Hauptsatz. Dort darf das gebeugte Verb nicht am Ende stehen.' : `„${w[i]}“ leitet einen Nebensatz ein. Das gebeugte Verb „${l[i].v}“ gehört ans Ende.`; },
    };
  }
  const teileText = (text) => { const woerter = []; const roh = text.replace(/\{([^}]+)\}/g, (m, w) => { woerter.push(w); return `\u0001${woerter.length - 1}\u0001`; }); return { woerter, roh }; };
  W.teileText = teileText;
  function geschichte(R, fix) {
    const e = eins(R, D.geschichten, fix), { woerter, roh } = teileText(e.text), n = R.chance(0.4) ? 4 : 3;
    const weg = R.sample(woerter.map((_, i) => i), n).sort((a, b) => a - b);
    const text = roh.replace(/\u0001(\d)\u0001/g, (m, i) => (weg.includes(Number(i)) ? `[[${weg.indexOf(Number(i))}]]` : woerter[Number(i)]));
    const bank = weg.map((i) => woerter[i]); // am Satzanfang groß: so bleibt der Text richtig geschrieben
    // ein einziges großgeschriebenes Wort würde seine Lücke verraten: dann kommt eins dazu, das vor einem Nebensatz mit folgendem Hauptsatz nie steht
    const gross = bank.some((w) => w !== low(w)), extra = R.pick(['Denn', 'Dass', 'Ob'].filter((w) => !woerter.some((x) => low(x) === low(w))));
    return {
      type: 'cloze', k: 'geschichte', id: idOf(e), q: 'Setze die Verbindungswörter ein. ' + (gross ? 'Ein Wort bleibt übrig.' : 'Jedes passt genau einmal.'), text, bank: R.shuffle(gross ? bank.concat(extra) : bank), gaps: bank.map((w) => ({ a: w })),
      tip: 'Schau in jedem Teil nach dem gebeugten Verb: Steht es am Ende, brauchst du eine Subjunktion. Prüfe dann den Sinn.',
      sol: bank.map((w) => `„${low(w)}“ ${LOGIK[low(w)]}.`).join(' '),
      explain(given, res) {
        const i = res.wrong[0], g = low(given[i]), w = low(bank[i]);
        if ((given[i] === g) !== (bank[i] === w)) return bank[i] === w ? `„${given[i]}“ ist großgeschrieben. In dieser Lücke geht der Satz aber weiter.` : `In dieser Lücke beginnt ein Satz. „${given[i]}“ ist aber kleingeschrieben.`;
        if (D.bindeArt[g] !== D.bindeArt[w]) return D.bindeArt[w] === 'S' ? `Wo „${g}“ jetzt steht, folgt ein Nebensatz mit dem Verb am Ende. „${g}“ ist aber eine Konjunktion.` : `Wo „${g}“ jetzt steht, folgt kein Nebensatz. „${g}“ ist aber eine Subjunktion.`;
        return `„${g}“ ${LOGIK[g]}. Das passt dort nicht.`;
      },
    };
  }
  function geschichteArt(R, fix) {
    const e = eins(R, D.geschichten, fix), { woerter, roh } = teileText(e.text), a = {}, w0 = {};
    const worte = woerter.map((w, i) => ({ v: 'w' + i, text: low(w) }));
    worte.forEach((x) => { a[x.v] = WA[D.bindeArt[x.text]].name; w0[x.v] = x.text; });
    if (uniq(Object.values(a)).length < 2) return null;
    const satz = roh.replace(/\u0001(\d)\u0001/g, (m, i) => `[${woerter[Number(i)]}]`);
    return {
      type: 'd5-wort-koerbe', k: 'geschichte-art', id: idOf(e), q: 'Konjunktion oder Subjunktion? Prüfe jedes markierte Wort im Text.', satz, worte: R.shuffle(worte), koerbe: ['Konjunktion', 'Subjunktion'], a,
      tip: 'Suche nach jedem markierten Wort das gebeugte Verb. Steht es am Ende des Teilsatzes, ist das Wort eine Subjunktion.',
      sol: worte.map((x) => `${x.text}: ${a[x.v]}`).join(', ') + '.', say: 'Konjunktion oder Subjunktion? ' + satz.replace(/[[\]]/g, ''),
      explain: (given, res) => warum(w0[res.wrong[0]], D.bindeArt[w0[res.wrong[0]]]),
    };
  }
  function genBinde(lv, R, fix) {
    const x = R.chance(0.6);
    if (lv === 1) return findeBinde(R, fix);
    if (lv === 2) return passtK(R, fix);
    if (lv === 3) return passtS(R, fix);
    if (lv === 4) return artZeilen(R, fix, ['K', 'S'], 3);
    if (lv === 5) return x ? stellung(R, fix) : legen(R, fix, false);
    if (lv === 6) return artZeilen(R, fix, ['F', 'K', 'S'], 3);
    if (lv === 7) return x ? einRichtiger(R, fix) : legen(R, fix, true);
    return R.chance(0.7) ? geschichte(R, fix) : geschichteArt(R, fix);
  }

  /* ======================= Fertigkeit 5: Wortbildung und Wortfamilie ======================= */
  const kleinesNomen = (x) => x.split(' ');
  function kompositum(R, fix) {
    const e = eins(R, D.komposita, fix), [ga, gw] = kleinesNomen(e.grund), [ba, bw] = kleinesNomen(e.best);
    return {
      type: 'd5-wort-wahl', k: 'kompositum', id: idOf(e), q: `${e.best} + ${e.grund}: Welcher Artikel gehört zum neuen Wort?`, satz: `___ ${e.wort}`, options: ['der', 'die', 'das'], shuffle: false, a: ga,
      tip: 'Das letzte Wort ist das Grundwort. Es bestimmt, was gemeint ist, und auch das Genus.',
      sol: `Das Grundwort ist „${gw}“ (${e.grund}), also heißt es „${ga} ${e.wort}“.`,
      explain: (given) => (given === ba ? `„${given}“ gehört zu „${bw}“. Das ist nur das Bestimmungswort.` : `Weder „${bw}“ noch „${gw}“ hat den Artikel „${given}“.`),
    };
  }
  function reihenfolge(R, fix) {
    const e = eins(R, D.reihenfolge, fix), rest = R.sample(D.reihenfolge.filter((x) => x.a !== e.a && x.a !== e.b), 2).map((x) => x.a);
    return {
      type: 'choice', k: 'reihenfolge', id: idOf(e), q: `Wie heißt ${e.text}?`, options: uniq([e.a, e.b].concat(rest)), a: e.a,
      tip: 'Hinten steht immer, was es ist. Vorn steht, was es näher bestimmt.',
      sol: `„${e.a}“: Der hintere Teil sagt, was es ist, der vordere beschreibt es genauer.`,
      explain: (given) => (given === e.b ? 'Die Teile stimmen, aber die Reihenfolge nicht: Das Grundwort gehört nach hinten.' : 'Dieses Wort bedeutet etwas anderes.'),
    };
  }
  /** Wortfamilien-Baum. falle: die Fremden klingen ähnlich */
  function baum(R, fix, falle) {
    const e = eins(R, D.familien, fix), n = R.int(3, 4), ja = R.sample(e.ja, n);
    const fremd = falle ? R.sample(e.nein, 7 - n) : R.sample(D.familien.filter((x) => x !== e), 7 - n).map((x) => R.pick(x.ja));
    const w = R.shuffle(ja.concat(fremd)), a = w.map((x, i) => (ja.includes(x) ? String(i) : null)).filter((x) => x !== null);
    return {
      type: 'd5-wort-tippen', art: 'baum', stamm: e.wort, k: falle ? 'baum-falle' : 'baum', id: idOf(e), q: `Welche Wörter gehören zur Wortfamilie „${e.wort}“? Tippe alle Blätter an, die an diesen Baum gehören.`, tokens: w.map((x) => ({ w: x })), a,
      tip: falle ? 'Ähnlicher Klang genügt nicht: Die Wörter müssen auch in der Bedeutung zusammenhängen. Der Vokal im Stamm darf sich ändern.' : 'Wörter einer Familie haben denselben Wortstamm. Er kann einen anderen Vokal haben.',
      sol: `Alle haben denselben Wortstamm wie „${e.wort}“ und eine verwandte Bedeutung: ${ja.join(', ')}.`,
      explain(given, res) {
        if (res.wrong.length) { const x = w[Number(res.wrong[0])]; return falle ? `„${x}“ klingt nur ähnlich. Mit „${e.wort}“ hat es in der Bedeutung nichts zu tun.` : `„${x}“ hat einen anderen Wortstamm als „${e.wort}“.`; }
        return 'Es fehlt noch mindestens ein Blatt. Denke daran, dass sich der Vokal im Stamm ändern kann.';
      },
    };
  }
  function praefix(R, fix) {
    const e = eins(R, D.praefixe, fix), voll = (p) => { const m = new RegExp('___(\\S+?)([.,!?]?)(\\s|$)').exec(e.text); const vorn = /^___/.test(e.text) ? cap(p) : p; return vorn + m[1]; };
    return {
      type: 'd5-wort-wahl', k: 'praefix', id: idOf(e), q: 'Welches Präfix passt?', satz: e.text, options: [e.a].concat(e.no).map((p) => ({ v: p, text: p + '-' })), a: e.a,
      tip: 'Setze jedes Präfix ein und sprich das ganze Verb. Gibt es das Wort, und passt es zum Satz?',
      sol: `Richtig ist „${voll(e.a)}“. Das Präfix ändert die Bedeutung des Verbs.`,
      explain: (given) => `Mit „${given}-“ entsteht „${voll(given)}“. Dieses Wort gibt es nicht, oder es bedeutet etwas anderes.`,
    };
  }
  /** wirkliche Nomen, die mit einem anderen Suffix aus demselben Stamm entstehen: nie als falsche Antwort anbieten */
  const ANDERE = new Set(['Landschaft', 'Hinderung', 'Bereitung', 'Freiung', 'Irrung', 'Irrnis', 'Meisterung', 'Wahrung', 'Schönung', 'Gesundung']);
  /** Schreibt das Kind den Artikel mit, zählt die Antwort auch: „das Nomen: die Freiheit“. art: richtige Artikel */
  const mitArtikel = (wort, art) => [wort].concat(...art.map((x) => [`${x} ${wort}`, `${cap(x)} ${wort}`]));
  const ohneArtikel = (g) => g.replace(/^(der|die|das|den|dem|des|ein|eine) (?=\S)/i, '');
  const NUR_WORT = 'Das Nomen stimmt, der Artikel davor nicht. Es genügt, wenn du nur das Nomen schreibst.';
  /** Genus der Nomen auf -nis: meist das, selten die */
  const genusVon = (e) => D.genusSuffix[e.suf] || (/^(Finsternis)$/.test(e.stamm + e.suf) ? 'die' : 'das');
  /** beim Schreiben ebenso richtig */
  const AUCH = { irren: ['Irrung', 'Irrnis'], hindern: ['Hinderung'], faul: ['Fäulnis'], gesund: ['Gesundung'], sauber: ['Säuberung'], krank: ['Erkrankung'], bereit: ['Bereitung'] };
  function suffixNomen(R, fix, tippen) {
    const e = eins(R, D.suffixNomen, fix), wort = e.stamm + e.suf, verb = /en$|n$/.test(e.von) && low(e.von) === e.von && !/^(schön|dunkel)$/.test(e.von);
    const alle = ['heit', 'keit', 'ung', 'schaft', 'nis', 'tum'].filter((x) => x !== e.suf && !ANDERE.has(e.stamm + x));
    const basis = { type: tippen ? 'cloze' : 'd5-wort-teile', k: 'suffix-nomen' + (tippen ? '-tippen' : ''), id: idOf(e),
      tip: verb ? 'Aus Verben entstehen Nomen oft mit -ung, manchmal mit -nis oder -tum.' : 'Nach -ig und -lich steht -keit. Personen, die zusammengehören, enden oft auf -schaft. Viele kurze Adjektive bekommen -heit.',
      sol: `${e.von} → ${genusVon(e)} ${wort}. Wörter mit diesem Suffix sind Nomen, man schreibt sie groß.` };
    if (tippen) return Object.assign(basis, { q: `Bilde ein Nomen mit einem Suffix (-heit, -keit, -ung, -schaft, -nis oder -tum) aus „${e.von}“.`, text: 'das Nomen: [[0]]', gaps: [{ a: mitArtikel(wort, [genusVon(e)]).concat(...(AUCH[e.von] || []).map((x) => mitArtikel(x, ['die']))), typed: true, caseSensitive: true }],
      explain: (given) => { const roh = String(given[0]).replace(/\s+/g, ' ').trim(), g = ohneArtikel(roh); if (g !== roh && [wort].concat(AUCH[e.von] || []).includes(g)) return NUR_WORT; if (g.toLocaleLowerCase('de') === wort.toLocaleLowerCase('de')) return 'Fast: Nomen schreibt man groß, den Rest klein.'; const s = ['heit', 'keit', 'ung', 'schaft', 'nis', 'tum'].find((x) => g.endsWith(x)); return s === e.suf ? 'Das Suffix stimmt, der Stamm noch nicht.' : s ? (g.startsWith(e.stamm) ? `Mit -${s} entsteht aus „${e.von}“ nicht das übliche Nomen. Probiere ein anderes Suffix.` : 'Beginne mit dem Stamm und hänge nur ein Suffix an.') : 'Es fehlt ein Suffix wie -heit, -keit, -ung, -schaft, -nis oder -tum.'; } });
    return Object.assign(basis, { wort: true, q: `Bilde aus „${e.von}“ ein${/ /.test(e.von) ? ' neues' : ''} Nomen. Welches Suffix passt?`, slots: [{ label: 'Suffix', opts: R.shuffle([e.suf].concat(R.sample(alle, 3))) }], muster: e.stamm + '{0}', a: [e.suf],
      explain: (given) => (e.suf === 'keit' && given[0] === 'heit' ? 'Nach -ig, -lich, -sam und oft nach -er steht nicht -heit.' : `„${e.stamm + given[0]}“ gibt es nicht.`) });
  }
  function bausteine(R, fix, n) {
    const l = einige(R, D.bausteine, n, fix), welche = R.pick([0, 1, 2]), NAME = ['jedes Präfix', 'jeden Wortstamm', 'jedes Suffix'];
    const tokens = [], a = [], zeig = [];
    l.forEach((x) => x.teile.forEach((s, i) => { if (i === welche) a.push(String(tokens.length)); tokens.push({ w: s, neu: i === 0 }); zeig.push(i === 0 ? s + '-' : i === 1 ? s : '-' + s); }));
    const art = (i) => i % 3;
    return {
      type: 'd5-wort-tippen', art: 'teile', k: 'bausteine-' + welche, id: idOf(l), q: `Tippe ${NAME[welche]} an.`, tokens, a, zeig,
      tip: 'Das Präfix steht vorn, das Suffix hinten. Der Wortstamm trägt die Bedeutung und steckt auch in verwandten Wörtern.',
      sol: l.map((x) => `${x.wort}: ${x.teile[0].toLocaleLowerCase('de')}- (Präfix), ${x.teile[1]} (Stamm), -${x.teile[2]} (Suffix)`).slice(0, 3).join('; ') + '.',
      say: `Tippe ${NAME[welche]} an.`,
      explain: (given, res) => (res.wrong.length ? `„${tokens[Number(res.wrong[0])].w}“ ist ${['ein Präfix: Es steht vor dem Wortstamm', 'der Wortstamm: Er trägt die Bedeutung', 'ein Suffix: Es steht nach dem Wortstamm'][art(Number(res.wrong[0]))]}.` : 'In jedem Wort gibt es genau einen solchen Baustein. Es fehlt noch etwas.'),
    };
  }
  function suffixAdj(R, fix) {
    const e = eins(R, D.suffixAdj, fix);
    return {
      type: 'd5-wort-teile', k: 'suffix-adjektiv', id: idOf(e), wort: true, q: `Wie heißt das Adjektiv? Gemeint ist: ${e.text}.`, slots: [{ label: 'Suffix', opts: R.shuffle([e.suf].concat(e.no)) }], muster: e.stamm + '{0}', a: [e.suf],
      tip: '-los heißt „ohne“, -bar heißt „so, dass man es tun kann“, -ig heißt oft „mit viel“ oder „voller“.',
      sol: `${e.text}: ${e.stamm + e.suf}.`,
      explain: (given) => { const w = e.stamm + given[0], s = D.suffixSinn[w]; return s ? `„${w}“ heißt ${s}. Gesucht ist: ${e.text}.` : given[0] === 'los' ? 'Das Suffix -los bedeutet „ohne“. Das ist hier nicht gemeint.' : given[0] === 'bar' ? 'Das Suffix -bar bedeutet „so, dass man es tun kann“. Das ist hier nicht gemeint.' : `„${w}“ passt nicht.`; },
    };
  }
  /** Ableitung (Stamm + Präfix/Suffix) gegen Zusammensetzung (zwei selbstständige Wörter) */
  function ableitung(R) {
    const zus = R.sample(D.komposita.map((x) => [x.wort, `aus „${kleinesNomen(x.best)[1]}“ und „${kleinesNomen(x.grund)[1]}“`]).concat(D.adjKomposita.map((x) => [x, 'aus zwei selbstständigen Wörtern'])), 3);
    const abl = R.sample(D.suffixNomen.map((x) => [x.stamm + x.suf, `-${x.suf}`]).concat(D.bausteine.map((x) => [x.wort, `${low(x.teile[0])}- und -${x.teile[2]}`])), 3);
    const a = {}, why = {};
    zus.forEach((x) => { a[x[0]] = 'Zusammensetzung'; why[x[0]] = `„${x[0]}“ besteht ${x[1]}: eine Zusammensetzung.`; });
    abl.forEach((x) => { a[x[0]] = 'Ableitung'; why[x[0]] = `In „${x[0]}“ steckt nur ein Wortstamm. ${x[1]} ${/ und /.test(x[1]) ? 'können' : 'kann'} nicht allein stehen: eine Ableitung.`; });
    return {
      type: 'd5-wort-koerbe', k: 'ableitung', q: 'Zusammensetzung oder Ableitung?', worte: R.shuffle(zus.concat(abl).map((x) => ({ v: x[0], text: x[0] }))), koerbe: ['Zusammensetzung', 'Ableitung'], a,
      tip: 'Zerlege das Wort. Können beide Teile allein stehen, ist es eine Zusammensetzung. Präfixe und Suffixe können das nicht.',
      sol: `${zus.map((x) => x[0]).join(', ')}: je zwei Wörter. ${abl.map((x) => x[0]).join(', ')}: ein Stamm mit Präfix oder Suffix.`,
      explain: (given, res) => why[res.wrong[0]],
    };
  }
  function ablaut(R, fix) {
    const e = eins(R, D.ablaut, fix);
    return {
      type: 'cloze', k: 'ablaut', id: idOf(e), q: `Bilde ein Nomen aus der Wortfamilie von „${e.verb}“ und schreibe es in die Lücke.`, text: e.text.replace('___', '[[0]]'), gaps: [{ a: e.a, typed: true, caseSensitive: true }],
      tip: 'Der Vokal im Stamm ändert sich oft. Denke an verwandte Formen, zum Beispiel an Präteritum und Partizip II.',
      sol: `Zu „${e.verb}“ gehört „${e.a[0]}“.`,
      explain(given) {
        const roh = String(given[0]).replace(/\s+/g, ' ').trim(), g = ohneArtikel(roh);
        if (g !== roh && e.a.includes(g)) return `Das Nomen stimmt. Schreibe nur „${g}“ in die Lücke: Vor der Lücke steht schon alles, was der Satz braucht.`;
        if (e.a.some((x) => x.toLocaleLowerCase('de') === g.toLocaleLowerCase('de'))) return 'Fast: Es ist ein Nomen, also schreibt man es am Anfang groß.';
        if (g.toLocaleLowerCase('de') === e.verb) return 'Das ist das Verb selbst. Gesucht ist ein anderes Wort aus derselben Familie, das genau in den Satz passt.';
        return 'Das passt noch nicht. Sprich das Verb in verschiedenen Formen und achte auf den Vokal.';
      },
    };
  }
  function genBau(lv, R, fix) {
    const x = R.chance(0.55);
    if (lv === 1) return x ? baum(R, fix, false) : kompositum(R, fix);
    if (lv === 2) return x ? praefix(R, fix) : reihenfolge(R, fix);
    if (lv === 3) return suffixNomen(R, fix, false);
    if (lv === 4) return bausteine(R, fix, 3);
    if (lv === 5) return suffixAdj(R, fix);
    if (lv === 6) return baum(R, fix, true);
    if (lv === 7) return x ? ableitung(R) : bausteine(R, fix, 4);
    return x ? ablaut(R, fix) : suffixNomen(R, fix, true);
  }

  /* ======================= Fertigkeit 6: Bedeutung ======================= */
  const fremde = (R, e, was, n) => { const p = R.shuffle(D.sinn.filter((x) => x.wa === e.wa && x.feld !== e.feld)), out = [], f = new Set(); p.forEach((x) => { if (out.length < n && !f.has(x.feld)) { f.add(x.feld); out.push(x[was]); } }); return out; };
  function antonym(R, fix) {
    const e = eins(R, D.sinn, fix);
    return {
      type: 'choice', k: 'antonym', id: idOf(e), q: `Welches Wort ist das Antonym (Gegenteil) von „${e.wort}“?`, options: [e.ant, e.syn].concat(fremde(R, e, R.pick(['ant', 'syn']), 2)), a: e.ant,
      tip: 'Ein Antonym bedeutet das Gegenteil. Prüfe mit: „nicht …, sondern …“.',
      sol: `„${e.wort}“ und „${e.ant}“ sind Antonyme.`,
      explain: (given) => (given === e.syn ? `„${given}“ bedeutet fast dasselbe wie „${e.wort}“. Das ist ein Synonym.` : `„${given}“ hat mit „${e.wort}“ nichts zu tun.`),
    };
  }
  function synonym(R, fix) {
    const e = eins(R, D.sinn, fix);
    return {
      type: 'choice', k: 'synonym', id: idOf(e), q: `Welches Wort ist ein Synonym von „${e.wort}“?`, options: [e.syn, e.ant].concat(fremde(R, e, R.pick(['ant', 'wort']), 2)), a: e.syn,
      tip: 'Synonyme haben (fast) die gleiche Bedeutung. Tausche die Wörter in einem Satz aus.',
      sol: `„${e.wort}“ und „${e.syn}“ sind Synonyme.`,
      explain: (given) => (given === e.ant ? `„${given}“ ist das Gegenteil von „${e.wort}“, also ein Antonym.` : `„${given}“ bedeutet etwas anderes als „${e.wort}“.`),
    };
  }
  function wortfeld(R, fix) {
    const e = eins(R, D.felder, fix), n = R.int(3, 5), ja = R.sample(e.ja, n);
    const nah = (x) => e.nah.includes(x.titel) || x.nah.includes(e.titel);
    const p = R.shuffle([].concat(...D.felder.filter((x) => x !== e && x.wa === e.wa && !nah(x)).map((x) => x.ja))).filter((x) => !e.ja.includes(x)).slice(0, 8 - n);
    const w = R.shuffle(ja.concat(p)), a = w.map((x, i) => (ja.includes(x) ? String(i) : null)).filter((x) => x !== null);
    const feld = D.felder.filter((x) => x.ja).reduce((o, x) => { x.ja.forEach((y) => { o[y] = o[y] || x.titel; }); return o; }, {});
    return {
      type: 'd5-wort-tippen', art: 'karten', k: 'wortfeld', id: idOf(e), q: `Welche Wörter gehören zum Wortfeld „${e.titel}“? Tippe alle an.`, tokens: w.map((x) => ({ w: x })), a,
      tip: 'Ein Wortfeld sammelt Wörter einer Wortart mit ähnlicher Bedeutung. Der Wortstamm darf ganz verschieden sein.',
      sol: `Zum Wortfeld „${e.titel}“ gehören hier: ${ja.join(', ')}.`,
      explain: (given, res) => (res.wrong.length ? `„${w[Number(res.wrong[0])]}“ gehört zu einem anderen Wortfeld: „${feld[w[Number(res.wrong[0])]]}“.` : 'Alles Angetippte stimmt, aber es fehlt noch mindestens ein Wort.'),
    };
  }
  function imSatz(R, fix) {
    const e = eins(R, D.imSatz, fix), w = /[A-ZÄÖÜ]{2,}/.exec(e.text)[0], wort = w.toLocaleLowerCase('de');
    return {
      type: 'd5-wort-wahl', k: 'im-satz', id: idOf(e), q: 'Welcher Ausdruck bedeutet in diesem Satz dasselbe wie das markierte Wort?', satz: e.text.replace(w, `[${/^[A-ZÄÖÜ]{2,}/.test(e.text) ? cap(wort) : wort}]`.replace('süsse', 'süße')), options: [e.a].concat(e.no), a: e.a,
      tip: 'Ein Wort kann je nach Satz Verschiedenes bedeuten. Setze jede Antwort in den Satz ein und prüfe den Sinn.',
      sol: `In diesem Satz passt „${e.a}“. Die anderen Wörter passen zu anderen Bedeutungen.`,
      explain: (given) => `„${given}“ passt nur in einem anderen Zusammenhang, nicht in diesem Satz.`,
    };
  }
  function homonymWort(R, fix, tippen) {
    const e = eins(R, D.homonyme, fix), rest = R.sample(D.homonyme.filter((x) => x !== e), 3).map((x) => x.wort), b = R.shuffle(e.b);
    const basis = { k: 'homonym' + (tippen ? '-tippen' : ''), id: idOf(e), q: `Ein Wort, zwei Bedeutungen. Welches Homonym ist gesucht?\n1. ${b[0]}\n2. ${b[1]}`,
      tip: 'Beginne mit der Bedeutung, zu der dir weniger Wörter einfallen. Das Wort muss zu beiden passen.', sol: `„${e.wort}“ bedeutet beides: 1. ${b[0]}; 2. ${b[1]}.` };
    if (tippen) return Object.assign(basis, { type: 'cloze', text: 'das Wort: [[0]]', gaps: [{ a: mitArtikel(e.wort, e.art), typed: true }], explain: (given) => (ohneArtikel(String(given[0]).replace(/\s+/g, ' ').trim()).toLocaleLowerCase('de') === e.wort.toLocaleLowerCase('de') ? NUR_WORT : 'Das Wort muss zu beiden Umschreibungen passen. Prüfe es bei beiden.') });
    return Object.assign(basis, { type: 'choice', options: [e.wort].concat(rest), a: e.wort, explain: (given) => { const x = D.homonyme.find((y) => y.wort === given); return `„${given}“ hat andere Bedeutungen: ${x.b[0]}; ${x.b[1]}.`; } });
  }
  /** Bedeutungen, die als falsche Antwort zu „wort“ taugen: nicht aus einem nahen Eintrag (Blatt – Nadel: beides Teil einer Pflanze) und ohne das Wort selbst („Tafel mit einem Hinweis“) */
  const fremdeB = (e, x) => (x === e || x.nah.includes(e.wort) || e.nah.includes(x.wort) ? [] : x.b.filter((b) => !b.toLocaleLowerCase('de').includes(e.wort.toLocaleLowerCase('de'))));
  function homonymSatz(R, fix) {
    const e = eins(R, D.homonyme, fix), i = R.int(0, 1), rest = R.sample(D.homonyme.map((x) => fremdeB(e, x)).filter((b) => b.length), 2).map((b) => R.pick(b));
    const satz = e.s[i].replace(new RegExp(`(${e.wort}(?:e?s)?)(?![a-zäöüß])`), '[$1]');
    return {
      type: 'd5-wort-wahl', k: 'homonym-satz', id: idOf(e), q: `Was bedeutet „${e.wort}“ in diesem Satz?`, satz, options: [e.b[i], e.b[1 - i]].concat(rest), a: e.b[i],
      tip: 'Der Rest des Satzes verrät, welche Bedeutung gemeint ist. Suche nach Wörtern, die nur zu einer Bedeutung passen.',
      sol: `Hier ist gemeint: ${e.b[i]}. In einem anderen Satz kann „${e.wort}“ auch heißen: ${e.b[1 - i]}.`,
      explain: (given) => (given === e.b[1 - i] ? `Das kann „${e.wort}“ auch bedeuten, aber nicht in diesem Satz.` : `Das bedeutet „${e.wort}“ nie.`),
    };
  }
  function paare(R) {
    const l = R.sample(D.sinn, 5), a = {}, worte = [], why = {};
    l.forEach((e, i) => { const syn = i === 0 ? true : i === 1 ? false : R.chance(0.5), v = 'p' + i, text = `${e.wort} – ${syn ? e.syn : e.ant}`; worte.push({ v, text }); a[v] = syn ? 'Synonyme' : 'Antonyme'; why[v] = syn ? `„${e.wort}“ und „${e.syn}“ bedeuten fast dasselbe.` : `„${e.wort}“ und „${e.ant}“ bedeuten das Gegenteil.`; });
    return {
      type: 'd5-wort-koerbe', k: 'paare', q: 'Synonyme oder Antonyme? Ordne die Wortpaare zu.', worte: R.shuffle(worte), koerbe: ['Synonyme', 'Antonyme'], a,
      tip: 'Synonyme bedeuten (fast) dasselbe, Antonyme das Gegenteil. Probiere: „nicht …, sondern …“.', sol: 'Synonyme lassen sich im Satz austauschen. Bei Antonymen dreht sich der Sinn um.',
      explain: (given, res) => why[res.wrong[0]],
    };
  }
  function gruppen(R, fix) {
    const e = eins(R, D.gruppen, fix);
    return {
      type: 'choice', k: 'gruppen', id: idOf(e), q: `Was ist das Gegenteil von „${e.text}“?`, options: [e.a].concat(e.no), a: e.a,
      tip: 'Dasselbe Adjektiv kann je nach Nomen verschiedene Gegenteile haben. Prüfe, was man von diesem Ding wirklich sagt.',
      sol: `Das Gegenteil von „${e.text}“ ist „${e.a}“.`, explain: (given) => `„${given}“ sagt man so nicht, oder es ist nicht das Gegenteil.`,
    };
  }
  function beides(R, fix) {
    const l = einige(R, D.sinn.filter((x) => x.wa !== 'D'), 2, fix), [x, y] = l;
    if (x.feld === y.feld) return null;
    const bank = uniq([x.syn, x.ant, y.syn, y.ant].concat(R.sample(D.sinn.filter((z) => z.feld !== x.feld && z.feld !== y.feld && z.wa !== 'D'), 2).map((z) => z.wort)));
    if (bank.length < 6) return null;
    return {
      type: 'cloze', k: 'beides', id: idOf(l), q: 'Finde zu jedem Wort ein Synonym und ein Antonym.', text: `${x.wort}\nSynonym: [[0]] Antonym: [[1]]\n${y.wort}\nSynonym: [[2]] Antonym: [[3]]`, bank: R.shuffle(bank), gaps: [x.syn, x.ant, y.syn, y.ant].map((a) => ({ a })),
      tip: 'Synonym: gleiche oder sehr ähnliche Bedeutung. Antonym: Gegenteil. Zwei Wörter bleiben übrig.', sol: `${x.wort}: ${x.syn}, Gegenteil ${x.ant}. ${y.wort}: ${y.syn}, Gegenteil ${y.ant}.`,
      explain(given, res) {
        const i = res.wrong[0], e = l[i < 2 ? 0 : 1], g = given[i];
        if (g === e.syn || g === e.ant) return `Synonym und Antonym von „${e.wort}“ sind vertauscht.`;
        return `„${g}“ hat eine andere Bedeutung und gehört nicht zu „${e.wort}“.`;
      },
    };
  }
  function genSinn(lv, R, fix) {
    const x = R.chance(0.5);
    if (lv === 1) return antonym(R, fix);
    if (lv === 2) return synonym(R, fix);
    if (lv === 3) return wortfeld(R, fix);
    if (lv === 4) return imSatz(R, fix);
    if (lv === 5) return homonymWort(R, fix, false);
    if (lv === 6) return homonymSatz(R, fix);
    if (lv === 7) return x ? paare(R) : gruppen(R, fix);
    return x ? homonymWort(R, fix, true) : beides(R, fix);
  }

  /* ======================= Fertigkeiten ======================= */
  W.skills = [
    { id: 'd5-wort-arten', title: 'Wortarten', icon: '🧺', start: 3, gen: genArten,
      card: { title: 'Wortarten bestimmen', text: ['Nomen, Verb, Adjektiv, Artikel, Pronomen und Numerale kann man beugen. Präposition, Adverb, Konjunktion und Subjunktion bleiben immer gleich.',
        'Entscheidend ist, was das Wort im Satz tut: Dasselbe Wort kann verschiedene Wortarten haben. Manchmal ist nur ein einziges Wort zu finden.'], example: ['Gestern (Adverb) fand (Verb) sie (Pronomen)', 'unter (Präposition) dem (Artikel) Bett (Nomen) zwei (Numerale) Münzen (Nomen).'] },
      levels: ['Nomen im Satz finden, Nomen, Verb und Adjektiv sortieren', 'Verben und Adjektive finden, Wörter in Großbuchstaben sortieren', 'Artikel und Pronomen', 'Präpositionen', 'Adverbien und Numeralien', 'Konjunktionen und Subjunktionen', 'alle Wortarten eines Satzes, mehrteilige Prädikate', 'gleiches Wort in verschiedener Wortart, ganzer Satz'] },
    { id: 'd5-wort-formen', title: 'Deklination und Steigerung', icon: '🧱', gen: genFormen,
      card: { title: 'Nomen beugen, Adjektive steigern', text: ['Nominativ: Wer oder was? Genitiv: Wessen? Dativ: Wem? Akkusativ: Wen oder was? Nach einer Präposition bestimmt sie den Kasus.',
        'Steigerungsstufen: Positiv, Komparativ (mit „als“), Superlativ (mit „am“).'], example: ['der alte Löwe, des alten Löwen, dem alten Löwen, den alten Löwen', 'warm, wärmer, am wärmsten'] },
      levels: ['Nominativ und Akkusativ erkennen, Komparativ bilden', 'dazu der Dativ, Superlativ, Umlaut', 'alle vier Kasus, Steigerungsstufe bestimmen', 'Artikel und Nomen im richtigen Kasus bauen, unregelmäßig steigern', 'Artikel, Adjektiv und Nomen bauen, nicht steigerbare Adjektive', 'Kasus und Numerus auch im Plural, Vergleiche ergänzen', 'nach Präpositionen, auch mit „ein“; Vergleiche selbst schreiben', 'eine Wortgruppe ganz deklinieren und selbst schreiben'] },
    { id: 'd5-wort-verben', title: 'Konjugation und Tempora', icon: '⏳', gen: genVerben,
      card: { title: 'Verben konjugieren', text: ['Eine Verbform hat Person (1., 2., 3.), Numerus (Singular, Plural) und Tempus.', BAU.Perfekt + ' ' + BAU.Plusquamperfekt + ' ' + BAU['Futur I'],
        'Was vor einem Geschehen im Präteritum passiert ist, steht im Plusquamperfekt.'], example: ['er läuft, er lief, er ist gelaufen, er war gelaufen, er wird laufen', 'Nachdem sie gegessen hatten, spielten sie.'] },
      levels: ['Person und Numerus, Präsens starker Verben', 'Präsens, Präteritum, Perfekt und Futur I erkennen, Person in zweiteiligen Verbformen', 'Präteritum bilden, Infinitiv finden', 'fünf Tempora einschließlich Plusquamperfekt', 'Perfekt und Plusquamperfekt mit haben oder sein bilden', 'Sätze in ein anderes Tempus setzen', 'Zeitenfolge mit „nachdem“, trennbare Verben', 'Verbformen vollständig bestimmen und selbst schreiben'] },
    { id: 'd5-wort-binde', title: 'Konjunktion oder Subjunktion', icon: '🔗', gen: genBinde,
      card: { title: 'Sätze verbinden', text: ['Eine Konjunktion (und, oder, aber, doch, denn, sondern) verbindet Gleichrangiges. Danach steht das gebeugte Verb nicht am Ende.',
        'Eine Subjunktion (weil, dass, obwohl, wenn, damit …) leitet einen Nebensatz ein. Dort steht das gebeugte Verb am Ende.', 'Eine Präposition steht vor einer Nomengruppe: während der Pause.'], example: ['Wir bleiben hier, denn es regnet.', 'Wir bleiben hier, weil es regnet.'] },
      levels: ['Verbindungswörter im Satz finden', 'die passende Konjunktion wählen', 'die passende Subjunktion wählen', 'Konjunktion und Subjunktion unterscheiden', 'Sätze verbinden: Platz des Verbs', 'Präposition, Konjunktion oder Subjunktion (während, seit, bis …)', 'aus „denn“ wird „weil“ und umgekehrt, Fehler im Satzbau', 'Text mit mehreren Verbindungswörtern'] },
    { id: 'd5-wort-bau', title: 'Wortbildung und Wortfamilie', icon: '🌳', gen: genBau,
      card: { title: 'Wie Wörter entstehen', text: ['Zusammensetzung: zwei Wörter, das letzte ist das Grundwort und bestimmt den Artikel. Ableitung: Wortstamm mit Präfix oder Suffix.',
        'Eine Wortfamilie hat denselben Wortstamm, auch wenn sich der Vokal ändert.'], example: ['das Haus + die Tür = die Haustür', 'un- + glück + -lich = unglücklich', 'fliegen, Flug, Flügel'] },
      levels: ['Wortfamilien-Baum, Artikel zusammengesetzter Nomen', 'Präfixe im Satz, Reihenfolge in Zusammensetzungen', 'Nomen mit -heit, -keit, -ung, -schaft, -nis, -tum', 'Präfix, Wortstamm und Suffix erkennen', 'Adjektive mit -los, -bar, -ig, -lich, -isch', 'Wortfamilie trotz ähnlich klingender Wörter', 'Zusammensetzung oder Ableitung', 'Nomen mit Vokalwechsel und Suffix selbst schreiben'] },
    { id: 'd5-wort-sinn', title: 'Synonyme, Antonyme, Homonyme', icon: '🪞', gen: genSinn,
      card: { title: 'Was Wörter bedeuten', text: ['Synonyme: (fast) gleiche Bedeutung. Antonyme: Gegenteil. Homonyme: gleiches Wort, verschiedene Bedeutungen.', 'Ein Wortfeld sammelt bedeutungsähnliche Wörter einer Wortart. Welche Bedeutung gemeint ist, zeigt oft erst der Satz.'],
        example: ['mutig – tapfer (Synonyme), mutig – feige (Antonyme)', 'die Bank im Park, die Bank für das Geld (Homonym)'] },
      levels: ['Antonyme', 'Synonyme', 'Wortfelder', 'Synonyme im Satz', 'Homonyme: ein Wort für zwei Bedeutungen', 'Homonyme im Satz', 'Synonym oder Antonym, Gegenteile in Wortgruppen', 'Homonyme selbst schreiben, Synonym und Antonym zusammen'] },
  ];
})();
