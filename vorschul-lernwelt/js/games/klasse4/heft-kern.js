/* ==========================================================================
   Kern von „Mein Schreibheft“ ohne Oberfläche: LT.k4.heft (Daten: heft-daten.js, Zusammenführen: LT.merge.texte…).
   1. Hinweise   H.saetze, H.hinweise: reine Funktionen, zählen nur Zählbares und melden im Zweifel nichts
   2. Ablauf     neun Schritte (drei Sitzungen); der Schritt steht im Text selbst, nicht im Rundenzähler
   3. Speicher   Schlüssel texte (je Kind, geht in Sicherung und Konto) und texteEntwurf (nur dieses Gerät, je Schreiber ein angefangener Abschnitt)
   Geschrieben wird immer in einem Zug: lesen, ändern, schreiben, nachsehen, ob es wirklich im Browser steht. Eine Arbeitskopie des Hefts gibt es nicht,
   sonst überschriebe ein Tab, was ein anderer oder das Konto inzwischen gebracht hat.
   Texte der Kinder stehen nirgends sonst: nicht in Berichten, Wiederholungen, Missionen, Statistik oder Konsole, und es gibt keine Netzanfrage.
   ========================================================================== */
(function () {
  'use strict';
  const LT = window.LT;
  const H = LT.k4.heft;
  const D = H.D;

  H.GRENZEN = { texte: 24, teil: 1400, plan: 80, titel: 60, gelungen: 120, wortZahl: 6, wort: 40, byte: 150000 };
  const G = H.GRENZEN;
  H.FERTIG = 9; // Schrittnummer eines fertigen Texts

  /* ======================= 1. Hinweise ======================= */
  const BU = 'A-Za-zÀ-ÖØ-öø-ÿ';
  const istBu = (c) => !!c && new RegExp('[' + BU + ']').test(c);
  const klein = (c) => !!c && c !== c.toUpperCase() && c === c.toLowerCase();
  const ABK = 'z b d h u a o ä usw ca dr nr st bzw str tel min std evtl ggf inkl prof bzgl etc vgl s jh km cm geb max mio hr fr kl sog'.split(' ');
  const SAGT = 'sagt sagte sagten rief riefen ruft fragt fragte fragten schrie schrien schreit flüstert flüsterte antwortet antwortete meint meinte brüllt brüllte murmelte jubelte jubelten kicherte lachte dachte denkt jammerte stammelte seufzte staunte erklärte erwiderte'.split(' ');

  const istAbk = (w) => w.length === 1 || ABK.indexOf(w.toLowerCase()) >= 0 || /str$/.test(w); // Hauptstr.
  /** Wort, das direkt vor Stelle i endet */
  function wortVor(t, i) { let a = i; while (a > 0 && istBu(t[a - 1])) a--; return t.slice(a, i); }
  /** Welche Zeichen gehören zu wörtlicher Rede? Dazu das Redezeichen ohne Gegenstück (−1 = alle haben eins). */
  function rede(t) {
    const innen = [], z = [];
    for (let i = 0; i < t.length; i++) {
      const c = t[i];
      if ('„“”"«»'.indexOf(c) < 0) continue;
      z.push(i);
    }
    let auf = -1, allein = -1;
    z.forEach((i) => {
      const c = t[i];
      if (auf >= 0 && c !== '„') { for (let j = auf; j <= i; j++) innen[j] = 1; auf = -1; return; }
      if (auf >= 0) allein = auf; // „ und gleich noch ein „
      auf = i;
    });
    if (auf >= 0) { // offen: bis zum Zeilenende als Rede behandeln, damit dort nichts gemeldet wird
      allein = allein >= 0 ? allein : auf;
      const e = t.indexOf('\n', auf);
      for (let j = auf; j < (e < 0 ? t.length : e); j++) innen[j] = 1;
    }
    const zoll = z.some((i) => t[i] === '"' && /\d/.test(t[i - 1] || ''));
    return { innen, allein: z.length % 2 && !zoll ? allein : -1 };
  }
  /**
   * Text in Sätze zerlegen (rein). → [{ von, bis, text, erstes: erstes Wort oder '', woerter: Zahl, rede: beginnt mit wörtlicher Rede,
   * schluss: endet mit Satzzeichen, sicher: false bei Zahl mit Punkt am möglichen Ende }]. Ein Zeilenwechsel beendet immer einen Satz.
   */
  H.saetze = function (text) {
    const t = String(text == null ? '' : text), R = rede(t), out = [];
    let von = 0, sicher = true;
    const ende = (bis, schluss) => {
      let a = von, b = bis;
      while (a < b && /\s/.test(t[a])) a++;
      while (b > a && /\s/.test(t[b - 1])) b--;
      if (b > a) {
        const s = t.slice(a, b), w = s.match(new RegExp('[' + BU + '\\d]+(?:[-’\'][' + BU + '\\d]+)*', 'g')) || [];
        out.push({ von: a, bis: b, text: s, erstes: w[0] || '', woerter: w.length, rede: !!R.innen[a], schluss, sicher });
      }
      von = bis; sicher = true;
    };
    for (let i = 0; i < t.length; i++) {
      const c = t[i];
      if (c === '\n') { ende(i, false); von = i + 1; continue; }
      if ('.!?…'.indexOf(c) < 0) continue;
      let j = i;
      while (j + 1 < t.length && '.!?…'.indexOf(t[j + 1]) >= 0) j++;
      const zeichen = t.slice(i, j + 1), punkt = zeichen === '.', pause = /^(…|\.{2,})$/.test(zeichen);
      let k = j + 1, zu = false;
      while (k < t.length && '“”"«»)’\''.indexOf(t[k]) >= 0) { zu = true; k++; }
      let n = k;
      while (n < t.length && (t[n] === ' ' || t[n] === '\u00a0' || t[n] === '\t')) n++;
      const letzter = n >= t.length || t[n] === '\n', vor = wortVor(t, i), zahl = /\d/.test(t[i - 1] || '');
      i = k - 1;
      if (!letzter) {
        if (n === k && !zu) continue; // kein Abstand: 14.30, z.B., www.
        if (punkt && istAbk(vor)) continue;
        if (punkt && zahl) { sicher = false; continue; }
        if ((zu || pause) && !/[A-ZÀ-ÖØ-Þ„"»«“\d]/.test(t[n])) continue; // „Halt!“, rief er
      }
      ende(k, true);
    }
    ende(t.length, false);
    return out;
  };

  const VIEL = {
    sagen: ['sagte', 'sagten', 'sagt', 'sage', 'gesagt'], gehen: ['ging', 'gingen', 'geht', 'gehe', 'gegangen'], machen: ['machte', 'machten', 'macht', 'mache', 'gemacht'],
  };
  const DOPPELT_OK = 'die der das den dem denen sie ihr es sehr ganz viel viele immer lange weit nein ja doch so na da oh ach he hey haha ha hi ho hihi tock klopf bumm tapp tapptapp miau wau wuff piep tick tack klick bim bam bla hopp husch los halt schnell leise schritt stück nach mau ding dong ring tut platsch huhu bitte komm warte hilfe'.split(' ');
  const FUELL = 'der die das ein eine'.split(' '); // zwei Sätze mit „Der …“ fallen niemandem auf
  const GRUSS = /^(viele|liebe|herzliche|schöne|ganz liebe|beste|mit freundlichen|mit herzlichen|bis bald|bis dann|dein|deine|euer|eure|tschüs|tschüss|alles liebe|alles gute|ps|p\.\s?s)(?![a-zäöüß])/i;
  const AUFZAEHLUNG = /^\s*([-–•*]|\d+[.)]|[a-z]\))\s*/;
  const LISTE = new RegExp('^[' + BU + ' ]{2,24}: [^„“”"«»]*$'); // „Zutaten: Mehl, Eier“, „Wo: Turnhalle“

  /**
   * Hinweise zu einem ganzen Text (rein). teile = Texte der Abschnitte, sorte = 'erz' …
   * → [{ k: Kennung für „So lassen“, nr: 'H1' …, teil, von, bis, marke: [von, bis], text, richtig (nur H9) }] in Lesereihenfolge.
   * marke = was „Zur Stelle“ im Feld markiert: höchstens ein Wort oder die doppelte Stelle, sonst ersetzte der nächste Buchstabe ganze Sätze. Fehlt ein Zeichen, steht die Schreibmarke nur dort.
   * Immer eine Beobachtung mit Frage, nie „falsch“. Kommas, Zeitformen, Fälle und die meisten Schreibfehler lassen sich ohne Sprachprogramm nicht sicher erkennen.
   */
  H.hinweise = function (teile, sorte) {
    const out = [], brief = sorte === 'bri', zaehl = { undDann: [], verben: {} };
    const add = (nr, teil, von, bis, text, mehr) => {
      const stueck = String(teile[teil] || '').slice(von, bis).slice(0, 40);
      const erstes = new RegExp('^[^' + BU + '\\d]*[' + BU + '\\d]+').exec(String(teile[teil] || '').slice(von, bis));
      const marke = nr === 'H1' || nr === 'H7' || nr === 'H10' ? [bis, bis] : nr === 'H3' || nr === 'H5' ? [von, von + (erstes ? erstes[0].length : 0)] : [von, bis];
      out.push(Object.assign({ k: nr + '|' + teil + '|' + stueck, nr, teil, von, bis, marke, text }, mehr));
    };
    (teile || []).forEach((roh, nr) => {
      const t = String(roh == null ? '' : roh);
      if (!t.trim()) return;
      const kopf = brief && (nr === 0 || nr === 2), R = rede(t), S = H.saetze(t);
      const frei = (i) => !R.innen[i];

      // H1: kein Satzzeichen am Ende des Abschnitts
      const L = S[S.length - 1], letzteZeile = t.trim().split('\n').pop().trim();
      if (!kopf && !L.schluss && L.woerter > 2 && new RegExp('[' + BU + '\\d,]$').test(L.text) && !AUFZAEHLUNG.test(letzteZeile) && !LISTE.test(letzteZeile) && !(brief && GRUSS.test(letzteZeile)) && !zeilenGruss(t, brief)) {
        add('H1', nr, L.bis - (L.text.match(/\S+$/) || [''])[0].length, L.bis, 'Am Ende dieses Abschnitts steht kein Satzzeichen. Fehlt eines?');
      }

      // H2: klein nach dem Punkt
      const re2 = /([.!?]) +(\S)/g;
      for (let m; (m = re2.exec(t));) {
        const i = m.index, n = i + m[0].length - 1;
        if (!istBu(t[n]) || !klein(t[n])) continue;
        const vor = wortVor(t, i), danach = (t.slice(n).match(new RegExp('^[' + BU + ']+')) || [''])[0];
        if (m[1] === '.' && (istAbk(vor) || /[\d.…]/.test(t[i - 1] || ''))) continue;
        if (m[1] !== '.' && (SAGT.indexOf(danach) >= 0 || danach === vor.toLowerCase() || !frei(i))) continue; // Halt! rief er. / Nein! nein!
        add('H2', nr, n, n + danach.length, 'Hier beginnt nach dem ' + (m[1] === '.' ? 'Punkt' : m[1] === '!' ? 'Ausrufezeichen' : 'Fragezeichen') + ' ein Wort klein. Beginnt ein neuer Satz?');
      }

      // H3: mehrere Sätze hintereinander mit demselben Anfang
      if (!kopf) {
        let kette = [];
        const pruefe = () => {
          if (kette.length) {
            const w = kette[0].erstes, ab = (sorte === 'erz' || brief) && FUELL.indexOf(w.toLowerCase()) < 0 ? 2 : 3;
            if (kette.length >= ab) add('H3', nr, kette[0].von, kette[kette.length - 1].bis, (kette.length === 2 ? 'Diese beiden Sätze beginnen mit ‚' : 'Diese ' + kette.length + ' Sätze beginnen alle mit ‚') + w + '‘. Willst du einen umstellen?');
          }
          kette = [];
        };
        S.forEach((s) => {
          const geht = !s.rede && s.erstes && istBu(s.erstes[0]) && !AUFZAEHLUNG.test(s.text) && !(sorte === 'bes' && s.erstes.toLowerCase() === 'man') && s.schluss && !/\?/.test(s.text.slice(-2)); // „Wer war das? Wer konnte das sein?“ ist Absicht
          if (!geht || (kette.length && kette[0].erstes.toLowerCase() !== s.erstes.toLowerCase())) pruefe();
          if (geht) kette.push(s);
        });
        pruefe();
      }

      // H5: sehr langer Satz
      S.forEach((s) => {
        if (kopf || s.woerter <= 25 || !s.sicher || AUFZAEHLUNG.test(s.text) || (s.text.match(/,/g) || []).length >= 5 || /:[^„"»]*,/.test(s.text)) return;
        add('H5', nr, s.von, s.bis, 'Dieser Satz hat ' + s.woerter + ' Wörter. Lies ihn laut. Lässt er sich teilen?');
      });

      const reW = new RegExp('[' + BU + ']+', 'g'), W = [];
      for (let m; (m = reW.exec(t));) W.push({ w: m[0], l: m[0].toLowerCase(), i: m.index, e: m.index + m[0].length });
      W.forEach((x, i) => {
        const y = W[i + 1], luft = y ? t.slice(x.e, y.i) : '';
        // H6: dasselbe Wort doppelt
        if (y && x.l === y.l && x.w.length > 1 && /^[ \u00a0]+$/.test(luft) && frei(x.i) && DOPPELT_OK.indexOf(x.l) < 0 && !klein(y.w[0]) === !klein(x.w[0])
          && !(W[i + 2] && W[i + 2].l === x.l) && !(W[i - 1] && W[i - 1].l === x.l)) add('H6', nr, x.i, y.e, '‚' + t.slice(x.i, y.e) + '‘ steht doppelt da. Absicht?');
        // H4: „und dann“
        if (y && x.l === 'und' && y.l === 'dann' && /^[ \u00a0]+$/.test(luft) && frei(x.i)) zaehl.undDann.push({ teil: nr, von: x.i, bis: y.e });
        // H8: sagte, ging, machte
        if (frei(x.i)) Object.keys(VIEL).forEach((v) => { if (VIEL[v].indexOf(x.l) >= 0) (zaehl.verben[v] = zaehl.verben[v] || []).push({ teil: nr, von: x.i, bis: x.e, w: x.l }); });
        // H9: sichere Falschschreibung
        if (Object.prototype.hasOwnProperty.call(D.FALSCH, x.l) && t[x.e] !== '-' && t[x.i - 1] !== '-') {
          const r = D.FALSCH[x.l], amAnfang = S.some((s) => s.text.replace(/^[^A-Za-zÀ-ÿ]+/, '').indexOf(x.w) === 0 && x.i - s.von < 4);
          add('H9', nr, x.i, x.e, 'Prüfe die Schreibung von ‚' + x.w + '‘.', { richtig: amAnfang ? r[0].toUpperCase() + r.slice(1) : r });
        }
      });

      // H7: Redezeichen ohne Gegenstück
      if (R.allein >= 0) {
        const anf = t[R.allein] !== '“' && t[R.allein] !== '”';
        add('H7', nr, R.allein, R.allein + 1, anf ? 'Hier fängt eine wörtliche Rede an. Wo hört sie auf?' : 'Hier steht ein einzelnes Redezeichen. Wo ist das andere?');
      }

      // H10: kein Abstand nach dem Zeichen
      const re10 = new RegExp('([.!?,])(?=[' + BU + '])', 'g');
      for (let m; (m = re10.exec(t));) {
        const i = m.index;
        let a = i, b = i + 1;
        while (a > 0 && !/\s/.test(t[a - 1])) a--;
        while (b < t.length && !/\s/.test(t[b])) b++;
        const ganz = t.slice(a, b), vor = wortVor(t, i);
        if (!vor || (m[1] === '.' && istAbk(vor)) || /www\.|@|\/|\.(de|com|org|net|eu|at|ch)\b/i.test(ganz)) continue;
        add('H10', nr, i, i + 1, 'Nach dem Zeichen fehlt ein Abstand.');
      }
    });
    buendle('H2', (n) => 'Hier und an ' + (n - 1) + ' weiteren Stellen beginnt nach dem Punkt ein Wort klein. Beginnen dort neue Sätze?');
    buendle('H10', (n) => 'Hier und an ' + (n - 1) + ' weiteren Stellen fehlt nach dem Zeichen ein Abstand.');
    const u = zaehl.undDann;
    if (u.length >= 2) add('H4', u[1].teil, u[1].von, u[1].bis, '‚und dann‘ steht ' + u.length + '-mal da. Kannst du an einer Stelle einen Punkt setzen?');
    Object.keys(zaehl.verben).forEach((v) => {
      const a = zaehl.verben[v], gleich = a.every((x) => x.w === a[0].w);
      if (a.length < 3 || (sorte === 'bes' && v === 'gehen')) return;
      add('H8', a[2].teil, a[2].von, a[2].bis, (gleich ? '‚' + a[0].w + '‘ steht ' + a.length + '-mal da.' : 'Das Verb ‚' + v + '‘ steht ' + a.length + '-mal da.') + (sorte === 'erz' && v !== 'machen' ? ' Im Wortspeicher findest du andere.' : ' Fällt dir ein genaueres ein?'));
    });
    /** Ab vier gleichen Beobachtungen reicht eine: Sonst bekäme, wer immer klein weiterschreibt, eine endlose Liste. */
    function buendle(nr, text) {
      const alle = out.filter((h) => h.nr === nr);
      if (alle.length < 4) return;
      alle.slice(1).forEach((h) => out.splice(out.indexOf(h), 1));
      Object.assign(alle[0], { text: text(alle.length), k: nr + '|alle' });
    }
    // Zweimal dieselbe Kennung (gleiches Wort an zwei Stellen): durchzählen, damit „So lassen“ nur diese eine Stelle meint
    out.sort((a, b) => a.teil - b.teil || a.von - b.von || (a.nr < b.nr ? -1 : 1));
    const oft = {};
    out.forEach((h) => { oft[h.k] = (oft[h.k] || 0) + 1; if (oft[h.k] > 1) h.k += '|' + oft[h.k]; });
    return out;
  };
  /** Steht unter einem Brieftext schon der Gruß? Dann ist die letzte Zeile die Unterschrift. */
  function zeilenGruss(t, brief) { return brief && t.trim().split('\n').slice(-3).some((z) => GRUSS.test(z.trim())); }
  /** Die nächsten höchstens fünf Hinweise. gelassen = Kennungen, zu denen das Kind „So lassen“ gesagt hat. → { zeigen, rest, text } (text nur, wenn es nichts zu zeigen gibt) */
  H.hinweisListe = function (teile, sorte, gelassen) {
    const alle = H.hinweise(teile, sorte), offen = alle.filter((h) => (gelassen || []).indexOf(h.k) < 0);
    return { zeigen: offen.slice(0, 5), rest: Math.max(0, offen.length - 5), text: offen.length ? '' : alle.length ? 'Du hast dir alle Hinweise angesehen. Rechtschreibung, Kommas und Inhalt musst du selbst prüfen oder jemandem zeigen.' : D.TEXT.nichts };
  };

  /* ======================= 2. Ablauf ======================= */
  /** thema: 'erz.4' = Nummer in der Liste, 'e' = eigenes Thema, 'e.anl' / 'e.bes' = eigenes Thema für eine Anleitung oder Beschreibung */
  H.thema = function (sorte, thema) {
    const m = /^([a-z]+)\.(\d+)$/.exec(String(thema || '')), T = m && m[1] === sorte && D.SORTEN[sorte].themen[Number(m[2])];
    if (T) return { titel: T[0], anregung: T[1], frage: T[2], art: T[3] || '', eigen: false };
    return { titel: '', anregung: '', frage: '', art: sorte === 'bes' ? (/\.bes$/.test(String(thema)) ? 'bes' : 'anl') : '', eigen: true };
  };
  /** Planfelder [{ feld, frage, name }] und Abschnitte [{ feld, name, frage }] zu Sorte und Thema */
  H.planFelder = function (sorte, thema) {
    const S = D.SORTEN[sorte];
    return (H.thema(sorte, thema).art === 'bes' ? S.planBes : S.plan).map((p, i) => ({ feld: 'p.' + i, frage: p[0], name: p[1] }));
  };
  H.teile = function (sorte, thema) {
    const S = D.SORTEN[sorte];
    return (H.thema(sorte, thema).art === 'bes' ? S.teileBes : S.teile).map((p, i) => ({ feld: 't.' + i, name: p[0], frage: p[1] }));
  };
  /** Drei Themen zur Auswahl: erst die, zu denen noch kein Text im Heft steht. blatt = 0, 1, 2 … für „Andere Themen“. → [{ thema, titel, anregung, frage }] */
  H.themen = function (sorte, blatt) {
    const L = D.SORTEN[sorte].themen, schon = {};
    H.mappe().texte.forEach((x) => { schon[x.thema] = 1; });
    const ids = L.map((x, i) => sorte + '.' + i), reihe = ids.filter((i) => !schon[i]).concat(ids.filter((i) => schon[i]));
    return [0, 1, 2].map((n) => { const thema = reihe[((blatt || 0) * 3 + n) % reihe.length]; return Object.assign({ thema }, H.thema(sorte, thema)); });
  };
  /** Schritt 0 bis 8 (9 = fertig) → { nr, sitzung: 0–2, sitzungName, inSitzung: 0–2, k, teil, name, frage, zeile: „Mitte · 2 von 3“ } */
  H.schritt = function (nr, sorte, thema) {
    if (nr >= H.FERTIG) return { nr: H.FERTIG, sitzung: 3, k: 'fertig', name: 'Fertig', zeile: 'Fertig' };
    const si = Math.floor(nr / 3), S = D.SITZUNGEN[si], x = S.schritte[nr % 3], T = x.k === 'teil' ? H.teile(sorte, thema)[x.teil] : null;
    const name = T ? T.name : x.name;
    return { nr, sitzung: si, sitzungName: S.name, inSitzung: nr % 3, k: x.k, teil: T ? x.teil : -1, feld: T ? T.feld : '', name, frage: T ? T.frage : '', zeile: name + ' · ' + ((nr % 3) + 1) + ' von 3' };
  };
  const und = (a) => (a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' und ' + a[a.length - 1]);
  const ART = { Anfang: 'den Anfang', Mitte: 'die Mitte', Schluss: 'den Schluss', Einleitung: 'die Einleitung', Ablauf: 'den Ablauf', Folgen: 'die Folgen', Hauptteil: 'den Hauptteil', 'Ort, Datum und Anrede': 'die Anrede', Brieftext: 'den Brieftext', Gruß: 'den Gruß' };
  /** Satz fürs Rundenende aus den heute erledigten Schritten (Nummern): was getan wurde, ohne Lob für Länge oder Güte */
  H.lob = function (schritte, sorte, thema) {
    const s = (schritte || []).filter((n, i, a) => a.indexOf(n) === i && n >= 0 && n < H.FERTIG).sort((a, b) => a - b).map((n) => H.schritt(n, sorte, thema));
    const teile = s.filter((x) => x.k === 'teil').map((x) => ART[x.name]), was = [];
    if (s.some((x) => x.sitzung === 0)) was.push('deinen Text geplant');
    if (teile.length) was.push(und(teile) + ' geschrieben');
    if (s.some((x) => x.sitzung === 2)) was.push('deinen Text überarbeitet');
    return was.length ? 'Du hast heute ' + und(was) + '.' : 'Dein Text ist im Heft.';
  };
  /** Höchstlänge eines Felds; ein schon längerer Text (zwei Fassungen untereinander) wird nie gekürzt. */
  H.max = (feld, wert) => Math.max(/^t\./.test(feld) ? G.teil : /^p\./.test(feld) ? G.plan : G[feld] || G.titel, String(wert || '').length);
  /** „Noch 140 Zeichen“ ab 90 Prozent, sonst '' */
  H.rest = function (feld, wert) {
    const max = H.max(feld), n = String(wert || '').length;
    if (n < max * 0.9) return '';
    return n >= max ? 'Das Feld ist voll. Kürze erst etwas.' : 'Noch ' + (max - n) + ' Zeichen';
  };

  /* ======================= 3. Speicher ======================= */
  const S = () => LT.store, M = () => LT.merge;
  const jetzt = () => Date.now();
  const eigenes = (kind) => kind === S().profile();
  const lies = (kind, k) => (eigenes(kind) ? S().get(k, null) : S().getFor(kind, k, null));
  let geschrieben = null; // das Heft, wie dieser Tab es zuletzt geschrieben hat: { kind, st }, siehe heile()
  /** Schreiben und nachsehen. false: steht nicht im Browser (Speicher voll oder dieser Tab ist veraltet). */
  function schreib(kind, k, wert) {
    try {
      if (LT.profiles && LT.profiles.get && !LT.profiles.get(kind)) return true; // dieses Kind gibt es nicht mehr (auch in einem anderen Tab gelöscht): nichts neu anlegen
      if (eigenes(kind)) wert = S().set(k, wert) || wert; else S().setFor(kind, k, wert); // set führt zusammen, falls ein anderer Tab genau dazwischen geschrieben hat
      const ok = !S().persistent || JSON.stringify(lies(kind, k)) === JSON.stringify(wert);
      if (ok && k === 'texte' && eigenes(kind)) geschrieben = { kind, st: wert };
      return ok;
    } catch (e) { return false; }
  }
  const byte = (o) => { const s = JSON.stringify(o); let n = s.length; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); if (c > 127) n += c > 2047 && !(c >= 0xd800 && c < 0xe000) ? 2 : 1; } return n; };
  H.groesse = byte;

  /** Entwürfe ins Heft übernehmen. nur = Anfang des Schreibers (eigene), sonst alle. → das Heft, wie es jetzt gilt */
  function mitEntwurf(kind, nur) {
    const e = lies(kind, 'texteEntwurf') || {}, w = Object.keys(e).filter((x) => !nur || x.indexOf(nur) === 0), nimm = {};
    w.forEach((x) => { nimm[x] = e[x]; });
    return { st: M().texteEntwurf(lies(kind, 'texte'), nimm), w };
  }
  /** Entwürfe dieser Schreiber entfernen, aber nur, wenn das Heft wirklich steht */
  function entwurfWeg(kind, w) {
    const e = Object.assign({}, lies(kind, 'texteEntwurf') || {});
    let n = 0;
    w.forEach((x) => { if (e[x]) { delete e[x]; n++; } });
    if (!n) return;
    if (Object.keys(e).length || !eigenes(kind)) schreib(kind, 'texteEntwurf', e); else S().remove('texteEntwurf');
  }
  /** Heft lesen (mit liegen gebliebenen Entwürfen, die dabei übernommen werden) */
  function heft(kind) {
    const r = mitEntwurf(kind);
    if (r.w.length && (!Object.keys(r.st.d).length || schreib(kind, 'texte', r.st))) entwurfWeg(kind, r.w);
    return r.st;
  }

  const PROSA = /^(titel|gelungen|[pt]\.\d+)$/; // hier wird bei zwei Fassungen gefragt; sonst gilt die jüngste
  const wert = (text, feld) => { const F = text && text.f && text.f[feld], a = F ? (PROSA.test(feld) ? M().texteVarianten(F) : M().texteFassungen(F)) : []; return a.length ? a[0].text : ''; };
  /** Höchstens n Zeichen, möglichst an einer Wortgrenze; Emojis bleiben ganz */
  const kurz = H.kurz = (s, n) => { const a = Array.from(s); if (a.length <= n) return s; const v = a.slice(0, n).join(''); return (/\s/.test(v.trim()) ? v.replace(/\s+\S*$/, '') : v) + ' …'; };
  function ansicht(id, text) {
    const f = Object.keys(text.f || {}), thema = wert(text, 'thema'), sorte = D.SORTEN[text.s] ? text.s : 'erz';
    const zahl = (k, max) => { const n = Number(wert(text, k)); return n >= 0 && n <= max && Math.floor(n) === n ? n : 0; };
    const u = /^(\d+)\.(\d+)$/.exec(wert(text, 'umschlag')), fertig = Number(wert(text, 'fertig')) || 0;
    const teile = [0, 1, 2].map((n) => wert(text, 't.' + n)), plan = H.planFelder(sorte, thema).map((p) => wert(text, p.feld));
    const T = H.thema(sorte, thema), titel = wert(text, 'titel').trim();
    let zuletzt = text.a || 0;
    f.forEach((k) => M().texteFassungen(text.f[k]).forEach((e) => { zuletzt = Math.max(zuletzt, e.t); }));
    return {
      id, sorte, sorteName: D.SORTEN[sorte].name, icon: D.SORTEN[sorte].icon, angelegt: text.a || 0, zuletzt, thema, titel, anzeige: titel || T.titel || (teile.join(' ').trim() ? kurz(teile.join(' ').replace(/\s+/g, ' ').trim(), 30) : 'Ohne Titel'),
      schritt: fertig ? H.FERTIG : zahl('schritt', 8), fertig, stand: H.schritt(fertig ? H.FERTIG : zahl('schritt', 8), sorte, thema),
      umschlag: u ? [Math.min(+u[1], D.FARBEN.length - 1), Math.min(+u[2], D.ZEICHEN.length - 1)] : null, plan, folge: folge(wert(text, 'folge'), plan.length), teile,
      woerter: wert(text, 'woerter').split('|').filter(Boolean), ziel: /^\d+$/.test(wert(text, 'ziel')) ? +wert(text, 'ziel') : -1, rueck: (wert(text, 'rueck') + '---').slice(0, 3).split(''), gelungen: wert(text, 'gelungen'),
      konflikte: f.filter((k) => PROSA.test(k) && M().texteVarianten(text.f[k]).length > 1), marke: M().texteStand(text),
    };
  }
  /** Reihenfolge der Stichpunkte: jede Nummer genau einmal */
  function folge(s, n) {
    const a = String(s || '').split(',').map(Number).filter((x, i, l) => x >= 0 && x < n && Math.floor(x) === x && l.indexOf(x) === i && String(s) !== '');
    for (let i = 0; i < n; i++) if (a.indexOf(i) < 0) a.push(i);
    return a;
  }

  /** Alles für die Mappe (Standard: das spielende Kind): { texte, weiter, angefangen, fertig, zahl, voll: '' oder Satz fürs Kind }. Schreibt nur, wenn ein Entwurf liegen blieb. */
  H.mappe = function (kind) {
    const st = heft(kind || S().profile()), texte = M().texteIds(st).map((id) => ansicht(id, st.d[id])).sort((a, b) => b.zuletzt - a.zuletzt || (a.id < b.id ? -1 : 1));
    const angefangen = texte.filter((x) => !x.fertig);
    const voll = texte.length >= G.texte ? 'Dein Heft hat ' + texte.length + ' Texte. Lösche einen, dann ist Platz.' : byte(st) > G.byte - 100 ? 'Dein Heft ist voll. Lösche einen Text, dann ist Platz.' : '';
    return { texte, weiter: angefangen[0] || null, angefangen, fertig: texte.filter((x) => x.fertig), zahl: texte.length, voll };
  };
  /** Ein Text zum Lesen (Elternkarte, Regal) oder null */
  H.lies = function (id, kind) { const st = heft(kind || S().profile()); return st.d[id] && M().texteLebt(st.d[id]) ? ansicht(id, st.d[id]) : null; };
  function plus(a, b) { Object.keys(b).forEach((w) => { a[w] = Math.max(a[w] || 0, b[w]); }); return a; }
  /** Text löschen. x = Eintrag aus H.mappe() oder H.lies(): Es verschwindet genau das, was dort zu sehen war. Was ein anderes Gerät inzwischen dazugeschrieben hat, bleibt.
      → true: gelöscht, false: es kam etwas dazu oder das Schreiben ging nicht */
  H.loesche = function (x, kind) {
    kind = kind || S().profile();
    let st = heft(kind);
    offen.filter((b) => b.id === x.id && b.kind === kind).forEach((b) => { st = M().texte(st, { v: 1, d: { [x.id]: b.gesehen() } }); b.zu(); }); // samt dem, was in diesem Tab gerade offen war
    if (!st.d[x.id]) return true;
    const neu = M().texteLoesche(st, x.id, x.marke);
    return schreib(kind, 'texte', neu) && !M().texteLebt(neu.d[x.id]);
  };
  /** Text als reine Textdatei (für „Als Textdatei sichern“), bei einem unfertigen Text mit den Stichpunkten */
  H.alsDatei = function (x) {
    const t = x.teile.map((s) => s.trim()).filter(Boolean).join('\n\n');
    const namen = H.planFelder(x.sorte, x.thema), plan = x.fertig ? [] : x.folge.filter((i) => x.plan[i].trim()).map((i) => '- ' + namen[i].name + ': ' + x.plan[i].trim()); // beim vollen Speicher darf auch der Plan nicht verloren gehen
    return [x.titel, t, plan.length ? 'Stichpunkte\n' + plan.join('\n') : '', x.gelungen.trim() ? 'Das ist mir gelungen: ' + x.gelungen.trim() : ''].filter(Boolean).join('\n\n') + '\n';
  };

  /* ---------------- Ein geöffneter Text ----------------
     Die Oberfläche hält nur dieses Blatt. tippe() bei jeder Eingabe; das Blatt speichert selbst: nach 400 ms Ruhe (spätestens nach 2 s) als Entwurf, nach 20 s im Heft,
     sofort beim Schrittwechsel, beim Wegblättern der Seite (visibilitychange, pagehide) und bei sichere()/ende(). */
  const RUHE_ENTWURF = 400, OHNE_PAUSE = 2000, RUHE_HEFT = 20000; // wer ohne Pause tippt, bekommt trotzdem alle 2 s einen Entwurf
  const offen = [];
  H.offen = () => offen.slice();
  const neueId = () => 't' + jetzt().toString(36) + Math.random().toString(36).slice(2, 8).replace(/[^0-9a-z]/g, '0');

  /** o = { id } öffnet einen Text, { sorte, thema } beginnt einen neuen. null, wenn es ihn nicht gibt oder das Heft voll ist. Gespeichert wird erst mit dem ersten echten Inhalt. */
  H.blatt = function (o) {
    const kind = S().profile();
    const alt = o.id ? H.lies(o.id, kind) : null;
    if (o.id ? !alt : !D.SORTEN[o.sorte] || H.mappe(kind).voll) return null;
    const id = o.id || neueId(), sorte = alt ? alt.sorte : o.sorte, angelegt = alt ? alt.angelegt : jetzt();
    const pend = {}; // Feld → Text, noch nicht im Heft
    const vorab = {}; // Wahl vor dem ersten echten Inhalt (Thema, Schritt …)
    const gesehen = {}; // Feld → { Schreiber: Zeit }: was hier zu sehen war und beim nächsten Schreiben ersetzt ist
    const geleert = {}; // Feld → { text: vor dem Löschen, rest: Länge danach, ganz: Feld war leer, von: Beginn dieses Löschens }
    const vorKurz = {}; // Feld → Text, bevor er gerade kürzer wird
    const gelassen = [];
    const marke = alt ? Object.assign({}, alt.marke) : {}; // Stand beim Öffnen und alles hier Geschriebene (Löschen). Was später bei einer Rückfrage dazukam, steht nur in gesehen: In den anderen Feldern hat es niemand gesehen
    const letzter = {}; // Feld → zuletzt bekannter Wert: Löscht ein anderer Tab den Text, während hier weitergeschrieben wird, bleibt er ganz
    let uhr1 = 0, uhr2 = 0, seit = 0, zu = false, tippFeld = '', entwurfVon = '', gespeichert = true;

    const gibts = (st) => (st.d[id] && M().texteLebt(st.d[id]) ? st.d[id] : null);
    const lesen = () => mitEntwurf(kind).st; // samt Entwürfen, die (Speicher voll) noch nicht ins Heft konnten: Was H.lies zeigt und was hier als gesehen gilt, ist dasselbe
    /** Was von einem Feld gerade zu sehen ist: nur die gezeigte Fassung und solche, in denen nichts anderes steht. Eine zweite, andere bleibt „nicht gesehen“. */
    function merke(feld, st) {
      const T = gibts(st), F = T && T.f && T.f[feld], g = {};
      if (F) {
        const V = M().texteVarianten(F), andere = PROSA.test(feld) ? V.slice(1).map((e) => e.k) : [];
        M().texteFassungen(F).forEach((e) => { if (andere.indexOf(e.k) < 0) g[e.w] = Math.max(g[e.w] || 0, e.t); });
        // g gilt je Schreiber für alles bis dahin: Hat derselbe Schreiber auch die nicht gezeigte, ältere Fassung geschrieben, bleibt er ganz außen vor
        M().texteFassungen(F).forEach((e) => { if (andere.indexOf(e.k) >= 0 && g[e.w] >= e.t) delete g[e.w]; });
      }
      gesehen[feld] = g;
    }
    if (alt) { const st = lesen(), f = (st.d[id] || {}).f || {}; Object.keys(f).forEach((k) => { merke(k, st); letzter[k] = wert(st.d[id], k); }); }

    /** Schreiber für dieses Feld: der Tab; hat er dort etwas stehen, das hier niemand gesehen hat, ein Zweitname. Sonst löschte seine neue Zeit das alte still mit. */
    function schreiber(st, felder) {
      const ich = LT.progress.tabId();
      for (let i = 0; i < 27; i++) {
        const w = ich + (i ? String.fromCharCode(96 + i) : ''), T = st.d[id];
        const fremd = felder.some((k) => T && T.f && T.f[k] && M().texteFassungen(T.f[k]).some((e) => e.w === w && e.t > ((gesehen[k] || {})[w] || 0)));
        if (!fremd) return w;
      }
      return ich + 'z';
    }
    const echt = () => Object.keys(pend).some((k) => (PROSA.test(k) || k === 'woerter') && pend[k].trim()); // auch gemerkte Wörter hat das Kind selbst ausgesucht

    /** Stufe 1: nur der Abschnitt, an dem gerade getippt wird, nur auf diesem Gerät */
    function entwurf() {
      clearTimeout(uhr1); uhr1 = seit = 0;
      const feld = tippFeld;
      if (zu || !feld || !(feld in pend)) return true;
      const st = lesen();
      if (!gibts(st)) return b.sichere(); // der erste Inhalt legt den Text mit Sorte, Thema und Schritt gleich ganz an
      const w = schreiber(st, [feld]), e = Object.assign({}, lies(kind, 'texteEntwurf') || {}), fremd = e[w];
      // Liegt unter diesem Namen noch ein anderer Entwurf (anderes Feld, voriger Start), kommt erst alles ins Heft
      if (fremd && !(fremd.id === id && fremd.feld === feld && entwurfVon === w + '|' + feld)) return b.sichere();
      const t = Math.max(M().texteZeit(st, jetzt()), fremd ? fremd.t + 1 : 0, ...Object.values(gesehen[feld] || {}).map((x) => x + 1));
      e[w] = { id, a: angelegt, s: sorte, feld, g: Object.assign({}, gesehen[feld]), t, text: pend[feld] };
      gespeichert = schreib(kind, 'texteEntwurf', e);
      entwurfVon = w + '|' + feld;
      gesehen[feld] = Object.assign({}, gesehen[feld]); gesehen[feld][w] = t; plus(marke, { [w]: t }); // der eigene Entwurf ist gesehen: die nächste Fassung ersetzt ihn
      return gespeichert;
    }

    const b = {
      id, kind, sorte,
      /** Aktueller Stand wie H.lies(), mit dem, was gerade getippt und noch nicht im Heft ist */
      stand() {
        const st = lesen(), T = gibts(st) || { a: angelegt, s: sorte, f: {} }, f = Object.assign({}, T.f), roh = Object.assign({}, vorab, pend);
        Object.keys(roh).forEach((k) => { f[k] = { d: { ['8999999999999|x.0']: roh[k] } }; });
        const a = ansicht(id, { a: T.a, s: T.s || sorte, x: T.x, f });
        a.marke = M().texteStand(T); a.zuletzt = Math.min(a.zuletzt, jetzt()); a.konflikte = b.konflikte();
        return a;
      },
      wert(feld) { return feld in pend ? pend[feld] : feld in vorab ? vorab[feld] : wert(gibts(lesen()), feld); },
      max: (feld) => H.max(feld, b.wert(feld)),
      /** Bei jeder Eingabe aufrufen (nur Titel, Stichpunkte, Abschnitte, gelungen). → { rest: „Noch 140 Zeichen“ oder '', zurueck: Text lässt sich zurückholen } */
      tippe(feld, text) {
        if (zu || !PROSA.test(feld)) return { rest: '', zurueck: false };
        const vorher = b.wert(feld);
        text = String(text);
        if (tippFeld && tippFeld !== feld && tippFeld in pend) b.sichere();
        // Ein großes Stück weg, auf einmal (markiert und überschrieben) oder Zeichen für Zeichen: Es lässt sich zurückholen, bis wieder 40 Zeichen dazugekommen sind
        const lief = feld in vorKurz, g0 = geleert[feld], leer = text.trim().length < 5; // lief: wird schon länger ohne Unterbrechung gelöscht
        if (text.length > vorher.length) delete vorKurz[feld]; else if (text.length < vorher.length && !lief) vorKurz[feld] = vorher;
        const davor = lief && g0 && g0.von === vorKurz[feld] ? g0.text : vorher.length - text.length >= 40 ? vorher : vorKurz[feld] || '';
        if (feld in vorKurz && davor.trim().length > 40 && (leer || davor.length - text.length >= 40)) geleert[feld] = { text: davor, rest: text.length, ganz: leer, von: vorKurz[feld] };
        else if (g0 && text.length > g0.rest + 40) delete geleert[feld];
        tippFeld = feld;
        if (text !== vorher || feld in pend) {
          pend[feld] = text; gespeichert = false;
          clearTimeout(uhr1); clearTimeout(uhr2);
          seit = seit || jetzt();
          uhr1 = setTimeout(entwurf, Math.max(0, Math.min(RUHE_ENTWURF, seit + OHNE_PAUSE - jetzt())));
          uhr2 = setTimeout(() => b.sichere(), RUHE_HEFT);
        }
        return { rest: H.rest(feld, text), zurueck: !!geleert[feld] };
      },
      /** Text von vor dem Löschen zurückholen (nur solange das Blatt offen ist). War das Feld leer, kommt seither Getipptes darunter; war nur ein Stück weg,
          tauschen die beiden Fassungen die Plätze, und nochmal zurückholen macht es rückgängig. → Text oder null */
      zurueckholen(feld) {
        const g = geleert[feld], jetztDa = b.wert(feld);
        if (!g) return null;
        const neu = g.ganz && jetztDa.trim() ? g.text + '\n' + jetztDa : g.text;
        delete geleert[feld]; delete vorKurz[feld];
        b.tippe(feld, neu); b.sichere();
        if (!g.ganz && jetztDa !== neu) geleert[feld] = { text: jetztDa, rest: neu.length, ganz: false };
        return neu;
      },
      /** Gibt es zu diesem Feld etwas zum Zurückholen? */
      zurueck: (feld) => !!geleert[feld],
      /** Werte ohne Tippen setzen: { titel, thema, folge: [2,0,1], woerter: [..], ziel: 1, rueck: ['j','z','n'], umschlag: [2,5], 'p.0': … } und sofort speichern */
      setze(werte) {
        if (zu) return false;
        Object.keys(werte).forEach((k) => {
          let v = werte[k];
          if (k === 'umschlag') v = v ? v[0] + '.' + v[1] : '';
          else if (k === 'woerter') v = v.slice(0, G.wortZahl).map((x) => String(x).replace(/\|/g, ' ').slice(0, G.wort)).join('|');
          else if (Array.isArray(v)) v = v.join(k === 'rueck' ? '' : ',');
          pend[k] = String(v == null ? '' : v);
        });
        return b.sichere();
      },
      /** Alles Offene ins Heft (Stufe 2). → true, wenn es wirklich im Browser steht. Ohne echten Inhalt entsteht nichts. */
      sichere() {
        clearTimeout(uhr1); clearTimeout(uhr2); uhr1 = uhr2 = seit = 0;
        if (zu) return true;
        let felder = Object.keys(pend);
        if (!felder.length) return true;
        const E = mitEntwurf(kind, LT.progress.tabId());
        let st = E.st;
        const neu = !gibts(st);
        if (neu && !echt()) { felder.forEach((k) => { vorab[k] = pend[k]; delete pend[k]; }); gespeichert = true; return true; }
        // Der Text ist inzwischen woanders gelöscht oder noch gar nicht angelegt: alles, was hier davon bekannt ist, gehört dazu
        if (neu) [vorab, letzter].forEach((o1) => Object.keys(o1).forEach((k) => { if (!(k in pend)) pend[k] = o1[k]; }));
        // Was genau so schon dasteht (gleiche Wahl noch einmal, eben übernommener eigener Entwurf), wird nicht noch einmal geschrieben
        const steht = (k) => { const T = gibts(st), F = T && T.f && T.f[k], a = F ? M().texteFassungen(F) : []; return a.length === 1 && a[0].text === pend[k]; };
        felder = Object.keys(pend).sort().filter((k) => neu || !steht(k));
        // Felder ohne Rückfrage: die jüngste Angabe gilt, alle anderen sind damit erledigt
        felder.forEach((k) => { if (!PROSA.test(k)) merke(k, st); });
        const w = schreiber(st, felder), r = !felder.length ? { st, k: {}, t: 0 } : M().texteSchreibe(st, { id, a: angelegt, s: sorte, w, jetzt: jetzt(), felder: felder.map((feld) => ({ feld, text: pend[feld], g: gesehen[feld] })) });
        const ok = (!felder.length && !E.w.length) || schreib(kind, 'texte', r.st);
        felder.forEach((k) => { gesehen[k] = Object.assign({}, gesehen[k]); gesehen[k][w] = Number(r.k[k].slice(0, 13)); letzter[k] = pend[k]; }); if (r.t) plus(marke, { [w]: r.t }); // auch bei vollem Speicher: im Spiegel kann die Fassung schon stehen
        if (ok) { entwurfWeg(kind, E.w); entwurfVon = ''; Object.keys(pend).forEach((k) => { delete pend[k]; }); if (neu) Object.keys(vorab).forEach((k) => { delete vorab[k]; }); } else uhr2 = setTimeout(() => b.sichere(), RUHE_HEFT); // später noch einmal
        gespeichert = ok;
        return ok;
      },
      /** false: Der Text steht nur im Spiel. Nach einem gescheiterten sichere() D.TEXT.speicher und „Als Textdatei sichern“ zeigen. */
      gespeichert: () => gespeichert,
      /** Felder, zu denen zwei Geräte verschiedene Texte geschrieben haben */
      konflikte() { const T = gibts(lesen()); return T && T.f ? Object.keys(T.f).filter((k) => PROSA.test(k) && !(k in pend) && M().texteVarianten(T.f[k]).length > 1) : []; },
      /** Die Fassungen eines solchen Felds, jüngste zuerst: [{ k, t, text }] */
      fassungen(feld) { const T = gibts(lesen()); return T && T.f && T.f[feld] ? M().texteVarianten(T.f[feld]).map((e) => ({ k: e.k, t: e.t, text: e.text })) : []; },
      /** Wahl des Kindes. liste = das, was b.fassungen(feld) geliefert hat und zu sehen war; wahl = k einer Fassung oder 'beide'. → der Text, der jetzt gilt */
      waehle(feld, liste, wahl) {
        b.sichere();
        const T = gibts(lesen()), da = T && T.f && T.f[feld] ? M().texteFassungen(T.f[feld]) : [], gezeigt = liste.map((e) => e.k);
        const eine = liste.filter((e) => e.k === wahl)[0], text = eine ? eine.text : liste.slice().sort((p, q) => p.t - q.t).map((e) => e.text).join(/^t\./.test(feld) ? '\n\n' : ' / ');
        const V = T && T.f && T.f[feld] ? M().texteVarianten(T.f[feld]).map((e) => e.k) : [], g = {};
        da.forEach((e) => { if (gezeigt.indexOf(e.k) >= 0 || V.indexOf(e.k) < 0) g[e.w] = Math.max(g[e.w] || 0, e.t); });
        da.forEach((e) => { if (gezeigt.indexOf(e.k) < 0 && V.indexOf(e.k) >= 0 && g[e.w] >= e.t) delete g[e.w]; }); // inzwischen eingetroffen und nicht gezeigt
        gesehen[feld] = g; delete geleert[feld]; delete vorKurz[feld];
        pend[feld] = text; b.sichere();
        return text;
      },
      /** „Weiter“: → { ok, schritt } oder { frage: „Hier steht noch nichts. Trotzdem weiter?“ }; danach mit weiter(true) wirklich weiter.
          Ganz ohne Text wird nichts fertig, auch nicht mit weiter(true): { frage, leer: true } */
      weiter(trotzdem) {
        const s = b.stand(), n = s.schritt;
        if (n >= H.FERTIG) return { ok: b.sichere(), schritt: n };
        if (n === 8 && !s.teile.some((t) => t.trim())) { b.sichere(); return { frage: D.TEXT.ohneText, leer: true }; } // ins Regal kommt nur, was einen Text hat
        const x = s.stand, leer = x.k === 'plan' ? !s.plan.some((p) => p.trim()) : x.k === 'teil' ? !s.teile[x.teil].trim() : false;
        if (leer && !trotzdem) { b.sichere(); return { frage: D.TEXT.leer }; }
        const ok = b.setze(n + 1 >= H.FERTIG ? { schritt: '8', fertig: String(jetzt()) } : { schritt: String(n + 1) });
        return { ok, schritt: n + 1 };
      },
      /** Zu einem früheren oder späteren Schritt (0 bis 8). Ein fertiger Text ist damit wieder offen. */
      geheZu(n) { return b.setze(Object.assign({ schritt: String(Math.max(0, Math.min(8, n))) }, b.wert('fertig') ? { fertig: '' } : {})); },
      hinweise() { return H.hinweisListe(b.stand().teile, sorte, gelassen); },
      soLassen(k) { gelassen.push(k); },
      /** Text löschen, wie er hier zu sehen ist. → true, wenn nichts davon übrig ist */
      loesche() { return H.loesche({ id, marke }, kind); },
      gesehen() { const f = {}; Object.keys(gesehen).forEach((k) => { f[k] = { g: gesehen[k] }; }); return { x: Object.assign({}, marke), f }; },
      /** Sichern und schließen. false: Es ließ sich nicht speichern; das Blatt bleibt offen und behält den Text. */
      ende() { if (zu) return true; if (!b.sichere()) return false; b.zu(); return true; },
      /** Schließen ohne Sichern (nur nach loesche oder wenn das Kind den Verlust bestätigt hat) */
      zu() { clearTimeout(uhr1); clearTimeout(uhr2); zu = true; const i = offen.indexOf(b); if (i >= 0) offen.splice(i, 1); },
    };
    if (!alt && o.thema) vorab.thema = String(o.thema);
    if (!alt) vorab.schritt = '1';
    offen.push(b);
    return b;
  };
  /**
   * Ein anderer Tab hat geschrieben. Lief sein Lesen vor unserem letzten Schreiben (zwei Tabs sehen Änderungen nicht im selben Augenblick), fehlt dort, was
   * dieser Tab geschrieben hat: dann kommt es wieder dazu. Nur zusammenführen, nie ersetzen; ist alles da, wird nichts geschrieben.
   */
  function heile() {
    const kind = S().profile();
    if (!geschrieben || geschrieben.kind !== kind || (S().replaced && S().replaced())) return;
    const da = lies(kind, 'texte');
    if (!da) return;
    const m = M().texte(da, geschrieben.st);
    if (JSON.stringify(m) !== JSON.stringify(M().texte(da, null))) schreib(kind, 'texte', m);
  }
  if (LT.store && LT.store.onExternal) LT.store.onExternal((k) => { if (k === 'texte') heile(); });
  // Zurücksetzen oder die Datei eines anderen Kindes in diesem Tab: Das Heft ist weg, nichts davon darf aus dem Arbeitsspeicher zurückkommen
  if (LT.store && LT.store.onChange) LT.store.onChange((k) => { if (k === 'texte' && S().get('texte', null) === null) { geschrieben = null; offen.filter((b) => eigenes(b.kind)).forEach((b) => b.zu()); } });

  /** Alle offenen Texte sichern und schließen (vor dem Wechsel zu einem anderen Kind). Was sich nicht speichern ließ, bleibt offen. */
  H.schliesse = () => offen.slice().map((b) => b.ende()).every(Boolean);
  /** Alles Offene sofort sichern (Seite wird verdeckt oder geschlossen, Runde endet) */
  H.sichereAlles = function () {
    const ok = offen.slice().every((b) => b.sichere());
    try { if (S().flush) S().flush(); } catch (e) { /* egal */ }
    return ok;
  };
  if (window.addEventListener) {
    window.addEventListener('pagehide', () => { if (offen.length) H.sichereAlles(); });
    if (window.document) window.document.addEventListener('visibilitychange', () => { if (window.document.visibilityState === 'hidden' && offen.length) H.sichereAlles(); });
  }
})();
