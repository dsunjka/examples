/* ==========================================================================
   Oberfläche der Kinderprofile (Daten und Regeln: js/core/profiles.js)
   - „Wer spielt?“ (LT.app.showWho): große Tier-Bilder, Flo spricht den ganzen Satz (Nichtleser)
   - Karte „Kinder“ im Elternbereich (hinter der Eltern-Schranke): anlegen, umbenennen, Tier ändern,
     löschen (zweistufig, vorher Export-Angebot), Gerät fest einem Kind zuordnen, Wechsel
   Das Kind kann hier nichts anlegen oder löschen: Die Karte gibt es nur im Elternbereich.
   ========================================================================== */
(function () {
  'use strict';
  const LT = window.LT;
  const U = LT.util;
  const el = U.el;
  const Pr = LT.profiles;
  const UI = {};
  LT.profilesUI = UI;

  const toast = (t) => LT.ui.toast(t, 2200, { say: false });
  const fmtDate = () => U.today();

  /* ---------------- „Wer spielt?“ ---------------- */
  UI.showWho = function (next) {
    const A = LT.app;
    A.screen = 'who';
    const { screen } = LT.ui.screen({ className: 'who-screen', place: 'sky' });
    screen.style.setProperty('--area', '#ff8a3d');
    LT.ui.setMascot({ hidden: true });
    const say = () => LT.speech.say((A.SAY && A.SAY.WHO) || 'Wer spielt heute?');
    const pick = (id) => {
      LT.sfx.play('pop');
      Pr.markPicked();
      if (id === Pr.activeId()) { A.screen = null; next(); return; }
      Pr.switchTo(id).catch(() => { A.screen = null; next(); });
    };
    const cards = Pr.list().map((e) => el('button.who-card', {
      type: 'button',
      'aria-label': Pr.label(e),
      'data-profile': e.id,
      on: { click: () => pick(e.id) },
    }, el('span.who-animal', U.emoji(e.avatar)), e.name ? el('span.who-name', e.name) : null));
    const again = el('button.who-ear', { type: 'button', 'aria-label': 'Nochmal anhören', title: 'Nochmal anhören', on: { click: say } }, U.emoji('🔊'));
    screen.appendChild(el('div.who', el('div.who-head', el('h1', 'Wer spielt?'), again), el('div.who-grid.n' + cards.length, ...cards)));
    setTimeout(say, 250);
  };

  /* ---------------- Elternbereich: Karte „Kinder“ ---------------- */
  function download(text, name) {
    const blob = new Blob([text], { type: 'application/json' });
    const a = el('a', { href: URL.createObjectURL(blob), download: name });
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }
  const fileName = (e) => 'lernwelt-fortschritt-' + (Pr.label(e).toLowerCase().replace(/[^a-z0-9äöüß]+/g, '-').replace(/^-|-$/g, '') || e.id) + '-' + fmtDate() + '.json';
  function exportKid(e) {
    const text = Pr.exportData(e.id);
    if (!text) { toast('Für ' + Pr.label(e) + ' gibt es noch keinen Spielstand zum Sichern'); return false; }
    download(text, fileName(e));
    return true;
  }
  /** Tier auswählen (Dialog); liefert das gewählte Tier oder null. */
  function chooseAvatar(current, takenBy) {
    return new Promise((resolve) => {
      const finish = (v) => { ov.remove(); resolve(v); };
      const btns = Pr.AVATARS.map((a) => el('button.kid-avatar-opt' + (a === current ? '.on' : ''), {
        type: 'button', 'aria-label': a, 'aria-pressed': String(a === current),
        on: { click: () => finish(a) },
      }, U.emoji(a), takenBy[a] ? el('small', takenBy[a]) : null));
      const ov = LT.ui.overlay([
        el('p.ask-text', 'Welches Tier soll das Kind sein?'),
        el('div.kid-avatar-grid', ...btns),
        el('div.ask-buttons', el('button.p-btn.light', { type: 'button', on: { click: () => finish(null) } }, 'Abbrechen')),
      ], { className: 'ask', cancel: () => finish(null) });
    });
  }
  function takenMap(exceptId) {
    const m = {};
    Pr.list().forEach((e) => { if (e.id !== exceptId) m[e.avatar] = Pr.label(e); });
    return m;
  }
  /** Löschen in zwei Stufen; vorher kann der Spielstand als Datei gesichert werden. */
  async function deleteKid(e, redraw) {
    const choice = await new Promise((resolve) => {
      const finish = (v) => { ov.remove(); resolve(v); };
      const ov = LT.ui.overlay([
        el('p.ask-text', Pr.label(e) + ' löschen? Der Spielstand dieses Kindes geht dabei verloren. Möchten Sie ihn vorher als Datei sichern?'),
        el('div.ask-buttons',
          el('button.p-btn.light', { type: 'button', on: { click: () => finish('cancel') } }, 'Abbrechen'),
          el('button.p-btn.light', { type: 'button', on: { click: () => { exportKid(e); } } }, '⬇ Spielstand sichern'),
          el('button.p-btn', { type: 'button', on: { click: () => finish('go') } }, 'Weiter')
        ),
      ], { className: 'ask', cancel: () => finish('cancel') });
    });
    if (choice !== 'go') return;
    const cloud = !!(LT.cloud && LT.cloud.available && LT.cloud.available());
    const ok = await LT.ui.ask('Wirklich endgültig löschen: ' + Pr.label(e) + '? Sterne, Sticker und die Reise dieses Kindes werden von diesem Gerät entfernt' + (cloud ? '; im Konto bleibt nur eine letzte Sicherheitskopie' : '') + '. Das lässt sich nicht rückgängig machen.', { yes: 'Endgültig löschen', danger: true });
    if (!ok) return;
    const r = Pr.remove(e.id);
    if (!r) return toast('Das letzte Kind kann nicht gelöscht werden');
    if (LT.cloud && LT.cloud.syncProfiles) LT.cloud.syncProfiles().catch(() => {});
    toast(Pr.label(e) + ' wurde gelöscht');
    if (r === 'active') { try { await Pr.switchTo(LT.store.get('profileActive', Pr.list()[0].id), { cloudWaitMs: 2500 }); } catch (x) { /* egal */ } return; }
    redraw();
  }

  /**
   * Karte „Kinder“ bauen. redraw() baut den Elternbereich neu auf (nach Änderungen).
   */
  UI.renderCard = function (redraw) {
    const card = el('div.p-card.kids-card', { 'data-kids': '1' }, el('h3', '👧👦 Kinder'));
    const list = Pr.list();
    const activeId = Pr.activeId();
    const bound = Pr.bound();
    card.appendChild(el('p.p-muted', list.length > 1
      ? 'Jedes Kind hat seinen eigenen Spielstand (Sterne, Sticker, Reise, Einstellungen). Auf allen Geräten im selben Konto sind dieselben Kinder bekannt. Spielstand-Sicherung, Export/Import und „Alles zurücksetzen“ gelten nur für das Kind, das gerade spielt.'
      : 'Spielen mehrere Kinder (auch auf mehreren Geräten im selben Konto), legen Sie hier für jedes Kind ein eigenes Profil an. Mit nur einem Kind startet die Lernwelt wie bisher ohne Nachfrage.'));

    list.forEach((e) => {
      const isActive = e.id === activeId;
      const name = el('input', { type: 'text', value: e.name || '', placeholder: 'Name', maxLength: Pr.NAME_MAX, 'aria-label': 'Name von ' + Pr.label(e), 'data-kid-name': e.id });
      name.addEventListener('change', () => { Pr.rename(e.id, name.value); toast('Name gespeichert'); }); // kein Neuaufbau: der Fokuswechsel zu einem anderen Knopf darf nicht verschluckt werden
      const av = el('button.kid-avatar', { type: 'button', title: 'Tier ändern', 'aria-label': 'Tier ändern für ' + Pr.label(e), 'data-kid-avatar': e.id, on: { click: async () => {
        const a = await chooseAvatar(e.avatar, takenMap(e.id));
        if (a && a !== e.avatar) { Pr.setAvatar(e.id, a); if (LT.cloud && LT.cloud.syncProfiles) LT.cloud.syncProfiles().catch(() => {}); redraw(); }
      } } }, U.emoji(e.avatar));
      const badges = el('span.kid-badges',
        isActive ? el('span.kid-badge.on', 'spielt gerade') : null,
        bound === e.id ? el('span.kid-badge', '📌 dieses Gerät') : null);
      const actions = el('div.kid-actions',
        isActive ? null : el('button.p-btn.light.small', { type: 'button', 'data-kid-switch': e.id, on: { click: () => {
          LT.ui.ask('Zu ' + Pr.label(e) + ' wechseln? Der Spielstand wird gesichert und die Lernwelt lädt neu.', { yes: 'Wechseln' }).then((ok) => { if (ok) Pr.switchTo(e.id); });
        } } }, 'Wechseln'),
        el('button.p-btn.light.small', { type: 'button', on: { click: () => exportKid(e) } }, '⬇ Sichern'),
        list.length > 1 ? el('button.p-btn.danger.small', { type: 'button', 'data-kid-delete': e.id, on: { click: () => deleteKid(e, redraw) } }, '🗑 Löschen') : null);
      card.appendChild(el('div.kid-row' + (isActive ? '.active' : ''), { 'data-kid': e.id }, av, el('div.kid-main', name, badges), actions));
    });

    // Gerät fest einem Kind zuordnen
    if (list.length > 1) {
      const sel = el('select', { 'aria-label': 'Dieses Gerät gehört fest', 'data-bind': '1' });
      sel.appendChild(el('option', { value: '', selected: !bound }, 'Niemand – beim Start fragen „Wer spielt?“'));
      list.forEach((e) => sel.appendChild(el('option', { value: e.id, selected: bound === e.id }, e.avatar + ' ' + Pr.label(e))));
      sel.addEventListener('change', () => {
        const id = sel.value;
        if (!id) { Pr.bind(null); toast('Dieses Gerät fragt beim Start wieder „Wer spielt?“'); redraw(); return; }
        const e = Pr.get(id);
        const move = id !== activeId;
        LT.ui.ask('Dieses Gerät gehört fest zu ' + Pr.label(e) + '. Es startet dann immer direkt mit diesem Kind' + (move ? ' (die Lernwelt lädt jetzt neu).' : '.'), { yes: 'Festlegen' }).then((ok) => {
          if (!ok) { redraw(); return; }
          Pr.bind(id);
          if (move) Pr.switchTo(id); else { toast('Gerät gehört jetzt fest zu ' + Pr.label(e)); redraw(); }
        });
      });
      const lab = el('label', 'Dieses Gerät gehört fest:');
      sel.id = 'kids-bind';
      lab.htmlFor = sel.id;
      card.appendChild(el('div.p-row', lab, sel));
      card.appendChild(el('p.p-muted', 'Geräte-Zuordnung: ' + (bound ? '📌 startet immer direkt mit ' + Pr.label(Pr.get(bound)) + ' (ohne Nachfrage).' : 'nicht fest – beim Start wählt das Kind sein Tier („Wer spielt?“).') + ' Die Zuordnung gilt nur für dieses Gerät und wird nicht im Konto gespeichert.'));
    }

    // Kind hinzufügen
    if (Pr.canAdd()) {
      const used = Pr.list().map((e) => e.avatar);
      let avatar = Pr.AVATARS.filter((a) => used.indexOf(a) < 0)[0] || Pr.AVATARS[0];
      const nameIn = el('input', { type: 'text', placeholder: 'Name des Kindes', maxLength: Pr.NAME_MAX, 'aria-label': 'Name des neuen Kindes', 'data-kid-new': 'name' });
      const avBtn = el('button.kid-avatar', { type: 'button', title: 'Tier wählen', 'aria-label': 'Tier wählen', 'data-kid-new': 'avatar', on: { click: async () => {
        const a = await chooseAvatar(avatar, takenMap(null));
        if (a) { avatar = a; avBtn.replaceChildren(U.emoji(a)); }
      } } }, U.emoji(avatar));
      const add = el('button.p-btn', { type: 'button', 'data-kid-new': 'add', on: { click: async () => {
        let e;
        try { e = Pr.create(nameIn.value, avatar); } catch (x) { toast(String(x.message || x)); return; }
        if (LT.cloud && LT.cloud.syncProfiles) LT.cloud.syncProfiles().catch(() => {});
        toast('➕ ' + Pr.label(e) + ' hinzugefügt');
        const go = await LT.ui.ask('Jetzt zu ' + Pr.label(e) + ' wechseln? (Der Spielstand von ' + Pr.label(Pr.active()) + ' wird vorher gesichert.)', { yes: 'Wechseln', no: 'Später' });
        if (go) Pr.switchTo(e.id); else redraw();
      } } }, '➕ Kind hinzufügen');
      card.appendChild(el('div.p-row.kid-new', avBtn, nameIn, add));
    } else {
      card.appendChild(el('p.p-muted', 'Es sind höchstens ' + Pr.MAX + ' Kinder möglich.'));
    }
    return card;
  };
})();
