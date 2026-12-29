/* ==========================================================================
   Oberfläche der Kinderprofile (Daten und Regeln: js/core/profiles.js)
   - „Wer spielt?“ (UI.showWho) bei JEDEM Start: große Tier-Bilder + gleich große Kachel „➕ Neu“ (hinter der Eltern-Schranke),
     Flo spricht den ganzen Satz (Nichtleser); „Neu“ und der Erststart öffnen UI.showForm (Tier, Name, Alter 3–10, Pflichtfelder)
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

  /* ---------------- „Wer spielt?“ und Anlage-Formular ---------------- */
  const sigOfList = () => JSON.stringify(Pr.shown().map((e) => [e.id, e.avatar, Pr.shownName(e)]));
  const STAGE_LABEL = LT.stages.LABEL;
  /** „Vorschule, Pause nach 15 Min., Tageslimit 30 Min.“ – die Startvoreinstellungen zu einem Alter in Worten. */
  UI.presetText = function (age) {
    const p = Pr.presetFor(age);
    if (!p) return '';
    return 'Lernstufe ' + (STAGE_LABEL[p.stage] || p.stage) + ', Bewegungspause nach ' + p.breakMinutes + ' Minuten, Tageslimit ' + p.dailyLimit + ' Minuten';
  };
  let current = null; // { kind: 'who' | 'wait' | 'first' | 'form', next, sig, rerender } – für den Abgleich, wenn die Kinderliste aus dem Konto nachkommt

  /**
   * Start: „Wer spielt?“ (bei JEDEM Start, auch mit nur einem Kind) bzw. beim Erststart das Anlage-Formular.
   * next() läuft, wenn das Kind gewählt ist, das schon geladen ist; ein anderes Kind lädt LT.app.wechsleKind und öffnet selbst die Weltkarte.
   * opts.start: erster Bildschirm der App (ersetzt das Titelbild): mit Flo und Schriftzug; Flo fragt erst auf Tipp, vorher erlaubt der Browser keinen Ton.
   */
  UI.showWho = function (next, opts) {
    // Mit Konto zuerst die erste Konto-Lesung abwarten (kurz, mit Zeitlimit): ein frisches Zweitgerät kennt die Kinder noch nicht
    // (Erststart) bzw. bekommt gleich den Stand von p1 aus dem Konto eingespielt (Neuladen). Nur der erste Aufruf wartet (opts.waited).
    if (!(opts && opts.waited) && Pr.waitForAccount()) return UI.showWait(next, opts);
    if (Pr.firstRun()) return UI.showForm(next, { first: true });
    const A = LT.app;
    const start = !!(opts && opts.start);
    A.screen = 'who';
    const { screen } = LT.ui.screen({ className: 'who-screen' + (start ? ' who-start' : ''), place: 'sky' });
    screen.style.setProperty('--area', '#ff8a3d');
    LT.schrift.geteilt(screen);
    LT.ui.setMascot({ hidden: true });
    let gewaehlt = false;
    const say = () => LT.speech.say((A.SAY && A.SAY.WHO) || 'Wer spielt heute?');
    const pick = (id) => {
      if (gewaehlt) return; // zweiter Tipp, während das Kind lädt
      gewaehlt = true;
      A.tonAn();
      LT.speech.stop();
      LT.sfx.play('pop');
      current = null;
      if (id === Pr.activeId()) { A.starteKind(next); return; }
      Pr.switchTo(id).catch(() => { A.screen = null; next(); });
    };
    const cards = Pr.shown().map((e) => { // ohne Platzhalter-p1 (nie gespielt, unbenannt): kein namenloses Geisterkind in der Auswahl
      const nm = Pr.shownName(e);
      return el('button.who-card', {
        type: 'button',
        'aria-label': Pr.label(e),
        'data-profile': e.id,
        on: { click: () => pick(e.id) },
      }, el('span.who-animal', U.emoji(e.avatar)), nm ? el('span.who-name', nm) : null);
    });
    // „➕ Neu“: gleich große Kachel, aber nur hinter der Eltern-Schranke (ein Kind kann keinen Namen tippen und keine Zufallsprofile anlegen)
    if (Pr.canAdd()) {
      cards.push(el('button.who-card.who-new', {
        type: 'button',
        'aria-label': 'Neues Kind anlegen (für Erwachsene)',
        'data-who-new': '1',
        on: { click: () => { LT.sfx.play('click'); LT.app.parentGate(() => UI.showForm(next, { first: false })); } },
      }, el('span.who-animal.who-plus', { 'aria-hidden': 'true' }), el('span.who-name', 'Neu'))); // Plus per CSS in Akzentfarbe (das ➕-Emoji wirkt auf manchen Geräten grau)
    }
    const again = el('button.who-ear', { type: 'button', 'aria-label': 'Nochmal anhören', title: 'Nochmal anhören', on: { click: say } }, U.emoji('🔊'));
    const kopf = start ? el('div.who-titel', el('div.who-flo', { html: LT.ui.floSVG(), 'aria-hidden': 'true' }), el('p.who-app', 'Lernwelt mit Flo')) : null;
    screen.appendChild(el('div.who', kopf, el('div.who-head', el('h1', 'Wer spielt?'), again), el('div.who-grid.n' + cards.length, ...cards)));
    current = { kind: 'who', next, sig: sigOfList(), rerender: () => UI.showWho(next, { quiet: true, waited: true, start }) };
    if (!start && !(opts && opts.quiet)) setTimeout(say, 250);
  };
  /**
   * Übergang, während das gewählte Kind lädt: sein Tier groß, darunter die hüpfenden Punkte. Erscheint weich erst nach einem kurzen
   * Moment (css), ein schneller Wechsel zeigt also nichts Flackerndes.
   */
  UI.showWechsel = function (id) {
    const A = LT.app, e = Pr.get(id) || Pr.active();
    current = null;
    A.screen = 'who';
    const { screen } = LT.ui.screen({ className: 'who-screen', place: 'sky' });
    screen.style.setProperty('--area', '#ff8a3d');
    LT.schrift.geteilt(screen);
    LT.ui.setMascot({ hidden: true });
    screen.appendChild(el('div.who.who-wechsel', { 'data-who-wechsel': id, role: 'status', 'aria-label': 'Die Lernwelt wird vorbereitet' },
      el('div.who-tier', U.emoji(e.avatar)),
      el('div.wait-dots', { 'aria-hidden': 'true' }, el('i'), el('i'), el('i'))));
  };
  /**
   * Erststart mit Konto, erste Konto-Lesung läuft noch: kurzer Wartebildschirm („Einen Moment …“) statt des Formulars.
   * Weiter geht es NUR, wenn die Lesung durch ist (lt:cloudreg 'read'/'failed'/'none': Auswahl, wenn dort Kinder liegen, sonst das
   * Formular) – spätestens nach Pr.waitMs(); dann gibt es das Formular trotzdem, aber „Fertig“ füllt p1 nicht (Pr.canFillFirst).
   * Nicht schon bei Ankunft der Kinderliste (lt:profiles): danach folgt noch der Abgleich des Standes, und ein Tipp auf ein Kind
   * träfe auf einen laufenden Import. Spielt der Start-Abgleich einen Konto-Stand ein, lädt die Seite neu (die Lesung bleibt bis
   * dahin „pending“, siehe LT.cloud): der Wartebildschirm bleibt stehen, bis die Auswahl nach dem Neuladen erscheint.
   * Der Bildschirm heißt weiter 'who' (LT.cloud darf in dieser Phase nachladen, siehe idleScreen).
   * Hüpfender Punkt als Lebenszeichen (nicht bei „Bewegung reduzieren“), heller Kartengrund mit dunkler Schrift.
   */
  UI.showWait = function (next, opts) {
    const A = LT.app;
    A.screen = 'who';
    const { screen } = LT.ui.screen({ className: 'who-screen', place: 'sky' });
    screen.style.setProperty('--area', '#ff8a3d');
    LT.schrift.geteilt(screen);
    LT.ui.setMascot({ hidden: true });
    let timer = 0;
    const me = { kind: 'wait', next, sig: '', rerender: () => {} };
    const resume = () => {
      clearTimeout(timer);
      if (current !== me || A.screen !== 'who') return;
      current = null;
      UI.showWho(next, { waited: true, start: !!(opts && opts.start) });
    };
    me.resume = resume;
    screen.appendChild(el('div.who', { 'data-who-wait': '1' },
      el('div.who-waitcard',
        el('h1', 'Einen Moment …'),
        el('div.wait-dots', { 'aria-hidden': 'true' }, el('i'), el('i'), el('i')),
        el('p.who-waitnote', { role: 'status' }, U.emoji('☁️'), ' Flo schaut kurz im Konto nach, wer schon dabei ist.'))));
    current = me;
    timer = setTimeout(resume, Pr.waitMs());
  };
  // Die Kinderliste kommt erst nach dem Start aus dem Konto (frisches Zweitgerät): Auswahl bzw. Erststart-Formular angleichen
  window.addEventListener('lt:cloudreg', () => { try { if (current && current.kind === 'wait' && current.resume) current.resume(); } catch (e) { /* egal */ } });
  window.addEventListener('lt:profiles', () => {
    try {
      const A = LT.app;
      if (!current || !A) return;
      if (current.kind === 'wait') return; // der Wartebildschirm endet nur mit der Konto-Lesung (lt:cloudreg) bzw. dem Zeitlimit
      if (current.kind === 'who' && A.screen === 'who' && current.sig !== sigOfList()) current.rerender();
      else if (current.kind === 'first' && A.screen === 'newkid') current.rerender();
    } catch (e) { /* egal */ }
  });

  /**
   * Anlage-Formular: Tierbild (vergebene Tiere gesperrt), Name, Alter (3 bis 10, Pflicht), „Fertig“.
   * opts.first: Erststart (keine Elternschranke davor, „Später“ behält das unbenannte Standardprofil und das Kind spielt sofort);
   * sonst: aus der Auswahl hinter der Elternschranke – „Fertig“ legt das Kind an und startet es sofort,
   * „Abbrechen“ führt zurück zur Auswahl.
   */
  UI.showForm = function (next, opts) {
    const A = LT.app;
    const first = !!(opts && opts.first) && Pr.firstRun();
    A.screen = 'newkid';
    LT.speech.stop();
    const { screen } = LT.ui.screen({ className: 'who-screen newkid-screen', place: 'sky' });
    screen.style.setProperty('--area', '#ff8a3d');
    LT.ui.setMascot({ hidden: true });
    const own = first ? Pr.activeId() : null; // das unbenannte Standardprofil belegt sein Tier nicht (es wird ja gerade ausgefüllt)
    const taken = takenMap(own);
    let avatar = Pr.AVATARS.filter((a) => !taken[a])[0] || Pr.AVATARS[0];
    let age = 0;
    let busy = false;

    const avBtns = Pr.AVATARS.map((a) => {
      const by = taken[a];
      const b = el('button.kid-avatar-opt' + (by ? '.taken' : ''), {
        type: 'button', 'data-avatar': a, 'aria-pressed': String(a === avatar),
        'aria-label': a + (by ? ' – schon vergeben an ' + by : ''),
        on: { click: () => { if (by || busy) return; avatar = a; paintAvatars(); } },
      }, U.emoji(a), by ? el('span.kid-taken-mark', { 'aria-hidden': 'true' }, '✓') : null, by ? el('small', by) : null);
      if (by) { b.disabled = true; b.setAttribute('aria-disabled', 'true'); }
      return b;
    });
    const paintAvatars = () => avBtns.forEach((b) => { const on = b.dataset.avatar === avatar; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); });
    paintAvatars();

    const nameIn = el('input', {
      type: 'text', maxLength: Pr.NAME_MAX, placeholder: 'Name', autocomplete: 'off', autocapitalize: 'words', autocorrect: 'off', spellcheck: 'false',
      enterkeyhint: 'done', 'aria-label': 'Name des Kindes', 'data-new-kid': 'name',
    });
    const ageBtns = Pr.AGES.map((n) => el('button.nk-age', {
      type: 'button', 'data-age': String(n), 'aria-pressed': 'false', 'aria-label': n + ' Jahre',
      on: { click: () => { if (busy) return; age = n; paintAges(); } },
    }, String(n)));
    const presetNote = el('p.nk-note', { 'aria-live': 'polite', 'data-new-kid': 'preset' }, 'Das Alter stellt Lernstufe und Spielzeit passend ein (später im Elternbereich änderbar).');
    const paintAges = () => {
      ageBtns.forEach((b) => { const on = Number(b.dataset.age) === age; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); });
      if (age) presetNote.textContent = 'Startet mit: ' + UI.presetText(age) + '. Später im Elternbereich änderbar.';
      msg.textContent = '';
    };
    const msg = el('p.nk-msg', { role: 'alert', 'data-new-kid': 'msg' });
    const ageRow = el('div.nk-ages', { role: 'group', 'aria-label': 'Alter in Jahren' }, ...ageBtns);
    const avRow = el('div.kid-avatar-grid.nk-avatars', { role: 'group', 'aria-label': 'Tier auswählen' }, ...avBtns);

    const done = el('button.nk-btn.nk-ok', { type: 'button', 'data-new-kid': 'done' }, '✅ Fertig');
    const back = el('button.nk-btn.nk-back', { type: 'button', 'data-new-kid': first ? 'later' : 'cancel' }, first ? 'Später' : 'Abbrechen');
    const lock = (on) => { busy = on; [done, back, nameIn].concat(ageBtns, avBtns.filter((b) => !taken[b.dataset.avatar])).forEach((n) => { n.disabled = on; }); };

    back.addEventListener('click', () => {
      if (busy) return;
      LT.sfx.play('click');
      if (first) { Pr.markPicked(); A.screen = null; current = null; next(); return; } // „Später“: das unbenannte Standardprofil p1 spielt wie bisher
      UI.showWho(next, { quiet: true, waited: true });
    });
    const submit = () => {
      if (busy) return;
      const name = nameIn.value.replace(/\s+/g, ' ').trim();
      if (!name) { msg.textContent = 'Bitte einen Namen eingeben.'; nameIn.focus(); return; }
      if (!age) { msg.textContent = 'Bitte das Alter auswählen.'; try { ageRow.scrollIntoView({ block: 'center' }); } catch (e) { /* egal */ } const b = ageBtns[0]; if (b) b.focus({ preventScroll: true }); return; }
      lock(true);
      LT.sfx.play('pop');
      // p1 füllen nur ohne Konto oder nach der ersten Konto-Lesung; sonst (Lesung offen/fehlgeschlagen) unten: neues Kind mit eigener Id
      if (first && Pr.canFillFirst()) {
        Pr.setupFirst(name, avatar, age);
        Pr.markPicked();
        current = null;
        UI.showWechsel(Pr.activeId());
        const weiter = () => { A.screen = null; next(); };
        A.inselnBereit().then(weiter, weiter); // ältere Kinder haben andere Inseln
        return;
      }
      let e;
      try { e = Pr.create(name, avatar, age); } catch (x) { lock(false); msg.textContent = String(x.message || x); return; }
      done.textContent = '⏳';
      Pr.switchTo(e.id, { neu: true }).catch(() => { A.screen = null; current = null; next(); }); // das neue Kind startet sofort
    };
    done.addEventListener('click', submit);
    nameIn.addEventListener('keydown', (ev) => { if (ev.key === 'Enter') { ev.preventDefault(); nameIn.blur(); } });
    // Tastatur: Feld und „Fertig“ bleiben erreichbar (Platz unten, Feld sichtbar halten). Kein Weichscrollen und nur das Nötigste
    // (block 'nearest', scroll-margin im CSS lässt die angeheftete Leiste frei): nichts verschiebt sich unter dem Finger. Der Aufruf
    // ist verzögert (Tastatur fährt erst ein), prüft aber den Fokus und verwirft nie einen Tipp (er tut nichts außer zu scrollen).
    const root = el('div.who.newkid');
    let kbOff = 0;
    const reveal = () => { if (document.activeElement !== nameIn) return; try { nameIn.scrollIntoView({ block: 'nearest', behavior: 'auto' }); } catch (e) { /* egal */ } };
    nameIn.addEventListener('focus', () => { clearTimeout(kbOff); root.classList.add('kb'); setTimeout(reveal, 250); });
    // Verzögert zurücknehmen: tippt man bei offener Tastatur direkt auf „Fertig“, darf sich das Layout nicht unter dem Finger verschieben
    nameIn.addEventListener('blur', () => { clearTimeout(kbOff); kbOff = setTimeout(() => root.classList.remove('kb'), 500); });
    if (window.visualViewport) window.visualViewport.addEventListener('resize', reveal);

    const head = el('div.who-head', el('h1', first ? 'Willkommen!' : 'Neues Kind'));
    const card = el('div.newkid-card',
      el('p.nk-lead', first
        ? 'Für Erwachsene: Wer spielt hier? Tier, Name und Alter genügen. Das Alter stellt Lernstufe und Spielzeit passend ein.'
        : 'Für Erwachsene: Tier, Name und Alter wählen. Danach startet das Kind sofort.'),
      el('div.nk-field', el('h2.nk-label', '1. Tier'), avRow),
      el('div.nk-field', el('label.nk-label', { for: 'nk-name' }, '2. Name'), nameIn),
      el('div.nk-field', el('h2.nk-label', '3. Alter (Jahre)'), ageRow, presetNote),
      el('div.nk-bar', msg, el('div.nk-actions', back, done))); // unten angeheftet: „Fertig“/„Abbrechen“ sind ohne Scrollen sichtbar
    nameIn.id = 'nk-name';
    root.append(head, card);
    screen.appendChild(root);
    current = { kind: first ? 'first' : 'form', next, sig: '', rerender: () => { if (!Pr.firstRun() && !nameIn.value.trim()) UI.showWho(next, { quiet: true, waited: true }); } };
  };

  /* ---------------- Kopfzeile, Chip, Namen ---------------- */
  /** „🦊 Mia“ (Tier + Name) für Rückfragen; mit mehreren Kindern das spielende Kind, sonst leer. */
  UI.tag = (e) => (e ? e.avatar + ' ' + Pr.label(e) : '');
  UI.activeTag = () => (Pr.shownCount() > 1 ? UI.tag(Pr.active()) : '');
  const headText = () => { const e = Pr.active(); return [U.emoji(e.avatar), ' ' + Pr.label(e), el('small', ' (spielt gerade)')]; };
  /** Feste Kopfzeile im Elternbereich (nur bei mehreren Kindern): wessen Daten man gerade sieht, mit Wechsel. */
  UI.renderHead = function () {
    if (Pr.shownCount() < 2) return null;
    const name = el('span.kid-head-name', { 'data-kid-head-name': '1' }, ...headText());
    return el('div.kid-head', { 'data-kid-head': '1', role: 'group', 'aria-label': 'Es wird das Kind angezeigt, das gerade spielt' }, name,
      el('button.p-btn.light.small', { type: 'button', 'data-kid-head-switch': '1', on: { click: () => UI.pickKid() } }, '🔁 Wechseln'));
  };
  /** Kleines Tier in der Kopfzeile der Weltkarte (nur bei mehreren Kindern; kein Knopf – Wechsel gibt es nur im Elternbereich). */
  UI.chip = function () {
    if (Pr.shownCount() < 2) return null;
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
  UI.titleText = () => (Pr.shownCount() > 1 ? 'Kind: ' + UI.tag(Pr.active()) + ' (spielt gerade)' : 'Kind');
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
  /** KOMPLETTER Stand des Kindes als Datei (Sterne, Sticker, Reise, Forscherbuch, Ausmalbilder, Schreibheft, Hinweise …). */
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
    Pr.list().forEach((e) => { if (e.id !== exceptId) m[e.avatar] = Pr.shownName(e) || Pr.label(e); }); // wie „Wer spielt?“ (Name auch aus dem Spielstand)
    return m;
  }
  /** Wechsel zu einem Kind mit Rückfrage (Eltern). */
  function confirmSwitch(e) {
    return LT.ui.ask('Zu ' + UI.tag(e) + ' wechseln? Der Spielstand von ' + UI.tag(Pr.active()) + ' wird vorher gesichert.', { yes: 'Wechseln' }).then((ok) => { if (ok) Pr.switchTo(e.id); return ok; });
  }
  /** „Mia ist 10, spielt aber auf Lernstufe Klasse 1 …“ (für Eltern, siehe Pr.stufeZuNiedrig). */
  UI.stufeSatz = (e, h) => (Pr.shownName(e) || 'Ihr Kind') + ' ist ' + e.age + ', spielt aber auf Lernstufe ' + STAGE_LABEL[h.ist] + ({ vorschule: ' und bekommt deshalb Kita-Aufgaben', klasse1: ' und bekommt deshalb Aufgaben für Kita und Klasse 1' }[h.ist] || '') + '.';
  /** Für ein Kind, das gerade nicht spielt. Das Konto gleicht nur das spielende Kind ab: Mit Konto kann dieses Gerät also einen alten Stand haben. */
  const stufeZeile = (e, h) => (LT.cloud && LT.cloud.available && LT.cloud.available()
    ? 'Auf diesem Gerät steht ' + Pr.label(e) + ' (' + e.age + ' Jahre) noch auf Lernstufe ' + STAGE_LABEL[h.ist] + '. Wurde das auf einem anderen Gerät schon umgestellt, genügt es, einmal zu ' + Pr.label(e) + ' zu wechseln. Sonst nach dem Wechsel den Elternbereich öffnen und umstellen.'
    : UI.stufeSatz(e, h) + ' Zum Umstellen erst wechseln, dann den Elternbereich öffnen.');
  /** Eine Zeile je Kind, das gerade nicht spielt und dessen Lernstufe unter seinem Alter liegt: umstellen lässt sie sich erst nach dem Wechsel. */
  UI.stufeZeilen = (redraw) => Pr.shown().filter((e) => e.id !== Pr.activeId()).map((e) => {
    const h = Pr.stufeZuNiedrig(e);
    return h && el('div.kid-hint', { role: 'status', 'data-stufe-kind': e.id },
      el('p', stufeZeile(e, h)),
      el('div.kid-actions',
        el('button.p-btn.light.small', { type: 'button', 'data-stufe-wechseln': e.id, on: { click: () => confirmSwitch(e) } }, 'Zu ' + Pr.label(e) + ' wechseln'),
        el('button.p-btn.light.small', { type: 'button', 'data-stufe-lassen': e.id, on: { click: () => { Pr.stufeLassen(e.id); redraw(); } } }, 'So lassen')));
  }).filter(Boolean);
  /** Kind zum Wechseln auswählen (Kopfzeile im Elternbereich). */
  UI.pickKid = function () {
    const act = Pr.activeId();
    const finish = (v) => { ov.remove(); if (v) confirmSwitch(v); };
    const rows = Pr.shown().filter((e) => e.id !== act).map((e) => el('button.p-btn.light.kid-pick', { type: 'button', 'data-kid-pick': e.id, on: { click: () => finish(e) } }, U.emoji(e.avatar), ' ' + Pr.label(e)));
    const ov = LT.ui.overlay([
      el('p.ask-text', 'Zu welchem Kind wechseln? Jetzt spielt ' + UI.tag(Pr.active()) + '.'),
      el('div.ask-buttons.kid-picks', ...rows),
      el('div.ask-buttons', el('button.p-btn.light', { type: 'button', on: { click: () => finish(null) } }, 'Abbrechen')),
    ], { className: 'ask', cancel: () => finish(null) });
    return ov;
  };

  /** Löschen in zwei Stufen; vorher kann der KOMPLETTE Stand als Datei gesichert werden. */
  async function deleteKid(e, redraw) {
    const texte = Pr.heftZahl(e.id);
    const cloud = !!(LT.cloud && LT.cloud.available && LT.cloud.available());
    const choice = await new Promise((resolve) => {
      const finish = (v) => { ov.remove(); resolve(v); };
      const ov = LT.ui.overlay([
        el('p.ask-text', UI.tag(e) + ' löschen? Sterne, Sticker, Reise, Forscherbuch, Ausmalbilder, ' + (texte ? texte + (texte === 1 ? ' Text' : ' Texte') + ' im Schreibheft' : 'Texte im Schreibheft') + ' und Einstellungen dieses Kindes werden von diesem Gerät entfernt. „Spielstand sichern“ legt vorher eine Datei mit dem kompletten Stand an; sie lässt sich später im Elternbereich beim richtigen Kind mit „Sicherung laden“ wieder einspielen (zuerst ein Kind anlegen und zu ihm wechseln).'),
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
      : 'Spielen mehrere Kinder (auch auf mehreren Geräten im selben Konto), legen Sie hier für jedes Kind ein eigenes Profil an (Tier, Name, Alter). Beim Start fragt Flo bei jedem Start „Wer spielt?“; neue Kinder legt man dort mit „➕ Neu“ hinter der Eltern-Schranke an.'));

    // Mehr Kinder als erlaubt (z. B. beim Vereinigen zweier Geräte): nichts geht verloren, aber nicht alle sind spielbar
    const extra = Pr.overflow();
    if (extra.length) {
      card.appendChild(el('p.kid-overflow', { role: 'status', 'data-kid-overflow': String(extra.length) },
        '⚠️ Im Konto sind mehr als ' + Pr.MAX + ' Kinder bekannt. Angezeigt werden die ' + Pr.MAX + ' ältesten Profile. Nicht angezeigt (aber nicht gelöscht): ' + extra.map((x) => x.avatar + ' ' + (x.name || 'ohne Namen')).join(', ') + '. Löschen Sie ein Kind, dann rückt das nächste nach.'));
    }

    UI.stufeZeilen(redraw).forEach((z) => card.appendChild(z));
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
      const ageSel = el('select.kid-age', { 'aria-label': 'Alter von ' + Pr.label(e), 'data-kid-age': e.id });
      if (!e.age) ageSel.appendChild(el('option', { value: '', selected: true }, 'Alter?'));
      // ein schon gespeichertes höheres Alter (13, 14: von einem neueren Gerät) wird angezeigt, sonst stünde dort ein falsches
      Pr.AGES.concat(e.age > Pr.AGE_MAX ? [e.age] : []).forEach((n) => ageSel.appendChild(el('option', { value: String(n), selected: e.age === n }, n + ' Jahre')));
      ageSel.addEventListener('change', () => {
        if (!ageSel.value) return;
        const vorher = Pr.stufeZuNiedrig(Pr.get(e.id));
        Pr.setAge(e.id, Number(ageSel.value));
        const tief = Pr.stufeZuNiedrig(Pr.get(e.id));
        if (tief && isActive) { LT.app.stufeFragen(redraw); return; } // ohne Kurzmeldung: Sie läge auf kleinen Handys über dem Text der Frage
        toast('Alter gespeichert – ' + (tief ? 'die Lernstufe liegt darunter' : 'Lernstufe und Zeiten bleiben, wie sie sind'));
        if (isActive || (!vorher && !tief)) return;
        redraw(); // der Hinweis kommt, geht oder nennt ein anderes Alter; danach nicht oben auf der Seite landen
        const ziel = document.querySelector('.kids-card [data-stufe-kind="' + e.id + '"]') || document.querySelector('.kids-card [data-kid="' + e.id + '"]');
        if (ziel) ziel.scrollIntoView({ block: 'center' });
      });
      // Platzhalter-p1 (unbenannt, nie gespielt): in „Wer spielt?“ ausgeblendet, hier sichtbar (Name eintragen = echtes Kind). Löschen (Grabstein p1!)
      // nur, wenn das Konto gelesen wurde (oder es keins gibt): sonst könnte dort ein p1 „Anna“ liegen, das der Grabstein auf allen Geräten löschen würde.
      const ghost = Pr.isGhost(e);
      const mayDelete = !ghost || Pr.accountState() === 'none' || Pr.accountState() === 'read';
      const badges = el('span.kid-badges',
        ghost ? el('span.kid-badge', { 'data-kid-ghost': e.id, title: 'Noch nie gespielt, ohne Name: erscheint nicht in „Wer spielt?“. Name eintragen, um das Kind zu nutzen.' }, 'Platzhalter, nie gespielt') : null,
        isActive ? el('span.kid-badge.on', 'spielt gerade') : null,
        bound === e.id ? el('span.kid-badge', '📌 dieses Gerät') : null);
      const actions = el('div.kid-actions',
        isActive || ghost ? null : el('button.p-btn.light.small', { type: 'button', 'data-kid-switch': e.id, on: { click: () => { confirmSwitch(e); } } }, 'Wechseln'),
        ghost ? null : el('button.p-btn.light.small', { type: 'button', 'data-kid-export': e.id, on: { click: () => exportKid(e) } }, '⬇ Sichern'),
        list.length > 1 && mayDelete ? el('button.p-btn.danger.small', { type: 'button', 'data-kid-delete': e.id, on: { click: () => deleteKid(e, redraw) } }, '🗑 Löschen') : null);
      card.appendChild(el('div.kid-row' + (isActive ? '.active' : ''), { 'data-kid': e.id }, av, el('div.kid-main', name, el('div.kid-sub', ageSel, badges)), actions));
    });

    // Gerät fest einem Kind zuordnen (bewusste Ausnahme, Standard aus: hebt „beim Start immer fragen“ für dieses Gerät auf)
    {
      const sel = el('select', { 'aria-label': 'Dieses Gerät gehört fest', 'data-bind': '1' });
      sel.appendChild(el('option', { value: '', selected: !bound }, 'Niemand – beim Start fragen „Wer spielt?“'));
      Pr.shown().forEach((e) => sel.appendChild(el('option', { value: e.id, selected: bound === e.id }, e.avatar + ' ' + Pr.label(e))));
      sel.addEventListener('change', () => {
        const id = sel.value;
        if (!id) { Pr.bind(null); toast('Dieses Gerät fragt beim Start wieder „Wer spielt?“'); redraw(); return; }
        const e = Pr.get(id);
        const move = id !== activeId;
        LT.ui.ask('Dieses Gerät gehört fest zu ' + UI.tag(e) + '. Es startet dann immer direkt mit diesem Kind' + (move ? ' (und wechselt jetzt zu diesem Kind).' : '.') + ' Damit entfällt „Wer spielt?“ beim Start: Die Regel „immer fragen“ gilt für dieses Gerät nicht mehr.', { yes: 'Festlegen' }).then((ok) => {
          if (!ok) { redraw(); return; }
          Pr.bind(id);
          if (move) Pr.switchTo(id); else { toast('Gerät gehört jetzt fest zu ' + Pr.label(e)); redraw(); }
        });
      });
      const lab = el('label', 'Dieses Gerät gehört fest:');
      sel.id = 'kids-bind';
      lab.htmlFor = sel.id;
      card.appendChild(el('div.p-row', lab, sel));
      card.appendChild(el('p.p-muted', 'Geräte-Zuordnung: ' + (bound ? '📌 startet immer direkt mit ' + Pr.label(Pr.get(bound)) + ' (ohne Nachfrage). Achtung: Das hebt die Regel „beim Start immer fragen“ für dieses Gerät auf; neue Kinder legen Sie dann hier in der Karte an.' : 'nicht fest – beim Start fragt Flo bei jedem Start „Wer spielt?“, das Kind wählt sein Tier. Empfehlung: Gehört ein Gerät immer demselben Kind, kann man es hier bewusst fest zuordnen (Ausnahme, Standard ist „Niemand“) – dann startet es ohne Nachfrage.') + ' Die Zuordnung gilt nur für dieses Gerät und wird nicht im Konto gespeichert.'));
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
      const ageIn = el('select.kid-age', { 'aria-label': 'Alter des neuen Kindes', 'data-kid-new': 'age' });
      ageIn.appendChild(el('option', { value: '', selected: true }, 'Alter?'));
      Pr.AGES.forEach((n) => ageIn.appendChild(el('option', { value: String(n) }, n + ' Jahre')));
      const add = el('button.p-btn', { type: 'button', 'data-kid-new': 'add', on: { click: async () => {
        let e;
        try { e = Pr.create(nameIn.value, avatar, ageIn.value); } catch (x) { toast(String(x.message || x)); return; }
        if (LT.cloud && LT.cloud.syncProfiles) LT.cloud.syncProfiles().catch(() => {});
        // Mit Alter sind Lernstufe und Zeiten schon abgeleitet (Tabelle in js/core/profiles.js); ohne Alter bleibt der Hinweis „prüfen“
        toast('➕ ' + Pr.label(e) + ' hinzugefügt – ' + (e.age ? 'Einstellungen für ' + e.age + ' Jahre vorbereitet' : 'bitte Lernstufe und Tageslimit prüfen'));
        const go = await LT.ui.ask('Jetzt zu ' + Pr.label(e) + ' wechseln? (Der Spielstand von ' + Pr.label(Pr.active()) + ' wird vorher gesichert.) ' + (e.age
          ? 'Lernstufe und Tageslimit sind passend zum Alter (' + UI.presetText(e.age) + ') vorbereitet; im Elternbereich weiter änderbar.'
          : 'Lernstufe und Tageslimit gelten je Kind: Danach können Sie sie für ' + Pr.label(e) + ' prüfen.'), { yes: 'Wechseln', no: 'Später' });
        if (go) Pr.switchTo(e.id, { neu: true }); else { Pr.markPicked(); redraw(); } // „Später“: das Kind, das jetzt spielt, bleibt dran (kein „Wer spielt?“ gleich danach)
      } } }, '➕ Kind hinzufügen');
      card.appendChild(el('div.p-row.kid-new', avBtn, nameIn, ageIn, add));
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
