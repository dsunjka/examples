#!/usr/bin/env node
/* Baut die natürliche Vorlesestimme (js/voice/index.js + Pakete js/voice/<name>.js).

   Eingabe (--in=a.json,b.json): Sätze als ["Text", …] oder { "Text": ["spiel-id", …] }
   (so liefert es tools/collect-speech.js). Satz-Zerlegung und Hash kommen direkt aus
   js/core/voice.js (identisch zur App). WAV-Dateien heißen <hash>.wav im Ordner --wav.

   ── Neue Sätze ERGÄNZEN (der normale Weg, bestehende Aufnahmen bleiben unberührt) ──
   1) Welche Sätze haben noch keine eigene Aufnahme? → Aufträge für das Sprachmodell
        node tools/build-voice.js missing --in=said.json --wav=/pfad/wav --out=jobs.json
        (ohne --out: JSON auf stdout; --skip=teile lässt Sätze weg, die sich schon aus
         aufgenommenen Teilen zusammensetzen lassen – Standard: alle nehmen)
   2) Aufnehmen:
        python3 tools/tts_generate.py --jobs jobs.json --voice juergen
      (optional prüfen: python3 tools/voice-asr.py --jobs jobs.json)
   3) Anhängen – NUR Sätze, deren Hash noch nicht in index.js steht:
        node tools/build-voice.js add --in=said.json --wav=/pfad/wav --pack=<name> [--voice=juergen]
      schreibt js/voice/<name>.js (über 14 MB: <name>-2.js, …) und ERGÄNZT index.js
      (map, info.packs, info.count). Vorhandene Einträge und Pakete werden nicht verändert.
      Der Paketname muss neu sein. Benennung (wichtig fürs Vorladen in js/core/voice.js):
        app-2, common-3 …  → werden mit „app“ bzw. „common“ beim Start vorgeladen
                             (für Sätze auf Startbildschirm/Weltkarte oder überall)
        <spiel-id>-2       → wird beim Start dieses Spiels vorgeladen
        sonst (z. B. stufe-b) → wird erst geladen, wenn ein Satz daraus gebraucht wird
                             (per <script>, bis 12 s Wartezeit – bei kleinen Paketen unkritisch)
      --out-dir=DIR  liest/schreibt index.js und Pakete in DIR statt js/voice (zum Ausprobieren)
      --dry          nur anzeigen, was passieren würde
      --replace=texte.json  diese schon aufgenommenen Sätze (["Text", …]) NEU belegen: ihre neue
                     Aufnahme kommt ins neue Paket, index.js zeigt für genau diese Hashes auf das
                     neue Paket (die alte Aufnahme bleibt ungenutzt im alten Paket liegen; kein
                     altes Paket wird verändert). Die Sätze müssen auch in --in stehen.

   ── Alles NEU bauen (DESTRUKTIV!) ──
        node tools/build-voice.js jobs --in=… --wav=/pfad/wav --out=jobs.json
        node tools/build-voice.js pack --in=… --wav=/pfad/wav --voice=juergen [--kbps=24] --force
      ⚠️  „pack“ LÖSCHT ALLE Pakete in js/voice und schreibt sie nur aus den WAVs in --wav neu.
          Sätze ohne WAV verlieren ihre Aufnahme! Ohne --force bricht „pack“ ab, sobald
          js/voice schon Pakete enthält.

   Kodierung (pack und add gleich): Stille vorn/hinten kürzen, mittlere Lautheit −19 dB
   (Spitzen ≤ −1 dB), Mono, 16 kHz, 24 kbit/s MP3, Base64 im Paket. */
const fs = require('fs');
const path = require('path');
const { execFileSync, spawnSync } = require('child_process');
const { loadVoice, readIndex, classify, HAS_WORD } = require('./voice-check');

const args = Object.fromEntries(process.argv.slice(3).map((a) => { const i = a.indexOf('='); return i < 0 ? [a.replace(/^--/, ''), true] : [a.slice(0, i).replace(/^--/, ''), a.slice(i + 1)]; }));
const mode = process.argv[2];
const ROOT = path.resolve(__dirname, '..');
const OUT_DIR = path.resolve(args['out-dir'] || path.join(ROOT, 'js/voice'));
const INDEX = path.join(OUT_DIR, 'index.js');
const KBPS = Number(args.kbps || 24);
const RATE = Number(args.rate || 16000);
const LIMIT = Number(args.maxmb || 14) * 1048576; // Datei-Grenze beim Veröffentlichen: 16 MB

const { V } = loadVoice({ index: INDEX });

// Sätze sammeln: key → { text (Original-Schreibweise), games:Set }
const sentences = new Map();
for (const f of String(args.in || '').split(',').filter(Boolean)) {
  const data = JSON.parse(fs.readFileSync(f, 'utf8'));
  const entries = Array.isArray(data) ? data.map((t) => [t, []]) : Object.entries(data);
  for (const [utt, games] of entries) {
    if (typeof utt !== 'string') throw new Error(`${f}: erwartet Texte (["Text", …] oder { "Text": [...] }), nicht ${JSON.stringify(utt).slice(0, 60)}`);
    for (const s of V.split(utt)) {
      if (!HAS_WORD.test(s)) continue;
      const k = V.key(s);
      const e = sentences.get(k) || { text: s, games: new Set() };
      (games || []).forEach((g) => e.games.add(g));
      sentences.set(k, e);
    }
  }
}
// nur in einem Spiel → dessen Paket, sonst „common“ (nur Modus pack)
const packOf = (e) => (e.games.size === 1 ? Array.from(e.games)[0] : 'common');

const WAV = path.resolve(args.wav || path.join(ROOT, 'tools/.wav'));
const wavPath = (k) => path.join(WAV, V.hash(k) + '.wav');

/** WAV → MP3 (Base64). Gleiche Kette für pack und add; Zwischenspeicher im WAV-Ordner. */
function encode(k) {
  const wav = wavPath(k);
  const h = V.hash(k);
  const cache = path.join(WAV, `mp3-${RATE}-${KBPS}`);
  fs.mkdirSync(cache, { recursive: true });
  const mp3 = path.join(cache, h + '.mp3');
  if (!fs.existsSync(mp3)) {
    // Lautstärke angleichen: mittlere Lautheit auf −19 dB, Spitzen höchstens −1 dB
    const det = spawnSync('ffmpeg', ['-hide_banner', '-i', wav, '-af', 'volumedetect', '-f', 'null', '-'], { encoding: 'utf8' }).stderr;
    const mean = Number((det.match(/mean_volume:\s*(-?[\d.]+)/) || [])[1] || -19);
    const peak = Number((det.match(/max_volume:\s*(-?[\d.]+)/) || [])[1] || -1);
    const gain = Math.min(-19 - mean, -1 - peak).toFixed(2);
    // Stille am Anfang/Ende kürzen, Mono-MP3 (16 kHz reicht für Sprache)
    execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-i', wav, '-af',
      `silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.05,areverse,silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.12,areverse,volume=${gain}dB`,
      '-ac', '1', '-ar', String(RATE), '-b:a', KBPS + 'k', mp3]);
  }
  return fs.readFileSync(mp3).toString('base64');
}

/** Clips eines Pakets auf Dateien ≤ LIMIT verteilen: name, name-2, … → { name: { h: b64 } } */
function splitPack(name, clips) {
  const out = {};
  let size = 0; let part = 1;
  for (const [h, b64] of Object.entries(clips)) {
    size += b64.length + 40;
    if (size > LIMIT && size !== b64.length + 40) { part++; size = b64.length + 40; }
    const q = part > 1 ? `${name}-${part}` : name;
    (out[q] = out[q] || {})[h] = b64;
  }
  return out;
}

const packJs = (p, clips) => `/* Aufnahmen „${p}“ – erzeugt von tools/build-voice.js (Stimme: ${args.voice || 'juergen'}, Kyutai Pocket TTS, CC-BY-4.0) */\nLT.voicePack(${JSON.stringify(p)}, ${JSON.stringify(clips)});\n`;
const existingPacks = () => (fs.existsSync(OUT_DIR) ? fs.readdirSync(OUT_DIR).filter((f) => f.endsWith('.js') && f !== 'index.js') : []);
const die = (msg) => { console.error('✗ ' + msg); process.exit(1); };

(async () => {
  if (mode === 'jobs') {
    const jobs = Array.from(sentences.entries()).map(([k, e]) => [ttsText(e.text), wavPath(k)]);
    fs.writeFileSync(args.out || 'jobs.json', JSON.stringify(jobs));
    const chars = jobs.reduce((n, j) => n + j[0].length, 0);
    console.log(`${jobs.length} Sätze, ${chars} Zeichen (≈ ${(chars / 14 / 3600).toFixed(1)} h Audio). Fehlend: ${jobs.filter((j) => !fs.existsSync(j[1])).length}`);
  } else if (mode === 'missing') {
    // Sätze ohne eigene Aufnahme (Hash nicht in index.js) → Aufträge [[Text fürs Sprachmodell, wav], …]
    const skipTeile = String(args.skip || '').split(',').includes('teile');
    const jobs = [];
    let teile = 0;
    for (const [k, e] of sentences) {
      if (V.map[V.hash(k)]) continue;
      const c = await classify(V, e.text);
      if (c.status === 'teile') { teile++; if (skipTeile) continue; }
      jobs.push([ttsText(e.text), wavPath(k)]);
    }
    const json = JSON.stringify(jobs, null, 1);
    if (args.out) fs.writeFileSync(args.out, json); else console.log(json);
    const log = args.out ? console.log : console.error;
    log(`${sentences.size} Sätze geprüft: ${sentences.size - jobs.length - (skipTeile ? teile : 0)} schon aufgenommen, ${jobs.length} ohne eigene Aufnahme` +
      ` (davon ${skipTeile ? 0 : teile} aus Teilen zusammensetzbar${skipTeile ? `; ${teile} zusammensetzbare weggelassen` : ''}). WAV vorhanden: ${jobs.filter((j) => fs.existsSync(j[1])).length}`);
  } else if (mode === 'add') {
    const pack = String(args.pack || '');
    if (!/^[a-z0-9][a-z0-9-]*$/.test(pack)) die('--pack=<name> fehlt oder ungültig (nur a-z, 0-9, -)');
    if (!fs.existsSync(INDEX)) die(INDEX + ' fehlt – „add“ ergänzt nur ein bestehendes Verzeichnis.');
    const idx = readIndex(INDEX);
    const info = idx.info;
    const voice = args.voice || 'juergen';
    if (info.voice && info.voice !== voice && !args.force) die(`Stimme „${voice}“ ≠ Stimme der vorhandenen Aufnahmen „${info.voice}“ (mit --force trotzdem).`);
    const clips = {};
    const added = [];
    let missing = 0;
    // --replace: genau diese vorhandenen Hashes dürfen neu belegt werden
    const replace = new Set();
    if (args.replace) {
      for (const t of JSON.parse(fs.readFileSync(String(args.replace), 'utf8'))) {
        for (const s of V.split(t)) {
          if (!HAS_WORD.test(s)) continue;
          const k = V.key(s); const h = V.hash(k);
          if (!sentences.has(k)) die(`--replace: „${s}“ steht nicht in --in.`);
          if (!idx.map[h]) die(`--replace: „${s}“ hat noch keine Aufnahme – dafür ist --replace nicht nötig.`);
          if (!fs.existsSync(wavPath(k))) die(`--replace: keine WAV für „${s}“ (${wavPath(k)}).`);
          replace.add(h);
        }
      }
    }
    const replaced = [];
    for (const [k, e] of sentences) {
      const h = V.hash(k);
      if (clips[h] || (idx.map[h] && !replace.has(h))) continue;
      if (replace.has(h)) replaced.push(e.text);
      if (!fs.existsSync(wavPath(k))) { missing++; if (missing <= 10) console.log('  ohne WAV:', e.text); continue; }
      added.push(e.text);
      if (!args.dry) clips[h] = encode(k);
      else clips[h] = '';
    }
    if (!added.length) { console.log(`Nichts zu ergänzen (${sentences.size} Sätze, alle schon aufgenommen${missing ? `, ${missing} ohne WAV` : ''}).`); return; }
    const parts = splitPack(pack, clips);
    const names = Object.keys(parts);
    const taken = names.filter((p) => (info.packs || []).includes(p) || fs.existsSync(path.join(OUT_DIR, p + '.js')));
    if (taken.length) die(`Paket(e) gibt es schon: ${taken.join(', ')} – bitte einen neuen Namen wählen (vorhandene Pakete werden nie überschrieben).`);
    const grp = /^(.+)-(\d+)$/.exec(pack);
    const note = pack === 'app' || pack === 'common' ? 'wird beim Start vorgeladen'
      : grp && (info.packs || []).includes(grp[1]) ? `wird zusammen mit „${grp[1]}“ vorgeladen`
        : 'wird bei Bedarf nachgeladen';
    if (args.dry) {
      console.log(`[dry] ${added.length} neue Aufnahmen → ${names.join(', ')} (${note}). Ohne WAV: ${missing}`);
      added.slice(0, 20).forEach((t) => console.log('   +', t));
      return;
    }
    let total = 0;
    for (const p of names) { const js = packJs(p, parts[p]); fs.writeFileSync(path.join(OUT_DIR, p + '.js'), js); total += js.length; }
    // index.js ERGÄNZEN: Text der vorhandenen Einträge bleibt Zeichen für Zeichen erhalten
    const newInfo = Object.assign({}, info, { packs: (info.packs || []).concat(names).sort(), count: (info.count || 0) + added.length - replaced.length });
    const oldInfoJson = '{"info":' + JSON.stringify(info) + ',"map":';
    const text = idx.text;
    const at = text.indexOf(oldInfoJson);
    const end = text.lastIndexOf('}});');
    if (at < 0 || end < 0) die('index.js hat ein unerwartetes Format – nichts geändert (Pakete schon geschrieben: ' + names.join(', ') + ').');
    let mapBody = text.slice(at + oldInfoJson.length, end + 1); // {…}
    // neu belegte Hashes: nur deren Eintrag zeigt aufs neue Paket
    const newPackOf = {};
    Object.entries(parts).forEach(([p, c]) => Object.keys(c).forEach((h) => { newPackOf[h] = p; }));
    for (const h of replace) {
      const old = `${JSON.stringify(h)}:${JSON.stringify(idx.map[h])}`;
      if (mapBody.split(old).length !== 2) die(`index.js: Eintrag ${old} nicht eindeutig gefunden – nichts geändert (Pakete schon geschrieben: ${names.join(', ')}).`);
      mapBody = mapBody.replace(old, `${JSON.stringify(h)}:${JSON.stringify(newPackOf[h])}`);
    }
    const additions = Object.entries(parts).flatMap(([p, c]) => Object.keys(c).filter((h) => !replace.has(h)).map((h) => `${JSON.stringify(h)}:${JSON.stringify(p)}`)).join(',');
    const newMap = !additions ? mapBody : mapBody === '{}' ? '{' + additions + '}' : mapBody.slice(0, -1) + ',' + additions + '}';
    const out = text.slice(0, at) + '{"info":' + JSON.stringify(newInfo) + ',"map":' + newMap + text.slice(end + 1);
    // Gegenprobe: alles Alte unverändert, alles Neue drin
    const chk = JSON.parse(/LT\.voiceIndex\((\{[\s\S]*\})\);?\s*$/.exec(out)[1]);
    const bad = Object.keys(idx.map).filter((h) => !replace.has(h) && chk.map[h] !== idx.map[h]);
    const lost = Object.entries(parts).flatMap(([p, c]) => Object.keys(c).filter((h) => chk.map[h] !== p));
    if (bad.length || lost.length) die(`Gegenprobe fehlgeschlagen (${bad.length} verändert, ${lost.length} fehlen) – index.js NICHT geschrieben.`);
    fs.writeFileSync(INDEX, out);
    if (replaced.length) console.log(`davon ${replaced.length} neu belegt (--replace): ${replaced.join(' | ')}`);
    console.log(`${added.length - replaced.length} neue Aufnahmen${replaced.length ? ` + ${replaced.length} neu belegt` : ''} in ${names.join(', ')} (${(total / 1048576).toFixed(2)} MB, ${note}). index.js: ${newInfo.count} Aufnahmen, ${newInfo.packs.length} Pakete. Ohne WAV: ${missing}`);
  } else if (mode === 'pack') {
    const old = existingPacks();
    if (old.length && !args.force) {
      die(`ACHTUNG: „pack“ LÖSCHT alle ${old.length} Pakete in ${OUT_DIR.startsWith(ROOT + path.sep) ? path.relative(ROOT, OUT_DIR) : OUT_DIR} und baut sie nur aus den WAVs in ${WAV} neu.\n` +
        '  Sätze ohne WAV verlieren ihre Aufnahme. Zum Ergänzen neuer Sätze: node tools/build-voice.js add --in=… --wav=… --pack=<name>\n' +
        '  Wirklich alles neu bauen: --force anhängen.');
    }
    fs.mkdirSync(OUT_DIR, { recursive: true });
    const packs = {};
    const map = {};
    let missing = 0;
    let n = 0;
    for (const [k, e] of sentences) {
      if (!fs.existsSync(wavPath(k))) { missing++; continue; }
      const h = V.hash(k);
      const p = packOf(e);
      (packs[p] = packs[p] || {})[h] = encode(k);
      if (++n % 500 === 0) console.log(n, 'kodiert');
    }
    for (const f of existingPacks().concat(fs.existsSync(INDEX) ? ['index.js'] : [])) fs.unlinkSync(path.join(OUT_DIR, f));
    // Pakete über ~14 MB aufteilen: „parts“, „parts-2“, …
    const all = {};
    for (const [p, clips] of Object.entries(packs)) Object.assign(all, splitPack(p, clips));
    let total = 0;
    for (const [p, clips] of Object.entries(all)) {
      for (const h of Object.keys(clips)) map[h] = p;
      const js = packJs(p, clips);
      fs.writeFileSync(path.join(OUT_DIR, p + '.js'), js);
      total += js.length;
    }
    const info = { voice: args.voice || 'juergen', model: 'Kyutai Pocket TTS', packs: Object.keys(all).sort(), count: n };
    fs.writeFileSync(INDEX, `/* Verzeichnis der Aufnahmen: Satz-Hash → Paket. Erzeugt von tools/build-voice.js */\nLT.voiceIndex(${JSON.stringify({ info, map })});\n`);
    console.log(`${n} Aufnahmen in ${Object.keys(all).length} Paketen, ${(total / 1048576).toFixed(1)} MB. Ohne Aufnahme: ${missing}`);
  } else {
    console.log('Modus: missing | add | jobs | pack (destruktiv) – siehe Kopfkommentar von tools/build-voice.js');
  }
})().catch((e) => { console.error(e); process.exit(1); });

/** Text fürs Sprachmodell leicht anpassen (die App-Schlüssel bleiben unverändert). */
function ttsText(t) {
  return t
    .replace(/…/g, '...')
    .replace(/\s*–\s*/g, ', ')
    .replace(/["“”»«]/g, '');
}
