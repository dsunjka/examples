/* ==========================================================================
   Station „Zeichen-Setzer“ (D5.4, Klasse 5): Oberfläche des eigenen Aufgabentyps und Anmeldung beim Stationsrahmen.
   Daten: d5-zeichen-daten.js, Erzeuger, Prüfung und Erklärungen: d5-zeichen-tasks.js (beide vorher laden). Aussehen: css/gym-d5-zeichen.css.

     d5-zeichen-setzen   Zeichen in die Lücken zwischen den Wörtern setzen
       - nur Kommas:      Lücke antippen setzt das Komma, noch einmal antippen nimmt es weg
       - mehrere Zeichen: Lücke antippen, dann das Zeichen; bei der wörtlichen Rede passen bis zu drei Zeichen in eine Lücke

   Vorlesen übernimmt der Rahmen (nur auf Antippen, Gerätestimme, ohne die fehlenden Zeichen zu verraten).
   ========================================================================== */
(function () {
  'use strict';
  const LT = window.LT;
  const el = LT.util.el;
  const G = LT.gym;
  const Z = G.zeichen;
  const TYP = 'd5-zeichen-setzen';

  const button = (cls, content, on, attrs) => el('button' + cls, Object.assign({ type: 'button', on: { click: on } }, attrs || {}), content);
  const low1 = (s) => s.charAt(0).toLocaleLowerCase('de') + s.slice(1);

  function widget(t, api) {
    const n = t.words.length;
    const nurKomma = t.marks.length === 1;
    const set = Object.assign({}, t.start || {}); // { Lücke: Zeichen }
    const bad = new Set();
    let cur = nurKomma ? -1 : t.alle ? t.offen[0] : -1;
    let locked = false, solved = false;

    /* ---------------- Text mit Lücken ---------------- */
    const text = el('div.d5-zeichen-text' + (n > 24 ? '.is-lang' : ''), { role: 'group', 'aria-label': 'Text mit Lücken' });
    const words = [], gaps = {};
    const gap = (i) => {
      const b = button('.d5-zeichen-luecke', '', () => tap(i), { 'data-gap': String(i) });
      gaps[i] = b;
      return b;
    };
    const teil = (i) => { // Wort i mit der Lücke danach; vor dem ersten Wort steht seine Lücke mit im selben Stück
      const j = i + 1;
      const w = (words[i] = el('span.d5-zeichen-wort'));
      return el('span.d5-zeichen-teil', !i && t.offen.indexOf(0) >= 0 ? gap(0) : null, w,
        t.fest[j] ? el('span.d5-zeichen-fest', t.fest[j]) : null, t.offen.indexOf(j) >= 0 ? gap(j) : null);
    };
    for (let i = 0; i < n; i++) {
      if (t.zeilen && t.zeilen.indexOf(i) >= 0) text.appendChild(el('span.d5-zeichen-umbruch', { 'aria-hidden': 'true' }));
      text.appendChild(teil(i));
    }

    /* ---------------- Tasten ---------------- */
    const frei = 5 - ((t.marks.length + 1) % 5); // freie Spalten neben den Zeichen; ist es nur eine, gibt es vier Spalten und „Fertig“ bekommt eine eigene Zeile
    const pad = el('div.d5-zeichen-tasten' + (frei === 1 && !nurKomma ? '.is-vier' : ''), { role: 'group', 'aria-label': 'Zeichen' });
    const keys = {};
    const key = (k, label, aria, cls) => { keys[k] = button('.gy-key' + (cls || ''), label, () => press(k), { 'data-key': k, 'aria-label': aria }); pad.appendChild(keys[k]); };
    if (!nurKomma) {
      t.marks.forEach((m) => key(m, m === '„' || m === '“' ? [el('span', m), el('small', m === '„' ? 'unten' : 'oben')] : m, Z.NAME[m], m === '„' || m === '“' ? '.d5-zeichen-gaense' : ''));
      key('back', '⌫', 'Letztes Zeichen in der Lücke löschen', '.is-back');
    }
    key('ok', 'Fertig', 'Fertig', '.is-ok.d5-zeichen-ok' + (nurKomma || frei === 1 ? '.is-5' : '.is-' + frei));

    /* Im Hochformat kleben die Tasten bei langen Texten unten am Bild. Solange eine Rückmeldung zu lesen ist, lösen sie sich, damit sie nichts verdecken. */
    const klebt = (on) => { if (pad.parentNode) pad.parentNode.classList.toggle('d5-zeichen-los', !on); };
    const hint = (s) => { klebt(false); api.hint(s); };

    function tap(i) {
      if (locked) return;
      klebt(true);
      cur = i;
      bad.delete(i);
      if (nurKomma) { if (set[i]) delete set[i]; else set[i] = t.marks[0]; }
      paint();
    }
    function press(k) {
      if (locked) return;
      if (k === 'ok') { abgeben(); return; }
      if (cur < 0) { hint('Tippe zuerst die Lücke an, in die das Zeichen soll.'); return; }
      klebt(true);
      const alt = set[cur] || '';
      if (k === 'back') { if (alt.length > 1) set[cur] = alt.slice(0, -1); else delete set[cur]; }
      else if (t.max === 1) set[cur] = k;
      else if (alt.length >= t.max) { hint('In eine Lücke passen höchstens drei Zeichen. Lösche zuerst mit ⌫.'); return; }
      else set[cur] = alt + k;
      bad.delete(cur);
      if (t.alle && k !== 'back') { const next = t.offen.find((i) => i > cur && !set[i]); if (next !== undefined) cur = next; }
      paint();
    }
    const same = (a, b) => t.offen.every((i) => (a[i] || '') === (b[i] || ''));
    function abgeben() {
      if (t.start && same(set, t.start)) { hint('Hier ist noch etwas falsch. Verbessere zuerst mindestens eine Stelle.'); return; }
      if (t.alle && t.offen.some((i) => !set[i])) { hint('Hinter jeden Satz gehört ein Schlusszeichen. Eine Lücke ist noch leer.'); return; }
      if (!t.nix && !t.offen.some((i) => set[i])) { hint('Setze zuerst die fehlenden Zeichen: Tippe dazu auf die Lücken zwischen den Wörtern.'); return; }
      klebt(false);
      api.submit(Object.assign({}, set));
    }

    function paint() {
      let neu = true; // beginnt hier ein Satz? (nur für Texte ohne Großschreibung)
      for (let i = 0; i < n; i++) {
        if (i) neu = /[.?!]/.test(set[i] || '');
        words[i].textContent = t.klein && t.klein.indexOf(i) >= 0 && !neu ? low1(t.words[i]) : t.words[i];
      }
      t.offen.forEach((i) => {
        const b = gaps[i], s = set[i] || '';
        b.textContent = s;
        b.classList.toggle('is-filled', !!s);
        b.classList.toggle('is-cur', i === cur && !locked && !nurKomma);
        b.classList.toggle('is-bad', bad.has(i));
        b.classList.toggle('is-right', solved && !!s);
        b.disabled = locked;
        b.setAttribute('aria-label', (i ? `Lücke nach „${t.words[i - 1]}“: ` : 'Lücke vor dem ersten Wort: ') + (s ? s.split('').map((c) => Z.NAME[c]).join(', ') : 'leer'));
        if (nurKomma) b.setAttribute('aria-pressed', String(!!s)); else if (i === cur && !locked) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current');
      });
      Object.keys(keys).forEach((k) => { keys[k].disabled = locked; });
    }

    const onKey = (e) => {
      if (locked || e.ctrlKey || e.metaKey || e.altKey || !text.isConnected || !text.getClientRects().length) return;
      const onButton = e.target && e.target.tagName === 'BUTTON';
      let k = null;
      if (t.marks.indexOf(e.key) >= 0) k = e.key;
      else if (e.key === '"' && t.marks.indexOf('„') >= 0) k = offeneRede() ? '“' : '„';
      else if (e.key === 'Backspace') k = 'back';
      else if (e.key === 'Enter' && !onButton) k = 'ok';
      else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        const at = t.offen.indexOf(cur), d = e.key === 'ArrowRight' ? 1 : -1;
        cur = t.offen[at < 0 ? 0 : Math.max(0, Math.min(t.offen.length - 1, at + d))];
        e.preventDefault();
        paint();
        gaps[cur].focus();
        return;
      }
      if (!k) return;
      e.preventDefault();
      if (nurKomma && k !== 'ok') { if (cur >= 0 && (k === 'back') === !!set[cur]) tap(cur); return; }
      press(k);
    };
    /** gibt es vor der gewählten Lücke eine Rede, die noch nicht zu Ende ist? */
    const offeneRede = () => { let auf = false; t.offen.filter((i) => i <= cur).forEach((i) => (set[i] || '').split('').forEach((c) => { if (c === '„') auf = true; if (c === '“') auf = false; })); return auf; };
    document.addEventListener('keydown', onKey);
    api.ctx.onCleanup(() => document.removeEventListener('keydown', onKey));
    paint();

    const put = (o) => { t.offen.forEach((i) => { delete set[i]; }); Object.keys(o || {}).forEach((i) => { if (o[i]) set[i] = o[i]; }); bad.clear(); };
    return {
      view: text,
      el: pad,
      reset(res) { bad.clear(); (res.wrong || []).forEach((i) => bad.add(i)); if (bad.size && !nurKomma) cur = Math.min.apply(null, Array.from(bad)); klebt(false); paint(); },
      lock(on) { locked = !!on; klebt(false); paint(); },
      reveal() { put(t.a); solved = true; text.classList.add('is-solution'); paint(); },
      auto(given) { if (locked) return; put(given === undefined ? t.a : given); paint(); keys.ok.click(); },
    };
  }
  G.type(TYP, Object.assign({ widget }, Z.types[TYP]));

  /* ======================= Station ======================= */
  G.station({
    id: 'd5-zeichen',
    title: 'Zeichen-Setzer',
    icon: '✒️',
    grade: 5,
    area: 'deutsch5',
    parent: {
      skill: 'Zeichensetzung (Klasse 5)',
      goal: 'Satzschlusszeichen, die Zeichen der wörtlichen Rede (Begleitsatz vorn, hinten und in der Mitte) und Kommas bei Aufzählungen und zwischen Haupt- und Nebensatz sicher setzen. Dazu gehört auch zu erkennen, wie ein Komma den Sinn eines Satzes ändert.',
      tip: 'Lassen Sie Ihr Kind zu jedem Komma den Grund nennen: Aufzählung, Gegensatz, Nebensatz, Anrede oder Begleitsatz. Pausen beim Sprechen helfen nur manchmal: „Nach dem langen Winter blüht der Garten“ hat kein Komma.',
    },
    card: {
      title: 'Zeichen-Setzer',
      text: ['Satzzeichen zeigen, wo Sätze und Satzteile enden und wer spricht. Setze sie in die Lücken zwischen den Wörtern.',
        'Bei Kommas: Lücke antippen, noch einmal antippen löscht. Bei mehreren Zeichen: erst die Lücke, dann das Zeichen antippen.'],
      example: ['Weil es regnet, fragt Kim: „Bleiben wir hier?“'],
    },
    skills: Z.skills,
  });
})();
