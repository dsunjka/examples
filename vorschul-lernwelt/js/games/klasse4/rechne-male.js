/* ==========================================================================
   Spiel „Rechne & male“ 🎨 (Mal-Atelier, Klasse 4, kreativ).

   Ein Bild ist in Felder zerlegt. Jedes Feld trägt eine Rechenaufgabe (aus dem Kopfrechen-Dojo, auf der Stufe des Kindes). Eine Farbtabelle
   neben dem Bild sagt, welches Ergebnis zu welcher Farbe gehört („20 bis 29 = Türkis“). Feld antippen → Aufgabe lösen (Zahlenblock) →
   das Feld färbt sich selbst in der richtigen Farbe. Falsch: ein Tipp und ein zweiter Versuch, dann die Lösung – das Feld wird trotzdem
   bunt, der Fehler kommt „morgen“ im Dojo wieder (K.report). Ein fertiges Bild kommt in die Galerie (profile.k4.gallery.rm) und bringt
   beim ersten Mal je Motiv ein Kartenpaket, danach Glanzpunkte. Gespeichert wird nach jedem Feld (Speichern + Sicherung sofort).

   Berührung: nur Antippen (kein Hover, kein Doppelklick), Zahlenblock statt Tastatur. Logik: rechne-male-logik.js, Motive: rechne-male-motive.js.
   ========================================================================== */
(function () {
  'use strict';
  const LT = window.LT;
  const U = LT.util;
  const el = U.el;
  const W = LT.werk;
  const K = LT.k4;
  const D = K.dojo;
  const RM = K.rm;
  const G = K.mal.rm;
  const NS = 'http://www.w3.org/2000/svg';

  const BLANK = '#f6f2e8'; // leere Fläche (Papier)
  const dateText = (ms) => { try { return new Date(ms).toLocaleDateString('de-DE', { day: 'numeric', month: 'long' }); } catch (e) { return ''; } };
  const spoken = (t) => String(t.q).replace(/ · /g, ' mal ').replace(/ : /g, ' geteilt durch ').replace(/ − /g, ' minus ').replace(/−/g, 'minus ').replace(/□/g, 'wie viel').replace(/\./g, '');
  const noun = (m) => m.name.replace(/^(der|die|das) /, '');

  /**
   * Bild als SVG. filled: Menge der gefärbten Felder (oder 'all'); tasks: Karte Feld → Aufgabe (nur dann mit Beschriftung).
   * → { svg, regs: [<g> je Feld] }
   */
  function boardSVG(motif, filled, tasks, cls) {
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 200 200');
    svg.setAttribute('class', cls || 'rm-board');
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', motif.name);
    let html = '';
    motif.regions.forEach((r, i) => {
      const on = filled === 'all' || (filled && filled.has(i));
      html += `<g class="rm-reg${on ? ' is-on' : ''}" data-i="${i}" fill="${on ? motif.pal[r[0]][0] : BLANK}">${r[1]}</g>`;
    });
    html += `<g class="rm-deco">${motif.deco || ''}</g>`;
    svg.innerHTML = html;
    const regs = [...svg.querySelectorAll('.rm-reg')];
    if (tasks) {
      const lab = document.createElementNS(NS, 'g');
      lab.setAttribute('class', 'rm-labels');
      motif.regions.forEach((r, i) => {
        const t = tasks[i];
        if (!t || (filled && filled !== 'all' && filled.has(i))) return;
        const L = RM.layoutLabel(t.q, r[4], r[5]) || RM.layoutLabel(t.q, r[4], r[5], 6);
        if (!L) return;
        const text = document.createElementNS(NS, 'text');
        text.setAttribute('class', 'rm-label');
        text.setAttribute('font-size', String(L.fs));
        text.setAttribute('text-anchor', 'middle');
        text.setAttribute('data-i', String(i));
        const y0 = r[3] - ((L.lines.length - 1) * L.fs * 1.16) / 2 + L.fs * 0.35;
        L.lines.forEach((line, n) => {
          const ts = document.createElementNS(NS, 'tspan');
          ts.setAttribute('x', String(r[2]));
          ts.setAttribute('y', String(Math.round((y0 + n * L.fs * 1.16) * 10) / 10));
          ts.textContent = line;
          text.appendChild(ts);
        });
        lab.appendChild(text);
      });
      svg.appendChild(lab);
    }
    return { svg, regs };
  }
  RM.boardSVG = boardSVG;

  /** Farbtabelle: Zeile je Ergebnisbereich. */
  function colorTable(motif, b) {
    const t = el('div.rm-table', { role: 'list', 'aria-label': 'Farbtabelle: Ergebnis und Farbe' });
    motif.pal.forEach(([hex, name], i) => {
      t.appendChild(el('div.rm-row', { role: 'listitem', 'data-slot': String(i) },
        el('i.rm-dot', { style: { background: hex }, 'aria-hidden': 'true' }),
        el('span.rm-rng', RM.rangeText(b, i)),
        el('span.rm-nm', name)));
    });
    return t;
  }

  LT.registerGame({
    id: 'rechne-male',
    area: 'werkstatt',
    kind: 'kreativ',
    title: 'Rechne & male',
    icon: '🎨',
    type: 'free',
    levels: 1,
    grade: 4,
    stages: ['klasse4'],
    noDemo: true,
    skillKeys: RM.SKILLS,
    parent: {
      skill: 'Kopfrechnen (Einmaleins, Teilen, Rechentricks, Plus und Minus) mit Malen verbinden',
      goal: 'Ihr Kind rechnet Aufgaben aus dem Kopfrechen-Dojo (auf seiner aktuellen Stufe) und malt damit Bilder: Jedes Feld im Bild hat eine Aufgabe, das Ergebnis bestimmt die Farbe laut Farbtabelle. Wer richtig rechnet, bekommt ein schönes Bild; Fehler zeigen einen Tipp, kommen am nächsten Tag im Dojo wieder und zählen für die Fertigkeiten genauso wie im Dojo. Fertige Bilder bleiben in der Galerie.',
      levels: ['Eine Stufe: Die Aufgaben passen sich der Stufe in „Einmaleins“, „Teilen“, „Plus und Minus im Kopf“ und „Rechentricks“ an; 11 Bilder (Mandala, Rakete, Stadt, Heißluftballon, Schmetterling, Roboter, Leuchtturm, Burg, Lokomotive, Berge, Haus)'],
      tip: 'Fragen Sie nach dem Malen: „Welche Aufgabe war die schwerste?“ und „Wie hast du das gerechnet?“. Ein angefangenes Bild wartet auf Ihr Kind, es geht nichts verloren.',
    },

    play(ctx) {
      return new Promise((resolve) => {
        let finished = false;
        let cur = null; // { id, w, motif, tasks }
        let pad = null;
        const overlays = new Set();
        ctx.onCleanup(() => { if (pad) pad.destroy(); overlays.forEach((o) => o.remove()); });

        function finish() {
          if (finished) return;
          finished = true;
          LT.sfx.play('win');
          const n = G.done().length;
          ctx.say(n ? 'Wunderschön! Deine Bilder sind in der Galerie.' : 'Bis bald! Dein Bild wartet auf dich.').then(() => resolve({}));
        }
        const track = (ov) => { overlays.add(ov); const rm = ov.remove; ov.remove = function () { overlays.delete(ov); rm.call(ov); }; return ov; };
        const screen = (cls, scroll) => {
          if (pad) { pad.destroy(); pad = null; }
          U.clear(ctx.stage);
          ctx.stage.className = 'stage rm-stage' + (scroll ? ' scroll' : '') + (cls ? ' ' + cls : '');
          ctx.stage.removeAttribute('style');
        };

        /* ---------- Bilderauswahl ---------- */
        function showPicker(first) {
          cur = null;
          screen('rm-pick-stage', true);
          const grid = el('div.rm-grid');
          RM.motifs().forEach((m) => {
            const open = G.open(m.id);
            const n = G.doneCount(m.id);
            const w = open ? open.w : null;
            const filled = w ? G.filled(w) : n ? 'all' : new Set();
            const { svg } = boardSVG(m, filled, null, 'rm-thumb-svg');
            const sub = open ? `Weitermalen · ${G.filled(w).size} von ${m.regions.length}` : n ? `${n} fertig · nochmal` : 'Neu';
            const card = el('button.rm-card' + (open ? '.is-open' : n ? '.is-done' : ''), { type: 'button', 'data-motif': m.id, 'aria-label': `${m.name}: ${sub}` },
              el('span.rm-thumb', svg), el('span.rm-card-name', m.name), el('span.rm-card-sub', sub));
            card.addEventListener('click', () => { LT.sfx.play('click'); openWork(m.id); });
            grid.appendChild(card);
          });
          const gal = el('button.rm-btn', { type: 'button', 'data-act': 'gallery', on: { click: () => { LT.sfx.play('click'); showGallery(); } } }, U.emoji('🖼️'), el('span', `Galerie${G.done().length ? ' (' + G.done().length + ')' : ''}`));
          const done = el('button.rm-btn.rm-primary', { type: 'button', 'data-act': 'done', on: { click: () => { LT.sfx.play('click'); finish(); } } }, U.emoji('✅'), el('span', 'Fertig'));
          ctx.stage.append(el('div.rm-pick', el('div.rm-top', el('h2.rm-title', 'Rechne & male'), el('div.rm-top-btns', gal, done)), grid));
          ctx.instruct(first ? 'Such dir ein Bild aus. Jedes Feld hat eine Rechenaufgabe, das Ergebnis bestimmt die Farbe.' : 'Welches Bild möchtest du malen?');
          ctx.testSolve(() => solveAll());
        }

        /* ---------- Arbeit öffnen ---------- */
        function openWork(motifId) {
          const motif = RM.motif(motifId);
          if (!motif) return;
          const e = G.open(motifId);
          if (e) {
            const w = e.w;
            let again = false;
            if (!RM.checkBounds(w.b)) { w.b = RM.makeBounds(); again = true; }
            cur = { id: e.id, w, motif };
            cur.tasks = RM.tasksFor(w, motif, { reroll: again });
            K.mal.persist();
          } else {
            const s = RM.start(motifId);
            cur = { id: s.id, w: s.w, motif };
            cur.tasks = RM.tasksFor(s.w, motif);
          }
          showBoard(-1, true);
        }

        /* ---------- Bild mit Tabelle ---------- */
        function showBoard(popIdx, announce) {
          const w = G.read(cur.id) || cur.w;
          cur.w = w;
          const filled = G.filled(w);
          screen('rm-work-stage');
          const { svg, regs } = boardSVG(cur.motif, filled, cur.tasks, 'rm-board');
          regs.forEach((g) => {
            const i = Number(g.dataset.i);
            if (i === popIdx) g.classList.add('rm-pop');
            if (filled.has(i)) return;
            g.addEventListener('pointerdown', () => g.classList.add('is-press'));
            ['pointerup', 'pointercancel', 'pointerleave'].forEach((ev) => g.addEventListener(ev, () => g.classList.remove('is-press')));
            g.addEventListener('click', () => { if (ctx.active && cur.tasks[i]) { LT.sfx.play('tap'); showTask(i); } });
          });
          const wrap = el('div.rm-boardwrap', svg);
          const total = cur.motif.regions.length;
          const bar = el('div.rm-bar', { role: 'progressbar', 'aria-valuemin': '0', 'aria-valuemax': String(total), 'aria-valuenow': String(filled.size) }, el('i', { style: { width: `${Math.round((100 * filled.size) / total)}%` } }));
          const back = el('button.rm-btn', { type: 'button', 'data-act': 'pictures', 'aria-label': 'Andere Bilder', on: { click: () => { LT.sfx.play('click'); showPicker(false); } } }, U.emoji('🖼️'), el('span', 'Bilder'));
          const side = el('div.rm-side',
            el('div.rm-head', el('b.rm-name', cur.motif.name), el('span.rm-count', `${filled.size} von ${total} Feldern`)),
            bar,
            colorTable(cur.motif, w.b),
            el('p.rm-hint', 'Tippe auf ein Feld, rechne – das Ergebnis bestimmt die Farbe.'),
            back);
          ctx.stage.appendChild(el('div.rm-work', wrap, side));
          W.fit(ctx, wrap, svg, 1, 900);
          if (announce) ctx.instruct(`${U.cap(cur.motif.name)}. Tippe auf ein Feld und rechne. In der Tabelle steht, welche Farbe zum Ergebnis gehört.`);
          else ctx.setInstruction('Tippe auf ein Feld und rechne. In der Tabelle steht, welche Farbe zum Ergebnis gehört.');
          ctx.testSolve(() => solveAll());
        }

        /* ---------- Aufgabe ---------- */
        function showTask(i) {
          const t = cur.tasks[i];
          const reg = cur.motif.regions[i];
          const slot = reg[0];
          const [hex, colName] = cur.motif.pal[slot];
          const def = D.byId(t.skill);
          const lvBefore = K.level(t.skill);
          screen('rm-task-stage', true);
          const wrap = el('div.k4-dojo.rm-task');
          const pips = el('span.k4-pips', { 'aria-hidden': 'true' });
          for (let n = 1; n <= K.MAX_LEVEL; n++) pips.appendChild(el('i' + (n <= lvBefore ? '.on' : '')));
          const chip = el('div.k4-chip', U.emoji(def.icon), el('span.k4-chip-name', def.title), el('span.k4-chip-lv', `Stufe ${lvBefore}`), pips,
            t.review ? el('span.k4-chip-review', 'Wiederholung von gestern') : null);
          const q = el('div.k4-q' + (t.q.length > 26 ? '.is-long' : ''), { role: 'heading', 'aria-level': '2' }, t.q);
          const fbEl = el('div.k4-fb', { role: 'status', 'aria-live': 'polite' });
          const fb = (kind, ...kids) => { fbEl.className = 'k4-fb' + (kind ? ' is-' + kind : ''); U.clear(fbEl); kids.forEach((k) => k && fbEl.appendChild(typeof k === 'string' ? document.createTextNode(k) : k)); };
          const back = el('button.rm-btn.rm-back', { type: 'button', 'data-act': 'back', 'aria-label': 'Zurück zum Bild', on: { click: () => { LT.sfx.play('click'); showBoard(-1); } } }, U.emoji('◀️'), el('span', 'Zum Bild'));
          wrap.appendChild(el('div.k4-left', back, chip, q, fbEl));
          pad = K.keypad({ fields: [''], onSubmit: (vals) => submit(vals) });
          wrap.appendChild(pad.el);
          ctx.stage.appendChild(wrap);
          ctx.instruct(spoken(t));
          ctx.testSolve(() => { pad.set(0, String(t.a)); pad.press('ok'); });

          let attempts = 0;
          let busy = false;
          const swatch = () => el('i.rm-dot.is-inline', { style: { background: hex }, 'aria-hidden': 'true' });

          async function submit(vals) {
            if (busy || !ctx.active) return;
            busy = true;
            const ok = D.check(t, vals.map(Number));
            if (ok) {
              pad.lock(true);
              fb('ok', 'Richtig! ', `${K.fmt(t.a)} gehört zu`, swatch(), `${colName}.`);
              await ctx.correct(q, { praise: false, say: '' });
              if (!ctx.active) return;
              await ctx.sleep(300);
              complete(attempts === 0);
              return;
            }
            attempts++;
            await ctx.wrong(q, { say: '', keep: true });
            if (!ctx.active) return;
            if (attempts === 1) {
              fb('tip', el('b', 'So geht’s: '), t.tip);
              wrap.classList.add('is-hint');
              pad.clear();
              busy = false;
              return;
            }
            pad.lock(true);
            wrap.classList.add('is-hint', 'is-miss');
            fb('miss', el('b', 'Die Lösung: '), K.fmt(t.a), el('br'), t.tip, el('br'), `${K.fmt(t.a)} gehört zu`, swatch(), `${colName} – das Feld wird trotzdem bunt.`);
            const next = el('button.k4-next', { type: 'button', on: { click: () => { LT.sfx.play('click'); complete(false); } } }, 'Weiter');
            wrap.appendChild(next);
            ctx.testSolve(() => next.click());
            next.focus({ preventScroll: true });
          }

          function complete(firstTry) {
            if (!ctx.active) return;
            const rep = K.report(t.skill, firstTry, { k: t.k, p: t.p, review: !!t.review });
            try { ctx.track(t.skill, firstTry); } catch (e) { /* egal */ }
            const allDone = RM.fill(cur.id, i);
            delete cur.tasks[i];
            if (rep.change > 0 && rep.newMax) LT.ui.toast(`Stufe ${rep.lv} in „${def.title}“`, 1800, { say: false });
            if (allDone) { pictureDone(); return; }
            if (rep.change !== 0) cur.tasks = RM.reroll(cur.id) || cur.tasks; // neue Stufe: die übrigen Felder bekommen passende Aufgaben
            showBoard(i);
          }
        }

        /* ---------- Bild fertig ---------- */
        function pictureDone() {
          const res = RM.finish(cur.id);
          const w = G.read(cur.id);
          LT.sfx.play('win');
          const motif = cur.motif;
          screen('rm-work-stage');
          const { svg } = boardSVG(motif, 'all', null, 'rm-board');
          const wrap = el('div.rm-boardwrap', svg);
          ctx.stage.appendChild(el('div.rm-work', wrap, el('div.rm-side')));
          W.fit(ctx, wrap, svg, 1, 900);
          const rewards = [];
          if (res && res.pack) rewards.push(el('p.rm-reward', U.emoji('🎁'), ' Ein Kartenpaket wartet im Forscher-Album!'));
          else if (res && res.shine) rewards.push(el('p.rm-reward', U.emoji('✨'), ` ${res.shine} Glanzpunkte für dein Bild!`));
          const ov = track(LT.ui.overlay([
            el('h2', `Fertig! ${U.cap(motif.name)} ist bunt.`),
            el('div.rm-done-pic', boardSVG(motif, 'all', null, 'rm-thumb-svg').svg),
            ...rewards,
            el('p.rm-sub', `${dateText(w && w.d) || 'Heute'} · in der Galerie gespeichert`),
            el('div.actions',
              LT.ui.button('Neues Bild', () => { ov.remove(); showPicker(false); }, { icon: '🎨', cls: 'btn-primary', big: true }),
              LT.ui.button('Galerie', () => { ov.remove(); showGallery(); }, { icon: '🖼️', big: true }),
              LT.ui.button('Fertig', () => { ov.remove(); finish(); }, { icon: '✅', cls: 'btn-green', big: true })),
          ], { className: 'rm-overlay' }));
          ctx.say(`Fertig! ${U.cap(motif.name)} ist bunt.`);
          ctx.testSolve(() => { ov.remove(); finish(); });
        }

        /* ---------- Galerie ---------- */
        function showGallery() {
          cur = null;
          screen('rm-gal-stage', true);
          const list = G.done();
          const grid = el('div.rm-grid.is-gallery');
          list.forEach(({ id, w }) => {
            const m = RM.motif(w.m);
            if (!m) return;
            const card = el('button.rm-card.is-done', { type: 'button', 'data-id': id, 'aria-label': `${m.name}, fertig am ${dateText(w.d)}` },
              el('span.rm-thumb', boardSVG(m, 'all', null, 'rm-thumb-svg').svg), el('span.rm-card-name', m.name), el('span.rm-card-sub', dateText(w.d)));
            card.addEventListener('click', () => { LT.sfx.play('click'); bigView(m, w); });
            grid.appendChild(card);
          });
          const back = el('button.rm-btn', { type: 'button', 'data-act': 'pictures', on: { click: () => { LT.sfx.play('click'); showPicker(false); } } }, U.emoji('◀️'), el('span', 'Bilder'));
          ctx.stage.append(el('div.rm-pick', el('div.rm-top', el('h2.rm-title', 'Galerie'), el('div.rm-top-btns', back)),
            list.length ? grid : el('p.rm-empty', 'Hier erscheinen deine fertigen Bilder. Male dein erstes!')));
          ctx.instruct(list.length ? 'Das sind deine fertigen Bilder. Tippe eins an, dann siehst du es groß.' : 'Hier erscheinen deine fertigen Bilder.');
          ctx.testSolve(() => solveAll());
        }

        function bigView(m, w) {
          const { svg } = boardSVG(m, 'all', null, 'rm-board');
          const wrap = el('div.rm-big', svg);
          const ov = track(LT.ui.overlay([
            el('h2', `${U.cap(m.name)} · ${dateText(w.d)}`),
            wrap,
            el('div.actions', LT.ui.button('Schließen', () => ov.remove(), { icon: '✅', cls: 'btn-primary', big: true })),
          ], { className: 'rm-overlay.rm-bigview', cancel: () => ov.remove() }));
          const fit = () => { const s = Math.floor(Math.min(wrap.clientWidth, wrap.clientHeight)); if (s > 0) { svg.style.width = s + 'px'; svg.style.height = s + 'px'; } };
          fit();
          requestAnimationFrame(fit);
          ctx.listen(window, 'resize', fit);
        }

        /* ---------- Testmodus: ein Bild vollständig malen ---------- */
        function solveAll() {
          if (finished) return;
          if (!cur) {
            const m = RM.motifs()[0];
            const e = G.open(m.id);
            if (e) cur = { id: e.id, w: e.w, motif: m, tasks: {} };
            else { const s = RM.start(m.id); cur = { id: s.id, w: s.w, motif: m, tasks: {} }; }
          }
          const motif = cur.motif;
          let allDone = false;
          motif.regions.forEach((r, i) => { allDone = RM.fill(cur.id, i) || allDone; });
          RM.finish(cur.id);
          finish();
        }

        showPicker(true);
      });
    },
  });
})();
