/* ==========================================================================
   Station „Grammar Workshop“ (E5.2): Vergleich englischer Antworten, Satzbau aus Satzteilen, Fehlerdiagnose und die Prüflogik der
   sechs Aufgabentypen. Reine Logik ohne Oberfläche (läuft auch in Node, tests/lib/e5-grammar-props.js). Vorher: e5-grammar-daten*.js.

   VERGLEICH (E.passt): Groß/klein, Satzzeichen, Bindestriche und Leerzeichen zählen nicht; gerade und typografische Apostrophe sind gleich;
   Kurz- und Langform sind gleich (don't = do not, he's = he is, he's got = he has got, can't = cannot); Zahlwort und Ziffer sind gleich;
   übliche amerikanische Schreibungen gelten. Fehlt ein Apostroph, ist es falsch (und die Erklärung sagt genau das).
   Gespeicherte Lösungen stehen in Langform oder mit eindeutiger Kurzform (n't, 'm, 're, 've); 's in einer Lösung ist immer der Genitiv.
   ========================================================================== */
(function () {
  'use strict';
  const LT = window.LT;
  const G = LT.gym;
  const E = G.e5grammar;

  /* ======================= Texte vergleichen ======================= */
  const US = { color: 'colour', colors: 'colours', colorful: 'colourful', favorite: 'favourite', gray: 'grey', neighbor: 'neighbour', neighbors: 'neighbours', theater: 'theatre', center: 'centre', harbor: 'harbour', math: 'maths', mom: 'mum', mommy: 'mummy', practice: 'practise', practices: 'practises', practiced: 'practised', practicing: 'practising', pajamas: 'pyjamas', jewelry: 'jewellery', oclock: "o'clock" };
  const ZAHL = { zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, fifteen: 15, twenty: 20, thirty: 30, forty: 40, fifty: 50, seventy: 70, ninety: 90 };
  const APO = /[’‘´`ʼ′]/g;
  const NT = { "isn't": 'is not', "aren't": 'are not', "don't": 'do not', "doesn't": 'does not', "haven't": 'have not', "hasn't": 'has not', "can't": 'can not', "mustn't": 'must not', "needn't": 'need not', "didn't": 'did not', "wasn't": 'was not', "weren't": 'were not', cannot: 'can not' };
  const roh = (s) => String(s == null ? '' : s).toLowerCase().replace(APO, "'").replace(/[.,!?;:"“”„…()–—-]/g, ' ').replace(/\bo clock\b/g, "o'clock").replace(/\s+/g, ' ').trim();
  const worte = (s) => { const r = roh(s); return r ? r.split(' ') : []; };
  E.roh = roh;
  /** Langform als Wortliste; 's bleibt stehen */
  function lang(s) {
    const out = [];
    worte(s).forEach((w) => {
      const us = (y) => (Object.prototype.hasOwnProperty.call(US, y) ? US[y] : y), gen = /^(.+?)('s|')$/.exec(w); // auch vor dem Genitiv: neighbor's, mom's
      let x = gen ? us(gen[1]) + gen[2] : us(w);
      if (NT[x]) { out.push(...NT[x].split(' ')); return; }
      const m = /^(.*)'(m|re|ve|ll)$/.exec(x);
      if (m && (m[2] !== 'm' || m[1] === 'i' || m[1] === '')) { if (m[1]) out.push(m[1]); out.push({ m: 'am', re: 'are', ve: 'have', ll: 'will' }[m[2]]); return; }
      if (Object.prototype.hasOwnProperty.call(ZAHL, x)) x = String(ZAHL[x]);
      if (/^\d+$/.test(x) && out.length && /^(hundred|thousand)$/.test(out[out.length - 1])) { out.push(x); return; }
      if ((x === 'hundred' || x === 'thousand') && /^\d+$/.test(out[out.length - 1] || '')) { out.push(String(Number(out.pop()) * (x === 'hundred' ? 100 : 1000))); return; }
      out.push(x);
    });
    return out;
  }
  E.lang = lang;
  /** Alle Lesarten einer Eingabe: 's kann is, has (nur vor got) oder Genitiv sein */
  function lesarten(s) {
    let list = [[]];
    const w = lang(s);
    w.forEach((x, i) => {
      const m = /^(.*)'s$/.exec(x);
      const form = m ? [[x], [m[1], 'is'].filter(Boolean)].concat(w[i + 1] === 'got' || (w[i + 1] === 'not' && w[i + 2] === 'got') ? [[m[1], 'has'].filter(Boolean)] : []) : [[x]];
      list = [].concat(...form.map((f) => list.map((l) => l.concat(f)))).slice(0, 64);
    });
    return list.map((l) => l.join(' '));
  }
  E.passt = function (liste, given) {
    const l = lesarten(given);
    return [].concat(liste).some((a) => l.includes(lang(a).join(' ')));
  };

  /* ======================= Formen ======================= */
  const DRITTE = ['he', 'she', 'it'];
  /** he/she/it-Form des Verbs (auch „get up“) */
  E.s3 = function (v) {
    const w = v.split(' '), x = w[0];
    w[0] = { have: 'has', do: 'does', go: 'goes', be: 'is' }[x] || (/[^aeiou]y$/.test(x) ? x.slice(0, -1) + 'ies' : /(s|sh|ch|x|o)$/.test(x) ? x + 'es' : x + 's');
    return w.join(' ');
  };
  const pr = (e) => (e.pr ? e.pr.split('~') : ['it']);
  const istDritte = (e) => DRITTE.includes(pr(e)[0]);
  const be = (e) => (pr(e)[0] === 'I' ? 'am' : istDritte(e) ? 'is' : 'are');
  const beFrage = (e, s) => (s === 'you' ? 'are' : be(e));
  const have = (e) => (istDritte(e) ? 'has' : 'have');
  const tut = (e) => (istDritte(e) ? 'does' : 'do');
  Object.assign(E, { pr, istDritte, be, have, tut });
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  E.cap = cap;
  /** Satz mit großem Anfang und Schlusszeichen */
  E.satz = (s, ende) => cap(s) + (ende == null ? '.' : ende);
  /** übliche Kurzformen für die Anzeige der Lösung */
  E.kurz = (s) => s.replace(/\b(is|are|does|do|has|have|must|need) not\b/g, "$1n't").replace(/\bcan not\b/g, "can't").replace(/\bI am\b/g, "I'm");
  /** Wer fragt, dreht um: my → your, I → you */
  const du = (s) => s.replace(/\bmy friends and I\b/gi, 'you and your friends').replace(/\b(my|our)\b/g, 'your').replace(/\bI\b/g, 'you').replace(/\b(me|us|we)\b/g, 'you');
  E.du = du;
  const ohneMarke = (s) => s.replace(/^[>@]/, '');
  const uniq = (l) => Array.from(new Set(l));
  E.uniq = uniq;

  /** Teile eines Satzes: { typ, s, obj, p, t, ziel } */
  const teil = (e) => ({ o: ohneMarke(e.o || ''), p: ohneMarke(e.p || ''), t: e.t || '', ziel: /^>/.test(e.p || ''), person: /^@/.test(e.o || '') });
  E.teil = teil;
  const fuege = (...l) => l.filter(Boolean).join(' ');
  /** Ort und Zeit anhängen, alle üblichen Folgen. front: Zeit darf vorn stehen, mit ort: true auch der Ort (klingt nur mit Objekt gut); streng: am Ende nur Ort vor Zeit */
  function folgen(kern, p, t, o = {}) {
    const out = [fuege(kern, p, t)];
    if (p && t && !o.streng) out.push(fuege(kern, t, p));
    if (/^(for|from) /.test(p)) o = Object.assign({}, o, { ort: false }); // „For us my dad makes pancakes“ klingt nicht
    if (o.front) {
      if (t) out.push(fuege(t, kern, p));
      if (p && !o.ziel && o.ort) out.push(fuege(p, kern, t));
      if (p && t && !o.ziel && o.ort) out.push(fuege(t, p, kern));
    }
    return uniq(out);
  }
  E.folgen = folgen;
  /* Zusatz bei be-Sätzen: this morning, on Mondays … darf vorn stehen, „in the circus“ nicht unbedingt */
  const istZeit = (x) => /^(today|tomorrow|tonight|this |on (Mon|Tues|Wednes|Thurs|Fri|Satur|Sun)|in the (morning|afternoon|evening))/.test(x);

  /** Aussage, Verneinung, Entscheidungsfrage aus einem Eintrag. liste ∈ tun | sein | haben | koennen. → { a: Lösung, acc: [alle gültigen] } (ohne Satzzeichen, klein) */
  E.bau = function (liste, e, art, o = {}) {
    const front = art !== 'frage';
    const S = art === 'frage' ? subjekte(e) : [{ s: e.s, f: (x) => x }];
    const acc = [];
    S.forEach(({ s, f }) => {
      if (liste === 'tun') {
        const d = teil(e), v = e.v, form = istDritte(e) ? E.s3(v) : v;
        const kern = art === 'aussage' ? [fuege(s, form, f(d.o))] : art === 'nein' ? [fuege(s, tut(e), 'not', v, f(d.o))] : [fuege(tut(e), s, v, f(d.o))];
        kern.forEach((k) => acc.push(...folgen(k, f(d.p), f(d.t), { front, ort: !!d.o, ziel: d.ziel, streng: o.streng })));
      } else if (liste === 'sein') {
        const c = f(e.c), x = f(e.x);
        const k = art === 'aussage' ? fuege(s, be(e), c) : art === 'nein' ? fuege(s, be(e), 'not', c) : fuege(beFrage(e, s), s, c);
        acc.push(fuege(k, x));
        if (x && front && istZeit(x)) acc.push(fuege(x, k));
      } else if (liste === 'haben') {
        const h = have(e), d = tut(e), x = f(e.o), ohne = x.replace(/^(a|an) /, ''), jede = /^(a|an|\d|two|three|four|six|eight|some) /.test(x) ? [x] : [x, 'any ' + x];
        if (art === 'aussage') acc.push(fuege(s, h, 'got', x), fuege(s, h, x));
        else if (art === 'nein') { jede.forEach((y) => acc.push(fuege(s, h, 'not got', y), fuege(s, d, 'not have', y))); if (ohne !== x || jede.length > 1) acc.push(fuege(s, h, 'got no', ohne), fuege(s, h, 'no', ohne)); } else jede.forEach((y) => acc.push(fuege(h, s, 'got', y), fuege(d, s, 'have', y)));
      } else {
        const r = f(e.rest);
        acc.push(art === 'aussage' ? fuege(s, 'can', e.v, r) : art === 'nein' ? fuege(s, 'can not', e.v, r) : fuege('can', s, e.v, r));
      }
    });
    return { a: acc[0], acc: uniq(acc) };
  };
  /** Subjekte in der Frage: your statt my; auch das Pronomen und die unveränderte Form gelten */
  function subjekte(e) {
    const p = pr(e);
    const gleich = (x) => x;
    if (e.s === 'I') return [{ s: 'you', f: du }];
    if (p[0] === 'we') return uniq([du(e.s), 'you']).map((s) => ({ s, f: du })).concat(uniq(['we', e.s]).map((s) => ({ s, f: (x) => x })));
    return [].concat(...uniq([du(e.s), e.s].concat(p)).map((s) => [{ s, f: du }, { s, f: gleich }]));
  }
  E.subjekte = subjekte;

  const wannWorte = (t) => {
    if (/o'clock|past|quarter|midnight/.test(t)) return ['what time', 'when', 'at what time'];
    if (/^every (day|week)$/.test(t)) return ['how often', 'when'];
    if (/^every/.test(t)) return ['when', 'how often'];
    if (/^(after|before) |^at (lunchtime|breakfast)$/.test(t)) return ['when', 'what time', 'at what time'];
    if (/^on [A-Z]/.test(t)) return ['when', 'what day', 'on what day', 'on which day', 'which day', 'on what days', 'what days', 'on which days'];
    if (/^in (Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)/.test(t)) return ['when', 'what month', 'in what month', 'in which month'];
    return ['when'];
  };
  /** Frage nach einem Satzteil: welcher ∈ S | O | P | T | C (Ergänzung bei be) | N (Anzahl bei have got). → { a, acc, marke: Aussage mit [Satzteil], wort } | null */
  E.wfrage = function (liste, e, welcher) {
    const acc = [];
    let marke, wort;
    if (liste === 'tun') {
      if (!/[SOPT]/.test(welcher)) return null;
      const d = teil(e), flags = e.m || '', form = istDritte(e) ? E.s3(e.v) : e.v;
      const satz = (m) => E.satz(fuege(m === 'S' ? '[' + cap(e.s) + ']' : e.s, form, m === 'O' ? '[' + d.o + ']' : d.o, m === 'P' ? '[' + d.p + ']' : d.p, m === 'T' ? '[' + d.t + ']' : d.t));
      const rest = (f, p, t) => uniq([].concat(...[[p, t], [p, ''], ['', t], ['', '']].map(([x, y]) => folgen('', f(x), f(y)))));
      if (welcher === 'S') {
        if (!/^(he|she|they)$/.test(pr(e)[0]) || /\b(her|his|their|my|our|us|me)\b/.test(fuege(d.o, d.p)) || flags.includes('f')) return null;
        rest((x) => x, d.p, d.t).forEach((r) => acc.push(fuege('who', E.s3(e.v), d.o, r)));
        wort = 'who';
      } else {
        const w = welcher === 'O' ? (!d.o ? null : d.person ? ['who', 'whom'] : ['what'].concat(e.wo ? e.wo.toLowerCase().split('~') : [])) : welcher === 'P' ? (d.p && !flags.includes('k') && !/^>down/.test(e.p) ? ['where'] : null) : d.t && !flags.includes('z') ? wannWorte(d.t) : null;
        if (!w) return null;
        wort = w[0];
        w.forEach((x) => subjekte(e).forEach(({ s, f }) => rest(f, welcher === 'P' ? '' : d.p, welcher === 'T' ? '' : d.t).forEach((r) => acc.push(fuege(x, tut(e), s, e.v, welcher === 'O' ? '' : f(d.o), r)))));
        // „Where does Max go to?“: Bei einem Ziel darf to am Ende der Verbgruppe stehen
        if (welcher === 'P' && /^>to /.test(e.p)) subjekte(e).forEach(({ s, f }) => [d.t, ''].forEach((t) => acc.push(fuege('where', tut(e), s, e.v, f(d.o), 'to', f(t)))));
      }
      marke = satz(welcher);
    } else if (liste === 'sein') {
      if (welcher !== 'C' || !e.w) return null;
      const w = e.w.toLowerCase().split('~');
      wort = w[0];
      if (w.includes('what day')) w.push('which day', 'on what day', 'on which day');
      if (w.includes('what month')) w.push('which month', 'in what month', 'in which month');
      if (wort === 'how much') subjekte(e).forEach(({ s }) => acc.push(fuege('how much', tut(e), s, 'cost'), fuege('what', tut(e), s, 'cost'), /^(it|they|he|she)$/.test(s) ? fuege('how much', tut(e), s, 'cost') : fuege('what is the price of', s)));
      w.forEach((x) => subjekte(e).forEach(({ s, f }) => { acc.push(fuege(x, beFrage(e, s), s, f(e.x))); if (e.x) acc.push(fuege(x, beFrage(e, s), s)); }));
      marke = E.satz(fuege(e.s, be(e), '[' + e.c + ']', e.x));
    } else if (liste === 'haben') {
      const m = /^(two thousand|two|three|four|six|eight) (\S+)( .*)?$/.exec(e.o);
      if (welcher === 'N') {
        if (!m) return null;
        wort = 'how many';
        const r = (m[3] || '').trim();
        subjekte(e).forEach(({ s }) => uniq([r, '']).forEach((x) => acc.push(fuege('how many', m[2], have(e), s, 'got', x), fuege('how many', m[2], tut(e), s, 'have', x))));
        marke = E.satz(fuege(e.s, have(e), 'got', '[' + m[1] + ']', m[2], r));
      } else if (welcher === 'S') {
        if (!/^(he|she)$/.test(pr(e)[0]) || pr(e).length > 1 || /\bus\b/.test(e.o)) return null;
        wort = 'who';
        acc.push(fuege('who has got', e.o), fuege('who has', e.o));
        marke = E.satz(fuege('[' + cap(e.s) + ']', have(e), 'got', e.o));
      } else return null;
    } else {
      if (welcher === 'S') {
        if (!/^(he|she|they)$/.test(pr(e)[0]) || pr(e).length > 1 || /f/.test(e.m || '') || /\b(her|his|their|our)\b/.test(e.rest)) return null;
        wort = 'who';
        acc.push(fuege('who can', e.v, e.rest));
        marke = E.satz(fuege('[' + cap(e.s) + ']', 'can', e.v, e.rest));
      } else return null;
    }
    const a = acc.find((x) => !/ cost$|^what is the price/.test(x));
    return { a, acc: uniq(acc), marke, wort };
  };

  /** Kurzantwort: ja/nein. → { p Pronomen, aux, voll: 'Yes, she does.' } */
  E.kurzantwort = function (liste, e, ja) {
    const p = e.s === 'I' ? 'I' : pr(e)[0];
    const aux = liste === 'tun' ? tut(e) : liste === 'sein' ? be(e) : liste === 'haben' ? have(e) : 'can';
    const nein = aux === 'am' ? "'m not" : { is: "isn't", are: "aren't", do: "don't", does: "doesn't", have: "haven't", has: "hasn't", can: "can't" }[aux];
    return { p, aux, nein, voll: ja ? `Yes, ${p} ${aux}.` : `No, ${p}${aux === 'am' ? '' : ' '}${nein}.` };
  };

  /* ======================= Diagnose ======================= */
  /** Ist das ein richtig geschriebenes englisches Wort (aus den Daten der Station)? Dann darf keine Erklärung von einem Schreibfehler reden. */
  let lexikon = null;
  E.bekannt = function (w) {
    if (!lexikon) {
      lexikon = new Set('a an the and or but so if because when that than then this these those there here i you he she it we they me him her us them my your his its our their mine yours is are am be was were been do does did done have has had got can could must may will would shall should not no any some much many few little lot lots of off from by with without for to at in on into onto up down out over under who what where when why how whose which every each all both most more only just also too very really quite never always often usually sometimes once again still already now today tomorrow yesterday one two three four five six seven eight nine ten men women children people good bad new old big small long short his hers ours theirs'.split(' '));
      const nimm = (x, f) => { if (typeof x === 'string') { if (!/^(de|cue|nein|grund|art|m|pr|f|id|muster|um)$/.test(f)) x.replace(APO, "'").toLowerCase().split(/[^a-z']+/).forEach((y) => { if (y) lexikon.add(y); }); } else if (x && typeof x === 'object') Object.keys(x).forEach((k) => { if (k !== 'falle') nimm(x[k], /^\d+$/.test(k) ? f : k); }); };
      nimm(E.daten, '');
    }
    const x = roh(w), y = lang(w);
    return lexikon.has(x) || (y.length > 0 && y.every((z) => lexikon.has(z) || /^\d+$/.test(z))) || lexikon.has(x.replace(/('s|')$/, '')) || (/[a-z]{2}s$/.test(x) && lexikon.has(x.slice(0, -1)) && E.s3(x.slice(0, -1)) === x);
  };
  /** Buchstabenabstand (für Tippfehler) */
  function abstand(a, b) {
    let v = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) {
      const n = [i];
      for (let j = 1; j <= b.length; j++) n[j] = Math.min(n[j - 1] + 1, v[j] + 1, v[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      v = n;
    }
    return v[b.length];
  }
  /** Wortweiser Abgleich → { d, op: [[art, wortDesKindes, wortDerLösung]] } */
  function abgleich(a, b) {
    const m = [];
    for (let i = 0; i <= a.length; i++) { m[i] = []; for (let j = 0; j <= b.length; j++) m[i][j] = !i ? j : !j ? i : Math.min(m[i - 1][j] + 1, m[i][j - 1] + 1, m[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); }
    const op = [];
    let i = a.length, j = b.length;
    while (i || j) {
      if (i && j && a[i - 1] === b[j - 1]) { i--; j--; } else if (i && j && m[i][j] === m[i - 1][j - 1] + 1) { op.unshift(['anders', a[i - 1], b[j - 1]]); i--; j--; } else if (i && m[i][j] === m[i - 1][j] + 1) { op.unshift(['zuviel', a[i - 1], null]); i--; } else { op.unshift(['fehlt', a[i - 1] || null, b[j - 1]]); j--; }
    }
    return { d: m[a.length][b.length], op };
  }
  const sortiert = (l) => l.slice().sort().join(' ');
  /**
   * Erklärung zu einem falschen Satz. regeln: [(g) => Text | null] der Aufgabe, g = { w: Wörter in Langform, roh: Wörter wie getippt, hat(…), text }.
   * Erst Apostroph, dann die Regeln der Aufgabe, dann Wortfolge, dann der Abgleich mit der nächsten gültigen Lösung.
   */
  E.diagnose = function (given, acc, regeln = [], ordnung) {
    const L = [].concat(acc).map(lang), r = worte(given);
    if (!r.length) return 'Hier steht noch nichts.';
    const ohne = (s) => s.replace(/'/g, '');
    const kurzformen = (a) => uniq([a, E.kurz(a)]).map((x) => ohne(roh(x)));
    if ([].concat(acc).some((a) => kurzformen(a).includes(ohne(r.join(' '))))) return 'Fast! Nur der Apostroph (’) fehlt oder steht an der falschen Stelle.';
    const les = lesarten(given).map((x) => x.split(' '));
    let best = null;
    les.forEach((w) => L.forEach((l) => { const x = abgleich(w, l); if (!best || x.d < best.d) best = Object.assign(x, { w, l }); }));
    const w = best.w, g = { w, roh: r, nein: w.includes('not') || w.includes('no') || r.some((x) => /n'|nt$/.test(x) && !/^(want|went|aunt|plant|elephant|restaurant)$/.test(x)), text: w.join(' '), hat: (...x) => x.every((y) => w.includes(y)), n: (x) => w.filter((y) => y === x).length };
    for (const f of regeln) { const t = f(g); if (t) return t; }
    if (les.some((x) => L.some((l) => sortiert(l) === sortiert(x)))) return ordnung || 'Alle Wörter sind richtig, aber die Reihenfolge stimmt noch nicht.';
    const tipp = best.op.find((o) => o[0] === 'anders' && o[1].length > 3 && o[2].length > 3 && abstand(o[1], o[2]) <= 2 && !E.bekannt(o[1]) && o[1].replace(/(es|s)$/, '') !== o[2].replace(/(es|s)$/, ''));
    const orig = String(given).split(/\s+/).map((x) => x.replace(/^[„“"(]+|[.,!?;:“”")]+$/g, ''));
    const zeig = (x) => (x === 'i' ? 'I' : orig.find((y) => roh(y) === x) || orig.find((y) => lang(y).join(' ') === x) || x);
    if (tipp) return `Prüfe die Schreibung von „${zeig(tipp[1])}“.`;
    const anders = best.op.find((o) => o[0] === 'anders');
    if (anders) return best.d > Math.max(2, best.l.length / 2) ? 'Dein Satz weicht noch an mehreren Stellen ab. Lies die Aufgabe noch einmal genau.' : `„${zeig(anders[1])}“ passt an dieser Stelle nicht.`;
    const zuviel = best.op.find((o) => o[0] === 'zuviel');
    if (zuviel) return `„${zeig(zuviel[1])}“ ist hier zu viel oder steht an der falschen Stelle.`;
    const fehlt = best.op.filter((o) => o[0] === 'fehlt');
    return fehlt.length > 1 ? 'Es fehlen noch Wörter.' : fehlt[0][1] ? `Hinter „${zeig(fehlt[0][1])}“ fehlt noch ein Wort.` : 'Am Anfang fehlt noch ein Wort.';
  };
  /** Regeln für do/does. info: { v Grundform, dritte, wer (Subjekt zum Nennen), frage } */
  E.regelnDo = (e, frage) => {
    const v = e.v.split(' ')[0], s = E.s3(v), dritte = istDritte(e), wer = pr(e)[0] === 'I' ? 'I' : e.s;
    const auxDo = (g) => g.hat('do') || g.hat('does');
    return [
      (g) => (g.hat('did') ? '„did“ und „didn’t“ gehören zur Vergangenheit (simple past). Hier geht es um das simple present: Da brauchst du do oder does.' : null),
      (g) => (v === 'do' && auxDo(g) && g.n('do') + g.n('does') < 2 ? 'Hier brauchst du do zweimal: einmal als Hilfsverb und einmal als Vollverb („machen“).' : null),
      (g) => (!auxDo(g) && (g.hat('is') || g.hat('are') || g.hat('am')) ? `„${v}“ ist ein Vollverb. ${frage ? 'Die Frage' : 'Die Verneinung'} bildest du darum mit do oder does, nicht mit einer Form von be.` : null),
      (g) => (!auxDo(g) ? (frage ? `In der Frage steht vor dem Subjekt do oder does. In deinem Satz fehlt es.` : g.nein ? `„not“ allein reicht bei einem Vollverb nicht: Es braucht do oder does davor.` : 'In deinem Satz fehlt die Verneinung mit do oder does und not.') : null),
      (g) => (dritte && g.hat('do') && !g.hat('does') && v !== 'do' ? `Zu „${wer}“ (${pr(e)[0]}) passt does, nicht do.` : null),
      (g) => (!dritte && g.hat('does') ? `Zu „${wer}“ passt do, nicht does.` : null),
      (g) => (dritte && (v === 'do' ? g.n('does') > 1 : g.hat('does') && g.hat(s)) ? `Das -s steckt schon in does. Danach steht die Grundform, nicht „${s}“.` : null),
      (g) => (!dritte && auxDo(g) && v !== 'do' && g.hat(s) ? `Nach ${frage ? 'do' : 'don’t'} steht die Grundform ohne -s, nicht „${s}“.` : null),
      (g) => (!frage && !g.nein ? 'Dein Satz ist noch nicht verneint: Es fehlt not (oder die Kurzform mit n’t).' : null),
    ];
  };

  /* ======================= Aufgabentypen: Prüflogik ======================= */
  const T = (E.types = {});
  const text = (s) => typeof s === 'string' && s.length > 1 && !/undefined|NaN|\[object|\*|~|§/.test(s);
  /* Felder über der Antwort: satz (englisch, [Markierung], ___), de (deutsche Bedeutung), oben (englische Vorgabe), bild (SVG) */
  const kopf = (t) => [].concat(t.satz != null && !text(t.satz) ? 'satz' : [], t.de != null && !text(t.de) ? 'de' : [], t.oben != null && !text(t.oben) ? 'oben' : [], t.bild && G.svgBad(t.bild) ? 'bild' : []);
  const leer = { ok: false, code: 'leer', wrong: [0], why: null };
  const wahl = G.types.choice;

  T.wahl = Object.assign({}, wahl, { lint: (t) => wahl.lint(t).concat(kopf(t), t.satz == null && t.de == null && t.oben == null && !t.bild ? 'nichts zu sehen' : []) });

  /* Bausteine: steine: [Text], a: [Index …], acc: [gültige Sätze], loesung: 'Satz.', rest: Zahl der überzähligen */
  const bauText = (t, given) => [].concat(given || []).map((i) => t.steine[Number(i)]).join(' ');
  T.bauen = {
    lint(t) {
      const bad = kopf(t);
      if (!Array.isArray(t.steine) || t.steine.length < 3 || t.steine.length > 10 || t.steine.some((x) => !x || /undefined/.test(x))) bad.push('steine: 3 bis 10');
      if (!t.acc || !t.acc.length) bad.push('acc fehlt');
      if (t.a.length !== t.steine.length - (t.rest || 0) || new Set(t.a).size !== t.a.length) bad.push('a: jeden nötigen Baustein genau einmal');
      if (!text(t.loesung) || !E.passt(t.acc, t.loesung) || !E.passt(t.acc, bauText(t, t.a))) bad.push('loesung passt nicht zu acc: ' + t.loesung);
      return bad;
    },
    check(t, given) {
      const g = [].concat(given || []);
      if (!g.length) return leer;
      const s = bauText(t, g), ok = E.passt(t.acc, s);
      let gut = 0; // so viele Bausteine vom Anfang an stimmen
      if (!ok) for (let n = 1; n <= g.length; n++) { const x = lang(bauText(t, g.slice(0, n))).join(' '); if (t.acc.some((a) => (lang(a).join(' ') + ' ').startsWith(x + ' '))) gut = n; else break; }
      return { ok, code: ok ? 'ok' : 'wert', wrong: ok ? [] : g.map((_, i) => i).filter((i) => i >= gut), why: null };
    },
    solution: (t) => t.a.map(String),
    wrong(t) {
      const a = t.a.map(String);
      for (let i = a.length - 1; i > 0; i--) for (let j = 0; j < i; j++) { const x = a.slice(); [x[i], x[j]] = [x[j], x[i]]; if (!T.bauen.check(t, x).ok) return x; }
      return a.slice(1);
    },
    solutionText: (t) => t.loesung,
    say: (t, res) => (res.wrong.length ? `Ab Baustein ${res.wrong[0] + 1} stimmt der Satz noch nicht.` : 'Der Satz stimmt noch nicht.'),
  };

  /* Ganzen Satz tippen: acc, loesung */
  T.tippen = {
    lint(t) { const bad = kopf(t); if (!t.acc || !t.acc.length) bad.push('acc fehlt'); if (!text(t.loesung) || !E.passt(t.acc, t.loesung)) bad.push('loesung passt nicht zu acc: ' + t.loesung); return bad; },
    check(t, given) { if (!roh(given)) return leer; const ok = E.passt(t.acc, given); return { ok, code: ok ? 'ok' : 'wert', wrong: ok ? [] : [0], why: null }; },
    solution: (t) => t.loesung,
    wrong: (t) => { const w = t.loesung.split(' '); return [w[1], w[0]].concat(w.slice(2)).join(' ') + ' too much'; },
    solutionText: (t) => t.loesung,
    say: () => 'Der Satz stimmt noch nicht.',
  };

  /* Lücken tippen: text mit [[0]], gaps: [{ a: [gültig …], hint }] */
  T.luecken = {
    lint(t) {
      const bad = kopf(t), n = (t.text.match(/\[\[\d\]\]/g) || []).length;
      if (!t.gaps.length || t.gaps.length > 4 || n !== t.gaps.length || t.gaps.some((_, i) => t.text.split(`[[${i}]]`).length !== 2)) bad.push('text: jede Lücke genau einmal');
      if (!text(t.text)) bad.push('text');
      t.gaps.forEach((g, i) => { if (!Array.isArray(g.a) || !g.a.length || g.a.some((x) => !String(x).trim())) bad.push('Lücke ' + i); });
      return bad;
    },
    check(t, given) {
      const g = [].concat(given || []);
      if (t.gaps.some((_, i) => !roh(g[i]))) return leer;
      const wrong = t.gaps.map((x, i) => (E.passt(x.a, g[i]) ? -1 : i)).filter((i) => i >= 0);
      return { ok: !wrong.length, code: wrong.length ? 'wert' : 'ok', wrong, why: null };
    },
    solution: (t) => t.gaps.map((g) => g.a[0]),
    wrong: (t) => t.gaps.map((g, i) => (i ? g.a[0] : 'xyz')),
    solutionText: (t) => t.text.replace(/\[\[(\d)\]\]/g, (m, i) => t.gaps[i].a[0]).replace(/\[([^\]]+)\]/g, '$1').replace(/ '(s|re|m|ve)\b/g, "'$1"),
    say: (t, res) => (res.wrong.length === 1 ? 'Eine Lücke stimmt noch nicht.' : `${res.wrong.length} Lücken stimmen noch nicht.`),
  };

  /* Fehler finden: worte: ['Two', 'childs', …] (mit Satzzeichen), i: Stelle, w: [richtig …]; tippen: false → nur antippen; zuviel: das Wort muss weg */
  T.fehler = {
    lint(t) {
      const bad = kopf(t);
      if (!Array.isArray(t.worte) || t.worte.length < 3 || !(t.i >= 0 && t.i < t.worte.length)) bad.push('worte/i');
      if (!t.zuviel && (!t.w || !t.w.length)) bad.push('w fehlt');
      if (t.w && E.passt(t.w, t.worte[t.i])) bad.push('das Wort ist gar nicht falsch: ' + t.worte[t.i]);
      if (!text(t.loesung)) bad.push('loesung');
      return bad;
    },
    check(t, given) {
      const g = [].concat(given == null ? [] : given);
      if (g[0] == null || g[0] === '') return leer;
      if (Number(g[0]) !== t.i) return { ok: false, code: 'stelle', wrong: [Number(g[0])], why: null };
      if (!t.tippen) return { ok: true, code: 'ok', wrong: [], why: null };
      if (!roh(g[1])) return leer;
      const ok = E.passt(t.w, g[1]);
      return { ok, code: ok ? 'ok' : 'wort', wrong: ok ? [] : [t.i], why: null };
    },
    solution: (t) => (t.tippen ? [String(t.i), t.w[0]] : [String(t.i)]),
    wrong: (t) => (t.tippen ? [String(t.i), 'xyz'] : [String(t.i ? 0 : 1)]),
    solutionText: (t) => t.loesung,
    say: (t, res) => (res.code === 'stelle' ? `„${t.worte[res.wrong[0]].replace(/[.,!?]+$/, '')}“ ist hier richtig.` : 'Die Stelle hast du gefunden, aber das neue Wort stimmt noch nicht.'),
  };

  /* Stelle antippen: worte, wort (einzusetzen), a: Index der Lücke (0 = vor dem ersten Wort), auch: weitere */
  T.stelle = {
    lint(t) { const bad = kopf(t); if (!t.worte || t.worte.length < 3 || !(t.a >= 0 && t.a <= t.worte.length) || !t.wort) bad.push('worte/a/wort'); if ((t.auch || []).length >= t.worte.length) bad.push('alles richtig'); return bad; },
    check(t, given) { if (given == null || given === '') return leer; const ok = [t.a].concat(t.auch || []).includes(Number(given)); return { ok, code: ok ? 'ok' : 'stelle', wrong: ok ? [] : [Number(given)], why: null }; },
    solution: (t) => String(t.a),
    wrong(t) { for (let i = t.worte.length - 1; i >= 0; i--) if (!T.stelle.check(t, i).ok) return String(i); return String(t.worte.length); },
    solutionText: (t) => E.cap(t.worte.slice(0, t.a).concat(t.wort, t.worte.slice(t.a)).join(' ')),
    say: () => 'An dieser Stelle steht das Wort normalerweise nicht.',
  };
  // Lösungstexte mit typografischem Apostroph
  Object.values(T).forEach((x) => { const f = x.solutionText; x.solutionText = (t) => f(t).replace(/'/g, '’'); });
})();
