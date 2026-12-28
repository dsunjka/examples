/* ==========================================================================
   Station „Grammar Workshop“ (E5.2, Klasse 5): Erzeuger, Teil 2 (Verben, Satzbau, Verneinung und Befehle, Fragen).
   Vorher laden: e5-grammar-daten.js, -daten2.js, -kern.js, -tasks.js. Regeln für Aufgaben: siehe e5-grammar-tasks.js.
   ========================================================================== */
(function () {
  'use strict';
  const E = window.LT.gym.e5grammar;
  const D = E.daten;
  const { cap, satz, kurz, pr, be, have, tut, istDritte, bau, wfrage, kurzantwort, uniq, nimm, auswahl, wahl, bauen, tippen, luecken, fehler, mix, FEHLER_Q, du } = E;
  const byId = (e) => e.id;
  const zu = (...l) => l.filter(Boolean).join(' ');
  const L = { tun: D.tun, sein: D.sein, haben: D.haben, koennen: D.koennen };
  const keinFakt = (e) => !/f/.test(e.m || '');
  /** mehrere Listen mischen: [{ l, e, id }] */
  const alle = (namen, f) => [].concat(...namen.map((l) => L[l].filter(f || (() => true)).map((e) => ({ l, e, id: l + ':' + e.id }))));
  const wen = (e) => `„${cap(e.s)}“`;
  const PERSON = { I: 'ich', he: 'er', she: 'sie (eine Person)', it: 'es', we: 'wir', they: 'sie (mehrere)' };
  /** „My sister“ kannst du durch „she“ ersetzen. Dazu gehört … – ist das Subjekt schon ein Pronomen: Zu „we“ gehört … */
  const ERS = (e, rest) => (e.s === pr(e)[0] ? `Zu „${e.s}“ ${rest}` : `${wen(e)} kannst du durch „${pr(e)[0]}“ ersetzen. Dazu ${rest}`);
  const S3 = 'Nur bei he, she, it ';
  const teile = (e) => { const d = E.teil(e); return [d.o, d.p, d.t].filter(Boolean); };
  const mitZahl = (n) => (n === 1 ? 'Ein Baustein bleibt übrig.' : 'Zwei Bausteine bleiben übrig.');

  /** do oder does steht als Hilfsverb im Satz (do als Vollverb zählt nicht) */
  const zuVielDo = (e, g) => g.hat('does') || g.n('do') > (e.v === 'do' ? 1 : 0);

  /* ======================= 5. be, have got, can, must ======================= */
  const BE_WHY = (e) => ERS(e, 'gehört eine andere Form von be.');
  const BE_SOL = 'I am, he/she/it is, we/you/they are.';
  const HAVE_SOL = 'he/she/it has got, alle anderen have got.';
  const beWahl = (R, fix) => {
    const e = nimm(R, D.sein, fix, byId), a = be(e);
    return wahl({ k: 'be', id: e.id, q: 'Welche Form von be passt?', say: 'Welche Form passt in die Lücke?', satz: satz(zu(e.s, '___', e.c, e.x)), de: e.de, options: ['am', 'is', 'are'].map((x) => ({ v: x, text: x, why: x === a ? null : BE_WHY(e) })), shuffle: false, a, tip: 'Ersetze das Subjekt in Gedanken durch ein Pronomen: he, she, it, we oder they?', sol: `${e.s === pr(e)[0] ? '' : `${cap(e.s)} → ${pr(e)[0]}. `}${BE_SOL}`, enL: satz(zu(e.s, a, e.c, e.x)) });
  };
  const haveWahl = (R, fix) => {
    const e = nimm(R, D.haben, fix, byId), a = have(e) + ' got', f = istDritte(e) ? 'have got' : 'has got';
    return wahl({ k: 'have-got', id: e.id, q: 'Was passt in die Lücke?', satz: satz(zu(e.s, '___', e.o)), de: e.de, options: auswahl(R, [[a], [f, ERS(e, 'gehört die andere Form.')], [be(e), `„${be(e)}“ ist eine Form von „sein“. Hier besitzt oder hat jemand etwas.`]]), a, tip: 'Heißt es auf Deutsch „haben“ oder „sein“? Und ist das Subjekt he, she, it oder etwas anderes?', sol: HAVE_SOL, enL: satz(zu(e.s, a, e.o)) });
  };
  const beHave = (R, fix) => {
    const e = nimm(R, D.seinHaben, fix), form = /got/.test(e.a) ? 'h' : 'b';
    const why = (x) => (form === 'b' && /got/.test(x) ? 'Achtung, Falle: Auf Englisch ist man so, man „hat“ es nicht. Du brauchst eine Form von be.' : form === 'h' && !/got/.test(x) ? 'Hier hat jemand etwas (danach kommt ein Nomen). Du brauchst eine Form von have got.' : 'Das Verb stimmt, aber die Form passt nicht zum Subjekt.');
    return wahl({ k: 'be-oder-have', id: e.satz, q: 'be oder have got? Wähle die passende Form.', say: 'Welches Verb passt? Wähle die passende Form.', satz: e.satz, de: e.de, options: ['am', 'is', 'are', 'has got', 'have got'].map((x) => ({ v: x, text: x, why: x === e.a ? null : why(x) })), shuffle: false, a: e.a, tip: 'Übersetze nicht Wort für Wort: Hunger, Durst, Angst und das Alter drückt man auf Englisch anders aus als im Deutschen.', sol: form === 'b' ? 'Hier steht be: I’m hungry, she’s ten years old, he’s afraid.' : 'Hier steht have got, denn danach kommt ein Nomen: a cold, a headache, a cat.', enL: e.satz.replace('___', e.a) });
  };
  const beBauen = (R, fix) => {
    const e = nimm(R, D.sein, fix, byId), a = be(e), b = bau('sein', e, 'aussage'), f = { am: 'is', is: 'are', are: 'is' }[a];
    return bauen(R, { k: 'be-bauen', id: e.id, q: 'Baue den englischen Satz. Ein Baustein bleibt übrig.', de: e.de, steine: [e.s, a, e.c].concat(e.x || []), extra: [f], acc: b.acc, loesung: satz(b.a), ende: '.', regeln: [(g) => (g.roh.includes(f) ? BE_WHY(e) : null)], ordnung: ORD, tip: 'Beginne mit dem Subjekt. Ersetze es in Gedanken durch he, she, it, we oder they: Welche Form von be passt?', sol: BE_SOL });
  };
  const ORD = 'Alle Wörter stimmen, nur die Reihenfolge noch nicht. Im Aussagesatz gilt: Subjekt, Verb, Objekt.';
  const haveBauen = (R, fix) => {
    const e = nimm(R, D.haben, fix, byId), b = bau('haben', e, 'aussage'), f = istDritte(e) ? 'have' : 'has';
    return bauen(R, { k: 'have-bauen', id: e.id, q: 'Baue den englischen Satz. Ein Baustein bleibt übrig.', de: e.de, steine: [e.s, have(e), 'got', e.o], extra: [f], acc: [b.a], loesung: satz(b.a), ende: '.', regeln: [(g) => (g.roh.includes(f) ? ERS(e, `passt „${f}“ nicht.`) : null)], ordnung: ORD, tip: 'Beginne mit dem Subjekt. Ist es he, she, it oder etwas anderes?', sol: HAVE_SOL });
  };
  const canBauen = (R, fix) => {
    const e = nimm(R, D.koennen, fix, byId), b = bau('koennen', e, 'aussage'), f = E.s3(e.v);
    return bauen(R, { k: 'can-bauen', id: e.id, q: 'Baue den englischen Satz. Ein Baustein bleibt übrig.', de: e.de, steine: [e.s, 'can', e.v, e.rest], extra: [f], acc: b.acc, loesung: satz(b.a), ende: '.', regeln: [(g) => (g.roh.includes(f) ? 'Nach can steht immer die Grundform des Verbs, ganz ohne -s.' : null)], ordnung: 'Alle Wörter stimmen, nur die Reihenfolge noch nicht. Anders als im Deutschen steht das zweite Verb direkt hinter can, nicht am Satzende.', tip: 'Wohin gehört das zweite Verb im Englischen? Und welche Form hat es nach can?', sol: 'can + Grundform, und das Verb steht direkt dahinter, nicht am Satzende.' });
  };
  const canCant = (R, fix) => {
    const e = nimm(R, D.canCant, fix);
    return wahl({ k: 'can-cant', id: e.satz, q: 'Lies den ganzen Text. Was passt?', satz: e.satz, options: ['can', 'can’t'].map((x) => ({ v: x.replace('’', "'"), text: x, why: x.replace('’', "'") === e.a ? null : e.a === 'can' ? 'Lies den anderen Satz: Daraus folgt, dass es geht.' : 'Lies den anderen Satz: Daraus folgt, dass es nicht geht.' })), shuffle: false, a: e.a, tip: 'Der andere Satz verrät, ob es geht oder nicht geht.', sol: e.a === 'can' ? 'Es geht, also can (können).' : 'Es geht nicht, also can’t (nicht können).', enL: e.satz.replace('___', e.a) });
  };
  const ing = (v) => ({ tie: 'tying', swim: 'swimming', drive: 'driving', juggle: 'juggling', ride: 'riding', whistle: 'whistling', skate: 'skating', dance: 'dancing', bake: 'baking' }[v] || v + 'ing');
  const canForm = (R, fix) => {
    const e = nimm(R, D.koennen, fix, byId);
    return wahl({ k: 'can-form', id: e.id, q: 'Welche Form des Verbs passt in die Lücke?', satz: satz(zu(e.s, 'can ___', e.rest)), de: e.de, options: auswahl(R, [[e.v], [E.s3(e.v), 'Nach can bekommt das Verb kein -s, auch nicht bei he, she, it.'], ['to ' + e.v, 'Nach can steht nie to.'], [ing(e.v), 'Die ing-Form passt nicht zu can.']]), a: e.v, tip: 'can ist ein Hilfsverb. Vergleiche mit dem Deutschen: „sie kann …“ Welche Form folgt da?', sol: 'Nach can steht immer die Grundform: ohne -s, ohne to, ohne -ing.', enL: satz(zu(e.s, 'can', e.v, e.rest)) });
  };
  const MUSS = { must: 'must = müssen: Es ist nötig.', "mustn't": 'mustn’t = nicht dürfen: Es ist verboten.', "needn't": 'needn’t = nicht müssen: Es ist nicht nötig, aber erlaubt.' };
  const mussWahl = (R, fix) => {
    const e = nimm(R, D.muss, fix);
    const why = (x) => MUSS[x] + ' ' + (x === "mustn't" && e.a === "needn't" ? 'Verboten ist es hier aber nicht (Falle: mustn’t heißt nicht „muss nicht“).' : x === "needn't" && e.a === "mustn't" ? 'Hier geht es um etwas, das gar nicht erlaubt oder gefährlich ist.' : 'Das passt nicht zum anderen Satz.');
    return wahl({ k: 'must', id: e.satz, q: 'Was passt in die Lücke? Lies den ganzen Text.', satz: e.satz, options: ['must', "mustn't", "needn't"].map((x) => ({ v: x, text: x.replace("'", '’'), why: x === e.a ? null : why(x) })), shuffle: false, a: e.a, tip: 'Ist es nötig, verboten oder einfach nicht nötig? Vorsicht: Eines der Wörter sieht aus wie „muss nicht“, bedeutet aber etwas anderes.', sol: MUSS[e.a], enL: e.satz.replace('___', e.a) });
  };
  /* „has no“ passt nicht vor a, any, enough */
  const vtext = D.verbText.map((e) => ({ id: e.text, text: e.text.replace(/\{([^=}]+)=([^}]+)\}( a | any | enough )/g, (m, h, a, n) => `{${h}=${a.split('~').filter((x) => !/ no$/.test(x)).join('~')}}${n}`) }));
  E.verbTexte = vtext;
  const verbLuecke = (R, fix) => {
    const e = nimm(R, vtext, fix, byId), gaps = []; let i = 0;
    const text = e.text.replace(/( ?)\{([^=}]+)=([^}]+)\}/g, (m, leer, h, a) => {
      const l = a.split('~'), nein = /not/.test(h), verb = h.replace(/ \(not\)/, '');
      gaps.push({ a: l, hint: nein ? 'not / ' + verb : verb, regeln: [
        (g) => (nein && !/n't\b|\bnot\b|\bcannot\b|\bno\b/.test(g) ? 'In der Klammer steht not: Diese Stelle muss verneint sein.' : null),
        (g) => (!nein && /n't\b|\bnot\b/.test(g) ? 'Hier steht kein not in der Klammer: Diese Stelle ist nicht verneint.' : null),
        (g) => (verb === 'be' && /^(be|be not|not be)$/.test(g) ? 'be ist die Grundform. Setze am, is oder are ein.' : null),
        (g) => (verb === 'be' && /^(am|is|are|am not|is not|are not|isn't|aren't)$/.test(g) ? 'Das ist eine Form von be, aber sie passt nicht zum Subjekt.' : null),
        (g) => (verb === 'have got' && /^(have|has|haven't|hasn't|have not|has not)$/.test(g) && nein ? 'Fast! Bei have got fehlt hier noch got.' : null),
        (g) => (verb === 'have got' && /\b(have|has|haven't|hasn't)\b/.test(g) ? 'Prüfe das Subjekt: ' + S3 + 'steht has got.' : null),
        (g) => (/^(can|must)$/.test(verb) && /s$/.test(g) ? 'can und must haben nie ein -s.' : null),
      ] });
      return `${/^'/.test(l[0]) ? '' : leer}[[${i++}]]`;
    });
    return luecken({ k: 'verben-text', id: e.id, q: 'Setze die Wörter in Klammern in der richtigen Form ein. Kurzform und Langform sind richtig.', text, gaps, tip: 'Suche zu jeder Lücke das Subjekt: I, he/she/it oder we/you/they? Steht not in der Klammer?', sol: `${BE_SOL} ${HAVE_SOL} can und must bleiben immer gleich.` });
  };
  const beFehler = (R, fix) => {
    const e = nimm(R, D.sein, fix, byId), a = be(e), f = { am: 'is', is: 'are', are: 'is' }[a];
    return fehler({ k: 'be-fehler', id: e.id, q: FEHLER_Q, de: e.de, satz: satz(zu(e.s, '§', e.c, e.x)), falsch: f, richtig: [a], tippen: true, regeln: [(g) => (/^(am|is|are)$/.test(g) ? BE_WHY(e) : null)], tip: 'Passt das Verb zum Subjekt? Der deutsche Satz zeigt dir, ob es einer ist oder mehrere sind.', sol: BE_SOL });
  };
  const haveFehler = (R, fix) => {
    const e = nimm(R, D.haben, fix, byId), a = have(e), f = istDritte(e) ? 'have' : 'has';
    return fehler({ k: 'have-fehler', id: e.id, q: FEHLER_Q, de: e.de, satz: satz(zu(e.s, '§ got', e.o)), falsch: f, richtig: [a], tippen: true, regeln: [(g) => (/^(am|is|are)$/.test(g) ? 'Hier hat jemand etwas. Eine Form von be passt nicht.' : null)], tip: 'Passt das Verb zum Subjekt? Der deutsche Satz zeigt dir, ob es einer ist oder mehrere sind.', sol: HAVE_SOL });
  };
  const beHaveFehler = (R, fix) => {
    const e = nimm(R, D.seinHaben.filter((x) => !/got/.test(x.a)), fix), f = e.a === 'is' ? 'has' : 'have';
    return fehler({ k: 'be-statt-have', id: e.satz, q: FEHLER_Q, de: e.de, satz: e.satz.replace('___', '§'), falsch: f, richtig: [e.a], tippen: true, regeln: [(g) => (/^(am|is|are)$/.test(g) ? 'be ist richtig, aber die Form passt nicht zum Subjekt.' : /\b(has|have)\b/.test(g) ? 'Auf Englisch „hat“ man das nicht, man „ist“ es.' : null)], tip: 'Wurde hier Wort für Wort aus dem Deutschen übersetzt? Achte auf „haben“ und „sein“.', sol: 'Auf Englisch steht hier eine Form von be: I’m hungry, she’s ten years old, you’re right.' });
  };
  const canFehler = (R, fix) => {
    const e = nimm(R, D.koennen, fix, byId);
    return fehler({ k: 'can-fehler', id: e.id, q: FEHLER_Q, de: e.de, satz: satz(zu(e.s, 'can §', e.rest)), falsch: E.s3(e.v), richtig: [e.v], tippen: true, regeln: [(g) => (g === 'to ' + e.v ? 'Nach can steht nie to.' : /ing$/.test(g) ? 'Die ing-Form passt nicht zu can.' : null)], tip: 'Prüfe die Verben: Welche Form steht nach einem Hilfsverb wie can?', sol: 'Nach can steht die Grundform, auch bei he, she, it ohne -s.' });
  };
  const ZUVIEL = [].concat(
    D.mussUm.filter((e) => /must/.test(e.a)).map((e) => ({ id: 'm:' + e.rest, vor: `You ${e.a}`, nach: e.rest, hv: e.a })),
    D.koennen.map((e) => ({ id: 'k:' + e.id, vor: `${cap(e.s)} can`, nach: `${e.v} ${e.rest}`, hv: 'can' }))
  );
  const zuViel = (R, fix) => {
    const e = nimm(R, ZUVIEL, fix, byId), w = `${e.vor} to ${e.nach}.`.split(' ');
    const t = { type: 'e5-grammar-fehler', k: 'to-zuviel', id: e.id, q: 'In diesem Satz ist ein Wort zu viel. Tippe es an.', worte: w, i: e.vor.split(' ').length, tippen: false, zuviel: true, loesung: `${e.vor} ${e.nach}.`, enL: `${e.vor} ${e.nach}.`, tip: 'Sieh dir an, was direkt nach dem Hilfsverb kommt.', sol: `Nach can, must und mustn’t folgt sofort das Verb, ohne to.` };
    t.explain = (given, res) => `„${t.worte[res.wrong[0]].replace(/[.,!?]+$/, '')}“ gehört in den Satz. Ein anderes Wort ist zu viel.`;
    return t;
  };
  const regelUm = (R, fix) => {
    const e = nimm(R, D.mussUm, fix), a = e.a;
    const acc = a === 'must' ? [`you must ${e.rest}`, `you have to ${e.rest}`, `you have got to ${e.rest}`] : a === "mustn't" ? [`you must not ${e.rest}`, `you are not allowed to ${e.rest}`] : [`you need not ${e.rest}`, `you do not have to ${e.rest}`, `you do not need to ${e.rest}`];
    if (/ now$/.test(e.rest)) acc.push(`you must now ${e.rest.replace(/ now$/, '')}`, `now you must ${e.rest.replace(/ now$/, '')}`);
    return tippen({
      k: 'must-umformen', id: e.satz, q: 'Sage dasselbe mit must, mustn’t oder needn’t. Der neue Satz beginnt mit You.', say: 'Sage dasselbe mit dem passenden Hilfsverb. Die drei Hilfsverben und den Satzanfang liest du oben.', satz: e.satz, en: e.satz, acc, loesung: `You ${a} ${e.rest}.`,
      regeln: [
        (g) => (g.w[0] !== 'you' ? 'Der neue Satz soll mit You beginnen.' : null),
        (g) => (/^you (must|need)( not)? to /.test(g.text) && !/^you need to /.test(g.text) ? 'Nach must, mustn’t und needn’t steht kein to.' : null),
        (g) => (a !== 'must' && !g.hat('not') ? 'Der neue Satz muss auch verneint sein.' : null),
        (g) => (a === 'must' && g.hat('not') ? 'Hier soll man etwas tun. Der neue Satz ist nicht verneint.' : null),
        (g) => (a === "needn't" && g.hat('must', 'not') ? 'mustn’t heißt „nicht dürfen“. Hier ist etwas nur nicht nötig.' : null),
        (g) => (a === "mustn't" && (g.hat('need') || g.hat('have')) ? 'Das heißt „nicht müssen“. Hier ist etwas aber verboten.' : null),
        (g) => (a === "mustn't" && g.hat('can') ? 'Fast! Benutze das Wort für „nicht dürfen“ aus der Aufgabe.' : null),
      ],
      tip: 'Überlege zuerst auf Deutsch: Muss man es tun, darf man es nicht oder ist es nur nicht nötig?', sol: MUSS[a] + ' Danach folgt die Grundform ohne to.',
    });
  };
  /** Varianten: has not got ↔ does not have, has got ↔ has; nach and/but darf das Pronomen fehlen */
  function tauschAcc(a) {
    const v = [a];
    const dazu = (f) => v.slice().forEach((x) => { const y = f(x); if (y !== x && !v.includes(y)) v.push(y); });
    dazu((x) => x.replace(/\bhas not got\b/, 'does not have').replace(/\bhave not got\b/, 'do not have'));
    dazu((x) => x.replace(/\b(has|have) got\b/, '$1'));
    dazu((x) => x.replace(/\b(has|have) not got any\b/, '$1 got no').replace(/\b(does|do) not have any\b/, (m, d) => (d === 'does' ? 'has no' : 'have no')));
    dazu((x) => x.replace(/\b(and|but) (he|she|they|we|I) /, '$1 '));
    return v;
  }
  const subjektTausch = (R, fix) => {
    const e = nimm(R, D.subjektTausch, fix, (x) => x.satz + x.s), soll = E.lang(e.a), dritte = /\b(is|has)\b/.test(e.a);
    return tippen({
      k: 'subjekt-tauschen', id: e.satz + e.s, q: 'Schreibe den Text neu mit dem neuen Subjekt. Passe Verben und Pronomen an.', satz: e.satz, en: e.satz, neu: cap(e.s), acc: tauschAcc(e.a), loesung: e.a.replace(/\b(have|has) not\b/g, "$1n't").replace(/\bcan not\b/g, "can't"),
      regeln: [
        (g) => (!(' ' + g.roh.join(' ') + ' ').startsWith(' ' + E.roh(e.s) + ' ') ? `Der neue Satz beginnt mit „${cap(e.s)}“.` : null),
        (g) => (dritte && (g.hat('are') || g.hat('am')) ? 'Eine Form von be passt noch nicht zum neuen Subjekt.' : !dritte && g.hat('is') ? 'Eine Form von be passt noch nicht zum neuen Subjekt.' : null),
        (g) => (dritte && g.hat('have') && !g.hat('does') ? 'Eine Form von have passt noch nicht zum neuen Subjekt.' : !dritte && g.hat('has') ? 'Eine Form von have passt noch nicht zum neuen Subjekt.' : null),
        (g) => { const p = ['i', 'you', 'he', 'she', 'we', 'they'], x = g.w.slice(E.lang(e.s).length).find((w) => p.includes(w) && !soll.includes(w)); return x ? `Das Pronomen „${x === 'i' ? 'I' : x}“ passt nicht zu „${cap(e.s)}“.` : null; },
      ],
      tip: 'Ändere nacheinander: jede Form von be und have got und das Pronomen im zweiten Teil. can und must bleiben gleich.', sol: `${cap(e.s)}: Alle Verben und das Pronomen im zweiten Teil richten sich nach dem neuen Subjekt.`,
    });
  };
  const VERBEN = mix([[beWahl], [haveWahl, beHave], [beBauen, haveBauen, canBauen], [canCant, canForm], [mussWahl], [verbLuecke], [beFehler, haveFehler, beHaveFehler, canFehler, zuViel], [regelUm, regelUm, subjektTausch]]);

  /* ======================= 6. Wortstellung ======================= */
  const mitObjekt = D.tun.filter((e) => e.o && (e.t || (e.p && !/^>/.test(e.p))));
  const RICHTIG = alle(['tun', 'koennen'], (e) => mitObjekt.includes(e) || e.rest);
  const WS_SOL = 'Englische Aussagesätze: Subjekt – Verb – Objekt. Verb und Objekt bleiben zusammen, Ort und Zeit stehen am Ende oder die Zeit ganz vorn.';
  const welcherSatz = (R, fix) => {
    const { l, e, id } = nimm(R, RICHTIG, fix, byId), a = satz(bau(l, e, 'aussage').a);
    let falsch;
    if (l === 'tun') {
      const d = E.teil(e), v = istDritte(e) ? E.s3(e.v) : e.v, x = d.t || d.p, y = d.t ? d.p : '';
      falsch = [[zu(e.s, v, x, d.o, y), 'Im Englischen darf nichts zwischen Verb und Objekt stehen.'], [zu(x, v, e.s, d.o, y), 'So steht es im Deutschen. Im Englischen bleibt das Subjekt vor dem Verb, auch wenn die Zeit oder der Ort vorn steht.'], [zu(e.s, d.o, v, y, x), 'Das Verb steht direkt nach dem Subjekt, das Objekt kommt danach.']];
    } else falsch = [[zu(e.s, 'can', e.rest, e.v), 'So steht es im Deutschen. Im Englischen steht das zweite Verb direkt hinter can.'], [zu(e.s, e.v, 'can', e.rest), 'Das Hilfsverb can steht vor dem anderen Verb.']];
    return wahl({ k: 'satz-waehlen', id, q: 'Welcher englische Satz ist richtig gebaut?', de: e.de, options: auswahl(R, [[a]].concat(falsch.map(([s, w]) => [satz(s), w]))), a, tip: 'Suche in jedem Satz zuerst Subjekt und Verb. Was folgt im Englischen direkt auf das Verb?', sol: WS_SOL, enL: a });
  };
  const einAdv = alle(['tun', 'koennen'], (e) => e.rest || !(e.p && e.t));
  const svo = (R, fix) => {
    const { l, e, id } = nimm(R, einAdv, fix, byId), b = bau(l, e, 'aussage');
    const st = l === 'tun' ? [e.s, istDritte(e) ? E.s3(e.v) : e.v].concat(teile(e)) : [e.s, 'can', e.v, e.rest];
    return bauen(R, { k: 'satz-bauen', id, q: 'Baue den englischen Satz aus allen Bausteinen.', de: e.de, steine: st, acc: b.acc, loesung: satz(b.a), ende: '.', ordnung: l === 'tun' ? 'Die Reihenfolge stimmt noch nicht. Zuerst das Subjekt, dann das Verb, dann das Objekt. Ort oder Zeit kommen danach.' : 'Die Reihenfolge stimmt noch nicht. Im Englischen steht das zweite Verb direkt hinter can.', tip: 'Beginne mit dem Subjekt (wer?). Welcher Baustein ist das Verb?', sol: l === 'tun' ? WS_SOL : 'Subjekt – can – Verb – Rest. Das zweite Verb wandert nicht ans Satzende.' });
  };
  const ortZeitListe = D.tun.filter((e) => e.p && e.t && !/k/.test(e.m));
  const ortZeit = (R, fix) => {
    const e = nimm(R, ortZeitListe, fix, byId), b = bau('tun', e, 'aussage', { streng: true }), d = E.teil(e);
    return bauen(R, { k: 'ort-vor-zeit', id: e.id, q: 'Baue den Satz aus allen Bausteinen. Am Satzende gilt die Regel: Ort vor Zeit.', de: e.de, steine: [e.s, istDritte(e) ? E.s3(e.v) : e.v].concat(teile(e)), acc: b.acc, loesung: satz(b.a), ende: '.', regeln: [(g) => (g.text.endsWith(E.lang(d.t + ' ' + d.p).join(' ')) ? 'Fast! Am Satzende steht der Ort vor der Zeit, hier ist es umgekehrt.' : null)], ordnung: 'Die Reihenfolge stimmt noch nicht: Subjekt, Verb, Objekt, dann Ort und zuletzt Zeit.', tip: 'Frage: Wer? Tut was? Wen oder was? Wo oder wohin? Wann?', sol: 'Am Satzende: Ort vor Zeit. Im Deutschen ist es meistens umgekehrt. Die Zeit darf im Englischen auch ganz vorn stehen.' });
  };
  const istBe = (s) => /\b(is|am|are) \*/.test(s);
  const HW = (e) => (istBe(e.satz) ? 'Bei einer Form von be steht das Häufigkeitswort danach.' : 'Bei einem Vollverb steht das Häufigkeitswort davor, also zwischen Subjekt und Verb.');
  const HW_SOL = 'Häufigkeitswörter stehen vor dem Vollverb, aber hinter am, is, are.';
  const vornDarf = { sometimes: 1, usually: 1, often: 1 }, hintenDarf = { sometimes: 1, often: 1 };
  const stelle = (R, fix) => {
    const e = nimm(R, D.haeufig, fix), w = e.satz.split(' '), a = w.indexOf('*'), worte = w.filter((x) => x !== '*'), n = worte.length;
    const t = { type: 'e5-grammar-stelle', k: 'haeufigkeit', id: e.satz, q: 'An welche Stelle gehört das Häufigkeitswort normalerweise? Tippe die Lücke an.', worte, wort: e.adv, a, auch: [].concat(vornDarf[e.adv] ? 0 : [], hintenDarf[e.adv] ? n : []).filter((x) => x !== a), tip: 'Suche zuerst das Verb. Ist es eine Form von be oder ein anderes Verb?', sol: HW_SOL, enL: e.satz.replace('*', e.adv) };
    t.explain = (g) => (Number(g) === n ? 'Am Satzende steht dieses Wort nicht. ' : Number(g) === 0 ? 'Am Satzanfang steht dieses Wort nicht. ' : Number(g) > a ? 'Das ist zu weit hinten. ' : 'Das ist zu weit vorn. ') + HW(e);
    return t;
  };
  const vt = (e) => ({ h: e.h.split('/'), n: e.n.split('/') });
  const UMGEKEHRT = { "I/don't like/this film": "because this film is too long I don't like it", 'I/like/Mia': 'because Mia is always funny I like her', 'my grandma/smiles': 'when we visit my grandma she smiles' };
  function verbAcc(e) {
    const { h, n } = vt(e), H = h.join(' '), N = n.join(' '), acc = [`${H} ${e.k} ${N}`];
    if (!/because|when/.test(e.k)) return acc;
    acc.push(`${e.k} ${N} ${H}`);
    // Nebensatz vorn, das Nomen dort und das Pronomen im Hauptsatz: when the baby is hungry it cries
    if (/^(he|she|it)$/.test(n[0]) && !/^(I|we)$/.test(h[0])) acc.push(`${e.k} ${h[0]} ${n.slice(1).join(' ')} ${n[0]} ${h.slice(1).join(' ')}`);
    if (UMGEKEHRT[e.h]) acc.push(UMGEKEHRT[e.h]);
    return acc;
  }
  const komma = (e) => { const { h, n } = vt(e); return `${h.join(' ')}${/but|so/.test(e.k) ? ',' : ''} ${e.k} ${n.join(' ')}`; };
  const KONJ = { because: 'because = weil (Grund)', when: 'when = wenn, immer wenn', that: 'that = dass', but: 'but = aber', so: 'so = also, deshalb' };
  const verbinden = (R, fix) => {
    const e = nimm(R, D.verbinden, fix, (x) => x.h), { h, n } = vt(e);
    return bauen(R, { k: 'saetze-verbinden', id: e.h, q: 'Baue den langen Satz aus allen Bausteinen.', de: e.de, steine: h.concat(e.k, n), acc: verbAcc(e), loesung: satz(komma(e)), ende: '.', regeln: [(g) => { const v = n[1], i = g.roh.join(' ').lastIndexOf(E.roh(v)); return g.w.length === E.lang(verbAcc(e)[0]).length && i >= 0 && g.roh.join(' ').endsWith(' ' + E.roh(v)) && n.length > 2 ? 'Im Deutschen wandert das Verb nach „weil“ oder „wenn“ ans Ende. Im Englischen bleibt es direkt beim Subjekt.' : null; }], ordnung: 'Die Reihenfolge stimmt noch nicht. In beiden Teilen gilt: Subjekt vor Verb, und nach dem Verb kommt der Rest.', tip: `Baue zuerst den Hauptsatz. Nach „${e.k}“ beginnt ein neuer Satzteil: wieder erst das Subjekt, dann das Verb.`, sol: `${KONJ[e.k]}. Auch danach bleibt die Wortstellung im Englischen: Subjekt – Verb – Rest.` });
  };
  /** letzte Zeitangabe eines Satzes darf auch vorn stehen */
  const ZEITENDE = / ((?:on (?:Mon|Tues|Wednes|Thurs|Fri|Satur|Sun)days?|in the (?:morning|evening|afternoon)|on Monday mornings|before bed|after school))$/;
  function haeufigAcc(e) {
    const s = e.satz.replace(/[.!]$/, ''), ohne = s.replace('* ', ''), l = [s.replace('*', e.adv)];
    if (vornDarf[e.adv]) l.push(`${e.adv} ${ohne}`);
    if (hintenDarf[e.adv]) l.push(`${ohne} ${e.adv}`);
    l.slice().forEach((x) => { const m = ZEITENDE.exec(x); if (m) l.push(`${m[1]} ${x.slice(0, m.index)}`); });
    return l;
  }
  E.haeufigAcc = haeufigAcc;
  const haeufigTippen = (R, fix) => {
    const e = nimm(R, D.haeufig, fix), ohne = e.satz.replace('* ', '');
    return tippen({ k: 'haeufigkeit-tippen', id: e.satz, q: 'Schreibe den Satz mit dem Häufigkeitswort an der richtigen Stelle.', satz: ohne, en: ohne, neu: e.adv, acc: haeufigAcc(e), loesung: e.satz.replace('*', e.adv), regeln: [(g) => (!g.hat(e.adv) ? `In deinem Satz fehlt das Wort „${e.adv}“.` : null)], ordnung: 'Das Häufigkeitswort steht noch an der falschen Stelle. ' + HW(e), tip: 'Ist das Verb eine Form von be oder ein Vollverb? Davon hängt die Stelle ab.', sol: HW_SOL });
  };
  const langKern = (e) => zu(e.s, e.adv, e.v, e.o);
  function langAcc(e) {
    const k = E.folgen(langKern(e), e.p, e.t, { front: true, ort: true, streng: true });
    if (vornDarf[e.adv]) k.push(zu(e.adv, e.s, e.v, e.o, e.p, e.t));
    if (hintenDarf[e.adv]) k.push(zu(e.s, e.v, e.o, e.p, e.t, e.adv), zu(e.t, e.s, e.v, e.o, e.p, e.adv));
    return uniq(k);
  }
  const langId = (e) => zu(e.s, e.v, e.o);
  const langBauen = (R, fix) => {
    const e = nimm(R, D.langsatz, fix, langId), a = zu(langKern(e), e.p, e.t);
    return bauen(R, { k: 'langer-satz', id: langId(e), q: 'Baue den langen Satz aus allen Bausteinen. Am Satzende steht der Ort vor der Zeit.', de: e.de, steine: [e.s, e.adv, e.v, e.o, e.p, e.t], acc: langAcc(e), loesung: satz(a), ende: '.', regeln: [
      (g) => (g.text.endsWith(E.lang(e.t + ' ' + e.p).join(' ')) ? 'Am Satzende steht der Ort vor der Zeit, hier ist es umgekehrt.' : null),
      (g) => (g.text.includes(E.lang(`${e.v} ${e.adv}`).join(' ')) ? `„${e.adv}“ steht bei einem Vollverb vor dem Verb, nicht dahinter.` : null),
      (g) => (g.w.length >= E.lang(a).length && !g.text.includes(E.lang(`${e.v} ${e.o}`).join(' ')) ? 'Verb und Objekt gehören zusammen. Dazwischen darf nichts stehen.' : null),
    ], ordnung: 'Die Reihenfolge stimmt noch nicht: Subjekt, Häufigkeitswort, Verb, Objekt, Ort, Zeit.', tip: 'Beginne mit Subjekt und Verb. Wo steht das Häufigkeitswort bei einem Vollverb? Erst zuletzt kommen Ort und Zeit.', sol: 'Subjekt – Häufigkeitswort – Verb – Objekt – Ort – Zeit.' });
  };
  const langWahl = (R, fix) => {
    const e = nimm(R, D.langsatz, fix, langId), a = satz(zu(langKern(e), e.p, e.t));
    return wahl({ k: 'langer-satz-waehlen', id: langId(e), q: 'Nur ein Satz ist richtig gebaut. Welcher?', de: e.de, options: auswahl(R, [[a], [satz(zu(e.s, e.v, e.adv, e.o, e.p, e.t)), 'Das Häufigkeitswort trennt hier Verb und Objekt. Es gehört vor das Vollverb.'], [satz(zu(e.s, e.adv, e.v, e.p, e.o, e.t)), 'Der Ort trennt hier Verb und Objekt.'], [satz(zu(e.t, e.v, e.s, e.adv, e.o, e.p)), 'So steht es im Deutschen. Im Englischen bleibt das Subjekt vor dem Verb.']]), a, tip: 'Prüfe der Reihe nach: Steht das Subjekt vor dem Verb? Bleiben Verb und Objekt zusammen? Wo steht das Häufigkeitswort?', sol: 'Subjekt – Häufigkeitswort – Verb – Objekt – Ort – Zeit.', enL: a });
  };
  /* Verbinden mit eigener Wahl (Stufe 8): Das Bindewort steht nur im deutschen Satz, das Verb des zweiten Teils nur in der Grundform da. */
  const KONJ_DE = { because: 'weil', when: 'wenn', that: 'dass', but: 'aber', so: 'also' };
  const KONJ_AUCH = { because: ['as', 'since'], when: ['if', 'whenever'], that: [], but: [], so: ['and so'] };
  const BINDE = { because: 'weil', as: 'da', since: 'da', when: 'wenn', whenever: 'immer wenn', if: 'wenn', that: 'dass', but: 'aber', so: 'also', and: 'und', or: 'oder', then: 'dann', than: 'als', while: 'während', although: 'obwohl', though: 'obwohl', before: 'bevor', after: 'nachdem', until: 'bis' };
  /** Grundform für die Klammer: { h: Hinweis, v: Verb } */
  const grundform = (v) => { const g = { am: 'be', is: 'be', are: 'be', 'has got': 'have got', "hasn't got": 'have got', "can't": 'can', can: 'can' }[v] || v.replace(/^(\w+)s\b/, '$1'); return { v: g, h: /n't/.test(v) ? 'not / ' + g : g }; };
  function verbindenAcc(e) {
    const { n } = vt(e), v = n[1], out = [];
    // has got = has; eine Mannschaft darf im britischen Englisch auch mehrere sein (his team score, her team win)
    const verben = [v].concat(v === 'has got' ? ['has'] : v === "hasn't got" ? ['does not have'] : /team$/.test(n[0]) ? [v.replace(/s$/, '')] : []);
    verben.forEach((w) => verbAcc(Object.assign({}, e, { n: [n[0], w].concat(n.slice(2)).join('/') })).forEach((a) => {
      out.push(a);
      KONJ_AUCH[e.k].forEach((k) => out.push(a.startsWith(e.k + ' ') ? k + a.slice(e.k.length) : a.replace(` ${e.k} `, ` ${k} `)));
      if (e.k === 'that') out.push(a.replace(' that ', ' '));
    }));
    return uniq(out);
  }
  const verbindenTippen = (R, fix) => {
    const e = nimm(R, D.verbinden, fix, (x) => x.h), { h, n } = vt(e), acc = verbindenAcc(e), dass = e.k === 'that', g0 = grundform(n[1]), gut = [e.k].concat(KONJ_AUCH[e.k].filter((x) => !x.includes(' ')));
    const eins = dass ? cap(h.join(' ')) + ' …' : satz(h.join(' ')), zwei = zu(n[0], `(${g0.h})`, ...n.slice(2)), such = (x) => E.lang(x).join(' ');
    return tippen({ k: 'verbinden-tippen', id: e.h, q: 'Mache daraus einen Satz. Das Bindewort wählst du selbst: Der deutsche Satz hilft. Setze das Verb in Klammern in die richtige Form.', de: e.de, satz: `${eins} + ${zwei}`, bezug: n[0], acc, loesung: satz(komma(e)), regeln: [
      (g) => { if (gut.some((x) => g.w.includes(x)) || dass) return null; const f = g.w.find((x) => BINDE[x]); return f ? `„${f}“ heißt „${BINDE[f]}“. Im deutschen Satz steht aber „${KONJ_DE[e.k]}“.` : `Zwischen den beiden Teilen fehlt noch das Bindewort. Im deutschen Satz steht „${KONJ_DE[e.k]}“.`; },
      (g) => { const f = dass && !g.w.includes('that') && g.w.find((x) => BINDE[x]); return f ? `„${f}“ heißt „${BINDE[f]}“. Im deutschen Satz steht aber „dass“.` : null; },
      (g) => (g.w.includes('be') ? '„be“ ist die Grundform. Setze die Form ein, die zum Subjekt davor passt.' : null),
      (g) => (/n't/.test(n[1]) && !g.nein ? 'In der Klammer steht not: Der zweite Teil muss verneint sein.' : null),
      (g) => (/^because|^when/.test(e.k) && gut.some((x) => (' ' + g.text + ' ').includes(` ${x} ${such(h.join(' '))} `)) ? 'Die Teile sind vertauscht. Vergleiche mit dem deutschen Satz.' : null),
      (g) => (n.length > 2 && [n[1], g0.v].some((x) => g.text.endsWith(' ' + such(x))) ? 'Im Deutschen wandert das Verb nach „weil“, „wenn“ und „dass“ ans Ende. Im Englischen nicht.' : null),
      (g) => (!/^can/.test(n[1]) && !acc.some((a) => such(a) === g.text) && !(' ' + g.text + ' ').includes(` ${such(n[0] + ' ' + n[1])} `) && ((' ' + g.text + ' ').includes(` ${such(n[0] + ' ' + g0.v)} `) || new RegExp(' ' + such(n[0]) + ' (am|is|are|have|has) ').test(' ' + g.text + ' ')) ? `Das Verb nach „${n[0]}“ hat noch nicht die richtige Form. Durch welches Pronomen kannst du „${n[0]}“ ersetzen?`.replace(/ Durch welches.*$/, (x) => (/^(I|you|he|she|it|we|they)$/.test(n[0]) ? ` Welche Form gehört zu „${n[0]}“?` : x)) : null),
    ], ordnung: 'Die Reihenfolge stimmt noch nicht. In beiden Teilen gilt: Subjekt vor Verb.', tip: 'Drei Schritte: Suche im deutschen Satz das Bindewort. Übersetze es. Prüfe dann, welche Form des Verbs zum Subjekt des zweiten Teils passt.', sol: `${KONJ[e.k]}. Auch nach dem Bindewort bleibt die Reihenfolge Subjekt – Verb.` + (dass ? ' that darf man auch weglassen.' : '') });
  };
  Object.assign(E, { verbAcc, verbindenAcc, langAcc, tauschAcc });
  const SATZBAU = mix([[welcherSatz], [svo], [ortZeit], [stelle], [verbinden], [haeufigTippen], [langBauen, langWahl], [verbindenTippen]]);

  /* ======================= 7. Verneinung und Befehle ======================= */
  const BEF = [].concat(...D.befehle.map((e) => [].concat(e.de ? { id: '+' + e.en, en: e.en, de: e.de, nein: false } : [], e.nein ? { id: '-' + e.en, en: e.en, de: e.nein, nein: true } : [])));
  E.befehlListe = BEF;
  const BEF_SOL = 'Befehl: Grundform ohne Subjekt. Verbot: Don’t + Grundform, auch bei be (Don’t be late!).';
  const befehlWahl = (R, fix) => {
    const e = nimm(R, BEF, fix, byId), [v, ...r] = e.en.split(' '), rest = r.join(' '), a = e.nein ? `Don't ${e.en}!` : cap(e.en) + '!';
    const l = e.nein
      ? [[a], [`Not ${e.en}!`, 'not allein reicht nicht. Ein Verbot beginnt mit einem Hilfsverb.'], [`Doesn't ${e.en}!`, 'Bei einem Befehl sprichst du jemanden an. Das ist die Form für he, she, it.'], [cap(e.en) + '!', 'Das ist genau das Gegenteil: So soll man es tun.']]
      : [[a], [`To ${e.en}!`, 'Ein Befehl beginnt mit der Grundform ohne to.'], [cap(zu(E.s3(v), rest)) + '!', v === 'be' ? '„is“ ist keine Grundform. Ein Befehl beginnt mit der Grundform.' : 'Das -s gehört nur zu he, she, it. Ein Befehl steht in der Grundform.'], [`Don't ${e.en}!`, 'Das ist genau das Gegenteil: ein Verbot.']];
    return wahl({ k: 'befehl', id: e.id, q: 'Wie sagst du das auf Englisch?', de: e.de, options: auswahl(R, l), a, tip: e.nein ? 'Das ist ein Verbot. Mit welchem Wort beginnt es im Englischen?' : 'Welche Form des Verbs steht bei einem Befehl? Ein Subjekt brauchst du nicht.', sol: BEF_SOL, enL: a });
  };
  const verneint = (l, e) => satz(kurz(bau(l, e, 'nein').a));
  const aussage = (l, e) => satz(bau(l, e, 'aussage').a);
  E.verneint = verneint;
  E.aussage = aussage;
  const NEG = { am: "'m not", is: "isn't", are: "aren't", do: "don't", does: "doesn't", have: "haven't", has: "hasn't", can: "can't" };
  const auxOf = (l, e) => ({ tun: tut, sein: be, haben: have, koennen: () => 'can' }[l](e));
  E.auxOf = auxOf;
  const NEG_SOL = { tun: 'Vollverben verneinst du mit don’t oder (bei he, she, it) mit doesn’t. Das Verb bleibt in der Grundform.', sein: 'be verneinst du direkt: I’m not, he/she/it isn’t, we/you/they aren’t.', haben: 'have got verneinst du direkt: haven’t got, bei he, she, it hasn’t got.', koennen: 'can verneinst du direkt: can’t. Es bleibt bei allen Personen gleich.' };
  const NEG_TIPP = 'Welches Verb steht im ersten Satz: be, have got, can oder ein Vollverb? Davon hängt ab, wie du verneinst.';
  /** Satz mit Lücke für das verneinte (Hilfs-)Verb */
  const negLuecke = (l, e) => (l === 'tun' ? zu(e.s, '___', e.v, ...teile(e)) : l === 'sein' ? zu(e.s, '___', e.c, e.x) : l === 'haben' ? zu(e.s, '___ got', e.o) : zu(e.s, '___', e.v, e.rest));
  const negForm = (l, e) => (l === 'sein' && be(e) === 'am' ? 'am not' : NEG[auxOf(l, e)]);
  function negWhy(l, e, x) {
    const person = { "isn't": 'be', "aren't": 'be', "am not": 'be', "hasn't": 'have got', "haven't": 'have got', "don't": 'einem Vollverb', "doesn't": 'einem Vollverb', "can't": 'can' }[x];
    const soll = { tun: 'einem Vollverb', sein: 'be', haben: 'have got', koennen: 'can' }[l];
    if (x === "don't can" || x === "doesn't can") return 'can ist selbst ein Hilfsverb und braucht kein do.';
    if (x === 'not can') return 'not steht hinter can, nicht davor.';
    if (person !== soll) return `So verneinst du einen Satz mit ${person}. Im ersten Satz steht aber ${l === 'tun' ? 'ein Vollverb' : `eine Form von ${soll}`.replace('eine Form von can', 'can')}.`;
    return `Die Art der Verneinung stimmt, aber die Form passt nicht zu ${wen(e)}.`;
  }
  const negWahl = (namen) => { const liste = alle(namen, keinFakt); return (R, fix) => {
    const { l, e, id } = nimm(R, liste, fix, byId), a = negForm(l, e), d = istDritte(e);
    const l2 = l === 'tun' ? [d ? "don't" : "doesn't", d ? "isn't" : "aren't", d ? "hasn't" : "haven't"] : l === 'sein' ? [a === "isn't" ? "aren't" : "isn't", d ? "doesn't" : "don't", d ? "hasn't" : "haven't"] : l === 'haben' ? [d ? "haven't" : "hasn't", d ? "isn't" : "aren't", d ? "doesn't" : "don't"] : [d ? "doesn't can" : "don't can", 'not can', d ? "isn't" : "aren't"];
    return wahl({ k: 'verneinen-waehlen', id, q: 'Verneine den Satz. Was passt in die Lücke?', oben: aussage(l, e), satz: satz(negLuecke(l, e)), options: auswahl(R, [[a]].concat(l2.map((x) => [x, negWhy(l, e, x)]))), a, tip: NEG_TIPP, sol: NEG_SOL[l], en: aussage(l, e), enL: satz(negLuecke(l, e).replace('___', a)) });
  }; };
  const negBau = (l) => { const liste = alle([l], keinFakt); return (R, fix) => {
    const { e, id } = nimm(R, liste, fix, byId), d = istDritte(e), b = bau(l, e, 'nein'), a = negForm(l, e);
    const st = l === 'tun' ? [e.s, a, e.v].concat(teile(e)) : l === 'sein' ? [e.s, a, e.c].concat(e.x || []) : l === 'haben' ? [e.s, a, 'got', e.o] : [e.s, a, e.v, e.rest];
    const extra = l === 'tun' ? (d ? ["don't", E.s3(e.v)] : ["doesn't", 'not']) : l === 'sein' ? [a === "isn't" ? "aren't" : "isn't", d ? "doesn't" : "don't"] : l === 'haben' ? [d ? "haven't" : "hasn't", d ? "doesn't" : "don't"] : [E.s3(e.v), 'not'];
    const regeln = l === 'tun' ? [(g) => (!d && g.roh.includes('not') ? 'Das Wort not steckt schon in der Kurzform mit n’t. Ein zweites brauchst du nicht.' : null)].concat(E.regelnDo(e, false)) : l === 'sein' ? [(g) => (g.hat('do') || g.hat('does') ? 'be verneinst du direkt mit not, ohne do.' : g.roh.includes(extra[0]) ? BE_WHY(e) : null)] : l === 'haben' ? [(g) => (g.hat('do') || g.hat('does') ? 'Steht got im Satz, verneinst du have oder has direkt, ohne do.' : g.roh.includes(extra[0]) ? ERS(e, 'passt die andere Form.') : null)] : [(g) => (g.roh.includes(extra[0]) ? 'Nach can’t steht die Grundform ohne -s.' : g.roh.includes('not') ? 'Das Wort not steckt schon in can’t.' : null)];
    return bauen(R, { k: 'verneinung-bauen', id, q: 'Baue die Verneinung. ' + mitZahl(2), oben: aussage(l, e), en: aussage(l, e), steine: st, extra, acc: b.acc, loesung: verneint(l, e), ende: '.', regeln, ordnung: 'Alle Wörter stimmen, nur die Reihenfolge noch nicht. Die Verneinung steht vor dem Vollverb oder direkt an der Stelle von be, have und can.', tip: l === 'tun' ? 'Im Satz steht ein Vollverb. Welches Hilfsverb hilft bei der Verneinung, und in welcher Form steht das Vollverb danach?' : NEG_TIPP, sol: NEG_SOL[l] });
  }; };
  const verbotBau = (R, fix) => {
    const e = nimm(R, BEF.filter((x) => x.nein), fix, byId), [v, ...r] = e.en.split(' '), x = `don't ${e.en}`, s3 = E.s3(v);
    return bauen(R, { k: 'verbot-bauen', id: e.id, q: 'Baue das Verbot auf Englisch. ' + mitZahl(2), de: e.de, steine: ["don't", v].concat(r.length ? r.join(' ') : []), extra: ['not', v === 'be' ? 'are' : s3], acc: [x], loesung: satz(x, '!'), ende: '!', regeln: [(g) => (g.roh.includes('not') ? 'not allein reicht nicht. Ein Verbot beginnt mit der Kurzform von do not.' : null), (g) => (g.roh.includes(v === 'be' ? 'are' : s3) ? 'Bei Befehlen und Verboten steht das Verb in der Grundform.' : null)], ordnung: 'Die Reihenfolge stimmt noch nicht. Ein Verbot beginnt mit dem Hilfsverb, dann folgt die Grundform.', tip: 'Womit beginnt ein Verbot? Danach steht die Grundform.', sol: BEF_SOL });
  };
  const NEGLISTE = alle(['tun', 'haben', 'sein', 'koennen'], keinFakt);
  const negTippen = (R, fix) => {
    const { l, e, id } = nimm(R, NEGLISTE.filter((x) => x.l !== 'koennen'), fix, byId), d = istDritte(e), h = l === 'tun' ? `not / ${e.v}` : l === 'sein' ? 'not / be' : 'not / have got';
    const a = l === 'tun' ? [`${tut(e)} not ${e.v}`] : l === 'sein' ? [`${be(e)} not`] : [`${have(e)} not got`, `${tut(e)} not have`];
    const x = l === 'tun' ? zu(e.s, '[[0]]', ...teile(e)) : l === 'sein' ? zu(e.s, '[[0]]', e.c, e.x) : zu(e.s, '[[0]]', e.o);
    const regeln = l === 'tun' ? E.regelnDo(e, false).map((f) => (g) => { const w = E.lang(g); return f({ w, roh: g.split(' '), nein: w.includes('not'), text: w.join(' '), hat: (...y) => y.every((z) => w.includes(z)), n: (z) => w.filter((y) => y === z).length }); }).concat((g) => (E.lang(g).slice(0, 2).join(' ') === `${tut(e)} not` ? 'Das Hilfsverb und not stimmen. Danach gehört das Verb aus der Klammer in der Grundform.' : null)) : [
      (g) => (/\b(was|were|had|did)(n't)?\b/.test(g) ? 'Das ist eine Form der Vergangenheit. Der Satz steht im simple present (Gegenwart).' : null),
      (g) => (/\bdo\b|\bdoes\b|\bdon't\b|\bdoesn't\b/.test(g) && l === 'sein' ? 'be verneinst du direkt mit not, ohne do.' : null),
      (g) => (!/n't|\bnot\b/.test(g) ? 'Es fehlt noch die Verneinung mit not oder n’t.' : null),
      (g) => (l === 'haben' && !/got$|have$/.test(g) ? 'Am Ende der Lücke fehlt noch ein Teil von have got.' : null),
      (g) => (l === 'haben' && /\b(is|are|am)\b|\b(isn't|aren't)\b/.test(g) ? 'got gehört zu have oder has, nicht zu einer Form von be.' : null),
      () => ERS(e, 'gehört eine andere Form.'),
    ];
    return luecken({ k: 'verneinung-tippen', id, q: 'Setze die Wörter in Klammern verneint in die Lücke. Alle Sätze stehen im simple present (Gegenwart). Kurzform und Langform sind richtig.', text: satz(x), gaps: [{ a: a.map((y) => (l === 'sein' ? kurz(y).replace("I'm", 'am') : kurz(y))), hint: h, regeln }], tip: l === 'tun' ? 'Das ist ein Vollverb: Du brauchst ein Hilfsverb und not. Prüfe, ob das Subjekt he, she, it oder etwas anderes ist.' : 'Dieses Verb verneinst du ohne do. Prüfe, ob das Subjekt he, she, it oder etwas anderes ist.', sol: NEG_SOL[l] });
  };
  const negFehlerArten = [].concat(
    D.tun.filter(keinFakt).filter(istDritte).map((e) => ({ id: 's:' + e.id, l: 'tun', e, art: 's' })),
    D.tun.filter(keinFakt).map((e) => ({ id: 'd:' + e.id, l: 'tun', e, art: 'd' })),
    D.tun.filter(keinFakt).map((e) => ({ id: 'b:' + e.id, l: 'tun', e, art: 'b' })),
    D.haben.filter(keinFakt).map((e) => ({ id: 'h:' + e.id, l: 'haben', e, art: 'h' })),
    D.sein.map((e) => ({ id: 'n:' + e.id, l: 'sein', e, art: 'n' }))
  );
  /** „up“ bei get up steht als eigenes Wort hinter dem Verb */
  const nachVerb = (e) => e.v.split(' ').slice(1).join(' ');
  const negFehler = (R, fix) => {
    const { id, l, e, art } = nimm(R, negFehlerArten, fix, byId), d = istDritte(e), n = negForm(l, e);
    const [s, f, r, warum] = {
      s: () => [zu(e.s, n, '§', nachVerb(e), ...teile(e)), E.s3(e.v).split(' ')[0], e.v.split(' ')[0], 'Das -s steckt schon in doesn’t. Danach steht die Grundform.'],
      d: () => [zu(e.s, '§', e.v, ...teile(e)), d ? "don't" : "doesn't", n, ERS(e, `gehört ${d ? 'doesn’t' : 'don’t'}.`)],
      b: () => [zu(e.s, '§', e.v, ...teile(e)), pr(e)[0] === 'I' ? "aren't" : d ? "isn't" : "aren't", n, `„${e.v}“ ist ein Vollverb. Es wird mit ${d ? 'doesn’t' : 'don’t'} verneint, nicht mit be.`],
      h: () => [zu(e.s, '§ got', e.o), d ? "haven't" : "hasn't", n, ERS(e, `gehört ${n.replace("'", '’')} got.`)],
      n: () => [zu(e.s, '§', e.c, e.x), d ? "doesn't" : "don't", n, 'be verneinst du direkt mit not. do und does brauchst du nur bei Vollverben.'],
    }[art]();
    return fehler({ k: 'verneinung-fehler', id, q: 'In der Verneinung ist ein Wort falsch. Tippe es an und schreibe es richtig.', oben: aussage(l, e), en: aussage(l, e), satz: satz(s), falsch: f, richtig: [r], tippen: true, regeln: [(g) => (/^(don't|doesn't|do not|does not)$/.test(g) && art !== 's' ? (art === 'd' ? ERS(e, 'passt die andere Form.') : '„' + g.replace(/'/g, '’') + '“ passt hier nicht. ' + (art === 'b' ? 'Prüfe, ob das Subjekt he, she, it oder etwas anderes ist.' : 'Dieses Verb verneinst du ohne do.')) : null), (g) => (art === 's' ? 'Nach doesn’t steht die Grundform des Verbs.' : null)], tip: 'Zwei Fragen: Stimmt das Hilfsverb? Und steht nach dem Hilfsverb die richtige Form des Verbs?', sol: warum });
  };
  const negSatz = (R, fix) => {
    const { l, e, id } = nimm(R, NEGLISTE, fix, byId), b = bau(l, e, 'nein');
    const regeln = l === 'tun' ? E.regelnDo(e, false) : [
      (g) => (g.hat('was') || g.hat('were') || g.hat('had') || g.hat('did') ? 'Das ist eine Form der Vergangenheit. Der Satz oben steht im simple present (Gegenwart), und dabei bleibt es.' : null),
      (g) => (!g.nein ? 'Dein Satz ist noch nicht verneint.' : null),
      (g) => (l !== 'haben' && zuVielDo(e, g) ? `${l === 'sein' ? 'be' : 'can'} verneinst du direkt mit not, ohne do.` : null),
      (g) => (l === 'haben' && (g.hat('do') || g.hat('does')) && g.hat('got') ? 'Entweder hasn’t got oder doesn’t have, aber nicht beides gemischt.' : null),
      (g) => { const a = auxOf(l, e), andere = { is: ['are', 'am'], are: ['is', 'am'], am: ['is', 'are'], has: ['have'], have: ['has'] }[a] || [], x = andere.find((y) => g.hat(y)); return x && !(l === 'haben' && g.hat('does')) ? `„${x}“ passt nicht zum Subjekt.` : null; },
    ];
    return tippen({ k: 'satz-verneinen', id, q: 'Verneine den Satz. Schreibe den ganzen Satz.', satz: aussage(l, e), en: aussage(l, e), acc: b.acc, loesung: verneint(l, e), regeln, ordnung: 'Alle Wörter stimmen, aber die Reihenfolge noch nicht. not gehört direkt hinter das (Hilfs-)Verb.', tip: NEG_TIPP, sol: NEG_SOL[l] });
  };
  const verbotSatz = (R, fix) => {
    const e = nimm(R, D.mussUm.filter((x) => x.a === "mustn't"), fix);
    return tippen({ k: 'verbot', id: e.satz, q: 'Mache aus der Regel ein kurzes Verbot, ohne Subjekt.', satz: `You mustn't ${e.rest}.`, en: `You mustn't ${e.rest}.`, acc: [`do not ${e.rest}`, `please do not ${e.rest}`, `do not ${e.rest} please`], loesung: `Don't ${e.rest}!`, regeln: [(g) => (g.hat('never') ? 'Mit never heißt es „niemals“. Schreibe das Verbot mit do und not.' : null), (g) => (g.hat('you') ? 'Ein Befehl hat kein Subjekt: Lass you weg.' : null), (g) => (g.hat('must') ? 'must gehört nicht in das kurze Verbot. Beginne mit einer Form von do.' : null), (g) => (!g.hat('do') && g.hat('not') ? 'Es fehlt noch das Hilfsverb do am Anfang.' : null), (g) => (!g.nein ? 'Dein Satz ist kein Verbot: Es fehlt die Verneinung.' : null)], tip: 'Ein Verbot ist ein verneinter Befehl. Womit beginnt er?', sol: BEF_SOL });
  };
  const NEIN = mix([[befehlWahl], [negWahl(['sein', 'haben', 'koennen'])], [negBau('tun')], [negWahl(['tun']), negWahl(['tun', 'sein', 'haben', 'koennen'])], [verbotBau, negBau('sein'), negBau('haben'), negBau('koennen')], [negTippen], [negFehler], [negSatz, negSatz, verbotSatz]]);

  /* ======================= 8. Fragen und Kurzantworten ======================= */
  const frage = (l, e) => satz(bau(l, e, 'frage').a, '?');
  const ohneWir = (e) => pr(e)[0] !== 'we';
  const FRAGEN = alle(['tun', 'sein', 'haben', 'koennen'], ohneWir);
  // Tatsachen (Spinnen haben acht Beine) bekommen nie die Antwort „No“
  const KA_SOL = 'Die Kurzantwort nimmt das Hilfsverb aus der Frage wieder auf: Do …? – Yes, I do. Is …? – No, he isn’t.';
  const kurzWahl = (R, fix) => {
    const { l, e, id } = nimm(R, FRAGEN, fix, byId), ja = R.chance(0.5) || !keinFakt(e), k = kurzantwort(l, e, ja), p = k.p, d = istDritte(e), a = k.voll;
    const aux = { tun: [d ? 'do' : 'does', d ? 'is' : p === 'I' ? 'am' : 'are'], sein: [d ? 'does' : 'do', d ? 'has' : 'have'], haben: [d ? 'have' : 'has', d ? 'is' : p === 'I' ? 'am' : 'are'], koennen: [d ? 'is' : p === 'I' ? 'am' : 'are', d ? 'has' : 'have'] }[l];
    const form = (x) => (ja ? `Yes, ${p} ${x}.` : `No, ${p}${x === 'am' ? "'m not" : ' ' + NEG[x]}.`);
    const why = (x) => ((l === 'tun' && /^do/.test(x)) || (l === 'haben' && /^ha/.test(x)) ? `Das richtige Hilfsverb, aber die Form passt nicht zu ${p}.` : `Die Frage beginnt mit „${cap(l === 'tun' ? tut(e) : l === 'koennen' ? 'can' : e.s === 'I' && l === 'sein' ? 'are' : auxOf(l, e))}“. Die Antwort braucht dasselbe Hilfsverb.`);
    const krumm = ja ? `Yes, ${p}${k.aux === 'am' ? '' : ' '}${k.nein}.` : `No, ${p} ${k.aux}.`;
    return wahl({ k: 'kurzantwort', id, q: 'Welche Kurzantwort passt zu der Frage?', satz: frage(l, e), options: auswahl(R, [[a], [form(aux[0]), why(aux[0])], [form(aux[1]), why(aux[1])], [krumm, 'Yes und eine Verneinung passen nicht zusammen, genauso wenig wie No ohne Verneinung.']]), a, tip: 'Mit welchem Wort beginnt die Frage? Dieses Hilfsverb brauchst du in der Antwort wieder.', sol: KA_SOL, en: frage(l, e), enL: `${frage(l, e)} – ${a}` });
  };
  const FW = { Who: 'Who fragt nach Personen: wer?', What: 'What fragt nach Dingen: was?', Where: 'Where fragt nach dem Ort: wo? wohin?', When: 'When fragt nach der Zeit: wann?', Why: 'Why fragt nach dem Grund: warum?', How: 'How fragt, wie etwas gemacht wird.', Whose: 'Whose fragt nach dem Besitzer: wessen?', "Who's": 'Who’s ist die Kurzform von „Who is“.', 'How much': 'How much fragt nach dem Preis oder einer Menge, die man nicht zählt.', 'How many': 'How many fragt nach der Anzahl zählbarer Dinge.', 'How old': 'How old fragt nach dem Alter.', 'How long': 'How long fragt nach der Dauer oder Länge.', 'What time': 'What time fragt nach der Uhrzeit.' };
  const frageWort = (R, fix) => {
    const e = nimm(R, D.fragewort, fix, (x) => x.frage);
    return wahl({ k: 'fragewort', id: e.frage, q: 'Lies auch die Antwort: Welches Fragewort fehlt?', satz: e.frage, antwort: e.antwort, options: auswahl(R, [[e.a]].concat(e.andere.split(',').map((x) => [x, FW[x]]))), a: e.a, tip: 'Die Antwort verrät es: Nennt sie eine Person, einen Ort, eine Zeit, einen Grund oder eine Zahl?', sol: FW[e.a], enL: `${e.frage.replace('___', e.a)} – ${e.antwort}` });
  };
  /** Bausteine einer Entscheidungsfrage */
  const frageSteine = (l, e) => { const s = du(e.s), a = e.s === 'I' || pr(e)[0] === 'we' ? { sein: 'are', haben: 'have', koennen: 'can', tun: 'do' }[l] : auxOf(l, e); return [a, s].concat(l === 'tun' ? [e.v].concat(teile(e).map(du)) : l === 'sein' ? [du(e.c)].concat(e.x || []) : l === 'haben' ? ['got', du(e.o)] : [e.v, du(e.rest)]); };
  const frageRegeln = (l, e) => (l === 'tun' ? E.regelnDo(e, true) : [
    (g) => (zuVielDo(e, g) ? (l === 'haben' && g.hat('have') && !g.hat('got') ? null : `Bei ${{ sein: 'be', haben: 'have got', koennen: 'can' }[l]} brauchst du in der Frage kein do.`) : null),
    (g) => { const a = auxOf(l, e), andere = { is: ['are', 'am'], are: ['is', 'am'], am: ['is'], has: ['have'], have: ['has'], can: ['is', 'are'] }[a].filter((x) => !(e.s === 'I' && x === 'are' && l === 'sein')), x = andere.find((y) => g.hat(y)); return x ? `„${x}“ passt hier nicht zum Subjekt oder zum Satz.` : null; },
  ]);
  const FR_ORD = 'Alle Wörter stimmen, nur die Reihenfolge noch nicht. In der Frage steht das Hilfsverb (oder be) vor dem Subjekt.';
  const frageBau = (namen) => { const liste = alle(namen); return (R, fix) => {
    const { l, e, id } = nimm(R, liste, fix, byId), d = istDritte(e), st = frageSteine(l, e), b = bau(l, e, 'frage');
    const extra = l === 'tun' ? [d ? 'do' : 'does', d ? E.s3(e.v) : /^you\b/.test(st[1]) ? 'is' : 'are'] : l === 'sein' ? [d ? 'does' : 'do'] : l === 'haben' ? [d ? 'have' : 'has'] : [d ? 'is' : 'are'];
    return bauen(R, { k: 'frage-bauen', id, q: `Stimmt das? Baue eine Frage dazu. ${mitZahl(extra.length)}`, oben: aussage(l, e), en: aussage(l, e), steine: st, extra, acc: b.acc, loesung: satz(b.a, '?'), ende: '?', regeln: frageRegeln(l, e), ordnung: FR_ORD, tip: l === 'tun' ? 'Im Satz steht ein Vollverb. Welches Hilfsverb eröffnet die Frage, und welche Form hat dann das Vollverb?' : 'Welches Wort aus dem Satz rückt in der Frage ganz nach vorn?', sol: l === 'tun' ? 'Do oder Does + Subjekt + Grundform. Das -s steckt schon in does.' : 'Bei be, have got und can tauschst du nur: Das Verb kommt vor das Subjekt. do brauchst du nicht.' });
  }; };
  const WF = [].concat(...Object.keys(L).map((l) => [].concat(...L[l].map((e) => 'SOPTCN'.split('').map((w) => ({ l, e, w, f: wfrage(l, e, w), id: `${l}:${e.id}:${w}` })).filter((x) => x.f)))));
  E.wfragen = WF;
  const W_WAS = { who: 'Die Stelle nennt eine Person.', whom: 'Die Stelle nennt eine Person.', what: 'Die Stelle nennt eine Sache.', where: 'Die Stelle nennt einen Ort.', when: 'Die Stelle nennt eine Zeit.', 'what time': 'Die Stelle nennt eine Uhrzeit.', 'how often': 'Die Stelle sagt, wie oft etwas geschieht.', 'how old': 'Die Stelle nennt das Alter.', 'how much': 'Die Stelle nennt einen Preis.', 'how many': 'Die Stelle nennt eine Anzahl.', 'what colour': 'Die Stelle nennt eine Farbe.' };
  E.wWas = W_WAS;
  const wRegeln = (x) => {
    const { l, e, w, f } = x, erste = uniq(f.acc.map((a) => E.lang(a)[0])).concat(w === 'O' && l === 'tun' ? 'which' : []);
    return [
      (g) => (!erste.includes(g.w[0]) && !(/^(on|at|in)$/.test(g.w[0]) && /^(what|which)$/.test(g.w[1] || '')) ? (/^(who|what|where|when|why|how|whose|which)$/.test(g.w[0] || '') ? `Das Fragewort passt nicht. ${W_WAS[f.wort]}` : 'Die Frage beginnt mit einem Fragewort. ' + W_WAS[f.wort]) : null),
      (g) => (w === 'S' && (g.hat('do') || g.hat('does')) && e.v !== 'do' ? 'Hier fragst du nach dem Subjekt selbst (wer?). Dann brauchst du kein do oder does.' : null),
      (g) => (w === 'S' && l === 'tun' && !g.hat(E.s3(e.v.split(' ')[0])) && g.hat(e.v.split(' ')[0]) ? 'Nach who als Subjekt steht das Verb mit -s, auch wenn es mehrere sein können.' : null),
      (g) => (w === 'S' && l !== 'tun' && g.w[1] === 'have' ? 'Nach who als Subjekt steht has.' : null),
    ].concat(w === 'S' ? [] : frageRegeln(l, e), w === 'S' ? [] : [(g) => (w !== 'S' && l !== 'tun' && !f.acc.some((a) => E.lang(a)[1] === g.w[1]) && w === 'C' && !/^how (old|much)|^what (time|colour|day|month)/.test(g.text) ? 'Nach dem Fragewort kommt gleich das Verb, dann das Subjekt.' : null)]);
  };
  const WF_SOL = (x) => (x.w === 'S' ? 'Du fragst nach dem Subjekt: Who + Verb, ohne do.' : x.l === 'tun' ? 'Fragewort + do oder does + Subjekt + Grundform.' : 'Fragewort + Verb + Subjekt. do brauchst du bei be und have got nicht.');
  const WFBAU = WF.filter((x) => x.l === 'tun' || x.w === 'S');
  const wBauen = (R, fix) => {
    const x = nimm(R, WFBAU, fix, byId), { l, e, w, f } = x, d = E.teil(e), dritte = istDritte(e);
    const re = [w !== 'O' && d.o, w !== 'P' && d.p, w !== 'T' && d.t].filter(Boolean);
    const st = w === 'S' ? (l === 'tun' ? ['who', E.s3(e.v)].concat(re) : l === 'haben' ? ['who', 'has', 'got', e.o] : ['who', 'can', e.v, e.rest]) : [f.wort, tut(e), du(e.s), e.v].concat(re.map(du));
    const extra = w === 'S' ? ['does'] : [{ O: 'where', P: 'what', T: 'who' }[w], dritte ? E.s3(e.v) : 'does'];
    return bauen(R, { k: 'w-frage-bauen', id: x.id, q: `Frage nach der markierten Stelle. Baue die Frage. ${mitZahl(extra.length)}`, satz: f.marke, en: f.marke.replace(/[[\]]/g, ''), steine: st, extra, acc: f.acc, loesung: satz(st.join(' '), '?'), ende: '?', regeln: wRegeln(x), ordnung: w === 'S' ? 'Die Reihenfolge stimmt noch nicht. Hier steht das Fragewort an der Stelle des Subjekts, gleich danach das Verb.' : 'Die Reihenfolge stimmt noch nicht: Fragewort, Hilfsverb, Subjekt, Verb und dann der Rest.', tip: 'Was nennt die markierte Stelle: eine Person, eine Sache, einen Ort oder eine Zeit? Damit findest du das Fragewort.', sol: WF_SOL(x) });
  };
  const KLASSE = { zeit: 1, uhr: 1, ort: 2, person: 3, grund: 4, preis: 5, menge: 5, zahl: 6, art: 7, alter: 8, besitz: 9, farbe: 10 };
  const paare = (R) => {
    const kl = R.sample([1, 2, 3, 4, 5, 6, 7, 8, 9, 10], 5), l = kl.map((k) => R.pick(D.fragewort.filter((e) => KLASSE[e.art] === k))), fr = (e) => e.frage.replace('___', e.a);
    return { type: 'match', k: 'frage-antwort', q: 'Welche Antwort gehört zu welcher Frage?', left: l.map(fr), right: R.shuffle(l.map((e) => e.antwort)), a: Object.fromEntries(l.map((e) => [fr(e), e.antwort])), why: Object.fromEntries(l.map((e) => [fr(e), FW[e.a] + (e.a === 'What' && e.art === 'farbe' ? ' Hier steht aber noch colour dabei: welche Farbe?' : '')])), tip: 'Unterstreiche in Gedanken das Fragewort: Fragt es nach Person, Ort, Zeit, Grund oder Zahl?', sol: 'Das Fragewort am Anfang entscheidet, welche Art von Antwort passt.' };
  };
  const auxTippen = (R, fix) => {
    const { l, e, id } = nimm(R, FRAGEN, fix, byId), nein = R.chance(0.5) && keinFakt(e), [a, s, ...r] = frageSteine(l, e), k = kurzantwort(l, e, !nein);
    const oben = nein ? verneint(l, e) : aussage(l, e), pron = e.s === 'I' ? ['I'] : uniq(pr(e).concat(e.s, du(e.s))), auxA = e.s === 'I' && l === 'sein' ? 'am' : auxOf(l, e);
    const acc = pron.map((p) => `${p} ${auxA}${nein ? ' not' : ''}`);
    const gut = (p) => `${p} ${nein ? k.nein : auxA}`.replace(" 'm", "'m");
    return luecken({
      k: 'frage-und-antwort', id, q: 'Was fehlt? Schreibe das Hilfsverb der Frage und die Kurzantwort (Pronomen und Hilfsverb).', oben, en: oben, text: `[[0]] ${zu(s, ...r)}? – ${nein ? 'No' : 'Yes'}, [[1]].`,
      gaps: [
        { a: [cap(a)], regeln: [(g) => (/^(do|does)$/.test(g) && l !== 'tun' ? 'Hier brauchst du kein do: Das passende Verb steht schon im Satz darüber.' : null), (g) => (l === 'tun' && !/^(do|does)$/.test(g) ? 'Im Satz darüber steht ein Vollverb. Welches Hilfsverb eröffnet dann die Frage?' : null), () => 'Das ist nicht die Form, die zum Subjekt der Frage passt.'] },
        { a: [gut(pron[0])].concat(acc), regeln: [
          (g) => (!new RegExp('^(' + pron.map(E.roh).join('|') + ')\\b').test(g) ? 'Die Kurzantwort beginnt mit dem passenden Pronomen für das Subjekt.' : null),
          (g) => (nein && !/n't|\bnot\b/.test(g) ? 'Nach No muss die Kurzantwort verneint sein.' : null),
          (g) => (!nein && /n't|\bnot\b/.test(g) ? 'Nach Yes darf die Kurzantwort nicht verneint sein.' : null),
          (g) => (g.split(' ').length === 1 ? 'Es fehlt noch das Hilfsverb. Es ist dasselbe wie in der Frage.' : null),
          () => 'Das Hilfsverb der Antwort muss zur Frage und zum Pronomen passen.',
        ] },
      ],
      tip: 'Der Satz oben hilft: Welches Verb steht darin? Und stimmt die Aussage, oder ist sie verneint?', sol: KA_SOL,
    });
  };
  const fragFehlerArten = [].concat(
    D.tun.filter(ohneWir).filter(istDritte).map((e) => ({ id: 's:' + e.id, l: 'tun', e, art: 's' })),
    D.tun.filter(ohneWir).map((e) => ({ id: 'd:' + e.id, l: 'tun', e, art: 'd' })),
    D.tun.filter(ohneWir).map((e) => ({ id: 'b:' + e.id, l: 'tun', e, art: 'b' })),
    D.haben.filter(ohneWir).filter((e) => e.s !== 'I').map((e) => ({ id: 'h:' + e.id, l: 'haben', e, art: 'h' })),
    alle(['tun', 'haben', 'koennen', 'sein'], ohneWir).map((x) => Object.assign({}, x, { id: 'k:' + x.id, art: 'k' }))
  );
  const fragFehler = (R, fix) => {
    const x = nimm(R, fragFehlerArten, fix, byId), { id, l, e, art } = x, d = istDritte(e), st = frageSteine(l, e), [a, s, v, ...r] = st;
    const [satzF, f, w, warum] = {
      s: () => [zu(a, s, '§', nachVerb(e), ...r) + '?', E.s3(e.v).split(' ')[0], e.v.split(' ')[0], 'Das -s steckt schon in Does. Danach steht die Grundform.'],
      d: () => [zu('§', s, v, ...r) + '?', d ? 'do' : 'does', a, `${d ? 'Zu he, she, it gehört Does.' : 'Zu I, you, we, they gehört Do.'}`],
      b: () => [zu('§', s, v, ...r) + '?', d ? 'is' : 'are', a, `„${e.v}“ ist ein Vollverb. Die Frage beginnt darum mit Do oder Does, nicht mit be.`],
      h: () => [zu('§', s, v, ...r) + '?', d ? 'have' : 'has', a, ERS(e, `gehört ${cap(a)} … got?`)],
      k: () => { const p = kurzantwort(l, e, true).p, aux = kurzantwort(l, e, true).aux; return [`${zu(...st)}? – Yes, ${p} §.`, l === 'tun' ? (d ? 'is' : p === 'I' ? 'am' : 'are') : d ? 'does' : 'do', aux, `Die Antwort nimmt das Hilfsverb der Frage auf: ${cap(a)} …? – Yes, ${p} ${aux}.`]; },
    }[art]();
    return fehler({ k: art === 'k' ? 'kurzantwort-fehler' : 'frage-fehler', id, q: `In der Frage${art === 'k' ? ' oder der Antwort' : ''} ist ein Wort falsch. Tippe es an und schreibe es richtig.`, oben: aussage(l, e), en: aussage(l, e), satz: satz(satzF, ''), falsch: f, richtig: [w], tippen: true, regeln: [(g) => (art === 's' ? 'Nach Does steht die Grundform des Verbs.' : art === 'k' ? 'Die Kurzantwort nimmt das Hilfsverb aus der Frage wieder auf.' : /^(do|does|have|has)$/.test(g) ? 'Fast! Prüfe, welche Form zum Subjekt passt.' : null)], tip: 'Prüfe zuerst das Hilfsverb: Passt es zum Verb und zum Subjekt? Prüfe dann, welche Form danach steht.', sol: warum });
  };
  const wTippen = (R, fix) => {
    const x = nimm(R, WF, fix, byId), { e, f } = x, ich = /\b(I|my|we|our|us|me)\b/i.test(f.marke);
    return tippen({ k: 'w-frage-tippen', id: x.id, say: 'Frage nach der markierten Stelle. Schreibe die ganze Frage.', q: 'Frage nach der markierten Stelle. Schreibe die ganze Frage.' + (ich && x.w !== 'S' ? ' Denke daran: Aus I und we wird you, aus my und our wird your.' : ''), satz: f.marke, en: f.marke.replace(/[[\]]/g, ''), acc: f.acc, loesung: satz(f.a, '?'), regeln: wRegeln(x), ordnung: x.w === 'S' ? 'Alle Wörter stimmen, nur die Reihenfolge noch nicht: Fragewort, Verb und dann der Rest.' : 'Alle Wörter stimmen, nur die Reihenfolge noch nicht: Fragewort, (Hilfs-)Verb, Subjekt und dann der Rest.', tip: 'Was nennt die markierte Stelle? Suche zuerst das Fragewort. Dann: Brauchst du do oder does, oder reicht be, have got oder can?', sol: W_WAS[f.wort] + ' ' + WF_SOL(x) });
  };
  const FRAGE = mix([[kurzWahl], [frageWort], [frageBau(['sein', 'haben', 'koennen'])], [frageBau(['tun'])], [wBauen, wBauen, paare], [auxTippen], [fragFehler], [wTippen]]);

  E.skills.push(
    {
      id: 'e5-grammar-verben', title: 'be, have got, can, must', icon: '🧰',
      levels: ['am, is, are', 'has got, have got; be oder have got', 'Sätze mit be, have got und can bauen', 'can und can’t; die Form nach can', 'must, mustn’t, needn’t', 'Formen in kurzen Texten selbst schreiben', 'Fehler bei be, have got, can und must finden', 'Regeln umformen; Texte mit neuem Subjekt schreiben'],
      card: { title: 'Vier wichtige Verben', text: ['Die Formen von „sein“ und „haben“ richten sich nach dem Subjekt. Die Wörter für „können“ und „müssen“ bleiben immer gleich, und danach steht die Grundform.', 'Vorsicht, Falle: Das verneinte Wort für „müssen“ bedeutet „nicht dürfen“. Für „nicht müssen“ gibt es ein eigenes Wort.'], pic: E.tafel(['I *am*   he/she/it *is*   we/you/they *are*', 'he/she/it *has got*   others: *have got*', "You *must* stop. You *mustn't* run.", "You *needn't* hurry."]).replace('others:', 'alle anderen:') },
      gen: VERBEN, start: 2, minVariety: 24,
    },
    {
      id: 'e5-grammar-satzbau', title: 'Wortstellung im Satz', icon: '🧱',
      levels: ['Den richtig gebauten Satz erkennen', 'Subjekt, Verb, Objekt aus Bausteinen', 'Ort vor Zeit', 'Die Stelle von always, often, never', 'Zwei Satzteile mit because, when, that verbinden', 'Häufigkeitswort einsetzen und den Satz schreiben', 'Lange Sätze mit sechs Bausteinen', 'Sätze verbinden: Bindewort und Verbform selbst wählen'],
      card: { title: 'Wortstellung', text: ['Im englischen Aussagesatz kommt zuerst das Subjekt, dann das Verb, dann das Objekt. Zwischen Verb und Objekt steht nichts.', 'Am Satzende gilt: Ort vor Zeit. Steht die Zeit am Anfang, bleibt das Subjekt trotzdem vor dem Verb.'], pic: E.tafel(['We play football *in the park* *after school*.', 'After school *we play* football.', 'She *always* plays.   She is *always* late.', 'I stay at home when *it rains*.']) },
      gen: SATZBAU, start: 2, minVariety: 24,
    },
    {
      id: 'e5-grammar-nein', title: 'Verneinung und Befehle', icon: '🛑',
      levels: ['Befehle und Verbote erkennen', 'isn’t, aren’t, hasn’t got, can’t', 'Verneinungen mit don’t und doesn’t bauen', 'Alle Arten der Verneinung gemischt', 'Verbote und Verneinungen bauen', 'Verneinte Verben selbst schreiben', 'Fehler in Verneinungen finden und verbessern', 'Ganze Sätze verneinen, Regeln als Verbot schreiben'],
      card: { title: 'Verneinung und Befehle', text: ['Die Verben für „sein“, „haben“ und „können“ verneinst du direkt. Bei allen anderen Verben hilft dir ein Hilfsverb, und das Vollverb steht dann in der Grundform.', 'Ein Befehl hat kein Subjekt. Ein Verbot beginnt immer mit dem gleichen Wort, auch vor „sein“.'], pic: E.tafel(["She *isn't* late.   He *hasn't got* a dog.", "I *don't* like tea.   She *doesn't* like tea.", "Open the door!   *Don't* open the door!", "*Don't be* late!"]) },
      gen: NEIN, start: 2, minVariety: 24,
    },
    {
      id: 'e5-grammar-fragen', title: 'Fragen und Kurzantworten', icon: '❓',
      levels: ['Die passende Kurzantwort wählen', 'Fragewörter: who, what, where, why …', 'Fragen mit be, have got und can bauen', 'Fragen mit do und does bauen', 'Nach einem markierten Satzteil fragen', 'Frage und Kurzantwort selbst ergänzen', 'Fehler in Fragen und Antworten finden', 'Ganze Fragen zum markierten Satzteil schreiben'],
      card: { title: 'Fragen und Kurzantworten', text: ['Bei „sein“, „haben“ und „können“ tauschst du nur: erst das Verb, dann das Subjekt. Bei Vollverben brauchst du vorn ein Hilfsverb.', 'Die Kurzantwort nimmt dieses Hilfsverb wieder auf. Fragst du nach dem Subjekt selbst (wer?), brauchst du kein zusätzliches Hilfsverb.'], pic: E.tafel(['*Is* he late? – Yes, he *is*.', "*Does* she like tea? – No, she *doesn't*.", 'Where *do* you live?', '*Who likes* tea?']) },
      gen: FRAGE, start: 2, minVariety: 24,
    }
  );
})();
