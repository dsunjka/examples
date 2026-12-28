/* ==========================================================================
   LT.k4s.ui – Oberfläche zu „Sammeln und Ziele“ (Klasse 4): Sammlung (Karten, Abzeichen, Rekorde), Kartenpaket öffnen, Tagesmissionen,
   Rundenende, Spielmarken-Hinweis und der Elternbereich „Klasse 3/4“. Die Logik steht in _sammeln.js.

   Ruhig und ohne Druck: alles steht als Text auf dem Bildschirm (keine neuen Sprachaufnahmen), Animationen laufen nur einmal und kurz
   (prefers-reduced-motion: gar nicht), nichts blinkt dauerhaft; „Neu!“ ist eine stille Marke. Tippflächen sind mindestens 44 px groß.
   ========================================================================== */
(function () {
  'use strict';
  const LT = window.LT;
  const U = LT.util;
  const el = U.el;
  const S = LT.k4s;
  const UI = (S.ui = {});

  const A = () => LT.app;
  const D = () => LT.k4.cardData;
  const reduced = () => { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
  const plural = (n, one, many) => (n === 1 ? one : many);
  const fmtDate = (d) => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(d || '')); return m ? `${m[3]}.${m[2]}.${m[1]}` : ''; };
  const RLABEL = { g: 'gewöhnlich', s: 'selten', e: 'episch' };
  const RICON = { g: '⚪', s: '🔷', e: '💜' };
  const CSHORT = { n: 'Natur', t: 'Technik', w: 'Weltall', g: 'Geschichte', m: 'Mathe', f: 'Forscher' };
  const sfx = (n) => { try { LT.sfx.play(n); } catch (e) { /* egal */ } };

  /* ---------------------------------------------------------------- Karten */
  /** Karte als Kachel. Unbekannte Karten zeigen nur Reihe und Seltenheit (ein „Rätsel“, kein Spoiler). */
  function cardTile(c, { onClick, isNew } = {}) {
    const n = S.cards.copies(c.id);
    const own = n >= 1;
    const cat = D().catById(c.cat);
    const b = el('button.k4c.k4c-' + c.r + (own ? '' : '.is-locked') + (isNew ? '.is-new' : ''), {
      type: 'button',
      'data-card': c.id,
      'aria-label': own ? `${c.t}, ${RLABEL[c.r]}${n > 1 ? `, ${n} mal` : ''}` : `Noch nicht gefunden: ${cat.title}, ${RLABEL[c.r]}`,
    },
    el('span.k4c-icon', U.emoji(own ? c.i : cat.icon)),
    el('span.k4c-name', own ? c.t : '?'),
    el('span.k4c-rar', { 'aria-hidden': 'true' }, RICON[c.r]),
    own && n > 1 ? el('span.k4c-n', { 'aria-hidden': 'true' }, '×' + n) : null,
    isNew ? el('span.k4c-flag', 'Neu!') : null);
    b.addEventListener('click', () => { sfx('click'); if (onClick) onClick(c); });
    return b;
  }

  /** Eine Karte groß: Fakt, Reihe, Seltenheit, Anzahl. */
  UI.showCard = function (id) {
    const c = D().byId(id);
    if (!c) return null;
    const n = S.cards.copies(id);
    const cat = D().catById(c.cat);
    const close = () => ov.remove();
    const body = n >= 1
      ? [el('div.k4c-big.k4c-' + c.r, U.emoji(c.i)), el('h2', c.t), el('p.k4s-tags', `${cat.icon} ${cat.title} · ${RICON[c.r]} ${RLABEL[c.r]}${n > 1 ? ` · ${n} Stück` : ''}`), el('p.k4s-fact', c.f)]
      : [el('div.k4c-big.is-locked', U.emoji(cat.icon)), el('h2', 'Noch nicht gefunden'), el('p.k4s-tags', `${cat.icon} ${cat.title} · ${RICON[c.r]} ${RLABEL[c.r]}`), el('p.k4s-fact', 'Diese Karte steckt noch in einem Kartenpaket. Löse Aufgaben, erfülle Missionen und sammle Abzeichen, dann kommen neue Pakete.')];
    const ov = LT.ui.overlay([...body, el('div.actions', LT.ui.button('Schließen', close, { icon: '✔️', cls: 'btn-primary' }))], { className: 'k4s-detail', cancel: close });
    ov.dataset.test = 'k4s-card';
    return ov;
  };

  /* ---------------------------------------------------------------- Kartenpaket öffnen */
  /**
   * Ein Kartenpaket öffnen (Overlay): erst das verschlossene Paket, ein Tipp öffnet es – die Karten liegen verdeckt da und werden einzeln
   * umgedreht. Die Karten sind beim Öffnen schon im Album (S.cards.open schreibt sofort); schließt das Kind früher, geht nichts verloren.
   */
  UI.openPack = function (packId, { onClose } = {}) {
    const body = el('div.k4s-packbody');
    let ov = null;
    let res = null;
    const finish = () => { if (ov) ov.remove(); if (onClose) onClose(); };
    const nextId = () => S.cards.pending().filter((x) => x !== packId)[0] || null;

    function sealed() {
      U.clear(body);
      const btn = el('button.k4s-pack', { type: 'button', 'aria-label': 'Kartenpaket öffnen', 'data-test': 'k4s-pack' }, el('span.k4s-pack-ico', U.emoji('🃏')), el('span.k4s-pack-txt', 'Kartenpaket'));
      btn.addEventListener('click', () => { sfx('pop'); reveal(); });
      body.appendChild(el('h2', 'Ein Kartenpaket!'));
      body.appendChild(btn);
      body.appendChild(el('p.k4s-sub', 'Tippe auf das Paket, um es zu öffnen.'));
      body.appendChild(el('div.actions', LT.ui.button('Später', finish, { cls: 'k4s-later' })));
    }

    function reveal() {
      res = S.cards.open(packId);
      U.clear(body);
      if (!res) { body.appendChild(el('h2', 'Dieses Paket gibt es nicht mehr.')); body.appendChild(el('div.actions', LT.ui.button('Weiter', finish, { icon: '✔️' }))); return; }
      const total = res.cards.length;
      let flipped = 0;
      const row = el('div.k4s-flip-row');
      const status = el('p.k4s-sub', { role: 'status', 'aria-live': 'polite' }, 'Tippe die Karten an, um sie umzudrehen.');
      const actions = el('div.actions');
      const showEnd = () => {
        const fresh = res.cards.filter((x) => x.isNew).length;
        const parts = [];
        if (res.again) parts.push('Dieses Paket hast du schon geöffnet.');
        else {
          parts.push(fresh ? `${fresh} neue ${plural(fresh, 'Karte', 'Karten')}!` : 'Diesmal nur Doppelte.');
          if (res.shine) parts.push(`+${res.shine} ✨ Glanzpunkte für doppelte Karten`);
        }
        status.textContent = parts.join(' ');
        U.clear(actions);
        const more = nextId();
        if (more) actions.appendChild(LT.ui.button('Nächstes Paket', () => { ov.remove(); UI.openPack(more, { onClose }); }, { icon: '🃏', cls: 'btn-primary' }));
        actions.appendChild(LT.ui.button('Zur Sammlung', () => { if (ov) ov.remove(); UI.show('karten'); }, { icon: '📚', cls: more ? '' : 'btn-primary' }));
        actions.appendChild(LT.ui.button('Fertig', finish, { icon: '✔️' }));
      };
      const flip = (b, x) => {
        if (b.classList.contains('is-up')) return;
        const c = D().byId(x.id);
        b.classList.add('is-up', 'k4c-' + c.r);
        b.disabled = false;
        U.clear(b);
        b.appendChild(el('span.k4c-icon', U.emoji(c.i)));
        b.appendChild(el('span.k4c-name', c.t));
        b.appendChild(el('span.k4c-rar', { 'aria-hidden': 'true' }, RICON[c.r]));
        if (x.isNew) b.appendChild(el('span.k4c-flag', 'Neu!'));
        else if (x.dupe) b.appendChild(el('span.k4c-flag.is-dupe', x.shine ? `Doppelt +${x.shine} ✨` : 'Doppelt'));
        b.setAttribute('aria-label', `${c.t}, ${RLABEL[c.r]}${x.isNew ? ', neu' : x.dupe ? ', doppelt' : ''}`);
        sfx(c.r === 'e' ? 'levelup' : 'star');
        if (x.isNew) UI.fresh.add(c.id);
        flipped++;
        if (flipped === total) showEnd();
      };
      res.cards.forEach((x, i) => {
        const b = el('button.k4s-flip' + (reduced() ? '.no-motion' : ''), { type: 'button', 'aria-label': `Karte ${i + 1} umdrehen`, 'data-test': 'k4s-flip' }, el('span.k4s-back', U.emoji('🃏')));
        b.addEventListener('click', () => flip(b, x));
        row.appendChild(b);
      });
      body.appendChild(el('h2', res.again ? 'Dein Paket' : 'Deine Karten'));
      body.appendChild(row);
      body.appendChild(status);
      actions.appendChild(LT.ui.button('Alle umdrehen', () => { Array.from(row.children).forEach((b, i) => flip(b, res.cards[i])); }, { icon: '👀', cls: 'k4s-all' }));
      body.appendChild(actions);
    }

    ov = LT.ui.overlay([body], { className: 'k4s-pack-ov', cancel: finish });
    ov.dataset.test = 'k4s-packov';
    sealed();
    return ov;
  };
  UI.fresh = new Set(); // in dieser Sitzung neu aufgedeckte Karten: „Neu!“ in der Sammlung

  /* ---------------------------------------------------------------- Abzeichen, Rekorde */
  function badgeTile(b) {
    const date = S.badges.earned()[b.id];
    const has = S.badges.has(b.id); // auch ein Abzeichen aus dem Konto-Kerndokument ohne Datum zählt
    const t = el('button.k4b' + (has ? '.is-on' : '.is-off'), { type: 'button', 'data-badge': b.id, 'aria-label': `${b.title}: ${b.desc}${has ? ' Geschafft.' : ' Noch nicht geschafft.'}` },
      el('span.k4b-icon', U.emoji(b.icon)),
      el('span.k4b-title', b.title),
      el('span.k4b-desc', has ? (fmtDate(date) ? `Geschafft am ${fmtDate(date)}` : 'Geschafft') : b.desc));
    t.addEventListener('click', () => { sfx('pop'); LT.ui.toast(`${b.title}: ${b.desc}${has ? ' ✔️' : ''}`, 3200, { say: false }); });
    return t;
  }

  const skillName = (k) => { const i = LT.k4.skillInfo ? LT.k4.skillInfo(k) : null; return i ? i.title : k; };
  /** Beschriftung und Einheit eines Rekord-Schlüssels. */
  UI.recordInfo = function (key) {
    if (key === 'series') return { icon: '🔥', label: 'Längste Serie richtiger Antworten', unit: 'in Folge' };
    if (key === 'daytasks') return { icon: '✏️', label: 'Meiste Aufgaben an einem Tag', unit: 'Aufgaben' };
    if (key === 'streak') return { icon: '📅', label: 'Längster Lernstreifen', unit: 'Tage' };
    if (key.indexOf('s:') === 0) return { icon: '📈', label: `Höchste Stufe: ${skillName(key.slice(2))}`, unit: 'Stufe' };
    if (key.indexOf('g:') === 0) { const g = LT.games && LT.games[key.slice(2)]; return { icon: g ? g.icon : '🎯', label: `Beste Runde: ${g ? g.title : key.slice(2)}`, unit: 'richtig auf Anhieb' }; }
    return { icon: '🏅', label: key, unit: '' };
  };
  function recordsList() {
    const all = S.rec.all();
    const keys = Object.keys(all).filter((k) => all[k] && Number(all[k].v) > 0);
    const order = (k) => (k === 'series' ? 0 : k === 'daytasks' ? 1 : k === 'streak' ? 2 : k.indexOf('s:') === 0 ? 3 : 4);
    keys.sort((a, b) => order(a) - order(b) || (a < b ? -1 : 1));
    const box = el('div.k4s-records');
    if (!keys.length) { box.appendChild(el('p.k4s-sub', 'Hier erscheinen deine Bestleistungen, sobald du ein paar Aufgaben gelöst hast.')); return box; }
    keys.forEach((k) => {
      const i = UI.recordInfo(k);
      box.appendChild(el('div.k4r', { 'data-rec': k }, el('span.k4r-icon', U.emoji(i.icon)), el('span.k4r-label', i.label), el('span.k4r-val', `${all[k].v} ${i.unit}`), el('span.k4r-date', fmtDate(all[k].d))));
    });
    return box;
  }

  /* ---------------------------------------------------------------- Sammlung (Bildschirm) */
  const view = { tab: 'karten', cat: '', r: '', missing: false };
  UI.show = function (tab) {
    const app = A();
    if (tab) view.tab = tab;
    app.screen = 'sammlung';
    LT.engine.stop();
    const { screen } = LT.ui.screen({ className: 'k4s-screen', title: 'Sammlung', icon: '🃏', onBack: app.showHome, right: [LT.ui.starCounter()], place: 'sky' });
    screen.style.setProperty('--area', '#6a5acd');
    LT.ui.setMascot({ hidden: true });
    const content = el('div.content');
    screen.appendChild(content);
    const redraw = () => UI.show();

    const have = S.cards.count(), total = S.cards.total();
    const sum = el('div.k4s-sum',
      el('span', U.emoji('🃏'), ` ${have} / ${total} Karten`),
      el('span', U.emoji('🏅'), ` ${S.badges.count()} / ${S.badges.shown().length} Abzeichen`),
      el('span', U.emoji('✨'), ` ${S.shine.balance()} Glanzpunkte`));
    content.appendChild(sum);

    const pend = S.cards.pending();
    if (pend.length) {
      content.appendChild(el('button.k4s-banner', { type: 'button', 'data-test': 'k4s-banner', on: { click: () => { sfx('click'); UI.openPack(pend[0], { onClose: redraw }); } } },
        U.emoji('🎁'), el('span', pend.length === 1 ? 'Ein Kartenpaket wartet auf dich' : `${pend.length} Kartenpakete warten auf dich`), el('b', 'Öffnen')));
    }
    const need = S.CFG.SHINE_PER_STICKER;
    if (S.shine.canTrade()) {
      content.appendChild(el('button.k4s-banner.is-shine', { type: 'button', 'data-test': 'k4s-trade', on: { click: () => { sfx('click'); UI.trade(redraw); } } },
        U.emoji('✨'), el('span', `${need} Glanzpunkte gegen einen Sticker tauschen`), el('b', 'Tauschen')));
    }

    const tabs = el('div.k4s-tabs', { role: 'tablist' });
    [['karten', '🃏 Karten'], ['abzeichen', '🏅 Abzeichen'], ['rekorde', '📈 Rekorde']].forEach(([id, label]) => {
      tabs.appendChild(el('button.k4s-tab' + (view.tab === id ? '.on' : ''), { type: 'button', role: 'tab', 'aria-selected': String(view.tab === id), 'data-tab': id, on: { click: () => { sfx('click'); view.tab = id; redraw(); } } }, label));
    });
    content.appendChild(tabs);

    if (view.tab === 'karten') {
      const filters = el('div.k4s-filters');
      const chip = (label, on, fn, test) => el('button.k4s-chip' + (on ? '.on' : ''), { type: 'button', 'aria-pressed': String(!!on), 'data-chip': test || '', on: { click: () => { sfx('click'); fn(); redraw(); } } }, label);
      filters.appendChild(el('span.k4s-fl', 'Reihe'));
      filters.appendChild(chip('Alle', !view.cat, () => { view.cat = ''; }, 'cat-'));
      D().CATS.forEach((c) => filters.appendChild(chip(`${c.icon} ${CSHORT[c.id] || c.title}`, view.cat === c.id, () => { view.cat = c.id; }, 'cat-' + c.id)));
      content.appendChild(filters);
      const f2 = el('div.k4s-filters');
      f2.appendChild(el('span.k4s-fl', 'Seltenheit'));
      f2.appendChild(chip('Alle', !view.r, () => { view.r = ''; }, 'r-'));
      Object.keys(RLABEL).forEach((r) => f2.appendChild(chip(`${RICON[r]} ${RLABEL[r]}`, view.r === r, () => { view.r = r; }, 'r-' + r)));
      f2.appendChild(chip('Noch gesucht', view.missing, () => { view.missing = !view.missing; }, 'missing'));
      content.appendChild(f2);
      const list = D().CARDS.filter((c) => (!view.cat || c.cat === view.cat) && (!view.r || c.r === view.r) && (!view.missing || S.cards.copies(c.id) < 1));
      const grid = el('div.k4s-grid', { 'data-test': 'k4s-grid' });
      list.forEach((c) => grid.appendChild(cardTile(c, { onClick: (x) => UI.showCard(x.id), isNew: UI.fresh.has(c.id) })));
      if (!list.length) grid.appendChild(el('p.k4s-sub', 'Hier ist nichts mehr zu finden – diese Auswahl ist komplett.'));
      content.appendChild(grid);
      const by = S.cards.byRarity();
      content.appendChild(el('p.k4s-foot', `Gewöhnlich ${by.g.have}/${by.g.total} · selten ${by.s.have}/${by.s.total} · episch ${by.e.have}/${by.e.total}. Doppelte Karten werden zu Glanzpunkten.`));
    } else if (view.tab === 'abzeichen') {
      content.appendChild(el('p.k4s-sub', 'Abzeichen bleiben für immer. Zu jedem neuen Abzeichen gibt es ein Kartenpaket.'));
      const grid = el('div.k4s-badges', { 'data-test': 'k4s-badges' });
      S.badges.shown().forEach((b) => grid.appendChild(badgeTile(b)));
      content.appendChild(grid);
    } else {
      content.appendChild(el('h3.k4s-h', 'Du gegen dich'));
      content.appendChild(el('p.k4s-sub', 'Hier zählt nur dein eigener Bestwert. Wer sich verbessert, bekommt einen neuen Rekord – ganz ohne Wettlauf.'));
      content.appendChild(recordsList());
    }
    content.appendChild(el('div.k4s-end', { 'aria-hidden': 'true' }));
    return screen;
  };

  /** 20 ✨ gegen einen Sticker. */
  UI.trade = function (done) {
    const fresh = S.shine.trade();
    if (!fresh) { LT.ui.toast(S.shine.balance() >= S.CFG.SHINE_PER_STICKER ? 'Dein Sticker-Album ist schon komplett – hier gibt es nichts mehr zu tauschen.' : 'Dafür fehlen noch ein paar Glanzpunkte.', 3000, { say: false }); if (done) done(); return; }
    sfx('sticker');
    const st = fresh.length ? LT.stickerById(fresh[fresh.length - 1]) : null;
    const ov = LT.ui.overlay([
      el('h2', st ? 'Ein neuer Sticker!' : 'Getauscht!'),
      st ? el('span.sticker-reveal.emoji', st.e) : el('span.emoji', '🏆'),
      el('p', st ? `${st.name} kommt in dein Sticker-Album.` : 'Du hast schon alle Sticker – das Album ist komplett!'),
      el('div.actions', LT.ui.button('Weiter', () => { ov.remove(); if (done) done(); }, { icon: '✔️', cls: 'btn-primary' })),
    ], { className: 'k4s-detail', cancel: () => { ov.remove(); if (done) done(); } });
    return ov;
  };

  /* ---------------------------------------------------------------- Tagesmissionen */
  function ring(p, n) {
    const pct = n ? Math.round((Math.min(p, n) / n) * 100) : 0;
    return el('span.k4m-bar', { 'aria-hidden': 'true' }, el('i', { style: { width: pct + '%' } }));
  }
  const lang = (m) => m.defs.some((d) => d.t === 'lang'); // längere Sache dabei: keine Belohnung vorher ankündigen
  /** Eine Mission als Zeile (im Detail-Overlay). */
  function missionRow(m) {
    const kids = m.defs.map((d, i) => el('div.k4m-def', el('span.k4m-ico', U.emoji(d.icon)), el('span.k4m-txt', el('b', (i ? 'oder: ' : '') + d.title), el('span', d.desc)), el('span.k4m-prog', `${d.p}/${d.n}`), ring(d.p, d.n)));
    return el('div.k4m' + (m.done ? '.is-done' : ''), { 'data-slot': m.slot },
      el('div.k4m-head', el('b', m.slot === 'c' ? 'Zur Wahl: eine von zwei' : m.slot === 'a' ? 'Auffrischer' : 'Stärken'), el('span.k4m-rew', m.done ? '✔️ geschafft' : lang(m) ? '' : `+${m.shine} ✨`)),
      ...kids);
  }
  /** Overlay mit den drei Missionen und dem Lernstreifen. */
  UI.showMissions = function () {
    const t = S.missions.today();
    if (!t) return null;
    const sk = S.streak();
    const pend = S.cards.pending();
    const close = () => ov.remove();
    const rows = t.list.map(missionRow);
    const reward = t.all ? 'Alle drei geschafft – das Kartenpaket des Tages gehört dir.' : t.list.some(lang) ? '' : 'Alle drei geschafft? Dann gibt es ein Kartenpaket.';
    const acts = el('div.actions');
    if (pend.length) acts.appendChild(LT.ui.button(`Kartenpaket öffnen`, () => { ov.remove(); UI.openPack(pend[0], { onClose: () => { if (A().screen === 'home') A().showHome(); } }); }, { icon: '🎁', cls: 'btn-primary' }));
    acts.appendChild(LT.ui.button('Schließen', close, { icon: '✔️', cls: pend.length ? '' : 'btn-primary' }));
    const ov = LT.ui.overlay([
      el('h2', 'Heute dran'),
      el('p.k4s-sub', `${t.doneCount} von 3 geschafft. ${reward}`.trim()),
      el('div.k4m-list', ...rows),
      el('p.k4s-foot', sk.cur ? `Lernstreifen: ${sk.cur} ${plural(sk.cur, 'Tag', 'Tage')} – ein freier Tag dazwischen ist erlaubt.` : 'Der Lernstreifen beginnt mit dem ersten Lerntag. Ein freier Tag dazwischen ist erlaubt.'),
      acts,
    ], { className: 'k4s-missions', cancel: close });
    ov.dataset.test = 'k4s-missions';
    return ov;
  };
  /** Kleine Karte auf der Weltkarte: die drei Missionen als Zeichen mit Fortschritt; ein Tipp öffnet die Einzelheiten. */
  UI.homeBox = function () {
    if (!S.active()) return null;
    const t = S.missions.today();
    if (!t) return null;
    const chips = t.list.map((m) => {
      const d = m.defs.length === 1 ? m.defs[0] : m.defs.slice().sort((a, b) => b.p / b.n - a.p / a.n)[0];
      return el('span.k4h-m' + (m.done ? '.is-done' : ''), { 'aria-hidden': 'true' }, U.emoji(m.done ? '✔️' : d.icon), el('span.k4h-p', m.done ? 'geschafft' : `${d.p}/${d.n}`));
    });
    const pend = S.cards.pending().length;
    const b = el('button.k4h', { type: 'button', 'data-test': 'k4s-home', 'aria-label': `Heute dran: ${t.doneCount} von 3 Missionen geschafft${pend ? `, ${pend} Kartenpaket${pend > 1 ? 'e' : ''} wartet` : ''}`,
      on: { click: () => { sfx('click'); UI.showMissions(); } } },
    el('span.k4h-title', U.emoji('☀️'), el('span', 'Heute dran')),
    el('span.k4h-chips', ...chips),
    pend ? el('span.k4h-pack', { 'aria-hidden': 'true' }, U.emoji('🎁')) : null);
    return b;
  };
  /** Knopf für die Kopfzeile der Weltkarte (🃏, mit stillem Punkt bei wartenden Paketen). */
  UI.homeButton = function () {
    if (!S.active()) return null;
    const pend = S.cards.pending().length;
    const b = el('button.btn-round.k4s-btn', { type: 'button', title: 'Sammlung', 'aria-label': pend ? `Sammlung, ${pend} Kartenpaket${pend > 1 ? 'e' : ''} warten` : 'Sammlung', 'data-test': 'k4s-open', on: { click: () => { sfx('click'); UI.show('karten'); } } }, U.emoji('🃏'));
    if (pend) b.appendChild(el('i.k4s-dot', { 'aria-hidden': 'true' }));
    return b;
  };

  /* ---------------------------------------------------------------- Rundenende */
  /** Ruhige Zusammenfassung unter den Sternen: neue Rekorde, Abzeichen, Missionen, Pakete (höchstens vier Zeilen). → Knoten oder null. */
  UI.roundExtras = function () {
    const msgs = S.takeMsgs();
    const pend = S.cards.pending();
    if (!msgs.length && !pend.length) return null;
    const box = el('div.k4s-extras', { 'data-test': 'k4s-extras' });
    msgs.filter((m) => m.kind !== 'pack').slice(0, 4).forEach((m) => box.appendChild(el('span.k4s-line.k4s-' + m.kind, U.emoji(m.icon), el('span', m.text))));
    if (pend.length) {
      const b = el('button.k4s-line.k4s-packline', { type: 'button', 'data-test': 'k4s-extras-pack' }, U.emoji('🎁'), el('span', pend.length === 1 ? 'Kartenpaket öffnen' : `${pend.length} Kartenpakete öffnen`));
      b.addEventListener('click', () => { sfx('click'); UI.openPack(pend[0], {}); });
      box.appendChild(b);
    }
    return box;
  };

  /* ---------------------------------------------------------------- Spielmarken-Hinweis */
  /**
   * Ruhiger Hinweis, wenn für ein Spiel (Spielen/Kreatives) heute keine Spielmarke mehr da ist. Kein Verbot: „Später“ und „Lernrunde starten“;
   * „Trotzdem spielen“ gibt es nur hinter dem Elternpasswort. def: das gewünschte Spiel; go: startet es (nach dem Passwort).
   */
  UI.playHint = function (def, { go, learn, later, midGame } = {}) {
    const close = () => ov.remove();
    const skip = () => { close(); if (later) later(); };
    const per = S.play.status().per;
    const left = S.play.learnLeft();
    const mode = S.play.mode();
    const sub = mode === 'streng'
      ? `Nach je ${per} Lernrunden gibt es eine Spielmarke.`
      : `Nach je ${per} Lernrunden gibt es eine weitere Spielmarke.`;
    const acts = el('div.actions');
    acts.appendChild(LT.ui.button('Lernrunde starten', () => { close(); if (learn) learn(); else UI.startLearn(); }, { icon: '📘', cls: 'btn-primary', big: true }));
    acts.appendChild(LT.ui.button('Später', skip, { icon: '🕓' }));
    const parent = el('button.k4s-parent', { type: 'button', 'data-test': 'k4s-parent-allow', on: { click: async () => {
      let ok = false;
      try { ok = await LT.ui.askPassword({}); } catch (e) { ok = false; }
      if (!ok) return;
      close();
      S.play.allowOnce();
      try { if (go) go(); } finally { S.play.clearOnce(); } // gilt nur für diesen einen Start, auch wenn das Tor (Tageslimit, Pause) ihn abweist
    } } }, midGame ? '🔒 Eltern: Weiter malen' : '🔒 Eltern: Trotzdem spielen');
    const ov = LT.ui.overlay([
      el('h2', midGame ? 'Die Spielmarke ist aufgebraucht' : 'Spielmarke aufgebraucht'),
      el('p', midGame ? 'Dein Bild ist gespeichert. Erst noch eine Lernrunde, dann geht es weiter.' : 'Erst noch eine Lernrunde, dann geht es weiter.'),
      el('p.k4s-sub', `${sub} Noch ${left} ${plural(left, 'Lernrunde', 'Lernrunden')} bis zur nächsten.`),
      acts,
      el('div.k4s-parent-row', parent),
    ], { className: 'k4s-hint', cancel: skip });
    ov.dataset.test = 'k4s-hint';
    return ov;
  };
  /** Das Lernspiel für „Lernrunde starten“: unter den Klasse-4-Lernspielen (alle Aufgabenspiele der Stufe mit Fertigkeiten, z. B. Kopfrechen-Dojo, Satz-Werkstatt, Kartenmeister, Fahrrad-Profi, English Corner)
      zuerst das mit den meisten fälligen Wiederholungen, bei Gleichstand das weniger gespielte (so wechseln die Spiele ab); frisch: das Dojo.
      Ab Klasse 5 zählen bei Gleichstand zuerst die Runden des ganzen Fachs: So wechseln sich Mathe, Deutsch und Englisch ab. Im Fach steht der eigene Jahrgang vorn. */
  UI.learnGame = function () {
    const K = LT.k4, games = LT.games || {};
    const list = Object.keys(games).map((id) => games[id]).filter((g) => g && g.adaptive === 'k4' && g.grade >= 4 && (g.kind || 'lern') === 'lern' && g.skillKeys && g.skillKeys.length
      && (!LT.gameShown || LT.gameShown(g.id)));
    if (!list.length) { // das Dojo, sonst irgendein sichtbares Lernspiel ab Klasse 4
      const shown = (id) => !!games[id] && (!S.active() || !LT.gameShown || LT.gameShown(id));
      if (shown('kopfrechen-dojo')) return 'kopfrechen-dojo';
      return Object.keys(games).find((id) => games[id].grade >= 4 && (games[id].kind || 'lern') === 'lern' && shown(id)) || null;
    }
    const score = (g) => {
      let due = 0, rounds = 0;
      try { due = g.skillKeys.filter((k) => K.due(k)).length; } catch (e) { due = 0; }
      try { rounds = (LT.progress.game(g.id) || {}).rounds || 0; } catch (e) { rounds = 0; }
      return { due, rounds };
    };
    const upper = LT.progress.stageRank() >= 3, fach = {};
    if (upper) {
      list.forEach((g) => { const f = S.fachVon(g.area); fach[f] = (fach[f] || 0) + score(g).rounds; });
      list.sort((a, b) => b.grade - a.grade);
    }
    let best = null, bs = null;
    list.forEach((g) => {
      const sc = score(g), name = upper ? S.fachVon(g.area) : '';
      sc.fach = name; sc.sum = fach[name] || 0;
      if (!best || sc.due > bs.due || (sc.due === bs.due && (sc.sum < bs.sum || (sc.fach === bs.fach && sc.rounds < bs.rounds)))) { best = g; bs = sc; }
    });
    return best.id;
  };
  /** „Lernrunde starten“ startet wirklich eine Lernrunde (UI.learnGame), nicht nur die Karte. */
  UI.startLearn = function () {
    const a = A();
    const id = UI.learnGame();
    if (a.startGame && id && LT.games && LT.games[id]) a.startGame(id, { from: 'home' });
    else a.showHome();
  };
  /** Mitten im Kreativspiel: das bezahlte Zeitfenster ist um und keine Marke mehr frei. Das Bild ist gespeichert; „Weiter“ gibt es nur mit dem Elternpasswort. */
  UI.windowHint = function (def, done) {
    const a = A();
    const finish = () => { if (done) done(); };
    const leave = () => { finish(); try { a.showHome(); } catch (e) { /* egal */ } };
    const ov = UI.playHint(def, {
      midGame: true,
      go: () => { S.play.extend(); finish(); },
      learn: () => { finish(); UI.startLearn(); },
      later: leave,
    });
    return ov;
  };

  /* ---------------------------------------------------------------- Elternbereich „Klasse 3/4“ */
  /**
   * Inhalt des Tabs „Klasse 3/4“. h: { fmtMin, kpi, row, select, rerender } vom Elternbereich (gleiche Gestaltung wie die anderen Tabs).
   */
  UI.renderParents = function (body, h) {
    const upper = LT.progress.stageRank() >= 3; // ab Klasse 5 zählt alles ab Klasse 4 zusammen
    const inStage = upper ? 'ab der Lernstufe Klasse 4' : 'in der Lernstufe Klasse 4';
    const f = S.facts();
    const t = S.missions.today();
    const sk = S.streak();
    const st = S.play.status();
    body.appendChild(el('div.p-kpis',
      h.kpi(`${S.cards.count()}/${S.cards.total()}`, 'Karten im Forscher-Album'),
      h.kpi(`${S.badges.count()}/${S.badges.shown().length}`, 'Abzeichen'),
      h.kpi(t ? `${t.doneCount}/3` : '–', 'Tagesmissionen heute'),
      h.kpi(String(sk.cur), 'Lernstreifen (Tage)'),
      h.kpi(String(S.cnt('lr')), upper ? 'Lernrunden' : 'Lernrunden Klasse 4'),
      h.kpi(`${S.shine.balance()} ✨`, 'Glanzpunkte')));

    // Lernzeit je Bereich, 7 Tage
    const week = S.week();
    const areaIds = Array.from(new Set([].concat(...week.map((d) => Object.keys(d.a))))).sort();
    const card = el('div.p-card', el('h3', 'Lernzeit der letzten 7 Tage nach Bereichen'));
    if (!areaIds.length) card.appendChild(el('p.p-muted', `Noch keine Zeiten erfasst. Sie werden gezählt, sobald ${inStage} gespielt wird.`));
    else {
      const tbl = el('table.p-table', { 'data-test': 'k4s-week' });
      const head = el('tr', el('th', 'Bereich'));
      week.forEach((d) => head.appendChild(el('th', d.label)));
      head.appendChild(el('th', 'Summe'));
      tbl.appendChild(head);
      areaIds.forEach((id) => {
        const a = LT.areaById(id);
        const tr = el('tr', el('td', `${a ? a.icon + ' ' : ''}${a ? a.title : id}`));
        let sum = 0;
        week.forEach((d) => { const s = d.a[id] || 0; sum += s; tr.appendChild(el('td', s ? h.fmtMin(s) : '–')); });
        tr.appendChild(el('td', el('b', h.fmtMin(sum))));
        tbl.appendChild(tr);
      });
      const tot = el('tr.p-group-row', el('th', 'Gesamt'));
      let all = 0;
      week.forEach((d) => { all += d.total; tot.appendChild(el('th', d.total ? h.fmtMin(d.total) : '–')); });
      tot.appendChild(el('th', h.fmtMin(all)));
      tbl.appendChild(tot);
      card.appendChild(el('div.k4s-scroll', tbl));
      const kt = week.reduce((o, d) => { Object.keys(d.kt).forEach((k) => { o[k] = (o[k] || 0) + d.kt[k]; }); return o; }, {});
      card.appendChild(el('p.p-muted', `Davon: Lernen ${h.fmtMin(kt.l || 0)} · Spielen ${h.fmtMin(kt.s || 0)} · Kreatives ${h.fmtMin(kt.k || 0)} – alle drei zählen zum Tageslimit.`));
    }
    body.appendChild(card);

    // Spielanteil
    const play = el('div.p-card', el('h3', 'Spielanteil'));
    play.appendChild(el('p', 'Spiele und Kreatives (Malen, Code-Labor …) kosten eine Spielmarke, Lernrunden verdienen sie. So bleibt das Lernen vorne, ohne dass etwas verboten wird.'));
    const sel = el('select', { 'data-test': 'k4s-playshare' });
    [['locker', 'locker: 1 Marke zum Start + 1 je 2 Lernrunden'], ['streng', 'streng: 1 Marke je 3 Lernrunden'], ['aus', 'aus: keine Begrenzung']]
      .forEach(([v, l]) => sel.appendChild(el('option', { value: v, selected: v === st.mode }, l)));
    sel.addEventListener('change', () => { LT.progress.setSetting('playShare', sel.value); h.rerender(); });
    play.appendChild(h.row('Spielmarken', sel));
    play.appendChild(el('p.p-muted', st.mode === 'aus'
      ? `Heute: ${st.learn} Lernrunden, ${st.played} Spiel- oder Kreativrunden. Keine Begrenzung.`
      : `Heute: ${st.learn} Lernrunden, ${st.played} Spiel- oder Kreativrunden, noch ${st.tokens} ${plural(st.tokens, 'Marke', 'Marken')} frei. Am nächsten Tag beginnt es neu.`));
    body.appendChild(play);

    // Tagesmissionen
    const mc = el('div.p-card', el('h3', 'Tagesmissionen heute'));
    if (t) {
      const ul = el('ul');
      t.list.forEach((m) => ul.appendChild(el('li', (m.done ? '✔️ ' : ''), el('b', m.defs.map((d) => d.title).join(' oder ') + ': '), m.defs.map((d) => d.desc).join(' – oder – '), ` (${m.defs.map((d) => `${d.p}/${d.n}`).join(' · ')})`)));
      mc.appendChild(ul);
      mc.appendChild(el('p.p-muted', 'Drei Missionen je Tag, bestimmt aus Datum und Kind. Der Auffrischer nutzt fällige Fehlaufgaben, „Stärken“ die schwächste Fertigkeit. Es gibt keine Strafen; ein ausgelassener Tag unterbricht den Lernstreifen nicht.'));
    } else mc.appendChild(el('p.p-muted', `Missionen gibt es ${inStage}.`));
    body.appendChild(mc);

    // Abzeichen
    const bc = el('div.p-card', el('h3', `Abzeichen (${S.badges.count()} von ${S.badges.shown().length})`));
    const ul = el('ul.k4s-plist');
    S.badges.shown().forEach((b) => {
      const d = S.badges.earned()[b.id];
      ul.appendChild(el('li' + (S.badges.has(b.id) ? '.is-on' : ''), `${b.icon} `, el('b', b.title), ` – ${b.desc}${fmtDate(d) ? ' Geschafft am ' + fmtDate(d) + '.' : S.badges.has(b.id) ? ' Geschafft.' : ''}`));
    });
    bc.appendChild(ul);
    body.appendChild(bc);

    // Karten
    const cc = el('div.p-card', el('h3', 'Forscher-Album'));
    const by = S.cards.byRarity();
    cc.appendChild(el('p', `${S.cards.count()} von ${S.cards.total()} Karten gesammelt (gewöhnlich ${by.g.have}/${by.g.total}, selten ${by.s.have}/${by.s.total}, episch ${by.e.have}/${by.e.total}). Ungeöffnete Kartenpakete: ${S.cards.pending().length}.`));
    cc.appendChild(el('p.p-muted', `Jede Karte nennt einen geprüften Fakt. Kartenpakete gibt es für jedes zweite Abzeichen, gute Runden (jede ${S.CFG.GOOD_PER_PACK}.) und für drei geschaffte Tagesmissionen. Doppelte Karten werden zu Glanzpunkten, ${S.CFG.SHINE_PER_STICKER} ✨ ergeben einen Sticker.`));
    body.appendChild(cc);
    void f;
  };
})();
