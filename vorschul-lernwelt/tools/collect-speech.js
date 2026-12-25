#!/usr/bin/env node
/* Sammelt ALLE Sätze, die die App sprechen kann: spielt jedes Spiel auf jeder
   Stufe mehrfach (mit gelegentlichen Fehlversuchen für Hilfe-Texte), spielt
   jede Station von Flos Reise (Teil 1 und 2, mit den params der Station – z. B.
   Buchstabenpakete) und geht die App-Bildschirme durch (Weltkarte, Inseln, Album,
   Tagesabenteuer, Reise, Pausen, Flo antippen). Aufgezeichnet werden LT.speech.say
   und die Vorlese-Texte der Kacheln; dazu kommen die festen Listen
   LT.reise.speechTexts(), LT.kino.speechTexts(), LT.wissen.bookTexts(), je Spiel
   LT.games[id].speechTexts() und LT.s2.abcTexts() (Anlauttabelle) u. a.

   Aufruf:
     node tools/collect-speech.js --repeat=20 --out=said.json
     --game=a,b       nur diese Spiele (auch nur deren Reise-Stationen)
     --no-games       freies Spielen überspringen
     --no-reise       Reise-Stationen überspringen   (--reise-repeat=2: Runden je Station)
     --no-app         App-Bildschirme und feste Listen überspringen
     --no-lists       feste Satzlisten der Spiele (speechTexts) überspringen – nur wirklich Gesprochenes
     --merge          vorhandene --out-Datei ergänzen statt neu anlegen
   Ergebnis: { "Text": ["spiel-id" | "app", …] }
   Weiter: node tools/build-voice.js missing --in=said.json --wav=… --out=jobs.json */
const path = require('path');
const fs = require('fs');
const { chromium } = require('playwright');
const args = Object.fromEntries(process.argv.slice(2).map((a) => { const i = a.indexOf('='); return i < 0 ? [a.replace(/^--/, ''), true] : [a.slice(0, i).replace(/^--/, ''), a.slice(i + 1)]; }));
const ROOT = path.resolve(__dirname, '..');
const URL = 'file://' + path.join(ROOT, 'index.html') + '?test';
const REPEAT = Number(args.repeat || 10);
const REISE_REPEAT = Number(args['reise-repeat'] || 2);
const OUT = path.resolve(args.out || path.join(ROOT, 'tools/speech-texts.json'));

const HOOK = () => {
  window.__said = window.__said || new Set();
  const norm = (t) => String(t == null ? '' : t).replace(/\s+/g, ' ').trim();
  const add = (t) => { t = norm(t); if (t) window.__said.add(t); };
  const S = window.LT.speech;
  if (!S.__hooked) {
    const orig = S.say.bind(S);
    S.say = (t, o) => { add(t); return orig(t, o); };
    S.__hooked = true;
    const origTile = window.LT.ui.tile;
    window.LT.ui.tile = function (c, o) { if (o && o.say) add(o.say); return origTile.apply(this, arguments); };
  }
};

(async () => {
  const browser = await chromium.launch();
  const page = await (await browser.newContext({ viewport: { width: 1180, height: 820 } })).newPage();
  const load = async () => { await page.goto(URL); await page.waitForFunction(() => window.LT && window.LT.test && window.LT.games && window.LT.app); await page.evaluate(HOOK); };
  await load();
  // Ergebnis: { "Text": ["spiel-id", ...] } – damit die Aufnahmen später je Spiel gepackt werden können
  const all = new Map(Object.entries(fs.existsSync(OUT) && args.merge ? JSON.parse(fs.readFileSync(OUT, 'utf8')) : {}));
  const save = () => fs.writeFileSync(OUT, JSON.stringify(Object.fromEntries(Array.from(all.entries()).sort())));
  // Spiele ab Klasse 5 werden nicht gespielt und bekommen keine Aufnahmen (das Kind liest selbst; Vorlesen nur auf Tipp mit der Gerätestimme)
  const games = await page.evaluate(() => window.LT.gameOrder.filter((id) => !(window.LT.games[id].grade >= 5)).map((id) => ({ id, levels: window.LT.games[id].levels })));
  const wanted = args.game ? String(args.game).split(',') : null;
  const flush = async (tag) => {
    for (const t of await page.evaluate(() => { const a = Array.from(window.__said || []); if (window.__said) window.__said.clear(); return a; })) {
      const g = all.get(t) || [];
      if (!g.includes(tag)) g.push(tag);
      all.set(t, g);
    }
  };

  /** Eine laufende Runde automatisch zu Ende spielen (manchmal erst falsch tippen). */
  async function playRound(r) {
    const t0 = Date.now();
    let idle = 0;
    while (Date.now() - t0 < 40000) {
      const st = await page.evaluate(() => window.LT.test.state());
      if (st.ended) break;
      if (st.hasMark) {
        // manchmal erst falsch tippen (Erklärung, Denkanstoß, Vormachen), bis zu 3×
        const wrongs = r % 2 === 0 ? Math.floor(Math.random() * 4) : 0;
        for (let w = 0; w < wrongs; w++) {
          await page.evaluate(() => {
            const mark = document.querySelector('[data-test-correct]');
            const box = mark && mark.parentElement;
            const cands = box ? Array.from(box.children).filter((n) => n !== mark && n.tagName === 'BUTTON' && !n.classList.contains('is-wrong') && !n.classList.contains('is-out')) : [];
            if (cands.length) cands[Math.floor(Math.random() * cands.length)].click();
          });
          await page.waitForTimeout(120);
        }
        await page.evaluate(() => { const n = document.querySelector('[data-test-correct]'); if (n) n.dispatchEvent(new MouseEvent('click', { bubbles: true })); });
        idle = 0;
      } else if (st.hasSolver) { await page.evaluate(() => window.LT.test.solve()); idle = 0; } else idle++;
      await page.waitForTimeout(50);
      if (idle > 300) break;
    }
  }

  // 1) Freies Spielen: jedes Spiel, jede Stufe.
  // Film-Spiele (film-*, Flos Kino) laufen im Testmodus ohne Video: Plakat → Quiz → „Fertig“ (markiert).
  if (!args['no-games']) {
    for (const g of games.filter((x) => !wanted || wanted.includes(x.id))) {
      const before = all.size;
      for (let lv = 1; lv <= g.levels; lv++) {
        for (let r = 0; r < REPEAT; r++) {
          try {
            await page.evaluate(([id, l]) => window.LT.test.start(id, l), [g.id, lv]);
            await playRound(r);
            await page.evaluate(() => window.LT.engine.stop());
          } catch (e) { await load(); }
        }
      }
      await flush(g.id);
      console.log(`${g.id.padEnd(18)} +${all.size - before} (gesamt ${all.size})`);
      save();
    }
  }

  // 1b) Feste Satzlisten der Spiele: LT.games[id].speechTexts() (alle Ausprägungen zusammengesetzter
  //     Sätze, z. B. Uhr, Lesedetektiv) und die Anlauttabelle LT.s2.abcTexts() (ABC-Entdecker)
  if (!args['no-lists']) {
    const before = all.size;
    const fixed = await page.evaluate(() => {
      const LT = window.LT;
      const out = {};
      Object.entries(LT.games).filter(([, g]) => !(g.grade >= 5)).forEach(([id, g]) => { if (typeof g.speechTexts === 'function') { try { out[id] = g.speechTexts(); } catch (e) { out[id] = []; } } });
      if (LT.s2 && typeof LT.s2.abcTexts === 'function') out.buchstaben = (out.buchstaben || []).concat(LT.s2.abcTexts());
      return out;
    });
    for (const [id, list] of Object.entries(fixed).filter(([id]) => !wanted || wanted.includes(id))) {
      await page.evaluate((l) => l.forEach((t) => window.__said.add(String(t).replace(/\s+/g, ' ').trim())), list);
      await flush(id);
    }
    console.log(`${'Spiel-Satzlisten'.padEnd(18)} +${all.size - before} (gesamt ${all.size})`);
    save();
  }

  // 2) Flos Reise: jede Station so starten wie nach dem Antippen (Stufe, params, Deckel)
  //    und zu Ende spielen – erfasst Sätze, die nur mit den params einer Station entstehen
  //    (z. B. Buchstabenpakete MAOL/SIEU/…) und die Rundenende-Ansagen der Reise.
  if (!args['no-reise']) {
    const stations = await page.evaluate(() => {
      const R = window.LT.reise;
      if (!R || !R.test || !R.test.chapters) return [];
      return ['reise', 'schule'].flatMap((j) => { try { return R.test.chapters(j).flatMap((c) => c.stations.filter((s) => s.game).map((s) => ({ key: s.key, game: s.game, jid: j }))); } catch (e) { return []; } });
    });
    const before = all.size;
    for (const s of stations.filter((x) => !wanted || wanted.includes(x.game))) {
      for (let r = 0; r < REISE_REPEAT; r++) {
        try {
          const ok = await page.evaluate(([k, j]) => window.LT.reise.test.startKey(k, j), [s.key, s.jid]);
          if (ok) await playRound(r);
          await page.evaluate(() => window.LT.engine.stop());
        } catch (e) { await load(); }
      }
      await flush(s.game);
    }
    console.log(`${'Reise-Stationen'.padEnd(18)} +${all.size - before} (${stations.length} Stationen, gesamt ${all.size})`);
    save();
  }

  if (!args['no-app']) {
    const before = all.size;
    const tap = () => page.evaluate(() => { try { if (window.LT.ui.onMascotTap) window.LT.ui.onMascotTap(); } catch (e) {} });
    const closeOverlays = () => page.evaluate(() => document.querySelectorAll('.overlay').forEach((o) => o.remove()));
    // App-Bildschirme (Start, Welten, Album, Pause …), jeweils auch Flo antippen
    await page.evaluate(() => { window.LT.app.showHome(); });
    await page.waitForTimeout(500);
    await tap();
    for (const a of await page.evaluate(() => window.LT.areas.map((x) => x.id))) {
      await page.evaluate((id) => window.LT.app.showArea(id), a);
      await page.waitForTimeout(80);
      await tap();
      await page.evaluate((id) => window.LT.app.showArea(id), a); // zweiter Besuch (z. B. Kino: „Welchen Film …?“)
    }
    // Sticker-Album: gesammelte und noch fehlende Sticker antippen
    await page.evaluate(() => { window.LT.app.showAlbum(); document.querySelectorAll('.album-screen button.sticker').forEach((b) => b.click()); });
    await tap();
    await page.waitForTimeout(80);
    // Tagesabenteuer: Kiste vor, beim und nach dem Öffnen
    await page.evaluate(async () => {
      const LT = window.LT, A = LT.app, P = LT.progress;
      const wait = (ms) => new Promise((r) => setTimeout(r, ms));
      A.showHome();
      const chest = () => document.querySelector('.daily .chest');
      if (chest()) chest().click();
      const adv = P.profile && P.profile.adventure;
      if (adv && adv.games && adv.games.length) {
        adv.done = adv.games.map(() => true); adv.rewarded = false;
        A.showHome(); await wait(500);
        if (chest()) chest().click();
        document.querySelectorAll('.overlay').forEach((o) => o.remove());
        A.showHome();
        if (chest()) chest().click();
      }
    });
    await closeOverlays();
    // Flos Reise: beide Teile ansehen, Flo antippen, Kapitel für Kapitel weiterschalten
    await page.evaluate(async () => {
      const LT = window.LT, R = LT.reise;
      if (!R || !R.show) return;
      const wait = (ms) => new Promise((r) => setTimeout(r, ms));
      const look = async (jid) => {
        try { R.show({ journey: jid }); } catch (e) { return; }
        await wait(60);
        try { if (LT.ui.onMascotTap) LT.ui.onMascotTap(); } catch (e) {}
        const flo = document.querySelector('.reise-flo'); if (flo) flo.click();
        document.querySelectorAll('.overlay').forEach((o) => o.remove());
      };
      await look('reise'); await look('schule'); // Teil 2 noch gesperrt
      if (!R.test) return;
      for (const jid of ['reise', 'schule']) {
        if (jid === 'schule' && R.test.completePart1) R.test.completePart1();
        const n = (R.test.chapters(jid) || []).length;
        for (let i = 0; i < n; i++) { R.test.completeChapter(i, jid); await look(jid); }
      }
    });
    await closeOverlays();
    // Bewegungspausen (zufällige Übung) mehrfach, Zeitlimit, Startbildschirm
    for (let i = 0; i < 40; i++) { await page.evaluate(() => { window.LT.app.showPause(() => {}); document.querySelectorAll('.overlay').forEach((o) => o.remove()); }); }
    await page.evaluate(() => { try { window.LT.app.showLimit(); } catch (e) {} document.querySelectorAll('.overlay').forEach((o) => o.remove()); });
    await page.evaluate(() => {
      const LT = window.LT;
      const say = (t) => LT.speech.say(t);
      // Texte aus app.js mit Platzhaltern – für alle möglichen Werte
      for (let n = 1; n <= LT.stickers.length + 10; n++) say(`Du hast schon ${n} Sticker gesammelt!`);
      LT.stickers.forEach((st) => { say(st.name); say(`Hurra! Du hast das Tagesabenteuer geschafft! Du bekommst einen Bonus-Sticker: ${st.name}!`); });
      LT.areas.filter((a) => !(a.grade >= 5)).forEach((a) => { say(a.hello); say(a.hello + ' Tippe auf ein Spiel!'); }); // ab Klasse 5 keine Aufnahmen (Gerätestimme)
      say('Hallo! Ich bin Flo, der Fuchs. Schön, dass du da bist! Wohin wollen wir heute reisen?');
      say('Hurra! Du hast das Tagesabenteuer geschafft!');
      say('Was möchtest du spielen?');
      say('Welchen Film möchtest du sehen?');
      // Elternbereich: „Testen“ der Vorlesestimme und des Sprechtempos
      say('Hallo! Ich bin Flo, der Fuchs. So klinge ich.');
      say('So schnell spreche ich jetzt.');
      // Flos Reise (Teil 1 und Teil 2 „Schulabenteuer“: Kapitel, Geschichten, Tipps) und Forscherbuch
      if (LT.reise && LT.reise.speechTexts) LT.reise.speechTexts().forEach(say);
      // Flos Kino: Film-Einleitungen (auch mit „Tippe auf den großen Knopf …“), Quizfragen,
      // Antworten, Erklärungen, Denkanstöße, Musterlösungen und Kino-Sätze (auch die,
      // die nur ohne ?test vorkommen: Plakat, Pause, „kommt bald“)
      if (LT.kino && LT.kino.speechTexts) LT.kino.speechTexts().forEach(say);
      (LT.engine.STRETCH_SAY || []).forEach(say);
      (LT.engine.DEMO_SAY || []).forEach(say);
      // Wort-Einführung („Das ist der Hund.“, „Maus fängt mit M an.“)
      if (LT.vocab && LT.vocab.speechTexts) LT.vocab.speechTexts().forEach(say);
      if (LT.wissen && LT.wissen.bookTexts) LT.wissen.bookTexts().forEach(say);
    });
    await page.evaluate(() => { window.LT.app.showSplash(); });
    await page.waitForTimeout(80);
    await page.evaluate(() => { const b = document.querySelector('.splash .btn'); if (b) b.click(); });
    await page.waitForTimeout(80);
    await flush('app');
    console.log(`${'App-Bildschirme'.padEnd(18)} +${all.size - before} (gesamt ${all.size})`);
    save();
  }
  console.log('Gesamt:', all.size, 'Zeichen:', Array.from(all.keys()).join(' ').length);
  await browser.close();
})();
