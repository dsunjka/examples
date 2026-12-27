/* ==========================================================================
   Spiel „Lese-Expedition“ 🧭 (Deutsch, Klasse 4): eine ruhige Übung zum Dranbleiben (docs/konzentration/KONZEPT.md 3.3).

   Ablauf: ein Thema aus dreien wählen → einen Wenn-dann-Plan wählen → mehrere Texte lesen und Fragen dazu beantworten → ab Stufe 3 Fragen, die zwei Texte
   verbinden → Rückblick auf den Plan → Abschlusskarte.
   - Beim Lesen steht nur „Text 2 von 3“ dabei, keine Frage. Bis Stufe 4 kommen die Fragen nach jedem Text, ab Stufe 5 erst nach allen.
   - Bei den Fragen ist der Text zugeklappt. „Nachschauen“ öffnet ihn an der letzten Leseposition, so oft das Kind will; das ist kein Fehler.
   - Erster Fehler: Der Text öffnet sich, der Absatz mit der Antwort ist markiert. Zweiter Fehler: die Lösung mit der Stelle im Text. Weiter geht es nur auf Tipp.
   - Keine Uhr, keine Serie, kein Rekord. Zwischenstand nach jedem Text und jeder Frage („Weitermachen?“ macht die Engine).
   Eine Aufgabe der Engine = eine Etappe (die Fragen zu einem Text bzw. die Verbindungsfragen). Auswahl, Längen, Gelesen-Merker: lese-expedition-tasks.js.

   ctx.round = { e: Expedition (X.baue), plan, bekannt, pos: { Text: 0..1 }, ok, n, hilft }          (reines JSON)
   ctx.merke = { l: Texte dieser Etappe gelesen, i: Fragen beantwortet, ok: davon gleich richtig }    (Angefangenes in der Etappe)
   ========================================================================== */
(function () {
  'use strict';
  const LT = window.LT;
  const U = LT.util;
  const el = U.el;
  const K = LT.k4;
  const G = K.lese;
  const X = K.expedition;
  const LD = K.ld;

  const btn = (cls, on, attrs, ...kids) => el('button' + cls, Object.assign({ type: 'button', on: { click: on } }, attrs || {}), ...kids);

  /** Neuer Bildschirm in der Bühne; liefert fertig (Promise) und ende(wert). */
  function schirm(ctx, node, text) {
    U.clear(ctx.stage);
    ctx.stage.classList.add('scroll');
    ctx.stage.appendChild(node);
    ctx.stage.scrollTop = 0;
    if (text) ctx.instruct(text);
    K.settle(node); // Doppeltippen auf den vorigen Knopf trifft nicht den neuen Bildschirm
    let ende;
    const fertig = new Promise((r) => { ende = (v) => { if (ctx.active) r(v); }; });
    return { fertig, ende };
  }
  const loese = (ctx, b) => { ctx.testSolve(() => b.click()); ctx.markTest(b); };

  /* ---------------- Thema und Plan wählen ---------------- */
  function themenWahl(ctx) {
    const a = X.angebot(ctx.level);
    const s = X.STUFEN[ctx.level];
    const box = el('div.k4-pick.lx-wahl', el('h2.k4-pick-title', a.themen.length > 1 ? 'Wohin geht deine Lese-Expedition?' : 'Diese Lese-Expedition wartet auf dich'));
    if (a.bekannt) box.appendChild(el('p.lx-hinweis', 'Alle passenden Texte hast du in den letzten Wochen schon gelesen. Heute kannst du bekannte Texte noch einmal genauer lesen.'));
    const grid = el('div.lx-karten.n' + a.themen.length);
    box.appendChild(grid);
    const sch = schirm(ctx, box, 'Wohin geht deine Lese-Expedition?');
    a.themen.forEach((w) => {
      const t = X.thema(w.thema);
      const n = Math.min(s.n, ctx.total);
      grid.appendChild(btn('.lx-karte', () => sch.ende(Object.assign({ bekannt: a.bekannt }, w)), { 'data-thema': t.id },
        U.emoji(t.icon), el('span.lx-karte-t', el('b', t.titel), el('span', t.satz), el('small', n === 1 ? 'Ein Text' : `${n} Texte`))));
    });
    loese(ctx, grid.firstChild);
    return sch.fertig;
  }
  function planWahl(ctx) {
    const box = el('div.k4-pick.lx-wahl', el('h2.k4-pick-title', 'Welcher Plan hilft dir heute beim Lesen?'));
    const grid = el('div.lx-karten.is-plan');
    box.appendChild(grid);
    const sch = schirm(ctx, box, 'Welcher Plan hilft dir heute beim Lesen?');
    LD.PLAENE.forEach((p) => grid.appendChild(btn('.lx-karte', () => sch.ende(p.id), { 'data-plan': p.id }, U.emoji(p.icon), el('span.lx-karte-t', el('span', p.wenn), el('b', p.dann)))));
    loese(ctx, grid.firstChild);
    return sch.fertig;
  }

  /* ---------------- Lesen ---------------- */
  /** Ein Text ganz für sich: er rollt mit der Seite, der Knopf steht am Ende. Die Leseposition bleibt gemerkt. */
  async function lesen(ctx, R, i, letzter) {
    const id = R.e.ids[i];
    const view = G.textView({ tx: G.text(id), ev: [] }, 'view');
    view.box.classList.add('lx-seite');
    const b = btn('.k4-next.lx-fertig', () => sch.ende(), { 'data-act': 'gelesen' }, letzter ? 'Fertig gelesen, zu den Fragen' : 'Fertig gelesen, nächster Text');
    const sch = schirm(ctx, el('div.ls-wrap.lx-lesen', el('div.lx-kopf', `Text ${i + 1} von ${R.e.ids.length}`), view.box, b), '');
    ctx.setInstruction('Lies den Text in Ruhe durch.');
    const st = ctx.stage;
    const weg = () => Math.max(1, st.scrollHeight - st.clientHeight);
    if (R.pos[id]) st.scrollTop = R.pos[id] * weg();
    const merke = () => { if (view.box.isConnected) R.pos[id] = Math.round(U.clamp(st.scrollTop / weg(), 0, 1) * 1000) / 1000; };
    st.addEventListener('scroll', merke, { passive: true });
    loese(ctx, b);
    await sch.fertig;
    st.removeEventListener('scroll', merke);
    X.merkeGelesen(id);
  }

  /* ---------------- Fragen ---------------- */
  /**
   * Eine Frage mit zugeklapptem Text. texte: Kennungen (eine, bei Verbindungsfragen zwei: dann mit Reitern). → gleich beim ersten Mal richtig?
   * fertig(ok) läuft, sobald die Frage entschieden ist, also noch vor „Weiter“ (Zwischenstand).
   */
  async function frage(ctx, R, t, texte, kopf, letzte, entschieden) {
    const zwei = texte.length > 1;
    const ev = (id) => (zwei ? t.ev[id] : t.ev);
    const evp = (id) => (zwei ? Array.from(new Set(t.ev[id].map((u) => G.text(id).units[u].pi))) : t.evp);
    const satz = t.ui === 'satz';
    const wrap = el('div.ls-wrap.lx-frage.is-' + t.ui + (satz ? '.is-offen' : ''));
    const q = el('div.k4-q.ls-q' + (t.q.length > 80 ? '.is-xlong' : t.q.length > 50 ? '.is-long' : ''), { role: 'heading', 'aria-level': '2' }, t.q);

    // Buch: eingeklappt, bis das Kind nachschaut (oder nach dem ersten Fehler)
    const buch = el('div.lx-buch');
    const views = {};
    let offen = satz, vorn = texte[0];
    texte.forEach((id) => {
      const v = views[id] = G.textView({ tx: G.text(id), ev: zwei ? [] : t.ev, w: t.w }, satz ? 'satz' : 'view');
      v.box.addEventListener('scroll', () => { if (!v.box.hidden && offen) R.pos[id] = Math.round((v.box.scrollTop / Math.max(1, v.box.scrollHeight - v.box.clientHeight)) * 1000) / 1000; }, { passive: true });
    });
    const reiter = zwei ? el('div.lx-reiter', { role: 'group', 'aria-label': 'Texte' }, texte.map((id) => btn('.lx-reit', () => zeige(id), { 'data-text': id }, G.text(id).titel))) : null;
    const tipp = el('div.k4-fb.lx-tipp', { role: 'status', 'aria-live': 'polite' }); // steht beim Text, damit Hinweis und markierter Absatz zusammen zu sehen sind
    buch.appendChild(tipp);
    if (reiter) buch.appendChild(reiter);
    texte.forEach((id) => buch.appendChild(views[id].box));
    function zeige(id, zum) {
      vorn = id;
      texte.forEach((x) => { views[x].box.hidden = x !== id; });
      if (reiter) Array.from(reiter.children).forEach((b) => { const on = b.dataset.text === id; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
      const v = views[id];
      if (!offen) return;
      v.edge(); // zuerst: „weiter unten“ macht den Text höher, sonst stimmt die gemerkte Stelle nicht
      const marke = zwei && !zum && v.box.querySelector('.ls-p.is-hint, .is-ev'); // im anderen Text gleich zur markierten Stelle
      if (zum || marke) v.scrollTo(zum || marke.closest('.ls-p')); else v.box.scrollTop = (R.pos[id] || 0) * Math.max(0, v.box.scrollHeight - v.box.clientHeight);
      v.edge();
    }
    const schau = btn('.lx-schau', () => { klappe(!offen); }, { 'aria-expanded': 'false', 'data-act': 'nachschauen' });
    function klappe(auf, id, zum) {
      offen = auf;
      buch.hidden = !auf;
      wrap.classList.toggle('is-offen', auf);
      schau.setAttribute('aria-expanded', auf ? 'true' : 'false');
      U.clear(schau);
      schau.appendChild(U.emoji('📖'));
      schau.appendChild(el('span', auf ? 'Text zuklappen' : zwei ? 'In den Texten nachschauen' : 'Im Text nachschauen'));
      if (auf) { zeige(id || vorn, zum); ctx.stage.scrollTop = 0; }
    }

    const main = el('div.ls-main', q);
    if (!satz) main.appendChild(schau);
    const fb = el('div.k4-fb', { role: 'status', 'aria-live': 'polite' });
    const input = el('div.ls-in');
    const side = el('div.ls-side', main, fb, input);
    side.appendChild(el('span.ls-more', { 'aria-hidden': 'true' }, '▾ weiter unten'));
    const kante = () => side.classList.toggle('has-more', getComputedStyle(side).overflowY === 'auto' && side.scrollHeight - side.scrollTop - side.clientHeight > 6);
    side.addEventListener('scroll', kante, { passive: true });
    if (window.MutationObserver) { const mo = new MutationObserver(kante); mo.observe(side, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden'] }); ctx.onCleanup(() => mo.disconnect()); }
    wrap.appendChild(el('div.lx-kopf', kopf));
    wrap.appendChild(el('div.ls-split', buch, side));
    const sag = (art, ...kids) => { fb.className = 'k4-fb is-' + art; U.clear(fb); kids.forEach((k) => k && fb.appendChild(typeof k === 'string' ? document.createTextNode(k) : k)); if (fb.scrollIntoView) fb.scrollIntoView({ block: 'nearest' }); };

    const sch = schirm(ctx, wrap, [t.q].concat(t.ui === 'pick' ? t.opts : []).join('. '));
    klappe(satz);
    kante();
    ctx.listen(window, 'resize', kante);

    let fehler = 0, busy = false;
    const absatz = (id) => {
      const g = G.text(id).sorte === 'gedicht', nr = evp(id).map((x) => x + 1);
      if (!nr.length || G.text(id).abs.length < 2) return '';
      return (nr.length === 1 ? (g ? 'Strophe ' : 'Absatz ') : (g ? 'die Strophen ' : 'die Absätze ')) + (nr.length > 1 ? nr.slice(0, -1).join(', ') + ' und ' + nr[nr.length - 1] : nr[0]);
    };
    /** Erster Fehler: Text auf, Absatz markieren, noch einmal versuchen */
    function zeigeAbsatz() {
      texte.forEach((id) => evp(id).forEach((p) => views[id].paras[p].classList.add('is-hint')));
      const p = evp(texte[0])[0];
      klappe(true, texte[0], p == null ? null : views[texte[0]].paras[p]);
      const wo = zwei ? '' : absatz(texte[0]);
      tipp.className = 'k4-fb is-tip lx-tipp';
      tipp.appendChild(el('b', 'Noch nicht. '));
      tipp.appendChild(document.createTextNode(zwei ? 'Lies die gelben Absätze in beiden Texten.' : wo ? `Lies ${wo} noch einmal genau.` : t.tip));
    }
    /** Die Stelle im Text (Lösung und richtige Antwort) */
    function zeigeStelle(nummern) {
      texte.forEach((id) => {
        views[id].paras.forEach((p) => p.classList.remove('is-hint'));
        ev(id).forEach((u, k) => {
          const n = views[id].units[u].el;
          n.classList.add('is-ev');
          if (nummern) n.insertBefore(el('b.ls-ord', { 'aria-hidden': 'true' }, String(k + 1)), n.firstChild);
        });
      });
    }
    const belege = () => texte.map((id) => (ev(id).length ? el('span.lx-beleg', zwei ? el('small', G.text(id).titel + ': ') : null, '„' + ev(id).map((u) => G.zitat(G.text(id).units[u].s)).join(' … ') + '“') : null));
    function weiter() {
      input.appendChild(btn('.k4-next.ls-next', () => sch.ende(fehler === 0), { 'data-act': 'weiter' }, letzte));
      loese(ctx, input.lastChild);
    }
    /** Entschieden: richtig (ok) oder nach dem zweiten Fehler mit Lösung */
    async function fertig(ok, node) {
      busy = true;
      U.clear(tipp);
      if (!zwei) X.melde(t, fehler === 0);
      entschieden(fehler === 0);
      const mitStelle = t.k !== 'haupt';
      if (mitStelle) zeigeStelle(t.ui === 'order');
      if (ok) {
        sag('ok', 'Richtig! ', mitStelle && t.ui === 'pick' ? el('span.ls-rule', 'So steht es im Text: ', belege()) : el('span.ls-rule', t.rule || ''));
        await ctx.correct(node, { say: '', pause: 0 });
      } else {
        const erste = ev(texte[0])[0];
        klappe(true, texte[0], mitStelle && erste != null ? views[texte[0]].units[erste].el.closest('.ls-p') : null);
        sag('miss', el('b', 'Die Lösung: '), t.ui === 'pick' ? el('span', t.a + (/[.!?]$/.test(t.a) ? '' : '.'), mitStelle ? belege() : null) : t.rule);
      }
      weiter();
    }
    async function daneben(node) {
      busy = true;
      fehler++;
      await ctx.wrong(node, { say: '', keep: true });
      if (fehler === 1) { zeigeAbsatz(); busy = false; return true; }
      return false;
    }

    if (t.ui === 'pick') {
      const list = el('div.ls-opts.n' + t.opts.length, { role: 'group', 'aria-label': 'Antworten' });
      const bs = t.opts.map((o) => btn('.ls-opt', () => waehle(o), { 'data-opt': o }, o));
      bs.forEach((b) => list.appendChild(b));
      main.appendChild(list);
      const right = bs[t.opts.indexOf(t.a)];
      right.setAttribute('data-test-correct', '1');
      ctx.testSolve(() => right.click());
      const waehle = async (o) => {
        const b = bs[t.opts.indexOf(o)];
        if (busy || b.disabled || !ctx.active) return;
        if (o !== t.a) {
          b.classList.add('is-out'); b.disabled = true;
          if (await daneben(b)) return;
          if (!ctx.active) return;
        }
        bs.forEach((x) => { x.disabled = true; });
        right.removeAttribute('data-test-correct'); // Testmodus: als Nächstes ist „Weiter“ dran
        right.classList.add('is-right');
        fertig(o === t.a, right);
      };
    } else if (satz) {
      const v = views[texte[0]];
      let sel = -1;
      const note = el('div.ls-note', 'Tippe im Text auf den passenden Satz und dann auf „Prüfen“.');
      main.appendChild(note);
      const go = btn('.ls-go', () => pruefe(), { disabled: true, 'data-act': 'done' }, 'Prüfen');
      input.appendChild(go);
      const male = (zu) => { v.units.forEach((u, i) => { u.el.classList.toggle('is-sel', i === sel); u.el.setAttribute('aria-pressed', i === sel ? 'true' : 'false'); u.el.disabled = !!zu; }); go.disabled = zu || sel < 0; };
      v.units.forEach((u, i) => u.el.addEventListener('click', () => { if (busy || !ctx.active) return; sel = sel === i ? -1 : i; male(); }));
      ctx.testSolve(() => { if (!busy) { sel = t.a[0]; male(); go.click(); } });
      const pruefe = async () => {
        if (busy || sel < 0 || !ctx.active) return;
        const ok = G.check(t, sel), node = v.units[sel].el;
        sel = -1;
        if (!ok) { if (await daneben(node)) { male(); return; } if (!ctx.active) return; }
        male(true); go.hidden = true; note.hidden = true;
        fertig(ok, node);
      };
    } else {
      const placed = [];
      const pool = el('div.ls-pool', { role: 'group', 'aria-label': 'Schritte zum Auswählen' });
      const slots = el('ol.ls-slots', { 'aria-label': 'Deine Reihenfolge' });
      const note = el('div.ls-note', 'Tippe die Schritte in der richtigen Reihenfolge an. Ein gesetzter Schritt geht mit einem Tipp zurück.');
      main.appendChild(note); main.appendChild(slots); main.appendChild(pool);
      const go = btn('.ls-go', () => pruefe(), { disabled: true, 'data-act': 'done' }, 'Prüfen');
      input.appendChild(go);
      const schritt = (s, drin, zu) => { const b = btn('.ls-step' + (drin ? '.is-placed' : ''), () => { if (busy || !ctx.active) return; if (drin) placed.splice(placed.indexOf(s), 1); else placed.push(s); male(); }, { 'data-step': s }, s); b.disabled = !!zu; return b; };
      const male = (zu) => {
        U.clear(pool); U.clear(slots);
        t.opts.forEach((s) => { if (!placed.includes(s)) pool.appendChild(schritt(s, false, zu)); });
        t.opts.forEach((_, i) => slots.appendChild(el('li.ls-slot' + (placed[i] ? '.is-filled' : ''), el('b.ls-no', { 'aria-hidden': 'true' }, String(i + 1)), placed[i] ? schritt(placed[i], true, zu) : el('span.ls-empty', 'noch frei'))));
        go.disabled = zu || placed.length !== t.opts.length;
        pool.hidden = placed.length === t.opts.length;
      };
      male();
      ctx.testSolve(() => { if (busy) return; placed.length = 0; t.a.forEach((s) => placed.push(s)); male(); go.click(); });
      const pruefe = async () => {
        if (busy || placed.length !== t.opts.length || !ctx.active) return;
        const ok = G.check(t, placed.slice());
        if (!ok) { if (await daneben(slots)) { placed.length = 0; male(); return; } if (!ctx.active) return; placed.length = 0; t.a.forEach((s) => placed.push(s)); wrap.classList.add('is-miss'); }
        male(true); go.hidden = true; note.hidden = true;
        fertig(ok, slots);
      };
    }
    kante();
    return sch.fertig;
  }

  /* ---------------- Rückblick und Abschlusskarte ---------------- */
  async function rueckblick(ctx, R) {
    const p = X.plan(R.plan);
    const box = el('div.k4-pick.lx-wahl', el('h2.k4-pick-title', 'Hat dein Plan geholfen?'), el('div.lx-plan', U.emoji(p.icon), el('span', p.wenn + ' ', el('b', p.dann))));
    const reihe = el('div.lx-antworten');
    box.appendChild(reihe);
    const sch = schirm(ctx, box, 'Hat dein Plan geholfen?');
    [['ja', 'Ja'], ['bisschen', 'Ein bisschen'], ['nein', 'Nein']].forEach(([id, text]) => reihe.appendChild(btn('.lx-antwort', () => sch.ende(id), { 'data-hilft': id }, text)));
    loese(ctx, reihe.firstChild);
    R.hilft = await sch.fertig;
  }
  const HILFT = { ja: 'Der Plan hat dir geholfen. Nimm ihn ruhig wieder.', bisschen: 'Der Plan hat ein bisschen geholfen.', nein: 'Beim nächsten Mal kannst du einen anderen Plan ausprobieren.' };
  async function karte(ctx, R) {
    const t = X.thema(R.e.thema), p = X.plan(R.plan);
    const b = btn('.k4-next.lx-fertig', () => sch.ende(), { 'data-act': 'fertig' }, 'Fertig');
    const box = el('div.k4-pick.lx-wahl',
      el('section.lx-abschluss', { 'aria-label': 'Abschlusskarte' },
        el('div.lx-ab-kopf', U.emoji(t.icon), el('div', el('small', 'Deine Lese-Expedition'), el('h2', t.titel))),
        el('ul.lx-ab-texte', R.e.ids.map((id) => el('li', el('span.lx-haken', { 'aria-hidden': 'true' }, '✓'), G.text(id).titel))),
        el('p.lx-ab-zahl', el('b', `${R.ok} von ${R.n}`), ' Fragen hast du gleich beim ersten Versuch richtig beantwortet.'),
        el('p.lx-ab-plan', U.emoji(p.icon), el('span', el('b', 'Dein Plan: '), p.kurz + '. ' + HILFT[R.hilft]))),
      b);
    const sch = schirm(ctx, box, 'Geschafft!');
    loese(ctx, b);
    await sch.fertig;
  }

  /** Wie weit ist ein gemerkter Stand? Für „Weitermachen?“: fertige Etappen (auch die laufende, wenn alle Fragen beantwortet sind) und ein Satz dazu. */
  function fortschritt(stand) {
    const e = stand.runde && stand.runde.e, d = stand.daten || {}, i = stand.i || 0;
    if (!e) return { fertig: i, text: '' };
    const n = e.ids.length, fragen = i < n ? e.q[e.ids[i]].length : e.links.length;
    const fertig = i + ((d.i || 0) >= fragen ? 1 : 0), gelesen = Math.min(n, e.danach ? (i ? n : d.l || 0) : Math.max(i + (d.l || 0), fertig)), texte = Math.min(n, fertig);
    const text = texte >= n ? 'Alle Texte sind fertig, nur das Ende fehlt noch.'
      : texte ? (texte === 1 ? `Einer von ${n} Texten ist fertig.` : `${texte} von ${n} Texten sind fertig.`)
        : d.i ? `Den ersten Text hast du gelesen und schon ${d.i === 1 ? 'eine Frage' : d.i + ' Fragen'} beantwortet.`
          : gelesen ? (gelesen === 1 ? 'Den ersten Text hast du schon gelesen.' : `${gelesen} von ${n} Texten hast du schon gelesen.`) : 'Dein Thema und dein Plan stehen schon fest.';
    return { fertig, text };
  }

  /* ---------------- eine Etappe ---------------- */
  async function task(ctx) {
    const R = ctx.round;
    LT.ui.setMascot({ hidden: true }); // Flo stünde auf dem Text; die Frage liest auch der Lautsprecher oben vor
    ctx.onCleanup(() => LT.ui.setMascot({ hidden: false }));
    if (!R.e) {
      const w = await themenWahl(ctx);
      const plan = await planWahl(ctx);
      Object.assign(R, { e: X.baue(w, ctx.level, ctx.total), plan, bekannt: w.bekannt, pos: {}, ok: 0, n: 0, hilft: '' });
    }
    const e = R.e;
    const S = Object.assign({ l: 0, i: 0, ok: 0 }, ctx.stand || {}); // nach „Weiter“ das Angefangene
    const merke = () => ctx.merke(S);
    merke();
    ctx.vorEnde(merke);

    // 1. Lesen: ein Text je Etappe, ab Stufe 5 zuerst alle
    const lies = e.danach ? (ctx.index === 0 ? e.ids.map((_, i) => i) : []) : ctx.index < e.ids.length ? [ctx.index] : [];
    while (S.l < lies.length) {
      await lesen(ctx, R, lies[S.l], S.l === lies.length - 1);
      S.l++;
      merke(); // Zwischenstand nach jedem Text
    }

    // 2. Fragen zu diesem Text bzw. Verbindungsfragen
    const id = e.ids[ctx.index];
    const plan = id ? e.q[id].map((q) => ({ t: X.frage(id, q), texte: [id] })) : e.links.map((l) => { const t = X.linkFrage(l); return { t, texte: t.texte }; });
    const letzteEtappe = ctx.index >= ctx.total - 1;
    while (S.i < plan.length) {
      const f = plan[S.i], nr = S.i;
      const kopf = id ? [el('span', `Text ${ctx.index + 1} von ${e.ids.length}: „${G.text(id).titel}“`), el('span.lx-nr', `Frage ${nr + 1} von ${plan.length}`)]
        : [el('span', 'Zwei Texte verbinden'), el('span.lx-nr', `Frage ${nr + 1} von ${plan.length}`)];
      const naechstes = nr < plan.length - 1 ? 'Weiter' : letzteEtappe ? 'Zum Rückblick' : !e.danach && ctx.index + 1 < e.ids.length ? `Weiter zu Text ${ctx.index + 2}` : 'Weiter';
      await frage(ctx, R, f.t, f.texte, kopf, naechstes, (ok) => { S.i++; if (ok) { S.ok++; R.ok++; } R.n++; merke(); });
      if (!ctx.active) return;
    }
    if (letzteEtappe) {
      if (!R.hilft) { await rueckblick(ctx, R); merke(); }
      await karte(ctx, R);
    }
    if (!ctx.active) return;
    LT.ui.setMascot({ hidden: false });
    ctx.setQuote(plan.length ? S.ok / plan.length : 1);
    ctx.beobachte({ gefunden: S.ok, gesamt: plan.length, menge: X.woerter(e.ids) });
  }

  LT.registerGame({
    id: 'lese-expedition',
    area: 'deutsch4',
    title: 'Lese-Expedition',
    icon: '🧭',
    levels: X.LEVELS,
    grade: 4,
    stages: ['klasse4'],
    type: 'tasks',
    noDemo: true,
    ruhig: true,
    festeStufe: true,
    roundsFor: (lv) => X.etappen(lv),
    startLevel: () => X.startLevel(),
    levelCap: () => X.levelCap(),
    dauer: (lv) => X.dauer(lv),
    weitermachen: true,
    standOk: (stand) => { const r = stand && stand.runde; return !!r && (!r.e || X.gueltig(r.e)); },
    geschafft: (stand) => fortschritt(stand).fertig,
    standText: (stand) => fortschritt(stand).text,
    lob: () => 'Toll, dass du drangeblieben bist!',
    fokus: { einheit: 'Wörter je Expedition', neues: (lv) => X.neuesDa(lv) },
    parent: {
      skill: 'Dranbleiben beim Lesen: mehrere Texte zu einem Thema am Stück lesen, Fragen aus dem Gedächtnis beantworten und bei Bedarf gezielt nachschauen, Informationen aus zwei Texten verbinden, einen eigenen Lese-Plan nutzen',
      goal: 'Das Kind liest 3 bis 5 Texte zu einem selbst gewählten Thema (zusammen etwa 280 bis 860 Wörter) und beantwortet 12 bis 20 Fragen. Vorher wählt es einen Wenn-dann-Plan („Wenn ich etwas nicht verstehe, lese ich den Satz noch einmal.“), am Ende schätzt es ein, ob er geholfen hat. Beim Lesen steht keine Frage daneben; bei den Fragen ist der Text zugeklappt, Nachschauen ist jederzeit erlaubt und zählt nie als Fehler. Es gibt keine Uhr, keine Serie und keinen Rekord. Ungelesene Texte kommen zuerst, bekannte frühestens nach 8 Wochen wieder. Gibt es gerade nichts Neues, sagt das Spiel es dem Kind. Ob das Üben auch im Schulalltag beim Konzentrieren hilft, lässt sich nicht versprechen; geübt wird das längere, genaue Lesen selbst.',
      levels: [
        'Stufe 1: drei kurze Texte (zusammen etwa 280 bis 360 Wörter), Fragen nach jedem Text',
        'Stufe 2: drei Texte (etwa 300 bis 420 Wörter), Fragen nach jedem Text',
        'Stufe 3: drei Texte (etwa 320 bis 440 Wörter), dazu eine Frage, die zwei Texte verbindet',
        'Stufe 4: vier Texte (etwa 390 bis 520 Wörter) und eine Verbindungsfrage',
        'Stufe 5: vier Texte (etwa 430 bis 580 Wörter); die Fragen kommen erst, wenn alle Texte gelesen sind',
        'Stufe 6: vier längere Texte (etwa 470 bis 640 Wörter) und zwei Verbindungsfragen',
        'Stufe 7: vier lange Texte (etwa 530 bis 720 Wörter), drei Verbindungsfragen, manchmal ist der passende Satz im Text anzutippen',
        'Stufe 8: fünf Texte (etwa 620 bis 860 Wörter) und 20 Fragen'
      ],
      tip: 'Sorgen Sie für einen ruhigen Platz und planen Sie je nach Stufe etwa 7 bis 14 Minuten ein. Wird es zu viel, kann Ihr Kind einfach zurückgehen: Der Stand bleibt bis zum Ende des nächsten Tages gespeichert. Fragen Sie danach nicht nur nach der Zahl der richtigen Antworten, sondern auch: „Welcher Text war am spannendsten?“ oder „Hat dein Plan geholfen?“ Im Schulheft hilft derselbe Plan.',
    },
    task,
  });
})();
