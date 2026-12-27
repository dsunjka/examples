/* ==========================================================================
   LT.engine – Spiel-Registrierung und Rundenablauf.

   ---------------------------------------------------------------
   SPIEL-SCHNITTSTELLE (für alle Spiele in js/games/**)
   ---------------------------------------------------------------
   LT.registerGame({
     id: 'zaehlen',              // eindeutig, a-z0-9-
     area: 'zahlen',             // zahlen | sprache | formen | denken | welt | werkstatt
     title: 'Wie viele?',        // kurzer, kindgerechter Titel
     icon: '🍎',                 // Emoji für die Spielkarte
     levels: 4,                  // Anzahl Schwierigkeitsstufen (1..n)
     rounds: 5,                  // Aufgaben pro Runde (nur type 'tasks', Standard 5)
     grade: 4,                   // (optional) Klassenstufe; sonst die der Insel (areas.js). Klasse 4: Insel mathe4/deutsch4/sach4 (LT.areaDefs); ab Klasse 4 frei bis zum eigenen Jahrgang (unlock.js)
     stages: ['klasse4'],        // (optional) Lernstufen, in denen das Spiel sichtbar ist (sonst wie die Insel; LT.gameShown; Stufennamen und Vergleiche: js/core/stages.js)
     itemMax: 500,               // (optional) Obergrenze der gemerkten Lerninhalte (ctx.item/track), Standard 200, höchstens 500
     adaptive: 'k4',             // (optional) eigene Stufensteuerung (LT.k4): die Runde ändert die Spiel-Stufe nicht selbst, das Spiel setzt sie
     type: 'tasks',              // 'tasks' (Standard) | 'single' | 'free'
     kind: 'lern',               // (optional) 'lern' (Standard; bei type 'free' 'kreativ') | 'spiel' | 'kreativ'. Nur in Klasse 4 wirksam: Spiel- und
                                 //   Kreativrunden kosten eine Spielmarke (LT.k4s.play, Elterneinstellung aus/streng/locker), Lernrunden verdienen sie
     intro: 'Zähle die Dinge!',  // (optional) einmal zu Rundenbeginn vorgelesen
     parent: {                   // Infos für den Elternbereich
       skill: 'Zählen & Mengen erfassen',
       goal: 'Was das Kind hier lernt …',
       levels: ['Stufe 1: …', 'Stufe 2: …'],
       tip: 'Idee für den Alltag …',
     },
     // type 'tasks':  wird für jede Aufgabe aufgerufen; Promise auflösen, wenn die Aufgabe fertig ist.
     async task(ctx) { … },
     // type 'single' | 'free': wird einmal aufgerufen; Promise auflösen, wenn das Spiel fertig ist.
     //   Rückgabe optional { score: 0..1 }  (sonst aus ctx.correct/ctx.wrong berechnet)
     //   { ohneRunde: true }   – es lief nichts Wertbares (z. B. nur eine Karte): keine Runde, keine Sterne, kein Rundenende, zurück zur Insel
     //   { eigenesEnde: true } – die Runde zählt wie üblich, aber das Spiel hat schon selbst gefeiert: kein zweites Rundenende, dann zurück
     async play(ctx) { … },
     // RUHIGE ÜBUNGEN (docs/konzentration/KONZEPT.md; ausführlich in der README, Abschnitt „Ruhige Übungen“). Ohne ruhig: true ändert sich nichts.
     ruhig: true,                // kein Ton, Stern-Flug, Jubel oder Lob je Treffer, nichts bewegt sich nebenbei (body.in-ruhe), schlichtes Ende, Eintrag für die Eltern
     festeStufe: true,           // keine Knobel- oder leichtere Aufgabe mitten in der Runde
     roundsFor: (stufe) => 5,    // Aufgaben je Runde nach Stufe (sonst rounds); laufende Runde: ctx.total / session.total
     punkte: 6,                  // höchstens so viele Punkte oben: jeder steht dann für mehrere Aufgaben (sonst einer je Aufgabe)
     startLevel: () => 3,        // Stufe beim allerersten Start (sonst 1)
     levelCap: () => 6,          // höchste Stufe, die gerade sinnvoll ist (sonst levels)
     dauer: (stufe) => 8,        // ungefähre Minuten einer ganzen Runde
     weitermachen: true,         // Zwischenstand nach jeder Aufgabe, bis zum Ende des nächsten Tages „Weitermachen?“ (ctx.round muss dann reine JSON-Daten enthalten)
     standOk: (stand) => true,   // passt der Zwischenstand noch zu den Inhalten?
     standText: (stand) => 'Text 1 von 4 ist fertig.', // Satz im Dialog „Weitermachen?“ für Kinder, die lesen; geschafft: (stand) => 1.5 = fertige Aufgaben (sonst stand.i)
     geht: () => true,           // kann die Übung gerade laufen (z. B. Aufnahmestimme an)? Sonst schlägt das Tagesabenteuer sie nicht vor
     lob: (result) => 'Satz.',   // sachliches Lob am Ende (sonst nach Sternen)
     fokus: { einheit: 'Dinge je Blatt', neues: (stufe) => true }, // Einheit für ctx.beobachte({ menge }) auf der Elternkarte; neues: false = nichts Neues da (seltener vorschlagen)
     nurAufnahme: true,          // (optional) 🔊 und Flo sprechen die Anweisung nur als Aufnahme, nie mit der Gerätestimme (Lese-Treppe)
     geraeteStimme: true,        // (optional) 🔊 und Flo sprechen die Anweisung nur mit der Gerätestimme, nie aus Aufnahmen (Stationsrahmen Klasse 5 bis 7)
   });

   ctx (Kontext je Aufgabe):
     ctx.stage           – leeres <div class="stage">, hier wird gezeichnet
     ctx.level           – aktuelle Stufe (1..levels), ctx.maxLevel
     ctx.index/ctx.total – Nummer der Aufgabe in der Runde (0-basiert) / Anzahl
     ctx.name            – Name des Kindes ('' wenn nicht gesetzt)
     ctx.util, ctx.ui, ctx.sfx, ctx.lex (Bild-Wort-Lexikon), ctx.el (= util.el)
     ctx.say(text)       – vorlesen (Promise)
     ctx.instruct(text)  – vorlesen UND als „Nochmal hören“-Text merken (🔊-Knopf / Flo antippen)
     ctx.setInstruction(text) – nur merken
     ctx.nochmalHoeren(fn) – 🔊 und Flo rufen in dieser Aufgabe fn auf, statt den gemerkten Text zu sprechen (z. B. Szene von vorn, „Geschichten“)
     ctx.correct(node?, {say, praise:false}) – positives Feedback (Ton, Animation, Lob). Promise.
     ctx.wrong(node?, {say, keep})           – sanftes Feedback (keep: Kachel bleibt bedienbar), zählt Fehlversuch. Promise<Anzahl Fehler>.
     ctx.hint(node)      – Element pulsierend hervorheben (Hilfestellung)
     ctx.choices(items, opts) – Auswahl-Kacheln (siehe unten). Promise<gewähltes richtiges Item>.
     ctx.sleep(ms)       – warten (im Testmodus verkürzt)
     ctx.active          – false, sobald das Kind das Spiel verlassen hat → Schleifen/Timer beenden!
     ctx.onCleanup(fn), ctx.timeout(fn, ms), ctx.interval(fn, ms), ctx.listen(target, ev, fn)
     ctx.wrongCount      – Fehlversuche in dieser Aufgabe
     ctx.setQuote(0..1)  – teilweise gelöst (z. B. gefunden/gesamt): gilt in der ganzen Wertung, „auf Anhieb“ ab 0,8
     ctx.beobachte({ gefunden, gesamt, fehltipps, nachFertig, menge }), ctx.merke(daten), ctx.stand, ctx.vorEnde(fn) – ruhige Übungen (README)
     ctx.round           – Objekt, das alle Aufgaben EINER Runde teilen (leer zu Rundenbeginn; z. B. gewählte Fertigkeit)
     ctx.testSolve(fn)   – Auto-Löser für den Testmodus registrieren (für Spiele ohne ctx.choices)

   ADAPTIV LERNEN (siehe auch LT.progress.itemResult):
     ctx.taskLevel       – Stufe DIESER Aufgabe: ctx.level ± Anpassung innerhalb der Runde.
                           Nach 3 Aufgaben in Folge auf Anhieb → eine „Knobel-Aufgabe“ der nächsten Stufe,
                           nach 2 Aufgaben mit Fehlern (oder 3 Fehlern in einer) → eine Stufe leichter.
                           Spiele lesen ihre Stufen-Einstellungen aus ctx.taskLevel statt ctx.level.
     ctx.flow            – -1 (leichter) | 0 | +1 (kniffliger); auch auf Stufe 1/Höchststufe nutzbar
                           (opts.startFlow = −1: Runde beginnt mit flow −1; opts.floor: taskLevel nie darunter)
                           (z. B. weniger/mehr Auswahl). ctx.stretch = true bei Knobel-Aufgabe.
     ctx.params          – Parameter der Reise-Station (immer ein Objekt, sonst {}), z. B.
                           { letters: 'MAOL' } (Buchstaben-Paket). Unbekannte params ignorieren.
     ctx.capped          – true: taskLevel wird nie über ctx.level gezogen (keine Knobel-Aufgabe
                           der nächsten Stufe; ctx.flow = +1 darf weiter „mehr Auswahl“ heißen).
                           Gilt, wenn params.capLevel (true oder Zahl = Obergrenze), params.letters
                           gesetzt ist, oder das Spiel def.noFlowUp hat:
                             noFlowUp: true      – immer,
                             noFlowUp: 'reise'   – nur wenn das Spiel aus Flos Reise kommt,
                             noFlowUp: (params, opts) => bool.
     ctx.item(pool, keyFn, {fresh, avoid}) – wählt den Lerninhalt der Aufgabe aus pool:
                           1. in dieser Runde falsch gelöste Inhalte (1–2 Aufgaben später nochmal),
                           2. Aufwärmen: erste Aufgabe ein sicher gekonnter Inhalt,
                           3. fällige Wiederholungen früherer Tage (höchstens 2 pro Runde),
                           4. sonst zufällig ohne direkte Wiederholung (wie U.pickFresh).
                           keyFn(x) → kurzer, LESBARER Schlüssel (‚b‘, ‚7‘, ‚Haus – Maus‘) – erscheint im Elternbereich.
                           Der Inhalt wird automatisch protokolliert (auf Anhieb richtig = gewusst).
                           ctx.isReview = true, wenn es eine Wiederholung ist.
     ctx.track(key, ok?) – Inhalt manuell protokollieren (ok weglassen = „auf Anhieb gelöst?“ am Aufgabenende).
                           Bei type 'single'/'free' immer mit ok aufrufen.
     ctx.helpStep        – Hilfe-Stufe nach Fehlern (für Spiele mit eigener Bedienung):
                           0 keine, 1 Frage wiederholen/erklären, 2 Denkanstoß, 3 vormachen.

   HILFE-LEITER in ctx.choices (automatisch):
     1. Fehler  → opts.explain(gewählt, richtig) erklärt den Fehler („Das sind fünf. Wir suchen eins mehr.“);
                  ohne explain: Ermutigung + Frage wiederholen.
     hintAfter (Std. 2) Fehler → Denkanstoß opts.hintSay(richtig) + eine falsche Kachel verschwindet.
     hintAfter+1 Fehler      → vormachen: richtige Kachel leuchtet, opts.modelSay(richtig).
     Danach kommt derselbe Inhalt in der Runde noch einmal („Zwillingsaufgabe“), wenn ctx.item benutzt wird.
     Bereits falsch angetippte Kacheln zählen nicht doppelt. Bei ctx.flow < 0 und ≥ 4 Kacheln
     fällt eine falsche Kachel weg (opts.ease: false schaltet das ab).
     ctx.scene(fn)       – Einführungsszene vor der Aufgabe (LT.vocab.introduce): Vormachen wartet darauf
     ctx.markTest(node)  – im Testmodus Element als „als Nächstes antippen“ markieren
                           (dieselbe Markierung nutzt Flo beim Vormachen, siehe unten)

   VORMACHEN BEIM ERSTEN KONTAKT (Modelling, nur type 'tasks'):
     Spielt ein Kind ein Spiel zum allerersten Mal (LT.progress kennt noch keine Aufgabe/Runde),
     macht Flo die erste Aufgabe einmal vor: „Schau, ich zeige es dir einmal.“ → die richtige
     Antwort leuchtet, ein Zeigefinger zeigt darauf, Flo tippt sie an → „So geht das!“ →
     „Jetzt du!“ → die Runde beginnt mit voller Aufgabenzahl. Die vorgemachte Aufgabe zählt
     nicht (Wertung, Sterne, Inhalte, Anpassung). Erkannt wird die richtige Antwort über
     denselben Weg wie in den Tests: ctx.markTest (ctx.choices markiert die richtige Kachel)
     oder der Auto-Löser ctx.testSolve. Der Löser allein zeigt nichts – er macht beim Vormachen
     nur eine Aufgabe fertig, bei der Flo schon ein markiertes Ziel angetippt hat.
     Angesagt wird nur, wenn es wirklich etwas vorzumachen gibt: Flo startet die Aufgabe, hält
     ihr Sprechen kurz an (ca. 0,7 s) und schaut, ob ein sichtbares Ziel markiert ist – dann
     „Schau, ich zeige es dir einmal.“ und erst danach die Frage. Markiert die Aufgabe ihr Ziel
     erst nach der Frage, kommt die Ansage dann. Markiert sie nichts (nur Löser oder gar nichts)
     oder tippt das Kind schon selbst, gibt es KEINE Vormach-Sätze: die Aufgabe ist eine ganz
     normale erste Aufgabe und zählt (vor der Ansage ist die Bühne nicht gesperrt).
     Mehrschrittige Aufgaben: Nach jedem wirksamen Schritt wartet Flo, bis die Bühne ruhig ist
     und niemand spricht, dann zeigt sie das nächste markierte Ziel (dasselbe Ziel darf mehrmals
     drankommen, solange das Antippen etwas bewirkt, z. B. Sudoku-Palette; wirkungslos höchstens
     3×). Höchstens E.DEMO_MAX_STEPS (40) Schritte. Hat Flo eine Aufgabe schon teilweise
     vorgemacht und kommt nicht weiter, sagt sie „Jetzt du!“, das Kind macht sie fertig, sie
     zählt aber nicht.
     ZIEHEN statt Tippen (Schnittstelle für Spiele):
       ctx.markTest(teil, true, { to: ablage })  – Flo zeigt auf das Teil, der Finger wandert
                           zur Ablage. Ohne demoStep tippt Flo danach erst das Teil, dann die
                           Ablage an („antippen, dann ablegen“ – reicht, wenn das Spiel das kann).
       ctx.demoStep(async (teil, ablage) => { … })  – das Spiel führt Flos Schritt selbst aus
                           (z. B. denselben Code wie nach einem gelungenen Drop). Gilt für alle
                           Schritte dieser Aufgabe, ersetzt das synthetische Antippen. Rückgabe
                           false = hat nichts bewirkt, true = hat gewirkt, sonst entscheidet die
                           DOM-Änderung in der Bühne. Außerhalb des Vormachens wirkungslos.
       ctx.demoEnough()  – lange Aufgabe: nach dem laufenden Schritt hört Flo auf („Jetzt du!“),
                           das Kind macht die Aufgabe fertig, sie zählt nicht.
     EINFÜHRUNG NICHT DOPPELT: Die echte erste Aufgabe nach einem gezeigten Vormachen hat wieder
     ctx.index 0. Damit Flo ihre Einführung nicht gleich noch einmal sagt, gilt dort
     ctx.introDone === true (sonst false). Spiele sprechen ihre Einführung am besten mit
       ctx.introOnce(text)  – nur in Aufgabe 0 und nicht noch einmal nach dem Vormachen
     bzw. fragen `ctx.index === 0 && !ctx.introDone` ab. Rückfall für alle anderen Spiele: In der
     ersten echten Aufgabe lässt ctx.say lange Sätze (> 35 Zeichen) weg, die die vorgemachte
     Aufgabe vor dem ersten Finger schon gesagt hat – außer der eigentlichen Frage (letzter Satz
     mit „?“ vor dem Finger, sonst der letzte per ctx.instruct). Jeder solche Satz höchstens einmal.
     Wartet beim ersten Prüfen schon ein langer Satz, der nicht per ctx.instruct kommt (Einführung,
     z. B. Kacheln vor `if (ctx.index === 0) ctx.say(INTRO)` gerendert), sagt Flo ihn zuerst und
     erst danach „Schau, ich zeige es dir einmal.“ – dann folgt die Frage.
     Führt die Aufgabe vor ihrem Ziel stumm etwas vor (Melodie, Merkzeit, Blitz – alles, was
     mit ctx.sleep wartet), wartet Flo damit (höchstens ca. 24 s), statt aufzugeben.
     Spiele, bei denen das nicht geht, setzen
     def.noDemo: true (oder stehen in E.NO_DEMO). Einstellung „Erste Aufgabe vormachen“
     (settings.demoFirst, Standard an). Im Testmodus aus, außer LT.test.demo(true).

   ctx.choices(items, opts)
     items: [{ content: '🍎' | Node, correct: true|false, say: 'Apfel', label, text: true, value }]
     opts:  { columns, size: 'small'|'large'|'wide', container (Standard: neue .choices in stage),
              nameFirst: true  → Flo zeigt vorher auf jede Kachel und nennt das Wort (item.say),
              sayButton: true  → kleiner 🔊-Knopf auf jeder Kachel,
              hintAfter: 2     → Hilfe-Leiter (s. o.): Denkanstoß nach so vielen Fehlern, danach vormachen,
              shuffle: true, praise, correctSay, wrongSay, hintSay, explain(wrong, right), modelSay(right), ease,
              onWrong: async (item, tile, wrongCount) => {…}  – nach dem Fehler-Feedback, Eingabe solange gesperrt,
              onCorrect(item, tile) }
   ========================================================================== */
(function () {
  'use strict';
  const LT = window.LT;
  const U = LT.util;
  const el = U.el;

  LT.games = LT.games || {};
  LT.gameOrder = LT.gameOrder || [];

  LT.registerGame = function (def) {
    if (!def || !def.id) throw new Error('registerGame: id fehlt');
    def.levels = def.levels || 1;
    def.type = def.type || 'tasks';
    def.rounds = def.rounds || 5;
    // Art des Spiels (Spielanteil in Klasse 4): freies Malen ist Kreatives, alles andere Lernen, solange das Spiel nichts anderes sagt
    if (def.kind !== 'spiel' && def.kind !== 'kreativ' && def.kind !== 'lern') def.kind = def.type === 'free' ? 'kreativ' : 'lern';
    if (LT.games[def.id]) console.warn('Spiel doppelt registriert:', def.id);
    // Klasse-4-Bereiche (LT.areaDefs) werden erst mit ihrem ersten Spiel angemeldet: eine Insel ohne Spiel gibt es nicht
    if (def.area && !LT.areaById(def.area) && LT.areaDefs && LT.areaDefs[def.area]) LT.areas.push(LT.areaDefs[def.area]);
    LT.games[def.id] = def;
    LT.gameOrder.push(def.id);
    return def;
  };

  const E = { current: null };
  const STRETCH_SAY = [
    'Das klappt richtig gut! Jetzt kommt eine Knobel-Aufgabe.',
    'Super! Traust du dich an eine kniffligere Aufgabe?',
    'Du bist ja schon richtig fit! Hier ist eine Knobel-Aufgabe für dich.',
  ];
  E.STRETCH_SAY = STRETCH_SAY;
  /** Sätze beim Vormachen der ersten Aufgabe (Reihenfolge: Ansage, Rückmeldung, Übergabe). */
  const DEMO_SAY = ['Schau, ich zeige es dir einmal.', 'So geht das!', 'Jetzt du!'];
  E.DEMO_SAY = DEMO_SAY;
  /**
   * Spiele ohne Vormachen: freie/einmalige Spiele (Malen, Memory, Filme, Forscherwelt) sind
   * ohnehin ausgeschlossen (nur type 'tasks'). Hier zusätzlich Spiele mit Zeichnen/Nachspuren
   * oder solche, die ihre richtige Antwort nur im Testmodus markieren.
   */
  const NO_DEMO = ['ausmalen', 'memory']; // nachspuren/punkte-verbinden: def.noDemo im Spiel
  E.NO_DEMO = NO_DEMO;
  /* ---------------- Ruhige Übungen (def.ruhig, siehe Kopf) ---------------- */
  /** Während einer ruhigen Aufgabe steht alles Nebenbei still: Körperklasse (css/fokus.css) und 3D-Welt/3D-Flo (LT.w3d liest dieselbe Klasse). */
  function ruhe(on) {
    document.body.classList.toggle('in-ruhe', !!on);
    try { if (LT.w3d && LT.w3d.ruhe) LT.w3d.ruhe(!!on); } catch (e) { console.error(e); }
  }
  /** Aufgaben einer Runde auf dieser Stufe. */
  const rundenZahl = (def, level) => (typeof def.roundsFor === 'function' && Math.round(def.roundsFor(level))) || def.rounds;
  E.rundenZahl = rundenZahl;
  /** … und wenn die Zeit für heute nicht mehr für alle reicht (def.dauer): still weniger. */
  function kurz(def, level) {
    const n = rundenZahl(def, level);
    return def.ruhig && LT.app && LT.app.kurzeRunde ? LT.app.kurzeRunde(def, level, n) : n;
  }
  /** Stufe für einen Start ohne Vorgabe: gespeicherte Stufe; beim ersten Mal def.startLevel(), nie über def.levelCap(). */
  function startStufe(def) {
    const rec = LT.progress.game(def.id);
    if (typeof def.startLevel === 'function' && !rec.rounds && !rec.tasks) {
      const l = U.clamp(Math.round(def.startLevel()) || 1, 1, def.levels);
      if (l > (rec.level || 1)) { rec.level = l; rec.maxLevelReached = Math.max(rec.maxLevelReached || 1, l); }
    }
    const cap = typeof def.levelCap === 'function' ? Number(def.levelCap()) || def.levels : def.levels;
    return U.clamp(Math.min(rec.level || 1, cap), 1, def.levels);
  }
  E.startStufe = startStufe;
  /** Punkte oben und im Dialog „Weitermachen?“: einer je Aufgabe, bei langen Runden (def.punkte) einer für mehrere. */
  const punkteZahl = (def, total) => (def.punkte ? Math.min(total, def.punkte) : total);
  E.punkteZahl = punkteZahl;
  const punktVon = (def, total, i) => Math.floor((i * punkteZahl(def, total)) / total);
  /** Sekunden, die diese Runde wirklich zu sehen war (App im Hintergrund oder Bildschirm aus zählt nicht). */
  const sichtbar = (s) => Math.round((s.uhr.sum + (s.uhr.seit ? Date.now() - s.uhr.seit : 0)) / 1000);
  const wert = (r) => (r.quote == null ? (r.firstTry ? 1 : 0) : r.quote); // Wert einer Aufgabe in der Runde, 0..1
  /** Dauer und Beobachtung auch zwischen zwei Aufgaben ins Journal: Wird die App hart beendet, fehlt der Elternkarte sonst eine lange erste Etappe. */
  const sichereDauer = (s) => { if (s.def.ruhig && s.laeuft && !s.finished && !s.aborted) LT.progress.rundeDauer(s.id, { sek: sichtbar(s), fk: s.fk }); };
  /** Zwischenstand sichern (def.weitermachen): nach jeder Aufgabe und bei ctx.merke; daten = Angefangenes in der laufenden Aufgabe. */
  function sichereStand(s, daten) {
    sichereDauer(s);
    if (!s.def.weitermachen || !s.laeuft || s.opts.messung || (!s.results.length && daten === undefined)) return;
    LT.fokus.zwischenstand.speichern(s.id, { a: s.anfang, lv: s.level, n: s.total, i: s.results.length, q: s.results.map(wert), w: s.results.map((r) => r.wrong), fk: s.fk, vs: s.vs, sg: s.vorher + sichtbar(s), pa: JSON.stringify(s.params), runde: s.data, daten });
  }
  /** Passt ein gemerkter Stand zu diesem Start (gleiche Stufe und Station; das Spiel darf mit def.standOk ablehnen)? Seine Länge bringt er selbst mit:
      Sie kann von der jetzigen abweichen (Gerät gedreht, Restzeit). */
  function passenderStand(s) {
    if (!s.def.weitermachen || s.weiter || s.opts.messung) return null;
    const st = LT.fokus.zwischenstand.lesen(s.id);
    if (!st) return null;
    const lvOk = s.opts.level ? st.lv === s.level : st.lv >= 1 && st.lv <= s.def.levels;
    let ok = lvOk && st.n >= 1 && st.i >= 0 && st.i < st.n && st.pa === JSON.stringify(s.params);
    if (ok && typeof s.def.standOk === 'function') { try { ok = !!s.def.standOk(st); } catch (e) { console.error(e); ok = false; } }
    return ok ? st : null;
  }

  E.testDemo = false; // Testmodus: Vormachen nur, wenn ein Test es gezielt einschaltet

  function stopCurrent() {
    const s = E.current;
    if (!s) return;
    // Runde nicht zu Ende gespielt (Zurück, anderes Spiel, Weltkarte): ab 3 Aufgaben als Teilrunde anrechnen (Sterne, nie Stufe/Station)
    if (s.def && s.def.ruhig) {
      if (s.laeuft && !s.finished && !s.aborted) {
        for (const fn of s.vorEnde.splice(0)) { try { fn(); } catch (e) { console.error(e); } } // das Spiel legt Angefangenes ab (ctx.merke), erst danach wird angerechnet
        try { LT.progress.abortRound(s.id, { sek: sichtbar(s), fk: s.fk, zeit: !!s.zeitEnde }); } catch (e) { console.error(e); }
      }
    } else if (!s.finished && !s.aborted && s.def && s.def.type === 'tasks') { try { LT.progress.abortRound(s.id); } catch (e) { console.error(e); } }
    s.aborted = true;
    for (const fn of s.cleanups.splice(0)) {
      try { fn(); } catch (e) { console.error(e); }
    }
    LT.speech.stop();
    E.current = null;
    if (LT.test) LT.test.solver = null;
  }
  E.stop = stopCurrent;
  /** Das Zeitlimit beendet das laufende Spiel: ein Abbruch, der dem Kind nicht als Abbruch zählt (danach folgt E.stop über den Hinweis-Bildschirm). */
  E.zeitEnde = () => { if (E.current) E.current.zeitEnde = true; };

  /**
   * Spiel starten.
   * opts: { level (erzwingen), params (Reise-Station → ctx.params), from ('reise' | 'home' | 'area'),
   *         startFlow (−1: Runde startet leichter, z. B. zweiter Versuch einer Reise-Station),
   *         floor (Untergrenze für ctx.taskLevel, z. B. Stationsstufe: leichter heißt dann
   *         „weniger Auswahl auf derselben Stufe“, nicht „Inhalte der Stufe darunter“),
   *         preSay (einmal vor dem Spiel sprechen, z. B. Flos 🌱-Tipp; nicht bei „Nochmal“),
   *         messung: true (ruhige Vergleichsrunde: Stufe bleibt, kein Zwischenstand, Eintrag mit m: 1; level mitgeben),
   *         demo: false (kein Vormachen), onExit(result|null), onAgain, exitLabel }
   * weiter: Zwischenstand, mit dem die Runde fortgesetzt wird (setzt nur der Dialog „Weitermachen?“).
   */
  E.start = function (gameId, opts = {}, weiter = null) {
    if (LT.voice) LT.voice.preloadGame(gameId);
    const def = LT.games[gameId];
    if (!def) {
      LT.ui.toast('Dieses Spiel gibt es noch nicht.');
      return;
    }
    stopCurrent();
    try { if (LT.k4s && !weiter) LT.k4s.onStart(def); } catch (err) { console.error(err); } // Klasse 4: Spielmarke abbuchen (Spiel/Kreativ)
    const demo = demoWanted(def, opts);
    LT.progress.game(gameId); // Datensatz anlegen
    const level = U.clamp(opts.level || (weiter && weiter.lv) || startStufe(def), 1, def.levels);
    const params = opts.params && typeof opts.params === 'object' ? opts.params : {};
    const startFlow = opts.startFlow < 0 && !def.festeStufe ? -1 : 0;
    const floor = U.clamp(Number(opts.floor) || 1, 1, level);
    const session = {
      id: gameId,
      def,
      level,
      params,
      cap: def.festeStufe ? level : flowCap(def, level, params, opts),
      total: def.type === 'tasks' ? (weiter ? weiter.n : kurz(def, level)) : 0, // Aufgaben dieser Runde (überall statt def.rounds)
      aborted: false,
      cleanups: [],
      results: [],
      stats: { correct: 0, wrong: 0 },
      // Anpassung innerhalb der Runde
      flow: startFlow, floor, streakOk: 0, streakBad: 0,
      data: {}, // ctx.round: gemeinsamer Zustand aller Aufgaben dieser Runde
      requeue: [], // [{ key, at }] in dieser Runde falsch gelöste Inhalte
      reviews: 0, usedKeys: [],
      instruction: '',
      startedAt: Date.now(),
      // ruhige Übungen
      weiter, laeuft: false, vorEnde: [], zeitEnde: false,
      anfang: weiter ? weiter.a : Date.now(), // Start der zuerst begonnenen Runde
      vs: weiter ? Number(weiter.vs) || 0 : 0, // Sterne aus früheren Teilrunden derselben Runde (oder einer, die von vorn beginnt)
      vorher: weiter ? Number(weiter.sg) || 0 : 0, // Sekunden aus früheren Stücken derselben Runde
      fk: weiter && weiter.fk ? Object.assign({}, weiter.fk) : {}, // Beobachtung (ctx.beobachte)
      uhr: { sum: 0, seit: document.hidden ? 0 : Date.now() },
      opts,
      demoPlanned: demo,
      demo: null, // während des Vormachens: { ctx, marks, solver }
      demoShown: false, // erste Aufgabe wurde vorgemacht (zählt nicht)
      demoDone: false, // Vormachen ganz vorbei („Jetzt du!“ gesagt)
    };
    E.current = session;
    E.verlassen = false; // true, sobald das Spiel die Runde selbst beendet hat (ohneRunde / eigenesEnde)

    const area = LT.areaById(def.area);
    const total = session.total;
    const dots = el('div.dots', { 'aria-hidden': 'true' });
    for (let i = 0; i < punkteZahl(def, total); i++) dots.appendChild(el('i.dot'));
    const sayOpts = session.sayOpts = def.nurAufnahme ? { nurAufnahme: true } : def.geraeteStimme ? { device: true } : null; // Lese-Treppe: die Anweisung nie mit der Gerätestimme; Klasse 5 bis 7: nur mit ihr (speech.js)
    const nochmal = () => { if (!session.nochmal) return session.instruction; session.nochmal(); return ''; }; // eigenes Wiederholen (ctx.nochmalHoeren) oder der gemerkte Text
    const replayBtn = LT.ui.speakButton(nochmal, { cls: 'replay', sayOpts });
    const { screen } = LT.ui.screen({
      area,
      className: 'game-screen game-' + gameId,
      title: def.title,
      icon: def.icon,
      onBack: () => exit(session, null),
      backIcon: '⬅️',
      right: [total ? dots : null, replayBtn],
      place: { kind: 'game', id: def.area }, // 3D: Insel des Spiels als ruhiger Hintergrund
    });
    const stage = el('div.stage');
    screen.appendChild(stage);
    session.stage = stage;
    session.dots = dots;
    LT.ui.setMascot({ big: false, hidden: false });
    if (def.ruhig) {
      ruhe(true);
      const uhr = () => { const u = session.uhr; if (document.hidden) { if (u.seit) u.sum += Date.now() - u.seit; u.seit = 0; } else if (!u.seit) u.seit = Date.now(); if (document.hidden) sichereDauer(session); };
      document.addEventListener('visibilitychange', uhr);
      session.cleanups.push(() => ruhe(false), () => document.removeEventListener('visibilitychange', uhr));
    }
    LT.ui.onMascotTap = () => { const t = nochmal(); if (t) LT.speech.say(t, sayOpts || undefined); };

    run(session).catch((err) => {
      console.error('Fehler im Spiel', gameId, err);
      if (!session.aborted) {
        LT.ui.toast('Hoppla! Da ist etwas schiefgelaufen.');
        exit(session, null);
      }
    });
    return session;
  };

  /**
   * Obergrenze für ctx.taskLevel (null = keine): Stationsstufe bei params.capLevel,
   * params.letters oder def.noFlowUp (siehe Kopf). Eine Zahl in capLevel ist die Obergrenze.
   */
  function flowCap(def, level, params, opts) {
    let on = false;
    if (params.capLevel || params.letters) on = true;
    const n = def.noFlowUp;
    if (n === true) on = true;
    else if (n === 'reise' && opts.from === 'reise') on = true;
    else if (typeof n === 'function') {
      try { if (n(params, opts)) on = true; } catch (e) { console.error(e); }
    }
    if (!on) return null;
    return typeof params.capLevel === 'number' ? Math.max(level, params.capLevel) : level;
  }
  E.flowCap = flowCap;

  /** Ist Vormachen eingeschaltet (Elternbereich; im Testmodus nur auf Wunsch eines Tests)? */
  E.demoEnabled = function () {
    const s = LT.progress.settings();
    if (s.demoFirst === false) return false;
    return !LT.config.test || !!E.testDemo;
  };
  /** Kann Flo bei diesem Spiel die erste Aufgabe vormachen? (ohne Blick auf den Lernstand) */
  E.canDemo = (def) => !!def && def.type === 'tasks' && !def.noDemo && def.area !== 'kino' && !/^film-/.test(def.id) && !NO_DEMO.includes(def.id);
  /** Erster Kontakt: Spiel noch nie (auch nicht teilweise) gespielt, Vormachen eingeschaltet. */
  function demoWanted(def, opts) {
    if (!E.canDemo(def) || opts.demo === false || !E.demoEnabled()) return false;
    const rec = LT.progress.profile.games[def.id];
    return !rec || (!rec.rounds && !rec.tasks);
  }
  E.demoWanted = demoWanted;

  function exit(session, result) {
    if (E.current !== session) return;
    stopCurrent();
    E.verlassen = true;
    const cb = session.opts.onExit;
    if (cb) cb(result);
    else if (LT.app) LT.app.showArea(session.def.area);
  }

  function makeCtx(session, index, total) {
    const def = session.def;
    let wrongCount = 0;
    let correctCount = 0;
    let quote = null; // ctx.setQuote
    const tracked = new Map(); // key → true/false/null (null = am Ende nach „auf Anhieb“)
    const stage = session.stage;
    session.nochmal = null;
    U.clear(stage);
    stage.className = 'stage';
    stage.removeAttribute('style');

    const guard = (p) => p; // Platzhalter für spätere Erweiterungen
    const ctx = {
      def,
      afterDemo: false, // erste echte Aufgabe nach einem gezeigten Vormachen (siehe runDemo)
      id: def.id,
      level: session.level,
      maxLevel: def.levels,
      flow: session.flow,
      params: session.params,
      capped: session.cap != null,
      taskLevel: U.clamp(Math.max(session.floor || 1, Math.min(session.level + session.flow, session.cap == null ? Infinity : session.cap)), 1, def.levels),
      get stretch() { return session.flow > 0 && ctx.taskLevel > session.level; },
      isReview: false,
      modelShown: false,
      _tracked: tracked,
      get helpStep() {
        const h = (ctx._hintAfter == null ? 2 : ctx._hintAfter);
        return wrongCount <= 0 ? 0 : wrongCount < h ? 1 : wrongCount === h ? 2 : 3;
      },
      index,
      total,
      stage,
      el,
      util: U,
      ui: LT.ui,
      sfx: LT.sfx,
      lex: LT.lexikon,
      get name() { return LT.progress.name(); },
      get active() { return !session.aborted && E.current === session; },
      get wrongCount() { return wrongCount; },
      get round() { return session.data; },
      get correctCount() { return correctCount; },
      /** Teilweise gelöste Aufgabe: 0..1 (z. B. gefunden/gesamt). Gilt statt „auf Anhieb“ in der ganzen Wertung; der letzte Aufruf zählt. */
      setQuote(q) { const v = Number(q); quote = q == null || !isFinite(v) ? null : U.clamp(v, 0, 1); },
      get quote() { return quote; },
      /** Beobachtung für die Elternkarte: { gefunden, gesamt, fehltipps, nachFertig } werden über die Runde summiert, { menge } = Dinge je Aufgabe (letzter Wert). */
      beobachte(o) {
        if (session.demo && session.demo.ctx === ctx) return; // Vormachen zählt nicht
        ['gefunden', 'gesamt', 'fehltipps', 'nachFertig'].forEach((k) => { if (Number(o && o[k]) > 0) session.fk[k] = (session.fk[k] || 0) + Number(o[k]); });
        if (o && Number(o.menge) > 0) session.fk.menge = Number(o.menge);
        if (o && o.fehltipps != null) ctx._fehltipps = true;
      },
      /** Zwischenstand MITTEN in der Aufgabe (def.weitermachen): reine JSON-Daten, kommen nach „Weitermachen“ als ctx.stand zurück. */
      merke(daten) { if (!session.aborted && !(session.demo && session.demo.ctx === ctx)) sichereStand(session, daten); },
      /** Gemerktes dieser Aufgabe nach „Weitermachen“, sonst null. */
      stand: session.weiter && session.weiter.i === index && session.weiter.daten !== undefined ? session.weiter.daten : null,
      /** Läuft, kurz bevor die Runde abgebrochen wird (Zurück, Zeitlimit): letzte Gelegenheit für ctx.merke. Gilt nur für diese Aufgabe. */
      vorEnde(fn) { session.vorEnde.push(fn); },
      // Wartet; wird das Spiel verlassen, löst die Wartezeit nie mehr auf (nachfolgender Code läuft nicht weiter)
      // session.sleeping: Aufgabe führt gerade stumm etwas vor (Melodie, Merkzeit, Blitz) –
      // das Vormachen wartet dann noch, statt aufzugeben
      sleep: (ms) => new Promise((res) => {
        if (session.aborted) return;
        session.sleeping = (session.sleeping || 0) + 1;
        const t = setTimeout(() => { session.sleeping--; res(); }, Math.max(0, ms * LT.config.speed));
        session.cleanups.push(() => clearTimeout(t));
      }),
      say(text, opts) {
        if (session.aborted) return Promise.resolve();
        const d = session.demo;
        if (d && d.ctx === ctx && !session.scene) {
          // Vormachen: Während Flo prüft, ob es etwas vorzumachen gibt, bzw. ansagt, wartet die
          // Aufgabe mit dem Sprechen (sonst würde ein Satz den anderen abschneiden)
          const e = { text, instr: ctx._instructing === text, done: false };
          if (d.gate) {
            d.pending.push(e);
            return d.gate.then(() => {
              const k = d.pending.indexOf(e);
              if (k >= 0) d.pending.splice(k, 1);
              return session.aborted ? undefined : demoSpeak(d, e, opts);
            });
          }
          return demoSpeak(d, e, opts);
        }
        // erste echte Aufgabe nach dem Vormachen: Einführung nicht gleich noch einmal
        if (ctx.afterDemo && typeof text === 'string' && session.demoRepeat && session.demoRepeat.has(text)) {
          session.demoRepeat.delete(text);
          return Promise.resolve();
        }
        return guard(LT.speech.say(text, opts));
      },
      /**
       * Einführungsszene (LT.vocab.introduce): läuft vor der Aufgabe. Das Vormachen wartet, bis sie
       * vorbei ist, Tippen darin zählt nicht als „Kind war schneller“, und ctx.say spricht direkt.
       */
      async scene(fn) {
        session.scene = (session.scene || 0) + 1;
        try { return await fn(); } finally { session.scene--; }
      },
      /** true in der ersten echten Aufgabe nach dem Vormachen: Die Einführung kam schon. */
      get introDone() { return !!ctx.afterDemo; },
      /** Einführung der Runde: nur in der ersten Aufgabe und nicht noch einmal nach dem Vormachen. */
      introOnce(text, opts) {
        if (ctx.index !== 0 || ctx.introDone || !text) return Promise.resolve();
        return ctx.say(text, opts);
      },
      setInstruction(text) { session.instruction = text; },
      nochmalHoeren(fn) { session.nochmal = typeof fn === 'function' ? fn : null; },
      instruct(text, opts) {
        session.instruction = text;
        ctx._instructing = text; // Vormachen: Frage der Aufgabe (nicht Einführung), siehe runDemo
        const p = ctx.say(text, opts);
        ctx._instructing = null;
        return p;
      },
      async correct(node, o = {}) {
        if (session.aborted) return;
        const demo = !!(session.demo && session.demo.ctx === ctx && session.demo.active);
        correctCount++;
        session.stats.correct++;
        if (def.ruhig) { // nur eine kleine Bestätigung am Ding selbst; gesprochen wird nur, was das Spiel ausdrücklich mitgibt
          if (node && node.classList) node.classList.add(node.classList.contains('tile') ? 'is-correct' : 'ist-gefunden');
          if (o.say) await ctx.say(o.say);
          await U.sleep(o.pause == null ? 250 : o.pause);
          return;
        }
        LT.sfx.play('correct');
        LT.ui.cheer();
        if (node && node.classList) {
          if (node.classList.contains('tile')) node.classList.add('is-correct');
          else LT.ui.animate(node, 'joy');
          if (!demo) LT.ui.flyStar(node); // beim Vormachen gibt es keinen Stern
        }
        // Vormachen: kein Lob für Flo selbst – „So geht das!“ kommt am Ende der Aufgabe
        const text = demo ? '' : o.say || (o.praise === false ? '' : LT.ui.praise());
        if (text) await ctx.say(text);
        else await U.sleep(500);
        await U.sleep(o.pause == null ? 250 : o.pause);
      },
      async wrong(node, o = {}) {
        if (session.aborted) return wrongCount;
        wrongCount++;
        session.stats.wrong++;
        if (def.ruhig) { // kein Ton, kein Wackeln. Ein Kind, das nicht liest, hört sofort, was zu tun ist (say oder die Anweisung noch einmal)
          if (node && node.classList) {
            if (!o.keep && node.classList.contains('tile')) node.classList.add('is-wrong');
            else LT.ui.animate(node, 'ist-daneben');
          }
          const t = o.say === undefined ? (LT.progress.stageRank() < 2 ? session.instruction : '') : o.say;
          if (t) await ctx.say(t, o.say === undefined && session.sayOpts ? session.sayOpts : undefined);
          return wrongCount;
        }
        LT.sfx.play('wrong');
        LT.ui.think();
        if (node && node.classList) {
          if (!o.keep && node.classList.contains('tile')) node.classList.add('is-wrong');
          else LT.ui.animate(node, 'shake');
        }
        const text = o.say === undefined ? LT.ui.encourage() : o.say;
        if (text) await ctx.say(text);
        return wrongCount;
      },
      hint(node) {
        if (!node || !node.classList) return;
        node.classList.add(node.classList.contains('tile') ? 'is-hint' : 'hint-glow');
      },
      unhint(node) {
        if (node && node.classList) node.classList.remove('is-hint', 'hint-glow');
      },
      onCleanup(fn) { session.cleanups.push(fn); },
      timeout(fn, ms) {
        const t = setTimeout(() => { if (!session.aborted) fn(); }, ms * LT.config.speed);
        session.cleanups.push(() => clearTimeout(t));
        return t;
      },
      interval(fn, ms) {
        const t = setInterval(() => { if (!session.aborted) fn(); }, ms * LT.config.speed);
        session.cleanups.push(() => clearInterval(t));
        return t;
      },
      listen(target, ev, fn, o) {
        target.addEventListener(ev, fn, o);
        session.cleanups.push(() => target.removeEventListener(ev, fn, o));
      },
      testSolve(fn) {
        if (session.demo && session.demo.ctx === ctx) session.demo.solver = fn;
        if (LT.test) LT.test.solver = fn;
      },
      markTest(node, on = true, o) {
        if (!node) return;
        if (session.demo && session.demo.ctx === ctx) {
          if (on) {
            session.demo.marks.add(node);
            if (o && o.to) session.demo.dropTo.set(node, o.to);
          } else session.demo.marks.delete(node);
        }
        if (!LT.config.test) return;
        if (on) node.setAttribute('data-test-correct', '1');
        else node.removeAttribute('data-test-correct');
      },
      /** Vormachen: Spiel führt Flos Schritt selbst aus (z. B. Ziehen), siehe Kopfkommentar. */
      demoStep(fn) {
        if (session.demo && session.demo.ctx === ctx) session.demo.step = typeof fn === 'function' ? fn : null;
      },
      /** Vormachen: genug gezeigt – nach dem laufenden Schritt sagt Flo „Jetzt du!“ (lange Aufgaben). */
      demoEnough() {
        if (session.demo && session.demo.ctx === ctx) session.demo.enough = true;
      },
      choices(items, opts) { return choices(ctx, session, items, opts || {}); },
      track(key, ok) {
        if (key == null) return;
        key = String(key);
        if (ok === undefined) { if (!tracked.has(key)) tracked.set(key, null); }
        else tracked.set(key, !!ok);
        if (def.type !== 'tasks' && ok !== undefined) {
          LT.progress.itemResult(def.id, key, !!ok);
          tracked.delete(key);
        }
      },
      item(pool, keyFn = (x) => x, o = {}) {
        const list = Array.from(pool || []);
        if (!list.length) return undefined;
        const kf = (x) => String(keyFn(x));
        const byKey = new Map(list.map((x) => [kf(x), x]));
        const last = session.usedKeys[session.usedKeys.length - 1];
        let pick = null;
        // 1. in dieser Runde falsch gelöst → jetzt nochmal (Zwillingsaufgabe)
        const rq = session.requeue.findIndex((r) => r.at <= index && byKey.has(r.key));
        if (rq >= 0) { pick = session.requeue[rq].key; session.requeue.splice(rq, 1); ctx.isReview = true; }
        // 2. Aufwärmen mit etwas Bekanntem (erste Aufgabe, nur wenn genug Auswahl)
        if (!pick && index === 0 && list.length >= 4 && def.type === 'tasks') {
          const known = LT.progress.knownItems(def.id).filter((k) => byKey.has(k));
          if (known.length) pick = U.pick(known);
        }
        // 3. fällige Wiederholungen früherer Tage
        if (!pick && index > 0 && session.reviews < 2 && list.length >= 2) {
          const due = LT.progress.dueItems(def.id).filter((k) => byKey.has(k) && !session.usedKeys.includes(k) && k !== last);
          if (due.length) { pick = due[0]; session.reviews++; ctx.isReview = true; }
        }
        let value;
        if (pick) value = byKey.get(pick);
        else {
          const avoid = o.avoid == null ? 3 : o.avoid;
          // bei nur zwei Inhalten nicht streng abwechseln (sonst vorhersagbar)
          let pool2 = list.length > 2 ? list.filter((x) => kf(x) !== last) : list;
          const unseen = pool2.filter((x) => !session.usedKeys.includes(kf(x)));
          if (unseen.length) pool2 = unseen; // in einer Runde möglichst Abwechslung
          value = U.pickFresh(o.fresh || 'item-' + def.id, pool2, avoid, kf);
        }
        const key = kf(value);
        session.usedKeys.push(key);
        ctx.track(key);
        return value;
      },
    };
    return ctx;
  }

  /* ------------------------------------------------------------------
     Standard-Auswahl: Kacheln mit genau einer (oder mehreren) richtigen Antwort(en)
     ------------------------------------------------------------------ */
  function choices(ctx, session, items, opts) {
    return new Promise((resolve) => {
      let src = items.slice();
      // leichter machen (Anpassung innerhalb der Runde): eine falsche Kachel weniger
      if (ctx.flow < 0 && opts.ease !== false && src.length >= 4 && src.filter((x) => !x.correct).length >= 2) {
        const wrongs = src.filter((x) => !x.correct);
        const drop = wrongs[Math.floor(Math.random() * wrongs.length)];
        src = src.filter((x) => x !== drop);
      }
      const list = opts.shuffle === false ? src : U.shuffle(src);
      const box = opts.container || el('div.choices');
      if (opts.className) box.classList.add(...opts.className.split(' '));
      if (opts.columns) {
        box.style.display = 'grid';
        box.style.gridTemplateColumns = `repeat(${opts.columns}, auto)`;
        box.style.justifyContent = 'center';
      }
      if (!opts.container) ctx.stage.appendChild(box);
      const hintAfter = opts.hintAfter == null ? 2 : opts.hintAfter;
      ctx._hintAfter = hintAfter;
      const fnOr = (v, ...a) => (typeof v === 'function' ? v(...a) : v);
      let busy = !!opts.nameFirst;
      let finished = false;
      let localWrong = 0; // Fehler nur dieser Auswahl (für hintAfter)
      const tiles = list.map((item) => {
        const t = LT.ui.tile(item.content, {
          size: item.size || opts.size,
          className: item.className,
          say: item.say,
          sayButton: opts.sayButton,
          label: item.label,
          text: item.text,
          fontSize: item.fontSize || opts.fontSize,
          aria: item.aria,
        });
        t._item = item;
        if (item.correct) ctx.markTest(t);
        t.addEventListener('click', async () => {
          if (busy || finished || session.aborted) return;
          if (!item.correct && (t.classList.contains('is-wrong') || t.classList.contains('is-out'))) return; // zählt nicht doppelt
          if (item.correct) {
            finished = true;
            box.classList.add('locked');
            tiles.forEach((x) => ctx.unhint(x));
            if (opts.onCorrect) opts.onCorrect(item, t);
            await ctx.correct(t, { say: typeof opts.correctSay === 'function' ? opts.correctSay(item) : opts.correctSay, praise: opts.praise });
            resolve(item);
          } else {
            busy = true;
            localWrong++;
            const right = tiles.find((x) => x._item.correct);
            const rightItem = right && right._item;
            // Stufe 1: erklären, was am Gewählten nicht passt (oder ermutigen und Frage wiederholen)
            let say = opts.wrongSay !== undefined ? fnOr(opts.wrongSay, item) : undefined;
            if (opts.explain) {
              try { say = fnOr(opts.explain, item, rightItem) || say; } catch (e) { console.error(e); }
            }
            const n = await ctx.wrong(t, { say });
            if (localWrong === 1 && !ctx.def.ruhig && !opts.explain && opts.wrongSay === undefined && session.instruction && session.instruction.length <= 90 && !session.aborted) {
              await ctx.say(session.instruction);
            }
            if (opts.onWrong) {
              try { await opts.onWrong(item, t, n); } catch (e) { console.error(e); }
            }
            const stillOpen = tiles.filter((x) => !x.classList.contains('is-wrong') && !x.classList.contains('is-out'));
            if (right && !session.aborted && stillOpen.length === 1 && localWrong < hintAfter) {
              // nur noch die richtige Kachel übrig (z. B. bei zwei Kacheln): sanft darauf zeigen
              ctx.hint(right);
            } else if (right && !session.aborted) {
              if (localWrong === hintAfter) {
                // Stufe 2: Denkanstoß + eine falsche Kachel verschwindet
                const open = tiles.filter((x) => !x._item.correct && !x.classList.contains('is-wrong') && !x.classList.contains('is-out'));
                const active = tiles.filter((x) => !x.classList.contains('is-wrong') && !x.classList.contains('is-out'));
                const hs = opts.hintSay ? fnOr(opts.hintSay, rightItem) : '';
                if (open.length && active.length > 2) {
                  const out = U.pick(open);
                  out.classList.add('is-out');
                  out.setAttribute('aria-disabled', 'true');
                }
                if (hs) await ctx.say(hs);
                else if (!(open.length && active.length > 2)) { ctx.hint(right); ctx.modelShown = true; }
              } else if (localWrong > hintAfter && !ctx.modelShown) {
                // Stufe 3: vormachen – danach kommt der Inhalt in der Runde noch einmal
                ctx.modelShown = true;
                ctx.hint(right);
                const ms = opts.modelSay ? fnOr(opts.modelSay, rightItem) : (rightItem.say ? `Schau, hier: ${rightItem.say}. Tipp es an!` : 'Schau, das hier ist richtig. Tipp es an!');
                if (ms) await ctx.say(ms);
              } else if (localWrong > hintAfter) ctx.hint(right);
            }
            busy = false;
          }
        });
        box.appendChild(t);
        return t;
      });
      // Bilder benennen (wie im Kindergarten: „Das ist ein …“) bevor geantwortet wird
      if (opts.nameFirst) {
        (async () => {
          for (const t of tiles) {
            if (session.aborted) return;
            if (!t._item.say) continue;
            t.classList.add('speaking');
            await ctx.say(t._item.say, { interrupt: true });
            t.classList.remove('speaking');
            await U.sleep(120);
          }
          busy = false;
        })();
      }
      box._tiles = tiles;
    });
  }

  /* ------------------------------------------------------------------
     Rundenablauf
     ------------------------------------------------------------------ */
  async function run(session) {
    const def = session.def;
    if (def.intro) {
      session.instruction = def.intro;
    }
    if (session.opts.preSay) {
      const pre = session.opts.preSay;
      delete session.opts.preSay; // „Nochmal“ startet mit denselben opts – Tipp nur einmal
      await LT.speech.say(pre);
      if (session.aborted) return;
    }
    let score = null;
    if (def.type === 'tasks') {
      const total = session.total;
      const stand = passenderStand(session);
      if (stand) {
        const f = LT.fokus.frage(def, stand);
        session.cleanups.push(f.zu);
        const w = await f.wahl;
        if (session.aborted) return;
        if (w === 'weiter') { E.start(def.id, session.opts, stand); return; }
        session.vs = Number(stand.vs) || 0; // „Von vorn“: schon vergebene Sterne gibt es nicht noch einmal
        // Der alte Stand bleibt, bis in der neuen Runde etwas geschafft ist: ein Fehlgriff auf 🔁 kostet nichts
      }
      if (session.weiter) {
        (session.weiter.q || []).forEach((q, k) => session.results.push({ firstTry: q >= 0.8, wrong: (session.weiter.w || [])[k] || 0, quote: q }));
        if (session.weiter.runde && typeof session.weiter.runde === 'object') session.data = session.weiter.runde;
        session.results.forEach((r, k) => markDot(session, k));
      }
      const erste = session.results.length;
      beginne(session); // Runden-Journal (S4)
      // Erster Kontakt: Flo macht die erste Aufgabe vor (zählt nicht)
      let carry = null;
      if (session.demoPlanned) {
        carry = await runDemo(session, total);
        if (session.aborted) return;
      }
      for (let i = erste; i < total; i++) {
        if (session.aborted) return;
        updateDots(session, i);
        let ctx, taskDone, discard = false;
        if (i === 0 && carry) {
          // Vormachen kam nicht weiter: dieselbe Aufgabe löst das Kind selbst (zählt normal,
          // außer Flo hatte sie schon teilweise vorgemacht → zählt nicht, siehe runDemo)
          ctx = carry.ctx;
          taskDone = carry.promise;
          discard = !!carry.discard;
          carry = null;
        } else {
          ctx = makeCtx(session, i, total);
          if (i === 0 && session.demoShown) ctx.afterDemo = true;
          if (i === erste && def.intro && !session.demoShown) await ctx.say(def.intro);
          if (session.raised && ctx.stretch) {
            session.raised = false;
            await ctx.say(U.pickFresh('stretch-say', STRETCH_SAY, 1));
          }
          if (ctx.stretch && session.dots && session.dots.children[i]) session.dots.children[i].classList.add('stretch');
          if (session.aborted) return;
          taskDone = def.task(ctx);
        }
        await taskDone;
        if (session.aborted) return;
        if (discard) {
          // teilweise vorgemachte Aufgabe: keine Wertung, keine Inhalte, keine Anpassung
          session.stats = { correct: 0, wrong: 0 };
          session.fk = {};
          session.vorEnde = [];
          session.streakOk = 0;
          session.streakBad = 0;
          session.requeue = [];
          if (LT.test) LT.test.solver = null;
          await U.sleep(300);
          i--;
          continue;
        }
        const quote = ctx.quote;
        const firstTry = quote == null ? ctx.wrongCount === 0 : quote >= 0.8;
        session.vorEnde = [];
        if (def.ruhig && !ctx._fehltipps && ctx.wrongCount) ctx.beobachte({ fehltipps: ctx.wrongCount });
        // Inhalte + Aufgabe + Journal: EIN sofortiger Schreibvorgang nach jeder Aufgabe
        LT.progress.batch(() => {
          afterTask(session, ctx, i, total, firstTry);
          session.results.push({ firstTry, wrong: ctx.wrongCount, quote });
          LT.progress.recordTask(def.id, { firstTry, wrong: ctx.wrongCount, quote, sek: def.ruhig ? sichtbar(session) : 0, fk: session.fk });
        });
        if (i < total - 1) sichereStand(session);
        if (LT.test) LT.test.solver = null;
        markDot(session, i);
        await U.sleep(300);
      }
      score = session.results.reduce((s, r) => s + wert(r), 0) / total;
      if (def.ruhig) score = Math.round(score * 1e6) / 1e6; // Summe von Anteilen: 0,8 soll 0,8 sein
    } else {
      const ctx = makeCtx(session, 0, 1);
      if (def.ruhig) beginne(session);
      if (def.intro) await ctx.say(def.intro);
      if (session.aborted) return;
      const res = (await def.play(ctx)) || {};
      if (session.aborted) return;
      if (res.ohneRunde) { session.finished = true; if (def.ruhig) LT.progress.dropRound(def.id); exit(session, null); return; }
      for (const [k, ok] of ctx._tracked) LT.progress.itemResult(def.id, k, ok == null ? ctx.wrongCount === 0 : ok);
      if (LT.test) LT.test.solver = null;
      if (res.eigenesEnde) session.eigenesEnde = true;
      if (def.type === 'free') score = null;
      else if (typeof res.score === 'number') score = U.clamp(res.score, 0, 1);
      else {
        const { correct, wrong } = session.stats;
        score = correct + wrong ? correct / (correct + wrong) : 1;
      }
    }
    if (session.aborted) return;
    const seconds = (Date.now() - session.startedAt) / 1000;
    session.finished = true;
    // Vergleichsrunde oder nur eine Handvoll Aufgaben (kurze Restzeit): die Stufe bleibt
    const fest = session.opts.messung || (def.ruhig && session.total > 0 && session.total < rundenZahl(def, session.level) / 2);
    const result = LT.progress.finishRound(def.id, { level: def.ruhig ? session.level : undefined, score, adaptive: def.type !== 'free' && !fest, seconds, beob: def.ruhig ? { sek: sichtbar(session), fk: session.fk } : undefined });
    if (def.weitermachen) LT.fokus.zwischenstand.verwerfen(def.id);
    if (def.ruhig) { ruhe(false); result.ruhig = true; result.sek = session.vorher + sichtbar(session); if (fest) result.stufeBleibt = true; }
    result.total = session.total;
    result.score = score;
    result.gameId = def.id;
    LT.ui.bumpStars();
    try { if (LT.k4s) LT.k4s.onRound(def, result); } catch (err) { console.error(err); } // Klasse 4: Karten, Abzeichen, Missionen, Rekorde
    if (LT.app && LT.app.onRoundFinished) LT.app.onRoundFinished(def.id, result);
    if (session.eigenesEnde) { exit(session, result); return; }
    await showRoundEnd(session, result);
  }

  /** Runden-Journal öffnen; ruhige Übungen geben Startzeit, frühere Aufgaben und Beobachtung einer fortgesetzten Runde mit. */
  function beginne(session) {
    const ruhig = session.def.ruhig ? { a: session.anfang, vs: session.vs, r: session.results.map(wert), fk: Object.assign({}, session.fk) } : undefined;
    if (ruhig && session.opts.messung) ruhig.m = 1;
    LT.progress.beginRound(session.id, { level: session.level, total: session.total || 1, ruhig });
    session.laeuft = true;
  }

  /* ------------------------------------------------------------------
     Vormachen (Modelling) beim ersten Kontakt
     ------------------------------------------------------------------ */
  const reducedMotion = () => { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
  const visible = (n) => n && n.isConnected && n.getClientRects().length > 0 && !n.disabled
    && !n.closest('[aria-disabled="true"], .is-out, .is-wrong, .is-correct, .locked');

  /** Fingerposition unter einem Element (fixiert, im sichtbaren Bereich). */
  function fingerPos(node) {
    const r = node.getBoundingClientRect();
    const vw = window.innerWidth || 800, vh = window.innerHeight || 600;
    return {
      x: U.clamp(r.left + r.width / 2, 24, vw - 24),
      y: U.clamp(r.bottom - Math.min(18, r.height / 4), 8, vh - 64),
    };
  }
  /** Finger unter das Ziel setzen. */
  function demoFinger(node) {
    const f = el('div.demo-finger', { 'aria-hidden': 'true' }, U.emoji('👆'));
    const p = fingerPos(node);
    f.style.left = p.x + 'px';
    f.style.top = p.y + 'px';
    document.body.appendChild(f);
    return f;
  }
  /** Ein Antippen wie mit dem Finger (pointerdown/-up, click). */
  function fireTap(node) {
    const o = { bubbles: true, cancelable: true, composed: true };
    try {
      node.dispatchEvent(new PointerEvent('pointerdown', o));
      node.dispatchEvent(new PointerEvent('pointerup', o));
    } catch (e) { /* ältere Browser ohne PointerEvent */ }
    node.dispatchEvent(new MouseEvent('click', o));
  }

  /**
   * Flo zeigt auf node und „tippt“ es an. Mit Ablageziel (markTest(node, true, { to })) wandert
   * der Finger danach zum Ziel. Hat das Spiel ctx.demoStep(fn) registriert, führt fn(node, to)
   * den Schritt aus (z. B. Ziehen); sonst Antippen von node und – falls es ein Ziel gibt –
   * danach Antippen des Ziels („antippen, dann ablegen“).
   * Rückgabe: true, wenn sich im Spielfeld etwas verändert hat (DOM-Änderung in der Bühne
   * während/kurz nach dem Schritt) – sonst false (z. B. Spiel war noch beschäftigt).
   */
  async function demoTap(session, node) {
    const demo = session.demo;
    const to = demo && demo.dropTo.get(node);
    node.classList.add('demo-target');
    const f = demoFinger(node);
    const off = () => { node.classList.remove('demo-target'); f.remove(); };
    session.cleanups.push(off);
    await U.sleep(reducedMotion() ? 1100 : 1400);
    if (session.aborted || session.demo !== demo) { off(); return false; }
    f.classList.add('is-press');
    await U.sleep(220);
    let changed = false;
    const root = session.stage || document.body;
    const mo = typeof MutationObserver === 'function' ? new MutationObserver((ms) => { if (ms.length) changed = true; }) : null;
    const target = to && to.isConnected ? to : null;
    if (!session.aborted && session.demo === demo && node.isConnected) {
      if (mo) mo.observe(root, { subtree: true, childList: true, attributes: true, characterData: true });
      else changed = true;
      if (target) {
        // Ziehen zeigen: Finger wandert zum Ablageziel
        target.classList.add('demo-target');
        const p = fingerPos(target);
        f.classList.remove('is-press');
        f.classList.add('is-drag');
        f.style.left = p.x + 'px';
        f.style.top = p.y + 'px';
        await U.sleep(reducedMotion() ? 300 : 800);
        target.classList.remove('demo-target');
      }
      if (!session.aborted && session.demo === demo) {
        if (typeof demo.step === 'function') {
          let r;
          try { r = await demo.step(node, target); } catch (e) { console.error('Vormachen: demoStep fehlgeschlagen', e); r = false; }
          if (r === false) changed = false;
          else if (r === true) changed = true;
        } else {
          if (node.isConnected) fireTap(node);
          if (target && target.isConnected) { await U.sleep(150); fireTap(target); }
        }
      }
    }
    await U.sleep(250);
    if (mo) { if (mo.takeRecords().length) changed = true; mo.disconnect(); }
    if (target) target.classList.remove('demo-target');
    off();
    return changed;
  }

  /**
   * Nach einem wirksamen Schritt warten, bis das Spiel fertig reagiert hat: Bühne ruhig (keine
   * DOM-Änderung) und Flo schweigt – höchstens ticks × 120 ms.
   */
  async function demoSettle(session, ticks = 20) {
    const root = session.stage;
    if (!root || typeof MutationObserver !== 'function') { await U.sleep(400); return; }
    let dirty = true;
    const mo = new MutationObserver(() => { dirty = true; });
    mo.observe(root, { subtree: true, childList: true, attributes: true, characterData: true });
    try {
      for (let i = 0; i < ticks && !session.aborted; i++) {
        dirty = false;
        await U.sleep(120);
        if (!dirty && !LT.speech.speaking && i > 0) break;
      }
    } finally { mo.disconnect(); }
  }

  /** Satz beim Vormachen sprechen und merken (für introDone / keine Wiederholung danach). */
  function demoSpeak(d, e, opts) {
    e.pre = !d.taps; // vor dem ersten Finger (Einführung, Frage) oder danach (Rückmeldung)
    d.said.push(e);
    const p = LT.speech.say(e.text, opts);
    Promise.resolve(p).then(() => { e.done = true; }, () => { e.done = true; });
    return p;
  }

  /** Langer Satz, der keine Frage der Aufgabe ist: Kandidat für „Einführung“. */
  const DEMO_LONG = 35;
  const longText = (t) => typeof t === 'string' && t.length > DEMO_LONG;

  /**
   * Sätze, die die erste echte Aufgabe nach dem Vormachen weglässt: alles Lange, was die
   * vorgemachte Aufgabe vor dem ersten Finger gesagt hat (Einführung, Stufen-Einleitung,
   * Erklärung) – außer der eigentlichen Frage (der letzte Satz mit „?“ vor dem Finger, sonst
   * der letzte per ctx.instruct gesagte). Die Frage hört das Kind also wieder.
   */
  function demoRepeatSet(d) {
    const said = d.said.filter((e) => e.pre && typeof e.text === 'string');
    const pre = said.filter((e) => longText(e.text));
    const asks = said.filter((e) => e.text.includes('?'));
    const instr = said.filter((e) => e.instr);
    const keep = asks.length ? asks[asks.length - 1].text : instr.length ? instr[instr.length - 1].text : null;
    return new Set(pre.map((e) => e.text).filter((t) => t !== keep && !DEMO_SAY.includes(t)));
  }
  E._demoRepeatSet = demoRepeatSet;

  /** Höchstzahl Schritte beim Vormachen (mehrschrittige Aufgaben, z. B. Sudoku). */
  const DEMO_MAX_STEPS = 40;
  E.DEMO_MAX_STEPS = DEMO_MAX_STEPS;

  /**
   * Erste Aufgabe vormachen. Ablauf:
   *  1. Aufgabe starten, ihr Sprechen kurz anhalten und schauen, ob sie ein Ziel markiert
   *     (ctx.markTest). Gibt es eins → „Schau, ich zeige es dir einmal.“, dann erst die Frage.
   *  2. Sonst Frage normal; erscheint danach noch ein Ziel → Ansage, dann vormachen.
   *  3. Erscheint kein Ziel (oder das Kind tippt schon selbst) → keine Ansage: Die Aufgabe
   *     läuft als ganz normale erste Aufgabe weiter (zählt).
   * Rückgabe null (vorgemacht, zählt nicht) oder { ctx, promise, discard }: Das Kind löst diese
   * Aufgabe selbst (discard: sie war schon teilweise vorgemacht und zählt nicht).
   */
  async function runDemo(session, total) {
    const def = session.def;
    const ctx = makeCtx(session, 0, total);
    const demo = { ctx, marks: new Set(), dropTo: new WeakMap(), solver: null, step: null, steps: 0, taps: 0, gate: null, active: false, pending: [], said: [] };
    session.demo = demo;
    const stage = session.stage;
    const endDemo = () => {
      if (session.demo === demo) session.demo = null;
      if (demo.openGate) demo.openGate();
      stage.classList.remove('is-demo');
      document.querySelectorAll('.demo-finger').forEach((n) => n.remove());
      if (LT.test) LT.test.solver = null;
    };
    session.cleanups.push(endDemo);
    if (def.intro) await ctx.say(def.intro);
    if (session.aborted) return null;
    // Kind tippt selbst, bevor Flo etwas angesagt hat → kein Vormachen, Aufgabe zählt normal
    let childFirst = false;
    const onChild = () => { if (!demo.active && !session.scene) childFirst = true; };
    for (const ev of ['pointerdown', 'click', 'keydown']) ctx.listen(stage, ev, onChild, true);
    const hold = () => { demo.gate = new Promise((r) => { demo.openGate = () => { demo.gate = null; demo.openGate = null; r(); }; }); };
    const release = () => { if (demo.openGate) demo.openGate(); };
    const findTarget = (idleTaps) => Array.from(demo.marks).find((n) => visible(n) && (!idleTaps || (idleTaps.get(n) || 0) < 3));
    const announce = async () => {
      if (demo.active) return;
      if (!demo.gate) hold(); // Aufgabe schweigt, solange Flo ansagt
      demo.active = true;
      stage.classList.add('is-demo'); // Kind schaut zu (keine Eingabe), Flos Klicks gehen durch
      session.demoShown = true;
      await LT.speech.say(DEMO_SAY[0]);
      release();
    };
    let done = false;
    hold();
    const promise = Promise.resolve().then(() => def.task(ctx));
    promise.then(() => { done = true; }, () => { done = true; });
    // 1. kurz auf ein markiertes Ziel warten (Aufgabe rendert meist sofort)
    for (let t = 0; t < 6 && !done && !session.aborted && !childFirst; t++) {
      await U.sleep(120);
      while (session.scene > 0 && !done && !session.aborted) await U.sleep(60); // Wort-Einführung zuerst
      if (findTarget()) break;
    }
    if (session.aborted) return null;
    // Wartet am Tor schon eine Einführung (langer Satz, keine Frage per ctx.instruct)? Die kommt
    // zuerst – sonst hieße es „Schau, ich zeige …“ und dann erst lange Erklärung, dann der Finger.
    // Danach hält Flo die Aufgabe wieder an und sagt an; die Frage kommt nach der Ansage.
    for (let n = 0; n < 4 && findTarget() && !done && !childFirst && !session.aborted; n++) {
      const intro = demo.pending.find((e) => !e.instr && longText(e.text));
      if (!intro) break;
      release();
      hold();
      for (let t = 0; t < 400 && !intro.done && !done && !childFirst && !session.aborted; t++) await U.sleep(60);
    }
    if (session.aborted) return null;
    if (findTarget() && !done && !childFirst) await announce();
    release();
    if (session.aborted) return null;

    let idle = 0, waited = 0, quiet = 0, busyWait = 0;
    // Antippen ohne Wirkung zählen (z. B. Spiel war noch beschäftigt): dasselbe Ziel höchstens
    // dreimal wirkungslos. Ein Ziel, das wirkt, darf beliebig oft drankommen (z. B. dasselbe
    // Bild in der Sudoku-Palette für mehrere Lücken).
    const idleTaps = new Map();
    let taps = 0; // sichtbar vorgemachte Schritte (Finger + Antippen)
    while (!done && !session.aborted && !(childFirst && !demo.active)) {
      await U.sleep(120);
      if (done || session.aborted) break;
      if (demo.enough && demo.active) {
        // Spiel: genug gezeigt (ctx.demoEnough) → Spiel noch fertig reagieren lassen (Lob, bis
        // es wieder ein Ziel anbietet), dann macht das Kind weiter
        for (let i = 0; i < 40 && !done && !session.aborted && (LT.speech.speaking || !findTarget()); i++) await U.sleep(120);
        break;
      }
      // erst die Frage (und ggf. das Benennen der Bilder) zu Ende hören – kurze Pausen zwischen
      // zwei Sätzen zählen noch mit
      if (LT.speech.speaking && waited < 300) { waited++; quiet = 0; continue; }
      if (++quiet < 2 && waited < 300) continue;
      const target = findTarget(idleTaps);
      if (target && !(childFirst && !demo.active)) {
        if (!demo.active) {
          await announce();
          if (session.aborted) break;
          if (!visible(target)) continue;
        }
        idle = 0;
        demo.steps++;
        taps++;
        demo.taps = taps;
        if (await demoTap(session, target)) {
          idleTaps.delete(target);
          // nächstes Ziel erst, wenn das Spiel auf diesen Schritt fertig reagiert hat
          await demoSettle(session);
          waited = 0;
        } else idleTaps.set(target, (idleTaps.get(target) || 0) + 1);
      } else if (typeof demo.solver === 'function' && taps > 0) {
        // Rest der schon sichtbar vorgemachten Aufgabe (der Löser allein zeigt nichts:
        // ohne vorher gezeigtes Ziel würde die Lösung einfach „passieren“)
        idle = 0;
        demo.steps++;
        try { await demo.solver(); } catch (e) { console.error('Vormachen: Löser fehlgeschlagen', e); }
        await U.sleep(500);
      } else if (session.sleeping > 0 && busyWait < 200) {
        // Bühne führt gerade stumm etwas vor (ctx.sleep läuft: Melodie, Merkzeit, Blitz) →
        // noch nicht aufgeben (höchstens ca. 24 s insgesamt)
        busyWait++;
      } else {
        idle++;
        // noch nichts angesagt: nur kurz warten (Kind kann währenddessen schon selbst tippen);
        // nur ein unsichtbarer Löser (kein markiertes Ziel) → nichts vorzeigen, Kind löst selbst
        if (!demo.active && idle > (typeof demo.solver === 'function' ? 8 : 25)) break;
        if (typeof demo.solver === 'function' && idle > 12) break;
      }
      if (idle > 70 || demo.steps > DEMO_MAX_STEPS) break; // nichts mehr zu zeigen → Kind macht selbst weiter
    }
    if (session.aborted) return null;
    if (!demo.active) {
      // Es gab nichts vorzumachen (kein markiertes Ziel) oder das Kind war schneller:
      // keine Vormach-Sätze, die Aufgabe läuft als normale erste Aufgabe weiter (zählt).
      endDemo();
      if (LT.test && typeof demo.solver === 'function') LT.test.solver = demo.solver; // Testmodus: Auto-Löser bleibt
      session.demoShown = false;
      session.demoDone = true;
      return { ctx, promise, discard: false };
    }
    if (!done) {
      // Flo kam nicht weiter. Nichts gezeigt → diese Aufgabe zählt normal. Schon ein Teil
      // vorgemacht → das Kind macht sie fertig, sie zählt aber nicht (keine geschenkten Treffer)
      // und die Runde hat danach trotzdem die volle Aufgabenzahl.
      endDemo();
      if (LT.test && typeof demo.solver === 'function') LT.test.solver = demo.solver; // Testmodus: Auto-Löser bleibt
      session.demoShown = taps > 0;
      if (taps > 0) session.demoRepeat = demoRepeatSet(demo);
      session.stats = { correct: 0, wrong: 0 };
      await ctx.say(DEMO_SAY[2]);
      session.demoDone = true;
      return { ctx, promise, discard: taps > 0 };
    }
    await promise; // Fehler im Spiel → wie sonst auch (run().catch)
    if (session.aborted) return null;
    endDemo();
    session.demoRepeat = demoRepeatSet(demo);
    // nichts davon zählt: keine Inhalte, keine Wertung, keine Anpassung
    session.stats = { correct: 0, wrong: 0 };
    session.streakOk = 0;
    session.streakBad = 0;
    session.requeue = [];
    await ctx.say(DEMO_SAY[1]);
    if (session.aborted) return null;
    await U.sleep(300);
    await ctx.say(DEMO_SAY[2]);
    session.demoDone = true;
    return null;
  }

  /** Nach jeder Aufgabe: Inhalte protokollieren, Fehler einplanen, Schwierigkeit nachsteuern. */
  function afterTask(session, ctx, i, total, firstTry) {
    for (const [k, ok] of ctx._tracked) {
      const good = ok == null ? firstTry : ok;
      LT.progress.itemResult(session.def.id, k, good);
      // falsch gelöst → in dieser Runde nochmal: nach dem Vormachen gleich als Nächstes, sonst eine Aufgabe später
      if (!good && !session.requeue.some((r) => r.key === k)) session.requeue.push({ key: k, at: i + (ctx.modelShown ? 1 : 2) });
    }
    if (session.def.festeStufe) return; // keine Knobel- und keine leichtere Aufgabe mitten in der Runde
    if (firstTry) { session.streakOk++; session.streakBad = 0; }
    else { session.streakBad++; session.streakOk = 0; }
    if (session.streakOk >= 3 && session.flow < 1) {
      session.flow++;
      session.streakOk = 0;
      session.raised = true;
    } else if ((session.streakBad >= 2 || ctx.wrongCount >= 3) && session.flow > -1) {
      session.flow--;
      session.streakBad = 0;
    }
    // nach einer Knobel-Aufgabe mit Fehlern wieder auf die normale Stufe
    if (session.flow > 0 && !firstTry) session.flow = 0;
  }

  function updateDots(session, i) {
    const dots = session.dots ? Array.from(session.dots.children) : [], jetzt = punktVon(session.def, session.total, i);
    dots.forEach((d, k) => d.classList.toggle('current', k === jetzt));
  }
  /** Aufgabe i ist fertig: Punkt füllen, sobald alle Aufgaben fertig sind, für die er steht (mit Stern, wenn alle auf Anhieb gelöst sind). */
  function markDot(session, i) {
    const nr = (k) => punktVon(session.def, session.total, k), p = nr(i);
    const d = session.dots && session.dots.children[p];
    if (!d || (i + 1 < session.total && nr(i + 1) === p)) return;
    d.classList.remove('current');
    d.classList.add('done');
    if (session.results.every((r, k) => k > i || nr(k) !== p || r.firstTry)) d.classList.add('star');
  }

  async function showRoundEnd(session, result) {
    const def = session.def;
    const name = LT.progress.name();
    const calm = LT.progress.stageRank() >= 2; // Klasse 4: ruhiger und kürzer (wenig Konfetti, kurze Pausen, keine leuchtenden Knöpfe)
    const ruhig = !!def.ruhig; // ruhige Übung: EIN leiser Ton, höchstens 24 Konfettiteile, sachliches Lob, gleiche Knöpfe
    if (ruhig) {
      LT.sfx.play('star');
      E.ruhigesKonfetti();
    } else {
      LT.sfx.play('win');
      LT.ui.confetti(result.stars === 3 ? 110 : 60); // (LT.ui.confetti zeigt in Klasse 4 nur wenige Stücke)
      LT.ui.cheer();
    }

    // Freies Malen wird nicht bewertet: statt Sternen ein Malpinsel-Symbol
    const starsRow = def.type === 'free' ? el('div.round-stars.free', U.emoji('🎨'), U.emoji('🖼️'), U.emoji('✨')) : el('div.round-stars', [1, 2, 3].map(() => U.emoji('⭐')));
    let headline;
    let lob = '';
    if (ruhig) {
      headline = 'Geschafft!';
      lob = (typeof def.lob === 'function' && def.lob(result)) || (result.stars >= 2 ? 'Du hast gut aufgepasst.' : 'Toll, dass du drangeblieben bist!');
    } else if (def.type === 'free') headline = 'Fertig! Wunderschön!';
    else if (result.stars === 3) headline = name ? `Super, ${name}!` : 'Super gemacht!';
    else if (result.stars === 2) headline = 'Gut gemacht!';
    else headline = 'Toll, dass du drangeblieben bist!';

    // Stufe ohne Lesen: 🚀 bzw. 👑 plus Stufen-Punkte (der neue Punkt leuchtet auf).
    // Der Text bleibt nur als aria-label für Erwachsene; gesprochen wird wie bisher.
    const lines = [];
    let newPip = null;
    const levelRow = (icon, aria, upTo) => {
      // Größen inline: die Rundenende-Gestaltung liegt in theme.css (nicht in Paket E)
      const pips = el('span.level-pips.round-level-pips', { 'aria-hidden': 'true', style: { gap: '7px' } });
      for (let i = 1; i <= def.levels; i++) pips.appendChild(el('i' + (i <= upTo ? '.on' : ''), { style: { width: '18px', height: '18px' } }));
      const ic = U.emoji(icon, 'round-level-icon');
      ic.style.fontSize = 'clamp(28px, 5vmin, 38px)';
      return el('p.round-level', { role: 'img', 'aria-label': aria }, ic, pips);
    };
    if (result.levelChange > 0) {
      const row = levelRow('🚀', `Neue Stufe: ${result.levelAfter} von ${def.levels}`, result.levelAfter);
      newPip = row.querySelectorAll('.level-pips i')[result.levelAfter - 1] || null;
      lines.push(row);
    } else if (result.levelAfter === def.levels && def.levels > 1 && result.stars === 3) {
      lines.push(levelRow('👑', 'Höchste Stufe – du bist ein Profi!', def.levels));
    }
    const stickerBox = el('div');
    // „Fertig“ führt dorthin zurück, woher das Spiel kam: Reise = 🗺️, sonst Insel 🏝️
    const fromReise = session.opts.from === 'reise';
    // „Nochmal“ geht durch das Tor (Tageslimit, Bewegungspause) wie jeder andere Spielstart – sonst ließe sich das Limit mit „Nochmal“ umgehen
    const again = () => {
      if (session.opts.messung && LT.app) { ov.remove(); LT.app.startGame(def.id, { from: session.opts.from }); return; } // nach der Vergleichsrunde wieder eine gewöhnliche Runde
      const go = () => { if (LT.app) LT.app.screen = 'game'; E.start(def.id, session.opts); };
      const start = () => { if (LT.app && LT.app.gate && !LT.app.gate(go)) return; go(); };
      ov.remove();
      // Klasse 4, Spielanteil: auch „Nochmal“ kostet bei Spielen/Kreativem eine Spielmarke – ohne Marke ein ruhiger Hinweis
      if (LT.k4s && LT.k4s.play.blocked(def) && LT.k4s.ui) { LT.k4s.ui.playHint(def, { go: start, later: () => exit(session, result) }); return; }
      start();
    };
    const againBtn = LT.ui.button('Nochmal', again, { icon: '🔁', cls: ruhig ? 'round-again' : 'btn-primary round-again', big: true });
    const backBtn = LT.ui.button(fromReise ? 'Zur Reise' : 'Zur Insel', () => { ov.remove(); exit(session, result); }, { icon: fromReise ? '🗺️' : '🏝️', cls: 'round-back', big: true });
    againBtn.setAttribute('aria-label', 'Nochmal spielen');
    backBtn.setAttribute('aria-label', fromReise ? 'Zurück zur Reise' : 'Zurück zur Insel');
    const extras = calm && !ruhig && LT.k4s && LT.k4s.ui ? LT.k4s.ui.roundExtras() : null; // neue Rekorde, Abzeichen, Missionen, Kartenpakete
    const panel = [
      el('h2', headline),
      lob && calm ? el('div.round-lob', lob) : null, // wer liest, bekommt das Lob auch geschrieben
      starsRow,
      ...lines,
      stickerBox,
      extras,
      el('div.actions', againBtn, backBtn),
    ];
    const ov = LT.ui.overlay(panel, { className: ruhig ? 'round-end.ruhig' : 'round-end' });
    ov.dataset.test = 'round-end';
    // Kein vorfokussierter Knopf: das Kind soll nicht „Nochmal“ markiert sehen, bevor Flo
    // beide Knöpfe erklärt hat. Der Tastaturfokus bleibt im Dialog (auf dem Panel).
    const panelEl = ov.querySelector('.panel');
    if (panelEl && ov.contains(document.activeElement) && document.activeElement !== panelEl) {
      panelEl.tabIndex = -1;
      panelEl.style.outline = 'none';
      try { panelEl.focus({ preventScroll: true }); } catch (e) { /* egal */ }
    }
    const stars = starsRow.querySelectorAll('.emoji');
    if (def.type === 'free') starsRow.querySelectorAll('.emoji').forEach((s) => s.classList.add('on'));
    else if (ruhig) for (let i = 0; i < result.stars; i++) stars[i].classList.add('on');
    else for (let i = 0; i < result.stars; i++) {
      await U.sleep(calm ? 160 : 350);
      stars[i].classList.add('on');
      LT.sfx.play('star');
    }
    if (newPip && !ruhig) {
      newPip.classList.add('is-new');
      if (!reducedMotion() && newPip.animate) {
        try { newPip.animate([{ transform: 'scale(0.4)', opacity: 0.3 }, { transform: 'scale(1.7)', opacity: 1, offset: 0.6 }, { transform: 'scale(1)', opacity: 1 }], { duration: 900, easing: 'ease-out' }); } catch (e) { /* egal */ }
      }
    }
    let speech = ruhig ? headline + ' ' + lob : headline + (result.stars === 3 && def.type !== 'free' ? ' Drei Sterne!' : '');
    if (result.levelChange > 0) {
      if (!ruhig) LT.sfx.play('levelup');
      speech += ' Jetzt wird es ein bisschen kniffliger!';
    } else if (result.levelChange < 0) {
      speech += ' Wir üben das nochmal etwas leichter.';
    }
    if (result.newStickers && result.newStickers.length) {
      const st = LT.stickerById(result.newStickers[result.newStickers.length - 1]);
      if (st) {
        stickerBox.appendChild(el('p', 'Neuer Sticker für dein Album:'));
        stickerBox.appendChild(el('span.sticker-reveal.emoji', st.e));
        if (!ruhig) LT.sfx.play('sticker');
        speech += ` Du hast einen neuen Sticker bekommen: ${st.name}!`;
      }
    }
    // Danach erklärt Flo die beiden Knöpfe – der jeweils gemeinte leuchtet dabei.
    // Tippt das Kind vorher, ist der Dialog weg und die Kette endet.
    const live = () => ov.isConnected;
    const glow = (btn, on) => btn.classList.toggle('hint-glow', !!on);
    await LT.speech.say(speech);
    if (!live() || calm) return; // Klasse 4 liest die Knöpfe selbst: keine erklärende Leuchtkette
    glow(againBtn, true);
    await LT.speech.say(E.ROUND_SAY.again);
    glow(againBtn, false);
    if (!live()) return;
    glow(backBtn, true);
    await LT.speech.say(fromReise ? E.ROUND_SAY.backReise : E.ROUND_SAY.back);
    glow(backBtn, false);
  }
  /* Konfetti am Ende einer ruhigen Übung: höchstens 24 Teile. In der 3D-Welt kommen zu n Papierstücken noch Folien, Bänder, Sterne und Glitzer dazu
     (fx.js), 10 ergeben dort zusammen höchstens 24. */
  E.RUHIG_KONFETTI = 24;
  E.RUHIG_KONFETTI_3D = 10;
  E.ruhigesKonfetti = () => { if (!reducedMotion()) LT.ui.confetti(document.body.classList.contains('w3d-live') ? E.RUHIG_KONFETTI_3D : E.RUHIG_KONFETTI); };
  /** Feste Sätze am Rundenende (Paket D nimmt sie auf). */
  E.ROUND_SAY = {
    again: 'Nochmal spielen? Dann tipp auf die Pfeile.',
    back: 'Oder tipp auf die Insel, dann gehen wir zurück.',
    backReise: 'Oder tipp auf die Karte, dann reisen wir weiter.',
  };

  /* ------------------------------------------------------------------
     Test-Schnittstelle (nur für automatisierte Tests, ?test)
     ------------------------------------------------------------------ */
  if (LT.config.test) {
    LT.test = {
      solver: null,
      start(id, level, params, from) {
        return !!E.start(id, { level, params, from, onExit: () => {} });
      },
      /** ctx-Werte der laufenden Runde (Stufe, Obergrenze, params) */
      session() {
        const s = E.current;
        return s ? { id: s.id, level: s.level, cap: s.cap, params: s.params, flow: s.flow, floor: s.floor, demo: !!s.demo, demoPlanned: !!s.demoPlanned, demoShown: !!s.demoShown, demoDone: !!s.demoDone, results: s.results.length, total: s.total, fk: s.fk, ruhig: !!s.def.ruhig } : null;
      },
      /** Vormachen im Testmodus gezielt ein-/ausschalten (Standard aus). */
      demo(on) { E.testDemo = !!on; return E.testDemo; },
      solve() {
        if (typeof LT.test.solver === 'function') {
          const fn = LT.test.solver;
          try { fn(); } catch (e) { console.error('Test-Löser fehlgeschlagen', e); }
          return true;
        }
        return false;
      },
      state() {
        return {
          game: E.current && E.current.id,
          ended: !!document.querySelector('[data-test="round-end"]') || (E.verlassen === true && !E.current), // Rundenende oder vom Spiel selbst beendet (eigenesEnde / ohneRunde)
          hasMark: !!document.querySelector('[data-test-correct]'),
          hasSolver: typeof LT.test.solver === 'function',
        };
      },
    };
  }

  LT.engine = E;
})();
