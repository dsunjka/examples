/* ==========================================================================
   Station „Satzglied-Werkstatt“ (D5.2, Klasse 5): Oberfläche der vier eigenen Aufgabentypen und Anmeldung beim Stationsrahmen.
   Daten: d5-satz-daten.js, Erzeuger, Erklärungen und Prüflogik: d5-satz-tasks.js (beide vorher laden). Aussehen: css/gym-d5-satz.css.

     d5-satz-woerter    Wörter antippen, die zusammengehören
     d5-satz-schnitt    Satz zerschneiden: Wort antippen → Schnitt davor
     d5-satz-umstellen  Satzglieder verschieben: mit dem Finger ziehen ODER antippen und mit ◀ ▶ schieben
     d5-satz-namen      Satzglied antippen, dann den Fachbegriff

   Farben der Satzglieder erscheinen erst mit der Lösung (sonst verrieten sie die Antwort); es sind die Farben der Klasse-4-Satzglieder.
   Vorlesen übernimmt der Rahmen (nur auf Antippen, Gerätestimme).
   ========================================================================== */
(function () {
  'use strict';
  const LT = window.LT;
  const U = LT.util;
  const el = U.el;
  const G = LT.gym;
  const S = G.d5satz;

  const button = (cls, content, on, attrs) => el('button' + cls, Object.assign({ type: 'button', on: { click: on } }, attrs || {}), content);
  const type = (name, widget) => G.type(name, Object.assign({ widget }, S.types[name]));
  const goBtn = (on) => button('.gy-go', 'Fertig', on, { 'data-act': 'done', disabled: true });

  /** Wort mit Satzzeichen dahinter (Zeichen gehören nicht zum Knopf) */
  const zeichen = (t, i) => (i === t.units.length - 1 ? t.end || '' : (t.komma || []).includes(i) ? ',' : '');

  /* ======================= Wörter antippen ======================= */
  type('d5-satz-woerter', (t, api) => {
    const sel = new Set(), bad = new Set();
    let locked = false, solved = false;
    const box = el('div.d5-satz-text', { role: 'group', 'aria-label': 'Satz' });
    const bs = t.units.map((w, i) => {
      const b = button('.d5-satz-w', w, () => {
        if (locked) return;
        bad.clear();
        if (t.eins) { const war = sel.has(i); sel.clear(); if (!war) sel.add(i); } else if (sel.has(i)) sel.delete(i); else sel.add(i);
        paint();
      }, { 'data-i': String(i) });
      const z = zeichen(t, i);
      box.appendChild(z ? el('span.d5-satz-pair', b, el('span.d5-satz-z', z)) : b);
      return b;
    });
    const go = goBtn(() => { if (!locked && sel.size) api.submit(Array.from(sel).sort((a, b) => a - b)); });
    function paint() {
      bs.forEach((b, i) => {
        b.classList.toggle('is-sel', sel.has(i) && !solved);
        b.classList.toggle('is-bad', bad.has(i) && !solved);
        b.classList.toggle('is-right', solved && t.a.includes(i));
        b.setAttribute('aria-pressed', sel.has(i) ? 'true' : 'false');
        b.disabled = locked;
      });
      go.disabled = locked || !sel.size;
    }
    paint();
    return {
      view: box,
      el: el('div.d5-satz-actions', go),
      reset(res) { (res.wrong || []).forEach((i) => { bad.add(i); sel.delete(i); }); paint(); },
      lock(on) { locked = !!on; paint(); },
      reveal() { sel.clear(); t.a.forEach((i) => sel.add(i)); solved = true; paint(); },
      auto(given) {
        if (locked) return;
        sel.clear(); paint();
        (given === undefined ? t.a : given).forEach((i) => bs[Number(i)].click());
        go.click();
      },
    };
  });

  /* ======================= Zerschneiden ======================= */
  type('d5-satz-schnitt', (t, api) => {
    const cuts = new Set(), bad = new Set();
    let locked = false, solved = false;
    const box = el('div.d5-satz-text.is-schnitt', { role: 'group', 'aria-label': 'Satz zum Zerschneiden' });
    const marks = [];
    const bs = t.units.map((w, i) => {
      const b = button('.d5-satz-w', w, () => {
        if (locked) return;
        if (!i) { api.hint('Vor dem ersten Wort musst du nicht schneiden.'); return; }
        bad.clear();
        if (cuts.has(i)) cuts.delete(i); else cuts.add(i);
        paint();
      }, { 'data-i': String(i) });
      marks[i] = el('span.d5-satz-cut', { 'aria-hidden': 'true' });
      const z = zeichen(t, i);
      box.appendChild(el('span.d5-satz-pair', i ? marks[i] : null, b, z ? el('span.d5-satz-z', z) : null));
      return b;
    });
    const zahl = el('p.gy-hint', { 'aria-live': 'polite' });
    const leer = button('.gy-tool', '↶ Alle Schnitte weg', () => { if (locked) return; cuts.clear(); bad.clear(); paint(); }, { 'data-act': 'leer' });
    const go = goBtn(() => { if (!locked && cuts.size) api.submit(Array.from(cuts).sort((a, b) => a - b)); });
    function paint() {
      const start = [0].concat(Array.from(cuts).sort((a, b) => a - b));
      bs.forEach((b, i) => {
        const teil = start.filter((s) => s <= i).length - 1, gl = t.glieder.findIndex((x) => i >= x.von && i <= x.bis);
        b.classList.toggle('is-odd', !solved && cuts.size > 0 && teil % 2 === 1);
        b.classList.toggle('is-even', !solved && cuts.size > 0 && teil % 2 === 0);
        if (solved) b.classList.add('d5-satz-r' + S.role(t.glieder[gl].r));
        b.setAttribute('aria-label', t.units[i] + (cuts.has(i) ? ' (hier beginnt ein neues Satzglied)' : ''));
        b.disabled = locked;
        if (i) { marks[i].classList.toggle('on', cuts.has(i)); marks[i].classList.toggle('is-bad', bad.has(i)); }
      });
      zahl.textContent = cuts.size ? `${cuts.size + 1} Stücke` : 'noch nicht zerschnitten';
      leer.disabled = go.disabled = locked || !cuts.size;
    }
    paint();
    return {
      view: el('div.d5-satz-view', box, zahl),
      el: el('div.d5-satz-actions', leer, go),
      reset(res) { (res.wrong || []).forEach((i) => bad.add(i)); paint(); },
      lock(on) { locked = !!on; paint(); },
      reveal() { cuts.clear(); bad.clear(); t.a.forEach((i) => cuts.add(i)); solved = true; paint(); },
      auto(given) {
        if (locked) return;
        cuts.clear(); bad.clear(); paint();
        (given === undefined ? t.a : given).forEach((i) => bs[Number(i)].click());
        go.click();
      },
    };
  });

  /** weiche Trennstelle: „Temporal-adverbiale“ statt eines Umbruchs mitten in der Silbe */
  const trenn = (name) => name.replace(/(.)(adverbiale|objekt)/, '$1\u00AD$2');

  /* ======================= Satzglieder verschieben ======================= */
  type('d5-satz-umstellen', (t, api) => {
    const by = {};
    t.blocks.forEach((b) => { by[b.v] = b; });
    let order = t.start.slice(), cur = null, locked = false, solved = false, gefragt = '', drag = null;
    const row = el('div.d5-satz-row', { role: 'group', 'aria-label': 'Satzglieder in ihrer Reihenfolge' });
    const satz = el('p.d5-satz-satz', { 'aria-live': 'polite' });
    const bs = {};
    const move = (v, to) => {
      const from = order.indexOf(v), n = Math.max(0, Math.min(order.length - 1, to));
      if (from === n) return false;
      order.splice(from, 1);
      order.splice(n, 0, v);
      return true;
    };
    t.blocks.forEach((b) => {
      const x = button('.d5-satz-b', b.text, () => {
        if (locked || (drag && drag.moved)) return;
        cur = cur === b.v ? null : b.v;
        paint();
      }, { 'data-v': b.v });
      x.addEventListener('pointerdown', (e) => {
        if (locked || drag || e.button > 0) return;
        drag = { v: b.v, id: e.pointerId, x: e.clientX, y: e.clientY, moved: false };
      });
      bs[b.v] = x;
    });
    // Ziehen hört an der Reihe zu (die Blöcke wechseln dabei ihren Platz). Der Finger wird erst nach 9 px gebunden: sonst käme beim Antippen kein Klick am Block an.
    row.addEventListener('pointermove', (e) => {
      if (!drag || drag.id !== e.pointerId || locked) return;
      if (!drag.moved) {
        if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 9) return;
        drag.moved = true;
        try { row.setPointerCapture(e.pointerId); } catch (err) { /* ohne Bindung geht das Ziehen auch */ }
      }
      cur = drag.v;
      const to = ziel(e.clientX, e.clientY, drag.v);
      if (to !== null) move(drag.v, to);
      paint();
    });
    const ende = (e) => {
      if (!drag || drag.id !== e.pointerId) return;
      const war = drag;
      // ein Klick folgt erst auf pointerup: danach vergessen, dass gezogen wurde
      api.ctx.timeout(() => { if (drag === war) { drag = null; paint(); } }, 0);
    };
    row.addEventListener('pointerup', ende);
    row.addEventListener('pointercancel', ende);
    row.addEventListener('pointerleave', (e) => { if (drag && !drag.moved) ende(e); });
    /** Stelle in der Reihe unter dem Finger: Mitte des nächstgelegenen Blocks (über mehrere Zeilen) */
    function ziel(x, y, v) {
      let best = null, dist = Infinity;
      order.forEach((k, i) => {
        const r = bs[k].getBoundingClientRect();
        const dy = y < r.top ? r.top - y : y > r.bottom ? y - r.bottom : 0, dx = x < r.left ? r.left - x : x > r.right ? x - r.right : 0;
        const d = dy * 4 + dx;
        if (d < dist) { dist = d; best = i; }
      });
      if (best === null || order[best] === v) return null;
      const r = bs[order[best]].getBoundingClientRect(), from = order.indexOf(v);
      // erst tauschen, wenn der Finger über die Mitte ist: sonst springt es bei verschieden breiten Blöcken hin und her
      const mitte = r.left + r.width / 2, gleich = Math.abs(bs[v].getBoundingClientRect().top - r.top) < 8;
      if (gleich && ((from < best && x < mitte) || (from > best && x > mitte))) return null;
      return best;
    }
    const pfeil = (dir, name, zeichenText) => button('.gy-tool.d5-satz-pfeil', zeichenText, () => { if (locked || !cur) return; if (move(cur, order.indexOf(cur) + dir)) paint(); }, { 'aria-label': name, 'data-dir': String(dir) });
    const links = pfeil(-1, 'Nach links schieben', '◀'), rechts = pfeil(1, 'Nach rechts schieben', '▶');
    const vorn = button('.gy-tool', '⇤ Anfang', () => { if (locked || !cur) return; if (move(cur, 0)) paint(); }, { 'aria-label': 'Ganz an den Anfang schieben', 'data-act': 'vorn' });
    const go = goBtn(() => {
      if (locked) return;
      const h = S.ungewohnt(t, order), key = order.join();
      if (h && gefragt !== key) { gefragt = key; api.hint(h); return; }
      api.submit(order.slice());
    });
    let bewegt = false;
    function paint() {
      if (!bewegt && order.join() !== t.start.join()) bewegt = true;
      // der gezogene (oder gewählte) Block bleibt im Dokument stehen, die anderen wandern um ihn herum: so behält er Finger und Fokus
      if (order.some((v, i) => row.children[i] !== bs[v])) {
        const fest = cur ? order.indexOf(cur) : -1;
        order.forEach((v, i) => { if (i !== fest) row.insertBefore(bs[v], i < fest ? bs[order[fest]] : null); });
        if (fest < 0) order.forEach((v) => row.appendChild(bs[v]));
      }
      order.forEach((v) => {
        const x = bs[v];
        x.classList.toggle('is-cur', v === cur && !locked);
        x.classList.toggle('is-drag', !!(drag && drag.moved && drag.v === v));
        x.setAttribute('aria-pressed', v === cur ? 'true' : 'false');
        if (solved) x.classList.add('d5-satz-r' + S.role(by[v].r));
        x.disabled = locked;
      });
      satz.textContent = S.zusammen(order.map((v) => by[v]), t.end);
      const i = cur ? order.indexOf(cur) : -1;
      links.disabled = vorn.disabled = locked || i < 1;
      rechts.disabled = locked || i < 0 || i === order.length - 1;
      go.disabled = locked || !bewegt;
    }
    paint();
    return {
      view: el('div.d5-satz-view', row, satz),
      el: el('div.d5-satz-side', el('p.gy-hint', 'Satzglied ziehen oder antippen und schieben'), el('div.d5-satz-actions', vorn, links, rechts), el('div.d5-satz-actions', go)),
      reset() { cur = null; paint(); },
      lock(on) { locked = !!on; if (locked) cur = null; paint(); },
      reveal() { order = t.a.slice(); solved = true; paint(); },
      auto(given) {
        if (locked) return;
        const soll = (given === undefined ? t.a : given).map(String);
        soll.forEach((v, i) => {
          if (cur !== v) bs[v].click();
          for (let k = 0; k < 9 && order.indexOf(v) > i; k++) links.click();
        });
        // schon in dieser Reihenfolge: einmal hin und zurück schieben, damit „Fertig“ frei wird
        if (go.disabled) { if (cur !== soll[0]) bs[soll[0]].click(); rechts.click(); links.click(); }
        go.click();
        if (S.ungewohnt(t, order)) go.click();
      },
    };
  });

  /* ======================= Benennen ======================= */
  type('d5-satz-namen', (t, api) => {
    const given = {}, bad = new Set();
    let locked = false, solved = false;
    const frei = t.blocks.map((b) => b.v).filter((v) => v in t.a);
    let cur = frei[0];
    const list = el('div.d5-satz-gl', { role: 'group', 'aria-label': 'Satzglieder' });
    const name = (v) => { const n = t.namen.find((x) => x.v === v); return n ? n.text : ''; };
    const bs = {}, slot = {};
    t.blocks.forEach((b, i) => {
      const last = i === t.blocks.length - 1 && t.end ? t.end : '';
      slot[b.v] = el('span.d5-satz-name', '');
      const inhalt = [el('span.d5-satz-gltext', b.text + last), slot[b.v]];
      if (b.v in t.a) {
        bs[b.v] = button('.d5-satz-g', inhalt, () => { if (locked) return; cur = b.v; paint(); }, { 'data-v': b.v });
        list.appendChild(bs[b.v]);
      } else {
        slot[b.v].textContent = t.fest[b.v];
        list.appendChild(el('span.d5-satz-g.is-fest', inhalt));
      }
    });
    const pal = el('div.d5-satz-pal' + (t.namen.length > 4 ? '.is-viele' : ''), { role: 'group', 'aria-label': 'Fachbegriffe' });
    const ns = {};
    t.namen.forEach((n) => {
      ns[n.v] = button('.gy-chipbtn.d5-satz-n', [el('span', trenn(n.text)), n.klein ? el('small', n.klein) : null], () => {
        if (locked || !cur) return;
        given[cur] = n.v;
        bad.delete(cur);
        const i = frei.indexOf(cur), rest = frei.slice(i + 1).concat(frei.slice(0, i)).find((v) => !given[v] || bad.has(v));
        if (rest) cur = rest;
        paint();
      }, { 'data-n': n.v });
      pal.appendChild(ns[n.v]);
    });
    const go = goBtn(() => { if (!locked) api.submit(Object.assign({}, given)); });
    function paint() {
      frei.forEach((v) => {
        slot[v].textContent = given[v] ? name(given[v]) : '?';
        bs[v].classList.toggle('is-cur', v === cur && !locked);
        bs[v].classList.toggle('is-bad', bad.has(v));
        bs[v].setAttribute('aria-pressed', v === cur && !locked ? 'true' : 'false');
        if (solved) bs[v].classList.add('d5-satz-r' + t.a[v]);
        bs[v].disabled = locked;
      });
      Object.keys(ns).forEach((k) => { ns[k].disabled = locked; });
      go.disabled = locked || frei.some((v) => !given[v]);
    }
    paint();
    return {
      view: list,
      el: el('div.d5-satz-side', pal, el('div.d5-satz-actions', go)),
      reset(res) { (res.wrong || []).forEach((v) => bad.add(v)); if (res.wrong && res.wrong.length) cur = res.wrong[0]; paint(); },
      lock(on) { locked = !!on; paint(); },
      reveal() { Object.assign(given, t.a); bad.clear(); solved = true; paint(); },
      auto(g) {
        if (locked) return;
        const soll = g === undefined ? t.a : g;
        frei.forEach((v) => { bs[v].click(); ns[soll[v]].click(); });
        go.click();
      },
    };
  });

  /* ======================= Station ======================= */
  G.station({
    id: 'd5-satz',
    title: 'Satzglied-Werkstatt',
    icon: '✂️',
    grade: 5,
    area: 'deutsch5',
    parent: {
      skill: 'Satzglieder, Satzarten, Haupt- und Nebensatz (Klasse 5)',
      goal: 'Sätze mit der Umstellprobe in Satzglieder zerlegen und mit der Frageprobe bestimmen: Subjekt, ein- und mehrteiliges Prädikat, Dativ- und Akkusativobjekt, Adverbialien von Ort, Zeit, Art und Weise und Grund. Dazu Satzarten unterscheiden und Hauptsätze von Nebensätzen trennen.',
      tip: 'Schreiben Sie einen Satz auf Papierstreifen und schneiden Sie ihn gemeinsam auseinander. Was beim Umstellen zusammenbleibt, ist ein Satzglied. Lassen Sie Ihr Kind die Frage immer laut mit dem Verb stellen: „Wem hilft Emil?“',
    },
    card: {
      title: 'Satzglied-Werkstatt',
      text: ['Ein Satz besteht aus Satzgliedern. Mit der Umstellprobe findest du heraus, welche Wörter zusammengehören. Mit der Frageprobe bestimmst du, welches Satzglied es ist.'],
      example: ['Der Koch | probiert | am Abend | die Suppe.', 'Wer probiert am Abend die Suppe? → der Koch (Subjekt)'],
    },
    skills: S.skills,
  });
})();
