/* ==========================================================================
   LT.hoerprobe – „Hörprobe der Laut-Aufnahmen“ im Elternbereich (Tab „Lesen lernen“)
   docs/LESEN-LERNEN-KONZEPT.md, 5.5 Stufe 2 (Prüfmethode), 5.6 (erste Handlung), AP4.

   Warum: Die Laute und Silben der Lese-Treppe sind erzeugte Aufnahmen, deren Klang niemand geprüft hat. Nur ein Mensch hört, ob
   „Mmm“ nach m klingt und nicht nach n. Die Seite spielt jeden Kandidaten-Clip (LT.lesenAudio.HOERPROBE, alle vorhandenen, knapp 300) block-
   weise nach Wichtigkeit (zuerst die ersten vier Stufen, intern 1 bis 4b, beide Durchgänge, dann Laut-Roboter 1b, dann die späteren Stufen), innerhalb eines Blocks gemischt:
     1. Blindprobe: Der Clip läuft OHNE Text. Aus vier Antworten (eine richtig, drei Verwechslungen wie m/n, e/i, s/sch) wählen Sie, was Sie hören.
     2. Aufdecken: Sie sehen, was gemeint war, und beurteilen den Klang: richtig, unsauber, falsch, unsicher.
     3. Jeder Clip kommt in zwei Durchgängen (5.5). „Kritische“ Clips (alle Laute, rückwärts gesprochene Silben, Silben mit e i o u, m n r s sch)
        bekommen in der Blindprobe möglichst nur nahe Verwechslungen als Antworten.
   Blind heißt: Während der Wahl steht kein Name des Blocks und kein Text des Clips auf der Seite, und die Reihenfolge ist gemischt, so dass
   nie zwei Formen desselben Items hintereinander kommen (LT.lesenAudio.helfer.mischen). Erst das Aufdecken zeigt Block und Lösung.
   Alles läuft über LT.laut (nur Aufnahmen, nie die Gerätestimme). Der Eltern-Speicher des Geräts (LT.store 'lesenHoerprobe', geräteweit,
   gehört zu keinem Kind, nicht im Spielstand des Kindes und nicht im Konto-Abgleich) hält jede Antwort sofort fest: Unterbrechen und
   Fortsetzen jederzeit. „Ergebnis sichern“ liefert den Stand als Text (Kopieren, Datei, Wiederherstellen), damit er außerhalb des
   Geräts liegt und von Claude gelesen werden kann.

   Gespeichert (je Clip-Text, Liste der Durchgänge): { v: 1, runden: { 'Mmm': [{ b: 'o'|'x'|'?', p?: gewählte Antwort, u: 'r'|'u'|'f'|'?', t: ms }] } }
     b: Blindprobe erkannt (o), verwechselt (x), weiß nicht (?)   u: richtig (r), unsauber (u), falsch (f), unsicher (?)
   Der Status eines Clips folgt aus LT.lesenAudio.helfer.urteil (dieselbe Regel wie in LT.laut.status).

   Schnittstelle: LT.hoerprobe.card(onOpen) Karte für den Tab; LT.hoerprobe.mount(host, { onClose }) die Seite;
   load/save/addRunde/fortschritt/exportText/importText/reset (auch für Tests).
   ========================================================================== */
(function () {
  'use strict';
  const LT = window.LT;
  const U = LT.util;
  const el = U.el;
  const H = {};
  LT.hoerprobe = H;

  const KEY = 'lesenHoerprobe';
  /* Realistische Zeit je Urteil (ein Durchgang eines Clips): Clip abspielen (1 bis 3 s), oft ein zweites Mal anhören, vier Antworten lesen und wählen,
     aufdecken, vier Urteile lesen und tippen, dazu Pausen zum Nachdenken: im Mittel etwa 15 Sekunden. (Frühere Schätzung 12 s war die Zeit ohne Zögern.) */
  const SEK_JE_CLIP = 15;
  const STUFEN_BLOECKE = ['B1', 'B2', 'B3', 'B4', 'B5']; // die ersten vier Stufen (Stufe 4 mit beiden Teilen, intern 1 bis 4b; lesen-audio.js BLOECKE)
  const EXTRA = 2; // so viele zusätzliche Durchgänge sind bei „unsicher“ erlaubt
  const AUD = () => LT.lesenAudio;

  /* ---------------- Speicher ---------------- */
  H.load = function () {
    let d = null;
    try { d = LT.store && LT.store.get(KEY, null); } catch (e) { d = null; }
    if (!d || typeof d !== 'object' || !d.runden || typeof d.runden !== 'object') d = { v: 1, runden: {} };
    return d;
  };
  H.save = function (d) {
    try { if (LT.store) LT.store.set(KEY, d); return true; } catch (e) { return false; }
  };
  /** ersetzeLetzte: ein erneutes Urteil nach „‹ Vorheriger“ ersetzt den letzten Durchgang dieses Clips (Fehltipp), statt einen weiteren anzuhängen. */
  H.addRunde = function (text, runde, ersetzeLetzte) {
    const d = H.load();
    const liste = (d.runden[text] = d.runden[text] || []);
    if (ersetzeLetzte && liste.length) liste.pop();
    // t kennzeichnet den Durchgang (Export, Zusammenführen): je Clip immer verschieden und aufsteigend
    const t = Math.max(Date.now(), liste.reduce((m, x) => Math.max(m, x && x.t || 0), 0) + 1);
    liste.push(Object.assign({}, runde, { t }));
    return H.save(d);
  };
  /** Alle Durchgänge eines Clips verwerfen (neu beurteilen). */
  H.verwerfe = function (text) {
    const d = H.load();
    if (!d.runden[text]) return true;
    delete d.runden[text];
    return H.save(d);
  };
  H.reset = function () {
    try { if (LT.store) LT.store.remove(KEY); return true; } catch (e) { return false; }
  };

  /* ---------------- Stand ---------------- */
  const need = () => AUD().helfer.DURCHGAENGE; // alle Clips: zwei gute Durchgänge (5.5)
  const gut = (r) => r.filter((x) => x.b === 'o' && x.u === 'r').length;
  H.statusVon = function (e, d) {
    return AUD().helfer.urteil((d || H.load()).runden[e.t]);
  };
  /** Braucht der Clip noch einen Durchgang? Entschieden („falsch“, „unsauber“) oder genug gute Durchgänge: nein. */
  H.braucht = function (e, d) {
    d = d || H.load();
    const r = d.runden[e.t] || [];
    if (H.statusVon(e, d) !== 'ungeprueft') return false;
    return gut(r) < need(e) && r.length < need(e) + EXTRA;
  };
  /** Mehrfach gehört, aber nie entschieden (zum Beispiel immer „Weiß nicht“ oder „Unsicher“): bleibt „ungeprueft“, wird nicht mehr angeboten. */
  H.unentschieden = function (e, d) {
    d = d || H.load();
    return H.statusVon(e, d) === 'ungeprueft' && (d.runden[e.t] || []).length > 0 && !H.braucht(e, d);
  };
  H.fortschritt = function () {
    const d = H.load();
    const liste = AUD().HOERPROBE;
    const z = { gesamt: liste.length, geprueft: 0, unsauber: 0, falsch: 0, ungeprueft: 0, offen: 0, durchgaengeOffen: 0, durchgaengeGesamt: 0, gehoert: 0, zweiter: 0, kritGesamt: 0, unentschieden: 0, blocks: {} };
    AUD().BLOECKE.forEach((b) => { z.blocks[b.id] = { id: b.id, name: b.name, gesamt: 0, fertig: 0, offen: 0 }; });
    liste.forEach((e) => {
      const st = H.statusVon(e, d);
      z[st]++;
      const b = z.blocks[e.b];
      const r = d.runden[e.t] || [];
      b.gesamt++;
      z.durchgaengeGesamt += need(e);
      if (r.length) z.gehoert++;
      if (e.krit) z.kritGesamt++;
      if (H.braucht(e, d)) {
        z.offen++;
        b.offen++;
        z.durchgaengeOffen += Math.max(1, need(e) - gut(r));
        if (r.length >= 2) z.zweiter++;
      } else if (H.unentschieden(e, d)) {
        z.unentschieden++; // nicht fertig: der Block steht erst auf ✔, wenn der Clip neu beurteilt wurde
        b.offen++;
      } else {
        b.fertig++;
        z.zweiter++; // entschieden (zwei gute Durchgänge oder früher ausgesondert)
      }
    });
    z.minuten = Math.ceil((z.durchgaengeOffen * SEK_JE_CLIP) / 60);
    // die ersten vier Stufen (B1 bis B5): Clips, alle Durchgänge, noch offene Durchgänge, Minuten bis zur Freigabe
    const sl = liste.filter((e) => STUFEN_BLOECKE.indexOf(e.b) >= 0);
    z.stufen = { clips: sl.length, durchgaenge: 0, durchgaengeOffen: 0, offen: 0 };
    sl.forEach((e) => {
      z.stufen.durchgaenge += need(e);
      if (H.braucht(e, d)) { z.stufen.offen++; z.stufen.durchgaengeOffen += Math.max(1, need(e) - gut(d.runden[e.t] || [])); }
    });
    z.stufen.minutenGesamt = Math.ceil((z.stufen.durchgaenge * SEK_JE_CLIP) / 60);
    z.stufen.minuten = Math.ceil((z.stufen.durchgaengeOffen * SEK_JE_CLIP) / 60);
    return z;
  };
  /** Reihenfolge der Clips, die noch einen Durchgang brauchen: Block für Block nach Wichtigkeit, innerhalb eines Blocks gemischt
      (nie zwei Formen desselben Items hintereinander, sonst ist die Blindprobe nicht blind). Ohne Zufall: gleicher Stand, gleiche Folge. */
  H.warteschlange = function (modus) {
    const d = H.load();
    const liste = AUD().HOERPROBE;
    let q = liste.filter((e) => H.braucht(e, d));
    const keine = (e) => !(d.runden[e.t] || []).length;
    const stufe = (e) => STUFEN_BLOECKE.indexOf(e.b) >= 0;
    // Block für Block nach Wichtigkeit, innerhalb eines Blocks gemischt; plus verschiebt die Mischung (zweiter Durchgang), vorher0 = Item, das nicht zuerst kommen darf
    const ordne = (g0, plus, vorher0) => {
      const out = [];
      let vorher = vorher0 || null;
      AUD().BLOECKE.forEach((b) => {
        const g = g0.filter((e) => e.b === b.id);
        if (!g.length) return;
        const seed = Math.min.apply(null, g.map((e) => (d.runden[e.t] || []).length)) + (plus || 0);
        const m = AUD().helfer.mischen(g, seed, vorher);
        m.forEach((e) => out.push(e));
        vorher = m[m.length - 1].k;
      });
      return { out, vorher };
    };
    /* Die ersten vier Stufen (B1 bis B5) in BEIDEN Durchgängen hintereinander: erst der erste Durchgang der noch ungehörten Clips, dann der zweite aller, die dann
       noch einen brauchen (Kopie mit `zweit`: wird übersprungen, wenn der Clip im ersten Durchgang schon entschieden wurde, siehe clipStart). */
    const stufenBeide = () => {
      const st = q.filter(stufe);
      const eins = st.filter(keine);
      if (!st.length) return { out: [], vorher: null };
      const a = eins.length ? ordne(eins, 0, null) : { out: [], vorher: null };
      const b = ordne(st, eins.length ? 1 : 0, a.vorher);
      return { out: a.out.concat(eins.length ? b.out.map((e) => Object.assign({}, e, { zweit: true })) : b.out), vorher: b.vorher };
    };
    if (modus === 'eins') return ordne(q.filter(keine), 0).out;
    if (modus === 'zwei') return ordne(q.filter((e) => !keine(e)), 0).out;
    if (typeof modus === 'string' && modus.indexOf('block:') === 0) return ordne(q.filter((e) => e.b === modus.slice(6)), 0).out;
    if (modus === 'stufen') return stufenBeide().out; // nur die ersten vier Stufen, beide Durchgänge
    if (modus === 'weiter') {
      // Hauptknopf: zuerst BEIDE Durchgänge der ersten vier Stufen, dann die übrigen Blöcke (deren erster Durchgang; ein weiteres Tippen spielt den zweiten)
      const a = stufenBeide();
      const rest = q.filter((e) => !stufe(e));
      const rEins = rest.filter(keine);
      const r = ordne(rEins.length ? rEins : rest, 0, a.vorher);
      return a.out.concat(r.out);
    }
    return ordne(q, 0).out;
  };

  /* ---------------- Sichern (Export, Import) ---------------- */
  const KOPF = 'LERNWELT-HOERPROBE v1';
  H.exportText = function () {
    const d = H.load();
    const z = H.fortschritt();
    const clips = AUD().HOERPROBE.filter((e) => (d.runden[e.t] || []).length).map((e) => ({
      t: e.t, k: e.k, a: e.a, soll: e.soll, krit: e.krit, status: H.statusVon(e, d), runden: d.runden[e.t].map((r) => { const o = { b: r.b, u: r.u, t: r.t }; if (r.p) o.p = r.p; return o; }),
    }));
    const kopf = `${KOPF} · ${new Date().toISOString().slice(0, 10)} · ${z.gesamt} Clips · geprüft ${z.geprueft}, unsauber ${z.unsauber}, falsch ${z.falsch}, offen ${z.offen}`;
    const sum = { gesamt: z.gesamt, geprueft: z.geprueft, unsauber: z.unsauber, falsch: z.falsch, offen: z.offen };
    return kopf + '\n{"app":"lernwelt-hoerprobe","v":1,"summary":' + JSON.stringify(sum) + ',"clips":[\n' + clips.map((c) => JSON.stringify(c)).join(',\n') + '\n]}';
  };
  /** Text zurücklesen (Wiederherstellen oder Zusammenführen): hängt nur Durchgänge an, die es lokal noch nicht gibt.
      Ein Durchgang ist durch seinen Zeitstempel t (plus b, u, p) bestimmt: Zwei gleich bewertete Durchgänge desselben Clips bleiben zwei.
      Texte ohne t (ältere Sicherungen) werden nach Anzahl abgeglichen: je gleicher Bewertung höchstens so viele, wie der Text über
      die lokalen hinaus enthält. */
  H.importText = function (text) {
    const s = String(text || '');
    const i = s.indexOf('{');
    if (i < 0) return { ok: false, grund: 'Kein Ergebnis im Text gefunden.' };
    let d;
    try { d = JSON.parse(s.slice(i)); } catch (e) { return { ok: false, grund: 'Der Text ist unvollständig oder verändert (kein gültiges Ergebnis).' }; }
    if (!d || d.app !== 'lernwelt-hoerprobe' || !Array.isArray(d.clips)) return { ok: false, grund: 'Das ist kein Ergebnis der Hörprobe.' };
    const known = {};
    AUD().HOERPROBE.forEach((e) => { known[e.t] = true; });
    const cur = H.load();
    const sig = (x) => x.b + '|' + x.u + '|' + (x.p || '');
    let neu = 0;
    d.clips.forEach((c) => {
      if (!c || !known[c.t] || !Array.isArray(c.runden)) return;
      const have = cur.runden[c.t] || (cur.runden[c.t] = []);
      const lokal = have.slice(); // Stand vor dem Import
      const gesehen = {}; // Durchgänge ohne t: so viele gleiche gab es im Text schon
      c.runden.forEach((r) => {
        if (!r || ['o', 'x', '?'].indexOf(r.b) < 0 || ['r', 'u', 'f', '?'].indexOf(r.u) < 0) return;
        const mitT = typeof r.t === 'number' && isFinite(r.t) && r.t > 0;
        if (mitT) {
          if (have.some((x) => x.t === r.t && sig(x) === sig(r))) return;
        } else {
          gesehen[sig(r)] = (gesehen[sig(r)] || 0) + 1;
          if (lokal.filter((x) => sig(x) === sig(r)).length >= gesehen[sig(r)]) return;
        }
        const o = { b: r.b, u: r.u, t: mitT ? r.t : Date.now() };
        if (r.p) o.p = String(r.p).slice(0, 20);
        have.push(o);
        neu++;
      });
      have.sort((x, y) => (x.t || 0) - (y.t || 0));
    });
    H.save(cur);
    return { ok: true, neu };
  };

  /* ---------------- Oberfläche ---------------- */
  /** Dauer als Text: ab 90 Minuten in halben Stunden („2,5 Stunden“), sonst in Fünfer-Minuten („50 Minuten“). */
  function dauerText(min) {
    return min >= 90 ? `${Math.round(min / 30) / 2} Stunden`.replace('.', ',') : `${Math.max(5, Math.round(min / 5) * 5)} Minuten`;
  }
  /** Gesamtdauer aller Clips in allen Durchgängen (derzeit 282 Clips × 2 × 15 s, also etwa 2,5 Stunden). */
  function zeitGesamt(z) { return dauerText(Math.ceil((z.durchgaengeGesamt * SEK_JE_CLIP) / 60)); }
  /** Dauer der ersten vier Stufen (102 Clips × 2 × 15 s, etwa 50 Minuten): ganz oder, was noch offen ist. */
  const zeitStufen = (z, offen) => dauerText(offen ? z.stufen.minuten : z.stufen.minutenGesamt);
  const STATUS_TEXT = { geprueft: 'geprüft', unsauber: 'unsauber', falsch: 'falsch (gesperrt)', ungeprueft: 'noch offen', unentschieden: 'unentschieden (nicht freigegeben)' };
  const klein = (e) => (e.k.indexOf('w:') === 0 ? e.soll : e.soll.toLowerCase());
  const ART_TEXT = { l: 'einzelner Laut', n: 'Silbe normal', g: 'Silbe gedehnt', t: 'Teilverbindung' };
  const artText = (e) => (e.k.indexOf('w:') === 0 ? 'gedehntes Wort' : ART_TEXT[e.a] || '');

  function playClip(e, token) {
    return LT.laut.playText(e.t, { pruef: true, isCurrent: token ? () => token.n === token.cur : null });
  }

  /** Die Seite. host: Container (wird geleert). opts.onClose: Zurück-Knopf. */
  H.mount = function (host, opts) {
    opts = opts || {};
    const token = { n: 0, cur: 0 };
    let queue = [];
    let pos = 0;
    let step = 'start';
    let pick = null;
    let runde = 0;
    let ersetze = null; // nach „‹ Vorheriger“: Position in der Folge, deren Durchgang beim nächsten Urteil ersetzt wird
    // Positionen der Folge, die schon ein Urteil bekommen haben. Ein Clip kann zweimal in der Folge stehen (erster und zweiter Durchgang der ersten vier
    // Stufen): ersetzt wird nur das Urteil GENAU dieser Position, und nur, wenn es der letzte Durchgang des Clips ist. Wurde die Position übersprungen,
    // hängt das neue Urteil einen Durchgang an – ein älterer Durchgang (z. B. aus dem ersten Durchgang) bleibt erhalten.
    const geurteilt = new Set();
    const letztesUrteil = (p) => geurteilt.has(p) && ![...geurteilt].some((x) => x > p && queue[x] && queue[x].t === queue[p].t);
    // „‹ Vorheriger“: rückwärts über Einträge, die clipStart übersprungen hat (zweiter Durchgang eines schon entschiedenen Clips), außer sie wurden hier beurteilt
    const vorigePos = () => {
      let p = pos - 1;
      while (p >= 0 && queue[p].zweit && !geurteilt.has(p) && !H.braucht(queue[p])) p--;
      return p;
    };
    const zurueckZu = () => {
      const p = vorigePos();
      if (p < 0) return;
      pos = p;
      ersetze = letztesUrteil(p) ? p : null;
      clipStart(true);
    };

    const stop = () => { token.n++; try { LT.laut.stop(); } catch (e) { /* egal */ } };
    const close = () => { stop(); if (opts.onClose) opts.onClose(); };
    const clear = () => { while (host.firstChild) host.removeChild(host.firstChild); };
    const back = () => el('button.p-btn.light.hp-back', { type: 'button', on: { click: close } }, '‹ Zurück zu „Lesen lernen“');
    const bar = (z) => {
      const fertig = Math.max(0, z.durchgaengeGesamt - z.durchgaengeOffen);
      return el('div.hp-bar', { role: 'progressbar', 'aria-valuemin': '0', 'aria-valuemax': String(z.durchgaengeGesamt), 'aria-valuenow': String(fertig), 'aria-label': 'Fortschritt der Hörprobe' },
        el('div.hp-bar-fill', { style: { width: Math.round((100 * fertig) / Math.max(1, z.durchgaengeGesamt)) + '%' } }));
    };
    const zeitText = (z) => (z.offen ? `noch etwa ${z.minuten} Minuten (${z.offen} Clips)` : 'alles gehört');

    /* ---- Startseite ---- */
    function renderStart() {
      stop();
      step = 'start';
      clear();
      const z = H.fortschritt();
      host.appendChild(back());
      const intro = el('div.p-card.hp-intro', { data: { hp: 'start' } },
        el('h3', 'Hörprobe der Laut-Aufnahmen'),
        el('p', 'Die Laute und Silben der Lese-Treppe sind erzeugte Aufnahmen. Ob „Mmm“ wirklich nach m klingt und nicht nach n, kann nur ein Mensch hören. Das prüfen Sie hier, ohne dass Ihr Kind etwas sieht oder hört.'),
        el('ul',
          el('li', 'Sie hören einen Clip ohne Text und wählen, was Sie hören (Blindprobe). Danach sehen Sie, was gemeint war, und beurteilen den Klang.'),
          el('li', `${z.gesamt} Clips, jeder in zwei Durchgängen: insgesamt etwa ${zeitGesamt(z)}. Es geht auch in Etappen: Jede Antwort wird sofort auf diesem Gerät gespeichert.`),
          el('li', 'Am besten in ruhiger Umgebung, Ton an und Stummschalter aus, gern mit Kopfhörern. Es spricht nie die Stimme des Geräts.'),
          el('li', 'Die wichtigsten Clips kommen zuerst (die ersten vier Stufen). Innerhalb eines Blocks ist die Reihenfolge gemischt; der Block steht erst nach dem Aufdecken da. Bei den kritischen Clips (alle Laute, rückwärts gesprochene Silben, Silben mit e i o u, m n r s sch) stehen nur ähnlich klingende Antworten zur Wahl.'),
          el('li', `Tipp: Für den Start reichen die ersten vier Stufen (${z.stufen.clips} Clips, zwei Durchgänge, etwa ${zeitStufen(z, false)}). „Weiter hören“ spielt zuerst genau diese beiden Durchgänge und danach die übrigen Blöcke; wer nur die ersten vier Stufen möchte, wählt „Nur die ersten vier Stufen“. Wer „Dieser Block“ wählt, weiß vorher, welche Laute kommen.`)
        )
      );
      host.appendChild(intro);

      const prog = el('div.p-card.hp-progress', { data: { hp: 'fortschritt' } },
        el('h3', 'Fortschritt'),
        bar(z),
        el('p.hp-count', `${z.gehoert} von ${z.gesamt} Clips gehört · zweiter Durchgang ${z.zweiter} von ${z.gesamt} · ${zeitText(z)}`),
        el('p.hp-stufenzeit', { data: { hp: 'stufenzeit' } }, z.stufen.offen ? `Bis die ersten vier Stufen freigegeben sind: noch etwa ${zeitStufen(z, true)} (${z.stufen.offen} Clips).` : 'Die ersten vier Stufen sind fertig gehört.'),
        el('p.p-muted', `geprüft ${z.geprueft} · unsauber ${z.unsauber} · falsch ${z.falsch} · noch offen ${z.ungeprueft}${z.unentschieden ? ' · unentschieden ' + z.unentschieden : ''}`)
      );
      const e1 = H.warteschlange('eins').length, e2 = H.warteschlange('zwei').length, sOffen = z.stufen.offen;
      const go = (modus) => () => { queue = H.warteschlange(modus); pos = 0; geurteilt.clear(); ersetze = null; if (!queue.length) { LT.ui.toast('Hier ist nichts mehr offen'); return; } clipStart(); };
      prog.appendChild(el('div.hp-actions',
        el('button.p-btn.hp-go', { type: 'button', disabled: z.offen ? null : true, on: { click: go('weiter') } }, z.gehoert ? 'Weiter hören' : 'Hörprobe starten'),
        sOffen ? el('button.p-btn.light.hp-stufen', { type: 'button', on: { click: go('stufen') } }, `Nur die ersten vier Stufen (${sOffen} Clips, etwa ${zeitStufen(z, true)})`) : null,
        e2 ? el('button.p-btn.light', { type: 'button', on: { click: go('zwei') } }, `Zweiter Durchgang (${e2})`) : null,
        e1 && e2 ? el('button.p-btn.light', { type: 'button', on: { click: go('eins') } }, `Nur erster Durchgang (${e1})`) : null
      ));
      host.appendChild(prog);

      const bl = el('div.p-card.hp-blocks', { data: { hp: 'bloecke' } }, el('h3', 'Nach Wichtigkeit'));
      AUD().BLOECKE.forEach((b) => {
        const x = z.blocks[b.id];
        const row = el('div.hp-block' + (x.offen ? '' : '.done'),
          el('div.hp-block-name', el('b', b.name), el('span.p-muted', `${x.fertig} von ${x.gesamt} fertig`)),
          x.offen ? el('button.p-btn.light.small', { type: 'button', on: { click: go('block:' + b.id) } }, 'Dieser Block') : el('span.hp-ok', '✔')
        );
        bl.appendChild(row);
      });
      host.appendChild(bl);
      host.appendChild(sichernKarte());
      host.appendChild(listeKarte());
    }

    /* ---- Ein Clip ---- */
    function clipStart(zurueck) {
      // zweiter Durchgang derselben Folge: ein Clip, der im ersten schon entschieden wurde („falsch“, „unsauber“, zwei gute), kommt nicht noch einmal
      while (!zurueck && pos < queue.length && queue[pos].zweit && !H.braucht(queue[pos])) pos++;
      if (pos >= queue.length) { renderFertig(); return; }
      const e = queue[pos];
      const d = H.load();
      runde = (d.runden[e.t] || []).length;
      if (ersetze === pos && runde > 0) runde--; else ersetze = null;
      step = 'hoeren';
      pick = null;
      token.cur = ++token.n;
      renderClip();
      playClip(e, token); // nach einem Tippen läuft der Ton schon; sonst bleibt der Knopf „Anhören“
    }
    function renderClip() {
      clear();
      const e = queue[pos];
      const z = H.fortschritt();
      host.appendChild(back());
      const kopf = el('div.p-card.hp-clip', { data: { hp: 'clip', step } });
      const block = AUD().BLOECKE.filter((b) => b.id === e.b)[0];
      // Blind: Der Name des Blocks verriet, welche Laute überhaupt in Frage kommen. Er steht erst nach dem Aufdecken da.
      kopf.appendChild(el('div.hp-meta',
        step === 'hoeren' ? null : el('span.hp-where', `${block ? block.name : ''}`),
        el('span.hp-pos', `Clip ${pos + 1} von ${queue.length}`)
      ));
      kopf.appendChild(bar(z));
      kopf.appendChild(el('p.p-muted.hp-time', `Gesamt: ${zeitText(z)}${runde ? ' · Durchgang ' + (runde + 1) : ''}`));
      const play = el('button.hp-play', { type: 'button', 'aria-label': 'Clip anhören', on: { click: () => { playClip(e, token).then((ok) => { if (!ok) LT.ui.toast('Kein Ton. Bitte Ton einschalten und erneut tippen.', 2600); }); } } },
        el('span.hp-play-icon', { 'aria-hidden': 'true' }, '🔊'), el('span', step === 'hoeren' ? 'Anhören' : 'Noch einmal anhören'));
      kopf.appendChild(play);

      if (step === 'hoeren') {
        kopf.appendChild(el('p.hp-q', 'Was hören Sie?'));
        const opts4 = AUD().helfer.optionen(e, runde);
        kopf.appendChild(el('div.hp-opts', opts4.map((o) => el('button.hp-opt', { type: 'button', data: { opt: o }, on: { click: () => onPick(o) } }, klein({ k: e.k, soll: o })))));
        kopf.appendChild(el('button.p-btn.light.hp-unknown', { type: 'button', on: { click: () => onPick(null) } }, 'Weiß nicht'));
      } else {
        const richtig = pick === e.soll;
        kopf.appendChild(el('div.hp-reveal' + (pick === null ? '.unk' : richtig ? '.ok' : '.bad'),
          el('div.hp-soll', klein(e)),
          el('div.hp-sub', `${artText(e)}${e.bsp ? ' · wie in ' + e.bsp : ''} · Aufnahme „${e.t}“`),
          el('div.hp-verdict', pick === null ? 'Sie waren unsicher.' : richtig ? 'Richtig erkannt.' : `Verwechselt mit „${klein({ k: e.k, soll: pick })}“.`)
        ));
        kopf.appendChild(el('p.hp-q', 'Wie klingt die Aufnahme?'));
        const urt = (u, label, cls) => el('button.hp-verd.' + cls, { type: 'button', data: { u }, on: { click: () => onUrteil(u) } }, label);
        kopf.appendChild(el('div.hp-verds',
          urt('r', 'Klingt richtig', 'good'), urt('u', 'Unsauber', 'meh'), urt('f', 'Falsch', 'bad'), urt('?', 'Unsicher', 'unk')));
      }
      kopf.appendChild(el('div.hp-nav',
        el('button.p-btn.light', { type: 'button', disabled: vorigePos() >= 0 ? null : true, on: { click: zurueckZu } }, '‹ Vorheriger'),
        el('button.p-btn.light', { type: 'button', on: { click: () => { pos++; ersetze = null; clipStart(); } } }, 'Überspringen ›'),
        el('button.p-btn.light', { type: 'button', on: { click: renderStart } }, 'Pause, zur Übersicht')
      ));
      host.appendChild(kopf);
      // Handy: nach jedem Schritt an den Anfang der Aufgabe bzw. zur Auflösung springen (sonst bleibt die Seite unten stehen)
      const ziel = step === 'urteil' ? host.querySelector('.hp-reveal') : host.querySelector('.hp-back');
      try { if (ziel && ziel.scrollIntoView) ziel.scrollIntoView({ block: 'start' }); } catch (err) { /* egal */ }
    }
    function onPick(o) {
      step = 'urteil';
      pick = o;
      renderClip();
    }
    function onUrteil(u) {
      const e = queue[pos];
      const b = pick === null ? '?' : pick === e.soll ? 'o' : 'x';
      const r = { b, u };
      if (b === 'x') r.p = pick;
      H.addRunde(e.t, r, ersetze === pos && letztesUrteil(pos));
      geurteilt.add(pos);
      ersetze = null;
      pos++;
      clipStart();
    }
    function renderFertig() {
      stop();
      step = 'fertig';
      clear();
      const z = H.fortschritt();
      host.appendChild(back());
      host.appendChild(el('div.p-card.hp-done', { data: { hp: 'fertig' } },
        el('h3', 'Geschafft für diese Runde'),
        el('p', z.offen ? `Es sind noch ${z.offen} Clips offen (${zeitText(z)}).` : 'Alle Clips sind gehört.'),
        el('p', 'Wichtig: Bitte sichern Sie jetzt das Ergebnis (Karte „Ergebnis sichern“ auf der Übersicht) und geben Sie es weiter, damit die Sperrliste eingetragen werden kann.'),
        el('div.hp-actions', el('button.p-btn', { type: 'button', on: { click: renderStart } }, 'Zur Übersicht'))
      ));
    }

    /* ---- Sichern ---- */
    function sichernKarte() {
      const card = el('div.p-card.hp-save', { data: { hp: 'sichern' } }, el('h3', 'Ergebnis sichern'));
      card.appendChild(el('p', 'Der Stand liegt nur auf diesem Gerät. Kopieren Sie ihn als Text (zum Beispiel in eine Nachricht an sich selbst oder an Claude) oder speichern Sie ihn als Datei. Aus dem Text lässt sich der Stand wiederherstellen, auch auf einem anderen Gerät.'));
      const ta = el('textarea.hp-text', { rows: '6', 'aria-label': 'Ergebnis der Hörprobe als Text', spellcheck: 'false', autocapitalize: 'off', autocomplete: 'off' });
      const msg = el('p.p-muted.hp-msg', { 'aria-live': 'polite' });
      const say = (t) => { msg.textContent = t; };
      const fill = () => { ta.value = H.exportText(); return ta.value; };
      const copy = () => {
        const t = fill();
        const fallback = () => { try { ta.focus(); ta.select(); ta.setSelectionRange(0, t.length); const ok = document.execCommand && document.execCommand('copy'); say(ok ? 'Kopiert.' : 'Der Text steht im Feld: markieren und kopieren.'); } catch (e) { say('Der Text steht im Feld: markieren und kopieren.'); } };
        try { if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(() => say('Kopiert.'), fallback); else fallback(); } catch (e) { fallback(); }
      };
      const file = () => {
        const t = fill();
        try {
          const url = URL.createObjectURL(new Blob([t], { type: 'text/plain;charset=utf-8' }));
          const a = el('a', { href: url, download: 'hoerprobe-' + new Date().toISOString().slice(0, 10) + '.txt' });
          document.body.appendChild(a);
          a.click();
          setTimeout(() => { a.remove(); URL.revokeObjectURL(url); }, 1000);
          say('Datei wird gespeichert (falls das Gerät es erlaubt; sonst den Text kopieren).');
        } catch (e) { say('Speichern als Datei geht hier nicht: bitte den Text kopieren.'); }
      };
      const restore = () => {
        const r = H.importText(ta.value);
        if (!r.ok) { say(r.grund); return; }
        say(r.neu ? `Übernommen: ${r.neu} Durchgänge.` : 'Nichts Neues im Text.');
        renderStart();
      };
      const reset = () => {
        LT.ui.ask('Alle Ergebnisse der Hörprobe auf diesem Gerät löschen? Das lässt sich nur mit einem gesicherten Text rückgängig machen.', { yes: 'Löschen', danger: true }).then((ok) => { if (ok) { H.reset(); renderStart(); LT.ui.toast('Gelöscht'); } });
      };
      card.appendChild(ta);
      card.appendChild(el('div.hp-actions',
        el('button.p-btn.hp-copy', { type: 'button', on: { click: copy } }, 'Text kopieren'),
        el('button.p-btn.light', { type: 'button', on: { click: file } }, 'Als Datei speichern'),
        el('button.p-btn.light', { type: 'button', on: { click: () => { fill(); say('Der Text steht im Feld.'); } } }, 'Text anzeigen'),
        el('button.p-btn.light.hp-restore', { type: 'button', on: { click: restore } }, 'Aus Text wiederherstellen'),
        el('button.p-btn.danger.small', { type: 'button', on: { click: reset } }, 'Alles löschen')
      ));
      card.appendChild(msg);
      return card;
    }

    /* ---- Auffällige Clips ---- */
    function listeKarte() {
      const d = H.load();
      const rows = AUD().HOERPROBE.map((e) => ({ e, st: H.unentschieden(e, d) ? 'unentschieden' : H.statusVon(e, d) })).filter((x) => x.st === 'falsch' || x.st === 'unsauber' || x.st === 'unentschieden');
      const card = el('div.p-card.hp-bad', { data: { hp: 'auffaellig' } }, el('h3', 'Auffällige Clips'));
      if (!rows.length) { card.appendChild(el('p.p-muted', 'Bisher ist nichts als unsauber oder falsch aufgefallen.')); return card; }
      card.appendChild(el('p.p-muted', 'Falsche Clips werden nie gespielt, unsaubere nur, wenn es ausdrücklich erlaubt ist. Tippen spielt den Clip zur Kontrolle. „Neu beurteilen“ verwirft die Durchgänge dieses Clips (zum Beispiel nach einem Fehltipp), er kommt dann wieder dran. Unentschiedene Clips wurden mehrfach ohne klares Urteil gehört.'));
      card.appendChild(el('ul.hp-badlist', rows.map(({ e, st }) => el('li', el('button.hp-chip', { type: 'button', on: { click: () => playClip(e, null) } }, '🔊 ' + e.t), ` ${klein(e)} · ${STATUS_TEXT[st]} `,
        el('button.p-btn.light.small.hp-neu', { type: 'button', data: { t: e.t }, on: { click: () => { H.verwerfe(e.t); renderStart(); } } }, 'Neu beurteilen')))));
      return card;
    }

    renderStart();
    return { restart: renderStart, close };
  };

  /** Karte für den Tab „Lesen lernen“. onOpen: öffnet die Seite. */
  H.card = function (onOpen) {
    const z = H.fortschritt();
    const card = el('div.p-card.hp-entry', { data: { lesen: 'hoerprobe' } },
      el('h3', 'Hörprobe der Laut-Aufnahmen'),
      el('p', `Bevor die Lese-Treppe Laute und Silben abspielt, sollte ein Mensch sie angehört haben: Klingt „Mmm“ nach m, „Ssss“ nach s? Für die ersten vier Stufen dauert das etwa ${zeitStufen(z, false)} (${z.stufen.clips} Clips in zwei Durchgängen), für alle Stufen zusammen etwa ${zeitGesamt(z)}. Es geht auch in Etappen.`),
      el('p.hp-entry-rest', { data: { hp: 'karte-zeit' } }, z.stufen.offen ? `Bis die ersten vier Stufen freigegeben sind: noch etwa ${zeitStufen(z, true)}.` : 'Die ersten vier Stufen sind fertig gehört.'),
      el('p.p-muted', z.gehoert ? `Stand: ${z.gehoert} von ${z.gesamt} Clips gehört.` : 'Noch nicht begonnen.'),
      el('p.p-muted', 'Das Ergebnis gilt nur auf diesem Gerät. Schon auf einem anderen Gerät gehört? Dort „Ergebnis sichern“, hier „Aus Text wiederherstellen“.'),
      el('div.hp-actions', el('button.p-btn.hp-open', { type: 'button', on: { click: onOpen } }, z.gehoert ? 'Hörprobe fortsetzen' : 'Hörprobe öffnen'))
    );
    return card;
  };
})();
