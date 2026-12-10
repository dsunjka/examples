/* ==========================================================================
   LT.vocab – Wort-Einführung: Ein Bildwort begegnet dem Kind nie zum ersten Mal in einer Abfrage.

   Flo stellt jedes neue Wort EINMAL vor, bevor es in einer Aufgabe gefragt wird: großes Bild
   (kein Text nötig – es geht ohne Lesen), Flo sagt den ganzen Satz „Das ist der Hund.“, auf
   Wunsch danach die Silben und den Anlaut. Das Bild hüpft, Flo hüpft mit; tippt das Kind das
   Bild an, sagt Flo den Satz noch einmal. Es geht automatisch weiter (kein Zwang zum Tippen).
   Gemerkt wird das im Profil (LT.progress.profile.vocab) – danach kommt das Wort nie wieder
   als Einführung (Wiederholung läuft über das vorhandene System ctx.item / dueItems).

   Einbindung in ein Spiel (Beispiel: js/games/sprache1/silben.js), am Anfang von task(ctx),
   BEVOR die Bühne gebaut wird.
   REGEL: introduce/introduceMany ist das ALLERERSTE in task() – kein await davor (nur synchrone
   Wortwahl wie ctx.item). Sonst startet das Vormachen der Engine (nach ~120 ms) vor der Szene.

       const word = chooseWord(ctx, counts);                 // Wort der Aufgabe (Objekt mit w, e, a, s)
       await LT.vocab.introduce(ctx, [word], { syl: true }); // fehlt nichts → kehrt sofort zurück
       if (!ctx.active) return;
       … Aufgabe wie bisher …

   API
     LT.vocab.key(w)                 Schlüssel: getrimmt, kleingeschrieben, Umlaute bleiben („Äpfel“ → „äpfel“)
     LT.vocab.isMet(w)               Wurde das Wort schon vorgestellt (oder war es dem Kind schon bekannt)?
     LT.vocab.markMet(w)             Als vorgestellt merken (Zähler n+1, Zeit t); speichert
     LT.vocab.info(w, fallback)      → { w, e, a, s[], anlaut, plural } oder null (ohne Bild nicht einführbar).
                                     w = Wort oder Objekt { w, e, a, s }; Quelle: LT.lexikon, sonst
                                     LT.s1.words (sprache1), sonst fallback / das Objekt selbst.
     LT.vocab.sentence(info)         „Das ist der Hund.“ bzw. „Das sind Erdbeeren.“ (ohne Artikel = Plural)
     LT.vocab.pending(items, o)      Unbekannte, einführbare Wörter aus items (Strings oder Objekte),
                                     doppelte weg, Reihenfolge bleibt; o.max (Standard 3 = eine Portion),
                                     o.keyFn, o.fallback. Gibt info-Objekte zurück.
     LT.vocab.portion(pool, wantNew=3, keyFn, o)
                                     Wortauswahl-Hilfe: alle bekannten Wörter des Pools + höchstens wantNew
                                     unbekannte (einfache zuerst: 1–2 Silben, Tiere/Obst/Essen/Spielzeug).
                                     Hat das Kind noch zu wenige bekannte (o.minKnown, Standard 6), werden
                                     weitere einfache Wörter zugelassen, damit der Pool nicht zu klein wird.
                                     Wörter ohne Bild gelten als „bekannt“ (nicht einführbar).
     LT.vocab.introduce(ctx, items, o)
                                     async. Stellt die unbekannten Wörter von items vor (max. o.max, Standard 3)
                                     und merkt sie. Rückgabe: Anzahl vorgestellter Wörter (0 = nichts zu tun
                                     oder ausgeschaltet). Optionen o: syl (Silben danach, nur ab 2 Silben),
                                     anlaut („M“-Satz „Maus fängt mit M an.“ – nur wenn dieser Satz aufgenommen ist),
                                     max, keyFn, fallback, force (Einstellung/Testmodus ignorieren),
                                     scenes (Alias für max: höchstens so viele Szenen je Aufruf).
                                     Nach dem Antippen des Bildes wartet die Szene das Ende von Flos
                                     Wiederholung ab, bevor sie endet; Pause nach jeder Szene ca. 1,2 s.
                                     Stoppbar: bricht ab, sobald ctx.active false wird (Spielabbruch); das
                                     gerade laufende Wort wird dann NICHT als bekannt gemerkt. Die Bühne ist
                                     danach wieder leer.
     LT.vocab.introduceMany(ctx, items, o)
                                     = introduce für eine Auswahlmenge (z. B. Zielbild + Ablenker einer
                                     Bildauswahl): unbekannte Wörter in der Reihenfolge von items (Ziel zuerst),
                                     höchstens eine Portion (max, Standard 3) je Aufruf. Wer mehr als 3
                                     unbekannte Bilder anbietet, tauscht Ablenker vorher gegen bekannte
                                     (siehe pickTask in silben.js) – sonst bleibt der Rest unvorgestellt.
     LT.vocab.enabled()              Einstellung wordIntro (Elternbereich „Neue Wörter vorstellen“, Standard an)
                                     – im Testmodus (?test) aus, mit &words=1 an.
     LT.vocab.force(on)              Nur Testmodus: Einführung gezielt ein-/ausschalten (null = zurück zur URL).
     LT.vocab.speechTexts()          Alle Sprechsätze (für tools/collect-speech.js und die Aufnahmeliste).
     LT.vocab.reset()                Alle Wörter wieder unbekannt (Tests).

   Zusammenspiel Vormachen: Die Szene läuft über ctx.scene() (engine.js). Das Vormachen der ersten
   Aufgabe wartet, bis sie vorbei ist, und Tippen auf das Bild zählt nicht als „Kind war schneller“.
   Die Einführung zählt nicht für Wertung und Sterne.

   Gespeichert (profile.vocab): { 'wort': { n: Begegnungen, t: zuletzt (ms) } }; wird mit dem Profil
   exportiert/importiert (js/core/progress.js). Altprofile: Wörter, die das Kind laut profile.items
   schon gekonnt hat, gelten still als bekannt (keine Einführungsflut).
   ========================================================================== */
(function () {
  'use strict';
  const LT = window.LT;
  const U = LT.util;
  const el = U.el;
  const P = () => LT.progress;
  const params = new URLSearchParams(location.search);
  const URL_WORDS = params.get('words') === '1';
  let forced = null; // Testmodus: null = URL entscheidet

  const V = {};
  // Schlüssel-Normalisierung nur an EINER Stelle: LT.progress.vocabKey (progress.js)
  const vkey = LT.progress.vocabKey;
  const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  const wordOf = (x) => (x && typeof x === 'object' ? x.w : x);

  V.key = vkey;
  V.isMet = (w) => {
    const k = vkey(wordOf(w));
    return !!k && has(P().vocab(), k);
  };
  V.markMet = function (w) {
    const k = vkey(wordOf(w));
    if (!k) return;
    const m = P().vocab();
    if (!has(m, k)) m[k] = { n: 0, t: 0 }; // P().vocab() ist ohne Prototyp: auch '__proto__' ist ein normaler Schlüssel
    const it = m[k];
    it.n++;
    it.t = Date.now();
    const keys = Object.keys(m);
    if (keys.length > P().VOCAB_MAX) keys.sort((a, b) => m[a].t - m[b].t).slice(0, keys.length - P().VOCAB_MAX).forEach((x) => delete m[x]);
    P().save();
  };
  V.reset = function () {
    P().profile.vocab = Object.create(null);
    P().save();
  };

  /* ---------------- Wortdaten ---------------- */
  let LEX = null;
  function lexIndex() {
    if (LEX || !LT.lexikon) return LEX;
    LEX = new Map();
    LT.lexikon.words.forEach((x) => LEX.set(vkey(x.w), x));
    return LEX;
  }
  /** Anlaut-Buchstabe (sprache1-Datenbank: nur eindeutige Anlaute), sonst null. */
  function anlautOf(w) {
    const S = LT.s1;
    if (!S || !S.byWord || !S.letterOf) return null;
    const x = S.byWord[w];
    return x ? S.letterOf(x) : null;
  }
  /** Wortdaten { w, e, a, s[], anlaut, plural } – null, wenn kein Bild bekannt ist. */
  V.info = function (w, fallback) {
    const own = w && typeof w === 'object' ? w : null;
    const word = String(wordOf(w) || '').trim();
    if (!word) return null;
    const lx = (lexIndex() && lexIndex().get(vkey(word))) || null;
    const s1 = LT.s1 && LT.s1.byWord ? LT.s1.byWord[word] : null;
    // nur definierte Felder überschreiben (kein undefined über Lexikon-Daten)
    const src = {};
    [lx || s1, fallback, own].forEach((o) => { if (o) Object.keys(o).forEach((k) => { if (o[k] !== undefined && o[k] !== null) src[k] = o[k]; }); });
    if (!src.e) return null;
    const isArt = (x) => x === 'der' || x === 'die' || x === 'das';
    // Artikel fehlt im eigenen Objekt: Lexikon/sprache1 kennen ihn evtl. → kein Plural
    const a = isArt(src.a) ? src.a : [lx, s1].map((o) => o && o.a).find(isArt) || '';
    const syl = Array.isArray(src.s) && src.s.length ? src.s.slice() : null;
    return { w: word, e: src.e, a, s: syl || [word], hasSyl: !!syl, anlaut: anlautOf(word), plural: !a };
  };
  /** „Das ist der Hund.“ / „Das sind Erdbeeren.“ */
  V.sentence = (inf) => (inf.plural ? `Das sind ${inf.w}.` : `Das ist ${inf.a} ${inf.w}.`);
  const anlautSentence = (inf) => `${inf.w} fängt mit ${inf.anlaut} an.`;

  /** Ist dieser Satz ganz aufgenommen (oder gibt es keine Aufnahmen → ja)? */
  function recorded(text) {
    const Vo = LT.voice;
    if (!Vo || !Vo.map || !Vo.split || !Vo.lookup) return true;
    return Vo.split(text).every((s) => !!Vo.lookup(s));
  }

  /* ---------------- Auswahl ---------------- */
  V.pending = function (items, o = {}) {
    const max = o.max == null ? 3 : o.max;
    const out = [];
    const seen = new Set();
    for (const x of Array.from(items || [])) {
      const w = o.keyFn ? o.keyFn(x) : wordOf(x);
      const k = vkey(w);
      if (!k || seen.has(k)) continue;
      seen.add(k);
      if (V.isMet(w)) continue;
      const inf = V.info(x && typeof x === 'object' ? Object.assign({}, x, { w }) : w, o.fallback);
      if (!inf) continue;
      out.push(inf);
      if (out.length >= max) break;
    }
    return out;
  };

  const EASY_CAT = ['tiere', 'obst', 'essen', 'spielzeug'];
  /** Je kleiner, desto einfacher: kurze Wörter und Alltagskategorien zuerst. */
  function ease(inf, x) {
    const lx = (lexIndex() && lexIndex().get(vkey(inf.w))) || null;
    const c = (x && x.c) || (lx && lx.c) || '';
    const cat = EASY_CAT.indexOf(c);
    return (inf.s.length <= 2 ? 0 : 10) + inf.s.length + (cat >= 0 ? 0 : 5) + (cat > 0 ? cat * 0.1 : 0);
  }
  V.portion = function (pool, wantNew = 3, keyFn, o = {}) {
    const list = Array.from(pool || []);
    const key = keyFn || wordOf;
    const minKnown = o.minKnown == null ? 6 : o.minKnown;
    const known = [];
    const fresh = [];
    for (const x of list) {
      const w = key(x);
      const inf = V.isMet(w) ? null : V.info(x && typeof x === 'object' ? Object.assign({}, x, { w }) : w, o.fallback);
      if (inf) fresh.push({ x, v: ease(inf, x) + Math.random() * 0.5 }); else known.push(x);
    }
    fresh.sort((a, b) => a.v - b.v);
    const take = Math.max(0, wantNew) + Math.max(0, minKnown - known.length);
    return known.concat(fresh.slice(0, take).map((f) => f.x));
  };

  /* ---------------- Einstellung ---------------- */
  V.enabled = function () {
    if (P().settings().wordIntro === false) return false;
    if (!LT.config.test) return true;
    return forced == null ? URL_WORDS : !!forced;
  };
  V.force = function (on) {
    if (LT.config.test) forced = on == null ? null : !!on;
    return forced;
  };

  /* ---------------- Szene ---------------- */
  V.introduce = async function (ctx, items, o = {}) {
    if (!ctx || (!o.force && !V.enabled())) return 0;
    const list = V.pending(items, o.scenes != null && o.max == null ? Object.assign({}, o, { max: o.scenes }) : o);
    if (!list.length) return 0;
    const S = LT.s1;
    let n = 0;
    await ctx.scene(async () => {
      for (let i = 0; i < list.length; i++) {
        if (!ctx.active) return;
        const inf = list[i];
        if (!(await scene(ctx, inf, o, S, i))) return;
        V.markMet(inf.w);
        n++;
        if (i < list.length - 1) await ctx.sleep(350);
      }
    });
    return n;
  };

  /** Auswahlmenge vorstellen (Bildauswahl): wie introduce – Portion max. 3, Reihenfolge = Reihenfolge von items (Ziel zuerst). */
  V.introduceMany = (ctx, items, o) => V.introduce(ctx, items, o);

  /** Eine Wortszene. false = abgebrochen. */
  async function scene(ctx, inf, o, S, idx) {
    const speak = (t, opts) => ctx.say(t, opts);
    const pic = el('button.vocab-pic', { type: 'button', 'aria-label': inf.w + ' anhören', title: inf.w + ' anhören' }, U.emoji(inf.e, 'big-emoji vocab-emoji'));
    const slot = el('div.vocab-slot');
    const box = el('div.prompt-box.vocab-intro', { 'data-vocab': inf.w }, pic, slot);
    ctx.stage.appendChild(box);
    const hop = () => {
      LT.ui.animate(pic, 'vocab-hop');
      if (LT.ui.cheer) LT.ui.cheer();
    };
    let talking = false;
    let tap = null; // laufende Wiederholung nach dem Antippen
    ctx.listen(pic, 'click', () => {
      if (talking || !ctx.active) return; // Flo spricht gerade: nicht dazwischenreden
      talking = true;
      hop();
      tap = Promise.resolve(speak(V.sentence(inf), { interrupt: true })).catch(() => {}).then(() => { talking = false; });
    });
    try {
      talking = true;
      hop();
      await speak(V.sentence(inf));
      if (!ctx.active) return false;
      // Silben: über die vorhandenen Silbenaufnahmen (S.speakSyllables-Muster), Bögen unter dem Bild
      if (o.syl && inf.hasSyl && inf.s.length > 1) {
        let sw = null;
        if (S && S.sylWord) { sw = S.sylWord(inf.s); slot.appendChild(sw); }
        await ctx.sleep(200);
        if (S && S.speakSyllables) {
          await S.speakSyllables(ctx, inf.s, { onEach: (k) => { if (sw && sw.highlight) sw.highlight(k); if (k >= 0) hop(); } });
        } else {
          for (let k = 0; k < inf.s.length && ctx.active; k++) { hop(); await speak(inf.s[k].toLowerCase(), { rate: 0.7 }); await ctx.sleep(260); }
        }
        if (!ctx.active) return false;
      }
      // Anlaut: nur mit ganz aufgenommenem Satz
      if (o.anlaut && inf.anlaut && recorded(anlautSentence(inf))) {
        await ctx.sleep(200);
        await speak(anlautSentence(inf));
        if (!ctx.active) return false;
      }
      talking = false;
      // Zeit zum Antippen (Vorschulkind: großzügig; ctx.sleep wird in der Testbeschleunigung gekürzt)
      await ctx.sleep(1200);
      // Wurde angetippt, erst das Sprechen zu Ende lassen (und danach noch kurz Luft), dann geht es weiter
      while (tap && ctx.active) {
        const t = tap;
        await t;
        if (tap === t) tap = null;
        else continue;
        if (ctx.active) await ctx.sleep(500);
      }
      return ctx.active;
    } finally {
      talking = false;
      if (box.parentNode) box.remove();
    }
  }

  /* ---------------- Aufnahmeliste ---------------- */
  V.speechTexts = function () {
    const out = [];
    const add = (t) => { if (t && !out.includes(t)) out.push(t); };
    const all = [];
    if (LT.lexikon) LT.lexikon.words.forEach((x) => all.push(x.w));
    if (LT.s1 && LT.s1.words) LT.s1.words.forEach((x) => all.push(x.w));
    all.forEach((w) => {
      const inf = V.info(w);
      if (!inf) return;
      add(V.sentence(inf));
      if (inf.anlaut) add(anlautSentence(inf));
    });
    return out;
  };

  LT.vocab = V;
})();
