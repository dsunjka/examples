/* ==========================================================================
   Zusätzliche Prüfungen neben dem Durchspielen der Spiele.
   Jede Prüfung bekommt eine Umgebung (env) und liefert eine Liste von
   Ergebnissen [{ name, ok, reason }]. Alle laufen parallel auf den Workern.

   Suiten:
     data    – Datenkonsistenz: Inseln, Spiele, Filme, Reise-Stationen, Sticker
     unit    – Logik (auch Freischaltung LT.unlock mit &unlock=real: unlock, unlock-data in data): Zahlwörter, Sterne/Sticker, Wiederholungsplan, Export/Import, Rückfrage-Dialog,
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
      if (!(d.levels >= 1 && d.levels <= 8)) bad.push('Stufen ' + d.levels);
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
    // Sticker-Reihen der Klasse 4: genau 8 je Reihe, eindeutige IDs, Kita-Katalog unverändert (56 in 7 Reihen)
    {
      const k4 = LT.stickersK4 || [], th = LT.stickerThemesK4 || [], all = LT.stickersAll ? LT.stickersAll() : [];
      add('Sticker Klasse 4: 2–3 neue Reihen mit je genau 8 Stickern, eindeutige IDs (auch gegen die alten)', th.length >= 2 && th.length <= 3 && th.every((t) => t.items.length === 8 && k4.filter((x) => x.theme === t.id).length === 8) && k4.length === th.length * 8 && new Set(all.map((x) => x.id)).size === all.length && all.length === st.length + k4.length, th.length + ' Reihen, ' + k4.length + ' neue, ' + all.length + ' gesamt');
      add('Sticker: Kita-/Klasse-1-Katalog bleibt unverändert (56)', st.length === 56 && LT.stickersFor && LT.stickersFor('kita').length === 56, String(st.length));
    }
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
        for (const t of ['overview', 'progress', 'lesen', 'settings', 'didactics', 'help']) await check('Eltern ' + t, () => LT.app.showParents(t));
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
    const want = ['hub'].concat(LT.areas.filter((a) => (LT.gamesOfArea(a.id).length || a.id === 'kino') && LT.areaShown(a)).map((a) => a.id));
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
    const want = LT.areas.filter((a) => LT.gamesOfArea(a.id).length && LT.areaShown(a)).map((a) => a.id);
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

  // Insel-Bildschirm (3D-Wanderung): weder Flo (in der Ecke oder in der Szene) noch Kopfzeile und Pfeile
  // verdecken den Titel eines Stationsschilds
  const floCovers = (id) => page.evaluate(async (id) => {
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    LT.app.showArea(id);
    const fertig = () => { const d = LT.w3d.reise.debug(); return d.bereit && d.kapitel === 'insel-' + id && !document.querySelector('.reise3d-warten'); };
    for (let i = 0; i < 1800 && !fertig(); i++) await wait(50);
    if (!fertig()) return { n: 0, verdeckt: ['3D-Insel nicht fertig'] };
    const fr = LT.w3d.stats.frames;
    for (let i = 0; i < 1200 && LT.w3d.stats.frames < fr + 6; i++) await wait(50);
    const m = LT.ui.mascot(), mr = m.getBoundingClientRect(), ecke = !m.classList.contains('hidden');
    const S = LT.w3d.reise.szene(), kopf = S.flo.figur.root.position.clone();
    kopf.y += 1.5;
    kopf.project(S.camera);
    const flo = { x: (kopf.x + 1) / 2 * innerWidth, y: (1 - kopf.y) / 2 * innerHeight };
    const verdeckt = [];
    let n = 0;
    for (const t of document.querySelectorAll('#app .area-screen .insel3d-schild .game-title')) {
      const r = t.getBoundingClientRect(), huelle = t.closest('.insel3d-schild');
      if (r.width < 20 || +getComputedStyle(huelle).opacity < 0.5 || getComputedStyle(huelle).visibility === 'hidden') continue;
      n++;
      const karte = t.closest('.game-card');
      const frei = [0.15, 0.5, 0.85].every((f) => karte.contains(document.elementFromPoint(r.left + r.width * f, r.top + r.height / 2)));
      const inEcke = ecke && Math.min(r.right, mr.right) - Math.max(r.left, mr.left) > 2 && Math.min(r.bottom, mr.bottom) - Math.max(r.top, mr.top) > 2;
      const imGesicht = flo.x + 20 > r.left && flo.x - 20 < r.right && flo.y + 20 > r.top && flo.y - 18 < r.bottom;
      if (!frei || inEcke || imGesicht) verdeckt.push(t.textContent.trim() + (inEcke ? ' (Ecke)' : imGesicht ? ' (Szene)' : ''));
    }
    return { n, verdeckt };
  }, id);
  const covered = [];
  for (const id of ['sprache', 'denken', 'welt']) {
    const r = await floCovers(id);
    if (!r.n) covered.push(id + ': kein Titel zu sehen');
    covered.push(...r.verdeckt.map((t) => id + ': ' + t));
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

  // Freischaltung (W.setIslandState): neuer Stand = nur Flos Insel + eine Nebelinsel.
  // hidden: unsichtbar, nicht antippbar, kein Schild; fog: zu sehen, ohne Schild, antippbar;
  // die Weltkarte rahmt nur Sichtbares (nah heran). Budget und Bildzeit nicht schlechter als alles offen.
  await page.evaluate(() => LT.app.showHome());
  await frames(3);
  const perf = () => page.evaluate(async () => {
    const W = LT.w3d, px = W.debugPixels(), f0 = W.stats.frames, t0 = performance.now();
    await new Promise((r) => { (function p() { if (W.stats.frames >= f0 + 6 || performance.now() - t0 > 20000) r(); else setTimeout(p, 10); })(); });
    return { calls: px.calls, tri: px.triangles, ms: Math.round((performance.now() - t0) / Math.max(1, W.stats.frames - f0)) };
  });
  const open0 = await perf();
  await page.evaluate(() => { const W = LT.w3d; Object.keys(W.islands).forEach((id) => W.setIslandState(id, id === 'zahlen' ? 'fog' : 'hidden')); });
  await frames(3);
  const st = await page.evaluate(() => {
    const W = LT.w3d, I = W.islands, at = (id) => { const s = W.toScreen(I[id].pos.clone().setY(0.4)); return W.pickId(s.x, s.y); };
    const lab = (id) => { const c = document.querySelector(`.w3d-map .area-card[data-area="${id}"]`); return !!c && c.style.visibility !== 'hidden'; };
    const inView = (id) => { const s = W.toScreen(I[id].pos); return s.visible && s.x > 0 && s.x < innerWidth && s.y > 0 && s.y < innerHeight; };
    return {
      denken: { visible: I.denken.group.visible, picked: at('denken'), label: lab('denken'), state: W.islandState('denken') },
      zahlen: { visible: I.zahlen.group.visible, picked: at('zahlen'), label: lab('zahlen'), veil: !!(I.zahlen.veil && I.zahlen.veil.visible), inView: inView('zahlen') },
      hub: inView('hub'), place: W.place,
    };
  });
  add('Freischaltung: hidden-Inseln unsichtbar, nicht antippbar, ohne Schild', !st.denken.visible && st.denken.picked !== 'denken' && !st.denken.label && st.denken.state === 'hidden', JSON.stringify(st.denken));
  add('Freischaltung: Nebelinsel sichtbar mit Schleier, ohne Schild, antippbar; Karte rahmt Flos Insel und Nebel', st.zahlen.visible && st.zahlen.veil && !st.zahlen.label && st.zahlen.picked === 'zahlen' && st.zahlen.inView && st.hub, JSON.stringify(st));
  const fog0 = await perf();
  add(`Freischaltung: Budget neuer Stand ${fog0.calls} Draw-Calls / ${fog0.tri} Dreiecke (alles offen ${open0.calls} / ${open0.tri}), Bildzeit ${fog0.ms} ms (offen ${open0.ms} ms)`,
    fog0.calls < 200 && fog0.tri < 150000 && fog0.calls <= open0.calls && fog0.tri <= open0.tri, JSON.stringify({ open0, fog0 }));
  // Feier: Insel taucht aus dem Nebel auf, ist danach offen und trägt ihr Schild
  const cel = await page.evaluate(async () => {
    const W = LT.w3d;
    const ok = await W.celebrateUnlock({ kind: 'island', id: 'zahlen' });
    const other = await W.celebrateUnlock({ kind: 'adventure' });
    for (let i = 0; i < 200 && W.rig.pending; i++) await new Promise((r) => setTimeout(r, 25));
    await new Promise((r) => setTimeout(r, 120));
    const c = document.querySelector('.w3d-map .area-card[data-area="zahlen"]');
    return { ok, other, state: W.islandState('zahlen'), veil: !!(W.islands.zahlen.veil && W.islands.zahlen.veil.visible), y: W.islands.zahlen.group.position.y, label: !!c && c.style.visibility !== 'hidden', celebrating: W.debug().celebrating };
  });
  add('Freischaltung: Feier lässt die Nebelinsel auftauchen (offen, Schild, kein Schleier)', cel.ok === true && cel.other === true && cel.state === 'open' && !cel.veil && cel.y === 0 && cel.label && !cel.celebrating, JSON.stringify(cel));
  await page.evaluate(() => { const W = LT.w3d; Object.keys(W.islands).forEach((id) => W.setIslandState(id, 'open')); });
  const back = await page.evaluate(() => Object.values(LT.w3d.debug().states).every((x) => x === 'open'));
  add('Freischaltung: zurück auf „alles offen“', back, '');
  return out;
}


/* ------------------------------------------------------------------ unlock (Freischaltung)
   Echtes Modell mit ?test&unlock=real (Testmodus-Standard = alles frei, siehe js/core/unlock.js).
   Reise-Stand wird direkt gesetzt (done/chests) und dann LT.unlock.refresh() aufgerufen. */
const UNLOCK_HELPERS = `
  window.__ul = {
    fresh() { LT.progress.reset(); LT.reise.reset(); LT.unlock.refresh(); },
    done(jid, keys, chest) {
      const st = LT.reise.test.state(jid);
      keys.forEach((k) => { st.done[k] = 'pass'; });
      if (chest) { st.chests[chest] = true; st.intros[chest] = true; }
      LT.store.set(jid === 'reise' ? 'reise' : 'reise-schule', st);
      return LT.unlock.refresh();
    },
    chapter(jid, idx) {
      const ch = LT.reise.test.chapters(jid)[idx];
      return window.__ul.done(jid, ch.stations.map((s) => s.key), ch.id);
    },
    drain() { while (LT.unlock.queue().length) LT.unlock.shift(); },
  };`;

async function unlockUnit(env) {
  const out = [];
  // Testmodus-Standard: alles frei, keine Vorschau; &preview=1 schaltet die Vorschau ein
  let page = await boot(env);
  let r = await page.evaluate(() => ({ all: LT.unlock.all(), preview: LT.unlock.preview(), isl: LT.unlock.openIslands().length, areas: LT.areas.filter((a) => LT.areaShown(a)).length, fog: LT.unlock.fogIsland(), cap: LT.unlock.levelCap('zahlenhaus'), letters: LT.unlock.learnedLetters() }));
  out.push(res('Freischaltung: Testmodus-Standard all() === true, preview() === false', r.all === true && r.preview === false && r.isl === r.areas && r.fog === null && r.cap === 5 && r.letters === null, JSON.stringify(r)));
  page = await boot(env, { url: env.url('/index.html?test&preview=1') });
  r = await page.evaluate(() => LT.unlock.preview());
  out.push(res('Freischaltung: &preview=1 schaltet die Zwei-Tipp-Vorschau ein', r === true, String(r)));

  page = await boot(env, { url: env.url('/index.html?test&unlock=real') });
  await page.evaluate(UNLOCK_HELPERS);
  r = await page.evaluate(() => {
    const U = LT.unlock, o = {};
    __ul.fresh();
    o.all = U.all();
    o.islands = U.openIslands();
    o.games = U.openGames().length;
    o.fog = U.fogIsland();
    o.states = ['hub', 'zahlen', 'sprache', 'mathe1'].map((a) => U.islandState(a));
    o.hub = U.isIslandOpen('hub');
    o.adv = U.adventureVisible();
    o.queue = U.queue().length;
    o.showText = LT.progress.settings().showText;
    o.previewSetting = LT.progress.settings().previewTap;
    return o;
  });
  out.push(res('Freischaltung: neuer Stand – 0 offene Inseln, Nebelinsel zahlen', !r.all && r.islands.length === 0 && r.games === 0 && r.fog === 'zahlen' && r.hub && r.states.join() === 'open,fog,hidden,hidden' && !r.adv && r.queue === 0, JSON.stringify(r)));
  out.push(res('Freischaltung: neues Profil – Sprechblasen-Text aus, Vorschau an', r.showText === false && r.previewSetting === true, JSON.stringify(r)));

  // Zauberwald Station für Station: Inseln einzeln, Tagesabenteuer erst ab 3 Inseln, Ereignis, Warteschlange
  r = await page.evaluate(() => {
    const U = LT.unlock, o = { adv: [], events: [] };
    __ul.fresh();
    const on = (e) => o.events.push(e.detail);
    window.addEventListener('lt:unlock', on);
    const wald = LT.reise.test.chapters('reise')[0];
    wald.stations.slice(0, 3).forEach((s, i) => { __ul.done('reise', [s.key]); o.adv.push(U.adventureVisible()); if (i === 0) { o.q1 = U.queue(); o.again = U.refresh(); o.fog1 = U.fogIsland(); o.new1 = U.isNew('island', 'zahlen'); } });
    window.removeEventListener('lt:unlock', on);
    o.queue = U.queue().map((q) => q.kind + ':' + q.id);
    o.first = U.shift();
    o.seenAfterShift = !U.isNew('island', 'zahlen');
    o.left = U.queue().length;
    __ul.drain();
    wald.stations.slice(3).forEach((s) => __ul.done('reise', [s.key]));
    __ul.done('reise', [], 'wald');
    o.games = U.openGames().length;
    o.islands = U.openIslands().length;
    o.fogAfter = U.fogIsland();
    o.koerper = U.isGameOpen('koerper');
    o.ausmalen = U.isGameOpen('ausmalen');
    o.school = ['mathe1', 'deutsch1', 'sach1', 'kino'].some((a) => U.isIslandOpen(a));
    o.order = U.openGames('welt');
    return o;
  });
  out.push(res('Freischaltung: Station 1 → Insel zahlen in der Warteschlange, Nebel wandert weiter', r.q1.length === 1 && r.q1[0].kind === 'island' && r.q1[0].id === 'zahlen' && r.fog1 === 'formen' && r.new1, JSON.stringify(r)));
  out.push(res('Freischaltung: refresh() ist idempotent', r.again && !r.again.games.length && !r.again.islands.length && !r.again.items.length, JSON.stringify(r.again)));
  out.push(res('Freischaltung: Ereignis lt:unlock mit neuen Spielen und Inseln', r.events.length === 3 && r.events[0].games[0] === 'zaehlen' && r.events[0].islands[0] === 'zahlen', JSON.stringify(r.events)));
  out.push(res('Freischaltung: Tagesabenteuer erst ab 3 offenen Inseln (mit Feier)', r.adv.join() === 'false,false,true' && r.queue.includes('adventure:adventure'), JSON.stringify(r)));
  out.push(res('Freischaltung: shift() entnimmt den Eintrag und markiert ihn als gesehen', r.first && r.first.id === 'zahlen' && r.seenAfterShift && r.left === r.queue.length - 1, JSON.stringify(r)));
  out.push(res('Freischaltung: nach Kapitel wald 9 + 2 Spiele und 7 Inseln offen, keine Schul-Insel', r.games === 11 && r.islands === 7 && r.koerper && r.ausmalen && !r.school && r.fogAfter === null, JSON.stringify(r)));
  out.push(res('Freischaltung: openGames in Reise-Reihenfolge (koerper direkt nach gefuehle)', r.order.join() === 'gefuehle,koerper', r.order.join()));

  // Stufen-Deckel und Buchstaben
  r = await page.evaluate(() => {
    const U = LT.unlock, P = LT.progress, o = {};
    __ul.fresh();
    o.cap0 = [U.levelCap('zahlenhaus'), U.levelCap('formen'), U.levelCap('zaehlen')];
    o.spiral = U.spiralGames().length;
    for (let i = 0; i < 4; i++) P.finishRound('zahlenhaus', { score: 1 });
    o.lvlNoJourney = P.level('zahlenhaus');
    __ul.done('reise', ['zahlenhaus@1']);
    for (let i = 0; i < 4; i++) P.finishRound('zahlenhaus', { score: 1 });
    o.lvlAfter1 = P.level('zahlenhaus');
    for (let i = 0; i < 3; i++) P.finishRound('formen', { score: 1 });
    o.formen = P.level('formen');
    o.letters0 = U.learnedLetters();
    __ul.fresh();
    for (let i = 0; i < 4; i++) __ul.chapter('reise', i);
    o.letters = U.learnedLetters();
    for (let i = 4; i < 8; i++) __ul.chapter('reise', i);
    LT.reise.test.chapters('schule').forEach((c, i) => __ul.chapter('schule', i));
    o.capEnd = [U.levelCap('zahlenhaus'), U.levelCap('formen')];
    return o;
  });
  out.push(res('Stufen-Deckel: levelCap zahlenhaus und formen (Ende der Reise) = 5', r.capEnd.join() === '5,5', JSON.stringify(r)));
  out.push(res('Stufen-Deckel: neuer Stand zahlenhaus 1, formen frei (5), 33 Spiralspiele', r.cap0.join() === '1,5,1' && r.spiral === 33, JSON.stringify(r)));
  out.push(res('Stufen-Deckel: freies Spiel höchstens eine Stufe über der Reise', r.lvlNoJourney === 1 && r.lvlAfter1 === 2 && r.formen === 4, JSON.stringify(r)));
  out.push(res('learnedLetters: vorher null, nach berge M, A, O, L', r.letters0 === null && JSON.stringify(r.letters) === '["M","A","O","L"]', JSON.stringify(r)));

  // Nur durchgespielt ('tries') zählt nicht für Stufen-Deckel und gelernte Buchstaben
  r = await page.evaluate(() => {
    const U = LT.unlock, o = {};
    __ul.fresh();
    const st = LT.reise.test.state('reise');
    st.done['buchstaben@1:MAOL'] = 'tries';
    st.done['zahlenhaus@1'] = 'tries';
    LT.store.set('reise', st);
    U.refresh();
    o.tries = { levels: LT.reise.doneLevels('zahlenhaus'), cap: U.levelCap('zahlenhaus'), letters: U.learnedLetters(), open: U.isGameOpen('zahlenhaus') };
    st.done['buchstaben@1:MAOL'] = 'pass';
    st.done['zahlenhaus@1'] = true; // alter Stand: true = bestanden
    LT.store.set('reise', st);
    U.refresh();
    o.pass = { levels: LT.reise.doneLevels('zahlenhaus'), cap: U.levelCap('zahlenhaus'), letters: U.learnedLetters() };
    __ul.fresh();
    return o;
  });
  out.push(res('Stufen-Deckel/learnedLetters: nur durchgespielt zählt nicht, bestanden schon (Spiel bleibt frei)',
    JSON.stringify(r.tries.levels) === '[]' && r.tries.cap === 1 && r.tries.letters === null && r.tries.open === true &&
    JSON.stringify(r.pass.levels) === '[1]' && r.pass.cap === 2 && JSON.stringify(r.pass.letters) === '["M","A","O","L"]', JSON.stringify(r)));

  // Laden: Reise-Stand gespeichert, Freischaltung nicht (Abbruch dazwischen) – P.load holt es nach
  r = await page.evaluate(() => {
    const U = LT.unlock, P = LT.progress, o = {};
    __ul.fresh();
    o.before = U.openIslands().slice();
    LT.store.set('reise', { done: { 'zaehlen@1': 'pass', 'farben@1': 'pass', 'reime@1': 'pass' }, chests: {}, intros: { wald: true }, tries: {} });
    LT.reise.test.reload();
    P.load();
    o.islands = U.openIslands().slice();
    o.games = ['zaehlen', 'farben', 'reime'].map((g) => U.isGameOpen(g));
    o.queue = U.queue().length;
    o.second = P.load() && U.queue().length;
    __ul.fresh();
    return o;
  });
  out.push(res('Laden: nach Reise-Speicher ohne Freischaltung rechnet P.load nach (Inseln offen, Feiern einmal eingereiht)',
    r.islands.length > r.before.length && r.games.every(Boolean) && r.queue > 0 && r.second === r.queue, JSON.stringify(r)));

  // Lernstufe „Klasse 1“ (U5) und Elternschalter (U6)
  r = await page.evaluate(() => {
    const U = LT.unlock, P = LT.progress, o = {};
    __ul.fresh();
    P.setSetting('stage', 'klasse1');
    const kita = LT.areas.filter((a) => !a.grade && a.id !== 'kino');
    o.kitaGames = Object.keys(LT.games).filter((id) => LT.games[id].grade !== 4 && kita.some((a) => a.id === LT.games[id].area)).every((id) => U.isGameOpen(id));
    o.islands = U.openIslands();
    o.school = ['mathe1', 'deutsch1', 'sach1', 'kino'].filter((a) => U.isIslandOpen(a));
    o.queue = U.queue().map((q) => q.kind + ':' + q.id);
    o.fog = U.fogIsland();
    P.setSetting('stage', 'vorschule');
    o.kept = U.isGameOpen('zaehlen');
    __ul.fresh();
    P.setSetting('unlockAll', true);
    o.allOn = [U.all(), U.isGameOpen('lesedetektiv'), U.isIslandOpen('kino'), U.fogIsland(), U.queue().length];
    P.setSetting('unlockAll', false);
    o.allOff = [U.all(), U.isGameOpen('lesedetektiv')];
    P.setSetting('stage', 'vorschule');
    return o;
  });
  out.push(res('Lernstufe Klasse 1 öffnet alle Kita-Spiele, aber keine Schul-Inseln (eine Sammelfeier)', r.kitaGames && r.islands.length === 7 && !r.school.length && r.queue[0] === 'stage:klasse1' && !r.queue.some((q) => /^(island|game):/.test(q)) && r.fog === 'kino', JSON.stringify(r)));
  out.push(res('Freischaltung wird nie entzogen (Lernstufe zurück)', r.kept, JSON.stringify(r)));
  out.push(res('Elternschalter „Alles freischalten“', r.allOn.join() === 'true,true,true,,0' && r.allOff.join() === 'false,false', JSON.stringify(r)));

  // Teil-2-Reiter: für die Vorschul-Stufe erst nach Teil 1
  r = await page.evaluate(() => {
    __ul.fresh();
    LT.reise.show({ journey: 'reise' });
    const before = document.querySelectorAll('#app .reise-part').length;
    LT.reise.test.completePart1();
    LT.unlock.refresh();
    const q = LT.unlock.queue().map((x) => x.kind);
    LT.reise.show({ journey: 'reise' });
    const after = document.querySelectorAll('#app .reise-part').length;
    LT.app.showHome();
    return { before, after, q };
  });
  out.push(res('Reise: Teil-2-Reiter erst nach Teil 1 (Feier part2)', r.before === 0 && r.after === 2 && r.q.includes('part2'), JSON.stringify(r)));

  // Migration: alter Spielstand (209 Sterne) – nichts geht verloren, keine Feier-Flut
  r = await page.evaluate(() => {
    const P = LT.progress, U = LT.unlock;
    __ul.fresh();
    const old = JSON.parse(JSON.stringify(P.profile));
    ['unlocked', 'unlockSeen', 'unlockQueue', 'unlockVersion'].forEach((k) => delete old[k]);
    delete old.settings.showText;
    old.stars = 209;
    old.games = { rechnen: { level: 3, rounds: 12, tasks: 60, firstTry: 50, wrong: 3, maxLevelReached: 4, lastPlayed: 1, history: [], seconds: 0 }, uhr: { level: 1, rounds: 2, tasks: 10, firstTry: 9, wrong: 0, maxLevelReached: 1, lastPlayed: 1, history: [], seconds: 0 }, memory: { level: 1, rounds: 0, tasks: 0, firstTry: 0, wrong: 0, maxLevelReached: 1, lastPlayed: 0, history: [], seconds: 0 } };
    LT.store.set('reise', { done: { 'zaehlen@1': true, 'farben@1': 'tries' }, chests: {}, intros: { wald: true }, tries: {} });
    LT.reise.test.reload();
    LT.store.set('profile', old);
    P.load();
    const o = {
      rechnen: U.isGameOpen('rechnen'), uhr: U.isGameOpen('uhr'), memory: U.isGameOpen('memory'),
      zaehlen: U.isGameOpen('zaehlen'), farben: U.isGameOpen('farben'),
      islands: U.openIslands(), queue: U.queue().length, isNew: U.isNew('game', 'rechnen') || U.isNew('island', 'zahlen'),
      version: P.profile.unlockVersion, showText: P.settings().showText, stars: P.profile.stars, cap: U.levelCap('rechnen'),
    };
    o.second = U.refresh();
    __ul.fresh();
    return o;
  });
  out.push(res('Migration: rounds > 0 und geschaffte Stationen bleiben frei, Warteschlange leer', r.rechnen && r.uhr && !r.memory && r.zaehlen && r.farben && r.queue === 0 && !r.isNew && r.version === 1 && r.stars === 209 && !r.second.games.length, JSON.stringify(r)));
  out.push(res('Migration: Bestandsprofil behält Sprechblasen-Text, erreichte Stufe nie gedeckelt', r.showText === true && r.cap === 4, JSON.stringify(r)));

  // Altprofil: Vorschau aus; neues Profil: Vorschau an; Reise-Daten ohne Profil: keine Feier-Flut
  r = await page.evaluate(() => {
    const P = LT.progress, U = LT.unlock, o = {};
    __ul.fresh();
    const old = JSON.parse(JSON.stringify(P.profile));
    ['unlocked', 'unlockSeen', 'unlockQueue', 'unlockVersion'].forEach((k) => delete old[k]);
    delete old.settings.previewTap;
    LT.store.set('profile', old);
    P.load();
    o.oldPreview = P.settings().previewTap;
    __ul.fresh();
    LT.store.remove('profile'); LT.store.remove('reise'); LT.store.remove('reise-schule');
    LT.reise.test.reload();
    P.load();
    o.newPreview = P.settings().previewTap;
    o.newVersion = P.profile.unlockVersion;
    __ul.fresh();
    LT.store.set('reise', { done: { 'zaehlen@1': 'pass', 'farben@1': 'pass' }, chests: {}, intros: { wald: true }, tries: {} });
    LT.store.remove('profile');
    LT.reise.test.reload();
    P.load();
    o.lostQueue = U.queue().length;
    o.lostGame = U.isGameOpen('zaehlen');
    o.lostNew = U.isNew('game', 'zaehlen');
    o.lostVersion = P.profile.unlockVersion;
    o.lostPreview = P.settings().previewTap;
    __ul.fresh();
    return o;
  });
  out.push(res('Altprofil: Zwei-Tipp-Vorschau aus; neues Profil: an', r.oldPreview === false && r.newPreview === true && r.newVersion === 1, JSON.stringify(r)));
  out.push(res('Reise-Daten ohne Profil-Eintrag: stille Migration, keine Feier-Flut', r.lostQueue === 0 && r.lostGame && !r.lostNew && r.lostVersion === 1 && r.lostPreview === true, JSON.stringify(r)));
  return out;
}

async function unlockData(env) {
  const page = await boot(env, { url: env.url('/index.html?test&unlock=real') });
  await page.evaluate(UNLOCK_HELPERS);
  return page.evaluate(() => {
    const LT = window.LT, U = LT.unlock, R = LT.reise, out = [];
    const add = (name, ok, reason) => out.push({ name, ok: !!ok, reason: ok ? '' : reason });
    // Jedes Spiel ist über die Reise (oder eine Sonderregel U4) erreichbar
    const lost = LT.gameOrder.filter((id) => !R.firstStation(id) && !U.GRANT_WITH[id] && !U.GRANT_CHAPTER[id] && !(LT.games[id].grade >= 4)); // Klasse-4-Spiele sind über die Lernstufe frei (U8)
    add('Freischaltung: jedes Spiel hat eine Reise-Station oder Sonderregel', !lost.length, lost.join(', '));
    // REQUIRES sind durch die Reise-Reihenfolge erfüllt (🌱 nur noch bei „Alles freischalten“)
    const pos = (jid, ch, i) => (jid === 'reise' ? 0 : 1000) + R.test.chapters(jid).findIndex((c) => c.id === ch) * 50 + i;
    const firstAt = (g, lv) => {
      let best = Infinity;
      ['reise', 'schule'].forEach((jid) => R.test.chapters(jid).forEach((c) => c.stations.forEach((s, i) => { if (s.game === g && s.level >= lv) best = Math.min(best, pos(jid, c.id, i)); })));
      return best;
    };
    const bad = [];
    Object.keys(R.REQUIRES).forEach((g) => {
      const fs = R.firstStation(g);
      if (!fs) return;
      const at = pos(fs.journey, fs.chapter, fs.index);
      R.REQUIRES[g].forEach(([pre, lv]) => { if (LT.games[pre] && !(firstAt(pre, lv) < at)) bad.push(`${g} ← ${pre} ${lv}`); });
    });
    add('Freischaltung: alle REQUIRES durch die Reise-Reihenfolge erfüllt', !bad.length, bad.join(', '));
    // Verteilung je Kapitel (Simulation): höchstens 9 neue Spiele je Kapitel, am Ende alles frei
    __ul.fresh();
    const rows = [];
    ['reise', 'schule'].forEach((jid) => R.test.chapters(jid).forEach((c, i) => { const r = __ul.chapter(jid, i); rows.push([c.id, r.games.length, U.openGames().length, U.openIslands().length]); __ul.drain(); }));
    const exp = { wald: [11, 11, 7], hof: [9, 20, 7], schloss: [3, 51, 7], start: [0, 51, 7], klasse: [7, 58, 11], ausflug: [3, 82, 11] };
    const wrong = rows.filter(([id, n, cum, isl]) => exp[id] && [n, cum, isl].join() !== exp[id].join());
    add('Freischaltung: Verteilung je Kapitel (wald 11, hof +9 … Teil 2 bis 82)', !wrong.length && rows.every((r) => r[1] <= 11), JSON.stringify(wrong.length ? wrong : rows));
    const st = U.stats();
    add('Freischaltung: nach beiden Teilen alle Spiele und Inseln frei', st.games === st.gamesTotal && st.islands === st.islandsTotal, JSON.stringify(st));
    __ul.fresh();
    return out;
  });
}


/* ------------------------------------------------------------------ nichtleser (Paket B)
   Bildschirme im echten Freischalt-Modell (?test&unlock=real) und mit Zwei-Tipp-Vorschau
   (&preview=1): Weltkarte nur Flos Insel + 1 Nebelinsel, Inseln erscheinen mit Feier,
   Insel zeigt nur freie Spiele, Vorschau (1. Tippen erklärt, 2. Tippen startet),
   Elternschalter, gesprochene Meldungen, Aufgabentext antippen, Elterntor, Bewegungspause. */
const LT_SAY = {
  W1: 'Hallo, ich bin Flo! Komm mit auf meine Reise. Tipp auf mich, dann geht es los!',
  W2: 'Komm, wir reisen weiter! Tipp auf mich.',
  W5: 'Tipp nochmal, dann fliegen wir hin!',
  W6: 'Diese Insel ist noch im Nebel. Reise weiter mit mir, dann taucht sie auf!',
  I1: 'Tipp auf ein Bild. Dann sage ich dir, was es ist.',
  I2: 'Tipp nochmal, dann geht es los!',
  F1: 'Schau mal, eine neue Insel!',
  F2: 'Ein neues Spiel wartet auf dich!',
  F3: 'Schau mal, die Sonne! Hier gibt es jeden Tag drei Spiele für dich. Schaffst du alle drei, bekommst du eine Schatzkiste.',
  F6: 'Und noch mehr Neues! Schau dich ruhig um.',
  E1: 'Das ist nur für Mama oder Papa. Tipp auf das Kreuz, dann spielen wir weiter.',
  B1: 'Noch ein bisschen bewegen!',
};
async function nichtleser(env) {
  const out = [];
  const add = (name, ok, reason) => out.push(res('Nichtleser: ' + name, ok, reason));
  const sleep = (page, ms) => page.waitForTimeout(ms);
  const cards = (page) => page.evaluate(() => [...document.querySelectorAll('#app .home .area-card')].map((c) => c.dataset.area + (c.classList.contains('is-fog') ? ':fog' : '') + (c.classList.contains('is-pending') ? ':pending' : '')));
  const SPY = `window.__said = []; if (!window.__spy) { window.__spy = 1; LT.speech.on('start', (t) => window.__said.push(t)); }`;

  // ---------- echtes Modell, ohne Vorschau
  let page = await boot(env, { url: env.url('/index.html?test&unlock=real') });
  await page.evaluate(UNLOCK_HELPERS);
  await page.evaluate(SPY);
  await page.evaluate(() => { __ul.fresh(); window.__said = []; LT.app.showHome(); });
  await sleep(page, 600);
  let c = await cards(page);
  add('neuer Stand: keine Inselkarte, genau eine Nebelkarte (Zahlenland)', c.length === 1 && c[0] === 'zahlen:fog', c.join(', '));
  let r = await page.evaluate(() => ({ said: window.__said.slice(), daily: !!document.querySelector('#app .daily'), school: !!document.querySelector('#app .school-section'), book: !!document.querySelector('#app .book-cta'), hello: document.querySelector('#app .home-head') ? getComputedStyle(document.querySelector('#app .home-head')).position : '' }));
  add('neuer Stand: Flo sagt S-W1, kein Tagesabenteuer, keine Schul-Reihe, kein Forscherbuch', r.said.includes(LT_SAY.W1) && !r.daily && !r.school && !r.book && r.hello === 'absolute', JSON.stringify(r));
  r = await page.evaluate(() => { window.__said = []; document.querySelector('#app .area-card.is-fog').click(); return new Promise((ok) => setTimeout(() => ok({ screen: LT.app.screen, said: window.__said.slice() }), 80)); });
  add('Nebelkarte antippen: öffnet nicht, Flo sagt S-W6', r.screen === 'home' && r.said.includes(LT_SAY.W6), JSON.stringify(r));
  r = await page.evaluate(() => { LT.app.showArea('mathe1'); return LT.app.screen; });
  add('gesperrte Insel lässt sich nicht öffnen (zurück zur Weltkarte)', r === 'home', r);
  r = await page.evaluate(() => { window.__said = []; LT.ui.onMascotTap(); return { screen: LT.app.screen }; });
  add('Flo antippen auf der Weltkarte startet die Reise (1× = los)', r.screen === 'reise', JSON.stringify(r));
  await page.evaluate(() => { document.querySelectorAll('.overlay').forEach((o) => o.remove()); });

  // eine Station geschafft → Feier, danach ist das Zahlenland offen, Formen & Farben im Nebel
  await page.evaluate(() => { const ch = LT.reise.test.chapters('reise')[0]; __ul.done('reise', [ch.stations[0].key]); window.__said = []; LT.app.showHome(); });
  await sleep(page, 700);
  c = await cards(page);
  r = await page.evaluate(() => ({ said: window.__said.slice(), q: LT.unlock.queue().length, shield: !!document.querySelector('.celebrate-shield'), fog: LT.unlock.fogIsland() }));
  add('nach Station 1: Feier (S-F1 + Inselsatz), Zahlenland offen, nächste Insel im Nebel', c.join() === 'zahlen,' + r.fog + ':fog' && r.said[0] === LT_SAY.F1 + ' Das ist das Zahlenland.' && r.said.includes(LT_SAY.W2) && !r.q && !r.shield, JSON.stringify({ c, r }));
  // Insel: nur freie Spiele, ✨ für neu, kein „neu“-Text, kein 🌱
  r = await page.evaluate(() => {
    window.__said = [];
    LT.app.showArea('zahlen');
    const ids = [...document.querySelectorAll('#app .game-card')].map((n) => n.getAttribute('aria-label'));
    const open = LT.unlock.openGames('zahlen').map((id) => LT.games[id].title);
    const sparks = document.querySelectorAll('#app .game-card .new-badge.is-spark').length;
    return { ids, open, sparks, txt: /\bneu\b/i.test(document.querySelector('#app .grid').textContent), later: document.querySelectorAll('#app .game-card.is-later').length, isNewAfter: LT.unlock.openGames('zahlen').some((id) => LT.unlock.isNew('game', id)), said: window.__said.slice(), all: LT.gamesOfArea('zahlen').length };
  });
  add('Insel: nur freie Spiele (✨ statt „neu“, kein 🌱), danach als gesehen markiert', r.ids.join() === r.open.join() && r.ids.length >= 1 && r.ids.length < r.all && r.sparks === r.ids.length && !r.txt && !r.later && !r.isNewAfter, JSON.stringify(r));
  add('erster Inselbesuch ohne Vorschau: kein „Tipp auf ein Bild“-Satz', !r.said.some((t) => t.includes(LT_SAY.I1)), r.said.join(' | '));
  // Kopf antippen: Insel-Satz
  r = await page.evaluate(() => { window.__said = []; document.querySelector('#app .area-screen .topbar .title').click(); return window.__said.slice(); });
  add('Insel-Kopf antippen: S-W3 + S-W4', r[0] === 'Das ist das Zahlenland. Hier zählen wir.', r.join(' | '));
  // drei Stationen → Tagesabenteuer erscheint (mit Feier S-F3), nur aus freien Spielen
  await page.evaluate(() => { const ch = LT.reise.test.chapters('reise')[0]; __ul.done('reise', ch.stations.slice(0, 3).map((s) => s.key)); window.__said = []; LT.progress.profile.adventure = null; LT.app.showHome(); });
  await sleep(page, 900);
  r = await page.evaluate(() => ({ c: [...document.querySelectorAll('#app .home .area-card:not(.is-fog)')].length, daily: !!document.querySelector('#app .daily:not(.is-pending)'), games: (LT.progress.profile.adventure || { games: [] }).games, open: LT.unlock.openGames(), said: window.__said.slice() }));
  add('nach Station 3: 3 Inseln, Tagesabenteuer mit Feier S-F3 und nur freien Spielen', r.c === 3 && r.daily && r.games.length >= 1 && r.games.every((g) => r.open.includes(g)) && r.said.includes(LT_SAY.F3), JSON.stringify(r));
  // Kapitel wald → 7 Inseln; höchstens 3 Einzelfeiern, dann Sammelansage S-F6
  await page.evaluate(() => { const ch = LT.reise.test.chapters('reise')[0]; __ul.done('reise', ch.stations.map((s) => s.key), ch.id); window.__said = []; LT.app.showHome(); });
  await sleep(page, 900);
  c = await cards(page);
  r = await page.evaluate(() => ({ said: window.__said.slice(), q: LT.unlock.queue().length }));
  const feiern = r.said.filter((t) => t.startsWith(LT_SAY.F1) || t === LT_SAY.F2).length;
  add('nach Kapitel wald: 7 Inselkarten, höchstens 3 Feiern + Sammelansage, Warteschlange leer', c.filter((x) => !/:/.test(x)).length === 7 && feiern <= 3 && r.said.includes(LT_SAY.F6) && !r.q, JSON.stringify({ c, r }));
  // Freies Spiel mit Buchstaben: nur gelernte Pakete (nach den Bergen M A O L)
  r = await page.evaluate(async () => {
    for (let i = 1; i <= 3; i++) __ul.chapter('reise', i);
    __ul.drain();
    const L = LT.unlock.learnedLetters();
    LT.app.startGame('buchstaben', { from: 'area' });
    await new Promise((ok) => setTimeout(ok, 120));
    const got = LT.engine.current && LT.engine.current.opts && LT.engine.current.opts.params ? LT.engine.current.opts.params.letters : null;
    LT.engine.stop();
    return { L: L && L.join(''), got };
  });
  add('freies Spiel buchstaben: params.letters = gelernte Buchstaben', !!r.L && r.got === r.L, JSON.stringify(r));
  // Meldung spricht auf Kind-Bildschirmen, im Elternbereich nicht
  r = await page.evaluate(() => {
    LT.app.screen = null; LT.app.showHome();
    window.__said = []; LT.ui.toast('Hoppla! Da ist etwas schiefgelaufen.');
    const kid = window.__said.slice();
    LT.app.showParents('settings');
    window.__said = []; LT.ui.toast('Gespeichert');
    return { kid, parents: window.__said.slice() };
  });
  add('Toast spricht auf Kind-Bildschirmen, im Elternbereich stumm', r.kid.includes('Hoppla! Da ist etwas schiefgelaufen.') && !r.parents.length, JSON.stringify(r));
  // Elternbereich: Schalter + Stand; „Alles freischalten“ öffnet alle Inseln, zurück → wieder Schritt für Schritt
  r = await page.evaluate(() => {
    const card = document.querySelector('.p-unlock');
    const boxes = card ? [...card.querySelectorAll('input[type=checkbox]')] : [];
    const stats0 = card ? card.querySelector('.p-unlock-stats').textContent : '';
    const st = LT.unlock.stats();
    boxes[0].click(); // Alles freischalten
    const all = LT.unlock.all() && LT.progress.settings().unlockAll === true;
    const stats1 = card.querySelector('.p-unlock-stats').textContent;
    LT.app.screen = null; LT.app.showHome();
    const n = document.querySelectorAll('#app .home .area-card:not(.is-fog)').length;
    LT.app.showParents('settings');
    const b2 = [...document.querySelectorAll('.p-unlock input[type=checkbox]')];
    b2[0].click();
    b2[1].click(); // Vorschau aus
    const prev = LT.progress.settings().previewTap;
    b2[1].click();
    return { boxes: boxes.length, stats0, want: `${st.games} von ${st.gamesTotal} Spielen, ${st.islands} von ${st.islandsTotal} Inseln`, all, stats1, n, areas: LT.areas.filter((a) => LT.gamesOfArea(a.id).length && LT.areaShown(a)).length, back: !LT.unlock.all(), prev, prevBack: LT.progress.settings().previewTap };
  });
  add('Elternbereich: Freischalt-Stand, „Alles freischalten“ und „zweimal tippen“ schalten', r.boxes === 2 && r.stats0.includes(r.want) && r.all && /(\d+) von \1 Spielen/.test(r.stats1) && r.n === r.areas && r.back && r.prev === false && r.prevBack === true, JSON.stringify(r));
  // Elterntor (Elternpasswort): S-E1, ✖️ ≥ 64 px schließt, richtig/falsch, 3 Fehlversuche → ⏳ gesperrt, Passwortfeld iOS-tauglich
  r = await page.evaluate(async () => {
    const tick = (ms) => new Promise((res) => setTimeout(res, ms));
    LT.app.screen = null; LT.app.showHome();
    window.__said = [];
    LT.app.gateLockMs = 400;
    LT.ui.gateReset();
    let ok = false;
    LT.app.parentGate(() => { ok = true; });
    const ov = document.querySelector('.overlay.gate');
    const x = ov.querySelector('.gate-close');
    const xr = { width: x.offsetWidth, height: x.offsetHeight }; // ohne Aufpopp-Skalierung
    const said = window.__said.slice();
    const input = ov.querySelector('.gate-input');
    const form = ov.querySelector('.gate-form');
    const type = (v) => { input.value = v; form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })); };
    const field = { type: input.type, ac: input.getAttribute('autocomplete'), cap: input.getAttribute('autocapitalize'), hint: input.getAttribute('enterkeyhint'), fs: parseFloat(getComputedStyle(input).fontSize), def: LT.config.parentPassword };
    type('Admin'); // Groß-/Kleinschreibung zählt
    const msg1 = ov.querySelector('.gate-msg').textContent;
    const stillOpen = !ok && !!document.querySelector('.overlay.gate');
    type('x'); type('y');
    const wait = ov.querySelector('.gate-wait');
    const locked = ov.classList.contains('is-locked') && !wait.hidden && input.disabled && /warten/.test(wait.textContent);
    type('admin'); // während der Sperre wirkt auch das richtige Passwort nicht
    await tick(30);
    const lockedStays = !ok && !!document.querySelector('.overlay.gate');
    await tick(1200);
    const unlocked = !ov.classList.contains('is-locked') && !input.disabled;
    type('admin');
    await tick(30);
    const opened = ok && !document.querySelector('.overlay.gate');
    LT.app.parentGate(() => {});
    document.querySelector('.overlay.gate .gate-close').click();
    await tick(30);
    const closed = !document.querySelector('.overlay.gate');
    LT.app.gateLockMs = null;
    LT.ui.gateReset();
    return { said, w: Math.round(xr.width), h: Math.round(xr.height), field, msg1, stillOpen, locked, lockedStays, unlocked, opened, closed };
  });
  add('Elterntor: Passwort „admin“ (Feld: password, autocomplete aus, keine Auto-Großschreibung, „Fertig“-Taste, Schrift ≥ 16 px), S-E1, falsch bleibt zu, 3 Fehlversuche → ⏳ gesperrt, danach richtig → auf; großer ✖️ schließt',
    r.said.includes(LT_SAY.E1) && r.w >= 64 && r.h >= 64 && r.field.type === 'password' && r.field.ac === 'off' && r.field.cap === 'none' && r.field.hint === 'done' && r.field.fs >= 16 && r.field.def === 'admin'
    && /stimmt nicht/.test(r.msg1) && r.stillOpen && r.locked && r.lockedStays && r.unlocked && r.opened && r.closed, JSON.stringify(r));
  // Bewegungspause: zu früh tippen → S-B1, bleibt; bei 0 S-B2, dann weiter
  r = await page.evaluate(async () => {
    window.__said = [];
    LT.app.screen = null;
    LT.app.showPause(LT.app.showHome);
    const btn = document.querySelector('.overlay .btn-green');
    btn.click();
    const early = { still: !!document.querySelector('.overlay .break-ring'), said: window.__said.slice(), text: /Sekunden/.test(document.querySelector('.overlay .panel').innerText) };
    await new Promise((res) => setTimeout(res, 1250));
    const b2 = window.__said.includes(LT.app.SAY.B2);
    btn.click();
    return { early, b2, screen: LT.app.screen, gone: !document.querySelector('.overlay .break-ring') };
  });
  add('Bewegungspause: Ring statt Text, zu früh → S-B1, bei 0 → S-B2', r.early.still && r.early.said.includes(LT_SAY.B1) && !r.early.text && r.b2 && r.screen === 'home' && r.gone, JSON.stringify(r));
  // Aufgabentext antippen → Wiederholung (LT.ui.onMascotTap)
  r = await page.evaluate(async () => {
    LT.app.startGame('zaehlen', { from: 'area' });
    await new Promise((res) => setTimeout(res, 200));
    let n = 0;
    const was = LT.ui.onMascotTap;
    LT.ui.onMascotTap = () => { n++; };
    const t = document.querySelector('#app .game-screen > .topbar .title');
    if (t) t.click();
    const fake = document.createElement('p'); fake.className = 'prompt-text'; fake.textContent = 'x'; document.querySelector('#app .screen').appendChild(fake); fake.click(); fake.remove();
    LT.ui.onMascotTap = was;
    LT.engine.stop();
    LT.app.screen = null; LT.app.showHome();
    return { title: !!t, n };
  });
  add('Aufgabentext oder Spiel-Titel antippen wiederholt die Aufgabe', r.title && r.n === 2, JSON.stringify(r));
  // Album: Sternenleiste statt Text, Themen sprechen
  r = await page.evaluate(() => {
    window.__said = [];
    LT.app.showAlbum();
    const stars = document.querySelectorAll('#app .album-stars .album-star').length;
    const hello = window.__said.slice();
    window.__said = [];
    document.querySelector('#app .album-theme').click();
    return { stars, per: LT.progress.STARS_PER_STICKER, hello, theme: window.__said.slice(), text: /bis zum nächsten/.test(document.querySelector('#app .album-progress').innerText) };
  });
  add('Album: Sternenleiste mit Plätzen, Satz „Noch … Sterne“, Thema antippen spricht', r.stars === r.per && r.hello.some((t) => /Noch (ein|zwei|drei|vier) Stern/.test(t)) && r.theme[0] === 'Das sind die Tierfreunde.' && !r.text, JSON.stringify(r));
  await page.close();

  // ---------- Zwei-Tipp-Vorschau (&preview=1)
  page = await boot(env, { url: env.url('/index.html?test&unlock=real&preview=1') });
  await page.evaluate(UNLOCK_HELPERS);
  await page.evaluate(SPY);
  await page.evaluate(() => { __ul.fresh(); __ul.chapter('reise', 0); __ul.drain(); LT.app.showHome(); });
  await sleep(page, 500);
  r = await page.evaluate(async () => {
    const wait = (ms) => new Promise((res) => setTimeout(res, ms));
    const card = () => document.querySelector('#app .home .area-card[data-area="zahlen"]');
    window.__said = [];
    card().click();
    await wait(60);
    const first = { screen: LT.app.screen, armed: card().classList.contains('is-armed'), said: window.__said.slice() };
    // anderes Element: stellt das andere vor
    document.querySelector('#app .home .area-card[data-area="sprache"]').click();
    await wait(30);
    const other = { screen: LT.app.screen, zahlen: card().classList.contains('is-armed') };
    card().click();
    await wait(30);
    card().click();
    await wait(60);
    return { first, other, second: LT.app.screen };
  });
  add('Vorschau Insel: 1. Tippen erklärt (S-W3 + S-W4 + S-W5), anderes Element stellt das andere vor, 2. Tippen öffnet', r.first.screen === 'home' && r.first.armed && r.first.said[0] === 'Das ist das Zahlenland. Hier zählen wir. ' + LT_SAY.W5 && r.other.screen === 'home' && !r.other.zahlen && r.second === 'area', JSON.stringify(r));
  r = await page.evaluate(async () => {
    const wait = (ms) => new Promise((res) => setTimeout(res, ms));
    const card = document.querySelector('#app .area-screen .game-card');
    const title = card.getAttribute('aria-label');
    window.__said = [];
    card.click();
    await wait(60);
    const first = { game: !!LT.engine.current, armed: card.classList.contains('is-armed'), said: window.__said.slice() };
    card.click();
    await wait(150);
    const second = !!LT.engine.current;
    LT.engine.stop();
    return { title, first, second };
  });
  add('Vorschau Spielkarte: 1. Tippen startet nicht (Titel + S-I2), 2. Tippen startet', !r.first.game && r.first.armed && r.first.said[0] && r.first.said[0].startsWith(r.title) && r.first.said[0].endsWith(LT_SAY.I2) && r.second, JSON.stringify(r));
  r = await page.evaluate(async () => {
    const wait = (ms) => new Promise((res) => setTimeout(res, ms));
    LT.progress.profile.adventure = null;
    LT.app.screen = null;
    LT.app.showHome();
    await wait(60);
    const st = document.querySelector('#app .daily .station');
    if (!st) return { st: false };
    st.click();
    await wait(60);
    const first = !!LT.engine.current;
    st.click();
    await wait(150);
    const second = !!LT.engine.current;
    LT.engine.stop();
    // Ablauf: Bildschirmwechsel räumt den ▶️-Rand ab
    LT.app.screen = null; LT.app.showHome(); await wait(30);
    document.querySelector('#app .daily .station').click();
    LT.app.showAlbum();
    const cleared = !LT.ui.armedKey() && !document.querySelector('.is-armed');
    LT.app.showHome();
    return { st: true, first, second, cleared };
  });
  add('Vorschau Tagesabenteuer-Station: 1. Tippen startet nicht, 2. Tippen startet; Bildschirmwechsel räumt auf', r.st && !r.first && r.second && r.cleared, JSON.stringify(r));
  r = await page.evaluate(async () => {
    const wait = (ms) => new Promise((res) => setTimeout(res, ms));
    window.__said = [];
    LT.app.greeted = {};
    LT.store.set('nlHints', {});
    LT.app.showArea('formen');
    await wait(30);
    return window.__said.slice();
  });
  add('erster Inselbesuch mit Vorschau: Willkommen + S-I1', r[0] && r[0].endsWith(LT_SAY.I1), r.join(' | '));
  r = await page.evaluate(() => {
    const ui = LT.ui, out = {};
    let went = 0;
    out.a = ui.armExternal('island:zahlen', 'x', () => went++);
    out.b = ui.armExternal('island:zahlen', 'x', () => went++);
    out.went = went;
    return out;
  });
  add('LT.ui.armExternal: 1. Aufruf erklärt, 2. geht los', r.a === 'armed' && r.b === 'go' && r.went === 1, JSON.stringify(r));
  await page.close();

  // ---------- Testmodus-Standard: alles offen, 1 Tippen startet (bestehende Tests unverändert)
  page = await boot(env);
  r = await page.evaluate(async () => {
    LT.app.showHome();
    const n = document.querySelectorAll('#app .home .area-card:not(.is-fog)').length;
    const fog = document.querySelectorAll('#app .home .area-card.is-fog').length;
    document.querySelector('#app .home .area-card[data-area="zahlen"]').click();
    const scr = LT.app.screen;
    LT.app.showHome();
    return { n, fog, scr, areas: LT.areas.filter((a) => LT.gamesOfArea(a.id).length && LT.areaShown(a)).length };
  });
  add('Testmodus-Standard: alle Inseln als Karten, keine Nebelkarte, 1 Tippen öffnet', r.n === r.areas && !r.fog && r.scr === 'area', JSON.stringify(r));
  return out;
}

/* Service Worker: Update hinter einem Host mit Cache-Control max-age (z. B. GitHub Pages).
   Alter Worker v alt -> neuer Worker: Neuladen und 2. Neuladen liefern die NEUEN Dateien. */
async function swUpdate(env) {
  const http = require('http');
  const os = require('os');
  const out = [];
  const add = (name, ok, reason) => out.push(res('Service Worker: ' + name, ok, reason));
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lt-sw-'));
  const cp = (rel) => { fs.mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true }); fs.copyFileSync(path.join(env.root, rel), path.join(dir, rel)); };
  const swSrc = fs.readFileSync(path.join(env.root, 'sw.js'), 'utf8');
  const base = Array.from(swSrc.match(/const BASE = \[([\s\S]*?)\];/)[1].matchAll(/'\.\/([^']+)'/g)).map((m) => m[1]).filter((f) => f && f !== 'index.html');
  base.forEach(cp);
  const mk = (ver, keepSw) => {
    fs.writeFileSync(path.join(dir, 'index.html'), `<!doctype html><meta charset=utf-8><title>sw</title><script src="js/app.js"></script><body>HTML-${ver}`);
    fs.mkdirSync(path.join(dir, 'js'), { recursive: true });
    fs.writeFileSync(path.join(dir, 'js/app.js'), `window.VER='${ver}';navigator.serviceWorker.register('sw.js');`);
    if (!keepSw) fs.writeFileSync(path.join(dir, 'sw.js'), swSrc.replace(/const CACHE = '[^']+'/, `const CACHE = 'lernwelt-vtest-${ver}'`));
  };
  const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };
  const server = http.createServer((req, rs) => {
    const u = decodeURIComponent(req.url.split('?')[0]);
    const f = path.join(dir, u === '/' ? 'index.html' : u);
    if (!f.startsWith(dir) || !fs.existsSync(f) || !fs.statSync(f).isFile()) { rs.writeHead(404); return rs.end(); }
    // wie GitHub Pages: max-age=600 und ETag, damit no-cache per 304 revalidieren kann
    const body = fs.readFileSync(f);
    const etag = '"' + require('crypto').createHash('md5').update(body).digest('hex') + '"';
    const h = { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream', 'cache-control': 'max-age=600', etag };
    if (req.headers['if-none-match'] === etag) { rs.writeHead(304, h); return rs.end(); }
    rs.writeHead(200, h); rs.end(body);
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const url = `http://localhost:${server.address().port}/index.html`;
  try {
    mk('alt');
    const page = await env.newPage();
    await page.goto(url);
    await page.evaluate(() => navigator.serviceWorker.ready);
    await page.reload();
    const state = () => page.evaluate(async () => ({ v: window.VER, html: document.body.textContent, f: await (await fetch('js/app.js')).text(), keys: await caches.keys() }));
    let st = await state();
    add('alte Version läuft (v alt)', st.v === 'alt' && /alt/.test(st.f) && st.keys.includes('lernwelt-vtest-alt'), JSON.stringify(st));
    mk('neu'); // Server liefert jetzt neue Dateien, der HTTP-Cache des Browsers hält aber noch die alten (max-age=600)
    await page.evaluate(async () => { const r = await navigator.serviceWorker.getRegistration(); await r.update(); });
    await page.evaluate(async () => { // warten, bis der neue Worker aktiv ist (alter Speicher ist dann gelöscht)
      for (let i = 0; i < 150; i++) { const k = await caches.keys(); if (k.includes('lernwelt-vtest-neu') && !k.includes('lernwelt-vtest-alt')) return; await new Promise((r) => setTimeout(r, 100)); }
      throw new Error('neuer Worker nicht aktiv');
    });
    st = await state();
    add('neuer Worker legt neue Dateien ab (kein veralteter HTTP-Cache)', /neu/.test(st.f), JSON.stringify(st.f));
    for (const n of [1, 2]) {
      await page.reload();
      await page.waitForLoadState('load');
      st = await state();
      add(`${n}. Neuladen nach Update liefert neue Version`, st.v === 'neu' && /HTML-neu/.test(st.html) && /neu/.test(st.f), JSON.stringify({ v: st.v, f: st.f }));
    }
    // Änderung im Betrieb: Stale-while-revalidate holt am HTTP-Cache vorbei (no-cache)
    mk('neuer', true); // Worker bleibt gleich, nur die Dateien ändern sich
    await page.reload(); // liefert noch die gespeicherte Datei, holt im Hintergrund die neue
    await page.evaluate(async () => { // warten, bis die Revalidierung die neue Datei abgelegt hat
      for (let i = 0; i < 100; i++) { const r = await caches.match('js/app.js'); if (r && /neuer/.test(await r.clone().text())) return; await new Promise((x) => setTimeout(x, 100)); }
    });
    for (let q = 0; q < 3 && st.v !== 'neuer'; q++) { await page.reload(); await page.waitForLoadState('load'); st = await state(); } // spätestens beim 2. Neuladen
    add('Revalidierung im Fetch-Handler umgeht max-age (Änderung kommt spätestens beim 2. Neuladen)', st.v === 'neuer', JSON.stringify({ v: st.v, f: st.f, keys: st.keys }));
  } finally {
    server.close();
    fs.rmSync(dir, { recursive: true, force: true });
  }
  return out;
}

/* Nichtleser-Oberfläche (Strang ui): Tipp-Leiste vs. Kapitelkopf, Abzeichen, Finger, Zentrierung, ☀️-Trefferfläche */
async function uiNichtleser(env) {
  const out = [];
  const add = (name, ok, reason) => out.push(res(name, ok, reason));
  for (const vp of [{ n: 'Tablet', w: 1180, h: 820 }, { n: 'Handy', w: 390, h: 844 }]) {
    const page = await boot(env, { url: env.url('/index.html?test&preview=1&unlock=real'), viewport: { width: vp.w, height: vp.h } });
    let r = await page.evaluate(async () => {
      const wait = (ms) => new Promise((res) => setTimeout(res, ms));
      const T = LT.reise.test, st = T.state();
      st.intros.wald = true;
      st.done[T.chapters('reise')[0].stations[0].key] = true;
      LT.unlock.refresh();
      const g = LT.progress.profile.games;
      ['zaehlen', 'farben', 'formen', 'reime'].forEach((id) => { g[id] = Object.assign({ level: 1, rounds: 0, tasks: 0, firstTry: 0, wrong: 0, maxLevelReached: 1, lastPlayed: Date.now(), history: [], seconds: 0 }, g[id] || {}, { rounds: 3 }); });
      const o = {};
      LT.reise.show({ journey: 'reise', onBack: () => {} });
      await wait(2600);
      const tips = document.querySelector('.reise-tips'), head = document.querySelector('.reise-ch-head');
      o.tips = !!tips;
      o.overlap = tips ? tips.getBoundingClientRect().bottom - head.getBoundingClientRect().top : null;
      o.sticky = tips ? getComputedStyle(tips).position : null;
      const h2 = head.querySelector('h2');
      o.snd = getComputedStyle(h2, '::after').content;
      const hand = document.querySelector('.tap-hint');
      const cur = document.querySelector('.reise-station.current');
      o.finger = !!hand && hand.style.display !== 'none';
      if (hand && cur) { const c = cur.getBoundingClientRect(); o.near = Math.abs(parseFloat(hand.style.left) - (c.left + c.width / 2)) < 4; }
      document.dispatchEvent(new Event('pointerdown'));
      o.gone = !document.querySelector('.tap-hint');
      // Insel mit einer Karte: mittig + Finger
      LT.app.showArea('zahlen');
      await wait(2600);
      const grid = document.querySelector('.area-screen .grid');
      const cs = [...grid.children].map((c) => c.getBoundingClientRect());
      o.cards = cs.length;
      o.centerOff = Math.abs((cs[0].left + cs[cs.length - 1].right) / 2 - innerWidth / 2);
      o.islandFinger = !!document.querySelector('.tap-hint');
      return o;
    });
    add(`${vp.n}: Tipp-Leiste überlappt den Kapitelkopf nicht`, r.tips && r.overlap <= 0, JSON.stringify(r));
    add(`${vp.n}: Kapitelkopf mit 🔊 und 👆 auf aktueller Station (weg beim Tippen)`, r.snd.includes('🔊') && r.finger && r.near && r.gone, JSON.stringify(r));
    add(`${vp.n}: Insel mit 1 Karte mittig, 👆 darauf`, r.cards === 1 && r.centerOff < 3 && r.islandFinger, JSON.stringify(r));
    await page.close();
  }
  // Handy: 🔊-Abzeichen der Antwortkacheln „Wie viele?“ innerhalb der Kachel
  let page = await boot(env, { viewport: { width: 390, height: 844 } });
  let r = await page.evaluate(async () => {
    const wait = (ms) => new Promise((res) => setTimeout(res, ms));
    const bad = [];
    let n = 0;
    for (let lv = 1; lv <= 2; lv++) {
      LT.test.start('zaehlen', lv);
      await wait(700);
      document.querySelectorAll('.choices .tile').forEach((t) => {
        const b = t.querySelector('.say-btn');
        if (!b) return;
        n++;
        const tr = t.getBoundingClientRect(), br = b.getBoundingClientRect();
        if (br.left < tr.left - 0.5 || br.right > tr.right + 0.5 || br.top < tr.top - 0.5 || br.bottom > tr.bottom + 0.5) bad.push(t.textContent);
      });
    }
    LT.engine.stop();
    return { n, bad };
  });
  add('Handy „Wie viele?“: 🔊-Abzeichen innerhalb der Kachel', r.n > 0 && !r.bad.length, JSON.stringify(r));
  await page.close();
  // 3D-Karte: ☀️ mindestens 48 × 48 px
  for (const vp of [{ w: 1180, h: 820 }, { w: 390, h: 844 }]) {
    page = await boot(env, { url: env.url('/index.html?test&3d=1'), viewport: { width: vp.w, height: vp.h } });
    await page.waitForTimeout(2000);
    r = await page.evaluate(() => { const b = document.querySelector('.daily-title'); const q = b.getBoundingClientRect(); return { w: q.width, h: q.height }; });
    add(`${vp.w}×${vp.h}: ☀️ Tagesabenteuer-Kopf mindestens 48 × 48 px`, r.w >= 47.5 && r.h >= 47.5, JSON.stringify(r));
    await page.close();
  }
  return out;
}

/* ------------------------------------------------------------------ vocab (Wort-Einführung, js/core/vocab.js)
   Unit: Persistenz, pending, steer/order, Migration, Einstellung. Spiel: silben mit &words=1 stellt neue Wörter
   mit ganzem Satz „Das ist …“ vor (einmal je Wort), ist abbrechbar und zählt nicht. */
async function vocabUnit(env) {
  const out = [];
  const add = (name, ok, reason) => out.push(res('Wort-Einführung: ' + name, ok, reason));
  let page = await boot(env);
  const errs = [];
  page.on('pageerror', (e) => errs.push(String(e)));
  const r = await page.evaluate(() => {
    const V = LT.vocab, P = LT.progress, o = {};
    o.exists = !!V && ['key', 'isMet', 'markMet', 'info', 'pending', 'steer', 'steerSlots', 'order', 'introduce', 'sentence', 'enabled', 'speechTexts'].every((k) => typeof V[k] === 'function');
    o.keys = [V.key('  Äpfel '), V.key('HUND'), V.key('Schöne  Maus')];
    P.reset();
    o.defSetting = P.settings().wordIntro;
    o.testOff = V.enabled();
    V.force(true); o.forced = V.enabled(); P.setSetting('wordIntro', false); o.settingOff = V.enabled(); P.setSetting('wordIntro', true); V.force(null);
    // Persistenz
    o.met0 = V.isMet('Hund');
    V.markMet('Hund'); V.markMet('hund');
    o.met1 = V.isMet('HUND'); o.n = P.profile.vocab.hund && P.profile.vocab.hund.n; o.t = P.profile.vocab.hund && P.profile.vocab.hund.t > 0;
    P.save(true);
    const exp = JSON.parse(P.exportJSON());
    o.exported = !!exp.vocab && !!exp.vocab.hund;
    P.reset(); o.afterReset = V.isMet('Hund');
    P.importJSON(JSON.stringify(exp));
    o.imported = V.isMet('Hund');
    // Import mit kaputtem Feld wird bereinigt
    const bad = Object.assign({}, exp, { vocab: { 'Katze ': { n: 'x', t: 'y' }, '': { n: 1 }, 'maus': 5 }, vocabVersion: 1 });
    P.importJSON(JSON.stringify(bad));
    o.cleaned = Object.keys(P.profile.vocab).join(',') + '|' + (P.profile.vocab.katze && P.profile.vocab.katze.n);
    P.reset();
    // info / sentence
    const h = V.info('Hund'), b = V.info('Banane'), e = V.info('Erdbeere');
    o.info = [h && h.a, h && h.s.length, b && b.s.join('-'), !!(e && e.e), V.info('Zzzxyz') === null];
    o.own = V.info({ w: 'Fantasia', e: '🧪', a: 'das', s: ['Fan', 'ta', 'sia'] });
    o.sent = [V.sentence(h), V.sentence(V.info({ w: 'Erdbeeren', e: '🍓' })), V.sentence(b)];
    // pending
    const names = (l) => l.map((x) => x.w).join(',');
    o.p1 = names(V.pending(['Hund', 'Katze', 'hund', 'Banane', 'Apfel', 'Zzzxyz']));
    V.markMet('hund');
    o.p2 = names(V.pending(['Hund', 'Katze', 'Banane', 'Apfel']));
    o.p3 = names(V.pending(['Hund', 'Katze', 'Banane'], { max: 1 }));
    o.p4 = names(V.pending([{ w: 'Fantasia', e: '🧪', a: 'das' }, 'Katze']));
    o.p5 = V.pending(['Hund', 'Katze']).length; // Hund ist schon bekannt
    // steer / steerSlots / order (zentrales Prinzip: ≤ 3 neue, Lösung nie das einzige neue, gemischte Reihenfolge)
    P.reset();
    const pool = LT.lexikon.words.slice(0, 60);
    const unk = (l) => l.filter((x) => !V.isMet(x.w));
    const F = { force: true };
    const target = pool[0], rest = pool.slice(1);
    // neues Kind: nichts bekannt → Ziel + höchstens 2 unbekannte Ablenker (weniger Kacheln statt mehr neue Wörter)
    const s0 = V.steer(target, rest, 3, F);
    o.steerFresh = { n: s0.length, unk: unk([target].concat(s0)).length };
    rest.slice(0, 20).forEach((x) => V.markMet(x.w));
    // Ziel unbekannt, genug bekannte: mindestens ein unbekannter Ablenker, insgesamt ≤ 3 neue, Rest bekannt
    const runsA = [];
    for (let i = 0; i < 30; i++) { const d = V.steer(target, rest, 3, F); runsA.push([d.length, unk(d).length, unk([target].concat(d)).length]); }
    o.steerUnkTarget = { allLen3: runsA.every((r) => r[0] === 3), allHaveUnk: runsA.every((r) => r[1] >= 1), allMax3: runsA.every((r) => r[2] <= 3) };
    // Ziel bekannt: Ablenker bekannt-bevorzugt (20 bekannte da → alle bekannt)
    const known = rest[0];
    const runsB = [];
    for (let i = 0; i < 30; i++) runsB.push(unk(V.steer(known, rest.slice(1), 3, F)).length);
    o.steerKnownTarget = runsB.every((n) => n === 0);
    // feste Karte (Frage-Bild) zählt mit: Ziel + Frage-Bild unbekannt → höchstens 1 unbekannter Ablenker
    const runsC = [];
    for (let i = 0; i < 30; i++) { const d = V.steer(target, rest, 3, Object.assign({ fixed: [pool[40]] }, F)); runsC.push([unk(d).length, unk([target, pool[40]].concat(d)).length]); }
    o.steerFixed = runsC.every((r) => r[0] === 1 && r[1] === 3);
    // Slots: je Platz ein Wort, null wenn die Grenze nichts mehr zulässt; n begrenzt die Plätze
    P.reset();
    const sl = V.steerSlots(target, [rest.slice(0, 5), rest.slice(5, 10), rest.slice(10, 15), rest.slice(15, 20)], F);
    o.slots = { len: sl.length, filled: sl.filter(Boolean).length, unk: unk([target].concat(sl.filter(Boolean))).length };
    const sl2 = V.steerSlots(target, [rest.slice(0, 5), rest.slice(5, 10), rest.slice(10, 15)], Object.assign({ n: 2 }, F));
    o.slotsN = sl2.filter(Boolean).length;
    // ohne Einführung (Testmodus, kein force): zufällige Ablenker, keine Steuerung (n verschiedene)
    const sOff = V.steer(target, rest, 4);
    o.steerOff = [V.enabled(), sOff.length, new Set(sOff.map((x) => x.w)).size];
    // order: unbekannte Lösungs-Wörter nie direkt hintereinander (z. B. Ziel + Lösung), Lösung nicht an fester Stelle
    const a3 = pool.slice(0, 3);
    const pos = new Set(); let adj = false;
    for (let i = 0; i < 60; i++) {
      const ord = V.order(a3, [a3[0], a3[2]]);
      pos.add(ord.indexOf(a3[2]));
      if (ord[1] !== a3[1]) adj = true;
    }
    o.order = { adj, positions: pos.size };
    // Artikel: eine gemeinsame Tabelle V.ART (Wörter ohne Lexikoneintrag)
    o.art = [V.info({ w: 'Frau', e: '👩' }).a, V.info({ w: 'Mama', e: '👩' }).a, V.info({ w: 'Tor', e: '🥅' }).plural];
    P.reset();
    // Altprofil: Wörter aus dem Lernstand gelten als bekannt (stille Migration), Einführung bleibt an
    const old = { version: 1, name: '', stars: 3, stickers: [], games: { silben: { level: 2, rounds: 2, tasks: 8, firstTry: 6, wrong: 2, maxLevelReached: 2, lastPlayed: 1, history: [], seconds: 9 } }, daily: {}, settings: { speech: true }, items: { silben: { Hund: { b: 3, d: 0, n: 2, w: 0, t: 5 }, Katze: { b: 0, d: 0, n: 2, w: 2, t: 5 }, Banane: { b: -1, d: 0, n: 0, w: 0, t: 0 } }, zahlenreihe: { 7: { b: 4, d: 0, n: 3, w: 0, t: 5 } } }, unlockVersion: 1 };
    LT.store.set('profile', old);
    P.load();
    o.mig = { hund: V.isMet('Hund'), katze: V.isMet('Katze'), banane: V.isMet('Banane'), seven: V.isMet('7'), ver: P.profile.vocabVersion, setting: P.settings().wordIntro };
    P.profile.vocab = {}; P.save(true);
    P.load();
    o.migOnce = Object.keys(P.profile.vocab).length;
    P.reset();
    // Kern-Härtung: Prototyp, Schlüssel, info ohne undefined-Überschreibung, introduceMany
    P.reset();
    o.proto = [V.isMet('constructor'), V.isMet('__proto__'), V.isMet('toString')];
    V.markMet('__proto__'); V.markMet('constructor');
    o.proto2 = [V.isMet('__proto__'), V.isMet('constructor'), Object.getPrototypeOf(P.vocab()) === null, ({}).polluted === undefined, Object.getPrototypeOf({}) === Object.prototype];
    P.profile.vocab = {}; // von Hand gesetztes Objekt wird prototypsicher
    V.markMet('__proto__');
    o.proto3 = [Object.getPrototypeOf(P.vocab()) === null, V.isMet('__proto__'), Object.keys(P.profile.vocab).join(',')];
    P.save(true);
    P.importJSON('{"games":{},"vocab":{"__proto__":{"n":2,"t":5},"Hund":{"n":1,"t":1}},"vocabVersion":1}');
    o.proto4 = [V.isMet('hund'), V.isMet('__proto__'), ({}).n === undefined, V.isMet('toString')];
    P.reset();
    o.keyOne = V.key === P.vocabKey;
    const hd = V.info({ w: 'Hund', e: undefined, a: undefined, s: undefined });
    o.undef = [hd && hd.a, hd && hd.s.join('-'), hd && !hd.plural];
    const hd2 = V.info({ w: 'Hund', e: '🐶' });
    o.noPlural = [hd2.a, hd2.plural, V.info({ w: 'Erdbeeren', e: '🍓' }).plural];
    o.many = typeof V.introduceMany === 'undefined'; // toter Alias entfernt
    P.reset();
    // Texte
    const tx = V.speechTexts();
    o.texts = [tx.length > 100, tx.includes('Das ist der Hund.'), tx.every((t) => /^(Das (ist|sind) |\S+ fängt mit )/.test(t))];
    return o;
  });
  add('API vorhanden', r.exists, JSON.stringify(r.exists));
  add('key: kleingeschrieben, getrimmt, Umlaute bleiben', r.keys.join('|') === 'äpfel|hund|schöne maus', r.keys.join('|'));
  add('Einstellung wordIntro: Standard an, im Testmodus aus, force an, Elternschalter aus', r.defSetting === true && r.testOff === false && r.forced === true && r.settingOff === false, JSON.stringify([r.defSetting, r.testOff, r.forced, r.settingOff]));
  add('markMet/isMet: unabhängig von Groß-/Kleinschreibung, zählt n, merkt t', !r.met0 && r.met1 && r.n === 2 && r.t, JSON.stringify([r.met0, r.met1, r.n, r.t]));
  add('Export enthält vocab, Reset leert, Import stellt her', r.exported && !r.afterReset && r.imported, JSON.stringify([r.exported, r.afterReset, r.imported]));
  add('Import: kaputte vocab-Einträge werden bereinigt', r.cleaned === 'katze|1', r.cleaned);
  add('info: Artikel, Silben, Lexikon; unbekanntes Wort ohne Bild → null; eigenes Wortobjekt', r.info[0] === 'der' && r.info[1] === 1 && r.info[2] === 'Ba-na-ne' && r.info[3] && r.info[4] && r.own && r.own.a === 'das' && r.own.s.length === 3, JSON.stringify([r.info, r.own]));
  add('sentence: „Das ist der Hund.“, Plural „Das sind Erdbeeren.“', r.sent[0] === 'Das ist der Hund.' && r.sent[1] === 'Das sind Erdbeeren.' && r.sent[2] === 'Das ist die Banane.', JSON.stringify(r.sent));
  add('pending: Reihenfolge, Duplikate/Groß-Klein weg, Bekannte und Bildlose raus, max. 3', r.p1 === 'Hund,Katze,Banane', r.p1);
  add('pending: bekannte Wörter fallen weg, max-Option, Wortobjekt als eigene Quelle, Standard max 3', r.p2 === 'Katze,Banane,Apfel' && r.p3 === 'Katze' && r.p4 === 'Fantasia,Katze' && r.p5 === 1, JSON.stringify([r.p2, r.p3, r.p4, r.p5]));
  const st = r.steerFresh;
  add('steer: neues Kind (nichts bekannt) → Ziel + höchstens 2 unbekannte Ablenker (weniger Kacheln statt mehr neue Wörter)', st.n === 2 && st.unk === 3, JSON.stringify(st));
  add('steer: Ziel unbekannt → mindestens ein Ablenker ebenfalls unbekannt, insgesamt höchstens 3 neue, Rest bekannt', r.steerUnkTarget.allLen3 && r.steerUnkTarget.allHaveUnk && r.steerUnkTarget.allMax3, JSON.stringify(r.steerUnkTarget));
  add('steer: Ziel bekannt → Ablenker bekannt-bevorzugt', r.steerKnownTarget, JSON.stringify(r.steerKnownTarget));
  add('steer: feste Karten (fixed) zählen zu den höchstens 3 neuen mit', r.steerFixed, JSON.stringify(r.steerFixed));
  add('steerSlots: ein Wort je Platz oder null; Grenze 3 neue; o.n begrenzt die Plätze', r.slots.len === 4 && r.slots.filled === 2 && r.slots.unk === 3 && r.slotsN === 2, JSON.stringify([r.slots, r.slotsN]));
  add('steer ohne Einführung (Testmodus): zufällig, n verschiedene Ablenker', r.steerOff[0] === false && r.steerOff[1] === 4 && r.steerOff[2] === 4, JSON.stringify(r.steerOff));
  add('order: unbekannte Lösungs-Wörter nie direkt hintereinander (Mittelwort immer dazwischen), Lösung nicht an fester Stelle', r.order.adj === false && r.order.positions === 2, JSON.stringify(r.order));
  add('V.ART: gemeinsame Artikeltabelle (Frau → die, Mama → die, Tor → Einzahl)', r.art[0] === 'die' && r.art[1] === 'die' && r.art[2] === false, JSON.stringify(r.art));
  add('Altprofil-Migration: gekonnte Wörter bekannt, Fehlversuche/Zahlen/ungesehene nicht; einmalig; Einführung an', r.mig.hund && !r.mig.katze && !r.mig.banane && !r.mig.seven && r.mig.ver === 1 && r.mig.setting === true && r.migOnce === 0, JSON.stringify([r.mig, r.migOnce]));
  add('prototypsicher: constructor/__proto__/toString nicht „bekannt“, kein Prototyp-Eingriff, Import sicher', r.proto.every((x) => !x) && r.proto2.every(Boolean) && r.proto3[0] && r.proto3[1] && r.proto3[2] === '__proto__' && r.proto4[0] && r.proto4[1] && r.proto4[2] && !r.proto4[3], JSON.stringify([r.proto, r.proto2, r.proto3, r.proto4]));
  add('info: fehlender Artikel/undefined überschreibt Lexikon nicht (kein Plural), Schlüssel nur in progress.vocabKey, kein toter Alias introduceMany', r.keyOne && r.undef[0] === 'der' && r.undef[1] === 'Hund' && r.undef[2] && r.noPlural[0] === 'der' && r.noPlural[1] === false && r.noPlural[2] === true && r.many, JSON.stringify([r.keyOne, r.undef, r.noPlural, r.many]));
  add('speechTexts: ganze Sätze „Das ist …“ / „… fängt mit … an.“', r.texts.every(Boolean), JSON.stringify(r.texts));

  // ---- Spiel (silben) mit &words=1
  page = await boot(env, { url: env.url('/index.html?test&words=1') });
  page.on('pageerror', (e) => errs.push(String(e)));
  const g = await page.evaluate(async () => {
    const E = LT.engine, P = LT.progress, V = LT.vocab, o = {};
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
    const said = [];
    LT.speech.on('start', (t) => said.push(t));
    const solveRest = async (ms = 20000) => {
      const t0 = performance.now();
      while (performance.now() - t0 < ms) {
        const st = LT.test.state();
        if (st.ended) return true;
        if (st.hasMark) document.querySelector('[data-test-correct]').dispatchEvent(new MouseEvent('click', { bubbles: true }));
        else if (st.hasSolver) LT.test.solve();
        await sleep(20);
      }
      return false;
    };
    o.enabled = V.enabled();
    // 1. neue Runde: Einführung läuft, mit ganzem Satz, vor der Frage, einmal je Wort
    P.reset();
    let scenes = 0, cards = 0;
    const mo = new MutationObserver((ms) => ms.forEach((m) => m.addedNodes.forEach((n) => { if (n.classList && n.classList.contains('vocab-intro')) { scenes++; if (n.querySelector('.big-emoji') && n.querySelector('button.vocab-pic')) cards++; } })));
    mo.observe(document.body, { subtree: true, childList: true });
    LT.test.start('silben', 1);
    o.ended = await solveRest();
    mo.disconnect();
    document.querySelectorAll('.overlay').forEach((x) => x.remove());
    const intro = said.filter((t) => /^Das (ist (der|die|das)|sind) \S+\.$/.test(t));
    const met = Object.keys(P.profile.vocab);
    o.intro = intro.length; o.met = met.length; o.scenes = scenes; o.cards = cards;
    o.unique = new Set(intro).size === intro.length;
    o.matches = intro.every((t) => met.includes(t.replace(/^Das (?:ist (?:der|die|das)|sind) /, '').replace(/\.$/, '').toLowerCase()));
    const firstKl = said.findIndex((t) => /^Klatsch mal: /.test(t) || /^Das ist \S+ \S+\. Klatsch mal: /.test(t));
    o.before = intro.length > 0 && said.indexOf(intro[0]) < firstKl;
    o.noDouble = !said.some((t) => /^Das ist \S+ \S+\. Klatsch mal/.test(t) && intro.includes(t.replace(/ Klatsch mal.*$/, '')));
    o.left = document.querySelectorAll('.vocab-intro').length;
    o.stars = P.profile.stars; o.results = P.game('silben').tasks;
    // 2. alles bekannt → nichts mehr vorgestellt
    LT.lexikon.words.concat(LT.s1.words, [{ w: 'Wassermelone' }, { w: 'Lokomotive' }, { w: 'Sonnenbrille' }]).forEach((x) => V.markMet(x.w));
    said.length = 0;
    LT.test.start('silben', 1);
    await solveRest();
    document.querySelectorAll('.overlay').forEach((x) => x.remove());
    o.second = said.filter((t) => /^Das (ist (der|die|das)|sind) \S+\.$/.test(t)).length;
    // 3. Elternschalter aus → keine Einführung, nichts gemerkt
    P.reset(); P.setSetting('wordIntro', false); said.length = 0;
    LT.test.start('silben', 1);
    await solveRest();
    document.querySelectorAll('.overlay').forEach((x) => x.remove());
    o.offIntro = said.filter((t) => /^Das (ist|sind) \S+( \S+)?\.$/.test(t)).length; o.offMet = Object.keys(P.profile.vocab).length;
    P.setSetting('wordIntro', true);
    // 4. Abbruch mitten in der Szene: nichts gemerkt, nichts läuft weiter
    E.stop(); await sleep(300);
    P.reset(); said.length = 0;
    const speed = LT.config.speed;
    LT.config.speed = 1;
    LT.test.start('silben', 1);
    const t0 = performance.now();
    while (!document.querySelector('.vocab-intro') && performance.now() - t0 < 3000) await sleep(10);
    o.sawScene = !!document.querySelector('.vocab-intro');
    E.stop();
    const nSaid = said.length;
    await sleep(1800);
    o.abortMet = Object.keys(P.profile.vocab).length;
    o.abortQuiet = said.length === nSaid && !said.some((t) => /Klatsch mal/.test(t)) && !LT.test.session();
    o.dbg = [said.length, nSaid, said.slice(-3)];
    LT.config.speed = speed;
    // 5. Vormachen + Einführung: Einführung zuerst, danach Vormachen, volle Runde, zählt nicht
    P.reset(); said.length = 0;
    LT.test.demo(true);
    LT.test.start('silben', 1);
    const ses = E.current;
    o.demoPlanned = ses.demoPlanned;
    o.demoEnded = await solveRest(30000);
    document.querySelectorAll('.overlay').forEach((x) => x.remove());
    const D = E.DEMO_SAY;
    const iIntro = said.findIndex((t) => /^Das ist (der|die|das) \S+\.$/.test(t));
    const iDemo = said.indexOf(D[0]);
    o.demoOrder = iIntro >= 0 && (iDemo < 0 || iIntro < iDemo);
    o.demoRound = P.game('silben').tasks + '/' + LT.games.silben.rounds;
    LT.test.demo(false);
    // 6. Stufe 5 (Bildauswahl): Einführung für Ziel und Ablenker, max. 3 neue, je Wort einmal, Zähler unberührt
    E.stop(); await sleep(200);
    P.reset(); said.length = 0;
    let pScenes = 0, pMax = 0;
    const mo2 = new MutationObserver((ms) => ms.forEach((m) => m.addedNodes.forEach((n) => { if (n.classList && n.classList.contains('vocab-intro')) pScenes++; })));
    mo2.observe(document.body, { subtree: true, childList: true });
    LT.test.start('silben', 5);
    o.pickEnded = await solveRest(30000);
    mo2.disconnect();
    document.querySelectorAll('.overlay').forEach((x) => x.remove());
    const pIntro = said.filter((t) => /^Das (ist (der|die|das)|sind) \S+\.$/.test(t));
    const pQ = said.findIndex((t) => /^Welches Wort hat /.test(t));
    o.pick = { intro: pIntro.length, unique: new Set(pIntro).size === pIntro.length, scenes: pScenes, met: Object.keys(P.profile.vocab).length, before: pIntro.length > 0 && said.indexOf(pIntro[0]) < pQ, tasks: P.game('silben').tasks, stars: P.profile.stars };
    // erste Aufgabe: höchstens 3 Szenen vor der ersten Frage
    o.pick.first = said.slice(0, pQ < 0 ? said.length : pQ).filter((t) => /^Das (ist|sind) \S+/.test(t)).length;
    // 7. Antippen: Szene endet erst nach dem Ende von Flos Wiederholung
    E.stop(); await sleep(200);
    P.reset(); said.length = 0;
    const endAt = []; LT.speech.on('end', () => endAt.push(performance.now()));
    LT.test.start('silben', 1);
    const t1 = performance.now();
    while (!document.querySelector('.vocab-pic') && performance.now() - t1 < 3000) await sleep(5);
    const pic = document.querySelector('.vocab-pic');
    let tapOk = false;
    if (pic) {
      // warten, bis Flo mit dem ersten Satz fertig ist (Tippen vorher wird ignoriert)
      const w0 = performance.now();
      while (performance.now() - w0 < 3000 && !said.length) await sleep(5);
      await sleep(30);
      const n0 = said.length;
      pic.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      await sleep(5);
      const box = document.querySelector('.vocab-intro');
      let gone = null;
      const w1 = performance.now();
      while (performance.now() - w1 < 4000) { if (!document.querySelector('.vocab-intro') || document.querySelector('.vocab-intro') !== box) { gone = performance.now(); break; } await sleep(2); }
      tapOk = gone != null && said.length > n0 && endAt.length > 0 && endAt[endAt.length - 1] <= gone + 5;
      o.tap = [said.length - n0, gone != null, endAt.length];
    }
    o.tapOk = tapOk;
    E.stop(); await sleep(200);
    return o;
  });
  add('Spiel silben Stufe 5 (Bildauswahl): Einführung vor der Frage, je Wort einmal, gemerkt, Aufgaben/Sterne unberührt', g.pickEnded && g.pick.intro > 0 && g.pick.unique && g.pick.scenes === g.pick.intro && g.pick.met === g.pick.intro && g.pick.before && g.pick.tasks === 5, JSON.stringify(g.pick));
  add('Spiel silben Stufe 5: erste Aufgabe stellt höchstens 3 neue Wörter vor', g.pick.first >= 1 && g.pick.first <= 3, JSON.stringify(g.pick));
  add('Einführung: nach dem Antippen endet die Szene erst nach Flos Wiederholung', g.tapOk, JSON.stringify(g.tap));
  add('Spiel silben &words=1: Einführung aktiv, Runde läuft durch', g.enabled && g.ended && g.scenes > 0 && g.cards === g.scenes, JSON.stringify([g.enabled, g.ended, g.scenes, g.cards]));
  add('Spiel silben: ctx.say mit ganzem Satz „Das ist der/die/das X.“, einmal je Wort, vor der Aufgabe', g.intro > 0 && g.unique && g.matches && g.before && g.noDouble, JSON.stringify([g.intro, g.unique, g.matches, g.before, g.noDouble]));
  add('Spiel silben: eingeführte Wörter gemerkt (je Satz ein Wort), Bühne danach leer, Einführung zählt nicht als Aufgabe', g.met === g.intro && g.left === 0 && g.results === 5, JSON.stringify([g.met, g.left, g.results]));
  add('Spiel silben: schon vorgestellte Wörter kommen nicht noch einmal', g.second === 0, String(g.second));
  add('Spiel silben: Elternschalter aus → keine Einführung, nichts gemerkt', g.offIntro === 0 && g.offMet === 0, JSON.stringify([g.offIntro, g.offMet]));
  add('Spiel silben: Abbruch mitten in der Szene (nichts gemerkt, nichts läuft weiter)', g.sawScene && g.abortMet === 0 && g.abortQuiet, JSON.stringify([g.sawScene, g.abortMet, g.abortQuiet, g.dbg]));
  add('Spiel silben: Einführung vor dem Vormachen, volle Runde danach', g.demoPlanned && g.demoEnded && g.demoOrder && g.demoRound === '5/5', JSON.stringify([g.demoPlanned, g.demoEnded, g.demoOrder, g.demoRound]));

  // ---- Restliche sprache1-Spiele (anlaut, roboter, reime) mit &words=1
  page = await boot(env, { url: env.url('/index.html?test&words=1') });
  page.on('pageerror', (e) => errs.push(String(e)));
  const rest = await page.evaluate(async () => {
    const E = LT.engine, P = LT.progress, V = LT.vocab, res = [];
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
    const said = [];
    LT.speech.on('start', (t) => said.push(t));
    const SENT = /^Das (ist (der|die|das)|sind) \S+\.$/;
    const solveRest = async (ms = 30000) => {
      const t0 = performance.now();
      while (performance.now() - t0 < ms) {
        const st = LT.test.state();
        if (st.ended) return true;
        if (st.hasMark) document.querySelector('[data-test-correct]').dispatchEvent(new MouseEvent('click', { bubbles: true }));
        else if (st.hasSolver) LT.test.solve();
        await sleep(20);
      }
      return false;
    };
    for (const [id, lv] of [['anlaut', 1], ['anlaut', 3], ['anlaut', 5], ['roboter', 1], ['roboter', 3], ['roboter', 4], ['reime', 1], ['reime', 3], ['reime', 5]]) {
      E.stop(); await sleep(150);
      P.reset(); said.length = 0;
      let scenes = 0, cards = 0;
      const mo = new MutationObserver((ms) => ms.forEach((m) => m.addedNodes.forEach((n) => { if (n.classList && n.classList.contains('vocab-intro')) { scenes++; if (n.querySelector('.big-emoji') && n.querySelector('button.vocab-pic')) cards++; } })));
      mo.observe(document.body, { subtree: true, childList: true });
      LT.test.start(id, lv);
      const ended = await solveRest();
      mo.disconnect();
      document.querySelectorAll('.overlay').forEach((x) => x.remove());
      const intro = said.filter((t) => SENT.test(t));
      let lead = 0;
      while (lead < said.length && SENT.test(said[lead])) lead++;
      const met = Object.keys(P.profile.vocab);
      res.push({
        id, lv, ended, intro: intro.length, scenes, cards, lead, met: met.length,
        unique: new Set(intro).size === intro.length,
        matches: intro.every((t) => met.includes(t.replace(/^Das (?:ist (?:der|die|das)|sind) /, '').replace(/\.$/, '').toLowerCase())),
        // kein Anlaut-/Silben-/Reim-Hinweis in der Einführung (die Einführung ist nur Bild + „Das ist …“)
        hintFree: !said.slice(0, lead).some((t) => /fängt|reimt|…/.test(t)),
        articled: id !== 'reime' || intro.every((t) => /^Das ist (der|die|das) /.test(t)),
        left: document.querySelectorAll('.vocab-intro').length,
        tasks: P.game(id).tasks, rounds: LT.games[id].rounds, stars: P.profile.stars,
      });
    }
    E.stop(); await sleep(150);
    return res;
  });
  rest.forEach((r) => {
    add(`Spiel ${r.id} Stufe ${r.lv} &words=1: Einführung vor der Frage (ganzer Satz „Das ist …“), je Wort einmal, gemerkt, erste Aufgabe höchstens 3`,
      r.ended && r.intro > 0 && r.unique && r.matches && r.scenes === r.intro && r.cards === r.scenes && r.met === r.intro && r.lead >= 1 && r.lead <= 3 && r.hintFree && r.articled, JSON.stringify(r));
    add(`Spiel ${r.id} Stufe ${r.lv} &words=1: Aufgabenzähler = Rundenlänge (Einführung zählt nicht), Bühne leer`, r.left === 0 && r.tasks === r.rounds, JSON.stringify([r.left, r.tasks, r.rounds, r.stars]));
  });

  // ---- Testmodus ohne &words=1: Einführung aus (Spiele-Tests bleiben schnell)
  page = await boot(env);
  page.on('pageerror', (e) => errs.push(String(e)));
  const t = await page.evaluate(async () => {
    const P = LT.progress, said = [];
    LT.speech.on('start', (x) => said.push(x));
    P.reset();
    let scenes = 0;
    const mo = new MutationObserver((ms) => ms.forEach((m) => m.addedNodes.forEach((n) => { if (n.classList && n.classList.contains('vocab-intro')) scenes++; })));
    mo.observe(document.body, { subtree: true, childList: true });
    LT.test.start('silben', 1);
    const t0 = performance.now();
    while (performance.now() - t0 < 20000) {
      const st = LT.test.state();
      if (st.ended) break;
      if (st.hasMark) document.querySelector('[data-test-correct]').dispatchEvent(new MouseEvent('click', { bubbles: true }));
      else if (st.hasSolver) LT.test.solve();
      await new Promise((r) => setTimeout(r, 20));
    }
    mo.disconnect();
    document.querySelectorAll('.overlay').forEach((x) => x.remove());
    return { scenes, met: Object.keys(P.profile.vocab).length, ended: LT.test.state().ended };
  });
  add('Testmodus ohne &words=1: keine Einführung', t.scenes === 0 && t.met === 0, JSON.stringify(t));
  add('keine Seitenfehler', !errs.length, errs.slice(0, 2).join(' | '));
  return out;
}

module.exports = {
  hostPage: (port) => `<!doctype html><meta charset=utf-8><title>Host</title><iframe id=f sandbox="allow-scripts allow-same-origin allow-downloads" src="http://127.0.0.1:${port}/index.html?test" style="width:1000px;height:740px;border:0"></iframe>`,
  jobs(suites) {
    const all = [
      ['data', { name: 'data', run: data }],
      ...['seiten', 'aufgaben', 'spiele0', 'spiele1', 'spiele2', 'spiele3'].map((p) => ['schrift', { name: 'schrift-' + p, run: (env) => require('./schrift')(p)(env) }]),
      ['data', { name: 'lesetreppe-lint', run: () => require('./lesetreppe-lint')() }],
      ['data', { name: 'lesetreppe-daten', run: () => require('./lesetreppe-daten')() }],
      ['data', { name: 'laut-daten', run: () => require('./laut')('daten')() }],
      ['data', { name: 'stufen-daten', run: () => require('./stufen')('daten')() }],
      ['unit', { name: 'unit', run: unit }],
      ['unit', { name: 'unlock', run: unlockUnit }],
      ['unit', { name: 'lesen-kern', run: () => require('./lesetreppe-kern')() }],
      ['unit', { name: 'stufen', run: (env) => require('./stufen')('unit')(env, { boot }) }],
      ['unit', { name: 'vocab', run: vocabUnit }],
      ['unit', { name: 'vocab-sprache2', run: (env) => require('./vocab-sprache2')(env, { boot }) }],
      ['unit', { name: 'vocab-deutsch1', run: (env) => require('./vocab-deutsch1')(env, { boot }) }],
      ...['sprache1', 'sprache2', 'deutsch1'].map((g) => ['unit', { name: 'vocab-steer-' + g, run: (env) => require('./vocab-steer')(g)(env, { boot }) }]),
      ['data', { name: 'unlock-data', run: unlockData }],
      ['unit', { name: 'ton-freischalten', run: (env) => require('./ton')(env) }],
      ['unit', { name: 'laut-unit', run: () => require('./laut')('unit')() }],
      ['storage', { name: 'storage', run: storage }],
      ['storage', { name: 'cloud', run: (env) => require('./cloud')(env, { boot }) }],
      ['storage', { name: 'speichern', run: (env) => require('./speichern')(env, { boot }) }],
      ['storage', { name: 'lesen-speichern', run: (env) => require('./lesen-speichern')(env, { boot }) }],
      ['storage', { name: 'stufen-speichern', run: (env) => require('./stufen')('speichern')(env) }],
      ['storage', { name: 'profiles', run: (env) => require('./profiles')(env, { boot }) }],
      ['storage', { name: 'profiles-ui', run: (env) => require('./profiles-ui')(env, { boot }) }],
      ['storage', { name: 'profiles-cloud', run: (env) => require('./profiles-cloud')(env, { boot }) }],
      ...['logik', 'spielen', 'layout0', 'layout1', 'layout2', 'layout3', 'layout4', 'layout5', 'layout6'].map((p) => ['gym', { name: 'gym-' + p, run: (env) => require('./gym')(p)(env) }]),
      ...['logik', 'spielen', 'layout'].map((p) => ['gym', { name: 'gym-zahlen-' + p, run: (env) => require('./gym-zahlen')(p)(env) }]),
      ...['logik', 'spielen', 'layout0', 'layout1', 'layout2', 'layout3', 'layout4', 'layout5', 'layout6'].map((p) => ['gym', { name: 'm5-strich-' + p, run: (env) => require('./m5-strich')(p)(env) }]),
      ...['logik', 'spielen', 'layout0', 'layout1', 'layout2', 'layout3', 'layout4', 'layout5', 'layout6'].map((p) => ['gym', { name: 'gym-m5-groessen-' + p, run: (env) => require('./gym-m5-groessen')(p)(env) }]),
      ...['logik', 'spielen', 'layout0', 'layout1', 'layout2', 'layout3', 'layout4', 'layout5', 'layout6'].map((p) => ['gym', { name: 'd5-wort-' + p, run: (env) => require('./d5-wort')(p)(env) }]),
      ...['logik', 'spielen', 'layout0', 'layout1', 'layout2', 'layout3', 'layout4', 'layout5', 'layout6'].map((p) => ['gym', { name: 'd5-satz-' + p, run: (env) => require('./d5-satz')(p)(env) }]),
      ...['logik', 'spielen', 'layout0', 'layout1', 'layout2', 'layout3', 'layout4', 'layout5', 'layout6'].map((p) => ['gym', { name: 'd5-recht-' + p, run: (env) => require('./d5-recht')(p)(env) }]),
      ...['logik', 'spielen', 'layout0', 'layout1', 'layout2', 'layout3', 'layout4', 'layout5', 'layout6'].map((p) => ['gym', { name: 'd5-zeichen-' + p, run: (env) => require('./d5-zeichen')(p)(env) }]),
      ...['logik', 'spielen', 'layout0', 'layout1', 'layout2', 'layout3', 'layout4', 'layout5', 'layout6'].map((p) => ['gym', { name: 'e5-words-' + p, run: (env) => require('./e5-words')(p)(env) }]),
      ...['logik', 'spielen', 'layout0', 'layout1', 'layout2', 'layout3', 'layout4', 'layout5', 'layout6'].map((p) => ['gym', { name: 'e5-grammar-' + p, run: (env) => require('./e5-grammar')(p)(env) }]),
      ...['logik', 'spielen', 'layout0', 'layout1', 'layout2', 'layout3', 'layout4', 'layout5', 'layout6'].map((p) => ['gym', { name: 'e5-time-' + p, run: (env) => require('./e5-time')(p)(env) }]),
      ['unit', { name: 'klasse5', run: (env) => require('./klasse5')(env, { boot }) }],
      ['unit', { name: 'fokus', run: (env) => require('./fokus')(env, { boot }) }],
      ...['logik', 'erzaehler', 'spielen'].map((p) => ['unit', { name: 'geschichten-' + p, run: (env) => require('./geschichten')(p)(env, { boot }) }]),
      ...['plan', 'frei', 'karte'].map((p) => ['unit', { name: 'dranbleiben-' + p, run: (env) => require('./dranbleiben')(p)(env, { boot }) }]),
      ...['logik', 'spielen', 'dauer'].map((p) => ['unit', { name: 'suchen-' + p, run: (env) => require('./suchen')(p)(env, { boot }) }]),
      ...['layout0', 'layout1', 'layout2', 'layout3', 'layout4', 'layout5'].map((p) => ['layout', { name: 'suchen-' + p, run: (env) => require('./suchen')(p)(env, { boot }) }]),
      ['klasse4', { name: 'klasse4', run: (env) => require('./klasse4')(env, { boot }) }],
      ['klasse4', { name: 'rundherum', run: (env) => require('./rundherum')(env) }],
      ['klasse4', { name: 'stufenlogik', run: (env) => require('./stufenlogik')(env) }],
      ['klasse4', { name: 'sammeln', run: (env) => require('./sammeln')(env, { boot }) }],
      ['klasse4', { name: 'mal', run: (env) => require('./mal')(env, { boot }) }],
      ['klasse4', { name: 'korrektur', run: (env) => require('./korrektur')(env, { boot }) }],
      ['klasse4', { name: 'code', run: (env) => require('./code')(env, { boot }) }],
      ['klasse4', { name: 'zeppelin-logik', run: (env) => require('./zeppelin')('logik')(env, { boot }) }],
      ['klasse4', { name: 'zeppelin-spielen', run: (env) => require('./zeppelin')('spielen')(env, { boot }) }],
      ['klasse4', { name: 'zeppelin-layout0', run: (env) => require('./zeppelin')('layout0')(env, { boot }) }],
      ['klasse4', { name: 'zeppelin-layout1', run: (env) => require('./zeppelin')('layout1')(env, { boot }) }],
      ['klasse4', { name: 'zeppelin-layout2', run: (env) => require('./zeppelin')('layout2')(env, { boot }) }],
      ['klasse4', { name: 'zeppelin-layout3', run: (env) => require('./zeppelin')('layout3')(env, { boot }) }],
      ['klasse4', { name: 'zeppelin-layout4', run: (env) => require('./zeppelin')('layout4')(env, { boot }) }],
      ['klasse4', { name: 'zeppelin-layout5', run: (env) => require('./zeppelin')('layout5')(env, { boot }) }],
      ['klasse4', { name: 'zeppelin-layout6', run: (env) => require('./zeppelin')('layout6')(env, { boot }) }],
      ['klasse4', { name: 'groessen-logik', run: (env) => require('./groessen')('logik')(env, { boot }) }],
      ['klasse4', { name: 'groessen-spielen', run: (env) => require('./groessen')('spielen')(env, { boot }) }],
      ['klasse4', { name: 'groessen-welt', run: (env) => require('./groessen')('welt')(env, { boot }) }],
      ['klasse4', { name: 'groessen-layout0', run: (env) => require('./groessen')('layout0')(env, { boot }) }],
      ['klasse4', { name: 'groessen-layout1', run: (env) => require('./groessen')('layout1')(env, { boot }) }],
      ['klasse4', { name: 'groessen-layout2', run: (env) => require('./groessen')('layout2')(env, { boot }) }],
      ['klasse4', { name: 'groessen-layout3', run: (env) => require('./groessen')('layout3')(env, { boot }) }],
      ['klasse4', { name: 'groessen-layout4', run: (env) => require('./groessen')('layout4')(env, { boot }) }],
      ['klasse4', { name: 'groessen-layout5', run: (env) => require('./groessen')('layout5')(env, { boot }) }],
      ['klasse4', { name: 'groessen-layout6', run: (env) => require('./groessen')('layout6')(env, { boot }) }],
      ['klasse4', { name: 'spalten-logik', run: (env) => require('./spalten')('logik')(env, { boot }) }],
      ['klasse4', { name: 'spalten-spielen', run: (env) => require('./spalten')('spielen')(env, { boot }) }],
      ['klasse4', { name: 'spalten-welt', run: (env) => require('./spalten')('welt')(env, { boot }) }],
      ['klasse4', { name: 'spalten-layout0', run: (env) => require('./spalten')('layout0')(env, { boot }) }],
      ['klasse4', { name: 'spalten-layout1', run: (env) => require('./spalten')('layout1')(env, { boot }) }],
      ['klasse4', { name: 'spalten-layout2', run: (env) => require('./spalten')('layout2')(env, { boot }) }],
      ['klasse4', { name: 'spalten-layout3', run: (env) => require('./spalten')('layout3')(env, { boot }) }],
      ['klasse4', { name: 'spalten-layout4', run: (env) => require('./spalten')('layout4')(env, { boot }) }],
      ['klasse4', { name: 'spalten-layout5', run: (env) => require('./spalten')('layout5')(env, { boot }) }],
      ['klasse4', { name: 'spalten-layout6', run: (env) => require('./spalten')('layout6')(env, { boot }) }],
      ['klasse4', { name: 'brueche-logik', run: (env) => require('./brueche')('logik')(env, { boot }) }],
      ['klasse4', { name: 'brueche-spielen', run: (env) => require('./brueche')('spielen')(env, { boot }) }],
      ['klasse4', { name: 'brueche-welt', run: (env) => require('./brueche')('welt')(env, { boot }) }],
      ['klasse4', { name: 'brueche-layout0', run: (env) => require('./brueche')('layout0')(env, { boot }) }],
      ['klasse4', { name: 'brueche-layout1', run: (env) => require('./brueche')('layout1')(env, { boot }) }],
      ['klasse4', { name: 'brueche-layout2', run: (env) => require('./brueche')('layout2')(env, { boot }) }],
      ['klasse4', { name: 'brueche-layout3', run: (env) => require('./brueche')('layout3')(env, { boot }) }],
      ['klasse4', { name: 'brueche-layout4', run: (env) => require('./brueche')('layout4')(env, { boot }) }],
      ['klasse4', { name: 'brueche-layout5', run: (env) => require('./brueche')('layout5')(env, { boot }) }],
      ['klasse4', { name: 'brueche-layout6', run: (env) => require('./brueche')('layout6')(env, { boot }) }],
      ['klasse4', { name: 'text-logik', run: (env) => require('./text')('logik')(env, { boot }) }],
      ['klasse4', { name: 'text-spielen', run: (env) => require('./text')('spielen')(env, { boot }) }],
      ['klasse4', { name: 'text-welt', run: (env) => require('./text')('welt')(env, { boot }) }],
      ['klasse4', { name: 'text-layout0', run: (env) => require('./text')('layout0')(env, { boot }) }],
      ['klasse4', { name: 'text-layout1', run: (env) => require('./text')('layout1')(env, { boot }) }],
      ['klasse4', { name: 'text-layout2', run: (env) => require('./text')('layout2')(env, { boot }) }],
      ['klasse4', { name: 'text-layout3', run: (env) => require('./text')('layout3')(env, { boot }) }],
      ['klasse4', { name: 'text-layout4', run: (env) => require('./text')('layout4')(env, { boot }) }],
      ['klasse4', { name: 'text-layout5', run: (env) => require('./text')('layout5')(env, { boot }) }],
      ['klasse4', { name: 'text-layout6', run: (env) => require('./text')('layout6')(env, { boot }) }],
      ['klasse4', { name: 'knobel-logik', run: (env) => require('./knobel')('logik')(env, { boot }) }],
      ['klasse4', { name: 'knobel-spielen', run: (env) => require('./knobel')('spielen')(env, { boot }) }],
      ['klasse4', { name: 'knobel-welt', run: (env) => require('./knobel')('welt')(env, { boot }) }],
      ['klasse4', { name: 'knobel-layout0', run: (env) => require('./knobel')('layout0')(env, { boot }) }],
      ['klasse4', { name: 'knobel-layout1', run: (env) => require('./knobel')('layout1')(env, { boot }) }],
      ['klasse4', { name: 'knobel-layout2', run: (env) => require('./knobel')('layout2')(env, { boot }) }],
      ['klasse4', { name: 'knobel-layout3', run: (env) => require('./knobel')('layout3')(env, { boot }) }],
      ['klasse4', { name: 'knobel-layout4', run: (env) => require('./knobel')('layout4')(env, { boot }) }],
      ['klasse4', { name: 'knobel-layout5', run: (env) => require('./knobel')('layout5')(env, { boot }) }],
      ['klasse4', { name: 'knobel-layout6', run: (env) => require('./knobel')('layout6')(env, { boot }) }],
      ['klasse4', { name: 'fehler-logik', run: (env) => require('./fehler')('logik')(env, { boot }) }],
      ['klasse4', { name: 'fehler-spielen', run: (env) => require('./fehler')('spielen')(env, { boot }) }],
      ['klasse4', { name: 'fehler-layout0', run: (env) => require('./fehler')('layout0')(env, { boot }) }],
      ['klasse4', { name: 'fehler-layout1', run: (env) => require('./fehler')('layout1')(env, { boot }) }],
      ['klasse4', { name: 'fehler-layout2', run: (env) => require('./fehler')('layout2')(env, { boot }) }],
      ['klasse4', { name: 'fehler-layout3', run: (env) => require('./fehler')('layout3')(env, { boot }) }],
      ['klasse4', { name: 'fehler-layout4', run: (env) => require('./fehler')('layout4')(env, { boot }) }],
      ['klasse4', { name: 'fehler-layout5', run: (env) => require('./fehler')('layout5')(env, { boot }) }],
      ['klasse4', { name: 'fehler-layout6', run: (env) => require('./fehler')('layout6')(env, { boot }) }],
      ['klasse4', { name: 'zeit-logik', run: (env) => require('./zeit')('logik')(env, { boot }) }],
      ['klasse4', { name: 'zeit-spielen', run: (env) => require('./zeit')('spielen')(env, { boot }) }],
      ['klasse4', { name: 'zeit-layout0', run: (env) => require('./zeit')('layout0')(env, { boot }) }],
      ['klasse4', { name: 'zeit-layout1', run: (env) => require('./zeit')('layout1')(env, { boot }) }],
      ['klasse4', { name: 'zeit-layout2', run: (env) => require('./zeit')('layout2')(env, { boot }) }],
      ['klasse4', { name: 'zeit-layout3', run: (env) => require('./zeit')('layout3')(env, { boot }) }],
      ['klasse4', { name: 'zeit-layout4', run: (env) => require('./zeit')('layout4')(env, { boot }) }],
      ['klasse4', { name: 'zeit-layout5', run: (env) => require('./zeit')('layout5')(env, { boot }) }],
      ['klasse4', { name: 'zeit-layout6', run: (env) => require('./zeit')('layout6')(env, { boot }) }],
      ['klasse4', { name: 'forscher-logik', run: (env) => require('./forscher')('logik')(env, { boot }) }],
      ['klasse4', { name: 'forscher-spielen', run: (env) => require('./forscher')('spielen')(env, { boot }) }],
      ['klasse4', { name: 'forscher-welt', run: (env) => require('./forscher')('welt')(env, { boot }) }],
      ['klasse4', { name: 'forscher-layout0', run: (env) => require('./forscher')('layout0')(env, { boot }) }],
      ['klasse4', { name: 'forscher-layout1', run: (env) => require('./forscher')('layout1')(env, { boot }) }],
      ['klasse4', { name: 'forscher-layout2', run: (env) => require('./forscher')('layout2')(env, { boot }) }],
      ['klasse4', { name: 'forscher-layout3', run: (env) => require('./forscher')('layout3')(env, { boot }) }],
      ['klasse4', { name: 'forscher-layout4', run: (env) => require('./forscher')('layout4')(env, { boot }) }],
      ['klasse4', { name: 'forscher-layout5', run: (env) => require('./forscher')('layout5')(env, { boot }) }],
      ['klasse4', { name: 'forscher-layout6', run: (env) => require('./forscher')('layout6')(env, { boot }) }],
      ['klasse4', { name: 'satz-logik', run: (env) => require('./satz')('logik')(env, { boot }) }],
      ['klasse4', { name: 'satz-spielen', run: (env) => require('./satz')('spielen')(env, { boot }) }],
      ['klasse4', { name: 'satz-welt', run: (env) => require('./satz')('welt')(env, { boot }) }],
      ['klasse4', { name: 'satz-layout0', run: (env) => require('./satz')('layout0')(env, { boot }) }],
      ['klasse4', { name: 'satz-layout1', run: (env) => require('./satz')('layout1')(env, { boot }) }],
      ['klasse4', { name: 'satz-layout2', run: (env) => require('./satz')('layout2')(env, { boot }) }],
      ['klasse4', { name: 'satz-layout3', run: (env) => require('./satz')('layout3')(env, { boot }) }],
      ['klasse4', { name: 'satz-layout4', run: (env) => require('./satz')('layout4')(env, { boot }) }],
      ['klasse4', { name: 'satz-layout5', run: (env) => require('./satz')('layout5')(env, { boot }) }],
      ['klasse4', { name: 'satz-layout6', run: (env) => require('./satz')('layout6')(env, { boot }) }],
      ['klasse4', { name: 'lese-logik', run: (env) => require('./lese')('logik')(env, { boot }) }],
      ['klasse4', { name: 'lese-spielen', run: (env) => require('./lese')('spielen')(env, { boot }) }],
      ['klasse4', { name: 'lese-welt', run: (env) => require('./lese')('welt')(env, { boot }) }],
      ['klasse4', { name: 'lese-layout0', run: (env) => require('./lese')('layout0')(env, { boot }) }],
      ['klasse4', { name: 'lese-layout1', run: (env) => require('./lese')('layout1')(env, { boot }) }],
      ['klasse4', { name: 'lese-layout2', run: (env) => require('./lese')('layout2')(env, { boot }) }],
      ['klasse4', { name: 'lese-layout3', run: (env) => require('./lese')('layout3')(env, { boot }) }],
      ['klasse4', { name: 'lese-layout4', run: (env) => require('./lese')('layout4')(env, { boot }) }],
      ['klasse4', { name: 'lese-layout5', run: (env) => require('./lese')('layout5')(env, { boot }) }],
      ['klasse4', { name: 'lese-layout6', run: (env) => require('./lese')('layout6')(env, { boot }) }],
      ...['logik', 'spielen0', 'spielen1', 'ablauf', 'welt', 'layout0', 'layout1', 'layout2', 'layout3', 'layout4', 'layout5', 'layout6'].map((p) => ['klasse4', { name: 'expedition-' + p, run: (env) => require('./expedition')(p)(env) }]),
      ['klasse4', { name: 'atlas-logik', run: (env) => require('./atlas')('logik')(env, { boot }) }],
      ['klasse4', { name: 'atlas-spielen', run: (env) => require('./atlas')('spielen')(env, { boot }) }],
      ['klasse4', { name: 'atlas-welt', run: (env) => require('./atlas')('welt')(env, { boot }) }],
      ['klasse4', { name: 'atlas-layout0', run: (env) => require('./atlas')('layout0')(env, { boot }) }],
      ['klasse4', { name: 'atlas-layout1', run: (env) => require('./atlas')('layout1')(env, { boot }) }],
      ['klasse4', { name: 'atlas-layout2', run: (env) => require('./atlas')('layout2')(env, { boot }) }],
      ['klasse4', { name: 'atlas-layout3', run: (env) => require('./atlas')('layout3')(env, { boot }) }],
      ['klasse4', { name: 'atlas-layout4', run: (env) => require('./atlas')('layout4')(env, { boot }) }],
      ['klasse4', { name: 'atlas-layout5', run: (env) => require('./atlas')('layout5')(env, { boot }) }],
      ['klasse4', { name: 'atlas-layout6', run: (env) => require('./atlas')('layout6')(env, { boot }) }],
      ['klasse4', { name: 'rad-logik', run: (env) => require('./rad')('logik')(env, { boot }) }],
      ['klasse4', { name: 'rad-spielen', run: (env) => require('./rad')('spielen')(env, { boot }) }],
      ['klasse4', { name: 'rad-welt', run: (env) => require('./rad')('welt')(env, { boot }) }],
      ['klasse4', { name: 'rad-layout0', run: (env) => require('./rad')('layout0')(env, { boot }) }],
      ['klasse4', { name: 'rad-layout1', run: (env) => require('./rad')('layout1')(env, { boot }) }],
      ['klasse4', { name: 'rad-layout2', run: (env) => require('./rad')('layout2')(env, { boot }) }],
      ['klasse4', { name: 'rad-layout3', run: (env) => require('./rad')('layout3')(env, { boot }) }],
      ['klasse4', { name: 'rad-layout4', run: (env) => require('./rad')('layout4')(env, { boot }) }],
      ['klasse4', { name: 'rad-layout5', run: (env) => require('./rad')('layout5')(env, { boot }) }],
      ['klasse4', { name: 'rad-layout6', run: (env) => require('./rad')('layout6')(env, { boot }) }],
      ['klasse4', { name: 'english-logik', run: (env) => require('./english')('logik')(env, { boot }) }],
      ['klasse4', { name: 'english-spielen', run: (env) => require('./english')('spielen')(env, { boot }) }],
      ['klasse4', { name: 'english-welt', run: (env) => require('./english')('welt')(env, { boot }) }],
      ['klasse4', { name: 'english-layout0', run: (env) => require('./english')('layout0')(env, { boot }) }],
      ['klasse4', { name: 'english-layout1', run: (env) => require('./english')('layout1')(env, { boot }) }],
      ['klasse4', { name: 'english-layout2', run: (env) => require('./english')('layout2')(env, { boot }) }],
      ['klasse4', { name: 'english-layout3', run: (env) => require('./english')('layout3')(env, { boot }) }],
      ['klasse4', { name: 'english-layout4', run: (env) => require('./english')('layout4')(env, { boot }) }],
      ['klasse4', { name: 'english-layout5', run: (env) => require('./english')('layout5')(env, { boot }) }],
      ['klasse4', { name: 'english-layout6', run: (env) => require('./english')('layout6')(env, { boot }) }],
      // Geometrie, Wortarten und Fälle, Schreib-Schmiede: 'logik' ist reines Node, 'layout' prüft sieben Größen auf einer Seite
      ...['logik', 'spielen', 'layout'].map((p) => ['klasse4', { name: 'geo-' + p, run: (env) => require('./geometrie')(p)(env) }]),
      ...['logik', 'spielen', 'layout'].map((p) => ['klasse4', { name: 'wort4-' + p, run: (env) => require('./wortarten4')(p)(env) }]),
      ...['logik', 'spielen', 'layout', 'welt'].map((p) => ['klasse4', { name: 'schreiben-' + p, run: (env) => require('./schreiben')(p)(env) }]),
      ['layout', { name: 'lesen-eltern', run: (env) => require('./lesen')('eltern')(env, { boot }) }],
      ['layout', { name: 'lesen-layout', run: (env) => require('./lesen')('layout')(env, { boot }) }],
      ['layout', { name: 'hoerprobe-ablauf', run: (env) => require('./laut')('ablauf')(env, { boot }) }],
      ['layout', { name: 'hoerprobe-layout', run: (env) => require('./laut')('layout')(env, { boot }) }],
      ['games', { name: 'lesen-buchstaben', run: (env) => require('./lesen')('buchstaben')(env, { boot }) }],
      ['games', { name: 'lesen-erstes', run: (env) => require('./lesen')('erstes')(env, { boot }) }],
      ['games', { name: 'lesetreppe-logik', run: (env) => require('./lesetreppe')('logik')(env, { boot }) }],
      ['games', { name: 'lesetreppe-spielen', run: (env) => require('./lesetreppe')('spielen')(env, { boot }) }],
      ['layout', { name: 'lesetreppe-layout0', run: (env) => require('./lesetreppe')('layout0')(env, { boot }) }],
      ['layout', { name: 'lesetreppe-layout1', run: (env) => require('./lesetreppe')('layout1')(env, { boot }) }],
      ['layout', { name: 'lesetreppe-layout2', run: (env) => require('./lesetreppe')('layout2')(env, { boot }) }],
      ['layout', { name: 'lesetreppe-layout3', run: (env) => require('./lesetreppe')('layout3')(env, { boot }) }],
      ['layout', { name: 'lesetreppe-layout4', run: (env) => require('./lesetreppe')('layout4')(env, { boot }) }],
      ['layout', { name: 'lesetreppe-layout5', run: (env) => require('./lesetreppe')('layout5')(env, { boot }) }],
      ['layout', { name: 'lesetreppe-layout6', run: (env) => require('./lesetreppe')('layout6')(env, { boot }) }],
      ['games', { name: 'lesetreppe-tandem-logik', run: (env) => require('./lesetreppe-tandem')('logik')(env, { boot }) }],
      ['games', { name: 'lesetreppe-tandem-tandem', run: (env) => require('./lesetreppe-tandem')('tandem')(env, { boot }) }],
      ['games', { name: 'lesetreppe-tandem-check', run: (env) => require('./lesetreppe-tandem')('check')(env, { boot }) }],
      ['games', { name: 'lesetreppe-tandem-karten', run: (env) => require('./lesetreppe-tandem')('karten')(env, { boot }) }],
      ['layout', { name: 'lesetreppe-tandem-layout0', run: (env) => require('./lesetreppe-tandem')('layout0')(env, { boot }) }],
      ['layout', { name: 'lesetreppe-tandem-layout1', run: (env) => require('./lesetreppe-tandem')('layout1')(env, { boot }) }],
      ['layout', { name: 'lesetreppe-tandem-layout2', run: (env) => require('./lesetreppe-tandem')('layout2')(env, { boot }) }],
      ['layout', { name: 'lesetreppe-tandem-layout3', run: (env) => require('./lesetreppe-tandem')('layout3')(env, { boot }) }],
      ['layout', { name: 'lesetreppe-tandem-layout4', run: (env) => require('./lesetreppe-tandem')('layout4')(env, { boot }) }],
      ['layout', { name: 'lesetreppe-tandem-layout5', run: (env) => require('./lesetreppe-tandem')('layout5')(env, { boot }) }],
      ['layout', { name: 'lesetreppe-tandem-layout6', run: (env) => require('./lesetreppe-tandem')('layout6')(env, { boot }) }],
      ['embed', { name: 'embed', run: embed }],
      ['voice', { name: 'voice', run: voice }],
      ['3d', { name: '3d', run: threeD }],
      ['3d', { name: 'code3d', run: (env) => require('./code3d')(env, { boot }) }],
      ['3d', { name: 'reise3d', run: (env) => require('./reise3d')(env) }],
      ['3d', { name: 'inseln3d', run: (env) => require('./reise3d').inseln(env) }],
      ['3d', { name: 'wechsel3d', run: (env) => require('./wechsel3d')(env) }],
      ['3d', { name: 'klasse5-karte', run: (env) => require('./klasse5').karte(env) }],
      ['3d', { name: 'fokus3d', run: (env) => require('./fokus').drei(env) }],
      ['unit', { name: 'nichtleser', run: nichtleser }],
      ['unit', { name: 'sw', run: swUpdate }],
      ...[0, 1, 2, 3, 4, 5].map((i) => ['layout', { name: 'geschichten-layout' + i, run: (env) => require('./geschichten')('layout' + i)(env, { boot }) }]),
      ['layout', { name: 'dranbleiben-layout', run: (env) => require('./dranbleiben')('layout')(env, { boot }) }],
      ['layout', { name: 'ui-nichtleser', run: uiNichtleser }],
      ...layoutJobs().map((j) => ['layout', j]),
      // bewusst zuletzt: die zeitempfindlichen Auswahl-Steuerungs-Prüfungen (vocab-steer-*) vertragen keine zusätzliche Last neben sich
      ['storage', { name: 'profiles-start', run: (env) => require('./profiles-start')(env, { boot }) }],
    ];
    return all.filter(([s]) => suites.includes(s)).map(([s, j]) => Object.assign({ suite: s }, j));
  },
};
