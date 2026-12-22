/* ==========================================================================
   Flos Lese-Treppe – Lese-Tandem („Zu zweit“) und Lesekarten je Stufe (AP6)
   Quelle: docs/LESEN-LERNEN-KONZEPT.md, Abschnitt 4.8 (Lese-Tandem, Coaching-Sätze, Wertung, Schutz gegen versehentliches Tippen, Variante ohne Wertung),
   4.4 (Stufe 1: Tandem mit allen Graphemen), 4.7 (Karteikasten, Wertung), 6.4 (Speichern), Abschnitt 7 „AP6“.

   Namensraum: LT.leseTreppe.tandem (start, sitzung, erklaert, itemSeite, ERKLAERUNG) und LT.leseTreppe.lesekarten (start).
   Aufgerufen von lesetreppe.js (Startkarte: „Zu zweit“, „Lesekarten“) und vom Lese-Check (treppe-check.js, Teile im Tandem).
   Rechenregeln kommen aus dem Kern: K.tandemPlan (15 Items, 12 aus der Stufe, keine Auswahlaufgaben), K.bewerteTandem (gelesen = ohne Hilfe, mit Hilfe = H2,
   noch nicht = H4), K.coaching, P.lesenKarte (Karteikasten), P.lesenBeleg (jedes Urteil sofort) und P.lesenSitzungBuchen (6.4).
   „Zu zweit“ liegt hinter der Elternschranke (S.schranke): Die Urteile zählen als Belege für die nächste Stufe.

   Ablauf einer Aufgabe (4.8): Das Item erscheint groß, ohne Ton. Flo sagt kurz „Lies vor!“ (nur mit Aufnahme). Das Kind liest laut, der Erwachsene wartet.
   Unten drei Knöpfe „gelesen“, „mit Hilfe“, „noch nicht“, die erst eine Sekunde nach Erscheinen reagieren; darüber ein Coaching-Satz in kleiner Schrift.
   „noch nicht“: Flo spielt H3 (gedehnt, wenn es den Clip gibt) und H4 (normal, „Sag es auch!“), das Kind spricht nach, das Item kommt nach ein bis zwei
   anderen Aufgaben noch einmal (Zwilling: kein Beleg, schreibt aber den Karteikasten).
   Regeln: Laute, Silben, Wörter klingen nur über LT.laut (UI.klang); gesprochene Sätze nur mit Aufnahme (UI.sag). Das Tandem braucht keine freigegebenen
   Aufnahmen: Es zeigt Schrift und der Erwachsene urteilt.
   ========================================================================== */
(function () {
  'use strict';
  const LT = window.LT;
  const U = LT.util;
  const el = U.el;
  const K = LT.leseTreppe && LT.leseTreppe.kern;
  const UI = LT.leseTreppe && LT.leseTreppe.ui;
  const D = LT.lesenDaten;
  if (!K || !UI || !UI.bau || !UI.seite || !D) throw new Error('treppe-tandem.js: treppe-kern.js, treppe-ui.js und lesetreppe.js müssen vorher geladen sein');
  const B = UI.bau;
  const S = UI.seite;
  const SW = D.SCHWELLEN;
  const P = () => LT.progress;
  const T = (LT.leseTreppe.tandem = {});
  const MIN_ERGEBNISSE_BEI_ABBRUCH = 6; // wie in lesetreppe.js: ein Abbruch nach wenigen Aufgaben bucht nichts
  const seedNeu = () => (Math.floor(Math.random() * 0x7fffffff) ^ (Date.now() & 0x7fffffff)) >>> 0;

  /* ======================================================================
     1  Erklärseite für Erwachsene (einmalig, 4.8 „Aufruf“)
     ====================================================================== */
  T.ERKLAERUNG = {
    titel: 'So lesen Sie zu zweit',
    punkte: [
      ['Das Kind liest laut.', 'Auf dem Bildschirm erscheint eine Karte, ohne Ton. Ihr Kind liest sie laut vor (bei einzelnen Buchstaben: sagt den Laut). Sie hören zu und warten, am besten drei Sekunden. Bitte nicht vorsagen.'],
      ['Dann tippen Sie.', '„gelesen“: Ihr Kind hat es am Ende allein richtig gesagt. Langsam oder gedehnt zählt auch. „mit Hilfe“: Es gelang nach einem Tipp von Ihnen. „noch nicht“: Es klappt noch nicht. Flo zeigt dann, wie es klingt, und Ihr Kind spricht nach. Bei Karten der aktuellen Stufe zählt Ihr Urteil für die nächste Stufe; nur „gelesen“ zählt als richtig.'],
      ['Eine Sekunde Pause.', 'Die drei Knöpfe reagieren erst eine Sekunde nach dem Erscheinen der Karte. So zählt kein Fingertipp aus Versehen.'],
      ['Kurz und ruhig.', 'Eine Runde hat 15 Karten. Über den Knöpfen steht ein Tipp für Sie. Bei Frust: aufhören und morgen weitermachen. Das ist in Ordnung.'],
    ],
    knopf: 'Verstanden, los geht’s',
  };
  /** Wurde die Erklärseite schon einmal bestätigt? (Einstellung des Profils, wandert mit dem Konto.) */
  T.erklaert = () => { try { return !!(P().settings() || {}).lesenTandemErklaert; } catch (e) { return false; } };
  /** Erklärseite zeigen: 'los' | 'zurueck'. Merkt sich die Bestätigung nur bei „los“. */
  T.erklaerSeite = async function (ctx) {
    const E = T.ERKLAERUNG;
    const los = S.symKnopf('lt-weiter', '✅', E.knopf, 'tandem-los');
    const zurueck = S.symKnopf('lt-zurueck', '↩️', 'Zurück', 'zurueck');
    S.karte(ctx, 'lt-hinweis',
      el('div.lt-hinweisbox.lt-erklaerung', { role: 'note', data: { lt: 'tandem-erklaerung' } },
        el('p.lt-hinweis-titel', E.titel),
        el('ul.lt-punkte', E.punkte.map(([k, t]) => el('li', el('b', k + ' '), t)))),
      el('div.lt-wahlzeile', zurueck, los));
    UI.merke(ctx, '');
    ctx.markTest(los, true);
    const w = await Promise.race([
      new Promise((res) => los.addEventListener('click', () => res('los'), { once: true })),
      new Promise((res) => zurueck.addEventListener('click', () => res('zurueck'), { once: true })),
    ]);
    if (w === 'los' && ctx.active) { try { P().setSetting('lesenTandemErklaert', Date.now()); } catch (e) { /* ohne Speichern weiter */ } }
    return w;
  };

  /* ======================================================================
     2  Eine Tandem-Aufgabe
     ====================================================================== */
  /** Wartezeit der drei Knöpfe (4.8: 1 Sekunde). Im Testmodus lässt sie sich für Läufe verkürzen (T.testVerzoegerungMs); ein eigener Test prüft die echte Sekunde. */
  T.verzoegerungMs = () => (LT.config.test && typeof T.testVerzoegerungMs === 'number' ? T.testVerzoegerungMs : SW.tandem.knopfVerzoegerungMs);
  T.URTEILE = [['gelesen', '✅', 'gelesen'], ['mitHilfe', '🤝', 'mit Hilfe'], ['nochNicht', '⏳', 'noch nicht']];

  /** H3 (gedehnt, falls es den Clip gibt) und H4 (normal, „Sag es auch!“) nach einem „noch nicht“; nur vorhandene, freigegebene Clips (5.4). */
  async function helfen(ctx, r, h) {
    if (!h || !h.key) return;
    const gedehnt = h.art === 'g' ? null : ['g', 't'].find((art) => UI.spielbar(h.key, art));
    if (gedehnt) {
      UI.hilfeLog.push('H3');
      if (r) { r.root.classList.remove('is-zusammen'); await ctx.sleep(100); }
      await UI.verbindung(ctx, h.key, gedehnt, r);
    }
    const normal = h.art === 'g' ? 'l' : 'n';
    if (UI.spielbar(h.key, normal)) {
      UI.hilfeLog.push('H4');
      await UI.klang(ctx, h.key, normal);
      await UI.sag(ctx, UI.TEXTE.sagAuch);
      await ctx.sleep(1800); // Zeit zum Nachsprechen
    }
  }

  /**
   * Eine Karte für Kind und Erwachsenen. o: { stufe, teile | satz, coaching, anweisung (Satz mit Aufnahme, Standard „Lies vor!“), hilfe: { key, art } | null,
   * nr, anteil, aufUrteil(u) (sofort beim Tippen, vor der Hilfe durch Flo) }. Liefert 'gelesen' | 'mitHilfe' | 'nochNicht' oder null (Abbruch).
   */
  T.itemSeite = async function (ctx, o) {
    const b = B.buehne(ctx, { uebung: 'T', stufe: o.stufe }, { nr: o.nr, anteil: o.anteil, ohneHilfe: true });
    const ref = {};
    let r = null;
    if (o.satz) b.mitte.appendChild(el('p.lt-satz-gross', { data: { lt: 'satz' } }, o.satz));
    else {
      r = UI.rutsche(ctx, o.teile, { finger: true });
      if (o.teile.length === 1) r.root.classList.add('ist-einzeln');
      b.mitte.appendChild(r.root);
    }
    const knoepfe = T.URTEILE.map(([u, sym, txt]) => B.knopf('lt-urteil.ist-' + u, sym, txt, { disabled: true, data: { lt: 'urteil', urteil: u } }));
    b.unten.appendChild(el('p.lt-coach', { data: { lt: 'coach' } }, o.coaching || ''));
    b.unten.appendChild(el('div.lt-urteile', { role: 'group', 'aria-label': 'Urteil des Erwachsenen' }, knoepfe));
    const satz = o.anweisung || UI.TEXTE.liesVor;
    UI.merke(ctx, satz);
    B.testMarke(ctx, ref, knoepfe[0]); // Auto-Löser der Tests: „gelesen“ (reagiert erst nach der Sperrzeit)
    const t0 = Date.now();
    const timer = setTimeout(() => { knoepfe.forEach((k) => { k.disabled = false; }); }, T.verzoegerungMs());
    ctx.onCleanup(() => clearTimeout(timer));
    UI.sag(ctx, satz); // Flo spricht kurz; das Urteil wartet nicht darauf
    return new Promise((resolve) => {
      let fertig = false;
      knoepfe.forEach((k) => k.addEventListener('click', async () => {
        if (k.disabled || fertig || !ctx.active) return;
        fertig = true;
        knoepfe.forEach((x) => { x.disabled = true; });
        B.testMarke(ctx, ref, null);
        const u = k.dataset.urteil;
        T.letzteWartezeitMs = Date.now() - t0;
        if (o.aufUrteil) o.aufUrteil(u);
        if (u === 'nochNicht' && o.hilfe) await helfen(ctx, r, o.hilfe);
        resolve(ctx.active ? u : null);
      }));
    });
  };

  /** Darstellung eines Items: Laute einzeln (Stufe 1: groß oder klein nach Plan), Silben und Wörter als Buchstabenkarten, Sätze als Text. */
  function teileFuer(it, schrift, modus) {
    if (it.art === 'g') return [K.zeige(it.text, schrift ? (schrift === 'klein' ? 'buch' : 'gross') : modus)];
    return UI.teile(it.text, modus);
  }

  /* ======================================================================
     3  Die Tandem-Sitzung (4.8)
     ====================================================================== */
  /** Eine Tandem-Sitzung auf der Stufe: 15 Items und Zwillinge, bucht in profile.lesen (tn, tok) und den Karteikasten, feiert. true = sie lief. */
  T.sitzung = async function (ctx, stufe) {
    const rnd = K.rng(seedNeu());
    const now = Date.now();
    const tag = U.today(new Date(now));
    const lesen = P().lesen();
    const e = S.einstellungen();
    const plan = K.tandemPlan({ lesen, kasten: P().items('lesetreppe'), now, tag, schreiber: P().tabId() }, { rnd, stufe, gebautBis: K.GEBAUT_BIS, fibel: e.fibel, schriftEinst: e.schrift });
    const modus = K.schriftModus(stufe, lesen, e.schrift);
    const queue = plan.items.map((x) => ({ info: K.itemInfo(x.item), schrift: x.schrift || null, zwilling: false }));
    const ergebnisse = [];
    const sid = Date.now(); // Kennung der Sitzung (Belege je Sitzung)
    LT.leseTreppe.verlauf = { stufe, ergebnisse, plan, modus: 'tandem' }; // für die Tests
    let gebucht = false, ereignisse = [];
    const buchen = (vollstaendig) => {
      if (gebucht || !ergebnisse.length) return;
      gebucht = true;
      const r = P().lesenSitzungBuchen({ stufe, sitzung: sid, ergebnisse, vollstaendig: K.vollstaendig(vollstaendig, false) });
      ereignisse = (r && r.ereignisse) || [];
    };
    ctx.onCleanup(() => { if (!gebucht && ergebnisse.length >= MIN_ERGEBNISSE_BEI_ABBRUCH) buchen(false); });
    const luecke = SW.hilfe.zwillingsaufgabeNachAufgaben;
    for (let i = 0; i < queue.length; i++) {
      if (!ctx.active) return false;
      const q = queue[i];
      const it = q.info;
      // Beleg = Item aus dem Material der Stufe, nie der Zwilling; gesichert wird er sofort beim Tippen
      const bewerte = (u) => K.bewerteTandem(it, u, { stufe, schrift: q.schrift, pruef: K.gehoertZurStufe(stufe, it.key) && !q.zwilling });
      const urteil = await T.itemSeite(ctx, {
        stufe, teile: teileFuer(it, q.schrift, modus), coaching: K.coaching(stufe, it, rnd),
        hilfe: { key: it.key, art: it.art }, nr: i, anteil: i / queue.length,
        anweisung: it.art === 'g' ? UI.TEXTE.echo : undefined, // einzelne Buchstaben: „Sag den Laut!“, nicht „Lies vor!“ (sonst nennt das Kind den Buchstabennamen)
        aufUrteil: (u) => { P().lesenBeleg({ stufe, sitzung: sid, ergebnisse: ergebnisse.concat(bewerte(u)) }); },
      });
      if (!urteil || !ctx.active) return false;
      const r = bewerte(urteil);
      ergebnisse.push(r);
      P().lesenKarte(r.key, r.kasten, Date.now(), r.art === 'g' ? q.schrift : undefined);
      if (urteil === 'nochNicht' && !q.zwilling) {
        // das Item kommt nach ein bis zwei anderen Aufgaben noch einmal (4.6), ohne Beleg
        const pos = Math.min(queue.length, i + 1 + luecke[0] + Math.floor(rnd() * (luecke[1] - luecke[0] + 1)));
        queue.splice(pos, 0, { info: it, schrift: q.schrift, zwilling: true });
      }
    }
    buchen(true);
    if (!ctx.active) return false;
    await S.feier(ctx, stufe, ereignisse, ergebnisse.length);
    return true;
  };

  /**
   * Einstieg von „Zu zweit“ (lesetreppe.js). Elternschranke, Erklärseite (einmalig), Tagesgrenze, Sitzung.
   * Liefert true (Sitzung lief und hat gefeiert), 'zurueck' (zur Startkarte) oder false (Tagesgrenze, Abbruch).
   */
  T.start = async function (ctx, opt) {
    const o = opt || {};
    if (!(await S.schranke(ctx))) return ctx.active ? 'zurueck' : false;
    if (!T.erklaert()) {
      const w = await T.erklaerSeite(ctx);
      if (!ctx.active) return false;
      if (w !== 'los') return 'zurueck';
    }
    if ((!LT.config.test || o.grenze) && !K.darfSitzung(P().lesen(), U.today(), P().tabId())) {
      await S.pauseKarte(ctx, 'heute', UI.TEXTE.heuteGenug, UI.KANDIDATEN.morgen, 'Fertig');
      return false;
    }
    return T.sitzung(ctx, o.stufe);
  };

  /* ======================================================================
     4  Lesekarten je Stufe (4.8 „Variante ohne Wertung“)
     ====================================================================== */
  const LK = (LT.leseTreppe.lesekarten = {});
  const gebaut = () => D.STUFEN.filter((id) => K.stufeIndex(id) <= K.stufeIndex(K.GEBAUT_BIS));
  /** Name der Stufe für Eltern: die sichtbare Stufe (wie im Treppenbild und im Check-Ergebnis), bei zwei Teilstufen mit „erster / zweiter Teil“ (4a, 4b → Stufe 4). */
  LK.stufenName = function (id) {
    const info = D.STUFEN_INFO[id];
    if (!info) return 'Stufe ' + id;
    const gleich = D.STUFEN.filter((x) => D.STUFEN_INFO[x].sichtbar === info.sichtbar);
    return 'Stufe ' + info.sichtbar + (gleich.length > 1 ? (gleich.indexOf(id) === 0 ? ' (erster Teil)' : ' (zweiter Teil)') : '');
  };
  /**
   * Karten einer Stufe für die Anzeige: [ { kind, text (fertig gesetzt) } ]. gross: GROSSBUCHSTABEN oder wie im Buch; Stufe 1 zeigt Laute groß und klein.
   * nurGross (Einstellung „nur Großbuchstaben“, Standard): immer nur Großbuchstaben, auch bei den Lauten der Stufe 1.
   */
  LK.karten = function (id, gross, nurGross) {
    const info = D.STUFEN_INFO[id];
    return ((info && info.lesekartenListe) || []).map((c) => ({ kind: c.kind, text: c.beide && !nurGross ? K.zeige(c.text, 'gross') + ' ' + c.text : K.zeige(c.text, gross || nurGross ? 'gross' : 'buch') }));
  };
  function lesekartenSeite(ctx, id, gross, nurGross) {
    const alle = gebaut();
    const i = alle.indexOf(id);
    const info = D.STUFEN_INFO[id];
    const zurueck = S.symKnopf('lt-zurueck', '↩️', 'Zurück', 'zurueck');
    const vor = el('button.lt-sekundaer.lt-stufe-vor', { type: 'button', disabled: i >= alle.length - 1, data: { lt: 'stufe-vor' }, 'aria-label': 'nächste Stufe' }, el('span.lt-txt', 'Stufe ›'));
    const rueck = el('button.lt-sekundaer.lt-stufe-rueck', { type: 'button', disabled: i <= 0, data: { lt: 'stufe-rueck' }, 'aria-label': 'vorige Stufe' }, el('span.lt-txt', '‹ Stufe'));
    const gr = el('button.lt-sekundaer.lt-seg', { type: 'button', 'aria-pressed': String(gross), data: { lt: 'schrift-gross' } }, el('span.lt-txt', 'GROSS'));
    const bu = el('button.lt-sekundaer.lt-seg', { type: 'button', 'aria-pressed': String(!gross), data: { lt: 'schrift-buch' } }, el('span.lt-txt', 'wie im Buch'));
    const raster = el('div.lt-lk-raster', { role: 'list', data: { lt: 'lesekarten', stufe: id } }, LK.karten(id, gross, nurGross).map((c) => el('div.lt-lk', { role: 'listitem', data: { lt: 'lesekarte' } }, el('span.lt-lk-text', c.text), el('span.lt-lk-art', c.kind))));
    // bei „nur Großbuchstaben“ (Standard) gibt es keine Wahl: die Karten zeigen nie Kleinbuchstaben (das Kind geht noch nicht zur Schule)
    const kopfZeile = el('div.lt-wahlzeile.lt-lk-leiste', rueck, vor, id === '1' || nurGross ? null : el('div.lt-segs', { role: 'group', 'aria-label': 'Schreibweise' }, gr, bu));
    S.karte(ctx, 'lt-lesekarten',
      el('h2.lt-titel', { data: { lt: 'lesekarten-titel' } }, 'Lesekarten: ' + LK.stufenName(id)),
      el('p.lt-lk-name', info ? info.name : ''),
      el('p.lt-klein-hinweis', 'Für Erwachsene: Das Kind liest laut, Sie hören zu. Ohne Wertung, ohne Punkte, ohne Ton.'),
      kopfZeile, raster,
      el('div.lt-wahlzeile', zurueck));
    UI.merke(ctx, '');
    ctx.markTest(zurueck, true);
    const warte = (n, w) => new Promise((res) => n.addEventListener('click', () => res(w), { once: true }));
    return Promise.race([warte(zurueck, { typ: 'zurueck' }), warte(vor, { typ: 'stufe', id: alle[i + 1] }), warte(rueck, { typ: 'stufe', id: alle[i - 1] }), warte(gr, { typ: 'schrift', gross: true }), warte(bu, { typ: 'schrift', gross: false })]);
  }
  /** Lesekarten zeigen. Liefert 'zurueck' (zur Startkarte). */
  LK.start = async function (ctx, opt) {
    const o = opt || {};
    const alle = gebaut();
    let id = alle.indexOf(o.stufe) >= 0 ? o.stufe : alle[alle.length - 1];
    const einst = S.einstellungen().schrift;
    const nurGross = einst === 'gross';
    let gross = K.schriftModus(id, P().lesen(), einst) === 'gross';
    for (;;) {
      const ev = await lesekartenSeite(ctx, id, gross, nurGross);
      if (!ctx.active || ev.typ === 'zurueck') return 'zurueck';
      if (ev.typ === 'stufe') id = ev.id;
      else gross = ev.gross;
    }
  };
})();
