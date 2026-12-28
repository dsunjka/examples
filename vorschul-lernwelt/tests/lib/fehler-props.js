/* Eigenschafts- und Datenprüfung des Fehlerfahnders (js/games/klasse4/fehler-daten.js, fehler-texte.js, fehler-tasks.js).
   Die Funktionen laufen IM BROWSER (page.evaluate) und werden von tests/lint-fehler.js (Kommandozeile) und tests/suites/fehler.js
   (Suite klasse4, Job „fehler“) gemeinsam benutzt:  data()  → Datenprüfung (Wortlisten, Sätze, Texte),  tasks(n) → je Fertigkeit und Stufe n Aufgaben.
   Grundsatz: Lieber Inhalt weglassen als einen unsicheren Fall zeigen. Die Prüfung wertet nichts selbst aus der Fehlerliste, sondern stellt
   unabhängige Regelprüfer (F.regel, F.trennRegel, F.redeRegel) dagegen. */
module.exports = {
  data: function fehlerData() {
    const K = window.LT.k4, FD = K.fd, F = K.fehler, T = FD.T, bad = [], info = {};
    /* Sperrliste: gültige deutsche Wörter, die auf keinen Fall als „Fehlschreibung“ erscheinen dürfen (Verwechslungspaare, Homophone, Minimalpaare). */
    const SAFETY = ('Leere Lehre Wal Wahl Moor Mohr Seite Saite malen mahlen Mai Mais Mate Mathe Wate Wade Rogen Roggen Ide Bot Boot Rat Rate Rad Tot Tod Stil Stiel Hass Hase ' +
      'Pas Par Ban Bann Stele Stelle Kelte Kälte Este Ast Bader Bäder Barte Fiber Fieber Fon Kahm Kamm Want Wand Lux Dax Wax Kex Keks Saz Satz Spaz Hehr Heer Sele Seele Net Nett ' +
      'wider wieder Lid Lied Mine Miene Feld Fehl Fell Mehl Mal Mahl Maß Bar Rot Wahr War Ware Waren Ehre Aal Tee Fee See Gut Hut Tonne Ton Sohn Sonne Wahn Kuh Stahl Stall ' +
      'Mond Mund Rind Brand Land Band Hand Pferd Nest Bis Riss Fluss Kuss Fass Nass Eis Reis Greis Preis Haus Fuchs Dachs Sand Sang Sag Tag Tat Tau Taub Tor Tür Lack Lag ' +
      'Hals Fels Welt Wild Rock Wolle Mutter Bett Blatt Brett Schritt Tritt ' +
      // Schreibungen, die laut Duden (Stichwortseite duden.de/rechtschreibung/<Wort>) selbst gültige Wörter sind und deshalb nie als „falsch“ erscheinen dürfen
      // (z. B. Pad, Folk, Mass, Fase; geprüft von einem unabhängigen Prüfer gegen alle Fehlschreibungen der Liste)
      'Sone Muter Pupe Wane Kin Pile Wehle muren Papel Rise Saane Ku Han Sal Stat Al Feh Lander Halse Graser Jager Fanger Sterke Klenge Hauser Laufer Beuche Krauter Bauerin ' +
      'Hunt Munt Dink Rink Fas Nus Sesel Grus Mass Straus Roße Eiß forteilen Folk Fase Plicht Pad Peiler Kamp hüfen Forte Hechse Fux Spas Spass').split(/\s+/);
    const safe = new Set(SAFETY.map((x) => x.toLowerCase()));
    // Ausnahmen: Wörter der Sperrliste, die selbst richtige Wörter der Listen sind (stehen dann als richtige Schreibung, nie als falsche)
    const all = FD.all;
    info.words = all.length;
    info.perGroup = {};
    const rightSet = new Set(all.map((w) => w.w.toLowerCase()));
    const seenId = new Set(), seenWord = new Set();
    const wrongAll = new Set();
    all.forEach((w) => {
      info.perGroup[w.g] = (info.perGroup[w.g] || 0) + 1;
      if (seenId.has(w.id)) bad.push('Wort doppelt: ' + w.id);
      seenId.add(w.id);
      if (seenWord.has(w.w)) bad.push('Wort in zwei Gruppen: ' + w.w);
      seenWord.add(w.w);
      if (!/^[A-Za-zÄÖÜäöüß]+$/.test(w.w)) bad.push('Zeichen im Wort: ' + w.w);
      if (![1, 2, 3, 4].includes(w.t)) bad.push('Stufe: ' + w.w);
      if (!w.alts.length || w.alts.length > 3) bad.push('Anzahl Fehlschreibungen: ' + w.w);
      if (new Set(w.alts).size !== w.alts.length) bad.push('Fehlschreibung doppelt: ' + w.w);
      if (!F.regel[w.g]) bad.push('keine Regel für Gruppe ' + w.g);
      else {
        if (!F.regel[w.g](w.w, w)) bad.push(`Regelprüfer lehnt richtiges Wort ab: ${w.w} (${w.g})`);
        w.wrongWords.forEach((x) => { if (F.regel[w.g](x, w)) bad.push(`Regelprüfer hält Fehlschreibung für richtig: ${x} (${w.w})`); });
      }
      w.wrongWords.forEach((x) => {
        wrongAll.add(x);
        if (x === w.w) bad.push('Fehlschreibung = richtiges Wort: ' + x);
        if (!/^[A-Za-zÄÖÜäöüß]+$/.test(x)) bad.push('Zeichen in Fehlschreibung: ' + x);
        if (rightSet.has(x.toLowerCase())) bad.push(`Fehlschreibung ${x} (${w.w}) ist ein richtiges Wort der Listen`);
        if (safe.has(x.toLowerCase())) bad.push(`Fehlschreibung ${x} (${w.w}) steht auf der Sperrliste gültiger Wörter`);
        if (/^(daß|muß|muss)$/i.test(x)) bad.push('alte Schreibung als Fehlschreibung: ' + x);
      });
      if (['ae', 'aeu', 'bdg', 'ung'].includes(w.g) && !w.beleg) bad.push('Beleg fehlt: ' + w.w);
      // Verwandtes Wort muss zur Regel passen: ä braucht ein Wort mit a, äu eines mit au (nicht „verstehen“ für Verständnis, nicht „nähren“ für Ernährung)
      if (w.g === 'ae' && w.beleg && (!/a/i.test(w.beleg.replace(/au/gi, '')) || /[äÄ]/.test(w.beleg))) bad.push(`Beleg „${w.beleg}“ zeigt kein verwandtes Wort mit a: ${w.w}`);
      if (w.g === 'aeu' && w.beleg && (!/au/.test(w.beleg) || /äu/i.test(w.beleg))) bad.push(`Beleg „${w.beleg}“ zeigt kein verwandtes Wort mit au: ${w.w}`);
      // Ein einzelner Vokal am Wortanfang wird nicht abgetrennt (Duden: Ecke, Esel, Ofen)
      if (w.beleg && /^[AEIOUaeiouÄÖÜäöü]-/.test(w.beleg)) bad.push(`Silbenform trennt einen einzelnen Vokal ab: ${w.beleg}`);
      // Silbenform eines anderen Wortes (Mehrzahl): Umlaut-Mehrzahlen, die es nicht gibt (Kompässe), stehen auf dieser Liste
      if (w.beleg && /(Kompäss|süßig\b|sehr viel)/.test(w.beleg)) bad.push(`Beleg ist kein Wort: ${w.beleg}`);
      if (w.g === 'ig' && w.frag === 'ig' && !w.beleg && !['Essig', 'Honig'].includes(w.w)) bad.push('Beleg fehlt: ' + w.w);
      if (w.beleg && /-/.test(w.beleg) && w.beleg.replace(/-/g, '') === w.w && !F.trennRegel(w.beleg)) bad.push(`Silbenform verletzt die Trennregeln: ${w.beleg}`);
      if (w.g === 'ae' && !/[äÄ]/.test(w.w)) bad.push('ä fehlt: ' + w.w);
      if (w.g === 'aeu' && !/äu/.test(w.w)) bad.push('äu fehlt: ' + w.w);
      if (w.g === 'ck' && !/ck/.test(w.w)) bad.push('ck fehlt: ' + w.w);
      if (w.g === 'tz' && !/tz/.test(w.w)) bad.push('tz fehlt: ' + w.w);
      if (w.g === 'ss' && !/ss/.test(w.w)) bad.push('ss fehlt: ' + w.w);
      if (w.g === 'sz' && !/ß/.test(w.w)) bad.push('ß fehlt: ' + w.w);
      if (w.g === 'dk' && w.wrongWords.some((x) => /([bdfgklmnprst])\1/i.test(x) && x.length >= w.w.length)) bad.push('dk-Fehlschreibung hat doppelten Mitlaut: ' + w.w);
      if (w.g === 'bdg' && (w.beleg || '').toLowerCase()[0] === undefined) bad.push('bdg ohne Beleg: ' + w.w);
      if (w.g === 'bdg' && !/[bdg]$|[bdg]t$|[bdg][a-z]*$/.test(w.frag)) bad.push('bdg-Buchstabe: ' + w.w);
      if (w.g === 'ver' && !/^[Vv]/.test(w.w)) bad.push('v fehlt: ' + w.w);
      if (w.g === 'ent' && !/^[Ee]nt/.test(w.w)) bad.push('ent fehlt: ' + w.w);
      if (w.g === 'ung' && !/ung$/.test(w.w)) bad.push('-ung fehlt: ' + w.w);
      if (w.g === 'heit' && !/(heit|keit)$/.test(w.w)) bad.push('-heit/-keit fehlt: ' + w.w);
      if (w.g === 'heit' && /keit$/.test(w.w) && !/(ig|lich|bar|sam)keit$/.test(w.w)) bad.push('-keit nicht nach ig/lich/bar/sam: ' + w.w);
      if (w.g === 'heit' && /heit$/.test(w.w) && /(ig|lich|bar|sam)heit$/.test(w.w)) bad.push('-heit nach ig/lich/bar/sam: ' + w.w);
    });
    /* Zusätzliche Fehlschreibungen ab Stufe 5 (FD.dritte): Wort steht in den Listen, die Form ist kein gültiges Wort, keine Doppelten, nichts Schrilles */
    info.dritte = FD.dritte.size;
    FD.dritte.forEach((forms, right) => {
      const w = F.byWord.get(right);
      if (!w) { bad.push('Zusatzform zu unbekanntem Wort: ' + right); return; }
      forms.forEach((x) => {
        if (wrongAll.has(x) || x === right || rightSet.has(x.toLowerCase())) bad.push(`Zusatzform doppelt oder richtiges Wort: ${x} (${right})`);
        if (safe.has(x.toLowerCase())) bad.push(`Zusatzform ${x} (${right}) steht auf der Sperrliste gültiger Wörter`);
        if (!/^[A-ZÄÖÜa-zäöüß]+$/.test(x)) bad.push('Zeichen in Zusatzform: ' + x);
        if (/ih|uu/i.test(x)) bad.push('Zusatzform springt ins Auge: ' + x);
        if (['ae', 'aeu', 'bdg'].includes(w.g) && F.regel[w.g](x, w) && F.stammRegel(x, w)) bad.push(`Zusatzform ${x} (${right}) widerspricht der Regel nicht`);
        wrongAll.add(x);
        // Der Fehler sitzt neben der Übungsstelle: Die Erklärung nennt das richtige Wort und genau die Stelle, an der die Form abweicht
        const [tipp, regel] = F.formRule(w, x), m = /Achte auf die Stelle „([^“]+)“: (.+)$/.exec(regel);
        if (!m || !regel.includes(right) || !right.includes(m[1])) bad.push(`Erklärung zu ${x} (${right}) nennt die Stelle nicht: ${regel}`);
        else {
          const zuviel = /^„(.+)“ ist zu viel\.$/.exec(m[2]), fehlt = /^„(.+)“ fehlt\.$/.exec(m[2]), statt = /^Dort steht „(.+)“, nicht „(.+)“\.$/.exec(m[2]);
          const an = (s, i, weg, neu) => s.slice(0, i) + neu + s.slice(i + weg.length);
          const passt = (weg, neu) => { for (let i = 0; i <= right.length; i++) if (right.startsWith(weg, i) && an(right, i, weg, neu) === x) return true; return false; };
          if (!(zuviel ? passt('', zuviel[1]) : fehlt ? passt(fehlt[1], '') : statt ? passt(statt[1], statt[2]) : /verdoppelt/.test(m[2]))) bad.push(`Erklärung zu ${x} (${right}) beschreibt den Fehler falsch: ${regel}`);
        }
        if (tipp.includes(right)) bad.push(`Tipp zu ${x} verrät ${right}`);
      });
    });
    all.forEach((w) => { if (!F.stammRegel(w.w, w)) bad.push(`Stammregel lehnt richtiges Wort ab: ${w.w} (${w.beleg})`); });
    // die Zahl der Wörter je Gruppe, Stufen je Gruppe
    info.tiers = {};
    all.forEach((w) => { const k = w.t; info.tiers[k] = (info.tiers[k] || 0) + 1; });
    ['dk', 'ck', 'tz', 'z', 'ie', 'h', 'ae', 'aeu', 'bdg', 'ss', 'sz', 's', 'ver', 'ig', 'ung', 'heit'].forEach((g) => { if ((info.perGroup[g] || 0) < 30) bad.push('Gruppe ' + g + ' hat weniger als 30 Wörter'); });

    /* --- Sätze und Texte --- */
    const byWord = F.byWord;
    const sentenceLists = Object.entries(T.SENT).map(([k, l]) => [k, l]).concat([['text', T.TEXT]]);
    let plainTok = 0;
    info.sentences = {};
    sentenceLists.forEach(([key, list]) => {
      info.sentences[key] = list.length;
      if (list.length < 12 && key !== 'text') bad.push(`${key}: nur ${list.length} Sätze`);
      if (key === 'text' && list.length < 20) bad.push(`Texte: nur ${list.length}`);
      const seenS = new Set();
      list.forEach(([t, src], i) => {
        const id = `${key}:${i}`;
        if (![1, 2, 3, 4].includes(t)) bad.push(id + ' Stufe');
        if (seenS.has(src)) bad.push(id + ' doppelt');
        seenS.add(src);
        if (/ {2}|^ | $/.test(src)) bad.push(id + ' Leerzeichen');
        const toks = src.split(' ');
        let marks = 0;
        toks.forEach((tok) => {
          const n = (tok.match(/\{/g) || []).length;
          if (n > 1) bad.push(`${id} zwei Marken in einem Wort: ${tok}`);
          if (n !== (tok.match(/\}/g) || []).length) bad.push(`${id} Klammern: ${tok}`);
          if (n === 1) {
            marks++;
            const m = /^[„"]?\{([^}]+)\}[.,:;!?“”"]*$/.exec(tok);
            if (!m) { bad.push(`${id} Marke nicht sauber begrenzt: ${tok}`); return; }
            const mm = /^([gkd]):([^|]+)(?:\|(.+))?$/.exec(m[1]);
            if (mm) {
              if (mm[1] === 'g' && !/^[A-ZÄÖÜ]/.test(mm[2])) bad.push(`${id} g-Marke ohne Großbuchstaben: ${m[1]}`);
              if (mm[1] === 'k' && !/^[a-zäöü]/.test(mm[2])) bad.push(`${id} k-Marke ohne Kleinbuchstaben: ${m[1]}`);
              if (mm[1] === 'd' && !/^(das|dass)$/i.test(mm[2])) bad.push(`${id} d-Marke: ${m[1]}`);
            } else if (!byWord.has(m[1])) bad.push(`${id} Wort nicht in den Listen: ${m[1]}`);
          } else {
            plainTok++;
            const core = tok.replace(/^[„“"(]+|[.,:;!?“”")]+$/g, '');
            if (wrongAll.has(core)) bad.push(`${id} unmarkiertes Wort ist eine bekannte Fehlschreibung: ${core}`);
          }
        });
        if (marks < 1) bad.push(id + ' ohne Marke');
        if (key !== 'text' && marks > 5) bad.push(id + ' zu viele Marken');
        if (!/[.!?“]$/.test(src.replace(/\}/g, '')) ) bad.push(id + ' Schlusszeichen');
        if (!/^[A-ZÄÖÜ„{]/.test(src)) bad.push(id + ' Anfang klein');
        if ((src.match(/„/g) || []).length !== (src.match(/“/g) || []).length) bad.push(id + ' Anführungszeichen');
        if (/["']/.test(src)) bad.push(id + ' gerade Anführungszeichen');
        if (toks.length > 40) bad.push(id + ' zu lang');
      });
    });
    info.plainTokens = plainTok;
    // Gross
    info.gross = T.GROSS.length;
    if (T.GROSS.length < 20) bad.push('Groß/klein: weniger als 20 Sätze');
    T.GROSS.forEach(([t, s, ab], i) => {
      // „etwas Schönes“ und „heute Abend“ erst auf Stufe 7 und 8 (Stoff ab Klasse 5)
      const spaet = /(etwas|nichts|viel|wenig) [A-ZÄÖÜ][a-zäöüß]+es\b|([Hh]eute|[Gg]estern|[Mm]orgen) (Morgen|Vormittag|Mittag|Nachmittag|Abend|Nacht)|^Das Schwierige/.test(s);
      if (spaet !== (ab === 7)) bad.push(`gross:${i} Stufe ab ${ab}: ${s}`);
      if (!/^[A-ZÄÖÜ]/.test(s) || !/[.!?]$/.test(s)) bad.push(`gross:${i} Satzanfang/-ende`);
      if (/\{|\[/.test(s)) bad.push(`gross:${i} Marke`);
      if (s.split(' ').length < 4 || s.split(' ').length > 14) bad.push(`gross:${i} Länge`);
      const caps = s.split(' ').filter((x) => /^[A-ZÄÖÜ]/.test(x)).length;
      if (caps < 2 || caps > 7) bad.push(`gross:${i} Anzahl Großgeschriebener ${caps}`);
    });
    // das/dass
    info.dass = T.DASS.length;
    if (T.DASS.length < 30) bad.push('das/dass: weniger als 30 Sätze');
    const TRIGGER = /(wei(ß|ss)|hoffe|sagt|sagte|glaube|freut|finde|schön|meint|wichtig|wusste|froh|gesehen|sein|Angst|darauf|gehört|vergessen|sicher|versprach|so [a-zäöüß]+)/;
    let nDas = 0, nDass = 0;
    T.DASS.forEach(([t, s], i) => {
      const m = /^(.*)\[([^\]|]+)(?:\|([^\]]+))?\](.*)$/.exec(s);
      if (!m) { bad.push(`dass:${i} Lücke`); return; }
      const [, before, right, e, after] = m;
      if ((s.match(/\[/g) || []).length !== 1) bad.push(`dass:${i} nicht genau eine Lücke`);
      const isDass = /^dass$/i.test(right);
      if (!/^(das|dass)$/i.test(right)) bad.push(`dass:${i} Lückenwort ${right}`);
      if (isDass) {
        nDass++;
        if (e) bad.push(`dass:${i} dass mit Ersatzwort`);
        if (before && !/, $/.test(before)) bad.push(`dass:${i} vor „dass“ fehlt das Komma: „${before}“`);
        if (before && !TRIGGER.test(before)) bad.push(`dass:${i} kein bekanntes Signalwort vor „dass“: ${before}`);
        if (/^[ ,]/.test(after) === false && !/^ /.test(after)) bad.push(`dass:${i} Zeichen nach der Lücke`);
      } else {
        nDas++;
        if (!['dieses', 'jenes', 'welches'].includes(e)) bad.push(`dass:${i} das ohne gültiges Ersatzwort (dieses, jenes, welches): ${e}`);
        if (/^das$/i.test(right) && before.endsWith(', ') && e !== 'welches') bad.push(`dass:${i} Relativsatz verlangt „welches“`);
      }
      if (/^[A-ZÄÖÜ]/.test(right) !== (before === '')) bad.push(`dass:${i} Satzanfang/Großschreibung`);
      if (!/[.!?]$/.test(after)) bad.push(`dass:${i} Schlusszeichen`);
    });
    info.dassSplit = [nDas, nDass];
    if (nDas < 10 || nDass < 10) bad.push('zu wenig das oder dass');
    // Rede
    info.rede = T.REDE.length;
    if (T.REDE.length < 20) bad.push('Rede: weniger als 20');
    const VERBS = new Set(['sagt', 'ruft', 'fragt', 'antwortet', 'flüstert', 'meint', 'erklärt', 'erzählt', 'schreit']);
    T.REDE.forEach(([t, who, verb, text, end], i) => {
      if (!VERBS.has(verb)) bad.push(`rede:${i} Verb ${verb}`);
      if (!/^[A-ZÄÖÜ]/.test(who) || /[.,:;!?„“]/.test(who)) bad.push(`rede:${i} Sprecher`);
      if (!/^[A-ZÄÖÜ]/.test(text) || /[.!?„“,]$/.test(text) || /[„“"]/.test(text)) bad.push(`rede:${i} Text`);
      if (!['.', '!', '?'].includes(end)) bad.push(`rede:${i} Schlusszeichen`);
      if (end === '?' && verb !== 'fragt') bad.push(`rede:${i} Frage mit ${verb}`);
      if (verb === 'fragt' && end !== '?') bad.push(`rede:${i} fragt ohne ?`);
      if (end === '!' && !['ruft', 'schreit'].includes(verb)) bad.push(`rede:${i} Ausruf mit ${verb}`);
    });
    return { bad, info };
  },

  /** n Aufgaben je Fertigkeit und Stufe: Schema, Eindeutigkeit, unabhängiger Löser, Wiederaufbau, falsche Antworten werden abgelehnt, Vielfalt, Schwierigkeit steigt. */
  tasks: function fehlerProps(n) {
    const K = window.LT.k4, F = K.fehler, FD = K.fd, bad = [], rows = [], mono = [], total = {}, kindsAll = {};
    const rank = (a) => a.map((v) => a.filter((x) => x < v).length + (a.filter((x) => x === v).length - 1) / 2);
    const spear = (a) => { const r = rank(a), l = a.map((_, i) => i), mr = (a.length - 1) / 2; let nn = 0, d1 = 0, d2 = 0; r.forEach((x, i) => { nn += (x - mr) * (l[i] - mr); d1 += (x - mr) ** 2; d2 += (l[i] - mr) ** 2; }); return nn / Math.sqrt(d1 * d2); };
    const wrongOf = (t) => {
      if (t.k === 'caps') { const w = t.a.slice(1); return [w, t.a.concat([t.toks.findIndex((x, i) => !t.a.includes(i))]), []]; }
      if (t.k === 'fahnd') { const g = {}; t.errs.forEach((e) => { g[e.ti] = e.shown; }); return [g]; }
      if (t.k === 'gap') return t.cards.filter((c) => c !== t.a);
      if (t.ui === 'das' || t.ui === 'pick') return (t.opts || []).filter((o) => o !== t.a);
      return [];
    };
    const same = (x, y) => JSON.stringify(x) === JSON.stringify(y);
    for (const s of F.SKILLS) {
      const means = []; total[s.id] = 0;
      if (!s.title || !s.icon || s.levels.length !== 8) bad.push(s.id + ': Titel/Symbol/8 Stufenbeschreibungen fehlen');
      if (K.lint && K.lint.skill) K.lint.skill(s).forEach((b) => bad.push(s.id + ': ' + b));
      for (let lv = 1; lv <= 8; lv++) {
        let sum = 0; const seen = new Set(), kinds = {};
        for (let i = 0; i < n; i++) {
          let t;
          try { t = F.gen(s.id, lv); } catch (e) { bad.push(`${s.id}${lv} gen ${e.message}`); continue; }
          total[s.id]++;
          kinds[t.k] = (kinds[t.k] || 0) + 1; kindsAll[t.k] = (kindsAll[t.k] || 0) + 1;
          seen.add(t.k + JSON.stringify(t.p));
          if (t.skill !== s.id || t.lv !== lv) bad.push(`${s.id}${lv} Kopf`);
          const l = F.lint(t); if (l.length) { bad.push(`${s.id}${lv} lint ${l.join()} ${t.q}`); continue; }
          const v = F.verify(t); if (v.length) bad.push(`${s.id}${lv} verify ${v.join()}`);
          let sol; try { sol = F.byId(s.id).solve(t); } catch (e) { sol = 'FEHLER ' + e.message; }
          if (!same(sol, t.a)) bad.push(`${s.id}${lv} Lösung ${t.k} ${JSON.stringify(t.a)} ≠ ${JSON.stringify(sol)} ${t.p.w || t.p.s}`);
          const b = F.build(s.id, t.k, t.p);
          if (!same([b.q, b.a, b.opts, b.cards, b.toks, b.errs], [t.q, t.a, t.opts, t.cards, t.toks, t.errs])) bad.push(`${s.id}${lv} Wiederaufbau weicht ab ${t.k}`);
          // Antwort prüfen
          const right = t.k === 'fahnd' ? Object.fromEntries(t.errs.map((e) => [e.ti, e.right])) : t.a;
          if (!F.check(t, right)) bad.push(`${s.id}${lv} richtige Antwort nicht angenommen ${t.k}`);
          for (const w of wrongOf(t)) if (F.check(t, w)) bad.push(`${s.id}${lv} falsche Antwort angenommen ${t.k} ${JSON.stringify(w)}`);
          if (t.ui === 'pick' || t.ui === 'das') { if (new Set(t.opts).size !== t.opts.length || t.opts.filter((o) => o === t.a).length !== 1) bad.push(`${s.id}${lv} Auswahl nicht eindeutig`); }
          if (t.k === 'fahnd') {
            // keine unmarkierten Fehler: jedes angezeigte Wort außer den Fehlerwörtern ist unverändert aus der Quelle
            const src = F.sources[t.p.s.split(':')[0]][Number(t.p.s.split(':')[1])];
            t.toks.forEach((x, ti) => { if (x.err === undefined && x.core !== src.toks[ti].core) bad.push(`${s.id}${lv} unmarkiertes Wort verändert ${x.core}`); });
            if (t.toks.length !== src.toks.length) bad.push(`${s.id}${lv} Wortzahl`);
          }
          // Altersgemäß: ab Stufe 4 keine Fehlschreibung, die sofort ins Auge springt, und keine Sätze der Klasse 1; ab Stufe 5 mindestens drei Schreibungen; ab Stufe 5/6 keine Anzahl
          const paare = t.k === 'fahnd' ? t.errs.filter((e) => e.kind === 'w').map((e) => [e.right, e.opts, e.tag]) : t.k === 'pick' ? [[t.a, t.opts, t.tag]] : t.k === 'falsch' ? [[t.full, [t.a], t.tag]] : t.k === 'gap' ? [[t.full, t.cards.map((c) => t.pre + c + t.suf), t.tag]] : [];
          paare.forEach(([right, opts, g]) => opts.forEach((o) => {
            if (o === right || lv < 4) return;
            if ((/ih|uu/i.test(o) && !/ieh/.test(right)) || (g === 'dk' && /h[bdfgklmnprst]/.test(o) && !/h[bdfgklmnprst]/.test(right)) || (['ae', 'aeu'].includes(g) && o.toLowerCase() === right.toLowerCase().replace('ä', 'a'))) bad.push(`${s.id}${lv} Fehlschreibung springt ins Auge: ${o} (${right})`);
          }));
          if (lv >= 5 && ['pick', 'gap', 'falsch'].includes(t.k) && (t.opts || t.cards).length < 3) bad.push(`${s.id}${lv} ${t.k}: nur zwei Möglichkeiten ${t.word}`);
          if (lv >= 4 && t.p.s) { const [sk, si] = t.p.s.split(':'); const e = (FD.T.SENT[sk] || { text: FD.T.TEXT, gross: FD.T.GROSS, dass: FD.T.DASS, rede: FD.T.REDE }[sk])[Number(si)]; if (e[0] < 2) bad.push(`${s.id}${lv} Satz der untersten Stufe: ${t.p.s}`); if (e[2] === 7 && sk === 'gross' && lv < 7) bad.push(`${s.id}${lv} Satz erst ab Stufe 7: ${t.p.s}`); }
          if (((t.k === 'caps' && lv >= 5) || (t.k === 'fahnd' && lv >= 6)) && /\d|\bein\b/.test(t.q)) bad.push(`${s.id}${lv} Frage verrät die Anzahl: ${t.q}`);
          if (/klatsche|Namenw|Tuwort|Wiewort|Schwinge/.test([t.tip, t.rule].concat((t.errs || []).map((e) => e.tip + e.rule)).join(' '))) bad.push(`${s.id}${lv} kindlicher Ton: ${t.tip}`);
          sum += F.metric(t);
        }
        means.push(sum / n);
        rows.push([s.id, lv, seen.size, Math.round(sum / n * 10) / 10, JSON.stringify(kinds)]);
        if (seen.size < 15) bad.push(`${s.id}${lv} nur ${seen.size} verschiedene Aufgaben`);
      }
      mono.push({ id: s.id, rho: Math.round(spear(means) * 100) / 100, drop: Math.round(Math.max(...means.slice(1).map((v, i) => means[i] - v)) * 10) / 10, span: Math.round((means[7] - means[0]) * 10) / 10 });
    }
    return { rows, bad, mono, total, kindsAll };
  },
};
