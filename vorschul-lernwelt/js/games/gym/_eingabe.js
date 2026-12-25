/* ==========================================================================
   LT.gym.eingabe – Tastenfeld für Antworten (Baustein B2, Oberfläche; Prüfen: _zahl.js).
   Stationen brauchen es nicht selbst: Der Aufgabentyp 'input' (_typen.js) baut es aus der Aufgabe.

     const pad = LT.gym.eingabe({
       fields: [{ label: '', unit: 'm', units: ['cm','m','km'], keys: ['minus','comma','frac','mixed'] }],
       maxLen: 15,                       // Ziffern je Feld
       onSubmit(values),                 // Texte wie '-1 3/4' oder '2,5 m' (nur vollständige Eingaben)
       onHint(text),                     // unvollständige Eingabe (zählt nicht als Fehler)
     });
     → { el, values(), set(i, text), press(key), focus(i), clear(i?), lock(on), destroy() }
   Tasten (data-key): 0–9, back, sign (nur mit 'minus'), comma, frac (Bruchstrich), mixed (Ganze eingegeben, jetzt der Bruch), ok;
   Einheiten (data-unit), wenn units angegeben ist. Tastatur zusätzlich: Ziffern, - , . / Leertaste, Rücktaste, Enter.
   unit ohne units steht fest hinter dem Feld und wird nicht in values() angehängt.
   ========================================================================== */
(function () {
  'use strict';
  const LT = window.LT;
  const U = LT.util;
  const el = U.el;
  const G = (LT.gym = LT.gym || {});
  const Z = G.zahl;

  const KEYSETS = { any: ['minus', 'comma', 'frac', 'mixed'], int: ['minus'], dec: ['minus', 'comma'], frac: ['minus', 'frac'], mixed: ['minus', 'frac', 'mixed'] };
  /** Tasten aus der verlangten Schreibweise – nie aus der Lösung (sonst verraten die Tasten das Vorzeichen). */
  G.keysFor = (form) => (KEYSETS[form] || KEYSETS.any).slice();

  /** Eingabetext → Anzeige-Knoten (Minuszeichen, Tausenderpunkt, gestapelter Bruch mit Platzhaltern). */
  function view(s) {
    const box = el('span.gy-val');
    if (!s) return box;
    const neg = s[0] === '-';
    let rest = neg ? s.slice(1) : s;
    if (neg) box.appendChild(document.createTextNode('−'));
    let whole = '';
    const sp = rest.indexOf(' ');
    if (sp >= 0) { whole = rest.slice(0, sp); rest = rest.slice(sp + 1); }
    const slash = rest.indexOf('/');
    const group = (d) => (/^0\d/.test(d) ? d : Z.group(d));
    if (sp >= 0 || slash >= 0) {
      if (whole) box.appendChild(el('span.gy-whole', group(whole)));
      const num = slash >= 0 ? rest.slice(0, slash) : rest;
      const den = slash >= 0 ? rest.slice(slash + 1) : '';
      const part = (t, cls) => el('span.' + cls + (t ? '' : '.is-empty'), t || '');
      box.appendChild(el('span.gy-frac', part(num, 'gy-num'), part(den, 'gy-den')));
      return box;
    }
    const c = rest.indexOf(',');
    const a = c >= 0 ? rest.slice(0, c) : rest;
    box.appendChild(document.createTextNode((a ? group(a) : '') + (c >= 0 ? rest.slice(c) : '')));
    return box;
  }

  G.eingabe = function (opts = {}) {
    const fields = (opts.fields && opts.fields.length ? opts.fields : [{}]).map((f) => Object.assign({ label: '', keys: KEYSETS.any }, f));
    const maxLen = opts.maxLen || 15;
    const vals = fields.map(() => '');
    const units = fields.map((f) => (f.units && f.units.length === 1 ? f.units[0] : ''));
    let active = 0;
    let locked = false;

    const root = el('div.gy-pad' + (fields.length > 1 ? '.is-multi' : ''), { role: 'group', 'aria-label': 'Zahlenfeld' });
    const disp = el('div.gy-fields');
    const fieldEls = fields.map((f, i) => {
      const b = el('button.gy-field', { type: 'button', 'data-field': String(i), on: { click: () => { if (!locked) focus(i); } } },
        f.label ? el('span.gy-field-label', f.label) : null,
        el('span.gy-field-row', el('span.gy-field-val', { 'aria-live': 'polite' }), f.unit || (f.units && f.units.length) ? el('span.gy-field-unit') : null));
      disp.appendChild(b);
      return b;
    });
    root.appendChild(disp);

    const unitRow = el('div.gy-units', { role: 'group', 'aria-label': 'Einheit' });
    root.appendChild(unitRow);
    function paintUnits() {
      U.clear(unitRow);
      const f = fields[active];
      unitRow.hidden = !(f.units && f.units.length);
      (f.units || []).forEach((u) => unitRow.appendChild(el('button.gy-unit' + (units[active] === u ? '.is-sel' : ''), {
        type: 'button', 'data-unit': u, 'aria-pressed': units[active] === u ? 'true' : 'false', disabled: locked, on: { click: () => { if (!locked) { units[active] = u; paint(); } } },
      }, u)));
    }

    const all = new Set();
    fields.forEach((f) => (f.keys || []).forEach((k) => all.add(k)));
    const LAYOUT = [['7'], ['8'], ['9'], ['back', '⌫', 'Löschen'], ['4'], ['5'], ['6'], ['sign', '+/−', 'Vorzeichen Minus', 'minus'], ['1'], ['2'], ['3'], ['comma', ',', 'Komma', 'comma'],
      ['mixed', 'Ganze', 'Ganze Zahl fertig, jetzt der Bruch', 'mixed'], ['0'], ['frac', '—', 'Bruchstrich', 'frac'], ['ok', 'OK', 'Antwort abgeben']];
    const keyEls = {};
    const grid = el('div.gy-keys');
    LAYOUT.forEach(([k, label, aria, need]) => {
      if (need && !all.has(need)) { grid.appendChild(el('span.gy-key.is-empty', { 'aria-hidden': 'true' })); return; }
      const b = el('button.gy-key.is-' + (/^\d$/.test(k) ? 'digit' : k), { type: 'button', 'data-key': k, 'aria-label': aria || k, on: { click: () => press(k) } }, k === 'frac' ? el('span.gy-fracicon', el('i'), el('i')) : label || k);
      keyEls[k] = b;
      grid.appendChild(b);
    });
    root.appendChild(grid);

    function paint() {
      fieldEls.forEach((b, i) => {
        const f = fields[i];
        b.classList.toggle('on', i === active && !locked && fields.length > 1);
        b.classList.toggle('filled', !!vals[i]);
        const v = b.querySelector('.gy-field-val');
        U.clear(v).appendChild(view(vals[i]));
        const u = b.querySelector('.gy-field-unit');
        if (u) { const name = f.units && f.units.length ? units[i] : f.unit; u.textContent = name || '?'; u.classList.toggle('is-empty', !name); }
        b.setAttribute('aria-label', (f.label || 'Antwort') + (vals[i] ? ' ' + vals[i] : ' leer'));
      });
      ['sign', 'comma', 'frac', 'mixed'].forEach((k) => {
        if (keyEls[k]) keyEls[k].disabled = !allowed(k);
      });
      paintUnits();
    }
    const allowed = (k) => fields[active].keys.indexOf(k === 'sign' ? 'minus' : k) >= 0;
    function focus(i) { active = U.clamp(i, 0, fields.length - 1); paint(); }

    function press(key) {
      if (locked) return;
      let v = vals[active];
      if (/^\d$/.test(key)) {
        if (v.replace(/\D/g, '').length >= maxLen) return;
        vals[active] = (/(^|[- /])0$/.test(v) ? v.slice(0, -1) : v) + key;
      } else if (key === 'back') vals[active] = v.slice(0, -1);
      else if (key === 'sign') { if (allowed(key)) vals[active] = v[0] === '-' ? v.slice(1) : '-' + v; }
      else if (key === 'comma') { if (allowed(key) && /^-?\d+$/.test(v)) vals[active] = v + ','; }
      else if (key === 'frac') { if (allowed(key) && /^-?(\d+ )?\d+$/.test(v)) vals[active] = v + '/'; }
      else if (key === 'mixed') { if (allowed(key) && /^-?\d+$/.test(v)) vals[active] = v + ' '; }
      else if (key === 'ok') { submit(); return; }
      else return;
      paint();
    }
    const text = (i) => vals[i] + (fields[i].units && fields[i].units.length && units[i] ? ' ' + units[i] : '');
    function hint(i, msg) { focus(i); if (opts.onHint) opts.onHint(msg); }
    function submit() {
      // zuerst das nächste leere Feld anspringen
      const empty = vals.findIndex((x, i) => i > active && !x);
      if (vals[active] && empty >= 0) { focus(empty); return; }
      for (let i = 0; i < fields.length; i++) {
        const p = Z.parse(vals[i]);
        if (!p.ok) {
          hint(i, p.code === 'nenner0' ? 'Unter dem Bruchstrich darf keine 0 stehen: Durch null kann man nicht teilen.'
            : p.code === 'leer' ? 'Tippe erst deine Antwort ein.' : 'Deine Eingabe ist noch nicht fertig.');
          return;
        }
        if (fields[i].units && fields[i].units.length && !units[i]) { hint(i, 'Wähle noch die Einheit.'); return; }
      }
      if (opts.onSubmit) opts.onSubmit(vals.map((_, i) => text(i)));
    }

    const onKey = (e) => {
      if (!root.isConnected) { if (root.dataset.seen) document.removeEventListener('keydown', onKey); return; }
      root.dataset.seen = '1';
      if (locked || e.ctrlKey || e.metaKey || e.altKey || !root.getClientRects().length) return;
      const t = e.target;
      if (t && /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) return;
      let k = null;
      if (/^\d$/.test(e.key)) k = e.key;
      else if (e.key === 'Backspace') k = 'back';
      else if (e.key === 'Enter') k = 'ok';
      else if (e.key === ',' || e.key === '.') k = 'comma';
      else if (e.key === '-') k = 'sign';
      else if (e.key === '/') k = 'frac';
      else if (e.key === ' ') k = 'mixed';
      if (!k) return;
      if (k === 'ok' && t && t.tagName === 'BUTTON' && !root.contains(t)) return; // Enter auf einem anderen Knopf gehört diesem Knopf
      e.preventDefault();
      press(k);
    };
    document.addEventListener('keydown', onKey);
    paint();

    return {
      el: root,
      values: () => vals.map((_, i) => text(i)),
      set(i, s) {
        const p = Z.split(s);
        vals[i] = p.num.replace(/\./g, '');
        if (p.unit && fields[i].units && fields[i].units.indexOf(p.unit) >= 0) units[i] = p.unit;
        paint();
      },
      press,
      focus,
      clear(i) {
        if (i === undefined) { vals.fill(''); units.forEach((_, j) => { if (!(fields[j].units && fields[j].units.length === 1)) units[j] = ''; }); active = 0; }
        else { vals[i] = ''; active = i; }
        paint();
      },
      lock(on) {
        locked = !!on;
        root.classList.toggle('is-locked', locked);
        Object.values(keyEls).forEach((b) => { b.disabled = locked; });
        if (!locked) paint(); else { paintUnits(); fieldEls.forEach((b) => b.classList.remove('on')); }
      },
      destroy() { document.removeEventListener('keydown', onKey); },
    };
  };
})();
