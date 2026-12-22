/* ==========================================================================
   Flos Lese-Treppe – Oberfläche der Übungsformen (AP5)
   Quelle: docs/LESEN-LERNEN-KONZEPT.md, Abschnitt 7 „AP5“, 4.5 (Übungsformen Ü1 bis Ü7, Ü10, Ü11), 4.6 (Hilfe-Leiter, Rutsche),
   5.4 (Wiedergabe: nur über LT.laut, nie die Gerätestimme für Laute, Silben, Wörter).

   Namensraum: LT.leseTreppe.ui. Reine Darstellung und Ablauf EINER Aufgabe; Sitzung, Speichern, Treppenbild, Feier: lesetreppe.js.
   Die Rechenregeln (Aufgaben, Ablenker, Hilfe-Leiter, Bewertung) kommen unverändert aus dem Kern (js/games/lesen/treppe-kern.js).

   Jede Übungsfunktion liefert ein Versprechen mit { a, stand, gewaehlt, sek } (für K.bewerte) oder null (übersprungen / abgebrochen):
     U1 Laut-Echo · U2 Laut-Suche · U3 Rutsche zum Mitsprechen · U4 Rutsche hören · HS Silbe hören, geschriebene Silbe wählen · U5 Lese-Probe ·
     U6 Silben bauen · U7 Silben-Teppich · U10 Lies – dann hör nach · U11 Laut-Roboter.   U8, U9, Satz-Bild kommen mit AP7 und AP11 (die Stufen 5 bis 10 sind noch nicht gebaut).

   Regeln, an die sich dieses Modul hält
   - Laute, Silben, Wörter klingen nur über LT.laut (nie LT.speech, nie die Gerätestimme). Fehlt der Clip (oder ist er nicht freigegeben), wird die
     Aufgabe VOR dem Zeigen übersprungen (UI.braucht/UI.spielbar) und eine Hilfe-Stufe ohne Clip entfällt (4.6, 5.4).
   - Gesprochene Sätze (Anweisungen, Lob) nur, wenn es dafür schon Aufnahmen gibt (UI.hatAufnahme: ganzer Satz oder aus aufgenommenen Satzteilen,
     wie js/core/voice.js sie zusammensetzt). Sonst bleibt es stumm, der Satz steht als Text da, und UI.fehlend merkt ihn für AP10.
   - Ü5: Vor „Fertig gelesen“ ist nichts zu hören und es gibt keine Antworten im Dokument; die Sprechblasen tragen weder Text noch Schlüssel
     (nur „Sprechblase 1“): nicht durch Hinsehen lösbar, auch nicht über aria-Texte oder die Reihenfolge im Dokument. Als Prüfaufgabe (a.verdecken) ist
     nach „Fertig gelesen“ die Schrift weg (Text und aria); wieder zu sehen ist sie nur über die Hilfe (zählt als Hilfe) oder nach der Antwort.
   - HS und Ü6 als Prüfaufgabe: Die Antworten (Karten) klingen vor der Wahl nie.
   - kontext.aufErste({ stand, gewaehlt, sek }) wird gerufen, sobald der Beleg feststeht: bei der ersten Antwort oder schon bei der ersten Hilfe davor.
     So geht ein Fehler auch dann nicht verloren, wenn die App vor dem Ende der Aufgabe geschlossen wird.
   - Kein Fehlerton, kein rotes Feld: eine falsche Wahl wird nur abgeblendet. Kein „leise lesen“.
   ========================================================================== */
(function () {
  'use strict';
  const LT = window.LT;
  const U = LT.util;
  const el = U.el;
  const K = LT.leseTreppe && LT.leseTreppe.kern;
  const D = LT.lesenDaten;
  if (!K || !D) throw new Error('treppe-ui.js: treppe-kern.js und lesen-daten.js müssen vorher geladen sein');
  const H = D.helfer;
  const UI = (LT.leseTreppe.ui = {});

  /* ======================================================================
     1  Sätze (gesprochen nur mit Aufnahme) und Merkliste
     ====================================================================== */
  /** Feste, gesprochene Sätze der Lese-Treppe. Jeder wird nur gesprochen, wenn UI.hatAufnahme(text) gilt; sonst steht er nur auf dem Bildschirm. */
  UI.TEXTE = {
    lies: 'Lies laut!',
    finger: 'Fahr mit dem Finger mit und summ dazu.',
    echo: 'Sag den Laut!',
    buchstabe: 'Welcher Buchstabe ist das?',
    mitsprechen: 'Sprich mit!',
    hoer: 'Hör genau hin.',
    silbeGehoert: 'Welche Silbe hast du gehört?',
    silbeWar: 'Welche Silbe war das?',
    tippLaute: 'Tipp die Buchstaben an und hör zu.',
    bau: 'Baue die Silbe.',
    bild: 'Welches Bild passt?',
    sagAuch: 'Sag es auch!',
    nochmal: 'Probier es noch einmal!',
    zusammen: 'Super zusammengeschoben!',
    geschafft: 'Geschafft!',
    hurra: 'Hurra!',
    heuteGenug: 'Das reicht für heute.',
    hoerGut: 'Hör gut zu.',
    // nur aus aufgenommenen Satzteilen zusammengesetzt (tools/voice-check.js: „nur aus Teilen zusammensetzbar“), Stand dieser Fassung
    tippFlo: 'Tipp auf Flo.',
    tippHaken: 'Tipp auf den Haken.',
    nurEltern: 'Das ist nur für Mama oder Papa. Tipp auf das Kreuz, dann spielen wir weiter.',
    hastDuSo: 'Hast du es auch so gesagt?',
    pause: 'Flo macht eine kleine Pause.',
    // Tandem und Lese-Check (AP6), ebenfalls aus aufgenommenen Satzteilen zusammensetzbar (tools/voice-check.js)
    liesVor: 'Lies vor!',
    anlautMond: 'Womit fängt Mond an?',
    anlautLama: 'Womit fängt Lama an?',
    anlautOma: 'Womit fängt Oma an?',
  };
  /**
   * Sätze, die auf dem Bildschirm stehen und gern gesprochen würden, für die es aber noch keine Aufnahme gibt (Kandidaten für AP10).
   * Sie werden NIE mit der Gerätestimme gesprochen. Sobald eine Aufnahme existiert, spricht sie die App von selbst (UI.sag prüft jedes Mal).
   */
  UI.KANDIDATEN = {
    rutscheFinger: 'Fahr mit dem Finger die Rutsche entlang.',
    morgen: 'Morgen wachsen die Lese-Muskeln weiter.',
    aufstieg: 'Du bist eine Stufe höher gestiegen!',
    strategie: 'Du hast die Laute zusammengezogen!',
    losGehts: 'Los geht\'s!',
    weiterGehts: 'Weiter geht\'s!',
    waehleSilbe: 'Wähle die Silbe.',
  };
  /** Gibt alle Sätze, die dieses Spiel kennt (für speechTexts()). */
  UI.alleTexte = () => Object.keys(UI.TEXTE).map((k) => UI.TEXTE[k]).concat(Object.keys(UI.KANDIDATEN).map((k) => UI.KANDIDATEN[k]));
  UI.fehlend = {}; // Text → Anzahl: auf dem Bildschirm, aber ohne Aufnahme geblieben
  UI.gesagt = []; // zuletzt gesprochene Sätze (Tests)
  UI.hilfeLog = []; // gegebene Hilfe-Stufen (Tests)
  UI.aktuell = null; // zuletzt gezeigte Aufgabe (Tests)
  UI.klaenge = []; // im Testmodus: abgespielte Laut-Clips { key, art, text } (die Wiedergabe selbst entfällt dort)

  const aufnahmeCache = {};
  /** Satz ist aufgenommen: ganz oder aus aufgenommenen Wörtern und Satzteilen (wie V.findChunks, nur ohne Laden der Pakete). */
  UI.hatAufnahme = function (text) {
    const V = LT.voice;
    if (!text || !V || !V.map || !V.split || !V.lookup) return false;
    if (Object.prototype.hasOwnProperty.call(aufnahmeCache, text)) return aufnahmeCache[text];
    const satzDa = (s) => {
      if (V.lookup(s)) return true;
      const w = s.replace(/\s+[–-]\s+/g, ', ').split(/\s+/).filter((x) => x.replace(/[^\wÄÖÜäöüß]/g, ''));
      const n = w.length;
      if (!n || n > 60) return false;
      const gut = new Array(n + 1).fill(false);
      gut[0] = true;
      for (let i = 1; i <= n; i++) for (let j = Math.max(0, i - 14); j < i && !gut[i]; j++) if (gut[j] && V.lookup(w.slice(j, i).join(' '))) gut[i] = true;
      return gut[n];
    };
    const teile = V.split(text).filter((s) => /[A-Za-zÄÖÜäöüß0-9]/.test(s));
    const ok = teile.length > 0 && teile.every(satzDa);
    aufnahmeCache[text] = ok;
    return ok;
  };
  /** Satz sprechen, falls aufgenommen (nie mit der Gerätestimme). Liefert true, wenn gesprochen wurde. */
  UI.sag = async function (ctx, text, opts) {
    if (!text || !ctx.active) return false;
    if (!UI.hatAufnahme(text)) { UI.fehlend[text] = (UI.fehlend[text] || 0) + 1; return false; }
    UI.gesagt.push(text);
    if (UI.gesagt.length > 300) UI.gesagt.shift();
    // nurAufnahme (speech.js): nie die Gerätestimme, auch nicht bei nicht geladenem Stimmpaket oder einem Abspielfehler
    await ctx.say(text, Object.assign({}, opts, { nurAufnahme: true }));
    return true;
  };
  /** Satz als Anweisung merken (Antippen von Flo und 🔊 spielt ihn noch einmal), aber nur, wenn es eine Aufnahme gibt. */
  UI.merke = function (ctx, text) { ctx.setInstruction(text && UI.hatAufnahme(text) ? text : ''); };

  /* ======================================================================
     2  Laute, Silben, Wörter: nur über LT.laut
     ====================================================================== */
  const normalArt = (key) => (String(key).charAt(0) === 'g' ? 'l' : 'n');
  /** Ist die natürliche Stimme (Flos Aufnahmen) eingeschaltet? Mit „Gerätestimme gewählt“ bleibt LT.laut stumm (laut.js), die Lese-Treppe wäre nicht lösbar. */
  UI.stimmeAn = () => !(LT.voice && LT.voice.enabled === false);
  /** Gibt es einen freigegebenen Clip (vorhanden, nicht gesperrt, Status nach LT.laut.config) und ist die natürliche Stimme an? */
  UI.spielbar = (key, art) => !!(LT.laut && UI.stimmeAn() && LT.laut.text(key, art));
  /** Wiedergabe. Promise<boolean>. Im Testmodus wird nur vermerkt (UI.klaenge), nichts abgespielt. */
  UI.klang = async function (ctx, key, art, opts) {
    if (!ctx.active || !LT.laut) return false;
    const text = LT.laut.text(key, art);
    if (!text) return false;
    if (LT.config.test) {
      UI.klaenge.push({ key, art, text });
      if (UI.klaenge.length > 600) UI.klaenge.shift();
      await ctx.sleep(30);
      return true;
    }
    try { return await LT.laut.play(key, art, Object.assign({ isCurrent: () => ctx.active }, opts)); } catch (e) { return false; }
  };
  /**
   * Gedehnte Verbindung zur Rutsche (5.4 Nr. 5): Die Karten rutschen erst, wenn der Clip startet, und die Bewegung dauert so lang wie der Clip.
   * Startet kein Clip (kein Ton, Testmodus), rutschen sie trotzdem. r = Rutsche oder null. Liefert true, wenn der Clip gespielt wurde.
   */
  UI.verbindung = async function (ctx, key, art, r) {
    let anim = null;
    const los = (sek) => { if (!anim && r) anim = r.zusammen(true, sek); return anim; };
    const spiel = UI.klang(ctx, key, art, { onStart: (sek) => { los(sek); } });
    if (LT.config.test) los();
    const ok = await spiel;
    if (!ok) los();
    if (anim) await anim;
    return ok;
  };
  /** Warum gibt es keinen Ton? 'aus' (Gerätestimme gewählt) | 'gesperrt' (Hörprobe begonnen, aber nicht genug freigegeben) | 'ungehoert' (noch keine Hörprobe). */
  UI.tonGrund = function () {
    if (!UI.stimmeAn()) return 'aus';
    const A = LT.lesenAudio, L = LT.laut;
    if (!A || !L) return 'ungehoert';
    const texte = {};
    Object.keys(A.ZUORDNUNG || {}).forEach((k) => { const z = A.ZUORDNUNG[k]; Object.keys(z).forEach((art) => (z[art] || []).forEach((t) => { texte[t] = 1; })); });
    return Object.keys(texte).some((t) => L.status(t) !== 'ungeprueft') ? 'gesperrt' : 'ungehoert';
  };
  /** Welche Clips braucht die Aufgabe (Schlüssel, Art)? Fehlt einer, wird sie übersprungen (4.6, 5.4). Die Liste führt der Kern (K.clipBedarf). */
  UI.braucht = (a) => K.clipBedarf(a);
  UI.machbar = (a) => UI.braucht(a).every(([k, art]) => UI.spielbar(k, art));

  /* ======================================================================
     3  Bausteine: Schrift, Rutsche, Knöpfe
     ====================================================================== */
  const jetzt = () => Date.now();
  /**
   * Text in Schreibeinheiten (Grapheme) zerlegen und nach Schriftmodus darstellen: 'mo' → ['M','o'] bei „Ma“, ['M','O'] bei Großschrift.
   * Bei Großschrift wird jede Einheit für sich umgewandelt (ein Graphem bleibt EINE Karte, auch wenn die Großform länger ist: ß → „SS“).
   */
  UI.teile = function (text, modus) {
    const gr = H.zerlege(String(text).toLowerCase());
    if (modus === 'gross') return gr.map((g) => K.zeige(g, 'gross'));
    const gezeigt = K.zeige(String(text), modus);
    const out = [];
    let pos = 0;
    gr.forEach((g) => { out.push(gezeigt.slice(pos, pos + g.length)); pos += g.length; });
    return out;
  };
  /**
   * Ein Laut als Karte: Stufe 1 und Vorstellkarten zeigen groß und klein nebeneinander („M m“, 4.3), sonst die Schrift der Aufgabe.
   * Bei der Einstellung „nur Großbuchstaben“ (a.nurGross, Standard) steht immer nur die Großform („M“).
   */
  UI.lautText = function (a) {
    if (a.nurGross) return K.zeige(a.ziel.text, 'gross');
    if (a.doppel || a.schriftModus === 'beide') return K.zeige(a.ziel.text, 'gross') + ' ' + K.zeige(a.ziel.text, 'buch');
    return K.zeige(a.ziel.text, a.schrift === 'klein' ? 'buch' : 'gross');
  };
  const nodeOf = (x) => (typeof x === 'string' ? document.createTextNode(x) : x);

  /** Knopf mit Symbol (und kurzem Text für die Erwachsenen). */
  function knopf(cls, symbol, text, attrs) {
    return el('button.' + cls, Object.assign({ type: 'button' }, attrs || {}), el('span.lt-sym', { 'aria-hidden': 'true' }, symbol), text ? el('span.lt-txt', text) : null);
  }

  /**
   * Die Rutsche (4.5 Gestaltungsregeln): Buchstabenkarten auf einer Bahn von links oben nach rechts unten. Die Karten können zusammenrutschen,
   * ein stummer Punkt (Finger-Rutsche, H1) gleitet unter ihnen entlang, der Finger des Kindes darf ihn ziehen.
   * o: { finger: true (Ziehen mit dem Finger erlaubt), tippbar: false }
   */
  UI.rutsche = function (ctx, teile, o) {
    o = o || {};
    const root = el('div.lt-rutsche', { style: { '--n': String(teile.length) }, data: { lt: 'rutsche', n: String(teile.length) } });
    const reihe = el('div.lt-reihe');
    const karten = teile.map((t, i) => el('button.lt-karte', { type: 'button', style: { '--i': String(i) }, data: { lt: 'karte', i: String(i) }, 'aria-label': 'Buchstabe ' + t }, el('span.lt-bst', t)));
    karten.forEach((k) => reihe.appendChild(k));
    // Bahn von links oben nach rechts unten (4.5): eine schräge Linie im Kasten, der Punkt folgt ihr (UI.rutsche lage)
    const bahn = el('div.lt-bahn', { 'aria-hidden': 'true', data: { lt: 'bahn' } },
      el('span.lt-spur', { html: '<svg viewBox="0 0 100 40" preserveAspectRatio="none" focusable="false"><line x1="4" y1="5" x2="90" y2="33" vector-effect="non-scaling-stroke"/></svg>' }),
      el('span.lt-pfeil', '➜'));
    const punkt = el('span.lt-punkt', { 'aria-hidden': 'true' });
    root.appendChild(reihe);
    root.appendChild(bahn);
    root.appendChild(punkt);
    const R = { root, reihe, karten, bahn, punkt, tippFn: null };

    const lage = (p) => {
      // Strecke = die schräge Linie der Bahn (im Kasten von 4/100, 5/40 bis 90/100, 33/40)
      const rr = root.getBoundingClientRect();
      const bb = bahn.getBoundingClientRect();
      const x0 = bb.left - rr.left + bb.width * 0.04, x1 = bb.left - rr.left + bb.width * 0.9;
      const y0 = bb.top - rr.top + bb.height * 0.125, y1 = bb.top - rr.top + bb.height * 0.825;
      return { x: x0 + (x1 - x0) * p, y: y0 + (y1 - y0) * p };
    };
    const setze = (p) => {
      const l = lage(p);
      punkt.style.transform = `translate(${Math.round(l.x - 14)}px, ${Math.round(l.y - 14)}px)`;
      punkt.classList.add('an');
      const x = l.x;
      karten.forEach((k) => {
        const r = k.getBoundingClientRect(), rr = root.getBoundingClientRect();
        k.classList.toggle('lt-an', x >= r.left - rr.left && x <= r.right - rr.left);
      });
    };
    /** Der stumme Punkt gleitet unter den Karten entlang (H1, Finger-Rutsche). */
    R.gleiten = async function (ms) {
      if (!ctx.active) return;
      const a = lage(0), b = lage(1);
      punkt.classList.add('an');
      const dauer = Math.max(40, (ms || 1600) * LT.config.speed);
      let anim = null;
      try {
        anim = punkt.animate([{ transform: `translate(${Math.round(a.x - 14)}px, ${Math.round(a.y - 14)}px)` }, { transform: `translate(${Math.round(b.x - 14)}px, ${Math.round(b.y - 14)}px)` }], { duration: dauer, easing: 'ease-in-out', fill: 'forwards' });
      } catch (e) { anim = null; }
      karten.forEach((k, i) => ctx.timeout(() => { k.classList.add('lt-an'); ctx.timeout(() => k.classList.remove('lt-an'), 500); }, (ms || 1600) * (i + 0.3) / karten.length));
      if (anim && anim.finished) await anim.finished.catch(() => {}); else await ctx.sleep(ms || 1600);
      await ctx.sleep(200);
      punkt.classList.remove('an');
      punkt.style.transform = '';
    };
    /** Karten zusammenschieben. sek: Dauer der Bewegung (bei einer Verbindung die Länge des Clips, 5.4 Nr. 5), sonst 0,9 s. */
    R.zusammen = async function (on, sek) {
      const dauer = Math.max(0.5, Math.min(3, sek || 0.9));
      root.style.setProperty('--zus-dauer', dauer.toFixed(2) + 's');
      root.classList.toggle('is-zusammen', !!on);
      await ctx.sleep(Math.round(dauer * 1000) + 50);
    };
    R.markiere = (i, an) => { if (karten[i]) karten[i].classList.toggle('lt-an', !!an); };
    R.puls = (i) => { const k = karten[i]; if (!k) return; k.classList.remove('lt-puls'); void k.offsetWidth; k.classList.add('lt-puls'); };
    R.zeigeAlle = (an) => karten.forEach((k) => k.classList.toggle('lt-an', !!an));
    /** Jeder Buchstabe klingt beim Antippen als gedehnter Laut (H2). fn(index, karte) wird beim Antippen gerufen. */
    R.tippbar = function (fn) {
      R.tippFn = fn;
      root.classList.toggle('ist-tippbar', !!fn);
    };
    karten.forEach((k, i) => k.addEventListener('click', () => { if (R.tippFn) R.tippFn(i, k); }));
    /* Finger-Rutsche: der Punkt folgt dem Finger entlang der Bahn (ohne Ton). Ohne Ziehen geht alles auch durch Antippen. */
    if (o.finger) {
      let zieht = false;
      const aufBahn = (ev) => {
        const rr = root.getBoundingClientRect();
        const a = lage(0), b = lage(1);
        const p = U.clamp((ev.clientX - rr.left - a.x) / Math.max(1, b.x - a.x), 0, 1);
        setze(p);
      };
      bahn.addEventListener('pointerdown', (ev) => { zieht = true; try { bahn.setPointerCapture(ev.pointerId); } catch (e) { /* ältere Browser */ } aufBahn(ev); });
      bahn.addEventListener('pointermove', (ev) => { if (zieht) aufBahn(ev); });
      const aus = () => { zieht = false; };
      bahn.addEventListener('pointerup', aus);
      bahn.addEventListener('pointercancel', aus);
      R.bahnDa = true;
    }
    return R;
  };

  /** Spielplatz einer Aufgabe: leere Bühne mit Kopfzeile (Fortschrittsbalken ohne Zahlen, Hilfe-Knopf) und Platz für Mitte und unten. */
  function buehne(ctx, a, kontext) {
    U.clear(ctx.stage);
    try { LT.ui.hideBubble(); } catch (e) { /* ohne Blase weiter */ }
    ctx.setInstruction(''); // die Sprechblase der vorigen Aufgabe nicht stehen lassen (die Aufgabe setzt ihren Satz selbst, falls aufgenommen)
    const k = kontext || {};
    const wrap = el('div.lt-wrap', { data: { lt: 'aufgabe', uebung: a.uebung, stufe: String(a.stufe), nr: k.nr == null ? '' : String(k.nr) } });
    const fort = el('div.lt-fort', { 'aria-hidden': 'true' }, el('i', { style: { width: Math.round(100 * (k.anteil || 0)) + '%' } }));
    const hilfe = k.ohneHilfe ? null : knopf('lt-hilfe', '💡', null, { 'aria-label': 'Hilfe', data: { lt: 'hilfe' } });
    const kopf = el('div.lt-kopf', fort, hilfe);
    const mitte = el('div.lt-mitte');
    const unten = el('div.lt-unten');
    wrap.appendChild(kopf);
    wrap.appendChild(mitte);
    wrap.appendChild(unten);
    ctx.stage.appendChild(wrap);
    return { wrap, kopf, mitte, unten, hilfe };
  }
  /** Genau eine Markierung für die Testläufe (Auto-Löser) setzen. */
  function testMarke(ctx, ref, node) {
    if (ref.node && ref.node !== node) ctx.markTest(ref.node, false);
    ref.node = node || null;
    if (node) ctx.markTest(node, true);
  }
  const rauschen = (ctx, name) => { try { LT.sfx.play(name); } catch (e) { /* ohne Ton weiter */ } void ctx; };
  const hier = (ctx) => ctx.active;

  /** Sanfter Hinweis: kleines Aufleuchten (endlich, kein Dauerblinken). */
  function glimmen(node) {
    if (!node) return;
    node.classList.remove('lt-glimm');
    void node.offsetWidth;
    node.classList.add('lt-glimm');
  }
  UI.glimmen = glimmen;

  /* ======================================================================
     4  Auswahlaufgaben: gemeinsamer Ablauf mit Hilfe-Leiter (Ü2, Ü4, Ü5, Ü11)
     ====================================================================== */
  /**
   * cfg: { buehne, hilfeKnopf, item (für die Hilfe-Leiter), aktiv(an), richtig(i), falsch(i), effekt(h) → Promise, moeglich(h) → boolean, bereit() }
   * Liefert { a, stand, gewaehlt, sek }. cfg.aufErste: siehe Dateikopf.
   */
  async function auswahlLauf(ctx, a, cfg) {
    let stand = cfg.stand0 || K.hilfeNeu();
    let gewaehlt = null, sek = null, t0 = jetzt();
    let busy = true, wartend = null;
    const wahl = (i) => { if (!busy && wartend) { const r = wartend; wartend = null; r({ typ: 'wahl', i }); } };
    const hilfeEv = () => { if (!busy && wartend) { const r = wartend; wartend = null; r({ typ: 'hilfe' }); } };
    cfg.waehle = wahl;
    if (cfg.hilfeKnopf) cfg.hilfeKnopf.addEventListener('click', hilfeEv);
    const hilfeItem = () => ({ key: a.ziel.key, gedehnt: UI.spielbar(a.ziel.key, 'g'), teil: UI.spielbar(a.ziel.key, 't') });
    async function hilfeSchritt(anlass) {
      let r = K.hilfeSchritt(stand, hilfeItem(), anlass);
      stand = r.stand;
      // eine Stufe, die in dieser Aufgabe nicht geht (zum Beispiel ohne Clip), entfällt
      for (let g = 0; g < 5 && r.hilfe && cfg.moeglich && !cfg.moeglich(r.hilfe); g++) {
        const gen = stand.genutzt.slice(0, -1);
        r = K.hilfeSchritt(stand, hilfeItem(), anlass);
        stand = r.stand;
        stand.genutzt = gen.concat(stand.genutzt.slice(-1));
      }
      if (!r.hilfe) { if (cfg.hilfeKnopf) cfg.hilfeKnopf.classList.add('ist-leer'); return; }
      if (cfg.hilfeKnopf && K.verfuegbareHilfen(hilfeItem()).every((h) => stand.genutzt.indexOf(h) >= 0)) cfg.hilfeKnopf.classList.add('ist-leer');
      UI.hilfeLog.push(r.hilfe);
      if (gewaehlt === null && cfg.aufErste) cfg.aufErste({ stand, gewaehlt: null, sek: null });
      await cfg.effekt(r.hilfe);
    }
    if (cfg.bereit) await cfg.bereit();
    if (!hier(ctx)) return null;
    t0 = jetzt();
    for (;;) {
      const p = new Promise((r) => { wartend = r; });
      busy = false;
      cfg.aktiv(true);
      const ev = await p;
      if (!hier(ctx)) return null;
      busy = true;
      cfg.aktiv(false);
      if (ev.typ === 'hilfe') {
        await hilfeSchritt('knopf');
        if (!hier(ctx)) return null;
        continue;
      }
      const richtig = ev.i === a.loesung;
      const erste = gewaehlt === null;
      if (erste) { gewaehlt = ev.i; sek = (jetzt() - t0) / 1000; }
      stand = K.hilfeAntwort(stand, richtig);
      if (erste && cfg.aufErste) cfg.aufErste({ stand, gewaehlt, sek });
      if (richtig) { await cfg.richtig(ev.i, stand); break; }
      await cfg.falsch(ev.i, stand);
      if (!hier(ctx)) return null;
      await hilfeSchritt('falsch');
      if (!hier(ctx)) return null;
      t0 = jetzt();
    }
    return hier(ctx) ? { a, stand, gewaehlt, sek } : null;
  }

  /** Lob nach einer richtigen Antwort: kurzes Signal, bei Strategie-Lob (erster Versuch ohne Hilfe) gelegentlich der Satz „Super zusammengeschoben!“. */
  async function lob(ctx, stand, strategie) {
    if (!hier(ctx)) return;
    rauschen(ctx, 'pop');
    try { LT.ui.cheer(); } catch (e) { /* ohne Flo weiter */ }
    if (strategie && stand.stufe === 0 && stand.ersteAntwort === true && (UI.lobZaehler = (UI.lobZaehler || 0) + 1) % 3 === 0) await UI.sag(ctx, UI.TEXTE.zusammen);
    else await ctx.sleep(450);
  }

  /** Gewählte und gesuchte Silbe nebeneinander (nach einer falschen Wahl in Ü4/Ü5, 4.6). */
  async function vergleich(ctx, b, a, gewaehltIdx) {
    if (!hier(ctx)) return;
    const x = a.antworten[gewaehltIdx];
    if (!x) return;
    const modus = a.schriftModus;
    const feld = el('div.lt-vergleich', { data: { lt: 'vergleich' } },
      el('div.lt-v-teil', el('span.lt-v-kopf', { 'aria-hidden': 'true' }, '🔊'), el('span.lt-v-text', K.zeige(x.text, modus))),
      el('span.lt-v-gl', { 'aria-hidden': 'true' }, '≠'),
      el('div.lt-v-teil.ist-ziel', el('span.lt-v-kopf', { 'aria-hidden': 'true' }, '👀'), el('span.lt-v-text', K.zeige(a.ziel.text, modus))));
    b.mitte.appendChild(feld);
    await UI.klang(ctx, x.key, 'n'); // die gewählte Silbe noch einmal
    await ctx.sleep(1400);
    feld.remove();
  }

  /** Sprechblasen, die man nur hören kann (Ü4, Ü5). Antippen: Silbe klingt, die Blase ist „gewählt“; mit dem Haken wird bestätigt. */
  function blasen(ctx, a, b, ref, driver) {
    const reihe = el('div.lt-blasen', { role: 'group', 'aria-label': 'Sprechblasen', data: { lt: 'blasen', n: String(a.antworten.length) } });
    const ok = knopf('lt-ok', '✔', 'Das ist meine', { 'aria-label': 'Auswahl bestätigen', disabled: true, data: { lt: 'bestaetigen' } });
    const knoepfe = a.antworten.map((x, i) => {
      const bl = el('button.lt-blase', { type: 'button', disabled: true, 'aria-label': 'Sprechblase ' + (i + 1), data: { lt: 'blase', pos: String(i) } }, el('span.lt-sym', { 'aria-hidden': 'true' }, '🔊'));
      bl.addEventListener('click', async () => {
        if (bl.disabled || driver.gesperrt) return;
        knoepfe.forEach((o) => o.classList.remove('ist-gewaehlt'));
        bl.classList.add('ist-gewaehlt');
        driver.gewaehlt = i;
        ok.disabled = false;
        ok.classList.add('ist-bereit');
        testMarke(ctx, ref, ok);
        await UI.klang(ctx, x.key, x.klangArt || 'n');
        // erste Wahl: der Haken leuchtet, Flo sagt, was jetzt kommt (nur mit Aufnahme; sonst bleibt das Leuchten)
        if (!driver.hakenGezeigt && driver.gewaehlt === i && !driver.gesperrt) { driver.hakenGezeigt = true; glimmen(ok); await UI.sag(ctx, UI.TEXTE.tippHaken); }
      });
      reihe.appendChild(bl);
      return bl;
    });
    ok.addEventListener('click', () => { if (!ok.disabled && driver.gewaehlt != null && !driver.gesperrt) driver.waehle(driver.gewaehlt); });
    b.unten.appendChild(reihe);
    b.unten.appendChild(ok);
    return {
      reihe, knoepfe, ok,
      aktiv(an) {
        driver.gesperrt = !an;
        knoepfe.forEach((n) => { n.disabled = !an || n.classList.contains('ist-aus'); });
        const sel = driver.gewaehlt;
        ok.disabled = !an || sel == null;
        if (an) testMarke(ctx, ref, sel == null ? knoepfe[a.loesung] : ok);
      },
      aus(i) {
        const n = knoepfe[i];
        if (n) { n.classList.remove('ist-gewaehlt'); n.classList.add('ist-aus'); n.disabled = true; }
        driver.gewaehlt = null;
        ok.classList.remove('ist-bereit');
      },
      loesung() { const n = knoepfe[a.loesung]; if (n) { n.classList.add('ist-loesung'); glimmen(n); } },
    };
  }

  /* ======================================================================
     5  Die Übungsformen
     ====================================================================== */
  // ohneHilfe nur setzen, wenn es verlangt ist (die Übungen Ü1, Ü3, Ü7, Ü10, Ü11 setzen es selbst); der Lese-Check (AP6) fragt ohne Hilfe-Knopf
  const eigenschaften = (a, kontext) => Object.assign({ nr: kontext && kontext.nr, anteil: kontext && kontext.anteil }, kontext && kontext.ohneHilfe ? { ohneHilfe: true } : null);

  /** Ü1 Laut-Echo (zählt nur im Tandem): Buchstabe groß, das Kind sagt den Laut, tippt die Karte, hört zur Kontrolle. */
  UI.u1 = async function (ctx, a, kontext) {
    const b = buehne(ctx, a, Object.assign({ ohneHilfe: true }, eigenschaften(a, kontext)));
    const ref = {};
    const r = UI.rutsche(ctx, [UI.lautText(a)], {});
    r.root.classList.add('ist-einzeln');
    b.mitte.appendChild(r.root);
    UI.merke(ctx, UI.TEXTE.echo);
    const weiter = knopf('lt-weiter', '➜', 'Weiter', { 'aria-label': 'Weiter', data: { lt: 'weiter' }, disabled: true });
    b.unten.appendChild(weiter);
    let fertig = null;
    const p = new Promise((res) => { fertig = res; });
    r.karten[0].addEventListener('click', async () => {
      r.karten[0].classList.add('lt-an');
      await UI.klang(ctx, a.ziel.key, 'l');
      weiter.disabled = false;
      testMarke(ctx, ref, weiter);
    });
    weiter.addEventListener('click', () => { if (!weiter.disabled) fertig(true); });
    testMarke(ctx, ref, r.karten[0]);
    glimmen(r.karten[0]); // die Karte leuchtet: hier tippen
    await UI.sag(ctx, UI.TEXTE.echo);
    await p;
    return hier(ctx) ? { a, stand: K.hilfeNeu(), gewaehlt: null, sek: null, ohneWertung: true } : null;
  };

  /** Ü2 Laut-Suche: Flo dehnt einen Laut, das Kind tippt den passenden unter drei (als Prüfaufgabe vier, 2×2) Buchstaben (groß oder klein). */
  UI.u2 = async function (ctx, a, kontext) {
    const b = buehne(ctx, a, eigenschaften(a, kontext));
    const ref = {};
    const modus = a.schrift === 'klein' && !a.nurGross ? 'buch' : 'gross';
    const ton = knopf('lt-ton', '🔊', null, { 'aria-label': 'Laut noch einmal hören', data: { lt: 'nochmal' } });
    const wahl = el('div.lt-wahl', { role: 'group', 'aria-label': 'Buchstaben', data: { lt: 'wahl', n: String(a.antworten.length) } });
    const kn = a.antworten.map((x, i) => {
      const c = el('button.lt-wahlkarte', { type: 'button', 'aria-label': 'Buchstabe ' + K.zeige(x.text, modus), data: { lt: 'wahlkarte', pos: String(i) } }, el('span.lt-bst', K.zeige(x.text, modus)));
      wahl.appendChild(c);
      return c;
    });
    b.mitte.appendChild(ton);
    b.unten.appendChild(wahl);
    UI.merke(ctx, UI.TEXTE.buchstabe);
    ton.addEventListener('click', () => UI.klang(ctx, a.ziel.key, 'l'));
    let driver = null;
    const cfg = {
      hilfeKnopf: b.hilfe,
      aufErste: kontext && kontext.aufErste,
      moeglich: () => true,
      bereit: async () => {
        await UI.klang(ctx, a.ziel.key, 'l');
        await UI.sag(ctx, UI.TEXTE.buchstabe);
      },
      aktiv: (an) => { kn.forEach((c) => { if (!c.classList.contains('ist-aus')) c.disabled = !an; }); if (an) testMarke(ctx, ref, kn[a.loesung]); },
      richtig: async (i, stand) => {
        kn[i].classList.add('ist-richtig');
        await lob(ctx, stand, false);
      },
      falsch: async (i) => {
        kn[i].classList.add('ist-aus');
        kn[i].disabled = true;
        await ctx.sleep(300);
      },
      effekt: async (h) => {
        if (h === 'H1') { await UI.klang(ctx, a.ziel.key, 'l'); }
        else if (h === 'H2') {
          const falsche = kn.filter((c, i) => i !== a.loesung && !c.classList.contains('ist-aus'));
          if (falsche.length > 1) { falsche[0].classList.add('ist-aus'); falsche[0].disabled = true; }
          await UI.klang(ctx, a.ziel.key, 'l');
        } else if (h === 'H3') { glimmen(kn[a.loesung]); await UI.klang(ctx, a.ziel.key, 'l'); }
        else { kn[a.loesung].classList.add('ist-loesung'); glimmen(kn[a.loesung]); await UI.klang(ctx, a.ziel.key, 'l'); await UI.sag(ctx, UI.TEXTE.sagAuch); }
      },
    };
    kn.forEach((c, i) => c.addEventListener('click', () => { if (!c.disabled && driver) driver.waehle(i); }));
    driver = cfg;
    return auswahlLauf(ctx, a, cfg);
  };

  /** Ü3 Rutsche zum Mitsprechen: Der erste Buchstabe rutscht zum zweiten (ziehen oder antippen), die gedehnte Verbindung klingt, die Karten verschmelzen. */
  UI.u3 = async function (ctx, a, kontext) {
    const b = buehne(ctx, a, Object.assign({ ohneHilfe: true }, eigenschaften(a, kontext)));
    const ref = {};
    const teile = UI.teile(a.ziel.text, a.schriftModus);
    const r = UI.rutsche(ctx, teile, { finger: true });
    b.mitte.appendChild(r.root);
    UI.merke(ctx, UI.KANDIDATEN.rutscheFinger);
    const weiter = knopf('lt-weiter', '➜', 'Weiter', { 'aria-label': 'Weiter', data: { lt: 'weiter' }, disabled: true });
    b.unten.appendChild(weiter);
    let fertig = null, gestartet = false;
    const p = new Promise((res) => { fertig = res; });
    const los = async () => {
      if (gestartet || !hier(ctx)) return;
      gestartet = true;
      testMarke(ctx, ref, null);
      r.root.classList.add('ist-rutscht');
      // Beim Start der Bewegung startet die gedehnte Verbindung; die Karten verschmelzen währenddessen (5.4 Nr. 5)
      await UI.verbindung(ctx, a.ziel.key, 'g', r);
      if (!hier(ctx)) return;
      UI.merke(ctx, UI.TEXTE.mitsprechen);
      await UI.sag(ctx, UI.TEXTE.mitsprechen);
      weiter.disabled = false;
      glimmen(weiter);
      testMarke(ctx, ref, weiter);
    };
    // Zieh-Geste mit Antipp-Ersatz: ein Tipp oder ein kurzes Ziehen am ersten Buchstaben genügt
    let x0 = null;
    glimmen(r.karten[0]); // zeigt, wo es losgeht (der Satz „Fahr mit dem Finger die Rutsche entlang.“ ist noch nicht aufgenommen, Kandidat für AP10)
    UI.sag(ctx, UI.KANDIDATEN.rutscheFinger);
    r.karten[0].addEventListener('pointerdown', (ev) => { x0 = ev.clientX; });
    r.karten[0].addEventListener('pointermove', (ev) => { if (x0 !== null && Math.abs(ev.clientX - x0) > 28) { x0 = null; los(); } });
    r.karten[0].addEventListener('click', () => { x0 = null; los(); });
    r.bahn.addEventListener('click', () => los());
    weiter.addEventListener('click', () => { if (!weiter.disabled) fertig(true); });
    testMarke(ctx, ref, r.karten[0]);
    await p;
    return hier(ctx) ? { a, stand: K.hilfeNeu(), gewaehlt: null, sek: null, ohneWertung: true } : null;
  };

  /** Ü4 Rutsche hören: wie Ü3, danach wählt das Kind unter drei gesprochenen Silben die gehörte. */
  UI.u4 = async function (ctx, a, kontext) {
    const b = buehne(ctx, a, eigenschaften(a, kontext));
    const ref = {};
    const r = UI.rutsche(ctx, UI.teile(a.ziel.text, a.schriftModus), { finger: true });
    b.mitte.appendChild(r.root);
    const ton = knopf('lt-ton', '🔊', null, { 'aria-label': 'Noch einmal hören', data: { lt: 'nochmal' } });
    b.mitte.appendChild(ton);
    const driver = { gewaehlt: null, gesperrt: true };
    const bl = blasen(ctx, a, b, ref, driver);
    UI.merke(ctx, UI.TEXTE.silbeGehoert);
    const vorspielen = async () => {
      r.root.classList.remove('is-zusammen');
      await ctx.sleep(120);
      await UI.verbindung(ctx, a.ziel.key, 'g', r);
    };
    ton.addEventListener('click', async () => { if (!driver.busy) { driver.busy = true; await vorspielen(); driver.busy = false; } });
    const cfg = {
      hilfeKnopf: b.hilfe,
      aufErste: kontext && kontext.aufErste,
      moeglich: () => true,
      bereit: async () => {
        await UI.sag(ctx, UI.TEXTE.hoer);
        await vorspielen();
        await UI.sag(ctx, UI.TEXTE.silbeGehoert);
      },
      aktiv: (an) => bl.aktiv(an),
      richtig: async (i, stand) => { bl.knoepfe[i].classList.add('ist-richtig'); await lob(ctx, stand, true); },
      falsch: async (i) => { bl.aus(i); await vergleich(ctx, b, a, i); },
      effekt: async (h) => {
        if (h === 'H1') { r.root.classList.remove('is-zusammen'); await r.gleiten(1500); await UI.sag(ctx, UI.TEXTE.finger); }
        else if (h === 'H2') {
          await UI.sag(ctx, UI.TEXTE.tippLaute);
          r.tippbar((i) => UI.klang(ctx, 'g:' + H.zerlege(a.ziel.text.toLowerCase())[i], 'l'));
        } else if (h === 'H3') { await vorspielen(); }
        else { await UI.klang(ctx, a.ziel.key, 'n'); bl.loesung(); await UI.sag(ctx, UI.TEXTE.sagAuch); }
      },
    };
    driver.waehle = (i) => cfg.waehle && cfg.waehle(i);
    return auswahlLauf(ctx, a, cfg);
  };

  /**
   * HS Silbe hören, geschriebene Silbe wählen: Flo sagt eine Silbe, das Kind tippt unter vier (Rückfall drei) GESCHRIEBENEN Silben die gehörte. Keine
   * Zielsilbe in Schrift, keine Antwort klingt vor der Wahl: Hören allein genügt nicht, die Silbe muss gelesen (wiedererkannt) werden.
   */
  UI.hs = async function (ctx, a, kontext) {
    const b = buehne(ctx, a, eigenschaften(a, kontext));
    const ref = {};
    const modus = a.schriftModus;
    const ton = knopf('lt-ton', '🔊', null, { 'aria-label': 'Silbe noch einmal hören', data: { lt: 'nochmal' } });
    const wahl = el('div.lt-wahl.ist-silben', { role: 'group', 'aria-label': 'Silben', data: { lt: 'wahl', n: String(a.antworten.length) } });
    const kn = a.antworten.map((x, i) => {
      const c = el('button.lt-wahlkarte', { type: 'button', disabled: true, 'aria-label': 'Silbe ' + K.zeige(x.text, modus), data: { lt: 'wahlkarte', pos: String(i) } }, el('span.lt-bst', K.zeige(x.text, modus)));
      wahl.appendChild(c);
      return c;
    });
    b.mitte.appendChild(ton);
    b.unten.appendChild(wahl);
    UI.merke(ctx, UI.TEXTE.silbeGehoert);
    const spiele = (gedehnt) => UI.klang(ctx, a.ziel.key, gedehnt && UI.spielbar(a.ziel.key, 'g') ? 'g' : 'n');
    ton.addEventListener('click', () => spiele(false));
    const cfg = {
      hilfeKnopf: b.hilfe,
      aufErste: kontext && kontext.aufErste,
      moeglich: () => true,
      bereit: async () => {
        await UI.sag(ctx, UI.TEXTE.hoer);
        await spiele(false);
        await UI.sag(ctx, UI.TEXTE.silbeGehoert);
      },
      aktiv: (an) => { kn.forEach((c) => { c.disabled = !an || c.classList.contains('ist-aus'); }); if (an) testMarke(ctx, ref, kn[a.loesung]); },
      richtig: async (i, stand) => { kn[i].classList.add('ist-richtig'); await lob(ctx, stand, true); },
      falsch: async (i) => { kn[i].classList.add('ist-aus'); kn[i].disabled = true; await vergleich(ctx, b, a, i); },
      effekt: async (h) => {
        if (h === 'H1') await spiele(true);
        else if (h === 'H2') {
          const falsche = kn.filter((c, i) => i !== a.loesung && !c.classList.contains('ist-aus'));
          if (falsche.length > 1) { falsche[0].classList.add('ist-aus'); falsche[0].disabled = true; }
          await spiele(false);
        } else if (h === 'H3') { glimmen(kn[a.loesung]); await spiele(true); }
        else { kn[a.loesung].classList.add('ist-loesung'); glimmen(kn[a.loesung]); await spiele(false); await UI.sag(ctx, UI.TEXTE.sagAuch); }
      },
    };
    kn.forEach((c, i) => c.addEventListener('click', () => { if (!c.disabled && cfg.waehle) cfg.waehle(i); }));
    return auswahlLauf(ctx, a, cfg);
  };

  /**
   * Ü5 Lese-Probe: Eine GESCHRIEBENE Silbe, kein Ton vorab. „Lies laut!“ – Kind liest, tippt „Fertig gelesen“. Dann erscheinen drei (als Prüfaufgabe und
   * ab Stufe 6 vier) Sprechblasen, die je eine Silbe spielen; das Kind wählt die passende. Als Prüfaufgabe (a.verdecken) verschwindet dabei die Schrift.
   */
  UI.u5 = async function (ctx, a, kontext) {
    const b = buehne(ctx, a, eigenschaften(a, kontext));
    const ref = {};
    const r = UI.rutsche(ctx, UI.teile(a.ziel.text, a.schriftModus), { finger: true });
    b.mitte.appendChild(r.root);
    const lies = el('div.lt-lies', { data: { lt: 'lies' } }, el('span.lt-sym', { 'aria-hidden': 'true' }, '🗣️'), el('span.lt-txt', 'Lies laut!'));
    b.mitte.appendChild(lies);
    const fertig = knopf('lt-fertig', '✅', 'Fertig gelesen', { data: { lt: 'fertig' } });
    b.unten.appendChild(fertig);
    UI.merke(ctx, UI.TEXTE.lies);
    const driver = { gewaehlt: null, gesperrt: true };
    let bl = null;
    // Schrift verdecken (Prüfaufgabe): Text und Beschriftung aus dem Dokument, die Karte behält ihre Breite
    const schrift = r.karten.map((k) => ({ k, text: k.firstChild.textContent, label: k.getAttribute('aria-label') }));
    let verdeckt = false;
    const verdecken = (an) => {
      if (verdeckt === an) return;
      verdeckt = an;
      schrift.forEach((x) => {
        x.k.style.width = an ? x.k.offsetWidth + 'px' : '';
        x.k.firstChild.textContent = an ? '' : x.text;
        x.k.setAttribute('aria-label', an ? 'Karte verdeckt' : x.label);
        x.k.classList.toggle('ist-verdeckt', an);
      });
    };
    const gelesen = new Promise((res) => { fertig.addEventListener('click', () => res(true), { once: true }); });
    // Hilfe-Knopf schon beim Lesen: H1 und H2 (stumm bzw. nur einzelne Laute), später auch H3/H4; zählt als „Knopf vor der Antwort“
    let stand = K.hilfeNeu();
    const hilfeItem = () => ({ key: a.ziel.key, gedehnt: UI.spielbar(a.ziel.key, 'g'), teil: UI.spielbar(a.ziel.key, 't') });
    const effekt = async (h) => {
      if (h === 'H1') { r.root.classList.remove('is-zusammen'); await r.gleiten(1500); await UI.sag(ctx, UI.TEXTE.finger); }
      else if (h === 'H2') {
        await UI.sag(ctx, UI.TEXTE.tippLaute);
        const gr = H.zerlege(a.ziel.text.toLowerCase());
        r.tippbar((i) => { const t = 'g:' + gr[i]; if (UI.spielbar(t, 'l')) return UI.klang(ctx, t, 'l'); return UI.klang(ctx, a.ziel.key, 't'); });
      } else if (h === 'H3') { r.root.classList.remove('is-zusammen'); await ctx.sleep(100); await UI.verbindung(ctx, a.ziel.key, UI.spielbar(a.ziel.key, 'g') ? 'g' : 't', r); }
      else { await UI.klang(ctx, a.ziel.key, 'n'); if (bl) bl.loesung(); await UI.sag(ctx, UI.TEXTE.sagAuch); }
    };
    const moeglich = (h) => h !== 'H3' || UI.spielbar(a.ziel.key, 'g') || UI.spielbar(a.ziel.key, 't') || a.ziel.key.charAt(0) === 'g';
    /* Phase 1: Lesen. Der Hilfe-Knopf darf schon jetzt gedrückt werden. */
    let lesenOffen = true;
    let hilfeLaeuft = false; // ein Doppeltipp löst nicht zwei Hilfe-Stufen auf einmal aus (wie die Sperre in Ü6 und in der Auswahl)
    const hilfeLesen = async () => {
      if (!lesenOffen || hilfeLaeuft) return;
      let rr = K.hilfeSchritt(stand, hilfeItem(), 'knopf');
      stand = rr.stand;
      for (let g = 0; g < 5 && rr.hilfe && !moeglich(rr.hilfe); g++) { rr = K.hilfeSchritt(stand, hilfeItem(), 'knopf'); stand = rr.stand; }
      if (!rr.hilfe) return;
      hilfeLaeuft = true;
      UI.hilfeLog.push(rr.hilfe);
      if (kontext && kontext.aufErste) kontext.aufErste({ stand, gewaehlt: null, sek: null });
      fertig.disabled = true;
      try { await effekt(rr.hilfe); } finally { hilfeLaeuft = false; }
      fertig.disabled = false;
    };
    if (b.hilfe) b.hilfe.addEventListener('click', hilfeLesen);
    testMarke(ctx, ref, fertig);
    await UI.sag(ctx, UI.TEXTE.lies);
    await gelesen;
    lesenOffen = false;
    if (b.hilfe) b.hilfe.removeEventListener('click', hilfeLesen);
    if (!hier(ctx)) return null;
    testMarke(ctx, ref, null);
    fertig.remove();
    lies.classList.add('ist-still');
    if (a.verdecken) verdecken(true);
    /* Phase 2: Sprechblasen (erst jetzt im Dokument) */
    bl = blasen(ctx, a, b, ref, driver);
    UI.merke(ctx, UI.TEXTE.silbeWar);
    const cfg = {
      hilfeKnopf: b.hilfe,
      moeglich,
      aktiv: (an) => bl.aktiv(an),
      aufErste: kontext && kontext.aufErste,
      richtig: async (i, st) => { verdecken(false); bl.knoepfe[i].classList.add('ist-richtig'); r.root.classList.add('ist-richtig'); await r.zusammen(true); await lob(ctx, st, true); },
      falsch: async (i) => { bl.aus(i); await vergleich(ctx, b, a, i); },
      effekt: async (h) => { verdecken(false); await effekt(h); }, // jede Hilfe zeigt die Schrift wieder (vor der Antwort zählt das als Fehler)
      bereit: async () => { await UI.sag(ctx, UI.TEXTE.silbeWar); },
    };
    cfg.stand0 = stand;
    driver.waehle = (i) => cfg.waehle && cfg.waehle(i);
    // Zustand der Lese-Phase (Hilfe-Knopf vor „Fertig gelesen“) übernehmen
    return auswahlLauf(ctx, a, cfg);
  };
  /** Ü6 Silben bauen: Flo sagt die Silbe, das Kind legt sie aus Buchstabenkarten (Antippen legt der Reihe nach, Antippen im Feld nimmt zurück). */
  UI.u6 = async function (ctx, a, kontext) {
    const b = buehne(ctx, a, eigenschaften(a, kontext));
    const ref = {};
    const n = a.bauSoll.length;
    const modus = a.schriftModus;
    const ton = a.vorlesen ? knopf('lt-ton', '🔊', null, { 'aria-label': 'Noch einmal hören', data: { lt: 'nochmal' } }) : null;
    const felder = el('div.lt-felder', { data: { lt: 'felder', n: String(n) } });
    const slots = [];
    for (let i = 0; i < n; i++) { const s = el('span.lt-feld', { data: { lt: 'feld', i: String(i) } }); slots.push(s); felder.appendChild(s); }
    const pool = el('div.lt-pool', { role: 'group', 'aria-label': 'Buchstabenkarten', data: { lt: 'pool', n: String(a.karten.length) } });
    const zeig = (t) => (modus === 'gross' ? t.toUpperCase() : modus === 'Ma' ? t.toLowerCase() : t.toLowerCase());
    const belegt = new Array(n).fill(null); // Slot → Karten-id
    const kartenKn = a.karten.map((k) => {
      const c = el('button.lt-baukarte', { type: 'button', 'aria-label': 'Buchstabenkarte ' + zeig(k.text), data: { lt: 'baukarte', id: String(k.id) } }, el('span.lt-bst', zeig(k.text)));
      pool.appendChild(c);
      return c;
    });
    if (ton) b.mitte.appendChild(ton);
    b.mitte.appendChild(felder);
    b.unten.appendChild(pool);
    UI.merke(ctx, UI.TEXTE.bau);
    const loesung = K.loeseBau(a) || [];
    let sperre = true, aufgabeFertig = null, stand = K.hilfeNeu(), erstRichtig = null, t0 = jetzt(), sek = null;
    const p = new Promise((res) => { aufgabeFertig = res; });
    const naechsteKarte = () => { const k = loesung.find((id, i) => belegt[i] !== id); return k === undefined ? null : kartenKn[a.karten.findIndex((x) => x.id === k)]; };
    const markiere = () => {
      if (!LT.config.test) return;
      // der Löser legt der Reihe nach: die Karte für den ersten falsch belegten oder leeren Platz
      const i = loesung.findIndex((id, j) => belegt[j] !== id);
      if (i < 0) { testMarke(ctx, ref, null); return; }
      if (belegt[i] !== null && belegt[i] !== loesung[i]) { const g = slots[i].firstChild; testMarke(ctx, ref, g); return; }
      testMarke(ctx, ref, naechsteKarte());
    };
    const lege = (id, kn, still) => {
      const slot = belegt.findIndex((x) => x === null);
      if (slot < 0 || sperre) return;
      belegt[slot] = id;
      kn.classList.add('ist-weg');
      kn.disabled = true;
      const g = el('button.lt-gelegt', { type: 'button', 'aria-label': 'Karte zurücknehmen', data: { lt: 'gelegt', id: String(id) } }, el('span.lt-bst', zeig(a.karten.find((k) => k.id === id).text)));
      g.addEventListener('click', () => { if (sperre) return; belegt[slot] = null; g.remove(); kn.classList.remove('ist-weg'); kn.disabled = false; markiere(); });
      slots[slot].appendChild(g);
      if (a.tonProKarte) UI.klang(ctx, 'g:' + a.karten.find((k) => k.id === id).text, 'l');
      markiere();
      if (!still && belegt.every((x) => x !== null)) pruefen();
    };
    const raeumen = () => { belegt.fill(null); slots.forEach((s) => { while (s.firstChild) s.firstChild.remove(); }); kartenKn.forEach((c) => { c.classList.remove('ist-weg'); c.disabled = false; }); };
    async function pruefen() {
      sperre = true;
      const richtig = K.pruefeBau(a, belegt.slice());
      const erste = erstRichtig === null;
      if (erste) { erstRichtig = richtig; sek = (jetzt() - t0) / 1000; }
      stand = K.hilfeAntwort(stand, richtig);
      if (erste && kontext && kontext.aufErste) kontext.aufErste({ stand, gewaehlt: null, sek });
      if (richtig) {
        testMarke(ctx, ref, null);
        felder.classList.add('ist-richtig');
        await ctx.sleep(300);
        await UI.klang(ctx, a.ziel.key, normalArt(a.ziel.key));
        await lob(ctx, stand, true);
        aufgabeFertig(true);
        return;
      }
      await ctx.sleep(450);
      raeumen();
      sperre = false;
      await hilfeSchritt('falsch');
      markiere();
    }
    const hilfeItem = () => ({ key: a.ziel.key, gedehnt: UI.spielbar(a.ziel.key, 'g'), teil: UI.spielbar(a.ziel.key, 't') });
    async function hilfeSchritt(anlass) {
      let rr = K.hilfeSchritt(stand, hilfeItem(), anlass);
      stand = rr.stand;
      for (let g = 0; g < 5 && rr.hilfe === 'H3' && !(UI.spielbar(a.ziel.key, 'g') || UI.spielbar(a.ziel.key, 't')); g++) { const gen = stand.genutzt.slice(0, -1); rr = K.hilfeSchritt(stand, hilfeItem(), anlass); stand = rr.stand; stand.genutzt = gen.concat(stand.genutzt.slice(-1)); }
      if (!rr.hilfe) return;
      sperre = true;
      const h = rr.hilfe;
      UI.hilfeLog.push(h);
      if (erstRichtig === null && kontext && kontext.aufErste) kontext.aufErste({ stand, gewaehlt: null, sek: null });
      // Ü6 hat keine Schrift zum Mitfahren: H1 spielt die Silbe noch einmal vor (gedehnt, wenn es den Clip gibt), H2 zeigt nur die erste Karte (H4 löst erst)
      if (h === 'H1') { felder.classList.add('lt-glimm'); await UI.klang(ctx, a.ziel.key, UI.spielbar(a.ziel.key, 'g') ? 'g' : normalArt(a.ziel.key)); await ctx.sleep(500); felder.classList.remove('lt-glimm'); }
      else if (h === 'H2') {
        await UI.sag(ctx, UI.TEXTE.tippLaute);
        for (const id of loesung.slice(0, 1)) { const kn = kartenKn[a.karten.findIndex((x) => x.id === id)]; glimmen(kn); if (a.tonProKarte) await UI.klang(ctx, 'g:' + a.karten.find((x) => x.id === id).text, 'l'); else await ctx.sleep(250); }
      } else if (h === 'H3') { felder.classList.add('is-zusammen'); await UI.klang(ctx, a.ziel.key, UI.spielbar(a.ziel.key, 'g') ? 'g' : 't'); felder.classList.remove('is-zusammen'); }
      else {
        raeumen();
        loesung.forEach((id) => { const kn = kartenKn[a.karten.findIndex((x) => x.id === id)]; lege2(id, kn); });
        felder.classList.add('ist-richtig');
        await UI.klang(ctx, a.ziel.key, normalArt(a.ziel.key));
        await UI.sag(ctx, UI.TEXTE.sagAuch);
        await ctx.sleep(1200);
        aufgabeFertig(true);
        return;
      }
      sperre = false;
    }
    const lege2 = (id, kn) => { sperre = false; lege(id, kn, true); sperre = true; };
    kartenKn.forEach((c, i) => c.addEventListener('click', () => { if (!c.disabled) lege(a.karten[i].id, c); }));
    if (ton) ton.addEventListener('click', () => UI.klang(ctx, a.ziel.key, normalArt(a.ziel.key)));
    if (b.hilfe) b.hilfe.addEventListener('click', async () => { if (sperre) return; await hilfeSchritt('knopf'); markiere(); });
    if (a.vorlesen) { await UI.klang(ctx, a.ziel.key, normalArt(a.ziel.key)); }
    await UI.sag(ctx, UI.TEXTE.bau);
    if (!hier(ctx)) return null;
    sperre = false;
    t0 = jetzt();
    markiere();
    await p;
    return hier(ctx) ? { a, stand, gewaehlt: null, sek } : null;
  };

  /** Ü7 Silben-Teppich: Raster aus 6 bis 9 Silben, Flo sagt eine, das Kind tippt sie (allein: Wiedererkennen, zählt nicht). */
  UI.u7 = async function (ctx, a, kontext) {
    const b = buehne(ctx, a, Object.assign({ ohneHilfe: true }, eigenschaften(a, kontext)));
    const ref = {};
    const modus = a.schriftModus;
    const ton = knopf('lt-ton', '🔊', null, { 'aria-label': 'Noch einmal hören', data: { lt: 'nochmal' } });
    const gitter = el('div.lt-teppich', { role: 'group', 'aria-label': 'Silben', style: { '--spalten': String(a.zeilen === 2 ? Math.ceil(a.raster.length / 2) : 3) }, data: { lt: 'teppich', n: String(a.raster.length) } });
    let fertig = null;
    const p = new Promise((res) => { fertig = res; });
    const zellen = a.raster.map((t, i) => {
      const z = el('button.lt-zelle', { type: 'button', data: { lt: 'zelle', pos: String(i) } }, el('span.lt-bst', K.zeige(t, modus)));
      z.addEventListener('click', async () => {
        if (z.disabled) return;
        if (t === a.ziel.text) { z.classList.add('ist-richtig'); testMarke(ctx, ref, null); rauschen(ctx, 'pop'); await ctx.sleep(500); fertig(true); }
        else { z.classList.add('ist-aus'); z.disabled = true; await UI.klang(ctx, a.ziel.key, 'n'); }
      });
      gitter.appendChild(z);
      return z;
    });
    b.mitte.appendChild(ton);
    b.unten.appendChild(gitter);
    ton.addEventListener('click', () => UI.klang(ctx, a.ziel.key, 'n'));
    testMarke(ctx, ref, zellen[a.raster.indexOf(a.ziel.text)]);
    await UI.klang(ctx, a.ziel.key, 'n');
    await p;
    return hier(ctx) ? { a, stand: K.hilfeNeu(), gewaehlt: null, sek: null, ohneWertung: true } : null;
  };

  /**
   * Ü10 Lies – dann hör nach: Das Kind liest laut, tippt „Fertig gelesen“, tippt auf Flo und hört die richtige Fassung, dann „Hab ich auch so gesagt“
   * oder „Anders“ (dann macht Flo die Rutsche vor). Selbstkontrolle, nichts davon wird gewertet.
   */
  UI.u10 = async function (ctx, a, kontext) {
    const b = buehne(ctx, a, Object.assign({ ohneHilfe: true }, eigenschaften(a, kontext)));
    const ref = {};
    const istLaut = a.ziel.key.charAt(0) === 'g';
    const teile = istLaut ? [UI.lautText(a)] : UI.teile(a.ziel.text, a.schriftModus);
    const r = UI.rutsche(ctx, teile, { finger: !istLaut });
    if (istLaut) r.root.classList.add('ist-einzeln');
    b.mitte.appendChild(r.root);
    const lies = el('div.lt-lies', { data: { lt: 'lies' } }, el('span.lt-sym', { 'aria-hidden': 'true' }, '🗣️'), el('span.lt-txt', 'Lies laut!'));
    b.mitte.appendChild(lies);
    const fertig = knopf('lt-fertig', '✅', 'Fertig gelesen', { data: { lt: 'fertig' } });
    const flo = knopf('lt-flo', '🦊', 'Hör nach', { 'aria-label': 'Flo: die richtige Fassung hören', data: { lt: 'flo' } });
    const ja = knopf('lt-ja', '👍', 'Hab ich auch so gesagt', { data: { lt: 'ja' } });
    const anders = knopf('lt-anders', '🤔', 'Anders', { data: { lt: 'anders' } });
    flo.hidden = true; ja.hidden = true; anders.hidden = true;
    b.unten.appendChild(fertig);
    const reihe = el('div.lt-zeile', flo, ja, anders);
    b.unten.appendChild(reihe);
    UI.merke(ctx, UI.TEXTE.lies);
    let ende = null;
    const p = new Promise((res) => { ende = res; });
    // „Hör nach“, „Hab ich auch so gesagt“ und „Anders“ sind bis zum Antippen von „Fertig gelesen“ nicht da (hidden; css: .lt-wrap [hidden])
    fertig.addEventListener('click', async () => {
      fertig.hidden = true; lies.classList.add('ist-still'); flo.hidden = false;
      testMarke(ctx, ref, flo);
      glimmen(flo);
      UI.merke(ctx, UI.TEXTE.tippFlo);
      await UI.sag(ctx, UI.TEXTE.tippFlo);
    });
    flo.addEventListener('click', async () => {
      flo.disabled = true;
      await UI.klang(ctx, a.ziel.key, normalArt(a.ziel.key));
      flo.disabled = false;
      ja.hidden = false; anders.hidden = false;
      testMarke(ctx, ref, ja);
      UI.merke(ctx, UI.TEXTE.hastDuSo);
      await UI.sag(ctx, UI.TEXTE.hastDuSo);
    });
    ja.addEventListener('click', () => { testMarke(ctx, ref, null); rauschen(ctx, 'pop'); ende(true); });
    anders.addEventListener('click', async () => {
      anders.disabled = true; ja.disabled = true;
      testMarke(ctx, ref, null);
      if (!istLaut && r.karten.length > 1) { r.root.classList.remove('is-zusammen'); await ctx.sleep(100); await UI.verbindung(ctx, a.ziel.key, UI.spielbar(a.ziel.key, 'g') ? 'g' : 'n', r); }
      else await UI.klang(ctx, a.ziel.key, normalArt(a.ziel.key));
      await UI.sag(ctx, UI.TEXTE.sagAuch);
      ende(true);
    });
    testMarke(ctx, ref, fertig);
    await UI.sag(ctx, UI.TEXTE.lies);
    await p;
    return hier(ctx) ? { a, stand: K.hilfeNeu(), gewaehlt: null, sek: null, ohneWertung: true } : null;
  };

  /** Ü11 Laut-Roboter (Hör-Podest 1b, ohne Wertung): Flo sagt ein echtes Wort gedehnt und verbunden, das Kind wählt unter drei Bildern; danach steht das Wort da. */
  UI.u11 = async function (ctx, a, kontext) {
    const b = buehne(ctx, a, Object.assign({ ohneHilfe: true }, eigenschaften(a, kontext)));
    const ref = {};
    const ton = knopf('lt-ton', '🔊', null, { 'aria-label': 'Noch einmal hören', data: { lt: 'nochmal' } });
    const wahl = el('div.lt-wahl.ist-bilder', { role: 'group', 'aria-label': 'Bilder', data: { lt: 'bilder', n: String(a.antworten.length) } });
    const kn = a.antworten.map((x, i) => {
      const c = el('button.lt-bild', { type: 'button', 'aria-label': 'Bild ' + (i + 1), data: { lt: 'bild', pos: String(i) } }, el('span.lt-emoji', { 'aria-hidden': 'true' }, x.bild || '❔'));
      wahl.appendChild(c);
      return c;
    });
    b.mitte.appendChild(ton);
    b.unten.appendChild(wahl);
    UI.merke(ctx, UI.TEXTE.bild);
    ton.addEventListener('click', () => UI.klang(ctx, a.ziel.key, 'g'));
    let fertig = null, gewaehlt = null;
    const p = new Promise((res) => { fertig = res; });
    let aktiv = false;
    kn.forEach((c, i) => c.addEventListener('click', async () => {
      if (!aktiv || c.disabled) return;
      if (gewaehlt === null) gewaehlt = i;
      if (i === a.loesung) {
        aktiv = false; testMarke(ctx, ref, null);
        c.classList.add('ist-richtig');
        const wort = el('div.lt-wort', { data: { lt: 'wort' } }, el('span.lt-bst', a.nurGross ? K.zeige(a.ziel.text, 'gross') : a.ziel.text));
        b.mitte.appendChild(wort);
        await UI.klang(ctx, a.ziel.key, 'n');
        await lob(ctx, { stufe: 0, ersteAntwort: gewaehlt === i }, false);
        fertig(true);
      } else { c.classList.add('ist-aus'); c.disabled = true; await UI.klang(ctx, a.ziel.key, 'g'); }
    }));
    await UI.klang(ctx, a.ziel.key, 'g');
    await UI.sag(ctx, UI.TEXTE.bild);
    aktiv = true;
    testMarke(ctx, ref, kn[a.loesung]);
    await p;
    return hier(ctx) ? { a, stand: K.hilfeNeu(), gewaehlt, sek: null, ohneWertung: true } : null;
  };

  /** Eine Aufgabe nach ihrer Übungsform spielen. Liefert { a, stand, gewaehlt, sek, … } oder null. */
  UI.laufe = function (ctx, a, kontext) {
    const f = { U1: UI.u1, U2: UI.u2, U3: UI.u3, U4: UI.u4, HS: UI.hs, U5: UI.u5, U6: UI.u6, U7: UI.u7, U10: UI.u10, U11: UI.u11 }[a.uebung];
    if (!f) return Promise.resolve(null);
    UI.aktuell = a;
    return f(ctx, a, kontext);
  };
  /** Bausteine für die Module des Tandems und des Lese-Checks (AP6): treppe-tandem.js, treppe-check.js */
  UI.bau = { buehne, knopf, testMarke, glimmen, lob, blasen, auswahlLauf, vergleich, rauschen };
  /** Zeitlose Zustandshilfen für Tests */
  UI.gebaut = ['U1', 'U2', 'U3', 'U4', 'HS', 'U5', 'U6', 'U7', 'U10', 'U11'];
})();
