/* ==========================================================================
   LT.gym – Stationsrahmen für Klasse 4 bis 7 (Baustein B1, Plan docs/gymnasium/KONZEPT.md).
   Eine neue Station braucht nur Daten, Erzeuger und höchstens wenig eigene Oberfläche. Dateien: _zahl.js (exaktes Rechnen, Prüfen der
   Eingaben), _eingabe.js (Zahlenfeld), _typen.js (Aufgabentypen), _rahmen.js (diese: Runde, Karte, Rückmeldung, Wiederholung), css/gym.css.
   Lauffähiges Beispiel mit allen sechs Typen: tests/lib/gym-beispiel.js. Prüfen: node tests/lint-gym.js --station=ID [--datei=js/games/gym/x.js]

   EINBINDEN: eigene Datei js/games/gym/<name>.js (IIFE, klassisches Skript, kein Modul, kein Build), in index.html NACH _rahmen.js mit
   charset="utf-8". Die Insel (area) muss in js/core/areas.js (areaDefs) stehen; der Rahmen legt keine Insel an.

   ---------------------------------------------------------------- STATION
   LT.gym.station({
     id: 'm5-zahlen',                 // Spiel-Id (a-z, 0-9, -)
     title: 'Zahlenstrahl', icon: '📏',
     grade: 5,                        // 4 | 5 | 6 | 7
     area: 'mathe5',                  // Standard: 'mathe' + grade
     stages: ['klasse5'],             // Standard: ['klasse' + grade]
     parent: { skill, goal, tip },    // Elterntexte (die Stufentexte entstehen aus skills[].levels)
     card: { title, text: ['Absatz', …], example: ['1.234 = …'], pic: '<svg viewBox=…>' },   // Erklärkarte (überspringbar)
                                      // dazu optional cls: 'x-karte' (eigene Klasse der Karte für das CSS der Station)
     skills: [{                       // 1 bis 8 Fertigkeiten; bei mehreren wählt das Kind eine oder „Gemischt“
       id: 'm5-runden',               // eindeutig in der ganzen App (Speicherschlüssel in profile.k4.skills), mit Präfix m5-/d5-/…
       title: 'Runden', icon: '🎯',
       levels: ['…', …],            // genau 8 Texte: was Stufe 1 … 8 verlangt
       card: {…},                     // optional, sonst die Karte der Station
       gen(lv, R, fix) { return aufgabe; },
       solve(t) { return antwort; },  // optional, empfohlen: UNABHÄNGIGER Löser (liest die Aufgabe, nicht den Erzeuger) → given, siehe unten
       minVariety: 8,                 // optional: so viele verschiedene Aufgaben verlangt lint je Stufe (bei 40 Versuchen)
       start: 2,                      // optional: Startstufe (Standard 2). Zurück geht es bis Stufe 2, bei Start 2 bis Stufe 1.
                                      // Klasse 4 ohne start: Einstieg nach Alter und Können wie bei allen Klasse-4-Spielen (LT.k4.initialLevel).
       frueher: { 'alte-art': (R, fix, lv) => aufgabe }, // optional: Erzeuger abgelöster Arten (Schlüssel = altes aufgabe.k). Sie werden
                                      // nicht mehr gezogen, bauen aber gespeicherte Fehlaufgaben genau so wieder auf, wie sie waren.
     }],
   });                                // eigene Aufgabentypen vorher mit LT.gym.type(…) anmelden

   ---------------------------------------------------------------- ERZEUGER gen(lv, R, fix)
   lv 1..8. R ist der EINZIGE Zufall: R.int(a,b) (beide inklusive), R.pick(liste), R.chance(p), R.shuffle(liste) (Kopie), R.sample(liste,n),
   R.next() [0,1). Kein Math.random, kein Date: aus demselben Startwert muss dieselbe Aufgabe entstehen (so kommt eine falsch gelöste
   Aufgabe am Folgetag wieder). Wählt der Erzeuger einen Eintrag aus gepflegten Daten, gibt er ihm aufgabe.id (Text); beim Wiederholen
   steht sie in fix.id (dann genau diesen Eintrag nehmen: die Daten dürfen wachsen). Dabei gleich viele Zufallszahlen ziehen wie ohne
   fix.id (sonst ist z. B. anders gemischt): let e = R.pick(daten); if (fix.id) e = daten.find((x) => x.id === fix.id) || e;
   Die Prüfung (LT.gym.lint) merkt Verstöße. null zurückgeben = „neu versuchen“.
   Nicht setzen: skill, lv, seed, p (macht der Rahmen).

   ---------------------------------------------------------------- AUFGABE (gemeinsame Felder)
     type   'choice' | 'order' | 'match' | 'tap' | 'input' | 'cloze'
     k      kurze Art (z. B. 'runden-groesste')
     q      Frage (3 bis 400 Zeichen; {3/4} wird gestapelt gezeigt, '\n' bricht um). Gemischte Zahl: '2 {3/4}'
     tip    PFLICHT: Regel/Denkanstoß nach dem ersten Fehler, ohne die Lösung (8 bis 300 Zeichen)
     sol    PFLICHT: Erklärung des Lösungswegs, erscheint mit der Lösung (8 bis 400 Zeichen)
     explain(given, res) → Text | null    optional: Erklärung genau zu dieser falschen Antwort (welcher Schritt, welche Regel);
            res = { code, wrong, why }. Ohne explain: why der Aufgabe, sonst Standardsatz des Typs.
     pic    optional: eigene Zeichnung '<svg viewBox="…">…</svg>' über der Antwort (ohne Skript, ohne fremde Verweise)
     say    optional: Text für „Vorlesen“ (sonst q)        tries  optional 1|2 (Versuche vor der Lösung, Standard 2)
     Zahlen in Antworten NIE als Gleitkommazahl: ganze Zahl oder Text ('1,5', '-3/4', '2 1/3').

   JE TYP (a = richtige Antwort; given = Format, das check/solve/explain sehen):
     choice  options: ['A','B'] oder [{ v, text, svg, label, why }], a: 'A' (eine; Antippen gibt ab) oder ['A','C'] (mehrere; „Fertig“),
             shuffle: false (Reihenfolge behalten). Bei nur zwei Antworten kommt die Lösung nach dem ersten Fehler. given: Text | Liste
     order   items: ['…'] oder [{ v, text, svg, label }] (3 bis 9), a: [v …] richtige Reihenfolge, alt: [[v …]] weitere gültige,
             accept(liste) → bool (statt a/alt), ends: ['kleinste','größte'], sep: ' < ' (Anzeige der Lösung). given: [v …]
     match   left: [...], right: [...] (Einträge wie oben), a: { linksV: rechtsV }, reuse: true (Körbe; automatisch, wenn right kürzer
             ist oder a Werte doppelt nutzt), why: { linksV: Text }. given: { linksV: rechtsV }
     tap     svg: '<svg viewBox=…>… <g data-hit="id">…</g> …</svg>' (antippbare Flächen mit data-hit; mindestens 44 px auf dem Schirm,
             dazu darf ein unsichtbares <rect fill="transparent"> dienen; auf 375 px Breite ist das Bild rund 315 px breit, also höchstens
             6 Flächen nebeneinander), a: 'id' | ['id', …], labels: { id: 'Text' } (für jedes
             data-hit, ohne die Lösung zu verraten), why: { id: Text }, sofort: true (ohne „Fertig“). given: 'id' | ['id', …]
     input   ein Feld: a, form: 'any'|'int'|'dec'|'frac'|'mixed', reduced: true, unit: 'm', units: ['cm','m','km'], exactUnit, tol,
             accept(q, parsed), keys: ['minus','comma','frac','mixed'] (sonst nach form), why: { code: Text }. given: Text ('2,5 km')
             mehrere Felder (höchstens 3): fields: [{ label: 'x', a, …wie oben }], accept([q…], [parsed…]) (Eigenschaft). given: [Text …]
             Die Regeln (gleichwertig, Form, Kürzen, Einheit) und die Fehlercodes stehen im Kopf von _zahl.js. Tasten dürfen nie von der
             Lösung abhängen (kein Minus nur dann, wenn das Ergebnis negativ ist).
     cloze   text: 'Die Zahl [[0]] ist der [[1]].', gaps: [{ a: 'Text' | ['gültig', 'auch gültig'], options: ['…'] (Wörter nur dieser
             Lücke), typed: true (tippen), caseSensitive: true, why: Text | { falschesWort: Text } }], bank: ['…'] (Wortspeicher für alle
             Lücken ohne options; ohne bank und options wird getippt). given: [Text …]

   EIGENER TYP: LT.gym.type('name', { lint, check, solution, wrong, solutionText, say, tries?, widget }) – Schnittstelle im Kopf von _typen.js.

   ---------------------------------------------------------------- WAS DER RAHMEN SELBST TUT
   Runde zu 8 Aufgaben; Fertigkeit wählen; Erklärkarte vor der ersten Aufgabe (überspringbar, über „Erklärung“ wieder zu öffnen);
   In „Gemischt“ kommt vorweg die Karte der Station (def.card), „Erklärung“ zeigt immer die Karte der Fertigkeit, die gerade dran ist.
   richtig → nächste Aufgabe; falsch → Erklärung + Tipp, zweiter Versuch; wieder falsch → Lösung + Weg, „Weiter“. Nach jedem Fehler nehmen
   Feld und „Weiter“ einen Moment (RUHE_MS) nichts an: Ein doppelter Tipp auf „Fertig“ träfe sonst, was dort gerade hingerutscht ist. Stufe 1..8 je Fertigkeit
   (LT.k4: Start Stufe 2, +1 nach drei richtigen, −1 nach zwei falschen), Fehlaufgaben am Folgetag („Wiederholung“). Vorlesen nur auf
   Antippen und nur mit der Gerätestimme. Missionen, Abzeichen, Rekorde wie bei den Klasse-4-Lernspielen.

   HILFEN: LT.gym.build(station, skill, lv, startwert, fix) → Aufgabe; LT.gym.lint(station, { n }) → { bad, count, rows };
   LT.gym.zahl (_zahl.js); LT.gym.rich(text) / spoken(text); LT.gym.rng(startwert);
   LT.gym.wortbreite(texte, rem) → px des längsten Worts (für Spalten, in denen kein Wort zerreißen darf).
   ========================================================================== */
(function () {
  'use strict';
  const LT = window.LT;
  const U = LT.util;
  const el = U.el;
  const K = LT.k4;
  const G = (LT.gym = LT.gym || {});

  G.stations = G.stations || {};
  G.ROUNDS = 8;
  G.START_LEVEL = 2;
  const VARIETY = 8;

  /* ---------------- Zufall mit Startwert ---------------- */
  G.rng = function (seed) {
    let a = (Number(seed) ^ 0x9e3779b9) >>> 0;
    const next = () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    const R = {
      seed,
      next,
      int: (lo, hi) => lo + Math.floor(next() * (hi - lo + 1)),
      pick: (arr) => arr[Math.floor(next() * arr.length)],
      chance: (p) => next() < p,
      shuffle(arr) { const x = arr.slice(); for (let i = x.length - 1; i > 0; i--) { const j = Math.floor(next() * (i + 1)); const y = x[i]; x[i] = x[j]; x[j] = y; } return x; },
      sample: (arr, n) => R.shuffle(arr).slice(0, n),
    };
    return R;
  };
  const newSeed = () => U.rand(2147483646) + 1;

  /* ---------------- Aufgaben bauen ---------------- */
  const stationOf = (s) => (typeof s === 'string' ? G.stations[s] : s);
  const skillOf = (def, id) => def.skills.find((s) => s.id === id);
  G.build = function (station, skillId, lv, seed, fix) {
    const def = stationOf(station), skill = def && skillOf(def, skillId);
    if (!skill) throw new Error('unbekannte Station oder Fertigkeit: ' + skillId);
    const old = fix && skill.frueher && Object.prototype.hasOwnProperty.call(skill.frueher, fix.k) ? skill.frueher[fix.k] : null;
    const R = G.rng(seed), f = fix && fix.id != null ? { id: fix.id } : {};
    const t = old ? old(R, f, lv) : skill.gen(lv, R, f);
    if (!t) return null;
    t.skill = skill.id;
    t.lv = lv;
    t.seed = seed;
    t.p = { lv, s: seed };
    if (t.id != null) t.p.id = String(t.id);
    return t;
  };
  /** Sichtbarer Inhalt (ohne Startwert und Stufe): für „nicht zweimal dieselbe“ und die Vielfalt-Prüfung. */
  const sig = (t) => JSON.stringify(t, (k, v) => (k === 'seed' || k === 'p' || k === 'lv' ? undefined : v));
  function freshTask(def, skillId, lv, recent) {
    let t = null, err = null;
    for (let i = 0; i < 40; i++) {
      try {
        const c = G.build(def, skillId, lv, newSeed());
        if (!c) continue;
        t = c;
        if (!recent.slice(-4).includes(sig(c))) break;
      } catch (e) { err = e; if (i > 4) break; }
    }
    if (!t) throw err || new Error('keine Aufgabe: ' + skillId);
    return t;
  }
  /** Fällige Fehlaufgabe wieder aufbauen; geht das nicht (Erzeuger geändert), wird sie vergessen. → { t, problem } | null */
  function dueTask(def, skillId) {
    const due = K.due(skillId);
    if (!due) return null;
    const p = due.p || {};
    let t = null;
    try {
      if (Number.isInteger(p.lv) && p.lv >= 1 && p.lv <= K.MAX_LEVEL && Number.isFinite(p.s)) t = G.build(def, skillId, p.lv, p.s, Object.assign({}, p, { k: due.k }));
      if (t && G.lintTask(t).length) t = null;
    } catch (e) { t = null; console.warn('Wiederholung nicht aufbaubar', skillId, e); }
    if (!t) {
      K.forgetDue(skillId);
      return null;
    }
    t.review = true;
    return { t, problem: due };
  }

  /* ---------------- Prüfen und Erklären ---------------- */
  const textBad = (s, lo, hi) => typeof s !== 'string' || s.length < lo || s.length > hi || /undefined|NaN|\[object/.test(s);
  G.lintTask = function (t) {
    if (!t || typeof t !== 'object') return ['keine Aufgabe'];
    const bad = [];
    const type = G.types[t.type];
    if (!type) return ['unbekannter Typ ' + t.type];
    if (typeof t.k !== 'string' || !t.k) bad.push('k fehlt');
    if (textBad(t.q, 3, 400)) bad.push('q (3 bis 400 Zeichen)');
    if (textBad(t.tip, 8, 300)) bad.push('tip (8 bis 300 Zeichen)');
    if (textBad(t.sol, 8, 400)) bad.push('sol (8 bis 400 Zeichen)');
    if (t.pic != null && G.svgBad(t.pic)) bad.push('pic: ' + G.svgBad(t.pic));
    try { bad.push(...type.lint(t)); } catch (e) { bad.push('lint: ' + e.message); }
    return bad;
  };
  G.check = (t, given) => G.types[t.type].check(t, given);
  /** Erklärung zum Fehler: explain der Aufgabe, sonst why, sonst der Standardsatz des Typs. */
  G.explain = function (t, res, given) {
    let s = null;
    if (typeof t.explain === 'function') { try { s = t.explain(given, res); } catch (e) { console.error(e); } }
    return s || res.why || G.types[t.type].say(t, res);
  };
  const triesOf = (t) => t.tries || (G.types[t.type].tries ? G.types[t.type].tries(t) : 2);
  /** Diese Codes heißen „noch nicht fertig eingegeben“: kein Fehlversuch. */
  const INCOMPLETE = { leer: 'Tippe erst deine Antwort ein.', unvollstaendig: 'Deine Eingabe ist noch nicht fertig.', format: 'Diese Eingabe kann ich nicht lesen.',
    nenner0: 'Unter dem Bruchstrich darf keine 0 stehen.', 'einheit-fehlt': 'Wähle noch die Einheit.' };

  /* ---------------- Station anmelden ---------------- */
  function cardBad(c) {
    if (!c) return null;
    const text = [].concat(c.text || []);
    if (!c.title || !text.length || text.some((x) => textBad(x, 3, 400))) return 'Karte: title und text';
    if (c.pic && G.svgBad(c.pic)) return 'Karte pic: ' + G.svgBad(c.pic);
    return null;
  }
  G.lintStation = function (def) {
    const bad = [];
    if (!def || !/^[a-z0-9-]+$/.test(def.id || '')) return ['id'];
    if (!def.title || !def.icon) bad.push('title/icon');
    if (![4, 5, 6, 7].includes(def.grade)) bad.push('grade 4, 5, 6 oder 7');
    const p = def.parent || {};
    if (!p.skill || !p.goal || !p.tip) bad.push('parent: skill, goal, tip');
    const skills = def.skills || [];
    if (!skills.length || skills.length > 8) bad.push('skills: 1 bis 8');
    if (new Set(skills.map((s) => s.id)).size !== skills.length) bad.push('skills: id doppelt');
    skills.forEach((s) => {
      if (!/^[a-z0-9-]+$/.test(s.id || '')) bad.push('skill id ' + s.id);
      const other = s.id && K.skillInfo(s.id);
      if (other && other.game !== def.id) bad.push('skill id schon vergeben: ' + s.id);
      if (!s.title || !s.icon) bad.push(s.id + ': title/icon');
      if (!Array.isArray(s.levels) || s.levels.length !== K.MAX_LEVEL || s.levels.some((x) => !x)) bad.push(s.id + ': levels (8 Texte)');
      if (typeof s.gen !== 'function') bad.push(s.id + ': gen fehlt');
      if (!s.card && !def.card) bad.push(s.id + ': Erklärkarte fehlt');
      if (cardBad(s.card)) bad.push(s.id + ' ' + cardBad(s.card));
    });
    if (cardBad(def.card)) bad.push(cardBad(def.card));
    return bad;
  };
  G.station = function (def) {
    const bad = G.lintStation(def);
    if (bad.length) throw new Error('LT.gym.station ' + ((def && def.id) || '?') + ': ' + bad.join('; '));
    G.stations[def.id] = def;
    const ids = def.skills.map((s) => s.id);
    K.registerSkills(def.id, def.skills);
    // ab Klasse 5 fester Start, nicht nach Alter oder Klasse-4-Schnitt; Klasse 4 steigt nach Alter und Können ein (LT.k4.initialLevel)
    def.skills.forEach((s) => { if (def.grade >= 5 || s.start) K.FIXED_START[s.id] = s.start || G.START_LEVEL; });
    const p = def.parent;
    LT.registerGame({
      id: def.id,
      area: def.area || 'mathe' + def.grade,
      title: def.title,
      icon: def.icon,
      levels: K.MAX_LEVEL,
      rounds: G.ROUNDS,
      grade: def.grade,
      stages: def.stages || ['klasse' + def.grade],
      adaptive: 'k4',
      noDemo: true,
      noFlowUp: true, // die Stufe kommt aus LT.k4; die Engine kündigt keine eigene Knobel-Aufgabe an
      geraeteStimme: true, // 🔊 liest nur mit der Stimme des Geräts
      skillKeys: ids,
      parent: {
        skill: p.skill,
        goal: p.goal,
        tip: p.tip,
        levels: Array.from({ length: K.MAX_LEVEL }, (_, i) => `Stufe ${i + 1}: ` + def.skills.map((s) => `${s.title} – ${s.levels[i]}`).join(' | ')),
      },
      task: (ctx) => task(def, ctx),
    });
    return def;
  };

  /* ---------------- Oberfläche ---------------- */
  const rich = (text) => G.rich(text);
  const button = (cls, content, on, attrs) => el('button' + cls, Object.assign({ type: 'button', on: { click: on } }, attrs || {}), content);
  const say = (text) => LT.speech.say(G.spoken(text), { force: true, device: true });
  const sayButton = (getText) => button('.gy-tool.say-btn', [U.emoji('🔊'), el('span', 'Vorlesen')], () => say(getText()), { 'data-act': 'say' });
  const pips = (lv) => {
    const w = el('span.k4-pips', { 'aria-hidden': 'true' });
    for (let i = 1; i <= K.MAX_LEVEL; i++) w.appendChild(el('i' + (i <= lv ? '.on' : '')));
    return w;
  };
  const svgBox = (cls, svg) => { const d = el(cls); d.innerHTML = svg; return d; };

  function pickScreen(def, ctx) {
    return new Promise((resolve) => {
      const box = el('div.k4-pick.gy-pick');
      const mix = button('.k4-mix', [U.emoji('🎲'), el('span.k4-mix-text', el('b', 'Gemischt'), el('small', 'Fällige Wiederholungen und schwächere Fertigkeiten zuerst'))], () => done(null));
      const grid = el('div.k4-skills');
      def.skills.forEach((s) => {
        const lv = K.level(s.id);
        grid.appendChild(button('.k4-skill', [U.emoji(s.icon), el('span.k4-skill-name', s.title), el('span.k4-skill-lv', `Stufe ${lv}`), pips(lv)], () => done(s.id), { 'data-skill': s.id, 'aria-label': `${s.title}, Stufe ${lv} von 8` }));
      });
      box.appendChild(el('h2.k4-pick-title', 'Was möchtest du üben?'));
      box.appendChild(mix);
      box.appendChild(grid);
      ctx.stage.classList.add('scroll');
      ctx.stage.appendChild(box);
      ctx.setInstruction('Wähle eine Fertigkeit oder „Gemischt“.');
      ctx.testSolve(() => mix.click());
      ctx.markTest(mix);
      function done(id) {
        if (!ctx.active) return;
        LT.sfx.play('pop');
        box.remove();
        ctx.stage.scrollTop = 0;
        resolve(id);
      }
    });
  }

  /** So lange nehmen Feld und „Weiter“ nach einem Fehler nichts an. */
  const RUHE_MS = 500;
  /** Tastatur dazu (K.settle sperrt nur Berührungen): Der Knopf hat gleich den Fokus. Ein zweites oder gehaltenes Enter vom Abgeben löst ihn nicht aus. */
  function ruhigeTaste(knopf, bereich) {
    const zu = (e) => { if ((e.key === 'Enter' || e.key === ' ') && (e.repeat || bereich.classList.contains('k4-settling'))) e.preventDefault(); };
    knopf.addEventListener('keydown', zu);
    knopf.addEventListener('keyup', zu);
  }

  /** Erklärkarte; löst auf, wenn das Kind sie schließt. */
  function cardView(ctx, card, label, onClose) {
    const text = [].concat(card.text || []);
    const examples = [].concat(card.example || []);
    const go = button('.k4-next.gy-go-card', label, () => { if (!ctx.active) return; box.remove(); ctx.stage.scrollTop = 0; onClose(); }, { 'data-act': 'start' });
    const box = el('div.gy-card' + (card.cls ? '.' + card.cls : ''), { role: 'region', 'aria-label': 'Erklärung' },
      el('h2.gy-card-title', card.title),
      ...text.map((t) => el('p', ...rich(t))),
      card.pic ? svgBox('div.gy-pic', card.pic) : null,
      examples.length ? el('div.gy-example', ...examples.map((t) => el('div', ...rich(t)))) : null,
      el('div.gy-card-actions', sayButton(() => [card.title].concat(text, examples).join('. ')), go));
    ctx.stage.classList.add('scroll');
    ctx.stage.appendChild(box);
    ctx.stage.scrollTop = 0;
    ctx.setInstruction(G.spoken([card.title].concat(text).join('. ')));
    K.settle(box, 350);
    ruhigeTaste(go, box);
    return { box, go };
  }

  async function task(def, ctx) {
    const R = ctx.round;
    const ids = def.skills.map((s) => s.id);
    if (!R.recent) {
      R.recent = []; R.last = null; R.skill = undefined; R.shown = {};
      // auf Handys liegt Flo sonst über Text und Tasten (css/gym.css blendet ihn dort aus, solange die Station läuft)
      document.body.classList.add('gy-run');
      ctx.onCleanup(() => document.body.classList.remove('gy-run'));
    }
    if (R.skill === undefined) {
      R.skill = ids.length > 1 ? await pickScreen(def, ctx) : ids[0];
      if (!ctx.active) return;
    }
    const skillId = R.skill || K.pick(ids, { last: R.last });
    R.last = skillId;
    const skill = skillOf(def, skillId);
    const card = R.skill === null && def.card ? def.card : skill.card || def.card;
    const cardKey = card === def.card ? '' : skillId;
    if (!R.shown[cardKey]) {
      R.shown[cardKey] = true;
      await new Promise((resolve) => {
        const c = cardView(ctx, card, 'Los geht’s', resolve);
        ctx.testSolve(() => c.go.click());
        ctx.markTest(c.go);
      });
      if (!ctx.active) return;
    }

    const repeat = dueTask(def, skillId);
    let t = repeat && !R.recent.slice(-3).includes(sig(repeat.t)) ? repeat.t : null;
    const problem = t ? repeat.problem : null;
    if (!t) t = freshTask(def, skillId, K.level(skillId), R.recent);
    R.recent.push(sig(t));
    if (R.recent.length > 12) R.recent.shift();
    await show(def, ctx, skill, t, problem);
  }

  async function show(def, ctx, skill, t, problem) {
    const type = G.types[t.type];
    const lv = K.level(skill.id);
    let busy = false, resolveTask;
    const finished = new Promise((r) => { resolveTask = r; });
    ctx.stage.classList.add('scroll');

    const wrap = el('div.gy-wrap.is-' + t.type + (t.pic ? '.has-pic' : ''));
    const help = button('.gy-tool', [U.emoji('❓'), el('span', 'Erklärung')], () => openCard(), { 'data-act': 'card' });
    const head = el('div.gy-head',
      el('div.k4-chip', U.emoji(skill.icon), el('span.k4-chip-name', skill.title), el('span.k4-chip-lv', `Stufe ${lv}`), pips(lv),
        problem ? el('span.k4-chip-review', 'Wiederholung') : null),
      el('div.gy-tools', help, sayButton(() => t.say || t.q)));
    const q = el('div.k4-q.gy-q' + (t.q.length > 140 ? '.is-xlong' : t.q.length > 60 ? '.is-long' : ''), { role: 'heading', 'aria-level': '2' }, ...rich(t.q));
    const fb = el('div.k4-fb.gy-fb', { role: 'status', 'aria-live': 'polite' });
    const feedback = (kind, ...kids) => {
      fb.className = 'k4-fb gy-fb' + (kind ? ' is-' + kind : '');
      U.clear(fb);
      U.append(fb, kids);
      if (kids.length) toView(kind === 'tip');
    };
    /* Nur die Bühne scrollt: zuerst muss die Rückmeldung ins Bild (sie kann darunter oder, nach dem Scrollen zum Knopf „Fertig“, darüber
       liegen). Soll das Kind noch einmal antworten, kommen außerdem Tasten bzw. Antworten so weit mit, wie es geht; stehen sie in einer
       eigenen Spalte daneben (Querformat) und passen ins Bild, bleiben sie dort beim Scrollen stehen. „Weiter“ klebt unten (.gy-foot),
       diese Höhe zählt nicht zum sichtbaren Bereich. */
    const toView = (withKeys) => requestAnimationFrame(() => {
      const st = ctx.stage, view = st.getBoundingClientRect(), foot = wrap.querySelector('.gy-foot');
      const h = view.height - (foot ? foot.offsetHeight : 0);
      const span = (n) => { const r = n.getBoundingClientRect(), top = r.top - view.top + st.scrollTop; return { top, bottom: top + r.height, height: r.height }; };
      // so wenig wie möglich scrollen, bis der Bereich ganz sichtbar ist; ist er höher als das Bild, zählt sein Anfang
      const fit = (y, r) => { const max = r.top - 8, min = Math.min(max, r.bottom + 8 - h); return Math.max(min, Math.min(y, max)); };
      const beside = side.getBoundingClientRect().left >= main.getBoundingClientRect().right - 2;
      side.classList.toggle('is-stick', beside && side.offsetHeight <= h);
      let y = st.scrollTop;
      const keys = span(side);
      if (withKeys && keys.height && !side.classList.contains('is-stick')) y = fit(y, keys);
      st.scrollTop = Math.max(0, fit(y, span(fb)));
    });
    const api = {
      R: G.rng(t.seed + 1),
      ctx,
      submit: (given) => submit(given),
      hint: (text) => feedback('tip', el('span', text)),
    };
    const w = type.widget(t, api);
    const main = el('div.gy-main', q, t.pic ? svgBox('div.gy-pic', t.pic) : null, w.view || null, fb);
    const side = el('div.gy-side', w.el || null);
    wrap.appendChild(head);
    wrap.appendChild(main);
    wrap.appendChild(side);
    ctx.stage.appendChild(wrap);
    ctx.stage.scrollTop = 0;
    ctx.setInstruction(G.spoken(t.say || t.q));
    ctx.testSolve(() => w.auto());
    if (LT.config.test) G.now = { task: t, widget: w };
    if (w.view) K.settle(w.view);
    K.settle(side); // Doppeltippen auf die letzte Antwort darf die neue Aufgabe nicht treffen

    function openCard() {
      if (!ctx.active || wrap.hidden) return;
      wrap.hidden = true;
      const c = cardView(ctx, skill.card || def.card, 'Zurück zur Aufgabe', () => { wrap.hidden = false; ctx.setInstruction(G.spoken(t.say || t.q)); });
      c.go.focus({ preventScroll: true });
    }

    async function submit(given) {
      if (busy || !ctx.active) return;
      const res = type.check(t, given);
      if (!res.ok && INCOMPLETE[res.code]) { api.hint(INCOMPLETE[res.code]); return; }
      busy = true;
      if (res.ok) {
        w.lock(true);
        feedback('ok', el('b', 'Richtig!'));
        await ctx.correct(q, { praise: false, say: '' });
        resolveTask();
        return;
      }
      const n = await ctx.wrong(q, { say: '', keep: true });
      if (!ctx.active) return;
      const why = G.explain(t, res, given);
      if (n < triesOf(t)) {
        w.reset(res);
        [w.view, w.el].forEach((n) => K.settle(n, RUHE_MS)); // mit dem Tipp rutscht das Feld: Der zweite Tipp eines Doppeltipps träfe etwas anderes
        wrap.classList.add('is-hint');
        feedback('tip', el('b', 'Noch nicht. '), ...rich(why), el('br'), el('b', 'Tipp: '), ...rich(t.tip));
        ctx.timeout(() => { busy = false; }, RUHE_MS); // ein schneller zweiter Tipp soll nicht gleich wieder abgeben
        return;
      }
      w.lock(true);
      wrap.classList.add('is-hint', 'is-miss');
      w.reveal();
      feedback('miss', el('b', 'Noch nicht. '), ...rich(why), el('br'), el('b', 'Die Lösung: '), el('span.gy-sol', ...rich(type.solutionText(t))), el('br'), ...rich(t.sol));
      const next = button('.k4-next', 'Weiter', () => resolveTask(), { 'data-act': 'next' });
      const foot = el('div.gy-foot', next); // klebt am unteren Rand: auch bei langer Erklärung ohne Wischen zu sehen
      K.settle(foot, RUHE_MS); // „Weiter“ liegt oft genau unter dem Finger auf „Fertig“: Ein Doppeltipp wischte die Lösung weg, bevor das Kind sie gesehen hat
      ruhigeTaste(next, foot);
      wrap.appendChild(foot);
      ctx.testSolve(() => next.click());
      ctx.markTest(next);
      next.focus({ preventScroll: true });
    }

    await finished;
    if (!ctx.active) return;
    const firstTry = ctx.wrongCount === 0;
    const rep = K.report(skill.id, firstTry, { k: problem ? problem.k : t.k, p: problem ? problem.p : t.p, review: !!problem });
    ctx.track(skill.id, firstTry);
    if (rep.change > 0 && rep.newMax && ctx.active) LT.ui.toast(`Stufe ${rep.lv} in „${skill.title}“`, 1800, { say: false });
  }

  /* ---------------- Eigenschaftsprüfung einer Station ---------------- */
  /** n Aufgaben je Fertigkeit und Stufe aus festen Startwerten. → { bad: [Text], count, rows: [[skill, lv, verschiedene]] } */
  G.lint = function (station, o = {}) {
    const def = stationOf(station), n = o.n || 40, bad = [], rows = [];
    if (!def) return { bad: ['unbekannte Station ' + station], count: 0, rows };
    bad.push(...G.lintStation(def));
    let count = 0;
    for (const s of def.skills) {
      for (let lv = 1; lv <= K.MAX_LEVEL; lv++) {
        const seen = new Set();
        let made = 0;
        for (let i = 0; i < n; i++) {
          const seed = lv * 100003 + i * 7919 + 1;
          const at = `${s.id} Stufe ${lv} Startwert ${seed}: `;
          try {
            const t = G.build(def, s.id, lv, seed);
            if (!t) continue;
            made++; count++;
            const l = G.lintTask(t);
            if (l.length) { bad.push(at + l.join(', ')); continue; }
            seen.add(sig(t));
            const type = G.types[t.type];
            const again = G.build(def, s.id, lv, seed, t.p);
            if (!again || sig(again) !== sig(t)) bad.push(at + 'nicht wiederholbar (gleicher Startwert, andere Aufgabe)');
            const right = type.solution(t);
            if (!type.check(t, right).ok) bad.push(at + 'eigene Lösung wird abgelehnt: ' + JSON.stringify(right));
            if (s.solve) { const g = s.solve(t); if (!type.check(t, g).ok) bad.push(at + 'Löser widerspricht: ' + JSON.stringify(g) + ' – ' + t.q); }
            const wrong = type.wrong(t);
            const res = type.check(t, wrong);
            if (res.ok) bad.push(at + 'falsche Antwort wird angenommen: ' + JSON.stringify(wrong));
            else {
              const why = G.explain(t, res, wrong);
              if (textBad(why, 3, 500)) bad.push(at + 'Erklärung zum Fehler fehlt oder ist kaputt: ' + why);
            }
            if (textBad(type.solutionText(t), 1, 500)) bad.push(at + 'Anzeige der Lösung kaputt');
          } catch (e) { bad.push(at + (e && e.message)); }
        }
        const need = Math.min(n, s.minVariety || VARIETY);
        if (seen.size < need) bad.push(`${s.id} Stufe ${lv}: nur ${seen.size} verschiedene Aufgaben (${made} gebaut, verlangt ${need})`);
        rows.push([s.id, lv, seen.size]);
      }
    }
    return { bad, count, rows };
  };
})();
