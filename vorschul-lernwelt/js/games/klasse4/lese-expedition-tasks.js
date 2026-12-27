/* ==========================================================================
   Lese-Expedition – Auswahl und Zusammenstellung (Klasse 4, docs/konzentration/KONZEPT.md 3.3). Reine Logik ohne Oberfläche: LT.k4.expedition.
   Daten: LD.EXP, LD.THEMEN, LD.LINKS, LD.PLAENE (lese-expedition-daten.js) und die Texte des Lese-Labors (lese-texte.js); Fragen baut LT.k4.lese.

   Eine Expedition = ein Thema, mehrere Texte, zu jedem Text Fragen, ab Stufe 3 Fragen, die zwei Texte verbinden. X.STUFEN legt je Stufe fest:
     n Texte, ts Textstufen, w Wörter zusammen, fragen (ohne Verbindungsfragen), links Verbindungsfragen, danach: Fragen erst nach allen Texten,
     beleg: auch „Tippe den Satz“.
   Länge: X.minuten rechnet mit 110 Wörtern je Minute und 17,5 Sekunden je Frage; tests/lint-expedition.js hält jede mögliche Expedition zwischen 6 und 18 Minuten.

   GELESEN  profile.k4.lx = { r: { <Text>: ms zuletzt gelesen } } – das Größte gewinnt beim Zusammenführen (LT.merge.k4). Auch das Lese-Labor meldet seine Texte.
     Bekanntes kommt frühestens nach 8 Wochen wieder. Das Modul merkt sich nichts je Kind im Arbeitsspeicher.
   LESEFERTIGKEIT  X.melde: Richtig zählt nur, wenn die Frage mindestens so schwer war wie der Stand des Kindes, falsch nur, wenn sie höchstens so schwer war.
   ========================================================================== */
(function () {
  'use strict';
  const LT = window.LT;
  const U = LT.util;
  const K = LT.k4;
  const G = K.lese;
  const LD = K.ld;
  const X = (K.expedition = {});

  X.STUFEN = [null,
    { n: 3, ts: [3, 6], w: [280, 360], fragen: 12, links: 0 },
    { n: 3, ts: [4, 7], w: [300, 420], fragen: 13, links: 0 },
    { n: 3, ts: [5, 7], w: [320, 440], fragen: 13, links: 1 },
    { n: 4, ts: [4, 7], w: [390, 520], fragen: 13, links: 1 },
    { n: 4, ts: [5, 7], w: [430, 580], fragen: 13, links: 2, danach: true },
    { n: 4, ts: [5, 8], w: [470, 640], fragen: 14, links: 2, danach: true },
    { n: 4, ts: [5, 8], w: [530, 720], fragen: 15, links: 3, danach: true, beleg: true },
    { n: 5, ts: [5, 8], w: [620, 860], fragen: 17, links: 3, danach: true, beleg: true },
  ];
  X.LEVELS = X.STUFEN.length - 1;
  X.WOERTER_JE_MINUTE = 110;
  X.SEKUNDEN_JE_FRAGE = 17.5;
  X.WIEDER_AB = 8 * 7 * 24 * 60 * 60 * 1000; // Bekanntes frühestens nach 8 Wochen
  const ARTEN = ['info', 'wort', 'schluss', 'folge', 'haupt']; // Überschriften, Zwischenüberschriften und Textsorten brauchen den Text daneben: nur im Labor
  const st = (lv) => X.STUFEN[U.clamp(Math.round(lv) || 1, 1, X.LEVELS)];

  X.thema = (id) => LD.THEMEN.find((t) => t.id === id);
  X.plan = (id) => LD.PLAENE.find((p) => p.id === id);
  X.link = (id) => LD.LINKS.find((l) => l.id === id);
  X.woerter = (ids) => ids.reduce((s, id) => s + G.text(id).words, 0);
  X.minuten = (woerter, fragen) => woerter / X.WOERTER_JE_MINUTE + (fragen * X.SEKUNDEN_JE_FRAGE) / 60;

  /* ---------------- Gelesen ---------------- */
  function liste() {
    const lx = LT.progress.profile.k4 && LT.progress.profile.k4.lx;
    return lx && typeof lx === 'object' && lx.r && typeof lx.r === 'object' && !Array.isArray(lx.r) ? lx.r : {};
  }
  /** Zuletzt gelesen (ms) oder 0; ein Stempel aus der Zukunft (falsch gestellte Uhr) gilt als „gerade eben“. */
  X.gelesenAm = (id, jetzt = Date.now()) => { const t = Number(liste()[id]); return t > 0 ? Math.min(t, jetzt) : 0; };
  X.istFrei = (id, jetzt = Date.now()) => { const t = X.gelesenAm(id, jetzt); return !t || jetzt - t >= X.WIEDER_AB; };
  X.merkeGelesen = function (id, jetzt = Date.now()) {
    if (!G.text(id)) return;
    const p = LT.progress.profile;
    if (!p.k4 || typeof p.k4 !== 'object') p.k4 = { v: 1, skills: {} };
    p.k4.lx = Object.assign({}, p.k4.lx, { r: Object.assign({}, liste(), { [id]: jetzt }) });
    LT.progress.save(true);
  };

  /* ---------------- Fragen zu einem Text ---------------- */
  const alleFragen = (id) => { const t = G.text(id), out = []; for (let i = 0; t && i < t.src.q.length; i++) { const it = G.item(id, i); if (it) out.push(it); } return out; };
  X.vorrat = (id, beleg) => alleFragen(id).filter((it) => ARTEN.includes(it.k) || (beleg && it.k === 'beleg'));
  /** n Fragen zu einem Text, möglichst verschiedene Arten; keine verrät die Antwort einer späteren. Reihenfolge: Einzelheiten zuerst, Hauptaussage zuletzt. */
  X.fragen = function (id, n, beleg) {
    const rang = (it) => (it.k === 'beleg' ? 2.5 : ARTEN.indexOf(it.k));
    const pool = U.shuffle(X.vorrat(id, beleg));
    const out = [], zahl = {};
    while (out.length < n && pool.length) {
      pool.sort((a, b) => (zahl[a.k] || 0) - (zahl[b.k] || 0)); // stabil: innerhalb gleicher Häufigkeit bleibt es gemischt
      const it = pool.shift();
      zahl[it.k] = (zahl[it.k] || 0) + 1;
      out.push(it);
    }
    out.sort((a, b) => rang(a) - rang(b));
    // verrät eine frühere Frage eine spätere, kommt die spätere nach vorn
    for (let durchgang = 0; durchgang < out.length; durchgang++) {
      let getauscht = false;
      for (let j = 1; j < out.length; j++) {
        const i = out.findIndex((a, k) => k < j && G.reveals(a, out[j]));
        if (i >= 0 && !G.reveals(out[j], out[i])) { out.splice(i, 0, out.splice(j, 1)[0]); getauscht = true; }
      }
      if (!getauscht) break;
    }
    return out.map((it) => it.q);
  };
  /** Fragen auf die Texte verteilen (Summe = gesamt, sonst so viele, wie es gibt). */
  function verteile(ids, gesamt, beleg) {
    const max = ids.map((id) => X.vorrat(id, beleg).length);
    const n = ids.map(() => 0);
    for (let k = 0; k < gesamt;) {
      let best = -1;
      n.forEach((x, i) => { if (x < max[i] && (best < 0 || x < n[best])) best = i; });
      if (best < 0) break;
      n[best]++; k++;
    }
    return n;
  }

  /* ---------------- Zusammenstellen ---------------- */
  X.linksVon = (ids) => LD.LINKS.filter((l) => ids.includes(l.a) && ids.includes(l.b));
  /** Alle möglichen Textgruppen eines Themas auf einer Stufe. frei(id): darf der Text vorkommen? */
  X.gruppen = function (thema, lv, frei) {
    const s = st(lv);
    const cand = thema.texte.filter((id) => { const t = G.text(id); return t && t.ts >= s.ts[0] && t.ts <= s.ts[1] && frei(id); });
    const out = [];
    const geh = (von, ids) => {
      if (ids.length === s.n) {
        const w = X.woerter(ids);
        if (w < s.w[0] || w > s.w[1]) return;
        if (ids.filter((id) => G.text(id).sorte === 'gedicht').length > 1) return;
        if (X.linksVon(ids).length < s.links) return;
        if (ids.reduce((a, id) => a + X.vorrat(id, s.beleg).length, 0) < s.fragen) return;
        out.push(ids);
        return;
      }
      for (let i = von; i <= cand.length - (s.n - ids.length); i++) geh(i + 1, ids.concat(cand[i]));
    };
    geh(0, []);
    return out;
  };
  /** Beste Gruppe: möglichst viele nie gelesene Texte, dann möglichst lange nicht gelesene, sonst Zufall. */
  function beste(thema, lv, frei, jetzt) {
    const g = U.shuffle(X.gruppen(thema, lv, frei));
    const wert = (ids) => ids.reduce((s, id) => { const t = X.gelesenAm(id, jetzt); return s + (t ? Math.min(0.9, (jetzt - t) / (4 * X.WIEDER_AB)) : 1); }, 0);
    return g.length ? g.map((ids) => ({ thema: thema.id, ids, wert: wert(ids) })).sort((a, b) => b.wert - a.wert)[0] : null;
  }
  /** Drei Themen zur Wahl: { themen: [{ thema, ids }], bekannt }. bekannt: true = nichts Ungelesenes mehr da, es sind Texte zum Wiederlesen. */
  X.angebot = function (lv, o = {}) {
    const jetzt = o.jetzt || Date.now(), menge = o.menge || 3;
    const nimm = (frei) => U.shuffle(LD.THEMEN).map((t) => beste(t, lv, frei, jetzt)).filter(Boolean).sort((a, b) => b.wert - a.wert);
    let l = nimm((id) => X.istFrei(id, jetzt));
    const bekannt = !l.length;
    if (bekannt) l = nimm(() => true);
    // möglichst Themen ohne gemeinsame Texte
    const out = [];
    while (out.length < menge && l.length) {
      const gleich = (x) => out.reduce((s, y) => s + x.ids.filter((id) => y.ids.includes(id)).length, 0);
      l.sort((a, b) => Math.round(b.wert) - Math.round(a.wert) || gleich(a) - gleich(b));
      out.push(l.shift());
    }
    return { themen: out.map((x) => ({ thema: x.thema, ids: x.ids })), bekannt };
  };
  /** Gibt es auf dieser Stufe eine Expedition nur aus Ungelesenem? (Das Tagesabenteuer schlägt sie sonst nicht vor.) */
  X.neuesDa = (lv, jetzt = Date.now()) => LD.THEMEN.some((t) => X.gruppen(t, lv, (id) => X.istFrei(id, jetzt)).length > 0);
  /** Höchste Stufe, für die es gerade Ungelesenes gibt; ist gar nichts Neues da, bleibt die Stufe des Kindes gültig. */
  X.levelCap = function (jetzt = Date.now()) {
    for (let lv = X.LEVELS; lv >= 1; lv--) if (X.neuesDa(lv, jetzt)) return lv;
    return X.LEVELS;
  };
  /** Erste Stufe: Mittel der schon geübten Lesefertigkeiten minus 1 (die Expedition ist länger als eine Aufgabe im Labor), höchstens 6. */
  X.startLevel = function () {
    const s = K.skills();
    const l = G.ids.filter((id) => s[id] && Number(s[id].n) > 0);
    const m = l.length ? l.reduce((a, id) => a + K.level(id), 0) / l.length : K.level(G.ids[0]);
    return U.clamp(Math.round(m) - 1, 1, 6);
  };

  const same = () => 1 + Math.floor(Math.random() * 2147483000);
  /**
   * Eine Expedition festlegen (reines JSON, steht im Zwischenstand): { lv, thema, ids, q: { Text: [[Frage, Startzahl]] }, links: [[Kennung, Startzahl]], danach }.
   * etappen: so viele Aufgaben hat die Runde (weniger als X.etappen(lv) bei knapper Zeit: dann nur so viele Texte und keine Verbindungsfragen).
   */
  X.baue = function (wahl, lv, etappen) {
    const s = st(lv);
    const voll = !etappen || etappen >= X.etappen(lv);
    const ids = voll ? wahl.ids.slice() : wahl.ids.slice(0, Math.max(1, etappen));
    const n = verteile(ids, voll ? s.fragen : Math.ceil((s.fragen * ids.length) / wahl.ids.length), s.beleg);
    const q = {};
    ids.forEach((id, i) => { q[id] = X.fragen(id, n[i], s.beleg).map((x) => [x, same()]); });
    const links = [];
    if (voll && s.links) {
      const zahl = {};
      const l = U.shuffle(X.linksVon(ids));
      while (links.length < s.links && l.length) { // jeder Text möglichst einmal
        l.sort((a, b) => (zahl[a.a] || 0) + (zahl[a.b] || 0) - (zahl[b.a] || 0) - (zahl[b.b] || 0));
        const x = l.shift();
        zahl[x.a] = (zahl[x.a] || 0) + 1; zahl[x.b] = (zahl[x.b] || 0) + 1;
        links.push([x.id, same()]);
      }
    }
    return { lv, thema: wahl.thema, ids, q, links, danach: !!s.danach };
  };
  /** Aufgaben (Etappen) je Runde: je Text eine, ab Stufe 3 eine mit den Verbindungsfragen. */
  X.etappen = (lv) => st(lv).n + (st(lv).links ? 1 : 0);
  /** Geschätzte Minuten einer ganzen Runde: Lesen und Fragen, dazu eine Minute für Auswahl, Nachschauen und Rückblick. */
  X.dauer = (lv) => Math.round(X.minuten((st(lv).w[0] + st(lv).w[1]) / 2, st(lv).fragen + st(lv).links) + 1);
  X.fragenZahl = (e) => e.ids.reduce((s, id) => s + e.q[id].length, 0) + e.links.length;
  /** Passt eine gemerkte Expedition noch zu den Inhalten? */
  X.gueltig = (e) => {
    try {
      return !!(e && X.thema(e.thema) && Array.isArray(e.ids) && e.ids.length && e.ids.every((id) => G.text(id) && e.q[id].every((x) => G.item(id, x[0]))) && e.links.every((x) => X.link(x[0])));
    } catch (err) { return false; }
  };

  /* ---------------- Aufgaben ---------------- */
  X.frage = (id, q) => { const it = G.item(id, q[0]); return G.build(it.skill, it.k, { t: id, q: String(q[0]), s: q[1] }); };
  /** '+Antwort|schlüssel & schlüssel' → { text, right, a: [], b: [], fehlt: [], nur } */
  X.leseOption = function (s) {
    const bar = s.indexOf('|');
    const o = { text: s.slice(1, bar).trim(), right: s[0] === '+', a: [], b: [], fehlt: [], nur: null };
    const spec = s.slice(bar + 1).trim(), wort = (x) => String(x || '').trim().split(/\s+/).filter(Boolean);
    if (o.right) { const [x, y] = spec.split('&'); o.a = wort(x); o.b = wort(y); }
    else if (spec[0] === '!') o.fehlt = spec.slice(1).split(',').map((x) => x.trim()).filter(Boolean);
    else { o.nur = spec[0]; o[o.nur] = wort(spec.slice(2)); }
    return o;
  };
  /** Verbindungsfrage als Aufgabe; ev = { Text: [Einheiten] } */
  X.linkFrage = function (l) {
    const v = X.link(l[0]);
    const opts = v.o.map(X.leseOption);
    const right = opts.find((o) => o.right).text;
    const stellen = (id, bs) => bs.map((b) => G.text(id).units.findIndex((u) => u.s.indexOf(b) >= 0));
    return { k: 'link', ui: 'pick', id: v.id, q: v.f, texte: [v.a, v.b], opts: G.arrange(right, opts.filter((o) => !o.right).map((o) => o.text), l[1]), a: right,
      ev: { [v.a]: stellen(v.a, v.ba), [v.b]: stellen(v.b, v.bb) }, tip: 'Für diese Frage brauchst du beide Texte. Lies die markierten Absätze und vergleiche.' };
  };
  /** Ergebnis an die Lesefertigkeit melden, aber nur, wenn es etwas über den Stand des Kindes sagt. → true, wenn gemeldet */
  X.melde = function (t, ok) {
    if (!t.skill) return false;
    const stand = K.level(t.skill);
    if (ok ? t.lv < stand : t.lv > stand) return false;
    K.report(t.skill, ok, { k: t.k, p: t.p });
    return true;
  };
})();
