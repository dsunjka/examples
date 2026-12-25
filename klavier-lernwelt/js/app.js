/* Tastenwerk – Ablauf: Übersicht, Stück üben und spielen, Training, Einrichtung.
   Grundregel: Gelobt und gewertet wird nur, was die App wirklich geprüft hat. */
(function () {
  'use strict';
  const { LO, HI, isBlack, nameOf, PIECES, CATS, complete, band, sound, ear, drawStaff } = window.TW;
  const $ = id => document.getElementById(id);
  const el = (tag, cls, text) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  };

  /* ---------- Speicher (nur dieser Browser) ---------- */
  const STORE = 'tastenwerk.v2';
  const state = { mode: null, best: {}, tpl: null, pending: null, names: true, help: true, tempo: 0.75, view: 0, echo: 0, cat: 'alle', small: false, band: true, own: [] };
  try { Object.assign(state, JSON.parse(localStorage.getItem(STORE)) || {}); } catch (e) {}
  const save = () => { try { localStorage.setItem(STORE, JSON.stringify(state)); } catch (e) {} };
  ear.setTemplates(state.tpl && state.tpl.t);
  if (state.out) sound.route(state.out);

  const stage = window.TW.makeStage($('view'));
  stage.names(state.names);

  /* ---------- Sichtbarer Tastenbereich ---------- */
  let need = 72;
  function fit(max) {
    need = max || 72;
    const auto = $('stage').clientWidth > $('stage').clientHeight * 1.25 ? 2 : 1;
    const oct = need > 72 ? 2 : state.view || auto;
    stage.range(LO, oct === 2 ? HI : 72);
    $('oct').textContent = oct === 2 ? '2 Okt.' : '1 Okt.';
    $('oct').disabled = need > 72;
    return oct;
  }
  $('oct').addEventListener('click', () => {
    state.view = $('oct').textContent[0] === '2' ? 1 : 2;
    save();
    fit(need);
  });
  window.addEventListener('resize', () => setTimeout(() => fit(need), 80));

  /* ---------- Abbrechbare Aktivitäten ---------- */
  const CANCEL = { cancel: true };
  let run = 0, handler = null, cleanups = [], current = 'start', goBack = null;

  function leave() {
    run++;
    handler = null;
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
  function showStaff(piece, line) {
    $('staff').hidden = false;
    return drawStaff($('staff'), line, { names: state.names, meter: piece.meter, pickup: piece.pickup, last: line === piece.lines[piece.lines.length - 1] });
  }
  function markCell(cells, i, cls) {
    cells.forEach(c => c.classList.remove('now'));
    const c = cells[i];
    if (!c) return;
    c.classList.add(cls || 'now');
    const s = $('staff'), b = c.getBBox();
    if (s.scrollWidth > s.clientWidth) s.scrollLeft = b.x - s.clientWidth / 2;
  }

  /* ---------- Eingabe: Berührung, Computertastatur, Mikrofon ---------- */
  function input(m, src) {
    const at = performance.now(); // vor der Tonerzeugung, die Rechenzeit ist nicht die Schuld des Kindes
    if (src !== 'mic') sound.note(m, { fromPlayer: true });
    const verdict = handler ? handler(m, src, at) : '';
    stage.press(m, verdict || '');
  }
  stage.onKey = m => { sound.unlock(); input(m, 'touch'); };
  ear.on('note', i => { if (state.tpl && state.mode === 'mic' && current !== 'calibrate') input(state.tpl.midi[i], 'mic'); });
  const KEYS = { KeyA: 60, KeyW: 61, KeyS: 62, KeyE: 63, KeyD: 64, KeyF: 65, KeyT: 66, KeyG: 67, KeyY: 68, KeyH: 69, KeyU: 70, KeyJ: 71, KeyK: 72, KeyO: 73, KeyL: 74, KeyP: 75, Semicolon: 76 };
  window.addEventListener('keydown', e => {
    const m = KEYS[e.code];
    if (!m || e.repeat || e.metaKey || e.ctrlKey || !$('overlay').hidden) return;
    sound.unlock();
    input(m, 'key');
  });

  /* ---------- Anzeige: hört die App zu? ---------- */
  let level = 0;
  ear.on('level', v => { level = v; });
  setInterval(() => {
    const chip = $('chip');
    const playing = !['start', 'home', 'setup', 'settings', 'sound', 'form'].includes(current);
    let cls = '', text = '';
    if (sound.blocked() && current !== 'start') { cls = 'off'; text = 'Tippen für Ton'; }
    else if (playing && state.mode === 'mic') {
      if (!ear.isOn()) { cls = 'off'; text = 'Mikrofon aus: tippen'; }
      else if (sound.isBusy()) { cls = 'wait'; text = 'Warte kurz'; }
      else { cls = 'on'; text = 'Hört zu'; }
    } else if (playing && state.mode === 'show') { cls = 'wait'; text = 'Ohne Prüfung'; }
    chip.hidden = !text;
    chip.className = cls;
    chip.firstElementChild.textContent = text;
    chip.lastElementChild.style.transform = 'scaleX(' + (cls === 'on' ? Math.min(1, level * 9) : 0) + ')';
  }, 100);
  $('chip').addEventListener('click', async () => {
    if (state.mode !== 'mic' || ear.isOn()) { sound.unlock(); return; }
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
      if (!state.out) return soundCheck(enter);
      chord();
      enter();
    }));
  }
  function enter() {
    if (state.pending === 'calibrate') return calibrate(state.pendingKeys || 13);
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
      for (const r of order) {
        sound.route(r);
        sound.unlock();
        chord();
        for (;;) {
          msg(r === first ? 'Hörst du das Klavier? Der Balken zeigt, was die App gerade abspielt.' : 'Zweiter Tonweg. Hörst du es jetzt?');
          const v = await choose(a, [['Ja', 'yes', 'main'], ['Nochmal', 'again', ''], ['Nein, nichts', 'no', '']]);
          if (v === 'yes') { state.out = r; save(); return then(); }
          if (v === 'no') break;
          chord();
        }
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
    if (state.mode === 'mic' && !ear.isOn()) {
      if (!state.tpl) return setup();
      const id = run;
      try { await openMic('resume'); } catch (e) { if (id === run) micProblem(e); return; }
      if (id !== run) return;
    }
    home();
  }

  const canPlay = p => state.mode !== 'mic' || !state.tpl || p.keys.every(k => state.tpl.midi.includes(k));
  const starText = n => '★★★'.slice(0, n) + '☆☆☆'.slice(n);

  let homeScroll = 0; // nach einem Stück wieder an derselben Stelle der Liste
  function home() {
    leave();
    current = 'home';
    goBack = null;
    title('Übersicht');
    msg('Was spielst du heute?');
    const c = sheet('list');
    const row = (name, sub, right, fn, dim) => {
      const b = el('button', 'row' + (dim ? ' dim' : ''));
      b.type = 'button';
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
    const LEVEL = { 1: 'Leicht', 2: 'Mittel', 3: 'Schwer' };
    const pieceRow = p => row(p.title, (LEVEL[p.level] && p.kind === 'song' ? LEVEL[p.level] + ' · ' : '') + p.by + (canPlay(p) ? '' : ' · braucht mehr Tasten als eingelernt'), bestOf(p.id), () => piece(p), !canPlay(p));
    cats.filter(([id]) => state.cat === 'alle' || state.cat === id).forEach(([id, name]) => group(name, songs.filter(p => p.cat === id).map(pieceRow)
      .concat(id === 'eigene' ? [row('Neuer Song', 'Dein Lieblingslied Ton für Ton eingeben', '+', () => songForm())] : [])));
    if (state.cat !== 'alle' && state.cat !== 'training') { $('overlay').scrollTop = homeScroll; return; }
    group('Training', [
      row('Tasten finden', 'Ein Name erscheint, du triffst die Taste', bestOf('find'), () => quiz('find')),
      row('Noten lesen: C bis G', 'Von der Notenzeile auf die Taste', bestOf('read1'), () => quiz('read1')),
      row('Noten lesen: ganze Oktave', 'C bis zum hohen C', bestOf('read2'), () => quiz('read2')),
      row('Nach Gehör', 'Nur hören, dann nachspielen. Jede Runde ein Ton mehr', state.echo ? 'Rekord ' + state.echo : '', echo)
    ].concat(PIECES.filter(p => p.kind === 'drill').map(pieceRow)));
    group('Frei spielen', [row('Studio', 'Spielen, aufnehmen, anhören', '', studio)]);
    $('overlay').scrollTop = homeScroll;
  }

  /* ================= Stück ================= */
  function piece(p) {
    activity('piece', home, async a => {
      title(p.title);
      fit(p.max);
      showStaff(p, p.lines[0]);
      p.keys.forEach((m, i) => { const t = setTimeout(() => sound.prepare(m), 60 * i); cleanups.push(() => clearTimeout(t)); });
      msg(canPlay(p) ? p.by : 'Dieses Stück braucht Tasten, die nicht eingelernt sind. Fehlende Töne kannst du auf dem Bildschirm tippen.');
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
      const paintBand = () => { group.textContent = state.band ? 'Band an' : 'Band aus'; group.setAttribute('aria-pressed', String(state.band)); };
      paintBand();
      paint();
      controls(
        button('Anhören', '', () => listen(p)),
        button('Üben', state.best[p.id] ? '' : 'main', () => practise(p, 0)),
        button('Vorspielen', state.best[p.id] ? 'main' : '', () => perform(p)),
        tempo, help, p.chords ? group : null,
        p.own ? button('Bearbeiten', 'seg', () => songForm(p.own)) : null
      );
    });
  }

  const sounding = l => l.notes.map((n, i) => Object.assign({ i }, n)).filter(n => n.m !== null);

  /* begin: gemeinsamer Startzeitpunkt des ganzen Stücks. Ohne ihn spielt die Zeile für sich. */
  async function playLine(a, p, line, speed, begin) {
    const beat = 60000 / (p.bpm * speed), whole = begin !== undefined;
    const cells = showStaff(p, line);
    const t0 = whole ? begin + line.start * beat : performance.now() + 350;
    const lines = whole ? p.lines : [line], from = whole ? 0 : line.start;
    const ahead = lines.flatMap(l => l.notes.filter(n => n.m !== null).map(n => ({ m: n.m, d: n.d, at: l.start - from + n.at })));
    const zero = whole ? begin : t0;
    stage.bars(() => {
      const b = (performance.now() - zero) / beat;
      return ahead.filter(n => n.at - b < 14 && n.at + n.d - b > 0).map(n => ({ m: n.m, at: n.at - b, len: n.d }));
    });
    for (let i = 0; i < line.notes.length; i++) {
      const n = line.notes[i];
      await a.wait(t0 + n.at * beat - performance.now());
      markCell(cells, i);
      if (n.m !== null) { sound.note(n.m, { len: (n.d * beat) / 1000 }); stage.press(n.m); }
    }
    await a.wait(t0 + line.len * beat - performance.now());
    if (!whole || line === p.lines[p.lines.length - 1]) stage.bars(null);
  }

  function listen(p) {
    activity('listen', () => piece(p), async a => {
      title(p.title);
      fit(p.max);
      msg('Hör auf Rhythmus und Melodie.');
      controls(button('Stopp', '', () => piece(p)));
      const mix = p.chords && state.band ? band.render(p, state.tempo) : null;
      const begin = performance.now() + 500;
      if (mix) cleanups.push(sound.track(mix, begin));
      for (const l of p.lines) await playLine(a, p, l, state.tempo, begin);
      piece(p);
    });
  }

  /* Üben: Zeile für Zeile. Es geht erst weiter, wenn der richtige Ton kommt.
     Eine Zeile gilt nur mit mindestens 80 % Treffern als geschafft. */
  function practise(p, from, done = []) {
    activity('practise', () => piece(p), async a => {
      title(p.title);
      fit(p.max);
      for (let li = from; li < p.lines.length; li++) {
        const line = p.lines[li], notes = sounding(line);
        const where = 'Zeile ' + (li + 1) + ' von ' + p.lines.length;
        for (;;) {
          const cells = showStaff(p, line);
          let k = 0, shown = notes[0].at, bad = 0, last = performance.now();
          const lateHint = { t: 0 };
          cleanups.push(() => clearTimeout(lateHint.t));
          stage.bars(() => {
            const now = performance.now(), target = k < notes.length ? notes[k].at : line.len;
            shown += (target - shown) * Math.min(1, (now - last) / 90);
            last = now;
            return notes.slice(k).map(n => ({ m: n.m, at: n.at - shown, len: n.d }));
          });
          const cue = () => {
            clearTimeout(lateHint.t);
            const n = notes[k];
            markCell(cells, n.i);
            const show = () => stage.hint(n.m, p.fingers ? n.m === 60 ? 1 : n.m === 62 ? 2 : n.m === 64 ? 3 : n.m === 65 ? 4 : n.m === 67 ? 5 : 0 : 0);
            if (state.help) show(); else { stage.hint(null); lateHint.t = setTimeout(show, 6000); }
            $('score').textContent = (li + 1) + ' / ' + p.lines.length;
          };
          const result = await a.guard(new Promise(res => {
            controls(
              button('Zeile anhören', '', () => res('demo')),
              li ? button('◀ Zeile', 'seg', () => res('prev')) : null,
              state.mode === 'show' || li < p.lines.length - 1 ? button('Zeile ▶', 'seg', () => res('skip')) : null
            );
            msg(state.mode === 'show'
              ? 'Spiel die Zeile auf deinem Klavier. Die App kann dich hier nicht hören.'
              : where + ': spiel die markierten Töne.');
            cue();
            handler = m => {
              const n = notes[k];
              if (m === n.m) {
                cells[n.i].classList.add('ok');
                if (++k === notes.length) { handler = null; stage.hint(null); clearTimeout(lateHint.t); res('done'); }
                else { cue(); msg(where + ': spiel die markierten Töne.'); }
                return 'ok';
              }
              bad++;
              cells[n.i].classList.add('bad');
              msg('Das war ' + nameOf(m) + '. Gesucht ist ' + nameOf(n.m) + (m % 12 === n.m % 12 ? ' eine Oktave ' + (n.m > m ? 'höher' : 'tiefer') : n.m > m ? ', weiter rechts' : ', weiter links') + '.', 'bad');
              return 'bad';
            };
          }));
          handler = null;
          clearTimeout(lateHint.t);
          stage.hint(null);
          if (result === 'demo') { controls(button('Stopp', '', () => practise(p, li, done))); msg('So klingt die Zeile.'); await playLine(a, p, line, state.tempo); continue; }
          if (result === 'prev') { li -= 2; break; }
          if (result === 'skip') break;
          const acc = Math.round((100 * notes.length) / (notes.length + bad));
          if (acc >= 80) {
            done[li] = { ok: notes.length, bad };
            msg(bad ? 'Zeile geschafft, ' + bad + (bad === 1 ? ' Fehler.' : ' Fehler.') : 'Zeile fehlerfrei.', 'ok');
            await a.wait(1100);
            break;
          }
          msg(bad + ' Fehler bei ' + notes.length + ' Tönen. Die Zeile sitzt noch nicht.', 'bad');
          const v = await choose(a, [['Zeile nochmal', 'again', 'main'], ['Trotzdem weiter', 'on', '']]);
          if (v === 'on') { done[li] = { ok: notes.length, bad }; break; }
        }
      }
      stage.bars(null);
      const res = p.lines.map((l, i) => done[i]);
      if (res.every(Boolean)) {
        const ok = res.reduce((s, r) => s + r.ok, 0), bad = res.reduce((s, r) => s + r.bad, 0);
        const acc = Math.round((100 * ok) / (ok + bad));
        msg('Einmal durch: ' + acc + ' % richtig. ' + (acc >= 90 ? 'Bereit zum Vorspielen.' : 'Üb die schweren Zeilen noch einmal.'), acc >= 90 ? 'ok' : '');
      } else msg('Ende des Stücks. Ohne alle Zeilen gibt es keine Auswertung.');
      controls(button('Vorspielen', 'main', () => perform(p)), button('Nochmal üben', '', () => practise(p, 0)));
    });
  }

  /* Vorspielen: im Takt, mit Wertung. Falsche und überzählige Töne kosten Punkte. */
  function perform(p) {
    activity('perform', () => piece(p), async a => {
      title(p.title);
      fit(p.max);
      const checked = state.mode !== 'show';
      if (state.mode === 'mic' && !ear.isOn()) {
        try { await a.guard(openMic('resume')); } catch (e) { if (e === CANCEL) throw e; return micProblem(e); }
      }
      let deaf = false;
      const beat = 60000 / (p.bpm * state.tempo);
      const all = [];
      p.lines.forEach((l, li) => sounding(l).forEach(n => all.push({ m: n.m, d: n.d, i: n.i, li, at: l.start + n.at, state: '' })));
      let li = 0, cells = showStaff(p, p.lines[0]);
      // Vorzähler: ein Takt (beim 2er zwei), mit Auftakt zusätzlich der angefangene Takt
      // Mit Mikrofon spielt die Band nicht mit: Sie würde als falscher Ton gehört
      const mix = p.chords && state.band && state.mode !== 'mic' ? band.render(p, state.tempo) : null;
      const lead = (p.meter === 2 ? 4 : p.meter) + (p.pickup ? p.meter - p.pickup : 0);
      const t0 = performance.now() + 900 + lead * beat;
      const now = () => (performance.now() - t0) / beat;
      if (mix) cleanups.push(sound.track(mix, t0));
      stage.bars(() => { const b = now(); return all.filter(n => n.at - b < 14 && n.at + n.d - b > 0).map(n => ({ m: n.m, at: n.at - b, len: n.d, state: n.state })); });
      let hits = 0, perfect = 0, stray = 0, combo = 0, maxCombo = 0, points = 0;
      const paint = () => { $('score').textContent = checked ? points + ' P' + (combo > 2 ? '  ' + combo + '×' : '') : ''; };
      const okWin = Math.min(260, beat * 0.45);
      handler = (m, src, at) => {
        const t = at - t0 - (src === 'mic' ? 160 : 0);
        if (t < -okWin) return '';
        // Bei Tonwiederholungen zählt der früheste offene Ton, sonst kostet leichtes Nachhinken gleich zwei
        const best = all.find(n => !n.state && n.m === m && Math.abs(t - n.at * beat) <= okWin);
        const dist = best ? Math.abs(t - best.at * beat) : 0;
        if (!best) {
          stray++; combo = 0;
          msg('Daneben: ' + nameOf(m), 'bad');
          paint();
          return 'bad';
        }
        best.state = 'ok';
        if (best.li === li) cells[best.i].classList.add('ok');
        hits++; combo++; maxCombo = Math.max(maxCombo, combo);
        const top = dist < (src === 'mic' ? 130 : 90);
        if (top) perfect++;
        points += (top ? 100 : 60) + Math.min(50, combo * 2);
        msg(top ? 'Perfekt' : t < best.at * beat ? 'Etwas früh' : 'Etwas spät', top ? 'ok' : '');
        paint();
        return 'ok';
      };
      controls(button('Abbrechen', '', () => piece(p)));
      paint();
      let idx = -1, counting = true, pulse = Math.round(-lead - p.pickup) - 1; // pulse zählt ab dem ersten vollen Takt
      while (now() < p.len + 0.5) {
        const b = now();
        const q = Math.floor(b - p.pickup + 1e-6);
        if (q > pulse && b >= -lead) {
          pulse = q;
          const inBar = ((q % p.meter) + p.meter) % p.meter + 1, before = q + p.pickup < -1e-6;
          if (before) msg(String(inBar));
          else if (counting) { counting = false; msg(''); }
          // Während das Mikrofon hört, tickt es nur im Vorzähler
          if (before || (state.mode !== 'mic' && !mix)) sound.click(inBar === 1);
          $('beat').classList.toggle('odd');
        }
        const turn = x => { li = x.li; cells = showStaff(p, p.lines[li]); all.forEach(q => { if (q.li === li && q.state) cells[q.i].classList.add(q.state); }); };
        const next = all[idx + 1];
        if (next && next.li !== li && next.at - b <= 1) turn(next); // einen Schlag früher umblättern
        while (idx + 1 < all.length && all[idx + 1].at <= b + 0.08) {
          const n = all[++idx];
          if (n.li !== li) turn(n);
          markCell(cells, n.i);
        }
        if (state.mode === 'mic' && !ear.isOn()) deaf = true;
        all.forEach(n => {
          if (!n.state && (b - n.at) * beat > okWin + (state.mode === 'mic' ? 200 : 30)) {
            n.state = 'bad';
            if (checked) { combo = 0; if (n.li === li) cells[n.i].classList.add('bad'); paint(); }
          }
        });
        await a.wait(16);
      }
      handler = null;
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
      const acc = Math.round((100 * hits) / (all.length + stray));
      const stars = acc >= 93 ? 3 : acc >= 80 ? 2 : acc >= 60 ? 1 : 0;
      const old = state.best[p.id];
      const record = stars > 0 && (!old || acc > old.acc);
      if (record) { state.best[p.id] = { stars, acc }; save(); }
      $('staff').hidden = true;
      msg(stars === 3 ? 'Konzertreif.' : stars === 2 ? 'Stark gespielt.' : stars === 1 ? 'Geschafft. Da geht noch mehr.' : 'Noch nicht. Ab 60 % gibt es den ersten Stern.', stars ? 'ok' : 'bad');
      const c = sheet('result');
      stage.covered = false;
      c.appendChild(el('div', 'bigstars', starText(stars)));
      c.appendChild(el('div', 'bigacc', acc + ' %'));
      const dl = el('dl');
      [['Getroffen', hits + ' von ' + all.length], ['Davon perfekt', perfect], ['Falsche Töne', stray], ['Längste Serie', maxCombo], ['Punkte', points], ['Tempo', Math.round(state.tempo * 100) + ' %']]
        .forEach(([k, v]) => { const d = el('div'); d.appendChild(el('dt', '', k)); d.appendChild(el('dd', '', String(v))); dl.appendChild(d); });
      c.appendChild(dl);
      if (record && old) c.appendChild(el('p', '', 'Neuer Rekord. Vorher ' + old.acc + ' %.'));
      if (stars === 3 && state.tempo < 1) c.appendChild(el('p', '', 'Trau dich an ein höheres Tempo.'));
      controls(button('Nochmal', 'main', () => perform(p)), button('Üben', '', () => practise(p, 0)), button('Übersicht', '', home));
    });
  }

  /* ================= Training ================= */
  const POOL = { find: [60, 62, 64, 65, 67, 69, 71], read1: [60, 62, 64, 65, 67], read2: [60, 62, 64, 65, 67, 69, 71, 72] };
  function quiz(id) {
    activity('quiz', home, async a => {
      const names = { find: 'Tasten finden', read1: 'Noten lesen', read2: 'Noten lesen' };
      title(names[id]);
      fit(72);
      if (state.mode === 'show') msg('Tipp die Antworten auf dem Bildschirm. Dein Klavier hört die App in dieser Spielart nicht.');
      else msg(id === 'find' ? 'Zwölf Namen. Triff die Taste beim ersten Versuch.' : 'Zwölf Noten. Tipp: Das C sitzt auf der Hilfslinie unter dem Notensystem.');
      // Namen auf den Tasten wären die Lösung
      stage.names(false);
      cleanups.push(() => stage.names(state.names));
      await choose(a, [['Start', 1, 'main']]);
      controls();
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
        else { $('staff').hidden = false; cells = drawStaff($('staff'), { notes: [{ m, d: 1, at: 0 }], len: 1 }, {}); msg('Welche Taste ist das?'); }
        let bad = 0;
        await a.guard(new Promise(res => {
          handler = got => {
            // C bleibt C: beim Namen zählt jede Oktave, beim Notenlesen die genaue
            if (got === m || (id === 'find' && got % 12 === m % 12)) { handler = null; res(); return 'ok'; }
            bad++;
            msg('Das war ' + nameOf(got) + '. ' + (bad > 1 ? 'Gesucht ist die markierte Taste, ' + nameOf(m) + '.' : id === 'find' ? 'Gesucht: ' + nameOf(m) : 'Schau genau auf die Linie.'), 'bad');
            if (bad > 1) stage.hint(m);
            return 'bad';
          };
        }));
        stage.hint(null);
        if (!bad) first++;
        if (cells) cells[0].classList.add(bad ? 'bad' : 'ok');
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
          msg('Hör zu. Der erste Ton ist C.');
          await a.wait(600);
          for (const m of notes) { sound.note(m, { len: 0.6 }); await a.wait(560); }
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
          }));
          handler = null;
          if (got === 'again') continue;
          if (got === 'ok') {
            if (len > state.echo) { state.echo = len; save(); }
            msg('Richtig. ' + len + ' Töne nach Gehör.', 'ok');
            len++;
            await a.wait(1300);
            break;
          }
          lives--;
          paint();
          msg('Ton ' + (got.k + 1) + ' war falsch: du ' + nameOf(got.m) + ', gesucht ' + nameOf(notes[got.k]) + '.', 'bad');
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
            const t0 = performance.now();
            for (const n of tape) { await a.wait(n.t - (performance.now() - t0)); sound.note(n.m); stage.press(n.m); }
            await a.wait(500);
          } catch (e) { if (e === CANCEL) return; throw e; }
          playing = false; paint();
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
    g('Eigenes Klavier, die App hört zu und prüft jeden Ton',
      opt('Nur 8 weiße Tasten, C bis C', 'Einlernen dauert etwa eine Minute', () => calibrate(8)),
      opt('Eine Oktave mit schwarzen Tasten', '13 Tasten. Schwarze müssen wirklich klingen', () => calibrate(13)),
      opt('Zwei Oktaven', '25 Tasten, für alle Stücke', () => calibrate(25)));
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
    state.pending = null;
    save();
    sound.session(false);
    setup(e && e.name === 'NotFoundError' ? 'Kein Mikrofon gefunden.'
      : 'Das Mikrofon ist hier nicht verfügbar. In der Claude-App geht es oft nicht: Öffne den Link dann im Browser.');
  }
  async function openMic(why, keys) {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error('kein Mikrofon');
    // Nach der Freigabe lädt die Seite neu: merken, wo wir waren
    state.pending = why;
    state.pendingKeys = keys;
    save();
    sound.session(true);
    await ear.start(sound.context());
    state.pending = null;
    save();
    // inzwischen anders entschieden: Mikrofon wieder schließen
    if (state.mode !== 'mic' && current !== 'calibrate') { ear.stop(); sound.session(false); }
  }

  function calibrate(count) {
    activity('calibrate', () => setup(), async a => {
      title('Klavier einlernen');
      const midi = [];
      if (count === 8) [60, 62, 64, 65, 67, 69, 71, 72].forEach(m => midi.push(m));
      else for (let m = LO; m < LO + count; m++) midi.push(m);
      fit(midi[midi.length - 1]);
      msg('Erlaube das Mikrofon, wenn der Browser fragt.');
      try { await a.guard(openMic('calibrate', count)); }
      catch (e) { if (e === CANCEL) throw e; return micProblem(e); }
      cleanups.push(() => ear.on('raw', null), () => ear.setTemplates(state.tpl && state.tpl.t),
        () => { if (state.mode !== 'mic') { ear.stop(); sound.session(false); } });
      ear.setTemplates(null);
      msg('Leise im Raum? Leg das Gerät nah ans Klavier. Spiel jede markierte Taste einmal.');
      await choose(a, [['Bereit', 1, 'main']]);
      const hit = () => a.guard(new Promise(res => {
        const help = setTimeout(() => msg('Ich höre nichts. Geh näher ans Klavier und schlag kräftiger an.', 'bad'), 9000);
        cleanups.push(() => clearTimeout(help));
        ear.on('raw', f => { clearTimeout(help); ear.on('raw', null); res(f); });
      }));
      controls(button('Von vorn', '', () => calibrate(count)));
      const t = [];
      for (let i = 0; i < midi.length; i++) {
        stage.hint(midi[i]);
        $('score').textContent = (i + 1) + ' / ' + midi.length;
        msg('Spiel ' + nameOf(midi[i]) + (midi[i] === 72 ? ' (das hohe)' : midi[i] === 84 ? ' (das höchste)' : ''));
        for (;;) {
          const f = await hit();
          // Klingt es wie eine frühere Taste, war es dieselbe
          const same = t.findIndex(x => ear.similarity(x, f) > 0.8);
          if (same < 0) { t.push(f); stage.press(midi[i], 'ok'); break; }
          msg('Das klingt wie ' + nameOf(midi[same]) + '. Spiel ' + nameOf(midi[i]) + ', die markierte Taste.', 'bad');
          await a.wait(500);
        }
        await a.wait(550);
      }
      /* Gegenprobe: Erst wenn die App die Tasten sicher unterscheidet, wird gewertet */
      ear.setTemplates(t);
      const test = midi.filter(m => !isBlack(m)).slice(0, 8);
      let miss = 0;
      for (let i = 0; i < test.length; i++) {
        stage.hint(test[i]);
        $('score').textContent = 'Probe ' + (i + 1) + ' / ' + test.length;
        msg('Gegenprobe: spiel ' + nameOf(test[i]));
        const r = ear.classify(await hit(), t);
        const got = r.score >= 0.75 ? midi[r.note] : null;
        if (got === test[i]) { stage.press(got, 'ok'); await a.wait(400); continue; }
        if (got) stage.press(got, 'bad');
        miss++;
        msg(got ? 'Erkannt wurde ' + nameOf(got) + '. Noch einmal ' + nameOf(test[i]) + '.' : 'Nicht erkannt. Noch einmal ' + nameOf(test[i]) + '.', 'bad');
        if (miss > 4) {
          stage.hint(null);
          msg('Die App kann die Tasten noch nicht sicher unterscheiden. Lern sie in einem leiseren Raum neu ein.', 'bad');
          controls(button('Neu einlernen', 'main', () => calibrate(count)), button('Andere Spielart', '', () => setup()));
          return;
        }
        i--;
        await a.wait(900);
      }
      stage.hint(null);
      state.tpl = { midi, t: t.map(f => Array.from(f, v => Math.round(v * 1000) / 1000)) };
      state.mode = 'mic';
      save();
      msg('Dein Klavier ist eingelernt. Ab jetzt wird jeder Ton geprüft.', 'ok');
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
          markCell(cells, cells.length - 1);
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
    s.appendChild(button('Spielart ändern oder neu einlernen', '', () => setup()));
    s.appendChild(el('h2', '', 'Anzeige und Ton'));
    s.appendChild(button('Notennamen: ' + (state.names ? 'an' : 'aus'), '', b => {
      state.names = !state.names; save(); stage.names(state.names);
      b.textContent = 'Notennamen: ' + (state.names ? 'an' : 'aus');
    }));
    s.appendChild(button('Hörprobe: Ton testen', '', () => soundCheck(settings)));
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
    s.appendChild(el('p', 'fine', 'Rekorde und Klavierklang bleiben in diesem Browser. Das Mikrofon nimmt nichts auf und sendet nichts.'));
    s.appendChild(document.createElement('claude-share'));
    c.appendChild(s);
  }

  $('back').addEventListener('click', () => { sound.unlock(); if (goBack) goBack(); else if (current !== 'home') goHome(); });
  $('gear').addEventListener('click', () => { sound.unlock(); settings(); });
  setInterval(() => { $('back').hidden = !goBack; }, 150);
  document.addEventListener('visibilitychange', () => { if (!document.hidden && current !== 'start') sound.context(); });

  start();
})();
