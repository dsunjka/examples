/* ==========================================================================
   Station „Time Machine 5“ (E5.3, Klasse 5): Aufgabentypen (Prüflogik), Erzeuger und Fertigkeiten, ohne Oberfläche (die steht in e5-time.js).
   Vorher laden: e5-time-daten.js, e5-time-saetze.js, e5-time-formen.js, _rahmen.js. Prüfung: node tests/lint-e5-time.js (tests/lib/e5-time-props.js).

   Eigene Aufgabentypen (given = Antwort des Kindes; ziele/z = gesuchte Form, siehe e5-time-formen.js):
     e5-time-wahl    wie choice (eine Antwort), darüber ein englischer Satz: satz ('Emma ___ the ducks.'), wort
     e5-time-teile   Form aus Teilen bauen: slots [{ label, opts }], bau '{0} {1}ing', satz mit ___, z, a: [Teil …] ('–' = nichts). given: [Teil …]
     e5-time-legen   Satz (oder Wort) aus Kärtchen legen, manche bleiben übrig: tiles [{ v, text }], ok [[Text …] …], nach (Satzende), buchstaben,
                     satz (Vorgabe darüber), a: [v …]. given: [v …]
     e5-time-text    Text mit getippten Lücken: text 'Emma [[0]] (feed) …', gaps [{ z } | { grund, v, aus } | { saetze: […] }]. given: [Text …]
     e5-time-fehler  das falsche Verb antippen und verbessern: saetze [[{ w, p, z, ok }]], a: { i, w }. given: { i, w }
     e5-time-linie   Kärtchen auf die Zeitleiste oder in Körbe legen: karten [{ v, text }], zonen [{ v, text, unter }], art 'linie' | 'koerbe', a: { v: Zone }, why: { v: Text }
     e5-time-paare   wie match, meldet die Verben dem Sammelalbum
   Jede Aufgabe: say (deutscher Text für „Vorlesen“, ohne englische Wörter), wort (Vokabelhilfe), album: [Verben] fürs Sammelalbum.
   Vorlesen auf Englisch: nur mit englischer Gerätestimme (e5-time.js).
   ========================================================================== */
(function () {
  'use strict';
  const G = window.LT.gym;
  const T = G.e5time;
  const D = T.daten;
  const F = T.form;

  /* ======================= Hilfen ======================= */
  const uniq = (l) => Array.from(new Set(l));
  const cap = (s) => s[0].toLocaleUpperCase('en') + s.slice(1);
  /** kurze Kennung eines Eintrags (FNV-1a) */
  const kenn = (text) => { let h = 2166136261; for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h.toString(36); };
  T.kenn = kenn;
  const keyOf = (x) => kenn(typeof x === 'string' ? x : x.id || x.t || JSON.stringify(x));
  /** Zieht aus Listen und merkt sich, was es war: Beim Wiederholen (fix.id) kommt derselbe Eintrag, auch wenn die Daten gewachsen sind. */
  function Wahl(R, fix) {
    const alt = fix && fix.id ? String(fix.id).split('.') : [], ids = [];
    const nimm = (l, e) => { const k = alt[ids.length], x = (k && l.find((y) => keyOf(y) === k)) || e; ids.push(keyOf(x)); return x; };
    return {
      R,
      eins: (l) => nimm(l, R.pick(l)),
      mehr(l, n) { const s = R.sample(l, n), k = alt.slice(ids.length, ids.length + n).map((y) => l.find((x) => keyOf(x) === y)); const x = k.length === n && k.every(Boolean) && uniq(k).length === n ? k : s; x.forEach((y) => ids.push(keyOf(y))); return x; },
      id: () => ids.join('.'),
    };
  }
  const lowSub = (t) => (/^(My|The|We|They|He|She|It|Our|A|An|There|These|This)\b/.test(t) ? t[0].toLowerCase() + t.slice(1) : t);
  /** Wortgruppe an die Person anpassen: {his} bike, {a kite|kites} */
  const rest = (r, s) => r.replace(/\{his\}/g, s.poss || '').replace(/\{([^|{}]*)\|([^{}]*)\}/g, (m, a, b) => (s.p === 4 || s.p === 6 ? b : a));
  /** Wer fragt, sagt your statt my; nach I und We fragt man mit you. */
  const fragend = (s) => (s.p === 1 || s.p === 4 ? { t: 'you', pr: 'you', p: 2, poss: 'your' } : Object.assign({}, s, { t: lowSub(s.t).replace(/^(my|our) /, 'your ') }));
  const pron = (s) => ({ t: cap(s.pr), pr: s.pr, p: s.p, poss: s.poss });
  const mitZeit = (liste) => D.gruppen.filter(liste);
  const personenFuer = (g, z) => D.personen.filter((s) => (g === '*' || s.g === '*' || s.g === g) && !(z && z.ohneIch && (s.p === 1 || s.p === 4)));
  const wortZeile = (v, de) => (de && de.includes(' = ') ? de.split(' + ')[0] : `${v} = ${de || F.verb(v).de}`);
  /** Bedeutung im Satz: Manche Verben heißen mit dem nächsten Wort etwas anderes (get up, look for). [Verb, was folgt, Zeile] */
  const PHRASEN = [
    ['get', /^up\b/, 'get up = aufstehen'], ['wake', /^up\b/, 'wake up = aufwachen'], ['look', /^for\b/, 'look for = suchen'], ['fall', /^asleep/, 'fall asleep = einschlafen'], ['put', /^(it )?on\b/, 'put on = anziehen, aufsetzen'],
    ['put', /^in salt/, 'put in = hineintun'], ['ring', /^his mum/, 'ring = anrufen'], ['take', /^a photo/, 'take a photo = ein Foto machen'], ['take', /photos/, 'take photos = Fotos machen'], ['take', /^the map away/, 'take away = wegnehmen'],
    ['take', /^the wrong bag/, 'take = mitnehmen'], ['give', /^them back/, 'give back = zurückgeben'], ['leave', /^her jacket/, 'leave = liegen lassen'], ['leave', /^(at|ten|without)\b/, 'leave = abfahren'], ['ride', /double-decker/, 'ride on a bus = mit dem Bus fahren'],
    ['ride', /camel|pony/, 'ride = reiten'], ['ride', /bikes?\b/, 'ride a bike = Rad fahren'], ['have', /picnic/, 'have a picnic = ein Picknick machen'], ['have', /^lunch/, 'have lunch = zu Mittag essen'], ['keep', /./, 'keep = halten'], ['teach', /trick|dance/, 'teach = beibringen'],
    ['think', /^of\b/, 'think of = sich ausdenken'], ['think', /^about\b/, 'think about = nachdenken über'], ['study', /^the map/, 'study = genau ansehen'], ['come', /^second/, 'come second = Zweiter werden'], ['turn', /^around/, 'turn around = sich umdrehen'],
    ['jump', /^up\b/, 'jump up = hochspringen'], ['go', /^to bed/, 'go to bed = ins Bett gehen'], ['go', /^to (the seaside|London)/, 'go = gehen, fahren'], ['move', /^to\b/, 'move = umziehen'], ['paint', /room/, 'paint = streichen'],
    ['laugh', /^at\b/, 'laugh at = lachen über'], ['do', /^a handstand/, 'do a handstand = einen Handstand machen'], ['say', /^sorry/, 'say sorry = sich entschuldigen'], ['listen', /^to\b/, 'listen to = (an)hören'], ['finish', /talk/, 'finish = beenden'],
    ['hide', /^(behind|in the garden)/, 'hide = sich verstecken'], ['hide', /gold/, 'hide = verstecken'], ['spend', /money/, 'spend = (Geld) ausgeben'], ['spend', /./, 'spend = (Zeit) verbringen'], ['wake', /./, 'wake = wecken'],
  ];
  const glosse = (v, danach, de) => { const p = !de && PHRASEN.find((x) => x[0] === v && x[1].test((danach || '').trim())); return p ? p[2] : wortZeile(v, de); };
  const worte = (...l) => uniq(l.filter(Boolean)).join(' · ');
  const schlafend = (v) => (v === 'sleep' ? { ohneIch: true } : null); // „I am sleeping right now“ sagt niemand

  /* Signalwort für eine Wortgruppe → { w, pos: end | front | adv | vor, art } */
  const ART_GRUND = {
    H: (w) => `„${w}“ sagt, wie oft etwas passiert: simple present.`,
    N: (w) => `„${w}“ zeigt: Es passiert gerade jetzt. Also present progressive.`,
    P: (w) => `„${w}“ sagt: Das ist vorbei. Also simple past.`,
  };
  function signale(g, art, s, o = {}) {
    const out = [];
    if (art === 'H') {
      g.h.forEach((c) => { if (c === 'A') { if (!o.nurEnde) D.zeit.adv.forEach((w) => { if (!(o.ohneAlways && w === 'always')) out.push({ w, pos: 'adv' }); }); } else D.zeit.H[c].forEach((w) => { out.push({ w, pos: 'end' }); if (!o.nurEnde) out.push({ w, pos: 'front' }); }); });
    } else if (art === 'P') g.p.forEach((c) => D.zeit.P[c].forEach((w) => { out.push({ w, pos: 'end' }); if (!o.nurEnde) out.push({ w, pos: 'front' }); }));
    else {
      if (g.n.includes('x')) D.zeit.N.filter((w) => !(o.klar && w === 'now')).forEach((w) => { out.push({ w, pos: 'end' }); if (w === 'at the moment' && !o.nurEnde) out.push({ w, pos: 'front' }); });
      if (!o.nurEnde && s && (s.p === 3 || s.p === 6)) { if (g.n.includes('L')) out.push({ w: 'Look!', pos: 'vor' }, { w: 'Look! ', pos: 'vor' }); if (g.n.includes('l')) out.push({ w: 'Listen!', pos: 'vor' }, { w: 'Listen! ', pos: 'vor' }); }
    }
    return out.map((x) => ({ id: x.w + x.pos, w: x.w.trim(), pos: x.pos, art, grund: ART_GRUND[art](x.w.trim()) }));
  }
  /** Satz in Teile zerlegen: vor + Person (+ Häufigkeit) + [Verb] + nach */
  function bau(s, r, sig, ende = '.') {
    const front = sig && sig.pos === 'front', vor = !sig ? '' : sig.pos === 'vor' ? sig.w + ' ' : front ? cap(sig.w) + ' ' : '';
    return { vor: vor + (front ? lowSub(s.t) : s.t) + (sig && sig.pos === 'adv' ? ' ' + sig.w : ''), nach: (r ? ' ' + r : '') + (sig && sig.pos === 'end' ? ' ' + sig.w : '') + ende };
  }
  const setz = (b, m) => `${b.vor} ${m}${b.nach}`;
  const ziel = (v, z, s, o) => Object.assign({ v, z, p: s.p, s: { t: s.t, pr: s.pr } }, o);
  T.ZEITEN = { H: 'pres', N: 'prog', P: 'past' };
  /** Wortgruppe, Person und Signal für eine Zeit ziehen → { g, s, sig, z, b } */
  /** Einmalige Vorhaben: Ohne Zeitangabe klingen sie im simple present nicht nach Gewohnheit („Does she try a new recipe?“). */
  const EINMAL = ['try a new recipe', 'plan a trip to London', 'record a podcast', 'spend a week by the sea', 'chop vegetables for the soup', 'hurry to the bus stop', 'look for {his} keys', 'build {a sandcastle|sandcastles}', 'sell lemonade in front of the house', 'wear {a funny hat|funny hats}', 'whistle a funny tune', 'climb the old apple tree', 'call the cat', 'hide sweets under the bed', 'carry the shopping into the house', 'finish {his} homework before dinner', 'travel to Scotland', 'buy fresh bread'];
  EINMAL.forEach((id) => { if (!D.gruppen.some((g) => g.id === id)) throw new Error('Wortgruppe fehlt: ' + id); });
  function zieh(W, art, o = {}) {
    const g = W.eins(mitZeit((x) => !(art === 'H' && o.sig === false && EINMAL.includes(x.id)) && (o.sig === false || (art === 'H' ? x.h.length && (!o.nurEnde || x.h.some((c) => c !== 'A')) : art === 'N' ? x.n.length : x.p.length)) && (!o.filter || o.filter(x))));
    const s = W.eins(personenFuer(g.g, art === 'N' ? schlafend(g.v) : null).filter(o.person || (() => true)));
    const sig = o.sig === false ? null : W.eins(signale(g, art, s, o));
    const z = ziel(g.v, T.ZEITEN[art], s, Object.assign({ grund: sig ? sig.grund : null }, o.z));
    return { g, s, sig, z, r: rest(g.r, s), b: bau(s, rest(g.r, s), sig), wort: wortZeile(g.v, g.de) };
  }

  /* ---------------- Lösungsweg zu einer Form ---------------- */
  function weg(z) {
    const f = F.formen(z)[0].replace("n't", 'n’t'), V = z.v === 'be' ? null : F.verb(z.v), wer = F.wer(z), teil = z.teil || 'voll';
    if (z.v === 'be') return `${wer}: ${f}.`;
    if (teil === 'aux' || teil === 'neg' || teil === 'kurz') return `${z.z === 'past' ? 'Für alle Personen gleich' : wer}: ${f}.`;
    if (teil === 'haupt') return z.z === 'prog' ? `Verb mit -ing: ${f}. ${F.artIng(z.v) === 'nur' ? '' : F.regelIng(z.v)}`.trim() : `Nach dem Hilfsverb kommt die Grundform: ${f}.`;
    if (z.z === 'prog') return `${wer}: ${f}. ${F.artIng(z.v) === 'nur' ? '' : F.regelIng(z.v)}`.trim();
    if (z.neg) return `${z.z === 'past' ? 'Simple past verneint' : wer}: ${f}. Nach dem Hilfsverb steht die Grundform.`;
    if (z.z === 'pres') return z.p === 3 ? `${wer}, also mit -s: ${f}. ${F.artS(z.v) === 's' ? '' : F.regelS(z.v)}`.trim() : `${wer}: Grundform ohne -s: ${f}.`;
    if (V.past.length > 1 && V.album) return `Bei „${z.v}“ sind beide Formen richtig: ${V.past.join(' oder ')}.`;
    if (!V.reg) return `„${z.v}“ ist unregelmäßig: ${V.past.join(' oder ')}.`;
    return `„${z.v}“ ist regelmäßig: ${f}. ${F.artEd(z.v) === 'nur' ? '' : F.regelEd(z.v)}`.trim();
  }
  T.weg = weg;
  const wege = (l) => l.map(weg).join(' ');
  const kurz = (s, n = 400) => (s.length <= n ? s : s.slice(0, s.lastIndexOf('.', n - 1) + 1));

  const TIPP = {
    pres: 'Frage dich: Ist die Person he, she oder it? Nur dann bekommt das Verb ein -s.',
    presNeg: 'Bei he, she, it steht ein anderes Hilfsverb als bei den übrigen Personen. Danach kommt immer die Grundform, ohne -s.',
    presQ: 'Eine Frage beginnt mit dem Hilfsverb. Dann kommt die Person, dann die Grundform.',
    prog: 'Du brauchst zwei Teile: die passende Form von be und das Verb mit -ing. Achte auf die Schreibregel für -ing.',
    be: 'Ersetze die Person durch I, you, he, she, it, we oder they. Jede hat ihre feste Form von be.',
    progNeg: 'Verneint wird die Form von be: not (n’t) kommt gleich dahinter. Das Verb behält -ing.',
    progQ: 'In der Frage tauschen die Person und die Form von be die Plätze. Das Verb mit -ing steht dahinter.',
    wahl2: 'Suche das Signalwort: Sagt es, wie oft etwas passiert, oder dass es gerade jetzt passiert?',
    zustand: 'Frage dich: Tut hier jemand etwas? Oder geht es um Wissen, Mögen, Wollen oder Haben? Solche Zustände stehen nicht in der Verlaufsform.',
    ed: 'Schau auf das Ende des Verbs: stummes -e, Konsonant + y, oder kurzer Vokal mit nur einem Konsonanten?',
    past: 'Regelmäßige Verben enden im simple past auf -ed. Manche ändern dabei ihre Schreibung.',
    war: 'Zwei Formen gibt es: eine für I, he, she, it und eine für we, you, they.',
    did: 'Das Hilfsverb trägt schon die Vergangenheit. Das Verb danach bleibt in der Grundform.',
    didQ: 'Reihenfolge der Frage: Hilfsverb, Person, Grundform, Rest.',
    didW: 'Reihenfolge der Frage: Fragewort, Hilfsverb, Person, Grundform, Rest.',
    drei: 'Suche in jedem Satz das Signal: Wie oft? Gerade jetzt? Vorbei? Danach richtet sich die Zeit.',
    fehler: 'Prüfe jedes Verb einzeln: Passt es zur Person? Passt es zur Zeit? Ist es richtig geschrieben?',
  };

  /* Hilfe zu jedem Album-Verb: was sich im simple past ändert, ohne die Form zu nennen (Prüfung der Aussagen: tests/lib/e5-time-props.js) */
  D.hilfe = {};
  [
    ['Manche kurzen Verben verändern sich im simple past gar nicht. Gehört dieses dazu?', 'cost cut hit hurt put read'],
    ['Das simple past endet auf -ought oder -aught.', 'bring buy catch fight teach think'],
    ['Das simple past endet auf -ew.', 'draw fly grow know throw'],
    ['Nur ein Vokal ändert sich, alle anderen Buchstaben bleiben.', 'become begin come drink fall forget get give hold ring run sing sit swim win'],
    ['Das simple past hat ein o in der Mitte und ein -e am Ende.', 'break choose drive ride speak steal wake wear write'],
    ['Aus ee wird ein einfaches e.', 'feed meet'],
    ['Aus ee wird ein einfaches e, und am Ende steht -t.', 'feel keep sleep'],
    ['Nur der letzte Buchstabe ändert sich: Es steht dort ein -t.', 'build send spend'],
    ['Das simple past endet auf -old.', 'sell tell'],
    ['Zwei Formen sind richtig: eine mit -ed und eine mit -t.', 'burn dream learn smell spell'],
    ['Das simple past endet auf -aid.', 'pay say'],
    ['In der Mitte steht ein doppelter Vokal.', 'stand take understand'],
    ['Das simple past ist einen Buchstaben kürzer.', 'have hide'],
    ['Nur ein Konsonant ändert sich.', 'make'],
    ['Ein Buchstabe kommt am Ende dazu.', 'hear'],
    ['Aus einem Vokal werden zwei. Zusammen klingen sie wie „au“.', 'find'],
    ['Der Anfang bleibt, und am Ende steht ein -t.', 'leave lose'],
    ['Der erste Buchstabe bleibt, am Ende steht ein -w.', 'see'],
    ['Es sind dieselben Buchstaben, nur anders geordnet.', 'eat'],
    ['Das simple past sieht ganz anders aus und beginnt mit w.', 'go'],
    ['Du kennst die Form aus Fragen: Sie ist auch das Hilfsverb der Vergangenheit.', 'do'],
  ].forEach(([satz, l]) => l.split(' ').forEach((v) => { D.hilfe[v] = satz; }));
  /** Tipp zu genau den gefragten Verben, bei mehreren Lücken zu den ersten drei (in der Reihenfolge der Lücken) */
  function unregTipp(l) {
    if (l.length === 1) return `Dieses Verb hat eine eigene Form, nicht einfach -ed. ${D.hilfe[l[0]]}`.replace(', nicht einfach -ed. Zwei', '. Zwei');
    return l.map((v, i) => (D.hilfe[v] ? `Lücke ${i + 1}: ${D.hilfe[v]}` : null)).filter(Boolean).slice(0, 3).join(' ');
  }

  /* ======================= Aufgabentypen: Prüflogik ======================= */
  const T_ = (T.types = {});
  const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  T_['e5-time-wahl'] = Object.assign({}, G.types.choice, {
    lint(t) { const b = G.types.choice.lint(t); if (typeof t.satz !== 'string' || t.satz.length < 3) b.push('satz fehlt'); return b; },
    solutionText(t) { const a = G.types.choice.solutionText(t); return t.satz.includes('___') ? t.satz.replace('___', a) : a; },
  });
  T_['e5-time-paare'] = Object.assign({}, G.types.match);

  const zusammen = (t, g) => t.bau.replace(/\{(\d)\}/g, (m, i) => (g[Number(i)] === '–' ? '' : g[Number(i)])).trim();
  T.zusammen = zusammen;
  const kombis = (t) => t.slots.reduce((l, s) => [].concat(...l.map((x) => s.opts.map((o) => x.concat(o)))), [[]]);
  T_['e5-time-teile'] = {
    lint(t) {
      const b = [];
      if (!t.satz.includes('___')) b.push('satz ohne ___');
      if (t.slots.length < 1 || t.slots.some((s, i) => s.opts.length < 2 || uniq(s.opts).length !== s.opts.length || !t.bau.includes(`{${i}}`))) b.push('slots');
      if (t.a.some((x, i) => !t.slots[i].opts.includes(x)) || !F.gilt(t.z, zusammen(t, t.a))) b.push('a');
      return b;
    },
    check(t, g) {
      const ok = Array.isArray(g) && g.length === t.slots.length && F.gilt(t.z, zusammen(t, g));
      let best = null;
      if (!ok) kombis(t).filter((x) => F.gilt(t.z, zusammen(t, x))).forEach((x) => { const w = x.map((o, i) => (o === (g || [])[i] ? -1 : i)).filter((i) => i >= 0); if (!best || w.length < best.length) best = w; });
      return { ok, code: ok ? 'ok' : 'wert', wrong: ok ? [] : best, why: null };
    },
    solution: (t) => t.a.slice(),
    wrong(t) { return kombis(t).find((x) => !F.gilt(t.z, zusammen(t, x))); },
    solutionText: (t) => t.satz.replace('___', zusammen(t, t.a)),
    say: () => 'Diese Form passt noch nicht.',
  };

  const legText = (t, g) => g.map((v) => { const x = t.tiles.find((y) => y.v === v); return x ? x.text : '?'; });
  const legSatz = (t, w) => (t.buchstaben ? w.join('') : cap(w.join(' ')) + (t.nach || ''));
  T.legText = legText; T.legSatz = legSatz;
  T_['e5-time-legen'] = {
    lint(t) {
      const b = [], v = t.tiles.map((x) => x.v);
      if (t.tiles.length < 3 || t.tiles.length > 11 || uniq(v).length !== v.length) b.push('tiles');
      if (!t.ok.length || !t.ok.some((x) => eq(x, legText(t, t.a)))) b.push('a passt nicht zu ok');
      return b;
    },
    check(t, g) {
      const w = legText(t, g || []);
      let best = null;
      t.ok.forEach((o) => { const f = w.map((x, i) => (x === o[i] ? -1 : i)).filter((i) => i >= 0); if (!best || f.length < best.length) best = f; });
      const ok = t.ok.some((o) => eq(o, w));
      return { ok, code: ok ? 'ok' : 'wert', wrong: ok ? [] : best, why: null };
    },
    solution: (t) => t.a.slice(),
    wrong(t) { const g = t.a.slice(); const o = t.tiles.find((x) => !t.a.includes(x.v)); if (o && legText(t, [o.v])[0] !== legText(t, g)[0]) g[0] = o.v; else { const j = g.findIndex((v) => legText(t, [v])[0] !== legText(t, g)[0]); [g[0], g[j]] = [g[j], g[0]]; } return g; },
    solutionText: (t) => legSatz(t, legText(t, t.a)),
    say: () => 'Die Reihenfolge stimmt noch nicht.',
  };

  const ZAHL = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, twelve: 12, twenty: 20, fifty: 50, hundred: 100 };
  /** Ganzer Satz: Satzzeichen, Groß/Klein, Lang- und Kurzform, Zahlwort/Ziffer sind gleich */
  const satzNorm = (s) => F.lang(String(s == null ? '' : s).replace(/[,.;:!?"“”„]/g, ' ')).split(' ').map((w) => (ZAHL[w] ? String(ZAHL[w]) : w)).join(' ');
  T.satzNorm = satzNorm;
  const lueckeOk = (g, x) => (g.saetze ? g.saetze.some((s) => satzNorm(s) === satzNorm(x)) : g.grund ? F.norm(x).replace(/^to /, '') === g.v : F.gilt(g.z, x));
  const loes = (g) => (g.saetze ? g.saetze[0] : g.grund ? g.v : F.formen(g.z)[0]);
  T.loes = loes;
  T.glosse = glosse;
  /** Lösung einer Lücke zum Anzeigen: am Satzanfang groß */
  T.loesGross = (t, i) => { const l = loes(t.gaps[i]); return !t.tabelle && /(^|[\n.?!] ?|– |“)$/.test(t.text.split(`[[${i}]]`)[0]) ? l[0].toLocaleUpperCase('en') + l.slice(1) : l; };
  const LUECKE = /\[\[(\d+)\]\]/g;
  T_['e5-time-text'] = {
    lint(t) {
      const b = [], m = Array.from(t.text.matchAll(LUECKE)).map((x) => Number(x[1]));
      if (!t.gaps.length || t.gaps.length > 6 || !eq(m, t.gaps.map((_, i) => i))) b.push('Lücken');
      t.gaps.forEach((g, i) => { if (!lueckeOk(g, loes(g))) b.push('Lücke ' + i); });
      return b;
    },
    check(t, given) {
      const g = [].concat(given || []), wrong = t.gaps.map((x, i) => (lueckeOk(x, g[i]) ? -1 : i)).filter((i) => i >= 0);
      return { ok: !wrong.length, code: wrong.length ? 'wert' : 'ok', wrong, why: null };
    },
    solution: (t) => t.gaps.map(loes),
    wrong(t) { const g = t.gaps.map(loes); g[0] = t.gaps[0].z ? t.gaps[0].z.v + 'x' : 'xyz'; return g; },
    solutionText: (t) => t.text.replace(LUECKE, (m, i) => T.loesGross(t, Number(i))).replace(/ \((?:not \/ )?[a-z]+\)/g, ''),
    say: (t, res) => (res.wrong.length === 1 ? 'Eine Lücke stimmt noch nicht (rot markiert).' : `${res.wrong.length} Lücken stimmen noch nicht (rot markiert).`),
  };

  const chips = (t) => [].concat(...t.saetze);
  T.chips = chips;
  const chipOk = (c, w) => F.gilt(c.z, w);
  T_['e5-time-fehler'] = {
    lint(t) { const c = chips(t), f = c.filter((x) => x.falsch); return f.length !== 1 || c.length < 3 || t.a.i !== String(c.indexOf(f[0])) || !chipOk(f[0], t.a.w) || chipOk(f[0], f[0].w) ? ['genau ein falsches Verb'] : []; },
    check(t, g) {
      const c = chips(t)[Number(t.a.i)], stelle = !!g && String(g.i) === t.a.i, ok = stelle && chipOk(c, g.w);
      return { ok, code: ok ? 'ok' : 'wert', wrong: ok ? [] : [stelle ? 'wort' : 'stelle'], why: null };
    },
    solution: (t) => Object.assign({}, t.a),
    wrong: (t) => ({ i: t.a.i, w: chips(t)[Number(t.a.i)].w }),
    solutionText: (t) => { const c = chips(t)[Number(t.a.i)]; return `${c.w} → ${t.a.w}`; },
    say: () => 'Das stimmt noch nicht.',
  };

  T_['e5-time-linie'] = {
    lint(t) {
      const z = t.zonen.map((x) => x.v), k = t.karten.map((x) => x.v);
      return z.length < 2 || z.length > 3 || k.length < 3 || k.length > 7 || uniq(k).length !== k.length || uniq(t.karten.map((x) => x.text)).length !== k.length || k.some((v) => !z.includes(t.a[v]) || !t.why[v]) || Object.keys(t.a).length !== k.length ? ['Karten oder Zonen'] : [];
    },
    check(t, g) { const wrong = t.karten.filter((x) => !g || g[x.v] !== t.a[x.v]).map((x) => x.v); return { ok: !wrong.length, code: wrong.length ? 'wert' : 'ok', wrong, why: wrong.length ? t.why[wrong[0]] : null }; },
    solution: (t) => Object.assign({}, t.a),
    wrong(t) { const k = t.karten[0].v; return Object.assign({}, t.a, { [k]: t.zonen.find((z) => z.v !== t.a[k]).v }); },
    solutionText: (t) => t.zonen.map((z) => `${z.text.replace('?', '')}: ${t.karten.filter((k) => t.a[k.v] === z.v).map((k) => k.text).join(t.art === 'linie' ? ' / ' : ', ') || '–'}`).join('\n'),
    say: () => 'Mindestens ein Kärtchen liegt noch falsch.',
  };
  const typo = (T.typo = (s) => String(s).replace(/'/g, '’')); // gezeigt wird immer der typografische Apostroph, angenommen jeder
  Object.keys(T_).forEach((n) => { const f = T_[n].solutionText; T_[n].solutionText = (t) => typo(f(t)); });
  Object.keys(T_).forEach((n) => G.type(n, T_[n])); // die Oberfläche kommt in e5-time.js dazu

  /* ======================= Erklärungen je Typ ======================= */
  const dia = (z) => (given) => F.diagnose(z, given).text;
  const mehrere = (t) => (given, res) => { // Lücken: Erklärung zur ersten falschen Lücke
    const i = res.wrong[0], g = t.gaps[i], n = t.gaps.length > 1 ? `Lücke ${i + 1}: ` : '';
    return n + (g.saetze ? satzFehler(g, given[i]) : g.grund ? grundFehler(g, given[i]) : F.diagnose(g.z, given[i]).text);
  };
  function grundFehler(g, x) {
    const w = F.norm(x), V = F.verb(g.v);
    if (V.past.includes(w)) return `„${w}“ ist die Vergangenheit. Gesucht ist die Grundform.`;
    if (w === V.s || V.ing.includes(w)) return 'Gesucht ist die Grundform, ohne -s und ohne -ing.';
    const a = Object.keys(D.verben).find((k) => k === w);
    return a ? `Das simple past von „${a}“ heißt ${F.verb(a).past.join(' oder ')}. Hier steht aber „${g.aus}“.` : F.abstand(w, g.v) <= 1 ? `Schau genau auf die Buchstaben: „${w}“ ist nicht richtig geschrieben.` : `Überlege: Zu welchem Verb gehört „${g.aus}“?`;
  }
  /** Ganzer Satz: erst die Verbform prüfen, dann fehlende Wörter, dann die Reihenfolge */
  function satzFehler(g, x) {
    const w = satzNorm(x).split(' '), V = F.verb(g.z.v);
    const weit = (l) => l.filter((y) => !w.includes(y)).length + w.filter((y) => !l.includes(y)).length; // verglichen wird mit dem ähnlichsten richtigen Satz
    const muster = g.saetze.reduce((a, b) => (weit(satzNorm(b).split(' ')) < weit(satzNorm(a).split(' ')) ? b : a)), soll = satzNorm(muster).split(' ');
    const wie = (quelle, y) => String(quelle).replace(/[,.;:!?"“”„]/g, ' ').split(/\s+/).find((u) => satzNorm(u) === y) || y; // so, wie es geschrieben steht
    if (!w.includes('did')) {
      if (/\b(didnt|dident|did'nt)\b/.test(F.norm(x))) return 'Achte auf den Apostroph in der Kurzform von did not.';
      return w.includes('do') && g.z.v !== 'do' || w.includes('does') ? 'Do und does sind Gegenwart. Der Satz oben steht in der Vergangenheit.' : 'Es fehlt das Hilfsverb der Vergangenheit: did, bei der Verneinung didn’t.';
    }
    if (g.neg && !w.includes('not')) return 'Der Satz soll verneint sein. Es fehlt not (n’t).';
    if (!g.neg && w.includes('not')) return 'Gefragt ist eine Frage ohne not.';
    if (!w.includes(g.z.v)) return w.some((y) => V.past.includes(y) || V.pp === y) ? 'Die Vergangenheit steckt schon in „did“. Das Verb steht danach in der Grundform.' : `Es fehlt die Grundform „${g.z.v}“.`;
    if (g.frage && w.indexOf('did') !== soll.indexOf('did')) return 'In der Frage steht did vor der Person' + (soll.indexOf('did') ? ', gleich nach dem Fragewort.' : ', ganz am Anfang.');
    const fehlt = uniq(soll.filter((y) => !w.includes(y))), zuviel = w.filter((y) => !g.saetze.some((s) => satzNorm(s).split(' ').includes(y)));
    if (fehlt.length) return `Es fehlt noch etwas: „${fehlt.map((y) => wie(muster, y)).join(' ')}“.` + (zuviel.length ? ` Prüfe auch „${wie(x, zuviel[0])}“.` : '');
    if (zuviel.length) return `„${wie(x, zuviel[0])}“ gehört nicht in den Satz.`;
    return w.length !== soll.length ? 'Ein Wort steht zu oft oder zu selten im Satz.' : 'Alle Wörter sind da, aber die Reihenfolge stimmt noch nicht.';
  }

  /* ======================= Bausteine für Aufgaben ======================= */
  const VOKABEL = (o) => (o.wort ? { wort: o.wort } : {});
  /** Auswahl der Verbform im Satz */
  function wahl(R, o) {
    const t = Object.assign({ type: 'e5-time-wahl', k: o.k, q: o.q, say: o.say, satz: o.satz, options: R.shuffle(uniq(o.options)), a: o.a || F.formen(o.z)[0], z: o.z, tip: o.tip, sol: kurz(o.sol) }, VOKABEL(o), o.album ? { album: o.album } : {});
    t.explain = o.explain || dia(o.z);
    if (o.id) t.id = o.id;
    return t.options.length < 3 && !o.zwei ? null : t;
  }
  function teile(o) {
    const t = Object.assign({ type: 'e5-time-teile', k: o.k, q: o.q, say: o.say, satz: o.satz, bau: o.bau, slots: o.slots, z: o.z, tip: o.tip, sol: kurz(o.sol) }, VOKABEL(o), { id: o.id });
    const gut = kombis(t).filter((x) => F.gilt(t.z, zusammen(t, x)));
    if (!gut.length) return null;
    t.a = gut[0];
    if (o.vorher) t.vorher = o.vorher;
    t.explain = (g) => F.diagnose(o.z, zusammen(t, g)).text;
    return t;
  }
  /** Satz legen: richtig = Liste der Kartentexte (mehrere erlaubt), extra = Karten, die übrig bleiben */
  function legen(R, o) {
    const karten = R.shuffle(o.ok[0].concat(o.extra).map((text, i) => ({ v: String(i), text })));
    const t = Object.assign({ type: 'e5-time-legen', k: o.k, q: o.q, say: o.say, tiles: karten, ok: o.ok, a: o.ok[0].map((_, i) => String(i)), nach: o.nach || '', tip: o.tip, sol: kurz(o.sol) }, VOKABEL(o), { id: o.id }, o.satz ? { satz: o.satz } : {}, o.buchstaben ? { buchstaben: true } : {}, o.album ? { album: o.album } : {});
    t.explain = (g) => o.explain(legText(t, g), t);
    return t;
  }
  function text(o) {
    const t = Object.assign({ type: 'e5-time-text', k: o.k, q: o.q, say: o.say, text: o.text, gaps: o.gaps, tip: o.tip, sol: kurz(o.sol || wege(o.gaps.filter((g) => g.z).map((g) => g.z))) }, VOKABEL(o), { id: o.id }, o.titel ? { titel: o.titel } : {}, o.album ? { album: o.album } : {}, o.satz ? { satz: o.satz } : {});
    t.explain = mehrere(t);
    return t;
  }
  const hinweis = (z) => `(${z.neg ? 'not / ' : ''}${z.v})`;
  /** Ein Satz als Kärtchen: [Text oder { w, z, falsch }] – Satzzeichen hängen am Kärtchen davor */
  function zerteilt(stuecke) {
    const out = [];
    stuecke.forEach((x) => {
      if (typeof x !== 'string') { out.push(Object.assign({ p: '' }, x)); return; }
      x.trim().split(/\s+/).filter(Boolean).forEach((w) => {
        const m = /^(.*?)([.,!?:]*)$/.exec(w);
        if (!m[1]) { if (out.length) out[out.length - 1].p += m[2]; } else out.push({ w: m[1], p: m[2] });
      });
    });
    return out;
  }
  function fehler(o) {
    const saetze = o.saetze.map(zerteilt), c = [].concat(...saetze), i = c.findIndex((x) => x.falsch);
    if (F.gilt(c[i].z, c[i].w)) return null;
    const t = Object.assign({ type: 'e5-time-fehler', k: o.k, q: o.q, say: o.say, saetze, a: { i: String(i), w: F.formen(c[i].z)[0] }, tip: o.tip || TIPP.fehler, sol: kurz(`${(c[i].z.grund || '').trim()} ${weg(c[i].z)}`.trim()) }, VOKABEL(o), { id: o.id });
    t.explain = (g, res) => {
      if (res.wrong[0] === 'wort') return F.norm(g.w) === F.norm(c[i].w) ? 'Die Stelle stimmt. Verändere das Verb noch, denn so ist es falsch.' : 'Die Stelle stimmt. ' + F.diagnose(c[i].z, g.w).text;
      const x = c[Number(g.i)];
      return x.z ? `„${x.w}“ ist hier richtig. ${x.z.grund ? x.z.grund + ' ' : ''}${weg(x.z)}` : `Der Fehler steckt in einem Verb. „${x.w}“ kannst du so lassen.`;
    };
    return t;
  }
  const satzMit = (x, form) => [x.b.vor, Object.assign({ z: x.z }, form), x.b.nach];

  /* ======================= 1 simple present ======================= */
  const NICHT_ER = ['rain', 'snow', 'cost', 'flow', 'boil', 'belong', 'mean', 'rise', 'set', 'freeze', 'bark', 'land']; // passen nicht zu he oder she
  const Q = {
    presWahl: ['Welche Verbform passt? Alle Sätze stehen im simple present.', 'Welche Verbform passt in die Lücke?'],
    ohne: (s) => [s, s],
  };
  /** Fakt oder Wortgruppe im simple present */
  function heute(W, o = {}) {
    if (W.eins(['f', 'g', 'g']) === 'f' && !o.ohneFakt) {
      const f = W.eins(D.fakten.filter((x) => !o.filter || o.filter(x)));
      W.eins(['-']); W.eins(['-']);
      return { s: f.s, r: f.r, sig: null, z: ziel(f.v, 'pres', f.s, o.z), b: bau(f.s, f.r, null), wort: wortZeile(f.v, f.de), g: f };
    }
    const x = zieh(W, 'H', o);
    x.z.grund = null; // die Zeit steht in der Aufgabe
    return x;
  }
  const nichtHave = (x) => x.v !== 'have';
  function present(lv, R, fix) {
    const W = Wahl(R, fix);
    if (lv === 1) {
      const x = heute(W, { filter: nichtHave });
      const V = F.verb(x.z.v);
      return wahl(R, { k: 'pres-wahl', q: Q.presWahl[0], say: Q.presWahl[1], satz: setz(x.b, '___'), options: [V.v, V.s, V.ing[0]], z: x.z, tip: TIPP.pres, sol: weg(x.z), wort: x.wort, id: W.id() });
    }
    if (lv === 2) {
      const art = W.eins(['ies', 'es', 's', 'vokal-y', 'es', 'ies']);
      const v = W.eins(Object.keys(D.verben).filter((y) => F.artS(y) === art)), s = W.eins(NICHT_ER.includes(v) ? [{ id: 'it', t: 'It', pr: 'it', p: 3 }] : [{ id: 'he', t: 'He', pr: 'he', p: 3 }, { id: 'she', t: 'She', pr: 'she', p: 3 }]);
      const z = ziel(v, 'pres', s), falsch = R.sample(F.falschS(v), 2);
      return wahl(R, { k: 'pres-schreib', q: 'Welche Form ist richtig geschrieben? (simple present)', say: 'Welche Form ist richtig geschrieben?', satz: `${s.t} ___ (${v})`, options: [F.verb(v).s].concat(falsch), z, tip: 'Schau auf den letzten Buchstaben: Zischlaut oder o? Oder ein y, und was steht davor?', sol: weg(z), wort: wortZeile(v), id: W.id(), explain: (g) => (g === v ? F.diagnose(z, g).text : 'So wird es nicht geschrieben. ' + F.regelS(v)) });
    }
    if (lv === 3) {
      const x = heute(W, { filter: nichtHave, person: (s) => s.p === 3 || s.t === 'They' || s.t === 'We' || s.t === 'The twins' });
      const v = x.z.v, a = F.artS(v), st = v.slice(0, -1), zweit = a === 'ies' ? st : /e$/.test(v) ? st : v + v[v.length - 1];
      return teile({ k: 'pres-bauen', q: 'Baue die richtige Form: simple present.', say: 'Baue die richtige Form.', satz: setz(x.b, '___'), bau: '{0}{1}', slots: [{ label: 'Stamm', opts: R.shuffle([v, zweit]) }, { label: 'Endung', opts: ['–', 's', 'es', 'ies'] }], z: x.z, tip: TIPP.pres + ' Achte dann auf das Ende des Verbs.', sol: weg(x.z), wort: x.wort, id: W.id() });
    }
    if (lv === 4) {
      const x = zieh(W, 'H', { sig: false, filter: (g) => g.h.length }), z = Object.assign({}, x.z, { neg: true }), V = F.verb(z.v), pos = F.formen(x.z)[0];
      return teile({ k: 'pres-nicht', q: 'Verneine den Satz: simple present.', say: 'Verneine den Satz.', vorher: setz(x.b, pos), satz: setz(x.b, '___'), bau: '{0} {1}', slots: [{ label: 'Hilfsverb', opts: ["don't", "doesn't", F.be('pres', x.s.p) === 'am' ? 'am not' : F.be('pres', x.s.p) + "n't"] }, { label: 'Verb', opts: R.shuffle([V.v, V.s, V.ing[0]]) }], z, tip: TIPP.presNeg, sol: weg(z), wort: x.wort, id: W.id() });
    }
    if (lv === 5) return frageLegen(W, R, 'H');
    if (lv === 6) {
      const neg = W.eins(['ja', 'nein']) === 'nein', x = heute(W, neg ? { ohneFakt: true, sig: false, filter: (g) => g.h.length } : {}), z = Object.assign({}, x.z, neg ? { neg } : {});
      return text({ k: neg ? 'pres-tippen-nicht' : 'pres-tippen', q: 'Setze das Verb ins simple present.', say: 'Setze das Verb in die richtige Form.', text: setz(x.b, `[[0]] ${hinweis(z)}`), gaps: [{ z }], tip: neg ? TIPP.presNeg : TIPP.pres, wort: x.wort, id: W.id() });
    }
    if (lv === 7) {
      const art = W.eins(['s-fehlt', 's-zuviel', 'nicht-s', 'nicht-person', 'frage', 'schreib']);
      const p3 = (s) => s.p === 3, pl = (s) => s.p !== 3;
      const frage = art === 'frage', nicht = art.startsWith('nicht');
      const x = zieh(W, 'H', { person: art === 's-zuviel' ? pl : art === 'nicht-person' ? () => true : frage ? (s) => s.p === 3 || s.p === 6 : p3, sig: nicht || frage ? false : undefined, filter: (g) => g.h.length && (art !== 'schreib' || F.artS(g.v) !== 's') && g.v !== 'have' });
      const y = zieh(W, 'H', { person: art === 's-fehlt' || art === 'schreib' ? pl : p3, filter: (g) => g.v !== x.g.v });
      const V = F.verb(x.g.v), d = F.doForm('pres', x.s.p);
      let satz;
      if (nicht) { const zn = Object.assign({}, x.z, { teil: 'neg' }), zh = Object.assign({}, x.z, { teil: 'haupt' }); satz = [x.b.vor, art === 'nicht-s' ? { w: "doesn't", z: zn } : { w: d === 'do' ? "doesn't" : "don't", z: zn, falsch: true }, art === 'nicht-s' ? { w: V.s, z: zh, falsch: true } : { w: V.v, z: zh }, x.b.nach]; }
      else if (frage) { const f = fragend(x.s); satz = [{ w: d === 'do' ? 'Does' : 'Do', z: Object.assign({}, x.z, { teil: 'aux', s: { t: f.t, pr: f.pr } }), falsch: true }, f.t, { w: V.v, z: Object.assign({}, x.z, { teil: 'haupt' }) }, rest(x.g.r, f) + '?']; }
      else satz = satzMit(x, { w: art === 's-fehlt' ? V.v : art === 's-zuviel' ? V.s : F.falschS(V.v)[0], falsch: true });
      const zwei = satzMit(y, { w: F.formen(y.z)[0] });
      [x, y].forEach((u) => { u.z.grund = null; });
      return fehler({ k: 'pres-fehler-' + art, q: 'Ein Verb ist falsch. Tippe es an und verbessere es. (simple present)', say: 'Ein Verb ist falsch. Tippe es an und verbessere es.', saetze: R.chance(0.5) ? [satz, zwei] : [zwei, satz], wort: worte(x.wort, y.wort), id: W.id() });
    }
    // 8: Gespräch mit Frage, Kurzantwort und neuem Satz
    // Beide Tätigkeiten gehören zur selben Zeitangabe: „Do you … on Sundays? No, I don't. I … on Sundays.“
    const statt = (g, passt) => D.gruppen.filter((y) => y.v !== g.v && !EINMAL.includes(y.id) && (y.g === g.g || y.g === '*') && y.h.some((c) => c !== 'A' && passt(c)));
    const x = zieh(W, 'H', { nurEnde: true, filter: (g) => !EINMAL.includes(g.id) && g.h.every((c) => c === 'A' || statt(g, (d) => d === c).length) });
    const y = { g: W.eins(statt(x.g, (c) => D.zeit.H[c].includes(x.sig.w))) };
    y.wort = wortZeile(y.g.v, y.g.de);
    const f = fragend(x.s), a = x.s.p === 1 || x.s.p === 4 ? { t: x.s.p === 1 ? 'I' : 'We', pr: x.s.pr, p: x.s.p, poss: x.s.poss } : pron(x.s);
    const zA = ziel(x.g.v, 'pres', f, { teil: 'aux' }), zH = ziel(x.g.v, 'pres', f, { teil: 'haupt' }), zK = ziel(x.g.v, 'pres', a, { teil: 'kurz' }), zV = ziel(y.g.v, 'pres', a);
    return text({ k: 'pres-gespraech', q: 'Ergänze das Gespräch im simple present.', say: 'Ergänze das Gespräch.', text: `– [[0]] ${f.t} [[1]] (${x.g.v}) ${rest(x.g.r, f)} ${x.sig.w}?\n– No, ${lowSub(a.t)} [[2]]. ${a.t} [[3]] (${y.g.v}) ${rest(y.g.r, a)} ${x.sig.w}.`,
      gaps: [zA, zH, zK, zV].map((z) => ({ z })), tip: 'Die Kurzantwort nimmt das Hilfsverb aus der Frage, mit not. Im letzten Satz zählt wieder die Person.', wort: worte(x.wort, y.wort), id: W.id() });
  }

  /** Ja/Nein-Frage (oder Frage mit why) aus Kärtchen legen; art H, N, P */
  function frageLegen(W, R, art) {
    const x = zieh(W, art, { nurEnde: true, person: (s) => s.t !== 'They' && s.t !== 'He' && s.t !== 'She' }), f = fragend(x.s), V = F.verb(x.g.v);
    const warum = art === 'N' && W.eins(['why', '-', '-']) === 'why', zZ = T.ZEITEN[art];
    const aux = art === 'N' ? F.be('pres', f.p) : F.doForm(zZ, f.p), haupt = art === 'N' ? V.ing[0] : V.v;
    const extra = art === 'H' ? [f.p === 3 ? 'do' : 'does', V.s] : art === 'N' ? [f.p === 3 ? 'are' : 'is', V.v] : [f.p === 3 ? 'does' : 'do', V.past[0]];
    const auxe = art === 'N' ? ['am', 'is', 'are'] : ['do', 'does', 'did'], formen = [V.v, V.s, V.ing[0], V.past[0]];
    const ok = (warum ? ['why'] : []).concat([aux, f.t, haupt, rest(x.g.r, f)]), zeitW = warum ? '' : ' ' + x.sig.w;
    if (extra[1] === haupt) extra[1] = V.ing[0]; // put, cut: simple past = Grundform
    const zA = ziel(x.g.v, zZ, f, { teil: 'aux' }), zH = ziel(x.g.v, zZ, f, { teil: 'haupt' });
    return legen(R, { k: 'frage-legen-' + zZ + (warum ? '-why' : ''), q: `Lege die Frage im ${F.name[zZ]}. Zwei Kärtchen bleiben übrig.`, say: 'Lege die Frage. Zwei Kärtchen bleiben übrig.', ok: [ok], extra, nach: zeitW + '?', tip: art === 'N' ? TIPP.progQ + (warum ? ' Das Fragewort steht ganz vorn.' : '') : TIPP.presQ, sol: `${warum ? 'Zuerst das Fragewort. ' : ''}${weg(zA)} Dann die Person, dann das Verb. ${weg(zH)}`, wort: x.wort, id: W.id(),
      explain(w) {
        const a = w.find((y) => auxe.includes(y)), h = w.find((y) => formen.includes(y) && !(y === a));
        if (a && a !== aux) return F.diagnose(zA, a).text;
        if (h && h !== haupt && !F.gilt(zH, h)) return F.diagnose(zH, h).text;
        if (warum && w[0] !== 'why') return 'Das Fragewort steht ganz am Anfang.';
        if (w.indexOf(aux) !== (warum ? 1 : 0)) return `In der Frage steht das Hilfsverb vor der Person${warum ? ', gleich nach dem Fragewort' : ', ganz am Anfang'}.`;
        return 'Die Reihenfolge stimmt noch nicht: Hilfsverb, Person, Verb, Rest.';
      } });
  }

  /* ======================= 2 present progressive ======================= */
  function progressive(lv, R, fix) {
    const W = Wahl(R, fix);
    const ohneGrund = (x) => { x.z.grund = null; return x; };
    if (lv === 1) {
      const x = ohneGrund(zieh(W, 'N')), z = Object.assign({}, x.z, { teil: 'aux' });
      return wahl(R, { k: 'prog-be', q: 'Welche Form von be passt? (present progressive)', say: 'Welche Form passt in die Lücke?', satz: setz(x.b, '___ ' + F.verb(x.g.v).ing[0]), options: ['am', 'is', 'are'], z, tip: TIPP.be, sol: weg(z), wort: x.wort, id: W.id() });
    }
    if (lv === 2) {
      const art = W.eins(['e', 'doppelt', 'nur', 'e', 'doppelt', 'ie', 'nur']), v = W.eins(Object.keys(D.verben).filter((y) => F.artIng(y) === art && F.verb(y).ing.length === 1 && !(D.ohneIng.includes(y) && y !== 'have')));
      const s = W.eins(NICHT_ER.includes(v) ? [{ id: 'it', t: 'It', pr: 'it', p: 3 }] : [{ id: 'she', t: 'She', pr: 'she', p: 3 }, { id: 'they', t: 'They', pr: 'they', p: 6 }, { id: 'he', t: 'He', pr: 'he', p: 3 }]);
      const z = ziel(v, 'prog', s, { teil: 'haupt' });
      return wahl(R, { k: 'prog-schreib', q: 'Welche -ing-Form ist richtig geschrieben?', say: 'Welche Form ist richtig geschrieben?', satz: `${s.t} ${F.be('pres', s.p)} ___ (${v})`, options: [F.verb(v).ing[0]].concat(R.sample(F.falschIng(v), 2)), z, tip: TIPP.ed.replace('Konsonant + y', '-ie'), sol: `${F.regelIng(v)} So entsteht ${F.verb(v).ing[0]}.`, wort: wortZeile(v), id: W.id(), explain: () => 'So wird es nicht geschrieben. ' + F.regelIng(v) });
    }
    if (lv === 3) {
      const x = ohneGrund(zieh(W, 'N')), v = x.g.v, st = v.slice(0, -1), c = v[v.length - 1], a = F.artIng(v);
      const zweit = a === 'ie' ? v.slice(0, -2) + 'y' : /e$/.test(v) ? st : /[aeiou]$/.test(v) ? st : /y$/.test(v) ? st + 'i' : v + c;
      return teile({ k: 'prog-bauen', q: 'Baue die richtige Form: present progressive.', say: 'Baue die richtige Form.', satz: setz(x.b, '___'), bau: '{0} {1}ing', slots: [{ label: 'Form von be', opts: ['am', 'is', 'are'] }, { label: 'Verb vor -ing', opts: R.shuffle([v, zweit]) }], z: x.z, tip: TIPP.prog, sol: weg(x.z), wort: x.wort, id: W.id() });
    }
    if (lv === 4) {
      const x = ohneGrund(zieh(W, 'N', { sig: false, filter: (g) => g.n.length })), z = Object.assign({}, x.z, { neg: true }), V = F.verb(z.v);
      return teile({ k: 'prog-nicht', q: 'Verneine den Satz: present progressive.', say: 'Verneine den Satz.', vorher: setz(x.b, F.formen(x.z)[0]), satz: setz(x.b, '___'), bau: '{0} {1}', slots: [{ label: 'Form von be', opts: ['am not', "isn't", "aren't"] }, { label: 'Verb', opts: R.shuffle([V.v, V.s, V.ing[0]]) }], z, tip: TIPP.progNeg, sol: weg(z), wort: x.wort, id: W.id() });
    }
    if (lv === 5) return frageLegen(W, R, 'N');
    if (lv === 6) {
      const neg = W.eins(['ja', 'nein', 'ja']) === 'nein', x = ohneGrund(zieh(W, 'N', neg ? { sig: false, filter: (g) => g.n.length } : {})), z = Object.assign({}, x.z, neg ? { neg } : {});
      return text({ k: neg ? 'prog-tippen-nicht' : 'prog-tippen', q: 'Setze das Verb ins present progressive.', say: 'Setze das Verb in die richtige Form.', text: setz(x.b, `[[0]] ${hinweis(z)}`), gaps: [{ z }], tip: neg ? TIPP.progNeg : TIPP.prog, wort: x.wort, id: W.id() });
    }
    if (lv === 7) {
      const art = W.eins(['be', 'ing-fehlt', 'schreib', 'schreib', 'be-person']);
      const x = ohneGrund(zieh(W, 'N', { filter: (g) => art !== 'schreib' || F.artIng(g.v) !== 'nur' })), y = ohneGrund(zieh(W, 'N', { filter: (g) => g.v !== x.g.v }));
      const V = F.verb(x.g.v), b = F.be('pres', x.s.p), zB = Object.assign({}, x.z, { teil: 'aux' }), zH = Object.assign({}, x.z, { teil: 'haupt' });
      const satz = [x.b.vor, art.startsWith('be') ? { w: b === 'are' ? 'is' : b === 'is' ? 'are' : 'is', z: zB, falsch: true } : { w: b, z: zB }, art === 'ing-fehlt' ? { w: V.v, z: zH, falsch: true } : art === 'schreib' ? { w: F.falschIng(V.v)[0], z: zH, falsch: true } : { w: V.ing[0], z: zH }, x.b.nach];
      const yB = Object.assign({}, y.z, { teil: 'aux' }), yH = Object.assign({}, y.z, { teil: 'haupt' });
      const zwei = [y.b.vor, { w: F.be('pres', y.s.p), z: yB }, { w: F.verb(y.g.v).ing[0], z: yH }, y.b.nach];
      return fehler({ k: 'prog-fehler-' + art.replace('be-person', 'be'), q: 'Ein Verb ist falsch. Tippe es an und verbessere es. (present progressive)', say: 'Ein Verb ist falsch. Tippe es an und verbessere es.', saetze: R.chance(0.5) ? [satz, zwei] : [zwei, satz], wort: worte(x.wort, y.wort), id: W.id() });
    }
    // 8: Gespräch
    const einer = (s) => s.p === 3 && !['He', 'She'].includes(s.t) || s.t === 'The twins' || s.t === 'My cousins' || s.t === 'Zoe and Ben';
    const x = zieh(W, 'N', { sig: false, person: einer, filter: (g) => g.n.length }), y = zieh(W, 'N', { sig: false, person: einer, filter: (g) => g.n.length && g.v !== x.g.v && g.g === x.g.g });
    if (y.s.t === x.s.t || (x.s.t === 'Zoe and Ben' && /^(Zoe|Ben)$/.test(y.s.t)) || (y.s.t === 'Zoe and Ben' && /^(Zoe|Ben)$/.test(x.s.t))) return null;
    const f = fragend(x.s), a = pron(x.s), f2 = fragend(y.s), a2 = pron(y.s);
    const zs = [ziel('do', 'prog', f, { teil: 'aux' }), ziel('do', 'prog', f, { teil: 'haupt' }), ziel(x.g.v, 'prog', a), ziel(x.g.v, 'prog', a2, { teil: 'kurz' }), ziel(y.g.v, 'prog', a2)];
    return text({ k: 'prog-gespraech', q: 'Ergänze das Gespräch im present progressive.', say: 'Ergänze das Gespräch.', text: `– What [[0]] ${f.t} [[1]] (do) at the moment?\n– ${a.t} [[2]] (${x.g.v}) ${rest(x.g.r, a)}.\n– And ${f2.t}?\n– No, ${lowSub(a2.t)} [[3]]. ${a2.t} [[4]] (${y.g.v}) ${rest(y.g.r, a2)}.`.replace(`– And ${f2.t}?`, `– ${cap(F.be('pres', f2.p))} ${f2.t} ${F.verb(x.g.v).ing[0]} ${rest(x.g.r, f2)}, too?`),
      gaps: zs.map((z) => ({ z })), tip: 'Achte in jeder Zeile darauf, von wem die Rede ist. Die Kurzantwort braucht kein Verb mit -ing.', wort: worte(x.wort, y.wort), id: W.id() });
  }

  /* ======================= 3 simple oder progressive ======================= */
  const ZONE = {
    oft: { v: 'oft', text: 'Wie oft?', unter: 'immer wieder: simple present' },
    jetzt: { v: 'jetzt', text: 'Gerade jetzt', unter: 'present progressive' },
    past: { v: 'past', text: 'Vorbei', unter: 'simple past' },
  };
  const ART_ZONE = { H: 'oft', N: 'jetzt', P: 'past' };
  function signalKoerbe(W, R, arten, n) {
    const liste = [].concat(...arten.map((a) => W.mehr(D.signale.filter((s) => s.art === a), n))), karten = R.shuffle(liste).map((s) => ({ v: s.w, text: s.w }));
    const a = {}, why = {};
    liste.forEach((s) => { a[s.w] = s.art; why[s.w] = `„${s.w}“ (${s.de}): ${{ oft: 'Das sagt, wie oft etwas passiert.', jetzt: 'Das zeigt auf den Augenblick jetzt.', past: 'Das liegt schon zurück, es ist vorbei.' }[s.art]}`; });
    return { type: 'e5-time-linie', k: 'signale-' + arten.length, art: 'koerbe', q: 'Sortiere die Signalwörter.', say: 'Sortiere die Signalwörter in die Körbe.', karten, zonen: arten.map((x) => ZONE[x]), a, why, tip: 'Übersetze das Wort für dich: Antwortet es auf „Wie oft?“, auf „Was passiert gerade?“ oder auf „Wann war das?“',
      sol: arten.map((x) => `${ZONE[x].text.replace('?', '')}: ${{ oft: 'every, once, twice, always, never', jetzt: 'now, moment, „Look!“, „Listen!“', past: 'yesterday, last, ago, when I was' }[x]}`).join('. ') + '.', explain: (g, res) => res.why, id: W.id() };
  }
  /** Sätze auf die Zeitleiste legen; ohneSignal: nur die Verbform zeigt die Zeit */
  function leiste(W, R, arten, n, ohneSignal) {
    const karten = [], a = {}, why = {}, wort = [];
    const plan = R.shuffle(arten.concat(arten, arten)).slice(0, n);
    arten.forEach((x) => { if (!plan.includes(x)) plan[plan.findIndex((y, i) => plan.indexOf(y) !== i)] = x; });
    const verben = [];
    for (const art of plan) {
      const form = ohneSignal ? W.eins(['plus', 'plus', 'nicht', 'frage']) : 'plus';
      const x = zieh(W, art, Object.assign({ filter: (g) => !verben.includes(g.v) && F.verb(g.v).past[0] !== g.v && (art === 'H' ? g.h.length : art === 'N' ? g.n.length : g.p.length) }, ohneSignal ? { sig: false } : {}));
      verben.push(x.g.v);
      const z = Object.assign({}, x.z, form === 'nicht' ? { neg: true } : {}), f = fragend(x.s);
      const satz = form === 'frage' ? `${cap(F.formen(Object.assign({}, ziel(x.g.v, z.z, f), { teil: 'aux' }))[0])} ${f.t} ${F.formen(Object.assign({}, z, { teil: 'haupt' }))[0]} ${rest(x.g.r, f)}?` : setz(x.b, F.formen(z)[0]);
      const v = 's' + karten.length;
      karten.push({ v, text: satz });
      a[v] = ART_ZONE[art];
      why[v] = `„${satz}“ ${ohneSignal ? { H: form === 'plus' ? 'Das ist simple present: So ist es immer wieder.' : 'Do oder does zeigt: simple present, es geht um immer wieder.', N: 'Es steht am, is oder are mit -ing: Das passiert gerade jetzt.', P: form === 'plus' ? 'Das Verb steht im simple past: Es ist vorbei.' : '„did“ zeigt: Es ist vorbei.' }[art] : x.sig.grund}`;
      wort.push(x.wort);
    }
    return { type: 'e5-time-linie', k: 'leiste-' + arten.length + (ohneSignal ? '-form' : ''), art: 'linie', q: ohneSignal ? 'Wohin gehört der Satz auf der Zeitleiste? Nur das Verb verrät es.' : 'Wohin gehört der Satz auf der Zeitleiste?', say: 'Wohin gehört der Satz auf der Zeitleiste?', karten, zonen: arten.map((x) => ZONE[ART_ZONE[x]]), a, why, wort: worte(...wort.filter((w) => !/ = /.test(w) || w.length < 34).slice(0, 4)),
      tip: ohneSignal ? 'Schau auf die Verbform: Grundform oder -s, be mit -ing, oder simple past mit -ed, did oder einer eigenen Form?' : 'Suche das Signalwort und frage: Wie oft? Gerade jetzt? Oder schon vorbei?', sol: ohneSignal ? 'Immer wieder: Grundform oder -s, do, does. Gerade jetzt: am, is, are mit -ing.' + (arten.length > 2 ? ' Vorbei: -ed, did oder eine eigene zweite Form.' : '') : 'Das Signalwort zeigt den Platz auf der Zeitleiste, und die Verbform passt dazu.', explain: (g, res) => res.why, id: W.id() };
  }
  /** Welches Signalwort passt ans Satzende? */
  function signalWahl(W, R, art, falsch) {
    const x = zieh(W, art, { nurEnde: true, filter: (g) => dreiFormen(g.v) }); // nicht cut, put: „They cut the grass“ kann beides sein
    const f = F.formen(x.z)[0], satz = `${x.s.t} ${f} ${x.r} ___.`;
    const grund = { H: 'Das Verb steht im simple present. Dazu passt eine Angabe, wie oft etwas passiert.', N: 'Die Form mit am, is, are und -ing zeigt: Es passiert gerade. Dazu passt eine Angabe für jetzt.', P: 'Das Verb steht im simple past. Dazu passt eine Angabe für etwas, das vorbei ist.' }[art];
    const de = { 'right now': 'genau jetzt', 'at the moment': 'im Moment', yesterday: 'gestern', 'last week': 'letzte Woche', 'two days ago': 'vor zwei Tagen', 'every year': 'jedes Jahr', tomorrow: 'morgen', 'next week': 'nächste Woche' };
    return wahl(R, { k: 'signal-wahl-' + T.ZEITEN[art], q: 'Welche Zeitangabe passt zum Verb?', say: 'Welche Zeitangabe passt zum Verb?', satz, options: [x.sig.w].concat(R.sample(falsch, 3)), a: x.sig.w, z: x.z, tip: 'Schau zuerst auf das Verb: Welche Zeit ist es? Dann suche die Angabe, die dazu passt.', sol: grund, wort: x.wort, id: W.id(), explain: (g) => `„${g}“ heißt „${de[g]}“. ${grund}` });
  }
  /** „We walk to school now“ kann auch „heutzutage“ heißen, „is always playing“ gibt es wirklich: beides nie, wo zwischen den Zeiten gewählt wird. */
  const klar = { ohneAlways: true, klar: true };
  function vergleich(lv, R, fix) {
    const W = Wahl(R, fix);
    if (lv === 1) return signalKoerbe(W, R, ['oft', 'jetzt'], 3);
    if (lv === 2) {
      const x = zieh(W, W.eins(['H', 'N']), klar), V = F.verb(x.g.v), prog = F.formen(ziel(x.g.v, 'prog', x.s))[0], pres = F.formen(ziel(x.g.v, 'pres', x.s))[0];
      return wahl(R, { k: 'vergleich-wahl', q: 'Immer wieder oder gerade jetzt? Wähle die passende Form.', say: 'Immer wieder oder gerade jetzt? Wähle die passende Form.', satz: setz(x.b, '___'), options: [pres, prog, V.ing[0]], z: x.z, tip: TIPP.wahl2, sol: `${x.sig.grund} ${weg(x.z)}`, wort: x.wort, id: W.id() });
    }
    if (lv === 3) return leiste(W, R, ['H', 'N'], 4, false);
    if (lv === 4) { const a = W.eins(['H', 'N']); return a === 'H' ? signalWahl(W, R, 'H', ['right now', 'at the moment', 'yesterday', 'last week']) : signalWahl(W, R, 'N', ['yesterday', 'last week', 'two days ago', 'every year']); }
    if (lv === 5) {
      if (W.eins(['zustand', 'zustand', 'tun']) === 'tun') {
        const x = zieh(W, 'N', klar), V = F.verb(x.g.v), p = x.s.p;
        return wahl(R, { k: 'zustand-tun', q: 'Zustand oder Tätigkeit? Wähle die passende Form.', say: 'Zustand oder Tätigkeit? Wähle die passende Form.', satz: setz(x.b, '___'), options: [F.formen(x.z)[0], p === 3 ? V.s : V.v, V.ing[0]], z: x.z, tip: TIPP.zustand, sol: `Das ist eine Tätigkeit. ${x.sig.grund} ${weg(x.z)}`, wort: x.wort, id: W.id() });
      }
      const e = W.eins(D.zustand), z = ziel(e.v, 'pres', e.s, { neg: e.neg, statisch: true, grund: `„${e.v}“ ist ein Zustand, keine Tätigkeit.` });
      const f = F.formen(z)[0], prog = F.formen(ziel(e.v, 'prog', e.s, { neg: e.neg }))[0], V = F.verb(e.v);
      const dritte = e.neg ? (e.s.p === 3 ? "don't " : "doesn't ") + e.v : e.s.p === 3 ? V.v : V.s;
      const satz = `${e.vor ? e.vor + ' ' : ''}${e.s.t} ___ ${e.r}`.trim() + (/[.!?]$/.test(e.r) ? '' : '.') + (e.nach ? ' ' + e.nach : '');
      return wahl(R, { k: 'zustand-wahl', q: 'Zustand oder Tätigkeit? Wähle die passende Form.', say: 'Zustand oder Tätigkeit? Wähle die passende Form.', satz, options: [f, prog, dritte], z, tip: TIPP.zustand, sol: `„${e.v}“ ist hier ein Zustand, keine Tätigkeit: simple present, auch bei now. ${weg(z)}`, wort: glosse(e.v, e.r), id: W.id() });
    }
    if (lv === 6) return kontrastText(W, 1);
    if (lv === 7) {
      const art = W.eins(['H', 'N']), x = zieh(W, art, klar), y = zieh(W, art === 'H' ? 'N' : 'H', Object.assign({ filter: (g) => g.v !== x.g.v }, klar)), u = zieh(W, W.eins(['H', 'N']), Object.assign({ filter: (g) => g.v !== x.g.v && g.v !== y.g.v }, klar));
      const falsch = F.formen(ziel(x.g.v, art === 'H' ? 'prog' : 'pres', x.s))[0];
      return fehler({ k: 'vergleich-fehler', q: 'Ein Verb steht in der falschen Zeit. Tippe es an und verbessere es.', say: 'Ein Verb steht in der falschen Zeit. Tippe es an und verbessere es.', saetze: R.shuffle([satzMit(x, { w: falsch, falsch: true }), satzMit(y, { w: F.formen(y.z)[0] }), satzMit(u, { w: F.formen(u.z)[0] })]), tip: TIPP.wahl2, wort: worte(x.wort, y.wort, u.wort), id: W.id() });
    }
    // 8: Telefongespräch oder zwei Gegensätze
    if (W.eins(['telefon', 'telefon', 'gegensatz']) === 'gegensatz') return kontrastText(W, 2);
    const kind = (s) => s.g === 'k' && s.p === 3 && !/^My/.test(s.t);
    const x = zieh(W, 'N', { sig: false, person: kind, filter: (g) => HELFEN.includes(g.id) }), n = W.eins(D.personen.filter((s) => kind(s) && s.t !== x.s.t)), sig = W.eins(signale(x.g, 'H', x.s, { nurEnde: true }));
    const mitDir = W.eins(['want', 'need']), a = pron(x.s), a2 = pron(n), objekt = x.s.pr === 'he' ? 'him' : 'her';
    const zs = [ziel(mitDir, 'pres', { t: 'I', pr: 'I', p: 1 }, { statisch: true, grund: `„${mitDir}“ ist ein Zustand, keine Tätigkeit.` }), ziel(x.g.v, 'prog', a, { grund: 'Gefragt ist, wo jemand gerade ist: Es passiert jetzt.' }), ziel('do', 'pres', a, { grund: sig.grund }), ziel('help', 'prog', n, { teil: 'aux' }), ziel('help', 'pres', a2, { grund: ART_GRUND.H('never') })];
    return text({ k: 'vergleich-telefon', q: 'Ergänze das Telefongespräch: simple present oder present progressive?', say: 'Ergänze das Telefongespräch.', text: `– Hello! Where is ${x.s.t}? I [[0]] (${mitDir}) ${mitDir === 'want' ? `to talk to ${objekt} now` : `${x.s.pr === 'he' ? 'his' : 'her'} help now`}.\n– ${a.t} [[1]] (${x.g.v}) ${rest(x.g.r, a)}. ${a.t} [[2]] (do) that ${sig.w}.\n– [[3]] ${n.t} helping ${objekt}?\n– No, ${a2.t.toLowerCase()} isn't. ${a2.t} never [[4]] (help)!`,
      gaps: zs.map((z) => ({ z })), tip: TIPP.wahl2 + ' Aber Achtung: Wollen und Brauchen sind Zustände.', wort: worte(x.wort), id: W.id(), sol: `${zs[0].grund} ${sig.grund} ${ART_GRUND.H('never')} Was gerade passiert: be mit -ing.` });
  }
  /** Arbeiten, bei denen jemand helfen kann (Telefongespräch) */
  const HELFEN = ['tidy {his} {room|rooms}', 'clean {his} {bike|bikes}', 'brush the dog', 'cook dinner for the family', 'bake biscuits', 'make pancakes', 'water the flowers', 'empty the dishwasher', 'dry the dishes', 'peel potatoes', 'feed the rabbits', 'sell lemonade in front of the house', 'repair old bikes', 'build model planes', 'cut the grass', 'try a new recipe', 'carry the shopping into the house'].map((id) => D.gruppen.find((g) => g.id === id).id);
  function kontrastText(W, n) {
    const teileT = [], zs = [];
    const liste = W.mehr(D.kontrast, n), da = [];
    liste.forEach((k) => {
      const s = W.eins(personenFuer(k.g, k.v2 === 'sleep' ? { ohneIch: true } : null).filter((y) => y.pr !== 'I' || n === 1)), oft = W.eins(['usually', 'often']), jetzt = W.eins(['right now', 'at the moment']);
      const a = s.p === 1 ? s : pron(s);
      da.push(s.t);
      const i = zs.length;
      zs.push(ziel(k.v1, 'pres', s, { grund: ART_GRUND.H(oft) }), ziel(k.v2, 'prog', a, { grund: ART_GRUND.N(jetzt) }));
      const r2 = rest(k.r2, s);
      teileT.push(`${s.t} ${oft} [[${i}]] (${k.v1}) ${rest(k.r1, s)}, but ${jetzt} ${lowSub(a.t)} [[${i + 1}]] (${k.v2})${r2 ? ' ' + r2 : ''}.`);
    });
    if (n > 1 && da[0] === da[1]) return null;
    return text({ k: 'gegensatz-' + n, q: 'Sonst so, gerade jetzt anders: simple present oder present progressive?', say: 'Sonst so, gerade jetzt anders. Setze die Verben in die richtige Form.', text: teileT.join('\n'), gaps: zs.map((z) => ({ z })), tip: TIPP.wahl2, wort: worte(...[].concat(...liste.map((k) => [glosse(k.v1, k.r1), glosse(k.v2, k.r2)]))), id: W.id() });
  }

  /* ======================= 4 simple past: -ed, was, were ======================= */
  const reg = (g) => F.verb(g.v).reg;
  /** Satz aus D.gestern mit Zeitangabe am Ende oder am Anfang */
  function gestern(W, o = {}) {
    const e = W.eins(D.gestern.filter(o.filter || (() => true))), vorn = W.eins(['e', 'e', 'f']) === 'f' && !/^when/.test(e.zeit);
    const sig = { w: e.zeit, pos: vorn && !o.nurEnde ? 'front' : 'end', art: 'P', grund: ART_GRUND.P(e.zeit) };
    return { e, s: e.s, r: e.r, sig, z: ziel(e.v, 'past', e.s, { grund: sig.grund }), b: bau(e.s, e.r, sig), wort: glosse(e.v, e.r), g: e };
  }
  /** Regelmäßig: aus den Wortgruppen oder den ganzen Sätzen */
  function regel(W, filter = () => true) {
    if (W.eins(['g', 's']) === 's' && D.gestern.some((e) => reg(e) && filter(e))) { const x = gestern(W, { filter: (e) => reg(e) && filter(e) }); W.eins(['-']); return x; }
    return zieh(W, 'P', { filter: (g) => reg(g) && filter(g) });
  }
  const paarEins = (v) => F.verb(v).past.length === 1;
  function vergangen(lv, R, fix) {
    const W = Wahl(R, fix);
    if (lv === 1) {
      const e = W.eins(D.war), z = ziel('be', 'past', e.s, { grund: ART_GRUND.P(e.zeit) });
      return wahl(R, { k: 'past-war', q: 'was oder were? Wähle die passende Form.', say: 'Wähle die passende Form der Vergangenheit.', satz: `${e.s.t} ___ ${e.r} ${e.zeit}.`, options: ['was', 'were', e.s.p === 3 || e.s.p === 1 ? 'is' : 'are'], z, tip: TIPP.war + (e.da ? ' Nach There zählt das Wort dahinter: eins oder mehrere?' : ''), sol: weg(z), id: W.id() });
    }
    if (lv === 2) {
      const art = W.eins(['nur', 'd', 'ied', 'doppelt', 'vokal-y', 'ied', 'doppelt', 'd']), v = W.eins(Object.keys(D.verben).filter((y) => F.verb(y).reg && paarEins(y) && F.artEd(y) === art));
      const s = W.eins(NICHT_ER.includes(v) ? [{ id: 'it', t: 'It', pr: 'it', p: 3 }] : [{ id: 'she', t: 'She', pr: 'she', p: 3 }, { id: 'they', t: 'They', pr: 'they', p: 6 }, { id: 'we', t: 'We', pr: 'we', p: 4 }]), z = ziel(v, 'past', s);
      return wahl(R, { k: 'past-schreib', q: 'Welche Form ist richtig geschrieben? (simple past)', say: 'Welche Form ist richtig geschrieben?', satz: `${s.t} ___ (${v})`, options: [F.verb(v).past[0]].concat(R.sample(F.falschEd(v), 2)), z, tip: TIPP.ed, sol: `${F.regelEd(v)} So entsteht ${F.verb(v).past[0]}.`, wort: wortZeile(v), id: W.id(), explain: () => 'So wird es nicht geschrieben. ' + F.regelEd(v) });
    }
    if (lv === 3) {
      const x = regel(W), v = x.z.v, st = v.slice(0, -1), c = v[v.length - 1], a = F.artEd(v);
      const zweit = a === 'ied' || /e$/.test(v) ? st : /[aeiou]$/.test(v) || /y$/.test(v) ? st : v + c;
      return teile({ k: 'past-bauen', q: 'Baue die richtige Form: simple past.', say: 'Baue die richtige Form.', satz: setz(x.b, '___'), bau: '{0}{1}', slots: [{ label: 'Stamm', opts: R.shuffle([v, zweit]) }, { label: 'Endung', opts: ['ed', 'd', 'ied'] }], z: Object.assign({}, x.z, { grund: null }), tip: TIPP.ed, sol: weg(x.z), wort: x.wort, id: W.id() });
    }
    if (lv === 4) {
      if (W.eins(['ordnen', 'wahl']) === 'wahl') return signalWahl(W, R, 'P', ['right now', 'at the moment', 'tomorrow', 'next week']);
      const l = W.mehr(D.vorbei, 5).slice().sort((a, b) => b.tage - a.tage);
      return { type: 'order', k: 'zeitleiste-ordnen', q: 'Ordne auf der Zeitleiste: Was ist am längsten her?', say: 'Ordne die Zeitangaben. Beginne mit dem, was am längsten her ist.', items: l.map((x) => x.w), a: l.map((x) => x.w), sep: ' → ', ends: ['am längsten her', 'zuletzt'], tip: 'ago heißt „vor“: two days ago = vor zwei Tagen. Achte auf die Einheit: minutes, hours, days, weeks, months, years.', sol: 'Zuerst zählt die Einheit: Jahre sind länger her als Monate, Monate länger als Wochen, dann Tage, Stunden, Minuten. Erst danach zählt die Zahl.', id: W.id() };
    }
    if (lv === 5) {
      const e = W.eins(D.war.filter((x) => !x.da && x.s.t !== 'It' && !/\bmy\b/.test(x.r))), frage = W.eins(['frage', 'nicht']) === 'frage', f = frage ? fragend(e.s) : e.s, b = F.be('past', f.p), z = ziel('be', 'past', f, { neg: !frage }), andere = b === 'was' ? 'were' : 'was';
      const S0 = frage ? f.t : e.s.t;
      return legen(R, { k: frage ? 'past-war-frage' : 'past-war-nicht', q: frage ? 'Lege die Frage in der Vergangenheit. Zwei Kärtchen bleiben übrig.' : 'Lege den verneinten Satz in der Vergangenheit. Zwei Kärtchen bleiben übrig.', say: frage ? 'Lege die Frage. Zwei Kärtchen bleiben übrig.' : 'Lege den verneinten Satz. Zwei Kärtchen bleiben übrig.', ok: [frage ? [b, S0, e.r] : [S0, b + "n't", e.r]], extra: frage ? [andere, 'did'] : [andere + "n't", "didn't"], nach: ` ${e.zeit}${frage ? '?' : '.'}`, tip: frage ? 'In der Frage tauschen Person und was oder were die Plätze. Ein weiteres Hilfsverb brauchst du nicht.' : 'Not hängt sich direkt an was oder were an. Ein weiteres Hilfsverb brauchst du nicht.', sol: `${frage ? weg(Object.assign({}, z, { neg: false })) + ' In der Frage steht es ganz vorn.' : weg(z)}`, id: W.id(),
        explain(w) {
          if (w.some((y) => /^did/.test(y))) return 'Bei be brauchst du kein did. Was und were können das allein.';
          if (w.some((y) => y.replace("n't", '') === andere)) return F.diagnose(ziel('be', 'past', f), andere).text;
          return frage ? 'In der Frage steht was oder were vor der Person, ganz am Anfang.' : 'Zuerst die Person, dann was oder were mit not, dann der Rest.';
        } });
    }
    if (lv === 6) {
      const art = W.eins(['reg', 'reg', 'reg', 'be', 'be-nicht']);
      if (art === 'reg') { const x = regel(W); return text({ k: 'past-tippen', q: 'Setze das Verb ins simple past.', say: 'Setze das Verb in die Vergangenheit.', text: setz(x.b, `[[0]] ${hinweis(x.z)}`), gaps: [{ z: Object.assign({}, x.z, { grund: null }) }], tip: TIPP.past + ' ' + TIPP.ed, wort: x.wort, id: W.id() }); }
      const e = W.eins(D.war), z = ziel('be', 'past', e.s, art === 'be-nicht' ? { neg: true } : {});
      return text({ k: 'past-tippen-' + art, q: 'Setze das Verb ins simple past.', say: 'Setze das Verb in die Vergangenheit.', text: `${e.s.t} [[0]] ${hinweis(z)} ${e.r} ${e.zeit}.`, gaps: [{ z }], tip: TIPP.war + (z.neg ? ' Zum Verneinen kommt not dazu.' : ''), wort: 'be = sein', id: W.id() });
    }
    if (lv === 7) {
      const art = W.eins(['schreib', 'schreib', 'be', 'zeit']);
      const e = W.eins(D.war.filter((x) => !x.da)), zE = ziel('be', 'past', e.s, { grund: ART_GRUND.P(e.zeit) }), bf = F.be('past', e.s.p);
      const x = regel(W, (g) => art !== 'schreib' || F.artEd(g.v) !== 'nur');
      const eins = [e.s.t, art === 'be' ? { w: bf === 'was' ? 'were' : 'was', z: zE, falsch: true } : { w: bf, z: zE }, `${e.r} ${e.zeit}.`];
      const zwei = satzMit(x, art === 'schreib' ? { w: F.falschEd(x.z.v)[0], falsch: true } : art === 'zeit' ? { w: F.formen(ziel(x.z.v, 'pres', x.s))[0], falsch: true } : { w: F.formen(x.z)[0] });
      return fehler({ k: 'past-fehler-' + art, q: 'Ein Verb ist falsch. Tippe es an und verbessere es. (simple past)', say: 'Ein Verb ist falsch. Tippe es an und verbessere es.', saetze: R.chance(0.5) ? [eins, zwei] : [zwei, eins], wort: x.wort, id: W.id() });
    }
    if (W.eins(['text', 'news']) === 'news') return nachrichten(W, true);
    return geschichte(W, R, D.berichte, 4, { k: 'past-bericht', q: 'Setze die Verben ins simple past.', say: 'Setze die Verben in die Vergangenheit.', tip: TIPP.war + ' ' + TIPP.past });
  }
  /** Kleiner Text: n der markierten Verben werden Lücken, die anderen stehen schon da */
  function geschichte(W, R, liste, n, o) {
    const e = W.eins(liste), st = D.stuecke(e.t), stellen = st.map((x, i) => (typeof x === 'string' ? -1 : i)).filter((i) => i >= 0);
    const darf = stellen.filter((i) => !o.darf || o.darf(st[i])), weg_ = R.sample(darf, n), gaps = [], album = [], woerter = [];
    const PR = { 1: 'I', 2: 'you', 3: 'he, she, it', 4: 'we', 6: 'they' };
    const t = st.map((x, i) => {
      if (typeof x === 'string') return x;
      const z = { v: x.v, z: x.z, p: x.p, neg: x.neg, s: { t: PR[x.p], pr: PR[x.p] } };
      if (!weg_.includes(i)) return F.formen(z)[0];
      gaps.push({ z });
      if (x.v !== 'be') woerter.push(glosse(x.v, typeof st[i + 1] === 'string' ? st[i + 1] : ''));
      if (x.v !== 'be') album.push(x.v);
      return `[[${gaps.length - 1}]] ${hinweis(z)}`;
    }).join('');
    return text(Object.assign({}, o, { tip: o.tip === true ? unregTipp(gaps.map((g) => g.z.v)) : o.tip, titel: e.titel, text: t, gaps, album: o.album ? uniq(album) : null, wort: worte(...woerter), id: W.id() }));
  }

  /** Schulnachrichten: vier Meldungen von verschiedenen Leuten, jede mit einer Lücke */
  function nachrichten(W, regelm) {
    const da = [], verben = [], woerter = [], zeilen = [], zs = [];
    const passt = (e) => !da.includes(e.s.t) && !['I', 'We', 'You', 'It', 'They', 'He', 'She'].includes(e.s.t) && !/^(My|Our)\b| and I$/.test(e.s.t) && !/\b(us|me|our|my|centur)/.test(e.r) && !/hundred|fifty years/.test(e.zeit);
    for (let i = 0; i < 4; i++) {
      const war_ = regelm && i === 2, e = W.eins(war_ ? D.war.filter((x) => passt(x) && !x.da) : D.gestern.filter((x) => passt(x) && !verben.includes(x.v) && (regelm ? F.verb(x.v).reg : unr(x))));
      da.push(e.s.t);
      if (!war_) { verben.push(e.v); woerter.push(glosse(e.v, e.r)); }
      const z = ziel(war_ ? 'be' : e.v, 'past', e.s, { grund: ART_GRUND.P(e.zeit) });
      zs.push(z);
      zeilen.push(`${e.s.t} [[${i}]] ${hinweis(z)} ${e.r} ${e.zeit}.`);
    }
    return text({ k: regelm ? 'past-nachrichten' : 'unreg-nachrichten', titel: 'School news', q: 'Setze die Verben ins simple past.', say: 'Setze die Verben in die Vergangenheit.', text: zeilen.join('\n'), gaps: zs.map((z) => ({ z })), tip: regelm ? TIPP.war + ' ' + TIPP.past : unregTipp(verben), wort: worte(...woerter), album: regelm ? null : verben, id: W.id() });
  }

  /* ======================= 5 unregelmäßige Verben ======================= */
  /** Muster zum Sortieren: Bei jedem Verb passt genau eines (das Beispiel in „unter“ steht nicht unter den Kärtchen) */
  D.muster = [
    { id: 'aught', text: '-ought, -aught', unter: 'wie teach, taught', v: ['bring', 'buy', 'catch', 'fight', 'think'] },
    { id: 'ew', text: '-ew', unter: 'wie grow, grew', v: ['draw', 'fly', 'know', 'throw'] },
    { id: 'gleich', text: 'bleibt gleich', unter: 'wie put, put', v: ['cost', 'cut', 'hit', 'hurt'] },
    { id: 'ia', text: 'aus i wird a', unter: 'wie begin, began', v: ['drink', 'give', 'ring', 'sing', 'sit', 'swim'] },
    { id: 'oe', text: '-o- und -e am Ende', unter: 'wie break, broke', v: ['choose', 'drive', 'ride', 'speak', 'steal', 'wake', 'wear', 'write'] },
    { id: 'eee', text: 'aus ee wird e', unter: 'wie meet, met', v: ['feed', 'feel', 'keep', 'sleep'] },
  ];
  const unr = (e) => F.verb(e.v).album;
  const einzig = (v) => paarEins(v);
  function unregel(lv, R, fix) {
    const W = Wahl(R, fix);
    if (lv === 1) {
      const l = W.mehr(D.album.filter(einzig), 4), a = {}, why = {};
      l.forEach((v) => { a[v] = F.verb(v).past[0]; });
      const t = { type: 'e5-time-paare', k: 'unreg-paare', q: 'Finde zu jedem Verb das simple past.', say: 'Finde zu jedem Verb die Form der Vergangenheit.', left: l.map((v) => ({ v, text: `${v} (${F.verb(v).de.split(', ')[0].replace(/[()]/g, '')})` })), right: l.map((v) => F.verb(v).past[0]), a, why, tip: 'Beginne mit den Paaren, die du sicher weißt. Oft bleiben Anfang und Ende des Wortes ähnlich, nur der Vokal ändert sich.', sol: l.map((v) => `${v}, ${a[v]}`).join('; ') + '.', album: l, id: W.id() };
      t.explain = (g, res) => { const v = res.wrong[0], w = g[v], u = l.find((x) => a[x] === w); return u && u !== v ? `„${w}“ ist das simple past von „${u}“, nicht von „${v}“.` : `Bei „${v}“ stimmt es noch nicht.`; };
      return t;
    }
    if (lv === 2) {
      const x = gestern(W, { filter: (e) => unr(e) && einzig(e.v) }), V = F.verb(x.z.v), opt = uniq([V.past[0]].concat(R.shuffle(uniq(F.mitEd(V.v).slice(0, 1).concat(V.pp && V.pp !== V.v ? V.pp : [], F.mitEd(V.v)))).slice(0, 2), V.v === V.past[0] ? V.s : V.v)).slice(0, 4);
      return wahl(R, { k: 'unreg-wahl', q: 'Welche Form ist das simple past?', say: 'Welche Form ist die Vergangenheit?', satz: setz(x.b, '___'), options: opt, z: x.z, tip: unregTipp([V.v]), sol: weg(x.z), wort: x.wort, album: [V.v], id: W.id() });
    }
    if (lv === 3) {
      if (W.eins(['muster', 'muster', 'reg']) === 'muster') {
        const m = W.mehr(D.muster, 3), l = [].concat(...m.map((x) => W.mehr(x.v, 2))), a = {}, why = {};
        l.forEach((v) => { const x = m.find((y) => y.v.includes(v)); a[v] = x.id; why[v] = x.id === 'gleich' ? `„${v}“ verändert sich gar nicht: Grundform und simple past sind gleich.` : `Sprich dir das simple past von „${v}“ vor und vergleiche die Vokale. Zu diesem Korb passt es nicht.`; });
        return { type: 'e5-time-linie', k: 'unreg-muster', art: 'koerbe', q: 'Wie ändert sich das Verb im simple past? Sortiere nach dem Muster.', say: 'Wie ändert sich das Verb in der Vergangenheit? Sortiere nach dem Muster.', karten: R.shuffle(l).map((v) => ({ v, text: v })), zonen: m.map((x) => ({ v: x.id, text: x.text, unter: x.unter })), a, why, tip: 'Sage dir das simple past leise vor und schreibe es im Kopf. Welche Buchstaben haben sich geändert?', sol: l.map((v) => `${v}, ${F.verb(v).past[0]}`).join('; ') + '.', explain: (g, res) => res.why, wort: worte(...l.map((v) => wortZeile(v, F.verb(v).de.split(',')[0]))), album: l, id: W.id() };
      }
      const u = W.mehr(D.album.filter(einzig), 3), r = W.mehr(Object.keys(D.verben).filter((v) => F.verb(v).reg), 3), l = u.concat(r), a = {}, why = {};
      l.forEach((v) => { a[v] = F.verb(v).reg ? 'reg' : 'unreg'; why[v] = F.verb(v).reg ? `„${v}“ ist regelmäßig, das simple past endet auf -ed: ${F.verb(v).past[0]}.${F.artEd(v) === 'nur' ? '' : ' ' + F.regelEd(v)}` : `„${v}“ hat eine eigene Form, ohne -ed. Du musst sie auswendig lernen.`; });
      return { type: 'e5-time-linie', k: 'unreg-regel', art: 'koerbe', q: 'Regelmäßig oder unregelmäßig? Sortiere die Verben.', say: 'Regelmäßig oder unregelmäßig? Sortiere die Verben.', karten: R.shuffle(l).map((v) => ({ v, text: v })), zonen: [{ v: 'reg', text: 'regelmäßig', unter: 'simple past mit -ed' }, { v: 'unreg', text: 'unregelmäßig', unter: 'eigene Form' }], a, why, tip: 'Hänge in Gedanken -ed an. Kennst du das Wort so? Oder gibt es eine andere Form?', sol: 'Unregelmäßig: ' + u.map((v) => `${v}, ${F.verb(v).past[0]}`).join('; ') + '.', explain: (g, res) => res.why, wort: worte(...l.map((v) => wortZeile(v, F.verb(v).de.split(',')[0]))), album: u, id: W.id() };
    }
    if (lv === 4) {
      const v = W.eins(D.album.filter((x) => einzig(x) && F.verb(x).past[0].length > 2 && F.verb(x).past[0].length < 10 && F.verb(x).past[0] !== x)), p = F.verb(v).past[0];
      const da = p.split(''), extra = R.shuffle(uniq((v + 'aeiou').split('')).filter((c) => !da.includes(c))).slice(0, 2);
      return legen(R, { k: 'unreg-buchstaben', q: `Lege das simple past von „${v}“. Zwei Buchstaben bleiben übrig.`, say: 'Lege die Vergangenheit des Verbs. Zwei Buchstaben bleiben übrig.', satz: `${v} → ?`, ok: [da], extra, buchstaben: true, tip: unregTipp([v]), sol: weg({ v, z: 'past', p: 3 }), wort: wortZeile(v), album: [v], id: W.id(),
        explain(w) { const g = w.join(''); if (g.length !== p.length) return `„${g}“ hat nicht die richtige Länge.`; const n = w.findIndex((c, i) => c !== da[i]); return F.mitEd(v).includes(g) ? F.diagnose({ v, z: 'past', p: 3 }, g).text : n > 0 ? `Der Anfang „${g.slice(0, n)}“ stimmt. Prüfe die Buchstaben danach.` : 'Schon der erste Buchstabe stimmt nicht: Er ist meistens derselbe wie in der Grundform.'; } });
    }
    if (lv === 5) {
      const l = W.mehr(D.album, 3);
      const t = text({ k: 'unreg-tippen', q: 'Schreibe das simple past.', say: 'Schreibe die Vergangenheit der Verben.', text: l.map((v, i) => `${v} → [[${i}]]`).join('\n'), gaps: l.map((v) => ({ z: { v, z: 'past', p: 3, grund: 'Gesucht ist das simple past.' } })), tip: unregTipp(l), wort: worte(...l.map((v) => wortZeile(v))), album: l, id: W.id() });
      t.tabelle = true;
      return t;
    }
    if (lv === 6) {
      const x = gestern(W, { filter: unr });
      return text({ k: 'unreg-satz', q: 'Setze das Verb ins simple past.', say: 'Setze das Verb in die Vergangenheit.', text: setz(x.b, `[[0]] ${hinweis(x.z)}`), gaps: [{ z: Object.assign({}, x.z, { grund: null }) }], tip: unregTipp([x.z.v]), wort: x.wort, album: [x.z.v], id: W.id() });
    }
    if (lv === 7) {
      const l = W.mehr(D.album.filter((v) => einzig(v)), 4), hin = R.shuffle([true, true, false, false]);
      const t = text({ k: 'unreg-tabelle', q: 'Ergänze die Tabelle: Grundform und simple past.', say: 'Ergänze die Tabelle: links die Grundform, rechts die Vergangenheit.', text: l.map((v, i) => (hin[i] ? `${v} → [[${i}]]` : `[[${i}]] → ${F.verb(v).past[0]}`)).join('\n'), gaps: l.map((v, i) => (hin[i] ? { z: { v, z: 'past', p: 3, grund: 'Gesucht ist das simple past.' } } : { grund: true, v, aus: F.verb(v).past[0] })), tip: 'Links steht die Grundform, rechts das simple past. Sprich dir die Reihe leise vor, dann findest du das fehlende Glied.', sol: l.map((v) => `${v}, ${F.verb(v).past[0]}`).join('; ') + '.', album: l, id: W.id() });
      t.tabelle = true;
      return t;
    }
    if (W.eins(['text', 'news']) === 'news') return nachrichten(W, false);
    return geschichte(W, R, D.geschichten, 5, { k: 'unreg-geschichte', q: 'Setze die Verben ins simple past.', say: 'Setze die Verben in die Vergangenheit.', tip: true, album: true, darf: (x) => x.v !== 'be' && x.v !== 'want' });
  }

  /* ======================= 6 did und didn't ======================= */
  const ohneMich = (e) => !/\b(us|me|our|my)\b/.test(e.r);
  /** Vergangenheitssatz mit einem Verb, dessen Grundform sich vom simple past unterscheidet */
  function war(W, o = {}) {
    const f = (e) => F.verb(e.v).past[0] !== e.v && (!o.filter || o.filter(e));
    if (!o.nurSaetze && W.eins(['s', 's', 'g']) === 'g') { const x = zieh(W, 'P', { nurEnde: o.nurEnde, filter: f, person: (s) => !o.person || o.person(s) }); return x; }
    const x = gestern(W, { nurEnde: o.nurEnde, filter: (e) => f(e) && ohneMich(e) && e.s.t !== 'It' && (!o.person || o.person(e.s)) });
    if (!o.nurSaetze) W.eins(['-']);
    return x;
  }
  function mitDid(lv, R, fix) {
    const W = Wahl(R, fix);
    if (lv === 1) {
      const frage = W.eins(['frage', 'nicht']) === 'frage', x = war(W, { nurEnde: true }), f = frage ? fragend(x.s) : x.s, z = Object.assign({}, x.z, { p: f.p, s: { t: f.t, pr: f.pr }, teil: frage ? 'aux' : 'neg' });
      const d = F.doForm('pres', f.p), b = F.be('past', f.p), v = x.z.v, r = x.g.r.includes('{') ? rest(x.g.r, f) : x.r;
      return wahl(R, { k: frage ? 'did-wahl-frage' : 'did-wahl-nicht', q: frage ? 'Welches Hilfsverb gehört in die Frage?' : 'Welches Hilfsverb passt zum Satz?', say: frage ? 'Welches Hilfsverb gehört in die Frage?' : 'Welches Hilfsverb passt zum Satz?', satz: frage ? `___ ${f.t} ${v} ${r} ${x.sig.w}?` : `${f.t} ___ ${v} ${r} ${x.sig.w}.`, options: frage ? ['Did', cap(d), cap(b)] : ["didn't", d + "n't", b + "n't"], a: frage ? 'Did' : "didn't", z, tip: 'Schau auf die Zeitangabe und auf das Verb: Es steht schon in der Grundform da.', sol: `${x.sig.grund} ${weg(z)}`, wort: x.wort, id: W.id() });
    }
    if (lv === 2) {
      const frage = W.eins(['frage', 'nicht']) === 'frage', x = war(W, { nurEnde: true }), f = frage ? fragend(x.s) : x.s, z = Object.assign({}, x.z, { p: f.p, s: { t: f.t, pr: f.pr }, teil: 'haupt' }), V = F.verb(z.v), r = x.g.r.includes('{') ? rest(x.g.r, f) : x.r;
      return wahl(R, { k: 'did-verb', q: 'Welche Form des Verbs passt nach dem Hilfsverb?', say: 'Welche Form des Verbs passt nach dem Hilfsverb?', satz: frage ? `Did ${f.t} ___ ${r} ${x.sig.w}?` : `${f.t} didn't ___ ${r} ${x.sig.w}.`, options: [V.v, V.past[0], V.s], z, tip: TIPP.did, sol: weg(z), wort: x.wort, id: W.id() });
    }
    if (lv === 3) {
      const x = war(W), z = Object.assign({}, x.z, { neg: true, grund: null }), V = F.verb(z.v), d = F.doForm('pres', x.s.p);
      return teile({ k: 'did-nicht', q: 'Verneine den Satz: simple past.', say: 'Verneine den Satz.', vorher: setz(x.b, F.formen(x.z)[0]), satz: setz(x.b, '___'), bau: '{0} {1}', slots: [{ label: 'Hilfsverb', opts: R.shuffle(["didn't", d + "n't", F.be('past', x.s.p) + "n't"]) }, { label: 'Verb', opts: R.shuffle([V.v, V.past[0], V.s]) }], z, tip: TIPP.did, sol: weg(z), wort: x.wort, id: W.id() });
    }
    if (lv === 4) return frageDid(W, R, false);
    if (lv === 5) return frageDid(W, R, true);
    if (lv === 6) {
      const x = war(W, { nurEnde: true }), f = fragend(x.s), eigen = x.s.p === 1 || x.s.p === 4, a = eigen ? { t: x.s.p === 1 ? 'I' : 'We', pr: x.s.pr, p: x.s.p } : pron(x.s), r = x.g.r.includes('{') ? rest(x.g.r, f) : x.r;
      const zs = [ziel(x.z.v, 'past', f, { teil: 'aux', grund: x.sig.grund }), ziel(x.z.v, 'past', f, { teil: 'haupt' }), ziel(x.z.v, 'past', a, { teil: 'kurz' })];
      return text({ k: 'did-gespraech', q: 'Ergänze Frage und Kurzantwort im simple past.', say: 'Ergänze Frage und Kurzantwort in der Vergangenheit.', text: `– [[0]] ${f.t} [[1]] (${x.z.v}) ${r} ${x.sig.w}?\n– No, ${lowSub(a.t)} [[2]].`, gaps: zs.map((z) => ({ z })), tip: TIPP.did + ' Die Kurzantwort nimmt dasselbe Hilfsverb.', wort: x.wort, id: W.id() });
    }
    if (lv === 7) {
      const art = W.eins(['nicht-past', 'nicht-zeit', 'frage-past', 'frage-zeit', 'nicht-past', 'frage-past']), frage = art.startsWith('frage');
      const x = war(W, { nurEnde: frage }), y = war(W, { nurEnde: true, filter: (e) => e.v !== x.z.v }), V = F.verb(x.z.v), f = frage ? fragend(x.s) : x.s, r = x.g.r.includes('{') ? rest(x.g.r, f) : x.r;
      const zA = Object.assign({}, x.z, { p: f.p, s: { t: f.t, pr: f.pr }, teil: frage ? 'aux' : 'neg' }), zH = Object.assign({}, zA, { teil: 'haupt', grund: null }), d = F.doForm('pres', f.p), zeitF = art.endsWith('zeit');
      const cA = { w: frage ? (zeitF ? cap(d) : 'Did') : zeitF ? d + "n't" : "didn't", z: zA }, cH = { w: zeitF ? V.v : V.past[0], z: zH };
      (zeitF ? cA : cH).falsch = true;
      const satz = frage ? [cA, f.t, cH, `${r} ${x.sig.w}?`] : [x.b.vor, cA, cH, x.b.nach];
      return fehler({ k: 'did-fehler-' + art, q: 'Ein Verb ist falsch. Tippe es an und verbessere es. (simple past)', say: 'Ein Verb ist falsch. Tippe es an und verbessere es.', saetze: R.chance(0.5) ? [satz, satzMit(y, { w: F.formen(y.z)[0] })] : [satzMit(y, { w: F.formen(y.z)[0] }), satz], tip: TIPP.did, wort: worte(x.wort, y.wort), id: W.id() });
    }
    // 8: ganzen Satz schreiben
    const art = W.eins(['nicht', 'frage', 'wort']), x = war(W, { nurSaetze: true, nurEnde: true, filter: (e) => art !== 'wort' || e.w });
    const e = x.e, f = fragend(e.s), s = setz(x.b, F.formen(x.z)[0]), z = x.z, und = / and I$/.test(e.s.t) ? ((x) => [`you and ${x}`, `${x} and you`])(fragend({ t: e.s.t.replace(/ and I$/, ''), p: 3 }).t) : [], subj = uniq([f.t, lowSub(e.s.t)].concat(und));
    let saetze, q, ohneZiel = null;
    if (e.s.p === 3 || e.s.p === 6) subj.push(e.s.pr); // „What did he break?“: Das Fürwort geht auch
    if (art === 'nicht') { saetze = uniq([e.s.t, cap(e.s.pr)]).filter((t) => t === e.s.t || !und.length).reduce((l, t) => l.concat(`${t} didn't ${e.v} ${e.r} ${e.zeit}.`, `${cap(e.zeit)} ${lowSub(t)} didn't ${e.v} ${e.r}.`), []); q = 'Schreibe den Satz verneint (simple past).'; }
    else if (art === 'frage') { saetze = [].concat(...[` ${e.zeit}`, ''].map((zeit) => subj.map((t) => `Did ${t} ${e.v} ${e.r}${zeit}?`))); q = 'Schreibe die Frage zu diesem Satz. Die Antwort könnte Yes oder No sein.'; }
    else {
      ohneZiel = e.r.replace(e.ziel, '').replace(/\s+/g, ' ').trim();
      // Zeit und Nebensachen (to school, for her mum) dürfen fehlen, ein Objekt oder der Ort bei put nicht
      const mitte = uniq([ohneZiel, e.v !== 'put' && /^(to|for|at|in|on|with|into|from|by|over) /.test(ohneZiel) ? '' : ohneZiel]).map((m) => (m ? ' ' + m : ''));
      saetze = [].concat(...[` ${e.zeit}`, ''].map((zeit) => [].concat(...mitte.map((m) => subj.map((t) => `${e.w} did ${t} ${e.v}${m}${zeit}?`)))));
      if (e.w === 'Who') saetze.push(...saetze.map((y) => y.replace('Who', 'Whom')));
      if (/^to /.test(e.ziel)) saetze.push(...[` ${e.zeit}`, ''].map((zeit) => subj.map((t) => `Where did ${t} ${e.v}${ohneZiel ? ' ' + ohneZiel : ''} to${zeit}?`)).reduce((a, b) => a.concat(b))); // Where did they fly to?
      q = 'Frage nach dem markierten Teil.';
    }
    const satz = art === 'wort' ? s.replace(e.ziel, `[${e.ziel}]`) : s;
    return text({ k: 'did-satz-' + art, q, say: art === 'nicht' ? 'Schreibe den Satz verneint.' : art === 'frage' ? 'Schreibe die Frage zu diesem Satz.' : 'Frage nach dem markierten Teil.', satz, text: '[[0]]', gaps: [{ saetze, z, neg: art === 'nicht', frage: art !== 'nicht' }], tip: art === 'nicht' ? TIPP.did : (art === 'wort' ? TIPP.didW + ' Ist der markierte Teil eine Person, eine Sache oder ein Ort? Danach richtet sich das Fragewort.' : TIPP.didQ), sol: `${art === 'nicht' ? 'didn’t' : 'did'} trägt die Vergangenheit, das Verb steht in der Grundform: ${e.v}.` + (art === 'wort' ? ` Der markierte Teil fällt weg, dafür steht vorn ${e.w}.` : ''), wort: x.wort, id: W.id() });
  }
  function frageDid(W, R, mitWort) {
    const x = war(W, { nurSaetze: mitWort, nurEnde: true, filter: (e) => !mitWort || e.w, person: (s) => !['They', 'He', 'She'].includes(s.t) }), e = x.e, f = fragend(x.s), V = F.verb(x.z.v);
    const r = mitWort ? e.r.replace(e.ziel, '').replace(/\s+/g, ' ').trim() : x.g.r.includes('{') ? rest(x.g.r, f) : x.r;
    const wort = mitWort ? [e.w.toLowerCase()] : [], ok = wort.concat(['did', f.t, V.v], r ? [r] : []), extra = [V.past[0], F.doForm('pres', f.p)];
    const zA = ziel(V.v, 'past', f, { teil: 'aux', grund: x.sig.grund }), zH = ziel(V.v, 'past', f, { teil: 'haupt' });
    return legen(R, { k: mitWort ? 'did-frage-wort' : 'did-frage', q: mitWort ? 'Frage nach dem markierten Teil. Zwei Kärtchen bleiben übrig.' : 'Lege die Frage im simple past. Zwei Kärtchen bleiben übrig.', say: mitWort ? 'Frage nach dem markierten Teil. Zwei Kärtchen bleiben übrig.' : 'Lege die Frage in der Vergangenheit. Zwei Kärtchen bleiben übrig.', satz: mitWort ? setz(x.b, V.past[0]).replace(e.ziel, `[${e.ziel}]`) : undefined, ok: [ok], extra, nach: ` ${x.sig.w}?`, tip: mitWort ? TIPP.didW : TIPP.didQ, sol: `${mitWort ? 'Zuerst das Fragewort, dann ' : 'Zuerst '}did, dann die Person, dann die Grundform: ${V.v}.`, wort: x.wort, id: W.id(),
      explain(w) {
        if (w.includes(extra[1]) && extra[1] !== V.v) return F.diagnose(zA, extra[1]).text;
        if (w.includes(extra[0])) return F.diagnose(zH, extra[0]).text;
        if (mitWort && w[0] !== wort[0]) return 'Das Fragewort steht ganz am Anfang.';
        if (w.indexOf('did') !== wort.length) return `Did steht vor der Person${mitWort ? ', gleich nach dem Fragewort' : ', ganz am Anfang'}.`;
        return 'Die Reihenfolge stimmt noch nicht: did, Person, Grundform, Rest.';
      } });
  }

  /* ======================= 7 alle Zeiten ======================= */
  /** Frage und Antwort: Die Frage legt die Zeit fest. */
  function dialog(W, art, o = {}) {
    const x = zieh(W, art, Object.assign({ nurEnde: true, person: (s) => !['They', 'He', 'She', 'I'].includes(s.t) }, o)), f = fragend(x.s), a = x.s.p === 4 ? { t: 'We', pr: 'we', p: 4, poss: 'our' } : pron(x.s);
    const frage = art === 'H' ? `What ${F.doForm('pres', f.p)} ${f.t} do ${x.sig.w}?` : art === 'N' ? `What ${F.be('pres', f.p)} ${f.t} doing ${x.sig.w}?` : `What did ${f.t} do ${x.sig.w}?`;
    const grund = { H: 'Die Frage steht im simple present (do, does), also antwortest du auch so.', N: 'Die Frage steht im present progressive (doing), also antwortest du auch so.', P: 'Die Frage steht im simple past (did), also antwortest du auch so.' }[art];
    return { x, frage, a, r: rest(x.g.r, a), z: ziel(x.g.v, T.ZEITEN[art], a, { grund }) };
  }
  const dreiFormen = (v) => { const V = F.verb(v); return V.past[0] !== V.v; };
  const BRAUCH = 'Gewohnheiten gelten heute noch.';
  /** Eine Person, drei Zeiten: Gewohnheit, gestern anders, gerade jetzt */
  const KEIN_GRUND = ['wear', 'sit', 'lie', 'stand', 'whistle', 'laugh', 'eat', 'drink', 'call', 'share', 'use', 'throw', 'get', 'catch', 'leave', 'skip', 'juggle', 'brush', 'have'];
  function heuteAnders(W) {
    const s = W.eins(D.personen.filter((x) => (x.p === 3 || x.p === 6) && !['They', 'He', 'She'].includes(x.t))), kann = (g) => g.g === '*' || g.g === s.g;
    const g1 = W.eins(D.gruppen.filter((g) => kann(g) && g.h.some((c) => c !== 'A') && g.p.some((c) => 'yvws'.includes(c)) && dreiFormen(g.v) && !['look for', 'finish', 'catch', 'share', 'hurry'].some((x) => (g.v + ' ' + g.r).startsWith(x))));
    const g2 = W.eins(D.gruppen.filter((g) => kann(g) && g.v !== g1.v && g.p.some((c) => g1.p.includes(c)) && dreiFormen(g.v) && !KEIN_GRUND.includes(g.v)));
    const g3 = W.eins(D.gruppen.filter((g) => kann(g) && g.v !== g1.v && g.v !== g2.v && g.n.includes('x')));
    const oft = W.eins(signale(g1, 'H', s, { nurEnde: true })), past = W.eins(signale(g1, 'P', s, { nurEnde: true }).filter((x) => g2.p.some((c) => D.zeit.P[c].includes(x.w)))), jetzt = W.eins(signale(g3, 'N', s, { nurEnde: true, klar: true })), a = pron(s);
    const zs = [ziel(g1.v, 'pres', s, { grund: oft.grund }), ziel(g1.v, 'past', a, { neg: true, grund: past.grund }), ziel(g2.v, 'past', a, { grund: past.grund }), ziel(g3.v, 'prog', a, { grund: jetzt.grund })];
    return text({ k: 'drei-person', q: `Einmal so, einmal anders: simple present, present progressive oder simple past? ${BRAUCH}`, say: `Einmal so, einmal anders. Setze die Verben in die passende Zeit. ${BRAUCH}`, text: `${s.t} [[0]] (${g1.v}) ${rest(g1.r, s)} ${oft.w}.\nBut ${past.w} ${s.pr} [[1]] (not / ${g1.v}) ${rest(g1.r, s)}. ${cap(s.pr)} [[2]] (${g2.v}) ${rest(g2.r, s)} instead.\nAnd ${jetzt.w} ${s.pr} [[3]] (${g3.v}) ${rest(g3.r, s)}.`, gaps: zs.map((z) => ({ z })), tip: TIPP.drei, wort: worte(...[g1, g2, g3].map((g) => wortZeile(g.v, g.de))), id: W.id() });
  }
  function gemischt(lv, R, fix) {
    const W = Wahl(R, fix);
    if (lv === 1) return signalKoerbe(W, R, ['past', 'jetzt', 'oft'], 2);
    if (lv === 2) return leiste(W, R, ['P', 'N', 'H'], 4, false);
    if (lv === 3) {
      const d = dialog(W, W.eins(['H', 'N', 'P']), { filter: (g) => dreiFormen(g.v) }), a = d.a, v = d.x.g.v;
      return wahl(R, { k: 'drei-wahl', q: 'Welche Zeit passt zur Frage? Wähle die Antwort.', say: 'Welche Zeit passt zur Frage? Wähle die Antwort.', satz: `– ${d.frage}\n– ${a.t} ___ ${d.r}.`, options: ['pres', 'prog', 'past'].map((z) => F.formen(ziel(v, z, a))[0]), z: d.z, tip: 'Schau auf die Frage: Welches Hilfsverb steht darin, und welche Zeitangabe?', sol: `${d.z.grund} ${weg(d.z)}`, wort: d.x.wort, id: W.id() });
    }
    if (lv === 4) return leiste(W, R, ['P', 'N', 'H'], 4, true);
    if (lv === 5) {
      const g = W.eins(D.gruppen.filter((y) => y.h.some((c) => c !== 'A') && y.n.includes('x') && y.p.length && dreiFormen(y.v))), s = W.eins(personenFuer(g.g, schlafend(g.v))), zeilen = ['H', 'N', 'P'].map((art) => { const sig = W.eins(signale(g, art, s, { nurEnde: true, klar: true })); return { art, sig, z: ziel(g.v, T.ZEITEN[art], s, { grund: sig.grund }) }; });
      const l = zeilen.map((y) => ({ v: y.art, text: typo(`${s.t} ___ ${rest(g.r, s)} ${y.sig.w}.`) })), a = {};
      zeilen.forEach((y) => { a[y.art] = F.formen(y.z)[0]; });
      const t = { type: 'match', k: 'drei-zuordnen', q: 'Ein Verb, drei Zeiten: Welche Form gehört in welchen Satz? Jede Form passt einmal.', say: 'Ein Verb, drei Zeiten. Welche Form gehört in welchen Satz?', left: R.shuffle(l), right: ['H', 'N', 'P'].map((k) => a[k]), a, reuse: false, tip: TIPP.drei, sol: kurz(zeilen.map((y) => y.sig.grund).join(' ')), id: W.id() };
      t.explain = (gg, res) => { const y = zeilen.find((u) => u.art === res.wrong[0]); return y.sig.grund; };
      return t;
    }
    if (lv === 6) {
      const neg = W.eins(['plus', 'plus', 'nicht']) === 'nicht', art = W.eins(['H', 'N', 'P']);
      if (neg) {
        // Zu jeder Zeitangabe der Frage muss es eine zweite Tätigkeit geben, die dazu passt (Ski fahren im Winter hat keine).
        const feld = art === 'H' ? 'h' : 'p', einmalig = (g) => art === 'H' && EINMAL.includes(g.id);
        const partner = (g) => !einmalig(g) && (art === 'N' || g[feld].every((c) => c === 'A' || D.gruppen.some((y) => y.v !== g.v && !einmalig(y) && (y.g === g.g || y.g === '*') && y[feld].includes(c))));
        const x = zieh(W, art, { nurEnde: true, person: (s) => s.p === 3 || s.p === 6, filter: partner }), y = zieh(W, art, { nurEnde: true, sig: false, person: () => true, filter: (g) => g.v !== x.g.v && (g.g === x.g.g || g.g === '*') && (art === 'N' ? g.n.includes('x') : g[art === 'H' ? 'h' : 'p'].some((c) => c !== 'A' && D.zeit[art][c].includes(x.sig.w))) }), f = fragend(x.s), a = pron(x.s), zz = T.ZEITEN[art];
        const zs = [ziel(x.g.v, zz, a, { neg: true, grund: 'Die Zeit der Frage gilt auch für die Antwort.' }), ziel(y.g.v, zz, a, { grund: 'Die Zeit der Frage gilt auch für die Antwort.' })];
        const aux = cap(F.formen(ziel(x.g.v, zz, f, { teil: 'aux' }))[0]), h = F.formen(ziel(x.g.v, zz, f, { teil: 'haupt' }))[0];
        return text({ k: 'drei-nicht-' + zz, q: 'In welcher Zeit steht die Frage? Antworte in derselben Zeit.', say: 'In welcher Zeit steht die Frage? Antworte in derselben Zeit.', text: `– ${aux} ${f.t} ${h} ${rest(x.g.r, f)} ${x.sig.w}?\n– No. ${a.t} [[0]] ${hinweis(zs[0])} ${rest(x.g.r, a)}. ${a.t} [[1]] (${y.g.v}) ${rest(y.g.r, a)}.`, gaps: zs.map((z) => ({ z })), tip: 'Schau auf das erste Wort der Frage. Es zeigt die Zeit, und du brauchst es auch zum Verneinen.', wort: worte(x.wort, y.wort), id: W.id() });
      }
      const d = dialog(W, art);
      W.eins(['-']); W.eins(['-']);
      return text({ k: 'drei-tippen', q: 'In welcher Zeit steht die Frage? Antworte in derselben Zeit.', say: 'In welcher Zeit steht die Frage? Antworte in derselben Zeit.', text: `– ${d.frage}\n– ${d.a.t} [[0]] (${d.x.g.v}) ${d.r}.`, gaps: [{ z: d.z }], tip: 'Schau auf die Frage: Welches Hilfsverb steht darin, und welche Zeitangabe?', sol: `${d.z.grund} ${weg(d.z)}`, wort: d.x.wort, id: W.id() });
    }
    if (lv === 7) {
      const plan = W.eins([{ id: 'HN', a: 'H', f: 'prog' }, { id: 'NH', a: 'N', f: 'pres' }, { id: 'PH', a: 'P', f: 'pres' }, { id: 'PN', a: 'P', f: 'prog' }]), rest_ = ['H', 'N', 'P'].filter((a) => a !== plan.a);
      const x = zieh(W, plan.a, Object.assign({ filter: (g) => dreiFormen(g.v) }, klar)), y = zieh(W, rest_[0], Object.assign({ filter: (g) => g.v !== x.g.v && dreiFormen(g.v) }, klar)), u = zieh(W, rest_[1], Object.assign({ filter: (g) => g.v !== x.g.v && g.v !== y.g.v && dreiFormen(g.v) }, klar));
      return fehler({ k: 'drei-fehler-' + plan.id, q: `Ein Verb steht in der falschen Zeit. Tippe es an und verbessere es. ${BRAUCH}`, say: `Ein Verb steht in der falschen Zeit. Tippe es an und verbessere es. ${BRAUCH}`, saetze: R.shuffle([satzMit(x, { w: F.formen(ziel(x.g.v, plan.f, x.s))[0], falsch: true }), satzMit(y, { w: F.formen(y.z)[0] }), satzMit(u, { w: F.formen(u.z)[0] })]), tip: TIPP.drei, wort: worte(x.wort, y.wort, u.wort), id: W.id() });
    }
    if (W.eins(['text', 'person']) === 'person') return heuteAnders(W);
    return geschichte(W, R, D.gemischt, 4, { k: 'drei-text', q: `Setze die Verben in die passende Zeit: simple present, present progressive oder simple past. ${BRAUCH}`, say: `Setze die Verben in die passende Zeit. ${BRAUCH}`, tip: TIPP.drei });
  }

  /* ======================= Tafeln auf den Erklärkarten (Englisch steht im Bild, vorgelesen wird nur der deutsche Text) ======================= */
  const XML = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  function tafel(kopf, zeilen) {
    const h = 46 + zeilen.length * 34;
    return `<svg class="e5-time-tafel" viewBox="0 0 340 ${h}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${XML([kopf].concat(zeilen.map((z) => z.join(' '))).join('. ')).replace(/"/g, '&quot;')}"><rect x="1" y="1" width="338" height="${h - 2}" rx="14" fill="#fff" stroke="#8aa4c8" stroke-width="2"/><rect x="1" y="1" width="338" height="36" rx="14" fill="#dce9fa"/><text x="170" y="25" text-anchor="middle" font-size="17" font-weight="800" fill="#23395d">${XML(kopf)}</text>`
      + zeilen.map(([a, b], i) => `<text x="14" y="${62 + i * 34}" font-size="16" font-weight="700" fill="#2b2d42">${XML(a)}</text>` + (b ? `<text x="326" y="${62 + i * 34}" text-anchor="end" font-size="16" font-weight="700" fill="#1c6b46">${XML(b)}</text>` : '')).join('') + '</svg>';
  }
  T.tafel = tafel;
  const karte = (title, text_, kopf, zeilen) => ({ title, text: text_, pic: tafel(kopf, zeilen) });

  const album = 'Richtig gelöste Verben wandern in dein Verben-Album.';
  T.skills = [
    { id: 'e5-time-present', title: 'Immer wieder: simple present', icon: '🔁', minVariety: 30, gen: present,
      card: karte('Immer wieder', ['Diese Zeit nimmst du für Gewohnheiten und für Dinge, die immer so sind.', 'In der dritten Person Einzahl bekommt das Verb ein S. Für Fragen und Verneinungen brauchst du ein Hilfsverb, danach steht die Grundform.'], 'simple present', [['I play, we play, they play', ''], ['he plays, she plays', '+ s'], ['she watches, he goes', '+ es'], ['he carries (carry)', 'y → ies'], ['she doesn’t play', ''], ['Does he play?', '']]),
      levels: ['Form wählen: mit oder ohne -s', 'Schreibung wählen: watches, carries, plays', 'Form aus Stamm und Endung bauen', 'Mit don’t und doesn’t verneinen', 'Fragen mit do und does legen', 'Form selbst schreiben, auch verneint', 'Das falsche Verb finden und verbessern', 'Gespräch ergänzen: Frage, Kurzantwort, Satz'] },
    { id: 'e5-time-now', title: 'Gerade jetzt: present progressive', icon: '🎬', minVariety: 30, gen: progressive,
      card: karte('Gerade jetzt', ['Diese Zeit nimmst du für das, was in diesem Augenblick passiert.', 'Sie hat immer zwei Teile: eine Form von „sein“ und das Verb mit seiner Endung. Bei der Endung gibt es drei Schreibregeln.'], 'present progressive', [['I am reading', 'am + -ing'], ['she is reading', 'is + -ing'], ['they are reading', 'are + -ing'], ['make → making', 'ohne -e'], ['run → running', 'doppelt'], ['lie → lying', 'ie → y']]),
      levels: ['am, is oder are wählen', 'Schreibung der -ing-Form wählen', 'Form aus Teilen bauen', 'Verneinen: isn’t, aren’t', 'Fragen legen, auch mit why', 'Form selbst schreiben, auch verneint', 'Das falsche Verb finden und verbessern', 'Gespräch ergänzen: Frage, Antwort, Kurzantwort'] },
    { id: 'e5-time-compare', title: 'Simple oder progressive?', icon: '⚖️', minVariety: 30, gen: vergleich,
      card: karte('Immer wieder oder gerade jetzt?', ['Suche zuerst das Signalwort. Es sagt entweder, wie oft etwas passiert, oder dass es gerade jetzt passiert.', 'Achtung: Verben für Zustände wie „wissen“, „mögen“ oder „wollen“ haben keine Verlaufsform.'], 'simple oder progressive?', [['every day, on Mondays', 'she plays'], ['often, usually, never', 'she plays'], ['now, at the moment', 'she is playing'], ['Look! Listen!', 'she is playing'], ['know, like, want, need', 'nie mit -ing']]),
      levels: ['Signalwörter sortieren', 'Zum Signalwort die Form wählen', 'Sätze auf die Zeitleiste legen', 'Zum Verb die Zeitangabe wählen', 'Zustand oder Tätigkeit: know, want, need', 'Zwei Zeiten in einem Satz schreiben', 'Unter drei Sätzen den Zeitfehler finden', 'Telefongespräch und Gegensätze ergänzen'] },
    { id: 'e5-time-past', title: 'Vorbei: was, were und -ed', icon: '⏪', minVariety: 30, gen: vergangen,
      card: karte('Es ist vorbei', ['Diese Zeit nimmst du für alles, was vorbei ist. Die Form ist für alle Personen gleich.', 'Nur das Verb „sein“ hat zwei Formen. Regelmäßige Verben bekommen eine Endung, manche ändern dabei ihre Schreibung.'], 'simple past', [['I, he, she, it', 'was'], ['we, you, they', 'were'], ['play → played', '+ ed'], ['bake → baked', '+ d'], ['stop → stopped', 'doppelt'], ['carry → carried', 'y → ied']]),
      levels: ['was oder were wählen', 'Schreibung der -ed-Form wählen', 'Form aus Stamm und Endung bauen', 'Zeitangaben mit ago ordnen und zuordnen', 'Fragen und Verneinungen mit was, were legen', 'Form selbst schreiben', 'Das falsche Verb finden und verbessern', 'Kleinen Bericht ergänzen'] },
    { id: 'e5-time-irregular', title: 'Album: unregelmäßige Verben', icon: '🎒', minVariety: 30, gen: unregel,
      card: karte('Unregelmäßige Verben sammeln', ['Viele wichtige Verben haben eine eigene Form für die Vergangenheit. Du lernst sie am besten auswendig.', album + ' Zweiundsiebzig Verben gibt es zu sammeln.'], 'go – went – gone', [['go → went', 'gehen'], ['buy → bought', 'kaufen'], ['see → saw', 'sehen'], ['put → put', 'legen, stellen'], ['learn → learned / learnt', 'beides richtig']]),
      levels: ['Paare finden: go und went', 'Richtige Form im Satz wählen', 'Nach Mustern und Regeln sortieren', 'Form aus Buchstaben legen', 'Drei Formen schreiben', 'Form im Satz schreiben', 'Tabelle in beide Richtungen ergänzen', 'Geschichte ergänzen'] },
    { id: 'e5-time-did', title: 'Fragen und Nein mit did', icon: '❓', minVariety: 30, gen: mitDid,
      card: karte('Fragen und Verneinen, wenn es vorbei ist', ['Für Fragen und Verneinungen in der Vergangenheit brauchst du ein Hilfsverb. Es trägt schon die Vergangenheit.', 'Darum steht das Verb danach in der Grundform. Nur das Verb „sein“ kommt ohne Hilfsverb aus.'], 'did und didn’t', [['She went home.', ''], ['Did she go home?', 'did + go'], ['She didn’t go home.', 'didn’t + go'], ['Where did she go?', ''], ['Was she at home?', 'ohne did']]),
      levels: ['Das passende Hilfsverb wählen', 'Nach did die richtige Verbform wählen', 'Sätze mit didn’t verneinen', 'Fragen mit did legen', 'Mit Fragewort nach einem Satzteil fragen', 'Frage und Kurzantwort schreiben', 'Das falsche Verb finden und verbessern', 'Ganze Sätze umformen'] },
    { id: 'e5-time-mix', title: 'Zeitreise: alle drei Zeiten', icon: '🚀', minVariety: 30, gen: gemischt,
      card: karte('Reise durch die Zeiten', ['Stell dir eine Zeitleiste vor: Manches ist vorbei, manches passiert gerade jetzt, manches immer wieder.', 'Suche in jedem Satz das Signal. Bei einer Antwort zeigt dir die Frage, welche Zeit passt.'], 'Drei Zeiten', [['yesterday, last, ago', 'she played'], ['now, at the moment', 'she is playing'], ['every day, often', 'she plays'], ['What did she do?', 'She played.'], ['What is she doing?', 'She is playing.'], ['What does she do?', 'She plays.']]),
      levels: ['Signalwörter in drei Körbe sortieren', 'Sätze auf die Zeitleiste legen', 'Zur Frage die Antwortzeit wählen', 'Zeitleiste ohne Signalwort: nur das Verb zählt', 'Ein Verb, drei Zeiten zuordnen', 'Antwort in der Zeit der Frage schreiben', 'Unter drei Sätzen den Zeitfehler finden', 'Brief oder Tagebuch ergänzen'] },
  ];
})();
