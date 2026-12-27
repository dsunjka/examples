/* ==========================================================================
   LT.ui – Oberflächen-Bausteine: Maskottchen Flo, Sprechblase, Lob,
   Effekte (Konfetti, fliegende Sterne), Overlays, Kopfleiste, Kacheln.
   ========================================================================== */
(function () {
  'use strict';
  const LT = window.LT;
  const U = LT.util;
  const el = U.el;

  const UI = {};
  /** Programmatischer Fokus ist in eingebetteten Ansichten (fremder Ursprung) vor der ersten
      Nutzer-Aktion verboten (Chrome meldet sonst „focus-without-user-activation“ als Konsolenfehler). */
  const canFocus = () => {
    let top = true;
    try { top = window.top === window; } catch (e) { top = false; }
    if (top) return true;
    const ua = navigator.userActivation;
    return !ua || ua.hasBeenActive;
  };

  /* ------------------------------------------------------------------
     Flo, der Fuchs – eigenes SVG-Maskottchen (blinzelt, spricht, wedelt)
     ------------------------------------------------------------------ */
  UI.floSVG = function () {
    return `
<svg viewBox="0 0 140 140" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <g class="tail"><path d="M100 112 C128 108 138 84 128 62 C122 84 108 94 92 98 Z" fill="#ff8a3d"/>
  <path d="M128 62 C134 74 132 88 124 98 C122 88 124 74 128 62 Z" fill="#fff"/></g>
  <ellipse cx="70" cy="114" rx="30" ry="20" fill="#ff8a3d"/>
  <ellipse cx="70" cy="118" rx="17" ry="13" fill="#fff4e8"/>
  <path d="M26 46 L34 6 L58 32 Z" fill="#ff8a3d" stroke="#e86f22" stroke-width="2" stroke-linejoin="round"/>
  <path d="M33 38 L37 16 L50 31 Z" fill="#5a3a2e"/>
  <path d="M114 46 L106 6 L82 32 Z" fill="#ff8a3d" stroke="#e86f22" stroke-width="2" stroke-linejoin="round"/>
  <path d="M107 38 L103 16 L90 31 Z" fill="#5a3a2e"/>
  <path d="M70 22 C104 22 122 44 120 66 C118 88 98 104 70 104 C42 104 22 88 20 66 C18 44 36 22 70 22 Z" fill="#ff8a3d"/>
  <path d="M70 58 C84 58 104 66 116 72 C112 92 94 104 70 104 C46 104 28 92 24 72 C36 66 56 58 70 58 Z" fill="#fff4e8"/>
  <ellipse cx="34" cy="80" rx="8" ry="5" fill="#ffb3a1" opacity=".75"/>
  <ellipse cx="106" cy="80" rx="8" ry="5" fill="#ffb3a1" opacity=".75"/>
  <g class="eye"><ellipse cx="50" cy="60" rx="8" ry="10" fill="#2b2d42"/><circle cx="53" cy="56" r="3" fill="#fff"/></g>
  <g class="eye"><ellipse cx="90" cy="60" rx="8" ry="10" fill="#2b2d42"/><circle cx="93" cy="56" r="3" fill="#fff"/></g>
  <path d="M40 44 Q50 39 59 44" stroke="#5a3a2e" stroke-width="3" fill="none" stroke-linecap="round"/>
  <path d="M81 44 Q90 39 100 44" stroke="#5a3a2e" stroke-width="3" fill="none" stroke-linecap="round"/>
  <ellipse cx="70" cy="76" rx="8" ry="5.5" fill="#2b2d42"/>
  <path d="M60 85 Q70 92 80 85" stroke="#2b2d42" stroke-width="3" fill="none" stroke-linecap="round"/>
  <ellipse class="mouth-open" cx="70" cy="88" rx="7" ry="6" fill="#c2414b"/>
</svg>`;
  };

  let mascotEl = null;
  let bubbleEl = null;
  let bubbleTimer = null;

  UI.initMascot = function () {
    mascotEl = el('div.mascot', { html: UI.floSVG(), title: 'Flo – nochmal hören', role: 'button', tabindex: '0', 'aria-label': 'Flo – nochmal hören' });
    bubbleEl = el('div.bubble', { role: 'status', 'aria-live': 'polite' });
    // ohne Sprechblase (Standard für Nichtleser): Schallwellen neben Flo, solange er spricht
    mascotEl.appendChild(el('span.mascot-waves', { 'aria-hidden': 'true' }, el('i'), el('i'), el('i')));
    mascotEl.addEventListener('click', () => {
      LT.sfx.play('pop');
      UI.cheer();
      if (UI.onMascotTap) LT.speech.forced(() => UI.onMascotTap());
    });
    // per Tastatur bedienbar wie ein Knopf (Enter, Leertaste)
    mascotEl.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      e.preventDefault();
      mascotEl.click();
    });
    document.body.appendChild(mascotEl);
    document.body.appendChild(bubbleEl);
    LT.speech.on('start', (text) => {
      mascotEl.classList.add('talking');
      if (text) {
        clearTimeout(bubbleTimer);
        bubbleEl.textContent = text;
        bubbleEl.classList.add('show');
      }
    });
    LT.speech.on('end', () => {
      mascotEl.classList.remove('talking');
      clearTimeout(bubbleTimer);
      bubbleTimer = setTimeout(() => bubbleEl.classList.remove('show'), 2600);
    });
  };
  UI.mascot = () => mascotEl;
  UI.setMascot = function ({ big, hidden } = {}) {
    if (!mascotEl) return;
    mascotEl.classList.toggle('big', !!big);
    mascotEl.classList.toggle('hidden', !!hidden);
    // ausgeblendet (aus dem Bild geschoben): nicht per Tab erreichbar, für Vorleser stumm
    mascotEl.tabIndex = hidden ? -1 : 0;
    if (hidden) mascotEl.setAttribute('aria-hidden', 'true'); else mascotEl.removeAttribute('aria-hidden');
    document.body.classList.toggle('mascot-big', !!big && !hidden);
    if (hidden) bubbleEl.classList.remove('show');
  };
  UI.cheer = function () {
    if (!mascotEl) return;
    mascotEl.classList.remove('cheer', 'think');
    void mascotEl.offsetWidth;
    mascotEl.classList.add('cheer');
  };
  UI.think = function () {
    if (!mascotEl) return;
    mascotEl.classList.remove('cheer', 'think');
    void mascotEl.offsetWidth;
    mascotEl.classList.add('think');
  };
  UI.hideBubble = () => bubbleEl && bubbleEl.classList.remove('show');

  /* ------------------------------------------------------------------
     Lob & Ermutigung (prozessbezogen, wachstumsorientiert)
     ------------------------------------------------------------------ */
  const PRAISE_SHORT = ['Super!', 'Richtig!', 'Klasse!', 'Genau!', 'Prima!', 'Toll!', 'Spitze!', 'Jawoll!', 'Sehr gut!', 'Stark!'];
  const PRAISE_LONG = [
    'Du hast genau hingeschaut!',
    'Das hast du dir gut überlegt!',
    'Super, du bleibst dran!',
    'Toll gemacht, weiter so!',
    'Klasse, du lernst richtig viel!',
    'Prima mitgedacht!',
  ];
  const ENCOURAGE = ['Fast! Probier es noch einmal.', 'Hmm, schau noch mal genau hin.', 'Noch nicht ganz. Du schaffst das!', 'Versuch es nochmal!', 'Nicht schlimm. Probier es nochmal!'];
  const HINT = ['Ich helfe dir ein bisschen.', 'Schau mal, ich zeige es dir.', 'Hier ist ein Tipp für dich.'];
  let praiseCount = 0;

  UI.praise = function () {
    praiseCount++;
    const name = LT.progress.settings().praiseName ? LT.progress.name() : '';
    if (praiseCount % 4 === 0) return U.pickFresh('praiseL', PRAISE_LONG, 3);
    const p = U.pickFresh('praiseS', PRAISE_SHORT, 4);
    if (name && praiseCount % 3 === 0) return p.replace(/!$/, '') + ', ' + name + '!';
    return p;
  };
  UI.encourage = () => U.pickFresh('enc', ENCOURAGE, 3);
  UI.hintPhrase = () => U.pick(HINT);

  /* ------------------------------------------------------------------
     Effekte
     ------------------------------------------------------------------ */
  let fx = null;
  function fxLayer() {
    if (!fx || !fx.isConnected) {
      fx = el('div.fx-layer');
      document.body.appendChild(fx);
    }
    return fx;
  }
  UI.confetti = function (n = 70) {
    if (LT.config.test) return;
    if (document.body.classList.contains('stage-k4')) { // Klasse 4: ruhig – wenige Stücke, und gar keine bei reduzierter Bewegung
      let still = false;
      try { still = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { /* egal */ }
      if (still) return;
      n = Math.min(n, 24);
    }
    const layer = fxLayer();
    const colors = ['#ff8a3d', '#8e6cef', '#ff5fa2', '#1fb5c9', '#3dbe6b', '#ffc533', '#4a90e2'];
    for (let i = 0; i < n; i++) {
      const c = el('i.confetti', {
        style: {
          left: Math.random() * 100 + 'vw',
          background: U.pick(colors),
          animationDuration: 1.6 + Math.random() * 1.8 + 's',
          animationDelay: Math.random() * 0.4 + 's',
          '--dx': (Math.random() - 0.5) * 200 + 'px',
          '--rot': (Math.random() > 0.5 ? 1 : -1) * (360 + Math.random() * 720) + 'deg',
          width: 8 + Math.random() * 8 + 'px',
          height: 12 + Math.random() * 10 + 'px',
        },
      });
      layer.appendChild(c);
      setTimeout(() => c.remove(), 4200);
    }
  };
  /** Stern fliegt von einem Element zur Sternanzeige (oder nach oben). */
  UI.flyStar = function (fromEl, symbol = '⭐') {
    if (LT.config.test || !fromEl || !fromEl.getBoundingClientRect) return;
    const layer = fxLayer();
    const a = U.center(fromEl);
    const target = document.querySelector('.topbar .dots .dot.current') || document.querySelector('.star-counter');
    const b = target ? U.center(target) : { x: a.x, y: -40 };
    const s = el('span.fly-star', { style: { left: a.x - 21 + 'px', top: a.y - 21 + 'px', '--tx': b.x - a.x + 'px', '--ty': b.y - a.y + 'px' } }, symbol);
    layer.appendChild(s);
    setTimeout(() => s.remove(), 1000);
  };
  UI.animate = function (node, cls) {
    if (!node || !node.classList) return;
    node.classList.remove(cls);
    void node.offsetWidth;
    node.classList.add(cls);
    setTimeout(() => node.classList.remove(cls), 1200);
  };

  /* ------------------------------------------------------------------
     Kopfleiste & Bildschirme
     ------------------------------------------------------------------ */
  UI.root = () => document.getElementById('app');

  /**
   * Neuen Bildschirm anlegen. Liefert {screen, topbar, body}.
   * 3D-Welt: place = Ort der Kamera (siehe LT.w3d.go; ohne Angabe ruhiger Himmel 'sky',
   * null = Kamera bleibt), frame = freier Bildbereich bzw. Funktion, die ihn liefert,
   * live = frame laufend nachlesen (z. B. HUD wächst nach dem Laden der Schrift).
   * UI.onLeave (einmalig): läuft, bevor der nächste Bildschirm entsteht (z. B. Nachtstimmung beenden).
   */
  UI.onLeave = null;

  /**
   * Schutz vor Geister- und Doppeltipps: Nach einem Bildschirmwechsel (oder einem neuen Dialog)
   * liegt unter dem Finger oft schon ein neuer Knopf – ein zweiter schneller Tipp des Kindes
   * (oder der Kompatibilitäts-Klick des Browsers nach einem Touch) würde ihn auslösen. Klicks aus
   * Zeigereingaben, die in den ersten UI.tapGuard ms ankommen, werden darum verworfen.
   * Tastatur (click.detail 0) und programmatische Klicks (element.click(), Tests) bleiben
   * unberührt. Im Testmodus aus (0), Tests können es mit LT.ui.tapGuard = 450 einschalten.
   */
  UI.tapGuard = LT.config && LT.config.test ? 0 : 450;
  let guardUntil = 0;
  UI.guardTaps = function (ms = UI.tapGuard) {
    if (ms > 0) guardUntil = Math.max(guardUntil, performance.now() + ms);
  };
  document.addEventListener('click', (e) => {
    // Zeitpunkt der Eingabe selbst (nicht der Verarbeitung): auf einem ausgelasteten Gerät
    // kommt der zweite Tipp sonst „zu spät“ an und rutschte durch
    const now = performance.now();
    const t = e.timeStamp > 0 && e.timeStamp <= now + 1 ? e.timeStamp : now;
    if (!e.isTrusted || e.detail === 0 || t >= guardUntil) return;
    e.preventDefault();
    e.stopImmediatePropagation();
  }, true);

  UI.screen = function ({ area, className = '', title, icon, onBack, backIcon = '🏠', right = [], place, frame, live } = {}) {
    if (UI.onLeave) { const f = UI.onLeave; UI.onLeave = null; try { f(); } catch (e) { console.error(e); } }
    UI.disarm();
    UI.clearPoint();
    UI.guardTaps();
    const root = UI.root();
    U.clear(root);
    document.querySelectorAll('.overlay').forEach((o) => o.remove());
    const screen = el('section.screen' + (className ? '.' + className.split(' ').join('.') : ''));
    UI.applyArea(screen, area);
    let topbar = null;
    if (title !== undefined) {
      topbar = el('header.topbar');
      if (onBack) {
        topbar.appendChild(
          el('button.btn-round', { 'aria-label': 'Zurück', title: 'Zurück', on: { click: () => { LT.sfx.play('click'); onBack(); } } }, U.emoji(backIcon))
        );
      }
      topbar.appendChild(el('div.title', icon ? U.emoji(icon) : null, el('span', title)));
      right.forEach((r) => r && topbar.appendChild(r));
      screen.appendChild(topbar);
    }
    root.appendChild(screen);
    if (window.LT_LADER) window.LT_LADER.weg(!!LT.config.test); // Ladebild (index.html) macht dem ersten Bildschirm Platz
    if (LT.w3d && place !== null) LT.w3d.go(place === undefined ? 'sky' : place, frame ? { frame, live: !!live } : {});
    // Fokus an den Anfang des neuen Bildschirms (Tastatur, Vorleser) – sonst fiele er auf body.
    // Erst nach dem Aufbau (Mikroaufgabe) und nur, wenn der Bildschirm nicht selbst fokussiert.
    queueMicrotask(() => {
      const a = document.activeElement;
      if (!screen.isConnected || (a && a !== document.body && a !== document.documentElement)) return;
      const head = screen.querySelector('.topbar .title, h1, h2');
      if (!head) return;
      if (!head.hasAttribute('tabindex')) { head.tabIndex = -1; head.style.outline = 'none'; } // nur Lesezeichen, kein Knopf: ohne Fokusrahmen
      if (canFocus()) { try { head.focus({ preventScroll: true }); } catch (e) { /* egal */ } }
    });
    return { screen, topbar };
  };
  UI.applyArea = function (node, area) {
    const a = typeof area === 'string' ? LT.areaById(area) : area;
    if (a) {
      node.style.setProperty('--area', a.color);
      node.style.setProperty('--area-soft', a.soft);
    }
  };

  UI.starCounter = function () {
    return el('div.star-counter', { 'aria-label': 'Sterne' }, U.emoji('⭐'), el('span.count', String(LT.progress.profile.stars)));
  };
  UI.bumpStars = function () {
    document.querySelectorAll('.star-counter').forEach((s) => {
      const c = s.querySelector('.count');
      if (c) c.textContent = String(LT.progress.profile.stars);
      UI.animate(s, 'bump');
    });
  };

  /**
   * Dialog über dem Bildschirm (role=dialog, aria-modal). Der Fokus springt auf den ersten
   * Knopf, bleibt im Dialog (Tab/Umschalt+Tab) und kehrt beim Schließen zurück.
   * opts.cancel: Funktion für Escape (z. B. „Abbrechen“); ohne cancel schließt Escape nicht
   * (Bewegungspause, Belohnung: dort entscheidet der Knopf).
   */
  let dialogSeq = 0;
  const FOCUSABLE = 'button:not([disabled]), [href], input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
  /** Ist gerade der Elternbereich offen? */
  const fuerErwachsene = () => !!document.querySelector('#app > .screen.parents');
  UI.overlay = function (content, { onClose, className = '', cancel } = {}) {
    const panel = el('div.panel', content);
    const ov = el('div.overlay' + (className ? '.' + className : ''), { role: 'dialog', 'aria-modal': 'true' }, panel);
    const head = panel.querySelector('h1, h2, h3, .ask-text, p');
    if (head) {
      if (!head.id) head.id = 'dlg-title-' + ++dialogSeq;
      ov.setAttribute('aria-labelledby', head.id);
    }
    const before = document.activeElement;
    ov.close = () => {
      ov.remove();
      if (onClose) onClose();
    };
    // Schließen (auch direkt per ov.remove()): Fokus zurück, wo er vorher war
    ov.remove = function () {
      const had = ov.contains(document.activeElement);
      Element.prototype.remove.call(ov);
      if (had && before && before.isConnected && typeof before.focus === 'function') { try { before.focus({ preventScroll: true }); } catch (e) { /* egal */ } }
    };
    ov.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && typeof cancel === 'function') { e.preventDefault(); e.stopPropagation(); cancel(); return; }
      if (e.key !== 'Tab') return;
      const list = [...ov.querySelectorAll(FOCUSABLE)].filter((n) => n.offsetParent !== null || n === document.activeElement);
      if (!list.length) { e.preventDefault(); return; }
      const first = list[0], last = list[list.length - 1];
      if (e.shiftKey && (document.activeElement === first || !ov.contains(document.activeElement))) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && (document.activeElement === last || !ov.contains(document.activeElement))) { e.preventDefault(); first.focus(); }
    });
    // Dialoge für Erwachsene (Elternbereich, Elternpasswort, mehr Zeit) bleiben normal geschrieben (css/schrift.css)
    if (fuerErwachsene() || /(^|\.)(gate|more-time)($|\.)/.test(className)) ov.classList.add('erwachsene');
    // Farbe der aktuellen Welt übernehmen (Overlays liegen außerhalb des Bildschirms)
    const scr = document.querySelector('.screen');
    if (scr) {
      const cs = getComputedStyle(scr);
      ['--area', '--area-soft'].forEach((v) => { const val = cs.getPropertyValue(v); if (val) ov.style.setProperty(v, val.trim()); });
    }
    document.body.appendChild(ov);
    UI.guardTaps();
    // Fokus in den Dialog (der Knopf dahinter bliebe sonst fokussiert)
    const first = ov.querySelector(FOCUSABLE);
    if (!canFocus()) { /* eingebettet ohne Nutzer-Aktion: kein Fokus-Sprung */ } else if (first) { try { first.focus({ preventScroll: true }); } catch (e) { /* egal */ } } else {
      panel.tabIndex = -1;
      try { panel.focus({ preventScroll: true }); } catch (e) { /* egal */ }
    }
    return ov;
  };
  /** Escape irgendwo im Dokument: oberster Dialog mit cancel (Fokus kann außerhalb liegen) */
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || e.defaultPrevented) return;
    const ovs = document.querySelectorAll('.overlay[role="dialog"]');
    const top = ovs[ovs.length - 1];
    if (top && !top.contains(e.target)) top.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: false, cancelable: true }));
  });

  /* ------------------------------------------------------------------
     Elternpasswort (die EINE Erwachsenen-Schranke der App): Elternbereich, neues Kind, mehr Spielzeit.
     Eine Kindersicherung, kein Sicherheitsmerkmal – das Passwort (LT.config.parentPassword, Standard „admin“) steht im Quelltext.
     Nach 3 Fehlversuchen 30 s Sperre; sie gilt über das Schließen hinweg und übers Neuladen (localStorage 'lt-gate-lock', ohne:
     Arbeitsspeicher). Eingabefeld für Bildschirmtastaturen (iPad/iPhone): type=password, autocomplete=off, autocapitalize=none,
     autocorrect=off, enterkeyhint=done, Schrift ≥ 16 px (kein Zoom beim Fokus), Absenden per OK-Knopf und Enter/„Fertig“.
     ------------------------------------------------------------------ */
  const GATE_TRIES = 3, GATE_LOCK_MS = 30000, GATE_LOCK_KEY = 'lt-gate-lock';
  const GATE_FAILS_KEY = 'lt-gate-fails', GATE_FAILS_TTL = 10 * 60 * 1000;
  let gateFailsMem = 0, gateMemLock = 0;
  /* Fehlversuche überstehen das Neuladen (sonst: 2 falsch, Neuladen, 2 falsch … ohne Sperre); nach 10 Minuten ohne Versuch verfallen sie. */
  const gateFailsGet = () => {
    try {
      const [n, t] = String(window.localStorage.getItem(GATE_FAILS_KEY) || '').split('|').map(Number);
      return n > 0 && Date.now() - (t || 0) < GATE_FAILS_TTL ? n : 0;
    } catch (e) { return gateFailsMem; }
  };
  const gateFailsSet = (n) => {
    gateFailsMem = n;
    try { if (n) window.localStorage.setItem(GATE_FAILS_KEY, n + '|' + Date.now()); else window.localStorage.removeItem(GATE_FAILS_KEY); } catch (e) { /* egal */ }
  };
  const gateLocked = () => {
    let v = gateMemLock;
    try { v = Math.max(v, Number(window.localStorage.getItem(GATE_LOCK_KEY)) || 0); } catch (e) { /* ohne localStorage: Arbeitsspeicher */ }
    return v;
  };
  const gateLockSet = (until) => {
    gateMemLock = until;
    try { if (until) window.localStorage.setItem(GATE_LOCK_KEY, String(until)); else window.localStorage.removeItem(GATE_LOCK_KEY); } catch (e) { /* egal */ }
  };
  /** Sperre und Fehlversuche zurücksetzen (Tests). */
  UI.gateReset = function () { gateFailsSet(0); gateLockSet(0); };
  /** Länge der Sperre in ms (Tests dürfen LT.app.gateLockMs setzen). */
  const gateLockMs = () => (LT.config.test && LT.app && LT.app.gateLockMs != null ? LT.app.gateLockMs : GATE_LOCK_MS);
  /**
   * Passwortabfrage. opts: { title, text, say (Satz für Nichtleser, Gerätestimme/Aufnahme), okLabel }.
   * Liefert ein Promise<boolean>: true = richtiges Passwort, false = abgebrochen (Abbrechen, ✖, Escape).
   */
  UI.askPassword = function (opts = {}) {
    return new Promise((resolve) => {
      LT.speech.stop();
      let lockTimer = 0, done = false;
      const finish = (v) => {
        if (done) return;
        done = true;
        clearTimeout(lockTimer);
        if (window.visualViewport) window.visualViewport.removeEventListener('resize', reveal);
        ov.remove();
        resolve(v);
      };
      const input = el('input.gate-input', {
        type: 'password', name: 'lt-eltern', 'aria-label': 'Elternpasswort', placeholder: 'Passwort', maxLength: 40,
        autocomplete: 'off', autocapitalize: 'none', autocorrect: 'off', spellcheck: false, enterKeyHint: 'done', inputMode: 'text',
      });
      input.setAttribute('enterkeyhint', 'done');
      input.setAttribute('autocapitalize', 'none');
      input.setAttribute('autocorrect', 'off');
      const eye = el('button.gate-eye', { type: 'button', 'aria-label': 'Passwort anzeigen', 'aria-pressed': 'false', title: 'Passwort anzeigen' }, U.emoji('👁️'));
      eye.addEventListener('click', () => {
        const show = input.type === 'password';
        input.type = show ? 'text' : 'password';
        eye.setAttribute('aria-pressed', String(show));
        eye.title = show ? 'Passwort verbergen' : 'Passwort anzeigen';
        eye.setAttribute('aria-label', eye.title);
        input.focus({ preventScroll: true });
      });
      const msg = el('p.gate-msg', { role: 'status', 'aria-live': 'polite' });
      const wait = el('div.gate-wait', { role: 'status', hidden: true }, U.emoji('⏳'), el('span.gate-wait-text'));
      const okBtn = el('button.p-btn.gate-ok', { type: 'submit' }, opts.okLabel || 'OK');
      const cancel = () => { LT.sfx.play('click'); finish(false); };
      const form = el('form.gate-form', { novalidate: true, autocomplete: 'off' },
        el('div.gate-field', input, eye),
        msg,
        wait,
        el('div.actions', okBtn, el('button.p-btn.light', { type: 'button', on: { click: cancel } }, 'Abbrechen')));
      const x = el('button.gate-close', { type: 'button', 'aria-label': 'Schließen', title: 'Schließen', on: { click: cancel } }, U.emoji('✖️'));
      const ov = UI.overlay([
        el('h2', opts.title || 'Nur für Erwachsene'),
        el('p.gate-text', opts.text || 'Bitte das Elternpasswort eingeben.'),
        form,
        x,
      ], { className: 'gate', cancel });
      if (LT.config.test) ov.dataset.answer = String(LT.config.parentPassword); // Tests: nur Hilfe zum Eintippen, die Prüfung bleibt die echte
      const lock = () => {
        const left = gateLocked() - Date.now();
        const on = left > 0;
        input.disabled = okBtn.disabled = eye.disabled = on;
        wait.hidden = !on;
        ov.classList.toggle('is-locked', on);
        if (on) {
          const sec = Math.ceil(left / 1000);
          wait.querySelector('.gate-wait-text').textContent = `Zu viele Versuche. Bitte noch ${sec} ${sec === 1 ? 'Sekunde' : 'Sekunden'} warten.`;
          msg.textContent = '';
          clearTimeout(lockTimer);
          lockTimer = setTimeout(lock, Math.min(1000, left));
        } else if (wait.dataset.on) {
          msg.textContent = 'Die Sperre ist vorbei. Du kannst es noch einmal versuchen.';
          try { input.focus({ preventScroll: true }); } catch (e) { /* egal */ }
        }
        wait.dataset.on = on ? '1' : '';
      };
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        if (Date.now() < gateLocked()) return lock();
        const typed = input.value.trim();
        if (typed && typed === String(LT.config.parentPassword)) { gateFailsSet(0); finish(true); return; }
        input.value = '';
        UI.animate(input, 'shake');
        const fails = gateFailsGet() + 1;
        if (fails >= GATE_TRIES) { gateFailsSet(0); gateLockSet(Date.now() + gateLockMs()); lock(); return; }
        gateFailsSet(fails);
        const left = GATE_TRIES - fails;
        msg.textContent = `Das Passwort stimmt nicht. Noch ${left} ${left === 1 ? 'Versuch' : 'Versuche'}.`;
        input.focus({ preventScroll: true });
      });
      // Bildschirmtastatur: der Dialog bleibt erreichbar (Platz unter dem Feld, Feld sichtbar halten)
      let kbOff = 0;
      const reveal = () => { if (document.activeElement === input) { try { input.scrollIntoView({ block: 'nearest', behavior: 'auto' }); } catch (e) { /* egal */ } } };
      input.addEventListener('focus', () => { clearTimeout(kbOff); ov.classList.add('kb'); setTimeout(reveal, 250); });
      input.addEventListener('blur', () => { clearTimeout(kbOff); kbOff = setTimeout(() => ov.classList.remove('kb'), 400); });
      if (window.visualViewport) window.visualViewport.addEventListener('resize', reveal);
      lock();
      if (opts.say && LT.speech) LT.speech.say(opts.say);
      if (!input.disabled) { try { input.focus({ preventScroll: true }); } catch (e) { /* egal */ } }
    });
  };

  /** Eigene Rückfrage statt confirm()/alert(): diese werden in eingebetteten
      Ansichten (z. B. Chrome im iframe) oft stillschweigend unterdrückt.
      Liefert ein Promise<boolean>. Ohne `no` ist es ein reiner Hinweis. */
  UI.ask = function (question, { yes = 'Ja', no = 'Abbrechen', danger = false } = {}) {
    return new Promise((resolve) => {
      let done = false;
      const finish = (v) => { if (done) return; done = true; ov.remove(); resolve(v); };
      const buttons = el('div.ask-buttons',
        no ? el('button.p-btn.light', { on: { click: () => finish(false) } }, no) : null,
        el('button.p-btn' + (danger ? '.danger' : ''), { on: { click: () => finish(true) } }, yes)
      );
      const ov = UI.overlay([el('p.ask-text', question), buttons], { className: 'ask', cancel: () => finish(!no) });
      ov.addEventListener('click', (e) => { if (e.target === ov) finish(false); });
      const first = buttons.querySelector('button:last-child');
      if (first && canFocus()) setTimeout(() => first.focus(), 0);
    });
  };

  /** Kurze Meldung. Auf Kind-Bildschirmen liest Flo sie auch vor (Kind kann nicht lesen);
      im Elternbereich bleibt sie stumm. opts.say: false = nie sprechen, Text = anderer Satz. */
  UI.toast = function (text, ms = 2200, opts = {}) {
    document.querySelectorAll('.toast').forEach((t) => t.remove());
    const t = el('div.toast', { role: 'status' }, text);
    document.body.appendChild(t);
    setTimeout(() => t.remove(), ms);
    const parents = fuerErwachsene();
    if (parents) t.classList.add('erwachsene');
    if (opts.say !== false && !parents && LT.speech) LT.speech.say(typeof opts.say === 'string' ? opts.say : text);
  };

  /** Großer Button. */
  UI.button = function (label, onClick, { icon, cls = '', big = false } = {}) {
    return el(
      'button.btn' + (big ? '.btn-big' : '') + (cls ? '.' + cls.split(' ').join('.') : ''),
      { on: { click: (e) => { LT.sfx.play('click'); onClick(e); } } },
      icon ? U.emoji(icon) : null,
      label ? el('span', label) : null
    );
  };

  /**
   * Antwort-Kachel. content: String (Emoji/Text) oder Node.
   * opts: { size: 'small'|'large'|'wide', say: 'Wort zum Vorlesen', label: 'Beschriftung', text: true (Text statt Emoji) }
   */
  UI.tile = function (content, opts = {}) {
    const cls = ['tile'];
    if (opts.size) cls.push(...opts.size.split(' '));
    if (opts.className) cls.push(...opts.className.split(' '));
    const t = el('button', { class: cls.join(' '), type: 'button', 'aria-label': opts.aria || opts.say || (typeof content === 'string' ? content : '') });
    if (content instanceof Node) t.appendChild(content);
    else if (opts.text) t.appendChild(el('span.tile-text', { style: opts.fontSize ? { fontSize: opts.fontSize } : null }, content));
    else t.appendChild(U.emoji(content));
    if (opts.label) t.appendChild(el('span.label', opts.label));
    if (opts.say && opts.sayButton) {
      const b = el('span.say-btn', { role: 'button', 'aria-label': 'Anhören', title: 'Anhören' }, '🔊');
      b.addEventListener('click', (e) => {
        e.stopPropagation();
        e.preventDefault();
        LT.speech.say(opts.say, { force: true });
      });
      t.appendChild(b);
    }
    return t;
  };

  /** Lautsprecher-Knopf (z. B. für „Wort nochmal hören“). */
  UI.speakButton = function (getText, { cls = '', sayOpts = null } = {}) {
    return el('button.btn-round' + (cls ? '.' + cls : ''), {
      'aria-label': 'Nochmal hören',
      title: 'Nochmal hören',
      on: { click: () => { const t = typeof getText === 'function' ? getText() : getText; if (t) LT.speech.say(t, Object.assign({ force: true }, sayOpts || {})); } },
    }, U.emoji('🔊'));
  };

  /* ------------------------------------------------------------------
     „Erst hören, dann losgehen“ (Zwei-Tipp-Vorschau, Konzept Prinzip 2)
     1. Tippen: Flo sagt, was es ist; das Element hüpft und bekommt den ▶️-Rand (.is-armed).
     Nochmal auf dasselbe Element: Ansage abbrechen, los. Anderes Element: das andere vorstellen.
     Kein Zeitfenster; nach 20 s oder beim Bildschirmwechsel erlischt der Rand.
     Ist die Vorschau aus (LT.unlock.preview() false: Elternschalter, Testmodus): sofort los.
     ------------------------------------------------------------------ */
  UI.ARM_MS = 20000;
  let armed = null; // { key, el, timer }
  UI.disarm = function () {
    if (!armed) return;
    clearTimeout(armed.timer);
    if (armed.el) armed.el.classList.remove('is-armed');
    armed = null;
  };
  /** Schlüssel des gerade „scharfen“ Elements (oder null) */
  UI.armedKey = () => (armed ? armed.key : null);
  UI.previewOn = function () {
    const Un = LT.unlock;
    return !!(Un && typeof Un.preview === 'function' && Un.preview());
  };
  /** say: Text | [Texte] | Funktion → Satz für Satz hintereinander (ganze Aufnahmen) */
  UI.sayAll = function (say) {
    let s = typeof say === 'function' ? say() : say;
    if (Array.isArray(s)) s = s.filter(Boolean).join(' ');
    return s ? LT.speech.say(s) : Promise.resolve();
  };
  function tapArm(key, node, say, go, group) {
    if (!UI.previewOn()) { UI.disarm(); go(); return 'go'; }
    if (armed && armed.key === key && (!armed.el || !node || armed.el === node || !armed.el.isConnected)) {
      UI.disarm();
      LT.speech.stop();
      UI.clearPoint();
      go();
      return 'go';
    }
    UI.disarm();
    if (group && group.querySelectorAll) group.querySelectorAll('.is-armed').forEach((n) => n.classList.remove('is-armed'));
    armed = { key, el: node || null, timer: setTimeout(UI.disarm, UI.ARM_MS) };
    if (node) {
      node.classList.remove('is-armed');
      void node.offsetWidth; // Hüpfer neu starten
      node.classList.add('is-armed');
    }
    if (LT.sfx) LT.sfx.play('pop');
    UI.sayAll(say);
    return 'armed';
  }
  /**
   * Antippen eines Auswahl-Elements (Insel, Spielkarte, Station, Film) verarbeiten.
   * opts: { say, go, group = document, key = el }. → 'armed' | 'go'
   */
  UI.previewTap = function (node, { say, go, group = document, key } = {}) {
    return tapArm(key || node, node, say, go || (() => {}), group);
  };
  /** Dieselbe Logik ohne eigenes DOM-Element (3D-Insel: key = 'island:' + areaId); el optional (Schild) */
  UI.armExternal = function (key, say, go, node) {
    return tapArm(key, node || null, say, go || (() => {}), document);
  };

  /* ------------------------------------------------------------------
     👆 Finger zeigt auf das eine Hauptziel (Prinzip 4). Verschwindet beim nächsten
     Tippen, beim Bildschirmwechsel oder nach ms.
     ------------------------------------------------------------------ */
  let point = null; // { el, target, timer, raf }
  UI.clearPoint = function () {
    if (!point) return;
    clearTimeout(point.timer);
    clearInterval(point.iv);
    point.el.remove();
    point = null;
  };
  UI.pointAt = function (target, { ms = 7000 } = {}) {
    UI.clearPoint();
    if (!target || !target.isConnected) return null;
    const hand = el('div.tap-hint', { 'aria-hidden': 'true' }, U.emoji('👆'));
    const place = () => {
      if (!target.isConnected) return UI.clearPoint();
      const r = target.getBoundingClientRect();
      if (!r.width || r.bottom < 0 || r.top > window.innerHeight) { hand.style.display = 'none'; return; }
      hand.style.display = '';
      hand.style.left = Math.round(r.left + r.width * 0.5) + 'px';
      hand.style.top = Math.round(Math.min(window.innerHeight - 60, r.top + r.height * 0.62)) + 'px';
    };
    document.body.appendChild(hand);
    point = { el: hand, target, timer: setTimeout(UI.clearPoint, ms), iv: setInterval(place, 250) };
    place();
    return hand;
  };
  document.addEventListener('pointerdown', () => { if (point) UI.clearPoint(); }, true);

  /* Text, der bleibt, spricht (Prinzip 7): Aufgabentext oder Spiel-Titel antippen → Flo
     wiederholt die Aufgabe (derselbe Haken wie Flo antippen / 🔊). Bedienelemente nicht. */
  UI.SAY_AGAIN = '.prompt-text, .raum-sentence, .swg-qt, .kino-q, .wz-story-text, .bubble, .game-screen > .topbar .title';
  document.addEventListener('click', (e) => {
    const t = e.target && e.target.closest ? e.target.closest(UI.SAY_AGAIN) : null;
    if (!t || e.defaultPrevented) return;
    const ctl = e.target.closest('button, a, input, select, textarea, [role="button"], .tile');
    if (ctl && t.contains(ctl) && ctl !== t) return;
    if (t.matches('button') || !UI.onMascotTap) return;
    if (LT.sfx) LT.sfx.play('pop');
    LT.speech.forced(() => UI.onMascotTap());
  });

  LT.ui = UI;
})();
