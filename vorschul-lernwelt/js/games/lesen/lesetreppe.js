/* ==========================================================================
   Spiel „Flos Lese-Treppe“ (lesetreppe) – Sitzung, Startkarte, Treppenbild, Feier (AP5)
   Quelle: docs/LESEN-LERNEN-KONZEPT.md, 4.1, 4.4 (Stufen 1 bis 4b), 4.9 (Sitzung, Motivation, Belohnung), 6.1, 6.2, Abschnitt 7 „AP5“.

   Aufbau
   - Übungsformen, Rutsche, Hilfe-Leiter: js/games/lesen/treppe-ui.js (LT.leseTreppe.ui)
   - Regeln (Sitzungsplan, Bewertung, Karteikasten-Aktion, Ratemuster): js/games/lesen/treppe-kern.js (LT.leseTreppe.kern)
   - Speichern: nur über LT.progress (P.lesenBeleg sofort bei jeder ersten Antwort, P.lesenKarte je Aufgabe, P.lesenSitzungBuchen am Ende,
     P.lesenAufstiegPruefen vor dem Planen) in profile.lesen und profile.items.lesetreppe
   - Töne: nur über LT.laut (siehe treppe-ui.js); Sätze nur mit vorhandener Aufnahme

   Ablauf einer Sitzung (4.9): Startkarte („Allein mit Flo“, „Zu zweit“ = Lese-Tandem, für Erwachsene „Lese-Check“ und „Lesekarten“; treppe-tandem.js und
   treppe-check.js, AP6) → Aufgaben nach K.sitzungsplan → bei einem
   Ratemuster Pause und eine leichte Aufgabe, danach ohne Wertung weiter → Buchen → ruhige Feier (Treppenbild, Flo, ein Signalton).
   Höchstens zwei Sitzungen je Tag und Gerät (K.darfSitzung): danach Pausenkarte „Das reicht für heute.“
   Stufe: Testmodus: Level 1 bis 5 = Stufe 1, 2, 3, 4a, 4b. Sonst ctx.params.stufe (Reise, AP8) oder die angezeigte Stufe aus profile.lesen.

   Ton in der Praxis: Alle Clips sind zunächst „ungeprüft“ (LT.lesenAudio.STATUS ist leer). LT.laut spielt nur Geprüftes, bis die Eltern die Hörprobe
   abgeschlossen haben (Elternbereich, Lesen lernen). Bis dahin zeigt das Spiel eine Hinweiskarte für Erwachsene, statt stumm zu üben. Im Testmodus
   werden ungeprüfte Clips zugelassen, damit die Tests laufen (Wiedergabe selbst entfällt dort, siehe UI.klang).
   ========================================================================== */
(function () {
  'use strict';
  const LT = window.LT;
  const U = LT.util;
  const el = U.el;
  const K = LT.leseTreppe && LT.leseTreppe.kern;
  const UI = LT.leseTreppe && LT.leseTreppe.ui;
  const D = LT.lesenDaten;
  if (!K || !UI || !D) throw new Error('lesetreppe.js: treppe-kern.js und treppe-ui.js müssen vorher geladen sein');
  const P = () => LT.progress;
  const GEBAUT = K.STUFEN.indexOf(K.GEBAUT_BIS) + 1; // gebaute Stufen: 1, 2, 3, 4a, 4b → 5
  const MIN_ERGEBNISSE_BEI_ABBRUCH = 6; // ein Abbruch nach wenigen Aufgaben bucht nichts (und verbraucht keine Tagessitzung)

  /* ======================================================================
     1  Treppenbild (6.1)
     ====================================================================== */
  /**
   * Die zehn sichtbaren Stufen mit Podesten (4, 5, 7, 8). Flo steht auf der aktuellen. Fertig = alle Teilstufen sicher oder die Stufe liegt unter der
   * aktuellen: Die aktuelle Stufe ist die erste nicht sichere ab der Startstufe des Lese-Checks (6.4), alles darunter ist also sicher oder vom Check
   * übersprungen. Übersprungene Stufen erscheinen wie erstiegen („Flo steigt Stufe für Stufe“, 4.9), nicht als offene Stufen hinter Flo.
   */
  UI.treppenBild = function (stufe, lesen) {
    const l = lesen || {};
    const sicher = l.sicher || {};
    const info = D.STUFEN_INFO;
    const sichtbar = info[stufe] ? info[stufe].sichtbar : 1;
    const W = 320, Hh = 176, n = 10, bw = 28;
    let svg = '<svg viewBox="0 0 ' + W + ' ' + Hh + '" role="img" aria-label="Treppe mit zehn Stufen" focusable="false">';
    for (let i = 0; i < n; i++) {
      const s = i + 1;
      const ids = K.STUFEN.filter((id) => info[id].sichtbar === s);
      const unter = s < sichtbar; // unter Flos Stufe: sicher oder vom Lese-Check übersprungen
      const fertig = ids.length > 0 && (unter || ids.every((id) => sicher[id]));
      const podest = ids.some((id) => info[id].podest);
      const h = 14 + i * 14;
      const x = 12 + i * bw;
      const top = Hh - 6 - h;
      const cls = 'lt-st ' + (s === sichtbar ? 'ist-jetzt' : fertig ? 'ist-fertig' : 'ist-offen');
      svg += '<rect class="' + cls + '" x="' + x + '" y="' + top + '" width="' + (bw - 2) + '" height="' + h + '" rx="5"/>';
      // Podest: ein Absatz auf halber Höhe der Stufe (breiter als die Stufe, ragt nach vorn heraus)
      if (podest) svg += '<rect class="lt-podest" x="' + (x - 13) + '" y="' + (top + Math.round(h / 2) - 3) + '" width="' + (bw + 11) + '" height="7" rx="3"/>';
      // Geländer: grau, die ganze Treppe entlang; gefüllt ist der Anteil der geschafften Teilstufen
      const anteil = ids.length ? ids.filter((id) => sicher[id] || unter).length / ids.length : 0;
      const gy = top - 11, gx0 = x + 3, gx1 = x + bw - 5;
      svg += '<g class="lt-gelaender" data-anteil="' + anteil.toFixed(2) + '"><line class="lt-gl-grau" x1="' + gx0 + '" y1="' + gy + '" x2="' + gx1 + '" y2="' + gy + '"/><line class="lt-gl-pfosten" x1="' + gx0 + '" y1="' + gy + '" x2="' + gx0 + '" y2="' + (top + 1) + '"/>';
      if (anteil > 0) svg += '<line class="lt-gl-voll" x1="' + gx0 + '" y1="' + gy + '" x2="' + (gx0 + (gx1 - gx0) * anteil).toFixed(1) + '" y2="' + gy + '"/>';
      svg += '</g>';
      if (fertig && s !== sichtbar) svg += '<text class="lt-haken" x="' + (x + (bw - 2) / 2) + '" y="' + (Hh - 14) + '" text-anchor="middle" aria-hidden="true">★</text>';
    }
    svg += '</svg>';
    const i0 = sichtbar - 1;
    const fx = (12 + i0 * bw + (bw - 2) / 2) / W;
    const fh = (6 + 14 + i0 * 14 + 6) / Hh;
    return el('div.lt-treppe', { data: { lt: 'treppe', stufe: String(sichtbar) } },
      el('div.lt-treppe-svg', { html: svg }),
      el('div.lt-treppe-flo', { 'aria-hidden': 'true', html: LT.ui.floSVG(), style: { left: (fx * 100).toFixed(1) + '%', bottom: (fh * 100).toFixed(1) + '%' } }));
  };

  /* ======================================================================
     2  Karten: Start, Pause, Hinweis, Feier
     ====================================================================== */
  const warte = (ctx, node) => new Promise((res) => { node.addEventListener('click', () => res(true), { once: true }); });
  const symKnopf = (cls, symbol, text, lt) => el('button.' + (/^lt-sekundaer/.test(cls) ? '' : 'lt-gross.') + cls, { type: 'button', data: { lt } }, el('span.lt-sym', { 'aria-hidden': 'true' }, symbol), el('span.lt-txt', text));
  function karte(ctx, cls, ...kinder) {
    U.clear(ctx.stage);
    try { LT.ui.hideBubble(); } catch (e) { /* ohne Blase weiter */ }
    const w = el('div.lt-wrap.lt-karte-seite.' + cls, ...kinder);
    ctx.stage.appendChild(w);
    return w;
  }

  /**
   * Startkarte: Treppe, „Allein mit Flo“, „Zu zweit“ (Tandem, 4.8) und darunter für Erwachsene zwei kleinere Knöpfe: „Lese-Check“ (Stufe 0, 4.4) und
   * „Lesekarten“ (4.8, Variante ohne Wertung). Liefert 'allein' | 'zweit' | 'check' | 'karten'.
   */
  async function startKarte(ctx, stufe) {
    const allein = symKnopf('lt-allein', '🦊', 'Allein mit Flo', 'allein');
    const zweit = symKnopf('lt-zweit', '👨‍👧', 'Zu zweit', 'zweit');
    const check = symKnopf('lt-sekundaer.lt-check', '🧭', 'Lese-Check', 'check');
    const karten = symKnopf('lt-sekundaer.lt-karten', '🃏', 'Lesekarten', 'karten');
    const l = P().lesen();
    karte(ctx, 'lt-start',
      el('h2.lt-titel', 'Flos Lese-Treppe'),
      UI.treppenBild(stufe, l),
      el('div.lt-wahlzeile', allein, zweit),
      el('div.lt-wahlzeile.lt-zweite-zeile', { 'aria-label': 'Für Erwachsene' }, check, karten),
      l.check ? null : el('p.lt-klein-hinweis', { data: { lt: 'check-hinweis' } }, 'Für Erwachsene: Der Lese-Check zeigt in drei bis fünf Minuten, wo Ihr Kind beginnt.'));
    UI.merke(ctx, '');
    ctx.markTest(allein, true);
    UI.glimmen(allein); // der Satz „Los geht's!“ ist noch nicht aufgenommen: Flos Knopf leuchtet stattdessen
    const wahl = (knopf, w) => new Promise((res) => knopf.addEventListener('click', () => res(w), { once: true }));
    const p = Promise.race([wahl(allein, 'allein'), wahl(zweit, 'zweit'), wahl(check, 'check'), wahl(karten, 'karten')]);
    UI.sag(ctx, UI.KANDIDATEN.losGehts);
    return p;
  }

  /** Pausenkarte: genug für heute oder nach einem Ratemuster. text: Satz (gesprochen nur mit Aufnahme), sub: Satz auf dem Bildschirm. */
  async function pauseKarte(ctx, art, text, sub, knopfText) {
    const weiter = symKnopf('lt-weiter', art === 'heute' ? '✅' : '➜', knopfText, 'pause-weiter');
    karte(ctx, 'lt-pause',
      el('div.lt-pausenflo', { 'aria-hidden': 'true', html: LT.ui.floSVG() }),
      el('p.lt-pausentext', { data: { lt: 'pause', art } }, text),
      sub ? el('p.lt-pausensub', sub) : null,
      el('div.lt-wahlzeile', weiter));
    UI.merke(ctx, '');
    ctx.markTest(weiter, true);
    const gesprochen = UI.sag(ctx, text); // nur ein Satz mit Aufnahme wird gesprochen (UI.sag prüft)
    await Promise.all([warte(ctx, weiter), gesprochen]);
  }

  /** Hinweis für Erwachsene: ohne freigegebene Aufnahmen bleibt die Lese-Treppe stumm und wäre nicht lösbar (5.4). Der Grund steht im Text (UI.tonGrund). */
  async function toninfo(ctx) {
    const ok = symKnopf('lt-zurueck', '↩️', 'Zurück', 'zurueck');
    const grund = UI.tonGrund();
    const T = {
      aus: ['Die natürliche Stimme ist ausgeschaltet', 'Für Erwachsene: Die Lese-Treppe spielt Laute und Silben nur mit Flos aufgenommener Stimme, nie mit der Stimme des Geräts. Bitte stellen Sie im Elternbereich die Stimme wieder auf Flo (natürliche Stimme).'],
      gesperrt: ['Für diese Stufe ist noch nicht genug freigegeben', 'Für Erwachsene: In der Hörprobe sind Clips dieser Stufe als unsauber oder falsch beurteilt oder noch nicht fertig gehört. Üben Sie diese Stufe vorerst „Zu zweit“. Unter „Lesen lernen“ in der Hörprobe können Sie offene Clips hören und neu beurteilen.'],
      ungehoert: ['Noch kein Ton freigegeben', 'Für Erwachsene: Die Lese-Treppe spielt nur Laute, Silben und Wörter, die Sie angehört und freigegeben haben. Bitte machen Sie im Elternbereich unter „Lesen lernen“ die Hörprobe. Danach kann Ihr Kind üben. Zu zweit geht es auch schon jetzt. Schon auf einem anderen Gerät gehört? Dort „Ergebnis sichern“, hier „Aus Text wiederherstellen“.'],
    }[grund];
    karte(ctx, 'lt-hinweis',
      el('div.lt-hinweisbox', { role: 'note', data: { lt: 'ton-hinweis', grund } },
        el('p.lt-hinweis-titel', T[0]),
        el('p', T[1])),
      el('div.lt-wahlzeile', ok));
    ctx.markTest(ok, true);
    await warte(ctx, ok);
  }

  /** Feier (4.9): ein ruhiges Bild, ein Signalton, höchstens ein gesprochener Satz. Bei einem Aufstieg größer. */
  async function feier(ctx, stufe, ereignisse, anzahl) {
    const aufstieg = ereignisse.some((e) => e.art === 'aufstieg');
    const ok = symKnopf('lt-weiter', '✅', 'Fertig', 'feier-weiter');
    const lesen = P().lesen();
    const neu = aufstieg ? K.stufeAngezeigt(lesen, K.GEBAUT_BIS).angezeigt : stufe;
    karte(ctx, 'lt-feier' + (aufstieg ? '.ist-aufstieg' : ''),
      el('p.lt-feiertext', { data: { lt: 'feier', aufstieg: aufstieg ? '1' : '0' } }, aufstieg ? UI.KANDIDATEN.aufstieg : 'Geschafft!'),
      UI.treppenBild(neu, lesen),
      anzahl > 0 ? el('p.lt-feiersub', 'Heute geübt: ' + anzahl + (anzahl === 1 ? ' Aufgabe' : ' Aufgaben')) : null,
      el('div.lt-wahlzeile', ok));
    UI.merke(ctx, '');
    try { LT.sfx.play(aufstieg ? 'levelup' : 'win'); } catch (e) { /* ohne Ton weiter */ }
    ctx.markTest(ok, true);
    if (aufstieg) { if (!(await UI.sag(ctx, UI.KANDIDATEN.aufstieg))) await UI.sag(ctx, UI.TEXTE.hurra); } else await UI.sag(ctx, UI.TEXTE.geschafft);
    await warte(ctx, ok);
  }

  /**
   * Elternschranke vor „Zu zweit“ (die Urteile zählen für die nächste Stufe) und vor dem Lese-Check (er hebt die Startstufe an): nur mit dem Elternpasswort.
   * Flo sagt dem Kind, was zu tun ist (Kreuz antippen). dialog: { title, text } (ohne Angabe die Texte für „Zu zweit“). Liefert true bei richtigem Passwort.
   */
  async function schranke(ctx, dialog) {
    try { LT.ui.hideBubble(); } catch (e) { /* ohne Blase weiter */ }
    let offen = true;
    ctx.onCleanup(() => { const x = offen && document.querySelector('.overlay.gate .gate-close'); if (x) x.click(); }); // Spiel verlassen: Dialog schließen
    const p = LT.ui.askPassword(dialog || { title: 'Zu zweit: für Erwachsene', text: 'Ihr Urteil zählt für die nächste Stufe. Bitte das Elternpasswort eingeben.' });
    UI.sag(ctx, UI.TEXTE.nurEltern);
    const ok = await p;
    offen = false;
    return ok && ctx.active;
  }

  /** Bausteine für treppe-tandem.js und treppe-check.js (AP6): Karten, Pause, Feier, Hinweis ohne Ton, Elternschranke. */
  UI.seite = { karte, symKnopf, warte, pauseKarte, feier, toninfo, einstellungen, schranke };

  /* ======================================================================
     3  Stufe, Einstellungen, Plan
     ====================================================================== */
  function stufeFuer(ctx) {
    const p = ctx.params || {};
    const ok = (s) => K.STUFEN.indexOf(s) >= 0 && K.stufeIndex(s) <= K.stufeIndex(K.GEBAUT_BIS);
    if (p.stufe && ok(String(p.stufe))) return String(p.stufe);
    if (LT.config.test && !UI.echteStufe) return K.STUFEN[U.clamp(ctx.level || 1, 1, GEBAUT) - 1]; // UI.echteStufe: Testschalter, nimmt den echten Pfad P.lesenStufe
    // Reichen die gesicherten Belege schon (App vor dem Ende geschlossen, zweites Gerät), steigt das Kind jetzt auf
    P().lesenAufstiegPruefen({ gebautBis: K.GEBAUT_BIS, schriftEinst: einstellungen().schrift });
    const st = P().lesenStufe(K.GEBAUT_BIS);
    return st && st.angezeigt ? st.angezeigt : '1';
  }
  /**
   * Einstellungen aus dem Elternbereich (Karte „Flos Lese-Treppe für Ihr Kind“, E4/E5). Schrift: 'gross' (Standard: nur Großbuchstaben, das Kind geht noch nicht
   * zur Schule), 'auto' (später auch kleine Buchstaben) oder 'buch'. Ohne Einstellung gilt 'gross'. Dazu die feste Grapheme-Folge der App (fibel).
   */
  function einstellungen() {
    let s = {};
    try { s = P().settings() || {}; } catch (e) { s = {}; }
    const schrift = K.schriftEinst(s.lesenSchrift);
    const fibel = Array.isArray(s.lesenFibel) ? s.lesenFibel : undefined;
    return { schrift, fibel };
  }
  const quoteHeute = (lesen, stufe, tag, schreiber) => {
    const z = ((((lesen.nachweis || {})[stufe] || {})[tag]) || {})[schreiber];
    return z && z.n >= 8 ? z.ok / z.n : undefined;
  };
  const seedNeu = () => (Math.floor(Math.random() * 0x7fffffff) ^ (Date.now() & 0x7fffffff)) >>> 0;

  /** Der Kern wählt Ziele und Ablenker nur aus freigegebenen Clips (K.freigabe: Hörprobe, Stimme an) und rechnet den Aufstieg nur mit allein spielbaren Items. */
  function mitFreigabe(fn) {
    const alt = K.freigabe;
    K.freigabe = (key, art) => UI.spielbar(key, art);
    try { return fn(); } finally { K.freigabe = alt; }
  }
  function planBauen(stufe, rnd) {
    const now = Date.now();
    const tag = U.today(new Date(now));
    const schreiber = P().tabId();
    const lesen = P().lesen();
    const e = einstellungen();
    return mitFreigabe(() => K.sitzungsplan({ lesen, kasten: P().items('lesetreppe'), now, tag, schreiber },
      { rnd, stufe, gebautBis: K.GEBAUT_BIS, schriftEinst: e.schrift, fibel: e.fibel, quote: quoteHeute(lesen, stufe, tag, schreiber) }));
  }
  /** Aufgaben, deren Clips fehlen oder nicht freigegeben sind, fallen weg (4.6, 5.4). */
  const spielbarePlan = (plan) => Object.assign({}, plan, { eintraege: plan.eintraege.filter((e) => UI.machbar(e.aufgabe)).map((e, i) => Object.assign({}, e, { nr: i })) });

  /* ======================================================================
     4  Die Sitzung
     ====================================================================== */
  const MIN_PRUEF_ALLEIN = 5;
  async function sitzung(ctx, stufe) {
    const rnd = K.rng(seedNeu());
    let plan = spielbarePlan(planBauen(stufe, rnd));
    // zu wenige machbare Prüfaufgaben (kein Ton, gesperrte Clips der Hörprobe): Hinweis für Erwachsene statt einer Stufe ohne Belege
    if (plan.eintraege.filter((e) => e.pruef).length < MIN_PRUEF_ALLEIN) { await toninfo(ctx); return 'kein-ton'; }

    const ergebnisse = [];
    const sid = Date.now(); // Kennung der Sitzung: Belege werden je Sitzung geführt (mehrfaches Sichern zählt nichts doppelt)
    LT.leseTreppe.verlauf = { stufe, ergebnisse, plan }; // für die Tests
    const sichern = (liste) => mitFreigabe(() => P().lesenBeleg({ stufe, sitzung: sid, ergebnisse: liste }));
    const bewerte = (a, x) => K.bewerte(a, x.stand, { gewaehlt: x.gewaehlt == null ? undefined : x.gewaehlt, sek: x.sek == null ? undefined : x.sek, kasten: P().items('lesetreppe') });
    let gebucht = false, ratemuster = false, regulaer = false, ereignisse = [];
    const buchen = (vollstaendig) => {
      if (gebucht || !ergebnisse.length) return;
      gebucht = true;
      const r = mitFreigabe(() => P().lesenSitzungBuchen({ stufe, sitzung: sid, ergebnisse, vollstaendig: K.vollstaendig(vollstaendig, ratemuster), ratemuster: ratemuster ? true : undefined }));
      ereignisse = (r && r.ereignisse) || [];
    };
    // Abbruch (Zurück-Knopf, Seite verlassen): nur eine längere Sitzung wird gebucht, und nie als vollständig
    ctx.onCleanup(() => { if (!gebucht && ergebnisse.length >= MIN_ERGEBNISSE_BEI_ABBRUCH) buchen(false); });

    const t0 = Date.now();
    let idx = 0, geuebt = 0;
    const gesamt = () => Math.max(1, Math.min(plan.eintraege.length, 24));
    // Neue Grapheme jeder Stufe: kurze Vorstellkarten (Ü1, groß und klein, ohne Wertung), damit der Laut vor der ersten Aufgabe einmal gehört wurde (4.3)
    if (plan.neueGrapheme && plan.neueGrapheme.length) {
      for (const g of plan.neueGrapheme.slice(0, 4)) {
        const it = D.helfer.item('g:' + g);
        const a = it && K.aufgabe(stufe, 'U1', rnd, { ziel: it, pruef: false, schriftEinst: plan.schriftEinst });
        if (!a || !UI.machbar(a)) continue;
        a.schrift = a.schrift || 'gross';
        a.doppel = !a.nurGross; // bei „nur Großbuchstaben“ nur die Großform, sonst groß und klein nebeneinander (UI.lautText)
        const erg = await UI.laufe(ctx, a, { nr: -1, anteil: 0 });
        if (!erg) return false;
      }
    }
    for (;;) {
      if (!ctx.active) return false;
      const st = K.naechsterSchritt(plan, idx, (Date.now() - t0) / 1000);
      if (st.ende) { regulaer = true; break; }
      idx = st.idx;
      const e = plan.eintraege[idx];
      const a = e.aufgabe;
      // der Beleg wird sofort bei der ersten Antwort (oder der ersten Hilfe davor) gesichert, nicht erst am Ende der Aufgabe
      const aufErste = a.pruef ? (x) => sichern(ergebnisse.concat(bewerte(a, x))) : undefined;
      const erg = await UI.laufe(ctx, a, { nr: idx, anteil: idx / gesamt(), aufErste });
      if (!erg || !ctx.active) return false;
      geuebt++;
      if (!erg.ohneWertung) {
        const r = bewerte(a, erg);
        ergebnisse.push(r);
        sichern(ergebnisse);
        if (r.kasten && !ratemuster) P().lesenKarte(r.key, r.kasten, Date.now(), a.schrift);
        if (!ratemuster && K.ratemuster(ergebnisse)) {
          ratemuster = true;
          await pauseKarte(ctx, 'rate', UI.TEXTE.pause, 'Wir machen es jetzt ganz leicht.', 'Weiter');
          if (!ctx.active) return false;
          const leicht = mitFreigabe(() => K.leichteAufgabe(plan, rnd));
          if (leicht && UI.machbar(leicht)) { const x = await UI.laufe(ctx, leicht, { nr: idx, anteil: idx / gesamt() }); if (!x) return false; }
        } else if (r.zwilling && !ratemuster) {
          // Zwilling nur mit freigegebenen Clips (wie der Plan, spielbarePlan): sonst entfällt er, statt stumm zu bleiben
          const neu = mitFreigabe(() => K.zwillingEinfuegen(plan, idx, r, rnd));
          if (neu !== plan && neu.eintraege.every((x) => x.rolle !== 'zwilling' || UI.machbar(x.aufgabe))) { plan = neu; LT.leseTreppe.verlauf.plan = plan; }
        }
      }
      idx++;
    }
    buchen(regulaer);
    if (!ctx.active) return false;
    await feier(ctx, stufe, ereignisse, geuebt);
    return true;
  }

  /* ======================================================================
     5  Registrierung
     ====================================================================== */
  LT.registerGame({
    id: 'lesetreppe',
    area: 'sprache',
    title: 'Flos Lese-Treppe',
    icon: '🪜',
    type: 'free',
    kind: 'lern',
    levels: GEBAUT,
    itemMax: 400,
    nurAufnahme: true, // 🔊 und Flo sprechen die Anweisung nur als Aufnahme (engine.js, speech.js), nie mit der Gerätestimme
    parent: {
      skill: 'Lesen lernen: Laute zu Silben verbinden (Lautieren)',
      goal: 'Ihr Kind lernt in kleinen Schritten, Buchstaben zu Silben zusammenzuschieben und zu lesen: Es hört die Laute, schiebt die Buchstabenkarten zusammen und prüft selbst, ob es richtig gelesen hat. Die Aufgaben wählen nur Laute und Silben, zu denen es eine freigegebene Aufnahme gibt. Raten wird nicht belohnt. Die nächste Stufe kommt ohne Wartezeit, sobald die ersten Antworten fast alle stimmen; den Stand sehen Sie im Elternbereich unter „Lesen lernen“. Alles steht in Großbuchstaben (Druckschrift), weil Ihr Kind noch nicht zur Schule geht; „Schrift: automatisch“ (später kleine Buchstaben) stellen Sie im Elternbereich unter „Lesen lernen“ ein.',
      levels: [
        'Stufe 1: Laute statt Buchstabennamen (M, A, L, O), Hören und Wiederfinden',
        'Stufe 2: Hör-Rutsche mit Schrift: die gehörte Silbe mitsprechen, unter geschriebenen Silben wiederfinden und aus Karten bauen',
        'Stufe 3: Silben-Rutsche: die geschriebene Silbe selbst verbinden',
        'Stufe 4, erster Teil: Zaubersilben mit weiteren Lauten',
        'Stufe 4, zweiter Teil: umgekehrte Silben (zum Beispiel „AM“, „IM“)',
      ],
      tip: 'Üben Sie nicht mit „Buchstabennamen“, sondern mit den Lauten (mmm, sss, lll statt „Em“, „Es“, „El“). Zwei kurze Sitzungen am Tag reichen. Fragen Sie danach: „Zeig mir, wie Flo die Buchstaben zusammenschiebt.“',
    },
    speechTexts() { return UI.alleTexte(); },

    async play(ctx) {
      const test = !!LT.config.test;
      const alt = LT.laut ? LT.laut.config.ungeprueft : false;
      if (test && LT.laut && !UI.strictAudio) LT.laut.config.ungeprueft = true;
      ctx.onCleanup(() => { if (LT.laut) LT.laut.config.ungeprueft = alt; });
      const p = ctx.params || {};
      // Ohne gelaufene Sitzung (Karten, „Zurück“, Tagesgrenze) gibt es keine Runde und keine Sterne: { ohneRunde: true } (engine.js).
      // Nach einer echten Sitzung feiert das Spiel selbst (Treppenbild); die Engine zeigt kein zweites Rundenende ({ eigenesEnde: true }).
      let stufe = stufeFuer(ctx);
      let direkt = p.modus || null; // Tests und Reise: gleich ins Tandem, in den Lese-Check oder zu den Lesekarten
      const interaktiv = !test || !!p.karte || !!direkt;
      for (;;) {
        if (interaktiv) {
          for (;;) {
            const wahl = direkt || (await startKarte(ctx, stufe));
            const warDirekt = !!direkt;
            direkt = null;
            if (!ctx.active) return { ohneRunde: true };
            if (wahl === 'allein') break;
            const mod = LT.leseTreppe[wahl === 'zweit' ? 'tandem' : wahl === 'check' ? 'check' : 'lesekarten'];
            if (!mod || typeof mod.start !== 'function') return { ohneRunde: true }; // Tandem, Check und Lesekarten sind immer geladen (index.html)
            // 'zurueck' = zurück zur Startkarte; true = eine Tandem-Sitzung lief (feiert selbst, zählt als Runde); sonst ohne Runde zurück zur Insel
            const r = await mod.start(ctx, { stufe, grenze: !!p.grenze, checkModus: p.checkModus });
            if (!ctx.active) return { ohneRunde: true };
            if (r === true && wahl === 'zweit') return { eigenesEnde: true };
            // direkter Einstieg (Tests, Reise): nach dem Check zurück zur Insel; sonst zur Startkarte (nach dem Check gilt vielleicht eine andere Stufe)
            if (r === 'zurueck' || (wahl === 'check' && !warDirekt)) { stufe = stufeFuer(ctx); continue; }
            return { ohneRunde: true };
          }
        }
        if ((!test || p.grenze) && !K.darfSitzung(P().lesen(), U.today(), P().tabId())) {
          await pauseKarte(ctx, 'heute', UI.TEXTE.heuteGenug, UI.KANDIDATEN.morgen, 'Fertig');
          return { ohneRunde: true };
        }
        const lief = await sitzung(ctx, stufe);
        if (lief === 'kein-ton' && interaktiv && ctx.active) { stufe = stufeFuer(ctx); continue; } // Hinweis „Zurück“: wieder zur Startkarte (dort ist „Zu zweit“ ohne Hörprobe möglich)
        return lief === true ? { eigenesEnde: true } : { ohneRunde: true };
      }
    },
  });
})();
