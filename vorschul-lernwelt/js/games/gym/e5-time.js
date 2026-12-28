/* ==========================================================================
   Station „Time Machine 5“ (E5.3, Klasse 5): Oberfläche der eigenen Aufgabentypen, Verben-Album und Anmeldung beim Stationsrahmen.
   Daten: e5-time-daten.js, e5-time-saetze.js; Formen und Fehlererklärungen: e5-time-formen.js; Erzeuger und Prüflogik: e5-time-tasks.js
   (alle vorher laden). Aussehen: css/gym-e5-time.css (Klassen .e5-time-…).

     e5-time-wahl    Auswahl wie „choice“, darüber ein englischer Satz mit Lücke
     e5-time-teile   Verbform aus Teilen bauen, die Vorschau steht gleich im Satz
     e5-time-legen   Satz oder Wort aus Kärtchen legen, überzählige bleiben liegen
     e5-time-text    getippte Lücken im Satz, Gespräch, Text oder in der Tabelle; auch ein ganzer Satz
     e5-time-fehler  das falsche Verb antippen und verbessern
     e5-time-linie   Kärtchen auf die Zeitleiste oder in Körbe legen
     e5-time-paare   Paare zuordnen (Rahmentyp match)

   Englisch wird nur auf Antippen und nur mit einer englischen Gerätestimme gesprochen (LT.speech.sayEn). Ohne diese Stimme fehlt der Knopf,
   jede Aufgabe ist auch so lösbar. „Vorlesen“ im Rahmen liest die deutsche Aufgabenstellung (t.say).
   Verben-Album: ctx.track(Verb) → profile.items['e5-time'][Verb]; gesammelt nach dem ersten richtigen Lösen, Stern ab b ≥ 4.
   Eingabefelder: Autokorrektur, Vorschläge, Rechtschreibprüfung und automatische Großschreibung des Geräts sind abgeschaltet.
   ========================================================================== */
(function () {
  'use strict';
  const LT = window.LT;
  const U = LT.util;
  const el = U.el;
  const G = LT.gym;
  const T = G.e5time;
  const typo = T.typo;

  const button = (cls, content, on, attrs) => el('button' + cls, Object.assign({ type: 'button', on: { click: on } }, attrs || {}), content);
  const fertig = (on) => button('.gy-go', 'Fertig', on, { 'data-act': 'done', disabled: true });

  /* ======================= Sammelalbum ======================= */
  const gesammelt = () => { const p = LT.progress.profile; return (p && p.items && p.items['e5-time']) || {}; };
  function album() {
    const D = T.daten, it = gesammelt(), stufe = (v) => (it[v] && it[v].b >= 4 ? 2 : it[v] && it[v].b >= 2 ? 1 : 0);
    const n = D.album.filter((v) => stufe(v) > 0).length;
    const seite = el('div.e5-time-albumseite', { role: 'group', 'aria-label': 'Verben-Album' },
      ...D.album.map((v) => el('span.e5-time-sticker' + ['', '.is-da', '.is-stern'][stufe(v)], { 'aria-label': `${v}: ${['noch nicht gesammelt', 'gesammelt', 'sicher'][stufe(v)]}` }, stufe(v) === 2 ? v + ' ★' : v)));
    seite.hidden = true;
    const knopf = button('.gy-tool.e5-time-albumknopf', [U.emoji('📒'), el('span', `Verben-Album: ${n} von ${D.album.length}`)], () => { seite.hidden = !seite.hidden; knopf.setAttribute('aria-expanded', String(!seite.hidden)); }, { 'data-act': 'album', 'aria-expanded': 'false' });
    return el('div.e5-time-album', knopf, seite);
  }
  /** Meldet am Ende der Aufgabe jedes beteiligte unregelmäßige Verb: falsch, wenn es schon beim ersten Versuch falsch war. */
  function mitAlbum(w, t, api, verbVon) {
    const falsch = new Set(), reset = w.reset, lock = w.lock;
    const verben = (t.album || []).filter((v) => T.daten.verben[v] && T.daten.verben[v].album);
    w.reset = (res) => { (Array.isArray(res.wrong) ? res.wrong : []).forEach((x) => { const v = verbVon ? verbVon(x) : verben[0]; if (v) falsch.add(v); }); reset(res); };
    w.lock = (on) => { if (on) verben.forEach((v) => api.ctx.track(v, !falsch.has(v))); lock(on); };
    if (t.skill === 'e5-time-irregular') w.el = el('div.e5-time-seite', w.el, album());
    return w;
  }

  /* ======================= Englisch anzeigen und anhören ======================= */
  const HINWEIS = /(\((?:not \/ )?[a-z]+\))/;
  /** Englischer Text mit ___ (Lücke), [markiertem Teil] und Zeilen */
  function satz(text, cls) {
    const box = el('div.e5-time-satz' + (cls || '') + (text.length > 110 ? '.is-lang' : ''), { lang: 'en' });
    text.split('\n').forEach((zeile) => {
      const z = el('div.e5-time-zeile');
      zeile.split(/(\[[^\]]+\]|___)/).forEach((x) => {
        if (!x) return;
        if (x === '___') z.appendChild(el('span.e5-time-luecke', { role: 'img', 'aria-label': 'Lücke' }, '…'));
        else if (x[0] === '[') z.appendChild(el('mark.e5-time-mark', typo(x.slice(1, -1))));
        else z.appendChild(document.createTextNode(typo(x)));
      });
      box.appendChild(z);
    });
    return box;
  }
  const rein = (s) => s.replace(/\((?:not \/ )?[a-z]+\)/g, ' ').replace(/___|\[\[\d+\]\]/g, ' … ').replace(/[[\]–“”]/g, ' ').replace(/→/g, ',').replace(/\n/g, '. ').replace(/([.!?:,])\s*\.\s/g, '$1 ').replace(/\s+/g, ' ').trim();
  /** Knopf nur mit englischer Stimme; eine Lücke wird als Pause gelesen, nach der Auflösung der ganze Satz. */
  function hoeren(getText) {
    if (!LT.speech.hasEnglish || !LT.speech.hasEnglish()) return null;
    return button('.gy-tool.e5-time-hoeren', [U.emoji('🔊'), el('span', 'Englisch anhören')], () => LT.speech.sayEn(rein(getText())), { 'data-act': 'en' });
  }
  const vokabeln = (t) => (t.wort ? el('div.e5-time-wort', t.wort.replace(/ · /g, '  ·  ')) : null);
  const ansicht = (...k) => el('div.e5-time-view', ...k.filter(Boolean));

  /* ======================= Eingabefelder (Bildschirmtastatur) ======================= */
  const OHNE_HILFE = { autocomplete: 'off', autocorrect: 'off', autocapitalize: 'off', spellcheck: 'false', writingsuggestions: 'false', 'data-gramm': 'false', lang: 'en' };
  /**
   * Bildschirmtastatur (iPhone, iPad): Sie verkleinert nur window.visualViewport, nicht die Seite. Das Feld kann also dahinter liegen.
   * Darum bekommt die Aufgabe bei offener Tastatur Platz nach unten und wird gerade so weit gescrollt, dass das Feld sichtbar ist.
   */
  function sichtbar(f) {
    const vv = window.visualViewport, rolle = f.isConnected && f.closest('.stage');
    if (!vv || !rolle || document.activeElement !== f) return;
    const hoch = Math.max(0, document.documentElement.clientHeight - vv.height * (vv.scale || 1)), wrap = f.closest('.gy-wrap') || rolle;
    if (hoch < 120) return; // keine Bildschirmtastatur
    wrap.style.paddingBottom = Math.round(hoch) + 'px';
    const oben = Math.max(rolle.getBoundingClientRect().top, vv.offsetTop) + 8, unten = vv.offsetTop + vv.height - 8, r = f.getBoundingClientRect();
    if (r.bottom > unten) rolle.scrollTop += Math.min(r.bottom - unten + 60, r.top - oben);
    else if (r.top < oben) rolle.scrollTop -= oben - r.top;
  }
  function feld(cls, attrs) {
    const f = el((attrs.rows ? 'textarea' : 'input') + '.e5-time-input' + cls, Object.assign(attrs.rows ? {} : { type: 'text' }, { maxlength: '40', enterkeyhint: 'done' }, OHNE_HILFE, attrs));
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
      zu = setTimeout(() => { if (wrap && !(document.activeElement && document.activeElement.classList.contains('e5-time-input'))) wrap.style.paddingBottom = ''; }, 400);
    });
    return f;
  }
  /** Taste für den Apostroph (liegt auf iPhone und iPad auf der zweiten Tastaturseite); schreibt in das zuletzt benutzte Feld */
  function apostroph(ziel) {
    const b = button('.e5-time-key', '’', () => {
      const f = ziel();
      if (!f || f.disabled || f.readOnly) return;
      const a = f.selectionStart == null ? f.value.length : f.selectionStart, z = f.selectionEnd == null ? a : f.selectionEnd;
      f.value = f.value.slice(0, a) + '’' + f.value.slice(z);
      f.focus({ preventScroll: true });
      f.setSelectionRange(a + 1, a + 1);
      f.dispatchEvent(new Event('input'));
    }, { 'data-key': 'apostroph', 'aria-label': 'Apostroph einfügen' });
    b.addEventListener('pointerdown', (e) => e.preventDefault()); // das Feld behält den Fokus, die Tastatur bleibt offen
    return b;
  }

  const type = (name, widget) => G.type(name, Object.assign({}, T.types[name], { widget })); // widget zuletzt: Die Prüflogik von choice und match bringt ein eigenes mit

  /* ======================= Auswahl mit Satz ======================= */
  type('e5-time-wahl', (t, api) => {
    const w = G.types.choice.widget(Object.assign({}, t, { options: t.options.map((v) => ({ v, text: typo(v) })) }), api);
    let fertig_ = false;
    const lock = w.lock, box = satz(t.satz, t.satz.length < 34 ? '.is-kurz' : '');
    w.lock = (on) => {
      lock(on);
      if (!on || fertig_) return;
      fertig_ = true;
      const l = box.querySelector('.e5-time-luecke'); // richtig gelöst oder aufgelöst: Der Satz steht jetzt ganz da
      if (l) l.replaceWith(el('span.e5-time-stueck.is-right', typo(t.a)));
    };
    w.view = ansicht(box, vokabeln(t), hoeren(() => t.satz.replace('___', fertig_ ? t.a : '___')));
    return mitAlbum(w, t, api);
  });

  /* ======================= Form bauen ======================= */
  type('e5-time-teile', (t, api) => {
    const got = t.slots.map(() => null), bad = new Set();
    let locked = false, solved = false;
    const vorschau = el('div.e5-time-satz.e5-time-vorschau', { 'aria-live': 'polite', lang: 'en' });
    const reihen = el('div.e5-time-reihen');
    const zeig = (i, o) => (o === '–' ? 'ohne' : (t.slots[i].label === 'Endung' ? '-' : '') + typo(o));
    const bs = t.slots.map((s, i) => {
      const opts = el('div.e5-time-opts', { role: 'group', 'aria-label': s.label }), m = new Map();
      s.opts.forEach((o) => {
        const b = button('.gy-chipbtn.e5-time-teil', zeig(i, o), () => { if (locked) return; got[i] = o; bad.delete(i); paint(); }, { 'data-slot': String(i), 'data-o': o });
        m.set(o, b);
        opts.appendChild(b);
      });
      reihen.appendChild(el('div.e5-time-reihe', el('div.e5-time-label', s.label), opts));
      return m;
    });
    const go = fertig(() => { if (!locked && got.every((x) => x !== null)) api.submit(got.slice()); });
    function paint() {
      U.clear(vorschau);
      const [vor, nach] = t.satz.split('___');
      vorschau.appendChild(document.createTextNode(typo(vor)));
      const form = el('span.e5-time-form');
      t.bau.split(/(\{\d\})/).forEach((x) => {
        const m = /^\{(\d)\}$/.exec(x);
        if (!m) { if (x) form.appendChild(document.createTextNode(x)); return; }
        const i = Number(m[1]), g = got[i];
        if (g === '–') return;
        form.appendChild(el('span.e5-time-stueck' + (g === null ? '.is-offen' : '') + (bad.has(i) ? '.is-bad' : '') + (solved ? '.is-right' : ''), g === null ? '…' : typo(g)));
      });
      vorschau.appendChild(form);
      vorschau.appendChild(document.createTextNode(typo(nach)));
      bs.forEach((map, i) => map.forEach((b, o) => { b.classList.toggle('is-sel', got[i] === o); b.setAttribute('aria-pressed', got[i] === o ? 'true' : 'false'); b.disabled = locked; }));
      go.disabled = locked || got.some((x) => x === null);
    }
    paint();
    return {
      view: ansicht(t.vorher ? satz(t.vorher, '.e5-time-vorher') : null, vorschau, vokabeln(t), hoeren(() => t.satz.replace('___', locked ? T.zusammen(t, got) : '___'))),
      el: el('div.e5-time-seite', reihen, go),
      reset(res) { res.wrong.forEach((i) => { got[i] = null; bad.add(i); }); paint(); },
      lock(on) { locked = !!on; paint(); },
      reveal() { t.a.forEach((x, i) => { got[i] = x; }); bad.clear(); solved = true; paint(); reihen.hidden = true; },
      auto(given) { if (locked) return; (given === undefined ? t.a : given).forEach((o, i) => { const b = bs[i].get(o); if (b) b.click(); }); go.click(); },
    };
  });

  /* ======================= Satz oder Wort legen ======================= */
  type('e5-time-legen', (t, api) => {
    const got = t.a.map(() => null), bad = new Set();
    let locked = false, solved = false;
    const zeig = (v) => typo(t.tiles.find((x) => x.v === v).text);
    const linie = el('div.e5-time-legelinie' + (t.buchstaben ? '.is-buchstaben' : ''), { role: 'group', 'aria-label': t.buchstaben ? 'Dein Wort' : 'Dein Satz', lang: 'en' });
    const plaetze = got.map((_, i) => { const b = button('.e5-time-platz', '', () => { if (locked || got[i] == null) return; got[i] = null; bad.delete(i); paint(); }, { 'data-platz': String(i) }); linie.appendChild(b); return b; });
    if (t.nach) linie.appendChild(el('span.e5-time-nach', typo(t.nach.trim())));
    const vorrat = el('div.gy-tiles.e5-time-vorrat', { role: 'group', 'aria-label': 'Kärtchen', lang: 'en' });
    const kb = new Map();
    t.tiles.forEach((x) => { const b = button('.gy-tile.e5-time-karte', typo(x.text), () => { const i = got.indexOf(null); if (locked || i < 0 || got.includes(x.v)) return; got[i] = x.v; bad.delete(i); paint(); }, { 'data-t': x.v }); kb.set(x.v, b); vorrat.appendChild(b); });
    const go = fertig(() => { if (!locked && !got.includes(null)) api.submit(got.slice()); });
    function paint() {
      plaetze.forEach((b, i) => {
        const v = got[i], text = v == null ? '' : zeig(v);
        b.textContent = v == null ? '…' : i === 0 && !t.buchstaben ? text[0].toLocaleUpperCase('en') + text.slice(1) : text;
        b.classList.toggle('is-filled', v != null); b.classList.toggle('is-bad', bad.has(i)); b.classList.toggle('is-right', solved);
        b.setAttribute('aria-label', v == null ? `Platz ${i + 1}, leer` : `Platz ${i + 1}: ${text}, wegnehmen`);
        b.disabled = locked;
      });
      kb.forEach((b, v) => { b.classList.toggle('is-used', got.includes(v)); b.disabled = locked || got.includes(v); });
      go.disabled = locked || got.includes(null);
    }
    paint();
    const w = {
      view: ansicht(t.satz ? satz(t.satz, t.buchstaben ? '.is-kurz' : '') : null, linie, vokabeln(t), hoeren(() => (locked ? T.legSatz(t, T.legText(t, got)) : t.satz ? t.satz.replace(/→.*/, '') : t.tiles.map((x) => x.text).join(', ')))),
      el: el('div.e5-time-seite', vorrat, go),
      reset(res) { res.wrong.forEach((i) => { got[i] = null; bad.add(i); }); paint(); },
      lock(on) { locked = !!on; paint(); },
      reveal() { t.a.forEach((v, i) => { got[i] = v; }); bad.clear(); solved = true; paint(); vorrat.hidden = true; },
      auto(given) { if (locked) return; got.fill(null); bad.clear(); paint(); (given === undefined ? t.a : given).forEach((v) => kb.get(v).click()); go.click(); },
    };
    return mitAlbum(w, t, api);
  });

  /* ======================= Lücken tippen ======================= */
  type('e5-time-text', (t, api) => {
    const bad = new Set(), ganz = t.text === '[[0]]';
    let locked = false, solved = false, zuletzt = null;
    const felder = t.gaps.map((g, i) => {
      const f = feld(ganz ? '.is-satz' : '', Object.assign({ 'data-gap': String(i), 'aria-label': ganz ? 'Dein Satz' : `Lücke ${i + 1}` }, ganz ? { rows: '2', maxlength: '120' } : {}));
      f.addEventListener('focus', () => { zuletzt = f; });
      f.addEventListener('input', () => { bad.delete(i); paint(); });
      f.addEventListener('keydown', (e) => {
        if (e.key !== 'Enter' || e.isComposing) return;
        e.preventDefault();
        const offen = felder.find((x) => !x.value.trim());
        if (offen) offen.focus({ preventScroll: true }); else { f.blur(); go.click(); }
      });
      return f;
    });
    zuletzt = felder[0];
    const box = el('div.e5-time-text' + (ganz ? '.is-ganz' : t.tabelle ? '.is-tabelle' : ''), { lang: 'en' });
    t.text.split('\n').forEach((zeile) => {
      const z = el(zeile.startsWith('– ') ? 'div.e5-time-zeile.is-rede' : 'div.e5-time-zeile');
      const st = zeile.split(/(\[\[\d+\]\](?: \((?:not \/ )?[a-z]+\))?)/);
      st.forEach((x) => {
        const m = /^\[\[(\d+)\]\](?: (\(.*\)))?$/.exec(x);
        if (!m) { if (x) z.appendChild(t.tabelle && x.trim() !== '→' ? el('span.e5-time-zelle', typo(x.replace('→', '').trim())) : t.tabelle ? el('span.e5-time-pfeil', { 'aria-hidden': 'true' }, '→') : document.createTextNode(typo(x))); return; }
        z.appendChild(el('span.e5-time-gap', felder[Number(m[1])], m[2] ? el('span.e5-time-hinweis', m[2]) : null));
      });
      if (t.tabelle && !z.querySelector('.e5-time-pfeil')) z.insertBefore(el('span.e5-time-pfeil', { 'aria-hidden': 'true' }, '→'), z.children[1]);
      box.appendChild(z);
    });
    const go = fertig(() => { if (!locked && felder.every((f) => f.value.trim())) api.submit(felder.map((f) => f.value.trim())); });
    // Taste nur, wo ein Apostroph vorkommen kann (nicht bei went, spoke, played)
    const taste = apostroph(() => zuletzt), mitTaste = t.gaps.some((g) => g.saetze || (g.z && (g.z.neg || g.z.teil || g.z.z !== 'past')));
    function paint() {
      felder.forEach((f, i) => { f.classList.toggle('is-bad', bad.has(i)); f.classList.toggle('is-right', solved); f.disabled = locked; });
      taste.disabled = locked;
      go.disabled = locked || !felder.every((f) => f.value.trim());
    }
    paint();
    const voll = () => (ganz ? felder[0].value : t.text.replace(/\[\[(\d+)\]\]/g, (m, i) => (locked ? felder[Number(i)].value : m)));
    const w = {
      view: ansicht(t.titel ? el('div.e5-time-titel', { lang: 'en' }, t.titel) : null, t.satz ? satz(t.satz) : null, box, vokabeln(t), hoeren(() => (ganz && !locked ? t.satz : voll()))),
      el: el('div.e5-time-seite', el('div.e5-time-tasten', mitTaste ? taste : null, go)),
      reset(res) { res.wrong.forEach((i) => bad.add(i)); paint(); },
      lock(on) { locked = !!on; if (on) felder.forEach((f) => f.blur()); paint(); },
      reveal() { felder.forEach((g, i) => { felder[i].value = typo(T.loesGross(t, i)); }); bad.clear(); solved = true; paint(); },
      auto(given) { if (locked) return; (given === undefined ? t.gaps.map(T.loes) : given).forEach((x, i) => { felder[i].value = x; felder[i].dispatchEvent(new Event('input')); }); go.click(); },
    };
    return mitAlbum(w, t, api, (i) => (t.gaps[i].z ? t.gaps[i].z.v : t.gaps[i].v));
  });

  /* ======================= Fehler finden ======================= */
  type('e5-time-fehler', (t, api) => {
    const alle = T.chips(t);
    let sel = null, locked = false, solved = false, bad = null;
    const bs = [];
    const flaeche = el('div.e5-time-chips', { role: 'group', 'aria-label': 'Wörter', lang: 'en' });
    t.saetze.forEach((s) => {
      const z = el('div.e5-time-chipzeile');
      s.forEach((c) => {
        const i = bs.length, b = button('.e5-time-chip', typo(c.w), () => { if (locked) return; if (sel !== i) { sel = i; bad = null; f.value = ''; } paint(); f.focus({ preventScroll: true }); }, { 'data-i': String(i) });
        bs.push(b);
        z.appendChild(c.p ? el('span.e5-time-mitzeichen', b, el('span.e5-time-zeichen', c.p)) : b);
      });
      flaeche.appendChild(z);
    });
    const frage = el('label.e5-time-label', { for: 'e5-time-besser' });
    const f = feld('.is-besser', { id: 'e5-time-besser' });
    f.addEventListener('input', () => { bad = null; paint(); });
    f.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); if (f.value.trim()) { f.blur(); go.click(); } } });
    const taste = apostroph(() => f);
    const go = fertig(() => { if (!locked && sel !== null && f.value.trim()) api.submit({ i: String(sel), w: f.value.trim() }); });
    const eingabe = el('div.e5-time-besser', frage, el('div.e5-time-tasten', f, taste));
    function paint() {
      bs.forEach((b, i) => { b.classList.toggle('is-sel', sel === i && !solved); b.classList.toggle('is-bad', bad === i); b.classList.toggle('is-right', solved && sel === i); b.setAttribute('aria-pressed', sel === i ? 'true' : 'false'); b.disabled = locked; });
      frage.textContent = sel === null ? 'Tippe zuerst das falsche Verb an.' : `Schreibe statt „${typo(alle[sel].w)}“:`;
      f.disabled = taste.disabled = locked || sel === null;
      f.classList.toggle('is-bad', bad !== null && bad === sel);
      go.disabled = locked || sel === null || !f.value.trim();
    }
    paint();
    const text = () => t.saetze.map((s) => s.map((c) => (locked && sel === alle.indexOf(c) ? f.value : c.w) + c.p).join(' ')).join('\n');
    return {
      view: ansicht(flaeche, vokabeln(t), hoeren(text)),
      el: el('div.e5-time-seite', eingabe, go),
      reset(res) { if (res.wrong[0] === 'stelle') { bs[sel].classList.add('is-bad'); bad = sel; sel = null; f.value = ''; } else bad = sel; paint(); },
      lock(on) { locked = !!on; if (on) f.blur(); paint(); },
      reveal() { sel = Number(t.a.i); bad = null; solved = true; f.value = typo(t.a.w); bs[sel].textContent = typo(alle[sel].w[0] === alle[sel].w[0].toLocaleUpperCase('en') ? t.a.w[0].toLocaleUpperCase('en') + t.a.w.slice(1) : t.a.w); paint(); eingabe.hidden = true; },
      auto(given) { if (locked) return; const g = given === undefined ? t.a : given; bs[Number(g.i)].click(); f.value = g.w; f.dispatchEvent(new Event('input')); go.click(); },
    };
  });

  /* ======================= Zeitleiste und Körbe ======================= */
  /* Zeitpfeil mit „jetzt“ in der Mitte; Punkte: vorbei links davon, gerade jetzt darauf, immer wieder überall */
  const PUNKTE = { past: [[44, 7]], jetzt: [[100, 8]], oft: [[24, 5], [50, 5], [75, 5], [100, 5], [125, 5], [150, 5], [174, 5]] };
  const pfeil = (z) => `<svg viewBox="0 0 200 34" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><path d="M6 17 H190 M182 9 L192 17 L182 25" fill="none" stroke="#5c6080" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><path d="M100 4 V30" stroke="#5c6080" stroke-width="2" stroke-dasharray="4 3"/>${PUNKTE[z].map(([x, r]) => `<circle cx="${x}" cy="17" r="${r}" fill="#e07a1f" stroke="#fff" stroke-width="1.5"/>`).join('')}</svg>`;
  type('e5-time-linie', (t, api) => {
    const got = {}, bad = new Set();
    let cur = t.karten[0].v, locked = false, solved = false;
    const text = (v) => typo(t.karten.find((x) => x.v === v).text);
    const lang = t.karten.some((x) => x.text.length > 22), rest = el('div.e5-time-rest', { 'aria-live': 'polite' });
    const pool = el('div.gy-tiles.e5-time-pool' + (lang ? '.is-lang' : ''), { role: 'group', 'aria-label': 'Kärtchen', lang: 'en' }), pb = new Map();
    t.karten.forEach((x) => { const b = button('.gy-chipbtn.e5-time-karte', typo(x.text), () => { if (locked) return; cur = x.v; paint(); }, { 'data-w': x.v }); pb.set(x.v, b); pool.appendChild(b); });
    const zonen = el('div.e5-time-zonen.is-' + t.art + (lang ? '.is-lang' : ''), { role: 'group', 'aria-label': t.art === 'linie' ? 'Zeitleiste' : 'Körbe' });
    const lege = (z) => {
      if (locked || cur == null) return;
      got[cur] = z; bad.delete(cur);
      const i = t.karten.findIndex((x) => x.v === cur), offen = (x) => got[x.v] == null, next = t.karten.slice(i + 1).find(offen) || t.karten.find(offen);
      cur = next ? next.v : null;
      paint();
    };
    const zb = t.zonen.map((z) => {
      const kopf = button('.e5-time-kopf', [el('b', z.text), z.unter ? el('small', z.unter) : null], () => lege(z.v), { 'data-zone': z.v });
      if (t.art === 'linie') { const p = el('span.e5-time-pfeilbild'); p.innerHTML = pfeil(z.v); kopf.insertBefore(p, kopf.firstChild); }
      const inhalt = el('div.e5-time-inhalt', { lang: 'en' });
      const box = el('div.e5-time-zone.is-' + z.v, { on: { click: (e) => { if (e.target === box || e.target === inhalt) lege(z.v); } } }, kopf, inhalt);
      zonen.appendChild(box);
      return { z, kopf, inhalt };
    });
    const go = fertig(() => { if (!locked && t.karten.every((x) => got[x.v] != null)) api.submit(Object.assign({}, got)); });
    function paint() {
      pb.forEach((b, v) => { b.classList.toggle('is-weg', got[v] != null); b.classList.toggle('is-cur', v === cur && !locked); b.classList.toggle('is-bad', bad.has(v)); b.setAttribute('aria-pressed', v === cur ? 'true' : 'false'); b.disabled = locked || got[v] != null; });
      zb.forEach(({ z, kopf, inhalt }) => {
        U.clear(inhalt);
        t.karten.filter((x) => got[x.v] === z.v).forEach((x) => inhalt.appendChild(button('.e5-time-drin' + (solved ? '.is-right' : ''), typo(x.text), () => { if (locked) return; delete got[x.v]; cur = x.v; paint(); }, { 'data-drin': x.v, disabled: locked, 'aria-label': `${typo(x.text)}, wieder herausnehmen` })));
        kopf.disabled = locked || cur == null;
        kopf.setAttribute('aria-label', cur == null ? z.text : `„${text(cur)}“ zu „${z.text}“ legen`);
      });
      go.disabled = locked || !t.karten.every((x) => got[x.v] != null);
      const n = t.karten.filter((x) => got[x.v] == null).length;
      pool.hidden = solved || !n;
      rest.textContent = n > 1 ? `Danach noch ${n - 1} ${n === 2 ? 'Satz' : 'Sätze'}.` : '';
      rest.hidden = locked || n < 2;
    }
    paint();
    const w = {
      view: ansicht(pool, lang ? rest : null, vokabeln(t), hoeren(() => (cur != null ? text(cur) : t.karten.map((x) => x.text).join('\n')))),
      el: el('div.e5-time-seite', zonen, go),
      reset(res) { res.wrong.forEach((v) => { delete got[v]; bad.add(v); }); cur = (t.karten.find((x) => got[x.v] == null) || {}).v; paint(); },
      lock(on) { locked = !!on; paint(); },
      reveal() { t.karten.forEach((x) => { got[x.v] = t.a[x.v]; }); bad.clear(); cur = null; solved = true; paint(); },
      auto(given) {
        if (locked) return;
        const g = given === undefined ? t.a : given;
        Object.keys(got).forEach((v) => delete got[v]); bad.clear(); cur = t.karten[0].v; paint();
        t.karten.forEach((x) => { pb.get(x.v).click(); zb.find((y) => y.z.v === g[x.v]).kopf.click(); });
        go.click();
      },
    };
    return mitAlbum(w, t, api, (v) => v);
  });

  /* ======================= Paare ======================= */
  type('e5-time-paare', (t, api) => {
    const w = G.types.match.widget(t, api);
    w.view = ansicht(w.view, hoeren(() => t.left.map((x) => x.v).join(', ')));
    return mitAlbum(w, t, api, (v) => v);
  });

  /* ======================= Station ======================= */
  G.station({
    id: 'e5-time',
    title: 'Time Machine 5',
    icon: '🕰️',
    grade: 5,
    area: 'englisch5',
    parent: {
      skill: 'Zeitformen im Englischen (Klasse 5): simple present, present progressive, simple past',
      goal: 'Das simple present mit -s, do und does, das present progressive mit seinen Schreibregeln und das simple past regelmäßiger und unregelmäßiger Verben bilden, verneinen und erfragen; am Signalwort oder an der Frage erkennen, welche Zeit passt.',
      tip: 'Fragen Sie vor der Form nach der Zeit: „Passiert das immer wieder, gerade jetzt, oder ist es vorbei?“ Bei unregelmäßigen Verben hilft es, täglich fünf laut zu wiederholen: go, went, gone. Das Verben-Album zeigt, welche schon sitzen.',
    },
    card: {
      title: 'Die Zeitmaschine',
      text: ['Im Englischen zeigt das Verb, wann etwas passiert: immer wieder, gerade jetzt, oder es ist schon vorbei.', 'Suche zuerst das Signalwort. Dann denke an die Person. Zum Schluss prüfst du die Schreibung.'],
      pic: T.tafel('Drei Zeiten', [['every day', 'she plays'], ['right now', 'she is playing'], ['yesterday', 'she played']]),
    },
    skills: T.skills,
  });
})();
