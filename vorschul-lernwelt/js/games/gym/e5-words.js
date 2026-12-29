/* ==========================================================================
   Station „Words“ (E5.1, Klasse 5): Oberfläche der sechs eigenen Aufgabentypen und Anmeldung beim Stationsrahmen.
   Daten: e5-words-daten.js, -daten2.js, -daten3.js; Zeichnungen: e5-words-bilder.js; Eingaben prüfen: e5-words-pruefen.js; Erzeuger, Prüflogik,
   Erklärungen: e5-words-tasks.js (alles vorher laden, in dieser Reihenfolge). Aussehen: css/gym-e5-words.css (Klassen .e5-words-…).

     e5-words-wahl    Auswahl (Wort, Satz mit Lücke, Bild)        e5-words-netz    Wortnetz: passende Wörter um die Mitte antippen
     e5-words-aeste   Wörter an die Äste eines Wortnetzes hängen  e5-words-legen   Buchstaben oder Wörter der Reihe nach legen
     e5-words-tippen  ein bis drei Wörter frei schreiben          e5-words-fehler  falsches Wort im Satz antippen und verbessern

   Hören: „Anhören“ spricht Englisch nur über LT.speech.sayEn (nur mit englischer Gerätestimme, nur auf Antippen) und erscheint erst mit der
   Lösung, wenn es sie sonst verraten würde. Ohne englische Stimme gibt es den Knopf nicht; jede Aufgabe ist lesend lösbar.
   ========================================================================== */
(function () {
  'use strict';
  const LT = window.LT;
  const U = LT.util;
  const el = U.el;
  const G = LT.gym;
  const W = G.e5words;

  const button = (cls, content, on, attrs) => el('button' + cls, Object.assign({ type: 'button', on: { click: on } }, attrs || {}), content);
  const type = (name, widget) => G.type(name, Object.assign({ widget }, W.types[name]));
  const anhoeren = (text) => (LT.speech.hasEnglish() ? button('.gy-tool.e5-words-ton', [U.emoji('🎧'), el('span', 'Anhören')], () => LT.speech.sayEn(text), { 'data-act': 'listen' }) : null);
  /** Text mit [markierter Stelle] und ___ (Lücke) */
  function zeile(z) {
    const box = el('div.e5-words-zeile.is-' + z.s + '.is-' + z.k + (z.t.length > 110 ? '.is-lang' : '') + (z.k === 'wort' && z.t.split(/[ -]/).some((x) => x.length > 13) ? '.is-breit' : ''), { lang: z.s });
    z.t.split(/(\[[^\]]+\]|___)/).forEach((x) => {
      if (!x) return;
      if (x === '___') box.appendChild(el('span.e5-words-luecke', { role: 'img', 'aria-label': 'Lücke' }, '…'));
      else if (x[0] === '[') box.appendChild(el('mark.e5-words-mark', x.slice(1, -1)));
      else box.appendChild(document.createTextNode(x));
    });
    return box;
  }
  /** Anzeige unter der Frage: Zeilen und „Anhören“; loesung() ergänzt den Knopf, der die Antwort verraten hätte */
  function anzeige(t, inhalt) {
    const box = el('div.e5-words-view', ...(t.zeig || []).map(zeile), inhalt || null);
    const ton = t.ton ? anhoeren(t.ton) : null;
    if (ton) box.appendChild(ton);
    return { box, loesung() { const b = t.tonSol ? anhoeren(t.tonSol) : null; if (b) { if (ton) ton.remove(); box.appendChild(b); } } };
  }
  /** Eingabefeld ohne Hilfe des Geräts */
  const feldEl = (i, label, len, los) => el('input.e5-words-feld' + (len > 14 ? '.is-lang' : len > 8 ? '.is-mittel' : ''), { type: 'text', autocomplete: 'off', autocorrect: 'off', autocapitalize: 'off', spellcheck: 'false', enterkeyhint: 'done', inputmode: 'text', lang: 'en', maxlength: '60', 'data-feld': String(i), 'aria-label': label, on: { keydown: (e) => { if (e.key === 'Enter') { e.preventDefault(); los(); } } } });
  const nochNicht = (r) => W.HINWEIS.includes(r.code);

  /* ======================= Auswahl ======================= */
  type('e5-words-wahl', (t, api) => {
    const w = G.types.choice.widget(t, api), v = anzeige(t), zeigen = w.reveal;
    w.view = v.box;
    w.reveal = () => { zeigen(); v.loesung(); };
    return w;
  });

  /* ======================= Wortnetz ======================= */
  const SVGNS = '<svg viewBox="0 0 100 100" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">';
  type('e5-words-netz', (t, api) => {
    const sel = new Set(), bad = new Set(), n = t.worte.length;
    let locked = false, solved = false;
    // zwei Anordnungen: breit (Mitte zwischen zwei Spalten) und schmal (Mitte zwischen zwei Reihenblöcken); css/gym-e5-words.css wählt
    const reihen = Math.ceil(n / 2), mitte = Math.floor(reihen / 2), hoch = reihen + 1;
    const strich = (x1, y1, x2, y2) => `<path d="M${x1} ${y1} L${x2} ${y2}" stroke="#9db4d8" stroke-width="3" fill="none" vector-effect="non-scaling-stroke"/>`;
    const breit = el('div.e5-words-striche.is-breit'), schmal = el('div.e5-words-striche.is-schmal');
    breit.innerHTML = SVGNS + t.worte.map((_, i) => strich(50, 50, i % 2 ? 84 : 16, Math.round(((Math.floor(i / 2) + 0.5) / reihen) * 100))).join('') + '</svg>';
    schmal.innerHTML = SVGNS + t.worte.map((_, i) => { const r = Math.floor(i / 2); return strich(50, Math.round(((mitte + 0.5) / hoch) * 100), i % 2 ? 75 : 25, Math.round((((r < mitte ? r : r + 1) + 0.5) / hoch) * 100)); }).join('') + '</svg>';
    const netz = el('div.e5-words-netz', { role: 'group', 'aria-label': 'Wortnetz', style: `--mr: 1 / span ${reihen}; --mr2: ${mitte + 1}; --wort: ${G.wortbreite(t.worte, 1.05) + 22}px; --mw: ${G.wortbreite([t.mitte], 1.15) + 38}px` }, breit, schmal, el('div.e5-words-mitte', { lang: 'en' }, t.mitte));
    const bs = new Map();
    t.worte.forEach((x, i) => {
      const r = Math.floor(i / 2);
      const b = button('.gy-chipbtn.e5-words-knoten', x, () => { if (locked) return; if (sel.has(x)) sel.delete(x); else sel.add(x); bad.delete(x); paint(); }, { 'data-w': x, lang: 'en', style: `--r: ${r + 1}; --c: ${i % 2 ? 3 : 1}; --r2: ${(r < mitte ? r : r + 1) + 1}; --c2: ${i % 2 ? 2 : 1}` });
      bs.set(x, b);
      netz.appendChild(b);
    });
    const go = button('.gy-go', 'Fertig', () => { if (!locked && sel.size) api.submit(t.worte.filter((x) => sel.has(x))); }, { 'data-act': 'done' });
    function paint() {
      bs.forEach((b, x) => {
        b.classList.toggle('is-sel', sel.has(x) && !solved);
        b.classList.toggle('is-bad', bad.has(x));
        b.classList.toggle('is-right', solved && sel.has(x));
        b.setAttribute('aria-pressed', sel.has(x) ? 'true' : 'false');
        b.disabled = locked;
      });
      go.disabled = locked || !sel.size;
    }
    paint();
    return {
      view: netz, el: go,
      reset(res) { res.wrong.forEach((x) => { sel.delete(x); bad.add(x); }); paint(); },
      lock(on) { locked = !!on; paint(); },
      reveal() { sel.clear(); bad.clear(); t.a.forEach((x) => sel.add(x)); solved = true; paint(); },
      auto(given) { if (locked) return; const g = given === undefined ? t.a : given; bs.forEach((b, x) => { if (sel.has(x) !== g.includes(x)) b.click(); }); go.click(); },
    };
  });

  /* ======================= Äste ======================= */
  type('e5-words-aeste', (t, api) => {
    const got = {}, bad = new Set(); // Wort → Ast
    let cur = t.worte[0], locked = false, solved = false;
    const pool = el('div.gy-tiles.e5-words-pool', { role: 'group', 'aria-label': 'Wörter' }), pb = new Map();
    t.worte.forEach((x) => { const b = button('.gy-chipbtn.e5-words-wort', x, () => { if (locked) return; cur = x; paint(); }, { 'data-w': x, lang: 'en' }); pb.set(x, b); pool.appendChild(b); });
    const aeste = el('div.e5-words-aeste', { role: 'group', 'aria-label': 'Äste' });
    aeste.style.setProperty('--ast', Math.max(96, G.wortbreite(t.worte, 0.96) + 36, G.wortbreite(t.aeste.map((x) => x.v), 1.05) + 14) + 'px'); // kein Wort soll mitten im Wort umbrechen
    const lege = (v) => {
      if (locked || cur == null) return;
      got[cur] = v; bad.delete(cur);
      const i = t.worte.indexOf(cur), offen = (x) => got[x] == null;
      const next = t.worte.slice(i + 1).find(offen) || t.worte.find(offen);
      cur = next === undefined ? null : next;
      paint();
    };
    const as = t.aeste.map((a) => {
      const inhalt = el('div.e5-words-inhalt'), kopf = button('.e5-words-astkopf', a.v, () => lege(a.v), { 'data-ast': a.v, lang: 'en' });
      const ast = el('div.e5-words-ast', { on: { click: (e) => { if (e.target === ast || e.target === inhalt) lege(a.v); } } }, kopf, inhalt);
      aeste.appendChild(ast);
      return { v: a.v, kopf, inhalt };
    });
    const go = button('.gy-go', 'Fertig', () => { if (!locked && t.worte.every((x) => got[x] != null)) api.submit(Object.assign({}, got)); }, { 'data-act': 'done' });
    function paint() {
      pb.forEach((b, x) => {
        b.classList.toggle('is-weg', got[x] != null);
        b.classList.toggle('is-cur', x === cur && !locked);
        b.classList.toggle('is-bad', bad.has(x));
        b.setAttribute('aria-pressed', x === cur ? 'true' : 'false');
        b.disabled = locked || got[x] != null;
      });
      as.forEach(({ v, kopf, inhalt }) => {
        U.clear(inhalt);
        t.worte.filter((x) => got[x] === v).forEach((x) => inhalt.appendChild(button('.e5-words-drin' + (solved ? '.is-right' : ''), x, () => { if (locked) return; delete got[x]; cur = x; paint(); }, { 'data-drin': x, disabled: locked, lang: 'en', 'aria-label': `${x} vom Ast ${v} nehmen` })));
        kopf.disabled = locked || cur == null;
        kopf.setAttribute('aria-label', cur == null ? `Ast ${v}` : `${cur} an den Ast ${v} hängen`);
      });
      go.disabled = locked || !t.worte.every((x) => got[x] != null);
    }
    paint();
    return {
      view: el('div.e5-words-view', pool),
      el: el('div.e5-words-seite', el('div.e5-words-stamm', { lang: 'en' }, t.mitte), aeste, go),
      reset(res) { res.wrong.forEach((x) => { delete got[x]; bad.add(x); }); cur = t.worte.find((x) => got[x] == null); paint(); },
      lock(on) { locked = !!on; paint(); },
      reveal() { t.worte.forEach((x) => { got[x] = t.a[x]; }); bad.clear(); cur = null; solved = true; paint(); pool.hidden = true; },
      auto(given) {
        if (locked) return;
        const g = given === undefined ? t.a : given;
        Object.keys(got).forEach((x) => delete got[x]); bad.clear(); cur = t.worte[0]; paint();
        t.worte.forEach((x) => { pb.get(x).click(); as.find((y) => y.v === g[x]).kopf.click(); });
        go.click();
      },
    };
  });

  /* ======================= Legen ======================= */
  type('e5-words-legen', (t, api) => {
    const buch = t.art === 'buchstaben', plaetze = buch ? W.plaetze(t.feld.a) : null, frei = buch ? plaetze.filter((x) => !x.fest).length : t.kacheln.length;
    let got = [], locked = false, solved = false, fehler = false; // Nummern der gelegten Kacheln
    const v = anzeige(t);
    const reihe = el('div.e5-words-reihe.is-' + t.art, { role: 'group', 'aria-label': 'Gelegt', 'aria-live': 'polite', lang: 'en' });
    const pool = el('div.gy-tiles.e5-words-kacheln.is-' + t.art, { role: 'group', 'aria-label': buch ? 'Buchstaben' : 'Wörter', lang: 'en' });
    const kb = t.kacheln.map((c, i) => { const b = button('.gy-chipbtn.e5-words-kachel', c, () => { if (locked || got.includes(i) || got.length >= frei) return; got.push(i); fehler = false; paint(); }, { 'data-k': String(i) }); pool.appendChild(b); return b; });
    const zurueck = button('.gy-tool.e5-words-zurueck', 'Zurück', () => { if (locked || !got.length) return; got.pop(); fehler = false; paint(); }, { 'data-act': 'back' });
    const leer = button('.gy-tool.e5-words-zurueck', 'Alles weg', () => { if (locked) return; got = []; fehler = false; paint(); }, { 'data-act': 'clear' });
    const go = button('.gy-go', 'Fertig', () => { if (!locked && fertig()) api.submit(text()); }, { 'data-act': 'done' });
    const fertig = () => (buch ? got.length === frei : got.length > 0);
    function text() {
      if (!buch) return got.map((i) => t.kacheln[i]).join(' ');
      let j = 0;
      return plaetze.map((x) => (x.fest ? x.c : j < got.length ? t.kacheln[got[j++]] : '')).join('');
    }
    function paint() {
      U.clear(reihe);
      if (solved && !buch) t.feld.a.split(' ').forEach((x) => reihe.appendChild(el('span.e5-words-stueck.is-right', x)));
      else if (!buch) { got.forEach((i) => reihe.appendChild(el('span.e5-words-stueck' + (fehler ? '.is-bad' : ''), t.kacheln[i]))); if (!solved && got.length < t.kacheln.length) reihe.appendChild(el('span.e5-words-stueck.is-offen', { 'aria-hidden': 'true' }, '…')); }
      else {
        let j = 0, wort = null; // ein Teil je Wort; nach einem Bindestrich beginnt ein neuer, sonst bricht nichts um
        const neu = () => { wort = el('span.e5-words-wortgruppe'); reihe.appendChild(wort); };
        neu();
        plaetze.forEach((x) => {
          if (x.fest) { if (x.c !== ' ') wort.appendChild(el('span.e5-words-fest', x.c)); if (x.c === ' ' || x.c === '-') neu(); return; }
          const c = solved ? x.c : j < got.length ? t.kacheln[got[j]] : null;
          wort.appendChild(el('span.e5-words-platz' + (c === null ? '.is-offen' : '') + (solved ? '.is-right' : fehler && j === got.length ? '.is-bad' : ''), c === null ? '\u00A0' : c));
          j++;
        });
      }
      kb.forEach((b, i) => { b.classList.toggle('is-weg', got.includes(i)); b.disabled = locked || got.includes(i) || got.length >= frei; });
      zurueck.disabled = leer.disabled = locked || !got.length;
      go.disabled = locked || !fertig();
    }
    paint();
    const tasten = el('div.e5-words-tasten', zurueck, leer);
    if (buch) reihe.style.setProperty('--n', String(Math.max(6, ...t.feld.a.split(/[ -]/).map((x) => x.length)))); // so breit darf ein Platz höchstens werden: css rechnet
    v.box.appendChild(reihe);
    return {
      view: v.box,
      el: el('div.e5-words-seite', pool, tasten, go),
      reset(res) { if (buch) got = got.slice(0, res.bis || 0); fehler = true; paint(); },
      lock(on) { locked = !!on; paint(); },
      reveal() { solved = true; fehler = false; paint(); pool.hidden = true; tasten.hidden = true; v.loesung(); },
      auto(given) {
        if (locked) return;
        const g = given === undefined ? t.feld.a : given, teile = buch ? g.split('').filter((c) => /[A-Za-zÀ-ÿ]/.test(c)) : W.stuecke(g);
        leer.click();
        teile.forEach((c) => { const i = t.kacheln.findIndex((x, j) => x === c && !got.includes(j)); if (i >= 0) kb[i].click(); });
        go.click();
      },
    };
  });

  /* ======================= Schreiben ======================= */
  type('e5-words-tippen', (t, api) => {
    let locked = false;
    const los = () => {
      if (locked) return;
      const g = ins.map((n) => n.value), rs = t.felder.map((f, i) => W.pruefe(f, g[i])), i = rs.findIndex(nochNicht);
      if (i >= 0) { api.hint(rs[i].code === 'leer' && ins.length > 1 ? 'Fülle erst alle Lücken aus.' : rs[i].why); return; }
      api.submit(g);
    };
    const ins = t.felder.map((f, i) => feldEl(i, t.felder.length > 1 ? `Lücke ${i + 1}` : 'Deine Antwort', f.ziffern ? 8 : f.a.length, () => { const n = ins[i + 1]; if (n && !n.value.trim()) n.focus(); else los(); }));
    ins.forEach((n) => n.addEventListener('input', () => { n.classList.remove('is-bad'); paint(); }));
    let satz = null;
    if (t.muster) {
      satz = el('div.e5-words-zeile.is-en.is-satz.e5-words-muster' + (t.muster.length > 110 ? '.is-lang' : ''), { lang: 'en' });
      if (t.titel) satz.appendChild(el('b.e5-words-titel', t.titel));
      t.muster.split(/(\{\d\}\S*)/).forEach((x) => {
        const m = /^\{(\d)\}(\S*)$/.exec(x);
        if (!m) { if (x) satz.appendChild(document.createTextNode(x)); return; }
        satz.appendChild(el('span.e5-words-feldmit', t.felder.length > 1 ? el('span.e5-words-nr', { 'aria-hidden': 'true' }, String(Number(m[1]) + 1)) : null, ins[Number(m[1])], m[2] || null)); // Satzzeichen bleibt am Feld
      });
    } else satz = el('div.e5-words-allein', ins[0]);
    const inhalt = el('div.e5-words-view', satz, t.bank ? el('div.e5-words-bank', { role: 'group', 'aria-label': 'Deutsche Wörter' }, ...t.bank.map((x) => el('span.e5-words-hilfe', x))) : null);
    const v = anzeige(t, inhalt);
    const go = button('.gy-go', 'Fertig', los, { 'data-act': 'done' });
    const paint = () => { go.disabled = locked || ins.some((n) => !n.value.trim()); };
    paint();
    return {
      view: v.box, el: go,
      reset(res) { ins.forEach((n, i) => n.classList.toggle('is-bad', res.wrong.includes(i))); },
      lock(on) { locked = !!on; ins.forEach((n) => { n.readOnly = locked; }); paint(); },
      reveal() { const a = W.types[t.type].solution(t); ins.forEach((n, i) => { n.value = a[i]; n.classList.remove('is-bad'); n.classList.add('is-right'); if (a[i].length > 14) n.classList.add('is-lang'); }); v.loesung(); },
      auto(given) { if (locked) return; const g = given === undefined ? W.types[t.type].solution(t) : given; ins.forEach((n, i) => { n.value = g[i]; }); paint(); los(); },
    };
  });

  /* ======================= Fehler finden und verbessern ======================= */
  type('e5-words-fehler', (t, api) => {
    let cur = null, locked = false, solved = false;
    const bad = new Set();
    const v = anzeige(t), satz = el('div.e5-words-fehlersatz', { role: 'group', 'aria-label': 'Satz', lang: 'en' });
    const bs = t.worte.map((x, i) => { const b = button('.e5-words-token', x, () => { if (locked) return; cur = i; bad.delete(i); paint(); }, { 'data-i': String(i) }); satz.appendChild(b); return b; });
    v.box.insertBefore(satz, v.box.firstChild);
    const feld = feldEl(0, 'Richtiges Wort', t.feld.a.length, () => los());
    const label = el('div.e5-words-label');
    const go = button('.gy-go', 'Fertig', () => los(), { 'data-act': 'done' });
    feld.addEventListener('input', () => { feld.classList.remove('is-bad'); paint(); });
    const los = () => {
      if (locked) return;
      if (cur === null) { api.hint('Tippe erst das falsche Wort im Satz an.'); return; }
      const r = W.pruefe(t.feld, feld.value);
      if (nochNicht(r)) { api.hint(r.code === 'leer' ? 'Schreibe noch das richtige Wort in das Feld.' : r.why); return; }
      api.submit({ i: cur, t: feld.value });
    };
    function paint() {
      bs.forEach((b, i) => {
        b.classList.toggle('is-sel', cur === i && !solved);
        b.classList.toggle('is-bad', bad.has(i));
        b.classList.toggle('is-falsch', solved && i === t.a);
        b.setAttribute('aria-pressed', cur === i ? 'true' : 'false');
        b.disabled = locked;
      });
      go.disabled = locked || cur === null || !feld.value.trim();
      U.clear(label);
      label.appendChild(document.createTextNode(cur === null ? 'Welches Wort ist falsch?' : 'Richtig ist statt '));
      if (cur !== null) label.appendChild(el('b', { lang: 'en' }, W.wortKern(t.worte[cur]) + ':'));
    }
    paint();
    return {
      view: v.box, el: el('div.e5-words-seite', label, feld, go),
      reset(res) { if (res.wrong.includes('i')) { bad.add(cur); cur = null; } else feld.classList.add('is-bad'); paint(); },
      lock(on) { locked = !!on; feld.readOnly = locked; paint(); },
      reveal() { cur = t.a; bad.clear(); solved = true; feld.value = t.feld.a; feld.classList.remove('is-bad'); feld.classList.add('is-right'); paint(); v.loesung(); },
      auto(given) { if (locked) return; const g = given === undefined ? { i: t.a, t: t.feld.a } : given; bs[g.i].click(); feld.value = g.t; paint(); los(); },
    };
  });

  /* ======================= Station ======================= */
  G.station({
    id: 'e5-words',
    title: 'Words',
    icon: '📇',
    grade: 5,
    area: 'englisch5',
    parent: {
      skill: 'Englischer Wortschatz (Klasse 5)',
      goal: 'Rund 400 Wörter und 75 feste Wendungen zu Familie, Kleidung, Zuhause, Essen, Schule, Hobbys, Tieren und Ländern verstehen, legen und frei schreiben; Zahlen, Ordnungszahlen, Uhrzeit und Datum; falsche Freunde, unregelmäßige Mehrzahl und schwierige Schreibungen.',
      tip: 'Lassen Sie sich ein Wort im Satz sagen, nicht allein: „I do my homework“ statt „homework“. Fünf Wörter am Tag, die am nächsten Tag noch einmal drankommen, bringen mehr als dreißig am Abend vor der Schulaufgabe.',
    },
    card: {
      title: 'Englische Wörter',
      text: ['Hier geht es um Wörter: verstehen, richtig schreiben und in einen Satz einbauen.', 'Schreibst du frei, sind alle üblichen Lösungen richtig: britisch oder amerikanisch, mit oder ohne Artikel, Kurzform oder Langform.', 'Hat dein Gerät eine englische Stimme, kannst du Wörter und Sätze mit „Anhören“ abspielen.'],
    },
    skills: W.skills,
  });
})();
