/* ==========================================================================
   Forscherwelt (Klasse 4): die Versuche zum Mitmachen – alles durch Antippen (kein Ziehen nötig, keine Tastatur), ohne Dauer-Animation.
   Jeder Versuch: FO.exp['<Einheit>.<Versuch>'](host, api) baut seine Oberfläche in host und ruft api.done() einmal, wenn die Aufgaben des Versuchs
   geschafft sind (die Einheit merkt es sich in profile.k4.fo). Die Physik steckt in forscher-sim.js (reine Funktionen, getestet),
   die Zeichnungen in forscher-svg.js (FO.draw).

   Strom:   bauen (Kreis aus Batterie, Lampe, Schalter, Draht), leiter (zehn Gegenstände testen), reihe (zwei Lampen: Reihe oder parallel)
   Magnet:  anziehen (zehn Gegenstände), pole (zwei Magnete), kompass (Himmelsrichtung zum Ziel)
   Schall:  saite (Länge, Spannung, Zupfen, Ton), echo (Entfernung und Zeit)
   Wetter:  jahr (Erde auf der Bahn), kreis (Wasserkreislauf ordnen), station (Wetterstation ablesen)

   Ton (nur Saite): eigener Oszillator über LT.sfx.context(), nie lauter als LT.k4.fo.sim.sound.GAIN_MAX, weiches Ein- und Ausblenden, erst nach Antippen;
   ist der Ton aus (Stumm-Schalter, Lautstärke), zeigen die Wellen den Ton trotzdem. Im Testmodus (?test) kein Ton.
   ========================================================================== */
(function () {
  'use strict';
  const LT = window.LT;
  const U = LT.util;
  const el = U.el;
  const K = LT.k4;
  const FO = K.fo;
  const S = FO.sim;
  const D = FO.draw;
  const EXP = (FO.exp = {});

  const btn = (cls, kids, on, attrs) => el('button' + cls, Object.assign({ type: 'button', on: { click: on } }, attrs || {}), kids);
  const fig = (svgText, cls) => el('div.fo-fig' + (cls || ''), { html: svgText });
  const rnd = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const comma = (n) => String(n).replace('.', ',');

  /** Ziele (Häkchen-Liste) und Hinweiszeile eines Versuchs */
  function shell(host, goals, title) {
    const ul = el('ul.fo-goals', { 'aria-label': title || 'Aufgaben' });
    const li = {};
    goals.forEach(([id, text]) => { li[id] = el('li', { 'data-goal': id }, el('span.fo-check', { 'aria-hidden': 'true' }, '○'), el('span.fo-goal-text', text)); ul.appendChild(li[id]); });
    const info = el('div.fo-info', { role: 'status', 'aria-live': 'polite' });
    host.appendChild(ul);
    return {
      info(text, kind) { info.className = 'fo-info' + (kind ? ' is-' + kind : ''); info.textContent = text || ''; },
      infoEl: info,
      mark(id, text) {
        const x = li[id];
        if (!x) return;
        if (text) x.lastChild.textContent = text;
        if (!x.classList.contains('is-done')) { x.classList.add('is-done'); x.firstChild.textContent = '✓'; }
      },
      isDone: (id) => !!li[id] && li[id].classList.contains('is-done'),
      allDone: () => goals.every(([id]) => li[id].classList.contains('is-done')),
    };
  }
  const row = (cls, ...kids) => el('div' + cls, ...kids);

  /* ======================================================================= STROM */
  const partSvg = (p, lit, dim) => {
    let s;
    if (p === 'leer') s = D.rect(8, 14, 44, 32, 'none', { stroke: D.GRAY, sw: 3 }).replace('<rect', '<rect stroke-dasharray="5 4"');
    else if (p === 'draht') s = D.line(2, 30, 58, 30, D.WIRE, 5);
    else if (p === 'batterie') s = D.line(2, 30, 14, 30, D.WIRE, 4) + D.line(46, 30, 58, 30, D.WIRE, 4) + D.battery(30, 30);
    else if (p === 'lampe') s = D.line(2, 30, 15, 30, D.WIRE, 4) + D.line(45, 30, 58, 30, D.WIRE, 4) + D.lamp(30, 30, !!lit, !!dim);
    else s = D.line(2, 30, 10, 30, D.WIRE, 4) + D.line(50, 30, 58, 30, D.WIRE, 4) + D.sw(30, 30, p === 'schalter-zu');
    return D.svg(s, p, '0 0 60 60');
  };
  const NAMES = { leer: 'leer', draht: 'Draht', batterie: 'Batterie', lampe: 'Lampe', 'schalter-zu': 'Schalter (zu)', 'schalter-auf': 'Schalter (offen)' };
  const kindOf = (p) => (p.indexOf('schalter') === 0 ? 'schalter' : p);

  EXP['strom.bauen'] = (host, api) => {
    const N = 5;
    const ring = new Array(N).fill('leer');
    const stock = { batterie: 1, lampe: 2, schalter: 1 };
    let tool = null;
    const seen = { lit: false, litSw: false, offSw: false };
    const sh = shell(host, [['lit', 'Bringe die Lampe zum Leuchten.'], ['sw', 'Baue einen Schalter ein: Mach die Lampe an und wieder aus.']]);
    const slots = [];
    const slotsBox = el('div.fo-ring-slots');
    for (let i = 0; i < N; i++) {
      const b = btn('.fo-slot', '', () => tap(i), { 'data-slot': String(i) });
      slots.push(b); slotsBox.appendChild(b);
    }
    host.appendChild(el('div.fo-ring', { role: 'group', 'aria-label': 'Stromkreis mit fünf Plätzen' }, slotsBox));
    const trayBtns = {};
    const tray = el('div.fo-tray', { role: 'group', 'aria-label': 'Bauteile' });
    [['batterie', 'Batterie'], ['lampe', 'Lampe'], ['schalter', 'Schalter'], ['draht', 'Draht'], ['weg', 'Wegnehmen']].forEach(([id, name]) => {
      const cnt = el('span.fo-count');
      const b = btn('.fo-tool', [el('span.fo-tool-ico', { html: id === 'weg' ? D.svg(D.line(14, 14, 46, 46, D.RED, 6) + D.line(46, 14, 14, 46, D.RED, 6), 'Wegnehmen', '0 0 60 60') : partSvg(id === 'schalter' ? 'schalter-zu' : id) }), el('span.fo-tool-name', name), cnt], () => pick(id), { 'data-tool': id, 'aria-pressed': 'false' });
      trayBtns[id] = { b, cnt };
      tray.appendChild(b);
    });
    host.appendChild(tray);
    host.appendChild(row('.fo-actions', btn('.fo-small', 'Alles leeren', clear, { 'data-act': 'clear' })));
    host.appendChild(sh.infoEl);
    const WHY = {
      luecke: 'Da ist noch eine Lücke: Der Strom kommt nicht durch. Fülle jeden Platz im Kreis.',
      offen: 'Der Schalter ist offen: Der Kreis ist unterbrochen. Tippe den Schalter an, dann ist er wieder geschlossen.',
      'keine-quelle': 'Der Kreis ist geschlossen, aber es fehlt die Quelle: Ohne Batterie fließt kein Strom.',
      kurzschluss: 'Vorsicht, Kurzschluss! Die Batterie ist nur mit Draht verbunden, ohne Lampe. Dann fließt sehr viel Strom, und der Draht wird heiß. Baue immer einen Verbraucher ein.',
      nichtleiter: 'Ein Teil leitet den Strom nicht.',
    };
    function give(p) { const k = kindOf(p); if (k in stock) stock[k]++; }
    function take(k) { if (k in stock) stock[k]--; }
    function pick(id) { tool = tool === id ? null : id; render(); }
    function clear() { ring.fill('leer'); stock.batterie = 1; stock.lampe = 2; stock.schalter = 1; render(); sh.info('Alles leer. Wähle ein Teil und tippe auf einen Platz.'); }
    function tap(i) {
      const cur = ring[i];
      if (tool === 'weg') { if (cur !== 'leer') { give(cur); ring[i] = 'leer'; } }
      else if (tool) {
        if (cur !== 'leer') give(cur);
        if (tool !== 'draht' && stock[tool] <= 0) { if (cur !== 'leer') take(kindOf(cur)); sh.info('Davon ist nichts mehr da. Nimm ein Teil mit „Wegnehmen“ zurück.', 'tip'); return; }
        take(tool);
        ring[i] = tool === 'schalter' ? 'schalter-zu' : tool;
      } else if (cur === 'schalter-zu' || cur === 'schalter-auf') ring[i] = cur === 'schalter-zu' ? 'schalter-auf' : 'schalter-zu';
      else { sh.info('Wähle zuerst unten ein Teil, dann tippe auf einen Platz im Kreis.', 'tip'); return; }
      render(true);
    }
    function render(judge) {
      const res = S.circuit(ring);
      let li = 0;
      ring.forEach((p, i) => {
        const lit = p === 'lampe' && res.lit[li++];
        slots[i].innerHTML = partSvg(p, lit, res.level === 'dunkel');
        slots[i].classList.toggle('is-filled', p !== 'leer');
        slots[i].setAttribute('aria-label', `Platz ${i + 1}: ${NAMES[p]}${lit ? ', leuchtet' : ''}`);
      });
      Object.keys(trayBtns).forEach((id) => {
        const t = trayBtns[id];
        t.b.classList.toggle('is-on', tool === id);
        t.b.setAttribute('aria-pressed', tool === id ? 'true' : 'false');
        if (id in stock) { t.cnt.textContent = '× ' + stock[id]; t.b.classList.toggle('is-out', stock[id] <= 0); } else if (id === 'draht') t.cnt.textContent = 'viele';
      });
      host.classList.toggle('is-lit', res.why === 'leuchtet');
      if (!judge) return;
      if (res.why === 'leuchtet') {
        seen.lit = true; if (ring.indexOf('schalter-zu') >= 0) seen.litSw = true;
        sh.info(res.level === 'dunkel' ? 'Beide Lampen leuchten, aber nur schwach: Sie teilen sich die eine Batterie.' : 'Die Lampe leuchtet! Der Kreis ist geschlossen, der Strom fließt im Kreis.', 'ok');
      } else {
        if (res.why === 'offen' && res.source && res.lamps) seen.offSw = true;
        sh.info(WHY[res.why] || '', res.why === 'kurzschluss' ? 'tip' : '');
      }
      if (seen.lit) sh.mark('lit');
      if (seen.litSw && seen.offSw) sh.mark('sw');
      if (sh.allDone()) api.done();
    }
    render();
    sh.info('Wähle unten ein Teil und tippe oben auf einen Platz im Kreis. Der Strom braucht einen geschlossenen Weg.');
  };

  const COLOR = { nagel: '#868e96', kupfer: '#d9822b', alu: '#ced4da', mine: '#3a3a45', salz: '#a5d8ff', holz: '#c08a4a', glas: '#d0ebff', gummi: '#495057', plastik: '#ff8787', papier: '#f1f3f5' };
  EXP['strom.leiter'] = (host, api) => {
    const sh = shell(host, [['all', 'Teste alle zehn Gegenstände.']]);
    const board = el('div.fo-fig.is-circuit');
    const draw = (m) => { board.innerHTML = FO.circuitSvg({ gap: true, lamps: 1, lit: !!(m && m.leit), labels: false, bridge: m ? COLOR[m.id] : null }); };
    draw(null);
    host.appendChild(board);
    host.appendChild(sh.infoEl);
    const tested = {};
    const grid = el('div.fo-items', { role: 'group', 'aria-label': 'Gegenstände zum Testen' });
    S.MATERIALS.forEach((m) => {
      const mark = el('span.fo-mark', { 'aria-hidden': 'true' });
      const b = btn('.fo-item', [el('span.fo-item-name', m.name), mark], () => {
        draw(m); tested[m.id] = true;
        b.classList.add('is-tested', m.leit ? 'is-yes' : 'is-no'); mark.textContent = m.leit ? '✓' : '✗';
        b.setAttribute('aria-label', `${m.name}, getestet: ${m.leit ? 'leitet' : 'leitet nicht'}`);
        sh.info(`${m.name}: ${m.leit ? 'Die Lampe leuchtet. Das ist ein Leiter.' : 'Die Lampe bleibt dunkel. Das ist ein Nichtleiter.'} ${m.why}`, m.leit ? 'ok' : '');
        const n = Object.keys(tested).length;
        sh.mark('all', `Teste alle zehn Gegenstände (${n} von 10).`);
        if (n >= S.MATERIALS.length) { sh.mark('all'); api.done(); }
      }, { 'data-item': m.id });
      grid.appendChild(b);
    });
    host.appendChild(grid);
    sh.info('Lege einen Gegenstand in die Lücke des Stromkreises. Leuchtet die Lampe? Tippe unten einen Gegenstand an. ✓ heißt: Er leitet.');
  };

  EXP['strom.reihe'] = (host, api) => {
    const sh = shell(host, [['reihe-an', 'Zwei Lampen in Reihe: Wie hell leuchten sie?'], ['reihe-aus', 'In Reihe: Drehe eine Lampe heraus.'], ['par-an', 'Zwei Lampen parallel: Wie hell leuchten sie?'], ['par-aus', 'Parallel: Drehe eine Lampe heraus.']]);
    let mode = 'reihe', removed = 0;
    const board = el('div.fo-fig.is-circuit');
    const scene = () => {
      const st = S.lamps(mode, removed);
      const Y0 = 50, Y1 = 150, X0 = 50, X1 = 270, my = 100;
      let s = D.path(`M${X0},${Y0} H${X1} V${Y1} H${X0} Z`, { stroke: D.WIRE, sw: 4 }) + D.rect(X0 - 16, 76, 32, 62, '#fff', { rx: 0 }) + D.battery(X0, 106);
      const lampAt = (x, y, i) => (removed === i + 1 ? D.circ(x, y, 14, 'none', { stroke: D.GRAY, sw: 3 }).replace('<circle', '<circle stroke-dasharray="4 3"') : D.lamp(x, y, st.lit[i], st.level[i] === 'dunkel'));
      if (mode === 'reihe') {
        [125, 205].forEach((x, i) => { s += D.rect(x - 22, Y0 - 7, 44, 14, '#fff', { rx: 0 }) + D.line(x - 22, Y0, x - 15, Y0, D.WIRE, 4) + D.line(x + 15, Y0, x + 22, Y0, D.WIRE, 4) + lampAt(x, Y0, i); });
        s += D.T(165, 128, 'zwei Lampen hintereinander', { size: 12, fill: D.SOFT });
      } else {
        [145, 225].forEach((x, i) => { s += D.line(x, Y0, x, Y1, D.WIRE, 4) + D.rect(x - 22, my - 22, 44, 44, '#fff', { rx: 0 }) + D.line(x, my - 22, x, my - 15, D.WIRE, 4) + D.line(x, my + 15, x, my + 22, D.WIRE, 4) + lampAt(x, my, i); });
        s += D.T(185, 182, 'zwei Wege nebeneinander', { size: 12, fill: D.SOFT });
      }
      board.innerHTML = D.svg(s, mode === 'reihe' ? 'Zwei Lampen in Reihe' : 'Zwei Lampen parallel', '0 0 320 192');
    };
    const modes = row('.fo-seg', { role: 'group', 'aria-label': 'Schaltung' });
    const mb = {};
    [['reihe', 'In Reihe'], ['parallel', 'Parallel']].forEach(([id, name]) => { mb[id] = btn('.fo-seg-b', name, () => { mode = id; removed = 0; update(); }, { 'data-mode': id }); modes.appendChild(mb[id]); });
    const lb = [1, 2].map((n) => btn('.fo-small', '', () => { removed = removed === n ? 0 : n; update(); }, { 'data-lamp': String(n) }));
    host.appendChild(modes);
    host.appendChild(board);
    host.appendChild(row('.fo-actions', lb[0], lb[1]));
    host.appendChild(sh.infoEl);
    function update() {
      scene();
      Object.keys(mb).forEach((id) => { mb[id].classList.toggle('is-on', mode === id); mb[id].setAttribute('aria-pressed', mode === id ? 'true' : 'false'); });
      lb.forEach((b, i) => { b.textContent = removed === i + 1 ? `Lampe ${i + 1} eindrehen` : `Lampe ${i + 1} herausdrehen`; });
      const key = (mode === 'reihe' ? 'reihe' : 'par') + (removed ? '-aus' : '-an');
      const TXT = {
        'reihe-an': 'In Reihe leuchten beide Lampen, aber nur schwach: Sie teilen sich die Batterie.',
        'reihe-aus': 'Eine Lampe fehlt: Der Kreis ist unterbrochen, und auch die andere Lampe geht aus.',
        'par-an': 'Parallel leuchten beide Lampen hell: Jede hat ihren eigenen Weg zur Batterie.',
        'par-aus': 'Eine Lampe fehlt, aber die andere leuchtet weiter hell: Ihr Weg ist noch geschlossen.',
      };
      sh.info(TXT[key], 'ok');
      sh.mark(key);
      if (sh.allDone()) api.done();
    }
    update();
    sh.info('Probiere beide Schaltungen aus und drehe jeweils eine Lampe heraus.');
  };

  /* ======================================================================= MAGNET */
  const WHY_MAG = {
    nagel: 'Eisen wird von einem Magneten angezogen.', klammer: 'Stahl besteht überwiegend aus Eisen und wird angezogen.', schraube: 'Eisen wird von einem Magneten angezogen.', kette: 'Eisen wird von einem Magneten angezogen.',
    alu: 'Aluminium ist ein Metall, aber es ist nicht magnetisch.', kupfer: 'Kupfer ist ein Metall, aber es ist nicht magnetisch.',
    holz: 'Holz ist kein Metall: Der Magnet zieht es nicht an.', glas: 'Glas ist kein Metall: Der Magnet zieht es nicht an.', gummi: 'Gummi ist kein Metall: Der Magnet zieht es nicht an.', plastik: 'Kunststoff ist kein Metall: Der Magnet zieht ihn nicht an.',
  };
  EXP['magnet.anziehen'] = (host, api) => {
    const sh = shell(host, [['all', 'Teste alle zehn Gegenstände.']]);
    const scene = el('div.fo-mag-scene', { 'aria-hidden': 'true' });
    const magnet = el('div.fo-mag', { html: D.svg(D.bar(10, 20, 100, 40, false), 'Stabmagnet', '0 0 120 80') });
    const chip = el('div.fo-mag-chip', '?');
    scene.appendChild(magnet); scene.appendChild(chip);
    host.appendChild(scene);
    host.appendChild(sh.infoEl);
    const tested = {};
    const grid = el('div.fo-items', { role: 'group', 'aria-label': 'Gegenstände zum Testen' });
    S.MAGNETIC.forEach((m) => {
      const mark = el('span.fo-mark', { 'aria-hidden': 'true' });
      const b = btn('.fo-item', [el('span.fo-item-name', m.name), mark], () => {
        const yes = S.magnet.attracts(m.id);
        chip.textContent = m.name; scene.classList.toggle('is-stuck', yes); scene.classList.toggle('is-away', !yes);
        tested[m.id] = true;
        b.classList.add('is-tested', yes ? 'is-yes' : 'is-no'); mark.textContent = yes ? '✓' : '✗';
        b.setAttribute('aria-label', `${m.name}, getestet: ${yes ? 'wird angezogen' : 'wird nicht angezogen'}`);
        sh.info(`${m.name}: ${yes ? 'Er wird angezogen und bleibt am Magneten hängen.' : 'Er bleibt liegen. Der Magnet zieht ihn nicht an.'} ${WHY_MAG[m.id]}`, yes ? 'ok' : '');
        const n = Object.keys(tested).length;
        sh.mark('all', `Teste alle zehn Gegenstände (${n} von 10).`);
        if (n >= S.MAGNETIC.length) { sh.mark('all'); api.done(); }
      }, { 'data-item': m.id });
      grid.appendChild(b);
    });
    host.appendChild(grid);
    sh.info('Halte den Magneten an einen Gegenstand. Wird er angezogen? Tippe unten einen Gegenstand an. ✓ heißt: angezogen.');
  };

  EXP['magnet.pole'] = (host, api) => {
    const sh = shell(host, [['anziehen', 'Finde heraus, wann sich zwei Magnete anziehen.'], ['abstossen', 'Finde heraus, wann sie sich abstoßen.']]);
    let flip = false, step = 0, bounced = false;
    const board = el('div.fo-fig.is-circuit');
    const draw = () => {
      // linker Magnet fest (N | S), rechter Magnet N | S oder gedreht S | N; Abstand je nach Schritt
      const facing = flip ? 'S' : 'N';
      const att = S.magnet.interaction('S', facing) === 'anziehen';
      const x2 = step === 0 ? 190 : step === 1 ? 150 : att ? 100 : 170;
      let s = D.bar(20, 66, 80, 36, false) + D.bar(x2 + 0, 66, 80, 36, flip);
      const gapL = 100, gapR = x2;
      if (step >= 1 && !att && bounced) s += D.arrow(gapL + 8, 52, gapL - 4, 52, D.RED, 3) + D.arrow(gapR - 8, 52, gapR + 4, 52, D.RED, 3);
      if (step >= 2 && att) s += D.arrow(gapL + 14, 52, gapL + 2, 52, D.GREEN, 3) + D.arrow(gapL - 14, 52, gapL - 2, 52, D.GREEN, 3);
      s += D.T(60, 126, 'fester Magnet', { size: 12, fill: D.SOFT }) + D.T(x2 + 40, 126, 'Magnet in deiner Hand', { size: 12, fill: D.SOFT });
      board.innerHTML = D.svg(s, 'Zwei Stabmagnete', '0 0 320 150');
    };
    host.appendChild(board);
    const near = btn('.fo-go', 'Näher heranführen', approach, { 'data-act': 'near' });
    const turn = btn('.fo-small', 'Magnet umdrehen ↻', () => { flip = !flip; step = 0; bounced = false; update(); sh.info('Der Magnet in deiner Hand ist umgedreht. Führe ihn wieder heran.'); }, { 'data-act': 'flip' });
    const back = btn('.fo-small', 'Magnet zurücksetzen', () => { step = 0; bounced = false; update(); }, { 'data-act': 'back' });
    host.appendChild(row('.fo-actions', near, turn, back));
    host.appendChild(sh.infoEl);
    function approach() {
      step = Math.min(2, step + 1);
      const facing = flip ? 'Süd' : 'Nord';
      const res = S.magnet.interaction('S', flip ? 'S' : 'N');
      if (step === 2) {
        if (res === 'anziehen') { sh.info(`Süd trifft ${facing}: Ungleiche Pole ziehen sich an. Die Magnete springen zusammen.`, 'ok'); sh.mark('anziehen'); }
        else { bounced = true; step = 1; sh.info(`Süd trifft ${facing}: Gleiche Pole stoßen sich ab. Du spürst, wie sich der Magnet wegdrückt.`, 'ok'); sh.mark('abstossen'); }
      } else sh.info('Noch ein Stück näher …');
      update(true);
      if (sh.allDone()) api.done();
    }
    function update(keep) {
      draw();
      near.disabled = step >= 2;
      if (!keep) { /* Hinweis bleibt */ }
    }
    update();
    sh.info('Der linke Magnet liegt fest. Führe den anderen heran, dreh ihn um und probiere es noch einmal.');
  };

  EXP['magnet.kompass'] = (host, api) => {
    const sh = shell(host, [['r', 'Finde dreimal die richtige Himmelsrichtung.']]);
    let round = 0, tries = 0, last = -1, cur = null;
    const board = el('div.fo-fig.is-compass');
    const names = el('div.fo-dirs', { role: 'group', 'aria-label': 'Himmelsrichtung wählen' });
    const bs = S.DIR_SHORT.map((sname, i) => btn('.fo-dir', sname, () => answer(i), { 'data-dir': String(i), 'aria-label': S.DIRS[i] }));
    bs.forEach((b) => names.appendChild(b));
    const q = el('p.fo-ask');
    host.appendChild(q);
    host.appendChild(board);
    host.appendChild(names);
    host.appendChild(sh.infoEl);
    function nextRound() {
      let rel = Math.floor(Math.random() * 8);
      while (rel === last) rel = Math.floor(Math.random() * 8);
      last = rel;
      const nord = 15 * Math.floor(Math.random() * 24);
      cur = { rel, nord, ziel: (nord + rel * 45) % 360, letters: round === 0 };
      tries = 0;
      const r = 70, cx = 110, cy = 110;
      let s = D.compass(cx, cy, r, cur.nord, cur.letters ? cur.nord : null);
      const t = (cur.ziel * Math.PI) / 180;
      const fx = cx + (r + 24) * Math.sin(t), fy = cy - (r + 24) * Math.cos(t);
      s += D.line(D.r1(cx + (r + 2) * Math.sin(t)), D.r1(cy - (r + 2) * Math.cos(t)), D.r1(fx), D.r1(fy), D.GREEN, 4) + D.circ(D.r1(fx), D.r1(fy), 12, D.GREEN) + D.T(D.r1(fx), D.r1(fy + 4), 'Z', { fill: '#fff', size: 13, bold: true });
      board.innerHTML = D.svg(s, 'Ein Kompass mit roter Nadelspitze (Norden) und ein Ziel Z am Rand', '0 0 220 220');
      q.textContent = round === 0 ? 'Die rote Nadelspitze zeigt nach Norden. In welcher Himmelsrichtung liegt das Ziel Z?' : 'Die rote Nadelspitze zeigt nach Norden, die Buchstaben fehlen. In welcher Himmelsrichtung liegt das Ziel Z?';
      bs.forEach((b) => { b.disabled = false; b.classList.remove('is-out'); });
      board.setAttribute('data-test-solution', String(S.compass.cardinal(cur.ziel, cur.nord)));
      board.setAttribute('data-nord', String(cur.nord)); board.setAttribute('data-ziel', String(cur.ziel)); // für die Prüfung (unabhängige Rechnung)
    }
    function answer(i) {
      const right = S.compass.cardinal(cur.ziel, cur.nord);
      if (i === right) {
        round++;
        sh.mark('r', `Finde dreimal die richtige Himmelsrichtung (${Math.min(round, 3)} von 3).`);
        sh.info(`Richtig: ${S.DIRS[right]}. Von der roten Nadelspitze (Norden) aus liegt das Ziel ${right === 0 ? 'genau in Richtung der Nadel' : 'so weit im Uhrzeigersinn gedreht, dass es ' + S.DIRS[right] + ' ist'}.`, 'ok');
        if (round >= 3) { sh.mark('r'); bs.forEach((b) => { b.disabled = true; }); api.done(); return; }
        nextRound();
        return;
      }
      tries++;
      bs[i].disabled = true; bs[i].classList.add('is-out');
      if (tries === 1) sh.info('Nicht ganz. Die rote Nadelspitze zeigt nach Norden. Wie weit liegt das Ziel von Norden aus im Uhrzeigersinn: ein Viertel, die Hälfte …?', 'tip');
      else {
        const right2 = S.compass.cardinal(cur.ziel, cur.nord);
        sh.info(`Die Lösung: ${S.DIRS[right2]}. Von Norden im Uhrzeigersinn gezählt: ${right2 * 45} Grad.`, 'miss');
        bs.forEach((b, k) => { b.disabled = true; if (k === right2) b.classList.add('is-right'); });
        ctxNext();
      }
    }
    // nach der Lösung zeigt der Versuch gleich eine neue Aufgabe (ohne Wertung): kurz warten
    function ctxNext() { api.later(() => { if (!api.alive()) return; nextRound(); bs.forEach((b) => b.classList.remove('is-right')); }, 2600); }
    nextRound();
    sh.info('Norden ist dort, wohin die rote Nadelspitze zeigt.');
  };
  // Kompass-Zeichnung kommt aus forscher-svg.js
  D.compass = FO.compassSvg;

  /* ======================================================================= SCHALL */
  /* Es klingt immer nur ein Zupfer: wird neu gezupft, blendet der vorige in 30 ms aus. So bleibt die Summe auch bei schnellem Zupfen unter der Obergrenze (GAIN_MAX). */
  let voices = [];
  const envAt = (v, t) => { const x = t - v.t0; return x <= 0 ? 0.0001 : x < 0.04 ? Math.max(0.0001, v.peak * x / 0.04) : Math.max(0.0001, v.peak * Math.pow(0.0001 / v.peak, (x - 0.04) / 1.26)); };
  function tone(freq, amp) {
    // → 'ok' | 'aus' | 'stumm' (kein Ton möglich)
    if (LT.config && LT.config.test) return 'stumm';
    try {
      if (LT.sfx && LT.sfx.enabled === false) return 'aus';
      const c = LT.sfx && LT.sfx.context && LT.sfx.context();
      if (!c) return 'aus';
      if (c.state === 'suspended') c.resume().catch(() => {});
      const o = c.createOscillator(), g = c.createGain();
      const peak = S.sound.gain(amp), t = c.currentTime;
      voices = voices.filter((v) => t < v.t0 + 1.4);
      voices.forEach((v) => { try { const e0 = envAt(v, t); v.g.gain.cancelScheduledValues(t); v.g.gain.setValueAtTime(e0, t); v.g.gain.linearRampToValueAtTime(0.0001, t + 0.03); v.t0 = -10; } catch (e) { /* egal */ } });
      voices.length = 0;
      voices.push({ g, t0: t, peak: Math.max(0.0002, peak) });
      o.type = 'sine';
      o.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(Math.max(0.0002, peak), t + 0.04);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 1.3);
      o.connect(g); g.connect(c.destination);
      o.start(t); o.stop(t + 1.4);
      o.onended = () => { try { o.disconnect(); g.disconnect(); } catch (e) { /* egal */ } };
      return c.state === 'running' ? 'ok' : 'aus';
    } catch (e) { return 'aus'; }
  }
  EXP['schall.saite'] = (host, api) => {
    const sh = shell(host, [['laut', 'Zupfe die Saite leise und laut.'], ['hoch', 'Stelle einen hohen Ton ein (über 400 Hertz).'], ['tief', 'Stelle einen tiefen Ton ein (unter 200 Hertz).']]);
    const Sd = S.sound;
    let len = 40, ten = 3;
    const board = el('div.fo-fig.is-wave');
    const read = el('div.fo-readout', { 'aria-live': 'polite' });
    const mkSlider = (label, min, max, val, unit, on, id) => {
      const out = el('output.fo-slider-out');
      const inp = el('input', { type: 'range', min: String(min), max: String(max), step: '1', value: String(val), 'data-slider': id, 'aria-label': label });
      const upd = () => { out.textContent = `${inp.value} ${unit}`; };
      inp.addEventListener('input', () => { upd(); on(Number(inp.value)); });
      upd();
      return el('label.fo-slider', el('span.fo-slider-label', label), inp, out);
    };
    const wave = (amp, hz) => {
      const periods = Math.max(2, Math.min(14, hz * 0.02));
      const a = amp ? (amp === 'laut' ? 28 : 9) : 0;
      let s = D.line(10, 70, 310, 70, '#dee2e6', 2);
      s += a ? D.wave(10, 310, 70, a, periods, hz >= 400 ? '#7048e8' : hz <= 200 ? D.BLUE : '#1c7ed6', 3) : D.line(10, 70, 310, 70, D.BLUE, 3);
      return D.svg(s, a ? `Schwingung der Saite, ${amp} gezupft, ${hz} Hertz` : 'Saite in Ruhe', '0 0 320 140');
    };
    let hz = Sd.freq(len, ten);
    const showRead = () => {
      hz = Sd.freq(len, ten);
      const word = hz >= 400 ? 'hoch' : hz <= 200 ? 'tief' : 'mittel';
      read.textContent = `Saite: ${len} cm lang, Spannung ${ten} von 5 → Tonhöhe etwa ${hz} Hertz (${word})`;
    };
    host.appendChild(board);
    host.appendChild(read);
    host.appendChild(mkSlider('Länge der Saite', Sd.L_MIN, Sd.L_MAX, len, 'cm', (v) => { len = v; showRead(); }, 'len'));
    host.appendChild(mkSlider('Spannung der Saite', Sd.T_MIN, Sd.T_MAX, ten, 'von 5', (v) => { ten = v; showRead(); }, 'ten'));
    const seen = { leise: false, laut: false };
    const pluck = (kind) => {
      showRead();
      const amp = kind === 'laut' ? 1 : 0.3;
      board.innerHTML = wave(kind, hz);
      const st = tone(hz, amp);
      seen[kind] = true;
      let msg = kind === 'laut' ? `Stark gezupft: große Schwingung, lauter Ton (${hz} Hertz).` : `Leise gezupft: kleine Schwingung, leiser Ton (${hz} Hertz).`;
      msg += hz >= 400 ? ' Viele Schwingungen pro Sekunde: ein hoher Ton.' : hz <= 200 ? ' Wenige Schwingungen pro Sekunde: ein tiefer Ton.' : '';
      sh.info(msg, 'ok');
      if (st === 'aus') note.hidden = false;
      if (seen.leise && seen.laut) sh.mark('laut');
      if (hz > 400) sh.mark('hoch');
      if (hz < 200) sh.mark('tief');
      if (sh.allDone()) api.done();
    };
    host.appendChild(row('.fo-actions', btn('.fo-go', 'Leise zupfen', () => pluck('leise'), { 'data-act': 'leise' }), btn('.fo-go', 'Laut zupfen', () => pluck('laut'), { 'data-act': 'laut' })));
    const note = el('p.fo-note', { hidden: true }, 'Kein Ton? Schalte den Ton am Gerät lauter und prüfe den Stumm-Schalter. Die Wellen zeigen den Ton auch.');
    host.appendChild(sh.infoEl);
    host.appendChild(el('p.fo-note', 'Tipp: kurze und straffe Saite = hoher Ton, lange und lockere Saite = tiefer Ton. Kein Ton zu hören? Prüfe den Stumm-Schalter und die Lautstärke am Gerät. Die Wellen zeigen den Ton auch.'));
    host.appendChild(note);
    board.innerHTML = wave(null, hz);
    showRead();
    sh.info('Stelle Länge und Spannung der Saite ein und zupfe sie.');
  };

  EXP['schall.echo'] = (host, api) => {
    const sh = shell(host, [['r', 'Stelle die Wand dreimal richtig ein.']]);
    let target = 0, done = 0, d = 340;
    const targets = FO.shuffle([1, 2, 3, 4]);
    const board = el('div.fo-fig.is-echo');
    const ask = el('p.fo-ask');
    const inp = el('input', { type: 'range', min: '85', max: '1020', step: '85', value: String(d), 'data-slider': 'dist', 'aria-label': 'Entfernung der Wand in Metern' });
    const readout = el('div.fo-readout', { 'aria-live': 'polite' });
    const draw = () => {
      const x = 70 + ((d - 85) / (1020 - 85)) * 200;
      let s = D.circ(36, 96, 11, '#ffd8a8', { stroke: D.WIRE, sw: 2 }) + D.rect(27, 108, 18, 30, '#4dabf7', { rx: 5 }) + D.rect(D.r1(x), 40, 22, 98, '#adb5bd', { rx: 3 });
      s += D.arrow(54, 84, D.r1(x - 6), 84, D.BLUE, 3) + D.arrow(D.r1(x - 6), 112, 54, 112, '#d6336c', 3);
      s += D.T(36, 156, 'Du', { size: 12 }) + D.T(D.r1(x + 11), 156, 'Wand', { size: 12 });
      board.innerHTML = D.svg(s, `Rufer und Wand in ${d} Metern Entfernung`, '0 0 320 170');
      readout.textContent = `Wand: ${LT.k4.fmt(d)} m entfernt → Echo nach ${comma(S.echo.delay(d))} ${S.echo.delay(d) === 1 ? 'Sekunde' : 'Sekunden'}`;
    };
    inp.addEventListener('input', () => { d = Number(inp.value); draw(); });
    const next = () => { target = targets[done]; ask.textContent = `Stelle die Wand so ein, dass dein Echo nach ${target} ${target === 1 ? 'Sekunde' : 'Sekunden'} zurückkommt.`; };
    const check = () => {
      if (Math.abs(S.echo.delay(d) - target) < 1e-9) {
        done++;
        sh.mark('r', `Stelle die Wand dreimal richtig ein (${done} von 3).`);
        sh.info(`Richtig! Bei ${LT.k4.fmt(d)} m läuft der Schall hin und zurück ${LT.k4.fmt(d * 2)} m. Das dauert ${target} ${target === 1 ? 'Sekunde' : 'Sekunden'}.`, 'ok');
        if (done >= 3) { sh.mark('r'); api.done(); go.disabled = true; return; }
        next();
      } else sh.info(S.echo.delay(d) < target ? 'Dann kommt das Echo zu früh. Die Wand muss weiter weg sein.' : 'Dann kommt das Echo zu spät. Die Wand muss näher sein.', 'tip');
    };
    const go = btn('.fo-go', 'Passt!', check, { 'data-act': 'check' });
    host.appendChild(ask);
    host.appendChild(board);
    host.appendChild(readout);
    host.appendChild(el('label.fo-slider', el('span.fo-slider-label', 'Entfernung der Wand'), inp));
    host.appendChild(row('.fo-actions', go));
    host.appendChild(sh.infoEl);
    next(); draw();
    sh.info('Der Schall läuft zur Wand und wieder zurück. In einer Sekunde schafft er etwa 340 Meter.');
  };

  /* ======================================================================= WETTER */
  EXP['wetter.jahr'] = (host, api) => {
    const E = S.earth;
    const TASKS = [
      { id: 's', text: 'Stelle die Erde so ein, dass bei uns Sommer ist.', ok: (k) => E.seasonN(k) === 1 },
      { id: 'w', text: 'Jetzt ist bei uns Winter, in Australien Sommer.', ok: (k) => E.seasonN(k) === 3 },
      { id: 'h', text: 'Finde die Stellung, bei der die Sonne mittags bei uns am höchsten steht.', ok: (k) => E.noonSun(k) === Math.max(...[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((x) => E.noonSun(x))) },
    ];
    const sh = shell(host, TASKS.map((t) => [t.id, t.text]));
    let k = 0, ti = 0;
    const board = el('div.fo-fig.is-orbit');
    const info = el('div.fo-orbit-info');
    const inp = el('input', { type: 'range', min: '0', max: '11', step: '1', value: '0', 'data-slider': 'k', 'aria-label': 'Stellung der Erde auf ihrer Bahn' });
    const draw = () => {
      const cx = 160, cy = 100, R = 132, sq = 0.4;
      let s = `<ellipse cx="${cx}" cy="${cy}" rx="${R}" ry="${D.r1(R * sq)}" fill="none" stroke="#adb5bd" stroke-width="2" stroke-dasharray="5 4"/>`;
      s += D.circ(cx, cy, 15, D.YEL) + [0, 45, 90, 135, 180, 225, 270, 315].map((a) => D.line(D.r1(cx + 19 * Math.cos((a * Math.PI) / 180)), D.r1(cy + 19 * Math.sin((a * Math.PI) / 180)), D.r1(cx + 25 * Math.cos((a * Math.PI) / 180)), D.r1(cy + 25 * Math.sin((a * Math.PI) / 180)), '#f08c00', 2)).join('');
      for (let i = 0; i < 12; i++) { if (i === k) continue; const p = E.screen(i, cx, cy, R, sq); s += D.circ(p.x, p.y, 4, '#adb5bd'); }
      const p = E.screen(k, cx, cy, R, sq);
      s += D.earth(p.x, p.y, 17, (Math.atan2(cy - p.y, cx - p.x) * 180) / Math.PI, { label: true });
      const left = p.x > cx + R * 0.45;
      s += D.T(D.r1(p.x + (left ? -32 : 34)), D.r1(p.y + 4), S.MONTHS[k], { size: 13, bold: true, anchor: left ? 'end' : 'start' });
      board.innerHTML = D.svg(s, `Die Erde in Stellung ${S.MONTHS[k]} auf ihrer Bahn um die Sonne`, '0 0 320 200');
    };
    const refresh = () => {
      draw();
      inp.value = String(k);
      const sN = S.SEASONS[E.seasonN(k)], sS = S.SEASONS[E.seasonS(k)];
      U.clear(info);
      const dec = E.declination(k), flat = Math.abs(dec) < 0.01;
      const to = 'zur Sonne geneigt', away = 'von der Sonne weggeneigt', side = 'weder zur Sonne noch von ihr weg geneigt';
      [['Nordhalbkugel (Bayern)', sN, flat ? side : (dec > 0 ? to : away)], ['Südhalbkugel (Australien)', sS, flat ? side : (dec > 0 ? away : to)],
        ['Sonne mittags in Bayern', `etwa ${E.noonSun(k)} Grad hoch`, `Tag: etwa ${E.dayHours(k)} Stunden hell`]].forEach(([a, b, c]) => info.appendChild(el('div.fo-orbit-cell', el('span.fo-orbit-k', a), el('b', b), el('span.fo-orbit-s', c))));
      const t = TASKS[ti];
      if (t && t.ok(k)) {
        sh.mark(t.id);
        ti++;
        sh.info(ti >= TASKS.length ? 'Geschafft! Die Achse der Erde ist immer gleich geneigt. Je nach Stellung ist die Nordhalbkugel zur Sonne geneigt oder von ihr weggeneigt.' : 'Richtig! Weiter mit der nächsten Aufgabe.', 'ok');
        if (ti >= TASKS.length) api.done();
      }
    };
    inp.addEventListener('input', () => { k = Number(inp.value); refresh(); });
    const step = (d) => { k = (k + d + 12) % 12; refresh(); };
    host.appendChild(board);
    host.appendChild(row('.fo-orbit-ctl', btn('.fo-small', '◀ zurück', () => step(-1), { 'data-act': 'prev' }), el('label.fo-slider.is-wide', el('span.fo-slider-label', 'Stellung auf der Bahn'), inp), btn('.fo-small', 'weiter ▶', () => step(1), { 'data-act': 'next' })));
    host.appendChild(info);
    host.appendChild(sh.infoEl);
    refresh();
    sh.info('Die Erde läuft in einem Jahr um die Sonne. Ihre Achse bleibt immer gleich geneigt. Bewege die Erde und beobachte die Jahreszeiten.');
  };

  EXP['wetter.kreis'] = (host, api) => {
    const sh = shell(host, [['o', 'Bringe die fünf Schritte des Wasserkreislaufs in die richtige Reihenfolge.']]);
    const order = FO.shuffle(S.CYCLE.map((c) => c.id));
    if (order.every((id, i) => id === S.CYCLE[i].id)) order.reverse();
    let placed = [], checks = 0, locked = false;
    const text = (id) => S.CYCLE.find((c) => c.id === id).text;
    const pool = el('div.fo-cyc-pool', { role: 'group', 'aria-label': 'Schritte zum Einordnen' });
    const seq = el('ol.fo-cyc-seq', { 'aria-label': 'Deine Reihenfolge' });
    const go = btn('.fo-go', 'Prüfen', check, { disabled: true, 'data-act': 'check' });
    const pb = {};
    order.forEach((id) => { pb[id] = btn('.fo-cyc', text(id), () => put(id), { 'data-step': id }); pool.appendChild(pb[id]); });
    host.appendChild(el('p.fo-ask', 'Tippe die Schritte nacheinander an: zuerst der erste Schritt, dann der zweite …'));
    host.appendChild(seq);
    host.appendChild(pool);
    host.appendChild(row('.fo-actions', go));
    host.appendChild(sh.infoEl);
    function put(id) { if (locked || placed.indexOf(id) >= 0) return; placed.push(id); paint(); }
    function take(id) { if (locked) return; placed = placed.filter((x) => x !== id); paint(); sh.info(''); }
    function paint(res) {
      U.clear(seq);
      placed.forEach((id, i) => {
        const b = btn('.fo-cyc.is-placed' + (res ? (res[i] ? '.is-ok' : '.is-bad') : ''), [el('b.fo-cyc-n', String(i + 1) + '. '), text(id)], () => take(id), { 'data-placed': id });
        seq.appendChild(el('li', b));
      });
      order.forEach((id) => { pb[id].classList.toggle('is-used', placed.indexOf(id) >= 0); pb[id].disabled = placed.indexOf(id) >= 0 || locked; });
      go.disabled = placed.length < S.CYCLE.length || locked;
    }
    function check() {
      const res = S.cycle.check(placed);
      paint(res);
      if (res.every(Boolean)) { locked = true; paint(res); sh.mark('o'); sh.info('Richtig! Der Kreislauf beginnt neu: Das Wasser wandert immer im Kreis und geht dabei nicht verloren.', 'ok'); api.done(); return; }
      checks++;
      sh.info('Nicht ganz: Rot markierte Schritte stehen an der falschen Stelle. Tippe sie an, um sie zurückzulegen.' + (checks >= 2 ? ' Tipp: Am Anfang erwärmt die Sonne das Wasser.' : ''), 'tip');
    }
    paint();
    sh.info('Wo beginnt der Kreislauf? Die Sonne ist wichtig.');
  };

  /** Anzeige der Wetterstation (Thermometer, Regenmesser, Windfahne, Barometer) */
  function stationSvg(st) {
    const Z = S.station;
    let s = '';
    // Thermometer
    const th = 100, ty0 = 28, tf = Z.tempFrac(st.temp);
    s += D.rect(20, ty0, 14, th, '#f1f3f5', { rx: 7, stroke: D.WIRE, sw: 2 }) + D.rect(24, D.r1(ty0 + th - tf * th), 6, D.r1(tf * th + 8), D.RED, { rx: 3 }) + D.circ(27, ty0 + th + 8, 12, D.RED);
    [-10, 0, 10, 20, 30, 40].forEach((t) => { const y = D.r1(ty0 + th - Z.tempFrac(t) * th); s += D.line(36, y, 42, y, D.WIRE, 1.5) + D.T(56, D.r1(y + 4), String(t).replace('-', '−'), { size: 11, fill: D.SOFT }); });
    s += D.T(38, 162, 'Thermometer', { size: 11, bold: true }) + D.T(38, 175, 'in °C', { size: 11, fill: D.SOFT });
    // Regenmesser
    const rh = 100, ry0 = 28, rf = Z.rainFrac(st.rain);
    s += D.path(`M96,${ry0} H124 V${ry0 + rh + 4} Q124,${ry0 + rh + 12} 116,${ry0 + rh + 12} H104 Q96,${ry0 + rh + 12} 96,${ry0 + rh + 4} Z`, { fill: '#e7f5ff', stroke: D.WIRE, sw: 2 });
    s += D.rect(98, D.r1(ry0 + rh - rf * rh + 8), 24, D.r1(rf * rh + 2), '#74c0fc', { rx: 0 });
    [0, 10, 20, 30].forEach((m) => { const y = D.r1(ry0 + rh - Z.rainFrac(m) * rh + 8); s += D.line(124, y, 130, y, D.WIRE, 1.5) + D.T(144, D.r1(y + 4), String(m), { size: 11, fill: D.SOFT }); });
    s += D.T(119, 162, 'Regenmesser', { size: 11, bold: true }) + D.T(119, 175, 'in mm', { size: 11, fill: D.SOFT });
    // Windfahne (Pfeil zeigt dorthin, woher der Wind kommt) mit Windrose
    const wx = 196, wy = 80, wr = 40, a = (st.wind * 45 * Math.PI) / 180;
    s += D.circ(wx, wy, wr, '#fff', { stroke: D.WIRE, sw: 3 });
    [['N', 0], ['O', 90], ['S', 180], ['W', 270]].forEach(([n, d]) => { const t = (d * Math.PI) / 180; s += D.T(D.r1(wx + (wr - 9) * Math.sin(t)), D.r1(wy - (wr - 9) * Math.cos(t) + 4), n, { size: 11, bold: true, fill: n === 'N' ? D.RED : D.INK }); });
    s += D.arrow(wx, wy, D.r1(wx + 24 * Math.sin(a)), D.r1(wy - 24 * Math.cos(a)), D.RED, 4) + D.circ(wx, wy, 3, D.INK);
    s += D.T(wx, 162, 'Windfahne', { size: 11, bold: true }) + D.T(wx, 175, 'Windrichtung', { size: 11, fill: D.SOFT });
    // Barometer
    const bx = 292, by = 80, br = 38, hp = Z.hPa[st.druck], ang = (Math.max(-1, Math.min(1, (hp - 1010) / 30)) * 80 * Math.PI) / 180;
    s += D.circ(bx, by, br, '#fff', { stroke: D.WIRE, sw: 3 }) + D.line(bx, by, D.r1(bx + 26 * Math.sin(ang)), D.r1(by - 26 * Math.cos(ang)), D.RED, 3) + D.circ(bx, by, 3, D.INK);
    s += D.T(bx, by + 24, hp + ' hPa', { size: 11, bold: true }) + D.T(bx - 19, by - 14, 'Tief', { size: 11, fill: D.SOFT }) + D.T(bx + 19, by - 14, 'Hoch', { size: 11, fill: D.SOFT });
    s += D.T(bx, 162, 'Barometer', { size: 11, bold: true }) + D.T(bx, 175, 'Luftdruck', { size: 11, fill: D.SOFT });
    return D.svg(s, `Wetterstation: ${st.temp} Grad, ${st.rain} Millimeter Niederschlag, Wind aus ${S.DIRS[st.wind]}, ${hp} Hektopascal`, '0 0 340 182');
  }
  EXP['wetter.station'] = (host, api) => {
    const sh = shell(host, [['a', 'Lies die erste Wetterlage ab.'], ['b', 'Lies die zweite Wetterlage ab.']]);
    const picks = FO.shuffle(S.STATIONS).slice(0, 2);
    let si = 0, qi = 0;
    const board = el('div.fo-fig.is-station');
    const title = el('h3.fo-st-title');
    const ask = el('p.fo-ask');
    const opts = el('div.fo-opts', { role: 'group', 'aria-label': 'Antworten' });
    host.appendChild(title);
    host.appendChild(board);
    host.appendChild(ask);
    host.appendChild(opts);
    host.appendChild(sh.infoEl);
    const num = (n, unit) => `${String(n).replace('-', '−')} ${unit}`;
    const QS = [
      { id: 'temp', q: 'Wie warm ist es? Lies das Thermometer ab.', make: (st) => { const set = []; [st.temp, st.temp + 5, st.temp - 6, st.temp === 0 ? 7 : -st.temp].forEach((x) => { if (set.indexOf(x) < 0) set.push(x); }); return { a: num(st.temp, '°C'), all: set.slice(0, 4).map((x) => num(x, '°C')) }; } },
      { id: 'rain', q: 'Wie viel Niederschlag ist gefallen? Lies den Regenmesser ab.', make: (st) => { const set = []; [st.rain, st.rain + 4, st.rain + 10, Math.max(0, st.rain - 4)].forEach((x) => { if (set.indexOf(x) < 0) set.push(x); }); return { a: num(st.rain, 'mm'), all: set.slice(0, 4).map((x) => num(x, 'mm')) }; } },
      { id: 'wind', q: 'Woher kommt der Wind? Die Windfahne zeigt in den Wind.', make: (st) => ({ a: S.DIRS[st.wind], all: [st.wind, (st.wind + 4) % 8, (st.wind + 2) % 8].map((i) => S.DIRS[i]) }) },
      { id: 'druck', q: 'Hoch oder Tief? Normal sind etwa 1013 hPa: darüber ist es ein Hoch, darunter ein Tief.', make: (st) => ({ a: st.druck === 'hoch' ? 'Hoch' : 'Tief', all: ['Hoch', 'Tief'] }) },
    ];
    function show() {
      const st = picks[si];
      title.textContent = `Wetterlage ${si + 1} von 2: ${st.title}`;
      board.innerHTML = stationSvg(st);
      const Q = QS[qi], m = Q.make(st);
      ask.textContent = Q.q;
      U.clear(opts);
      FO.shuffle(m.all).forEach((o) => { const b = btn('.fo-opt', o, () => pickAns(b, o, m.a), { 'data-opt': o }); if (o === m.a) b.setAttribute('data-test-correct', '1'); opts.appendChild(b); });
    }
    function pickAns(b, o, right) {
      if (o !== right) { b.disabled = true; b.classList.add('is-out'); sh.info('Nicht ganz. Lies die Anzeige noch einmal genau ab.', 'tip'); return; }
      sh.info('Richtig!', 'ok');
      qi++;
      if (qi >= QS.length) { qi = 0; sh.mark(si ? 'b' : 'a'); si++; if (si >= picks.length) { U.clear(opts); sh.info('Geschafft! Du kannst alle Messgeräte der Wetterstation ablesen.', 'ok'); api.done(); return; } }
      show();
    }
    show();
    sh.info('Lies die Messgeräte ab. Wie ist das Wetter?');
  };
})();
