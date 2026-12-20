/* ==========================================================================
   Audio-Schicht der Lese-Treppe (AP4): js/core/laut.js, js/data/lesen-audio.js, js/core/hoerprobe.js, tools/laut-bestand.js
   Jobs (in checks.js eingetragen):
     laut-daten        Suite data    Zuordnung nennt nur vorhandene Texte (Verzeichnis, nur lesend), deckt die Stufen 1 bis 4b ab
                                     (sonst „nur Tandem“), Pegeltabelle, Hörprobe-Liste GEGEN DAS VERZEICHNIS (über das Bestandsskript, nicht
                                     gegen die Zuordnung), Prüfregeln, Reihenfolge ohne Nachbarn desselben Items, Quelltext ohne Gerätestimme,
                                     nichts unter js/voice/ verändert, Bestandsskript ruft keinen Aufnahme-Erzeuger auf, abgelegte Liste aktuell
     laut-unit         Suite unit    LT.laut mit nachgebauter Audio-Schnittstelle: nie Gerätestimme (auch bei Ladeverzögerung, fehlendem
                                     AudioContext und hängendem Paket), Sperrliste, Pegel-Verstärker, kein Tempo, Status, lokale Hörprobe,
                                     Abbruch; Allein-Logik der Stufen 1 bis 4b nur über LT.laut.bereit(); Export und Import der Hörprobe
     hoerprobe-ablauf  Suite layout  Hörprobe über den echten Weg (Elternbereich → Lesen lernen): Blindprobe ohne Text, ohne Blockname und
                                     ohne verratende Attribute, Urteil, Speichern, Fortschritt, Export/Import/Löschen (auch ein ganzer
                                     Durchlauf), gemischte Reihenfolge, kein Gerätestimmen-Aufruf
     hoerprobe-layout  Suite layout  sechs Größen (iPhone, iPad …): kein Überlauf, große Tasten
   Aufruf: node tests/smoke.js --suite=data,unit,layout --job=laut-daten,laut-unit,hoerprobe-ablauf,hoerprobe-layout
   ========================================================================== */
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const cp = require('child_process');

const ROOT = path.resolve(__dirname, '..', '..');
const res = (name, ok, reason = '') => ({ name, ok: !!ok, reason: ok ? '' : String(reason).slice(0, 400) });

function ladeDaten() {
  const win = { LT: {} };
  win.window = win;
  const ctx = vm.createContext({ window: win, LT: win.LT, console });
  ['js/data/lesen-daten.js', 'js/data/lesen-audio.js'].forEach((f) => vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), ctx, { filename: f }));
  return { D: win.LT.lesenDaten, A: win.LT.lesenAudio };
}
const code = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');

/* ---------------------------------------------------------------- Daten (ohne Browser) */
async function daten() {
  const out = [];
  const add = (n, ok, r) => out.push(res('Laut-Daten: ' + n, ok, r));
  const { D, A } = ladeDaten();
  const { loadVoice } = require(path.join(ROOT, 'tools', 'voice-check.js'));
  const { V, map } = loadVoice();
  const da = (t) => !!map[V.hash(V.key(t))];
  const Z = A.ZUORDNUNG;

  // Zuordnung
  const alle = [];
  Object.keys(Z).forEach((k) => Object.keys(Z[k]).forEach((a) => Z[k][a].forEach((t) => alle.push([k, a, t]))));
  const fehlend = alle.filter(([, , t]) => !da(t));
  add(`Zuordnung (${Object.keys(Z).length} Items, ${alle.length} Texte): jeder Text steht im Aufnahme-Verzeichnis`, alle.length > 200 && !fehlend.length, fehlend.slice(0, 5).map((x) => x[2]).join(' | '));
  add('Zuordnung: nur die Arten l, n, g, t, Schlüsselform g:/s:/w:/q:/z:, keine leeren Listen', Object.keys(Z).every((k) => /^[gswqz]:/.test(k) && Object.keys(Z[k]).every((a) => 'lngt'.indexOf(a) >= 0 && Z[k][a].length)), '');
  // Items und Formen, die LT.lesenDaten.audio kennt, müssen dort „vorhanden“ (1) heißen. Die Zuordnung darf mehr enthalten: Silben mit f, w, r,
  // Teilverbindungen mit Dauerlauten, gedehnte Endlaute und weitere Schreibweisen, die nur die Hörprobe braucht (LT.lesenDaten kennt sie nicht).
  const abw = alle.filter(([k, a, t]) => D.audio[k] && D.audio[k][a] && t in D.audio[k][a] && D.audio[k][a][t] !== 1);
  add('Zuordnung stimmt mit den Aufnahme-Flags in LT.lesenDaten.audio überein (kein Text dort mit 0)', !abw.length, abw.slice(0, 5).map((x) => x.join(':')).join(' | '));
  const ohne = [];
  Object.keys(D.audio).forEach((k) => Object.keys(D.audio[k]).forEach((a) => Object.keys(D.audio[k][a]).forEach((t) => { if (D.audio[k][a][t] === 1 && !(Z[k] && Z[k][a] && Z[k][a].indexOf(t) >= 0)) ohne.push(k + ':' + a + ':' + t); })));
  add('jede als vorhanden geführte Aufnahme der Daten steht in der Zuordnung', !ohne.length, ohne.slice(0, 5).join(' | '));
  add('Reihenfolge je Art ist ohne Doppelte', Object.keys(Z).every((k) => Object.keys(Z[k]).every((a) => new Set(Z[k][a]).size === Z[k][a].length)), '');

  // Stufen 1 bis 4b: vorhanden oder „nur Tandem“
  const luecke = [];
  D.laute.filter((l) => ['1', '3', '4a'].indexOf(l.stufe) >= 0).forEach((l) => { const h = !!(Z[l.key] && Z[l.key].l); if (!h && !l.nurTandem) luecke.push(l.key); if (h && l.nurTandem) luecke.push(l.key + ' (Flag)'); });
  D.silben.filter((s) => ['2', '3', '4a', '4b'].indexOf(s.stufe) >= 0).forEach((s) => { const h = !!(Z[s.key] && Z[s.key].n); if (!h && !s.nurTandem) luecke.push(s.key); if (h && s.nurTandem) luecke.push(s.key + ' (Flag)'); });
  add('Stufen 1 bis 4b: jeder Laut und jede Silbe hat einen Clip oder ist als „nur Tandem“ markiert (und umgekehrt)', !luecke.length, luecke.join(' | '));
  const fehl4 = D.silben.filter((s) => ['2', '3', '4a'].indexOf(s.stufe) >= 0 && !(Z[s.key] && Z[s.key].n));
  add('Stufen 1 bis 4a sind vollständig mit Clips abgedeckt (Konzept 5.2); 4b hat 9 von 20 (elf nur Tandem)', !fehl4.length && D.silben.filter((s) => s.stufe === '4b' && Z[s.key] && Z[s.key].n).length === 9, fehl4.map((s) => s.key).join(' '));

  // Pegel
  const peg = A.PEGEL_DB;
  const pk = Object.keys(peg);
  add('Pegeltabelle: Texte im Verzeichnis, Werte −6 bis +14 dB, mindestens 1,5 dB', pk.length > 20 && pk.every((t) => da(t) && typeof peg[t] === 'number' && peg[t] >= -6 && peg[t] <= 14 && Math.abs(peg[t]) >= 1.5), pk.filter((t) => !da(t)).join(' '));
  add('„Ssss.“ (rund 13 dB zu leise) bekommt mindestens +10 dB', peg['Ssss.'] >= 10, String(peg['Ssss.']));

  // Status
  const st = A.STATUS || {};
  add('STATUS: nur gültige Werte, nur vorhandene Texte, Standard ohne Freigabe von „ungeprueft“ und „unsauber“', Object.keys(st).every((t) => da(t) && A.helfer.GUELTIG.concat(['gesperrt']).indexOf(st[t]) >= 0) && A.EINSTELLUNG.ungeprueft === false && A.EINSTELLUNG.unsauber === false, '');

  // Hörprobe-Liste: gegen das Verzeichnis (über das Bestandsskript), nicht gegen die Zuordnung (das wäre ein Kreis)
  const H = A.HOERPROBE;
  const texte = H.map((e) => e.t);
  let bst = null;
  try { bst = await require(path.join(ROOT, 'tools', 'laut-bestand.js')).bestand(); } catch (e) { add('Bestandsskript läuft (Voraussetzung der Hörprobe-Prüfung)', false, e && e.stack); }
  add(`Hörprobe-Liste: ${H.length} Clips, Texte eindeutig (auch ohne Beachtung von Groß- und Kleinschreibung) und im Verzeichnis`, H.length >= 250 && new Set(texte).size === texte.length && new Set(texte.map((t) => V.key(t))).size === texte.length && texte.every(da), texte.filter((t) => !da(t)).join(' '));
  add('Hörprobe-Liste: Schlüssel und Art stehen in der Zuordnung', H.every((e) => Z[e.k] && Z[e.k][e.a] && Z[e.k][e.a].indexOf(e.t) >= 0), H.filter((e) => !(Z[e.k] && Z[e.k][e.a])).map((e) => e.t).join(' '));
  if (bst) {
    const klassen = /^(laut|silbe|teil|gedehnt)$/;
    const vorhanden = bst.zeilen.filter((z) => z.vorhanden && klassen.test(z.klasse)).map((z) => z.text);
    const keys = new Set(texte.map((t) => V.key(t)));
    const fehltInListe = vorhanden.filter((t) => !keys.has(V.key(t)));
    add(`Hörprobe-Liste enthält jeden Laut-, Silben-, Teil- und gedehnt-Text, den das Verzeichnis hat und bestand() als vorhanden meldet (${vorhanden.length})`, vorhanden.length >= 250 && !fehltInListe.length, fehltInListe.slice(0, 8).join(' '));
    const ohneZ = vorhanden.filter((t) => !alle.some((x) => V.key(x[2]) === V.key(t)));
    add('Zuordnung enthält jeden dieser vorhandenen Texte ebenfalls', !ohneZ.length, ohneZ.slice(0, 8).join(' '));
    const vk = new Set(vorhanden.map((t) => V.key(t)));
    const nurDa = texte.filter((t) => !vk.has(V.key(t)));
    add('Hörprobe-Liste enthält sonst nichts (jeder Eintrag ist ein vorhandener Laut-, Silben-, Teil- oder gedehnt-Text)', !nurDa.length, nurDa.slice(0, 8).join(' '));
    // Die in der Prüfung genannten Beispiele
    const muss = ['Fa', 'Fo', 'Fi', 'Fe', 'Wa', 'Wo', 'Wi', 'We', 'Ra', 'Ro', 'Ri', 'Re', 'Ru', 'Maaa', 'Miii', 'Meee', 'Muuu', 'Laaa', 'Leee', 'Luuu', 'Saaa', 'Sooo', 'Naaa', 'Fiii', 'Wooo', 'Raaa', 'Rooo', 'Tooomate', 'Kaaamel', 'Raaakete', 'Mooond.', 'Mooond', 'Ommm', 'Ennn', 'Isss', 'Ufff', 'Eiii.', 'Schaaa', 'Schuuu'];
    add('Hörprobe-Liste enthält die f-, w-, r-Silben, die Teilverbindungen mit Dauerlauten, die gedehnten Wörter (mit und ohne Punkt) und die Endlaut-Dehnungen', muss.every((t) => keys.has(V.key(t))), muss.filter((t) => !keys.has(V.key(t))).join(' '));
  }
  const bid = A.BLOECKE.map((b) => b.id);
  const rang = H.map((e) => bid.indexOf(e.b));
  add('Hörprobe-Liste: Blöcke in der Reihenfolge der Wichtigkeit, Stufen 1 bis 4b vor allem anderen, gedehnte Wörter ab 5a als eigener Block nach B9', rang.every((r, i) => r >= 0 && (i === 0 || r >= rang[i - 1])) && bid.slice(0, 5).join() === 'B1,B2,B3,B4,B5' && bid.indexOf('B10') > bid.indexOf('B9') && H.filter((e) => e.b === 'B10').length >= 30 && H[0].b === 'B1', rang.join(''));
  add('Hörprobe: r-Silben, e/i-, o/u-, m/n-Silben, alle Laute und alle rückwärts gesprochenen Silben sind „kritisch“ (nur nahe Verwechslungen als Antworten)', H.filter((e) => e.a === 'l').every((e) => e.krit) && H.filter((e) => e.b === 'B5').every((e) => e.krit) && H.filter((e) => /^s:r/.test(e.k)).length >= 5 && H.filter((e) => /^s:r/.test(e.k)).every((e) => e.krit) && ['Mi', 'Me', 'Mo', 'Mu', 'Ni', 'Ne', 'No', 'Nu', 'Li', 'Le', 'Lu', 'Lo'].every((t) => H.filter((e) => e.t === t)[0].krit === 1), H.filter((e) => !e.krit).length + ' unkritisch');
  const nahe = { l: ['r', 'n', 'm'], e: ['i', 'a'], o: ['u', 'a'], m: ['n', 'l'], i: ['e', 'u'], u: ['o', 'i'], n: ['m', 'l'] };
  const kritSchlecht = [];
  H.filter((e) => e.krit && e.a === 'l' && nahe[e.soll]).forEach((e) => [0, 1, 2].forEach((r) => { const o = A.helfer.optionen(e, r); nahe[e.soll].forEach((p) => { if (o.indexOf(p) < 0) kritSchlecht.push(e.t + '/' + r + ' ' + p); }); }));
  add('kritische Laute (e/i, o/u, m/n, l/r): die Antworten enthalten alle nahen Verwechslungen, nicht nur zwei', !kritSchlecht.length && H.filter((e) => e.krit && e.a === 'l' && nahe[e.soll]).length >= 10, kritSchlecht.slice(0, 5).join(' | '));
  // Reihenfolge: nie zwei Formen desselben Items hintereinander, auch nicht über Blockgrenzen
  const folge = (seed) => { let vor = null; const out = []; A.BLOECKE.forEach((bk) => { const g = H.filter((e) => e.b === bk.id); if (!g.length) return; const m = A.helfer.mischen(g, seed, vor); m.forEach((e) => out.push(e)); vor = m[m.length - 1].k; }); return out; };
  const nachbarn = (l) => l.filter((e, i) => i > 0 && l[i - 1].k === e.k).map((e) => e.t);
  [0, 1, 2].forEach((seed) => {
    const f = folge(seed);
    add(`Reihenfolge der Blindprobe (Durchgang ${seed + 1}): vollständig, stabil und keine zwei Formen desselben Items hintereinander (auch über Blockgrenzen)`, f.length === H.length && new Set(f.map((e) => e.t)).size === H.length && JSON.stringify(f.map((e) => e.t)) === JSON.stringify(folge(seed).map((e) => e.t)) && !nachbarn(f).length, nachbarn(f).slice(0, 5).join(' '));
  });
  add('Reihenfolge: Durchgang 1 und Durchgang 2 sind verschieden gemischt, und sie ist innerhalb eines Blocks wirklich gemischt (nicht Listenfolge)', JSON.stringify(folge(0).map((e) => e.t)) !== JSON.stringify(folge(1).map((e) => e.t)) && JSON.stringify(folge(0).map((e) => e.t)) !== JSON.stringify(H.map((e) => e.t)), '');
  const gleichSoll = [];
  folge(0).forEach((e, i, l) => { if (i && l[i - 1].k.indexOf('w:') !== 0 && l[i - 1].soll === e.soll && l[i - 1].k !== e.k) gleichSoll.push(e.t); });
  add('Reihenfolge: auch zwei Items mit gleichem Soll (zum Beispiel Silbe und Wort) folgen nicht aufeinander', !gleichSoll.length, gleichSoll.slice(0, 5).join(' '));
  // Blindprobe-Antworten
  const bad = [];
  H.forEach((e) => [0, 1, 2].forEach((r) => {
    const o = A.helfer.optionen(e, r);
    if (o.length !== 4 || new Set(o).size !== 4 || o.indexOf(e.soll) < 0) bad.push(e.t + '/' + r + ':' + o.join(','));
    if (e.soll === 'i' && o.indexOf('ie') >= 0) bad.push(e.t + ' i/ie');
    if (JSON.stringify(o) !== JSON.stringify(A.helfer.optionen(e, r))) bad.push(e.t + ' nicht stabil');
  }));
  add('Blindprobe: vier verschiedene Antworten, darunter genau die richtige, stabil, „i“ und „ie“ nie gemeinsam', !bad.length, bad.slice(0, 4).join(' | '));
  const m1 = A.helfer.optionen(H.filter((e) => e.soll === 'm')[0], 0);
  add('Blindprobe: bei „m“ steht die Verwechslung „n“ zur Wahl', m1.indexOf('n') >= 0, m1.join(','));
  // Regeln urteil
  const u = A.helfer.urteil;
  add('Prüfregel (5.5: „Jeder Clip muss in zwei Durchgängen erkannt werden“): jeder Clip braucht zwei gute Durchgänge, einer genügt nie', u([{ b: 'o', u: 'r' }], false) === 'ungeprueft' && u([{ b: 'o', u: 'r' }], true) === 'ungeprueft' && u([{ b: 'o', u: 'r' }, { b: 'o', u: 'r' }], false) === 'geprueft' && u([{ b: 'o', u: 'r' }, { b: '?', u: 'r' }], false) === 'ungeprueft' && A.helfer.DURCHGAENGE === 2, '');
  add('Prüfregel: „falsch“ sperrt sofort, zwei Verwechslungen sperren, eine Verwechslung oder „unsauber“ gilt als unsauber', u([{ b: 'o', u: 'f' }], false) === 'falsch' && u([{ b: 'x', u: 'r' }, { b: 'x', u: 'r' }], false) === 'falsch' && u([{ b: 'x', u: 'r' }], false) === 'unsauber' && u([{ b: 'o', u: 'u' }], false) === 'unsauber', '');
  add('Prüfregel: „weiß nicht“ und „unsicher“ machen nie geprüft; leer ist ungeprüft; „gesperrt“ heißt falsch', u([{ b: '?', u: 'r' }], false) === 'ungeprueft' && u([{ b: 'o', u: '?' }], false) === 'ungeprueft' && u([], true) === 'ungeprueft' && A.helfer.norm('gesperrt') === 'falsch' && A.helfer.norm('quatsch') === 'ungeprueft', '');

  // Quelltext: keine Gerätestimme, kein Tempo, kein Zusammenkleben
  const laut = code('js/core/laut.js'), hp = code('js/core/hoerprobe.js'), dat = code('js/data/lesen-audio.js');
  add('laut.js: kein Zugriff auf Sprachausgabe des Geräts (speechSynthesis, LT.speech, SpeechSynthesisUtterance)', !/speechSynthesis|LT\.speech|SpeechSynthesisUtterance|\.say\(/.test(laut), '');
  add('laut.js: kein Tempo (playbackRate, detune), keine zusammengesetzten Clips (findChunks, findParts), kein V.play-Rückfall', !/playbackRate|detune|findChunks|findParts|\bV\.play\b|voice\.play\b/.test(laut), '');
  add('laut.js: Verstärkung über einen Gain-Knoten (createGain) zwischen Quelle und Ausgang', /createGain\(\)/.test(laut) && /gain\.gain\.value\s*=\s*L\.gainLinear/.test(laut), '');
  add('hoerprobe.js, lesen-audio.js: keine Gerätestimme', !/speechSynthesis|LT\.speech|SpeechSynthesisUtterance/.test(hp + dat), '');
  add('hoerprobe.js spielt nur über LT.laut (pruef-Weg), nie über LT.voice.play', /LT\.laut\.playText/.test(hp) && !/voice\.play\b/.test(hp), '');

  // Nichts unter js/voice/ verändert, Bestandsskript ohne Aufnahme-Erzeuger
  let sauber = true, grund = '';
  try {
    const o = cp.spawnSync('git', ['status', '--porcelain', '--', 'js/voice'], { cwd: ROOT, encoding: 'utf8' });
    if (o.status === 0) { sauber = o.stdout.trim() === ''; grund = o.stdout.trim().split('\n').slice(0, 3).join(' | '); }
  } catch (e) { /* ohne git überspringen */ }
  add('git status: keine Änderung unter js/voice/', sauber, grund);
  const tool = code('tools/laut-bestand.js');
  const spawned = (tool.match(/spawnSync\(\s*'([^']+)'/g) || []).map((x) => /'([^']+)'/.exec(x)[1]);
  add('Bestandsskript: ruft weder build-voice noch einen anderen Aufnahme-Erzeuger auf (nur ffmpeg zum Messen), schreibt keine Dateien', !/build-voice|tts_generate|voice-stretch|collect-/.test(tool) && spawned.every((s) => s === 'ffmpeg') && !/writeFile|appendFile|unlink|rmSync|renameSync/.test(tool), spawned.join(','));

  // Bestandsskript läuft und zeigt den Stand von 5.2 (die Lücken stehen vollständig in der Liste, nichts wird verschwiegen)
  try {
    const bm = require(path.join(ROOT, 'tools', 'laut-bestand.js'));
    const b = bst || await bm.bestand();
    const s = (n) => b.stufen.filter((x) => x.stufe === n)[0];
    add('Bestandsskript: Stufen 1 bis 4a vollständig, 4b 9 von 20 (wie Konzept 5.2)', ['1', '2', '3', '4a'].every((n) => s(n).fehlt === 0) && s('4b').vorhanden === 9 && s('4b').fehlt === 11, JSON.stringify(b.stufen.slice(0, 5).map((x) => [x.stufe, x.vorhanden, x.items])));
    add('Bestandsskript: Laute, Silben, Teilverbindungen, gedehnte Wörter, Wörter, Quatschwörter und Sätze sind aufgeführt', ['laut', 'silbe', 'teil', 'gedehnt', 'wort', 'quatsch', 'satz'].every((k) => b.zusammen[k] && b.zusammen[k].gesamt > 0), Object.keys(b.zusammen).join(','));
    const L = b.luecken;
    add('Lücken nach 5.2: Teilverbindungen t h p k d g b 15 von 35 (Taaa Tooo Tuuu Haaa Hooo Huuu Paaa Piii Kaaa Kuuu Dooo Diii Baaa Buuu Guuu), 20 fehlen', L.teilStopp.gesamt === 35 && L.teilStopp.vorhanden === 15 && L.teilStopp.fehlt.length === 20 && L.teilStopp.da.slice().sort().join() === 'Baaa,Buuu,Diii,Dooo,Guuu,Haaa,Hooo,Huuu,Kaaa,Kuuu,Paaa,Piii,Taaa,Tooo,Tuuu', JSON.stringify(L.teilStopp));
    add('Lücken nach 5.2: alle 15 gedehnten KV mit f, w, r und alle 20 gedehnten VK fehlen, VK normal 9 von 20', L.kvGedehntFWR.gesamt === 15 && L.kvGedehntFWR.vorhanden === 0 && L.vkGedehnt.gesamt === 20 && L.vkGedehnt.vorhanden === 0 && L.vkNormal.gesamt === 20 && L.vkNormal.vorhanden === 9, JSON.stringify([L.kvGedehntFWR.vorhanden, L.vkGedehnt.vorhanden, L.vkNormal.vorhanden]));
    add('Lücken nach 5.2: fehlende KV normal sind genau Fu Wu Pu Hi He Bi Bu', ['Fu', 'Wu', 'Pu', 'Hi', 'He', 'Bi', 'Bu'].sort().join() === L.kvNormalFWR.fehlt.concat(L.kvNormalTHPK.fehlt, L.kvNormalDGB.fehlt).sort().join(), JSON.stringify([L.kvNormalFWR.fehlt, L.kvNormalTHPK.fehlt, L.kvNormalDGB.fehlt]));
    add('Zusammenfassung zählt die Lücken als fehlend (Teilverbindungen 20, gedehnte Verbindungen nicht verschwiegen), Varianten getrennt', b.zusammen.teil.fehlt === 20 && b.zusammen.teil.gesamt === 35 && b.zusammen.teil.vorhanden === 15 && b.zusammen.teil.varianten >= 14 && b.zusammen.silbe.fehlt >= 35, JSON.stringify(b.zusammen.teil));
    const vars = b.zeilen.filter((z) => z.vorhanden && !z.gebraucht).map((z) => z.text);
    add('Bestandsskript findet vorhandene Formen außerhalb der Daten: Eiii. Ommm Ennn Isss Ufff Schaaa Schuuu Mm Ll Nn Ss Ff', ['Eiii.', 'Ommm', 'Ennn', 'Isss', 'Ufff', 'Schaaa', 'Schuuu', 'Mm', 'Ll', 'Nn', 'Ss', 'Ff'].every((t) => vars.indexOf(t) >= 0), vars.join(' '));
    add('Gedehnte Wörter vorhanden (96 Texte, keine fehlt außer Soll-Lücken), Anleitungssätze mit Status und aus der App gefunden', b.zusammen.gedehnt.vorhanden >= 90 && b.anleitung.some((x) => x.status === 'ganz' && x.quelle === 'wunsch') && b.anleitung.filter((x) => x.status === 'ganz' && x.quelle === 'app').length >= 10 && b.anleitung.some((x) => x.status !== 'ganz'), JSON.stringify(b.zusammen.gedehnt) + ' app ' + b.anleitung.filter((x) => x.status === 'ganz' && x.quelle === 'app').length);
    add('Stufenübersicht führt auch gedehnte Verbindungen (g), Teilverbindungen (t, 7a/7b) und gedehnte Wörter (gW, ab 5a) und gibt jede Fehlliste vollständig aus', s('7a').teil.items === 20 && s('7a').teil.fehlt === 10 && s('7b').teil.items === 15 && s('7b').teil.fehlt === 10 && s('2').gedehnt.items === 4 && s('2').gedehnt.fehlt === 0 && s('4b').gedehnt.items === 20 && s('4b').gedehnt.fehlt === 17 && s('4b').gedehnt.fehltListe.indexOf('s:am') >= 0 && s('5a').gedehntWort.items >= 1 && s('5a').gedehntWort.fehlt === 0 && (() => { const txt = bm.drucke(b, ['stufen'], false); return s('4b').gedehnt.fehltListe.every((k) => txt.indexOf(k) >= 0) && s('7a').teil.fehltListe.concat(s('7b').teil.fehltListe).every((k) => txt.indexOf(k) >= 0) && s('4b').fehltListe.every((k) => txt.indexOf(k) >= 0); })(), JSON.stringify([s('7a').teil, s('2').gedehnt, s('5a').gedehntWort.items]));
    // abgelegte Liste (5.2: „legt das Ergebnis als Liste ab“): docs/LAUT-BESTAND.txt, erzeugt mit „node tools/laut-bestand.js > docs/LAUT-BESTAND.txt“
    let datei = '';
    try { datei = fs.readFileSync(path.join(ROOT, 'docs', 'LAUT-BESTAND.txt'), 'utf8').trimEnd(); } catch (e) { /* fehlt */ }
    const jetzt = bm.drucke(b, null, false).split('\n').slice(1).join('\n').trimEnd();
    add('abgelegte Liste docs/LAUT-BESTAND.txt ist aktuell (neu erzeugen: node tools/laut-bestand.js > docs/LAUT-BESTAND.txt)', datei.indexOf('Bestandsliste Lese-Treppe') === 0 && datei.split('\n').slice(1).join('\n') === jetzt, datei ? 'weicht ab' : 'fehlt');
  } catch (e) { add('Bestandsskript läuft', false, e && e.stack); }
  return out;
}

/* ---------------------------------------------------------------- LT.laut mit nachgebauter Audio-Schnittstelle */
/** Nachgebaute Audio-Welt. Optionen: status, runden (lokale Hörprobe), hang (AudioContext startet nicht), enabled, config,
    findNull (find liefert für vorhandene Clips null: das Paket lädt länger als waitMs), findDelay (find braucht so viele ms; mehr als waitMs → null),
    kein Context (LT.sfx.context() liefert null), echtesFind (die echte V.find aus js/core/voice.js, deren Paket-Laden nie oder spät fertig wird),
    ladeNach (ms, nach denen das hängende Paket doch noch lädt). */
function welt({ status = {}, runden = null, hang = false, enabled = true, config = {}, findNull = false, findDelay = 0, keinContext = false, echtesFind = false, ladeNach = 0 } = {}) {
  const { loadVoice } = require(path.join(ROOT, 'tools', 'voice-check.js'));
  const { V: realV, map } = loadVoice();
  const st = { found: [], sources: [], gains: [], spoke: 0, resumes: 0, rates: [] };
  class AC {
    constructor() { this.state = hang ? 'suspended' : 'running'; this.destination = { id: 'dest' }; }
    resume() { st.resumes++; return hang ? new Promise(() => {}) : Promise.resolve(); }
    decodeAudioData(buf, ok) { const b = { duration: 0.4 }; if (ok) ok(b); return Promise.resolve(b); }
    createGain() { const g = { gain: { value: 1 }, connect(n) { g.to = n; } }; st.gains.push(g); return g; }
    createBufferSource() {
      const s = { buffer: null, playbackRate: { value: 1 }, started: false, stopped: false, connect(n) { s.to = n; }, start() { s.started = true; setTimeout(() => { if (s.onended) s.onended(); }, 5); }, stop() { s.stopped = true; } };
      st.sources.push(s);
      return s;
    }
  }
  const ctxAudio = new AC();
  const win = { LT: {}, atob: (s) => Buffer.from(s, 'base64').toString('binary'), setTimeout, clearTimeout, Promise, console, Math };
  win.window = win;
  win.speechSynthesis = { speak() { st.spoke++; }, cancel() {} };
  win.SpeechSynthesisUtterance = function () { st.spoke++; };
  win.LT.speech = { say() { st.spoke++; return Promise.resolve(); } };
  win.LT.sfx = { context: () => (keinContext ? null : ctxAudio) };
  win.LT.store = { get: (k, d) => (k === 'lesenHoerprobe' && runden ? { v: 1, runden } : d), set() {}, remove() {} };
  win.LT.voice = {
    enabled, map, hash: realV.hash, key: realV.key,
    async find(t, waitMs = 3000) {
      st.found.push(t);
      if (findNull) return null;
      if (findDelay) { await new Promise((r) => setTimeout(r, Math.min(findDelay, waitMs))); if (findDelay > waitMs) return null; }
      return map[realV.hash(realV.key(t))] ? { h: realV.hash(realV.key(t)), b64: 'AAAA' } : null;
    },
    stop() {},
    play() { st.spoke++; return Promise.resolve(false); },
  };
  const ctx = vm.createContext(win);
  if (echtesFind) {
    // die echte LT.voice: ihr Paket (js/voice/*.js) lädt nie (hängt) oder erst nach ladeNach ms; find() wartet höchstens waitMs
    win.document = { currentScript: null, createElement: () => ({}), head: { appendChild() {} } };
    win.navigator = {};
    vm.runInContext(fs.readFileSync(path.join(ROOT, 'js/core/voice.js'), 'utf8'), ctx);
    const V = win.LT.voice;
    V.map = map;
    V.enabled = true;
    st.loads = 0;
    V.load = (name) => { st.loads++; const p = V.packs[name] || (V.packs[name] = {}); if (!p.promise) p.promise = new Promise((res) => { if (ladeNach) setTimeout(() => { p.clips = new Proxy({}, { get: () => 'AAAA' }); res(true); }, ladeNach); }); return p.promise; };
    const orig = V.find;
    V.find = function (t, waitMs) { st.found.push(t); return orig.call(V, t, waitMs); };
    V.play = () => { st.spoke++; return Promise.resolve(false); };
  }
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'js/data/lesen-audio.js'), 'utf8'), ctx);
  Object.assign(win.LT.lesenAudio.STATUS, status);
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'js/core/laut.js'), 'utf8'), ctx);
  Object.assign(win.LT.laut.config, config);
  return { L: win.LT.laut, A: win.LT.lesenAudio, st, win };
}

async function unit() {
  const out = [];
  const add = (n, ok, r) => out.push(res('LT.laut: ' + n, ok, r));
  const near = (a, b) => Math.abs(a - b) < 0.01;

  // Standard: nur „geprueft“ wird gespielt
  let w = welt();
  let ok = await w.L.play('g:m', 'l');
  add('ohne Prüfergebnis (ungeprueft) bleibt es still: false, nichts gespielt, nichts gesprochen, nichts gesucht', ok === false && !w.st.sources.length && !w.st.spoke && !w.st.found.length, JSON.stringify(w.st.found));
  add('bereit() ist ohne Prüfung false, erlaubt() auch', w.L.bereit('g:m', 'l') === false && w.L.erlaubt('Mmm') === false && w.L.status('Mmm') === 'ungeprueft', '');
  w = welt({ status: { Mmm: 'geprueft' } });
  ok = await w.L.play('g:m', 'l');
  add('geprueft: spielt genau einen Clip (Text „Mmm“), true', ok === true && w.st.sources.length === 1 && w.st.sources[0].started && w.st.found.join() === 'Mmm', JSON.stringify(w.st.found));
  add('Quelle → Verstärker → Ausgang (kein direkter Weg), kein Tempo (playbackRate bleibt 1)', w.st.sources[0].to === w.st.gains[0] && w.st.gains[0].to && w.st.gains[0].to.id === 'dest' && w.st.sources[0].playbackRate.value === 1, '');
  add('ohne Pegeleintrag ist die Verstärkung 1 (0 dB)', near(w.st.gains[0].gain.value, 1) && w.L.bereit('g:m', 'l') === true, String(w.st.gains[0].gain.value));
  add('nie Gerätestimme: nichts gesprochen', w.st.spoke === 0, String(w.st.spoke));

  // Pegel
  w = welt({ status: { 'Ssss.': 'geprueft' } });
  ok = await w.L.playText('Ssss.');
  const db = w.A.PEGEL_DB['Ssss.'];
  add(`Lautstärke-Ausgleich: „Ssss.“ wird um ${db} dB verstärkt (Faktor ${Math.pow(10, db / 20).toFixed(2)})`, ok && near(w.st.gains[0].gain.value, Math.pow(10, db / 20)) && w.st.gains[0].gain.value > 3, String(w.st.gains[0] && w.st.gains[0].gain.value));
  add('gainDb: Grenzen (−12 bis +18 dB) und unbekannte Texte 0 dB', w.L.gainDb('gibt es nicht') === 0 && (() => { w.A.PEGEL_DB.X1 = 99; w.A.PEGEL_DB.X2 = -99; return w.L.gainDb('X1') === 18 && w.L.gainDb('X2') === -12; })(), '');

  // Mehrere Formen: Vorzugsreihenfolge und Sperrliste
  w = welt({ status: { Sss: 'falsch', 'Ssss.': 'geprueft' } });
  ok = await w.L.play('g:s', 'l');
  add('Sperrliste: erste Form „falsch“, zweite „geprueft“ → die zweite wird gespielt', ok === true && w.st.found.join() === 'Ssss.', w.st.found.join());
  w = welt({ status: { Sss: 'falsch', 'Ssss.': 'falsch', Ss: 'falsch' }, config: { ungeprueft: true, unsauber: true } });
  ok = await w.L.play('g:s', 'l');
  const ok2 = await w.L.playText('Sss');
  add('Sperrliste: „falsch“ wird nie gespielt, auch nicht mit ungeprueft und unsauber erlaubt', ok === false && ok2 === false && !w.st.sources.length && !w.st.found.length && !w.st.spoke, JSON.stringify(w.st.found));
  w = welt({ status: { Sss: 'gesperrt' }, config: { ungeprueft: true } });
  add('„gesperrt“ (Konzept 5.5) gilt wie „falsch“', w.L.status('Sss') === 'falsch' && (await w.L.playText('Sss')) === false, '');
  w = welt({ status: { Sss: 'falsch' } });
  ok = await w.L.playText('Sss', { pruef: true });
  add('Hörprobe (pruef) darf auch gesperrte Clips abspielen, damit man sie erneut hören kann', ok === true && w.st.found.join() === 'Sss', '');

  // Status ungeprueft / unsauber konfigurierbar
  w = welt({ config: { ungeprueft: true } });
  ok = await w.L.play('s:ma', 'n');
  add('config.ungeprueft: ungeprüfte Clips werden gespielt', ok === true && w.st.sources.length === 1 && w.L.bereit('s:ma', 'n') === false, 'bereit bleibt streng: ' + w.L.bereit('s:ma', 'n'));
  w = welt({ status: { 'Ma.': 'unsauber', Ma: 'unsauber' } });
  add('unsauber wird standardmäßig nicht gespielt', (await w.L.play('s:ma', 'n')) === false && !w.st.sources.length, '');
  w = welt({ status: { 'Ma.': 'unsauber', Ma: 'unsauber' }, config: { unsauber: true } });
  add('config.unsauber erlaubt ihn, bereit() (streng) nie', (await w.L.play('s:ma', 'n')) === true && w.L.bereit('s:ma', 'n') === false, '');

  // Fehlendes
  w = welt({ config: { ungeprueft: true } });
  const nicht = [await w.L.play('s:al', 'n'), await w.L.play('s:ma', 'x'), await w.L.play('s:gibtesnicht', 'n'), await w.L.playText('Dieser Text ist nie aufgenommen worden'), await w.L.playText('')];
  add('fehlender Clip, unbekanntes Item, unbekannte Art, fehlender Text: immer false, nichts gespielt oder gesprochen', nicht.every((x) => x === false) && !w.st.sources.length && !w.st.spoke, JSON.stringify(nicht));
  w = welt({ status: { 'Ma.': 'geprueft' }, enabled: false });
  add('natürliche Stimme aus (Gerätestimme gewählt): still, nie die Gerätestimme', (await w.L.play('s:ma', 'n')) === false && !w.st.spoke && !w.st.sources.length, '');
  w = welt({ status: { 'Ma.': 'geprueft' }, hang: true });
  const t0 = Date.now();
  ok = await w.L.play('s:ma', 'n');
  add('Audio startet nicht (iOS ohne Geste): nach höchstens 0,7 s false, nichts gesprochen, kein Warten ohne Ende', ok === false && Date.now() - t0 < 1500 && !w.st.spoke, `${Date.now() - t0} ms`);
  w = welt({ status: { 'Ma.': 'geprueft' } });
  ok = await w.L.play('s:ma', 'n', { isCurrent: () => false });
  add('isCurrent() false (Aufgabe schon weiter): nichts abspielen', ok === false && !w.st.sources.length, '');

  // Ladeverzögerung, fehlender AudioContext, hängendes Paket: auch dort nie die Gerätestimme, nichts gespielt, auch später nicht
  const warte = (ms) => new Promise((r) => setTimeout(r, ms));
  w = welt({ status: { 'Ma.': 'geprueft' } });
  ok = await w.L.play('s:ma', 'n', { waitMs: 500 });
  add('Gegenprobe: ohne Verzögerung spielt der geprüfte Clip (die Nachbauten unten liefern also nicht immer null)', ok === true && w.st.sources.length === 1 && w.st.found.join() === 'Ma.', JSON.stringify(w.st.found));
  w = welt({ status: { 'Ma.': 'geprueft' }, findNull: true });
  ok = await w.L.play('s:ma', 'n', { waitMs: 20 });
  await warte(60);
  add('Paket lädt zu lange (find liefert null für einen vorhandenen, geprüften Clip): false, nichts gespielt, nichts gesprochen, auch später nicht', ok === false && !w.st.sources.length && w.st.spoke === 0 && w.st.found.length === 1, JSON.stringify([ok, w.st.sources.length, w.st.spoke]));
  w = welt({ status: { 'Ma.': 'geprueft' }, findDelay: 250 });
  const t1 = Date.now();
  ok = await w.L.play('s:ma', 'n', { waitMs: 30 });
  const dauer = Date.now() - t1;
  await warte(350);
  add('Verzögerung über waitMs: nach waitMs false, auch nach dem späten Eintreffen des Clips nichts gespielt und nichts gesprochen', ok === false && dauer < 200 && !w.st.sources.length && w.st.spoke === 0, JSON.stringify([ok, dauer, w.st.sources.length, w.st.spoke]));
  w = welt({ status: { 'Ma.': 'geprueft' }, findDelay: 20 });
  ok = await w.L.play('s:ma', 'n', { waitMs: 500 });
  add('Verzögerung unter waitMs: der Clip wird gespielt', ok === true && w.st.sources.length === 1 && w.st.spoke === 0, JSON.stringify([ok, w.st.sources.length]));
  w = welt({ status: { 'Ma.': 'geprueft', Mmm: 'geprueft' }, keinContext: true });
  const keinCtx = [await w.L.play('s:ma', 'n'), await w.L.playText('Mmm'), await w.L.playText('Ma.', { pruef: true })];
  await warte(30);
  add('kein AudioContext (LT.sfx.context() liefert null): immer false, nichts gespielt, nichts gesprochen, kein Clip gesucht', keinCtx.every((x) => x === false) && !w.st.sources.length && w.st.spoke === 0 && !w.st.found.length, JSON.stringify([keinCtx, w.st.sources.length, w.st.spoke, w.st.found]));
  w = welt({ status: { 'Ma.': 'geprueft' }, echtesFind: true });
  const t2 = Date.now();
  ok = await w.L.play('s:ma', 'n', { waitMs: 40 });
  await warte(150);
  add('echte LT.voice.find mit hängendem Paket (V.load wird nie fertig): nach waitMs false, nichts gespielt, nichts gesprochen, auch später nicht', ok === false && Date.now() - t2 < 1500 && w.st.loads >= 1 && !w.st.sources.length && w.st.spoke === 0, JSON.stringify([ok, w.st.loads, w.st.sources.length, w.st.spoke]));
  w = welt({ status: { 'Ma.': 'geprueft' }, echtesFind: true, ladeNach: 150 });
  ok = await w.L.play('s:ma', 'n', { waitMs: 30 });
  await warte(300);
  const nachLaden = w.st.sources.length;
  const spaeter = await w.L.play('s:ma', 'n', { waitMs: 30 });
  add('echte LT.voice.find mit spät ladendem Paket: der erste Aufruf bleibt still (false), das späte Laden spielt nichts nach, erst ein neuer Aufruf spielt', ok === false && nachLaden === 0 && w.st.spoke === 0 && spaeter === true && w.st.sources.length === 1, JSON.stringify([ok, nachLaden, spaeter, w.st.sources.length, w.st.spoke]));

  // Allein-Logik der Stufen 1 bis 4b (5.5 Stufe 3): vorhanden UND geprüft, sonst „nur Tandem“ – freigegeben nur über LT.laut.bereit()
  {
    const { D, A } = ladeDaten();
    const bedarf = [];
    D.laute.filter((l) => ['1', '3', '4a'].indexOf(l.stufe) >= 0 && !l.nurTandem).forEach((l) => bedarf.push([l.key, 'l', 'Laut']));
    D.silben.filter((x) => ['2', '3', '4a', '4b'].indexOf(x.stufe) >= 0 && !x.nurTandem).forEach((x) => bedarf.push([x.key, 'n', 'Silbe']));
    D.silben.filter((x) => ['2', '3', '4a'].indexOf(x.stufe) >= 0 && x.gedehnt && !x.nurTandem).forEach((x) => bedarf.push([x.key, 'g', 'Rutsche/H3']));
    const G = (r, ...xs) => xs.map((x) => ({ b: 'o', u: 'r' })).slice(0, r);
    w = welt();
    const ohne = bedarf.filter(([k, a]) => w.L.bereit(k, a));
    const ohneZ = bedarf.filter(([k, a]) => !(A.ZUORDNUNG[k] && A.ZUORDNUNG[k][a] && A.ZUORDNUNG[k][a].length));
    add(`Allein-Logik: ohne Hörprobe ist keiner der ${bedarf.length} Clips der Stufen 1 bis 4b (Laute, Silben, Rutsche/H3 in 2 bis 4a) freigegeben, bereit() ist überall false (rot, solange STATUS leer ist)`, bedarf.length >= 50 && !ohne.length && w.L.bereit('s:ma', 'g') === false, ohne.slice(0, 3).join(' '));
    add('Allein-Logik: jeder dieser Clips ist vorhanden (hat einen Text in der Zuordnung), sonst wäre das Item „nur Tandem“', !ohneZ.length, ohneZ.slice(0, 5).map((x) => x.join(':')).join(' | '));
    const alleRunden = (anzahl) => { const r = {}; bedarf.forEach(([k, a]) => { r[A.ZUORDNUNG[k][a][0]] = G(anzahl, 1, 2); }); return r; };
    w = welt({ runden: alleRunden(1) });
    add('Allein-Logik: nach EINEM guten Durchgang ist noch kein Clip freigegeben (zwei sind nötig)', bedarf.every(([k, a]) => w.L.bereit(k, a) === false), '');
    w = welt({ runden: alleRunden(2) });
    const bereit2 = bedarf.filter(([k, a]) => !w.L.bereit(k, a));
    add('Allein-Logik: nach zwei guten Durchgängen ist jeder Clip freigegeben (bereit() true, play() spielt ihn)', !bereit2.length && (await w.L.play('s:mo', 'g')) === true, bereit2.slice(0, 3).join(' '));
    w = welt({ runden: alleRunden(2), config: { ungeprueft: true, unsauber: true } });
    add('Allein-Logik: bereit() bleibt streng (nur geprueft), auch wenn ungeprueft und unsauber erlaubt sind; die fehlenden gedehnten VK (4b, zum Beispiel „Aaammm.“) bleiben „nur Tandem“', w.L.bereit('s:am', 'g') === false && w.L.texte('s:am', 'g').length === 0, '');
  }

  // Export und Import der Hörprobe (js/core/hoerprobe.js, in der Sandbox ohne Oberfläche)
  {
    const hp = (runden0) => {
      const box = { d: runden0 ? { v: 1, runden: JSON.parse(JSON.stringify(runden0)) } : null };
      const win = { LT: {}, console };
      win.window = win;
      win.LT.util = { el: () => ({}) };
      win.LT.store = { get: (k, d) => (box.d ? JSON.parse(JSON.stringify(box.d)) : d), set: (k, v) => { box.d = JSON.parse(JSON.stringify(v)); }, remove: () => { box.d = null; } };
      const c = vm.createContext(win);
      vm.runInContext(fs.readFileSync(path.join(ROOT, 'js/data/lesen-audio.js'), 'utf8'), c);
      vm.runInContext(fs.readFileSync(path.join(ROOT, 'js/core/hoerprobe.js'), 'utf8'), c);
      return { H: win.LT.hoerprobe, A: win.LT.lesenAudio, box };
    };
    let x = hp();
    const gut = { b: 'o', u: 'r' };
    x.H.addRunde('Mmm', gut);
    x.H.addRunde('Mmm', gut);
    const ts = x.H.load().runden.Mmm.map((r) => r.t);
    add('addRunde: jeder Durchgang eines Clips hat einen eigenen, aufsteigenden Zeitstempel (auch im selben Augenblick)', ts.length === 2 && ts[1] > ts[0], ts.join());
    const exp = x.H.exportText();
    const ex = JSON.parse(exp.slice(exp.indexOf('{')));
    add('Export enthält die Zeitstempel der Durchgänge', ex.clips[0].runden.length === 2 && ex.clips[0].runden.every((r) => typeof r.t === 'number'), JSON.stringify(ex.clips[0].runden));
    x.H.reset();
    let r = x.H.importText(exp);
    add('Wiederherstellen: ein Clip mit zwei gleich guten Durchgängen kommt mit beiden zurück und bleibt „geprueft“ (nicht auf einen Durchgang geschrumpft)', r.ok && r.neu === 2 && x.H.load().runden.Mmm.length === 2 && x.H.statusVon({ t: 'Mmm' }) === 'geprueft', JSON.stringify(r) + JSON.stringify(x.H.load().runden.Mmm));
    r = x.H.importText(exp);
    add('Zweimal importieren erzeugt keine Doppelten (neu 0, weiter zwei Durchgänge)', r.ok && r.neu === 0 && x.H.load().runden.Mmm.length === 2, JSON.stringify(r));
    // ganzer Durchlauf: alle Clips zwei gute Durchgänge, exportieren, löschen, importieren: Fortschritt gleich
    x = hp();
    x.A.HOERPROBE.forEach((e) => { x.H.addRunde(e.t, gut); x.H.addRunde(e.t, gut); });
    const f0 = x.H.fortschritt();
    const exAll = x.H.exportText();
    x.H.reset();
    const leer = x.H.fortschritt();
    r = x.H.importText(exAll);
    const f1 = x.H.fortschritt();
    add(`ganzer Durchlauf (${f0.gesamt} Clips, je zwei Durchgänge): Export, Löschen, Import → fortschritt() gleich, geprueft == gesamt, nichts offen`, f0.geprueft === f0.gesamt && leer.geprueft === 0 && f1.geprueft === f1.gesamt && f1.offen === 0 && f1.gehoert === f0.gesamt && r.neu === 2 * f0.gesamt && JSON.stringify([f1.geprueft, f1.unsauber, f1.falsch, f1.offen, f1.durchgaengeOffen]) === JSON.stringify([f0.geprueft, f0.unsauber, f0.falsch, f0.offen, f0.durchgaengeOffen]), JSON.stringify([f0.geprueft, f1.geprueft, f1.offen, r.neu]));
    add('derselbe Durchlauf: jeder Clip hat danach genau zwei Durchgänge, jeder kritische Clip (alle Laute, alle rückwärts gesprochenen Silben) ist wieder „geprueft“', x.A.HOERPROBE.every((e) => (x.H.load().runden[e.t] || []).length === 2) && x.A.HOERPROBE.filter((e) => e.krit).every((e) => x.H.statusVon(e) === 'geprueft'), '');
    // Zusammenführen: ein lokaler Durchgang, im Text zwei (der lokale ist darunter): genau einer kommt dazu
    const eins = hp();
    eins.H.addRunde('Ma.', gut);
    const t1x = eins.H.load().runden['Ma.'][0].t;
    const zwei = hp();
    zwei.H.importText(eins.H.exportText());
    zwei.H.addRunde('Ma.', gut);
    const z2 = zwei.H.exportText();
    r = eins.H.importText(z2);
    add('Zusammenführen: lokal ein Durchgang, im Text zwei (einer davon derselbe): genau der fehlende kommt dazu, der gemeinsame wird nicht doppelt', r.ok && r.neu === 1 && eins.H.load().runden['Ma.'].length === 2 && eins.H.load().runden['Ma.'].filter((q) => q.t === t1x).length === 1, JSON.stringify(r));
    // zwei Geräte, je ein guter Durchgang: zusammen zwei
    const ga = hp(), gb = hp();
    ga.H.addRunde('Mmm', gut);
    const tb = ga.H.load().runden.Mmm[0].t + 5;
    gb.H.save({ v: 1, runden: { Mmm: [{ b: 'o', u: 'r', t: tb }] } });
    r = ga.H.importText(gb.H.exportText());
    add('Zusammenführen von zwei Geräten mit je einem guten Durchgang (gleiche Bewertung, andere Zeit): zusammen zwei, „geprueft“', r.neu === 1 && ga.H.statusVon({ t: 'Mmm' }) === 'geprueft', JSON.stringify(r));
    // ältere Sicherung ohne Zeitstempel: nach Anzahl
    x = hp();
    x.H.addRunde('Mmm', gut);
    x.H.addRunde('Mmm', gut);
    x.H.addRunde('Ma.', { b: 'x', u: 'r', p: 'na' });
    const alt = JSON.parse(x.H.exportText().slice(x.H.exportText().indexOf('{')));
    alt.clips.forEach((c) => c.runden.forEach((q) => { delete q.t; }));
    const altText = JSON.stringify(alt);
    x.H.reset();
    r = x.H.importText(altText);
    const r2 = x.H.importText(altText);
    add('Sicherung ohne Zeitstempel (älteres Format): ein Clip mit zwei gleichen Durchgängen kommt mit beiden zurück, nochmal importieren ergänzt nichts', r.neu === 3 && r2.neu === 0 && x.H.load().runden.Mmm.length === 2 && x.H.load().runden['Ma.'][0].p === 'na', JSON.stringify([r, r2]));
    const teil = hp({ Mmm: [{ b: 'o', u: 'r', t: 5 }] });
    r = teil.H.importText(altText);
    add('Sicherung ohne Zeitstempel in einen Stand mit einem gleichen Durchgang: genau einer wird ergänzt', r.neu === 2 && teil.H.load().runden.Mmm.length === 2, JSON.stringify(r));
    r = hp().H.importText(JSON.stringify({ app: 'lernwelt-hoerprobe', clips: [{ t: 'Gibt es nicht', runden: [{ b: 'o', u: 'r' }] }, { t: 'Mmm', runden: [{ b: 'q', u: 'r' }, null, { b: 'o', u: 'r', t: -3 }] }] }));
    add('unbekannte Clips und ungültige Durchgänge im Text werden übersprungen', r.ok && r.neu === 1, JSON.stringify(r));
  }

  // stop
  w = welt({ status: { 'Ma.': 'geprueft' } });
  const p = w.L.play('s:ma', 'n');
  await new Promise((r) => setTimeout(r, 1));
  w.L.stop();
  await p;
  add('stop() hält den laufenden Clip an', w.st.sources.length === 1 && w.st.sources[0].stopped === true, '');

  // lokale Hörprobe
  const R = (...xs) => xs.map((x) => ({ b: x[0], u: x[1] }));
  w = welt({ runden: { Mmm: R(['o', 'r'], ['o', 'r']), 'Ssss.': R(['o', 'f']), 'Ma.': R(['x', 'r']) } });
  add('lokale Hörprobe: zwei gute Durchgänge eines kritischen Clips = geprueft (spielbar), falsch/Verwechslung sperren', w.L.status('Mmm') === 'geprueft' && w.L.status('Ssss.') === 'falsch' && w.L.status('Ma.') === 'unsauber' && (await w.L.play('g:m', 'l')) === true, [w.L.status('Mmm'), w.L.status('Ssss.'), w.L.status('Ma.')].join());
  w = welt({ status: { Mmm: 'geprueft' }, runden: { Mmm: R(['o', 'f']) } });
  add('die strengere Aussage gewinnt: Datei „geprueft“, lokal „falsch“ → falsch, wird nicht gespielt', w.L.status('Mmm') === 'falsch' && (await w.L.playText('Mmm')) === false, w.L.status('Mmm'));
  w = welt({ status: { Mmm: 'falsch' }, runden: { Mmm: R(['o', 'r'], ['o', 'r']) } });
  add('Datei „falsch“ bleibt gesperrt, auch wenn lokal alles gut war', w.L.status('Mmm') === 'falsch' && (await w.L.playText('Mmm')) === false, '');
  add('Eintrag in der Zuordnung: texte() gibt eine Kopie, unbekannt leer', (() => { const t = w.L.texte('g:s', 'l'); t.push('x'); return w.L.texte('g:s', 'l').length === w.A.ZUORDNUNG['g:s'].l.length && w.L.texte('g:s', 'l').length >= 2 && w.L.texte('zz', 'l').length === 0; })(), '');
  return out;
}

/* ---------------------------------------------------------------- Hörprobe im Browser */
async function openHoerprobe(page) {
  await page.evaluate(() => { window.LT.app.screen = null; window.LT.app.showHome(); });
  await page.waitForSelector('button[aria-label="Elternbereich"]');
  await page.click('button[aria-label="Elternbereich"]');
  const answer = await page.getAttribute('.overlay.gate', 'data-answer');
  await page.fill('.gate-input', answer);
  await page.press('.gate-input', 'Enter');
  await page.waitForSelector('.parents');
  await page.click('.parents .tab:has-text("Lesen lernen")');
  await page.waitForSelector('[data-lesen="hoerprobe"]');
}

async function ablauf(env, { boot }) {
  const out = [];
  const add = (n, ok, r) => out.push(res('Hörprobe: ' + n, ok, r));
  const page = await boot(env);
  await page.evaluate(() => {
    // Ton nachgebaut: die Hörprobe ruft LT.laut.playText; hier wird nur mitgeschrieben (kein Audio-Kontext im Test)
    window.__played = []; window.__dev = [];
    LT.speech.on('start', (t) => window.__dev.push(t));
    window.__speak = 0;
    window.__resetSpeech = () => { window.__dev.length = 0; window.__speak = 0; };
    if (window.speechSynthesis) window.speechSynthesis.speak = function () { window.__speak++; };
    LT.laut.playText = async (t, o) => { window.__played.push([t, !!(o && o.pruef)]); return true; };
  });
  await openHoerprobe(page);
  const r = await page.evaluate(async () => {
    const LT = window.LT, A = LT.lesenAudio, H = LT.hoerprobe;
    const q = (s) => document.querySelector(s), qa = (s) => [...document.querySelectorAll(s)];
    const wait = (ms) => new Promise((x) => setTimeout(x, ms));
    const o = {};
    window.__resetSpeech(); // Begrüßungen von Startseite und Elterntor gehören nicht zur Hörprobe
    const total = A.HOERPROBE.length;
    const queue0 = H.warteschlange('weiter');
    o.queueLen = queue0.length;
    o.cardText = q('[data-lesen="hoerprobe"]').textContent;
    o.cardBtn = q('.hp-open').textContent;
    o.keyGlobal = LT.store.isGlobal('lesenHoerprobe');
    q('.hp-open').click();
    await wait(50);
    o.start = !!q('[data-hp="start"]');
    o.startCount = q('.hp-count').textContent;
    o.blocks = qa('.hp-block').length;
    o.nBlocks = A.BLOECKE.length;
    o.saveCard = !!q('[data-hp="sichern"]');
    o.startAll = qa('.hp-intro, .hp-progress, .hp-blocks').map((n) => n.textContent).join(' ');
    o.stufenKnopf = q('.hp-stufen') && q('.hp-stufen').textContent;
    // Start
    q('.hp-go').click();
    await wait(30);
    const clip = () => q('[data-hp="clip"]');
    o.step0 = clip() && clip().dataset.step;
    const first = queue0[0];
    o.autoplay = window.__played.slice();
    o.pruefFlag = window.__played.length && window.__played[0][1];
    o.opts = qa('.hp-opt').map((b) => b.textContent);
    // Blind: nichts im Clip-Bereich außer den vier Antworten darf Text, Lösung, Beispielwort oder den Namen des Blocks nennen
    const blockName = A.BLOECKE.filter((b) => b.id === first.b)[0].name;
    const copy = clip().cloneNode(true);
    copy.querySelectorAll('.hp-opt').forEach((n) => n.remove());
    const ohneAntworten = copy.textContent;
    const wortGrenze = (txt, w) => new RegExp('(^|[^a-zäöüß])' + w.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '($|[^a-zäöüß])').test(txt.toLowerCase());
    o.noTextBefore = clip().textContent.indexOf(first.t) < 0 && !q('.hp-soll') && !q('.hp-where');
    o.noLeakText = !wortGrenze(ohneAntworten, first.soll) && ohneAntworten.indexOf(first.t) < 0 && ohneAntworten.indexOf(blockName) < 0 && ohneAntworten.indexOf(first.b) < 0 && (!first.bsp || ohneAntworten.indexOf(first.bsp) < 0) && !/Stufe|Block|Laute|Silben/.test(ohneAntworten);
    o.pageHasBlockName = document.body.textContent.indexOf(blockName) >= 0;
    const leak = [];
    clip().querySelectorAll('*').forEach((n) => {
      [...n.attributes].forEach((a) => {
        if (a.name === 'data-opt' || a.name === 'class' || a.name === 'type' || a.name === 'style') return;
        if (/^(aria-|title$|alt$|value$|data-)/.test(a.name)) {
          const v = a.value;
          if (wortGrenze(v, first.soll) || v.indexOf(first.t) >= 0 || v.indexOf(blockName) >= 0 || (first.bsp && v.indexOf(first.bsp) >= 0)) leak.push(n.tagName + '[' + a.name + '=' + v + ']');
        }
      });
    });
    o.leakAttrs = leak;
    // alle vier Antworten tragen dieselben Attribute (nichts markiert die richtige Taste) und haben keine Beschriftung außer dem Text
    const optAttrs = qa('.hp-opt').map((b) => [...b.attributes].map((a) => a.name).filter((n) => n !== 'data-opt').sort().join(','));
    o.optAttrsEqual = new Set(optAttrs).size === 1 && !optAttrs[0].split(',').some((n) => /^aria-|^title$/.test(n));
    o.optTextOnly = qa('.hp-opt').every((b) => b.children.length === 0 && b.textContent.trim().length > 0);
    o.firstT = first.t;
    o.firstSoll = first.soll;
    // richtig antworten, Klingt richtig
    qa('.hp-opt').filter((b) => b.dataset.opt === first.soll)[0].click();
    await wait(20);
    o.step1 = clip().dataset.step;
    o.reveal = q('.hp-reveal') && q('.hp-reveal').textContent;
    o.revealOk = q('.hp-reveal.ok') !== null;
    q('.hp-verd.good').click();
    await wait(30);
    o.saved1 = JSON.parse(JSON.stringify(LT.store.get('lesenHoerprobe', null) || {}));
    o.nextPlayed = window.__played[window.__played.length - 1][0];
    o.expectNext = queue0[1].t;
    // zweiter Clip: falsch antworten und „Falsch“
    const second = queue0[1];
    o.differentKeys = first.k !== second.k;
    const wrong = qa('.hp-opt').filter((b) => b.dataset.opt !== second.soll)[0];
    wrong.click();
    await wait(20);
    o.revealBad = q('.hp-reveal.bad') !== null;
    q('.hp-verd.bad').click();
    await wait(30);
    const st = LT.store.get('lesenHoerprobe', null);
    o.saved2 = st.runden[second.t];
    o.status2 = LT.laut.status(second.t);
    LT.laut.config.ungeprueft = true;
    o.blocked2 = LT.laut.erlaubt(second.t) === false;
    LT.laut.config.ungeprueft = false;
    // Pause → Übersicht mit Fortschritt
    qa('.hp-nav .p-btn').filter((b) => /Pause/.test(b.textContent))[0].click();
    await wait(30);
    o.count2 = q('.hp-count').textContent;
    o.bad = q('[data-hp="auffaellig"]') && q('[data-hp="auffaellig"]').textContent;
    // Export
    qa('.hp-save .p-btn').filter((b) => /Text anzeigen/.test(b.textContent))[0].click();
    await wait(20);
    const txt = q('.hp-text').value;
    o.exportHead = txt.split('\n')[0];
    const json = JSON.parse(txt.slice(txt.indexOf('{')));
    o.exportClips = json.clips.map((c) => [c.t, c.status, c.runden.length]).sort((a, b) => (a[0] === first.t ? -1 : b[0] === first.t ? 1 : 0));
    o.exportSum = json.summary;
    // Löschen und Wiederherstellen
    const ta = q('.hp-text');
    qa('.hp-save .p-btn').filter((b) => /Alles löschen/.test(b.textContent))[0].click();
    await wait(30);
    qa('.overlay.ask .p-btn').filter((b) => /Löschen/.test(b.textContent))[0].click();
    await wait(60);
    o.afterReset = LT.store.get('lesenHoerprobe', null);
    o.countReset = q('.hp-count').textContent;
    q('.hp-text').value = txt;
    qa('.hp-save .p-btn').filter((b) => /wiederherstellen/.test(b.textContent))[0].click();
    await wait(40);
    o.countRestored = q('.hp-count').textContent;
    o.restoredStatus = [LT.laut.status(first.t), LT.laut.status(second.t)];
    // Zweimal importieren: keine Doppelten
    q('.hp-text').value = txt;
    qa('.hp-save .p-btn').filter((b) => /wiederherstellen/.test(b.textContent))[0].click();
    await wait(40);
    o.runden2x = LT.store.get('lesenHoerprobe', null).runden[first.t].length;
    // Unsinn importieren
    q('.hp-text').value = 'das ist kein ergebnis';
    qa('.hp-save .p-btn').filter((b) => /wiederherstellen/.test(b.textContent))[0].click();
    await wait(20);
    o.garbage = q('.hp-msg').textContent;
    q('.hp-text').value = '{"app":"anderes","clips":[]}';
    qa('.hp-save .p-btn').filter((b) => /wiederherstellen/.test(b.textContent))[0].click();
    await wait(20);
    o.garbage2 = q('.hp-msg').textContent;
    return o;
  });
  const lt = r.firstT;
  add('Karte im Tab „Lesen lernen“ mit Knopf, Speicher ist geräteweit (kein Kinder-Schlüssel)', /Hörprobe/.test(r.cardText) && /öffnen/.test(r.cardBtn) && r.keyGlobal === true, r.cardBtn + ' ' + r.keyGlobal);
  add('Zeitangaben stimmen und sind einheitlich: erste vier Stufen etwa 50 Minuten (102 Clips × 2 Durchgänge × 15 s), alle Stufen etwa 2,5 Stunden (282 Clips); Eltern sehen keine Kennungen 4a/4b, der Knopf heißt „Nur die ersten vier Stufen“',
    /etwa 50 Minuten/.test(r.cardText) && /etwa 2,5 Stunden/.test(r.cardText) && /noch etwa 50 Minuten/.test(r.cardText) && /etwa 2,5 Stunden/.test(r.startAll) && /etwa 50 Minuten/.test(r.startAll) && !/4[ab]/.test(r.cardText + ' ' + r.startAll) && /^Nur die ersten vier Stufen \(102 Clips, etwa 50 Minuten\)/.test(r.stufenKnopf || ''),
    JSON.stringify([r.cardText.slice(0, 400), r.stufenKnopf]));
  add('Startseite: 0 Clips gehört von Gesamtzahl, Blöcke aufgelistet, Karte „Ergebnis sichern“', r.start && /^0 von \d+ Clips gehört/.test(r.startCount) && r.blocks === r.nBlocks && r.saveCard, `${r.startCount} / ${r.blocks}`);
  add('erster Clip ist ein Clip des wichtigsten Blocks (Block 1) und läuft sofort, als Hörprobe-Aufruf (pruef)', r.step0 === 'hoeren' && r.autoplay.length === 1 && r.autoplay[0][0] === lt && r.pruefFlag === true && r.queueLen === 384, JSON.stringify(r.autoplay) + ' ' + r.queueLen);
  add('Blindprobe: vier Antworten, der Clip-Text und die Lösung sind vor der Wahl nicht zu sehen', r.opts.length === 4 && r.opts.indexOf(r.firstSoll) >= 0 && r.noTextBefore, JSON.stringify(r.opts));
  add('Blindprobe ist blind: im Clip-Bereich (außer den Antworten) steht weder Lösung noch Aufnahmetext noch Beispielwort noch Blockname, und die Seite nennt den Block nicht', r.noLeakText && !r.pageHasBlockName, String(r.noLeakText) + String(r.pageHasBlockName));
  add('Blindprobe ist blind: kein aria-, title-, alt-, value- oder data-Attribut (außer data-opt) verrät Lösung, Text oder Block, und die vier Antwort-Tasten tragen dieselben Attribute und nur Text', r.leakAttrs.length === 0 && r.optAttrsEqual && r.optTextOnly, JSON.stringify(r.leakAttrs) + r.optAttrsEqual + r.optTextOnly);
  add('Antwort wählen deckt auf: richtig erkannt, dann „Klingt richtig“ speichert { b: o, u: r } sofort im Eltern-Speicher', r.step1 === 'urteil' && r.revealOk && /Richtig erkannt/.test(r.reveal) && JSON.stringify(r.saved1.runden[lt].map((x) => [x.b, x.u])) === '[["o","r"]]', JSON.stringify(r.saved1));
  add('danach läuft der nächste Clip der Warteschlange, und er hat einen anderen Schlüssel (keine zwei Formen desselben Items hintereinander)', r.nextPlayed === r.expectNext && r.differentKeys, r.nextPlayed + ' / ' + r.expectNext);
  add('falsch gewählt: Aufdecken zeigt die Verwechslung, „Falsch“ speichert { b: x, p, u: f }; der Clip ist gesperrt', r.revealBad && r.saved2.length === 1 && r.saved2[0].b === 'x' && r.saved2[0].u === 'f' && !!r.saved2[0].p && r.status2 === 'falsch' && r.blocked2, JSON.stringify(r.saved2) + r.status2);
  add('Pause führt zur Übersicht: Fortschritt „2 von N“, auffällige Clips aufgelistet', /^2 von \d+ Clips gehört/.test(r.count2) && /falsch/.test(r.bad || ''), r.count2);
  add('Export: Kopfzeile „LERNWELT-HOERPROBE v1“, gültiges JSON, beide Clips mit Status und Zahl der Durchgänge, Zusammenfassung', /^LERNWELT-HOERPROBE v1 · \d{4}-\d{2}-\d{2} · \d+ Clips/.test(r.exportHead) && r.exportClips.length === 2 && r.exportClips.some((x) => x[1] === 'falsch') && r.exportSum.falsch === 1 && r.exportSum.gesamt > 150, JSON.stringify(r.exportClips) + r.exportHead);
  add('Alles löschen (mit Rückfrage) leert den Speicher, Fortschritt wieder 0', r.afterReset === null && /^0 von/.test(r.countReset), JSON.stringify(r.afterReset) + r.countReset);
  add('Aus Text wiederherstellen bringt den Stand zurück (Fortschritt 2, Status falsch), zweimal importieren erzeugt keine Doppelten', /^2 von/.test(r.countRestored) && r.restoredStatus[1] === 'falsch' && r.restoredStatus[0] === 'ungeprueft' && r.runden2x === 1, JSON.stringify([r.countRestored, r.restoredStatus, r.runden2x]));
  add('Unsinn oder fremdes JSON wird abgelehnt, mit Meldung', /kein Ergebnis|Kein Ergebnis/.test(r.garbage) && /kein Ergebnis der Hörprobe/.test(r.garbage2), r.garbage + ' | ' + r.garbage2);

  // „Nur die ersten vier Stufen“: ein Clip, der im ersten Durchgang als „falsch“ entschieden wird, kommt im zweiten nicht noch einmal
  const r3 = await page.evaluate(async () => {
    const LT = window.LT, A = LT.lesenAudio, H = LT.hoerprobe;
    const q = (s) => document.querySelector(s), qa = (s) => [...document.querySelectorAll(s)];
    const wait = (ms) => new Promise((x) => setTimeout(x, ms));
    H.reset();
    LT.app.showParents('lesen');
    await wait(50);
    q('.hp-open').click();
    await wait(40);
    window.__played.length = 0;
    const label = q('.hp-stufen') && q('.hp-stufen').textContent;
    q('.hp-stufen').click();
    await wait(30);
    const seen = [];
    while (q('[data-hp="clip"]') && seen.length < 400) {
      const t = window.__played[window.__played.length - 1][0];
      const e = A.helfer.eintragFuer(t);
      seen.push(t);
      qa('.hp-opt').filter((b) => b.dataset.opt === e.soll)[0].click();
      (seen.length === 1 ? q('.hp-verd.bad') : q('.hp-verd.good')).click();
      await wait(2);
    }
    return { label, n: seen.length, first: seen.filter((t) => t === seen[0]).length, status: H.statusVon(A.helfer.eintragFuer(seen[0])), prog: H.fortschritt().stufen };
  });
  add('„Nur die ersten vier Stufen“: beide Durchgänge hintereinander (204 Clips), ein im ersten Durchgang als „falsch“ entschiedener Clip kommt nicht noch einmal (203), danach nichts mehr offen',
    /^Nur die ersten vier Stufen \(102 Clips/.test(r3.label) && r3.n === 203 && r3.first === 1 && r3.status === 'falsch' && r3.prog.offen === 0, JSON.stringify(r3));

  // „‹ Vorheriger“ in einer Folge mit beiden Durchgängen: ein Clip steht zweimal darin. Urteile gelten je Position (ein übersprungener Eintrag des zweiten
  // Durchgangs ersetzt beim neuen Urteil NICHT den ersten Durchgang), und „‹ Vorheriger“ springt über Einträge, die die Folge übersprungen hat
  const r4 = await page.evaluate(async () => {
    const LT = window.LT, A = LT.lesenAudio, H = LT.hoerprobe;
    const q = (s) => document.querySelector(s), qa = (s) => [...document.querySelectorAll(s)];
    const wait = (ms) => new Promise((x) => setTimeout(x, ms));
    H.reset();
    LT.app.showParents('lesen');
    await wait(50);
    q('.hp-open').click();
    await wait(40);
    window.__played.length = 0;
    q('.hp-stufen').click();
    await wait(30);
    const posNr = () => +((/Clip (\d+) von/.exec(q('.hp-pos').textContent) || [])[1]);
    const cur = () => window.__played[window.__played.length - 1][0];
    const nav = (re) => qa('.hp-nav .p-btn').filter((b) => re.test(b.textContent))[0];
    const urteil = (cls) => { const e = A.helfer.eintragFuer(cur()); qa('.hp-opt').filter((b) => b.dataset.opt === e.soll)[0].click(); q('.hp-verd.' + cls).click(); };
    const o = { skipOk: null, skipBack: null, backToA: null, keepOk: null };
    const A0 = cur(); urteil('good'); await wait(2);
    o.B0 = cur(); urteil('bad'); await wait(2);
    const shown = new Set([1, 2]);
    let guard = 0;
    while (q('[data-hp="clip"]') && guard++ < 420) {
      const k = posNr(), t = cur();
      if (o.skipOk === null && k > 2 && !shown.has(k - 1)) {
        // der Eintrag davor war der zweite Durchgang von B (im ersten als „falsch“ entschieden) und wurde übersprungen
        nav(/Vorheriger/).click(); await wait(2);
        o.skipOk = posNr() === k - 2 && shown.has(k - 2); o.skipInfo = [k, posNr()];
        nav(/Überspringen/).click(); await wait(2);
        o.skipBack = posNr() === k;
        continue;
      }
      shown.add(k);
      if (t === A0 && k > 2 && o.keepOk === null) {
        nav(/Überspringen/).click(); await wait(2);
        nav(/Vorheriger/).click(); await wait(2);
        o.backToA = cur() === A0 && posNr() === k;
        urteil('good'); await wait(2);
        o.rundenA = (H.load().runden[A0] || []).map((x) => x.b + x.u);
        o.keepOk = o.rundenA.length === 2;
        o.statusA = H.statusVon(A.helfer.eintragFuer(A0));
        continue;
      }
      urteil('good'); await wait(2);
    }
    o.offen = H.fortschritt().stufen.offen;
    return o;
  });
  add('„‹ Vorheriger“ mit zwei Durchgängen in einer Folge: nach „Überspringen“ des zweiten Durchgangs ersetzt das neue Urteil nicht den ersten (zwei gute Durchgänge, geprüft); „‹ Vorheriger“ überspringt den schon entschiedenen Eintrag',
    r4.skipOk === true && r4.skipBack === true && r4.backToA === true && r4.keepOk === true && r4.statusA === 'geprueft' && r4.offen === 0, JSON.stringify(r4));

  // Ganzer Durchlauf: Durchgang 1 mit richtigen Antworten, Reihenfolge nach Wichtigkeit und gemischt, danach Durchgang 2 (alle Clips)
  const r2 = await page.evaluate(async () => {
    const LT = window.LT, A = LT.lesenAudio, H = LT.hoerprobe;
    const q = (s) => document.querySelector(s), qa = (s) => [...document.querySelectorAll(s)];
    const wait = (ms) => new Promise((x) => setTimeout(x, ms));
    const o = {};
    H.reset();
    LT.app.showParents('lesen');
    await wait(50);
    q('.hp-open').click();
    await wait(40);
    window.__played.length = 0;
    const lauf = async (limit) => {
      const folge = [];
      let n = 0;
      while (q('[data-hp="clip"]') && n < limit) {
        const t = window.__played[window.__played.length - 1][0];
        const e = A.helfer.eintragFuer(t);
        folge.push(e);
        const opt = qa('.hp-opt').filter((b) => b.dataset.opt === e.soll)[0];
        if (!opt) throw new Error('lauf: keine Antwort für ' + t + ' (' + e.soll + ') unter ' + qa('.hp-opt').map((b) => b.dataset.opt).join('/') + ' bei ' + n);
        opt.click();
        q('.hp-verd.good').click();
        n++;
      }
      return folge;
    };
    const nachbarn = (l) => l.filter((e, i) => i > 0 && l[i - 1].k === e.k).map((e) => e.t);
    const sortiert = (l) => l.every((e, i) => i === 0 || A.BLOECKE.findIndex((x) => x.id === e.b) >= A.BLOECKE.findIndex((x) => x.id === l[i - 1].b));
    // „Weiter hören“: zuerst BEIDE Durchgänge der ersten vier Stufen (B1 bis B5), dann erst die übrigen Blöcke
    q('.hp-go').click();
    await wait(30);
    const fAlle = await lauf(1000);
    await wait(30);
    const fS = fAlle.slice(0, 204), fR = fAlle.slice(204); // die ersten vier Stufen in beiden Durchgängen, danach der erste Durchgang aller übrigen Blöcke
    o.nAlle = fAlle.length;
    const h1 = fS.slice(0, fS.length / 2), h2 = fS.slice(fS.length / 2);
    o.nStufen = fS.length;
    o.stufenNurB = fS.every((e) => /^B[1-5]$/.test(e.b)) && fR.every((e) => !/^B[1-5]$/.test(e.b));
    o.stufenHalbe = h1.length === 102 && new Set(h1.map((e) => e.t)).size === 102 && new Set(h2.map((e) => e.t)).size === 102 && h1.every((e) => h2.some((x) => x.t === e.t));
    o.stufenSorted = sortiert(h1) && sortiert(h2);
    o.stufenNachbarn = nachbarn(fS).slice(0, 5);
    o.stufenAnders = h1.map((e) => e.t).join('|') !== h2.map((e) => e.t).join('|');
    o.stufenProg = H.fortschritt();
    const f1 = h1.concat(fR);
    o.nDurchgang1 = f1.length;
    o.distinct1 = new Set(f1.map((e) => e.t)).size;
    o.fertigText = q('[data-hp="fertig"]') && q('[data-hp="fertig"]').textContent;
    o.nachbarnAlle = nachbarn(fAlle).slice(0, 5);
    o.sorted = sortiert(f1);
    o.nachbarn1 = nachbarn(f1).slice(0, 5);
    o.first12 = f1.slice(0, 12).map((e) => e.b).join('');
    o.notListOrder = f1.map((e) => e.t).join('|') !== A.HOERPROBE.map((e) => e.t).join('|');
    q('.hp-actions .p-btn').click();
    await wait(30);
    o.stufenzeitNach = q('[data-hp="stufenzeit"]') && q('[data-hp="stufenzeit"]').textContent;
    o.mid = q('.hp-count').textContent;
    o.prog = H.fortschritt();
    o.progBloecke = Object.keys(o.prog.blocks).map((k) => o.prog.blocks[k].offen === 0 ? k : '').filter(Boolean).join();
    o.zweiBtn = qa('.hp-actions .p-btn').map((b) => b.textContent);
    // Durchgang 2
    qa('.hp-actions .p-btn').filter((b) => /Zweiter Durchgang/.test(b.textContent))[0].click();
    await wait(30);
    const f2 = await lauf(1000);
    await wait(30);
    o.nDurchgang2 = f2.length + 102; // die ersten vier Stufen waren schon in „Weiter hören“ zweimal dran
    o.nRest2 = f2.length;
    o.sorted2 = sortiert(f2);
    o.nachbarn2 = nachbarn(f2).slice(0, 5);
    o.verschieden = fR.map((e) => e.t).join('|') !== f2.map((e) => e.t).join('|');
    o.end = H.fortschritt();
    o.statusSample = [LT.laut.status('Mmm'), LT.laut.status('Ma.'), LT.laut.status('Taaa'), LT.laut.status('Tooomate'), LT.laut.status('Fa')];
    o.bereit = [LT.laut.bereit('g:m', 'l'), LT.laut.bereit('s:ma', 'n'), LT.laut.bereit('s:fa', 'n')];
    o.kritFertig = A.HOERPROBE.filter((e) => e.krit).every((e) => H.statusVon(e) === 'geprueft');
    // Sichern, Löschen, Wiederherstellen: der ganze Durchlauf muss zurückkommen
    q('.hp-actions .p-btn').click(); // Fertig-Seite → Übersicht
    await wait(30);
    qa('.hp-save .p-btn').filter((b) => /Text anzeigen/.test(b.textContent))[0].click();
    await wait(20);
    const txt = q('.hp-text').value;
    qa('.hp-save .p-btn').filter((b) => /Alles löschen/.test(b.textContent))[0].click();
    await wait(30);
    qa('.overlay.ask .p-btn').filter((b) => /Löschen/.test(b.textContent))[0].click();
    await wait(60);
    o.afterDelete = H.fortschritt().geprueft;
    q('.hp-text').value = txt;
    qa('.hp-save .p-btn').filter((b) => /wiederherstellen/.test(b.textContent))[0].click();
    await wait(60);
    o.restored = H.fortschritt();
    o.restoredCritical = A.HOERPROBE.filter((e) => e.krit).every((e) => H.statusVon(e) === 'geprueft');
    o.restoredRounds = A.HOERPROBE.every((e) => (LT.store.get('lesenHoerprobe', null).runden[e.t] || []).length === 2);
    o.restoredBereit = LT.laut.bereit('g:m', 'l');
    o.said = window.__dev.length;
    o.speak = window.__speak;
    return o;
  });
  const E = r2.end, RS = r2.restored;
  add(`Durchgang 1 über alle Clips (${r2.nDurchgang1}), jeder genau einmal, Reihenfolge nach Blöcken, innerhalb gemischt (nicht Listenfolge), beginnt mit Stufe 1`, r2.nDurchgang1 >= 250 && r2.distinct1 === r2.nDurchgang1 && r2.sorted && /^B1/.test(r2.first12) && r2.notListOrder, r2.first12);
  add(`„Weiter hören“ spielt zuerst beide Durchgänge der ersten vier Stufen (${r2.nStufen} Hörproben: 102 Clips zweimal, nur B1 bis B5, gemischt anders, nie gleiche Nachbarn), danach folgt der erste Durchgang aller übrigen Blöcke (${r2.nAlle - r2.nStufen}); die Übersicht nennt die Restzeit`,
    r2.nStufen === 204 && r2.nAlle === 384 && r2.stufenNachbarn.length === 0 && r2.nachbarnAlle.length === 0 && r2.stufenNurB && r2.stufenHalbe && r2.stufenSorted && r2.stufenAnders && r2.stufenNachbarn.length === 0 && r2.stufenProg.stufen.offen === 0 && /fertig gehört/.test(r2.stufenzeitNach || ''), JSON.stringify([r2.nStufen, r2.stufenNurB, r2.stufenHalbe, r2.stufenSorted, r2.stufenAnders, r2.stufenNachbarn, r2.stufenProg.geprueft, r2.stufenzeitNach]));
  add('Durchgang 1: nie zwei Formen desselben Items hintereinander (auch nicht über Blockgrenzen)', r2.nachbarn1.length === 0, r2.nachbarn1.join(' '));
  add('nach Durchgang 1 der übrigen Blöcke ist dort noch nichts „geprueft“ (jeder Clip braucht zwei Durchgänge), nur die ersten vier Stufen (B1 bis B5) sind fertig, „Zweiter Durchgang“ wird angeboten, Fertig-Seite mit Hinweis zum Sichern', r2.prog.geprueft === 102 && r2.prog.offen === r2.prog.gesamt - 102 && r2.progBloecke === 'B1,B2,B3,B4,B5' && r2.zweiBtn.some((t) => /Zweiter Durchgang/.test(t)) && /Ergebnis sichern/.test(r2.fertigText), JSON.stringify(r2.prog.offen) + r2.zweiBtn.join('|'));
  add('Durchgang 2 spielt wieder alle übrigen Clips, gemischt anders als Durchgang 1 und ohne gleiche Nachbarn; danach ist alles geprüft (Fortschritt voll), nichts offen', r2.nDurchgang2 === r2.nDurchgang1 && r2.sorted2 && r2.nachbarn2.length === 0 && r2.verschieden && E.offen === 0 && E.geprueft === E.gesamt, JSON.stringify(E) + r2.nachbarn2.join(' '));
  add('LT.laut spielt nach der Hörprobe genau die geprüften Clips (bereit, status), auch f-Silben und gedehnte Wörter', r2.statusSample.every((s) => s === 'geprueft') && r2.bereit.every(Boolean), JSON.stringify(r2.statusSample) + JSON.stringify(r2.bereit));
  add('nach dem ganzen Durchlauf sind alle kritischen Clips „geprueft“', r2.kritFertig, '');
  add('Sichern, alles löschen, Wiederherstellen eines ganzen Durchlaufs: Stand gleich (geprueft == gesamt, nichts offen, jeder Clip zwei Durchgänge), kritische Clips wieder „geprueft“, Freigabe wieder da', r2.afterDelete === 0 && RS.geprueft === RS.gesamt && RS.offen === 0 && RS.geprueft === E.geprueft && r2.restoredCritical && r2.restoredRounds && r2.restoredBereit === true, JSON.stringify([r2.afterDelete, RS.geprueft, RS.gesamt, RS.offen, r2.restoredCritical, r2.restoredRounds]));
  add('während der ganzen Hörprobe nie die Gerätestimme (keine Sprachausgabe, kein speechSynthesis.speak)', r2.said === 0 && r2.speak === 0, `${r2.said} / ${r2.speak}`);

  // Neu laden: der Stand bleibt (Eltern-Speicher des Geräts)
  await page.reload();
  await page.waitForFunction(() => window.LT && window.LT.app && document.querySelector('#app') && document.querySelector('#app').children.length);
  const kept = await page.evaluate(() => { const d = LT.store.get('lesenHoerprobe', null); return { n: d ? Object.keys(d.runden).length : 0, ls: Object.keys(localStorage).filter((k) => /lesenHoerprobe/.test(k)) }; });
  add('nach Neuladen ist der Stand noch da, im geräteweiten Schlüssel (ohne Kinder-Präfix)', kept.n >= 250 && kept.ls.length === 1 && !/p:/.test(kept.ls[0]), JSON.stringify(kept));
  return out;
}

const VIEWPORTS = [
  ['iPhone 375×667', { width: 375, height: 667 }],
  ['Handy 390×844', { width: 390, height: 844 }],
  ['Handy quer 667×375', { width: 667, height: 375 }],
  ['iPad hoch 768×1024', { width: 768, height: 1024 }],
  ['iPad 1024×768', { width: 1024, height: 768 }],
  ['Tablet quer 1180×820', { width: 1180, height: 820 }],
];

async function layout(env, { boot }) {
  const out = [];
  for (const [name, viewport] of VIEWPORTS) {
    const page = await boot(env, { viewport });
    await page.evaluate(() => { window.__played = []; LT.laut.playText = async (t) => { window.__played.push(t); return true; }; });
    await openHoerprobe(page);
    const r = await page.evaluate(async () => {
      const LT = window.LT, A = LT.lesenAudio;
      const q = (s) => document.querySelector(s), qa = (s) => [...document.querySelectorAll(s)];
      const wait = (ms) => new Promise((x) => setTimeout(x, ms));
      const W = document.documentElement.clientWidth;
      const o = { bad: [], over: [], small: [] };
      const check = (label) => {
        if (document.documentElement.scrollWidth > W + 1) o.over.push(label + ' ' + document.documentElement.scrollWidth);
        qa('.parents .content *').forEach((n) => { const b = n.getBoundingClientRect(); if (b.width && getComputedStyle(n).position !== 'fixed' && (b.right > W + 2 || b.left < -2)) o.bad.push(label + ': ' + n.tagName + '.' + String(n.className).split(' ')[0]); });
      };
      const minH = (sel, h, label) => qa(sel).forEach((b) => { const r = b.getBoundingClientRect(); if (r.height < h - 0.6 || r.width < 44) o.small.push(`${label} ${sel} ${Math.round(r.width)}×${Math.round(r.height)}`); });
      check('Karte');
      q('.hp-open').click();
      await wait(40);
      check('Start');
      minH('.hp-go', 48, 'Start');
      minH('.hp-block .p-btn', 44, 'Block');
      q('.hp-save').scrollIntoView(); await wait(30); check('Sichern');
      minH('.hp-save .p-btn', 44, 'Sichern');
      window.scrollTo(0, 0);
      q('.hp-go').click();
      await wait(40);
      // mehrere Clips: alle Größen von Antworten (Wörter!) und Urteilen
      for (let i = 0; i < 6; i++) {
        check('Clip' + i + ' hören');
        minH('.hp-opt', 64, 'Antwort');
        minH('.hp-play', 64, 'Anhören');
        minH('.hp-unknown', 48, 'Weiß nicht');
        const t = window.__played[window.__played.length - 1];
        const e = A.helfer.eintragFuer(t);
        qa('.hp-opt').filter((b) => b.dataset.opt === e.soll)[0].click();
        await wait(15);
        check('Clip' + i + ' Urteil');
        minH('.hp-verd', 56, 'Urteil');
        minH('.hp-nav .p-btn', 44, 'Navigation');
        q('.hp-verd.good').click();
        await wait(15);
      }
      // ein Wort-Clip aus dem Block 1b (längste Antworten)
      const w = A.HOERPROBE.filter((e) => e.b === 'B6');
      const clipOfWord = w[0];
      const H = LT.hoerprobe;
      o.hasWords = w.length;
      // Block 1b direkt starten
      qa('.hp-nav .p-btn').filter((b) => /Pause/.test(b.textContent))[0].click();
      await wait(30);
      const blk = qa('.hp-block').filter((b) => /Laut-Roboter/.test(b.textContent))[0];
      blk.querySelector('button').click();
      await wait(40);
      check('Wort hören');
      minH('.hp-opt', 64, 'Wort-Antwort');
      const e2 = A.helfer.eintragFuer(window.__played[window.__played.length - 1]);
      o.wordOpts = qa('.hp-opt').map((b) => b.textContent);
      qa('.hp-opt').filter((b) => b.dataset.opt === e2.soll)[0].click();
      await wait(15);
      check('Wort Urteil');
      // Eltern-Tab-Leiste und Karte danach
      return o;
    });
    const bad = [...r.over.slice(0, 2), ...r.bad.slice(0, 2), ...r.small.slice(0, 3)];
    out.push(res(`Hörprobe Layout ${name}: kein seitlicher Überlauf, Tasten groß genug (Antworten ≥ 64 px, Urteile ≥ 56 px, Rest ≥ 44 px)`, !bad.length && r.wordOpts.length === 4 && r.hasWords >= 40, bad.join('; ') || r.wordOpts.join(',')));
    await page.close();
  }
  return out;
}

module.exports = (part) => ({ daten, unit, ablauf, layout })[part];
