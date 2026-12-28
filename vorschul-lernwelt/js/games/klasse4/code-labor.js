/* ==========================================================================
   Spiel „Code-Labor“ 🤖 (Insel Tüftler, Klasse 4, Spiel).

   Ein kleiner Roboter steht in einer Welt aus Blöcken (Boden in drei Höhen, Wasser, Mauern, Kristalle, Ziel, Schalter und Tore).
   Das Kind baut aus Befehlskarten ein Programm: Vorwärts, Links drehen, Rechts drehen, Springen – später Wiederhole n-mal,
   Wenn-Bedingungen und eine eigene Funktion. Karten werden angetippt (Einfügen, Auswählen, Früher/Später, Löschen) oder an
   ihrem Griff gezogen. Dann: Los!, Schritt, langsam/normal, Zurück, Tipp.

   Die Regeln stehen an einer einzigen Stelle (code-core.js, ohne Oberfläche); die Welten der Kampagne in code-levels.js, der
   Generator für Übungs- und Endlos-Level in code-gen.js. Die Darstellung ist austauschbar: 3D (code-3d.js, three.js) oder
   flach (code-view.js, SVG; im Testmodus und ohne WebGL). Beide kennen dieselben Karten und denselben Simulator.

   Ablauf (type 'tasks', eine Runde = 3 Level): Levelwahl (Weltkarte mit Sternen, „Weiter“ passt sich an: LT.k4-Fertigkeiten
   code-seq / code-loop / code-if / code-func) → Level spielen → Sterne nach Kartenzahl (≤ Optimum 3, ≤ +2 zwei, sonst eins).
   Fehler sind freundlich: Wand „Aua“, Wasser „Platsch“ und zurück zum Start, „Fast!“ kurz vor dem Ziel; nie Game Over.
   Fortschritt: profile.k4.code (Sterne je Level, freigeschaltetes Level, Roboter), Zusammenführen siehe js/core/merge.js.
   ========================================================================== */
(function () {
  'use strict';
  const LT = window.LT;
  const U = LT.util;
  const el = U.el;
  const K = LT.k4;
  const C = K.code;
  const E = C.edit;
  const isObj = (x) => !!x && typeof x === 'object' && !Array.isArray(x);
  const TEST = !!(LT.config && LT.config.test);
  const FAST = TEST && !/[?&]3d=1/.test(location.search); // Testmodus: keine Wartezeiten (mit ?3d=1 läuft die 3D-Animation wirklich)

  const WORLD = { 1: ['🌱', 'Startwiese'], 2: ['🦘', 'Hüpfinsel'], 3: ['🔁', 'Schleifenstern'], 4: ['🧶', 'Muster-Mond'], 5: ['🔀', 'Entscheidungsfeld'], 6: ['🔑', 'Torpalast'], 7: ['🧩', 'Funktionsfabrik'], 8: ['🏆', 'Meisterlabor'] };
  const CARD = {
    F: { sym: '↑', name: 'Vorwärts', short: 'Vorwärts', cls: 'c-f' },
    L: { sym: '↶', name: 'Links drehen', short: 'Links', cls: 'c-t' },
    R: { sym: '↷', name: 'Rechts drehen', short: 'Rechts', cls: 'c-t' },
    J: { sym: '⤴', name: 'Springen', short: 'Springen', cls: 'c-j' },
    rep: { sym: '🔁', name: 'Wiederhole', short: 'Wiederhole', cls: 'c-r' },
    if: { sym: '🔀', name: 'Wenn', short: 'Wenn', cls: 'c-i' },
    call: { sym: '🧩', name: 'Funktion A', short: 'Funktion A', cls: 'c-a' },
  };
  const condLabel = (c) => (C.COND[c] ? C.COND[c].label : c);
  const KOSTEN = 'Jede Karte zählt: auch Wiederhole und Wenn mit den Karten darin.';

  const k4root = () => {
    const p = LT.progress.profile;
    if (!isObj(p.k4)) p.k4 = { v: 1, skills: {} };
    if (!isObj(p.k4.skills)) p.k4.skills = {};
    return p.k4;
  };
  const code = (create) => C.codeOf(k4root(), create);
  const save = () => { try { LT.progress.save(true); } catch (e) { console.error(e); } };
  const stars = (n, of = 3) => '★'.repeat(n) + '☆'.repeat(Math.max(0, of - n));
  const plural = (n, one, many) => (n === 1 ? one : many);

  /** Gesprochene/angezeigte Beschreibung einer Karte oder Kartenfolge. */
  function describe(n) {
    if (!n) return '';
    if (CARD[n.t] && n.t !== 'rep' && n.t !== 'if') return n.t === 'call' ? 'Funktion A' : CARD[n.t].name;
    const list = (l) => (l || []).map(describe).join(', ');
    if (n.t === 'rep') return `Wiederhole ${n.n}-mal: ${list(n.b)}`;
    if (n.t === 'if') return `Wenn ${condLabel(n.c)}: ${list(n.y)}` + (n.n && n.n.length ? `; sonst: ${list(n.n)}` : '');
    return '';
  }

  /* ====================================================================
     Darstellung (3D, sonst flach) – gleiche Schnittstelle
     ==================================================================== */
  function want3d() {
    const W = LT.w3d;
    return !!(W && W.enabled && W.THREE && K.codeView3d && !(LT.config && LT.config.test && !/[?&]3d=1/.test(location.search)));
  }
  /** Mountet die passende Darstellung. Fällt bei Fehlern (kein WebGL, Kontextverlust) selbstständig auf flach zurück. */
  function mountView(host, getLevel, getSkin) {
    const box = { v: null, kind: '2d', dead: false };
    function flat(initial) {
      if (box.v) { try { box.v.destroy(); } catch (e) { /* egal */ } }
      host.textContent = '';
      box.v = K.codeView2d(host);
      box.kind = '2d';
      host.dataset.view = '2d';
      const L = getLevel();
      if (L && !initial) box.v.load(L, getSkin());
    }
    if (want3d()) {
      try {
        box.v = K.codeView3d(host, { skin: getSkin(), onFail: () => { if (!box.dead) flat(); } });
        box.kind = '3d';
        host.dataset.view = '3d';
      } catch (e) { console.error(e); flat(true); }
    } else flat(true);
    const proxy = {
      get kind() { return box.kind; },
      get v() { return box.v; },
      load: (L, s) => box.v.load(L, s),
      reset: () => box.v.reset(),
      run: (r, sp) => box.v.run(r, sp),
      cheer: (sp) => box.v.cheer(sp),
      setSkin: (s) => box.v.setSkin(s),
      resize: () => box.v.resize && box.v.resize(),
      destroy: () => { box.dead = true; try { box.v.destroy(); } catch (e) { /* egal */ } },
    };
    return proxy;
  }

  /* ====================================================================
     Levelwahl: Weltkarte mit Sternen, Weiter, Roboter
     ==================================================================== */
  function botPicture(skin, size) {
    const w = el('span.cl-botpic');
    if (K.codeBotSVG) w.appendChild(K.codeBotSVG(skin, size || 44));
    return w;
  }

  function entryOfCampaign(i) {
    const e = C.campaignLevel(i);
    return e ? Object.assign({ kind: 'campaign' }, e) : null;
  }
  function entryOfGenerated(kind, stage, dif, seed) {
    const e = C.generate({ stage, dif, seed });
    return Object.assign({ kind }, e, { stage: e.stage, dif: e.dif });
  }

  function levelScreen(ctx) {
    return new Promise((resolve) => {
      const R = ctx.round;
      const cd = code(true);
      let done = false;
      const sug = C.nextLevel(cd, (k) => K.level(k), { practiceRun: R.pr || 0, schwach: (k) => K.get(k).streak < 0 });
      if (sug.unlock > C.unlockedTo(cd)) { cd.hi = sug.unlock; save(); } // das vorgeschlagene Level ist auch auf der Karte offen
      const first = C.firstOpen(cd);
      U.clear(ctx.stage);
      ctx.stage.className = 'stage scroll cl-stage cl-map-stage';
      ctx.stage.removeAttribute('style');

      const total = C.starsTotal(cd);
      const skin = C.skinById(C.selSkin(cd));
      const robotBtn = el('button.cl-btn.cl-robot', { type: 'button', 'data-act': 'skins', 'aria-label': 'Roboter wählen', on: { click: () => { LT.sfx.play('click'); skinsScreen(ctx).then(() => { if (ctx.active && !done) { done = true; resolve(levelScreen(ctx)); } }); } } },
        botPicture(skin, 30), el('span', 'Roboter'));
      const top = el('div.cl-maptop', el('h2.cl-title', 'Code-Labor'), el('div.cl-chips', el('span.cl-chip.cl-total', { 'aria-label': `${total} Sterne gesammelt` }, '⭐ ', String(total)), robotBtn));

      // Weiter
      const sugEntry = sug.kind === 'campaign' ? entryOfCampaign(sug.index) : entryOfGenerated(sug.kind, sug.stage, sug.dif, sug.seed);
      const wname = WORLD[sugEntry.stage] || ['', ''];
      const sub = sug.kind === 'campaign'
        ? (sug.skipped ? `Welt ${sugEntry.stage}: ${wname[1]}. Das war bisher leicht, du darfst vorspringen.` : `Welt ${sugEntry.stage}: ${wname[1]}`)
        : sug.kind === 'practice' ? 'Ein Übungslevel zum Aufwärmen' : 'Ein neues Level für dich, nach Wunsch endlos';
      const next = el('button.cl-next', { type: 'button', 'data-act': 'next', on: { click: () => pick(sug, sugEntry) } },
        el('span.cl-next-go', '▶'), el('span.cl-next-text', el('b', (sug.kind === 'campaign' ? 'Weiter: ' : '🎲 ') + sugEntry.name), el('small', sub)));
      ctx.markTest(next);
      ctx.testSolve(() => next.click());

      // Welten
      const worlds = el('div.cl-worlds');
      for (let s = 1; s <= 8; s++) {
        const idxs = C.CAMPAIGN.map((d, i) => (d.stage === s ? i : -1)).filter((i) => i >= 0);
        if (!idxs.length) continue;
        const open = idxs.some((i) => C.isUnlocked(cd, i));
        const ss = C.stageStars(cd, s);
        const w = el('section.cl-world' + (open ? '' : '.is-locked'), { 'data-stage': String(s) });
        w.appendChild(el('header.cl-world-head', el('span.cl-world-ico', open ? WORLD[s][0] : '🔒'), el('span.cl-world-name', `Welt ${s} · ${WORLD[s][1]}`),
          el('span.cl-world-stars', `⭐ ${ss.have}/${ss.max}`)));
        const tiles = el('div.cl-tiles');
        idxs.forEach((i, n) => {
          const d = C.CAMPAIGN[i];
          const st = C.starsOf(cd, i);
          const un = C.isUnlocked(cd, i);
          const t = el('button.cl-tile' + (un ? '' : '.is-locked') + (st ? '.is-done' : '') + (i === (sug.kind === 'campaign' ? sug.index : first) ? '.is-next' : ''), {
            type: 'button', 'data-i': String(i), 'data-id': d.id, disabled: un ? null : 'disabled',
            'aria-label': un ? `Level ${s}-${n + 1}, ${d.name}, ${st} von 3 Sternen` : `Level ${s}-${n + 1} noch gesperrt`,
            on: { click: () => pick({ kind: 'campaign', index: i }, entryOfCampaign(i)) },
          }, el('b', un ? String(n + 1) : '🔒'), el('span.cl-tile-stars', un ? stars(st) : ''));
          tiles.appendChild(t);
        });
        if (open) {
          tiles.appendChild(el('button.cl-tile.cl-practice', {
            type: 'button', 'data-gen': String(s), 'aria-label': `Zufallslevel in Welt ${s}`,
            on: { click: () => { const dif = Math.max(1, Math.min(8, K.level(C.skillOf(s)))); pick({ kind: 'practice', stage: s, dif }, entryOfGenerated('practice', s, dif, Math.floor(Math.random() * 4294967295) + 1)); } },
          }, el('b', '🎲'), el('span.cl-tile-stars', 'Zufall')));
        }
        w.appendChild(tiles);
        worlds.appendChild(w);
      }
      ctx.stage.append(el('div.cl-map', top, next, worlds));
      ctx.setInstruction('Tippe auf „Weiter“ oder suche dir ein Level aus.');
      ctx.introOnce('Willkommen im Code-Labor! Tippe auf Weiter.');

      function pick(s, entry) {
        if (done || !ctx.active) return;
        done = true;
        LT.sfx.play('pop');
        R.pr = s.kind === 'practice' ? (R.pr || 0) + 1 : 0;
        resolve(entry);
      }
    });
  }

  /* ====================================================================
     Roboter wählen (Sammeln)
     ==================================================================== */
  function skinsScreen(ctx) {
    return new Promise((resolve) => {
      const cd = code(true);
      const total = C.starsTotal(cd);
      U.clear(ctx.stage);
      ctx.stage.className = 'stage scroll cl-stage cl-map-stage';
      C.skinsEarned(cd).forEach((id) => { if (!cd.skins.includes(id)) cd.skins.push(id); }); // verdiente Roboter sind immer eingetragen
      const sel = C.selSkin(cd);
      const grid = el('div.cl-skins');
      C.SKINS.forEach((s) => {
        const own = cd.skins.includes(s.id) || s.need <= total;
        const b = el('button.cl-skin' + (own ? '' : '.is-locked') + (s.id === sel ? '.is-sel' : ''), {
          type: 'button', 'data-skin': s.id, 'aria-label': own ? `${s.name}${s.id === sel ? ', gewählt' : ''}` : `${s.name}, ab ${s.need} Sternen`, disabled: own ? null : 'disabled',
          on: { click: () => { if (!own) return; if (!cd.skins.includes(s.id)) cd.skins.push(s.id); C.chooseSkin(cd, s.id); save(); LT.sfx.play('pop'); resolve(); } },
        }, botPicture(s, 64), el('b', s.name), el('small', own ? (s.id === sel ? 'gewählt' : 'tippen') : `ab ${s.need} ⭐`));
        grid.appendChild(b);
      });
      const back = el('button.cl-btn', { type: 'button', 'data-act': 'back', on: { click: () => { LT.sfx.play('click'); resolve(); } } }, '← Zurück');
      ctx.stage.append(el('div.cl-map', el('div.cl-maptop', el('h2.cl-title', 'Dein Roboter'), el('div.cl-chips', el('span.cl-chip', `⭐ ${total}`), back)),
        el('p.cl-note', 'Mit jedem Stern kommt ein neuer Roboter dazu. Tippe einen an, dann spielt er mit.'), grid));
      ctx.setInstruction('Wähle deinen Roboter.');
      ctx.testSolve(() => back.click());
      ctx.markTest(back);
    });
  }

  /* ====================================================================
     Ein Level spielen
     ==================================================================== */
  function playLevel(ctx, entry) {
    return new Promise((resolve) => {
      const L = entry.L;
      const stage = C.stage(entry.stage);
      const tools = stage.tools;
      const conds = stage.conds;
      const skillKey = C.skillOf(entry.stage);
      const cd = code(true);
      const prog = E.empty();
      let cur = { o: 'main', b: null, i: 0 };
      let sel = null;
      let tab = 'main';
      let slow = false;
      let busy = false;
      let runTok = 0;
      let stepRun = null;
      let fails = 0, tips = 0;
      let reported = false, wrongSent = false, won = false;
      let hl = [];
      let finished = false;
      let msgTimer = 0;
      let kind = '';

      U.clear(ctx.stage);
      ctx.stage.className = 'stage cl-stage';
      ctx.stage.removeAttribute('style');

      /* ---------- Aufbau ---------- */
      const title = el('div.cl-title-row', el('b.cl-lvname', entry.name), el('span.cl-lvsub'));
      const mapBtn = el('button.cl-btn.cl-mapbtn', { type: 'button', 'data-act': 'map', 'aria-label': 'Zur Weltkarte', on: { click: () => leave('map') } }, el('span', '🗺'), el('span.cl-lbl', 'Karte'));
      const top = el('div.cl-top', title, mapBtn);
      const viewHost = el('div.cl-view');
      const msg = el('div.cl-msg', { role: 'status', 'aria-live': 'polite' });
      const viewWrap = el('div.cl-viewwrap', viewHost, top, msg);
      const goal = L.crystals.length ? `Sammle ${L.crystals.length === 1 ? 'den Kristall' : 'alle ' + L.crystals.length + ' Kristalle'} und geh dann zum Ziel.` : 'Bring den Roboter zum Ziel.';

      const mkCtl = (act, sym, label, cls, handler) => el('button.cl-ctl' + (cls ? '.' + cls : ''), { type: 'button', 'data-act': act, on: { click: () => { handler(); } } }, el('span.cl-ico', sym), el('span.cl-lbl', label));
      const runBtn = mkCtl('run', '▶', 'Los!', 'cl-run', () => runProgram(false));
      const stepBtn = mkCtl('step', '⏭', 'Schritt', 'cl-step', () => runProgram(true));
      const tempoBtn = mkCtl('tempo', '🐇', 'Normal', 'cl-tempo', () => { slow = !slow; tempoBtn.querySelector('.cl-ico').textContent = slow ? '🐢' : '🐇'; tempoBtn.querySelector('.cl-lbl').textContent = slow ? 'Langsam' : 'Normal'; tempoBtn.setAttribute('aria-pressed', slow ? 'true' : 'false'); LT.sfx.play('click'); });
      const resetBtn = mkCtl('reset', '↺', 'Zurück', 'cl-reset', () => { stopRun(); resetWorld(); setMsg(''); LT.sfx.play('click'); });
      const tipBtn = mkCtl('tip', '💡', 'Tipp', 'cl-tip', () => giveTip());
      tempoBtn.setAttribute('aria-pressed', 'false');
      const ctl = el('div.cl-ctrl', runBtn, stepBtn, tempoBtn, resetBtn, tipBtn);

      const counter = el('span.cl-count', { 'aria-live': 'polite' });
      const clearBtn = el('button.cl-mini', { type: 'button', 'data-act': 'clear', 'aria-label': 'Programm leeren', on: { click: () => clearAll() } }, '🗑', el('span.cl-lbl', 'Leeren'));
      const tabs = el('div.cl-tabs', { role: 'tablist' });
      if (tools.fn) {
        [['main', 'Programm'], ['fn', 'Funktion A']].forEach(([id, name]) => tabs.appendChild(el('button.cl-tab' + (id === 'main' ? '.on' : ''), { type: 'button', role: 'tab', 'data-tab': id, on: { click: () => { tab = id; cur = { o: id, b: null, i: prog[id].length }; sel = null; render(); } } }, name)));
      }
      const phead = el('div.cl-phead' + (tools.fn ? '.has-tabs' : ''), tools.fn ? tabs : counter, tools.fn ? counter : null, clearBtn);
      const progEl = el('div.cl-prog', { role: 'list', 'aria-label': 'Dein Programm' });
      const editBar = el('div.cl-edit', { hidden: 'hidden' });
      const panel = el('div.cl-panel', phead, progEl, editBar);

      const pal = el('div.cl-pal', { role: 'group', 'aria-label': 'Karten' });
      const kinds = ['F', 'L', 'R'].concat(tools.jump ? ['J'] : [], tools.rep ? ['rep'] : [], tools.if ? ['if:' + (conds[0] || 'wall')] : [], tools.fn ? ['call'] : []);
      const palBtns = {};
      kinds.forEach((k) => {
        const t = k.indexOf('if:') === 0 ? 'if' : k;
        const info = CARD[t];
        const b = el('button.cl-pc.' + info.cls, { type: 'button', 'data-kind': t, 'aria-label': info.name, on: { click: () => addCard(k) } }, el('span.cl-sym', info.sym), el('span.cl-lbl', info.short));
        palBtns[t] = b;
        pal.appendChild(b);
      });

      const play = el('div.cl-play', viewWrap, ctl, panel, pal);
      ctx.stage.appendChild(play);

      /* Welt */
      const skinNow = () => C.skinById(C.selSkin(cd));
      const view = mountView(viewHost, () => L, skinNow);
      view.load(L, skinNow());
      // Die Darstellung gehört zum Level: beim Verlassen (Karte, nächstes Level) und beim Spielende sofort freigeben (GL-Kontexte sind knapp, vor allem auf iOS)
      let viewGone = false;
      function killView() {
        if (viewGone) return;
        viewGone = true;
        stopRun();
        view.destroy();
        if (K.codeUI && K.codeUI.cur === ui) K.codeUI.cur = null;
        if (LT.w3d && LT.w3d.wake && sleeping) { sleeping = false; try { LT.w3d.wake(); } catch (e) { /* egal */ } }
      }
      let sleeping = false;
      ctx.onCleanup(killView);
      if (LT.w3d && LT.w3d.sleep && view.kind === '3d') { try { LT.w3d.sleep(); sleeping = true; } catch (e) { /* egal */ } }

      /* ---------- Hilfen ---------- */
      const k = () => (FAST ? 0 : slow ? 1.9 : 1);
      const wait = (ms) => (FAST || !ctx.active ? Promise.resolve() : new Promise((r) => { const t = setTimeout(r, ms); ctx.onCleanup(() => clearTimeout(t)); }));
      msg.addEventListener('click', () => { if (!msg.classList.contains('is-aua')) { msg.className = 'cl-msg'; msg.textContent = ''; } });
      function setMsg(text, tone, sticky) {
        clearTimeout(msgTimer);
        msg.className = 'cl-msg' + (tone ? ' is-' + tone : '') + (text ? ' on' : '');
        msg.textContent = text || '';
        kind = tone || '';
        if (text && !TEST && tone !== 'aua') msgTimer = setTimeout(() => { if (msg.textContent === text) { msg.className = 'cl-msg'; msg.textContent = ''; } }, sticky ? 20000 : 9000);
      }
      const say = (text) => { try { ctx.say(text); } catch (e) { /* egal */ } };
      function updateInfo() {
        const c = E.count(prog);
        const sub = title.querySelector('.cl-lvsub');
        sub.textContent = entry.kind === 'campaign' ? `Welt ${entry.stage}` : 'Übungslevel';
        counter.textContent = `Karten: ${c} · 3 ★ bis ${entry.par} Karten`;
        counter.setAttribute('aria-label', `${c} ${plural(c, 'Karte', 'Karten')}. Drei Sterne mit höchstens ${entry.par} Karten.`);
        counter.classList.toggle('is-good', c > 0 && c <= entry.par);
      }

      /* ---------- Programm zeichnen ---------- */
      function cardEl(n) {
        const sel1 = n.id === sel;
        if (n.t === 'rep' || n.t === 'if') return blockEl(n, sel1);
        const info = CARD[n.t];
        const c = el('div.cl-card.' + info.cls + (sel1 ? '.sel' : ''), { role: 'listitem', tabindex: '0', 'data-nid': n.id, 'data-t': n.t, 'aria-label': info.name + (sel1 ? ', ausgewählt' : ''), 'aria-pressed': sel1 ? 'true' : 'false' },
          el('span.cl-sym', info.sym), el('span.cl-lbl', info.short));
        bindSelect(c, n.id);
        return c;
      }
      function bindSelect(node, id) {
        node.addEventListener('click', (e) => { if (e.target.closest('[data-act]')) return; e.stopPropagation(); selectNode(id); });
        node.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && !e.target.closest('[data-act]')) { e.preventDefault(); selectNode(id); } });
      }
      function listEl(list, o, b, label) {
        const w = el('div.cl-list', { 'data-o': o, 'data-b': b || '' });
        if (label) w.appendChild(el('span.cl-branch', label));
        list.forEach((n, i) => {
          if (cur.o === o && (cur.b || null) === (b || null) && cur.i === i && !sel) w.appendChild(el('span.cl-caret'));
          w.appendChild(cardEl(n));
        });
        const atEnd = cur.o === o && (cur.b || null) === (b || null) && cur.i >= list.length;
        const end = el('button.cl-end' + (atEnd ? '.on' : ''), { type: 'button', 'data-o': o, 'data-b': b || '', 'aria-label': 'Hier einfügen', on: { click: (e) => { e.stopPropagation(); cur = { o, b: b || null, i: list.length }; sel = null; LT.sfx.play('click'); render(); } } }, '＋');
        w.appendChild(end);
        return w;
      }
      function blockEl(n, isSel) {
        const info = CARD[n.t];
        const head = el('div.cl-head', { tabindex: '0', role: 'listitem', 'aria-label': info.name, 'data-nid': n.id, 'data-t': n.t });
        head.appendChild(el('span.cl-sym', info.sym));
        if (n.t === 'rep') {
          head.appendChild(el('span.cl-lbl', 'Wiederhole'));
          head.appendChild(el('button.cl-chipbtn', { type: 'button', 'data-act': 'n', 'aria-label': `${n.n}-mal, antippen zum Ändern`, on: { click: (e) => { e.stopPropagation(); E.setN(prog, n.id, n.n >= C.REP_MAX ? C.REP_MIN : n.n + 1); changed(); } } }, `${n.n}×`));
        } else {
          head.appendChild(el('span.cl-lbl', 'Wenn'));
          head.appendChild(el('button.cl-chipbtn.cl-cond', { type: 'button', 'data-act': 'cond', 'aria-label': `Bedingung ${condLabel(n.c)}, antippen zum Ändern`, on: { click: (e) => { e.stopPropagation(); E.nextCond(prog, n.id, conds); changed(); } } }, condLabel(n.c)));
        }
        bindSelect(head, n.id);
        const blk = el('div.cl-block.' + info.cls + (isSel ? '.sel' : ''), { 'data-nid-block': n.id }, head);
        if (n.t === 'rep') blk.appendChild(el('div.cl-body', listEl(n.b, n.id, 'b')));
        else { blk.appendChild(el('div.cl-body', listEl(n.y, n.id, 'y', 'dann'))); blk.appendChild(el('div.cl-body.cl-else', listEl(n.n, n.id, 'n', 'sonst'))); }
        return blk;
      }
      function valid() {
        // Stelle prüfen (Knoten könnten gelöscht sein)
        const l = E.list(prog, cur.o, cur.b);
        if (!l) { cur = { o: tab, b: null, i: prog[tab].length }; return; }
        if (cur.i > l.length) cur.i = l.length;
      }
      function render() {
        valid();
        if (sel && !E.find(prog, sel)) sel = null;
        U.clear(progEl);
        const list = prog[tab];
        if (!list.length && cur.o === tab && !sel) progEl.appendChild(el('div.cl-empty', tab === 'fn' ? 'Hier baust du Funktion A. Tippe unten auf Karten.' : 'Tippe unten auf Karten. Sie landen hier.'));
        progEl.appendChild(listEl(list, tab, null));
        Object.keys(palBtns).forEach((t) => {
          const b = palBtns[t];
          const off = t === 'call' && tab === 'fn';
          b.disabled = off;
          b.classList.toggle('is-off', off);
        });
        tabs.querySelectorAll('.cl-tab').forEach((t) => { const on = t.dataset.tab === tab; t.classList.toggle('on', on); t.setAttribute('aria-selected', on ? 'true' : 'false'); });
        renderEdit();
        updateInfo();
        highlight();
        const s = sel && progEl.querySelector(`[data-nid="${sel}"]`);
        if (s && s.scrollIntoView) { try { s.scrollIntoView({ block: 'nearest', inline: 'nearest' }); } catch (e) { /* egal */ } }
      }
      function renderEdit() {
        U.clear(editBar);
        const f = sel && E.find(prog, sel);
        panel.classList.toggle('has-edit', !!f);
        if (!f) { editBar.hidden = true; return; }
        editBar.hidden = false;
        const btn = (act, sym, label, fn, extra) => el('button.cl-eb' + (extra ? '.' + extra : ''), { type: 'button', 'data-act': act, 'aria-label': label, title: label, on: { click: (e) => { e.stopPropagation(); fn(); } } }, sym);
        editBar.appendChild(btn('left', '◀', 'Früher', () => shift(-1)));
        editBar.appendChild(btn('right', '▶', 'Später', () => shift(1)));
        const grip = btn('drag', '⠿', 'Ziehen zum Verschieben', () => {}, 'cl-grip');
        grip.addEventListener('pointerdown', (e) => startDrag(e, sel));
        editBar.appendChild(grip);
        if (f.node.t === 'rep') {
          editBar.appendChild(btn('dec', '−', 'Einmal weniger', () => { E.setN(prog, sel, f.node.n - 1); changed(); }));
          editBar.appendChild(el('b.cl-en', `${f.node.n}×`));
          editBar.appendChild(btn('inc', '＋', 'Einmal mehr', () => { E.setN(prog, sel, f.node.n + 1); changed(); }));
        }
        editBar.appendChild(btn('del', '✕', 'Karte entfernen', () => removeSel(), 'cl-del'));
      }
      function highlight() {
        progEl.querySelectorAll('.is-run, .is-cur, .is-bad').forEach((n) => n.classList.remove('is-run', 'is-cur', 'is-bad'));
        hl.forEach((h, i) => {
          const id = h.id;
          const n = progEl.querySelector(`.cl-card[data-nid="${id}"], .cl-head[data-nid="${id}"]`);
          if (!n) return;
          const blk = n.classList.contains('cl-head') ? n.parentElement : n;
          blk.classList.add(h.bad ? 'is-bad' : (i === hl.length - 1 ? 'is-cur' : 'is-run'));
          if (i === hl.length - 1 && blk.scrollIntoView) { try { blk.scrollIntoView({ block: 'nearest', inline: 'nearest' }); } catch (e) { /* egal */ } }
        });
      }

      /* ---------- Bearbeiten ---------- */
      function changed() { stepRun = null; if (!busy) { resetWorld(); } hl = []; render(); }
      function selectNode(id) {
        if (busy) return;
        const f = E.find(prog, id);
        if (!f) return;
        sel = sel === id ? null : id;
        cur = sel ? { o: f.o, b: f.b, i: f.i + 1 } : cur;
        LT.sfx.play('click');
        render();
      }
      function addCard(kindStr) {
        if (busy) return;
        const node = E.make(kindStr);
        const at = E.list(prog, cur.o, cur.b) ? cur : { o: tab, b: null, i: prog[tab].length };
        const r = E.add(prog, at, node, undefined, tools);
        if (!r) { setMsg(E.why === 'nest' ? 'Eine Wiederhole-Karte in einer Wiederhole-Karte gibt es hier noch nicht.' : E.why === 'call' || (node.t === 'call' && tab === 'fn') ? 'In der Funktion darf kein Aufruf stehen.' : 'Das sind schon sehr viele Karten. Versuch es mit weniger.', 'info'); LT.sfx.play('wrong'); return; }
        cur = { o: r.o, b: r.b, i: r.i };
        sel = r.node.id;
        LT.sfx.play('pop');
        dismissTut();
        changed();
      }
      function shift(dir) { if (busy || !sel) return; if (E.shift(prog, sel, dir)) { const f = E.find(prog, sel); if (f) cur = { o: f.o, b: f.b, i: f.i + 1 }; LT.sfx.play('flip'); changed(); } }
      function removeSel() { if (busy || !sel) return; const at = E.remove(prog, sel); sel = null; if (at) cur = at; LT.sfx.play('flip'); changed(); }
      function clearAll() {
        if (busy) return;
        if (!E.count(prog)) return;
        prog.main.length = 0; prog.fn.length = 0; sel = null; cur = { o: tab, b: null, i: 0 }; LT.sfx.play('flip'); setMsg(''); changed();
      }

      /* Ziehen (Griff in der Bearbeiten-Leiste) */
      let drag = null;
      function startDrag(e, id) {
        if (busy || !id) return;
        e.preventDefault();
        const grip = e.currentTarget;
        const f = E.find(prog, id);
        if (!f) return;
        const ghost = el('div.cl-ghost', CARD[f.node.t].sym + ' ' + CARD[f.node.t].short);
        document.body.appendChild(ghost);
        try { grip.setPointerCapture(e.pointerId); } catch (err) { /* egal */ }
        drag = { id, ghost, target: null, grip };
        const place = (ev) => { ghost.style.left = ev.clientX + 'px'; ghost.style.top = ev.clientY + 'px'; };
        place(e);
        const clearMarks = () => progEl.querySelectorAll('.drop-before, .drop-after, .drop-end').forEach((n) => n.classList.remove('drop-before', 'drop-after', 'drop-end'));
        const move = (ev) => {
          place(ev);
          clearMarks();
          drag.target = null;
          const t = document.elementFromPoint(ev.clientX, ev.clientY);
          if (!t) return;
          const endZ = t.closest('.cl-end');
          if (endZ && progEl.contains(endZ)) { endZ.classList.add('drop-end'); drag.target = { o: endZ.dataset.o, b: endZ.dataset.b || null, i: null }; return; }
          const n = t.closest('.cl-card[data-nid], .cl-head[data-nid]');
          if (n && progEl.contains(n) && n.dataset.nid !== id) {
            const r = n.getBoundingClientRect();
            const after = ev.clientX > r.left + r.width / 2 && n.classList.contains('cl-card');
            const g = E.find(prog, n.dataset.nid);
            if (!g) return;
            (n.classList.contains('cl-head') ? n.parentElement : n).classList.add(after ? 'drop-after' : 'drop-before');
            drag.target = { o: g.o, b: g.b, i: g.i + (after ? 1 : 0) };
          }
        };
        const up = () => {
          grip.removeEventListener('pointermove', move);
          grip.removeEventListener('pointerup', up);
          grip.removeEventListener('pointercancel', cancel);
          ghost.remove();
          clearMarks();
          const t = drag && drag.target;
          drag = null;
          if (t) {
            const dst = E.list(prog, t.o, t.b);
            if (dst && E.moveTo(prog, id, { o: t.o, b: t.b, i: t.i == null ? dst.length : t.i }, tools)) { LT.sfx.play('flip'); const f2 = E.find(prog, id); if (f2) cur = { o: f2.o, b: f2.b, i: f2.i + 1 }; changed(); return; }
          }
          render();
        };
        const cancel = () => { grip.removeEventListener('pointermove', move); grip.removeEventListener('pointerup', up); grip.removeEventListener('pointercancel', cancel); ghost.remove(); clearMarks(); drag = null; };
        grip.addEventListener('pointermove', move);
        grip.addEventListener('pointerup', up);
        grip.addEventListener('pointercancel', cancel);
      }

      /* ---------- Ablauf ---------- */
      function stopRun() { runTok++; busy = false; stepRun = null; setCtl(); }
      function resetWorld() { view.reset(); hl = []; highlight(); }
      function setCtl() {
        [runBtn, stepBtn].forEach((b) => { b.disabled = false; });
        play.classList.toggle('is-busy', busy);
        clearBtn.disabled = busy;
        pal.querySelectorAll('button').forEach((b) => { b.disabled = busy || (b.dataset.kind === 'call' && tab === 'fn'); });
        runBtn.querySelector('.cl-ico').textContent = busy ? '⏸' : '▶';
        runBtn.querySelector('.cl-lbl').textContent = busy ? 'Halt' : 'Los!';
      }
      const progForRun = () => ({ main: prog.main, fn: prog.fn });
      function freshRun() { return C.run(L, progForRun()); }

      let lastGo = 0;
      async function runProgram(single) {
        if (finished) return;
        if (busy) { if (Date.now() - lastGo < 450) return; stopRun(); resetWorld(); setMsg(''); return; } // Los! während des Laufs = Halt (ein Doppeltipp zählt nicht als Halt)
        if (!E.count(prog)) { setMsg('Baue zuerst ein Programm: tippe unten auf die Karten.', 'info'); say('Baue zuerst ein Programm.'); LT.sfx.play('wrong'); return; }
        dismissTut();
        const my = ++runTok;
        lastGo = Date.now();
        let res, steps, i = 0;
        if (single && stepRun) { res = stepRun.res; steps = stepRun.steps; i = stepRun.i; }
        else { resetWorld(); res = freshRun(); steps = res.steps; if (single) stepRun = { res, steps, i: 0 }; }
        busy = true;
        setCtl();
        setMsg('');
        const alive = () => my === runTok && ctx.active && !finished;
        try {
          while (i < steps.length && alive()) {
            const s = steps[i++];
            hl = s.path.map((id, n) => ({ id, bad: false }));
            highlight();
            if (s.k === 'cmd') {
              await view.run(s.r, k());
              if (!alive()) return;
              if (single) { // ein Befehl je Tipp: nächste Nicht-Befehl-Schritte gleich mit anzeigen
                if (i >= steps.length) break;
                stepRun.i = i;
                busy = false; setCtl();
                return;
              }
            } else {
              await wait(s.k === 'if' ? 160 * k() : 60 * k());
            }
          }
          if (!alive()) return;
          stepRun = null;
          await outcome(res, steps);
        } finally {
          if (my === runTok) { busy = false; setCtl(); }
        }
      }

      async function outcome(res, steps) {
        const last = steps.length ? steps[steps.length - 1] : null;
        if (res.res === 'win') { await onWin(res); return; }
        fails++;
        const near = C.near(L, res.s);
        let text = '', tone = 'info';
        if (res.res === 'bump') {
          const ev = last && last.r && last.r.ev[0];
          const gate = ev && L.gate[ev.y * L.w + ev.x] && !res.s.o;
          const why = ev ? ev.why : 'wand';
          text = gate ? 'Aua! Das Tor ist noch zu. Tritt zuerst auf den Schalter.' : why === 'rand' ? 'Aua! Hier ist die Welt zu Ende.' : why === 'hoch' ? (tools.jump ? 'Aua! Das Feld ist zu hoch. Dafür gibt es SPRINGEN.' : 'Aua! Das Feld ist zu hoch.') : 'Aua! Da ist eine Wand.';
          tone = 'aua';
          hl = last ? last.path.map((id) => ({ id, bad: true })) : [];
          highlight();
        } else if (res.res === 'fall') {
          text = 'Platsch! Der Roboter ist im Wasser gelandet. Zurück zum Start.';
          tone = 'aua';
          hl = last ? last.path.map((id) => ({ id, bad: true })) : [];
          highlight();
        } else if (res.res === 'limit') text = 'Der Roboter ist sehr lange gelaufen. Hört dein Programm irgendwann auf?';
        else {
          const onGoal = res.s.y * L.w + res.s.x === L.goal;
          if (onGoal && near.missing > 0) text = near.missing === 1 ? 'Fast! Ein Kristall fehlt noch.' : `Fast! Es fehlen noch ${near.missing} Kristalle.`;
          else if (near.near) text = 'Fast geschafft! Nur noch ein kleines Stück bis zum Ziel.';
          else text = 'Das Ziel ist noch nicht erreicht. Probier etwas anderes oder tippe auf Tipp.';
        }
        if (res.res === 'bump' || res.res === 'fall') { if (near.near) text += ' Fast geschafft!'; }
        setMsg(text, tone, true);
        say(text.replace(/!? ?Zurück zum Start\./, ''));
        if (fails === 3 && !wrongSent) { wrongSent = true; ctx.wrong(null, { say: '', keep: true }); }
        await wait(1100 * k());
        if (!ctx.active || finished) return;
        if (res.res === 'fall' || res.res === 'bump' || res.res === 'end' || res.res === 'limit') { view.reset(); }
        if (fails >= 3 && !won) setMsg(text + ' Tipp: Tippe auf die Glühbirne, dann bekommst du Hilfe.', tone, true);
      }

      async function onWin(res) {
        won = true;
        hl = [];
        highlight();
        const cards = E.count(prog);
        const st = C.stars(cards, entry.par);
        const weak = fails > 2 || tips > 2;
        const firstWin = !reported;
        await view.cheer(k());
        if (!ctx.active) return;
        let out = null;
        if (firstWin) {
          reported = true;
          const rep = K.report(skillKey, !weak);
          if (entry.kind === 'campaign') out = C.record(cd, { index: entry.index, stars: st, good: !weak, lv: rep.lv });
          else out = C.record(cd, { gen: true });
          save();
          ctx.track(skillKey, !weak);
          ctx.correct(viewHost, { say: '', praise: false, pause: 0 });
        } else if (entry.kind === 'campaign') {
          out = C.record(cd, { index: entry.index, stars: st, good: false, lv: 0 });
          save();
        }
        showWin(st, cards, out);
      }

      function showWin(st, cards, out) {
        const better = st < 3;
        const lines = [];
        lines.push(el('div.cl-win-stars', { 'aria-label': `${st} von 3 Sternen` }, ...[1, 2, 3].map((n) => el('span.cl-star' + (n <= st ? '.on' : ''), '★'))));
        lines.push(el('div.cl-win-t', st === 3 ? 'Perfekt!' : st === 2 ? 'Sehr gut!' : 'Geschafft!'));
        lines.push(el('div.cl-win-s', `${cards} ${plural(cards, 'Karte', 'Karten')}` + (cards > entry.par ? `. Es geht mit ${entry.par}.` : '. Besser geht es nicht!')));
        if (out && out.newSkins && out.newSkins.length) lines.push(el('div.cl-win-skin', botPicture(C.skinById(out.newSkins[0]), 36), el('span', `Neuer Roboter: ${C.skinById(out.newSkins[0]).name}!`)));
        if (out && out.unlocked && out.unlocked.length && entry.kind === 'campaign') lines.push(el('div.cl-win-skin', '🔓 Ein neues Level ist frei.'));
        const acts = el('div.cl-win-acts');
        const again = better ? el('button.cl-btn', { type: 'button', 'data-act': 'better', on: { click: () => { win.remove(); won = false; finished = false; resetWorld(); } } }, 'Mit weniger Karten') : null;
        const nextB = el('button.cl-btn.cl-primary.cl-continue', { type: 'button', 'data-act': 'continue', on: { click: () => leave('solved') } }, 'Weiter');
        if (again) acts.appendChild(again);
        acts.appendChild(nextB);
        lines.push(acts);
        const win = el('div.cl-win', { role: 'dialog', 'aria-label': 'Geschafft' }, el('div.cl-win-card', ...lines));
        play.appendChild(win);
        ctx.testSolve(() => nextB.click());
        ctx.markTest(nextB);
        say(st === 3 ? 'Perfekt! Drei Sterne.' : st === 2 ? 'Sehr gut! Zwei Sterne.' : 'Geschafft!');
        nextB.focus({ preventScroll: true });
      }

      /* ---------- Tipp ---------- */
      function sameNode(a, b) { return JSON.stringify(C.strip(a)) === JSON.stringify(C.strip(b)); }
      function giveTip() {
        if (busy || finished) return;
        const sol = entry.sol;
        let text = '';
        let target = null;
        const mine = { main: prog.main.map(C.strip), fn: prog.fn.map(C.strip) };
        const fnSol = (sol.fn || []);
        const fnPrefix = fnSol.length && mine.fn.length <= fnSol.length && mine.fn.every((n, i) => sameNode(n, fnSol[i]));
        const h = C.hint(L, mine, sol);
        const head = (n) => (n.t === 'rep' ? `eine Wiederhole-Karte (${n.n}-mal)` : n.t === 'if' ? `eine Wenn-Karte (${condLabel(n.c)})` : describe(n));
        if (fnSol.length && mine.fn.length < fnSol.length && fnPrefix && (!h || h.node.t === 'call' || !mine.main.length)) {
          const n = fnSol[mine.fn.length];
          text = `Tipp: In Funktion A fehlt noch eine Karte: ${n.t === 'rep' || n.t === 'if' ? head(n) : describe(n)}.`;
          target = n.t === 'rep' ? 'rep' : n.t === 'if' ? 'if' : n.t;
          tab = 'fn'; cur = { o: 'fn', b: null, i: prog.fn.length }; sel = null; render();
        } else if (h) {
          const n = h.node;
          target = n.t;
          if (tab !== 'main') { tab = 'main'; render(); }
          // Cursor: hinter die Karten, die schon stimmen (bei einem angefangenen Block: ans Ende von dessen Inhalt)
          let list = prog.main, owner = { o: 'main', b: null };
          for (let k = 0; k + 1 < (h.path || []).length; k += 2) { const nd = list[h.path[k]]; const part = h.path[k + 1]; if (!nd) break; owner = { o: nd.id, b: part }; list = part === 'b' ? nd.b : part === 'y' ? nd.y : nd.n; }
          if (h.why === 'solution') {
            text = (h.path && h.path.length ? `Tipp: In der Karte passt als Nächstes ${head(n)}.` : `Tipp: Als Nächstes passt ${head(n)}.`);
            cur = { o: owner.o, b: owner.b, i: list.length };
          } else if (h.why === 'path') {
            text = `Tipp: Dein Anfang passt. Als Nächstes: ${describe(n)}.`;
            cur = { o: 'main', b: null, i: prog.main.length };
          } else {
            text = `Tipp: Ab Karte ${h.index + 1} stimmt etwas nicht. Versuch dort: ${describe(n)}.`;
            cur = { o: 'main', b: null, i: prog.main.length };
          }
          render();
        } else {
          text = fnSol.length && !fnPrefix ? 'Tipp: Schau dir deine Funktion A noch einmal an.' : 'Dein Programm sieht vollständig aus. Tippe auf Los!';
        }
        tips++;
        setMsg(text, 'tip', true);
        say(text);
        LT.sfx.play('pop');
        const b = target && palBtns[target];
        if (b) { ctx.hint(b); ctx.timeout(() => ctx.unhint(b), 2600); b.scrollIntoView && b.scrollIntoView({ block: 'nearest' }); }
      }

      /* ---------- Einführung ---------- */
      let tutShown = false;
      function dismissTut() { if (msg.classList.contains('is-tut') || msg.classList.contains('is-goal')) { clearTimeout(msgTimer); msg.className = 'cl-msg'; msg.textContent = ''; } } // Zielhinweis und Einführung räumen das Spielfeld beim ersten Handgriff
      function showTut() {
        const text = entry.tut || '';
        if (!text) { setMsg(goal, 'info', true); msg.classList.add('is-goal'); return; }
        tutShown = true;
        setMsg(text, 'tut', true);
        msg.classList.add('is-tut');
        say(text);
        if (entry.stage === 1 && entry.index === 0) { const b = palBtns.F; if (b) { ctx.hint(b); ctx.timeout(() => ctx.unhint(b), 4000); } }
      }

      /* ---------- Ende ---------- */
      function leave(how) {
        if (finished && how !== 'solved') return;
        if (how === 'solved' && finished) return;
        finished = true;
        stopRun();
        clearTimeout(msgTimer);
        killView();
        resolve(how);
      }

      /* ---------- Test-Löser ---------- */
      function loadSolution() {
        const p = E.progWithIds(entry.sol);
        prog.main = p.main; prog.fn = p.fn || [];
        tab = 'main'; sel = null; cur = { o: 'main', b: null, i: prog.main.length };
        render();
      }
      ctx.testSolve(() => {
        if (busy || finished) return;
        if (!E.count(prog) || C.fmt(progForRun()) !== C.fmt(entry.sol)) loadSolution();
        runProgram(false);
      });

      /* ---------- Schnittstelle für Tests ---------- */
      const ui = {
        entry, prog, view, get tab() { return tab; }, get sel() { return sel; }, get cur() { return cur; }, get fails() { return fails; }, get tips() { return tips; },
        get busy() { return busy; }, loadSolution, render, add: addCard, run: runProgram, giveTip,
      };
      K.codeUI = K.codeUI || {};
      K.codeUI.cur = ui;

      render();
      showTut();
      ctx.setInstruction('Baue ein Programm aus Karten und tippe auf Los!');
      setCtl();
    });
  }

  /* ====================================================================
     Aufgabe = ein Level
     ==================================================================== */
  async function task(ctx) {
    for (;;) {
      const entry = await levelScreen(ctx);
      if (!ctx.active) return;
      const how = await playLevel(ctx, entry);
      if (!ctx.active) return;
      if (how === 'solved') return;
    }
  }

  LT.registerGame({
    id: 'code-labor',
    area: 'tueftler',
    kind: 'spiel',
    title: 'Code-Labor',
    icon: '🤖',
    levels: 8,
    rounds: 3,
    grade: 4,
    stages: ['klasse4'],
    adaptive: 'k4',
    noDemo: true,
    skillKeys: C.SKILLS,
    parent: {
      skill: 'Programmieren: Reihenfolge, Schleifen, Bedingungen, Funktionen und räumliches Denken',
      goal: 'Ihr Kind steuert einen kleinen Roboter durch eine Welt aus Blöcken (Boden in verschiedenen Höhen, Wasser, Mauern, Kristalle, Schalter und Tore). Dafür baut es ein Programm aus Befehlskarten: Vorwärts, Drehen, Springen, später Wiederhole n-mal, Wenn-Bedingungen und eine eigene Funktion. So lernt es, Schritte in die richtige Reihenfolge zu bringen, Muster zu erkennen, Programme kurz zu halten und Fehler zu suchen. Das ist informatische Bildung im Sinne des LehrplanPLUS Bayern (Algorithmen, Muster) und trainiert das räumliche Vorstellungsvermögen. Fehler sind harmlos: Der Roboter stößt „Aua“ an oder fällt ins Wasser und beginnt wieder am Start. Weniger Karten geben mehr Sterne.',
      levels: [
        'Welt 1 und 2: Befehle in die richtige Reihenfolge bringen, Springen und Stufen',
        'Welt 3 und 4: Wiederhole n-mal, später Schleifen in Schleifen (Muster)',
        'Welt 5 und 6: Wenn-Bedingungen (Wand, Lücke, Kristall voraus), Schalter und Tore',
        'Welt 7 und 8: eigene Funktion; alles zusammen',
        'Danach: endlos neue Level passend zum Können',
      ],
      tip: 'Lassen Sie Ihr Kind erklären, was der Roboter tut, bevor es auf Los tippt („Was passiert bei der dritten Karte?“). Mit der Schritt-Taste lässt sich ein Programm Karte für Karte nachverfolgen. Ein Programm mit weniger Karten ist oft ein Muster, das sich wiederholt: Danach fragen lohnt sich.',
    },
    task,
  });
})();
