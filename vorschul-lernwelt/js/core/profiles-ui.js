/* ==========================================================================
   Oberfläche der Kinderprofile (Daten und Regeln: js/core/profiles.js)
   - „Wer spielt?“ (LT.app.showWho): große Tier-Bilder, Flo spricht den ganzen Satz (Nichtleser)
   - Karte „Kinder“ im Elternbereich (hinter der Eltern-Schranke): anlegen, umbenennen, Tier ändern (vergebene Tiere gesperrt),
     löschen (zweistufig, vorher Export des KOMPLETTEN Standes), gelöschtes Kind aus der Konto-Kopie wiederherstellen,
     Gerät fest einem Kind zuordnen, Wechsel, Hinweis „Lernstufe/Tageslimit prüfen“ für neue Kinder
   - Kopfzeile im Elternbereich (UI.renderHead) und Tier-Chip auf der Weltkarte (UI.chip) bei mehreren Kindern
   Das Kind kann hier nichts anlegen oder löschen: Die Karte gibt es nur im Elternbereich; das Chip ist nicht antippbar.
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

  /* ---------------- Kopfzeile, Chip, Namen ---------------- */
  /** „🦊 Mia“ (Tier + Name) für Rückfragen; mit mehreren Kindern das spielende Kind, sonst leer. */
  UI.tag = (e) => (e ? e.avatar + ' ' + Pr.label(e) : '');
  UI.activeTag = () => (Pr.count() > 1 ? UI.tag(Pr.active()) : '');
  const headText = () => { const e = Pr.active(); return [U.emoji(e.avatar), ' ' + Pr.label(e), el('small', ' (spielt gerade)')]; };
  /** Feste Kopfzeile im Elternbereich (nur bei mehreren Kindern): wessen Daten man gerade sieht, mit Wechsel. */
  UI.renderHead = function () {
    if (Pr.count() < 2) return null;
    const name = el('span.kid-head-name', { 'data-kid-head-name': '1' }, ...headText());
    return el('div.kid-head', { 'data-kid-head': '1', role: 'group', 'aria-label': 'Es wird das Kind angezeigt, das gerade spielt' }, name,
      el('button.p-btn.light.small', { type: 'button', 'data-kid-head-switch': '1', on: { click: () => UI.pickKid() } }, '🔁 Wechseln'));
  };
  /** Kleines Tier in der Kopfzeile der Weltkarte (nur bei mehreren Kindern; kein Knopf – Wechsel gibt es nur im Elternbereich). */
  UI.chip = function () {
    if (Pr.count() < 2) return null;
    const e = Pr.active();
    return el('span.kid-chip', { role: 'img', 'aria-label': 'Es spielt ' + Pr.label(e), 'data-kid-chip': e.id }, U.emoji(e.avatar));
  };
  /** Namen, Tiere und Überschriften nach einer Änderung der Liste sofort angleichen (kein Neuaufbau: Eingaben bleiben stehen). */
  function syncNames() {
    const act = Pr.active();
    document.querySelectorAll('input[data-kid-name]').forEach((i) => {
      const e = Pr.get(i.getAttribute('data-kid-name'));
      if (e && i !== document.activeElement && i.value !== e.name) i.value = e.name;
      if (e) i.setAttribute('aria-label', 'Name von ' + Pr.label(e));
    });
    document.querySelectorAll('input[data-active-name]').forEach((i) => { if (act.name && i !== document.activeElement && i.value !== act.name && Pr.count() > 1) i.value = act.name; });
    document.querySelectorAll('[data-kid-title]').forEach((h) => { h.textContent = UI.titleText(); });
    document.querySelectorAll('[data-kid-head-name]').forEach((h) => h.replaceChildren(...headText()));
    document.querySelectorAll('.kid-chip').forEach((c) => { c.replaceChildren(U.emoji(act.avatar)); c.setAttribute('aria-label', 'Es spielt ' + Pr.label(act)); });
    document.querySelectorAll('[data-kid-avatar]').forEach((b) => { const e = Pr.get(b.getAttribute('data-kid-avatar')); if (e && b.textContent !== e.avatar) b.replaceChildren(U.emoji(e.avatar)); });
  }
  UI.syncNames = syncNames;
  /** Überschrift der Karte „Kind“ im Elternbereich. */
  UI.titleText = () => (Pr.count() > 1 ? 'Kind: ' + UI.tag(Pr.active()) + ' (spielt gerade)' : 'Kind');
  window.addEventListener('lt:profiles', () => { try { syncNames(); } catch (e) { /* egal */ } });

  /* ---------------- Elternbereich: Karte „Kinder“ ---------------- */
  function download(text, name) {
    const blob = new Blob([text], { type: 'application/json' });
    const a = el('a', { href: URL.createObjectURL(blob), download: name });
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }
  const fileName = (e) => 'lernwelt-fortschritt-' + (Pr.slug(Pr.label(e)) || e.id) + '-' + fmtDate() + '.json';
  /** KOMPLETTER Stand des Kindes als Datei (Sterne, Sticker, Reise, Forscherbuch, Ausmalbilder, Hinweise …). */
  function exportKid(e) {
    const text = Pr.exportFull(e.id);
    if (!text) { toast('Für ' + Pr.label(e) + ' gibt es noch keinen Spielstand zum Sichern'); return false; }
    download(text, fileName(e));
    return true;
  }
  UI.exportKid = exportKid;
  const fmtAt = (ms) => new Date(ms).toLocaleString('de-DE', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) + ' Uhr';
  /** Tier auswählen (Dialog); vergebene Tiere sind gesperrt (ausgegraut, mit ✓ und dem Namen des Kindes). Liefert das Tier oder null. */
  function chooseAvatar(current, takenBy) {
    return new Promise((resolve) => {
      const finish = (v) => { ov.remove(); resolve(v); };
      const btns = Pr.AVATARS.map((a) => {
        const taken = takenBy[a];
        const b = el('button.kid-avatar-opt' + (a === current ? '.on' : '') + (taken ? '.taken' : ''), {
          type: 'button', 'aria-label': a + (taken ? ' – schon vergeben an ' + taken : ''), 'aria-pressed': String(a === current), 'data-avatar': a,
          on: { click: () => { if (!taken) finish(a); } },
        }, U.emoji(a), taken ? el('span.kid-taken-mark', { 'aria-hidden': 'true' }, '✓') : null, taken ? el('small', taken) : null);
        if (taken) { b.disabled = true; b.setAttribute('aria-disabled', 'true'); }
        return b;
      });
      const ov = LT.ui.overlay([
        el('p.ask-text', 'Welches Tier soll das Kind sein?'),
        el('div.kid-avatar-grid', ...btns),
        el('div.ask-buttons', el('button.p-btn.light', { type: 'button', on: { click: () => finish(null) } }, 'Abbrechen')),
      ], { className: 'ask.kid-avatar-dlg', cancel: () => finish(null) });
    });
  }
  function takenMap(exceptId) {
    const m = {};
    Pr.list().forEach((e) => { if (e.id !== exceptId) m[e.avatar] = Pr.label(e); });
    return m;
  }
  /** Wechsel zu einem Kind mit Rückfrage (Eltern). */
  function confirmSwitch(e) {
    return LT.ui.ask('Zu ' + UI.tag(e) + ' wechseln? Der Spielstand von ' + UI.tag(Pr.active()) + ' wird gesichert und die Lernwelt lädt neu (danach erscheint wieder das Titelbild).', { yes: 'Wechseln' }).then((ok) => { if (ok) Pr.switchTo(e.id); return ok; });
  }
  /** Kind zum Wechseln auswählen (Kopfzeile im Elternbereich). */
  UI.pickKid = function () {
    const act = Pr.activeId();
    const finish = (v) => { ov.remove(); if (v) confirmSwitch(v); };
    const rows = Pr.list().filter((e) => e.id !== act).map((e) => el('button.p-btn.light.kid-pick', { type: 'button', 'data-kid-pick': e.id, on: { click: () => finish(e) } }, U.emoji(e.avatar), ' ' + Pr.label(e)));
    const ov = LT.ui.overlay([
      el('p.ask-text', 'Zu welchem Kind wechseln? Jetzt spielt ' + UI.tag(Pr.active()) + '.'),
      el('div.ask-buttons.kid-picks', ...rows),
      el('div.ask-buttons', el('button.p-btn.light', { type: 'button', on: { click: () => finish(null) } }, 'Abbrechen')),
    ], { className: 'ask', cancel: () => finish(null) });
    return ov;
  };

  /** Löschen in zwei Stufen; vorher kann der KOMPLETTE Stand als Datei gesichert werden. */
  async function deleteKid(e, redraw) {
    const cloud = !!(LT.cloud && LT.cloud.available && LT.cloud.available());
    const choice = await new Promise((resolve) => {
      const finish = (v) => { ov.remove(); resolve(v); };
      const ov = LT.ui.overlay([
        el('p.ask-text', UI.tag(e) + ' löschen? Sterne, Sticker, Reise, Forscherbuch, Ausmalbilder und Einstellungen dieses Kindes werden von diesem Gerät entfernt. „Spielstand sichern“ legt vorher eine Datei mit dem kompletten Stand an; sie lässt sich später im Elternbereich beim richtigen Kind mit „Sicherung laden“ wieder einspielen (zuerst ein Kind anlegen und zu ihm wechseln).'),
        el('div.ask-buttons',
          el('button.p-btn.light', { type: 'button', on: { click: () => finish('cancel') } }, 'Abbrechen'),
          el('button.p-btn.light', { type: 'button', 'data-kid-export': e.id, on: { click: () => { exportKid(e); } } }, '⬇ Spielstand sichern'),
          el('button.p-btn', { type: 'button', on: { click: () => finish('go') } }, 'Weiter')
        ),
      ], { className: 'ask', cancel: () => finish('cancel') });
    });
    if (choice !== 'go') return;
    const ok = await LT.ui.ask('Wirklich endgültig löschen: ' + UI.tag(e) + '? Der Stand wird von diesem Gerät entfernt' + (cloud
      ? '. Im Konto bleibt – falls dort schon etwas gesichert war – eine letzte Sicherheitskopie (Stand der letzten Konto-Sicherung); sie lässt sich im Elternbereich über „Gelöschtes Kind wiederherstellen“ zurückholen.'
      : '. Ohne Konto bleibt keine Kopie zurück – nur die Datei, falls Sie sie gesichert haben.') + ' Das Kind selbst ist danach weg.', { yes: 'Endgültig löschen', danger: true });
    if (!ok) return;
    const r = Pr.remove(e.id);
    if (!r) return toast('Das letzte Kind kann nicht gelöscht werden');
    if (LT.cloud && LT.cloud.syncProfiles) LT.cloud.syncProfiles().catch(() => {});
    toast(Pr.label(e) + ' wurde gelöscht');
    if (r === 'active') { try { await Pr.switchTo(LT.store.get('profileActive', Pr.list()[0].id), { cloudWaitMs: 2500 }); } catch (x) { /* egal */ } return; }
    redraw();
  }

  /** Gelöschtes Kind aus der Konto-Kopie als NEUES Kind wiederherstellen (nur mit Konto und vorhandener Kopie). */
  async function restoreDeleted(redraw) {
    const C = LT.cloud;
    if (!Pr.canAdd()) return toast('Es sind höchstens ' + Pr.MAX + ' Kinder möglich – zuerst ein Kind löschen');
    let list;
    try { list = await C.listDeleted(); } catch (x) { list = null; }
    if (!list) return toast('Die Sicherungen im Konto konnten gerade nicht gelesen werden');
    if (!list.length) return toast('Im Konto gibt es keine Sicherheitskopie eines gelöschten Kindes');
    const chosen = await new Promise((resolve) => {
      const finish = (v) => { ov.remove(); resolve(v); };
      const rows = list.map((b) => el('button.p-btn.light.p-backup', { type: 'button', 'data-deleted': b.id, on: { click: () => finish(b) } },
        (b.name || 'Kind ohne Namen') + ' – ' + (b.stars == null ? '? Sterne' : b.stars + (b.stars === 1 ? ' Stern' : ' Sterne')) + ' – gesichert am ' + fmtAt(b.at)));
      const ov = LT.ui.overlay([
        el('p.ask-text', 'Welches gelöschte Kind soll als neues Kind zurückkommen?'),
        el('div.ask-buttons.p-backups', ...rows),
        el('div.ask-buttons', el('button.p-btn.light', { type: 'button', on: { click: () => finish(null) } }, 'Abbrechen')),
      ], { className: 'ask', cancel: () => finish(null) });
    });
    if (!chosen) return;
    const yes = await LT.ui.ask((chosen.name || 'Das Kind') + ' wird mit dem gesicherten Stand (' + (chosen.stars == null ? '?' : chosen.stars) + ' Sterne) als neues Kind angelegt; ein Tier wird neu vergeben.', { yes: 'Wiederherstellen' });
    if (!yes) return;
    let data;
    try { data = await C.readDeleted(chosen.id, chosen.backup); } catch (x) { return toast('Die Sicherheitskopie konnte nicht gelesen werden'); }
    let e;
    try { e = Pr.createFromKeys(data.name, null, data.keys); } catch (x) { return toast(String(x.message || x)); }
    if (C.syncProfiles) C.syncProfiles().catch(() => {});
    toast('↩ ' + Pr.label(e) + ' wiederhergestellt');
    const go = await LT.ui.ask('Jetzt zu ' + UI.tag(e) + ' wechseln?', { yes: 'Wechseln', no: 'Später' });
    if (go) Pr.switchTo(e.id); else { Pr.markPicked(); redraw(); }
  }

  /**
   * Karte „Kinder“ bauen. redraw() baut den Elternbereich neu auf (nach Änderungen).
   */
  UI.renderCard = function (redraw) {
    const card = el('div.p-card.kids-card', { 'data-kids': '1' }, el('h3', '👧👦 Kinder'));
    const list = Pr.list();
    const activeId = Pr.activeId();
    const bound = Pr.bound();
    const cloudOn = !!(LT.cloud && LT.cloud.available && LT.cloud.available());
    card.appendChild(el('p.p-muted', list.length > 1
      ? 'Jedes Kind hat seinen eigenen Spielstand (Sterne, Sticker, Reise) und seine eigenen Einstellungen (Lernstufe, Tageslimit, Vorlesen …). Auf allen Geräten im selben Konto sind dieselben Kinder bekannt. Spielstand-Sicherung, Export/Import und „Alles zurücksetzen“ im Bereich „Daten“ gelten nur für das Kind, das gerade spielt.'
      : 'Spielen mehrere Kinder (auch auf mehreren Geräten im selben Konto), legen Sie hier für jedes Kind ein eigenes Profil an. Mit nur einem Kind startet die Lernwelt wie bisher ohne Nachfrage.'));

    // Mehr Kinder als erlaubt (z. B. beim Vereinigen zweier Geräte): nichts geht verloren, aber nicht alle sind spielbar
    const extra = Pr.overflow();
    if (extra.length) {
      card.appendChild(el('p.kid-overflow', { role: 'status', 'data-kid-overflow': String(extra.length) },
        '⚠️ Im Konto sind mehr als ' + Pr.MAX + ' Kinder bekannt. Angezeigt werden die ' + Pr.MAX + ' ältesten Profile. Nicht angezeigt (aber nicht gelöscht): ' + extra.map((x) => x.avatar + ' ' + (x.name || 'ohne Namen')).join(', ') + '. Löschen Sie ein Kind, dann rückt das nächste nach.'));
    }

    // Neue Kinder: Einstellungen gelten je Kind
    Pr.hints().forEach((e) => {
      const isActive = e.id === activeId;
      card.appendChild(el('div.kid-hint', { role: 'status', 'data-kid-hint': e.id },
        el('p', '🆕 Lernstufe und Tageslimit für ' + UI.tag(e) + ' prüfen. Diese Einstellungen gelten je Kind' + (isActive ? ' – die Karten „Lernstufe“ und „Bildschirmzeit“ weiter unten gelten gerade für ' + Pr.label(e) + '.' : ': erst zu ' + Pr.label(e) + ' wechseln, dann einstellen.')),
        el('div.kid-actions',
          isActive ? null : el('button.p-btn.light.small', { type: 'button', 'data-kid-hint-switch': e.id, on: { click: () => confirmSwitch(e) } }, 'Zu ' + Pr.label(e) + ' wechseln'),
          el('button.p-btn.light.small', { type: 'button', 'data-kid-hint-done': e.id, on: { click: () => { Pr.clearHint(e.id); redraw(); } } }, 'Erledigt'))));
    });

    list.forEach((e) => {
      const isActive = e.id === activeId;
      const name = el('input', { type: 'text', value: e.name || '', placeholder: 'Name', maxLength: Pr.NAME_MAX, 'aria-label': 'Name von ' + Pr.label(e), 'data-kid-name': e.id });
      name.addEventListener('change', () => { Pr.rename(e.id, name.value); toast('Name gespeichert'); }); // kein Neuaufbau: der Fokuswechsel zu einem anderen Knopf darf nicht verschluckt werden; Überschriften/Felder gleicht syncNames an
      const av = el('button.kid-avatar', { type: 'button', title: 'Tier ändern', 'aria-label': 'Tier ändern für ' + Pr.label(e), 'data-kid-avatar': e.id, on: { click: async () => {
        const a = await chooseAvatar(e.avatar, takenMap(e.id));
        if (a && a !== e.avatar) { Pr.setAvatar(e.id, a); if (LT.cloud && LT.cloud.syncProfiles) LT.cloud.syncProfiles().catch(() => {}); redraw(); }
      } } }, U.emoji(e.avatar));
      const badges = el('span.kid-badges',
        isActive ? el('span.kid-badge.on', 'spielt gerade') : null,
        bound === e.id ? el('span.kid-badge', '📌 dieses Gerät') : null);
      const actions = el('div.kid-actions',
        isActive ? null : el('button.p-btn.light.small', { type: 'button', 'data-kid-switch': e.id, on: { click: () => { confirmSwitch(e); } } }, 'Wechseln'),
        el('button.p-btn.light.small', { type: 'button', 'data-kid-export': e.id, on: { click: () => exportKid(e) } }, '⬇ Sichern'),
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
        LT.ui.ask('Dieses Gerät gehört fest zu ' + UI.tag(e) + '. Es startet dann immer direkt mit diesem Kind' + (move ? ' (die Lernwelt lädt jetzt neu).' : '.'), { yes: 'Festlegen' }).then((ok) => {
          if (!ok) { redraw(); return; }
          Pr.bind(id);
          if (move) Pr.switchTo(id); else { toast('Gerät gehört jetzt fest zu ' + Pr.label(e)); redraw(); }
        });
      });
      const lab = el('label', 'Dieses Gerät gehört fest:');
      sel.id = 'kids-bind';
      lab.htmlFor = sel.id;
      card.appendChild(el('div.p-row', lab, sel));
      card.appendChild(el('p.p-muted', 'Geräte-Zuordnung: ' + (bound ? '📌 startet immer direkt mit ' + Pr.label(Pr.get(bound)) + ' (ohne Nachfrage).' : 'nicht fest – beim Start wählt das Kind sein Tier („Wer spielt?“). Empfehlung: Gehört ein Gerät meist einem Kind, hier fest zuordnen – dann kann sich niemand versehentlich in den Spielstand des anderen Kindes spielen.') + ' Die Zuordnung gilt nur für dieses Gerät und wird nicht im Konto gespeichert.'));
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
        toast('➕ ' + Pr.label(e) + ' hinzugefügt – bitte Lernstufe und Tageslimit prüfen');
        const go = await LT.ui.ask('Jetzt zu ' + Pr.label(e) + ' wechseln? (Der Spielstand von ' + Pr.label(Pr.active()) + ' wird vorher gesichert.) Lernstufe und Tageslimit gelten je Kind: Danach können Sie sie für ' + Pr.label(e) + ' prüfen.', { yes: 'Wechseln', no: 'Später' });
        if (go) Pr.switchTo(e.id); else { Pr.markPicked(); redraw(); } // „Später“: das Kind, das jetzt spielt, bleibt dran (kein „Wer spielt?“ gleich danach)
      } } }, '➕ Kind hinzufügen');
      card.appendChild(el('div.p-row.kid-new', avBtn, nameIn, add));
    } else {
      card.appendChild(el('p.p-muted', 'Es sind höchstens ' + Pr.MAX + ' Kinder möglich.'));
    }

    // Gelöschtes Kind aus der Konto-Kopie zurückholen
    if (cloudOn && Pr.deletedIds().length && LT.cloud.listDeleted) {
      card.appendChild(el('div.p-row', el('button.p-btn.light', { type: 'button', 'data-kid-restore': '1', on: { click: () => restoreDeleted(redraw) } }, '↩ Gelöschtes Kind wiederherstellen')));
      card.appendChild(el('p.p-muted', 'Beim Löschen bleibt im Konto eine letzte Sicherheitskopie des Kindes (falls dort etwas gesichert war). Sie kommt als neues Kind zurück.'));
    }
    return card;
  };
})();
