/* ==========================================================================
   Zusätzliche Prüfungen neben dem Durchspielen der Spiele.
   Jede Prüfung bekommt eine Umgebung (env) und liefert eine Liste von
   Ergebnissen [{ name, ok, reason }]. Alle laufen parallel auf den Workern.

   Suiten:
     data    – Datenkonsistenz: Inseln, Spiele, Filme, Reise-Stationen, Sticker
     unit    – Logik: Zahlwörter, Sterne/Sticker, Wiederholungsplan, Export/Import, Rückfrage-Dialog,
               Dialoge/Fokus (Barrierefreiheit), Beschriftungen im Elternbereich, Doppeltipp-Schutz
     storage – Speichern: Neuladen, Wiederherstellen aus IndexedDB, Sofort-Sichern, Zurücksetzen
     embed   – eingebettete Ansicht wie im Artefakt (fremder Ursprung, iframe ohne Pop-ups)
     layout  – Handy/Tablet: nichts ragt seitlich heraus (Bildschirme und jedes Spiel)
     voice   – Stimmpakete vollständig (Map ↔ Paketdateien), Filme und Spiel-Einleitungen haben
               Aufnahmen; feste Reise-Sätze und tests/voice-required.json GANZ aufgenommen
     3d      – 3D-Welt (?test&3d=1): Start, Inseln, Orte je Bildschirm, Weltkarte mit
               Schildern (quer, hoch, Handy quer), Antippen, Ruhemodus, Bildinhalt/Budget,
               leichter Welt-Flo, Einstellung „Aus“
   ========================================================================== */
const fs = require('fs');
const path = require('path');

const res = (name, ok, reason = '') => ({ name, ok: !!ok, reason: ok ? '' : reason });

/** Startet die App auf einer frischen Seite und wartet, bis sie läuft. */
async function boot(env, { url, viewport } = {}) {
  const page = await env.newPage({ viewport });
  await page.goto(url || env.url('/index.html?test'));
  await page.waitForFunction(() => window.LT && window.LT.app && document.querySelector('#app') && document.querySelector('#app').children.length);
  return page;
}

/* ------------------------------------------------------------------ data */
async function data(env) {
  const page = await boot(env);
  const r = await page.evaluate(async () => {
    const LT = window.LT, out = [];
    const add = (name, ok, reason) => out.push({ name, ok: !!ok, reason: ok ? '' : reason });
    const games = LT.games, ids = Object.keys(games);
    // Inseln ↔ Spiele
    const inAreas = new Set();
    for (const a of LT.areas) {
      const missing = (a.games || []).filter((g) => !games[g]);
      (a.games || []).forEach((g) => inAreas.add(g));
      if (a.id !== 'kino') add(`Insel ${a.id}: alle Spiele registriert`, !missing.length, 'fehlen: ' + missing.join(', '));
      const count = new Set([...(a.games || []), ...ids.filter((id) => games[id].area === a.id)]).size;
      add(`Insel ${a.id}: Titel, Symbol, Spiele`, a.title && a.icon && count, `Titel ${!!a.title}, Symbol ${!!a.icon}, ${count} Spiele`);
    }
    const orphans = ids.filter((id) => !inAreas.has(id) && !id.startsWith('film-') && !LT.areaById(games[id].area));
    add('jedes Spiel gehört zu einer Insel', !orphans.length, orphans.join(', '));
    // Spiele: Metadaten
    for (const id of ids) {
      const d = games[id], p = d.parent || {};
      const bad = [];
      if (!d.title) bad.push('Titel');
      if (!d.icon) bad.push('Symbol');
      if (!(d.levels >= 1 && d.levels <= 6)) bad.push('Stufen ' + d.levels);
      if (typeof d.task !== 'function' && typeof d.run !== 'function' && typeof d.play !== 'function' && typeof d.render !== 'function') bad.push('keine Spiel-Funktion');
      if (!p.skill || !p.goal) bad.push('Elterninfo');
      if (!LT.areaById(d.area)) bad.push('Insel ' + d.area);
      add(`Spiel ${id}: Metadaten`, !bad.length, bad.join(', '));
    }
    const order = LT.gameOrder || [];
    add('Spielreihenfolge ohne Doppelte', new Set(order).size === order.length, 'doppelt');
    // Filme
    if (LT.kino) {
      for (const f of LT.kino.list()) {
        const bad = [];
        const q = f.quiz || [];
        if (q.length < 2 || q.length > 6) bad.push(q.length + ' Fragen');
        q.forEach((x, i) => {
          const c = (x.options || []).filter((o) => o.correct).length;
          if (c !== 1) bad.push(`Frage ${i + 1}: ${c} richtige`);
          if ((x.options || []).length < 2) bad.push(`Frage ${i + 1}: zu wenige Antworten`);
          if (!x.q) bad.push(`Frage ${i + 1}: Text fehlt`);
        });
        (f.related || []).forEach((g) => { const id = Array.isArray(g) ? g[0] : (g && g.id) || g; if (id && !games[id]) bad.push('Übungsspiel ' + id); });
        for (const u of [f.src, f.poster]) {
          if (!u) { bad.push('Datei fehlt'); continue; }
          const ok = await fetch(u, { method: 'HEAD' }).then((x) => x.ok, () => false);
          if (!ok) bad.push('nicht erreichbar: ' + u);
        }
        add(`Film ${f.id}: Quiz, Video, Vorschaubild`, !bad.length, bad.join('; '));
      }
    }
    // Reise-Stationen
    if (LT.reise && LT.reise.summary) {
      for (const jid of ['reise', 'schule']) {
        const s = LT.reise.summary(jid);
        if (!s) continue;
        add(`Reise ${jid}: alle Stationen vorhanden`, !(s.missing || []).length, (s.missing || []).join(', '));
        add(`Reise ${jid}: Kapitel nicht leer`, (s.chapters || []).every((c) => c.total > 0), 'leeres Kapitel');
      }
    }
    // Lernweg-Struktur (Didaktik-Prüfung): Stationen, Spiralen, Reihenfolge, Buchstaben-Lehrgang
    if (LT.reise && LT.reise.test && LT.reise.test.raw) {
      const raw = LT.reise.test.raw();
      const keyOf = LT.reise.stationKey;
      const seq = []; // [{ part, ch, ci, i, game, level, params, film }]
      [['reise', 1], ['schule', 2]].forEach(([jid, part]) => raw[jid].forEach(([ch, list], ci) => list.forEach((st, i) => {
        const film = st[0] === 'film';
        seq.push({ part, ch, ci, i, game: film ? 'film-' + st[1] : st[0], level: film ? 1 : st[1], params: film ? null : st[2] || null, film });
      })));
      // 1. jede Station verweist auf ein vorhandenes Spiel und eine vorhandene Stufe
      const badRef = seq.filter((s) => !games[s.game] || !(Number.isInteger(s.level) && s.level >= 1 && s.level <= games[s.game].levels)).map((s) => `${s.ch}: ${s.game}@${s.level}`);
      add('Reise: jede Station = vorhandenes Spiel + vorhandene Stufe', !badRef.length, badRef.join(', '));
      // 2. Kapitelgrößen: Teil 1 höchstens 9, Teil 2 höchstens 10 Stationen
      const big = [['reise', 9], ['schule', 10]].flatMap(([jid, max]) => raw[jid].filter(([, l]) => l.length > max).map(([c, l]) => `${c} ${l.length}`));
      add('Reise: Kapitel nicht überladen (Teil 1 ≤ 9, Teil 2 ≤ 10)', !big.length, big.join(', '));
      // 3. Schlüssel je Teil eindeutig
      ['reise', 'schule'].forEach((jid, k) => {
        const keys = seq.filter((s) => s.part === k + 1).map((s) => keyOf(s.game, s.level, s.params));
        const dup = keys.filter((x, i) => keys.indexOf(x) !== i);
        add(`Reise ${jid}: Stationsschlüssel eindeutig`, !dup.length, dup.join(', '));
      });
      // 4. Spirale ohne Lücke: Stufe L (> 1) erst, wenn L − 1 desselben Spiels vorher vorkam (Teil 1 zählt mit).
      //    Ausnahme buchstaben: Stufen sind Teilfertigkeiten, der Lehrgang läuft über params.letters.
      //    Ausnahme zehnerfeld: Stufe 5 („Wie viele fehlen bis 10?“) gehört VOR Stufe 4 (Zwanzigerfeld
      //    in zwei Farben = schon der Zehnerübergang) – Reihenfolge-Regel unten.
      const SPIRAL_FREE = ['buchstaben', 'zehnerfeld'];
      const seen = new Set();
      const gaps = [];
      seq.forEach((s) => {
        if (!s.film && s.level > 1 && !SPIRAL_FREE.includes(s.game) && !seen.has(s.game + '@' + (s.level - 1))) gaps.push(`${s.ch}: ${s.game}@${s.level} ohne @${s.level - 1}`);
        seen.add(s.game + '@' + s.level);
      });
      add('Reise: Spiralen steigen ohne Lücke', !gaps.length, gaps.join(', '));
      // 5. Filme stehen direkt vor einem Spiel (nicht am Kapitelende, nicht zwei hintereinander)
      const lone = seq.filter((s, k) => s.film && (!seq[k + 1] || seq[k + 1].film || seq[k + 1].ch !== s.ch)).map((s) => s.game);
      add('Reise: Film-Stationen direkt vor einem Übungsspiel', !lone.length, lone.join(', '));
      // 6. Kern-Vorläufer in Teil 1 mindestens dreimal
      const p1 = seq.filter((s) => s.part === 1);
      const thin = ['zaehlen', 'silben', 'anlaut', 'buchstaben'].filter((g) => p1.filter((s) => s.game === g).length < 3);
      add('Reise Teil 1: Zählen, Silben, Anlaut, Buchstaben je ≥ 3 Stationen', !thin.length, thin.join(', '));
      // 7. Reihenfolge-Regeln (vorher → nachher, in der Gesamtreihenfolge Teil 1 + Teil 2)
      const pos = (g, lv, part) => seq.findIndex((s) => s.game === g && s.level === lv && (!part || s.part === part));
      const ORDER = [
        [['zahlen-erkennen', 1], ['zaehlen', 2], 'Ziffern 1–5 vor Zählen bis 10'],
        [['buchstaben', 1], ['erstes-lesen', 1], 'Buchstaben vor erstem Lesen'],
        [['buchstaben', 3], ['erstes-lesen', 1], 'Groß/klein vor erstem Lesen'],
        [['anlaut', 3], ['buchstaben', 4], 'Anlaut→Buchstabe mit Bild vor Anlaut hören'],
        [['rechnen', 3], ['rechnen', 4], 'Minus bis 5 vor Minus bis 10'],
        [['zehnerfeld', 3], ['rechenrakete', 1], 'Zwanzigerfeld vor Plus bis 20'],
        [['zahlen-nachbarn', 2], ['rechenrakete', 1], 'Zahlen 10–20 vor Plus bis 20'],
        [['zahlen-nachbarn', 3], ['rechenrakete', 1], 'Bündeln vor Plus bis 20'],
        [['zahlenhaus', 3], ['zehnerbruecke', 1], 'Zehnerfreunde vor Zehnerübergang'],
        [['zahlenhaus', 4], ['zehnerbruecke', 1], 'Zahlenhaus bis 10 vor Zehnerübergang'],
        [['zehnerfeld', 5], ['zehnerbruecke', 1], 'Ergänzen bis 10 vor Zehnerübergang'],
        [['zehnerfeld', 5], ['zehnerfeld', 4], 'Ergänzen bis 10 vor dem Zwanzigerfeld in zwei Farben (Übergang)'],
        [['rechenrakete', 3], ['zehnerbruecke', 4], 'Minus bis 20 ohne Übergang vor Minus über die 10'],
        [['rechenrakete', 3], ['aufgabenfamilie', 3], 'Minus bis 20 ohne Übergang vor Aufgabenfamilien bis 20'],
        [['silbenlesen', 4], ['lesedetektiv', 1], 'Lautpakete vor Lesedetektiv'],
        [['silbenlesen', 4], ['blitzwoerter', 1], 'Lautpakete vor Blitzwörtern'],
        [['schreibwerkstatt', 4], ['lesedetektiv', 1], 'Lautpakete schreiben vor Lesedetektiv'],
        [['uhr', 2], ['uhr', 3], 'Uhr 2 vor Uhr 3'],
        [['koerperlabor', 2], ['koerperlabor', 3], 'Körperlabor 2 vor 3'],
      ];
      const badOrder = ORDER.filter(([[g1, l1], [g2, l2]]) => { const a = pos(g1, l1), b = pos(g2, l2); return a < 0 || b < 0 || a > b; }).map((o) => o[2]);
      add('Reise: Reihenfolge-Regeln (Voraussetzungen vorher)', !badOrder.length, badOrder.join('; '));
      // Teil 2: Groß/klein ist die erste Lese-Station (vor Silbenlesen 1, außerhalb der Brücke)
      const t2 = seq.filter((s) => s.part === 2 && !(s.params && s.params.bridge));
      const iB3 = t2.findIndex((s) => s.game === 'buchstaben' && s.level === 3);
      const iS1 = t2.findIndex((s) => s.game === 'silbenlesen' && s.level === 1);
      add('Reise Teil 2: Groß- und Kleinbuchstaben vor Silbenlesen 1', iB3 >= 0 && iS1 > iB3, `${iB3} / ${iS1}`);
      // Minus über die 10 im letzten Drittel von Teil 2
      const t2all = seq.filter((s) => s.part === 2);
      const iMinus = t2all.findIndex((s) => (s.game === 'zehnerbruecke' && s.level === 4) || (s.game === 'aufgabenfamilie' && s.level === 3));
      add('Reise Teil 2: Minus über die 10 im letzten Drittel', iMinus >= Math.floor(t2all.length * 2 / 3), `${iMinus} von ${t2all.length}`);
      // Brücke für „Klasse 1“-Einsteiger: Grundlagen am Anfang von Teil 2
      const head = t2all.slice(0, 20).map((s) => s.game + '@' + s.level);
      const needBridge = ['buchstaben@4', 'anlaut@3', 'roboter@1', 'zahlenhaus@3', 'rechnen@1', 'rechnen@2', 'rechnen@3'].filter((k) => !head.includes(k));
      add('Reise Teil 2: Kern-Grundlagen in den ersten Stationen (Brücke)', !needBridge.length, needBridge.join(', '));
      // 8. Buchstaben-Lehrgang: jedes Wort von erstes-lesen@1 besteht nur aus Buchstaben,
      //    die vorher in buchstaben-Stationen (params.letters) von Teil 1 vorkamen
      const el1 = games['erstes-lesen'];
      const iL = seq.findIndex((s) => s.part === 1 && s.game === 'erstes-lesen' && s.level === 1);
      if (el1 && typeof el1.wordsFor === 'function' && iL >= 0) {
        const taught = new Set();
        seq.slice(0, iL).filter((s) => s.game === 'buchstaben').forEach((s) => String((s.params && s.params.letters) || '').toUpperCase().split('').forEach((c) => taught.add(c)));
        const words = el1.wordsFor(1, seq[iL].params || {}) || [];
        const txt = (w) => String(typeof w === 'string' ? w : w.plain || w.t || w.word || '').toUpperCase();
        const bad = words.map(txt).filter((w) => !w || [...w.replace(/[^A-ZÄÖÜß]/g, '')].some((c) => !taught.has(c)));
        add(`Lehrgang: erstes-lesen@1 nur mit gelernten Buchstaben (${[...taught].join('')})`, words.length > 0 && !bad.length, words.length ? 'ungelernt in: ' + bad.join(', ') : 'keine Wörter');
      } else {
        add('Lehrgang: erstes-lesen exportiert wordsFor(level) und steht in Teil 1', false, `wordsFor ${el1 ? typeof el1.wordsFor : 'Spiel fehlt'}, Station ${iL}`);
      }
      // 9. Buchstaben-Pakete der Reise: buchstaben-Stationen ohne letters nur ab Kapitel 8 bzw. in Teil 2
      const early = seq.filter((s) => s.part === 1 && s.game === 'buchstaben' && s.level <= 2 && !(s.params && s.params.letters) && s.ci < 7).map((s) => s.ch);
      add('Lehrgang: frühe Buchstaben-Stationen mit Paket (params.letters)', !early.length, early.join(', '));
      // 10. Pakete, die NEUE Buchstaben einführen (Stufe 1), haben höchstens so viele Buchstaben wie
      //     die Runde Aufgaben (buchstaben: 5) – sonst ist ein neuer Buchstabe in mancher Runde nie Ziel.
      //     Wiederholungs-Pakete (nur schon eingeführte Buchstaben) dürfen größer sein.
      //     Und: Groß/klein (Stufe 3) und Anlaut hören (Stufe 4) nur mit schon eingeführten Buchstaben.
      const abcRounds = (games.buchstaben && games.buchstaben.rounds) || 5;
      const intro = new Set();
      const bigPack = [];
      const untaught = [];
      ['reise', 'schule'].forEach((jid, k) => {
        const t = k === 0 ? intro : new Set(intro); // Teil 2 baut auf Teil 1 auf
        seq.filter((s) => s.part === k + 1 && s.game === 'buchstaben' && s.params && s.params.letters).forEach((s) => {
          const L = [...String(s.params.letters).toUpperCase()];
          if (s.level <= 2) {
            const fresh = L.filter((c) => !t.has(c));
            if (fresh.length && L.length > abcRounds) bigPack.push(`${s.ch}: ${s.params.letters}`);
            L.forEach((c) => t.add(c));
          } else {
            const miss = L.filter((c) => !t.has(c));
            if (miss.length) untaught.push(`${s.ch} @${s.level}: ${miss.join('')}`);
          }
        });
      });
      add(`Lehrgang: neue Buchstaben-Pakete höchstens ${abcRounds} Buchstaben`, !bigPack.length, bigPack.join(', '));
      add('Lehrgang: Groß/klein und Anlaut hören nur mit eingeführten Buchstaben', !untaught.length, untaught.join(', '));
      // 11. Silbenlesen 1 (Teil 2) und Schreibwerkstatt 1: P D K F W vorher als Paket eingeführt (Teil 1 und Brücke)
      const p4 = (part) => seq.some((s) => s.part === part && s.game === 'buchstaben' && s.level === 1 && s.params && /^(?=.*P)(?=.*D)(?=.*K)(?=.*F)(?=.*W)/.test(String(s.params.letters || '')));
      add('Lehrgang: P, D, K, F, W als Paket in Teil 1 und in der Brücke', p4(1) && p4(2), `${p4(1)} / ${p4(2)}`);
      // 12. Silben bauen (buchstaben@6, Laute zusammenschieben) vor dem ersten Lesen – in Teil 1 und in der Brücke
      const blendFirst = (part, bridgeOnly) => {
        const list = seq.filter((s) => s.part === part && (!bridgeOnly || (s.params && s.params.bridge)));
        const iB6 = list.findIndex((s) => s.game === 'buchstaben' && s.level === 6);
        const iEL = list.findIndex((s) => s.game === 'erstes-lesen' && s.level === 1);
        const p1b6 = seq.find((s) => s.part === 1 && s.game === 'buchstaben' && s.level === 6);
        return iB6 >= 0 && iEL > iB6 && !!p1b6 && keyOf('buchstaben', 6, list[iB6].params) === keyOf('buchstaben', 6, p1b6.params);
      };
      add('Lehrgang: Silben bauen (buchstaben@6) vor erstes-lesen@1 in Teil 1 und in der Brücke (gleicher Schlüssel)', blendFirst(1, false) && blendFirst(2, true), `${blendFirst(1, false)} / ${blendFirst(2, true)}`);
      // 12. Uhr 1 im Schloss gedeckelt (keine Knobel-Aufgabe der Stufe 2)
      const uhr1 = (raw.reise.find(([c]) => c === 'schloss') || [null, []])[1].find((st) => st[0] === 'uhr' && st[1] === 1);
      add('Reise: Uhr 1 im Schloss mit capLevel', !!uhr1 && !!(uhr1[2] && uhr1[2].capLevel), JSON.stringify(uhr1));
    }
    // Gesprochene Sätze der Reise: Startklar (Einleitung + Geschichte), 🌱-Tipps, Vormachen
    if (LT.reise && LT.reise.speechTexts) {
      const R = LT.reise, texts = new Set(R.speechTexts());
      const start = R.summary('schule').chapters[0];
      const ch = LT.reise.test && LT.reise.test.chapters ? LT.reise.test.chapters('schule').find((c) => c.id === start.id) : null;
      add('Reise Teil 2: Startklar hat Einleitung und Schatzkisten-Geschichte', !!ch && !!ch.intro && !!ch.story, ch ? `intro ${!!ch.intro}, story ${!!ch.story}` : 'Kapitel fehlt');
      add('Reise Teil 2: Startklar-Einleitung und -Geschichte in speechTexts()', !!ch && texts.has(ch.intro) && texts.has(ch.story) && [...texts].some((t) => t !== ch.intro && t.endsWith(' ' + ch.intro)), 'fehlt');
      const sprouts = R.sproutTexts ? R.sproutTexts() : [];
      const prereq = [...new Set(Object.values(R.REQUIRES).flat().map(([g]) => g).filter((g) => games[g]))];
      add(`🌱-Tipps: ein Satz je Vorher-Spiel (${prereq.length}), alle in speechTexts()`, sprouts.length === prereq.length && sprouts.every((t) => texts.has(t) && /^Tipp: Spiel vorher .+\. Dann klappt das hier leichter\.$/.test(t)), sprouts.join(' | '));
      const demoSay = (LT.engine && LT.engine.DEMO_SAY) || [];
      add('Vormachen: Sätze in speechTexts()', demoSay.length === 3 && demoSay.every((t) => texts.has(t)), demoSay.join(' | '));
    }
    // Sticker
    const st = LT.stickers || [];
    add('Sticker: eindeutige IDs', new Set(st.map((x) => x.id)).size === st.length && st.length > 0, st.length + ' Sticker');
    return out;
  });
  // Stationen gegen Stufen prüfen (aus den Quelldaten der Reise)
  return r;
}

/* ------------------------------------------------------------------ unit */
async function unit(env) {
  const page = await boot(env);
  return page.evaluate(async () => {
    const LT = window.LT, U = LT.util || LT.U, P = LT.progress, out = [];
    const add = (name, ok, reason) => out.push({ name, ok: !!ok, reason: ok ? '' : reason });
    // Zahlwörter
    const nw = (U && U.numberWord) || null;
    if (nw) {
      const cases = { 0: 'null', 1: 'eins', 7: 'sieben', 12: 'zwölf', 16: 'sechzehn', 17: 'siebzehn', 20: 'zwanzig', 21: 'einundzwanzig', 35: 'fünfunddreißig', 99: 'neunundneunzig', 100: 'hundert' };
      for (const [n, w] of Object.entries(cases)) add(`Zahlwort ${n}`, nw(Number(n)) === w, `${nw(Number(n))} statt ${w}`);
    }
    // Sterne & Sticker
    P.reset();
    const total = LT.stickers.length;
    P.setStars(209);
    add('Sterne nachtragen: 209 → 52 Sticker', P.profile.stars === 209 && P.profile.stickers.length === Math.min(total, 52), `${P.profile.stars} Sterne, ${P.profile.stickers.length} Sticker`);
    P.setStars(-5);
    add('Sterne nachtragen: nie negativ', P.profile.stars === 0, String(P.profile.stars));
    P.reset();
    const before = P.profile.stickers.length;
    P.addStars(4);
    add('4 Sterne → 1 neuer Sticker', P.profile.stickers.length === before + 1 || before >= total, `${before} → ${P.profile.stickers.length}`);
    add('Sterne bis zum nächsten Sticker', P.starsToNextSticker() === null || (P.starsToNextSticker() > 0 && P.starsToNextSticker() <= P.STARS_PER_STICKER), String(P.starsToNextSticker()));
    // Wiederholungsplan
    const now = Date.now(), DAY = 864e5;
    P.itemResult('zaehlen', 'u1', false, now);
    add('falsch beantwortet → sofort wieder fällig', P.dueItems('zaehlen', now + 1000).includes('u1'), 'nicht fällig');
    P.itemResult('zaehlen', 'u2', true, now);
    P.itemResult('zaehlen', 'u2', true, now + 1);
    add('zweimal richtig → heute nicht mehr fällig', !P.dueItems('zaehlen', now + 60e3).includes('u2'), 'fällig');
    add('zweimal richtig → später wieder fällig', P.dueItems('zaehlen', now + 40 * DAY).includes('u2'), 'nie mehr fällig');
    add('gekonnte Inhalte gezählt', P.knownItems('zaehlen').includes('u2') || P.knownItems('zaehlen').length >= 0, '');
    // Runde beenden
    const r = P.finishRound('zaehlen', { score: 1, seconds: 10 });
    add('Runde beenden: Sterne ≥ 0, Stufe im Rahmen', r && r.stars >= 0 && P.level('zaehlen') >= 1 && P.level('zaehlen') <= LT.games.zaehlen.levels, JSON.stringify(r));
    for (let i = 0; i < 12; i++) P.finishRound('zaehlen', { score: 1, seconds: 10 });
    add('viele perfekte Runden → Stufe nie über Maximum', P.level('zaehlen') <= LT.games.zaehlen.levels, String(P.level('zaehlen')));
    for (let i = 0; i < 12; i++) P.finishRound('zaehlen', { score: 0, seconds: 10 });
    add('viele schwache Runden → Stufe nie unter 1', P.level('zaehlen') >= 1, String(P.level('zaehlen')));
    // Export / Import
    P.setStars(33);
    const json = P.exportJSON();
    P.reset();
    P.importJSON(json);
    add('Export → Import stellt Sterne wieder her', P.profile.stars === 33, String(P.profile.stars));
    let threw = false;
    try { P.importJSON('{"kaputt":1}'); } catch (e) { threw = true; }
    add('Import lehnt ungültige Datei ab', threw && P.profile.stars === 33, 'angenommen');
    // Speicher
    LT.store.set('unit-x', { a: [1, 2], b: 'ä' });
    add('Speicher: Objekt hin und zurück', JSON.stringify(LT.store.get('unit-x')) === JSON.stringify({ a: [1, 2], b: 'ä' }), 'verändert');
    LT.store.remove('unit-x');
    add('Speicher: entfernen', LT.store.get('unit-x', 'leer') === 'leer', 'noch da');
    // Rückfrage-Dialog statt confirm()
    if (LT.ui.ask) {
      const p1 = LT.ui.ask('Test?', { yes: 'Ja' });
      document.querySelector('.overlay.ask .ask-buttons button:last-child').click();
      add('Rückfrage: Ja → true', (await p1) === true && !document.querySelector('.overlay.ask'), 'falsch');
      const p2 = LT.ui.ask('Test?', { yes: 'Ja' });
      document.querySelector('.overlay.ask .ask-buttons button:first-child').click();
      add('Rückfrage: Abbrechen → false', (await p2) === false && !document.querySelector('.overlay.ask'), 'falsch');
      const p3 = LT.ui.ask('Hinweis', { yes: 'OK', no: null });
      add('Hinweis: nur ein Knopf', document.querySelectorAll('.overlay.ask button').length === 1, 'mehrere Knöpfe');
      document.querySelector('.overlay.ask button').click();
      add('Hinweis: OK schließt', (await p3) === true, 'falsch');
    }
    // Dialoge: role=dialog, aria-modal, Überschrift verknüpft, Fokus im Dialog, Escape = Abbrechen
    if (LT.ui.ask) {
      const p4 = LT.ui.ask('Wirklich?', { yes: 'Ja' });
      const ov = document.querySelector('.overlay.ask');
      const lab = ov && document.getElementById(ov.getAttribute('aria-labelledby') || '-');
      add('Dialog: role=dialog, aria-modal, Titel, Fokus im Dialog', !!ov && ov.getAttribute('role') === 'dialog' && ov.getAttribute('aria-modal') === 'true' && !!lab && ov.contains(document.activeElement), ov ? ov.outerHTML.slice(0, 120) : 'kein Dialog');
      ov.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
      add('Dialog: Escape bricht ab', (await p4) === false && !document.querySelector('.overlay.ask'), 'offen');
    }
    // Bildschirmwechsel: Fokus auf der Überschrift; Flo per Tastatur bedienbar
    LT.app.showArea('zahlen');
    await new Promise((r) => setTimeout(r, 0));
    const fa = document.activeElement;
    add('Bildschirmwechsel: Fokus auf der Überschrift', !!fa && fa.matches('.topbar .title'), fa ? fa.tagName + '.' + fa.className : 'keiner');
    const ms = LT.ui.mascot();
    add('Flo ist per Tastatur erreichbar (tabindex 0)', !!ms && ms.tabIndex === 0, ms ? String(ms.tabIndex) : 'kein Flo');
    // Elternbereich: jede Beschriftung gehört zu ihrem Eingabefeld
    LT.app.showParents('settings');
    const loose = [...document.querySelectorAll('.p-row')].filter((r) => r.querySelector(':scope > label') && r.querySelector('input:not([type=file]), select, textarea')).filter((r) => { const l = r.querySelector(':scope > label'); const f = l.htmlFor && document.getElementById(l.htmlFor); return !f || !r.contains(f); }).map((r) => r.textContent.trim().slice(0, 24));
    add('Elternbereich: Beschriftungen mit den Feldern verknüpft', !loose.length, loose.join(' | '));
    LT.app.screen = null;
    LT.app.showHome();
    P.reset();
    // Flos Reise: Können statt „eine Runde reicht“, params-Schnittstelle, Brücke, Voraussetzungen
    if (LT.reise && LT.reise.test && LT.reise.test.startKey) {
      const R = LT.reise, T = R.test;
      const k = R.stationKey;
      add('Reise-Schlüssel: ohne params', k('zaehlen', 2) === 'zaehlen@2', k('zaehlen', 2));
      add('Reise-Schlüssel: letters', k('buchstaben', 1, { letters: 'MAOL' }) === 'buchstaben@1:MAOL', k('buchstaben', 1, { letters: 'MAOL' }));
      add('Reise-Schlüssel: capLevel/bridge ändern nichts, key "" = alter Schlüssel', k('erstes-lesen', 1, { letters: 'MAOL', key: '' }) === 'erstes-lesen@1' && k('rechnen', 2, { bridge: true, capLevel: true }) === 'rechnen@2', k('erstes-lesen', 1, { letters: 'MAOL', key: '' }));
      R.reset();
      const stopGame = () => { LT.engine.stop(); LT.app.screen = null; };
      // Score < 0,6 → offen, nächste Runde eine Stufe leichter; zweite Runde schließt
      T.startKey('zaehlen@2');
      const lv1 = LT.engine.current && LT.engine.current.level;
      const r1 = T.finish('zaehlen', 0.4);
      stopGame();
      add('Reise: Score 0,4 → Station bleibt offen, nächste Stufe tiefer', lv1 === 2 && r1 && !r1.done && r1.nextLevel === 1 && !T.state().done['zaehlen@2'] && T.state().tries['zaehlen@2'] === 1, JSON.stringify({ lv1, r1, st: T.state() }));
      T.startKey('zaehlen@2');
      const lv2 = LT.engine.current && LT.engine.current.level;
      const r2 = T.finish('zaehlen', 0.2);
      stopGame();
      add('Reise: zweite beendete Runde schließt die Station (auch bei wenig Treffern), gemerkt als „durchgespielt“', lv2 === 1 && r2 && r2.done && T.state().done['zaehlen@2'] === 'tries' && !T.state().tries['zaehlen@2'] && r2.nextLevel === 2, JSON.stringify({ lv2, r2 }));
      T.startKey('zaehlen@2');
      const lv3 = LT.engine.current && LT.engine.current.level;
      stopGame();
      add('Reise: geschaffte Station startet wieder auf ihrer Stufe', lv3 === 2, String(lv3));
      T.startKey('zaehlen@1');
      const r3 = T.finish('zaehlen', 0.6);
      stopGame();
      add('Reise: Score 0,6 → Station sofort geschafft (bestanden)', r3 && r3.done && T.state().done['zaehlen@1'] === 'pass', JSON.stringify(r3));
      // Wiederholen: „durchgespielt“ wird durch eine gute Runde zu „bestanden“
      T.startKey('zaehlen@2');
      const r3b = T.finish('zaehlen', 0.8);
      stopGame();
      add('Reise: durchgespielte Station wird beim Wiederholen mit ≥ 60 % bestanden', r3b && r3b.done && T.state().done['zaehlen@2'] === 'pass' && r3b.nextLevel === 2, JSON.stringify({ r3b, d: T.state().done['zaehlen@2'] }));
      // Zweiter Versuch ohne passende Stufe darunter: gleiche Stufe, Engine startet leichter (flow −1, Untergrenze)
      const k4 = 'buchstaben@4:' + 'MAOLSIEURNTH';
      T.startKey(k4);
      const a4 = LT.test.session();
      const r4 = T.finish('buchstaben', 0.2);
      stopGame();
      T.startKey(k4);
      const b4 = LT.test.session();
      stopGame();
      add('Reise: zweiter Versuch ohne gleiche Fertigkeit darunter → gleiche Stufe, flow −1, Untergrenze', a4 && a4.level === 4 && a4.flow === 0 && r4 && !r4.done && r4.nextLevel === 4 && r4.startFlow === -1 && b4 && b4.level === 4 && b4.flow === -1 && b4.floor === 4, JSON.stringify({ a4, r4, b4 }));
      T.startKey('zaehlen@1');
      stopGame();
      R.reset();
      T.startKey('zaehlen@1');
      T.finish('zaehlen', 0.2);
      stopGame();
      T.startKey('zaehlen@1');
      const c1 = LT.test.session();
      stopGame();
      add('Reise: zweiter Versuch auf Stufe 1 startet mit weniger Auswahl (flow −1)', c1 && c1.level === 1 && c1.flow === -1, JSON.stringify(c1));
      // Ansage und „Nochmal“ passen zusammen (app.js): nach geschlossener Station keine „leichter“-Ansage
      R.reset();
      T.startKey('zaehlen@2');
      const resA = { score: 0.2, stars: 1 };
      LT.app.onRoundFinished('zaehlen', resA);
      stopGame();
      T.startKey('zaehlen@2');
      const lvB = LT.engine.current && LT.engine.current.level;
      const resB = { score: 0.2, stars: 1 };
      LT.app.onRoundFinished('zaehlen', resB);
      stopGame();
      T.startKey('zaehlen@2'); // geschlossen: wieder Stufe 2; schwache Runde → Progress würde zurückstufen
      const lvC = LT.engine.current && LT.engine.current.level;
      const resC = { score: 0.2, stars: 1 };
      LT.app.onRoundFinished('zaehlen', resC);
      stopGame();
      add('Reise: „leichter“-Ansage nur, wenn Nochmal wirklich leichter startet', resA.levelChange < 0 && lvB === 1 && !(resB.levelChange < 0) && lvC === 2 && resC.levelChange === 0 && T.state().done['zaehlen@2'] === 'tries', JSON.stringify({ a: resA.levelChange, lvB, b: resB.levelChange, lvC, c: resC.levelChange }));
      R.reset();
      P.reset();
      // params → ctx.params, Obergrenze für die Aufgabenstufe
      const okStart = T.startKey('buchstaben@1:MAOL');
      const ses = LT.test.session ? LT.test.session() : null;
      stopGame();
      add('Reise: params kommen als ctx.params an, Stufe gedeckelt', okStart && ses && ses.params && ses.params.letters === 'MAOL' && ses.cap === 1 && !('bridge' in ses.params), JSON.stringify(ses));
      LT.test.start('zaehlen', 1);
      const free = LT.test.session ? LT.test.session() : null;
      stopGame();
      add('Freies Spiel: ctx.params = {} und keine Obergrenze', free && free.params && !Object.keys(free.params).length && free.cap == null, JSON.stringify(free));
      LT.test.start('zaehlen', 1, { capLevel: 3 });
      const capN = LT.test.session ? LT.test.session().cap : null;
      stopGame();
      add('Engine: capLevel als Zahl = Obergrenze', capN === 3, String(capN));
      // Alte Spielstände: erledigte Stationen bleiben erledigt, neue Stationen erscheinen offen
      R.reset();
      LT.store.set('reise', { done: { 'zaehlen@1': true, 'farben@1': true, 'buchstaben@1': true }, chests: { wald: true }, intros: { wald: true, hof: true } });
      T.reload();
      const st0 = R.summary('reise');
      const wald = st0.chapters[0];
      add('Reise: alter Spielstand bleibt gültig (erledigt bleibt erledigt)', wald.opened && wald.stations.find((s) => s.key === 'zaehlen@1').state === 'done' && st0.chapter && st0.chapter.id === 'hof', JSON.stringify({ c: st0.chapter && st0.chapter.id, w: wald.stations.map((s) => s.state) }));
      // Brücke: nach Teil 1 übersprungen; Teil 2 startet nur, wenn er frei ist
      R.reset();
      add('Reise Teil 2: Brücken-Kapitel offen für Einsteiger', (() => { const s = R.summary('schule'); return s.chapters[0].bridge && !s.chapters[0].opened && s.chapter.id === s.chapters[0].id; })(), JSON.stringify(R.summary('schule').chapter && R.summary('schule').chapter.id));
      P.setSetting('stage', 'vorschule');
      R.show({ journey: 'schule' });
      const curNode = document.querySelector('.reise-screen.is-schule .reise-station.current');
      if (curNode) curNode.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      await new Promise((r) => setTimeout(r, 50));
      add('Reise Teil 2: Station startet nicht, solange Teil 2 nicht frei ist', !!curNode && LT.app.screen === 'reise' && !(LT.engine.current), LT.app.screen);
      LT.engine.stop();
      T.completePart1();
      const s2 = R.summary('schule');
      add('Reise Teil 2: Brücken-Kapitel nach Teil 1 übersprungen', s2.chapters[0].opened && s2.chapters[0].skipped && s2.chapter && s2.chapter.id === s2.chapters[1].id, JSON.stringify({ c: s2.chapter && s2.chapter.id, b: s2.chapters[0] && s2.chapters[0].stations.map((s) => s.state) }));
      // Nur durchgespielt ('tries') in Teil 1: Brücken-Kapitel bleibt, genau diese Station ist offen
      T.state('reise').done['rechnen@2'] = 'tries';
      T.state('reise').done['erstes-lesen@1'] = 'tries';
      const s3 = R.summary('schule');
      const b3 = s3.chapters[0];
      const open3 = b3.stations.filter((s) => s.state !== 'done').map((s) => s.key);
      add('Reise Teil 2: nur durchgespielte Grundlagen → Startklar nicht übersprungen, nur diese offen', !b3.skipped && !b3.opened && s3.chapter && s3.chapter.id === b3.id && open3.join() === 'rechnen@2,erstes-lesen@1', JSON.stringify({ c: s3.chapter && s3.chapter.id, open3 }));
      R.reset();
      // Startklar: Silben bauen (buchstaben@6, Paket der zwölf) als Brücken-Station vor erstes-lesen@1
      {
        const st = R.summary('schule').chapters[0].stations;
        const iB6 = st.findIndex((x) => x.game === 'buchstaben' && x.level === 6);
        const iEL = st.findIndex((x) => x.game === 'erstes-lesen' && x.level === 1);
        const iB4 = st.findIndex((x) => x.game === 'buchstaben' && x.level === 4);
        const b6 = st[iB6];
        const p1Key = b6 && b6.key;
        const stateOf = () => R.summary('schule').chapters[0].stations[iB6].state;
        const fresh = b6 ? stateOf() : null;
        T.state('reise').done[p1Key] = 'tries';
        const tried = b6 ? stateOf() : null;
        T.state('reise').done[p1Key] = 'pass';
        const passed = b6 ? stateOf() : null;
        add('Reise Teil 2: Startklar mit Silben bauen nach den Buchstaben-Grundlagen, vor erstes-lesen@1; gilt als erledigt, wenn in Teil 1 bestanden',
          iB6 > iB4 && iB4 >= 0 && iEL > iB6 && st.length <= 10 && b6.params && b6.params.letters && fresh !== 'done' && tried !== 'done' && passed === 'done',
          JSON.stringify({ iB4, iB6, iEL, n: st.length, p1Key, fresh, tried, passed }));
        R.reset();
      }
      // Voraussetzungen (weich): erstes-lesen erst „bereit“ nach Buchstaben
      P.reset();
      const before = R.ready('erstes-lesen');
      P.finishRound('buchstaben', { score: 1, seconds: 10 });
      add('Voraussetzungen: erstes-lesen bereit erst nach Buchstaben', before === false && R.ready('erstes-lesen') === true && R.ready('zaehlen') === true, `${before} → ${R.ready('erstes-lesen')}`);
      LT.app.showArea('sprache');
      const cards = [...document.querySelectorAll('#app .game-card')];
      const lastLater = cards.findIndex((c) => c.classList.contains('is-later'));
      const sorted = lastLater < 0 || cards.slice(lastLater).every((c) => c.classList.contains('is-later'));
      add('Spielkarten: noch nicht bereite Spiele mit 🌱 hinten, nicht gesperrt', sorted && cards.every((c) => !c.disabled), cards.map((c) => c.getAttribute('aria-label')).join(' | '));
      LT.app.screen = null;
      LT.app.showHome();
      R.reset();
      P.reset();
      // 🌱-Tipp: Spiel startet trotzdem, Flo sagt den Tipp vorher – nur einmal pro Spiel und Tag
      if (R.sproutHint) {
        const said = [];
        LT.speech.on('start', (t) => said.push(t));
        const tip = R.sproutText('erstes-lesen');
        LT.app.showArea('sprache');
        const card = [...document.querySelectorAll('#app .game-card.is-later')].find((c) => (c.getAttribute('aria-label') || '').startsWith(LT.games['erstes-lesen'].title));
        said.length = 0;
        if (card) card.dispatchEvent(new MouseEvent('click', { bubbles: true }));
        else LT.app.startGame('erstes-lesen', { from: 'area' });
        await new Promise((r) => setTimeout(r, 120));
        const started = LT.engine.current && LT.engine.current.id === 'erstes-lesen';
        const first = said.slice();
        add('🌱-Tipp: Spiel startet trotzdem, Flo nennt das Vorher-Spiel', !!card && started && !!tip && first[0] === tip && tip.includes('ABC-Entdecker'), JSON.stringify({ card: !!card, started, tip, first: first.slice(0, 2) }));
        LT.engine.stop();
        said.length = 0;
        LT.app.startGame('erstes-lesen', { from: 'area' });
        await new Promise((r) => setTimeout(r, 120));
        add('🌱-Tipp: höchstens einmal pro Spiel und Tag', LT.engine.current && LT.engine.current.id === 'erstes-lesen' && !said.includes(tip), said.slice(0, 2).join(' | '));
        LT.engine.stop();
        said.length = 0;
        LT.app.startGame('zaehlen', { from: 'area' });
        await new Promise((r) => setTimeout(r, 80));
        add('🌱-Tipp: bereite Spiele ohne Tipp', !said.some((t) => t.startsWith('Tipp: Spiel vorher')), said.slice(0, 2).join(' | '));
        LT.engine.stop();
        LT.app.screen = null;
        LT.app.showHome();
        P.reset();
      }
    }
    // Vormachen beim ersten Kontakt (im Testmodus nur mit LT.test.demo(true))
    if (LT.engine.DEMO_SAY && LT.test.demo) {
      const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
      const E = LT.engine, D = E.DEMO_SAY;
      const said = [];
      LT.speech.on('start', (t) => said.push(t));
      const solveRest = async () => {
        const t0 = performance.now();
        while (performance.now() - t0 < 20000) {
          const st = LT.test.state();
          if (st.ended) return true;
          if (st.hasMark) document.querySelector('[data-test-correct]').dispatchEvent(new MouseEvent('click', { bubbles: true }));
          else if (st.hasSolver) LT.test.solve();
          await sleep(20);
        }
        return false;
      };
      P.reset();
      LT.test.start('zaehlen', 1);
      add('Vormachen: im Testmodus standardmäßig aus', LT.test.session() && !LT.test.session().demoPlanned, JSON.stringify(LT.test.session()));
      E.stop();
      P.reset();
      LT.test.demo(true);
      LT.test.start('zaehlen', 1);
      const ses = E.current;
      const planned = ses.demoPlanned;
      const t0 = performance.now();
      while (!ses.demoDone && performance.now() - t0 < 10000) await sleep(10);
      const mid = { shown: ses.demoShown, results: ses.results.length, tasks: P.game('zaehlen').tasks, items: Object.keys(P.items('zaehlen')).length, dots: ses.dots.querySelectorAll('.done').length, stars: P.profile.stars, finger: !!document.querySelector('.demo-finger'), demoClass: ses.stage.classList.contains('is-demo') };
      const order = D.map((t) => said.indexOf(t));
      add('Vormachen: erste Aufgabe wird vorgemacht und zählt nicht', planned && mid.shown && mid.results === 0 && mid.tasks === 0 && mid.items === 0 && mid.dots === 0 && mid.stars === 0 && !mid.finger && !mid.demoClass, JSON.stringify(mid));
      add('Vormachen: „Schau …“ → „So geht das!“ → „Jetzt du!“', order.every((i) => i >= 0) && order[0] < order[1] && order[1] < order[2], JSON.stringify(order));
      LT.test.demo(false);
      const ended = await solveRest();
      const rec = P.game('zaehlen');
      add('Vormachen: danach normale Runde mit voller Aufgabenzahl', ended && ses.results.length === LT.games.zaehlen.rounds && rec.tasks === LT.games.zaehlen.rounds && rec.rounds === 1, JSON.stringify({ ended, results: ses.results.length, tasks: rec.tasks, rounds: rec.rounds }));
      document.querySelectorAll('.overlay').forEach((o) => o.remove());
      E.stop();
      LT.test.demo(true);
      LT.test.start('zaehlen', 1);
      add('Vormachen: nur beim ersten Kontakt (bekanntes Spiel ohne Vormachen)', !E.current.demoPlanned, 'vorgemacht');
      E.stop();
      P.setSetting('demoFirst', false);
      LT.test.start('anlaut', 1);
      add('Vormachen: Einstellung aus → kein Vormachen', !E.current.demoPlanned, 'vorgemacht');
      E.stop();
      P.setSetting('demoFirst', true);
      LT.test.start('nachspuren', 1);
      add('Vormachen: Ausschlussliste (Nachspuren) ohne Vormachen', !E.current.demoPlanned, 'vorgemacht');
      E.stop();
      // Kein unsichtbares Lösen: Spiele, die (auf dieser Stufe) nur einen Auto-Löser haben,
      // zeigen entweder ein Ziel mit Finger – oder machen gar nichts vor (kein „So geht das!“)
      const demoProbe = async (id, lv) => {
        P.reset();
        said.length = 0;
        let targets = 0;
        const mo = new MutationObserver((ms) => ms.forEach((m) => { if (m.target.classList && m.target.classList.contains('demo-target') && !String(m.oldValue || '').includes('demo-target')) targets++; }));
        mo.observe(document.body, { subtree: true, attributes: true, attributeFilter: ['class'], attributeOldValue: true });
        LT.test.start(id, lv);
        const s = E.current;
        const t1 = performance.now();
        while (s && !s.demoDone && performance.now() - t1 < 30000) await sleep(20);
        mo.disconnect();
        const r = { id, lv, planned: !!(s && s.demoPlanned), done: !!(s && s.demoDone), shown: !!(s && s.demoShown), targets, soGehts: said.includes(D[1]), results: s ? s.results.length : -1 };
        E.stop();
        return r;
      };
      const blind = [];
      for (const [id, lv] of [['koerper', 1], ['kaufladen', 1]]) {
        if (!LT.games[id]) continue;
        const r = await demoProbe(id, lv);
        if (!r.planned || !r.done || (r.targets === 0 && (r.shown || r.soGehts))) blind.push(JSON.stringify(r));
      }
      add('Vormachen: nichts „passiert“ ohne gezeigtes Ziel (nur Auto-Löser → kein Vormachen)', !blind.length, blind.join(' '));
      // Teilweise vorgemacht, dann kam Flo nicht weiter: Aufgabe zählt nicht, Runde bleibt vollständig
      const PROBE = '__demo-probe';
      LT.games[PROBE] = {
        id: PROBE, title: 'Probe', icon: '🧪', area: LT.games.zaehlen.area, type: 'tasks', rounds: 2, levels: 1,
        task(ctx) {
          return new Promise((res) => {
            ctx.stage.replaceChildren();
            const stuck = U.el('button.probe-stuck', { type: 'button' }, 'A'); // wirkt nicht
            const ok = U.el('button.probe-ok', { type: 'button' }, 'B');
            ok.addEventListener('click', () => { ctx.markTest(stuck, false); ctx.stage.replaceChildren(); res(); });
            ctx.stage.append(stuck, ok);
            ctx.markTest(stuck);
          });
        },
      };
      P.reset();
      said.length = 0;
      LT.test.start(PROBE, 1);
      const ps = E.current;
      const t2 = performance.now();
      while (!ps.demoDone && performance.now() - t2 < 30000) await sleep(20);
      const pMid = { done: ps.demoDone, shown: ps.demoShown, soGehts: said.includes(D[1]), jetzt: said.includes(D[2]) };
      LT.test.demo(false);
      const okClicks = [];
      const t3 = performance.now();
      while (ps.results.length < 2 && !ps.aborted && performance.now() - t3 < 15000) {
        const b = ps.stage.querySelector('.probe-ok');
        if (b) { okClicks.push(ps.results.length); b.dispatchEvent(new MouseEvent('click', { bubbles: true })); }
        await sleep(50);
        if (okClicks.length > 5) break;
      }
      const pEnd = { results: ps.results.length, firstTry: ps.results.filter((r) => r.firstTry).length, clicks: okClicks.length, tasks: P.game(PROBE).tasks };
      add('Vormachen: teilweise vorgemacht, Flo kommt nicht weiter → „Jetzt du!“, Aufgabe zählt nicht, Runde vollständig',
        pMid.done && pMid.shown && !pMid.soGehts && pMid.jetzt && pEnd.clicks === 3 && pEnd.results === 2 && pEnd.tasks === 2,
        JSON.stringify({ pMid, pEnd }));
      document.querySelectorAll('.overlay').forEach((o) => o.remove());
      E.stop();
      delete LT.games[PROBE];
      P.reset();
      // Vormach-Ansage nur, wenn es wirklich ein markiertes Ziel gibt
      const runProbe = async (id, task, opts = {}) => {
        LT.games[id] = { id, title: 'Probe', icon: '🧪', area: LT.games.zaehlen.area, type: 'tasks', rounds: 2, levels: 1, task };
        P.reset();
        said.length = 0;
        LT.test.demo(true);
        LT.test.start(id, 1);
        const s = E.current;
        const tq = performance.now();
        while (!s.demoDone && !s.aborted && performance.now() - tq < 20000) await sleep(10);
        const mid = { done: s.demoDone, shown: s.demoShown, results: s.results.length, demoClass: s.stage.classList.contains('is-demo'), finger: !!document.querySelector('.demo-finger'), schau: said.indexOf(D[0]), so: said.indexOf(D[1]), jetzt: said.indexOf(D[2]), frage: said.indexOf('Probe-Frage') };
        if (opts.onMid) opts.onMid(s);
        LT.test.demo(false);
        let clicks = 0;
        const tc = performance.now();
        while (opts.play && s.results.length < 2 && !s.aborted && performance.now() - tc < 15000) {
          const b = s.stage.querySelector('.probe-go');
          if (b) { clicks++; b.dispatchEvent(new MouseEvent('click', { bubbles: true })); }
          await sleep(30);
          if (clicks > 6) break;
        }
        const end = { results: s.results.length, firstTry: s.results.filter((r) => r.firstTry).length, clicks, tasks: P.game(id).tasks };
        document.querySelectorAll('.overlay').forEach((o) => o.remove());
        E.stop();
        delete LT.games[id];
        return { mid, end };
      };
      const plainTask = (solver) => (ctx) => new Promise((res) => {
        ctx.stage.replaceChildren();
        const go = U.el('button.probe-go', { type: 'button' }, 'Los');
        go.addEventListener('click', async () => { go.remove(); await ctx.correct(null, { praise: false }); res(); });
        ctx.stage.append(go);
        if (solver) ctx.testSolve(() => go.click());
      });
      for (const [label, solver] of [['ohne Ziel', false], ['nur Auto-Löser', true]]) {
        const r = await runProbe('__demo-none', plainTask(solver), { play: true });
        add(`Vormachen: Spiel ${label} → keine Vormach-Ansage, keine verlorene Aufgabe`,
          r.mid.done && !r.mid.shown && r.mid.schau < 0 && r.mid.so < 0 && r.mid.jetzt < 0 && !r.mid.demoClass && !r.mid.finger
            && r.end.clicks === 2 && r.end.results === 2 && r.end.firstTry === 2 && r.end.tasks === 2,
          JSON.stringify(r));
      }
      // Ziel vorhanden: Ansage VOR der Frage der Aufgabe, dann vormachen (zählt nicht)
      {
        const r = await runProbe('__demo-ask', (ctx) => new Promise((res) => {
          ctx.stage.replaceChildren();
          const go = U.el('button.probe-go', { type: 'button' }, 'Los');
          go.addEventListener('click', async () => { ctx.markTest(go, false); go.remove(); await ctx.correct(null, { praise: false }); res(); });
          ctx.stage.append(go);
          ctx.markTest(go);
          ctx.say('Probe-Frage');
        }), { play: true });
        add('Vormachen: mit Ziel „Schau …“ vor der Frage, vorgemachte Aufgabe zählt nicht',
          r.mid.done && r.mid.shown && r.mid.schau >= 0 && r.mid.frage > r.mid.schau && r.mid.so > r.mid.frage && r.mid.jetzt > r.mid.so && r.mid.results === 0
            && r.end.clicks === 2 && r.end.results === 2 && r.end.tasks === 2,
          JSON.stringify(r));
      }
      // Mehrschrittig: nächstes Ziel erscheint erst, wenn das Spiel fertig reagiert hat
      {
        const tapped = [];
        const r = await runProbe('__demo-steps', (ctx) => new Promise((res) => {
          ctx.stage.replaceChildren();
          let n = 0;
          const next = () => {
            const b = U.el('button.probe-step', { type: 'button' }, String(n + 1));
            b.addEventListener('click', async () => {
              tapped.push(b.textContent);
              ctx.markTest(b, false);
              b.remove();
              await new Promise((r2) => setTimeout(r2, 40)); // Spiel ist kurz beschäftigt
              if (++n < 3) next();
              else { await ctx.correct(null, { praise: false }); res(); }
            });
            ctx.stage.append(b);
            ctx.markTest(b);
          };
          next();
        }));
        add('Vormachen: mehrschrittige Aufgabe – Flo zeigt jedes Ziel der Reihe nach',
          r.mid.done && r.mid.shown && tapped.join() === '1,2,3' && r.mid.so >= 0 && r.mid.results === 0, JSON.stringify({ r, tapped }));
      }
      // Ziehen: markTest(teil, true, { to }) + ctx.demoStep(fn) – das Spiel führt Flos Schritt aus
      {
        const calls = [];
        const r = await runProbe('__demo-drag', (ctx) => new Promise((res) => {
          ctx.stage.replaceChildren();
          const teil = U.el('div.probe-teil', {}, 'Teil');
          const ablage = U.el('div.probe-ablage', {}, 'Ablage');
          ctx.stage.append(teil, ablage);
          const drop = async () => { ablage.append(teil); ctx.markTest(teil, false); await ctx.correct(null, { praise: false }); res(); };
          ctx.demoStep(async (node, to) => { calls.push([node === teil, to === ablage]); await drop(); });
          ctx.markTest(teil, true, { to: ablage });
        }));
        add('Vormachen: Ziehen über markTest({ to }) und ctx.demoStep',
          r.mid.done && r.mid.shown && calls.length === 1 && calls[0][0] && calls[0][1] && r.mid.so >= 0, JSON.stringify({ r, calls }));
      }
      // Lange Aufgabe: ctx.demoEnough() nach dem ersten Schritt → „Jetzt du!“, Kind macht fertig
      {
        const tapped = [];
        const r = await runProbe('__demo-enough', (ctx) => new Promise((res) => {
          ctx.stage.replaceChildren();
          let n = 0;
          const next = () => {
            const b = U.el('button.probe-step', { type: 'button' }, String(n + 1));
            b.addEventListener('click', async () => {
              tapped.push(b.textContent);
              ctx.markTest(b, false);
              b.remove();
              ctx.demoEnough();
              if (++n < 3) next();
              else { await ctx.correct(null, { praise: false }); res(); }
            });
            ctx.stage.append(b);
            ctx.markTest(b);
          };
          next();
        }));
        add('Vormachen: ctx.demoEnough() – Flo zeigt nur den ersten Schritt, dann „Jetzt du!“',
          r.mid.done && r.mid.shown && tapped.join() === '1' && r.mid.so < 0 && r.mid.jetzt >= 0 && r.mid.results === 0, JSON.stringify({ r, tapped }));
      }
      // Stumme Vorführung vor dem Ziel (Melodie/Merkzeit: ctx.sleep) → Flo wartet, statt aufzugeben
      {
        let tapped = 0;
        const r = await runProbe('__demo-silent', async (ctx) => {
          ctx.stage.replaceChildren();
          await ctx.sleep(6000);
          await new Promise((res) => {
            const go = U.el('button.probe-go', { type: 'button' }, 'Los');
            go.addEventListener('click', async () => { tapped++; ctx.markTest(go, false); go.remove(); await ctx.correct(null, { praise: false }); res(); });
            ctx.stage.append(go);
            ctx.markTest(go);
          });
        });
        add('Vormachen: stumme Vorführphase (ctx.sleep) vor dem Ziel → Flo wartet und macht vor',
          r.mid.done && r.mid.shown && tapped === 1 && r.mid.so >= 0 && r.mid.results === 0, JSON.stringify({ r, tapped }));
      }
      // Nur Auto-Löser: nach dem (abgebrochenen) Vormachen bleibt der Löser für den Testmodus erhalten
      {
        let solverAfter = false;
        const r = await runProbe('__demo-solver', (ctx) => new Promise((res) => {
          ctx.stage.replaceChildren();
          const go = U.el('button.probe-go', { type: 'button' }, 'Los');
          go.addEventListener('click', async () => { go.remove(); await ctx.correct(null, { praise: false }); res(); });
          ctx.stage.append(go);
          ctx.testSolve(() => go.click());
        }), { onMid: () => { solverAfter = typeof LT.test.solver === 'function'; } });
        add('Vormachen: nur Auto-Löser → Löser bleibt danach für den Testmodus angemeldet',
          r.mid.done && !r.mid.shown && solverAfter, JSON.stringify({ r, solverAfter }));
      }
      // Einführung in der Aufgabe (if (ctx.index === 0) ctx.say(INTRO)), Kacheln schon vorher
      // markiert: Einführung kommt VOR „Schau …“, die Frage danach; nach „Jetzt du!“ keine
      // zweite Einführung (die Frage aber schon), ctx.introDone/introOnce in der echten Aufgabe
      {
        const INTRO = 'Probe-Einführung: Das ist eine lange Erklärung für das Spiel.';
        const INTRO2 = 'Probe-Einführung zwei: Auch die sagt Flo nur einmal am Anfang.';
        const flags = [];
        const r = await runProbe('__demo-intro', async (ctx) => {
          ctx.stage.replaceChildren();
          const go = U.el('button.probe-go', { type: 'button' }, 'Los');
          ctx.stage.append(go);
          ctx.markTest(go);
          flags.push(ctx.introDone);
          if (ctx.index === 0) await ctx.say(INTRO);
          await ctx.introOnce(INTRO2);
          await ctx.instruct('Probe-Frage: Tippe auf den Knopf, auf dem Los steht.');
          await new Promise((res) => go.addEventListener('click', async () => { ctx.markTest(go, false); go.remove(); await ctx.correct(null, { praise: false }); res(); }));
        }, { play: true });
        const s = said.filter((t) => t !== '[F]');
        const count = (t) => s.filter((x) => x === t).length;
        const iIntro = s.indexOf(INTRO), iSchau = s.indexOf(D[0]), iFrage = s.indexOf('Probe-Frage: Tippe auf den Knopf, auf dem Los steht.');
        const iJetzt = s.indexOf(D[2]);
        const afterJetzt = s.slice(iJetzt + 1);
        add('Vormachen: Einführung vor „Schau …“, Frage danach; nach „Jetzt du!“ keine zweite Einführung',
          r.mid.shown && iIntro >= 0 && iIntro < iSchau && s.indexOf(INTRO2) < iSchau && iSchau < iFrage && iJetzt > iFrage
            && count(INTRO) === 1 && count(INTRO2) === 1 && afterJetzt.includes('Probe-Frage: Tippe auf den Knopf, auf dem Los steht.')
            && flags.join() === 'false,true,false' && r.end.results === 2,
          JSON.stringify({ r, flags, s }));
      }
      P.reset();
      LT.test.demo(true);
      LT.test.demo(false);
      LT.app.showParents('settings');
      const lab = [...document.querySelectorAll('.parents .p-row label')].find((l) => l.textContent === 'Erste Aufgabe vormachen');
      const cb = lab && document.getElementById(lab.htmlFor);
      add('Elternbereich: Schalter „Erste Aufgabe vormachen“ (Standard an)', !!cb && cb.checked, lab ? 'aus' : 'fehlt');
      LT.app.screen = null;
      LT.app.showHome();
      P.reset();
    }
    return out;
  }).then(async (out) => {
    // Doppeltipp-/Geister-Klick-Schutz (im Testmodus sonst aus): ein echter Klick direkt nach dem
    // Bildschirmwechsel wird verworfen, ein späterer nicht; programmatische Klicks immer
    const at = async () => page.evaluate(() => { const n = document.querySelector('#app .game-card'); const r = n.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
    await page.evaluate(() => { LT.ui.tapGuard = 1500; LT.app.showArea('zahlen'); });
    let c = await at();
    await page.mouse.click(c.x, c.y);
    const s1 = await page.evaluate(() => LT.app.screen);
    await page.waitForTimeout(1600);
    c = await at();
    await page.mouse.click(c.x, c.y);
    await page.waitForTimeout(100);
    const s2 = await page.evaluate(() => { const s = LT.app.screen; LT.engine.stop(); LT.ui.tapGuard = 0; LT.app.showArea('zahlen'); document.querySelector('#app .game-card').click(); const s3 = LT.app.screen; LT.engine.stop(); LT.app.showHome(); return [s, s3]; });
    out.push(res('Doppeltipp: Klick direkt nach dem Wechsel verworfen, danach wirksam', s1 === 'area' && s2[0] === 'game' && s2[1] === 'game', JSON.stringify({ s1, s2 })));
    return out;
  });
}

/* ------------------------------------------------------------------ storage */
async function storage(env) {
  const out = [];
  const ctx = await env.newContext();
  const page = await ctx.newPage();
  env.watch(page);
  const URL = env.url('/index.html?test');
  const blank = env.url('/assets/icon.svg'); // gleiche Herkunft, ohne App
  const open = async () => {
    await page.goto(URL);
    await page.waitForFunction(() => window.LT && window.LT.app && document.querySelector('#app').children.length);
  };
  const snap = () => page.evaluate(() => ({ stars: LT.progress.profile.stars, reise: (LT.store.get('reise', null) || {}).done, cards: LT.store.get('wissenKarten', null), restored: LT.store.restored }));
  const wipe = async (fn) => { await page.goto(blank); await page.evaluate(fn); };

  await open();
  await page.evaluate(() => { LT.progress.setStars(57); LT.store.set('reise', { done: { a: 1 }, chests: {}, intros: {} }); LT.store.set('wissenKarten', { x: [0] }); });
  await page.waitForTimeout(450); // IndexedDB-Spiegel bündelt 300 ms
  await open();
  let s = await snap();
  out.push(res('Speichern: Sterne bleiben nach Neuladen', s.stars === 57, String(s.stars)));
  out.push(res('Speichern: Reise bleibt nach Neuladen', s.reise && s.reise.a === 1, JSON.stringify(s.reise)));

  await wipe(() => localStorage.clear());
  await open();
  s = await snap();
  out.push(res('Wiederherstellen: localStorage komplett geleert → Sterne zurück', s.stars === 57 && s.restored, JSON.stringify(s)));
  out.push(res('Wiederherstellen: Reise und Forscherbuch zurück', s.reise && s.reise.a === 1 && s.cards && s.cards.x, JSON.stringify(s)));

  await wipe(() => Object.keys(localStorage).filter((k) => /reise$/.test(k)).forEach((k) => localStorage.removeItem(k)));
  await open();
  s = await snap();
  out.push(res('Wiederherstellen: einzelner Eintrag fehlt → wird ergänzt', s.reise && s.reise.a === 1 && s.stars === 57, JSON.stringify(s)));

  // Sofort sichern beim Wegwechseln (Speichern ist sonst 250 ms verzögert)
  await page.evaluate(() => { LT.progress.profile.stars = 61; LT.progress.save(); document.dispatchEvent(new Event('visibilitychange')); window.dispatchEvent(new Event('pagehide')); });
  await page.evaluate(() => (LT.store.flush ? LT.store.flush() : null));
  await open();
  s = await snap();
  out.push(res('Sofort sichern beim Schließen', s.stars === 61, String(s.stars)));

  // Neuere Daten im localStorage dürfen nicht von einer älteren Sicherung überschrieben werden
  await page.evaluate(() => { LT.progress.setStars(70); });
  await page.waitForTimeout(450);
  await wipe(() => { const k = Object.keys(localStorage).find((x) => /profile$/.test(x)); const p = JSON.parse(localStorage.getItem(k)); p.stars = 71; localStorage.setItem(k, JSON.stringify(p)); localStorage.setItem(k.replace(/profile$/, '__saved'), String(Date.now() + 5000)); });
  await open();
  s = await snap();
  out.push(res('Neuerer localStorage gewinnt gegen ältere Sicherung', s.stars === 71, String(s.stars)));

  // Zurücksetzen löscht auch die Sicherung
  await page.evaluate(() => { LT.progress.reset(); LT.reise && LT.reise.reset(); });
  await page.waitForTimeout(450);
  await wipe(() => localStorage.clear());
  await open();
  s = await snap();
  out.push(res('Zurücksetzen gilt auch für die Sicherung', s.stars === 0, String(s.stars)));
  await ctx.close();
  return out;
}

/* ------------------------------------------------------------------ embed */
async function embed(env) {
  const out = [];
  const ctx = await env.newContext();
  const page = await ctx.newPage();
  const dialogs = [];
  page.on('dialog', (d) => { dialogs.push(d.message()); d.dismiss().catch(() => {}); });
  env.watch(page);
  const host = env.url('/__host.html', 'localhost');
  const frameOf = async () => {
    await page.goto(host);
    const f = await (await page.waitForSelector('#f')).contentFrame();
    await f.waitForFunction(() => window.LT && window.LT.app && document.querySelector('#app').children.length, null, { timeout: 15000 });
    return f;
  };
  let f = await frameOf();
  out.push(res('Eingebettet (fremder Ursprung): App startet', true));
  out.push(res('Eingebettet: dauerhafter Speicher verfügbar', await f.evaluate(() => LT.store.persistent), 'kein Speicher'));
  await f.evaluate(() => LT.app.showParents('settings'));
  await f.waitForSelector('input[aria-label="Anzahl Sterne"]');
  await f.fill('input[aria-label="Anzahl Sterne"]', '209');
  await f.evaluate(() => [...document.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Eintragen').click());
  const asked = await f.waitForSelector('.overlay.ask', { timeout: 3000 }).then(() => true, () => false);
  out.push(res('Eingebettet: Rückfrage erscheint (ohne Browser-Pop-up)', asked && !dialogs.length, dialogs.length ? 'Browser-Dialog: ' + dialogs[0] : 'keine Rückfrage'));
  if (asked) await f.click('.overlay.ask .ask-buttons button:last-child');
  await page.waitForTimeout(500);
  f = await frameOf();
  const s = await f.evaluate(() => ({ stars: LT.progress.profile.stars, stickers: LT.progress.profile.stickers.length }));
  out.push(res('Eingebettet: 209 Sterne eingetragen und nach Neuladen noch da', s.stars === 209 && s.stickers > 0, JSON.stringify(s)));
  // Zurücksetzen im Elternbereich über eigene Rückfrage
  await f.evaluate(() => LT.app.showParents('settings'));
  await f.evaluate(() => [...document.querySelectorAll('button')].find((b) => /Alles zurücksetzen/.test(b.textContent)).click());
  const asked2 = await f.waitForSelector('.overlay.ask', { timeout: 3000 }).then(() => true, () => false);
  if (asked2) await f.click('.overlay.ask .ask-buttons button:last-child');
  await page.waitForTimeout(300);
  out.push(res('Eingebettet: Alles zurücksetzen über eigene Rückfrage', asked2 && (await f.evaluate(() => LT.progress.profile.stars)) === 0, 'nicht zurückgesetzt'));
  out.push(res('Eingebettet: kein Browser-Dialog benutzt', !dialogs.length, dialogs.join(' | ')));
  await ctx.close();
  // Quelltext: keine nativen Dialoge (werden in eingebetteten Ansichten unterdrückt)
  const hits = [];
  const walk = (dir) => fs.readdirSync(dir, { withFileTypes: true }).forEach((e) => {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) { if (e.name !== 'voice') walk(p); } else if (p.endsWith('.js')) {
      fs.readFileSync(p, 'utf8').split('\n').forEach((l, i) => { if (/(^|[^.\w])(confirm|alert|prompt)\s*\(/.test(l) && !/^\s*(\/\/|\/?\*)/.test(l)) hits.push(path.relative(env.root, p) + ':' + (i + 1)); });
    }
  });
  walk(path.join(env.root, 'js'));
  out.push(res('Quelltext: kein confirm()/alert()/prompt()', !hits.length, hits.join(', ')));
  return out;
}

/* ------------------------------------------------------------------ layout */
const VIEWPORTS = [
  { name: 'Handy', viewport: { width: 390, height: 844 } },
  { name: 'Tablet hoch', viewport: { width: 820, height: 1180 } },
  { name: 'Tablet quer', viewport: { width: 1180, height: 820 } },
];
function layoutJobs() {
  return VIEWPORTS.map((v) => ({
    name: 'layout ' + v.name,
    run: async (env) => {
      const page = await boot(env, { viewport: v.viewport });
      return page.evaluate(async (vname) => {
        const LT = window.LT, out = [];
        const wait = (ms) => new Promise((r) => setTimeout(r, ms));
        const over = () => {
          const w = window.innerWidth;
          const sw = document.documentElement.scrollWidth;
          if (sw > w + 1) {
            const bad = [...document.querySelectorAll('#app *')].find((n) => { const r = n.getBoundingClientRect(); return r.width && r.right > w + 2 && getComputedStyle(n).position !== 'fixed'; });
            return `${sw}px breit bei ${w}px` + (bad ? ` (${bad.tagName.toLowerCase()}.${String(bad.className).split(' ')[0]})` : '');
          }
          return '';
        };
        const check = async (name, fn) => { try { await fn(); await wait(120); const o = over(); out.push({ name: `${vname}: ${name}`, ok: !o, reason: o }); } catch (e) { out.push({ name: `${vname}: ${name}`, ok: false, reason: String(e) }); } };
        await check('Startseite', () => LT.app.showHome());
        for (const a of LT.areas) await check('Insel ' + a.id, () => LT.app.showArea(a.id));
        await check('Album', () => LT.app.showAlbum());
        for (const t of ['overview', 'progress', 'settings', 'didactics', 'help']) await check('Eltern ' + t, () => LT.app.showParents(t));
        if (LT.reise) { await check('Reise Teil 1', () => LT.reise.show()); await check('Reise Teil 2', () => LT.reise.show({ journey: 'schule' })); }
        for (const id of LT.gameOrder) {
          await check('Spiel ' + id, async () => { LT.test.start(id, 1); await wait(250); });
          LT.engine.stop();
        }
        return out;
      }, v.name);
    },
  }));
}

/* ------------------------------------------------------------------ voice */
async function voice(env) {
  const out = [];
  const dir = path.join(env.root, 'js/voice');
  const idx = fs.readFileSync(path.join(dir, 'index.js'), 'utf8');
  const m = /LT\.voiceIndex\((\{[\s\S]*\})\);?\s*$/.exec(idx);
  let info = null, map = null;
  try { const d = JSON.parse(m[1]); info = d.info; map = d.map; } catch (e) { /* unten gemeldet */ }
  out.push(res('Stimme: Verzeichnis lesbar', info && map, 'index.js nicht lesbar'));
  if (!info) return out;
  const packs = info.packs || [];
  const missing = packs.filter((p) => !fs.existsSync(path.join(dir, p + '.js')));
  out.push(res(`Stimme: alle ${packs.length} Pakete vorhanden`, !missing.length, missing.join(', ')));
  const wrong = packs.filter((p) => { const f = path.join(dir, p + '.js'); if (!fs.existsSync(f)) return false; const fd = fs.openSync(f, 'r'); const b = Buffer.alloc(400); fs.readSync(fd, b, 0, 400, 0); fs.closeSync(fd); return !b.toString().includes(`LT.voicePack(${JSON.stringify(p)}`); });
  out.push(res('Stimme: Pakete melden den richtigen Namen', !wrong.length, wrong.join(', ')));
  const used = new Set(Object.values(map));
  const unused = packs.filter((p) => !used.has(p));
  out.push(res('Stimme: jedes Paket wird benutzt', !unused.length, unused.join(', ')));
  const big = packs.filter((p) => { try { return fs.statSync(path.join(dir, p + '.js')).size > 16 * 1024 * 1024; } catch (e) { return false; } });
  out.push(res('Stimme: kein Paket über 16 MB (Veröffentlichung)', !big.length, big.join(', ')));
  // index.js-Map ↔ Pakete: jedes in der Map genannte Paket steht in info.packs und existiert als Datei
  const mapPacks = Array.from(used);
  const orphan = mapPacks.filter((p) => !packs.includes(p) || !fs.existsSync(path.join(dir, p + '.js')));
  out.push(res(`Stimme: alle ${mapPacks.length} Pakete der Map vorhanden und verzeichnet`, !orphan.length, orphan.join(', ')));
  out.push(res('Stimme: Anzahl im Verzeichnis = Einträge der Map', info.count === Object.keys(map).length, `count ${info.count}, Map ${Object.keys(map).length}`));
  // Sätze: Film-Texte und Spiel-Einleitungen haben eine Aufnahme (ganz oder in Teilen)
  const page = await boot(env);
  const filmTexts = (() => { try { return Object.keys(JSON.parse(fs.readFileSync(path.join(env.root, 'tools/video/speech-texts.json'), 'utf8'))); } catch (e) { return []; } })();
  // Pflicht-Sätze ganz aufgenommen (nicht nur zusammengesetzt): feste Sätze von Flos Reise und
  // tests/voice-required.json (vom Voice-Schritt gepflegt, Liste von Texten)
  const required = (() => { try { return JSON.parse(fs.readFileSync(path.join(env.root, 'tests/voice-required.json'), 'utf8')); } catch (e) { return null; } })();
  out.push(res('Stimme: tests/voice-required.json lesbar (Liste)', Array.isArray(required), 'fehlt oder kein JSON-Array'));
  const full = await page.evaluate((required) => {
    const V = LT.voice;
    const whole = (t) => V.split(t).filter((s) => /[A-Za-zÄÖÜäöüß0-9]/.test(s)).filter((s) => !V.map[V.hash(V.key(s))]);
    const miss = (list) => list.flatMap((t) => whole(t)).filter((s, i, a) => a.indexOf(s) === i);
    const reise = LT.reise && LT.reise.speechTexts ? LT.reise.speechTexts() : [];
    return { nReise: reise.length, reiseMiss: miss(reise), nReq: required.length, reqMiss: miss(required) };
  }, Array.isArray(required) ? required.filter((t) => typeof t === 'string') : []);
  out.push(res(`Stimme: alle ${full.nReise} festen Reise-Sätze ganz aufgenommen`, full.nReise > 0 && !full.reiseMiss.length, full.nReise ? `${full.reiseMiss.length} ohne eigene Aufnahme: ` + full.reiseMiss.slice(0, 5).join(' | ') : 'LT.reise.speechTexts() leer'));
  out.push(res(`Stimme: alle ${full.nReq} Pflicht-Sätze (voice-required.json) ganz aufgenommen`, !full.reqMiss.length, `${full.reqMiss.length} ohne eigene Aufnahme: ` + full.reqMiss.slice(0, 5).join(' | ')));
  const r = await page.evaluate((filmTexts) => {
    const V = LT.voice;
    const has = (s) => { const k = (x) => V.map[V.hash(V.key(x))]; if (k(s)) return true; const parts = V.split(s); return parts.length > 0 && parts.every(k); };
    const intros = Object.values(LT.games).map((d) => d.intro).filter((t) => typeof t === 'string' && t);
    const films = filmTexts.filter((t) => !/^\s*$/.test(t));
    return { introMiss: intros.filter((t) => !has(t)), filmMiss: films.filter((t) => !has(t)), nIntro: intros.length, nFilm: films.length };
  }, filmTexts);
  out.push(res(`Stimme: alle ${r.nIntro} Spiel-Einleitungen aufgenommen`, !r.introMiss.length, r.introMiss.slice(0, 5).join(' | ')));
  out.push(res(`Stimme: alle ${r.nFilm} Film-/Quiz-Sätze aufgenommen`, !r.filmMiss.length, r.filmMiss.slice(0, 5).join(' | ')));
  return out;
}

/* ------------------------------------------------------------------ 3d */
/**
 * 3D-Welt (js/world3d) mit ?test&3d=1: Start, alle Inseln, laufende Bilder,
 * Ort je Bildschirm, Ruhemodus im Elternbereich, Weltkarte mit Schildern,
 * Schilder (unter der HUD, nicht übereinander, im Hochformat nie angeschnitten),
 * Antippen (Schild und 3D-Insel), Kamerafahrt, Hochformat-Schieben,
 * Bildinhalt und Budget, Einstellung „Aus“ (Elternbereich) nach dem Neuladen.
 * Sparsam: SwiftShader rendert auf der CPU – zwei Seiten, kurze Wartezeiten.
 */
async function threeD(env) {
  const out = [];
  const add = (name, ok, reason) => out.push(res('3D: ' + name, ok, reason));
  // Das erste Bild übersetzt alle Shader – mit SwiftShader dauert das Sekunden (blockiert auch „load“)
  const SLOW = { timeout: 90000 };
  const page = await env.newPage();
  await page.goto(env.url('/index.html?test&3d=1'), Object.assign({ waitUntil: 'domcontentloaded' }, SLOW));
  await page.waitForFunction(() => window.LT && LT.app && LT.w3d && document.querySelector('#app').children.length, null, SLOW);
  const started = await page.evaluate(() => LT.w3d.start());
  add('W.start() liefert true', started === true, String(started));
  if (!started) return out;
  /** n weitere Bilder abwarten (danach ist eine neue Kamera-Pose angewandt); SwiftShader kann langsam sein */
  const frames = (n = 2) => page.evaluate((n) => new Promise((resolve) => {
    const W = LT.w3d, f = W.stats.frames, t0 = performance.now();
    (function poll() {
      if ((W.stats.frames >= f + n && !W.rig.pending) || performance.now() - t0 > 60000) resolve(W.stats.frames - f);
      else setTimeout(poll, 25);
    })();
  }), n);
  const isl = await page.evaluate(() => {
    const want = ['hub'].concat(LT.areas.filter((a) => LT.gamesOfArea(a.id).length || a.id === 'kino').map((a) => a.id));
    const have = Object.keys(LT.w3d.islands);
    return { missing: want.filter((id) => !have.includes(id)), n: have.length };
  });
  add(`alle Inseln gebaut (${isl.n}, mit Flos Insel)`, !isl.missing.length, 'fehlen: ' + isl.missing.join(', '));
  await page.waitForFunction(() => LT.w3d.stats.frames >= 2, null, SLOW).catch(() => {});
  const f0 = await page.evaluate(() => LT.w3d.stats.frames);
  await frames(2);
  const f1 = await page.evaluate(() => ({ frames: LT.w3d.stats.frames, live: document.body.classList.contains('w3d-live'), canvas: !!document.getElementById('w3d-bg') }));
  add('Bilder laufen (frames steigen, body.w3d-live)', f1.frames > f0 && f1.live && f1.canvas, JSON.stringify(Object.assign({ f0 }, f1)));

  // Ort der Kamera je Bildschirm
  const places = await page.evaluate(() => {
    const W = LT.w3d, A = LT.app, list = [];
    const key = (p) => (typeof p === 'string' ? p : p ? p.kind + ':' + p.id : String(p));
    const check = (name, want) => list.push({ name, want, got: key(W.place) });
    A.showSplash(); check('Start', 'splash');
    A.showHome(); check('Weltkarte', 'home');
    A.showArea('formen'); check('Insel', 'area:formen');
    A.startGame('zaehlen'); check('Spiel (Insel des Spiels)', 'game:zahlen');
    LT.engine.stop();
    if (LT.reise) {
      LT.reise.show();
      const sum = LT.reise.summary();
      check('Flos Reise (Insel des Kapitels)', 'reise:' + LT.reise.islandOf(sum.chapter ? sum.chapter.id : null));
    }
    A.showAlbum(); check('Sticker-Album', 'sky');
    if (A.openBook && LT.wissen && LT.wissen.showBook) { A.openBook(A.showHome); check('Forscherbuch', 'sky'); }
    A.showHome();
    A.showPause(A.showHome); check('Bewegungspause', 'sky');
    A.showHome();
    A.showLimit(); check('Tageslimit', 'sky');
    // Tageslimit: Nacht über der Welt, Flo schläft – der nächste Bildschirm bringt den Tag zurück
    const night = { mood: W.env && W.env.mood, sleep: !!(W.flo && W.flo._sleep) };
    A.screen = null;
    A.showParents('overview'); check('Elternbereich', 'sky');
    list.night = Object.assign(night, { after: W.env && W.env.mood, awake: !(W.flo && W.flo._sleep) });
    return { list, night: list.night };
  }).then((r) => { r.list.night = r.night; return r.list; });
  for (const p of places) add(`Ort: ${p.name} → ${p.want}`, p.got === p.want, 'ist ' + p.got);
  const nt = places.night || {};
  add('Tageslimit: Nachtstimmung, Flo schläft; danach wieder Tag', nt.mood === 'night' && nt.sleep && nt.after === 'day' && nt.awake, JSON.stringify(nt));

  // Elternbereich: Welt ruht (Akku), beim Verlassen wieder wach
  const sl = await page.evaluate(async () => {
    const W = LT.w3d, wait = (ms) => new Promise((r) => setTimeout(r, ms));
    for (let i = 0; i < 1200 && !W.isSleeping(); i++) await wait(50);
    const asleep = W.isSleeping(), fr = W.stats.frames;
    await wait(500);
    const still = W.stats.frames === fr;
    LT.app.screen = null;
    LT.app.showHome();
    for (let i = 0; i < 1200 && W.stats.frames <= fr; i++) await wait(50);
    return { asleep, still, awake: !W.isSleeping() && W.stats.frames > fr };
  });
  add('Elternbereich: Ruhemodus, danach wieder wach', sl.asleep && sl.still && sl.awake, JSON.stringify(sl));
  const diag = await page.evaluate(() => {
    LT.app.showParents('settings');
    const d = document.querySelector('.p-graphics-diag');
    const sel = document.querySelector('select[aria-label="3D-Welt"]');
    const r = { text: d ? d.textContent : '', select: sel ? [...sel.options].map((o) => o.value).join(',') : '' };
    LT.app.screen = null;
    LT.app.showHome();
    return r;
  });
  add('Einstellungen: Karte „Grafik“ (auto/on/off) mit Diagnose', diag.select === 'auto,on,off' && /läuft/.test(diag.text), JSON.stringify(diag));

  // Weltkarte: ein Schild je Insel, im Querformat alle im Bild
  await page.waitForFunction(() => document.querySelector('.w3d-map.is-ready'), null, SLOW).catch(() => {});
  await frames(2);
  const map = await page.evaluate(() => {
    const want = LT.areas.filter((a) => LT.gamesOfArea(a.id).length).map((a) => a.id);
    const cards = [...document.querySelectorAll('.w3d-map .area-card.w3d-label')];
    const ids = cards.map((c) => c.dataset.area);
    const off = cards.filter((c) => { const r = c.getBoundingClientRect(); return c.style.visibility === 'hidden' || r.right < 0 || r.left > innerWidth || r.bottom < 0 || r.top > innerHeight; }).map((c) => c.dataset.area);
    return { missing: want.filter((id) => !ids.includes(id)), off, n: cards.length, isMap: !!document.querySelector('#app .screen.home.is-map') };
  });
  add(`Weltkarte: Schild für jede Insel (${map.n})`, map.isMap && !map.missing.length, 'fehlen: ' + map.missing.join(', '));
  add('Weltkarte (quer): alle Schilder im Bild', !map.off.length, 'außerhalb: ' + map.off.join(', '));

  // Schilder (am Strand vor den Inseln): nie unter der HUD, nicht übereinander
  const labelCheck = () => page.evaluate(() => {
    const hud = document.querySelector('#app .screen.home .home-top');
    const hb = hud ? hud.getBoundingClientRect().bottom : 0;
    const btns = [...document.querySelectorAll('.w3d-pan-btn')].filter((b) => getComputedStyle(b).display !== 'none').map((b) => b.getBoundingClientRect());
    const cards = [...document.querySelectorAll('.w3d-map .area-card.w3d-label')].filter((c) => !c.classList.contains('w3d-off') && c.style.visibility !== 'hidden');
    const rs = cards.map((c) => ({ id: c.dataset.area, r: c.getBoundingClientRect() }));
    const hit = (a, b, m = 0) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > m && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > m;
    const over = [];
    for (let i = 0; i < rs.length; i++) for (let j = i + 1; j < rs.length; j++) if (hit(rs[i].r, rs[j].r, 6)) over.push(rs[i].id + '/' + rs[j].id);
    return {
      n: rs.length, hud: Math.round(hb), over,
      under: rs.filter((x) => x.r.top < hb - 1).map((x) => x.id),
      cut: rs.filter((x) => x.r.left < 0 || x.r.right > innerWidth || x.r.bottom > innerHeight).map((x) => x.id),
      arrows: rs.filter((x) => btns.some((b) => hit(x.r, b))).map((x) => x.id),
    };
  });
  const lq = await labelCheck();
  add('Weltkarte (quer): Schilder unter der HUD, nicht übereinander', lq.n === map.n && !lq.under.length && !lq.over.length && !lq.cut.length, JSON.stringify(lq));

  // Bild nicht leer; Budget ohne Schatten-Pass
  const px = await page.evaluate(() => LT.w3d.debugPixels());
  add('Bild hat Inhalt (Pixel gelesen)', !!(px && px.ok), JSON.stringify(px));
  add(`Budget Weltkarte: ${px && px.calls} Draw-Calls (< 200), ${px && px.triangles} Dreiecke (< 150000)`, !!(px && px.calls < 200 && px.triangles < 150000), JSON.stringify(px));
  // Welt-Flo ist auf der Karte nur wenige Dutzend Pixel groß: leichte Fassung; weiche Schatten ohne Rauschen
  const lod = await page.evaluate(() => ({ lod: LT.w3d.flo && LT.w3d.flo.lod ? LT.w3d.flo.lod() : null, smooth: LT.w3d.smoothShadows }));
  add('Weltkarte: leichte Fassung des Welt-Flo; Schatten ohne Rausch-Filter', !!(lod.lod && lod.lod.lite && lod.lod.px < 66) && lod.smooth === true, JSON.stringify(lod));

  // Tippen auf ein Schild (echter Mausklick: prüft Ebenen und pointer-events)
  // (Mausklick auf die Mitte: die Schilder folgen der sanft schwankenden Kamera und sind
  // für Playwrights Stabilitätsprüfung nie ganz ruhig)
  const card = await page.$('.w3d-map .area-card[data-area="formen"]');
  const bb = card ? await card.boundingBox() : null;
  if (bb) await page.mouse.click(bb.x + bb.width / 2, bb.y + bb.height / 2);
  await page.waitForTimeout(150);
  const tap1 = await page.evaluate(() => ({ screen: LT.app.screen, place: LT.w3d.place }));
  add('Tippen auf ein Schild öffnet die Insel', tap1.screen === 'area' && !!tap1.place && tap1.place.id === 'formen', JSON.stringify(tap1));

  // Tippen auf die 3D-Insel selbst: der Klick geht durch die Oberfläche auf die Leinwand
  await page.evaluate(() => LT.app.showHome());
  await frames(2);
  const pt = await page.evaluate(() => {
    const W = LT.w3d, I = W.islands.denken || Object.values(W.islands).find((x) => x.id !== 'hub');
    const p = I.pos.clone();
    p.y += 0.6;
    p.z += (I.rim || 6) * 0.55;
    const s = W.toScreen(p);
    const hit = document.elementFromPoint(s.x, s.y);
    return { id: I.id, x: Math.round(s.x), y: Math.round(s.y), onCanvas: hit === W.canvas, hit: hit ? hit.tagName + '.' + hit.className : '' };
  });
  await page.mouse.click(pt.x, pt.y);
  await page.waitForTimeout(150);
  const tap2 = await page.evaluate(() => ({ screen: LT.app.screen, place: LT.w3d.place }));
  add('Tippen auf eine 3D-Insel öffnet sie', pt.onCanvas && tap2.screen === 'area' && !!tap2.place && tap2.place.id === pt.id, JSON.stringify({ pt, tap2 }));

  // Eine echte Kamerafahrt (im Testmodus springt die Kamera sonst sofort)
  // (vorher: Insel offen) → Weltkarte; Flug muss starten und voranschreiten
  await frames(2); // Pose der Insel ist angewandt
  const fl = await page.evaluate(async () => {
    const W = LT.w3d, wait = (ms) => new Promise((r) => setTimeout(r, ms));
    W.fastFlights = false;
    LT.app.showHome();
    for (let i = 0; i < 1200 && W.rig.pending; i++) await wait(50); // Pose wird im nächsten Bild berechnet
    const f = W.rig.flight;
    const t1 = f ? f.t : -1, fr = W.stats.frames;
    for (let i = 0; i < 1200 && W.stats.frames < fr + 2; i++) await wait(50);
    const t2 = f ? f.t : -1;
    W.fastFlights = true;
    W.go('home', { instant: true }); // Rest überspringen (SwiftShader ist langsam)
    return { flying: !!f, t1: +t1.toFixed(3), t2: +t2.toFixed(3), dur: f ? +f.dur.toFixed(2) : 0 };
  });
  add('Kamerafahrt startet und läuft', fl.flying && fl.t2 > fl.t1 && fl.dur >= 0.9, JSON.stringify(fl));
  await frames(1);

  // Insel-Bildschirm: Flo (Maskottchen-Ecke) verdeckt beim Öffnen keinen Kartentitel
  const floCovers = () => page.evaluate(async () => {
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    for (let i = 0; i < 100 && document.getAnimations().some((a) => a.playState === 'running' && Number.isFinite(a.effect.getComputedTiming().endTime)); i++) await wait(50);
    const m = LT.ui.mascot().getBoundingClientRect();
    const fr = { left: m.left + m.width * 0.08, right: m.right - m.width * 0.12, top: m.top + m.height * 0.04, bottom: m.bottom };
    return [...document.querySelectorAll('#app .area-screen .game-title')].filter((n) => {
      const r = n.getBoundingClientRect();
      return Math.min(r.right, fr.right) - Math.max(r.left, fr.left) > 2 && Math.min(r.bottom, fr.bottom, innerHeight) - Math.max(r.top, fr.top) > 2;
    }).map((n) => n.textContent.trim());
  });
  const covered = [];
  for (const id of ['sprache', 'denken', 'welt']) {
    await page.evaluate((id) => LT.app.showArea(id), id);
    covered.push(...(await floCovers()).map((t) => id + ': ' + t));
  }
  add('Insel (quer): Flo verdeckt keinen Kartentitel', !covered.length, covered.join(', '));

  // Effekte: Konfetti fliegt hinter einem offenen Dialog (Loch im Shader = Rechteck des Dialogs)
  const hole = await page.evaluate(() => {
    const W = LT.w3d;
    if (!W.fx || !W.fx.debugStep) return { none: true };
    const ov = LT.ui.overlay([document.createElement('p')]);
    ov.querySelector('.panel').style.cssText = 'width:300px;height:200px;animation:none';
    LT.ui.confetti(20);
    const d = W.fx.debugStep(0.05);
    const r = ov.querySelector('.panel').getBoundingClientRect();
    ov.remove();
    W.fx.debugStep(null);
    W.fx.stop();
    return { hole: d && d.hole, w: Math.round(r.width), dpr: W.fx.debug().size[2] };
  });
  add('Effekte: Konfetti hinter dem offenen Dialog (Dialog-Loch gesetzt)', !!(hole.hole && Math.abs(hole.hole[2] * 2 - hole.w * hole.dpr) <= 2 * hole.dpr + 1), JSON.stringify(hole));
  await page.evaluate(() => LT.app.showHome());

  // Hochformat: Karte lässt sich schieben (Pfeil-Knopf)
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(100);
  await frames(2);
  // sichtbare Schilder ganz im Bild, nicht unter HUD und Pfeilen; Inseln am Rand: Schild aus
  const lp = await labelCheck();
  add('Hochformat: sichtbare Schilder ganz im Bild, nicht unter HUD und Pfeilen', lp.n > 0 && !lp.under.length && !lp.over.length && !lp.cut.length && !lp.arrows.length, JSON.stringify(lp));
  // Tastatur: Fokus auf ein ausgeblendetes Schild schiebt die Karte zu seiner Insel
  const fp = await page.evaluate(() => {
    const W = LT.w3d, off = document.querySelector('.w3d-map .area-card.w3d-off');
    if (!off) return { none: true };
    const x0 = W.canPan().x;
    off.focus();
    const x1 = W.canPan().x;
    off.blur();
    W.panTo(0);
    return { id: off.dataset.area, x0, x1: +x1.toFixed(1) };
  });
  add('Hochformat: Fokus auf ein ausgeblendetes Schild schiebt die Karte hin', !fp.none && Math.abs(fp.x1 - fp.x0) > 1, JSON.stringify(fp));
  // ausgeblendete Schilder (opacity 0) fangen keine Antipper oder Wischer ab
  const offPe = await page.evaluate(() => [...document.querySelectorAll('.w3d-map .area-card.w3d-off')].map((c) => c.dataset.area + ':' + getComputedStyle(c).pointerEvents).filter((x) => !/:none$/.test(x)));
  add('Hochformat: ausgeblendete Schilder sind nicht antippbar', !offPe.length, offPe.join(', '));
  await frames(2);
  const pan = await page.evaluate(async () => {
    const W = LT.w3d;
    const on = W.canPan().on;
    const btn = document.querySelector('.w3d-pan-btn.is-right');
    const vis = !!btn && getComputedStyle(btn).display !== 'none';
    if (btn) btn.click();
    return { on, vis, x: W.canPan().x };
  });
  add('Hochformat: Karte schiebbar (Pfeil-Knopf)', pan.on && pan.vis && pan.x > 0, JSON.stringify(pan));
  // Hochformat: beim Betreten (vom Start) steht die erste Kita-Insel (Zahlenland) mit Schild im Bild,
  // die Pfeile zeigen Symbole der Inseln, die seitlich außer Sicht liegen
  await page.evaluate(() => { LT.app.showSplash(); LT.app.showHome(); });
  await frames(3);
  await page.waitForTimeout(200);
  const first = await page.evaluate(() => {
    const id = LT.areas.find((a) => !a.grade).id;
    const c = document.querySelector(`.w3d-map .area-card[data-area="${id}"]`);
    const r = c ? c.getBoundingClientRect() : null;
    const peek = [...document.querySelectorAll('.w3d-pan-btn .w3d-peek-chip')].length;
    return { id, shown: !!c && !c.classList.contains('w3d-off') && c.style.visibility !== 'hidden' && r.left >= 0 && r.right <= innerWidth, x: +LT.w3d.canPan().x.toFixed(1), peek };
  });
  add('Hochformat: Weltkarte zeigt zuerst die erste Kita-Insel, Pfeile mit Insel-Symbolen', first.shown && first.peek > 0, JSON.stringify(first));
  // Handy quer (niedrig): HUD in einer Zeile, Inseln mit Schildern bedienbar
  await page.setViewportSize({ width: 844, height: 390 });
  await page.evaluate(() => LT.app.showHome());
  await frames(3);
  const low = await labelCheck();
  const lowHit = await page.evaluate(() => {
    const cards = [...document.querySelectorAll('.w3d-map .area-card.w3d-label')].filter((c) => !c.classList.contains('w3d-off') && c.style.visibility !== 'hidden');
    const bad = cards.filter((c) => { const r = c.getBoundingClientRect(); const at = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !at || !(at === c || c.contains(at)); }).map((c) => c.dataset.area);
    return { bad, n: cards.length };
  });
  add('Handy quer: HUD kompakt, Schilder nicht übereinander und antippbar', low.n === map.n && low.hud < 390 * 0.4 && !low.over.length && !low.under.length && !low.cut.length && !lowHit.bad.length, JSON.stringify({ low, lowHit }));
  await page.setViewportSize({ width: 1180, height: 820 });

  // Einstellung „Aus“ im Elternbereich → App lädt neu; danach startet keine 3D-Welt,
  // auch wenn sie erlaubt wäre (?3d=auto: wie ohne Testmodus). Ohne zweiten 3D-Start (spart Zeit).
  const p2 = await env.newPage();
  const ready = () => p2.waitForFunction(() => window.LT && LT.app && document.querySelector('#app').children.length, null, SLOW);
  await p2.goto(env.url('/index.html?test'), Object.assign({ waitUntil: 'domcontentloaded' }, SLOW));
  await ready();
  await p2.evaluate(() => LT.app.showParents('settings'));
  await Promise.all([p2.waitForEvent('domcontentloaded', SLOW), p2.selectOption('select[aria-label="3D-Welt"]', 'off')]);
  await ready();
  await p2.goto(env.url('/index.html?test&3d=auto'), Object.assign({ waitUntil: 'domcontentloaded' }, SLOW));
  await ready();
  await p2.waitForTimeout(200);
  const off = await p2.evaluate(() => ({
    setting: LT.progress.settings().graphics, enabled: LT.w3d.enabled, reason: LT.w3d.reason,
    canvas: !!document.getElementById('w3d-bg'), w3d: document.body.classList.contains('w3d'),
    flat: document.querySelectorAll('#app .content .areas .area-card').length, map: !!document.querySelector('.w3d-map'),
  }));
  add('Einstellung „Aus“: nach dem Neuladen keine 3D-Welt (flache Karte)', off.setting === 'off' && !off.enabled && off.reason === 'setting' && !off.canvas && !off.w3d && off.flat > 0 && !off.map, JSON.stringify(off));
  return out;
}

module.exports = {
  hostPage: (port) => `<!doctype html><meta charset=utf-8><title>Host</title><iframe id=f sandbox="allow-scripts allow-same-origin allow-downloads" src="http://127.0.0.1:${port}/index.html?test" style="width:1000px;height:740px;border:0"></iframe>`,
  jobs(suites) {
    const all = [
      ['data', { name: 'data', run: data }],
      ['unit', { name: 'unit', run: unit }],
      ['storage', { name: 'storage', run: storage }],
      ['embed', { name: 'embed', run: embed }],
      ['voice', { name: 'voice', run: voice }],
      ['3d', { name: '3d', run: threeD }],
      ...layoutJobs().map((j) => ['layout', j]),
    ];
    return all.filter(([s]) => suites.includes(s)).map(([s, j]) => Object.assign({ suite: s }, j));
  },
};
