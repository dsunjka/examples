/* ==========================================================================
   LT.k4 – Gerüst für die Klasse-4-Spiele (Lernstufe „klasse4“, Insel Mathe-Arena …).

   1. Fertigkeits-Modell (profile.k4.skills[schlüssel]) – die Schwierigkeit wird je
      FERTIGKEIT (nicht je Spiel) automatisch angepasst:
        { lv: 1..8, n: Aufgaben gesamt, ok: davon auf Anhieb richtig,
          streak: >0 richtige / <0 falsche in Folge, t: letzte Änderung (ms),
          due: ms, ab dem eine Fehlaufgabe wieder dran ist („morgen fällig“),
          rep: [{ k, p }] bis zu 3 Fehlaufgaben (Art + Parameter) }
      Treppe: Schneller Start in den ersten 5 Aufgaben (3 richtig in Folge → +2 Stufen),
      danach +1 nach 3 richtigen, −1 nach 2 falschen in Folge. Startstufe nach Alter.
      Zusammenführen mit anderen Geräten: LT.merge.k4 (jüngste Änderung je Fertigkeit gewinnt).
   2. Aufgaben-Auswahl: pick() (nie dieselbe Fertigkeit zweimal hintereinander, fällige
      Wiederholungen und schwächere Fertigkeiten bevorzugt), fresh() (nie direkt dieselbe Aufgabe).
   3. Zahlenblock für Touch (keypad): große Tasten, Löschen, optional Minus/Komma, mehrere Felder
      (Ergebnis + Rest); Tastatur (Ziffern, Rücktaste, Enter) geht zusätzlich.
   4. Deutsche Zahlwörter bis 999 999 999 (words) und Tausenderpunkt (fmt).
   5. Lint-Helfer (lint) für Aufgaben-Generatoren: Schema, Duplikate, Lesbarkeit.
   ========================================================================== */
(function () {
  'use strict';
  const LT = window.LT;
  const U = LT.util;
  const el = U.el;
  const K = (LT.k4 = LT.k4 || {});

  K.MAX_LEVEL = 8;
  K.FAST_TASKS = 5; // so lange gilt der schnelle Start (+2 Stufen nach 3 richtigen in Folge)
  K.UP_AFTER = 3;
  K.DOWN_AFTER = 2;
  K.REP_MAX = 3;
  /** Fertigkeiten mit festem Start (nicht nach Alter): Code-Labor beginnt bei Stufe 1 (Kampagne von vorn), die Bruch-Bäckerei ebenfalls. */
  K.FIXED_START = { 'code-seq': 1, 'code-loop': 1, 'code-if': 1, 'code-func': 1,
    // Bruch-Bäckerei: der Lehrplan Klasse 4 verlangt nur Hälfte, Viertel und Dreiviertel (Stufe 1 und 2); Drittel bis Zehntel sind Vorgriff und werden erreicht, nicht vorausgesetzt
    brsehen: 1, brfaerben: 1, brvergl: 1, brmenge: 1, brganz: 1, brstrahl: 1,
    // English Corner: Englisch beginnt in Klasse 3, jedes Kind fängt bei Stufe 1 an (der schnelle Start hebt ein starkes Kind nach drei richtigen Aufgaben um zwei Stufen)
    enwort: 1, enhoer: 1, ensatz: 1, endialog: 1, enzahl: 1, enlesen: 1 };

  /* ---------------- Fertigkeits-Modell ---------------- */
  function root() {
    const p = LT.progress.profile;
    if (!p.k4 || typeof p.k4 !== 'object') p.k4 = { v: 1, skills: {} };
    if (!p.k4.skills || typeof p.k4.skills !== 'object') p.k4.skills = {};
    return p.k4;
  }
  /** Startstufe nach Alter des Kindes (Klasse 4: 9–10 Jahre → 3, ältere starten höher, jüngere tiefer). */
  K.startLevel = function () {
    let age = 0;
    try { age = (LT.profiles && LT.profiles.active() && LT.profiles.active().age) || 0; } catch (e) { age = 0; }
    if (age >= 12) return 5;
    if (age === 11) return 4;
    if (age && age <= 8) return 2;
    return 3;
  };
  /** Beruhigungszeit nach dem Aufbau einer Aufgabe: Ein zweiter Tipp (Doppeltippen) auf die richtige Antwort der Vorgängeraufgabe trifft sonst die neue Aufgabe
      und zählt dort als Fehler. Der Eingabebereich nimmt deshalb für `ms` (700) keine Berührung an (CSS .k4-settling: pointer-events none); Berührungen gehen ins Leere. */
  K.SETTLE_MS = 700;
  K.settle = function (node, ms) {
    if (!node || !node.classList) return;
    node.classList.add('k4-settling');
    setTimeout(() => { node.classList.remove('k4-settling'); }, ms == null ? K.SETTLE_MS : ms);
  };
  /** Mitternacht des Folgetags (ms) relativ zu `now` (Standard: jetzt). */
  const tomorrow = (now = Date.now()) => { const d = new Date(now); return new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1).getTime(); };
  /** Startstufe einer neuen Fertigkeit: die Altersstufe, bei einem Kind, das in anderen Fertigkeiten (≥ 3 Aufgaben) schon weiter ist,
      das Mittel dieser Fertigkeiten − 1 (ein starkes Kind muss nicht jede Fertigkeit von Stufe 3 aus hochspielen). */
  const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  K.initialLevel = function (key) {
    if (key && has(K.FIXED_START, key)) return K.FIXED_START[key]; // z. B. Code-Labor: jede Fertigkeit beginnt bei Stufe 1
    const base = K.startLevel();
    const played = Object.keys(root().skills).filter((k) => !has(K.FIXED_START, k)).map((k) => root().skills[k]).filter((r) => r && r.n >= 3 && Number.isFinite(Number(r.lv)));
    if (!played.length) return base;
    const mean = played.reduce((s, r) => s + Number(r.lv), 0) / played.length;
    return U.clamp(Math.max(base, Math.round(mean - 1)), 1, K.MAX_LEVEL);
  };

  /** Datensatz der Fertigkeit (lesend: Kopie; fehlt sie, mit Startstufe, ohne etwas zu speichern). */
  K.get = function (key) {
    const r = root().skills[key];
    if (r) return Object.assign({ lv: 1, n: 0, ok: 0, streak: 0, t: 0 }, r);
    return { lv: K.initialLevel(key), n: 0, ok: 0, streak: 0, t: 0 };
  };
  K.level = (key) => U.clamp(Math.round(K.get(key).lv) || 1, 1, K.MAX_LEVEL);
  K.skills = () => root().skills;

  /* Verzeichnis der Fertigkeiten der Lernspiele (Titel und Symbol für Missionen, Rekorde und den Elternbereich). Das Kopfrechen-Dojo und das
     Code-Labor haben eigene Verzeichnisse (K.dojo.byId, K.code.SKILL_INFO); weitere Lernspiele melden ihre Fertigkeiten mit
     K.registerSkills(spielId, [{ id, title, icon }]). */
  K.skillMeta = {};
  K.registerSkills = function (gameId, list) { list.forEach((s) => { K.skillMeta[s.id] = { id: s.id, title: s.title, icon: s.icon, game: gameId }; }); };
  K.skillInfo = function (key) {
    if (has(K.skillMeta, key)) return K.skillMeta[key];
    try { const d = K.dojo && K.dojo.byId(key); if (d) return d; } catch (e) { /* kein Dojo */ }
    return (K.code && K.code.SKILL_INFO && K.code.SKILL_INFO[key]) || null;
  };
  /** Fertigkeiten aller Lernspiele (Dojo und angemeldete; das Code-Labor ist ein Spiel und zählt nicht dazu). */
  K.learnSkillIds = () => (K.dojo && K.dojo.ids ? K.dojo.ids.slice() : []).concat(Object.keys(K.skillMeta));

  /**
   * Ergebnis einer Aufgabe melden (ok = auf Anhieb richtig). problem = { k, p } (Art + Parameter), damit eine
   * Fehlaufgabe morgen wiederkommt; wird eine fällige Aufgabe richtig gelöst, entfällt sie.
   * → { before, lv, change, jump } (change: +2, +1, 0, −1)
   */
  K.report = function (key, ok, problem, now = Date.now()) {
    const k4 = root();
    let r = k4.skills[key];
    if (!r) r = k4.skills[key] = { lv: K.initialLevel(key), n: 0, ok: 0, streak: 0, t: 0 };
    if (!Number.isFinite(Number(r.lv))) r.lv = K.initialLevel(key); // beschädigte Stufe (kaputte Importdatei) heilt sich selbst
    r.lv = U.clamp(Math.round(Number(r.lv)), 1, K.MAX_LEVEL);
    const before = r.lv;
    const prevMax = Math.max(Number(r.mx) || 0, Number(before) || 0); // höchste je erreichte Stufe (Hinweis „Stufe n“ nur bei einer neuen Höchststufe)
    r.n++;
    if (ok) r.ok++;
    r.streak = ok ? (r.streak > 0 ? r.streak + 1 : 1) : (r.streak < 0 ? r.streak - 1 : -1);
    let jump = 0;
    if (ok && r.streak >= K.UP_AFTER) { jump = r.n <= K.FAST_TASKS ? 2 : 1; r.lv = Math.min(K.MAX_LEVEL, r.lv + jump); r.streak = 0; }
    else if (!ok && r.streak <= -K.DOWN_AFTER) { r.lv = Math.max(1, r.lv - 1); r.streak = 0; }
    // Wiederholung: Fehler merken (morgen fällig), richtig gelöste Wiederholung vergessen
    const rep = Array.isArray(r.rep) ? r.rep : [];
    const same = (x) => problem && x && x.k === problem.k && JSON.stringify(x.p) === JSON.stringify(problem.p);
    if (problem && problem.k) {
      const i = rep.findIndex(same);
      if (ok) { if (i >= 0) rep.splice(i, 1); }
      else {
        if (i >= 0) rep.splice(i, 1);
        rep.push({ k: problem.k, p: problem.p });
        while (rep.length > K.REP_MAX) rep.shift();
        r.due = tomorrow(now);
      }
    }
    if (rep.length) r.rep = rep; else { delete r.rep; delete r.due; }
    r.t = now;
    r.mx = Math.max(prevMax, r.lv);
    try { if (LT.k4s) LT.k4s.onTask(key, !!ok, problem); } catch (e) { console.error(e); } // Sammeln und Ziele: Missionen, Abzeichen, Rekorde
    LT.progress.save(true);
    return { before, lv: r.lv, change: r.lv - before, jump, newMax: r.lv > prevMax };
  };

  /** Fällige Fehlaufgabe der Fertigkeit ({k,p}) oder null. */
  K.due = function (key, now = Date.now()) {
    const r = root().skills[key];
    if (!r || !Array.isArray(r.rep) || !r.rep.length || !(r.due <= now)) return null;
    return r.rep[0];
  };
  K.dueKeys = (keys, now = Date.now()) => keys.filter((k) => K.due(k, now));

  /** Spiel-Stufe = gerundeter Mittelwert der Fertigkeits-Stufen des Spiels (def.skillKeys), mindestens 1. */
  K.gameLevel = function (def) {
    const keys = (def && def.skillKeys) || [];
    if (!keys.length) return 1;
    const m = keys.reduce((s, k) => s + K.get(k).lv, 0) / keys.length;
    return U.clamp(Math.round(m), 1, (def && def.levels) || K.MAX_LEVEL);
  };

  /** Nächste Fertigkeit (gemischtes Training): nie zweimal dieselbe, fällige und schwächere bevorzugt. */
  K.pick = function (keys, { last = null, rnd = Math.random, now = Date.now() } = {}) {
    const cand = keys.length > 1 ? keys.filter((k) => k !== last) : keys.slice();
    const mean = keys.reduce((s, k) => s + K.get(k).lv, 0) / Math.max(1, keys.length);
    const w = cand.map((k) => {
      const r = K.get(k);
      return 1 + (K.due(k, now) ? 3 : 0) + (r.n === 0 ? 1.5 : 0) + (r.lv < mean - 0.5 ? 1 : 0);
    });
    let x = rnd() * w.reduce((s, v) => s + v, 0);
    for (let i = 0; i < cand.length; i++) { x -= w[i]; if (x <= 0) return cand[i]; }
    return cand[cand.length - 1];
  };

  /**
   * Eine Aufgabe erzeugen, die nicht den letzten `avoid` Fragetexten gleicht.
   * gen(): Aufgabe mit .q; recent: Array der letzten Fragetexte (wird ergänzt).
   */
  K.fresh = function (gen, recent, avoid = 3) {
    let t = gen();
    for (let i = 0; i < 40 && recent.slice(-avoid).includes(t.q); i++) t = gen();
    recent.push(t.q);
    if (recent.length > 12) recent.shift();
    return t;
  };

  /* ---------------- Zahlen: Wörter und Punkte ---------------- */
  const ONES = ['', 'ein', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht', 'neun', 'zehn', 'elf', 'zwölf', 'dreizehn', 'vierzehn', 'fünfzehn', 'sechzehn', 'siebzehn', 'achtzehn', 'neunzehn'];
  const TENS = ['', '', 'zwanzig', 'dreißig', 'vierzig', 'fünfzig', 'sechzig', 'siebzig', 'achtzig', 'neunzig'];
  function w100(n, last) {
    if (n === 1 && last) return 'eins';
    if (n < 20) return ONES[n];
    const t = Math.floor(n / 10), e = n % 10;
    return e ? ONES[e] + 'und' + TENS[t] : TENS[t];
  }
  function w1000(n, last) {
    const h = Math.floor(n / 100), r = n % 100;
    return (h ? ONES[h] + 'hundert' : '') + (r ? w100(r, last) : '');
  }
  /** Zahlwort: 0 bis 999 999 999 („dreihundertzwölftausendvierhundertsechs“, „zwei Millionen eintausend“). */
  K.words = function (n) {
    if (!Number.isInteger(n) || n < 0 || n > 999999999) return String(n);
    if (n === 0) return 'null';
    const mio = Math.floor(n / 1000000), tau = Math.floor((n % 1000000) / 1000), rest = n % 1000;
    let out = '';
    if (mio) out += (mio === 1 ? 'eine Million' : w1000(mio, true) + ' Millionen') + (tau || rest ? ' ' : '');
    if (tau) out += w1000(tau, false) + 'tausend';
    if (rest) out += w1000(rest, true);
    return out;
  };
  /** Zahl mit Tausenderpunkt: 1234567 → „1.234.567“ (unter 1000 ohne Punkt, negative mit echtem Minuszeichen). */
  K.fmt = function (n) {
    const neg = n < 0;
    const s = String(Math.abs(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    return (neg ? '−' : '') + s;
  };
  K.OP = { mul: '·', div: ':', sub: '−', add: '+' };

  /* ---------------- Zahlenblock ---------------- */
  /**
   * Zahlenblock für Touch. opts: { fields: ['', 'Rest'] (Beschriftungen, Standard ein Feld), sign, comma,
   *   maxLen (Ziffern je Feld, Standard 9), onSubmit(values: string[]) }
   * → { el, values(), numbers(), set(i, text), clear(), lock(bool), focus(i), press(key) }
   * Tasten: Ziffern, ⌫ (löschen), ± / , (optional), OK (nächstes Feld bzw. abgeben).
   */
  K.keypad = function (opts = {}) {
    const labels = opts.fields && opts.fields.length ? opts.fields : [''];
    const maxLen = opts.maxLen || 9;
    const vals = labels.map(() => '');
    let active = 0;
    let locked = false;
    const root = el('div.k4-pad', { role: 'group', 'aria-label': 'Zahlenblock' });
    const disp = el('div.k4-fields');
    const fieldEls = labels.map((lab, i) => {
      const f = el('button.k4-field', { type: 'button', 'aria-label': lab ? 'Feld ' + lab : 'Antwort', on: { click: () => { if (!locked) focus(i); } } },
        lab ? el('span.k4-field-label', lab) : null, el('span.k4-field-val', { 'aria-live': 'polite' }));
      disp.appendChild(f);
      return f;
    });
    root.appendChild(disp);
    const shown = (s) => { const neg = s[0] === '-'; const [a, b] = s.replace('-', '').split(','); const g = a ? K.fmt(Number(a)) : ''; return (neg ? '−' : '') + (a && /^0\d/.test(a) ? a : g) + (b !== undefined ? ',' + b : ''); };
    function paint() {
      fieldEls.forEach((f, i) => {
        f.classList.toggle('on', i === active && !locked);
        f.classList.toggle('filled', !!vals[i]);
        f.querySelector('.k4-field-val').textContent = vals[i] ? shown(vals[i]) : ' ';
      });
    }
    function focus(i) { active = U.clamp(i, 0, labels.length - 1); paint(); }
    function press(key) {
      if (locked) return;
      let v = vals[active];
      if (/^\d$/.test(key)) { if (v.replace(/[-,]/g, '').length < maxLen) vals[active] = (v === '0' ? '' : v) + key; }
      else if (key === 'back') vals[active] = v.slice(0, -1);
      else if (key === 'sign' && opts.sign) vals[active] = v[0] === '-' ? v.slice(1) : '-' + v;
      else if (key === 'comma' && opts.comma && v && !v.includes(',') && v !== '-') vals[active] = v + ',';
      else if (key === 'ok') {
        const nextEmpty = vals.findIndex((x, i) => i !== active && !x && i > active);
        if (!vals[active] || vals[active] === '-') return; // leer oder nur Minus: noch keine Antwort
        if (nextEmpty >= 0) { focus(nextEmpty); return; }
        if (vals.every(Boolean)) { if (opts.onSubmit) opts.onSubmit(vals.slice()); return; }
        focus(vals.findIndex((x) => !x));
        return;
      }
      paint();
    }
    const KEYS = [['7', '7'], ['8', '8'], ['9', '9'], ['4', '4'], ['5', '5'], ['6', '6'], ['1', '1'], ['2', '2'], ['3', '3'],
      [opts.sign ? 'sign' : opts.comma ? 'comma' : '', opts.sign ? '±' : ','], ['0', '0'], ['back', '⌫']];
    const grid = el('div.k4-keys');
    KEYS.forEach(([k, label]) => {
      if (!k) { grid.appendChild(el('span.k4-key.is-empty', { 'aria-hidden': 'true' })); return; }
      grid.appendChild(el('button.k4-key' + (k === 'back' ? '.is-back' : ''), { type: 'button', 'data-key': k, 'aria-label': k === 'back' ? 'Löschen' : k === 'sign' ? 'Minus' : k === 'comma' ? 'Komma' : label, on: { click: () => press(k) } }, label));
    });
    root.appendChild(grid);
    const ok = el('button.k4-ok', { type: 'button', 'data-key': 'ok', on: { click: () => press('ok') } }, 'OK');
    root.appendChild(ok);
    // Tastatur zusätzlich (Tablet mit Tastatur, Entwickler, Tests)
    const onKey = (e) => {
      if (!root.isConnected) { if (root.dataset.seen) document.removeEventListener('keydown', onKey); return; }
      root.dataset.seen = '1';
      if (locked || e.ctrlKey || e.metaKey || e.altKey) return;
      const t = e.target;
      if (t && /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) return;
      if (/^\d$/.test(e.key)) press(e.key);
      else if (e.key === 'Backspace') press('back');
      else if (e.key === 'Enter') { e.preventDefault(); press('ok'); }
      else if (e.key === ',' || e.key === '.') press('comma');
      else if (e.key === '-') press('sign');
    };
    document.addEventListener('keydown', onKey);
    paint();
    return {
      el: root,
      values: () => vals.slice(),
      numbers: () => vals.map((v) => (v === '' || v === '-' ? NaN : Number(v.replace(',', '.')))),
      set(i, text) { vals[i] = String(text); paint(); },
      clear() { vals.fill(''); active = 0; paint(); },
      lock(on) { locked = !!on; root.classList.toggle('is-locked', locked); paint(); },
      focus,
      press,
      destroy() { document.removeEventListener('keydown', onKey); },
    };
  };

  /* ---------------- Lint-Helfer für Aufgaben-Generatoren ---------------- */
  /**
   * Prüft eine Aufgabe auf das Schema { skill, lv, k, p, q, a, tip, key }:
   *  q Text (3..140 Zeichen, ohne undefined/NaN), a Zahl (ganz, 0..999999999) oder Zahlenliste, tip Text,
   *  lv 1..8, k Art, p Parameter (nur Zahlen/Texte), kein Fragetext mit Ergebnis darin.
   * → Liste der Fehler (leer = in Ordnung).
   */
  K.lint = {
    task(t) {
      const bad = [];
      if (!t || typeof t !== 'object') return ['keine Aufgabe'];
      if (typeof t.skill !== 'string' || !t.skill) bad.push('skill fehlt');
      if (!Number.isInteger(t.lv) || t.lv < 1 || t.lv > K.MAX_LEVEL) bad.push('lv ' + t.lv);
      if (typeof t.k !== 'string' || !t.k) bad.push('k fehlt');
      if (!t.p || typeof t.p !== 'object') bad.push('p fehlt');
      if (typeof t.q !== 'string' || t.q.length < 3 || t.q.length > 140) bad.push('q Länge');
      if (/undefined|NaN|null|\[object/.test(String(t.q) + String(t.tip))) bad.push('q/tip enthält undefined/NaN');
      const ans = Array.isArray(t.a) ? t.a : [t.a];
      if (!ans.length || ans.length > 2 || ans.some((x) => !Number.isInteger(x) || x < 0 || x > 999999999)) bad.push('a ' + JSON.stringify(t.a));
      if (typeof t.tip !== 'string' || t.tip.length < 8 || t.tip.length > 220) bad.push('tip Länge');
      return bad;
    },
    /** Duplikate direkt hintereinander (gleicher Fragetext) in einer Folge von Aufgaben. */
    repeats(list) {
      const out = [];
      for (let i = 1; i < list.length; i++) if (list[i].q === list[i - 1].q) out.push(i);
      return out;
    },
    /** Spiel-Definition: Pflichtfelder der Dojo-Fertigkeiten (id, title, icon, levels[8], gen, solve). */
    skill(s) {
      const bad = [];
      if (!s || !/^[a-z0-9-]+$/.test(s.id || '')) bad.push('id');
      if (!s.title || !s.icon) bad.push('title/icon');
      if (!Array.isArray(s.levels) || s.levels.length !== K.MAX_LEVEL) bad.push('levels');
      if (typeof s.gen !== 'function' || typeof s.solve !== 'function') bad.push('gen/solve');
      return bad;
    },
  };

  /* Klasse-4-Optik: nur sichtbar, wenn die Lernstufe passt (body.stage-k4 setzt progress.js) */
  K.active = () => LT.progress.stageRank() >= 2;
})();
