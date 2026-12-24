/* Tastenzoo – Ablauf: Startseite, Lernweg, Lektionen, Lieder, Spiele, Elternecke. */
(function () {
  'use strict';
  const { NOTES, SONGS, WORLDS, sound, ear } = window.TZ;
  const $ = id => document.getElementById(id);
  const el = (tag, cls, text) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  };

  /* ---------- Speichern (nur in diesem Browser) ---------- */
  const STORE = 'tastenzoo.v1';
  const state = { mode: null, stars: {}, voice: true, templates: null, pendingMic: false, pendingCalibrate: false, record: 0 };
  try { Object.assign(state, JSON.parse(localStorage.getItem(STORE)) || {}); } catch (e) {}
  function save() { try { localStorage.setItem(STORE, JSON.stringify(state)); } catch (e) {} }
  sound.setVoice(state.voice);
  ear.setTemplates(state.templates);

  /* ---------- Bühne ---------- */
  let stage = window.TZ.makeStage($('view'));
  stage.onLost = () => {
    const onKey = stage.onKey;
    stage = window.TZ.makeFlatStage($('view'), stage);
    stage.onKey = onKey;
  };

  /* ---------- Aktivitäten (abbrechbar) ---------- */
  const CANCEL = { cancel: true };
  let run = 0;
  let noteHandler = null;
  let cleanups = [];
  let current = 'start';

  let stopWait = () => {};
  function leave() {
    run++;
    noteHandler = null;
    stopWait();
    cleanups.forEach(f => f());
    cleanups = [];
    sound.hush();
    stage.hint([]);
    stage.group(0);
    stage.beads([]);
    stage.glide = false;
    $('controls').textContent = '';
    $('strip').textContent = '';
    $('strip').hidden = true;
    $('hand').hidden = true;
    $('stars').hidden = true;
    [...$('hand').querySelectorAll('.want, .yes')].forEach(x => x.classList.remove('want', 'yes'));
    closeOverlay();
  }

  function activity(name, fn) {
    leave();
    current = name;
    const id = run;
    const guard = p => p.then(v => { if (id !== run) throw CANCEL; return v; });
    const a = {
      alive: () => id === run,
      wait: ms => guard(new Promise(r => setTimeout(r, ms))),
      guard
    };
    Promise.resolve(fn(a)).catch(e => { if (e !== CANCEL) console.error(e); });
  }

  /* ---------- Sprechblase & Knöpfe ---------- */
  let lastSaid = '';
  function talk(text, silent) {
    lastSaid = text;
    $('say').textContent = text;
    $('say').className = text.length > 105 ? 'verylong' : text.length > 62 ? 'long' : '';
    $('bubble').classList.remove('pop');
    void $('bubble').offsetWidth;
    $('bubble').classList.add('pop');
    if (!silent) sound.say(text);
  }
  const turn = text => talk(text, state.mode === 'mic');
  $('again').addEventListener('click', () => sound.say(lastSaid));

  function button(label, cls, fn) {
    const b = el('button', 'btn ' + (cls || ''), label);
    b.type = 'button';
    b.addEventListener('click', () => { sound.unlock(); fn(b); });
    return b;
  }
  function controls(...list) {
    $('controls').textContent = '';
    list.filter(Boolean).forEach(x => $('controls').appendChild(x));
  }
  const choose = (a, opts) => a.guard(new Promise(res => {
    controls(...opts.map(([label, val, cls]) => button(label, cls, () => res(val))));
  }));
  async function tell(a, text, label) {
    talk(text);
    await choose(a, [[label || 'Weiter ▶', 1, 'go']]);
    controls();
  }

  /* ---------- Eingabe ---------- */
  function input(i, black, source) {
    if (source !== 'mic' && source !== 'done') {
      const b = window.TZ.BLACKS[i];
      // Mit Mikrofon: eigenen Ton beim Zuhören ausblenden
      if (state.mode === 'mic') sound.hush();
      sound.tone(black ? b.freq : NOTES[i].freq, { fromChild: state.mode !== 'mic' });
    }
    stage.press(i, black);
    if (noteHandler) noteHandler(i, black, source);
  }
  function bindStage() { stage.onKey = (i, black) => { sound.unlock(); input(i, black, 'touch'); }; }
  bindStage();
  ear.on('note', i => input(i, false, 'mic'));

  let level = 0;
  ear.on('level', v => { level = v; });
  setInterval(() => {
    const chip = $('earchip');
    const want = state.mode === 'mic' && !['start', 'setup', 'map', 'parents'].includes(current);
    const blocked = sound.blocked() && current !== 'start';
    chip.hidden = !want && !blocked;
    if (blocked) {
      if (!chip.classList.contains('muted')) { chip.className = 'off muted'; chip.textContent = '🔇 Tippen für Ton'; }
      return;
    }
    if (chip.classList.contains('muted')) chip.className = chip.textContent = '';
    if (!want) return;
    const off = !ear.isOn(), wait = !off && sound.isBusy();
    const cls = off ? 'off' : wait ? 'wait' : '';
    if (chip.className !== cls || !chip.firstChild) {
      chip.className = cls;
      chip.textContent = off ? '🎤 Tippen, damit ich wieder höre' : wait ? '⏳ Moment …' : '👂 Ich höre!';
      if (current === 'calibrate' && !off) chip.appendChild(el('meter'));
    }
    const m = chip.querySelector('meter');
    if (m) m.value = Math.min(1, level * 8);
  }, 120);
  $('earchip').addEventListener('click', async () => {
    if (state.mode !== 'mic') { sound.unlock(); return; }
    try { sound.session(true); await ear.start(sound.context()); }
    catch (e) { micProblem(e); }
  });

  const KEYMAP = { KeyA: [0], KeyS: [1], KeyD: [2], KeyF: [3], KeyG: [4], KeyH: [5], KeyJ: [6], KeyK: [7],
    KeyW: [0, true], KeyE: [1, true], KeyT: [2, true], KeyY: [3, true], KeyU: [4, true] };
  window.addEventListener('keydown', e => {
    const m = KEYMAP[e.code];
    if (!m || e.repeat || !$('overlay').hidden) return;
    sound.unlock();
    input(m[0], !!m[1], 'touch');
  });

  const tone = (i, opts) => sound.tone(NOTES[i].freq, opts);
  function show(i, len) { tone(i, { len }); stage.press(i); }

  async function demo(a, notes, beat) {
    for (const n of notes) {
      const i = typeof n === 'number' ? n : n.n;
      const d = typeof n === 'number' ? 1 : n.d;
      stage.hint([i]);
      show(i, Math.min(1.6, 0.5 + d * 0.35));
      await a.wait(d * (beat || 520));
    }
    stage.hint([]);
  }

  const who = i => NOTES[i].animal;
  const dirText = (got, want) => (want > got ? 'weiter rechts' : 'weiter links');
  const PRAISE = ['Super!', 'Genau!', 'Toll gemacht!', 'Ja, richtig!', 'Klasse!', 'Wunderbar!'];
  const praise = () => PRAISE[Math.floor(Math.random() * PRAISE.length)];

  // Im „Nur zeigen“-Modus bestätigt das Kind selbst
  function doneButton(target) {
    return state.mode === 'show' ? button('✓ Gespielt!', 'go big', () => input(target, false, 'done')) : null;
  }

  /* Wartet auf genau diese Taste. Falsche Töne sind kein Fehler, sondern ein Wegweiser. */
  function waitNote(a, target, opts) {
    const o = opts || {};
    return a.guard(new Promise(res => {
      let wrong = 0, timer = 0;
      const reveal = () => stage.hint([target], o.finger ? { [target]: o.finger } : null);
      if (o.hidden) { stage.hint([]); timer = setTimeout(reveal, 7000); } else reveal();
      stopWait = () => { clearTimeout(timer); noteHandler = null; };
      controls(doneButton(target), ...(o.extra || []));
      noteHandler = (i, black) => {
        if (!black && i === target) {
          noteHandler = null;
          clearTimeout(timer);
          stage.hint([]);
          res(wrong);
          return;
        }
        wrong++;
        if (black) { talk('Das war eine schwarze Taste. Such eine weiße!', wrong > 1); return; }
        stage.wobble(i);
        talk('Das war ' + NOTES[i].art + ' ' + who(i) + '. Such ' + NOTES[target].akk + ', ' + dirText(i, target) + '!', state.mode === 'mic' || (wrong !== 1 && wrong % 3 !== 0));
        if (wrong >= 2) reveal();
      };
    }));
  }

  /* ---------- Sterne ---------- */
  const starsOf = id => {
    const s = state.stars[id] || {};
    return SONGS[id] ? (s.step ? 1 : 0) + (s.takt ? 1 : 0) + (s.memory ? 1 : 0) : (s.done ? 3 : 0);
  };
  function award(id, part) {
    state.stars[id] = state.stars[id] || {};
    state.stars[id][part] = true;
    save();
    totals();
  }
  function totals() {
    let n = 0;
    WORLDS.forEach(w => w.stations.forEach(s => { n += starsOf(s.id); }));
    $('starcount').textContent = String(n);
  }
  function celebrate(a, text, stars) {
    const box = $('stars');
    box.textContent = '';
    for (let k = 0; k < (stars || 1); k++) {
      const s = el('span', '', '★');
      s.style.animationDelay = k * 0.22 + 's';
      box.appendChild(s);
    }
    box.hidden = false;
    setTimeout(() => { if (a.alive()) box.hidden = true; }, 2600);
    stage.hint([]);
    stage.beads([]);
    stage.cheer();
    sound.fanfare();
    talk(text, true);
    setTimeout(() => { if (a.alive()) sound.say(text); }, 900);
  }

  /* ================= Überlagerungen ================= */
  function openOverlay(cls) {
    const o = $('overlay');
    o.textContent = '';
    o.className = cls || '';
    o.hidden = false;
    const card = el('div', 'card');
    // Karten beginnen unter der Sprechblase, damit sie lesbar bleibt
    const bubble = $('bubble');
    o.style.paddingTop = cls === 'sheet' ? bubble.offsetTop + bubble.offsetHeight + 10 + 'px' : '';
    o.appendChild(card);
    return card;
  }
  function closeOverlay() { $('overlay').hidden = true; $('overlay').textContent = ''; }

  /* ---------- Start ---------- */
  function startScreen() {
    leave();
    current = 'start';
    talk('Hallo! Ich bin Pling. Spielst du mit mir Klavier?', true);
    const c = openOverlay('start');
    c.appendChild(el('h1', '', 'Tastenzoo'));
    c.appendChild(el('p', '', 'Auf jeder Taste wohnt ein Tier. Lerne sie kennen und spiele deine ersten Lieder.'));
    c.appendChild(button('▶ Los geht’s!', 'go big', () => {
      sound.fanfare();
      // Nach der Mikrofon-Freigabe lädt die Seite neu: dort weitermachen
      if (state.pendingCalibrate) return calibrate();
      if (state.pendingMic) return state.templates ? resumeMic() : calibrate();
      goHome();
      if (state.mode && state.mode !== 'mic') sound.say('Schön, dass du da bist!');
    }));
  }

  function goHome() {
    if (!state.mode) return setup();
    if (state.mode === 'mic' && !ear.isOn()) return resumeMic();
    map();
  }

  /* ---------- Einrichten ---------- */
  function setup(note) {
    leave();
    current = 'setup';
    talk('Hol eine große Person dazu. Wie wollt ihr spielen?');
    const c = openOverlay('sheet');
    c.appendChild(el('h2', '', 'Wie spielt ihr?'));
    if (note) c.appendChild(el('p', 'warn', note));
    const opt = (icon, title, text, fn) => {
      const b = button('', 'choice', fn);
      b.appendChild(el('span', 'ic', icon));
      const t = el('span', 'tx');
      t.appendChild(el('b', '', title));
      t.appendChild(el('small', '', text));
      b.appendChild(t);
      c.appendChild(b);
    };
    opt('🎤', 'Mit unserem Klavier: die App hört zu', 'Das Mikrofon erkennt, welche Taste gedrückt wird. Einmal kurz einrichten (2 Minuten).', () => calibrate());
    opt('👀', 'Mit unserem Klavier: die App zeigt nur', 'Kein Mikrofon. Das Kind spielt und tippt danach auf „Gespielt“.', () => pickMode('show'));
    opt('📱', 'Auf dem Bildschirm', 'Direkt auf dem 3D-Klavier tippen.', () => pickMode('screen'));
  }
  function pickMode(mode) {
    state.mode = mode;
    state.pendingMic = false;
    state.pendingCalibrate = false;
    sound.session(false);
    save();
    ear.stop();
    map();
    sound.say('Prima! Such dir eine Station aus.');
  }

  function micProblem(e) {
    state.pendingMic = false;
    state.pendingCalibrate = false;
    sound.session(false);
    save();
    const none = e && e.name === 'NotFoundError';
    setup(none ? 'Kein Mikrofon gefunden. Wählt eine andere Möglichkeit.'
      : 'Das Mikrofon ist hier nicht verfügbar. In manchen Apps geht es nicht: öffnet die Seite dann im normalen Browser oder wählt eine andere Möglichkeit.');
  }
  async function openMic() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error('kein Mikrofon');
    const ctx = sound.context();
    // Nach dem Erlauben lädt die Seite neu: merken, wo wir waren
    state.pendingMic = true;
    save();
    sound.session(true);
    await ear.start(ctx);
    state.pendingMic = false;
    save();
  }
  async function resumeMic() {
    if (!state.templates) return calibrate();
    try {
      await openMic();
      map();
      sound.say('Dein Zauberohr ist an.');
    } catch (e) { micProblem(e); }
  }

  /* Das Kind stellt der App jedes Tier vor: zugleich die erste Lektion */
  function calibrate() {
    activity('calibrate', async a => {
      talk('Gleich fragt dein Browser nach dem Mikrofon. Bitte erlauben.', true);
      state.pendingCalibrate = true;
      save();
      try { await a.guard(openMic()); }
      catch (e) { if (e === CANCEL) throw e; micProblem(e); return; }
      state.pendingCalibrate = false;
      save();
      cleanups.push(() => ear.on('raw', null));
      ear.setTemplates(null);
      cleanups.push(() => ear.setTemplates(state.templates));
      const cancel = button('Abbrechen', 'quiet', () => setup());
      controls(cancel);
      talk('Jetzt lernt Pling dein Klavier kennen. Macht es leise im Zimmer. Drück jedes Tier zweimal.');
      const ready = await choose(a, [['Abbrechen', false, 'quiet'], ['Bereit! ▶', true, 'go']]);
      if (!ready) return setup();
      controls(cancel);
      const templates = [];
      const nextHit = () => a.guard(new Promise(res => {
        // Kommt nichts an, helfen wir weiter
        const help = setTimeout(() => {
          if (!a.alive()) return;
          talk('Ich höre noch nichts. Halte das Gerät näher ans Klavier und drück kräftig.');
          controls(cancel, button('Ohne Mikrofon', 'go', () => pickMode('show')));
        }, 9000);
        cleanups.push(() => clearTimeout(help));
        ear.on('raw', f => { clearTimeout(help); ear.on('raw', null); res(f); });
      }));
      for (let i = 0; i < 8; i++) {
        stage.hint([i]);
        let done = false;
        talk('Drück auf deinem Klavier ' + NOTES[i].akk + ', die Taste ' + NOTES[i].name + (i === 7 ? ' ganz rechts' : '') + '.');
        while (!done) {
          controls(cancel);
          const f1 = await nextHit();
          stage.press(i);
          sound.hush();
          talk('Gut! Noch einmal.', true);
          await a.wait(350);
          const f2 = await nextHit();
          stage.press(i);
          if (ear.similarity(f1, f2) < 0.6) {
            talk('Das klang verschieden. Drück ' + NOTES[i].akk + ' noch zweimal.');
            continue;
          }
          const t = ear.normalize(f1.map((v, k) => v + f2[k]));
          const clash = templates.findIndex(x => ear.similarity(x, t) > 0.9);
          if (clash >= 0) {
            talk('Das klingt wie ' + NOTES[clash].akk + '. Ist es wirklich die nächste Taste?');
            const again = await choose(a, [['Nochmal', true, 'go'], ['Ja, weiter', false, '']]);
            if (again) continue;
          }
          templates.push(t);
          done = true;
          await a.wait(500);
        }
      }
      stage.hint([]);
      state.templates = templates.map(t => Array.from(t, v => Math.round(v * 1000) / 1000));
      state.mode = 'mic';
      state.pendingCalibrate = false;
      save();
      ear.setTemplates(state.templates);
      cleanups = [() => ear.on('raw', null)];
      celebrate(a, 'Geschafft! Drück ein paar Tasten: Hüpft das richtige Tier?');
      await choose(a, [['Weiter ▶', 1, 'go'], ['Neu einrichten', 0, '']]).then(v => (v ? map() : calibrate()));
    });
  }

  /* ---------- Lernweg ---------- */
  let sessionStart = performance.now();
  let pauseShown = false;
  function stationInfo(s) {
    return s.kind === 'song' ? { title: SONGS[s.id].title, hint: 'Lied' } : s;
  }
  function open(s) { s.kind === 'song' ? songMenu(s.id) : lesson(s.id); }

  function map() {
    leave();
    current = 'map';
    totals();
    if (!pauseShown && performance.now() - sessionStart > 12 * 60000) return pause();
    talk('Wohin möchtest du? Der hüpfende Stern zeigt, wo es weitergeht.', true);
    const c = openOverlay('sheet');
    const nextStation = WORLDS.flatMap(w => w.stations).find(s => starsOf(s.id) === 0);
    WORLDS.forEach((w, wi) => {
      const h = el('h2', '', w.title);
      h.appendChild(el('small', '', w.sub));
      c.appendChild(h);
      const grid = el('div', 'grid w' + wi);
      w.stations.forEach(s => {
        const info = stationInfo(s);
        const n = starsOf(s.id);
        const b = button('', 'station' + (s === nextStation ? ' next' : ''), () => open(s));
        b.appendChild(el('span', 'ic', s.icon));
        b.appendChild(el('b', '', info.title));
        const st = el('span', 'st', '★★★'.slice(0, n));
        st.appendChild(el('i', '', '★★★'.slice(n)));
        b.setAttribute('aria-label', info.title + ', ' + n + ' von 3 Sternen');
        b.appendChild(st);
        grid.appendChild(b);
      });
      c.appendChild(grid);
    });
    const h = el('h2', '', 'Der Spielplatz');
    h.appendChild(el('small', '', 'Einfach ausprobieren'));
    c.appendChild(h);
    const grid = el('div', 'grid play');
    [['🎨', 'Freies Spielen', freePlay], ['🦜', 'Papagei-Spiel', parrot], ['🐻', 'Hoch oder tief?', () => lesson('hochtief')]].forEach(([ic, t, fn]) => {
      const b = button('', 'station', fn);
      b.appendChild(el('span', 'ic', ic));
      b.appendChild(el('b', '', t));
      grid.appendChild(b);
    });
    c.appendChild(grid);
    const nx = c.querySelector('.next');
    if (nx) requestAnimationFrame(() => nx.scrollIntoView({ block: 'center' }));
  }

  function pause() {
    pauseShown = true;
    talk('Du hast toll geübt! Deine Finger und Ohren freuen sich über eine Pause.');
    const c = openOverlay('sheet');
    c.appendChild(el('h2', '', 'Zeit für eine Pause 🌙'));
    c.appendChild(el('p', '', 'Jeden Tag ein bisschen ist viel besser als einmal ganz lange.'));
    c.appendChild(button('Bis morgen!', 'go big', startScreen));
    c.appendChild(button('Noch ein bisschen', 'quiet', goHome));
  }

  /* ================= Lektionen ================= */
  async function meet(a, i, text) {
    stage.hint([i]);
    show(i);
    await tell(a, text, 'Ich probier’s ▶');
    talk('Drück ' + NOTES[i].akk + ' dreimal!');
    if (state.mode === 'mic') await a.wait(300);
    for (let k = 1; k <= 3; k++) {
      await waitNote(a, i);
      // Zählen nicht vorlesen, sonst überhört das Mikrofon den nächsten Anschlag
      talk(['Eins!', 'Zwei!', 'Drei! ' + praise()][k - 1], state.mode === 'mic' && k < 3);
      await a.wait(350);
    }
  }

  async function echo(a, seq, intro) {
    talk(intro || 'Hör zu.');
    controls();
    await a.wait(1600);
    await demo(a, seq);
    turn('Jetzt du!');
    for (const n of seq) await waitNote(a, n);
    talk(praise());
    stage.cheer();
    await a.wait(1100);
  }

  /* Hörprobe: einmal je Besuch, bevor es auf die Ohren ankommt */
  let soundOk = false;
  async function soundCheck(a) {
    while (!soundOk) {
      talk('Hörst du das Klavier?', true);
      [0, 2, 4, 7].forEach((n, k) => tone(n, { delay: k * 0.25 }));
      const ans = await choose(a, [['👍 Ja', 'yes', 'go huge'], ['🔁', 'again', 'quiet'], ['🙉 Nein', 'no', 'huge']]);
      if (ans === 'yes') soundOk = true;
      if (ans === 'no') {
        talk('Große Person, bitte helfen: Stummschalter aus und Lautstärke hoch.');
        await choose(a, [['Nochmal probieren', 1, 'go']]);
      }
    }
    controls();
  }
  // Tier groß zeigen, während sein Ton klingt
  async function voiceOf(a, animal, freq, len) {
    await a.guard(sound.quiet());
    const box = $('stars');
    box.textContent = '';
    box.appendChild(el('span', 'big-animal', animal));
    box.hidden = false;
    sound.tone(freq, { len });
    await a.wait(len * 1000);
    box.hidden = true;
  }

  const LESSONS = {
    async hochtief(a) {
      await soundCheck(a);
      await tell(a, 'Es gibt tiefe Töne, die brummen wie ein Bär. Und hohe Töne, die piepsen wie ein Vogel.');
      controls();
      talk('So brummt der Bär.');
      await a.wait(300);
      await voiceOf(a, '🐻', 196, 1.6);
      talk('Und so piepst der Vogel.');
      await a.wait(300);
      await voiceOf(a, '🐦', 1046.5, 1.4);
      // Erst große Unterschiede, dann immer kleinere
      const rounds = [[196, 0], [1046.5, 1], [220, 0], [880, 1], [261.6, 523.3], [493.9, 293.7], [329.6, 440], [392, 293.7]];
      for (let r = 0; r < rounds.length; r++) {
        const [f1, f2] = rounds[r];
        const single = f2 === 0 || f2 === 1;
        const high = single ? f2 === 1 : f2 > f1;
        const play = async () => {
          sound.tone(f1, { len: 1 });
          if (!single) { await a.wait(900); sound.tone(f2, { len: 1 }); }
        };
        for (;;) {
          talk(single ? 'Bär oder Vogel?' : 'Geht der zweite Ton hinunter zum Bär oder hinauf zum Vogel?');
          await a.wait(300);
          await a.guard(sound.quiet());
          await play();
          let ans;
          do {
            ans = await choose(a, [['🐻 tief', false, 'huge'], ['🔁', null, 'quiet'], ['🐦 hoch', true, 'huge']]);
            if (ans === null) await play();
          } while (ans === null);
          controls();
          if (ans === high) { stage.cheer(); talk(praise()); await a.wait(900); break; }
          talk('Fast! Hör nochmal genau hin.');
          await a.wait(1700);
        }
      }
      await tell(a, 'Auf dem Klavier wohnen die tiefen Töne links und die hohen rechts.');
      talk('Drück ganz links, beim Marienkäfer.');
      await waitNote(a, 0);
      await a.wait(500);
      talk('Und jetzt ganz rechts, beim Schweinchen.');
      await waitNote(a, 7);
    },

    async schwarz(a) {
      await tell(a, 'Schau dir die schwarzen Tasten an. Sie stehen in Grüppchen.');
      for (const [n, name] of [[2, 'Zwillinge, die Zweiergruppe'], [3, 'Drillinge, die Dreiergruppe'], [2, 'Zwillinge'], [3, 'Drillinge']]) {
        talk('Tipp hier auf dem Bildschirm auf die ' + name + '!');
        stage.group(n === 2 && name.includes(',') ? 2 : n === 3 && name.includes(',') ? 3 : 0);
        let misses = 0;
        await a.guard(new Promise(res => {
          noteHandler = (i, black) => {
            if (black && window.TZ.BLACKS[i].group === n) { noteHandler = null; res(); return; }
            if (++misses >= 2) stage.group(n);
            talk('Zähl mal: ' + (n === 2 ? 'zwei' : 'drei') + ' schwarze nebeneinander.');
          };
        }));
        stage.group(n);
        talk(praise());
        await a.wait(1100);
        stage.group(0);
      }
      await tell(a, 'Such diese Grüppchen auch auf deinem Klavier. Sie zeigen dir, wo du bist!', 'Gefunden!');
    },

    async findec(a) {
      stage.group(2);
      stage.hint([0]);
      show(0);
      await tell(a, 'Das ist der Marienkäfer. Seine Taste heißt C. Er wohnt direkt links neben den Zwillingen.');
      talk('Drück den Marienkäfer!');
      await waitNote(a, 0);
      talk(praise() + ' Und noch einmal.');
      await waitNote(a, 0);
      stage.group(0);
      await a.wait(600);
      talk('Jetzt ohne Pfeil. Wo wohnt das C?');
      await waitNote(a, 0, { hidden: true });
      talk('Ganz rechts wohnt das Schweinchen. Das ist auch ein C. Drück es!');
      await waitNote(a, 7);
    },

    async cde(a) {
      await meet(a, 0, 'Freund Nummer eins: der Marienkäfer. Er heißt C.');
      await meet(a, 1, 'Daneben wohnt der Fuchs. Er heißt D und sitzt zwischen den Zwillingen.');
      await meet(a, 2, 'Und das ist das Küken. Es heißt E.');
      await echo(a, [0, 1, 2], 'Die drei gehen eine Treppe hinauf. Hör zu.');
      await echo(a, [2, 1, 0], 'Und wieder hinunter.');
      await echo(a, [0, 2, 0], 'Jetzt hüpfen sie!');
    },

    async finger(a) {
      $('hand').hidden = false;
      cleanups.push(() => { $('hand').hidden = true; });
      await tell(a, 'Jeder Finger hat eine Nummer. Der Daumen ist die Eins, der kleine Finger die Fünf. Wackle mit ihnen!');
      for (const f of [1, 5, 3, 2, 4]) {
        talk('Tipp auf den Finger Nummer ' + f + ', und wackle mit deinem!');
        controls(el('span', 'digit', String(f)));
        await a.guard(new Promise(res => {
          const spots = [...$('hand').querySelectorAll('[data-f]')];
          const want = () => spots[f - 1].classList.add('want');
          const help = setTimeout(want, 6000);
          cleanups.push(() => clearTimeout(help));
          const on = e => {
            const got = Number(e.currentTarget.dataset.f);
            if (got === f) { off(); clearTimeout(help); e.currentTarget.classList.remove('want'); e.currentTarget.classList.add('yes'); setTimeout(() => spots.forEach(s => s.classList.remove('yes')), 600); res(); }
            else { want(); talk('Das ist die ' + got + '. Such die ' + f + '.'); }
          };
          const off = () => spots.forEach(s => s.removeEventListener('pointerdown', on));
          spots.forEach(s => s.addEventListener('pointerdown', on));
          cleanups.push(off);
        }));
        sound.tone(NOTES[f - 1].freq, { len: 0.6 });
        await a.wait(800);
      }
      controls();
      $('hand').hidden = true;
      await tell(a, 'Jetzt kommt die Zauberhand: Leg den rechten Daumen auf den Marienkäfer. Jeder Finger bekommt eine eigene Taste.');
      for (const n of [0, 1, 2, 3, 4, 3, 2, 1, 0]) {
        talk('Finger ' + (n + 1), false);
        await waitNote(a, n, { finger: n + 1 });
      }
    },

    async rhythmus(a) {
      await tell(a, 'Töne können lang sein: Taaa. Oder kurz: ti, ti. Hör gut zu und trommle nach!');
      const patterns = [[1, 1, 1, 1], [2, 2], [2, 1, 1, 2], [1, 1, 2, 1], [0.5, 0.5, 1, 0.5, 0.5, 1]];
      const beat = 620;
      $('strip').hidden = false;
      for (const p of patterns) {
        const strip = $('strip');
        strip.textContent = '';
        const bars = p.map(d => {
          const b = el('span', 'bar', d >= 2 ? 'Taaa' : d >= 1 ? 'Ta' : 'ti');
          b.style.flexGrow = String(d);
          strip.appendChild(b);
          return b;
        });
        const playIt = async () => {
          for (let k = 0; k < p.length; k++) {
            bars[k].classList.add('now');
            sound.drum();
            stage.press(p[k] >= 1 ? 0 : 4);
            await a.wait(p[k] * beat);
            bars[k].classList.remove('now');
          }
        };
        for (let tries = 0; ; tries++) {
          talk('Hör zu.');
          controls();
          await a.wait(1100);
          await playIt();
          turn('Jetzt du!');
          const ok = await a.guard(new Promise(res => {
            const times = [];
            let timer = 0, idle = 0;
            const done = v => { clearTimeout(timer); clearTimeout(idle); noteHandler = null; res(v); };
            const finish = () => {
              if (times.length !== p.length) return done(false);
              // Verhältnisse vergleichen, das Tempo darf etwas frei sein
              const gaps = times.slice(1).map((t, k) => t - times[k]);
              const want = p.slice(0, -1);
              if (gaps.length === 1) return done(gaps[0] > p[0] * beat * 0.65 && gaps[0] < p[0] * beat * 1.6);
              const sg = gaps.reduce((x, y) => x + y, 0), sw = want.reduce((x, y) => x + y, 0);
              done(gaps.every((g, k) => Math.abs(Math.log(g / sg / (want[k] / sw))) < 0.28));
            };
            const tap = () => {
              clearTimeout(idle);
              times.push(performance.now());
              bars.forEach((b, k) => b.classList.toggle('hit', k < times.length));
              clearTimeout(timer);
              timer = setTimeout(finish, times.length >= p.length ? 500 : 2600);
            };
            noteHandler = tap;
            const d = button('🥁 Trommel', 'go huge', () => {});
            d.addEventListener('pointerdown', () => { sound.unlock(); sound.drum(); tap(); });
            d.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) { sound.drum(); tap(); } });
            controls(button('🔁 Nochmal hören', 'quiet', () => done(null)), d);
            idle = setTimeout(() => done(null), 12000);
            cleanups.push(() => { clearTimeout(timer); clearTimeout(idle); });
          }));
          controls();
          bars.forEach(b => b.classList.remove('hit'));
          if (ok === null) { tries--; continue; }
          if (ok) { stage.cheer(); talk(praise()); await a.wait(1200); break; }
          if (tries >= 2) { talk('Gut geübt! Wir machen weiter.'); await a.wait(1800); break; }
          talk('Fast! Ich mach es dir nochmal vor.');
          await a.wait(2000);
        }
      }
    },

    async fg(a) {
      await meet(a, 3, 'Links neben den Drillingen wohnt der Frosch. Er heißt F.');
      await meet(a, 4, 'Neben ihm die Schildkröte. Sie heißt G.');
      await echo(a, [0, 1, 2, 3, 4], 'Alle fünf Finger, die Treppe hinauf!');
      await echo(a, [4, 3, 2, 1, 0], 'Und hinunter.');
      await echo(a, [4, 2, 4, 2], 'Hörst du den Kuckuck?');
    },

    async awal(a) {
      await meet(a, 5, 'Platsch! Der große Wal. Er heißt A und wohnt rechts neben der Schildkröte.');
      talk('Für den Wal darf dein kleiner Finger einen Ausflug machen.');
      await a.wait(3200);
      await echo(a, [4, 5, 4], 'Schildkröte, Wal, Schildkröte.');
      await echo(a, [5, 5, 5, 5, 4], 'So klingt ein Stück von den Entchen.');
    },

    async hc(a) {
      await meet(a, 6, 'Rechts neben dem Wal wohnt die Krake. Sie heißt H.');
      await meet(a, 7, 'Ganz rechts wohnt das Schweinchen. Es ist wieder ein C, nur höher.');
      await echo(a, [5, 6, 7], 'Die letzten drei Stufen.');
      talk('Jetzt die ganze Tonleiter, alle acht Freunde!');
      for (let i = 0; i < 8; i++) { await waitNote(a, i); }
    }
  };

  function lesson(id) {
    activity('lesson:' + id, async a => {
      stage.hint([]);
      await LESSONS[id](a);
      noteHandler = null;
      award(id, 'done');
      controls();
      celebrate(a, 'Hurra! Du hast drei Sterne bekommen!', 3);
      await choose(a, [['🗺️ Weiter', 1, 'go'], ['Nochmal', 0, '']]).then(v => (v ? map() : lesson(id)));
    });
  }

  /* ================= Lieder ================= */
  const finger = n => Math.min(n + 1, 5);
  function renderPhrase(song, phrase, hidden) {
    const strip = $('strip');
    strip.hidden = false;
    strip.textContent = '';
    return phrase.map(x => {
      const d = el('span', 'note' + (hidden ? ' hidden' : ''));
      d.style.flexGrow = String(Math.max(0.6, x.d));
      d.style.setProperty('--c', NOTES[x.n].color);
      d.appendChild(el('b', '', hidden ? '?' : NOTES[x.n].name));
      if (song.fingers && !hidden) d.appendChild(el('em', '', String(finger(x.n))));
      d.appendChild(el('small', '', x.s.replace(/-$/, '‑')));
      strip.appendChild(d);
      return d;
    });
  }
  function mark(cells, k) {
    cells.forEach((c, j) => { c.classList.toggle('now', j === k); c.classList.toggle('done', j < k); });
    if (cells[k]) {
      const s = $('strip');
      s.scrollLeft = cells[k].offsetLeft - s.clientWidth / 2 + cells[k].clientWidth / 2;
    }
  }
  const starts = notes => { let t = 0; return notes.map(x => { const s = t; t += x.d; return s; }); };

  async function playPhrase(a, song, phrase, beatMs) {
    const cells = renderPhrase(song, phrase);
    const at = starts(phrase);
    const t0 = performance.now() + 250;
    stage.beads(() => {
      const beat = (performance.now() - t0) / beatMs;
      return phrase.map((x, k) => ({ n: x.n, at: at[k] - beat, len: x.d }));
    });
    await a.wait(250);
    for (let k = 0; k < phrase.length; k++) {
      mark(cells, k);
      stage.hint([phrase[k].n], null, true);
      show(phrase[k].n, Math.min(1.8, 0.45 + phrase[k].d * 0.4));
      await a.wait(t0 + (at[k] + phrase[k].d) * beatMs - performance.now());
    }
    stage.hint([]);
    stage.beads([]);
  }

  const heard = new Set();
  const resume = {}; // zuletzt geschaffte Zeile je Lied, nur für diese Sitzung

  function songMenu(id) {
    activity('song:' + id, async a => {
      const song = SONGS[id];
      renderPhrase(song, song.phrases[0]);
      talk(song.title + '. Erst zuhören, dann Schritt für Schritt.');
      const s = state.stars[id] || {};
      const nxt = !heard.has(id) && !s.step ? 'Anhören' : !s.step ? 'Schritt für Schritt' : !s.takt ? 'Im Takt' : !s.memory ? 'Auswendig' : '';
      const item = (icon, label, done, fn) => {
        const b = button('', 'mode' + (done ? ' got' : '') + (label === nxt ? ' next' : ''), () => fn(id));
        b.appendChild(el('span', 'ic', icon));
        b.appendChild(el('b', '', label + (done ? ' ★' : '')));
        return b;
      };
      controls(
        item('👂', 'Anhören', false, listen),
        item('🐌', 'Schritt für Schritt', s.step, x => stepPlay(x, false)),
        item('🥁', 'Im Takt', s.takt, taktMenu),
        item('🧠', 'Auswendig', s.memory, x => stepPlay(x, true))
      );
    });
  }

  const back = id => button('◀ Zurück', 'quiet', () => songMenu(id));

  function listen(id) {
    activity('listen:' + id, async a => {
      const song = SONGS[id];
      controls(back(id));
      heard.add(id);
      talk('Hör gut zu und sing mit!', true);
      for (const p of song.phrases) await playPhrase(a, song, p, 60000 / song.bpm);
      talk('Magst du es jetzt selbst probieren?');
      controls(back(id), button('🐌 Schritt für Schritt', 'go', () => stepPlay(id, false)));
    });
  }

  /* Vormachen – Nachmachen, Zeile für Zeile, ohne Zeitdruck */
  function stepPlay(id, memory) {
    activity('step:' + id, async a => {
      const song = SONGS[id];
      const beatMs = 60000 / song.bpm;
      const slot = id + (memory ? ':memory' : ':step');
      const first = resume[slot] || 0;
      const fromStart = () => button('⏮ Von vorn', 'quiet', () => { delete resume[slot]; stepPlay(id, memory); });
      talk(memory ? 'Jetzt aus dem Kopf! Wenn du überlegst, helfe ich dir.' : 'Erst spiele ich eine Zeile vor, dann du.');
      controls(back(id), first ? fromStart() : null);
      await a.wait(3000);
      for (let li = first; li < song.phrases.length; li++) {
        const p = song.phrases[li];
        const count = 'Zeile ' + (li + 1) + ' von ' + song.phrases.length;
        let again;
        do {
          again = false;
          if (!memory) {
            talk(count + '. Hör zu.', true);
            controls(back(id), li ? fromStart() : null);
            await playPhrase(a, song, p, beatMs * 1.15);
            await a.wait(300);
          }
          if (memory) talk(count, true); else turn('Jetzt du!');
          const cells = renderPhrase(song, p, memory);
          if (state.mode === 'show') {
            // Echtes Klavier ohne Mikrofon: einmal je Zeile bestätigen
            const got = await choose(a, [['✓ Zeile gespielt', 'ok', 'go big'], ['🔁', 'again', 'quiet'], ['◀', 'back', 'quiet']]);
            if (got === 'back') return songMenu(id);
            if (got === 'again') {
              again = true;
              if (memory) { controls(back(id)); await playPhrase(a, song, p, beatMs * 1.15); }
            }
          } else {
            let replayLine = () => {};
            const replay = button('🔁 Zeile', 'quiet', () => replayLine());
            for (let k = 0; k < p.length; k++) {
              mark(cells, k);
              const replaying = a.guard(new Promise(res => { replayLine = () => res('replay'); }));
              const got = await Promise.race([
                waitNote(a, p[k].n, { hidden: memory, finger: song.fingers ? finger(p[k].n) : 0, extra: [replay, back(id)] }),
                replaying
              ]);
              if (got === 'replay') {
                again = true;
                stopWait();
                stage.hint([]);
                if (memory) { controls(back(id)); await playPhrase(a, song, p, beatMs * 1.15); }
                break;
              }
              if (memory) {
                cells[k].classList.remove('hidden');
                cells[k].querySelector('b').textContent = NOTES[p[k].n].name;
              }
            }
          }
        } while (again);
        resume[slot] = li + 1 < song.phrases.length ? li + 1 : 0;
        mark([...$('strip').children], 99);
        controls(back(id));
        stage.cheer();
        talk(praise(), state.mode === 'mic');
        await a.wait(1400);
      }
      award(id, memory ? 'memory' : 'step');
      celebrate(a, memory ? 'Wow! Du kannst ' + song.title + ' auswendig!' : 'Du hast ' + song.title + ' gespielt! Ein Stern für dich.');
      controls(button('◀ Zum Lied', 'go', () => songMenu(id)), button('🗺️ Karte', '', map));
    });
  }

  function taktMenu(id) {
    activity('takt:' + id, async a => {
      renderPhrase(SONGS[id], SONGS[id].phrases[0]);
      talk(stage.is3D ? 'Drück, wenn die Perle auf dem Ring landet. Wie schnell?' : 'Drück, wenn die Taste leuchtet. Wie schnell?');
      const speed = await choose(a, [['🐢 Langsam', 0.6, 'go huge'], ['🐇 Flott', 1, 'go huge']]);
      takt(id, speed);
    });
  }

  function takt(id, speed) {
    activity('takt:' + id, async a => {
      const song = SONGS[id];
      const beatMs = 60000 / (song.bpm * speed);
      const all = [];
      let t = 0;
      song.phrases.forEach((p, li) => p.forEach((x, k) => { all.push({ n: x.n, d: x.d, at: t, li, k, hit: false }); t += x.d; }));
      const total = t;
      controls(back(id));
      let line = 0;
      let cells = renderPhrase(song, song.phrases[0]);
      const lead = song.meter || 4;
      let stray = 0;
      const t0 = performance.now() + 600 + lead * beatMs;
      const beatNow = () => (performance.now() - t0) / beatMs;
      stage.beads(() => {
        const b = beatNow();
        return all.filter(x => !x.hit && x.at - b < 6 && x.at + x.d - b > -0.3).map(x => ({ n: x.n, at: x.at - b, len: x.d }));
      });
      const window_ = Math.max(330, beatMs * 0.45);
      noteHandler = (i, black, source) => {
        if (black) return;
        // Das Mikrofon meldet etwas verspätet
        const now = performance.now() - (source === 'mic' ? 180 : 0);
        let best = null, dist = window_;
        all.forEach(x => {
          let d = now - (t0 + x.at * beatMs);
          if (!stage.is3D && d > 0) d = Math.max(0, d - 450);
          d = Math.abs(d);
          if (!x.hit && x.n === i && d <= dist) { best = x; dist = d; }
        });
        if (best) {
          best.hit = true;
          if (best.li === line) cells[best.k].classList.add('done');
        } else if (beatNow() > -0.5) stray++;
      };
      const counts = lead === 3 ? ['Eins', 'zwei', 'drei'] : ['Eins', 'zwei', 'drei', 'los!'];
      talk('Achtung …', true);
      await a.wait(600);
      for (let c = 0; c < lead; c++) {
        talk(counts[c], true);
        sound.click(c === 0);
        await a.wait(beatMs);
      }
      talk('Du schaffst das!', true);
      let idx = -1, beatCount = -1;
      while (beatNow() < total + 0.8) {
        const b = beatNow();
        while (idx + 1 < all.length && all[idx + 1].at <= b + 0.05) {
          idx++;
          const x = all[idx];
          if (x.li !== line) { line = x.li; cells = renderPhrase(song, song.phrases[line]); }
          cells.forEach((c, j) => c.classList.toggle('now', j === x.k));
          $('strip').scrollLeft = cells[x.k].offsetLeft - $('strip').clientWidth / 2;
          stage.hint([x.n], null, true);
        }
        if (Math.floor(b) !== beatCount) {
          beatCount = Math.floor(b);
          document.body.classList.toggle('beat');
          // Klick nur, wenn das Mikrofon nicht mithört
          if (state.mode !== 'mic') sound.click(false);
        }
        await a.wait(25);
      }
      noteHandler = null;
      const hits = all.filter(x => x.hit).length;
      // Wildes Klimpern zählt nicht als Takt
      const wild = stray > all.length * 0.6;
      const good = state.mode === 'show' || (hits / all.length >= 0.5 && !wild);
      if (good) award(id, 'takt');
      const unit = stage.is3D ? ' Perlen' : ' Töne';
      const msg = state.mode === 'show' ? 'Du hast bis zum Ende durchgehalten! Stern für dich.'
        : good ? 'Toll im Takt! ' + hits + ' von ' + all.length + unit + ' gefangen.'
          : wild ? (stage.is3D ? 'Drück nur, wenn eine Perle landet. Noch einmal?' : 'Drück nur, wenn eine Taste leuchtet. Noch einmal?')
            : 'Du hast ' + hits + unit + ' gefangen. Probier es langsam noch einmal!';
      if (good) celebrate(a, msg); else { stage.hint([]); stage.beads([]); talk(msg); }
      controls(button('🔁 Nochmal', 'go', () => taktMenu(id)), button('◀ Zum Lied', '', () => songMenu(id)), button('🗺️ Karte', '', map));
    });
  }

  /* ================= Spielplatz ================= */
  function freePlay() {
    activity('free', async a => {
      stage.glide = true;
      talk('Spiel, was du willst! Mit dem roten Knopf merke ich mir dein eigenes Lied.');
      let rec = null, tape = [], playing = false;
      const paint = () => {
        if (playing) { controls(el('span', 'digit', '♪')); return; }
        controls(
          button(rec ? '⏹ Fertig' : '⏺ Aufnehmen', rec ? 'go' : 'rec', () => {
            if (rec) { rec = null; talk(tape.length ? 'Schön! Willst du dein Lied hören?' : 'Da war noch kein Ton.'); }
            else { rec = performance.now(); tape = []; talk('Ich höre zu. Erfinde dein Lied!', true); sound.hush(); }
            paint();
          }),
          !rec && tape.length ? button('▶ Mein Lied', 'go', async () => {
            playing = true;
            paint();
            try {
              const start = performance.now();
              for (const n of tape) {
                await a.wait(Math.max(0, n.t - (performance.now() - start)));
                sound.tone(n.black ? window.TZ.BLACKS[n.i].freq : NOTES[n.i].freq);
                stage.press(n.i, n.black);
              }
              await a.wait(600);
            } catch (e) { if (e === CANCEL) return; throw e; }
            playing = false;
            paint();
          }) : null
        );
      };
      noteHandler = (i, black) => {
        if (playing || !rec || tape.length >= 200) return;
        if (!tape.length) rec = performance.now();
        tape.push({ i, black, t: performance.now() - rec });
      };
      paint();
    });
  }

  function parrot() {
    activity('parrot', async a => {
      talk('Ich bin der Papagei. Ich spiele etwas vor, und du plapperst es nach!');
      await a.wait(4200);
      let len = 2, fails = 0, range = 3;
      let seq = null;
      for (;;) {
        if (!seq) {
          seq = [];
          for (let k = 0; k < len; k++) seq.push(Math.floor(Math.random() * range));
        }
        controls();
        talk('Hör zu …', true);
        await a.wait(700);
        // Ohren zuerst: nur beim ersten Fehlversuch mit Augen helfen
        for (const n of seq) {
          if (fails) stage.hint([n]);
          tone(n, { len: 0.8 });
          if (fails) stage.press(n);
          await a.wait(620);
          stage.hint([]);
        }
        talk('Du! Das erste ist ' + NOTES[seq[0]].akk.replace(/^(den|die|das) /, NOTES[seq[0]].art + ' ') + '.', true);
        if (state.mode !== 'mic') sound.say('Du!');
        const ok = await a.guard(new Promise(res => {
          let k = 0;
          controls(button('🔁 Nochmal hören', 'quiet', () => res(null)));
          if (state.mode === 'show') controls(button('🔁 Nochmal hören', 'quiet', () => res(null)), button('✓ Gespielt!', 'go', () => res(true)));
          noteHandler = (i, black) => {
            if (black) return;
            if (i !== seq[k]) { stage.wobble(i); res(false); }
            else if (++k === seq.length) res(true);
          };
        }));
        noteHandler = null;
        if (ok === null) continue;
        if (ok) {
          stage.cheer();
          if (len > state.record) { state.record = len; save(); }
          talk(praise() + ' ' + len + ' Töne nachgeplappert!');
          len = Math.min(6, len + 1);
          if (len >= 4) range = 5;
          seq = null;
          fails = 0;
        } else {
          fails++;
          if (fails >= 3 && len > 2) { len--; seq = null; fails = 0; talk('Wir machen es ein bisschen kürzer.'); }
          else talk('Fast! Hör nochmal.');
        }
        await a.wait(1800);
      }
    });
  }

  /* ================= Elternecke ================= */
  function parents() {
    leave();
    current = 'parents';
    const c = openOverlay('sheet');
    c.appendChild(el('h2', '', 'Für Erwachsene'));
    const tips = [
      'Kurz und oft: 5 bis 10 Minuten am Tag reichen.',
      'Reihenfolge je Lied: anhören und mitsingen, Zeile für Zeile, im Takt, auswendig.',
      'Klebt bunte Punkte in den Farben der Tiere auf die Tasten eures Klaviers: C rot, D orange, E gelb, F grün, G türkis, A blau, H lila, hohes C rosa.',
      'Das C liegt links neben einer Zweiergruppe schwarzer Tasten. Hat euer Klavier mehr Tasten, nehmt ein C in der Mitte.',
      'Lobt das Probieren, nicht nur das Richtige. Falsche Töne gehören zum Lernen.',
      'Runde Finger wie über einem kleinen Ball, Handgelenk locker.',
      'Kein Ton? Prüft den Stummschalter und die Lautstärke.',
      'Mit Mikrofon: Pling hört erst zu, wenn oben rechts „Ich höre!“ steht.'
    ];
    const ul = el('ul');
    tips.forEach(t => ul.appendChild(el('li', '', t)));
    c.appendChild(ul);
    c.appendChild(el('h3', '', 'Einstellungen'));
    const modeName = { mic: 'Mikrofon hört zu', show: 'App zeigt nur', screen: 'Bildschirm' }[state.mode] || 'noch nicht gewählt';
    c.appendChild(el('p', '', 'Spielart: ' + modeName + '. Papagei-Rekord: ' + state.record + ' Töne.'));
    c.appendChild(button('🔊 Ton testen', '', () => {
      [0, 2, 4, 7].forEach((n, k) => tone(n, { delay: k * 0.25 }));
      sound.say('Hörst du mich?');
    }));
    c.appendChild(el('p', 'fine', 'Nichts zu hören? Stummschalter aus, Lautstärke hoch, Kopfhörer und Bluetooth prüfen. Sonst den Link direkt im Browser öffnen.'));
    c.appendChild(button('Spielart ändern', '', () => setup()));
    if (state.mode === 'mic') c.appendChild(button('Klavier neu einlernen', '', () => calibrate()));
    c.appendChild(button(state.voice ? 'Vorlesestimme: an' : 'Vorlesestimme: aus', '', b => {
      state.voice = !state.voice;
      save();
      sound.setVoice(state.voice);
      b.textContent = state.voice ? 'Vorlesestimme: an' : 'Vorlesestimme: aus';
    }));
    let sure = false;
    c.appendChild(button('Alle Sterne löschen', 'quiet', b => {
      if (!sure) { sure = true; b.textContent = 'Wirklich löschen? Noch einmal tippen.'; return; }
      state.stars = {};
      state.record = 0;
      save();
      totals();
      b.textContent = 'Gelöscht';
    }));
    c.appendChild(el('p', 'fine', 'Sterne und Klavier-Klang bleiben nur in diesem Browser. Das Mikrofon nimmt nichts auf und sendet nichts.'));
    c.appendChild(document.createElement('claude-share'));
    c.appendChild(button('Fertig', 'go big', goHome));
  }

  /* Elternknopf: zwei Sekunden halten */
  (function () {
    const b = $('parents');
    let t = 0;
    const start = () => {
      b.classList.add('holding');
      clearTimeout(t);
      t = setTimeout(() => { b.classList.remove('holding'); sound.unlock(); parents(); }, 1500);
    };
    const stop = () => { b.classList.remove('holding'); clearTimeout(t); };
    b.addEventListener('pointerdown', start);
    ['pointerup', 'pointerleave', 'pointercancel'].forEach(e => b.addEventListener(e, stop));
    b.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) start(); });
    b.addEventListener('keyup', stop);
    b.addEventListener('contextmenu', e => e.preventDefault());
  })();

  $('home').addEventListener('click', () => { sound.unlock(); goHome(); });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) sound.hush();
    else if (current !== 'start') sound.context();
  });

  totals();
  startScreen();
})();
