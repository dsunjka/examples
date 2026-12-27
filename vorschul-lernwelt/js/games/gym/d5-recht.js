/* ==========================================================================
   Station „Rechtschreib-Detektiv 5“ (D5.3, Klasse 5): Oberfläche der eigenen Aufgabentypen und Anmeldung beim Stationsrahmen.
   Daten: d5-recht-daten.js, d5-recht-texte.js; Erzeuger, Prüfung, Erklärungen: d5-recht-tasks.js (vorher laden). Aussehen: css/gym-d5-recht.css.

     d5-recht-wahl     eine Antwort wählen (Rahmentyp choice mit breiteren Knöpfen)
     d5-recht-text     Wörter im Satz oder Text antippen und verbessern (bzw. groß/klein umschalten, falsche Trennung markieren)
     d5-recht-schreib  ein markiertes Wort: Strategie, Beweiswort, dann schreiben oder wählen
     d5-recht-trenn    Trennstriche zwischen die Buchstaben setzen
     d5-recht-diktat   mit deutscher Gerätestimme anhören (nur auf Antippen) oder ansehen, verdecken, schreiben

   Eingabefelder: Autokorrektur, Vorschläge, Rechtschreibprüfung und automatische Großschreibung des Geräts sind abgeschaltet.
   ========================================================================== */
(function () {
  'use strict';
  const LT = window.LT;
  const U = LT.util;
  const el = U.el;
  const G = LT.gym;
  const D = G.d5recht;

  const button = (cls, content, on, attrs) => el('button' + cls, Object.assign({ type: 'button', on: { click: on } }, attrs || {}), content);
  const type = (name, widget) => G.type(name, Object.assign({ widget }, D.types[name]));
  const OHNE_HILFE = { autocomplete: 'off', autocorrect: 'off', autocapitalize: 'off', spellcheck: 'false', writingsuggestions: 'false', 'data-gramm': 'false' };
  /**
   * Bildschirmtastatur (iPhone, iPad): Sie verkleinert nur window.visualViewport, nicht die Seite. Das Feld kann also dahinter liegen.
   * Darum bekommt die Aufgabe bei offener Tastatur Platz nach unten und wird gerade so weit gescrollt, dass Feld (und Knöpfe darunter) sichtbar sind.
   */
  const frei = () => { const vv = window.visualViewport; return vv ? vv.offsetTop + vv.height : window.innerHeight; };
  const tastaturHoehe = () => { const vv = window.visualViewport; return vv ? Math.max(0, document.documentElement.clientHeight - vv.height * (vv.scale || 1)) : 0; };
  function sichtbar(f) {
    const rolle = f.isConnected && f.closest('.stage');
    if (!rolle || document.activeElement !== f) return;
    const hoch = tastaturHoehe(), wrap = f.closest('.gy-wrap') || rolle;
    if (hoch < 120) return; // keine Bildschirmtastatur
    wrap.style.paddingBottom = Math.round(hoch) + 'px';
    const oben = Math.max(rolle.getBoundingClientRect().top, window.visualViewport.offsetTop) + 8, unten = frei() - 8;
    const r = f.getBoundingClientRect(), knoepfe = f.parentNode.querySelector('.d5-recht-reihe') || f, u = knoepfe.getBoundingClientRect();
    if (Math.max(u.bottom, r.bottom) > unten) rolle.scrollTop += Math.min(Math.max(u.bottom, r.bottom) - unten, Math.max(r.bottom - unten, r.top - oben));
    else if (r.top < oben) rolle.scrollTop -= oben - r.top;
  }
  function tastaturSchutz(f) {
    let zu = 0;
    const auf = () => sichtbar(f);
    f.addEventListener('focus', () => {
      clearTimeout(zu);
      setTimeout(auf, 60); setTimeout(auf, 350); // die Tastatur fährt erst ein; manche Geräte melden kein resize
      if (window.visualViewport) window.visualViewport.addEventListener('resize', auf);
    });
    f.addEventListener('blur', () => {
      if (window.visualViewport) window.visualViewport.removeEventListener('resize', auf);
      const wrap = f.closest('.gy-wrap');
      // verzögert: Wer bei offener Tastatur auf „Fertig“ tippt, dem darf sich das Layout nicht unter dem Finger verschieben
      zu = setTimeout(() => { if (wrap && !(document.activeElement && document.activeElement.classList.contains('d5-recht-input'))) wrap.style.paddingBottom = ''; }, 400);
    });
    return f;
  }
  const feld = (attrs) => tastaturSchutz(el('input.d5-recht-input', Object.assign({ type: 'text', maxlength: '40', enterkeyhint: 'done' }, OHNE_HILFE, attrs)));

  /** Tasten für Umlaute und ß (falls die Tastatur des Geräts sie nicht hat); schreiben in das zuletzt benutzte Feld */
  function tasten(ziel) {
    const box = el('div.d5-recht-keys', { role: 'group', 'aria-label': 'Umlaute und Eszett' });
    ['ä', 'ö', 'ü', 'ß', 'Ä', 'Ö', 'Ü'].forEach((c) => {
      const b = button('.d5-recht-key', c, () => {
        const f = ziel();
        if (!f || f.readOnly || f.disabled) return;
        const a = f.selectionStart == null ? f.value.length : f.selectionStart, z = f.selectionEnd == null ? a : f.selectionEnd;
        f.value = f.value.slice(0, a) + c + f.value.slice(z);
        f.focus({ preventScroll: true });
        f.setSelectionRange(a + 1, a + 1);
        f.dispatchEvent(new Event('input'));
      }, { 'data-key': c });
      b.addEventListener('pointerdown', (e) => e.preventDefault()); // das Feld behält den Fokus, die Tastatur bleibt offen
      box.appendChild(b);
    });
    return box;
  }
  const wechsel = (w) => { const c = w.charAt(0), g = c.toUpperCase(); return (c === g ? c.toLowerCase() : g) + w.slice(1); };

  /* ======================= Auswahl ======================= */
  type('d5-recht-wahl', (t, api) => {
    const w = G.types.choice.widget(t, api);
    // Großbuchstaben sind breiter: danach richtet sich, ob zwei Knöpfe nebeneinander passen (kein Umbruch mitten im Wort)
    const breit = Math.max(...t.options.map((o) => { const s = typeof o === 'string' ? o : o.text; return s.length * (s === s.toUpperCase() ? 1.35 : 1); }));
    w.el.classList.add(breit > 12 ? 'd5-recht-optionen-lang' : 'd5-recht-optionen');
    return w;
  });

  /* ======================= Text überarbeiten ======================= */
  type('d5-recht-text', (t, api) => {
    const neu = {};
    const bad = new Set();
    let offen = -1, locked = false;
    const para = el('div.d5-recht-text' + (t.modus === 'schreiben' ? '' : '.is-' + t.modus), { role: 'group', 'aria-label': t.titel || 'Text' });
    const worte = t.tokens.map((x, i) => {
      const b = button('.d5-recht-wort', x.w, () => tippe(i), { 'data-i': String(i) });
      para.appendChild(el('span.d5-recht-stueck', x.v ? el('span.d5-recht-sz', x.v) : null, b, x.n ? el('span.d5-recht-sz', x.n) : null));
      return b;
    });
    const input = feld({ 'aria-label': 'Verbessertes Wort' });
    const los = button('.d5-recht-ok', 'Übernehmen', () => uebernehmen(), { 'data-act': 'take' });
    const weg = button('.d5-recht-zu', 'Zurücksetzen', () => { const i = offen; delete neu[i]; bad.delete(i); zu(); worte[i].focus({ preventScroll: true }); }, { 'data-act': 'undo' });
    const panel = el('div.d5-recht-panel', { role: 'group', 'aria-label': 'Wort verbessern' }, input, tasten(() => input), el('div.d5-recht-reihe', los, weg));
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); uebernehmen(); } else if (e.key === 'Escape') { e.preventDefault(); zu(); } });
    const go = button('.gy-go', 'Fertig', () => { if (locked) return; if (offen >= 0) uebernehmen(); api.submit(antwort()); }, { disabled: true, 'data-act': 'done' });

    const antwort = () => { const g = {}; Object.keys(neu).forEach((i) => { g[i] = neu[i]; }); return g; };
    function tippe(i) {
      if (locked) return;
      if (t.modus !== 'schreiben') {
        if (neu[i]) delete neu[i]; else neu[i] = t.modus === 'marke' ? true : wechsel(t.tokens[i].w);
        bad.delete(i);
        paint();
        return;
      }
      if (offen === i) { zu(); return; }
      if (offen >= 0) uebernehmen(true);
      offen = i;
      input.value = neu[i] || t.tokens[i].w;
      // das Feld kommt unter die Zeile, in der das Wort steht (kein Umbruch mitten in der Zeile)
      let last = worte[i].parentNode;
      const top = last.offsetTop;
      while (last.nextSibling && last.nextSibling.offsetTop === top) last = last.nextSibling;
      para.insertBefore(panel, last.nextSibling);
      paint();
      input.focus({ preventScroll: true });
      input.setSelectionRange(input.value.length, input.value.length);
      const st = api.ctx.stage, r = panel.getBoundingClientRect(), v = st.getBoundingClientRect();
      if (r.bottom > v.bottom) st.scrollTop += r.bottom - v.bottom + 8;
    }
    function zu() { offen = -1; if (panel.parentNode) panel.parentNode.removeChild(panel); paint(); }
    function uebernehmen(still) {
      const i = offen, w = D.norm(input.value);
      if (i < 0) return;
      if (w && w !== t.tokens[i].w) { if (w !== neu[i]) bad.delete(i); neu[i] = w; } else { delete neu[i]; bad.delete(i); }
      zu();
      if (!still) worte[i].focus({ preventScroll: true });
    }
    function paint() {
      worte.forEach((b, i) => {
        const marke = t.modus === 'marke';
        b.textContent = neu[i] && !marke ? neu[i] : t.tokens[i].w;
        b.classList.toggle('is-neu', !!neu[i]);
        b.classList.toggle('is-bad', bad.has(i));
        b.classList.toggle('is-cur', i === offen);
        if (marke) b.setAttribute('aria-pressed', neu[i] ? 'true' : 'false');
        b.disabled = locked;
      });
      go.disabled = locked || (!Object.keys(neu).length && offen < 0);
    }
    paint();
    return {
      view: el('div.d5-recht-blatt', t.titel ? el('h3.d5-recht-titel', t.titel) : null, para),
      el: go,
      reset(res) {
        res.heil.forEach((i) => { delete neu[i]; }); // ein richtiges Wort bekommt seine Schreibung zurück
        res.wrong.forEach((i) => bad.add(i));
        paint();
      },
      lock(on) { locked = !!on; if (locked && offen >= 0) zu(); paint(); },
      reveal() {
        bad.clear();
        Object.keys(neu).forEach((i) => { delete neu[i]; });
        const sol = D.types['d5-recht-text'].solution(t);
        paint();
        worte.forEach((b, i) => {
          b.classList.remove('is-neu');
          if (sol[i] === undefined) return;
          b.classList.add('is-right');
          b.textContent = t.modus === 'marke' ? D.strich(t.tokens[i].r, t.tokens[i].si) : sol[i];
        });
      },
      auto(given) {
        if (locked) return;
        const g = given === undefined ? D.types['d5-recht-text'].solution(t) : given;
        if (offen >= 0) zu();
        t.tokens.forEach((x, i) => {
          if (t.modus !== 'schreiben') { if (!!neu[i] !== (g[i] !== undefined)) worte[i].click(); return; }
          const soll = g[i] === undefined ? x.w : g[i];
          if ((neu[i] || x.w) === soll) return;
          worte[i].click();
          input.value = soll;
          los.click();
        });
        go.click();
      },
    };
  });

  /* ======================= ein Wort schreiben ======================= */
  type('d5-recht-schreib', (t, api) => {
    const got = { strategie: '', beweis: '', w: '' };
    const bad = new Set();
    let locked = false;
    const x = t.tokens[t.at];
    const wort = el('mark.d5-recht-marke', t.zeigt);
    const satz = el('div.d5-recht-satz');
    t.tokens.forEach((y, i) => {
      if (i) satz.appendChild(document.createTextNode(' '));
      if (i !== t.at) satz.appendChild(document.createTextNode(y.v + y.w + y.n));
      else { if (x.v) satz.appendChild(document.createTextNode(x.v)); satz.appendChild(wort); if (x.n) satz.appendChild(document.createTextNode(x.n)); }
    });
    const gruppen = [];
    const nr = () => gruppen.length + 1;
    function wahl(key, titel, werte) {
      const bs = new Map();
      const row = el('div.d5-recht-wahl', { role: 'group', 'aria-label': titel });
      werte.forEach((w) => {
        const b = button('.d5-recht-chip', w.text, () => { if (locked) return; got[key] = w.v; bad.delete(key); paint(); }, { 'data-teil': key, 'data-v': w.v });
        bs.set(w.v, b);
        row.appendChild(b);
      });
      const box = el('div.d5-recht-schritt', el('div.d5-recht-schritt-titel', mehrere ? `${nr()}. ${titel}` : titel), row);
      gruppen.push({ key, bs, box });
      return box;
    }
    const mehrere = !!t.strategie;
    const teile = [];
    if (t.strategie) teile.push(wahl('strategie', 'Strategie wählen', D.STRATEGIEN));
    if (t.beweis) teile.push(wahl('beweis', 'Beweiswort wählen', t.beweise.map((v) => ({ v, text: v }))));
    let input = null;
    if (t.wahl) teile.push(wahl('w', 'Schreibung wählen', t.wahl.map((v) => ({ v, text: v }))));
    else {
      input = feld({ 'aria-label': 'Richtige Schreibung', placeholder: 'Wort schreiben' });
      input.addEventListener('input', () => { got.w = input.value; bad.delete('w'); paint(); });
      input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); go.click(); } });
      teile.push(el('div.d5-recht-schritt', el('div.d5-recht-schritt-titel', mehrere ? `${nr()}. Wort richtig schreiben` : 'So ist es richtig:'), input, tasten(() => input)));
    }
    const go = button('.gy-go', 'Fertig', () => { if (locked || !fertig()) return; if (input) input.blur(); api.submit(antwort()); }, { disabled: true, 'data-act': 'done' });
    const fertig = () => D.norm(got.w) && (!t.strategie || got.strategie) && (!t.beweis || got.beweis);
    const antwort = () => { const g = { w: got.w }; if (t.strategie) g.strategie = got.strategie; if (t.beweis) g.beweis = got.beweis; return g; };
    function paint() {
      const frei = !t.strategie || (got.strategie && (!t.beweis || got.beweis)); // erst die Strategie (und den Beweis), dann schreiben
      gruppen.forEach(({ key, bs, box }) => {
        const zu = (key === 'w' && !frei) || (key === 'beweis' && !got.strategie);
        box.classList.toggle('is-zu', zu);
        bs.forEach((b, v) => { b.classList.toggle('is-sel', got[key] === v); b.classList.toggle('is-bad', got[key] === v && bad.has(key)); b.setAttribute('aria-pressed', got[key] === v ? 'true' : 'false'); b.disabled = locked || zu; });
      });
      if (input) { input.disabled = !frei; input.readOnly = locked; input.classList.toggle('is-bad', bad.has('w')); input.parentNode.classList.toggle('is-zu', !frei); input.parentNode.querySelectorAll('button').forEach((b) => { b.disabled = locked || !frei; }); }
      go.disabled = locked || !fertig();
    }
    paint();
    return {
      view: satz,
      el: el('div.d5-recht-schritte', ...teile, go),
      reset(res) { res.wrong.forEach((k) => bad.add(k)); paint(); },
      lock(on) { locked = !!on; paint(); },
      reveal() {
        Object.assign(got, D.types['d5-recht-schreib'].solution(t));
        bad.clear();
        if (input) input.value = t.a;
        paint();
        wort.textContent = t.a;
        wort.classList.add('is-right');
      },
      auto(given) {
        if (locked) return;
        const g = given === undefined ? D.types['d5-recht-schreib'].solution(t) : given;
        gruppen.forEach(({ key, bs }) => { bs.get(g[key]).click(); });
        if (input) { input.value = g.w; input.dispatchEvent(new Event('input')); }
        go.click();
      },
    };
  });

  /* ======================= Silbentrennung ======================= */
  type('d5-recht-trenn', (t, api) => {
    const n = t.w.length;
    const an = new Set(), bad = new Set();
    let cur = 0, locked = false; // 0: noch keine Marke gewählt (eine Marke von Anfang an sähe wie ein Vorschlag aus)
    const streifen = el('div.d5-recht-streifen' + (n > 11 ? '.is-lang' : ''), { role: 'group', 'aria-label': 'Wort: ' + t.w + '. Tippe zwischen zwei Buchstaben.' });
    const zellen = t.w.split('').map((c, i) => { const s = el('span.d5-recht-buchstabe', c); if (t.modus === 'zeile' && i === t.platz) s.classList.add('is-rand'); streifen.appendChild(s); return s; });
    streifen.addEventListener('click', (e) => {
      if (locked) return;
      let best = 1, d = Infinity;
      for (let p = 1; p < n; p++) { const x = Math.abs(zellen[p].getBoundingClientRect().left - e.clientX); if (x < d) { d = x; best = p; } }
      cur = best;
      schalte(best);
    });
    function schalte(p) {
      if (an.has(p)) an.delete(p); else { if (t.modus === 'zeile') { an.clear(); bad.clear(); } an.add(p); }
      bad.delete(p);
      paint();
    }
    const steuer = el('div.d5-recht-steuer',
      button('.d5-recht-key', '←', () => { if (!locked) { cur = cur ? Math.max(1, cur - 1) : n - 1; paint(); } }, { 'aria-label': 'Marke nach links', 'data-act': 'left' }),
      button('.d5-recht-chip', 'Strich setzen', () => { if (!locked && cur) schalte(cur); }, { 'data-act': 'dash' }),
      button('.d5-recht-key', '→', () => { if (!locked) { cur = Math.min(n - 1, cur + 1); paint(); } }, { 'aria-label': 'Marke nach rechts', 'data-act': 'right' }));
    const zeile = el('div.d5-recht-ergebnis', { 'aria-live': 'polite' });
    const go = button('.gy-go', 'Fertig', () => { if (!locked && an.size) api.submit(liste()); }, { disabled: true, 'data-act': 'done' });
    const liste = () => Array.from(an).sort((a, b) => a - b);
    function paint() {
      zellen.forEach((z, i) => { z.classList.toggle('is-strich', an.has(i)); z.classList.toggle('is-bad', bad.has(i)); z.classList.toggle('is-cur', cur > 0 && i === cur && !locked); });
      zeile.textContent = an.size ? D.strich(t.w, liste()) : t.w;
      steuer.querySelectorAll('button').forEach((b) => { b.disabled = locked || (!cur && b.dataset.act === 'dash'); });
      steuer.querySelector('[data-act="dash"]').textContent = an.has(cur) ? 'Strich löschen' : 'Strich setzen';
      go.disabled = locked || !an.size;
    }
    paint();
    return {
      view: el('div.d5-recht-trenn', streifen, zeile),
      el: el('div.d5-recht-schritte', steuer, go),
      reset(res) { if (res.code === 'fuge') { res.wrong.forEach((p) => { an.delete(p); bad.add(p); }); } paint(); },
      lock(on) { locked = !!on; paint(); },
      reveal() { an.clear(); bad.clear(); D.types['d5-recht-trenn'].solution(t).forEach((p) => an.add(p)); paint(); streifen.classList.add('is-solution'); zeile.classList.add('is-solution'); },
      auto(given) {
        if (locked) return;
        const g = given === undefined ? D.types['d5-recht-trenn'].solution(t) : given;
        for (let p = 1; p < n; p++) if (an.has(p) !== g.includes(p) && (t.modus === 'alle' || g.includes(p))) schalte(p);
        go.click();
      },
    };
  });

  /* ======================= Diktat ======================= */
  /** Gibt es eine deutsche Gerätestimme, die sprechen darf? (Elterneinstellung „Vorlesen aus“ → Ersatzform) */
  D.stimme = D.stimme || (() => { const S = LT.speech; return !!(S && S.supported && S.enabled && S.voices.length && S.mode() !== 'off'); });
  type('d5-recht-diktat', (t, api) => {
    let ton = D.stimme(), selbst = false, sicht = !ton, locked = false, letztes = null, begonnen = false;
    const bad = new Set();
    const stopp = () => { if (LT.speech && LT.speech.stop) LT.speech.stop(); };
    const sage = (text, rate) => LT.speech.say(text, { force: true, device: true, rate });

    const oben = el('div.d5-recht-quelle');
    const mal = (klasse, ...kids) => el('div.d5-recht-satz' + (klasse || ''), ...kids);
    const felder = [];
    let blatt, area = null;
    if (t.luecken) {
      blatt = el('div.d5-recht-lueckentext');
      t.tokens.forEach((x, i) => {
        const j = t.luecken.indexOf(i);
        if (i) blatt.appendChild(document.createTextNode(' '));
        if (j < 0) { blatt.appendChild(document.createTextNode(x.v + x.r + x.n)); return; }
        const f = feld({ 'data-feld': String(j), 'aria-label': `Lücke ${j + 1}`, size: '12' }); // Breite immer gleich: sie verrät die Länge nicht
        felder.push(f);
        blatt.appendChild(el('span.d5-recht-stueck', x.v ? el('span.d5-recht-sz', x.v) : null, f, x.n ? el('span.d5-recht-sz', x.n) : null));
      });
    } else {
      area = tastaturSchutz(el('textarea.d5-recht-input.d5-recht-heft', Object.assign({ rows: t.saetze.length > 1 ? '4' : '2', maxlength: '400', 'aria-label': 'Dein Text', 'data-feld': '0' }, OHNE_HILFE)));
      felder.push(area);
      blatt = el('div.d5-recht-heftbox', area);
    }
    const eigene = el('div.d5-recht-eigene', { hidden: true });
    felder.forEach((f, j) => {
      f.addEventListener('input', () => { begonnen = true; bad.delete(j); f.classList.remove('is-bad'); eigene.hidden = true; knopf(); });
      f.addEventListener('focus', () => { letztes = f; });
      if (f !== area) f.addEventListener('keydown', (e) => { if (e.key !== 'Enter') return; e.preventDefault(); e.stopPropagation(); const leer = felder.find((y) => !y.value.trim()); if (leer) leer.focus(); else go.click(); });
    });
    const keys = tasten(() => letztes || felder[0]);
    const go = button('.gy-go', 'Fertig', () => { if (locked || go.disabled) return; felder.forEach((f) => f.blur()); stopp(); api.submit(felder.map((f) => f.value)); }, { disabled: true, 'data-act': 'done' });
    const knopf = () => { go.disabled = locked || sicht || felder.some((f) => !f.value.trim()); };
    const namen = t.namen && t.namen.length ? el('div.gy-hint', 'So schreibt man: ' + t.namen.join(', ')) : null;

    function paint() {
      U.clear(oben);
      if (locked) { /* nach der Auflösung steht nur noch der richtige Text da */ }
      else if (ton) {
        t.saetze.forEach((s, i) => {
          const name = t.saetze.length > 1 ? `Satz ${i + 1}` : 'Anhören';
          oben.appendChild(el('div.d5-recht-reihe',
            button('.d5-recht-chip', [U.emoji('🔊'), el('span', name)], () => sage(s, 0.9), { 'data-act': 'hear', 'data-satz': String(i), 'aria-label': name + ' anhören' }),
            button('.d5-recht-chip', [U.emoji('🐢'), el('span', 'langsam')], () => sage(s, 0.65), { 'data-act': 'slow', 'data-satz': String(i), 'aria-label': name + ' langsam anhören' })));
        });
        oben.appendChild(button('.d5-recht-link', 'Ohne Ton üben', () => { stopp(); selbst = true; ton = false; sicht = true; paint(); }, { 'data-act': 'mute' }));
      } else if (sicht) {
        oben.appendChild(mal('.is-vorlage', t.saetze.join(' ')));
        oben.appendChild(button('.d5-recht-chip', 'Verdecken und schreiben', () => { sicht = false; paint(); (felder.find((f) => !f.value.trim()) || felder[0]).focus({ preventScroll: true }); }, { 'data-act': 'hide' }));
        if (selbst) oben.appendChild(button('.d5-recht-link', 'Mit Ton üben', () => { selbst = false; ton = true; sicht = false; paint(); }, { 'data-act': 'sound' }));
      } else oben.appendChild(button('.d5-recht-chip', 'Noch einmal ansehen', () => { sicht = true; paint(); }, { 'data-act': 'look' }));
      // solange die Vorlage zu sehen ist, ist das Heft zugeklappt
      blatt.hidden = !locked && sicht;
      keys.hidden = locked || sicht;
      if (sicht) eigene.hidden = true;
      felder.forEach((f) => { f.readOnly = locked; });
      knopf();
    }
    paint();
    // iPad und iPhone melden ihre Stimmen oft erst nach dem Laden: dann umschalten, solange noch nichts geschrieben ist
    const synth = window.speechSynthesis;
    const neueStimme = () => { if (!locked && !begonnen && !selbst && !ton && sicht && D.stimme()) { ton = true; sicht = false; paint(); } };
    if (synth && synth.addEventListener) { synth.addEventListener('voiceschanged', neueStimme); api.ctx.onCleanup(() => synth.removeEventListener('voiceschanged', neueStimme)); }
    api.ctx.onCleanup(stopp);

    return {
      view: el('div.d5-recht-diktat', oben, namen, blatt, eigene),
      el: el('div.d5-recht-schritte', keys, go),
      reset(res) {
        if (t.luecken) { res.wrong.forEach((j) => { bad.add(j); felder[j].classList.add('is-bad'); }); return; }
        // die eigenen Wörter noch einmal zeigen, falsche markiert
        U.clear(eigene);
        D.worte(res.given[0]).forEach((w, i) => { if (i) eigene.appendChild(document.createTextNode(' ')); eigene.appendChild(res.wrong.includes(i) ? el('mark.d5-recht-marke', w) : document.createTextNode(w)); });
        eigene.hidden = false;
      },
      lock(on) { locked = !!on; stopp(); paint(); },
      reveal() {
        const sol = D.types['d5-recht-diktat'].solution(t);
        eigene.hidden = true;
        felder.forEach((f, j) => { f.classList.remove('is-bad'); f.classList.add('is-right'); f.value = sol[j]; });
        if (area) { U.clear(blatt); blatt.appendChild(mal('.is-right', t.saetze.join(' '))); }
      },
      auto(given) {
        if (locked) return;
        const g = given === undefined ? D.types['d5-recht-diktat'].solution(t) : [].concat(given);
        if (sicht) { sicht = false; paint(); }
        felder.forEach((f, j) => { f.value = g[j]; f.dispatchEvent(new Event('input')); });
        go.click();
      },
    };
  });

  G.station({
    id: 'd5-recht',
    title: 'Rechtschreib-Detektiv 5',
    icon: '🕵️',
    grade: 5,
    area: 'deutsch5',
    parent: {
      skill: 'Rechtschreibung und Rechtschreibstrategien (Klasse 5)',
      goal: 'Fehler in Wörtern, Sätzen und Texten finden, die passende Strategie wählen (Ableiten, Verlängern, Artikelprobe) und richtig schreiben: Dehnung, Schärfung, s-Laute, Groß- und Kleinschreibung, gleich klingende Wörter, Silbentrennung und Diktat.',
      tip: 'Fragen Sie nach dem Grund für eine Schreibung, nicht nur nach dem richtigen Buchstaben. Kurze Diktate wirken am besten, wenn Ihr Kind danach selbst Wort für Wort prüft. Eine Stoppuhr gibt es hier nicht.',
    },
    card: {
      title: 'Rechtschreib-Detektiv',
      text: ['Hier findest du Fehler und verbesserst sie. Überlege zuerst, welche Strategie hilft: Ableiten, Verlängern oder Artikelprobe.',
        'Achte auf lange und kurze Vokale, auf s-Laute und auf groß und klein. Lies jeden Satz in Ruhe, es gibt keine Uhr.'],
      example: ['häufig, denn: der Haufen', 'der Berg, denn: die Berge', 'beim Klettern: das Klettern'],
    },
    skills: D.skills,
  });
})();
