/* ==========================================================================
   Spiel „Schreib-Schmiede“ (Klasse 4, Deutsch): eigene Sätze schreiben und umbauen. Sechs Fertigkeiten mit je acht Stufen, fünf Aufgaben je Runde.
   Aufgaben und Prüfung: schreib-daten.js, schreib-kern.js, schreib-tasks.js (LT.k4.schreib). Schreibfeld: _schreibfeld.js. Aussehen: css/k4-schreiben.css.

   Ergebnis der Prüfung (S.check), höchstens eine Prüfung je Absenden:
     leer      noch keine Antwort: keine Wertung
     ok        richtig; gibt es noch etwas zu lesen (andere Fassung, Hinweis), geht es mit „Weiter“ weiter, sonst von selbst
     versehen  Tippfehler, Punkt vergessen …: kein Fehler; nach dem zweiten Mal zeigt die App die Schreibweise und übernimmt sie auf Knopfdruck
     auftrag   guter Satz, Vorgabe noch nicht erfüllt: beim ersten Mal kein Fehler, danach wie falsch
     falsch    bekannte Fehlerfassung: erst Tipp, dann eigener Satz, Lösung und Regel untereinander
     unklar    alles andere: wird NICHT gewertet; bekannte Fassungen und Regel, dazu „Ich ändere etwas“ oder „Neue Aufgabe“ (gleicher Platz in der Runde)
   Ab dem dritten „unklar“ einer Runde kommt die nächste Aufgabe in Bausteinform: Satzteile antippen (S.bau), das ist immer entscheidbar.

   Was das Kind schreibt, bleibt im Spiel: Gemerkt wird nur, welche Aufgabe falsch war ({k,p}). Angezeigt wird es nur als Text, nie als HTML.
   ========================================================================== */
(function () {
  'use strict';
  const LT = window.LT;
  const U = LT.util;
  const el = U.el;
  const K = LT.k4;
  const S = K.schreib;
  const ID = 'schreib-schmiede';

  K.registerSkills(ID, S.SKILLS);

  const btn = (cls, text, on, attrs) => el('button' + cls, Object.assign({ type: 'button', on: { click: on } }, attrs || {}), text);
  const pips = (lv) => {
    const w = el('span.k4-pips', { 'aria-hidden': 'true' });
    for (let i = 1; i <= K.MAX_LEVEL; i++) w.appendChild(el('i' + (i <= lv ? '.on' : '')));
    return w;
  };

  /* ---------------- Auswahl der Fertigkeit ---------------- */
  function pickScreen(ctx) {
    return new Promise((resolve) => {
      const mix = el('button.k4-mix', { type: 'button', on: { click: () => done(null) } },
        U.emoji('🎲'), el('span.k4-mix-text', el('b', 'Gemischt'), el('small', 'Fällige Wiederholungen und schwächere Fertigkeiten zuerst')));
      const box = el('div.k4-pick.ss-pick', el('h2.k4-pick-title', 'Was möchtest du üben?'), mix, el('div.k4-skills', S.SKILLS.map((s) => {
        const lv = K.level(s.id);
        return el('button.k4-skill', { type: 'button', 'data-skill': s.id, 'aria-label': `${s.title}, Stufe ${lv} von 8`, on: { click: () => done(s.id) } },
          U.emoji(s.icon), el('span.k4-skill-name', s.title), el('span.k4-skill-lv', `Stufe ${lv}`), pips(lv));
      })));
      ctx.stage.classList.add('scroll');
      ctx.stage.appendChild(box);
      ctx.stage.scrollTop = 0;
      ctx.setInstruction('Wähle eine Fertigkeit oder „Gemischt“.');
      ctx.testSolve(() => mix.click());
      ctx.markTest(mix);
      function done(id) {
        if (!ctx.active) return;
        LT.sfx.play('pop');
        box.remove();
        resolve(id);
      }
    });
  }

  /** Aufgabe nicht direkt wiederholen */
  function frisch(skill, recent) {
    let t = S.gen(skill, K.level(skill));
    for (let i = 0; i < 40 && recent.slice(-5).includes(t.key); i++) t = S.gen(skill, K.level(skill));
    return t;
  }

  /* ---------------- eine Aufgabe ---------------- */
  async function task(ctx) {
    const R = ctx.round;
    document.body.classList.add('ss-run'); // Handys: Flo macht Platz (css/k4-schreiben.css)
    ctx.onCleanup(() => document.body.classList.remove('ss-run'));
    if (!R.recent) { R.recent = []; R.last = null; R.skill = undefined; }
    if (R.skill === undefined) {
      R.skill = await pickScreen(ctx);
      if (!ctx.active) return;
    }
    const skill = R.skill || K.pick(S.ids, { last: R.last });
    R.last = skill;
    const due = K.due(skill);
    let t = null, review = false;
    if (due) {
      try { t = S.build(skill, due.k, due.p); review = true; } catch (e) { t = null; K.forgetDue(skill); }
      if (t && R.recent.slice(-3).includes(t.key)) { t = null; review = false; }
    }
    // „unklar“ und dann „Neue Aufgabe“: Ersatz im selben Platz der Runde, nichts wird gewertet
    let ergebnis = 'neu';
    while (ergebnis === 'neu') {
      if (!t) { t = frisch(skill, R.recent); review = false; }
      R.recent.push(t.key);
      if (R.recent.length > 14) R.recent.shift();
      const bau = !!R.bau, x = t;
      R.bau = false;
      ergebnis = await zeige(ctx, x, { review, bau, erste: R.recent.length === 1, melde: (ohneFehler) => werte(ctx, x, ohneFehler, review) });
      if (!ctx.active) return;
      if (ergebnis === 'neu') t = null;
    }
  }
  /** Ergebnis festhalten, sobald es feststeht (nicht erst nach „Weiter“). Gemerkt wird nur die Aufgabe, nie der getippte Text. */
  function werte(ctx, t, ohneFehler, review) {
    const rep = K.report(t.skill, ohneFehler, { k: t.k, p: t.p, review });
    ctx.track(t.skill, ohneFehler);
    if (rep.change > 0 && rep.newMax && ctx.active) LT.ui.toast(`Stufe ${rep.lv} in „${S.byId(t.skill).title}“`, 1800, { say: false });
  }

  /* ---------------- Bausteinform: Satzteile antippen statt schreiben ---------------- */
  /** Zerlegung wie in S.bau (schreib-tasks.js): Rede in Zeichen und Wortgruppen, sonst Satzteile */
  const zerlegt = (e) => (e.t.includes('„') ? e.t.match(/„|“|[:,.!?]|[^„“:,.!?]+/g).map((x) => x.trim()).filter(Boolean) : e.stuecke || e.t.replace(/\.$/, '').split(' '));
  /** → { node, wert(): Text, pruef(): Urteil, fertig(): alles gelegt, loese(), fest(an) } */
  function bausteine(t, onInput) {
    const b = S.bau(t);
    let zu = false;
    if (b.art === 'wahl') {
      let wahl = '';
      const l = b.stuecke.map((w) => btn('.ss-teil', w, () => { if (!zu) nimm(w); }, { 'aria-pressed': 'false', 'data-teil': w }));
      const nimm = (w) => { wahl = w; l.forEach((x, i) => { x.classList.toggle('is-an', b.stuecke[i] === w); x.setAttribute('aria-pressed', String(b.stuecke[i] === w)); }); onInput(w); };
      return { node: el('div.ss-bau', el('div.ss-vorrat', { role: 'group', 'aria-label': 'Zur Auswahl' }, l)), wert: () => wahl, pruef: () => S.bauCheck(t, wahl), fertig: () => !!wahl, loese: () => nimm(t.voll), fest(an) { zu = an; l.forEach((x) => { x.disabled = an; }); } };
    }
    const G = b.gruppen.map((teile, i) => {
      const g = { teile, liegt: [], linie: el('div.ss-linie', { role: 'group', 'aria-label': b.gruppen.length > 1 ? `Dein ${i + 1}. Satz` : 'Dein Satz' }), vorrat: el('div.ss-vorrat', { role: 'group', 'aria-label': 'Satzteile' }) };
      g.oben = teile.map((w, k) => btn('.ss-teil', w, () => { if (!zu) { g.liegt.push(k); male(g); if (g.liegt.length === teile.length) K.settle(node, 250); onInput(); } }, { 'data-teil': w }));
      U.append(g.vorrat, g.oben);
      return g;
    });
    function male(g) {
      U.clear(g.linie);
      if (!g.liegt.length) g.linie.appendChild(el('span.ss-leer', 'Tippe die Satzteile der Reihe nach an.'));
      g.liegt.forEach((k, j) => g.linie.appendChild(btn('.ss-teil.is-an', g.teile[k], () => { if (!zu) { g.liegt.splice(j, 1); male(g); onInput(); g.oben[k].focus({ preventScroll: true }); } }, { 'aria-label': g.teile[k] + ' zurücklegen' })));
      g.vorrat.classList.toggle('is-leer', g.liegt.length === g.teile.length); // alles gelegt: Der Platz rückt zusammen, „Prüfen“ kommt näher
      g.oben.forEach((x, k) => { x.disabled = zu || g.liegt.includes(k); x.classList.toggle('is-weg', g.liegt.includes(k)); });
    }
    G.forEach(male);
    const node = el('div.ss-bau', G.map((g, i) => el('div.ss-gruppe', G.length > 1 ? el('div.ss-nr', `${i + 1}. Satz`) : null, g.linie, g.vorrat)));
    const gelegt = () => G.map((g) => g.liegt.map((k) => g.teile[k]));
    return {
      node,
      wert: () => S.bauText(gelegt()),
      pruef: () => S.bauCheck(t, gelegt()),
      fertig: () => G.every((g) => g.liegt.length === g.teile.length),
      loese() {
        S.bauLoesung(t).forEach((e, i) => { const g = G[i]; g.liegt = []; zerlegt(e).forEach((w) => { g.liegt.push(g.teile.findIndex((x, k) => x === w && !g.liegt.includes(k))); }); male(g); });
        onInput();
      },
      fest(an) { zu = an; G.forEach((g) => { male(g); g.linie.querySelectorAll('button').forEach((x) => { x.disabled = an; }); }); },
    };
  }

  /** Bedienung mit dem Finger: Dann öffnet nur das Kind selbst die Tastatur */
  const grob = () => !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);

  /* ---------------- Vorlage ---------------- */
  /** „10 Uhr“ und „14.20 Uhr“ nicht am Zeilenende trennen */
  const fest = (x) => x.replace(/(\d) Uhr/g, '$1\u00a0Uhr');
  const MARKE = /^(\d+\.|[^:·]{2,14}:) (.+)$/;
  /** Der Satz vor und nach dem Wort, das ersetzt werden soll; null, wenn es nicht dasteht */
  function ersetzbar(t, satz) {
    const i = satz.search(new RegExp(`(^|[^a-zäöüß])${t.ersetze}(?![a-zäöüß])`)), k = i < 0 ? -1 : satz.indexOf(t.ersetze, i);
    return k < 0 ? null : [satz.slice(0, k), satz.slice(k + t.ersetze.length)];
  }
  /** Zeile der Vorlage; luecken sammelt die Lücken (dort steht mit, was das Kind schreibt) */
  function zeile(t, v, luecken) {
    const mitLuecke = (x) => x.split('___').reduce((l, y, i) => { if (i) { const n = el('span.ss-luecke', { role: 'img', 'aria-label': 'Lücke' }); luecken.push(n); l.push(n); } l.push(y); return l; }, []);
    if (v.a === 'blase') return el('div.ss-blase', el('div.ss-wer', el('b', v.wer), v.verb ? ` (${v.verb})` : null), el('div.ss-rede', v.t));
    if (v.a === 'stich') {
      const m = MARKE.exec(v.t);
      if (m) return el('div.ss-stich', el('b.ss-marke', m[1].replace(/:$/, '')), el('span', fest(m[2])));
      return el('div.ss-stich.ist-frei', v.t.split(' · ').map((x) => el('span.ss-zettel', fest(x))));
    }
    let kids = mitLuecke(v.t);
    const l = t.ersetze && v.a === 'arbeit' && ersetzbar(t, v.t); // das Wort, das ersetzt werden soll
    if (l) kids = [l[0], el('mark.ss-ersetze', t.ersetze), l[1]];
    return el('div.ss-zeile.is-' + v.a, kids);
  }

  /** Lösung zum Lesen: Bei einem einzelnen Wort steht der ganze Satz da, das Wort darin hervorgehoben */
  function loesung(t) {
    const neu = () => el('b.ss-neu', t.voll);
    const v = t.art !== 'satz' && t.vorlage.find((x) => x.t.includes('___') || (t.ersetze && x.a === 'arbeit'));
    if (!v) return el('div.ss-satz', fest(t.voll));
    const teile = v.t.includes('___') ? v.t.split('___') : ersetzbar(t, v.t);
    return teile ? el('div.ss-satz.hat-neu', teile[0], neu(), teile[1]) : el('div.ss-satz', t.voll);
  }

  /* Der Tipp der Aufgabe gilt ihrer eigentlichen Schwierigkeit. Bei einer genauen Regel steht er nur dabei, wenn er dieselbe Stelle meint: Wer das Komma
     vergessen hat, soll nicht lesen „Wohin rückt das Verb?“. Regel → Muster, das der Tipp treffen muss; null: nie. Andere Regeln (Bedeutung, Reihenfolge,
     Auftrag …) treffen die eigentliche Schwierigkeit. Ausgegeben auch als S.tippPasst für tests/suites/schreiben.js. */
  const RAHMEN = /eingerahmt|hörst| hört |Mund|Ab welchem|zu Ende|drei Dinge/;
  const TIPP_ZU = {
    umstellen: null, // Bausteinform: Die Meldung nennt schon den Anfang
    komma: null, kommazuviel: null, kommaliste: null, artikel: null, begleiter: null, fall: null, trennrest: null, trennbar: null,
    zeichenende: null, redeende: null, redefrage: null, redezeichenweg: null, redekommainnen: null, redeverb: null,
    verbende: /rückt das Verb|Wo steht dort das Verb|Verb ans Ende|Verb nach „weil/, verbkomma: /(Nach dem|[Aa]m) Komma/, verbnormal: /bleibt der Satz/,
    verbzwei: /zweiter? Stelle|gleich nach dem|gleich das Verb|Dann das Verb|Verb nach „Zum/, form: /[Ff]orm|allein|Eine Sache oder mehrere|Verb zu mehreren/,
    doppelpunkt: /kündigt ein Zeichen|Doppelpunkt|vorn oder hinten/, zeichenfehlt: RAHMEN, zeichenumfang: RAHMEN, zeichenort: RAHMEN, zeichenzu: /drei Dinge/,
    redekomma: /etwas Kleines|vorn oder hinten/, redepunkt: /einen Punkt/, sinn: /^(?!.*teilt sich)/, fuerwort: /^(?!.*Verbform)/,
  };
  const tippPasst = (t, regel) => !Object.prototype.hasOwnProperty.call(TIPP_ZU, regel) || (!!TIPP_ZU[regel] && TIPP_ZU[regel].test(t.tip));
  S.tippPasst = tippPasst;

  /** Aufgabe zeigen; melde(ohne Fehler) wertet sie. → 'fertig' oder 'neu' (Ersatzaufgabe gewünscht) */
  function zeige(ctx, t, { review, bau, erste, melde }) {
    return new Promise((resolve) => {
      const R = ctx.round, def = S.byId(t.skill), lv = t.lv || K.level(t.skill);
      let busy = false, fehler = 0, versehen = 0, auftrag = 0;
      const q = el('div.k4-q.ss-q', { role: 'heading', 'aria-level': '2' }, t.auftrag);
      const fb = el('div.k4-fb.ss-fb', { role: 'status', 'aria-live': 'polite' });
      const luecken = [];
      const vorlage = el('div.ss-vorlage' + (t.vorlage.some((v) => v.a === 'fest') ? '.hat-fest' : ''), t.vorlage.map((v) => zeile(t, v, luecken)));
      const breit = Math.max(0, ...t.vorlage.map((v) => (v.a === 'stich' && MARKE.test(v.t) ? MARKE.exec(v.t)[1].replace(/:$/, '').length : 0)));
      if (breit) vorlage.style.setProperty('--marke', breit * 0.68 + 0.3 + 'em'); // die Angaben stehen untereinander
      const wahl = t.wahl && !bau ? el('div.ss-wahl', el('span', 'Zur Auswahl: '), t.wahl.map((w, i) => [i ? ' ' : null, el('span.ss-wahlwort', el('b', w), i < t.wahl.length - 1 ? ',' : null)])) : null;
      const go = btn('.ss-go', 'Prüfen', null, { disabled: true, 'data-act': 'done' });
      const neuerText = (text) => { go.disabled = busy || !b.fertig(); luecken.forEach((n) => { n.textContent = text || ''; }); };
      // f: Schreibfeld, b: was geprüft wird (Feld oder Satzteile)
      const f = bau ? null : K.feld({ wert: t.feld.start, zeilen: t.feld.zeilen, max: 400, hilfe: t.auftrag, platz: t.art === 'satz' ? 'Schreib hier.' : luecken.length ? 'Wort für die Lücke' : 'Dein Verb', zeichen: t.feld.zeichen ? ['„', '“', ':', ',', '!', '?', '.'] : null,
        onInput: neuerText, onEnter: () => { if (!go.disabled) pruefe(); }, oben: () => (fb.childNodes.length ? fb : null), unten: () => unten,
        onZu: () => { if (wrap.classList.contains('is-ende')) inSicht(fb); } });
      const b = bau ? bausteine(t, neuerText) : { node: f.node, wert: f.wert, pruef: () => S.check(t, f.wert()), fertig: () => !!f.wert().trim() && f.wert() !== t.feld.start, loese: () => f.setze(t.voll), fest: f.fest };
      // Wer nicht weiterweiß, muss nicht erst etwas Falsches abgeben: Der Tipp zählt nicht als Fehler
      let tippWeg = false;
      const tipp = btn('.ss-go.is-leise.ss-tipp', 'Tipp', () => {
        if (busy || !ctx.active) return;
        tippWeg = true;
        tipp.remove();
        offen('neutral', el('div', el('b', 'Tipp: '), t.tip));
        if (f && !grob()) f.fokus();
      }, { 'data-act': 'tipp' });
      tipp.addEventListener('pointerdown', (e) => { if (f && document.activeElement === f.feld) e.preventDefault(); }); // die Tastatur bleibt offen
      const unten = el('div.ss-knoepfe', go, tipp);
      const oben = el('div.ss-oben', el('div.k4-chip', U.emoji(def.icon), el('span.k4-chip-name', def.title), el('span.k4-chip-lv', `Stufe ${lv}`), pips(lv), review ? el('span.k4-chip-review', 'Wiederholung') : null),
        q, vorlage, fb);
      const hinweis = bau ? el('div.ss-bauhinweis', t.art === 'satz' ? 'Diesmal liegen die Teile bereit. Setz sie zusammen.' : 'Diesmal kannst du das Wort antippen.') : null;
      const wrap = el('div.ss-wrap.sf-rahmen' + (bau ? '.mit-bau' : '') + (t.feld.zeichen && !bau ? '.mit-zeichen' : ''), oben, el('div.ss-unten', wahl, hinweis, b.node, unten));
      ctx.stage.classList.add('scroll');
      ctx.stage.appendChild(wrap);
      ctx.stage.scrollTop = 0;
      ctx.setInstruction(t.q.replace(/___/g, 'Lücke'));
      if (f) ctx.onCleanup(f.weg);
      K.settle(wrap);
      ctx.testSolve(() => { if (busy) return; b.loese(); go.click(); });
      if (LT.config.test) S.now = { task: t, feld: f, bau: bau ? b : null, pruefe: (text) => { f.setze(text); go.click(); } };
      // Mit Maus und Tastatur geht es im Feld gleich weiter. Auf dem Glas öffnet erst das Kind die Tastatur: Es soll zuerst lesen, und iOS erlaubt es ohne Tipp nicht.
      if (f && !erste && !grob()) f.fokus();

      /* „Prüfen“ löst bei offener Tastatur schon beim Aufsetzen des Fingers aus: Schließt sie sich, rutscht das Bild, und der Tipp ginge daneben. */
      let schon = false;
      go.addEventListener('pointerdown', (e) => {
        schon = false;
        if (!f || go.disabled || e.button > 0 || document.activeElement !== f.feld) return;
        e.preventDefault();
        schon = true;
        // Bis der Finger wieder weg ist, trifft er nichts anderes: Unter ihm kann jetzt ein neuer Knopf liegen.
        wrap.classList.add('k4-settling');
        const los = () => { window.removeEventListener('pointerup', los); window.removeEventListener('pointercancel', los); setTimeout(() => wrap.classList.remove('k4-settling'), 300); };
        window.addEventListener('pointerup', los); window.addEventListener('pointercancel', los);
        pruefe();
      });
      go.addEventListener('click', (e) => { if (schon && e.detail) { schon = false; return; } schon = false; pruefe(); });

      const sage = (art, ...kids) => { fb.className = 'k4-fb ss-fb' + (art ? ' is-' + art : ''); U.clear(fb); U.append(fb, kids); };
      const knoepfe = (...l) => { U.clear(unten); l.forEach((x) => { if (x) unten.appendChild(x); }); };
      const satz = (text) => el('div.ss-satz', fest(text));
      /** Rückmeldung zeigen und weiterschreiben: kurz gesperrt, damit ein Doppeltipp nicht gleich noch einmal abgibt */
      function offen(art, ...kids) {
        sage(art, ...kids);
        busy = true;
        ctx.timeout(() => { busy = false; go.disabled = !b.fertig(); }, 500);
        if (f && document.activeElement === f.feld) f.zeige(); else inSicht(fb);
      }
      /** Tastatur zu, die Rückmeldung rückt unter das Geschriebene, neue Knöpfe */
      function schluss(art, kids, ...l) {
        wrap.classList.add('is-ende'); // zuerst: Das Feld misst seine Höhe in der neuen Breite
        b.fest(true);
        if (f) f.zu();
        wrap.querySelector('.ss-unten').insertBefore(fb, unten);
        sage(art, ...kids);
        knoepfe(...l);
        inSicht(fb);
      }
      function inSicht(n) {
        const st = ctx.stage, s = st.getBoundingClientRect(), r = n.getBoundingClientRect(), g = unten.getBoundingClientRect(), unterkante = wrap.classList.contains('is-ende') && g.left < r.right && g.right > r.left ? Math.min(s.bottom, g.top - 4) : s.bottom; // die Knöpfe kleben unten; Handy quer: daneben
        if (r.bottom > unterkante) st.scrollTop += Math.min(r.bottom - unterkante + 4, r.top - s.top - 8);
        else if (r.top < s.top) st.scrollTop -= s.top - r.top + 8;
      }
      function ende(was) { if (f) f.weg(); wrap.remove(); resolve(was); }
      function weiter() {
        const x = btn('.k4-next', 'Weiter', () => ende('fertig'), { 'data-act': 'next' });
        x.addEventListener('keydown', (e) => { if (e.repeat) e.preventDefault(); }); // gehaltene Eingabetaste vom Absenden
        ctx.testSolve(() => x.click());
        ctx.markTest(x);
        return x;
      }
      async function falsch(text, regel) {
        fehler++;
        busy = true;
        if (fehler === 1) {
          await ctx.wrong(q, { say: '', keep: true });
          if (!ctx.active) return;
          const mit = tippPasst(t, regel);
          if (mit) { tippWeg = true; tipp.remove(); }
          offen('tip', el('div', el('b', 'Noch nicht. '), text), mit ? el('div', el('b', 'Tipp: '), t.tip) : null);
          return;
        }
        melde(false);
        await ctx.wrong(q, { say: '', keep: true });
        if (!ctx.active) return;
        const x = weiter();
        schluss('miss', [el('div', el('b', 'Noch nicht. '), text), el('div.ss-l', 'So geht es:'), loesung(t), el('div', t.rule)], x);
        x.focus({ preventScroll: true });
      }
      async function richtig(note) {
        busy = true;
        go.disabled = true;
        const andere = t.art === 'satz' && !bau && S.norm(b.wert()) !== S.norm(t.voll);
        melde(fehler === 0);
        if (note || andere) {
          const x = weiter();
          schluss('ok', [el('b.ss-gut', 'Richtig.'), note ? el('div', note) : null, andere ? [el('div.ss-l', 'So geht es auch:'), satz(t.voll)] : null], x);
          x.focus({ preventScroll: true });
          await ctx.correct(q, { praise: false, say: '', pause: 0 });
          return;
        }
        b.fest(true);
        sage('ok', el('b.ss-gut', 'Richtig.'));
        if (f && document.activeElement === f.feld) f.zeige(); else inSicht(fb);
        await ctx.correct(q, { praise: false, say: '' });
        if (ctx.active) ende('fertig');
      }
      function unklar() {
        R.unklar = (R.unklar || 0) + 1;
        if (R.unklar >= 3) R.bau = true; // die nächste Aufgabe kommt mit Satzteilen zum Antippen
        const l = S.bekannt(t);
        schluss('neutral', [el('div', el('b', S.UNKLAR)), el('div.ss-l', l.length > 1 ? 'Diese Fassungen kenne ich:' : 'Diese Fassung kenne ich:'), l.map(satz), el('div', t.rule)],
          btn('.ss-go', 'Ich ändere etwas', () => {
            wrap.classList.remove('is-ende');
            oben.appendChild(fb);
            sage('');
            knoepfe(go, tippWeg ? null : tipp);
            b.fest(false);
            go.disabled = false;
            f.fokus(); // im selben Tipp, sonst bleibt die iOS-Tastatur zu
          }, { 'data-act': 'aendern' }),
          btn('.ss-go.is-leise', 'Neue Aufgabe', () => ende('neu'), { 'data-act': 'neu' }));
      }
      function pruefe() {
        if (busy || go.disabled || !ctx.active) return;
        const r = b.pruef();
        if (r.r === 'leer') offen('neutral', r.text);
        else if (r.r === 'ok') richtig(r.note);
        else if (r.r === 'versehen') {
          versehen++;
          const soll = r.soll || t.voll;
          offen('neutral', el('div', r.text), versehen > 1 ? [el('div.ss-l', r.soll ? 'So schreibt man es:' : 'So geht es zum Beispiel:'), satz(soll), btn('.ss-nimm', 'So übernehmen', () => { if (busy) return; f.setze(soll); richtig(); }, { 'data-act': 'nimm' })] : null);
          const w = r.i != null && S.wortStelle(f.wert(), r.i);
          if (w) f.markiere(w[0], w[1]); else if (r.art === 'punkt') f.fokus();
        } else if (r.r === 'auftrag' && !auftrag++) offen('neutral', r.text);
        else if (r.r === 'auftrag' || r.r === 'falsch') falsch(r.text, bau && !r.regel && t.art === 'satz' ? 'umstellen' : r.regel);
        else unklar();
      }
    });
  }

  LT.registerGame({
    id: ID,
    area: 'deutsch4',
    title: 'Schreib-Schmiede',
    icon: '✍️',
    levels: 8,
    rounds: 5,
    grade: 4,
    stages: ['klasse4'],
    adaptive: 'k4',
    noDemo: true,
    geraeteStimme: true,
    skillKeys: S.ids,
    parent: {
      skill: 'Eigene Sätze schreiben und umbauen: Sätze verbinden, Satzanfänge, treffende Verben, wörtliche Rede, kürzen und erweitern, Stichpunkte ausformulieren',
      goal: 'Sätze verbinden, abwechslungsreich beginnen, treffend formulieren und wörtliche Rede schreiben (LehrplanPLUS Deutsch 3/4, 3.2 und 4.3).',
      tip: 'Die App kennt viele richtige Fassungen, aber nicht alle. Steht dort „kenne ich nicht“, sprechen Sie kurz darüber.',
      levels: [
        'Stufe 1: ein Wort oder wenige Wörter: Bindewort und Verb aus einer Auswahl, passender Satzanfang, Redezeichen in einen fertigen Satz setzen, Doppeltes weglassen',
        'Stufe 2: kurze Sätze: zwei Hauptsätze verbinden, mit einem vorgegebenen Wort beginnen, Verb in der richtigen Form, auf das Nötigste kürzen, Ort oder Zeit einbauen',
        'Stufe 3: ganze Sätze: Nebensätze mit vorgegebenem Bindewort, Satzanfänge abwechseln, „gehen“ und „sagen“ ersetzen, wörtliche Rede nach einer Sprechblase, Sätze erweitern, Vergangenheit',
        'Stufe 4: der Nebensatz steht vorn, „Ich“ nicht am Anfang, „machen“ ersetzen, Rede vor dem Begleitsatz, gleiche Teile zusammenziehen',
        'Stufe 5: Sätze mit Zeitangabe, Geschichten weiterschreiben, „sehen“ und „essen“ ersetzen, Wiederholungen durch Pronomen ersetzen, Anleitung in zwei Schritten',
        'Stufe 6: Bindewort selbst finden, Satzanfang nach seiner Wirkung, ein Verb statt Verb und Zusatz, aus einem Bericht wörtliche Rede machen, lange Ketten mit „und dann“ auflösen, etwas beschreiben',
        'Stufe 7: zwei bis drei Sätze: mehrere Bindewörter, abwechslungsreiche Anfänge, kleines Gespräch, sachlich berichten, Stichpunkte nach der Zeit ordnen',
        'Stufe 8: Sätze frei umbauen, Wirkung vorgegeben, Rede in einer Erzählung kennzeichnen, aus einem Ich-Text eine Anleitung machen, Meinung mit Grund und Beispiel',
      ],
    },
    task,
  });
})();
