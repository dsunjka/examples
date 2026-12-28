/* ==========================================================================
   Station M5.1 „Zahlen und Zahlenstrahl“ (Plan docs/gymnasium/KONZEPT.md 4.1; Recherche mathe.md 5.1.1).
   Fünf Fertigkeiten zu je acht Stufen: Große Zahlen, Zahlenstrahl, Runden, Ordnen, Negative Zahlen und Betrag.
   Stufen 1–2 natürliche Zahlen mit Bild oder Auswahl, 3–5 große und negative Zahlen selbst eingeben und Einteilungen ablesen,
   6–8 Einteilung selbst wählen, rückwärts runden, Betrag, Fehlersuche und Gegenbeispiele.
   Braucht _rahmen.js und zahlen-strahl.js. Zahlen bleiben unter 10^15, also überall ganze Zahlen ohne Rundungsfehler.
   Unabhängiger Löser und Eigenschaftstests: tests/lib/gym-zahlen-props.js.
   ========================================================================== */
(function () {
  'use strict';
  const LT = window.LT;
  const G = LT.gym;
  const Z = G.zahl;
  const M = G.m5z;

  /* ======================= Helfer ======================= */
  const num = (n) => Z.fmt(n); // Tausenderpunkt, echtes Minuszeichen
  const SHY = '\u00AD'; // weiches Trennzeichen: lange Zahlwörter brechen an sinnvollen Stellen um
  const roundTo = (n, p) => Math.floor((n + p / 2) / p) * p; // nur für n >= 0 und gerades p
  /** Eingabetext → ganze Zahl | null */
  const val = (s) => { const p = Z.parse(s); return p.ok && Z.isInt(p.q) ? Number(p.q.n) : null; };
  const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
  const pick = (R, make, ok) => { for (let i = 0; i < 60; i++) { const x = make(); if (ok(x)) return x; } return null; };
  const distinct = (R, n, lo, hi) => { const s = new Set(); while (s.size < n) s.add(R.int(lo, hi)); return Array.from(s); };
  const uniq = (list) => Array.from(new Set(list));
  const input = (k, q, a, o) => Object.assign({ type: 'input', k, q, a, form: 'int', keys: [] }, o);
  const minus = { keys: ['minus'] };

  /* ---------------- Zahlwörter ---------------- */
  const ONES = ['', 'ein', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht', 'neun', 'zehn', 'elf', 'zwölf', 'dreizehn', 'vierzehn', 'fünfzehn', 'sechzehn', 'siebzehn', 'achtzehn', 'neunzehn'];
  const TENS = ['', '', 'zwanzig', 'dreißig', 'vierzig', 'fünfzig', 'sechzig', 'siebzig', 'achtzig', 'neunzig'];
  function below1000(n, last) {
    const h = Math.floor(n / 100), r = n % 100;
    let s = h ? ONES[h] + 'hundert' : '';
    if (!r) return s;
    if (h) s += SHY;
    if (r < 20) return s + (r === 1 && last ? 'eins' : ONES[r]);
    return s + (r % 10 ? ONES[r % 10] + 'und' + SHY : '') + TENS[Math.floor(r / 10)];
  }
  const BIG = [[1e12, 'Billion', 'Billionen'], [1e9, 'Milliarde', 'Milliarden'], [1e6, 'Million', 'Millionen']];
  function words(n) {
    const out = [];
    BIG.forEach(([v, one, many]) => {
      const g = Math.floor(n / v) % 1000;
      if (g) out.push(g === 1 ? 'eine ' + one : below1000(g, false) + ' ' + many);
    });
    const t = Math.floor(n / 1000) % 1000, r = n % 1000;
    const low = (t ? below1000(t, false) + SHY + 'tausend' + (r ? SHY : '') : '') + (r ? below1000(r, true) : '');
    if (low) out.push(low);
    return out.join(' ');
  }
  /** Eine Dreiergruppe, deren Zahlwort eindeutig schön ist (keine „einhundertein Millionen“) */
  const group = (R, lo = 1, hi = 999) => { let g = R.int(lo, hi); if (g > 1 && g % 100 === 1) g += 1; return g; };
  const pad3 = (g) => String(g).padStart(3, '0');
  const GROUP_NAMES = ['Billionen', 'Milliarden', 'Millionen', 'Tausender', 'Einer'];
  const groupsOf = (n) => [1e12, 1e9, 1e6, 1e3, 1].map((v) => Math.floor(n / v) % 1000);

  const STELLE = ['Einerstelle', 'Zehnerstelle', 'Hunderterstelle', 'Tausenderstelle', 'Zehntausenderstelle', 'Hunderttausenderstelle', 'Millionenstelle'];
  const PLACE = { 10: 'Zehner', 100: 'Hunderter', 1000: 'Tausender', 10000: 'Zehntausender', 100000: 'Hunderttausender', 1000000: 'Millionen' };
  const stelleOf = (p) => PLACE[p] + 'stelle';

  /* ---------------- Römische Zahlen (nur zum Vergleich) ---------------- */
  const ROMAN = [[1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']];
  const roman = (n) => ROMAN.reduce((s, [v, c]) => { while (n >= v) { s += c; n -= v; } return s; }, '');

  /* ======================= Fertigkeit 1: Große Zahlen ======================= */
  const wordTask = (R, k, n, places) => ({ type: 'm5z-tafel', k, q: `Schreibe in die Stellenwerttafel: ${words(n)}`, say: `Schreibe in die Stellenwerttafel: ${words(n).split(SHY).join('')}`, places, a: String(n),
    tip: 'Jede Gruppe (Millionen, Tausender, Einer) hat drei Stellen. Wird eine Stelle nicht genannt, steht dort eine 0.',
    sol: `Millionen ${pad3(Math.floor(n / 1e6))}, Tausender ${pad3(Math.floor(n / 1000) % 1000)}, Einer ${pad3(n % 1000)}: zusammen ${num(n)}.` });

  const stellen = [
    /* 1 Ziffer an einer Stelle */ (R) => {
      const len = R.int(5, 6);
      const d = R.sample(range(0, 9), len);
      if (d[0] === 0) { d[0] = d[1]; d[1] = 0; }
      const n = Number(d.join('')), pos = R.int(1, len - 1), right = d[len - 1 - pos];
      const opts = [right].concat(R.sample(d.filter((x) => x !== right), 3));
      return { type: 'choice', k: 'ziffer', q: `Welche Ziffer steht bei ${num(n)} an der ${STELLE[pos]}?`,
        options: opts.map((x) => ({ v: String(x), text: String(x), why: `Die ${x} steht an der ${STELLE[len - 1 - d.indexOf(x)]}. Zähle von rechts: Einer, Zehner, Hunderter, Tausender …` })), a: String(right),
        tip: 'Zähle die Stellen von rechts: Einer, Zehner, Hunderter, Tausender, Zehntausender, Hunderttausender.',
        sol: `Von rechts gezählt ist die ${STELLE[pos]} die ${pos + 1}. Stelle. Dort steht die ${right}.` };
    },
    /* 2 Stellenwerte in die Tafel */ (R) => {
      const pos = R.sample(range(0, 5), R.int(3, 4)).sort((a, b) => b - a);
      if (pos[0] < 3) pos[0] = R.int(3, 5);
      const names = ['Einer', 'Zehner', 'Hunderter', 'Tausender', 'Zehntausender', 'Hunderttausender'];
      const parts = pos.map((p) => [R.int(1, 9), p]);
      const n = parts.reduce((s, [z, p]) => s + z * 10 ** p, 0);
      return { type: 'm5z-tafel', k: 'stellenwerte', q: `Lege in die Stellenwerttafel: ${parts.map(([z, p]) => `${z} ${names[p]}`).join(', ')}.`, places: 6, a: String(n),
        tip: 'Jede genannte Stelle bekommt ihre Ziffer. Stellen dazwischen und dahinter, die nicht genannt sind, bekommen eine 0.',
        sol: `Alle nicht genannten Stellen nach der ersten Ziffer sind 0: ${num(n)}.` };
    },
    /* 3 Zahlwort über eine Million */ (R) => {
      const mio = group(R);
      let t = R.chance(0.3) ? 0 : group(R, 1, R.chance(0.5) ? 99 : 999);
      const r = R.chance(0.2) ? 0 : R.int(1, R.chance(0.5) ? 99 : 999);
      if (mio >= 100 && t >= 100 && r >= 100) t %= 100; // mindestens eine Stelle ist eine 0 oder wird nicht genannt
      return wordTask(R, 'wort-tafel', mio * 1e6 + t * 1000 + r, 9);
    },
    /* 4 Vorgänger und Nachfolger */ (R) => {
      const e = R.int(3, 8), base = R.int(2, 99) * 10 ** e + (R.chance(0.3) ? R.int(1, 9) * 10 ** (e - 1) : 0);
      const after = R.chance(0.5);
      const n = after ? base - 1 : base, a = after ? base : base - 1;
      const [ask, other] = after ? ['Nachfolger', 'Vorgänger'] : ['Vorgänger', 'Nachfolger'];
      return input(after ? 'nachfolger' : 'vorgaenger', `Wie heißt der ${ask} von ${num(n)}?`, a, {
        tip: `Der ${ask} ist um 1 ${after ? 'größer' : 'kleiner'}. Achte auf den Übertrag über mehrere Stellen.`,
        sol: `${num(n)} ${after ? '+' : '−'} 1 = ${num(a)}.`,
        explain: (given) => {
          const v = val(given);
          if (v === n) return `Das ist die Zahl selbst. Der ${ask} ist um 1 ${after ? 'größer' : 'kleiner'}.`;
          if (v === (after ? n - 1 : n + 1)) return `Das ist der ${other}. Der ${ask} ist um 1 ${after ? 'größer' : 'kleiner'}.`;
          return `Nur um 1 ${after ? 'weiter' : 'zurück'}: Rechne von rechts, der Übertrag kann mehrere Stellen ändern.`;
        } });
    },
    /* 5 Milliarden und Billionen mit Ziffern */ (R) => {
      const g = [group(R, 1, 17), 0, 0, 0, 0];
      for (let i = 1; i < 5; i++) g[i] = R.chance(0.35) ? 0 : group(R, 1, R.chance(0.4) ? 99 : 999);
      if (R.chance(0.35)) { g[1] = g[1] || g[0]; g[0] = 0; } // ein Teil beginnt mit Milliarden
      if (!g[0] && !g[1]) g[1] = group(R);
      const n = g.reduce((s, x) => s * 1000 + x, 0);
      return input('zahlwort-gross', `Schreibe mit Ziffern: ${words(n)}`, n, {
        say: `Schreibe mit Ziffern: ${words(n).split(SHY).join('')}`,
        tip: 'Gruppen zu drei Stellen: Billionen, Milliarden, Millionen, Tausender, Einer. Fehlt eine Gruppe, stehen dort 000.',
        sol: `Gruppe für Gruppe mit drei Stellen ergibt das ${num(n)}.`,
        explain: (given) => {
          const v = val(given);
          if (v === null) return null;
          const want = groupsOf(n), got = groupsOf(v), i = want.findIndex((x, j) => x !== got[j]);
          const len = String(n).length, have = String(v).length;
          const count = have < len ? 'Deine Zahl hat zu wenige Stellen: Jede Gruppe nach der ersten braucht drei Stellen. ' : have > len ? 'Deine Zahl hat zu viele Stellen. ' : '';
          return count + (i < 0 ? 'Prüfe die vorderste Gruppe.' : `Vergleiche die Gruppe „${GROUP_NAMES[i]}“ mit dem Zahlwort.`);
        } });
    },
    /* 6 größte und kleinste Zahl aus Ziffernkarten */ (R) => {
      const k = R.int(4, 6), zero = R.chance(0.7);
      const cards = R.shuffle((zero ? [0] : []).concat(R.sample(range(1, 9), zero ? k - 1 : k)));
      const small = R.chance(0.6);
      const up = cards.slice().sort((a, b) => a - b);
      if (up[0] === 0) { up[0] = up[1]; up[1] = 0; }
      const a = (small ? up : cards.slice().sort((x, y) => y - x)).join('');
      let pic = `<svg viewBox="0 0 ${k * 54} 70" xmlns="http://www.w3.org/2000/svg">`;
      cards.forEach((c, i) => { pic += `<rect x="${i * 54 + 4}" y="4" width="46" height="62" rx="8" fill="#fff4dc" stroke="#e09b00" stroke-width="3"/><text x="${i * 54 + 27}" y="47" font-size="34" font-weight="800" text-anchor="middle" fill="#2b2d42">${c}</text>`; });
      return input('karten', `Lege aus den Karten ${cards.join(', ')} die ${small ? 'kleinste' : 'größte'} mögliche Zahl. Jede Karte genau einmal, die 0 nicht an den Anfang.`, Number(a), { pic: pic + '</svg>',
        tip: 'Die vorderste Stelle zählt am meisten. Überlege, welche Karte dorthin darf.',
        sol: small ? `Vorne die kleinste Ziffer außer 0, dann aufsteigend: ${num(Number(a))}.` : `Von vorn nach hinten absteigend: ${num(Number(a))}.`,
        explain: (given) => {
          const s = String(given).replace(/\./g, '');
          if (/^0/.test(s)) return 'Eine Zahl beginnt nicht mit der 0.';
          if (s.split('').sort().join('') !== a.split('').sort().join('')) return 'Du brauchst jede Karte genau einmal, keine mehr und keine weniger.';
          return small ? 'Es geht noch kleiner: Vorne soll die kleinste Ziffer außer 0 stehen, danach folgen die anderen aufsteigend (die 0 zuerst).' : 'Es geht noch größer: Die größte Ziffer gehört nach vorn, danach wird es immer kleiner.';
        } });
    },
    /* 7 Bündeln über die Million, römische Schreibweise zum Vergleich */ (R) => {
      const kind = R.int(0, 2);
      if (kind === 2) {
        const values = R.sample([4, 9, 14, 19, 24, 40, 44, 49, 60, 90, 99, 110, 140, 160, 400, 440, 600, 900, 1100, 1500, 1900, 2024, 2030], 4);
        const a = {};
        values.forEach((v, i) => { a['r' + i] = String(v); });
        return { type: 'match', k: 'roemisch', q: 'Zum Vergleich: Ordne jeder römischen Zahl dieselbe Zahl in unserer Schreibweise zu.', left: values.map((v, i) => ({ v: 'r' + i, text: roman(v) })), right: values.map(String), a,
          tip: 'I = 1, V = 5, X = 10, L = 50, C = 100, D = 500, M = 1000. Steht ein kleineres Zeichen vor einem größeren, wird es abgezogen.',
          sol: 'Römisch behält jedes Zeichen seinen Wert. In unserem Zehnersystem bestimmt die Stelle, was eine Ziffer wert ist.' };
      }
      const unit = R.pick([100, 1000, 10000, 100000]), many = R.int(12, 999);
      const n = many * unit, name = PLACE[unit], zeros = String(unit).length - 1;
      const explain = (given) => {
        const v = val(given), want = kind ? n : many;
        if (v !== null && (v === want * 10 || v * 10 === want || v === want * 100 || v * 100 === want)) return `Prüfe die Nullen: Ein ${name} ist ${num(unit)}, hat also ${zeros} Nullen.`;
        return `Ein ${name} ist ${num(unit)}. ${kind ? 'Nimm diesen Wert so oft, wie angegeben.' : 'Frage dich, wie oft dieser Wert in die Zahl passt.'}`;
      };
      return kind
        ? input('buendel-zahl', `Welche Zahl sind ${num(many)} ${name}?`, n, { tip: `Ein ${name} hat ${zeros} Nullen.`, sol: `${num(many)} · ${num(unit)} = ${num(n)}.`, explain })
        : input('buendel-anzahl', `Wie viele ${name} sind zusammen ${num(n)}?`, many, { tip: `Ein ${name} hat ${zeros} Nullen. Streiche von der Zahl ebenso viele.`, sol: `${num(n)} : ${num(unit)} = ${num(many)}.`, explain });
    },
    /* 8 Fehlersuche */ (R) => {
      const g = [group(R, 101, 999), group(R, 1, R.chance(0.4) ? 99 : 999), R.int(1, R.chance(0.4) ? 99 : 999)];
      const n = g[0] * 1e6 + g[1] * 1000 + g[2];
      const right = g.map(pad3).join('');
      const at = R.int(0, 8);
      let other = (Number(right[at]) + R.int(1, 9)) % 10;
      if (at === 0 && other === 0) other = (Number(right[at]) % 9) + 1;
      const shown = right.slice(0, at) + other + right.slice(at + 1);
      const rows = ['Millionen', 'Tausender', 'Einer'], cols = ['Hunderterstelle', 'Zehnerstelle', 'Einerstelle'];
      let s = '<svg class="m5z-grid" viewBox="0 0 320 232" xmlns="http://www.w3.org/2000/svg">';
      ['H', 'Z', 'E'].forEach((h, c) => { s += `<text x="${140 + c * 70}" y="18" font-size="16" font-weight="800" text-anchor="middle" fill="#5c6080">${h}</text>`; });
      const labels = {}, why = {};
      for (let i = 0; i < 9; i++) {
        const r = Math.floor(i / 3), c = i % 3, x = 108 + c * 70, y = 26 + r * 70;
        if (!c) s += `<text x="4" y="${y + 38}" font-size="17" font-weight="700" fill="#2b2d42">${rows[r]}</text>`;
        s += `<g data-hit="c${i}"><rect x="${x}" y="${y}" width="64" height="62" rx="10" fill="#fff" stroke="#c9cde0" stroke-width="2"/><text x="${x + 32}" y="${y + 42}" font-size="30" font-weight="800" text-anchor="middle" fill="#2b2d42">${shown[i]}</text></g>`;
        labels['c' + i] = `${rows[r]}, ${cols[c]}`;
        why['c' + i] = `Diese Ziffer stimmt. Lies im Zahlwort die Gruppe „${rows[r]}“ und die anderen Gruppen noch einmal Stelle für Stelle.`;
      }
      return { type: 'tap', k: 'fehlerziffer', q: `Mia sollte ${words(n)} mit Ziffern schreiben. Genau eine Ziffer ist falsch. Tippe sie an.`, say: `Mia sollte ${words(n).split(SHY).join('')} mit Ziffern schreiben. Genau eine Ziffer ist falsch. Tippe sie an.`,
        svg: s + '</svg>', a: 'c' + at, labels, why, sofort: false, flag: true,
        tip: 'Vergleiche Gruppe für Gruppe: erst die Millionen, dann die Tausender, dann die Einer.',
        sol: `Richtig ist ${num(n)}. In der Gruppe „${rows[Math.floor(at / 3)]}“ steht an der ${cols[at % 3]} eine ${right[at]}, nicht ${other}.` };
    },
  ];

  /* ======================= Fertigkeit 2: Zahlenstrahl ======================= */
  const lineSpec = (lo, step, labels) => {
    const s = { lo, step, n: 10 };
    s.labels = M.labelsFor(s, [labels, [0, 5, 10], [0, 10]]);
    return s;
  };
  const at = (s, i) => s.lo + i * s.step;
  const worth = (s) => {
    const i = s.labels[0], j = s.labels[1];
    return `Zwischen ${num(at(s, i))} und ${num(at(s, j))} liegen ${j - i} Abstände, ein Abstand ist also ${num(s.step)} wert.`;
  };
  const lineExplain = (s, target) => (given) => {
    const v = val(given);
    if (v === null) return null;
    const base = at(s, s.labels[0]);
    if (target !== 0 && v === -target) return `${worth(s)} Die 0 trennt die Seiten: negative Zahlen links, positive rechts.`;
    if (s.step > 1 && v === base + (target - base) / s.step) return `Du hast jeden Strich als 1 gezählt. ${worth(s)}`;
    if (Math.abs(v - target) === s.step) return `Du bist um einen Abstand verrutscht. ${worth(s)}`;
    return `${worth(s)} Zähle von ${num(base)} aus weiter.`;
  };
  const freeIndex = (R, s, lo = 0, hi = s.n) => R.pick(range(lo, hi).filter((i) => s.labels.indexOf(i) < 0 && at(s, i) !== 0));
  const TIP_LINE = 'Finde heraus, wie viel ein Abstand wert ist: Nimm zwei Zahlen am Strahl und zähle die Abstände (nicht die Striche) dazwischen.';
  const setTask = (s, target, o) => Object.assign({ type: 'm5z-strahl', k: 'setzen', q: `Setze die Marke bei ${num(target)}.`, lo: s.lo, step: s.step, n: s.n, labels: s.labels, zoom: 0, a: String(target),
    tip: TIP_LINE, sol: `${worth(s)} ${num(target)} liegt am grün markierten Teilstrich.`, explain: lineExplain(s, target) }, o);
  const readTask = (s, target, o) => input('ablesen', 'Auf welche Zahl zeigt der Pfeil?', target, Object.assign({ pic: M.line(Object.assign({}, s, { arrow: target })),
    tip: TIP_LINE, sol: `${worth(s)} Der Pfeil zeigt auf ${num(target)}.`, explain: lineExplain(s, target) }, o));
  const readChoice = (R, s, target) => {
    const i = (target - s.lo) / s.step, counted = at(s, s.labels[0]) + (i - s.labels[0]);
    const all = uniq([target, counted, target + s.step, target - s.step, target + 2 * s.step, target + 10 * s.step].filter((x) => x >= 0));
    const opts = all.slice(0, 4);
    return { type: 'choice', k: 'ablesen-wahl', q: 'Auf welche Zahl zeigt der Pfeil?', pic: M.line(Object.assign({}, s, { arrow: target })),
      options: opts.map((x) => ({ v: String(x), text: num(x), why: x === counted && s.step > 1 ? `Du hast jeden Strich als 1 gezählt. ${worth(s)}` : `${worth(s)} Zähle noch einmal.` })), a: String(target),
      tip: TIP_LINE, sol: `${worth(s)} Der Pfeil zeigt auf ${num(target)}.` };
  };
  const worthTask = (s) => {
    const i = s.labels[0], j = s.labels[1], diff = at(s, j) - at(s, i);
    return input('abstand', 'Wie viel ist ein Abstand zwischen zwei Teilstrichen wert?', s.step, { pic: M.line(s),
      tip: 'Nimm die beiden beschrifteten Zahlen: Wie groß ist ihr Unterschied, und wie viele Abstände liegen dazwischen?',
      sol: `Unterschied ${num(diff)}, verteilt auf ${j - i} Abstände: ${num(diff)} : ${j - i} = ${num(s.step)}.`,
      explain: (given) => {
        const v = val(given);
        if (v === diff) return 'Das ist der Unterschied der beiden Zahlen. Teile ihn noch durch die Zahl der Abstände dazwischen.';
        if (v !== null && v === diff / (j - i + 1)) return 'Du hast die Striche gezählt statt der Abstände: Zwischen 3 Strichen liegen nur 2 Abstände.';
        if (v === j - i) return 'Das ist die Zahl der Abstände. Gefragt ist, wie viel einer davon wert ist.';
        return 'Unterschied der beschrifteten Zahlen geteilt durch die Zahl der Abstände dazwischen.';
      } });
  };

  /* Einteilung selbst wählen */
  function teilung(R, from, steps) {
    const s = R.pick(steps);
    const idx = pick(R, () => R.sample(range(from, from + 10).filter((i) => i !== 0), 3).sort((a, b) => a - b), (x) => {
      const min = Math.min(0, x[0]), max = Math.max(0, x[2]);
      return max - min >= 5 && (from === 0 || (x[0] < 0 && x[2] > 0));
    });
    if (!idx) return null;
    const values = idx.map((i) => i * s);
    const target = from ? R.pick(values.filter((v) => v < 0)) : R.pick(values);
    const t = { values, from, n: 10 };
    const cand = uniq([s * 2, s * 5, s / 2, s / 5, s * 10].filter((x) => Number.isInteger(x) && x > 0));
    const wrong = R.shuffle(cand.filter((x) => M.stepProblem(t, x)));
    const others = wrong.concat(R.shuffle(cand.filter((x) => !M.stepProblem(t, x)))).slice(0, 3);
    const list = values.map(num);
    return { type: 'm5z-teilung', k: from ? 'einteilung-negativ' : 'einteilung',
      q: `Auf dem Strahl sollen ${list[0]}, ${list[1]} und ${list[2]} genau auf Teilstrichen liegen. Er hat 10 Abstände, ${from ? 'die 0 steht in der Mitte' : 'er beginnt bei 0'}. ${from ? 'Zwischen der kleinsten und der größten Zahl sollen mindestens 5 Abstände liegen' : 'Die größte Zahl soll mindestens beim 5. Teilstrich liegen'}. Wähle die Einteilung und setze die Marke bei ${num(target)}.`,
      values, target, from, n: 10, steps: [s].concat(others).sort((a, b) => a - b), a: { step: s, at: target },
      tip: 'Die größte Zahl (und die kleinste) muss noch auf den Strahl passen. Jede Zahl muss ein Vielfaches von einem Abstand sein.',
      sol: `Mit Abständen von ${num(s)} reicht der Strahl von ${num(from * s)} bis ${num((from + 10) * s)}, und alle Zahlen liegen auf Strichen. ${num(target)} sind ${Math.abs(target / s)} Abstände ${target < 0 ? 'links' : 'rechts'} von der 0.` };
  }

  /* Lupe: Zahl mit feineren Stellen als der erste Strahl */
  function zoomTask(R, lo, s0, zoom, read) {
    const fine = s0 / 10 ** zoom;
    // bei zweimal Lupe darf die mittlere Stelle 0 sein, die feinste nie (sonst bräuchte es die zweite Lupe nicht)
    const off = zoom > 1 ? R.int(0, 9) * (s0 / 10) + R.int(1, 9) * fine : R.int(1, 9) * fine;
    const target = lo + R.int(0, 9) * s0 + off;
    const s = { lo, step: s0, n: 10, labels: [0, 5, 10] };
    const seg = lo + Math.floor((target - lo) / s0) * s0;
    return { type: read ? 'm5z-ablesen' : 'm5z-strahl', k: read ? 'lupe-ablesen' : 'lupe-setzen',
      q: read ? 'Auf welche Zahl zeigt der Pfeil? Nimm die Lupe, um genau abzulesen.' : `Setze die Marke genau bei ${num(target)}. Nimm dafür die Lupe.`,
      lo, step: s0, n: 10, labels: s.labels, zoom, a: String(target), mark: read ? String(target) : undefined,
      tip: 'Suche zuerst den großen Abschnitt, in dem die Zahl liegt. Nach der Lupe ist jeder Abstand nur noch ein Zehntel so groß.',
      sol: `${num(target)} liegt zwischen ${num(seg)} und ${num(seg + s0)}. Mit der Lupe findest du die genaue Stelle.`,
      explain: (given, res) => {
        if (res.code === 'vorzeichen') return 'Links von der 0 stehen die negativen Zahlen.';
        if (read) return res.code === 'nachbar' ? 'Um einen kleinen Abstand verzählt. Zähle nach der Lupe noch einmal genau.' : 'Lies erst ab, zwischen welchen zwei Zahlen der Pfeil steht, und zähle nach der Lupe die kleinen Abstände.';
        const v = val(given);
        return v !== null && v >= seg && v <= seg + s0 ? `Der Abschnitt stimmt. Jetzt ist ein kleiner Abstand ${num(fine)} wert: Zähle noch einmal.` : `Die Zahl liegt zwischen ${num(seg)} und ${num(seg + s0)}. Vergrößere diesen Abschnitt mit der Lupe.`;
      } };
  }

  const strahl = [
    /* 1 kleine Zahlen */ (R) => {
      const s = lineSpec(0, R.pick([1, 2, 5, 10]), [0, 5, 10]);
      const target = at(s, freeIndex(R, s));
      return R.chance(0.5) ? setTask(s, target) : readChoice(R, s, target);
    },
    /* 2 Ausschnitte bis zur Tausend */ (R) => {
      const step = R.pick([5, 10, 20, 50, 100]);
      const s = lineSpec(R.int(1, 12) * 5 * step, step, [0, 5, 10]);
      const target = at(s, freeIndex(R, s));
      return R.chance(0.5) ? setTask(s, target) : readChoice(R, s, target);
    },
    /* 3 große Zahlen: Einteilung ablesen */ (R) => {
      const step = R.pick([100, 250, 500, 1000, 2000, 5000, 10000]);
      const s = lineSpec(R.int(3, 45) * 2 * step, step, R.pick([[0, 4], [0, 5], [2, 6], [1, 6], [3, 8]]));
      return R.chance(0.35) ? worthTask(s) : readTask(s, at(s, freeIndex(R, s)));
    },
    /* 4 negative Zahlen */ (R) => {
      const step = R.pick([1, 2, 5, 10]), zero = R.int(3, 7);
      const s = lineSpec(-zero * step, step, [zero, zero >= 5 ? zero - 5 : zero + 5].sort((a, b) => a - b));
      const i = R.chance(0.7) ? freeIndex(R, s, 0, zero - 1) : freeIndex(R, s);
      const target = at(s, i);
      return R.chance(0.5) ? setTask(s, target, {}) : readTask(s, target, minus);
    },
    /* 5 krumme Beschriftung, auch unter null */ (R) => {
      const step = R.pick([20, 25, 50, 200, 250, 500, 1000, 5000]);
      const s = lineSpec(R.int(-20, 20) * step, step, R.pick([[2, 7], [1, 6], [3, 7], [4, 9]]));
      const kind = R.next(), target = at(s, freeIndex(R, s));
      if (kind < 0.25) return worthTask(s);
      return kind < 0.6 ? readTask(s, target, minus) : setTask(s, target);
    },
    /* 6 Einteilung selbst wählen */ (R) => teilung(R, 0, [5, 10, 20, 50, 100, 200, 500, 1000, 5000, 10000, 50000, 200000]),
    /* 7 Lupe */ (R) => {
      const s0 = R.pick([1000, 10000, 100000, 1000000]);
      return zoomTask(R, R.int(0, 8) * 10 * s0, s0, R.int(1, 2), R.chance(0.4));
    },
    /* 8 gemischt: Einteilung mit negativen Zahlen, Mitte, Lupe unter null */ (R) => {
      const kind = R.int(0, 2);
      if (kind === 0) return teilung(R, -5, [2, 5, 10, 20, 50, 100, 500, 1000, 10000]);
      if (kind === 1) {
        const step = R.pick([100, 1000, 10000]);
        return zoomTask(R, -R.int(1, 5) * 10 * step, step, R.int(1, 2), R.chance(0.5));
      }
      const m = R.pick([1, 5, 10, 100, 1000]), x = -R.int(2, 60) * m;
      let y = R.int(-20, 60) * m;
      if (y <= x) y = x + R.int(2, 40) * m;
      if ((x + y) % 2) y += 1;
      const mid = (x + y) / 2, half = (y - x) / 2;
      return input('mitte', `Welche Zahl liegt auf der Zahlengeraden genau in der Mitte zwischen ${num(x)} und ${num(y)}?`, mid, Object.assign({
        tip: 'Bestimme zuerst, wie weit die beiden Zahlen auseinander liegen. Gehe dann die Hälfte davon von einer Zahl aus.',
        sol: `Der Abstand ist ${num(y - x)}, die Hälfte ${num(half)}. Von ${num(x)} aus ${num(half)} nach rechts: ${num(mid)}.`,
        explain: (given) => {
          const v = val(given);
          if (v === half && half !== mid) return 'Das ist der halbe Abstand. Gehe ihn noch von der linken Zahl aus nach rechts.';
          if (v === y - x) return 'Das ist der ganze Abstand. Die Mitte liegt nach der Hälfte davon.';
          if (v === -mid) return 'Achte auf die Seite der 0: Liegt die Mitte näher an der linken oder an der rechten Zahl?';
          return 'Probe: Von der Mitte muss es zu beiden Zahlen gleich weit sein.';
        } }, minus));
    },
  ];

  /* ======================= Fertigkeit 3: Runden ======================= */
  const RULE = 'Schau auf die Ziffer rechts neben der Rundungsstelle: 0 bis 4 abrunden, 5 bis 9 aufrunden.';
  const roundExplain = (n, p) => (given) => {
    const v = val(given);
    if (v === null) return null;
    const right = roundTo(n, p), lower = Math.floor(n / p) * p, digit = Math.floor((n % p) / (p / 10));
    if (v === (right === lower ? lower + p : lower)) return `Falsche Richtung: Rechts neben der ${stelleOf(p)} steht eine ${digit}. Bei 0 bis 4 wird abgerundet, bei 5 bis 9 aufgerundet.`;
    const other = Object.keys(PLACE).map(Number).find((q) => q !== p && v === roundTo(n, q));
    if (other) return `Du hast auf ${PLACE[other]} gerundet. Gefragt ist das Runden auf ${PLACE[p]}.`;
    if (v % p !== 0) return `Nach dem Runden auf ${PLACE[p]} stehen rechts von der ${stelleOf(p)} nur noch Nullen.`;
    if (right && (v * 10 === right || v === right * 10 || v * 100 === right || v * 1000 === right)) return 'Die Ziffern passen, aber die Stellen nicht: Beim Runden bleiben alle Stellen erhalten, sie werden zu Nullen.';
    return `Suche die ${stelleOf(p)} und schau nur auf die Ziffer rechts daneben. ${RULE}`;
  };
  const roundInput = (k, q, n, p) => input(k, q, roundTo(n, p), { tip: RULE,
    sol: `Rechts neben der ${stelleOf(p)} steht eine ${Math.floor((n % p) / (p / 10))}, also wird ${roundTo(n, p) > n ? 'auf' : 'ab'}gerundet: ${num(roundTo(n, p))}.`, explain: roundExplain(n, p) });
  const notMultiple = (R, lo, hi, p) => { const n = R.int(lo, hi); return n % p ? n : n + R.int(1, p - 1); };

  const runden = [
    /* 1 Auswahl mit Bild */ (R) => {
      const p = R.pick([10, 100]), lower = R.int(1, 98) * p, n = lower + R.int(1, 9) * (p / 10);
      const right = roundTo(n, p), other = right === lower ? lower + p : lower;
      const opts = uniq([right, other, roundTo(n, p * 10), right + p, right - p].filter((x) => x >= 0)).slice(0, 4);
      const d = (n % p) / (p / 10);
      return { type: 'choice', k: 'runden-wahl', q: `Runde ${num(n)} auf ${PLACE[p]}.`, pic: M.line({ lo: lower, step: p / 10, n: 10, labels: [0, 10], arrow: n }),
        options: opts.map((x) => ({ v: String(x), text: num(x), why: x === other ? `Rechts neben der ${stelleOf(p)} steht eine ${d}: ${d >= 5 ? 'ab 5 wird aufgerundet' : 'bis 4 wird abgerundet'}.` : `${num(x)} ist nicht der nächste ${PLACE[p]} neben ${num(n)}. Schau am Strahl, welche beiden in Frage kommen.` })),
        a: String(right), tip: RULE, sol: `${num(n)} liegt zwischen ${num(lower)} und ${num(lower + p)} und wird zu ${num(right)}.` };
    },
    /* 2 Eingabe bis Tausender, immer mit Zahlen über 1.000 */ (R) => {
      const p = R.pick([10, 100, 1000]), n = notMultiple(R, Math.max(1001, 2 * p), p === 1000 ? 95 * p : 9890, p);
      return roundInput('runden-stelle', `Runde ${num(n)} auf ${PLACE[p]}.`, n, p);
    },
    /* 3 große Zahlen */ (R) => {
      const p = R.pick([1000, 10000, 100000, 1000000]), n = notMultiple(R, 2 * p, Math.min(990 * p, 99000000), p);
      return roundInput('runden-gross', `Runde ${num(n)} auf ${PLACE[p]}.`, n, p);
    },
    /* 4 Sachzusammenhang, Übertrag über die Neun */ (R) => {
      const p = R.pick([10, 100, 1000]);
      const n = R.chance(0.6) ? R.int(2, 90) * p * 10 - R.int(1, p / 2) : notMultiple(R, 12 * p, 95 * p, p);
      // Stadion und Stadt nur mit Anzahlen, die dazu passen
      const text = R.pick([n >= 4000 && n <= 90000 ? `In ein Stadion passen ${num(n)} Menschen.` : `In diesem Jahr kamen ${num(n)} Menschen ins Museum.`,
        n >= 5000 ? `Eine Stadt hat ${num(n)} Einwohner.` : `In einem Dorf leben ${num(n)} Menschen.`, `Ein Verlag druckt ${num(n)} Hefte.`, `Im Lager liegen ${num(n)} Schrauben.`]);
      return roundInput('runden-sache', `${text} Im Bericht wird auf ${PLACE[p]} gerundet. Welche Zahl steht dort?`, n, p);
    },
    /* 5 welche Zahlen ergeben gerundet … */ (R) => {
      const p = R.pick([10, 100, 1000, 10000]), t = R.int(2, 95) * p, h = p / 2;
      const all = [t - h - 1, t - h, t + h - 1, t + h, t - R.int(1, h - 1), t + R.int(h + 1, p)];
      const opts = R.sample(uniq(all), 5);
      return { type: 'choice', k: 'gerundet-zu', q: `Welche Zahlen ergeben auf ${PLACE[p]} gerundet ${num(t)}?`,
        options: opts.map((x) => ({ v: String(x), text: num(x), why: `${num(x)} wird auf ${num(roundTo(x, p))} gerundet.` })), a: opts.filter((x) => roundTo(x, p) === t).map(String),
        tip: 'Bestimme die kleinste und die größte Zahl, die noch dazugehören. Die Hälfte wird immer aufgerundet.',
        sol: `Dazu gehören alle Zahlen von ${num(t - h)} bis ${num(t + h - 1)}.` };
    },
    /* 6 rückwärts: größte oder kleinste */ (R) => {
      const p = R.pick([10, 100, 1000, 10000]), t = R.int(2, 99) * p, big = R.chance(0.5);
      const lo = t - p / 2, hi = t + p / 2 - 1, a = big ? hi : lo;
      return input(big ? 'rueck-groesste' : 'rueck-kleinste', `Was ist die ${big ? 'größte' : 'kleinste'} natürliche Zahl, die auf ${PLACE[p]} gerundet ${num(t)} ergibt?`, a, {
        tip: 'Ab der Hälfte wird aufgerundet. Probiere Zahlen knapp unter und knapp über der gesuchten aus.',
        sol: `Von ${num(lo)} bis ${num(hi)} wird jede Zahl zu ${num(t)} gerundet. Die ${big ? 'größte' : 'kleinste'} ist ${num(a)}.`,
        explain: (given) => {
          const v = val(given);
          if (v === null) return null;
          if (v === (big ? lo : hi)) return `Das ist die ${big ? 'kleinste' : 'größte'} passende Zahl. Gefragt ist die ${big ? 'größte' : 'kleinste'}.`;
          if (roundTo(v, p) !== t) return `Probe: ${num(v)} wird auf ${num(roundTo(v, p))} gerundet, nicht auf ${num(t)}.`;
          return `${num(v)} passt zwar, aber es gibt noch eine ${big ? 'größere' : 'kleinere'} Zahl, die auch zu ${num(t)} gerundet wird.`;
        } });
    },
    /* 7 beide Grenzen */ (R) => {
      const p = R.pick([100, 1000, 10000, 100000]), t = R.int(2, 990) * p, lo = t - p / 2, hi = t + p / 2 - 1;
      return { type: 'input', k: 'rueck-bereich', q: `Welche natürlichen Zahlen ergeben auf ${PLACE[p]} gerundet ${num(t)}? Gib die kleinste und die größte davon an.`,
        fields: [{ label: 'kleinste', a: lo, form: 'int', keys: [] }, { label: 'größte', a: hi, form: 'int', keys: [] }],
        tip: 'Ab der Hälfte wird aufgerundet. Darum liegt die Grenze unten genau auf der Hälfte, oben eins davor.',
        sol: `Die kleinste ist ${num(lo)} (wird gerade noch aufgerundet), die größte ${num(hi)}.`,
        explain: (given) => {
          const [x, y] = given.map(val);
          const bad = (v, label, edge) => (v === null || v === edge ? '' : roundTo(v, p) !== t ? `${label}: ${num(v)} wird auf ${num(roundTo(v, p))} gerundet, nicht auf ${num(t)}. ` : `${label}: ${num(v)} passt, liegt aber noch nicht am Rand. `);
          return (bad(x, 'Bei „kleinste“', lo) + bad(y, 'Bei „größte“', hi)).trim() || null;
        } };
    },
    /* 8 mehrfaches Runden und Gegenbeispiel */ (R) => {
      if (R.chance(0.5)) {
        const m = R.pick([1, 10, 100]);
        const n = (R.int(1, 98) * 1000 + 400 + R.int(45, 49)) * m + (m > 1 ? R.int(0, m - 1) : 0);
        const p1 = 10 * m, p2 = 100 * m, p3 = 1000 * m;
        const tom = roundTo(roundTo(roundTo(n, p1), p2), p3), jo = roundTo(n, p3);
        return { type: 'input', k: 'mehrfach', q: `Tom rundet ${num(n)} erst auf ${PLACE[p1]}, das Ergebnis auf ${PLACE[p2]} und dieses auf ${PLACE[p3]}. Jo rundet ${num(n)} sofort auf ${PLACE[p3]}. Was erhält jeder?`,
          fields: [{ label: 'Tom', a: tom, form: 'int', keys: [] }, { label: 'Jo', a: jo, form: 'int', keys: [] }],
          tip: 'Tom rundet jedes Mal das Ergebnis des Schritts davor weiter. Jo schaut nur auf eine einzige Ziffer der ursprünglichen Zahl.',
          sol: `Tom: ${num(roundTo(n, p1))}, dann ${num(roundTo(roundTo(n, p1), p2))}, dann ${num(tom)}. Jo: ${num(jo)}. Richtig gerundet wird nur in einem Schritt.`,
          explain: (given) => {
            const [x, y] = given.map(val);
            if (x === jo && y === jo) return 'Rechne Toms Weg Schritt für Schritt: Jedes Zwischenergebnis wird weitergerundet.';
            if (y === tom) return `Jo rundet sofort: Sie schaut nur auf die Ziffer rechts neben der ${stelleOf(p3)} der Zahl ${num(n)}.`;
            return 'Schreibe jedes Zwischenergebnis auf und runde dann weiter.';
          } };
      }
      const m = R.pick([1, 10, 100]), p1 = 10 * m, p2 = 100 * m;
      const bad = (R.int(1, 89) * 100 + R.int(45, 49)) * m;
      const good = new Set();
      while (good.size < 3) { const r = R.int(1, 99); if (r >= 45 && r <= 49) continue; good.add((R.int(1, 89) * 100 + r) * m); }
      const opts = [bad].concat(Array.from(good));
      return { type: 'choice', k: 'gegenbeispiel-runden', q: `Behauptung: „Erst auf ${PLACE[p1]} und dann auf ${PLACE[p2]} runden ergibt immer dasselbe wie sofort auf ${PLACE[p2]} runden.“ Tippe die Zahl an, die das widerlegt.`,
        options: opts.map((x) => ({ v: String(x), text: num(x), why: `Bei ${num(x)} ergeben beide Wege dasselbe. Das widerlegt die Behauptung nicht.` })), a: String(bad),
        tip: 'Gefährlich sind Zahlen, bei denen der erste Schritt aus einer 4 eine 5 macht.',
        sol: `${num(bad)}: erst ${num(roundTo(bad, p1))}, dann ${num(roundTo(roundTo(bad, p1), p2))}. Sofort gerundet: ${num(roundTo(bad, p2))}.` };
    },
  ];

  /* Abgelöst (Stufe 2 mit Zahlen ab 20): nur noch für gespeicherte Fehlaufgaben */
  const rundenFrueher = {
    runden: (R) => {
      const p = R.pick([10, 100, 1000]), n = notMultiple(R, 2 * p, 95 * p, p);
      return roundInput('runden', `Runde ${num(n)} auf ${PLACE[p]}.`, n, p);
    },
  };

  /* ======================= Fertigkeit 4: Ordnen ======================= */
  /** Erklärt die erste falsche Nachbarschaft; val: Wert je v, show: Anzeige je v */
  const orderExplain = (valOf, show, rule) => (given) => {
    for (let i = 1; i < given.length; i++) {
      const a = given[i - 1], b = given[i];
      if (valOf[a] > valOf[b]) return `„${show[a]}“ steht vor „${show[b]}“, ist aber größer. ${typeof rule === 'function' ? rule(valOf[a], valOf[b]) : rule}`;
    }
    return null;
  };
  const orderTask = (k, q, values, o) => {
    const show = {}, valOf = {};
    const items = values.map((x) => { const it = typeof x === 'object' ? x : { v: String(x), text: num(x), n: x }; show[it.v] = it.text; valOf[it.v] = it.n; return { v: it.v, text: it.text }; });
    const a = items.map((x) => x.v).sort((x, y) => valOf[x] - valOf[y]);
    return Object.assign({ type: 'order', k, q, items, a, sep: ' < ', ends: ['kleinste', 'größte'], explain: orderExplain(valOf, show, o.rule), sol: `Von klein nach groß: ${a.map((v) => show[v]).join(' < ')}.`.slice(0, 400) }, o.task);
  };
  const BY_LENGTH = 'Vergleiche zuerst die Zahl der Stellen, bei gleich vielen die Ziffern von links.';
  const LEFT = 'Auf der Zahlengeraden steht die kleinere Zahl weiter links: Bei zwei negativen Zahlen ist es die mit dem größeren Betrag.';
  const inWords = (g) => [['Milliarden', 'Milliarde'], ['Millionen', 'Million'], ['Tausend', 'Tausend']].map(([many, one], i) => (g[i] ? `${g[i]} ${g[i] === 1 ? one : many}` : '')).filter(Boolean).join(' ');

  const ordnen = [
    /* 1 kleine natürliche Zahlen */ (R) => orderTask('ordnen', 'Ordne von der kleinsten zur größten Zahl.', distinct(R, 4, 7, R.chance(0.5) ? 999 : 130), { rule: BY_LENGTH, task: { tip: BY_LENGTH } }),
    /* 2 ähnliche Ziffern */ (R) => {
      const d = R.sample(range(1, 9), R.int(5, 6));
      const swap = (i, j) => { const x = d.slice(); [x[i], x[j]] = [x[j], x[i]]; return Number(x.join('')); };
      const set = new Set([Number(d.join('')), swap(0, 1), swap(1, 2), Number(d.slice(1).join(''))]);
      while (set.size < 5) { const i = R.int(0, d.length - 2); set.add(swap(i, R.int(i + 1, d.length - 1))); }
      return orderTask('ordnen-gross', 'Ordne von der kleinsten zur größten Zahl.', Array.from(set), { rule: BY_LENGTH, task: { tip: BY_LENGTH } });
    },
    /* 3 Zeichen setzen, über die Million */ (R) => {
      const unit = R.pick([0, 1]); // 0: Milliarden, Millionen; 1: Millionen, Tausend
      const g = [0, 0, 0];
      g[unit] = R.int(1, 99);
      g[unit + 1] = R.int(1, 99) * R.pick([1, 10]);
      const left = g[0] * 1e9 + g[1] * 1e6 + g[2] * 1e3;
      const kind = R.int(0, 3);
      const zeros = unit ? 1000 : 1e6;
      const right = kind === 0 ? left : R.pick([g[unit] * zeros * 1000 + g[unit + 1] * zeros * 10, left + zeros, left - zeros, g[unit] * zeros * 100 + g[unit + 1] * zeros, left * 10, left / 10]);
      const sign = left < right ? '<' : left > right ? '>' : '=';
      return { type: 'choice', k: 'zeichen', q: `Welches Zeichen gehört in die Lücke? ${inWords(g)} □ ${num(right)}`, options: ['<', '>', '='], shuffle: false, a: sign,
        tip: 'Schreibe die linke Zahl zuerst mit allen Ziffern und vergleiche dann die Zahl der Stellen.',
        sol: `${inWords(g)} = ${num(left)}, also ${num(left)} ${sign} ${num(right)}.`,
        explain: () => 'Schreibe beide Zahlen mit allen Stellen untereinander: Eine Million hat 6 Nullen, eine Milliarde 9, ein Tausender 3.' };
    },
    /* 4 negative Zahlen */ (R) => {
      const m = R.pick([1, 1, 10, 100]);
      const v = pick(R, () => distinct(R, 5, -30, 30), (x) => x.filter((n) => n < 0).length >= 2 && x.some((n) => n > 0)).map((n) => n * m);
      return orderTask('ordnen-negativ', 'Ordne von der kleinsten zur größten Zahl.', v, { rule: (a, b) => (a < 0 && b < 0 ? LEFT : 'Jede negative Zahl ist kleiner als die 0 und als jede positive Zahl.'), task: { tip: LEFT } });
    },
    /* 5 Temperaturen und Höhen */ (R) => {
      const hot = R.chance(0.5);
      // Namen passend zum Vorzeichen: ein Turm liegt nicht unter dem Meer, ein Wrack nicht darüber
      const over = hot ? [] : R.sample(['Brücke', 'Turm', 'Hügel', 'Leuchtturm', 'Klippe', 'Burg', 'Aussichtsplatz'], 5);
      const under = hot ? [] : R.sample(['Höhle', 'Stollen', 'Wrack', 'Riff', 'Taucher', 'Anker', 'Tunnel'], 5);
      const v = pick(R, () => distinct(R, 5, -25, 25), (x) => x.filter((n) => n < 0).length >= 2);
      const names = hot ? ['Mo', 'Di', 'Mi', 'Do', 'Fr'] : v.map((n, i) => (n > 0 ? over[i] : n < 0 ? under[i] : 'Strand'));
      const items = names.map((n, i) => ({ v: 'x' + i, n: v[i], text: `${n}: ${hot ? num(v[i]) + ' °C' : signed(v[i]) + ' m'}` }));
      return orderTask(hot ? 'temperaturen' : 'hoehen', hot ? 'Ordne die Tage vom kältesten zum wärmsten.' : 'Höhen über (+) und unter (−) dem Meeresspiegel: Ordne vom tiefsten zum höchsten Ort.', items,
        { rule: LEFT, task: { ends: hot ? ['kältester', 'wärmster'] : ['tiefster', 'höchster'], tip: 'Stell dir ein Thermometer oder eine senkrechte Zahlengerade vor: Weiter unten ist kleiner.' } });
    },
    /* 6 passende Ziffern */ (R) => {
      const neg = R.chance(0.4), len = neg ? R.int(3, 4) : R.int(5, 7);
      const make = () => {
        const d = [R.int(1, 9)].concat(Array.from({ length: len - 1 }, () => R.int(0, 9)));
        const pos = R.int(1, len - 2);
        const e = d.slice();
        e[pos] = R.int(1, 8);
        e[len - 1] = R.int(0, 9);
        const b = Number(e.join('')), more = R.chance(0.5);
        const fill = (x) => { const y = d.slice(); y[pos] = x; return Number(y.join('')); };
        const right = range(0, 9).filter((x) => { const p = neg ? -fill(x) : fill(x), q = neg ? -b : b; return more ? p > q : p < q; });
        return { d, pos, b: neg ? -b : b, more, fill: (x) => (neg ? -fill(x) : fill(x)), right };
      };
      const c = pick(R, make, (x) => x.right.length >= 2 && x.right.length <= 8);
      if (!c) return null;
      const chars = c.d.map(String);
      chars[c.pos] = '□';
      const pattern = (neg ? '−' : '') + chars.join('').replace(/(?=(?:[\d□]{3})+$)(?!^)/g, '.');
      const sign = c.more ? '>' : '<';
      return { type: 'choice', k: 'ziffern-luecke', q: `Welche Ziffern passen in die Lücke, sodass ${pattern} ${sign} ${num(c.b)} stimmt?`, shuffle: false,
        options: range(0, 9).map((x) => ({ v: String(x), text: String(x), why: `Mit der ${x} heißt es ${num(c.fill(x))} ${sign} ${num(c.b)}, und das stimmt nicht.` })), a: c.right.map(String),
        tip: neg ? 'Bei negativen Zahlen ist es umgekehrt: Je größer der Betrag, desto kleiner die Zahl. Probiere jede Ziffer.' : 'Vergleiche von links. Prüfe besonders die Ziffer, bei der beide Zahlen gleich sind.',
        sol: `Es passen: ${c.right.join(', ')}.` };
    },
    /* 7 kleinste und größte ganze Zahl im Bereich */ (R) => {
      const x = -R.int(2, 40) * R.pick([1, 1, 10]), y = R.chance(0.5) ? R.int(0, 30) : x + R.int(4, 30);
      const li = R.chance(0.5), ri = R.chance(0.5);
      const lo = li ? x : x + 1, hi = ri ? y : y - 1;
      const cond = `${num(x)} ${li ? '≤' : '<'} x ${ri ? '≤' : '<'} ${num(y)}`;
      return { type: 'input', k: 'bereich', q: `Für die ganze Zahl x gilt ${cond}. Gib die kleinste und die größte Zahl an, die x sein kann.`,
        fields: [{ label: 'kleinste', a: lo, form: 'int', keys: ['minus'] }, { label: 'größte', a: hi, form: 'int', keys: ['minus'] }],
        tip: 'Bei < gehört die Grenze nicht dazu, bei ≤ gehört sie dazu. Rechts auf der Zahlengeraden ist größer.',
        sol: `Die kleinste ist ${num(lo)}, die größte ${num(hi)}.`,
        explain: (given) => {
          const [u, v] = given.map(val);
          if (u === hi && v === lo) return 'Vertauscht: Die kleinste Zahl liegt auf der Zahlengeraden links.';
          if ((!li && u === x) || (!ri && v === y)) return 'Bei < gehört die Grenze selbst nicht dazu.';
          if ((li && u === x + 1) || (ri && v === y - 1)) return 'Bei ≤ gehört die Grenze selbst dazu.';
          return 'Prüfe jede der beiden Zahlen in der Ungleichung. Achte bei negativen Zahlen auf die Richtung.';
        } };
    },
    /* 8 Beträge und Gegenzahlen ordnen, Zahlen dazwischen zählen */ (R) => {
      if (R.chance(0.5)) {
        const x = -R.int(2, 60), y = R.int(1, 60), a = y - x - 1;
        return input('anzahl-zwischen', `Wie viele ganze Zahlen liegen zwischen ${num(x)} und ${num(y)}? Die beiden Grenzen zählen nicht mit.`, a, {
          tip: 'Zähle getrennt: die negativen Zahlen, die 0 und die positiven Zahlen dazwischen.',
          sol: `${-x - 1} negative Zahlen, die 0 und ${y - 1} positive Zahlen: zusammen ${a}.`,
          explain: (given) => {
            const v = val(given);
            if (v === a + 1) return 'Eine zu viel: Zähle keine der beiden Grenzen mit.';
            if (v === a + 2) return 'Die beiden Grenzen sollen nicht mitzählen.';
            if (v === a - 1) return 'Eine fehlt: Hast du die 0 mitgezählt?';
            return 'Zähle links von der 0, die 0 selbst und rechts von der 0.';
          } });
      }
      const mags = R.sample(range(1, 30), 5);
      const make = [(m) => ({ n: m, text: `|−${m}|` }), (m) => ({ n: -m, text: `−${m}` }), (m) => ({ n: -m, text: `Gegenzahl von ${m}` }), (m) => ({ n: m, text: `Gegenzahl von −${m}` }), (m) => ({ n: -m, text: `−|${m}|` })];
      const kinds = [0, R.pick([1, 4]), R.pick([2, 3]), R.int(0, 4), R.int(0, 4)];
      const items = mags.map((m, i) => Object.assign({ v: 'x' + i }, make[kinds[i]](m)));
      return orderTask('ordnen-betrag', 'Rechne jeden Ausdruck aus und ordne von klein nach groß.', items,
        { rule: 'Der Betrag ist der Abstand zur 0, die Gegenzahl wechselt das Vorzeichen.', task: { tip: 'Schreibe zuerst zu jedem Kärtchen seinen Wert: Betrag ist der Abstand zur 0, Gegenzahl wechselt das Vorzeichen.' } });
    },
  ];

  /* ======================= Fertigkeit 5: Negative Zahlen und Betrag ======================= */
  /** Liegendes Thermometer von −20 bis 20 Grad */
  function thermo(v) {
    const x = (t) => 40 + (t + 20) * 7.5;
    let s = '<svg viewBox="0 0 360 92" xmlns="http://www.w3.org/2000/svg"><rect x="26" y="24" width="328" height="22" rx="11" fill="#fff" stroke="#2b2d42" stroke-width="2"/>'
      + `<circle cx="22" cy="35" r="18" fill="#d9486e" stroke="#2b2d42" stroke-width="2"/><rect class="m5z-liquid" data-end="${x(v)}" x="30" y="29" width="${x(v) - 30}" height="12" fill="#d9486e"/>`;
    for (let t = -20; t <= 20; t++) {
      const big = t % 10 === 0, len = big ? 14 : t % 5 === 0 ? 10 : 5;
      s += `<line x1="${x(t)}" y1="50" x2="${x(t)}" y2="${50 + len}" stroke="#2b2d42" stroke-width="${big ? 2.5 : 1.2}"/>`;
      if (big) s += `<text data-x="${x(t)}" x="${x(t)}" y="84" font-size="17" font-weight="700" text-anchor="middle" fill="#2b2d42">${num(t)}</text>`;
    }
    return s + '</svg>';
  }
  const SITUATIONS = [
    ['{n} Grad über null', '{n} Grad unter null'], ['{n} € Guthaben', '{n} € Schulden'], ['{n} m über dem Meeresspiegel', '{n} m unter dem Meeresspiegel'],
    ['{n} m über dem Erdboden', '{n} m unter dem Erdboden'], ['{n} Punkte gewonnen', '{n} Punkte verloren'],
  ];
  const signed = (n) => (n > 0 ? '+' : '') + num(n);
  /** Behauptungen mit Gegenbeispiel: falsch(x) sagt, ob x sie widerlegt */
  const CLAIMS = [
    { id: 'betrag-positiv', text: 'Der Betrag einer ganzen Zahl ist immer positiv.', counter: (R) => 0, other: (R) => R.int(-40, 40) || 7, tip: 'Positiv heißt größer als 0. Bei welcher Zahl ist der Abstand zur 0 das nicht?', sol: 'Der Betrag von 0 ist 0, und 0 ist nicht positiv.' },
    { id: 'gegenzahl-negativ', text: 'Die Gegenzahl einer ganzen Zahl ist immer negativ.', counter: (R) => -R.int(0, 40), other: (R) => R.int(1, 40), tip: 'Bilde zu jeder Zahl die Gegenzahl und prüfe, ob sie kleiner als 0 ist.', sol: 'Die Gegenzahl einer negativen Zahl ist positiv, die von 0 ist 0.' },
    { id: 'betrag-groesser', text: 'Der Betrag einer ganzen Zahl ist immer größer als die Zahl selbst.', counter: (R) => R.int(0, 40), other: (R) => -R.int(1, 40), tip: 'Bestimme zu jeder Zahl den Betrag und vergleiche ihn mit der Zahl.', sol: 'Bei positiven Zahlen und bei 0 ist der Betrag genauso groß wie die Zahl, nicht größer.' },
    { id: 'gegenzahl-verschieden', text: 'Jede ganze Zahl ist von ihrer Gegenzahl verschieden.', counter: () => 0, other: (R) => R.int(-40, 40) || -9, tip: 'Bilde zu jeder Zahl die Gegenzahl. Bei welcher ändert sich nichts?', sol: 'Die Gegenzahl von 0 ist 0.' },
  ];

  const negativ = [
    /* 1 Thermometer */ (R) => {
      const v = R.chance(0.65) ? -R.int(1, 19) : R.int(1, 19);
      const opts = uniq([v, -v, v + (v % 5 ? 2 : 1), v - 1, v + 1]).slice(0, 4);
      return { type: 'choice', k: 'thermometer', q: 'Wie viel Grad zeigt das Thermometer?', pic: thermo(v),
        options: opts.map((x) => ({ v: String(x), text: num(x) + ' °C', why: x === -v ? `Die Säule endet ${v < 0 ? 'links' : 'rechts'} von der 0, das sind Grade ${v < 0 ? 'unter' : 'über'} null.` : 'Zähle die kleinen Striche von der nächsten beschrifteten Zahl aus. Jeder Strich ist 1 Grad.' })),
        a: String(v), tip: 'Suche die 0. Links davon sind die Grade negativ. Jeder kleine Strich ist 1 Grad.', sol: `Die Säule endet bei ${num(v)} °C.` };
    },
    /* 2 Sachsituationen und Vorzeichen */ (R) => {
      const [p, q] = R.sample(SITUATIONS, 2), [x, y] = distinct(R, 2, 2, 30);
      const rows = R.shuffle([[p[0], x], [p[1], -x], [q[0], y], [q[1], -y]]);
      const a = {}, why = {};
      rows.forEach(([text, v], i) => { a['s' + i] = String(v); why['s' + i] = `„${text.replace('{n}', Math.abs(v))}“: ${v < 0 ? 'Das liegt unter dem Nullpunkt, die Zahl ist negativ.' : 'Das liegt über dem Nullpunkt, die Zahl ist positiv.'}`; });
      return { type: 'match', k: 'vorzeichen-lage', q: 'Ordne jeder Angabe die passende Zahl zu.', left: rows.map(([text, v], i) => ({ v: 's' + i, text: text.replace('{n}', Math.abs(v)) })),
        right: [x, -x, y, -y].map((v) => ({ v: String(v), text: signed(v) })), a, why,
        tip: 'Überlege bei jeder Angabe: Liegt sie über oder unter dem Nullpunkt?', sol: 'Guthaben, „über“ und Gewinne sind positiv; Schulden, „unter“ und Verluste sind negativ.' };
    },
    /* 3 Gegenzahl; natürliche und ganze Zahlen */ (R) => {
      if (R.chance(0.5)) {
        const x = (R.chance(0.7) ? -1 : 1) * R.int(1, 60) * R.pick([1, 1, 10, 1000]);
        return input('gegenzahl', `Welche Zahl ist die Gegenzahl von ${num(x)}?`, -x, Object.assign({
          tip: 'Die Gegenzahl ist gleich weit von der 0 entfernt, liegt aber auf der anderen Seite.', sol: `Die Gegenzahl von ${num(x)} ist ${num(-x)}.`,
          explain: (given) => (val(given) === x ? 'Das ist die Zahl selbst. Die Gegenzahl liegt auf der anderen Seite der 0.' : 'Gleicher Abstand zur 0, anderes Vorzeichen.') }, minus));
      }
      const opts = R.shuffle([R.int(1, 30), R.int(31, 999), 0, -R.int(1, 30), -R.int(31, 999)]);
      return { type: 'choice', k: 'natuerlich', q: 'Welche dieser Zahlen sind natürliche Zahlen (ℕ = {1, 2, 3, …})?',
        options: opts.map((x) => ({ v: String(x), text: num(x), why: x === 0 ? 'Die 0 gehört nicht zu ℕ. Nimmt man sie dazu, schreibt man ℕ₀.' : x < 0 ? `${num(x)} ist eine ganze Zahl (ℤ), aber keine natürliche.` : null })), a: opts.filter((x) => x > 0).map(String),
        tip: 'Natürliche Zahlen sind die Zahlen, mit denen man zählt.', sol: 'Zu ℕ gehören 1, 2, 3 und so weiter. Negative Zahlen gehören nur zu den ganzen Zahlen ℤ.' };
    },
    /* 4 Betrag */ (R) => {
      const x = (R.chance(0.75) ? -1 : 1) * R.int(1, 99) * R.pick([1, 1, 10, 100, 10000]);
      const a = Math.abs(x), kind = R.int(0, 2);
      const q = kind === 0 ? `|${num(x)}| = ?` : kind === 1 ? `Wie groß ist der Betrag von ${num(x)}?` : `Wie weit ist ${num(x)} auf der Zahlengeraden von der 0 entfernt?`;
      return input('betrag', q, a, Object.assign({ tip: 'Der Betrag ist der Abstand zur 0. Ein Abstand hat kein Minuszeichen.', sol: `Von ${num(x)} bis zur 0 sind es ${num(a)} Schritte.`,
        explain: (given) => (val(given) === -a ? 'Der Betrag ist der Abstand zur 0, und ein Abstand ist nie negativ.' : 'Zähle, wie viele Schritte es von der Zahl bis zur 0 sind.') }, minus));
    },
    /* 5 Abstand zweier Zahlen */ (R) => {
      const m = R.pick([1, 1, 10, 100]);
      const x = -R.int(1, 40) * m;
      let y = (R.chance(0.7) ? R.int(1, 40) : -R.int(1, 40)) * m;
      if (y === x) y = x + 7 * m;
      const d = Math.abs(x - y), [u, v] = R.chance(0.5) ? [x, y] : [y, x];
      return input('abstand-zwei', `Wie weit sind ${num(u)} und ${num(v)} auf der Zahlengeraden voneinander entfernt?`, d, Object.assign({
        tip: 'Stell dir beide Zahlen auf der Zahlengeraden vor. Liegen sie auf verschiedenen Seiten der 0, führt der Weg über die 0.',
        sol: x < 0 && y > 0 ? `Von ${num(x)} bis 0 sind es ${num(-x)}, von 0 bis ${num(y)} noch ${num(y)}: zusammen ${num(d)}.` : `Beide liegen links von der 0: ${num(Math.max(-x, -y))} − ${num(Math.min(-x, -y))} = ${num(d)}.`,
        explain: (given) => {
          const g = val(given);
          if (g === -d) return 'Ein Abstand ist nie negativ.';
          if (g === Math.abs(Math.abs(x) - Math.abs(y))) return 'Die Zahlen liegen auf verschiedenen Seiten der 0: Zähle den Weg bis zur 0 und den Weg danach zusammen.';
          if (g === Math.abs(x) + Math.abs(y)) return 'Beide Zahlen liegen auf derselben Seite der 0: Der Weg führt nicht über die 0.';
          return 'Zähle die Schritte von der linken Zahl bis zur rechten.';
        } }, minus));
    },
    /* 6 zwei Zahlen mit gleicher Eigenschaft */ (R) => {
      const m = R.pick([1, 1, 10, 100]);
      const c = R.chance(0.4) ? 0 : R.int(-20, 20) * m, d = R.int(2, 40) * m;
      const sol = [c - d, c + d];
      const q = c === 0 ? `Welche beiden ganzen Zahlen haben den Betrag ${num(d)}?` : `Welche beiden Zahlen haben von ${num(c)} den Abstand ${num(d)}?`;
      return { type: 'input', k: c === 0 ? 'zwei-betrag' : 'zwei-abstand', q, fields: sol.map((a, i) => ({ label: i ? 'zweite' : 'erste', a, form: 'int', keys: ['minus'] })),
        accept: (v) => (Z.eq(v[0], sol[0]) && Z.eq(v[1], sol[1])) || (Z.eq(v[0], sol[1]) && Z.eq(v[1], sol[0])),
        tip: 'Auf der Zahlengeraden kannst du nach links und nach rechts gehen.', sol: `${num(d)} Schritte nach links ergibt ${num(sol[0])}, nach rechts ${num(sol[1])}.`,
        explain: (given) => {
          const g = given.map(val);
          if (g[0] !== null && g[0] === g[1]) return 'Das sind zweimal dieselbe Zahl. Eine liegt links, die andere rechts.';
          const fit = g.find((x) => x !== null && Math.abs(x - c) === d);
          if (fit !== undefined) return `${num(fit)} stimmt. Die andere liegt genauso weit auf der anderen Seite von ${num(c)}.`;
          return `Gehe von ${num(c)} aus genau ${num(d)} Schritte nach links und nach rechts.`;
        } };
    },
    /* 7 Gegenbeispiel antippen */ (R) => {
      if (R.chance(0.3)) {
        // „größerer Betrag = größere Zahl“: genau ein Paar widerlegt das
        const pairs = [];
        const x = R.int(2, 30) + 1, y = R.int(1, x - 1);
        pairs.push([-x, R.chance(0.5) ? y : -y]);
        const used = new Set([String(pairs[0])]);
        while (pairs.length < 4) {
          const big = R.int(3, 40), small = R.int(0, big - 1) * (R.chance(0.5) ? -1 : 1);
          if (!used.has(String([big, small]))) { used.add(String([big, small])); pairs.push([big, small]); }
        }
        const opts = R.shuffle(pairs.map((p) => (R.chance(0.5) ? p : [p[1], p[0]])));
        const counter = opts.find((p) => (Math.abs(p[0]) > Math.abs(p[1])) !== (p[0] > p[1]));
        const label = (p) => `${num(p[0])} und ${num(p[1])}`;
        return { type: 'choice', k: 'gegenbeispiel-paar', q: 'Behauptung: „Von zwei ganzen Zahlen ist die mit dem größeren Betrag auch die größere.“ Tippe das Paar an, das das widerlegt.',
          options: opts.map((p) => ({ v: p.join(';'), text: label(p), why: `Bei ${label(p)} hat die größere Zahl auch den größeren Betrag. Das widerlegt nichts.` })), a: counter.join(';'),
          tip: 'Vergleiche bei jedem Paar erst die Beträge, dann die Zahlen selbst.', sol: `Bei ${label(counter)} hat ${num(Math.min(...counter))} den größeren Betrag, ist aber die kleinere Zahl.` };
      }
      const c = R.pick(CLAIMS);
      const counter = c.counter(R);
      const set = new Set([counter]);
      while (set.size < 4) set.add(c.other(R));
      const opts = R.shuffle(Array.from(set));
      return { type: 'choice', k: 'gegenbeispiel', q: `Behauptung: „${c.text}“ Tippe die Zahl an, die das widerlegt.`,
        options: opts.map((x) => ({ v: String(x), text: num(x), why: `Für ${num(x)} stimmt die Behauptung. Ein Gegenbeispiel ist eine Zahl, bei der sie falsch ist.` })), a: String(counter), tip: c.tip, sol: c.sol };
    },
    /* 8 mehrschrittig */ (R) => {
      const kind = R.int(0, 2);
      if (kind === 0) {
        const b = R.int(3, 60), step = R.int(2, 40), left = R.chance(0.5), neg = R.chance(0.5);
        const x = neg ? -b : b, a = x + (left ? -step : step);
        return input('betrag-weg', `Eine Zahl hat den Betrag ${b} und ist ${neg ? 'kleiner' : 'größer'} als 0. Welche Zahl liegt ${step} Schritte ${left ? 'links' : 'rechts'} von ihr?`, a, Object.assign({
          tip: 'Bestimme zuerst die gesuchte Startzahl mit ihrem Vorzeichen. Gehe dann auf der Zahlengeraden.', sol: `Start bei ${num(x)}, dann ${step} nach ${left ? 'links' : 'rechts'}: ${num(a)}.`,
          explain: (given) => {
            const v = val(given);
            if (v === -x + (left ? -step : step)) return `Prüfe das Vorzeichen der Startzahl: Sie ist ${neg ? 'kleiner' : 'größer'} als 0.`;
            if (v === x + (left ? step : -step)) return `Falsche Richtung: ${left ? 'Links' : 'Rechts'} werden die Zahlen ${left ? 'kleiner' : 'größer'}.`;
            return 'Finde erst die Startzahl, dann zähle die Schritte, auch über die 0 hinweg.';
          } }, minus));
      }
      if (kind === 1) {
        const b = R.int(3, 200), incl = R.chance(0.5), a = incl ? 2 * b + 1 : 2 * b - 1;
        return input('betrag-anzahl', `Wie viele ganze Zahlen haben einen Betrag, der ${incl ? 'höchstens' : 'kleiner als'} ${b} ist?`, a, Object.assign({
          tip: 'Zähle die passenden Zahlen rechts von der 0, dann links davon, und vergiss die 0 nicht.', sol: `${(a - 1) / 2} positive, ${(a - 1) / 2} negative und die 0: zusammen ${a}.`,
          explain: (given) => {
            const v = val(given);
            if (v === a - 1) return 'Die 0 hat den Betrag 0 und gehört auch dazu.';
            if (v === (a - 1) / 2 || v === (a + 1) / 2) return 'Es gibt auch die negativen Zahlen mit so kleinem Betrag.';
            return incl ? '„Höchstens“ heißt: Der genannte Betrag gehört dazu.' : '„Kleiner als“ heißt: Der genannte Betrag gehört nicht dazu.';
          } }, minus));
      }
      const x = R.int(2, 90), y = R.int(2, 90), z = R.int(1, Math.min(x + y - 1, 60)), a = x + y - z;
      return input('betrag-rechnen', `|−${x}| + |${y}| − |−${z}| = ?`, a, Object.assign({
        tip: 'Ersetze zuerst jeden Betrag durch seinen Wert, rechne dann.', sol: `${x} + ${y} − ${z} = ${a}.`,
        explain: (given) => {
          const v = val(given);
          if (v === -x + y + z || v === -x + y - z) return 'Ein Betrag ist nie negativ: |−5| ist 5, nicht −5.';
          if (v === x + y + z) return 'Das Rechenzeichen vor dem letzten Betrag ist ein Minus: Er wird abgezogen.';
          return 'Schreibe die drei Werte ohne Betragsstriche auf und rechne von links nach rechts.';
        } }, minus));
    },
  ];

  /* ======================= Station ======================= */
  const demoLine = M.line({ lo: -30, step: 10, n: 10, labels: [0, 3, 8], arrow: 20 });
  const skill = (id, title, icon, gens, levels, card, o) => Object.assign({ id, title, icon, levels, card, gen: (lv, R, fix) => gens[lv - 1](R, fix) }, o);

  G.station({
    id: 'm5-zahlen',
    title: 'Zahlen und Zahlenstrahl',
    icon: '📏',
    grade: 5,
    parent: {
      skill: 'Große Zahlen und Stellenwerte, Zahlenstrahl mit selbst gewählter Einteilung, Runden, ganze Zahlen und Betrag',
      goal: 'Übt den Lernbereich „Natürliche Zahlen und ihre Erweiterung zu den ganzen Zahlen“ (LehrplanPLUS Gymnasium Bayern, Mathematik 5): Zahlen über eine Million, Runden, negative Zahlen, Betrag und Zahlengerade. Römische Zahlen kommen nur zum Vergleich vor.',
      tip: 'Lassen Sie Ihr Kind am Zahlenstrahl erklären, wie viel ein Abstand wert ist, und beim Runden sagen, auf welche Ziffer es schaut.',
    },
    card: { title: 'Zahlen und Zahlenstrahl', text: ['Auf der Zahlengeraden stehen die kleineren Zahlen links, die größeren rechts.', 'Links von der 0 stehen die negativen Zahlen. Der Betrag einer Zahl ist ihr Abstand zur 0.'], example: ['−20 < 0 < 10', '|−20| = 20'], pic: demoLine },
    skills: [
      skill('m5-zahlen-stellen', 'Große Zahlen', '🔢', stellen,
        ['Ziffer an einer Stelle wählen', 'Stellenwerte in die Tafel legen', 'Zahlwörter über eine Million in die Tafel', 'Vorgänger und Nachfolger großer Zahlen', 'Milliarden und Billionen mit Ziffern', 'größte und kleinste Zahl aus Ziffern', 'bündeln, römische Zahlen zum Vergleich', 'falsche Ziffer finden'],
        { title: 'Große Zahlen', text: ['Jede Stelle ist zehnmal so viel wert wie die Stelle rechts daneben.', 'Je drei Stellen bilden eine Gruppe: Einer, Tausender, Millionen, Milliarden, Billionen.', 'Es gibt keine größte Zahl: Zu jeder Zahl kannst du noch 1 dazuzählen.'], example: ['1.000.000 = eine Million', '1.000 Millionen = eine Milliarde', '1.000 Milliarden = eine Billion'] }),
      skill('m5-zahlen-strahl', 'Zahlenstrahl', '📏', strahl,
        ['Zahlen bis 100 setzen und ablesen', 'Ausschnitte bis zur Tausend', 'Einteilung bei großen Zahlen ablesen', 'negative Zahlen am Strahl', 'ungewohnte Beschriftungen', 'Einteilung selbst wählen', 'mit der Lupe genau setzen und ablesen', 'negative Einteilung, Mitte, Lupe'],
        { title: 'Der Zahlenstrahl', text: ['Alle Abstände zwischen zwei Teilstrichen sind gleich viel wert.', 'So findest du den Wert: Unterschied zweier beschrifteter Zahlen geteilt durch die Zahl der Abstände dazwischen.', 'Tippe auf den Strahl, um die Marke zu setzen. Mit ◀ ▶ rückst du sie genau.'], example: ['von 0 bis 50 in 10 Abständen: ein Abstand ist 5'], pic: demoLine }, { start: 3 }),
      skill('m5-zahlen-runden', 'Runden', '🎯', runden,
        ['auf Zehner und Hunderter am Bild', 'Zahlen über 1.000 bis auf Tausender runden', 'große Zahlen runden', 'Sachaufgaben mit Übertrag', 'welche Zahlen ergeben gerundet …', 'rückwärts: größte und kleinste Zahl', 'beide Grenzen bestimmen', 'mehrfaches Runden, Gegenbeispiel'],
        { title: 'Runden', text: ['Suche die Stelle, auf die gerundet wird. Schau nur auf die Ziffer rechts daneben.', 'Bei 0, 1, 2, 3, 4 wird abgerundet, bei 5, 6, 7, 8, 9 aufgerundet. Rechts von der Rundungsstelle stehen danach Nullen.', 'Runde immer in einem Schritt, nicht nacheinander.'], example: ['4.738 auf Hunderter: 4.700', '4.750 auf Hunderter: 4.800'] }, { frueher: rundenFrueher }),
      skill('m5-zahlen-ordnen', 'Ordnen', '📶', ordnen,
        ['Zahlen bis 1.000 ordnen', 'große Zahlen mit ähnlichen Ziffern', 'vergleichen über die Million', 'negative Zahlen ordnen', 'Temperaturen und Höhen', 'passende Ziffern für die Lücke', 'ganze Zahlen in einem Bereich', 'Beträge, Gegenzahlen, Zahlen zählen'],
        { title: 'Ordnen und vergleichen', text: ['Bei natürlichen Zahlen gilt: Mehr Stellen heißt größer. Bei gleich vielen entscheidet die erste Ziffer von links, die verschieden ist.', 'Bei negativen Zahlen ist es umgekehrt: −8 liegt links von −3 und ist kleiner.'], example: ['320.541 > 302.541', '−8 < −3 < 0'] }),
      skill('m5-zahlen-negativ', 'Negative Zahlen', '🌡️', negativ,
        ['Thermometer ablesen', 'Lagen und Vorzeichen zuordnen', 'Gegenzahl, natürliche Zahlen', 'Betrag bestimmen', 'Abstand zweier Zahlen', 'zwei Zahlen finden', 'Gegenbeispiele', 'mehrschrittige Aufgaben'],
        { title: 'Negative Zahlen und Betrag', text: ['Negative Zahlen beschreiben zum Beispiel Schulden oder Grad unter null.', 'Die Gegenzahl liegt genauso weit von der 0 entfernt auf der anderen Seite.', 'Der Betrag |x| ist der Abstand von x zur 0. Ein Gegenbeispiel widerlegt eine Behauptung, die „immer“ gelten soll.'], example: ['Gegenzahl von 7 ist −7', '|−7| = 7', '|7| = 7'] }),
    ],
  });
})();
