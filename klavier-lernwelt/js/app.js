/* Tastenwerk – Ablauf: Übersicht, Stück üben und spielen, Training, Einrichtung.
   Grundregel: Gelobt und gewertet wird nur, was die App wirklich geprüft hat. */
(function () {
  'use strict';
  const { LO, isBlack, nameOf, PIECES, CATS, complete, tones, band, sound, ear, drawStaff } = window.TW;
  const $ = id => document.getElementById(id);
  const el = (tag, cls, text) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  };

  /* ---------- Speicher (nur dieser Browser) ---------- */
  const STORE = 'tastenwerk.v2';
  const state = { mode: null, best: {}, kbd: null, pending: null, names: true, help: true, tempo: 0.75, view: 0, echo: 0, cat: 'alle', small: false, band: true, own: [], hands: {} };
  try { Object.assign(state, JSON.parse(localStorage.getItem(STORE)) || {}); } catch (e) {}
  const save = () => { try { localStorage.setItem(STORE, JSON.stringify(state)); } catch (e) {} };
  // Frühere Fassungen lernten jede Taste einzeln ein. Das neue Gehör braucht nur noch zwei bis vier Töne
  const relearn = !!state.tpl;
  if (state.tpl) { delete state.tpl; if (state.mode === 'mic') state.mode = null; save(); }
  ear.tuning(state.kbd);
  if (state.out) sound.route(state.out);

  const stage = window.TW.makeStage($('view'));
  stage.names(state.names);

  /* ---------- Sichtbarer Tastenbereich ----------
     state.view: 0 = passend zum Stück, sonst eine feste Größe, sofern alle nötigen Tasten darauf liegen */
  const SIZES = [{ id: 1, name: '1 Okt.', lo: 60, hi: 72 }, { id: 2, name: '2 Okt.', lo: 60, hi: 84 }, { id: 3, name: '3 Okt.', lo: 48, hi: 84 },
    { id: 4, name: '4 Okt.', lo: 36, hi: 84 }, { id: 5, name: '5 Okt.', lo: 36, hi: 96 }, { id: 8, name: '88 Tasten', lo: 21, hi: 108 }];
  let need = { lo: 60, hi: 72, exact: false }, shown = { lo: 60, hi: 72 };
  const holds = z => z.lo <= need.lo && z.hi >= need.hi;
  function autoSize() {
    if (need.exact) { // zweihändig: genau der Bereich des Stücks, so werden die Tasten am größten
      let { lo, hi } = need;
      if (isBlack(lo)) lo--;
      if (isBlack(hi)) hi++;
      while (hi - lo < 16) { if (hi - lo < 16) { hi++; if (isBlack(hi)) hi++; } if (hi - lo < 16) { lo--; if (isBlack(lo)) lo--; } }
      return { id: 0, name: 'Passend', lo, hi };
    }
    const wide = $('stage').clientWidth > $('stage').clientHeight * 1.25;
    return SIZES.filter(holds).find(z => z.id >= (wide ? 2 : 1));
  }
  const curSize = () => SIZES.find(z => z.id === state.view && holds(z)) || autoSize();
  function fit(hi, lo, exact) {
    need = { lo: lo || 60, hi: hi || 72, exact: !!exact };
    const z = shown = curSize();
    stage.range(z.lo, z.hi);
    $('oct').textContent = z.name;
  }
  const fitPiece = (p, hand) => fit(p.span[hand].hi, p.span[hand].lo, p.two || hand !== 'R');
  $('oct').addEventListener('click', () => {
    const now = curSize(), auto = autoSize(), list = SIZES.filter(holds);
    if (auto.id === 0) list.unshift(auto);
    const next = list[(list.findIndex(z => z.id === now.id) + 1) % list.length];
    state.view = next.id;
    save();
    fit(need.hi, need.lo, need.exact);
    // Auf schmalen Bildschirmen sind viele Tasten zum Tippen zu klein
    if (tooSmall()) msg('So viele Tasten sind hier sehr schmal. Dreh das Gerät quer oder nimm ein Tablet.');
  });
  const tooSmall = () => {
    let white = 0;
    for (let m = shown.lo; m <= shown.hi; m++) if (!isBlack(m)) white++;
    return state.mode === 'screen' && $('stage').clientWidth / white < 20;
  };
  window.addEventListener('resize', () => setTimeout(() => fit(need.hi, need.lo, need.exact), 80));

  /* ---------- Mikrofon und Lautsprecher ----------
     iPhone und iPad schicken den Ton bei offenem Mikrofon leise an die Hörmuschel. Deshalb ist es dort
     nur offen, solange das Kind spielt, und zu, sobald die App etwas vorspielt. */
  let micRest = false;
  const usesMic = () => state.mode === 'mic';
  async function listenOn() {
    if (!usesMic() || ear.isOn()) { micRest = false; return; }
    await openMic('resume');
  }
  function speakerOn() {
    if (!sound.ios || !usesMic()) return;
    micRest = true;
    ear.stop();
    sound.session(false);
    sound.unlock();
  }

  /* ---------- Abbrechbare Aktivitäten ---------- */
  const CANCEL = { cancel: true };
  let run = 0, handler = null, cleanups = [], current = 'start', goBack = null;

  function leave() {
    run++;
    handler = null;
    unrated = false;
    cleanups.forEach(f => f());
    cleanups = [];
    stage.hint(null);
    stage.bars(null);
    stage.glide = false;
    stage.covered = false;
    $('controls').textContent = '';
    $('staff').hidden = true;
    $('score').textContent = '';
    $('overlay').hidden = true;
    $('overlay').textContent = '';
    ear.use(null);
    speakerOn();
  }
  function activity(name, back, fn) {
    leave();
    current = document.body.dataset.act = name;
    goBack = back;
    const id = run;
    const guard = p => p.then(v => { if (id !== run) throw CANCEL; return v; }, e => { throw id !== run ? CANCEL : e; });
    const a = { guard, alive: () => id === run, wait: ms => guard(new Promise(r => setTimeout(r, Math.max(0, ms)))) };
    Promise.resolve(fn(a)).catch(e => { if (e !== CANCEL) console.error(e); });
  }

  /* ---------- Oberfläche ---------- */
  function msg(text, tone) {
    $('msg').textContent = text;
    $('msg').className = tone || '';
  }
  const title = t => { $('title').textContent = t; };
  function button(label, cls, fn) {
    const b = el('button', 'btn ' + (cls || ''), label);
    b.type = 'button';
    b.addEventListener('click', () => { sound.unlock(); fn(b); });
    return b;
  }
  function controls(...list) {
    $('controls').textContent = '';
    list.filter(Boolean).forEach(b => $('controls').appendChild(b));
  }
  const choose = (a, opts) => a.guard(new Promise(res => controls(...opts.map(([l, v, c]) => button(l, c, () => res(v))))));
  function sheet(cls) {
    const o = $('overlay');
    o.textContent = '';
    o.className = cls || '';
    o.hidden = false;
    stage.covered = cls !== 'start';
    const c = el('div', 'card');
    o.appendChild(c);
    return c;
  }
  function showStaff(p, line, hand = 'R') {
    $('staff').hidden = false;
    return drawStaff($('staff'), line, { hand, names: state.names, meter: p.meter, unit: p.unit, key: p.key, pickup: p.pickup, last: line === p.lines[p.lines.length - 1] });
  }
  /* Hebt die Noten der angegebenen Töne hervor und rollt sie in die Mitte */
  function markNow(cells, list) {
    [...cells.R, ...cells.L].forEach(c => c.classList.remove('now'));
    const on = list.map(t => cells[t.h][t.i]).filter(Boolean);
    on.forEach(c => c.classList.add('now'));
    const s = $('staff'), svg = s.firstChild;
    if (on[0] && s.scrollWidth > s.clientWidth) s.scrollLeft = on[0].getBBox().x * (svg.clientWidth || svg.getBoundingClientRect().width) / svg.viewBox.baseVal.width - s.clientWidth / 2;
  }
  /* Färbt eine Note: rot, sobald ein Ton falsch oder verpasst war, grün, wenn alle Töne des Griffs stimmen */
  function paintCell(cells, t, all) {
    const mates = all.filter(x => x.h === t.h && x.i === t.i && x.li === t.li), c = cells[t.h][t.i];
    if (!c) return;
    c.classList.toggle('bad', mates.some(x => x.state === 'bad'));
    c.classList.toggle('ok', mates.every(x => x.state === 'ok'));
    c.classList.toggle('unk', mates.every(x => x.state) && mates.some(x => x.state === 'unk') && !mates.some(x => x.state === 'bad'));
  }

  /* ---------- Eingabe: Berührung, Computertastatur, Mikrofon ---------- */
  function input(m, src, when) {
    const at = when || performance.now(); // vor der Tonerzeugung, die Rechenzeit ist nicht die Schuld des Kindes
    if (src !== 'mic') sound.note(m, { fromPlayer: true });
    const verdict = handler ? handler(m, src, at) : '';
    stage.press(m, verdict || '');
  }
  stage.onKey = m => { sound.unlock(); input(m, 'touch'); };
  // Freies Hören: ein Ton nach dem anderen. Was nicht sicher war, wird nicht gewertet, sondern nachgefragt
  const UNSURE = 'Das habe ich nicht sicher gehört. Spiel es noch einmal.';
  ear.on('note', (m, at) => {
    if (state.mode !== 'mic' || !handler) return;
    if (m !== null) input(m, 'mic', at); else if (current !== 'studio') msg(UNSURE);
  });
  const KEYS = { KeyA: 60, KeyW: 61, KeyS: 62, KeyE: 63, KeyD: 64, KeyF: 65, KeyT: 66, KeyG: 67, KeyY: 68, KeyH: 69, KeyU: 70, KeyJ: 71, KeyK: 72, KeyO: 73, KeyL: 74, KeyP: 75, Semicolon: 76 };
  // Ab drei Oktaven: zwei Reihen wie in Musikprogrammen, unten C3 (Taste Y), oben C4 (Taste Q)
  const WIDE = {};
  ['KeyZ', 'KeyS', 'KeyX', 'KeyD', 'KeyC', 'KeyV', 'KeyG', 'KeyB', 'KeyH', 'KeyN', 'KeyJ', 'KeyM'].forEach((k, i) => { WIDE[k] = 48 + i; });
  ['KeyQ', 'Digit2', 'KeyW', 'Digit3', 'KeyE', 'KeyR', 'Digit5', 'KeyT', 'Digit6', 'KeyY', 'Digit7', 'KeyU', 'KeyI', 'Digit9', 'KeyO', 'Digit0', 'KeyP', 'BracketLeft', 'Equal', 'BracketRight'].forEach((k, i) => { WIDE[k] = 60 + i; });
  window.addEventListener('keydown', e => {
    const m = (shown.lo < 60 ? WIDE : KEYS)[e.code];
    if (!m || e.repeat || e.metaKey || e.ctrlKey || !$('overlay').hidden) return;
    sound.unlock();
    input(m, 'key');
  });

  /* ---------- Anzeige: hört die App zu? ---------- */
  let level = 0;
  ear.on('level', (dB, floor) => { level = (dB - Math.max(floor, -85) - 4) / 40; });
  setInterval(() => {
    const chip = $('chip');
    const playing = !['start', 'home', 'setup', 'settings', 'sound', 'form', 'calibrate'].includes(current);
    let cls = '', text = '';
    if (sound.blocked() && current !== 'start') { cls = 'off'; text = 'Tippen für Ton'; }
    else if (current === 'calibrate') {
      const st = ear.status();
      if (st === 'hört') { cls = 'on'; text = 'Hört zu'; }
      else if (st === 'tippen') { cls = 'off'; text = 'Hier tippen zum Hören'; }
      else if (st === 'stumm') { cls = 'off'; text = 'Mikrofon stumm: tippen'; }
    } else if (playing && unrated) { cls = 'wait'; text = 'Ohne Prüfung'; }
    else if (playing && state.mode === 'mic') {
      if (micRest) { cls = 'wait'; text = 'Mikrofon ruht'; }
      else if (ear.status() === 'stumm') { cls = 'off'; text = 'Mikrofon stumm: tippen'; }
      else if (!ear.isOn()) { cls = 'off'; text = 'Mikrofon aus: tippen'; }
      else if (sound.isBusy()) { cls = 'wait'; text = 'Warte kurz'; }
      else { cls = 'on'; text = 'Hört zu'; }
    } else if (playing && state.mode === 'show') { cls = 'wait'; text = 'Ohne Prüfung'; }
    chip.hidden = !text;
    chip.className = cls;
    chip.firstElementChild.textContent = text;
    chip.lastElementChild.style.transform = 'scaleX(' + (cls === 'on' ? Math.max(0, Math.min(1, level)) : 0) + ')';
  }, 100);
  $('chip').addEventListener('click', async () => {
    if ((state.mode !== 'mic' && current !== 'calibrate') || micRest || ear.isOn()) { sound.unlock(); return; }
    try { await openMic('resume'); } catch (e) { micProblem(e); }
  });

  /* ================= Start & Übersicht ================= */
  function start() {
    leave();
    current = 'start';
    goBack = null;
    title('');
    msg('');
    fit(72);
    const c = sheet('start');
    c.appendChild(el('h1', '', 'Tastenwerk'));
    c.appendChild(el('p', '', 'Lern echte Stücke auf deinem Klavier. Mit Noten, im Takt, ehrlich bewertet.'));
    c.appendChild(button('Loslegen', 'main', () => {
      if (!state.out || (sound.ios && !state.outMute)) return soundCheck(enter);
      chord();
      enter();
    }));
    if (state.out) c.appendChild(button('Kein Ton?', 'seg', () => soundCheck(enter)));
  }
  function enter() {
    if (state.pending === 'calibrate' && Date.now() - (state.pendingAt || 0) < 180000) return calibrate(state.pendingKeys || 13);
    goHome();
  }
  const chord = () => [60, 64, 67, 72].forEach((m, i) => sound.note(m, { delay: i * 0.12, len: 1.6 }));

  /* Hörprobe: probiert zwei unabhängige Tonwege. Weiter geht es mit dem, der zu hören ist. */
  function soundCheck(then) {
    activity('sound', start, async a => {
      title('Hörprobe');
      const bar = $('meter');
      bar.hidden = false;
      const tick = setInterval(() => { bar.firstElementChild.style.transform = 'scaleX(' + Math.min(1, sound.level() * 3) + ')'; }, 50);
      cleanups.push(() => { clearInterval(tick); bar.hidden = true; });
      const first = sound.route(), order = [first, first === 'web' ? 'media' : 'web'];
      let muted = false;
      for (const r of order) {
        sound.route(r);
        sound.unlock();
        chord();
        for (;;) {
          msg(r === first ? 'Hörst du das Klavier? Der Balken zeigt, was die App gerade abspielt.' : 'Zweiter Tonweg. Hörst du es jetzt?');
          const v = await choose(a, [['Ja', 'yes', 'main'], ['Nochmal', 'again', ''], ['Nein, nichts', 'no', '']]);
          if (v === 'yes' && r === 'web' && sound.ios) { // hält der Ton auch mit Stummschaltung?
            chord();
            msg('Schalte das Gerät jetzt auf Stumm. Hörst du das Klavier trotzdem?');
            let w;
            while ((w = await choose(a, [['Ja', 'yes', 'main'], ['Nochmal', 'again', ''], ['Nein', 'no', '']])) === 'again') chord();
            if (w === 'no') { muted = true; break; }
          }
          if (v === 'yes') { state.out = r; state.outMute = true; save(); return then(); }
          if (v === 'no') break;
          chord();
        }
      }
      if (muted) { // nur der erste Weg war zu hören, und nur ohne Stummschaltung
        sound.route('web'); state.out = 'web'; state.outMute = true; save();
        msg('Der Ton geht nur, wenn das Gerät nicht auf Stumm steht.');
        await choose(a, [['Verstanden', 1, 'main']]);
        return then();
      }
      const info = sound.report(); // vor dem Zurückschalten, das löscht den letzten Fehler
      sound.route(first);
      msg('');
      const c = sheet('list');
      const s = el('section');
      s.appendChild(el('h2', '', 'Beide Tonwege sind stumm'));
      s.appendChild(el('p', '', 'Hat sich der Balken bewegt, spielt die App Ton ab, und er geht auf dem Weg zum Lautsprecher verloren. Prüf der Reihe nach:'));
      const ul = el('ul');
      ['Lautstärke hochdrehen, während der Ton läuft. Medien und Klingelton haben oft getrennte Regler.', 'iPhone und iPad: Stummschalter aus, im Kontrollzentrum „Nicht stören“ und Stumm prüfen.', 'Bluetooth aus: Vielleicht spielt der Ton auf Kopfhörern oder einer Box.', 'Am Computer: Ist der Browser-Tab stummgeschaltet? Rechtsklick auf den Tab.', 'Claude-App: Öffne den Link im normalen Browser.'].forEach(t => ul.appendChild(el('li', '', t)));
      s.appendChild(ul);
      s.appendChild(button('Hörprobe wiederholen', 'main', () => soundCheck(then)));
      s.appendChild(button('Ohne Ton weiter', '', then));
      s.appendChild(el('h2', '', 'Technische Angaben'));
      s.appendChild(el('p', 'fine pick', info));
      const copy = button('Angaben kopieren', '', async b => {
        try { await navigator.clipboard.writeText(info); b.textContent = 'Kopiert'; } catch (e) { b.textContent = 'Bitte oben markieren und kopieren'; }
      });
      s.appendChild(copy);
      c.appendChild(s);
    });
  }
  async function goHome() {
    if (!state.mode) return setup();
    if (state.mode === 'mic' && !state.kbd) return setup();
    if (state.mode === 'mic' && !ear.isOn() && !sound.ios) {
      const id = run;
      try { await openMic('resume'); } catch (e) { if (id === run) micProblem(e); return; }
      if (id !== run) return;
    }
    home();
  }

  const hasKey = m => state.mode !== 'mic' || !state.kbd || state.kbd.keys.includes(m);
  const hasKeys = keys => keys.every(hasKey);
  const handOf = p => (p.hands.includes(state.hands[p.id]) ? state.hands[p.id] : !p.two ? 'R' : 'B');
  const canPlay = p => hasKeys(p.span[handOf(p)].keys);
  // Rekorde je Hand getrennt: Das Stück selbst gilt mit beiden Händen, einhändige Stücke mit der rechten
  let unrated = false;
  const scoreId = (p, hand) => (hand === (p.two ? 'B' : 'R') ? p.id : p.id + ':' + hand);
  const HAND = { R: 'Rechte Hand', L: 'Linke Hand', B: 'Beide Hände' };
  const starText = n => '★★★'.slice(0, n) + '☆☆☆'.slice(n);

  let homeScroll = 0; // nach einem Stück wieder an derselben Stelle der Liste
  function home() {
    leave();
    current = 'home';
    goBack = null;
    title('Übersicht');
    msg('Was spielst du heute?');
    const c = sheet('list');
    const row = (name, sub, right, fn, dim, id) => {
      const b = el('button', 'row' + (dim ? ' dim' : ''));
      b.type = 'button';
      if (id) b.dataset.id = id;
      const t = el('span', 'rt');
      t.appendChild(el('b', '', name));
      t.appendChild(el('small', '', sub));
      b.appendChild(t);
      b.appendChild(el('span', 'rs', right));
      b.addEventListener('click', () => { homeScroll = $('overlay').scrollTop; sound.unlock(); fn(); });
      return b;
    };
    const bestOf = id => { const s = state.best[id]; return s ? starText(s.stars) + '  ' + s.acc + ' %' : ''; };
    const group = (name, rows) => {
      const g = el('section');
      g.appendChild(el('h2', '', name));
      rows.forEach(r => g.appendChild(r));
      c.appendChild(g);
    };
    const chip = (text, on, fn) => {
      const b = el('button', 'pill' + (on ? ' on' : ''), text);
      b.type = 'button';
      b.setAttribute('aria-pressed', String(on));
      b.addEventListener('click', () => { fn(); save(); homeScroll = 0; home(); });
      return b;
    };
    const songs = PIECES.concat(state.own.map(ownPiece)).filter(p => p.kind === 'song' && (!state.small || p.small)).sort((x, y) => x.level - y.level);
    const cats = CATS.filter(([id]) => songs.some(p => p.cat === id)).concat([['eigene', 'Eigene Songs']]);
    if (state.cat !== 'alle' && state.cat !== 'training' && !cats.some(([id]) => id === state.cat)) state.cat = 'alle';
    const bar = el('div', 'pills');
    [['alle', 'Alle ' + songs.length]].concat(cats, [['training', 'Training']]).forEach(([id, name]) => bar.appendChild(chip(name, state.cat === id, () => { state.cat = id; })));
    const only = el('div', 'pills');
    only.appendChild(chip('Nur für 8 weiße Tasten', state.small, () => { state.small = !state.small; }));
    c.before(bar);
    if (state.cat !== 'training') c.before(only);
    const pick = bar.querySelector('.on');
    bar.scrollLeft = pick.offsetLeft - bar.clientWidth / 2 + pick.offsetWidth / 2;
    const LEVEL = { 1: 'Leicht', 2: 'Mittel', 3: 'Schwer', 4: 'Konzert' };
    const bestText = p => bestOf(p.id) || ['R', 'L'].map(h => { const b = p.two && state.best[p.id + ':' + h]; return b ? (h === 'R' ? 'rechts ' : 'links ') + b.acc + ' %' : ''; }).filter(Boolean).join(', ');
    const pieceRow = p => row(p.title, (LEVEL[p.level] && p.kind === 'song' ? LEVEL[p.level] + ' · ' : '') + (p.cat === 'zwei' ? 'Beide Hände · ' : '') + p.by + (p.two ? ' · ' + (p.span.B.hi - p.span.B.lo + 1) + ' Tasten' : '') + (canPlay(p) ? '' : ' · braucht mehr Tasten'), bestText(p), () => piece(p), !canPlay(p), p.id);
    cats.filter(([id]) => state.cat === 'alle' || state.cat === id).forEach(([id, name]) => group(name, songs.filter(p => p.cat === id).map(pieceRow)
      .concat(id === 'eigene' ? [row('Neuer Song', 'Dein Lieblingslied Ton für Ton eingeben', '+', () => songForm())] : [])));
    if (state.cat !== 'alle' && state.cat !== 'training') { $('overlay').scrollTop = homeScroll; return; }
    group('Training', [
      row('Tasten finden', 'Ein Name erscheint, du triffst die Taste', bestOf('find'), () => quiz('find')),
      row('Noten lesen: C bis G', 'Von der Notenzeile auf die Taste', bestOf('read1'), () => quiz('read1')),
      row('Noten lesen: ganze Oktave', 'C bis zum hohen C', bestOf('read2'), () => quiz('read2')),
      row('Bassschlüssel: C bis G', 'Die Noten der linken Hand', bestOf('bass1'), () => quiz('bass1')),
      row('Beide Schlüssel', 'Zwei Oktaven, Violin- und Bassschlüssel gemischt', bestOf('bass2'), () => quiz('bass2')),
      row('Nach Gehör', 'Nur hören, dann nachspielen. Jede Runde ein Ton mehr', state.echo ? 'Rekord ' + state.echo : '', echo)
    ].concat(PIECES.filter(p => p.kind === 'drill').map(pieceRow)));
    group('Frei spielen', [row('Studio', 'Spielen, aufnehmen, anhören', '', studio)]);
    $('overlay').scrollTop = homeScroll;
  }

  /* ================= Stück ================= */
  function piece(p) {
    activity('piece', home, async a => {
      title(p.title);
      const hand = handOf(p), best = state.best[scoreId(p, hand)];
      fitPiece(p, hand);
      showStaff(p, p.lines[0], hand);
      p.span[p.hands[0]].keys.forEach((m, i) => { const t = setTimeout(() => sound.prepare(m), 60 * i); cleanups.push(() => clearTimeout(t)); });
      msg(!canPlay(p) ? 'Dieses Stück braucht Tasten, die dein Klavier nicht hat. Diese Töne werden nicht verlangt.'
        : tooSmall() ? 'Dreh das Gerät quer, dann werden die Tasten größer.'
        : p.two && hand === 'B' && !best ? 'Üb zuerst jede Hand allein, dann beide zusammen.' : p.by);
      const tempo = button('', 'seg', () => {
        state.tempo = state.tempo === 0.5 ? 0.75 : state.tempo === 0.75 ? 1 : 0.5;
        save(); paint();
      });
      const help = button('', 'seg', () => { state.help = !state.help; save(); paint(); });
      const paint = () => {
        tempo.textContent = 'Tempo ' + Math.round(state.tempo * 100) + ' %';
        help.textContent = state.help ? 'Hilfe an' : 'Hilfe aus';
        help.setAttribute('aria-pressed', String(state.help));
      };
      const group = button('', 'seg', () => { state.band = !state.band; save(); paintBand(); });
      // Bei nur einer Hand kann die App die andere dazu spielen
      const label = p.chords ? 'Band' : 'Begleitung';
      const paintBand = () => { group.textContent = label + (state.band ? ' an' : ' aus'); group.setAttribute('aria-pressed', String(state.band)); };
      paintBand();
      paint();
      controls(
        button('Anhören', '', () => listen(p)),
        button('Üben', best ? '' : 'main', () => practise(p, 0)),
        button('Vorspielen', best ? 'main' : '', () => perform(p)),
        p.hands.length > 1 ? button(HAND[hand], 'seg hand-' + hand, () => {
          state.hands[p.id] = p.hands[(p.hands.indexOf(hand) + 1) % p.hands.length];
          save(); piece(p);
        }) : null,
        tempo, help, p.chords || (p.two && hand !== 'B') ? group : null,
        p.own ? button('Bearbeiten', 'seg', () => songForm(p.own)) : null
      );
    });
  }

  /* Töne nach Anschlag gebündelt: [{ at, list }] */
  function steps(list) {
    const out = [];
    list.forEach(t => {
      const s = out[out.length - 1];
      if (s && Math.abs(s.at - t.at) < 1e-3) s.list.push(t); else out.push({ at: t.at, list: [t] });
    });
    return out;
  }
  const bar = (t, at, now, st) => ({ m: t.m, h: t.h, at: at - now, len: t.d, state: st === 'ok' || st === 'bad' ? st : '' });
  /* Was die App selbst dazu spielt: Band, und bei nur einer Hand die andere */
  function backing(p, hand, all) {
    const other = all ? hand : state.band && hand !== 'B' && (p.two || hand === 'L') ? (hand === 'R' ? 'L' : 'R') : '';
    const drums = !!p.chords && state.band;
    return other || drums ? band.mix(p, state.tempo, other, drums) : null;
  }

  /* begin: gemeinsamer Startzeitpunkt des ganzen Stücks. Ohne ihn spielt die Zeile für sich.
     mute: Der Ton kommt schon aus einer fertigen Spur */
  async function playLine(a, p, line, speed, hand, begin, mute) {
    const beat = 60000 / (p.bpm * speed), whole = begin !== undefined;
    const cells = showStaff(p, line, hand);
    const t0 = whole ? begin + line.start * beat : performance.now() + 350;
    const from = whole ? 0 : line.start;
    const ahead = (whole ? p.lines : [line]).flatMap(l => tones(l, hand).map(n => Object.assign({}, n, { at: l.start - from + n.at })));
    const zero = whole ? begin : t0;
    stage.bars(() => {
      const b = (performance.now() - zero) / beat;
      return ahead.filter(n => n.at - b < 14 && n.at + n.d - b > 0).map(n => bar(n, n.at, b));
    });
    for (const s of steps(tones(line, hand))) {
      await a.wait(t0 + s.at * beat - performance.now());
      markNow(cells, s.list);
      s.list.forEach(n => { if (!mute) sound.note(n.m, { len: (n.d * beat) / 1000, vol: s.list.length > 2 ? 0.7 : 1 }); stage.press(n.m); });
    }
    await a.wait(t0 + line.len * beat - performance.now());
    if (!whole || line === p.lines[p.lines.length - 1]) stage.bars(null);
  }

  function listen(p) {
    const hand = handOf(p);
    activity('listen', () => piece(p), async a => {
      title(p.title);
      fitPiece(p, hand);
      msg(hand === 'B' ? 'Hör auf das Zusammenspiel beider Hände.' : 'Hör auf Rhythmus und Melodie.');
      controls(button('Stopp', '', () => piece(p)));
      await a.wait(30); // erst zeichnen, dann rechnen
      // Mehrere Töne zugleich kommen aus einer fertigen Spur, einzelne Melodien direkt
      const full = hand !== 'R' || p.two, mix = backing(p, hand, full);
      const begin = performance.now() + 500;
      if (mix) cleanups.push(sound.track(mix, begin, full ? 0.9 : 0.55));
      for (const l of p.lines) await playLine(a, p, l, state.tempo, hand, begin, full);
      piece(p);
    });
  }

  /* Üben: Zeile für Zeile. Es geht erst weiter, wenn alle Töne eines Griffs gekommen sind.
     Eine Zeile gilt nur mit mindestens 80 % Treffern als geschafft. */
  function practise(p, from, done = []) {
    const hand = handOf(p);
    activity('practise', () => piece(p), async a => {
      title(p.title);
      fitPiece(p, hand);
      const free = unrated = state.mode === 'show', mic = state.mode === 'mic', beat = 60 / (p.bpm * state.tempo);
      if (!free) { try { await openEar(a); } catch (e) { if (e === CANCEL) throw e; return micProblem(e); } }
      for (let li = from; li < p.lines.length; li++) {
        const line = p.lines[li], notes = tones(line, hand), grips = steps(notes);
        const where = 'Zeile ' + (li + 1) + ' von ' + p.lines.length;
        if (!notes.length) { done[li] = { ok: 0, bad: 0, vague: 0 }; continue; } // diese Hand pausiert hier
        for (;;) {
          const cells = showStaff(p, line, hand);
          let k = 0, open = [...grips[0].list], shownAt = grips[0].at, bad = 0, vague = 0, loose = 0, first = 0, last = performance.now();
          const lateHint = { t: 0 };
          cleanups.push(() => clearTimeout(lateHint.t));
          stage.bars(() => {
            const now = performance.now(), target = k < grips.length ? grips[k].at : line.len;
            shownAt += (target - shownAt) * Math.min(1, (now - last) / 90);
            last = now;
            return open.concat(...grips.slice(k + 1).map(g => g.list)).map(n => bar(n, n.at, shownAt));
          });
          const finger = m => (p.fingers ? { 60: 1, 62: 2, 64: 3, 65: 4, 67: 5 }[m] || 0 : 0);
          const cue = () => {
            clearTimeout(lateHint.t);
            markNow(cells, open);
            const show = () => stage.hint(open.map(n => ({ m: n.m, h: n.h, f: finger(n.m) })));
            if (state.help) show(); else { stage.hint(null); lateHint.t = setTimeout(show, 6000); }
            $('score').textContent = (li + 1) + ' / ' + p.lines.length;
          };
          const side = n => (grips[k].list.length > 1 || hand === 'B' ? (n.h === 'L' ? ' (linke Hand)' : ' (rechte Hand)') : '');
          const wanted = (n, m) => 'Gesucht ist ' + n.name + side(n) + (m % 12 === n.m % 12 ? ', eine Oktave ' + (n.m > m ? 'höher' : 'tiefer') : n.m > m ? ', weiter rechts' : ', weiter links') + '.';
          /* Mit Mikrofon urteilt das Gehör über ganze Griffe. Was es nicht sicher gehört hat, zählt weder als richtig noch als falsch. */
          const hearLine = res => {
            const S = [];
            grips.forEach((g, i) => { const keys = [...new Set(g.list.map(n => n.m))].filter(hasKey); if (keys.length) S.push({ i, keys, at: g.at }); });
            S.forEach((x, q) => { x.gap = Math.min(q ? (x.at - S[q - 1].at) * beat : 1, S[q + 1] ? (S[q + 1].at - x.at) * beat : 1); });
            if (!S.length) { setTimeout(() => res('done'), 0); return null; }
            const go = q => { k = S[q].i; open = [...grips[k].list]; cue(); };
            if (S[0].i) go(0);
            const names = keys => keys.map(m => nameOf(m, p.key < 0)).join(' und ');
            let lost = 0;
            return ear.practice(S, {
              lost() { if (++lost === 5) { lost = 0; msg('Ich höre etwas, aber keinen klaren Klavierton. Ist am Keyboard der Klavierklang eingestellt und das Gerät nah dran? Mit „Weiter“ geht es ohne Prüfung.'); } },
              next(q, how, r) {
                lost = 0;
                const sure = how === 'richtig';
                grips[S[q].i].list.forEach(n => {
                  if (!hasKey(n.m)) return;
                  if (!sure) vague++;
                  n.state = n.state || (sure ? 'ok' : 'unk');
                  paintCell(cells, n, notes);
                  if (sure || (r && how !== 'verpasst')) stage.press(n.m, sure ? 'ok' : '');
                });
                if (q + 1 === S.length) { stage.hint(null); clearTimeout(lateHint.t); return res('done'); }
                go(q + 1);
                msg(sure || !r ? task() : how === 'verpasst' ? 'Einen Ton habe ich nicht gehört. Weiter geht es.' : 'Nicht alles sicher gehört. Weiter geht es.');
              },
              wrong(q, r) {
                bad++;
                const g = grips[S[q].i].list, m = r.guess, seen = S[q].keys.filter((x, i) => r.present[i]);
                const n = m === null ? g.find(x => !seen.includes(x.m)) || g[0] : g.reduce((x, y) => (Math.abs(y.m - m) < Math.abs(x.m - m) ? y : x));
                n.state = 'bad';
                paintCell(cells, n, notes);
                if (m !== null) stage.press(m, 'bad');
                msg(m !== null ? 'Das war ' + nameOf(m, p.key < 0) + '. ' + wanted(n, m) : 'Da war eine andere Taste dabei. Gesucht ist ' + names(S[q].keys) + '.', 'bad');
              },
              back(q) { msg('Erst noch ' + names(S[q].keys) + '.'); },
              unsure(q, r) {
                const gone = S[q].keys.filter((x, i) => r.absent[i]);
                msg(gone.length && S[q].keys.length > 1 ? names(gone) + ' habe ich nicht gehört. Noch einmal, alle Töne zusammen.' : UNSURE);
              }
            });
          };
          const task = () => where + (grips[k].list.length > 1 ? ': spiel die markierten Töne zusammen.' : ': spiel die markierten Töne.');
          let ears = null;
          const result = await a.guard(new Promise(res => {
            controls(
              mic ? button('Weiter', '', () => { if (ears) ears.skip(); }) : null,
              button('Zeile anhören', '', () => res('demo')),
              li ? button('◀ Zeile', 'seg', () => res('prev')) : null,
              free || li < p.lines.length - 1 ? button('Zeile ▶', 'seg', () => res('skip')) : null
            );
            msg(!free ? task() : 'Spiel die Zeile auf deinem Klavier. Die App kann dich hier nicht hören.');
            cue();
            if (mic) { ears = hearLine(res); return; }
            handler = m => {
              const grip = grips[k], hit = open.findIndex(n => n.m === m);
              if (hit >= 0) {
                const n = open.splice(hit, 1)[0], now = performance.now();
                n.state = n.state || 'ok';
                paintCell(cells, n, notes);
                if (open.length === grip.list.length - 1) first = now;
                if (open.length) { cue(); return 'ok'; }
                if (grip.list.length > 1 && now - first > 350) loose++;
                if (++k === grips.length) { handler = null; stage.hint(null); clearTimeout(lateHint.t); res('done'); }
                else { open = [...grips[k].list]; cue(); msg(task()); }
                return 'ok';
              }
              if (grip.list.some(n => n.m === m)) return ''; // Ton dieses Griffs noch einmal: weder Hilfe noch Fehler
              bad++;
              const n = open.reduce((x, y) => (Math.abs(y.m - m) < Math.abs(x.m - m) ? y : x));
              n.state = 'bad';
              paintCell(cells, n, notes);
              msg('Das war ' + nameOf(m, p.key < 0) + '. ' + wanted(n, m), 'bad');
              return 'bad';
            };
          }));
          handler = null;
          ear.use(null);
          clearTimeout(lateHint.t);
          stage.hint(null);
          notes.forEach(n => { n.state = ''; });
          if (result === 'demo') { controls(button('Stopp', '', () => practise(p, li, done))); msg('So klingt die Zeile.'); speakerOn(); await a.wait(50); await playLine(a, p, line, state.tempo, hand); if (!free) { if (sound.ios) await a.wait(400); try { await openEar(a); } catch (e) { if (e === CANCEL) throw e; return micProblem(e); } } continue; }
          if (result === 'prev') { li = Math.max(-1, li - 2); break; }
          if (result === 'skip') break;
          const count = notes.filter(n => hasKey(n.m)).length, ok = count - vague;
          if (ok + bad === 0) { msg('Weiter ohne Wertung.'); await a.wait(700); break; } // alles übersprungen
          const acc = Math.round((100 * count) / (count + bad));
          if (acc >= 80) {
            done[li] = { ok, bad, vague };
            msg((bad ? 'Zeile geschafft, ' + bad + ' Fehler.' : vague ? 'Zeile geschafft.' : 'Zeile fehlerfrei.') + (vague ? ' Sicher gehört: ' + ok + ' von ' + count + ' Tönen.' : '') + (loose > grips.length / 3 ? ' Nächstes Ziel: die Töne genau gleichzeitig.' : ''), 'ok');
            await a.wait(loose > grips.length / 3 ? 2000 : 1100);
            break;
          }
          msg(bad + ' Fehler bei ' + count + ' Tönen. Die Zeile sitzt noch nicht.', 'bad');
          const v = await choose(a, [['Zeile nochmal', 'again', 'main'], ['Trotzdem weiter', 'on', '']]);
          if (v === 'on') { done[li] = { ok, bad, vague }; break; }
        }
      }
      stage.bars(null);
      const res = p.lines.map((l, i) => done[i]);
      let next = null;
      if (res.every(Boolean)) {
        const ok = res.reduce((s, r) => s + r.ok, 0), bad = res.reduce((s, r) => s + r.bad, 0), vague = res.reduce((s, r) => s + r.vague, 0);
        const acc = Math.round((100 * ok) / (ok + bad || 1));
        if (vague > (ok + vague) * 0.4) msg('Einmal durch. Sicher gehört habe ich nur ' + ok + ' von ' + (ok + vague) + ' Tönen, deshalb gibt es keine Auswertung.');
        else {
        if (acc >= 90 && p.two && hand !== 'B') next = hand === 'R' ? 'L' : 'B';
        msg('Einmal durch: ' + acc + ' % richtig. ' + (next === 'L' ? 'Jetzt die linke Hand.' : next === 'B' ? 'Jetzt beide Hände zusammen.' : acc >= 90 ? 'Bereit zum Vorspielen.' : 'Üb die schweren Zeilen noch einmal.'), acc >= 90 ? 'ok' : '');
        }
      } else msg('Ende des Stücks. Ohne alle Zeilen gibt es keine Auswertung.');
      controls(next ? button(HAND[next] + ' üben', 'main', () => { state.hands[p.id] = next; save(); practise(p, 0); }) : null,
        button('Vorspielen', next ? '' : 'main', () => perform(p)), button('Nochmal üben', '', () => practise(p, 0)));
    });
  }

  /* Vorspielen: im Takt, mit Wertung. Falsche und überzählige Töne kosten Punkte. */
  function perform(p) {
    const hand = handOf(p);
    activity('perform', () => piece(p), async a => {
      title(p.title);
      fitPiece(p, hand);
      const checked = state.mode !== 'show', mic = state.mode === 'mic';
      unrated = !checked;
      if (mic) {
        try { await openEar(a); } catch (e) { if (e === CANCEL) throw e; return micProblem(e); }
      }
      let deaf = false;
      const beat = 60000 / (p.bpm * state.tempo);
      const all = [];
      p.lines.forEach((l, li) => tones(l, hand).forEach(n => all.push(Object.assign({}, n, { li, at: l.start + n.at, state: '' }))));
      let li = 0, cells = showStaff(p, p.lines[0], hand);
      await a.wait(30);
      // Vorzähler: ein Takt (beim 2er zwei), mit Auftakt zusätzlich der angefangene Takt (bei langen Takten nur dieser)
      // Mit Mikrofon spielt die Band nicht mit: Sie würde als falscher Ton gehört
      const mix = !mic ? backing(p, hand) : null;
      const lead = (p.meter === 2 ? 4 : p.pickup && p.meter > 6 ? 0 : p.meter) + (p.pickup ? p.meter - p.pickup : 0);
      const t0 = performance.now() + 900 + lead * beat;
      const now = () => (performance.now() - t0) / beat;
      if (mix) cleanups.push(sound.track(mix, t0, 0.55));
      stage.bars(() => { const b = now(); return all.filter(n => n.at - b < 14 && n.at + n.d - b > 0).map(n => bar(n, n.at, b, n.state)); });
      let hits = 0, perfect = 0, stray = 0, combo = 0, maxCombo = 0, points = 0;
      const paint = () => { $('score').textContent = checked ? points + ' P' + (combo > 2 ? '  ' + combo + '×' : '') : ''; };
      // Bei schnellen Noten wird das Zeitfenster enger, sonst zählte auch ein Ton zu früh oder zu spät
      const okWin = Math.min(260, beat * 0.45, Math.max(110, p.span[hand].short * beat));
      handler = (m, src, at) => {
        const t = at - t0;
        if (t < -okWin) return '';
        // Bei Tonwiederholungen zählt der früheste offene Ton, sonst kostet leichtes Nachhinken gleich zwei
        const best = all.find(n => !n.state && n.m === m && Math.abs(t - n.at * beat) <= okWin);
        const dist = best ? Math.abs(t - best.at * beat) : 0;
        if (!best) {
          stray++; combo = 0;
          msg('Daneben: ' + nameOf(m, p.key < 0), 'bad');
          paint();
          return 'bad';
        }
        best.state = 'ok';
        if (best.li === li) paintCell(cells, best, all);
        hits++; combo++; maxCombo = Math.max(maxCombo, combo);
        const top = dist < 90;
        if (top) perfect++;
        points += (top ? 100 : 60) + Math.min(50, combo * 2);
        msg(top ? 'Perfekt' : t < best.at * beat ? 'Etwas früh' : 'Etwas spät', top ? 'ok' : '');
        paint();
        return 'ok';
      };
      /* Mit Mikrofon zählt jeder Griff einmal: richtig, falsch, verpasst oder nicht sicher gehört. Nur die ersten drei gehen in die Wertung ein. */
      let grips = [];
      if (mic) {
        handler = null;
        all.filter(n => !hasKey(n.m)).forEach(n => { n.state = 'skip'; });
        grips = steps(all.filter(n => hasKey(n.m))).map(g => ({ t: t0 + g.at * beat, at: g.at, list: g.list, keys: [...new Set(g.list.map(n => n.m))], done: '', vague: false, wrong: false }));
        if (grips.length) ear.takt(grips, okWin, {
          verdict(i, what, r, t) {
            const g = grips[i];
            if (g.done) { if (what === 'falsch') { stray++; combo = 0; paint(); } return; }
            if (what === 'unsicher') { g.vague = true; return; }
            if (what === 'falsch') {
              if (g.wrong) stray++;
              g.wrong = true; combo = 0;
              if (r.guess !== null) stage.press(r.guess, 'bad');
              msg(r.guess !== null ? 'Daneben: ' + nameOf(r.guess, p.key < 0) : 'Da war eine andere Taste dabei', 'bad');
              return paint();
            }
            if (g.wrong) stray++; // erst daneben, dann richtig
            const off = t - g.t, top = Math.abs(off) < 110;
            settle(g, 'ok');
            hits++; combo++; maxCombo = Math.max(maxCombo, combo);
            if (top) perfect++;
            points += (top ? 100 : 60) + Math.min(50, combo * 2);
            g.keys.forEach(m => stage.press(m, 'ok'));
            msg(top ? 'Perfekt' : off < 0 ? 'Etwas früh' : 'Etwas spät', top ? 'ok' : '');
            paint();
          },
          stray(m) { stray++; combo = 0; stage.press(m, 'bad'); msg('Daneben: ' + nameOf(m, p.key < 0), 'bad'); paint(); }
        });
      }
      const settle = (g, what) => { g.done = what; g.list.forEach(n => { n.state = what; if (n.li === li) paintCell(cells, n, all); }); };
      controls(button('Abbrechen', '', () => piece(p)));
      paint();
      let idx = -1, counting = true, pulse = Math.round(-lead - p.pickup) - 1; // pulse zählt ab dem ersten vollen Takt
      while (now() < p.len + 0.5 || (mic && grips.some(g => !g.done))) {
        const b = now();
        const q = Math.floor(b - p.pickup + 1e-6);
        if (q > pulse && b >= -lead) {
          pulse = q;
          const inBar = ((q % p.meter) + p.meter) % p.meter + 1, before = q + p.pickup < -1e-6;
          if (before) msg(String(inBar));
          else if (counting) { counting = false; msg(''); }
          // Während das Mikrofon hört, tickt es nur im Vorzähler
          if (before || (!mic && !(p.chords && state.band))) sound.click(inBar === 1);
          $('beat').classList.toggle('odd');
        }
        const turn = x => { li = x.li; cells = showStaff(p, p.lines[li], hand); all.forEach(q => { if (q.li === li && q.state) paintCell(cells, q, all); }); };
        const next = all[idx + 1];
        if (next && next.li !== li && next.at - b <= 1) turn(next); // einen Schlag früher umblättern
        while (idx + 1 < all.length && all[idx + 1].at <= b + 0.08) {
          const n = all[++idx], together = [n];
          while (idx + 1 < all.length && Math.abs(all[idx + 1].at - n.at) < 1e-3) together.push(all[++idx]);
          if (n.li !== li) turn(n);
          markNow(cells, together);
        }
        if (mic && !ear.isOn()) deaf = true;
        // Das Urteil kommt bis zu einer halben Sekunde nach dem Anschlag
        grips.forEach((g, i) => {
          if (g.done || (b - g.at) * beat < okWin + 550) return;
          // Sehr schnelle Töne verschmelzen für das Gehör zu einem Anschlag
          const close = [grips[i - 1], grips[i + 1]].some(x => x && (x.done === 'ok' || x.vague) && Math.abs(x.t - g.t) < 170);
          settle(g, g.wrong ? 'bad' : g.vague || close ? 'unk' : 'bad');
          if (g.done === 'bad') { combo = 0; paint(); }
        });
        if (!mic) all.forEach(n => {
          if (!n.state && (b - n.at) * beat > okWin + 30) {
            n.state = 'bad';
            if (checked) { combo = 0; if (n.li === li) paintCell(cells, n, all); paint(); }
          }
        });
        await a.wait(16);
      }
      handler = null;
      ear.use(null);
      stage.bars(null);
      if (!checked) {
        msg('Durchgelaufen. Ohne Mikrofon kann die App dein Klavier nicht prüfen, deshalb gibt es keine Wertung.');
        controls(button('Nochmal', 'main', () => perform(p)), button('Mikrofon einrichten', '', () => setup()));
        return;
      }
      if (deaf) {
        msg('Das Mikrofon war zwischendurch aus. Deshalb gibt es keine Wertung.', 'bad');
        controls(button('Nochmal', 'main', () => perform(p)), button('Übersicht', '', home));
        return;
      }
      const vague = grips.filter(g => g.done === 'unk').length, rated = (mic ? grips.length : all.length) - vague;
      if (mic && vague > grips.length * 0.4) {
        msg('Nur ' + rated + ' von ' + grips.length + ' Griffen habe ich sicher gehört. Das reicht nicht für eine ehrliche Wertung.');
        controls(button('Nochmal', 'main', () => perform(p)), button('Üben', '', () => practise(p, 0)), button('Übersicht', '', home));
        return;
      }
      const acc = Math.round((100 * hits) / (rated + stray));
      const stars = acc >= 93 ? 3 : acc >= 80 ? 2 : acc >= 60 ? 1 : 0;
      const id = scoreId(p, hand), old = state.best[id];
      const record = stars > 0 && (!old || acc > old.acc);
      if (record) { state.best[id] = { stars, acc }; save(); }
      $('staff').hidden = true;
      msg(stars === 3 ? 'Konzertreif.' : stars === 2 ? 'Stark gespielt.' : stars === 1 ? 'Geschafft. Da geht noch mehr.' : 'Noch nicht. Ab 60 % gibt es den ersten Stern.', stars ? 'ok' : 'bad');
      const c = sheet('result');
      stage.covered = false;
      if (p.hands.length > 1) c.appendChild(el('p', '', HAND[hand]));
      c.appendChild(el('div', 'bigstars', starText(stars)));
      c.appendChild(el('div', 'bigacc', acc + ' %'));
      const dl = el('dl');
      [['Getroffen', hits + ' von ' + rated], ...(vague ? [['Nicht sicher gehört', vague]] : []), ['Davon perfekt', perfect], ['Falsche Töne', stray], ['Längste Serie', maxCombo], ['Punkte', points], ['Tempo', Math.round(state.tempo * 100) + ' %']]
        .forEach(([k, v]) => { const d = el('div'); d.appendChild(el('dt', '', k)); d.appendChild(el('dd', '', String(v))); dl.appendChild(d); });
      c.appendChild(dl);
      if (record && old) c.appendChild(el('p', '', 'Neuer Rekord. Vorher ' + old.acc + ' %.'));
      if (stars === 3 && state.tempo < 1) c.appendChild(el('p', '', 'Trau dich an ein höheres Tempo.'));
      controls(button('Nochmal', 'main', () => perform(p)), button('Üben', '', () => practise(p, 0)), button('Übersicht', '', home));
    });
  }

  /* ================= Training ================= */
  const POOL = { find: [60, 62, 64, 65, 67, 69, 71], read1: [60, 62, 64, 65, 67], read2: [60, 62, 64, 65, 67, 69, 71, 72], bass1: [48, 50, 52, 53, 55], bass2: [48, 50, 52, 53, 55, 57, 59, 60, 62, 64, 65, 67, 69, 71, 72] };
  function quiz(id) {
    activity('quiz', home, async a => {
      const names = { find: 'Tasten finden', read1: 'Noten lesen', read2: 'Noten lesen', bass1: 'Bassschlüssel', bass2: 'Beide Schlüssel' }, bass = id.startsWith('bass');
      title(names[id]);
      fit(id === 'bass1' ? 60 : 72, bass ? 48 : 60, bass);
      if (state.mode === 'show') msg('Tipp die Antworten auf dem Bildschirm. Dein Klavier hört die App in dieser Spielart nicht.');
      else msg(id === 'find' ? 'Zwölf Namen. Triff die Taste beim ersten Versuch.' : bass ? 'Zwölf Noten. Tipp: Die zwei Punkte des Bassschlüssels sitzen um die Linie des F.' : 'Zwölf Noten. Tipp: Das C sitzt auf der Hilfslinie unter dem Notensystem.');
      // Namen auf den Tasten wären die Lösung
      stage.names(false);
      cleanups.push(() => stage.names(state.names));
      await choose(a, [['Start', 1, 'main']]);
      controls();
      try { await openEar(a); } catch (e) { if (e === CANCEL) throw e; return micProblem(e); }
      const N = 12;
      let first = 0, prev = 0;
      const t0 = performance.now();
      for (let q = 0; q < N; q++) {
        let m;
        do m = POOL[id][Math.floor(Math.random() * POOL[id].length)]; while (m === prev);
        prev = m;
        $('score').textContent = (q + 1) + ' / ' + N;
        let cells = null;
        if (id === 'find') msg('Spiel ' + nameOf(m), 'huge');
        else { $('staff').hidden = false; cells = drawStaff($('staff'), { notes: [{ m, d: 1, at: 0 }], len: 1 }, { hand: m < 60 ? 'L' : 'R' }); msg('Welche Taste ist das?'); }
        let bad = 0;
        await a.guard(new Promise(res => {
          handler = got => {
            // C bleibt C: beim Namen zählt jede Oktave, beim Notenlesen die genaue
            if (got === m || (id === 'find' && got % 12 === m % 12)) { handler = null; res(); return 'ok'; }
            bad++;
            msg('Das war ' + nameOf(got) + '. ' + (bad > 1 ? 'Gesucht ist die markierte Taste, ' + nameOf(m) + '.' : id === 'find' ? 'Gesucht: ' + nameOf(m) : 'Schau genau auf die Linie.'), 'bad');
            if (bad > 1) stage.hint([{ m, h: m < 60 ? 'L' : 'R' }]);
            return 'bad';
          };
          // Beim Notenlesen steht die Taste fest, damit hört das Gehör am sichersten. Beim Namen zählt jede Oktave
          if (state.mode === 'mic' && id !== 'find') hearOne(m);
        }));
        ear.use(null);
        stage.hint(null);
        if (!bad) first++;
        if (cells) (cells.R[0] || cells.L[0]).classList.add(bad ? 'bad' : 'ok');
        msg(nameOf(m) + (bad ? '' : ': richtig'), bad ? '' : 'ok');
        await a.wait(650);
      }
      const acc = Math.round((100 * first) / N), sec = Math.round((performance.now() - t0) / 1000);
      const stars = acc >= 93 ? 3 : acc >= 80 ? 2 : acc >= 60 ? 1 : 0;
      if (stars && (!state.best[id] || acc > state.best[id].acc)) { state.best[id] = { stars, acc }; save(); }
      $('staff').hidden = true;
      msg(first + ' von ' + N + ' beim ersten Versuch, ' + sec + ' Sekunden. ' + (stars ? starText(stars) : 'Ab 60 % gibt es einen Stern.'), stars ? 'ok' : '');
      controls(button('Nochmal', 'main', () => quiz(id)), button('Übersicht', '', home));
    });
  }

  const hearOne = m => ear.practice([{ keys: [m], gap: 1 }], {
    next: () => input(m, 'mic'), back() {}, unsure: () => msg(UNSURE),
    wrong: (q, r) => (r.guess !== null ? input(r.guess, 'mic') : msg('Da war eine andere Taste dabei. Spiel nur eine.', 'bad'))
  });

  function echo() {
    activity('echo', home, async a => {
      title('Nach Gehör');
      fit(72);
      msg(state.mode === 'show' ? 'Hör zu und tipp die Töne auf dem Bildschirm nach.' : 'Hör zu und spiel nach. Drei Fehlversuche hast du.');
      await choose(a, [['Start', 1, 'main']]);
      const pool = [60, 62, 64, 65, 67, 69, 71, 72];
      let lives = 3, len = 2;
      const paint = () => { $('score').textContent = '●●●'.slice(0, lives) + '○○○'.slice(lives) + '  ' + len + ' Töne'; };
      while (lives) {
        // kleine Schritte, keine wilden Sprünge; beginnt immer auf C
        const seq = [0];
        while (seq.length < len) {
          const range = len < 5 ? 5 : 8, next = seq[seq.length - 1] + [-2, -1, 1, 2, 3][Math.floor(Math.random() * 5)];
          if (next >= 0 && next < range) seq.push(next);
        }
        const notes = seq.map(i => pool[i]);
        for (;;) {
          paint();
          controls();
          speakerOn();
          msg('Hör zu. Der erste Ton ist C.');
          await a.wait(600);
          for (const m of notes) { sound.note(m, { len: 0.6 }); await a.wait(560); }
          if (sound.ios && usesMic()) await a.wait(400);
          try { await openEar(a); } catch (e) { if (e === CANCEL) throw e; return micProblem(e); }
          msg('Jetzt du.');
          const got = await a.guard(new Promise(res => {
            let k = 0;
            controls(button('Nochmal hören', '', () => res('again')));
            handler = m => {
              if (m !== notes[k]) { handler = null; res({ m, k }); return 'bad'; }
              if (++k === notes.length) { handler = null; res('ok'); }
              else msg(k + ' von ' + notes.length);
              return 'ok';
            };
            if (state.mode === 'mic') ear.practice(notes.map(m => ({ keys: [m], gap: 0.5 })), {
              next(q, how) { if (how === 'verpasst') res({ lost: q }); else if (handler) input(notes[q], 'mic'); },
              wrong(q, r) { if (!handler) return; if (r.guess !== null) input(r.guess, 'mic'); else res({ m: null, k: q }); },
              back() {}, unsure: () => msg(UNSURE)
            });
          }));
          handler = null;
          ear.use(null);
          if (got === 'again') continue;
          if (got.lost !== undefined) { msg('Ton ' + (got.lost + 1) + ' habe ich nicht gehört. Das kostet nichts, noch einmal.'); await a.wait(1800); continue; }
          if (got === 'ok') {
            if (len > state.echo) { state.echo = len; save(); }
            msg('Richtig. ' + len + ' Töne nach Gehör.', 'ok');
            len++;
            await a.wait(1300);
            break;
          }
          lives--;
          paint();
          msg('Ton ' + (got.k + 1) + ' war falsch: ' + (got.m === null ? '' : 'du ' + nameOf(got.m) + ', ') + 'gesucht ' + nameOf(notes[got.k]) + '.', 'bad');
          await a.wait(2600);
          if (!lives) break;
        }
      }
      msg('Schluss. Dein Rekord: ' + (state.echo || 0) + ' Töne.');
      controls(button('Nochmal', 'main', echo), button('Übersicht', '', home));
    });
  }

  function studio() {
    activity('studio', home, async a => {
      title('Studio');
      fit(72);
      stage.glide = true;
      msg('Spiel, was du willst.');
      try { await openEar(a); } catch (e) { if (e === CANCEL) throw e; return micProblem(e); }
      let rec = 0, tape = [], playing = false;
      const paint = () => controls(
        playing ? null : button(rec ? 'Aufnahme beenden' : 'Aufnehmen', rec ? 'rec on' : 'rec', () => {
          if (rec) { rec = 0; msg(tape.length ? tape.length + ' Töne aufgenommen.' : 'Noch nichts aufgenommen.'); }
          else { rec = performance.now(); tape = []; msg('Aufnahme läuft.'); }
          paint();
        }),
        !playing && !rec && tape.length ? button('Abspielen', 'main', async () => {
          playing = true; paint();
          try {
            speakerOn();
            const t0 = performance.now();
            for (const n of tape) { await a.wait(n.t - (performance.now() - t0)); sound.note(n.m); stage.press(n.m); }
            await a.wait(500);
          } catch (e) { if (e === CANCEL) return; throw e; }
          playing = false; paint();
          listenOn().catch(micProblem);
        }) : null
      );
      handler = (m, src, at) => {
        if (rec && tape.length < 500) { if (!tape.length) rec = at; tape.push({ m, t: at - rec }); }
        return '';
      };
      paint();
    });
  }

  /* ================= Einrichtung ================= */
  function setup(warn) {
    leave();
    current = 'setup';
    goBack = state.mode ? home : start;
    title('Spielart');
    msg('Womit spielst du?');
    const c = sheet('list');
    if (warn) c.appendChild(el('p', 'warn', warn));
    else if (relearn && !state.kbd) c.appendChild(el('p', 'fine', 'Das Mikrofon hört jetzt viel besser: Statt jede Taste einzulernen, spielst du nur zwei, drei Töne. Auch Akkorde und beide Hände werden geprüft.'));
    const opt = (name, text, fn) => {
      const b = el('button', 'row');
      b.type = 'button';
      const t = el('span', 'rt');
      t.appendChild(el('b', '', name));
      t.appendChild(el('small', '', text));
      b.appendChild(t);
      b.addEventListener('click', () => { sound.unlock(); fn(); });
      return b;
    };
    const g = (name, ...rows) => { const s = el('section'); s.appendChild(el('h2', '', name)); rows.forEach(r => s.appendChild(r)); c.appendChild(s); };
    if (state.kbd && state.mode !== 'mic') g('Schon eingerichtet', opt('Mein Klavier mit Mikrofon', state.kbd.keys.length + ' Tasten', () => { state.mode = 'mic'; save(); goHome(); }));
    g('Eigenes Klavier, die App hört zu',
      opt('61 Tasten oder mehr', 'Meist genügen zwei Töne zum Einrichten. Für alle Stücke', () => calibrate(61)),
      opt('49 Tasten', 'Vier Oktaven', () => calibrate(49)),
      opt('37 Tasten', 'Drei Oktaven', () => calibrate(37)),
      opt('25 Tasten', 'Zwei Oktaven', () => calibrate(25)),
      opt('13 Tasten', 'Eine Oktave mit schwarzen Tasten', () => calibrate(13)),
      opt('8 weiße Tasten', 'C bis C, ohne schwarze', () => calibrate(8)));
    g('Ohne Mikrofon',
      opt('Auf dem Bildschirm spielen', 'Jeder Ton wird geprüft', () => pick('screen')),
      opt('Eigenes Klavier, App zeigt nur die Noten', 'Keine Prüfung, keine Sterne', () => pick('show')));
  }
  function pick(mode) {
    state.mode = mode;
    state.pending = null;
    save();
    ear.stop();
    sound.session(false);
    home();
  }
  function micProblem(e) {
    // Nach dem Erlauben lehnt der Browser den ersten Versuch noch ab und lädt die Seite neu. Dann geht es hier weiter.
    if (!e || e.name !== 'NotAllowedError') state.pending = null;
    save();
    sound.session(false);
    setup(e && e.name === 'NotFoundError' ? 'Kein Mikrofon gefunden.'
      : e && e.name !== 'NotAllowedError' ? 'Das Mikrofon lässt sich gerade nicht öffnen (' + (e.name || 'Fehler') + '). Schließ andere Apps, die es benutzen, und versuch es noch einmal.'
      : 'Das Mikrofon ist hier gesperrt. In der Claude-App geht es nicht: Öffne den Link in Safari oder Chrome und erlaube dort das Mikrofon.');
  }
  /* Mikrofon öffnen und so lange sagen, worauf gewartet wird */
  async function openEar(a) {
    if (!usesMic() || ear.isOn()) return a.guard(listenOn());
    msg('Mikrofon öffnet sich …');
    const slow = setTimeout(() => { if (a.alive()) { msg('Der Browser wartet auf deine Erlaubnis für das Mikrofon. Keine Frage zu sehen? Dann geh zurück und versuch es noch einmal.'); } }, 6000);
    try { await a.guard(listenOn()); } finally { clearTimeout(slow); }
  }
  async function openMic(why, keys) {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error('kein Mikrofon');
    // Nach der Freigabe lädt die Seite neu: merken, wo wir waren
    state.pending = why;
    state.pendingAt = Date.now();
    state.pendingKeys = keys;
    save();
    sound.session(true);
    await ear.start();
    micRest = false;
    state.pending = null;
    save();
    // inzwischen anders entschieden: Mikrofon wieder schließen
    if (state.mode !== 'mic' && current !== 'calibrate') { ear.stop(); sound.session(false); }
  }

  /* Einrichten: Zwei bis vier Töne verraten Stimmung und Lage des Klaviers (ear.learn). */
  function calibrate(count) {
    activity('calibrate', () => setup(), async a => {
      title('Klavier einrichten');
      const keys = [], low = count > 37 ? 36 : count > 25 ? 48 : LO;
      if (count === 8) keys.push(60, 62, 64, 65, 67, 69, 71, 72);
      else for (let m = low; m < low + count; m++) keys.push(m);
      const test = count > 25 ? [60, 67, 48, 72] : [60, 67, 64, 72];
      fit(keys[keys.length - 1], keys[0], count > 25);
      msg('Erlaube das Mikrofon, wenn der Browser fragt.');
      const slow = setTimeout(() => { if (a.alive()) controls(button('Nochmal fragen', 'main', () => calibrate(count))); }, 9000);
      cleanups.push(() => clearTimeout(slow));
      try { await a.guard(openMic('calibrate', count)); }
      catch (e) { if (e === CANCEL) throw e; return micProblem(e); }
      finally { clearTimeout(slow); }
      cleanups.push(() => ear.tuning(state.kbd), () => { if (state.mode !== 'mic') { ear.stop(); sound.session(false); } });
      ear.tuning(null);
      msg('Stell am Keyboard einen Klavierklang ein und leg das Gerät nah ans Klavier. Zwei Töne genügen meistens.');
      const later = () => msg(ear.report());
      const how = await choose(a, [['Bereit', 'test', 'main'], ['Ohne Test weiter', 'skip', '']]);
      let t = { transpose: 0, cents: 0 };
      while (how === 'test' && sound.isBusy()) await a.wait(50); // der Startakkord klingt noch
      if (how === 'test') t = await a.guard(new Promise(res => {
        let i = 0, help = 0;
        const more = tech => controls(button('Von vorn', '', () => calibrate(count)), button('Ohne Test weiter', '', () => res({ transpose: 0, cents: 0 })), tech ? button('Technische Angaben', '', later) : null);
        const name = m => nameOf(m) + (m === 60 && count > 25 ? ', das mittlere C' : m === 48 ? ', eine Oktave tiefer' : m === 72 ? ', das hohe' : '');
        // Hilfe erst nach längerer Stille, Geräusche im Raum kommentiert die App nicht
        const wait = () => { clearTimeout(help); help = setTimeout(() => {
          const st = ear.status();
          msg(st === 'tippen' ? 'Der Browser hat das Mikrofon angehalten. Tipp einmal auf den Bildschirm.' : st === 'hört' ? 'Noch kein klarer Klavierton. Spiel ' + nameOf(test[i]) + ' einzeln und halte die Taste. Hilft das nicht: lauter stellen und das Gerät näher legen.' : 'Vom Mikrofon kommt nichts an. Lade die Seite neu und erlaube es noch einmal.', 'bad');
          more(true);
        }, 12000); };
        const next = () => { stage.hint([{ m: test[i] }]); $('score').textContent = 'Ton ' + (i + 1); msg('Spiel ' + name(test[i]) + ', und halte die Taste kurz.'); wait(); };
        cleanups.push(() => clearTimeout(help));
        more();
        msg('Kurz still sein: Ich höre mir den Raum an …');
        ear.learn(test, ev => {
          if (ev.type === 'raum') return next();
          if (ev.type === 'ok' || ev.type === 'fertig') stage.press(test[ev.i - (ev.type === 'fertig' ? 1 : 0)], 'ok');
          if (ev.type === 'fertig') { clearTimeout(help); ear.use(null); return res(ev.tuning); }
          if (ev.type === 'ok') { i = ev.i + 1; msg('Gut, ' + nameOf(test[ev.i]) + ' ist klar.', 'ok'); clearTimeout(help); help = setTimeout(next, 700); return; }
          if (ev.type === 'andere') { wait(); return msg('Das klang wie ' + nameOf(ev.heard) + '. Spiel ' + name(test[i]) + '.'); }
          if (ev.type === 'unklar') { wait(); more(true); return msg('Ich höre Töne, aber keinen klaren Klavierton. Stell am Keyboard „Piano“ ein, ohne Effekte und Begleitung.', 'bad'); }
          // 'neu' oder 'fehler': Die Töne passten nicht zusammen
          i = 0;
          next();
          msg(ev.reason === 'klang' ? 'Diesen Klang kann ich nicht sicher prüfen. Stell am Keyboard einen Klavierklang ein, zum Beispiel „Grand Piano“, und spiel ' + name(test[0]) + '.' : 'Das passte nicht zusammen. Noch einmal von vorn: Spiel ' + name(test[0]) + '.', 'bad');
          if (ev.reason) more(true);
        });
      }));
      stage.hint(null);
      $('score').textContent = '';
      state.kbd = { keys, lo: keys[0], hi: keys[keys.length - 1], transpose: t.transpose, cents: t.cents };
      state.mode = 'mic';
      save();
      msg('Dein Klavier ist eingerichtet.' + (t.transpose ? ' Es klingt ' + (Math.abs(t.transpose) === 12 ? 'eine Oktave' : Math.abs(t.transpose) + ' Halbtöne') + (t.transpose > 0 ? ' höher' : ' tiefer') + ' als üblich, das rechne ich um.' : ''), 'ok');
      controls(button('Zu den Stücken', 'main', home));
    });
  }

  /* ================= Eigene Songs ================= */
  const CODE = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
  const LENGTHS = [[0.5, '½'], [1, '1'], [1.5, '1½'], [2, '2'], [3, '3'], [4, '4']];
  const tokenLen = t => Number(t.split(':')[1]);
  /* Gespeichert wird eine flache Tonfolge. Eine Zeile umfasst zwei Takte. */
  function ownPiece(o) {
    const lines = [];
    let line = [], at = 0;
    o.tokens.forEach(t => {
      line.push(t);
      at += tokenLen(t);
      if (at % (o.meter * 2) === 0 && line.some(x => x[0] !== 'R')) { lines.push(line); line = []; }
    });
    if (line.some(x => x[0] !== 'R') || !lines.length) lines.push(line); else lines[lines.length - 1].push(...line);
    return complete({ id: o.id, own: o, kind: 'song', cat: 'eigene', level: 0, title: o.title, by: 'Eigener Song', bpm: o.bpm, meter: o.meter, lines: lines.map(l => l.join(' ')) });
  }
  function songForm(old) {
    leave();
    current = 'form';
    goBack = home;
    title(old ? 'Song bearbeiten' : 'Neuer Song');
    msg('');
    const o = old ? Object.assign({}, old) : { id: 'own' + Date.now(), title: '', bpm: 100, meter: 4, tokens: [] };
    const s = el('section');
    const field = (text, input) => { const l = el('label', 'field'); l.appendChild(el('span', '', text)); l.appendChild(input); s.appendChild(l); return input; };
    const name = field('Wie heißt der Song?', el('input'));
    name.type = 'text'; name.maxLength = 34; name.value = o.title; name.placeholder = 'Titel';
    const speed = field('Tempo: ' + o.bpm + ' Schläge pro Minute', el('input'));
    speed.type = 'range'; speed.min = 50; speed.max = 160; speed.step = 2; speed.value = o.bpm;
    speed.addEventListener('input', () => { o.bpm = Number(speed.value); speed.previousSibling.textContent = 'Tempo: ' + o.bpm + ' Schläge pro Minute'; });
    if (!o.tokens.length) {
      const meter = button('Takt: ' + o.meter + '/4', '', b => { o.meter = o.meter === 4 ? 3 : 4; b.textContent = 'Takt: ' + o.meter + '/4'; });
      s.appendChild(meter);
    }
    s.appendChild(button(o.tokens.length ? 'Weiter zu den Noten' : 'Noten eingeben', 'main', () => { o.title = name.value.trim() || 'Mein Song'; composer(o); }));
    s.appendChild(el('p', 'fine', 'Tipp: Einfache Noten zu vielen Popsongs stehen in Songbüchern. Tipp nur die Melodie ein, Ton für Ton. Der Song bleibt in diesem Browser.'));
    if (old) {
      let sure = false;
      s.appendChild(button('Song löschen', '', b => {
        if (!sure) { sure = true; b.textContent = 'Wirklich löschen? Nochmal tippen'; return; }
        state.own = state.own.filter(x => x.id !== old.id);
        delete state.best[old.id];
        save(); home();
      }));
    }
    sheet('list').appendChild(s);
  }
  function composer(o) {
    activity('composer', () => songForm(state.own.find(x => x.id === o.id)), async () => {
      title(o.title);
      fit(84);
      const tokens = o.tokens.slice();
      let len = 1;
      const total = () => tokens.reduce((s, t) => s + tokenLen(t), 0);
      const paint = text => {
        if (tokens.length) {
          const p = ownPiece({ id: o.id, title: o.title, bpm: o.bpm, meter: o.meter, tokens });
          const l = p.lines[p.lines.length - 1], cells = showStaff(p, l);
          markNow(cells, [{ h: 'R', i: cells.R.length - 1 }]);
        } else $('staff').hidden = true;
        const bar = total() % o.meter;
        $('score').textContent = 'Takt ' + (Math.floor(total() / o.meter) + 1);
        msg(text || (tokens.length ? (bar ? 'Noch ' + String(o.meter - bar).replace('.5', '½').replace(/^0/, '') + (o.meter - bar <= 1 ? ' Schlag' : ' Schläge') + ' in diesem Takt.' : 'Neuer Takt.') : 'Wähl die Länge und spiel den ersten Ton.'));
        controls(
          ...LENGTHS.filter(([v]) => v <= o.meter).map(([v, t]) => { const b = button(t, 'seg len' + (v === len ? ' on' : ''), () => { len = v; paint(); }); b.setAttribute('aria-label', 'Länge ' + t + ' Schläge'); b.setAttribute('aria-pressed', String(v === len)); return b; }),
          button('Pause', '', () => put('R')),
          tokens.length ? button('Zurück', '', () => { tokens.pop(); paint(); }) : null,
          tokens.some(t => t[0] !== 'R') ? button('Fertig', 'main', () => {
            const done = { id: o.id, title: o.title, bpm: o.bpm, meter: o.meter, tokens };
            const i = state.own.findIndex(x => x.id === o.id);
            if (i < 0) state.own.push(done); else { state.own[i] = done; delete state.best[o.id]; }
            save();
            piece(ownPiece(done));
          }) : null
        );
      };
      const put = code => {
        if (tokens.length >= 400) return msg('Mehr als 400 Töne passen nicht in einen Song.', 'bad');
        const room = o.meter - (total() % o.meter), fit = LENGTHS.map(x => x[0]).filter(v => v <= Math.min(len, room)).pop();
        tokens.push(code + ':' + fit);
        paint(fit < len ? 'Auf den Rest des Taktes gekürzt.' : '');
      };
      handler = m => { put(CODE[m % 12] + (Math.floor(m / 12) - 1)); return 'ok'; };
      paint();
    });
  }

  function settings() {
    leave();
    current = 'settings';
    goBack = () => goHome();
    title('Einstellungen');
    msg('');
    const c = sheet('list');
    const s = el('section');
    const mode = { mic: 'Eigenes Klavier mit Mikrofon', screen: 'Bildschirm', show: 'Eigenes Klavier ohne Prüfung' }[state.mode] || 'noch offen';
    s.appendChild(el('h2', '', 'Spielart'));
    s.appendChild(el('p', '', mode));
    s.appendChild(button('Spielart ändern oder Klavier neu einrichten', '', () => setup()));
    s.appendChild(el('h2', '', 'Anzeige und Ton'));
    s.appendChild(button('Notennamen: ' + (state.names ? 'an' : 'aus'), '', b => {
      state.names = !state.names; save(); stage.names(state.names);
      b.textContent = 'Notennamen: ' + (state.names ? 'an' : 'aus');
    }));
    s.appendChild(button('Hörprobe: Ton testen', '', () => soundCheck(settings)));
    if (state.mode === 'mic') s.appendChild(button('Mikrofon: technische Angaben', '', b => { b.textContent = ear.report(); }));
    s.appendChild(el('h2', '', 'So übst du am besten'));
    const ul = el('ul');
    ['Erst anhören, dann Zeile für Zeile üben, dann vorspielen.', 'Lieber langsam und richtig als schnell und falsch: Beginn mit 50 % Tempo.', 'Schalt die Hilfe aus, sobald eine Zeile sitzt. Dann liest du wirklich Noten.', '15 Minuten am Tag bringen mehr als zwei Stunden am Sonntag.'].forEach(t => ul.appendChild(el('li', '', t)));
    s.appendChild(ul);
    s.appendChild(el('h2', '', 'Daten'));
    let sure = false;
    s.appendChild(button('Rekorde löschen', '', b => {
      if (!sure) { sure = true; b.textContent = 'Wirklich löschen? Nochmal tippen'; return; }
      state.best = {}; state.echo = 0; save(); b.textContent = 'Gelöscht';
    }));
    s.appendChild(el('p', 'fine', 'Rekorde und Einstellungen bleiben in diesem Browser. Das Mikrofon nimmt nichts auf und sendet nichts.'));
    s.appendChild(document.createElement('claude-share'));
    c.appendChild(s);
  }

  $('back').addEventListener('click', () => { sound.unlock(); if (goBack) goBack(); else if (current !== 'home') goHome(); });
  $('gear').addEventListener('click', () => { sound.unlock(); settings(); });
  setInterval(() => { $('back').hidden = !goBack; }, 150);
  document.addEventListener('visibilitychange', () => { if (!document.hidden && current !== 'start') sound.context(); });

  start();
})();
