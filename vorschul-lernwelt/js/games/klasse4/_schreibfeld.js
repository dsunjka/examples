/* ==========================================================================
   LT.k4.feld – Schreibfeld für ganze Sätze und Texte (Schreib-Schmiede, später auch das Schreibheft).
   Ohne Autokorrektur und Rechtschreibhilfe, Schrift ab 16 px (sonst zoomt iOS). Aussehen: css/k4-schreiben.css, Klassen .sf-*.

   K.feld({ wert, zeilen, max, hilfe, platz, zeichen, onInput, onEnter, onZu, fest, oben, unten })
     → { node, feld, wert(), setze(text), markiere(von, bis), fest(an), fokus(), zeige(), zu(), weg() }
     wert     Text am Anfang                         zeilen   sichtbare Zeilen am Anfang (wächst mit)
     max      Höchstzahl der Zeichen (Standard 400)  hilfe    Beschriftung für Vorleseprogramme        platz  Platzhalter im leeren Feld
     zeichen  Liste der Zeichentasten, z. B. ['„', '“', ':'] (sie schreiben an der Schreibmarke, das Feld behält den Fokus)
     onInput(text)   nach jeder Änderung             onEnter()  Eingabetaste (nicht mitten in einer Wortvorschau); fehlt sie, gibt es einen Absatz
     fest     true: nur lesen                        onZu()   Tippmodus ist zu Ende, die Seite steht wieder normal
     oben()   Knoten über dem Feld, der mit ins Bild soll, wenn Platz ist (Rückmeldung)     unten()  Knoten darunter („Prüfen“)
     fokus()  Feld öffnen, Schreibmarke ans Ende     zeige()    wieder ins Bild rollen          zu()  Tastatur schließen
     weg()    vor dem Entfernen aufrufen: räumt Tippmodus und Lauscher ab (auch beim Verlassen des Spiels: ctx.onCleanup)

   Bildschirmtastatur: Sie verkleinert nicht die Seite, sondern höchstens window.visualViewport, und in einem eingebetteten Rahmen (Claude-App) meldet
   sich gar nichts. Darum gilt beim Tippen mit dem Finger sofort der Tippmodus (body.sf-tippt): Der Rahmen (.sf-rahmen) bekommt unten Leerraum
   (--sf-platz), und das Feld rollt in den oberen Teil des Bilds. Kommt eine Messung, wird genau gerechnet, sonst gelten 45 % der Höhe als verdeckt.
   Beim Verlassen des Felds wird 400 ms gewartet (ein Tipp auf „Prüfen“ darf nicht danebengehen, weil das Bild rutscht) und dann alles zurückgesetzt,
   ohne das visualViewport zu fragen: Manche iOS-Fassungen melden dort nach dem Schließen alte Werte.
   ========================================================================== */
(function () {
  'use strict';
  const LT = window.LT;
  const el = LT.util.el;
  const K = LT.k4;
  const OHNE_HILFE = { autocomplete: 'off', autocorrect: 'off', autocapitalize: 'off', spellcheck: 'false', writingsuggestions: 'false', 'data-gramm': 'false' };
  const ZEICHENNAME = { '„': 'Anführungszeichen unten', '“': 'Anführungszeichen oben', ':': 'Doppelpunkt', ',': 'Komma', '!': 'Ausrufezeichen', '?': 'Fragezeichen', '.': 'Punkt' };
  const TASTATUR = 120; // so viele px muss das Bild kleiner werden, damit es eine Tastatur ist (und keine Adressleiste)
  const VERDECKT = 0.45; // Anteil der Höhe, wenn niemand die Tastatur meldet

  /* ---------------- Tippmodus: Es gibt ihn einmal, denn nur ein Feld hat den Fokus ---------------- */
  let an = null; // { feld, finger: auf dem Glas getippt, breite, hoehe: beim Öffnen, gemessen: Tastatur war schon gemeldet }
  let uhr = 0;
  const hoch = () => document.documentElement.clientHeight;
  /** sichtbarer Teil des Fensters: { an: Tastatur offen, oben, unten, platz: verdeckte Höhe } */
  function lage() {
    const h = hoch(), v = window.visualViewport, zu = v ? h - v.height * (v.scale || 1) : 0;
    if (zu >= TASTATUR) { an.gemessen = true; return { an: true, oben: v.offsetTop, unten: v.offsetTop + v.height, platz: zu }; }
    if (an.breite === window.innerWidth && an.hoehe - h >= TASTATUR) { an.gemessen = true; return { an: true, oben: 0, unten: h, platz: 0 }; } // das Fenster selbst ist kleiner geworden
    if (an.gemessen || !an.finger) return { an: false, oben: 0, unten: h, platz: 0 }; // Tastatur wieder zu (Android: das Feld behält den Fokus) oder gar keine
    return { an: true, oben: 0, unten: h * (1 - VERDECKT), platz: h * VERDECKT };
  }
  function modus(l) {
    document.body.classList.toggle('sf-tippt', !!(l && l.an));
    if (l && l.an) document.body.style.setProperty('--sf-platz', Math.round(l.platz) + 'px');
    else document.body.style.removeProperty('--sf-platz');
  }
  function aus() { clearTimeout(uhr); an = null; modus(null); }

  K.feld = function (o) {
    o = o || {};
    const feld = el('textarea.sf-feld', Object.assign({ rows: String(o.zeilen || 2), maxlength: String(o.max || 400), enterkeyhint: o.onEnter ? 'done' : 'enter', 'aria-label': o.hilfe || 'Dein Text' }, o.platz ? { placeholder: o.platz } : null, OHNE_HILFE));
    feld.value = o.wert || '';
    feld.readOnly = !!o.fest;
    const mein = () => !!an && an.feld === feld;
    const melde = () => feld.dispatchEvent(new Event('input'));
    const rolle = () => feld.closest('.stage');
    const kasten = (n) => (n && n.isConnected && n.offsetHeight ? n.getBoundingClientRect() : null);

    /** So hoch wie der Text; bei offener Tastatur höchstens so hoch, dass die Knöpfe noch Platz haben (dann rollt der Text im Feld). */
    function hoehe() {
      if (!feld.isConnected) return;
      const r = rolle(), y = r ? r.scrollTop : 0, rand = feld.offsetHeight - feld.clientHeight; // scrollHeight zählt den Rand nicht mit
      feld.style.height = 'auto';
      let h = feld.scrollHeight + rand;
      if (mein() && document.body.classList.contains('sf-tippt')) {
        const l = lage(), k = kasten(o.unten && o.unten()), neben = k && k.left >= feld.getBoundingClientRect().right - 2;
        const t = kasten(tastenreihe);
        const zeile = parseFloat(getComputedStyle(feld).lineHeight) || 30, rest = l.unten - l.oben - 24 - (k && !neben ? k.height + 10 : 0) - (t ? t.height + 8 : 0) - 20;
        h = Math.min(h, Math.max(2, Math.floor(rest / zeile)) * zeile + 20); // ganze Zeilen, 20 = Innenabstand und Rand
      }
      if (r) h = Math.min(h, Math.max(90, r.clientHeight - 20)); // nie höher als die Bühne (Handy quer), dann rollt der Text im Feld
      feld.style.height = Math.ceil(h) + 'px';
      if (r && r.scrollTop !== y) r.scrollTop = y;
    }
    /** Feld und Knöpfe in den sichtbaren Teil rollen, dabei so viel wie möglich von der Aufgabe darüber stehen lassen */
    function zeige() {
      const r = rolle();
      if (!r || !mein() || !feld.isConnected) return;
      const l = lage();
      modus(l);
      hoehe();
      if (!l.an) return;
      const b = r.getBoundingClientRect(), ob = Math.max(b.top, l.oben) + 6, un = Math.min(b.bottom, l.unten) - 6, y = r.scrollTop;
      const f = feld.getBoundingClientRect(), u = [f, kasten(tastenreihe), kasten(o.unten && o.unten())].reduce((m, k) => (k ? Math.max(m, k.bottom) : m), 0);
      const d = kasten(o.oben && o.oben()), top = d && d.height && u - Math.min(d.top, f.top) <= un - ob ? Math.min(d.top, f.top) : f.top;
      r.scrollTop = Math.max(0, Math.min(u + y - un, top + y - ob));
    }
    const sichtbar = () => { const l = lage(), f = feld.getBoundingClientRect(); return f.top >= l.oben - 1 && f.bottom <= l.unten + 1; };

    function einfuegen(z) {
      if (feld.readOnly || feld.disabled) return;
      const a = feld.selectionStart, b = feld.selectionEnd;
      if (feld.value.length - (b - a) + z.length > feld.maxLength) return;
      feld.value = feld.value.slice(0, a) + z + feld.value.slice(b);
      feld.focus({ preventScroll: true });
      feld.setSelectionRange(a + z.length, a + z.length);
      melde();
    }
    const tasten = (o.zeichen || []).map((z) => {
      const b = el('button.sf-taste', { type: 'button', 'data-zeichen': z, 'aria-label': (ZEICHENNAME[z] || z) + ' einfügen', on: { click: () => einfuegen(z) } }, z);
      b.addEventListener('pointerdown', (e) => e.preventDefault()); // das Feld behält den Fokus, die Tastatur bleibt offen
      return b;
    });
    const tastenreihe = tasten.length ? el('div.sf-tasten', { role: 'group', 'aria-label': 'Satzzeichen' }, tasten) : null;

    /* ---- Tastatur auf und zu ---- */
    let finger = false;
    const messen = () => { if (mein()) zeige(); };
    function auf() {
      if (feld.readOnly) return;
      clearTimeout(uhr);
      if (!mein()) an = { feld, finger: false, breite: window.innerWidth, hoehe: hoch(), gemessen: false };
      an.finger = finger || !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
      if (an.breite !== window.innerWidth) { an.breite = window.innerWidth; an.hoehe = hoch(); }
      an.gemessen = false;
      zeige();
      setTimeout(messen, 60); setTimeout(messen, 350); // die Tastatur fährt erst ein, und nicht jedes Gerät meldet sie
    }
    feld.addEventListener('pointerdown', (e) => { finger = e.pointerType === 'touch'; });
    feld.addEventListener('focus', auf);
    feld.addEventListener('click', () => { if (document.activeElement === feld && !document.body.classList.contains('sf-tippt')) auf(); }); // Tastatur war zu, das Feld hatte den Fokus noch
    feld.addEventListener('blur', () => { clearTimeout(uhr); uhr = setTimeout(() => { if (mein()) { aus(); hoehe(); if (o.onZu) o.onZu(); } }, 400); });
    const groesse = () => { if (mein()) { if (an.breite !== window.innerWidth) { an.breite = window.innerWidth; an.hoehe = Math.max(hoch(), window.innerHeight); } zeige(); } else hoehe(); };
    window.addEventListener('resize', groesse);
    if (window.visualViewport) window.visualViewport.addEventListener('resize', messen);

    feld.addEventListener('input', () => { hoehe(); if (mein() && !sichtbar()) zeige(); if (o.onInput) o.onInput(feld.value); });
    feld.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' || !o.onEnter || e.isComposing || e.keyCode === 229) return;
      e.preventDefault();
      if (!e.repeat) o.onEnter();
    });
    requestAnimationFrame(hoehe);
    return {
      node: el('div.sf', feld, tastenreihe),
      feld,
      wert: () => feld.value,
      setze(text) { feld.value = text; melde(); },
      markiere(von, bis) { feld.focus({ preventScroll: true }); feld.setSelectionRange(von, bis); },
      fest(ja) { feld.readOnly = !!ja; feld.rows = ja ? 1 : o.zeilen || 2; hoehe(); tasten.forEach((b) => { b.disabled = !!ja; }); },
      fokus() { feld.focus({ preventScroll: true }); feld.setSelectionRange(feld.value.length, feld.value.length); },
      zeige,
      zu() { feld.blur(); },
      weg() {
        window.removeEventListener('resize', groesse);
        if (window.visualViewport) window.visualViewport.removeEventListener('resize', messen);
        if (mein()) aus();
      },
    };
  };
})();
