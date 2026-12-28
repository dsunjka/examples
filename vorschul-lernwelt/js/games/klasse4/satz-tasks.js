/* ==========================================================================
   Satz-Werkstatt – Aufgaben-Erzeuger (Deutsch 4, LehrplanPLUS Bayern Jahrgangsstufe 3/4: Sätze und Satzglieder untersuchen).
   Reine Logik ohne Oberfläche: LT.k4.satz = { SKILLS, byId, ids, gen, build, check, lint, verify, solve, metric, sentence, … }.
   Daten: LT.k4.sgd (satz-daten.js, handgeschriebene Bausteine und Satzrahmen) und LT.k4.vd (Verbformen der Zeitreise).

   Jeder Satz wird aus Satzgliedern zusammengesetzt (Subjekt, Prädikat, Dativ-/Akkusativobjekt, Ortsangabe, Zeitangabe). Die Rolle jedes Wortes steht
   dadurch von Anfang an fest (token.g = Rolle). Umgestellt wird nur so, dass das Prädikat an zweiter Stelle bleibt und ein Objekt nur dann vorn
   steht, wenn der Fall des Objekts (oder des Subjekts) an der Form erkennbar ist (readings = 1).
   Sieben Fertigkeiten, je 8 Stufen:
     sgart     Satzarten und Satzschlusszeichen (Aussage-, Frage-, Aufforderungssatz)
     sgumstell Umstellprobe (richtig umgestellt, Zahl der Satzglieder, was gehört zusammen, Satzglieder abgrenzen)
     sgsubj    Subjekt (Wer oder was?)
     sgprae    Prädikat (auch zweiteilig: Satzklammer)
     sgobj     Objekte (Dativobjekt: Wem? / Akkusativobjekt: Wen oder was?)
     sgadv     Orts- und Zeitangaben (Wo? Wann?)
     sgfrage   Satzglieder mit Fragen bestimmen
   Aufgabe: { skill, lv, k, p (alles, was zum Wiederaufbau nötig ist; nur Zahlen/Texte/Listen), ui ('blocks' | 'words' | 'pick' | 'join'), q, tip, rule,
     tok (Wörter mit Rolle), a (Antwort), opts, full (ganzer Satz), m (Merkmale für das Schwierigkeitsmaß), … }.
   Die unabhängige Prüfung (eigene Tabellen, eigener Satzanalysator) steht in tests/lib/satz-regeln.js.
   ========================================================================== */
(function () {
  'use strict';
  const LT = window.LT;
  const U = LT.util;
  const K = LT.k4;
  const SD = K.sgd;
  const VD = K.vd;
  const G = (K.satz = {});
  G.SD = SD; G.VD = VD;
  const pick = U.pick;
  const shuffle = U.shuffle;
  const chance = U.chance;
  const clampLv = (lv) => U.clamp(Math.round(lv), 1, 8);
  const cap1 = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  const J = (x) => JSON.parse(JSON.stringify(x));
  const wpick = (o) => {
    const ks = Object.keys(o).filter((k) => o[k] > 0);
    let x = Math.random() * ks.reduce((s, k) => s + o[k], 0);
    for (const k of ks) { x -= o[k]; if (x <= 0) return k; }
    return ks[ks.length - 1];
  };

  /* ======================= Verben ======================= */
  const verb = (inf) => VD.byInf.get(inf) || SD.EXTRA[inf];
  const SEIN = VD.byInf.get('sein'), HABEN = VD.byInf.get('haben'), WERDEN = VD.byInf.get('werden');
  const FR = SD.FRAMES;
  const frameKind = (fr) => (fr.a.length && fr.d.length ? 'da' : fr.a.length ? 'a' : fr.d.length ? 'd' : 'i');
  /** Verben, bei denen das Hilfsverb im Perfekt je nach Bedeutung wechselt: nie im Perfekt (wie in der Zeitreise) */
  const NOPERF = new Set(['heißen', 'laufen', 'fahren', 'schwimmen', 'springen', 'fliegen', 'wandern', 'reisen', 'klettern', 'rennen', 'tanzen', 'steigen']);
  const pkOK = (fr, pk) => {
    const v = verb(fr.inf);
    if (!v) return false;
    if (pk === 'pres') return true;
    if (pk === 'perf') return fr.perf !== false && v.aux !== 'b' && !NOPERF.has(fr.inf);
    if (pk === 'modal') return fr.mod !== false;
    if (pk === 'fut') return fr.fut !== false;
    return false;
  };
  const TUN = ['tue', 'tust', 'tut', 'tun', 'tut', 'tun'];

  /* ======================= Nominalgruppen ======================= */
  const PRON = { ich: ['ich', 'mich', 'mir'], du: ['du', 'dich', 'dir'], er: ['er', 'ihn', 'ihm'], sie1: ['sie', 'sie', 'ihr'], wir: ['wir', 'uns', 'uns'], ihr: ['ihr', 'euch', 'euch'], sie6: ['sie', 'sie', 'ihnen'] };
  const PRON_PERSON = { ich: 1, du: 2, er: 3, sie1: 3, wir: 4, ihr: 5, sie6: 6 };
  /** Wörter einer Nominalgruppe im Fall c (0 Nominativ, 1 Akkusativ, 2 Dativ); null, wenn es die Form nicht gibt */
  function npWords(d, c) {
    if (d.t === 'n') return [d.n];
    if (d.t === 'p') { const w = PRON[d.p][c]; return w ? [w] : null; }
    const n = SD.noun.get(d.n);
    const g = d.num === 'pl' ? 'pl' : n.gen;
    const det = SD.DET[d.det][g];
    if (!det) return null;
    const out = [det[c]];
    if (d.adj) out.push(d.adj + SD.ADJEND[d.det === 'def' ? 'def' : 'mixed'][g][c]);
    out.push(d.num === 'pl' ? (c === 2 ? n.dpl : n.pl) : n.sg);
    return out;
  }
  const npText = (d, c) => { const w = npWords(d, c); return w ? w.join(' ') : null; };
  const personOf = (d) => (d.t === 'n' ? 3 : d.t === 'p' ? PRON_PERSON[d.p] : d.num === 'pl' ? 6 : 3);
  G.npWords = npWords;
  const nounOf = (d) => (d.t === 'np' ? SD.noun.get(d.n) : null);
  /** Darf diese Nominalgruppe die Rolle r (S, D, A) im Satzrahmen fr haben? Subjekt: nur, wer die Tätigkeit des Rahmens ausführen kann (Personen, bei manchen
      Rahmen Tiere oder Dinge). Dativobjekt: Lebewesen. Akkusativobjekt: alles – so zählt jede Lesart, die ein Kind sinnvoll finden könnte, auch wenn der
      Rahmen sie nicht erzeugen würde („Das Mädchen besucht die Freundin“ ist mit vertauschten Rollen genauso sinnvoll). */
  function canBe(fr, d, r) {
    if (r === 'S') {
      const cls = fr.s.filter((x) => x.length === 1);
      const leute = cls.includes('P') || fr.s.some((x) => SD.noun.has(x) && SD.noun.get(x).cls === 'P'); // was ein Kellner tut, könnte jeder Mensch tun
      if (d.t !== 'np') return leute;
      const n = SD.noun.get(d.n);
      if (n.cls === 'P' && leute) return true;
      // Tiere zählen bei jedem Verb als mögliches Subjekt („Eine Katze sucht Tom“ lässt sich auch mit der Katze als Subjekt lesen)
      return cls.includes(n.cls) || fr.s.includes(n.sg) || n.cls === 'T';
    }
    if (r === 'D') return d.t !== 'np' || SD.noun.get(d.n).cls !== 'D';
    return true;
  }
  /** Wie viele Zuordnungen von Rollen (S, D, A) zu den Nominalgruppen ergeben nach Form, Fall, Zahl und Sinn einen möglichen Satz? */
  function readings(spec, person, nps) {
    const fr = FR[spec.f];
    const roles = nps.map((x) => x.r);
    const perms = [];
    const rec = (i, used, cur) => { if (i === nps.length) { perms.push(cur.slice()); return; } roles.forEach((r, j) => { if (!used.has(j)) { used.add(j); cur.push(r); rec(i + 1, used, cur); cur.pop(); used.delete(j); } }); };
    rec(0, new Set(), []);
    const CI = { S: 0, A: 1, D: 2 };
    let n = 0;
    // Das gebeugte Verb passt zu jeder Person, deren Form gleich lautet (er schickt / ihr schickt); Pronomen können gleich klingen (sie, ihr)
    const fin = pForms(spec, person).fin;
    const okP = [1, 2, 3, 4, 5, 6].filter((q) => { const f = pForms(spec, q); return f.fin && f.fin === fin; });
    const alts = (d) => (d.t === 'p' ? Object.keys(PRON).map((k) => ({ t: 'p', p: k })) : [d]);
    perms.forEach((pm) => {
      const ok = nps.every((x, i) => {
        const r = pm[i];
        return alts(x.d).some((d2) => {
          const t = npText(d2, CI[r]);
          if (t === null || t !== x.text) return false;
          if (!canBe(fr, d2, r)) return false;
          if (r === 'S' && !okP.includes(personOf(d2))) return false;
          return true;
        });
      });
      if (ok) n++;
    });
    return n;
  }

  /* ======================= Satz ======================= */
  /* Grundordnung im Mittelfeld: Subjekt, Zeit, Ort, Dativ, Akkusativ. Die Ortsangabe steht VOR den Objekten: Hinter einem Nomen („den Hund im Garten“)
     könnte man sie als Zusatz zum Nomen lesen, dann wären es weniger Satzglieder. */
  const ORDER = ['S', 'Z', 'O', 'D', 'A'];
  function pForms(spec, person) {
    const fr = FR[spec.f];
    const v = verb(fr.inf);
    if (spec.pk === 'pres') return { fin: v.pr[person - 1], end: v.pre || '' };
    if (spec.pk === 'perf') return { fin: (v.aux === 's' ? SEIN : HABEN).pr[person - 1], end: v.pii };
    if (spec.pk === 'modal') return { fin: SD.MODAL[spec.m][person - 1], end: v.inf };
    return { fin: WERDEN.pr[person - 1], end: v.inf };
  }
  /** Satz aus der Beschreibung: { f Rahmen, s, d, a, o, z, pk, m, first } → { tok: [{w, g, part?}], gl: {Rolle: [Wörter]}, person, text } */
  function sentence(spec, firstOverride) {
    const fr = FR[spec.f];
    const first = firstOverride || spec.first || 'S';
    const person = personOf(spec.s);
    const gl = { S: npWords(spec.s, 0) };
    if (spec.z) gl.Z = spec.z.split(' ');
    if (spec.d) gl.D = npWords(spec.d, 2);
    if (spec.a) gl.A = npWords(spec.a, 1);
    if (spec.o) gl.O = spec.o.split(' ');
    if (Object.keys(gl).some((k) => !gl[k])) return null;
    const P = pForms(spec, person);
    if (!P.fin) return null;
    const tok = [];
    const push = (id, ws) => ws.forEach((w) => tok.push({ w, g: id }));
    if (!gl[first]) return null;
    push(first, gl[first]);
    tok.push({ w: P.fin, g: 'P', part: 'fin' });
    let rest = ORDER.filter((k) => gl[k] && k !== first);
    // Pronomen als Objekt (mir, ihn …) steht im Mittelfeld vor einem Nomen- oder Namen-Subjekt: „Das Buch hat mir die Tante gegeben“
    if (first !== 'S' && spec.s.t !== 'p') {
      const pr = rest.filter((k) => (k === 'D' || k === 'A') && spec[k.toLowerCase()].t === 'p');
      rest = pr.concat(rest.filter((k) => !pr.includes(k)));
    }
    rest.forEach((k) => push(k, gl[k]));
    if (P.end) tok.push({ w: P.end, g: 'P', part: 'end' });
    // Eine Orts- oder mehrteilige Zeitangabe direkt hinter einem Nomen-Satzglied könnte man als Zusatz zum Nomen lesen („der Junge im Garten“): kein solcher Satz
    const seq = [first].concat(rest);
    for (let i = 2; i < seq.length; i++) { // seq[0] steht vor dem Verb, davor/danach grenzt nichts an
      const k = seq[i], prev = seq[i - 1];
      if (!(k === 'O' || (k === 'Z' && gl.Z.length > 1))) continue;
      const d = prev === 'S' ? spec.s : prev === 'D' ? spec.d : prev === 'A' ? spec.a : null;
      if (d && d.t === 'np') return null;
    }
    return { tok, gl, person, fin: P.fin, end: P.end, text: render(tok, '.'), fr };
  }
  /** Satz als Text: erstes Wort groß, Schlusszeichen */
  function render(tok, sign) {
    const w = tok.map((t) => t.w);
    if (w.length) w[0] = cap1(w[0]);
    return w.join(' ') + (sign || '');
  }
  G.sentence = sentence;
  G.render = render;

  /** Jeder Satz muss nach Form, Zahl und Sinn genau eine Rollenverteilung zulassen (auch mit dem Subjekt vorn: „Emma ruft die Freundin“ wäre es nicht) */
  function firstOK(spec, first) {
    if (!sentence(spec, first)) return false; // z. B. Ortsangabe direkt hinter einem Nomen
    if (first === 'O' && !spec.o) return false;
    if (first === 'Z' && !spec.z) return false;
    if (first !== 'S' && first !== 'O' && first !== 'Z' && first !== 'D' && first !== 'A') return false;
    if ((first === 'D' || first === 'A') && !spec[first.toLowerCase()]) return false;
    const person = personOf(spec.s);
    const text = (d, c) => npText(d, c);
    const nps = [];
    const add = (r, d, c) => nps.push({ r, d, text: text(d, c) });
    // Oberflächenreihenfolge: vorangestelltes Objekt, (Verb), Subjekt, dann Dativ, Akkusativ
    if (first === 'A') add('A', spec.a, 1); else if (first === 'D') add('D', spec.d, 2);
    add('S', spec.s, 0);
    if (spec.d && first !== 'D') add('D', spec.d, 2);
    if (spec.a && first !== 'A') add('A', spec.a, 1);
    return readings(spec, person, nps) === 1;
  }
  G.firstOK = firstOK;

  /* ======================= Beschreibung zufällig wählen ======================= */
  /** Begleiter: Verwandte immer mit „mein/dein“ (mein Bruder), eigene Sachen manchmal, Dinge als Subjekt nur mit „der/die/das“ */
  function detOf(n, role, pl, du) {
    const eigen = du ? 'dein' : role === 'S' && chance(0.15) ? 'dein' : 'mein';
    if (SD.FAMILIE.includes(n.sg)) return eigen;
    if (SD.uncount(n) || SD.NUR_DEF.includes(n.sg) || (role === 'S' && n.cls === 'D')) return 'def';
    const k = wpick({ def: 6, indef: pl ? 0 : role === 'S' ? 2 : 3, eigen: SD.EIGEN.includes(n.sg) ? 1.5 : 0 });
    return k === 'eigen' ? eigen : k;
  }
  function npDesc(n, P, role, du) {
    const pl = !SD.uncount(n) && !SD.NUR_SG.includes(n.sg) && chance(P.pl || 0);
    const d = { t: 'np', n: n.sg, num: pl ? 'pl' : 'sg', det: detOf(n, role, pl, du), adj: '' };
    if (SD.ADJ[n.sg] && chance(P.adj || 0)) d.adj = pick(SD.ADJ[n.sg]);
    return d;
  }
  const allP = (list) => list.every((x) => SD.noun.get(x).cls === 'P');
  // „gibt … zu Hause zurück“ ist in Ordnung, „macht … zu Hause zu“ nicht: das „zu“ der Vorsilbe verwirrt
  const ortChoices = (fr) => (verb(fr.inf).pre === 'zu' ? fr.wo.filter((t) => t !== 'zu Hause') : fr.wo);
  const zeitOK = new Map(SD.ZEIT);
  const zeitChoices = (fr, pk) => (SD.WANN[fr.wann] || []).filter((t) => zeitOK.get(t).includes(pk === 'perf' ? 'f' : pk === 'fut' ? 'u' : 'p'));

  /** Eine Satzbeschreibung nach Stufenprofil P erzeugen. P: { kinds, pk, sep, adv: [o, z], first, adj, pl, sk, pronS, nameObj, pronObj, maxw, want } */
  /** „in der Küche meiner Tante“, „nach dem Spiel der Trainerin“, „in den Ferien am See“: auch als EIN Satzglied lesbar (Genitiv oder Zusatz zum Nomen) */
  const GENITIV_NAHE = /^(in den Ferien|in der Pause|nach|vor)/;
  function alsZusatz(spec) {
    const wem = spec.d && spec.d.t === 'np' && spec.d.num === 'sg' && SD.noun.get(spec.d.n).gen === 'f';
    return !!((wem && ((spec.o && / /.test(spec.o) && spec.o !== 'zu Hause') || (spec.z && !spec.o && GENITIV_NAHE.test(spec.z)))) || (spec.o && spec.z === 'in den Ferien'));
  }
  function genSpec(P) {
    for (let tries = 0; tries < 400; tries++) {
      const want = P.want || {};
      const pool = FR.map((fr, i) => ({ fr, i })).filter(({ fr }) => {
        const k = frameKind(fr);
        if (fr.alt || !(P.kinds[k] > 0)) return false;
        const v = verb(fr.inf);
        if (v.pre && !(P.sep > 0)) return false;
        if (want.A && !fr.a.length) return false;
        if (want.D && !fr.d.length) return false;
        if (want.O && !fr.wo.length) return false;
        if (want.Z && !fr.wann) return false;
        return true;
      });
      if (!pool.length) throw new Error('kein Satzrahmen');
      const { fr, i } = pick(pool);
      const v = verb(fr.inf);
      if (v.pre && chance(1 - P.sep)) continue;
      const pks = {};
      Object.keys(P.pk).forEach((k) => { if (P.pk[k] > 0 && pkOK(fr, k)) pks[k] = P.pk[k]; });
      if (!Object.keys(pks).length) continue;
      const pk = wpick(pks);
      const spec = { f: i, s: null, d: null, a: null, o: null, z: null, pk, m: pk === 'modal' ? pick(Object.keys(SD.MODAL)) : '', first: 'S' };
      // Subjekt
      const sk = fr.s.includes('P') ? wpick(P.sk) : 'np';
      if (sk === 'name') spec.s = { t: 'n', n: pick(SD.NAMES) };
      else if (sk === 'pron') spec.s = { t: 'p', p: pick(P.pronS || ['er', 'sie1']) };
      else spec.s = npDesc(SD.noun.get(pick(fr.wer)), P, 'S');
      const du = spec.s.t === 'p' && spec.s.p === 'du';
      const person = personOf(spec.s);
      // Dativ- und Akkusativobjekt
      let pronObj = false;
      const mkObj = (list, c) => {
        if (allP(list) && chance(P.nameObj || 0)) return { t: 'n', n: pick(SD.NAMES) };
        if (allP(list) && chance(P.pronObj || 0)) {
          const ok = ['ich', 'du', 'er'].filter((p) => !(spec.s.t === 'p' && spec.s.p === p));
          pronObj = true;
          return { t: 'p', p: pick(ok) };
        }
        return npDesc(SD.noun.get(pick(list)), P, c, du);
      };
      if (fr.d.length) spec.d = mkObj(fr.d, 'D');
      if (fr.a.length) spec.a = mkObj(fr.a, 'A');
      if (spec.d && spec.d.t === 'p' && spec.a && spec.a.t === 'p') continue;
      // dasselbe Nomen nicht in zwei Rollen („Der Vater antwortet dem Vater“)
      if (spec.s.t === 'np' && [spec.d, spec.a].some((x) => x && x.t === 'np' && x.n === spec.s.n)) continue;
      // Orts- und Zeitangabe (nie bei Pronomen als Objekt: Stellung im Mittelfeld)
      if (!pronObj) {
        const ors = ortChoices(fr);
        const zs = zeitChoices(fr, pk);
        const pO = (want.O ? 1 : P.adv[0]), pZ = (want.Z ? 1 : P.adv[1]);
        if (ors.length && chance(pO)) spec.o = pick(ors);
        if (zs.length && chance(pZ)) spec.z = pick(zs);
        if (P.advMax === 1 && spec.o && spec.z) { if (chance(0.5)) spec.o = null; else spec.z = null; }
        if (want.O && !spec.o) continue;
        if (want.Z && !spec.z) continue;
      } else if (want.O || want.Z) continue;
      if (want.A && !spec.a) continue;
      if (want.D && !spec.d) continue;
      if (alsZusatz(spec)) continue;
      // Form des Prädikats vorhanden?
      const sen0 = sentence(spec);
      if (!sen0) continue;
      // zweiteiliges Prädikat: bei „Satzklammer-Aufgaben“ muss mindestens ein Satzglied dazwischen stehen
      if (P.needGap && sen0.end) { /* geprüft unten nach Umstellung */ }
      // vorn stehendes Satzglied
      const firsts = {};
      Object.keys(P.first).forEach((k) => { if (P.first[k] > 0 && firstOK(spec, k)) firsts[k] = P.first[k]; });
      if (!Object.keys(firsts).length) continue;
      spec.first = wpick(firsts);
      const sen = sentence(spec);
      if (!sen) continue;
      if (sen.tok.length > P.maxw) continue;
      if (P.minw && sen.tok.length < P.minw) continue;
      if (P.needGap) {
        const fi = sen.tok.findIndex((t) => t.part === 'fin'), ei = sen.tok.findIndex((t) => t.part === 'end');
        if (ei >= 0 && ei - fi < 2) continue;
      }
      if (P.needEnd && !sen.end) continue;
      if (P.noEnd && sen.end) continue;
      return spec;
    }
    throw new Error('Satz: nichts gefunden');
  }
  G.genSpec = genSpec;

  /* ======================= Merkmale (Schwierigkeitsmaß) ======================= */
  function features(spec, sen) {
    const nw = sen.tok.length;
    const gl = Object.keys(sen.gl).length + 1;
    const adjn = [spec.s, spec.d, spec.a].filter((d) => d && d.t === 'np' && (d.adj || d.num === 'pl')).length;
    const fr = FR[spec.f];
    return {
      nw, ng: gl, two: sen.end ? 1 : 0, sep: verb(fr.inf).pre ? 1 : 0, inv: (spec.first === 'S' ? 0 : spec.first === 'O' || spec.first === 'Z' ? 1 : 1.8), npx: adjn,
      obj: (spec.d ? 1 : 0) + (spec.a ? 1 : 0), pron: [spec.s, spec.d, spec.a].filter((d) => d && d.t === 'p').length,
    };
  }
  const baseMetric = (f) => 0.3 * f.nw + 0.45 * f.ng + 0.9 * f.two + 0.5 * f.sep + 0.8 * f.inv + 0.25 * f.npx + 0.3 * f.obj + 0.15 * f.pron;

  /* ======================= Fragen ======================= */
  const FW = { S: 'Wer oder was', D: 'Wem', A: 'Wen oder was', O: 'Wo', Z: 'Wann', P: 'Was tut' };
  const FWQ = { S: 'Wer oder was?', D: 'Wem?', A: 'Wen oder was?', O: 'Wo?', Z: 'Wann?', P: 'Was tut …?' };
  /** Frage nach dem Satzglied id (S, D, A, O, Z, P): Fragewort, gebeugtes Verb, übrige Satzglieder in Grundordnung, Satzklammer-Ende */
  function question(spec, id, natural) {
    const sen = sentence(spec, 'S');
    if (!sen) return null;
    if (id === 'P') {
      const tun = TUN[sen.person - 1];
      return { text: `Was ${tun} ${npText(spec.s, 0)}?`, fw: 'Was ' + tun };
    }
    if (!sen.gl[id]) return null;
    let fw = FW[id];
    if (natural && (id === 'S' || id === 'A')) {
      const d = id === 'S' ? spec.s : spec.a;
      const n = d.t === 'np' ? SD.noun.get(d.n) : null;
      fw = !n || n.cls !== 'D' ? (id === 'S' ? 'Wer' : 'Wen') : 'Was';
    }
    const w = [fw];
    // „Wer …?“ verlangt die 3. Person Einzahl, auch wenn die Antwort in der Mehrzahl steht („Wer singt? – Die Kinder.“)
    if (id === 'S') { w.push(pForms(spec, 3).fin); } else { w.push(sen.fin); w.push(...sen.gl.S.map((x) => x)); }
    ORDER.filter((k) => k !== 'S' && k !== id && sen.gl[k]).forEach((k) => w.push(...sen.gl[k]));
    if (sen.end) w.push(sen.end);
    return { text: w.join(' ') + '?', fw };
  }
  G.question = question;

  /* ======================= Texte ======================= */
  const ROLE_LABEL = {
    S: 'Subjekt', P: 'Prädikat', D: 'Dativobjekt (Wem?)', A: 'Akkusativobjekt (Wen oder was?)', O: 'Ortsangabe (Wo?)', Z: 'Zeitangabe (Wann?)',
  };
  const ROLE_PLAIN = { S: 'das Subjekt', P: 'das Prädikat', D: 'das Dativobjekt', A: 'das Akkusativobjekt', O: 'die Ortsangabe', Z: 'die Zeitangabe' };
  const ROLE_DAT = { S: 'dem Subjekt', P: 'dem Prädikat', D: 'dem Dativobjekt', A: 'dem Akkusativobjekt', O: 'der Ortsangabe', Z: 'der Zeitangabe' };
  G.ROLE_LABEL = ROLE_LABEL;
  const RULE = {
    S: (t) => `Das Subjekt (Satzgegenstand) antwortet auf „Wer oder was …?“ – hier: ${t}.`,
    P: (t) => `Das Prädikat (Satzaussage) sagt, was jemand tut oder was geschieht – hier: ${t}. Hat es zwei Teile, gehören beide zum Prädikat.`,
    D: (t) => `Das Dativobjekt (Wem-Ergänzung, 3. Fall) antwortet auf „Wem …?“ – hier: ${t}.`,
    A: (t) => `Das Akkusativobjekt (Wen-oder-was-Ergänzung, 4. Fall) antwortet auf „Wen oder was …?“ – hier: ${t}.`,
    O: (t) => `Die Ortsangabe antwortet auf „Wo …?“ – hier: ${t}.`,
    Z: (t) => `Die Zeitangabe antwortet auf „Wann …?“ – hier: ${t}.`,
  };
  const roleText = (sen, id) => (id === 'P' ? (sen.end ? `${sen.fin} … ${sen.end}` : sen.fin) : sen.gl[id].join(' '));
  const TIPF = {
    S: 'Stelle die Frage „Wer oder was?“ zusammen mit dem Prädikat. Das Satzglied, das die Antwort gibt, ist das Subjekt.',
    P: 'Das Prädikat sagt, was jemand tut oder was geschieht. Es steht im Aussagesatz an zweiter Stelle. Manchmal hat es noch einen zweiten Teil am Satzende.',
    D: 'Stelle die Frage „Wem?“ mit dem Prädikat. Die Antwort ist das Dativobjekt.',
    A: 'Stelle die Frage „Wen oder was?“ mit dem Prädikat. Die Antwort ist das Akkusativobjekt.',
    O: 'Frage „Wo?“: Die Ortsangabe sagt, an welchem Ort etwas geschieht.',
    Z: 'Frage „Wann?“: Die Zeitangabe sagt, wann etwas geschieht.',
  };
  const NAME_OF = { S: 'Subjekt', P: 'Prädikat', D: 'Dativobjekt', A: 'Akkusativobjekt', O: 'Ortsangabe', Z: 'Zeitangabe' };

  /* ======================= Aufgabenarten ======================= */
  const SKILLS = [];
  const def = (s) => { SKILLS.push(s); return s; };
  const nonP = (sen) => ORDER.filter((k) => sen.gl[k]);
  const idxOf = (tok, id) => tok.map((t, i) => (t.g === id ? i : -1)).filter((i) => i >= 0);
  const base = (skill, lv, k, ui, p, sen) => ({ skill, lv, k, ui, p, tok: sen ? J(sen.tok) : [], full: sen ? sen.text : '' });

  /* ---------- tap: ein Satzglied antippen (Blöcke oder einzelne Wörter) ---------- */
  function makeTap(skill, lv, p) {
    const spec = p.sp, sen = sentence(spec);
    const id = p.role;
    const t = base(skill, lv, 'tap', p.ui, p, sen);
    const nm = ROLE_PLAIN[id];
    t.target = id;
    if (p.ui === 'blocks') { t.q = `Tippe ${nm} an.`; t.a = id; t.opts = nonP(sen).concat(['P']); } else { t.q = `Tippe alle Wörter an, die zu ${ROLE_DAT[id]} gehören.`; t.a = idxOf(sen.tok, id); t.opts = sen.tok.map((x) => x.w); }
    const qq = question(spec, id);
    t.tip = id === 'P' ? TIPF.P : `${TIPF[id]}${qq ? ` Zum Beispiel: „${qq.text}“` : ''}`;
    t.rule = RULE[id](roleText(sen, id));
    t.m = features(spec, sen);
    t.m.ui = p.ui === 'words' ? 1 : 0; t.m.no = 0; t.m.extra = p.extra || 0;
    return t;
  }
  /** Verben, bei denen „Was tut …?“ keinen Sinn ergibt (das Subjekt ist ein Ding, das nichts „tut“) */
  const PQ_BAD = new Set(['gehören', 'gefallen']);
  function planTap(prof, roleChoices, lv, ui, opts) {
    for (let i = 0; i < 60; i++) {
      const role = wpick(roleChoices);
      const P = Object.assign({}, prof, { want: Object.assign({}, prof.want || {}) });
      if (role === 'D') P.want.D = true;
      if (role === 'A') P.want.A = true;
      if (role === 'O') P.want.O = true;
      if (role === 'Z') P.want.Z = true;
      const sp = genSpec(P);
      if (role === 'P' && opts && opts.askP && PQ_BAD.has(FR[sp.f].inf)) continue;
      return { lv, sp, role, ui: ui || prof.ui };
    }
    throw new Error('tap');
  }

  /* ---------- art: markiertes Satzglied benennen / Fragewort wählen ---------- */
  function makeArt(skill, lv, p) {
    const spec = p.sp, sen = sentence(spec);
    const id = p.role;
    const t = base(skill, lv, p.k, 'pick', p, sen);
    t.mark = idxOf(sen.tok, id);
    t.opts = p.opts.slice();
    if (p.k === 'art') {
      t.q = 'Welches Satzglied ist markiert?';
      t.a = ROLE_LABEL[id];
      t.opts = p.opts.map((r) => ROLE_LABEL[r]);
      t.tip = id === 'P' ? TIPF.P : `Stelle zu jeder Antwort die passende Frage: Wer oder was? – Subjekt, Wem? – Dativobjekt, Wen oder was? – Akkusativobjekt, Wo? – Ortsangabe, Wann? – Zeitangabe. Welche Frage führt zum markierten Satzglied?`;
    } else { // fw: Fragewort wählen
      t.q = 'Mit welcher Frage findest du das markierte Satzglied?';
      t.a = FWQ[id];
      t.opts = p.opts.map((r) => FWQ[r]);
      t.tip = 'Probiere die Fragen nacheinander mit dem Prädikat aus. Nur eine Frage führt auf das markierte Satzglied (nicht auf eines der anderen Satzglieder).';
    }
    t.target = id;
    t.rule = RULE[id](roleText(sen, id));
    t.m = features(spec, sen);
    t.m.ui = 0.5; t.m.no = p.opts.length; t.m.extra = p.extra || 0;
    return t;
  }
  function planArt(prof, roleChoices, optSets, lv, k) {
    for (let i = 0; i < 80; i++) {
      const role = wpick(roleChoices);
      const P = Object.assign({}, prof, { want: Object.assign({}, prof.want || {}) });
      if (role === 'D') P.want.D = true;
      if (role === 'A') P.want.A = true;
      if (role === 'O') P.want.O = true;
      if (role === 'Z') P.want.Z = true;
      const sp = genSpec(P);
      if (role === 'P' && FR[sp.f] && (FR[sp.f].inf === 'gehören' || FR[sp.f].inf === 'gefallen') && k === 'fw') continue;
      const pool = optSets.filter((o) => o.includes(role));
      if (!pool.length) continue;
      const opts = shuffle(pick(pool).slice());
      return { lv, sp, role, k, opts };
    }
    throw new Error('art');
  }

  /* ---------- ant: Frage lesen, Antwort antippen ---------- */
  function makeAnt(skill, lv, p) {
    const spec = p.sp, sen = sentence(spec);
    const id = p.role;
    const qq = question(spec, id);
    const t = base(skill, lv, 'ant', p.ui, p, sen);
    t.question = qq.text;
    t.q = `Frage: ${qq.text}`;
    t.q2 = p.ui === 'blocks' ? 'Tippe die Antwort im Satz an.' : 'Tippe alle Wörter der Antwort an.';
    t.target = id;
    if (p.ui === 'blocks') { t.a = id; t.opts = nonP(sen).concat(['P']); } else { t.a = idxOf(sen.tok, id); t.opts = sen.tok.map((x) => x.w); }
    t.tip = id === 'P' ? 'Die Frage „Was tut …?“ fragt nach dem Prädikat. Es sagt, was jemand tut. Hat es zwei Teile, gehören beide dazu.' : `Die Frage „${FWQ[id]}“ fragt nach einem Satzglied. Setze deine Antwort an die Stelle des Fragewortes: Ergibt das einen sinnvollen Satz?`;
    t.rule = RULE[id](roleText(sen, id));
    t.m = features(spec, sen);
    t.m.ui = p.ui === 'words' ? 1 : 0; t.m.no = 0; t.m.extra = 0.5;
    return t;
  }

  /* ---------- Satzglieder als Blöcke: Hilfen für Umstellprobe ---------- */
  const blockText = (tok, id) => tok.filter((t) => t.g === id).map((t) => t.w).join(' ');
  /** „Grobe“ Gültigkeit einer Umstellung: alle Satzglieder unzerrissen, Verb an zweiter Stelle, zweiter Prädikatsteil am Ende */
  function validTokens(tok, sen) {
    const runs = [];
    tok.forEach((t, i) => {
      const prev = runs[runs.length - 1];
      if (prev && prev.g === t.g && !(t.g === 'P') ) prev.ws.push(t.w); else runs.push({ g: t.g + (t.g === 'P' ? ':' + t.part : ''), ws: [t.w] });
    });
    const ids = runs.map((r) => r.g);
    if (new Set(ids).size !== ids.length) return false;
    const need = Object.keys(sen.gl).length + 1 + (sen.end ? 1 : 0);
    if (runs.length !== need) return false;
    if (ids[1] !== 'P:fin') return false;
    if (sen.end && ids[ids.length - 1] !== 'P:end') return false;
    return runs.every((r) => {
      const g = r.g.split(':')[0];
      if (g === 'P') return true;
      return r.ws.join(' ') === sen.gl[g].join(' ');
    });
  }
  G.validTokens = validTokens;
  const tokText = (tok) => render(tok, '.');
  /** gültige Umstellungen: ein anderes Satzglied steht vorn; Fälle bleiben eindeutig */
  function variantsOf(spec) {
    const out = [];
    ['O', 'Z', 'D', 'A', 'S'].forEach((f) => { if (f !== spec.first && firstOK(spec, f)) { const s2 = sentence(spec, f); if (s2) out.push({ first: f, sen: s2 }); } });
    return out;
  }
  G.variantsOf = variantsOf;
  /** falsche „Umstellungen“: Satzglied zerrissen, Verb nicht an zweiter Stelle, Wörter vertauscht */
  function breakers(sen) {
    const tok = sen.tok.map((t) => Object.assign({}, t));
    const out = [];
    const finI = tok.findIndex((t) => t.part === 'fin');
    // Verb an dritter Stelle: ersten Block und zweiten Block vor das Verb
    const blocks = [];
    tok.forEach((t, i) => { const p = blocks[blocks.length - 1]; if (p && p.g === t.g && t.g !== 'P') p.i.push(i); else blocks.push({ g: t.g, part: t.part, i: [i] }); });
    // 1. Verb nach hinten tauschen: [B1, V, B2, ...] → [B1, B2, V, ...]
    if (blocks.length >= 3 && blocks[1].g === 'P') {
      const nb = [blocks[0], blocks[2], blocks[1]].concat(blocks.slice(3));
      out.push({ kind: 'verb3', tok: nb.flatMap((b) => b.i.map((i) => tok[i])) });
    }
    // 2. Satzglied zerreißen: erstes Wort eines mehrteiligen Satzglieds nach vorn / letztes Wort hinter das Verb
    blocks.forEach((b, bi) => {
      if (b.g === 'P' || b.i.length < 2) return;
      const ws = b.i.map((i) => tok[i]);
      const rest = tok.filter((t, i) => !b.i.includes(i));
      if (bi === 0) { // am Satzanfang: letztes Wort hinter das Verb
        const last = ws[ws.length - 1];
        const head = ws.slice(0, -1);
        const fi = rest.findIndex((t) => t.part === 'fin');
        const nt = head.concat(rest.slice(0, fi + 1), [last], rest.slice(fi + 1));
        out.push({ kind: 'split', tok: nt });
      } else { // sonst: erstes Wort an den Satzanfang
        const first = ws[0];
        const tail = ws.slice(1);
        const pos = rest.length ? tok.indexOf(ws[0]) - 1 : 0;
        const nt = [first].concat(tok.slice(0, b.i[0]), tail, tok.slice(b.i[b.i.length - 1] + 1));
        out.push({ kind: 'split', tok: nt });
      }
    });
    // 3. zwei Wörter aus verschiedenen Satzgliedern vertauschen (nicht das Prädikat)
    for (let i = 0; i + 1 < tok.length; i++) {
      if (tok[i].g !== tok[i + 1].g && tok[i].g !== 'P' && tok[i + 1].g !== 'P' && (tok[i].w !== tok[i + 1].w)) {
        const nt = tok.slice(); const x = nt[i]; nt[i] = nt[i + 1]; nt[i + 1] = x;
        out.push({ kind: 'swap', tok: nt });
      }
    }
    return out.filter((o) => !validTokens(o.tok, sen));
  }

  /* ---------- wahl: richtig umgestellter Satz ---------- */
  function makeWahl(skill, lv, p) {
    const spec = p.sp, sen = sentence(spec, 'S');
    const t = base(skill, lv, 'wahl', 'pick', p, sen);
    const good = sentence(spec, p.first);
    t.q = 'Welcher Satz ist richtig umgestellt?';
    t.src = sen.text;
    t.a = good.text;
    t.opts = p.opts.slice();
    t.tip = 'Bei der Umstellprobe wandern Wörter, die zusammengehören, gemeinsam. Das Prädikat bleibt in einem Aussagesatz an zweiter Stelle. Prüfe: Bleiben alle Satzglieder zusammen?';
    t.rule = 'Satzglieder lassen sich als Ganzes verschieben, das Verb bleibt an zweiter Stelle. Richtig: „' + good.text + '“';
    t.m = features(Object.assign({}, spec, { first: p.first }), good);
    t.m.ui = 0.5; t.m.no = p.opts.length; t.m.extra = 0.5;
    return t;
  }
  function planWahl(prof, lv, nOpts) {
    for (let i = 0; i < 80; i++) {
      const sp = genSpec(Object.assign({}, prof, { first: { S: 1 } }));
      sp.first = 'S';
      const sen = sentence(sp);
      const vs = variantsOf(sp);
      if (!vs.length) continue;
      const v = pick(vs);
      const br = breakers(sen);
      const brV = breakers(v.sen);
      const bad = br.concat(brV).filter((b) => b.tok.length === sen.tok.length);
      const texts = new Set([sen.text, v.sen.text]);
      const wrong = [];
      shuffle(bad).forEach((b) => { const x = tokText(b.tok); if (!texts.has(x) && wrong.length < nOpts - 1) { texts.add(x); wrong.push(x); } });
      if (wrong.length < nOpts - 1) continue;
      return { lv, sp, first: v.first, opts: shuffle([v.sen.text].concat(wrong)) };
    }
    throw new Error('wahl');
  }

  /* ---------- anz: Wie viele Satzglieder? ---------- */
  function makeAnz(skill, lv, p) {
    const spec = p.sp, sen = sentence(spec);
    const n = Object.keys(sen.gl).length + 1;
    const t = base(skill, lv, 'anz', 'pick', p, sen);
    t.q = 'Wie viele Satzglieder hat der Satz?';
    t.a = String(n);
    t.opts = p.opts.slice();
    t.tip = 'Mach die Umstellprobe: Was lässt sich nur gemeinsam verschieben, gehört zu einem Satzglied. Das Prädikat zählt als ein Satzglied, auch wenn es zwei Teile hat.';
    t.rule = `Der Satz hat ${n} Satzglieder: ` + ['S', 'P', 'Z', 'D', 'A', 'O'].filter((k) => k === 'P' || sen.gl[k]).map((k) => (k === 'P' ? roleText(sen, 'P') : sen.gl[k].join(' '))).join(' | ') + '.';
    t.m = features(spec, sen);
    t.m.ui = 0.5; t.m.no = p.opts.length; t.m.extra = 0.5;
    return t;
  }
  function planAnz(prof, lv) {
    const sp = genSpec(prof);
    const sen = sentence(sp);
    const n = Object.keys(sen.gl).length + 1;
    const cand = [n - 2, n - 1, n + 1, n + 2, n + 3].filter((x) => x >= 2 && x !== n);
    const nOpt = prof.nOpts || 4;
    const opts = shuffle([n].concat(shuffle(cand).slice(0, nOpt - 1))).sort((a, b) => a - b).map(String);
    return { lv, sp, opts };
  }

  /* ---------- vorn: Welche Wörter lassen sich zusammen verschieben? ---------- */
  function makeVorn(skill, lv, p) {
    const spec = p.sp, sen = sentence(spec, 'S');
    const t = base(skill, lv, 'vorn', 'pick', p, sen);
    t.q = 'Welche Wörter lassen sich zusammen an den Satzanfang stellen?';
    t.a = p.ans;
    t.opts = p.opts.slice();
    t.tip = 'Probiere es aus: Stelle die Wörter gemeinsam an den Anfang des Satzes. Klingt der Satz noch richtig? Dann bilden sie ein Satzglied.';
    t.rule = `„${p.ans}“ ist ein Satzglied: Die Wörter lassen sich nur gemeinsam verschieben (z. B. „${render(sentence(spec, p.first).tok, '.')}“).`;
    t.m = features(spec, sen);
    t.m.ui = 0.5; t.m.no = p.opts.length; t.m.extra = 1;
    return t;
  }
  function planVorn(prof, lv) {
    for (let i = 0; i < 100; i++) {
      const sp = genSpec(Object.assign({}, prof, { first: { S: 1 } }));
      const sen = sentence(sp, 'S');
      const cands = ORDER.filter((k) => k !== 'S' && sen.gl[k] && sen.gl[k].length >= 2 && ((k === 'O' || k === 'Z') ? !!sentence(sp, k) : firstOK(sp, k)));
      if (!cands.length) continue;
      const id = pick(cands);
      const ans = sen.gl[id].join(' ');
      // falsche Gruppen: zwei bis drei Wörter, die über eine Satzgliedgrenze reichen
      const frag = [];
      for (let a = 0; a < sen.tok.length; a++) for (let len = 2; len <= 3 && a + len <= sen.tok.length; len++) {
        const sl = sen.tok.slice(a, a + len);
        const gs = new Set(sl.map((x) => x.g));
        if (gs.size < 2) continue;
        // Mehrere ganze Satzglieder hintereinander (z. B. „den Fisch dort“) könnte man als ein Satzglied mit Zusatz lesen: nie anbieten
        const startsRun = a === 0 || sen.tok[a - 1].g !== sen.tok[a].g || sen.tok[a - 1].part !== sen.tok[a].part;
        const e = a + len;
        const endsRun = e === sen.tok.length || sen.tok[e].g !== sen.tok[e - 1].g || sen.tok[e].part !== sen.tok[e - 1].part;
        if (startsRun && endsRun) continue;
        const txt = sl.map((x) => x.w).join(' ');
        // keine Gruppe, die selbst ein ganzes Satzglied ist oder aus Teilen mit dem Prädikat besteht, die man nur zusammen verschiebt
        if (Object.keys(sen.gl).some((k) => sen.gl[k].join(' ') === txt)) continue;
        frag.push(txt);
      }
      const nOpt = prof.nOpts || 4;
      const wrong = shuffle(Array.from(new Set(frag))).filter((x) => x !== ans).slice(0, nOpt - 1);
      if (wrong.length < nOpt - 1) continue;
      return { lv, sp, ans, first: id, opts: shuffle([ans].concat(wrong)) };
    }
    throw new Error('vorn');
  }

  /* ---------- grenz: Wörter zu Satzgliedern verbinden ---------- */
  function joinsOf(sen) {
    const f = [];
    for (let i = 1; i < sen.tok.length; i++) f.push(sen.tok[i].g === sen.tok[i - 1].g && sen.tok[i].g !== 'P');
    return f;
  }
  G.joinsOf = joinsOf;
  function makeGrenz(skill, lv, p) {
    const spec = p.sp, sen = sentence(spec);
    const t = base(skill, lv, 'grenz', 'join', p, sen);
    t.q = sen.end ? 'Bilde die Satzglieder. Das Prädikat mit zwei Teilen bleibt in zwei Teilen.' : 'Bilde die Satzglieder: Verbinde Wörter, die zusammengehören.';
    t.a = joinsOf(sen);
    t.opts = sen.tok.map((x) => x.w);
    t.tip = 'Mach die Umstellprobe im Kopf: Welche Wörter wandern immer zusammen? Tippe auf ein Wort, um es mit dem Wort davor zu verbinden. Ein einzelnes Wort kann auch ein Satzglied sein.';
    t.rule = 'Satzglieder: ' + sen.tok.map((x, i) => (i && t.a[i - 1] ? ' ' : (i ? ' | ' : '')) + x.w).join('') + '.';
    t.m = features(spec, sen);
    t.m.ui = 1.3; t.m.no = 0; t.m.extra = 0.5;
    return t;
  }

  /* ---------- Prädikat: Teile, bilde ---------- */
  function makeTeile(skill, lv, p) {
    const spec = p.sp, sen = sentence(spec);
    const t = base(skill, lv, 'teile', 'pick', p, sen);
    t.q = 'Aus wie vielen Teilen besteht das Prädikat?';
    t.mark = [sen.tok.findIndex((x) => x.part === 'fin')]; // nur das Verb an zweiter Stelle ist markiert; ob noch ein Teil am Ende steht, soll das Kind finden
    t.opts = ['1 Teil', '2 Teile'];
    t.a = sen.end ? '2 Teile' : '1 Teil';
    t.tip = 'Suche das Verb an zweiter Stelle. Steht am Satzende noch ein Verbteil (Vorsilbe, Partizip oder Grundform), gehört es dazu: Dann hat das Prädikat zwei Teile.';
    t.rule = sen.end ? `Das Prädikat hat zwei Teile: ${sen.fin} … ${sen.end}.` : `Das Prädikat hat nur einen Teil: ${sen.fin}.`;
    t.m = features(spec, sen);
    t.m.ui = 0.5; t.m.no = 2; t.m.extra = 0;
    return t;
  }
  function makeBilde(skill, lv, p) {
    const spec = p.sp, sen = sentence(spec);
    const t = base(skill, lv, 'bilde', 'pick', p, sen);
    t.q = 'Welche Wörter bilden das Prädikat?';
    t.a = p.ans;
    t.opts = p.opts.slice();
    t.mark = [];
    t.tip = 'Das Prädikat steht an zweiter Stelle. Wenn ein zweiter Teil am Satzende steht, gehört er dazu. Wörter anderer Satzglieder gehören nicht zum Prädikat.';
    t.rule = `Das Prädikat besteht aus „${sen.fin}“ und „${sen.end}“: ${sen.fin} … ${sen.end}.`;
    t.m = features(spec, sen);
    t.m.ui = 0.5; t.m.no = p.opts.length; t.m.extra = 1;
    return t;
  }
  function planBilde(prof, lv) {
    for (let i = 0; i < 60; i++) {
      const sp = genSpec(Object.assign({}, prof, { needEnd: true, needGap: true }));
      const sen = sentence(sp);
      const mid = sen.tok.filter((t) => t.g !== 'P' && t.part === undefined);
      const nounish = sen.tok.filter((t) => t.g !== 'P' && t.g !== 'S');
      if (!nounish.length) continue;
      const ans = `${sen.fin} … ${sen.end}`;
      const w = pick(nounish).w;
      const opts = shuffle([ans, sen.fin, sen.end, `${sen.fin} … ${w}`]);
      if (new Set(opts).size !== 4) continue;
      return { lv, sp, ans, opts };
    }
    throw new Error('bilde');
  }

  /* ======================= Satzarten ======================= */
  const SATZART = { aussage: 'Aussagesatz', frage: 'Fragesatz', auff: 'Aufforderungssatz' };
  /** Aufforderungssatz aus Rahmen: Befehlsform (du), „bitte“ möglich, Objekte, Ort; Vorsilbe am Ende */
  function imperative(p) {
    const fr = FR[p.f];
    const v = verb(fr.inf);
    const w = [SD.IMP[fr.inf]];
    if (p.bitte) w.push('bitte');
    if (p.d) w.push(...npWords(p.d, 2));
    if (p.a) w.push(...npWords(p.a, 1));
    if (p.o) w.push(...p.o.split(' '));
    if (v.pre) w.push(v.pre);
    return w;
  }
  function planImp(ip) {
    const cand = FR.map((fr, f) => ({ fr, f })).filter(({ fr }) => !fr.alt && SD.IMP[fr.inf] && fr.s.includes('P') && (ip.sep > 0 || !verb(fr.inf).pre));
    const { fr, f } = pick(cand);
    const p = { f, bitte: chance(ip.bitte || 0), d: null, a: null, o: null };
    const obj = (list, r) => { const n = SD.noun.get(pick(list)); return { t: 'np', n: n.sg, num: 'sg', det: detOf(n, r, false, true), adj: '' }; };
    if (fr.d.length) p.d = obj(fr.d, 'D');
    if (fr.a.length) p.a = obj(fr.a, 'A');
    if (fr.wo.length && chance(ip.adv[0])) p.o = pick(ortChoices(fr));
    return p;
  }
  /** Satz einer Satzart: { type, tok: Wörter, text (ohne Zeichen), sign } */
  function artSentence(type, prof, ip) {
    if (type === 'auff') {
      const p = planImp(ip);
      return { type, p, words: imperative(p), sign: '!' };
    }
    for (let i = 0; i < 100; i++) {
      const sp = genSpec(Object.assign({}, prof, { first: { S: 1, Z: 1, O: 1 } }));
      if (sp.s.t === 'p' && (sp.s.p === 'du' || sp.s.p === 'ihr') && type === 'aussage') continue;
      if (type === 'aussage') { const s = sentence(sp); return { type, sp, words: s.tok.map((t) => t.w), sign: '.' }; }
      if (type === 'frageJN') { // Ja/Nein-Frage: Verb an erster Stelle (nie mit „ich“: „Zeichne ich …“ sähe aus wie die Befehlsform)
        if (sp.s.t === 'p' && sp.s.p === 'ich') continue;
        const s = sentence(sp, 'S');
        const tok = s.tok.slice();
        const fi = tok.findIndex((t) => t.part === 'fin');
        const re = [tok[fi]].concat(tok.slice(0, fi), tok.slice(fi + 1));
        if (sp.first === 'S') { /* Satz mit Subjekt vorn */ }
        return { type: 'frage', sub: 'jn', sp, words: re.map((t) => t.w), sign: '?' };
      }
      if (type === 'frageW') {
        const ids = Object.keys(sentence(sp, 'S').gl).filter((k) => k !== 'P');
        const id = pick(ids);
        const q = question(sp, id, true);
        if (!q) continue;
        return { type: 'frage', sub: 'w', sp, role: id, words: q.text.slice(0, -1).split(' ').map((w, i) => (i === 0 ? w[0].toLowerCase() + w.slice(1) : w)), sign: '?' };
      }
    }
    throw new Error('artSentence');
  }
  const asText = (s, withSign) => cap1(s.words.join(' ')) + (withSign ? s.sign : '');
  const typeName = (s) => SATZART[s.type];
  function makeArtZ(skill, lv, p) { // Satzzeichen oder Satzart
    const s = p.s;
    const t = { skill, lv, k: p.k, ui: 'pick', p, tok: [], full: asText(s, p.k === 'art' ? p.sign : false) };
    if (p.k === 'zeichen') {
      t.q = 'Welches Satzzeichen steht am Ende?';
      t.sentence = asText(s, false);
      t.a = s.sign;
      t.opts = p.opts.slice();
      t.tip = 'Sprich den Satz laut, so wie du ihn sagen würdest. Sagst du etwas, fragst du etwas oder forderst du jemanden auf? Daran erkennst du das Satzzeichen am Ende.';
      t.rule = s.type === 'frage' ? 'Ein Fragesatz endet mit einem Fragezeichen (?).' : s.type === 'auff' ? 'Ein Aufforderungssatz endet meist mit einem Ausrufezeichen (!).' : 'Ein Aussagesatz endet mit einem Punkt (.).';
    } else if (p.k === 'art') {
      t.q = 'Welche Satzart ist das?';
      t.sentence = asText(s, p.sign);
      t.a = typeName(s);
      t.opts = Object.keys(SATZART).map((k) => SATZART[k]);
      t.tip = 'Aussagesatz: Das Verb steht an zweiter Stelle. Fragesatz: Er beginnt mit einem Fragewort (Wer, Wo, Wann …) oder dem Verb. Aufforderungssatz: Er beginnt mit der Befehlsform (z. B. „Hol …“).';
      t.rule = s.type === 'frage' ? 'Das ist ein Fragesatz: Er fragt nach etwas.' : s.type === 'auff' ? 'Das ist ein Aufforderungssatz: Er fordert jemanden auf, etwas zu tun.' : 'Das ist ein Aussagesatz: Er sagt etwas aus.';
    } else { // welcher: Satz auswählen
      t.q = `Welcher Satz ist ein ${SATZART[p.want === 'frageJN' ? 'frage' : p.want]}?`;
      t.opts = p.opts.slice();
      t.a = p.opts[p.ai];
      t.full = t.opts.join(' | ');
      t.tip = 'Aussagesatz: Das Verb steht an zweiter Stelle. Fragesatz: Er beginnt mit einem Fragewort oder dem Verb. Aufforderungssatz: Er beginnt mit der Befehlsform (z. B. „Hol …“).';
      t.rule = `„${t.a}${p.sign}“ ist ein ${SATZART[p.want === 'frageJN' ? 'frage' : p.want]}.`;
    }
    t.m = { nw: s.words.length, ng: 3, two: 0, sep: 0, inv: 0, npx: 0, obj: 0, pron: 0, ui: 0.5, no: t.opts.length, extra: p.extra || 0 };
    return t;
  }

  /* ---------- ab Stufe 5: umformen, Satzart und Absicht, höflich bitten, Satzzeichen in einem kurzen Text (Listen in satz-daten.js) ---------- */
  const ZIEL = { frage: 'einen Fragesatz ohne Fragewort', auff: 'einen Aufforderungssatz', aussage: 'einen Aussagesatz' };
  const zaehl = (s) => s.split(' ').length;
  /** Wahlmöglichkeiten einer Aufgabe aus den Listen: die richtige und die falschen (p.o = Reihenfolge) */
  const LISTE = {
    umform: (p) => { const [, , r, f] = SD.UMFORM[p.i]; return [r].concat(f); },
    bitte: (p) => { const [, r, f] = SD.BITTE[p.i]; return [r].concat(f); },
    zweck: (p) => { const z = SD.ZWECK[p.i][0]; return [z].concat(Object.keys(SD.ZWECK_NAME).filter((k) => k !== z)).map((k) => SD.ZWECK_NAME[k]); },
    ztext: (p) => [SD.ZEICHENTEXT[p.i].map((x) => x[1]).join(' ')].concat(p.f),
  };
  function makeListe(skill, lv, k, p) {
    const all = LISTE[k](p);
    const t = { skill, lv, k, ui: 'pick', p, tok: [], a: all[0], opts: p.o.map((i) => all[i]) };
    let n;
    if (k === 'umform') {
      const [ziel, src, r] = SD.UMFORM[p.i];
      t.src = src; t.full = src; n = zaehl(src);
      t.q = `Mache daraus ${ZIEL[ziel]}. Sonst bleibt alles gleich.`;
      t.tip = ziel === 'auff' ? 'Der Aufforderungssatz beginnt mit der Befehlsform des Verbs, „du“ und „ihr“ fallen weg. Bei manchen Verben ändert sich dabei der Vokal. Prüfe auch das Satzzeichen.'
        : `Achte auf die Stelle des gebeugten Verbs und auf das Satzzeichen. ${ziel === 'frage' ? 'Kein Wort kommt dazu.' : 'Im Aussagesatz steht das Verb an zweiter Stelle.'} Auch die Zeitform bleibt gleich.`;
      t.rule = ziel === 'auff' ? `Aufforderungssatz: Die Befehlsform steht vorn: „${r}“` : ziel === 'frage' ? `Fragesatz ohne Fragewort: Das Verb steht an erster Stelle: „${r}“` : `Aussagesatz: Das Verb steht an zweiter Stelle, am Ende ein Punkt: „${r}“`;
    } else if (k === 'zweck') {
      const [z, s] = SD.ZWECK[p.i];
      t.sentence = s; t.full = s; n = zaehl(s);
      t.q = 'Welche Satzart ist das, und was soll der Satz bewirken?';
      t.tip = 'Prüfe zwei Dinge getrennt: Steht das Verb wie in einer Frage, und welches Zeichen steht am Ende? Und was erwartet der Sprecher: eine Antwort, dass jemand etwas tut, oder nur, dass man zuhört?';
      t.rule = z === 'b' ? 'Der Form nach ist es ein Fragesatz, gemeint ist aber eine Bitte: Der andere soll etwas tun, nicht nur „ja“ sagen.' : z === 'w' ? 'Ein echter Fragesatz: Der Sprecher möchte eine Antwort hören.'
        : z === 'f' ? 'Ein Aufforderungssatz: Er beginnt mit der Befehlsform. Auch mit „bitte“ bleibt es ein Aufforderungssatz.' : 'Ein Aussagesatz: Er teilt etwas mit, das Verb steht an zweiter Stelle.';
    } else if (k === 'bitte') {
      const [bef, r] = SD.BITTE[p.i];
      t.src = bef; t.full = bef; n = zaehl(r);
      t.q = 'Welche Frage bittet höflich um dasselbe?';
      t.tip = 'Lies genau: Was soll der andere tun? Die höfliche Frage muss dasselbe Ziel haben, nur freundlicher gesagt.';
      t.rule = `Höflich wird es mit einer Frage, mit „könntest“, „würdest“ oder „dürfte“ und mit „bitte“: „${r}“`;
    } else {
      const saetze = SD.ZEICHENTEXT[p.i];
      t.sentence = saetze.map((x, i) => `${x[0]} (${i + 1})`).join(' '); t.full = t.sentence; n = zaehl(t.sentence) - saetze.length;
      t.speak = 'Welche Satzzeichen fehlen der Reihe nach? ' + saetze.map((x) => x[0]).join(', ');
      t.q = 'Welche Satzzeichen fehlen der Reihe nach?';
      t.tip = 'Nimm dir jeden Satz einzeln vor. Ein Fragewort oder das Verb am Anfang mit „du“ oder „ihr“ danach zeigt eine Frage, die Befehlsform am Anfang eine Aufforderung.';
      t.rule = saetze.map((x) => x[0] + x[1]).join(' ');
    }
    t.m = { nw: Math.min(n, 12), ng: 3, two: 0, sep: 0, inv: 0, npx: 0, obj: 0, pron: 0, ui: 0.5, no: t.opts.length, extra: k === 'ztext' ? SD.ZEICHENTEXT[p.i].length - 1 : { umform: 2.2, zweck: 1.2, bitte: 2 }[k] };
    return t;
  }
  function planListe(k, lv) {
    if (k !== 'ztext') { const l = { umform: SD.UMFORM, zweck: SD.ZWECK, bitte: SD.BITTE }[k]; return { lv, i: Math.floor(Math.random() * l.length), o: shuffle([0, 1, 2, 3]) }; }
    const saetze = lv >= 8 ? 4 : 3;
    const i = pick(SD.ZEICHENTEXT.map((x, j) => j).filter((j) => SD.ZEICHENTEXT[j].length === saetze));
    const richtig = SD.ZEICHENTEXT[i].map((x) => x[1]);
    // Punkt statt Ausrufezeichen (und umgekehrt) ist oft auch erlaubt: Jede falsche Reihe hat bei mindestens einem Satz ein Fragezeichen zu viel oder zu wenig
    const f = new Set();
    while (f.size < 3) { const r = shuffle(richtig); if (r.some((z, j) => (z === '?') !== (richtig[j] === '?'))) f.add(r.join(' ')); }
    return { lv, i, f: Array.from(f), o: shuffle([0, 1, 2, 3]) };
  }

  /* ======================= Stufenprofile ======================= */
  const BASEP = { kinds: { i: 1, a: 1 }, pk: { pres: 1 }, sep: 0, adv: [0.3, 0.3], advMax: 1, first: { S: 1 }, adj: 0, pl: 0, sk: { name: 3, pron: 2, np: 2 }, pronS: ['er', 'sie1'], nameObj: 0, pronObj: 0, maxw: 6 };
  const mk = (o) => Object.assign({}, BASEP, o);
  /* Subjekt */
  const PS = [
    mk({ ui: 'blocks', kinds: { i: 2, a: 1 }, maxw: 5, sk: { name: 3, pron: 2, np: 1 }, adv: [0.35, 0.35] }),
    mk({ ui: 'blocks', kinds: { i: 2, a: 2 }, maxw: 7, adv: [0.5, 0.5], adj: 0.2 }),
    mk({ ui: 'blocks', kinds: { i: 1, a: 2, d: 1 }, maxw: 8, adv: [0.5, 0.5], adj: 0.4, pl: 0.2, pronS: ['er', 'sie1', 'ich', 'wir'] }),
    mk({ ui: 'blocks', kinds: { i: 1, a: 2, d: 1 }, maxw: 8, adv: [0.5, 0.5], adj: 0.4, pl: 0.2, first: { S: 1, Z: 1, O: 1 }, sk: { name: 2, pron: 2, np: 3 } }),
    mk({ ui: 'words', kinds: { i: 1, a: 2, d: 1, da: 1 }, maxw: 9, adv: [0.5, 0.5], advMax: 2, adj: 0.6, pl: 0.25, first: { S: 1, Z: 1, O: 1 }, sk: { name: 2, pron: 2, np: 4 }, pronS: ['er', 'sie1', 'ich', 'wir', 'du', 'ihr', 'sie6'], pk: { pres: 3, perf: 1 }, sep: 0.2 }),
    mk({ ui: 'words', kinds: { i: 1, a: 2, d: 1, da: 2 }, maxw: 10, adv: [0.5, 0.5], advMax: 2, adj: 0.6, pl: 0.3, first: { S: 1, Z: 2, O: 2 }, sk: { name: 2, pron: 2, np: 4 }, pronS: ['er', 'sie1', 'ich', 'wir', 'du', 'ihr', 'sie6'], pk: { pres: 2, perf: 2, modal: 1 }, sep: 0.3 }),
    mk({ ui: 'words', kinds: { i: 1, a: 2, d: 2, da: 3 }, maxw: 11, adv: [0.5, 0.6], advMax: 2, adj: 0.7, pl: 0.3, first: { S: 1, Z: 2, O: 2, A: 2, D: 2 }, sk: { name: 2, pron: 2, np: 5 }, pronS: ['er', 'sie1', 'ich', 'wir', 'du', 'ihr', 'sie6'], pk: { pres: 1, perf: 2, modal: 2, fut: 1 }, sep: 0.4, pronObj: 0.1, nameObj: 0.15 }),
    mk({ ui: 'words', kinds: { i: 1, a: 2, d: 2, da: 3 }, maxw: 12, adv: [0.6, 0.6], advMax: 2, adj: 0.8, pl: 0.35, first: { S: 1, Z: 2, O: 2, A: 3, D: 3 }, sk: { name: 2, pron: 2, np: 6 }, pronS: ['er', 'sie1', 'ich', 'wir', 'du', 'ihr', 'sie6'], pk: { pres: 1, perf: 2, modal: 2, fut: 2 }, sep: 0.5, pronObj: 0.15, nameObj: 0.2 }),
  ];
  /* Prädikat */
  const PP = [
    mk({ ui: 'blocks', kinds: { i: 2, a: 1 }, maxw: 5, adv: [0.3, 0.3] }),
    mk({ ui: 'blocks', kinds: { i: 1, a: 2 }, maxw: 7, adv: [0.5, 0.5], adj: 0.2 }),
    mk({ ui: 'blocks', kinds: { i: 1, a: 2, d: 1 }, maxw: 8, adv: [0.5, 0.5], adj: 0.3, pk: { pres: 3 } }),
    mk({ ui: 'words', kinds: { i: 1, a: 2, d: 1 }, maxw: 8, adv: [0.5, 0.5], advMax: 2, adj: 0.4, pk: { pres: 1, perf: 2 }, sep: 0.4, ensureEnd: true, pl: 0.2 }),
    mk({ ui: 'words', kinds: { i: 1, a: 2, d: 1, da: 1 }, maxw: 9, adv: [0.5, 0.5], advMax: 2, adj: 0.5, pk: { pres: 1, perf: 2, modal: 2 }, sep: 0.5, pl: 0.25, first: { S: 2, Z: 1, O: 1 }, pronS: ['er', 'sie1', 'ich', 'wir'] }),
    mk({ ui: 'words', kinds: { i: 1, a: 2, d: 1, da: 2 }, maxw: 10, adv: [0.6, 0.6], advMax: 2, adj: 0.6, pk: { pres: 1, perf: 2, modal: 2, fut: 1 }, sep: 0.5, pl: 0.3, first: { S: 1, Z: 2, O: 2 }, pronS: ['er', 'sie1', 'ich', 'wir', 'du', 'ihr', 'sie6'] }),
    mk({ ui: 'words', kinds: { i: 1, a: 2, d: 2, da: 3 }, maxw: 11, adv: [0.6, 0.6], advMax: 2, adj: 0.7, pk: { pres: 1, perf: 2, modal: 2, fut: 2 }, sep: 0.5, pl: 0.3, first: { S: 1, Z: 2, O: 2, A: 1, D: 1 }, pronS: ['er', 'sie1', 'ich', 'wir', 'du', 'ihr', 'sie6'], pronObj: 0.1 }),
    mk({ ui: 'words', kinds: { i: 1, a: 2, d: 2, da: 3 }, maxw: 12, adv: [0.6, 0.6], advMax: 2, adj: 0.8, pk: { pres: 1, perf: 2, modal: 2, fut: 2 }, sep: 0.6, pl: 0.35, first: { S: 1, Z: 2, O: 2, A: 2, D: 2 }, pronS: ['er', 'sie1', 'ich', 'wir', 'du', 'ihr', 'sie6'], pronObj: 0.15, nameObj: 0.15 }),
  ];
  /* Objekte */
  const PO = [
    mk({ ui: 'blocks', kinds: { a: 1 }, maxw: 5, adv: [0.1, 0.1], sk: { name: 3, pron: 1, np: 1 } }),
    mk({ ui: 'blocks', kinds: { a: 1, d: 1 }, maxw: 6, adv: [0.3, 0.3], adj: 0.1 }),
    mk({ ui: 'blocks', kinds: { a: 1, d: 1, da: 2 }, maxw: 7, adv: [0.3, 0.3], adj: 0.2 }),
    mk({ ui: 'blocks', kinds: { a: 1, d: 1, da: 2 }, maxw: 8, adv: [0.4, 0.4], adj: 0.3, pl: 0.15, sk: { name: 2, pron: 2, np: 3 } }),
    mk({ ui: 'words', kinds: { a: 1, d: 1, da: 2 }, maxw: 9, adv: [0.5, 0.5], advMax: 2, adj: 0.5, pl: 0.25, first: { S: 2, Z: 1, O: 1 }, sk: { name: 2, pron: 2, np: 4 }, pk: { pres: 3, perf: 1 }, sep: 0.2 }),
    mk({ ui: 'words', kinds: { a: 1, d: 1, da: 2 }, maxw: 10, adv: [0.5, 0.5], advMax: 2, adj: 0.6, pl: 0.3, first: { S: 1, Z: 1, O: 1, A: 1, D: 1 }, sk: { name: 2, pron: 2, np: 5 }, pk: { pres: 2, perf: 2, modal: 1 }, sep: 0.3, pronObj: 0.1, pronS: ['er', 'sie1', 'ich', 'wir'] }),
    mk({ ui: 'words', kinds: { a: 1, d: 2, da: 3 }, maxw: 11, adv: [0.6, 0.6], advMax: 2, adj: 0.7, pl: 0.3, first: { S: 1, Z: 1, O: 1, A: 2, D: 2 }, sk: { name: 2, pron: 2, np: 5 }, pk: { pres: 1, perf: 2, modal: 2, fut: 1 }, sep: 0.4, pronObj: 0.15, nameObj: 0.15, pronS: ['er', 'sie1', 'ich', 'wir', 'du', 'ihr', 'sie6'] }),
    mk({ ui: 'words', kinds: { a: 1, d: 2, da: 3 }, maxw: 12, adv: [0.6, 0.6], advMax: 2, adj: 0.8, pl: 0.35, first: { S: 1, Z: 1, O: 1, A: 3, D: 3 }, sk: { name: 2, pron: 2, np: 6 }, pk: { pres: 1, perf: 2, modal: 2, fut: 2 }, sep: 0.5, pronObj: 0.2, nameObj: 0.2, pronS: ['er', 'sie1', 'ich', 'wir', 'du', 'ihr', 'sie6'] }),
  ];
  /* Orts- und Zeitangaben */
  const PA = [
    mk({ ui: 'blocks', kinds: { i: 2, a: 1 }, maxw: 5, adv: [0.5, 0.3], sk: { name: 3, pron: 2, np: 1 } }),
    mk({ ui: 'blocks', kinds: { i: 2, a: 1 }, maxw: 6, adv: [0.5, 0.5], adj: 0.1 }),
    mk({ ui: 'blocks', kinds: { i: 2, a: 2 }, maxw: 7, adv: [0.6, 0.6], adj: 0.2 }),
    mk({ ui: 'blocks', kinds: { i: 1, a: 2, d: 1 }, maxw: 8, adv: [0.7, 0.7], advMax: 2, adj: 0.3, first: { S: 3, Z: 1, O: 1 } }),
    mk({ ui: 'words', kinds: { i: 1, a: 2, d: 1, da: 1 }, maxw: 9, adv: [0.7, 0.7], advMax: 2, adj: 0.4, pl: 0.2, first: { S: 2, Z: 1, O: 1 }, pk: { pres: 3, perf: 1 } }),
    mk({ ui: 'words', kinds: { i: 1, a: 2, d: 1, da: 2 }, maxw: 10, adv: [0.8, 0.8], advMax: 2, adj: 0.5, pl: 0.25, first: { S: 1, Z: 2, O: 2 }, pk: { pres: 2, perf: 2, modal: 1 }, sep: 0.3, pronS: ['er', 'sie1', 'ich', 'wir'] }),
    mk({ ui: 'words', kinds: { i: 1, a: 2, d: 1, da: 3 }, maxw: 11, adv: [0.8, 0.8], advMax: 2, adj: 0.6, pl: 0.3, first: { S: 1, Z: 2, O: 2, A: 1, D: 1 }, pk: { pres: 1, perf: 2, modal: 2, fut: 1 }, sep: 0.4, pronS: ['er', 'sie1', 'ich', 'wir', 'du', 'ihr', 'sie6'] }),
    mk({ ui: 'words', kinds: { i: 1, a: 2, d: 2, da: 3 }, maxw: 12, adv: [0.9, 0.9], advMax: 2, adj: 0.7, pl: 0.3, first: { S: 1, Z: 2, O: 2, A: 2, D: 2 }, pk: { pres: 1, perf: 2, modal: 2, fut: 2 }, sep: 0.5, pronS: ['er', 'sie1', 'ich', 'wir', 'du', 'ihr', 'sie6'], nameObj: 0.15 }),
  ];
  /* Umstellprobe */
  const PU = [
    mk({ kinds: { i: 2, a: 1 }, maxw: 5, adv: [0.5, 0.5], advMax: 1 }),
    mk({ kinds: { i: 1, a: 2 }, maxw: 6, adv: [0.5, 0.5], advMax: 1, adj: 0.2 }),
    mk({ kinds: { i: 1, a: 2, d: 1 }, maxw: 7, adv: [0.5, 0.5], advMax: 2, adj: 0.3 }),
    mk({ kinds: { i: 1, a: 2, d: 1 }, maxw: 7, adv: [0.5, 0.5], advMax: 2, adj: 0.3, noEnd: true }),
    mk({ kinds: { a: 2, d: 1, da: 1 }, maxw: 9, adv: [0.7, 0.7], advMax: 2, adj: 0.5, pl: 0.2, pk: { pres: 2, perf: 1 }, sep: 0.2 }),
    mk({ kinds: { a: 2, d: 1, da: 2 }, maxw: 10, adv: [0.7, 0.7], advMax: 2, adj: 0.6, pl: 0.25, pk: { pres: 2, perf: 2 }, sep: 0.3, noEnd: true }),
    mk({ kinds: { a: 2, d: 1, da: 2 }, maxw: 10, adv: [0.7, 0.7], advMax: 2, adj: 0.6, pl: 0.25, pk: { perf: 2, modal: 2, fut: 1 }, sep: 0.3, needEnd: true, needGap: true }),
    mk({ kinds: { a: 2, d: 1, da: 3 }, maxw: 12, adv: [0.8, 0.8], advMax: 2, adj: 0.7, pl: 0.3, pk: { pres: 1, perf: 2, modal: 2, fut: 2 }, sep: 0.4, needEnd: true, needGap: true, pronS: ['er', 'sie1', 'ich', 'wir'] }),
  ];
  /* Fragen */
  const PF = [
    mk({ ui: 'blocks', kinds: { i: 1, a: 2 }, maxw: 5, adv: [0.3, 0.3] }),
    mk({ ui: 'blocks', kinds: { i: 1, a: 2 }, maxw: 6, adv: [0.5, 0.5], adj: 0.2 }),
    mk({ ui: 'blocks', kinds: { i: 1, a: 2, d: 1, da: 1 }, maxw: 7, adv: [0.5, 0.5], adj: 0.3 }),
    mk({ ui: 'blocks', kinds: { i: 1, a: 2, d: 2, da: 2 }, maxw: 8, adv: [0.5, 0.5], advMax: 2, adj: 0.4, pl: 0.2 }),
    mk({ ui: 'words', kinds: { i: 1, a: 2, d: 2, da: 2 }, maxw: 9, adv: [0.6, 0.6], advMax: 2, adj: 0.5, pl: 0.25, first: { S: 2, Z: 1, O: 1 }, pk: { pres: 3, perf: 1 }, sep: 0.2 }),
    mk({ ui: 'words', kinds: { i: 1, a: 2, d: 2, da: 3 }, maxw: 10, adv: [0.6, 0.6], advMax: 2, adj: 0.6, pl: 0.3, first: { S: 1, Z: 1, O: 1 }, pk: { pres: 2, perf: 2, modal: 1 }, sep: 0.3, pronS: ['er', 'sie1', 'ich', 'wir'] }),
    mk({ ui: 'words', kinds: { i: 1, a: 2, d: 2, da: 3 }, maxw: 11, adv: [0.7, 0.7], advMax: 2, adj: 0.7, pl: 0.3, first: { S: 1, Z: 2, O: 2, A: 1, D: 1 }, pk: { pres: 1, perf: 2, modal: 2, fut: 1 }, sep: 0.4, pronS: ['er', 'sie1', 'ich', 'wir', 'du', 'ihr', 'sie6'], pronObj: 0.1 }),
    mk({ ui: 'words', kinds: { i: 1, a: 2, d: 2, da: 3 }, maxw: 12, adv: [0.7, 0.7], advMax: 2, adj: 0.8, pl: 0.35, first: { S: 1, Z: 2, O: 2, A: 2, D: 2 }, pk: { pres: 1, perf: 2, modal: 2, fut: 2 }, sep: 0.5, pronS: ['er', 'sie1', 'ich', 'wir', 'du', 'ihr', 'sie6'], pronObj: 0.15, nameObj: 0.15 }),
  ];
  // Mindestlänge: ab Stufe 3 keine Zweiwortsätze mehr („Lena badet“)
  [PS, PP, PO, PA, PU, PF].forEach((list) => list.forEach((p, i) => { p.minw = [0, 0, 4, 4, 5, 5, 6, 6][i]; }));
  /* Satzarten (Stufe 1–5, danach nur noch die Listen) */
  const PZ = [
    mk({ maxw: 5, adv: [0.4, 0.4], kinds: { i: 2, a: 1 } }),
    mk({ maxw: 6, adv: [0.5, 0.5], kinds: { i: 2, a: 2 } }),
    mk({ maxw: 7, adv: [0.5, 0.5], kinds: { i: 1, a: 2, d: 1 }, adj: 0.2 }),
    mk({ maxw: 8, adv: [0.5, 0.5], kinds: { i: 1, a: 2, d: 1 }, adj: 0.3, pk: { pres: 3, modal: 1 } }),
    mk({ maxw: 9, adv: [0.5, 0.5], kinds: { i: 1, a: 2, d: 1, da: 1 }, adj: 0.4, pk: { pres: 3, perf: 1, modal: 1 }, pronS: ['er', 'sie1', 'ich', 'wir'] }),
  ];
  const IMP_PROF = [
    { adv: [0.2, 0], sep: 0, bitte: 0 }, { adv: [0.2, 0], sep: 0, bitte: 0.2 }, { adv: [0.3, 0], sep: 0.2, bitte: 0.3 }, { adv: [0.3, 0], sep: 0.2, bitte: 0.3 },
    { adv: [0.4, 0], sep: 0.4, bitte: 0.4 },
  ];

  /* ======================= Fertigkeit: Subjekt ======================= */
  function genSubj(lv) {
    const prof = PS[lv - 1];
    return makeTap('sgsubj', lv, planTap(prof, { S: 1 }, lv, prof.ui));
  }
  /* ======================= Prädikat ======================= */
  function genPrae(lv) {
    const prof = PP[lv - 1];
    const roll = Math.random();
    if (lv >= 4 && roll < 0.22) { const sp = genSpec(Object.assign({}, prof, { ensureEnd: false })); return makeTeile('sgprae', lv, { lv, sp }); }
    if (lv >= 5 && roll < 0.4) return makeBilde('sgprae', lv, planBilde(prof, lv));
    const p = planTap(Object.assign({}, prof, { needEnd: lv >= 4 ? chance(0.7) : false }), { P: 1 }, lv, prof.ui);
    return makeTap('sgprae', lv, p);
  }
  /* ======================= Objekte ======================= */
  const ART_OPTS_O = [['S', 'D', 'A'], ['S', 'D', 'A', 'O'], ['S', 'D', 'A', 'Z'], ['S', 'D', 'A', 'O', 'Z']];
  function genObj(lv) {
    const prof = PO[lv - 1];
    if (lv >= 4 && chance(lv >= 6 ? 0.5 : 0.4)) {
      const sets = lv < 7 ? [['S', 'D', 'A']] : ART_OPTS_O;
      return makeArt('sgobj', lv, planArt(Object.assign({}, prof), { D: 1, A: 1 }, sets, lv, 'art'));
    }
    return makeTap('sgobj', lv, planTap(prof, lv <= 1 ? { A: 1 } : { D: 1, A: 1 }, lv, prof.ui));
  }
  /* ======================= Orts- und Zeitangaben ======================= */
  const ART_OPTS_A = [['O', 'Z']];
  const ART_OPTS_A2 = [['S', 'A', 'O', 'Z'], ['S', 'D', 'O', 'Z'], ['A', 'D', 'O', 'Z'], ['S', 'A', 'D', 'O', 'Z']];
  function genAdv(lv) {
    const prof = PA[lv - 1];
    if (lv >= 3 && chance(lv === 3 ? 0.5 : 0.35)) {
      const sets = lv < 5 ? ART_OPTS_A : lv < 7 ? ART_OPTS_A2 : ART_OPTS_A2.slice(3);
      return makeArt('sgadv', lv, planArt(prof, { O: 1, Z: 1 }, sets, lv, 'art'));
    }
    return makeTap('sgadv', lv, planTap(prof, lv === 1 ? { O: 1 } : { O: 1, Z: 1 }, lv, prof.ui));
  }
  /* ======================= Fragen ======================= */
  function genFrage(lv) {
    const prof = PF[lv - 1];
    const roles = lv === 1 ? { S: 1, A: 1 } : lv === 2 ? { S: 1, A: 1, O: 1, Z: 1 } : lv === 3 ? { S: 1, A: 1, D: 1, O: 1, Z: 1 } : lv < 6 ? { S: 1, A: 1, D: 1, O: 1, Z: 1 } : { S: 1, A: 1, D: 1, O: 1, Z: 1, P: 1.2 };
    if (lv === 2 || lv === 4 || lv === 6 || (lv === 8 && chance(0.5)) || lv === 7 && chance(0.3)) {
      const sets = lv <= 2 ? [['S', 'A', 'O', 'Z'].slice(0, 3)] : lv <= 4 ? [['S', 'D', 'A', 'O'], ['S', 'D', 'A', 'Z']] : [['S', 'D', 'A', 'O', 'Z'], ['S', 'D', 'A', 'O', 'Z', 'P']];
      const p = planArt(prof, roles, sets.map((s) => s), lv, 'fw');
      return makeArt('sgfrage', lv, p);
    }
    const p = planTap(Object.assign({}, prof), roles, lv, prof.ui, { askP: true });
    return makeAnt('sgfrage', lv, p);
  }
  /* ======================= Umstellprobe ======================= */
  function genUmstell(lv) {
    const prof = PU[lv - 1];
    const kind = ['anz', 'wahl', 'vorn', 'grenz', 'wahl', 'grenz', 'anz', 'grenz'][lv - 1];
    const alt = { 5: ['wahl', 'vorn'], 6: ['grenz', 'wahl'], 7: ['anz', 'wahl'], 8: ['grenz', 'anz'], 4: ['grenz', 'vorn'] }[lv];
    const k = alt && chance(0.4) ? alt[1] : kind;
    if (k === 'wahl') return makeWahl('sgumstell', lv, planWahl(Object.assign({}, prof, { noEnd: lv <= 6 ? true : prof.noEnd }), lv, lv <= 2 ? 3 : 4));
    if (k === 'anz') return makeAnz('sgumstell', lv, planAnz(Object.assign({}, prof, { nOpts: lv >= 7 ? 4 : 3 }), lv));
    if (k === 'vorn') return makeVorn('sgumstell', lv, planVorn(Object.assign({}, prof, { noEnd: true, nOpts: lv >= 5 ? 4 : 3 }), lv));
    const p = { lv, sp: genSpec(Object.assign({}, prof, lv >= 8 ? { needEnd: true, needGap: true } : { noEnd: true, maxw: Math.min(prof.maxw, lv <= 4 ? 6 : 9) })) };
    return makeGrenz('sgumstell', lv, p);
  }
  /* ======================= Satzarten ======================= */
  function genArtZ(lv) {
    const prof = PZ[lv - 1], ip = IMP_PROF[lv - 1];
    if (lv >= 5) {
      const k = wpick([{ art: 1, umform: 2, zweck: 2 }, { umform: 2, zweck: 1, bitte: 1.5 }, { ztext: 2, umform: 1, bitte: 1 }, { ztext: 2, umform: 1.5, zweck: 1, bitte: 1 }][lv - 5]);
      if (k !== 'art') return makeListe('sgart', lv, k, planListe(k, lv));
    }
    const types = [['aussage', 'frageW'], ['aussage', 'frageW', 'auff'], ['aussage', 'frageW', 'auff']][lv - 1] || ['aussage', 'frageW', 'frageJN', 'auff'];
    const s = artSentence(pick(types), prof, ip);
    if (lv >= 3) return makeArtZ('sgart', lv, { lv, k: 'art', s: stripS(s), sign: lv === 3, extra: lv === 3 ? 0 : 1 }); // ab Stufe 4 ohne Satzzeichen
    // Zwei Zeichen zur Wahl; welches falsche mitkommt, ist Zufall (das Paar verrät die Antwort nicht)
    // (Aussage und Frage: Punkt oder Fragezeichen, denn ein Ausrufezeichen wäre dort bei Gefühl auch möglich; Befehl: Ausrufezeichen gegen Punkt oder Fragezeichen)
    const zz = [s.sign, s.sign === '!' ? pick(['.', '?']) : s.sign === '?' ? '.' : '?'];
    return makeArtZ('sgart', lv, { lv, k: 'zeichen', s: stripS(s), opts: shuffle(zz), extra: 0 });
  }
  const stripS = (s) => ({ type: s.type, sub: s.sub || '', words: s.words.slice(), sign: s.sign });

  /* ======================= Fertigkeiten ======================= */
  def({
    id: 'sgart', title: 'Satzarten', icon: '❓',
    levels: [
      'Stufe 1: Aussagesatz (Punkt) oder Fragesatz mit Fragewort (Fragezeichen): das passende Satzzeichen wählen, kurze Sätze',
      'Stufe 2: dazu der Aufforderungssatz (Ausrufezeichen), Befehlsform wie „Hol den Ball“',
      'Stufe 3: Satzart bestimmen (Aussage-, Frage-, Aufforderungssatz) mit sichtbarem Satzzeichen',
      'Stufe 4: Satzart bestimmen ohne Satzzeichen, auch Fragen ohne Fragewort („Fährt Mia mit dem Zug“), längere Sätze',
      'Stufe 5: Sätze umformen (Aussage, Frage, Aufforderung); erkennen, ob eine Frage etwas wissen will oder höflich bittet',
      'Stufe 6: aus einem Befehl eine höfliche Bitte machen; Sätze umformen, ohne Zeitform und Inhalt zu verändern',
      'Stufe 7: die fehlenden Satzzeichen in einem kurzen Text mit drei Sätzen finden',
      'Stufe 8: Satzzeichen in Texten mit vier Sätzen, Umformungen mit schwierigen Befehlsformen („nimm“, „hilf“, „wirf“)',
    ],
    gen: (lv) => genArtZ(lv), build: (lv, k, p) => (LISTE[k] ? makeListe('sgart', lv, k, J(p)) : makeArtZ('sgart', lv, J(p))),
  });
  def({
    id: 'sgumstell', title: 'Umstellprobe', icon: '🔀',
    levels: [
      'Stufe 1: Wie viele Satzglieder hat der Satz? (kurze Sätze mit ein-, zwei- und dreiteiligen Satzgliedern)',
      'Stufe 2: Welcher Satz ist richtig umgestellt? (Satzglieder bleiben zusammen, das Verb an zweiter Stelle), drei Sätze zur Auswahl',
      'Stufe 3: Welche Wörter lassen sich gemeinsam an den Satzanfang stellen?',
      'Stufe 4: Satzglieder selbst abgrenzen: Wörter, die zusammengehören, verbinden (einteiliges Prädikat)',
      'Stufe 5: richtig umgestellten Satz erkennen, vier Sätze, mit Objekten und Orts- und Zeitangaben',
      'Stufe 6: Satzglieder abgrenzen in längeren Sätzen',
      'Stufe 7: Wie viele Satzglieder? mit zweiteiligem Prädikat (es zählt als ein Satzglied), dazu Umstellungen mit zweiteiligem Prädikat',
      'Stufe 8: Satzglieder abgrenzen mit zweiteiligem Prädikat (die Teile bleiben getrennt), lange Sätze',
    ],
    gen: (lv) => genUmstell(lv), build: (lv, k, p) => buildUmstell(k, lv, J(p)),
  });
  def({
    id: 'sgsubj', title: 'Subjekt', icon: '🧑',
    levels: [
      'Stufe 1: kurze Sätze, Subjekt antippen (Wer oder was …?), Subjekt steht vorn',
      'Stufe 2: dazu Orts- und Zeitangaben und Akkusativobjekt, Namen und Nomen mit Artikel',
      'Stufe 3: Dativ- und Akkusativobjekte im Satz, Mehrzahl und Adjektive',
      'Stufe 4: Das Subjekt steht nicht immer vorn: Orts- oder Zeitangabe am Anfang („Heute trainiert Mia …“)',
      'Stufe 5: Alle Wörter des Subjekts antippen (mehrteilige Subjekte: „der kleine Hund“)',
      'Stufe 6: zweiteiliges Prädikat (hat … repariert, kann … bauen), Subjekt nach dem Verb',
      'Stufe 7: Objekt steht am Anfang („Dem Hund gibt Mia …“): das Subjekt trotzdem finden',
      'Stufe 8: lange Sätze mit allen Satzgliedern, Pronomen, Mehrzahl, alle Wortstellungen',
    ],
    gen: (lv) => genSubj(lv), build: (lv, k, p) => makeTap('sgsubj', lv, J(p)),
  });
  def({
    id: 'sgprae', title: 'Prädikat', icon: '🏃',
    levels: [
      'Stufe 1: kurze Sätze, das Prädikat antippen (Was tut …? Was geschieht?)',
      'Stufe 2: dazu Objekte, Orts- und Zeitangaben',
      'Stufe 3: mehr Satzglieder, Dativ- und Akkusativobjekt, noch Sätze mit nur einem Prädikatsteil',
      'Stufe 4: zweiteiliges Prädikat (hat … repariert, steht … auf): beide Teile antippen; Aus wie vielen Teilen besteht das Prädikat?',
      'Stufe 5: Modalverben (kann … malen), Welche Wörter bilden das Prädikat?',
      'Stufe 6: längere Sätze, Prädikat mit großem Abstand zwischen den Teilen, Zukunft (wird … malen)',
      'Stufe 7: Orts- oder Zeitangabe am Satzanfang, Objekte, Mehrzahl, Adjektive',
      'Stufe 8: lange Sätze mit allen Satzgliedern und allen Wortstellungen',
    ],
    gen: (lv) => genPrae(lv), build: (lv, k, p) => buildPrae(k, lv, J(p)),
  });
  def({
    id: 'sgobj', title: 'Objekte', icon: '🎁',
    levels: [
      'Stufe 1: das Akkusativobjekt antippen (Wen oder was …?), kurze Sätze',
      'Stufe 2: dazu das Dativobjekt (Wem …?), Sätze mit nur einem Objekt',
      'Stufe 3: Sätze mit Dativ- und Akkusativobjekt („Mia gibt dem Hund einen Knochen“)',
      'Stufe 4: Das markierte Satzglied benennen: Subjekt, Dativobjekt oder Akkusativobjekt?',
      'Stufe 5: Alle Wörter des Objekts antippen, Zeit- und Ortsangaben dazwischen',
      'Stufe 6: Objekt oder Subjekt am Satzanfang; zweiteiliges Prädikat; Pronomen (ihm, ihn)',
      'Stufe 7: Satzglied benennen mit Orts- und Zeitangabe zur Auswahl',
      'Stufe 8: lange Sätze mit allen Satzgliedern und Wortstellungen',
    ],
    gen: (lv) => genObj(lv), build: (lv, k, p) => buildObj(k, lv, J(p)),
  });
  def({
    id: 'sgadv', title: 'Orts- und Zeitangaben', icon: '🧭',
    levels: [
      'Stufe 1: kurze Sätze, die Ortsangabe antippen (Wo …?)',
      'Stufe 2: Ortsangabe (Wo?) oder Zeitangabe (Wann?) antippen',
      'Stufe 3: Ortsangabe oder Zeitangabe benennen (Wo? Wann?)',
      'Stufe 4: Sätze mit Objekten und beiden Angaben, die Angabe steht auch vorn',
      'Stufe 5: Alle Wörter der Angabe antippen („nach der Schule“)',
      'Stufe 6: Das markierte Satzglied benennen: Subjekt, Objekt, Ortsangabe oder Zeitangabe?',
      'Stufe 7: zweiteiliges Prädikat und viele Satzglieder, Satzglied benennen',
      'Stufe 8: lange Sätze mit allen Satzgliedern und Wortstellungen',
    ],
    gen: (lv) => genAdv(lv), build: (lv, k, p) => buildAdv(k, lv, J(p)),
  });
  def({
    id: 'sgfrage', title: 'Satzglieder erfragen', icon: '🔎',
    levels: [
      'Stufe 1: Eine Frage lesen und die Antwort im Satz antippen („Wer oder was …?“, „Wen oder was …?“)',
      'Stufe 2: Welche Frage führt zum markierten Satzglied? (Wer oder was? / Wen oder was? / Wo? / Wann?)',
      'Stufe 3: Frage lesen und Antwort antippen, dazu „Wem …?“, Wo und Wann',
      'Stufe 4: Welche Frage führt zum markierten Satzglied? mit Wem, vier Fragen zur Auswahl',
      'Stufe 5: Alle Wörter der Antwort antippen (mehrteilige Satzglieder)',
      'Stufe 6: dazu die Frage nach dem Prädikat „Was tut …?“, zweiteiliges Prädikat',
      'Stufe 7: Fragen bei Sätzen, in denen ein Objekt oder die Angabe vorn steht',
      'Stufe 8: lange Sätze mit allen Satzgliedern und Wortstellungen',
    ],
    gen: (lv) => genFrage(lv), build: (lv, k, p) => buildFrage(k, lv, J(p)),
  });
  /* Wiederaufbau je Art aus p */
  function buildUmstell(k, lv, p) {
    if (k === 'wahl') return makeWahl('sgumstell', lv, p);
    if (k === 'anz') return makeAnz('sgumstell', lv, p);
    if (k === 'vorn') return makeVorn('sgumstell', lv, p);
    return makeGrenz('sgumstell', lv, p);
  }
  function buildPrae(k, lv, p) { return k === 'teile' ? makeTeile('sgprae', lv, p) : k === 'bilde' ? makeBilde('sgprae', lv, p) : makeTap('sgprae', lv, p); }
  function buildObj(k, lv, p) { return k === 'art' ? makeArt('sgobj', lv, p) : makeTap('sgobj', lv, p); }
  function buildAdv(k, lv, p) { return k === 'art' ? makeArt('sgadv', lv, p) : makeTap('sgadv', lv, p); }
  function buildFrage(k, lv, p) { return k === 'ant' ? makeAnt('sgfrage', lv, p) : makeArt('sgfrage', lv, p); }
  SKILLS.forEach((sk) => { sk.solve = (t) => G.solve(t); });
  G.SKILLS = SKILLS;
  G.byId = (id) => SKILLS.find((s) => s.id === id);
  G.ids = SKILLS.map((s) => s.id);
  G.gen = (id, lv) => G.byId(id).gen(clampLv(lv));
  G.build = (id, k, p) => G.byId(id).build(clampLv((p && p.lv) || 1), k, p);
  /** Nächste Fertigkeit in „Gemischt“: Satzarten ab Stufe 5 seltener (rund 40 %), außer eine Wiederholung ist fällig */
  G.gemischt = function (last) {
    let id = K.pick(G.ids, { last });
    if (id !== 'sgart' || K.level(id) < 5 || K.due(id) || chance(0.4)) return id;
    // mit denselben Fertigkeiten neu ziehen: Eine gekürzte Liste würde die gemischte Serie in _k4.js zurücksetzen
    for (let i = 0; i < 20 && id === 'sgart'; i++) id = K.pick(G.ids, { last });
    return id;
  };
  G.sample = (id, lv, n) => Array.from({ length: n }, () => G.gen(id, lv));

  /* ======================= Prüfen ======================= */
  G.check = function (t, given) {
    if (t.ui === 'blocks' || t.ui === 'pick') return given === t.a;
    if (t.ui === 'words') return Array.isArray(given) && JSON.stringify(given.slice().sort((a, b) => a - b)) === JSON.stringify(t.a);
    if (t.ui === 'join') return Array.isArray(given) && JSON.stringify(given.map(Boolean)) === JSON.stringify(t.a);
    return false;
  };
  G.lint = function (t) {
    const bad = [];
    if (!t || typeof t !== 'object') return ['keine Aufgabe'];
    if (typeof t.skill !== 'string' || !t.skill) bad.push('skill fehlt');
    if (!Number.isInteger(t.lv) || t.lv < 1 || t.lv > K.MAX_LEVEL) bad.push('lv ' + t.lv);
    if (typeof t.k !== 'string' || !t.k) bad.push('k fehlt');
    if (!t.p || typeof t.p !== 'object') bad.push('p fehlt');
    if (!['blocks', 'words', 'pick', 'join'].includes(t.ui)) bad.push('ui ' + t.ui);
    if (typeof t.q !== 'string' || t.q.length < 8 || t.q.length > 150) bad.push('q Länge ' + (t.q && t.q.length));
    const all = JSON.stringify([t.q, t.tip, t.rule, t.opts, t.full, t.sentence, t.tok].map((x) => (x === undefined ? '' : x)));
    if (/undefined|NaN|null|\[object/.test(all)) bad.push('Text enthält undefined/NaN/null');
    if (typeof t.tip !== 'string' || t.tip.length < 30 || t.tip.length > 360) bad.push('tip Länge ' + (t.tip && t.tip.length));
    if (typeof t.rule !== 'string' || t.rule.length < 15 || t.rule.length > 360) bad.push('rule Länge ' + (t.rule && t.rule.length));
    if (/ {2}/.test(t.q) || /^\s|\s$/.test(t.q)) bad.push('q Leerraum');
    const texts = [t.full, t.sentence, t.question].filter(Boolean).concat(t.opts && t.ui === 'pick' && t.k !== 'ztext' ? t.opts.filter((x) => typeof x === 'string') : []);
    texts.forEach((x) => { if (/ {2}|^ | $| [.,?!]/.test(x)) bad.push('Leerraum im Text: ' + x); });
    if (t.ui === 'pick') {
      if (!Array.isArray(t.opts) || t.opts.length < 2 || t.opts.length > 6 || new Set(t.opts).size !== t.opts.length) bad.push('opts');
      if (t.opts && t.opts.indexOf(t.a) < 0) bad.push('a nicht in opts');
    } else if (t.ui === 'blocks') {
      if (!t.tok.some((x) => x.g === t.a)) bad.push('blocks: Rolle fehlt im Satz');
    } else if (t.ui === 'words') {
      if (!Array.isArray(t.a) || !t.a.length || t.a.some((i) => !t.tok[i] || t.tok[i].g !== t.target)) bad.push('words: Antwort');
    } else if (t.ui === 'join') {
      if (!Array.isArray(t.a) || t.a.length !== t.tok.length - 1) bad.push('join: Länge');
    }
    if (t.tok.length > 13) bad.push('Satz zu lang ' + t.tok.length);
    return bad;
  };
  /** Eigener Löser: errechnet die Antwort aus der Satzbeschreibung (nicht aus t.a); G.verify vergleicht beides. */
  G.solve = function (t) {
    const p = t.p;
    switch (t.k) {
      case 'tap': case 'ant': {
        const sen = sentence(p.sp);
        return t.ui === 'blocks' ? p.role : idxOf(sen.tok, p.role);
      }
      case 'art': return ROLE_LABEL[p.role];
      case 'fw': return FWQ[p.role];
      case 'teile': { const sen = sentence(p.sp); return sen.end ? '2 Teile' : '1 Teil'; }
      case 'bilde': { const sen = sentence(p.sp); return `${sen.fin} … ${sen.end}`; }
      case 'anz': return String(Object.keys(sentence(p.sp).gl).length + 1);
      case 'wahl': return sentence(p.sp, p.first).text;
      case 'vorn': return sentence(p.sp, 'S').gl[p.first].join(' ');
      case 'grenz': return joinsOf(sentence(p.sp));
      case 'zeichen': return p.s.sign;
      case 'art_z': return SATZART[p.s.type];
      default: throw new Error('Art ' + t.k);
    }
  };
  G.verify = function (t) {
    const bad = [];
    try {
      let sv;
      if (LISTE[t.k]) sv = LISTE[t.k](t.p)[0];
      else if (t.skill === 'sgart') sv = t.k === 'zeichen' ? t.p.s.sign : t.k === 'art' ? SATZART[t.p.s.type] : t.p.opts[t.p.ai];
      else sv = G.solve(t);
      if (JSON.stringify(sv) !== JSON.stringify(t.a)) bad.push(`Löser ${JSON.stringify(sv)} ≠ Antwort ${JSON.stringify(t.a)}`);
    } catch (e) { bad.push('Löser: ' + e.message); }
    if (t.ui === 'pick' && t.opts.filter((o) => o === t.a).length !== 1) bad.push('Antwort nicht genau einmal');
    if (t.p && t.p.sp) {
      const spec = t.p.sp;
      const sen = sentence(spec);
      if (!sen) bad.push('Satz nicht bildbar');
      else if (spec.first !== 'S' && (spec.first === 'D' || spec.first === 'A') && !firstOK(spec, spec.first)) bad.push('Objekt vorn mehrdeutig');
    }
    return bad;
  };
  G.metric = function (t) {
    const m = t.m;
    const kindOff = { tap: 0, ant: 0.5, art: 0, fw: 0, wahl: 0.5, anz: 0, vorn: 0.5, grenz: 0.5, teile: 0, bilde: 0.5, zeichen: 0, welcher: 1, art_z: 0 }[t.k] || 0;
    return baseMetric(m) + m.ui + 0.25 * m.no + m.extra + kindOff;
  };
})();
