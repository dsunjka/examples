/* ==========================================================================
   Lesen lernen, Sofortpaket AP-S (docs/LESEN-LERNEN-KONZEPT.md, Abschnitt 7)
   Jobs (in checks.js eingetragen):
     lesen-eltern      Suite layout  Elternbereich-Tab „Lesen lernen“ über den echten Weg (🔒 → Passwort → Tab):
                                     Leitfaden, Lesekarten blättern, GROSS/wie im Buch, Ton nur mit Aufnahme,
                                     „Was die App nicht kann“, „Wann nachfragen?“, kein neues Speicherfeld
     lesen-layout      Suite layout  die Seite auf sechs Größen (iPhone 375×667, iPad 1024×768 …): kein Überlauf,
                                     jede Lesekarte passt in ihre Karte, große Tasten
     lesen-buchstaben  Suite games   buchstaben Stufe 6, Knobel-Aufgabe: kein Laut-Clip vor der Wahl, Antippen
                                     spielt den Laut, Auflösung nach der Wahl; normale Aufgaben spielen weiter vor
     lesen-erstes      Suite games   erstes-lesen Stufe 1: drei Bilder statt zwei
   Aufruf: node tests/smoke.js --suite=layout,games --job=lesen-eltern,lesen-layout,lesen-buchstaben,lesen-erstes
   ========================================================================== */
const res = (name, ok, reason = '') => ({ name, ok: !!ok, reason: ok ? '' : reason });

const VIEWPORTS = [
  ['iPhone 375×667', { width: 375, height: 667 }],
  ['Handy 390×844', { width: 390, height: 844 }],
  ['Handy quer 667×375', { width: 667, height: 375 }],
  ['iPad hoch 768×1024', { width: 768, height: 1024 }],
  ['iPad 1024×768', { width: 1024, height: 768 }],
  ['Tablet quer 1180×820', { width: 1180, height: 820 }],
];

async function openViaParentGate(page) {
  await page.evaluate(() => { window.LT.app.screen = null; window.LT.app.showHome(); });
  await page.waitForSelector('button[aria-label="Elternbereich"]');
  await page.click('button[aria-label="Elternbereich"]');
  const answer = await page.getAttribute('.overlay.gate', 'data-answer');
  await page.fill('.gate-input', answer);
  await page.press('.gate-input', 'Enter');
  await page.waitForSelector('.parents');
  await page.click('.parents .tab:has-text("Lesen lernen")');
  await page.waitForSelector('[data-lesen="karten"]');
}

/* ---------------------------------------------------------------- Eltern-Seite */
async function eltern(env, { boot }) {
  const out = [];
  const add = (name, ok, reason) => out.push(res('Lesen lernen (Eltern): ' + name, ok, reason));
  const page = await boot(env);
  const before = await page.evaluate(() => JSON.stringify(Object.keys(localStorage).sort().map((k) => [k, localStorage.getItem(k)])));
  const said = [];
  // __said: Aufnahmen, die die Karten direkt abspielen (V.find/V.play, im Test ohne Audio-Kontext ersetzt);
  // __dev: alles, was über LT.speech (Gerätestimme/Vorlesen) gesprochen würde – muss leer bleiben
  await page.evaluate(() => {
    window.__said = []; window.__dev = [];
    LT.speech.on('start', (t) => window.__dev.push(t));
    const V = LT.voice, find = V.find;
    V.available = () => !!V.enabled;
    V.find = async (t, w) => { const c = await find.call(V, t, w); if (c) window.__said.push(t); return c; };
    V.play = async () => true;
    // Silben-Karten laufen nur über LT.laut (5.4 Nr. 1): nur freigegebene Clips (Hörprobe) klingen; hier alle als geprüft
    if (LT.lesenAudio) LT.lesenAudio.HOERPROBE.forEach((e) => { LT.lesenAudio.STATUS[e.t] = 'geprueft'; });
  });
  // Die Lesekarten zeigen standardmäßig die Karten der angezeigten Stufe der Lese-Treppe (AP6, ersetzen die Grundkarten): Stufen 1 und 2 sind sicher → Stufe 3 (zwölf Silben)
  await page.evaluate(() => { const l = LT.progress.lesen(); l.sicher = Object.assign({}, l.sicher, { '1': 1, '2': 1 }); LT.progress.lesenSetzen(l); });
  await openViaParentGate(page);

  const r = await page.evaluate(async () => {
    const D = LT.lesenDaten, o = {};
    const deckSoll = D.STUFEN_INFO['3'].lesekartenListe;
    o.deckSoll = deckSoll.map((c) => c.text);
    o.sayFuer = (c) => (c.kind === 'Silbe' ? c.text.charAt(0).toUpperCase() + c.text.slice(1) + '.' : c.kind === 'Wort' ? c.text.charAt(0).toUpperCase() + c.text.slice(1) : null);
    window.__dev.length = 0; // Begrüßungen von Startseite/Elterntor gehören nicht zur Lesen-Seite
    const q = (s) => document.querySelector(s);
    const qa = (s) => [...document.querySelectorAll(s)];
    o.tab = q('.parents .tab.active') && q('.parents .tab.active').textContent;
    o.guide = qa('.lesen-guide').map((c) => c.querySelector('h3').textContent);
    o.firstIsFirst = q('.lesen-guide').classList.contains('first');
    // Karte „Flos Lese-Treppe für Ihr Kind“ (Meilenstein 1): steht vor der Hörprobe und vor dem Leitfaden, nennt Ort und Hörprobe
    const tr = q('[data-lesen="treppe"]'), cardsAll = qa('.parents .p-card');
    o.treppe = tr && { title: tr.querySelector('h3').textContent, n: tr.querySelectorAll('li').length, soll: D.treppe.items.length, text: tr.textContent,
      vorHoer: cardsAll.indexOf(tr) >= 0 && cardsAll.indexOf(tr) < cardsAll.findIndex((c) => /Hörprobe/.test((c.querySelector('h3') || {}).textContent || '')),
      vorLeitfaden: cardsAll.indexOf(tr) < cardsAll.indexOf(q('.lesen-guide')) };
    o.limitsTitle = q('[data-lesen="grenzen"] h3') && q('[data-lesen="grenzen"] h3').textContent;
    o.limitsItems = qa('[data-lesen="grenzen"] li').length;
    o.askTitle = q('[data-lesen="nachfragen"] h3') && q('[data-lesen="nachfragen"] h3').textContent;
    o.askRows = qa('.lesen-ask-row').length;
    o.dataGuide = D.guide.length;
    o.dataRows = D.ask.rows.length;
    // Lesekarten blättern
    const face = q('[data-lesen="karte"]'), text = q('.lesen-text');
    const prev = q('.lesen-nav.prev'), next = q('.lesen-nav.next');
    const seen = [text.textContent];
    o.count0 = q('.lesen-count').textContent;
    o.prevDisabled0 = prev.disabled;
    for (let i = 0; i < 20 && !next.disabled; i++) { next.click(); seen.push(text.textContent); }
    o.upperSeen = seen;
    o.nextDisabledEnd = next.disabled;
    o.countEnd = q('.lesen-count').textContent;
    prev.click();
    o.backWorks = text.textContent === seen[seen.length - 2];
    // Umschalter: wie im Buch
    const [bUp, bBook] = qa('.lesen-seg:not(.lesen-sound)');
    while (!prev.disabled) prev.click();
    bBook.click();
    const book = [text.textContent];
    for (let i = 0; i < 20 && !next.disabled; i++) { next.click(); book.push(text.textContent); }
    o.bookSeen = book;
    o.pressed = [bUp.getAttribute('aria-pressed'), bBook.getAttribute('aria-pressed')];
    bUp.click();
    o.backToUpper = text.textContent === seen[seen.length - 1];
    // Ton: Standard aus, Tipp spielt nichts
    while (!prev.disabled) prev.click();
    window.__said.length = 0;
    face.click();
    await new Promise((r) => setTimeout(r, 60));
    o.saidOff = window.__said.slice();
    const bSound = q('.lesen-sound');
    o.soundBtn = !!bSound;
    o.soundDefault = bSound && bSound.getAttribute('aria-pressed');
    o.hearableOff = face.classList.contains('hearable');
    // Ton an: Tipp spielt genau die Aufnahme dieser Karte (nur Silben/Wörter, die ganz aufgenommen sind)
    if (bSound) {
      bSound.click();
      o.hearableOn = face.classList.contains('hearable');
      const played = [];
      for (let i = 0; i < deckSoll.length; i++) {
        window.__said.length = 0;
        face.click();
        await new Promise((r) => setTimeout(r, 30));
        played.push([text.textContent, window.__said.slice()]);
        if (!next.disabled) next.click();
      }
      o.played = played;
      bSound.click();
      window.__said.length = 0;
      face.click();
      await new Promise((r) => setTimeout(r, 30));
      o.saidAfterOff = window.__said.slice();
    }
    // jede Karte ganz aufgenommen (sonst würde die Seite nie etwas abspielen) – gleiche Prüfung wie tools/voice-check.js
    const V = LT.voice;
    const whole = (t) => V.split(t).filter((s) => /[A-Za-zÄÖÜäöüß0-9]/.test(s)).every((s) => !!V.lookup(s));
    // natürliche Stimme aus: kein Ton-Knopf, Tippen spielt nichts und die Gerätestimme bleibt still
    LT.speech.stop && LT.speech.stop();
    const realSpeak = window.speechSynthesis && window.speechSynthesis.speak;
    window.__speakCalls = 0;
    if (window.speechSynthesis) window.speechSynthesis.speak = function () { window.__speakCalls++; };
    const cfgTest = LT.config.test;
    LT.config.test = false;
    const devBefore = window.__dev.length;
    V.enabled = false; // nur im Speicher (setEnabled würde einen Speicherschlüssel anlegen)
    LT.app.showParents('lesen');
    await new Promise((r) => setTimeout(r, 80));
    o.offSoundBtn = !!q('.lesen-sound');
    window.__said.length = 0;
    const f2 = q('[data-lesen="karte"]');
    f2.click();
    await new Promise((r) => setTimeout(r, 80));
    o.offSaid = window.__said.length; o.offSpeak = window.__speakCalls;
    V.enabled = true;
    LT.config.test = cfgTest;
    window.__dev.length = devBefore; // Begrüßungen der Startseite o. Ä. im Fenster mit Testmodus aus gehören nicht zur Lesen-Seite
    if (window.speechSynthesis && realSpeak) window.speechSynthesis.speak = realSpeak;
    o.unrecorded = deckSoll.map((c) => o.sayFuer(c)).filter((t) => t && !whole(t));
    o.sayList = deckSoll.map((c) => o.sayFuer(c));
    return o;
  });
  add('Tab „📖 Lesen lernen“ öffnet über 🔒 → Passwort', /Lesen lernen/.test(r.tab || ''), r.tab);
  add(`Leitfaden: acht Karten, erste „Mein Kind kennt Buchstaben, kann sie aber nicht verbinden“ und hervorgehoben`,
    r.guide.length === 8 && r.guide.length === r.dataGuide && r.guide[0] === 'Mein Kind kennt Buchstaben, kann sie aber nicht verbinden' && r.firstIsFirst, JSON.stringify(r.guide));
  add('Karte „Flos Lese-Treppe für Ihr Kind“ vor Hörprobe und Leitfaden: Ort (Buchstabenland, 🪜), Hörprobe zuerst, Lese-Check, Zu zweit', !!r.treppe && r.treppe.title === 'Flos Lese-Treppe für Ihr Kind' && r.treppe.n === 4 && r.treppe.n === r.treppe.soll
    && /Buchstabenland/.test(r.treppe.text) && /🪜/.test(r.treppe.text) && /Hörprobe/.test(r.treppe.text) && /Lese-Check/.test(r.treppe.text) && /Zu zweit/.test(r.treppe.text) && r.treppe.vorHoer && r.treppe.vorLeitfaden, JSON.stringify(r.treppe));
  add('„Was die App nicht kann“ und „Wann nachfragen?“ stehen auf der Seite', r.limitsTitle === 'Was die App nicht kann' && r.limitsItems >= 5 && r.askTitle === 'Wann nachfragen?' && r.askRows === r.dataRows && r.askRows >= 7, JSON.stringify([r.limitsTitle, r.limitsItems, r.askTitle, r.askRows]));
  add('Lesekarten: zwölf Karten der angezeigten Stufe (hier Stufe 3), GROSS, Zurück am Anfang gesperrt, Weiter am Ende gesperrt', r.upperSeen.length === 12 && r.upperSeen.join(' ') === r.deckSoll.map((t) => t.toUpperCase()).join(' ') && r.prevDisabled0 && r.nextDisabledEnd && r.count0 === '1 von 12' && r.countEnd === '12 von 12' && r.backWorks, JSON.stringify([r.upperSeen, r.count0, r.countEnd]));
  add('Umschalter „wie im Buch“: Kleinschreibung wie in den Daten; „GROSS“ schaltet zurück', r.bookSeen.join(' ') === r.deckSoll.join(' ') && r.pressed.join() === 'false,true' && r.backToUpper, JSON.stringify([r.bookSeen, r.pressed]));
  add('Standard: Karte nur Schrift – Tippen spielt nichts, Ton aus', r.soundDefault === 'false' && !r.hearableOff && !r.saidOff.length, JSON.stringify([r.soundDefault, r.hearableOff, r.saidOff]));
  const exp = r.sayList;
  add('Ton an: Tipp spielt bei jeder ganz aufgenommenen Karte genau diese Aufnahme (Silbe „Sa.“ …), bei allen anderen nichts (nie die Gerätestimme)',
    r.soundBtn && r.played && r.played.length === 12 && r.played.every((p, i) => (exp[i] && r.unrecorded.indexOf(exp[i]) < 0 ? p[1].length === 1 && p[1][0] === exp[i] : p[1].length === 0)) && r.played.some((p) => p[1].length === 1), JSON.stringify([r.played, r.unrecorded]));
  add('Ton wieder aus: Tippen ist stumm', r.soundBtn && r.saidAfterOff && !r.saidAfterOff.length, JSON.stringify(r.saidAfterOff));

  add('Natürliche Stimme aus (und Testmodus aus): kein Ton-Knopf, Tippen spielt nichts, speechSynthesis.speak wird nie aufgerufen', !r.offSoundBtn && r.offSaid === 0 && r.offSpeak === 0, JSON.stringify([r.offSoundBtn, r.offSaid, r.offSpeak]));

  // Keine gesprochenen Sätze aus dem Leitfaden und kein neues Speicherfeld
  const spoken = (await page.evaluate(() => window.__said.slice())).concat(await page.evaluate(() => window.__dev.slice()));
  const after = await page.evaluate(() => JSON.stringify(Object.keys(localStorage).sort().map((k) => [k, localStorage.getItem(k)])));
  const newKeys = (() => { const a = new Set(JSON.parse(before).map((x) => x[0])); return JSON.parse(after).map((x) => x[0]).filter((k) => !a.has(k)); })();
  add('Seite liest nichts vor (nur Aufnahmen der Karten bei „Ton: an“) und legt keinen neuen Speicherschlüssel an', newKeys.length === 0 && spoken.every((t) => exp.includes(t)), JSON.stringify({ newKeys, spoken: spoken.slice(0, 5) }));
  // Weiterblättern merkt sich die Karte beim Tab-Wechsel nur in dieser Sitzung; „Zu den Lesekarten“ springt dorthin
  const jump = await page.evaluate(async () => {
    const btn = [...document.querySelectorAll('.lesen-jumps button')];
    return { n: btn.length, labels: btn.map((b) => b.textContent) };
  });
  add('Sprungknöpfe in der ersten Karte: Lesekarten und Wann nachfragen?', jump.n === 2 && /Lesekarten/.test(jump.labels[0]) && /nachfragen/.test(jump.labels[1]), JSON.stringify(jump));
  return out;
}

/* ---------------------------------------------------------------- Layout */
async function layout(env, { boot }) {
  const out = [];
  for (const [name, viewport] of VIEWPORTS) {
    const page = await boot(env, { viewport });
    await page.evaluate(() => { const l = LT.progress.lesen(); l.sicher = Object.assign({}, l.sicher, { '1': 1, '2': 1 }); LT.progress.lesenSetzen(l); }); // angezeigte Stufe 3: zwölf Karten
    await openViaParentGate(page);
    const r = await page.evaluate(async () => {
      const wait = (ms) => new Promise((r) => setTimeout(r, ms));
      await wait(150);
      const q = (s) => document.querySelector(s);
      const W = window.innerWidth;
      const o = { bad: [], texts: 0 };
      const overflow = () => document.documentElement.scrollWidth > W + 1;
      const face = q('[data-lesen="karte"]'), text = q('.lesen-text');
      const next = q('.lesen-nav.next'), prev = q('.lesen-nav.prev');
      const [bUp, bBook] = [...document.querySelectorAll('.lesen-seg:not(.lesen-sound)')];
      for (const upper of [true, false]) {
        (upper ? bUp : bBook).click();
        while (!prev.disabled) prev.click();
        for (let i = 0; i < 12; i++) {
          await wait(15);
          o.texts++;
          if (text.scrollWidth > face.clientWidth + 1) o.bad.push(`${text.textContent}: Schrift breiter als Karte (${text.scrollWidth} > ${face.clientWidth})`);
          const fr = face.getBoundingClientRect();
          if (fr.right > W + 1 || fr.left < -1) o.bad.push(`${text.textContent}: Karte ragt heraus`);
          if (parseFloat(getComputedStyle(text).fontSize) < 60) o.bad.push(`${text.textContent}: Schrift unter 60 px`);
          if (i < 11) next.click();
        }
      }
      // Seite insgesamt ohne seitlichen Überlauf (oben, bei den Karten, am Ende)
      o.overflowTop = overflow();
      document.querySelector('[data-lesen="karten"]').scrollIntoView();
      await wait(50);
      o.overflowCards = overflow();
      document.querySelector('[data-lesen="nachfragen"]').scrollIntoView();
      await wait(50);
      o.overflowEnd = overflow();
      // alle Elemente der Seite innerhalb des Bildschirms
      o.wide = [...document.querySelectorAll('.parents .content *')].filter((n) => { const r = n.getBoundingClientRect(); return r.width && r.right > W + 2 && getComputedStyle(n).position !== 'fixed'; }).slice(0, 3).map((n) => n.tagName + '.' + String(n.className).split(' ')[0]);
      // Bedienung mit Kinderfingern: große Tasten
      const nb = next.getBoundingClientRect(), pb = prev.getBoundingClientRect();
      o.navH = Math.round(Math.min(nb.height, pb.height));
      o.navW = Math.round(Math.min(nb.width, pb.width));
      o.segH = Math.round(Math.min(...[...document.querySelectorAll('.lesen-seg')].map((b) => b.getBoundingClientRect().height)));
      o.faceH = Math.round(face.getBoundingClientRect().height);
      return o;
    });
    const bad = [...r.bad.slice(0, 3), r.overflowTop && 'Überlauf oben', r.overflowCards && 'Überlauf bei den Karten', r.overflowEnd && 'Überlauf am Ende', ...(r.wide.length ? ['zu breit: ' + r.wide.join(', ')] : [])].filter(Boolean);
    out.push(res(`Lesen lernen Layout ${name}: kein Überlauf, alle 24 Kartentexte (GROSS und wie im Buch) passen`, !bad.length && r.texts === 24, bad.join('; ') || `${r.texts} Texte`));
    out.push(res(`Lesen lernen Layout ${name}: Tasten ≥ 44 px (Weiter/Zurück ≥ 56 px hoch), Karte ≥ 150 px hoch`, r.navH >= 56 && r.navW >= 80 && r.segH >= 44 && r.faceH >= 150, JSON.stringify({ navH: r.navH, navW: r.navW, segH: r.segH, faceH: r.faceH })));
  }
  return out;
}

/* ---------------------------------------------------------------- buchstaben Stufe 6 */
async function buchstaben(env, { boot }) {
  const out = [];
  const add = (name, ok, reason) => out.push(res('ABC-Entdecker Stufe 6 (Silben bauen): ' + name, ok, reason));
  const page = await boot(env);
  const r = await page.evaluate(async () => {
    const LT = window.LT, P = LT.progress, E = LT.engine;
    const sleep = (ms) => new Promise((x) => setTimeout(x, ms));
    P.reset();
    const said = [];
    LT.speech.on('start', (t) => said.push(t));
    const SOUND = /^[MLSN][mlsn]{3}\.$|^[AOIEU][aoieu]{3}\.$/; // „Mmmm.“ „Aaaa.“
    const BLEND = /^[MLSN][mlsn]{2}[aoieu]{3}\.$/; // „Mmmaaa.“
    const tasks = [];
    LT.test.start('buchstaben', 6);
    const t0 = performance.now();
    let cur = null;
    const close = () => { if (cur && cur.end == null) { cur.end = said.length; cur.after = said.slice(cur.afterFrom == null ? cur.end : cur.afterFrom, cur.end); } };
    while (performance.now() - t0 < 60000) {
      const st = LT.test.state();
      if (st.ended) break;
      const row = document.querySelector('.abc-blend-row');
      if (row && (!cur || cur.row !== row)) {
        close();
        const prev = cur;
        cur = { row, from: prev && prev.afterFrom != null ? prev.afterFrom : 0, self: row.classList.contains('self'), joinedAtStart: row.classList.contains('joined'), cards: row.querySelectorAll('.abc-sound-card').length };
        tasks.push(cur);
      }
      if (cur && st.hasMark) {
        if (!cur.marked) {
          cur.marked = true;
          cur.beforeChoice = said.slice(cur.from);
          if (cur.self) {
            // Karten bleiben antippbar: Laut auf Antippen
            const before = said.length;
            cur.row.querySelector('.abc-sound-card').click();
            await sleep(60);
            cur.tapSaid = said.slice(before);
            cur.rowJoinedAtChoice = cur.row.classList.contains('joined');
          }
          cur.afterFrom = said.length;
        }
        // erst nach „nameFirst“ (die Antworten werden vorgelesen) nimmt die Auswahl Tipps an: so lange erneut tippen
        const c = document.querySelector('[data-test-correct]');
        if (c) c.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      } else if (st.hasSolver) LT.test.solve();
      await sleep(25);
    }
    await sleep(100);
    close();
    E.stop();
    return { tasks: tasks.map((t) => ({ self: t.self, flow: t.flow, beforeChoice: t.beforeChoice, tapSaid: t.tapSaid, after: t.after, joinedAtStart: t.joinedAtStart, rowJoinedAtChoice: t.rowJoinedAtChoice, cards: t.cards })), n: tasks.length, soundRe: SOUND.source, blendRe: BLEND.source };
  });
  const SOUND = new RegExp(r.soundRe), BLEND = new RegExp(r.blendRe);
  const normal = r.tasks.filter((t) => !t.self);
  const knobel = r.tasks.filter((t) => t.self);
  add('Eine Runde hat normale und mindestens eine Knobel-Aufgabe (nach drei Treffern in Folge)', normal.length >= 3 && knobel.length >= 1, JSON.stringify(r.tasks.map((t) => t.self)));
  add('normale Aufgabe: Flo spielt vorab beide Laute und die gedehnte Silbe (unverändert)', normal.length > 0 && normal.every((t) => (t.beforeChoice || []).filter((x) => SOUND.test(x)).length >= 2 && (t.beforeChoice || []).some((x) => BLEND.test(x))), JSON.stringify(normal.map((t) => t.beforeChoice)));
  add('Knobel: vor der Wahl kein Laut-Clip (weder Einzellaute noch gedehnte Silbe), nur die Aufforderung', knobel.length > 0 && knobel.every((t) => !(t.beforeChoice || []).some((x) => SOUND.test(x) || BLEND.test(x)) && (t.beforeChoice || []).some((x) => /Welche Silbe ist das\?/.test(x))), JSON.stringify(knobel.map((t) => t.beforeChoice)));
  add('Knobel: Buchstaben stehen schon zusammengerückt (zwei Karten), ohne dass etwas abgespielt wurde', knobel.length > 0 && knobel.every((t) => t.joinedAtStart && t.rowJoinedAtChoice && t.cards === 2), JSON.stringify(knobel.map((t) => [t.joinedAtStart, t.rowJoinedAtChoice, t.cards])));
  add('Knobel: Antippen einer Karte spielt genau ihren Laut („Mmmm.“, Silben der Antworten zählen nicht)', knobel.length > 0 && knobel.every((t) => (t.tapSaid || []).filter((x) => SOUND.test(x)).length === 1), JSON.stringify(knobel.map((t) => t.tapSaid)));
  add('Knobel: Auflösung (gedehnte Silbe und Silbe) kommt erst nach der Wahl', knobel.length > 0 && knobel.every((t) => (t.after || []).some((x) => /(Mm|Ll|Ss|Nn)?[A-Z][a-z]{2}[aoieu]{3}\. [A-Z][aoieu]\./.test(x) || /[A-Z][a-z]{2}[aoieu]{3}\.\s+[A-Z][a-z]\./.test(x))), JSON.stringify(knobel.map((t) => t.after)));
  return out;
}

/* ---------------------------------------------------------------- erstes-lesen Stufe 1 */
async function erstes(env, { boot }) {
  const out = [];
  const add = (name, ok, reason) => out.push(res('Erstes Lesen Stufe 1: ' + name, ok, reason));
  const page = await boot(env);
  const r = await page.evaluate(async () => {
    const LT = window.LT, E = LT.engine;
    const sleep = (ms) => new Promise((x) => setTimeout(x, ms));
    const counts = [], dup = [], vis = [];
    for (const letters of [null, 'MAOL', 'MAOLSIEURNTH']) {
      E.stop(); await sleep(60);
      LT.progress.reset();
      if (letters) LT.test.start('erstes-lesen', 1, { letters }); else LT.test.start('erstes-lesen', 1);
      const t0 = performance.now();
      let last = null;
      while (performance.now() - t0 < 40000) {
        const st = LT.test.state();
        if (st.ended) break;
        if (st.hasMark) {
          const tiles = [...document.querySelectorAll('.choices > button')];
          if (tiles.length && last !== tiles[0]) {
            last = tiles[0];
            counts.push(tiles.length);
            const emojis = tiles.map((t) => t.textContent.trim());
            if (new Set(emojis).size !== emojis.length) dup.push(emojis.join(' '));
            const stage = document.querySelector('.stage').getBoundingClientRect();
            const bad = tiles.filter((t) => { const b = t.getBoundingClientRect(); return b.right > innerWidth + 1 || b.left < -1; }).length;
            vis.push(bad);
          }
          const c = document.querySelector('[data-test-correct]');
          if (c) c.dispatchEvent(new MouseEvent('click', { bubbles: true }));
          await sleep(30);
        } else if (st.hasSolver) { LT.test.solve(); await sleep(30); } else await sleep(15);
      }
    }
    E.stop();
    const g = LT.games['erstes-lesen'];
    const words = g.wordsFor ? g.wordsFor(1, {}).length : null;
    return { counts, dup, vis, words };
  });
  add('jede Aufgabe zeigt drei Bilder (3 Läufe, auch mit Reise-Paket)', r.counts.length >= 9 && r.counts.every((n) => n === 3), JSON.stringify(r.counts));
  add('die drei Bilder sind verschieden', !r.dup.length, r.dup.join(' | '));
  add('Auswahlbilder liegen im Bildschirm (Spielfeld 1180×820)', r.vis.every((n) => n === 0), JSON.stringify(r.vis));
  add('genug Wörter/Bilder in der Stufe (≥ 3 für Ziel + 2 Ablenker)', r.words >= 3, String(r.words));
  // Layout 375×667 und iPad
  for (const [name, viewport] of [['iPhone 375×667', { width: 375, height: 667 }], ['iPad 1024×768', { width: 1024, height: 768 }], ['Handy quer 667×375', { width: 667, height: 375 }]]) {
    const p2 = await boot(env, { viewport });
    const l = await p2.evaluate(async () => {
      const sleep = (ms) => new Promise((x) => setTimeout(x, ms));
      const o = { n: 0, over: [], cut: [] };
      for (let k = 0; k < 4; k++) {
        LT.engine.stop(); await sleep(40);
        LT.test.start('erstes-lesen', 1);
        const t0 = performance.now();
        while (performance.now() - t0 < 15000 && !document.querySelector('.choices > button')) await sleep(15);
        await sleep(300);
        const tiles = [...document.querySelectorAll('.choices > button')];
        o.n = Math.max(o.n, tiles.length);
        if (document.documentElement.scrollWidth > innerWidth + 1) o.over.push(document.documentElement.scrollWidth);
        tiles.forEach((t) => { const b = t.getBoundingClientRect(); if (b.right > innerWidth + 1 || b.left < -1 || b.width < 60) o.cut.push(Math.round(b.left) + '..' + Math.round(b.right) + ' w' + Math.round(b.width)); });
        const card = document.querySelector('.lesen-card');
        if (card) { const b = card.getBoundingClientRect(); if (b.right > innerWidth + 1 || b.left < -1) o.cut.push('Lesekarte ragt heraus'); }
        // Bilder dürfen nicht übereinanderliegen
        for (let i = 0; i < tiles.length; i++) for (let j = i + 1; j < tiles.length; j++) {
          const a = tiles[i].getBoundingClientRect(), b = tiles[j].getBoundingClientRect();
          if (a.left < b.right - 2 && b.left < a.right - 2 && a.top < b.bottom - 2 && b.top < a.bottom - 2) o.cut.push('Bilder überlappen');
        }
      }
      LT.engine.stop();
      return o;
    });
    add(`Layout ${name}: drei Bilder, kein seitlicher Überlauf, nichts überlappt`, l.n === 3 && !l.over.length && !l.cut.length, JSON.stringify(l));
  }
  return out;
}

module.exports = (part) => ({ eltern, layout, buchstaben, erstes })[part];
