/* ==========================================================================
   Flos Lese-Treppe – Lese-Check (Stufe 0, AP6)
   Quelle: docs/LESEN-LERNEN-KONZEPT.md, Abschnitt 4.4 „Stufe 0 – Lese-Check“ (Teile a bis f, Abbruchregel, Startstufen-Tabelle, Ergebniszeile,
   Startstufe über dem Ausbaustand), 4.2 (GEBAUT_BIS), 6.4 (check.t, check.start, check.maxStart: wächst nur), Abschnitt 7 „AP6“.

   Namensraum: LT.leseTreppe.check (start, zeile, hinweise, startText, ERGEBNIS).
   Material und Tabelle: LT.lesenDaten.LESECHECK. Die Startstufe berechnet und speichert der Kern (K.startstufeAusCheck, P.lesenCheck → K.checkAnwenden).

   Teile
   - (a) 8 Buchstaben. Standard „nur Großbuchstaben“ (Einstellung lesenSchrift): alle acht groß (S N I E M A L O), ohne Kriterium `klein`. Bei „automatisch“:
     4 groß (S N I E), 4 klein (m a l o), abwechselnd. Tandem: das Kind sagt den Laut, der Erwachsene urteilt. Allein: Ü2 (Laut hören, Buchstaben wählen).
   - (b) Anlaut hören: Flo fragt „Womit fängt Mond an?“, drei Sprechblasen mit je einem Laut (ohne Schrift, nichts zu lesen). Tandem und allein gleich.
   - (c) Hör-Rutsche: gedehnte Silbe hören, unter drei gesprochenen Silben wählen (Ü4). Tandem und allein gleich.
   - (d) drei Silben lesen: Tandem: laut vorlesen, Erwachsener urteilt. Allein: Lese-Probe Ü5.
   - (e) drei Wörter und (f) zwei Sätze: bis AP7 bzw. AP11 nur im Tandem (D.LESECHECK.allein); allein endet der Check nach (d).
   Abbruchregel: Misslingt ein Leseteil (d, e, f), endet der Check dort mit einer leichten Aufgabe. „mit Hilfe“ gilt im Check nicht als fehlerfrei.
   Kein Bestehen, kein Durchfallen: der Check schreibt check.t/start/maxStart (und `klein`, wenn bei „automatisch“ alle vier Kleinbuchstaben gelangen), nie
   Karteikasten oder Tageszähler. Ein wiederholter Check kann die Startstufe nur anheben, nie senken (Kern).
   Beide Wege liegen hinter der Elternschranke, denn der Check hebt die Startstufe an. Zu zweit sind die Urteile zu Items der aktuellen Stufe außerdem Belege
   wie im Tandem (sofort gesichert). Allein gibt es keine.
   Töne nur über LT.laut (UI.klang), Sätze nur mit Aufnahme (UI.sag).
   ========================================================================== */
(function () {
  'use strict';
  const LT = window.LT;
  const U = LT.util;
  const el = U.el;
  const K = LT.leseTreppe && LT.leseTreppe.kern;
  const UI = LT.leseTreppe && LT.leseTreppe.ui;
  const T = LT.leseTreppe && LT.leseTreppe.tandem;
  const D = LT.lesenDaten;
  if (!K || !UI || !UI.bau || !UI.seite || !T || !D || !D.LESECHECK) throw new Error('treppe-check.js: treppe-kern.js, treppe-ui.js, lesetreppe.js und treppe-tandem.js müssen vorher geladen sein');
  const B = UI.bau;
  const S = UI.seite;
  const H = D.helfer;
  const L = D.LESECHECK;
  const P = () => LT.progress;
  const C = (LT.leseTreppe.check = {});
  const seedNeu = () => (Math.floor(Math.random() * 0x7fffffff) ^ (Date.now() & 0x7fffffff)) >>> 0;
  const mische = (rnd, l) => { const a = l.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; } return a; };
  const sichtbar = (id) => (D.STUFEN_INFO[id] ? D.STUFEN_INFO[id].sichtbar : 1);

  /* ======================================================================
     1  Texte für Erwachsene: Ergebniszeile, Hinweise, Startstufe
     ====================================================================== */
  C.ERGEBNIS = {
    f: 'Auch kurze Sätze gelingen schon.',
    e: 'Silben und kurze Wörter gelingen schon.',
    d: 'Laute und Silben gelingen schon. Ihr Kind beginnt beim Silbenlesen.',
    dOhneLaute: 'Silben lesen gelingt schon; bei einzelnen Buchstaben ist noch Übung gut. Ihr Kind beginnt beim Silbenlesen.',
    ac: 'Laute sicher, und zwei Laute zu einer Silbe zusammenhören gelingt schon. Das Verbinden beim Lesen kommt als Nächstes.',
    cNurHoeren: 'Zwei Laute zu einer Silbe zusammenhören gelingt schon; bei den Lauten ist noch Übung gut.',
    cKlein: 'Zwei Laute zu einer Silbe zusammenhören gelingt schon; bei den Lauten (Kleinbuchstaben) ist noch Übung gut.',
    a: 'Laute sicher, Verbinden noch nicht.',
    keiner: 'Die Laute sind noch neu. Ihr Kind beginnt mit den Lauten.',
  };
  C.HINWEIS = {
    anlaut: 'Anlaute heraushören („Womit fängt Mond an?“) fällt noch schwer. Reime und Anlaute im Alltag spielerisch zu üben hilft. Ideen stehen im Elternbereich unter „Lesen lernen“.',
    nurGross: 'Großbuchstaben sind sicher, Kleinbuchstaben noch nicht. Die App zeigt deshalb zuerst Großbuchstaben.',
    nurBisD: 'Wörter und Sätze gibt es im Check zu zweit. Allein endet der Check nach den Silben.',
    abgebrochen: 'Der Check endet, sobald das Lesen noch nicht klappt. Das ist in Ordnung: Ihr Kind beginnt dort, wo es sicher ist.',
    nichtGeprueft: 'Ein Teil des Checks fehlt, weil für ihn noch kein Ton freigegeben ist (Elternbereich, „Lesen lernen“, Hörprobe). Das sagt nichts über Ihr Kind. Die Startstufe kann deshalb niedriger ausfallen; der Check lässt sich später wiederholen.',
  };
  /**
   * Eine Zeile für die Eltern (4.4 „Ergebnis zusätzlich“). Die Leseteile (d, e, f) bauen aufeinander auf. Darunter wird getrennt gesagt, was die Laute (a, Lesen
   * der Buchstaben) und was das Zusammenhören (c, reine Hörübung) zeigen: „Laute sicher“ steht nur, wenn (a) gelang.
   */
  C.zeile = function (teile) {
    const t = teile || {};
    const R = C.ERGEBNIS;
    if (t.d && t.e && t.f) return R.f;
    if (t.d && t.e) return R.e;
    if (t.d) return t.a ? R.d : R.dOhneLaute;
    if (t.c) return t.a ? R.ac : (t.aGross && t.aKlein === false ? R.cKlein : R.cNurHoeren);
    if (t.a) return R.a;
    return R.keiner;
  };
  /** Zusätzliche Hinweise (Liste von Texten): Anlaute, Schrift, Umfang des Checks. */
  C.hinweise = function (teile, o) {
    const t = teile || {};
    const out = [];
    if (t.b === false) out.push(C.HINWEIS.anlaut);
    if (t.aGross && t.aKlein === false) out.push(C.HINWEIS.nurGross);
    if (t.d === false || (t.d && t.e === false) || (t.e && t.f === false)) out.push(C.HINWEIS.abgebrochen);
    if (o && o.modus === 'allein' && t.d) out.push(C.HINWEIS.nurBisD);
    if (t.offen && t.offen.length) out.push(C.HINWEIS.nichtGeprueft);
    return out;
  };
  /** „Lese-Check: Stufe 5. Die Stufen ab 5 kommen mit dem nächsten Ausbau; bis dahin übt Ihr Kind auf Stufe 4“ (4.4). */
  C.startText = function (lesen) {
    const c = lesen && lesen.check;
    if (!c || !c.start) return '';
    const st = K.stufeAngezeigt(lesen, K.GEBAUT_BIS);
    let s = 'Lese-Check: Stufe ' + sichtbar(c.start) + '.';
    if (c.maxStart && c.maxStart !== c.start) s += ' Ein früherer Check hatte Stufe ' + sichtbar(c.maxStart) + ' ergeben. Die Startstufe sinkt nie, sie bleibt bei Stufe ' + sichtbar(c.maxStart) + '.';
    if (st.ueberGebaut) s += ' Die Stufen ab ' + (sichtbar(K.GEBAUT_BIS) + 1) + ' kommen mit dem nächsten Ausbau; bis dahin übt Ihr Kind auf Stufe ' + sichtbar(st.angezeigt) + '.';
    else s += ' Ihr Kind übt jetzt auf Stufe ' + sichtbar(st.angezeigt) + '.';
    return s;
  };

  /* ======================================================================
     2  Aufgaben bauen
     ====================================================================== */
  /**
   * Buchstabe suchen (Ü2): Ziel plus zwei andere Buchstaben des Checks, Schrift groß oder klein. ablenker: vorgegebene Texte (leichte Aufgabe).
   * nurGross (Einstellung „nur Großbuchstaben“): alle Antworten in Großschrift, nie ein Kleinbuchstabe.
   */
  function lautAufgabe(buchstabe, gross, rnd, ablenker, nurGross) {
    const t = buchstabe.toLowerCase();
    const pool = L.a.gross.concat(L.a.klein).map((x) => x.toLowerCase()).filter((x) => x !== t);
    const abl = (ablenker || mische(rnd, pool)).slice(0, 2);
    const reihe = mische(rnd, [{ text: t, art: 'ziel', key: 'g:' + t }].concat(abl.map((x) => ({ text: x, art: 'G', key: 'g:' + x }))));
    reihe.forEach((x, i) => { x.position = i; });
    return {
      stufe: '1', uebung: 'U2', ziel: { key: 'g:' + t, text: t, art: 'g', stufe: '1' }, antworten: reihe, loesung: reihe.findIndex((x) => x.art === 'ziel'),
      schrift: gross || nurGross ? 'gross' : 'klein', schriftModus: nurGross ? 'gross' : 'beide', nurGross: !!nurGross, pruef: false, lese: false, hoer: false, auswahl: true, anzahl: 3, arten: ['G', 'G'], kasten: false,
    };
  }
  /** Antworten einer Auswahlaufgabe durch die Vorgaben des Checks ersetzen (Ziel und zwei Ablenker, Reihenfolge gemischt). */
  function mitAblenkern(a, zielText, ablenkerTexte, rnd) {
    const mk = (text, art) => ({ text, art, key: (H.item('s:' + text.toLowerCase()) || {}).key || 's:' + text.toLowerCase() });
    const reihe = mische(rnd, [mk(zielText, 'ziel')].concat(ablenkerTexte.map((x, i) => mk(x, i ? 'K' : 'V'))));
    reihe.forEach((x, i) => { x.position = i; });
    a.antworten = reihe;
    a.loesung = reihe.findIndex((x) => x.art === 'ziel');
    a.anzahl = reihe.length;
    return a;
  }
  /** (c) und (d): Hör-Rutsche (Ü4) und Lese-Probe (Ü5) mit dem Material des Checks. */
  function silbenAufgabe(uebung, stufe, silbe, ablenker, rnd, einst) {
    const it = H.item('s:' + silbe);
    const a = it && K.aufgabe(stufe, uebung, rnd, { ziel: it, pruef: false, schriftEinst: einst });
    if (!a) return null;
    return ablenker ? mitAblenkern(a, silbe, ablenker, rnd) : a;
  }
  const ohneHilfeOk = (erg) => !!erg && !!erg.stand && erg.stand.ersteAntwort === true && erg.stand.stufe === 0;

  /* ======================================================================
     3  Karten des Checks
     ====================================================================== */
  /** Wahl für Erwachsene: zu zweit (empfohlen) oder allein. 'zweit' | 'allein' | 'zurueck'. */
  async function wahlKarte(ctx) {
    const zweit = S.symKnopf('lt-zweit', '👨‍👧', 'Zu zweit', 'check-zweit');
    const allein = S.symKnopf('lt-allein', '🦊', 'Allein mit Flo', 'check-allein');
    const zurueck = S.symKnopf('lt-zurueck', '↩️', 'Zurück', 'zurueck');
    S.karte(ctx, 'lt-hinweis',
      el('div.lt-hinweisbox', { role: 'note', data: { lt: 'check-wahl' } },
        el('p.lt-hinweis-titel', 'Lese-Check'),
        el('p', 'Für Erwachsene: In drei bis fünf Minuten zeigt der Lese-Check, wo Ihr Kind beginnt. Es gibt kein Bestehen und kein Durchfallen; es sind einfach ein paar kleine Aufgaben.'),
        el('p', 'Am besten lesen Sie zu zweit: Ihr Kind sagt und liest laut, Sie urteilen. Allein mit Flo läuft der Check bis zu den Silben, Wörter und Sätze folgen mit dem nächsten Ausbau.'),
        el('p', 'Ein wiederholter Check kann die Startstufe nur anheben, nie senken. Deshalb fragt die App vorher nach dem Elternpasswort; zu zweit zählen Ihre Urteile auch für die nächste Stufe.')),
      el('div.lt-wahlzeile', zweit, allein, zurueck));
    UI.merke(ctx, '');
    ctx.markTest(zweit, true);
    const w = (n, v) => new Promise((res) => n.addEventListener('click', () => res(v), { once: true }));
    return Promise.race([w(zweit, 'zweit'), w(allein, 'allein'), w(zurueck, 'zurueck')]);
  }

  /** (b) Anlaut hören: Flo fragt, drei Sprechblasen mit je einem Laut, ohne Schrift. Liefert { ok }, { ungeprueft: true } (Clips fehlen) oder null. */
  async function anlautFrage(ctx, f, rnd, kontext) {
    const frage = UI.TEXTE['anlaut' + f.wort];
    // Die Sprechblasen spielen Laute: fehlt ein freigegebener Clip, ist die Frage nicht prüfbar (das zählt nie als Fehler des Kindes)
    const klingt = (x) => UI.spielbar('g:' + x, 'l');
    const moegliche = ['m', 'l', 'o', 'a', 'n', 's'].filter((x) => x !== f.laut && klingt(x));
    if (!klingt(f.laut) || moegliche.length < 2) return { ungeprueft: true };
    const andere = mische(rnd, moegliche).slice(0, 2);
    const reihe = mische(rnd, [{ text: f.laut, art: 'ziel' }].concat(andere.map((x) => ({ text: x, art: 'G' })))).map((x, i) => ({ text: x.text, art: x.art, key: 'g:' + x.text, klangArt: 'l', position: i }));
    const a = { stufe: '1', uebung: 'CB', ziel: { key: 'g:' + f.laut, text: f.laut, art: 'g', stufe: '1' }, antworten: reihe, loesung: reihe.findIndex((x) => x.art === 'ziel'), pruef: false, auswahl: true, anzahl: 3 };
    const b = B.buehne(ctx, a, { nr: kontext.nr, anteil: kontext.anteil, ohneHilfe: true });
    const ref = {};
    const ton = B.knopf('lt-ton', '🔊', null, { 'aria-label': 'Frage noch einmal hören', data: { lt: 'nochmal' } });
    b.mitte.appendChild(el('div.lt-anlaut-bild', { 'aria-hidden': 'true' }, '👂'));
    b.mitte.appendChild(ton);
    const driver = { gewaehlt: null, gesperrt: true };
    const bl = B.blasen(ctx, a, b, ref, driver);
    UI.merke(ctx, frage);
    ton.addEventListener('click', () => UI.sag(ctx, frage));
    const cfg = {
      hilfeKnopf: null,
      moeglich: (h) => h === 'H4',
      bereit: async () => { await UI.sag(ctx, frage); },
      aktiv: (an) => bl.aktiv(an),
      richtig: async (i, stand) => { bl.knoepfe[i].classList.add('ist-richtig'); await B.lob(ctx, stand, false); },
      falsch: async (i) => { bl.aus(i); await ctx.sleep(300); },
      effekt: async (h) => { if (h === 'H4') { bl.loesung(); await UI.klang(ctx, a.ziel.key, 'l'); } else await UI.sag(ctx, frage); },
    };
    driver.waehle = (i) => cfg.waehle && cfg.waehle(i);
    const erg = await B.auswahlLauf(ctx, a, cfg);
    return erg ? { ok: ohneHilfeOk(erg) } : null;
  }

  /** Ergebnis: Feier für das Kind, dann die Karte für Erwachsene (Zeile, Hinweise, Startstufe). */
  async function ergebnisKarten(ctx, teile, modus) {
    const lesen = P().lesen();
    const st = K.stufeAngezeigt(lesen, K.GEBAUT_BIS).angezeigt;
    const ok = S.symKnopf('lt-weiter', '✅', 'Fertig', 'check-fertig');
    S.karte(ctx, 'lt-feier',
      el('p.lt-feiertext', { data: { lt: 'check-feier' } }, UI.TEXTE.geschafft),
      UI.treppenBild(st, lesen),
      el('div.lt-wahlzeile', ok));
    UI.merke(ctx, '');
    try { LT.sfx.play('win'); } catch (e) { /* ohne Ton weiter */ }
    ctx.markTest(ok, true);
    await UI.sag(ctx, UI.TEXTE.geschafft);
    await S.warte(ctx, ok);
    if (!ctx.active) return;
    const weiter = S.symKnopf('lt-weiter', '➜', 'Weiter', 'check-weiter');
    S.karte(ctx, 'lt-hinweis',
      el('div.lt-hinweisbox', { role: 'note', data: { lt: 'check-ergebnis' } },
        el('p.lt-hinweis-titel', 'Lese-Check: Ergebnis'),
        el('p', { data: { lt: 'check-zeile' } }, C.zeile(teile)),
        el('p', { data: { lt: 'check-start' } }, C.startText(lesen)),
        C.hinweise(teile, { modus }).map((t) => el('p.lt-hinweis-klein', t))),
      el('div.lt-wahlzeile', weiter));
    UI.merke(ctx, '');
    ctx.markTest(weiter, true);
    await S.warte(ctx, weiter);
  }

  /* ======================================================================
     4  Der Ablauf
     ====================================================================== */
  /**
   * Einstieg von „Lese-Check“ (Startkarte). opt: { modus: 'zweit' | 'allein' (überspringt die Wahlkarte, für Tests) }.
   * Liefert true (Check beendet und gespeichert) oder 'zurueck' (zur Startkarte; es wird nichts gespeichert).
   */
  C.start = async function (ctx, opt) {
    const o = opt || {};
    const modus = o.checkModus || (await wahlKarte(ctx));
    if (!ctx.active) return 'zurueck';
    if (modus !== 'zweit' && modus !== 'allein') return 'zurueck';
    const zweit = modus === 'zweit';
    // Allein braucht freigegebene Aufnahmen (sonst wäre der Check stumm und nicht lösbar); zu zweit läuft auch ohne sie, nur (b) und (c) entfallen
    const ton = UI.spielbar('g:m', 'l') && UI.spielbar('s:ma', 'n') && UI.spielbar('s:ma', 'g');
    if (!zweit && !ton) { await S.toninfo(ctx); return 'zurueck'; }
    const schranke = zweit ? undefined : { title: 'Lese-Check: für Erwachsene', text: 'Der Lese-Check kann die Stufe Ihres Kindes anheben. Bitte das Elternpasswort eingeben.' };
    if (!(await S.schranke(ctx, schranke))) return 'zurueck';
    if (zweit && !T.erklaert()) {
      const w = await T.erklaerSeite(ctx);
      if (!ctx.active || w !== 'los') return 'zurueck';
    }
    const rnd = K.rng(seedNeu());
    const einst = S.einstellungen();
    const nurGross = einst.schrift === 'gross'; // Standard: nur Großbuchstaben (Teil (a) mit acht Großbuchstaben, kein Kriterium `klein`)
    const modusSchrift = K.schriftModus('3', P().lesen(), einst.schrift);
    const teile = {};
    const gesamt = (zweit ? 22 : 17) - (ton ? 0 : 6);
    let nr = 0;
    const kon = () => ({ nr: nr++, anteil: Math.min(0.98, nr / gesamt), ohneHilfe: true });
    LT.leseTreppe.verlauf = { stufe: '0', modus: 'check', teile }; // für die Tests
    const coachLaute = (D.COACHING.allgemein.find((c) => c.id === 'laute') || {}).text;
    const coachWarten = (D.COACHING.allgemein.find((c) => c.id === 'warten') || {}).text;
    const coachWort = (D.COACHING.je.find((c) => c.id === 'wort') || {}).text;
    const coachSatz = (D.COACHING.je.find((c) => c.id === 'satz') || {}).text;
    // Belege: die Stufe, auf der das Kind vor dem Check steht; alle Urteile des Checks bilden eine Sitzung
    const stufeJetzt = K.stufeAngezeigt(P().lesen(), K.GEBAUT_BIS).angezeigt;
    const sid = Date.now();
    const belege = [];
    const merkeUrteil = (key, u, schrift) => {
      const it = H.item(key);
      if (!it || !K.gehoertZurStufe(stufeJetzt, it.key)) return;
      belege.push(K.bewerteTandem(it, u, { stufe: stufeJetzt, schrift, pruef: true }));
      P().lesenBeleg({ stufe: stufeJetzt, sitzung: sid, ergebnisse: belege });
    };
    const tandemUrteil = async (key, opts, schrift) => {
      const k = kon();
      const u = await T.itemSeite(ctx, Object.assign({ stufe: '1', nr: k.nr, anteil: k.anteil, hilfe: null, aufUrteil: (x) => merkeUrteil(key, x, schrift) }, opts));
      return u === 'gelesen' ? true : u ? false : null;
    };

    /* (a) acht Buchstaben: „nur Großbuchstaben“ alle groß, sonst abwechselnd groß und klein */
    const folge = [];
    if (nurGross) L.a.alleGross.forEach((t) => folge.push({ t, gross: true }));
    else for (let i = 0; i < 4; i++) { folge.push({ t: L.a.gross[i], gross: true }); folge.push({ t: L.a.klein[i], gross: false }); }
    // Teile, die sich ohne freigegebenen Clip nicht prüfen lassen, stehen in `offen` (nie als Fehler des Kindes gewertet, Hinweis für die Eltern)
    const offen = [];
    const geprueft = { gross: 0, klein: 0 };
    let aGross = true, aKlein = true;
    for (const f of folge) {
      let ok;
      if (zweit) ok = await tandemUrteil('g:' + f.t.toLowerCase(), { teile: [f.t], coaching: coachLaute, anweisung: UI.TEXTE.echo }, f.gross ? 'gross' : 'klein');
      else {
        const a = lautAufgabe(f.t, f.gross, rnd, null, nurGross);
        if (!UI.machbar(a)) { if (offen.indexOf('a') < 0) offen.push('a'); continue; }
        const erg = await UI.laufe(ctx, a, kon());
        ok = erg ? ohneHilfeOk(erg) : null;
      }
      if (ok === null || !ctx.active) return 'zurueck';
      geprueft[f.gross ? 'gross' : 'klein']++;
      if (!ok) { if (f.gross) aGross = false; else aKlein = false; }
    }
    // „gelungen“ gilt nur, wenn alle vier Buchstaben der Schriftform geprüft wurden und gelangen; „misslungen“ schon bei einem Fehler; sonst offen (undefined)
    const formErgebnis = (ok, n, soll) => (!ok ? false : n === soll ? true : undefined);
    if (nurGross) {
      // alle acht Buchstaben groß: es gibt kein Ergebnis zu Kleinbuchstaben (kein `aKlein`, kein Kriterium `klein`, kein Hinweis „Kleinbuchstaben noch Übung“)
      teile.aGross = formErgebnis(aGross, geprueft.gross, L.a.alleGross.length);
      teile.a = teile.aGross;
    } else {
      teile.aGross = formErgebnis(aGross, geprueft.gross, 4); teile.aKlein = formErgebnis(aKlein, geprueft.klein, 4);
      teile.a = teile.aGross === false || teile.aKlein === false ? false : teile.aGross && teile.aKlein ? true : undefined;
    }

    /* (b) Anlaut hören, (c) Hör-Rutsche: das Kind wählt, auch im Tandem */
    if (ton) {
      let b = true, nB = 0;
      for (const f of L.b.aufgaben) {
        const r = await anlautFrage(ctx, f, rnd, kon());
        if (!r || !ctx.active) return 'zurueck';
        if (r.ungeprueft) continue;
        nB++;
        if (!r.ok) b = false;
      }
      if (nB) teile.b = b; else offen.push('b');
      if (nB && nB < L.b.aufgaben.length) offen.push('b');
      let c = true, nC = 0;
      for (const f of L.c.aufgaben) {
        const zielSilbe = f.ziel;
        const a = silbenAufgabe('U4', '2', zielSilbe, f.ablenker, rnd, einst.schrift);
        if (!a || !UI.machbar(a)) continue; // Clip fehlt oder ist nicht freigegeben: die Aufgabe entfällt, sie zählt nicht als Fehler
        nC++;
        const erg = await UI.laufe(ctx, a, kon());
        if (!erg || !ctx.active) return 'zurueck';
        if (!ohneHilfeOk(erg)) c = false;
      }
      if (nC) teile.c = c; else offen.push('c');
      if (nC && nC < L.c.aufgaben.length) offen.push('c');
    } else offen.push('b', 'c'); // zu zweit ohne freigegebenen Ton: Hörteile entfallen (kein Fehler des Kindes)

    /* (d) bis (f): Leseteile, einer baut auf dem anderen auf; der erste Fehler beendet den Check mit einer leichten Aufgabe */
    const leichteAufgabe = async () => {
      if (!UI.spielbar('g:m', 'l') || !ctx.active) return;
      await UI.laufe(ctx, lautAufgabe('m', false, rnd, ['a', 'o'], nurGross), { nr: nr++, anteil: 0.98 });
    };
    let weiter = true;
    // Schrift der Leseteile: Hat das Kind in (a) die Kleinbuchstaben gelesen, zeigt (d) „Ma“ (4.3); Wörter und Sätze (e, f, ab Stufe 5a) stehen immer „wie im Buch“, nur eine ausdrückliche Einstellung „nur groß“ bleibt
    const dSchrift = teile.aKlein === true && modusSchrift === 'gross' && einst.schrift !== 'gross' ? 'Ma' : modusSchrift;
    const buchSchrift = einst.schrift === 'gross' ? 'gross' : 'buch';
    // (d) drei Silben
    let d = true, nD = 0;
    for (const silbe of L.d.silben) {
      let ok;
      if (zweit) ok = await tandemUrteil('s:' + silbe.toLowerCase(), { teile: UI.teile(silbe, dSchrift), coaching: coachWarten });
      else {
        const a = silbenAufgabe('U5', '3', silbe, null, rnd, einst.schrift);
        if (!a || !UI.machbar(a)) continue; // Clip fehlt oder ist nicht freigegeben: die Silbe entfällt, sie zählt nicht als Fehler
        a.schriftModus = dSchrift; // allein dieselbe Schrift wie zu zweit („Ma“ nach Teil (a) mit Kleinbuchstaben)
        const erg = await UI.laufe(ctx, a, kon());
        ok = erg ? ohneHilfeOk(erg) : null;
      }
      if (ok === null && !ctx.active) return 'zurueck';
      nD++;
      if (!ok) { d = false; break; }
    }
    if (nD) {
      teile.d = d;
      if (!d) { weiter = false; await leichteAufgabe(); }
      else if (!zweit && nD < L.d.silben.length) offen.push('d');
    } else { weiter = false; offen.push('d'); } // allein ohne einen einzigen freigegebenen Silben-Clip: nicht geprüft, kein Abbruch-Hinweis
    // (e) drei Wörter und (f) zwei Sätze: nur zu zweit (bis AP7 und AP11)
    if (weiter && zweit) {
      let e = true;
      for (const w of L.e.woerter) {
        const ok = await tandemUrteil('w:' + w.toLowerCase(), { teile: UI.teile(w, buchSchrift), coaching: coachWort });
        if (ok === null) return 'zurueck';
        if (!ok) { e = false; break; }
      }
      teile.e = e;
      if (!e) { weiter = false; await leichteAufgabe(); }
      if (weiter) {
        let f = true;
        for (const s of L.f.saetze) {
          const ok = await tandemUrteil('', { satz: K.zeige(s, buchSchrift), coaching: coachSatz, anweisung: UI.TEXTE.liesVor });
          if (ok === null) return 'zurueck';
          if (!ok) { f = false; break; }
        }
        teile.f = f;
        if (!f) await leichteAufgabe();
      }
    }
    if (!ctx.active) return 'zurueck';
    if (offen.length) teile.offen = offen.filter((x, i) => offen.indexOf(x) === i);

    // speichern: check.t, check.start, check.maxStart (wächst nur) und, wenn alle vier Kleinbuchstaben gelangen, `klein` (Kern)
    P().lesenCheck(teile, Date.now());
    LT.leseTreppe.verlauf.fertig = true;
    await ergebnisKarten(ctx, teile, zweit ? 'zweit' : 'allein');
    return true;
  };
})();
