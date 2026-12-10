/* ==========================================================================
   Spiel „Sortier-Profi“ (oberbegriffe) – Klassifizieren & Oberbegriffe

   Didaktik:
   - Kategorien aus dem Bild-Wort-Lexikon (Tiere, Obst, Gemüse, Fahrzeuge,
     Kleidung, Spielzeug, Musikinstrumente, Essen und Trinken, Pflanzen).
     Für jede Kategorie gibt es eine sorgfältig geprüfte Auswahl eindeutiger
     Dinge (z. B. kein Pilz bei Gemüse, keine Brille bei Kleidung, kein Roller
     bei Fahrzeugen, weil er auch Spielzeug sein kann).
   - Kategorien, die sich überschneiden, kommen nie gemeinsam vor
     (Obst/Gemüse ↔ Essen, Obst/Gemüse ↔ Pflanzen, Spielzeug ↔ Fahrzeuge/Musik).
   - Jede Zuordnung wird sprachlich begründet („Die Kuh ist ein Tier.“) –
     so wird aus dem Sortieren ein Begriff.
   - Progression (konkret → abstrakt):
       1  „Was davon ist Obst?“ – 1 aus 3 Bildern
       2  Dinge in 2 Körbe sortieren (antippen + Korb antippen ODER ziehen)
       3  Dinge in 3 Körbe sortieren
       4  Oberbegriff finden: „Apfel, Birne, Banane – das sind alles …?“
   - Wort-Einführung (LT.vocab): Jedes Ding, das zum ersten Mal vorkommt, stellt Flo vorher einmal vor
     („Das ist der Apfel.“, Bild + ganzer Satz). Höchstens 3 neue Wörter je Aufgabe, auch bei den bis zu
     6 Dingen der Sortier-Stufen: Die Wortauswahl (pickThings) nimmt zuerst bekannte Dinge, neue nur bis
     zur Portion, einfache (kurze) Wörter zuerst; reicht das nicht für 6 Dinge, wird die Aufgabe kleiner
     (mindestens ein Ding je Korb). Ohne Einführung (Testmodus, Elternschalter) bleibt alles wie zuvor.
   - Hilfe-Leiter: 1. sagen, wohin das Gewählte gehört („Das Puzzle ist ein
     Spielzeug. Wir suchen Kleidung.“), 2. Denkanstoß (Merkmal der Kategorie,
     beim Oberbegriff ohne ihn zu verraten), 3. richtige Zuordnung zeigen und
     begründen. Lerninhalt für ctx.item ist die Kategorie („Obst“).
   ========================================================================== */
(function () {
  'use strict';
  const LT = window.LT;
  const U = LT.util;
  const el = U.el;
  const S2 = LT.s2;

  /* ---------------- Kategorien ---------------- */
  const CATS = {
    tiere: {
      name: 'Tiere', icon: '🐾', q: 'Was davon ist ein Tier?', one: 'ist ein Tier', no: 'ist kein Tier', all: 'sind Tiere',
      into: 'In diesen Korb kommen die Tiere.', tip: 'Tiere leben und können sich bewegen.', ids: null,
    },
    obst: {
      name: 'Obst', icon: '🍏', q: 'Was davon ist Obst?', one: 'ist Obst', no: 'ist kein Obst', all: 'sind Obst',
      into: 'In diesen Korb kommt das Obst.', tip: 'Obst, das sind Früchte. Sie schmecken oft süß und saftig.',
      ids: ['apfel', 'birne', 'banane', 'erdbeere', 'kirsche', 'traube', 'orange', 'zitrone', 'melone', 'ananas', 'pfirsich', 'kiwi'],
    },
    gemuese: {
      name: 'Gemüse', icon: '🥗', q: 'Was davon ist Gemüse?', one: 'ist Gemüse', no: 'ist kein Gemüse', all: 'sind Gemüse',
      into: 'In diesen Korb kommt das Gemüse.', tip: 'Gemüse ist nicht so süß wie Obst. Oft kocht man es, zum Beispiel für eine Suppe.',
      ids: ['karotte', 'gurke', 'tomate', 'mais', 'kartoffel', 'brokkoli', 'zwiebel', 'salat'],
    },
    essen: {
      name: 'Essen und Trinken', icon: '🍽️', q: 'Was davon kann man essen oder trinken?', one: null, no: 'kann man nicht essen', all: null,
      into: 'In diesen Korb kommt alles zum Essen und Trinken.', tip: 'Das kann man essen oder trinken.',
      ids: ['brot', 'kaese', 'ei', 'milch', 'pizza', 'eis', 'torte', 'keks', 'honig', 'brezel', 'lutscher', 'schokolade', 'wuerstchen', 'muffin', 'donut', 'saft', 'popcorn', 'hamburger'],
    },
    fahrzeuge: {
      name: 'Fahrzeuge', icon: '🚦', q: 'Was davon ist ein Fahrzeug?', one: 'ist ein Fahrzeug', no: 'ist kein Fahrzeug', all: 'sind Fahrzeuge',
      into: 'In diesen Korb kommen die Fahrzeuge.', tip: 'Mit Fahrzeugen kommt man von einem Ort zum anderen.',
      ids: ['auto', 'bus', 'zug', 'fahrrad', 'flugzeug', 'hubschrauber', 'rakete', 'traktor', 'feuerwehrauto', 'polizeiauto', 'krankenwagen', 'schiff', 'segelboot', 'taxi', 'lastwagen', 'motorrad', 'kanu'],
    },
    kleidung: {
      name: 'Kleidung', icon: '👕', q: 'Was davon ist Kleidung?', one: 'gehört zur Kleidung', no: 'gehört nicht zur Kleidung', all: 'gehören zur Kleidung',
      into: 'In diesen Korb kommt die Kleidung.', tip: 'Kleidung trägt man am Körper.',
      ids: ['hemd', 'hose', 'kleid', 'socke', 'handschuh', 'schal', 'hut', 'kappe', 'schuh', 'stiefel', 'jacke'],
    },
    spielzeug: {
      name: 'Spielzeug', icon: '🧸', q: 'Was davon ist ein Spielzeug?', one: 'ist ein Spielzeug', no: 'ist kein Spielzeug', all: 'sind Spielzeug',
      into: 'In diesen Korb kommt das Spielzeug.', tip: 'Mit Spielzeug kann man spielen.',
      ids: ['ball', 'drachen', 'luftballon', 'puzzle', 'wuerfel', 'roboter'], // Teddy ist das Korb-Symbol
    },
    musik: {
      name: 'Musikinstrumente', label: 'Musik\u00ADinstrumente', icon: '🎵', q: 'Was davon ist ein Musikinstrument?', one: 'ist ein Musikinstrument', no: 'ist kein Musikinstrument', all: 'sind Musikinstrumente',
      into: 'In diesen Korb kommen die Musikinstrumente.', tip: 'Mit Musikinstrumenten macht man Musik.',
      ids: ['trommel', 'gitarre', 'trompete', 'klavier', 'geige', 'saxofon'],
    },
    pflanzen: {
      name: 'Pflanzen', icon: '🌱', q: 'Was davon ist eine Pflanze?', one: 'ist eine Pflanze', no: 'ist keine Pflanze', all: 'sind Pflanzen',
      into: 'In diesen Korb kommen die Pflanzen.', tip: 'Pflanzen wachsen aus der Erde.',
      ids: ['baum', 'tanne', 'tulpe', 'sonnenblume', 'rose', 'kaktus', 'kleeblatt'],
    },
  };
  /* find: was gesucht ist (Erklärung nach Fehlern); clue: Denkanstoß, ohne den Oberbegriff zu verraten */
  const EXTRA = {
    tiere: { find: 'Wir suchen ein Tier.', clue: 'Alle drei leben und können sich bewegen.' },
    obst: { find: 'Wir suchen Obst.', clue: 'Alle drei sind süße Früchte.' },
    gemuese: { find: 'Wir suchen Gemüse.', clue: 'Alle drei kann man kochen, zum Beispiel für eine Suppe.' },
    essen: { find: 'Wir suchen etwas zum Essen oder Trinken.', clue: 'Alle drei kommen auf den Tisch, wenn wir Hunger oder Durst haben.' },
    fahrzeuge: { find: 'Wir suchen ein Fahrzeug.', clue: 'Mit allen dreien kommt man von einem Ort zum anderen.' },
    kleidung: { find: 'Wir suchen Kleidung.', clue: 'Alle drei zieht man an.' },
    spielzeug: { find: 'Wir suchen ein Spielzeug.', clue: 'Mit allen dreien kann man spielen.' },
    musik: { find: 'Wir suchen ein Musikinstrument.', clue: 'Mit allen dreien kann man Musik machen.' },
    pflanzen: { find: 'Wir suchen eine Pflanze.', clue: 'Alle drei wachsen aus der Erde.' },
  };
  Object.keys(EXTRA).forEach((c) => Object.assign(CATS[c], EXTRA[c]));
  const CAT_IDS = Object.keys(CATS);
  /** Lerninhalt = Kategorie (Schlüssel „Obst“, „Tiere“ …) */
  const catKey = (c) => CATS[c].name;
  const kindOf = (lv) => (lv === 1 ? 'which' : lv === 4 ? 'term' : 'sort');
  /** Kategorien, die sich überschneiden (nie gemeinsam in einer Aufgabe). */
  const CONFLICT = [['essen', 'obst'], ['essen', 'gemuese'], ['pflanzen', 'obst'], ['pflanzen', 'gemuese'], ['spielzeug', 'fahrzeuge'], ['spielzeug', 'musik']];
  /** Einzelne Dinge, die neben einer bestimmten Kategorie missverständlich wären. */
  const EXCLUDE_NEXT_TO = {
    tiere: ['drachen'], // „Drachen“ (auch Fabeltier) nicht neben Tieren
    essen: ['fisch', 'krabbe', 'krake', 'huhn', 'hahn', 'ente', 'kuh', 'schwein', 'wildschwein', 'schaf', 'ziege', 'hirsch'], // Tiere, die man auch als Essen kennt
  };
  const conflicts = (a, b) => a === b || CONFLICT.some(([x, y]) => (x === a && y === b) || (x === b && y === a));

  /** Dinge einer Kategorie, passend zu den übrigen Kategorien der Aufgabe. */
  function itemsOf(cat, others) {
    const c = CATS[cat];
    let list = c.ids ? c.ids.map((id) => LT.lexikon.get(id)).filter(Boolean) : LT.lexikon.byCat(cat);
    const ex = new Set();
    others.forEach((o) => (EXCLUDE_NEXT_TO[o] || []).forEach((id) => ex.add(id)));
    return list.filter((w) => !ex.has(w.id));
  }
  /** k verträgliche Kategorien: die erste wählt ctx.item (Wiederholung schwieriger Kategorien). */
  function pickCats(ctx, k) {
    const first = ctx.item(CAT_IDS, catKey, { avoid: 3 });
    for (let tries = 0; tries < 50; tries++) {
      const rest = U.shuffle(CAT_IDS.filter((c) => !conflicts(first, c)));
      const res = [first];
      for (const c of rest) {
        if (res.length >= k) break;
        if (res.every((r) => !conflicts(r, c))) res.push(c);
      }
      if (res.length === k) return res;
    }
    return [first].concat(['tiere', 'fahrzeuge', 'kleidung'].filter((c) => !conflicts(first, c))).slice(0, k);
  }

  /** Dinge der Aufgabe wählen. Ohne Einführung: zufällig wie bisher. Mit Einführung: höchstens `fresh` neue
      Wörter insgesamt (Rest bekannt); je Kategorie mindestens ein Ding. cats = [{ cat, n }]. */
  function pickThings(cats, fresh = 3) {
    const V = LT.vocab;
    const intro = V.enabled();
    const out = {};
    if (!intro) { cats.forEach(({ cat, n, others }) => { out[cat] = U.sample(itemsOf(cat, others), n); }); return out; }
    const unknown = (w) => !V.isMet(w.w);
    let budget = fresh;
    const plan = cats.map(({ cat, n, others }) => {
      const list = U.shuffle(itemsOf(cat, others));
      const known = list.filter((w) => !unknown(w));
      const novel = list.filter(unknown).sort((a, b) => (a.s ? a.s.length : 2) - (b.s ? b.s.length : 2));
      return { cat, n, got: known.slice(0, n), novel };
    });
    // mindestens ein Ding je Korb, dann auffüllen (neue Wörter nur im Rahmen der Portion)
    for (let round = 0; round < 2; round++) {
      U.shuffle(plan.slice()).forEach((p) => {
        const want = round === 0 ? 1 : p.n;
        while (p.got.length < want && p.novel.length && budget > 0) { p.got.push(p.novel.shift()); budget--; }
      });
    }
    // Notfall (nichts Bekanntes und Portion aufgebraucht): ein Ding je Korb muss sein
    plan.forEach((p) => { if (!p.got.length && p.novel.length) p.got.push(p.novel.shift()); });
    plan.forEach((p) => { out[p.cat] = p.got; });
    return out;
  }
  /** Wörter einer Aufgabe vorstellen (höchstens 3 neue): das Lexikonwort trägt w, e, a. */
  const introduce = (ctx, words, solution) => LT.vocab.introduce(ctx, LT.vocab.order(words.map((w) => ({ w: w.w, e: w.e, a: w.a })), solution && { w: solution.w }));

  const Art = (w) => U.cap(w.a) + ' ' + w.w;
  const art = (w) => w.a + ' ' + w.w;
  /** Akkusativ für „… kann man essen“: „Den Käse kann man essen.“ */
  const ACC = { der: 'den', die: 'die', das: 'das' };
  const ArtAcc = (w) => U.cap(ACC[w.a] || w.a) + ' ' + w.w;
  const isDrink = (w) => ['milch', 'saft'].includes(w.id);
  /** „Die Kuh ist ein Tier.“ / „Den Saft kann man trinken.“ */
  function because(w, cat) {
    if (cat === 'essen') return `${ArtAcc(w)} kann man ${isDrink(w) ? 'trinken' : 'essen'}.`;
    return `${Art(w)} ${CATS[cat].one}.`;
  }
  /** „Der Apfel ist kein Tier.“ / „Den Ball kann man nicht essen.“ */
  function notIn(w, cat, midSentence = false) {
    const t = cat === 'essen' ? `${ArtAcc(w)} kann man nicht essen.` : `${Art(w)} ${CATS[cat].no}.`;
    return midSentence ? t.charAt(0).toLowerCase() + t.slice(1) : t;
  }
  /** „Alle drei sind Obst.“ / „Das alles kann man essen (oder trinken).“ */
  /* Ohne Aufzählung der drei Wörter („Affe, Nashorn und Bär sind Tiere.“ gäbe hunderte
     Varianten): so ist jeder Satz eine ganze Aufnahme (speechTexts). */
  function allText(words, cat) {
    if (cat !== 'essen') return `Alle drei ${CATS[cat].all}.`;
    const drinks = words.filter(isDrink).length;
    const verb = drinks === 0 ? 'essen' : drinks === words.length ? 'trinken' : 'essen oder trinken';
    return `Das alles kann man ${verb}.`;
  }
  function listText(words) {
    const names = words.map((w) => w.w);
    return names.slice(0, -1).join(', ') + ' und ' + names[names.length - 1];
  }

  /** Korb-Symbol (Kategorie) als Karte. */
  function catBadge(cat, cls = '') {
    return el('div.sort-badge' + (cls ? '.' + cls : ''), el('span.emoji.sort-badge-icon', CATS[cat].icon), el('span.sort-badge-name', CATS[cat].label || CATS[cat].name));
  }

  /* ---------------- Stufe 1: Was gehört dazu? ---------------- */
  async function whichBelongs(ctx) {
    const [cat, o1, o2] = pickCats(ctx, 3);
    // Wort-Einführung (LT.vocab.steerSlots): bekanntes Ziel bevorzugt; höchstens 3 neue Bilder je Aufgabe, das Ziel nie das
    // einzige neue. Je Korb-Ablenker ein Platz (entfällt, wenn die Grenze das nicht zulässt).
    const V = LT.vocab;
    const tAll = itemsOf(cat, [o1, o2]);
    const tKnown = V.enabled() ? tAll.filter((w) => !V.unmet(w)) : [];
    const target = U.pickFresh('sort-item-' + cat, tKnown.length ? tKnown : tAll, 4, (w) => w.id);
    const dp = V.steerSlots(target, [itemsOf(o1, [cat]), itemsOf(o2, [cat])]);
    const dists = [[dp[0], o1], [dp[1], o2]].filter(([w]) => w);
    // alle Bilder vor der Frage, gemischte Reihenfolge (ganz am Anfang, kein await davor)
    await introduce(ctx, [target].concat(dists.map(([w]) => w)), target);
    if (!ctx.active) return;
    const card = el('div.prompt-box.sort-l1-card', el('div.sort-basket-big', el('span.emoji.sort-basket-emoji', '🧺'), catBadge(cat)));
    ctx.stage.appendChild(card);
    await ctx.instruct(CATS[cat].q);
    if (!ctx.active) return;
    const items = [[target, cat]].concat(dists).map(([w, c]) => ({ content: w.e, correct: w === target, say: art(w), w, cat: c }));
    await ctx.choices(items, {
      nameFirst: true,
      sayButton: true,
      size: 'large',
      hintAfter: 2,
      // Hilfe-Leiter: wohin das Gewählte gehört + was gesucht ist → Merkmal der Kategorie → zeigen
      explain: (item) => `${because(item.w, item.cat)} ${CATS[cat].find}`,
      hintSay: CATS[cat].tip,
      modelSay: `Schau: ${because(target, cat)}`,
      correctSay: () => S2.proc(ctx, `Richtig! ${because(target, cat)}`, `Genau, du hast gut überlegt. ${because(target, cat)}`),
    });
  }

  /* ---------------- Stufe 4: Oberbegriff finden ---------------- */
  async function findTerm(ctx) {
    const [cat, o1, o2] = pickCats(ctx, 3);
    const words = pickThings([{ cat, n: 3, others: [o1, o2] }])[cat];
    await introduce(ctx, words, null);
    if (!ctx.active) return;
    const row = el('div.sort-trio', words.map((w) => el('div.sort-trio-item', U.emoji(w.e), el('span', w.w))));
    ctx.stage.appendChild(el('div.prompt-box.sort-trio-card', row));
    // jedes Wort als eigener kurzer Satz (ganze Aufnahmen), dann die Frage
    await ctx.instruct(`${words.map((w) => w.w + '.').join(' ')} Das sind alles …?`);
    if (!ctx.active) return;
    const items = [cat, o1, o2].map((c) => ({ content: catBadge(c, 'in-tile'), correct: c === cat, say: CATS[c].name, className: 'sort-termtile', aria: CATS[c].name, value: c }));
    await ctx.choices(items, {
      nameFirst: true,
      sayButton: true,
      hintAfter: 2,
      // Hilfe-Leiter: konkret am ersten Ding erklären → Denkanstoß ohne den Begriff → zeigen
      explain: (item) => `${notIn(words[0], item.value)} Was haben alle drei gemeinsam?`,
      hintSay: CATS[cat].clue,
      modelSay: `Schau, hier: ${CATS[cat].name}. ${CATS[cat].tip}`,
      correctSay: () => S2.proc(ctx, `Richtig! ${allText(words, cat)}`, `Genau, du hast gut überlegt. ${allText(words, cat)}`),
    });
  }

  /* ---------------- Stufe 2 + 3: In Körbe sortieren ---------------- */
  async function sortIntoBaskets(ctx, nCats) {
    const cats = pickCats(ctx, nCats);
    // leichter (Anpassung innerhalb der Runde): bei zwei Körben nur vier Dinge
    const perCat = nCats === 2 ? (ctx.flow < 0 ? 2 : 3) : 2;
    const things = [];
    const chosen = pickThings(cats.map((c) => ({ cat: c, n: perCat, others: cats.filter((x) => x !== c) })));
    cats.forEach((c) => chosen[c].forEach((w) => things.push({ w, cat: c })));
    const list = U.shuffle(things);
    // Wort-Einführung ganz am Anfang (kein await davor): höchstens 3 neue unter den Dingen
    await introduce(ctx, list.map((t) => t.w), null);
    if (!ctx.active) return;

    // --- Aufbau: oben die Dinge, unten die Körbe ---
    const pile = el('div.sort-pile' + (list.length > 6 ? '.many' : ''));
    const binsRow = el('div.sort-bins.n' + nCats);
    const bins = cats.map((c) => {
      const content = el('div.sort-bin-content');
      const b = el('button.sort-bin', { type: 'button', 'aria-label': 'Korb für ' + CATS[c].name },
        catBadge(c),
        el('div.sort-bin-basket', content)
      );
      b._cat = c;
      b._content = content;
      binsRow.appendChild(b);
      return b;
    });
    list.forEach((t) => {
      const node = el('button.sort-item', { type: 'button', 'aria-label': t.w.w }, U.emoji(t.w.e));
      t.node = node;
      t.wrong = 0;
      node._thing = t;
      pile.appendChild(node);
    });
    ctx.stage.appendChild(pile);
    ctx.stage.appendChild(binsRow);

    // --- Erklärung: Körbe vorstellen ---
    let busy = true;
    for (const b of bins) {
      if (!ctx.active) return;
      b.classList.add('speaking');
      await ctx.say(CATS[b._cat].into);
      b.classList.remove('speaking');
    }
    if (!ctx.active) return;
    const how = ctx.index === 0
      ? 'Tippe ein Bild an und dann den richtigen Korb. Du kannst die Bilder auch in den Korb ziehen.'
      : 'Sortiere alles in den richtigen Korb!';
    ctx.setInstruction(`Sortiere! ${bins.map((b) => CATS[b._cat].into).join(' ')} ${how}`);
    await ctx.say(how);
    busy = false;

    return new Promise((resolve) => {
      let selected = null;
      let left = list.length;

      const updateTestMarks = () => {
        list.forEach((t) => ctx.markTest(t.node, false));
        bins.forEach((b) => ctx.markTest(b, false));
        if (busy) return;
        if (selected) ctx.markTest(bins.find((b) => b._cat === selected.cat));
        else {
          const next = list.find((t) => !t.done);
          if (next) ctx.markTest(next.node);
        }
      };

      function select(t) {
        if (selected && selected !== t) selected.node.classList.remove('selected');
        selected = t;
        t.node.classList.add('selected');
        bins.forEach((b) => ctx.unhint(b));
        if (t.wrong >= 3) ctx.hint(bins.find((b) => b._cat === t.cat));
        LT.sfx.play('pop');
        ctx.say(art(t.w));
        updateTestMarks();
      }

      async function drop(t, bin) {
        if (busy || t.done) return;
        if (bin._cat === t.cat) {
          // richtig: Ding wandert in den Korb
          t.done = true;
          t.node.classList.remove('selected');
          t.node.classList.add('done');
          if (selected === t) selected = null;
          bins.forEach((b) => ctx.unhint(b));
          const mini = U.emoji(t.w.e, 'sort-mini');
          bin._content.appendChild(mini);
          LT.ui.animate(bin, 'joy');
          LT.sfx.play('correct');
          left--;
          updateTestMarks();
          if (left === 0) {
            busy = true;
            // Lerninhalte protokollieren: Kategorie gewusst, wenn kein Ding daraus falsch einsortiert wurde
            cats.forEach((c) => ctx.track(catKey(c), list.every((x) => x.cat !== c || x.wrong === 0)));
            await ctx.say(because(t.w, t.cat));
            await ctx.correct(binsRow, { say: U.pick(['Super sortiert! Alles ist im richtigen Korb.', 'Toll! Du bist ein echter Sortier-Profi!', 'Prima! Alles ist richtig sortiert.']) });
            resolve();
          } else {
            ctx.say(because(t.w, t.cat));
          }
        } else {
          busy = true;
          t.wrong++;
          LT.ui.animate(bin, 'shake');
          // Hilfe-Leiter je Ding: 1 erklären → 2 Denkanstoß → 3 richtigen Korb zeigen und begründen
          await ctx.wrong(t.node, { say: `Hmm. ${notIn(t.w, bin._cat)} Probier einen anderen Korb!` });
          t.node.classList.remove('is-wrong');
          if (t.wrong === 2 && ctx.active) {
            await ctx.say(`Überleg mal, wozu ${art(t.w)} gehört. Welcher Korb passt?`);
          } else if (t.wrong >= 3 && ctx.active) {
            const right = bins.find((b) => b._cat === t.cat);
            ctx.hint(right);
            ctx.modelShown = true;
            await ctx.say(`Schau: ${because(t.w, t.cat)} ${CATS[t.cat].tip}`);
          }
          busy = false;
          if (!t.done) { t.node.classList.add('selected'); updateTestMarks(); }
        }
      }

      // Antippen: Ding auswählen, dann Korb antippen
      list.forEach((t) => {
        t.node.addEventListener('click', () => {
          if (busy || t.done || t.node._suppressClick) return;
          select(t);
        });
      });
      bins.forEach((b) => {
        b.addEventListener('click', () => {
          if (busy) return;
          if (selected) drop(selected, b);
          else {
            LT.ui.animate(b, 'joy');
            ctx.say(`Das ist der Korb für ${CATS[b._cat].name}. Tippe zuerst ein Bild an!`);
          }
        });
      });

      // Ziehen mit Finger oder Maus (Pointer Events)
      list.forEach((t) => enableDrag(ctx, t, bins, {
        canStart: () => !busy && !t.done,
        onStart: () => select(t),
        onDrop: (bin) => drop(t, bin),
      }));

      updateTestMarks();
    });
  }

  /** Ziehen eines Dings: Geisterbild folgt dem Finger, Korb darunter leuchtet. */
  function enableDrag(ctx, t, bins, { canStart, onStart, onDrop }) {
    const node = t.node;
    let start = null;
    let ghost = null;
    let over = null;
    const binAt = (x, y) => {
      const hit = document.elementFromPoint(x, y);
      return hit ? bins.find((b) => b.contains(hit)) || null : null;
    };
    const endDrag = () => {
      if (ghost) ghost.remove();
      ghost = null;
      if (over) over.classList.remove('over');
      over = null;
      node.classList.remove('dragging');
      start = null;
    };
    ctx.onCleanup(endDrag);

    node.addEventListener('pointerdown', (e) => {
      if (!canStart() || (e.button !== undefined && e.button !== 0)) return;
      start = { x: e.clientX, y: e.clientY, id: e.pointerId };
      try { node.setPointerCapture(e.pointerId); } catch (err) { /* ignorieren */ }
    });
    node.addEventListener('pointermove', (e) => {
      if (!start || e.pointerId !== start.id) return;
      const dx = e.clientX - start.x;
      const dy = e.clientY - start.y;
      if (!ghost) {
        if (Math.hypot(dx, dy) < 10 || !canStart()) return;
        onStart();
        const r = node.getBoundingClientRect();
        ghost = el('div.sort-ghost', { style: { width: r.width + 'px', height: r.height + 'px', fontSize: r.width * 0.62 + 'px' } }, U.emoji(t.w.e));
        document.body.appendChild(ghost);
        node.classList.add('dragging');
      }
      ghost.style.left = e.clientX - ghost.offsetWidth / 2 + 'px';
      ghost.style.top = e.clientY - ghost.offsetHeight / 2 + 'px';
      const b = binAt(e.clientX, e.clientY);
      if (b !== over) {
        if (over) over.classList.remove('over');
        over = b;
        if (over) over.classList.add('over');
      }
    });
    const finish = (e) => {
      if (!start || e.pointerId !== start.id) return;
      const wasDrag = !!ghost;
      const target = wasDrag ? binAt(e.clientX, e.clientY) : null;
      endDrag();
      if (wasDrag) {
        // der Klick nach dem Loslassen soll nicht noch einmal auswählen
        node._suppressClick = true;
        ctx.timeout(() => { node._suppressClick = false; }, 350);
        if (target) onDrop(target);
      }
    };
    node.addEventListener('pointerup', finish);
    node.addEventListener('pointercancel', (e) => { if (start && e.pointerId === start.id) endDrag(); });
  }

  LT.registerGame({
    id: 'oberbegriffe',
    area: 'sprache',
    title: 'Sortier-Profi',
    icon: '🧺',
    levels: 4,
    rounds: 4,
    intro: 'Hier wird sortiert! Was gehört zusammen?',
    parent: {
      skill: 'Oberbegriffe & Klassifizieren',
      goal: 'Ihr Kind ordnet Dinge nach gemeinsamen Merkmalen und lernt Oberbegriffe wie Tiere, Obst, Gemüse, Fahrzeuge, Kleidung oder Musikinstrumente. Das ordnet den Wortschatz im Kopf (semantisches Netz), unterstützt das Gedächtnis und ist eine wichtige Grundlage für logisches Denken und Sachunterricht.',
      levels: [
        '„Was davon ist Obst?“ – das passende Bild unter dreien finden',
        'Sechs Dinge in zwei Körbe sortieren (antippen und Korb antippen oder ziehen)',
        'Sechs Dinge in drei Körbe sortieren',
        'Oberbegriff selbst finden: „Apfel, Birne, Banane – das sind alles …?“',
      ],
      tip: 'Lassen Sie Ihr Kind beim Einräumen helfen: Einkäufe nach Obst, Gemüse und Getränken sortieren, Spielsachen in Kisten, Wäsche nach Socken und Hosen. Fragen Sie nach: „Warum gehört das dazu?“',
    },

    /** Alle Sätze mit Dingen und Kategorien – für die Aufnahmeliste (tools/collect-speech.js). */
    speechTexts() {
      const out = [];
      const add = (t) => { if (t && !out.includes(t)) out.push(t); };
      ['Hmm.', 'Probier einen anderen Korb!', 'Was haben alle drei gemeinsam?', 'Das sind alles …?'].forEach(add);
      ['essen', 'trinken', 'essen oder trinken'].forEach((v) => add(`Das alles kann man ${v}.`));
      const words = new Map();
      CAT_IDS.forEach((c) => {
        const C = CATS[c];
        [C.q, C.into, C.tip, C.find, C.clue].forEach(add);
        if (C.all) add(`Alle drei ${C.all}.`);
        add(`Schau, hier: ${C.name}. ${C.tip}`);
        add(`Das ist der Korb für ${C.name}. Tippe zuerst ein Bild an!`);
        itemsOf(c, []).forEach((w) => words.set(w.id, [w, c]));
      });
      words.forEach(([w, cat]) => {
        // Wort-Einführung „Das ist der Apfel.“
        const inf = LT.vocab && LT.vocab.info({ w: w.w, e: w.e, a: w.a });
        if (inf) add(LT.vocab.sentence(inf));
        add(`${w.w}.`);
        add(because(w, cat));
        add(`Schau: ${because(w, cat)}`);
        add(`Überleg mal, wozu ${art(w)} gehört. Welcher Korb passt?`);
        CAT_IDS.forEach((c) => { if (!conflicts(cat, c)) add(notIn(w, c)); });
      });
      return out;
    },

    async task(ctx) {
      const lv = S2.lv(ctx, kindOf);
      if (lv === 1) return whichBelongs(ctx);
      if (lv === 2) return sortIntoBaskets(ctx, 2);
      if (lv === 3) return sortIntoBaskets(ctx, 3);
      return findTerm(ctx);
    },
  });
})();
