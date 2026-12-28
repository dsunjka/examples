/* ==========================================================================
   Ruhige Übung „Geschichten“ (js/games/denken2/geschichten.js, docs/konzentration/KONZEPT.md 3.2)
   Aufruf:  node tests/smoke.js --suite=unit,layout --job=geschichten-logik,geschichten-erzaehler,geschichten-spielen,geschichten-layout

   - logik:      Hörstoff, Belegstellen (hoer) der Forscherfragen, alles ganz aufgenommen, Fragen aller Stufen eindeutig, Auswahl (Neues zuerst), levelCap,
                 Dauer aus den echten Clip-Längen (Stufe 1 mindestens 3, höchste Stufe höchstens 9 Minuten, def.dauer passt)
   - erzaehler:  Ausblenden, Flo und 🔊, unterbrochen, Ton steht (▶️), Verlassen, fehlende Aufnahme → andere Geschichte, gar kein Ton → zwei andere Spiele
   - spielen:    jede Stufe zu Ende, Fragen erst nach dem Hören, Hilfe nach Fehlern, Lesemodus „nur auf Tipp“, Zwischenstand, Kinderwechsel
   - layout:     einmal gespielt, jede Aufgabenart jeder Stufe in sechs Größen gemessen (tests/lib/groessen.js): nichts ragt heraus, Ziele mindestens 44 px, nicht unter Flo. Bilder: GESCHICHTEN_SHOTS=<Ordner>
   ========================================================================== */
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '..', '..');
const H = require('../lib/station-hilfe');
const res = (name, ok, reason = '') => ({ name: 'Geschichten: ' + name, ok: !!ok, reason: ok ? '' : (typeof reason === 'string' ? reason : JSON.stringify(reason) || '').slice(0, 500) });
const VIEWS = [['320×568', 320, 568], ['375×667', 375, 667], ['390×664', 390, 664], ['667×320', 667, 320], ['768×1024', 768, 1024], ['1024×768', 1024, 768]];

/* ---------- Länge der Aufnahmen (MP3-Rahmen zählen) ---------- */
function clipLaengen() {
  const { V } = require(path.join(ROOT, 'tools', 'voice-check')).loadVoice();
  const pakete = {};
  const paket = (n) => {
    if (!pakete[n]) { pakete[n] = {}; for (const x of fs.readFileSync(path.join(ROOT, 'js/voice', n + '.js'), 'utf8').matchAll(/"([0-9a-z]+)":"([A-Za-z0-9+/=]+)"/g)) pakete[n][x[1]] = x[2]; }
    return pakete[n];
  };
  const BR = { 1: [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320], 2: [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160] };
  const HZ = { 3: [44100, 48000, 32000], 2: [22050, 24000, 16000], 0: [11025, 12000, 8000] };
  const mp3 = (b) => {
    let i = b.slice(0, 3).toString() === 'ID3' ? 10 + ((b[6] << 21) | (b[7] << 14) | (b[8] << 7) | b[9]) : 0, s = 0;
    while (i + 4 <= b.length) {
      const v = (b[i + 1] >> 3) & 3, br = b[i + 2] >> 4, sr = (b[i + 2] >> 2) & 3;
      if (b[i] !== 255 || (b[i + 1] & 0xe0) !== 0xe0 || sr === 3 || br === 15 || !br) { i++; continue; }
      const hz = HZ[v][sr], spf = v === 3 ? 1152 : 576;
      s += spf / hz;
      i += Math.floor((spf / 8) * BR[v === 3 ? 1 : 2][br] * 1000 / hz) + ((b[i + 2] >> 1) & 1);
    }
    return s;
  };
  const merk = {};
  return (t) => (merk[t] = merk[t] || V.split(t).filter((s) => /[\wÄÖÜäöüß]/.test(s)).reduce((a, s) => { const h = V.hash(V.key(s)); return a + mp3(Buffer.from(paket(V.map[h])[h], 'base64')); }, 0));
}

/** Rundenlänge in Sekunden. kind: hoert (Fragen ganz anhören statt sofort zu tippen), denkt (s je Entscheidung), irrt (Anteil Fehler, danach Szene noch einmal) */
function rundenzeit(plan, T, dauer, { hoert, denkt, irrt }) {
  const sag = (l) => l.reduce((a, t) => a + dauer(t) + 0.4, 0);
  let s = 0;
  plan.forEach((b) => {
    s += sag([T.los]);
    b.szenen.forEach((sz, i) => { if (i) s += dauer(T.weiter) + denkt / 2; s += sag(sz); });
    b.fragen.forEach((f) => {
      s += sag(hoert ? f.texte : f.texte.slice(0, f.ab + 1)) + f.n * denkt + f.n * irrt * (sag([T.nochmal, f.szene]) + denkt) + 0.8;
    });
  });
  return s;
}

async function logik(env, { boot }) {
  const out = [];
  const page = await boot(env);
  const r = await page.evaluate(async () => {
    const LT = window.LT, G = LT.geschichten, V = LT.voice, P = LT.progress, U = LT.util, def = LT.games.geschichten, out = [];
    const add = (name, ok, reason) => out.push({ name, ok: !!ok, reason: ok ? '' : typeof reason === 'string' ? reason : JSON.stringify(reason) });
    const ganz = (t) => V.split(t).every((s) => !/[\wÄÖÜäöüß]/.test(s) || V.map[V.hash(V.key(s))]);
    const alle = G.alle(), A = alle.filter((g) => g.art === 'A'), S = alle.filter((g) => g.art === 'S');

    /* ---------- Hörstoff ---------- */
    add('15 Bildgeschichten mit mindestens drei Bildern und 12 Sachgeschichten', A.length === 15 && S.length === LT.wissen.units.length && S.length === 12 && A.every((g) => g.szenen.length >= 3), [A.length, S.length]);
    const texte = def.speechTexts();
    add(`alle ${texte.length} Sätze ganz aufgenommen`, texte.every(ganz), texte.filter((t) => !ganz(t)).slice(0, 5).join(' | '));
    const pflicht = new Set(await (await fetch('tests/voice-required.json')).json());
    add('alle Sätze stehen in tests/voice-required.json', texte.every((t) => pflicht.has(t)), texte.filter((t) => !pflicht.has(t)).slice(0, 5).join(' | '));
    const beleg = S.flatMap((g) => g.fragen.filter((f) => !g.szenen[f.szene] || !g.szenen[f.szene].t.includes(f.stelle) || !f.antworten[f.richtig]).map((f) => g.id + ': ' + f.q));
    add('jede Forscherfrage ist wörtlich in ihrer Szene beantwortet (hoer)', !beleg.length && S.every((g) => g.fragen.length >= 5), beleg.join(' | ') || S.map((g) => g.fragen.length));
    add('Wissensreisen selbst unverändert spielbar: Markierung stört ihre Fragen nicht', LT.wissen.units.every((u) => u.quiz.length >= 5 && u.quiz.every((q) => q.answers[q.correct])));
    add('Ordnen nur bei echten Abläufen', S.filter((g) => g.ordnen).map((g) => g.id).sort().join() === 'w-pflanzen,w-schmetterling' && A.every((g) => g.ordnen));
    const steigt = alle.filter((g) => g.ordnen).flatMap((g) => [3, 4, 5, 6].map((n) => [g, n, g.ordnen(n)])).filter(([g, n, l]) => l.length !== Math.min(n, g.szenen.length) || l.some((x, i) => i && x <= l[i - 1]) || new Set(l.map((i) => JSON.stringify(g.szenen[i].bild))).size !== l.length);
    add('Ordnen: passende Zahl verschiedener Bilder in zeitlicher Folge', !steigt.length, steigt.map(([g, n, l]) => [g.id, n, l]));
    add('zusammengesetzte Zeichen bleiben ein Bild', G.zerlege('👩‍🚒').length === 1 && G.zerlege('1️⃣').length === 1 && G.zerlege('🥚🥛').length === 2 && G.zerlege('🐻‍❄️').length === 1);
    add('Denk-Insel und Ansage eingetragen', LT.areaById('denken').games.includes('geschichten') && LT.teaser.geschichten === G.T.los, LT.teaser.geschichten);

    /* ---------- Aufgaben aller Stufen, viele Runden ---------- */
    const schl = (b) => JSON.stringify(b);
    const plaene = {}, schlecht = [];
    const art = {};
    for (let lv = 1; lv < G.STUFEN.length; lv++) {
      const St = G.STUFEN[lv];
      plaene[lv] = [];
      for (let k = 0; k < 40; k++) {
        const benutzt = [];
        plaene[lv].push(St.bloecke.map((b) => {
          const ids = [];
          b.split('').forEach((a) => ids.push(G.kandidaten(a, { ohne: benutzt.concat(ids), felder: ids.map((i) => G.hol(i).feld) })[0].id));
          benutzt.push(...ids);
          const fr = G.fragen(ids, lv, benutzt);
          if (new Set(ids.map((i) => G.hol(i).feld)).size !== ids.length) schlecht.push([lv, 'gleiches Thema', ids]);
          if (new Set(fr.map((f) => schl([f.a, f.g, f.q, f.a === 'ordnen' ? 0 : f.s]))).size !== fr.length) schlecht.push([lv, 'Frage doppelt', ids]);
          if (ids.some((id) => !fr.some((f) => f.g === id))) schlecht.push([lv, 'Geschichte ohne Frage', ids]);
          fr.forEach((f) => {
            const g = G.hol(f.g);
            art[lv + f.a] = 1;
            const bilder = f.a === 'quiz' ? f.b.map((i) => schl(g.fragen[f.q].antworten[i].bild)) : f.a === 'ordnen' ? f.b.map((i) => schl(g.szenen[i].bild)) : f.b.map(([id, i]) => schl(G.hol(id).szenen[i].bild));
            if (new Set(bilder).size !== bilder.length) schlecht.push([lv, f.a, 'gleiche Bilder', f.g]);
            if (f.a === 'ordnen' && (f.b.join() === f.f.join() || !g.ordnen)) schlecht.push([lv, 'Ordnen liegt schon richtig', f.g]);
            if (['satz', 'vorkam', 'danach'].includes(f.a) && f.b.filter(([id, i]) => id === f.g && i === f.s).length !== 1) schlecht.push([lv, f.a, 'nicht genau ein richtiges Bild']);
            if (f.a === 'satz' && f.b.length !== St.bilder) schlecht.push([lv, 'satz', f.b.length]);
            if (f.a === 'danach' && (f.b.length < 3 || f.b.some(([, i]) => i === f.v))) schlecht.push([lv, 'danach', f.b]);
            if (f.a === 'vorkam') {
              const da = new Set(ids.flatMap((id) => G.hol(id).szenen.flatMap((s) => s.bild.flatMap((x) => (x.e ? G.zerlege(x.e) : [x.svg])))));
              if (f.b.length < 3 || f.b.some(([id, i]) => id !== f.g && (ids.includes(id) || G.hol(id).szenen[i].bild.some((x) => (x.e ? G.zerlege(x.e) : [x.svg]).some((e) => da.has(e)))))) schlecht.push([lv, 'vorkam: falsches Bild kam vor', f]);
            }
          });
          return { ids, szenen: ids.map((i) => G.hol(i).szenen.map((s) => s.t)), fragen: fr.map((f) => {
            const g = G.hol(f.g), q = f.a === 'quiz' && g.fragen[f.q];
            return { n: f.a === 'ordnen' ? f.f.length - 1 : 1, szene: g.szenen[f.a === 'ordnen' ? f.f[0] : f.s].t, ab: f.a === 'satz' || f.a === 'danach' ? 1 : 0,
              texte: f.a === 'ordnen' ? G.T.ordnen : f.a === 'satz' ? [G.T.satz, g.szenen[f.s].t] : f.a === 'vorkam' ? [G.T.vorkam] : f.a === 'danach' ? [g.szenen[f.v].t, G.T.danach] : [q.q, ...q.antworten.map((a) => a.t)] };
          }) };
        }));
      }
    }
    add('280 Runden: jede Frage eindeutig, falsche Bilder kamen nie vor, keine Themen doppelt', !schlecht.length, schlecht.slice(0, 6));
    // eigene Liste: Bilder, auf denen Menschen zu sehen sind
    const leute = ['👶', '👦', '🧔', '👴', '😋', '🌬️', '🛌', '😢', '👩‍🚒', '👮‍♂️', '👩‍⚕️', '🧒', '👩‍🚀', '🧍', '🏃', '😴'], mitLeuten = [], unklar = [];
    const zeigtLeute = (id, i) => G.hol(id).szenen[i].bild.some((x) => x.e && (G.zerlege(x.e).concat(x.e)).some((e) => leute.includes(e)));
    alle.forEach((g) => { for (let k = 0; k < 40; k++) G.fragen([g.id], 1 + (k % 7)).forEach((f) => {
      if (f.a === 'vorkam' && !['huhn', 'schmetterling', 'blume', 'regen', 'w-schmetterling'].includes(g.id) && (f.b.length < 3 || f.b.some(([id, i]) => id !== g.id && zeigtLeute(id, i)))) mitLeuten.push([g.id, f.b]);
      if (f.a === 'satz' && ['w-helfer', 'w-koerper-innen'].includes(f.g) && f.s === 5) unklar.push(f);
    }); });
    add('„kam vor“: Kommen in der Geschichte Menschen vor, zeigt kein falsches Bild einen Menschen', !mitLeuten.length, mitLeuten.slice(0, 4));
    add('„Bild zum Satz“: zusammenfassende Szenen sind nie die Lösung', !unklar.length, unklar.slice(0, 2));
    { const d2 = LT.games.geschichten, an = V.enabled; const ja = d2.geht(); V.enabled = false; const nein = d2.geht(); V.enabled = an; P.setSetting('speechMode', 'off'); const aus = d2.geht(); P.setSetting('speechMode', 'auto');
      add('geht(): nur mit Ton und Aufnahmestimme', ja && !nein && !aus, [ja, nein, aus]); }
    add('jede Stufe hat Ordnen, Bild zum Satz, „kam vor“ und Fragen', [1, 2, 3, 4, 5, 6, 7].every((lv) => ['ordnen', 'satz', 'vorkam', 'quiz'].every((a) => art[lv + a])), Object.keys(art));
    add('höchstens 7 Stufen, von einer auf drei Geschichten am Stück, Elterntext je Stufe', def.levels === 7 && def.parent.levels.length === 7 && Math.max(...G.STUFEN[1].bloecke.map((b) => b.length)) === 1 && G.STUFEN[7].bloecke.every((b) => b.length === 3));

    /* ---------- Auswahl und Deckel ---------- */
    P.reset();
    add('neues Kind: alles neu', G.neue() === alle.length);
    P.profile.geschichten = {}; S.slice(0, 5).forEach((g, i) => { P.profile.geschichten[g.id] = { t: 1000 - i, n: 1 }; });
    P.profile.games[S[6].id] = { rounds: 2 };
    const k1 = G.kandidaten('S').map((g) => g.id);
    add('Neues zuerst, dann aus der Wissensreise Bekanntes, dann was am längsten her ist', !k1.slice(0, 6).some((id) => P.profile.geschichten[id] || id === S[6].id) && k1[6] === S[6].id && k1.slice(7).join() === [4, 3, 2, 1, 0].map((i) => S[i].id).join() && G.neue() === alle.length - 6, k1);
    add('levelCap: mit allen Aufnahmen 7', G.levelCap() === 7, G.levelCap());
    const map = V.map;
    const ohne = (n) => { V.map = Object.assign({}, map); S.slice(n).forEach((g) => { delete V.map[V.hash(V.key(V.split(g.szenen[0].t)[0]))]; }); return G.levelCap(); };
    const caps = [12, 4, 3, 2, 0].map(ohne);
    V.map = map;
    add('levelCap sinkt mit dem Vorrat (12, 4, 3, 2, 0 Sachgeschichten), mindestens 1', caps.join() === '7,7,6,4,1', caps);
    P.reset();
    return { out, plaene, T: Object.assign({}, G.T), min: G.STUFEN.map((s) => s && s.minuten), dauer: [1, 2, 3, 4, 5, 6, 7].map(def.dauer) };
  });
  r.out.forEach((x) => out.push(res(x.name, x.ok, x.reason)));

  /* ---------- Dauer aus den Clip-Längen ---------- */
  const dauer = clipLaengen();
  const mittel = (l) => l.reduce((a, b) => a + b, 0) / l.length / 60;
  const KINDER = { flott: { hoert: false, denkt: 2, irrt: 0 }, normal: { hoert: true, denkt: 3, irrt: 0.15 }, langsam: { hoert: true, denkt: 5, irrt: 0.3 } };
  const tab = {};
  Object.keys(KINDER).forEach((k) => { tab[k] = Object.keys(r.plaene).map((lv) => r.plaene[lv].map((p) => rundenzeit(p, r.T, dauer, KINDER[k]))); });
  const zeile = Object.keys(tab).map((k) => k + ' ' + tab[k].map((l) => mittel(l).toFixed(1)).join(' ')).join('; ');
  if (process.env.GESCHICHTEN_DAUER) console.log('Minuten je Stufe:', zeile);
  out.push(res('Dauer: Stufe 1 selbst für ein flottes Kind mindestens 3 Minuten', Math.min(...tab.flott[0]) / 60 >= 3, zeile));
  out.push(res('Dauer: höchste Stufe selbst für ein langsames Kind mit vielen Fehlern höchstens 9 Minuten', tab.langsam.every((l) => Math.max(...l) / 60 <= 9), tab.langsam.map((l) => (Math.max(...l) / 60).toFixed(1)).join(' ')));
  out.push(res('Dauer: wächst mit der Stufe und def.dauer stimmt auf eine Minute', tab.normal.every((l, i) => Math.abs(mittel(l) - r.dauer[i]) <= 0.75 && (!i || mittel(l) >= mittel(tab.normal[i - 1]) - 0.35)), zeile + ' / ' + r.dauer.join(' ')));
  return out;
}

/**
 * Läuft im Browser: Hilfen für Erzähler- und Spieltests. Q.sagt = alles Gesprochene; mit Q.hand = true endet jeder Satz erst auf Zuruf:
 * Q.fertig() (ganz gehört), Q.fertig(false) (kein Ton). LT.speech.stop() bricht wie in echt ab.
 */
const HILFE = () => {
  const LT = window.LT, Q = (window.Q = { sagt: [], opts: [], hand: false, offen: null });
  Q.sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  Q.bis = async (f, ms = 4000) => { const t = Date.now(); let v; while (!(v = f()) && Date.now() - t < ms) await Q.sleep(5); return v; };
  LT.speech.say = (t, o) => {
    if (Q.offen) Q.offen(false);
    Q.sagt.push(t); Q.opts.push(o || {});
    if (!Q.hand) return Q.sleep(1).then(() => true);
    return new Promise((r) => { Q.offen = (v) => { Q.offen = null; r(v); }; });
  };
  const stop = LT.speech.stop;
  LT.speech.stop = () => { stop.call(LT.speech); if (Q.offen) Q.offen(false); };
  Q.fertig = async (v = true) => { const n = Q.sagt.length; if (Q.offen) Q.offen(v); await Q.bis(() => Q.sagt.length > n, 300); };
  Q.versteckt = (an) => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => an }); document.dispatchEvent(new Event('visibilitychange')); };
  Q.$ = (s) => document.querySelector('.game-geschichten .stage ' + s);
  Q.ende = () => document.querySelector('[data-test="round-end"]');
  Q.tipp = () => { const c = document.querySelector('.game-geschichten .stage [data-test-correct]'); if (c) c.click(); return !!c; };
  Q.los = async (lv, o) => { LT.engine.stop(); const e = Q.ende(); if (e) e.remove(); Q.sagt = []; Q.opts = []; LT.fokus.zwischenstand.verwerfen('geschichten'); LT.engine.start('geschichten', Object.assign({ level: lv, onExit: () => {} }, o)); await Q.bis(() => LT.engine.current); };
  Q.geschichte = (t) => LT.geschichten.alle().find((g) => g.szenen.some((s) => s.t === t));
};

async function erzaehler(env, { boot }) {
  const page = await boot(env, { viewport: { width: 375, height: 667 } });
  // Rückgabe von LT.speech.say, noch ohne Ersatz: nur das Abspielen der Clips ist nachgestellt
  const say = await page.evaluate(async () => {
    const S = LT.speech, V = LT.voice, alt = [V.play, V.findChunks, LT.config.test], o = { force: true, nurAufnahme: true }, erg = {};
    LT.config.test = false;
    V.play = async (c, an) => { await new Promise((r) => setTimeout(r, 30)); return an(); };
    erg.ganz = await S.say('Hör dir die Geschichte an.', o);
    const p = S.say('Hör dir die Geschichte an.', o); setTimeout(() => S.stop(), 50); erg.stopp = await p;
    const q = S.say('Hör dir die Geschichte an.', o); erg.zweite = await S.say('Hör noch einmal genau hin.', o); erg.erste = await q;
    V.play = async () => false; erg.stumm = await S.say('Hör dir die Geschichte an.', o);
    V.findChunks = async () => null; erg.fehlt = await S.say('Diesen Satz gibt es ganz sicher nicht.', o);
    [V.play, V.findChunks, LT.config.test] = alt;
    erg.test = await S.say('Hör dir die Geschichte an.', o);
    return erg;
  });
  const wahr = res('LT.speech.say: true nur, wenn alles zu hören war (nicht bei Stopp, neuem Satz, ohne Ton, ohne Aufnahme)', say.ganz === true && say.stopp === false && say.erste === false && say.zweite === true && say.stumm === false && say.fehlt === false && say.test === true, say);
  await page.evaluate(HILFE);
  const r = await page.evaluate(async () => {
    const LT = window.LT, Q = window.Q, G = LT.geschichten, V = LT.voice, out = [];
    const add = (name, ok, reason) => out.push({ name, ok: !!ok, reason: ok ? '' : typeof reason === 'string' ? reason : JSON.stringify(reason) });
    const letzter = () => Q.sagt[Q.sagt.length - 1];

    /* ---------- Szene für Szene ---------- */
    Q.hand = true;
    await Q.los(2);
    await Q.bis(() => Q.sagt.length);
    add('Ansage zuerst, dazu das Titelbild', Q.sagt.join() === G.T.los && Q.$('.gs-karte'), Q.sagt);
    await Q.fertig();
    const g = Q.geschichte(letzter());
    add('dann die erste Szene mit ihrem Bild und einem Punkt', g && letzter() === g.szenen[0].t && document.querySelectorAll('.gs-punkte .on').length === 1, Q.sagt);
    add('gesprochen wird erzwungen und nur als Aufnahme', Q.opts.every((o) => o.force && o.nurAufnahme), Q.opts);
    add('beim Hören gibt es nichts anzutippen, das Bild steht', !document.querySelector('.game-geschichten .stage :is(button, [data-test-correct])') && getComputedStyle(Q.$('.gs-bild')).animationName === 'none');
    const bild0 = Q.$('.gs-szene').textContent;

    Q.versteckt(true); await Q.sleep(60);
    const n1 = Q.sagt.length;
    add('Ausblenden: der Erzähler schweigt', !Q.offen && n1 === 2, Q.sagt);
    Q.versteckt(false); await Q.bis(() => Q.sagt.length > n1);
    add('Zurück: dieselbe Szene von vorn', letzter() === g.szenen[0].t && Q.sagt.length === 3 && Q.$('.gs-szene').textContent === bild0, Q.sagt);
    await Q.fertig();
    add('danach die zweite Szene', letzter() === g.szenen[1].t && document.querySelectorAll('.gs-punkte .on').length === 2, Q.sagt);
    LT.ui.onMascotTap(); await Q.bis(() => Q.sagt.length === 5);
    add('Flo antippen: zweite Szene noch einmal, nicht die Ansage', letzter() === g.szenen[1].t && Q.sagt.length === 5, Q.sagt);
    document.querySelector('.topbar .replay').click(); await Q.bis(() => Q.sagt.length === 6);
    add('🔊 oben: ebenso', letzter() === g.szenen[1].t && Q.sagt.length === 6, Q.sagt);
    // Zurück mitten im Ausblenden und Antippen zugleich: es läuft nur ein Erzähler
    Q.versteckt(true); LT.ui.onMascotTap(); Q.versteckt(false); await Q.sleep(60);
    add('Ausblenden und Antippen zugleich: ein Erzähler, eine Szene', Q.offen && letzter() === g.szenen[1].t && Q.sagt.length === 7, Q.sagt);
    await Q.fertig(false);
    add('unterbrochen: die Szene wird einmal von selbst wiederholt', letzter() === g.szenen[1].t && Q.sagt.length === 8 && !Q.$('.gs-ton'), Q.sagt);
    await Q.fertig(false); await Q.bis(() => Q.$('.gs-ton'));
    const k = Q.$('.gs-ton'), kr = k && k.getBoundingClientRect();
    add('kein Ton: großer ▶️-Knopf, sonst Stille', k && kr.width >= 88 && !Q.offen && Q.sagt.length === 8, [kr && kr.width, Q.sagt.length]);
    k.click(); await Q.bis(() => Q.offen);
    add('▶️ setzt mit derselben Szene fort und verschwindet', letzter() === g.szenen[1].t && !Q.$('.gs-ton'), Q.sagt);
    for (let i = 2; i < g.szenen.length; i++) await Q.fertig();
    add('bis zur letzten Szene in der richtigen Folge', Q.sagt.filter((t, i, a) => t !== a[i - 1]).join('|') === [G.T.los, ...g.szenen.map((s) => s.t)].join('|'), Q.sagt);
    add('gemerkt wird erst nach dem Ende', !G.mal(g.id));
    await Q.fertig(); await Q.bis(() => Q.$('.gs-wahl'));
    add('jetzt ist sie als gehört gemerkt', G.mal(g.id) === 1 && G.rang(g) === 2);

    /* ---------- Fragen: erst hören, dann tippen ---------- */
    add('erste Frage: Knöpfe erst nach dem Satz frei', Q.$('.gs-wahl') && !Q.$('[data-test-correct]') && letzter() === G.T.vorkam, letzter());
    Q.$('.gs-kachel').click(); const hier = !!Q.$('.gs-hoer.gs-hier'); await Q.sleep(20);
    add('… vorher getippt: keine Antwort, die Bilder ruhen blass und 🔊 tritt hervor', hier && !document.querySelector('.gs-kachel:is(.is-wrong, .is-correct)') && Q.$('.gs-wahl.gs-ruht') && parseFloat(getComputedStyle(Q.$('.gs-kachel')).opacity) < 1);
    Q.versteckt(true); Q.versteckt(false); await Q.sleep(30);
    add('Ausblenden bei der Frage: sie beginnt von vorn', letzter() === G.T.vorkam && Q.offen);
    await Q.fertig(); await Q.bis(() => Q.$('[data-test-correct]'));
    const nF = Q.sagt.length;
    Q.$('.gs-hoer').click(); await Q.bis(() => Q.sagt.length > nF);
    add('🔊 an der Frage liest sie noch einmal, Tippen bleibt frei', letzter() === G.T.vorkam && Q.$('[data-test-correct]'));
    const falsch = Array.from(document.querySelectorAll('.gs-kachel')).find((x) => !x.hasAttribute('data-test-correct'));
    falsch.click(); await Q.bis(() => letzter() === G.T.andere);
    const ziel0 = document.querySelectorAll('[data-test-correct]').length;
    await Q.fertig();
    add('Fehler: „andere Geschichte“ und sofort die passende Szene', letzter() !== G.T.andere && g.szenen.some((s) => s.t === letzter()) && ziel0 === 0 && falsch.classList.contains('is-wrong'), Q.sagt.slice(-2));
    LT.ui.onMascotTap(); await Q.sleep(30);
    add('auch diese Szene lässt sich wiederholen', g.szenen.some((s) => s.t === letzter()) && Q.sagt.slice(-1)[0] === Q.sagt.slice(-2)[0], Q.sagt.slice(-2));
    await Q.fertig(); await Q.bis(() => Q.$('[data-test-correct]'));
    Array.from(document.querySelectorAll('.gs-kachel:not(.is-wrong)')).find((x) => !x.hasAttribute('data-test-correct')).click();
    await Q.bis(() => Q.offen); await Q.fertig(); await Q.fertig(); await Q.bis(() => document.querySelector('.is-hint'));
    add('zweiter Fehler: das richtige Bild leuchtet', Q.$('.is-hint') && Q.$('.is-hint').hasAttribute('data-test-correct'));

    Q.$('.is-hint').click(); const alteFrage = Q.$('.gs-hoer'), nE = Q.sagt.length;
    alteFrage.click(); LT.ui.onMascotTap(); await Q.sleep(20);
    add('schon beantwortet: 🔊 und Flo lesen die alte Frage nicht mehr', !Q.sagt.slice(nE).includes(G.T.vorkam), Q.sagt.slice(nE));

    /* ---------- Bild zum Satz: antippbar, sobald die Frage gestellt ist ---------- */
    await Q.los(1); await Q.bis(() => Q.sagt.length);
    const pa = JSON.stringify(LT.engine.current.params);
    const frage = async (f) => {
      LT.engine.stop(); Q.sagt = [];
      LT.fokus.zwischenstand.speichern('geschichten', { a: Date.now(), lv: 1, n: 4, i: 1, q: [1], w: [0], pa, runde: { benutzt: ['w-wetter'] }, daten: { ids: [f.g], h: 1, q: 0, ok: 0, ges: 0, gf: 0, gs: 0, x: 0, neu: [], f: [f], t: Date.now() } });
      LT.engine.start('geschichten', { level: 1, onExit: () => {} });
      (await Q.bis(() => document.querySelector('[data-test="weitermachen"] .wm-weiter'))).click();
      Q.sagt = []; await Q.bis(() => Q.$('.gs-wahl') && Q.offen && Q.sagt.length);
    };
    await frage({ a: 'satz', g: 'w-wetter', s: 1, b: [['w-wetter', 0], ['w-wetter', 1], ['w-wetter', 2]] });
    add('Bild zum Satz: während der Frage noch zu', letzter() === G.T.satz && !Q.$('[data-test-correct]') && Q.$('.gs-ruht'), Q.sagt);
    await Q.fertig(); await Q.bis(() => Q.$('[data-test-correct]'));
    add('… offen, sobald der Satz beginnt', letzter() === G.hol('w-wetter').szenen[1].t && Q.offen && Q.$('[data-test-correct]') && !Q.$('.gs-ruht'), Q.sagt);
    Q.$('[data-test-correct]').click(); await Q.sleep(20);
    add('… ein Tipp mitten im Satz zählt sofort', Q.$('.gs-kachel.is-correct') && !Q.offen, Q.sagt);
    await frage({ a: 'ordnen', g: 'huhn', f: [0, 1, 2], b: [2, 0, 1] });
    Q.$('.gs-kachel').click();
    add('Ordnen: zu früh getippt hebt den Streifen hervor', Q.$('.gs-streifen.gs-hier') && Q.$('.gs-ruht'));
    LT.engine.stop();

    /* ---------- Bildschirm wach halten: nur bis zur letzten Aufgabe ---------- */
    { const alt = Object.getOwnPropertyDescriptor(Navigator.prototype, 'wakeLock'); let an = 0;
      Object.defineProperty(navigator, 'wakeLock', { configurable: true, value: { request: async () => { an++; let zu = false; return { release: async () => { if (!zu) { zu = true; an--; } } }; } } });
      G.wachImTest = true; await Q.los(1); await Q.bis(() => an === 1);
      const waehrend = an, sitz = LT.engine.current; Q.versteckt(false); await Q.sleep(20); const nochmal = an;
      sitz.finished = true; await sitz.wach.hole(); await Q.sleep(10);
      add('Bildschirmsperre: eine während der Runde, nach dem Ende keine und keine neue', waehrend === 1 && nochmal === 1 && an === 0, [waehrend, nochmal, an]);
      sitz.finished = false; G.wachImTest = false; delete navigator.wakeLock; void alt; LT.engine.stop(); }

    /* ---------- Verlassen ---------- */
    await Q.los(1); await Q.bis(() => Q.sagt.length); await Q.fertig();
    const nV = Q.sagt.length;
    LT.engine.stop(); await Q.sleep(30);
    Q.versteckt(true); Q.versteckt(false); await Q.sleep(400);
    add('Verlassen beim Hören: danach kein Wort mehr', Q.sagt.length === nV && !Q.offen, Q.sagt.slice(nV));

    /* ---------- Fehlende Aufnahmen ---------- */
    Q.hand = false;
    const echtNeed = V.need, map = V.map;
    LT.progress.reset();
    const A = G.alle().filter((x) => x.art === 'A');
    const nur = A[5]; // nur diese Bildgeschichte lässt sich laden
    let gefragt = 0;
    V.need = async (t, o) => { const l = [].concat(t); if (!A.some((x) => l.includes(x.szenen[0].t))) return echtNeed(t, o); gefragt++; return l.includes(nur.szenen[0].t); };
    // die anderen gelten laut Verzeichnis als nicht aufgenommen: gar nicht erst versuchen
    V.map = Object.assign({}, map); A.filter((x) => x !== nur).forEach((x) => { delete V.map[V.hash(V.key(V.split(x.szenen[1].t)[0]))]; });
    await Q.los(1); await Q.bis(() => Q.sagt.length > 1);
    add('nicht aufgenommene Geschichten werden übergangen', Q.geschichte(Q.sagt[1]) === nur && gefragt >= 1, [Q.sagt, gefragt]);
    V.map = map;
    const erste = [];
    V.need = async (t, o) => { const l = [].concat(t), x = A.find((y) => l.includes(y.szenen[0].t)); if (!x) return echtNeed(t, o); erste.push(x.id); return erste.length > 1; };
    await Q.los(1); await Q.bis(() => Q.sagt.length > 1);
    add('Aufnahmen laden nicht: eine andere Geschichte kommt dran', erste.length >= 2 && erste[0] !== erste[1] && Q.geschichte(Q.sagt[1]).id === erste[1], [erste, Q.sagt]);
    V.need = async () => false;
    await Q.los(1); await Q.bis(() => Q.$('.gs-kein-ton'));
    let gestartet = null; const sg = LT.app.startGame; LT.app.startGame = (id) => { gestartet = id; };
    const zwei = Array.from(document.querySelectorAll('.gs-kachel')).map((x) => x.getBoundingClientRect());
    add('gar keine Aufnahme: nichts wird gesprochen, zwei andere Spiele stehen zur Wahl', !Q.sagt.length && zwei.length === 2 && zwei.every((x) => x.width >= 88), [Q.sagt, zwei.length]);
    await Q.sleep(50);
    add('… keins startet von selbst', gestartet === null);
    Q.$('.gs-kachel').click();
    add('… Antippen startet es', gestartet && LT.games[gestartet].area === 'denken', gestartet);
    LT.app.startGame = sg; V.need = echtNeed;
    LT.engine.stop();
    LT.progress.setSpeechMode ? LT.progress.setSpeechMode('off') : LT.progress.setSetting('speechMode', 'off');
    if (LT.speech.mode() === 'off') { await Q.los(1); add('Vorlesen ganz aus: ebenso', await Q.bis(() => Q.$('.gs-kein-ton'))); }
    LT.engine.stop();
    return out;
  });
  return [wahr, ...r.map((x) => res(x.name, x.ok, x.reason))];
}

async function spielen(env, { boot }) {
  const page = await boot(env, { viewport: { width: 390, height: 664 } });
  await page.evaluate(HILFE);
  const r = await page.evaluate(async () => {
    const LT = window.LT, Q = window.Q, G = LT.geschichten, P = LT.progress, out = [];
    const add = (name, ok, reason) => out.push({ name, ok: !!ok, reason: ok ? '' : typeof reason === 'string' ? reason : JSON.stringify(reason) });
    const runde = async () => { await Q.bis(() => { if (Q.ende()) return true; Q.tipp(); return false; }, 40000); return !!Q.ende(); };
    P.reset(); P.setSetting('stage', 'vorschule');

    /* ---------- jede Stufe fehlerfrei zu Ende ---------- */
    for (let lv = 1; lv <= 7; lv++) {
      const vorher = JSON.parse(JSON.stringify(P.profile.geschichten || {}));
      const rang = {}; G.alle().forEach((g) => { rang[g.id] = G.rang(g); });
      await Q.los(lv);
      const fertig = await runde();
      const S = G.STUFEN[lv];
      // Reihenfolge: je Aufgabe alle Geschichten ganz, danach erst Fragen
      const folge = []; // 'G' Geschichte ganz, 'F' Frage
      for (let i = 0; i < Q.sagt.length; i++) {
        const g = Q.geschichte(Q.sagt[i]);
        if (g && Q.sagt[i] === g.szenen[0].t && g.szenen.every((s, k) => Q.sagt[i + k] === s.t)) { folge.push('G'); i += g.szenen.length - 1; }
        else if (Q.sagt[i] === G.T.los) folge.push('|');
        else if (![G.T.weiter].includes(Q.sagt[i])) folge.push('F');
      }
      const muster = folge.join('').split('|').slice(1);
      const gehoert = Object.keys(P.profile.geschichten).filter((id) => P.profile.geschichten[id].n > ((vorher[id] || {}).n || 0));
      add(`Stufe ${lv}: ${S.bloecke.length} Aufgaben zu Ende, erst alle Geschichten (${S.bloecke.map((b) => b.length).join(', ')}), dann Fragen`, fertig && muster.length >= S.bloecke.length && muster.slice(0, S.bloecke.length).every((m, i) => new RegExp(`^G{${S.bloecke[i].length}}F+$`).test(m)), muster);
      add(`Stufe ${lv}: keine Geschichte doppelt in der Runde`, gehoert.length === S.bloecke.join('').length, gehoert);
      if (lv === 1) {
        const e = LT.fokus.liste(P.profile.fokus).slice(-1)[0];
        add('fehlerfrei: 3 Sterne, Stufe 2, Eintrag für die Eltern mit Zuhörleistung', P.profile.stars === 3 && P.level('geschichten') === 2 && e.g === 'geschichten' && e.gs > 0 && e.gf === e.gs && e.me === 1, [P.profile.stars, P.level('geschichten'), e]);
        add('beim ersten Mal nur Neues', gehoert.every((id) => rang[id] === 0), gehoert);
      }
      const e = Q.ende(); if (e) e.remove();
    }
    // Alles gehört: zählt nicht mehr als Zuhörleistung
    G.alle().forEach((g) => { P.profile.geschichten[g.id] = P.profile.geschichten[g.id] || { t: 1, n: 1 }; });
    await Q.los(1); await runde();
    const e0 = LT.fokus.liste(P.profile.fokus).slice(-1)[0];
    add('nur Bekanntes: kein gefunden/gesamt im Eintrag', !e0.gs, e0);

    /* ---------- mit Fehlern: alle Aufgabenarten, Quote ---------- */
    P.reset();
    await Q.los(1);
    let fehler = 0, laut = 0;
    const ton = LT.sfx.play; LT.sfx.play = function (n) { if (n === 'wrong' || n === 'correct') laut++; return ton.apply(this, arguments); };
    await Q.bis(() => {
      if (Q.ende()) return true;
      const z = Q.$('[data-test-correct]');
      if (!z) return false;
      const f = Array.from(document.querySelectorAll('.gs-kachel')).find((k) => k !== z && !k.classList.contains('is-wrong') && !k.classList.contains('gs-weg'));
      if (f && !z.classList.contains('is-hint') && z.classList.contains('gs-kachel')) { f.click(); fehler++; } else z.click();
      return false;
    }, 40000);
    const S = P.game('geschichten');
    add('nur Fehler vorweg: die Runde geht trotzdem zu Ende, Stufe bleibt 1, 1 Stern oder mehr', Q.ende() && fehler > 10 && P.level('geschichten') === 1 && P.profile.stars >= 1 && !S.firstTry, [fehler, P.level('geschichten'), P.profile.stars, S.firstTry]);
    add('kein Fehlerton, kein Treffer-Ton', laut === 0, laut);
    LT.sfx.play = ton;
    if (Q.ende()) Q.ende().remove();

    /* ---------- Lesemodus „nur auf Tipp“ ---------- */
    P.reset();
    P.setSetting('speechMode', 'tap');
    await Q.los(1); await Q.bis(() => Q.sagt.length > 2);
    add('Lesemodus „nur auf Tipp“: Geschichte und Fragen werden trotzdem gesprochen', LT.speech.mode() === 'tap' && Q.sagt[0] === G.T.los && Q.opts.every((o) => o.force), [LT.speech.mode(), Q.sagt]);
    P.setSetting('speechMode', 'auto');
    LT.engine.stop();

    /* ---------- Zwischenstand ---------- */
    P.reset();
    Q.hand = true; await Q.los(3); await Q.bis(() => Q.sagt.length); await Q.fertig(); LT.engine.stop(); Q.hand = false;
    add('Abbruch in der ersten Geschichte: nichts zum Weitermachen', LT.fokus.zwischenstand.lesen('geschichten') === null);
    await Q.los(3);
    await Q.bis(() => { if (Q.$('.gs-umblaettern')) Q.tipp(); return Q.$('.gs-wahl'); });
    await Q.bis(() => Q.$('[data-test-correct]')); Q.tipp(); // erste Frage beantwortet
    const alt = Q.$('.gs-wahl'); await Q.bis(() => Q.$('.gs-wahl') && Q.$('.gs-wahl') !== alt);
    LT.engine.stop();
    const st = LT.fokus.zwischenstand.lesen('geschichten');
    add('Abbruch mitten in den Fragen: Stand mit Geschichten und nächster Frage', st && st.daten && st.daten.ids.length === 2 && st.daten.h === 2 && st.daten.q === 1, st);
    const weiter = async () => { Q.sagt = []; LT.engine.start('geschichten', { level: 3, onExit: () => {} }); await Q.bis(() => document.querySelector('[data-test="weitermachen"] .wm-weiter')); document.querySelector('[data-test="weitermachen"] .wm-weiter').click(); };
    await weiter(); await Q.bis(() => Q.$('.gs-wahl'));
    add('kurz darauf: gleich die nächste Frage, ohne neu zu erzählen', !Q.sagt.includes(G.T.los) && Q.$('.gs-wahl'), Q.sagt);
    LT.engine.stop();
    const roh = LT.store.get('fokusStand'); roh.geschichten.daten.t -= 11 * 60000; LT.store.set('fokusStand', roh);
    await weiter(); await Q.bis(() => { if (Q.$('.gs-umblaettern')) Q.tipp(); return Q.$('.gs-wahl'); });
    const erzaehlt = st.daten.ids.every((id) => Q.sagt.includes(G.hol(id).szenen[0].t));
    add('nach über 10 Minuten: dieselben Geschichten noch einmal, dann die nächste Frage', Q.sagt.includes(G.T.los) && erzaehlt, Q.sagt.slice(0, 3));
    add('… und die Runde lässt sich zu Ende spielen', await runde());
    if (Q.ende()) Q.ende().remove();
    add('Stand mit unbekannter Geschichte wird abgelehnt', LT.games.geschichten.standOk(st) && !LT.games.geschichten.standOk({ daten: Object.assign({}, st.daten, { ids: ['gibt-es-nicht'] }) }) && LT.games.geschichten.standOk({}));

    /* ---------- Kinderwechsel ohne Neuladen ---------- */
    const gehoert = Object.keys(P.profile.geschichten).length, kind = LT.store.profile();
    const neu = LT.profiles.create('Test', '🐻', 6);
    await LT.app.wechsleKind(neu.id || neu);
    add('Kinderwechsel: das andere Kind hat noch nichts gehört', gehoert > 0 && G.neue() === G.alle().length, [gehoert, G.neue()]);
    await LT.app.wechsleKind(kind);
    add('… und beim ersten Kind ist alles noch da', Object.keys(P.profile.geschichten).length === gehoert);
    const M = LT.merge.profile({ games: {}, geschichten: { huhn: { t: 5, n: 2 }, tag: { t: 1, n: 1 } } }, { games: {}, geschichten: { huhn: { t: 9, n: 1 } } }, {});
    add('zwei Geräte: Gehörtes wird vereinigt, das Neueste gewinnt', M.geschichten.huhn.t === 9 && M.geschichten.huhn.n === 2 && M.geschichten.tag.n === 1, M.geschichten);
    return out;
  });
  return r.map((x) => res(x.name, x.ok, x.reason));
}

async function layout(env, { boot }) {
  const views = VIEWS.map(([n, width, height]) => [n, { width, height }]);
  const page = await boot(env, { viewport: views[0][1] });
  await H.einrichten(page);
  const G = H.layout(page, views, 'const bad = [];', '');
  await page.evaluate(HILFE);
  const r = await page.evaluate(async () => {
    const LT = window.LT, Q = window.Q, arten = {};
    const pruefe = (art) => {
      const fehler = [], flo = document.querySelector('.mascot');
      if (window.__artJetzt() !== art) return [[art, 'Ansicht ist beim Messen weitergegangen', window.__artJetzt()]];
      const st = document.querySelector('.game-geschichten .stage'), leiste = document.querySelector('.topbar').getBoundingClientRect();
      if (st.scrollWidth > st.clientWidth + 1 || st.scrollHeight > st.clientHeight + 1 || document.documentElement.scrollWidth > innerWidth) fehler.push([art, 'läuft über', st.scrollWidth, st.clientWidth, st.scrollHeight, st.clientHeight]);
      const f = flo && getComputedStyle(flo).display !== 'none' ? flo.getBoundingClientRect() : null;
      st.querySelectorAll('.gs-szene, .gs-punkte, .gs-kachel, .gs-karte, .gs-hoer, .gs-streifen, .gs-feld, .gs-play, .gs-umblaettern, .gs-ton').forEach((x) => {
        const b = x.getBoundingClientRect();
        if (b.left < -0.5 || b.right > innerWidth + 0.5 || b.top < leiste.bottom - 1 || b.bottom > innerHeight + 0.5) fehler.push([art, x.className, 'ragt heraus', Math.round(b.left), Math.round(b.top), Math.round(b.right), Math.round(b.bottom)]);
        if (x.tagName === 'BUTTON' && (b.width < 60 || b.height < 60)) fehler.push([art, x.className, 'zu klein', Math.round(b.width), Math.round(b.height)]);
        if (f && b.left < f.right - 4 && b.right > f.left + 4 && b.top < f.bottom - 4 && b.bottom > f.top + 4) fehler.push([art, x.className, 'liegt auf Flo', Math.round(b.left), Math.round(b.bottom), Math.round(f.right), Math.round(f.top)]);
      });
      st.querySelectorAll('.gs-bild').forEach((x) => { // Bild ganz in seiner Karte
        const b = x.getBoundingClientRect(), e = x.parentElement.getBoundingClientRect();
        if (b.width > e.width + 2 || b.height > e.height + 2) fehler.push([art, 'Bild größer als die Karte', x.parentElement.className, Math.round(b.width), Math.round(e.width), Math.round(b.height), Math.round(e.height)]);
      });
      st.querySelectorAll('.gs-bild:is(.gs-n3, .gs-n4)').forEach((x) => { // nie drei Zeichen übereinander
const c = Array.from(x.children, (y) => y.getBoundingClientRect());
        if (Math.max(...c.map((y) => y.right)) - Math.min(...c.map((y) => y.left)) < 1.5 * Math.max(...c.map((y) => y.width))) fehler.push([art, 'Bilder stehen untereinander', x.parentElement.className]);
      });
      const k = Array.from(st.querySelectorAll('.gs-kachel')).map((x) => x.getBoundingClientRect());
      k.forEach((a, i) => k.forEach((b, j) => { if (i < j && a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1) fehler.push([art, 'Karten überdecken sich']); }));
      return fehler;
    };
    LT.progress.reset();
    // seltene Fälle gezielt: die beiden Abläufe mit sechs Bildern kommen in Stufe 5 und 6 sicher dran
    window.__pruefe = pruefe; window.__arten = arten;
    window.__artJetzt = () => {
      if (!document.querySelector('.game-geschichten .stage')) return '';
      const w = Q.$('.gs-wahl');
      return Q.$('.gs-umblaettern') ? 'umblättern' : Q.$('.gs-szene') ? 'szene ' + Q.$('.gs-szene').textContent : Q.$('.gs-streifen') ? 'ordnen' + document.querySelectorAll('.gs-feld').length + '/' + document.querySelectorAll('.gs-feld.voll').length : w ? (Q.$('.gs-leer') ? 'danach' : 'wahl') + document.querySelectorAll('.gs-kachel').length + ' ' + w.textContent : '';
    };
    // spielt im Browser weiter bis zur nächsten noch nicht gemessenen Ansicht und hält das Spiel dort an ('ende' am Ende der Runde)
    window.__weiter = async (lv) => {
      for (const bis = Date.now() + 240000; Date.now() < bis;) {
        if (Q.ende()) return 'ende';
        const a = window.__artJetzt();
        if (a && !arten[a]) { arten[a] = lv; window.__h.frost = true; return a; }
        Q.tipp(); // erst nach dem Ansehen
        await Q.sleep(4);
      }
      return 'zeit';
    };
    return true;
  });
  const bilder = process.env.GESCHICHTEN_SHOTS || '';
  if (!r) return VIEWS.map(([name]) => res('Layout ' + name, false));
  const SOLL = ['szene', 'umblättern', 'ordnen3', 'ordnen4', 'ordnen5', 'ordnen6', 'danach', 'wahl3', 'wahl4', 'wahl6'];
  const laeufe = [[1, ''], [2, ''], [4, 'w-pflanzen'], [5, 'w-schmetterling'], [7, 'w-pflanzen']];
  for (let r = 0; r < laeufe.length; r++) {
    const [lv, vor] = laeufe[r];
    await page.evaluate(async ([lv, vor]) => {
      const LT = window.LT, G = LT.geschichten;
      LT.progress.profile.geschichten = {};
      if (vor) G.alle().forEach((g) => { if (g.id !== vor) LT.progress.profile.geschichten[g.id] = { t: Math.random() * 1000, n: 1 }; });
      await window.Q.los(lv);
    }, [lv, vor]);
    for (;;) {
      const art = await page.evaluate((l) => window.__weiter(l), lv);
      if (art === 'ende') break;
      if (art === 'zeit') { G.bad.push(`Stufe ${lv}: Runde kommt nicht zu Ende`); break; }
      if (bilder && !/^szene|^wahl/.test(art)) for (const [, v] of views) { await page.setViewportSize(v); await page.screenshot({ path: path.join(bilder, `ge-${v.width}x${v.height}-${lv}-${art.split(' ')[0].replace('/', '-')}.png`) }); }
      if (bilder) await page.setViewportSize(views[0][1]);
      await G.run(`Stufe ${lv}`, `window.__pruefe(${JSON.stringify(art)}).forEach((x) => bad.push(JSON.stringify(x)));`);
      if (!bilder && !/^szene/.test(art)) await G.naechste(); // die nächste Ansicht wird in einer anderen Größe aufgebaut
    }
    await page.evaluate(() => { const e = window.Q.ende(); if (e) e.remove(); });
    // Welche Geschichten kommen, entscheidet der Zufall: Fehlt am Ende noch eine Ansicht, folgen weitere Runden (höchstens zehn)
    if (r === laeufe.length - 1 && r < 14 && !(await page.evaluate((soll) => soll.every((x) => Object.keys(window.__arten).some((a) => a.startsWith(x))), SOLL))) laeufe.push([2 + (r % 6), '']);
  }
  const arten = await page.evaluate(() => Object.keys(window.__arten));
  const hat = (x) => arten.some((a) => a.startsWith(x)), out = [];
  G.ergebnis((name, fehler) => {
    out.push(res(`Layout ${name}: ${arten.length} Ansichten ohne Überlauf, Ziele groß genug, nicht unter Flo`, !fehler.length, `${fehler.length} Fehler: ` + fehler.slice(0, 6).join(' | ')));
    out.push(res(`Layout ${name}: Hören, Umblättern, Ordnen mit 3 bis 6 Bildern, Bild danach, Auswahl mit 3 bis 6 gesehen`, SOLL.every(hat), arten.map((a) => a.split(' ')[0]).filter((a, i, l) => l.indexOf(a) === i)));
  });
  return out;
}

module.exports = (teil) => ({ logik, erzaehler, spielen, layout }[teil]);
