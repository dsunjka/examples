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
     Bedienung ohne Lesen (Konzept „Nichtleser“): feste Sätze, die Flo sagt.
     Alle ganz aufgenommen (js/voice); A.speechTexts() sammelt sie für die Stimme.
     ------------------------------------------------------------------ */
  const SAY = {
    W1: 'Hallo, ich bin Flo! Komm mit auf meine Reise. Tipp auf mich, dann geht es los!',
    W2: 'Komm, wir reisen weiter! Tipp auf mich.',
    W2b: 'Wohin fliegen wir heute? Tipp auf eine Insel.',
    W5: 'Tipp nochmal, dann fliegen wir hin!',
    W6: 'Diese Insel ist noch im Nebel. Reise weiter mit mir, dann taucht sie auf!',
    T1: 'Das sind deine drei Spiele für heute.',
    T2: 'Tipp nochmal, dann spielen wir!',
    I1: 'Tipp auf ein Bild. Dann sage ich dir, was es ist.',
    I2: 'Tipp nochmal, dann geht es los!',
    K1: 'Tipp nochmal, dann geht der Film los!',
    F1: 'Schau mal, eine neue Insel!',
    F2: 'Ein neues Spiel wartet auf dich!',
    F2b: 'Hier ist ein neues Spiel für dich!',
    F3: 'Schau mal, die Sonne! Hier gibt es jeden Tag drei Spiele für dich. Schaffst du alle drei, bekommst du eine Schatzkiste.',
    F4: 'Hurra, jetzt sind alle Inseln aus Teil eins offen!',
    F5: 'Teil zwei ist offen! Jetzt geht es in die Schule.',
    F6: 'Und noch mehr Neues! Schau dich ruhig um.',
    E1: 'Das ist nur für Mama oder Papa. Tipp auf das Kreuz, dann spielen wir weiter.',
    B1: 'Noch ein bisschen bewegen!',
    B2: 'Super! Jetzt geht es weiter.',
    HELLO: 'Hallo! Ich bin Flo, der Fuchs. Schön, dass du da bist!',
    WHO: 'Wer spielt heute?',
    CHEST: 'Du hast alle drei Stationen geschafft! Tippe auf die Schatzkiste!',
    CHEST2: 'Tippe auf die Schatzkiste!', // die längere Station blieb offen (sie ist freiwillig)
  };
  /** Sterne bis zum nächsten Sticker (1–4) */
  const SAY_STARS = ['Noch ein Stern bis zum nächsten Sticker.', 'Noch zwei Sterne bis zum nächsten Sticker.', 'Noch drei Sterne bis zum nächsten Sticker.', 'Noch vier Sterne bis zum nächsten Sticker.'];
  /** Insel vorstellen: S-W3 (was ist das?) + S-W4 (was machen wir dort?) */
  const ISLAND_SAY = {
    zahlen: ['Das ist das Zahlenland.', 'Hier zählen wir.'],
    sprache: ['Das ist das Buchstabenland.', 'Hier spielen wir mit Wörtern und Lauten.'],
    formen: ['Das ist die Insel der Formen und Farben.', 'Hier gibt es Formen, Farben und Muster.'],
    denken: ['Das ist die Denk-Insel.', 'Hier knobeln wir und merken uns Sachen.'],
    welt: ['Das ist die Entdecker-Welt.', 'Hier geht es um dich und deine Gefühle.'],
    werkstatt: ['Das ist die Malwerkstatt.', 'Hier malen wir und üben Schwünge.'],
    wissen: ['Das ist die Forscherwelt.', 'Hier entdecken wir Tiere, Pflanzen und die Welt.'],
    mathe1: ['Das ist die Rechenschule.', 'Hier rechnen wir wie in der Schule.'],
    deutsch1: ['Das ist die Leseschule.', 'Hier lesen wir wie in der Schule.'],
    sach1: ['Das ist die Sachkunde-Schule.', 'Hier forschen wir wie in der Schule.'],
    kino: ['Das ist Flos Kino.', 'Hier schauen wir kleine Filme.'],
  };
  /** Sticker-Themen als ganzer Satz (S-A4) */
  const THEME_SAY = {
    tiere: 'Das sind die Tierfreunde.', fahrzeuge: 'Das sind die Fahrzeuge.', dinos: 'Das sind die Dinos und Fabelwesen.',
    meer: 'Das ist die Unterwasserwelt.', weltall: 'Das ist das Weltall.', sport: 'Das ist Sport und Musik.', lecker: 'Das sind die Leckereien.',
  };
  A.SAY = SAY;
  /** Alle festen Sätze dieses Moduls (für das Einsammeln/Prüfen der Sprachaufnahmen) */
  A.speechTexts = () => [].concat(Object.values(SAY), SAY_STARS, ...Object.values(ISLAND_SAY), Object.values(THEME_SAY));
  const islandSay = (id) => {
    const a = LT.areaById(id);
    if (a && a.helloK4 && P.stageRank() >= 2) return [a.helloK4]; // eigener Text ab Klasse 4
    return ISLAND_SAY[id] ? ISLAND_SAY[id].slice() : a ? [a.hello] : [];
  };
  A.islandSay = islandSay;
  /** Spieltitel als ganzer Satz („Zahlen-Detektiv.“) plus Kurzbeschreibung (LT.teaser, Paket D) */
  function gameSay(id) {
    const g = LT.games[id];
    if (!g) return [];
    const t = String(g.title || '').trim();
    const out = [/[.!?]$/.test(t) ? t : t + '.'];
    const teaser = LT.teaser && LT.teaser[id];
    if (teaser) out.push(teaser);
    return out;
  }
  A.gameSay = gameSay;
  /* Freischaltung (js/core/unlock.js): ohne Modul bzw. bei „alles frei“ bleibt alles wie früher */
  const UL = () => (LT.unlock && typeof LT.unlock.all === 'function' ? LT.unlock : null);
  /** echtes Freischalt-Modell aktiv? (nicht unlockAll, nicht Testmodus-Standard) */
  const real = () => { const u = UL(); return !!u && !u.all(); };
  const gameOpen = (id) => { const u = UL(); return !u || u.isGameOpen(id); };
  const islandState = (id) => {
    if (id !== 'hub' && !LT.areaShown(id)) return 'hidden'; // Lernstufe blendet die Insel aus (Bereichsfilter stages), auch ohne Freischalt-Modell
    const u = UL();
    if (!u || id === 'hub') return 'open';
    try { return u.islandState(id) || 'open'; } catch (e) { return 'open'; }
  };
  const queued = (kind) => { const u = UL(); if (!u || !u.queue) return []; try { return u.queue().filter((q) => !kind || q.kind === kind); } catch (e) { return []; } };
  /** Teil „Hinweise“ (einmalige Erklärungen, z. B. „Tipp auf ein Bild …“) */
  function hint(key, set) {
    const h = LT.store.get('nlHints', {}) || {};
    if (!set) return !!h[key];
    h[key] = Date.now();
    LT.store.set('nlHints', h);
    return true;
  }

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
      if (celebrating) { skipCelebration(); return; }
      if (id === 'hub') {
        LT.sfx.play('pop');
        LT.ui.cheer();
        if (LT.ui.onMascotTap) LT.ui.onMascotTap();
      } else if (LT.areaById(id)) islandTap(id, null);
    } else if (A.screen === 'area' && id === A.lastArea) {
      LT.sfx.play('pop');
      LT.ui.sayAll(islandSay(id));
    }
  };
  /**
   * Insel gewählt (2D-Karte, 3D-Schild oder 3D-Insel). Offen: Vorschau (Flo stellt sie vor,
   * 3D-Kamera schwenkt kurz hin), zweites Tippen fliegt hin. Nebel: S-W6, öffnet nie.
   */
  function islandTap(id, card) {
    const st = islandState(id);
    const pending = queued('island').some((q) => q.id === id);
    if (st === 'hidden' && !pending) return;
    const sign = card || document.querySelector(`#app > .home .area-card[data-area="${id}"]`);
    if (st === 'fog' || pending) {
      LT.sfx.play('pop');
      LT.ui.disarm();
      if (sign && !sign.closest('.w3d-map')) LT.ui.animate(sign, 'shake'); // 3D-Schild: Lage setzt core.js
      if (world() && LT.w3d.peek) LT.w3d.peek(id, { hold: 1.6 });
      LT.speech.say(SAY.W6);
      return;
    }
    const r = LT.ui.armExternal('island:' + id, islandSay(id).concat(SAY.W5), () => { LT.sfx.play('click'); A.showArea(id); }, sign);
    if (r === 'armed' && world() && LT.w3d.peek) LT.w3d.peek(id);
  }
  /**
   * 👆 etwas nach der Ansage auf ein Ziel zeigen (verschwindet beim ersten Tippen oder nach ~8 s,
   * siehe LT.ui.pointAt; bei reduzierter Bewegung steht die Hand still). Im Testmodus nur mit Vorschau.
   * getTarget liefert das Ziel oder null (Bildschirm inzwischen gewechselt / Einleitung offen).
   */
  function pointLater(getTarget, delay = 1400) {
    if (LT.config.test && !LT.ui.previewOn()) return;
    setTimeout(() => {
      if (LT.ui.armedKey() || celebrating || document.querySelector('.overlay')) return;
      const t = getTarget();
      if (t && t.isConnected) LT.ui.pointAt(t, { ms: 8000 });
    }, delay);
  }
  /** Reise-Bildschirm: Finger auf die aktuelle Station (bzw. die bereite Kiste); Kapitelsymbol spricht wie der Name */
  function wrapReise() {
    const R = LT.reise;
    if (!R || !R.show || R.show._ui) return;
    const orig = R.show;
    R.show = function () {
      const out = orig.apply(this, arguments);
      pointLater(() => {
        const sc = document.querySelector('.reise-screen');
        return sc && (sc.querySelector('.reise-station.current') || sc.querySelector('.reise-chest.ready'));
      }, 1800);
      return out;
    };
    R.show._ui = true;
    // Symbol und Nummer des Kapitelkopfs antippen = Namen hören (wie der Text daneben)
    document.addEventListener('click', (e) => {
      const t = e.target && e.target.closest ? e.target.closest('.reise-ch-icon, .reise-ch-num') : null;
      const h2 = t && t.parentElement && t.parentElement.querySelector('h2');
      if (h2 && !t.closest('.is-veiled')) h2.click();
    });
  }

  /** Hauptziel der Weltkarte: Flos Reise (1× = los, keine Vorschau) */
  function goReise() {
    if (!LT.reise) return;
    LT.sfx.play('click');
    const jid = LT.reise.defaultJourney ? LT.reise.defaultJourney() : 'reise';
    LT.reise.show({ journey: jid });
  }

  /* ------------------------------------------------------------------
     Zeitmessung, Bewegungspause, Tageslimit
     ------------------------------------------------------------------ */
  let continuous = 0; // Sekunden seit der letzten Pause
  let pending = 0;
  let breakDue = false;

  function tick() {
    if (document.hidden) return;
    if (A.screen === 'splash' || A.screen === 'who' || A.screen === 'newkid' || A.screen === 'parents' || A.screen === 'pause' || A.screen === 'limit') return;
    continuous++;
    pending++;
    if (A.screen === 'game' && LT.k4s) LT.k4s.tick(); // Klasse 4: Zeit je Bereich und Art (Lernen / Spielen / Kreatives) für den Elternbereich
    if (pending >= 10) {
      P.addTime(pending);
      pending = 0;
    }
    const s = P.settings();
    if (s.breakMinutes > 0 && continuous >= s.breakMinutes * 60) breakDue = true;
    if (A.screen === 'game') enforceInGame();
    else { overGrace = 0; if (limitReached()) A.showLimit(); else remainingHint(); }
  }

  /* Zeitlimit und Pause gelten auch im Spiel: Aufgabenspiele (type 'tasks') laufen bis zum Rundenende, danach greift das Tor (Nochmal und
     Zur Insel gehen durch A.gate). Freie und einmalige Spiele (Malen, Memory, Filme) haben kein Rundenende: nach einer Gnadenfrist
     (A.graceSeconds, Standard 30 s, mit ruhigem Hinweis) werden sie sanft beendet – gemalte Flächen sind schon gespeichert. */
  A.graceSeconds = 30;
  /* Ruhige Übungen (def.ruhig) dürfen das Tageslimit höchstens 5 Minuten überziehen, egal welcher Art; dann ist Schluss, der Zwischenstand bleibt
     (def.weitermachen, morgen „Weitermachen?“). Hinweise auf die Zeit kommen dort erst am Rundenende, eine fällige Bewegungspause ebenso. */
  A.ruhigUeberzug = 300;
  /** Schreibt das Kind gerade mitten in einem Satz (def.mitten, Schreibheft)? Dann wartet das Ende, aber höchstens noch einmal so lange. */
  const mitten = (def) => { try { return typeof def.mitten === 'function' && !!def.mitten(); } catch (e) { return false; } };
  let overGrace = 0;
  function enforceInGame() {
    const cur = LT.engine && LT.engine.current;
    const open = cur && cur.def && (cur.def.type !== 'tasks' || cur.freePhase) && !cur.finished && !cur.aborted; // freePhase: Aufgabenspiel in einer freien Phase ohne Rundenende (Forscherwelt: Karten lesen und Versuche, siehe forscher4.js)
    const limit = limitReached();
    if (cur && cur.def && cur.def.ruhig && !cur.finished && !cur.aborted) {
      overGrace = limit ? overGrace + 1 : 0;
      const ende = Math.max(1, A.ruhigUeberzug);
      if (overGrace < ende || (overGrace < ende * 2 && mitten(cur.def))) return;
      overGrace = 0;
      LT.engine.zeitEnde();
      A.showLimit();
      return;
    }
    if (!open || !(limit || breakDue)) { overGrace = 0; if (!limit) remainingHint(); return; }
    overGrace++;
    if (overGrace === 1) LT.ui.toast(limit ? 'Gleich ist Schluss für heute. Mach in Ruhe fertig, dein Fortschritt bleibt gespeichert.' : 'Gleich kommt eine kleine Pause. Mach in Ruhe fertig.', 6000, { say: false });
    if (overGrace < Math.max(1, A.graceSeconds)) return;
    overGrace = 0;
    if (limit) A.showLimit();
    else A.showPause(A.showHome);
  }
  setInterval(tick, 1000);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      if (pending) P.addTime(pending);
      pending = 0;
      if (LT.k4s) LT.k4s.flushTime();
      LT.speech.stop();
      P.save(true);
    }
  });

  /* Tageslimit: settings.dailyLimit (Minuten) + heute freigeschaltete Zusatzzeit (profile.limitExtra[Datum], Minuten) oder
     „für heute unbegrenzt“ (profile.limitUnlimited = Datum). Freischalten nur mit dem Elternpasswort (A.showMoreTime). */
  const extraToday = () => Math.max(0, Number((P.profile.limitExtra && P.profile.limitExtra[U.today()]) || 0));
  const unlimitedToday = () => P.profile.limitUnlimited === U.today();
  /** Restzeit heute in Sekunden (Infinity: kein Limit bzw. für heute unbegrenzt). */
  A.remainingSeconds = function () {
    const s = P.settings();
    if (!s.dailyLimit || unlimitedToday()) return Infinity;
    return Math.max(0, (s.dailyLimit + extraToday()) * 60 - P.todaySeconds());
  };
  /**
   * Ruhige Übung vor dem Tageslimit: so viele Aufgaben, wie laut def.dauer(stufe) (Minuten für die ganze Runde) in die Restzeit passen – still, ohne
   * Hinweis oder Sperre. Passt nicht einmal eine, bleibt es bei einer: höchstens 5 Minuten Überzug, der Zwischenstand bleibt.
   */
  A.kurzeRunde = function (def, level, total) {
    const rest = A.remainingSeconds();
    if (!isFinite(rest) || typeof def.dauer !== 'function' || total < 2) return total;
    const braucht = Number(def.dauer(level)) * 60;
    return braucht > rest ? U.clamp(Math.floor((total * rest) / braucht), 1, total) : total;
  };
  function limitReached() { return A.remainingSeconds() <= 0; }
  /** Zeit freischalten (nur nach dem Elternpasswort aufrufen): minutes > 0 = zusätzliche Minuten heute, 'unlimited' = heute ohne Limit. */
  A.grantTime = function (minutes) {
    const d = U.today();
    if (minutes === 'unlimited') P.profile.limitUnlimited = d;
    else {
      P.profile.limitExtra = P.profile.limitExtra && typeof P.profile.limitExtra === 'object' ? P.profile.limitExtra : {};
      P.profile.limitExtra[d] = extraToday() + Math.max(0, Math.round(Number(minutes) || 0));
      Object.keys(P.profile.limitExtra).sort().slice(0, -7).forEach((k) => { delete P.profile.limitExtra[k]; }); // nur die letzten 7 Tage behalten
    }
    P.save(true);
    hinted.clear(); // der 5-Minuten-Hinweis darf mit der neuen Zeit wieder kommen
  };
  /** Freundlicher Hinweis, ruhig und ohne Timer-Druck: einmal bei 5 Minuten Rest, einmal bei 1 Minute (Toast, nie gesprochen, keine Zahl läuft mit). */
  const hinted = new Set();
  function remainingHint() {
    const rem = A.remainingSeconds();
    if (!isFinite(rem) || rem <= 0) return;
    const step = rem <= 60 ? 1 : rem <= 300 ? 5 : 0;
    if (!step) return;
    const key = U.today() + ':' + (P.settings().dailyLimit + extraToday()) + ':' + step;
    if (hinted.has(key)) return;
    hinted.add(key);
    if (A.screen === 'parents' || A.screen === 'splash') return;
    LT.ui.toast(step === 1 ? 'Gleich ist Schluss für heute. Mach in Ruhe fertig, was du gerade tust.' : 'Noch etwa 5 Minuten für heute. Ich sage rechtzeitig Bescheid.', 6000, { say: false });
  }
  A.remainingHint = remainingHint;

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

  /** Bewegungspause für Lesekinder (Klasse 4): ruhig, ohne Tier-Spiele. */
  const MOVES_K4 = [
    ['🙆', 'Roll die Schultern fünfmal nach vorn und fünfmal nach hinten.'],
    ['👀', 'Schau 20 Sekunden aus dem Fenster in die Ferne. Das tut den Augen gut.'],
    ['🚶', 'Steh auf und geh eine Runde durchs Zimmer.'],
    ['💧', 'Trink ein Glas Wasser und streck dich einmal ganz hoch.'],
    ['🤸', 'Mach zehn Kniebeugen. Langsam und gerade.'],
    ['🧘', 'Atme dreimal tief ein und aus. Schließ dabei kurz die Augen.'],
  ];
  A.showPause = function (next) {
    A.screen = 'pause';
    LT.engine.stop();
    const [icon, text] = U.pick(P.stageRank() >= 2 ? MOVES_K4 : MOVES);
    let ready = false;
    const btn = LT.ui.button('Fertig – weiter!', () => {
      // zu früh: nicht weiter, Flo ermuntert (Knopf bleibt antippbar – ein grauer Knopf sagt nichts)
      if (!ready) { LT.ui.animate(ring, 'shake'); LT.speech.say(SAY.B1); return; }
      clearInterval(iv);
      breakDue = false;
      continuous = 0;
      ov.remove();
      A.screen = null;
      (next || A.showHome)();
    }, { icon: '✅', cls: 'btn-green is-waiting', big: true });
    btn.setAttribute('aria-disabled', 'true');
    const total = LT.config.test ? 1 : 20;
    let left = total;
    // Countdown ohne Zahlen und Text: ein schrumpfender Ring mit ⏳ (für Vorleser: Sekunden im Label)
    const ring = el('div.break-ring', { role: 'timer', 'aria-label': `Noch ${left} Sekunden` }, U.emoji('⏳'));
    // Lesekinder (ab Klasse 4) sehen die Restzeit auch als Satz: So ist klar, warum der Knopf noch wartet
    const liest = P.stageRank() >= 2;
    const counter = el('p.p-muted' + (liest ? '.break-rest' : '.sr-only'), '');
    const ov = LT.ui.overlay([
      el('h2', 'Bewegungspause!'),
      el('span.break-emoji.emoji', icon),
      el('p', text),
      ring,
      counter,
      el('div.actions', btn),
    ]);
    if (LT.w3d) LT.w3d.go('sky');
    LT.speech.say('Zeit für eine kleine Bewegungspause! ' + text);
    const show = () => {
      ring.style.setProperty('--p', String(Math.max(0, left / total)));
      ring.setAttribute('aria-label', left > 0 ? `Noch ${left} Sekunden` : 'Fertig');
      counter.textContent = left > 0 ? `Noch ${left} ${left === 1 ? 'Sekunde' : 'Sekunden'} …` : liest ? 'Die Pause ist geschafft.' : 'Super gemacht!';
    };
    show();
    const iv = setInterval(() => {
      left--;
      show();
      if (left <= 0) {
        clearInterval(iv);
        ready = true;
        ring.classList.add('is-done');
        btn.classList.remove('is-waiting');
        btn.removeAttribute('aria-disabled');
        LT.sfx.play('star');
        LT.speech.say(SAY.B2);
      }
    }, 1000);
  };

  /**
   * „Heute mehr Zeit“ (Eltern, nach dem Passwort): +15 / +30 / +60 Minuten oder „für heute unbegrenzt“.
   * opts.onDone: danach (z. B. zur Weltkarte); ohne: Dialog schließt nur.
   */
  A.showMoreTime = function (opts = {}) {
    const s = P.settings();
    const used = Math.round(P.todaySeconds() / 60);
    const close = () => { ov.remove(); };
    const pick = (v, label) => el('button.p-btn.more-time-opt' + (v === 'unlimited' ? '.light' : ''), { type: 'button', on: { click: () => {
      A.grantTime(v);
      close();
      LT.ui.toast(v === 'unlimited' ? 'Heute ohne Zeitlimit.' : label + ' Spielzeit freigeschaltet.', 2600, { say: false });
      if (opts.onDone) opts.onDone(v);
    } } }, v === 'unlimited' ? 'Für heute unbegrenzt' : label);
    const ov = LT.ui.overlay([
      el('h2', 'Heute mehr Zeit'),
      el('p', s.dailyLimit ? `Tageslimit: ${s.dailyLimit} Minuten. Heute gespielt: ${used} Minuten${extraToday() ? ` (schon ${extraToday()} Minuten extra freigeschaltet)` : ''}.` : 'Es ist kein Tageslimit eingestellt.'),
      el('div.more-time-grid', pick(15, '+15 Minuten'), pick(30, '+30 Minuten'), pick(60, '+60 Minuten'), pick('unlimited')),
      el('div.actions', el('button.p-btn.light', { type: 'button', on: { click: close } }, 'Abbrechen')),
    ], { className: 'more-time', cancel: close });
  };

  A.showLimit = function () {
    if (A.screen === 'limit') return;
    A.screen = 'limit';
    LT.engine.stop();
    const { screen } = LT.ui.screen({ className: 'limit-screen', place: 'sky' });
    LT.ui.setMascot({ big: true });
    const liest = P.stageRank() >= 2;
    const satz = liest ? 'Die Spielzeit für heute ist um. Dein Fortschritt ist gespeichert, morgen geht es weiter.' : 'Flo ist müde und macht jetzt ein Nickerchen. 💤 Morgen spielen wir weiter!';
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
        el('p.limit-text', { style: { fontSize: 'clamp(18px,3vmin,26px)', maxWidth: '640px' } }, satz),
        el('button.p-btn.light.limit-more', { on: { click: () => parentGate(() => A.showMoreTime({ onDone: () => { A.screen = null; A.showHome(); } })) } }, '🔒 Eltern: Heute mehr Zeit')
      )
    );
    const gesagt = 'Für heute ist Schluss! ' + (liest ? satz : 'Flo ist müde und macht ein Nickerchen. Morgen spielen wir weiter!');
    LT.speech.say(gesagt);
    if (liest) LT.ui.onMascotTap = () => LT.speech.say(gesagt); // nicht den Hinweis der Weltkarte
  };

  /* ------------------------------------------------------------------
     Startbildschirm (wichtig: erste Berührung schaltet Ton & Stimme frei)
     ------------------------------------------------------------------ */
  /** Ton und Stimme freischalten (nur in einer echten Berührung: Titelbild oder erstes „Wer spielt?“). */
  A.tonAn = function () { LT.sfx.unlock(); LT.speech.unlock(); };
  A.showSplash = function () {
    A.screen = 'splash';
    // 3D: Flos Heimatinsel ist die Bühne zwischen Titel und Knopf (dort steht später der 3D-Flo)
    const { screen } = LT.ui.screen({ className: 'splash-screen', place: 'splash', frame: splashFrame });
    LT.schrift.geteilt(screen); // Titelbild sehen alle Kinder: groß, sobald eines noch klein ist
    LT.ui.setMascot({ hidden: true });
    const start = () => {
      A.tonAn();
      LT.sfx.play('pop');
      A.screen = null;
      // Bei jedem Start (auch mit einem Kind), Gerät nicht fest zugeordnet: erst „Wer spielt?“ bzw. beim Erststart das Anlage-Formular (LT.profilesUI)
      if (LT.profiles && LT.profiles.needPicker()) { LT.profilesUI.showWho(() => A.showHome(true)); return; }
      // Begrüßung und das eine Hauptziel sagt die Weltkarte selbst (homeAnnounce)
      A.showHome(true);
    };
    // Start-Knopf: großes ▶️ mit pulsierendem Ring, der Text tritt zurück (Kind kann nicht lesen)
    const go = LT.ui.button('Los geht’s!', start, { icon: '▶️', cls: 'btn-primary btn-start', big: true });
    go.setAttribute('aria-label', 'Los geht’s!');
    screen.appendChild(
      el('div.splash',
        el('h1', 'Lernwelt mit Flo'),
        el('div.flo-big', { html: LT.ui.floSVG(), on: { click: start }, role: 'button', 'aria-label': 'Los geht’s' }),
        go
      )
    );
    screen.style.setProperty('--area', '#ff8a3d');
  };

  /* ------------------------------------------------------------------
     Tagesabenteuer: 3 Stationen aus verschiedenen Bereichen
     (ausgewogenes, verteiltes Üben – bevorzugt Neues und Übungsbedarf)

     An 2 bis 4 Tagen je Woche ist die erste davon eine längere Sache (adv.lang, LT.fokus.vorschlag: „Suchen“, „Geschichten“, sonst Wissensreise,
     Punkte verbinden, Nachspuren). Sie ist freiwillig: Die Schatzkiste öffnet sich auch ohne sie, und weil sie kein Preis sein soll, ist die Kiste an
     solchen Tagen erst zu sehen, wenn sie offen ist. Klasse 4 hat ihren Platz in den Missionen (js/games/klasse4/_sammeln.js).
     adv.v: an welchen Tagen etwas Längeres dabei war ('JJJJ-MM-TT Spiel'); ab Klasse 4 die Auswahl der letzten 14 Tage ('JJJJ-MM-TT Spiel,Spiel,Spiel').
     ------------------------------------------------------------------ */
  /** Kiste bereit: alle Stationen geschafft; die längere darf offen bleiben (außer sie ist die einzige). */
  function chestReady(adv) {
    const rest = adv.done.filter((d, i) => adv.games[i] !== adv.lang);
    return rest.length ? rest.every(Boolean) : adv.done.every(Boolean);
  }
  /**
   * Ab Klasse 4 ist alles frei: Zuerst kommt, was am längsten nicht dran war (vorgeschlagen oder gespielt), so sind alle offenen Spiele in höchstens
   * zwei Wochen einmal dabei. Übungsbedarf und fällige Wiederholungen ziehen ein Spiel um drei Tage vor, nur nicht das von gestern. Jede Station aus einer anderen
   * Insel; ab Klasse 5 zuerst die des eigenen Jahrgangs (Mathe, Deutsch, Englisch). → Spiel-Ids
   */
  function abenteuerK4(today, adv, v) {
    const letzter = {}; // Spiel → Tag, an dem es zuletzt dran war
    const dran = (id, tag) => { if (tag <= today && !(letzter[id] > tag)) letzter[id] = tag; };
    v.forEach((x) => x.slice(11).split(',').forEach((id) => dran(id, x.slice(0, 10))));
    if (adv && Array.isArray(adv.games) && adv.date) adv.games.forEach((id) => dran(id, adv.date));
    const eigener = P.stageRank() >= 3 ? LT.stages.grade(LT.contentStage()) : 0;
    const ordered = LT.gameOrder.map((id) => LT.games[id])
      .filter((g) => g.type !== 'free' && g.area !== 'kino' && !g.ruhig && LT.gameShown(g) && gameOpen(g.id)) // ruhige Übungen kommen über die Missionen
      .map((g) => {
        const rec = P.profile.games[g.id];
        if (rec && rec.lastPlayed) dran(g.id, U.today(new Date(rec.lastPlayed)));
        const her = letzter[g.id] ? Math.min(20, Math.round((Date.parse(today) - Date.parse(letzter[g.id])) / 86400000)) : 20;
        const ueben = P.status(g.id) === 'practice' || !!(LT.k4 && LT.k4.dueKeys(g.skillKeys || []).length);
        const w = her + Math.random() + (ueben && her > 1 ? 3 : 0) + (eigener && (LT.areaById(g.area) || {}).grade === eigener ? 100 : 0);
        return { g, w };
      })
      .sort((a, b) => b.w - a.w);
    const chosen = [], usedAreas = new Set();
    ordered.forEach(({ g }) => { if (chosen.length < 3 && !usedAreas.has(g.area)) { chosen.push(g.id); usedAreas.add(g.area); } });
    ordered.forEach(({ g }) => { if (chosen.length < 3 && !chosen.includes(g.id)) chosen.push(g.id); }); // weniger als drei Inseln mit Lernspielen
    return chosen;
  }
  function adventure() {
    const today = U.today();
    let adv = P.profile.adventure;
    const all = !real();
    const valid = adv && adv.date === today && adv.games.every((id) => LT.games[id] && gameOpen(id));
    const vorher = (adv && Array.isArray(adv.v) ? adv.v.map(String) : []).filter((x) => x.slice(0, 10) !== today);
    if (!valid && P.stageRank() >= 2) {
      const games = abenteuerK4(today, adv, vorher);
      adv = { date: today, games, done: games.map(() => false), rewarded: false, v: vorher.concat(today + ' ' + games.join()).slice(-14) };
      P.profile.adventure = adv;
      P.save();
    } else if (!valid) {
      // Schulspiele (Klasse 1) nur, wenn die Schul-Reihe frei ist; Erklärfilme nie
      // (die stehen in Flos Kino und auf Flos Reise Teil 2).
      const school = schoolUnlocked();
      const k1 = P.stageRank() >= 1;
      const scored = LT.gameOrder
        .map((id) => LT.games[id])
        .filter((g) => g.type !== 'free' && g.area !== 'kino' && (school || !isSchool(LT.areaById(g.area))) && LT.gameShown(g) && gameOpen(g.id))
        .map((g) => {
          const rec = P.profile.games[g.id];
          const st = P.status(g.id);
          let w = Math.random() * 3;
          // Ungespieltes nur bevorzugen, wenn alles frei ist (sonst: Wiederholung des Gelernten)
          if (all && (!rec || !rec.rounds)) w += 6;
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
      const ready = (g) => !all || !LT.reise || !LT.reise.ready || LT.reise.ready(g.id);
      const ordered = scored.filter(({ g }) => ready(g)).concat(scored.filter(({ g }) => !ready(g)));
      // Längere Sache: nicht am Tag, an dem Flo das Tagesabenteuer samt Kiste erst vorstellt (S-F3)
      const F = LT.fokus;
      const art = (g) => (F ? F.art(g) : null);
      const v = vorher.filter((x) => !x.includes(',')); // ohne die Auswahl-Einträge aus Klasse 4 und höher (nach einem Zurückstellen)
      const flag = P.profile.unlocked && P.profile.unlocked.flags && P.profile.unlocked.flags.adventure;
      const neu = !all && (queued('adventure').length > 0 || (flag && U.today(new Date(flag)) === today));
      const plan = !F || neu ? { spiel: null, erlaubt: false }
        : F.vorschlag({ verlauf: v, offen: (g) => LT.gameShown(g) && gameOpen(g.id) && (school || !isSchool(LT.areaById(g.area))) && (!all || !LT.reise || !LT.reise.ready || LT.reise.ready(g.id)) });
      let lang = plan.spiel;
      const chosen = lang ? [lang] : [];
      const usedAreas = new Set(lang ? [LT.games[lang].area] : []);
      const spaeter = [];
      for (const { g } of ordered) {
        if (chosen.length === 3) break;
        if (g.ruhig || usedAreas.has(g.area)) continue; // ruhige Übungen kommen nur über den Plan
        if (art(g)) { // höchstens eine längere Sache am Tag, und nur, wenn die Woche noch Platz hat
          if (lang || !plan.erlaubt || (plan.eben || []).includes(art(g))) { spaeter.push(g); continue; }
          lang = g.id;
          chosen.unshift(g.id);
        } else chosen.push(g.id);
        usedAreas.add(g.area);
      }
      spaeter.forEach((g) => { if (chosen.length < 3 && !usedAreas.has(g.area)) { chosen.push(g.id); usedAreas.add(g.area); } }); // erst wenige Inseln offen
      adv = { date: today, games: chosen, done: chosen.map(() => false), rewarded: false };
      if (lang) { adv.lang = lang; v.push(today + ' ' + lang); }
      if (v.length) adv.v = v.slice(-14);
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
    let i = adv.games.indexOf(gameId);
    if (i < 0 && adv.lang && LT.fokus && LT.fokus.art(gameId)) i = adv.games.indexOf(adv.lang); // eine andere längere Sache zählt für die längere Station mit
    if (i >= 0 && !adv.done[i]) {
      adv.done[i] = true;
      P.save(true);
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
    if (after > played && typeof def.levelCap === 'function') after = Math.max(played, Math.min(after, Number(def.levelCap()) || max));
    const base = Math.max(forced.saved, played);
    const final = forced.saved > played || result.stufeBleibt ? forced.saved : after; // stufeBleibt: Vergleichsrunde oder kurze Restzeit (LT.engine)
    rec.level = final;
    rec.maxLevelReached = Math.max(forced.savedMax, final, played);
    rec.mastered = !!(forced.savedMastered || (score === 1 && played === max));
    const last = (rec.history || [])[(rec.history || []).length - 1];
    if (last) last.level = played;
    forced.saved = final; // für „Nochmal“
    forced.savedMax = rec.maxLevelReached;
    forced.savedMastered = rec.mastered;
    result.levelBefore = base;
    result.levelAfter = final;
    result.levelChange = final - base;
    P.save(true);
  }

  /** Ist die Standard-Reise fertig? (dann ist das Tagesabenteuer das Hauptziel) */
  function journeyFinished() {
    const R = LT.reise;
    if (!R || P.stageRank() >= 2) return true; // Klasse 4: kein Reise-Pfad
    try { return !!R.summary(R.defaultJourney ? R.defaultJourney() : 'reise').finished; } catch (e) { return false; }
  }

  function renderAdventure() {
    // erst ab 3 offenen Inseln (U: adventureVisible); vorher wählte es aus zu wenig Spielen
    const u = UL();
    if (u && !u.all() && u.adventureVisible && !u.adventureVisible()) return null;
    const adv = adventure();
    if (!adv.games.length) return null;
    const ready = chestReady(adv);
    // Übersprungene längere Station: Der Ring geht zur nächsten, auf die übersprungene kommt er nicht zurück
    const langIdx = adv.lang ? adv.games.indexOf(adv.lang) : -1;
    const skipped = langIdx >= 0 && !adv.done[langIdx] && adv.done.some(Boolean);
    const nextIdx = adv.done.findIndex((d, i) => !d && !(skipped && i === langIdx));
    // Genau ein Hauptziel (Prinzip 4): Solange die Reise das angesagte Ziel ist, zeigt die
    // nächste Station nur einen ruhigen Ring (.up); der goldene Puls (.next) erst danach.
    const pulse = journeyFinished();
    const stations = el('div.stations');
    adv.games.forEach((id, i) => {
      const g = LT.games[id];
      const a = LT.areaById(g.area);
      if (i > 0) stations.appendChild(el('span.station-arrow', '➜'));
      const st = el('button.station' + (adv.done[i] ? '.done' : '') + (i === nextIdx ? (pulse ? '.next' : '.up') : ''), {
        'aria-label': g.title,
        title: g.title,
        on: { click: () => LT.ui.previewTap(st, { say: gameSay(id).concat(SAY.T2), group: stations, go: () => { LT.sfx.play('click'); startGame(id, { from: 'home' }); } }) },
      }, U.emoji(g.icon), a ? el('span.station-isle', { 'aria-hidden': 'true' }, U.emoji(a.icon)) : null);
      if (a) LT.ui.applyArea(st, a);
      // Lesekinder (ab Klasse 4): der Titel steht darunter (für Vorleser schon als aria-label am Knopf)
      stations.appendChild(P.stageRank() >= 2 ? el('div.station-box', st, el('span.station-name', { 'aria-hidden': 'true', on: { click: () => st.click() } }, g.title)) : st);
    });
    const chest = adv.lang && !ready && !adv.rewarded ? null : el('span.chest.emoji' + (ready && !adv.rewarded ? '.open' : ''), adv.rewarded ? '🎉' : '🎁');
    // Überschrift als Symbol: ☀️ antippen sagt, was das ist (Text nur für Vorleser)
    const head = el('button.daily-title', { type: 'button', 'aria-label': 'Tagesabenteuer', on: { click: () => { LT.sfx.play('pop'); LT.speech.say(SAY.T1); } } }, U.emoji('☀️'), el('span.sr-only', 'Tagesabenteuer'));
    const box = el('div.daily' + (P.stageRank() >= 2 ? '.mit-namen' : '') + (queued('adventure').length ? '.is-pending' : ''),
      head,
      stations,
      chest ? el('span.station-arrow', '➜') : null,
      chest
    );
    if (chest) chest.addEventListener('click', () => {
      if (ready && !adv.rewarded) rewardAdventure();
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
    if (adv.lang) LT.engine.ruhigesKonfetti(); else LT.ui.confetti(140); // mit einer langen ruhigen Übung: leise Feier wie am Rundenende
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
  /** Forscherbuch-Knopf auf der Weltkarte: nur mit der Forscherwelt (Kita/Klasse 1). In Klasse 4 gibt es das Forscher-Labor (Forscher-Heft im Spiel), der Knopf würde dort in eine Sackgasse führen und die 3D-Karte verengen. */
  function bookVisible() {
    return hasBook() && islandState('wissen') === 'open';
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
  const isSchool = (a) => !!(a && a.grade >= 1);
  /** Schul-Reihe frei: Lernstufe „Klasse 1“ oder höher (Rang ≥ 1) oder Flos Reise Teil 1 geschafft. */
  function schoolUnlocked() {
    if (LT.reise && LT.reise.schoolUnlocked) return LT.reise.schoolUnlocked();
    return P.stageRank() >= 1;
  }
  A.schoolUnlocked = schoolUnlocked;
  /** Hat das Kind in dieser Insel schon gespielt? (Elternbereich zeigt Gespieltes auch für ausgeblendete Inseln) */
  const playedIn = (a) => LT.gamesOfArea(a.id).some((g) => (P.profile.games[g.id] || {}).rounds > 0);
  /** Inseln gruppiert: Kita-Inseln, „Klasse 1“, „Klasse 3/4“ und je eine Gruppe für Klasse 5 bis 7 (für den Elternbereich). Ausgeblendete Inseln nur, wenn schon gespielt. */
  function areaGroups() {
    const rel = (a) => LT.areaShown(a.id) || playedIn(a);
    return [
      { title: null, areas: LT.areas.filter((a) => !isSchool(a) && rel(a)) },
      { title: '🎒 Klasse 1', grade: 1, areas: LT.areas.filter((a) => a.grade === 1 && rel(a)) },
      { title: '🎓 Klasse 3/4', grade: 4, areas: LT.areas.filter((a) => a.grade >= 2 && a.grade <= 4 && rel(a)) },
      ...[5, 6, 7].map((n) => ({ title: `🎓 Klasse ${n}`, grade: n, areas: LT.areas.filter((a) => a.grade === n && rel(a)) })),
    ].filter((g) => g.areas.some((a) => LT.gamesOfArea(a.id).length));
  }

  function renderQuest() {
    const box = el('div.home-quest');
    if (LT.reise && P.stageRank() < 2) { // Klasse 4: kein Reise-Pfad (Kleinkind-Inhalte) – die Weltkarte zeigt die Klasse-4-Inseln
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
    if (bookVisible() && !queued('island').some((q) => q.id === 'wissen' || q.id === 'sach4')) {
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
  /** Weltkarte mit neuem Stand (Konto) noch einmal aufbauen: ohne Ansage; ist ein Dialog offen (Elternschranke), erst danach. */
  let karteUhr = null;
  A.karteErneuern = function () {
    clearTimeout(karteUhr);
    if (A.screen !== 'home') return; // der nächste Besuch der Karte liest den Stand ohnehin neu
    if (document.querySelector('.overlay')) { karteUhr = setTimeout(A.karteErneuern, 400); return; }
    A.showHome(false, { still: true });
  };
  A.showHome = function (fromSplash, { still } = {}) {
    if (!gate(A.showHome)) return;
    // Mehrere Kinder, noch niemand gewählt (z. B. die Kinderliste kam erst eben aus dem Konto): erst „Wer spielt?“, nie raten
    if (LT.profiles && LT.profilesUI && LT.profiles.needPicker()) { LT.profilesUI.showWho(() => A.showHome(fromSplash)); return; }
    A.screen = 'home';
    A.gespielt = true; // ab jetzt kann es Neues geben, das beim Kinderwechsel ins Konto soll
    LT.engine.stop();
    // Mit 3D ist die Inselwelt die Karte: Schilder über den Inseln statt Kartenraster
    const map3d = world();
    const albumBtn = el('button.btn-round', { title: 'Sticker-Album', 'aria-label': 'Sticker-Album', on: { click: () => { LT.sfx.play('click'); A.showAlbum(); } } }, U.emoji('📒'));
    const parentBtn = el('button.btn-round', { title: 'Elternbereich', 'aria-label': 'Elternbereich', style: { opacity: '0.8' }, on: { click: () => parentGate(A.showParents) } }, U.emoji('🔒'));
    if (stufeHinweis()) { // Lernstufe unter dem Alter: stiller Punkt, damit Eltern hineinschauen (was es ist, steht hinter dem Passwort)
      parentBtn.classList.add('hat-hinweis');
      parentBtn.setAttribute('aria-label', 'Elternbereich, ein Hinweis für Eltern');
      parentBtn.appendChild(el('i.eltern-punkt', { 'aria-hidden': 'true' }));
    }
    const k4Btn = LT.k4s && LT.k4s.ui ? LT.k4s.ui.homeButton() : null; // Klasse 4: 🃏 Sammlung
    const { screen } = LT.ui.screen({ className: 'home' + (map3d ? ' is-map' : ''), title: 'Lernwelt mit Flo', icon: '🦊', right: [LT.profilesUI ? LT.profilesUI.chip() : null, LT.ui.starCounter(), k4Btn, albumBtn, parentBtn], place: 'home', frame: homeFrame, live: true });
    screen.style.setProperty('--area', '#4a90e2');
    const content = el('div.content');
    screen.appendChild(content);
    // Flo bleibt klein in der Ecke: groß läge er beim Öffnen auf der ersten Inselkarte
    // (flach) – in 3D wohnt er ohnehin auf seiner Insel
    LT.ui.setMascot({ big: false });
    // Flo ist das Hauptziel: antippen startet die Reise (1× = los). Ohne Reise: Hinweis wie früher.
    LT.ui.onMascotTap = () => {
      if (celebrating) return skipCelebration();
      if (LT.reise && P.stageRank() < 2) goReise();
      else LT.speech.say('Tippe auf eine Insel! Oder spiel das Tagesabenteuer mit den drei Stationen.');
    };
    // neuer Stand: erst nach dem Aufbau festhalten, ob schon eine Insel offen war
    const fresh = real() && !UL().openIslands().length;

    const name = P.name();
    // „Hallo!“ ist nur für Vorleser da (das Kind hört die Begrüßung)
    content.appendChild(el('div.home-head.sr-only', el('h1', name ? `Hallo ${name}!` : 'Hallo!')));
    const top = el('div.home-top');
    const quest = renderQuest();
    if (quest) top.appendChild(quest);
    const adv = renderAdventure();
    if (adv) top.appendChild(adv);
    const k4Box = LT.k4s && LT.k4s.ui ? LT.k4s.ui.homeBox() : null; // Klasse 4: Tagesmissionen
    if (k4Box) top.appendChild(k4Box);
    if (LT.k4s) LT.k4s.takeMsgs(); // Meldungen, die kein Rundenende gezeigt hat (Abbruch): die Karte oben zeigt den Stand
    content.appendChild(top);

    const { grid, school } = areaCards();
    const flat = () => { content.appendChild(grid); if (school) content.appendChild(school); };
    if (map3d) {
      // Schilder-Ebene über der Leinwand; Inseln selbst sind auch antippbar (core: W.interactive)
      const map = el('div.w3d-map', { role: 'group', 'aria-label': 'Weltkarte' }, grid, school);
      const pan = (dx) => {
        // Ab Klasse 5 (mit „Frühere Jahrgänge“ neun Inseln): nie an einer Insel vorbei, deren Schild noch nicht zu sehen war
        if (P.stageRank() >= 3) {
          const { x, breite } = LT.w3d.canPan(), dir = Math.sign(dx);
          const weit = [...map.querySelectorAll(`.area-card[data-w3d-off="${dx < 0 ? 'left' : 'right'}"]`)].map((c) => LT.w3d.islands[c.dataset.area]).filter(Boolean).map((I) => (I.pos.x - x) * dir).filter((d) => d > 1);
          if (weit.length && breite) dx = dir * Math.min(Math.abs(dx), Math.min(...weit) / breite);
        }
        if (LT.w3d.pan(dx)) LT.sfx.play('click');
      };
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
        // Schilder erst anmelden, wenn die Inseln dieses Kindes stehen (nach Wechsel von Kind oder Lernstufe werden sie gerade getauscht)
        const beschriften = () => {
          if (!screen.isConnected) return;
          map.querySelectorAll('.area-card[data-area]').forEach((card) => LT.w3d.labelIsland(card.dataset.area, card, opts));
          map.classList.add('is-ready');
          peekIslands(map);
        };
        if (LT.w3d.inselnPassen && LT.w3d.inselnPassen()) beschriften(); else A.weltAngleichen().then(beschriften, beschriften);
      });
    } else flat();
    // 3D: Insel-Zustände aus der Freischaltung (versteckt / Nebel / offen; Gefeiertes bleibt bis
    // zur Feier im Nebel). Idempotent – die Kamera bewegt sich nur, wenn sich etwas ändert.
    syncWorld();

    // Erst Neues feiern (höchstens 3 Einträge), dann das eine Hauptziel ansagen
    runCelebrations(screen, () => homeAnnounce(screen, { fromSplash, fresh, still }));
  };

  /** 3D-Inseln an die Freischaltung anpassen (ohne LT.unlock bzw. ohne 3D: nichts) */
  function syncWorld(opts) {
    const W = LT.w3d;
    if (!world() || !UL()) return;
    whenWorld((ok) => {
      if (!ok) return;
      if (typeof W.syncIslands === 'function') W.syncIslands(opts || {});
      else if (typeof W.setIslandState === 'function') LT.areas.forEach((a) => W.setIslandState(a.id, islandState(a.id), opts || {}));
    });
  }

  /**
   * Ansage beim Betreten der Weltkarte (Prinzip 4) mit 👆 auf das eine Hauptziel:
   * neuer Stand S-W1, Reise nicht fertig S-W2, Reise fertig S-W2b (Inseln wippen nacheinander),
   * Tagesabenteuer geschafft und Kiste zu: Kiste wackelt.
   */
  function homeAnnounce(screen, { fromSplash, fresh, still } = {}) {
    if (A.screen !== 'home' || !screen.isConnected) return;
    const adv = P.profile.adventure;
    const chest = screen.querySelector('.daily:not(.is-pending) .chest.open');
    const quest = screen.querySelector('.reise-cta');
    const R = P.stageRank() < 2 ? LT.reise : null; // Klasse 4: keine Reise-Ansagen
    const finished = journeyFinished();
    const lines = [];
    let target = null;
    if (fromSplash && !fresh) lines.push(SAY.HELLO);
    if (fresh && R) { lines.push(SAY.W1); target = quest; }
    else if (chest && adv && chestReady(adv) && !adv.rewarded) {
      if (fromSplash) lines.push(SAY.W2);
      else { lines.push(adv.done.every(Boolean) ? SAY.CHEST : SAY.CHEST2); target = chest; }
    } else if (R && !finished) { lines.push(SAY.W2); target = quest; }
    else {
      lines.push(SAY.W2b);
      // Inseln wippen nacheinander (2D-Karten bzw. 3D-Schilder)
      [...screen.querySelectorAll('.area-card[data-area]:not(.is-pending):not(.is-fog)')].forEach((c, i) => setTimeout(() => { if (c.isConnected) LT.ui.animate(c, c.closest('.w3d-map') ? 'w3d-sign-peek' : 'wave'); }, 300 + i * 260));
    }
    if (!lines.length) return;
    const t0 = fromSplash ? 0 : 400;
    setTimeout(() => {
      if (A.screen !== 'home' || !screen.isConnected || celebrating || LT.ui.armedKey()) return;
      if (!still) LT.ui.sayAll(lines);
      if (target) {
        target.classList.add('is-goal');
        // „Tipp auf mich“: der Finger zeigt auf Flo in der Reise-Karte, nicht auf ihre Mitte
        const aim = (target === quest && target.querySelector('.reise-cta-flo')) || target;
        if (!LT.config.test || LT.ui.previewOn()) LT.ui.pointAt(aim);
      }
    }, t0);
  }

  /* ------------------------------------------------------------------
     Freischalt-Feiern (Konzept 2.4): Beim Betreten der Weltkarte arbeitet die App die
     Warteschlange (LT.unlock.queue) ab – höchstens 3 Insel-/Spiel-Feiern (Spiele je Insel
     zusammengefasst), danach eine Sammelansage; Tagesabenteuer/Teil 2/Stufe immer einzeln.
     Sprache macht die App, das 3D-Bild W.celebrateUnlock; ohne 3D fliegen die Karten
     herein (+ Konfetti). Während einer Feier ist die Bedienung 2 s gesperrt, danach
     springt jedes Tippen zum nächsten Eintrag.
     ------------------------------------------------------------------ */
  let celebrating = null; // { skip } während einer Feier
  function skipCelebration() {
    if (celebrating && celebrating.skip) celebrating.skip();
  }
  A.celebrating = () => !!celebrating;
  const CELEB_MAX = 3;
  function celebLines(item) {
    switch (item.kind) {
      case 'island': return [SAY.F1].concat(islandSay(item.id).slice(0, 1));
      case 'game': return [SAY.F2];
      case 'adventure': return [SAY.F3];
      case 'part2': return [SAY.F5];
      case 'stage': return [SAY.F4];
      default: return [];
    }
  }
  /** Gefeiertes sichtbar machen (2D-Karte / Leiste) – mit Einflug, wenn anim */
  function reveal(screen, item, anim) {
    const flat = !screen.classList.contains('is-map');
    const arrive = (n) => { if (!n) return; n.classList.remove('is-pending'); if (anim && flat) LT.ui.animate(n, 'is-arriving'); };
    if (item.kind === 'island') {
      const card = screen.querySelector(`.area-card[data-area="${item.id}"]`);
      arrive(card);
      const sec = card && card.closest('.school-section');
      if (sec) sec.classList.remove('is-pending');
    } else if (item.kind === 'adventure') arrive(screen.querySelector('.daily'));
    else if (item.kind === 'game') {
      const g = LT.games[item.id];
      const card = g && screen.querySelector(`.area-card[data-area="${g.area}"]`);
      if (card && anim) LT.ui.animate(card, 'is-news');
    } else if (item.kind === 'stage' && anim && flat) {
      (item.islands || []).forEach((id) => arrive(screen.querySelector(`.area-card[data-area="${id}"]`)));
    }
    if (item.kind === 'island' && item.id === 'wissen' && !screen.querySelector('.book-cta') && hasBook()) {
      const q = screen.querySelector('.home-quest');
      if (q) q.appendChild(el('button.card-btn.book-cta', { 'aria-label': 'Forscherbuch', title: 'Forscherbuch', on: { click: () => openBook(A.showHome) } }, U.emoji('📚'), el('span', 'Forscher\u00ADbuch')));
    }
  }
  /** Bild zur Feier: 3D-Kamerafahrt (W.celebrateUnlock) oder 2D-Einflug + Konfetti */
  function celebPicture(screen, item) {
    const W = LT.w3d;
    if (world() && W && typeof W.celebrateUnlock === 'function' && screen.classList.contains('is-map')) {
      if (item.kind !== 'island' && item.kind !== 'game') reveal(screen, item, true);
      return W.celebrateUnlock(item).then((ok) => { if (!ok) LT.ui.confetti(90); });
    }
    reveal(screen, item, true);
    LT.ui.confetti(item.kind === 'game' ? 50 : 110);
    if (LT.sfx) LT.sfx.play(item.kind === 'island' ? 'sticker' : 'star');
    return new Promise((r) => setTimeout(r, LT.config.test ? 30 : 1600));
  }
  async function runCelebrations(screen, after) {
    const u = UL();
    if (!u || u.all() || !queued().length) { after(); return; }
    const me = { skip: null };
    celebrating = me;
    const alive = () => celebrating === me && A.screen === 'home' && screen.isConnected;
    const test = !!LT.config.test;
    // Bedienung kurz sperren; danach überspringt jedes Tippen (Flo, Insel, irgendwo)
    let lockUntil = 0;
    const shield = el('div.celebrate-shield', { 'aria-hidden': 'true' });
    const onTap = (e) => { e.preventDefault(); e.stopPropagation(); if (performance.now() >= lockUntil && me.skip) me.skip(); };
    shield.addEventListener('click', onTap);
    document.body.appendChild(shield);
    screen.classList.add('is-celebrating');
    try {
      await new Promise((r) => setTimeout(r, test ? 0 : 350));
      // Plan aus dem Stand beim Betreten: Tagesabenteuer, Teil 2 und Lernstufe werden immer
      // einzeln gefeiert (sie haben eigene Erklärungen). Inseln und Spiele teilen sich ein
      // Budget von CELEB_MAX; neue Spiele werden je Insel zu einer Feier zusammengefasst
      // (S-F2 + Inselsatz), und Spiele einer gerade selbst neuen Insel feiert die Insel mit.
      const snapIslands = new Set(queued('island').map((q) => q.id));
      const doneAreas = new Set();
      const rest = [];
      let n = 0;
      while (alive() && queued().length) {
        const item = u.shift();
        if (!item) break;
        let lines = null;
        if (item.kind === 'island') {
          if (n < CELEB_MAX) { n++; lines = celebLines(item); }
        } else if (item.kind === 'game') {
          const g = LT.games[item.id];
          const area = g && g.area;
          if (area && (snapIslands.has(area) || doneAreas.has(area))) { reveal(screen, item, false); continue; }
          if (n < CELEB_MAX) {
            n++;
            if (area) doneAreas.add(area);
            lines = celebLines(item).concat(area ? islandSay(area).slice(0, 1) : []);
          }
        } else lines = celebLines(item);
        if (!lines) { rest.push(item); continue; }
        lockUntil = performance.now() + (test ? 0 : 2000);
        let skipped = false;
        const skipP = new Promise((r) => { me.skip = () => { skipped = true; r(); }; });
        const talk = LT.ui.sayAll(lines);
        const pic = celebPicture(screen, item);
        await Promise.race([Promise.all([talk, pic]), skipP]);
        me.skip = null;
        if (skipped) {
          LT.speech.stop();
          if (LT.w3d && LT.w3d.skipCelebration) LT.w3d.skipCelebration();
        }
        reveal(screen, item, false);
        if (item.kind === 'island' && world() && LT.w3d.setIslandState) LT.w3d.setIslandState(item.id, 'open');
      }
      if (rest.length && alive()) {
        // Rest (nur Inseln/Spiele über dem Budget): eine Sammelansage, alles auf einmal sichtbar
        rest.forEach((it) => reveal(screen, it, true));
        syncWorld();
        LT.ui.confetti(120);
        await LT.ui.sayAll(SAY.F6);
      }
    } catch (e) {
      console.error('Feier', e);
    } finally {
      shield.remove();
      screen.classList.remove('is-celebrating');
      if (celebrating === me) celebrating = null;
    }
    if (A.screen === 'home' && screen.isConnected) after();
  }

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
    const schoolOpen = schoolUnlocked() || real(); // real: sichtbar heißt ohnehin offen
    const schoolGrid = el('div.areas.school-areas');
    const map3d = world();
    const pendingIsl = new Set(queued('island').map((q) => q.id));
    const k4 = P.stageRank() >= 2; // Klasse 4: alle sichtbaren Inseln in EINER Reihe (keine „Schule“-Reihe für Kita-Kinder)
    LT.orderedAreas().forEach((a) => {
      if (!LT.areaShown(a.id)) return; // Bereichsfilter stages: für diese Lernstufe ausgeblendet (nicht gesperrt)
      const games = LT.shownGamesOfArea(a.id);
      if (!games.length) return;
      const school = isSchool(a) && !k4;
      // Freischaltung: versteckt = keine Karte; Nebel = ☁️-Karte (nur flach – in 3D liegt die
      // Insel selbst im Nebel); noch nicht gefeiert = Karte wartet unsichtbar auf ihre Feier
      const state = islandState(a.id);
      const pending = pendingIsl.has(a.id);
      if (state === 'hidden' && !pending) return;
      if (state === 'fog' && !pending) {
        if (map3d) return;
        const fog = el('button.card-btn.area-card.is-fog', {
          'aria-label': 'Insel im Nebel',
          'aria-disabled': 'true',
          data: { area: a.id, fog: '1' },
          on: { click: (e) => islandTap(a.id, e.currentTarget) },
        }, el('span.area-icon.emoji', { 'aria-hidden': 'true' }, '☁️'));
        (school ? schoolGrid : grid).appendChild(fog);
        return;
      }
      const reached = U.sum(games.map((g) => (P.profile.games[g.id] ? P.profile.games[g.id].maxLevelReached || 1 : 0)));
      const possible = U.sum(games.map((g) => g.levels));
      const pct = possible ? Math.round((reached / possible) * 100) : 0;
      const card = el('button.card-btn.area-card' + (pending && !map3d ? '.is-pending' : ''), {
        'aria-label': a.title,
        data: { area: a.id },
        on: { click: (e) => islandTap(a.id, e.currentTarget) },
      },
        el('span.area-deco', { style: { left: '8%', top: '10%' } }, a.deco[0]),
        el('span.area-deco', { style: { right: '8%', top: '12%' } }, a.deco[1]),
        el('span.area-deco', { style: { left: '12%', bottom: '10%' } }, a.deco[2]),
        el('span.area-deco.emoji', { style: { right: '10%', bottom: '12%' } }, a.deco[3]),
        U.emoji(a.icon, 'area-icon'),
        el('span.area-title', a.title),
        el('span.area-meter', { title: 'Fortschritt' }, el('i', { style: { width: pct + '%' } }))
      );
      LT.ui.applyArea(card, a);
      if (school) card.classList.add('school-card');
      (school ? schoolGrid : grid).appendChild(card);
    });
    let section = null;
    // Schul-Bereich erst, wenn eine Schul-Insel offen ist (bzw. gleich gefeiert wird);
    // Überschrift nur als Symbol 🎒 (Text für Vorleser)
    const visible = [...schoolGrid.children].filter((c) => !c.classList.contains('is-fog'));
    if (visible.length || (schoolGrid.children.length && !real())) {
      const onlyPending = visible.length && visible.every((c) => c.classList.contains('is-pending'));
      section = el('section.school-section' + (schoolOpen ? '' : '.is-locked') + (onlyPending ? '.is-pending' : ''), { 'aria-label': 'Schule – für Schulkinder' },
        el('header.school-banner',
          U.emoji('🎒', 'school-banner-icon'),
          el('div.school-banner-text.sr-only',
            el('h2', 'Schule'),
            el('p', 'für Schulkinder · Klasse 1')
          )
        ),
        schoolGrid
      );
    } else if (schoolGrid.children.length) {
      // nur eine Nebelkarte aus der Schul-Reihe: ohne eigene Überschrift ins Kita-Raster
      [...schoolGrid.children].forEach((c) => grid.appendChild(c));
    }
    return { grid, school: section };
  }

  /* ------------------------------------------------------------------
     Insel (Bereich) mit Spielkarten
     ------------------------------------------------------------------ */
  A.showArea = function (areaId) {
    if (!gate(() => A.showArea(areaId))) return;
    const a = LT.areaById(areaId);
    if (!a || !LT.areaShown(areaId)) return A.showHome(); // unbekannt oder für die Lernstufe ausgeblendet
    // gesperrte Insel (echtes Freischalt-Modell): nichts zu sehen → zurück zur Weltkarte
    if (real() && islandState(areaId) !== 'open' && !UL().openGames(areaId).length) return A.showHome();
    const vonKarte = A.screen === 'home';
    A.screen = 'area';
    A.lastArea = areaId;
    LT.engine.stop();
    // 3D: die Insel als Wanderung (js/core/insel3d.js); sonst die Spielkarten als Raster, in
    // 3D-Welten ohne Wanderung (Kino) unter dem freien Bereich (.area-hero)
    const { screen } = LT.ui.screen({ area: a, className: 'area-screen', title: a.title, icon: a.icon, onBack: A.showHome, right: [LT.ui.starCounter()], place: { kind: 'area', id: areaId }, frame: areaFrame });
    screen.dataset.area = areaId;
    // Kopf (Insel-Symbol/Titel) antippen: Flo sagt, welche Insel das ist und was man dort macht
    const head = screen.querySelector('.topbar .title');
    if (head) {
      head.classList.add('is-sayable');
      head.addEventListener('click', () => { LT.sfx.play('pop'); LT.ui.sayAll(islandSay(areaId)); });
    }
    const content = el('div.content');
    screen.appendChild(content);
    content.appendChild(el('div.area-hero', { 'aria-hidden': 'true' }));
    LT.ui.setMascot({ big: false });
    LT.ui.onMascotTap = () => LT.speech.say(LT.areaText(a, 'hello') + ' Tippe auf ein Spiel!');

    if (areaId === 'wissen' && hasBook()) {
      content.appendChild(
        el('div.area-book-row',
          LT.ui.button('Mein Forscherbuch', () => openBook(() => A.showArea(areaId)), { icon: '📚', cls: 'btn-primary', big: true })
        )
      );
    }

    // Flo in der Ecke soll beim Öffnen keine Karte verdecken (Schrift lädt evtl. später)
    const fitHero = () => {
      fitAreaHero(screen);
      if (document.fonts && document.fonts.status !== 'loaded') {
        document.fonts.ready.then(() => { if (A.screen === 'area' && fitAreaHero(screen) && world() && LT.w3d.refreshPlace) LT.w3d.refreshPlace(); });
      }
    };
    if (areaId === 'kino' && LT.kino && LT.kino.renderIsland) {
      // Kinokarte: die Vorschau (erst Filmtitel hören, zweites Tippen startet) macht
      // kino/_shared.js selbst mit LT.ui.previewTap – hier nur noch starten.
      LT.kino.renderIsland(content, { onPlay: (id) => startGame(id, { from: 'area' }) });
      fitHero();
      if (!A.greeted[areaId]) { A.greeted[areaId] = true; LT.speech.say(a.hello); } else LT.speech.say('Welchen Film möchtest du sehen?');
      return;
    }

    const grid = el('div.grid');
    const isReal = real();
    // Nur freie Spiele (Reise-Reihenfolge). Bei „alles frei“: noch nicht „bereite“ Spiele
    // (Voraussetzung aus LT.reise.REQUIRES fehlt) dezent mit 🌱 hinten – nie gesperrt.
    const readyOf = (g) => isReal || !LT.reise || !LT.reise.ready || LT.reise.ready(g.id);
    const list = isReal && a.gamesK4 && P.stageRank() >= 2 ? LT.shownGamesOfArea(areaId).filter((g) => gameOpen(g.id)) // eigene Reihenfolge ab Klasse 4
      : isReal ? UL().openGames(areaId).map((id) => LT.games[id]).filter(Boolean) : LT.shownGamesOfArea(areaId);
    const freshCards = [];
    const spiele = [];
    list.filter(readyOf).concat(list.filter((g) => !readyOf(g))).forEach((g) => {
      const rec = P.profile.games[g.id];
      const later = !readyOf(g);
      // ✨ = neu: echtes Modell → gerade freigeschaltet und noch nicht vorgestellt; sonst ungespielt
      const isNew = isReal ? UL().isNew('game', g.id) : !rec || !rec.rounds;
      const pips = el('div.level-pips', g.ohneQuote ? null : { 'aria-label': `Stufe ${rec ? rec.level : 1} von ${g.levels}` });
      if (g.type !== 'free' && !g.ohneQuote) for (let i = 1; i <= g.levels; i++) pips.appendChild(el('i' + (rec && rec.rounds && i <= rec.level ? '.on' : '')));
      const card = el('button.card-btn.game-card' + (later ? '.is-later' : ''), {
        'aria-label': g.title,
        on: { click: () => LT.ui.previewTap(card, { say: gameSay(g.id).concat(SAY.I2), group: screen, go: () => {
          LT.sfx.play('click');
          if (LT.insel3d) LT.insel3d.merke(areaId, g.id);
          startGame(g.id, { from: 'area' });
        } }) },
      },
        isNew ? el('span.new-badge.is-spark.emoji', { 'aria-hidden': 'true' }, '✨') : null,
        later ? el('span.later-badge.emoji', { 'aria-hidden': 'true' }, '🌱') : null,
        rec && rec.mastered ? el('span.crown.emoji', '👑') : null,
        U.emoji(g.icon, 'game-icon'),
        el('span.game-title', g.title),
        pips
      );
      if (isReal && isNew) { card.classList.add('is-fresh'); freshCards.push(g.id); }
      grid.appendChild(card);
      spiele.push({ game: g, rec });
    });
    // Nur 1–2 Karten: mittig statt links (CSS .grid.is-few)
    if (grid.children.length <= 2) grid.classList.add('is-few');
    content.appendChild(grid);
    // 👆 nach der Ansage auf die einzige bzw. die eine neue Karte (Prinzip 4) – in 3D erst,
    // wenn das Bild steht
    const cards = [...grid.children];
    const aimCard = cards.length === 1 ? cards[0] : freshCards.length === 1 ? cards.find((c) => c.classList.contains('is-fresh')) : null;
    // (nicht auf ein Schild, das gerade außer Sicht ist – dann stünde der Finger im Leeren)
    const zeigeHin = () => { if (aimCard) pointLater(() => (A.screen === 'area' && A.lastArea === areaId && !aimCard.closest('.reise3d-weg') ? aimCard : null)); };
    const in3d = !!LT.insel3d && LT.insel3d.zeige({
      area: a, screen, content, grid, spiele, frisch: freshCards, vonKarte,
      bereit(dreiD) {
        if (!dreiD) { fitHero(); if (world() && LT.w3d.refreshPlace) LT.w3d.refreshPlace(); }
        zeigeHin();
      },
    });
    if (!in3d) fitHero();
    // neu freigeschaltete Karten haben sich jetzt gezeigt (sie hüpfen einmal mit ✨)
    freshCards.forEach((id) => UL().markSeen('game', id));

    const lines = [];
    if (!A.greeted[areaId]) {
      A.greeted[areaId] = true;
      lines.push(LT.areaText(a, 'hello'));
      // allererster Besuch irgendeiner Insel: erklären, wie man hier auswählt
      if (LT.ui.previewOn() && !hint('islandHelp')) { hint('islandHelp', true); lines.push(SAY.I1); }
    } else lines.push('Was möchtest du spielen?');
    // neue Karte neben schon bekannten (auf einer ganz neuen Insel ist ohnehin alles neu)
    if (freshCards.length && freshCards.length < cards.length) lines.push(SAY.F2b);
    LT.ui.sayAll(lines);
    if (!in3d) zeigeHin();
  };

  /**
   * Spiel starten. from: 'home' | 'area' | 'reise'; level: feste Stufe (Station der Reise);
   * params: Parameter der Reise-Station (→ ctx.params im Spiel, sonst {}).
   * startFlow (−1) / floor: Reise, zweiter Versuch einer Station – Runde startet leichter,
   * Aufgabenstufe nicht unter floor (siehe LT.engine.start). messung: ruhige Vergleichsrunde (mit level).
   */
  const LETTER_GAMES = ['buchstaben', 'anlaut', 'erstes-lesen'];
  function startGame(id, { from, level, params, startFlow, floor, messung } = {}) {
    if (!gate(() => startGame(id, { from, level, params, startFlow, floor, messung }))) return;
    const g = LT.games[id];
    if (!g) return;
    // Klasse 4, Spielanteil: ohne Spielmarke kein Spiel/Kreatives – ein ruhiger Hinweis statt eines Verbots (Elternpasswort: trotzdem)
    if (LT.k4s && LT.k4s.play.blocked(g) && LT.k4s.ui) {
      LT.k4s.ui.playHint(g, { go: () => startGame(id, { from, level, params, startFlow, floor }) });
      return;
    }
    // Vergleichsrunde „Suchen“ (alle vier Wochen, abschaltbar): für das Kind eine gewöhnliche Runde; nur, wenn sie ganz in die Restzeit passt
    if (!level && !messung && from !== 'reise' && LT.fokus) {
      const vr = LT.fokus.vergleichHeute(id);
      if (vr && A.kurzeRunde(g, vr.stufe, 100) === 100) { level = vr.stufe; messung = true; }
    }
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
    if (messung) opts.messung = true;
    // 🌱 im freien Spiel: Voraussetzung fehlt → Spiel startet trotzdem, Flo gibt vorher
    // einmal pro Spiel und Tag einen kurzen Tipp (LT.reise.sproutHint)
    if (opts.from === 'area' && !level && !real() && LT.reise && LT.reise.sproutHint) {
      const tip = LT.reise.sproutHint(id);
      if (tip) opts.preSay = tip;
    }
    // Freies Spiel mit Buchstaben: nur die schon auf der Reise gelernten Pakete (U: learnedLetters)
    if (from !== 'reise' && !opts.params.letters && LETTER_GAMES.includes(id)) {
      const u = UL();
      const L = u && u.learnedLetters ? u.learnedLetters() : null;
      if (L && L.length) opts.params.letters = L.join('');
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
    // Klasse 4: eigener Katalog (3 neue Themen + die bisherigen), langsameres Tempo (P.starsPerSticker), ✨ gegen Sticker tauschbar
    const catalog = LT.stickersFor ? LT.stickersFor() : LT.stickers;
    const themes = LT.stickerThemesFor ? LT.stickerThemesFor() : LT.stickerThemes;
    const inCat = new Set(catalog.map((s) => s.id));
    const have = new Set(P.profile.stickers.filter((id) => inCat.has(id)));
    const fresh = new Set(P.profile.freshStickers || []);
    const total = catalog.length;
    const next = P.starsToNextSticker();
    // Sternenleiste statt „Noch 3 ⭐ bis …“: so viele Plätze, wie ein Sticker kostet
    const per = (P.starsPerSticker ? P.starsPerSticker() : P.STARS_PER_STICKER) || 4;
    // Viele Sterne je Sticker (Klasse 4: 24) passen nicht als Symbolreihe auf ein Handy: dann eine ruhige Leiste mit Zahl
    const compact = per > 8;
    const slots = next ? el('button.album-stars' + (compact ? '.is-compact' : ''), { type: 'button', 'aria-label': `Noch ${next} Sterne bis zum nächsten Sticker`, on: { click: () => { LT.sfx.play('pop'); LT.speech.say(SAY_STARS[next - 1] || ''); } } },
      ...(compact
        ? [el('span.album-star-n', { 'aria-hidden': 'true' }, U.emoji('⭐'), ` ${per - next} / ${per}`), el('span.album-star-bar', { 'aria-hidden': 'true' }, el('i', { style: { width: Math.round(((per - next) / per) * 100) + '%' } }))]
        : Array.from({ length: per }, (_, i) => el('span.album-star' + (i < per - next ? '.on' : ''), { 'aria-hidden': 'true' }, i < per - next ? '⭐' : '☆'))),
      el('span.album-star-goal.emoji', { 'aria-hidden': 'true' }, '🎁')
    ) : el('span.album-complete', { 'aria-label': 'Album komplett' }, U.emoji('🏆'));
    content.appendChild(
      el('div.album-progress',
        el('span.album-count', { 'aria-label': `${have.size} von ${total} Stickern` }, U.emoji('📒'), ` ${have.size} / ${total}`),
        el('div.meter', el('i', { style: { width: Math.round((have.size / total) * 100) + '%' } })),
        slots
      )
    );
    if (LT.k4s && LT.k4s.active() && LT.k4s.shine.balance() > 0) {
      const sh = LT.k4s.shine.balance(), need = LT.k4s.CFG.SHINE_PER_STICKER;
      content.appendChild(el('p.album-shine', U.emoji('✨'), ` ${sh} Glanzpunkte (${need} ergeben einen Sticker)`, LT.k4s.shine.canTrade() ? el('button.btn.album-trade', { type: 'button', on: { click: () => { LT.sfx.play('click'); LT.k4s.ui.trade(() => A.showAlbum()); } } }, 'Tauschen') : null));
    }
    const pages = el('div.album-pages');
    themes.forEach((t) => {
      const grid = el('div.album-grid');
      catalog.filter((s) => s.theme === t.id).forEach((s) => {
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
      // Themen-Überschrift: Symbol groß, antippen sagt den Namen als Satz (S-A4)
      const h = el('h3', el('button.album-theme', { type: 'button', 'aria-label': t.title, on: { click: () => { LT.sfx.play('pop'); LT.speech.say(THEME_SAY[t.id] || t.title); } } }, U.emoji(t.icon), el('span.album-theme-name', t.title)));
      pages.appendChild(el('div.album-page', h, grid));
    });
    content.appendChild(pages);
    // am Ende Platz in Flo-Höhe: jede Reihe lässt sich unter ihm hervorschieben
    content.appendChild(el('div.album-end', { 'aria-hidden': 'true' }));
    fitAlbumGap(screen);
    if (document.fonts && document.fonts.status !== 'loaded') document.fonts.ready.then(() => { if (A.screen === 'album') fitAlbumGap(screen); });
    P.profile.freshStickers = [];
    P.save();
    const hello = (have.size ? `Du hast schon ${have.size} Sticker gesammelt!` : 'Hier kommen deine Sticker hinein. Spiele und sammle Sterne!') + (next && SAY_STARS[next - 1] ? ' ' + SAY_STARS[next - 1] : '');
    LT.speech.say(hello);
    LT.ui.onMascotTap = () => LT.speech.say(hello); // (nicht den Hinweis des vorigen Bildschirms)
  };

  /* ------------------------------------------------------------------
     Eltern-Schranke: das Elternpasswort (LT.ui.askPassword, LT.config.parentPassword). Eine Kindersicherung, kein Sicherheitsmerkmal.
     Ersetzt die frühere Rechenaufgabe an ALLEN Stellen: Elternbereich (🔒), „➕ Neu“ (neues Kind), Zeitlimit-Ende („Heute mehr Zeit“).
     ------------------------------------------------------------------ */
  function parentGate(onOk, opts) {
    // Für Nichtleser sagt Flo den Satz (aufgenommen); Lesekinder (Rang ≥ 2) lesen den Dialog selbst
    const say = P.stageRank() < 2 && P.speechMode() === 'auto' ? SAY.E1 : null;
    LT.ui.askPassword(Object.assign({ say }, opts || {})).then((ok) => { if (ok && typeof onOk === 'function') onOk(); });
  }
  A.parentGate = parentGate;

  /* ------------------------------------------------------------------
     Elternbereich
     ------------------------------------------------------------------ */
  A.showParents = function (tab = 'overview') {
    if (tab === 'lesen' && P.stageRank() >= 2) tab = 'overview'; // Lesekinder brauchen den Reiter „Lesen lernen“ nicht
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
      ...(P.stageRank() < 2 ? [['lesen', '📖 Lesen lernen']] : []),
      ...(k4Tab() ? [['klasse4', P.stageRank() >= 3 ? `🎒 ${LT.stages.LABEL[P.stage()]}` : '🎒 Klasse 3/4']] : []),
      ['settings', '⚙️ Einstellungen'],
      ['didactics', '🎓 Pädagogik'],
      ['help', '❓ Hilfe'],
    ];
    const tabBar = el('div.tabs');
    const kidHead = tab !== 'help' && LT.profilesUI ? LT.profilesUI.renderHead() : null; // feste Kopfzeile: wessen Daten das sind (nur bei mehreren Kindern)
    if (kidHead) tabBar.appendChild(kidHead);
    tabs.forEach(([id, label]) => tabBar.appendChild(el('button.tab' + (id === tab ? '.active' : ''), { on: { click: () => A.showParents(id) } }, label)));
    content.appendChild(tabBar);
    const body = el('div');
    content.appendChild(body);
    ({ overview: renderOverview, progress: renderProgress, lesen: renderLesen, klasse4: renderKlasse4, settings: renderSettings, didactics: renderDidactics, help: renderHelp })[tab](body);
  };

  /** Tab „Klasse 3/4“ (ab Klasse 5 nach dem Jahrgang benannt): nur für Kinder ab der Lernstufe Klasse 4 – oder mit schon gesammelten Karten, Abzeichen und Zeiten (nach einem Zurückstellen). */
  function k4Tab() {
    if (!LT.k4s || !LT.k4s.ui) return false;
    if (P.stageRank() >= 2) return true;
    const k = P.profile.k4;
    return !!(k && typeof k === 'object' && ((k.cards && Object.keys(k.cards).length) || (k.bd && Object.keys(k.bd).length) || (k.days && Object.keys(k.days).length)));
  }
  A.k4Tab = k4Tab;
  function renderKlasse4(body) {
    LT.k4s.ui.renderParents(body, { fmtMin, kpi, row, rerender: () => A.showParents('klasse4') });
  }

  function fmtMin(sec) {
    const m = Math.round(sec / 60);
    if (m < 60) return `${m} Min.`;
    return `${Math.floor(m / 60)} Std. ${m % 60} Min.`;
  }

  /** Spiele einer Insel für den Elternbereich: ab Klasse 4 nur sichtbare oder schon gespielte (sonst stünden dort Kita-Spiele, die es für das Kind nicht gibt). */
  const elternSpiele = (areaId) => LT.gamesOfArea(areaId).filter((g) => P.stageRank() < 2 || LT.gameShown(g) || (P.profile.games[g.id] || {}).rounds > 0);

  /* Lernstufe unter dem Alter (LT.profiles.stufeZuNiedrig): Karte ganz oben im Überblick, dieselbe Frage nach dem Ändern des Alters. Umgestellt wird nur
     auf Knopfdruck der Eltern. */
  const stufeHinweis = () => (LT.profiles ? LT.profiles.stufeZuNiedrig(LT.profiles.active()) : null);
  /** Was die Lesekind-Einstellungen (LT.profiles.READER_PRESET) außer der Lernstufe ändern, in Worten. */
  function lesekindText() {
    const bisher = P.settings().dailyLimit;
    return 'Vorlesen nur auf Tipp, Text sichtbar, Vormachen, Wort-Einführung und Zwei-Tipp-Vorschau aus, Bewegungspause nach 30 Minuten und Tageslimit 45 Minuten'
      + (bisher === 45 ? '' : ` (bisher ${bisher ? bisher + ' Minuten' : 'kein Limit'})`);
  }
  /** Satz, Erklärung und die beiden Knöpfe zum Hinweis; danach() läuft nach jeder Wahl. */
  function stufeTeile(h, danach) {
    const Pr = LT.profiles, ziel = LT.stages.LABEL[h.soll], lesekind = LT.stages.atLeast(h.soll, 'klasse4');
    return {
      satz: LT.profilesUI.stufeSatz(Pr.active(), h),
      folge: lesekind ? `Beim Umstellen ändern sich: Lernstufe ${ziel}, ${lesekindText()}. Sterne, Sticker und Stufen bleiben.`
        : `Beim Umstellen ändert sich nur die Lernstufe: Alle Kita-Spiele sind dann frei, dazu kommt ${ziel}. Pausen und Tageslimit bleiben, wie sie sind.`,
      knoepfe: [
        el('button.p-btn.light', { type: 'button', 'data-stufe': 'lassen', on: { click: () => { Pr.stufeLassen(Pr.activeId()); danach(); } } }, 'So lassen'),
        el('button.p-btn', { type: 'button', 'data-stufe': 'um', on: { click: () => {
          if (lesekind) A.applyReaderPreset(); else P.setSetting('stage', h.soll);
          LT.ui.toast(`Auf ${ziel} umgestellt`, 2600, { say: false });
          A.weltAngleichen();
          danach();
        } } }, `Auf ${ziel} umstellen`),
      ],
    };
  }
  /** Lernstufe ab Klasse 4, aber die Hilfen für Nichtleser stehen noch auf ihren Startwerten (von Hand umgestellt, bevor die App danach fragte)?
      Was Eltern selbst eingestellt haben (Stempel in settingsT), wird nicht gemeldet; „So lassen“ gilt dauerhaft (settings.lesekindOk). */
  const LESEKIND = ['speechMode', 'showText', 'demoFirst', 'wordIntro', 'previewTap'];
  function lesekindOffen() {
    if (!LT.profiles || P.stageRank() < 2 || P.settings().lesekindOk) return false;
    const pre = LT.profiles.READER_PRESET(), t = P.profile.settingsT || {};
    return LESEKIND.some((k) => P.settings()[k] !== pre[k] && !t[k]);
  }
  function lesekindKarte() {
    const fertig = () => A.showParents('overview');
    return el('div.p-card.p-lesekind', { role: 'status' }, el('h3', '📖 Auch die Lesekind-Einstellungen übernehmen?'),
      el('p', `${LT.profiles.shownName(LT.profiles.active()) || 'Ihr Kind'} spielt auf Lernstufe ${LT.stages.LABEL[P.stage()]}, die Hilfen für Kinder, die noch nicht lesen, sind aber noch an.`),
      el('p', `Empfohlen für Kinder, die selbst lesen: ${lesekindText()}. Lernstufe, Sterne und Sticker bleiben.`),
      el('div.p-row',
        el('button.p-btn.light', { type: 'button', 'data-lesekind': 'lassen', on: { click: () => { P.setSetting('lesekindOk', true); fertig(); } } }, 'So lassen'),
        el('button.p-btn', { type: 'button', 'data-lesekind': 'um', on: { click: () => { A.applyReaderPreset(); LT.ui.toast('Lesekind-Einstellungen übernommen', 2600, { say: false }); fertig(); } } }, 'Übernehmen')));
  }
  /** Nach dem Ändern des Alters (Karte „Kinder“): dieselbe Wahl als Dialog; Escape entscheidet nichts, die Karte im Überblick bleibt. */
  A.stufeFragen = function (danach) {
    const h = stufeHinweis();
    if (!h) return;
    const t = stufeTeile(h, () => { ov.remove(); danach(); });
    const ov = LT.ui.overlay([el('p.ask-text', t.satz), el('p', t.folge), el('div.ask-buttons', ...t.knoepfe)], { className: 'ask.stufe-frage', cancel: () => ov.remove() });
  };

  function renderOverview(body) {
    const prof = P.profile;
    const hinweis = stufeHinweis();
    if (hinweis) {
      const t = stufeTeile(hinweis, () => A.showParents('overview'));
      body.appendChild(el('div.p-card.p-stufe', { role: 'status' }, el('h3', '🎒 Passt die Lernstufe noch?'), el('p', el('b', t.satz)), el('p', t.folge), el('div.p-row', ...t.knoepfe)));
    }
    if (lesekindOffen()) body.appendChild(lesekindKarte());
    if (LT.profilesUI) LT.profilesUI.stufeZeilen(() => A.showParents('overview')).forEach((z) => body.appendChild(z));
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
        kpi(`${(() => { const cat = new Set((LT.stickersFor ? LT.stickersFor() : LT.stickers).map((x) => x.id)); return prof.stickers.filter((id) => cat.has(id)).length; })()}/${(LT.stickersFor ? LT.stickersFor() : LT.stickers).length}`, 'Sticker im Album'),
        kpi(fmtMin(P.todaySeconds()), 'Lernzeit heute'),
        kpi(fmtMin(weekSec), 'Lernzeit 7 Tage'),
        kpi(String(rounds), 'Runden gespielt'),
        kpi(tasks ? Math.round((first / tasks) * 100) + ' %' : '–', 'auf Anhieb richtig')
      )
    );
    if (UL()) body.appendChild(el('div.p-card.p-unlock-overview', el('h3', '🔓 Freigeschaltet'), el('p', unlockStatsText()), el('p.p-muted', 'Ändern unter Einstellungen → Schritt für Schritt.')));
    if (LT.reise && P.stageRank() < 2) body.appendChild(renderReiseCard());
    const maxSec = Math.max(60, ...week.map((w) => w.sec));
    body.appendChild(
      el('div.p-card',
        el('h3', 'Lernzeit der letzten 7 Tage'),
        el('div.p-week', week.map((w) => el('div.col', el('i', { style: { height: Math.round((w.sec / maxSec) * 100) + '%' }, title: fmtMin(w.sec) }), el('span', w.label))))
      )
    );

    // Empfehlungen (Spiele eines Jahrgangs ab Klasse 5 nur, wenn er angezeigt wird oder das Spiel schon gespielt wurde;
    // ab Klasse 4 außerdem keine ausgeblendeten Kita-Spiele, die das Kind nie gespielt hat; gemeinsam üben lassen sich dort nur sichtbare)
    const all = LT.gameOrder.map((id) => LT.games[id]).filter((g) => g.type !== 'free'
      && (LT.gameShown(g.id) || prof.games[g.id] || (!(g.grade >= 5) && P.stageRank() < 2)));
    const practice = all.filter((g) => P.status(g.id) === 'practice' && (P.stageRank() < 2 || LT.gameShown(g)));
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
      const gs = elternSpiele(a.id);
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
    // Spiele ab Klasse 4 zählen nach Fertigkeit: Eltern sehen den Titel, nicht den internen Schlüssel
    const g = LT.games[id];
    const name = (k) => { const s = g && g.grade >= 4 && LT.k4 && LT.k4.skillInfo ? LT.k4.skillInfo(k) : null; return s ? s.title : k; };
    const list = (keys, n = 8) => keys.slice(0, n).map(name).join(', ') + (keys.length > n ? ' …' : '');
    return { sum, learned, due, list, name };
  }

  /**
   * Elternkarte „Dranbleiben“ (docs/konzentration/KONZEPT.md, Abschnitt 5): was in den ruhigen Übungen zu Ende gebracht wurde, je Übung eine Zeile,
   * darunter die Vergleichsrunde mit Schalter. In Worten, ohne Ampel und Gesamtwert; das Kind sieht davon nichts.
   */
  function renderDranbleiben() {
    const F = LT.fokus;
    const spiele = F ? LT.gameOrder.map((id) => LT.games[id]).filter((g) => g && g.ruhig) : [];
    const a = F ? F.auswertung() : null;
    const zeigen = spiele.filter((g) => LT.gameShown(g) || a.spiele[g.id]);
    if (!zeigen.length) return null;
    const card = el('div.p-card.p-dran', { 'data-test': 'dranbleiben' }, el('h3', '🧭 Dranbleiben'));
    card.appendChild(el('p', 'Hier übt Ihr Kind, bei einer Sache zu bleiben. Besser im Spiel heißt noch nicht konzentrierter im Alltag. Schlaf und Bewegung helfen der Aufmerksamkeit nachweislich mit.'));
    card.appendChild(el('div.p-dran-kern', F.saetze(a).map((s) => el('p', s))));
    const liste = el('ul.p-dran-liste');
    zeigen.forEach((g) => {
      const s = a.spiele[g.id], rec = P.profile.games[g.id], teile = [];
      if (s && s.begonnen) teile.push(`${s.beendet} von ${s.begonnen} zu Ende gebracht`);
      if (s && s.laengste) teile.push(`am längsten ${F.minuten(s.laengste)}`);
      if (rec && rec.rounds && !g.ohneQuote) teile.push(`Stufe ${rec.level || 1} von ${g.levels}`);
      const q = s && !g.ohneQuote && s.quote; // Schreibheft: Texte werden nicht bewertet
      liste.appendChild(el('li',
        U.emoji(g.icon),
        el('div', el('b', g.title), el('span', teile.length ? teile.join(' · ') : s ? 'in den letzten 4 Wochen nicht gespielt' : 'noch nicht gespielt'),
          q ? el('span', `Trefferquote auf Stufe ${q.stufe} (${q.runden} Runden): ` + (q.urteil === 'gleich' ? `etwa gleich, um ${Math.round((q.frueher + q.heute) / 2)}\u00a0%` : `${q.urteil === 'mehr' ? 'höher' : 'niedriger'} als am Anfang, ${q.heute} statt ${q.frueher}\u00a0%`)) : null)));
    });
    card.appendChild(liste);
    const v = LT.games[F.VERGLEICH.spiel];
    if (v && zeigen.includes(v)) {
      const box = el('div.p-dran-vergleich');
      const zeichne = () => {
        box.textContent = '';
        box.appendChild(row('Vergleichsrunde', toggle(P.settings().vergleich !== false, (an) => { P.setSetting('vergleich', an); P.save(true); zeichne(); })));
        box.appendChild(el('p', vergleichText()));
      };
      zeichne();
      card.appendChild(box);
      card.appendChild(el('p.p-muted', 'Alle vier Wochen sind zwei Runden „Suchen“ gleich gebaut: gleiche Stufe, neue Bilder, an zwei verschiedenen Tagen, ohne Stufenwechsel. Für Ihr Kind sind es gewöhnliche Runden, Flo sagt nichts dazu. Unterschiede unter 20 Punkten heißen „etwa gleich“, weil einzelne Runden stark schwanken.'));
    }
    if (P.stageRank() < 2) card.appendChild(el('p.p-muted', 'Das Tagesabenteuer schlägt an 2 bis 4 Tagen je Woche eine längere Sache vor. Wissensreise, Lese-Treppe, Punkte verbinden und Nachspuren zählen mit. Ihr Kind darf sie auslassen, die Schatzkiste öffnet sich trotzdem.'));
    else if (LT.gameShown('lese-expedition')) card.appendChild(el('p.p-muted', 'Lese-Expedition und Schreibheft stehen zusammen höchstens zweimal je Woche als eine von zwei Möglichkeiten in den Tagesmissionen, die Lese-Expedition nur, wenn es ungelesene Texte gibt.'));
    card.appendChild(el('p.p-dran-schluss', 'Das ist kein Test und keine Diagnose. Müdigkeit, Uhrzeit und Laune zählen mit.'));
    return card;
  }
  /** Stand der Vergleichsrunde in einem Satz (LT.fokus.zeitpunkte / vergleich). */
  function vergleichText() {
    const F = LT.fokus, V = F.VERGLEICH, l = F.zeitpunkte(), p = l[l.length - 1], v = F.vergleich();
    const monat = (t) => new Date(t).toLocaleDateString('de-DE', { month: 'long', year: new Date(t).getFullYear() === new Date().getFullYear() ? undefined : 'numeric' });
    const datum = (t) => new Date(t).toLocaleDateString('de-DE', { day: 'numeric', month: 'long' });
    const an = P.settings().vergleich !== false;
    const out = [];
    if (v) out.push(`Ähnliche Aufgabe wie ${monat(v.damals.t) === monat(v.jetzt.t) ? 'am ' + datum(v.damals.t) : 'im ' + monat(v.damals.t)} (Stufe ${v.jetzt.lv}): ` + (v.urteil === 'gleich' ? `etwa gleich viel gefunden (Trefferquote damals ${v.damals.q}\u00a0%, zuletzt ${v.jetzt.q}\u00a0%).` : `Trefferquote damals ${v.damals.q}\u00a0%, zuletzt ${v.jetzt.q}\u00a0%. Ob das so bleibt, zeigt erst das nächste Mal.`));
    if (!an) return out.concat('Ausgeschaltet, es kommen keine weiteren Vergleichsrunden.').join(' ');
    if (!p) out.push('Die erste kommt von selbst, sobald Ihr Kind dreimal „Suchen“ zu Ende gespielt hat.');
    else if (p.runden < 2 && Date.now() - p.t <= V.frist * 86400000) out.push('Eine von zwei Runden ist gespielt, die zweite folgt an einem anderen Tag.');
    else if (p.runden === 2) {
      const naechste = p.t + V.abstand * 86400000;
      out.push((v ? '' : `Seit ${datum(p.t)} gibt es einen Ausgangswert (Stufe ${p.lv}). `) + (naechste > Date.now() ? `Die nächste kommt frühestens am ${datum(naechste)}.` : 'Die nächste ist dran, sobald Ihr Kind „Suchen“ spielt.'));
    } else out.push('Die nächste beginnt, sobald Ihr Kind wieder „Suchen“ spielt.');
    return out.join(' ');
  }

  function renderProgress(body) {
    body.appendChild(el('p.p-muted', 'Die Stufe passt sich automatisch an (≥ 80 % auf Anhieb → höher, < 50 % → leichter). Sie können sie hier auch selbst festlegen.'));
    if (P.stageRank() >= 2 && LT.gameShown('kopfrechen-dojo')) body.appendChild(el('p.p-muted', (P.stageRank() >= 3 ? LT.stages.LABEL[P.stage()] : 'Klasse 4') + ': Im Kopfrechen-Dojo passt sich die Schwierigkeit je Fertigkeit von selbst an (drei richtige Aufgaben in Folge → höher, in den ersten Aufgaben sogar zwei Stufen; zwei falsche in Folge → leichter). Fehlaufgaben kommen am nächsten Tag wieder. Die Spielstufe ist der Durchschnitt der Fertigkeiten.'));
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
    const dran = renderDranbleiben();
    if (dran) body.appendChild(dran);
    const heft = LT.k4 && LT.k4.heft && LT.k4.heft.elternkarte ? LT.k4.heft.elternkarte() : null; // eigene Texte des Kindes, nur lesen
    if (heft) body.appendChild(heft);
    // Heute fällige Wiederholungen
    const dueGames = LT.gameOrder.map((id) => LT.games[id])
      .filter((g) => g && P.profile.games[g.id] && P.profile.games[g.id].rounds && (P.stageRank() < 2 || LT.gameShown(g)))
      .map((g) => ({ g, info: itemInfo(g.id) }))
      .filter((x) => x.info && x.info.due.length)
      .sort((a, b) => b.info.due.length - a.info.due.length);
    const dueCard = el('div.p-card', el('h3', '🔁 Heute zum Wiederholen fällig'));
    if (dueGames.length) {
      dueCard.appendChild(el('ul.p-due-list', dueGames.slice(0, 8).map(({ g, info }) => el('li', el('b', `${g.icon} ${g.title}`), ` (${info.due.length}): ${info.list(info.due, 6)}`))));
      if (dueGames.length > 8) dueCard.appendChild(el('p.p-muted', `… und ${dueGames.length - 8} weitere Spiele.`));
      dueCard.appendChild(el('p.p-muted', P.stageRank() >= 2 ? 'Fällige Inhalte kommen beim nächsten Spielen automatisch dran; das Tagesabenteuer zieht solche Spiele vor.' : 'Fällige Inhalte kommen beim nächsten Spielen automatisch dran; Flos Reise schlägt außerdem das Spiel mit den meisten fälligen Inhalten als Tipp vor.'));
    } else dueCard.appendChild(el('p', 'Heute ist nichts fällig.'));
    body.appendChild(dueCard);
    areaGroups().forEach((grp) => {
    if (grp.title) {
      body.appendChild(el('h2.p-group-head', grp.title));
      body.appendChild(el('p.p-muted', grp.grade >= 5
        ? `Schulstoff der Klasse ${grp.grade} (Gymnasium).`
        : grp.grade === 4 ? 'Schulstoff der Klassen 3 und 4 (LehrplanPLUS Bayern).'
        : 'Schulstoff der ersten Klasse (Brücke von der Vorschule bis zum Ende von Klasse 1): Rechenschule, Leseschule, Sachkunde-Schule und Flos Kino mit Erklärfilmen.'));
    }
    grp.areas.forEach((a) => {
      const gs = elternSpiele(a.id);
      if (!gs.length) return;
      const table = el('table.p-table.p-progress', el('tr', el('th', 'Spiel'), el('th', 'Stufe'), el('th', 'Runden'), el('th', 'Auf Anhieb'), el('th', 'Verlauf'), el('th', 'Status')));
      gs.forEach((g) => {
        const rec = P.profile.games[g.id];
        const acc = P.accuracy(g.id);
        const st = !g.ohneQuote ? STATUS[P.status(g.id)] : rec && rec.rounds ? ['grow', 'begonnen'] : STATUS.new; // Schreibheft: weder Quote noch Stufe
        const sel = el('select', { 'aria-label': 'Stufe für ' + g.title, on: { change: (e) => { P.setLevel(g.id, Number(e.target.value)); LT.ui.toast('Stufe gespeichert'); } } });
        for (let i = 1; i <= g.levels; i++) sel.appendChild(el('option', { value: String(i), selected: (rec ? rec.level : 1) === i }, `${i} / ${g.levels}`));
        if (g.type === 'free' || g.adaptive === 'k4' || g.ohneQuote) sel.disabled = true; // Klasse 4: Stufe je Fertigkeit (unten), nicht je Spiel
        const hist = rec ? (rec.history || []).filter((h) => h && typeof h === 'object').slice(-8) : []; // null-sicher (zusammengeführter/importierter Verlauf)
        const spark = el('div', { style: { display: 'flex', gap: '2px', alignItems: 'flex-end', height: '24px' } },
          (g.ohneQuote ? [] : hist).map((h) => el('i', { title: h.score == null ? 'frei' : Math.round(h.score * 100) + ' % (Stufe ' + h.level + ')', style: { width: '7px', height: Math.max(3, Math.round((h.score == null ? 0.5 : h.score) * 24)) + 'px', background: h.score == null ? '#c7cbe0' : h.score >= 0.8 ? '#22b26b' : h.score >= 0.5 ? '#ffc533' : '#ff8a80', borderRadius: '2px', display: 'block' } }))
        );
        table.appendChild(
          el('tr',
            el('td', `${g.icon} ${g.title}`),
            el('td', g.ohneQuote ? '–' : sel),
            el('td', String(rec ? rec.rounds : 0)),
            el('td', acc == null || g.ohneQuote ? '–' : Math.round(acc * 100) + ' %'),
            el('td', spark),
            el('td', el('span.p-badge.' + st[0], st[1]))
          )
        );
        if (g.adaptive === 'k4' && LT.k4 && LT.k4.dojo && g.skillKeys) {
          table.appendChild(el('tr.p-items-row', el('td', { colSpan: 6 }, el('div.p-items', g.skillKeys.map((k) => {
            const sk = LT.k4.get(k), def = (LT.k4.skillInfo && LT.k4.skillInfo(k)) || { icon: '📘', title: String(k) };
            return el('span', el('b', `${def.icon} ${def.title}: `), `Stufe ${LT.k4.level(k)} von 8` + (sk.n ? ` (${sk.n} ${sk.n === 1 ? 'Aufgabe' : 'Aufgaben'}, ${Math.round((100 * sk.ok) / sk.n)} % auf Anhieb)` : ', noch nicht gespielt'));
          })))));
        }
        const info = rec && rec.rounds ? itemInfo(g.id) : null;
        if (info) {
          table.appendChild(
            el('tr.p-items-row',
              el('td', { colSpan: 6 },
                el('div.p-items',
                  el('span', el('b', '✅ sicher: '), info.learned.length ? `${info.learned.length} (${info.list(info.learned)})` : '–'),
                  el('span', el('b', '🔁 fällig: '), info.due.length ? `${info.due.length} (${info.list(info.due)})` : '–'),
                  info.sum.tricky.length ? el('span', el('b', '🎯 übt gerade: '), info.sum.tricky.map(info.name).join(', ')) : null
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

  /** „🦊 Mia“ bei mehreren Kindern (für Rückfragen), sonst leer. */
  const kidTag = () => (LT.profilesUI ? LT.profilesUI.activeTag() : '');
  /** „ von 🦊 Mia“ für Rückfragen bei mehreren Kindern, sonst leer. */
  const kidOf = () => (kidTag() ? ' von ' + kidTag() : '');

  function renderSettings(body) {
    const s = P.settings();
    if (LT.profilesUI) body.appendChild(LT.profilesUI.renderCard(() => A.showParents('settings')));
    const kindTitle = el('h3', { 'data-kid-title': '1' }, LT.profilesUI ? LT.profilesUI.titleText() : 'Kind');
    const card = el('div.p-card', kindTitle);
    const nameInput = el('input', { type: 'text', value: P.profile.name || '', placeholder: 'z. B. Max', maxLength: 20, 'data-active-name': '1' });
    nameInput.addEventListener('change', () => {
      P.profile.name = nameInput.value.trim();
      P.save(true);
      if (LT.profiles) LT.profiles.renameActive(P.profile.name); // Liste der Kinder (nur bei mehreren); Überschrift und Namensfelder gleichen sich über lt:profiles an
      LT.ui.toast('Name gespeichert');
    });
    card.appendChild(row('Name (wird vorgelesen)', nameInput));
    card.appendChild(row('Name beim Loben verwenden', toggle(s.praiseName, (v) => P.setSetting('praiseName', v))));
    card.appendChild(row('Erste Aufgabe vormachen', toggle(s.demoFirst !== false, (v) => P.setSetting('demoFirst', v))));
    card.appendChild(el('p.p-muted', 'Spielt Ihr Kind ein Spiel zum allerersten Mal, zeigt Flo die erste Aufgabe einmal vor („Schau, ich zeige es dir einmal.“) und tippt die richtige Antwort selbst an. Diese Aufgabe zählt nicht; danach spielt Ihr Kind die ganze Runde.'));
    card.appendChild(row('Neue Wörter vorstellen', toggle(s.wordIntro !== false, (v) => P.setSetting('wordIntro', v))));
    card.appendChild(el('p.p-muted', 'Bevor ein Bildwort zum ersten Mal abgefragt wird, stellt Flo es einmal vor („Das ist der Hund.“) – mit großem Bild und Sprache, ganz ohne Lesen. Danach kommt das Wort nicht noch einmal als Vorstellung. Die Einführung zählt nicht für Sterne. Das gilt in allen Sprachspielen. Dabei sind in einer Aufgabe nie mehr als drei neue Bilder, und die richtige Antwort ist nie das einzige neue.'));
    body.appendChild(card);

    const stage = el('div.p-card', el('h3', '🎒 Lernstufe'));
    const stageSel = el('select', { 'aria-label': 'Lernstufe' });
    const STAGE_OPTION = { vorschule: 'Vorschule (Kita)', klasse1: 'Klasse 1 (Schulkind)', klasse4: 'Klasse 4 (Lesekind, 9–12 Jahre)', klasse5: 'Klasse 5 (Gymnasium: Mathe, Deutsch, Englisch)' };
    const curStage = P.stage();
    // Angeboten werden nur LT.stages.SELECTABLE; eine höhere Stufe (von einem neueren Gerät) steht als zusätzlicher Eintrag da, damit die Auswahl nichts Falsches zeigt
    const offered = LT.stages.SELECTABLE.indexOf(curStage) >= 0 ? LT.stages.SELECTABLE : LT.stages.SELECTABLE.concat(curStage);
    offered.forEach((v) => stageSel.appendChild(el('option', { value: v, selected: curStage === v }, STAGE_OPTION[v] || LT.stages.LABEL[v])));
    stageSel.addEventListener('change', () => {
      const before = P.stage();
      P.setSetting('stage', stageSel.value);
      P.save(true);
      LT.ui.toast('Lernstufe gespeichert');
      if (before !== P.stage()) A.weltAngleichen(); // andere Stufe, andere Inseln
      A.showParents('settings');
      // Erst jetzt Klasse 4 oder höher: Die Hilfen für Nichtleser blieben sonst unbemerkt an (alles wird vorgelesen, Inseln öffnen erst beim zweiten Tipp)
      const pre = LT.profiles ? LT.profiles.READER_PRESET() : {};
      if (P.stageRank(before) < 2 && P.stageRank() >= 2 && LESEKIND.some((k) => k in pre && P.settings()[k] !== pre[k])) {
        LT.ui.ask('Auch die Lesekind-Einstellungen' + kidOf().replace(' von ', ' für ') + ' übernehmen? Empfohlen für Kinder, die selbst lesen: ' + lesekindText() + '.', { yes: 'Übernehmen', no: 'Nur die Lernstufe' }).then((ok) => {
          if (!ok) { P.setSetting('lesekindOk', true); return; } // entschieden: im Überblick nicht noch einmal fragen
          A.applyReaderPreset();
          LT.ui.toast('Lesekind-Einstellungen übernommen', 2600, { say: false });
          A.showParents('settings');
        });
      }
    });
    stage.appendChild(row('Lernstufe', stageSel));
    if (P.stageRank() >= 3) {
      stage.appendChild(row('Frühere Jahrgänge zum Wiederholen zeigen', toggle(!!s.showEarlier, (v) => {
        P.setSetting('showEarlier', v);
        P.save(true);
        LT.ui.toast(v ? 'Frühere Jahrgänge werden gezeigt' : 'Frühere Jahrgänge sind ausgeblendet');
        A.weltAngleichen();
        A.showParents('settings');
      })));
    }
    const p1 = LT.reise && LT.reise.part1Done ? LT.reise.part1Done() : false;
    stage.appendChild(el('p', el('b', 'Schul-Bereich: '), schoolUnlocked()
      ? (P.stageRank() >= 1 ? 'freigeschaltet (Lernstufe „Klasse 1“ oder höher).' : 'freigeschaltet, weil Ihr Kind Flos Reise Teil 1 geschafft hat.')
      : 'noch nicht freigeschaltet.'));
    stage.appendChild(el('p.p-muted', '„Vorschule“ (Standard): Flos Reise startet mit Teil 1; die Kita-Inseln tauchen Schritt für Schritt auf, sobald Ihr Kind sie auf der Reise kennenlernt. Die Schul-Inseln (Rechenschule, Leseschule, Sachkunde-Schule, Flos Kino) kommen erst mit Teil 2. „Klasse 1“: Alle Spiele der Kita-Inseln sind sofort frei, Flos Reise Teil 2 „Schulabenteuer“ ist freigeschaltet und der Reise-Knopf öffnet direkt Teil 2; die Schul-Inseln erscheinen mit dem Kapitel „Erster Schultag“.' + (p1 ? '' : ' Sobald Ihr Kind Flos Reise Teil 1 geschafft hat, wird Teil 2 auch ohne diese Einstellung automatisch freigeschaltet.')));
    stage.appendChild(el('p.p-muted', '„Klasse 4“ (für Lesekinder, Alter 9 bis 12): Die Kita- und Klasse-1-Inseln und Flos Reise sind ausgeblendet. Es erscheinen die Klasse-4-Inseln (Mathe-Arena …) und die Malwerkstatt; alle Aufgaben stehen als Text auf dem Schirm, und die Schwierigkeit passt sich Fertigkeit für Fertigkeit automatisch dem Können Ihres Kindes an. Mit den Lesekind-Einstellungen wird außerdem nur auf Tipp vorgelesen, und die Hilfen für Kleinere (Vormachen, Wort-Einführung, Zwei-Tipp-Vorschau) entfallen: Beim Umstellen fragt die App danach, später geht es mit dem Knopf „Auf Lesekind-Einstellungen umstellen“ in der Karte „Lesen und Vorlesen“.'));
    stage.appendChild(el('p.p-muted', '„Klasse 5“ (Gymnasium in Bayern): Bisher gibt es Mathematik, Deutsch und Englisch. Auf der Insel „Mathe-Sternwarte“ stehen „Zahlen und Zahlenstrahl“, „Plus und Minus“ und „Größen-Markt 5“, in der „Deutsch-Bibliothek“ stehen „Wortarten-Sortierer“, „Satzglied-Werkstatt“, „Rechtschreib-Detektiv 5“ und „Zeichen-Setzer“, im „English Garden“ stehen „Words“, „Grammar Workshop“ und „Time Machine 5“. Die Tagesmissionen wechseln zwischen den drei Fächern, und das Tagesabenteuer enthält jeden Tag aus jedem Fach ein Spiel; die Tüftler-Insel und die Malwerkstatt bleiben. Die Klasse-4-Inseln sind ausgeblendet, bis Sie „Frühere Jahrgänge zum Wiederholen zeigen“ einschalten (empfohlen, solange die Sachfächer der Klasse 5 fehlen). Vorgelesen wird nur auf Tipp, mit der Stimme des Geräts; ohne deutsche Gerätestimme wird aus dem Diktat ein Abschreiben aus dem Gedächtnis. Englisch liest nur eine englische Gerätestimme vor; fehlt sie, fehlt der Knopf „Anhören“, und alle Aufgaben bleiben lösbar. Sterne, Sticker und Lernstände bleiben, und Sie können jederzeit zu Klasse 4 zurück.'));
    if (LT.stages.SELECTABLE.indexOf(curStage) < 0) stage.appendChild(el('p.p-muted', `„${LT.stages.LABEL[curStage]}“ lässt sich in diesem App-Stand noch nicht auswählen; die Einstellung stammt von einem Gerät oder einer Sicherung mit neuerem Stand. Gibt es hier noch keine eigenen Inhalte für diese Klasse, sieht Ihr Kind die der höchsten Klasse darunter, für die es welche gibt. Wählen Sie eine andere Stufe, kann „${LT.stages.LABEL[curStage]}“ auf diesem Gerät nicht wieder eingestellt werden.`));
    body.appendChild(stage);
    body.appendChild(renderReaderCard(s));

    body.appendChild(renderUnlockCard(s));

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
    // Hörprobe: zeigt, ob der Ton am Gerät ankommt (Stummschalter, Lautstärke, Kopfhörer) und in welchem Zustand die App ist
    const tonLine = el('p.p-muted.p-ton', { 'aria-live': 'polite', style: 'font-size:13px;margin:4px 0 8px' }, 'Spielt vier helle Töne und danach zwei tiefe Pieptöne.');
    const tonBtn = el('button.p-btn.light', { type: 'button', on: { click: () => {
      if (!LT.sfx.enabled) { tonLine.textContent = 'Die Geräusche sind ausgeschaltet (Schalter „Geräusche“ darüber).'; return; }
      tonBtn.disabled = true;
      tonLine.textContent = 'Erst vier helle Töne, dann zwei tiefe Pieptöne …';
      LT.sfx.hoerprobe().then(({ zustand, kanalFehlt }) => {
        tonBtn.disabled = false;
        tonLine.textContent = (kanalFehlt ? 'Achtung: Im Lautlos-Modus bleibt die Lernwelt auf diesem Gerät stumm. ' : '') + 'Nichts gehört? Lautstärke hochdrehen, Bluetooth-Kopfhörer trennen, Lautlos-Modus ausschalten. Für die Fehlersuche: ' + zustand;
      });
    } } }, '🔊 Ton testen');
    voice.appendChild(row('Hörprobe', tonBtn));
    voice.appendChild(tonLine);
    voice.appendChild(row('Text in Sprechblase zeigen', toggle(s.showText, (v) => P.setSetting('showText', v))));
    if (natural) voice.appendChild(el('p.p-muted', `Flos Stimme wurde vorab mit dem neuronalen Sprachmodell ${(V.info && V.info.model) || 'Pocket TTS'} aufgenommen (${(V.info && V.info.count) || 'tausende'} Sätze) und funktioniert auch ohne Internet. Das Sprechtempo gilt nur für Gerätestimmen. Sätze ohne Aufnahme liest die Gerätestimme vor.`));
    voice.appendChild(el('p.p-muted', 'Tipp für Gerätestimmen: Die natürlichsten bieten meist Microsoft Edge („Katja Online“, „Seraphina“) und Google Chrome („Google Deutsch“). Auf iPad/iPhone: Einstellungen → Bedienungshilfen → Gesprochene Inhalte → Stimmen → Deutsch → „Anna (Erweitert)“ laden.'));
    body.appendChild(voice);

    const time = el('div.p-card', el('h3', 'Bildschirmzeit'));
    time.appendChild(row('Bewegungspause nach', select([[0, 'aus'], [10, '10 Minuten'], [15, '15 Minuten'], [20, '20 Minuten'], [30, '30 Minuten']], s.breakMinutes, (v) => P.setSetting('breakMinutes', v))));
    time.appendChild(row('Tageslimit', select([[0, 'kein Limit'], [15, '15 Minuten'], [20, '20 Minuten'], [30, '30 Minuten'], [45, '45 Minuten'], [60, '60 Minuten'], [90, '90 Minuten']], s.dailyLimit, (v) => { P.setSetting('dailyLimit', v); A.showParents('settings'); })));
    time.appendChild(renderTodayTime(() => A.showParents('settings')));
    time.appendChild(el('p.p-muted', 'Empfehlung für 5–6-Jährige: kurze Einheiten von 10–20 Minuten, am besten gemeinsam mit einem Erwachsenen, und insgesamt höchstens 30–60 Minuten Bildschirmzeit pro Tag; Lesekinder (Klasse 4): 45 Minuten pro Tag. Ist das Limit erreicht, bleibt die Lernwelt für heute zu; Eltern schalten mit dem Elternpasswort mehr Zeit frei (+15/+30/+60 Minuten oder für heute unbegrenzt). Ab fünf Minuten Rest erscheint ein ruhiger Hinweis.'));
    body.appendChild(time);

    body.appendChild(renderGraphicsCard(s));

    const data = el('div.p-card', el('h3', 'Daten'));
    const cloudOn = !!(LT.cloud && LT.cloud.available());
    data.appendChild(el('p.p-muted', LT.store.persistent ? (LT.profiles && LT.profiles.count() > 1 ? 'Sicherung, Laden und Zurücksetzen gelten nur für ' + LT.profiles.label(LT.profiles.active()) + ' (das Kind, das gerade spielt). ' : '') + 'Alle Daten (Sterne, Sticker, Stufen, Reise, Forscherbuch, Einstellungen) werden im Browser dieses Geräts gespeichert und zusätzlich doppelt gesichert.' + (cloudOn ? ' Weil die Lernwelt hier als Artefakt in einem Konto läuft, wird der Spielstand außerdem privat in diesem Konto gesichert (nur die angemeldete Person kann ihn lesen).' : ' Es wird nichts ins Internet übertragen.') + ' Tipp: Ab und zu „Fortschritt sichern“ tippen – dann lässt sich alles jederzeit wiederherstellen.' : 'Achtung: Dieser Browser erlaubt keine dauerhafte Speicherung – der Fortschritt geht beim Schließen verloren.'));
    if (cloudOn) data.appendChild(renderCloudRow());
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
      fileIn.value = ''; // dieselbe Datei darf später noch einmal gewählt werden
      const Pr = LT.profiles;
      let parsed = null;
      try {
        const text = await f.text();
        if (Pr) parsed = Pr.parseBackup(text); else { P.importJSON(text); LT.ui.toast('Fortschritt geladen'); A.showParents('settings'); return; }
      } catch (e) {
        LT.ui.ask('Die Datei konnte nicht gelesen werden.', { yes: 'OK', no: null });
        return;
      }
      // Mehrere Kinder: Rückfrage mit Name und Tier; Warnung, wenn die Datei erkennbar zu einem anderen Kind gehört
      const owner = Pr.backupOwner(parsed, f.name);
      const who = kidTag();
      if (owner || who) {
        const ok = await LT.ui.ask(owner
          ? 'Achtung: Diese Datei gehört vermutlich zu ' + (owner.avatar ? owner.avatar + ' ' : '') + owner.name + ', aktuell spielt aber ' + who + '. Trotzdem in den Spielstand von ' + who + ' laden? Der jetzige Stand von ' + who + ' wird ersetzt.'
          : 'Die Sicherung „' + f.name + '“ in den Spielstand von ' + who + ' laden? Der jetzige Stand von ' + who + ' wird ersetzt.', { yes: owner ? 'Trotzdem laden' : 'Sicherung laden', danger: !!owner });
        if (!ok) return;
      }
      const weg = Pr.heftErsetzt(parsed); // Texte eines anderen Kindes ersetzen das Schreibheft: eigens fragen, vorher sichern lassen
      if (weg && !(await heftErsetzen(weg, !!LT.merge.texteZahl(parsed.keys.texte)))) return;
      try {
        Pr.applyBackup(parsed);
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
          const texte = LT.profiles ? LT.profiles.heftZahl() : 0;
          LT.ui.ask('Wirklich den gesamten Fortschritt (Sterne, Sticker, Stufen' + (texte ? ' und auch ' + (texte === 1 ? 'den Text' : 'alle ' + texte + ' Texte') + ' im Schreibheft' : '') + ')' + kidOf() + ' löschen?', { yes: 'Alles löschen', danger: true }).then((ok) => { if (ok) {
            P.reset();
            ['texte', 'texteEntwurf'].forEach((k) => LT.store.remove(k)); // Schreibheft: erst nach P.reset, andere Tabs schreiben dann nichts mehr zurück
            if (LT.store.flush) LT.store.flush();
            if (LT.reise) LT.reise.reset();
            if (LT.cloud && LT.cloud.resetRemote) LT.cloud.resetRemote(); // gilt auch fürs Konto (Kopie bleibt als Sicherheitskopie)
            LT.ui.toast('Alles zurückgesetzt');
            A.showParents('settings');
          } });
        } } }, '🗑 Alles zurücksetzen')
      )
    );
    body.appendChild(data);
  }
  /** Lesemodus (Vorlesen) und der Knopf „Auf Lesekind-Einstellungen umstellen“ (Bestandsprofile). */
  function renderReaderCard(s) {
    const card = el('div.p-card.p-reader', el('h3', '📖 Lesen und Vorlesen'));
    const sel = el('select', { 'aria-label': 'Vorlesen' });
    [['auto', 'Flo liest alles von selbst vor (Nichtleser)'], ['tap', 'Nur auf Tipp (Flo oder 🔊 antippen)'], ['off', 'Nie vorlesen']]
      .filter(([v]) => v !== 'auto' || P.stageRank() < 3) // ab Klasse 5 liest das Kind selbst (P.speechMode)
      .forEach(([v, l]) => sel.appendChild(el('option', { value: v, selected: P.speechMode() === v }, l)));
    sel.addEventListener('change', () => { P.setSetting('speechMode', sel.value); P.save(true); LT.ui.toast('Gespeichert'); });
    card.appendChild(row('Vorlesen', sel));
    card.appendChild(el('p.p-muted', '„Nur auf Tipp“ ist für Kinder, die selbst lesen: Aufgaben stehen immer als Text auf dem Schirm, Flo (Tipp auf den Fuchs) und der 🔊-Knopf lesen sie auf Wunsch vor, sonst bleibt es still und es gibt keine Sprechpausen. Texte ohne Aufnahme liest die Stimme des Geräts (auf iPad/iPhone nach dem ersten Tipp).'));
    const btn = el('button.p-btn.light.p-reader-btn', { type: 'button', on: { click: () => {
      const keeps = P.stageRank() >= 3 ? `${LT.stages.LABEL[P.stage()]} (bleibt)` : 'Klasse 4';
      LT.ui.ask('Die Einstellungen' + kidOf() + ' auf „Lesekind“ umstellen? Lernstufe ' + keeps + ', ' + lesekindText() + '. Der Spielstand (Sterne, Sticker, Stufen) bleibt unverändert.', { yes: 'Umstellen' }).then((ok) => {
        if (!ok) return;
        A.applyReaderPreset();
        LT.ui.toast('Auf Lesekind-Einstellungen umgestellt', 2600, { say: false });
        A.weltAngleichen();
        A.showParents('settings');
      });
    } } }, 'Auf Lesekind-Einstellungen umstellen');
    card.appendChild(el('div.p-row', btn));
    return card;
  }
  /** Preset des Lesekindes (Pr.READER_PRESET) auf das spielende Kind anwenden: still, ohne Sammelfeier; Spielstand bleibt. */
  A.applyReaderPreset = function () {
    const pre = LT.profiles ? LT.profiles.READER_PRESET() : { stage: 'klasse4', breakMinutes: 30, dailyLimit: 45, speechMode: 'tap', showText: true, demoFirst: false, wordIntro: false, previewTap: false };
    if (P.stageRank() > P.stageRank(pre.stage)) delete pre.stage; // ein höherer Jahrgang (ab Klasse 5) bleibt
    P.batch(() => Object.keys(pre).forEach((k) => P.setSetting(k, pre[k])));
    if (LT.unlock && LT.unlock.settleSilently) LT.unlock.settleSilently(); // unlockVersion löschen und still neu rechnen: keine Feier
    P.save(true);
  };
  /** „Heute mehr Zeit“ im Elternbereich: Stand und Knöpfe (dieselbe Freischaltung wie am Zeitlimit-Bildschirm). */
  function renderTodayTime(rerender) {
    const s = P.settings();
    const box = el('div.p-today-time');
    const rem = A.remainingSeconds();
    box.appendChild(el('p', el('b', 'Heute: '), `${Math.round(P.todaySeconds() / 60)} Minuten gespielt`, s.dailyLimit
      ? (unlimitedToday() ? ' · heute ohne Zeitlimit' : ` von ${s.dailyLimit + extraToday()} Minuten${extraToday() ? ` (davon ${extraToday()} extra freigeschaltet)` : ''}${rem > 0 ? `, noch ${Math.ceil(rem / 60)} Minuten` : ', das Limit ist erreicht'}`) : ' · kein Tageslimit'));
    const grant = (v, label) => el('button.p-btn.light', { type: 'button', on: { click: () => { A.grantTime(v); LT.ui.toast(v === 'unlimited' ? 'Heute ohne Zeitlimit' : label + ' freigeschaltet', 2200, { say: false }); rerender(); } } }, label);
    box.appendChild(el('div.p-row.p-grant', grant(15, '+15 Min.'), grant(30, '+30 Min.'), grant(60, '+60 Min.'), grant('unlimited', 'Heute unbegrenzt')));
    return box;
  }
  /** Konto-Sicherung im Elternbereich: Statuszeile + „Jetzt sichern“ / „Aus dem Konto laden“ (nur Erwachsene sehen das). */
  function renderCloudRow() {
    const line = el('p.p-cloud-status', { role: 'status', 'aria-live': 'polite' });
    const draw = () => {
      const st = LT.cloud.status();
      line.textContent = st.icon + ' ' + st.text;
      line.dataset.phase = st.phase;
    };
    draw();
    const onStatus = () => { if (!line.isConnected) window.removeEventListener('lt:cloud', onStatus); else draw(); };
    window.addEventListener('lt:cloud', onStatus);
    const busy = (btn, fn) => {
      btn.disabled = true;
      Promise.resolve(fn()).catch(() => {}).then(() => { btn.disabled = false; draw(); });
    };
    const saveBtn = el('button.p-btn.light', { on: { click: () => busy(saveBtn, async () => {
      const st = await LT.cloud.saveNow();
      LT.ui.toast(st.phase === 'ok' ? '☁️ Im Konto gesichert' : st.icon + ' ' + st.text);
    }) } }, '☁️ Jetzt sichern');
    const loadBtn = el('button.p-btn.light', { on: { click: () => {
      LT.ui.ask('Den im Konto gesicherten Spielstand' + kidOf() + ' laden? Der Stand' + kidOf() + ' auf diesem Gerät wird ersetzt (vorher wird er als Sicherheitskopie im Konto abgelegt).', { yes: 'Aus dem Konto laden' }).then((ok) => {
        if (!ok) return;
        busy(loadBtn, async () => {
          const r = await LT.cloud.loadNow();
          if (r.result === 'none') LT.ui.toast('Im Konto ist noch nichts gesichert');
          else if (r.result === 'imported') LT.ui.toast('☁️ Spielstand geladen');
          else LT.ui.toast(r.status.icon + ' ' + r.status.text);
        });
      });
    } } }, '☁️ Aus dem Konto laden');
    // Sicherheitskopie wiederherstellen: bis zu 10 Kopien (Uhrzeit + Sterne), nur Eltern; Bestätigung; der aktuelle Stand wird vorher selbst als Kopie gesichert
    const restoreBtn = el('button.p-btn.light', { on: { click: () => busy(restoreBtn, async () => {
      let list;
      try { list = await LT.cloud.listBackups(); } catch (e) { list = null; }
      if (!list) { LT.ui.toast('Die Sicherheitskopien konnten gerade nicht gelesen werden'); return; }
      if (!list.length) { LT.ui.toast('Im Konto gibt es noch keine Sicherheitskopie'); return; }
      const fmt = (ms) => new Date(ms).toLocaleString('de-DE', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) + ' Uhr';
      const chosen = await new Promise((resolve) => {
        const finish = (v) => { ov.remove(); resolve(v); };
        const rows = list.map((b) => el('button.p-btn.light.p-backup', { on: { click: () => finish(b) } },
          fmt(b.at) + ' – ' + (b.stars == null ? '? Sterne' : b.stars + (b.stars === 1 ? ' Stern' : ' Sterne')) + (b.kind === 'server' ? ' (früherer Konto-Stand)' : ' (früherer Stand dieses Geräts)')));
        const ov = LT.ui.overlay([
          el('p.ask-text', 'Welche Sicherheitskopie soll wiederhergestellt werden?'),
          el('div.ask-buttons.p-backups', ...rows),
          el('div.ask-buttons.p-backup-cancel', el('button.p-btn.light', { on: { click: () => finish(null) } }, 'Abbrechen'))
        ], { className: 'ask', cancel: () => finish(null) });
      });
      if (!chosen) return;
      const ok = await LT.ui.ask('Den Stand' + kidOf() + ' vom ' + fmt(chosen.at) + (chosen.stars == null ? '' : ' (' + chosen.stars + ' Sterne)') + ' wiederherstellen? Der jetzige Stand wird vorher als neue Sicherheitskopie im Konto abgelegt.', { yes: 'Wiederherstellen' });
      if (!ok) return;
      const r = await LT.cloud.restoreBackup(chosen.id);
      LT.ui.toast(r.result === 'imported' ? '☁️ Sicherheitskopie wiederhergestellt' : r.status.icon + ' ' + r.status.text);
    }) } }, '🕘 Sicherheitskopie wiederherstellen');
    return el('div.p-cloud', line, el('div.p-row', saveBtn, loadBtn), el('div.p-row', restoreBtn));
  }
  /** Freischalt-Stand für Erwachsene: „17 von 80 Spielen, 7 von 11 Inseln“ */
  function unlockStatsText() {
    const u = UL();
    if (!u || !u.stats) return '';
    const st = u.stats();
    return `${st.games} von ${st.gamesTotal} Spielen, ${st.islands} von ${st.islandsTotal} Inseln freigeschaltet`;
  }
  /** Einstellungen „Schritt für Schritt“: alles freischalten, Zwei-Tipp-Vorschau, Stand */
  function renderUnlockCard(s) {
    const card = el('div.p-card.p-unlock', el('h3', '🔓 Schritt für Schritt'));
    const stat = el('p.p-unlock-stats', el('b', 'Stand: '), unlockStatsText());
    card.appendChild(stat);
    card.appendChild(row('Alles freischalten (mit 🌱-Hinweisen)', toggle(!!s.unlockAll, (v) => {
      P.setSetting('unlockAll', v); // ruft LT.unlock.refresh() selbst auf
      P.save(true);
      LT.ui.toast(v ? 'Alles freigeschaltet' : 'Schritt für Schritt');
      stat.replaceChildren(el('b', 'Stand: '), unlockStatsText());
    })));
    card.appendChild(row('Erst vorlesen, dann starten (zweimal tippen)', toggle(s.previewTap !== false, (v) => { P.setSetting('previewTap', v); P.save(true); LT.ui.toast('Gespeichert'); })));
    card.appendChild(el('p.p-muted', 'Ihr Kind sieht nur, was es schon kennengelernt hat: Ein Spiel wird frei, sobald es einmal gespielt wurde – meist auf seiner Station auf Flos Reise, wo Flo es vormacht. Eine Insel taucht auf, wenn ihr erstes Spiel frei ist; die nächste liegt als Nebelinsel davor. Freigeschaltetes bleibt immer frei. Mit „Alles freischalten“ sind alle Inseln und Spiele sofort offen; Spiele, für die noch Grundlagen fehlen, tragen dann wieder ein 🌱.'));
    card.appendChild(el('p.p-muted', '„Zweimal tippen“: Beim ersten Tippen auf eine Insel, ein Spiel oder einen Film sagt Flo, was es ist; erst das zweite Tippen startet. So kann Ihr Kind ohne Lesen auswählen. Flo und Flos Reise starten immer mit einem Tippen, Antworten im Spiel ebenso.'));
    return card;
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

  /** Rückfrage vor dem Laden einer Datei von einem anderen Kind, wenn dabei n Texte verloren gingen. → true: laden */
  async function heftErsetzen(n, neue) {
    const was = n === 1 ? 'Im Schreibheft dieses Kindes steht 1 Text. Er wird ' : 'Im Schreibheft dieses Kindes stehen ' + n + ' Texte. Sie werden ';
    return new Promise((resolve) => {
      const zu = (v) => { ov.remove(); resolve(v); };
      const ov = LT.ui.overlay([
        el('p.ask-text', was + (neue ? 'durch die Texte aus der Datei ersetzt.' : 'gelöscht, die Datei enthält keine Texte.') + ' „Vorher sichern“ legt eine Datei mit dem jetzigen Stand an.'),
        el('div.ask-buttons',
          el('button.p-btn.light', { type: 'button', on: { click: () => zu(false) } }, 'Abbrechen'),
          el('button.p-btn.light', { type: 'button', 'data-heft-sichern': '1', on: { click: exportData } }, '⬇ Vorher sichern'),
          el('button.p-btn.danger', { type: 'button', 'data-heft-ersetzen': '1', on: { click: () => zu(true) } }, 'Texte ersetzen')),
      ], { className: 'ask', cancel: () => zu(false) });
    });
  }
  function exportData() {
    const Pr = LT.profiles;
    // Mit Texten im Schreibheft der komplette Stand, denn im Profil allein stehen sie nicht; sonst wie bisher nur das Profil
    const blob = new Blob([(Pr && Pr.heftZahl() && Pr.exportFull(Pr.activeId())) || P.exportJSON()], { type: 'application/json' });
    const who = Pr && Pr.count() > 1 ? '-' + (Pr.label(Pr.active()).toLowerCase().replace(/[^a-z0-9äöüß]+/g, '-').replace(/^-|-$/g, '') || Pr.activeId()) : '';
    const a = el('a', { href: URL.createObjectURL(blob), download: `lernwelt-fortschritt${who}-${U.today()}.json` });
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
      const gs = elternSpiele(a.id);
      if (!gs.length) return;
      const card = el('div.p-card', el('h3', `${a.icon} ${a.title}`), el('p', LT.areaText(a, 'parent')));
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

  /* ------------------------------------------------------------------
     Tab „Lesen lernen“ (Sofortpaket AP-S, docs/LESEN-LERNEN-KONZEPT.md 6.3 und Abschnitt 8)
     Zum LESEN für Erwachsene, nichts wird vorgelesen. Die Seite zeigt den Stand der Lese-Treppe, speichert selbst aber nichts außer den Einstellungen:
     der Zustand der Lesekarten (Karte, GROSS/wie im Buch, Ton) lebt nur in dieser Sitzung.
     Texte: js/data/lesen-daten.js (LT.lesenDaten).
     ------------------------------------------------------------------ */
  const lesenUi = { i: 0, upper: true, sound: false, fit: null, hoer: false, stufe: '' }; // stufe: Kennung der Lese-Treppe (AP6); '' = noch nicht gewählt, dann die angezeigte Stufe des Kindes

  /**
   * Einstellungen der Lese-Treppe im Elternbereich (Karte „Flos Lese-Treppe für Ihr Kind“): eine Auswahlliste je Eintrag, gespeichert über die Profil-Einstellungen
   * (P.setSetting, wandert mit dem Konto). Weitere Felder werden hier als weiterer Eintrag ergänzt (derzeit nur Schrift).
   * Eintrag: { key (Schlüssel in settings), label, aktuell() → gültiger Wert, optionen: [[wert, text]] (oder Funktion → Liste), hilfe (Satz darunter, Text oder Funktion → Text) }
   */
  const lesenEinstellungen = [
    {
      key: 'lesenSchrift',
      label: 'Schrift',
      aktuell: () => { const K = LT.leseTreppe && LT.leseTreppe.kern; const e = K ? K.schriftEinst(LT.schrift.lesen((P.settings() || {}).lesenSchrift)) : 'gross'; return e; },
      // In Vorschule und Klasse 1 wirkt nur „gross“ (LT.schrift.lesen): „Automatisch“ wird dort gar nicht erst angeboten
      optionen: () => (LT.schrift.nurGross() ? [['gross', 'Nur Großbuchstaben (Standard)']] : [['gross', 'Nur Großbuchstaben (Standard)'], ['auto', 'Automatisch: auch kleine Buchstaben']]),
      hilfe: () => (LT.schrift.nurGross()
        ? 'In Vorschule und Klasse 1 sieht Ihr Kind überall nur Großbuchstaben in Druckschrift, auch in der Lese-Treppe und auf den Lesekarten (MA, OMA, LAMA). Ab Klasse 4 sind alle Texte normal geschrieben.'
        : '„Automatisch“ nimmt in der Lese-Treppe kleine Buchstaben wie in der Fibel dazu, zuerst „Ma“, dann „ma“.'),
    },
  ];
  /**
   * Stand zur nächsten Stufe in einfacher Sprache (Kern: K.elternStand, K.elternText): was in den letzten ersten Antworten richtig war, was noch fehlt und
   * nach vielen Sitzungen ohne Aufstieg der Rat, selbst zuzuhören. Nur lesen, nichts speichern. Ohne Kern kein Block.
   */
  function lesenStandZeilen() {
    const K = LT.leseTreppe && LT.leseTreppe.kern;
    if (!K || !K.elternStand) return [];
    const stufen = LT.leseTreppe.lesekarten && LT.leseTreppe.lesekarten.stufenName;
    let x = null;
    const alt = K.freigabe;
    try {
      // mit derselben Freigabe wie im Spiel (Hörprobe): verlangt werden nur Buchstaben, die allein spielbar sind
      const UIk = LT.leseTreppe.ui;
      if (UIk && UIk.spielbar) K.freigabe = (key, art) => UIk.spielbar(key, art);
      x = K.elternStand(P.lesen(), Date.now(), K.GEBAUT_BIS, LT.schrift.lesen((P.settings() || {}).lesenSchrift));
    } catch (e) { x = null; } finally { K.freigabe = alt; }
    if (!x) return [];
    // fehlende Aufnahmen und ausgeschaltete Stimme sehen für den Kern gleich aus: die Eltern brauchen den richtigen Grund
    const UIt = LT.leseTreppe.ui;
    x.stimmeAus = !!(UIt && UIt.tonGrund && UIt.tonGrund() === 'aus');
    const t = K.elternText(x);
    return [el('div.lesen-stand', { data: { lesen: 'stand' } },
      el('p', el('b', 'Stand auf ' + (stufen ? stufen(x.stufe) : 'Stufe ' + x.stufe) + ': '), t.zeilen.join(' ')),
      t.rat ? el('p.lesen-hinweis', { data: { lesen: 'rat' } }, t.rat) : null)];
  }
  /** Die Auswahllisten der Lese-Treppe als Zeilen (nach Änderung wird die Seite neu aufgebaut, damit die Lesekarten die Schrift übernehmen). */
  function lesenEinstellungenZeilen() {
    return lesenEinstellungen.map((e) => {
      const sel = el('select', { 'aria-label': e.label, data: { lesenSetting: e.key } });
      const akt = e.aktuell();
      let opt = typeof e.optionen === 'function' ? e.optionen() : e.optionen;
      if (!opt.some(([v]) => v === akt)) opt = opt.concat([[akt, akt]]); // ein unbekannter, von Hand gesetzter Wert bleibt sichtbar
      opt.forEach(([v, l]) => sel.appendChild(el('option', { value: v, selected: v === akt }, l)));
      sel.addEventListener('change', () => { P.setSetting(e.key, sel.value); P.save(true); LT.ui.toast('Gespeichert'); A.showParents('lesen'); });
      return el('div.lesen-einst', row(e.label, sel), el('p.p-muted', typeof e.hilfe === 'function' ? e.hilfe() : e.hilfe));
    });
  }
  window.addEventListener('resize', () => { if (lesenUi.fit) lesenUi.fit(); });

  /** Darf die Karte jetzt die natürliche Stimme abspielen? (Gerätestimme gibt es hier in keinem Fall.) */
  function lesenVoiceOn() {
    const V = LT.voice;
    return !!(V && V.enabled && V.available && V.available());
  }

  /** Gibt es für genau diesen Text eine ganze Aufnahme? Nur dann darf die Karte etwas abspielen (nie die Gerätestimme). */
  function lesenRecorded(text) {
    const V = LT.voice;
    if (!text || !V || !V.map || !V.split || !V.lookup) return false;
    const parts = V.split(text).filter((x) => /[A-Za-zÄÖÜäöüß0-9]/.test(x));
    return parts.length > 0 && parts.every((x) => !!V.lookup(x));
  }

  /** Silben-Karten laufen nur über LT.laut (Sperrliste, Prüfstatus, Pegel; 5.4 Nr. 1), Wörter über die ganze Aufnahme. */
  const lesenSilbeKey = (c) => (c && c.kind === 'Silbe' && LT.laut ? 's:' + c.text.toLowerCase() : null);
  function lesenHoerbar(c) {
    if (!lesenVoiceOn()) return false;
    const k = lesenSilbeKey(c);
    if (k) return !!LT.laut.text(k, 'n');
    return lesenRecorded(c.say);
  }

  function renderLesen(body) {
    const D = LT.lesenDaten;
    if (!D) return;
    // Hörprobe der Laut-Aufnahmen (AP4, js/core/hoerprobe.js): eigene Seite im selben Tab; Zurück führt hierher
    if (lesenUi.hoer && LT.hoerprobe && LT.laut) {
      lesenUi.hoer = false;
      LT.hoerprobe.mount(body, { onClose: () => A.showParents('lesen') });
      return;
    }
    const jump = (node) => () => {
      if (!node || !node.scrollIntoView) return;
      const tabs = document.querySelector('.parents .tabs'); // klebt die Tab-Leiste oben, nicht darunter landen
      node.style.scrollMarginTop = ((tabs && getComputedStyle(tabs).position === 'sticky' && tabs.getBoundingClientRect().height) || 0) + 8 + 'px';
      node.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };

    // Einleitung
    const intro = el('div.p-card.lesen-intro',
      el('h3', 'Lesen lernen'),
      el('p', 'Hilfen für Erwachsene, wenn ein Kind Buchstaben kennt und das Lesen beginnt. Alles auf dieser Seite wird gelesen, nicht vorgelesen.')
    );
    body.appendChild(intro);
    // Wo steht das Spiel, warum zuerst die Hörprobe (Meilenstein 1): ohne diese Karte fanden Eltern die Lese-Treppe nur über das Buchstabenland
    if (D.treppe && LT.games && LT.games.lesetreppe) {
      body.appendChild(el('div.p-card.lesen-treppe-info', { data: { lesen: 'treppe' } },
        el('h3', D.treppe.title),
        el('ul', D.treppe.items.map(([b, d]) => el('li', el('b', b), ' ' + d))),
        ...lesenStandZeilen(),
        ...lesenEinstellungenZeilen()));
    }
    if (LT.hoerprobe && LT.laut) body.appendChild(LT.hoerprobe.card(() => { lesenUi.hoer = true; A.showParents('lesen'); }));

    // Leitfaden (Abschnitt 8) als kurze Karten; die erste ist die wichtigste
    const guideHead = el('h2.p-group-head', 'Leitfaden');
    body.appendChild(guideHead);
    D.guide.forEach((g, n) => {
      const card = el('div.p-card.lesen-guide' + (n === 0 ? '.first' : ''), { data: { guide: g.id } }, el('h3', g.title));
      if (g.intro) card.appendChild(el('p', g.intro));
      if (g.rows) card.appendChild(el('div.lesen-steps', g.rows.map(([t, w, d]) => el('div.lesen-step', el('b', `${t} · ${w}`), el('span', d)))));
      if (g.steps) card.appendChild(el('ul', g.steps.map(([b, d]) => el('li', el('b', b + ' '), d))));
      if (g.ordered) card.appendChild(el('ol', g.ordered.map((x) => el('li', x))));
      if (g.list) card.appendChild(el('ul', g.list.map((x) => el('li', x))));
      (g.paras || []).forEach((t) => card.appendChild(el('p', t)));
      if (n === 0) {
        card.appendChild(el('div.lesen-jumps',
          el('button.p-btn.light', { type: 'button', on: { click: () => jump(cardsCard)() } }, '⬇️ Zu den Lesekarten'),
          el('button.p-btn.light', { type: 'button', on: { click: () => jump(askCard)() } }, '⬇️ Wann nachfragen?')));
      }
      body.appendChild(card);
    });

    // Lesekarten (ohne Wertung): je Stufe der Lese-Treppe (AP6, 4.8: ersetzen die Grundkarten des Sofortpakets). Zuerst die Karten der angezeigten Stufe.
    const grund = D.cards.syllables.concat(D.cards.words); // nur Rückfall, falls die Lese-Treppe nicht geladen ist
    const LK = LT.leseTreppe && LT.leseTreppe.kern;
    const stufen = LK && D.STUFEN ? D.STUFEN.filter((id) => LK.stufeIndex(id) <= LK.stufeIndex(LK.GEBAUT_BIS) && D.STUFEN_INFO[id] && D.STUFEN_INFO[id].lesekartenListe) : [];
    const stufenName = (id) => (LT.leseTreppe.lesekarten && LT.leseTreppe.lesekarten.stufenName ? LT.leseTreppe.lesekarten.stufenName(id) : 'Stufe ' + id);
    // Ton nur, wo es für genau diesen Text eine ganze Aufnahme gibt (lesenRecorded prüft das zur Laufzeit); Laute und Sätze bleiben stumm
    const kartenFuer = (id) => D.STUFEN_INFO[id].lesekartenListe.map((c) => ({ kind: c.kind, text: c.text, beide: !!c.beide, say: c.kind === 'Silbe' ? c.text.charAt(0).toUpperCase() + c.text.slice(1) + '.' : c.kind === 'Wort' ? c.text.charAt(0).toUpperCase() + c.text.slice(1) : null }));
    if (stufen.length && stufen.indexOf(lesenUi.stufe) < 0) {
      const st = P.lesenStufe && P.lesenStufe(LK.GEBAUT_BIS);
      lesenUi.stufe = st && stufen.indexOf(st.angezeigt) >= 0 ? st.angezeigt : stufen[0];
    }
    const deckFuer = () => (stufen.length ? kartenFuer(lesenUi.stufe) : grund);
    let deck = deckFuer();
    const cardsCard = el('div.p-card.lesen-cards', { data: { lesen: 'karten' } }, el('h3', 'Lesekarten zum gemeinsamen Lesen'));
    cardsCard.appendChild(el('p.p-muted', 'Das Kind liest laut, Sie hören zu. Eine Karte pro Bildschirm, ohne Wertung und zunächst ohne Ton. Mit „Ton: an“ spielt ein Tipp auf die Karte die vorhandene Aufnahme ab.'));
    const anyRecorded = (stufen.length ? [].concat.apply([], stufen.map(kartenFuer)) : grund).some((c) => lesenHoerbar(c));
    // Schrift der Lese-Treppe (Einstellung oben): „nur Großbuchstaben“ (Standard) zeigt auch hier nie Kleinbuchstaben und blendet die Umschaltung aus
    const nurGross = !LK || LK.schriftEinst(LT.schrift.lesen((P.settings() || {}).lesenSchrift)) === 'gross';
    const btnUpper = el('button.lesen-seg', { type: 'button', 'aria-pressed': 'true' }, 'GROSS');
    const btnBook = el('button.lesen-seg', { type: 'button', 'aria-pressed': 'false' }, 'wie im Buch');
    const btnSound = anyRecorded ? el('button.lesen-seg.lesen-sound', { type: 'button', 'aria-pressed': 'false' }, '🔈 Ton: aus') : null;
    const stufeBtns = stufen.length ? stufen.map((id) => [id, stufenName(id)]).map(([id, t]) => el('button.lesen-seg', { type: 'button', 'aria-pressed': String(lesenUi.stufe === id), data: { lesen: 'stufe', stufe: id } }, t)) : [];
    if (nurGross) {
      cardsCard.appendChild(el('p.p-muted.lesen-nurgross', { data: { lesen: 'nur-gross' } }, 'Schrift: nur Großbuchstaben (Einstellung oben in der Karte „Flos Lese-Treppe für Ihr Kind“).'));
      if (btnSound) cardsCard.appendChild(el('div.lesen-toolbar', btnSound));
    } else cardsCard.appendChild(el('div.lesen-toolbar', el('div.lesen-segs', { role: 'group', 'aria-label': 'Schreibweise' }, btnUpper, btnBook), btnSound));
    if (stufeBtns.length) cardsCard.appendChild(el('div.lesen-toolbar', el('div.lesen-segs.lesen-stufen', { role: 'group', 'aria-label': 'Karten für diese Stufe der Lese-Treppe' }, stufeBtns)));
    const kind = el('div.lesen-kind');
    const text = el('div.lesen-text');
    const face = el('div.lesen-face', { data: { lesen: 'karte' } }, text);
    const stage = el('div.lesen-stage', kind, face);
    const count = el('div.lesen-count', { 'aria-live': 'polite' });
    const prev = el('button.lesen-nav.prev', { type: 'button' }, '‹ Zurück');
    const next = el('button.lesen-nav.next', { type: 'button' }, 'Weiter ›');
    cardsCard.appendChild(stage);
    cardsCard.appendChild(el('div.lesen-navrow', prev, count, next));
    body.appendChild(cardsCard);

    const cur = () => deck[Math.max(0, Math.min(deck.length - 1, lesenUi.i))];
    const shown = (c) => (c.beide && !nurGross ? c.text.toUpperCase() + ' ' + c.text : nurGross || lesenUi.upper ? c.text.toUpperCase() : c.text);
    function fit() {
      // Schrift so groß wie möglich, aber ohne Überlauf (Schrift Andika lädt manchmal erst nach dem ersten Bild)
      text.style.fontSize = '';
      let guard = 40;
      while (guard-- > 0 && text.scrollWidth > face.clientWidth - 24) {
        const px = parseFloat(getComputedStyle(text).fontSize);
        if (px <= 40) break;
        text.style.fontSize = Math.floor(px * 0.92) + 'px';
      }
    }
    function paint() {
      const c = cur();
      text.textContent = shown(c);
      kind.textContent = c.kind;
      count.textContent = `${lesenUi.i + 1} von ${deck.length}`;
      prev.disabled = lesenUi.i <= 0;
      next.disabled = lesenUi.i >= deck.length - 1;
      btnUpper.setAttribute('aria-pressed', String(lesenUi.upper));
      btnBook.setAttribute('aria-pressed', String(!lesenUi.upper));
      stufeBtns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.stufe === lesenUi.stufe)));
      face.setAttribute('aria-label', shown(c));
      const hear = lesenUi.sound && lesenHoerbar(c);
      face.classList.toggle('hearable', !!hear);
      if (hear) { face.setAttribute('role', 'button'); face.tabIndex = 0; face.setAttribute('aria-label', shown(c) + ' – antippen zum Anhören'); } else { face.removeAttribute('role'); face.removeAttribute('tabindex'); }
      if (btnSound) {
        btnSound.setAttribute('aria-pressed', String(lesenUi.sound));
        btnSound.textContent = lesenUi.sound ? '🔊 Ton: an' : '🔈 Ton: aus';
      }
      fit();
    }
    const go = (d) => { lesenUi.i = Math.max(0, Math.min(deck.length - 1, lesenUi.i + d)); paint(); };
    stufeBtns.forEach((b) => b.addEventListener('click', () => { lesenUi.stufe = b.dataset.stufe; lesenUi.i = 0; deck = deckFuer(); paint(); }));
    prev.addEventListener('click', () => go(-1));
    next.addEventListener('click', () => go(1));
    btnUpper.addEventListener('click', () => { lesenUi.upper = true; paint(); });
    btnBook.addEventListener('click', () => { lesenUi.upper = false; paint(); });
    if (btnSound) btnSound.addEventListener('click', () => { lesenUi.sound = !lesenUi.sound; if (!lesenUi.sound && LT.voice.stop) LT.voice.stop(); paint(); });
    // Nur die ganze Aufnahme dieser Karte, direkt aus dem Verzeichnis: fehlt sie oder ist die natürliche Stimme aus,
    // bleibt die Karte stumm (kein Rückfall auf die Gerätestimme).
    const hearNow = async () => {
      const c = cur();
      if (!lesenUi.sound || !lesenHoerbar(c)) return;
      face.classList.add('on');
      try {
        const sk = lesenSilbeKey(c);
        if (sk) { await LT.laut.play(sk, 'n', { isCurrent: () => c === cur() }); face.classList.remove('on'); return; }
        const clip = await LT.voice.find(c.say, 1500);
        if (clip && c === cur()) await LT.voice.play(clip, () => c === cur());
      } catch (e) { /* stumm bleiben */ }
      face.classList.remove('on');
    };
    face.addEventListener('click', hearNow);
    face.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && face.classList.contains('hearable')) { e.preventDefault(); hearNow(); } });
    lesenUi.fit = () => { if (face.isConnected) fit(); }; // ein einziger resize-Listener (Zeile unten), zeigt auf die aktuelle Karte
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (face.isConnected) fit(); }).catch(() => {});
    paint();

    // Was die App nicht kann (Abschnitt 4.11)
    body.appendChild(el('div.p-card.lesen-limits', { data: { lesen: 'grenzen' } },
      el('h3', D.limits.title),
      el('ul', D.limits.items.map(([b, d]) => el('li', el('b', b), d ? ' ' + d : '')))));

    // Wann nachfragen? (Abschnitt 8.3)
    const askCard = el('div.p-card.lesen-ask', { data: { lesen: 'nachfragen' } }, el('h3', D.ask.title));
    D.ask.intro.forEach((t) => askCard.appendChild(el('p', t)));
    askCard.appendChild(el('div.lesen-asks', D.ask.rows.map(([obs, who]) => el('div.lesen-ask-row', el('p.lesen-obs', obs), el('p.lesen-who', el('b', 'Wen fragen: '), who)))));
    askCard.appendChild(el('p', D.ask.outro));
    body.appendChild(askCard);
  }

  function renderHelp(body) {
    body.appendChild(
      el('div.p-card',
        el('h3', 'So funktioniert die Lernwelt'),
        el('ul',
          el('li', 'Auf der Weltkarte wählt Ihr Kind eine Insel und dann ein Spiel. Eine Runde hat meist 5 Aufgaben.'),
          el('li', 'Der große Knopf „Flos Reise“ führt Schritt für Schritt über einen Pfad: Die leuchtende Station ist die nächste, verschlossene Stationen öffnen sich nacheinander. Am Ende jedes Kapitels wartet eine Schatzkiste mit Bonus-Sticker. Oben bei der 💡 stehen bis zu drei freiwillige Extra-Stationen „Flos Tipp“: 🔁 Wiederholen, 💪 Üben, ⭐ Stärke. Oben auf dem Reise-Bildschirm wechseln Sie zwischen Teil 1 und Teil 2 („Schulabenteuer“, Klasse 1).'),
          el('li', 'Schritt für Schritt: Inseln und Spiele erscheinen erst, wenn Ihr Kind sie auf Flos Reise kennengelernt hat; die nächste Insel liegt im Nebel. Neues wird mit Konfetti gefeiert. Alles auf einmal: Einstellungen → Schritt für Schritt → „Alles freischalten“.'),
          el('li', 'Ohne Lesen auswählen: Beim ersten Tippen auf eine Insel oder ein Spiel sagt Flo, was es ist (es hüpft und bekommt einen ▶️-Rand), das zweite Tippen startet. Texte wie Aufgaben oder Überschriften lesen sich beim Antippen vor.'),
          el('li', 'Die Reihe „🎒 Schule“ mit Flos Kino (🎬 Erklärfilme) erscheint mit Flos Reise Teil 2. Die Lernstufe stellen Sie unter Einstellungen → Lernstufe ein.'),
          el('li', 'So hilft die App: Innerhalb einer Runde wird es nach Fehlern leichter, bei vielen Treffern gibt es eine Knobel-Aufgabe. Nach Fehlern hilft Flo in Stufen (erklären → Denkanstoß → vormachen → ähnliche Aufgabe). Gelernte Inhalte kommen nach 1, 2, 4, 8 und 16 Tagen zur Wiederholung (Leitner-Prinzip).'),
          el('li', 'Im Forscherbuch sammelt Ihr Kind die Wissenskarten aus der Forscherwelt.'),
          el('li', 'Die Punkte oben zeigen den Fortschritt der Runde. Gelbe Punkte = auf Anhieb richtig.'),
          el('li', 'Für jede Runde gibt es 1–3 Sterne, für je 4 Sterne einen neuen Sticker im Album.'),
          el('li', '🔊 bzw. ein Tipp auf Flo wiederholt die Aufgabe. ⬅️ führt zurück.'),
          el('li', 'Der Elternbereich ist durch ein Elternpasswort geschützt (Kindersicherung).')
        ),
        el('h3', 'Als App installieren (offline nutzbar)'),
        el('ul',
          el('li', el('b', 'iPad/iPhone (Safari): '), 'Teilen-Symbol → „Zum Home-Bildschirm“.'),
          el('li', el('b', 'Android (Chrome): '), 'Menü ⋮ → „App installieren“ bzw. „Zum Startbildschirm hinzufügen“.'),
          el('li', el('b', 'Computer: '), 'Einfach die Datei index.html im Browser öffnen – es ist keine Installation nötig.')
        ),
        el('p.p-muted', 'Für ein gutes Spielerlebnis: Tablet im Querformat, Lautstärke an, ruhige Umgebung. Bei sehr leisem oder fehlendem Vorlesen bitte die Einstellungen der Sprachausgabe des Geräts prüfen.'),
        el('h3', 'Datenschutz'),
        el('p', 'Die Lernwelt sammelt keine Daten, enthält keine Werbung, keine Tracker und keine Käufe. Fortschritt und Einstellungen werden im Browser dieses Geräts gespeichert.' + (LT.cloud && LT.cloud.available() ? ' Läuft die Lernwelt als Artefakt in einem Konto, wird der Spielstand zusätzlich privat in diesem Konto gesichert; er gehört nur der angemeldeten Person.' : ' Es wird nichts ins Internet übertragen.'))
      )
    );
  }

  /* ------------------------------------------------------------------
     Start
     ------------------------------------------------------------------ */
  /** Konto-Sicherung (LT.cloud) im Hintergrund starten: nie blockierend, Fehler bleiben still. */
  function startCloud() {
    try { if (LT.cloud && LT.cloud.available()) LT.cloud.start(); } catch (e) { /* egal */ }
  }
  /* Die Kinderliste wächst (kam eben aus dem Konto), in dieser Sitzung hat noch niemand gewählt und das Gerät ist keinem Kind fest
     zugeordnet: noch vor dem Spielen „Wer spielt?“ – auf der Weltkarte sofort, im Spiel erst bei der Rückkehr (A.showHome),
     am Titelbild beim Tippen. Bis dahin schreibt LT.cloud nichts von Kind 1 ins Konto (unconfirmedKid). */
  window.addEventListener('lt:profiles', () => {
    try {
      if (A.screen === 'home' && LT.profiles && LT.profilesUI && LT.profiles.needPicker()) LT.profilesUI.showWho(() => A.showHome());
    } catch (e) { /* egal */ }
  });
  /** Den Stand des aktiven Kindes laden (Start und Kinderwechsel). */
  function ladeKind() {
    if (LT.reise && LT.reise.reloadState) LT.reise.reloadState();
    P.load();
    P.applySettings();
    P.syncStickers();
    P.settle();
    A.recovered = null;
    // Runden-Journal: eine beim letzten Mal hart beendete Runde (≥ 3 Aufgaben) als Teilrunde anrechnen
    try { P.recoverRound().then((r) => { if (r && r.stars) A.recovered = r; }, () => {}); } catch (e) { /* egal */ }
  }
  /** 3D-Inseln an die Lernstufe des spielenden Kindes angleichen (tut nichts, wenn schon die richtigen stehen). */
  A.weltAngleichen = function () {
    if (!world() || !LT.w3d.neueInseln) return Promise.resolve(false);
    return LT.w3d.neueInseln().catch((e) => { console.error('Inseln', e); return false; });
  };
  /** Vor der Weltkarte: die Inseln des Kindes abwarten. Lädt die 3D-Welt selbst noch (langsames Netz), nicht warten – die Karte ist auch so bedienbar. */
  A.inselnBereit = () => (LT.w3d && LT.w3d.started ? Promise.race([A.weltAngleichen(), new Promise((r) => setTimeout(r, 4000))]) : Promise.resolve());
  /** Verlangt die Einstellung des spielenden Kindes eine andere Grafik (3D an/aus), als die Seite gerade zeigt? */
  let grafikStart = null;
  A.grafikAnders = () => !!(LT.w3d && LT.w3d.ready && LT.w3d.decide() !== grafikStart);
  /**
   * Hat das Kind auf diesem Gerät noch keinen Stand, kurz den Konto-Stand abwarten (p = laufender Abgleich), sonst stünde die
   * Weltkarte erst leer da und spränge dann um. Zeitlimit: danach geht es ohne weiter, der Stand kommt nach.
   */
  A.KONTO_MS = 8000;
  const kontoStand = (p) => Promise.race([Promise.resolve(p).catch(() => null), new Promise((r) => setTimeout(r, LT.config.test ? LT.profiles.waitMs() : A.KONTO_MS))]);
  /**
   * Zu einem anderen Kind wechseln, ohne die Seite neu zu laden (kein zweites Titelbild, der Ton bleibt frei). Reihenfolge ist wichtig:
   * Offenes des bisherigen Kindes schreiben → Konto anhalten, bis nichts mehr läuft → Namensraum umschalten → Stand laden → Konto neu
   * beginnen → Inseln tauschen. Wirft bei jedem Fehler: LT.profiles.switchTo lädt dann neu (Notweg).
   * opts.neu: eben angelegtes Kind (im Konto gibt es noch nichts abzuwarten). opts.cloudWaitMs: höchstens so lange auf die Sicherung warten.
   */
  A.wechsleKind = async function (id, opts) {
    opts = opts || {};
    const C = LT.cloud && LT.cloud.available && LT.cloud.available() ? LT.cloud : null;
    const gespielt = !!A.gespielt;
    LT.engine.stop();
    if (pending) P.addTime(pending);
    pending = 0;
    if (LT.k4s && LT.k4s.flushTime) LT.k4s.flushTime();
    P.save(true);
    if (LT.k4 && LT.k4.heft && LT.k4.heft.schliesse) LT.k4.heft.schliesse(); // angefangener Text: ins Heft DIESES Kindes, bevor das Konto gesichert wird
    LT.profilesUI.showWechsel(id);
    if (C && gespielt && C.saveNow) await Promise.race([C.saveNow().catch(() => null), new Promise((r) => setTimeout(r, opts.cloudWaitMs == null ? 3000 : opts.cloudWaitMs))]);
    if (C && C.halt) await C.halt();
    P.entlade();
    if (LT.k4s && LT.k4s.neuesKind) LT.k4s.neuesKind();
    LT.store.useProfile(id);
    LT.profiles.markPicked();
    LT.profiles.purgeTombs(); // das bisherige Kind wurde eben gelöscht: seine Daten jetzt entfernen
    continuous = 0; breakDue = false; overGrace = 0;
    hinted.clear(); // die Zeit-Hinweise gelten je Kind
    A.greeted = {};
    Object.assign(lesenUi, { i: 0, hoer: false, stufe: '' });
    ladeKind();
    const grafik = () => { if (A.grafikAnders()) throw new Error('andere Grafik-Einstellung'); }; // 3D an/aus gilt je Kind
    grafik();
    if (C && C.kidStart) {
      const p = C.kidStart();
      if (!opts.neu && C.frisch()) { await kontoStand(p); grafik(); }
    }
    await A.inselnBereit();
    A.gespielt = false;
    A.screen = null;
    A.showHome(true);
    try { window.dispatchEvent(new CustomEvent('lt:kind', { detail: id })); } catch (e) { /* egal */ }
  };
  /** Das schon aktive Kind wurde gewählt: wie oben, aber ohne Wechsel. */
  A.starteKind = async function (next) {
    const C = LT.cloud && LT.cloud.available && LT.cloud.available() ? LT.cloud : null;
    const warten = !!C && LT.profiles.accountState() !== 'none' && C.frisch && C.frisch();
    const p = new Promise((r) => {
      if (!warten) { r(); return; }
      LT.profilesUI.showWechsel(LT.profiles.activeId());
      const f = () => { if (LT.profiles.accountPending()) return; window.removeEventListener('lt:cloudreg', f); r(); };
      window.addEventListener('lt:cloudreg', f);
      LT.profiles.markPicked(); // stößt den Abgleich an (LT.cloud), falls er auf die Wahl gewartet hat
      f();
    });
    LT.profiles.markPicked();
    if (warten) await kontoStand(p);
    await A.inselnBereit();
    A.screen = null;
    next();
  };
  function boot() {
    // Kinderprofile: aktives Profil bestimmen (Gerätebindung/zuletzt aktiv), bevor irgendein Spielstand geladen wird
    try { if (LT.profiles) { LT.profiles.init(); } } catch (e) { /* egal */ }
    if (LT.store.restored && LT.voice) LT.voice.enabled = LT.store.get('naturalVoiceOn', true) !== false;
    ladeKind();
    LT.ui.initMascot();
    wrapReise();
    LT.sfx.arm(); // Ton/Stimme bei der ersten echten Geste (click/touchend) freischalten, siehe sound.js
    // 3D-Welt im Hintergrund aufbauen (nicht blockierend: die App ist sofort bedienbar)
    if (LT.w3d) {
      LT.w3d.start();
      grafikStart = LT.w3d.enabled;
      whenWorld((ok) => { if (ok) document.body.classList.toggle('w3d-flo', !!LT.w3d.flo); });
    }
    if (LT.config.test) {
      if (LT.profiles && LT.profiles.needPicker()) LT.profilesUI.showWho(() => A.showHome());
      else A.showHome();
      startCloud(); // nur mit &cloud=stub (siehe LT.cloud.available)
      return;
    }
    startCloud();
    // Steht schon fest, dass „Wer spielt?“ kommt, ist es gleich der erste Bildschirm: ein Tipp auf das Tier schaltet den Ton frei und startet.
    // Titelbild nur, wenn es nichts zu wählen gibt (Gerät fest zugeordnet, Erststart).
    if (LT.profiles && LT.profilesUI && LT.profiles.needPicker() && (LT.profiles.waitForAccount() || LT.profiles.startMode() === 'pick')) LT.profilesUI.showWho(() => A.showHome(true), { start: true });
    else A.showSplash();
    if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
      navigator.serviceWorker.register('sw.js').catch(() => {});
    }
  }
  // Erst starten, wenn eine evtl. neuere Sicherung (IndexedDB) übernommen wurde.
  const bootWhenReady = () => Promise.resolve(LT.store.ready).then(boot, boot);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bootWhenReady);
  else bootWhenReady();
})();
