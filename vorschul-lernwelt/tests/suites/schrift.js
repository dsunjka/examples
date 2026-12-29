/* ==========================================================================
   Nur Großbuchstaben in Vorschule und Klasse 1 (js/core/schrift.js, css/schrift.css).
   Jobs (in checks.js eingetragen, Suite schrift):
     schrift-seiten     Start, Weltkarte, jede Insel, Reisekarten, Album, Forscherbuch, Pausen, „Wer spielt?“, neues Kind;
                        dazu die Gegenprobe Klasse 4 (dort bleibt alles normal geschrieben)
     schrift-spiele0..7 jedes Spiel dieser Lernstufen, jede Stufe einmal durchgespielt
   Geprüft wird nach jedem Schritt: kein sichtbarer Text erscheint mit Kleinbuchstaben (wirksames text-transform),
   nichts Gezeichnetes (Canvas), keine Emojis, die Kleinbuchstaben zeigen, keine Aufgabe, die erst durch das
   Großschreiben doppeldeutig wird (zwei Antworten „A“/„a“, einzelner Kleinbuchstabe als Aufgabe).
   Der Elternbereich (.parents, Dialoge .erwachsene) ist ausgenommen.
     schrift-aufgaben   die umgebauten Aufgaben: „Wort zu viel“ eindeutig, Buchstaben ohne Vorlage, Kino-Antworten
                        gleich groß, „Wer spielt?“ bei einem älteren Geschwister, Sprechblase auf schmalen Handys
   Aufruf: node tests/smoke.js --suite=schrift
   ========================================================================== */
const { res, kid, entry, registry, open, reload } = require('./profiles-lib');

const STAGES = ['vorschule', 'klasse1'];
const VIEW = { width: 390, height: 844 };

/** Läuft vor der App: merkt sich alles, was auf ein Canvas geschrieben wird (nach js/core/schrift.js, also so wie gezeichnet). */
const canvasSpy = () => {
  window.__canvas = [];
  const P = CanvasRenderingContext2D.prototype;
  ['fillText', 'strokeText'].forEach((m) => {
    const o = P[m];
    P[m] = function (t, ...rest) { window.__canvas.push(String(t)); return o.call(this, t, ...rest); };
  });
};

/** Läuft im Browser: Verstöße in der aktuellen Ansicht. */
const pruefen = () => {
  const out = [];
  const KLEIN = /[a-zäöüß]/;
  const EMOJI = /[\u{1F524}\u{1F521}]/u; // 🔤 🔡
  // Fläche vorhanden, und weder das Element noch ein Vorfahr ist ausgeblendet (display, visibility, opacity 0); <html> selbst ist im Test durchsichtig (tempo.js)
  const durchsichtig = (e) => { for (let x = e; x && x !== document.documentElement; x = x.parentElement) if (+getComputedStyle(x).opacity === 0) return true; return false; };
  const sichtbar = (e) => {
    const r = e.getBoundingClientRect();
    return r.width >= 0.5 && r.height >= 0.5 && e.checkVisibility({ checkVisibilityCSS: true }) && !durchsichtig(e);
  };
  const eltern = (e) => !!e.closest('.parents, .erwachsene');
  const zeigt = (text, cs) => (cs.textTransform === 'uppercase' ? text.toLocaleUpperCase('de-DE') : text);
  const wo = (e) => e.tagName.toLowerCase() + '.' + String(e.getAttribute('class') || '').split(' ').join('.');
  const schrift = (e, cs) => { if (/cursive|script|schreib|handwrit/i.test(cs.fontFamily)) out.push(`${wo(e)}: Schreibschrift ${cs.fontFamily}`); };
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const n = walker.currentNode, e = n.parentElement, t = n.nodeValue.trim();
    if (!t || !e || e.closest('script, style, noscript, template, title') || eltern(e)) continue;
    const cs = getComputedStyle(e);
    schrift(e, cs);
    if (!KLEIN.test(t) && !EMOJI.test(t)) continue; // ohne Kleinbuchstaben im Text kann auch keiner erscheinen
    if (!sichtbar(e)) continue;
    const gezeigt = zeigt(t, cs);
    if (KLEIN.test(gezeigt) || EMOJI.test(t)) out.push(`${wo(e)}: „${t.slice(0, 40)}“`);
  }
  document.body.querySelectorAll('input, textarea').forEach((e) => {
    if (eltern(e)) return;
    const cs = getComputedStyle(e), ph = getComputedStyle(e, '::placeholder');
    schrift(e, cs);
    if (sichtbar(e) && ((e.value && KLEIN.test(zeigt(e.value, cs))) || (!e.value && e.placeholder && KLEIN.test(zeigt(e.placeholder, ph))))) out.push(`${wo(e)}: Eingabefeld „${e.value || e.placeholder}“`);
  });
  /* Text aus dem Stylesheet (::before, ::after): Er kann nur aus Regeln mit content kommen. Diese Regeln werden einmal gesammelt, danach
     genügen die Elemente, auf die sie passen (statt bei jedem Blick alle Elemente nach zwei Pseudo-Elementen zu fragen). */
  if (!window.__pseudo) {
    window.__pseudo = [];
    const sammle = (regeln) => { for (const r of regeln) {
      if (r.selectorText && r.style && /[a-zäöüß]/i.test((r.style.content || '').replace(/^(none|normal|initial|inherit|unset)$/, ''))) {
        for (const teil of r.selectorText.split(/,(?![^(]*\))/)) { const m = /^(.*?)::?(before|after)$/.exec(teil.trim()); if (m) window.__pseudo.push([m[1].trim() || '*', '::' + m[2]]); }
      }
      if (r.cssRules) sammle(r.cssRules);
    } };
    for (const blatt of document.styleSheets) sammle(blatt.cssRules);
  }
  const gesehen = new Set();
  window.__pseudo.forEach(([wahl, p]) => document.body.querySelectorAll(/[\s>+~]$/.test(wahl) ? wahl + '*' : wahl).forEach((e) => {
    if (eltern(e)) return;
    const cs = getComputedStyle(e, p), c = cs.content;
    if (!c || c === 'none' || c === 'normal' || c[0] !== '"') return;
    const m = `${wo(e)}${p}: ${c}`;
    if (!gesehen.has(m) && KLEIN.test(zeigt(c.slice(1, -1), cs)) && sichtbar(e)) { gesehen.add(m); out.push(m); }
  }));
  // Aufgaben, die erst durch das Großschreiben doppeldeutig oder sinnlos werden
  const stage = document.querySelector('.stage');
  if (stage) {
    const wahl = [...stage.querySelectorAll('button')].filter((b) => sichtbar(b) && !b.disabled && getComputedStyle(b).pointerEvents !== 'none');
    wahl.forEach((b, i) => {
      const raw = b.textContent.trim();
      if (!raw) return;
      if (/^[a-zäöü]$/.test(raw)) out.push(`${wo(b)}: einzelner Kleinbuchstabe „${raw}“ als Antwort`);
      const zwilling = wahl.slice(i + 1).find((c) => c.parentElement === b.parentElement && c.textContent.trim() !== raw && c.textContent.trim().toLocaleUpperCase('de-DE') === raw.toLocaleUpperCase('de-DE'));
      if (zwilling) out.push(`zwei Antworten sehen gleich aus: „${raw}“ / „${zwilling.textContent.trim()}“`);
    });
  }
  const canvas = (window.__canvas || []).filter((t) => KLEIN.test(t));
  if (canvas.length) out.push('Canvas: ' + canvas.slice(0, 3).join(' | '));
  window.__canvas = [];
  return out;
};

async function seite(env, stage, errors) {
  const settings = { stage, unlockAll: true };
  const page = await open(env, { picked: true, viewport: VIEW, local: { profile: kid(60, { name: 'Mia', settings }) } });
  page.on('pageerror', (e) => errors.push(String(e.message || e)));
  await page.addInitScript(canvasSpy);
  await reload(page);
  return page;
}

/* ------------------------------------------------------------ Seiten */
const seiten = async (env) => {
  const out = [];
  for (const stage of STAGES) {
    const errors = [];
    const page = await seite(env, stage, errors);
    const bad = [];
    const besucht = [];
    const schau = async (name, fn, arg) => {
      await page.evaluate(() => { document.querySelectorAll('.overlay').forEach((o) => o.remove()); LT.app.screen = null; });
      if (fn) await page.evaluate(fn, arg);
      await page.waitForTimeout(150);
      await page.evaluate(() => window.__ruhe()); // vorher ist der Bildschirm womöglich noch durchsichtig, und die Prüfung sähe nichts
      besucht.push(name);
      (await page.evaluate(pruefen)).forEach((v) => bad.push(`${name}: ${v}`));
    };
    const info = await page.evaluate(() => ({
      stage: LT.progress.settings().stage,
      areas: LT.areas.filter((a) => LT.areaShown(a.id)).map((a) => a.id),
      journeys: Object.values(LT.reise.journeys).map((j) => j.id),
    }));
    await schau('Start', () => LT.app.showSplash());
    await schau('Weltkarte', () => LT.app.showHome());
    for (const id of info.areas) await schau('Insel ' + id, (a) => LT.app.showArea(a), id);
    await schau('Reise', () => LT.reise.show({}));
    for (const j of info.journeys) await schau('Reise ' + j, (jid) => LT.reise.show({ journey: jid }), j);
    await schau('Album', () => LT.app.showAlbum());
    await schau('Forscherbuch', () => LT.app.openBook(() => LT.app.showHome()));
    await schau('Bewegungspause', () => { LT.app.showHome(); LT.app.showPause(() => {}); });
    await schau('Mehr Zeit', () => LT.app.showMoreTime({}));
    await schau('Für heute genug', () => LT.app.showLimit());
    await schau('Wer spielt?', () => LT.profilesUI.showWho(() => {}, { waited: true }));
    await schau('Neues Kind', () => LT.profilesUI.showForm(() => {}, {}));
    out.push(res(`Schrift ${stage}: Start, Karte, Inseln, Reise, Album, Buch, Pausen und Kinder-Auswahl ohne einen Kleinbuchstaben`,
      info.stage === stage && info.areas.length >= 6 && !bad.length, bad.slice(0, 6).join(' || ') || `${info.stage}, ${info.areas.join()}`));
    // Gegenkontrolle: die Prüfung würde einen Verstoß auch finden
    const findet = await page.evaluate(async () => { LT.app.screen = null; LT.app.showHome(); await window.__ruhe(); document.body.classList.remove('schrift-gross'); return true; }) && (await page.evaluate(pruefen)).length > 0;
    await page.evaluate(() => document.body.classList.add('schrift-gross'));
    out.push(res(`Schrift ${stage}: Gegenkontrolle – ohne die Regel meldet die Prüfung Kleinbuchstaben`, findet, 'nichts gefunden'));
    // Gezeichnetes: Das Stylesheet erreicht es nicht, und auf diesen Seiten kommt kaum welches vor (die 3D-Welt prüft inseln3d-wechsel)
    const gemalt = await page.evaluate(() => { window.__canvas = []; const c = document.createElement('canvas').getContext('2d'); c.fillText('Straße', 0, 0); c.strokeText('Äpfel', 0, 0); return [window.__canvas.join(), c.measureText('Haus').width === c.measureText('HAUS').width]; });
    out.push(res(`Schrift ${stage}: auf ein Canvas Geschriebenes erscheint in Großbuchstaben`, gemalt[0] === 'STRASSE,ÄPFEL' && gemalt[1], JSON.stringify(gemalt)));
    // Elternbereich bleibt normal geschrieben
    await page.evaluate(() => { LT.app.screen = null; LT.app.showParents('overview'); });
    const tt = await page.evaluate(() => { const p = document.querySelector('.parents'); return p ? [...new Set([p, ...p.querySelectorAll('p, h2, h3, button, span')].map((e) => getComputedStyle(e).textTransform))] : null; });
    out.push(res(`Schrift ${stage}: der Elternbereich bleibt normal geschrieben`, !!tt && tt.indexOf('uppercase') < 0, JSON.stringify(tt)));
    out.push(res(`Schrift ${stage}: keine Seitenfehler`, !errors.length, errors.slice(0, 2).join(' | ')));
    await page.context().close();
  }
  // Klasse 4: alles wie bisher
  const errors = [];
  const page = await seite(env, 'klasse4', errors);
  await page.evaluate(() => { LT.app.screen = null; LT.app.showHome(); });
  await page.waitForTimeout(150);
  const k4 = await page.evaluate(() => {
    const c = document.createElement('canvas').getContext('2d');
    window.__canvas = [];
    c.fillText('Haus', 0, 0);
    return { gross: document.body.classList.contains('schrift-gross'), tt: getComputedStyle(document.querySelector('#app h1, #app .title, #app button')).textTransform, canvas: window.__canvas.join() };
  });
  out.push(res('Schrift klasse4: keine Großbuchstaben-Vorgabe, Canvas-Texte unverändert', !k4.gross && k4.tt !== 'uppercase' && k4.canvas === 'Haus' && !errors.length, JSON.stringify([k4, errors.slice(0, 2)])));
  await page.context().close();
  return out;
};

/* ------------------------------------------------------------ Spiele */
const SPIEL_TEILE = 8; // Jobs schrift-spiele0 … (checks.js)
const spiele = (teil, teile) => async (env) => {
  const out = [];
  for (const stage of STAGES) {
    const errors = [];
    const page = await seite(env, stage, errors);
    const liste = await page.evaluate(() => LT.gameOrder.filter((id) => LT.gameShown(LT.games[id])).map((id) => ({ id, levels: LT.games[id].levels })));
    const bad = [];
    let n = 0;
    for (const g of liste.filter((_, i) => i % teile === teil)) {
      for (let level = 1; level <= g.levels; level++) {
        n++;
        const v = await page.evaluate(async ([id, lv, quelle]) => {
          const check = new Function('return (' + quelle + ')')();
          const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
          document.querySelectorAll('.overlay').forEach((o) => o.remove());
          window.__canvas = [];
          const found = new Set();
          if (!LT.test.start(id, lv)) return ['start() fehlgeschlagen'];
          /* Geprüft wird jeder Zustand der Seite, aber nur einmal: nach jeder Änderung am Dokument (Knoten, Texte, Attribute) und nach jedem
             Ende einer Animation oder Blende (vorher ist manches noch durchsichtig). Ohne Änderung zeigt die Seite dasselbe wie beim letzten Blick. */
          let neu = true, blicke = 0;
          const merke = () => { neu = true; };
          const mo = new MutationObserver(merke);
          mo.observe(document.documentElement, { subtree: true, childList: true, characterData: true, attributes: true });
          const ENDE = ['animationend', 'animationcancel', 'transitionend', 'transitioncancel', 'input'];
          ENDE.forEach((t) => document.addEventListener(t, merke, true));
          const schau = () => { if (!neu && !window.__canvas.length) return; neu = false; blicke++; check().forEach((x) => found.add(x)); };
          const t0 = performance.now();
          let idle = 0;
          while (performance.now() - t0 < 20000) {
            await sleep(30);
            schau();
            const st = LT.test.state();
            if (st.ended) break;
            const c = document.querySelector('[data-test-correct]');
            if (st.hasMark && c) {
              const o = { bubbles: true, cancelable: true, composed: true };
              ['pointerdown', 'pointerup'].forEach((t) => c.dispatchEvent(new PointerEvent(t, o)));
              c.dispatchEvent(new MouseEvent('click', o));
              idle = 0;
            } else if (st.hasSolver) { LT.test.solve(); idle = 0; }
            else if (++idle > 300) { found.add('Spiel hängt'); break; }
          }
          mo.disconnect(); ENDE.forEach((t) => document.removeEventListener(t, merke, true));
          window.__blicke = [blicke, performance.now() - t0];
          LT.engine.stop();
          return [...found];
        }, [g.id, level, pruefen.toString()]);
        // Ausnahme: die Silbenkönig-Frage im Silben-Film („m / a / t“) ist auch groß (M, A, T) eindeutig
        v.filter((x) => !(g.id === 'film-silben' && /einzelner Kleinbuchstabe „[mat]“/.test(x))).slice(0, 3).forEach((x) => bad.push(`${g.id} ${level}: ${x}`));
      }
    }
    out.push(res(`Schrift ${stage}: Spiele (Teil ${teil + 1}/${teile}, ${n} Stufen) ohne Kleinbuchstaben und ohne neue Doppeldeutigkeit`, n > 10 && !bad.length, bad.slice(0, 10).join(' || ') || String(n)));
    out.push(res(`Schrift ${stage}: Spiele (Teil ${teil + 1}/${teile}) ohne Seitenfehler`, !errors.length, errors.slice(0, 2).join(' | ')));
    await page.context().close();
  }
  return out;
};

/* ------------------------------------------------------------ Umgebaute Aufgaben */
const aufgaben = async (env) => {
  const out = [];
  const errors = [];
  const page = await seite(env, 'klasse1', errors);
  const tippe = () => page.evaluate(() => {
    const c = document.querySelector('[data-test-correct]');
    if (!c) return;
    const o = { bubbles: true, cancelable: true, composed: true };
    ['pointerdown', 'pointerup'].forEach((t) => c.dispatchEvent(new PointerEvent(t, o)));
    c.dispatchEvent(new MouseEvent('click', o));
  });
  const starte = async (id, level, warte) => {
    await page.evaluate(([i, l]) => { document.querySelectorAll('.overlay').forEach((o) => o.remove()); LT.engine.stop(); LT.test.start(i, l); }, [id, level]);
    await page.waitForFunction((sel) => LT.test.state().hasMark && document.querySelector(sel), warte, { timeout: 8000 });
  };

  /* Satzbaumeister Stufe 5: Das falsche Wort steht nie neben einem Namenwort oder Namen (sonst wäre auch „ohne das
     andere“ ein richtiger Satz), und als richtig gilt genau dieses Wort. */
  const NOMEN = ['Ben', 'Mia', 'Flo', 'Oma', 'Lea', 'Mama', 'Papa', 'Garten', 'Fisch', 'Teich', 'Apfel', 'Mütze', 'Pferd', 'Turm', 'Kinder', 'Schule', 'Milch', 'Igel', 'Laub', 'Ente', 'See', 'Buch', 'Maus', 'Käse', 'Katze', 'Sofa', 'Hase', 'Möhre', 'Zoo', 'Ball', 'Tür', 'Erdbeeren', 'Auto', 'Honig', 'Bär', 'Mond', 'Baum', 'Schuh'];
  const zuViel = [];
  const falsch = [];
  for (let i = 0; i < 60 && zuViel.length < 12; i++) {
    await starte('satzbaumeister', 5, '.sat-ftile');
    const a = await page.evaluate(() => {
      const t = [...document.querySelectorAll('.sat-ftile')];
      return { woerter: t.slice(0, -1).map((x) => x.textContent.trim()), richtig: t.findIndex((x) => x.hasAttribute('data-test-correct')) };
    });
    if (a.richtig >= a.woerter.length) continue; // Satzzeichen-Fehler
    const w = a.woerter[a.richtig];
    zuViel.push(a.woerter.join(' '));
    const nachbarn = [a.woerter[a.richtig - 1], a.woerter[a.richtig + 1]].filter((x) => x && NOMEN.includes(x));
    if (!['Mond', 'Baum', 'Schuh'].includes(w) || nachbarn.length) falsch.push(`${a.woerter.join(' ')} → ${w}`);
  }
  out.push(res('Satzbaumeister 5 (nur Großbuchstaben): „ein Wort zu viel“ ist eindeutig (falsches Wort nie neben Namenwort oder Namen)', zuViel.length >= 8 && !falsch.length, falsch.slice(0, 3).join(' || ') || `${zuViel.length} Aufgaben`));

  /* Buchstaben Stufe 3: keine sichtbare Vorlage (sonst reicht Formen vergleichen), alle Ablenker ähnlich */
  await starte('buchstaben', 3, '.stage .tile');
  const b = await page.evaluate(() => ({
    vorlage: (document.querySelector('.abc-prompt .abc-slot') || {}).textContent,
    gezeigt: document.querySelectorAll('.abc-prompt .abc-slot-letter, .abc-prompt .abc-case-letter').length,
    wahl: document.querySelectorAll('.stage .tile').length,
  }));
  out.push(res('Buchstaben 3 (nur Großbuchstaben): vier Antworten, die gesuchte Form steht nirgends als Vorlage', b.vorlage === '?' && b.gezeigt === 0 && b.wahl === 4, JSON.stringify(b)));

  /* Kino: Der Film zur Groß- und Kleinschreibung (Satz-Zug) ist ausgeblendet */
  const k = await page.evaluate(() => ({
    spiel: !!LT.games['film-satz-zug'],
    karten: LT.kino.list().map((f) => f.id),
    station: JSON.stringify(LT.reise.test.raw()).includes('satz-zug'),
  }));
  out.push(res('Kino: Satz-Zug ist weder Kinokarte noch Reise-Station, die anderen elf Filme bleiben', !k.spiel && !k.station && k.karten.length === 11 && !k.karten.includes('satz-zug'), JSON.stringify(k)));

  /* Schmale Handys: Die Blase verdeckt von den Knöpfen höchstens den Rand */
  const verdeckt = [];
  for (const [w, h] of [[375, 667], [320, 568]]) {
    await page.setViewportSize({ width: w, height: h });
    for (const [id, lv] of [['toene-merken', 1], ['was-fehlt', 5], ['w-helfer', 3], ['blitzwoerter', 3], ['schwimmen-sinken', 3], ['film-ueber-die-zehn', 1]]) {
      await starte(id, lv, '.stage button');
      await page.waitForTimeout(700);
      const v = await page.evaluate(() => {
        const bl = document.querySelector('.bubble');
        if (!bl.classList.contains('show') || getComputedStyle(bl).display === 'none') return 0;
        const R = bl.getBoundingClientRect();
        return Math.max(0, ...[...document.querySelectorAll('.stage button')].map((e) => {
          const r = e.getBoundingClientRect();
          if (r.width < 2 || r.top >= innerHeight) return 0;
          return Math.max(0, Math.min(R.right, r.right) - Math.max(R.left, r.left)) * Math.max(0, Math.min(R.bottom, r.bottom) - Math.max(R.top, r.top)) / (r.width * r.height);
        }));
      });
      if (v > 0.3) verdeckt.push(`${w}×${h} ${id} ${lv}: ${Math.round(v * 100)} %`);
    }
  }
  out.push(res('Sprechblase in Großbuchstaben auf 375×667 und 320×568: kein Antwortknopf zu mehr als 30 % verdeckt', !verdeckt.length, verdeckt.join(' || ')));
  out.push(res('Schrift Aufgaben: keine Seitenfehler', !errors.length, errors.slice(0, 2).join(' | ')));
  await page.context().close();

  /* „Wer spielt?“, während das ältere Geschwister aktiv ist: auch Flos Sprechblase steht groß */
  const wer = await open(env, { picked: true, viewport: VIEW, local: {
    profile: kid(60, { name: 'Ben', settings: { stage: 'klasse4', showText: true } }),
    'p:pk1:profile': kid(10, { name: 'Mia', settings: { stage: 'vorschule' } }),
    profiles: registry([entry('p1', 'Ben', '🦊', 0), entry('pk1', 'Mia', '🐰', 10)]),
  } });
  await wer.evaluate(() => { LT.app.screen = null; LT.profilesUI.showWho(() => {}, { waited: true }); });
  await wer.waitForSelector('.bubble.show', { timeout: 5000 }).catch(() => {});
  const g = await wer.evaluate(() => ({ stage: LT.progress.settings().stage, text: document.querySelector('.bubble').textContent, tt: getComputedStyle(document.querySelector('.bubble')).textTransform }));
  const verstoesse = await wer.evaluate(pruefen);
  await wer.evaluate(() => { LT.app.screen = null; LT.app.showHome(); });
  const danach = await wer.evaluate(() => getComputedStyle(document.querySelector('.bubble')).textTransform);
  out.push(res('„Wer spielt?“ mit Kindern in Klasse 4 und Vorschule: alles groß, auch die Sprechblase; danach für das ältere Kind wieder normal',
    g.stage === 'klasse4' && !!g.text && g.tt === 'uppercase' && !verstoesse.length && danach === 'none', JSON.stringify([g, verstoesse.slice(0, 3), danach])));
  await wer.context().close();
  return out;
};

module.exports = (part) => (part === 'seiten' ? seiten : part === 'aufgaben' ? aufgaben : spiele(Number(part.replace('spiele', '')), SPIEL_TEILE));
