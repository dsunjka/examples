/* ==========================================================================
   Lese-Labor – Aufgaben-Erzeuger (Deutsch 4, LehrplanPLUS Bayern Jahrgangsstufe 3/4: Lesen – mit Texten und weiteren Medien umgehen).
   Reine Logik ohne Oberfläche: LT.k4.lese = { SKILLS, byId, ids, items, pool, ring, gen, build, check, lint, verify, solve, metric, text, … }.
   Daten: LT.k4.ld (lese-texte.js, von Hand geschriebene Texte mit Fragen, Belegstellen und Prüfmerkmalen).

   Eine Aufgabe = ein Text und EINE Frage dazu. Der Text bleibt beim Antworten sichtbar. Sieben Fertigkeiten, je acht Stufen:
     lsinfo    Informationen finden (Einzelheiten im Text; ab Stufe 6 aus mehreren Stellen und Aussagen „richtig / falsch / steht nicht im Text“)
     lsbeleg   Die Stelle finden (den Satz antippen, der es verrät)
     lsschluss Zwischen den Zeilen lesen (Schlüsse ziehen)
     lswort    Wortbedeutungen aus dem Text erschließen
     lsfolge   Reihenfolge (Schritte und Ereignisse ordnen)
     lstitel   Überschriften, Zwischenüberschriften und Hauptaussage
     lssorte   Textsorten erkennen (Erzählung, Sachtext, Gedicht, Beschreibung, Anleitung, Brief/E-Mail)
   Jede Frage nennt ihre Belegstelle (Datenfeld b: Textstücke, die genau eine Satzeinheit treffen). Daraus entstehen der Tipp nach dem ersten Fehler
   (der Absatz mit der Stelle wird hervorgehoben, die Antwort bleibt verborgen) und die Lösung nach dem zweiten Fehler (die Belegstelle).
   Optionen sind Zeichenketten mit Prüfmerkmalen: '+richtig|schlüssel', '-falsch|gemeinsame schlüssel !Wörter, die im Text nicht vorkommen',
   '-Einzelheit|~schlüssel' (kommt nur in einem Absatz vor; für Überschrift und Hauptaussage), '-Nebensache|?schlüssel' (steht im Text, aber nicht in der Belegstelle). Die unabhängige Prüfung (eigene Zerlegung, eigene
   Schlüsselwort-Tests, eigene Merkmals-Erkenner, eigene Lesbarkeit) steht in tests/lib/lese-regeln.js.
   Aufgabe: { skill, lv (Stufe der Frage), k (Art), p { t: Text, q: Frage, s: Zufallszahl der Antwortreihenfolge }, ui ('pick' | 'satz' | 'order'), q, tx (Text),
     opts, a, ev (Belegeinheiten), evp (Belegabsätze), w (Wort), tip, rule, m (Merkmale fürs Schwierigkeitsmaß) }.
   ========================================================================== */
(function () {
  'use strict';
  const LT = window.LT;
  const U = LT.util;
  const K = LT.k4;
  const LD = K.ld;
  const G = (K.lese = {});
  const MAXL = 8;
  const clampLv = (lv) => U.clamp(Math.round(lv), 1, MAXL);
  G.dataErrors = [];

  /* ---------------- Fertigkeiten ---------------- */
  const SKILLS = [
    { id: 'lsinfo', title: 'Informationen finden', icon: '🔍', kinds: ['info', 'aussage'] },
    { id: 'lsbeleg', title: 'Die Stelle finden', icon: '📌', kinds: ['beleg', 'bel'] },
    { id: 'lsschluss', title: 'Zwischen den Zeilen', icon: '🕵️', kinds: ['schluss'] },
    { id: 'lswort', title: 'Wörter erschließen', icon: '💬', kinds: ['wort'] },
    { id: 'lsfolge', title: 'Reihenfolge', icon: '🔢', kinds: ['folge'] },
    { id: 'lstitel', title: 'Überschriften', icon: '🏷️', kinds: ['titel', 'haupt', 'zw'] },
    { id: 'lssorte', title: 'Textsorten', icon: '📚', kinds: ['sn', 'sm'] },
  ];
  const SKILL_OF = {};
  SKILLS.forEach((s) => s.kinds.forEach((k) => { SKILL_OF[k] = s.id; }));
  G.SKILLS = SKILLS;
  G.ids = SKILLS.map((s) => s.id);
  G.byId = (id) => SKILLS.find((s) => s.id === id);

  /* ---------------- Text-Zerlegung ---------------- */
  /** Vergleichsform: klein, ß/Umlaute vereinfacht, nur Buchstaben und Ziffern, einfache Leerzeichen */
  const nrm = (s) => String(s).toLowerCase().replace(/ß/g, 'ss').replace(/ä/g, 'a').replace(/ö/g, 'o').replace(/ü/g, 'u').replace(/ /g, ' ').replace(/[^a-z0-9]+/g, ' ').trim();
  const hasKey = (n, key) => (' ' + n + ' ').indexOf(' ' + key) >= 0;
  const WORD = /[A-Za-zÄÖÜäöüß0-9]+(?:[’'-][A-Za-zÄÖÜäöüß0-9]+)*/g;
  const wordsOf = (s) => String(s).replace(/ /g, '').match(WORD) || [];
  const letters = (w) => w.replace(/[^A-Za-zÄÖÜäöüß]/g, '');
  G.nrm = nrm;
  G.wordsOf = wordsOf;

  /** LIX = Wörter je Satz + Prozent langer Wörter (mehr als 6 Buchstaben); als Satz zählt jede Einheit (Satz oder Verszeile) */
  function lixOf(tx) {
    let w = 0, long = 0;
    tx.units.forEach((u) => { wordsOf(u.s).forEach((x) => { w++; if (letters(x).length > 6) long++; }); });
    return w / tx.units.length + (100 * long) / Math.max(1, w);
  }

  const TEXTS = [];
  const TEXT_BY = {};
  function prep(src) {
    const tx = { id: src.id, sorte: src.sorte, ts: src.ts, titel: src.titel, abs: src.abs, src };
    tx.units = [];
    tx.abs.forEach((p, pi) => p.forEach((s, k) => tx.units.push({ i: tx.units.length, pi, k, s, n: nrm(s) })));
    tx.paras = tx.abs.map((p, pi) => tx.units.filter((u) => u.pi === pi));
    tx.norm = ' ' + tx.units.map((u) => u.n).join(' ') + ' ';
    tx.pnorm = tx.paras.map((ps) => ' ' + ps.map((u) => u.n).join(' ') + ' ');
    tx.words = tx.units.reduce((a, u) => a + wordsOf(u.s).length, 0);
    tx.lix = lixOf(tx);
    return tx;
  }
  /** Beleg (Textstück) → Nummer der Einheit, in der es vorkommt (genau eine) */
  function unitOf(tx, piece, where) {
    const hit = tx.units.filter((u) => u.s.indexOf(piece) >= 0);
    if (hit.length !== 1) { G.dataErrors.push(`${tx.id}: ${where}: Belegstück „${piece}“ trifft ${hit.length} Einheiten`); return -1; }
    return hit[0].i;
  }
  function parseOpt(str) {
    const right = str[0] === '+';
    const body = str.slice(1);
    const bar = body.indexOf('|');
    const text = (bar < 0 ? body : body.slice(0, bar)).trim();
    const spec = bar < 0 ? '' : body.slice(bar + 1).trim();
    const o = { text, right, keys: [], absent: [], detail: false };
    if (spec[0] === '?') { o.elsewhere = true; o.keys = spec.slice(1).trim().split(/\s+/).filter(Boolean).map(nrm); return o; }
    if (spec[0] === '~') { o.detail = true; o.keys = spec.slice(1).trim().split(/\s+/).filter(Boolean).map(nrm); return o; }
    const ex = spec.indexOf('!');
    o.keys = (ex < 0 ? spec : spec.slice(0, ex)).trim().split(/\s+/).filter(Boolean).map(nrm);
    if (ex >= 0) o.absent = spec.slice(ex + 1).split(',').map(nrm).filter(Boolean);
    return o;
  }
  G.parseOpt = parseOpt;

  /* ---------------- Aufgaben-Verzeichnis ---------------- */
  const ITEMS = [];
  const ITEM_BY = {};
  const addItem = (it) => { ITEMS.push(it); ITEM_BY[it.t + '#' + it.q] = it; };

  /** Fragekinds → Stufe aus Daten (l); erzeugte Fragen: Stufe aus dem Text */
  function itemOf(tx, qi, q) {
    const kind = q.s;
    const it = { t: tx.id, q: String(qi), k: kind, skill: SKILL_OF[kind], lv: clampLv(q.l), ev: [], raw: q };
    if (!it.skill) { G.dataErrors.push(`${tx.id}#${qi}: unbekannte Art ${kind}`); return null; }
    if (kind === 'beleg') {
      it.ui = 'satz';
      it.ev = q.b.map((b) => unitOf(tx, b, 'Frage ' + qi));
      it.keys = nrm(q.o).split(' ').filter(Boolean);
    } else if (kind === 'folge') {
      it.ui = 'order';
      it.ev = q.b.map((b) => unitOf(tx, b, 'Frage ' + qi));
      it.steps = q.o.slice();
      it.zeit = !!q.zeit;
    } else {
      it.ui = 'pick';
      it.ev = (q.b || []).map((b) => unitOf(tx, b, 'Frage ' + qi));
      it.opts = (q.o || []).map(parseOpt);
      if (q.w) it.w = q.w;
    }
    if (it.ev.some((e) => e < 0)) return null;
    return it;
  }

  /** Aussage „richtig / falsch / steht nicht im Text“: near = Stelle, an der man suchen würde (auch wenn dort nichts dazu steht) */
  const URTEIL = { r: 'richtig', f: 'falsch', n: 'steht nicht im Text' };
  function aussageOf(tx, i, [art, satz, beleg]) {
    const u = unitOf(tx, beleg, 'Aussage ' + i);
    if (!URTEIL[art]) { G.dataErrors.push(`${tx.id}: Aussage ${i}: Art ${art}`); return null; }
    return u < 0 ? null : { t: tx.id, q: 'a' + i, k: 'aussage', skill: 'lsinfo', ui: 'pick', lv: clampLv(tx.ts), ev: art === 'n' ? [] : [u], near: u, art, satz };
  }

  /* ---------------- Merkmals-Erkenner der Textsorten (Erzeuger-Seite; der Prüfer hat eigene) ---------------- */
  const PAST = new Set('war waren hatte hatten wurde wurden sah sahen kam kamen ging gingen stand standen saß saßen rief riefen nahm nahmen fand fanden lief liefen lag lagen sagte fragte dachte holte legte stellte machte konnte wollte sollte musste durfte blieb fiel hielt zog gab trug ließ schrieb las sprang stieg setzte packte lachte atmete wachte hörte lauschte tastete zögerte nickte schaute schauten antwortete suchte entdeckte versuchte überlegte erzählte freute dankte klatschte zitterte starrte verschränkte brachten bauten wollten konnten mussten durften sollten brannten rollten setzten stellten legten machten holten suchten hörten zeigten glaubten lebten erzählten'.split(' '));
  const pastShare = (tx) => {
    let n = 0;
    tx.units.forEach((u) => { if (wordsOf(u.s).some((w) => PAST.has(w.toLowerCase()) || (/^[a-zäöüß]{3,}te$/.test(w) && !/ste$/.test(w)))) n++; });
    return n / tx.units.length;
  };
  const IMP = new Set('falte klappe knülle stopfe schiebe gieße stelle lege streue verrühre lass gib schneide gestalte stanze fädele tropfe fülle nimm nun du ihr tritt wende rühre mische drücke binde baue klebe male'.split(' '));
  const MARK = /\b(zuerst|danach|dann|anschließend|zuletzt|zum schluss|zunächst|nun)\b/i;
  const ADJ = new Set('groß große großen klein kleine kleinen rund runde weich weiches weiß weiße schwarz schwarze schwarz grau graue grün grüne rot rote blau blaue braun braune goldbraunes goldbraun silbern silberne hell helle helles dunkel kräftig kräftiger getigertem lang lange langen hoch hochgewachsen freundlich freundliche gemütlich gemütliche glänzend knallrot spitzen steinerner kopfsteingepflastert gepolsterte schmalen verschmust ruhig geduldig'.split(' '));
  /** Erzähltext ohne wörtliche Rede („…“) */
  const narration = (tx) => tx.units.map((u) => u.s.replace(/„[^“]*“/g, ' ')).join(' ');
  const FEAT = {
    erz: (tx) => tx.sorte !== 'gedicht' && pastShare(tx) >= 0.5 && !wordsOf(narration(tx)).some((w) => /^(ich|wir|mein|meine|meinen|meinem|unser|unsere)$/i.test(w)),
    sach: (tx) => !/[„“]/.test(tx.units.map((u) => u.s).join('')) && !wordsOf(tx.units.map((u) => u.s).join(' ')).some((w) => /^(ich|mein|meine|unser|unsere|du|dir|dich)$/i.test(w)) && pastShare(tx) < 0.35 && !FEAT.anleit(tx),
    gedicht: (tx) => tx.paras.length >= 2 && tx.units.every((u) => wordsOf(u.s).length <= 9) && !!tx.src.reim && tx.src.reim.length >= tx.units.length / 2 - 1,
    beschr: (tx) => {
      const all = wordsOf(tx.units.map((u) => u.s).join(' '));
      return all.some((w) => /^(mein|meine|meinen|meinem|unser|unsere|unseren)$/i.test(w)) && all.filter((w) => ADJ.has(w.toLowerCase())).length >= 3 && pastShare(tx) < 0.35;
    },
    anleit: (tx) => tx.units.filter((u) => IMP.has(wordsOf(u.s)[0].toLowerCase()) || MARK.test(u.s)).length >= 3,
    brief: (tx) => {
      const heads = tx.units.filter((u) => /^(liebe[rn]?|hallo|sehr geehrte[rn]?|guten tag)\b/i.test(u.s) && /,$/.test(u.s));
      const last = tx.paras[tx.paras.length - 1].map((u) => u.s).join(' ');
      return heads.length >= 1 && /(gr(ü|ue)ß|tschüss|bis bald|deine?\b|dein\b|ihre?\b)/i.test(last);
    },
  };
  G.features = (tx) => { const f = {}; Object.keys(FEAT).forEach((k) => { f[k] = !!FEAT[k](tx); }); return f; };
  /** Nie zusammen angeboten (auch für Kenner schwer zu trennen) */
  const CLASH = { sach: ['beschr'], beschr: ['sach'], gedicht: ['erz'], brief: ['erz'], erz: [], anleit: ['beschr', 'sach'] };
  const SORTE_ORDER = ['erz', 'sach', 'gedicht', 'beschr', 'anleit', 'brief'];
  /** Welche Sorten dürfen bei diesem Text als falsche Antworten stehen (Merkmal trifft nachweislich nicht zu)? */
  function distractorSorten(tx) {
    const f = G.features(tx);
    if (!f[tx.sorte]) return null;
    return SORTE_ORDER.filter((s) => s !== tx.sorte && !f[s] && !(CLASH[tx.sorte] || []).includes(s) && !(CLASH[s] || []).includes(tx.sorte));
  }
  G.sorteOk = (tx) => { const d = distractorSorten(tx); return !!d && d.length >= 3; };

  /** Kleine Hilfsgrößen für das Schwierigkeitsmaß: Gesamtlänge des Textes und Lesbarkeit */
  G.textM = (tx) => 0.09 * (tx.lix - 20) + 0.011 * tx.words;

  /* ---------------- Verzeichnis aufbauen ---------------- */
  (LD.TEXTS || []).forEach((src) => {
    if (TEXT_BY[src.id]) { G.dataErrors.push('doppelte Text-Kennung ' + src.id); return; }
    const tx = prep(src);
    TEXTS.push(tx);
    TEXT_BY[tx.id] = tx;
  });
  const belItems = (tx) => tx.src.q.forEach((q, qi) => {
    // „Tippe den Satz, der es verrät“ zu einer Informationsfrage: nur wenn genau eine Einheit alle Schlüssel der richtigen Antwort enthält
    if (q.s !== 'info') return;
    const it = ITEM_BY[tx.id + '#' + qi];
    if (!it || it.ev.length !== 1) return;
    const r = it.opts.find((o) => o.right);
    const sup = tx.units.filter((u) => r.keys.every((kk) => hasKey(u.n, kk)));
    if (sup.length !== 1 || sup[0].i !== it.ev[0]) return;
    addItem({ t: tx.id, q: 'b' + qi, k: 'bel', skill: 'lsbeleg', ui: 'satz', lv: clampLv(q.l + 1), ev: it.ev.slice(), from: qi });
  });
  TEXTS.forEach((tx) => {
    tx.src.q.forEach((q, qi) => { const it = itemOf(tx, qi, q); if (it) addItem(it); });
    // Zwischenüberschriften: eine Frage je Absatz
    if (tx.src.zw) {
      tx.src.zw.forEach((z, pi) => {
        const bar = z.indexOf('|');
        const it = { t: tx.id, q: 'z' + pi, k: 'zw', skill: 'lstitel', ui: 'pick', lv: clampLv(tx.ts - 1 + (tx.paras.length > 3 ? 1 : 0)), ev: [], para: pi, head: z.slice(0, bar), keys: z.slice(bar + 1).trim().split(/\s+/).map(nrm) };
        addItem(it);
      });
    }
    (tx.src.aus || []).forEach((a, i) => { const it = aussageOf(tx, i, a); if (it) addItem(it); });
    // Textsorten: Name und Merkmal (nicht zu den langen Texten: Diese Frage bleibt auf den unteren Stufen)
    if (!tx.src.lang && G.sorteOk(tx)) {
      addItem({ t: tx.id, q: 'sn', k: 'sn', skill: 'lssorte', ui: 'pick', lv: clampLv(tx.ts - 1), ev: [] });
      addItem({ t: tx.id, q: 'sm', k: 'sm', skill: 'lssorte', ui: 'pick', lv: clampLv(tx.ts + 1), ev: [] });
    }
    belItems(tx);
  });
  /* Texte der Lese-Expedition (lese-expedition-daten.js, LD.EXP): eigene Liste, damit Auswahl und Stufen des Labors unverändert bleiben. Bauen lassen sich ihre
     Fragen wie alle anderen (auch als „Wiederholung von gestern“). */
  const EXP = [];
  G.EXP = [];
  (LD.EXP || []).forEach((src) => {
    if (TEXT_BY[src.id]) { G.dataErrors.push('doppelte Text-Kennung ' + src.id); return; }
    const tx = prep(src);
    TEXT_BY[tx.id] = tx;
    G.EXP.push(tx);
    src.q.forEach((q, qi) => { const it = itemOf(tx, qi, q); if (it) { EXP.push(it); ITEM_BY[it.t + '#' + it.q] = it; } });
  });
  G.expItems = EXP;
  /* Aus der Expedition auch im Labor (Stufe 7 und 8), statt der Drachengeschichte: Fragen mit nur einer leichten Textstelle bleiben der Expedition vorbehalten. */
  const LABOR_AUCH = ['erz-geldbeutel'];
  G.LABOR_AUCH = LABOR_AUCH;
  LABOR_AUCH.forEach((id) => {
    const tx = TEXT_BY[id];
    if (!tx) return;
    EXP.filter((it) => it.t === id && !leicht(it)).forEach((it) => ITEMS.push(it));
  });
  /* Die Stufe einer Frage ergibt sich aus dem Rang ihres Schwierigkeitsmaßes (G.metric: Länge und Lesbarkeit des Textes, Zahl der Belegstellen, Frageart)
     innerhalb seiner Gruppe: gleich große Teile, Stufe 1 = leichteste. Die Gruppe legt fest, was die Frage dem Kind abverlangt (bereich): Eine einzelne Stelle
     finden (auch „Tippe den Satz“ zu einer Angabe) und Textsorten benennen geht höchstens bis Stufe 5, mehrere Stellen verbinden, schwerere Schlüsse, Aussagen prüfen und
     Sätze nach ihrer Aufgabe im Text finden (tief: Grund, Gegensatz, Irrtum …) beginnt bei Stufe 6. Bei den Wörtern zählt zuerst,
     wie schwer das Wort ist (von Hand geschätzt, q.l), dann der Text. Sonst dient die handgeschätzte Stufe nur dem Vergleich im Lint. */
  function mehrere(it) { return it.ev.length > 1 && TEXT_BY[it.t].ts >= 4; } // zwei Stellen in einem kurzen Text der Stufen 1 bis 3 hat man auf einen Blick
  const schwer = (it) => mehrere(it) || (TEXT_BY[it.t].ts >= 6 && TEXT_BY[it.t].words >= 60); // Schlüsse: mehrere Stellen oder ein anspruchsvoller Text
  function leicht(it) { return (it.k === 'info' && !mehrere(it)) || it.k === 'bel' || (it.k === 'beleg' && !it.raw.tief); }
  function bereich(it) {
    const src = TEXT_BY[it.t].src;
    let lo = 1, hi = MAXL;
    if (leicht(it) || it.k === 'sn' || it.k === 'sm' || (it.k === 'schluss' && !schwer(it))) hi = 5;
    if (it.k === 'aussage' || (it.k === 'info' && mehrere(it)) || (it.k === 'schluss' && schwer(it)) || (it.k === 'beleg' && it.raw.tief)) lo = 6;
    if (it.k !== 'wort' && (src.lang || LABOR_AUCH.includes(it.t))) { lo = 7; hi = MAXL; }
    if (src.bis) { hi = Math.min(hi, src.bis); lo = Math.min(lo, hi); }
    return [lo, hi];
  }
  function calibrate() {
    SKILLS.forEach((sk) => {
      const list = ITEMS.filter((it) => it.skill === sk.id);
      const gruppen = {};
      list.forEach((it) => { it.est = it.lv; it.score = G.metric(build(it, 1)); const b = bereich(it); (gruppen[b.join()] = gruppen[b.join()] || []).push(it); });
      const rang = (it) => (it.k === 'wort' ? 100 * it.est : 0) + it.score;
      Object.entries(gruppen).forEach(([b, g]) => {
        const [lo, hi] = b.split(',').map(Number);
        g.sort((a, b2) => rang(a) - rang(b2) || (a.t + a.q < b2.t + b2.q ? -1 : 1)).forEach((it, i) => { it.lv = lo + Math.min(hi - lo, Math.floor((i * (hi - lo + 1)) / g.length)); });
      });
      const order = list;
      // Expeditions-Fragen: Stufe nach der Stelle, an der ihr Maß in dieser Reihe stünde
      EXP.filter((it) => it.skill === sk.id && !list.includes(it)).forEach((it) => { it.est = it.lv; it.score = G.metric(build(it, 1)); it.lv = 1 + Math.min(MAXL - 1, Math.floor((order.filter((o) => o.score < it.score).length * MAXL) / order.length)); });
    });
  }
  /** Verrät eine schon gestellte Frage a (Frage, Antworten, Schritte) die Antwort der Frage b zum selben Text? Dann darf b nicht danach kommen. */
  G.reveals = function (a, b) {
    if (!a || !b || a.t !== b.t || a === b || a.k === 'titel' || a.k === 'haupt') return false; // Überschriften nennen nur das Thema
    if (a.k === 'aussage' || b.k === 'aussage') return a.ev.some((e) => b.ev.includes(e)); // Aussagen: dieselbe Stelle nicht zweimal
    let keys = null;
    if (b.k === 'beleg') keys = b.keys;
    else if (b.k === 'bel') { const f = ITEM_BY[b.t + '#' + b.from]; const r = f && f.opts.find((o) => o.right); keys = r && r.keys; }
    else if (b.opts && ['sn', 'sm', 'titel', 'haupt', 'zw'].indexOf(b.k) < 0) { const r = b.opts.find((o) => o.right); keys = r && !r.elsewhere && !r.detail ? r.keys : null; }
    if (!keys || !keys.length) return false;
    let src = a;
    if (a.k === 'bel') src = ITEM_BY[a.t + '#' + a.from] || a;
    const txt = [src.raw ? src.raw.f : '', a.k === 'bel' ? ((src.opts || []).find((o) => o.right) || {}).text || '' : (a.opts || []).map((o) => o.text).join(' '), (a.steps || []).join(' ')].join(' ');
    const n = nrm(txt);
    const tn = nrm(TEXT_BY[b.t].titel);
    const own = keys.filter((kk) => !hasKey(tn, kk)); // Wörter der Überschrift stehen ohnehin über dem Text
    return own.length > 0 && own.every((kk) => hasKey(n, kk));
  };
  G.itemOf = (key) => ITEM_BY[key];
  G.items = ITEMS; // nur das Lese-Labor (Expedition: G.expItems)
  G.TEXTS = TEXTS;
  G.text = (id) => TEXT_BY[id];
  G.pool = (skill) => ITEMS.filter((it) => it.skill === skill);

  /* ---------------- Zufall mit Startwert (die Reihenfolge der Antworten lässt sich aus p neu aufbauen) ---------------- */
  function rng(seed) {
    let a = seed >>> 0;
    return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  function sshuffle(arr, r) {
    const b = arr.slice();
    for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); const x = b[i]; b[i] = b[j]; b[j] = x; }
    return b;
  }
  /** Die richtige Antwort steht an der Stelle s mod n (so sind die Stellen über viele Aufgaben gleichmäßig), der Rest gemischt */
  function arrange(right, wrongs, seed) {
    const r = rng(seed);
    const rest = sshuffle(wrongs, r);
    const pos = seed % (rest.length + 1);
    rest.splice(pos, 0, right);
    return rest;
  }

  G.arrange = arrange;

  /* ---------------- Aufgabe bauen ---------------- */
  const TIP = {
    info: 'Lies den markierten Absatz noch einmal genau. Welche Stelle passt zur Frage?',
    schluss: 'Der Text sagt es nicht ausdrücklich. Lies den markierten Absatz: Was folgt aus dem, was dort steht?',
    wort: 'Lies den Satz mit dem markierten Wort und die Sätze davor und danach. Welche Bedeutung passt dort?',
    aussage: 'Suche die Stelle, die zur Aussage passen könnte. Sagt der Text genau das, etwas anderes oder gar nichts darüber? Es zählt nur, was im Text steht.',
    beleg: 'Die Stelle steht im markierten Absatz. Lies Satz für Satz und frage dich, welcher die Frage beantwortet.',
    bel: 'Die Stelle steht im markierten Absatz. Welcher Satz sagt genau das, was in der Antwort steht?',
    folge: 'Achte auf Wörter wie zuerst, dann, danach und zum Schluss. Die markierten Absätze zeigen, wo die Schritte stehen.',
    titel: 'Eine gute Überschrift passt zu allen Absätzen, nicht nur zu einer Einzelheit.',
    haupt: 'Die Hauptaussage gilt für den ganzen Text. Eine Einzelheit kommt nur an einer Stelle vor.',
    zw: 'Lies den hervorgehobenen Absatz noch einmal. Worum geht es dort in fast allen Sätzen?',
    sn: 'Schau auf den Aufbau: Wie beginnt der Text? Wie ist er gegliedert? Wer spricht? Was soll man tun?',
    sm: 'Schau auf den Aufbau des Textes: Wie beginnt er, wie ist er gegliedert, wie sind die Sätze gebaut?',
  };
  const QTEXT = {
    zw: (n) => `Welche Zwischenüberschrift passt zu Absatz ${n}?`,
    sn: () => 'Was für ein Text ist das?',
    bel: () => 'Tippe den Satz, der es verrät.',
  };
  /** Für „…“ um einen Satz aus dem Text: wörtliche Rede darin bekommt halbe Anführungszeichen (‚…‘). */
  G.zitat = (s) => s.replace(/„/g, '‚').replace(/“/g, '‘');
  const unitText = (tx, i) => G.zitat(tx.units[i].s);
  function evPara(tx, ev) { return Array.from(new Set(ev.map((i) => tx.units[i].pi))).sort((a, b) => a - b); }

  /** Kennzeichen des Textes für Gedichte, Briefe …: ein Beispiel für die Lösungskarte */
  function clue(tx) {
    if (tx.sorte === 'brief') return `Anrede: „${tx.units.find((u) => /^(liebe|hallo|sehr)/i.test(u.s)).s}“ – und am Ende der Gruß.`;
    if (tx.sorte === 'gedicht') return `Der Text hat ${tx.paras.length} Strophen mit kurzen Zeilen, die sich reimen.`;
    if (tx.sorte === 'anleit') return 'Die Sätze nennen die Schritte nacheinander (zuerst, dann, danach …).';
    if (tx.sorte === 'erz') return 'Es gibt Figuren, und es wird erzählt, was nacheinander geschieht.';
    if (tx.sorte === 'sach') return 'Der Text nennt Tatsachen und spricht nicht von „ich“ oder „wir“.';
    return 'Der Text sagt genau, wie jemand oder etwas aussieht und ist („mein“, „unser“, viele Eigenschaftswörter).';
  }

  function build(it, seed) {
    const tx = TEXT_BY[it.t];
    const t = { skill: it.skill, lv: it.lv, k: it.k, p: { t: it.t, q: it.q, s: seed }, ui: it.ui, tip: TIP[it.k], hideTitle: it.k === 'sn' || it.k === 'sm' || it.k === 'titel' || it.k === 'haupt' };
    t.tx = { id: tx.id, sorte: tx.sorte, titel: tx.titel, abs: tx.abs.map((a) => a.slice()) };
    t.ev = it.ev.slice();
    t.evp = evPara(tx, t.ev);
    t.m = { lix: tx.lix, words: tx.words, ts: tx.ts, ev: Math.max(1, it.ev.length), paras: tx.paras.length, ts2: tx.ts };
    const rule = (parts) => parts.filter(Boolean).join(' ');
    if (it.k === 'beleg') {
      t.q = it.raw.f; t.a = it.ev.slice(); t.rule = rule([`So steht es im Text: „${unitText(tx, it.ev[0])}“`]);
    } else if (it.k === 'bel') {
      const src = ITEM_BY[it.t + '#' + it.from];
      const r = src.opts.find((o) => o.right);
      t.q = QTEXT.bel(); t.ask = { frage: src.raw.f, antwort: r.text }; t.a = it.ev.slice(); t.rule = `So steht es im Text: „${unitText(tx, it.ev[0])}“`;
    } else if (it.k === 'folge') {
      const r = rng(seed);
      let mixed = sshuffle(it.steps, r);
      if (mixed.every((x, i) => x === it.steps[i])) mixed = mixed.slice(1).concat(mixed.slice(0, 1));
      t.q = it.raw.f; t.opts = mixed; t.a = it.steps.slice();
      t.rule = 'Die richtige Reihenfolge steht hier. Die Sätze im Text zeigen dir, wo jeder Schritt steht.';
    } else if (it.k === 'aussage') {
      const da = it.ev.length ? unitText(tx, it.ev[0]) : '';
      t.q = 'Prüfe die Aussage. Was stimmt nach dem Text?'; t.ask = { aussage: it.satz }; t.a = URTEIL[it.art]; t.opts = [URTEIL.r, URTEIL.f, URTEIL.n]; t.evp = [tx.units[it.near].pi];
      t.rule = it.art === 'r' ? `Das ist richtig. So steht es im Text: „${da}“` : it.art === 'f' ? `Das ist falsch. Im Text steht: „${da}“` : 'Darüber sagt der Text nichts. Ob es in Wirklichkeit stimmt, kann man mit diesem Text nicht entscheiden.';
    } else if (it.k === 'zw') {
      const own = it.head;
      const sibs = tx.src.zw.map((z, i) => ({ i, h: z.slice(0, z.indexOf('|')) })).filter((x) => x.i !== it.para).map((x) => x.h);
      const decoys = [];
      const thema = LD.THEMA[tx.id]; // fremde Überschriften nur zum selben Thema, sonst fallen sie sofort auf
      TEXTS.forEach((o) => { if (o.id !== tx.id && thema && LD.THEMA[o.id] === thema && o.src.zw) o.src.zw.forEach((z) => decoys.push({ h: z.slice(0, z.indexOf('|')), keys: z.slice(z.indexOf('|') + 1).trim().split(/\s+/).map(nrm) })); });
      const good = decoys.filter((d) => d.keys.every((kk) => tx.norm.indexOf(' ' + kk) < 0));
      const r = rng(seed * 7 + 3);
      const eigene = sshuffle(sibs, r).slice(0, good.length ? 2 : 3);
      const wrongs = eigene.concat(sshuffle(good, r).slice(0, 3 - eigene.length).map((d) => d.h));
      t.q = QTEXT.zw(it.para + 1); t.focus = it.para; t.evp = [it.para];
      t.opts = arrange(own, wrongs.slice(0, 3), seed); t.a = own;
      t.rule = 'Diese Überschrift nennt, worum es in dem Absatz geht. Die anderen passen zu anderen Absätzen oder zu anderen Texten.';
    } else if (it.k === 'sn' || it.k === 'sm') {
      const dsorten = distractorSorten(tx);
      const r = rng(seed * 5 + 1);
      const own = LD.SORTEN[tx.sorte];
      const wr = sshuffle(dsorten, r).slice(0, 3);
      if (it.k === 'sn') {
        t.q = QTEXT.sn(); t.opts = arrange(own.name, wr.map((s) => LD.SORTEN[s].name), seed); t.a = own.name;
        t.rule = `Das ist ${own.art}. ${clue(tx)}`;
      } else {
        t.q = `Woran erkennst du, dass der Text ${own.art} ist?`;
        t.opts = arrange(own.merk, wr.map((s) => LD.SORTEN[s].merk), seed); t.a = own.merk;
        t.rule = `${own.merk} ${clue(tx)}`;
      }
      t.m.sorte = tx.sorte;
    } else { // info, schluss, wort, titel, haupt
      const rightO = it.opts.find((o) => o.right);
      const wrongs = it.opts.filter((o) => !o.right).map((o) => o.text);
      t.q = it.raw.f; t.opts = arrange(rightO.text, wrongs, seed); t.a = rightO.text;
      if (it.w) t.w = it.w;
      if (it.k === 'titel' || it.k === 'haupt') t.rule = 'Das passt zum ganzen Text. Die anderen Antworten nennen nur eine Einzelheit oder etwas, das nicht im Text steht.';
      else if (it.k === 'wort') t.rule = `So steht es im Text: „${it.ev.map((i) => unitText(tx, i)).join(' ')}“ – hier bedeutet „${it.w}“: ${rightO.text.replace(/[.!?]$/, '')}.`;
      else t.rule = `So steht es im Text: „${it.ev.map((i) => unitText(tx, i)).join(' ')}“`;
    }
    t.m.nopt = t.opts ? t.opts.length : 0;
    return t;
  }

  G.item = (tid, q) => ITEM_BY[tid + '#' + q];
  G.build = (skill, k, p) => {
    const it = ITEM_BY[p.t + '#' + p.q];
    if (!it || it.skill !== skill || it.k !== k) throw new Error('Aufgabe unbekannt: ' + JSON.stringify(p) + ' ' + skill + ' ' + k);
    return build(it, Number.isInteger(p.s) ? p.s : 1);
  };
  const randSeed = () => 1 + Math.floor(Math.random() * 2147483000);
  /** Fragen im Fenster um die Stufe; Fertigkeiten, deren Fragen früher aufhören (Textsorten: Stufe 5), bleiben auf ihrer schwersten Stufe */
  const nah = (skill, l, d) => { const list = G.pool(skill), top = Math.max(...list.map((it) => it.lv)); return list.filter((it) => Math.abs(it.lv - Math.min(l, top)) <= d); };
  /** Zufällige Aufgabe der Fertigkeit im Stufenfenster lv ± 1 (nahe Stufen häufiger) */
  G.gen = (skill, lv) => {
    const l = clampLv(lv);
    let cand = nah(skill, l, 1);
    if (cand.length < 4) cand = nah(skill, l, 2);
    if (!cand.length) cand = G.pool(skill);
    const exact = cand.filter((it) => it.lv === l);
    const it = U.pick(U.chance(0.5) && exact.length ? exact : cand);
    return build(it, randSeed());
  };
  /** Feste Reihenfolge der Kandidaten im Stufenfenster (nach einem stabilen Schlüssel sortiert): die Oberfläche läuft sie der Reihe nach ab,
      so kommt eine Aufgabe erst nach allen anderen des Fensters wieder (kein gespeicherter Zustand nötig). */
  const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
  G.ring = (skill, lv) => {
    const l = clampLv(lv);
    let cand = nah(skill, l, 1);
    if (cand.length < 6) cand = nah(skill, l, 2);
    return cand.slice().sort((a, b) => hash(skill + a.t + a.q) - hash(skill + b.t + b.q));
  };
  G.make = (it) => build(it, randSeed());
  /** Nächste Fertigkeit in „Gemischt“: Textsorten ab Stufe 6 seltener, dort kommt nichts Schwereres mehr nach */
  G.gemischt = function (last) {
    let id = K.pick(G.ids, { last });
    if (id !== 'lssorte' || K.level(id) < 6 || K.due(id) || U.chance(0.3)) return id;
    for (let i = 0; i < 20 && id === 'lssorte'; i++) id = K.pick(G.ids, { last }); // immer dieselbe Liste: eine andere setzt die gemischte Serie in _k4.js zurück
    return id;
  };

  /* ---------------- Prüfen ---------------- */
  G.check = function (t, given) {
    if (t.ui === 'pick') return given === t.a;
    if (t.ui === 'satz') return Number.isInteger(given) && t.a.includes(given);
    if (t.ui === 'order') return Array.isArray(given) && given.length === t.a.length && given.every((x, i) => x === t.a[i]);
    return false;
  };
  G.lint = function (t) {
    const bad = [];
    if (!t || typeof t !== 'object') return ['keine Aufgabe'];
    if (typeof t.skill !== 'string' || !G.byId(t.skill)) bad.push('skill ' + t.skill);
    if (!Number.isInteger(t.lv) || t.lv < 1 || t.lv > MAXL) bad.push('lv ' + t.lv);
    if (typeof t.k !== 'string' || !t.k) bad.push('k fehlt');
    if (!t.p || typeof t.p !== 'object' || !TEXT_BY[t.p.t]) bad.push('p fehlt');
    if (!['pick', 'satz', 'order'].includes(t.ui)) bad.push('ui ' + t.ui);
    if (typeof t.q !== 'string' || t.q.length < 8 || t.q.length > 160) bad.push('q Länge ' + (t.q && t.q.length));
    const all = JSON.stringify([t.q, t.tip, t.rule, t.opts, t.tx, t.ask].map((x) => (x === undefined ? '' : x)));
    if (/undefined|NaN|null|\[object/.test(all)) bad.push('Text enthält undefined/NaN/null');
    if (typeof t.tip !== 'string' || t.tip.length < 30 || t.tip.length > 260) bad.push('tip Länge ' + (t.tip && t.tip.length));
    if (typeof t.rule !== 'string' || t.rule.length < 15 || t.rule.length > 420) bad.push('rule Länge ' + (t.rule && t.rule.length));
    [t.q, t.rule].concat(t.opts || []).forEach((x) => { if (/ {2}|^ | $| [.,?!]/.test(x)) bad.push('Leerraum im Text: ' + x); });
    if (t.ui === 'pick') {
      if (!Array.isArray(t.opts) || t.opts.length < 3 || t.opts.length > 4 || new Set(t.opts).size !== t.opts.length) bad.push('opts');
      if (t.opts && t.opts.indexOf(t.a) < 0) bad.push('a nicht in opts');
    } else if (t.ui === 'order') {
      if (!Array.isArray(t.opts) || t.opts.length < 3 || t.opts.length > 5 || JSON.stringify(t.opts.slice().sort()) !== JSON.stringify(t.a.slice().sort())) bad.push('order opts');
    } else if (t.ui === 'satz') {
      if (!Array.isArray(t.a) || !t.a.length) bad.push('satz a');
    }
    return bad;
  };
  /** Eigener Löser: bestimmt die Antwort aus den rohen Daten (nicht aus t.a); G.verify vergleicht beides. */
  G.solve = function (t) {
    const it = ITEM_BY[t.p.t + '#' + t.p.q];
    const tx = TEXT_BY[t.p.t];
    if (!it) throw new Error('Frage fehlt');
    switch (it.k) {
      case 'beleg': case 'bel': return it.ev.slice();
      case 'folge': return it.steps.slice();
      case 'zw': return it.head;
      case 'aussage': return URTEIL[tx.src.aus[Number(it.q.slice(1))][0]];
      case 'sn': return LD.SORTEN[tx.sorte].name;
      case 'sm': return LD.SORTEN[tx.sorte].merk;
      default: return it.opts.filter((o) => o.right)[0].text;
    }
  };
  G.verify = function (t) {
    const bad = [];
    try {
      if (JSON.stringify(G.solve(t)) !== JSON.stringify(t.a)) bad.push(`Löser ${JSON.stringify(G.solve(t))} ≠ Antwort ${JSON.stringify(t.a)}`);
    } catch (e) { bad.push('Löser: ' + e.message); }
    if (t.ui === 'pick' && t.opts.filter((o) => o === t.a).length !== 1) bad.push('Antwort nicht genau einmal');
    if (t.ui === 'satz' && !t.ev.length) bad.push('keine Belegstelle');
    return bad;
  };
  const KIND_OFF = { info: 0, schluss: 0.8, wort: 0.5, folge: 0.4, titel: 0.3, haupt: 0.5, aussage: 1.2, zw: 0, sn: -0.5, sm: 0.3, beleg: 0.3, bel: 0.3 };
  G.metric = function (t) {
    const m = t.m;
    return 0.09 * (m.lix - 20) + 0.011 * m.words + 0.35 * (m.ev - 1) + (m.nopt >= 4 ? 0.1 : 0) + (KIND_OFF[t.k] || 0);
  };
  calibrate();
})();
