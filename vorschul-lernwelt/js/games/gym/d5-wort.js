/* ==========================================================================
   Station „Wortarten-Sortierer“ (D5.1, Klasse 5): Oberfläche der vier eigenen Aufgabentypen und Anmeldung beim Stationsrahmen.
   Daten: d5-wort-daten.js, d5-wort-daten2.js; Erzeuger, Prüflogik und Erklärungen: d5-wort-tasks.js (beides vorher laden). Aussehen:
   css/gym-d5-wort.css (Klassen .d5-wort-…).

     d5-wort-tippen  Wörter im Satz, Wortkarten, Blätter am Wortfamilien-Baum oder Wortbausteine antippen, dann „Fertig“
     d5-wort-koerbe  Wörter in Körbe legen: Das nächste Wort ist schon gewählt, ein Tipp auf den Korb legt es hinein
     d5-wort-teile   Form aus Teilen bauen (Stamm + Endung, Artikel + Adjektiv + Nomen); die Vorschau steht gleich im Satz
     d5-wort-wahl    Auswahl wie „choice“, darüber ein Satz mit markierter Stelle

   Vorlesen übernimmt der Rahmen (nur auf Antippen, Gerätestimme, ganze Sätze).
   ========================================================================== */
(function () {
  'use strict';
  const LT = window.LT;
  const U = LT.util;
  const el = U.el;
  const G = LT.gym;
  const W = G.d5wort;

  const button = (cls, content, on, attrs) => el('button' + cls, Object.assign({ type: 'button', on: { click: on } }, attrs || {}), content);
  const type = (name, widget) => G.type(name, Object.assign({ widget }, W.types[name]));
  /** Text mit [markierter Stelle] und ___ (Lücke) */
  function satz(text, cls) {
    const box = el('div.d5-wort-satz' + (cls || '') + (text.length > 160 ? '.is-lang' : ''));
    text.split(/(\[[^\]]+\]|___)/).forEach((x) => {
      if (!x) return;
      if (x === '___') box.appendChild(el('span.d5-wort-luecke', { role: 'img', 'aria-label': 'Lücke' }, '…'));
      else if (x[0] === '[') box.appendChild(el('mark.d5-wort-mark', x.slice(1, -1)));
      else box.appendChild(document.createTextNode(x));
    });
    return box;
  }

  /* ======================= Antippen ======================= */
  /* Baum: nur Stamm und Krone als Schmuck, die Blätter sind Knöpfe */
  const BAUM = '<svg viewBox="0 0 320 84" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><path d="M138 84 C146 52 138 30 104 6 L120 2 C140 16 150 24 156 30 L156 0 L168 0 L168 30 C176 22 188 14 204 2 L218 8 C186 30 176 54 184 84 Z" fill="#a8703f"/><path d="M96 84 H226" stroke="#6d9b45" stroke-width="7" stroke-linecap="round"/></svg>';
  type('d5-wort-tippen', (t, api) => {
    const sel = new Set(), bad = new Set();
    let locked = false, solved = false;
    const bs = [];
    const flaeche = el('div.d5-wort-tokens.is-' + t.art, { role: 'group', 'aria-label': t.art === 'baum' ? 'Blätter' : t.art === 'teile' ? 'Wortbausteine' : 'Wörter' });
    let gruppe = flaeche;
    t.tokens.forEach((x, i) => {
      const b = button('.d5-wort-token', x.w, () => { if (locked) return; if (sel.has(i)) sel.delete(i); else sel.add(i); bad.delete(i); paint(); }, { 'data-i': String(i) });
      bs.push(b);
      if (t.art === 'teile' && x.neu) { gruppe = el('span.d5-wort-gruppe'); flaeche.appendChild(gruppe); }
      if (x.p) gruppe.appendChild(el('span.d5-wort-mitzeichen', b, el('span.d5-wort-zeichen', x.p)));
      else gruppe.appendChild(b);
    });
    const go = button('.gy-go', 'Fertig', () => { if (!locked && sel.size) api.submit(Array.from(sel).sort((a, b) => a - b).map(String)); }, { 'data-act': 'done' });
    function paint() {
      bs.forEach((b, i) => {
        b.classList.toggle('is-sel', sel.has(i) && !solved);
        b.classList.toggle('is-bad', bad.has(i));
        b.classList.toggle('is-right', solved && sel.has(i));
        b.setAttribute('aria-pressed', sel.has(i) ? 'true' : 'false');
        b.disabled = locked;
      });
      go.disabled = locked || !sel.size;
    }
    paint();
    let view = flaeche;
    if (t.art === 'baum') {
      const stamm = el('div.d5-wort-stamm');
      stamm.innerHTML = BAUM;
      stamm.appendChild(el('span.d5-wort-stammwort', t.stamm));
      view = el('div.d5-wort-baum', flaeche, stamm);
    }
    return {
      view,
      el: go,
      reset(res) { res.wrong.forEach((i) => { sel.delete(Number(i)); bad.add(Number(i)); }); paint(); },
      lock(on) { locked = !!on; paint(); },
      reveal() { sel.clear(); bad.clear(); t.a.forEach((i) => sel.add(Number(i))); solved = true; paint(); },
      auto(given) {
        if (locked) return;
        const g = (given === undefined ? t.a : given).map(Number);
        bs.forEach((b, i) => { if (sel.has(i) !== g.includes(i)) b.click(); });
        go.click();
      },
    };
  });

  /* ======================= Körbe ======================= */
  type('d5-wort-koerbe', (t, api) => {
    const got = {}; // Wort → Korb
    const bad = new Set();
    let cur = t.worte[0].v, locked = false, solved = false;
    const text = (v) => t.worte.find((x) => x.v === v).text;
    const pool = el('div.gy-tiles.d5-wort-pool', { role: 'group', 'aria-label': 'Wörter' });
    const pb = new Map();
    t.worte.forEach((x) => {
      const b = button('.gy-chipbtn.d5-wort-wort', x.text, () => { if (locked) return; cur = x.v; paint(); }, { 'data-w': x.v });
      pb.set(x.v, b);
      pool.appendChild(b);
    });
    // lange Wörter: kleinere Schrift im Korb statt eines Umbruchs mitten im Wort
    const koerbe = el('div.d5-wort-koerbe' + (G.wortbreite(t.worte.map((x) => x.text), 1) > 104 ? '.is-lang' : '') + (G.wortbreite(t.koerbe, 0.96) > 112 ? '.is-lang-kopf' : ''), { role: 'group', 'aria-label': 'Körbe' });
    const lege = (k) => {
      if (locked || cur == null) return;
      got[cur] = k; bad.delete(cur);
      const i = t.worte.findIndex((x) => x.v === cur), offen = (x) => got[x.v] == null;
      const next = t.worte.slice(i + 1).find(offen) || t.worte.find(offen);
      cur = next ? next.v : null;
      paint();
    };
    const kb = t.koerbe.map((k) => {
      const inhalt = el('div.d5-wort-inhalt');
      const kopf = button('.d5-wort-korbkopf', k, () => lege(k), { 'data-korb': k });
      const korb = el('div.d5-wort-korb', { on: { click: (e) => { if (e.target === korb || e.target === inhalt) lege(k); } } }, kopf, inhalt);
      koerbe.appendChild(korb);
      return { k, kopf, inhalt };
    });
    const go = button('.gy-go', 'Fertig', () => { if (!locked && t.worte.every((x) => got[x.v] != null)) api.submit(Object.assign({}, got)); }, { 'data-act': 'done' });
    function paint() {
      pb.forEach((b, v) => {
        b.classList.toggle('is-weg', got[v] != null);
        b.classList.toggle('is-cur', v === cur && !locked);
        b.classList.toggle('is-bad', bad.has(v));
        b.setAttribute('aria-pressed', v === cur ? 'true' : 'false');
        b.disabled = locked || got[v] != null;
      });
      kb.forEach(({ k, kopf, inhalt }) => {
        U.clear(inhalt);
        t.worte.filter((x) => got[x.v] === k).forEach((x) => inhalt.appendChild(button('.d5-wort-drin' + (solved ? '.is-right' : ''), x.text, () => { if (locked) return; delete got[x.v]; cur = x.v; paint(); },
          { 'data-drin': x.v, disabled: locked, 'aria-label': `${x.text} aus dem Korb ${k} nehmen` })));
        kopf.disabled = locked || cur == null;
        kopf.setAttribute('aria-label', cur == null ? `Korb ${k}` : `${text(cur)} in den Korb ${k} legen`);
      });
      go.disabled = locked || !t.worte.every((x) => got[x.v] != null);
    }
    paint();
    return {
      view: el('div.d5-wort-view', t.satz ? satz(t.satz) : null, pool),
      el: el('div.d5-wort-seite', koerbe, go),
      reset(res) { res.wrong.forEach((v) => { delete got[v]; bad.add(v); }); cur = (t.worte.find((x) => got[x.v] == null) || {}).v; paint(); },
      lock(on) { locked = !!on; paint(); },
      reveal() { t.worte.forEach((x) => { got[x.v] = t.a[x.v]; }); bad.clear(); cur = null; solved = true; paint(); pool.hidden = true; },
      auto(given) {
        if (locked) return;
        const g = given === undefined ? t.a : given;
        Object.keys(got).forEach((v) => delete got[v]); bad.clear(); cur = t.worte[0].v; paint();
        t.worte.forEach((x) => { pb.get(x.v).click(); kb.find((y) => y.k === g[x.v]).kopf.click(); });
        go.click();
      },
    };
  });

  /* ======================= Formen bauen ======================= */
  type('d5-wort-teile', (t, api) => {
    const got = t.slots.map(() => null);
    const bad = new Set();
    let locked = false, solved = false;
    const vorschau = el('div.d5-wort-satz.d5-wort-vorschau' + (t.wort ? '.is-wort' : ''), { 'aria-live': 'polite' });
    const reihen = el('div.d5-wort-reihen');
    const bs = t.slots.map((s, i) => {
      const opts = el('div.d5-wort-opts', { role: 'group', 'aria-label': s.label });
      const m = new Map();
      s.opts.forEach((o) => {
        const b = button('.gy-chipbtn.d5-wort-teil', s.label === 'Suffix' || s.label === 'Endung' ? (o === '–' ? 'ohne' : '-' + o) : o, () => { if (locked) return; got[i] = o; bad.delete(i); paint(); }, { 'data-slot': String(i), 'data-o': o });
        m.set(o, b);
        opts.appendChild(b);
      });
      reihen.appendChild(el('div.d5-wort-reihe', t.slots.length > 1 ? el('div.d5-wort-label', s.label) : null, opts));
      return m;
    });
    const go = button('.gy-go', 'Fertig', () => { if (!locked && got.every((x) => x !== null)) api.submit(got.slice()); }, { 'data-act': 'done' });
    function paint() {
      U.clear(vorschau);
      t.muster.split(/(\{\d\})/).forEach((x) => {
        const m = /^\{(\d)\}$/.exec(x);
        if (!m) { if (x) vorschau.appendChild(document.createTextNode(x)); return; }
        const i = Number(m[1]), g = got[i];
        if (g === '–') { if (!t.wort) return; vorschau.appendChild(el('span.d5-wort-stueck.is-leer', { 'aria-label': 'ohne Endung' }, '')); return; }
        vorschau.appendChild(el('span.d5-wort-stueck' + (g === null ? '.is-offen' : '') + (bad.has(i) ? '.is-bad' : '') + (solved ? '.is-right' : ''), g === null ? '…' : g));
      });
      bs.forEach((map, i) => map.forEach((b, o) => {
        b.classList.toggle('is-sel', got[i] === o);
        b.setAttribute('aria-pressed', got[i] === o ? 'true' : 'false');
        b.disabled = locked;
      }));
      go.disabled = locked || got.some((x) => x === null);
    }
    paint();
    return {
      view: el('div.d5-wort-view', vorschau),
      el: el('div.d5-wort-seite', reihen, go),
      reset(res) { res.wrong.forEach((i) => { got[i] = null; bad.add(i); }); paint(); },
      lock(on) { locked = !!on; paint(); },
      reveal() { t.a.forEach((x, i) => { got[i] = x; }); bad.clear(); solved = true; paint(); reihen.hidden = true; },
      auto(given) {
        if (locked) return;
        (given === undefined ? t.a : given).forEach((o, i) => { const b = bs[i].get(o); if (b) b.click(); });
        go.click();
      },
    };
  });

  /* ======================= Auswahl mit Satz ======================= */
  type('d5-wort-wahl', (t, api) => {
    const w = G.types.choice.widget(t, api);
    w.view = el('div.d5-wort-view', satz(t.satz, t.satz.length < 34 ? '.is-kurz' : ''));
    return w;
  });

  /* ======================= Station ======================= */
  G.station({
    id: 'd5-wort',
    title: 'Wortarten-Sortierer',
    icon: '🧺',
    grade: 5,
    area: 'deutsch5',
    parent: {
      skill: 'Wortarten, Wortformen und Wortbildung (Klasse 5)',
      goal: 'Alle Hauptwortarten mit lateinischen Fachbegriffen sicher bestimmen (auch Konjunktion und Subjunktion), Nomen und Adjektive deklinieren, Adjektive steigern, Verben in fünf Tempora einschließlich Plusquamperfekt bilden, Wortfamilien, Ableitungen und Zusammensetzungen erkennen, Synonyme, Antonyme und Homonyme unterscheiden.',
      tip: 'Fragen Sie beim Lesen nach der Probe statt nach dem Fachwort: „Kannst du einen Artikel davorsetzen?“, „Wo steht das Verb in diesem Teilsatz?“, „Wer oder was?“. Danach nennt Ihr Kind den Begriff.',
    },
    card: {
      title: 'Wortarten-Sortierer',
      text: ['Hier geht es um Wörter: Welche Wortart ist es, wie wird es gebeugt, woraus ist es gebaut, was bedeutet es?', 'Entscheidend ist immer, was ein Wort in seinem Satz tut.'],
      example: ['Die Sonne (Nomen) scheint (Verb) heute (Adverb).', 'er rennt, er rannte, er war gerannt'],
    },
    skills: W.skills,
  });
})();
