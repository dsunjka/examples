/* ==========================================================================
   Station „Grammar Workshop“ (E5.2, Klasse 5): Oberfläche der sechs eigenen Aufgabentypen und Anmeldung beim Stationsrahmen.
   Vorher laden: _rahmen.js, e5-grammar-daten.js, -daten2.js, -kern.js, -tasks.js, -tasks2.js. Aussehen: css/gym-e5-grammar.css (Klassen .e5-grammar-…).

     e5-grammar-wahl     Auswahl, darüber ein englischer Satz mit Lücke oder markierter Stelle
     e5-grammar-bauen    Satz aus Bausteinen bauen: Antippen legt einen Baustein an, Antippen im Satz nimmt ihn wieder weg
     e5-grammar-tippen   ganzen Satz schreiben
     e5-grammar-luecken  Lücken im Satz ausfüllen
     e5-grammar-fehler   falsches Wort antippen und verbessern (oder nur antippen, wenn es zu viel ist)
     e5-grammar-stelle   Stelle für ein Wort im Satz antippen

   Der Knopf „Vorlesen“ des Rahmens liest nur die deutsche Frage. Englisch gibt es über den eigenen Knopf „Anhören“, nur auf Antippen, nur mit
   englischer Gerätestimme (LT.speech.sayEn) und nur für richtige, vollständige Sätze. Ohne englische Stimme fehlt der Knopf.
   ========================================================================== */
(function () {
  'use strict';
  const LT = window.LT;
  const U = LT.util;
  const el = U.el;
  const G = LT.gym;
  const E = G.e5grammar;

  const button = (cls, content, on, attrs) => el('button' + cls, Object.assign({ type: 'button', on: { click: on } }, attrs || {}), content);
  const schoen = (s) => String(s).replace(/'/g, '’');
  const EIN = { autocomplete: 'off', autocorrect: 'off', autocapitalize: 'none', spellcheck: 'false', lang: 'en', enterkeyhint: 'done' };

  /** Englischer Text mit [markierter Stelle] und ___ (Lücke) */
  function englisch(text, cls) {
    const box = el('div.e5-grammar-satz' + (cls || '') + (text.length > 90 ? '.is-lang' : ''), { lang: 'en' });
    schoen(text).split(/(\[[^\]]+\]|___)/).forEach((x) => {
      if (!x) return;
      if (x === '___') box.appendChild(el('span.e5-grammar-luecke', { role: 'img', 'aria-label': 'Lücke' }, '…'));
      else if (x[0] === '[') box.appendChild(el('mark.e5-grammar-mark', x.slice(1, -1)));
      else box.appendChild(document.createTextNode(x));
    });
    return box;
  }
  const hoeren = (text) => button('.gy-tool.e5-grammar-hoeren', [U.emoji('▶️'), el('span', 'Anhören')], () => LT.speech.sayEn(text.replace(/ – /g, ' ')), { 'data-act': 'en' });
  const kannHoeren = () => !!(LT.speech && LT.speech.hasEnglish && LT.speech.hasEnglish());

  /** Alles über der Antwort: Bild, deutscher Satz, englischer Ausgangssatz, Satz mit Lücke, Zusatzwort */
  function kopf(t, mitte) {
    const box = el('div.e5-grammar-view');
    if (t.bild) { const b = el('div.e5-grammar-bild'); b.innerHTML = t.bild; box.appendChild(b); }
    if (t.de) box.appendChild(el('div.e5-grammar-de', el('span.e5-grammar-label', 'Auf Deutsch: '), ...t.de.split(/(\[[^\]]+\])/).filter(Boolean).map((x) => (x[0] === '[' ? el('mark.e5-grammar-mark', x.slice(1, -1)) : x))));
    if (t.oben) box.appendChild(englisch(t.oben, '.is-oben'));
    if (t.satz) box.appendChild(englisch(t.satz, t.satz.length < 34 ? '.is-kurz' : ''));
    if (t.antwort) box.appendChild(el('div.e5-grammar-antwort', { lang: 'en' }, '– ' + schoen(t.antwort)));
    if (t.bezug) box.appendChild(el('div.e5-grammar-de', el('span.e5-grammar-label', 'Es geht um: '), el('mark.e5-grammar-mark', { lang: 'en' }, schoen(t.bezug))));
    if (t.neu) box.appendChild(el('div.e5-grammar-neu', el('span.e5-grammar-label', 'Benutze: '), el('b', { lang: 'en' }, schoen(t.neu))));
    if (mitte) box.appendChild(mitte);
    const ton = el('div.e5-grammar-ton');
    if (kannHoeren() && t.en) ton.appendChild(hoeren(t.en));
    box.appendChild(ton);
    ton.hidden = !ton.children.length;
    /** nach der Auflösung: den richtigen Satz anhören */
    box.fertig = () => { if (!kannHoeren() || !t.enL) return; U.clear(ton); ton.appendChild(hoeren(t.enL)); ton.hidden = false; };
    return box;
  }
  const type = (name, widget) => G.type('e5-grammar-' + name, Object.assign({}, E.types[name], { widget }));

  /* ======================= Auswahl ======================= */
  type('wahl', (t, api) => {
    const w = G.types.choice.widget(Object.assign({}, t, { options: t.options.map((o) => Object.assign({}, o, { text: schoen(o.text) })) }), api), view = kopf(t), reveal = w.reveal;
    w.view = view;
    w.el.classList.add('e5-grammar-wahl');
    w.reveal = () => { reveal(); view.fertig(); };
    return w;
  });

  /* ======================= Bausteine ======================= */
  type('bauen', (t, api) => {
    const got = [], n = t.a.length;
    let gut = 0, geprueft = false, locked = false, solved = false;
    const zeile = el('div.e5-grammar-zeile', { lang: 'en', role: 'group', 'aria-label': 'Dein Satz' });
    const zahl = el('div.e5-grammar-label.e5-grammar-zahl', { 'aria-live': 'polite' });
    const pool = el('div.e5-grammar-pool', { lang: 'en', role: 'group', 'aria-label': 'Bausteine' });
    const bs = t.steine.map((s, i) => { const b = button('.e5-grammar-stein', schoen(s), () => { if (locked || got.includes(i) || got.length >= n) return; got.push(i); paint(); }, { 'data-i': String(i) }); pool.appendChild(b); return b; });
    const go = button('.gy-go', 'Fertig', () => { if (!locked && got.length === n) api.submit(got.map(String)); }, { 'data-act': 'done' });
    function paint() {
      U.clear(zeile);
      got.forEach((i, k) => {
        const s = schoen(t.steine[i]);
        zeile.appendChild(button('.e5-grammar-stein.is-drin' + (solved ? '.is-right' : geprueft && k < gut ? '.is-gut' : ''), k ? s : E.cap(s), () => { if (locked) return; got.splice(k, 1); gut = Math.min(gut, k); paint(); }, { 'data-k': String(k), disabled: locked, 'aria-label': `${s} wieder wegnehmen` }));
      });
      if (got.length < n) zeile.appendChild(el('span.e5-grammar-platz', { 'aria-hidden': 'true' }, '…'));
      zeile.appendChild(el('span.e5-grammar-ende', { 'aria-hidden': 'true' }, t.ende || '.'));
      const offen = n - got.length;
      zahl.textContent = solved ? '' : offen ? `Noch ${offen} ${offen === 1 ? 'Baustein' : 'Bausteine'}` : 'Tippe auf „Fertig“ oder nimm Bausteine wieder weg.';
      bs.forEach((b, i) => { b.classList.toggle('is-weg', got.includes(i)); b.disabled = locked || got.includes(i) || got.length >= n; });
      go.disabled = locked || got.length !== n;
    }
    const view = kopf(t, el('div.e5-grammar-bau', zeile, zahl));
    paint();
    return {
      view,
      el: el('div.e5-grammar-seite', pool, go),
      reset(res) { geprueft = true; gut = res.wrong.length ? Number(res.wrong[0]) : got.length; got.length = Math.min(gut, got.length); paint(); },
      lock(on) { locked = !!on; if (on && !solved && E.types.bauen.check(t, got).ok) solved = true; paint(); },
      reveal() { got.length = 0; t.a.forEach((i) => got.push(i)); solved = true; paint(); pool.hidden = true; view.fertig(); },
      auto(given) { if (locked) return; got.length = 0; paint(); (given === undefined ? t.a : given).forEach((i) => bs[Number(i)].click()); go.click(); },
    };
  });

  /* ======================= Satz schreiben ======================= */
  const beiEnter = (f) => (e) => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); f(); } };
  type('tippen', (t, api) => {
    let locked = false;
    const feld = el('textarea.e5-grammar-feld.e5-grammar-gross', Object.assign({ rows: '2', 'aria-label': 'Dein englischer Satz', placeholder: 'Schreibe hier …' }, EIN));
    const abgeben = () => { if (!locked && feld.value.trim()) { feld.blur(); api.submit(feld.value); } };
    const go = button('.gy-go', 'Fertig', abgeben, { 'data-act': 'done' });
    const paint = () => { go.disabled = locked || !feld.value.trim(); feld.readOnly = locked; };
    feld.addEventListener('input', () => { feld.classList.remove('is-bad'); paint(); });
    feld.addEventListener('keydown', beiEnter(abgeben));
    const view = kopf(t);
    paint();
    return {
      view,
      el: el('div.e5-grammar-seite', feld, go),
      reset() { feld.classList.add('is-bad'); paint(); },
      lock(on) { locked = !!on; paint(); },
      reveal() { feld.value = schoen(t.loesung); feld.classList.remove('is-bad'); feld.classList.add('is-right'); view.fertig(); },
      auto(given) { if (locked) return; feld.value = given === undefined ? t.loesung : given; paint(); go.click(); },
    };
  });

  /* ======================= Lücken ======================= */
  type('luecken', (t, api) => {
    let locked = false;
    const felder = [];
    const box = el('div.e5-grammar-satz.e5-grammar-text', { lang: 'en' });
    schoen(t.text).split(/(\[\[\d\]\]|\[[^\]]+\])/).forEach((x) => {
      if (!x) return;
      const m = /^\[\[(\d)\]\]$/.exec(x);
      if (!m) { box.appendChild(x[0] === '[' ? el('mark.e5-grammar-mark', x.slice(1, -1)) : document.createTextNode(x)); return; }
      const i = Number(m[1]), g = t.gaps[i], weit = Math.max(...g.a.map((a) => a.length)) > 9;
      const f = el('input.e5-grammar-feld' + (weit ? '.is-weit' : ''), Object.assign({ type: 'text', 'data-gap': String(i), 'aria-label': `Lücke ${i + 1}` + (g.hint ? ': ' + g.hint : '') }, EIN));
      felder[i] = f;
      box.appendChild(el('span.e5-grammar-gap', f, g.hint ? el('span.e5-grammar-hint', `(${schoen(g.hint)})`) : null));
    });
    const abgeben = () => { if (!locked && felder.every((f) => f.value.trim())) { felder.forEach((f) => f.blur()); api.submit(felder.map((f) => f.value)); } };
    const go = button('.gy-go', 'Fertig', abgeben, { 'data-act': 'done' });
    const paint = () => { go.disabled = locked || felder.some((f) => !f.value.trim()); felder.forEach((f) => { f.readOnly = locked; }); };
    felder.forEach((f, i) => {
      f.addEventListener('input', () => { f.classList.remove('is-bad'); paint(); });
      f.addEventListener('keydown', beiEnter(() => { const leer = felder.find((x, k) => k !== i && !x.value.trim()); if (leer) leer.focus(); else abgeben(); }));
    });
    const view = kopf(t, box);
    paint();
    return {
      view,
      el: go,
      reset(res) { res.wrong.forEach((i) => felder[i].classList.add('is-bad')); paint(); },
      lock(on) { locked = !!on; paint(); },
      reveal() { felder.forEach((f, i) => { f.value = schoen(t.gaps[i].a[0]); f.classList.remove('is-bad'); f.classList.add('is-right'); }); view.fertig(); },
      auto(given) { if (locked) return; (given === undefined ? E.types.luecken.solution(t) : given).forEach((x, i) => { felder[i].value = x; }); paint(); go.click(); },
    };
  });

  /* ======================= Fehler finden ======================= */
  type('fehler', (t, api) => {
    let sel = null, locked = false, solved = false;
    const bad = new Set(), bs = [];
    const reihe = el('div.e5-grammar-worte', { lang: 'en', role: 'group', 'aria-label': 'Wörter im Satz' });
    t.worte.forEach((w, i) => {
      const m = /^(.*?)([.,!?]*)$/.exec(schoen(w));
      if (!m[1] || m[1] === '–') { reihe.appendChild(el('span.e5-grammar-zeichen', w)); return; }
      const b = button('.e5-grammar-wort', m[1], () => { if (locked) return; sel = sel === i ? null : i; paint(); }, { 'data-i': String(i) });
      bs[i] = b;
      reihe.appendChild(m[2] ? el('span.e5-grammar-paar', b, el('span.e5-grammar-zeichen', m[2])) : b);
    });
    const feld = t.tippen ? el('input.e5-grammar-feld.is-weit', Object.assign({ type: 'text', 'aria-label': 'Das richtige Wort' }, EIN)) : null;
    const label = el('span.e5-grammar-label');
    const abgeben = () => { if (go.disabled) return; if (feld) feld.blur(); api.submit(t.tippen ? [String(sel), feld.value] : [String(sel)]); };
    const go = button('.gy-go', 'Fertig', abgeben, { 'data-act': 'done' });
    function paint() {
      bs.forEach((b, i) => {
        b.classList.toggle('is-sel', sel === i && !solved);
        b.classList.toggle('is-out', bad.has(i));
        b.classList.toggle('is-right', solved && i === t.i);
        b.setAttribute('aria-pressed', sel === i ? 'true' : 'false');
        b.disabled = locked || bad.has(i);
      });
      if (feld) feld.readOnly = locked;
      label.textContent = sel == null ? 'Tippe zuerst das falsche Wort an.' : t.tippen ? 'Schreibe das richtige Wort:' : 'Dieses Wort ist zu viel.';
      go.disabled = locked || sel == null || (feld ? !feld.value.trim() : false);
    }
    if (feld) { feld.addEventListener('input', () => { feld.classList.remove('is-bad'); paint(); }); feld.addEventListener('keydown', beiEnter(abgeben)); }
    const view = kopf(t, reihe);
    paint();
    return {
      view,
      el: el('div.e5-grammar-seite', label, feld, go),
      reset(res) { if (res.code === 'stelle') { bad.add(Number(res.wrong[0])); sel = null; if (feld) feld.value = ''; } else if (feld) feld.classList.add('is-bad'); paint(); },
      lock(on) { locked = !!on; paint(); },
      reveal() { solved = true; sel = t.i; bad.clear(); if (feld) { feld.value = schoen(t.w[0]); feld.classList.remove('is-bad'); feld.classList.add('is-right'); } else bs[t.i].classList.add('is-streichen'); paint(); view.fertig(); },
      auto(given) { if (locked) return; const g = given === undefined ? E.types.fehler.solution(t) : given; if (sel !== Number(g[0])) bs[Number(g[0])].click(); if (feld) { feld.value = g[1]; paint(); } go.click(); },
    };
  });

  /* ======================= Stelle im Satz ======================= */
  type('stelle', (t, api) => {
    let sel = null, locked = false, solved = false;
    const bad = new Set(), bs = [];
    const reihe = el('div.e5-grammar-worte.is-stelle', { lang: 'en', role: 'group', 'aria-label': 'Satz mit Lücken' });
    const luecke = (i) => { const b = button('.e5-grammar-ort', '', () => { if (locked) return; sel = sel === i ? null : i; paint(); }, { 'data-i': String(i) }); bs[i] = b; return b; };
    t.worte.forEach((w, i) => { reihe.appendChild(luecke(i)); reihe.appendChild(el('span.e5-grammar-fest', schoen(w).replace(/[.!]$/, ''))); });
    reihe.appendChild(luecke(t.worte.length));
    reihe.appendChild(el('span.e5-grammar-zeichen', /[.!]$/.exec(t.worte[t.worte.length - 1])[0]));
    const go = button('.gy-go', 'Fertig', () => { if (!locked && sel != null) api.submit(String(sel)); }, { 'data-act': 'done' });
    function paint() {
      bs.forEach((b, i) => {
        const da = sel === i;
        b.textContent = da ? t.wort : '+';
        b.classList.toggle('is-sel', da);
        b.classList.toggle('is-right', da && solved);
        b.classList.toggle('is-out', bad.has(i));
        b.setAttribute('aria-label', da ? `${t.wort} steht hier` : i ? `Lücke nach ${t.worte[i - 1].replace(/[.!]$/, '')}` : 'Lücke am Satzanfang');
        b.setAttribute('aria-pressed', da ? 'true' : 'false');
        b.disabled = locked || bad.has(i);
      });
      go.disabled = locked || sel == null;
    }
    const view = kopf(Object.assign({ neu: t.wort }, t), reihe);
    paint();
    return {
      view,
      el: go,
      reset(res) { res.wrong.forEach((i) => bad.add(Number(i))); sel = null; paint(); },
      lock(on) { locked = !!on; paint(); },
      reveal() { bad.clear(); solved = true; sel = t.a; paint(); view.fertig(); },
      auto(given) { if (locked) return; const g = Number(given === undefined ? t.a : given); if (sel !== g) bs[g].click(); go.click(); },
    };
  });

  /* ======================= Station ======================= */
  G.station({
    id: 'e5-grammar',
    title: 'Grammar Workshop',
    icon: '🔧',
    grade: 5,
    area: 'englisch5',
    parent: {
      skill: 'Englische Grammatik: Nomen, Pronomen, Hilfsverben, Satzbau, Fragen und Verneinung (Klasse 5)',
      goal: 'Plural, Artikel und Genitiv richtig bilden, Pronomen und Begleiter unterscheiden, much/many/some/any verwenden, be, have got, can und must sicher gebrauchen, Aussagen, Fragen, Verneinungen, Kurzantworten und Befehle mit richtiger Wortstellung bauen und selbst schreiben.',
      tip: 'Grammatik festigt sich in ganzen Sätzen. Lassen Sie Ihr Kind einen Satz erst sagen, dann verneinen und dann als Frage stellen: „She likes tea.“ – „She doesn’t like tea.“ – „Does she like tea?“',
    },
    card: {
      title: 'Die Grammatik-Werkstatt',
      text: ['Hier baust du englische Sätze: Du wählst Formen aus, setzt Bausteine zusammen, findest Fehler und schreibst eigene Sätze.', 'Frage dich immer zuerst: Wer oder was ist das Subjekt, und welches Verb steht im Satz? Zuerst gibt es Auswahl, später schreibst du selbst.'],
      pic: E.tafel(['She *likes* tea.', "She *doesn't like* tea.", '*Does* she *like* tea?']),
    },
    skills: E.skills,
  });
})();
