#!/usr/bin/env node
/* Prüft, ob Texte als Sprachaufnahme vorliegen – mit derselben Satz-Zerlegung
   und demselben Zusammensetzen wie die App (js/core/voice.js wird in einer
   vm-Sandbox geladen, js/voice/index.js gelesen).

   Je Satz (V.split) gibt es drei Ergebnisse:
     ganz   – der Satz hat eine eigene Aufnahme (Hash steht in index.js)
     teile  – nur aus aufgenommenen Satzteilen/Wörtern zusammensetzbar (V.findChunks)
     fehlt  – weder noch: die App würde die Gerätestimme benutzen
   Ein Text ist „ganz“, wenn jeder seiner Sätze ganz ist, „fehlt“, wenn auch nur
   ein Satz fehlt, sonst „teile“.

   Aufruf:
     node tools/voice-check.js "Hallo, ich bin Flo!" "Noch ein Satz."
     node tools/voice-check.js --in=texte.json[,b.json]   # ["Text", …] oder { "Text": [...] } (collect-speech)
     node tools/voice-check.js --in=… --json              # Ergebnis als JSON (je Text: status, sentences)
     node tools/voice-check.js --in=… --only=fehlt,teile  # nur diese Ergebnisse ausgeben
     --index=pfad/index.js   anderes Verzeichnis prüfen (z. B. eine Test-Kopie)
   Exit-Code: 0, wenn alles ganz aufgenommen ist, sonst 1 (2 bei Aufruf-/Lesefehler).
     --ok=teile  zählt „teile“ ebenfalls als in Ordnung (Exit 0).

   Als Modul: const { loadVoice, classify } = require('./voice-check'); */
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.resolve(__dirname, '..');
const HAS_WORD = /[A-Za-zÄÖÜäöüß0-9]/;

/** voice.js in einer Sandbox laden (wie build-voice.js) und index.js einlesen. */
function loadVoice(opts = {}) {
  const root = opts.root || ROOT;
  const sandbox = { window: { LT: {} }, navigator: {}, document: {}, setTimeout, Promise, Math, String, RegExp };
  sandbox.window.window = sandbox.window;
  vm.createContext(sandbox);
  vm.runInContext(fs.readFileSync(path.join(root, 'js/core/voice.js'), 'utf8').replace('const LT = window.LT;', 'const LT = window.LT; var navigator = {};'), sandbox);
  const V = sandbox.window.LT.voice;
  const indexFile = opts.index || path.join(root, 'js/voice/index.js');
  const idx = fs.existsSync(indexFile) ? readIndex(indexFile) : { info: { packs: [], count: 0 }, map: {} };
  V.info = idx.info;
  V.map = idx.map;
  // Ohne Browser: „Aufnahme finden“ heißt nur „Hash steht im Verzeichnis“
  V.find = async (s) => { const h = V.hash(V.key(s)); return V.map[h] ? { h, pack: V.map[h], text: s } : null; };
  return { V, info: idx.info, map: idx.map, indexFile };
}

/** index.js lesen: { info, map, text } */
function readIndex(file) {
  const text = fs.readFileSync(file, 'utf8');
  const m = /LT\.voiceIndex\((\{[\s\S]*\})\);?\s*$/.exec(text);
  if (!m) throw new Error(file + ': kein LT.voiceIndex({...}) gefunden');
  const d = JSON.parse(m[1]);
  return { info: d.info || {}, map: d.map || {}, text };
}

/** Einen Text prüfen. Promise<{ text, status, sentences:[{ text, status, chunks? }] }> */
async function classify(V, text) {
  const sentences = [];
  for (const s of V.split(text)) {
    if (!HAS_WORD.test(s)) continue;
    if (V.map[V.hash(V.key(s))]) { sentences.push({ text: s, status: 'ganz' }); continue; }
    const ch = await V.findChunks(s);
    if (ch) sentences.push({ text: s, status: 'teile', chunks: ch.map((c) => c.clip.text) });
    else sentences.push({ text: s, status: 'fehlt' });
  }
  const st = sentences.map((x) => x.status);
  const status = st.includes('fehlt') ? 'fehlt' : st.every((x) => x === 'ganz') ? 'ganz' : 'teile';
  return { text, status, sentences };
}

/** Texte aus Dateien lesen (Liste, { Text: [...] } oder Jobs [[Text, wav], …]). */
function readTexts(files) {
  const out = [];
  for (const f of files) {
    const data = JSON.parse(fs.readFileSync(f, 'utf8'));
    if (Array.isArray(data)) data.forEach((x) => out.push(Array.isArray(x) ? x[0] : x));
    else out.push(...Object.keys(data));
  }
  return out;
}

module.exports = { loadVoice, readIndex, classify, readTexts, HAS_WORD };

if (require.main === module) {
  (async () => {
    const argv = process.argv.slice(2);
    const args = {};
    const texts = [];
    for (const a of argv) {
      if (a.startsWith('--')) { const i = a.indexOf('='); args[i < 0 ? a.slice(2) : a.slice(2, i)] = i < 0 ? true : a.slice(i + 1); } else texts.push(a);
    }
    if (args.in) texts.push(...readTexts(String(args.in).split(',').filter(Boolean)));
    if (!texts.length) { console.log('Aufruf: node tools/voice-check.js [--json] [--in=texte.json] ["Text" …]'); process.exit(2); }
    const { V } = loadVoice({ index: args.index && path.resolve(args.index) });
    const results = [];
    for (const t of Array.from(new Set(texts))) results.push(await classify(V, t));
    const only = args.only ? String(args.only).split(',') : null;
    const shown = only ? results.filter((r) => only.includes(r.status)) : results;
    const n = { ganz: 0, teile: 0, fehlt: 0 };
    results.forEach((r) => n[r.status]++);
    if (args.json) {
      console.log(JSON.stringify({ summary: n, results: shown }, null, 1));
    } else {
      const label = { ganz: 'ganz aufgenommen', teile: 'nur aus Teilen zusammensetzbar', fehlt: 'FEHLT' };
      for (const r of shown) {
        console.log(`[${label[r.status]}] ${r.text}`);
        if (r.status !== 'ganz' && r.sentences.length) {
          for (const s of r.sentences) if (s.status !== 'ganz') console.log(`    ${s.status === 'teile' ? '~' : '✗'} ${s.text}${s.chunks ? '  ⟶  ' + s.chunks.join(' | ') : ''}`);
        }
      }
      console.log(`\n${results.length} Texte: ${n.ganz} ganz aufgenommen, ${n.teile} nur aus Teilen, ${n.fehlt} fehlen.`);
    }
    const okTeile = String(args.ok || '').split(',').includes('teile');
    process.exit(n.fehlt || (!okTeile && n.teile) ? 1 : 0);
  })().catch((e) => { console.error(e); process.exit(2); });
}
