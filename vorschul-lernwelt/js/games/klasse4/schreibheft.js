/* ==========================================================================
   Spiel „Mein Schreibheft“ (Klasse 4, Deutsch): eigene Texte planen, schreiben und überarbeiten. Ruhige Übung, eine Runde = eine Sitzung mit drei Schritten.
   Daten: heft-daten.js, Ablauf, Hinweise und Speicher: heft-kern.js (LT.k4.heft). Schreibfeld: _schreibfeld.js. Aussehen: css/k4-schreiben.css, Klassen .sh-*.

   Mappe → Textsorte → Thema → Stichpunkte → Ordnen und Wörter → drei Abschnitte → Lesen und Ziel → Hinweise → Rückblick → Umschlag → Regal
   - Welcher Schritt dran ist, steht im Text selbst. Eine Aufgabe der Runde ist ein mit „Weiter“ beendeter Schritt.
   - Wird ein Text fertig oder ist die Zeit für heute um, endet die Runde nach diesem Schritt (R.schluss): Die übrigen Aufgaben lösen sich sofort auf.
   - ctx.round = { id, sorte, thema, neu: noch nichts gespeichert, schritt (nur dafür gebraucht), getan: [erledigte Schritte], schluss }. Der Text selbst steht nie im Zwischenstand der Runde.
   - Bewertet wird nichts, auch nicht die Länge. Texte der Kinder werden nur als Text angezeigt (el(…, text), value), nie als HTML.
   Dazu hier: H.elternkarte() (Elternbereich, nur lesen) und H.sichereDatei(text) (Textdatei).
   ========================================================================== */
(function () {
  'use strict';
  const LT = window.LT;
  const U = LT.util;
  const el = U.el;
  const K = LT.k4;
  const H = K.heft;
  const D = H.D;
  const T = D.TEXT;
  const ID = 'schreibheft';

  const btn = (cls, on, attrs, ...kids) => el('button' + cls, Object.assign({ type: 'button', on: { click: on } }, attrs || {}), ...kids);
  const loese = (ctx, b) => { ctx.testSolve(() => b.click()); ctx.markTest(b); };
  const datum = (t) => new Date(t).toLocaleDateString('de-DE', { day: 'numeric', month: 'long', year: 'numeric' });
  const zeitUm = () => !!(LT.app && LT.app.remainingSeconds && LT.app.remainingSeconds() <= 0);
  /** iPad quer: Plan und Wörter stehen dauerhaft links */
  const breit = () => !!window.matchMedia && window.matchMedia('(orientation: landscape) and (min-width: 900px) and (min-height: 501px)').matches;

  let lauf = null; // { R, b, felder, getippt, feld } der laufenden Runde
  let nochmal = null; // { opts, kind, id, sorte, thema }: „Nochmal“ macht beim selben Text weiter
  let heute = null; // { getan, sorte, thema } für den Satz am Rundenende

  /* ---------------- Rahmen der Bildschirme ---------------- */
  function felderWeg(G) { G.felder.splice(0).forEach((f) => f.weg()); G.feld = null; G.stand = null; }
  /** Neuer Bildschirm in der Bühne; fertig (Promise) löst sich mit ende(wert) auf, aber nur, solange das Spiel läuft. */
  function schirm(G, node, hinweis) {
    const ctx = G.ctx;
    felderWeg(G);
    U.clear(ctx.stage);
    ctx.stage.classList.add('scroll');
    node.classList.add('sf-rahmen'); // beim Tippen unten Platz für die Tastatur, sonst rollt das Feld nicht nach oben
    ctx.stage.appendChild(node);
    ctx.stage.scrollTop = 0;
    if (hinweis) ctx.setInstruction(hinweis); // nur auf den Lautsprecher, nichts wird von selbst vorgelesen
    K.settle(node, 400); // Doppeltippen auf den vorigen Knopf trifft nicht den neuen Bildschirm
    let ende;
    const fertig = new Promise((r) => { ende = (v) => { if (ctx.active) r(v); }; });
    return { fertig, ende };
  }
  /** Schreibfeld für ein Feld des Texts */
  function schreibfeld(G, feld, o) {
    const b = G.b;
    const f = K.feld(Object.assign({ wert: b.wert(feld), max: b.max(feld) }, o, {
      onInput(text) {
        G.getippt = Date.now(); G.feld = f;
        const r = b.tippe(feld, text);
        if (o.onInput) o.onInput(text, r);
      },
    }));
    f.name = feld;
    f.feld.addEventListener('blur', () => { if (G.b === b) b.sichere(); });
    G.felder.push(f);
    return f;
  }

  /** Download als Textdatei: gleicher Weg wie die Sicherung im Elternbereich */
  H.sichereDatei = function (text) {
    const name = String(text.anzeige || 'Text').toLowerCase().replace(/[^a-z0-9äöüß]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'text';
    const a = el('a', { href: URL.createObjectURL(new Blob([H.alsDatei(text)], { type: 'text/plain;charset=utf-8' })), download: name + '.txt' });
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  };
  function speicherwarnung(b, nachher) {
    return el('div.sh-warn', { role: 'alert' }, el('p', T.speicher), el('div.sh-reihe',
      btn('.ss-go.is-leise.sh-klein', () => H.sichereDatei(b.stand()), { 'data-act': 'datei' }, 'Als Textdatei sichern'),
      btn('.ss-go.is-leise.sh-klein', () => { b.sichere(); nachher(); }, { 'data-act': 'sichern' }, 'Noch einmal versuchen')));
  }

  /** Kopf eines Schritts: Weg (antippbar) und Zeile „Mitte · 2 von 3“; dazu Platz für „Zeit um“ und „Speicher voll“ */
  function kopf(G, s, sch) {
    const st = s.stand, namen = D.SITZUNGEN.map((x) => x.name).concat('Fertig');
    const weg = btn('.sh-weg', () => schrittliste(G, s, sch()), { 'data-act': 'weg', 'aria-label': `Schritt ${st.zeile}, ${st.sitzungName}. Alle Schritte zeigen` },
      el('span.sh-etappen', namen.map((n, i) => el('span.sh-etappe' + (i < st.sitzung ? '.is-fertig' : i === st.sitzung ? '.is-jetzt' : ''), n))),
      el('span.sh-zeile', st.zeile, el('span.sh-pfeil', { 'aria-hidden': 'true' }, '▾')));
    const melde = el('div.sh-melde'), node = el('div.sh-kopf', weg, melde);
    G.stand = { melde, node, zeit: false, warn: false };
    pruefeStand(G); // die Meldung kann schon jetzt fällig sein (Zeit um und „Ändern“, Speicher voll und „Weiter“)
    return node;
  }
  /** Handy quer beim Tippen: dieselbe Meldung kurz neben den Zeichentasten */
  function kurzmeldung(S) { if (S.kurz) S.kurz.textContent = S.warn ? 'Der Speicher ist voll.' : S.zeit ? 'Die Zeit ist um. Schreib den Satz noch fertig.' : ''; }
  /** Jede Sekunde: gespeichert? Zeit um? Das Feld behält dabei Fokus und Schreibmarke. */
  function pruefeStand(G) {
    const S = G.stand, b = G.b;
    if (!S || !b) return;
    if (!b.gespeichert() && Date.now() - G.getippt > 5000 && Date.now() - (G.versucht || 0) > 5000) { G.versucht = Date.now(); b.sichere(); }
    const warn = !b.gespeichert() && Date.now() - G.getippt > 4000 && !!G.versucht;
    if (zeitUm() !== S.zeit || warn !== S.warn) {
      S.zeit = zeitUm(); S.warn = warn;
      U.clear(S.melde);
      if (S.zeit) S.melde.appendChild(el('p.sh-zeit', { role: 'status' }, warn ? T.zeitVoll : G.felder.length ? T.zeit : T.zeitSonst));
      if (warn) S.melde.appendChild(speicherwarnung(b, () => pruefeStand(G)));
      S.node.classList.toggle('hat-meldung', S.zeit || warn);
      kurzmeldung(S);
      if (S.neu && (S.zeit || warn)) S.neu();
      if (G.feld) G.feld.zeige();
    }
    if (S.gespeichert) S.gespeichert.textContent = warn ? '' : b.gespeichert() && G.getippt ? 'Gespeichert' : '';
  }
  /** Alle Schritte: zurück zu früheren ist jederzeit möglich */
  function schrittliste(G, s, sch) {
    const zu = () => ov.remove();
    const gehe = (n) => { zu(); if (!G.ctx.active || n === s.schritt) return; G.b.geheZu(n); sch.ende('neu'); };
    const liste = D.SITZUNGEN.map((si, i) => el('div.sh-gruppe', el('h3', si.name), [0, 1, 2].map((n) => i * 3 + n).filter((n) => n > 0).map((n) => {
      const x = H.schritt(n, s.sorte, s.thema);
      return btn('.sh-schritt' + (n === s.schritt ? '.is-jetzt' : ''), () => gehe(n), { 'data-schritt': n, 'aria-current': n === s.schritt ? 'step' : null }, x.name);
    })));
    const ov = LT.ui.overlay([el('h2', 'Alle Schritte'), el('div.sh-liste', liste), el('div.sh-reihe',
      btn('.ss-go.is-leise', () => { zu(); G.b.sichere(); sch.ende('mappe'); }, { 'data-act': 'mappe' }, 'Zur Mappe'),
      btn('.ss-go', zu, { 'data-act': 'zu' }, 'Hier bleiben'))], { className: 'sh-ov', cancel: zu });
    G.ov = ov;
  }

  /* ---------------- Mappe ---------------- */
  const farbe = (t) => D.FARBEN[(t.umschlag || [5, 0])[0]][1];
  const zeichen = (t) => D.ZEICHEN[(t.umschlag || [5, 0])[1]];

  /** Rückfrage und Löschen. → true, wenn der Text weg ist */
  async function loesche(t) {
    if (!(await LT.ui.ask('„' + t.anzeige + '“: ' + T.loeschen, { yes: 'Löschen', no: 'Behalten', danger: true }))) return false;
    const ok = H.loesche(t), z = LT.fokus.zwischenstand.lesen(ID);
    if (ok && z && z.runde && z.runde.id === t.id) LT.fokus.zwischenstand.verwerfen(ID);
    if (!ok) LT.ui.toast('Der Text ist noch da. Vielleicht wurde gerade an einem anderen Gerät daran geschrieben.', 4500, { say: false });
    return ok;
  }
  const oeffne = (id) => H.offen().filter((b) => b.id === id && b.kind === LT.store.profile())[0] || H.blatt({ id });

  /** → { b, neu } mit dem geöffneten Text; null, wenn das Spiel verlassen wurde */
  async function mappe(G) {
    while (G.ctx.active) {
      const w = await mappeSchirm(G);
      if (w.k === 'auf') { const b = oeffne(w.id); if (b) return { b, neu: false }; }
      if (w.k === 'neu') { const r = await neuerText(G); if (r) return r; }
      if (w.k === 'buch' && await buch(G, w.id) === 'auf') { const b = oeffne(w.id); if (b) { b.geheZu(6); return { b, neu: false }; } }
    }
    return null;
  }
  function mappeSchirm(G) {
    const M = H.mappe(), verloren = H.offen().filter((b) => b.kind === LT.store.profile() && !b.gespeichert());
    const leer = !M.zahl;
    let sch = null;
    const eintrag = (t, gross) => el('div.sh-eintrag' + (gross ? '.is-gross' : ''),
      btn('.sh-auf', () => sch.ende({ k: 'auf', id: t.id }), { 'data-text': t.id }, U.emoji(t.icon),
        el('span.sh-auf-t', gross ? el('small.sh-weiter', 'Weiterschreiben') : null, el('b', t.anzeige), el('small', t.sorteName + ', ' + t.stand.sitzungName + ': ' + t.stand.zeile))),
      btn('.sh-mehr', async () => { if (await loesche(t)) sch.ende({ k: '' }); }, { 'data-weg': t.id, 'aria-label': '„' + t.anzeige + '“ löschen' }, U.emoji('🗑️')));
    const neu = btn('.ss-go.sh-neu' + (M.weiter ? '.is-leise' : ''), () => sch.ende({ k: 'neu' }), { 'data-act': 'neu', disabled: !!M.voll }, 'Neuer Text');
    const box = el('div.sh-wrap.sh-mappe',
      el('h2.k4-pick-title', 'Mein Schreibheft'),
      verloren.map((b) => speicherwarnung(b, () => { if (b.gespeichert()) sch.ende({ k: '' }); })),
      leer ? el('div.sh-info', el('p', 'Hier entstehen deine eigenen Texte: Du planst, schreibst und überarbeitest sie, jedes Mal ein Stück.'), el('p', T.eltern), el('p', T.ehrlich), el('p', T.adresse)) : null,
      M.weiter ? eintrag(M.weiter, true) : null,
      M.voll ? el('p.sh-info', M.voll) : null,
      el('div.sh-reihe', neu),
      M.angefangen.length > 1 ? el('section.sh-teil', el('h3', 'Angefangen'), M.angefangen.slice(1).map((t) => eintrag(t))) : null,
      M.fertig.length ? el('section.sh-teil', el('h3', 'Dein Regal'), el('div.sh-regal', M.fertig.map((t) =>
        btn('.sh-ruecken', () => sch.ende({ k: 'buch', id: t.id }), { 'data-buch': t.id, style: { background: farbe(t) }, 'aria-label': t.anzeige + ', ' + t.sorteName + ', lesen' },
          U.emoji(zeichen(t)), el('span', H.kurz(t.anzeige, 28)))))) : null,
      leer ? null : el('p.sh-fuss', T.eltern + ' ' + T.adresse));
    sch = schirm(G, box, M.weiter ? 'Schreib weiter oder beginne einen neuen Text.' : 'Beginne einen neuen Text.');
    loese(G.ctx, M.weiter ? box.querySelector('.sh-auf') : M.voll ? box.querySelector('.sh-ruecken') : neu);
    return sch.fertig;
  }

  /* ---------------- Ein fertiges Buch lesen ---------------- */
  function umschlagbild(t, klein) {
    const von = LT.progress.name();
    return el('div.sh-umschlag' + (klein ? '.is-klein' : ''), { style: { background: farbe(t) } }, el('b', t.anzeige), U.emoji(zeichen(t)), el('span', t.sorteName + (von ? ' von ' + von : '')));
  }
  function buch(G, id) {
    const t = H.lies(id);
    if (!t) return Promise.resolve('');
    let seite = 0, seiten = 1, sch = null;
    const deckel = umschlagbild(t);
    const text = el('div.sh-buchtext', t.teile.filter((x) => x.trim()).map((x) => el('p', x.trim())), t.gelungen.trim() ? el('p.sh-gelungen', 'Das ist mir gelungen: ' + t.gelungen.trim()) : null);
    const blatt = el('div.sh-buchseite', { tabindex: '0', 'aria-label': 'Text' }, text), nr = el('span.sh-nr', { 'aria-live': 'polite' });
    const vor = btn('.ss-go.sh-blaettern', () => zeige(seite + 1), { 'data-act': 'vor', 'aria-label': 'Weiterblättern' }, '▶'), zur = btn('.ss-go.is-leise.sh-blaettern', () => zeige(seite - 1), { 'data-act': 'zurueck', 'aria-label': 'Zurückblättern' }, '◀');
    // Der Text läuft in Spalten von genau einer Seite Breite; geblättert wird durch Verschieben des Ausschnitts
    const schritt = () => blatt.clientWidth + 40;
    function zeige(n) {
      blatt.hidden = false;
      text.style.columnWidth = blatt.clientWidth + 'px';
      seiten = Math.max(1, Math.round((text.scrollWidth + 40) / schritt()));
      seite = Math.max(0, Math.min(seiten, n));
      deckel.hidden = seite > 0; blatt.hidden = seite === 0;
      if (seite) blatt.scrollLeft = (seite - 1) * schritt();
      nr.textContent = seite ? 'Seite ' + seite + ' von ' + seiten : 'Umschlag';
      zur.disabled = !seite; vor.disabled = seite === seiten;
    }
    const regal = btn('.ss-go.is-leise.sh-klein', () => sch.ende(''), { 'data-act': 'regal' }, 'Zum Regal');
    const box = el('div.sh-wrap.sh-lesen', el('div.sh-buch', deckel, blatt), el('div.sh-reihe.sh-blaetterreihe', zur, nr, vor),
      el('div.sh-reihe', regal, btn('.ss-go.is-leise.sh-klein', () => sch.ende('auf'), { 'data-act': 'daran' }, 'Weiter daran arbeiten'),
        btn('.ss-go.is-leise.sh-klein', async () => { if (await loesche(t)) sch.ende(''); }, { 'data-weg': t.id }, 'Löschen')));
    sch = schirm(G, box, 'Blättere mit den Pfeilen.');
    zeige(0);
    G.ctx.listen(window, 'resize', () => { if (box.isConnected) zeige(seite); });
    G.ctx.testSolve(() => (vor.disabled ? regal : vor).click());
    return sch.fertig;
  }

  /* ---------------- Neuer Text: Textsorte und Thema ---------------- */
  async function neuerText(G) {
    let sorte = '';
    while (G.ctx.active) {
      if (!sorte) { sorte = await sorteWahl(G); if (!sorte) return null; }
      const thema = await themaWahl(G, sorte);
      if (!thema) { sorte = ''; continue; }
      const b = H.blatt({ sorte, thema });
      if (b) return { b, neu: true };
      return null; // Heft voll: Die Mappe sagt es
    }
    return null;
  }
  function sorteWahl(G) {
    let sch = null;
    const karten = Object.keys(D.SORTEN).map((k) => btn('.sh-karte', () => sch.ende(k), { 'data-sorte': k }, U.emoji(D.SORTEN[k].icon), el('span', el('b', D.SORTEN[k].name), el('small', D.SORTEN[k].kurz))));
    const box = el('div.sh-wrap', el('h2.k4-pick-title', 'Was möchtest du schreiben?'), el('div.sh-karten.n4', karten), el('div.sh-reihe', btn('.ss-go.is-leise.sh-klein', () => sch.ende(''), { 'data-act': 'zurueck' }, 'Zur Mappe')));
    sch = schirm(G, box, 'Was möchtest du schreiben?');
    loese(G.ctx, karten[0]);
    return sch.fertig;
  }
  function themaWahl(G, sorte) {
    let sch = null, blatt = 0;
    const liste = el('div.sh-karten');
    const male = () => {
      U.clear(liste);
      H.themen(sorte, blatt).forEach((x) => liste.appendChild(btn('.sh-karte', () => sch.ende(x.thema), { 'data-thema': x.thema }, el('span', el('b', x.titel), el('small', x.anregung)))));
    };
    male();
    const eigen = sorte === 'bes' ? [['e.anl', 'Eigene Anleitung'], ['e.bes', 'Eigene Beschreibung']] : [['e', 'Eigenes Thema']];
    const box = el('div.sh-wrap', el('h2.k4-pick-title', D.SORTEN[sorte].name + ': Worum soll es gehen?'), sorte === 'bri' ? el('p.sh-info', T.brief) : null, liste,
      el('div.sh-reihe', btn('.ss-go.is-leise.sh-klein', () => { blatt++; male(); }, { 'data-act': 'andere' }, 'Andere Themen'), eigen.map(([k, n]) => btn('.ss-go.is-leise.sh-klein', () => sch.ende(k), { 'data-thema': k }, n)),
        btn('.ss-go.is-leise.sh-klein', () => sch.ende(''), { 'data-act': 'zurueck' }, 'Zurück')));
    sch = schirm(G, box, 'Worum soll es gehen?');
    G.ctx.testSolve(() => liste.firstChild.click());
    return sch.fertig;
  }

  /* ---------------- Planen ---------------- */
  /** „Weiter“ mit einer Rückfrage bei leerem Feld */
  function weiterKnopf(G, sch, text) {
    let busy = false;
    const k = btn('.ss-go.sh-weiter', async () => {
      if (busy || !G.ctx.active) return;
      busy = true;
      const r = G.b.weiter();
      if (r.frage) {
        if (!(await LT.ui.ask(r.frage, { yes: 'Trotzdem weiter', no: 'Hier bleiben' })) || !G.ctx.active) { busy = false; return; }
        G.b.weiter(true);
      }
      sch().ende('weiter');
    }, { 'data-act': 'weiter' }, text || 'Weiter');
    return k;
  }
  const fuelle = (G, was) => { was.forEach(([f, text]) => { if (!f.wert().trim()) f.setze(text); }); };

  function planSchirm(G, s) {
    let sch = null;
    const felder = H.planFelder(s.sorte, s.thema), th = H.thema(s.sorte, s.thema);
    if (th.eigen) felder.unshift({ feld: 'titel', frage: 'Wie heißt dein Thema?', name: 'Thema' });
    const weiter = weiterKnopf(G, () => sch);
    const box = el('div.sh-wrap');
    sch = schirm(G, box, 'Notiere Stichpunkte. Ganze Sätze brauchst du hier noch nicht.');
    const gebaut = felder.map((p, i) => {
      const f = schreibfeld(G, p.feld, { zeilen: 1, hilfe: p.frage, platz: p.name, onEnter: () => { if (gebaut[i + 1]) gebaut[i + 1].fokus(); else f.zu(); } });
      return f;
    });
    [kopf(G, s, () => sch), el('p.sh-frage', el('b', th.eigen ? D.SORTEN[s.sorte].name : th.titel), el('span', ' Notiere Stichpunkte. Ganze Sätze brauchst du hier noch nicht.' + (th.frage ? ' ' + th.frage : ''))),
      el('div.sh-plan', felder.map((p, i) => el('div.sh-planfeld', { 'data-feld': p.feld }, el('div.sh-planfrage', p.frage), gebaut[i].node))), el('div.ss-knoepfe', weiter)].forEach((n) => box.appendChild(n));
    G.ctx.testSolve(() => { fuelle(G, gebaut.map((f, i) => [f, 'Stichpunkt ' + (i + 1)])); weiter.click(); });
    return sch.fertig;
  }

  function ordnenSchirm(G, s) {
    let sch = null, folge = s.folge.slice(), woerter = s.woerter.slice(), klappe = 0;
    const namen = H.planFelder(s.sorte, s.thema), liste = el('ol.sh-ordnen'), w = el('div.sh-woerter'), tabs = el('div.sh-tabs', { role: 'group', 'aria-label': 'Wortgruppen' }), zahl = el('p.sh-hinweis', { 'aria-live': 'polite' });
    const maleListe = () => {
      U.clear(liste);
      const da = folge.filter((i) => s.plan[i].trim());
      const tausche = (i, j) => { const a = folge.indexOf(i), c = folge.indexOf(j); folge[a] = j; folge[c] = i; G.b.setze({ folge }); maleListe(); };
      da.forEach((i, n) => liste.appendChild(el('li.sh-stich', { 'data-p': i }, el('span.sh-stich-t', el('small', namen[i].name), s.plan[i].trim()),
        btn('.sh-pfeilknopf', () => tausche(i, da[n - 1]), { disabled: !n, 'data-act': 'hoch', 'aria-label': namen[i].name + ' nach oben' }, '▲'),
        btn('.sh-pfeilknopf', () => tausche(i, da[n + 1]), { disabled: n === da.length - 1, 'data-act': 'runter', 'aria-label': namen[i].name + ' nach unten' }, '▼'))));
      if (!da.length) liste.appendChild(el('li.sh-leer', 'Dein Plan ist noch leer.', btn('.ss-go.is-leise.sh-klein', () => { G.b.geheZu(1); sch.ende('neu'); }, { 'data-act': 'zumplan' }, 'Zu den Stichpunkten')));
    };
    const maleWoerter = () => {
      U.clear(tabs); U.clear(w);
      D.SORTEN[s.sorte].woerter.forEach((k, i) => tabs.appendChild(btn('.sh-tab' + (i === klappe ? '.is-an' : ''), () => { klappe = i; maleWoerter(); }, { 'aria-pressed': i === klappe ? 'true' : 'false' }, k[0])));
      const voll = woerter.length >= H.GRENZEN.wortZahl;
      D.SORTEN[s.sorte].woerter[klappe][1].forEach((x) => {
        const an = woerter.indexOf(x) >= 0;
        w.appendChild(btn('.sh-wort' + (an ? '.is-an' : ''), () => { woerter = an ? woerter.filter((y) => y !== x) : woerter.concat(x); G.b.setze({ woerter }); maleWoerter(); }, { 'data-wort': x, 'aria-pressed': an ? 'true' : 'false', disabled: !an && voll }, x));
      });
      zahl.textContent = woerter.length ? 'Gemerkt: ' + woerter.join(', ') + (voll ? '. Mehr als sechs passen nicht auf den Zettel.' : '') : 'Such dir 3 bis 6 Wörter aus, die du benutzen möchtest.';
    };
    const weiter = weiterKnopf(G, () => sch);
    const box = el('div.sh-wrap.sh-weit');
    sch = schirm(G, box, 'Bring deine Stichpunkte in die richtige Reihenfolge und such dir Wörter aus.');
    maleListe(); maleWoerter();
    [kopf(G, s, () => sch), el('div.sh-zwei', el('section.sh-teil', el('h3', 'In welcher Reihenfolge erzählst du?'), liste), el('section.sh-teil', el('h3', 'Wörter für deinen Text'), zahl, tabs, w)), el('div.ss-knoepfe', weiter)].forEach((n) => box.appendChild(n));
    if (s.sorte !== 'erz') box.querySelector('h3').textContent = 'In welcher Reihenfolge schreibst du es auf?';
    loese(G.ctx, weiter);
    return sch.fertig;
  }

  /* ---------------- Schreiben ---------------- */
  /** Wort an der Schreibmarke einsetzen, mit Abständen, wo welche fehlen */
  function einsetzen(f, wort) {
    const t = f.feld, a = f.marke[0], e = f.marke[1], v = t.value.slice(0, a), n = t.value.slice(e);
    const stueck = (v && !/[\s„(]$/.test(v) ? ' ' : '') + wort + (n && !/^[\s.,!?:;“)]/.test(n) ? ' ' : '');
    if (v.length + stueck.length + n.length > t.maxLength) return;
    const offen = document.activeElement === t, p = a + stueck.length;
    f.setze(v + stueck + n);
    f.marke = [p, p];
    if (offen) { t.setSelectionRange(p, p); f.markeZeigen(); } // sonst sieht man das eingesetzte Wort nicht und tippt es noch einmal an
  }
  /**
   * Ein Abschnitt im Schreibfeld. o.fertig: Text des Knopfs beim Überarbeiten (dann zählt der Schritt nicht weiter, sondern es geht zurück), o.marke: [von, bis] Stelle markieren.
   */
  function abschnitt(G, s, teil, o) {
    o = o || {};
    let sch = null, offen = '', gruppe = s.woerter.length ? -1 : 0;
    const b = G.b, x = H.teile(s.sorte, s.thema)[teil], S = D.SORTEN[s.sorte];
    const seite = el('div.sh-klappe', { role: 'region', 'data-rollt': '1', 'aria-label': 'Plan und Wörter' }), rest = el('span.sh-rest'), gesp = el('span.sh-gesp'), kurz = el('span.sh-kurz'), holen = btn('.sh-holen', () => { const t = b.zurueckholen(x.feld); if (t != null) f.setze(t); }, { hidden: !b.zurueck(x.feld), 'data-act': 'holen' }, 'Text zurückholen');
    const box = el('div.sh-wrap.sh-schreiben');
    sch = schirm(G, box, x.frage);
    const unten = el('div.sh-unten'), melde = () => (G.stand && G.stand.melde.firstChild ? G.stand.melde : null);
    /** Was beim Tippen über dem Feld mit ins Bild gehört: Plan oder Wörter; stehen sie daneben oder sind sie zu, die Meldung (Zeit um, Speicher voll) */
    const klappe = () => (seite.hidden || window.innerWidth > window.innerHeight ? melde() : null) || (seite.hidden ? null : seite);
    const f = schreibfeld(G, x.feld, { zeilen: Math.min(window.innerWidth, window.innerHeight) < 700 ? 5 : breit() ? 7 : 9, hilfe: x.name, platz: 'Schreib hier …', zeichen: ['„', '“'], unten: () => unten, klappe, onInput: (t, r) => { rest.textContent = r.rest; gesp.textContent = ''; if (holen.hidden === !!r.zurueck) { holen.hidden = !r.zurueck; f.zeige(); } } });
    f.marke = [f.wert().length, f.wert().length];
    ['blur', 'keyup', 'click', 'input'].forEach((ev) => f.feld.addEventListener(ev, () => { f.marke = [f.feld.selectionStart, f.feld.selectionEnd]; }));
    const tasten = f.node.querySelector('.sf-tasten');
    const zuTaste = btn('.sf-taste.sh-tastatur', () => f.zu(), { 'data-act': 'tastaturzu' }, 'Tastatur zu');
    tasten.appendChild(zuTaste);
    tasten.appendChild(el('div.sh-status', gesp, kurz, rest, holen));

    /* Plan, Wörter, Beispiel: eine Klappe über dem Feld, auf dem iPad quer immer links */
    const wortknopf = (w) => { const k = btn('.sh-wort', () => einsetzen(f, w), { 'data-wort': w }, w); k.addEventListener('pointerdown', (e) => e.preventDefault()); return k; }; // das Feld behält den Fokus
    const inhalt = {
      plan() {
        const namen = H.planFelder(s.sorte, s.thema), da = s.folge.filter((i) => s.plan[i].trim());
        return da.length ? el('ul.sh-zettel', da.map((i) => el('li', el('small', namen[i].name), s.plan[i].trim()))) : el('p.sh-hinweis', 'In deinem Plan steht noch nichts.');
      },
      woerter() {
        const gruppen = (s.woerter.length ? [[-1, 'Gemerkt']] : []).concat(S.woerter.map((w, i) => [i, w[0]]));
        return el('div', el('div.sh-tabs', { 'data-rolltquer': '1' }, gruppen.map(([i, n]) => halte(btn('.sh-tab' + (i === gruppe ? '.is-an' : ''), () => { gruppe = i; male(); }, { 'aria-pressed': i === gruppe ? 'true' : 'false' }, n)))),
          el('div.sh-woerter', (gruppe < 0 ? s.woerter : S.woerter[gruppe][1]).map(wortknopf)));
      },
      beispiel: () => el('div.sh-beispiel', el('small', 'Beispiel zu einem anderen Thema: „' + S.beispiel.titel + '“'), el('p', S.beispiel.teile[teil])),
    };
    function halte(k) { k.addEventListener('pointerdown', (e) => e.preventDefault()); return k; }
    const reiter = [['plan', 'Plan'], ['woerter', 'Wörter'], ['beispiel', 'Beispiel']].map(([k, n]) => halte(btn('.ss-go.is-leise.sh-klein.sh-r-' + k, () => { offen = offen === k ? '' : k; male(); }, { 'data-klappe': k }, n)));
    function male() {
      const was = offen || (breit() ? 'plan' : '');
      U.clear(seite);
      seite.hidden = !was;
      if (was) seite.appendChild(inhalt[was]());
      seite.scrollTop = 0;
      const an = seite.querySelector('.sh-tab.is-an');
      if (an) an.parentNode.scrollLeft = an.offsetLeft - an.parentNode.offsetLeft - 30; // die Gruppen stehen in einer Zeile, die gewählte bleibt im Bild
      box.classList.toggle('hat-klappe', !!was);
      reiter.forEach((r) => r.setAttribute('aria-expanded', r.dataset.klappe === was ? 'true' : 'false'));
      f.zeige();
    }
    const weiter = o.fertig ? btn('.ss-go.sh-weiter', () => { b.sichere(); sch.ende('neu'); }, { 'data-act': 'weiter' }, o.fertig) : weiterKnopf(G, () => sch);
    unten.appendChild(el('div.ss-knoepfe', reiter, weiter));
    const frage = o.hinweis ? el('p.sh-frage', o.hinweis) : el('p.sh-frage', el('b', x.name), el('span', ' ' + x.frage));
    [kopf(G, s, () => sch), frage, el('div.sh-schreib', seite, el('div.sh-blatt', f.node, unten))].forEach((n) => box.appendChild(n));
    Object.assign(G.stand, { gespeichert: gesp, kurz, neu: () => { offen = ''; male(); } }); // eine neue Meldung schließt Plan und Wörter, sonst stünde sie außerhalb des Bilds
    frage.after(G.stand.melde); // direkt über dem Feld
    kurzmeldung(G.stand);
    male();
    G.ctx.listen(window, 'resize', () => { if (box.isConnected && !offen) male(); });
    if (o.marke) { f.markiere(o.marke[0], o.marke[1]); f.marke = o.marke; }
    G.ctx.testSolve(() => { fuelle(G, [[f, 'Das ist ein Satz.']]); weiter.click(); });
    return sch.fertig;
  }
  /** Beim Überarbeiten: Abschnitt öffnen und danach an dieselbe Stelle zurück. Wird direkt aus dem Tipp heraus gerufen, sonst öffnet iOS keine Tastatur. */
  function aendere(G, sch, teil, o) {
    G.y = G.ctx.stage.scrollTop;
    abschnitt(G, G.b.stand(), teil, Object.assign({ fertig: 'Fertig geändert' }, o)).then((v) => sch.ende(v));
  }

  /* ---------------- Überarbeiten ---------------- */
  /** Der ganze Text zum Lesen, je Abschnitt mit „Ändern“ */
  function ganzerText(G, s, sch) {
    const namen = H.teile(s.sorte, s.thema);
    return el('section.sh-ganz', { 'aria-label': 'Dein Text' }, el('h3', s.anzeige), s.teile.map((t, i) => el('div.sh-absatz', el('div.sh-absatz-kopf', el('small', namen[i].name), btn('.sh-aendern', () => aendere(G, sch(), i, null), { 'data-aendern': i, 'aria-label': namen[i].name + ' ändern' }, 'Ändern')),
      t.trim() ? el('p', t.trim()) : el('p.sh-leer', 'Hier steht noch nichts.'))));
  }
  function wiederDa(G) { if (G.y) { G.ctx.stage.scrollTop = G.y; G.y = 0; } }

  function zielSchirm(G, s) {
    let sch = null;
    const ziele = D.SORTEN[s.sorte].ziele, weiter = weiterKnopf(G, () => sch), hin = el('p.sh-hinweis');
    const karten = ziele.map(([name, wie], i) => btn('.sh-ziel', () => { G.b.setze({ ziel: i }); male(i); }, { 'data-ziel': i }, el('b', name), el('small', wie)));
    const male = (n) => {
      karten.forEach((k, i) => { k.classList.toggle('is-an', i === n); k.setAttribute('aria-pressed', i === n ? 'true' : 'false'); });
      weiter.disabled = n < 0;
      hin.textContent = n < 0 ? 'Lies deinen Text im Ganzen, am besten leise vor dich hin. Such dir dann ein Ziel aus.' : 'Ändere jetzt in deinem Text, was zu deinem Ziel gehört. Danach geht es weiter.';
    };
    const box = el('div.sh-wrap.sh-weit');
    sch = schirm(G, box, 'Lies deinen Text im Ganzen und such dir ein Ziel aus.');
    [kopf(G, s, () => sch), hin, el('div.sh-zwei', ganzerText(G, s, () => sch), el('section.sh-teil', el('h3', 'Dein Ziel für heute'), el('div.sh-ziele', karten))), el('div.ss-knoepfe', weiter)].forEach((n) => box.appendChild(n));
    male(s.ziel < ziele.length ? s.ziel : -1);
    wiederDa(G);
    G.ctx.testSolve(() => { if (weiter.disabled) karten[0].click(); weiter.click(); });
    return sch.fertig;
  }

  function hinweisSchirm(G, s) {
    let sch = null;
    const liste = el('div.sh-hinweise'), weiter = weiterKnopf(G, () => sch);
    const namen = H.teile(s.sorte, s.thema);
    /** Ausschnitt um die Stelle, an Wortgrenzen */
    const stelle = (h) => {
      const t = s.teile[h.teil], von = Math.max(0, h.von - 45), bis = Math.min(t.length, Math.max(h.bis + 35, h.von + 60)), ende = Math.min(h.bis, h.von + 160);
      const vor = t.slice(von, h.von).replace(/^\S*\s/, (m) => (von ? '' : m)), nach = t.slice(ende, Math.max(ende, bis)).replace(/\s\S*$/, (m) => (bis < t.length ? '' : m));
      return el('p.sh-stelle', (von ? '… ' : '') + vor, el('mark', t.slice(h.von, ende)), nach + (bis < t.length || ende < h.bis ? ' …' : ''));
    };
    const male = () => {
      const r = G.b.hinweise();
      U.clear(liste);
      r.zeigen.forEach((h) => {
        const karte = el('div.sh-hin', { 'data-hinweis': h.nr }, el('small', namen[h.teil].name), stelle(h), el('p.sh-hin-t', h.text));
        const reihe = el('div.sh-reihe', btn('.ss-go.is-leise.sh-klein', () => aendere(G, sch, h.teil, { marke: h.marke, hinweis: h.text }), { 'data-act': 'stelle' }, 'Zur Stelle'));
        if (h.richtig) reihe.appendChild(btn('.ss-go.is-leise.sh-klein', (e) => { e.currentTarget.remove(); karte.insertBefore(el('p.sh-richtig', 'So schreibt man es: ', el('b', h.richtig)), reihe); }, { 'data-act': 'richtig' }, 'Schreibung zeigen'));
        reihe.appendChild(btn('.ss-go.is-leise.sh-klein', () => { G.b.soLassen(h.k); male(); }, { 'data-act': 'lassen' }, 'So lassen'));
        karte.appendChild(reihe);
        liste.appendChild(karte);
      });
      if (r.text) liste.appendChild(el('p.sh-info', r.text));
      if (r.rest) liste.appendChild(el('p.sh-hinweis', r.rest === 1 ? 'Danach kommt noch ein Hinweis.' : 'Danach kommen noch ' + r.rest + ' Hinweise.'));
    };
    const box = el('div.sh-wrap.sh-weit');
    sch = schirm(G, box, 'Schau dir die Hinweise an. Du entscheidest, was du änderst.');
    male();
    [kopf(G, s, () => sch), el('p.sh-hinweis', T.ehrlich + ' Du entscheidest, was du änderst.'), el('div.sh-zwei.is-hinweise', liste, ganzerText(G, s, () => sch)), el('div.ss-knoepfe', weiter)].forEach((n) => box.appendChild(n));
    wiederDa(G);
    loese(G.ctx, weiter);
    return sch.fertig;
  }

  async function rueckblick(G, s) {
    while (G.ctx.active) {
      const w = await rueckSchirm(G, G.b.stand());
      if (w !== 'umschlag') return w;
      const u = await umschlagSchirm(G, G.b.stand());
      if (u !== 'zurueck') return u;
    }
    return '';
  }
  function rueckSchirm(G, s) {
    let sch = null;
    const rueck = s.rueck.slice(), box = el('div.sh-wrap');
    sch = schirm(G, box, 'Schau noch einmal auf deinen Text zurück.');
    const zeilen = D.SORTEN[s.sorte].rueck.map(([satz, teil], i) => {
      const hin = btn('.ss-go.is-leise.sh-klein', () => aendere(G, sch, teil, null), { 'data-act': 'stelle' }, 'Zur Stelle');
      const wahl = [['j', 'Ja'], ['z', 'Zum Teil'], ['n', 'Noch nicht']].map(([k, n]) => btn('.sh-antwort', () => { rueck[i] = k; G.b.setze({ rueck }); male(); }, { 'data-r': i + k }, n));
      const male = () => { wahl.forEach((w, n) => { const an = 'jzn'[n] === rueck[i]; w.classList.toggle('is-an', an); w.setAttribute('aria-pressed', an ? 'true' : 'false'); }); hin.hidden = rueck[i] !== 'n' && rueck[i] !== 'z'; };
      male();
      return el('div.sh-rueck', el('p', satz), el('div.sh-reihe', wahl, hin));
    });
    const f = schreibfeld(G, 'gelungen', { zeilen: 1, hilfe: 'Das ist mir gelungen', platz: 'Wenn du magst …', onEnter: () => f.zu() });
    const weiter = btn('.ss-go.sh-weiter', async () => {
      G.b.sichere();
      if (s.teile.some((t) => t.trim())) { sch.ende('umschlag'); return; }
      if (await LT.ui.ask(T.ohneText, { yes: 'Zum ' + H.teile(s.sorte, s.thema)[0].name, no: 'Hier bleiben' }) && G.ctx.active) { G.b.geheZu(3); sch.ende('neu'); }
    }, { 'data-act': 'umschlag' }, 'Weiter zum Umschlag');
    [kopf(G, s, () => sch), el('p.sh-hinweis', 'Was meinst du selbst? Hier gibt es kein Richtig oder Falsch.'), el('div.sh-rueckliste', zeilen), el('section.sh-teil', el('h3', 'Das ist mir gelungen:'), f.node), el('div.ss-knoepfe', weiter)].forEach((n) => box.appendChild(n));
    wiederDa(G);
    loese(G.ctx, weiter);
    return sch.fertig;
  }
  function umschlagSchirm(G, s) {
    let sch = null, u = (s.umschlag || [5, 0]).slice();
    const box = el('div.sh-wrap.sh-weit.sh-umschlagwahl'), bild = el('div.sh-vorschau');
    sch = schirm(G, box, 'Gib deinem Text eine Überschrift und einen Umschlag.');
    const f = schreibfeld(G, 'titel', { zeilen: 1, hilfe: 'Überschrift', platz: H.thema(s.sorte, s.thema).titel || 'Überschrift', onEnter: () => f.zu(), onInput: () => male() });
    const farben = D.FARBEN.map(([n, c], i) => btn('.sh-farbe', () => { u[0] = i; setze(); }, { 'data-farbe': i, 'aria-label': n, style: { background: c } }));
    const bilder = D.ZEICHEN.map((z, i) => btn('.sh-zeichen', () => { u[1] = i; setze(); }, { 'data-zeichen': i, 'aria-label': 'Bild ' + (i + 1) }, U.emoji(z)));
    const setze = () => { G.b.setze({ umschlag: u }); male(); };
    function male() {
      U.clear(bild).appendChild(umschlagbild(Object.assign(G.b.stand(), { umschlag: u }), true));
      farben.forEach((k, i) => { k.classList.toggle('is-an', i === u[0]); k.setAttribute('aria-pressed', i === u[0] ? 'true' : 'false'); });
      bilder.forEach((k, i) => { k.classList.toggle('is-an', i === u[1]); k.setAttribute('aria-pressed', i === u[1] ? 'true' : 'false'); });
    }
    const fertig = btn('.ss-go.sh-weiter', () => { G.b.setze({ umschlag: u }); G.b.weiter(true); sch.ende('weiter'); }, { 'data-act': 'fertig' }, 'Ins Regal stellen');
    [kopf(G, s, () => sch), el('div.sh-zwei', bild, el('section.sh-teil', el('h3', 'Überschrift'), f.node, el('h3', 'Umschlag'), el('div.sh-farben', { role: 'group', 'aria-label': 'Farbe' }, farben), el('div.sh-bilder', { role: 'group', 'aria-label': 'Bild' }, bilder))),
      el('div.ss-knoepfe', btn('.ss-go.is-leise', () => sch.ende('zurueck'), { 'data-act': 'zurueck' }, 'Zurück'), fertig)].forEach((n) => box.appendChild(n));
    male();
    loese(G.ctx, fertig);
    return sch.fertig;
  }
  function schlussSchirm(G, s) {
    const b = btn('.ss-go.sh-weiter', () => sch.ende(''), { 'data-act': 'schluss' }, 'Fertig');
    const melde = G.b.gespeichert() ? null : speicherwarnung(G.b, () => {});
    const sch = schirm(G, el('div.sh-wrap.sh-schluss', melde, umschlagbild(s, true), el('p.sh-schlusssatz', T.schluss), el('div.ss-knoepfe', b)), T.schluss);
    loese(G.ctx, b);
    return sch.fertig;
  }

  /* ---------------- Zwei Geräte haben an derselben Stelle geschrieben ---------------- */
  function konflikt(G, s, feld) {
    let sch = null;
    const liste = G.b.fassungen(feld), alle = H.planFelder(s.sorte, s.thema).concat(H.teile(s.sorte, s.thema), [{ feld: 'titel', name: 'Überschrift' }, { feld: 'gelungen', name: 'Das ist mir gelungen' }]);
    const wahl = (k) => { G.b.waehle(feld, liste, k); sch.ende('neu'); };
    const karten = liste.map((x, i) => el('div.sh-fassung', el('small', (i ? 'Die andere, ' : 'Die neuere, ') + datum(x.t) + ', ' + new Date(x.t).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' }) + ' Uhr'), el('p', x.text.trim() || '(leer)'), btn('.ss-go.is-leise.sh-klein', () => wahl(x.k), { 'data-fassung': i }, i ? 'Die andere nehmen' : 'Diese nehmen')));
    const beide = btn('.ss-go', () => wahl('beide'), { 'data-act': 'beide' }, liste.length > 2 ? 'Alle untereinander' : 'Beide untereinander');
    sch = schirm(G, el('div.sh-wrap.sh-weit', el('h2.k4-pick-title', T.konflikt), el('p.sh-hinweis', (alle.filter((x) => x.feld === feld)[0] || { name: '' }).name + ': Was soll in deinem Text stehen?'), el('div.sh-zwei', karten), el('div.ss-knoepfe', beide)), T.konflikt);
    loese(G.ctx, beide);
    return sch.fertig;
  }

  /* ---------------- eine Aufgabe = ein Schritt ---------------- */
  function schritt(G) {
    const b = G.b;
    if (H.offen().indexOf(b) < 0) return Promise.resolve('mappe'); // in einem anderen Tab gelöscht, zurückgesetzt oder ersetzt
    const s = b.stand(), k = b.konflikte();
    if (k.length) return konflikt(G, s, k[0]);
    if (s.fertig) return Promise.resolve('mappe'); // auf einem anderen Gerät fertig geworden
    switch (s.stand.k) {
      case 'plan': return planSchirm(G, s);
      case 'ordnen': return ordnenSchirm(G, s);
      case 'teil': return abschnitt(G, s, s.stand.teil);
      case 'ziel': return zielSchirm(G, s);
      case 'hinweise': return hinweisSchirm(G, s);
      case 'rueckblick': return rueckblick(G, s);
      default: b.geheZu(1); return Promise.resolve('neu');
    }
  }

  async function task(ctx) {
    const R = ctx.round;
    if (R.schluss) return; // Text fertig oder Zeit um: Die Runde ist zu Ende
    if (!Array.isArray(R.getan)) R.getan = [];
    if (!lauf || lauf.R !== R) lauf = { R, b: null, felder: [], getippt: 0, feld: null, stand: null, y: 0, ov: null };
    const G = lauf, opts = (LT.engine.current || {}).opts;
    G.ctx = ctx;
    LT.ui.setMascot({ hidden: true }); // Flo stünde auf dem Text
    const uhr = ctx.interval(() => pruefeStand(G), 1000);
    ctx.vorEnde(() => { if (G.b) { G.b.sichere(); stelle(); } });
    ctx.onCleanup(() => {
      felderWeg(G);
      if (G.ov) G.ov.remove();
      LT.ui.setMascot({ hidden: false });
      if (G.b) G.b.ende(); // ließ er sich nicht speichern, bleibt der Text offen, und die Mappe zeigt ihn
      G.b = null;
      if (lauf === G) lauf = null;
    });
    /** Welcher Text dran ist, für „Weitermachen?“; der Text selbst steht nur im Heft */
    function stelle() {
      Object.assign(R, G.b ? { id: G.b.id, sorte: G.b.sorte, thema: G.b.wert('thema'), neu: !H.lies(G.b.id), schritt: Number(G.b.wert('schritt')) || 1 } : { id: '' });
      ctx.merke({});
    }
    const leg = (b) => { if (G.b && G.b !== b) G.b.ende(); G.b = b; G.getippt = 0; G.versucht = 0; G.y = 0; stelle(); };

    if (!G.b) {
      const n = !R.id && nochmal && nochmal.opts === opts && nochmal.kind === LT.store.profile() ? nochmal : null, von = R.id ? R : n;
      const t = von && H.lies(von.id);
      const b = t ? (t.fertig ? null : oeffne(von.id)) : von && von.neu ? H.blatt({ sorte: von.sorte, thema: von.thema }) : null;
      if (b && !t && von.schritt > 1) b.geheZu(von.schritt); // noch nichts geschrieben: trotzdem beim selben Schritt weiter
      if (b) leg(b);
    }
    while (ctx.active) {
      if (!G.b) {
        const w = await mappe(G);
        if (!w || !ctx.active) return;
        if (R.id !== w.b.id) R.getan = [];
        leg(w.b);
        if (w.neu) { R.getan.push(0); if (ctx.index < ctx.total - 1 && !zeitUm()) break; } // das Thema ist der erste Schritt; allein reicht er nicht für eine Runde
      }
      const nr = Number(G.b.wert('schritt')) || 0, erg = await schritt(G);
      if (!ctx.active) return;
      if (erg === 'mappe') { G.b.ende(); G.b = null; stelle(); continue; }
      if (erg !== 'weiter') continue;
      R.getan.push(nr);
      const s = G.b.stand();
      if (s.fertig) { await schlussSchirm(G, s); if (!ctx.active) return; R.schluss = true; } else if (zeitUm()) R.schluss = true;
      break;
    }
    if (!ctx.active) return;
    clearInterval(uhr);
    stelle();
    heute = { getan: R.getan.slice(), sorte: R.sorte, thema: R.thema };
    nochmal = { opts, kind: LT.store.profile(), id: R.id, sorte: R.sorte, thema: R.thema, neu: R.neu, schritt: R.schritt };
    if (R.schluss || ctx.index >= ctx.total - 1) { felderWeg(G); LT.ui.setMascot({ hidden: false }); }
  }

  /* ---------------- Elternbereich: nur lesen ---------------- */
  function lies(id) {
    const t = H.lies(id);
    if (!t) return;
    const namen = H.teile(t.sorte, t.thema), plan = H.planFelder(t.sorte, t.thema), zu = () => ov.remove();
    const ov = LT.ui.overlay([el('h2', t.anzeige), el('p.p-muted', t.sorteName + ', ' + datum(t.zuletzt)),
      el('div.sh-elterntext', t.teile.map((x, i) => (x.trim() ? [el('small', namen[i].name), el('p', x.trim())] : null)),
        t.teile.some((x) => x.trim()) ? null : el('p', 'Hier steht noch kein Text.'),
        !t.fertig && t.plan.some((x) => x.trim()) ? [el('small', 'Stichpunkte'), el('ul', t.folge.filter((i) => t.plan[i].trim()).map((i) => el('li', plan[i].name + ': ' + t.plan[i].trim())))] : null,
        t.gelungen.trim() ? [el('small', 'Das ist mir gelungen'), el('p', t.gelungen.trim())] : null),
      t.konflikte.length ? el('p.p-muted', 'An einer Stelle wurde auf zwei Geräten geschrieben. Ihr Kind entscheidet beim nächsten Öffnen, was bleibt.') : null,
      el('div.ask-buttons', el('button.p-btn', { type: 'button', on: { click: zu } }, 'Schließen'))], { className: 'sh-eltern', cancel: zu });
  }
  /** Karte „Schreibheft“ für den Elternbereich; null, wenn es für dieses Kind weder das Heft noch Texte gibt */
  H.elternkarte = function () {
    const M = H.mappe();
    if (!M.zahl && !LT.gameShown(ID)) return null;
    const card = el('div.p-card.sh-elternkarte', { 'data-test': 'schreibheft' }, el('h3', '✍️ Schreibheft'),
      el('p', 'Hier plant, schreibt und überarbeitet Ihr Kind eigene Texte. Die App bewertet sie nicht: Sie versteht den Inhalt nicht und gibt keine Note. Ihr Kind weiß, dass Sie die Texte hier lesen können.'));
    if (!M.zahl) card.appendChild(el('p', 'Noch steht kein Text im Heft.'));
    else card.appendChild(el('ul.sh-elternliste', M.texte.map((t) => el('li', { 'data-text': t.id }, el('div', el('b', t.anzeige), el('span', t.sorteName + ' · ' + datum(t.zuletzt) + ' · ' + (t.fertig ? 'fertig' : t.stand.sitzungName + ': ' + t.stand.zeile))),
      el('div.sh-elternknoepfe', el('button.p-btn.light', { type: 'button', 'data-lesen': t.id, 'aria-label': '„' + t.anzeige + '“ lesen', on: { click: () => lies(t.id) } }, 'Lesen'),
        el('button.p-btn.light', { type: 'button', 'data-datei': t.id, 'aria-label': '„' + t.anzeige + '“ als Textdatei sichern', on: { click: () => H.sichereDatei(H.lies(t.id) || t) } }, 'Als Textdatei sichern'))))));
    card.appendChild(el('p', 'Zum Reden: Nennen Sie zuerst eine Stelle, die Ihnen gefällt, und stellen Sie dann eine Frage zum Inhalt. Rechtschreibung zuletzt.'));
    card.appendChild(el('p.p-muted', T.elternseite));
    return card;
  };

  LT.registerGame({
    id: ID,
    area: 'deutsch4',
    title: 'Mein Schreibheft',
    icon: '📓',
    levels: 1,
    rounds: 3,
    grade: 4,
    stages: ['klasse4'],
    type: 'tasks',
    noDemo: true,
    geraeteStimme: true,
    ruhig: true,
    festeStufe: true,
    ohneQuote: true, // Eltern sehen weder Trefferquote noch Stufe: Bewertet wird nichts
    dauer: () => 13,
    weitermachen: true,
    neuKnopf: ['📚', 'Zur Mappe'],
    standOk(stand) {
      const r = stand && stand.runde;
      if (!r || !r.id || r.schluss) return false;
      const t = H.lies(r.id);
      return t ? !t.fertig : !!r.neu && !!D.SORTEN[r.sorte];
    },
    standText(stand) {
      const r = stand.runde, t = H.lies(r.id), x = t ? t.stand : H.schritt(r.schritt || 1, r.sorte, r.thema);
      return '„' + (t ? t.anzeige : H.thema(r.sorte, r.thema).titel || D.SORTEN[r.sorte].name) + '“, ' + x.sitzungName + ': ' + x.zeile + '.';
    },
    /** Schreibt das Kind gerade mitten in einem Satz? Dann wartet das Ende der Zeit noch einen Moment (js/app.js) */
    mitten: () => !!(lauf && lauf.feld && Date.now() - lauf.getippt < 20000 && lauf.feld.wert().trim() && !/[.!?…][“”"»)]*\s*$/.test(lauf.feld.wert())),
    lob: () => (heute ? H.lob(heute.getan, heute.sorte, heute.thema) : 'Dein Text ist im Heft.'),
    fokus: { einheit: 'Schritte', immerNeu: true },
    parent: {
      skill: 'Eigene Texte schreiben: Erlebniserzählung, Bericht, Beschreibung und Anleitung, Brief. Mit Stichpunkten planen, in Abschnitten schreiben, mit einem Ziel und Hinweisen überarbeiten',
      goal: 'Texte planen, schreiben und überarbeiten (LehrplanPLUS Deutsch 3/4, 3.2 und 3.3).',
      tip: 'Nennen Sie zuerst eine Stelle, die Ihnen gefällt, und dann eine Frage zum Inhalt. Rechtschreibung zuletzt.',
      levels: ['Eine Runde ist eine Sitzung von etwa 10 bis 15 Minuten: Planen, Schreiben oder Überarbeiten. Ein Text entsteht in drei Sitzungen, gern an verschiedenen Tagen. Die App bewertet die Texte nicht.'],
    },
    task,
  });
})();
