/* ==========================================================================
   Station „Geometrie“ (Klasse 4) – Aufgaben, Karten, Texte und die Prüflogik der zwei eigenen Aufgabentypen: LT.k4.geo.tasks, in Node
   module.exports. Kein DOM. Braucht geo-kern.js und geo-svg.js; Oberfläche und Anmeldung: geometrie.js (danach laden).

   Sieben Fertigkeiten mit je acht Stufen: geonetz, geobau, geosym, geomass, geolage, geoflaeche, geokoerper.
   API = { skills, types, card, parent, hinweis, … } – skills ist fertig für LT.gym.station (id, title, icon, levels, card, gen).

   ---------------------------------------------------------------- TYP geo-zellen (Kästchen antippen)
     spalten, zeilen     Größe des Felds
     max                 1 = füllen oder leeren, 3 = Höhe 0 bis 3 (Bauplan; darstellung 'saeulen': je Spalte eine Säule, zeilen ist dann 1)
     fest                Vorgabe des Bilds als Zeilen ('..#/###') oder fehlt; diese Felder sind blau und nicht änderbar
     gesperrt            Felder, die das Kind nicht füllen kann ('###...'), oder fehlt
     neu                 höchstens so viele eigene Kästchen; tippt das Kind ein weiteres, wandert das älteste
     achse               { art: 's' | 'w', c } Spiegelachse auf der Gitterlinie c, oder fehlt
     beschriftung        { oben, unten } Wörter am Bauplan, oder fehlt
     regel               { art: 'genau' } | { art: 'netz' } | { art: 'symmetrisch' } | { art: 'umfang', um } | { art: 'flaeche', flaeche, umfang?,
                         rechteck? } | { art: 'ansichten', vorn, rechts, wenigste? }
     solution            eine richtige Eingabe        given = Zeilen aus Ziffern '010/110', nur die EIGENEN Felder (Vorgabe zählt als 0)
   ---------------------------------------------------------------- TYP geo-punkte (Gitterpunkte antippen)
     modus               'strecken' | 'geraden'
     breite, hoehe       Punkte (0, 0) bis (breite, hoehe)
     vorgabe             [[[x, y], [x, y]], …] blaue Strecken      geraden  [{ p, q, name }] blaue Geraden      achsen [{ art, c }]
     punkte              [{ p, name }] benannte Punkte             start    [x, y] markierter Anfang der Zeichnung
     regel               { art: 'stuecke' } | { art: 'geraden' } | { art: 'vieleck', ecken, achsen? | rechte? | paare? }
     solution            eine richtige Eingabe        given = [[[x, y], [x, y]], …] (Strecken, oder je Gerade zwei verschiedene Punkte)
   ----------------------------------------------------------------
   hinweis(t, given) → Text | null: Eingabe ist noch nicht fertig (offener Zug, Kästchen liegt nicht an, es geht noch mit weniger Würfeln).
   Die Oberfläche ruft das VOR api.submit auf und zeigt den Text mit api.hint; es zählt nicht als Fehlversuch.
   check liefert wrong: Schlüssel falscher Felder ('x,y'), Gitterstücke ('x,y-x,y') oder Geraden (Kennung aus kern.gerade); leer, wenn mehrere
   Lösungen möglich sind.
   ========================================================================== */
(function (root) {
  'use strict';
  const K = root ? root.LT.k4.geo.kern : require('./geo-kern');
  const S = root ? root.LT.k4.geo.svg : require('./geo-svg');
  const { key, summe } = K;

  /* ---------------- kleine Helfer ---------------- */
  const BU = 'ABCDEFGH'.split('');
  const uniq = (l) => Array.from(new Set(l));
  const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
  const und = (l) => (l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' und ' + l[l.length - 1]);
  const mal = (n, eins, viele) => `${n} ${n === 1 ? eins : viele}`;
  const zeilen = (b, h, f) => range(0, h - 1).map((y) => range(0, b - 1).map((x) => f(x, y)).join('')).join('/');
  const zuZeilen = (c, b, h) => { const s = new Set(c.map(key)); return zeilen(b, h, (x, y) => (s.has(x + ',' + y) ? 1 : 0)); };
  const zuFest = (c, b, h) => zuZeilen(c, b, h).replace(/0/g, '.').replace(/1/g, '#');
  const rueck = (c, dx, dy) => c.map(([x, y]) => [x + dx, y + dy]);
  const suche = (n, f) => { for (let i = 0; i < n; i++) { const x = f(i); if (x) return x; } return null; };
  /** Zeichnungen auf denselben Ausschnitt bringen: Kästchen sind dann in allen Antwortbildern gleich groß */
  function gleichGross(l) {
    const v = l.map((s) => /viewBox="([^"]+)"/.exec(s)[1].split(' ').map(Number)), b = Math.max(...v.map((x) => x[2])), h = Math.max(...v.map((x) => x[3])), z = (x) => Math.round(x * 100) / 100;
    return l.map((s, i) => s.replace(/viewBox="[^"]+"/, `viewBox="${z(v[i][0] - (b - v[i][2]) / 2)} ${z(v[i][1] - (h - v[i][3]) / 2)} ${b} ${h}"`));
  }
  /** Auswahl unter Bildern: liste = [{ svg, why, ok }], bekommt Buchstaben in gemischter Reihenfolge */
  function bilder(R, t, liste) {
    const l = R.shuffle(liste), svgs = gleichGross(l.map((o) => o.svg));
    const options = l.map((o, i) => ({ v: BU[i], text: BU[i], svg: svgs[i], label: 'Bild ' + BU[i], why: o.why || null }));
    const a = l.map((o, i) => (o.ok ? BU[i] : null)).filter(Boolean);
    const aufgabe = Object.assign({ type: 'choice', shuffle: false, options, a: t.mehrere ? a : a[0] }, t);
    delete aufgabe.mehrere;
    return aufgabe;
  }
  /** Auswahl unter Texten: richtig zuerst, dann [Text, Grund] */
  const worte = (t, a, falsch, fest) => Object.assign({ type: 'choice', shuffle: !fest, options: (fest || [a].concat(falsch.map((f) => f[0]))).map((v) => { const f = falsch.find((x) => x[0] === v); return { v: String(v), text: String(v), why: (f && f[1]) || null }; }), a: String(a) }, t);
  const zahl = (t, a, fehler, unit) => Object.assign({ type: 'input', form: 'int', a }, unit ? { unit } : {}, fehler ? { explain: (g) => { const s = String([].concat(g)[0]).replace(/\D/g, ''); return Object.prototype.hasOwnProperty.call(fehler, s) && Number(s) !== a ? fehler[s] : null; } } : {}, t);
  const drehe = (R, P) => { const f = R.pick(K.D4), Q = P.map(f), mx = Math.min(...Q.map((p) => p[0])), my = Math.min(...Q.map((p) => p[1])); return Q.map(([x, y]) => [x - mx, y - my]); };
  const kasten = (P) => ({ b: Math.max(...P.map((p) => p[0])), h: Math.max(...P.map((p) => p[1])) });
  /** Schritt in Worten: '2 nach rechts und 1 nach unten' */
  const schrittText = (d) => { const l = []; if (d[0]) l.push(`${Math.abs(d[0])} nach ${d[0] > 0 ? 'rechts' : 'links'}`); if (d[1]) l.push(`${Math.abs(d[1])} nach ${d[1] > 0 ? 'unten' : 'oben'}`); return l.join(' und '); };
  const gleichP = (a, b) => key(a) === key(b);

  /* ======================= Prüflogik der eigenen Typen ======================= */
  const zellen = (s) => String(s).split('/').map((z) => z.split(''));
  const gefuellt = (s) => { const out = []; zellen(s).forEach((z, y) => z.forEach((c, x) => { if (c !== '0' && c !== '.') out.push([x, y]); })); return out; };
  const res = (ok, code, wrong, why, mehr) => Object.assign({ ok, code: ok ? 'ok' : code || 'wert', wrong: wrong || [], why: ok ? null : why || null }, mehr || {});
  const liegtAn = (fest, p) => K.nachbarn(p).some((q) => fest.some((r) => gleichP(q, r)));

  const ZELLREGEL = {
    genau(t, g) {
      const soll = zellen(t.solution), wrong = [];
      let fehlt = 0;
      zellen(g).forEach((z, y) => z.forEach((c, x) => { if (c !== soll[y][x]) { if (c === '0') fehlt++; else wrong.push(x + ',' + y); } }));
      return res(!wrong.length && !fehlt, 'wert', wrong, null, { fehlt });
    },
    netz(t, g) {
      const c = K.lies(t.fest).concat(gefuellt(g));
      return res(K.istNetz(c), 'netz', [], 'So landen beim Falten zwei Quadrate auf derselben Seite des Würfels.');
    },
    symmetrisch(t, g) {
      const neu = gefuellt(g), c = K.lies(t.fest).concat(neu);
      return res(neu.length === 1 && liegtAn(K.lies(t.fest), neu[0]) && K.zellAchsen(c).length > 0, 'achse', [], 'Mit diesem Kästchen gibt es keine Linie, an der beide Hälften aufeinanderpassen.');
    },
    umfang(t, g) {
      const neu = gefuellt(g), alt = K.lies(t.fest), um = K.umfang(alt.concat(neu)) - K.umfang(alt);
      return res(neu.length === 1 && liegtAn(alt, neu[0]) && um === t.regel.um, 'umfang', [], `So ${um > 0 ? `wächst der Umfang um ${um}` : um < 0 ? `wird der Umfang um ${-um} kleiner` : 'bleibt der Umfang gleich'}.`);
    },
    flaeche(t, g) {
      const c = gefuellt(g), r = t.regel, n = c.length, u = K.umfang(c);
      if (!K.verbunden(c)) return res(false, 'getrennt', [], 'Deine Figur ist nicht zusammenhängend. Jedes Kästchen muss mit einer ganzen Seite an einem anderen liegen.');
      if (r.rechteck && !K.istRechteck(c)) return res(false, 'form', [], 'Deine Figur ist noch kein Rechteck.');
      if (n !== r.flaeche) return res(false, 'flaeche', [], `Deine Figur hat ${mal(n, 'Kästchen', 'Kästchen')}, gesucht sind ${r.flaeche}.`);
      if (r.umfang && u !== r.umfang) return res(false, 'umfang', [], `Die Zahl der Kästchen stimmt. Der Umfang ist aber ${u}, gesucht ist ${r.umfang}.`);
      return res(true);
    },
    ansichten(t, g) {
      const H = K.plan(g), v = K.vonVorn(H).join('') === t.regel.vorn, r = K.vonRechts(H).join('') === t.regel.rechts;
      if (!v || !r) return res(false, 'ansicht', [], v ? 'Von vorn passt dein Bauplan, von rechts noch nicht.' : r ? 'Von rechts passt dein Bauplan, von vorn noch nicht.' : 'Beide Ansichten passen noch nicht.');
      const mehr = t.regel.wenigste && K.wuerfel(H) > K.wenigste(t.regel.vorn, t.regel.rechts);
      return res(!mehr, 'mehr', [], 'Die Ansichten passen. Es geht aber mit weniger Würfeln.');
    },
  };
  const zellForm = (t, g) => typeof g === 'string' && zellen(g).length === t.zeilen && zellen(g).every((z) => z.length === t.spalten && z.every((c) => /\d/.test(c) && Number(c) <= t.max));

  const alleStuecke = (t, g) => K.stuecke((t.vorgabe || []).concat(g));
  /** Stücke, die weder richtig noch falsch sind: Vorgabe und Achsen */
  const frei = (t) => { const v = K.stuecke(t.vorgabe || []); return (k) => v.has(k) || (t.achsen || []).some((a) => K.stueckPunkte(k).every((p) => K.aufAchse(p, a))); };
  const PUNKTREGEL = {
    stuecke(t, g) {
      const soll = K.stuecke(t.solution), ist = K.stuecke(g), f = frei(t);
      const wrong = Array.from(ist).filter((k) => !soll.has(k) && !f(k)), fehlt = Array.from(soll).filter((k) => !ist.has(k) && !f(k)).length;
      return res(!wrong.length && !fehlt, 'wert', wrong, null, { fehlt });
    },
    geraden(t, g) {
      const soll = t.solution.map((x) => K.gerade(x[0], x[1])), ist = uniq(g.map((x) => K.gerade(x[0], x[1])));
      const wrong = ist.filter((k) => !soll.includes(k)), fehlt = soll.filter((k) => !ist.includes(k)).length;
      return res(!wrong.length && !fehlt, 'wert', wrong, null, { fehlt });
    },
    vieleck(t, g) {
      const v = K.vieleck(alleStuecke(t, g)), r = t.regel;
      if (v.code !== 'ok') return res(false, v.code, [], v.code === 'offen' ? 'Die Figur ist noch nicht geschlossen.' : 'Die Linien kreuzen oder berühren sich. Zeichne nur den Rand einer Figur.');
      const P = v.ecken, n = P.length;
      if (n !== r.ecken) return res(false, 'ecken', [], `Deine Figur hat ${n} Ecken, gesucht ist ein ${r.ecken === 3 ? 'Dreieck' : 'Viereck'}.`);
      if (r.achsen != null && K.achsen(P).length !== r.achsen) { const a = K.achsen(P).length; return res(false, 'achsen', [], a ? `Deine Figur hat ${mal(a, 'Symmetrieachse', 'Symmetrieachsen')}.` : 'Deine Figur hat keine Symmetrieachse.'); }
      if (r.rechte != null && K.rechte(P).length !== r.rechte) { const a = K.rechte(P).length; return res(false, 'rechte', [], a ? `Deine Figur hat ${mal(a, 'rechten Winkel', 'rechte Winkel')}.` : 'Deine Figur hat keinen rechten Winkel.'); }
      if (r.paare != null && K.parallelPaare(P) !== r.paare) { const a = K.parallelPaare(P); return res(false, 'paare', [], a ? 'Bei deiner Figur sind beide Paare gegenüberliegender Seiten parallel.' : 'Bei deiner Figur sind keine zwei Seiten parallel.'); }
      return res(true);
    },
  };
  const punktForm = (t, g) => Array.isArray(g) && g.every((s) => Array.isArray(s) && s.length === 2 && !gleichP(s[0], s[1]) && s.every((p) => p.length === 2 && p.every(Number.isInteger) && p[0] >= 0 && p[1] >= 0 && p[0] <= t.breite && p[1] <= t.hoehe));

  const eindeutig = (t) => ['genau', 'stuecke', 'geraden'].includes(t.regel.art);
  const TYPES = {
    'geo-zellen': {
      lint(t) {
        const bad = [];
        if (!(t.spalten >= 1 && t.spalten <= 7 && t.zeilen >= 1 && t.zeilen <= 7)) bad.push('Feld höchstens 7 mal 7');
        if (![1, 3].includes(t.max)) bad.push('max 1 oder 3');
        ['fest', 'gesperrt'].forEach((k) => { if (t[k] && (zellen(t[k]).length !== t.zeilen || zellen(t[k]).some((z) => z.length !== t.spalten))) bad.push(k + ': falsche Größe'); });
        if (!t.regel || !ZELLREGEL[t.regel.art]) return bad.concat('regel');
        if (!zellForm(t, t.solution)) bad.push('solution: falsche Form');
        else {
          const zu = new Set([t.fest, t.gesperrt].filter(Boolean).reduce((l, s) => l.concat(K.lies(s).map(key)), []));
          if (gefuellt(t.solution).some((p) => zu.has(key(p)))) bad.push('solution liegt auf festen oder gesperrten Feldern');
          if (t.neu && gefuellt(t.solution).length > t.neu) bad.push('solution hat mehr als neu');
        }
        return bad;
      },
      check(t, given) {
        if (!zellForm(t, given)) return res(false, 'format');
        if (!gefuellt(given).length) return res(false, 'leer');
        return ZELLREGEL[t.regel.art](t, given);
      },
      solution: (t) => t.solution,
      wrong(t) {
        const zu = new Set([t.fest, t.gesperrt].filter(Boolean).reduce((l, s) => l.concat(K.lies(s).map(key)), []));
        for (let y = 0; y < t.zeilen; y++) for (let x = 0; x < t.spalten; x++) {
          if (zu.has(x + ',' + y)) continue;
          const g = zellen(t.neu ? zeilen(t.spalten, t.zeilen, () => 0) : t.solution);
          g[y][x] = String((Number(g[y][x]) + 1) % (t.max + 1));
          const s = g.map((z) => z.join('')).join('/'), r = this.check(t, s);
          if (!r.ok && r.code !== 'leer') return s;
        }
        return null;
      },
      solutionText(t) {
        if (t.regel.art === 'genau' && t.max === 3 && !t.darstellung) { const n = t.zeilen; return zellen(t.solution).map((z, i) => (i === 0 ? 'hinten ' : i === n - 1 ? 'vorn ' : 'Mitte ') + z.join(' ')).join(', '); }
        return eindeutig(t) ? 'im Gitter grün gestrichelt' : 'Im Gitter ist eine passende Lösung grün gestrichelt.';
      },
      say(t, r) {
        if (r.wrong.length) return (r.wrong.length === 1 ? 'Ein Feld stimmt noch nicht' : 'Nicht alle Felder stimmen') + ' (orange gestrichelt).' + (r.fehlt ? ' Und es fehlt noch etwas.' : '');
        return 'Es fehlt noch etwas.';
      },
    },
    'geo-punkte': {
      lint(t) {
        const bad = [];
        if (!['strecken', 'geraden'].includes(t.modus)) bad.push('modus');
        if (!(t.breite >= 1 && t.breite <= 6 && t.hoehe >= 1 && t.hoehe <= 6)) bad.push('Feld höchstens 7 mal 7 Punkte');
        if (!t.regel || !PUNKTREGEL[t.regel.art]) return bad.concat('regel');
        if (!punktForm(t, t.solution) || !t.solution.length) bad.push('solution: falsche Form');
        if (t.vorgabe && !punktForm(t, t.vorgabe)) bad.push('vorgabe: falsche Form');
        return bad;
      },
      check(t, given) {
        if (!punktForm(t, given)) return res(false, 'format');
        if (!given.length) return res(false, 'leer');
        return PUNKTREGEL[t.regel.art](t, given);
      },
      solution: (t) => t.solution,
      wrong(t) {
        const l = [t.solution.slice(1), t.solution.concat([[[0, 0], [1, 0]]]), [[[0, 0], [0, 1]]], [[[0, 0], [2, 1]]]].filter((x) => x.length);
        return l.find((x) => { const r = this.check(t, x); return !r.ok; });
      },
      solutionText: (t) => (eindeutig(t) ? 'im Gitter grün gestrichelt' : 'Im Gitter ist eine passende Lösung grün gestrichelt.'),
      say(t, r) {
        const was = t.modus === 'geraden' ? ['Eine Gerade passt', 'Diese Geraden passen'] : ['Ein Teil der Zeichnung passt', 'Einige Teile der Zeichnung passen'];
        if (r.wrong.length) return was[r.wrong.length === 1 ? 0 : 1] + ' noch nicht (orange gestrichelt).' + (r.fehlt ? ' Und es fehlt noch etwas.' : '');
        return t.modus === 'geraden' ? 'Es fehlt noch mindestens eine Gerade.' : 'Es fehlt noch ein Teil der Zeichnung.';
      },
    },
  };
  /** Noch nicht fertig? Text für api.hint, sonst null */
  function hinweis(t, given) {
    if (t.type === 'geo-zellen' && zellForm(t, given)) {
      if (['netz', 'symmetrisch', 'umfang'].includes(t.regel.art)) { const g = gefuellt(given); if (g.length && !g.every((p) => liegtAn(K.lies(t.fest), p))) return `Das neue ${t.regel.art === 'netz' ? 'Quadrat' : 'Kästchen'} muss mit einer ganzen Seite an der Figur liegen.`; }
      if (t.regel.wenigste && ZELLREGEL.ansichten(t, given).code === 'mehr') return 'Passt. Es geht noch mit weniger Würfeln.';
    }
    if (t.type === 'geo-punkte' && t.regel.art === 'vieleck' && punktForm(t, given) && given.length && K.vieleck(alleStuecke(t, given)).code === 'offen') return 'Die Figur ist noch nicht geschlossen.';
    return null;
  }

  /* ======================= 1: Würfelnetze und Kippen ======================= */
  const FALTE = 'Falte in Gedanken. Zwei Quadrate dürfen nicht auf derselben Seite landen.';
  const netzWarum = (s) => {
    const c = K.lies(s);
    if (c.length !== 6) return `Diese Figur hat ${c.length} Quadrate. Ein Würfel hat aber 6 Flächen.`;
    if (K.block(c)) return 'Hier liegen vier Quadrate im Block um einen Punkt. So lässt sich kein Würfel falten.';
    if (K.reihe(c) >= 5) return 'Bei fünf Quadraten in einer Reihe liegen das erste und das fünfte nach dem Falten übereinander.';
    return 'Beim Falten landen hier zwei Quadrate auf derselben Seite. Eine andere Seite bleibt offen.';
  };
  const RING = 'Vier Quadrate in einer Reihe werden der Ring. Die beiden anderen liegen auf verschiedenen Seiten davon und werden Deckel und Boden.';
  const lage = (R, s) => R.pick(K.lagen(s));
  const bildFigur = (s) => S.figur(K.lies(s));
  /** falsche Netze der gewünschten Arten, keine zwei deckungsgleich */
  function falscheNetze(R, arten) {
    const m = K.sechslinge(), out = [];
    arten.forEach((a) => {
      const pool = a === 'zahl' ? K.figuren(5).concat(K.figuren(7).filter((s) => K.reihe(K.lies(s)) <= 4)) : m[a];
      let s = R.pick(pool);
      for (let i = 0; i < 20 && out.includes(s); i++) s = R.pick(pool);
      out.push(s);
    });
    return out;
  }
  function netzFinden(R, k, richtig, falsch, q) {
    const s = R.pick(K.sechslinge()[richtig]);
    return bilder(R, { k, q, tip: k === 'netz-finden-1' ? 'Zähle zuerst: Ein Würfel hat 6 Flächen. ' + FALTE : k === 'netz-finden-2' ? 'Suche einen Ring aus vier Quadraten und dann Deckel und Boden.' : 'Lege ein Feld als Boden fest und klappe die anderen der Reihe nach hoch.',
      sol: richtig === 'vierer' ? RING : 'Alle sechs Seiten werden genau einmal bedeckt. Bei den anderen Figuren liegen zwei Quadrate übereinander.' },
    [{ svg: bildFigur(lage(R, s)), ok: true }].concat(falscheNetze(R, falsch).map((f) => ({ svg: bildFigur(lage(R, f)), why: netzWarum(f) }))));
  }
  function keinNetz(R) {
    const [a, b] = R.sample(K.sechslinge().vierer, 2), [f] = falscheNetze(R, [R.pick(['zahl', 'block', 'lang'])]);
    const why = 'Diese Figur ist ein Würfelnetz: Vier Quadrate werden der Ring, die zwei anderen Deckel und Boden.';
    return bilder(R, { k: 'kein-netz', q: 'Zwei Figuren sind Würfelnetze. Welche Figur ist keins?', tip: 'Zähle die Quadrate. Falte dann in Gedanken: Jede Seite des Würfels muss genau einmal bedeckt sein.', sol: netzWarum(f) },
      [{ svg: bildFigur(lage(R, f)), ok: true }].concat([a, b].map((s) => ({ svg: bildFigur(lage(R, s)), why }))));
  }
  /** Weg von Feld i zu Feld j im Netz (als Feldnummern) */
  function weg(c, i, j) {
    const vor = { [i]: -1 }, l = [i];
    while (l.length) { const n = l.shift(); c.forEach((p, m) => { if (!(m in vor) && K.nachbarn(c[n]).some((q) => gleichP(p, q))) { vor[m] = n; l.push(m); } }); }
    const out = [j];
    while (out[0] !== i) out.unshift(vor[out[0]]);
    return out;
  }
  const nichtGegen = (c, i, j) => (i === j ? 'Das ist die Fläche selbst.' : K.nachbarn(c[i]).some((q) => gleichP(q, c[j])) ? `${BU[i]} und ${BU[j]} haben im Netz eine gemeinsame Kante. Solche Flächen liegen nie gegenüber.`
    : `${BU[i]} und ${BU[j]} stoßen nach dem Falten aneinander. Sie liegen nicht gegenüber.`);
  /** Gegenfläche; welche: 'reihe' (ein Feld dazwischen), 'vierer' (auch Deckel und Boden), 'ecke' (um die Ecke) */
  function gegen(R, k, welche, tippen) {
    const c = K.lies(lage(R, R.pick(K.sechslinge()[welche === 'ecke' ? 'andere' : 'vierer'])));
    const paare = [];
    c.forEach((_, i) => { const j = K.gegenueber(c, i); if (welche === 'vierer' || K.inReihe(c, i, j) === (welche === 'reihe')) paare.push([i, j]); });
    const [i, j] = R.pick(paare), A = BU[i], B = BU[j], w = weg(c, i, j), reihe = K.inReihe(c, i, j);
    const sol = reihe ? `${und(w.map((x) => BU[x]))} liegen in einer Reihe. Zwischen ${A} und ${B} liegt genau ein Feld, also liegen sie gegenüber.`
      : welche === 'vierer' ? `Die Viererreihe ${c.map((_, x) => x).filter((x) => x !== i && x !== j).map((x) => BU[x]).join(', ')} wird der Ring. ${A} und ${B} bleiben als Deckel und Boden übrig.`
        : `Nimm ${A} als Boden. Falte der Reihe nach ${und(w.slice(1).map((x) => BU[x]))} hoch: ${B} kommt genau über ${A} zu liegen.`;
    const tip = welche === 'ecke' ? `Nimm ${A} als Boden und klappe die Nachbarfelder hoch. Welche Fläche landet oben?`
      : tippen ? 'Nachbarfelder im Netz sind nie gegenüber. Geh in der Reihe weiter.' : 'Falte die Viererreihe zum Ring. Was wird Deckel, was wird Boden? Im Ring liegen Flächen gegenüber, die zwei Schritte entfernt sind.';
    const andere = c.map((_, x) => x).filter((x) => x !== j);
    if (!tippen) return worte({ k, q: `Aus dem Netz wird ein Würfel gefaltet. Welche Fläche liegt ${A} gegenüber?`, pic: S.figur(c, { texte: BU }), tip, sol }, B, R.sample(andere.filter((x) => x !== i), 3).map((x) => [BU[x], nichtGegen(c, i, x)]));
    const labels = {}, why = {};
    c.forEach((_, x) => { labels['f' + x] = 'Fläche ' + BU[x]; if (x !== j) why['f' + x] = nichtGegen(c, i, x); });
    return { type: 'tap', k, q: `Aus dem Netz wird ein Würfel gefaltet. Tippe auf die Fläche, die ${A} gegenüberliegt.`, svg: S.figur(c, { texte: BU, hit: true }), a: 'f' + j, labels, why, tip, sol };
  }
  function ergaenzen(R, k, vierer) {
    const pool = K.figuren(5).filter((s) => K.ergaenzungen(K.lies(s)).length && (K.reihe(K.lies(s)) === 4) === vierer);
    const c0 = K.lies(lage(R, R.pick(pool))), m = K.masse(c0), b = Math.max(m.b + 2, 5), h = Math.max(m.h + 2, 5);
    const c = rueck(c0, R.int(1, b - m.b - 1), R.int(1, h - m.h - 1)), loes = K.ergaenzungen(c);
    return { type: 'geo-zellen', k, q: vierer ? 'Setze ein sechstes Quadrat so an, dass ein Würfelnetz entsteht.' : 'Ergänze ein Quadrat, sodass ein Würfelnetz entsteht.', spalten: b, zeilen: h, max: 1, neu: 1, fest: zuFest(c, b, h), regel: { art: 'netz' },
      solution: zuZeilen([R.pick(loes)], b, h),
      tip: vierer ? 'Der Ring ist fertig. Welche Seite des Würfels ist noch offen?' : 'Nimm ein Quadrat in der Mitte als Boden und klappe die anderen hoch. Welche Seite fehlt?',
      sol: vierer ? 'Auf einer Seite der Viererreihe sitzt schon ein Deckel. Das sechste Quadrat gehört auf die andere Seite, an ein beliebiges Feld der Viererreihe.' : 'Es fehlt genau eine Seite des Würfels. An vier Stellen kommt das neue Quadrat dorthin; eine davon siehst du im Gitter.' };
  }
  function deckungsgleich(R) {
    const s = R.pick(K.NETZE), z = lage(R, s), b = R.pick(K.lagen(s).filter((x) => x !== z));
    const c = K.lies(z), wie = [1, 2, 3, 4, 5, 6, 7].find((i) => K.zeig(K.schiebe(c.map(K.D4[i]))) === b);
    // ähnliche Figuren zuerst: gleiche längste Reihe
    const falsch = R.shuffle(K.NETZE.filter((x) => K.normal(x) !== K.normal(s))).sort((x, y) => Math.abs(K.reihe(K.lies(x)) - K.reihe(c)) - Math.abs(K.reihe(K.lies(y)) - K.reihe(c))).slice(0, 3);
    return bilder(R, { k: 'deckungsgleich', q: 'Welches Netz ist deckungsgleich mit diesem Netz?', pic: S.figur(c), tip: 'Deckungsgleich heißt: gleich nach Drehen oder Umklappen. Suche die längste Reihe und schau, wo die übrigen Quadrate ansetzen.',
      sol: `Es ist dieselbe Figur, nur ${wie <= 3 ? 'gedreht' : wie <= 5 ? 'umgeklappt' : 'umgeklappt und gedreht'}. Die anderen passen auch nach Drehen und Umklappen nicht genau auf das Netz.` },
    [{ svg: bildFigur(b), ok: true }].concat(falsch.map((x) => ({ svg: bildFigur(lage(R, x)), why: 'Diese Figur passt auch nach Drehen und Umklappen nicht genau auf das Netz.' }))));
  }
  const HER = { rechts: 'links', links: 'rechts', vorn: 'hinten', hinten: 'vorn' };
  const wuerfelZufall = (R) => { const l = [R.pick([1, 6]), R.pick([2, 5]), R.pick([3, 4])], [o, v, r] = R.shuffle(l); return { o, v, r }; };
  function kippen(R, k, n, frage) {
    const w = wuerfelZufall(R), schritte = [], stand = [w];
    while (schritte.length < n) {
      const letzte = schritte[schritte.length - 1];
      const d = R.pick(Object.keys(HER).filter((x) => x !== HER[letzte] && !(n === 2 && x === letzte) && !(schritte.length > 1 && x === letzte && schritte[schritte.length - 2] === x)));
      schritte.push(d);
      stand.push(K.kippe(stand[stand.length - 1], d));
    }
    const ende = stand[n], a = frage === 'oben' ? ende.o : 7 - ende.o;
    const text = schritte.map((d) => 'nach ' + d), kette = text.length === 2 ? text.join(' und dann ') : text.slice(0, -1).join(', ') + ' und zuletzt ' + text[n - 1];
    const fehler = {};
    range(1, 6).forEach((z) => { if (z !== a) fehler[z] = 7 - z === a ? (frage === 'oben' ? 'Diese Zahl liegt am Ende unten.' : 'Diese Zahl liegt am Ende oben. Gefragt ist die untere.') : 'Prüfe jeden Schritt einzeln: Welche Zahl kommt beim Kippen nach oben?'; });
    return zahl({ k, q: `Gegenüberliegende Zahlen ergeben zusammen 7. Kippe den Würfel ${kette}. Welche Zahl liegt jetzt ${frage}?`, pic: S.wuerfel({ oben: w.o, vorn: w.v, rechts: w.r }),
      tip: `Beim Kippen nach ${schritte[0]} kommt nach oben, was vorher ${HER[schritte[0]]} lag. ` + (n > 2 ? 'Schreibe nach jedem Schritt auf, was oben, vorn und rechts liegt.' : 'Merke dir danach neu, was oben, vorn und rechts liegt.'),
      sol: schritte.map((d, i) => `Nach ${d}: oben ${stand[i + 1].o}, vorn ${stand[i + 1].v}, rechts ${stand[i + 1].r}.`).join(' ') + (frage === 'oben' ? '' : ` Unten liegt 7 − ${ende.o} = ${a}.`) }, a, fehler);
  }
  function augenNetz(R) {
    const c = K.lies(lage(R, R.pick(K.NETZE))), f = K.flaechen(c), paar = R.shuffle([[1, 6], [2, 5], [3, 4]]);
    const wert = f.map((x) => { const p = paar[Math.min(x, 5 - x)]; return p[x < 3 ? 0 : 1]; });
    const zeigen = [0, 1, 2].map((x) => f.indexOf(R.chance(0.5) ? x : 5 - x)), offen = range(0, 5).filter((i) => !zeigen.includes(i)), i = R.pick(offen), a = wert[i], geg = K.gegenueber(c, i);
    return worte({ k: 'augen-netz', q: 'In das Würfelnetz gehören die Zahlen 1 bis 6. Gegenüberliegende Flächen ergeben zusammen 7. Welche Zahl gehört zum Fragezeichen?',
      pic: S.figur(c, { texte: wert.map((x, j) => (j === i ? '?' : zeigen.includes(j) ? x : '')) }), tip: 'Suche zuerst die Fläche, die nach dem Falten gegenüber dem Fragezeichen liegt.', sol: (K.inReihe(c, i, geg) ? `Zwischen der ${7 - a} und dem Fragezeichen liegt in der Reihe genau ein Feld.` : `Beim Falten kommt die ${7 - a} genau gegenüber vom Fragezeichen zu liegen.`) + ` 7 − ${7 - a} = ${a}.` },
    a, offen.filter((j) => j !== i).map((j) => [String(wert[j]), `Die ${wert[j]} gehört gegenüber der ${7 - wert[j]}. Liegt die ${7 - wert[j]} dem Fragezeichen gegenüber?`]), offen.map((j) => wert[j]).sort().map(String));
  }
  function wuerfelbild(R) {
    const c = K.lies(lage(R, R.pick(K.NETZE))), z = R.shuffle(Object.keys(S.ZEICHENNAME)), erlaubt = Array.from(K.wuerfelbilder(c));
    const bild = (k) => { const [o, v, r] = k.split(',').map(Number); return S.wuerfel({ oben: z[o], vorn: z[v], rechts: z[r] }, true); };
    const richtig = R.pick(erlaubt), [o, v, r] = R.pick(erlaubt).split(',').map(Number), g = (i) => K.gegenueber(c, i), N = (i) => S.ZEICHENNAME[z[i]];
    const falsch = [{ svg: bild([o, r, v].join()), why: 'Diese drei Zeichen treffen sich zwar an einer Ecke, aber in der falschen Reihenfolge.' }];
    const p = R.pick(erlaubt).split(',').map(Number);
    [[[p[0], p[1], g(p[1])], [p[1], g(p[1])]], [[p[0], g(p[0]), p[2]], [p[0], g(p[0])]]].forEach(([w, [i, j]]) => falsch.push({ svg: bild(w.join()), why: `${gross(N(i))} und ${N(j)} liegen beim fertigen Würfel gegenüber. Du kannst sie nie zugleich sehen.` }));
    const [i, j, m] = richtig.split(',').map(Number);
    return bilder(R, { k: 'wuerfelbild', q: 'Das Netz wird so gefaltet, dass die Zeichen außen sind. Welcher Würfel kann dabei entstehen?', pic: S.figur(c, { zeichen: z }), tip: 'Schließe zuerst die Würfel aus, bei denen zwei Gegenflächen nebeneinanderliegen.',
      sol: `${gross(`${N(i)}, ${N(j)} und ${N(m)}`)} treffen sich an einer Ecke, und zwar genau in dieser Anordnung.` }, [{ svg: bild(richtig), ok: true }].concat(falsch));
  }
  function anKante(R) {
    const s = K.lies(lage(R, R.pick(K.NETZE))), voll = new Set(s.map(key)), l = [];
    s.forEach((p, i) => Object.keys(K.RICHT).forEach((r) => { if (!voll.has(key([p[0] + K.RICHT[r][0], p[1] + K.RICHT[r][1]]))) { const j = K.anKante(s, i, r); if (weg(s, i, j).length > 3) l.push([i, r, j]); } }));
    const [i, r, j] = R.pick(l), w = weg(s, i, j), labels = {}, why = {};
    s.forEach((_, x) => { labels['f' + x] = 'Fläche ' + BU[x]; if (x !== j) why['f' + x] = x === i ? 'Das ist die Fläche mit der roten Kante selbst.' : x === K.gegenueber(s, i) ? `${BU[x]} liegt ${BU[i]} gegenüber und berührt sie nicht.` : `${BU[x]} stößt an eine andere Kante von ${BU[i]}.`; });
    return { type: 'tap', k: 'kante', q: 'Aus dem Netz wird ein Würfel gefaltet. Welche Fläche stößt dann an die rote Kante? Tippe auf sie.', svg: S.figur(s, { texte: BU, hit: true, rot: [i, r] }), a: 'f' + j, labels, why,
      tip: `Nimm ${BU[i]} als Boden. Welche Fläche steht nach dem Falten an der roten Kante nach oben?`, sol: `Falte der Reihe nach ${und(w.map((x) => BU[x]))}. Zum Schluss trifft ${BU[j]} auf die rote Kante von ${BU[i]}.` };
  }
  const geonetz = [
    (R) => (R.chance(0.6) ? netzFinden(R, 'netz-finden-1', 'vierer', R.sample(['zahl', 'block', 'lang'], 2), 'Welche Figur kannst du zu einem Würfel falten?') : keinNetz(R)),
    (R) => (R.chance(0.5) ? netzFinden(R, 'netz-finden-2', 'vierer', ['falle', R.pick(['falle', 'block'])], 'Welche Figur ist ein Würfelnetz?') : gegen(R, 'gegen-reihe', 'reihe', true)),
    (R) => (R.chance(0.45) ? ergaenzen(R, 'ergaenzen-reihe', true) : gegen(R, 'gegen-wahl', 'vierer', false)),
    (R) => (R.chance(0.55) ? netzFinden(R, 'netz-finden-4', 'andere', ['falle', 'falle', 'falle'], 'Welche Figur ist ein Würfelnetz?') : ergaenzen(R, 'ergaenzen-treppe', false)),
    (R) => (R.chance(0.5) ? gegen(R, 'gegen-ecke', 'ecke', true) : deckungsgleich(R)),
    (R) => (R.chance(0.5) ? kippen(R, 'kippen-2', 2, 'oben') : augenNetz(R)),
    (R) => (R.chance(0.5) ? kippen(R, 'kippen-3', 3, 'oben') : wuerfelbild(R)),
    (R) => (R.chance(0.5) ? kippen(R, 'kippen-lang', R.int(4, 5), R.pick(['oben', 'unten'])) : anKante(R)),
  ];

  /* ======================= 2: Würfelbauten ======================= */
  const SCHWEBT = '\nEs schwebt nichts: Unter jedem Würfel ist ein Würfel oder der Boden.';
  /** Bau aus dem Zufall: voll = jede Deckfläche ganz zu sehen (dann nehmen die Höhen nach vorn und nach rechts nie zu), sonst mindestens halb; nie lauter gleich hohe Säulen */
  function bau(R, W, T, voll, min, ersatz) {
    return suche(300, () => {
      const H = [];
      for (let y = 0; y < T; y++) { H.push([]); for (let x = 0; x < W; x++) { const o = voll ? Math.min(y ? H[y - 1][x] : 3, x ? H[y][x - 1] : 3) : 3; H[y].push(voll ? Math.max(R.int(0, o), R.int(0, o)) : R.int(0, 3)); } }
      return K.ordentlich(H) && uniq([].concat(...H)).length > 1 && K.wuerfel(H) >= min && K.sicht(H) === (voll ? 2 : 1) ? H : null;
    }) || K.plan(ersatz);
  }
  const REIHEN = { 2: ['hinten', 'vorn'], 3: ['hinten', 'in der Mitte', 'vorn'] };
  const gross = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  const reihenText = (H, trenn) => gross(H.map((z, i) => REIHEN[H.length][i] + ' ' + z.join(trenn)).join('; '));
  const zahlen = (l) => und(l.map(String));
  function wuerfelZaehlen(R, k, H, tip) {
    const a = K.wuerfel(H), f = {};
    f[a - K.versteckt(H)] = 'So viele Würfel sind zu sehen. Darunter und dahinter stehen noch weitere.';
    f[H.reduce((n, z) => n + z.filter(Boolean).length, 0)] = 'Du hast die Säulen gezählt. Manche Säulen bestehen aus mehreren Würfeln.';
    return zahl({ k, q: 'Aus wie vielen Würfeln besteht das Gebäude?' + SCHWEBT, pic: S.bau(H), tip, sol: reihenText(H, ' + ') + `. Zusammen ${a}.` }, a, f);
  }
  function bauplan(H, k, tip) {
    return { type: 'geo-zellen', k, q: 'Tippe den Bauplan ein. In jedes Feld gehört die Höhe der Säule.' + SCHWEBT, pic: S.bau(H), spalten: H[0].length, zeilen: H.length, max: 3, beschriftung: { oben: 'hinten', unten: 'vorn' }, regel: { art: 'genau' }, solution: K.planText(H),
      tip, sol: 'Säule für Säule, immer von links nach rechts: ' + reihenText(H, ', ').replace(/^./, (c) => c.toLowerCase()) + '.' };
  }
  function planWahl(R) {
    const H = bau(R, 2, 2, true, 3, '21/10'), t = K.planText(H), l = [{ s: t, ok: true }];
    const dazu = (G, why) => { const s = K.planText(G); if (l.length < 4 && !l.some((x) => x.s === s)) l.push({ s, why }); };
    dazu(H.slice().reverse(), 'Hier sind hinten und vorn vertauscht. Die untere Reihe im Bauplan ist vorn.');
    dazu(H.map((z) => z.slice().reverse()), 'Hier sind links und rechts vertauscht.');
    R.shuffle([[0, 0], [0, 1], [1, 0], [1, 1]]).forEach(([y, x]) => { const G = H.map((z) => z.slice()); G[y][x] += G[y][x] < 3 ? 1 : -1; dazu(G, 'Mindestens eine Säule hat hier eine andere Höhe als im Bild.'); });
    return bilder(R, { k: 'plan-wahl', q: 'Ein Bauplan zeigt jede Säule von oben. Die Zahl nennt ihre Höhe. Welcher Bauplan gehört zum Gebäude?', pic: S.bau(H), tip: 'Achte auf die Pfeile: Die untere Reihe im Bauplan ist vorn. Beginne mit der höchsten Säule.', sol: reihenText(H, ' und ') + '.' },
      l.map((x) => ({ svg: S.plan(K.plan(x.s)), ok: x.ok, why: x.why })));
  }
  function ansichtWahl(R) {
    return suche(200, () => {
      const H = bau(R, 3, 2, true, 6, '322/211'), v = K.vonVorn(H), l = [{ s: v.join(''), ok: true }];
      const dazu = (h, why) => { const s = h.join(''); if (l.length < 4 && h.some(Boolean) && !l.some((x) => x.s === s)) l.push({ s, why }); };
      dazu(v.slice().reverse(), 'Hier sind links und rechts vertauscht.');
      dazu(H[1], 'Das ist nur die vordere Reihe. Dahinter ragen höhere Säulen hervor.');
      dazu(K.vonRechts(H), 'So sieht das Gebäude von rechts aus.');
      dazu(v.map((_, x) => Math.min(3, H[0][x] + H[1][x])), 'Säulen hintereinander werden nicht zusammengezählt.');
      if (l.length < 4 || !H[1].some((h, x) => h < H[0][x])) return null;
      return bilder(R, { k: 'ansicht-wahl', q: 'Wie sieht das Gebäude von vorn aus?', pic: S.bau(H), tip: 'Von vorn siehst du in jeder Spalte die höchste Säule, auch wenn sie hinten steht.', sol: `Die höchsten Säulen sind von links nach rechts ${zahlen(v)} Würfel hoch.` },
        l.map((x) => ({ svg: S.saeulen(x.s.split('').map(Number)), ok: x.ok, why: x.why })));
    });
  }
  const VON = { vorn: K.vonVorn, rechts: K.vonRechts, hinten: (H) => K.vonVorn(H).slice().reverse(), links: (H) => K.vonRechts(H).slice().reverse() };
  function ansichtZeichnen(R, k, H, seite, pic, tip) {
    const a = VON[seite](H), n = a.length, orte = { vorn: null, rechts: ['vorn', 'in der Mitte', 'hinten'], links: ['hinten', 'in der Mitte', 'vorn'], hinten: null }[seite];
    return { type: 'geo-zellen', k, darstellung: 'saeulen', q: `Zeichne die Ansicht von ${seite}.` + (seite === 'rechts' ? ' Vorn liegt dabei links.' : '') + (pic ? '' : '\nDu siehst nur den Bauplan.'), pic: pic || S.plan(H), spalten: n, zeilen: 1, max: 3, regel: { art: 'genau' }, solution: a.join(''), tip,
      sol: orte ? `Die höchste Säule jeder Reihe zählt${seite === 'links' ? '. Von links gesehen liegt die hintere Reihe links' : ''}: ${a.map((h, i) => orte[i] + ' ' + h).join(', ')}.` : seite === 'vorn' ? `Die höchste Säule jeder Spalte zählt, von links nach rechts: ${zahlen(a)}.` : `Von hinten gesehen sind links und rechts vertauscht. Die höchsten Säulen der Spalten sind dann von links nach rechts: ${zahlen(a)}.` };
  }
  /** Bau für eine Ansicht. In der Hälfte der Fälle steht eine höchste Säule nicht ganz hinten oder ganz links: Dann sind höchstens zwei niedrigere Säulen halb verdeckt. */
  function bauAnsicht(R, seite) {
    const quer = R.chance(0.5);
    return suche(400, () => {
      const H = bau(R, 3, 3, !quer, 8, '332/221/110'), a = VON[seite](H);
      if (uniq(a).length < 2) return null;
      const halbe = summe(H.map((z, i) => z.filter((_, x) => K.deckel(H, x, 2 - i) < 2).length)), abkuerzung = (seite === 'vorn' ? H[0] : H.map((z) => z[0]).reverse()).join() === a.join();
      return !quer || (halbe <= 2 && !abkuerzung) ? H : null;
    }) || K.plan('332/221/110');
  }
  const TIPSEITE = { links: 'Stell dich in Gedanken links neben das Gebäude und schau es an. Welche Reihe liegt dann an deiner linken Hand?', hinten: 'Stell dich in Gedanken hinter das Gebäude und schau es an. Welche Spalte liegt dann an deiner linken Hand?', vorn: 'Nimm für jede Spalte die höchste Säule. Zähle Säulen hintereinander nicht zusammen.', rechts: 'Geh in Gedanken nach rechts. Welche Säule ist in jeder Reihe die höchste?' };
  function fehlendeWuerfel(R) {
    return suche(100, () => {
      const T = R.int(2, 3), H = bau(R, 3, T, true, 5, '321/210'), h = Math.max(...H.map((z) => Math.max(...z))), a = K.wuerfel(H), voll = 3 * T * h;
      if (h < 2 || voll - a < 2) return null;
      return zahl({ k: 'fehlende', q: `Wie viele Würfel fehlen, damit ein voller Quader entsteht (3 breit, ${T} tief, ${h} hoch)?` + SCHWEBT, pic: S.bau(H), tip: 'Wie viele Würfel hat der volle Quader? Wie viele sind schon da?',
        sol: `Voll wären es ${h} Schichten mit je ${3 * T} Würfeln, also ${voll}. Da sind ${a}. ${voll} − ${a} = ${voll - a}.` }, voll - a, { [a]: 'So viele Würfel sind schon da. Gefragt ist, wie viele noch fehlen.', [voll]: 'So viele Würfel hat der volle Quader. Einige davon sind schon da.' });
    });
  }
  function versteckt(R) {
    return suche(200, () => {
      const H = bau(R, 3, R.int(2, 3), R.chance(0.5), 7, '322/211'), a = K.versteckt(H), n = K.wuerfel(H);
      if (a < 1 || a > 8) return null;
      return zahl({ k: 'versteckt', q: 'Wie viele Würfel sind im Bild gar nicht zu sehen?' + SCHWEBT, pic: S.bau(H), tip: 'Zähle zuerst alle Würfel. Zähle dann die, von denen du mindestens ein Stück siehst.', sol: `Es sind ${n} Würfel, ${n - a} davon siehst du. ${n} − ${n - a} = ${a}.` }, a,
        { [n]: 'So viele Würfel sind es insgesamt. Einige davon siehst du.', [n - a]: 'So viele Würfel sind zu sehen. Gefragt sind die anderen.' });
    });
  }
  function planZuAnsichten(R, wenig) {
    const H = suche(100, () => { const X = range(0, 2).map(() => range(0, 2).map(() => R.int(0, 3))); return K.vonVorn(X).every(Boolean) && K.vonRechts(X).every(Boolean) && new Set(K.vonVorn(X)).size > 1 && new Set(K.vonRechts(X)).size > 1 ? X : null; }) || K.plan('020/300/001');
    const v = K.vonVorn(H), r = K.vonRechts(H), n = K.wenigste(v.join(''), r.join('')), M = K.sparplan(v.join(''), r.join(''));
    const regel = { art: 'ansichten', vorn: v.join(''), rechts: r.join('') };
    if (wenig) regel.wenigste = true;
    return { type: 'geo-zellen', k: wenig ? 'plan-wenig' : 'plan-ansichten', q: wenig ? 'Tippe einen Bauplan ein, der zu beiden Ansichten passt. Nimm so wenige Würfel wie möglich.' : 'Tippe einen Bauplan ein, der zu beiden Ansichten passt.', pic: S.ansichten(v, r), spalten: 3, zeilen: 3, max: 3, beschriftung: { oben: 'hinten', unten: 'vorn' }, regel, solution: K.planText(M),
      tip: wenig ? 'Eine Säule kann für beide Ansichten zugleich zählen. Fang mit den höchsten an.' : 'Bei der Ansicht von rechts liegt vorn links. Kein Feld darf höher sein als die Ansicht seiner Spalte und die seiner Reihe.',
      sol: wenig ? `Mit ${n} Würfeln geht es: Jede Säule zählt, wo es möglich ist, für ihre Spalte und für ihre Reihe.` : 'In jeder Spalte stimmt die höchste Säule mit der Ansicht von vorn überein, in jeder Reihe mit der Ansicht von rechts. Es gibt noch andere passende Baupläne.' };
  }
  const geobau = [
    (R) => (R.chance(0.5) ? wuerfelZaehlen(R, 'zaehlen-1', bau(R, 2, 2, true, 3, '21/10'), 'Wie hoch ist jede Säule? Zähle Säule für Säule.') : planWahl(R)),
    (R) => (R.chance(0.6) ? wuerfelZaehlen(R, 'zaehlen-2', bau(R, 3, 2, true, 5, '221/110'), 'Zähle erst die hintere Reihe, dann die vordere.') : bauplan(bau(R, 2, 2, true, 3, '31/11'), 'bauplan-2', 'Achte auf die Pfeile: Die untere Reihe im Bauplan ist vorn.')),
    (R) => (R.chance(0.5) ? bauplan(bau(R, 3, 2, true, 6, '321/210'), 'bauplan-3', 'Fang hinten links an. Auf einem leeren Feld bleibt die 0.') : ansichtWahl(R)),
    (R) => { const s = R.pick(['vorn', 'rechts']), H = bauAnsicht(R, s); return ansichtZeichnen(R, 'ansicht-' + s, H, s, S.bau(H), TIPSEITE[s]); },
    (R) => (R.chance(0.5) ? bauplan(bau(R, 3, 3, true, 9, '333/221/210'), 'bauplan-5', 'Arbeite Reihe für Reihe von hinten nach vorn.') : fehlendeWuerfel(R)),
    (R) => { const T = R.int(2, 3), H = bau(R, 3, T, false, 7, '312/201'); return R.chance(0.5) ? wuerfelZaehlen(R, 'zaehlen-6', H, 'Manche Säulen sind halb verdeckt. Die Deckfläche verrät die Höhe.') : bauplan(H, 'bauplan-6', 'Beginne mit den Säulen, deren Deckfläche du ganz siehst.'); },
    (R) => {
      if (R.chance(0.5)) return versteckt(R);
      const s = R.pick(['rechts', 'links', 'hinten']), H = suche(50, () => { const X = range(0, 2).map(() => range(0, 2).map(() => R.int(0, 3))), a = VON[s](X); return a.every(Boolean) && a.join() !== a.slice().reverse().join() ? X : null; }) || K.plan('213/112/010');
      return ansichtZeichnen(R, 'ansicht-plan', H, s, null, s === 'rechts' ? 'Suche in jeder Reihe die größte Zahl. Beginne mit der vorderen Reihe, sie liegt in der Ansicht links.' : TIPSEITE[s]);
    },
    (R) => planZuAnsichten(R, R.chance(0.5)),
  ];

  /* ======================= 3: Spiegeln und Symmetrieachsen ======================= */
  /** Grundfiguren (Punkte im Gitter), nach Zahl der Symmetrieachsen */
  const HAUS = [[0, 2], [2, 0], [4, 2], [4, 5], [0, 5]];
  const FIGUREN = {
    1: [HAUS, [[2, 0], [4, 2], [3, 2], [3, 5], [1, 5], [1, 2], [0, 2]], [[1, 0], [3, 0], [4, 3], [0, 3]], [[2, 0], [4, 2], [2, 6], [0, 2]], [[2, 0], [4, 5], [0, 5]], [[0, 0], [6, 0], [6, 2], [4, 2], [4, 5], [2, 5], [2, 2], [0, 2]],
      [[0, 0], [2, 2], [4, 0], [4, 4], [0, 4]], [[0, 0], [4, 0], [4, 3], [2, 5], [0, 3]], [[0, 0], [1, 0], [1, 3], [3, 3], [3, 0], [4, 0], [4, 4], [0, 4]], [[3, 0], [5, 2], [4, 2], [6, 5], [0, 5], [2, 2], [1, 2]], [[2, 0], [3, 2], [3, 4], [4, 5], [0, 5], [1, 4], [1, 2]]],
    2: [[[0, 0], [4, 0], [4, 2], [0, 2]], [[0, 0], [6, 0], [6, 2], [0, 2]], [[0, 0], [6, 0], [6, 4], [0, 4]], [[2, 0], [4, 3], [2, 6], [0, 3]], [[1, 0], [4, 0], [5, 2], [4, 4], [1, 4], [0, 2]], [[0, 0], [1, 0], [1, 2], [3, 2], [3, 0], [4, 0], [4, 6], [3, 6], [3, 4], [1, 4], [1, 6], [0, 6]],
      [[0, 2], [2, 0], [2, 1], [4, 1], [4, 0], [6, 2], [4, 4], [4, 3], [2, 3], [2, 4]], [[1, 0], [5, 0], [6, 1], [6, 3], [5, 4], [1, 4], [0, 3], [0, 1]]],
    4: [[[0, 0], [4, 0], [4, 4], [0, 4]], [[3, 0], [6, 3], [3, 6], [0, 3]], [[2, 0], [4, 0], [4, 2], [6, 2], [6, 4], [4, 4], [4, 6], [2, 6], [2, 4], [0, 4], [0, 2], [2, 2]], [[2, 0], [4, 0], [6, 2], [6, 4], [4, 6], [2, 6], [0, 4], [0, 2]], [[3, 0], [4, 2], [6, 3], [4, 4], [3, 6], [2, 4], [0, 3], [2, 2]]],
    0: [[[1, 0], [5, 0], [4, 2], [0, 2]], [[2, 0], [6, 0], [4, 3], [0, 3]], [[1, 0], [6, 0], [5, 4], [0, 4]], [[0, 0], [3, 0], [3, 2], [5, 2], [5, 3], [2, 3], [2, 1], [0, 1]], [[0, 0], [5, 0], [0, 3]], [[0, 0], [4, 0], [4, 2], [0, 4]], [[0, 0], [3, 0], [5, 2], [5, 4], [2, 4], [0, 2]]],
    schraeg: [[[0, 0], [4, 0], [4, 2], [2, 2], [2, 4], [0, 4]], [[0, 0], [3, 0], [6, 6], [0, 3]], [[1, 1], [5, 0], [5, 5], [0, 5]], [[0, 0], [4, 0], [0, 4]]],
  };
  const achsWort = (a) => { const [x, y] = K.richtung(a[0], a[1]); return x === 0 ? 'senkrechte' : y === 0 ? 'waagerechte' : 'schräge'; };
  const vieleckBild = (P, mehr) => { const m = kasten(P); return S.gitterbild(Object.assign({ b: m.b, h: m.h, vielecke: [{ P }] }, mehr || {})); };
  const halb = (p) => [p[0] / 2, p[1] / 2];
  function achseWahl(R) {
    const P = suche(100, () => { const Q = drehe(R, R.pick(FIGUREN[1])); return K.achsen(Q).length === 1 && achsWort(K.achsen(Q)[0]) !== 'schräge' ? Q : null; }), m = kasten(P), a = K.achsen(P)[0];
    const senk = achsWort(a) === 'senkrechte', mx = m.b / 2, my = m.h / 2, richtig = a.map(halb);
    const falsch = [[[0, my], [m.b, my]], [[mx, 0], [mx, m.h]]][senk ? 0 : 1], neben = senk ? [[mx - 1, 0], [mx - 1, m.h]] : [[0, my - 1], [m.b, my - 1]];
    const l = [[falsch, 'Klappst du hier um, liegen die beiden Hälften nicht genau aufeinander.'], R.pick([[[[0, m.h], [m.b, 0]], 'An der schrägen Linie liegen die Hälften nach dem Umklappen nicht aufeinander.'], [[[0, 0], [m.b, m.h]], 'An der schrägen Linie liegen die Hälften nach dem Umklappen nicht aufeinander.']]), [neben, 'Diese Linie läuft nicht durch die Mitte. Eine Seite steht beim Umklappen über.']];
    const bild = (g) => vieleckBild(P, { geraden: [{ p: g[0], q: g[1], art: 'achse' }], luft: 24 });
    return bilder(R, { k: 'achse-wahl', q: 'Bei welchem Bild ist die gestrichelte Linie eine Symmetrieachse?', tip: 'Klappe die Figur in Gedanken an der Linie zusammen. Liegen beide Hälften genau aufeinander?', sol: 'Hier hat jeder Punkt auf der anderen Seite einen Partner im gleichen Abstand zur Linie.' },
      [{ svg: bild(richtig), ok: true }].concat(l.map(([g, why]) => ({ svg: bild(g), why }))));
  }
  /** zusammenhängende Kästchenfigur ohne Loch aus n Kästchen im Feld b × h */
  function figurZufall(R, n, b, h) {
    return suche(200, () => {
      const c = [[R.int(0, b - 1), R.int(0, h - 1)]];
      while (c.length < n) { const l = K.rand(c).filter(([x, y]) => x >= 0 && y >= 0 && x < b && y < h); if (!l.length) return null; c.push(R.pick(l)); }
      return K.hatLoch(c) ? null : c;
    });
  }
  function zellenSpiegeln(R, k, waage, n) {
    const l = waage ? R.int(4, 5) : 3, q = waage ? 3 : R.int(3, 4), b = waage ? l : 6, h = waage ? 6 : q; // halbes Feld l × q
    const nah = R.chance(0.6), erste = R.chance(0.7); // liegt die Figur an der Achse, liegt sie links oder oben
    const c = suche(200, () => { const f = figurZufall(R, n, l, q); if (!f) return null; const an = f.some((p) => (waage ? p[1] === 2 : p[0] === 2)); return an === nah ? f : null; }) || figurZufall(R, n, l, q);
    const ort = erste ? c : c.map((p) => (waage ? [p[0], 5 - p[1]] : [5 - p[0], p[1]])), bild = ort.map((p) => (waage ? [p[0], 5 - p[1]] : [5 - p[0], p[1]]));
    const da = (x, y) => ((waage ? y : x) < 3) === erste;
    return { type: 'geo-zellen', k, q: `Spiegle die Figur ${waage ? (erste ? 'nach unten' : 'nach oben') : (erste ? 'nach rechts' : 'nach links')}. Tippe die Kästchen des Spiegelbilds an.`, spalten: b, zeilen: h, max: 1, fest: zuFest(ort, b, h), gesperrt: zeilen(b, h, (x, y) => (da(x, y) ? '#' : '.')), achse: { art: waage ? 'w' : 's', c: 3 }, regel: { art: 'genau' }, solution: zuZeilen(bild, b, h),
      tip: waage ? 'Fang mit der Zeile an, die der Achse am nächsten ist.' : ort.some((p) => p[0] === 2 || p[0] === 3) ? 'Was direkt an der Achse liegt, liegt auch im Spiegelbild direkt an der Achse.' : 'Zähle, wie viele Kästchen zwischen der Figur und der Achse frei bleiben. Auf der anderen Seite bleiben genauso viele frei.',
      sol: waage ? 'Jedes Kästchen bleibt in seiner Spalte und behält seinen Abstand zur Achse.' : 'Jedes Kästchen bleibt in seiner Zeile und behält seinen Abstand zur Achse.' };
  }
  const achsText = (P) => {
    const l = K.achsen(P).map(achsWort);
    if (!l.length) return P.length === 4 && K.parallelPaare(P) === 2 ? 'Beim Umklappen neigen sich die schrägen Seiten andersherum. Keine Linie passt.' : 'Keine Linie passt: Beim Umklappen liegen die Hälften nie genau aufeinander.';
    if (l.length === 1) return `Nur die ${l[0]} Linie durch die Mitte passt.`;
    if (l.length === 2) return l.includes('schräge') ? 'Nur die beiden schrägen Linien durch die Mitte passen.' : 'Es passen die senkrechte und die waagerechte Linie durch die Mitte, aber keine schräge.';
    return 'Es passen die senkrechte, die waagerechte und die beiden schrägen Linien durch die Mitte.';
  };
  const ANZAHL = [0, 1, 2, 4].map(String);
  const anzahlWahl = (t, a) => worte(t, a, ANZAHL.filter((x) => Number(x) !== a).map((x) => [x, Number(x) > a ? 'Mindestens eine deiner Linien ist keine Symmetrieachse. Klappe sie in Gedanken nach.' : 'Es gibt noch mehr Symmetrieachsen.']), ANZAHL);
  function achsenZaehlen(R, k, arten, tip) {
    const P = drehe(R, R.pick(FIGUREN[R.pick(arten)]));
    return anzahlWahl({ k, q: 'Wie viele Symmetrieachsen hat die Figur?', pic: vieleckBild(P), tip, sol: achsText(P) }, K.achsen(P).length);
  }
  function rechteckAchsen(R) {
    const b = R.int(2, 6), h = R.pick(range(1, 6).filter((x) => x !== b));
    return anzahlWahl({ k: 'rechteck-achsen', q: 'Wie viele Symmetrieachsen hat ein Rechteck, das kein Quadrat ist?', pic: vieleckBild([[0, 0], [b, 0], [b, h], [0, h]]), tip: 'Falte in Gedanken an der Diagonale. Liegen die Ecken dann aufeinander?', sol: 'Es passen die senkrechte und die waagerechte Linie durch die Mitte. Die Diagonalen sind keine Achsen.' }, 2);
  }
  const ACHSNAME = { s: 'senkrechten', w: 'waagerechten', d: 'schrägen', e: 'schrägen' };
  /** kein spitzer Zacken: alle Winkel mindestens etwa 25° (grenze 50: 45°) */
  const stumpf = (P, grenze) => P.every((p, i) => { const u = K.von(p, K.im(P, i - 1)), v = K.von(p, K.im(P, i + 1)), s = K.skalar(u, v); return s <= 0 || s * s * 100 <= (grenze || 82) * K.skalar(u, u) * K.skalar(v, v); });
  const spiegelAufgabe = (t, V, a, zu, mehr) => { const v = K.strecken(V, zu), b = v.map((s) => s.map((p) => K.spiegle(p, a))); return Object.assign({ type: 'geo-punkte', modus: 'strecken', breite: 6, hoehe: 6, vorgabe: v, achsen: [a], regel: { art: 'stuecke' }, solution: b }, t, mehr || {}); };
  /** Streckenzug von Achse zu Achse, der mit seinem Spiegelbild ein sauberes Vieleck ergibt */
  function zug(R, a, n) {
    const alle = [];
    for (let x = 0; x <= 6; x++) for (let y = 0; y <= 6; y++) alle.push([x, y]);
    const auf = alle.filter((p) => K.aufAchse(p, a)), wert = (p) => (a.art === 's' ? a.c - p[0] : a.art === 'w' ? a.c - p[1] : a.art === 'd' ? p[0] + a.c - p[1] : a.c - p[0] - p[1]);
    const s = R.pick([1, -1]), seite = alle.filter((p) => wert(p) * s > 0);
    return suche(3000, () => {
      const V = [R.pick(auf)].concat(range(1, n).map(() => R.pick(seite)), [R.pick(auf)]);
      if (gleichP(V[0], V[n + 1])) return null;
      const st = K.strecken(V), alleS = st.concat(st.map((x) => x.map((p) => K.spiegle(p, a)))), v = K.vieleck(K.stuecke(alleS));
      const n2 = K.ecken(V.concat(V.slice(1, -1).reverse().map((p) => K.spiegle(p, a)))).length;
      return v.code === 'ok' && v.ecken.length === n2 && n2 >= 2 * n && K.stuecke(st).size * 2 === K.stuecke(alleS).size && K.flaeche2(v.ecken) >= 16 && stumpf(v.ecken) ? V : null;
    });
  }
  function streckenErgaenzen(R, k, a, n, tip, sol) {
    const V = zug(R, a, n);
    return V && spiegelAufgabe({ k, q: `Die Figur ist nur halb fertig. Ergänze sie an der ${ACHSNAME[a.art]} Achse zu einer achsensymmetrischen Figur.`, tip, sol }, V, a, false);
  }
  /** Vieleck mit n Ecken, das ganz neben der Achse liegt ('abstand') oder sie überquert ('ueber') */
  function vieleckSpiegeln(R, k, wie, tip, sol) {
    const a = { art: R.pick(['s', 'w']), c: 3 }, n = R.int(3, 4), i = a.art === 's' ? 0 : 1, vorn = R.chance(0.5);
    const P = suche(3000, () => {
      const Q = range(1, n).map(() => [R.int(0, 6), R.int(0, 6)]), l = Q.map((p) => p[i]);
      if (wie === 'abstand' ? !l.every((x) => (vorn ? x < 3 : x > 3)) : !(l.some((x) => x < 3) && l.some((x) => x > 3) && l.every((x) => x > 0 && x < 6))) return null;
      if (wie === 'abstand' && new Set(l).size < 2) return null;
      const st = K.stuecke(K.strecken(Q, true)), v = K.vieleck(st), bild = K.stuecke(K.strecken(Q.map((p) => K.spiegle(p, a)), true));
      return v.code === 'ok' && v.ecken.length === n && K.flaeche2(Q) >= (wie === 'abstand' ? 4 : 8) && stumpf(Q) && Array.from(bild).filter((x) => st.has(x)).length === 0 ? Q : null;
    });
    return P && spiegelAufgabe({ k, q: `Spiegle die Figur an der ${ACHSNAME[a.art]} Achse.`, tip, sol: typeof sol === 'function' ? sol(a.art === 's') : sol }, P, a, true);
  }
  function achsenZeichnen(R, k, arten, tip) {
    const P0 = suche(50, () => { const Q = drehe(R, R.pick(FIGUREN[R.pick(arten)])), m = kasten(Q); return K.achsen(Q).every((x) => K.gitterpunkte(K.gerade(x[0], x[1], true), m.b, m.h).length > 1) ? Q : null; }), m = kasten(P0);
    const b = Math.min(6, m.b + 1), h = Math.min(6, m.h + 1), P = rueck(P0, R.int(0, b - m.b), R.int(0, h - m.h));
    const solution = K.achsen(P).map((x) => { const l = K.gitterpunkte(K.gerade(x[0], x[1], true), b, h); return [l[0], l[l.length - 1]]; });
    return { type: 'geo-punkte', k, q: 'Zeichne alle Symmetrieachsen ein. Zwei Gitterpunkte legen eine Gerade fest.', modus: 'geraden', breite: b, hoehe: h, vorgabe: K.strecken(P, true), regel: { art: 'geraden' }, solution, tip, sol: achsText(P) };
  }
  function kaestchenDazu(R) {
    return suche(400, () => {
      const c0 = figurZufall(R, R.int(4, 6), 4, 4);
      if (!c0 || K.zellAchsen(c0).length) return null;
      const m = K.masse(K.schiebe(c0)), b = m.b + 2, h = m.h + 2, c = rueck(K.schiebe(c0), 1, 1), l = K.rand(c).map((q) => [q, K.zellAchsen(c.concat([q]))]).filter((x) => x[1].length);
      if (!l.length || l.length > 3) return null;
      const wort = { s: 'senkrechte', w: 'waagerechte', d: 'schräge', e: 'schräge' }, arten = l.map((x) => uniq(x[1].map((y) => wort[y])).join(' und eine '));
      return { type: 'geo-zellen', k: 'kaestchen-dazu', q: 'Setze ein Kästchen an die Figur, sodass sie achsensymmetrisch wird.', spalten: b, zeilen: h, max: 1, neu: 1, fest: zuFest(c, b, h), regel: { art: 'symmetrisch' }, solution: zuZeilen([l[0][0]], b, h),
        tip: 'Suche eine Linie, an der fast alles zusammenpasst. Denke auch an schräge Achsen.',
        sol: l.length === 1 ? `Es gibt nur einen passenden Platz. So entsteht eine ${arten[0]} Achse.` : `Es gibt ${l.length} passende Plätze. Der eingezeichnete ergibt eine ${arten[0]} Achse.` };
    });
  }
  function kaestchenWeg(R) {
    return suche(600, () => {
      const c = figurZufall(R, R.int(6, 8), 4, 4);
      if (!c || K.zellAchsen(c).length) return null;
      const f = K.schiebe(c), ohne = (i) => f.filter((_, j) => j !== i), l = f.map((_, i) => i).filter((i) => K.zellAchsen(ohne(i)).length);
      if (l.length !== 1 || !K.verbunden(ohne(l[0]))) return null;
      const labels = {}, art = K.zellAchsen(ohne(l[0]))[0];
      f.forEach(([x, y], i) => { labels['f' + i] = `Reihe ${y + 1}, Spalte ${x + 1}`; });
      return { type: 'tap', k: 'kaestchen-weg', q: 'Ein Kästchen ist zu viel. Tippe auf das Kästchen, das weg muss, damit die Figur achsensymmetrisch wird.', svg: S.figur(f, { hit: true }), a: 'f' + l[0], labels,
        tip: 'Suche eine Linie, an der fast alles zusammenpasst. Welches Kästchen hat dort keinen Partner?', sol: `Ohne dieses Kästchen hat die Figur eine ${{ s: 'senkrechte', w: 'waagerechte', d: 'schräge', e: 'schräge' }[art]} Symmetrieachse.` };
    });
  }
  function zweiAchsen(R) {
    const ax = [{ art: 's', c: 3 }, { art: 'w', c: 3 }];
    const V = suche(3000, () => {
      const Q = [[3, R.int(0, 2)]].concat(range(1, R.int(1, 2)).map(() => [R.int(0, 2), R.int(0, 2)]), [[R.int(0, 2), 3]]), st = K.strecken(Q);
      if (Q.some((p, i) => i && gleichP(p, Q[i - 1]))) return null;
      const z = st.concat(st.map((x) => x.map((p) => K.spiegle(p, ax[0])))), alle = z.concat(z.map((x) => x.map((p) => K.spiegle(p, ax[1])))), v = K.vieleck(K.stuecke(alle));
      return v.code === 'ok' && K.stuecke(st).size * 4 === K.stuecke(alle).size && v.ecken.length >= 4 * (Q.length - 2) && K.flaeche2(v.ecken) >= 16 && stumpf(v.ecken) ? Q : null;
    });
    if (!V) return null;
    const v = K.strecken(V), re = v.map((x) => x.map((p) => K.spiegle(p, ax[0]))), solution = re.concat(v.concat(re).map((x) => x.map((p) => K.spiegle(p, ax[1]))));
    return { type: 'geo-punkte', k: 'zwei-achsen', q: 'Spiegle an beiden Achsen, bis die Figur geschlossen ist.', modus: 'strecken', breite: 6, hoehe: 6, vorgabe: v, achsen: ax, regel: { art: 'stuecke' }, solution, tip: 'Spiegle erst nach rechts und dann alles zusammen nach unten.', sol: 'Aus einem Viertel werden vier gleiche Teile. Jeder Punkt behält seinen Abstand zu beiden Achsen.' };
  }
  /** Vieleck mit Eigenschaft zeichnen; eine Seite ist vorgegeben */
  function freiesVieleck(R, k, q, P, regel, tip, sol) {
    const m = kasten(P), Q = rueck(P, R.int(0, 6 - m.b), R.int(0, 6 - m.h)), s = K.strecken(Q, true), i = R.int(0, s.length - 1);
    return { type: 'geo-punkte', k, q: q + ' Die blaue Seite gehört schon dazu.', modus: 'strecken', breite: 6, hoehe: 6, vorgabe: [s[i]], regel: Object.assign({ art: 'vieleck', ecken: P.length }, regel), solution: s.filter((_, j) => j !== i), tip, sol };
  }
  function achsenVieleck(R) {
    const art = R.pick(['v1', 'v1', 'v2', 'd1']);
    const P = drehe(R, suche(300, () => {
      const w = R.int(1, 3), u = R.int(1, 3), v = R.int(1, 5), y = R.int(1, 5);
      const Q = art === 'd1' ? [[w, 0], [2 * w, v], [0, v]] : art === 'v2' ? (R.chance(0.5) ? [[0, 0], [v, 0], [v, y], [0, y]] : [[w, 0], [2 * w, u], [w, 2 * u], [0, u]]) : R.chance(0.6) ? [[w, 0], [2 * w, u], [w, u + v], [0, u]] : [[3 - w, 0], [3 + w, 0], [3 + u, y], [3 - u, y]];
      return K.ecken(Q).length === Q.length && kasten(Q).b <= 6 && kasten(Q).h <= 6 && K.achsen(Q).length === { v1: 1, v2: 2, d1: 1 }[art] && K.flaeche2(Q) >= 6 && stumpf(Q) ? Q : null;
    }) || [[1, 0], [2, 2], [1, 6], [0, 2]]);
    if (art === 'v2') return freiesVieleck(R, 'vieleck-achsen', 'Zeichne ein Viereck mit genau zwei Symmetrieachsen.', P, { achsen: 2 }, 'Ein Quadrat hat vier. Bei welchen Vierecken bleiben nur zwei übrig?', 'Zwei Achsen haben ein Rechteck, das kein Quadrat ist, und ein schief gedrücktes Quadrat, bei dem alle Seiten gleich lang bleiben.');
    if (art === 'd1') return freiesVieleck(R, 'vieleck-achsen', 'Zeichne ein Dreieck mit genau einer Symmetrieachse.', P, { achsen: 1 }, 'Zwei Seiten müssen gleich lang sein. Wo muss dann die dritte Ecke liegen?', 'Zwei Seiten sind gleich lang. Die Achse läuft durch die Ecke zwischen ihnen und durch die Mitte der dritten Seite.');
    const A = K.achsen(P)[0]; // Punkte mit verdoppelten Koordinaten
    return freiesVieleck(R, 'vieleck-achsen', 'Zeichne ein Viereck mit genau einer Symmetrieachse.', P, { achsen: 1 }, 'Ein Rechteck hat zwei. Verschiebe zwei Ecken so, dass nur eine Achse bleibt.', P.some((p) => K.kreuz(K.von(A[0], A[1]), K.von(A[0], [2 * p[0], 2 * p[1]])) === 0) ? 'Die eingezeichnete Figur ist ein Drachen: Ihre einzige Achse läuft durch zwei gegenüberliegende Ecken.' : 'Bei der eingezeichneten Figur sind nur zwei Seiten parallel. Ihre einzige Achse läuft durch die Mitten dieser beiden Seiten.');
  }
  const BUCHTIP = 'Setze zuerst die Eckpunkte: gleiche Höhe, gleicher Abstand zur Achse.';
  const geosym = [
    (R) => (R.chance(0.5) ? achseWahl(R) : zellenSpiegeln(R, 'zellen-senkrecht', false, R.int(3, 5))),
    (R) => (R.chance(0.5) ? zellenSpiegeln(R, 'zellen-waagerecht', true, R.int(4, 6)) : achsenZaehlen(R, 'achsen-zaehlen-2', [0, 1, 1, 2], 'Probiere senkrecht, waagerecht und schräg.')),
    (R) => (R.chance(0.6) ? streckenErgaenzen(R, 'ergaenzen-senkrecht', { art: 's', c: 3 }, R.int(2, 3), BUCHTIP, 'Jeder Eckpunkt bleibt auf seiner Höhe und hat auf der anderen Seite denselben Abstand zur Achse.')
      : R.chance(0.3) ? rechteckAchsen(R) : achsenZaehlen(R, 'achsen-zaehlen-3', [1, 2, 2, 4], 'Falte in Gedanken senkrecht, waagerecht und an den Diagonalen. Prüfe jedes Mal, ob die Ecken aufeinanderliegen.')),
    (R) => (R.chance(0.5) ? vieleckSpiegeln(R, 'spiegeln-abstand', 'abstand', 'Die Figur berührt die Achse nicht. Das Spiegelbild berührt sie auch nicht. Zähle bei jeder Ecke den Abstand.', 'Abstand 1 bleibt Abstand 1, Abstand 3 bleibt Abstand 3. Nur die Seite wechselt.') : achsenZeichnen(R, 'achsen-zeichnen-4', [1, 2, 2], 'Suche Linien durch gegenüberliegende Ecken und durch die Mitten von Seiten.')),
    (R) => (R.chance(0.6) ? vieleckSpiegeln(R, 'spiegeln-ueber', 'ueber', 'Auch die Punkte hinter der Achse wechseln die Seite. Nimm dir Ecke für Ecke vor.', (s) => (s ? 'Liegt eine Ecke ein Kästchen rechts der Achse, liegt ihr Bild ein Kästchen links davon, auf gleicher Höhe.' : 'Liegt eine Ecke ein Kästchen über der Achse, liegt ihr Bild ein Kästchen darunter, genau gegenüber.')) : achsenZaehlen(R, 'achsen-zaehlen-5', [0, 0, 'schraeg', 2], 'Achte darauf, wohin die schrägen Seiten beim Umklappen zeigen.')),
    (R) => { if (R.chance(0.45)) return achsenZeichnen(R, 'achsen-zeichnen-6', [4, 4, 4, 'schraeg'], 'Prüfe alle Richtungen: senkrecht, waagerecht und beide Diagonalen.'); const a = R.pick([{ art: 'd', c: 0 }, { art: 'e', c: 6 }]); return streckenErgaenzen(R, 'ergaenzen-schraeg', a, R.int(1, 2), a.art === 'd' ? 'Drei nach rechts wird an dieser Achse drei nach unten.' : 'Drei nach rechts wird an dieser Achse drei nach oben.', `An der schrägen Achse wird aus waagerecht senkrecht: Rechts und ${a.art === 'd' ? 'unten' : 'oben'} tauschen die Rollen.`); },
    (R) => (R.chance(0.55) ? kaestchenDazu(R) : kaestchenWeg(R)),
    (R) => (R.chance(0.5) ? zweiAchsen(R) : achsenVieleck(R)),
  ];

  /* ======================= 4: Vergrößern und Verkleinern ======================= */
  const strecke = (P, z, n) => P.map(([x, y]) => [x * z / n, y * z / n]);
  const seiten = (P) => P.map((p, i) => K.von(p, K.im(P, i + 1)));
  const laengen = (P) => seiten(P).map(([x, y]) => Math.abs(x) + Math.abs(y));
  const nurGerade = (P) => seiten(P).every(([x, y]) => !x || !y);
  const drehAnfang = (R, P) => { const i = R.int(0, P.length - 1); return P.slice(i).concat(P.slice(0, i)); };
  /** Figur im Feld n × n: 'gerade' (nur Gitterrichtungen, 6 bis 8 Ecken) oder 'schraeg' (mindestens eine schräge Seite) */
  function vorlage(R, n, art) {
    return suche(3000, () => {
      let P;
      if (art === 'gerade') { const c = figurZufall(R, R.int(n === 2 ? 3 : 4, n * n - 1), n, n); P = c && K.umriss(c); if (!P || P.length < 6 || P.length > 8) return null; } else {
        const m = R.int(3, 5);
        P = range(1, m).map(() => [R.int(0, n), R.int(0, n)]);
        const v = K.vieleck(K.stuecke(K.strecken(P, true)));
        if (v.code !== 'ok' || v.ecken.length !== m || nurGerade(P) || !stumpf(P) || !seiten(P).some(([x, y]) => !x || !y)) return null;
      }
      const mx = Math.min(...P.map((p) => p[0])), my = Math.min(...P.map((p) => p[1])), Q = rueck(P, -mx, -my), k = kasten(Q);
      return k.b >= 2 && k.h >= 2 && K.flaeche2(Q) >= (n === 2 ? 3 : 6) ? drehAnfang(R, Q) : null;
    });
  }
  const DOPPELT = { '2:1': 'doppelt so lang', '3:1': 'dreimal so lang', '1:2': 'halb so lang', '1:3': 'nur ein Drittel so lang' };
  /** Vorlage im gleichen Feld wie die Zeichnung, damit die Kästchen gleich groß sind */
  const FELD = { b: 6, h: 6 };
  function massZeichnen(k, P, z, n, tip, sol, q) {
    const Q = strecke(P, z, n);
    return { type: 'geo-punkte', k, q: q || `Zeichne die Figur im Maßstab ${z}:${n}. Beginne am markierten Punkt.`, pic: vieleckBild(P, Object.assign({ punkte: [{ p: P[0] }] }, FELD)), modus: 'strecken', breite: 6, hoehe: 6, start: Q[0], regel: { art: 'stuecke' }, solution: K.strecken(Q, true), tip, sol };
  }
  function massSol(P, z, n) {
    if (nurGerade(P)) return `Jede Seite wird ${DOPPELT[z + ':' + n]}: Aus ${zahlen(laengen(P))} werden ${zahlen(laengen(strecke(P, z, n)))}.`;
    const s = seiten(P).find(([x, y]) => x && y).map(Math.abs), w = s.map((x) => x * z / n);
    return `Jede Seite wird ${DOPPELT[z + ':' + n]}. Eine schräge Seite, die ${s[0]} zur Seite und ${s[1]} in die Höhe geht, geht im Bild ${w[0]} zur Seite und ${w[1]} in die Höhe.`;
  }
  const rechteck = (b, h) => [[0, 0], [b, 0], [b, h], [0, h]];
  function bildWahl(R) {
    const b = R.int(1, 3), h = R.pick(range(1, 3).filter((x) => x !== b));
    const l = [[2 * b, 2 * h]], falsch = [[2 * b, h, 'Hier wurde nur die Breite verdoppelt.'], [b, 2 * h, 'Hier wurde nur die Höhe verdoppelt.'], [b + 1, h + 1, 'Hier wurde jede Seite um 1 länger, nicht doppelt so lang.'], [b + 2, h + 2, 'Hier wurde jede Seite um 2 länger, nicht doppelt so lang.']];
    falsch.forEach((f) => { if (l.length < 4 && !l.some((x) => (x[0] === f[0] && x[1] === f[1]) || (x[0] === f[1] && x[1] === f[0]))) l.push(f); });
    return bilder(R, { k: 'bild-wahl', q: 'Welches Rechteck ist im Maßstab 2:1 vergrößert?', pic: vieleckBild(rechteck(b, h), FELD), tip: '2:1 heißt: Jede Seite wird doppelt so lang.', sol: `Aus ${b} wird ${2 * b}, aus ${h} wird ${2 * h}.` }, l.map((x, i) => ({ ok: !i, why: x[2], svg: S.gitterbild({ b: 6, h: 6, vielecke: [{ P: rechteck(x[0], x[1]) }] }) })));
  }
  function seiteLaenge(R) {
    const n = R.int(2, 9), a = R.pick(['Bleistiftstummel', 'Schlüssel', 'Hirschkäfer', 'Radiergummi', 'Haifischzahn']);
    return zahl({ k: 'seite-laenge', q: `Ein ${a} ist ${n} cm lang. Er wird im Maßstab 2:1 gezeichnet. Wie lang ist er auf dem Bild?`, tip: '2:1 heißt: Das Bild ist doppelt so groß wie das Original.', sol: `2 · ${n} cm = ${2 * n} cm.` }, 2 * n, { [n + 2]: 'Du hast 2 addiert. Doppelt so lang heißt: mal 2.', [n]: 'So lang ist das Original. Das Bild ist größer.' }, 'cm');
  }
  function laengenBeide(R) {
    const gr = R.chance(0.5), a = R.int(2, 12), b = R.pick(range(2, 12).filter((x) => x !== a)), l = gr ? [a, b] : [2 * a, 2 * b], m = gr ? [2 * a, 2 * b] : [a, b], v = [Math.max(...l), Math.min(...l)], w = [Math.max(...m), Math.min(...m)];
    return { type: 'input', k: 'laengen-beide', q: `Ein Rechteck ist ${v[0]} cm lang und ${v[1]} cm breit. Wie lang und wie breit wird es im Maßstab ${gr ? '2:1' : '1:2'}?`, fields: [{ label: 'Länge', a: w[0], form: 'int', unit: 'cm' }, { label: 'Breite', a: w[1], form: 'int', unit: 'cm' }],
      tip: gr ? 'Steht die größere Zahl vorn, wird das Bild größer als das Original.' : 'Steht die 1 vorn, wird das Bild kleiner als das Original.', sol: gr ? `Jede Seite wird doppelt so lang: 2 · ${v[0]} cm = ${w[0]} cm und 2 · ${v[1]} cm = ${w[1]} cm.` : `Jede Seite wird halb so lang: ${v[0]} cm : 2 = ${w[0]} cm und ${v[1]} cm : 2 = ${w[1]} cm.` };
  }
  function massBestimmen(R) {
    const f = R.pick([2, 3]), gr = R.chance(0.5), b = R.int(1, f === 3 ? 2 : 3), h = R.pick(range(1, 2).filter((x) => x !== b)), k = rechteck(b, h), g = rechteck(b * f, h * f), a = gr ? `${f}:1` : `1:${f}`;
    const opt = gr ? [`1:${f}`, `${f === 2 ? 3 : 2}:1`, '4:1'] : [`${f}:1`, `1:${f === 2 ? 3 : 2}`, '1:4'];
    return worte({ k: 'massstab', q: 'In welchem Maßstab wurde das Bild gezeichnet?', pic: S.paar(gr ? k : g, gr ? g : k), tip: 'Vergleiche zwei Seiten, die zusammengehören. Ist das Bild größer oder kleiner als die Vorlage?', sol: `Die Breite ${b * f} ist ${f === 2 ? 'doppelt' : 'dreimal'} so lang wie die Breite ${b}. Das Bild ist ${gr ? 'größer' : 'kleiner'} als die Vorlage, also ${a}.` },
      a, opt.map((o, i) => [o, i ? 'Miss noch einmal: Wie oft passt die kurze Seite in die lange?' : gr ? 'Damit wäre das Bild kleiner als die Vorlage.' : 'Damit wäre das Bild größer als die Vorlage.']));
  }
  const DINGE = [['Zimmer', 'Das', 3, 7], ['Flur', 'Der', 4, 9], ['Teppich', 'Der', 2, 4], ['Regal', 'Das', 2, 4], ['Terrasse', 'Die', 3, 8], ['Garage', 'Die', 5, 8], ['Küche', 'Die', 3, 6], ['Wand', 'Die', 2, 9], ['Theke', 'Die', 2, 5]];
  /** Bei 1:100 steht das Ergebnis schon in der Aufgabe (7 cm und 7 m), darum kommt der Maßstab selten vor. */
  function grundriss(R) {
    const s = R.pick([50, 50, 50, 20, 200, 100]), [n, art, m] = suche(200, () => { const [w, x, lo, hi] = R.pick(DINGE), y = R.int(lo, hi); return (y * 100) % s || (y * 100) / s === s ? null : [w, x, y]; });
    const cm = m * 100 / s, er = { Das: 'es', Der: 'er', Die: 'sie' }[art], ein = art === 'Die' ? 'eine' : 'ein';
    if (R.chance(0.5)) return zahl({ k: 'grundriss-real', q: `Ein Grundriss hat den Maßstab 1:${s}. ${art} ${n} ist im Plan ${cm} cm lang. Wie viele Meter sind es in Wirklichkeit?`, tip: `1 cm im Plan sind ${s} cm in Wirklichkeit. Rechne am Ende in Meter um.`, sol: `${cm} · ${s} cm = ${m * 100} cm = ${m} m.` }, m, { [cm]: s === 100 ? null : `Bei 1:${s} ist 1 cm im Plan nicht genau ein Meter.`, [cm * s]: 'Das sind Zentimeter. Gefragt sind Meter.' }, 'm');
    return zahl({ k: 'grundriss-plan', q: `In einen Plan im Maßstab 1:${s} soll ${ein} ${n} gezeichnet werden. In Wirklichkeit ist ${er} ${m} m lang. Wie viele Zentimeter lang wird ${er} im Plan?`, tip: `Rechne zuerst in Zentimeter um. Der Plan ist ${s}-mal kleiner als die Wirklichkeit.`, sol: `${m} m = ${m * 100} cm, ${m * 100} : ${s} = ${cm}.` }, cm, { [m]: s === 100 ? null : `Bei 1:${s} ist ein Meter im Plan nicht genau 1 cm lang.`, [m * 100]: 'Das ist die wirkliche Länge in Zentimeter. Im Plan ist sie kürzer.' }, 'cm');
  }
  function kaestchenZahl(R) {
    const f = R.pick([2, 2, 3]), b = R.int(2, f === 2 ? 6 : 4), h = R.int(1, f === 2 ? 5 : 3), a = b * h * f * f;
    return zahl({ k: 'kaestchen-zahl', q: `Ein Rechteck ist ${b} Kästchen breit und ${h} hoch. Es wird im Maßstab ${f}:1 vergrößert. Wie viele Kästchen passen in das neue Rechteck?`, tip: 'Beide Seiten werden länger, nicht nur eine. Zeichne dir das neue Rechteck auf.', sol: `Neu sind es ${b * f} in der Breite und ${h * f} in der Höhe: ${b * f} · ${h * f} = ${a}. Das sind ${f === 2 ? 'viermal' : 'neunmal'} so viele wie ${b * h}.` }, a,
      { [b * h * f]: `Du hast die Kästchenzahl nur mal ${f} genommen. Es wachsen aber Breite und Höhe.`, [b * f + h * f]: 'Du hast Breite und Höhe addiert. Gefragt ist, wie viele Kästchen hineinpassen.', [2 * (b * f + h * f)]: 'Das ist der Umfang. Gefragt ist, wie viele Kästchen hineinpassen.' });
  }
  function falscheEcke(R) {
    return suche(500, () => {
      const P = vorlage(R, 3, 'schraeg'), Q = strecke(P, 2, 1), i = R.int(1, P.length - 1), n = R.pick(K.nachbarn(Q[i])), F = Q.map((p, j) => (j === i ? n : p));
      if (n.some((x) => x < 0 || x > 6) || P.length < 4 || !stumpf(P, 50) || !stumpf(F, 65)) return null; // Platz für die Namen der Ecken
      const v = K.vieleck(K.stuecke(K.strecken(F, true)));
      if (v.code !== 'ok' || v.ecken.length !== P.length || F.some((p, j) => F.some((q, l) => l > j && Math.abs(p[0] - q[0]) < 2 && Math.abs(p[1] - q[1]) < 2))) return null;
      const m = kasten(F), labels = {};
      F.forEach((_, j) => { if (j) labels['e' + j] = `Ecke ${BU[j]}`; });
      const d = K.von(P[0], P[i]);
      return { type: 'tap', k: 'falsche-ecke', q: 'Die Vorlage wurde im Maßstab 2:1 vergrößert. Ecke A stimmt, eine andere Ecke im Bild sitzt falsch. Tippe auf sie.', pic: vieleckBild(P, { b: 6, h: 6, punkte: [{ p: P[0] }], vielecke: [{ P, namen: BU }] }), svg: S.gitterbild({ b: m.b, h: m.h, vielecke: [{ P: F, namen: BU }], hit: true, ohne: [0] }), a: 'e' + i, labels, flag: true,
        tip: 'Prüfe jede Ecke von A aus: doppelt so weit zur Seite, doppelt so weit nach oben oder unten.', sol: `In der Vorlage geht es von A nach ${BU[i]} ${schrittText(d).replace(' ', ' Kästchen ')}. Im Bild müssten es ${schrittText([2 * d[0], 2 * d[1]])} sein.` };
    });
  }
  function zweiSchritt(R) {
    const P = vorlage(R, 2, R.pick(['gerade', 'schraeg'])), [a, b] = R.pick([[2, 3], [3, 2]]), G = strecke(P, a, 1), Q = strecke(P, b, 1);
    return massZeichnen('zwei-schritt', G, b, a, `Finde zuerst die Längen im Original: Jede Seite hier ist ${a === 2 ? 'doppelt' : 'dreimal'} so lang.`, nurGerade(P) ? `Im Original sind die Seiten ${zahlen(laengen(P))} lang. ${b === 3 ? 'Dreimal' : 'Doppelt'} so lang sind sie ${zahlen(laengen(Q))}.` : `Teile jeden Schritt durch ${a}, dann hast du das Original. Nimm ihn danach mal ${b}.`,
      `Diese Figur ist schon ${a}:1 vergrößert. Zeichne sie so, dass sie im Maßstab ${b}:1 zum Original steht. Beginne am markierten Punkt.`);
  }
  /** [Name, Artikel, kürzeste, längste Länge in m] */
  const STRECKEN = [['Wand', 'Eine', 2, 9], ['Balken', 'Ein', 2, 6], ['Boot', 'Ein', 3, 8], ['Mauer', 'Eine', 4, 30], ['Zaun', 'Ein', 6, 45], ['Bus', 'Ein', 10, 18], ['Schulhof', 'Ein', 25, 60], ['Gartenweg', 'Ein', 6, 20]];
  function massLaengen(R) {
    const [d, art, m, cm, n] = suche(500, () => { const n0 = R.pick([10, 20, 50, 100, 200, 500]), x = R.pick(STRECKEN), c = R.int(2, 40), w = (c * n0) / 100; return Number.isInteger(w) && w >= x[2] && w <= x[3] && c !== w ? [x[0], x[1], w, c, n0] : null; }) || ['Wand', 'Eine', 3, 6, 50];
    const stufen = [10, 20, 50, 100, 200, 500, 1000], falsch = R.sample(stufen.filter((x) => x !== n && Math.abs(stufen.indexOf(x) - stufen.indexOf(n)) <= 3), 3);
    return worte({ k: 'massstab-laengen', q: `${art} ${d} ist ${m} m lang. Im Plan misst ${art === 'Eine' ? 'sie' : 'er'} ${cm} cm. Welcher Maßstab ist das?`, tip: 'Bring beide Längen in Zentimeter. Wie oft passt die Länge im Plan in die wirkliche?', sol: `${m} m = ${m * 100} cm. ${m * 100} cm : ${cm} cm = ${n}, also 1:${n}.` },
      `1:${n}`, falsch.map((x) => [`1:${x}`, `Bei 1:${x} wären ${cm} cm im Plan ${x * cm % 100 ? x * cm + ' cm' : x * cm / 100 + ' m'} in Wirklichkeit.`]), stufen.filter((x) => x === n || falsch.includes(x)).map((x) => `1:${x}`));
  }
  const rechteckZeichnen = (R, k, z, n) => { const max = z > n ? 6 / z : 6 / n; const p = suche(20, () => { const b = R.int(1, max), h = R.int(1, max); return b * h > 1 ? [b, h] : null; }) || [1, 2]; const P = drehAnfang(R, strecke(rechteck(p[0], p[1]), n, 1)), v = kasten(P), w = kasten(strecke(P, z, n)); return massZeichnen(k, P, z, n, z > n ? 'Zähle die Kästchenlängen, nicht die Gitterpunkte. Verdopple zuerst die Breite, dann die Höhe.' : '1:2 heißt: Jede Seite wird halb so lang.', `Breite: ${v.b} wird ${w.b}. Höhe: ${v.h} wird ${w.h}.`); };
  const geomass = [
    (R) => (R.chance(0.35) ? bildWahl(R) : R.chance(0.45) ? seiteLaenge(R) : rechteckZeichnen(R, 'rechteck-1', 2, 1)),
    (R) => (R.chance(0.45) ? laengenBeide(R) : R.chance(0.2) ? rechteckZeichnen(R, 'rechteck-gross', 2, 1) : rechteckZeichnen(R, 'rechteck-klein', 1, 2)),
    (R) => { const P = vorlage(R, 3, 'gerade'); return R.chance(0.5) ? massZeichnen('figur-gross', P, 2, 1, 'Geh die Figur Seite für Seite ab und verdopple jede Länge.', massSol(P, 2, 1)) : massZeichnen('figur-klein', strecke(P, 2, 1), 1, 2, 'Halbiere jede Seite, auch die kurzen.', massSol(strecke(P, 2, 1), 1, 2)); },
    (R) => { if (R.chance(0.35)) return massBestimmen(R); const P = vorlage(R, 3, 'schraeg'); return massZeichnen('schraeg-gross', P, 2, 1, 'Schräge Seite: Zähle, wie viele Kästchen es zur Seite geht und wie viele nach oben oder unten. Verdopple beides.', massSol(P, 2, 1)); },
    (R) => { const P = vorlage(R, 2, R.pick(['gerade', 'schraeg'])); return R.chance(0.5) ? massZeichnen('mal-drei', P, 3, 1, 'Jede Seite wird dreimal so lang. Zähle bei schrägen Seiten beide Richtungen.', massSol(P, 3, 1)) : massZeichnen('durch-drei', strecke(P, 3, 1), 1, 3, 'Teile jede Länge durch 3, bei schrägen Seiten beide Richtungen.', massSol(strecke(P, 3, 1), 1, 3)); },
    grundriss,
    (R) => (R.chance(0.45) ? kaestchenZahl(R) : falscheEcke(R)),
    (R) => (R.chance(0.55) ? zweiSchritt(R) : massLaengen(R)),
  ];

  /* ======================= 5: Rechter Winkel, senkrecht, parallel ======================= */
  const PARALLEL = 'Parallel heißt: überall gleich weit voneinander entfernt.', SENKRECHT = 'Senkrecht heißt: Die Linien bilden einen rechten Winkel.';
  const amGitter = (u) => !u[0] || !u[1];
  /** konvexes Vieleck mit n Ecken im Feld b × h, dessen Winkel klar 90° oder klar etwas anderes sind; test(P, rechte Ecken) */
  function vieleckZufall(R, n, b, h, test) {
    return suche(20000, () => {
      const Q = range(1, n).map(() => [R.int(0, b), R.int(0, h)]), mx = summe(Q.map((p) => p[0])), my = summe(Q.map((p) => p[1]));
      const P = Q.map((p) => [p[0] * n - mx, p[1] * n - my, p]).sort((x, y) => (x[1] < 0 ? 0 : 1) - (y[1] < 0 ? 0 : 1) || y[0] * x[1] - x[0] * y[1]).map((x) => x[2]);
      if (!K.konvex(P) || !K.klareWinkel(P) || !stumpf(P) || seiten(P).some(([x, y]) => x * x + y * y < 4)) return null;
      const k = Math.min(...P.map((p) => p[0])), l = Math.min(...P.map((p) => p[1])), E = rueck(P, -k, -l);
      return test(E, K.rechte(E)) ? E : null;
    });
  }
  const winkelText = (P, r) => (r.length ? (r.length === 1 ? 'Ein rechter Winkel ist bei ' : 'Rechte Winkel sind bei ') + und(r.map((i) => BU[i])) + '.' : 'Keine Ecke ist ein rechter Winkel.');
  const alleAmGitter = (P, r) => r.every((i) => amGitter(K.von(P[i], K.im(P, i + 1))));
  const gekappt = (R, b, h) => { const w = R.int(4, b), v = R.int(4, h), d = R.int(1, 2) + 1; return drehe(R, [[0, 0], [w, 0], [w, v - d], [w - d, v], [0, v]]); };
  const mitRechten = (R, n, b, h) => (n === 4 ? rechteck(R.int(2, b), R.int(2, h)) : n === 3 ? gekappt(R, b, h) : vieleckZufall(R, n === 2 ? R.int(4, 5) : R.int(3, 4), b, h, (P, r) => r.length === n && alleAmGitter(P, r)));
  function rechteZaehlen(R) {
    const n = R.int(0, 4), P = mitRechten(R, n, 5, 5), r = K.rechte(P), Z = range(0, 4).map(String);
    return worte({ k: 'rechte-zaehlen', q: 'Wie viele rechte Winkel hat die Figur?', pic: vieleckBild(P, { vielecke: [{ P, namen: BU }] }), tip: 'Ein rechter Winkel sieht aus wie die Ecke eines Blatts Papier. Prüfe Ecke für Ecke.', sol: winkelText(P, r) + (n && n < P.length ? ' Die anderen Ecken sind weiter oder spitzer.' : '') },
      n, Z.filter((x) => Number(x) !== n).map((x) => [x, Number(x) > n ? 'Mindestens eine Ecke, die du gezählt hast, ist kein rechter Winkel.' : 'Du hast noch nicht alle rechten Winkel gefunden.']), Z);
  }
  function welcheFigur(R) {
    const n = R.int(1, 2), andere = R.shuffle(range(0, 4).filter((x) => x !== n)).slice(0, 3), l = [n].concat(andere).map((x) => mitRechten(R, x, 4, 4));
    const wort = ['keinen rechten Winkel', 'nur einen rechten Winkel', 'zwei rechte Winkel', 'drei rechte Winkel', 'vier rechte Winkel'];
    return bilder(R, { k: 'welche-figur', q: `Welche Figur hat genau ${n === 1 ? 'einen rechten Winkel' : 'zwei rechte Winkel'}?`, tip: 'Prüfe bei jeder Figur jede Ecke einzeln.', sol: `Nur ${n === 1 ? 'eine Ecke' : 'zwei Ecken'} dieser Figur ${n === 1 ? 'sieht' : 'sehen'} aus wie die Ecke eines Blatts Papier.` },
      l.map((P, i) => ({ ok: !i, svg: vieleckBild(P), why: i ? `Diese Figur hat ${wort[andere[i - 1]]}.` : null })));
  }
  const eckenLabels = (P) => P.reduce((o, _, i) => { o['e' + i] = 'Ecke ' + BU[i]; return o; }, {});
  function winkelTippen(R, k, P, alle, tip, sol) {
    const r = K.rechte(P), why = {};
    P.forEach((_, i) => { if (!r.includes(i)) why['e' + i] = `Bei ${BU[i]} ist der Winkel ${K.skalar(K.von(P[i], K.im(P, i - 1)), K.von(P[i], K.im(P, i + 1))) > 0 ? 'spitzer' : 'weiter'} als ein rechter Winkel.`; });
    return { type: 'tap', k, q: alle ? 'Tippe auf alle rechten Winkel.' : 'Tippe auf den rechten Winkel.', svg: S.gitterbild(Object.assign({ hit: true, vielecke: [{ P, namen: BU }] }, kasten(P))), a: alle ? r.map((i) => 'e' + i) : 'e' + r[0], labels: eckenLabels(P), why, tip, sol };
  }
  const geradenBild = (g, h) => S.gitterbild({ b: 6, h: 5, gross: true, geraden: [{ p: g[0], q: g[1], art: 'vorgabe', name: 'g' }, { p: h[0], q: h[1] }] });
  /** Gerade durch einen Punkt nahe der Mitte mit gegebenem Schritt; Parallelen zu g halten deutlich Abstand */
  const durch = (R, d, g) => suche(100, () => { const p = [R.int(1, 5), R.int(1, 4)], h = [p, [p[0] + d[0], p[1] + d[1]]]; const x = K.kreuz(d, K.von(g[0], h[0])); return K.parallel(g, h) && x * x < 1.5 * K.skalar(d, d) ? null : h; });
  function geradenWahl(R, k, was, g, richtig, falsch, tip, sol, erklaert) {
    const warum = (d) => { const h = [[0, 0], d], x = K.von(g[0], g[1]); return K.parallel([[0, 0], x], h) ? 'Diese Gerade ist parallel zu g, nicht senkrecht.' : K.senkrecht([[0, 0], x], h) ? 'Diese Gerade ist senkrecht zu g, nicht parallel.' : was === 'parallel' ? 'Diese Gerade geht in anderen Schritten als g. Irgendwo schneiden sich die beiden.' : 'Die beiden Geraden kreuzen sich schräg, nicht im rechten Winkel.'; };
    return bilder(R, { k, q: `Bei welchem Bild ist die schwarze Gerade ${was} zu g?` + (erklaert ? '\n' + (was === 'parallel' ? PARALLEL : SENKRECHT) : ''), tip, sol }, [{ svg: geradenBild(g, durch(R, richtig, g)), ok: true }].concat(falsch.map((d) => ({ svg: geradenBild(g, durch(R, d, g)), why: warum(d) }))));
  }
  function geradenAmGitter(R) {
    const waage = R.chance(0.5), m = waage ? R.int(1, 4) : R.int(1, 5), g = waage ? [[0, m], [6, m]] : [[m, 0], [m, 5]];
    const D = (x, y) => (waage ? [x, y] : [y, x]), v = R.pick([1, -1]), par = R.chance(0.5);
    return par ? geradenWahl(R, 'parallel-gitter', 'parallel', g, D(1, 0), [D(0, 1), D(R.int(3, 5), v), D(1, R.pick([1, -1]))], 'Miss an zwei Stellen: Wie viele Kästchen liegen zwischen g und der anderen Geraden?', 'Der Abstand zu g ist überall gleich, links wie rechts und oben wie unten.', true)
      : geradenWahl(R, 'senkrecht-gitter', 'senkrecht', g, D(0, 1), [D(1, 0), D(v, 3), D(1, R.pick([1, -1]))], 'Halte in Gedanken die Ecke eines Blatts Papier an die Kreuzung.', `g läuft auf einer Gitterlinie ${waage ? 'von links nach rechts' : 'von oben nach unten'}, die schwarze Gerade ${waage ? 'von oben nach unten' : 'von links nach rechts'}. So entsteht ein rechter Winkel.`, true);
  }
  const SCHRITTE = [[2, 1], [3, 1], [3, 2], [1, 2], [1, 3], [2, 3]];
  function parallelSchraeg(R) {
    const [x, y] = R.pick([[2, 1], [1, 2], [3, 1], [1, 3], [3, 2], [2, 3]]), v = R.pick([1, -1]), d = [x, y * v], g = [[3, 2], [3 + d[0], 2 + d[1]]];
    const falsch = [[x, -y * v], [1, v]].concat([[x + 1, y * v], [x, (y + 1) * v]].filter((e) => K.kreuz(d, e) !== 0 && Math.abs(e[0]) !== Math.abs(e[1]))).slice(0, 3);
    return geradenWahl(R, 'parallel-schritte', 'parallel', g, d, falsch, 'Vergleiche die Schritte von Gitterpunkt zu Gitterpunkt.', `Beide Geraden gehen in gleichen Schritten: immer ${schrittText(d)}.`, false);
  }
  /** Parallele oder Senkrechte durch P zeichnen; schritte: erlaubte Richtungen von g */
  function geradeZeichnen(R, k, par, schritte, erklaert) {
    return suche(2000, () => {
      const [x, y] = R.pick(schritte), v = R.pick([1, -1]), d = [x, y * v], a = [R.int(0, 6), R.int(0, 6)], P = [R.int(0, 6), R.int(0, 6)], n = par ? d : [-d[1], d[0]];
      const g = K.gerade(a, [a[0] + d[0], a[1] + d[1]]), h = K.gerade(P, [P[0] + n[0], P[1] + n[1]]), pg = K.gitterpunkte(g, 6, 6), ph = K.gitterpunkte(h, 6, 6);
      if (pg.length < 2 || ph.length < 2 || pg.some((q) => gleichP(q, P)) || Math.abs(K.kreuz(d, K.von(a, P))) < 2 * Math.max(x, y)) return null;
      const m = n[0] < 0 || (n[0] === 0 && n[1] < 0) ? [-n[0], -n[1]] : n;
      return { type: 'geo-punkte', k, q: `Zeichne die ${par ? 'Parallele' : 'Senkrechte'} zu g durch den Punkt P.` + (erklaert ? '\n' + (par ? PARALLEL : SENKRECHT) : ''), modus: 'geraden', breite: 6, hoehe: 6, geraden: [{ p: pg[0], q: pg[pg.length - 1], name: 'g' }], punkte: [{ p: P, name: 'P' }], anzahl: 1, regel: { art: 'geraden' }, solution: [[ph[0], ph[ph.length - 1]]],
        tip: par ? `Zähle die Schritte auf g von einem Gitterpunkt zum nächsten. Geh von P aus genauso weiter.` : x === y ? 'Stell dir ein Kästchen mit seinen beiden Diagonalen vor. Wie liegen sie zueinander?' : 'Vertausche die beiden Schritte von g und drehe eine Richtung um.',
        sol: par ? `g geht immer ${schrittText(d)}. Von P aus geht es in denselben Schritten weiter.` : x === y ? `g läuft auf Kästchendiagonalen. Die Senkrechte läuft auf den anderen Diagonalen: immer ${schrittText(m)}.` : `g geht immer ${schrittText(d)}. Vertauscht und einmal umgedreht: ${schrittText(m)}. So geht es von P aus.` };
    });
  }
  function seitenLage(R) {
    const was = R.pick(['parallel', 'senkrecht', 'nichts']);
    return suche(300, () => {
      const P = vieleckZufall(R, 4, 5, 5, () => true), s = K.strecken(P, true), l = [];
      s.forEach((a, i) => s.forEach((b, j) => {
        if (j <= i) return;
        const u = K.von(a[0], a[1]), v = K.von(b[0], b[1]), nachbar = j - i !== 2;
        const art = K.kreuz(u, v) === 0 ? 'parallel' : K.skalar(u, v) === 0 ? (nachbar ? 'senkrecht' : null) : nachbar || K.kreuz(u, v) * K.kreuz(u, v) * 1000 >= 120 * K.skalar(u, u) * K.skalar(v, v) ? 'nichts' : null;
        if (art === was && K.klar(u, v)) l.push([i, j]);
      }));
      if (!l.length) return null;
      const [i, j] = R.pick(l), N = (m) => BU[m] + BU[(m + 1) % 4], OPT = ['parallel', 'senkrecht', 'weder parallel noch senkrecht'], a = { parallel: 0, senkrecht: 1, nichts: 2 }[was], gemein = j === i + 1 ? BU[j] : i === 0 && j === 3 ? 'A' : null;
      const sol = was === 'parallel' ? 'Die beiden Seiten verlaufen in dieselbe Richtung. Ihr Abstand ist überall gleich.' : was === 'senkrecht' ? `Bei ${gemein} ist ein rechter Winkel. Also sind die Seiten senkrecht zueinander.` : gemein ? `Sie treffen sich bei ${gemein}, aber dort ist kein rechter Winkel.` : 'Der Abstand zwischen den beiden Seiten wird immer kleiner. Verlängert man sie, treffen sie sich, aber nicht im rechten Winkel.';
      return worte({ k: 'seiten-lage', q: `Wie liegen die Seiten ${N(i)} und ${N(j)} zueinander?\n${PARALLEL} ${SENKRECHT}`, pic: vieleckBild(P, { vielecke: [{ P, namen: BU }] }), tip: 'Treffen sich die beiden Seiten in einer Ecke? Dann prüfe den Winkel. Liegen sie einander gegenüber, vergleiche ihre Richtung.', sol },
        OPT[a], OPT.filter((_, m) => m !== a).map((o) => [o, o === 'parallel' ? (gemein ? 'Die beiden Seiten treffen sich in einer Ecke. Parallele Linien treffen sich nie.' : 'Der Abstand der beiden Seiten ist nicht überall gleich.') : o === 'senkrecht' ? 'Zwischen den beiden Seiten entsteht kein rechter Winkel.' : 'Eine der beiden Beschreibungen trifft doch zu. Vergleiche noch einmal mit den Erklärungen.']), OPT);
    });
  }
  const aufSpitze = (P, r) => r.filter((i) => !amGitter(K.von(P[i], K.im(P, i + 1))));
  /** feste Vierecke und ihre Eigenschaften; Fragen für „Wähle alle Vierecke …“ */
  const VIERECKE = [rechteck(4, 4), rechteck(3, 3), rechteck(5, 2), rechteck(5, 3), rechteck(4, 2), [[2, 0], [4, 2], [2, 4], [0, 2]], [[2, 0], [4, 3], [2, 6], [0, 3]], [[1, 0], [2, 3], [1, 6], [0, 3]], [[2, 0], [6, 0], [4, 3], [0, 3]], [[1, 0], [5, 0], [4, 2], [0, 2]], [[1, 0], [3, 0], [5, 2], [0, 2]],
    [[1, 0], [4, 0], [5, 3], [0, 3]], [[0, 0], [3, 0], [5, 3], [0, 3]], [[0, 0], [2, 0], [5, 4], [0, 4]], [[2, 0], [4, 2], [2, 6], [0, 2]], [[1, 0], [2, 1], [1, 5], [0, 1]], [[1, 0], [5, 2], [4, 4], [0, 2]], [[0, 3], [5, 0], [5, 4], [3, 5]], [[0, 0], [4, 1], [5, 5], [1, 3]]];
  const laenge2 = (P) => seiten(P).map((s) => K.skalar(s, s));
  const FRAGEN = [
    ['bei denen zweimal zwei Seiten parallel sind', (P) => K.parallelPaare(P) === 2, 'Prüfe immer die gegenüberliegenden Seiten.', 'Bei den gewählten Vierecken sind beide Paare gegenüberliegender Seiten parallel. Bei den anderen ist es höchstens ein Paar.', 'Hier ist höchstens ein Paar gegenüberliegender Seiten parallel.'],
    ['bei denen genau ein Paar Seiten parallel ist', (P) => K.parallelPaare(P) === 1, 'Prüfe beide Paare gegenüberliegender Seiten. Genau eines davon darf parallel sein.', 'Zwei Seiten verlaufen in dieselbe Richtung, die beiden anderen nicht.', 'Hier sind entweder beide Paare gegenüberliegender Seiten parallel oder keines.'],
    ['bei denen alle vier Seiten gleich lang sind', (P) => uniq(laenge2(P)).length === 1, 'Zähle bei jeder Seite die Schritte zur Seite und nach oben oder unten.', 'Alle vier Seiten gehen gleich viele Schritte zur Seite und nach oben oder unten. Rechte Winkel sind dafür nicht nötig.', 'Hier sind nicht alle vier Seiten gleich lang.'],
    ['die vier rechte Winkel haben', (P) => K.rechte(P).length === 4, 'Auch ein Viereck, das schräg liegt, kann rechte Winkel haben.', 'Vier rechte Winkel haben alle Rechtecke, auch die Quadrate, egal wie sie liegen.', 'Hier ist mindestens eine Ecke kein rechter Winkel.'],
    ['die mindestens eine Symmetrieachse haben', (P) => K.achsen(P).length > 0, 'Falte jedes Viereck in Gedanken durch gegenüberliegende Ecken und durch die Mitten gegenüberliegender Seiten.', 'Bei diesen Vierecken gibt es eine Linie, an der beide Hälften aufeinanderpassen.', 'Hier passt keine Faltlinie.'],
  ];
  function viereckeWahl(R) {
    const [text, test, tip, sol, why] = R.pick(FRAGEN), l = R.shuffle(VIERECKE), n = R.int(2, 3), ja = l.filter(test).slice(0, n), nein = l.filter((P) => !test(P)).slice(0, 5 - n);
    return bilder(R, { k: 'vierecke-wahl', mehrere: true, q: `Wähle alle Vierecke, ${text}.`, tip, sol }, ja.map((P) => ({ ok: true, svg: vieleckBild(drehe(R, P)) })).concat(nein.map((P) => ({ svg: vieleckBild(drehe(R, P)), why }))));
  }
  /** Sätze: [Satz, Grund] */
  const WAHR = [['Jedes Quadrat ist auch ein Rechteck.', 'Ein Rechteck braucht vier rechte Winkel. Die hat jedes Quadrat.'], ['Ein Rechteck hat immer vier rechte Winkel.', 'Daran erkennt man ein Rechteck, egal wie es liegt.'], ['In jedem Rechteck sind gegenüberliegende Seiten parallel.', 'Ihr Abstand ist überall gleich.'],
    ['Ein Viereck kann genau einen rechten Winkel haben.', 'Verschiebt man bei einem Rechteck eine Ecke schräg nach außen, bleibt nur die Ecke gegenüber rechtwinklig.'], ['Ein Dreieck hat höchstens einen rechten Winkel.', 'Mit zwei rechten Winkeln wären zwei Seiten parallel und träfen sich nie in der dritten Ecke.'],
    ['Benachbarte Seiten eines Quadrats sind senkrecht zueinander.', 'An jeder Ecke eines Quadrats ist ein rechter Winkel.'], ['Zwei parallele Geraden haben überall den gleichen Abstand.', 'Genau das bedeutet parallel. Deshalb treffen sie sich nie.']];
  const FALSCH = [['Jedes Rechteck ist auch ein Quadrat.', 'Ein Rechteck kann verschieden lange Seiten haben. Dann ist es kein Quadrat.'], ['Ein Rechteck kann genau zwei rechte Winkel haben.', 'Ein Rechteck hat immer vier rechte Winkel.'], ['Zwei parallele Geraden schneiden sich in genau einem Punkt.', 'Parallele Geraden schneiden sich nie.'],
    ['Ein Dreieck kann zwei rechte Winkel haben.', 'Dann wären zwei Seiten parallel und träfen sich nie.'], ['Zwei Geraden sind immer entweder parallel oder senkrecht.', 'Geraden können sich auch schräg schneiden.'], ['Jedes Viereck mit zwei rechten Winkeln ist ein Rechteck.', 'Die beiden anderen Winkel können spitzer und weiter sein.'],
    ['Ein Viereck mit vier gleich langen Seiten hat immer vier rechte Winkel.', 'Man kann ein Quadrat schief drücken. Die Seiten bleiben gleich lang, die Winkel nicht.'], ['Ein Viereck kann genau drei rechte Winkel haben.', 'Sind drei Winkel rechte, ist es der vierte auch.'], ['Senkrechte Geraden treffen sich nie.', 'Senkrechte Geraden schneiden sich im rechten Winkel.'], ['Parallele Geraden müssen waagerecht sein.', 'Parallele Geraden dürfen in jeder Richtung liegen.']];
  function satz(R, k, wahr, falsch, tip) {
    const [s, grund] = R.pick(wahr);
    return worte({ k, q: 'Welcher Satz stimmt?', tip, sol: grund }, s, R.sample(falsch, 3));
  }
  function schraegesRechteck(R) {
    return suche(3000, () => {
      const [x, y] = R.pick(SCHRITTE.concat([[1, 1]])), v = R.pick([1, -1]), i = R.int(1, 3), j = R.int(1, 3), u = [x * i, y * v * i], w = [-y * v * j, x * j].map((q) => q + 0), A = [R.int(0, 6), R.int(0, 6)];
      const P = [A, [A[0] + u[0], A[1] + u[1]], [A[0] + u[0] + w[0], A[1] + u[1] + w[1]], [A[0] + w[0], A[1] + w[1]]];
      if (P.some((p) => p[0] < 0 || p[1] < 0 || p[0] > 6 || p[1] > 6) || K.flaeche2(P) < 8 || [u, w].some((q) => K.skalar(q, q) < 4)) return null;
      const s = K.strecken(P, true), z = K.von(P[2], P[3]);
      return { type: 'geo-punkte', k: 'rechteck-ergaenzen', q: 'Ergänze die beiden Seiten AB und BC zu einem Rechteck.', modus: 'strecken', breite: 6, hoehe: 6, vorgabe: s.slice(0, 2), punkte: P.slice(0, 3).map((p, m) => ({ p, name: BU[m] })), regel: { art: 'stuecke' }, solution: s.slice(2), tip: 'Die Seite gegenüber von AB ist parallel zu AB und genauso lang.', sol: `Von C aus geht es ${schrittText(z)} zur vierten Ecke und von dort zurück zu A.` };
    });
  }
  function winkelVieleck(R) {
    const n = R.pick([1, 2, 2]);
    if (R.chance(0.35)) return freiesVieleck(R, 'viereck-paare', 'Zeichne ein Viereck mit genau einem Paar paralleler Seiten.', vieleckZufall(R, 4, 5, 5, (P) => K.parallelPaare(P) === 1), { paare: 1 }, 'Zeichne zuerst eine Seite, die in dieselbe Richtung geht wie eine andere. Die übrigen zwei Seiten dürfen nicht parallel sein.', 'Zwei Seiten gehen in dieselbe Richtung, sind aber verschieden lang. Darum sind die beiden anderen nicht parallel.');
    return freiesVieleck(R, 'viereck-winkel', `Zeichne ein Viereck mit genau ${n === 1 ? 'einem rechten Winkel' : 'zwei rechten Winkeln'}.`, vieleckZufall(R, 4, 5, 5, (P, r) => r.length === n), { rechte: n }, 'Beginne in Gedanken mit einem Rechteck und verschiebe eine Ecke.' + (n === 1 ? ' Überlege, wohin sie wandern muss, damit auch die Nachbarecken schief werden.' : ''), n === 1 ? 'Nur eine Ecke bleibt rechtwinklig, die anderen drei sind spitzer oder weiter.' : 'Zwei Ecken bleiben rechtwinklig, die anderen beiden nicht.');
  }
  const PAPIER = 'Halte in Gedanken die Ecke eines Blatts Papier an jede Ecke. Wo passt sie genau?';
  /** Figur mit einem rechten Winkel aus zwei Kästchendiagonalen, dazu ein bis drei weitere Ecken; test(P, rechte Ecken) */
  function aufDerSpitze(R, test) {
    return suche(2000, () => {
      const a = R.int(1, 3), b = R.int(1, 3), art = R.int(1, 5);
      const mehr = art === 1 ? [] : art === 2 ? [[R.int(-2, 2), R.int(3, 5)]] : art === 3 ? [[a, a + R.int(2, 3)], [-b, b + R.int(2, 3)]] : art === 4 ? [[a, Math.max(a, b) + 2], [-b, Math.max(a, b) + 2]] : [[a, b + (b > a ? 0 : 2)]];
      const Q = [[0, 0], [a, a]].concat(mehr, [[-b, b]]);
      if (!K.konvex(Q) || !K.klareWinkel(Q) || !stumpf(Q) || seiten(Q).some(([x, y]) => x * x + y * y < 2)) return null;
      const P = drehe(R, Q), m = kasten(P);
      return m.b <= 5 && m.h <= 5 && test(P, K.rechte(P)) ? P : null;
    });
  }
  const geolage = [
    (R) => (R.chance(0.5) ? rechteZaehlen(R) : welcheFigur(R)),
    (R) => { if (R.chance(0.5)) return geradenAmGitter(R); const P = mitRechten(R, 1, 5, 5), i = K.rechte(P)[0]; return winkelTippen(R, 'winkel-gitter', P, false, PAPIER, `Bei ${BU[i]} treffen eine waagerechte und eine senkrechte Linie aufeinander.`); },
    (R) => {
      if (R.chance(0.5)) return seitenLage(R);
      const mind = R.chance(0.75) ? 2 : 1, P = aufDerSpitze(R, (Q, r) => r.length >= mind && r.length < Q.length);
      if (!P) return null;
      const r = K.rechte(P), s = aufSpitze(P, r);
      return winkelTippen(R, 'winkel-alle', P, true, 'Ein rechter Winkel kann auch auf der Spitze stehen.', (r.length > 1 ? winkelText(P, r) + ` Bei ${und(s.map((i) => BU[i]))} treffen sich zwei Kästchendiagonalen, auch das ist ein rechter Winkel.` : `Nur bei ${BU[r[0]]} ist ein rechter Winkel: Dort treffen sich zwei Kästchendiagonalen.`));
    },
    (R) => { const par = R.chance(0.5); return geradeZeichnen(R, par ? 'parallele-diagonal' : 'senkrechte-diagonal', par, [[1, 1]], true); },
    (R) => (R.chance(0.5) ? parallelSchraeg(R) : geradeZeichnen(R, 'parallele-schraeg', true, SCHRITTE, false)),
    (R) => {
      if (R.chance(0.5)) return geradeZeichnen(R, 'senkrechte-schraeg', false, SCHRITTE, false);
      const P = vieleckZufall(R, R.int(3, 4), 5, 5, (Q, r) => r.length === 1 && aufSpitze(Q, r).some((i) => { const u = K.von(Q[i], K.im(Q, i + 1)); return Math.abs(u[0]) !== Math.abs(u[1]); })), i = K.rechte(P)[0], g = (d) => K.von([0, 0], d).map((x) => x / K.ggt(d[0], d[1]) + 0);
      return winkelTippen(R, 'winkel-schraeg', P, false, 'Zähle an jeder Ecke die Schritte beider Seiten.', `Bei ${BU[i]} geht eine Seite in Schritten von ${schrittText(g(K.von(P[i], K.im(P, i - 1))))}, die andere von ${schrittText(g(K.von(P[i], K.im(P, i + 1))))}. Die Schritte sind vertauscht, also ist der Winkel ein rechter.`);
    },
    (R) => (R.chance(0.6) ? viereckeWahl(R) : satz(R, 'satz-vierecke', WAHR, FALSCH, 'Suche zu jedem Satz eine Zeichnung, die ihn widerlegt. Ein einziges Gegenbeispiel genügt.')),
    (R) => (R.chance(0.5) ? schraegesRechteck(R) : winkelVieleck(R)),
  ];

  /* ======================= 6: Fläche und Umfang ======================= */
  const UMFANG = 'Wie groß ist der Umfang der Figur? Gib ihn in Kästchenlängen an.';
  const FLAECHE = 'Wie groß ist die Fläche der Figur? Gib sie in Kästchen an.';
  const reihenZahl = (c) => { const m = K.masse(c); return range(0, m.h - 1).map((y) => c.filter((p) => p[1] === y).length); };
  const plus = (l) => l.join(' + ') + ' = ' + summe(l);
  const raster = (c) => S.figur(c, { raster: true });
  const figurenZufall = (R, a, b, w, h, test) => suche(600, () => { const c = figurZufall(R, R.int(a, b), w, h), f = c && K.schiebe(c); return f && K.umriss(f) && (!test || test(f)) ? f : null; });
  /** Rechteck b × h mit Bucht: Umfang größer als beim umschließenden Rechteck */
  const mitBucht = (f) => { const m = K.masse(f); return K.umfang(f) > 2 * (m.b + m.h); };
  function flaecheZahl(R, k, c, tip) {
    const l = reihenZahl(c), a = c.length, u = K.umfang(c);
    return zahl({ k, q: 'Aus wie vielen Kästchen besteht die Figur?', pic: raster(c), tip: tip || 'Zähle Reihe für Reihe.', sol: l.length > 1 ? 'Reihe für Reihe: ' + plus(l) + '.' : `Es ist eine Reihe mit ${a} Kästchen.` }, a, { [u]: 'Das ist der Umfang, also der Rand außen herum. Gefragt ist, wie viele Kästchen innen liegen.' });
  }
  function umfangZahl(R, k, c, tip, sol) {
    const a = K.umfang(c), m = K.masse(c), l = laengen(K.umriss(c)), aussen = 2 * (m.b + m.h);
    const f = {};
    if (aussen < a) f[aussen] = 'So groß wäre der Umfang ohne die Einbuchtung. Auch in der Bucht ist Rand.';
    f[c.length] = 'Das ist die Zahl der Kästchen. Der Umfang ist der Weg außen herum.';
    return zahl({ k, q: UMFANG, pic: raster(c), tip, sol: sol || `Einmal außen herum: ${plus(l)}.` }, a, f);
  }
  function lFigur(R) {
    const b = R.int(2, 5), h = R.int(2, 5), s = R.int(1, b - 1), t = R.int(1, h - 1), c = [];
    for (let y = 0; y < h; y++) for (let x = 0; x < b; x++) if (x < s || y < t) c.push([x, y]);
    if (c.length < 5) return lFigur(R);
    return K.schiebe(c.map(R.pick(K.D4)));
  }
  function beides(R) {
    const c = figurenZufall(R, 5, 9, 4, 4, (f) => !K.istRechteck(f) && K.umfang(f) !== f.length), a = c.length, u = K.umfang(c);
    return { type: 'input', k: 'flaeche-umfang', q: 'Gib den Flächeninhalt in Kästchen und den Umfang in Kästchenlängen an.', pic: raster(c), fields: [{ label: 'Flächeninhalt', a, form: 'int' }, { label: 'Umfang', a: u, form: 'int' }],
      explain: (g) => (String(g[0]) === String(u) && String(g[1]) === String(a) ? 'Du hast beides vertauscht. Der Flächeninhalt liegt innen, der Umfang ist der Rand.' : null), tip: 'Mach zuerst das eine, dann das andere: innen Kästchen zählen, dann außen einmal herumlaufen.', sol: `Reihe für Reihe sind es ${plus(reihenZahl(c))} Kästchen. Außen herum sind es ${u} Kästchenlängen.` };
  }
  const flaechenFeld = (k, q, regel, c, tip, sol) => { const m = K.masse(c), dx = Math.floor((7 - m.b) / 2), dy = Math.floor((6 - m.h) / 2); return { type: 'geo-zellen', k, q, spalten: 7, zeilen: 6, max: 1, regel: Object.assign({ art: 'flaeche' }, regel), solution: zuZeilen(rueck(c, dx, dy), 7, 6), tip, sol }; };
  const paareZu = (n) => range(1, 7).filter((b) => n % b === 0 && n / b <= 6).map((b) => [b, n / b]);
  const volles = (b, h) => { const c = []; for (let y = 0; y < h; y++) for (let x = 0; x < b; x++) c.push([x, y]); return c; };
  function rechteckLegen(R) {
    const n = R.pick([6, 8, 9, 10, 12, 14, 15, 16, 18, 20, 21, 24, 25, 28, 30]), l = paareZu(n), [b, h] = R.pick(l);
    return flaechenFeld('rechteck-flaeche', `Zeichne ein Rechteck aus genau ${n} Kästchen.`, { flaeche: n, rechteck: true }, volles(b, h), 'Welche zwei Zahlen ergeben malgenommen die gesuchte Kästchenzahl? Beide müssen ins Feld passen.', `Zum Beispiel ${mal(h, 'Reihe', 'Reihen')} mit je ${b} Kästchen: ${h} · ${b} = ${n}.`);
  }
  /** Figuren aus ganzen und halben Kästchen: nur waagerechte, senkrechte und diagonale Seiten */
  function halbeKaestchen(R) {
    const art = R.pick(['dreieck', 'haus', 'trapez', 'schief', 'sechseck', 'gekappt', 'gekappt']), b = R.int(2, 5), h = R.int(1, 4), d = R.int(1, 3);
    return suche(400, () => {
      let P;
      if (art === 'dreieck') { const n = R.int(2, 3), w = R.pick([4, 6]); P = R.chance(0.5) ? [[0, n], [n, 0], [2 * n, n]] : [[0, 0], [w, 0], [0, w]]; }
      if (art === 'haus') { const n = R.int(1, 3), w = R.int(1, 3); P = [[0, n], [n, 0], [2 * n, n], [2 * n, n + w], [0, n + w]]; }
      if (art === 'trapez') P = [[d, 0], [d + b, 0], [d + b + d, d], [0, d]];
      if (art === 'schief') P = [[d, 0], [d + b, 0], [b, d], [0, d]];
      if (art === 'sechseck') P = [[d, 0], [d + b, 0], [2 * d + b, d], [d + b, 2 * d], [d, 2 * d], [0, d]];
      if (art === 'gekappt') { const w = R.int(3, 6), v = R.int(3, 6), [e, f, g, i] = range(1, 4).map(() => R.int(0, 2)); P = K.ecken([[e, 0], [w - f, 0], [w, f], [w, v - g], [w - g, v], [i, v], [0, v - i], [0, e]].filter((p, m, l) => !gleichP(p, l[(m + 1) % l.length]))); if (nurGerade(P) || !K.konvex(P)) return null; }
      if (!P) return null;
      P = drehe(R, P);
      const m = kasten(P), f = K.flaeche2(P);
      if (m.b > 6 || m.h > 6 || f % 2 || f < 6) return null;
      // Randstücke auf Kästchendiagonalen: jedes halbiert genau ein Kästchen
      const hl = summe(seiten(P).map(([x, y]) => (x && y ? Math.abs(x) : 0))), ganz = (f - hl) / 2;
      return zahl({ k: 'halbe', q: FLAECHE, pic: vieleckBild(P), tip: 'Zähle zuerst die ganzen Kästchen. Zwei halbe sind zusammen ein ganzes.', sol: `${mal(ganz, 'ganzes', 'ganze')} und ${hl} halbe Kästchen: ${ganz} + ${hl / 2} = ${f / 2}.` }, f / 2, { [ganz]: 'Das sind nur die ganzen Kästchen. Auch die halben gehören dazu.', [ganz + hl]: 'Du hast die halben Kästchen wie ganze gezählt.' });
    });
  }
  /** schräge Seiten, die keine Kästchen halbieren: zum Rechteck ergänzen, umlegen oder in Teile zerlegen */
  function zerlegen(R) {
    const art = R.pick(['dreieck', 'schief', 'dach']), q = FLAECHE, k = 'zerlegen';
    if (art === 'dreieck') {
      const [b, h] = suche(50, () => { const x = R.int(2, 6), y = R.int(2, 6); return x !== y && x * y % 2 === 0 ? [x, y] : null; }) || [4, 3];
      return zahl({ k, q, pic: vieleckBild(drehe(R, [[0, 0], [b, 0], [0, h]])), tip: 'Ergänze die Figur in Gedanken zu einem Rechteck. Welcher Teil davon ist sie?', sol: `Das ganze Rechteck hat ${b} · ${h} = ${b * h} Kästchen. Das Dreieck ist genau die Hälfte davon: ${b * h / 2}.` }, b * h / 2, { [b * h]: 'So viele Kästchen hat das ganze Rechteck. Das Dreieck füllt es nicht aus.' });
    }
    if (art === 'schief') {
      const d = R.int(1, 2), b = R.int(2, 6 - d), h = R.pick([3, 4, 5]);
      return zahl({ k, q, pic: vieleckBild(drehe(R, [[d, 0], [d + b, 0], [b, h], [0, h]])), tip: 'Schneide auf einer Seite ein Dreieck ab. Wo passt es wieder an?', sol: `Setzt du das Dreieck auf der anderen Seite an, entsteht ein Rechteck: ${b} · ${h} = ${b * h} Kästchen.` }, b * h, { [(b + d) * h]: 'So groß wäre das Rechteck um die ganze Figur. An zwei Ecken bleibt aber etwas frei.' });
    }
    const w = R.int(1, 3) * 2, h = R.int(1, 4), d = R.pick([1, 2, 3].filter((x) => x * 2 !== w && x + h <= 6)), dach = w * d / 2;
    return zahl({ k, q, pic: vieleckBild(drehe(R, [[0, d], [w / 2, 0], [w, d], [w, d + h], [0, d + h]])), tip: 'Trenne die Spitze vom Rechteck. Ergänze die Spitze dann in Gedanken selbst zu einem Rechteck.', sol: `Rechteck: ${w} · ${h} = ${w * h}. Spitze: die Hälfte von ${w} · ${d} = ${w * d}, also ${dach}. Zusammen ${w * h + dach}.` }, w * h + dach, { [w * h]: 'Das ist nur das Rechteck. Die Spitze gehört auch dazu.', [w * (h + d)]: 'So groß wäre das Rechteck um die ganze Figur. Neben der Spitze bleibt aber etwas frei.' });
  }
  /** Flächeninhalt und Umfang, zu denen es Figuren gibt */
  const LEGEN = [[5, 10], [5, 12], [6, 10], [6, 12], [6, 14], [7, 12], [7, 14], [7, 16], [8, 12], [8, 14], [8, 16], [9, 12], [9, 14], [9, 16], [10, 14], [10, 16]];
  function figurLegen(R) {
    const [n, u] = R.pick(LEGEN), c = suche(3000, () => { const x = figurZufall(R, n, 4, 4); return x && K.umfang(x) === u ? K.schiebe(x) : null; }) || volles(n / 2, 2);
    return flaechenFeld('figur-legen', `Lege eine zusammenhängende Figur: Flächeninhalt ${n} Kästchen, Umfang ${u} Kästchenlängen.`, { flaeche: n, umfang: u }, c, 'Je enger die Kästchen zusammenliegen, desto kleiner wird der Umfang. Lege erst alle Kästchen und verschiebe dann einzelne.', `Diese Figur hat ${n} Kästchen, und außen herum sind es ${u} Kästchenlängen.` + (u === 2 * Math.ceil(2 * Math.sqrt(n)) ? ' Kleiner kann der Umfang bei dieser Fläche nicht sein.' : ' Es gibt noch andere Lösungen.'));
  }
  function umfangVergleich(R) {
    const [b, h] = R.pick([[3, 3], [4, 3], [4, 2], [5, 2], [3, 2], [4, 4], [5, 3]]), u = 2 * (b + h), n = b * h;
    // vier Plätze: gleicher Umfang, kleinerer, größerer, irgendein anderer; lauter verschiedene Figuren
    const l = [null, null, null, null], platz = [(x) => x === u, (x) => x < u, (x) => x > u, (x) => x !== u], schon = new Set();
    for (let i = 0; i < 400 && l.includes(null); i++) {
      const c = figurenZufall(R, Math.max(3, n - 5), Math.max(4, n - 1), 5, 4), id = c && K.normal(K.zeig(c)), m = c ? platz.findIndex((t, j) => !l[j] && t(K.umfang(c))) : -1;
      if (m >= 0 && !schon.has(id) && c.length < n) { l[m] = c; schon.add(id); }
    }
    if (l.includes(null)) return null;
    return bilder(R, { k: 'umfang-vergleich', q: 'Welche Figur hat denselben Umfang wie dieses Rechteck, aber weniger Kästchen?'.replace('Rechteck', b === h ? 'Quadrat' : 'Rechteck'), pic: raster(volles(b, h)), tip: `Bestimme zuerst den Umfang des ${b === h ? 'Quadrats' : 'Rechtecks'}. Laufe dann bei jeder Figur außen herum.`, sol: `Beide haben den Umfang ${u}. Die Figur hat aber nur ${l[0].length} statt ${n} Kästchen.` }, l.map((c, i) => ({ ok: !i, svg: raster(c), why: i ? `Diese Figur hat den Umfang ${K.umfang(c)}.` : null })));
  }
  function bucht(R) {
    const c = figurenZufall(R, 6, 12, 5, 4, mitBucht), m = K.masse(c), a = K.umfang(c), aussen = 2 * (m.b + m.h);
    return umfangZahl(R, 'umfang-bucht', c, 'Vergiss die Einbuchtung nicht: Auch dort ist Rand.', `Das Rechteck außen herum hätte ${aussen}. Durch die Einbuchtung kommen noch ${a - aussen} dazu: ${a}.`);
  }
  function groessterUmfang(R) {
    const n = R.int(6, 9);
    return suche(60, () => {
      const l = range(1, 4).map(() => figurenZufall(R, n, n, 5, 4)), u = l.map((c) => K.umfang(c)), max = Math.max(...u);
      if (new Set(l.map((c) => K.normal(K.zeig(c)))).size < 4 || u.filter((x) => x === max).length !== 1 || !mitBucht(l[u.indexOf(max)])) return null;
      return bilder(R, { k: 'umfang-groesster', q: `Alle Figuren haben ${n} Kästchen. Welche hat den größten Umfang?`, tip: 'Wo liegen viele Kästchen eng beieinander, wo gibt es Buchten? Laufe außen herum und zähle.', sol: `Sie hat den Umfang ${max}. Bei den anderen berühren sich mehr Kästchenseiten, darum ist ihr Rand kürzer.` }, l.map((c, i) => ({ ok: u[i] === max, svg: raster(c), why: u[i] === max ? null : `Diese Figur hat den Umfang ${u[i]}. Eine andere hat mehr.` })));
    });
  }
  function ansetzen(R, um) {
    return suche(500, () => {
      const f = figurenZufall(R, 5, 8, 4, 4, (c) => (um < 0 ? mitBucht(c) : true)), m = f && K.masse(f);
      if (!f || m.b > 5 || m.h > 4) return null;
      const b = m.b + 2, h = m.h + 2, c = rueck(f, 1, 1), l = K.rand(c).filter((q) => K.umfang(c.concat([q])) - K.umfang(c) === um);
      if (!l.length || l.length > 3 || l.some((q) => K.hatLoch(c.concat([q])))) return null;
      return { type: 'geo-zellen', k: um ? 'ansetzen-kleiner' : 'ansetzen-gleich', q: `Setze ein Kästchen an die Figur. Der Umfang soll dabei ${um ? 'um 2 kleiner werden' : 'gleich bleiben'}.`, spalten: b, zeilen: h, max: 1, neu: 1, fest: zuFest(c, b, h), regel: { art: 'umfang', um }, solution: zuZeilen([l[0]], b, h),
        tip: um ? 'Suche einen Platz, an dem das neue Kästchen möglichst viel Rand verdeckt.' : 'Ein neues Kästchen verdeckt Rand und bringt neuen Rand mit. Wo ist beides gleich viel?', sol: um ? 'Dieser Platz hat drei Nachbarn. Das Kästchen verdeckt 3 Seiten und bringt nur 1 neue mit.' : 'In einer Ecke der Figur verdeckt das Kästchen 2 Seiten und bringt 2 neue mit.' };
    });
  }
  function rechteckAus(R) {
    const b = R.int(2, 7), h = R.int(2, 6), u = 2 * (b + h), n = b * h;
    return flaechenFeld('rechteck-beides', `Zeichne ein Rechteck: Umfang ${u} Kästchenlängen, Flächeninhalt ${n} Kästchen.`, { flaeche: n, umfang: u, rechteck: true }, volles(b, h), 'Länge und Breite sind zusammen halb so groß wie der Umfang.', `${b} + ${h} = ${b + h}, das Doppelte ist ${u}. Und ${b} · ${h} = ${n}.`);
  }
  function zaun(R) {
    const s = R.int(5, 13), u = 2 * s, l = range(1, Math.floor(s / 2)).map((x) => [x, s - x]), a = Math.max(...l.map(([x, y]) => x * y)), z = R.pick(['Ein Zaun', 'Ein Seil', 'Eine Lichterkette']), letzte = l.slice(-3).map(([x, y]) => `${x} · ${y} = ${x * y}`).join(', ');
    return zahl({ k: 'zaun', q: `${z} ist ${u} m lang und soll ein Rechteck einschließen. Die Seiten sind ganze Meter lang. Wie viele Quadratmeter Fläche sind höchstens möglich?`, tip: 'Länge und Breite sind zusammen halb so lang wie der ganze Rand. Probiere alle Rechtecke der Reihe nach durch.', sol: `Länge und Breite ergeben zusammen ${s}. ${letzte}${l.length > 3 ? '. Alle längeren, schmaleren Rechtecke sind kleiner' : ''}. Am größten ist ${a}.` }, a,
      Object.assign({ [s - 1]: 'Das ist das schmalste Rechteck. Es geht viel größer.', [u]: 'Das ist die Länge des Rands. Gefragt ist die Fläche innen.' }), 'm²');
  }
  function kleinsterRand(R) {
    const n = R.pick([12, 16, 18, 20, 24, 28, 30, 32, 36, 40, 42, 48]), l = range(1, n).filter((x) => n % x === 0 && x * x <= n).map((x) => [x, n / x]), k = R.chance(0.6), w = l.map(([x, y]) => 2 * (x + y)), a = k ? Math.min(...w) : Math.max(...w);
    return zahl({ k: 'rand-grenze', q: `Ein Rechteck besteht aus ${n} Quadraten mit 1 m Seitenlänge. Wie viele Meter lang ist sein Umfang ${k ? 'mindestens' : 'höchstens'}?`, tip: 'Suche alle Malaufgaben, bei denen die Zahl der Quadrate herauskommt. Zu jeder gehört ein Rechteck.', sol: l.map(([x, y], i) => `${x} mal ${y}: Umfang ${w[i]}`).join('; ') + `. Der ${k ? 'kleinste' : 'größte'} Wert ist ${a}.` }, a, k ? { [Math.max(...w)]: 'Das ist das Rechteck mit dem größten Umfang. Gefragt ist der kleinste.' } : { [Math.min(...w)]: 'Das ist das Rechteck mit dem kleinsten Umfang. Gefragt ist der größte.' }, 'm');
  }
  const RUNDUM = 'Laufe außen einmal herum und zähle jede Kästchenseite.';
  const geoflaeche = [
    (R) => (R.chance(0.6) ? flaecheZahl(R, 'flaeche-1', figurenZufall(R, 5, 9, 5, 3)) : umfangZahl(R, 'umfang-rechteck', volles(R.int(2, 6), R.int(1, 5)), RUNDUM)),
    (R) => { const c = lFigur(R); return R.chance(0.35) ? flaecheZahl(R, 'flaeche-l', c, 'Gefragt ist, was innen liegt. Teile die Figur in zwei Rechtecke.') : umfangZahl(R, 'umfang-l', c, 'Der Umfang ist der Weg außen herum, nicht die Zahl der Kästchen.'); },
    (R) => (R.chance(0.65) ? beides(R) : rechteckLegen(R)),
    (R) => (R.chance(0.7) ? halbeKaestchen(R) : zerlegen(R)),
    (R) => (R.chance(0.35) ? figurLegen(R) : umfangVergleich(R)),
    (R) => (R.chance(0.6) ? bucht(R) : groessterUmfang(R)),
    (R) => ansetzen(R, R.chance(0.5) ? 0 : -2),
    (R) => (R.chance(0.5) ? rechteckAus(R) : R.chance(0.5) ? zaun(R) : kleinsterRand(R)),
  ];

  /* ======================= 7: Körper ======================= */
  const DING = {
    zylinder: [['Eine Konservendose', 84, 110], ['Eine Litfaßsäule', 70, 170], ['Eine Stumpenkerze', 70, 90], ['Ein Eishockeypuck', 130, 44]],
    kegel: [['Ein Partyhut', 100, 130], ['Das Dach eines runden Turms', 130, 90], ['Ein Sandhaufen', 160, 70]],
    kugel: [['Eine Murmel', 70, 70], ['Ein Fußball', 120, 120], ['Eine Orange', 100, 100], ['Eine Seifenblase', 110, 110]],
    quader: [['Ein Schuhkarton', 150, 60, 90], ['Ein Ziegelstein', 140, 50, 70], ['Eine Streichholzschachtel', 110, 34, 70], ['Ein Kleiderschrank', 90, 150, 50], ['Ein dickes Buch', 100, 26, 130]],
    wuerfel: [['Eine Kiste mit lauter quadratischen Seiten', 90, 90, 90], ['Ein Pflasterstein mit lauter gleich langen Kanten', 110, 110, 110]],
    pyramide: [['Das Dach eines viereckigen Pavillons', 150, 85, 120], ['Das spitze Dach eines viereckigen Turms', 90, 130, 80], ['Ein Zelt mit quadratischem Boden und einer Spitze', 120, 90, 100]],
    prisma: [['Ein Zelt mit dreieckigem Eingang', 110, 90, 150], ['Ein Satteldach', 140, 70, 160], ['Eine lange Schachtel mit dreieckigen Enden', 60, 52, 200]],
  };
  const KN = Object.keys(DING), NAME = (k) => K.KOERPER[k].name, GENITIV = { zylinder: 'eines Zylinders', kegel: 'eines Kegels', kugel: 'einer Kugel', quader: 'eines Quaders', wuerfel: 'eines Würfels', pyramide: 'einer Pyramide', prisma: 'eines Prismas mit Dreieck' };
  const MERKSATZ = { zylinder: 'Ein Zylinder hat zwei gleich große Kreise und eine gebogene Fläche.', kegel: 'Ein Kegel hat einen Kreis, eine gebogene Fläche und eine Spitze.', kugel: 'Eine Kugel hat nur eine einzige gebogene Fläche, keine Ecke und keine Kante.', quader: 'Ein Quader hat sechs Rechtecke als Flächen. Gegenüberliegende sind gleich groß.', wuerfel: 'Ein Würfel hat sechs gleich große Quadrate als Flächen.', pyramide: 'Eine Pyramide mit Quadrat hat unten ein Quadrat und vier Dreiecke, die sich in einer Spitze treffen.', prisma: 'Ein Prisma mit Dreieck hat zwei gleiche Dreiecke und drei Rechtecke.' };
  const bildVon = (k, R) => { const d = R.pick(DING[k]); return [d[0], S.koerper(k, d[1], d[2], d[3] || 90)]; };
  const doppelt = (a, b) => (a === 'wuerfel' && b === 'quader') || (a === 'quader' && b === 'wuerfel'); // jeder Würfel ist auch ein Quader
  function benennen(R) {
    const k = R.pick(KN), [ding, pic] = bildVon(k, R), l = R.sample(KN.filter((x) => x !== k && !(k === 'wuerfel' && x === 'quader')), 3);
    return worte({ k: 'benennen', q: `${ding} hat ungefähr diese Form. Wie heißt der Körper?`, pic, tip: 'Welche Form haben die Flächen? Gibt es eine gebogene Fläche oder eine Spitze?', sol: MERKSATZ[k] }, NAME(k), l.map((x) => [NAME(x), `Vergleiche mit dem Bild: ${MERKSATZ[x]}`]));
  }
  function alltag(R) {
    const k = R.pick(KN), l = R.sample(KN.filter((x) => x !== k && !doppelt(k, x)), 3), a = R.pick(DING[k])[0];
    return worte({ k: 'alltag', q: `Welcher Gegenstand hat ungefähr die Form ${GENITIV[k]}?`, tip: 'Stell dir jeden Gegenstand von allen Seiten vor. Welche Flächen hat er?', sol: `${a}: ${MERKSATZ[k]}` }, a, l.map((x) => [R.pick(DING[x])[0], `Dieser Gegenstand hat ungefähr die Form ${GENITIV[x]}.`]));
  }
  const WAS = { ecken: ['Ecken', 'Zähle die Ecken oben und unten getrennt.'], kanten: ['Kanten', 'Zähle die Kanten unten, dann die oben und zuletzt die dazwischen.'], flaechen: ['Flächen', 'Zähle auch die Fläche, auf der der Körper steht.'] };
  const ZAEHLSOL = {
    quader: { ecken: '4 Ecken unten und 4 oben: 8.', kanten: '4 unten, 4 oben und 4 dazwischen: 12.', flaechen: 'Oben und unten, vorn und hinten, links und rechts: 6.' },
    pyramide: { ecken: '4 Ecken unten und die Spitze: 5.', kanten: '4 unten und 4 zur Spitze: 8.', flaechen: 'Unten ein Viereck und ringsum 4 Dreiecke: 5.' },
    prisma: { ecken: '2 Dreiecke mit je 3 Ecken: 6.', kanten: '2 Dreiecke mit je 3 Kanten und 3 Kanten dazwischen: 9.', flaechen: '2 Dreiecke und 3 Rechtecke: 5.' },
  };
  const TIPZAHL = { pyramide: { ecken: 'Zähle erst unten. Vergiss dann die Spitze nicht.', kanten: 'Zähle erst unten, dann die Kanten zur Spitze.', flaechen: 'Vergiss die Fläche nicht, auf der die Pyramide steht.' }, prisma: { ecken: 'Zähle zuerst die Ecken an einem Dreieck. Wie viele Dreiecke gibt es?', kanten: 'Zähle zuerst die Kanten der beiden Dreiecke, dann die Kanten dazwischen.', flaechen: 'Vergiss den Boden nicht.' } };
  const FORM = { quader: 'eines Quaders', wuerfel: 'eines Würfels', pyramide: 'einer Pyramide mit quadratischer Grundfläche', prisma: 'eines Prismas mit dreieckiger Grundfläche' };
  const DAT = { quader: 'ein Quader', wuerfel: 'ein Würfel', pyramide: 'eine Pyramide mit quadratischer Grundfläche', prisma: 'ein Prisma mit dreieckiger Grundfläche' };
  const TEILE = ['ecken', 'kanten', 'flaechen'];
  function teileZahl(R, k, arten) {
    const w = R.pick(arten), t = R.pick(TEILE), a = K.KOERPER[w][t], d = R.pick(DING[w]), mitBild = R.chance(0.7), f = {};
    TEILE.forEach((x) => { if (x !== t) f[K.KOERPER[w][x]] = `So viele ${WAS[x][0]} hat der Körper. Gefragt sind die ${WAS[t][0]}.`; });
    const q = R.chance(0.4) ? `Wie viele ${WAS[t][0]} hat ${DAT[w]}?` : `${d[0]} hat ungefähr die Form ${FORM[w]}. Wie viele ${WAS[t][0]} hat so ein Körper?`;
    return zahl(Object.assign({ k, q, tip: (TIPZAHL[w] || {})[t] || WAS[t][1], sol: ZAEHLSOL[w === 'wuerfel' ? 'quader' : w][t] }, mitBild ? { pic: S.koerper(w, d[1], d[2], d[3]) } : {}), a, f);
  }
  const EIGEN = [
    ['Welche Körper können rollen?', (k) => !K.KOERPER[k].eben, 'Zum Rollen braucht ein Körper eine gebogene Fläche.', 'Kugel, Zylinder und Kegel haben eine gebogene Fläche. Die anderen Körper haben nur ebene Flächen.', 'Dieser Körper hat nur ebene Flächen.'],
    ['Welche Körper haben nur ebene Flächen?', (k) => K.KOERPER[k].eben, 'Eine ebene Fläche liegt ganz auf dem Tisch auf. Prüfe jede Fläche.', 'Würfel, Quader, Pyramide und Prisma haben keine gebogene Fläche.', 'Dieser Körper hat eine gebogene Fläche.'],
    ['Welche Körper haben eine Spitze?', (k) => k === 'kegel' || k === 'pyramide', 'Welche Körper laufen nach oben immer enger zu, bis nur ein Punkt bleibt?', 'Kegel und Pyramide laufen auf einen Punkt zu, der gegenüber der Grundfläche liegt.', 'Dieser Körper läuft nicht auf eine Spitze zu.'],
    ['Welche Körper haben mindestens einen Kreis als Fläche?', (k) => k === 'kegel' || k === 'zylinder', 'Stell den Körper in Gedanken auf ein Blatt und umfahre ihn. Welche Fläche entsteht?', 'Der Zylinder hat zwei Kreise, der Kegel einen. Die Kugel hat gar keine ebene Fläche.', 'Keine Fläche dieses Körpers ist ein Kreis.'],
    ['Welche Körper haben mindestens ein Dreieck als Fläche?', (k) => k === 'prisma' || k === 'pyramide', 'Geh bei jedem Körper alle Flächen durch, auch die schrägen.', 'Die Pyramide hat vier Dreiecke, das Prisma mit Dreieck zwei.', 'Keine Fläche dieses Körpers ist ein Dreieck.'],
  ];
  function eigenschaft(R) {
    const [q, test, tip, sol, why] = R.pick(EIGEN), ja = KN.filter(test), l = R.sample(ja, R.int(Math.min(2, ja.length), Math.min(3, ja.length))).concat(R.sample(KN.filter((k) => !test(k)), R.int(2, 3)));
    return { type: 'choice', k: 'eigenschaft', q, options: KN.filter((k) => l.includes(k)).map((k) => ({ v: k, text: NAME(k), why: test(k) ? null : why })), a: KN.filter((k) => l.includes(k) && test(k)), tip, sol };
  }
  const KWAHR = [['Jeder Würfel ist auch ein Quader.', 'Ein Quader wird von sechs Rechtecken begrenzt. Quadrate sind besondere Rechtecke, also gehört der Würfel dazu.'], ['Ein Würfel hat genauso viele Kanten wie ein Quader.', 'Beide haben 12 Kanten. Nur die Längen können sich unterscheiden.'], ['Beim Würfel sind alle Kanten gleich lang.', 'Alle Flächen sind gleich große Quadrate.'],
    ['Eine Pyramide mit quadratischer Grundfläche hat so viele Ecken wie Flächen.', 'Es sind 5 Ecken und 5 Flächen.'], ['Gegenüberliegende Flächen eines Quaders sind gleich groß.', 'Vorn und hinten, oben und unten, links und rechts passen genau aufeinander.'], ['An jeder Ecke eines Quaders treffen sich drei Kanten.', 'Eine läuft zur Seite, eine nach hinten oder vorn und eine nach oben oder unten.']];
  const KFALSCH = [['Jeder Quader ist auch ein Würfel.', 'Ein Quader kann verschieden lange Kanten haben. Dann ist er kein Würfel.'], ['Ein Quader hat mehr Kanten als ein Würfel.', 'Beide haben gleich viele Kanten.'], ['Beim Quader sind immer alle Kanten gleich lang.', 'Das gilt nur beim Würfel.'], ['Ein Würfel hat mehr Ecken als ein Quader.', 'Beide haben gleich viele Ecken.'],
    ['Eine Pyramide mit quadratischer Grundfläche hat mehr Kanten als ein Würfel.', 'Die Pyramide hat 8 Kanten, der Würfel 12.'], ['An jeder Ecke eines Würfels treffen sich vier Kanten.', 'Es sind nur drei Kanten.'], ['Jede Fläche eines Quaders ist ein Quadrat.', 'Es sind Rechtecke. Nur beim Würfel sind alle Flächen Quadrate.'], ['Bei einer Pyramide mit quadratischer Grundfläche sind alle Flächen Dreiecke.', 'Unten ist ein Quadrat.'], ['Ein Quader hat vier Flächen.', 'Oben und unten gehören auch dazu: Es sind sechs.']];
  function vergleich(R) {
    return suche(30, () => {
      const [a, b] = R.sample(['quader', 'wuerfel', 'pyramide', 'prisma'], 2), t = R.pick(TEILE), x = K.KOERPER[a][t], y = K.KOERPER[b][t];
      return x > y ? zahl({ k: 'vergleich', q: `Wie viele ${WAS[t][0]} hat ${DAT[a]} mehr als ${DAT[b]}?`, tip: `Zähle zuerst bei jedem Körper einzeln die ${WAS[t][0]}. Vergleiche dann.`, sol: `${x} − ${y} = ${x - y}.` }, x - y, { [x]: `So viele ${WAS[t][0]} hat ${DAT[a]}. Wie groß ist der Unterschied?`, [y]: `So viele ${WAS[t][0]} hat ${DAT[b]}. Wie groß ist der Unterschied?` }) : null;
    });
  }
  /** Körper für Steckbriefe: Prismen und Pyramiden über einem Vieleck */
  const VIELECK = { 3: 'Dreieck', 4: 'Viereck', 5: 'Fünfeck', 6: 'Sechseck', 7: 'Siebeneck', 8: 'Achteck', 9: 'Neuneck', 10: 'Zehneck' };
  const STECK = [3, 4, 5, 6].map((n) => [n === 4 ? 'Quader' : 'Prisma mit ' + VIELECK[n], K.prisma(n), n, 'prisma']).concat([3, 4, 5, 6].map((n) => [n === 4 ? 'Pyramide mit Quadrat' : 'Pyramide mit ' + VIELECK[n], K.pyramide(n), n, 'pyramide']));
  const steckText = (z, wahl) => und(wahl.map((t) => `${z[t]} ${WAS[t][0]}`));
  const steckSol = ([, z, n, art]) => (art === 'prisma' ? `Zwei ${VIELECK[n]}e mit je ${n} Ecken und ${n} Kanten, dazu ${n} Kanten dazwischen: ${z.ecken} Ecken, ${z.kanten} Kanten und ${z.flaechen} Flächen.` : `Unten ${n} Ecken und ${n} Kanten, dazu die Spitze und ${n} Kanten zu ihr: ${z.ecken} Ecken, ${z.kanten} Kanten und ${z.flaechen} Flächen.`);
  function steckbrief(R) {
    const s = R.pick(STECK), wahl = R.pick([TEILE, ['ecken', 'kanten'], ['ecken', 'flaechen'], ['kanten', 'flaechen']]), l = R.sample(STECK.filter((x) => x !== s && !wahl.every((t) => x[1][t] === s[1][t])), 3);
    return worte({ k: 'steckbrief', q: `Ein Körper hat ${steckText(s[1], wahl)}. Welcher ist es?`, tip: `Zähle bei jedem Körper zuerst die ${WAS[wahl[0]][0]}. Welche scheiden aus?`, sol: steckSol(s) }, s[0], l.map((x) => { const t = wahl.find((y) => x[1][y] !== s[1][y]); return [x[0], `Dieser Körper hat ${x[1][t]} ${WAS[t][0]}.`]; }));
  }
  const RAETSEL = [
    [['Ich habe eine Spitze.', 'Ich kann rollen.'], 'kegel'], [['Ich habe eine Spitze.', 'Ich habe nur ebene Flächen.'], 'pyramide'], [['Ich kann rollen.', 'Ich habe genau zwei Kreise als Flächen.'], 'zylinder'], [['Ich habe nur ebene Flächen.', 'Genau zwei davon sind Dreiecke.'], 'prisma'], [['Ich habe 12 Kanten.', 'Alle meine Kanten sind gleich lang.'], 'wuerfel'],
    [['Ich habe 8 Ecken.', 'Meine Kanten sind nicht alle gleich lang.'], 'quader'], [['Ich kann in jede Richtung rollen.', 'Ich habe keine einzige Kante.'], 'kugel'], [['Ich habe 5 Flächen.', 'Vier davon sind Dreiecke.'], 'pyramide'], [['Ich habe 5 Flächen.', 'Drei davon sind Rechtecke.'], 'prisma'], [['Ich habe eine gebogene Fläche.', 'Genau eine meiner Flächen ist ein Kreis.'], 'kegel'], [['Ich habe gleich viele Ecken und Flächen.', 'Unten bin ich viereckig.'], 'pyramide'],
    [['Ich habe 9 Kanten.', 'Zwei meiner Flächen sind Dreiecke.'], 'prisma'], [['Ich habe 6 Flächen.', 'Sie sind alle Quadrate.'], 'wuerfel'], [['Ich habe eine gebogene Fläche.', 'Ich habe zwei ebene Flächen.'], 'zylinder'],
  ];
  /** Körper, zu denen der erste Satz passt: Sie kommen zuerst in die Auswahl, damit der zweite Satz gebraucht wird */
  const ERST = {
    'Ich habe eine Spitze.': ['kegel', 'pyramide'], 'Ich kann rollen.': ['kegel', 'zylinder', 'kugel'], 'Ich habe eine gebogene Fläche.': ['kegel', 'zylinder', 'kugel'], 'Ich habe nur ebene Flächen.': ['quader', 'wuerfel', 'pyramide', 'prisma'], 'Ich habe 12 Kanten.': ['quader', 'wuerfel'], 'Ich habe 8 Ecken.': ['quader', 'wuerfel'], 'Ich habe 6 Flächen.': ['quader', 'wuerfel'], 'Ich habe 5 Flächen.': ['pyramide', 'prisma'],
  };
  function raetsel(R) {
    const [s, k] = R.pick(RAETSEL), nah = ERST[s[0]] || [], l = R.shuffle(nah.filter((x) => x !== k)).concat(R.shuffle(KN.filter((x) => x !== k && !nah.includes(x)))).slice(0, 3);
    return worte({ k: 'raetsel', q: s.join(' ') + ' Welcher Körper bin ich?', tip: 'Streiche nach jedem Satz die Körper, zu denen er nicht passt.', sol: MERKSATZ[k] }, NAME(k), l.map((x) => [NAME(x), 'Dieser Satz passt nicht dazu: ' + s[nah.includes(x) ? 1 : 0]]));
  }
  function draht(R) {
    const art = R.pick(['wuerfel', 'quader', 'quader', 'rueck', 'material']);
    if (art === 'wuerfel') { const a = R.int(3, 15); return zahl({ k: 'draht-wuerfel', q: `Ein Würfel aus Draht hat ${a} cm lange Kanten. Wie viel Draht braucht man dafür?`, tip: 'Wie viele Kanten hat ein Würfel? Jede braucht ein Stück Draht.', sol: `12 · ${a} cm = ${12 * a} cm.` }, 12 * a, { [6 * a]: 'Ein Würfel hat 6 Flächen, aber mehr Kanten.', [4 * a]: 'Das reicht nur für ein Quadrat.', [8 * a]: 'Ein Würfel hat 8 Ecken, aber mehr Kanten.' }, 'cm'); }
    if (art === 'rueck') { const a = R.int(3, 12); return zahl({ k: 'draht-rueck', q: `Aus ${12 * a} cm Draht wird das Kantenmodell eines Würfels gebaut. Es bleibt nichts übrig. Wie lang ist jede Kante?`, tip: 'Alle Kanten sind gleich lang. Auf wie viele Kanten verteilt sich der Draht?', sol: `Ein Würfel hat 12 Kanten: ${12 * a} cm : 12 = ${a} cm.` }, a, { [2 * a]: 'Ein Würfel hat mehr als 6 Kanten.', [3 * a]: 'Ein Würfel hat mehr als 4 Kanten.' }, 'cm'); }
    if (art === 'material') { const [n, z, m, ka] = R.pick(STECK), g = `${z.kanten} Stäbe und ${z.ecken} Kugeln`; return { type: 'input', k: 'material', q: `Du baust aus Stäben und Knetkugeln das Kantenmodell für diesen Körper: ${n}. An jeder Ecke sitzt eine Kugel. Wie viele Stäbe und Kugeln brauchst du?`, fields: [{ label: 'Stäbe', a: z.kanten, form: 'int' }, { label: 'Kugeln', a: z.ecken, form: 'int' }], explain: (x) => (String(x[0]) === String(z.ecken) && String(x[1]) === String(z.kanten) ? 'Du hast Stäbe und Kugeln vertauscht. Stäbe sind die Kanten, Kugeln die Ecken.' : null), tip: 'Jeder Stab ist eine Kante, jede Kugel eine Ecke. Zähle von unten nach oben.', sol: ka === 'prisma' ? `${m} Stäbe unten, ${m} oben und ${m} dazwischen, dazu zweimal ${m} Kugeln: ${g}.` : `${m} Stäbe unten und ${m} zur Spitze, dazu ${m} Kugeln unten und eine für die Spitze: ${g}.` }; }
    const [a, b, c] = R.shuffle(range(2, 12)).slice(0, 3).sort((x, y) => y - x);
    return zahl({ k: 'draht-quader', q: `Ein Quader aus Stäben ist ${a} cm lang, ${b} cm breit und ${c} cm hoch. Wie lang sind alle Stäbe zusammen?`, pic: S.quader(a * 14, c * 14, b * 14, { masse: [a + ' cm', b + ' cm', c + ' cm'] }), tip: 'Jede Länge kommt mehrmals vor. Schau, welche Kanten gleich lang sind.', sol: `Jede Länge kommt 4-mal vor: ${4 * a} + ${4 * b} + ${4 * c} = ${4 * (a + b + c)} cm.` }, 4 * (a + b + c),
      { [a + b + c]: 'Du hast jede Länge nur einmal genommen.', [a * b * c]: 'Du hast die drei Längen malgenommen. Gefragt ist die Länge aller Stäbe zusammen.', [2 * (a + b)]: 'Das ist nur der Boden.' }, 'cm');
  }
  const KANTENFRAGE = [
    ['kante-parallel', 'Wie viele andere Kanten sind parallel zur roten Kante?', (a, b) => dirK(a) === dirK(b), 'Welche Kanten zeigen in dieselbe Richtung?', 'In jede Richtung laufen 4 Kanten. Ohne die rote sind es 3.', { 4: 'Die rote Kante selbst zählt nicht mit.', 1: 'Es gibt noch mehr Kanten in derselben Richtung, auch hinten.' }],
    ['kante-senkrecht', 'Wie viele Kanten stoßen an die rote Kante und stehen senkrecht auf ihr?', (a, b) => trifft(a, b), 'Schau dir beide Enden der roten Kante an.', 'An jedem Ende stoßen zwei Kanten an. 2 + 2 = 4.', { 2: 'Das ist nur ein Ende der roten Kante.', 8: 'Nicht jede dieser Kanten berührt die rote.' }],
    ['kante-fern', 'Wie viele Kanten berühren die rote Kante nicht?', (a, b) => !trifft(a, b), 'Wie viele Kanten hat der Quader? Welche davon stoßen an die rote?', 'Der Quader hat 12 Kanten. Die rote selbst und 4 anstoßende fallen weg: 12 − 1 − 4 = 7.', { 8: 'Die rote Kante selbst zählt nicht mit.', 3: 'Nicht nur die parallelen Kanten sind von der roten getrennt.' }],
  ];
  const dirK = ([a, b]) => a ^ b, trifft = (a, b) => dirK(a) !== dirK(b) && a.some((x) => b.includes(x));
  function kantenLage(R) {
    const i = R.pick(range(0, 11).filter((x) => !K.QUADERKANTEN[x].includes(4))), [k, q, test, tip, sol, f] = R.pick(KANTENFRAGE), [b, h, t] = R.pick([[150, 80, 100], [100, 120, 90], [110, 70, 150], [90, 90, 90]]);
    return zahl({ k, q, pic: S.quader(b, h, t, { rot: i }), tip, sol }, K.QUADERKANTEN.filter((x, j) => j !== i && test(K.QUADERKANTEN[i], x)).length, f);
  }
  const PAAR = { parallel: 'Sie sind parallel.', senkrecht: 'Sie stoßen aneinander und sind senkrecht zueinander.', fern: 'Sie sind nicht parallel und treffen sich auch verlängert nie.' };
  function kantenPaar(R) {
    const a = R.pick(Object.keys(PAAR)), Q = K.QUADERKANTEN, art = (x, y) => (dirK(x) === dirK(y) ? 'parallel' : trifft(x, y) ? 'senkrecht' : 'fern');
    const [i, j] = suche(400, () => { const p = R.int(0, 11), q = R.int(0, 11); return p !== q && !(Q[p].includes(4) && Q[q].includes(4)) && art(Q[p], Q[q]) === a ? [p, q] : null; }), [b, h, t] = R.pick([[150, 80, 100], [100, 120, 90], [110, 70, 150], [90, 90, 90]]);
    const warum = { parallel: 'Parallele Kanten zeigen in dieselbe Richtung. Diese beiden zeigen in verschiedene Richtungen.', senkrecht: 'Die beiden Kanten haben keine gemeinsame Ecke.', fern: a === 'parallel' ? 'Vergleiche die Richtungen: Beide Kanten laufen gleich.' : 'Die beiden Kanten haben eine gemeinsame Ecke. Dort treffen sie sich.' };
    return worte({ k: 'kanten-paar', q: 'Wie liegen die beiden roten Kanten am Quader zueinander?', pic: S.quader(b, h, t, { rot: [i, j] }), tip: 'Vergleiche zuerst die Richtungen. Suche dann eine gemeinsame Ecke. Gestrichelte Kanten liegen hinten.',
      sol: { parallel: 'Beide Kanten laufen in dieselbe Richtung, und ihr Abstand ist überall gleich.', senkrecht: 'Beide Kanten enden an derselben Ecke. Dort bilden sie einen rechten Winkel.', fern: 'Die Kanten zeigen in verschiedene Richtungen und haben keine gemeinsame Ecke. Eine läuft an der anderen vorbei. Das gibt es nur im Raum, nicht auf einem Blatt.' }[a] },
    PAAR[a], Object.keys(PAAR).filter((x) => x !== a).map((x) => [PAAR[x], warum[x]]), Object.keys(PAAR).map((x) => PAAR[x]));
  }
  const quaderMasse = (R) => R.sample(range(1, 5), 3).sort((a, b) => b - a);
  const FL = (x, y) => `${Math.max(x, y)} cm × ${Math.min(x, y)} cm`;
  function fehlendeFlaeche(R) {
    const [a, b, c] = quaderMasse(R), l = [FL(a, b), FL(a, c), FL(b, c)], i = R.int(0, 2), da = R.shuffle(l.concat(l.filter((_, j) => j !== i))), quadrat = FL(c, c);
    return worte({ k: 'fehlende-flaeche', q: `Ein Quader ist ${a} cm lang, ${b} cm breit und ${c} cm hoch. Für sein Netz sind schon fünf Flächen ausgeschnitten: ${da.join(', ')}. Welche Fläche fehlt?`, tip: 'Jede Fläche hat gegenüber eine gleich große.', sol: `${und(l.filter((_, j) => j !== i))} sind doppelt da, ${l[i]} erst einmal.` }, l[i],
      l.filter((_, j) => j !== i).map((x) => [x, 'Diese Größe ist schon zweimal da.']).concat([[quadrat, 'Diese Größe kommt an dem Quader gar nicht vor.']]));
  }
  /** vier Flächen sind da, zwei fehlen */
  function zweiFehlen(R) {
    const [a, b, c] = quaderMasse(R), l = [FL(a, b), FL(a, c), FL(b, c)], paare = [[0, 0], [1, 1], [2, 2], [0, 1], [0, 2], [1, 2]], p = R.pick(paare.concat(paare.slice(3))), text = ([i, j]) => (i === j ? `zweimal ${l[i]}` : `${l[i]} und ${l[j]}`);
    const da = l.concat(l);
    p.forEach((i) => da.splice(da.indexOf(l[i]), 1));
    return worte({ k: 'fehlende-flaeche', q: `Ein Quader ist ${a} cm lang, ${b} cm breit und ${c} cm hoch. Für sein Netz sind schon vier Flächen ausgeschnitten: ${R.shuffle(da).join(', ')}. Welche zwei Flächen fehlen?`, tip: 'Überlege zuerst, welche drei Größen an dem Quader vorkommen. Jede gibt es zweimal.', sol: `Nötig sind je zweimal ${und(l)}. Es fehlen also noch: ${text(p)}.` }, text(p),
      R.sample(paare.filter((x) => x !== p), 3).map((x) => [text(x), 'Dann wäre eine Größe zu oft da und eine andere zu selten.']));
  }
  function quaderNetzWahl(R) {
    const [a, b, c] = suche(50, () => { const m = quaderMasse(R); return m[0] <= 4 ? m : null; }) || [3, 2, 1], f = K.lies(lage(R, R.pick(K.NETZE))), M = R.shuffle([a, b, c]), u = 26;
    const gut = K.quadernetz(f, M[0], M[1], M[2]);
    // nur Querformat: Hochkant wären die Kästchen in den Antwortbildern zu klein
    if (!gut || Math.max(...gut.map((q) => q.x + q.b)) < Math.max(...gut.map((q) => q.y + q.h))) return null;
    const blatt = f.map((p, i) => i).filter((i) => f.filter((q) => K.nachbarn(f[i]).some((n) => gleichP(n, q))).length === 1), i = R.pick(blatt), j = R.pick(blatt.filter((x) => x !== i));
    const norm = (r) => { const x = Math.min(...r.map((q) => q.x)), y = Math.min(...r.map((q) => q.y)); return r.map((q) => ({ x: q.x - x, y: q.y - y, b: q.b, h: q.h })); };
    // falsche Netze: eine Außenfläche zu groß, eine Fläche fehlt, falsche Maße
    const zuGross = norm(gut.map((r, m) => { if (m !== i) return r; const n = gut[f.findIndex((q) => K.nachbarn(f[i]).some((z) => gleichP(z, q)))], neben = r.x + r.b <= n.x || r.x >= n.x + n.b; return neben ? { x: r.x < n.x ? r.x - 1 : r.x, y: r.y, b: r.b + 1, h: r.h } : { x: r.x, y: r.y < n.y ? r.y - 1 : r.y, b: r.b, h: r.h + 1 }; }));
    const fehlt = norm(gut.filter((_, m) => m !== j)), anders = K.quadernetz(f, M[0], M[1], M[2] + 1);
    const ueber = (r) => r.some((p, m) => r.slice(m + 1).some((q) => p.x < q.x + q.b && q.x < p.x + p.b && p.y < q.y + q.h && q.y < p.y + p.h));
    if (!anders || ueber(zuGross) || [gut, zuGross, fehlt, anders].some((r) => Math.max(...r.map((q) => Math.max(q.x + q.b, q.y + q.h))) > 12)) return null;
    return bilder(R, { k: 'quadernetz', q: `Welches Netz passt zu einem Quader, der ${a} cm lang, ${b} cm breit und ${c} cm hoch ist? Ein Kästchen ist 1 cm breit.`, pic: S.quader(a * 30, c * 30, b * 30, { masse: [a + ' cm', b + ' cm', c + ' cm'] }), tip: 'Jede Größe muss genau zweimal vorkommen. Prüfe auch, ob alle sechs Flächen da sind.', sol: `Die Flächen ${FL(a, b)}, ${FL(a, c)} und ${FL(b, c)} sind je zweimal da, und Kanten, die sich treffen, sind gleich lang.` },
      [{ ok: true, svg: S.quadernetz(gut, u) }, { svg: S.quadernetz(zuGross, u), why: 'Hier ist eine Fläche größer als die Fläche, die ihr gegenüberliegen soll.' }, { svg: S.quadernetz(fehlt, u), why: 'Dieses Netz hat nur fünf Flächen.' }, { svg: S.quadernetz(anders, u), why: 'Dieses Netz gehört zu einem Quader mit anderen Maßen.' }]);
  }
  function rueckwaerts(R) {
    const art = R.pick(['prisma', 'pyramide']), n = R.int(3, 10), z = K[art](n), t = R.pick(TEILE), ziel = R.pick(['grund'].concat(TEILE.filter((x) => x !== t))), a = ziel === 'grund' ? n : z[ziel], N = art === 'prisma' ? 'Ein Prisma' : 'Eine Pyramide', f = {};
    if (n !== a) f[n] = 'So viele Ecken hat die Grundfläche. Gefragt ist etwas anderes.';
    f[z[t]] = `Das ist die Zahl der ${WAS[t][0]} aus der Aufgabe.`;
    const erst = art === 'prisma' ? { ecken: `Ein Prisma hat oben und unten gleich viele Ecken: ${z.ecken} : 2 = ${n}.`, kanten: `Unten, oben und dazwischen sind gleich viele Kanten: ${z.kanten} : 3 = ${n}.`, flaechen: `Ohne Boden und Deckel bleiben ${n} Seitenflächen.` }[t] : { ecken: `Ohne die Spitze bleiben ${n} Ecken unten.`, kanten: `Unten sind so viele Kanten wie zur Spitze: ${z.kanten} : 2 = ${n}.`, flaechen: `Ohne den Boden bleiben ${n} Dreiecke, also ${n} Ecken unten.` }[t];
    const dann = ziel === 'grund' ? ` Die Grundfläche hat ${n} Ecken.` : ' ' + (art === 'prisma' ? { ecken: `Zweimal ${n} Ecken sind ${a}.`, kanten: `Dreimal ${n} Kanten sind ${a}.`, flaechen: `Mit Boden und Deckel sind es ${n} + 2 = ${a} Flächen.` } : { ecken: `Mit der Spitze sind es ${n} + 1 = ${a} Ecken.`, kanten: `Zweimal ${n} Kanten sind ${a}.`, flaechen: `Mit dem Boden sind es ${n} + 1 = ${a} Flächen.` })[ziel];
    return zahl({ k: 'rueckwaerts', q: `${N} hat ${z[t]} ${WAS[t][0]}. Wie viele ${ziel === 'grund' ? 'Ecken hat ihre Grundfläche' : WAS[ziel][0] + ' hat ' + (art === 'prisma' ? 'es' : 'sie')}?`.replace('ihre Grundfläche', (art === 'prisma' ? 'seine' : 'ihre') + ' Grundfläche'), tip: art === 'prisma' ? 'Bei einem Prisma sind Boden und Deckel gleiche Vielecke. Überlege zuerst, wie viele Ecken der Boden hat.' : 'Unten sind so viele Kanten wie zur Spitze. Überlege zuerst, wie viele Ecken der Boden hat.', sol: erst + dann }, a, f);
  }
  function abgeschnitten(R) {
    const w = R.pick(['wuerfel', 'quader', 'prisma']), z = K.KOERPER[w], n = R.int(1, w === 'prisma' ? 6 : 8), t = R.pick(TEILE), plusJe = { ecken: 2, kanten: 3, flaechen: 1 }[t], a = z[t] + n * plusJe;
    const wort = ['eine Ecke', 'zwei Ecken', 'drei Ecken', 'vier Ecken', 'fünf Ecken', 'sechs Ecken', 'sieben Ecken', 'acht Ecken'][n - 1], alle = n === z.ecken, DATIV = { wuerfel: 'einem Würfel', quader: 'einem Quader', prisma: 'einem Prisma mit dreieckiger Grundfläche' }[w];
    return zahl({ k: 'abgeschnitten', q: `Von ${DATIV} ${n === 1 ? 'wird eine Ecke' : 'werden ' + (alle ? `alle ${n} Ecken` : wort)} gerade abgeschnitten, sodass ${n === 1 ? 'dort ein kleines Dreieck' : 'jedes Mal ein kleines Dreieck'} entsteht.${n > 1 ? ' Die Schnitte berühren sich nicht.' : ''} Wie viele ${WAS[t][0]} hat der Körper jetzt?`,
      tip: { ecken: 'Bei jedem Schnitt verschwindet eine Ecke. Wie viele kommen neu dazu?', kanten: 'Keine Kante verschwindet ganz. Wie viele kommen bei jedem Schnitt neu dazu?', flaechen: 'Keine Fläche verschwindet ganz. Was kommt bei jedem Schnitt dazu?' }[t],
      sol: t === 'ecken' ? (n === 1 ? `Eine Ecke fällt weg, drei kommen dazu: ${z.ecken} − 1 + 3 = ${a}.` : `Je Schnitt fällt eine Ecke weg und drei kommen dazu: ${z.ecken} − ${n} + ${3 * n} = ${a}.`) : t === 'kanten' ? `Jedes kleine Dreieck bringt 3 neue Kanten: ${z.kanten} + ${3 * n} = ${a}.` : `Jeder Schnitt bringt eine neue Fläche: ${z.flaechen} + ${n} = ${a}.` }, a,
    Object.assign({ [z[t]]: 'So viele waren es vor dem Schneiden.' }, t === 'ecken' ? { [z.ecken - n]: 'Du hast nur die Ecken abgezogen, die wegfallen. Es entstehen auch neue.', [z.ecken + 3 * n]: 'Die abgeschnittenen Ecken selbst sind weg.' } : {}));
  }
  const geokoerper = [
    (R) => (R.chance(0.45) ? benennen(R) : alltag(R)),
    (R) => (R.chance(0.45) ? teileZahl(R, 'teile-quader', ['quader', 'wuerfel']) : eigenschaft(R)),
    (R) => (R.chance(0.3) ? teileZahl(R, 'teile-pyramide', ['pyramide']) : R.chance(0.55) ? satz(R, 'satz-koerper', KWAHR, KFALSCH, 'Denk an ein Beispiel und prüfe jeden Satz daran. Sind Quadrate auch Rechtecke?') : vergleich(R)),
    (R) => (R.chance(0.35) ? teileZahl(R, 'teile-prisma', ['prisma']) : steckbrief(R)),
    draht,
    (R) => (R.chance(0.3) ? kantenLage(R) : R.chance(0.65) ? kantenPaar(R) : raetsel(R)),
    (R) => (R.chance(0.15) ? fehlendeFlaeche(R) : R.chance(0.45) ? zweiFehlen(R) : quaderNetzWahl(R)),
    (R) => (R.chance(0.6) ? rueckwaerts(R) : abgeschnitten(R)),
  ];

  /* ======================= Karten, Stufentexte, Schnittstelle ======================= */
  const karte = (title, text, pic) => ({ title, text, pic });
  const fertig = (id, title, icon, stufen, levels, card) => ({ id, title, icon, levels, card, minVariety: 25, gen: (lv, R) => suche(60, () => stufen[lv - 1](R)) });
  const SPIEGELBILD = S.gitterbild({ b: 4, h: 5, vielecke: [{ P: HAUS }], geraden: [{ p: [2, 0], q: [2, 5], art: 'achse' }] });
  const skills = [
    fertig('geonetz', 'Würfelnetze und Kippen', '📦', geonetz,
      ['ein Würfelnetz unter drei Figuren erkennen', 'Netze mit Viererreihe erkennen, Gegenflächen in einer Reihe', 'ein sechstes Quadrat an die Viererreihe setzen, Gegenflächen bestimmen', 'Netze ohne Viererreihe erkennen und ergänzen', 'Gegenflächen um die Ecke, deckungsgleiche Netze', 'Würfel zweimal kippen, Zahlen im Netz ergänzen', 'Würfel dreimal kippen, Würfelbild zum Netz finden', 'Welche Fläche stößt an welche Kante? Vier- bis fünfmal kippen'],
      karte('Würfelnetze und Kippen', ['Ein Würfelnetz hat 6 Quadrate. Beim Falten bekommt jede Seite des Würfels genau eines.', 'So prüfst du: Lege ein Feld als Boden fest und klappe die anderen der Reihe nach hoch. Landen zwei auf derselben Seite, ist es kein Netz.'], S.figur(K.lies('#.../####/..#.')))),
    fertig('geobau', 'Würfelbauten', '🏗️', geobau,
      ['Würfel zählen, Bauplan auswählen (2 mal 2 Felder)', 'Würfel zählen (3 mal 2 Felder), Bauplan eintippen', 'Bauplan bis Höhe 3, Ansicht von vorn auswählen', 'Ansichten von vorn und von rechts zeichnen', 'Bauplan mit 3 mal 3 Feldern, fehlende Würfel bis zum Quader', 'Gebäude mit halb verdeckten Säulen', 'Ansichten von allen Seiten nur aus dem Bauplan, unsichtbare Würfel zählen', 'Bauplan zu zwei Ansichten, auch mit möglichst wenigen Würfeln'],
      karte('Würfelbauten', ['Ein Bauplan zeigt das Gebäude von oben. Jede Zahl nennt die Höhe der Säule auf diesem Feld. Die untere Reihe ist vorn.', 'In einer Ansicht siehst du von jeder Spalte nur die höchste Säule. Von rechts gesehen liegt vorn links.'], S.bau(K.plan('321/210')))),
    fertig('geosym', 'Spiegeln und Symmetrieachsen', '🦋', geosym,
      ['Symmetrieachse erkennen, Kästchen nach rechts und links spiegeln', 'nach oben und unten spiegeln, Symmetrieachsen zählen', 'halbe Figuren ergänzen, Symmetrieachsen beim Rechteck', 'Figuren mit Abstand spiegeln, Achsen einzeichnen', 'Figuren spiegeln, die über die Achse reichen, Figuren ohne Achse', 'an schrägen Achsen spiegeln, Figuren mit vier Achsen', 'ein Kästchen ergänzen oder entfernen, damit die Figur achsensymmetrisch wird', 'an zwei Achsen spiegeln, Figuren mit vorgegebener Zahl von Achsen zeichnen'],
      karte('Spiegeln und Symmetrieachsen', ['Eine Figur ist achsensymmetrisch, wenn beide Hälften beim Umklappen genau aufeinanderliegen. Die Faltlinie heißt Symmetrieachse.', 'Beim Spiegeln bleibt der Abstand zur Achse gleich, nur die Seite wechselt.'], SPIEGELBILD)),
    fertig('geomass', 'Vergrößern und Verkleinern', '🔎', geomass,
      ['doppelt so große Rechtecke erkennen und zeichnen', 'Rechtecke im Maßstab 2:1 und 1:2', 'Figuren mit sechs bis acht Ecken im Maßstab 2:1 und 1:2', 'Figuren mit schrägen Seiten, Maßstab bestimmen', 'Maßstab 3:1 und 1:3', 'Längen im Grundriss und in Wirklichkeit, vor allem 1:50', 'Kästchenzahl beim Vergrößern, falsche Ecke finden', 'in zwei Schritten vergrößern, Maßstab aus zwei Längen'],
      karte('Maßstab', ['2:1 heißt: Jede Seite wird im Bild doppelt so lang. 1:2 heißt: Jede Seite wird halb so lang.', 'Steht die größere Zahl vorn, wird das Bild größer. Steht sie hinten, wird es kleiner. Die Form bleibt gleich.'], S.paar(rechteck(2, 1), rechteck(4, 2)))),
    fertig('geolage', 'Rechter Winkel, senkrecht, parallel', '🛤️', geolage,
      ['rechte Winkel zählen', 'rechte Winkel antippen, parallele und senkrechte Geraden am Gitter', 'rechte Winkel auf der Spitze, Lage von Seiten beschreiben', 'Parallele und Senkrechte auf Kästchendiagonalen zeichnen', 'Parallelen mit anderen Schritten erkennen und zeichnen', 'Senkrechte mit anderen Schritten, rechte Winkel in schrägen Figuren', 'Vierecke nach Eigenschaften auswählen, Aussagen prüfen', 'schräge Rechtecke ergänzen, Vierecke nach Vorgabe zeichnen'],
      karte('Rechter Winkel, senkrecht, parallel', ['Ein rechter Winkel sieht aus wie die Ecke eines Blatts Papier. Er kann auch schräg liegen.', 'Senkrecht zueinander heißt: Die Linien bilden einen rechten Winkel. Parallel heißt: Der Abstand ist überall gleich, die Linien treffen sich nie.'], S.gitterbild({ b: 6, h: 4, geraden: [{ p: [0, 1], q: [6, 1], art: 'vorgabe', name: 'g' }, { p: [0, 3], q: [6, 3] }, { p: [2, 0], q: [2, 4] }] }))),
    fertig('geoflaeche', 'Fläche und Umfang', '🟩', geoflaeche,
      ['Kästchen zählen, Umfang eines Rechtecks', 'Fläche und Umfang bei L-Figuren', 'beides an einer Figur, Rechteck mit gegebener Fläche', 'halbe Kästchen, Figuren zerlegen und ergänzen', 'Figuren mit gegebener Fläche und gegebenem Umfang', 'Umfang bei Figuren mit Einbuchtungen', 'ein Kästchen ansetzen: Umfang bleibt gleich oder wird kleiner', 'Rechteck aus Umfang und Fläche, größte und kleinste Möglichkeiten'],
      karte('Fläche und Umfang', ['Der Flächeninhalt sagt, wie viele Kästchen in eine Figur passen.', 'Der Umfang sagt, wie lang der Rand ist. Laufe außen einmal herum und zähle die Kästchenseiten.', 'Zwei Figuren können gleich viele Kästchen und trotzdem verschieden lange Ränder haben.'], raster(K.lies('###/#../#..')))),
    fertig('geokoerper', 'Körper', '🧊', geokoerper,
      ['Körper benennen, auch im Alltag', 'Ecken, Kanten und Flächen von Quader und Würfel, Eigenschaften', 'Pyramide, Würfel als besonderer Quader, Vergleiche', 'Dreiecksprisma, Körper nach Steckbrief', 'Kantenmodelle: Drahtlänge und Material', 'Lage der Kanten am Quader, Rätsel mit mehreren Bedingungen', 'Quadernetze: fehlende Flächen, passendes Netz', 'von Ecken, Kanten oder Flächen auf die Grundfläche schließen, abgeschnittene Ecken'],
      karte('Körper', ['Körper beschreibst du mit Ecken, Kanten und Flächen. Eine Kante ist dort, wo zwei Flächen zusammenstoßen. An einer Ecke treffen sich Kanten.', 'Zylinder, Kegel und Kugel haben eine gebogene Fläche. Würfel, Quader, Pyramide und Prisma haben nur ebene Flächen.'], S.quader(130, 80, 100))),
  ];
  const card = karte('Geometrie', ['Hier übst du Würfelnetze, Würfelbauten, Spiegeln, Maßstab, rechte Winkel, Fläche und Umfang und Körper.', 'Bei vielen Aufgaben zeichnest du selbst: Tippe Kästchen oder Gitterpunkte an. Oft hilft es, die Aufgabe auf Papier mitzuzeichnen.'], SPIEGELBILD);
  const parent = {
    skill: 'Räumliches Vorstellen, Netze, Baupläne, Symmetrie, Vergrößern und Verkleinern, Fläche und Umfang, Körper (LehrplanPLUS Bayern 3/4).',
    goal: 'Ihr Kind faltet, kippt, spiegelt und baut in Gedanken und zeichnet Lösungen selbst ins Gitter. Parallel und senkrecht sowie einige Vierecke gehören in Bayern erst zu Klasse 5; sie sind hier Vorbereitung. Fläche und Umfang werden durch Auszählen und Zerlegen bestimmt, nicht mit Formeln.',
    tip: 'Bauen Sie eine Aufgabe mit echten Würfeln nach oder schneiden Sie ein Netz aus Kästchenpapier aus und falten Sie es gemeinsam.',
  };

  const API = { skills, types: TYPES, card, parent, hinweis, FIGUREN, VIERECKE, STECK, RAETSEL };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  if (root) root.LT.k4.geo.tasks = API;
})(typeof window !== 'undefined' ? window : null);
