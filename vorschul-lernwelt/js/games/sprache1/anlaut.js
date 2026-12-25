/* ==========================================================================
   Spiel „Anlaute hören“ (anlaut) – Anfangslaute erkennen, Buchstaben zuordnen.

   Didaktik:
   - Den ersten Laut eines Wortes herauszuhören ist der Übergang von der
     Silben- zur Lautebene (phonologische Bewusstheit im engeren Sinn).
   - Gearbeitet wird über GANZE Wörter: „Welches Bild fängt so an wie Mond?“
     Die Vorlesestimme spricht isolierte Laute unzuverlässig; Buchstaben
     werden deshalb mit ihrem Namen genannt, immer mit Schlüsselwort
     („M wie Maus“) – wie in einer Anlauttabelle.
   - Nur EINDEUTIGE Anlaute (automatisch aus der geprüften Datenbank):
       · kein V (Vogel = f), kein C/Ch/Qu/X/Y
       · keine Doppellaute Ei/Eu/Au (Eis ≠ „E“, Auto ≠ „A“)
       · keine Konsonantenhäufungen (St, Sp, Pf, Schw, Kr, Br …)
       · Sch + Vokal zählt als EIN Laut (Schaf, Schuh, Schere)
       · keine Bilder mit zwei üblichen Namen (🥕 Karotte/Möhre,
         🦛 Nilpferd/Flusspferd, ⏰ Wecker/Uhr …)
   - Stufen:
       1  Bild zu Bild: 2 Bilder, deutlich verschiedene Laute
       2  Bild zu Bild: 3 Bilder, deutlich verschiedene Laute
       3  Buchstabe zum Anlaut: 3 Buchstaben mit Anlautbild („M wie Mond“)
       4  Bild zu Bild mit ähnlich klingenden Lauten (M/N, B/P, D/T, G/K,
          F/W, S/Sch/Z, L/R)
       5  Buchstabe zum Anlaut ohne Bildhilfe, 4 Buchstaben, auch ähnliche
          Laute, Sch und Selbstlaute (A, E, I, O, U)
   - Reise-Paket (Stufen 3, 5): ctx.params.letters = 'MAOL' → Ziel und Ablenker
     nur aus diesen Buchstaben (Ziel bevorzugt ein Mitlaut des Pakets).
   - Hilfe-Leiter: Flo stellt die beiden Wörter gegenüber („Mond – Kuh. Das
     klingt am Anfang anders.“) → Denkanstoß („Sag Mond ganz langsam und hör
     auf den Anfang …“) → Flo zeigt und begründet die Lösung.
     Lerninhalt für ctx.item ist der Anlaut-Buchstabe (Schlüssel „M“).
   ========================================================================== */
(function () {
  'use strict';
  const LT = window.LT;
  const U = LT.util;
  const el = U.el;
  const S = LT.s1;

  const VOWELS = ['A', 'E', 'I', 'O', 'U'];
  /** Ähnlich klingende Laute (Artikulationsort/-art ähnlich) */
  const SIMILAR = {
    M: ['N'], N: ['M'], B: ['P', 'D'], P: ['B', 'T'], D: ['T', 'B'], T: ['D', 'P'], G: ['K'], K: ['G'],
    F: ['W'], W: ['F'], S: ['Sch', 'Z'], Sch: ['S'], Z: ['S'], L: ['R'], R: ['L'], H: [],
    A: ['E'], E: ['I', 'A'], I: ['E'], O: ['U'], U: ['O'],
  };
  const isSim = (a, b) => (SIMILAR[a] || []).includes(b) || (SIMILAR[b] || []).includes(a);

  /* Buchstaben-Familien aus der geprüften Datenbank (nur eindeutige Bilder) */
  const FAM = {};
  S.words.forEach((x) => {
    if (x.x) return;
    const L = S.letterOf(x);
    if (!L) return;
    (FAM[L] = FAM[L] || []).push(x);
  });
  const LETTERS = Object.keys(FAM).filter((L) => FAM[L].length >= 2);
  const CONS = LETTERS.filter((L) => !VOWELS.includes(L));
  /** Gut hörbare (dehnbare) Laute für den Einstieg */
  const EASY = ['M', 'S', 'F', 'L', 'R', 'Sch', 'W', 'N'].filter((L) => CONS.includes(L));
  const SIM_TARGETS = CONS.filter((L) => (SIMILAR[L] || []).some((s) => LETTERS.includes(s)));

  const kindOf = (lv) => (lv === 3 || lv === 5 ? 'letter' : 'picture');
  const letterSize = (L) => (L.length > 1 ? 'long' : '');

  /** Buchstaben, die NICHT ähnlich zu `L` (und untereinander verschieden) sind */
  function clearContrasts(L, n, pool) {
    const out = [];
    for (const D of U.shuffle(pool)) {
      if (out.length >= n) break;
      if (D === L || isSim(D, L) || out.some((o) => o === D)) continue;
      out.push(D);
    }
    return out;
  }
  const wordOf = (L, avoid = []) => U.pick(FAM[L].filter((x) => !avoid.includes(x)));
  /* Wort-Einführung (LT.vocab): Mit Einführung bevorzugt Wörter, die das Kind schon kennt; die Auswahlmenge einer
     Aufgabe steuert LT.vocab.steer/steerSlots (höchstens 3 neue Bilder, die Lösung nie das einzige neue, alle vor der
     Frage vorgestellt). Im Testmodus ohne &words=1 unverändert zufällig. */
  const V = LT.vocab;
  const preferKnown = (cand) => {
    if (!V.enabled()) return cand;
    const k = cand.filter((x) => V.isMet(x.w));
    return k.length ? k : cand;
  };
  const wordOfK = (L, avoid = []) => U.pick(preferKnown(FAM[L].filter((x) => !avoid.includes(x))));
  /* Die Lösung nie als einziges neues Bild (LT.vocab, Regel b): V.steerSlots kann nur aus den vorher gewählten Ablenker-
     Buchstaben wählen, und manche Familien sind klein (N: Nase, Nashorn). Kennt das Kind dort schon alles, braucht es eine
     andere Lösung oder einen anderen Buchstaben. */
  const fits = (x, taken) => V.unmet(x) && taken.every((t) => t.e !== x.e);
  /** others (Ablenker-Buchstaben) so ändern, dass mindestens einer ein neues Bild hat: Platz i bekommt den ersten
      passenden aus pool (ohne einen solchen bleibt alles, wie es ist). */
  function withNewPicture(others, i, pool, cands, taken) {
    const hasNew = (L) => cands(L).some((x) => fits(x, taken));
    if (others.some(hasNew)) return others;
    const L = U.shuffle(pool.filter((x) => !others.includes(x) && hasNew(x)))[0];
    if (!L) return others;
    const out = others.slice();
    out[i] = L;
    return out;
  }
  /** Ist der Satz als Ganzes aufgenommen? (ohne geladene Stimme: ja) */
  function recorded(text) {
    const V = LT.voice;
    if (!V || !V.map || !V.split || !V.lookup) return true;
    return V.split(text).every((s) => !!V.lookup(s));
  }
  /** Schlüsselwort für ein Reise-Paket: bevorzugt Wörter, deren Kachel- und
      Hilfesatz („A wie Affe“, „Das ist das A, wie Affe.“) ganz aufgenommen sind. */
  function keyWordOf(L, avoid) {
    const cand = FAM[L].filter((x) => !avoid.includes(x));
    const rec = cand.filter((x) => recorded(`${L} wie ${x.w}`) && recorded(`Das ist das ${L}, wie ${x.w}.`));
    return U.pick(preferKnown(rec.length ? rec : cand));
  }

  const INTRO = {
    1: 'Wir hören ganz genau auf den Anfang von Wörtern! Hör gut zu.',
    2: 'Wir hören auf den Anfang von Wörtern. Welches Bild fängt genauso an?',
    3: 'Jetzt suchen wir den passenden Buchstaben. Jeder Buchstabe hat ein Bild – wie in einer Anlauttabelle.',
    4: 'Jetzt wird es knifflig: Manche Anfänge klingen sehr ähnlich. Hör ganz genau hin!',
    5: 'Jetzt kennst du schon viele Buchstaben! Mit welchem Buchstaben fängt das Wort an?',
  };

  /** Bilder/Buchstaben zeigen, Frage vorlesen, Kacheln benennen, dann antworten lassen. */
  async function ask(ctx, items, question, opts) {
    const box = el('div.choices.s1-choices');
    ctx.stage.appendChild(box);
    const lock = S.lock(ctx, box);
    const p = ctx.choices(items, Object.assign({ container: box, sayButton: true, size: items.length <= 3 ? 'large' : undefined, className: items.length === 4 ? 's1-grid4' : '' }, opts));
    if (ctx.index === 0) await ctx.say(INTRO[ctx.level]);
    await ctx.instruct(question);
    await S.nameTiles(ctx, box);
    ctx.setInstruction(question + ' ' + items.map((i) => i.say).join(', ') + '.');
    lock.release();
    return p;
  }

  /* ------------------------------------------------------------------
     Bild zu Bild (Stufen 1, 2, 4)
     ------------------------------------------------------------------ */
  async function pictureTask(ctx, lv) {
    // Lerninhalt = der Anlaut (Schlüssel „M“), gewählt über ctx.item
    const T = ctx.item(lv === 1 ? EASY : lv === 4 ? SIM_TARGETS : CONS, (L) => L, { avoid: lv === 1 ? 3 : 5 });
    // Frage-Bild und Lösung: mit Einführung bekannte Wörter zuerst (V.steerSlots ergänzt gleich ein unbekanntes Ablenkerbild, wenn nötig)
    const famT = U.shuffle(FAM[T].slice());
    if (V.enabled()) famT.sort((a, b) => (V.unmet(a) ? 1 : 0) - (V.unmet(b) ? 1 : 0));
    let [prompt, match] = V.enabled() ? famT.slice(0, 2) : U.sample(FAM[T], 2);
    let disLetters;
    if (lv === 4) {
      const sim = U.pick((SIMILAR[T] || []).filter((s) => LETTERS.includes(s)));
      const other = clearContrasts(T, 1, LETTERS.filter((L) => L !== sim))[0];
      // leichter (Anpassung innerhalb der Runde): nur der ähnlich klingende Ablenker
      disLetters = ctx.flow < 0 && lv === ctx.level ? [sim] : [sim, other];
    } else {
      disLetters = clearContrasts(T, lv === 1 ? 1 : 2, CONS);
    }
    // Lösung neu und kein neues Bild bei den Ablenkern: ist das Frage-Bild bekannt, tauschen beide die Rollen, sonst kommt
    // an einen Ablenker-Platz ein anderer Buchstabe (Stufe 4: der ähnlich klingende bleibt, außer er ist der einzige Ablenker –
    // die Zahl der Kacheln ändert sich nie)
    if (V.enabled() && V.unmet(match) && !disLetters.some((L) => FAM[L].some((x) => fits(x, [prompt, match])))) {
      if (!V.unmet(prompt)) [prompt, match] = [match, prompt];
      else disLetters = withNewPicture(disLetters, lv === 4 ? Math.min(1, disLetters.length - 1) : disLetters.length - 1, CONS.filter((L) => L !== T && !isSim(L, T)), (L) => FAM[L], [prompt, match]);
    }
    const dis = V.steerSlots(match, disLetters.map((L) => FAM[L]), { fixed: [prompt] }).filter(Boolean);
    // Wort-Einführung: Bild + Artikel + Wort („Das ist der Mond.“) – OHNE Anlaut-Hinweis (der Anlaut ist die Aufgabe).
    // Alle unbekannten Bilder der Auswahl (höchstens 3), gemischt; Frage-Bild und Lösung nie direkt hintereinander.
    await V.introduce(ctx, V.order([prompt, match].concat(dis), [prompt, match]));
    if (!ctx.active) return;
    const card = S.card(prompt);
    ctx.stage.appendChild(card);
    const items = [match].concat(dis).map((x) => ({ content: x.e, say: x.w, correct: x === match, x }));
    // Sätze nennen immer nur EIN Bildwort (nicht „Banane und Bein fangen mit B an.“ – das gäbe
    // tausende Paare): so ist jeder Satz eine ganze Aufnahme (speechTexts)
    await ask(ctx, items, `Welches Bild fängt so an wie ${prompt.w}?`, {
      correctSay: (it) => S.proc(ctx,
        `Richtig! ${it.x.w} fängt auch mit ${T} an.`,
        `Genau, du hast gut auf den Anfang gehört. ${it.x.w} fängt auch mit ${T} an.`),
      // Hilfe-Leiter: Klangvergleich → Denkanstoß (langsam sprechen) → vormachen
      explain: (it) => (lv === 4
        ? `Hör genau: ${prompt.w} fängt mit ${T} an. ${it.x.w} fängt mit ${S.letterOf(it.x)} an.`
        : `${prompt.w}. ${it.x.w}. Das klingt am Anfang anders.`),
      hintSay: () => `Sag ${prompt.w} ganz langsam und hör auf den Anfang. Welches Bild fängt genauso an?`,
      modelSay: () => `Schau: ${prompt.w} fängt mit ${T} an. ${match.w} fängt auch mit ${T} an.`,
      onCorrect: () => LT.ui.animate(card, 'joy'),
    });
  }

  /* ------------------------------------------------------------------
     Buchstabe zum Anlaut (Stufen 3, 5)
     ------------------------------------------------------------------ */
  /* Reise-Paket: ctx.params.letters (z. B. 'MAOL') – nur eingeführte Buchstaben.
     Nur Buchstaben mit mindestens zwei eindeutigen Anlautbildern (Ziel + Schlüsselwort);
     „SCH“ im Paket zählt als Sch. Ohne (brauchbares) Paket: null → bisheriges Verhalten. */
  function paramPack(ctx) {
    const raw = ctx && ctx.params && ctx.params.letters;
    if (!raw) return null;
    const set = [];
    const s = String(raw).toUpperCase();
    for (let i = 0; i < s.length; i++) {
      let L = s[i];
      if (s.startsWith('SCH', i)) { L = 'Sch'; i += 2; }
      if (LETTERS.includes(L) && !set.includes(L)) set.push(L);
    }
    return set.length ? set : null;
  }

  /** n Ablenker: zuerst klar verschiedene aus dem Paket, dann übrige Paket-Buchstaben
      (≠ Ziel), erst zuletzt klar verschiedene Mitlaute außerhalb des Pakets. */
  function packOthers(T, n, pack) {
    const out = clearContrasts(T, n, pack);
    U.shuffle(pack).forEach((L) => { if (out.length < n && L !== T && !out.includes(L)) out.push(L); });
    if (out.length < n) {
      clearContrasts(T, n, CONS.filter((L) => !out.includes(L) && !out.some((o) => isSim(o, L))))
        .forEach((L) => { if (out.length < n) out.push(L); });
    }
    return out.slice(0, n);
  }

  async function letterTask(ctx, lv) {
    const pack = paramPack(ctx);
    let T;
    let others;
    if (pack) {
      // Ziel bevorzugt aus den Mitlauten des Pakets (Selbstlaute nur, wenn keiner da ist)
      const packCons = pack.filter((L) => !VOWELS.includes(L));
      T = ctx.item(packCons.length ? packCons : pack, (L) => L, { avoid: Math.min(lv === 3 ? 5 : 6, Math.max(0, (packCons.length || pack.length) - 1)) });
      if (lv === 3) {
        others = packOthers(T, 2, pack);
      } else {
        const sims = U.shuffle((SIMILAR[T] || []).filter((s) => pack.includes(s))).slice(0, 2);
        others = sims.concat(packOthers(T, 3 - sims.length, pack.filter((L) => !sims.includes(L))));
      }
    } else {
      T = ctx.item(lv === 3 && U.chance(0.8) ? CONS : LETTERS, (L) => L, { avoid: lv === 3 ? 5 : 6 });
      if (lv === 3) {
        others = clearContrasts(T, 2, CONS);
      } else {
        const sims = U.shuffle((SIMILAR[T] || []).filter((s) => LETTERS.includes(s))).slice(0, 2);
        others = sims.concat(clearContrasts(T, 3 - sims.length, LETTERS.filter((L) => !sims.includes(L))));
      }
    }
    // Reise-Paket: bevorzugt Bildwörter, deren Sätze ganz aufgenommen sind (nicht Wort für Wort)
    let prompt = pack ? (U.pick(preferKnown(FAM[T].filter((x) => recorded(`Mit welchem Buchstaben fängt ${x.w} an?`)
      && recorded(`${x.w} fängt mit ${T} an. ${T} wie ${x.w}!`) && recorded(`${x.w} fängt anders an.`)))) || wordOfK(T)) : wordOfK(T);
    // Schlüsselwort je Buchstabe („M wie Mond“) – nie das gefragte Wort selbst
    const key = {};
    if (lv === 3) {
      // Stufe 3 zeigt die Schlüsselbilder an den Buchstaben: sie bilden die Auswahlmenge (Lösung = Schlüsselbild von T)
      const cands = (L) => {
        const c = FAM[L].filter((x) => x !== prompt);
        const rec = pack ? c.filter((x) => recorded(`${L} wie ${x.w}`) && recorded(`Das ist das ${L}, wie ${x.w}.`)) : c;
        return rec.length ? rec : c;
      };
      key[T] = U.pick(preferKnown(cands(T)));
      // wie bei den Bild-Stufen: die Lösung (Schlüsselbild von T) ist nie das einzige neue Bild an den Buchstaben
      if (V.enabled() && V.unmet(key[T]) && !others.some((L) => cands(L).some((x) => fits(x, [prompt, key[T]])))) {
        if (!pack && !V.unmet(prompt)) [prompt, key[T]] = [key[T], prompt];
        else others = withNewPicture(others, others.length - 1, (pack || CONS).filter((L) => L !== T && !isSim(L, T)), cands, [prompt, key[T]]);
      }
      const ks = V.steerSlots(key[T], others.map(cands), { fixed: [prompt] });
      others = others.filter((L, i) => ks[i] && (key[L] = ks[i]));
    } else {
      [T].concat(others).forEach((L) => { key[L] = pack ? keyWordOf(L, [prompt]) : wordOfK(L, [prompt]); });
    }
    // Wort-Einführung: gefragtes Wort und (Stufe 3) die Schlüsselbilder an den Buchstaben – ohne Anlaut-Hinweis;
    // gemischt, gefragtes Wort und Schlüsselbild des Ziels nie direkt hintereinander
    await V.introduce(ctx, V.order(lv === 3 ? [prompt, key[T]].concat(others.map((L) => key[L])) : [prompt], [prompt, key[T]]));
    if (!ctx.active) return;

    // Ohne geschriebenes Wort: Sonst könnte das Kind den ersten Buchstaben
    // einfach optisch vergleichen, statt auf den Anlaut zu hören.
    const card = S.card(prompt, { label: false });
    ctx.stage.appendChild(card);
    const items = [T].concat(others).map((L) => ({
      content: lv === 3
        ? el('span.s1-letter-tile', el('span.s1-letter.' + (letterSize(L) || 'short'), L), U.emoji(key[L].e, 's1-letter-key'))
        : el('span.s1-letter.big.' + (letterSize(L) || 'short'), L),
      say: lv === 3 ? `${L} wie ${key[L].w}` : L,
      aria: `${L} wie ${key[L].w}`,
      correct: L === T,
      L,
    }));
    await ask(ctx, items, `Mit welchem Buchstaben fängt ${prompt.w} an?`, {
      correctSay: () => `Richtig! ${prompt.w} fängt mit ${T} an. ${T} wie ${prompt.w}!`,
      explain: (it) => `Das ist das ${it.L}, wie ${key[it.L].w}. ${prompt.w} fängt anders an.`,
      hintSay: () => (lv === 3
        ? `Hör auf die Bilder bei den Buchstaben. Welches Bild fängt so an wie ${prompt.w}?`
        : `Sag ${prompt.w} ganz langsam. Welcher Buchstabe klingt am Anfang genauso?`),
      modelSay: () => `Schau: ${prompt.w} fängt mit ${T} an. ${T} wie ${key[T].w}.`,
      onCorrect: () => LT.ui.animate(card, 'joy'),
    });
  }

  LT.registerGame({
    id: 'anlaut',
    area: 'sprache',
    title: 'Anlaute hören',
    icon: '👂',
    levels: 5,
    rounds: 5,
    parent: {
      skill: 'Anlaute hören & Buchstaben zuordnen',
      goal: 'Ihr Kind lernt, den ersten Laut eines Wortes herauszuhören und Wörter mit gleichem Anlaut zu finden. Danach ordnet es dem Laut den passenden Buchstaben zu – wie in einer Anlauttabelle („M wie Maus“). So entsteht die Verbindung zwischen gesprochener Sprache und Schrift. Verwendet werden nur eindeutige Anlaute (kein V wie in Vogel, keine Doppellaute wie Ei/Au, keine Lauthäufungen wie St/Sp/Pf); Sch zählt als ein Laut.',
      levels: [
        'Stufe 1: Gleicher Anfang? 2 Bilder, gut unterscheidbare Laute (Mond – Maus oder Tiger?)',
        'Stufe 2: 3 Bilder, gut unterscheidbare Laute',
        'Stufe 3: Den passenden Buchstaben wählen – mit Anlautbild („M wie Mond“)',
        'Stufe 4: Ähnlich klingende Laute unterscheiden (M/N, B/P, D/T, G/K, F/W, S/Sch/Z, L/R)',
        'Stufe 5: Buchstaben ohne Bildhilfe – auch ähnliche Laute, Sch und Selbstlaute (A, E, I, O, U)',
      ],
      tip: 'Spielen Sie „Ich sehe was, was du nicht siehst, und das fängt mit mmm an.“ Sprechen Sie dabei den LAUT (mmm, sss, fff), nicht den Buchstabennamen („Em“) – die Vorlesestimme der App nennt Buchstaben mit Namen, weil sie Einzellaute nicht sauber sprechen kann. Gut zum Einstieg sind dehnbare Laute wie M, S, F, L und Sch.',
    },

    /** Alle Sätze mit Bildwörtern und Buchstaben – für die Aufnahmeliste (tools/collect-speech.js). */
    speechTexts() {
      const out = [];
      const add = (t) => { if (t && !out.includes(t)) out.push(t); };
      add('Das klingt am Anfang anders.');
      // Wort-Einführung: „Das ist der Mond.“ für alle Bildwörter dieses Spiels
      LT.vocab.speechTexts().forEach(add);
      S.words.forEach((x) => { const inf = LT.vocab.info(x); if (inf) add(LT.vocab.sentence(inf)); });
      LETTERS.forEach((L) => FAM[L].forEach((x) => {
        const w = x.w;
        add(`${w}.`);
        add(`Welches Bild fängt so an wie ${w}?`);
        add(`Sag ${w} ganz langsam und hör auf den Anfang. Welches Bild fängt genauso an?`);
        add(`${w} fängt mit ${L} an.`);
        add(`Hör genau: ${w} fängt mit ${L} an.`);
        add(`Schau: ${w} fängt mit ${L} an.`);
        add(`Richtig! ${w} fängt auch mit ${L} an.`);
        add(`Genau, du hast gut auf den Anfang gehört. ${w} fängt auch mit ${L} an.`);
        add(`${w} fängt auch mit ${L} an.`);
        add(`Mit welchem Buchstaben fängt ${w} an?`);
        add(`Richtig! ${w} fängt mit ${L} an. ${L} wie ${w}!`);
        add(`${L} wie ${w}`);
        add(`${L} wie ${w}.`);
        add(`Das ist das ${L}, wie ${w}.`);
        add(`${w} fängt anders an.`);
        add(`Hör auf die Bilder bei den Buchstaben. Welches Bild fängt so an wie ${w}?`);
        add(`Sag ${w} ganz langsam. Welcher Buchstabe klingt am Anfang genauso?`);
      }));
      return out;
    },

    async task(ctx) {
      const lv = S.lv(ctx, kindOf);
      if (lv === 3 || lv === 5) return letterTask(ctx, lv);
      return pictureTask(ctx, lv);
    },
  });
})();
