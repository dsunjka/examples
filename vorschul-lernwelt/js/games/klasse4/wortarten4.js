/* ==========================================================================
   Station „Wortarten und Fälle“ (Klasse 4): Anmeldung beim Stationsrahmen (js/games/gym/_rahmen.js) und Feinschliff der Oberfläche.
   Die Aufgabentypen kommen fertig aus js/games/gym/_typen.js und d5-wort.js, Daten und Erzeuger aus wort-daten.js und wort-tasks.js.
   Aussehen: css/k4-wort.css (alles unter .game-k4-wort).

   zusatz(typ, fn) hängt sich hinter das fertige Widget eines Typs, aber nur bei Aufgaben dieser Station (t.skill beginnt mit „k4-wort-“).
   Alle anderen Stationen bekommen das Widget unverändert.
   - Lücken: jeder Satz eine Zeile, das Satzzeichen bleibt an der Lücke, alle Lücken so breit wie das längste Wort (nichts springt)
   - Wörter zum Sortieren gleich über den Fächern (im Querformat rechts neben dem Satz)
   - Fallnamen zweizeilig (Nummer, Frage); drei Sätze mit Nummer untereinander; Vor- und Nachsilben mit Bindestrich
   - Farben der vier Fälle (1 blau, 2 orange, 3 violett, 4 grün) nur in „Die vier Fälle erkennen“ und erst nach der Antwort (lock), immer
     zusammen mit Nummer und Frage
   - nach der Antwort steht das richtige Wort in der Lücke des Satzes; ein falsch geschriebenes Wort bleibt zum Verbessern stehen
   - „3. Fall“, „2. Vergleichsstufe“, „Satz 1“ und „-los“ trennt kein Zeilenumbruch
   ========================================================================== */
(function () {
  'use strict';
  const LT = window.LT;
  const U = LT.util;
  const el = U.el;
  const G = LT.gym;
  const ID = 'k4-wort';
  const FRAGE = ['', 'Wer oder was?', 'Wessen?', 'Wem?', 'Wen oder was?'];
  const meins = (t) => String(t.skill || '').indexOf(ID + '-') === 0;

  function zusatz(typ, fn) {
    const T = G.types[typ], alt = T.widget;
    T.widget = function (t, api) {
      const w = alt.call(this, t, api);
      if (meins(t)) {
        document.body.classList.add('k4w-run'); // Flos Sprechblase macht Platz (css/k4-wort.css)
        api.ctx.onCleanup(() => document.body.classList.remove('k4w-run'));
        fn(t, w);
        ruhig(w);
      }
      return w;
    };
  }
  /** Doppeltippen auf „Fertig“: Nach dem Fehler rutscht alles, nach dem zweiten liegt genau dort „Weiter“. Der zweite Tipp würde die Lösung wegwischen,
      bevor das Kind sie gesehen hat. Deshalb gehen Berührungen einen Moment ins Leere. */
  function ruhig(w) {
    const { reset, reveal } = w, still = (l) => l.forEach((n) => LT.k4.settle(n, 500));
    w.reset = function (res) { reset.call(w, res); still([w.view, w.el]); };
    w.reveal = function () {
      reveal.call(w);
      const wrap = w.el.closest('.gy-wrap');
      if (wrap) Promise.resolve().then(() => still([wrap.querySelector('.gy-foot')])); // den Knopf setzt der Rahmen gleich danach ein
    };
  }
  /** Nur für die Anzeige (Frage, Tipp, Erklärung): Was zusammengehört, bricht nicht um. Antworten und Sätze der Aufgabe bleiben unberührt. */
  const fest = (s) => (typeof s === 'string' ? s.replace(/(\d\.) (?=Fall|Vergleichsstufe)/g, '$1\u00A0').replace(/\b(Satz|Lücke) (?=\d)/g, '$1\u00A0').replace(/„-(?=[a-zäöü])/g, '„-\u2060') : s);
  const mitFest = (gen) => (lv, R, fix) => {
    const t = gen(lv, R, fix), warum = t && t.explain;
    if (!t) return t;
    ['q', 'tip', 'sol'].forEach((f) => { t[f] = fest(t[f]); });
    if (typeof warum === 'function') t.explain = function (given, res) { return fest(warum.call(t, given, res)); };
    return t;
  };
  /** nach der richtigen Antwort und vor der Auflösung sperrt der Rahmen das Widget: Dann darf Farbe dazu, vorher nicht */
  function nachAntwort(w, fn) {
    const lock = w.lock;
    let fertig = false;
    w.lock = function (on) { lock.call(w, on); if (on && !fertig) { fertig = true; fn(); } };
  }

  /* ---------------- Fälle ---------------- */
  const fallVon = (s) => { const m = /^([1-4])\. Fall/.exec(s); return m ? Number(m[1]) : 0; };
  /** „1. Fall: Wer oder was?“ oder „1. Fall (Wer oder was?)“ in zwei Zeilen */
  function fallZeilen(node, text) {
    const m = /^([1-4]\. Fall)(?:: | \()([^)]+)\)?$/.exec(text);
    if (!m) return false;
    U.clear(node);
    U.append(node, [el('span.k4w-nr', m[1]), el('span.k4w-frage', m[2])]);
    return true;
  }
  const schild = (f) => el(`span.k4w-schild.k4w-f${f}`, el('b', `${f}. Fall:`), ' ' + FRAGE[f]);
  /** bei diesen Arten steht der gesuchte Fall in k; das verrät die Lösung, also erst nach der Antwort auswerten */
  const gesucht = (t) => { const m = /^(?:fall|frage|gleich|praep|tippen-fall|tippen-praep)-([1-4])$/.exec(t.k); return t.skill === ID + '-faelle' && m ? Number(m[1]) : 0; };

  /* ---------------- Auswahl ---------------- */
  zusatz('choice', (t, w) => {
    w.el.querySelectorAll('.gy-opt').forEach((b) => { if (fallZeilen(b, b.dataset.v)) { b.setAttribute('aria-label', b.dataset.v); b.parentNode.classList.add('k4w-faelle'); } });
    // vier Antworten zu zweit statt drei und eine (lange nur auf großen Schirmen im Hochformat), drei lange auf Handys untereinander statt zwei und eine
    const o = Array.from(w.el.querySelectorAll('.gy-opts > .gy-opt'));
    if (o.length === 4) o[0].parentNode.classList.add(o.every((b) => b.dataset.v.length < 9) ? 'k4w-zwei' : 'k4w-vier');
    if (o.length === 3 && o.some((b) => b.dataset.v.length > 7)) o[0].parentNode.classList.add('k4w-eins');
    const f = t.type === 'choice' ? gesucht(t) : 0;
    if (f) nachAntwort(w, () => w.el.appendChild(schild(f)));
  });
  zusatz('d5-wort-wahl', (t, w) => {
    const f = gesucht(t), luecke = w.view.querySelector('.d5-wort-luecke');
    // nach der Antwort ist der Satz vollständig: das richtige Wort steht grün in der Lücke
    if (luecke) nachAntwort(w, () => { luecke.textContent = t.a; luecke.className = 'k4w-voll'; luecke.removeAttribute('role'); luecke.removeAttribute('aria-label'); });
    if (f) nachAntwort(w, () => {
      w.view.querySelectorAll('.d5-wort-mark').forEach((m) => m.classList.add('k4w-f' + f));
      // stehen Nummer und Frage schon auf der richtigen Antwort, bekommt sie selbst die Farbe
      const b = Array.from(w.el.querySelectorAll('.gy-opt')).find((x) => x.dataset.v === t.a && x.querySelector('.k4w-frage'));
      if (b) b.classList.add('k4w-f' + f); else w.view.appendChild(schild(f));
    });
  });

  /* ---------------- Antippen ---------------- */
  zusatz('d5-wort-tippen', (t, w) => {
    const f = gesucht(t);
    if (!f) return;
    const box = el('div.d5-wort-view', w.view);
    w.view = box;
    nachAntwort(w, () => {
      box.querySelectorAll('.d5-wort-token').forEach((b) => { if (t.a.includes(b.dataset.i)) b.classList.add('k4w-f' + f); });
      box.appendChild(schild(f));
    });
  });

  /* ---------------- Körbe ---------------- */
  /** „1: … [WORT] … 2: …“ → je Satz eine Zeile mit Nummer */
  function saetze(text) {
    return el('div.d5-wort-satz.k4w-saetze', ...text.split(/\s+(?=\d: )/).map((s) => el('div.k4w-satz', el('b.k4w-zahl', s[0]),
      el('span', ...s.slice(3).split(/(\[[^\]]+\])/).filter(Boolean).map((x) => (x[0] === '[' ? el('mark.d5-wort-mark', x.slice(1, -1)) : x))))));
  }
  zusatz('d5-wort-koerbe', (t, w) => {
    const box = w.el.querySelector('.d5-wort-koerbe');
    box.classList.add('k4w-n' + t.koerbe.length);
    if (t.k === 'doppelkorb') { w.el.classList.add('k4w-eng'); w.view.replaceChild(saetze(t.satz), w.view.querySelector('.d5-wort-satz')); }
    const koepfe = Array.from(box.querySelectorAll('.d5-wort-korbkopf'));
    koepfe.forEach((b) => fallZeilen(b, b.dataset.korb));
    // die Wörter liegen direkt über den Fächern: im Querformat stehen so beide rechts neben dem Satz
    w.el.insertBefore(w.view.querySelector('.d5-wort-pool'), box);
    if (!t.satz) w.view = null;
    w.el.classList.toggle('k4w-lang', box.classList.contains('is-lang')); // lange Wörter (BLITZSCHNELL): kleinere Schrift statt Umbruch im Wort
    if (/^fallkorb-/.test(t.k)) nachAntwort(w, () => {
      koepfe.forEach((b) => b.parentNode.classList.add('k4w-f' + fallVon(b.dataset.korb)));
      // die Karten stehen in derselben Reihenfolge wie die markierten Gruppen im Satz
      w.view.querySelectorAll('.d5-wort-mark').forEach((m, i) => { const f = fallVon(t.a[t.worte[i].v]); m.classList.add('k4w-f' + f); m.dataset.fall = String(f); });
    });
  });

  /* ---------------- Teile ---------------- */
  zusatz('d5-wort-teile', (t, w) => {
    t.slots.forEach((s, i) => {
      const form = s.label === 'Vorsilbe' ? (x) => x + '-' : s.label === 'Nachsilbe' ? (x) => '-' + x : null;
      if (form) w.el.querySelectorAll(`.d5-wort-teil[data-slot="${i}"]`).forEach((b) => { b.textContent = form(b.dataset.o); });
    });
  });

  /* ---------------- Lücken ---------------- */
  zusatz('cloze', (t, w) => {
    const para = w.view.querySelector('.gy-cloze'), zeilen = [[]];
    Array.from(para.childNodes).forEach((n) => { if (n.nodeName === 'BR') { zeilen.push([]); para.removeChild(n); } else zeilen[zeilen.length - 1].push(n); });
    zeilen.forEach((l) => {
      const zeile = el('div.k4w-zeile');
      l.forEach((n, i) => {
        const vor = l[i - 1], am = n.nodeType === 1 && vor && vor.nodeType === 3 && /(^| )am $/.test(vor.nodeValue);
        if (am) { vor.nodeValue = vor.nodeValue.slice(0, -3); zeile.appendChild(el('span.k4w-kleb', 'am\u00A0', n)); return; } // „am ___“ bleibt zusammen
        const m = n.nodeType === 3 && vor && vor.nodeType === 1 && /^[.,!?;:]+/.exec(n.nodeValue);
        if (!m) { zeile.appendChild(n); return; }
        const kleb = el('span.k4w-kleb'); // die Lücke und ihr Satzzeichen bleiben zusammen
        if (vor.parentNode === zeile) { zeile.replaceChild(kleb, vor); U.append(kleb, [vor, m[0]]); } else vor.parentNode.appendChild(document.createTextNode(m[0]));
        n.nodeValue = n.nodeValue.slice(m[0].length);
        if (n.nodeValue) zeile.appendChild(n); else para.removeChild(n);
      });
      para.appendChild(zeile);
    });
    /* Geschriebenes: Das falsche Wort bleibt rot stehen, damit das Kind es ansehen und verbessern kann. Für den Typ ist die Lücke leer, „Fertig“ geht
       also erst wieder, wenn sich etwas geändert hat. Der Typ malt bei jedem Wechsel der Lücke neu, deshalb kommt der Text danach zurück. */
    const felder = Array.from(para.querySelectorAll('input.gy-gap')), alt = new Map(), reset = w.reset;
    const zurueck = () => alt.forEach((wort, f) => { f.value = wort; });
    if (felder.length) {
      felder.forEach((f) => { f.addEventListener('input', () => alt.delete(f)); f.addEventListener('focus', zurueck); });
      w.reset = function (res) {
        alt.clear();
        felder.forEach((f) => { if (res.wrong.includes(Number(f.dataset.gap))) alt.set(f, f.value); });
        reset.call(w, res);
        zurueck();
      };
      nachAntwort(w, () => alt.clear());
    }
    const woerter = (t.bank || []).concat(...t.gaps.map((g) => g.options || []));
    if (!woerter.length) return;
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
    const gruppen = woerter.some((x) => /\s/.test(x)); // ganze Wortgruppen („dem alten Nachbarn“) brauchen kleinere Schrift
    // was hinter einer breiten Lücke steht, bleibt beisammen („am Bach“)
    if (gruppen) para.querySelectorAll('.k4w-zeile > .gy-gap').forEach((g) => { const n = g.nextSibling; if (n) n.parentNode.replaceChild(el('span.k4w-rest', n.nodeValue.trim()), n); });
    para.style.setProperty('--k4w-luecke', `calc(${(G.wortbreite(woerter.map((x) => x.replace(/\s/g, 'i')), 10) / 10 / rem).toFixed(2)}em + 26px)`);
    w.view.classList.toggle('k4w-gruppen', gruppen);
    if (!gruppen && t.text.length > 70 && zeilen.length === 1) para.classList.add('k4w-text'); // kleiner Text: linksbündig wie im Buch
  });

  /* ---------------- Ordnen ---------------- */
  zusatz('order', () => {}); // nur, was zusatz() für alle Bedienungen dieser Station tut

  /* ---------------- Station ---------------- */
  G.station({
    id: ID,
    title: 'Wortarten und Fälle',
    icon: '🗃️',
    grade: 4,
    area: 'deutsch4',
    parent: {
      skill: 'Wortarten, Fälle, Vergleichsstufen und Wortbausteine (LehrplanPLUS Deutsch 3/4, Sprache untersuchen)',
      goal: 'Ihr Kind bestimmt Wortarten im Satz, findet den Fall mit der Frageprobe und setzt Artikel, Adjektive und Nomen richtig ein.',
      tip: 'Hilfreich ist die Probe mit einem männlichen Nomen: der Hund, des Hundes, dem Hund, den Hund. Stufe 7 und 8 gehen über den Pflichtstoff der Grundschule hinaus.',
    },
    card: {
      cls: 'k4w-karte',
      title: 'Wortarten und Fälle',
      text: ['Hier untersuchst du Wörter: Welche Wortart ist es, in welchem Fall steht es, woraus ist es gebaut? Rate nicht nach dem Aussehen. Eine Probe zeigt dir die Antwort.'],
      example: ['Nomen:\nPasst ein Artikel davor?\nder Mut', '4. Fall:\nWen oder was rufe ich?\nden Hund', 'Wortbausteine:\nun + freund + lich'],
    },
    skills: LT.k4.wort.skills.map((s) => Object.assign({}, s, { gen: mitFest(s.gen) })),
  });
})();
