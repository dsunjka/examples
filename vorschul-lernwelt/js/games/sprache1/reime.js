/* ==========================================================================
   Spiel „Reime-Spaß“ (reime) – Reime erkennen.

   Didaktik:
   - Reimerkennung ist die erste, leichteste Stufe der phonologischen
     Bewusstheit: Das Kind lernt, vom Inhalt eines Wortes (Maus = Tier)
     wegzuhören und auf seinen KLANG zu achten.
   - Das Kind kann nicht lesen: Flo nennt zuerst jedes Bild (sonst wüsste das
     Kind nicht, ob 🐰 „Hase“ oder „Kaninchen“ heißen soll). Jede Kachel hat
     zusätzlich einen 🔊-Knopf.
   - Nach jeder Antwort wird die Erkenntnis ausgesprochen: „Maus reimt sich
     auf Haus.“ Hilfe-Leiter: 1. Fehler → Klangvergleich mit dem gewählten
     Wort („Maus – Kuh. Das klingt am Ende anders.“), 2. → Denkanstoß („Sprich
     die Wörter leise nach und hör genau auf das Ende …“), 3. → Flo zeigt und
     begründet die Lösung. Reimpaare/-gruppen sind Lerninhalte für ctx.item
     (Schlüssel „Haus – Maus“) und kommen nach Fehlern wieder.
   - Kuratierte Reimgruppen (Standardaussprache geprüft: gleicher betonter
     Vokal inkl. Länge und gleicher Auslaut). Ablenker stammen immer aus einer
     Gruppe mit ANDEREM Vokal – so entstehen keine „Fast-Reime“ (Mais/Hai),
     die ein Kind verunsichern könnten.
   - Stufen:
       1  Was reimt sich? 2 Bilder, einsilbige Wörter (Maus – Haus)
       2  Was reimt sich? 3 Bilder, einsilbige Wörter
       3  Welches Wort reimt sich NICHT? 3–4 Bilder (Odd one out)
       4  Längere Wörter: Rakete – Trompete, Krone – Zitrone, Socke – Glocke
       5  Reimpaare finden: 6 Bilder, je zwei reimen sich
   ========================================================================== */
(function () {
  'use strict';
  const LT = window.LT;
  const U = LT.util;
  const el = U.el;
  const S = LT.s1;

  /* ------------------------------------------------------------------
     Reimgruppen: v = betonter Vokal (Klangklasse), w = [Emoji, Wort, Silben]
     Jede Gruppe reimt sich vollständig. Zwischen den Gruppen gibt es KEINE
     Reime (auch keine unreinen).
     ------------------------------------------------------------------ */
  const GROUPS = [
    // einsilbig bzw. Reim auf betonter Schlusssilbe
    { v: 'au', w: [['🐭', 'Maus', 1], ['🏠', 'Haus', 1]] },
    { v: 'au', w: [['🦚', 'Pfau', 1], ['👩', 'Frau', 1]] },
    { v: 'u', w: [['🐄', 'Kuh', 1], ['👟', 'Schuh', 1]] },
    { v: 'ei', w: [['🌽', 'Mais', 1], ['🍦', 'Eis', 1], ['🍚', 'Reis', 1]] },
    { v: 'a', w: [['🐳', 'Wal', 1], ['🧣', 'Schal', 1]] },
    { v: 'u', w: [['🐶', 'Hund', 1], ['👄', 'Mund', 1]] },
    { v: 'o', w: [['🍞', 'Brot', 1], ['⛵', 'Boot', 1]] },
    { v: 'a', w: [['🐓', 'Hahn', 1], ['🦷', 'Zahn', 1], ['🦢', 'Schwan', 1]] },
    { v: 'u', w: [['🚌', 'Bus', 1], ['🥜', 'Nuss', 1]] },
    { v: 'ei', w: [['🥚', 'Ei', 1], ['🦈', 'Hai', 1], ['🦜', 'Papagei', 3]] },
    { v: 'ei', w: [['🐷', 'Schwein', 1], ['🦵', 'Bein', 1]] },
    { v: 'o', w: [['👂', 'Ohr', 1], ['🥅', 'Tor', 1]] },
    { v: 'e', w: [['⛺', 'Zelt', 1], ['🌍', 'Welt', 1], ['💰', 'Geld', 1]] },
    { v: 'e', w: [['🧚', 'Fee', 1], ['❄️', 'Schnee', 1], ['🍵', 'Tee', 1], ['🍀', 'Klee', 1]] },
    { v: 'a', w: [['✋', 'Hand', 1], ['🏖️', 'Strand', 1], ['🐘', 'Elefant', 3]] },
    // zwei- und mehrsilbig
    { v: 'o', w: [['👖', 'Hose', 2], ['🌹', 'Rose', 2], ['🥫', 'Dose', 2]] },
    { v: 'a', w: [['🐰', 'Hase', 2], ['👃', 'Nase', 2]] },
    { v: 'a', w: [['🐒', 'Affe', 2], ['🦒', 'Giraffe', 3]] },
    { v: 'au', w: [['🍇', 'Traube', 2], ['🕊️', 'Taube', 2], ['🔩', 'Schraube', 2]] },
    { v: 'ei', w: [['🧼', 'Seife', 2], ['🎀', 'Schleife', 2]] },
    { v: 'o', w: [['🧦', 'Socke', 2], ['🔔', 'Glocke', 2]] },
    { v: 'e', w: [['🚀', 'Rakete', 3], ['🎺', 'Trompete', 3]] },
    { v: 'o', w: [['👑', 'Krone', 2], ['🍋', 'Zitrone', 3], ['🍉', 'Melone', 3]] },
    { v: 'a', w: [['🍌', 'Banane', 3], ['🚩', 'Fahne', 2]] },
    { v: 'i', w: [['👓', 'Brille', 2], ['🦗', 'Grille', 2]] },
    { v: 'a', w: [['👜', 'Tasche', 2], ['🍼', 'Flasche', 2]] },
    { v: 'i', w: [['🏝️', 'Insel', 2], ['🖌️', 'Pinsel', 2]] },
    { v: 'ü', w: [['🌉', 'Brücke', 2], ['🦟', 'Mücke', 2]] },
    { v: 'o', w: [['☎️', 'Telefon', 3], ['🎤', 'Mikrofon', 3]] },
  ];

  /* Wort-Einführung (LT.vocab): Diese Wörter stehen weder im Lexikon noch in der sprache1-Datenbank – ihren Artikel
     liefert das Spiel selbst („Das ist die Frau.“). Alle anderen Wörter holt LT.vocab aus LT.lexikon / LT.s1.byWord. */
  const ART = {
    Frau: 'die', Reis: 'der', Boot: 'das', Nuss: 'die', Tor: 'das', Welt: 'die', Geld: 'das', Fee: 'die', Schnee: 'der',
    Tee: 'der', Klee: 'der', Strand: 'der', Schraube: 'die', Fahne: 'die', Grille: 'die', Brücke: 'die',
  };
  const V = LT.vocab;
  const ALL = [];
  GROUPS.forEach((g, gi) => {
    g.items = g.w.map(([e, w, n]) => {
      const x = { e: S.fe0f(e), w, n, g: gi, v: g.v };
      if (ART[w]) x.a = ART[w];
      ALL.push(x);
      return x;
    });
  });
  const groupIdx = GROUPS.map((g, i) => i);
  const groupKey = (gi) => GROUPS[gi].items.map((x) => x.w).join(' – ');

  /* Reimpaare (ungeordnet) als Lerninhalte für ctx.item – Schlüssel „Haus – Maus“.
     MONO: beide Wörter einsilbig (Stufen 1–2), MULTI: mindestens ein längeres Wort (Stufe 4). */
  const MONO_PAIRS = [];
  const MULTI_PAIRS = [];
  GROUPS.forEach((g) => {
    for (let i = 0; i < g.items.length; i++) {
      for (let k = i + 1; k < g.items.length; k++) {
        const pair = [g.items[i], g.items[k]];
        if (pair.every((x) => x.n === 1)) MONO_PAIRS.push(pair);
        else MULTI_PAIRS.push(pair);
      }
    }
  });
  const pairKey = (p) => p.map((x) => x.w).join(' – ');

  /** Aufgabenart je Stufe (die Bedienung wechselt innerhalb einer Runde nie, s. S.lv) */
  const KIND = { 1: 'what', 2: 'what', 3: 'odd', 4: 'what', 5: 'pairs' };
  const kindOf = (lv) => KIND[lv];

  const INTRO = {
    1: 'Wir suchen Reime! Wörter reimen sich, wenn sie am Ende gleich klingen – wie Maus und Haus.',
    2: 'Wir suchen Reime! Hör gut zu, welches Wort am Ende gleich klingt.',
    3: 'Jetzt wird es knifflig: Fast alle Wörter reimen sich – nur eines nicht. Findest du es?',
    4: 'Jetzt kommen längere Wörter. Hör ganz genau auf das Ende!',
    5: 'Hier reimen sich immer zwei Bilder. Tippe zwei Bilder an, die sich reimen!',
  };

  /* ------------------------------------------------------------------
     Auswahl-Helfer
     ------------------------------------------------------------------ */
  /** n Ablenker: anderer Vokal als `v`, jede aus einer anderen Gruppe. */
  function distractors(v, n, filter, excludeGroups = []) {
    const usedG = new Set(excludeGroups);
    const out = [];
    for (const x of knownFirst(U.shuffle(ALL.filter((y) => y.v !== v && filter(y))))) {
      if (out.length >= n) break;
      if (usedG.has(x.g)) continue;
      usedG.add(x.g);
      out.push(x);
    }
    return out;
  }
  /** Zwei Wörter, die sich nicht reimen: einzeln nennen (statt „Maus – Kuh.“ – das gäbe
      tausende Paare), dann die Erklärung. Jeder Satz ist eine ganze Aufnahme. */
  const differ = (a, b) => `${a}. ${b}. Das klingt am Ende anders.`;
  /** Mit Einführung: dem Kind schon bekannte Wörter zuerst (höchstens 3 neue Bilder je Aufgabe); sonst unverändert. */
  const knownFirst = (list) => (V.enabled() ? list.filter((x) => V.isMet(x.w)).concat(list.filter((x) => !V.isMet(x.w))) : list);
  /** Einführung der Bilder einer Aufgabe: „Das ist die Maus.“ – Reihenfolge so, dass Zielwort und Reimwort nicht
      direkt aufeinander folgen (das Reimen hörbar zu machen ist die Aufgabe). Ganz am Anfang von task(). */
  const intro = (ctx, list) => V.introduceMany(ctx, list);
  const join = (list) => (list.length <= 1 ? list.join('') : list.slice(0, -1).join(', ') + ' und ' + list[list.length - 1]);

  /** Bilder zeigen, Frage vorlesen, Bilder benennen, dann antworten lassen. */
  async function askChoices(ctx, items, question, opts) {
    const box = el('div.choices.s1-choices');
    ctx.stage.appendChild(box);
    const lock = S.lock(ctx, box);
    const p = ctx.choices(items, Object.assign({ container: box, sayButton: true, size: items.length <= 3 ? 'large' : undefined, className: items.length === 4 ? 's1-grid4' : '' }, opts));
    if (ctx.index === 0) await ctx.say(INTRO[ctx.level]);
    await ctx.instruct(question);
    await S.nameTiles(ctx, box);
    // Für „Nochmal hören“: Frage UND Bildnamen
    ctx.setInstruction(question + ' ' + items.map((i) => i.say).join(', ') + '.');
    lock.release();
    return p;
  }

  /* ------------------------------------------------------------------
     Stufen 1, 2, 4: Was reimt sich auf …?
     ------------------------------------------------------------------ */
  async function whatRhymes(ctx, lv) {
    const multi = lv === 4;
    // Knobel-Aufgabe innerhalb der Aufgabenart: ein Ablenker mehr; leichter: einer weniger
    const extra = ctx.flow > 0 && lv === ctx.level ? 1 : 0;
    let target, rhyme, dis;
    if (!multi) {
      const pair = ctx.item(MONO_PAIRS, pairKey);
      [target, rhyme] = U.shuffle(pair);
      dis = distractors(target.v, (lv === 1 ? 1 : 2) + extra, (y) => y.n === 1);
    } else {
      const pair = ctx.item(MULTI_PAIRS, pairKey);
      // Zielwort ist (wie im Bild gezeigt) ein längeres Wort
      const longs = pair.filter((x) => x.n >= 2);
      target = U.pick(longs);
      rhyme = pair.find((x) => x !== target);
      // Ein Ablenker hat die gleiche Länge wie das Reimwort (keine Längen-Abkürzung)
      const d1 = distractors(target.v, 1, (y) => y.n === rhyme.n, [target.g]);
      const n2 = (ctx.flow < 0 ? 0 : 1) + extra;
      const d2 = distractors(target.v, n2, (y) => y.n >= 2, [target.g].concat(d1.map((d) => d.g)));
      dis = d1.concat(d2);
    }
    // Einführung: Zielwort zuerst, Reimwort zuletzt (dazwischen die Ablenker)
    await intro(ctx, [target].concat(dis, [rhyme]));
    if (!ctx.active) return;
    const card = S.card(target);
    ctx.stage.appendChild(card);
    const items = [rhyme].concat(dis).map((x) => ({ content: x.e, say: x.w, correct: x === rhyme, x }));
    await askChoices(ctx, items, `Was reimt sich auf ${target.w}?`, {
      correctSay: (it) => S.proc(ctx, S.vary('reime-ok', [
        `Richtig! ${target.w} reimt sich auf ${it.x.w}.`,
        `Genau! ${target.w} – ${it.x.w}. Das reimt sich!`,
        `Super! ${target.w} und ${it.x.w} klingen am Ende gleich.`,
      ]), `Richtig, du hast genau auf das Ende gehört: ${target.w} – ${it.x.w}.`),
      // Hilfe-Leiter: Klangvergleich → Denkanstoß (aufs Ende hören) → vormachen
      explain: (it) => differ(target.w, it.x.w),
      hintSay: () => `Sprich die Wörter leise nach und hör genau auf das Ende: ${target.w}.`,
      modelSay: () => `Schau: ${target.w} – ${rhyme.w}. Beide klingen am Ende gleich. Das reimt sich!`,
      onCorrect: () => LT.ui.animate(card, 'joy'),
    });
  }

  /* ------------------------------------------------------------------
     Stufe 3: Welches Wort reimt sich nicht?
     ------------------------------------------------------------------ */
  async function oddOneOut(ctx) {
    const gi = ctx.item(groupIdx, groupKey);
    const g = GROUPS[gi];
    // leichter: nur zwei Reimwörter; Knobel-Aufgabe: möglichst drei
    const k = g.items.length >= 3 && ctx.flow >= 0 && (ctx.flow > 0 || U.chance(0.6)) ? 3 : 2;
    const rhymers = knownFirst(U.shuffle(g.items.slice())).slice(0, k);
    const len = rhymers[0].n;
    let odd = distractors(g.v, 1, (y) => y.n === len, [gi])[0] || distractors(g.v, 1, () => true, [gi])[0];
    // Einführung in gemischter Reihenfolge: das abweichende Wort ist daraus nicht abzulesen
    await intro(ctx, U.shuffle(rhymers.concat([odd])));
    if (!ctx.active) return;
    const items = rhymers.concat([odd]).map((x) => ({ content: x.e, say: x.w, correct: x === odd, x }));
    ctx.stage.appendChild(el('div.s1-head', U.emoji('👂'), el('span', 'Was reimt sich nicht?')));
    // in fester Reihenfolge (wie in der Reimgruppe) → endlich viele ganze Sätze (speechTexts)
    const names = g.items.filter((x) => rhymers.includes(x)).map((x) => x.w);
    await askChoices(ctx, items, 'Hör gut zu! Welches Wort reimt sich nicht?', {
      correctSay: () => S.proc(ctx, S.vary('reime-odd-ok', [
        `Richtig! ${join(names)} reimen sich. ${odd.w} reimt sich nicht.`,
        `Genau! ${odd.w} klingt am Ende anders.`,
      ]), `Richtig, du hast genau auf das Ende gehört: ${odd.w} reimt sich nicht.`),
      explain: (it) => {
        const other = rhymers.find((x) => x !== it.x);
        return `${it.x.w} – ${other.w}. Die zwei reimen sich. Wir suchen das Wort, das am Ende anders klingt.`;
      },
      hintSay: () => 'Sprich jedes Wort leise nach. Welches klingt am Ende anders als die anderen?',
      modelSay: () => `Schau: ${join(names)} reimen sich. ${odd.w} klingt am Ende anders.`,
    });
  }

  /* ------------------------------------------------------------------
     Stufe 5: Reimpaare finden (eigene Bedienung)
     ------------------------------------------------------------------ */
  async function pairs(ctx) {
    // drei Gruppen mit verschiedenen Vokalen → keine Verwechslungsgefahr;
    // die erste Gruppe wählt ctx.item (Wiederholung früherer Fehler)
    const chosen = [ctx.item(groupIdx, groupKey)];
    // Mit Einführung: Gruppen mit den meisten bekannten Wörtern zuerst (wenige neue Bilder je Aufgabe)
    const unknownIn = (gi) => GROUPS[gi].items.filter((x) => !V.isMet(x.w)).length;
    const order = U.shuffle(groupIdx);
    if (V.enabled()) order.sort((a, b) => unknownIn(a) - unknownIn(b));
    for (const gi of order) {
      if (chosen.length >= 3) break;
      if (chosen.some((c) => GROUPS[c].v === GROUPS[gi].v)) continue;
      chosen.push(gi);
    }
    const missed = new Set(); // Gruppen, bei denen etwas schiefging
    const cards = U.shuffle(chosen.flatMap((gi) => knownFirst(U.shuffle(GROUPS[gi].items.slice())).slice(0, 2)));
    // Einführung in der (gemischten) Reihenfolge der Bilder: Paare sind daraus nicht abzulesen
    await intro(ctx, cards);
    if (!ctx.active) return;
    const head = el('div.s1-head', U.emoji('🎵'), el('span', 'Finde die Reimpaare!'));
    const grid = el('div.s1-pairs');
    const tiles = cards.map((c) => {
      const t = LT.ui.tile(c.e, { say: c.w });
      t._c = c;
      grid.appendChild(t);
      return t;
    });
    ctx.stage.append(head, grid);
    const lock = S.lock(ctx, grid);

    let sel = null;
    let busy = false;
    let found = 0;
    let colorIdx = 0;
    let finish;
    const done = new Promise((r) => (finish = r));
    const open = () => tiles.filter((t) => !t.classList.contains('s1-matched'));
    const partnerOf = (t) => open().find((o) => o !== t && o._c.g === t._c.g);

    // Immer genau das nächste richtige Bild markieren (Testmodus und Vormachen beim ersten Spielen)
    function updateMark() {
      tiles.forEach((t) => ctx.markTest(t, false));
      if (busy || lock.locked) return;
      const next = sel ? partnerOf(sel) : open()[0];
      if (next) ctx.markTest(next, true);
    }

    /** Hilfe-Stufe 3: Flo wählt ein Bild aus und zeigt den Reimpartner. */
    async function model() {
      const a = sel || open()[0];
      const b = partnerOf(a);
      if (!a || !b) return;
      tiles.forEach((t) => t.classList.remove('s1-sel'));
      sel = a;
      a.classList.add('s1-sel');
      ctx.hint(b);
      ctx.modelShown = true;
      await ctx.say(`Schau: ${a._c.w} – ${b._c.w}. Beide klingen am Ende gleich. Tippe ${b._c.w} an!`);
    }

    tiles.forEach((t) => {
      t.addEventListener('click', async () => {
        if (busy || lock.locked || t.classList.contains('s1-matched') || !ctx.active) return;
        if (sel === t) {
          // nochmal antippen = abwählen
          t.classList.remove('s1-sel');
          sel = null;
          ctx.say(t._c.w);
          updateMark();
          return;
        }
        if (!sel) {
          sel = t;
          t.classList.add('s1-sel');
          LT.sfx.play('pop');
          ctx.say(t._c.w);
          updateMark();
          return;
        }
        const a = sel;
        const b = t;
        busy = true;
        updateMark();
        b.classList.add('s1-sel');
        if (a._c.g === b._c.g) {
          const pc = 's1-pc' + colorIdx++;
          [a, b].forEach((x) => {
            ctx.unhint(x);
            x.classList.remove('s1-sel');
            x.classList.add('s1-matched', pc);
          });
          sel = null;
          found++;
          ctx.track(groupKey(a._c.g), !missed.has(a._c.g));
          await ctx.correct(b, { say: `${a._c.w} – ${b._c.w}. Das reimt sich!` });
          a.classList.add('is-correct');
          if (found >= 3) {
            await ctx.say(S.vary('reime-alle', ['Super! Du hast alle Reimpaare gefunden!', 'Klasse! Alle Reime gefunden!']));
            finish();
            return;
          }
        } else {
          missed.add(a._c.g);
          missed.add(b._c.g);
          // Stufe 1: Klangvergleich
          await ctx.wrong(null, { say: differ(a._c.w, b._c.w) });
          LT.ui.animate(a, 'shake');
          LT.ui.animate(b, 'shake');
          a.classList.remove('s1-sel');
          b.classList.remove('s1-sel');
          sel = null;
          if (ctx.helpStep === 2) {
            // Stufe 2: Denkanstoß (Strategie, nicht die Lösung)
            await ctx.say('Tippe ein Bild an und sprich das Wort leise nach. Dann such ein Wort, das am Ende genauso klingt.');
          } else if (ctx.helpStep >= 3) {
            await model();
          }
        }
        busy = false;
        updateMark();
      });
    });

    if (ctx.index === 0) await ctx.say(INTRO[5]);
    await ctx.instruct('Finde die Reimpaare! Tippe zwei Bilder an, die sich reimen.');
    // Bilder benennen
    for (const t of tiles) {
      if (!ctx.active) return;
      t.classList.add('speaking');
      await ctx.say(t._c.w);
      t.classList.remove('speaking');
      await ctx.sleep(120);
    }
    ctx.setInstruction('Finde die Reimpaare! ' + cards.map((c) => c.w).join(', ') + '.');
    lock.release();
    updateMark();
    await done;
  }

  LT.registerGame({
    id: 'reime',
    area: 'sprache',
    title: 'Reime-Spaß',
    icon: '🎵',
    levels: 5,
    rounds: 5,
    parent: {
      skill: 'Reime erkennen (phonologische Bewusstheit)',
      goal: 'Ihr Kind lernt, auf den Klang von Wörtern zu hören statt nur auf ihre Bedeutung: Wörter reimen sich, wenn sie ab dem betonten Vokal gleich klingen (Maus – Haus). Reime zu erkennen ist der Einstieg in die phonologische Bewusstheit – eine der wichtigsten Grundlagen für das Lesen- und Schreibenlernen.',
      levels: [
        'Stufe 1: Was reimt sich? 2 Bilder, kurze Wörter (Maus – Haus, Kuh – Schuh)',
        'Stufe 2: Was reimt sich? 3 Bilder zur Auswahl',
        'Stufe 3: Welches Wort reimt sich nicht? (3–4 Bilder)',
        'Stufe 4: Längere Wörter (Rakete – Trompete, Krone – Zitrone, Socke – Glocke)',
        'Stufe 5: Reimpaare finden – 6 Bilder, je zwei reimen sich',
      ],
      tip: 'Reimen Sie im Alltag: „Ich kenne ein Wort, das reimt sich auf Maus …“ Lesen Sie Reimgeschichten und Kinderverse vor und lassen Sie Ihr Kind das letzte Reimwort ergänzen. Auch Quatschreime („Tisch – Wisch – Pisch“) sind ausdrücklich erlaubt: Sie zeigen, dass Ihr Kind auf den Klang achtet!',
    },

    /** Alle Sätze mit Wörtern (Reimpaare, Erklärungen, Lob) – für die Aufnahmeliste. */
    speechTexts() {
      const out = [];
      const add = (t) => { if (t && !out.includes(t)) out.push(t); };
      ALL.forEach((x) => {
        // Wort-Einführung: „Das ist die Frau.“ (Artikel aus Lexikon/sprache1 bzw. ART)
        const inf = LT.vocab.info(x);
        if (inf) add(LT.vocab.sentence(inf));
        add(x.w); add(x.w + '.');
        add(`Was reimt sich auf ${x.w}?`);
        add(`Sprich die Wörter leise nach und hör genau auf das Ende: ${x.w}.`);
        add(`${x.w} klingt am Ende anders.`);
        add(`Genau! ${x.w} klingt am Ende anders.`);
        add(`${x.w} reimt sich nicht.`);
        add(`Richtig, du hast genau auf das Ende gehört: ${x.w} reimt sich nicht.`);
      });
      add('Das klingt am Ende anders.');
      GROUPS.forEach((g) => {
        const it = g.items;
        it.forEach((a) => it.forEach((b) => {
          if (a === b) return;
          const A = a.w, B = b.w;
          add(`Richtig! ${A} reimt sich auf ${B}.`);
          add(`Genau! ${A} – ${B}. Das reimt sich!`);
          add(`Super! ${A} und ${B} klingen am Ende gleich.`);
          add(`Richtig, du hast genau auf das Ende gehört: ${A} – ${B}.`);
          add(`Schau: ${A} – ${B}. Beide klingen am Ende gleich. Das reimt sich!`);
          add(`Schau: ${A} – ${B}. Beide klingen am Ende gleich. Tippe ${B} an!`);
          add(`${A} – ${B}. Das reimt sich!`);
          add(`${A} – ${B}. Die zwei reimen sich. Wir suchen das Wort, das am Ende anders klingt.`);
        }));
        // Teilgruppen (2 oder 3 Wörter) in Gruppenreihenfolge
        const subsets = [];
        for (let m = 1; m < (1 << it.length); m++) {
          const sub = it.filter((x, i) => m & (1 << i));
          if (sub.length >= 2 && sub.length <= 3) subsets.push(sub.map((x) => x.w));
        }
        subsets.forEach((names) => {
          add(`${join(names)} reimen sich.`);
          add(`Schau: ${join(names)} reimen sich.`);
        });
      });
      return out;
    },

    async task(ctx) {
      const lv = S.lv(ctx, kindOf);
      if (lv === 5) return pairs(ctx);
      if (lv === 3) return oddOneOut(ctx);
      return whatRhymes(ctx, lv);
    },
  });
})();
