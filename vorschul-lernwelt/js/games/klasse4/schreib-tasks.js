/* ==========================================================================
   Aufgaben der „Schreib-Schmiede“ (Deutsch Klasse 4): sechs Fertigkeiten, acht Stufen, reine Logik ohne Oberfläche.

   Aufgabe: { skill, lv, k, p, art: 'luecke' | 'satz', auftrag, vorlage: [{ t, a }], feld: { start, zeilen, zeichen }, wahl?, tip, rule, voll, q, key, laenge, m }
     vorlage.a: 'fest' (bleibt, nur zum Lesen) | 'arbeit' (damit arbeitet das Kind) | 'luecke' (mit ___) | 'stich' (Stichpunkt) | 'blase' (Sprechblase, dazu wer)
   Alles entsteht aus (skill, k, p); p enthält nur Zahlen und kurze Texte. S.build baut eine gemerkte Fehlaufgabe morgen genauso wieder auf.
   Die Fassungen (richtig, Auftrag, Fehler) entstehen erst beim Prüfen: S.spec(t), S.check(t, eingabe).
   Jede Stufe hat eine feste Liste von Aufgaben: S.liste(skill, lv). Der Lint geht alle durch, nicht nur Stichproben.
   ========================================================================== */
(function () {
  'use strict';
  const LT = window.LT;
  const U = LT.util;
  const K = LT.k4;
  const S = K.schreib;
  const D = S.D;
  const { cap, uniq } = S;

  S.SKILLS = [
    { id: 'swverb', title: 'Sätze verbinden', icon: '🔗' },
    { id: 'swanfang', title: 'Satzanfänge', icon: '🚩' },
    { id: 'swwort', title: 'Treffende Verben', icon: '🏹' },
    { id: 'swrede', title: 'Wörtliche Rede', icon: '🗨️' },
    { id: 'swkurz', title: 'Sätze verändern', icon: '🧵' },
    { id: 'swstich', title: 'Stichpunkte zu Sätzen', icon: '🗒️' },
  ];
  S.ids = S.SKILLS.map((s) => s.id);
  S.byId = (id) => S.SKILLS.find((s) => s.id === id);
  if (K.START_CAP) S.ids.forEach((id) => { K.START_CAP[id] = 4; }); // gutes Rechnen soll das Tippen ganzer Sätze nicht gleich auf Stufe 6 heben

  /** höchstens so viele Zeichen tippt das Kind je Stufe */
  S.GRENZE = [0, 15, 45, 65, 75, 95, 100, 140, 150];
  const grenze = (skill, lv) => (skill === 'swstich' && lv === 1 ? 24 : S.GRENZE[lv]); // dort steht der Satzanfang schon da, der Rest ist ein kurzer Satz
  S.grenze = grenze;

  /* ---------------- Verzeichnis der Aufgabenarten ---------------- */
  const ARTEN = {}; // skill → k → { liste(lv) → [p], bau(p) → Aufgabe, spec(p, t) → { teile, … } }
  const art = (skill, k, def) => { (ARTEN[skill] = ARTEN[skill] || {})[k] = def; };
  S.ARTEN = ARTEN;
  const reihe = (n, f) => Array.from({ length: n }, (_, i) => f(i));
  /** Alle Einträge einer Liste für eine Stufe, dazu weitere Felder */
  const alle = (liste, lv, extra, nur) => reihe(liste.length, (i) => i).filter((i) => !nur || nur(liste[i], i)).map((i) => Object.assign({ lv, i }, extra));
  const mische = (l, s) => { // feste Reihenfolge je Aufgabe (keine Zufallszahl: Wiederaufbau muss gleich sein)
    const a = l.slice();
    let x = (s * 7919 + 17) % 2147483647;
    for (let i = a.length - 1; i > 0; i--) { x = (x * 48271 + 11) % 2147483647; const j = x % (i + 1); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  };
  S.mische = mische;

  /* ---------------- Bausteine für Aufgaben ---------------- */
  const fest = (t) => ({ t, a: 'fest' });
  const arbeit = (t) => ({ t, a: 'arbeit' });
  const luecke = (t) => ({ t, a: 'luecke' });
  /** einfache Fassung eines Satzes als Text */
  const schlicht = (z, o) => S.text(S.stelle(z, (o && o.art) || 'S', Object.assign({ einfach: true }, o))[0]);
  const ZEITEN = ['pr', 'pt', 'pf'];
  const nurGegenwart = (...l) => l.some((c) => c.teile.some((t) => t.alt.some((a) => /^(morgen|bald|gleich|später)$/.test(a))));
  /** sein, haben und die Modalverben stehen auch neben dem Perfekt im Präteritum („ist geblieben, weil sie krank war“) */
  const zeitVon = (c, z) => (z === 'pf' && S.ohnePerfekt(c.inf) ? 'pt' : z);
  const verbVon = (c, z) => { const f = S.perfekt(c, S.formen(c.inf, c.sub.p, z || 'pr'))[0]; return f.v + (f.e ? ' … ' + f.e : ''); };
  const paar = (r) => {
    const a = S.satz(r[0]), b = S.satz(r[1], a);
    // Steht dieselbe Sache in beiden Sätzen, darf in jedem auch das Fürwort stehen: „Obwohl sie den Trick dreimal sieht, versteht sie ihn nicht.“
    [[a, b], [b, a]].forEach(([x, y]) => x.teile.forEach((u) => { if (/^(ihn|sie|es|ihm|ihr|ihnen)$/.test(u.alt[0])) y.teile.forEach((v) => { if (v.typ === u.typ && v.alt.length === 1 && u.alt.includes(v.alt[0])) v.alt.push(u.alt[0]); }); }));
    return [a, b];
  };
  const doppelt = (c) => `Beim zweiten Mal klingt „${c.sub.pr}“ besser.`;
  /** Subjekte im ersten und zweiten Teilsatz: [erstes, zweites, Anmerkung] */
  function wer(x, y) {
    const eins = y.sub.gleich || x.sub.gleich;
    if (eins) {
      const c = x.sub.gleich ? y : x;
      return c.sub.kurz || !c.sub.pr ? [[c.sub.n, c.sub.n, '']] : [[c.sub.n, c.sub.pr, ''], [c.sub.n, c.sub.n, doppelt(c)], [c.sub.pr, c.sub.n, `Nenn zuerst, wer gemeint ist, dann „${c.sub.pr}“.`], [c.sub.pr, c.sub.pr, '']];
    }
    const l = (c) => (c.sub.link ? [c.sub.n, c.sub.pr] : [c.sub.n]);
    const out = [];
    l(x).forEach((s) => l(y).reverse().forEach((r) => out.push([s, r, ''])));
    return out;
  }
  /** Name des Hauptsatzes, wenn der andere Satz schon davor steht */
  const zweit = (a, b) => (b.sub.gleich || a.sub.link ? a.sub.pr : a.sub.n);
  const komma = (l) => S.mit(l, ',');

  /**
   * Haupt- und Nebensatz verbinden. m Sammler, a Hauptsatz, b Nebensatz, konj Bindewort.
   * o.als: 'ok' (richtig, dazu die Fehlerfassungen) | 'auftrag' | 'sinn'; o.nur: 'HN' (Hauptsatz vorn) | 'NH' (Nebensatz vorn); o.text Meldung
   */
  function neben(m, a, b, konj, o) {
    o = o || {};
    const als = o.als || 'ok';
    const nimm = (l, note) => (als === 'ok' ? m.ok(l, note) : als === 'auftrag' ? m.auftrag(l, o.text) : m.fehler(l, 'sinn', o.text));
    const zeiten = o.zeiten || (nurGegenwart(a, b) ? ['pr'] : ZEITEN);
    const lauf = (z, art2) => {
      const za = zeitVon(a, z), zb = zeitVon(b, z);
      const voll = als === 'ok' && z === zeiten[0];
      if (art2 === 'HN') {
        wer(a, b).forEach(([sa, sb, note]) => {
          const H = S.stelle(a, voll ? 'H' : 'S', { zeit: za, sub: [sa] }), N = S.stelle(b, 'N', { zeit: zb, sub: [sb], fuer: true });
          const fehl = als === 'ok' ? S.stelle(b, 'H', { zeit: zb, sub: [sb], fuer: true }) : [];
          H.forEach((h) => {
            N.forEach((n) => { nimm(komma(h).concat(konj, n), note); if (als !== 'auftrag') m.fehler(h.concat(konj, n), als === 'sinn' ? 'sinn' : 'komma', als === 'sinn' ? o.text : konj); });
            fehl.forEach((f) => { m.fehler(komma(h).concat(konj, f), 'verbende', konj); m.fehler(h.concat(konj, f), 'verbende', konj); });
          });
        });
      } else {
        wer(b, a).forEach(([sb, sa, note]) => {
          const V = S.stelle(a, 'V', { zeit: za, sub: [sa], fuer: true }), N = S.stelle(b, 'N', { zeit: zb, sub: [sb] });
          const fv = als === 'ok' ? S.stelle(a, 'S', { zeit: za, sub: [sa], fuer: true }) : [], fn = als === 'ok' ? S.stelle(b, 'S', { zeit: zb, sub: [sb] }) : [];
          V.forEach((v) => {
            N.forEach((n) => { nimm([konj].concat(komma(n), v), note); if (als !== 'auftrag') m.fehler([konj].concat(n, v), als === 'sinn' ? 'sinn' : 'komma', als === 'sinn' ? o.text : ''); });
            fn.forEach((n) => { m.fehler([konj].concat(komma(n), v), 'verbende', cap(konj)); m.fehler([konj].concat(n, v), 'verbende', cap(konj)); });
          });
          fv.forEach((v) => { N.forEach((n) => { m.fehler([konj].concat(komma(n), v), 'verbkomma'); m.fehler([konj].concat(n, v), 'verbkomma'); }); });
        });
      }
    };
    zeiten.forEach((z) => (o.nur ? [o.nur] : ['HN', 'NH']).forEach((x) => lauf(z, x)));
  }
  /** zwei Hauptsätze: denn, aber, und, doch. o.komma: 'muss' | 'kann'; o.als wie oben; o.ohne: der zweite Satz darf das Subjekt weglassen */
  function haupt(m, a, b, konj, o) {
    o = o || {};
    const als = o.als || 'ok';
    const nimm = (l, note) => (als === 'ok' ? m.ok(l, note) : als === 'auftrag' ? m.auftrag(l, o.text) : m.fehler(l, 'sinn', o.text));
    (nurGegenwart(a, b) ? ['pr'] : ZEITEN).forEach((z) => {
      const za = zeitVon(a, z), zb = zeitVon(b, z);
      wer(a, b).forEach(([sa, sb, note]) => {
        const H = S.stelle(a, als === 'ok' && z === 'pr' ? 'H' : 'S', { zeit: za, sub: [sa] });
        const w = { zeit: zb, sub: [sb], fuer: true };
        const E = o.ohne && b.sub.gleich && konj !== 'jedoch' ? S.stelle(b, 'E', w) : [];
        const B = S.stelle(b, 'H', w);
        H.forEach((h) => {
          E.forEach((e) => { nimm((o.komma === 'kann' ? h : komma(h)).concat(konj, e), ''); if (o.komma !== 'kann' && als === 'ok') m.fehler(h.concat(konj, e), 'komma', konj); else if (als === 'ok') m.fehler(komma(h).concat(konj, e), 'kommazuviel', konj); });
          // „doch“ und „jedoch“ dürfen auch selbst vor dem Verb stehen: „…, doch friert er“
          (/^(doch|jedoch)$/.test(konj) && als !== 'sinn' ? S.stelle(b, 'V', w) : []).forEach((x) => { nimm(komma(h).concat(konj, x), note); if (als === 'ok') m.fehler(h.concat(konj, x), 'komma', konj); });
          B.forEach((x) => { nimm(komma(h).concat(konj, x), note); if (o.komma === 'kann') nimm(h.concat(konj, x), note); else if (als === 'ok') m.fehler(h.concat(konj, x), 'komma', konj); });
          if (als !== 'ok') return;
          S.stelle(b, 'N', w).filter((x) => !B.some((y) => y.join() === x.join())).concat(/^(doch|jedoch)$/.test(konj) ? [] : S.stelle(b, 'V', w)).forEach((x) => {
            if (E.some((e) => e.join() === x.join())) return;
            m.fehler(komma(h).concat(konj, x), 'verbnormal', konj); m.fehler(h.concat(konj, x), 'verbnormal', konj);
          });
        });
      });
    });
  }
  const mitWort = (c, w) => Object.assign({}, c, { teile: c.teile.concat({ typ: 'q', alt: [w] }) });
  /** b, deshalb/trotzdem a. Das Wort steht vorn (dann folgt das Verb) oder im Satz; auch „und deshalb“. */
  function folge(m, b, a, wort, o) {
    o = o || {};
    const als = o.als || 'ok';
    const nimm = (l, note) => (als === 'ok' ? m.ok(l, note) : als === 'auftrag' ? m.auftrag(l, o.text) : m.fehler(l, 'sinn', o.text));
    (nurGegenwart(a, b) ? ['pr'] : ZEITEN).forEach((z) => {
      const za = zeitVon(a, z), zb = zeitVon(b, z);
      wer(b, a).forEach(([sb, sa, note]) => {
        S.stelle(b, 'S', { zeit: zb, sub: [sb] }).forEach((h) => {
          const w = { zeit: za, sub: [sa], fuer: true };
          S.stelle(a, 'V', w).forEach((v) => {
            nimm(komma(h).concat(wort, v), note);
            nimm(h.concat('und', wort, v), note);
            if (o.aber) nimm(komma(h).concat('aber', wort, v), note);
            if (als === 'ok') { m.fehler(h.concat(wort, v), 'komma', wort); m.auftrag(S.text(h) + ' ' + S.text([wort].concat(v)), 'Beides ist richtig. Mach jetzt einen einzigen Satz daraus.'); }
          });
          S.stelle(mitWort(a, wort), 'S', w).forEach((v) => { nimm(komma(h).concat(v), note); nimm(h.concat('und', v), note); });
          if (sa === sb || sa === b.sub.pr) S.stelle(mitWort(a, wort), 'E', w).forEach((v) => nimm(h.concat('und', v), '')); // … und bleibt deshalb im Bett
          if (als === 'ok') S.stelle(a, 'S', w).forEach((v) => { m.fehler(komma(h).concat(wort, v), 'verbzwei'); m.fehler(h.concat(wort, v), 'verbzwei'); });
        });
      });
    });
  }
  /** Die beiden Sätze der Vorlage unverändert (oder nur mit Komma) abgeschrieben */
  const abgeschrieben = (m, saetze, text) => { m.auftrag(saetze.join(' '), text); m.auftrag(saetze.map((s) => s.replace(/\.$/, '')).join(', ') + '.', text); };

  /* =====================================================================
     swverb – Sätze verbinden
     ===================================================================== */
  const GRUNDWORT = ['weil', 'da', 'denn', 'deshalb', 'deswegen', 'darum', 'daher'];
  const fertig = (m) => ({ teile: [m.fertig()] });
  const auftragWort = (w) => `Guter Satz. Der Auftrag war aber: Verbinde mit „${w}“.`;
  const zweiSaetze = (a, b) => [schlicht(a), schlicht(b, { sub: [b.sub.gleich || b.sub.link ? b.sub.pr : b.sub.n], fuer: true })];
  const ende2 = (l) => '… ' + l.slice(-2).join(' ');

  /* Stufe 1: Bindewort aus dreien */
  const LUECKE = { weil: [D.GRUND, ['obwohl', 'damit'], () => 'Der zweite Teil sagt, warum das so ist. Welches Wort leitet einen Grund ein?', '„Weil“ leitet einen Grund ein. Frag mit „Warum?“, dann passt die Antwort.'],
    obwohl: [D.GEGEN, ['weil', 'damit'], (r) => r[2] + ' Welches Wort zeigt das Unerwartete?', '„Obwohl“ zeigt einen Gegensatz: Etwas geschieht anders, als man es erwartet.'],
    damit: [D.DAMIT, ['bevor', 'als'], () => 'Der zweite Teil sagt, was erreicht werden soll. Welches Wort leitet ein Ziel ein?', '„Damit“ leitet ein Ziel ein. Frag mit „Wozu?“, dann passt die Antwort.'] };
  const FALSCHWORT = { obwohl: '„Obwohl“ zeigt etwas Unerwartetes. Hier überrascht nichts.', damit: '„Damit“ sagt, was jemand erreichen will. Das ist hier nicht gemeint.', weil: '„Weil“ nennt einen Grund. Der zweite Teil ist hier aber kein Grund.',
    bevor: '„Bevor“ sagt, was zuerst geschieht. Hier geht es nicht um die Reihenfolge.', als: '„Als“ sagt, wann etwas geschah. Danach ist hier nicht gefragt.' };
  art('swverb', 'luecke', {
    liste: () => [].concat(alle(D.GRUND, 1, { c: 'weil' }), alle(D.GEGEN, 1, { c: 'obwohl' }, (r) => r[3]), alle(D.DAMIT, 1, { c: 'damit' }, (r) => r[2])),
    bau(p) {
      const L = LUECKE[p.c], r = L[0][p.i], [a, b] = paar(r);
      const vorn = S.text(komma(S.stelle(a, 'S', { einfach: true })[0]), ''), hinten = S.stelle(b, 'N', { einfach: true, fuer: true, sub: [b.sub.gleich || b.sub.link ? b.sub.pr : b.sub.n] })[0].join(' ') + '.';
      return { art: 'luecke', auftrag: 'Welches Bindewort passt am besten? Schreib es in die Lücke.', vorlage: [luecke(`${vorn} ___ ${hinten}`)], wahl: mische([p.c].concat(L[1]), p.i + p.c.length),
        tip: p.c === 'weil' && p.i === 2 ? 'Der zweite Teil sagt, warum sie das tut. Welches Wort leitet einen Grund ein?' : L[2](r), rule: L[3], voll: p.c, satz: `${vorn} ${p.c} ${hinten}`, regeln: 1, wege: 0 };
    },
    spec(p, t) {
      const m = S.Sammler();
      m.ok(p.c);
      m.ok(t.satz);
      t.wahl.forEach((w) => { if (w !== p.c) { m.fehler(w, 'wahl', FALSCHWORT[w]); m.fehler(t.satz.replace(` ${p.c} `, ` ${w} `), 'wahl', FALSCHWORT[w]); } });
      GRUNDWORT.concat('wenn', 'aber', 'und', 'dass', 'als', 'bevor', 'während', 'ob', 'obwohl', 'damit', 'weil', 'trotzdem', 'doch', 'oder').filter((w) => !t.wahl.includes(w)).forEach((w) => m.auftrag(w, 'Nimm eines der drei Wörter, die darüber stehen.'));
      return Object.assign(fertig(m), { min: 1 });
    },
  });

  /* Stufe 2: Hauptsatz an Hauptsatz, der Anfang steht schon im Feld */
  const ZWEI = {
    denn: { l: D.GRUND, komma: 'muss', tip: 'Nach „denn“ bleibt der Satz, wie er war. Und vor „denn“ steht ein Zeichen.', rule: '„Denn“ verbindet zwei ganze Sätze. Davor steht ein Komma, danach bleibt die Reihenfolge gleich.' },
    aber: { l: D.ABER, komma: 'muss', tip: 'Vor „aber“ steht ein Zeichen. Danach folgt der zweite Satz fast unverändert.', rule: 'Vor „aber“ steht immer ein Komma. Das Verb behält seinen Platz.' },
    und: { l: D.UND, komma: 'kann', tip: 'Hänge den zweiten Satz einfach an. Kommt dieselbe Person noch einmal vor, darfst du sie weglassen.', rule: '„Und“ verbindet ohne Komma. Ist es dieselbe Person, reicht sie einmal.' },
  };
  art('swverb', 'zwei', {
    liste: () => [].concat(alle(D.GRUND, 2, { c: 'denn' }, (r, i) => i % 2 === 0 || i < 8), alle(D.ABER, 2, { c: 'aber' }), alle(D.UND, 2, { c: 'und' })),
    bau(p) {
      const Z = ZWEI[p.c], [a, b] = paar(Z.l[p.i]), v = zweiSaetze(a, b);
      const start = v[0].replace(/\.$/, '');
      const h = S.stelle(b, p.c === 'und' && b.sub.gleich ? 'E' : 'S', { einfach: true, fuer: true, sub: [b.sub.gleich || b.sub.link ? b.sub.pr : b.sub.n] })[0];
      return { art: 'satz', auftrag: `Verbinde die beiden Sätze mit „${p.c}“.`, vorlage: v.map(arbeit), start, tip: Z.tip, rule: Z.rule, voll: `${start}${p.c === 'und' ? '' : ','} ${p.c} ${h.join(' ')}.`, regeln: p.c === 'und' ? 1 : 2, wege: 0 };
    },
    spec(p, t) {
      const Z = ZWEI[p.c], [a, b] = paar(Z.l[p.i]), m = S.Sammler();
      m.ok(t.voll);
      haupt(m, a, b, p.c, { komma: Z.komma, ohne: p.c !== 'denn' });
      if (p.c === 'aber') { // Paul sucht den Ball, findet ihn aber nicht.
        (Z.l[p.i][2] || []).forEach((x) => m.ok(x));
        const w = mitWort(b, 'aber');
        wer(a, b).forEach(([sa, sb]) => S.stelle(a, 'S', { sub: [sa] }).forEach((h) => S.stelle(w, 'S', { sub: [sb], fuer: true }).concat(b.sub.gleich ? S.stelle(w, 'E', { fuer: true }) : []).forEach((x) => { m.ok(komma(h).concat(x)); m.fehler(h.concat(x), 'komma', ''); })));
        ['doch', 'jedoch'].forEach((x) => haupt(m, a, b, x, { als: 'auftrag', komma: 'muss', text: auftragWort('aber') }));
      }
      if (p.c === 'denn') { ['weil', 'da'].forEach((x) => neben(m, a, b, x, { als: 'auftrag', text: auftragWort('denn') })); }
      if (p.c === 'und') haupt(m, a, b, 'und dann', { als: 'auftrag', komma: 'kann', ohne: true, text: 'Guter Satz. „und“ allein reicht aber.' });
      abgeschrieben(m, t.vorlage.map((x) => x.t), auftragWort(p.c));
      return fertig(m);
    },
  });

  /* Stufe 3 und 4: Nebensatz mit vorgegebenem Bindewort, frei oder vorn */
  const NEBEN = { weil: D.GRUND, obwohl: D.GEGEN, wenn: D.WENN, damit: D.DAMIT };
  /** Vorlage für „damit“: Der zweite Satz sagt mit „soll“ oder „will“, was werden soll */
  const sollSatz = (b) => S.text(S.stelle(Object.assign({}, b, { inf: b.sub.gleich ? 'wollen' : 'sollen', teile: b.teile.concat({ typ: 'x', alt: [(b.teile.some((x) => x.typ === 'x') ? b.teile.find((x) => x.typ === 'x').alt[0] + ' ' : '') + b.inf] }).filter((x) => x.typ !== 'x' || x.alt[0].endsWith(b.inf)) }), 'S', { einfach: true, fuer: true, sub: [b.sub.pr && (b.sub.gleich || b.sub.link) ? b.sub.pr : b.sub.n] })[0]);
  const vorlage2 = (c, a, b) => (c === 'damit' ? [schlicht(a), sollSatz(b)] : zweiSaetze(a, b));
  /** gute Sätze mit einem anderen Bindewort als verlangt */
  function anderesWort(m, a, b, c) {
    const text = auftragWort(c), o = { als: 'auftrag', text };
    if (c === 'weil') { neben(m, a, b, 'da', o); haupt(m, a, b, 'denn', Object.assign({ komma: 'muss' }, o)); ['deshalb', 'deswegen', 'darum', 'daher'].forEach((w) => folge(m, b, a, w, o)); }
    if (c === 'obwohl') { folge(m, b, a, 'trotzdem', o); haupt(m, b, a, 'aber', Object.assign({ komma: 'muss' }, o)); haupt(m, a, b, 'aber', Object.assign({ komma: 'muss' }, o)); neben(m, a, b, 'auch wenn', o); }
    if (c === 'wenn') ['falls', 'sobald', 'weil', 'da'].forEach((w) => neben(m, a, b, w, o));
  }
  function nebenAufgabe(p, extra) {
    const [a, b] = paar(NEBEN[p.c][p.i]);
    const vorn = !!p.v;
    const N = S.stelle(b, 'N', { einfach: true, fuer: !vorn, sub: [vorn || !(b.sub.gleich || b.sub.link) ? b.sub.n : b.sub.pr] })[0];
    const sa = vorn ? zweit(a, b) : a.sub.n;
    const voll = vorn ? S.text([p.c].concat(komma(N), S.stelle(a, 'V', { einfach: true, fuer: true, sub: [sa] })[0])) : S.text(komma(S.stelle(a, 'S', { einfach: true })[0]).concat(p.c, N));
    const v = vorlage2(p.c, a, b);
    return Object.assign({ art: 'satz', auftrag: vorn ? `Verbinde die Sätze. Beginne mit „${cap(p.c)}“.` : `Verbinde die beiden Sätze mit „${p.c}“.`, vorlage: v.map(arbeit), voll,
      tip: vorn ? `Zuerst der ganze Teil mit „${cap(p.c)}“, dann das Komma. Welche Wortart kommt gleich danach?` : p.c === 'damit' ? `„Damit“ sagt schon, was werden soll. „${b.sub.gleich ? 'will' : /sollen/.test(v[1]) ? 'sollen' : 'soll'}“ brauchst du nicht mehr. Und das Verb rückt nach hinten.`
        : `Schau auf „${S.form(b.inf, b.sub.p)[0]}“. Wohin rückt das Verb nach „${p.c}“?`,
      rule: `Nach „${p.c}“ steht das gebeugte Verb am Ende des Teilsatzes: „${ende2(N)}“. ` + (vorn ? 'Nach dem Komma folgt gleich das nächste Verb.' : 'Vor dem Bindewort steht ein Komma.'), regeln: vorn ? 3 : 2, wege: p.c === 'damit' ? 1 : 0 }, extra);
  }
  function nebenSpec(p, t) {
    const [a, b] = paar(NEBEN[p.c][p.i]), m = S.Sammler();
    m.ok(t.voll);
    if (p.v) { neben(m, a, b, p.c, { nur: 'NH' }); neben(m, a, b, p.c, { nur: 'HN', als: 'auftrag', text: `Guter Satz. Beginne ihn jetzt mit „${cap(p.c)}“.` }); } else neben(m, a, b, p.c);
    if (p.c === 'wenn') { neben(m, a, b, 'immer wenn', p.v ? { nur: 'NH' } : {}); neben(m, mitWort(a, 'immer'), b, 'wenn', { nur: p.v ? 'NH' : 'HN' }); }
    if (p.c === 'damit') {
      const will = Object.assign({}, b, { inf: b.sub.gleich ? 'wollen' : 'sollen', teile: b.teile.map((x) => (x.typ === 'x' ? { typ: 'x', alt: [x.alt[0] + ' ' + b.inf] } : x)).concat(b.teile.some((x) => x.typ === 'x') ? [] : { typ: 'x', alt: [b.inf] }) });
      neben(m, a, Object.assign({}, will, { inf: 'können' }), 'damit', { nur: p.v ? 'NH' : undefined }); // „…, damit sie das Lied spielen kann“
      const text = `„Damit“ sagt schon, was werden soll. Lass „${b.sub.gleich ? 'will' : 'soll'}“ weg.`;
      neben(m, a, will, 'damit', { als: 'auftrag', text });
      if (b.sub.gleich) neben(m, a, will, 'weil', { als: 'auftrag', text: auftragWort('damit') });
    }
    anderesWort(m, a, b, p.c);
    abgeschrieben(m, t.vorlage.map((x) => x.t), auftragWort(p.c));
    return fertig(m);
  }
  art('swverb', 'neben', {
    liste: (lv) => (lv === 3 ? [].concat(alle(D.GRUND, 3, { c: 'weil', v: 0 }), alle(D.GRUND, 3, { c: 'weil', v: 1 }, (r, i) => (i % 2 || i > 15) && r[2] !== 0))
      : [].concat(alle(D.GEGEN, 4, { c: 'obwohl', v: 0 }, (r, i) => i % 2 === 1 || i < 2), alle(D.GEGEN, 4, { c: 'obwohl', v: 1 }, (r, i) => i % 2 === 0 && i > 1), alle(D.WENN, 4, { c: 'wenn', v: 0 }), alle(D.DAMIT, 4, { c: 'damit', v: 0 }))),
    bau: (p) => nebenAufgabe(p),
    spec: nebenSpec,
  });

  /* Stufe 5: Zeit, Nebensatz vorn */
  const ZEITWORT = { während: D.WAEHREND, bevor: D.BEVOR, als: D.ALS };
  art('swverb', 'zeit', {
    liste: () => [].concat(alle(D.WAEHREND, 5, { c: 'während' }), alle(D.BEVOR, 5, { c: 'bevor' }), alle(D.ALS, 5, { c: 'als' })),
    bau(p) {
      const r = ZEITWORT[p.c][p.i], [a, b] = paar(r), z = p.c === 'als' ? 'pt' : 'pr';
      const [n, h] = p.c === 'bevor' ? [b, a] : [a, b]; // n Nebensatz, h Hauptsatz
      const N = S.stelle(n, 'N', { einfach: true, zeit: z, sub: [n.sub.n] })[0];
      const voll = S.text([p.c].concat(komma(N), S.stelle(h, 'V', { einfach: true, fuer: true, zeit: z, sub: [b.sub.gleich ? h.sub.pr : h.sub.n] })[0]));
      const v = p.c === 'bevor' ? [schlicht(a), S.text(['danach'].concat(S.stelle(b, 'V', { einfach: true, sub: [b.sub.pr] })[0]))] : zweiSaetzeZeit(a, b, z);
      return { art: 'satz', auftrag: `Verbinde die Sätze. Beginne mit „${cap(p.c)}“.`, vorlage: v.map(arbeit), voll,
        tip: p.c === 'bevor' ? 'Was passiert später? Das gehört in den Teil mit „Bevor“.' : p.c === 'während' ? 'Beides geschieht gleichzeitig. Nach dem Komma kommt gleich das nächste Verb.' : 'Setz im ersten Teil das Verb ans Ende. Nach dem Komma kommt gleich das nächste Verb.',
        rule: `Der Teil mit „${cap(p.c)}“ endet mit dem Verb: „${ende2(N)}“. Nach dem Komma folgt sofort das nächste Verb.` + (p.c === 'bevor' ? ' „Bevor“ steht bei dem, was später geschieht.' : ''), regeln: p.c === 'bevor' ? 4 : 3, wege: 0 };
    },
    spec(p, t) {
      const r = ZEITWORT[p.c][p.i], [a, b] = paar(r), m = S.Sammler();
      const text = `Guter Satz. Beginne ihn jetzt mit „${cap(p.c)}“.`;
      m.ok(t.voll);
      if (p.c === 'bevor') {
        neben(m, a, b, 'bevor', { nur: 'NH' });
        neben(m, a, b, 'bevor', { nur: 'HN', als: 'auftrag', text });
        neben(m, b, a, 'bevor', { als: 'sinn', text: 'Die Reihenfolge ist vertauscht. Zu „Bevor“ gehört, was später geschieht.' });
      } else {
        const zeiten = p.c === 'als' ? ['pt', 'pf'] : ZEITEN;
        neben(m, b, a, p.c, { nur: 'NH', zeiten }); // a steht im Nebensatz
        neben(m, b, a, p.c, { nur: 'HN', als: 'auftrag', text, zeiten });
        if (p.c === 'während' || r[2]) { neben(m, a, b, p.c, { nur: 'NH', zeiten }); neben(m, a, b, p.c, { nur: 'HN', als: 'auftrag', text, zeiten }); }
        else neben(m, a, b, p.c, { als: 'auftrag', zeiten, text: 'So klingt es, als wäre der zweite Satz zuerst geschehen. Setz „als“ vor das, was zuerst da war.' });
        if (p.c === 'während') neben(m, b, a, 'als', { als: 'auftrag', zeiten: ['pt'], text: auftragWort('während') });
      }
      abgeschrieben(m, t.vorlage.map((x) => x.t), auftragWort(p.c));
      return fertig(m);
    },
  });
  function zweiSaetzeZeit(a, b, z) { return [schlicht(a, { zeit: z }), schlicht(b, { zeit: z, sub: [b.sub.gleich ? b.sub.pr : b.sub.n] })]; }

  /* Stufe 6: Beziehung genannt, Bindewort frei */
  art('swverb', 'frei', {
    liste: () => [].concat(alle(D.GRUND, 6, { c: 'grund' }, (r) => r[2] !== 0), alle(D.GEGEN, 6, { c: 'gegen' })),
    bau(p) {
      const g = p.c === 'grund', r = (g ? D.GRUND : D.GEGEN)[p.i], [a, b] = paar(r);
      const v = [schlicht(b, { sub: [b.sub.n] }), schlicht(a, { sub: [zweit(a, b)], fuer: true })];
      const na = b.sub.gleich || b.sub.link ? b.sub.pr : b.sub.n;
      const voll = g ? S.text(komma(S.stelle(a, 'S', { einfach: true })[0]).concat('weil', S.stelle(b, 'N', { einfach: true, fuer: true, sub: [na] })[0]))
        : S.text(['obwohl'].concat(komma(S.stelle(b, 'N', { einfach: true, sub: [b.sub.n] })[0]), S.stelle(a, 'V', { einfach: true, fuer: true, sub: [zweit(a, b)] })[0]));
      return { art: 'satz', auftrag: g ? 'Mach einen Satz daraus. Man soll den Grund erkennen.' : 'Mach einen Satz daraus. Man soll den Gegensatz erkennen.', vorlage: v.map(arbeit), voll,
        tip: g ? 'Was war zuerst da, und was folgt daraus? Such ein Bindewort, das auf „Warum?“ antwortet.' : r[2] + ' Such ein Bindewort, das diese Überraschung zeigt.',
        rule: g ? 'Einen Grund nennst du mit „weil“, „da“ oder „denn“. Die Folge nennst du mit „deshalb“ oder „darum“.' : 'Einen Gegensatz zeigst du mit „obwohl“, „aber“ oder „trotzdem“.', regeln: 3, wege: 1, ohneWort: 1 };
    },
    spec(p, t) {
      const g = p.c === 'grund', [a, b] = paar((g ? D.GRUND : D.GEGEN)[p.i]), m = S.Sammler();
      m.ok(t.voll);
      if (g) {
        ['weil', 'da'].forEach((w) => neben(m, a, b, w));
        haupt(m, a, b, 'denn', { komma: 'muss' });
        ['deshalb', 'deswegen', 'darum', 'daher', 'also'].forEach((w) => folge(m, b, a, w));
        ['sodass', 'so dass'].forEach((w) => neben(m, b, a, w, { nur: 'HN' }));
        const falsch = 'Lies noch einmal: Was ist der Grund, und was folgt daraus? Hier ist es vertauscht.';
        ['weil', 'da'].forEach((w) => neben(m, b, a, w, { als: 'sinn', text: falsch }));
        ['deshalb', 'deswegen', 'darum', 'daher'].forEach((w) => folge(m, a, b, w, { als: 'sinn', text: falsch }));
        const kein = '„Obwohl“ und „trotzdem“ zeigen einen Gegensatz. Hier ist es ein Grund.';
        neben(m, a, b, 'obwohl', { als: 'sinn', text: kein });
        folge(m, b, a, 'trotzdem', { als: 'sinn', text: kein });
        haupt(m, b, a, 'und', { als: 'auftrag', komma: 'kann', ohne: true, text: 'Der Satz ist in Ordnung. Bei „und“ erkennt man den Grund aber nicht.' });
      } else {
        ['obwohl', 'auch wenn'].forEach((w) => neben(m, a, b, w));
        ['aber', 'doch', 'jedoch'].forEach((w) => haupt(m, b, a, w, { komma: 'muss', ohne: true }));
        ['aber', 'doch', 'jedoch'].forEach((w) => haupt(m, a, b, w, { komma: 'muss', ohne: true }));
        folge(m, b, a, 'trotzdem', { aber: true });
        const w2 = mitWort(a, 'aber');
        wer(b, a).forEach(([sb, sa]) => S.stelle(b, 'S', { sub: [sb] }).forEach((h) => S.stelle(w2, 'S', { sub: [sa], fuer: true }).forEach((x) => { m.ok(komma(h).concat(x)); m.fehler(h.concat(x), 'komma', ''); })));
        const kein = 'Dieses Bindewort nennt einen Grund. Hier geschieht aber etwas Unerwartetes.';
        ['weil', 'da'].forEach((w) => neben(m, a, b, w, { als: 'sinn', text: kein }));
        ['deshalb', 'deswegen', 'darum', 'daher'].forEach((w) => folge(m, b, a, w, { als: 'sinn', text: kein }));
        haupt(m, b, a, 'und', { als: 'auftrag', komma: 'kann', ohne: true, text: 'Der Satz ist in Ordnung. Bei „und“ erkennt man den Gegensatz aber nicht.' });
      }
      abgeschrieben(m, t.vorlage.map((x) => x.t), 'Mach aus den beiden Sätzen einen einzigen Satz mit einem Bindewort.');
      return fertig(m);
    },
  });

  /* Stufe 7: drei Sätze, zwei Bindewörter */
  const drei = (i) => { const r = D.DREI[i], a = S.satz(r[0] + ' | ' + r[1]), b = S.satz(r[0] + ' | ' + r[2]); return [a, b, S.satz(r[3], a)]; };
  art('swverb', 'drei', {
    liste: () => [].concat(alle(D.DREI, 7, { c: 'weil' }), alle(D.DREI, 7, { c: 'denn' })),
    bau(p) {
      const [a, b, g] = drei(p.i), sg = g.sub.gleich ? g.sub.pr : g.sub.n;
      const l = S.stelle(a, 'S', { einfach: true })[0].concat('und', S.stelle(b, 'E', { einfach: true })[0]);
      const G = S.stelle(g, p.c === 'weil' ? 'N' : 'S', { einfach: true, sub: [sg] })[0];
      return { art: 'satz', auftrag: `Mach einen einzigen Satz daraus. Benutze „und“ und „${p.c}“.`, vorlage: [schlicht(a), schlicht(b), schlicht(g)].map(arbeit), voll: S.text(komma(l).concat(p.c, G)),
        tip: `Verbinde erst, was ${a.sub.n} tut. Dann kommt der Grund. Wo steht dort das Verb?`,
        rule: `„Und“ verbindet die beiden Handlungen ohne Komma. Vor „${p.c}“ steht ein Komma` + (p.c === 'weil' ? `, danach rückt das Verb ans Ende: „${ende2(G)}“.` : ', danach bleibt die Reihenfolge gleich.'), regeln: 4, wege: 2 };
    },
    spec(p, t) {
      const l3 = drei(p.i), g = l3[2], m = S.Sammler(), c = p.c;
      let [a, b] = l3;
      if (S.lage.tausch) [a, b] = [b, a];
      m.ok(t.voll);
      (nurGegenwart(a, b, g) ? ['pr'] : ['pr', 'pt']).forEach((z) => {
        const w = (sub) => ({ zeit: z, sub: [sub] });
        const dopp = (sx, note) => { // … und liest ein Buch / und er liest ein Buch
          const E = S.stelle(b, 'E', w(sx)).map((x) => [x, note]).concat(S.stelle(b, 'H', w(a.sub.pr)).map((x) => [x, note]));
          return E;
        };
        const neb = (konj, ziel) => {
          wer(a, g).forEach(([sa, sg, note]) => {
            S.stelle(a, 'H', w(sa)).forEach((h) => dopp(sa, note).forEach(([e]) => {
              const l = h.concat('und', e);
              const N = S.stelle(g, konj === 'denn' ? 'H' : 'N', w(sg)), X = konj === 'denn' ? S.stelle(g, 'N', w(sg)).concat(S.stelle(g, 'V', w(sg))) : S.stelle(g, 'H', w(sg));
              N.forEach((n) => { if (ziel === 'ok') { m.ok(komma(l).concat(konj, n), note); m.fehler(l.concat(konj, n), 'komma', konj); } else m.auftrag(komma(l).concat(konj, n), `Guter Satz. Der Auftrag war aber: Benutze „und“ und „${c}“.`); });
              if (ziel === 'ok') X.forEach((x) => { m.fehler(komma(l).concat(konj, x), konj === 'denn' ? 'verbnormal' : 'verbende', konj); m.fehler(l.concat(konj, x), konj === 'denn' ? 'verbnormal' : 'verbende', konj); });
            }));
          });
          if (konj === 'denn') return;
          wer(g, a).forEach(([sg, sa, note]) => {
            S.stelle(g, 'N', w(sg)).forEach((n) => dopp(sa, note).forEach(([e]) => {
              S.stelle(a, 'V', w(sa)).forEach((v) => { const l = v.concat('und', e); if (ziel === 'ok') { m.ok([konj].concat(komma(n), l), note); m.fehler([konj].concat(n, l), 'komma', ''); } else m.auftrag([konj].concat(komma(n), l), `Guter Satz. Der Auftrag war aber: Benutze „und“ und „${c}“.`); });
              if (ziel === 'ok') S.stelle(a, 'S', w(sa)).forEach((v) => m.fehler([konj].concat(komma(n), v, 'und', e), 'verbkomma'));
            }));
            if (ziel === 'ok') S.stelle(g, 'S', w(sg)).forEach((n) => S.stelle(a, 'V', w(sa)).forEach((v) => dopp(sa, note).forEach(([e]) => m.fehler([konj].concat(komma(n), v, 'und', e), 'verbende', cap(konj)))));
          });
        };
        neb(c, 'ok');
        neb(c === 'weil' ? 'denn' : 'weil', 'auftrag');
        neb('da', 'auftrag');
      });
      abgeschrieben(m, t.vorlage.map((x) => x.t), `Der Auftrag war: ein einziger Satz mit „und“ und „${c}“.`);
      return fertig(m);
    },
  });

  /* Stufe 8: Satz umbauen, der Anfang ist vorgegeben */
  art('swverb', 'umbau', {
    liste: () => [].concat(alle(D.GEGEN, 8, { c: 'obwohl', v: 1 }), alle(D.GRUND, 8, { c: 'weil', v: 1 }, (r, i) => i % 2 === 0 && r[2] !== 0), alle(D.DAMIT, 8, { c: 'damit', v: 1 })),
    bau(p) {
      const [a, b] = paar(NEBEN[p.c][p.i]);
      const t = nebenAufgabe(p, { regeln: 5, wege: 2 });
      if (p.c !== 'damit') {
        const w = p.c === 'obwohl' ? 'trotzdem' : 'deshalb';
        t.vorlage = [arbeit(S.text(komma(S.stelle(b, 'S', { einfach: true, sub: [b.sub.n] })[0]).concat(w, S.stelle(a, 'V', { einfach: true, fuer: true, sub: [zweit(a, b)] })[0])))];
        t.tip = `Zwei Verben treffen sich am Komma. Und „${w}“ brauchst du nicht mehr.`;
        t.rule = `„${cap(p.c)}“ sagt schon alles, also fällt „${w}“ weg. Der erste Teil endet mit dem Verb, nach dem Komma folgt gleich das nächste.`;
      } else t.tip = `„Damit“ sagt schon, was werden soll. „${b.sub.gleich ? 'will' : 'soll'}“ brauchst du nicht mehr. Am Komma treffen sich zwei Verben.`;
      t.auftrag = p.c === 'damit' ? 'Mach einen Satz daraus. Beginne mit „Damit“.' : `Bau den Satz um. Beginne mit „${cap(p.c)}“.`;
      return t;
    },
    spec(p, t) {
      const [a, b] = paar(NEBEN[p.c][p.i]);
      const s = nebenSpec(p, t);
      if (p.c === 'damit') return s;
      const w = p.c === 'obwohl' ? 'trotzdem' : 'deshalb', m = S.Sammler();
      neben(m, mitWort(a, w), b, p.c, { nur: 'NH', als: 'auftrag', text: `Fast fertig. „${cap(p.c)}“ sagt es schon, „${w}“ kann weg.` });
      wer(b, a).forEach(([sb, sa]) => S.stelle(b, 'N', { sub: [sb] }).forEach((n) => S.stelle(a, 'V', { sub: [sa], fuer: true }).forEach((v) => m.auftrag([p.c].concat(komma(n), w, v), `Fast fertig. „${cap(p.c)}“ sagt es schon, „${w}“ kann weg.`))));
      m.U.forEach((v, n) => { if (!s.teile[0].A.has(n)) { s.teile[0].U.set(n, v); s.teile[0].F.delete(n); } });
      s.teile[0].U.set(S.norm(t.vorlage[0].t), { text: `Bau den Satz um: Er soll mit „${cap(p.c)}“ beginnen.` });
      return s;
    },
  });
  const STUFEN = {};
  STUFEN.swverb = [null, ['luecke'], ['zwei'], ['neben'], ['neben'], ['zeit'], ['frei'], ['drei'], ['umbau']];

  /* =====================================================================
     swanfang – Satzanfänge
     ===================================================================== */
  const klein = (s) => s.charAt(0).toLowerCase() + s.slice(1);
  const ohneTeil = (c, i) => Object.assign({}, c, { teile: c.teile.filter((x, j) => j !== i) });
  const mitTeil = (c, typ, t) => Object.assign({}, c, { teile: c.teile.concat({ typ, alt: [t] }) });
  const VORNE = ['t', 'l', 'a'];
  const FRONT = ['t', 'l', 'a', 'o', 'i', 'd', 'r'];
  /** Fürwort und Name (oder nur das Fürwort bei ich, wir) */
  const beide = (c) => (c.sub.kurz || !c.sub.pr ? [c.sub.n] : [c.sub.pr, c.sub.n]);
  /** dazu „der Affe“ für „ein Affe“ */
  const auchDer = (c) => beide(c).concat(/^(ein|eine) /.test(c.sub.n) ? c.sub.n.replace(/^eine? /, { er: 'der ', sie: 'die ', es: 'das ' }[c.sub.pr]) : []);
  /** Zeitformen: die der Vorlage zuerst; Vergangenheit bleibt Vergangenheit */
  const zeitenAb = (z) => (z === 'pt' ? ['pt', 'pf'] : ZEITEN);
  /** Satz mit dem ersten beweglichen Teil am Anfang (Musterlösung) */
  function umgestellt(c, o) {
    const i = c.teile.findIndex((x) => VORNE.includes(x.typ)), j = i < 0 ? c.teile.findIndex((x) => FRONT.includes(x.typ)) : i;
    return [c.teile[j].alt[0]].concat(S.stelle(ohneTeil(c, j), 'V', Object.assign({ einfach: true }, o))[0]);
  }
  /**
   * Alle Stellungen eines Satzes in den Sammler m.
   * o: subs, zeiten, vorn (verlangter Anfang), gesperrt (Subjekt vorn ist nur „Auftrag“) + text, adv (zusätzliche Anfänge), advAuftrag { Anfang: Meldung }, advFehler { Anfang: Meldung }
   */
  function umstellen(m, c, o) {
    o.zeiten.forEach((z) => {
      const zf = zeitVon(c, z);
      o.subs.forEach((sub) => {
        const w = { zeit: zf, sub: [sub] };
        const nimm = (h, meta) => {
          const s = h[0] === sub;
          if (o.vorn ? h[0] !== o.vorn : s && o.gesperrt) m.auftrag(h, o.text, meta);
          else m.ok(h, '', meta);
        };
        S.stelle(c, 'H', w).forEach((h) => nimm(h, { anf: h[0].toLowerCase(), sub: h[0] === sub }));
        c.teile.forEach((x, i) => {
          if (!FRONT.includes(x.typ)) return;
          const S1 = S.stelle(ohneTeil(c, i), 'S', w);
          x.alt.forEach((a) => { if (a !== '-') S1.forEach((l) => { m.fehler([a].concat(l), 'verbzwei'); m.fehler([a + ','].concat(l), 'verbzwei'); }); });
        });
        const V = S.stelle(c, 'V', w), S1 = S.stelle(c, 'S', w);
        (o.adv || []).forEach((a) => {
          const meta = { anf: a.toLowerCase() };
          V.forEach((v) => (o.vorn ? m.auftrag([a].concat(v), o.text, meta) : m.ok([a].concat(v), '', meta)));
          S1.forEach((v) => m.fehler([a].concat(v), 'verbzwei'));
          if (!o.advNurVorn) S.stelle(mitTeil(c, 't', klein(a)), 'S', w).forEach((h) => nimm(h, { anf: h[0].toLowerCase(), sub: true }));
        });
        Object.keys(o.advAuftrag || {}).forEach((a) => { V.forEach((v) => m.auftrag([a].concat(v), o.advAuftrag[a], { anf: a.toLowerCase() })); S1.forEach((v) => m.fehler([a].concat(v), 'verbzwei')); });
        Object.keys(o.advFehler || {}).forEach((a) => V.forEach((v) => m.fehler([a].concat(v), 'sinn', o.advFehler[a])));
      });
    });
  }
  const zuordnen = (l, text) => l.reduce((o, x) => { o[x] = text; return o; }, {});
  const TAGESZEIT = ['Am Mittag', 'Mittags', 'Am Nachmittag', 'Nachmittags', 'Am Abend', 'Abends', 'Später am Tag'];

  /* Stufe 1: passenden Anfang wählen */
  const REIHE = [['Zuerst', 'Danach', 'Zum Schluss'], ['Zuerst', 'Danach', 'Zuletzt'], ['Zuerst', 'Danach', 'Zum Schluss']];
  const REIHENTIPP = ['So fängt eine Reihe von Schritten an. Schau, welche Anfänge schon dastehen.', 'Das ist der mittlere Schritt. Welcher Anfang passt dazwischen?', 'Das ist der letzte Schritt. Welcher Anfang sagt, dass jetzt nichts mehr folgt?'];
  art('swanfang', 'luecke', {
    liste: () => [].concat(alle(D.ABLAUF, 1, { g: 1 }, (r, i) => i), alle(D.ABLAUF, 1, { g: 0 }, (r, i) => i), alle(D.ABLAUF, 1, { g: 2 }), alle(D.ANFANGLUECKE, 1, { g: -1 })),
    bau(p) {
      const kopf = { art: 'luecke', auftrag: 'Welcher Satzanfang passt? Schreib ihn in die Lücke.', regeln: 1, wege: 0 };
      if (p.g < 0) {
        const r = D.ANFANGLUECKE[p.i];
        return Object.assign(kopf, { vorlage: [luecke(r[0])], wahl: mische([r[1], r[2], r[3]], p.i), tip: r[4], rule: `„${r[1]}“ ist ein neuer Anfang, und die Reihenfolge stimmt.`, voll: r[1] });
      }
      const [n, z, , schritte] = D.ABLAUF[p.i], W = REIHE[p.g];
      const s = (p.g === 2 ? [1, 2, 3] : [0, 1, 2]).map((j) => S.satz(n + ' | ' + schritte[j]));
      const text = s.map((c, j) => S.text([j === p.g ? '___' : W[j]].concat(S.stelle(c, 'V', { einfach: true, zeit: z, fuer: j > 0 && 'wie', sub: [j && c.sub.pr ? c.sub.pr : c.sub.n] })[0]))).join(' ');
      return Object.assign(kopf, { vorlage: [luecke(text)], wahl: mische([W[p.g]].concat([['Danach', 'Zum Schluss'], ['Zuerst', 'Früher'], ['Zuerst', 'Gestern']][p.g]), p.i + p.g), tip: REIHENTIPP[p.g],
        rule: ['„Zuerst“ leitet den ersten Schritt ein.', '„Danach“ leitet einen Schritt in der Mitte ein.', '„Zum Schluss“ kündigt den letzten Schritt an.'][p.g], voll: W[p.g] });
    },
    spec(p, t) {
      const m = S.Sammler(), text = t.vorlage[0].t;
      m.ok(t.voll);
      m.ok(text.replace('___', t.voll));
      text.split(/[.!] /).forEach((x, i, l) => { if (x.startsWith('___')) m.ok(x.replace('___', t.voll).replace(/\.$/, '') + '.', '', l.length); });
      t.wahl.forEach((w) => { if (w !== t.voll) { const doppelt2 = text.includes(w); [w, text.replace('___', w)].forEach((x) => (doppelt2 ? m.fehler(x, 'anfang') : m.fehler(x, 'wahl', `„${w}“ passt nicht zur Reihenfolge. Lies den Satz davor und den danach.`))); } });
      D.WEITER.concat(D.ENDE, D.BEGINN, 'Dann', 'Vorher', 'Da').forEach((w) => { if (!t.wahl.includes(w)) m.auftrag(w, 'Nimm einen der drei Anfänge, die darüber stehen.'); });
      return Object.assign(fertig(m), { min: 2 });
    },
  });

  /* Stufe 2: der Anfang ist vorgegeben */
  art('swanfang', 'vorgabe', {
    liste: () => [].concat(...D.UMSTELLEN.map((z, i) => S.satz(z).teile.map((x, v) => ({ lv: 2, i, v })))),
    bau(p) {
      const c = S.satz(D.UMSTELLEN[p.i]), x = c.teile[p.v].alt[0];
      return { art: 'satz', auftrag: `Stell den Satz um. Beginne mit „${cap(x)}“.`, vorlage: [arbeit(schlicht(c))], voll: S.text([x].concat(S.stelle(ohneTeil(c, p.v), 'V', { einfach: true })[0])),
        tip: 'Was kommt gleich nach dem neuen Anfang?', rule: 'Das Verb bleibt an zweiter Stelle. Steht etwas anderes vorn, rückt die Person hinter das Verb.', regeln: 1, wege: 1 };
    },
    spec(p) {
      const c = S.satz(D.UMSTELLEN[p.i]), x = c.teile[p.v].alt[0], m = S.Sammler();
      umstellen(m, c, { subs: beide(c).reverse(), zeiten: ZEITEN, vorn: x, text: `Guter Satz. Beginne ihn jetzt mit „${cap(x)}“.` });
      return fertig(m);
    },
  });

  /* Stufe 3: den zweiten Satz neu beginnen */
  art('swanfang', 'neu', {
    liste: () => alle(D.NEUBEGINN, 3),
    bau(p) {
      const [vor, z, tip] = D.NEUBEGINN[p.i], c = S.satz(z);
      return { art: 'satz', auftrag: 'Schreib den zweiten Satz neu. Er soll anders beginnen.', vorlage: [fest(vor), arbeit(schlicht(c, { fuer: 'wie' }))], voll: S.text(umgestellt(c, { fuer: 'wie', sub: [c.sub.pr] })), tip,
        rule: 'Stell die Zeit oder den Ort nach vorn. Danach kommt sofort das Verb.', regeln: 2, wege: 2 };
    },
    spec(p, t) {
      const c = S.satz(D.NEUBEGINN[p.i][1]), m = S.Sammler();
      umstellen(m, c, { subs: [c.sub.pr], zeiten: ZEITEN, adv: ['Dann', 'Danach', 'Später', 'Anschließend', 'Jetzt', 'Nun'], advNurVorn: true });
      umstellen(m, c, { subs: [c.sub.n], zeiten: ZEITEN, gesperrt: true, text: 'Der Satz fängt noch so an wie vorher.' });
      void t;
      return fertig(m);
    },
  });
  const DANN = 'Da steht noch „Dann“. Welcher andere Anfang passt?';
  art('swanfang', 'dann', {
    liste: () => [].concat(alle(D.ABLAUF, 3, { j: 0 }), alle(D.ABLAUF, 3, { j: 1 })),
    bau(p) {
      const [n, z, , sch] = D.ABLAUF[p.i], a = S.satz(n + ' | ' + sch[p.j]), b = S.satz(n + ' | ' + sch[p.j + 1]);
      const s = (c, wort, sub, fuer) => S.text([wort].concat(S.stelle(c, 'V', { einfach: true, zeit: z, sub: [sub], fuer })[0]));
      return { art: 'satz', auftrag: 'Schreib den zweiten Satz neu. Ersetze „Dann“ durch einen anderen Anfang.', vorlage: [fest(s(a, 'dann', a.sub.n)), arbeit(s(b, 'dann', b.sub.pr || b.sub.n, 'wie'))], voll: s(b, 'danach', b.sub.pr || b.sub.n, 'wie'),
        tip: 'Welche anderen Wörter sagen, dass etwas später kommt?', rule: 'Statt „Dann“ passen zum Beispiel „Danach“, „Anschließend“ oder „Kurz darauf“. Das Verb bleibt an zweiter Stelle.', regeln: 1, wege: 2, ohneWort: 1 };
    },
    spec(p) {
      const [n, z, , sch] = D.ABLAUF[p.i], c = S.satz(n + ' | ' + sch[p.j + 1]), m = S.Sammler();
      umstellen(m, c, { subs: beide(c), zeiten: zeitenAb(z), adv: D.WEITER.concat(D.ENDE, p.i === 1 || (p.i === 2 && p.j === 1) ? ['Dort'] : [], p.j ? [] : ['Als Zweites']), advAuftrag: { Dann: DANN, 'Und dann': DANN }, advFehler: zuordnen(D.BEGINN, 'Das ist nicht der erste Schritt. Davor steht schon einer.') });
      S.stelle(mitTeil(c, 't', 'dann'), 'S', { zeit: z, sub: [c.sub.pr || c.sub.n] }).forEach((h) => m.ok(h));
      return fertig(m);
    },
  });

  /* Stufe 4: „Ich“ darf nicht vorn stehen */
  const ichSatz = (r, j) => S.satz('ich | ' + r[2 + j][0]);
  art('swanfang', 'ohneich', {
    liste: () => [0, 1, 2].reduce((l, j) => l.concat(alle(D.ICHTEXT, 4, { j })), []),
    bau(p) {
      const r = D.ICHTEXT[p.i], c = ichSatz(r, p.j), z = r[0];
      return { art: 'satz', auftrag: 'Schreib den zweiten Satz neu. Er soll nicht mit „Ich“ beginnen.', vorlage: [fest(p.j ? schlicht(ichSatz(r, p.j - 1), { zeit: z, fuer: 'wie' }) : r[1]), arbeit(schlicht(c, { zeit: z, fuer: 'wie' }))],
        voll: S.text(umgestellt(c, { zeit: z, fuer: 'wie' })), tip: r[2 + p.j][1], rule: 'Zeit, Ort oder Art und Weise können vorn stehen. Dann kommt das Verb und erst danach „ich“.', regeln: 2, wege: 3 };
    },
    spec(p) {
      const r = D.ICHTEXT[p.i], c = ichSatz(r, p.j), m = S.Sammler();
      umstellen(m, c, { subs: ['ich'], zeiten: zeitenAb(r[0]), gesperrt: true, text: 'Der Satz beginnt noch mit „Ich“. Stell etwas anderes nach vorn.' });
      return fertig(m);
    },
  });

  /* Stufe 5 und 8: zwei Sätze einer Geschichte */
  const PAARE = [[0, 1], [0, 2], [1, 2]];
  const gleichAnfang = (liste) => { const a = liste.map((u) => u.v && u.v.meta && u.v.meta.anf); return a.some((x, i) => x && a.indexOf(x) !== i); };
  art('swanfang', 'zwei', {
    liste: (lv) => [0, 1, 2].reduce((l, j) => l.concat(alle(lv === 5 ? D.TEXT5 : D.TEXT8, lv, { j })), []),
    bau(p) {
      const r = (p.lv === 5 ? D.TEXT5 : D.TEXT8)[p.i], z = r[1], ich = r[0] === 'ich';
      const c = PAARE[p.j].map((k) => S.satz(r[0] + ' | ' + r[3][k])), n = cap(c[0].sub.n);
      const streng = p.lv === 8;
      return { art: 'satz', saetze: 2, auftrag: streng ? `Schreib die beiden Sätze neu. Keiner soll mit „${n}“${ich ? '' : `, „${cap(c[0].sub.pr)}“`} oder „Dann“ beginnen.` : 'Schreib die beiden Sätze neu. Sie sollen verschieden anfangen.',
        vorlage: [fest(r[2])].concat(c.map((x) => arbeit(schlicht(x, { zeit: z, fuer: 'wie' })))), voll: c.map((x) => S.text(umgestellt(x, { zeit: z, fuer: 'wie', sub: [x.sub.pr || x.sub.n] }))).join(' '),
        tip: (p.lv === 5 ? p.j === (p.i === 1 ? 2 : 0) : p.j === 0) && r[4] ? r[4] : streng ? 'Wo geschieht es? Wie oder wann? Diese Wörter können vorn stehen.' : 'Such in jedem Satz den Ort, die Zeit oder die Art und Weise. Damit kannst du beginnen.',
        rule: 'Am Anfang steht ein Satzteil, an zweiter Stelle das Verb, dann folgt die Person.', regeln: streng ? 4 : 3, wege: streng ? 4 : 3 };
    },
    spec(p, t) {
      const r = (p.lv === 5 ? D.TEXT5 : D.TEXT8)[p.i], streng = p.lv === 8;
      const c = PAARE[p.j].map((k) => S.satz(r[0] + ' | ' + r[3][k]));
      const teile = c.map((x) => { const m = S.Sammler(); umstellen(m, x, { subs: beide(x), zeiten: zeitenAb(r[1]), gesperrt: streng, text: 'Ein Satz beginnt noch mit der Person. Stell etwas anderes nach vorn.', advAuftrag: { Dann: 'Da steht noch „Dann“. Nimm einen Ort, eine Zeit oder die Art und Weise.' } }); return m.fertig(); });
      const alt = t.vorlage.slice(1).map((x) => S.norm(x.t));
      return { teile, ganz: (l) => (l.every((u, i) => u.n === alt[i]) ? { r: 'auftrag', text: 'Das sind noch die Sätze von oben. Stell sie um.' } : gleichAnfang(l) ? { r: 'falsch', regel: 'anfang' } : null) };
    },
  });

  /* Stufe 6: Anfang nach seiner Wirkung */
  art('swanfang', 'wirkung', {
    liste: () => [].concat(alle(D.PLOETZLICH, 6, { c: 'ploetzlich' }), alle(D.ENDLICH, 6, { c: 'ende' })),
    bau(p) {
      const ue = p.c === 'ploetzlich', c = S.satz((ue ? D.PLOETZLICH : D.ENDLICH)[p.i]);
      const s = (w) => S.text([w].concat(S.stelle(c, 'V', { einfach: true, zeit: 'pt' })[0]));
      return { art: 'satz', auftrag: ue ? 'Ersetze „Dann“. Der neue Anfang soll überraschen.' : 'Ersetze „Dann“. Der neue Anfang soll das Ende der Geschichte ankündigen.', vorlage: [arbeit(s('dann'))], voll: s(ue ? 'plötzlich' : 'schließlich'),
        tip: ue ? 'Wie fängst du an, wenn niemand damit rechnet?' : 'Die Leser sollen merken: Jetzt hört die Geschichte auf.', rule: ue ? '„Plötzlich“, „Auf einmal“ oder „Unerwartet“ lassen aufhorchen.' : '„Schließlich“, „Endlich“ oder „Am Ende“ kündigen den Schluss an.', regeln: 3, wege: 2, ohneWort: 1 };
    },
    spec(p) {
      const ue = p.c === 'ploetzlich', c = S.satz((ue ? D.PLOETZLICH : D.ENDLICH)[p.i]), m = S.Sammler();
      const andere = ue ? 'Das klingt nach dem Ende. Gesucht ist ein Anfang, der überrascht.' : 'Das klingt überraschend. Gesucht ist ein Anfang, der das Ende ankündigt.';
      const zeit = 'Der Satz stimmt. Der Anfang sagt aber nur, dass es danach geschah. ' + (ue ? 'Er soll überraschen.' : 'Er soll das Ende ankündigen.');
      umstellen(m, c, { subs: [c.sub.n], zeiten: ['pt', 'pf'], gesperrt: true, vorn: '-', text: 'Der Satz stimmt. Es fehlt aber ein Anfang mit der gesuchten Wirkung.' });
      umstellen(m, c, { subs: [c.sub.n], zeiten: ['pt', 'pf'], gesperrt: true, text: 'Fast. Stell das neue Wort an den Anfang des Satzes.', adv: ue ? D.UEBERRASCHUNG : D.SCHLUSS,
        advAuftrag: Object.assign(zuordnen(D.WEITER.filter((w) => !D.SCHLUSS.includes(w)), zeit), zuordnen(ue ? D.SCHLUSS : D.UEBERRASCHUNG, andere), { Dann: DANN }), advFehler: zuordnen(D.BEGINN, 'So beginnt eine Geschichte. Dieser Satz steht aber weiter hinten.') });
      return fertig(m);
    },
  });

  /* Stufe 7: drei „Dann“ ersetzen */
  const dreiDann = (p) => { const r = D.ABLAUF[p.i]; return [0, 1, 2, 3].filter((j) => j !== p.w).map((j) => S.satz(r[0] + ' | ' + r[3][j])); };
  art('swanfang', 'dreidann', {
    liste: () => [].concat(...D.ABLAUF.map((r, i) => r[4].split('').map((w) => ({ lv: 7, i, w: Number(w) })))),
    bau(p) {
      const r = D.ABLAUF[p.i], c = dreiDann(p);
      const s = (w) => c.map((x, j) => S.text([w[j]].concat(S.stelle(x, 'V', { einfach: true, zeit: r[1], sub: [x.sub.pr || x.sub.n], fuer: 'wie' })[0])));
      return { art: 'satz', saetze: 3, auftrag: 'Ersetze jedes „Dann“. Alle drei Sätze sollen verschieden anfangen.', vorlage: [fest(r[2])].concat(s(['dann', 'dann', 'dann']).map(arbeit)), voll: s(['danach', 'anschließend', 'zum Schluss']).join(' '),
        tip: 'Einer der drei Sätze ist der letzte. Welcher Anfang passt nur dort?', rule: 'Mit „Danach“, „Anschließend“ und „Zum Schluss“ erkennt man die Reihenfolge, und kein Anfang wiederholt sich.', regeln: 3, wege: 3, ohneWort: 1 };
    },
    spec(p) {
      const r = D.ABLAUF[p.i];
      const adv = D.WEITER.concat(r[1] === 'pt' ? TAGESZEIT : [], p.i === 1 ? ['Dort'] : []);
      const teile = dreiDann(p).map((c, j) => {
        const m = S.Sammler();
        // „Der Detektiv betrat das Haus. Zuerst fotografierte er …“ ist richtig: Nur nach einem Schritt mit „Zuerst“ passt kein zweites „Zuerst“
        const offen = !j && !/^(Zuerst|Als Erstes|Zunächst) /.test(r[2]);
        const falsch = offen ? {} : zuordnen(D.BEGINN, 'Das ist nicht der erste Schritt. Davor steht schon einer.');
        if (j < 2) Object.assign(falsch, zuordnen(D.ENDE, 'Danach kommt noch ein Schritt. Dieser Anfang passt nur zum letzten Satz.'));
        umstellen(m, c, { subs: beide(c), zeiten: zeitenAb(r[1]), adv: j < 2 ? adv.concat(offen ? D.BEGINN : [], j === (offen ? 1 : 0) ? ['Als Zweites'] : []) : adv.concat(D.ENDE), advAuftrag: { Dann: DANN }, advFehler: falsch });
        return m.fertig();
      });
      return { teile, ganz: (l) => (gleichAnfang(l) && !l.some((u) => u.r === 'auftrag') ? { r: 'falsch', regel: 'anfang' } : null) };
    },
  });
  STUFEN.swanfang = [null, ['luecke'], ['vorgabe'], ['neu', 'dann'], ['ohneich'], ['zwei'], ['wirkung'], ['dreidann'], ['zwei']];

  /* =====================================================================
     swwort – treffende Verben
     ===================================================================== */
  const infs = (s) => s.split(' ').filter(Boolean);
  const bedeutung = (inf) => (D.BEDEUTUNG[inf] ? `„${cap(inf)}“ heißt: ${D.BEDEUTUNG[inf]}. Passt das hier?` : `„${cap(inf)}“ passt hier nicht. Stell dir genau vor, was geschieht.`);
  const formFehler = (f, wen, z, inf) => (z === 'pt' && f !== S.verb(inf).pr[3] ? `„${f}“ gibt es nicht. Dieses Verb ändert in der Vergangenheit seinen Selbstlaut.` : `Pass das Verb an „${wen}“ an. „${f}“ ist noch nicht die richtige Form.`);
  /** falsche Formen eines Verbs als { v, e } für S.stelle */
  const fehlformen = (inf, p, z) => S.fehlformen(inf, p, z).concat(z === 'pt' && p < 3 ? S.verb(inf).pr[3] : []).filter((v) => !S.form(inf, p, z).includes(v)).map((v) => ({ v, e: S.verb(inf).pre || '' }));
  /** Satz mit wörtlicher Rede: [Begleitsatz vorn, Begleitsatz hinten] als Text */
  function mitRede(c, rede, w) {
    const r = rede.replace(/\.$/, '');
    return S.stelle(c, 'S', w).map((l) => S.text(l, '') + ': „' + rede + '“').concat(S.stelle(c, 'V', w).map((l) => '„' + r + '“, ' + l.join(' ') + '.'));
  }
  const ausgetauscht = (c, inf, ohneA) => Object.assign({}, c, { inf, teile: ohneA ? c.teile.filter((x) => x.typ !== 'a') : c.teile });
  /**
   * Fassungen zu „ersetze das Verb“ in einen Sammler. c Satz mit dem alten Verb.
   * o: passt, nicht (Listen von Grundformen), zeiten, subs, umstand: 'weg' (steckt im neuen Verb) | 'frei' (darf bleiben oder fehlen) | '' , rede, vorbei (Gegenwart ist nur „Auftrag“)
   */
  function verbTausch(m, c, o) {
    const hatA = c.teile.some((x) => x.typ === 'a');
    const st = (x, z, w) => { const y = Object.assign({ zeit: z, sub: o.subs }, w); return o.rede ? mitRede(x, o.rede, y) : S.stelle(x, w && w.formen ? 'S' : 'H', y); };
    const arten = hatA && o.umstand ? [true, false] : [false]; // ohne Umstandswort, mit
    const u = hatA && c.teile.find((x) => x.typ === 'a').alt[0];
    o.passt.forEach((inf) => o.zeiten.forEach((z) => arten.forEach((ohne) => {
      const x = ausgetauscht(c, inf, ohne);
      const gut = !(o.umstand === 'weg' && hatA && !ohne);
      st(x, z).forEach((l) => (gut ? m.ok(l) : m.auftrag(l, `Das Verb passt. „${cap(u)}“ steckt schon darin. Lass es weg.`)));
      if (inf === 'schleichen' && !o.rede && gut) st(Object.assign({}, x, { teile: [{ typ: 'p', alt: ['sich'] }].concat(x.teile) }), z).forEach((l) => m.ok(l));
      if (z !== 'pf') fehlformen(inf, c.sub.p, z).forEach((f) => { st(x, z, { formen: [f] }).forEach((l) => m.fehler(l, 'form', formFehler(f.v, c.sub.n, z, inf))); m.fehler(f.v, 'form', formFehler(f.v, c.sub.n, z, inf)); });
      if (z !== 'pf') S.form(inf, c.sub.p, z).forEach((f) => m.auftrag(f, 'Das Verb passt. Schreib jetzt den ganzen Satz.'));
      if (o.vorbei) st(x, 'pr').forEach((l) => m.auftrag(l, 'Das Verb passt. Der Text steht aber in der Vergangenheit.'));
    })));
    o.nicht.forEach((inf) => o.zeiten.forEach((z) => arten.forEach((ohne) => {
      st(ausgetauscht(c, inf, ohne), z).forEach((l) => m.fehler(l, 'passtnicht', bedeutung(inf)));
      if (z !== 'pf') S.form(inf, c.sub.p, z).forEach((f) => m.fehler(f, 'passtnicht', bedeutung(inf)));
    })));
    if (c.inf !== '-') o.zeiten.forEach((z) => arten.forEach((ohne) => st(ausgetauscht(c, c.inf, ohne), z).forEach((l) => m.auftrag(l, 'Das alte Verb steht noch da. Such ein genaueres.'))));
  }

  /* Stufe 1 und 2: aus vier Verben wählen; Stufe 2: Form selbst bilden */
  const lage = (p) => {
    if (p.q === 'e') { const r = D.ERSETZEN[p.i]; return { vor: '', satz: r[0], gut: infs(r[2])[0], nicht: infs(r[3]).slice(0, 3), auch: infs(r[2]).slice(1), tip: r[4], p: r[5], wer: r[6] }; }
    const r = D.LAGE[p.i];
    return { vor: r[0], satz: r[1], gut: r[2], nicht: infs(r[3]), auch: [], tip: r[4], p: 2, wer: r[5] };
  };
  art('swwort', 'lage', {
    liste: (lv) => [].concat(alle(D.LAGE, lv, { q: 'l' }), alle(D.ERSETZEN, lv, { q: 'e' }, (r, i) => (lv === 1 ? i % 2 === 0 : i % 2 === 1))),
    bau(p) {
      const l = lage(p), f = (inf) => (p.lv === 1 ? S.form(inf, l.p)[0] : inf);
      const n = l.nicht.map((x) => x.replace('?', ''));
      return { art: 'luecke', auftrag: p.lv === 1 ? 'Welches Verb passt? Schreib es in die Lücke.' : 'Welches Verb passt? Schreib es in der richtigen Form in die Lücke.', vorlage: (l.vor ? [fest(l.vor)] : []).concat(luecke(l.satz)), wahl: mische([l.gut].concat(n), p.i + p.lv).map(f),
        tip: l.tip + (p.lv === 2 ? ` Und passt die Form zu „${l.wer}“?` : ''), rule: `${D.BEDEUTUNG[l.gut] ? `„${cap(l.gut)}“ heißt: ${D.BEDEUTUNG[l.gut]}.` : `„${cap(l.gut)}“ passt genau zu dieser Lage.`}${p.lv === 2 ? ` Zu „${l.wer}“ gehört „${S.form(l.gut, l.p)[0]}“.` : ''}`, voll: S.form(l.gut, l.p)[0], regeln: p.lv, wege: 0 };
    },
    spec(p, t) {
      const l = lage(p), m = S.Sammler();
      const texte = (f) => [f, l.satz.replace('___', f)].concat(l.vor ? l.vor + ' ' + l.satz.replace('___', f) : []);
      const jede = (inf, tu) => ['pr', 'pt'].forEach((z) => S.form(inf, l.p, z).forEach((f) => texte(f).forEach(tu)));
      jede(l.gut, (x) => m.ok(x));
      l.auch.forEach((inf) => jede(inf, (x) => m.ok(x)));
      l.nicht.forEach((w) => { const inf = w.replace('?', ''); jede(inf, (x) => (w[0] === '?' ? m.auftrag(x, 'Das wäre möglich. Ein anderes Verb aus der Auswahl passt aber besser.') : m.fehler(x, 'passtnicht', bedeutung(inf)))); if (p.lv === 2) texte(inf).forEach((x) => m.fehler(x, 'passtnicht', bedeutung(inf))); });
      ['pr', 'pt'].forEach((z) => [l.gut].concat(l.auch).forEach((inf) => fehlformen(inf, l.p, z).forEach((f) => texte(f.v).forEach((x) => m.fehler(x, 'form', formFehler(f.v, l.wer, z, inf))))));
      void t;
      return fertig(m);
    },
  });

  /* Stufe 3: gehen und sagen ohne Auswahl ersetzen */
  art('swwort', 'ersetzen', {
    liste: () => alle(D.ERSETZEN, 3),
    bau(p) {
      const r = D.ERSETZEN[p.i], alt = S.form(r[1], r[5])[0], g = infs(r[2])[0];
      return { art: 'luecke', auftrag: `Such ein genaueres Verb für „${alt}“. Schreib nur dieses Verb.`, vorlage: [arbeit(r[0].replace('___', alt))], ersetze: alt, voll: S.form(g, r[5])[0], tip: r[4],
        rule: `„${cap(S.form(g, r[5])[0])}“ sagt genauer als „${alt}“, wie es geschieht.`, regeln: 2, wege: 1, ohneWort: 1 };
    },
    spec(p) {
      const r = D.ERSETZEN[p.i], m = S.Sammler(), texte = (f) => [f, r[0].replace('___', f)];
      const jede = (inf, tu) => ['pr', 'pt'].forEach((z) => S.form(inf, r[5], z).forEach((f) => texte(f).forEach(tu)));
      infs(r[2]).forEach((inf) => { jede(inf, (x) => m.ok(x)); if (inf === 'schleichen') jede(inf, (x) => m.ok(x + ' sich')); });
      infs(r[3]).forEach((inf) => { jede(inf, (x) => m.fehler(x, 'passtnicht', bedeutung(inf))); texte(inf).forEach((x) => m.fehler(x, 'passtnicht', bedeutung(inf))); });
      infs(r[2]).forEach((inf) => ['pr', 'pt'].forEach((z) => fehlformen(inf, r[5], z).forEach((f) => texte(f.v).forEach((x) => m.fehler(x, 'form', formFehler(f.v, r[6], z, inf))))));
      (D.SICHWORT[r[6]] || '').split(' ').filter(Boolean).forEach((inf) => jede(inf, (x) => { if (!/ /.test(x)) m.ok(x + ' sich'); })); // „tastet sich“
      jede(r[1], (x) => m.auftrag(x, 'Das ist noch das alte Verb. Such ein genaueres.'));
      return fertig(m);
    },
  });

  /* Stufe 4: „machen“ ersetzen, ganzer Satz */
  art('swwort', 'machen', {
    liste: () => alle(D.MACHEN, 4),
    bau(p) {
      const r = D.MACHEN[p.i], c = S.satz(r[0]), g = r[1][0], x = g.includes('|') ? S.satz(g) : ausgetauscht(c, g);
      return { art: 'satz', auftrag: 'Schreib den Satz mit einem genaueren Verb als „machen“.', vorlage: [arbeit(schlicht(c))], voll: schlicht(x), tip: r[3], rule: `„${cap(x.inf)}“ sagt genau, was geschieht. „Machen“ passt fast überall und verrät deshalb wenig.`, regeln: 2, wege: 1, ohneWort: 1 };
    },
    spec(p) {
      const r = D.MACHEN[p.i], c = S.satz(r[0]), m = S.Sammler(), subs = beide(c);
      const verben = r[1].filter((x) => !x.includes('|'));
      verbTausch(m, c, { passt: verben, nicht: infs(r[2]), zeiten: ZEITEN, subs });
      r[1].filter((x) => x.includes('|')).forEach((x) => ZEITEN.forEach((z) => S.stelle(x, 'H', { zeit: z, sub: subs }).forEach((l) => m.ok(l))));
      if (r[4]) verben.forEach((inf) => ['pr', 'pt'].forEach((z) => S.stelle(ausgetauscht(c, inf), 'S', { zeit: z, sub: subs }).forEach((l) => m.fehler(l.concat(r[4]), 'trennrest', cap(r[4])))));
      return fertig(m);
    },
  });

  /* Stufe 5: sehen und essen, Vergangenheit */
  art('swwort', 'sehenessen', {
    liste: () => alle(D.SEHENESSEN, 5),
    bau(p) {
      const r = D.SEHENESSEN[p.i], c = S.satz(r[0]), alt = verbVon(c, 'pt'), g = infs(r[1])[0];
      return { art: 'satz', auftrag: `Schreib den Satz mit einem genaueren Verb als „${alt}“. Bleib in der Vergangenheit.`, vorlage: [arbeit(schlicht(c, { zeit: 'pt' }))], voll: schlicht(ausgetauscht(c, g), { zeit: 'pt' }), tip: r[3],
        rule: `„${cap(verbVon(ausgetauscht(c, g), 'pt'))}“ zeigt genauer als „${alt}“, wie es geschah.`, regeln: 2, wege: 2, ohneWort: 1 };
    },
    spec(p) {
      const r = D.SEHENESSEN[p.i], c = S.satz(r[0]), m = S.Sammler();
      verbTausch(m, c, { passt: infs(r[1]), nicht: infs(r[2]), zeiten: ['pt', 'pf'], subs: beide(c), vorbei: true });
      if (c.inf === 'sehen') (c.teile.some((x) => x.typ === 'r') ? ['gucken', 'blicken', 'schauen'] : ['anschauen', 'ansehen']).forEach((inf) => {
        S.stelle(ausgetauscht(c, inf), 'H', { zeit: 'pt', sub: beide(c) }).forEach((l) => m.auftrag(l, 'Das geht noch genauer.'));
        S.form(inf, c.sub.p, 'pt').forEach((f) => m.auftrag(f, 'Das geht noch genauer.'));
      });
      return fertig(m);
    },
  });

  /* Stufe 6: Verb und Umstandswort zu einem Verb */
  art('swwort', 'einverb', {
    liste: () => alle(D.EINVERB, 6),
    bau(p) {
      const r = D.EINVERB[p.i], c = S.satz(r[0]), g = infs(r[1])[0], w = { einfach: true, zeit: 'pt' };
      const s = (x) => (r[4] ? mitRede(x, r[4], w)[0] : schlicht(x, { zeit: 'pt' }));
      const u = c.teile.find((x) => x.typ === 'a').alt[0], alt = verbVon(c, 'pt');
      return { art: 'satz', auftrag: `Ersetze „${alt}“ und „${u}“ durch ein einziges Verb. Schreib den ganzen Satz.`, vorlage: [arbeit(s(c))], voll: s(ausgetauscht(c, g, true)), tip: r[3],
        rule: `In „${verbVon(ausgetauscht(c, g), 'pt')}“ steckt beides: „${alt}“ und „${u}“.`, regeln: 3, wege: 2, ohneWort: 1 };
    },
    spec(p) {
      const r = D.EINVERB[p.i], c = S.satz(r[0]), m = S.Sammler();
      verbTausch(m, c, { passt: infs(r[1]), nicht: infs(r[2]), zeiten: ['pt', 'pf'], subs: beide(c), umstand: 'weg', rede: r[4], vorbei: true });
      return fertig(m);
    },
  });

  /* Stufe 7: zwei verschiedene Verben */
  const SZPAAR = [[0, 1], [1, 2], [0, 2]];
  art('swwort', 'szene', {
    liste: () => [0, 1, 2].reduce((l, j) => l.concat(alle(D.SZENEN, 7, { j })), []),
    bau(p) {
      const r = D.SZENEN[p.i], z = r[0], q = SZPAAR[p.j].map((k) => r[2 + k]);
      const s = (x, c) => (x[4] ? mitRede(c, x[4], { einfach: true, zeit: z }).pop() : schlicht(c, { zeit: z }));
      const c = q.map((x) => S.satz(x[0])), erst = infs(q[0][1])[0], zweites = infs(q[1][1]).find((x) => x !== erst), alt = S.form(c[0].inf, 2, z)[0];
      return { art: 'satz', saetze: 2, auftrag: `Schreib beide Sätze neu. Ersetze „${alt}“ durch zwei verschiedene, genauere Verben.`.replace(`„${alt}“`, uniq(c.map((x) => S.form(x.inf, x.sub.p, z)[0])).map((x) => `„${x}“`).join(' und ')), vorlage: [fest(r[1])].concat(q.map((x, i) => arbeit(s(x, c[i])))), voll: q.map((x, i) => s(x, ausgetauscht(c[i], i ? zweites : erst, true))).join(' '),
        tip: q[0][3] + ' ' + q[1][3], rule: `„${cap(S.form(erst, c[0].sub.p, z)[0])}“ und „${S.form(zweites, c[1].sub.p, z)[0]}“ zeigen genau, was geschieht.${c.some((x) => x.teile.some((y) => y.typ === 'a')) ? ' Wörter wie „langsam“ oder „heimlich“ dürfen wegfallen, wenn sie schon im Verb stecken.' : ''}`, regeln: 3, wege: 2, ohneWort: 1 };
    },
    spec(p) {
      const r = D.SZENEN[p.i], z = r[0], q = SZPAAR[p.j].map((k) => r[2 + k]);
      const alleV = uniq([].concat(...q.map((x) => infs(x[1]))));
      const verbIn = (n) => alleV.find((inf) => ['pr', 'pt'].some((y) => [2, 5].some((pp) => S.form(inf, pp, y).some((f) => new RegExp('(^|[ “„])' + f + '([ .:,]|$)', 'i').test(n.replace(/„.*?“/g, '“'))))));
      const teile = q.map((x, i) => { const m = S.Sammler(), c = S.satz(x[0]), da = i ? S.satz(q[0][0]).sub : null, eng = da && da.n !== c.sub.n && da.pr === c.sub.pr; // „er“ meint sonst den Falschen
        verbTausch(m, c, { passt: infs(x[1]), nicht: infs(x[2]), zeiten: z === 'pr' ? ['pr', 'pt'] : ['pt', 'pf'], subs: eng ? auchDer(c).filter((y) => y !== c.sub.pr) : auchDer(c), umstand: 'frei', rede: x[4], vorbei: z === 'pt' }); return m.fertig(); });
      return { teile, ganz: (l) => { const v = l.map((u) => (u.n && u.r !== 'auftrag' ? verbIn(u.n) : null)); return v[0] && v[0] === v[1] ? { r: 'falsch', regel: 'verbdoppelt' } : null; },
        anders: (n) => { const w = n.replace(/[.,;]/g, ' ').split(' ').filter((x) => x && x !== 'und'); return w.length === 2 && w.every((x, i) => infs(q[i][1]).some((inf) => S.form(inf, S.satz(q[i][0]).sub.p, z).includes(x.toLowerCase()))) ? { r: 'auftrag', text: 'Beide Verben passen. Schreib jetzt die ganzen Sätze.' } : null; } };
    },
  });

  /* Stufe 8: Wirkung vorgegeben */
  art('swwort', 'wirkung', {
    liste: () => alle(D.WIRKUNG, 8),
    bau(p) {
      const r = D.WIRKUNG[p.i], c = S.satz(r[2]), g = infs(r[3])[0];
      return { art: 'satz', auftrag: `${r[0]} ${r[1] ? 'Schreib den Satz neu. Ein treffendes Verb ersetzt „' + (c.sub.p > 2 ? 'waren' : 'war') + ' … zu ' + (/hören/.test(r[1]) ? 'hören' : 'sehen') + '“.' : 'Schreib den Satz mit einem Verb neu, das dazu passt.'}`, vorlage: [arbeit(r[1] || schlicht(c, { zeit: 'pt' }))], voll: schlicht(ausgetauscht(c, g), { zeit: 'pt' }), tip: r[5],
        rule: `„${cap(verbVon(ausgetauscht(c, g), 'pt'))}“ lässt die Leser sehen oder hören, was geschieht.`, regeln: 6, wege: 3, ohneWort: 1 };
    },
    spec(p) {
      const r = D.WIRKUNG[p.i], c = S.satz(r[2]), m = S.Sammler();
      verbTausch(m, c, { passt: infs(r[3]), nicht: infs(r[4]), zeiten: ['pt'], subs: auchDer(c), vorbei: true });
      if (r[1]) m.auftrag(r[1], 'Das ist noch der alte Satz. Such ein Verb, das genau sagt, was geschieht.');
      return fertig(m);
    },
  });
  STUFEN.swwort = [null, ['lage'], ['lage'], ['ersetzen'], ['machen'], ['sehenessen'], ['einverb'], ['szene'], ['wirkung']];

  /* =====================================================================
     swrede – wörtliche Rede
     ===================================================================== */
  const NOTE_PUNKT = 'Mit einem Ausrufezeichen klingt es noch lauter.';
  const DOPPELT = 'Fast. Nach dem schließenden Zeichen steht am Ende kein zweites Satzzeichen.';
  /** Begleitsatz vorn: B „Mama fragt“, rede mit Satzzeichen. tu(Text, Anmerkung) nimmt die richtige Fassung. */
  function redeVorn(m, B, rede, tu) {
    const k = rede.slice(0, -1), e = rede.slice(-1), f = (x, r, i) => m.fehler(x, r, i);
    tu(`${B}: „${rede}“`, '');
    if (e !== '?') tu(`${B}: „${k}${e === '!' ? '.' : '!'}“`, e === '!' ? NOTE_PUNKT : '');
    m.auftrag(`${B}: „${rede}“.`, DOPPELT, { versehen: `${B}: „${rede}“` });
    ['', ',', '.', ';'].forEach((z) => { f(`${B}${z} „${rede}“`, 'doppelpunkt'); f(`${B}${z} „${k}“${e}`, 'doppelpunkt'); f(`${B}${z} „${k}“`, 'doppelpunkt'); f(`${B}${z} ${rede}`, 'zeichenfehlt'); });
    f(`${B}: ${rede}`, 'zeichenfehlt');
    f(`„${B}: ${rede}“`, 'zeichenumfang'); f(`„${B} ${rede}“`, 'zeichenumfang'); f(`„${B}“: ${rede}`, 'zeichenumfang'); f(`„${B}:“ ${rede}`, 'zeichenumfang');
    f(`${B}: „${rede}`, 'zeichenzu'); f(`${B}: ${rede}“`, 'zeichenzu');
    f(`${B}: „${k}“${e}`, 'zeichenende'); f(`${B}: „${k}“`, 'redeende');
    if (e === '?') f(`${B}: „${k}.“`, 'redefrage');
    if (/^(\S+) (.+)$/.test(B)) { const i = B.lastIndexOf(' '); f(`${B.slice(0, i)} „${B.slice(i + 1)}: ${rede}“`, 'zeichenort'); }
  }
  /** Begleitsatz hinten: H „fragt Ben.“, Hf falsche Reihenfolge „Ben fragt.“ */
  function redeHinten(m, H, Hf, rede, tu) {
    const k = rede.slice(0, -1), e = rede.slice(-1), r = e === '.' ? k : rede, f = (x, g, i) => m.fehler(x, g, i);
    tu(`„${r}“, ${H}`, '');
    if (e === '!') tu(`„${k}“, ${H}`, NOTE_PUNKT);
    if (e === '.') tu(`„${k}!“, ${H}`, '');
    f(`„${r}“ ${H}`, 'redekomma'); f(`„${r},“ ${H}`, 'redekommainnen'); f(`„${r},“, ${H}`, 'redekommainnen');
    if (Hf) { f(`„${r}“, ${Hf}`, 'redeverb'); f(`„${r}“ ${Hf}`, 'redekomma'); }
    [`${r}, ${H}`, `${r} ${H}`, `${rede} ${H}`].forEach((x) => f(x, 'zeichenfehlt'));
    [`„${r}, ${H}“`, `„${r} ${H}“`].forEach((x) => f(x, 'zeichenumfang'));
    f(`„${r}, ${H}`, 'zeichenzu'); f(`${r}“, ${H}`, 'zeichenzu');
    if (e !== '.') { f(`„${k}“ ${H}`, 'redekomma'); f(`„${k},“ ${H}`, 'redekommainnen'); f(`„${k} ${H}“`, 'zeichenumfang'); f(`„${k}, ${H}“`, 'zeichenumfang'); }
    if (e === '.') { f(`„${k}.“, ${H}`, 'redepunkt'); f(`„${k}.“ ${H}`, 'redepunkt'); f(`„${k}“. ${H}`, 'redepunkt'); f(`„${k}.“, ${Hf || H}`, 'redepunkt'); } else {
      if (e === '?') { f(`„${k}“, ${H}`, 'redezeichenweg', e); f(`„${k}.“, ${H}`, 'redezeichenweg', e); }
      f(`„${k}“${e} ${H}`, 'zeichenende'); f(`„${k}“${e}, ${H}`, 'zeichenende');
    }
  }
  /**
   * Ein Redebeitrag [wer, Verb, Rede] mit allen Zeitformen und beiden Stellungen.
   * o.seite: 'v' | 'h' verlangt (die andere ist nur „Auftrag“) oder leer; o.reden: weitere richtige Fassungen; o.subs
   */
  function beitrag(m, r, o) {
    o = o || {};
    const c = S.satz(r[0] + ' | ' + r[1]), rede = [r[2]].concat(o.reden || []);
    (o.subs || [c.sub.n]).forEach((sub) => (o.zeiten || ZEITEN).forEach((z) => rede.forEach((x) => {
      const w = { zeit: z, sub: [sub] }, nimm = (seite) => (t, note) => (o.seite && o.seite !== seite ? m.auftrag(t, o.text, { s: seite }) : m.ok(t, note, { s: seite }));
      const eins = () => S.stelle(c, 'S', w).forEach((b) => redeVorn(m, S.text(b, ''), x, nimm('v')));
      const zwei = () => S.stelle(c, 'V', w).forEach((h, i) => redeHinten(m, h.join(' ') + '.', S.stelle(c, 'S', w)[i].join(' ') + '.', x, nimm('h')));
      if (o.seite === 'h') { zwei(); eins(); } else { eins(); zwei(); }
    })));
    S.fehlformen(r[1], c.sub.p, 'pr').forEach((v) => (o.subs || [c.sub.n]).forEach((sub) => { const i = `Pass das Verb an „${c.sub.n}“ an. „${cap(v)}“ ist noch nicht die richtige Form.`; m.fehler(`${cap(sub)} ${v}: „${r[2]}“`, 'form', i); m.fehler(`„${r[2].replace(/\.$/, '')}“, ${v} ${sub}.`, 'form', i); }));
    if (r[1] !== 'sagen') ['pr', 'pt'].forEach((z) => { const s = ausgetauscht(c, 'sagen'), w = { zeit: z }; [S.text(S.stelle(s, 'S', w)[0], '') + `: „${r[2]}“`, `„${r[2].replace(/\.$/, '')}“, ${S.stelle(s, 'V', w)[0].join(' ')}.`].forEach((t) => m.auftrag(t, `Die Zeichen stimmen. Nimm noch das Verb „${r[1]}“.`)); });
  }
  const redeLoesung = (r, seite, z) => { const c = S.satz(r[0] + ' | ' + r[1]); return mitRede(c, r[2], { zeit: z || 'pr' })[seite === 'h' ? 1 : 0]; };
  const blase = (r) => ({ t: r[2], a: 'blase', wer: cap(S.satz(r[0] + ' | ' + r[1]).sub.n), verb: r[1] });
  const redeSpec = (m) => ({ teile: [m.fertig()], ausruf: false });
  const istFrage = (i) => i < 22, istRuf = (i) => i > 21 && i < 44;
  const REDETIP = ['', (r) => `Was ${S.satz(r[0] + ' | ' + r[1]).sub.p > 2 ? 'sagen' : 'sagt'} ${S.satz(r[0] + ' | ' + r[1]).sub.n} wirklich? Nur das wird eingerahmt.`, (r) => `Nach „${S.text(S.stelle(S.satz(r[0] + ' | ' + r[1]), 'S')[0], '')}“ kündigt ein Zeichen an, dass jetzt gesprochen wird.`];

  /* Stufe 1 und 2: Zeichen einsetzen, der Text steht im Feld */
  art('swrede', 'zeichen', {
    liste: (lv) => (lv === 1 ? alle(D.REDE, 1, {}, (r, i) => i < 44) : alle(D.REDE, 2, {}, (r, i) => (i > 43 && i < 66) || (i < 44 && i % 2 === 1))),
    bau(p) {
      const r = D.REDE[p.i], B = S.text(S.stelle(S.satz(r[0] + ' | ' + r[1]), 'S')[0], '');
      const start = `${B}${p.lv === 1 ? ':' : ''} ${r[2]}`;
      const tip = p.lv === 2 ? REDETIP[2](r) : istRuf(p.i) && p.i % 2 === 0 ? `Das Ausrufezeichen gehört zu dem, was ${S.satz(r[0] + ' | ' + r[1]).sub.n} ruft.` : REDETIP[1](r);
      return { art: 'satz', auftrag: p.lv === 1 ? 'Setz die Anführungszeichen ein.' : 'Setz alle Zeichen der wörtlichen Rede ein.', vorlage: [arbeit(start)], start, voll: redeLoesung(r, 'v'), tip,
        rule: p.lv === 1 ? 'Die Anführungszeichen rahmen nur ein, was gesprochen wird. Das Satzzeichen der Rede steht mit im Rahmen.' : 'Nach dem Begleitsatz steht ein Doppelpunkt. Dann folgt die Rede mit Zeichen unten und oben.', regeln: p.lv, wege: 0, laenge: p.lv + 1 };
    },
    spec(p, t) {
      const m = S.Sammler(), r = D.REDE[p.i];
      m.auftrag(t.feld.start, p.lv === 1 ? 'Es fehlen noch die Anführungszeichen.' : 'Es fehlen noch Doppelpunkt und Anführungszeichen.');
      beitrag(m, r);
      const w = r[2].split(' '), B = S.text(S.stelle(S.satz(r[0] + ' | ' + r[1]), 'S')[0], '');
      for (let i = 1; i < w.length; i++) { const a = w.slice(0, i).join(' '), b = w.slice(i).join(' '); m.fehler(`${B}: ${a} „${b}“`, 'zeichenort'); m.fehler(`${B}: „${a}“ ${b}`, 'zeichenort'); }
      return redeSpec(m);
    },
  });

  /* Stufe 3 bis 5: ganzen Satz schreiben, Sprechblase gegeben. 3 Begleitsatz frei (Muster vorn), 4 hinten mit Frage oder Ausruf, 5 hinten mit Aussage */
  art('swrede', 'blase', {
    liste: (lv) => alle(D.REDE, lv, {}, (r, i) => (lv === 3 ? i > 65 || i === 1 || /^Ich bin fertig/.test(r[2]) || (i < 44 && i % 2 === 0) : lv === 4 ? i < 44 : i > 43)),
    bau(p) {
      const r = D.REDE[p.i], h = p.lv > 3, wer = S.satz(r[0] + ' | ' + r[1]).sub.n;
      return { art: 'satz', auftrag: h ? `Schreib die Rede auf. „${verbVon(S.satz(r[0] + ' | ' + r[1]))} ${wer}“ steht am Ende.` : `Schreib auf, was ${wer} sagt. Benutze das Verb „${r[1]}“.`, vorlage: [blase(r)], voll: redeLoesung(r, h ? 'h' : 'v'),
        tip: p.lv === 3 ? 'Prüfe drei Dinge: Doppelpunkt, Zeichen unten, Zeichen oben.' : p.lv === 4 ? 'Zwischen Rede und Begleitsatz fehlt noch etwas Kleines.' : 'Der Satz geht mit dem Begleitsatz weiter. Braucht die Rede dann schon einen Punkt?',
        rule: p.lv === 3 ? 'Begleitsatz, Doppelpunkt, Rede in Anführungszeichen. Das Satzzeichen der Rede steht vor dem schließenden Zeichen.' : p.lv === 4 ? `Das ${istFrage(p.i) ? 'Fragezeichen' : 'Ausrufezeichen'} bleibt in der Rede. Nach dem schließenden Zeichen folgt ein Komma.` : 'Der Punkt der Rede fällt weg. Nach dem schließenden Zeichen folgt ein Komma, der Punkt steht ganz am Ende.',
        regeln: p.lv === 3 ? 3 : 4, wege: p.lv === 5 ? 1 : 0 };
    },
    spec(p) {
      const m = S.Sammler(), r = D.REDE[p.i];
      beitrag(m, r, p.lv > 3 ? { seite: 'h', text: 'Der Satz stimmt. Schreib den Begleitsatz jetzt hinter die Rede.' } : { subs: beide(S.satz(r[0] + ' | ' + r[1])).reverse() });
      return redeSpec(m);
    },
  });

  /* Stufe 6: aus Bericht wird Rede */
  art('swrede', 'bericht', {
    liste: () => alle(D.BERICHT, 6),
    bau(p) {
      const r = D.BERICHT[p.i], c = S.satz(r[1] + ' | ' + r[2]);
      return { art: 'satz', auftrag: `Schreib in wörtlicher Rede: Was ${verbVon(c)} ${c.sub.n} genau?`, vorlage: [arbeit(r[0])], voll: redeLoesung([r[1], r[2], r[3][0]], 'v'), tip: r[5],
        rule: r[4].length ? 'In der Rede spricht die Person selbst. Aus „er“ und „sie“ wird „ich“, aus „sein“ und „ihr“ wird „mein“. Wer angesprochen wird, heißt „du“.' : 'In der Rede steht die Frage so, wie sie gestellt wird. Das Verb rückt vom Ende nach vorn.', regeln: 5, wege: 1 };
    },
    spec(p) {
      const r = D.BERICHT[p.i], m = S.Sammler(), c = S.satz(r[1] + ' | ' + r[2]);
      beitrag(m, [r[1], r[2], r[3][0]], { reden: r[3].slice(1), subs: beide(c).reverse() });
      const an = r[0].match(/^\S+ \S+ ([A-ZÄÖÜ][a-zäöü]+), /); // Mama fragt Jonas: „Hast du …?“
      if (an) [r[1], c.sub.pr].forEach((wer1) => ['pr', 'pt'].forEach((z) => r[3].forEach((x) => S.stelle(S.satz(`${r[1]} | ${r[2]} | o:${an[1]}`), 'S', { zeit: z, sub: [wer1] }).forEach((l) => m.ok(S.text(l, '') + ': „' + x + '“')))));
      const info = 'Hier spricht die Person selbst. Prüfe jedes Wort, das für sie steht.';
      r[4].forEach((x) => ['pr', 'pt'].forEach((z) => mitRede(c, x, { zeit: z }).forEach((t) => m.fehler(t, 'redeperson', info))));
      const fr = r[0].match(/, (ob |)((?:wann|wo|wer|warum|wie|wohin|er|sie|ihre|sein) .*)\.$/); // „Wann der Bus kommt?“
      if (fr && r[2] === 'fragen') [fr[2]].concat(fr[1] ? 'ob ' + fr[2] : []).forEach((x) => ['pr', 'pt'].forEach((z) => mitRede(c, cap(x) + '?', { zeit: z }).forEach((t) => m.fehler(t, 'redeperson', 'So steht es im Bericht. In einer echten Frage rückt das Verb nach vorn.'))));
      m.auftrag(r[0], 'Das ist noch der Bericht. Schreib auf, was man wirklich hört.');
      return redeSpec(m);
    },
  });

  /* Stufe 7: kleines Gespräch */
  art('swrede', 'gespraech', {
    liste: () => [].concat(alle(D.DIALOG, 7, { j: 0 }), alle(D.DIALOG, 7, { j: 1 })),
    bau(p) {
      const q = D.DIALOG[p.i].slice(p.j, p.j + 2), v = (p.i + p.j) % 2 === 0;
      return { art: 'satz', saetze: 2, auftrag: 'Schreib das Gespräch auf. Der Begleitsatz steht einmal vorn und einmal hinten.', vorlage: q.map(blase), voll: redeLoesung(q[0], v ? 'v' : 'h') + ' ' + redeLoesung(q[1], v ? 'h' : 'v'),
        tip: 'Prüfe jeden Satz einzeln: Steht der Begleitsatz vorn oder hinten? Davon hängen die Zeichen ab.', rule: 'Steht der Begleitsatz vorn, folgt ein Doppelpunkt. Steht er hinten, folgt nach der Rede ein Komma, und ein Punkt in der Rede fällt weg.', regeln: 4, wege: 1 };
    },
    spec(p) {
      const teile = D.DIALOG[p.i].slice(p.j, p.j + 2).map((r) => { const m = S.Sammler(); beitrag(m, r, { zeiten: ['pr', 'pt'] }); return m.fertig(); });
      return { teile, ausruf: false, ganz: (l) => { const s = l.map((u) => u.v && u.v.meta && u.v.meta.s); return s[0] && s[0] === s[1] ? { r: 'auftrag', text: `Der Begleitsatz steht zweimal ${s[0] === 'v' ? 'vorn' : 'hinten'}. Stell ihn einmal um.` } : null; } };
    },
  });

  /* Stufe 8: Rede in einem Erzählsatz finden */
  art('swrede', 'erzaehl', {
    liste: () => alle(D.ERZAEHL, 8),
    bau(p) {
      const [vor, rede, nach, tip] = D.ERZAEHL[p.i], roh = rede.replace(/[.,!?]/g, '');
      const start = vor ? `${vor} ${/^(Achtung|Hilfe)/.test(roh) ? roh : klein(roh)}` : `${roh} ${nach}`;
      return { art: 'satz', auftrag: 'Hier fehlen alle Zeichen. Setz sie ein und achte auf große Anfangsbuchstaben.', vorlage: [arbeit(start)], start, voll: vor ? `${vor}: „${rede}“` : `„${rede.replace(/\.$/, '')}“, ${nach}.`, tip,
        rule: vor ? 'Vor der Rede steht ein Doppelpunkt. Das erste Wort der Rede ist groß, ihr Satzzeichen steht im Rahmen.' : 'Die Rede endet vor dem Verb des Begleitsatzes. Danach folgt ein Komma, ganz am Ende ein Punkt.', regeln: 8, wege: 3, ohneWort: 1, laenge: vor ? 5 : 5 };
    },
    spec(p, t) {
      const [vor, rede, nach] = D.ERZAEHL[p.i], m = S.Sammler();
      m.auftrag(t.feld.start, 'Es fehlen noch alle Zeichen.');
      const ok = (x, note) => m.ok(x, note), ohneK = rede.replace(/,/g, '');
      const fast = (x) => m.auftrag(x, `Fast. Nach „${rede.split(',')[0]}“ steht ein Komma.`, { versehen: t.voll });
      const w = (vor || nach).split(' '), k = rede.slice(0, -1), r = rede.replace(/\.$/, '');
      if (vor) {
        redeVorn(m, vor, rede, ok);
        if (/^(Achtung|Hilfe|Halt|Stopp|Vorsicht|Hurra|Hallo),/.test(rede)) m.ok(`${vor}: „${rede.replace(/, (.)/, (q, c) => '! ' + c.toUpperCase())}“`);
        if (ohneK !== rede) redeVorn(m, vor, ohneK, fast);
        for (let i = 1; i < w.length; i++) { const a = w.slice(0, i).join(' '), b = w.slice(i).join(' '); [': ', ' ', ', '].forEach((z) => m.fehler(`${a}${z}„${b} ${rede}“`, 'zeichenumfang')); }
      } else {
        redeHinten(m, nach + '.', '', rede, ok);
        if (ohneK !== rede) redeHinten(m, nach + '.', '', ohneK, fast);
        for (let i = 1; i < w.length; i++) { const a = w.slice(0, i).join(' '), b = w.slice(i).join(' '); [r, k].forEach((x) => ['', ','].forEach((z) => { m.fehler(`„${x} ${a}“${z} ${b}.`, 'zeichenumfang'); m.fehler(`„${x}, ${a}“${z} ${b}.`, 'zeichenumfang'); })); }
      }
      return redeSpec(m);
    },
  });
  STUFEN.swrede = [null, ['zeichen'], ['zeichen'], ['blase'], ['blase'], ['blase'], ['bericht'], ['gespraech'], ['erzaehl']];

  /* =====================================================================
     swkurz – Sätze verändern
     ===================================================================== */
  const nochAlt = 'Das ist noch der alte Satz.';
  const DOPPELREST = 'Etwas steht noch doppelt da. Streich eine der beiden Stellen.';
  /** Hauptsatz-Fassungen in den Sammler, dazu die Fehlerfassung „Verb an dritter Stelle“ */
  function hauptsatz(m, c, o) {
    o.zeiten.forEach((z) => o.subs.forEach((sub) => {
      const w = { zeit: zeitVon(c, z), sub: [sub] };
      S.stelle(c, 'H', w).forEach((l) => (o.text ? m.auftrag(l, o.text) : m.ok(l, '', { anf: l[0].toLowerCase() })));
      if (!o.text) c.teile.forEach((x, i) => { if (FRONT.includes(x.typ)) x.alt.forEach((a) => { if (a !== '-') S.stelle(ohneTeil(c, i), 'S', w).forEach((l) => m.fehler([a].concat(l), 'verbzwei')); }); });
      // „Ben im Bett liest“ ist falsch, „die Kinder am Strand bauen“ dagegen ein richtiger Satz: nur Namen und Fürwörter
      if (!o.text && zeitVon(c, z) !== 'pf' && (Object.prototype.hasOwnProperty.call(D.NAMEN, sub) || /^(ich|du|er|es|wir|man)$/.test(sub))) c.teile.forEach((x, i) => { if ('tl'.includes(x.typ)) x.alt.forEach((a) => { if (a !== '-') S.stelle(ohneTeil(c, i), 'S', w).forEach((l) => m.fehler([l[0], a].concat(l.slice(1)), 'verbzwei', 'Das Verb steht zu weit hinten. Nur ein Satzteil darf davor stehen.')); }); });
    }));
  }
  const nurAlt = (c, j, k) => Object.assign({}, c, { teile: c.teile.map((x, i) => (i === j ? { typ: x.typ, alt: [x.alt[k]] } : x)) });

  /* Stufe 1: Doppeltes weglassen, der Satz steht im Feld */
  art('swkurz', 'eigenschaft', {
    liste: () => alle(D.DOPPELT_E, 1),
    bau(p) {
      const [n, vor, e, z] = D.DOPPELT_E[p.i], [ar, no] = n.split(' ');
      const start = `${cap(ar)} ${vor} ${no} ist ${e} und ${z}.`;
      return { art: 'satz', auftrag: 'Eine Angabe steht doppelt da. Streich sie einmal weg.', vorlage: [arbeit(start)], start, voll: `${cap(ar)} ${no} ist ${e} und ${z}.`, tip: 'Eine Eigenschaft steht zweimal da.', rule: `„${cap(vor)}“ und „${e}“ sagen dasselbe. Einmal reicht.`, regeln: 1, wege: 0, laenge: vor.length };
    },
    spec(p, t) {
      const [n, vor, e, z] = D.DOPPELT_E[p.i], [ar, no] = n.split(' '), m = S.Sammler(), A = cap(ar);
      ['ist', 'war'].forEach((v) => {
        m.ok(`${A} ${no} ${v} ${e} und ${z}.`); m.ok(`${A} ${no} ${v} ${z} und ${e}.`); m.ok(`${A} ${vor} ${no} ${v} ${z}.`); if (!z.includes(' ')) m.ok(`${A} ${z.replace(/([^e])e([lr])$/, (q, a, b) => (/[rl]e.$/.test(z) ? q : a + b))}e ${no} ${v} ${e}.`);
        m.auftrag(`${A} ${vor} ${no} ${v} ${z} und ${e}.`, DOPPELREST);
        m.auftrag(`${A} ${no} ${v} ${z}.`, `Jetzt fehlt „${e}“ ganz. Einmal soll es stehen bleiben.`);
        [`${A} ${no} ${v} ${e}.`, `${A} ${vor} ${no} ${v} ${e}.`].forEach((x) => m.auftrag(x, `Jetzt fehlt „${z}“. Streich nur, was doppelt ist.`));
        m.fehler(`${A} ${vor} ${no} ${v} und ${z}.`, 'satz', 'Das „und“ steht jetzt allein da. Es gehört auch weg.');
        m.fehler(`${A} ${vor} ${v} ${e} und ${z}.`, 'satz', `Jetzt fehlt „${no}“. Was ist ${e} und ${z}?`);
      });
      m.auftrag(t.feld.start, nochAlt);
      return fertig(m);
    },
  });
  art('swkurz', 'zeitangabe', {
    liste: () => alle(D.DOPPELT_Z, 1),
    bau(p) {
      const c = S.satz(D.DOPPELT_Z[p.i]), j = c.teile.findIndex((x) => x.alt.length > 1), [a, b] = c.teile[j].alt;
      const v = (x, l) => S.text([a].concat(S.stelle(x, 'V', { einfach: true, zeit: 'pt' })[0], l || []));
      const start = v(nurAlt(c, j, 1));
      return { art: 'satz', auftrag: 'Eine Angabe steht doppelt da. Streich sie einmal weg.', vorlage: [arbeit(start)], start, voll: v(ohneTeil(c, j)), tip: /zuerst|zuletzt|plötzlich|schließlich/.test(a) ? 'Zwei Stellen sagen dasselbe. Lies den Satz langsam.' : 'Zwei Stellen sagen dieselbe Zeit.', rule: `„${cap(a)}“ und „${b}“ sagen dasselbe. Einmal reicht.`, regeln: 1, wege: 0, laenge: b.length };
    },
    spec(p, t) {
      const c = S.satz(D.DOPPELT_Z[p.i]), j = c.teile.findIndex((x) => x.alt.length > 1), m = S.Sammler(), subs = beide(c).reverse();
      hauptsatz(m, c, { zeiten: ['pt', 'pr', 'pf'], subs });
      const [a, b] = c.teile[j].alt;
      ['pt', 'pr'].forEach((z) => subs.forEach((sub) => {
        [[0, b], [1, a]].forEach(([k, vorn]) => S.stelle(nurAlt(c, j, k), 'V', { zeit: z, sub: [sub] }).forEach((l) => m.auftrag([vorn].concat(l), DOPPELREST)));
        S.stelle(ohneTeil(c, j), 'H', { zeit: z, sub: [sub] }).forEach((l) => m.auftrag(l, 'Jetzt fehlt die Angabe ganz. Einmal soll sie stehen bleiben.'));
      }));
      m.auftrag(t.feld.start, nochAlt);
      return fertig(m);
    },
  });

  /* Stufe 2: auf das Nötigste kürzen */
  art('swkurz', 'kuerzen', {
    liste: () => alle(D.KUERZEN, 2),
    bau(p) {
      const [lang, kurz] = D.KUERZEN[p.i].map((x) => S.satz(x)), o = kurz.teile[0];
      return { art: 'satz', auftrag: 'Kürze den Satz, so weit es geht. Er muss ein richtiger Satz bleiben.', vorlage: [arbeit(schlicht(lang))], voll: schlicht(kurz), tip: o ? `Ein Teil muss bleiben, sonst fragt man: ${/Mannschaft|Schwimmer|Drachen|Maus/.test(schlicht(kurz)) ? 'Wen' : 'Was'} denn?` : kurz.sub.p > 2 ? 'Wer? Und was tun sie? Mehr nicht.' : 'Wer? Und was tut er oder sie? Mehr nicht.',
        rule: o ? `Bei „${kurz.inf}“ fragt man: Wen oder was? Deshalb bleibt „${o.alt[0]}“ stehen.` : 'Der kürzeste Satz besteht hier aus der Person oder Sache und dem Verb.', regeln: o ? 2 : 1, wege: 1 };
    },
    spec(p, t) {
      const [lang, kurz] = D.KUERZEN[p.i].map((x) => S.satz(x)), m = S.Sammler(), o = kurz.teile[0], z = ['pr', 'pt', 'pf'];
      z.forEach((y) => S.stelle(kurz, 'H', { zeit: y }).forEach((l) => m.ok(l)));
      const best = o && o.alt[0].replace(/^(sein|ihr)en /, 'den ').replace(/^(sein|ihr)e /, 'die ').replace(/^(sein|ihr) /, 'das ');
      if (o && best !== o.alt[0]) z.forEach((y) => S.stelle(Object.assign({}, kurz, { teile: [{ typ: 'o', alt: [best] }] }), 'H', { zeit: y }).forEach((l) => m.ok(l)));
      falscheForm(m, kurz, 'pr');
      m.auftrag(t.vorlage[0].t, nochAlt);
      const lo = o && lang.teile.find((x) => x.typ === o.typ), frei = lang.teile.filter((x) => x !== lo);
      const objekte = o ? [o, lo] : [null];
      [lang.sub, kurz.sub].forEach((sub) => objekte.forEach((ob) => reihe(1 << frei.length, (k) => k).forEach((k) => {
        const c = { sub, inf: lang.inf, teile: frei.filter((x, i) => k & (1 << i)).concat(ob || []) };
        ['pr', 'pt'].forEach((y) => S.stelle(c, 'H', { zeit: y }).forEach((l) => m.auftrag(l, 'Der Satz ist in Ordnung. Es geht noch kürzer.')));
      })));
      if (kurz.sub.pr) ['pr', 'pt'].forEach((y) => S.stelle(kurz, 'H', { zeit: y, sub: [kurz.sub.pr] }).forEach((l) => m.auftrag(l, 'Sehr kurz. Man weiß aber nicht mehr, wer gemeint ist.')));
      if (o) ['pr', 'pt'].forEach((y) => [lang.sub, kurz.sub].forEach((sub) => S.stelle({ sub, inf: lang.inf, teile: [] }, 'S', { zeit: y }).forEach((l) => m.auftrag(l, 'Da fragt man: Wen oder was? Dieser Teil muss bleiben.'))));
      [lang.sub.n, kurz.sub.n].forEach((n) => { m.fehler(cap(n) + '.', 'satz', 'Jetzt fehlt das Verb. Was geschieht?'); if (o) [o.alt[0], lo.alt[0]].forEach((x) => m.fehler(`${cap(n)} ${x}.`, 'satz', 'Jetzt fehlt das Verb. Was geschieht?')); });
      return fertig(m);
    },
  });

  /* Stufe 3: erweitern */
  art('swkurz', 'erweitern', {
    liste: () => alle(D.ERWEITERN, 3),
    bau(p) {
      const c = S.satz(D.ERWEITERN[p.i]);
      return { art: 'satz', auftrag: 'Bau die beiden Angaben in den Satz ein.', vorlage: [arbeit(schlicht(Object.assign({}, c, { teile: [] })))].concat(c.teile.map((x) => ({ t: x.alt[0], a: 'stich' }))), voll: schlicht(c), tip: 'Das Verb bleibt an zweiter Stelle.', rule: 'Du kannst die Angaben verschieben, auch ganz nach vorn. Das gebeugte Verb bleibt immer an zweiter Stelle.', regeln: 1, wege: 2 };
    },
    spec(p, t) {
      const c = S.satz(D.ERWEITERN[p.i]), m = S.Sammler();
      hauptsatz(m, c, { zeiten: ZEITEN, subs: beide(c) });
      falscheForm(m, c, 'pr');
      m.auftrag(t.vorlage[0].t, 'Bau noch beide Angaben ein.');
      c.teile.forEach((x, i) => hauptsatz(m, ohneTeil(c, i), { zeiten: ['pr', 'pt'], subs: beide(c), text: `Es fehlt noch „${x.alt[0]}“.` }));
      return fertig(m);
    },
  });

  /* Stufe 4: gleiche Teile zusammenziehen */
  const auswahl3 = (l, w) => l.filter((x, i) => i !== w);
  const klein2 = (s) => (/^(Der|Die|Das|Er|Sie|Es|Wir) ?/.test(s) ? klein(s) : s);
  const perm3 = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]];
  const LISTEN = { o: D.LISTE_O, v: D.LISTE_V, s: D.LISTE_S };
  function listenTeile(p) {
    const r = LISTEN[p.c][p.i];
    if (p.c === 'o') { const c = S.satz(r[0] + ' | ' + r[1]), v = (z) => S.form(r[1], c.sub.p, z); return { c, n: auswahl3(r[2], p.w), vor: (z) => [].concat(...beide(c).reverse().map((s) => v(z).map((f) => cap(s) + ' ' + f))), nach: () => [''], subs: true }; }
    if (p.c === 'v') { const l = auswahl3(r[1], p.w).map((x) => S.satz(r[0] + ' | ' + x)); return { c: l[0], n: l, vor: () => beide(l[0]).reverse().map(cap), nach: () => [''] }; }
    const x = r[1].split('|').map((y) => y.trim()), e = x[1].slice(2);
    return { c: null, n: auswahl3(r[0], p.w), vor: () => [''], nach: (z) => S.form(x[0], 5, z).map((f) => f + ' ' + e), einzeln: (z) => S.form(x[0], 2, z).map((f) => f + ' ' + e), rest: r[1] };
  }
  art('swkurz', 'liste', {
    liste: () => [].concat(...['o', 'v', 's'].map((c) => [].concat(alle(LISTEN[c], 4, { c, w: 3 }), alle(LISTEN[c], 4, { c, w: 0 })))),
    bau(p) {
      const l = listenTeile(p), r = LISTEN[p.c][p.i];
      const saetze = p.c === 'o' ? l.n.map((x) => `${l.vor('pr')[0]} ${x}.`) : p.c === 'v' ? l.n.map((x) => schlicht(x)) : l.n.map((x) => schlicht(x + ' | ' + r[1]));
      const glied = p.c === 'v' ? l.n.map((x) => S.stelle(x, 'E', { einfach: true })[0].join(' ')) : l.n;
      const voll = cap(`${l.vor('pr')[0]} ${glied[0]}, ${glied[1]} und ${glied[2]} ${l.nach('pr')[0]}`.trim()) + '.';
      return { art: 'satz', auftrag: 'Mach aus den drei Sätzen einen einzigen kurzen Satz.', vorlage: saetze.map(arbeit), voll, tip: p.c === 's' ? 'Was bleibt gleich? Und passt das Verb zu mehreren?' : 'Was bleibt gleich? Das schreibst du nur einmal.',
        rule: 'In einer Aufzählung steht zwischen den Teilen ein Komma, vor „und“ aber keines.' + (p.c === 's' ? ' Weil es nun mehrere sind, steht das Verb in der Mehrzahl.' : ''), regeln: p.c === 's' ? 4 : 3, wege: 1 };
    },
    spec(p) {
      const l = listenTeile(p), m = S.Sammler();
      ['pr', 'pt'].forEach((z) => {
        const g = p.c === 'v' ? l.n.map((x) => S.stelle(x, 'E', { einfach: true, zeit: z })[0].join(' ')) : l.n;
        const satz = (v, x, n) => cap(`${v} ${x} ${n}`.trim()) + '.';
        perm3.forEach(([a, b, c]) => l.vor(z).forEach((v) => l.nach(z).forEach((n) => {
          m.ok(satz(v, `${g[a]}, ${g[b]} und ${g[c]}`, n)); m.ok(satz(v, `${g[a]}, ${g[b]} sowie ${g[c]}`, n));
          if (p.c === 'o') { const i = v.lastIndexOf(' '), s0 = v.slice(0, i), f = v.slice(i + 1); m.ok(satz('', `${g[a]}, ${g[b]} und ${g[c]}`, `${f} ${klein2(s0)}`)); } // Geige, Klavier und Flöte spielt Anna.
          if (l.einzeln) { const [f, ...ort] = n.split(' '); m.ok(satz('', `${ort.join(' ')} ${f}`, `${g[a]}, ${g[b]} und ${g[c]}`)); }
          m.fehler(satz(v, `${g[a]} ${g[b]} und ${g[c]}`, n), 'kommaliste');
          m.fehler(satz(v, `${g[a]} ${g[b]} ${g[c]}`, n), 'kommaliste');
          m.fehler(satz(v, `${g[a]}, ${g[b]}, und ${g[c]}`, n), 'kommazuviel', 'und');
          m.fehler(satz(v, `${g[a]} ${g[b]}, und ${g[c]}`, n), 'kommazuviel', 'und');
          m.auftrag(satz(v, `${g[a]} und ${g[b]} und ${g[c]}`, n), 'Das ist möglich, klingt aber lang. Ein „und“ reicht, dazu ein Komma.');
          m.auftrag(satz(v, `${g[a]}, ${g[b]}, ${g[c]}`, n), 'Fast. Vor den letzten Teil gehört noch ein „und“.');
        })));
        if (l.einzeln) l.einzeln(z).forEach((n) => perm3.forEach(([a, b, c]) => m.fehler(satz('', `${g[a]}, ${g[b]} und ${g[c]}`, n), 'form', 'Es sind mehrere. Das Verb muss in der Mehrzahl stehen.')));
      });
      return fertig(m);
    },
  });

  /* Stufe 5: Wiederholung durch Fürwörter ersetzen */
  const artikelVon = (c) => ({ er: 'der', sie: 'die', es: 'das' }[c.sub.pr.split('/')[0]]);
  art('swkurz', 'fuerwort', {
    liste: () => alle(D.FUERWORT, 5),
    bau(p) {
      const [vor, z] = D.FUERWORT[p.i], c = S.satz(z), j = c.teile.findIndex((x) => x.alt.length > 1), name = Object.prototype.hasOwnProperty.call(D.NAMEN, c.sub.n);
      const pr = c.sub.pr.split('/')[0], alt = j < 0 ? '' : c.teile[j].alt[0];
      return { art: 'satz', auftrag: j < 0 ? 'Schreib den zweiten Satz neu. Ersetze die Wiederholung durch ein Fürwort.' : 'Schreib den zweiten Satz neu. Ersetze zwei Wiederholungen durch Fürwörter.', vorlage: [fest(vor), arbeit(schlicht(j < 0 ? c : nurAlt(c, j, 0)))], voll: schlicht(j < 0 ? c : nurAlt(c, j, 1), { sub: [pr] }),
        tip: j < 0 ? `${cap(c.sub.n)}. Welches kurze Wort passt zu ${name ? 'diesem Namen' : `„${artikelVon(c)}“`}?` : `Zwei Wörter wiederholen sich. ${cap(c.sub.n)} und …?`,
        rule: j < 0 ? `Für „${c.sub.n}“ steht „${c.sub.pr.replace('/', '“ oder „')}“.` : `Für „${c.sub.n}“ steht „${pr}“, für „${alt}“ steht „${c.teile[j].alt[1]}“.`, regeln: j < 0 ? 4 : 5, wege: 2 };
    },
    spec(p, t) {
      const c = S.satz(D.FUERWORT[p.i][1]), m = S.Sammler(), j = c.teile.findIndex((x) => x.alt.length > 1), prs = c.sub.pr.split('/'), z = ZEITEN;
      const ziel = j < 0 ? c : nurAlt(c, j, 1);
      hauptsatz(m, ziel, { zeiten: z, subs: prs });
      falscheForm(m, ziel, 'pr', prs);
      ['pr', 'pt'].forEach((y) => prs.forEach((s) => S.stelle(ziel, 'V', { zeit: y, sub: [s] }).forEach((l) => uniq(D.WEITER.concat('Dann')).forEach((a) => m.ok([a].concat(l))))));
      m.auftrag(t.vorlage[1].t, 'Das ist noch der alte Satz. Such, was sich wiederholt.');
      if (j >= 0) { hauptsatz(m, nurAlt(c, j, 0), { zeiten: z, subs: prs, text: 'Ein Fürwort steht schon da. Es wiederholt sich noch etwas.' }); hauptsatz(m, ziel, { zeiten: z, subs: [c.sub.n], text: 'Ein Fürwort steht schon da. Es wiederholt sich noch etwas.' }); } else hauptsatz(m, c, { zeiten: z, subs: [c.sub.n], text: 'Es wiederholt sich noch etwas aus dem ersten Satz.' });
      const falschS = ['er', 'sie', 'es'].filter((x) => !prs.includes(x)), info = (x, n) => `„${cap(x)}“ passt nicht zu „${n}“. Achte auf den Begleiter oder den Namen.`;
      ['pr', 'pt'].forEach((y) => {
        falschS.forEach((x) => { S.stelle(ziel, 'H', { zeit: y, sub: [x] }).forEach((l) => m.fehler(l, 'fuerwort', info(x, c.sub.n))); if (j >= 0) S.stelle(nurAlt(c, j, 0), 'H', { zeit: y, sub: [x] }).forEach((l) => m.fehler(l, 'fuerwort', info(x, c.sub.n))); });
        if (j >= 0) { const [nomen, gut] = c.teile[j].alt; ['ihn', 'sie', 'es', 'er', 'ihm'].filter((x) => x !== gut).forEach((x) => { const f = Object.assign({}, c, { teile: c.teile.map((q, i) => (i === j ? { typ: 'p', alt: [x] } : q)) }); prs.concat(falschS).forEach((s) => S.stelle(f, 'S', { zeit: y, sub: [s] }).forEach((l) => m.fehler(l, 'fuerwort', info(x, nomen)))); }); }
      });
      return fertig(m);
    },
  });

  /* Stufe 6: „und dann“-Kette in einzelne Sätze */
  const kette = (p) => { const r = D.KETTE[p.i]; let vor = null; return r.map((x) => { vor = S.satz(x, vor); return vor; }); };
  /** „Der Ball flog weg. Er suchte ihn.“ – Wer? Dann steht der Name. */
  const zweideutig = (a, b) => a.sub.n !== b.sub.n && a.sub.pr === b.sub.pr;
  const frei = (c) => (c.sub.kurz || !c.sub.pr ? [c.sub.n] : [c.sub.n, c.sub.pr]);
  art('swkurz', 'kette', {
    liste: () => alle(D.KETTE, 6),
    bau(p) {
      const c = kette(p), schon = (j) => c.slice(0, j).some((x) => x.sub.n === c[j].sub.n) || c[j].sub.link;
      const n = (j) => (schon(j) && c[j].sub.pr && !zweideutig(c[j - 1], c[j]) ? c[j].sub.pr : c[j].sub.n);
      const v = c.map((x, j) => (j ? 'und dann ' + S.stelle(x, 'V', { einfach: true, zeit: 'pt', sub: [n(j)] })[0].join(' ') : S.stelle(x, 'S', { einfach: true, zeit: 'pt' })[0].join(' ')));
      return { art: 'satz', saetze: 3, auftrag: 'Mach aus der langen Kette drei Sätze, ohne „und dann“.', vorlage: [arbeit(cap(v.join(' ')) + '.')], voll: c.map((x, j) => schlicht(x, { zeit: 'pt', sub: [n(j)] })).join(' '), tip: 'Jedes „und dann“ kann ein Punkt werden.',
        rule: 'Kurze Sätze machen die Geschichte klarer. Beginnt ein Satz mit „Da“ oder „Plötzlich“, folgt sofort das Verb.', regeln: 3, wege: 3 };
    },
    spec(p, t) {
      const adv = uniq(D.WEITER.concat(D.UEBERRASCHUNG, D.SCHLUSS, ['Dann', 'Dort', 'Schnell', 'Deshalb', 'Darum', 'Deswegen', 'Daher', 'Also', 'Trotzdem', 'Unterwegs', 'Leider', 'Zum Glück', 'Bald', 'Gleich', 'Da']));
      const c = kette(p), text = '„Und dann“ steht noch da. Fang den Satz anders an.';
      const teile = c.map((x, j) => {
        const m = S.Sammler();
        hauptsatz(m, x, { zeiten: ['pt', 'pf'], subs: frei(x) });
        if (j) ['pt', 'pf'].forEach((z) => frei(x).forEach((s) => { const w = { zeit: zeitVon(x, z), sub: [s] }, V = S.stelle(x, 'V', w), N = S.stelle(x, 'S', w); adv.forEach((a) => { V.forEach((l) => m.ok([a].concat(l), '', { anf: a.toLowerCase() })); N.forEach((l) => m.fehler([a].concat(l), 'verbzwei')); }); V.forEach((l) => m.auftrag(['Und dann'].concat(l), text)); }));
        else if (x.sub.pr) hauptsatz(m, x, { zeiten: ['pt'], subs: [x.sub.pr] });
        return m.fertig();
      });
      return { teile, anders: (n) => (/und dann/i.test(n) ? { r: 'auftrag', text } : S.weich(n) === S.weich(t.vorlage[0].t) ? { r: 'auftrag', text } : null) };
    },
  });

  /* Stufe 7: für einen Bericht Gefühle und Meinungen weglassen */
  function berichtTeile(p) {
    const [z, gefuehl] = D.BERICHTKURZ[p.i], i = z.indexOf('|'), subs = z.slice(0, i).trim().split('~'), rest = z.slice(i);
    const c = S.satz(subs[0] + ' ' + rest), bunt = S.satz(subs[subs.length - 1] + ' ' + rest);
    const kurz = (x, k) => Object.assign({}, x, { teile: x.teile.map((y) => ({ typ: y.typ, alt: [y.alt[y.typ === 't' ? 0 : Math.min(k, y.alt.length - 1)]] })) });
    return { klar: kurz(c, 0), bunt: kurz(bunt, 1), gefuehl };
  }
  art('swkurz', 'bericht', {
    liste: () => alle(D.BERICHTKURZ, 7),
    bau(p) {
      const { klar, bunt, gefuehl } = berichtTeile(p), j = klar.teile.findIndex((x) => x.typ === 't');
      const s = (c, g) => { const V = S.stelle(ohneTeil(c, j), 'V', { einfach: true, zeit: 'pt' })[0], k = c.sub.p === 3 ? 2 : V.indexOf(c.sub.n) + 1; if (g) V.splice(k, 0, g); return S.text([c.teile[j].alt[0]].concat(V)); };
      return { art: 'satz', auftrag: 'Schreib den Satz für einen Bericht. Lass weg, was jemand fühlt oder meint.', vorlage: [arbeit(s(bunt, gefuehl))], voll: s(klar), tip: 'Ein Bericht sagt nur, was war. Welche Wörter sagen, wie jemand es findet?',
        rule: 'Ein Bericht nennt nur Tatsachen: wann, wo, wer, was. Gefühle und Meinungen stehen nicht darin.', regeln: 5, wege: 3, ohneWort: 1 };
    },
    spec(p, t) {
      const { klar, bunt, gefuehl } = berichtTeile(p), m = S.Sammler();
      hauptsatz(m, klar, { zeiten: ['pt', 'pf'], subs: [klar.sub.n] });
      if (klar.sub.pr) hauptsatz(m, klar, { zeiten: ['pt'], subs: [klar.sub.pr], text: 'Im Bericht muss klar sein, wer oder was gemeint ist. Nenn es beim Namen.' });
      m.auftrag(t.vorlage[0].t, 'Das ist noch der alte Satz. Such die Wörter für Gefühl und Meinung.');
      const mitG = (c) => Object.assign({}, c, { teile: [{ typ: 't', alt: [gefuehl], nr: 0 }].concat(c.teile) });
      const noch = (c, w) => S.stelle(c, 'H', { zeit: 'pt' }).forEach((l) => m.auftrag(l, `„${cap(w)}“ sagt, wie jemand es findet. Das gehört nicht in den Bericht.`));
      noch(mitG(klar), gefuehl);
      const wort = (() => { const a = [klar.sub.n].concat(klar.teile.map((x) => x.alt.join(' '))).join(' ').split(' '), b = [bunt.sub.n].concat(bunt.teile.map((x) => x.alt[0])).join(' ').split(' '); return b.filter((x) => !a.includes(x)).join(' '); })();
      if (wort) { noch(bunt, wort); noch(mitG(bunt), wort); }
      if (/^[^ ]+ [^ ]+$/.test(wort)) { const [a, b] = wort.split(' '), ohne = (w) => w.replace(a + ' ', ''); const halb = { sub: Object.assign({}, bunt.sub, { n: ohne(bunt.sub.n) }), inf: bunt.inf, teile: bunt.teile.map((x) => ({ typ: x.typ, alt: [ohne(x.alt[0])] })) }; noch(halb, b); noch(mitG(halb), b); }
      falscheForm(m, klar, 'pt');
      klar.teile.forEach((x, i) => { if ('tl'.includes(x.typ)) S.stelle(ohneTeil(klar, i), 'H', { zeit: 'pt' }).forEach((l) => m.auftrag(l, `Es fehlt „${x.alt[0]}“. Das ist eine Tatsache und gehört in den Bericht.`)); });
      return fertig(m);
    },
  });

  /** Zwei Schritte mit „und“ in einem Satz: teilen, die Zeitangabe nach vorn holen und jeden Teil für sich prüfen */
  const verbunden = (teile, adv, subs, dann) => (n, stueck) => {
    if (stueck.length !== 1) return null;
    const i = n.search(/,? und /);
    if (i < 0) return null;
    const a = n.slice(0, i) + '.', b = n.slice(i).replace(/^,? und /, ''), moeglich = [b];
    adv.forEach((x) => { const w = ' ' + klein(x) + ' ', j = b.indexOf(w); if (j > 0 && !b.slice(0, j).includes(' ')) subs.forEach((s) => moeglich.push(`${x} ${b.slice(0, j)} ${s} ${b.slice(j + w.length)}`)); });
    return moeglich.some((x) => S.stimmt(teile, [a, cap(x)])) ? dann(n) : null;
  };

  /* Stufe 8: Ich-Text in eine Anleitung mit „man“ */
  const SCHRITTE = [[0, 1], [1, 2], [0, 2]];
  /** „Wasser einfüllen, Eier abschrecken“: Bei Eiern und Zwiebel ergibt es ohne den mittleren Schritt keinen Sinn */
  const OHNEMITTE = (j) => (r, i) => j < 2 || (i !== 1 && i !== 3);
  const anleitung = (p, wer) => { const r = D.ANLEITUNG[p.i]; return SCHRITTE[p.j].map((k) => { const c = S.satz(wer + ' | ' + r[1 + k]); if (p.j === 2) c.teile.forEach((x) => { x.alt = x.alt.slice(-1); }); return c; }); }; // ohne den Schritt davor weiß niemand, was „sie“ meint
  const MAN = 'Guter Satz. In dieser Anleitung soll aber „man“ stehen.';
  art('swkurz', 'man', {
    liste: () => [0, 1, 2].reduce((l, j) => l.concat(alle(D.ANLEITUNG, 8, { j }, OHNEMITTE(j))), []),
    bau(p) {
      const W = p.i % 2 ? ['zuerst', 'dann'] : ['', 'danach'];
      const s = (wer) => anleitung(p, wer).map((c, k) => S.text((W[k] ? [W[k]] : []).concat(S.stelle(c, W[k] ? 'V' : 'S', { einfach: true, fuer: 'wie' })[0])));
      const v = s('ich');
      return { art: 'satz', saetze: 2, auftrag: 'Mach daraus eine Anleitung. Ersetze „ich“ durch „man“.', vorlage: [arbeit(v[0]), arbeit(v[1])], voll: s('man').join(' '), tip: '„Man“ verlangt dieselbe Verbform wie „er“.', rule: `Nach „man“ steht die Form wie bei „er“: „man ${S.form(anleitung(p, 'man')[0].inf, 2)[0]}“. Nach „Danach“ oder „Dann“ kommt zuerst das Verb.`, regeln: 5, wege: 3 };
    },
    spec(p) {
      const adv = uniq(D.WEITER.concat(D.ENDE, 'Dann', 'Jetzt', 'Nun'));
      const teile = SCHRITTE[p.j].map((q, k) => {
        const m = S.Sammler(), c = anleitung(p, 'man')[k], w = { sub: ['man'] };
        const A = k ? adv : D.BEGINN.concat(p.j === 1 ? adv : []);
        hauptsatz(m, c, { zeiten: ['pr'], subs: ['man'] });
        S.stelle(c, 'V', w).forEach((l) => A.forEach((a) => m.ok([a].concat(l))));
        S.stelle(c, 'S', w).forEach((l) => A.forEach((a) => m.fehler([a].concat(l), 'verbzwei')));
        A.forEach((a) => S.stelle(mitTeil(c, 't', klein(a)), 'S', w).forEach((l) => m.ok(l)));
        S.fehlformen(c.inf, 2, 'pr').concat(S.form(c.inf, 0)).filter((f) => !S.form(c.inf, 2).includes(f)).forEach((f) => { const fo = Object.assign({ formen: [{ v: f, e: S.verb(c.inf).pre || '' }] }, w), i = `„Man ${f}“ stimmt nicht. Nimm die Form, die zu „er“ passt.`; S.stelle(c, 'S', fo).forEach((l) => m.fehler(l, 'form', i)); S.stelle(c, 'V', fo).forEach((l) => A.forEach((a) => m.fehler([a].concat(l), 'form', i))); });
        S.stelle(c, 'V', { sub: ['er'] }).forEach((l) => A.forEach((a) => m.fehler([a].concat(l), 'fuerwort', '„Man“ bleibt „man“. Es wird nicht durch „er“ ersetzt.')));
        ['ich', 'wir', 'du'].forEach((x) => { const d = Object.assign({}, c, { sub: S.subjekt(x) }); S.stelle(d, 'S', {}).forEach((l) => m.auftrag(l, MAN)); S.stelle(d, 'V', {}).forEach((l) => A.forEach((a) => m.auftrag([a].concat(l), MAN))); });
        return m.fertig();
      });
      return { teile, anders: verbunden(teile, adv, ['man'], (n) => ({ r: 'ok', text: 'Richtig.', note: '', soll: n })) };
    },
  });
  STUFEN.swkurz = [null, ['eigenschaft', 'zeitangabe'], ['kuerzen'], ['erweitern'], ['liste'], ['fuerwort'], ['kette'], ['bericht'], ['man']];

  /* =====================================================================
     swstich – Stichpunkte zu Sätzen
     ===================================================================== */
  const BEGLEITER = /^(den|einen|dem|einem|die|eine|der|einer|das|ein|seinen|ihren|seinem|ihrem|seine|ihre|ihr|sein|seiner|ihrer) (?=[A-ZÄÖÜ])/;
  const ENDUNG = { den: 'en', einen: 'en', dem: 'em', einem: 'em', die: 'e', eine: 'e', das: '', ein: '' };
  const nackt = (t) => t.replace(BEGLEITER, '');
  /** Stichwort-Satz: weitere Begleiter erlauben (seinen Ball, ihren Brief); fehlend = Fassungen ohne den nötigen Begleiter */
  function mitBegleitern(c) {
    const eig = c.sub.pr === 'sie' ? 'ihr' : c.sub.pr === 'er' || c.sub.pr === 'es' ? 'sein' : '';
    const fehlend = [];
    const teile = c.teile.map((x, i) => {
      if (!'oid'.includes(x.typ)) return x;
      const alt = x.alt.slice(), m = BEGLEITER.exec(alt[0]);
      if (m && eig && ENDUNG[m[1]] != null) alt.push(eig + ENDUNG[m[1]] + ' ' + nackt(alt[0]));
      if (m && !alt.includes(nackt(alt[0]))) fehlend.push([i, nackt(alt[0])]);
      return { typ: x.typ, alt: uniq(alt) };
    });
    return { c: Object.assign({}, c, { teile }), fehlend };
  }
  /** Verb als Stichwort: „stehen bleiben“, „sich verletzen“ */
  const stichVerb = (c) => c.inf;
  function ohneBegleiter(m, b, zeiten) {
    b.fehlend.forEach(([i, n]) => zeiten.forEach((z) => S.stelle(Object.assign({}, b.c, { teile: b.c.teile.map((x, j) => (j === i ? { typ: x.typ, alt: [n] } : x)) }), 'H', { zeit: z }).forEach((l) => m.fehler(l, 'artikel', n))));
  }
  /** „schreibt ein Brief“ statt „einen Brief“ */
  function falscherFall(m, b) {
    b.c.teile.forEach((x, i) => { const en = 'oi'.includes(x.typ) && x.alt.find((a) => a.startsWith('einen ')); if (en) ['ein ', 'der '].forEach((w) => ['pr', 'pt'].forEach((z) => S.stelle(Object.assign({}, b.c, { teile: b.c.teile.map((y, j) => (j === i ? { typ: y.typ, alt: [w + nackt(en)] } : y)) }), 'H', { zeit: z }).forEach((l) => m.fehler(l, 'fall', en)))); });
  }
  function falscheForm(m, c, zeit, subs, vorn) {
    S.fehlformen(c.inf, c.sub.p, zeit).forEach((f) => {
      const o = { formen: [{ v: f, e: S.verb(c.inf).pre || '' }], sub: subs || [c.sub.n] }, i = zeit === 'pt' ? `„${cap(f)}“ gibt es so nicht. Das Verb „${c.inf}“ ändert in der Vergangenheit seinen Stamm.` : c.sub.p === 2 ? 'Es ist nur eine Person oder Sache. Wie heißt die Form bei „er“, „sie“ oder „es“?' : '';
      S.stelle(c, vorn ? 'V' : 'H', o).forEach((l) => (vorn ? vorn.forEach((a) => m.fehler([a].concat(l), 'form', i)) : m.fehler(l, 'form', i)));
    });
  }
  const erForm = (c) => `Zu „${c.sub.n}“ gehört „${verbVon(c)}“. Die Grundform „${c.inf}“ passt nur zu mehreren.`;

  /* Stufe 1: drei Stichwörter, der Anfang steht im Feld */
  art('swstich', 'drei', {
    liste: () => alle(D.STICH1, 1),
    bau(p) {
      const c = S.satz(D.STICH1[p.i]), voll = schlicht(c);
      return { art: 'satz', auftrag: 'Mach aus den Stichwörtern einen Satz.', vorlage: [{ t: [c.sub.n].concat(c.teile.map((x) => nackt(x.alt[0])), c.inf).join(' · '), a: 'stich' }], start: c.sub.n + ' ', voll, tip: `${c.sub.n} tut es allein. Wie heißt die Form?`, rule: erForm(c), regeln: 1, wege: 0 };
    },
    spec(p) {
      const b = mitBegleitern(S.satz(D.STICH1[p.i])), m = S.Sammler();
      hauptsatz(m, b.c, { zeiten: ZEITEN, subs: [b.c.sub.n] });
      ohneBegleiter(m, b, ['pr', 'pt']); falscherFall(m, b); falscheForm(m, b.c, 'pr'); falscheForm(m, b.c, 'pt');
      return fertig(m);
    },
  });
  /* Stufe 2: dazu Ort oder Zeit */
  art('swstich', 'ortzeit', {
    liste: () => alle(D.STICH2, 2),
    bau(p) {
      const c = S.satz(D.STICH2[p.i]);
      return { art: 'satz', auftrag: 'Mach aus den Stichwörtern einen Satz.', vorlage: [{ t: [c.sub.n].concat(c.teile.map((x) => ('oid'.includes(x.typ) ? nackt(x.alt[0]) : x.alt[0])), c.inf).join(' · '), a: 'stich' }], voll: schlicht(c), tip: p.i % 2 ? 'Achte auf die Verbform bei „er“ und „sie“.' : 'Das Verb gehört an die zweite Stelle.', rule: erForm(c) + ' Das Verb steht an zweiter Stelle, auch wenn Zeit oder Ort vorn stehen.', regeln: 1, wege: 1 };
    },
    spec(p) {
      const b = mitBegleitern(S.satz(D.STICH2[p.i])), m = S.Sammler();
      hauptsatz(m, b.c, { zeiten: ZEITEN, subs: [b.c.sub.n] });
      b.c.teile.forEach((x, i) => hauptsatz(m, ohneTeil(b.c, i), { zeiten: ['pr', 'pt'], subs: [b.c.sub.n], text: `Es fehlt noch „${'oid'.includes(x.typ) ? nackt(x.alt[0]) : x.alt[0]}“.` }));
      ohneBegleiter(m, b, ['pr', 'pt']); falscherFall(m, b); falscheForm(m, b.c, 'pr'); falscheForm(m, b.c, 'pt');
      return fertig(m);
    },
  });

  /* Stufe 3 und 4: Vergangenheit */
  const VORBEI = 'Guter Satz. Es ist aber schon vorbei. Setz das Verb in die Vergangenheit.';
  const zeitVorn = (c) => { const j = c.teile.findIndex((x) => x.typ === 't'); return S.text([c.teile[j].alt[0]].concat(S.stelle(ohneTeil(c, j), 'V', { einfach: true, zeit: 'pt' })[0])); };
  function vorbei(m, c, frage) {
    hauptsatz(m, c, { zeiten: ['pt', 'pf'], subs: [c.sub.n].concat(/^Familie /.test(c.sub.n) ? 'die ' + c.sub.n : []) });
    if (c.teile.some((x) => x.typ === 'r') && c.teile.some((x) => x.typ === 'l')) hauptsatz(m, Object.assign({}, c, { teile: c.teile.map((x) => (x.typ === 'r' ? { typ: 'i', alt: x.alt } : x)) }), { zeiten: ['pt', 'pf'], subs: [c.sub.n] }); // „fiel vom Klettergerüst auf dem Pausenhof“, wie die Stichpunkte stehen
    hauptsatz(m, c, { zeiten: ['pr'], subs: [c.sub.n], text: VORBEI });
    if (c.sub.pr && !c.sub.kurz) hauptsatz(m, c, { zeiten: ['pt'], subs: [c.sub.pr], text: `Nenn die Person oder Sache genau: „${c.sub.n}“.` });
    c.teile.forEach((x, i) => { if (x.alt[0] !== 'sich' && x.typ !== 'x') hauptsatz(m, ohneTeil(c, i), { zeiten: ['pt', 'pf'], subs: [c.sub.n], text: frage(x) }); });
    falscheForm(m, c, 'pt');
  }
  art('swstich', 'vergangen', {
    liste: () => alle(D.STICH3, 3),
    bau(p) {
      const c = S.satz(D.STICH3[p.i]), j = c.teile.findIndex((x) => x.typ === 't'), x = c.teile.find((y) => y.typ === 'x');
      return { art: 'satz', auftrag: 'Mach aus den Stichwörtern einen Satz. Es ist schon vorbei.', vorlage: [{ t: [c.teile[j].alt[0], c.sub.n].concat(c.teile.filter((y, i) => i !== j && y !== x).map((y) => y.alt[0]), (x ? x.alt[0] + ' ' : '') + c.inf).join(' · '), a: 'stich' }], voll: zeitVorn(c), tip: 'Erst das Verb in die Vergangenheit setzen, dann den Satz bauen.',
        rule: `Die Vergangenheit von „${c.inf}“ heißt „${verbVon(c, 'pt')}“ oder „${verbVon(c, 'pf')}“.`, regeln: 2, wege: 1 };
    },
    spec(p) { const m = S.Sammler(), c = S.satz(D.STICH3[p.i]); m.ok(zeitVorn(c)); vorbei(m, c, (x) => `Es fehlt noch „${x.alt[0]}“.`); return fertig(m); },
  });
  const wasTeil = (c) => c.teile.filter((x) => !'tl'.includes(x.typ)).map((x) => x.alt[0]).concat(c.inf).join(' ');
  art('swstich', 'wfragen', {
    liste: () => alle(D.WFRAGEN, 4),
    bau(p) {
      const c = S.satz(D.WFRAGEN[p.i]), t = c.teile.find((x) => x.typ === 't').alt[0], l = c.teile.find((x) => x.typ === 'l').alt[0];
      return { art: 'satz', auftrag: 'Schreib daraus einen Satz für einen Bericht. Es ist schon vorbei.', vorlage: [['Wann', t], ['Wer', c.sub.n], ['Was', wasTeil(c)], ['Wo', l]].map(([w, x]) => ({ t: `${w}: ${x}`, a: 'stich' })), voll: zeitVorn(c), tip: 'Fang mit dem Wann an. Dann das Verb.',
        rule: `Ein Berichtssatz sagt: wann, wer, was, wo. Er steht in der Vergangenheit: „${verbVon(c, 'pt')}“. Das Verb steht an zweiter Stelle.`, regeln: 3, wege: 2 };
    },
    spec(p) { const m = S.Sammler(), c = S.satz(D.WFRAGEN[p.i]); m.ok(zeitVorn(c)); vorbei(m, c, (x) => (x.typ === 't' ? 'Wann ist es passiert? Das fehlt noch.' : x.typ === 'l' ? 'Wo ist es passiert? Das fehlt noch.' : `Es fehlt noch „${x.alt[0]}“.`)); return fertig(m); },
  });

  /* Stufe 5: Anleitung in zwei Schritten */
  const stoff = (n) => D.STOFF.includes(n), mehrzahl = (n) => D.MEHRZAHL.includes(n);
  /** In Anleitungen: der Topf oder ein Topf, die Eier oder Eier, Wasser oder das Wasser */
  function schrittTeile(c) {
    const fehlend = [];
    const teile = c.teile.map((x, i) => {
      if (!'oi'.includes(x.typ)) return x;
      const a = x.alt[x.alt.length - 1], n = nackt(a), hat = a !== n, alt = x.alt.length > 1 ? [a].concat(x.alt.slice(0, -1)) : [a];
      if (hat && (mehrzahl(n) || stoff(n))) alt.push(n);
      else if (hat) { alt.push(a.replace(/^den /, 'einen ').replace(/^das /, 'ein ').replace(/^die /, 'eine ')); fehlend.push([i, n]); }
      return { typ: x.typ, alt: uniq(alt) };
    });
    return { c: Object.assign({}, c, { teile }), fehlend };
  }
  const BEFEHL = { schmelzen: ['schmilz'] };
  const befehl = (inf) => BEFEHL[inf] || (() => { const v = S.verb(inf), ich = v.pr[0].split('/')[0]; return uniq([ich, ich.replace(/([^aeiou])e$/, '$1')]).filter((f) => f === ich || !/([dtgmn]|[^aeiouäöüh]l)$/.test(f)); })();
  art('swstich', 'anleitung', {
    liste: () => [0, 1, 2].reduce((l, j) => l.concat(alle(D.ANLEITUNG, 5, { j }, OHNEMITTE(j))), []),
    bau(p) {
      const c = anleitung(p, 'man'), W = [['zuerst', 'danach'], ['als Erstes', 'dann'], ['zuerst', 'anschließend']][p.i % 3];
      const stich = (x) => x.teile.map((y) => nackt(y.alt[y.alt.length - 1])).concat(x.inf).join(' ');
      const saetze = c.map((x, k) => S.text([W[k]].concat(S.stelle(schrittTeile(x).c, 'V', { einfach: true, fuer: 'wie' })[0])));
      const tr = c.find((x) => S.verb(x.inf).pre);
      return { art: 'satz', saetze: 2, auftrag: 'Schreib eine Anleitung in zwei Sätzen. Sag, was zuerst und was danach kommt.', vorlage: c.map((x, k) => ({ t: `${k + 1}. ${stich(x)}`, a: 'stich' })), voll: saetze.join(' '), tip: tr ? `„${cap(tr.inf)}“ teilt sich im Satz.` : 'Fang mit einem Wort für die Reihenfolge an. Danach kommt gleich das Verb.',
        rule: (tr ? `„${cap(tr.inf)}“ ist trennbar: „man ${verbVon(tr)}“. ` : '') + 'Nach „Zuerst“, „Danach“ oder „Dann“ kommt sofort das Verb.', regeln: 4, wege: 2 };
    },
    spec(p) {
      const adv = uniq(D.WEITER.concat(D.ENDE, 'Dann', 'Jetzt', 'Nun')), PER = ['man', 'ich', 'du', 'wir'];
      const teile = [0, 1].map((k) => {
        const m = S.Sammler(), A = (k ? adv : D.BEGINN.concat('Erst', 'Zuallererst'));
        PER.forEach((wer2) => {
          const alle2 = anleitung(p, wer2), b = schrittTeile(alle2[k]), c = b.c, w = { sub: [wer2] }, meta = { wer: wer2 };
          const V = S.stelle(c, 'V', w);
          V.forEach((l) => A.forEach((a) => m.ok([a].concat(l), '', meta)));
          const muss = { man: ['muss', 'soll', 'sollte'], ich: ['muss'], du: ['musst', 'sollst', 'solltest'], wir: ['müssen'] }[wer2].map((v) => ({ v, e: c.inf })); // Zuerst muss man die Plane ausbreiten.
          S.stelle(c, 'V', { sub: [wer2], formen: muss }).forEach((l) => A.forEach((a) => m.ok([a].concat(l), '', meta)));
          A.forEach((a) => S.stelle(mitTeil(c, 't', klein(a)), 'S', { sub: [wer2], formen: muss }).forEach((l) => m.ok(l, '', meta)));
          A.forEach((a) => S.stelle(mitTeil(c, 't', klein(a)), 'S', w).forEach((l) => m.ok(l, '', meta)));
          S.stelle(c, 'S', w).forEach((l) => { A.forEach((a) => m.fehler([a].concat(l), 'verbzwei')); m[k ? 'auftrag' : 'ok'](l, k ? 'Der Satz stimmt. Zeig noch mit einem Wort wie „danach“, dass er als Zweites kommt.' : '', meta); });
          const v = S.verb(c.inf);
          if (v.pre) S.form(c.inf, c.sub.p).forEach((f) => { const o = Object.assign({ formen: [{ v: v.pre + f, e: '' }] }, w); S.stelle(c, 'V', o).forEach((l) => A.forEach((a) => m.fehler([a].concat(l), 'trennbar', c.inf))); S.stelle(c, 'S', o).forEach((l) => { m.fehler(l, 'trennbar', c.inf); A.forEach((a) => m.fehler([a].concat(l), 'trennbar', c.inf)); }); });
          if (v.pre && wer2 === 'man') A.forEach((a) => S.stelle(c, 'V', Object.assign({ formen: [{ v: c.inf, e: '' }] }, w)).forEach((l) => m.fehler([a].concat(l), 'trennbar', c.inf)));
          falscheForm(m, c, 'pr', [wer2]); falscheForm(m, c, 'pr', [wer2], A);
          b.fehlend.forEach(([i, n]) => S.stelle(Object.assign({}, c, { teile: c.teile.map((x, j) => (j === i ? { typ: x.typ, alt: [n] } : x)) }), 'V', w).forEach((l) => A.forEach((a) => m.fehler([a].concat(l), 'artikel', n))));
          S.stelle(schrittTeile(alle2[1 - k]).c, 'V', w).forEach((l) => A.forEach((a) => m.fehler([a].concat(l), 'sinn', 'Die Reihenfolge stimmt nicht. Schau auf die Nummern.')));
        });
        const c = schrittTeile(anleitung(p, 'du')[k]).c, f = befehl(c.inf).map((v) => ({ v, e: S.verb(c.inf).pre || '' }));
        A.forEach((a) => S.stelle(mitWort(c, klein(a)), 'E', { formen: f }).forEach((l) => m.ok(l, '', { wer: 'du' }))); // Falte zuerst das Blatt.
        if (k) S.stelle(c, 'E', { formen: f }).forEach((l) => A.forEach((a) => m.ok([a].concat(l), '', { wer: 'du' }))); // Dann spieße die Stücke auf.
        if (k) S.stelle(c, 'E', { formen: f }).forEach((l) => m.auftrag(l, 'Der Satz stimmt. Zeig noch mit einem Wort wie „danach“, dass er als Zweites kommt.')); else S.stelle(c, 'E', { formen: f }).forEach((l) => m.ok(l, '', { wer: 'du' }));
        return m.fertig();
      });
      return { teile, anders: verbunden(teile, adv, PER, () => ({ r: 'auftrag', text: 'Das stimmt. Mach aus dem langen Satz jetzt zwei Sätze.' })), ganz: (l) => { const s = l.map((u) => u.v && u.v.meta && u.v.meta.wer); return s[0] && s[1] && s[0] !== s[1] ? { r: 'auftrag', text: `Erst „${s[0]}“, dann „${s[1]}“: Bleib in beiden Sätzen bei derselben Person.` } : null; } };
    },
  });

  /* Stufe 6: Beschreibung */
  const MERKMAL = [[0, 1], [1, 2], [0, 2]];
  const genitiv = (n) => (/[sßxz]$/.test(n) ? n + '’' : n + 's');
  /** Fassungen zu einem Merkmal: ist = mit „ist/sind“, hat = Satzstück nach „hat“ */
  function merkmal(d, x) {
    const [wer2, person] = d, [no, pl, adj, geb, beg, kleid] = x, n = no.split(' ')[1], pr = S.subjekt(wer2).pr, e = adj.split(' '), g = geb.split(' ');
    const eig = (pr === 'sie' ? 'ihr' : 'sein') + (no.startsWith('die') ? 'e' : '');
    const vorn = uniq((person ? [genitiv(wer2) + ' ' + n, no, eig + ' ' + n] : [no, eig + ' ' + n]).concat(`${no} vo${wer2.startsWith('die ') ? 'n der' : person ? 'n' : 'm'} ${person ? wer2 : wer2.split(' ')[1].replace('Elefant', 'Elefanten')}`).map(cap));
    const eigen = e.length > 1 ? [e.join(' und '), e.slice().reverse().join(' und ')] : e;
    const gebeugt = e.length > 1 ? [g.join(', '), g.join(' '), g.join(' und '), g.slice().reverse().join(', '), g.slice().reverse().join(' '), g.slice().reverse().join(' und ')] : g;
    const stueck = (l) => l.map((a) => [beg, a, n].filter(Boolean).join(' '));
    return { n, pl, kleid, e, vorn, v: pl ? 'sind' : 'ist', eigen, an: !kleid ? [] : /Mütze|Hut|Brille/.test(n) ? [' auf'].concat(n === 'Brille' ? ' auf der Nase' : ' auf dem Kopf') : /Schal/.test(n) ? [' um', ' um den Hals'] : /Rucksack/.test(n) ? [] : [' an'], hat: stueck(gebeugt).concat(/^(Fell|Gefieder)$/.test(n) ? gebeugt.map((a) => a + ' ' + n) : [], n === 'Haare' ? gebeugt.map((a) => a.replace(/e(?=,| |$)/g, 'es').replace('dunklees', 'dunkles') + ' Haar') : []), hatHalb: e.length > 1 ? stueck(g) : [] };
  }
  art('swstich', 'beschreibung', {
    liste: () => [0, 1, 2].reduce((l, j) => l.concat(alle(D.BESCHREIBUNG, 6, { j })), []),
    bau(p) {
      const d = D.BESCHREIBUNG[p.i], M = MERKMAL[p.j].map((k) => merkmal(d, d[2 + k]));
      const voll = d[1] ? `${d[0]} hat ${M[0].hat[0]} und ${M[1].hat[0]}.` : M.map((x) => `${x.vorn[0]} ${x.v} ${x.eigen[0]}.`).join(' ');
      return { art: 'satz', saetze: 2, auftrag: `Beschreibe ${d[1] ? d[0] : { der: 'den', die: 'die', das: 'das' }[d[0].split(' ')[0]] + ' ' + d[0].split(' ')[1].replace('Elefant', 'Elefanten')}. Benutze alle Angaben. Schreib einen oder zwei Sätze.`, vorlage: M.map((x) => ({ t: `${x.n}: ${x.e.join(', ')}`, a: 'stich' })), voll,
        tip: 'Eine Sache oder mehrere? Danach richtet sich „ist“ oder „sind“.', rule: 'Eine Sache: „ist“. Mehrere: „sind“. Nach „hat“ bekommt die Eigenschaft eine Endung: „' + M[0].hat[0] + '“.', regeln: 4, wege: 3 };
    },
    spec(p) {
      const d = D.BESCHREIBUNG[p.i], M = MERKMAL[p.j].map((k) => merkmal(d, d[2 + k])), pr = S.subjekt(d[0]).pr, wer2 = [cap(d[0]), cap(pr)];
      const verb = (x) => (x.kleid ? ['trägt', 'hat', 'hatte', 'trug'] : ['hat', 'hatte']);
      const zwei = [0, 1].map((pos) => {
        const m = S.Sammler();
        M.forEach((x, nr) => {
          const sein = x.pl ? ['sind', 'waren'] : ['ist', 'war'], falsch2 = x.pl ? 'ist' : 'sind';
          x.vorn.forEach((v) => {
            x.eigen.forEach((e) => { sein.forEach((s) => m.ok(`${v} ${s} ${e}.`, '', { nr })); m.fehler(`${v} ${falsch2} ${e}.`, 'form', `„${cap(x.n)}“: ${x.pl ? 'Das sind mehrere.' : 'Das ist nur eine Sache.'} Passt das Verb dazu?`); });
            if (x.e.length > 1) x.e.forEach((e, i) => sein.forEach((s) => m.auftrag(`${v} ${s} ${e}.`, `Es fehlt noch „${x.e[1 - i]}“.`)));
          });
          wer2.forEach((w) => verb(x).forEach((vb) => {
            const eins = pos ? [vb, vb + ' auch', vb + ' außerdem'] : [vb];
            eins.forEach((q) => x.hat.forEach((h) => { m.ok(`${w} ${q} ${h}.`, '', { nr }); if (/^hat/.test(vb)) x.an.forEach((an) => m.ok(`${w} ${q} ${h}${an}.`, '', { nr })); }));
            x.hat.forEach((h) => { if (/^einen /.test(h)) m.fehler(`${w} ${vb} ${h.replace(/^einen /, 'ein ')}.`, 'fall', 'einen'); });
            x.hatHalb.forEach((h, i) => m.auftrag(`${w} ${vb} ${h}.`, `Es fehlt noch „${x.e[1 - i]}“.`));
          }));
          if (pos) verb(x).forEach((vb) => x.hat.forEach((h) => m.ok(`Außerdem ${vb} ${pr} ${h}.`, '', { nr })));
        });
        return m.fertig();
      });
      const m = S.Sammler();
      [[0, 1], [1, 0]].forEach(([a, b]) => {
        const x = M[a], y = M[b];
        wer2.forEach((w) => verb(x).forEach((v1) => {
          const v2 = v1 === 'hatte' || v1 === 'trug' ? ['hatte', 'trug'] : ['hat', 'trägt'];
          x.hat.forEach((h) => y.hat.forEach((g) => {
            if (v1 === 'hat' || v1 === 'hatte' || y.kleid) m.ok(`${w} ${v1} ${h} und ${g}.`);
            [[h.replace(/^einen /, 'ein '), g], [h, g.replace(/^einen /, 'ein ')]].forEach(([h2, g2]) => { if (h2 + g2 !== h + g) m.fehler(`${w} ${v1} ${h2} und ${g2}.`, 'fall', 'einen'); });
            if (/^hat/.test(v1)) y.an.forEach((an) => m.ok(`${w} ${v1} ${h} und ${g}${an}.`));
            v2.filter((v) => verb(y).includes(v)).forEach((v) => { m.ok(`${w} ${v1} ${h} und ${v} ${g}.`); m.ok(`${w} ${v1} ${h} und ${pr} ${v} ${g}.`); });
          }));
        }));
        x.vorn.forEach((v) => y.vorn.forEach((u) => x.eigen.forEach((e) => y.eigen.forEach((f) => {
          ['', ','].forEach((k) => { m.ok(`${v} ${x.v} ${e}${k} und ${klein(u) === u || d[1] && u.startsWith(d[0]) ? u : klein(u)} ${y.v} ${f}.`); });
          m.ok(`${v} ${x.v} ${e}, ${d[1] && u.startsWith(d[0]) ? u : klein(u)} ${y.v} ${f}.`);
        }))));
        // „Der Elefant hat riesige Ohren und sein Rüssel ist lang.“
        const danach = (u) => (d[1] && u.startsWith(d[0]) ? u : klein(u));
        wer2.forEach((w) => verb(x).forEach((vb) => x.hat.forEach((h) => y.vorn.forEach((u) => y.eigen.forEach((f) => ['', ','].forEach((k) => m.ok(`${w} ${vb} ${h}${k} und ${danach(u)} ${y.v} ${f}.`)))))));
        x.vorn.forEach((v) => x.eigen.forEach((e) => wer2.forEach((w) => verb(y).slice(0, 2).forEach((vb) => y.hat.forEach((g) => m.ok(`${v} ${x.v} ${e} und ${danach(w)} ${vb} ${g}.`))))));
        const nur = `Es fehlt noch: ${y.n}.`;
        x.vorn.forEach((v) => x.eigen.forEach((e) => m.auftrag(`${v} ${x.v} ${e}.`, nur)));
        wer2.forEach((w) => verb(x).forEach((vb) => x.hat.forEach((h) => m.auftrag(`${w} ${vb} ${h}.`, nur))));
        x.vorn.forEach((v) => x.eigen.forEach((e) => m.fehler(`${v} ${x.pl ? 'ist' : 'sind'} ${e}.`, 'form', 'Eine Sache oder mehrere? Passt das Verb dazu?')));
      });
      return { teile: zwei, auch: [{ teile: [m.fertig()] }], ganz: (l) => { const s = l.map((u) => u.v && u.v.meta && u.v.meta.nr); return s[0] != null && s[0] === s[1] ? { r: 'auftrag', text: `Es fehlt noch: ${M[1 - s[0]].n}.` } : null; } };
    },
  });

  /* Stufe 7: ungeordnete Stichpunkte nach der Zeit ordnen */
  const DREI4 = [[0, 1, 3], [0, 1, 2], [1, 2, 3], [0, 2, 3]];
  const plan = (p) => { let vor = null; return DREI4[p.j].map((k) => { const [u, z] = D.ZEITPLAN[p.i][k]; vor = S.satz(z, vor); return { u, c: vor }; }); };
  /** Steht eine Sache schon in einem Satz davor, darf das Fürwort stehen: „Um 12 Uhr tränkte sie es.“ */
  const mitFuerwort = (l) => l.map((x, j) => ({ u: x.u, c: Object.assign({}, x.c, { teile: x.c.teile.map((y) => (y.typ === 'o' && l.slice(0, j).some((v) => v.c.teile.some((z) => z.alt[0] === y.alt[0])) ? { typ: 'o', alt: y.alt.concat({ den: 'ihn', die: 'sie', das: 'es' }[y.alt[0].split(' ')[0]] || []) } : y)) }) }));
  /** Tageszeit statt Uhrzeit */
  const tageszeit = (u) => { const h = Number(u.split('.')[0]); return h < 9 ? ['Am Morgen', 'Morgens', 'Früh am Morgen'] : h < 12 ? ['Am Vormittag', 'Vormittags'] : h < 14 ? ['Mittags', 'Am Mittag'] : h < 18 ? ['Am Nachmittag', 'Nachmittags'] : ['Am Abend', 'Abends']; };
  /** „zehn Minuten später“, „eine halbe Stunde später“ */
  function spaeter(a, b) {
    const min = (u) => { const [h, m] = u.split('.'); return Number(h) * 60 + Number(m || 0); }, d = min(b) - min(a), Z = ['', 'eine', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht', 'neun', 'zehn', 'elf', 'zwölf'];
    if (d <= 0) return [];
    if (d % 60 === 0) return d / 60 < 13 ? [`${cap(Z[d / 60])} Stunde${d > 60 ? 'n' : ''} später`] : [];
    return [`${cap(Z[d] || { 15: 'fünfzehn', 20: 'zwanzig', 25: 'fünfundzwanzig', 30: 'dreißig', 40: 'vierzig', 45: 'fünfundvierzig', 50: 'fünfzig' }[d] || String(d))} Minuten später`].concat(d === 30 ? 'Eine halbe Stunde später' : d === 15 ? 'Eine Viertelstunde später' : d === 45 ? 'Eine Dreiviertelstunde später' : []);
  }
  art('swstich', 'ordnen', {
    liste: () => [0, 1, 2, 3].reduce((l, j) => l.concat(alle(D.ZEITPLAN, 7, { j })), []),
    bau(p) {
      const l = plan(p), einer = l.every((x) => x.c.sub.n === l[0].c.sub.n);
      const auf = [[2, 0, 1], [1, 0, 2], [1, 2, 0], [2, 1, 0]][(p.i + p.j) % 4];
      const stich = (x) => (einer ? x.c.teile.map((y) => y.alt[0]).concat(x.c.inf).join(' ') : S.stelle(x.c, 'S', { einfach: true })[0].join(' '));
      const n = (j) => (j && l.slice(0, j).some((x) => x.c.sub.n === l[j].c.sub.n) && (l[j - 1].c.sub.n === l[j].c.sub.n || l[j].c.sub.kurz) ? l[j].c.sub.pr : l[j].c.sub.n);
      const voll = l.map((x, j) => S.text([`um ${x.u} Uhr`].concat(S.stelle(x.c, 'V', { einfach: true, zeit: 'pt', sub: [n(j)] })[0]))).join(' ');
      return { art: 'satz', saetze: 3, auftrag: 'Ordne die Stichpunkte nach der Zeit. Schreib drei Sätze. Es ist schon vorbei.', vorlage: (einer ? [fest('Wer? ' + cap(l[0].c.sub.n))] : []).concat(auf.map((k) => ({ t: `${stich(l[k])} (${l[k].u} Uhr)`, a: 'stich' }))), voll, tip: 'Ordne zuerst die Uhrzeiten.',
        rule: 'Erst ordnen, dann schreiben. Steht die Uhrzeit vorn, kommt gleich danach das Verb.', regeln: 4, wege: 3 };
    },
    spec(p) {
      const l = mitFuerwort(plan(p)), advs = [D.BEGINN, uniq(D.WEITER.concat('Dann')), uniq(D.WEITER.concat(D.ENDE, 'Dann'))];
      const teile = l.map((x, j) => {
        const m = S.Sammler();
        const satz = (y, k, f) => {
          const bekannt = l.slice(0, Math.max(j, k)).some((q) => q.c.sub.n === y.c.sub.n || q.c.teile.some((e) => e.alt[0] === y.c.sub.n)), subs = [y.c.sub.n].concat(bekannt && y.c.sub.pr && !y.c.sub.kurz ? [y.c.sub.pr] : [], !bekannt || !/^ein /.test(y.c.sub.n) ? [] : [y.c.sub.n.replace(/^ein /, y.c.sub.pr === 'es' ? 'das ' : 'der ')]);
          const A = [`Um ${y.u} Uhr`].concat(advs[j], k === j ? tageszeit(y.u) : [], k === j && j ? spaeter(l[j - 1].u, x.u) : []);
          (k === j ? ['pt', 'pf', 'pr'] : ['pt', 'pr']).forEach((z) => subs.forEach((s) => {
            const w = { zeit: zeitVon(y.c, z), sub: [s] }, setz = (t) => (f ? f(t) : z === 'pr' ? m.auftrag(t, VORBEI) : m.ok(t));
            const V = S.stelle(y.c, 'V', w), N = S.stelle(y.c, 'S', w);
            A.forEach((a) => { V.forEach((v) => setz([a].concat(v))); if (!f && z === 'pt') N.forEach((v) => m.fehler([a].concat(v), 'verbzwei')); });
            S.stelle(mitTeil(y.c, 't', `um ${y.u} Uhr`), 'H', w).forEach(setz);
            if (!f && z !== 'pr') S.stelle(mitTeil(y.c, 't', `um ${y.u} Uhr`), 'V', w).forEach((v) => advs[j].forEach((a) => m.ok([a].concat(v))));
            S.stelle(y.c, 'H', w).forEach(setz);
          }));
        };
        satz(x, j);
        const vb = S.verb(x.c.inf); // „ausmistete sie den Stall“
        if (vb.pre) S.form(x.c.inf, x.c.sub.p, 'pt').forEach((f) => [x.c.sub.n].concat(x.c.sub.pr || []).forEach((s) => S.stelle(x.c, 'V', { sub: [s], formen: [{ v: vb.pre + f, e: '' }] }).forEach((v) => [`Um ${x.u} Uhr`].concat(advs[j]).forEach((a) => m.fehler([a].concat(v), 'trennbar', x.c.inf)))));
        falscheForm(m, x.c, 'pt', [x.c.sub.n].concat(x.c.sub.pr || []), [`Um ${x.u} Uhr`].concat(advs[j]));
        l.forEach((y, k) => { if (k !== j) satz(y, k, (t) => m.fehler(t, 'sinn', 'Die Reihenfolge stimmt noch nicht. Ordne zuerst die Uhrzeiten.')); });
        return m.fertig();
      });
      return { teile };
    },
  });

  /* Stufe 8: Meinung, Grund, Beispiel */
  art('swstich', 'meinung', {
    liste: () => [0, 1].reduce((l, j) => l.concat(alle(D.MEINUNG, 8, { j })), []),
    bau(p) {
      const [akk, nom, u, gr, ...bs] = D.MEINUNG[p.i], g = S.satz(gr), b = S.satz(bs[p.j]), wer1 = nom.length > 1 ? nom : akk;
      return { art: 'satz', saetze: 2, auftrag: 'Schreib deine Meinung auf. Beginne mit „Ich finde“ und benutze „weil“ und „Zum Beispiel“.', vorlage: [`Meinung: ${wer1} ${nom === '+' ? 'sind' : 'ist'} ${u}`, `Grund: ${S.stelle(g, 'S', { einfach: true })[0].join(' ')}`, `Beispiel: ${S.stelle(b, 'S', { einfach: true })[0].join(' ')}`].map((t) => ({ t, a: 'stich' })),
        voll: S.text(['Ich finde', akk, u + ',', 'weil'].concat(S.stelle(g, 'N', { einfach: true })[0])) + ' ' + S.text(['Zum Beispiel'].concat(S.stelle(b, 'V', { einfach: true })[0])), tip: 'Prüfe zwei Stellen: das Verb nach „weil“ und das Verb nach „Zum Beispiel“.',
        rule: 'Nach „weil“ steht das gebeugte Verb am Ende. Nach „Zum Beispiel“ kommt es sofort.', regeln: 5, wege: 3 };
    },
    spec(p) {
      const [akk, nom, u, gr, ...bs] = D.MEINUNG[p.i], g = S.satz(gr), b = S.satz(bs[p.j]), wer1 = nom.length > 1 ? nom : akk, ist = nom === '+' ? 'sind' : 'ist';
      const eins = S.Sammler(), zwei = S.Sammler();
      const FUELL = ['dann', 'dadurch', 'so', 'damit', 'dort'].filter((w) => !new RegExp('\\b(dann|dadurch|damit|dort)\\b').test(gr) && (w === 'dort' || g.inf !== 'sein')); // nicht: „weil die Straße dadurch gefährlich ist“
      const N = S.stelle(g, 'N').concat(...FUELL.map((w) => S.stelle(mitWort(g, w), 'N').concat((g.sub.kurz && !/^(man|niemand)$/.test(g.sub.n)) || /^(sie|es)$/.test(g.sub.n) ? [] : S.stelle(g, 'N').map((l) => [w].concat(l)))));
      const H = S.stelle(g, 'H').concat(...FUELL.map((w) => S.stelle(mitWort(g, w), 'S'))), best = akk.replace(/^einen /, 'den ').replace(/^ein /, 'das ').replace(/^eine /, 'die ');
      const kopf = [`Ich finde ${akk} ${u}`, `${cap(wer1)} ${ist} ${u}`, `Ich finde, dass ${wer1} ${u} ${ist}`, `Ich finde, ${wer1} ${ist} ${u}`, `Ich bin für ${akk}`, `Meiner Meinung nach ${ist} ${wer1} ${u}`, `Ich finde es ${u}, dass es ${akk} gibt`].concat(best === akk ? [] : [`Ich finde ${best} ${u}`, `Ich bin für ${best}`]);
      kopf.forEach((k) => {
        ['weil', 'da'].forEach((w) => { N.forEach((n) => { eins.ok([k + ',', w].concat(n)); eins.fehler([k, w].concat(n), 'komma', w); }); H.forEach((h) => { eins.fehler([k + ',', w].concat(h), 'verbende', w); eins.fehler([k, w].concat(h), 'verbende', w); }); });
        H.forEach((h) => { eins.ok([k + ',', 'denn'].concat(h)); eins.fehler([k, 'denn'].concat(h), 'komma', 'denn'); });
        N.forEach((n) => { if (!H.some((h) => h.join() === n.join())) eins.fehler([k + ',', 'denn'].concat(n), 'verbnormal', 'denn'); });
        eins.auftrag(k + '.', 'Das ist deine Meinung. Häng mit „weil“ gleich den Grund an.');
      });
      const V = S.stelle(b, 'V', {});
      V.forEach((v) => zwei.ok(['Zum Beispiel'].concat(v)));
      S.stelle(mitWort(b, 'zum Beispiel'), 'H').forEach((l) => zwei.ok(l));
      S.stelle(b, 'S').forEach((l) => { zwei.fehler(['Zum Beispiel'].concat(l), 'verbzwei'); zwei.fehler(['Zum Beispiel,'].concat(l), 'verbzwei'); });
      V.forEach((v) => zwei.fehler(['Zum Beispiel,'].concat(v), 'kommazuviel', v[0]));
      S.stelle(b, 'H').forEach((l) => zwei.auftrag(l, 'Der Satz stimmt. Benutze noch „Zum Beispiel“.'));
      return { teile: [eins.fertig(), zwei.fertig()] };
    },
  });
  STUFEN.swstich = [null, ['drei'], ['ortzeit'], ['vergangen'], ['wfragen'], ['anleitung'], ['beschreibung'], ['ordnen'], ['meinung']];

  /* =====================================================================
     Gemeinsam: erzeugen, prüfen
     ===================================================================== */
  /** Maß der Schwierigkeit: Tippmenge, gleichzeitige Regeln, Bindewort oder Verb selbst finden, bewegliche Teile */
  const mass = (t) => Math.round((t.laenge / 10 + 2 * t.regeln + (t.ohneWort ? 2 : 0) + t.wege) * 100) / 100;
  S.build = function (skill, k, p) {
    const def = ARTEN[skill] && ARTEN[skill][k];
    if (!def) throw new Error('Aufgabenart ' + skill + '/' + k);
    const t = def.bau(p);
    const start = t.start || '';
    const laenge = t.laenge || Math.max(1, t.voll.length - start.length); // Zeichen, die das Kind tippt
    const out = Object.assign({ skill, lv: p.lv, k, p, art: t.art, auftrag: t.auftrag, vorlage: t.vorlage, feld: { start, zeilen: t.voll.length > 90 ? 3 : t.voll.length > 34 ? 2 : 1, zeichen: skill === 'swrede' } }, t, { laenge });
    out.q = t.auftrag + ' ' + t.vorlage.map((v) => (v.wer ? v.wer + ': ' : '') + v.t).join(' ');
    out.key = `${skill}|${k}|${JSON.stringify(p)}`;
    out.m = mass(out);
    delete out.start;
    return out;
  };
  const listen = {};
  /** alle Aufgaben einer Stufe: [{ k, p }] */
  S.liste = function (skill, lv) {
    const n = skill + lv;
    if (!listen[n]) listen[n] = [].concat(...STUFEN[skill][lv].map((k) => ARTEN[skill][k].liste(lv).map((p) => ({ k, p })))).filter((x) => S.build(skill, x.k, x.p).laenge <= grenze(skill, lv));
    return listen[n];
  };
  S.gen = function (skill, lv) {
    const l = S.liste(skill, U.clamp(Math.round(lv), 1, K.MAX_LEVEL)), x = U.pick(l);
    return S.build(skill, x.k, x.p);
  };
  let zuletzt = null; // Fassungen der Aufgabe, die gerade dran ist
  S.spec = function (t) {
    if (!zuletzt || zuletzt.key !== t.key) {
      const lage = { verben: new Set(), trennt: new Map(), teile: new Map() };
      S.lage = lage;
      try { zuletzt = { key: t.key, spec: ARTEN[t.skill][t.k].spec(t.p, t), verben: lage.verben, trennt: lage.trennt, teile: lage.teile, sonder: {} }; } finally { S.lage = {}; }
    }
    return zuletzt.spec;
  };
  /* Ein schmückendes Eigenschaftswort mit richtiger Endung schadet nicht: „Lea malt ein schönes Bild.“ */
  const SCHMUCK = /^(schön|groß|klein|neu|alt|tief|lang|kurz|bunt|rot|blau|grün|gelb|schwarz|weiß|braun|warm|kalt|heiß|dick|dünn|lustig|spannend|lecker|frisch|schwer|leicht|toll|hübsch|riesig|winzig|nass|trocken|sauber|schmutzig|süß|weich|schmal|breit|rund|eigen|ganz)$/;
  const SCHMUCKENDE = { einen: 'en', eine: 'e', ein: 'es', den: 'en', das: 'e', dem: 'en', einem: 'en', einer: 'en' };
  const OHNEGRAD = ['kuerzen', 'eigenschaft', 'zeitangabe', 'bericht']; // hier geht es ums Weglassen
  /* ---- Mehr richtige Sätze erkennen: Bleibt eine Antwort „unklar“, wird Harmloses herausgenommen und noch einmal verglichen. ----
     Heraus kommt dabei nur „richtig“, „Auftrag“ oder „Versehen“, nie „falsch“. Ein Wort fällt nur weg, wenn die Satzstellung ohne es dieselbe bleibt. */
  const NEBENWORT = /^(weil|obwohl|wenn|damit|während|bevor|als|dass|sodass|falls|sobald|da)$/i, REIHENWORT = /^(und|oder|aber|denn|doch|sondern)$/i;
  /** Darf das Stück w[i..i+n-1] weg? Im Hauptsatz muss das Verb schon davor stehen, im Nebensatz darf es nicht das letzte sein. */
  function entbehrlich(w, i, n, verben) {
    let von = i;
    while (von > 0 && !/[.,:;!?“]$/.test(w[von - 1]) && !REIHENWORT.test(w[von - 1])) von--;
    const vor = w.slice(von, i).map((x) => x.replace(/[„“.,:;!?]/g, ''));
    if (!vor.length || (/^(d(er|ie|as|en|em)|(k?ein|sein|ihr|mein|dein|unser)(e|en|em|er|es)?)$/.test(vor[vor.length - 1]) && /^„?[A-ZÄÖÜ]/.test(w[i + n] || ''))) return false;
    // „Da kam …“ und „Als Erstes …“ sind Hauptsätze; in „weil die Sonne blendet stark“ darf nichts weg, das Verb steht schon falsch
    if (/^(auch|immer|selbst)$/i.test(vor[0]) && NEBENWORT.test(vor[1] || '')) vor.shift(); // „auch wenn“
    const neben = NEBENWORT.test(vor[0]) && !(/^da$/i.test(vor[0]) && verben.has((vor[1] || '').toLowerCase())) && !(/^als$/i.test(vor[0]) && /^(erst|zweit|nächst|letzt)es$/i.test(vor[1] || ''));
    if (vor.some((x, k) => k + 1 > (neben ? 1 : 0) && verben.has(x.toLowerCase()))) return !neben;
    if (!neben || /[.,:;!?]$/.test(w[i + n - 1]) || i + n >= w.length) return false;
    return vor.length > 1 || !/^(er|sie|es|ich|wir|man|sich)$/.test(w[i + n]);
  }
  /** Stück herausnehmen; sein Satzzeichen bleibt am Wort davor */
  const heraus = (w, i, n) => { const z = (/[.,:;!?]+$/.exec(w[i + n - 1]) || [''])[0], l = w.slice(0, i).concat(w.slice(i + n)); if (z && i) l[i - 1] += z; return l; };
  const FUELLWORT = 'gerade eigentlich auch immer erst dann schon noch schnell laut leise draußen jetzt bitte endlich plötzlich wieder mal doch ja nämlich gleich sofort alle da dort trotzdem zwar einfach langsam vorsichtig fröhlich gut gern gerne leider außerdem wohl müde stolz traurig wütend oft lieber'.split(' ');
  /** kleine Wörter, die das Kind dazugeschrieben hat, und „sich“, „herunter“, „fest“ bei Verben, zu denen es passt */
  const SICHVERB = /(^| )(hol|zieh|zog|stell|brät|briet|koch|kauf|mach|nehm|nimm|nahm|back|bäck|bind|band|bau|bastel|schnapp|merk|sieht|sah|schau|schleich|schlich|triff|traf|treff|such|pflück|brech|bricht|brach|pack|setz|wünsch)[a-zäöü]* /;
  const ANHANG = { auf: /(^| )(isst|aß|essen|aßen|bindet|band|frisst|fraß|taucht|tauchte)( |$)/, fest: /(^| )(hält|hielt|halten|hielten|bindet|band)( |$)/, um: /(^| )(kippt|kippte|kippten|fiel|fällt)( |$)/, durch: /(^| )(liest|las|lesen|lasen)( |$)/, ein: /(^| )(wickelt|wickelte|packt|packte)( |$)/, zu: /(^| )(bindet|band|binden|deckt|deckte)( |$)/, leer: /(^| )(futterten|aßen|isst|trinkt|trank|trinken|tranken|futtert)( |$)/, vorbei: /(^| )(fuhr|fährt|lief|läuft)( |$)/ };
  const RICHTUNG = /^(he?r|hin)(unter|auf|aus|ein|über|ab|um)$|^(runter|rauf|raus|rein|rüber|herum|entlang)$/;
  function ohneFuell(text, q, verben, tiefer) {
    let w = text.split(' ');
    const im = new Set(q.toLowerCase().split(/[^a-zäöüß]+/));
    for (let i = w.length - 1; i > 0; i--) {
      const x = w[i].replace(/[„“.,:;!?]/g, '');
      if (im.has(x) || !x) continue;
      const satz = w.slice(0, i + 1).join(' ').split(/[.!?] /).pop();
      if (x === 'auch' && /^und$/.test(w[i - 1])) w = heraus(w, i, 1);
      else if (FUELLWORT.includes(x) && entbehrlich(w, i, 1, verben)) w = heraus(w, i, 1);
      else if (tiefer && (x === 'sich' || x === 'mir') && SICHVERB.test(w.join(' ')) && entbehrlich(w, i, 1, new Set(Array.from(verben).concat('weil', 'obwohl')))) w = heraus(w, i, 1);
      else if (tiefer && ((Object.prototype.hasOwnProperty.call(ANHANG, x) && ANHANG[x].test(satz)) || RICHTUNG.test(x)) && (i === w.length - 1 || /[.,]$/.test(w[i]) || /^(und|weil)$/.test(w[i + 1]))) w = heraus(w, i, 1);
    }
    return w.join(' ');
  }
  /** Wörter, die gleich klingen: kein Tippfehler, sondern eine Rechtschreibfrage */
  const GLEICHKLANG = [['ist', 'isst', '„Ist“ kommt von „sein“, „isst“ kommt von „essen“.'], ['das', 'dass', '„Das“ ist ein Begleiter oder Fürwort, „dass“ leitet einen Teilsatz ein.'], ['den', 'denn', '„Den“ ist ein Begleiter, „denn“ ein Bindewort.'], ['wen', 'wenn', 'Mit „wen“ fragt man nach einer Person, „wenn“ ist ein Bindewort.'], ['war', 'wahr', '„War“ kommt von „sein“, „wahr“ heißt: Es stimmt.'],
    ['seit', 'seid', '„Seit“ sagt, ab wann. „Seid“ kommt von „sein“.'], ['in', 'ihn', '„In“ sagt, wo etwas ist. „Ihn“ steht für eine Person oder Sache.'], ['im', 'ihm', '„Im“ heißt „in dem“, „ihm“ steht für eine Person oder Sache.'], ['man', 'Mann', '„Man“ heißt: irgendjemand. Der „Mann“ ist ein Nomen.'], ['viel', 'fiel', '„Viel“ sagt eine Menge, „fiel“ kommt von „fallen“.'], ['wieder', 'wider', '„Wieder“ heißt „noch einmal“.'], ['mir', 'mier', '„Mir“ schreibt man ohne „ie“.'], ['mahlt', 'malt', '„Malt“ gehört zum Bild, „mahlt“ zur Mühle.']];
  /** Hilfsverben, die das Kind dazugenommen haben kann */
  const HILFSVERB = { muss: 'müssen', kann: 'können', will: 'wollen', soll: 'sollen', darf: 'dürfen', wird: 'werden' };
  const HILFSFORM = /(?:^| )(muss|müssen|musst|musste|mussten|kann|können|kannst|konnte|konnten|will|wollen|willst|wollte|wollten|soll|sollen|sollst|sollte|sollten|darf|dürfen|darfst|durfte|durften|wird|werden|werde|wirst)(?=[ ,.]|$)/;
  const hilfsverb = (n, t) => {
    const da = (t.voll + ' ' + t.q.replace(t.auftrag, '')).split(/[^A-Za-zÄÖÜäöüß]+/), m = n.replace(/möchte/g, 'will').split(/[ ,.]+/).find((w) => HILFSFORM.test(w) && !da.includes(w));
    return m ? Object.keys(HILFSVERB).map((k) => HILFSVERB[k]).find((v) => S.form(v, 0).concat(S.form(v, 1), S.form(v, 2), S.form(v, 3), S.form(v, 2, 'pt'), S.form(v, 3, 'pt')).includes(m)) : null;
  };
  /** Fassungen der Aufgabe in einer Sonderlage (S.lage); je Aufgabe nur einmal gebaut */
  function sonder(t, name, lage) {
    if (!zuletzt || zuletzt.key !== t.key) S.spec(t);
    if (!(name in zuletzt.sonder)) {
      const def = ARTEN[t.skill][t.k];
      S.lage = lage;
      try { zuletzt.sonder[name] = def.spec(t.p, t); } catch (e) { zuletzt.sonder[name] = null; } finally { S.lage = {}; }
    }
    return zuletzt.sonder[name];
  }
  const FEST = ['luecke', 'vorgabe', 'eigenschaft', 'zeitangabe', 'kuerzen', 'liste']; // hier zählt jedes Satzteil oder die Reihenfolge
  const PRAEPOSITION = /(^|[ „])(an|auf|hinter|in|neben|über|unter|vor|zwischen|mit|bei|von|zu|nach|aus|seit|durch|für|gegen|ohne|um|gegenüber|außer|bis|trotz|wegen|entlang)$/i;
  /** andere Schreibweisen der Uhrzeit in die der Aufgabe umwandeln */
  const uhrzeit = (s, q) => {
    const Z = ['', 'eins', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht', 'neun', 'zehn', 'elf', 'zwölf'], hat = (z) => new RegExp(`(^|[^0-9.])${z.replace('.', '[.]')} Uhr`).test(q);
    const passend = (h, m) => [h, h + 12].map((x) => x + (m ? '.' + m : '')).find(hat);
    return s.replace(/([Uu]m|[Gg]egen) (halb|[Vv]iertel nach|[Vv]iertel vor) ([a-zäöüß]+|\d{1,2})(?: Uhr)?(?= )/g, (x, um, art, w) => { let h = Z.indexOf(w); if (h < 0) h = Number(w); if (!h) return x; const z = art === 'halb' ? passend(h - 1 || 12, '30') : / nach/.test(art) ? passend(h, '15') : passend(h - 1 || 12, '45'); return z ? `${um} ${z} Uhr` : x; })
      .replace(/([Uu]m) (\d{1,2})(?:[.](\d\d))? Uhr(?: (?:morgens|vormittags|mittags|nachmittags|abends))?/g, (x, um, h, m) => { const z = passend(Number(h), m); return z ? `${um} ${z} Uhr` : x; });
  };
  /** zweite Prüfung einer Antwort, die nicht genau bekannt ist */
  function nachsicht(t, sp, da) {
    // ganz anderer Satz: mehr als zwei lange Wörter kommen in keiner Fassung vor
    if (!sp.woerter) { sp.woerter = new Set(); sp.teile.forEach((T) => T.A.forEach((v, n) => n.toLowerCase().split(/[^a-zäöüß]+/).forEach((w) => sp.woerter.add(w)))); }
    if (da.toLowerCase().split(/[^a-zäöüß]+/).filter((w) => w.length > 4 && !sp.woerter.has(w) && !FUELLWORT.includes(w)).length > 2 + sp.teile.length) return null;
    const q = t.q, verben = zuletzt.verben, knapp = t.skill === 'swkurz' && OHNEGRAD.includes(t.k);
    // in wörtlicher Rede zählt „mein“ oder „sein“, sonst darf „seinen“ für „den“ stehen
    const eigen = t.skill === 'swrede' ? [] : [/\b(Mia|Lena|Emma|Anna|Lea|Nele|Sophie|Oma|Mama|[Dd]ie|[Ss]ie|Alle|alle|[Ee]ine|Familie)\b/.test(q) && 'ihr', /\b(Ben|Tom|Paul|Max|Finn|Jonas|Leon|Opa|Papa|[Dd]er|[Dd]as|[Ee]r|[Ee]s|[Ee]in)\b/.test(q) && 'sein', /\b[Ii]ch\b/.test(q) && 'mein', /\b[Ww]ir\b/.test(q) && 'unser', t.k === 'anleitung' && 'dein'].filter(Boolean);
    const punkt = /[.!?“]$/.test(da) ? '' : '.', voll = da + punkt, gross = !/(^|[.!?] )[a-zäöü]/.test(voll);
    const gut = (r) => (r.r === 'ok' && punkt ? { r: 'versehen', art: 'punkt', text: 'Fast. Am Ende fehlt noch ein Punkt.', soll: voll } : r.r === 'ok' ? { r: 'ok', text: 'Richtig.', note: '', soll: da } : r.r === 'auftrag' ? r : null);
    /** Fassung v mit den Fassungen s vergleichen, erst genau, dann grob */
    const pruef = (s, v) => {
      if (!s) return null;
      const a = v === da ? { r: 'unklar' } : S.urteil(s, v), r = gut(a) || (gross ? gut(S.urteil(s, v, eigen)) : null);
      if (r) return r;
      if (a.r !== 'versehen' || s !== sp) return null;
      const i = a.wort ? da.split(' ').findIndex((x) => x.replace(/[„“.,:;!?]/g, '') === a.wort) : -1;
      return { r: 'versehen', art: a.art, text: a.text, wort: a.wort, i: i < 0 ? undefined : i, satz: a.satz };
    };
    const grad = (x) => (knapp ? x : x.replace(/(^| )(so|sehr|ganz|wirklich|besonders|ziemlich|total) ([a-zäöüß]+)/g, (y, v, g, w) => (S.istEigenschaft(w) || FUELLWORT.includes(w) || /^(wichtig|gut|toll|spannend|sinnvoll|nützlich|schön|schlecht|praktisch|super)$/.test(w) ? v + w : y))
      .replace(/ (sehr|ganz|wirklich|besonders|ziemlich|so) (?!d(?:er|ie|as|en|em) |k?ein|sein|ihr|mein|dein|unser)(?=[a-zäöüß]{2,}(?:e|en|es|er|em),? (?:[a-zäöüß]+ )?[A-ZÄÖÜ])/g, ' ')
      .replace(/(^| )(einen|eine|ein|den|das|dem|einem|einer) ([a-zäöüß]+?)(en|es|e) (?=[A-ZÄÖÜ])/gi, (y, v, a, w, e) => (SCHMUCK.test(w) && SCHMUCKENDE[a.toLowerCase()] === e && !new RegExp('\\b' + w).test(q) ? v + a + ' ' : y)));
    const glatt = grad(voll);
    const v1 = knapp ? glatt : ohneFuell(glatt, q, verben), v2 = knapp ? glatt : ohneFuell(glatt, q, verben, true);
    let reihe2 = [voll, glatt, v1, v2];
    if (t.skill === 'swanfang' || t.k === 'kette') reihe2 = reihe2.concat(v2.replace(/(^|[.!?] )(Aber|Doch|Und) (?!dann)([a-zäöü])/g, (x, a, b, c) => a + c.toUpperCase()));
    if (t.skill === 'swverb') reihe2 = reihe2.concat(v2.replace(/(, (?:aber|doch|denn) )(der|die|das) (?=[a-zäöü])/, (x, a, b) => a + { der: 'er', die: 'sie', das: 'es' }[b] + ' '));
    if (t.skill === 'swwort' && / (ihn|sie|ihm|ihr)( |\.)/.test(da) && da.includes('„')) reihe2 = reihe2.concat(v2.replace(/ (ihn|sie|ihm|ihr)(?=( [A-ZÄÖÜ][a-z]+)?\.)/, ''));
    if (/^[^,]*(wenn|Wenn) /.test(v2)) reihe2 = reihe2.concat(v2.replace(/, (dann|so) /, ', ')); // Wenn …, dann wird …
    if (/ nicht mehr /.test(v2) && !/ mehr/.test(q)) reihe2.push(v2.replace(' nicht mehr ', ' nicht '));
    // „weil ihr Tank leer ist“: „ihr“ steht für „der“, aber nur im ersten Fall
    reihe2 = reihe2.concat(v2.replace(/(^|[^ ]+) (sein|ihr|mein|unser) (?=([A-ZÄÖÜ][a-zäöüß]+))/, (x, vor, w, n) => (eigen.includes(w) && new RegExp(`[Dd]er ${n}(?![a-zäöüß])`).test(q) && !PRAEPOSITION.test(vor) ? `${vor} der ` : x)));
    // Uhrzeiten: „um halb elf“, „um drei Uhr“ am Nachmittag
    if (t.k === 'ordnen' && /[Uu]m /.test(v2)) reihe2 = reihe2.concat(uhrzeit(v2, q));
    if (da.includes('!“')) reihe2 = reihe2.concat(v2.replace('!“', '.“'));
    reihe2 = reihe2.concat(v2.replace(/\b(weil|dass|wenn|obwohl|damit|während|bevor|als|Weil|Wenn|Obwohl|Damit|Während|Bevor|Als) sich ((?:(?:der|die|das|ein|eine|sein|seine|ihr|ihre|mein|meine) )?[A-ZÄÖÜ][a-zäöüß]+|alle) /, '$1 $2 sich ')); // weil sich alle …
    // auch andere Gradwörter an derselben Stelle: „so stickig“ statt „sehr stickig“
    if (!knapp) ['sehr', 'ganz', 'so'].forEach((g) => reihe2.push(voll.replace(/(^| )(so|sehr|ganz|wirklich|besonders|ziemlich) (?=[a-zäöüß])/g, `$1${g} `)));
    reihe2 = uniq(reihe2);
    for (const v of reihe2) { const r = pruef(sp, v); if (r) return r; }
    // „Der Elefant stampfte laut über den Platz“: Ein Teil des Umstandsworts steht noch da
    if (t.k === 'einverb') {
      const u = S.satz(D.EINVERB[t.p.i][0]).teile.find((x) => x.typ === 'a').alt[0].split(' ').filter((x) => S.istEigenschaft(x) || /^(leise|laut|schnell)$/.test(x));
      for (const x of u) { const r = pruef(sp, voll.replace(new RegExp(` ${x}(?=[ .:])`), '')); if (r && r.r === 'ok') return { r: 'auftrag', text: `Das Verb passt. „${cap(x)}“ steckt schon darin. Lass es weg.` }; }
    }
    // zwei Sätze mit „und“ oder Komma verbunden
    const fehlt = sp.teile.length - S.saetze(voll).length;
    if (sp.teile.length > 1 && fehlt === 1) {
      const re = /(,? und |, )(?=[a-zäöüA-ZÄÖÜ„])/g;
      let m;
      while ((m = re.exec(v2))) {
        const x = v2.slice(0, m.index) + '. ' + cap(v2.slice(m.index + m[0].length)), r = pruef(sp, x);
        if (r && r.r === 'ok') return t.k === 'szene' || t.k === 'zwei' ? (/^, /.test(m[0]) ? { r: 'versehen', art: 'trennung', text: 'Fast. Zwischen den beiden Sätzen fehlt ein Punkt.' } : r) : t.k === 'gespraech' ? null : { r: 'auftrag', text: `Das stimmt. Schreib jetzt aber ${sp.teile.length === 2 ? 'zwei' : 'drei'} einzelne Sätze.` };
      }
    }
    // klingt gleich, ist aber ein anderes Wort
    for (const [a, b, text] of GLEICHKLANG) {
      for (const [x, y] of [[a, b], [b, a]]) {
        const re = new RegExp(`(^|[ „])${x}(?=[ ,.!?]|$)`, 'i');
        if (!re.test(voll)) continue;
        const s = voll.replace(re, (m, v) => v + (/[A-ZÄÖÜ]/.test(m.charAt(v.length)) ? cap(y) : y));
        for (const v of [s, v1 === voll ? '' : ohneFuell(grad(s), q, verben, true)]) { if (!v) continue; const u = S.urteil(sp, v), r = u.r === 'ok' ? u : S.urteil(sp, v, eigen); if (r.r === 'ok') return { r: 'auftrag', text: `Schau dir „${x}“ noch einmal an. ${text}` }; }
      }
    }
    if (t.skill === 'swrede') return null;
    // die beiden Handlungen in anderer Reihenfolge
    if (t.k === 'drei') { const s = sonder(t, 'tausch', { tausch: true }); for (const v of [voll, v2]) { const r = pruef(s, v); if (r) return r; } }
    // „muss im Bett bleiben“ statt „bleibt im Bett“
    const h = hilfsverb(da, t);
    if (h && !knapp && !(t.p.c === 'damit' && !['können', 'müssen'].includes(h)) && !(t.skill === 'swwort')) {
      const s = sonder(t, 'hilf' + h, { hilf: h }), vb = new Set(Array.from(verben).concat(S.form(h, 0), S.form(h, 2), S.form(h, 3), S.form(h, 2, 'pt'), S.form(h, 3, 'pt')));
      for (const v of uniq([voll, glatt, ohneFuell(glatt.replace(/möchte/g, 'will'), q, vb, true)])) { const r = pruef(s, v); if (r) return r; }
    }
    // „Als der Regen aufgehört hatte, gingen wir …“
    if (t.skill === 'swverb' && /(^| )(hatten?|waren?)[ ,.]/.test(da) && !/(^| )(hatten?|waren?)[ ,.]/.test(t.voll)) { const s = sonder(t, 'plus', { hilf: 'plus' }); for (const v of uniq([voll, v2])) { const r = pruef(s, v); if (r) return r; } }
    // ein Satzteil fehlt oder steht an einer anderen Stelle, als ich sie kenne
    if (!FEST.includes(t.k)) {
      for (const [x, typ] of zuletzt.teile) {
        const w = v2.split(' '), k = x.split(' '), i = w.findIndex((y, j) => k.every((z, l) => (w[j + l] || '').replace(/[.,]$/, '') === z || (!j && !l && w[0] === cap(z))));
        if (i < 0) {
          if (S.grob(v2, eigen).includes(S.grob(x))) continue;
          const s = sonder(t, 'ohne' + x, { ohne: x });
          for (const v of uniq([voll, v2])) { const r = pruef(s, v); if (r && r.r === 'ok' && t.skill === 'swverb' && 'ta'.includes(typ)) return Object.assign(r, { note: `Nur „${x}“ hast du weggelassen.` }); if (r && (r.r === 'ok' || (r.r === 'versehen' && r.art === 'punkt'))) return { r: 'auftrag', text: `Guter Satz. Es fehlt noch „${x}“.` }; }
        } else if ('tla'.includes(typ) && sp.teile.length === 1 && entbehrlich(w, i, k.length, verben)) { const r = pruef(sonder(t, 'ohne' + x, { ohne: x }), heraus(w, i, k.length).join(' ')); if (r && r.r === 'ok') return r; }
      }
    }
    return null;
  }
  /** Ein einzelner klarer Fehler: Er gilt nur als „falsch“, wenn genau seine Verbesserung eine bekannte richtige Fassung ergibt. */
  const ZWEIGESCHLECHT = /^(Bonbon|Comic|Joghurt|Ketchup|Keks|Filter|Meter|Liter|Teil|See|Laptop|Blog|Radar|Band|Leiter|Schild|Tor|Gehalt|Kiefer|Marmelade)$/;
  const TAUSCH = { ein: ['einen', 'eine'], eine: ['einen', 'ein'], einen: ['ein', 'eine'], der: ['den', 'die', 'das'], den: ['der', 'die', 'das'], die: ['den', 'das'], das: ['den', 'die'], dem: ['den', 'das', 'die'] };
  function einFehler(t, sp, da) {
    const q = t.q, verben = zuletzt.verben, w = da.split(' ');
    const gut = (v) => S.urteil(sp, v).r === 'ok' || S.urteil(sp, ohneFuell(v, q, verben, true)).r === 'ok';
    const falsch = (regel, info) => ({ r: 'falsch', regel, text: S.REGELN[regel](info), satz: 0 });
    if (t.k === 'neben') { // anderes Bindewort als verlangt, sonst alles richtig
      const m = /(^|, )(weil|da|obwohl|wenn|damit|sodass) /i.exec(da), v = m && da.replace(m[0], (y) => y.replace(m[2], /[A-Z]/.test(m[2]) ? cap(t.p.c) : t.p.c));
      if (v && v !== da && S.urteil(sp, v).r === 'ok') return { r: 'auftrag', text: `Die Wörter stehen richtig. Verbinde die Sätze aber mit „${t.p.c}“.` };
    }
    for (let i = 0; i < w.length; i++) {
      const x = w[i].replace(/[.,]$/, ''), kl = x.toLowerCase();
      if (zuletzt.trennt.has(x)) { // „Danach einsammelte ich die Stifte.“
        const [v, vor, inf] = zuletzt.trennt.get(x), l = w.slice();
        l[i] = v;
        for (let j = i + 1; j < l.length; j++) if (/[.,]$/.test(l[j]) || j === l.length - 1 || l[j + 1] === 'und') { const m = l.slice(); m[j] = m[j].replace(/([.,]?)$/, ` ${vor}$1`); if (gut(m.join(' '))) return falsch('trennbar', inf); break; }
      }
      if (TAUSCH[kl] && !(i && PRAEPOSITION.test(w[i - 1]))) { // „Einen Krimi“, nicht „Ein Krimi liest Paul“
        const no = (w.slice(i + 1).find((y) => /^[A-ZÄÖÜ]/.test(y)) || '').replace(/[^A-Za-zÄÖÜäöüß].*$/, '');
        if (!no || ZWEIGESCHLECHT.test(no)) continue;
        for (const y of TAUSCH[kl]) {
          if ((y === 'die' || kl === 'die') && /(er|el|en|chen|lein)$/.test(no)) continue; // „die Schlüssel“ kann die Mehrzahl sein
          const l = w.slice(); l[i] = x === kl ? y : cap(y);
          if (gut(l.join(' '))) return falsch(/^einen?$|^den$/.test(y) && kl !== 'eine' && kl !== 'die' ? 'fall' : 'begleiter', y);
        }
      }
      if (i + 2 < w.length && /^(weil|obwohl|wenn|damit|während|bevor|als|dass)$/.test(kl) && verben.has(w[i + 1])) { // „obwohl hat sie Urlaub“
        for (let j = i + 2; j < w.length; j++) if (/[.,]$/.test(w[j]) || j === w.length - 1) { const l = w.slice(0, i + 1).concat(w.slice(i + 2, j + 1)); l[j - 1] = l[j - 1].replace(/([.,]?)$/, ` ${w[i + 1]}$1`); if (gut(l.concat(w.slice(j + 1)).join(' '))) return falsch('verbende', kl); break; }
      }
    }
    return null;
  }
  /** wörtliche Rede: kleine Zusätze und Zeichen, die nichts mit der Regel zu tun haben */
  function redeNachsicht(t, sp, da) {
    const wie = (v) => { const r = S.urteil(sp, v); return r.r === 'ok' || r.r === 'auftrag' ? Object.assign({}, r, { note: '', soll: da }) : null; };
    if (/^[^„“]+, (dass|ob|wann|wo|wie|wer|warum|wohin|welche[rs]?|wem) [^„“]+$/.test(da) && !/[!?]$/.test(da)) return { r: 'auftrag', text: 'So berichtest du, was gesagt wurde. Schreib auf, was man wirklich hört, mit Anführungszeichen.' };
    if (/“, [^„“]+!$/.test(da)) { const r = wie(da.replace(/!$/, '.')); if (r && r.r === 'ok') return { r: 'versehen', art: 'zeichen', text: 'Fast. Der ganze Satz endet mit einem Punkt. Das Ausrufezeichen gehört nur in die Rede.', soll: da.replace(/!$/, '.') }; }
    // „Max brüllt laut: …“, „Papa erklärt mir: …“
    const ohne = da.replace(/ (laut|leise|fröhlich|traurig|wütend|freundlich|aufgeregt|begeistert|müde|stolz|erschrocken|mir|uns|ihm|ihr)(?=:|\.$)/, '').replace(/ selber(?=[ .!?“])/g, ' selbst');
    if (ohne !== da) { const r = wie(ohne); if (r) return r; }
    const innen = ohne.replace(/„[^“]*“/, (x) => x.replace(/ (bitte|denn|jetzt|endlich|schon|eigentlich|mal|doch|noch|wirklich|großen)(?=[ .!?“])/g, (y, w) => (t.q.includes(w) ? y : '')).replace(/^„(Hilfe|Achtung|Oh nein|Hey|Hallo|Du|Mama|Papa|Oh|Aua|Juhu)[,!] ([a-zäöü])/i, (y, a, b) => '„' + b.toUpperCase()));
    if (t.k === 'bericht' && innen !== da) { const r = wie(innen); if (r) return r; }
    // nur ein Komma mitten in der Rede fehlt oder ist zu viel
    const k = (n) => n.replace(/„[^“]*“/g, (x) => x.replace(/,/g, '')), m = k(da);
    if (sp.teile.length === 1) for (const n of sp.teile[0].A.keys()) if (k(n) === m) return { r: 'versehen', art: 'komma', text: 'Fast. Lies die Rede noch einmal: Ein Komma darin stimmt noch nicht.', soll: n };
    return null;
  }
  /** Antwort prüfen → { r: 'leer' | 'ok' | 'versehen' | 'auftrag' | 'falsch' | 'unklar', text, … } (Kopf von S.urteil) */
  S.check = function (t, eingabe) {
    const sp = S.spec(t), r = S.urteil(sp, eingabe);
    if (t.art === 'luecke') { // Die Tastatur schreibt das erste Wort oft groß: „Weil“ in der Lücke ist kein Fehler
      const n = S.norm(eingabe);
      if (r.r === 'versehen' && r.art === 'gross' && !/ /.test(n) && /^[A-ZÄÖÜ][a-zäöüß]+$/.test(n)) { const u = S.urteil(sp, n.charAt(0).toLowerCase() + n.slice(1)); if (u.r === 'ok') return u; }
      return r;
    }
    if (r.r !== 'unklar') return r;
    const da = S.norm(eingabe);
    return (t.skill === 'swrede' ? redeNachsicht(t, sp, da) : null) || (t.skill === 'swrede' && t.k !== 'bericht' ? null : nachsicht(t, sp, da)) || (t.skill === 'swrede' ? null : einFehler(t, sp, da)) || r;
  };
  /** Die Lösung Satz für Satz: [{ t: Text, stuecke }] und die Sammler dazu */
  function loesung(t) {
    const n = S.norm(t.voll), sp = S.spec(t);
    const teile = [sp].concat(sp.auch || []).map((x) => x.teile).find((T) => { const l = T.length === 1 ? [n] : S.saetze(n); return l.length === T.length && l.every((x, i) => T[i].A.has(x)); });
    const T = teile || sp.teile, l = teile ? (T.length === 1 ? [n] : S.saetze(n)) : null;
    return T.map((x, i) => ({ teil: x, e: l ? x.A.get(l[i]) : { t: x.erste.text, stuecke: x.erste.stuecke } }));
  }
  /** Zwei bekannte Fassungen zum Zeigen (bei „unklar“): die Lösung und eine, die anders anfängt */
  S.bekannt = function (t) {
    const L = loesung(t), out = [t.voll];
    const woerter = (x) => x.toLowerCase().replace(/[^a-zäöüß0-9 ]/g, '').split(' ').filter(Boolean);
    const mische2 = (x) => woerter(x).sort().join(' ');
    /* Wen oder was? „Das Papier schneidet Mama“ ist möglich, aber kein gutes Vorbild. */
    const schief = (x, y) => /^(das|die|ein|eine|ihr|ihre|sein|seine) [A-ZÄÖÜa-zäöüß]+ /i.test(x) && woerter(x)[1] !== woerter(y)[1];
    const neuesEr = (x, y) => woerter(x).some((w) => /^(er|sie|es)$/.test(w) && !woerter(y).includes(w));
    const wege = [(x, y) => mische2(x) === mische2(y) && !schief(x, y), (x, y) => !neuesEr(x, y) && !schief(x, y), (x, y) => L.length === 1 && !schief(x, y)];
    for (const gut of wege) {
      for (let i = L.length - 1; i >= 0 && out.length < 2; i--) {
        let versuche = 0;
        const y = L[i].e.t;
        for (const v of L[i].teil.A.values()) {
          if (v.note || S.norm(v.t) === S.norm(y) || (t.art === 'luecke' && / /.test(v.t)) || !gut(v.t, y)) continue;
          const ganz = L.map((q, j) => (j === i ? v.t : q.e.t)).join(' ');
          if (S.check(t, ganz).r === 'ok') { out.push(ganz); break; }
          if (++versuche > 20) break;
        }
      }
    }
    return out;
  };

  /* ---------------- Bausteinform (nach dem dritten „unklar“) ---------------- */
  /**
   * S.bau(t) → { art: 'wahl', stuecke: [Wort] } für Lücken oder { art: 'ordnen', gruppen: [[Stück, …], …] }: je Satz die gemischten Satzteile.
   * S.bauText(gruppen) setzt die angetippten Stücke zu Text zusammen, S.bauCheck(t, gruppen | Wort) urteilt: 'ok' | 'falsch' | 'auftrag', nie 'unklar'.
   */
  const REDESTUECK = /„|“|[:,.!?]|[^„“:,.!?]+/g;
  S.bau = function (t) {
    const L = loesung(t);
    if (t.art === 'luecke') {
      const kurz = (m) => Array.from(m.keys()).filter((x) => !/[.„]/.test(x)).map((n) => (m.get(n).t || n));
      const gut = t.voll, F = L[0].teil.F, art2 = (x) => (/ten?$/.test(x) ? 'te' : x.slice(-1));
      const p2 = t.wahl && !t.wahl.includes(gut) ? [2, 5, 0, 3].find((x) => t.wahl.some((w) => S.verb(w) && S.form(w, x).includes(gut))) : -1; // Auswahl in der Grundform: hier gleich gebeugt
      const l = t.wahl ? (p2 < 0 ? t.wahl.slice() : t.wahl.map((w) => (S.form(w, p2).includes(gut) ? gut : S.form(w, p2)[0]))) : [gut].concat(kurz(F).filter((x) => x !== gut && F.get(S.norm(x)).regel === 'passtnicht').sort((a, b) => (art2(b) === art2(gut)) - (art2(a) === art2(gut))).slice(0, 3));
      return { art: 'wahl', stuecke: mische(l, l.join('').length) };
    }
    return { art: 'ordnen', gruppen: L.map(({ e }, i) => {
      const l = e.t.includes('„') ? e.t.match(REDESTUECK).map((y) => y.trim()).filter(Boolean) : e.stuecke || e.t.replace(/\.$/, '').split(' ');
      let r = mische(l, e.t.length + i);
      if (r.length > 1 && r.join() === l.join()) r = r.slice(1).concat(r[0]);
      return r;
    }) };
  };
  S.bauLoesung = (t) => loesung(t).map((x) => x.e);
  S.bauText = (gruppen) => gruppen.map((l) => { const x = l.join(' '); return S.norm(cap(x) + (/[.!?“]$/.test(x) ? '' : '.')); }).join(' ');
  S.bauCheck = function (t, antwort) {
    const u = S.check(t, typeof antwort === 'string' ? antwort : S.bauText(antwort));
    if (u.r === 'ok' || u.r === 'versehen') return Object.assign({}, u, { r: 'ok', text: 'Richtig.' });
    if (u.r === 'falsch' || u.r === 'auftrag') return u;
    const L = loesung(t), e = (L[u.satz || 0] || L[0]).e, l = e.stuecke || e.t.split(' ');
    return { r: 'auftrag', text: `Stell die Teile noch einmal um. Du kannst so anfangen: „${cap(l[0])} …“` };
  };
  void uniq; void fest;
})();
