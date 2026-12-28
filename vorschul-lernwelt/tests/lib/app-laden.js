/* App-Dateien ohne Browser laden (Eigenschaftsprüfungen der Stationen in Node).

   Früher lief jede Datei mit vm.runInContext in einer eigenen Umgebung. Dort geht jeder Zugriff auf Array, Set, Object … durch einen
   Abfangmechanismus von Node: Bei Millionen kleiner Aufrufe kostet das mehr als das Rechnen selbst. Hier wird jede Datei unverändert als
   Funktion ausgeführt, die genau die mitgegebenen Namen kennt. Alles, was es nur in Node gibt (process, setTimeout, fetch …), ist verdeckt:
   Ein Zugriff darauf schlägt fehl wie bisher.

   laden(root, ['js/games/…'], { window, console }) */
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const SPRACHE = new Set(vm.runInNewContext('Object.getOwnPropertyNames(globalThis)')); // was die Sprache selbst mitbringt
const NUR_NODE = Object.getOwnPropertyNames(globalThis).filter((n) => /^[A-Za-z_$][\w$]*$/.test(n) && !SPRACHE.has(n)).concat('require', 'module', 'exports', '__filename', '__dirname');

module.exports = function laden(root, dateien, namen) {
  const p = Array.from(new Set(Object.keys(namen).concat(NUR_NODE)));
  dateien.forEach((f) => {
    const fn = vm.compileFunction(fs.readFileSync(path.join(root, f), 'utf8'), p, { filename: f });
    fn(...p.map((n) => namen[n]));
  });
};
