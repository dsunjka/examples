/* ==========================================================================
   Größen-Markt 5 (js/games/gym/m5-groessen.js): UNABHÄNGIGER LÖSER. Nicht Teil der App.
   Er sieht nur, was das Kind sieht (Frage, Zeichnung, Auswahltexte, Tabelle ohne die Lösungen, Einheit am Feld) – visible() entfernt alles
   andere (a, sol, tip, traps, k, id) – und rechnet mit eigener Einheitentabelle. Er teilt keinen Code mit dem Erzeuger. Beim Schätzen
   hat er eigene Größenbereiche je Ding: genau eine Angabe darf hineinpassen.
   Läuft in Node (module.exports) und in der Testseite (hängt sich als solve an die Fertigkeiten der Station, falls sie angemeldet ist).
   ========================================================================== */
(function (root) {
  'use strict';

  const F = { mm: 1, cm: 10, dm: 100, m: 1000, km: 1000000, mg: 1, g: 1000, kg: 1000000, t: 1000000000, s: 1, min: 60, h: 3600, Tag: 86400, Tage: 86400, Wochen: 604800, Jahre: 31536000, ct: 1, '€': 100 };
  const KIND = { mm: 'L', cm: 'L', dm: 'L', m: 'L', km: 'L', mg: 'M', g: 'M', kg: 'M', t: 'M', s: 'T', min: 'T', h: 'T', Tag: 'T', Tage: 'T', Wochen: 'T', Jahre: 'T', ct: 'G', '€': 'G' };
  const NUM = '(?:\\d{1,3}(?:\\.\\d{3})+|\\d+)(?:,\\d+)?';
  const QTY = new RegExp('(' + NUM + ')[ \\u00a0](mm|cm|dm|km|mg|min|kg|ct|€|Tage|Tag|Wochen|Jahre|m|g|t|s|h)(?![A-Za-zÄÖÜäöüß])', 'g');

  const need = (cond, msg) => { if (!cond) throw new Error('Löser: ' + msg); };
  const whole = (x, msg) => { need(Number.isSafeInteger(x), 'keine ganze Zahl ' + msg + ' ' + x); return x; };
  /** „1.500,25“ mal Faktor → ganze Zahl (ohne Gleitkomma) */
  function scaled(text, factor) {
    const [a, b = ''] = text.replace(/\./g, '').split(',');
    const top = Number(a + b) * factor, den = 10 ** b.length;
    need(top % den === 0, 'nicht ganzzahlig ' + text + ' · ' + factor);
    return whole(top / den, text);
  }
  const int = (s) => whole(Number(String(s).replace(/\./g, '')), String(s));
  /** alle Größen eines Textes; direkt nebeneinander stehende Teile („3 m 25 cm“) werden zu einer. → [{ v, kind }] */
  function quantities(text) {
    const out = [];
    let m, last = null;
    QTY.lastIndex = 0;
    while ((m = QTY.exec(text))) {
      const v = scaled(m[1], F[m[2]]), kind = KIND[m[2]];
      if (last && last.kind === kind && m.index === last.end + 1 && F[m[2]] < last.f) { last.v += v; last.f = F[m[2]]; last.end = m.index + m[0].length; continue; }
      last = { v, kind, f: F[m[2]], end: m.index + m[0].length };
      out.push(last);
    }
    return out;
  }
  const one = (text) => { const q = quantities(text); need(q.length === 1, 'genau eine Größe erwartet: ' + text); return q[0].v; };
  /** Wert (kleinste Einheit) als Zahltext in der Einheit u */
  function inUnit(v, u) {
    const f = F[u];
    for (let k = 0; k <= 9; k++) {
      const top = v * 10 ** k;
      if (top % f === 0) { const s = String(top / f).padStart(k + 1, '0'); return k ? s.slice(0, -k) + ',' + s.slice(-k) : s; }
    }
    throw new Error('Löser: keine endliche Kommazahl ' + v + ' ' + u);
  }
  /** Antwort für das Eingabefeld des Typs „input“ */
  function answer(t, v) {
    if (t.fields) {
      let rest = v;
      return t.fields.map((f, i) => {
        need(f.unit, 'Feld ohne Einheit');
        const x = i < t.fields.length - 1 ? Math.floor(rest / F[f.unit]) : rest / F[f.unit];
        rest -= x * F[f.unit];
        return String(whole(x, f.label));
      });
    }
    return inUnit(v, t.unit) + (t.units ? ' ' + t.unit : '');
  }
  const clockMin = (h, m) => Number(h) * 60 + Number(m);
  const asClock = (min) => [String(Math.floor(min / 60)), String(min % 60)];
  const attr = (tag, name) => { const m = new RegExp(' ' + name + '="([^"]*)"').exec(tag); need(m, 'Attribut ' + name); return m[1]; };
  const texts = (svg, cls) => Array.from(svg.matchAll(new RegExp('<text([^>]*class="' + cls + '"[^>]*)>([^<]*)</text>', 'g'))).map((m) => ({ tag: m[1], text: m[2] }));
  const ratioIn = (q) => { const m = /1\s:\s(\d[\d.]*)/.exec(q); need(m, 'Maßstab fehlt'); return int(m[1].replace(/\.$/, '')); };

  /* ---------------- Zeichnungen lesen ---------------- */
  function ruler(pic) {
    const strip = /<rect class="gm5-strip"[^>]*>/.exec(pic)[0];
    const marks = texts(pic, 'gm5-zahl');
    const at = (n) => Number(attr(marks.find((x) => x.text === String(n)).tag, 'x'));
    const perCm = at(1) - at(0);
    return whole((Number(attr(strip, 'width')) * 10) / perCm, 'Streifenlänge in mm');
  }
  function balance(pic) {
    let left = 0, right = 0;
    texts(pic, 'gm5-gew').forEach((x) => { const v = one(x.text); if (attr(x.tag, 'data-seite') === 'l') left += v; else right += v; });
    need(/gm5-paket/.test(pic), 'Paket fehlt');
    return right - left;
  }
  function clocks(pic) {
    const hands = (cls) => Array.from(pic.matchAll(new RegExp('<line class="' + cls + '"[^>]*>', 'g'))).map((m) => {
      const dx = Number(attr(m[0], 'x2')) - Number(attr(m[0], 'x1')), dy = Number(attr(m[0], 'y2')) - Number(attr(m[0], 'y1'));
      return (Math.atan2(dx, -dy) / (2 * Math.PI) + 1) % 1; // Anteil einer Umdrehung ab 12 Uhr
    });
    const hours = hands('gm5-std'), mins = hands('gm5-min');
    return mins.map((mm, i) => { const m = Math.round(mm * 60) % 60; const h = (Math.round(hours[i] * 12 - m / 60) + 12) % 12; return h * 60 + m; });
  }
  function mapCells(pic) {
    const pts = /class="gm5-weg" points="([^"]+)"/.exec(pic)[1].split(' ').map((p) => p.split(',').map(Number));
    const scale = /class="gm5-mass" d="M(\d+) \d+ V\d+ M\d+ \d+ H(\d+)/.exec(pic);
    const cell = Number(scale[2]) - Number(scale[1]);
    const len = pts.slice(1).reduce((s, [x, y], i) => { need(x === pts[i][0] || y === pts[i][1], 'schräger Weg'); return s + Math.abs(x - pts[i][0]) + Math.abs(y - pts[i][1]); }, 0);
    return { n: whole(len / cell, 'Kästchenseiten'), legend: /class="gm5-leg"[^>]*>([^<]*)</.exec(pic)[1] };
  }

  /* ---------------- Schätzen: eigene Bereiche (kleinste Einheit) ---------------- */
  const mm = (lo, hi) => ['L', lo, hi], mg = (lo, hi) => ['M', lo, hi], sec = (lo, hi) => ['T', lo, hi];
  /* Stichwort (in Frage, Kurzname oder Satz) → möglicher Bereich. Reihenfolge zählt: das erste passende Stichwort gilt. */
  const RANGE = [
    [/Zimmertür|Eine Tür /, mm(1800, 2500)], [/Bleistift/, mm(120, 200)], [/Ameise/, mm(2, 15)], [/Bett/, mm(1800, 2200)], [/A4/, mm(200, 220)],
    [/Daumennagel/, mm(8, 20)], [/Schultafel|große Tafel/, mm(2000, 5000)], [/Münze/, mm(2, 3)], [/Linienbus/, mm(10000, 19000)], [/großer Schritt|großen Schritts/, mm(700, 1200)],
    [/Kinderschuh|Schuh eines/, mm(180, 260)], [/Laubbaum/, mm(10000, 40000)], [/Schulheft/, mm(280, 310)], [/Scheibe Brot/, mm(8, 20)],
    [/100-m-Lauf|Sprint/, sec(12, 25)],
    [/Apfel/, mg(100000, 300000)], [/Mehl/, mg(500000, 1000000)], [/Auto wiegt|eines Autos|schwer ist ein Auto/, mg(800000000, 2500000000)], [/Zehnjährigen|zehnjähriges Kind/, mg(25000000, 60000000)],
    [/Brief/, mg(5000, 30000)], [/Elefant/, mg(2000000000, 7000000000)], [/Hühnerei/, mg(40000, 80000)], [/Schulranzen/, mg(2000000, 8000000)], [/Tafel Schokolade/, mg(80000, 300000)],
    [/Lastwagen/, mg(12000000000, 44000000000)], [/Stechmücke/, mg(1, 5)], [/Kinderfahrrad/, mg(8000000, 16000000)],
    [/Lidschlag/, sec(0, 1)], [/Zähne|Zähneputzen/, sec(60, 240)], [/Unterrichtsstunde/, sec(2400, 3600)], [/Nachtschlaf|schläft ein Kind|Ein Kind schläft/, sec(8 * 3600, 11 * 3600)],
    [/Spielfilm/, sec(80 * 60, 150 * 60)], [/Sommerferien/, sec(5 * 604800, 7 * 604800)], [/weiches/, sec(4 * 60, 8 * 60)], [/Flug|fliegt ein Flugzeug/, sec(40 * 60, 90 * 60)],
    [/Treppe mit 15/, sec(5, 25)], [/Brot (backen|im Ofen)|bäckt ein Brot/, sec(40 * 60, 100 * 60)], [/große Pause/, sec(10 * 60, 30 * 60)],
    [/Schulweg/, mm(700000, 1600000)], [/Fußballfeld/, mm(90000, 120000)], [/München nach Berlin \(/, mm(500000000, 700000000)], [/Zugspitze/, mm(2900000, 3000000)], [/Kirchturm/, mm(40000, 160000)],
    [/Rad fahren/, mm(10000000, 25000000)], [/Laufbahn/, mm(400000, 400000)], [/Klassenzimmer/, mm(6000, 12000)], [/zwei Stockwerken/, mm(6000, 11000)], [/Donau/, mm(50000, 400000)],
    [/um die Erde/, mm(39000000000, 41000000000)], [/Mond/, mm(360000000000, 410000000000)],
  ];
  const rangeOf = (text) => { const r = RANGE.find(([re]) => re.test(text)); need(r, 'kein Bereich für „' + text + '“'); return r[1]; };
  /** passt die Angabe (auch „etwa 10 s“, „weniger als 1 s“) in den Bereich? */
  function fits(value, [kind, lo, hi]) {
    const q = quantities(value);
    need(q.length === 1, 'Angabe ' + value);
    if (q[0].kind !== kind) return false;
    if (/^weniger als/.test(value)) return q[0].v >= hi && lo === 0;
    return q[0].v >= lo && q[0].v <= hi;
  }
  /* Schätzen mit Rechenweg: aus eigenen Grenzen für EIN Stück folgt ein Bereich für das Ganze. [Stichwort, (Zahl im Satz) → [von, bis]] */
  const FERMI = [
    [/in einem ([\d.]+) km langen Stau/i, (n) => [n * 1000 / 9, n * 1000 / 5]], [/in ([\d.]+) h(?:, wenn| ruhigem)/i, (n) => [n * 60 * 65, n * 60 * 110]],
    [/auf einem ([\d.]+) km langen Weg/i, (n) => [n * 1000 / 0.8, n * 1000 / 0.4]], [/Stapel aus ([\d.]+) Blatt/, (n) => [n * 0.08, n * 0.12]],
    [/auf einen ([\d.]+) m hohen Turm/i, (n) => [n / 0.21, n / 0.16]], [/Packung mit ([\d.]+) g/, (n) => [n / 0.03, n / 0.015]],
    [/Kiste mit ([\d.]+) kg/, (n) => [n / 0.25, n / 0.12]], [/in ([\d.]+) h Schlaf/i, (n) => [n * 60 * 14, n * 60 * 24]], [/eine ([\d.]+) km lange Menschenkette/, (n) => [n * 1000 / 1.5, n * 1000 / 0.8]],
  ];
  /** Bereich für die Anzahl (beim Papierstapel: Höhe in mm) und die Zahl dazu aus dem Text value */
  function fermi(text, value) {
    const hit = FERMI.filter(([re]) => re.test(text));
    need(hit.length === 1, 'Schätzfrage „' + text + '“');
    const [lo, hi] = hit[0][1](int(hit[0][0].exec(text)[1]));
    const x = /Stapel/.test(text) ? one(value) : int(/ungefähr ([\d.]+) [A-ZÄÖÜ]/.exec(value)[1]);
    // jede falsche Zahl liegt weit außerhalb: höchstens ein Drittel oder mindestens das Dreifache
    need((x >= lo && x <= hi) || x * 3 <= lo || x >= hi * 3, 'zu knapp daneben: ' + value + ' bei ' + text);
    return x >= lo && x <= hi;
  }
  const only = (list, msg) => { need(list.length === 1, 'nicht eindeutig (' + msg + '): ' + list.length); return list[0]; };

  /* ---------------- Auswahl, Zuordnen, Ordnen, Lückentext, Tabelle ---------------- */
  function choice(t) {
    const q = t.q, opts = t.options;
    let m;
    if (/genauso (lang|schwer) wie/.test(q)) { const want = one(q); return only(opts.filter((o) => one(o.text) === want), q).v; }
    if (/am wenigsten\?$/.test(q)) {
      const unit = opts.map((o) => { const x = /^(\d+) .+ für (.+)$/.exec(o.text); return { v: o.v, p: one(x[2]) / Number(x[1]) }; });
      const min = Math.min(...unit.map((x) => x.p));
      return only(unit.filter((x) => x.p === min), q).v;
    }
    if (q === 'Welche Angaben können stimmen? Wähle alle aus.') return opts.filter((o) => { const [label, value] = o.text.split(': '); return fits(value, rangeOf(label)); }).map((o) => o.v);
    if (q === 'Welche Behauptungen können stimmen? Rechne nach und wähle alle aus.') return opts.filter((o) => fermi(o.text, /Stapel/.test(o.text) ? o.text.split(' ist ')[1] : o.text)).map((o) => o.v);
    if (/Dreisatz NICHT/.test(q)) {
      const NOT = /Ei braucht|cm groß\. Wie groß|Lied dauert|Handtuch|Fahrgästen|Schuhgröße|Film dauert|Bäumchen/;
      return only(opts.filter((o) => NOT.test(o.text)), q).v;
    }
    if (/Was bedeutet das\?$/.test(q)) { const K = ratioIn(q); return only(opts.filter((o) => { const x = /^1 cm auf (?:der Karte|dem Plan|der Zeichnung) sind ([\d.]+) cm in Wirklichkeit\.$/.exec(o.text); return x && int(x[1]) === K; }), q).v; }
    if ((m = /: Wie lang sind (\d+) cm auf (?:der Karte|dem Plan|der Zeichnung) in Wirklichkeit\?$/.exec(q))) { const want = Number(m[1]) * ratioIn(q) * 10; return only(opts.filter((o) => one(o.text) === want), q).v; }
    if (/^Wie (viele|oft|hoch) .*(ungefähr)/.test(q) && opts.every((o) => /^ungefähr /.test(o.text))) return only(opts.filter((o) => fermi(q, o.text)), q).v;
    const range = rangeOf(q);
    return only(opts.filter((o) => fits(o.text, range)), q).v;
  }
  function match(t) {
    const out = {};
    if (t.q.startsWith('Was ist gleich viel')) t.left.forEach((l) => { out[l.v] = only(t.right.filter((r) => one(r.text) === one(l.text) && quantities(r.text)[0].kind === quantities(l.text)[0].kind), l.text).v; });
    else t.left.forEach((l) => { const range = rangeOf(l.text); out[l.v] = only(t.right.filter((r) => fits(r.text, range)), l.text).v; });
    return out;
  }
  function order(t) {
    const m = /^Ordne von der (\S+) zur (\S+) Angabe\.$/.exec(t.q);
    need(m, 'Ordnen: ' + t.q);
    const asc = ['kleinsten', 'kürzesten', 'leichtesten'].includes(m[1]);
    const list = t.items.map((x) => ({ v: x.v, n: one(x.text) }));
    need(new Set(list.map((x) => x.n)).size === list.length, 'gleiche Werte beim Ordnen');
    return list.sort((a, b) => (asc ? a.n - b.n : b.n - a.n)).map((x) => x.v);
  }
  function cloze(t) {
    const lines = t.text.split('\n');
    return t.gaps.map((g, i) => {
      const line = lines[i], n = /ungefähr (\d+) \[\[/.exec(line)[1], range = rangeOf(line);
      return only(g.options.filter((u) => fits(n + ' ' + u, range)), line);
    });
  }
  const gcd = (a, b) => (b ? gcd(b, a % b) : a);
  function table(t) {
    let m;
    if ((m = /^Trage (.+) in die Einheitentafel ein\./.exec(t.q))) {
      const v = one(m[1]);
      return t.head.map((u, i) => String(Math.floor((i ? v % F[t.head[i - 1]] : v) / F[u])));
    }
    const unit = / in (€|ct|g|mm)$/.exec(t.head[1])[1];
    const num = (s) => scaled(s, 1);
    const [r0, r1, r2] = t.rows;
    const n1 = r0[0] != null ? num(r0[0]) : int(/^(\d+) /.exec(t.q)[1]);
    let v1;
    if (r0[1] != null) v1 = num(r0[1]); else v1 = one(t.q) / F[unit];
    const out = [];
    if (r0[1] == null) out.push(String(v1));
    let mid = r1[0] != null ? num(r1[0]) : null;
    const n2 = r2[0] != null ? num(r2[0]) : null;
    if (mid === null) { mid = v1 % n1 === 0 ? 1 : gcd(n1, n2); out.push(String(mid)); } // absichtlich eine andere gültige Zwischenzeile
    out.push(String(whole((v1 * mid) / n1, 'Zwischenwert')));
    if (n2 !== null) out.push(String(whole((v1 * n2) / n1, 'Endwert')));
    else out.push(String(whole((num(r2[1]) * n1) / v1, 'Anzahl')));
    return out;
  }

  /* ---------------- Eingaben ---------------- */
  function input(t) {
    const q = t.q;
    let m;
    const A = (v) => answer(t, v);
    if (/Streifen auf dem Bild/.test(q)) return A(ruler(t.pic));
    if (q.startsWith('Die Waage ist im Gleichgewicht')) return A(balance(t.pic));
    if (q.startsWith('Wie viele Minuten vergehen von der ersten')) { const [a, b] = clocks(t.pic); return A(((b - a + 720) % 720) * 60); }
    if (q.startsWith('Wie viel Geld liegt hier')) return A(texts(t.pic, 'gm5-geld').reduce((s, x) => s + one(x.text), 0));
    if ((m = /^Wandle um: (.+) = \?/.exec(q))) return A(one(m[1]));
    if ((m = /^Schreibe mit Komma in \S+: (.+)$/.exec(q))) return A(one(m[1]));
    if ((m = /^Rechne: (.+) = \?(?: min)?$/.exec(q))) {
      let x;
      if ((x = /^(\d+) · (.+)$/.exec(m[1]))) return A(Number(x[1]) * one(x[2]));
      if ((x = /^(.+) : (\d+)$/.exec(m[1]))) return A(whole(one(x[1]) / Number(x[2]), 'Teilen'));
      x = /^(.+) ([+−]) (.+)$/.exec(m[1]);
      return A(x[2] === '+' ? one(x[1]) + one(x[3]) : one(x[1]) - one(x[3]));
    }
    if ((m = /^Ein Film beginnt um (\d+):(\d\d) Uhr und dauert (.+)\. Wann/.exec(q))) return asClock(clockMin(m[1], m[2]) + one(m[3]) / 60);
    if ((m = /^Der Unterricht beginnt um (\d+):(\d\d) Uhr\. Es folgen (\d+) Unterrichtsstunden zu je (\d+) min und (?:eine Pause von (\d+) min|(\d+) Pausen zu je (\d+) min)/.exec(q))) return asClock(clockMin(m[1], m[2]) + Number(m[3]) * Number(m[4]) + (m[5] ? Number(m[5]) : Number(m[6]) * Number(m[7])));
    if ((m = /^Wie lange dauert es von (\d+):(\d\d) Uhr bis (\d+):(\d\d) Uhr/.exec(q))) return A((clockMin(m[3], m[4]) - clockMin(m[1], m[2])) * 60);
    if ((m = /Nachtzug fährt um (\d+):(\d\d) Uhr ab und kommt am nächsten Morgen um (\d+):(\d\d) Uhr an/.exec(q))) return A((24 * 60 - clockMin(m[1], m[2]) + clockMin(m[3], m[4])) * 60);
    if ((m = /^Ein Herz schlägt (\d+)-mal in 1 min\. Wie oft schlägt es dann in (.+)\?$/.exec(q))) return String((Number(m[1]) * one(m[2])) / 60);
    if ((m = /^Ein Drucker schafft (\d+) Seiten in (\d+) min\. Wie viele Minuten braucht er für (\d+) Seiten/.exec(q))) return A(whole((Number(m[2]) * 60 * Number(m[3])) / Number(m[1]), 'Druckzeit'));
    if ((m = /(\d+) Teilen, jedes (.+) lang, und einem Tor von (.+)\. Wie lang/.exec(q))) return A(Number(m[1]) * one(m[2]) + one(m[3]));
    if ((m = /^Von einem (.+) langen Band schneidet Mia (\d+) Stücke zu je (.+) ab/.exec(q))) return A(one(m[1]) - Number(m[2]) * one(m[3]));
    if ((m = /^(\d+) gleiche \S+ (?:übereinander|nebeneinander) sind (.+) (?:hoch|lang)\. Wie .+ aus (\d+) solchen/.exec(q))) return A(whole((one(m[2]) * Number(m[3])) / Number(m[1]), 'Stapel'));
    if ((m = /^Ein Schritt von Ben ist (.+) lang\. .* Weg von (.+)\?$/.exec(q))) return String(whole(one(m[2]) / one(m[1]), 'Schritte'));
    if ((m = /^Jonas läuft (\d+) Runden zu je (.+)\. Wie viel fehlt ihm dann noch bis (.+)\?$/.exec(q))) return A(one(m[3]) - Number(m[1]) * one(m[2]));
    if ((m = /darf (.+) laden\. Er hat schon (\d+) Kisten zu je (.+) geladen/.exec(q))) return A(one(m[1]) - Number(m[2]) * one(m[3]));
    if ((m = /^Ein Korb wiegt leer (.+)\. Darin liegen (\d+) Gläser zu je (.+)\. Wie schwer/.exec(q))) return A(one(m[1]) + Number(m[2]) * one(m[3]));
    if ((m = /stecken (.+) Gold\. Gesammelt werden ([\d.]+) Handys/.exec(q))) return A(one(m[1]) * int(m[2]));
    if ((m = /^Eine Packung mit (\d+) Blatt Papier wiegt (.+)\. Die Hülle allein wiegt (.+)\. Wie viel/.exec(q))) return A(whole((one(m[2]) - one(m[3])) / Number(m[1]), 'Blatt'));
    if ((m = /^Du kaufst (\d+) Brezeln zu je (.+) und (\d+) Säfte zu je (.+)\. Wie viel/.exec(q))) return A(Number(m[1]) * one(m[2]) + Number(m[3]) * one(m[4]));
    if ((m = /^Du kaufst (\d+) \S+ zu je (.+) und bezahlst mit (.+)\. Wie viel/.exec(q))) return A(one(m[3]) - Number(m[1]) * one(m[2]));
    if ((m = /^(\d+) Joghurts? kostet?n? (.+)\. Im Angebot gibt es (\d+) Joghurts für (.+)\. Wie viel/.exec(q))) return A((Number(m[3]) / Number(m[1])) * one(m[2]) - one(m[4]));
    if ((m = /^(\d+) Sticker kosten zusammen (.+)\. Du hast (.+)\. Wie viele/.exec(q))) {
      const per = one(m[2]) / Number(m[1]), have = one(m[3]);
      return [String(Math.floor(have / per)), String(have % per)];
    }
    if ((m = /^(\d+) .+? (?:kosten|wiegen) zusammen (.+?)\. Wie viel (?:kosten|wiegen) (\d+) /.exec(q))) return A(whole((one(m[2]) * Number(m[3])) / Number(m[1]), 'Dreisatz'));
    /* Maßstab */
    if (q.startsWith('Wie lang ist der Weg von A nach B in Wirklichkeit? Unten steht')) { const map = mapCells(t.pic); return A(map.n * one(map.legend.replace(/^1 Kästchenseite = /, ''))); }
    if (/^Die Karte hat den Maßstab .* eingezeichnete Weg/.test(q)) { const map = mapCells(t.pic); return A(map.n * one(/= (.+) auf der Karte$/.exec(map.legend)[1]) * ratioIn(q)); }
    if ((m = /(?:Eine Strecke|Ein Weg) ist auf (?:dem Plan|der Karte) (\d+) cm lang/.exec(q))) return A(Number(m[1]) * 10 * ratioIn(q));
    if ((m = /Zwei Orte sind in Wirklichkeit (.+) voneinander entfernt\./.exec(q))) return A(whole(one(m[1]) / ratioIn(q), 'Karte'));
    if ((m = /^(\d+) cm auf einem Plan sind in Wirklichkeit (.+)\. Welcher Maßstab/.exec(q))) return String(whole(one(m[2]) / (Number(m[1]) * 10), 'Maßstab'));
    if ((m = /im Maßstab (\d+)\s:\s1 ist ein \S+ (.+) lang\. Wie lang ist er in Wirklichkeit/.exec(q))) return A(whole(one(m[2]) / Number(m[1]), 'Original'));
    if ((m = /ist ein Rundweg (\d+) cm lang\. Lea geht (\d+) km in 1 h/.exec(q))) return A(whole((Number(m[1]) * 10 * ratioIn(q) * 3600) / (Number(m[2]) * F.km), 'Gehzeit'));
    /* Schätzen in einem und in zwei Schritten */
    if ((m = /^(?:In einem Stau braucht jedes Auto mit Abstand|Ein Reiskorn wiegt|Eine Treppenstufe ist|Ein Kinderschritt ist|Ein Apfel wiegt|Ein zehnjähriges Kind wiegt|Ein Bleistift ist) ungefähr (\S+ \S+?)(?: hoch| lang)?\. (Wie viele .+\?)$/.exec(q))) return String(whole(one(m[2]) / one(m[1]), 'Stückzahl'));
    if ((m = /^Ein Stau ist (\S+ km) lang\. Die Autos stehen auf (\d) Spuren, jedes braucht mit Abstand ungefähr (\d m)\. Wie viele/.exec(q))) return String(whole((one(m[1]) / one(m[3])) * Number(m[2]), 'Autos'));
    if ((m = /ungefähr (\d+ m) in 1 min\. Dein Schulweg dauert (\d+) min\. .* an (\d) Schultagen, hin und zurück/.exec(q))) return A(one(m[1]) * Number(m[2]) * Number(m[3]) * 2);
    if ((m = /^Ungefähr (\d+)-mal in 1 min .+\. Wie oft ungefähr in (.+)\?$/.exec(q))) return String((Number(m[1]) * one(m[2])) / 60);
    if ((m = /^Ein Blatt Papier wiegt ungefähr (\d+ g)\. Ein großes Buch hat ([\d.]+) Seiten, jedes Blatt hat zwei Seiten/.exec(q))) return A(whole((one(m[1]) * int(m[2])) / 2, 'Buch'));
    if ((m = /^Im Treppenhaus steigst du (\d+) Stockwerke hinauf\. Jedes ist ungefähr (\d m) hoch, eine Stufe ungefähr (\d+ cm)/.exec(q))) return String(whole((Number(m[1]) * one(m[2])) / one(m[3]), 'Stufen'));
    if ((m = /trinkt jeden Tag ungefähr (\d+) große Flaschen Wasser\. Eine volle Flasche wiegt ungefähr (.+)\. Wie viel wiegen ungefähr alle Flaschen für (\d) Wochen/.exec(q))) return A(Number(m[1]) * one(m[2]) * 7 * Number(m[3]));
    /* Überschlag mit Vergleichsgröße */
    if ((m = /ungefähr ([\d.]+) (?:Blätter|Herzschläge|volle Flaschen|Eier)\?$/.exec(q) || /mit ([\d.]+) (?:Stockwerken|Schritten|Stufen)\?$/.exec(q) || /aus ([\d.]+) Schulbüchern\?$/.exec(q))) {
      const per = one(/ungefähr (\d+ (?:m|g|cm|s|kg))\b/.exec(q)[1]);
      return A(int(m[1]) * per);
    }
    throw new Error('Löser kennt diese Aufgabe nicht: ' + q);
  }

  /** Nur das, was auf dem Schirm steht. */
  function visible(t) {
    const pick = (x, keys) => keys.reduce((o, k) => { if (x[k] !== undefined) o[k] = x[k]; return o; }, {});
    const items = (l) => l && l.map((x) => (typeof x === 'object' ? { v: x.v, text: x.text } : { v: String(x), text: String(x) }));
    const out = pick(t, ['type', 'q', 'pic', 'text', 'unit', 'units', 'head']);
    if (t.options) out.options = items(t.options);
    if (t.items) out.items = items(t.items);
    if (t.left) out.left = items(t.left);
    if (t.right) out.right = items(t.right);
    if (t.gaps) out.gaps = t.gaps.map((g) => ({ options: g.options }));
    if (t.fields) out.fields = t.fields.map((f) => pick(f, ['label', 'unit']));
    if (t.rows) out.rows = t.rows.map((r) => r.map((c) => (c !== null && typeof c === 'object' ? null : c)));
    return out;
  }
  const SOLVE = { choice, match, order, cloze, 'gm5-tabelle': table, input };
  const solve = (task) => { const t = visible(task); need(SOLVE[t.type], 'Typ ' + t.type); return SOLVE[t.type](t); };
  /** An die Fertigkeiten der angemeldeten Station hängen (für LT.gym.lint und tests/lint-gym.js). */
  const attach = (gym) => { const st = gym.stations['m5-groessen']; if (st) st.skills.forEach((s) => { s.solve = solve; }); return !!st; };

  const api = { solve, visible, attach, quantities };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root && root.LT && root.LT.gym && root.LT.gym.stations) attach(root.LT.gym);
})(typeof window !== 'undefined' ? window : null);
