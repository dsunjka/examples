/* ==========================================================================
   LT.vocab – Wort-Einführung: Ein Bildwort begegnet dem Kind nie zum ersten Mal in einer Abfrage.

   Flo stellt jedes neue Wort EINMAL vor, bevor es in einer Aufgabe gefragt wird: großes Bild
   (kein Text nötig – es geht ohne Lesen), Flo sagt den ganzen Satz „Das ist der Hund.“ Das Bild
   hüpft, Flo hüpft mit; tippt das Kind das Bild an, sagt Flo den Satz noch einmal. Es geht
   automatisch weiter (kein Zwang zum Tippen). Silben und Anlaut werden NIE vorgesprochen (das ist
   meist die Aufgabe). Gemerkt wird das im Profil (LT.progress.profile.vocab) – danach kommt das Wort
   nie wieder als Einführung (Wiederholung läuft über das vorhandene System ctx.item / dueItems).

   ZENTRALES PRINZIP für jede Auswahlmenge (Kacheln einer Aufgabe: Ziel + Ablenker + feste Karten):
     (a) höchstens 3 unbekannte Wörter, und ALLE werden vor der Frage eingeführt (nie ein Bild
         unvorgestellt in der Abfrage);
     (b) die Lösung ist nie das einzige neue Wort: ist sie unbekannt, ist (wenn der Pool es hergibt)
         mindestens ein Ablenker ebenfalls unbekannt; ist sie bekannt, sind die Ablenker bekannt-bevorzugt.
         Die Einführungsreihenfolge ist gemischt, Ziel und Lösung/Reim/Gegenteil stehen nie direkt
         hintereinander.
   Das setzen V.steer / V.steerSlots (Auswahl) und V.order (Reihenfolge) um; kann die Grenze nicht
   gehalten werden (neues Kind, kaum bekannte Wörter), gibt es weniger Kacheln statt mehr neuer Wörter.

   Einbindung in ein Spiel (Beispiel: js/games/sprache1/roboter.js), am Anfang von task(ctx),
   BEVOR die Bühne gebaut wird.
   REGEL: introduce ist das ALLERERSTE in task() – kein await davor (nur synchrone Wortwahl wie
   ctx.item). Sonst startet das Vormachen der Engine (nach ~120 ms) vor der Szene.

       const dis = LT.vocab.steer(target, pool, 3);                       // Ablenker: ≤ 3 neue, Ziel nie allein neu
       await LT.vocab.introduce(ctx, LT.vocab.order([target, ...dis], target));  // fehlt nichts → kehrt sofort zurück
       if (!ctx.active) return;
       … Aufgabe wie bisher …

   API
     LT.vocab.key(w)                 Schlüssel: getrimmt, kleingeschrieben, Umlaute bleiben („Äpfel“ → „äpfel“)
     LT.vocab.isMet(w)               Wurde das Wort schon vorgestellt (oder war es dem Kind schon bekannt)?
     LT.vocab.markMet(w)             Als vorgestellt merken (Zähler n+1, Zeit t); speichert
     LT.vocab.info(w, fallback)      → { w, e, a, s[], plural } oder null (ohne Bild nicht einführbar).
                                     w = Wort oder Objekt { w, e, a, s }; Quelle: LT.lexikon, sonst
                                     LT.s1.words (sprache1), sonst fallback / das Objekt selbst; Artikel
                                     notfalls aus V.ART (eine gemeinsame Tabelle für alle Spiele).
     LT.vocab.sentence(info)         „Das ist der Hund.“ bzw. „Das sind Erdbeeren.“ (ohne Artikel = Plural)
     LT.vocab.unmet(x, o)            Unbekannt und einführbar?
     LT.vocab.pending(items, o)      Unbekannte, einführbare Wörter aus items (Strings oder Objekte),
                                     doppelte weg, Reihenfolge bleibt; o.max (Standard 3 = eine Portion),
                                     o.keyFn, o.fallback. Gibt info-Objekte zurück.
     LT.vocab.steer(target, pool, n, o)
                                     Ablenker wählen (siehe Prinzip): bis zu n aus pool, Ziel = target (die Lösung).
                                     o.fixed: weitere feste Karten (z. B. Frage-Bild), o.max (Standard 3), o.keyFn,
                                     o.fallback, o.fresh (eigene Prüfung „unbekannt?“, Wörter ohne Lexikonbild),
                                     o.solution=false (target ist nicht die Lösung), o.force. Ohne Einführung
                                     (Testmodus ohne &words=1): zufällige Ablenker.
     LT.vocab.steerSlots(target, slots, o)
                                     wie steer, je Ablenker-Platz eine eigene Kandidatenliste (z. B. ein Wort je
                                     Anlaut-Familie); Rückgabe je Platz ein Wort oder null (Platz entfällt);
                                     o.n: nur so viele Plätze besetzen (bekannte zuerst).
     LT.vocab.order(items, solution, o)
                                     Einführungsreihenfolge: gemischt; unter den unbekannten stehen Lösungs-Wörter
                                     (solution: Wort/Objekt/Liste, z. B. Frage-Wort + Lösung) nie direkt
                                     hintereinander; o.apart(a, b) für weitere Paare (z. B. Reimpartner).
     LT.vocab.introduce(ctx, items, o)
                                     async. Stellt die unbekannten Wörter von items vor (max. o.max, Standard 3,
                                     in der Reihenfolge von items) und merkt sie. Rückgabe: Anzahl vorgestellter
                                     Wörter (0 = nichts zu tun oder ausgeschaltet). Optionen o: max, keyFn, fallback,
                                     force (Einstellung/Testmodus ignorieren), render (eigene Szene für Wörter ohne
                                     Lexikonbild, mit o.fresh/o.keyFn; so stellt gegensaetze die Pole vor).
                                     Nach dem Antippen des Bildes wartet die Szene das Ende von Flos
                                     Wiederholung ab, bevor sie endet; Pause nach jeder Szene ca. 1,2 s.
                                     Stoppbar: bricht ab, sobald ctx.active false wird (Spielabbruch); das
                                     gerade laufende Wort wird dann NICHT als bekannt gemerkt. Die Bühne ist
                                     danach wieder leer.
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
    P().save(true);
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
  /* Artikel für Bildwörter, die weder im Lexikon noch in der sprache1-Datenbank stehen – EINE gemeinsame Tabelle für alle
     Spiele („Das ist die Frau.“). Wörter hier ergänzen statt je Spiel eine eigene Tabelle zu pflegen. */
  V.ART = {
    Frau: 'die', Reis: 'der', Boot: 'das', Nuss: 'die', Tor: 'das', Welt: 'die', Geld: 'das', Fee: 'die', Schnee: 'der',
    Tee: 'der', Klee: 'der', Strand: 'der', Schraube: 'die', Fahne: 'die', Grille: 'die', Brücke: 'die',
    Mama: 'die', Papa: 'der', Oma: 'die', Opa: 'der', Lupe: 'die', Palme: 'die', Auge: 'das', Sofa: 'das', Herz: 'das',
    Uhu: 'der', Ufo: 'das', Lama: 'das', Nase: 'die', Dose: 'die', Pirat: 'der', Blume: 'die', Zelt: 'das', Tasche: 'die',
    Kuchen: 'der', Arm: 'der', Bein: 'das', Hand: 'die', Kran: 'der', Messer: 'das', Mund: 'der', Tasse: 'die', Turm: 'der',
    Zahn: 'der', Kreis: 'der', Ohr: 'das', Ziegel: 'der', Rad: 'das', Bad: 'das', Flasche: 'die', Schein: 'der',
  };
  /** Wortdaten { w, e, a, s[], plural } – null, wenn kein Bild bekannt ist. */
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
    const a = isArt(src.a) ? src.a : [lx, s1].map((o) => o && o.a).find(isArt) || (has(V.ART, word) ? V.ART[word] : '');
    const syl = Array.isArray(src.s) && src.s.length ? src.s.slice() : null;
    return { w: word, e: src.e, a, s: syl || [word], plural: !a };
  };
  /** „Das ist der Hund.“ / „Das sind Erdbeeren.“ */
  V.sentence = (inf) => (inf.plural ? `Das sind ${inf.w}.` : `Das ist ${inf.a} ${inf.w}.`);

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
      if (o.fresh) { if (o.fresh(x)) out.push(x); if (out.length >= max) break; continue; }
      if (V.isMet(w)) continue;
      const inf = V.info(x && typeof x === 'object' ? Object.assign({}, x, { w }) : w, o.fallback);
      if (!inf) continue;
      out.push(inf);
      if (out.length >= max) break;
    }
    return out;
  };

  /* ---------------- Steuerung der Auswahlmenge (ein zentrales Prinzip) ----------------
     (a) Eine Auswahlmenge (Kacheln einer Aufgabe: Ziel + Ablenker + feste Karten) enthält höchstens
         MAX_NEW (3) unbekannte Wörter; ALLE unbekannten werden vor der Frage eingeführt (V.introduce).
     (b) Die Lösung darf nie das einzige neue Wort sein: ist sie unbekannt, ist mindestens ein Ablenker
         ebenfalls unbekannt (wenn der Pool es hergibt); ist sie bekannt, sind die Ablenker bekannt-bevorzugt.
         Die Einführungsreihenfolge ist gemischt (V.order), Ziel und Lösung stehen nie direkt hintereinander.
     Ohne Einführung (V.enabled() false, z. B. Testmodus ohne &words=1) wählt V.steer rein zufällig. */
  const MAX_NEW = 3;
  const shuf = (a) => U.shuffle(a.slice());
  /** Unbekannt und einführbar (Bild vorhanden)? */
  const isFresh = (x, o) => {
    const w = o && o.keyFn ? o.keyFn(x) : wordOf(x);
    if (o && o.fresh) return !!vkey(w) && !!o.fresh(x); // eigene Wörter ohne Lexikonbild (z. B. Eigenschaftswörter)
    return !!vkey(w) && !V.isMet(w) && !!V.info(x && typeof x === 'object' ? Object.assign({}, x, { w }) : w, o && o.fallback);
  };
  const keyOfItem = (x, o) => vkey(o && o.keyFn ? o.keyFn(x) : wordOf(x));
  const emojiOf = (x) => (x && typeof x === 'object' ? x.e : null);

  /**
   * V.steerSlots(target, slots, opts) – wie V.steer, aber je Ablenker-Platz eine eigene Kandidatenliste
   * (z. B. anlaut: ein Wort je Anlaut-Familie). Rückgabe: ein Eintrag je Platz (null = Platz entfällt,
   * weil höchstens 3 unbekannte Wörter erlaubt sind oder keine Kandidaten da sind).
   * opts: fixed (weitere schon feste Karten, z. B. die Frage-Karte), max (Standard 3), keyFn, fallback,
   *       fresh (eigene Prüfung „unbekannt?“ statt V.info, für Wörter ohne Lexikonbild), n (nur so viele Plätze besetzen, bekannte Plätze zuerst), force (Einstellung ignorieren), solution (false: target ist NICHT die Lösung, dann keine
   *       „mindestens ein unbekannter Ablenker“-Pflicht).
   */
  V.steerSlots = function (target, slots, o = {}) {
    const lists = slots.map((s) => Array.from(s || []));
    const used = new Set();
    [target].concat(o.fixed || []).forEach((x) => { if (x != null) { used.add(keyOfItem(x, o)); const e = emojiOf(x); if (e) used.add('e:' + e); } });
    const free = (x) => { const k = keyOfItem(x, o); const e = emojiOf(x); return k && !used.has(k) && !(e && used.has('e:' + e)); };
    const take = (x) => { used.add(keyOfItem(x, o)); const e = emojiOf(x); if (e) used.add('e:' + e); return x; };
    const out = new Array(lists.length).fill(null);
    const want = o.n == null ? lists.length : Math.max(0, o.n); // nur so viele Plätze besetzen (mehr Listen = Auswahl)
    if (!o.force && !V.enabled()) {
      shuf(lists.map((_, i) => i)).filter((i) => lists[i].some(free)).slice(0, want).forEach((i) => { out[i] = take(shuf(lists[i].filter(free))[0]); });
      return out;
    }
    const max = o.max == null ? MAX_NEW : o.max;
    const base = [target].concat(o.fixed || []).filter((x) => x != null);
    const baseNew = new Set(base.filter((x) => isFresh(x, o)).map((x) => keyOfItem(x, o))).size;
    let cap = Math.max(0, max - baseNew);
    const solNew = o.solution !== false && isFresh(target, o);
    const cand = lists.map((l) => ({ k: shuf(l.filter((x) => free(x) && !isFresh(x, o))), u: shuf(l.filter((x) => free(x) && isFresh(x, o))) }));
    const useU = new Array(lists.length).fill(false);
    let nU = 0;
    // Plätze wählen: solche mit bekannten Kandidaten zuerst (bei mehr Listen als gewünscht)
    let order = shuf(lists.map((_, i) => i)).filter((i) => cand[i].k.length || cand[i].u.length);
    if (order.length > want) {
      order = order.filter((i) => cand[i].k.length).concat(order.filter((i) => !cand[i].k.length)).slice(0, want);
      if (solNew && !order.some((i) => cand[i].u.length)) {
        const j = lists.findIndex((_, i) => !order.includes(i) && cand[i].u.length);
        if (j >= 0 && order.length) order[order.length - 1] = j;
      }
    }
    // Plätze ohne bekannte Kandidaten müssen (wenn überhaupt) unbekannt besetzt werden
    order.forEach((i) => { if (!cand[i].k.length && cand[i].u.length && nU < cap) { useU[i] = true; nU++; } });
    // Lösung unbekannt: mindestens ein Ablenker unbekannt
    if (solNew && nU === 0 && cap > 0) {
      const i = order.find((j) => cand[j].u.length);
      if (i != null) { useU[i] = true; nU++; }
    }
    // Reihenfolge der Auswahl: unbekannte Plätze zuerst (verhindert gleiche Wörter in zwei Plätzen)
    let got = 0;
    order.filter((i) => useU[i]).concat(order.filter((i) => !useU[i])).forEach((i) => {
      const c = useU[i] ? cand[i].u.filter(free) : cand[i].k.filter(free);
      if (c.length) { out[i] = take(c[0]); if (useU[i]) got++; }
    });
    // Bekannte reichen nicht (neues Kind): mit weiteren unbekannten auffüllen, solange die Grenze hält
    order.forEach((i) => {
      if (out[i] || got >= cap) return;
      const c = cand[i].u.filter(free);
      if (c.length) { out[i] = take(c[0]); got++; }
    });
    return out;
  };

  /**
   * V.steer(target, pool, n, opts) → bis zu n Ablenker aus pool (kürzer, wenn die Regel „höchstens 3
   * unbekannte“ nicht mehr zulässt – dann die Aufgabe mit weniger Kacheln stellen). Regeln siehe oben.
   * Doppelte Wörter/Bilder (gleiche e) werden ausgelassen. Ohne Einführung: zufällige Ablenker.
   */
  V.steer = function (target, pool, n, o = {}) {
    const list = Array.from(pool || []);
    const picks = V.steerSlots(target, Array.from({ length: Math.max(0, n) }, () => list), o);
    return picks.filter((x) => x != null);
  };

  /**
   * V.order(items, solution, opts) → Einführungsreihenfolge: gemischt (die Lösung steht nicht an fester
   * Stelle), und unter den UNBEKANNTEN Wörtern stehen zwei „Lösungs-Wörter“ (z. B. Frage-Wort und
   * Lösung, Ausgangspol und Gegenteil) nie direkt hintereinander. solution: Wort/Objekt oder Liste.
   */
  V.unmet = isFresh; // unbekannt und einführbar?
  V.order = function (items, solution, o = {}) {
    const list = Array.from(items || []);
    const sol = new Set((Array.isArray(solution) ? solution : [solution]).filter((x) => x != null).map((x) => keyOfItem(x, o)));
    // o.apart(a, b): weitere Paare, die nicht direkt hintereinander stehen dürfen (z. B. Reimpartner)
    const apart = (a, b) => (sol.has(keyOfItem(a, o)) && sol.has(keyOfItem(b, o))) || !!(o.apart && o.apart(a, b));
    let best = shuf(list);
    for (let t = 0; t < 60; t++) {
      const arr = t ? shuf(list) : best;
      const pend = arr.filter((x) => isFresh(x, o));
      let bad = false;
      for (let i = 1; i < pend.length; i++) if (apart(pend[i - 1], pend[i])) bad = true;
      if (!bad) return arr;
      best = arr;
    }
    return best;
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
    const list = V.pending(items, o);
    if (!list.length) return 0;
    let n = 0;
    await ctx.scene(async () => {
      for (let i = 0; i < list.length; i++) {
        if (!ctx.active) return;
        const inf = list[i];
        if (!(await (o.render || scene)(ctx, inf))) return;
        V.markMet(o.fresh ? (o.keyFn ? o.keyFn(inf) : wordOf(inf)) : inf.w);
        n++;
        if (i < list.length - 1) await ctx.sleep(350);
      }
    });
    return n;
  };

  /** Eine Wortszene. false = abgebrochen. */
  async function scene(ctx, inf) {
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
    });
    return out;
  };

  LT.vocab = V;
})();
