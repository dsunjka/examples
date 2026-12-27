/* ==========================================================================
   Ruhige Übung „Geschichten“ 📖 – am Stück zuhören und behalten (docs/konzentration/KONZEPT.md, 3.2)

   Ablauf einer Aufgabe: 1 bis 3 Geschichten ganz hören (stehende Bilder, nichts antippen), erst danach Aufgaben dazu.
   - Hörstoff: die Bildgeschichten aus reihenfolge.js mit mindestens drei Bildern (LT.d2.STORIES) und die Geschichten der Wissensreisen
     (LT.wissen.units). Alles ist schon aufgenommen, es gibt keinen eigenen Text.
   - Ordnen („Bring die Bilder …“) nur bei echten Abläufen: Bildgeschichten, Schmetterling, Pflanze (ABLAUF). Die übrigen Sachgeschichten sind
     Aufzählungen: „Welches Bild passt zu diesem Satz?“, „Denk an unsere Geschichte. Welches Bild passt dazu?“ und Forscherfragen, die laut
     Markierung hoer: [Szene, Stelle] in js/games/wissen/*.js wörtlich in der Geschichte beantwortet werden.
   - Nach einem Fehler hört das Kind sofort die passende Szene noch einmal, nach dem zweiten leuchtet das richtige Bild.
   - Stufen (STUFEN): von einer auf drei Geschichten am Stück, mehr Bilder, mehr Fragen. Nie schneller, keine Uhr.
   - Neues zuerst: profile.geschichten[id] = { t: zuletzt gehört, n: wie oft }. Als Zuhörleistung für die Eltern (ctx.beobachte) zählen nur
     Geschichten, die das Kind vorher weder hier noch in der Wissensreise bzw. in „Was passiert zuerst?“ gehört hat.

   Erzähler (G.erzaehler): eigener Zustand statt einer Kette von ctx.say. Ausblenden der App hält an, danach beginnt die Szene von vorn; Flo oder 🔊
   wiederholt die Szene; ohne Ton (iPhone nach dem Zurückkommen) wartet er auf ein Tippen auf ▶️. Er spricht auch im Lesemodus „nur auf Tipp“, aber
   nur Aufnahmen: LT.voice.need prüft vor dem Start jeden Satz, sonst kommt eine andere Geschichte dran.
   ========================================================================== */
(function () {
  'use strict';
  const LT = window.LT;
  const U = LT.util;
  const el = U.el;
  const D = LT.d2;
  const G = {};
  LT.geschichten = G;

  const SPRICH = { force: true, nurAufnahme: true };
  const ATEM = 300; // ms zwischen zwei Szenen, wie eine Atempause beim Vorlesen
  const LANGE_WEG = 10 * 60000; // nach so langer Unterbrechung kommen die Geschichten vor den übrigen Fragen noch einmal

  const T = {
    los: 'Hör dir die Geschichte an.',
    weiter: 'Jetzt geht es weiter. Tippe auf das Bild.',
    ordnen: ['Bring die Bilder in die richtige Reihenfolge!', 'Tippe zuerst an, was zuerst passiert – und dann immer weiter.'],
    satz: 'Welches Bild passt zu diesem Satz?',
    danach: 'Was passiert als Nächstes?',
    vorkam: 'Denk an unsere Geschichte. Welches Bild passt dazu?',
    nochmal: 'Hör noch einmal genau hin.',
    andere: 'Das gehört zu einer anderen Geschichte.',
  };
  G.T = T;

  /* ------------------------------------------------------------------
     Hörstoff
     ------------------------------------------------------------------ */
  // Zeitliche Abläufe unter den Wissensreisen: welche Szenen beim Ordnen von n Bildern gezeigt werden (Reihenfolge eindeutig)
  const ABLAUF = {
    'w-schmetterling': { 3: [0, 2, 5], 4: [0, 2, 4, 5], 5: [0, 1, 2, 4, 5] },
    'w-pflanzen': { 3: [0, 2, 5], 4: [0, 2, 4, 5], 5: [0, 1, 2, 4, 5] },
  };
  // Themenfeld: Geschichten desselben Felds nie in derselben Aufgabe und nie als falsche Bilder zueinander. welt = Hintergrund des Bilds (CSS)
  const FELD = {
    huhn: ['tier', 'wiese'], schmetterling: ['falter', 'wiese'], blume: ['pflanze', 'wiese'], apfel: ['pflanze', 'wiese'], schneemann: ['wetter', 'schnee'],
    regen: ['wetter', 'himmel'], mensch: ['koerper', 'zimmer'], kuchen: ['essen', 'zimmer'], pizza: ['essen', 'zimmer'], suppe: ['essen', 'zimmer'],
    geburtstag: ['essen', 'zimmer'], tag: ['tag', 'zimmer'], ballon: ['spiel', 'himmel'], haus: ['bau', 'himmel'], malen: ['basteln', 'zimmer'],
    'w-schmetterling': ['falter', 'wiese'], 'w-pflanzen': ['pflanze', 'wiese'], 'w-lebensraeume': ['tier', 'himmel'], 'w-tierkinder': ['tier', 'wiese'],
    'w-sinne': ['koerper', 'zimmer'], 'w-koerper-innen': ['koerper', 'zimmer'], 'w-gesund': ['koerper', 'zimmer'], 'w-helfer': ['helfer', 'himmel'],
    'w-wetter': ['wetter', 'himmel'], 'w-weltall': ['weltall', 'nacht'], 'w-umwelt': ['umwelt', 'wiese'], 'w-dinos': ['dinos', 'urzeit'],
  };
  // „Welches Bild passt dazu?“: Kommt in der Geschichte jemand vor (Ben, die Kinder, „wir“), ist kein Bild eines Menschen eindeutig falsch
  const OHNE_MENSCHEN = ['huhn', 'schmetterling', 'blume', 'regen', 'w-schmetterling'];
  const MENSCH = /[\u{1F466}-\u{1F469}\u{1F46E}\u{1F474}-\u{1F476}\u{1F9D1}-\u{1F9D5}\u{1F9CD}\u{1F3C3}\u{1F600}-\u{1F64F}\u{1F6CC}\u{1F32C}]/u; // Kinder, Erwachsene, Gesichter, 🛌, 🌬️
  // Diese Szenen fassen zusammen, ein anderes Bild der Geschichte passt genauso: nie die Lösung von „Bild zum Satz“
  const MEHRDEUTIG = { 'w-helfer': [5], 'w-koerper-innen': [5] };
  const mehrdeutig = (id, i) => !!MEHRDEUTIG[id] && MEHRDEUTIG[id].includes(i);
  // Das Emoji 🥜 steht in der Schmetterlings-Reise für die Puppe; hier gibt es das gezeichnete Bild
  const ERSATZ = { 'w-schmetterling': { '🥜': { svg: 'puppe' } } };
  const bildteil = (id, e) => (ERSATZ[id] && ERSATZ[id][e]) || { e };

  /** Alle Geschichten in einer Form: { id, art: 'A' (Bildgeschichte) | 'S' (Sachgeschichte), name, titelbild, welt, feld, szenen: [{ t, bild: [Bildteile] }], ordnen(n), fragen } */
  let liste = null;
  G.alle = function () {
    const units = (LT.wissen && LT.wissen.units) || [];
    if (liste && liste.n === units.length) return liste;
    const out = [];
    (D.STORIES || []).filter((s) => s.steps.length >= 3 && FELD[s.id]).forEach((s) => out.push({
      id: s.id, art: 'A', name: s.name, feld: FELD[s.id][0], welt: FELD[s.id][1], titelbild: [teilVon(s.steps[0])],
      szenen: s.steps.map((x) => ({ t: x.t, bild: [teilVon(x)] })),
      ordnen: (n) => (s.steps.length <= n ? U.range(0, s.steps.length - 1) : s.pick3 || U.range(0, n - 1)),
      fragen: [],
    }));
    units.filter((u) => FELD[u.id]).forEach((u) => out.push({
      id: u.id, art: 'S', name: u.title, feld: FELD[u.id][0], welt: FELD[u.id][1], titelbild: [{ e: u.icon }],
      szenen: u.story.map((x) => ({ t: x.say, bild: x.scene.map((e) => bildteil(u.id, e)) })),
      ordnen: ABLAUF[u.id] ? (n) => ABLAUF[u.id][n] || U.range(0, u.story.length - 1) : null,
      fragen: u.quiz.filter((q) => Array.isArray(q.hoer)).map((q) => ({ q: q.q, szene: q.hoer[0], stelle: q.hoer[1], richtig: q.correct, antworten: q.answers.map((a) => ({ bild: [bildteil(u.id, a[0])], t: a[1] })) })),
    }));
    out.n = units.length;
    liste = out;
    return out;
  };
  const teilVon = (st) => (st.svg ? { svg: st.svg, svgArg: st.svgArg } : { e: st.e });
  const hol = (id) => G.alle().find((g) => g.id === id) || null;
  G.hol = hol;
  const FESTE = [T.los, T.weiter, ...T.ordnen, T.satz, T.danach, T.vorkam, T.nochmal, T.andere];
  /** Jeder Satz, der für diese Geschichte gesprochen werden kann. */
  G.texte = (g) => g.szenen.map((s) => s.t).concat(g.fragen.flatMap((f) => [f.q, ...f.antworten.map((a) => a.t)]));

  /** Ist jeder Satz laut Verzeichnis ganz aufgenommen? (ohne Verzeichnis: ja, dann entscheidet LT.voice.need) */
  function aufgenommen(g) {
    const V = LT.voice;
    if (!V || !V.map) return true;
    return G.texte(g).every((t) => V.split(t).every((s) => !/[\wÄÖÜäöüß]/.test(s) || V.map[V.hash(V.key(s))]));
  }

  /* ------------------------------------------------------------------
     Stufen: bloecke = Geschichten je Aufgabe (A Bildgeschichte, S Sachgeschichte), bilder = Bilder zur Auswahl und beim Ordnen,
     satz / vorkam / quiz = Fragen je Aufgabe (eine reine Bildgeschichte hat nur vorkam und Ordnen).
     minuten: aus den Clip-Längen gerechnet (tests/suites/geschichten.js, Job geschichten-logik), nach jeder Änderung dort nachlesen.
     ------------------------------------------------------------------ */
  const STUFEN = [null,
    { bloecke: ['A', 'S', 'A', 'S'], bilder: 3, satz: 3, vorkam: 1, quiz: 3, minuten: 5 },
    { bloecke: ['A', 'S', 'A', 'S'], bilder: 4, satz: 3, vorkam: 1, quiz: 3, minuten: 5 },
    { bloecke: ['AS', 'SA'], bilder: 4, satz: 3, vorkam: 2, quiz: 3, minuten: 5 },
    { bloecke: ['SA', 'AS'], bilder: 5, satz: 4, vorkam: 2, quiz: 3, minuten: 5 },
    { bloecke: ['SS', 'SA'], bilder: 6, satz: 4, vorkam: 1, quiz: 3, minuten: 6 },
    { bloecke: ['SAS', 'SA'], bilder: 6, satz: 4, vorkam: 1, quiz: 3, minuten: 6 },
    { bloecke: ['SAS', 'SAS'], bilder: 6, satz: 2, vorkam: 1, quiz: 3, minuten: 6 },
  ];
  G.STUFEN = STUFEN;
  const zahl = (stufe, art) => STUFEN[stufe].bloecke.join('').split(art).length - 1;
  /** Höchste Stufe, für deren Runde (ohne Wiederholung) genug aufgenommene Geschichten da sind. */
  let deckel = null;
  G.levelCap = function () {
    const map = LT.voice && LT.voice.map, n = G.alle().length;
    if (!deckel || deckel.map !== map || deckel.n !== n) {
      const da = { A: 0, S: 0 };
      G.alle().forEach((g) => { if (aufgenommen(g)) da[g.art]++; });
      let lv = STUFEN.length - 1;
      while (lv > 1 && (zahl(lv, 'A') > da.A || zahl(lv, 'S') > da.S)) lv--;
      deckel = { map, n, lv };
    }
    return deckel.lv;
  };

  /* ------------------------------------------------------------------
     Gehörtes je Kind (im Profil, daher ohne eigenen Zustand beim Kinderwechsel)
     ------------------------------------------------------------------ */
  const gehoert = () => { const p = LT.progress.profile; return p.geschichten && typeof p.geschichten === 'object' && !Array.isArray(p.geschichten) ? p.geschichten : {}; };
  G.mal = (id) => Number((gehoert()[id] || {}).n) || 0;
  function merkeGehoert(id) {
    const p = LT.progress.profile;
    p.geschichten = gehoert();
    p.geschichten[id] = { t: Date.now(), n: G.mal(id) + 1 };
    LT.progress.save(true);
  }
  /** 0 = ganz neu, 1 = aus der Wissensreise bzw. „Was passiert zuerst?“ bekannt, 2 = hier schon gehört */
  G.rang = function (g) {
    if (G.mal(g.id)) return 2;
    const p = LT.progress.profile;
    if (g.art === 'S') return p.games[g.id] && p.games[g.id].rounds ? 1 : 0;
    const it = p.items && p.items.reihenfolge;
    return it && it[g.name] ? 1 : 0;
  };
  /** Wie viele Geschichten sind noch ganz neu? (für Vorschläge im Tagesabenteuer) */
  G.neue = () => G.alle().filter((g) => aufgenommen(g) && !G.rang(g)).length;
  /** Reihenfolge der Auswahl: Neues zuerst (gemischt), dann Bekanntes, dann was am längsten her ist; felder = schon belegte Themen (Block), weich = der Runde. */
  G.kandidaten = function (art, { ohne = [], felder = [], weich = [] } = {}) {
    const h = gehoert();
    return U.shuffle(G.alle().filter((g) => g.art === art && !ohne.includes(g.id) && !felder.includes(g.feld) && aufgenommen(g)))
      .map((g) => ({ g, r: G.rang(g), w: weich.includes(g.feld) ? 1 : 0, t: Number((h[g.id] || {}).t) || 0 }))
      .sort((a, b) => a.r - b.r || (a.r < 2 ? a.w - b.w : 0) || a.t - b.t)
      .map((x) => x.g);
  };

  /* ------------------------------------------------------------------
     Bilder (stehend)
     ------------------------------------------------------------------ */
  const teile = (bild) => bild.flatMap((p) => (p.e ? zerlege(p.e).map((e) => ({ e })) : [p]));
  // „🥚🥛“ sind zwei Bilder; zusammengesetzte Zeichen (👩‍🚒, 1️⃣) bleiben eins
  const zerlege = (s) => (s.match(/[0-9#*]\uFE0F?\u20E3|\p{Extended_Pictographic}[\u{1F3FB}-\u{1F3FF}\uFE0F]*(?:\u200D\p{Extended_Pictographic}[\u{1F3FB}-\u{1F3FF}\uFE0F]*)*/gu) || [s]);
  function bildNode(bild) {
    const t = teile(bild);
    return el('span.gs-bild.gs-n' + Math.min(4, t.length), { 'aria-hidden': 'true' }, t.map((p) => (p.svg ? D.pic(p) : U.emoji(p.e))));
  }
  G.zerlege = zerlege;

  /* ------------------------------------------------------------------
     Erzähler
     ------------------------------------------------------------------ */
  let aktiv = null; // es erzählt immer nur einer
  const nie = () => new Promise(() => {}); // Spiel verlassen: wie ctx.sleep geht es nicht mehr weiter
  /**
   * Spricht saetze der Reihe nach. o: { zeige(i) vor jedem Satz, nach(i) wenn Satz i ganz zu hören war, ton(an) ▶️ zeigen, weil kein Ton kommt,
   * vonVorn: true (Unterbrechung oder Wiederholen beginnt beim ersten Satz statt bei der Szene) }.
   * start() → Promise<boolean> (false: mit stopp() beendet), nochmal() wiederholt, stopp() beendet, laeuft.
   */
  function erzaehler(ctx, saetze, o = {}) {
    let i = 0, vonNeuem = false, stumm = 0, ende = false, wecker = null;
    const z = { laeuft: false, get stelle() { return i; } };
    const warte = () => new Promise((r) => { wecker = r; });
    const los = () => { const w = wecker; wecker = null; if (w) w(); };
    const sicht = () => { if (document.hidden) { vonNeuem = true; LT.speech.stop(); } else los(); };
    z.nochmal = () => { if (ende) return; vonNeuem = true; stumm = 0; LT.speech.stop(); los(); };
    z.stopp = () => { if (ende) return; ende = true; if (z.laeuft) LT.speech.stop(); los(); };
    z.start = async () => {
      if (aktiv) aktiv.stopp();
      aktiv = z;
      z.laeuft = true;
      ctx.listen(document, 'visibilitychange', sicht);
      while (!ende && i < saetze.length) {
        if (document.hidden) { await warte(); if (!ctx.active) return nie(); continue; }
        vonNeuem = false;
        if (o.zeige) o.zeige(i);
        const ok = await LT.speech.say(saetze[i], SPRICH);
        if (!ctx.active) return nie();
        if (ende) break;
        if (ok && !vonNeuem) await ctx.sleep(ATEM);
        if (ende) break;
        if (vonNeuem) { if (o.vonVorn) i = 0; continue; }
        if (!ok) { // unterbrochen: noch einmal; wieder nichts zu hören: der Ton braucht ein Tippen
          if (++stumm < 2) continue;
          if (o.ton) o.ton(true);
          await warte();
          if (!ctx.active) return nie();
          if (o.ton) o.ton(false);
          stumm = 0;
          continue;
        }
        stumm = 0;
        i++;
        if (o.nach) o.nach(i - 1);
      }
      z.laeuft = false;
      if (aktiv === z) aktiv = null;
      document.removeEventListener('visibilitychange', sicht);
      return !ende;
    };
    return z;
  }
  G.erzaehler = erzaehler;

  /** Einen oder mehrere Sätze sprechen (gleiche Regeln); 🔊 und Flo wiederholen. */
  async function sprich(ctx, saetze, o = {}) {
    const e = erzaehler(ctx, [].concat(saetze), Object.assign({ ton: tonKnopf(ctx, () => e) }, o));
    ctx.nochmalHoeren(() => e.nochmal());
    return e.start();
  }
  /** Großer ▶️-Knopf über der Bühne: Der Browser lässt Ton erst nach einem Tippen zu. */
  function tonKnopf(ctx, wer) {
    let b = null;
    return (an) => {
      if (b) { b.remove(); b = null; }
      if (!an) return;
      b = el('button.gs-ton', { type: 'button', 'aria-label': 'Weiter hören', on: { click: () => wer().nochmal() } }, U.emoji('▶️'));
      ctx.stage.appendChild(b);
    };
  }

  /* ------------------------------------------------------------------
     Aufgabe zusammenstellen
     ------------------------------------------------------------------ */
  /** Geschichten für diese Aufgabe holen; fehlt eine Aufnahme (Verzeichnis oder Laden), die nächste. Promise<[ids] | null> */
  async function waehle(ctx, arten) {
    const r = ctx.round;
    r.benutzt = r.benutzt || [];
    const ids = [], vorher = r.benutzt.map(hol).filter(Boolean).map((g) => g.feld);
    if (!(await LT.voice.need(FESTE))) return null;
    let fehl = 0;
    for (const art of arten) {
      const felder = ids.map((id) => hol(id).feld);
      let kand = G.kandidaten(art, { ohne: r.benutzt.concat(ids), felder, weich: vorher });
      if (!kand.length) kand = G.kandidaten(art, { ohne: ids, felder }); // alles in dieser Runde schon dran
      let wahl = null;
      for (const g of kand) {
        if (await LT.voice.need(G.texte(g), { warteMs: fehl ? 5000 : 15000 })) { wahl = g; break; }
        if (!ctx.active) return nie();
        if (++fehl >= 4) break; // kein Netz: nicht alle der Reihe nach versuchen
      }
      if (wahl) ids.push(wahl.id);
    }
    if (!ids.length) return null;
    r.benutzt = r.benutzt.concat(ids);
    return ids;
  }

  /** k Werte aus liste ab einer Stelle, die mit jedem Hören weiterrückt (beim nächsten Mal andere Fragen). */
  const reihum = (list, k, start) => U.range(0, Math.min(k, list.length) - 1).map((i) => list[(start + i) % list.length]);

  /** Fragen als reine Daten (Zwischenstand): { a: Art, g: Geschichte, s: Szene, … }; b = Bilder zur Auswahl [[Geschichte, Szene], …], gemischt */
  G.fragen = function (ids, stufe, benutzt = ids) {
    const S = STUFEN[stufe];
    const gs = ids.map(hol);
    const sach = gs.filter((g) => g.art === 'S');
    const out = { vorkam: [], ordnen: [], satz: [], quiz: [] };
    // Kam das vor? Ein Bild aus der Geschichte, die anderen aus fremden Themen derselben Art und ohne gemeinsame Bilder
    const leute = gs.some((g) => !OHNE_MENSCHEN.includes(g.id));
    const eigene = new Set(gs.flatMap((g) => g.szenen.flatMap((s) => teile(s.bild).map(schluessel))));
    U.shuffle(gs).slice(0, S.vorkam).forEach((g) => {
      const fremd = U.shuffle(G.alle().filter((x) => x.art === g.art && !benutzt.includes(x.id) && !gs.some((y) => y.feld === x.feld)))
        .map((x) => { const i = U.shuffle(U.range(0, x.szenen.length - 1)).find((k) => teile(x.szenen[k].bild).every((p) => !eigene.has(schluessel(p)) && !(leute && p.e && MENSCH.test(p.e)))); return i == null ? null : [x.id, i]; })
        .filter((x, i, l) => x && !l.slice(0, i).some((y) => y && gleich(x, y))).slice(0, Math.min(4, S.bilder) - 1);
      const s = Math.floor(Math.random() * g.szenen.length);
      out.vorkam.push({ a: 'vorkam', g: g.id, s, b: U.shuffle([[g.id, s], ...fremd]) });
    });
    gs.filter((g) => g.ordnen).forEach((g) => {
      const f = g.ordnen(S.bilder);
      let b = U.shuffle(f);
      while (b.every((v, k) => v === f[k])) b = U.shuffle(b);
      out.ordnen.push({ a: 'ordnen', g: g.id, f, b });
      // Sachgeschichte im Ablauf statt „Bild zum Satz“: ein Bild steht da, das nächste wird gesucht (nicht bei drei Geschichten, sonst wird es zu lang)
      if (g.art === 'S' && gs.length < 3) {
        const alle = g.ordnen(5), k = Math.floor(Math.random() * (alle.length - 1));
        out.ordnen.unshift({ a: 'danach', g: g.id, v: alle[k], s: alle[k + 1], b: auswahl([g], g.id, alle[k + 1], Math.min(4, S.bilder), (i) => i !== alle[k] && alle.includes(i)) });
      }
    });
    const aufz = sach.filter((g) => !g.ordnen);
    aufz.forEach((g, k) => {
      const n = Math.ceil((S.satz - out.satz.length) / (aufz.length - k));
      reihum(U.range(0, g.szenen.length - 1).filter((i) => !mehrdeutig(g.id, i)), n, G.mal(g.id) * n).forEach((s) => out.satz.push({ a: 'satz', g: g.id, s, b: auswahl(stufe >= 5 ? aufz : [g], g.id, s, S.bilder) }));
    });
    sach.forEach((g, k) => {
      const n = Math.ceil((S.quiz - out.quiz.length) / (sach.length - k));
      reihum(U.range(0, g.fragen.length - 1), n, G.mal(g.id) * n).forEach((q) => out.quiz.push({ a: 'quiz', g: g.id, q, s: g.fragen[q].szene, b: U.shuffle(U.range(0, g.fragen[q].antworten.length - 1)) }));
    });
    return [...out.vorkam, ...out.ordnen, ...U.shuffle(out.satz), ...U.shuffle(out.quiz)];
  };
  const gleich = (x, y) => JSON.stringify(hol(x[0]).szenen[x[1]].bild) === JSON.stringify(hol(y[0]).szenen[y[1]].bild);
  const schluessel = (p) => (p.svg ? 'svg:' + p.svg : p.e.replace(/\uFE0F/g, ''));
  /** n Bilder zur Auswahl: das richtige und andere Szenen der gehörten Geschichten (darf(i) = erlaubte Szenen) */
  function auswahl(gs, id, s, n, darf = () => true) {
    const andere = U.shuffle(gs.flatMap((g) => g.szenen.map((_, i) => [g.id, i])).filter(([g, i]) => !(g === id && i === s) && darf(i)));
    andere.sort((x, y) => mehrdeutig(...x) - mehrdeutig(...y)); // Zusammenfassendes nur, wenn sonst Bilder fehlen
    return U.shuffle([[id, s], ...andere.slice(0, n - 1)]);
  }

  /* ------------------------------------------------------------------
     Hören
     ------------------------------------------------------------------ */
  function titelKarte(g) { return el('span.gs-karte.gs-welt-' + g.welt, bildNode(g.titelbild)); }

  async function hoeren(ctx, g) {
    const bild = el('div.gs-szene.gs-welt-' + g.welt);
    const punkte = el('div.gs-punkte', { 'aria-hidden': 'true' }, g.szenen.map(() => el('i')));
    U.clear(ctx.stage);
    ctx.stage.append(el('div.gs-buch', bild, punkte));
    await sprich(ctx, g.szenen.map((s) => s.t), {
      zeige(i) {
        U.clear(bild);
        bild.append(bildNode(g.szenen[i].bild));
        Array.from(punkte.children).forEach((p, k) => p.classList.toggle('on', k <= i));
      },
    });
    merkeGehoert(g.id);
  }

  /** Vor der nächsten Geschichte ein Tippen: So sperrt sich der Bildschirm beim langen Zuhören nicht. */
  async function umblaettern(ctx, g) {
    const k = el('button.gs-umblaettern', { type: 'button', 'aria-label': 'Nächste Geschichte' }, titelKarte(g), el('span.gs-play', U.emoji('▶️')));
    U.clear(ctx.stage);
    ctx.stage.appendChild(k);
    const tipp = new Promise((r) => k.addEventListener('click', r, { once: true }));
    ctx.markTest(k);
    const e = erzaehler(ctx, [T.weiter], { ton: () => {} });
    ctx.nochmalHoeren(() => e.nochmal());
    e.start();
    await tipp;
    e.stopp();
    if (!ctx.active) return nie();
  }

  /* ------------------------------------------------------------------
     Fragen: Rückgabe { ok: auf Anhieb richtig, ges: Entscheidungen }
     ------------------------------------------------------------------ */
  /** Liest eine Frage vor: Sätze t, zeige(i) vor Satz i (-1 am Ende), frei() sobald der erste Satz zu hören war; beide 🔊 und Flo lesen noch einmal. */
  function vorleser(ctx, t, zeige, frei) {
    let e = null, zu = false;
    const v = {
      lies() {
        if (zu) return;
        if (e) e.stopp();
        zeige(-1);
        e = erzaehler(ctx, t, { vonVorn: true, zeige, nach: () => frei(), ton: tonKnopf(ctx, () => e) });
        const meins = e;
        e.start().then(() => { if (e === meins) zeige(-1); });
      },
      stopp() { if (e) e.stopp(); zeige(-1); },
      /** beantwortet: 🔊 und Flo bleiben still, bis die nächste Frage kommt */
      ende() { v.stopp(); zu = true; },
      nochmal() { if (e && e.laeuft) e.nochmal(); else v.lies(); },
    };
    ctx.nochmalHoeren(v.nochmal);
    return v;
  }

  /** Bis die Bilder antippbar sind, ruhen sie sichtbar blass; ein zu früher Tipp zeigt auf 🔊 (erst zuhören), statt ohne Antwort zu bleiben. */
  const ruht = (reihe, an) => reihe.classList.toggle('gs-ruht', an);
  function erstHoeren(ctx, knopf) {
    if (!knopf) return;
    knopf.classList.add('gs-hier');
    clearTimeout(knopf._uhr);
    knopf._uhr = ctx.timeout(() => knopf.classList.remove('gs-hier'), 900);
  }

  /** Auswahl aus Bildern (satz, vorkam, danach, quiz). */
  function waehleBild(ctx, f) {
    const g = hol(f.g);
    const quiz = f.a === 'quiz' ? g.fragen[f.q] : null;
    const wahl = f.b.map((x) => (quiz
      ? { bild: quiz.antworten[x].bild, richtig: x === quiz.richtig, t: quiz.antworten[x].t }
      : { bild: hol(x[0]).szenen[x[1]].bild, richtig: x[0] === f.g && x[1] === f.s }));
    const szene = g.szenen[f.s].t;
    const texte = f.a === 'satz' ? [T.satz, szene] : f.a === 'vorkam' ? [T.vorkam] : f.a === 'danach' ? [g.szenen[f.v].t, T.danach] : [quiz.q, ...wahl.map((w) => w.t)];
    const kopf = el('div.gs-kopf', el('button.gs-hoer', { type: 'button', 'aria-label': 'Nochmal hören', on: { click: () => v.nochmal() } }, U.emoji('🔊')));
    if (f.a === 'danach') kopf.append(el('span.gs-karte.gs-welt-' + g.welt, bildNode(g.szenen[f.v].bild)), el('span.gs-pfeil', U.emoji('➡️')), el('span.gs-karte.gs-leer', '?'));
    const reihe = el('div.gs-wahl.gs-ruht.gs-w' + wahl.length);
    let frei = false, fertigt = false, fehler = 0;
    const kacheln = wahl.map((w, i) => {
      const k = LT.ui.tile(bildNode(w.bild), { className: 'gs-kachel', aria: w.t || 'Bild ' + (i + 1) });
      reihe.appendChild(k);
      return k;
    });
    const ziel = kacheln[wahl.findIndex((w) => w.richtig)];
    U.clear(ctx.stage);
    ctx.stage.append(kopf, reihe);
    const oeffne = () => { if (fertigt) return; frei = true; ruht(reihe, false); ctx.markTest(ziel); };
    const v = vorleser(ctx, texte, (i) => kacheln.forEach((k, j) => k.classList.toggle('speaking', !!quiz && j === i - 1)), oeffne);
    v.lies();
    return new Promise((fertig) => {
      kacheln.forEach((k, i) => k.addEventListener('click', async () => {
        if (!ctx.active || fertigt) return;
        if (!frei) { erstHoeren(ctx, kopf.querySelector('.gs-hoer')); return; }
        if (k.classList.contains('is-wrong')) return;
        frei = false;
        ctx.markTest(ziel, false);
        v.stopp();
        if (wahl[i].richtig) {
          fertigt = true;
          v.ende();
          ctx.unhint(k);
          await ctx.correct(k);
          await ctx.sleep(500);
          fertig({ ok: fehler ? 0 : 1, ges: 1 });
          return;
        }
        fehler++;
        ruht(reihe, true);
        ctx.wrong(k, { say: '' });
        if (quiz && !kopf.querySelector('.gs-karte')) kopf.append(el('span.gs-karte.gs-welt-' + g.welt, bildNode(g.szenen[f.s].bild))); // die Stelle der Geschichte, zu der die Frage gehört
        await sprich(ctx, [f.a === 'vorkam' ? T.andere : T.nochmal, szene]);
        if (fehler >= 2 || wahl.length - fehler <= 1) ctx.hint(ziel);
        ctx.nochmalHoeren(v.nochmal);
        oeffne();
      }));
    });
  }

  /** Bilder der Reihe nach antippen; sie wandern nach oben in den Streifen. */
  function ordne(ctx, f) {
    const g = hol(f.g);
    const n = f.f.length;
    const felder = f.f.map((_, i) => el('div.gs-feld', el('span.gs-nr', String(i + 1))));
    const streifen = el('div.gs-streifen.gs-w' + n, felder);
    const reihe = el('div.gs-wahl.gs-ruht.gs-w' + n);
    let frei = false, dran = 0, fehler = 0, ok = 0;
    const kacheln = f.b.map((s, i) => {
      const k = LT.ui.tile(bildNode(g.szenen[s].bild), { className: 'gs-kachel', aria: 'Bild ' + (i + 1) });
      reihe.appendChild(k);
      return k;
    });
    const ziel = () => kacheln[f.b.indexOf(f.f[dran])];
    U.clear(ctx.stage);
    ctx.stage.append(streifen, reihe);
    const oeffne = () => { if (dran >= n) return; frei = true; ruht(reihe, false); ctx.markTest(ziel()); };
    const v = vorleser(ctx, T.ordnen, () => {}, oeffne);
    v.lies();
    const setze = (k) => {
      felder[dran].append(bildNode(g.szenen[f.f[dran]].bild));
      felder[dran].classList.add('voll');
      ctx.markTest(k, false);
      ctx.unhint(k);
      k.classList.add('gs-weg');
      k.tabIndex = -1;
      dran++;
      fehler = 0;
    };
    return new Promise((fertig) => {
      kacheln.forEach((k, i) => k.addEventListener('click', async () => {
        if (!ctx.active || k.classList.contains('gs-weg')) return;
        if (!frei) { erstHoeren(ctx, streifen); return; }
        v.stopp();
        if (f.b[i] === f.f[dran]) {
          if (!fehler) ok++;
          setze(k);
          if (dran < n - 1) { ctx.markTest(ziel()); return; }
          frei = false;
          v.ende();
          setze(ziel()); // das letzte Bild ist keine Entscheidung mehr
          await ctx.correct(streifen);
          await ctx.sleep(900);
          fertig({ ok, ges: n - 1 });
          return;
        }
        frei = false;
        fehler++;
        ruht(reihe, true);
        ctx.markTest(ziel(), false);
        ctx.wrong(k, { say: '', keep: true });
        await sprich(ctx, [T.nochmal, g.szenen[f.f[dran]].t]);
        if (fehler >= 2) ctx.hint(ziel());
        ctx.nochmalHoeren(v.nochmal);
        oeffne();
      }));
    });
  }

  /* ------------------------------------------------------------------
     Ohne Ton keine Geschichte: still zwei andere Spiele der Insel anbieten
     ------------------------------------------------------------------ */
  function ausweichen(ctx) {
    const offen = LT.gamesOfArea('denken').filter((g) => g.id !== 'geschichten' && g.type === 'tasks' && !g.ruhig && (!LT.unlock || LT.unlock.isGameOpen(g.id)));
    const reihe = el('div.gs-wahl.gs-w2', U.sample(offen, 2).map((g) => {
      const k = LT.ui.tile(U.emoji(g.icon), { className: 'gs-kachel', aria: g.title });
      k.addEventListener('click', () => { if (LT.app && LT.app.startGame) LT.app.startGame(g.id); });
      return k;
    }));
    U.clear(ctx.stage);
    ctx.stage.append(el('div.gs-kopf.gs-kein-ton', U.emoji('📖'), U.emoji('🔇')), reihe);
    return nie();
  }

  /** Bildschirm wach halten, wo es geht (eingebettet meist gesperrt; deshalb zusätzlich das Tippen beim Umblättern). */
  function wachbleiben(ctx) {
    const s = LT.engine.current;
    if (!s || s.wach) return; // einmal je Runde
    let sperre = null, zu = false;
    const noetig = () => !zu && ctx.active && !s.finished;
    const hole = async () => { try { if (!document.hidden && noetig() && navigator.wakeLock) { lass(); sperre = await navigator.wakeLock.request('screen'); } if (!noetig()) lass(); } catch (e) { /* nicht erlaubt */ } };
    const lass = () => { try { if (sperre) sperre.release().catch(() => {}); } catch (e) { /* egal */ } sperre = null; };
    s.wach = { schluss() { zu = true; lass(); }, get an() { return !!sperre; }, hole };
    ctx.listen(document, 'visibilitychange', hole);
    ctx.onCleanup(lass);
    if (!LT.config.test || G.wachImTest) hole();
  }

  /* ------------------------------------------------------------------
     Aufgabe
     ------------------------------------------------------------------ */
  async function task(ctx) {
    const S = STUFEN[ctx.level];
    ctx.stage.append(el('div.gs-buch', el('span.gs-karte.gs-welt-himmel', bildNode([{ e: '📖' }]))));
    wachbleiben(ctx);
    if (!LT.speech.enabled || LT.speech.mode() === 'off') return ausweichen(ctx);

    // st (Zwischenstand): ids, h = fertig gehörte Geschichten, f = Fragen, q = nächste Frage, ok/ges/fehl, neu = Geschichten, die als Zuhörleistung zählen
    let st = ctx.stand;
    if (st && Date.now() - st.t > LANGE_WEG) st.h = 0;
    if (st && !(await LT.voice.need(FESTE.concat(st.ids.flatMap((id) => G.texte(hol(id))))))) st = null;
    if (!st) {
      const ids = await waehle(ctx, S.bloecke[ctx.index % S.bloecke.length].split(''));
      if (!ctx.active) return nie();
      if (!ids) return ausweichen(ctx);
      st = { ids, h: 0, q: 0, ok: 0, ges: 0, gf: 0, gs: 0, x: 0, neu: ids.filter((id) => !G.rang(hol(id))) };
      st.f = G.fragen(ids, ctx.level, ctx.round.benutzt);
    }
    if (!ctx.active) return nie();
    const merke = () => { st.t = Date.now(); ctx.merke(st); };
    ctx.vorEnde(() => { if (st.h || st.q) merke(); }); // noch keine Geschichte fertig: nichts zum Weitermachen

    if (st.h === 0) await sprich(ctx, T.los, { zeige: () => { U.clear(ctx.stage); ctx.stage.append(el('div.gs-buch', titelKarte(hol(st.ids[0])))); } });
    for (const blatt = st.h; st.h < st.ids.length; st.h++, merke()) {
      const g = hol(st.ids[st.h]);
      if (st.h > blatt) await umblaettern(ctx, g);
      await hoeren(ctx, g);
    }
    // schon jetzt die Aufnahmen der nächsten Aufgabe holen (nur Laden, gewählt wird später)
    vorladen(ctx, S);

    for (; st.q < st.f.length; st.q++, merke()) {
      const f = st.f[st.q];
      const vorher = ctx.wrongCount;
      const r = await (f.a === 'ordnen' ? ordne(ctx, f) : waehleBild(ctx, f));
      st.ok += r.ok;
      st.ges += r.ges;
      st.x += ctx.wrongCount - vorher;
      if (st.neu.includes(f.g)) { st.gf += r.ok; st.gs += r.ges; }
    }
    ctx.setQuote(st.ges ? st.ok / st.ges : 1);
    ctx.beobachte({ gefunden: st.gf, gesamt: st.gs, fehltipps: st.x, menge: Math.max(...S.bloecke.map((b) => b.length)) });
    const s = LT.engine.current;
    if (ctx.index === ctx.total - 1 && s && s.wach) s.wach.schluss(); // die Runde ist gleich vorbei: Der Bildschirm darf wieder ausgehen
  }

  function vorladen(ctx, S) {
    const b = ctx.index + 1 < ctx.total && S.bloecke[(ctx.index + 1) % S.bloecke.length];
    if (!b) return;
    const ohne = (ctx.round.benutzt || []).slice();
    b.split('').forEach((art) => { const g = G.kandidaten(art, { ohne })[0]; if (g) { ohne.push(g.id); LT.voice.need(G.texte(g)).catch(() => {}); } });
  }

  LT.registerGame({
    id: 'geschichten',
    area: 'denken',
    title: 'Geschichten',
    icon: '📖',
    levels: STUFEN.length - 1,
    type: 'tasks',
    noDemo: true,
    ruhig: true,
    festeStufe: true,
    weitermachen: true,
    nurAufnahme: true,
    roundsFor: (stufe) => STUFEN[stufe].bloecke.length,
    levelCap: G.levelCap,
    /** Ohne Aufnahmestimme gibt es keine Geschichte: dann schlägt das Tagesabenteuer sie nicht vor. */
    geht: () => !!(LT.speech.enabled && LT.speech.mode() !== 'off' && LT.voice && LT.voice.enabled && LT.voice.map),
    dauer: (stufe) => STUFEN[stufe].minuten,
    standOk: (stand) => !stand.daten || (stand.daten.ids.every(hol) && stand.daten.f.every((f) => hol(f.g) && (f.a !== 'quiz' || hol(f.g).fragen[f.q]))),
    fokus: { einheit: 'am Stück', neues: () => G.neue() > 0 },
    parent: {
      skill: 'Zuhören und behalten',
      goal: 'Ihr Kind hört eine Geschichte ganz an, ohne dass nebenbei etwas zu tippen ist, und zeigt danach, was es behalten hat: Bilder ordnen, das Bild zum Satz finden, Fragen beantworten. Es übt, bei einer Sache zu bleiben. Besser im Spiel heißt noch nicht konzentrierter im Alltag.',
      levels: [
        'Eine Geschichte am Stück, drei Bilder zur Auswahl',
        'Eine Geschichte am Stück, vier Bilder und mehr Fragen',
        'Zwei Geschichten am Stück, erst danach die Fragen',
        'Zwei Geschichten am Stück, bis zu fünf Bilder',
        'Zwei lange Geschichten am Stück, die Bilder beider Geschichten sind gemischt',
        'Drei Geschichten am Stück, bis zu sechs Bilder',
        'Zweimal drei Geschichten am Stück',
      ],
      tip: 'Lesen Sie regelmäßig vor und fragen Sie erst am Ende: „Was kam alles vor? Was war zuerst?“ Neue Geschichten kommen hier zuerst dran. Kennt Ihr Kind alle, helfen Bücher und Hörspiele mehr als noch eine Runde.',
    },
    /** Alle Sätze (Aufnahme-Prüfung, tools/collect-speech.js) */
    speechTexts: () => Array.from(new Set(FESTE.concat(G.alle().flatMap(G.texte)))),
    task,
  });
})();
