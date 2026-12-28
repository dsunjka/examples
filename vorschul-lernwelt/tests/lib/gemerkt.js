/* Schwere Rechnungen ohne Browser (Eigenschaftstests mit festen Startwerten) nur dann neu rechnen, wenn sich etwas geändert hat.

   gemerkt(modul, funktion, argumente) führt die Funktion in einem frischen Kindprozess aus und hält fest, welche Dateien dabei gelesen
   wurden (require und fs.readFileSync). Ein bestandenes Ergebnis wird mit den Prüfsummen dieser Dateien im Temp-Ordner abgelegt. Sind beim
   nächsten Lauf alle Dateien, die Argumente und die Node-Version gleich, kommt dasselbe Ergebnis heraus, und es wird übernommen
   (Kennzeichen gemerkt: true; smoke.js nennt es am Ende). Fehlschläge werden nie gemerkt. Alles neu rechnen: --frisch.
   Nur für Rechnungen ohne echten Zufall und ohne Uhr verwenden. */
const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');
const { fork } = require('child_process');

const ROOT = path.resolve(__dirname, '../..');
const ORDNER = path.join(os.tmpdir(), 'lernwelt-pruefungen');
const summe = (f) => { try { return crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex'); } catch (e) { return 'fehlt'; } };

if (require.main === module) {
  const [modul, funktion, argumente] = JSON.parse(process.argv[2]);
  const gelesen = new Set([__filename]);
  const lies = fs.readFileSync;
  fs.readFileSync = function (f, ...a) { if (typeof f === 'string') gelesen.add(path.resolve(f)); return lies.call(this, f, ...a); };
  const m = require(path.join(ROOT, modul));
  Promise.resolve((funktion ? m[funktion] : m)(...argumente)).then((r) => {
    Object.keys(require.cache).forEach((f) => gelesen.add(f));
    process.send({ liste: r.map((x) => ({ name: x.name, ok: !!x.ok, reason: x.reason || '' })), dateien: [...gelesen].filter((f) => f.startsWith(ROOT + path.sep)) }, () => process.exit(0));
  }).catch((e) => { console.error(e); process.exit(1); });
}

module.exports = async function gemerkt(modul, funktion, ...argumente) {
  const auftrag = JSON.stringify([modul, funktion, argumente]);
  const ablage = path.join(ORDNER, crypto.createHash('sha256').update(ROOT + process.version + auftrag).digest('hex').slice(0, 32) + '.json');
  if (!process.argv.includes('--frisch')) {
    try {
      const a = JSON.parse(fs.readFileSync(ablage, 'utf8'));
      if (a.auftrag === auftrag && Object.entries(a.dateien).every(([f, s]) => summe(path.join(ROOT, f)) === s)) return a.liste.map((r) => Object.assign({ gemerkt: true }, r));
    } catch (e) { /* noch nichts gemerkt */ }
  }
  const got = await new Promise((resolve, reject) => {
    const c = fork(__filename, [auftrag], { stdio: ['ignore', 'ignore', 'inherit', 'ipc'], execArgv: [] });
    let m = null;
    c.on('message', (x) => { m = x; });
    c.on('exit', (code) => (m ? resolve(m) : reject(new Error(`${modul} ${funktion || ''} ${JSON.stringify(argumente)}: Kindprozess endete mit Code ${code}`))));
  });
  if (got.liste.length && got.liste.every((r) => r.ok)) {
    try {
      fs.mkdirSync(ORDNER, { recursive: true });
      const neu = ablage + '.' + process.pid;
      fs.writeFileSync(neu, JSON.stringify({ auftrag, dateien: Object.fromEntries(got.dateien.map((f) => [path.relative(ROOT, f), summe(f)])), liste: got.liste }));
      fs.renameSync(neu, ablage);
    } catch (e) { /* nur eine Abkürzung */ }
  }
  return got.liste;
};
