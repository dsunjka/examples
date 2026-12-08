/* ==========================================================================
   LT.app – Bildschirme der Lernwelt:
   Start → Weltkarte (Flos Reise + Tagesabenteuer + Inseln) → Insel (Spiele) → Spiel
   außerdem: Flos Reise (Lernpfad, js/core/reise.js), Forscherbuch,
   Sticker-Album, Bewegungspause, Tageslimit, Elternbereich.

   3D-Welt (js/world3d, LT.w3d): Jeder Bildschirm nennt LT.ui.screen seinen
   Ort ({place, frame}); die Kamera fliegt dorthin. Mit 3D ist die Weltkarte
   die Inselwelt selbst: die Inselkarten (.area-card) schweben als Schilder
   über den Inseln (.w3d-map). Ohne 3D bleibt alles wie in der flachen Ansicht.
   ========================================================================== */
(function () {
  'use strict';
  const LT = window.LT;
  const U = LT.util;
  const el = U.el;
  const P = LT.progress;

  const A = { screen: null, greeted: {} };
  LT.app = A;

  /* ------------------------------------------------------------------
     3D-Welt: kleine Hilfen (alle Aufrufe sind ohne 3D harmlos)
     ------------------------------------------------------------------ */
  /** Läuft (oder startet gerade) die 3D-Welt? Entscheidung fällt sofort in LT.w3d.start(). */
  const world = () => !!(LT.w3d && LT.w3d.enabled);
  /** fn(ok) nach dem Aufbau der Welt – sofort, wenn sie schon steht; ok=false: doch ohne 3D */
  function whenWorld(fn) {
    const W = LT.w3d;
    if (!W || !W.enabled || !W.ready) return;
    if (W.started) fn(true);
    else W.ready.then(fn);
  }
  const rectOf = (node) => (node && node.isConnected ? node.getBoundingClientRect() : null);
  const current = (sel) => document.querySelector('#app > .screen' + sel);
  /* Freie Bildbereiche (frame) je Bildschirm: Dort zeigt die Kamera ihren Ort. */
  function splashFrame() {
    const scr = current('.splash-screen');
    const h = rectOf(scr && scr.querySelector('.splash h1'));
    const b = rectOf(scr && scr.querySelector('.splash .btn'));
    return { top: h ? h.bottom + 4 : 0, bottom: b ? window.innerHeight - b.top + 6 : 0 };
  }
  /** Weltkarte: frei ist alles unter der HUD (Unterkante der HUD-Karten, live aus dem DOM) */
  function homeFrame() {
    const scr = current('.home');
    const top = rectOf(scr && scr.querySelector('.home-top')) || rectOf(scr && scr.querySelector('.topbar'));
    return { top: top ? Math.round(top.bottom + 6) : 0, bottom: 6 };
  }
  /** Sicherer Bereich der Inselschilder: nie unter der HUD, nie unter den Pfeilen (Hochformat) */
  function homeSafe() {
    const f = homeFrame();
    const side = document.body.classList.contains('w3d-pan') ? 62 : 8;
    return { top: f.top, bottom: 6, left: side, right: side };
  }
  /** Hindernisse für die Schilder: Flo in der Ecke – der 3D-Flo ragt mit den Ohren (und beim
      Hüpfen) über sein .mascot-Feld hinaus, darum oben etwas Luft dazu */
  function homeObstacles() {
    const m = LT.ui.mascot();
    if (!m || m.classList.contains('hidden')) return [];
    const r = m.getBoundingClientRect();
    return r.width ? [{ left: r.left - 4, right: r.right + 6, top: r.top - r.height * 0.24, bottom: r.bottom }] : [];
  }
  function areaFrame() {
    const scr = current('.area-screen');
    const bar = rectOf(scr && scr.querySelector('.topbar'));
    const hero = rectOf(scr && scr.querySelector('.area-hero'));
    return { top: bar ? bar.bottom : 0, bottom: hero && hero.height ? window.innerHeight - hero.bottom : 0 };
  }
  /** Was Flo unten links auf einer Insel nie verdecken soll (Titel, Symbole, Überschriften) */
  const FLO_AVOID = '.game-title, .game-icon, .kino-ticket-title, .kino-group > h3, .kino-head h2, .area-book-row .btn, .school-note';
  /**
   * Insel: Höhe des freien Bereichs (.area-hero) so wählen, dass Flo in der Ecke beim
   * Öffnen (oben gescrollt) keinen Kartentitel und kein Kartensymbol verdeckt. 3D: bevorzugt
   * wird der Bereich etwas niedriger (mehr Karten im Bild), sonst etwas höher, bis die Reihe
   * ganz unter Flo hindurch aus dem Bild rutscht. Flach ist er sonst 0 hoch und wächst nur,
   * wenn die Reihe dadurch ganz frei wird (höchstens 14 % der Höhe, 150 px – oben bleibt
   * dann etwas mehr Himmel). Liefert true, wenn sich etwas änderte.
   */
  function fitAreaHero(scr) {
    const hero = scr && scr.isConnected && scr.querySelector('.area-hero');
    const m = LT.ui.mascot();
    if (!hero) return false;
    const before = hero.style.height;
    hero.style.height = '';
    const flat = !document.body.classList.contains('w3d');
    const h0 = hero.offsetHeight;
    // Lage ohne Bewegung: Flo ohne Hüpfer/Einblenden (offset*), Karten im Endzustand ihres
    // Einflug-Effekts (kurz vorgespult, danach zurückgesetzt – es ruckelt nichts)
    if ((!h0 && !flat) || !m || m.classList.contains('hidden') || !m.offsetWidth) return hero.style.height !== before;
    const mr = { left: m.offsetLeft, top: m.offsetTop, width: m.offsetWidth, height: m.offsetHeight };
    const content = hero.parentElement;
    const sy = content ? content.scrollTop : 0;
    const vh = window.innerHeight;
    // die sichtbare Figur (etwas kleiner als ihr Feld) plus Luft über den Ohren – bis zum
    // Bildrand: ein Titel halb unter Flo und halb unter dem Rand wäre ebenso abgeschnitten
    const flo = { left: mr.left + mr.width * 0.06, right: mr.left + mr.width * 0.9, top: mr.top - 8, bottom: vh };
    const anims = scr.getAnimations ? scr.getAnimations({ subtree: true }) : [];
    const held = anims.map((a) => {
      const t = a.currentTime;
      try { const end = a.effect && a.effect.getComputedTiming().endTime; if (Number.isFinite(end)) a.currentTime = end; } catch (e) { /* egal */ }
      return t;
    });
    const items = [];
    scr.querySelectorAll(FLO_AVOID).forEach((n) => {
      const r = n.getBoundingClientRect();
      // Schrift zählt voll; ein Symbol, das Flo nur am Rand streift, wenig
      if (r.width && r.height && r.right > flo.left && r.left < flo.right) items.push({ top: r.top + sy, bottom: r.bottom + sy, k: n.matches('.game-icon') ? 0.2 : 1 });
    });
    anims.forEach((a, i) => { try { a.currentTime = held[i] == null ? 0 : held[i]; } catch (e) { /* egal */ } });
    const hit = (s, titles) => {
      let a = 0;
      for (const it of items) {
        if (titles && it.k < 1) continue;
        const t = it.top + s, b = Math.min(vh, it.bottom + s);
        if (t < vh) a += Math.max(0, Math.min(b, flo.bottom) - Math.max(t, flo.top)) * it.k;
      }
      return a;
    };
    if (!hit(0)) return hero.style.height !== before;
    const lo = flat ? 0 : Math.round(Math.max(130, h0 * 0.72)) - h0;
    const hi = flat ? Math.round(Math.min(150, vh * 0.14)) : Math.round(Math.min(vh * 0.52, h0 * 1.25)) - h0;
    let best = 0, bestCost = Infinity;
    for (let s = Math.ceil(lo); s <= hi; s += 2) {
      const cost = hit(s) * 1000 + Math.abs(s) * (s > 0 ? 3 : 1);
      if (cost < bestCost) { bestCost = cost; best = s; }
    }
    // flach nur, wenn dann keine Schrift mehr unter Flo liegt (sonst bliebe bloß eine Lücke
    // unter der Kopfleiste); ein Symbol am Rand darf Flo streifen
    if (best && (!flat || !hit(best, true))) hero.style.height = Math.round(h0 + best) + 'px';
    return hero.style.height !== before;
  }
  /**
   * Sticker-Album: Flo steht unten links über der Liste. Beim Öffnen wird ein kleiner Abstand
   * oben (gap) so gewählt, dass er möglichst wenig Sticker verdeckt (Überschriften und Lücken
   * zwischen den Seiten liegen dann unter ihm); am Ende hält ein Abstand in Flo-Höhe jede
   * Reihe frei schiebbar (app.js showAlbum).
   */
  function fitAlbumGap(scr) {
    const gap = scr && scr.isConnected && scr.querySelector('.album-gap');
    const end = scr && scr.querySelector('.album-end');
    const m = LT.ui.mascot();
    if (!gap) return;
    gap.style.height = '';
    if (!m || m.classList.contains('hidden') || !m.offsetWidth) return;
    const content = gap.parentElement;
    const sy = content ? content.scrollTop : 0;
    const vh = window.innerHeight;
    const flo = { left: m.offsetLeft + m.offsetWidth * 0.06, right: m.offsetLeft + m.offsetWidth * 0.9, top: m.offsetTop - 8 };
    // am Ende so viel Platz, dass die letzte Reihe ganz über Flo (mit Ohren) geschoben werden kann
    if (end) {
      const pb = content ? parseFloat(getComputedStyle(content).paddingBottom) || 0 : 0;
      end.style.height = Math.max(0, Math.round(vh - flo.top + 10 - pb)) + 'px';
    }
    const anims = scr.getAnimations ? scr.getAnimations({ subtree: true }) : [];
    const held = anims.map((a) => {
      const t = a.currentTime;
      try { const end = a.effect && a.effect.getComputedTiming().endTime; if (Number.isFinite(end)) a.currentTime = end; } catch (e) { /* egal */ }
      return t;
    });
    const items = [];
    scr.querySelectorAll('.sticker').forEach((n) => {
      const r = n.getBoundingClientRect();
      // gezählt wird die mittlere Hälfte: ein Rand, den Flo streift, lässt sich noch antippen
      if (r.width && r.right > flo.left && r.left < flo.right) items.push({ top: r.top + sy + r.height * 0.25, bottom: r.bottom + sy - r.height * 0.25 });
    });
    anims.forEach((a, i) => { try { a.currentTime = held[i] == null ? 0 : held[i]; } catch (e) { /* egal */ } });
    const hit = (s) => {
      let a = 0;
      for (const it of items) { const t = it.top + s, b = Math.min(vh, it.bottom + s); if (t < vh) a += Math.max(0, b - Math.max(t, flo.top)); }
      return a;
    };
    const h0 = hit(0);
    if (!h0) return;
    let best = 0, bestCost = h0 * 10;
    for (let s = 2, hi = Math.round(Math.min(130, vh * 0.16)); s <= hi; s += 2) {
      const c = hit(s) * 10 + s * 1.5;
      if (c < bestCost) { bestCost = c; best = s; }
    }
    if (best) gap.style.height = best + 'px';
  }
  window.addEventListener('resize', () => {
    // vor dem nächsten Bild der Welt (dort liest die Kamera den freien Bereich neu)
    if (A.screen === 'area') fitAreaHero(current('.area-screen'));
    else if (A.screen === 'album') fitAlbumGap(current('.album-screen'));
  });
  /** Antippen einer 3D-Insel (js/world3d/core.js) */
  A.onIslandTap = function (id) {
    if (A.screen === 'home') {
      if (id === 'hub') {
        LT.sfx.play('pop');
        LT.ui.cheer();
        if (LT.ui.onMascotTap) LT.ui.onMascotTap();
      } else if (LT.areaById(id)) {
        LT.sfx.play('click');
        A.showArea(id);
      }
    } else if (A.screen === 'area' && id === A.lastArea) {
      const a = LT.areaById(id);
      LT.sfx.play('pop');
      if (a) LT.speech.say(a.hello);
    }
  };

  /* ------------------------------------------------------------------
     Zeitmessung, Bewegungspause, Tageslimit
     ------------------------------------------------------------------ */
  let continuous = 0; // Sekunden seit der letzten Pause
  let pending = 0;
  let breakDue = false;

  function tick() {
    if (document.hidden) return;
    if (A.screen === 'splash' || A.screen === 'parents' || A.screen === 'pause' || A.screen === 'limit') return;
    continuous++;
    pending++;
    if (pending >= 10) {
      P.addTime(pending);
      pending = 0;
    }
    const s = P.settings();
    if (s.breakMinutes > 0 && continuous >= s.breakMinutes * 60) breakDue = true;
    if (limitReached() && A.screen !== 'game') A.showLimit();
  }
  setInterval(tick, 1000);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      if (pending) P.addTime(pending);
      pending = 0;
      LT.speech.stop();
      P.save(true);
    }
  });

  function limitReached() {
    const s = P.settings();
    if (!s.dailyLimit) return false;
    const extra = (P.profile.limitExtra && P.profile.limitExtra[U.today()]) || 0;
    return P.todaySeconds() >= (s.dailyLimit + extra) * 60;
  }

  /** Vor jedem Bildschirmwechsel: Pause fällig? Limit erreicht? */
  function gate(next) {
    if (limitReached()) {
      A.showLimit();
      return false;
    }
    if (breakDue) {
      A.showPause(next);
      return false;
    }
    return true;
  }
  A.gate = gate;

  const MOVES = [
    ['🐸', 'Hüpfe fünfmal wie ein Frosch!'],
    ['🦒', 'Mach dich ganz groß wie eine Giraffe – und dann ganz klein wie eine Maus!'],
    ['🦩', 'Stell dich auf ein Bein wie ein Flamingo und zähle bis zehn!'],
    ['🐶', 'Schüttel dich wie ein nasser Hund!'],
    ['🌬️', 'Kreise deine Arme wie eine Windmühle!'],
    ['🏃', 'Lauf ganz schnell auf der Stelle und zähle bis zehn!'],
    ['🐻', 'Stapfe wie ein Bär einmal durch das Zimmer!'],
    ['⭐', 'Mach drei Hampelmänner!'],
    ['🐢', 'Atme ganz langsam ein und aus, wie eine Schildkröte. Dreimal!'],
  ];

  A.showPause = function (next) {
    A.screen = 'pause';
    LT.engine.stop();
    const [icon, text] = U.pick(MOVES);
    const btn = LT.ui.button('Fertig – weiter!', () => {
      breakDue = false;
      continuous = 0;
      ov.remove();
      A.screen = null;
      (next || A.showHome)();
    }, { icon: '✅', cls: 'btn-green', big: true });
    btn.disabled = true;
    const counter = el('p.p-muted', '');
    const ov = LT.ui.overlay([
      el('h2', 'Bewegungspause!'),
      el('span.break-emoji.emoji', icon),
      el('p', text),
      counter,
      el('div.actions', btn),
    ]);
    if (LT.w3d) LT.w3d.go('sky');
    LT.speech.say('Zeit für eine kleine Bewegungspause! ' + text);
    let left = LT.config.test ? 1 : 20;
    counter.textContent = `Noch ${left} Sekunden …`;
    const iv = setInterval(() => {
      left--;
      counter.textContent = left > 0 ? `Noch ${left} Sekunden …` : 'Super gemacht!';
      if (left <= 0) {
        clearInterval(iv);
        btn.disabled = false;
        LT.sfx.play('star');
      }
    }, 1000);
  };

  A.showLimit = function () {
    if (A.screen === 'limit') return;
    A.screen = 'limit';
    LT.engine.stop();
    const { screen } = LT.ui.screen({ className: 'limit-screen', place: 'sky' });
    LT.ui.setMascot({ big: true });
    // 3D: Nacht über der Inselwelt, Flo macht sein Nickerchen – beim nächsten Bildschirm wieder Tag
    const W = LT.w3d;
    if (world() && W.env && W.env.setMood) {
      W.env.setMood('night', { instant: !!W.fastFlights }); // Testmodus: ohne Überblendung (wie die Kamera)
      if (W.flo && W.flo.sleep) W.flo.sleep(true);
      LT.ui.onLeave = () => {
        if (W.env && W.env.setMood) W.env.setMood('day', { instant: !!W.fastFlights });
        if (W.flo && W.flo.sleep) W.flo.sleep(false);
      };
    }
    screen.appendChild(
      el('div.splash',
        el('div.flo-big', { html: LT.ui.floSVG(), style: { animation: 'none', opacity: '0.9' } }),
        el('h1', { style: { fontSize: 'clamp(30px,6vmin,56px)' } }, 'Für heute ist Schluss!'),
        el('p', { style: { fontSize: 'clamp(18px,3vmin,26px)', maxWidth: '640px' } }, 'Flo ist müde und macht jetzt ein Nickerchen. 💤 Morgen spielen wir weiter!'),
        el('button.p-btn.light', { on: { click: () => parentGate(() => {
          const d = U.today();
          P.profile.limitExtra = P.profile.limitExtra || {};
          P.profile.limitExtra[d] = (P.profile.limitExtra[d] || 0) + 15;
          P.save(true);
          A.screen = null;
          A.showHome();
        }) } }, '🔒 Eltern: 15 Minuten verlängern')
      )
    );
    LT.speech.say('Für heute ist Schluss! Flo ist müde und macht ein Nickerchen. Morgen spielen wir weiter!');
  };

  /* ------------------------------------------------------------------
     Startbildschirm (wichtig: erste Berührung schaltet Ton & Stimme frei)
     ------------------------------------------------------------------ */
  A.showSplash = function () {
    A.screen = 'splash';
    // 3D: Flos Heimatinsel ist die Bühne zwischen Titel und Knopf (dort steht später der 3D-Flo)
    const { screen } = LT.ui.screen({ className: 'splash-screen', place: 'splash', frame: splashFrame });
    LT.ui.setMascot({ hidden: true });
    const start = () => {
      LT.sfx.unlock();
      LT.speech.unlock();
      LT.sfx.play('pop');
      A.screen = null;
      const name = P.name();
      A.showHome(true);
      LT.speech.say(
        name
          ? `Hallo ${name}! Ich bin Flo, der Fuchs. Schön, dass du da bist! Wohin wollen wir heute reisen?`
          : 'Hallo! Ich bin Flo, der Fuchs. Schön, dass du da bist! Wohin wollen wir heute reisen?'
      );
    };
    screen.appendChild(
      el('div.splash',
        el('h1', 'Lernwelt mit Flo'),
        el('div.flo-big', { html: LT.ui.floSVG(), on: { click: start }, role: 'button', 'aria-label': 'Los geht’s' }),
        LT.ui.button('Los geht’s!', start, { icon: '▶️', cls: 'btn-primary', big: true })
      )
    );
    screen.style.setProperty('--area', '#ff8a3d');
  };

  /* ------------------------------------------------------------------
     Tagesabenteuer: 3 Stationen aus verschiedenen Bereichen
     (ausgewogenes, verteiltes Üben – bevorzugt Neues und Übungsbedarf)
     ------------------------------------------------------------------ */
  function adventure() {
    const today = U.today();
    let adv = P.profile.adventure;
    const valid = adv && adv.date === today && adv.games.every((id) => LT.games[id]);
    if (!valid) {
      // Schulspiele (Klasse 1) nur, wenn die Schul-Reihe frei ist; Erklärfilme nie
      // (die stehen in Flos Kino und auf Flos Reise Teil 2).
      const school = schoolUnlocked();
      const k1 = P.settings().stage === 'klasse1';
      const scored = LT.gameOrder
        .map((id) => LT.games[id])
        .filter((g) => g.type !== 'free' && g.area !== 'kino' && (school || !isSchool(LT.areaById(g.area))))
        .map((g) => {
          const rec = P.profile.games[g.id];
          const st = P.status(g.id);
          let w = Math.random() * 3;
          if (!rec || !rec.rounds) w += 6;
          if (st === 'practice') w += 5;
          if (st === 'grow') w += 3;
          if (rec && rec.lastPlayed) w += Math.min(4, (Date.now() - rec.lastPlayed) / 86400000);
          // Bereiche mit Basiskompetenzen etwas häufiger
          if (g.area === 'zahlen' || g.area === 'sprache') w += 1;
          // Schulkinder: Schulstoff bevorzugen
          if (k1 && isSchool(LT.areaById(g.area))) w += 3;
          return { g, w };
        })
        .sort((a, b) => b.w - a.w);
      // Weich lenken: Spiele, deren Voraussetzungen (LT.reise.REQUIRES) noch fehlen, nur als Notnagel
      const ready = (g) => !LT.reise || !LT.reise.ready || LT.reise.ready(g.id);
      const ordered = scored.filter(({ g }) => ready(g)).concat(scored.filter(({ g }) => !ready(g)));
      const chosen = [];
      const usedAreas = new Set();
      for (const { g } of ordered) {
        if (usedAreas.has(g.area)) continue;
        chosen.push(g.id);
        usedAreas.add(g.area);
        if (chosen.length === 3) break;
      }
      adv = { date: today, games: chosen, done: chosen.map(() => false), rewarded: false };
      P.profile.adventure = adv;
      P.save();
    }
    return adv;
  }

  A.onRoundFinished = function (gameId, result) {
    fixForcedLevel(gameId, result);
    const st = LT.reise ? LT.reise.onRoundFinished(gameId, result) : null;
    // Reise-Station: „Nochmal“ startet so, wie es die Reise festlegt (nicht geschafft: leichter –
    // eine Stufe tiefer oder dieselbe Stufe mit flow −1). Die Ansage am Rundenende passt dazu:
    // „Wir üben das nochmal etwas leichter.“ (levelChange < 0) nur, wenn Nochmal wirklich leichter
    // startet; sonst keine Rückstufungs-Ansage (z. B. Station nach leichterer Runde geschlossen).
    if (st && st.nextLevel && lastOpts && lastOpts.from === 'reise' && forced && forced.id === gameId) {
      const played = forced.level;
      lastOpts.level = st.nextLevel;
      forced.level = st.nextLevel;
      lastOpts.startFlow = st.startFlow || 0;
      lastOpts.floor = st.floor || 0;
      const easier = st.nextLevel < played || lastOpts.startFlow < 0;
      if (result) {
        if (easier && !(result.levelChange < 0)) result.levelChange = -1;
        else if (!easier && result.levelChange < 0) result.levelChange = 0;
      }
    }
    const adv = P.profile.adventure;
    if (!adv || adv.date !== U.today()) return;
    const i = adv.games.indexOf(gameId);
    if (i >= 0 && !adv.done[i]) {
      adv.done[i] = true;
      P.save();
    }
  };

  /**
   * Wurde ein Spiel mit fester Stufe gestartet (Station von Flos Reise), rechnet
   * LT.progress die Anpassung von der gespeicherten Stufe aus. Hier wird sie
   * richtiggestellt: gespielt wurde `forced.level`. War das Kind schon weiter,
   * bleibt seine höhere Stufe erhalten (keine Rückstufung durch die Reise).
   */
  let forced = null; // { id, level, saved, savedMax, savedMastered }
  let lastOpts = null; // Start-Optionen des laufenden Spiels (für „Nochmal“ nach einer Reise-Station)
  function fixForcedLevel(gameId, result) {
    if (!forced || forced.id !== gameId || !result) return;
    const def = LT.games[gameId] || {};
    const rec = P.game(gameId);
    const max = def.levels || 1;
    const played = forced.level;
    const score = result.score;
    let after = played;
    if (score != null && def.type !== 'free') {
      if (score >= 0.8 && played < max) after = played + 1;
      else if (score < 0.5 && played > 1) after = played - 1;
    }
    const base = Math.max(forced.saved, played);
    const final = forced.saved > played ? forced.saved : after;
    rec.level = final;
    rec.maxLevelReached = Math.max(forced.savedMax, final, played);
    rec.mastered = !!(forced.savedMastered || (score === 1 && played === max));
    const last = rec.history[rec.history.length - 1];
    if (last) last.level = played;
    forced.saved = final; // für „Nochmal“
    forced.savedMax = rec.maxLevelReached;
    forced.savedMastered = rec.mastered;
    result.levelBefore = base;
    result.levelAfter = final;
    result.levelChange = final - base;
    P.save(true);
  }

  function renderAdventure() {
    const adv = adventure();
    if (!adv.games.length) return null;
    const allDone = adv.done.every(Boolean);
    const nextIdx = adv.done.indexOf(false);
    const stations = el('div.stations');
    adv.games.forEach((id, i) => {
      const g = LT.games[id];
      if (i > 0) stations.appendChild(el('span.station-arrow', '➜'));
      stations.appendChild(
        el('button.station' + (adv.done[i] ? '.done' : '') + (i === nextIdx ? '.next' : ''), {
          'aria-label': g.title,
          title: g.title,
          on: { click: () => { LT.sfx.play('click'); startGame(id, { from: 'home' }); } },
        }, U.emoji(g.icon))
      );
    });
    const chest = el('span.chest.emoji' + (allDone && !adv.rewarded ? '.open' : ''), adv.rewarded ? '🎉' : '🎁');
    const box = el('div.daily',
      el('div.daily-title', U.emoji('☀️'), el('span', 'Tagesabenteuer')),
      stations,
      el('span.station-arrow', '➜'),
      chest
    );
    chest.addEventListener('click', () => {
      if (allDone && !adv.rewarded) rewardAdventure();
      else LT.speech.say(adv.rewarded ? 'Das Tagesabenteuer hast du heute schon geschafft! Super!' : 'Schaffe alle drei Stationen, dann öffnet sich die Schatzkiste!');
    });
    return box;
  }

  function rewardAdventure() {
    const adv = P.profile.adventure;
    adv.rewarded = true;
    const fresh = P.giveBonusSticker();
    P.save(true);
    LT.sfx.play('sticker');
    LT.ui.confetti(140);
    const st = fresh.length ? LT.stickerById(fresh[fresh.length - 1]) : null;
    const ov = LT.ui.overlay([
      el('h2', 'Schatzkiste geöffnet!'),
      st ? el('span.sticker-reveal.emoji', st.e) : el('span.sticker-reveal.emoji', '🏆'),
      el('p', st ? `Ein Bonus-Sticker: ${st.name}!` : 'Du hast alle Sticker – du bist ein Superstar!'),
      el('div.actions', LT.ui.button('Juhu!', () => { ov.remove(); A.showHome(); }, { icon: '🎉', cls: 'btn-gold', big: true })),
    ]);
    LT.speech.say(`Hurra! Du hast das Tagesabenteuer geschafft! ${st ? 'Du bekommst einen Bonus-Sticker: ' + st.name + '!' : ''}`);
  }

  /* ------------------------------------------------------------------
     Flos Reise & Forscherbuch: große Knöpfe auf der Weltkarte
     ------------------------------------------------------------------ */
  function hasBook() {
    return !!(LT.wissen && typeof LT.wissen.showBook === 'function');
  }
  function openBook(onBack) {
    if (!hasBook()) return;
    LT.sfx.play('click');
    A.screen = 'book';
    LT.engine.stop();
    LT.wissen.showBook({ onBack });
  }
  A.openBook = openBook;

  /* ------------------------------------------------------------------
     Schule (Klasse 1): Lernstufe und Freischaltung
     ------------------------------------------------------------------ */
  const isSchool = (a) => !!(a && a.grade === 1);
  /** Schul-Reihe frei: Lernstufe „Klasse 1“ oder Flos Reise Teil 1 geschafft. */
  function schoolUnlocked() {
    if (LT.reise && LT.reise.schoolUnlocked) return LT.reise.schoolUnlocked();
    return P.settings().stage === 'klasse1';
  }
  A.schoolUnlocked = schoolUnlocked;
  /** Inseln gruppiert: Kita-Inseln und „Klasse 1“ (für den Elternbereich). */
  function areaGroups() {
    return [
      { title: null, areas: LT.areas.filter((a) => !isSchool(a)) },
      { title: '🎒 Klasse 1', areas: LT.areas.filter(isSchool) },
    ].filter((g) => g.areas.some((a) => LT.gamesOfArea(a.id).length));
  }

  function renderQuest() {
    const box = el('div.home-quest');
    if (LT.reise) {
      const jid = LT.reise.defaultJourney ? LT.reise.defaultJourney() : 'reise';
      const sum = LT.reise.summary(jid);
      const pct = sum.total ? Math.round((sum.done / sum.total) * 100) : 0;
      const ch = sum.chapter;
      const title = sum.title || 'Flos Reise';
      const cta = el('button.card-btn.reise-cta' + (jid === 'schule' ? '.is-schule' : ''), {
        'aria-label': title,
        title,
        on: { click: () => { LT.sfx.play('click'); LT.reise.show({ journey: jid }); } },
      },
        el('span.reise-cta-flo', { html: LT.ui.floSVG() }),
        el('span.reise-cta-text',
          el('span.reise-cta-title', U.emoji(sum.icon || '🗺️'), el('span', title)),
          el('span.reise-cta-places', sum.chapters.map((c, i, all) => {
            const cur = ch ? all.findIndex((x) => x.id === ch.id) : all.length - 1;
            const far = i < cur - 1 || i > Math.max(cur, 1) + 2 ? '.far' : '';
            return el('span.reise-cta-place' + (ch && c.id === ch.id ? '.now' : c.opened ? '.past' : '.later') + far, U.emoji(c.unlocked ? c.icon : '☁️'));
          })),
          el('span.reise-cta-meter', { title: `${sum.done} von ${sum.total}` }, el('i', { style: { width: pct + '%' } }))
        ),
        el('span.reise-cta-deco.emoji', { 'aria-hidden': 'true' }, sum.goal || '🏰'),
        // Hinweis: Flo hat heute persönliche Tipps (Extra-Stationen auf der Reise)
        LT.reise.tips && LT.reise.tips().some((t) => !t.done) ? el('span.reise-cta-tip.emoji', { 'aria-hidden': 'true', title: 'Flos Tipps' }, '💡') : null
      );
      box.appendChild(cta);
    }
    if (hasBook()) {
      box.appendChild(
        el('button.card-btn.book-cta', { 'aria-label': 'Forscherbuch', title: 'Forscherbuch', on: { click: () => openBook(A.showHome) } },
          U.emoji('📚'),
          el('span', 'Forscher\u00ADbuch')
        )
      );
    }
    return box.children.length ? box : null;
  }

  /* ------------------------------------------------------------------
     Weltkarte (Startseite)
     ------------------------------------------------------------------ */
  A.showHome = function (fromSplash) {
    if (!gate(A.showHome)) return;
    A.screen = 'home';
    LT.engine.stop();
    // Mit 3D ist die Inselwelt die Karte: Schilder über den Inseln statt Kartenraster
    const map3d = world();
    const albumBtn = el('button.btn-round', { title: 'Sticker-Album', 'aria-label': 'Sticker-Album', on: { click: () => { LT.sfx.play('click'); A.showAlbum(); } } }, U.emoji('📒'));
    const parentBtn = el('button.btn-round', { title: 'Elternbereich', 'aria-label': 'Elternbereich', style: { opacity: '0.8' }, on: { click: () => parentGate(A.showParents) } }, U.emoji('🔒'));
    const { screen } = LT.ui.screen({ className: 'home' + (map3d ? ' is-map' : ''), title: 'Lernwelt mit Flo', icon: '🦊', right: [LT.ui.starCounter(), albumBtn, parentBtn], place: 'home', frame: homeFrame, live: true });
    screen.style.setProperty('--area', '#4a90e2');
    const content = el('div.content');
    screen.appendChild(content);
    // Flo bleibt klein in der Ecke: groß läge er beim Öffnen auf der ersten Inselkarte
    // (flach) – in 3D wohnt er ohnehin auf seiner Insel
    LT.ui.setMascot({ big: false });
    LT.ui.onMascotTap = () => LT.speech.say(LT.reise ? 'Tippe auf eine Insel! Oder spiel das Tagesabenteuer mit den drei Stationen. Auf Flos Reise gehen wir Schritt für Schritt immer weiter.' : 'Tippe auf eine Insel! Oder spiel das Tagesabenteuer mit den drei Stationen.');

    const name = P.name();
    content.appendChild(el('div.home-head', el('h1', name ? `Hallo ${name}!` : 'Hallo!')));
    const top = el('div.home-top');
    const quest = renderQuest();
    if (quest) top.appendChild(quest);
    const adv = renderAdventure();
    if (adv) top.appendChild(adv);
    content.appendChild(top);

    const { grid, school } = areaCards();
    const flat = () => { content.appendChild(grid); if (school) content.appendChild(school); };
    if (map3d) {
      // Schilder-Ebene über der Leinwand; Inseln selbst sind auch antippbar (core: W.interactive)
      const map = el('div.w3d-map', { role: 'group', 'aria-label': 'Weltkarte' }, grid, school);
      const pan = (dx) => { if (LT.w3d.pan(dx)) LT.sfx.play('click'); };
      map.appendChild(el('button.w3d-pan-btn.is-left', { type: 'button', 'aria-label': 'Karte nach links', title: 'Karte nach links', on: { click: () => pan(-0.6) } }, el('span', { 'aria-hidden': 'true' }, '‹')));
      map.appendChild(el('button.w3d-pan-btn.is-right', { type: 'button', 'aria-label': 'Karte nach rechts', title: 'Karte nach rechts', on: { click: () => pan(0.6) } }, el('span', { 'aria-hidden': 'true' }, '›')));
      screen.appendChild(map);
      whenWorld((ok) => {
        if (!screen.isConnected) return;
        if (!ok) { // 3D doch nicht verfügbar → flache Weltkarte
          screen.classList.remove('is-map');
          map.remove();
          flat();
          return;
        }
        // Schilder am Strand vor jeder Insel; sie weichen einander, den Wahrzeichen und Flo aus
        const opts = { shore: true, depth: true, scale: [0.82, 1.06], avoid: 'map', safe: homeSafe, obstacles: homeObstacles };
        map.querySelectorAll('.area-card[data-area]').forEach((card) => LT.w3d.labelIsland(card.dataset.area, card, opts));
        map.classList.add('is-ready');
        peekIslands(map);
      });
    } else flat();

    const adv2 = P.profile.adventure;
    if (!fromSplash && adv2 && adv2.done.every(Boolean) && !adv2.rewarded) {
      setTimeout(() => LT.speech.say('Du hast alle drei Stationen geschafft! Tippe auf die Schatzkiste!'), 400);
    }
  };

  /**
   * Geschobene 3D-Weltkarte (Hochformat): In den Pfeil-Knöpfen zeigen kleine Symbole, welche
   * Inseln auf dieser Seite außer Sicht liegen (die nächste zuerst, gesperrte Schul-Inseln
   * nicht). core.js setzt dafür data-w3d-off an den Schildern.
   */
  function peekIslands(map) {
    const btns = { left: map.querySelector('.w3d-pan-btn.is-left'), right: map.querySelector('.w3d-pan-btn.is-right') };
    const boxes = {};
    Object.keys(btns).forEach((k) => { if (btns[k]) btns[k].appendChild((boxes[k] = el('span.w3d-pan-peek', { 'aria-hidden': 'true' }))); });
    let queued = false;
    const update = () => {
      queued = false;
      if (!map.isConnected) return;
      const I = LT.w3d.islands || {};
      const x = (c) => (I[c.dataset.area] ? I[c.dataset.area].pos.x : 0);
      Object.keys(boxes).forEach((side) => {
        const cards = [...map.querySelectorAll(`.area-card[data-w3d-off="${side}"]`)].filter((c) => !c.closest('.school-section.is-locked'));
        cards.sort((a, b) => (side === 'left' ? x(b) - x(a) : x(a) - x(b)));
        const list = cards.slice(0, 3).map((c) => c.dataset.area);
        btns[side].classList.toggle('is-empty', !list.length); // auf dieser Seite kommt nichts mehr
        if (boxes[side].dataset.ids === list.join(',')) return;
        boxes[side].dataset.ids = list.join(',');
        boxes[side].replaceChildren(...list.map((id) => {
          const a = LT.areaById(id);
          const chip = el('span.w3d-peek-chip', U.emoji(a ? a.icon : '🏝️'));
          if (a) LT.ui.applyArea(chip, a);
          return chip;
        }));
      });
    };
    const schedule = () => { if (!queued) { queued = true; requestAnimationFrame(update); } };
    new MutationObserver(schedule).observe(map, { subtree: true, attributes: true, attributeFilter: ['data-w3d-off'] });
    schedule();
  }

  /** Inselkarten der Weltkarte: Kita-Inseln (.areas) und Schul-Reihe (.school-section). */
  function areaCards() {
    const grid = el('div.areas');
    const schoolOpen = schoolUnlocked();
    const schoolGrid = el('div.areas.school-areas');
    LT.areas.forEach((a) => {
      const games = LT.gamesOfArea(a.id);
      if (!games.length) return;
      const school = isSchool(a);
      const reached = U.sum(games.map((g) => (P.profile.games[g.id] ? P.profile.games[g.id].maxLevelReached || 1 : 0)));
      const possible = U.sum(games.map((g) => g.levels));
      const pct = possible ? Math.round((reached / possible) * 100) : 0;
      const card = el('button.card-btn.area-card', {
        'aria-label': a.title,
        title: school && !schoolOpen ? a.title + ' – ab Schulkind-Stufe' : null, // Schloss-Hinweis (3D: nur als Symbol)
        data: { area: a.id },
        on: { click: () => { LT.sfx.play('click'); A.showArea(a.id); } },
      },
        el('span.area-deco', { style: { left: '8%', top: '10%' } }, a.deco[0]),
        el('span.area-deco', { style: { right: '8%', top: '12%' } }, a.deco[1]),
        el('span.area-deco', { style: { left: '12%', bottom: '10%' } }, a.deco[2]),
        el('span.area-deco.emoji', { style: { right: '10%', bottom: '12%' } }, a.deco[3]),
        U.emoji(a.icon, 'area-icon'),
        el('span.area-title', a.title),
        el('span.area-meter', { title: 'Fortschritt' }, el('i', { style: { width: pct + '%' } })),
        school && !schoolOpen ? el('span.school-lock', U.emoji('🔒'), ' ab Schulkind-Stufe') : null
      );
      LT.ui.applyArea(card, a);
      if (school) card.classList.add('school-card');
      (school ? schoolGrid : grid).appendChild(card);
    });
    let section = null;
    if (schoolGrid.children.length) {
      section = el('section.school-section' + (schoolOpen ? '' : '.is-locked'), { 'aria-label': 'Schule – für Schulkinder' },
        el('header.school-banner',
          U.emoji('🎒', 'school-banner-icon'),
          el('div.school-banner-text',
            el('h2', 'Schule'),
            el('p', 'für Schulkinder · Klasse 1')
          ),
          schoolOpen ? U.emoji('⭐', 'school-banner-star') : el('span.school-lock.is-banner', U.emoji('🔒'), ' ab Schulkind-Stufe')
        ),
        schoolGrid
      );
    }
    return { grid, school: section };
  }

  /* ------------------------------------------------------------------
     Insel (Bereich) mit Spielkarten
     ------------------------------------------------------------------ */
  A.showArea = function (areaId) {
    if (!gate(() => A.showArea(areaId))) return;
    const a = LT.areaById(areaId);
    if (!a) return A.showHome();
    A.screen = 'area';
    A.lastArea = areaId;
    LT.engine.stop();
    // 3D: Die Insel steht oben im freien Bereich (.area-hero), darunter scrollen die Spielkarten
    const { screen } = LT.ui.screen({ area: a, className: 'area-screen', title: a.title, icon: a.icon, onBack: A.showHome, right: [LT.ui.starCounter()], place: { kind: 'area', id: areaId }, frame: areaFrame });
    screen.dataset.area = areaId;
    const content = el('div.content');
    screen.appendChild(content);
    content.appendChild(el('div.area-hero', { 'aria-hidden': 'true' }));
    LT.ui.setMascot({ big: false });
    LT.ui.onMascotTap = () => LT.speech.say(a.hello + ' Tippe auf ein Spiel!');

    if (areaId === 'wissen' && hasBook()) {
      content.appendChild(
        el('div.area-book-row',
          LT.ui.button('Mein Forscherbuch', () => openBook(() => A.showArea('wissen')), { icon: '📚', cls: 'btn-primary', big: true })
        )
      );
    }

    if (isSchool(a) && !schoolUnlocked()) {
      content.appendChild(el('p.school-note', U.emoji('🎒'), ' Das ist schon Schulstoff. Probier ruhig mal aus!'));
    }
    // Flo in der Ecke soll beim Öffnen keine Karte verdecken (Schrift lädt evtl. später)
    const fitHero = () => {
      fitAreaHero(screen);
      if (document.fonts && document.fonts.status !== 'loaded') {
        document.fonts.ready.then(() => { if (A.screen === 'area' && fitAreaHero(screen) && world() && LT.w3d.refreshPlace) LT.w3d.refreshPlace(); });
      }
    };
    if (areaId === 'kino' && LT.kino && LT.kino.renderIsland) {
      LT.kino.renderIsland(content, { onPlay: (id) => startGame(id, { from: 'area' }) });
      fitHero();
      if (!A.greeted[areaId]) { A.greeted[areaId] = true; LT.speech.say(a.hello); } else LT.speech.say('Welchen Film möchtest du sehen?');
      return;
    }

    const grid = el('div.grid');
    // Noch nicht „bereite“ Spiele (Voraussetzung aus LT.reise.REQUIRES fehlt) dezent mit 🌱
    // markieren und nach hinten sortieren – nie sperren.
    const readyOf = (g) => !LT.reise || !LT.reise.ready || LT.reise.ready(g.id);
    const list = LT.gamesOfArea(areaId);
    list.filter(readyOf).concat(list.filter((g) => !readyOf(g))).forEach((g) => {
      const rec = P.profile.games[g.id];
      const later = !readyOf(g);
      const pips = el('div.level-pips', { 'aria-label': `Stufe ${rec ? rec.level : 1} von ${g.levels}` });
      if (g.type !== 'free') for (let i = 1; i <= g.levels; i++) pips.appendChild(el('i' + (rec && rec.rounds && i <= rec.level ? '.on' : '')));
      const card = el('button.card-btn.game-card' + (later ? '.is-later' : ''), {
        'aria-label': g.title + (later ? ' – für später' : ''),
        title: later ? 'Für später: erst die Grundlagen üben' : null,
        on: { click: () => { LT.sfx.play('click'); startGame(g.id, { from: 'area' }); } },
      },
        !rec || !rec.rounds ? el('span.new-badge', 'neu') : null,
        later ? el('span.later-badge.emoji', { 'aria-hidden': 'true' }, '🌱') : null,
        rec && rec.mastered ? el('span.crown.emoji', '👑') : null,
        U.emoji(g.icon, 'game-icon'),
        el('span.game-title', g.title),
        pips
      );
      grid.appendChild(card);
    });
    content.appendChild(grid);
    fitHero();

    if (!A.greeted[areaId]) {
      A.greeted[areaId] = true;
      LT.speech.say(a.hello);
    } else {
      LT.speech.say('Was möchtest du spielen?');
    }
  };

  /**
   * Spiel starten. from: 'home' | 'area' | 'reise'; level: feste Stufe (Station der Reise);
   * params: Parameter der Reise-Station (→ ctx.params im Spiel, sonst {}).
   * startFlow (−1) / floor: Reise, zweiter Versuch einer Station – Runde startet leichter,
   * Aufgabenstufe nicht unter floor (siehe LT.engine.start).
   */
  function startGame(id, { from, level, params, startFlow, floor } = {}) {
    if (!gate(() => startGame(id, { from, level, params, startFlow, floor }))) return;
    const g = LT.games[id];
    if (!g) return;
    A.screen = 'game';
    A.gameFrom = from || 'area';
    let back = () => A.showArea(g.area);
    if (from === 'home') back = A.showHome;
    else if (from === 'reise' && LT.reise) back = () => LT.reise.onGameExit();
    const opts = { onExit: (result) => {
      forced = null;
      // Flos Kino: nach dem Film direkt das gewählte Übungsspiel („Jetzt üben“)
      const practice = result && g.area === 'kino' && LT.kino && LT.kino.takePractice ? LT.kino.takePractice() : null;
      if (practice && from !== 'reise') startGame(practice, { from: from === 'home' ? 'home' : 'area' });
      else back();
    } };
    opts.from = from || 'area';
    opts.params = params && typeof params === 'object' ? Object.assign({}, params) : {};
    if (startFlow < 0) opts.startFlow = -1; // Reise: zweiter Versuch startet leichter
    if (floor > 1) opts.floor = floor;
    // 🌱 im freien Spiel: Voraussetzung fehlt → Spiel startet trotzdem, Flo gibt vorher
    // einmal pro Spiel und Tag einen kurzen Tipp (LT.reise.sproutHint)
    if (opts.from === 'area' && !level && LT.reise && LT.reise.sproutHint) {
      const tip = LT.reise.sproutHint(id);
      if (tip) opts.preSay = tip;
    }
    lastOpts = opts;
    if (level) {
      const rec = P.game(id);
      opts.level = U.clamp(level, 1, g.levels || 1);
      forced = { id, level: opts.level, saved: rec.level || 1, savedMax: rec.maxLevelReached || 1, savedMastered: !!rec.mastered };
    } else forced = null;
    LT.engine.start(id, opts);
  }
  A.startGame = startGame;

  /* ------------------------------------------------------------------
     Sticker-Album
     ------------------------------------------------------------------ */
  A.showAlbum = function () {
    A.screen = 'album';
    LT.engine.stop();
    const { screen } = LT.ui.screen({ className: 'album-screen', title: 'Mein Sticker-Album', icon: '📒', onBack: A.showHome, right: [LT.ui.starCounter()], place: 'sky' });
    screen.style.setProperty('--area', '#ff5fa2');
    const content = el('div.content');
    screen.appendChild(content);
    LT.ui.setMascot({ big: false });
    content.appendChild(el('div.album-gap', { 'aria-hidden': 'true' }));
    const have = new Set(P.profile.stickers);
    const fresh = new Set(P.profile.freshStickers || []);
    const total = LT.stickers.length;
    const next = P.starsToNextSticker();
    content.appendChild(
      el('div.album-progress',
        el('span', `${have.size} von ${total} Stickern`),
        el('div.meter', el('i', { style: { width: Math.round((have.size / total) * 100) + '%' } })),
        next ? el('span', `Noch ${next} `, U.emoji('⭐'), ' bis zum nächsten') : el('span', 'Album komplett! ', U.emoji('🏆'))
      )
    );
    const pages = el('div.album-pages');
    LT.stickerThemes.forEach((t) => {
      const grid = el('div.album-grid');
      LT.stickers.filter((s) => s.theme === t.id).forEach((s) => {
        const owned = have.has(s.id);
        grid.appendChild(
          el('button.sticker' + (owned ? '' : '.locked') + (fresh.has(s.id) ? '.fresh' : ''), {
            'aria-label': owned ? s.name : 'noch nicht gesammelt',
            on: { click: (e) => {
              if (owned) {
                LT.sfx.play('pop');
                LT.ui.animate(e.currentTarget, 'joy');
                LT.speech.say(s.name);
              } else {
                LT.speech.say('Diesen Sticker hast du noch nicht. Sammle Sterne, dann bekommst du ihn!');
              }
            } },
          }, owned ? U.emoji(s.e) : '?')
        );
      });
      pages.appendChild(el('div.album-page', el('h3', U.emoji(t.icon), t.title), grid));
    });
    content.appendChild(pages);
    // am Ende Platz in Flo-Höhe: jede Reihe lässt sich unter ihm hervorschieben
    content.appendChild(el('div.album-end', { 'aria-hidden': 'true' }));
    fitAlbumGap(screen);
    if (document.fonts && document.fonts.status !== 'loaded') document.fonts.ready.then(() => { if (A.screen === 'album') fitAlbumGap(screen); });
    P.profile.freshStickers = [];
    P.save();
    const hello = have.size ? `Du hast schon ${have.size} Sticker gesammelt!` : 'Hier kommen deine Sticker hinein. Spiele und sammle Sterne!';
    LT.speech.say(hello);
    LT.ui.onMascotTap = () => LT.speech.say(hello); // (nicht den Hinweis des vorigen Bildschirms)
  };

  /* ------------------------------------------------------------------
     Eltern-Schranke (Rechenaufgabe, die Vorschulkinder i. d. R. nicht lösen)
     ------------------------------------------------------------------ */
  function parentGate(onOk) {
    LT.speech.stop();
    const a = U.randInt(6, 9);
    const b = U.randInt(6, 9);
    let input = '';
    const display = el('div.gate-display', '–');
    const keys = el('div.keypad');
    const press = (k) => {
      if (k === '⌫') input = input.slice(0, -1);
      else if (k === 'OK') {
        if (Number(input) === a * b) {
          ov.remove();
          onOk();
          return;
        }
        input = '';
        LT.ui.animate(display, 'shake');
      } else if (input.length < 3) input += k;
      display.textContent = input || '–';
    };
    ['1', '2', '3', '4', '5', '6', '7', '8', '9', '⌫', '0', 'OK'].forEach((k) => keys.appendChild(el('button', { on: { click: () => press(k) } }, k)));
    const ov = LT.ui.overlay([
      el('h2', { style: { fontSize: '26px' } }, 'Nur für Erwachsene'),
      el('p', `Bitte lösen: ${a} × ${b} = ?`),
      display,
      keys,
      el('div.actions', el('button.p-btn.light', { on: { click: () => ov.remove() } }, 'Abbrechen')),
    ], { className: 'gate', cancel: () => ov.remove() });
    if (LT.config.test) ov.dataset.answer = String(a * b);
  }
  A.parentGate = parentGate;

  /* ------------------------------------------------------------------
     Elternbereich
     ------------------------------------------------------------------ */
  A.showParents = function (tab = 'overview') {
    A.screen = 'parents';
    LT.engine.stop();
    LT.speech.stop();
    const { screen } = LT.ui.screen({ className: 'parents', title: 'Elternbereich', icon: '👪', onBack: () => { A.screen = null; if (LT.w3d) LT.w3d.wake(); A.showHome(); }, place: 'sky' });
    screen.style.setProperty('--area', '#2b2d42');
    LT.ui.setMascot({ hidden: true });
    if (LT.w3d) LT.w3d.sleep(); // Akku sparen: nach dem Flug zum Himmel bleibt das Bild stehen
    const content = el('div.content');
    screen.appendChild(content);
    const tabs = [
      ['overview', '📊 Überblick'],
      ['progress', '📈 Lernstand'],
      ['settings', '⚙️ Einstellungen'],
      ['didactics', '🎓 Pädagogik'],
      ['help', '❓ Hilfe'],
    ];
    const tabBar = el('div.tabs');
    tabs.forEach(([id, label]) => tabBar.appendChild(el('button.tab' + (id === tab ? '.active' : ''), { on: { click: () => A.showParents(id) } }, label)));
    content.appendChild(tabBar);
    const body = el('div');
    content.appendChild(body);
    ({ overview: renderOverview, progress: renderProgress, settings: renderSettings, didactics: renderDidactics, help: renderHelp })[tab](body);
  };

  function fmtMin(sec) {
    const m = Math.round(sec / 60);
    if (m < 60) return `${m} Min.`;
    return `${Math.floor(m / 60)} Std. ${m % 60} Min.`;
  }

  function renderOverview(body) {
    const prof = P.profile;
    const games = Object.entries(prof.games);
    const rounds = U.sum(games.map(([, g]) => g.rounds || 0));
    const tasks = U.sum(games.map(([, g]) => g.tasks || 0));
    const first = U.sum(games.map(([, g]) => g.firstTry || 0));
    const week = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = U.today(d);
      week.push({ label: ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'][d.getDay()], sec: prof.daily[key] || 0 });
    }
    const weekSec = U.sum(week.map((w) => w.sec));
    body.appendChild(
      el('div.p-kpis',
        kpi('⭐ ' + prof.stars, 'Sterne gesammelt'),
        kpi(`${prof.stickers.length}/${LT.stickers.length}`, 'Sticker im Album'),
        kpi(fmtMin(P.todaySeconds()), 'Lernzeit heute'),
        kpi(fmtMin(weekSec), 'Lernzeit 7 Tage'),
        kpi(String(rounds), 'Runden gespielt'),
        kpi(tasks ? Math.round((first / tasks) * 100) + ' %' : '–', 'auf Anhieb richtig')
      )
    );
    if (LT.reise) body.appendChild(renderReiseCard());
    const maxSec = Math.max(60, ...week.map((w) => w.sec));
    body.appendChild(
      el('div.p-card',
        el('h3', 'Lernzeit der letzten 7 Tage'),
        el('div.p-week', week.map((w) => el('div.col', el('i', { style: { height: Math.round((w.sec / maxSec) * 100) + '%' }, title: fmtMin(w.sec) }), el('span', w.label))))
      )
    );

    // Empfehlungen
    const all = LT.gameOrder.map((id) => LT.games[id]).filter((g) => g.type !== 'free');
    const practice = all.filter((g) => P.status(g.id) === 'practice');
    const solid = all.filter((g) => P.status(g.id) === 'solid');
    const untried = all.filter((g) => P.status(g.id) === 'new');
    const rec = el('div.p-card', el('h3', 'Empfehlungen'));
    const ul = el('ul');
    if (practice.length) ul.appendChild(el('li', el('b', 'Gemeinsam üben: '), practice.slice(0, 4).map((g) => g.title).join(', '), ' – hier braucht Ihr Kind noch Unterstützung. Spielen Sie diese Spiele gemeinsam und übertragen Sie sie in den Alltag (siehe Tab „Pädagogik“).'));
    if (solid.length) ul.appendChild(el('li', el('b', 'Stärken: '), solid.slice(0, 6).map((g) => g.title).join(', '), ' – sicher gemeistert. Loben Sie die Anstrengung, nicht das „Schlau-Sein“.'));
    if (untried.length) ul.appendChild(el('li', el('b', 'Noch nicht ausprobiert: '), untried.length + ' Spiele, z. B. ', untried.slice(0, 4).map((g) => g.title).join(', '), '.'));
    if (!ul.children.length) ul.appendChild(el('li', 'Noch keine Daten – viel Spaß beim ersten Ausprobieren!'));
    rec.appendChild(ul);
    body.appendChild(rec);

    // Bereiche
    const areaCard = el('div.p-card', el('h3', 'Fortschritt nach Bereichen'));
    const table = el('table.p-table', el('tr', el('th', 'Bereich'), el('th', 'Stufen erreicht'), el('th', 'Auf Anhieb richtig'), el('th', 'Runden')));
    areaGroups().forEach((grp) => {
      if (grp.title) table.appendChild(el('tr.p-group-row', el('th', { colSpan: 4 }, grp.title)));
      grp.areas.forEach((a) => {
      const gs = LT.gamesOfArea(a.id);
      if (!gs.length) return;
      const recs = gs.map((g) => prof.games[g.id]).filter(Boolean);
      const reached = U.sum(gs.map((g) => (prof.games[g.id] ? prof.games[g.id].maxLevelReached || 1 : 0)));
      const possible = U.sum(gs.map((g) => g.levels));
      const t = U.sum(recs.map((r) => r.tasks || 0));
      const f = U.sum(recs.map((r) => r.firstTry || 0));
      table.appendChild(
        el('tr',
          el('td', `${a.icon} ${a.title}`),
          el('td', el('div.p-bar', { title: `${reached}/${possible}` }, el('i', { style: { width: Math.round((reached / possible) * 100) + '%' } }))),
          el('td', t ? Math.round((f / t) * 100) + ' %' : '–'),
          el('td', String(U.sum(recs.map((r) => r.rounds || 0))))
        )
      );
      });
    });
    areaCard.appendChild(table);
    body.appendChild(areaCard);
  }
  function renderReiseCard() {
    const R = LT.reise;
    const card = el('div.p-card', el('h3', '🗺️ Flos Reise – der Lernpfad'));
    const list = R.journeyList ? R.journeyList() : [{ id: 'reise', part: 1, title: 'Flos Reise', icon: '🗺️' }];
    list.forEach((jr) => {
      const sum = R.summary(jr.id);
      const cur = sum.chapter;
      const box = el('div.p-journey');
      box.appendChild(el('h4', `${jr.icon} Teil ${jr.part}: ${jr.title}`, jr.part === 2 && !sum.unlocked ? el('span.p-badge.new', ' noch nicht freigeschaltet') : null));
      box.appendChild(
        el('p', el('b', `Station ${Math.min(sum.done + (sum.finished ? 0 : 1), sum.total)} von ${sum.total}`),
          ` · ${sum.done} geschafft · `, !sum.total ? 'Stationen folgen' : sum.finished ? 'Teil abgeschlossen 🏆' : `aktuelles Kapitel: ${cur.icon} ${cur.title}`)
      );
      box.appendChild(el('div.p-bar', { style: { height: '14px' } }, el('i', { style: { width: (sum.total ? Math.round((sum.done / sum.total) * 100) : 0) + '%' } })));
      box.appendChild(el('p.p-muted', jr.part === 1
        ? `${sum.chapters.length} Kapitel, in denen die Fähigkeiten aufeinander aufbauen (Spiralcurriculum): Jede Fähigkeit kommt zuerst leicht und später auf höherer Stufe wieder. Eine Station gilt als geschafft, wenn Ihr Kind mindestens 60 % der Aufgaben auf Anhieb löst – sonst wird sie einmal eine Stufe leichter geübt und gilt nach der zweiten Runde als geschafft (niemand hängt fest; Sterne gibt es für jede Runde). Die Stufe der Station wird fest gespielt, eine bereits höhere Stufe Ihres Kindes bleibt erhalten. Buchstaben werden in Paketen eingeführt (M A O L → S I E U R N → T H), erstes Lesen nutzt nur diese Buchstaben.`
        : `${jr.chapters.length} Kapitel rund um den Schulalltag (Startklar, Klassenzimmer, Bücherei, Markt, Labor, Schulgarten, Ausflug, Schulfest) mit den Schulspielen der Klasse 1. Das Kapitel „Startklar“ wiederholt die Grundlagen aus Teil 1 für Kinder, die direkt mit „Klasse 1“ einsteigen (nach Teil 1 schon erledigt). Die Stufen steigen ohne Lücke; vor neuen Themen steht ein kurzer Erklärfilm aus Flos Kino 🎬. Freigeschaltet durch die Lernstufe „Klasse 1“ oder sobald Teil 1 geschafft ist.`));
      const ul = el('ul.p-reise-list');
      sum.chapters.forEach((c, i) => {
        ul.appendChild(
          el('li',
            el('span', c.opened ? '✅' : c.unlocked ? '🟡' : '⚪'),
            el('div',
              el('b', `${i + 1}. ${c.icon} ${c.title}`), ` – ${c.done}/${c.total} Stationen`,
              el('span.p-muted', c.focus)
            )
          )
        );
      });
      box.appendChild(el('details.p-details', el('summary', 'Kapitel und Lernschwerpunkte'), ul));
      if (sum.missing.length) box.appendChild(el('p.p-muted', `Noch nicht vorhandene Spiele oder Filme werden übersprungen (${sum.missing.length}).`));
      box.appendChild(
        el('div.p-row',
          el('button.p-btn.light', { on: { click: () => { A.screen = null; R.show({ onBack: A.showHome, journey: jr.id }); } } }, `${jr.icon} Teil ${jr.part} ansehen`),
          el('button.p-btn.danger', { on: { click: () => {
            LT.ui.ask(`Teil ${jr.part} („${jr.title}“) wirklich zurücksetzen? Sterne, Sticker und Stufen bleiben erhalten.`, { yes: 'Zurücksetzen', danger: true }).then((ok) => { if (ok) {
              R.reset(jr.id);
              LT.ui.toast('Reise zurückgesetzt');
              A.showParents('overview');
            } });
          } } }, `↺ Teil ${jr.part} zurücksetzen`)
        )
      );
      card.appendChild(box);
    });
    const tipList = R.tips ? R.tips() : [];
    card.appendChild(el('p', el('b', '💡 Flos Tipps heute: '), tipList.length
      ? tipList.map((t) => `${t.label}: ${t.def.title}${t.done ? ' ✓' : ''}`).join(' · ')
      : 'erscheinen, sobald Ihr Kind die ersten Spiele gespielt hat.'));
    card.appendChild(el('p.p-muted', 'Bis zu drei freiwillige Extra-Stationen (in beiden Teilen), berechnet aus dem Lernstand: Wiederholen (Spiel mit den meisten fälligen Inhalten), Üben (schwächster Bereich, aktuelle Stufe) und Stärke (ein sicher gekonntes Spiel für ein Erfolgserlebnis). Sie blockieren die Reise nicht.'));
    return card;
  }
  function kpi(value, label) {
    return el('div.p-kpi', el('b', value), el('span', label));
  }

  const STATUS = {
    new: ['new', 'noch nicht gespielt'],
    practice: ['practice', 'üben'],
    grow: ['grow', 'im Aufbau'],
    solid: ['solid', 'sicher'],
  };

  /** Lerninhalte eines Spiels für die Eltern: sicher gelernt, fällig, übt gerade (lesbare Schlüssel). */
  function itemInfo(id) {
    const sum = P.itemSummary(id);
    if (!sum.total) return null;
    const items = P.items(id);
    const learned = Object.keys(items).filter((k) => items[k].b >= 4);
    const due = P.dueItems(id);
    const list = (keys, n = 8) => keys.slice(0, n).join(', ') + (keys.length > n ? ' …' : '');
    return { sum, learned, due, list };
  }

  function renderProgress(body) {
    body.appendChild(el('p.p-muted', 'Die Stufe passt sich automatisch an (≥ 80 % auf Anhieb → höher, < 50 % → leichter). Sie können sie hier auch selbst festlegen.'));
    body.appendChild(
      el('details.p-card.p-details',
        el('summary', 'So passt sich die Lernwelt an Ihr Kind an'),
        el('ul',
          el('li', el('b', 'Innerhalb der Runde: '), 'Nach drei Aufgaben in Folge auf Anhieb kommt eine Knobel-Aufgabe der nächsten Stufe; nach Fehlern wird die nächste Aufgabe etwas leichter.'),
          el('li', el('b', 'Hilfe-Leiter: '), 'Nach einem Fehler erklärt Flo kurz, warum es nicht passt. Danach gibt es einen Denkanstoß, dann macht Flo es vor. Später in der Runde kommt eine ähnliche Aufgabe noch einmal.'),
          el('li', el('b', 'Verteiltes Wiederholen: '), 'Jeder Lerninhalt (z. B. ein Buchstabe oder eine Zahl) wandert nach dem Leitner-Prinzip durch Kästchen: Richtig gelöste Inhalte kommen nach 1, 2, 4, 8 und 16 Tagen wieder, bei einem Fehler geht es von vorn los. Fällige Inhalte werden in die Runden eingestreut.')
        )
      )
    );
    // Heute fällige Wiederholungen
    const dueGames = LT.gameOrder.map((id) => LT.games[id])
      .filter((g) => g && P.profile.games[g.id] && P.profile.games[g.id].rounds)
      .map((g) => ({ g, info: itemInfo(g.id) }))
      .filter((x) => x.info && x.info.due.length)
      .sort((a, b) => b.info.due.length - a.info.due.length);
    const dueCard = el('div.p-card', el('h3', '🔁 Heute zum Wiederholen fällig'));
    if (dueGames.length) {
      dueCard.appendChild(el('ul.p-due-list', dueGames.slice(0, 8).map(({ g, info }) => el('li', el('b', `${g.icon} ${g.title}`), ` (${info.due.length}): ${info.list(info.due, 6)}`))));
      if (dueGames.length > 8) dueCard.appendChild(el('p.p-muted', `… und ${dueGames.length - 8} weitere Spiele.`));
      dueCard.appendChild(el('p.p-muted', 'Fällige Inhalte kommen beim nächsten Spielen automatisch dran; Flos Reise schlägt außerdem das Spiel mit den meisten fälligen Inhalten als Tipp vor.'));
    } else dueCard.appendChild(el('p', 'Heute ist nichts fällig.'));
    body.appendChild(dueCard);
    areaGroups().forEach((grp) => {
    if (grp.title) {
      body.appendChild(el('h2.p-group-head', grp.title));
      body.appendChild(el('p.p-muted', 'Schulstoff der ersten Klasse (Brücke von der Vorschule bis zum Ende von Klasse 1): Rechenschule, Leseschule, Sachkunde-Schule und Flos Kino mit Erklärfilmen.'));
    }
    grp.areas.forEach((a) => {
      const gs = LT.gamesOfArea(a.id);
      if (!gs.length) return;
      const table = el('table.p-table.p-progress', el('tr', el('th', 'Spiel'), el('th', 'Stufe'), el('th', 'Runden'), el('th', 'Auf Anhieb'), el('th', 'Verlauf'), el('th', 'Status')));
      gs.forEach((g) => {
        const rec = P.profile.games[g.id];
        const acc = P.accuracy(g.id);
        const st = STATUS[P.status(g.id)];
        const sel = el('select', { 'aria-label': 'Stufe für ' + g.title, on: { change: (e) => { P.setLevel(g.id, Number(e.target.value)); LT.ui.toast('Stufe gespeichert'); } } });
        for (let i = 1; i <= g.levels; i++) sel.appendChild(el('option', { value: String(i), selected: (rec ? rec.level : 1) === i }, `${i} / ${g.levels}`));
        if (g.type === 'free') sel.disabled = true;
        const hist = rec ? rec.history.slice(-8) : [];
        const spark = el('div', { style: { display: 'flex', gap: '2px', alignItems: 'flex-end', height: '24px' } },
          hist.map((h) => el('i', { title: h.score == null ? 'frei' : Math.round(h.score * 100) + ' % (Stufe ' + h.level + ')', style: { width: '7px', height: Math.max(3, Math.round((h.score == null ? 0.5 : h.score) * 24)) + 'px', background: h.score == null ? '#c7cbe0' : h.score >= 0.8 ? '#22b26b' : h.score >= 0.5 ? '#ffc533' : '#ff8a80', borderRadius: '2px', display: 'block' } }))
        );
        table.appendChild(
          el('tr',
            el('td', `${g.icon} ${g.title}`),
            el('td', sel),
            el('td', String(rec ? rec.rounds : 0)),
            el('td', acc == null ? '–' : Math.round(acc * 100) + ' %'),
            el('td', spark),
            el('td', el('span.p-badge.' + st[0], st[1]))
          )
        );
        const info = rec && rec.rounds ? itemInfo(g.id) : null;
        if (info) {
          table.appendChild(
            el('tr.p-items-row',
              el('td', { colSpan: 6 },
                el('div.p-items',
                  el('span', el('b', '✅ sicher: '), info.learned.length ? `${info.learned.length} (${info.list(info.learned)})` : '–'),
                  el('span', el('b', '🔁 fällig: '), info.due.length ? `${info.due.length} (${info.list(info.due)})` : '–'),
                  info.sum.tricky.length ? el('span', el('b', '🎯 übt gerade: '), info.sum.tricky.join(', ')) : null
                )
              )
            )
          );
        }
      });
      body.appendChild(el('div.p-card', el('h3', `${a.icon} ${a.title}`), el('div.p-table-wrap', table)));
    });
    });
  }

  function renderSettings(body) {
    const s = P.settings();
    const card = el('div.p-card', el('h3', 'Kind'));
    const nameInput = el('input', { type: 'text', value: P.profile.name || '', placeholder: 'z. B. Max', maxLength: 20 });
    nameInput.addEventListener('change', () => { P.profile.name = nameInput.value.trim(); P.save(true); LT.ui.toast('Name gespeichert'); });
    card.appendChild(row('Name (wird vorgelesen)', nameInput));
    card.appendChild(row('Name beim Loben verwenden', toggle(s.praiseName, (v) => P.setSetting('praiseName', v))));
    card.appendChild(row('Erste Aufgabe vormachen', toggle(s.demoFirst !== false, (v) => P.setSetting('demoFirst', v))));
    card.appendChild(el('p.p-muted', 'Spielt Ihr Kind ein Spiel zum allerersten Mal, zeigt Flo die erste Aufgabe einmal vor („Schau, ich zeige es dir einmal.“) und tippt die richtige Antwort selbst an. Diese Aufgabe zählt nicht; danach spielt Ihr Kind die ganze Runde.'));
    body.appendChild(card);

    const stage = el('div.p-card', el('h3', '🎒 Lernstufe'));
    const stageSel = el('select', { 'aria-label': 'Lernstufe' });
    [['vorschule', 'Vorschule (Kita)'], ['klasse1', 'Klasse 1 (Schulkind)']].forEach(([v, l]) => stageSel.appendChild(el('option', { value: v, selected: (s.stage || 'vorschule') === v }, l)));
    stageSel.addEventListener('change', () => { P.setSetting('stage', stageSel.value); P.save(true); LT.ui.toast('Lernstufe gespeichert'); A.showParents('settings'); });
    stage.appendChild(row('Lernstufe', stageSel));
    const p1 = LT.reise && LT.reise.part1Done ? LT.reise.part1Done() : false;
    stage.appendChild(el('p', el('b', 'Schul-Bereich: '), schoolUnlocked()
      ? (s.stage === 'klasse1' ? 'freigeschaltet (Lernstufe „Klasse 1“).' : 'freigeschaltet, weil Ihr Kind Flos Reise Teil 1 geschafft hat.')
      : 'noch nicht freigeschaltet.'));
    stage.appendChild(el('p.p-muted', '„Vorschule“ (Standard): Die Weltkarte zeigt die Kita-Inseln; die Reihe „Schule – für Schulkinder“ (Rechenschule, Leseschule, Sachkunde-Schule, Flos Kino) ist sichtbar, trägt aber den Hinweis „ab Schulkind-Stufe“ – Ihr Kind darf trotzdem hineinschauen und ausprobieren, und Flos Reise startet mit Teil 1. „Klasse 1“: Der Schul-Bereich und Flos Reise Teil 2 „Schulabenteuer“ sind voll freigeschaltet, der Reise-Knopf öffnet direkt Teil 2.' + (p1 ? '' : ' Sobald Ihr Kind Flos Reise Teil 1 geschafft hat, wird beides auch ohne diese Einstellung automatisch freigeschaltet.')));
    body.appendChild(stage);

    const voice = el('div.p-card', el('h3', 'Stimme & Ton'));
    const sel = el('select');
    const voices = LT.speech.voices;
    const V = LT.voice;
    const natural = !!(V && V.map);
    if (natural) sel.appendChild(el('option', { value: '__flo', selected: V.enabled }, 'Flo – natürliche Stimme (empfohlen)'));
    if (!LT.speech.supported && !natural) sel.appendChild(el('option', 'Sprachausgabe wird von diesem Browser nicht unterstützt'));
    else if (!voices.length && !natural) sel.appendChild(el('option', 'Keine deutsche Stimme gefunden'));
    voices.forEach((v) => sel.appendChild(el('option', { value: v.name, selected: !(natural && V.enabled) && LT.speech.voice && LT.speech.voice.name === v.name }, `Gerätestimme: ${v.name} (${v.lang})`)));
    sel.addEventListener('change', () => {
      if (sel.value === '__flo') { V.setEnabled(true); return; }
      if (V) V.setEnabled(false);
      LT.speech.setVoiceByName(sel.value);
    });
    voice.appendChild(row('Vorlesestimme', sel, el('button.p-btn.light', { on: { click: () => LT.speech.say('Hallo! Ich bin Flo, der Fuchs. So klinge ich.').then(showStatus) } }, '▶ Testen')));
    // Diagnose: hilft herauszufinden, warum ggf. die Gerätestimme spricht
    const statusLine = el('p.p-muted', { style: 'font-size:13px;margin:4px 0 8px' }, '');
    const showStatus = () => { if (natural) statusLine.textContent = 'Stimmen-Check: ' + V.status(); };
    showStatus();
    if (natural) voice.appendChild(statusLine);
    const rate = el('input', { type: 'range', min: '0.6', max: '1.2', step: '0.05', value: String(s.speechRate) });
    const rateLabel = el('span.p-muted', Math.round(s.speechRate * 100) + ' %');
    rate.addEventListener('input', () => { rateLabel.textContent = Math.round(rate.value * 100) + ' %'; });
    rate.addEventListener('change', () => { P.setSetting('speechRate', Number(rate.value)); LT.speech.say('So schnell spreche ich jetzt.'); });
    voice.appendChild(row('Sprechtempo', rate, rateLabel));
    voice.appendChild(row('Vorlesen', toggle(s.speech, (v) => P.setSetting('speech', v))));
    voice.appendChild(row('Geräusche', toggle(s.sound, (v) => P.setSetting('sound', v))));
    voice.appendChild(row('Text in Sprechblase zeigen', toggle(s.showText, (v) => P.setSetting('showText', v))));
    if (natural) voice.appendChild(el('p.p-muted', `Flos Stimme wurde vorab mit dem neuronalen Sprachmodell ${(V.info && V.info.model) || 'Pocket TTS'} aufgenommen (${(V.info && V.info.count) || 'tausende'} Sätze) und funktioniert auch ohne Internet. Das Sprechtempo gilt nur für Gerätestimmen. Sätze ohne Aufnahme liest die Gerätestimme vor.`));
    voice.appendChild(el('p.p-muted', 'Tipp für Gerätestimmen: Die natürlichsten bieten meist Microsoft Edge („Katja Online“, „Seraphina“) und Google Chrome („Google Deutsch“). Auf iPad/iPhone: Einstellungen → Bedienungshilfen → Gesprochene Inhalte → Stimmen → Deutsch → „Anna (Erweitert)“ laden.'));
    body.appendChild(voice);

    const time = el('div.p-card', el('h3', 'Bildschirmzeit'));
    time.appendChild(row('Bewegungspause nach', select([[0, 'aus'], [10, '10 Minuten'], [15, '15 Minuten'], [20, '20 Minuten'], [30, '30 Minuten']], s.breakMinutes, (v) => P.setSetting('breakMinutes', v))));
    time.appendChild(row('Tageslimit', select([[0, 'kein Limit'], [15, '15 Minuten'], [20, '20 Minuten'], [30, '30 Minuten'], [45, '45 Minuten'], [60, '60 Minuten']], s.dailyLimit, (v) => P.setSetting('dailyLimit', v))));
    time.appendChild(el('p.p-muted', 'Empfehlung für 5–6-Jährige: kurze Einheiten von 10–20 Minuten, am besten gemeinsam mit einem Erwachsenen, und insgesamt höchstens 30–60 Minuten Bildschirmzeit pro Tag.'));
    body.appendChild(time);

    body.appendChild(renderGraphicsCard(s));

    const data = el('div.p-card', el('h3', 'Daten'));
    data.appendChild(el('p.p-muted', LT.store.persistent ? 'Alle Daten (Sterne, Sticker, Stufen, Reise, Forscherbuch, Einstellungen) bleiben ausschließlich auf diesem Gerät: im Browser gespeichert und zusätzlich doppelt gesichert. Es wird nichts ins Internet übertragen. Tipp: Ab und zu „Fortschritt sichern“ tippen – dann lässt sich alles jederzeit wiederherstellen.' : 'Achtung: Dieser Browser erlaubt keine dauerhafte Speicherung – der Fortschritt geht beim Schließen verloren.'));
    // Sterne nachtragen (z. B. wenn der Browser den Speicher geleert hat)
    const starsIn = el('input', { type: 'number', min: '0', max: '99999', step: '1', value: String(P.profile.stars || 0), style: { width: '110px' }, 'aria-label': 'Anzahl Sterne' });
    data.appendChild(row('⭐ Sterne', starsIn, el('button.p-btn.light', { on: { click: () => {
      const n = Math.max(0, Math.round(Number(starsIn.value) || 0));
      if (n === P.profile.stars) return LT.ui.toast('Sterne sind schon ' + n);
      LT.ui.ask('Sterne auf ' + n + ' setzen?', { yes: 'Eintragen' }).then((ok) => {
        if (!ok) return;
        P.setStars(n);
        LT.ui.toast('⭐ ' + n + ' Sterne eingetragen');
        A.showParents('settings');
      });
    } } }, 'Eintragen')));
    data.appendChild(el('p.p-muted', 'Falls Sterne verloren gegangen sind, hier einfach die richtige Zahl eintragen. Passende Sticker werden automatisch wieder freigeschaltet.'));
    const fileIn = el('input', { type: 'file', accept: 'application/json', style: { display: 'none' } });
    fileIn.addEventListener('change', async () => {
      const f = fileIn.files[0];
      if (!f) return;
      try {
        P.importJSON(await f.text());
        LT.ui.toast('Fortschritt geladen');
        A.showParents('settings');
      } catch (e) {
        LT.ui.ask('Die Datei konnte nicht gelesen werden.', { yes: 'OK', no: null });
      }
    });
    data.appendChild(
      el('div.p-row',
        el('button.p-btn', { on: { click: exportData } }, '⬇ Fortschritt sichern'),
        el('button.p-btn.light', { on: { click: () => fileIn.click() } }, '⬆ Sicherung laden'),
        fileIn,
        el('button.p-btn.danger', { on: { click: () => {
          LT.ui.ask('Wirklich den gesamten Fortschritt (Sterne, Sticker, Stufen) löschen?', { yes: 'Alles löschen', danger: true }).then((ok) => { if (ok) {
            P.reset();
            if (LT.reise) LT.reise.reset();
            LT.ui.toast('Alles zurückgesetzt');
            A.showParents('settings');
          } });
        } } }, '🗑 Alles zurücksetzen')
      )
    );
    body.appendChild(data);
  }
  /** Einstellung „Grafik“: 3D-Welt Automatisch / An / Aus (wirkt nach dem Neuladen) */
  function renderGraphicsCard(s) {
    const card = el('div.p-card.p-graphics', el('h3', '✨ Grafik'));
    const sel = el('select', { 'aria-label': '3D-Welt' });
    [['auto', 'Automatisch (empfohlen)'], ['on', 'An'], ['off', 'Aus']].forEach(([v, l]) => sel.appendChild(el('option', { value: v, selected: (s.graphics || 'auto') === v }, l)));
    const note = el('p.p-graphics-note', { role: 'status' });
    sel.addEventListener('change', () => {
      P.setSetting('graphics', sel.value);
      P.save(true);
      if (LT.store.flush) LT.store.flush();
      sel.disabled = true;
      note.textContent = 'Gespeichert. Die Lernwelt startet gleich neu – der Fortschritt bleibt erhalten.';
      setTimeout(() => location.reload(), LT.config.test ? 250 : 1400);
    });
    card.appendChild(row('3D-Welt', sel));
    card.appendChild(note);
    card.appendChild(el('p.p-muted.p-graphics-diag', graphicsStatus()));
    card.appendChild(el('p.p-muted', '„Automatisch“ zeigt die Inselwelt in 3D, wenn das Gerät eine Grafikbeschleunigung hat – sonst die flache Ansicht. „Aus“ hilft auf älteren Tablets, wenn es ruckelt oder der Akku schnell leer ist. Die Bildqualität passt sich außerdem selbst an die Bildrate an. Nach dem Ändern startet die Lernwelt kurz neu.'));
    return card;
  }
  /** Kurzer Diagnose-Text zur 3D-Welt */
  function graphicsStatus() {
    const W = LT.w3d;
    if (!W) return '3D-Welt: nicht eingebaut.';
    if (W.enabled && W.started) {
      const q = { high: 'hoch', medium: 'mittel', low: 'niedrig' }[W.quality] || W.quality;
      const fps = W.stats.fps ? `${W.stats.fps} Bilder/s` : 'Bildrate wird noch gemessen';
      return `Diagnose: 3D-Welt läuft · Qualität ${q} · Auflösung ${String(W.stats.dpr).replace('.', ',')}× · ${fps}.`;
    }
    if (W.enabled) return 'Diagnose: 3D-Welt wird geladen …';
    const why = {
      test: 'Testmodus',
      setting: 'hier ausgeschaltet',
      webgl: 'dieser Browser kann kein WebGL',
      slow: 'keine Grafikbeschleunigung gefunden – mit „An“ trotzdem einschalten',
      param: 'über die Adresse ausgeschaltet',
      error: 'konnte nicht gestartet werden',
    }[W.reason];
    return 'Diagnose: 3D-Welt ist aus' + (why ? ` (${why})` : '') + '.';
  }

  function exportData() {
    const blob = new Blob([P.exportJSON()], { type: 'application/json' });
    const a = el('a', { href: URL.createObjectURL(blob), download: `lernwelt-fortschritt-${U.today()}.json` });
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }
  /** Zeile im Elternbereich: Beschriftung mit dem ersten Eingabefeld verknüpft (label for) */
  let rowSeq = 0;
  function row(label, ...controls) {
    const lab = el('label', label);
    const field = controls.find((c) => c && c.matches && c.matches('input, select, textarea'));
    if (field) {
      if (!field.id) field.id = 'p-field-' + ++rowSeq;
      lab.htmlFor = field.id;
    }
    return el('div.p-row', lab, ...controls);
  }
  /** Schalter (Kontrollkästchen; Größe und Aussehen: theme.css .parents input[type=checkbox]) */
  function toggle(value, onChange) {
    const cb = el('input', { type: 'checkbox', checked: !!value });
    cb.addEventListener('change', () => onChange(cb.checked));
    return cb;
  }
  function select(options, value, onChange) {
    const s = el('select');
    options.forEach(([v, l]) => s.appendChild(el('option', { value: String(v), selected: v === value }, l)));
    s.addEventListener('change', () => onChange(Number(s.value)));
    return s;
  }

  function renderDidactics(body) {
    body.appendChild(
      el('div.p-card',
        el('h3', 'Das pädagogische Konzept'),
        el('p', 'Die Lernwelt fördert die Basiskompetenzen, die für einen guten Schulstart besonders wichtig sind (orientiert an den Bildungsplänen der Länder für den Elementarbereich). Jedes Spiel folgt denselben Prinzipien:'),
        el('ul',
          el('li', el('b', 'Alles wird vorgelesen. '), 'Ihr Kind braucht keine Lesefähigkeit. Mit 🔊 oder einem Tipp auf Flo wird die Aufgabe wiederholt.'),
          el('li', el('b', 'Passende Schwierigkeit. '), 'Jedes Spiel hat mehrere Stufen. Die App passt sie nach jeder Runde automatisch an (Zone der nächsten Entwicklung): nicht zu leicht, nicht zu schwer.'),
          el('li', el('b', 'Fehler sind erlaubt. '), 'Falsche Antworten werden sanft kommentiert, nie bestraft. Flo hilft in Stufen (Hilfe-Leiter): erst eine kurze Erklärung, warum die Antwort nicht passt, dann ein Denkanstoß, dann macht Flo es vor – und später in der Runde kommt eine ähnliche Aufgabe. So endet jede Aufgabe mit einem Erfolgserlebnis.'),
          el('li', el('b', 'Anpassung in der Runde. '), 'Klappt es gut, kommt zwischendurch eine Knobel-Aufgabe der nächsten Stufe; nach Fehlern wird die nächste Aufgabe etwas leichter.'),
          el('li', el('b', 'Verteiltes Wiederholen. '), 'Die App merkt sich einzelne Lerninhalte (z. B. Buchstaben, Zahlen, Reimpaare) und holt sie nach dem Leitner-Prinzip nach 1, 2, 4, 8 und 16 Tagen wieder hervor. Die erste Aufgabe einer Runde ist ein Aufwärmen mit Bekanntem. Was gerade fällig ist, sehen Sie im Tab „Lernstand“.'),
          el('li', el('b', 'Lob für Anstrengung. '), 'Gelobt wird das Dranbleiben und genaue Hinschauen (wachstumsorientierte Haltung), nicht „Du bist schlau“.'),
          el('li', el('b', 'Kurze Einheiten. '), 'Eine Runde dauert 2–4 Minuten. Bewegungspausen und ein optionales Tageslimit helfen bei einem gesunden Umgang mit Bildschirmzeit.'),
          el('li', el('b', 'Konkret – bildlich – symbolisch. '), 'Zahlen und Buchstaben werden immer mit Bildern, Mengen und Lauten verknüpft (EIS-Prinzip nach Bruner).'),
          el('li', el('b', 'Ausgewogen üben. '), 'Das Tagesabenteuer schlägt jeden Tag drei Spiele aus verschiedenen Bereichen vor und bevorzugt Neues sowie Spiele mit Übungsbedarf.'),
          el('li', el('b', 'Schritt für Schritt: Flos Reise. '), 'Teil 1, ein Lernpfad mit acht Kapitel-Orten, führt durch ein aufeinander aufbauendes Curriculum (Spiralcurriculum nach Bruner): Jede Fähigkeit wird zuerst auf der leichtesten Stufe eingeführt und kommt später auf höherer Stufe wieder. Jedes Kapitel mischt Zahlen, Sprache, Formen, Denken, Sachwissen und Malen (verschachteltes Üben). Eine kleine Geschichte je Ort gibt dem Lernen einen roten Faden. Dazu bietet Flo bis zu drei freiwillige, persönliche Tipps an (Wiederholen, Üben, Stärke). Teil 2 „Flos Schulabenteuer“ führt in sieben Kapiteln durch den Stoff der ersten Klasse.'),
          el('li', el('b', 'Brücke in die Schule. '), 'Die Reihe „Schule“ (Rechenschule, Leseschule, Sachkunde-Schule) orientiert sich an den Bildungsstandards für Klasse 1: Zahlenraum bis 20 mit Zehnerübergang, Silbenlesen und lautgetreues Schreiben, Sachunterricht. In Flos Kino erklären kurze Filme ein Thema, danach folgen Fragen und das passende Übungsspiel (erst verstehen, dann üben).'),
          el('li', el('b', 'Sachwissen mit Geschichten. '), 'In der Forscherwelt folgt jede Wissensreise dem Ablauf Entdecken (Bildergeschichte zum Mitmachen) – Verstehen (Fragen mit kurzer Begründung) – Anwenden (Mitmachspiel) – Sichern (Wissenskarte fürs Forscherbuch). Das Forscherbuch lädt zum Wiederholen und Erzählen ein.'),
          el('li', el('b', 'Motivation. '), 'Sterne und ein Sticker-Album belohnen das Dranbleiben – ohne Zeitdruck, Werbung oder In-App-Käufe.')
        ),
        el('p', el('b', 'Ihre Rolle: '), 'Kinder lernen am besten im Gespräch. Setzen Sie sich ab und zu dazu, fragen Sie „Wie hast du das herausgefunden?“ und greifen Sie Themen im Alltag auf. Die Tipps zu jedem Spiel finden Sie unten.')
      )
    );
    areaGroups().forEach((grp) => {
    if (grp.title) body.appendChild(el('h2.p-group-head', grp.title));
    grp.areas.forEach((a) => {
      const gs = LT.gamesOfArea(a.id);
      if (!gs.length) return;
      const card = el('div.p-card', el('h3', `${a.icon} ${a.title}`), el('p', a.parent));
      gs.forEach((g) => {
        const p = g.parent || {};
        card.appendChild(
          el('details.p-details',
            el('summary', `${g.icon} ${g.title}${p.skill ? ' – ' + p.skill : ''}`),
            p.goal ? el('p', el('b', 'Lernziel: '), p.goal) : null,
            p.levels && p.levels.length ? el('ul', p.levels.map((l, i) => el('li', `Stufe ${i + 1}: ${l.replace(/^Stufe \d+:\s*/, '')}`))) : null,
            p.tip ? el('p', el('b', 'Idee für den Alltag: '), p.tip) : null
          )
        );
      });
      body.appendChild(card);
    });
    });
  }

  function renderHelp(body) {
    body.appendChild(
      el('div.p-card',
        el('h3', 'So funktioniert die Lernwelt'),
        el('ul',
          el('li', 'Auf der Weltkarte wählt Ihr Kind eine Insel und dann ein Spiel. Eine Runde hat meist 5 Aufgaben.'),
          el('li', 'Der große Knopf „Flos Reise“ führt Schritt für Schritt über einen Pfad: Die leuchtende Station ist die nächste, verschlossene Stationen öffnen sich nacheinander. Am Ende jedes Kapitels wartet eine Schatzkiste mit Bonus-Sticker. Oben bei der 💡 stehen bis zu drei freiwillige Extra-Stationen „Flos Tipp“: 🔁 Wiederholen, 💪 Üben, ⭐ Stärke. Oben auf dem Reise-Bildschirm wechseln Sie zwischen Teil 1 und Teil 2 („Schulabenteuer“, Klasse 1).'),
          el('li', 'Unter den Kita-Inseln steht die Reihe „🎒 Schule – für Schulkinder“ mit Flos Kino (🎬 Erklärfilme). Ob sie schon freigeschaltet ist, stellen Sie unter Einstellungen → Lernstufe ein.'),
          el('li', 'So hilft die App: Innerhalb einer Runde wird es nach Fehlern leichter, bei vielen Treffern gibt es eine Knobel-Aufgabe. Nach Fehlern hilft Flo in Stufen (erklären → Denkanstoß → vormachen → ähnliche Aufgabe). Gelernte Inhalte kommen nach 1, 2, 4, 8 und 16 Tagen zur Wiederholung (Leitner-Prinzip).'),
          el('li', 'Im Forscherbuch sammelt Ihr Kind die Wissenskarten aus der Forscherwelt.'),
          el('li', 'Die Punkte oben zeigen den Fortschritt der Runde. Gelbe Punkte = auf Anhieb richtig.'),
          el('li', 'Für jede Runde gibt es 1–3 Sterne, für je 4 Sterne einen neuen Sticker im Album.'),
          el('li', '🔊 bzw. ein Tipp auf Flo wiederholt die Aufgabe. ⬅️ führt zurück.'),
          el('li', 'Der Elternbereich ist durch eine Rechenaufgabe geschützt.')
        ),
        el('h3', 'Als App installieren (offline nutzbar)'),
        el('ul',
          el('li', el('b', 'iPad/iPhone (Safari): '), 'Teilen-Symbol → „Zum Home-Bildschirm“.'),
          el('li', el('b', 'Android (Chrome): '), 'Menü ⋮ → „App installieren“ bzw. „Zum Startbildschirm hinzufügen“.'),
          el('li', el('b', 'Computer: '), 'Einfach die Datei index.html im Browser öffnen – es ist keine Installation nötig.')
        ),
        el('p.p-muted', 'Für ein gutes Spielerlebnis: Tablet im Querformat, Lautstärke an, ruhige Umgebung. Bei sehr leisem oder fehlendem Vorlesen bitte die Einstellungen der Sprachausgabe des Geräts prüfen.'),
        el('h3', 'Datenschutz'),
        el('p', 'Die Lernwelt sammelt keine Daten, enthält keine Werbung, keine Tracker und keine Käufe. Fortschritt und Einstellungen werden nur lokal im Browser dieses Geräts gespeichert.')
      )
    );
  }

  /* ------------------------------------------------------------------
     Start
     ------------------------------------------------------------------ */
  function boot() {
    P.load();
    if (LT.store.restored && LT.voice) LT.voice.enabled = LT.store.get('naturalVoiceOn', true) !== false;
    P.applySettings();
    P.syncStickers();
    LT.ui.initMascot();
    document.addEventListener('pointerdown', () => { LT.sfx.unlock(); LT.speech.unlock(); }, { once: true });
    // 3D-Welt im Hintergrund aufbauen (nicht blockierend: die App ist sofort bedienbar)
    if (LT.w3d) {
      LT.w3d.start();
      whenWorld((ok) => { if (ok) document.body.classList.toggle('w3d-flo', !!LT.w3d.flo); });
    }
    if (LT.config.test) {
      A.showHome();
      return;
    }
    A.showSplash();
    if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
      navigator.serviceWorker.register('sw.js').catch(() => {});
    }
  }
  // Erst starten, wenn eine evtl. neuere Sicherung (IndexedDB) übernommen wurde.
  const bootWhenReady = () => Promise.resolve(LT.store.ready).then(boot, boot);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bootWhenReady);
  else bootWhenReady();
})();
