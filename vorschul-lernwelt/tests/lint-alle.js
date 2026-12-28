#!/usr/bin/env node
/* Alle Lints (tests/lint-*.js) nebeneinander: node tests/lint-alle.js [--parallel=4] [--nur=atlas,k4] [--verbose]
   Jeder Lint läuft in einem eigenen Prozess mit seinen Standardwerten; ausführlich (Tabellen, mehr Aufgaben) laufen sie einzeln. Gezeigt wird
   je Lint eine Zeile mit den Sekunden, bei einem Fehler oder mit --verbose seine Ausgabe. Neue Lints sind von selbst dabei. */
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawn } = require('child_process');

const args = Object.fromEntries(process.argv.slice(2).map((a) => { const [k, v] = a.replace(/^--/, '').split('='); return [k, v === undefined ? true : v]; }));
const nur = args.nur ? String(args.nur).split(',') : null;
const namen = fs.readdirSync(__dirname).map((f) => (/^lint-(.+)\.js$/.exec(f) || [])[1]).filter((n) => n && n !== 'alle');
const fremd = (nur || []).filter((n) => !namen.includes(n));
if (fremd.length) { console.log('Diesen Lint gibt es nicht: ' + fremd.join(', ')); process.exit(2); }
// Die längsten zuerst, damit am Ende keiner allein übrig bleibt
const LANG = ['code', 'knobel', 'english', 'lesetreppe', 'atlas', 'lese'];
const rang = (n) => (LANG.includes(n) ? LANG.indexOf(n) : LANG.length);
const schlange = (nur || namen).slice().sort((a, b) => rang(a) - rang(b));
const zahl = schlange.length, t00 = Date.now(), schlecht = [];

const einer = (n) => new Promise((fertig) => {
  const t0 = Date.now();
  let text = '';
  const k = spawn(process.execPath, [path.join(__dirname, `lint-${n}.js`)], { cwd: path.resolve(__dirname, '..'), stdio: ['ignore', 'pipe', 'pipe'] });
  k.stdout.on('data', (d) => { text += d; });
  k.stderr.on('data', (d) => { text += d; });
  k.on('close', (code) => {
    if (code !== 0) schlecht.push(n);
    console.log(`${code === 0 ? '✅' : '❌'} ${n.padEnd(12)} ${((Date.now() - t0) / 1000).toFixed(1).padStart(6)} s${code === 0 ? '' : '  (Ende mit ' + code + ')'}`);
    if (code !== 0 || args.verbose) console.log(text.trimEnd().split('\n').slice(args.verbose ? 0 : -60).map((z) => '     ' + z).join('\n'));
    fertig();
  });
});
const arbeiter = async () => { while (schlange.length) await einer(schlange.shift()); };
Promise.all(Array.from({ length: Math.max(1, Number(args.parallel) || os.cpus().length) }, arbeiter)).then(() => {
  console.log(`\n${zahl - schlecht.length}/${zahl} Lints in Ordnung in ${((Date.now() - t00) / 1000).toFixed(0)} s${schlecht.length ? '. Fehler: ' + schlecht.join(', ') : ''}`);
  process.exit(schlecht.length ? 1 : 0);
});
