/* ==========================================================================
   LT.w3d.reise – „Flos Reise“ als 3D-Wanderung: ein sich schlängelnder Weg
   durch eine Landschaft, jede Station ein Ort am Weg, am Ende die
   Schatzkiste und dahinter das Tor zum nächsten Kapitel. Flo steht an der
   aktuellen Station und läuft nach einer geschafften Station zur nächsten.

   Dieselbe Engine zeigt die Spielinseln als Wanderung (js/core/insel3d.js):
   kapitel.insel = true, jedes Spiel eine Station, ohne Schatzkiste und Tor,
   alle Stationen frei; die Landschaft wählt kapitel.thema. Die Schilder sind
   dort die Spielkarten der Insel; W.reise.geheZu(i) lässt Flo hinlaufen.

   Die Engine zeichnet eine eigene THREE.Scene mit dem Renderer der 3D-Welt
   (Haken W.buehne in core.js: solange sie aktiv ist, ruht die Inselwelt).
   Bedienung bleibt DOM: Die Knöpfe .reise-station / .reise-chest von
   js/core/reise.js schweben als Schilder über den 3D-Orten (Projektion je
   Bild). Ohne 3D oder ohne Thema fürs Kapitel zeigt reise.js die flache
   Reise; bei jedem Fehler hier liefert oeffne() false (stiller Rückfall).

   ------------------------------------------------------------------------
   API für js/core/reise.js
     W.reise.moeglich()          3D-Welt an und nutzbar?
     W.reise.hat(kapitelId)      gibt es ein Thema?
     W.reise.oeffne(opts)        Promise<boolean>, siehe unten bei „oeffne“
     W.reise.pause()             nichts mehr zeichnen (Szene bleibt im Speicher)
     W.reise.entsorge()          Szene freigeben
     W.reise.oeffneTruhe()       Schatzkisten-Feier in 3D → Promise<boolean>
     W.reise.geheZu(i, {halten}) Insel: Flo läuft zur Station i (Kamera folgt bzw. bleibt stehen)
     W.reise.fokus()             Insel: Index der Station, die gerade im Blick ist
   Diagnose / Bilder aufnehmen
     W.reise.debug()             { bereit, kapitel, qualitaet, calls, triangles,
                                   stationen:[{key, state, welt, bild}], flo, sicht }
     W.reise.einfrieren(o)       o = { t, lauf, sicht, qualitaet, feier } hält die Zeit
                                 an (t Sekunden), lauf 0..1 setzt Flo auf den letzten
                                 Weg, sicht schiebt die Kamera (Wegmeter), feier ist
                                 die Sekunde der Schatzkisten-Feier.
                                 einfrieren(null) läuft weiter.
     W.reise.ladeGrenze          ms, nach denen hängendes Laden aufgegeben wird
                                 (dann flache Ansicht)

   ========================================================================
   THEMEN-VERTRAG – ein Kapitel, eine Datei: js/world3d/reise/themen/<id>.js
   (Skript-Tag in index.html nach engine.js; <id> = Kapitel-Id aus reise.js:
   wald hof meer berge wueste eis weltall schloss start klasse buecherei
   markt labor garten ausflug fest)

     (function () {
       const W = window.LT && window.LT.w3d;
       if (!W) return;
       function baue(api) { … return thema; }
       W.register('reiseThema', 'hof', baue);
     })();

   baue(api) läuft erst, wenn three.js da ist, und liefert ein Objekt. Alle
   Felder sind freiwillig (Vorgaben siehe STANDARD unten):

     himmel  { oben, mitte, horizont, sonne: [x,y,z] (Richtung), sonnenFarbe,
               wolken: 0…1, sterne: 0…1 }
     nebel   { farbe, nah, fern }               (farbe ≈ himmel.horizont)
     licht   { himmel, boden, hemi, sonne, sonnenFarbe, stand: [x,y,z],
               belichtung }
     gelaende{ gras: [dunkel, mittel, hell], huegel: Höhe der Seitenhänge,
               hoehe(x, z, abstand, s) → zusätzliche Höhe,
               farbe(c, x, z, abstand, s) (c: THREE.Color, darf verändert werden) }
     weg     { x(s) → Weg-Mitte, breite, farbe, fleck, rand }
     bach    { s, breite, tief, flach, schaum, holz, holzDunkel } → Wasserlauf
               quer zum Weg mit Bogenbrücke (s = Wegmeter; ohne Angabe: kein Bach)
     bauen()            Kulisse, Pflanzen, Bewohner, Partikel (über api)
     station(info)      → THREE.Object3D: Aufbau auf dem Podest der Station
                        (Ursprung = Mitte der Podest-Oberfläche, Vorderseite +z,
                        Höhe ≤ 3 – darüber schwebt das Schild). Ohne Angabe: der
                        Gegenstand zum Zeichen der Station (sinnbilder.js)
                        info = { i, game, kind, level, title, icon, bereich, farbe, seite }
     podest(info)       → eigenes Podest (Oberkante bei y = api.PODEST)
     wahrzeichen()      → großes Ziel am Wegende (Ursprung = Mitte, Vorderseite +z,
                        etwa 16–22 hoch), von Anfang an zu sehen; dazu
                        markeAbstand (Meter hinter dem Tor), markeRadius (frei)
     gastgeber          [Name, Name]: zwei Tiere (figuren.js) an der aktuellen Station
     schenker           Name der Figur, die den Schatz bringt
     portal             [Farbe, Farbe] des offenen Tores
     truhe()            → zusätzlicher Schmuck um die Schatzkiste (Ursprung = Podest)
     tor()              → eigenes Tor (Ursprung = Weg-Mitte, Durchgang ≥ 3 breit)
     update(dt, t)

   Koordinaten: s = Wegmeter (0 = Anfang, wächst nach vorn = Richtung −z),
   off = seitlicher Abstand vom Weg (+ = rechts). y = oben.

   api (Auszug; alles deterministisch über api.rng):
     T, W, rng, PODEST, ende (s des Tors), stationen [{ i, s, seite, x, y, z }],
     truheOrt, torOrt, insel (true = Spielinsel: Vordergrund neben den Stationen freihalten)
     x(s), punkt(s, off) → {x, z}, boden(x, z), abstand(x, z), sVon(z)
     frei(x, z, r)            weder Weg (r) noch Station, Truhe, Tor, Bach
     streue({ n, sVon, sBis, dMin, dMax, seite, luft, frei, rand }) → [{x,y,z,s,d,r}]
     instanzen(geo, stoff, liste, { schatten, empfang, stueck, dichte, name })
                              liste: {x,y,z, s | sx,sy,sz, ry, rx, rz, farbe}.
                              dichte 'gras' | 'deko' | 'baum' (wenig): Anzahl sinkt mit
                              der Qualität; stueck = Länge eines Wegabschnitts
     stoff({ farbe, rand, randFarbe, wind, windAb, doppel, leuchten, leuchtFarbe,
             map, glatt, klar, deck, nebelMax })  Lambert-Material, Ecken-Farben an
                              (nebelMax < 1: verschwindet nie ganz im Dunst;
                              nah: Gepflanztes duckt sich dicht vor der Kamera)
     netz(geo, stoff, { schatten, empfang }) → Mesh
     geo.kugel/blob/zylinder/kegel/kiste/rohr/faerbe/verlauf/setze/fuege/flach
     textur(w, h, zeichne(ctx, w, h), { kachel })
     figuren.mache(name)      → { gruppe, hoehe, winke(s), tick(dt, t) } (figuren.js)
     sinnbild(info)           → Gegenstand zum Zeichen der Station
     welt                     Baukasten (welt.js): Bäume, Gras, Häuser, Wasser,
                              Tiere, Podeste (welt.podest(stil)), Tore
                              (welt.tor(stil)), Zauberluft
     marke                    { s, x, z, r } Platz des Wahrzeichens
     bewohner({ figur | objekt, hoehe, s, off, y, dreh, ton(sfx),
                radius, hop, update(dt, t, b) })  antippbar, hüpft, funkelt
                              (ton bekommt LT.sfx: tone(hz, dauer, opts),
                              seq([[hz, dauer], …], opts), play(name))
     klickbar(objekt, radius, fn, hoehe)
     partikel({ art: 'gluehwuermchen' | 'pollen' | 'schnee' | 'blasen', n, farbe,
                groesse, hoehe: [a,b], weite })
     fallend({ n, farben, groesse, weite })     segelnde Blätter/Blüten
     schmetterlinge({ n, farben })
     lichtstrahlen([{ s, off, breite, hoch, neigung, staerke }])
     funken(vector3, farben, n)
     fahne(farbe) → Object3D (weht)
     animiere(fn(dt, t))
     add(objekt)
     sicht()                  Wegmeter, auf den die Kamera gerade schaut

   Budgets (Qualität high): ≤ 250 Zeichenaufrufe, ≤ 350 000 Dreiecke im Bild.
   Viel Gleiches immer über api.instanzen, Einzelteile über geo.fuege
   zusammenfassen.
   ========================================================================== */
(function () {
  'use strict';
  const LT = window.LT;
  if (!LT || !LT.w3d) return;
  const W = LT.w3d;

  // gras/deko/partikel: Anteil der Instanzen bzw. Teilchen; weite: wie weit Stationen
  // und Bewohner gezeichnet werden
  const STUFEN = {
    // schatten: Kantenlänge der Schattenkarte (kleiner = weichere Kanten)
    high: { gras: 1, deko: 1, partikel: 1, weite: 1, schatten: 1536 },
    medium: { gras: 0.45, deko: 0.7, partikel: 0.55, weite: 0.82, schatten: 1024 },
    low: { gras: 0.15, deko: 0.45, partikel: 0.3, weite: 0.62, schatten: 0 },
  };
  const PODEST = 0.42; // Höhe der Podest-Oberfläche
  const ERSTE = 9, SCHRITT = 9.6; // Wegmeter: erste Station, Abstand
  const FLO_HOEHE = 2.15;
  const SINNBILD = 1.3; // Vergrößerung der Gegenstände an den Stationen
  const TRUHE_DAUER = 3.2; // Sekunden: Schatzkisten-Feier in 3D
  const LADE_GRENZE = 9000; // ms: länger warten wir nicht auf Modelle

  const STANDARD = {
    himmel: { oben: '#3f8fe0', mitte: '#8fd2f2', horizont: '#e9f6d8', sonne: [-0.45, 0.42, -0.8], sonnenFarbe: '#fff0c0', wolken: 0.8, sterne: 0 },
    nebel: { farbe: '#cfe8cc', nah: 34, fern: 120 },
    licht: { himmel: '#dcefff', boden: '#6f8f4a', hemi: 1.45, sonne: 2.3, sonnenFarbe: '#fff0d0', stand: [-14, 24, 10], belichtung: 1.0 },
    gelaende: { gras: ['#2f7a34', '#57a83f', '#9ed255'], huegel: 4.2 },
    weg: { breite: 2.5, farbe: '#d9b57c', fleck: '#b98f5c', rand: '#8fb04a' },
  };

  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const lerp = (a, b, k) => a + (b - a) * k;
  const glatt = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const zu = (cur, ziel, k, dt) => ziel + (cur - ziel) * Math.exp(-k * dt);
  const winkelZu = (cur, ziel, k, dt) => cur + Math.atan2(Math.sin(ziel - cur), Math.cos(ziel - cur)) * (1 - Math.exp(-k * dt));
  const TAU = Math.PI * 2;

  /* Wertrauschen (glatt, deterministisch) */
  function hash2(x, y) { let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
  function rausch(x, y) {
    const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j;
    const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
    return lerp(lerp(hash2(i, j), hash2(i + 1, j), u), lerp(hash2(i, j + 1), hash2(i + 1, j + 1), u), v);
  }

  /* ==================================================================
     Zustand der Engine
     ================================================================== */
  let S = null; // gebaute Szene eines Kapitels
  let aktiv = false; // Reise-Bildschirm zeigt die Szene
  let ui = null; // Oberfläche des aktuellen Besuchs (opts von oeffne)
  let auftrag = 0; // laufende Nummer: veraltete Ladevorgänge verwerfen
  let frost = null; // W.reise.einfrieren

  /* ==================================================================
     Bau einer Kapitel-Szene
     ================================================================== */
  function baueSzene(kapitel, baue) {
    const T = W.THREE;
    const V3 = (x, y, z) => new T.Vector3(x, y, z);
    const rng = W.rng(W.hash('reise-' + kapitel.id));
    const scene = new T.Scene();
    scene.name = 'reise-' + kapitel.id;
    const camera = new T.PerspectiveCamera(42, 1, 0.6, 460);
    const n = kapitel.stations.length;
    // Insel-Wanderung (Spielinseln, js/core/insel3d.js): ohne Schatzkiste und Tor; der Weg ist
    // mindestens drei Stationen lang, damit Kulisse und Wahrzeichen auch bei einem Spiel passen
    const insel = !!kapitel.insel;
    const truheS = ERSTE + (insel ? Math.max(n, 3) : n) * SCHRITT + 0.8;
    const torS = truheS + 8.5;
    const enden = insel ? [] : [truheS, torS];

    const Z = {
      id: kapitel.id,
      insel,
      schluessel: schluesselVon(kapitel),
      scene, camera, rng,
      zeit: { value: 0 },
      wind: { value: W.reducedMotion ? 0.2 : 1 },
      materialien: new Map(), texturen: [], anim: [], dichten: [], partikel: [], klicks: [], bewohner: [], billboards: [],
      stationen: [], truhe: null, tor: null, flo: null, bach: null,
      stufe: '', weite: 1, bereit: false,
      truheS, torS, ende: torS,
    };

    /* ---------- Weg ---------- */
    let thema = null;
    let phase = (W.hash(kapitel.id) % 100) / 16;
    const wegX = (s) => {
      if (thema && thema.weg && thema.weg.x) return thema.weg.x(s);
      return 2.7 * Math.sin(s * 0.118 + phase) + 1.5 * Math.sin(s * 0.047 + phase * 2.3);
    };
    const steigung = (s) => (wegX(s + 0.25) - wegX(s - 0.25)) * 2;
    const punkt = (s, off = 0) => {
      const m = steigung(s), k = 1 / Math.hypot(1, m);
      // Querrichtung zum Weg (nach rechts in Laufrichtung −z): (k, k·m)
      return { x: wegX(s) + off * k, z: -s + off * m * k };
    };
    const sVon = (z) => -z;
    const abstand = (x, z) => { const s = -z, m = steigung(s); return (x - wegX(s)) / Math.hypot(1, m); };

    /* ---------- Orte ---------- */
    kapitel.stations.forEach((st, i) => {
      const s = ERSTE + i * SCHRITT;
      const seite = i % 2 ? -1 : 1;
      const p = punkt(s, seite * 3.25);
      Z.stationen.push({ i, s, seite, x: p.x, z: p.z, y: 0, station: st });
    });
    const orte = Z.stationen;

    /* ---------- Gelände ---------- */
    let G = STANDARD.gelaende;
    const basis = (s) => 0.55 * Math.sin(s * 0.063) + 0.3 * Math.sin(s * 0.029 + 1.3);
    const bachBei = (x) => (Z.bach ? Z.bach.s + 1.5 * Math.sin((x - wegX(Z.bach.s)) * 0.16) : 0);
    function boden(x, z) {
      const s = -z;
      const d = abstand(x, z), ad = Math.abs(d);
      const b = basis(s);
      const huegel = glatt(8.5, 27, ad) * (G.huegel * (0.55 + 0.9 * rausch(x * 0.07 + 11, z * 0.07 + 3)));
      const kuppen = (rausch(x * 0.23, z * 0.23) - 0.45) * 0.75 * glatt(1.6, 5, ad) + glatt(3.8, 9, ad) * 0.55;
      let h = b + huegel + kuppen;
      if (G.hoehe) h += G.hoehe(x, z, d, s) || 0;
      // Lichtungen: Stationen, Truhe, Tor eben
      if (ad < 9) {
        for (let i = 0; i < orte.length; i++) {
          const o = orte[i];
          if (Math.abs(o.s - s) > 5) continue;
          const r = Math.hypot(x - o.x, z - o.z);
          if (r < 4.2) h = lerp(h, basis(o.s), glatt(4.2, 2.3, r));
        }
        for (const q of enden) {
          const r = Math.hypot(x - wegX(q), z + q);
          if (r < 5) h = lerp(h, basis(q), glatt(5, 2.6, r));
        }
      }
      // Bachbett
      if (Z.bach) {
        const dw = Math.abs(s - bachBei(x)), hw = Z.bach.breite / 2;
        if (dw < hw + 1.5) h = lerp(h, basis(Z.bach.s) - 1.05, glatt(hw + 1.5, hw - 0.35, dw));
      }
      return h;
    }
    /** Höhe, auf der Flo läuft: Weg bzw. Brückenbogen */
    function wegHoehe(s, off = 0) {
      const B = Z.bach;
      if (B && Math.abs(s - B.s) < B.halb) {
        const u = (s - (B.s - B.halb)) / (2 * B.halb);
        return basis(B.s) + 0.06 + Math.sin(Math.PI * u) * B.bogen;
      }
      const p = punkt(s, off);
      return boden(p.x, p.z) + 0.04;
    }

    /** Standplätze der beiden Gastgeber an einem Ort (Station oder Truhe) */
    const wirtPlatz = (o, i) => (o
      // der erste steht schräg hinter dem Podest (davor verdeckte er die Station)
      ? (i ? { s: o.s + 1.2, off: -o.seite * 2.3 } : { s: o.s + 1.7, off: o.seite * 4.9 })
      // an der Kiste weit genug weg vom Schatzbringer (links) und von Flo (rechts vorn)
      : (i ? { s: truheS + 0.4, off: 4.3 } : { s: truheS + 1.2, off: -4.5 }));
    const freiPlaetze = [];
    orte.concat(insel ? [] : [null]).forEach((o) => [0, 1].forEach((i) => { const w = wirtPlatz(o, i); freiPlaetze.push(punkt(w.s, w.off)); }));

    /** weder Weg noch Station, Truhe, Tor, Bach (r = Platzbedarf) */
    function frei(x, z, r = 0.5) {
      const s = -z;
      if (Math.abs(abstand(x, z)) < 1.35 + r) return false;
      for (let i = 0; i < orte.length; i++) if (Math.hypot(x - orte[i].x, z - orte[i].z) < 2.25 + r) return false;
      if (!insel && Math.hypot(x - wegX(truheS), z + truheS) < 2.9 + r) return false;
      if (!insel && Math.hypot(x - wegX(torS), z + torS) < 3 + r) return false;
      if (Z.bach && Math.abs(s - bachBei(x)) < Z.bach.breite / 2 + 0.35 + r * 0.6) return false;
      if (Z.marke && Math.hypot(x - Z.marke.x, z - Z.marke.z) < Z.marke.r + r) return false;
      for (let i = 0; i < freiPlaetze.length; i++) if (Math.hypot(x - freiPlaetze[i].x, z - freiPlaetze[i].z) < 0.7 + r * 0.7) return false;
      return true;
    }

    /* ---------- Materialien, Texturen ---------- */
    function textur(w, h, zeichne, { kachel = false } = {}) {
      const c = document.createElement('canvas');
      c.width = w; c.height = h;
      zeichne(c.getContext('2d'), w, h);
      const t = new T.CanvasTexture(c);
      t.colorSpace = T.SRGBColorSpace;
      t.anisotropy = 8;
      if (kachel) t.wrapS = t.wrapT = T.RepeatWrapping;
      Z.texturen.push(t);
      return t;
    }
    function stoff(o = {}) {
      const { farbe = '#ffffff', rand = 0, randFarbe = '#fff2c8', wind = 0, windAb = 0, doppel = false, leuchten = 0, leuchtFarbe = farbe, map = null, glatt: rund = true, klar = false, deck = 1, nebelMax = 1, nah = false } = o;
      const key = [farbe, rand, randFarbe, wind, windAb, doppel, leuchten, leuchtFarbe, map ? map.uuid : '', rund, klar, deck, nebelMax, nah].join('|');
      let m = Z.materialien.get(key);
      if (m) return m;
      m = new T.MeshLambertMaterial({
        color: farbe, vertexColors: true, flatShading: !rund, side: doppel ? T.DoubleSide : T.FrontSide, map,
        transparent: klar, opacity: deck, depthWrite: !klar,
      });
      if (leuchten) { m.emissive = new T.Color(leuchtFarbe); m.emissiveIntensity = leuchten; }
      if (rand || wind || nebelMax < 1 || nah) {
        const uRand = { value: new T.Color(randFarbe).multiplyScalar(rand) };
        m.onBeforeCompile = (sh) => {
          if (nebelMax < 1) {
            sh.fragmentShader = sh.fragmentShader.replace('#include <fog_fragment>', `#ifdef USE_FOG
                gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, min(${nebelMax.toFixed(3)}, smoothstep(fogNear, fogFar, vFogDepth)));
              #endif`);
          }
          if (rand) {
            sh.uniforms.uRand = uRand;
            sh.fragmentShader = sh.fragmentShader
              .replace('#include <common>', '#include <common>\nuniform vec3 uRand;')
              .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
                { float rf = pow( 1.0 - saturate( abs( dot( normal, normalize( vViewPosition ) ) ) ), 2.6 );
                  totalEmissiveRadiance += uRand * rf * ( 0.3 + 0.7 * diffuseColor.rgb ); }`);
          }
          if (wind) {
            sh.uniforms.uZeit = Z.zeit;
            sh.uniforms.uWind = Z.wind;
            sh.vertexShader = sh.vertexShader
              .replace('#include <common>', '#include <common>\nuniform float uZeit;\nuniform float uWind;')
              .replace('#include <begin_vertex>', `#include <begin_vertex>
                { float hh = max( 0.0, position.y - ${windAb.toFixed(3)} );
                  float ph = position.x * 0.7;
                  #ifdef USE_INSTANCING
                    ph = instanceMatrix[3].x * 0.33 + instanceMatrix[3].z * 0.21;
                  #else
                    ph += modelMatrix[3].x * 0.33 + modelMatrix[3].z * 0.21;
                  #endif
                  float w = ( sin( uZeit * 1.7 + ph ) + 0.45 * sin( uZeit * 3.3 + ph * 2.1 ) ) * uWind * ${wind.toFixed(4)} * hh * hh;
                  transformed.x += w; transformed.z += w * 0.5; }`);
          }
          // Gepflanztes, das beim Wischen dicht vor die Kamera gerät, duckt sich (sonst riesig und angeschnitten)
          if (nah) {
            sh.vertexShader = sh.vertexShader.replace('#include <project_vertex>', `#ifdef USE_INSTANCING
                { vec4 fuss = viewMatrix * modelMatrix * instanceMatrix * vec4( 0.0, 0.0, 0.0, 1.0 );
                  transformed *= mix( 0.16, 1.0, smoothstep( 6.5, 12.5, -fuss.z ) ); }
              #endif
              #include <project_vertex>`);
          }
        };
        m.customProgramCacheKey = () => ['reise', rand ? 'r' : '', wind, windAb, nebelMax, nah ? 'n' : ''].join(':');
      }
      Z.materialien.set(key, m);
      return m;
    }

    /* ---------- Geometrie-Helfer (alle: ohne Index, position/normal/color) ---------- */
    const tmpC = new T.Color();
    function fertig(g) {
      let o = g.index ? g.toNonIndexed() : g;
      if (o !== g) g.dispose();
      Object.keys(o.attributes).forEach((k) => { if (k !== 'position' && k !== 'normal' && k !== 'color') o.deleteAttribute(k); });
      if (!o.attributes.normal) o.computeVertexNormals();
      return o;
    }
    function faerbe(g, farbe) {
      const p = g.attributes.position, no = g.attributes.normal;
      const a = new Float32Array(p.count * 3);
      const fn = typeof farbe === 'function' ? farbe : null;
      if (!fn) tmpC.set(farbe);
      for (let i = 0; i < p.count; i++) {
        if (fn) tmpC.set(fn(p.getX(i), p.getY(i), p.getZ(i), no.getX(i), no.getY(i), no.getZ(i)));
        a[i * 3] = tmpC.r; a[i * 3 + 1] = tmpC.g; a[i * 3 + 2] = tmpC.b;
      }
      g.setAttribute('color', new T.BufferAttribute(a, 3));
      return g;
    }
    /** Farbverlauf von unten (a bei y0) nach oben (b bei y1) */
    function verlauf(g, a, b, y0, y1) {
      const A = new T.Color(a), B = new T.Color(b), c = new T.Color();
      if (y0 == null) { g.computeBoundingBox(); y0 = g.boundingBox.min.y; y1 = g.boundingBox.max.y; }
      return faerbe(g, (x, y) => c.copy(A).lerp(B, glatt(y0, y1, y)));
    }
    const M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), P = V3(0, 0, 0), K = V3(1, 1, 1);
    /** verschieben/drehen/skalieren (p, r: Arrays; s: Zahl oder Array) */
    function setze(g, p = [0, 0, 0], r = [0, 0, 0], s = 1) {
      E.set(r[0], r[1], r[2]);
      Q.setFromEuler(E);
      P.set(p[0], p[1], p[2]);
      if (Array.isArray(s)) K.set(s[0], s[1], s[2]); else K.set(s, s, s);
      g.applyMatrix4(M.compose(P, Q, K));
      return g;
    }
    function fuege(liste) {
      const g = T.addons.mergeGeometries(liste.map((x) => (x.attributes.color ? x : faerbe(x, '#ffffff'))));
      liste.forEach((x) => x.dispose());
      return g;
    }
    const flach = (g) => { // ohne Index und uv (zum Zusammenfügen)
      const o = g.index ? g.toNonIndexed() : g;
      if (o !== g) g.dispose();
      o.deleteAttribute('uv');
      return o;
    };
    const geo = {
      faerbe, verlauf, setze, fuege, flach,
      kugel: (r, farbe, seg = 14) => faerbe(fertig(new T.SphereGeometry(r, seg, Math.max(6, Math.round(seg * 0.7)))), farbe),
      /** knubbelige Kugel mit weichen Normalen */
      blob: (r, detail = 1, beule = 0.18, saat = 1) => {
        let g = new T.IcosahedronGeometry(r, detail);
        g.deleteAttribute('uv');
        g.deleteAttribute('normal');
        g = T.addons.mergeVertices(g, r * 1e-3);
        const p = g.attributes.position;
        for (let i = 0; i < p.count; i++) {
          const x = p.getX(i) / r, y = p.getY(i) / r, z = p.getZ(i) / r;
          const k = 1 + beule * (Math.sin(x * 3.1 + saat) * Math.sin(y * 2.7 + saat * 2) * Math.sin(z * 3.4 + saat * 3) + 0.5 * Math.sin((x + y - z) * 5 + saat));
          p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k);
        }
        g.computeVertexNormals();
        return fertig(g);
      },
      zylinder: (rOben, rUnten, h, seg = 10, farbe = '#ffffff', ringe = 1, offen = false) => faerbe(fertig(new T.CylinderGeometry(rOben, rUnten, h, seg, ringe, offen).translate(0, h / 2, 0)), farbe),
      kegel: (r, h, seg = 10, farbe = '#ffffff') => faerbe(fertig(new T.ConeGeometry(r, h, seg).translate(0, h / 2, 0)), farbe),
      // Rundung kostet Dreiecke (2 Stufen: 300 je Kiste): kaum sichtbare Fasen bleiben eckig, kleine einstufig
      kiste: (b, h, t, farbe = '#ffffff', rund = 0.06) => faerbe(fertig(rund >= 0.035 ? new T.addons.RoundedBoxGeometry(b, h, t, rund < 0.1 ? 1 : 2, Math.min(rund, b / 2.1, h / 2.1, t / 2.1)) : new T.BoxGeometry(b, h, t)), farbe),
      /** Schlauch entlang von Punkten [[x,y,z]…]; radius: Zahl oder fn(u) */
      rohr: (punkte, radius, farbe = '#ffffff', seg = 16, rund = 7) => {
        const kurve = new T.CatmullRomCurve3(punkte.map((q) => V3(q[0], q[1], q[2])));
        const g = new T.TubeGeometry(kurve, seg, 1, rund, false);
        const p = g.attributes.position, c = V3(0, 0, 0), v = V3(0, 0, 0);
        for (let i = 0; i <= seg; i++) {
          const u = i / seg;
          kurve.getPointAt(u, c);
          const r = typeof radius === 'function' ? radius(u) : radius;
          for (let j = 0; j <= rund; j++) {
            const k = i * (rund + 1) + j;
            v.fromBufferAttribute(p, k).sub(c).multiplyScalar(r).add(c);
            p.setXYZ(k, v.x, v.y, v.z);
          }
        }
        return faerbe(fertig(g), farbe);
      },
    };
    function netz(g, m, { schatten = false, empfang = true } = {}) {
      const mesh = new T.Mesh(g, m);
      mesh.castShadow = schatten;
      mesh.receiveShadow = empfang;
      return mesh;
    }

    /* ---------- Instanzen (in Wegabschnitten, damit nur Sichtbares gezeichnet wird) ---------- */
    function instanzen(g, m, liste, { schatten = false, empfang = true, stueck = 24, dichte = null, name = '' } = {}) {
      const teile = new Map();
      liste.forEach((e) => {
        const k = Math.floor(e.z / stueck);
        if (!teile.has(k)) teile.set(k, []);
        teile.get(k).push(e);
      });
      const col = new T.Color();
      const out = [];
      teile.forEach((l) => {
        // gemischt: ein Anfangsstück der Liste ist gleichmäßig verteilt (Qualitätsstufen)
        for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); const t = l[i]; l[i] = l[j]; l[j] = t; }
        const im = new T.InstancedMesh(g, m, l.length);
        l.forEach((e, i) => {
          E.set(e.rx || 0, e.ry || 0, e.rz || 0);
          Q.setFromEuler(E);
          P.set(e.x, e.y, e.z);
          const s = e.s == null ? 1 : e.s;
          K.set(e.sx == null ? s : e.sx, e.sy == null ? s : e.sy, e.sz == null ? s : e.sz);
          im.setMatrixAt(i, M.compose(P, Q, K));
          im.setColorAt(i, col.set(e.farbe || '#ffffff'));
        });
        im.computeBoundingSphere();
        im.castShadow = schatten;
        im.receiveShadow = empfang;
        im.name = name;
        im.userData.voll = l.length;
        if (dichte) Z.dichten.push({ mesh: im, art: dichte });
        scene.add(im);
        out.push(im);
      });
      return out;
    }

    /** Streuen mit Mindestabstand: [{x,y,z,s,d,r}] */
    function streue({ n: anzahl, sVon: a = -16, sBis: b = torS + 40, dMin = 2, dMax = 20, seite = 0, luft = 0, frei: f = 0.3, rand = 1 } = {}) {
      const out = [], gitter = new Map();
      const zelle = Math.max(0.5, luft);
      let versuche = anzahl * 6;
      while (out.length < anzahl && versuche-- > 0) {
        const s = a + rng() * (b - a);
        const seit = seite || (rng() < 0.5 ? -1 : 1);
        const d = dMin + Math.pow(rng(), rand) * (dMax - dMin);
        const p = punkt(s, seit * d);
        if (f != null && f !== false && !frei(p.x, p.z, f)) continue;
        if (luft) {
          const gx = Math.floor(p.x / zelle), gz = Math.floor(p.z / zelle);
          let nah = false;
          for (let i = -1; i <= 1 && !nah; i++) for (let j = -1; j <= 1 && !nah; j++) {
            const l = gitter.get((gx + i) + ',' + (gz + j));
            if (l && l.some((q) => Math.hypot(q.x - p.x, q.z - p.z) < luft)) nah = true;
          }
          if (nah) continue;
          const k = gx + ',' + gz;
          if (!gitter.has(k)) gitter.set(k, []);
          gitter.get(k).push(p);
        }
        out.push({ x: p.x, z: p.z, y: boden(p.x, p.z), s, d: seit * d, r: rng() });
      }
      return out;
    }

    /* ---------- weiche runde Textur für Teilchen ---------- */
    let punktTex = null, sternTex = null;
    const weich = () => punktTex || (punktTex = textur(64, 64, (g) => {
      const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      r.addColorStop(0, 'rgba(255,255,255,1)');
      r.addColorStop(0.35, 'rgba(255,255,255,0.75)');
      r.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = r;
      g.fillRect(0, 0, 64, 64);
    }));
    const stern = () => sternTex || (sternTex = textur(64, 64, (g) => {
      g.translate(32, 33);
      g.beginPath();
      for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU - Math.PI / 2, r = i % 2 ? 13 : 30; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
      g.closePath();
      g.fillStyle = '#ffffff';
      g.lineJoin = 'round';
      g.lineWidth = 4;
      g.strokeStyle = '#ffffff';
      g.stroke();
      g.fill();
    }));

    /* ---------- Schwebeteilchen (Shader, 1 Zeichenaufruf) ---------- */
    function partikel({ art = 'gluehwuermchen', n: anzahl = 90, farbe = '#ffe98a', groesse = 0.3, hoehe = [0.4, 3.5], weite = 11 } = {}) {
      const pos = new Float32Array(anzahl * 3), ph = new Float32Array(anzahl);
      for (let i = 0; i < anzahl; i++) {
        const s = -8 + rng() * (torS + 20);
        const p = punkt(s, (rng() - 0.5) * 2 * weite);
        pos[i * 3] = p.x;
        pos[i * 3 + 1] = boden(p.x, p.z) + hoehe[0] + rng() * (hoehe[1] - hoehe[0]);
        pos[i * 3 + 2] = p.z;
        ph[i] = rng() * 100;
      }
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.BufferAttribute(pos, 3));
      g.setAttribute('phase', new T.BufferAttribute(ph, 1));
      const glimmt = art === 'gluehwuermchen';
      const fall = art === 'schnee' ? -1 : art === 'blasen' ? 1 : 0;
      const m = new T.ShaderMaterial({
        uniforms: { uZeit: Z.zeit, uFarbe: { value: new T.Color(farbe).multiplyScalar(glimmt ? 2.2 : 1) }, uGroesse: { value: groesse }, uHoehe: { value: 600 }, uTex: { value: weich() }, uRuhe: Z.wind },
        vertexShader: `
          uniform float uZeit, uGroesse, uHoehe, uRuhe;
          attribute float phase;
          varying float vA;
          void main() {
            vec3 p = position;
            float t = uZeit * (0.25 + 0.75 * uRuhe);
            p.x += sin(t * 0.6 + phase) * 0.7;
            p.z += cos(t * 0.45 + phase * 1.7) * 0.7;
            p.y += sin(t * 0.9 + phase * 2.3) * 0.35;
            ${fall ? `p.y += mod(t * ${(fall * 0.6).toFixed(2)} + phase, 6.0) - 3.0;` : ''}
            vec4 mv = modelViewMatrix * vec4(p, 1.0);
            gl_Position = projectionMatrix * mv;
            gl_PointSize = clamp(uGroesse * uHoehe / -mv.z, 1.0, 46.0);
            vA = ${glimmt ? 'smoothstep(-0.2, 0.7, sin(uZeit * 2.2 + phase * 5.0))' : '0.75'} * smoothstep(2.5, 8.0, -mv.z) * (1.0 - smoothstep(55.0, 85.0, -mv.z));
          }`,
        fragmentShader: `
          uniform vec3 uFarbe; uniform sampler2D uTex;
          varying float vA;
          void main() {
            float a = texture2D(uTex, gl_PointCoord).a * vA;
            if (a < 0.01) discard;
            gl_FragColor = vec4(uFarbe, a);
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
          }`,
        transparent: true, depthWrite: false, blending: glimmt ? T.AdditiveBlending : T.NormalBlending,
      });
      const pts = new T.Points(g, m);
      pts.frustumCulled = false;
      pts.renderOrder = 4;
      scene.add(pts);
      Z.partikel.push({ pts, voll: anzahl, mat: m });
      return pts;
    }

    /* ---------- segelnde Blätter (um den Blickpunkt herum) ---------- */
    function fallend({ n: anzahl = 36, farben = ['#ffb13b', '#ff7a3d', '#ffd84a'], groesse = 0.24, weite = 9 } = {}) {
      const form = new T.BufferGeometry();
      form.setAttribute('position', new T.BufferAttribute(new Float32Array([0, 0.5, 0, -0.3, 0, 0.06, 0, -0.5, 0, 0, 0.5, 0, 0, -0.5, 0, 0.3, 0, 0.06]), 3));
      form.computeVertexNormals();
      faerbe(form, '#ffffff');
      const im = new T.InstancedMesh(form, stoff({ doppel: true, leuchten: 0.18, leuchtFarbe: '#ffb040' }), anzahl);
      const L = [];
      const col = new T.Color();
      for (let i = 0; i < anzahl; i++) {
        L.push({ x: (rng() - 0.5) * 2 * weite, y: rng() * 8, z: -rng() * 26 + 6, v: 0.45 + rng() * 0.45, p: rng() * 10 });
        im.setColorAt(i, col.set(farben[i % farben.length]));
      }
      im.frustumCulled = false;
      scene.add(im);
      Z.dichten.push({ mesh: im, art: 'partikel' });
      im.userData.voll = anzahl;
      Z.anim.push((dt, t) => {
        const s = Z.sicht, cx = wegX(s), y0 = basis(s);
        const tt = t * (W.reducedMotion ? 0.3 : 1);
        for (let i = 0; i < anzahl; i++) {
          const b = L[i];
          const y = 8 - ((b.y + tt * b.v) % 8);
          P.set(cx + b.x + Math.sin(tt * 1.1 + b.p) * 0.9, y0 + y, -s + b.z + Math.cos(tt * 0.7 + b.p) * 0.5);
          E.set(tt * 1.8 * b.v + b.p, b.p, Math.sin(tt * 2 + b.p) * 1.2);
          Q.setFromEuler(E);
          K.set(groesse, groesse, groesse);
          im.setMatrixAt(i, M.compose(P, Q, K));
        }
        im.instanceMatrix.needsUpdate = true;
      });
      return im;
    }

    /* ---------- Schmetterlinge ---------- */
    function schmetterlinge({ n: anzahl = 7, farben = ['#ff6fb5', '#ffd23f', '#4fc3ff', '#b57bff', '#ff8a3d'] } = {}) {
      const fluegel = () => {
        const form = new T.Shape();
        form.moveTo(0, 0.02);
        form.bezierCurveTo(0.12, 0.42, 0.55, 0.5, 0.5, 0.18);
        form.bezierCurveTo(0.48, 0.05, 0.3, 0.02, 0.26, 0.0);
        form.bezierCurveTo(0.45, -0.08, 0.36, -0.42, 0.16, -0.32);
        form.bezierCurveTo(0.06, -0.26, 0.02, -0.12, 0, -0.04);
        const g = new T.ShapeGeometry(form, 5).rotateX(-Math.PI / 2);
        return verlaufX(fertig(g));
      };
      const verlaufX = (g) => faerbe(g, (x) => (Math.abs(x) > 0.36 ? '#ffffff' : Math.abs(x) > 0.1 ? '#f2f2f2' : '#6b5a4a'));
      const leib = geo.setze(geo.kugel(1, '#3b2c28', 8), [0, 0, 0], [0, 0, 0], [0.035, 0.04, 0.24]);
      const l = setze(fluegel(), [0, 0, 0], [0, 0, 0], [-1, 1, 1]);
      const g = fuege([fluegel(), l, leib]);
      const m = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide, emissive: '#ffffff', emissiveIntensity: 0.12 });
      m.onBeforeCompile = (sh) => {
        sh.uniforms.uZeit = Z.zeit;
        sh.vertexShader = sh.vertexShader
          .replace('#include <common>', '#include <common>\nuniform float uZeit;')
          .replace('#include <begin_vertex>', `#include <begin_vertex>
            { float ph = instanceMatrix[3].x * 3.0;
              float a = sin(uZeit * 17.0 + ph) * 0.95 + 0.25;
              float ax = abs(transformed.x);
              transformed.x = sign(transformed.x) * ax * cos(a);
              transformed.y += ax * sin(a); }`);
      };
      m.customProgramCacheKey = () => 'reise-falter';
      Z.materialien.set('falter', m);
      const im = new T.InstancedMesh(g, m, anzahl);
      const col = new T.Color(), L = [];
      for (let i = 0; i < anzahl; i++) {
        const s = 2 + rng() * (torS - 4), seit = rng() < 0.5 ? -1 : 1;
        L.push({ s: i < 2 ? 5 + i * 6 : s, off: seit * (1.5 + rng() * 3), y: 1 + rng() * 1.6, p: rng() * 20, r: 0.8 + rng() * 1.2 });
        im.setColorAt(i, col.set(farben[i % farben.length]));
      }
      im.frustumCulled = false;
      scene.add(im);
      Z.anim.push((dt, t) => {
        const tt = t * (W.reducedMotion ? 0.25 : 1);
        for (let i = 0; i < anzahl; i++) {
          const b = L[i];
          const c = punkt(b.s, b.off);
          const a = tt * 0.55 / b.r + b.p;
          const x = c.x + Math.cos(a) * b.r, z = c.z + Math.sin(a * 1.3) * b.r;
          const vx = -Math.sin(a), vz = Math.cos(a * 1.3) * 1.3;
          P.set(x, basis(b.s) + b.y + Math.sin(tt * 2.3 + b.p) * 0.25, z);
          E.set(0, Math.atan2(vx, vz), 0);
          Q.setFromEuler(E);
          K.set(0.62, 0.62, 0.62);
          im.setMatrixAt(i, M.compose(P, Q, K));
        }
        im.instanceMatrix.needsUpdate = true;
      });
      return im;
    }

    /* ---------- Lichtstrahlen ---------- */
    let strahlTex = null;
    function lichtstrahlen(liste, farbe = '#fff1b8') {
      strahlTex = strahlTex || textur(128, 256, (g, w, h) => {
        for (let x = 0; x < w; x++) {
          const u = x / (w - 1);
          const a = Math.pow(Math.sin(Math.PI * u), 2.2) * (0.75 + 0.25 * Math.sin(u * 23) * Math.sin(u * 9 + 1));
          const gr = g.createLinearGradient(0, 0, 0, h);
          gr.addColorStop(0, 'rgba(255,255,255,0)');
          gr.addColorStop(0.25, 'rgba(255,255,255,' + (a * 0.9).toFixed(3) + ')');
          gr.addColorStop(0.7, 'rgba(255,255,255,' + (a * 0.45).toFixed(3) + ')');
          gr.addColorStop(1, 'rgba(255,255,255,0)');
          g.fillStyle = gr;
          g.fillRect(x, 0, 1, h);
        }
      });
      liste.forEach((e, i) => {
        const m = new T.MeshBasicMaterial({ map: strahlTex, color: farbe, transparent: true, opacity: e.staerke || 0.2, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, fog: false });
        const hoch = e.hoch || 16;
        const mesh = new T.Mesh(new T.PlaneGeometry(e.breite || 2.4, hoch).translate(0, hoch / 2, 0), m);
        const p = punkt(e.s, e.off);
        mesh.position.set(p.x, boden(p.x, p.z) - 0.4, p.z);
        mesh.rotation.z = e.neigung == null ? 0.38 : e.neigung;
        mesh.renderOrder = 3;
        scene.add(mesh);
        const basisDeck = m.opacity;
        Z.anim.push((dt, t) => {
          m.opacity = basisDeck * (0.78 + 0.22 * Math.sin(t * 0.7 + i * 1.9));
          // nah an der Kamera ausblenden (sonst ein heller Schleier über dem Bild)
          const nah = Z.camera.position.z - mesh.position.z;
          m.opacity *= glatt(5, 16, nah);
          mesh.visible = m.opacity > 0.005 && nah < 42; // jeder Strahl ist ein eigener Zeichenaufruf
        });
      });
    }

    /* ---------- Funken (Antippen, Ankommen) ---------- */
    const funkenPool = [];
    function funken(pos, farben = ['#fff3a0', '#ff9ad1', '#8fe3ff'], anzahl = 12, { gr = 0.42, kraft = 1 } = {}) {
      for (let i = 0; i < anzahl; i++) {
        let f = funkenPool.find((x) => !x.s.visible);
        if (!f) {
          if (funkenPool.length >= 30) return;
          const s = new T.Sprite(new T.SpriteMaterial({ map: stern(), transparent: true, depthWrite: false }));
          s.visible = false;
          s.renderOrder = 6;
          s.userData.funke = true; // darf weichen, wenn das Bild sonst zu viele Zeichenaufrufe braucht
          scene.add(s);
          f = { s, v: V3(0, 0, 0), t: 0, dur: 1, gr: 0.4 };
          funkenPool.push(f);
        }
        const a = (i / anzahl) * TAU + Math.random() * 0.5;
        f.s.visible = true;
        f.s.position.copy(pos);
        f.v.set(Math.cos(a) * (1.2 + Math.random()) * kraft, (2.2 + Math.random() * 2) * kraft, Math.sin(a) * 0.8 * kraft);
        f.t = 0;
        f.dur = 0.8 + Math.random() * 0.4;
        f.gr = gr * (0.7 + Math.random() * 0.6);
        f.s.material.color.set(farben[i % farben.length]).multiplyScalar(1.3);
      }
    }
    Z.anim.push((dt) => {
      for (const f of funkenPool) {
        if (!f.s.visible) continue;
        f.t += dt;
        const u = f.t / f.dur;
        if (u >= 1) { f.s.visible = false; continue; }
        f.v.y -= 5.5 * dt;
        f.s.position.addScaledVector(f.v, dt);
        f.s.scale.setScalar(f.gr * (1 - u * u));
        f.s.material.opacity = 1 - u * u * u;
        f.s.material.rotation += dt * 3;
      }
    });

    /* ---------- Fahne ---------- */
    function fahne(farbe = '#ff5a5a') {
      const g = new T.Group();
      const stange = fuege([
        geo.zylinder(0.055, 0.07, 2.5, 7, '#8a5a32'),
        geo.setze(geo.kugel(0.12, '#ffd34a', 10), [0, 2.56, 0]),
      ]);
      g.add(netz(stange, stoff({ rand: 0.25 }), { schatten: true }));
      const tuch = new T.PlaneGeometry(1.15, 0.72, 10, 3).translate(0.6, 2.08, 0);
      const p = tuch.attributes.position;
      for (let i = 0; i < p.count; i++) p.setY(i, 2.08 + (p.getY(i) - 2.08) * (1 - 0.55 * (p.getX(i) / 1.2))); // Wimpel läuft spitz zu
      const t = fertig(tuch);
      const c = new T.Color(farbe), hell = c.clone().lerp(new T.Color('#ffffff'), 0.45);
      faerbe(t, (x, y) => (Math.abs(y - 2.08) < 0.07 ? hell : c));
      const m = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide, emissive: c, emissiveIntensity: 0.18 });
      m.onBeforeCompile = (sh) => {
        sh.uniforms.uZeit = Z.zeit;
        sh.uniforms.uWind = Z.wind;
        sh.vertexShader = sh.vertexShader
          .replace('#include <common>', '#include <common>\nuniform float uZeit;\nuniform float uWind;')
          .replace('#include <begin_vertex>', `#include <begin_vertex>
            transformed.z += sin(uZeit * 5.0 - position.x * 5.0 + modelMatrix[3].x) * 0.14 * position.x * uWind;`);
      };
      m.customProgramCacheKey = () => 'reise-fahne';
      Z.materialien.set('fahne' + farbe + Z.materialien.size, m);
      const mesh = new T.Mesh(t, m);
      g.add(mesh);
      return g;
    }

    /* ---------- Bewohner ---------- */
    function klickbar(objekt, radius, fn, hoehe = radius * 0.6, s = null) {
      const k = { objekt, radius, fn, hoehe, s };
      Z.klicks.push(k);
      return k;
    }
    function bewohner(o) {
      // o.figur: Name einer selbst modellierten Figur (figuren.js), auf o.hoehe skaliert
      const f = o.figur ? api.figuren.mache(o.figur) : null;
      let obj = o.objekt;
      if (f) {
        obj = new T.Group();
        obj.add(f.gruppe);
        obj.scale.setScalar(o.hoehe ? o.hoehe / f.hoehe : 1);
      }
      const wrap = new T.Group(); // Hüpfer und Stauchen beim Antippen, unabhängig von der Figur
      wrap.add(obj);
      // am Boden: den Standplätzen der Gastgeber nach außen ausweichen (sonst stecken sie ineinander)
      let off = o.off;
      for (let i = 0; o.y == null && i < 6; i++) {
        const q = punkt(o.s, off);
        if (!freiPlaetze.some((w) => Math.hypot(w.x - q.x, w.z - q.z) < 1.9)) break;
        off += (off < 0 ? -1 : 1) * 0.7;
      }
      const p = punkt(o.s, off);
      const y = (o.y != null ? o.y : boden(p.x, p.z)) + (f ? f.schwebt : 0);
      wrap.position.set(p.x, y, p.z);
      wrap.rotation.y = o.dreh != null ? o.dreh : Math.atan2(wegX(o.s) - p.x, 5); // zum Weg und zum Kind
      scene.add(wrap);
      const b = { gruppe: wrap, figur: obj, name: o.figur || '', s: o.s, y, hopp: 0, ph: rng() * 10, naechste: 4 + rng() * 8 };
      const hoehe = o.hoehe || 1.2;
      b.antippen = () => {
        if (b.hopp > 0) return;
        b.hopp = 1;
        if (f) f.winke();
        if (o.ton && LT.sfx) o.ton(LT.sfx);
        else if (LT.sfx) LT.sfx.play('pop');
        funken(V3(wrap.position.x, b.y + hoehe * 0.9, wrap.position.z), o.funken, 10);
      };
      klickbar(wrap, o.radius || Math.max(0.7, hoehe * 0.55), b.antippen, hoehe * 0.5, o.s);
      Z.bewohner.push(b);
      const grund = obj.scale.x;
      Z.anim.push((dt, t) => {
        const fern = o.s - Z.sicht;
        wrap.visible = fern > -9 && fern < 30 * Z.weite;
        if (!wrap.visible) return;
        // dicht vor der Kamera: klein werden statt das Bild zu verdecken
        obj.scale.setScalar(grund * lerp(0.25, 1, glatt(-8.6, -5.2, fern)));
        if (f) f.tick(dt, t);
        // Flo kommt vorbei: still zurückwinken und hüpfen (einmal je Weg)
        const weg = Z.flo && Z.flo.weg;
        if (weg && !weg.still && weg.t > 0 && b.gruss !== weg && !W.reducedMotion && Math.abs(Z.flo.s - o.s) < 2.6) {
          b.gruss = weg;
          if (b.hopp <= 0) b.hopp = 1;
          if (f) f.winke(2);
        }
        if (b.hopp > 0) {
          b.hopp = Math.max(0, b.hopp - dt * 1.5);
          const u = 1 - b.hopp;
          const sprung = Math.abs(Math.sin(u * Math.PI * 2)) * (1 - u * 0.6);
          wrap.position.y = b.y + sprung * (o.hop == null ? 0.7 : o.hop);
          const q = Math.sin(u * Math.PI * 4) * 0.1 * (1 - u);
          wrap.scale.set(1 - q * 0.6, 1 + q, 1 - q * 0.6);
          if (!b.hopp) { wrap.position.y = b.y; wrap.scale.set(1, 1, 1); }
        }
        if (o.update) o.update(dt, t, b);
      });
      return b;
    }

    /* ==================================================================
       Thema holen
       ================================================================== */
    const api = {
      T, W, rng, PODEST, ende: torS, insel,
      stationen: orte,
      truheOrt: null, torOrt: null,
      x: wegX, punkt, sVon, abstand, boden, basis, wegHoehe, frei, streue,
      instanzen, stoff, netz, geo, textur,
      bewohner, klickbar,
      figuren: null, sinnbilder: null, sinnbild: null, welt: null, marke: null,
      partikel, fallend, schmetterlinge, lichtstrahlen, funken, fahne,
      weich, stern,
      animiere: (fn) => Z.anim.push(fn),
      add: (o) => { scene.add(o); return o; },
      zeit: Z.zeit,
      sicht: () => Z.sicht,
      bachBei,
      kamera: camera,
    };
    if (!W.reiseFiguren || !W.reiseSinnbilder) throw new Error('Reise: Figuren fehlen');
    api.figuren = W.reiseFiguren(api);
    api.sinnbilder = W.reiseSinnbilder(api);
    api.sinnbild = api.sinnbilder.baue;
    Z.zeichen = api.sinnbilder.zeichen; // Zeichen mit eigenem Gegenstand (Prüfung)
    // Wegende und Ziel stehen erst fest, wenn das Thema da ist; der Baukasten liest sie beim Bauen
    if (!W.reiseWelt) throw new Error('Reise: Baukasten fehlt');
    api.welt = W.reiseWelt(api);
    thema = baue(api) || {};
    Z.thema = thema;
    if (thema.wahrzeichen) { // großes Ziel am Wegende, von Anfang an zu sehen
      const s = torS + (thema.markeAbstand || 24);
      Z.marke = { s, x: wegX(s), z: -s, r: thema.markeRadius || 9 };
      api.marke = Z.marke;
    }
    const HI = Object.assign({}, STANDARD.himmel, thema.himmel);
    const NE = Object.assign({}, STANDARD.nebel, thema.nebel);
    const LI = Object.assign({}, STANDARD.licht, thema.licht);
    G = Object.assign({}, STANDARD.gelaende, thema.gelaende);
    const WEG = Object.assign({}, STANDARD.weg, thema.weg);
    if (thema.bach) {
      const b = Object.assign({ breite: 3.2, tief: '#1b7fa8', flach: '#6fd8d0', schaum: '#f2ffff', holz: '#b9773f', holzDunkel: '#7a4a26' }, thema.bach);
      b.halb = b.breite / 2 + 1.15;
      b.bogen = 0.55;
      Z.bach = b;
    }
    Z.licht = LI;
    Z.belichtung = LI.belichtung;
    orte.forEach((o) => { o.y = boden(o.x, o.z); });
    api.truheOrt = { s: truheS, x: wegX(truheS), z: -truheS, y: boden(wegX(truheS), -truheS) };
    api.torOrt = { s: torS, x: wegX(torS), z: -torS, y: boden(wegX(torS), -torS) };

    /* ---------- Himmel ---------- */
    scene.background = new T.Color(HI.horizont);
    scene.fog = new T.Fog(NE.farbe, NE.nah, NE.fern);
    Z.dunst = NE;
    const himmel = new T.Mesh(new T.SphereGeometry(300, 32, 18), new T.ShaderMaterial({
      uniforms: {
        uZeit: Z.zeit, uOben: { value: new T.Color(HI.oben) }, uMitte: { value: new T.Color(HI.mitte) }, uHorizont: { value: new T.Color(HI.horizont) },
        uSonne: { value: V3(HI.sonne[0], HI.sonne[1], HI.sonne[2]).normalize() }, uSonnenFarbe: { value: new T.Color(HI.sonnenFarbe) }, uWolken: { value: HI.wolken }, uSterne: { value: HI.sterne }, uFein: { value: 1 }, // 0: schwache Geräte
      },
      vertexShader: 'varying vec3 vD; void main() { vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `
        uniform vec3 uOben, uMitte, uHorizont, uSonne, uSonnenFarbe; uniform float uWolken, uSterne, uZeit, uFein;
        varying vec3 vD;
        float h2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float vn(vec2 p) { vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
          return mix(mix(h2(i), h2(i + vec2(1.0, 0.0)), u.x), mix(h2(i + vec2(0.0, 1.0)), h2(i + vec2(1.0, 1.0)), u.x), u.y); }
        float fbm(vec2 p) { float v = 0.0, a = 0.5; for (int i = 0; i < 4; i++) { v += a * vn(p); p = p * 2.1 + vec2(3.1, 1.7); a *= 0.5; } return v; }
        void main() {
          vec3 d = normalize(vD);
          float h = d.y;
          vec3 c = mix(uHorizont, uMitte, smoothstep(0.0, 0.16, h));
          c = mix(c, uOben, smoothstep(0.12, 0.6, h));
          c = mix(c, uOben * uOben, smoothstep(0.4, 1.0, h) * 0.35); // tieferes Blau im Zenit
          float s = max(dot(d, uSonne), 0.0);
          float tag = 1.0 - clamp(uSterne * 1.4, 0.0, 1.0);
          // warmer Schein am Horizont unter der Sonne
          float az = max(dot(normalize(d.xz + 1e-4), normalize(uSonne.xz)), 0.0);
          c += uSonnenFarbe * pow(az, 5.0) * (1.0 - smoothstep(0.0, 0.3, h)) * 0.2 * tag;
          c += uSonnenFarbe * (pow(s, 600.0) * 1.8 + pow(s, 120.0) * 0.45 + pow(s, 30.0) * 0.3 + pow(s, 5.0) * 0.12);
          // weiche Strahlen um die Sonne
          if (uFein > 0.5) {
            vec3 quer = normalize(cross(uSonne, vec3(0.0, 1.0, 0.0))), hoch = cross(quer, uSonne);
            float wi = atan(dot(d, hoch), dot(d, quer));
            float strahl = pow(0.5 + 0.5 * sin(wi * 13.0 + sin(wi * 5.0 + uZeit * 0.12) * 2.0), 3.0);
            c += uSonnenFarbe * strahl * pow(s, 9.0) * 0.16 * tag;
          }
          vec2 p = d.xz / (max(h, 0.0) + 0.22) * 1.7 + vec2(uZeit * 0.008, 0.0);
          float n = fbm(p);
          float w = smoothstep(0.48, 0.74, n) * smoothstep(0.02, 0.14, h) * uWolken;
          // Wolken mit Licht- und Schattenseite (zur Sonne hin heller, Rand leuchtet)
          float licht = 0.6;
          if (uFein > 0.5 && w > 0.0) licht = clamp((n - fbm(p + normalize(uSonne.xz) * 0.22)) * 4.5 + 0.55, 0.0, 1.0);
          vec3 wolke = mix(mix(uMitte, vec3(0.82, 0.85, 0.98), 0.72), vec3(1.0, 0.98, 0.94), licht);
          wolke += uSonnenFarbe * pow(s, 6.0) * (1.0 - smoothstep(0.55, 0.8, n)) * 0.45;
          c = mix(c, wolke, w);
          if (uSterne > 0.0) { vec2 q = d.xz / (abs(d.y) + 0.35) * 70.0; float st = step(0.985, h2(floor(q))) * smoothstep(0.35, 0.0, length(fract(q) - 0.5));
            c += vec3(st * uSterne * (0.7 + 0.3 * sin(uZeit * 2.0 + h2(floor(q)) * 40.0))); }
          gl_FragColor = vec4(c, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
      side: T.BackSide, depthWrite: false, fog: false,
    }));
    himmel.frustumCulled = false;
    himmel.renderOrder = -1000;
    scene.add(himmel);
    Z.himmel = himmel;

    /* ---------- Licht ---------- */
    // wärmere, kräftigere Sonne, etwas weniger Grundhelle: in den Schatten bleibt das kühle
    // Himmelslicht – warm gegen kühl macht die Formen plastisch (nachts kaum)
    const tag = 1 - clamp(HI.sterne * 1.4, 0, 1);
    const hemi = new T.HemisphereLight(new T.Color(LI.himmel).lerp(new T.Color('#b4ccff'), 0.3 * tag), LI.boden, LI.hemi * (1 - 0.18 * tag));
    const sonne = new T.DirectionalLight(new T.Color(LI.sonnenFarbe).lerp(new T.Color('#ffcf8a'), 0.4 * tag), LI.sonne * (1 + 0.42 * tag));
    sonne.castShadow = true;
    sonne.shadow.camera.left = -19; sonne.shadow.camera.right = 19;
    sonne.shadow.camera.top = 21; sonne.shadow.camera.bottom = -21;
    sonne.shadow.camera.near = 5; sonne.shadow.camera.far = 90;
    sonne.shadow.bias = -0.0006;
    sonne.shadow.normalBias = 0.05;
    sonne.shadow.radius = 4.5;
    sonne.shadow.intensity = 0.95; // nie ganz schwarz
    const gegen = new T.DirectionalLight('#bcd6ff', 0.6); // kühles Gegenlicht von vorn-seitlich (Kontur)
    gegen.position.set(12, 8, -18);
    scene.add(hemi, sonne, sonne.target, gegen);
    Z.sonne = sonne;
    // Nachmittagssonne schräg von der Seite (Seite wie im Thema): lange Schatten quer über den
    // Weg, die man neben Flo und den Bäumen auch sieht
    {
      const hoch = LI.stand[1], seite = LI.stand[0] < 0 ? -1 : 1;
      Z.sonnenStand = V3(seite * hoch * 0.75, hoch, hoch * 0.45);
    }
    if (W.scene && W.scene.environment) { scene.environment = W.scene.environment; scene.environmentIntensity = 0.4 - 0.05 * tag; }

    /* ---------- Gelände ---------- */
    {
      const detail = textur(256, 256, (g, w, h) => {
        g.fillStyle = '#e9e9e9';
        g.fillRect(0, 0, w, h);
        const r = W.rng(99);
        for (let i = 0; i < 2600; i++) {
          const x = r() * w, y = r() * h, hell = r() < 0.55;
          g.strokeStyle = hell ? 'rgba(255,255,255,0.75)' : 'rgba(120,140,100,0.4)';
          g.lineWidth = 1.2 + r() * 1.6;
          g.beginPath();
          [-w, 0, w].forEach((dx) => [-h, 0, h].forEach((dy) => { g.moveTo(x + dx, y + dy); g.lineTo(x + dx + (r() - 0.5) * 7, y + dy - 3 - r() * 7); }));
          g.stroke();
        }
      }, { kachel: true });
      const mat = new T.MeshLambertMaterial({ vertexColors: true, map: detail });
      Z.materialien.set('gelaende', mat);
      const [c0, c1, c2] = G.gras.map((c) => new T.Color(c));
      const c = new T.Color(), matsch = new T.Color('#8a7a4a'), grund = new T.Color('#2d6f72');
      const schrittZ = 1.25, zStueck = 40;
      const xs = []; // in Wegnähe fein, außen grob
      for (let x = -54; x < -17; x += 3.4) xs.push(x);
      for (let x = -17; x < 17; x += 1.2) xs.push(x);
      for (let x = 17; x < 54; x += 3.4) xs.push(x);
      xs.push(54);
      const nx = xs.length - 1;
      for (let za = 30; za > -(torS + 72); za -= zStueck) {
        const nz = Math.round(zStueck / schrittZ);
        const pos = new Float32Array((nx + 1) * (nz + 1) * 3), col = new Float32Array(pos.length), uv = new Float32Array((nx + 1) * (nz + 1) * 2), nor = new Float32Array(pos.length);
        const idx = [];
        let k = 0;
        for (let j = 0; j <= nz; j++) {
          const z = za - (j / nz) * zStueck;
          for (let i = 0; i <= nx; i++, k++) {
            const x = xs[i];
            const y = boden(x, z);
            pos[k * 3] = x; pos[k * 3 + 1] = y; pos[k * 3 + 2] = z;
            uv[k * 2] = x / 6; uv[k * 2 + 1] = z / 6;
            const e = 0.45;
            const nxv = boden(x - e, z) - boden(x + e, z), nzv = boden(x, z - e) - boden(x, z + e), l = Math.hypot(nxv, 2 * e, nzv);
            nor[k * 3] = nxv / l; nor[k * 3 + 1] = (2 * e) / l; nor[k * 3 + 2] = nzv / l;
            const d = abstand(x, z), ad = Math.abs(d), s = -z;
            const r1 = rausch(x * 0.16 + 5, z * 0.16), r2 = rausch(x * 0.55, z * 0.55 + 9);
            c.copy(c1).lerp(c2, glatt(0.45, 0.8, r1) * 0.85).lerp(c0, glatt(0.55, 0.2, r1));
            c.lerp(c2, glatt(4, 1.4, ad) * 0.45); // am Weg heller
            c.lerp(c0, glatt(9, 22, ad) * 0.65); // Waldboden
            c.multiplyScalar(0.92 + 0.18 * r2);
            if (Z.bach) {
              const dw = Math.abs(s - bachBei(x)), hw = Z.bach.breite / 2;
              c.lerp(matsch, glatt(hw + 1.1, hw + 0.2, dw));
              c.lerp(grund, glatt(hw + 0.1, hw - 0.7, dw));
            }
            if (G.farbe) G.farbe(c, x, z, d, s);
            col[k * 3] = c.r; col[k * 3 + 1] = c.g; col[k * 3 + 2] = c.b;
          }
        }
        for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
          const a = j * (nx + 1) + i, b = a + nx + 1;
          idx.push(a, a + 1, b, a + 1, b + 1, b);
        }
        const g = new T.BufferGeometry();
        g.setAttribute('position', new T.BufferAttribute(pos, 3));
        g.setAttribute('normal', new T.BufferAttribute(nor, 3));
        g.setAttribute('color', new T.BufferAttribute(col, 3));
        g.setAttribute('uv', new T.BufferAttribute(uv, 2));
        g.setIndex(idx);
        const m = netz(g, mat);
        m.name = 'gelaende';
        scene.add(m);
      }
    }

    /* ---------- Weg (Band mit weichem, unregelmäßigem Rand) ---------- */
    {
      const bild = textur(256, 512, (g, w, h) => {
        const r = W.rng(7);
        const rand = (y, p) => 20 + 9 * Math.sin((y / h) * TAU * 3 + p) + 6 * Math.sin((y / h) * TAU * 7 + p * 2);
        const form = (einzug) => {
          g.beginPath();
          for (let y = 0; y <= h; y += 8) g.lineTo(rand(y, 1) + einzug, y);
          for (let y = h; y >= 0; y -= 8) g.lineTo(w - rand(y, 4) - einzug, y);
          g.closePath();
        };
        g.fillStyle = WEG.rand; g.globalAlpha = 0.75; form(-9); g.fill(); g.globalAlpha = 1;
        g.fillStyle = WEG.fleck; form(2); g.fill();
        g.fillStyle = WEG.farbe; form(17); g.fill();
        const kachel = (fn) => [-h, 0, h].forEach((dy) => { g.save(); g.translate(0, dy); fn(); g.restore(); });
        for (let i = 0; i < 260; i++) {
          const x = 36 + r() * (w - 72), y = r() * h, gr = 1.5 + r() * 3.5, hell = r() < 0.5;
          kachel(() => { g.fillStyle = hell ? 'rgba(255,236,196,0.75)' : 'rgba(128,90,52,0.35)'; g.beginPath(); g.ellipse(x, y, gr, gr * 0.75, 0, 0, TAU); g.fill(); });
        }
        for (let i = 0; i < 26; i++) { // Trittsteine
          const x = 52 + r() * (w - 104), y = (i / 26) * h + r() * 12, rx = 13 + r() * 13, ry = rx * (0.6 + r() * 0.2), dreh = r() * 1.2 - 0.6;
          kachel(() => {
            g.fillStyle = 'rgba(100,70,40,0.35)'; g.beginPath(); g.ellipse(x + 2, y + 4, rx, ry, dreh, 0, TAU); g.fill();
            g.fillStyle = '#e8d2a6'; g.beginPath(); g.ellipse(x, y, rx, ry, dreh, 0, TAU); g.fill();
            g.fillStyle = 'rgba(255,250,230,0.65)'; g.beginPath(); g.ellipse(x - rx * 0.15, y - ry * 0.22, rx * 0.62, ry * 0.5, dreh, 0, TAU); g.fill();
          });
        }
      }, { kachel: true });
      const mat = new T.MeshLambertMaterial({ map: bild, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
      Z.materialien.set('weg', mat);
      const quer = [-0.5, -0.27, 0, 0.27, 0.5], breit = WEG.breite + 0.3;
      const stueck = (a, b) => {
        const nz = Math.max(2, Math.round((b - a) / 0.6));
        const pos = [], uv = [], idx = [];
        for (let j = 0; j <= nz; j++) {
          const s = a + ((b - a) * j) / nz;
          quer.forEach((q) => {
            const p = punkt(s, q * breit);
            pos.push(p.x, boden(p.x, p.z) + 0.045, p.z);
            uv.push(q + 0.5, s / (breit * 2));
          });
        }
        for (let j = 0; j < nz; j++) for (let i = 0; i < quer.length - 1; i++) {
          const k = j * quer.length + i, l = k + quer.length;
          idx.push(k, k + 1, l, k + 1, l + 1, l);
        }
        const g = new T.BufferGeometry();
        g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
        g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
        g.setIndex(idx);
        g.computeVertexNormals();
        const m = netz(g, mat);
        m.name = 'weg';
        m.renderOrder = -2;
        scene.add(m);
      };
      const teile = Z.bach ? [[-26, Z.bach.s - Z.bach.halb + 0.25], [Z.bach.s + Z.bach.halb - 0.25, torS + 34]] : [[-26, torS + 34]];
      teile.forEach(([a, b]) => { for (let x = a; x < b; x += 30) stueck(x, Math.min(b, x + 30)); });
    }

    /* ---------- Bach und Brücke ---------- */
    if (Z.bach) baueBach(Z.bach);
    function baueBach(B) {
      const y = basis(B.s) - 0.42;
      const nx = 120, pos = [], uv = [], idx = [];
      for (let i = 0; i <= nx; i++) {
        const x = -54 + (i / nx) * 108;
        const s = bachBei(x), hw = B.breite / 2 + 0.75;
        pos.push(x, y, -(s - hw), x, y, -(s + hw));
        uv.push(x, 0, x, 1);
      }
      for (let i = 0; i < nx; i++) { const k = i * 2; idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); }
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
      g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
      g.setIndex(idx);
      const m = new T.ShaderMaterial({
        uniforms: T.UniformsUtils.merge([T.UniformsLib.fog, { uZeit: { value: 0 }, uTief: { value: new T.Color(B.tief) }, uFlach: { value: new T.Color(B.flach) }, uSchaum: { value: new T.Color(B.schaum) }, uHimmel: { value: new T.Color(HI.mitte) } }]),
        vertexShader: `
          varying vec2 vU; varying vec3 vW;
          #include <fog_pars_vertex>
          void main() {
            vU = uv;
            vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz;
            vec4 mvPosition = viewMatrix * w;
            gl_Position = projectionMatrix * mvPosition;
            #include <fog_vertex>
          }`,
        fragmentShader: `
          uniform float uZeit; uniform vec3 uTief, uFlach, uSchaum, uHimmel;
          varying vec2 vU; varying vec3 vW;
          #include <fog_pars_fragment>
          float h2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
          float vn(vec2 p) { vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
            return mix(mix(h2(i), h2(i + vec2(1.0, 0.0)), u.x), mix(h2(i + vec2(0.0, 1.0)), h2(i + vec2(1.0, 1.0)), u.x), u.y); }
          void main() {
            float t = uZeit;
            float n1 = vn(vec2(vU.x * 1.1 - t * 0.9, vU.y * 4.0 + sin(vU.x * 0.7 + t) * 0.4));
            float n2 = vn(vec2(vU.x * 2.3 - t * 1.4, vU.y * 7.0 - t * 0.2));
            float mitte = 1.0 - abs(vU.y - 0.5) * 2.0;
            vec3 c = mix(uFlach, uTief, smoothstep(0.15, 0.8, mitte + (n1 - 0.5) * 0.3));
            vec3 v = normalize(cameraPosition - vW);
            c = mix(c, uHimmel, 0.35 * pow(1.0 - clamp(v.y, 0.0, 1.0), 2.0) + 0.12);
            float streif = smoothstep(0.62, 0.8, n2) * smoothstep(0.45, 0.7, n1);
            c = mix(c, uSchaum, streif * 0.55);
            float ufer = smoothstep(0.28, 0.14, mitte + (vn(vec2(vU.x * 2.6 - t * 0.6, t * 0.35)) - 0.5) * 0.22);
            c = mix(c, uSchaum, ufer * 0.85);
            float glitzer = step(0.965, vn(vec2(vU.x * 9.0 - t * 2.2, vU.y * 26.0))) * smoothstep(0.3, 0.7, n1);
            c += vec3(glitzer * 0.9);
            gl_FragColor = vec4(c, 1.0);
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
            #include <fog_fragment>
          }`,
        fog: true,
      });
      m.uniforms.uZeit = Z.zeit;
      Z.materialien.set('wasser', m);
      const wasser = netz(g, m, { empfang: false });
      wasser.name = 'bach';
      scene.add(wasser);

      // Bogenbrücke: Planken, Wangen, Geländer, Laternen
      const teile = [];
      const a = B.s - B.halb, b = B.s + B.halb;
      const hoch = (s) => basis(B.s) + 0.06 + Math.sin(Math.PI * clamp((s - a) / (b - a), 0, 1)) * B.bogen;
      const breit = 2.7;
      const np = Math.round((b - a) / 0.42);
      for (let i = 0; i < np; i++) {
        const s = a + ((i + 0.5) / np) * (b - a);
        const p = punkt(s, 0);
        const neig = Math.atan((hoch(s + 0.1) - hoch(s - 0.1)) / 0.2);
        teile.push(setze(geo.kiste(breit + (rng() - 0.5) * 0.12, 0.14, ((b - a) / np) * 0.9, i % 2 ? B.holz : '#c8884c', 0.04), [p.x, hoch(s) - 0.07, p.z], [neig, -Math.atan(steigung(s)), 0]));
      }
      [-1, 1].forEach((seit) => {
        const wange = [], holm = [];
        for (let i = 0; i <= 8; i++) {
          const s = a + (i / 8) * (b - a), p = punkt(s, (seit * breit) / 2);
          wange.push([p.x, hoch(s) - 0.16, p.z]);
          holm.push([p.x, hoch(s) + 0.82, p.z]);
          if (i % 2 === 0) {
            const ende = i === 0 || i === 8;
            teile.push(setze(geo.zylinder(0.085, 0.11, ende ? 1.25 : 0.98, 7, B.holzDunkel), [p.x, hoch(s) - 0.12, p.z]));
            teile.push(setze(geo.kugel(0.13, B.holz, 8), [p.x, hoch(s) - 0.12 + (ende ? 1.27 : 1.0), p.z]));
          }
        }
        teile.push(geo.rohr(wange, 0.13, B.holzDunkel, 24, 6));
        teile.push(geo.rohr(holm, 0.075, B.holz, 24, 6));
      });
      const br = netz(fuege(teile), stoff({ rand: 0.3 }), { schatten: true });
      br.name = 'bruecke';
      scene.add(br);
    }

    /* ---------- Podeste und Zustände ---------- */
    const ringGeo = new T.RingGeometry(1.72, 2.3, 48, 1).rotateX(-Math.PI / 2);
    const ringTex = textur(8, 64, (g, w, h) => {
      const gr = g.createLinearGradient(0, 0, 0, h);
      gr.addColorStop(0, 'rgba(255,255,255,0)');
      gr.addColorStop(0.55, 'rgba(255,255,255,1)');
      gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr;
      g.fillRect(0, 0, w, h);
    });
    { // Ring-UV radial: v = 0 innen … 1 außen
      const p = ringGeo.attributes.position, uv = ringGeo.attributes.uv;
      for (let i = 0; i < p.count; i++) uv.setXY(i, 0.5, clamp((Math.hypot(p.getX(i), p.getZ(i)) - 1.72) / 0.58, 0, 1));
    }
    const schimmer = (farbe, deck, map) => new T.MeshBasicMaterial({ color: farbe, map, transparent: true, opacity: deck, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, fog: false });
    /** Lichtsäule: zur Seite (Blickwinkel) und nach oben hin ausgeblendet, ohne harte Kanten */
    const saeuleStoff = (farbe, deck) => new T.ShaderMaterial({
      uniforms: { uZeit: Z.zeit, uFarbe: { value: new T.Color(farbe) }, uDeck: { value: deck } },
      vertexShader: 'varying vec2 vU; varying vec3 vN, vV; void main() { vU = uv; vN = normalMatrix * normal; vec4 mv = modelViewMatrix * vec4(position, 1.0); vV = -mv.xyz; gl_Position = projectionMatrix * mv; }',
      fragmentShader: `
        uniform float uZeit, uDeck; uniform vec3 uFarbe; varying vec2 vU; varying vec3 vN, vV;
        void main() {
          float blick = pow(abs(dot(normalize(vN), normalize(vV))), 2.4);
          float hoch = pow(1.0 - vU.y, 1.8) * smoothstep(0.0, 0.1, vU.y);
          float streif = 0.72 + 0.28 * sin(vU.x * 62.8 + sin(vU.y * 8.0 - uZeit * 2.2) * 2.4);
          gl_FragColor = vec4(uFarbe, uDeck * blick * hoch * streif);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
      transparent: true, depthWrite: false, blending: T.AdditiveBlending,
    });
    function standardPodest() {
      const teile = [
        geo.zylinder(1.68, 1.95, PODEST - 0.1, 22, '#8d6a44'),
        setze(geo.zylinder(1.6, 1.68, 0.1, 22, '#86bf55'), [0, PODEST - 0.1, 0]),
        setze(faerbe(fertig(new T.TorusGeometry(1.6, 0.11, 5, 26).rotateX(Math.PI / 2)), '#5f9e3c'), [0, PODEST - 0.13, 0]),
      ];
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * TAU + rng() * 0.3;
        teile.push(setze(geo.blob(0.2 + rng() * 0.14, 1, 0.3, i), [Math.cos(a) * 1.86, 0.06, Math.sin(a) * 1.86], [rng(), rng() * 3, rng()], [1, 0.7, 1]));
      }
      return netz(fuege(teile), stoff({ rand: 0.2 }), { schatten: true });
    }
    /* Fahnen an geschafften Stationen: Stangen und Tücher in je einem Zeichenaufruf */
    const fahnen = (() => {
      const stange = fuege([geo.zylinder(0.055, 0.07, 2.7, 7, '#8a5a32'), setze(geo.kugel(0.13, '#ffd34a', 10), [0, 2.76, 0])]);
      const tuch = new T.PlaneGeometry(1.15, 0.72, 10, 3).translate(0.6, 2.28, 0);
      const p = tuch.attributes.position;
      for (let i = 0; i < p.count; i++) p.setY(i, 2.28 + (p.getY(i) - 2.28) * (1 - 0.55 * (p.getX(i) / 1.2)));
      const t = fertig(tuch);
      faerbe(t, (x, y) => (Math.abs(y - 2.28) < 0.07 ? '#ffffff' : '#c9c9c9'));
      const m = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide, emissive: '#ffffff', emissiveIntensity: 0.06 });
      m.onBeforeCompile = (sh) => {
        sh.uniforms.uZeit = Z.zeit;
        sh.uniforms.uWind = Z.wind;
        sh.vertexShader = sh.vertexShader
          .replace('#include <common>', '#include <common>\nuniform float uZeit;\nuniform float uWind;')
          .replace('#include <begin_vertex>', `#include <begin_vertex>
            transformed.z += sin(uZeit * 5.0 - position.x * 5.0 + instanceMatrix[3].x) * 0.14 * position.x * uWind;`);
      };
      m.customProgramCacheKey = () => 'reise-fahnen';
      Z.materialien.set('fahnen', m);
      const anzahl = Math.max(1, orte.length);
      const netze = [new T.InstancedMesh(stange, stoff({ rand: 0.25 }), anzahl), new T.InstancedMesh(t, m, anzahl)];
      const null0 = new T.Matrix4().makeScale(0, 0, 0), col = new T.Color();
      netze.forEach((im) => {
        im.frustumCulled = false;
        for (let i = 0; i < anzahl; i++) { im.setMatrixAt(i, null0); im.setColorAt(i, col.set('#ffffff')); }
        scene.add(im);
      });
      netze[0].castShadow = true;
      return {
        farbe(i, f) { netze[1].setColorAt(i, col.set(f)); netze[1].instanceColor.needsUpdate = true; },
        setze(o, an) {
          const m4 = an ? new T.Matrix4().compose(V3(o.seite * 1.5, PODEST, -0.8), new T.Quaternion().setFromAxisAngle(V3(0, 1, 0), o.seite > 0 ? 0 : 0.25), V3(1, 1, 1)).premultiply(o.gruppe.matrixWorld) : null0;
          netze.forEach((im) => { im.setMatrixAt(o.i, m4); im.instanceMatrix.needsUpdate = true; });
        },
      };
    })();

    orte.forEach((o) => {
      const st = o.station, def = st.def || {};
      const area = LT.areaById ? LT.areaById(def.area) : null;
      const info = { i: o.i, game: st.game, kind: st.kind, level: st.level, title: def.title, icon: def.icon, bereich: def.area, farbe: (area && area.color) || kapitel.color || '#3fae6a', seite: o.seite };
      const g = new T.Group();
      g.position.set(o.x, o.y, o.z);
      // Vorderseite zum Weg und zum Kind gedreht
      g.rotation.y = -o.seite * 0.55;
      let podest = null;
      if (thema.podest) podest = thema.podest(info);
      g.add(podest || standardPodest());
      // eigener Aufbau des Themas, sonst der Gegenstand zum Zeichen der Station
      let aufbau = thema.station ? thema.station(info) : null;
      if (!aufbau) { aufbau = api.sinnbild(info); aufbau.scale.setScalar(SINNBILD); }
      aufbau.position.y += PODEST;
      g.add(aufbau);
      o.gross = aufbau.scale.x;
      o.standY = aufbau.position.y;
      o.standDreh = aufbau.rotation.y;
      scene.add(g);
      const ring = new T.Mesh(ringGeo, schimmer('#ffd34a', 0.7, ringTex));
      ring.position.y = PODEST * 0.35;
      ring.renderOrder = 2;
      const saeule = new T.Mesh(new T.CylinderGeometry(1.55, 1.9, 6.5, 32, 1, true).translate(0, 3.25, 0), saeuleStoff('#ffdc66', 0.4));
      saeule.position.y = PODEST;
      saeule.renderOrder = 2;
      g.add(ring, saeule);
      o.gruppe = g;
      o.info = info;
      o.meister = false; // Insel: gemeisterte Spiele behalten ihre Fahne, auch wenn Flo davor steht
      o.teile = { ring, saeule };
      o.schmuck = aufbau;
      o.state = '';
      g.updateMatrixWorld(true);
      fahnen.farbe(o.i, info.farbe);
      klickbar(g, 2.2, () => ui && ui.tippStation(o.i), 1.5, o.s);
    });
    Z.anim.push((dt, t) => {
      for (const o of orte) {
        const tl = o.teile, cur = o.state === 'current';
        // Bodenringe nur in der Nähe (je Station ein Zeichenaufruf)
        if (o.state !== 'locked') tl.ring.visible = cur || o.s - Z.sicht < 28;
        if (tl.ring.visible) {
          const p = cur ? 0.5 + 0.5 * Math.sin(t * 3.4) : 0.5;
          tl.ring.scale.setScalar(cur ? 0.97 + 0.13 * p : 1);
          tl.ring.material.opacity = cur ? 0.5 + 0.35 * p : o.state === 'done' ? 0.55 : 0.3;
        }
        if (cur) {
          tl.saeule.material.uniforms.uDeck.value = 0.16 + 0.06 * Math.sin(t * 3.4);
          if (!W.reducedMotion && (o.funkeln = (o.funkeln || 0) - dt) <= 0 && Math.abs(o.s - Z.sicht) < 22) {
            o.funkeln = 0.55;
            funken(V3(o.x + (Math.random() - 0.5) * 2.8, o.y + 0.5, o.z + (Math.random() - 0.5) * 2), ['#fff3a0', '#ffd34a', '#ffffff'], 3, { gr: 0.36, kraft: 0.75 });
          }
        }
        // weit Entferntes nicht zeichnen (liegt ohnehin im Dunst), dicht vor der Kamera schrumpfen
        const fern = o.s - Z.sicht;
        o.gruppe.visible = fern > -9 && fern < 46 * Z.weite;
        o.schmuck.visible = fern < 37 * Z.weite;
        // die aktuelle Station lebt: ihr Gegenstand wippt; beim Ankommen hüpft er vor Freude
        let hoch = 0, dreh = 0, stauch = 0;
        if (!W.reducedMotion) {
          if (cur) { hoch = Math.abs(Math.sin(t * 1.7)) * 0.14; dreh = Math.sin(t * 0.85) * 0.14; }
          if (o.freude > 0 && !frost) {
            o.freude = Math.max(0, o.freude - dt * 0.8);
            const u = 1 - o.freude;
            hoch = Math.abs(Math.sin(u * Math.PI * 3)) * 0.8 * o.freude;
            stauch = Math.sin(u * Math.PI * 6) * 0.14 * o.freude;
            dreh = Math.PI * 2 * glatt(0, 0.7, u);
          }
        }
        o.schmuck.position.y = o.standY + hoch;
        o.schmuck.rotation.y = o.standDreh + dreh;
        const groesse = o.gross * lerp(0.25, 1, glatt(-7, -2.6, fern));
        o.schmuck.scale.set(groesse * (1 - stauch * 0.6), groesse * (1 + stauch), groesse * (1 - stauch * 0.6));
        const fahne1 = (o.state === 'done' || o.meister) && fern > -4.4 && fern < 40 * Z.weite;
        if (fahne1 !== o.fahne) { o.fahne = fahne1; fahnen.setze(o, fahne1); }
      }
    });
    Z.nebel = nebelWolke();

    /** Nebelschwaden um verschlossene Stationen (ein Zeichenaufruf für alle) */
    function nebelWolke() {
      const je = 7, max = orte.length * je;
      const pos = new Float32Array(max * 3), ph = new Float32Array(max);
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.BufferAttribute(pos, 3));
      g.setAttribute('phase', new T.BufferAttribute(ph, 1));
      const m = new T.ShaderMaterial({
        uniforms: { uZeit: Z.zeit, uHoehe: { value: 600 }, uTex: { value: weich() } },
        vertexShader: `
          uniform float uZeit, uHoehe; attribute float phase; varying float vA;
          void main() {
            vec3 p = position;
            float a = uZeit * 0.16 + phase;
            p.x += cos(a) * 1.55; p.z += sin(a) * 1.2 + 0.2; p.y += sin(a * 2.0) * 0.12;
            vec4 mv = modelViewMatrix * vec4(p, 1.0);
            gl_Position = projectionMatrix * mv;
            gl_PointSize = min(2.3 * uHoehe / -mv.z, 500.0);
            vA = smoothstep(5.0, 11.0, -mv.z) * (1.0 - smoothstep(48.0, 75.0, -mv.z));
          }`,
        fragmentShader: `
          uniform sampler2D uTex; varying float vA;
          void main() {
            vec2 p = vec2(gl_PointCoord.x, (gl_PointCoord.y - 0.5) * 1.9 + 0.5);
            if (p.y < 0.0 || p.y > 1.0) discard;
            float a = texture2D(uTex, p).a * 0.42 * vA;
            if (a < 0.01) discard;
            gl_FragColor = vec4(0.86, 0.91, 0.95, a);
            #include <colorspace_fragment>
          }`,
        transparent: true, depthWrite: false,
      });
      const pts = new T.Points(g, m);
      pts.frustumCulled = false;
      pts.renderOrder = 3;
      scene.add(pts);
      Z.partikel.push({ pts, mat: m, voll: null });
      return {
        setze() {
          let k = 0;
          orte.forEach((o) => {
            if (o.state !== 'locked') return;
            for (let i = 0; i < je; i++, k++) {
              pos[k * 3] = o.x; pos[k * 3 + 1] = o.y + 0.4 + (i % 2) * 0.35; pos[k * 3 + 2] = o.z;
              ph[k] = (i / je) * TAU + o.i;
            }
          });
          g.setDrawRange(0, k);
          g.attributes.position.needsUpdate = true;
          g.attributes.phase.needsUpdate = true;
        },
      };
    }

    /* ---------- Schatzkiste mit eigenem Deckel (Scharnier) ---------- */
    if (!insel) {
      const o = api.truheOrt;
      const g = new T.Group();
      g.position.set(o.x, o.y, o.z);
      const stufen = fuege([
        geo.zylinder(2.3, 2.55, 0.22, 26, '#a39d93'),
        setze(geo.zylinder(1.85, 2.0, 0.22, 26, '#c9c2b2'), [0, 0.22, 0]),
        setze(faerbe(fertig(new T.TorusGeometry(1.86, 0.07, 5, 30).rotateX(Math.PI / 2)), '#ffcf4a'), [0, 0.44, 0]),
      ]);
      g.add(netz(stufen, stoff({ rand: 0.2 }), { schatten: true }));
      const GOLD = stoff({ rand: 0.75, randFarbe: '#fff6c0', leuchten: 0.32, leuchtFarbe: '#c98600' });
      const B = 2.3, TI = 1.45, HO = 1.0;
      const holz = '#b04a26', dunkel = '#7a2c16';
      const kiste = new T.Group();
      kiste.position.y = 0.44;
      // Korpus: Boden und vier Wände (innen offen, damit man den Schatz sieht)
      const waende = [setze(geo.kiste(B, 0.16, TI, dunkel, 0.03), [0, 0.08, 0])];
      [1, -1].forEach((v) => waende.push(setze(geo.kiste(B, HO, 0.14, holz, 0.04), [0, HO / 2, v * (TI / 2 - 0.07)])));
      [1, -1].forEach((v) => waende.push(setze(geo.kiste(0.14, HO, TI - 0.2, holz, 0.04), [v * (B / 2 - 0.07), HO / 2, 0])));
      [0.34, 0.66].forEach((y) => waende.push(setze(geo.kiste(B + 0.01, 0.035, 0.02, dunkel, 0), [0, y, TI / 2])));
      kiste.add(netz(fuege(waende), stoff({ rand: 0.35 }), { schatten: true }));
      const beschlag = [];
      [-0.8, 0.8].forEach((x) => [1, -1].forEach((v) => beschlag.push(setze(geo.kiste(0.2, HO + 0.04, 0.07, '#ffcf33', 0.02), [x, HO / 2, v * (TI / 2 + 0.01)]))));
      [1, -1].forEach((v) => beschlag.push(setze(geo.kiste(B + 0.08, 0.13, 0.17, '#ffcf33', 0.04), [0, HO - 0.05, v * (TI / 2 - 0.06)])));
      [1, -1].forEach((v) => beschlag.push(setze(geo.kiste(0.17, 0.13, TI - 0.2, '#ffcf33', 0.04), [v * (B / 2 - 0.06), HO - 0.05, 0])));
      [1, -1].forEach((x) => [1, -1].forEach((v) => beschlag.push(setze(geo.kiste(0.22, 0.26, 0.22, '#ffb81f', 0.05), [x * (B / 2 - 0.08), 0.13, v * (TI / 2 - 0.08)]))));
      beschlag.push(setze(geo.kiste(0.44, 0.5, 0.1, '#ffe063', 0.08), [0, HO - 0.28, TI / 2 + 0.05]));
      beschlag.push(setze(geo.kugel(0.075, '#5a2a10', 10), [0, HO - 0.23, TI / 2 + 0.11], [0, 0, 0], [1, 1, 0.4]));
      beschlag.push(setze(geo.kiste(0.06, 0.16, 0.02, '#5a2a10', 0), [0, HO - 0.33, TI / 2 + 0.11]));
      kiste.add(netz(fuege(beschlag), GOLD, { schatten: true }));
      // Schatz im Inneren
      const schatz = [setze(geo.kugel(1, '#ffc01f', 20), [0, 0.55, 0], [0, 0, 0], [B / 2 - 0.18, 0.46, TI / 2 - 0.18])];
      for (let i = 0; i < 60; i++) {
        const a = rng() * TAU, r = Math.sqrt(rng());
        const x = Math.cos(a) * r * (B / 2 - 0.28), z = Math.sin(a) * r * (TI / 2 - 0.26);
        schatz.push(setze(geo.zylinder(0.14, 0.14, 0.05, 10, i % 4 ? '#ffd83f' : '#ffb31f'), [x, 0.55 + 0.45 * Math.sqrt(Math.max(0, 1 - r * r)) - 0.02, z], [(rng() - 0.5) * 0.9, rng() * 3, (rng() - 0.5) * 0.9]));
      }
      [['#ff4f9a', 0.5, 0.2], ['#35c8ff', -0.55, 0.05], ['#5dff8a', 0.05, -0.18], ['#b77bff', -0.15, 0.3], ['#ff5f5f', 0.7, -0.15]].forEach(([f, x, z]) => schatz.push(setze(faerbe(fertig(new T.OctahedronGeometry(0.17, 0)), f), [x, 1.02, z], [0.2, rng() * 3, 0.3], [1, 1.3, 1])));
      kiste.add(netz(fuege(schatz), stoff({ rand: 0.7, randFarbe: '#ffffff', leuchten: 0.45, leuchtFarbe: '#c98a00', glatt: false })));
      // Deckel: halbe Tonne, Scharnier an der Hinterkante
      const deckel = new T.Group();
      deckel.position.set(0, HO, -TI / 2);
      const halb = flach(new T.CylinderGeometry(TI / 2, TI / 2, B, 28, 1, false, 0, Math.PI).rotateZ(Math.PI / 2));
      faerbe(halb, (x, y, z) => (Math.sin(Math.atan2(y, z) * 9) > 0.93 ? dunkel : holz));
      setze(halb, [0, 0, TI / 2], [0, 0, 0], [1, 0.72, 1]);
      deckel.add(netz(halb, stoff({ rand: 0.35, doppel: true }), { schatten: true }));
      const reif = [-0.8, 0.8, -B / 2 + 0.04, B / 2 - 0.04].map((x) => setze(faerbe(flach(new T.TorusGeometry(TI / 2 + 0.01, 0.075, 6, 28, Math.PI).rotateY(Math.PI / 2)), '#ffcf33'), [x, 0, TI / 2], [0, 0, 0], [1, 0.72, 1]));
      reif.push(setze(geo.kiste(B + 0.06, 0.12, 0.12, '#ffcf33', 0.03), [0, 0.03, TI - 0.02]));
      reif.push(setze(geo.kiste(0.3, 0.3, 0.1, '#ffe063', 0.06), [0, 0.02, TI + 0.03]));
      deckel.add(netz(fuege(reif), GOLD));
      kiste.add(deckel);
      g.add(kiste);
      const gold = [];
      for (let i = 0; i < 46; i++) {
        const a = rng() * TAU, r = 1.45 + rng() * 0.75;
        gold.push(setze(geo.zylinder(0.14, 0.14, 0.045, 10, i % 5 ? '#ffd23f' : '#ffb31f'), [Math.cos(a) * r, (r < 1.86 ? 0.44 : 0.22) + rng() * 0.07, Math.sin(a) * r * 0.82], [(rng() - 0.5) * 0.7, rng() * 3, (rng() - 0.5) * 0.7]));
      }
      [['#ff5fa8', 1.55, 0.7], ['#49d6ff', -1.55, 0.7], ['#8dff7a', -1.35, -0.95]].forEach(([f, x, z]) => gold.push(setze(faerbe(fertig(new T.OctahedronGeometry(0.22, 0)), f), [x, 0.66, z], [0, rng() * 3, 0.3], [1, 1.35, 1])));
      g.add(netz(fuege(gold), stoff({ rand: 0.6, leuchten: 0.28, leuchtFarbe: '#c98a00', glatt: false }), { schatten: true }));
      const extra = thema.truhe ? thema.truhe() : null;
      if (extra) g.add(extra);
      const ring = new T.Mesh(ringGeo, schimmer('#ffd34a', 0.7, ringTex));
      ring.scale.setScalar(1.3);
      ring.position.y = 0.2;
      const saeule = new T.Mesh(new T.CylinderGeometry(1.8, 2.3, 8, 32, 1, true).translate(0, 4, 0), saeuleStoff('#ffdc66', 0.4));
      saeule.position.y = 0.4;
      g.add(ring, saeule);

      // Strahlenkranz hinter der offenen Kiste
      const kranz = new T.Mesh(new T.CircleGeometry(1, 40), new T.ShaderMaterial({
        uniforms: { uZeit: Z.zeit, uDeck: { value: 0 } },
        vertexShader: 'varying vec2 vU; void main() { vU = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: `
          uniform float uZeit, uDeck; varying vec2 vU;
          void main() {
            float r = length(vU), a = atan(vU.y, vU.x);
            float strahl = smoothstep(0.1, 0.9, sin(a * 11.0 + uZeit * 0.9) * 0.6 + sin(a * 5.0 - uZeit * 0.6) * 0.5);
            float al = uDeck * (1.0 - smoothstep(0.15, 1.0, r)) * (0.3 + 0.7 * strahl);
            gl_FragColor = vec4(mix(vec3(1.0, 0.97, 0.7), vec3(1.0, 0.72, 0.2), r), al);
            #include <colorspace_fragment>
          }`,
        transparent: true, depthWrite: false, blending: T.AdditiveBlending,
      }));
      kranz.position.set(0, 1.7, -1.1);
      kranz.scale.setScalar(4.2);
      kranz.visible = false;
      kranz.renderOrder = 3;
      g.add(kranz);

      // Münzen, die beim Öffnen herausspringen
      const MUENZEN = 70;
      const muenzen = new T.InstancedMesh(geo.zylinder(0.16, 0.16, 0.055, 12, '#ffd83f'), GOLD, MUENZEN);
      muenzen.count = 0;
      muenzen.frustumCulled = false;
      g.add(muenzen);
      const flug = [];
      for (let i = 0; i < MUENZEN; i++) {
        const a = rng() * TAU, v = 1.0 + rng() * 2.4;
        flug.push({ vx: Math.cos(a) * v, vz: Math.sin(a) * v * 0.6 + 0.5, vy: 4.4 + rng() * 3.6, t0: rng() * 0.45, dreh: rng() * 6, tempo: 4 + rng() * 8 });
      }
      const mm = new T.Matrix4(), mq = new T.Quaternion(), me = new T.Euler(), mp = V3(0, 0, 0), ms = V3(1, 1, 1);
      const werfe = (tk) => {
        muenzen.count = MUENZEN;
        flug.forEach((c, i) => {
          const u = Math.max(0, tk - c.t0), boden0 = 0.26;
          // Flugbahn bis zum Aufschlag
          const tf = (c.vy + Math.sqrt(c.vy * c.vy + 2 * 11 * (1.6 - boden0))) / 11;
          const w = Math.min(u, tf);
          mp.set(c.vx * w * 0.8, Math.max(boden0, 1.6 + c.vy * w - 5.5 * w * w), c.vz * w * 0.8);
          me.set(u < tf ? c.dreh + u * c.tempo : 0, c.dreh, u < tf ? u * c.tempo * 0.6 : 0);
          mq.setFromEuler(me);
          ms.setScalar(u > 0 ? 1 : 0);
          muenzen.setMatrixAt(i, mm.compose(mp, mq, ms));
        });
        muenzen.instanceMatrix.needsUpdate = true;
      };

      // Wer den Schatz bringt (Eule, Bäuerin, Delfin …)
      const schenker = new T.Group();
      const bote = api.figuren.mache(thema.schenker || 'eule');
      schenker.add(bote.gruppe);
      schenker.scale.setScalar(2.0 / bote.hoehe);
      schenker.position.set(-2.35, 0.3, 0.7);
      schenker.rotation.y = 0.35;
      schenker.visible = false;
      g.add(schenker);

      scene.add(g);
      Z.truhe = { s: o.s, x: o.x, y: o.y, z: o.z, gruppe: g, kiste, deckel, ring, saeule, state: '', bote, schenker };
      klickbar(g, 2.4, () => ui && ui.tippTruhe(), 1.1, o.s);
      const zurueckFedern = (u) => (u >= 1 ? 1 : 1 + 2.7 * Math.pow(u - 1, 3) + 1.7 * Math.pow(u - 1, 2));
      Z.anim.push((dt, t) => {
        const tr = Z.truhe, bereit = tr.state === 'ready', k = Z.kino, offen = tr.state === 'opened';
        const tk = k ? k.t : offen ? 99 : 0;
        const auf = k ? zurueckFedern(clamp((tk - 1.0) / 0.55, 0, 1)) : offen ? 1 : 0;
        // vorher rütteln: „gleich geht sie auf“
        const h = k ? (tk < 1.0 ? Math.max(0, Math.sin(tk * 19)) * tk * 0.5 : 0)
          : bereit && !W.reducedMotion ? Math.max(0, Math.sin(t * 5.5)) * Math.max(0, Math.sin(t * 1.4)) : 0;
        tr.kiste.position.y = 0.44 + h * 0.35;
        tr.kiste.rotation.z = h * Math.sin(t * 17) * 0.09;
        tr.deckel.rotation.x = -1.95 * auf - (bereit && !k ? h * 0.16 : 0);
        tr.ring.material.opacity = tr.state === 'locked' ? 0.2 : 0.6 + 0.3 * Math.sin(t * 3);
        tr.saeule.material.uniforms.uDeck.value = k ? glatt(0.9, 1.3, tk) * (0.4 - 0.18 * glatt(2, 3, tk)) : 0.34 + 0.12 * Math.sin(t * 3);
        tr.saeule.visible = bereit || !!k;
        kranz.visible = auf > 0.05 && Math.abs(tr.s - Z.sicht) < 30;
        kranz.material.uniforms.uDeck.value = k ? glatt(1.0, 1.35, tk) * (0.62 - 0.3 * glatt(2.2, 3.2, tk)) : 0.22;
        kranz.scale.setScalar(k ? 2.5 + 2.5 * glatt(1.0, 1.8, tk) : 3.2);
        if (k && tk >= 1.15 && !W.reducedMotion) werfe(tk - 1.15);
        else if (!k && muenzen.count) muenzen.count = 0;
        tr.schenker.visible = offen || (!!k && tk > 1.4);
        if (tr.schenker.visible) {
          const an = k ? glatt(1.4, 2.5, tk) : 1;
          tr.schenker.position.set(lerp(-5.2, schmal() ? -1.7 : -2.35, an), lerp(5.2, 0.3, an) + Math.sin(an * Math.PI) * 0.8, lerp(-1.5, 0.7, an));
          if (k && an < 1) tr.bote.winke(0.6);
          tr.bote.tick(dt, t);
        }
        if (tr.state !== 'locked' && !W.reducedMotion && (tr.funkeln = (tr.funkeln || 0) - dt) <= 0 && Math.abs(tr.s - Z.sicht) < 24) {
          tr.funkeln = k ? 0.22 : bereit ? 0.55 : 1.6;
          funken(V3(tr.x + (Math.random() - 0.5) * 3.6, tr.y + 0.8 + (k ? Math.random() * 1.5 : 0), tr.z + (Math.random() - 0.5) * 2), ['#fff3a0', '#ffd34a', '#ff9ad1', '#8fe3ff'], k ? 7 : bereit ? 5 : 2, { gr: k ? 0.5 : 0.34, kraft: k ? 1.3 : 0.7 });
        }
      });
    }

    /* ---------- Tor zum nächsten Ort ---------- */
    if (!insel) {
      const o = api.torOrt;
      const g = new T.Group();
      g.position.set(o.x, o.y, o.z);
      g.rotation.y = Math.atan(-steigung(o.s)) * 0.6;
      let bogen = thema.tor ? thema.tor() : null;
      if (!bogen) {
        const teile = [];
        [-1, 1].forEach((x) => teile.push(setze(geo.zylinder(0.32, 0.42, 3.4, 9, '#8a5a32'), [x * 2.1, 0, 0])));
        teile.push(geo.rohr([[-2.1, 3.3, 0], [-1.2, 4.4, 0], [0, 4.8, 0], [1.2, 4.4, 0], [2.1, 3.3, 0]], 0.28, '#8a5a32', 20, 7));
        bogen = netz(fuege(teile), stoff({ rand: 0.3 }), { schatten: true });
      }
      g.add(bogen);
      // Durchgang: wirbelndes Licht (offen) bzw. Wolke (noch verschlossen)
      const portal = new T.ShaderMaterial({
        uniforms: { uZeit: Z.zeit, uFarbe: { value: new T.Color('#fff2b0') }, uFarbe2: { value: new T.Color('#7fe6ff') }, uDeck: { value: 1 } },
        vertexShader: 'varying vec2 vU; void main() { vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: `
          uniform float uZeit, uDeck; uniform vec3 uFarbe, uFarbe2; varying vec2 vU;
          void main() {
            vec2 p = vU * 2.0 - 1.0;
            float r = length(p), a = atan(p.y, p.x);
            float w = sin(a * 3.0 + r * 9.0 - uZeit * 2.2) * 0.5 + 0.5;
            float w2 = sin(a * 5.0 - r * 14.0 - uZeit * 1.3) * 0.5 + 0.5;
            vec3 c = mix(uFarbe2, uFarbe, smoothstep(0.7, 0.0, r) + w * 0.35);
            float al = smoothstep(1.0, 0.72, r) * (0.55 + 0.35 * w * w2 + 0.3 * smoothstep(0.6, 0.0, r)) * uDeck;
            gl_FragColor = vec4(c * 1.04, al * 0.92);
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
          }`,
        transparent: true, depthWrite: false, side: T.DoubleSide,
      });
      Z.materialien.set('portal', portal);
      const scheibe = new T.Mesh(new T.CircleGeometry(1, 36), portal);
      scheibe.scale.set(1.95, 2.3, 1);
      scheibe.position.y = 2.05;
      scheibe.renderOrder = 2;
      g.add(scheibe);
      const schloss = netz(fuege([
        setze(geo.kiste(1.1, 0.9, 0.34, '#ffc933', 0.14), [0, 0, 0]),
        setze(faerbe(fertig(new T.TorusGeometry(0.34, 0.11, 10, 22, Math.PI)), '#e8edf8'), [0, 0.55, 0]),
        setze(geo.zylinder(0.11, 0.11, 0.3, 8, '#e8edf8'), [-0.34, 0.36, 0]),
        setze(geo.zylinder(0.11, 0.11, 0.3, 8, '#e8edf8'), [0.34, 0.36, 0]),
        setze(geo.kugel(0.13, '#6a4410', 12), [0, 0.08, 0.18], [0, 0, 0], [1, 1, 0.4]),
        setze(geo.kiste(0.09, 0.24, 0.04, '#6a4410', 0), [0, -0.1, 0.18]),
      ]), stoff({ rand: 0.6, leuchten: 0.3, leuchtFarbe: '#a87000' }));
      schloss.position.set(0, 1.9, 0.25);
      g.add(schloss);
      Z.anim.push((dt, t) => { if (schloss.visible && !W.reducedMotion) { schloss.position.y = 1.9 + Math.sin(t * 1.6) * 0.1; schloss.rotation.y = Math.sin(t * 0.9) * 0.25; } });
      scene.add(g);
      Z.tor = { s: o.s, x: o.x, y: o.y, z: o.z, gruppe: g, portal, schloss };
      klickbar(g, 2.6, () => ui && ui.tippTor(), 2.2, o.s);
    }

    /* ---------- Kulisse des Themas ---------- */
    if (thema.bauen) thema.bauen();
    if (thema.update) Z.anim.push(thema.update);
    if (Z.marke) {
      const w = thema.wahrzeichen();
      w.position.set(Z.marke.x, boden(Z.marke.x, Z.marke.z) - 0.3, Z.marke.z);
      w.name = 'wahrzeichen';
      scene.add(w);
      Z.anim.push(() => { w.visible = Z.marke.s - Z.sicht < 175; });
    }

    /* ---------- Gastgeber: zwei Tiere an der aktuellen Station ---------- */
    const schenkerName = thema.schenker || 'eule';
    Z.wirte = (thema.gastgeber || ['hase', 'igel']).slice(0, 2).map((name, i) => {
      const f = api.figuren.mache(name);
      const huelle = new T.Group();
      const innen = new T.Group();
      innen.add(f.gruppe);
      const k = clamp((i ? 1.55 : 1.9) / f.hoehe, 0.85, 2.1);
      innen.scale.setScalar(k);
      huelle.add(innen);
      scene.add(huelle);
      const w = { i, name, f, huelle, innen, k, ort: null, hopp: 0, naechste: 3 + i * 2.5, yaw: 0 };
      w.klick = klickbar(huelle, 1.05, () => {
        if (w.hopp > 0) return;
        w.hopp = 1;
        f.winke();
        funken(V3(huelle.position.x, huelle.position.y + 1.9, huelle.position.z), ['#ff9ad1', '#fff3a0'], 9);
        if (LT.sfx) LT.sfx.play('pop');
      }, 0.9, 0);
      return w;
    });
    /** o = Station oder null (Schatzkiste) */
    Z.stelleWirte = (o) => Z.wirte.forEach((w) => {
      w.ort = wirtPlatz(o, w.i);
      w.klick.s = w.ort.s;
      w.doppelt = !o && w.name === schenkerName; // an der Kiste nie zweimal dieselbe Figur
    });
    Z.stelleWirte(orte[0]);
    Z.anim.push((dt, t) => {
      for (const w of Z.wirte) {
        const F = Z.flo;
        let ws = w.ort.s, off = w.ort.off, hoch = 0;
        const weg = F.weg && !F.weg.still ? F.weg : null;
        if (weg && w.i === 0 && weg.wirtNull) {
          // Insel: auch der erste Gastgeber zieht an die neue Station um
          const u = clamp(weg.t / weg.dauer, 0, 1), k = glatt(0, 1, u);
          ws = lerp(weg.wirtNull.s, w.ort.s, k);
          off = lerp(weg.wirtNull.off, w.ort.off, k);
          if (!W.reducedMotion && u > 0 && u < 1) hoch = Math.abs(Math.sin(weg.t * 6.4)) * 0.5;
        }
        if (weg && w.i === 1 && weg.wirtVon) {
          // der zweite Gastgeber hüpft mit Flo mit
          const u = clamp(weg.t / weg.dauer, 0, 1);
          const an = glatt(0, 0.22, u), ab = glatt(0.74, 1, u);
          const seit = F.off > 0 ? -1 : 1;
          const bs = F.s + 1.7, boff = F.off + seit * 1.9;
          ws = lerp(lerp(weg.wirtVon.s, bs, an), w.ort.s, ab);
          off = lerp(lerp(weg.wirtVon.off, boff, an), w.ort.off, ab);
          if (!W.reducedMotion && u > 0 && u < 1) hoch = Math.abs(Math.sin(weg.t * 7.2)) * 0.55;
        }
        w.jetzt = { s: ws, off };
        const p = punkt(ws, off);
        const fern = ws - Z.sicht;
        w.huelle.visible = !w.doppelt && fern > -8 && fern < 40 * Z.weite;
        if (!w.huelle.visible) continue;
        if (w.hopp > 0) {
          w.hopp = Math.max(0, w.hopp - dt * 1.3);
          hoch = Math.abs(Math.sin((1 - w.hopp) * Math.PI * 2)) * 0.6 * (0.4 + w.hopp * 0.6);
        }
        const y = (Z.bach && Math.abs(ws - Z.bach.s) < Z.bach.halb ? wegHoehe(ws, off) : boden(p.x, p.z)) + w.f.schwebt * w.k;
        w.huelle.position.set(p.x, y + hoch, p.z);
        w.yaw = Math.atan2(Z.camera.position.x - p.x, Z.camera.position.z - p.z) * 0.8;
        w.huelle.rotation.y = w.yaw;
        w.innen.scale.setScalar(w.k * lerp(0.25, 1, glatt(-7.8, -4.5, fern)));
        if (!W.reducedMotion && (w.naechste -= dt) <= 0) { w.naechste = 6 + rng() * 6; w.f.winke(1.6); }
        w.f.tick(dt, t);
      }
    });

    /* ---------- Flo ---------- */
    if (!W.flo || !W.flo.figur) throw new Error('Flo fehlt');
    const flo = W.flo.figur({ shadows: true, detail: 1 });
    flo.root.scale.setScalar(FLO_HOEHE / flo.height);
    scene.add(flo.root);
    klickbar(flo.root, 1.15, () => { flo.play('cheer'); funken(V3(flo.root.position.x, flo.root.position.y + 2.2, flo.root.position.z), ['#ffd34a', '#ff9ad1'], 10); if (ui && ui.tippFlo) ui.tippFlo(); }, 1.1);
    Z.flo = { figur: flo, s: ERSTE - 0.5, off: 1, yaw: 0, weg: null, groesse: FLO_HOEHE / flo.height };

    // Staubwölkchen
    const staub = [];
    for (let i = 0; i < 16; i++) {
      const sp = new T.Sprite(new T.SpriteMaterial({ map: weich(), color: '#f6e3bd', transparent: true, opacity: 0, depthWrite: false }));
      sp.visible = false;
      scene.add(sp);
      staub.push({ sp, t: 1, v: V3(0, 0, 0) });
    }
    let staubI = 0;
    Z.puff = (p) => {
      const d = staub[staubI++ % staub.length];
      d.t = 0;
      d.sp.visible = true;
      d.sp.position.set(p.x + (Math.random() - 0.5) * 0.45, p.y + 0.12, p.z + (Math.random() - 0.5) * 0.45);
      d.v.set((Math.random() - 0.5) * 0.7, 0.45 + Math.random() * 0.4, (Math.random() - 0.5) * 0.7);
    };
    Z.anim.push((dt) => {
      for (const d of staub) {
        if (!d.sp.visible) continue;
        d.t += dt / 0.75;
        if (d.t >= 1) { d.sp.visible = false; continue; }
        d.sp.position.addScaledVector(d.v, dt);
        d.sp.scale.setScalar(0.3 + d.t * 0.95);
        d.sp.material.opacity = 0.7 * (1 - d.t);
      }
    });

    // Ankommen: bunter Konfetti-Regen und ein Lichtring am Boden (je 1 Zeichenaufruf, nur dabei)
    {
      const N = 90;
      const im = new T.InstancedMesh(new T.PlaneGeometry(0.2, 0.13), new T.MeshBasicMaterial({ side: T.DoubleSide }), N);
      const farben = ['#ff4f8b', '#ffd23f', '#35c8ff', '#5ee07a', '#b77bff', '#ff8a3d'], col = new T.Color();
      for (let i = 0; i < N; i++) im.setColorAt(i, col.set(farben[i % farben.length]));
      im.count = 0;
      im.frustumCulled = false;
      scene.add(im);
      const ring = new T.Mesh(ringGeo, new T.MeshBasicMaterial({ color: '#ffe27a', map: ringTex, transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending, fog: false }));
      ring.visible = false;
      ring.renderOrder = 2;
      scene.add(ring);
      const stueck = Array.from({ length: N }, () => ({ p: V3(0, 0, 0), v: V3(0, 0, 0), ph: 0 }));
      let alter = 99;
      const m4 = new T.Matrix4(), q4 = new T.Quaternion(), e4 = new T.Euler(), s4 = V3(1, 1, 1);
      Z.feiere = (p) => {
        if (W.reducedMotion) return;
        alter = 0;
        stueck.forEach((k) => {
          const a = Math.random() * TAU, v = 0.8 + Math.random() * 2.6;
          k.p.set(p.x, p.y + 1.6, p.z);
          k.v.set(Math.cos(a) * v, 3.5 + Math.random() * 4, Math.sin(a) * v * 0.6);
          k.ph = Math.random() * 10;
        });
        ring.position.set(p.x, p.y + 0.14, p.z);
        const o = orte.find((x) => x.state === 'current');
        if (o) o.freude = 1;
      };
      Z.anim.push((dt) => {
        if (alter >= 2.6) { if (im.count) { im.count = 0; ring.visible = false; } return; }
        alter += dt;
        im.count = N;
        stueck.forEach((k, i) => {
          k.v.y -= 7 * dt;
          if (k.v.y < -1.6) k.v.y = -1.6; // segelt
          k.v.x *= Math.exp(-1.2 * dt); k.v.z *= Math.exp(-1.2 * dt);
          k.p.addScaledVector(k.v, dt);
          e4.set(alter * 7 + k.ph, k.ph, Math.sin(alter * 5 + k.ph));
          q4.setFromEuler(e4);
          s4.setScalar(1 - glatt(1.9, 2.6, alter));
          im.setMatrixAt(i, m4.compose(k.p, q4, s4));
        });
        im.instanceMatrix.needsUpdate = true;
        const u = clamp(alter / 1.1, 0, 1);
        ring.visible = u < 1;
        ring.scale.setScalar(0.4 + u * 2.6);
        ring.material.opacity = 0.9 * (1 - u);
      });
    }

    // leuchtende Pfotenspuren
    {
      const pfote = textur(64, 64, (g) => {
        g.fillStyle = '#ffffff';
        g.beginPath(); g.ellipse(32, 42, 15, 12, 0, 0, TAU); g.fill();
        [[14, 26], [25, 15], [39, 15], [50, 26]].forEach(([x, y]) => { g.beginPath(); g.ellipse(x, y, 6, 7.5, 0, 0, TAU); g.fill(); });
      });
      const N = 26;
      const im = new T.InstancedMesh(new T.PlaneGeometry(0.62, 0.62).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map: pfote, color: '#ffe06a', transparent: true, opacity: 0.9, depthWrite: false, blending: T.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), N);
      const liste = Array.from({ length: N }, () => ({ alter: 99, p: V3(0, 0, 0), yaw: 0 }));
      const null0 = new T.Matrix4().makeScale(0, 0, 0), m4 = new T.Matrix4(), q4 = new T.Quaternion(), s4 = V3(1, 1, 1), oben = V3(0, 1, 0);
      for (let i = 0; i < N; i++) im.setMatrixAt(i, null0);
      im.frustumCulled = false;
      im.visible = false;
      scene.add(im);
      let nr = 0;
      Z.spur = (p, yaw) => {
        const e = liste[nr++ % N];
        const seit = nr % 2 ? 0.24 : -0.24;
        e.alter = 0;
        e.p.set(p.x + Math.cos(yaw) * seit, p.y + 0.07, p.z - Math.sin(yaw) * seit);
        e.yaw = yaw;
        im.visible = true;
      };
      Z.anim.push((dt) => {
        if (!im.visible) return;
        let lebt = false;
        liste.forEach((e, i) => {
          e.alter += dt;
          const k = e.alter < 0.12 ? 1.25 : 1 - glatt(2.4, 4.2, e.alter);
          if (e.alter < 4.2) lebt = true;
          q4.setFromAxisAngle(oben, e.yaw + Math.PI);
          s4.setScalar(Math.max(0, k));
          im.setMatrixAt(i, m4.compose(e.p, q4, s4));
        });
        im.instanceMatrix.needsUpdate = true;
        if (!lebt) im.visible = false;
      });
    }

    Object.assign(Z, { wegX, punkt, boden, basis, wegHoehe, steigung, funken, sicht: ERSTE, versatz: 0, ziel: 0, gehK: 0, gehSeite: 1, kino: null, naechst: -1, torOffen: false });
    // Schatten, Kontaktschatten, Lichthöfe, Ferne (glanz.js) – nach allem, was in der Szene steht
    Z.kapitelThema = kapitel.thema || kapitel.id;
    Z.sterne = HI.sterne;
    if (!W.reiseGlanz) throw new Error('Reise: Glanz fehlt');
    Z.glanz = W.reiseGlanz(api, Z);
    return Z;
  }

  /* ==================================================================
     Nur zeichnen, was im Blickfeld steht
     ================================================================== */
  /** Pflanzen und Deko liegen in langen Wegstücken: Was davon neben oder hinter der Kamera steht,
      wird gar nicht erst gezeichnet. Das Bild bleibt gleich, es spart Dreiecke (Platz für Schatten)
      und Rechenzeit. userData.anzahl: so viele Instanzen lässt die Qualitätsstufe zu;
      userData.orig: alle Lagen in fester Reihenfolge. */
  const RAND = 2.5; // m Zugabe (Wind, Schwanken), damit am Bildrand nichts aufploppt
  function baueAusschnitt() {
    const T = W.THREE, M = new T.Matrix4(), mitte = new T.Vector3();
    const netze = [];
    S.scene.traverse((o) => {
      if (!o.isInstancedMesh) return;
      if (o.name !== 'waldrand' && !S.dichten.some((d) => d.mesh === o && d.art !== 'partikel')) return;
      const g = o.geometry, n = o.instanceMatrix.count;
      if (!g.boundingSphere) g.computeBoundingSphere();
      const kugeln = new Float32Array(n * 4);
      for (let i = 0; i < n; i++) {
        o.getMatrixAt(i, M);
        mitte.copy(g.boundingSphere.center).applyMatrix4(M);
        kugeln.set([mitte.x, mitte.y, mitte.z, g.boundingSphere.radius * M.getMaxScaleOnAxis() + RAND], i * 4);
      }
      o.userData.orig = o.instanceMatrix.array.slice();
      o.userData.farben = o.instanceColor ? o.instanceColor.array.slice() : null;
      if (o.userData.anzahl == null) o.userData.anzahl = o.count;
      netze.push({ o, kugeln, wahl: null });
    });
    S.ausschnitt = { netze, frustum: new T.Frustum(), M: new T.Matrix4(), kugel: new T.Sphere(), ort: new T.Vector3(), dreh: new T.Quaternion(), sicht: null, stufe: null };
  }
  function schneideAus() {
    if (!S.ausschnitt) baueAusschnitt();
    const A = S.ausschnitt, cam = S.camera;
    cam.updateMatrixWorld();
    const proj = cam.projectionMatrix.elements;
    const sicht = proj[0] + ',' + proj[5] + ',' + proj[9];
    // erst neu aussortieren, wenn sich die Kamera merklich bewegt hat (die Zugabe deckt den Rest)
    if (A.stufe === S.stufe && A.sicht === sicht && A.ort.distanceToSquared(cam.position) < 1 && A.dreh.angleTo(cam.quaternion) < 0.03) return;
    A.stufe = S.stufe;
    A.sicht = sicht;
    A.ort.copy(cam.position);
    A.dreh.copy(cam.quaternion);
    A.frustum.setFromProjectionMatrix(A.M.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    const wahl = [];
    for (const e of A.netze) {
      const o = e.o, k = e.kugeln, orig = o.userData.orig, farben = o.userData.farben;
      wahl.length = 0;
      for (let i = 0; i < o.userData.anzahl; i++) {
        A.kugel.center.set(k[i * 4], k[i * 4 + 1], k[i * 4 + 2]);
        A.kugel.radius = k[i * 4 + 3];
        if (A.frustum.intersectsSphere(A.kugel)) wahl.push(i);
      }
      o.count = wahl.length;
      const stand = wahl.join(',');
      if (stand === e.wahl) continue;
      e.wahl = stand;
      const ziel = o.instanceMatrix.array, f = farben && o.instanceColor.array;
      wahl.forEach((i, n) => {
        for (let j = 0; j < 16; j++) ziel[n * 16 + j] = orig[i * 16 + j];
        if (f) for (let j = 0; j < 3; j++) f[n * 3 + j] = farben[i * 3 + j];
      });
      o.instanceMatrix.needsUpdate = true;
      if (f) o.instanceColor.needsUpdate = true;
    }
  }

  /* ==================================================================
     Qualität
     ================================================================== */
  function wendeStufeAn() {
    const T = W.THREE;
    const name = (frost && frost.qualitaet) || W.quality;
    const q = STUFEN[name] || STUFEN.medium;
    if (S.stufe === name) return;
    S.stufe = name;
    S.weite = q.weite;
    for (const d of S.dichten) {
      const k = d.art === 'gras' ? q.gras : d.art === 'partikel' ? q.partikel : d.art === 'baum' ? Math.min(1, q.deko + 0.3) : q.deko;
      d.mesh.count = d.mesh.userData.anzahl = Math.max(1, Math.round(d.mesh.userData.voll * k));
    }
    for (const p of S.partikel) if (p.voll) p.pts.geometry.setDrawRange(0, Math.round(p.voll * q.partikel));
    S.himmel.material.uniforms.uFein.value = q.schatten ? 1 : 0;
    if (S.ausschnitt) S.ausschnitt.stufe = null; // Anzahlen neu: auch neu aussortieren
    S.glanz.stufe(q);
  }
  /** Schattenspeicher freigeben; wird beim nächsten Bild neu angelegt */
  function gibBilderFrei() {
    if (!S) return;
    const sh = S.sonne.shadow;
    if (sh.map) { sh.map.dispose(); sh.map = null; }
  }

  /* ==================================================================
     Flo: Stehen und Laufen
     ================================================================== */
  /** Standplatz an Station i bzw. an der Truhe */
  function platz(ziel) {
    if (ziel === 'truhe') return { s: S.truheS - 2.9, off: 1.05 };
    const o = S.stationen[ziel];
    return o ? { s: o.s - 0.9, off: o.seite * 1.05 } : { s: 1.5, off: 0 };
  }
  function stelleFlo(p) {
    const F = S.flo;
    F.weg = null;
    F.s = p.s;
    F.off = p.off;
    F.figur.setWalk(0);
    F.figur.root.scale.setScalar(F.groesse);
  }
  function lauf(von, nach, verzug = 0.9) {
    const F = S.flo;
    stelleFlo(von);
    const strecke = Math.abs(nach.s - von.s);
    const kurz = LT.config.test || W.reducedMotion;
    const dauer = kurz ? 0.05 : clamp(strecke / 2.9, 3, 5);
    // der zweite Gastgeber bricht dort auf, wo er eben noch stand
    const alt = S.stationen.find((o) => Math.abs(o.s - 0.9 - von.s) < 0.01);
    const wirtVon = alt ? { s: alt.s + 1.2, off: -alt.seite * 2.3 } : { s: von.s + 2, off: -von.off * 2 };
    F.weg = { von, nach, dauer, t: kurz ? 0 : -verzug, wirtVon };
    F.letzter = { von, nach, dauer, wirtVon };
    S.gehSeite = nach.off > 0 ? -1 : 1;
    if (!kurz) F.figur.play('wave'); // „Komm mit!“
    return dauer;
  }
  /** laufenden Weg überspringen (Antippen) */
  function ueberspringe() {
    const w = S && S.flo.weg;
    if (!w || w.still || w.t >= w.dauer) return false;
    w.t = w.dauer;
    W.wake();
    return true;
  }
  function wegPunkt(w, u) {
    const e = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2; // sanft an und aus
    const k = lerp(u, e, 0.55);
    const s = lerp(w.von.s, w.nach.s, k);
    // erst zur Wegmitte, am Ziel wieder zur Station
    const mitte = w.still ? 0 : glatt(0, 0.22, k) * (1 - glatt(0.76, 1, k));
    const off = lerp(lerp(w.von.off, w.nach.off, k), 0, mitte);
    return { s, off };
  }
  function bewegeFlo(dt, t) {
    const F = S.flo, fig = F.figur;
    let gehen = 0, yaw = null, hops = 0;
    if (F.weg) {
      const w = F.weg;
      if (!frost) w.t += dt;
      const u = clamp(w.t / w.dauer, 0, 1);
      if (w.t > 0) {
        const p = wegPunkt(w, u), vor = wegPunkt(w, Math.min(1, u + 0.03)), zurueck = wegPunkt(w, Math.max(0, u - 0.03));
        F.s = p.s;
        F.off = p.off;
        const a = S.punkt(zurueck.s, zurueck.off), b = S.punkt(vor.s, vor.off);
        if (u < 0.985) {
          // in Laufrichtung, dabei dem Kind halb zugewandt (man sieht das Gesicht)
          yaw = Math.atan2(b.x - a.x, b.z - a.z) - (w.still ? 0 : S.gehSeite * 1.32);
          gehen = W.reducedMotion ? 0 : clamp(Math.min(u, 1 - u) * 9 + 0.25, 0, 1);
        }
        if (gehen > 0 && !w.still) {
          const takt = w.t * 2.3;
          hops = Math.abs(Math.sin(takt * Math.PI)) * gehen;
          const nr = Math.floor(takt);
          if (nr !== w.sprung && u < 0.96) { // Landung: Spur, Staub, Tapsen
            w.sprung = nr;
            S.spur(fig.root.position, Math.atan2(b.x - a.x, b.z - a.z));
            S.puff(fig.root.position);
            S.puff(fig.root.position);
            if (!frost && LT.sfx && LT.sfx.tone) LT.sfx.tone(nr % 2 ? 190 : 235, 0.08, { type: 'sine', volume: 0.13, slideTo: 90 });
          }
          if (!w.halb && u > 0.5 && !frost) { // unterwegs: ein Schwarm Glitzer
            w.halb = true;
            const q = fig.root.position;
            S.funken(new W.THREE.Vector3(q.x + S.gehSeite * -1.6, q.y + 1.4, q.z - 2), ['#8fe3ff', '#ff9ad1', '#fff3a0', '#9dff8a'], 16, { gr: 0.55, kraft: 0.9 });
          }
          if (S.bach && !w.bruecke && Math.abs(F.s - S.bach.s) < S.bach.halb) { // die Brücke knarrt
            w.bruecke = true;
            if (!frost && LT.sfx && LT.sfx.tone) [0, 260, 540].forEach((ms) => setTimeout(() => LT.sfx.tone(120, 0.16, { type: 'triangle', volume: 0.1, slideTo: 82 }), ms));
          }
        }
      }
      if (w.t >= w.dauer && !frost) {
        F.weg = null;
        if (w.versatzVon != null) S.versatz = 0;
        if (!w.still) {
          fig.play('cheer');
          const p = fig.root.position;
          S.funken(new W.THREE.Vector3(p.x, p.y + 1.6, p.z), ['#fff3a0', '#ff9ad1', '#8fe3ff', '#9dff8a'], 18, { gr: 0.5 });
          S.wirte.forEach((x) => { x.hopp = 1; x.f.winke(2.4); });
          if (LT.sfx) LT.sfx.play('star');
          S.feiere(p);
          if (ui && ui.angekommen) ui.angekommen();
        }
      }
    }
    const pos = S.punkt(F.s, F.off);
    fig.root.position.set(pos.x, S.wegHoehe(F.s, F.off) + hops * 0.5, pos.z);
    // Hopsen: in der Luft gestreckt, bei der Landung gestaucht
    const q = F.weg && !F.weg.still && gehen > 0 ? (hops - 0.5) * 0.14 : 0;
    fig.root.scale.set(F.groesse * (1 - q * 0.6), F.groesse * (1 + q), F.groesse * (1 - q * 0.6));
    // Blick: beim Laufen in Laufrichtung, sonst zum Kind (Kamera)
    const zurKamera = Math.atan2(S.camera.position.x - pos.x, S.camera.position.z - pos.z);
    F.yaw = frost && yaw != null ? yaw : winkelZu(F.yaw, yaw != null ? yaw : zurKamera, yaw != null ? 9 : 4, dt);
    fig.state.facingYaw = fig.state.facingTarget = F.yaw;
    fig.setWalk(gehen);
    fig.setTalking(!!(LT.speech && LT.speech.speaking));
    if (!F.weg && !W.reducedMotion && (F.wink = (F.wink == null ? 3 : F.wink) - dt) <= 0) { F.wink = 9 + Math.random() * 7; if (!frost) fig.play('wave'); }
    fig.update(dt, t);
    // beim Laufen dreht er den Kopf zum Kind zurück
    const herum = Math.atan2(Math.sin(zurKamera - F.yaw), Math.cos(zurKamera - F.yaw));
    // im Stehen schaut er ab und zu zur Station neben sich
    const blick = gehen > 0 || W.reducedMotion || F.weg ? 0 : glatt(0.55, 0.9, Math.sin(t * 0.42)) * (F.off > 0 ? 0.55 : -0.55);
    fig.lookAt(gehen > 0 ? herum : blick, 0.04);
  }

  /* ==================================================================
     Schatzkisten-Feier
     ================================================================== */
  function zaehleKino(dt) {
    const k = S.kino;
    if (!k) return;
    if (!frost) k.t += dt;
    const F = S.flo;
    // Flo jubelt, wenn der Deckel aufspringt und wenn der Schatzbringer landet
    [1.25, 2.55].forEach((wann, i) => {
      if (k.t >= wann && !k['jubel' + i] && !frost) {
        k['jubel' + i] = true;
        F.figur.play('cheer');
        if (LT.sfx) LT.sfx.play(i ? 'star' : 'sticker');
        if (i) S.truhe.bote.winke(3); else S.wirte.forEach((w) => { w.hopp = 1; w.f.winke(2); });
      }
    });
    if (k.t >= k.dauer && k.fertig) { const f = k.fertig; k.fertig = null; f(true); }
  }

  /* ==================================================================
     Kamera
     ================================================================== */  /* ==================================================================
     Kamera
     ================================================================== */
  const bild = () => ({ w: window.innerWidth || 1, h: window.innerHeight || 1 });
  function stelleKamera(dt, t) {
    const { w, h } = bild();
    const hochK = clamp((1.15 - w / h) / 0.7, 0, 1);
    const flach = h < 520 ? 1 : 0;
    const F = S.flo;
    // „ruhig“: Wege auf der Insel – die Kamera folgt ohne Schwenk und Zoom
    const geht = F.weg && !F.weg.still && !F.weg.ruhig && F.weg.t > -0.6 && !S.kino ? 1 : 0;
    S.gehK = frost || S.sofort ? geht : zu(S.gehK, geht, 2.4, dt);
    const g = S.gehK;
    // flach und tief: Himmel und das Ziel am Wegende bleiben im Bild; beim Laufen näher an Flo
    const D = lerp(11.8, 14.6, hochK) + flach * 1.2 - g * 3.2,
      H = lerp(5.0, 7.9, hochK) + flach * 0.2 - g * 1.4, L = lerp(4.4, 4.2, hochK), fov = lerp(42, 60, hochK) - g * 2.5;
    // Blickpunkt: bei Flo (etwas voraus), dazu das Wischen des Kindes
    const basisSicht = F.s + 1.6;
    // Insel, nach dem Antippen: die Kamera bleibt, wo sie ist, bis das Kind sie bewegt – sonst
    // rutschte das Schild zwischen dem ersten und dem zweiten Tippen unter dem Finger weg
    if (S.halt && (S.halt.w !== w || S.halt.h !== h)) { S.halt = null; S.versatz = 0; } // gedreht
    if (S.halt) S.versatz = S.halt.sicht - basisSicht;
    // Insel (Pfeile): vom gerade betrachteten Ausschnitt weich zur Station hinüber
    if (F.weg && F.weg.versatzVon != null) S.versatz = F.weg.versatzVon * (1 - glatt(0, 1, clamp(F.weg.t / F.weg.dauer, 0, 1)));
    if (frost && frost.sicht != null) S.sicht = frost.sicht;
    else {
      const ziel = basisSicht + S.versatz;
      S.sicht = frost || S.sofort ? ziel : zu(S.sicht, ziel, F.weg ? 3.6 : 7, dt);
    }
    const s = S.sicht;
    const sway = W.reducedMotion ? 0 : 1;
    let cx = S.wegX(s) * 0.7 + S.wegX(s + 9) * 0.3;
    // Hochformat: ein Stück zur nächstgelegenen Station hin, damit sie ganz im Bild ist
    let nah = null;
    for (const o of S.stationen) if (!nah || Math.abs(o.s - s) < Math.abs(nah.s - s)) nah = o;
    let querZiel = nah && Math.abs(nah.s - s) < 8 ? (nah.x - cx) * 0.5 * hochK : 0;
    // … aber Flo bleibt dabei im Bild
    if (hochK > 0 && S.flo && Math.abs(S.flo.s - s) < 8) {
      const fx = S.wegX(S.flo.s) + S.flo.off - cx;
      querZiel = clamp(querZiel, fx - 1.9, fx + 1.9);
    }
    if (S.halt) querZiel = S.halt.quer;
    S.quer = S.halt || frost || S.sofort || S.quer == null ? querZiel : zu(S.quer, querZiel, 2.5, dt);
    cx += S.quer;
    const y = S.basis(s);
    S.sofort = false;
    const cam = S.camera;
    const pos = (tmp.pos || (tmp.pos = new W.THREE.Vector3())).set(cx + Math.sin(t * 0.27) * 0.22 * sway + S.gehSeite * 3.1 * g, y + H + Math.sin(t * 0.4) * 0.1 * sway, -s + D);
    const auf = (tmp.auf || (tmp.auf = new W.THREE.Vector3())).set(S.wegX(s + L) * 0.55 + (cx - S.quer) * 0.45 + S.quer, S.basis(s + L) + 2.15 - g * 0.5, -(s + L));
    // Schatzkisten-Feier: die Kamera fährt an die Kiste heran
    const kk = S.kino && S.truhe ? glatt(0, 1.15, S.kino.t) : 0;
    if (kk > 0) {
      const tr = S.truhe;
      pos.x = lerp(pos.x, tr.x, kk); pos.y = lerp(pos.y, tr.y + lerp(3.5, 4.4, hochK), kk); pos.z = lerp(pos.z, tr.z + lerp(8.6, 13.2, hochK), kk);
      auf.x = lerp(auf.x, tr.x, kk); auf.y = lerp(auf.y, tr.y + 1.7, kk); auf.z = lerp(auf.z, tr.z, kk);
    }
    cam.position.copy(pos);
    cam.lookAt(auf);
    // Hochformat: die Kamera steht weiter weg – der Dunst rückt mit
    S.scene.fog.near = S.dunst.nah + 7 * hochK;
    S.scene.fog.far = S.dunst.fern + 12 * hochK;
    const oben = ui && ui.hud ? ui.hud() : 0;
    cam.fov = fov;
    cam.aspect = w / h;
    cam.clearViewOffset();
    cam.updateMatrixWorld();
    // Bildausschnitt: Flos Platz sitzt im freien Bereich unter der Kopfleiste an fester Höhe
    const anker = (tmp.anker || (tmp.anker = new W.THREE.Vector3())).set(S.wegX(s - 1.6), S.basis(s - 1.6) + 1.05, -(s - 1.6)).project(cam);
    const soll = oben + (h - oben) * lerp(flach ? 0.75 : 0.73, 0.71, hochK);
    let schieb = clamp((0.5 - anker.y * 0.5) * h - soll, -h * 0.2, h * 0.2);
    if (kk > 0) { // Kiste über die Mitte: unten erscheint gleich die Belohnungskarte
      anker.set(S.truhe.x, S.truhe.y + 1.3, S.truhe.z).project(cam);
      schieb = lerp(schieb, (0.5 - anker.y * 0.5) * h - h * 0.44, kk);
    }
    cam.setViewOffset(w, h, 0, Math.round(schieb), w, h);
    S.himmel.position.copy(cam.position);
    // Schatten folgen dem Blickpunkt (auf das Raster gerundet, damit sie nicht flimmern)
    const mz = Math.round(-(s + 7) * 2) / 2, mx = Math.round(S.wegX(s + 7) * 2) / 2;
    S.sonne.target.position.set(mx, 0, mz);
    S.sonne.position.set(mx, 0, mz).add(S.sonnenStand);
  }

  /* ==================================================================
     Schilder (DOM über den 3D-Orten)
     ================================================================== */
  const tmp = { v: null, anker: null };
  function projiziere(x, y, z) {
    const v = (tmp.v || (tmp.v = new W.THREE.Vector3())).set(x, y, z);
    const tiefe = S.camera.position.z - z;
    v.project(S.camera);
    const { w, h } = bild();
    return { x: (v.x * 0.5 + 0.5) * w, y: (-v.y * 0.5 + 0.5) * h, vorn: v.z < 1 && v.z > -1 && tiefe > 2, tiefe };
  }
  const schneidet = (a, b) => a.l < b.r && a.r > b.l && a.o < b.u && a.u > b.o;
  function zeigeZurueck() {
    if (!ui.zurueck) return;
    const unterwegs = !!(S.flo.weg && S.flo.weg.versatzVon != null);
    const fern = Math.abs(S.versatz) > 4.5 && !unterwegs && !S.halt && !S.kino;
    if (ui.zurueck.hidden === fern) ui.zurueck.hidden = !fern;
  }
  /**
   * Insel: jedes Spiel hat ein Schild mit Symbol UND Titel über seinem Gegenstand (Anker =
   * Unterkante Mitte). Wird es eng, rückt es zur Seite oder nach oben; erst dann schrumpft es
   * auf das Symbol. Vorrang: angetipptes Schild, dann Flos Station, dann die näheren.
   * Das angetippte Schild bleibt an seinem Platz (es darf nur wachsen): das zweite Tippen auf
   * dieselbe Stelle startet das Spiel. Steht ein Schild nicht über seinem Gegenstand, führt
   * ein Faden (ui.faeden[i]) dorthin. Ginge der durch ein anderes Schild oder endete er auf
   * einem näheren Gegenstand, bleibt das Schild weg (nichts darf falsch zugeordnet werden;
   * über die Pfeile kommt jede Station in den Blick).
   * Ein ausgewichenes Nachbarschild behält seinen Platz, solange er passt, und wechselt nur
   * zurück über seinen Gegenstand (bzw. vom Symbol zum Titel) oder auf einen deutlich näheren
   * Platz. Sonst spränge es, während die Kamera noch nachzieht, zwischen den Ausweichplätzen
   * umher – unter dem Finger weg.
   * ui.schilder[i] ist eine Hülle um die Spielkarte; --st bestimmt ihre Größe.
   */
  const INSEL_HOCH = 3.55; // Anker über der Station (Wegmeter)
  const INSEL_DING = 2.3;  // dort endet der Faden: am Gegenstand selbst
  const INSEL_LUFT = 8;    // px: so viel Platz braucht ein besserer Ausweichplatz, bevor das Schild umzieht
  const INSEL_NAEHER = 16; // px: um so viel näher am Gegenstand muss ein anderer Ausweichplatz sein
  /** wie weit das Schild (Anker x, y) neben seinem Gegenstand (p) hängt: ab da hilft der Stiel nicht mehr */
  const abseits = (x, y, p, st) => Math.abs(x - p.x) > st * 0.45 || Math.abs(y - p.y) > st * 0.45;
  /** schneidet die Strecke a → b das Rechteck q? (Liang–Barsky) */
  function quert(a, b, q) {
    let t0 = 0, t1 = 1;
    const dx = b.x - a.x, dy = b.y - a.y;
    for (const [p, d] of [[-dx, a.x - q.l], [dx, q.r - a.x], [-dy, a.y - q.o], [dy, q.u - a.y]]) {
      if (!p) { if (d < 0) return false; continue; }
      const t = d / p;
      if (p < 0) t0 = Math.max(t0, t); else t1 = Math.min(t1, t);
      if (t0 > t1) return false;
    }
    return true;
  }
  /** Faden vom Schild (ort) zum Gegenstand (ziel); null = keiner nötig */
  function legeFaden(i, ort, ziel) {
    const f = ui.faeden && ui.faeden[i];
    if (!f) return;
    let tf = '';
    if (ort && ziel) {
      const dx = ziel.x - ort.x, dy = ziel.y - ort.y, lang = Math.hypot(dx, dy);
      // verdeckt das Schild seinen Gegenstand selbst, braucht es keinen Faden
      if (lang > 18 && !(Math.abs(dx) < ort.b / 2 && dy < 6 && dy > -ort.h)) {
        tf = `translate(${ort.x.toFixed(1)}px,${ort.y.toFixed(1)}px) rotate(${Math.atan2(-dx, dy).toFixed(3)}rad)`;
        f.style.height = Math.round(lang) + 'px';
      }
    }
    if (f.r3Tf === tf) return;
    f.r3Tf = tf;
    f.hidden = !tf;
    f.style.transform = tf;
  }
  function legeInsel() {
    const { w, h } = bild();
    const oben = (ui.hud ? ui.hud() : 0) + 12; // Platz für Unterkante der Kopfleiste und ✨
    const unten = h - 6;
    const klein = Math.min(w, h) < 520;
    const basis = klein ? (h < 520 ? 70 : 78) : 100;
    const ref = S.camera.position.distanceTo(S.flo.figur.root.position);
    const liste = [];
    S.stationen.forEach((o) => {
      const el = ui.schilder[o.i];
      if (!el) return;
      const p = projiziere(o.x, o.y + INSEL_HOCH, o.z);
      const d = o.s - S.sicht;
      const scharf = !!(el.firstElementChild && el.firstElementChild.classList.contains('is-armed'));
      const hier = o.state === 'current';
      if (el.r3Hier !== hier) { el.classList.toggle('insel-hier', hier); el.r3Hier = hier; }
      const ding = projiziere(o.x, o.y + INSEL_DING, o.z);
      liste.push({ el, p, o, ding, scharf, hier, sichtbar: p.vorn && d > -6 && d < 34, rang: scharf ? 0 : hier ? 1 : 2 });
    });
    liste.sort((a, b) => a.rang - b.rang || a.p.tiefe - b.p.tiefe);
    const belegt = (ui.sperr ? ui.sperr() : []).map((r) => ({ l: r.left, r: r.right, o: r.top, u: r.bottom }));
    // Flos Gesicht bleibt frei
    const fp = S.flo.figur.root.position;
    const kopf = projiziere(fp.x, fp.y + 1.5, fp.z);
    if (kopf.vorn) belegt.push({ l: kopf.x - 30, r: kopf.x + 30, o: kopf.y - 26, u: kopf.y + 30 });
    const faeden = []; // schon gezogene Fäden: kein späteres Schild liegt darauf
    // die Gegenstände selbst (grob): ein Faden, der auf einem näheren endet, führte in die Irre
    const dinge = liste.filter((e) => e.sichtbar).map((e) => {
      const fuss = projiziere(e.o.x, e.o.y + 0.4, e.o.z), r = Math.abs(fuss.y - e.ding.y) * 0.7;
      return { e, q: { l: e.ding.x - r, r: e.ding.x + r, o: e.ding.y - r * 1.4, u: fuss.y } };
    });
    const imBild = (z) => z.x > 8 && z.x < w - 8 && z.y > oben && z.y < h - 8;
    const eindeutig = (e, neu) => {
      const z = e.ding;
      // ein Faden aus dem Bild hinaus zeigte nirgendwohin
      return imBild(z) && !dinge.some((x) => x.e !== e && x.e.ding.tiefe < z.tiefe - 2 && z.x > x.q.l && z.x < x.q.r && z.y > x.q.o && z.y < x.q.u)
        && !belegt.some((b) => quert(neu, z, b));
    };
    const VERSUCHE = [[0, 0], [0, -0.55], [0.6, 0], [-0.6, 0], [0.6, -0.6], [-0.6, -0.6], [0, -1.08], [1.08, -0.15], [-1.08, -0.15], [0, 0.55], [1.08, 0.55], [-1.08, 0.55], [0, -1.65], [0, 1.1], [0.6, -1.2], [-0.6, -1.2], [1.6, 0], [-1.6, 0]];
    for (const e of liste) {
      const el = e.el;
      let ort = null;
      // Maße der Hülle: nur nach einer Größen- oder Formänderung neu messen
      const masse = (st, nur) => {
        const art = st + (nur ? 'k' : 'v');
        let m = el.r3Masse && el.r3Masse[art];
        if (!m) {
          if (el.r3Art !== art) { el.style.setProperty('--st', st + 'px'); el.classList.toggle('insel-klein', nur); el.r3Art = art; }
          m = { b: el.offsetWidth || st * 1.6, h: el.offsetHeight || st * 1.4, art };
          (el.r3Masse || (el.r3Masse = {}))[art] = m;
        }
        return m;
      };
      const platziert = (px, py, m, nur, st, i) => ({ x: px, y: py, b: m.b, h: m.h, art: m.art, nur, st, i, q: { l: px - m.b / 2 - 2, r: px + m.b / 2 + 2, o: py - m.h - 2, u: py + 2 } });
      const fest = e.scharf && S.halt && S.halt.i === e.o.i && el.r3Ort;
      if (fest) {
        // unten Mitte bleibt, wo es ist: Das größere Schild enthält das bisherige ganz
        const st = Math.max(64, Math.round(basis / 4) * 4), m = masse(st, false);
        ort = platziert(clamp(el.r3Ort.x, m.b / 2 + 4, w - m.b / 2 - 4), clamp(el.r3Ort.y, oben + m.h, unten), m, false, st, el.r3Idx);
      } else if (e.sichtbar) {
        const dist = Math.hypot(e.p.tiefe, e.o.x - S.camera.position.x);
        const k = e.rang < 2 ? 1 : clamp(ref / dist + 0.16, 0.74, 1);
        const st = Math.max(64, Math.round((basis * k) / 4) * 4);
        const merk = el.r3Idx;
        let bisher = null; // der Platz vom letzten Bild, falls er noch passt
        for (const nur of [false, true]) {
          const m = masse(st, nur);
          const passt = (px0, py0, i, luft = 0) => {
            const px = clamp(px0, m.b / 2 + 4, w - m.b / 2 - 4), py = clamp(py0, oben + m.h, unten);
            // nie weit weg vom eigenen Gegenstand (sonst gehört das Schild scheinbar zum Nachbarn)
            if (e.rang === 2 && (Math.abs(px - e.p.x) > m.b * (nur || !klein ? 1.7 : 1.15) || Math.abs(py - e.p.y) > m.h * 1.75)) return null;
            const neu = platziert(px, py, m, nur, st, i), q = neu.q;
            if (belegt.some((b) => q.l - luft < b.r && q.r + luft > b.l && q.o - luft < b.u && q.u + luft > b.o)) return null;
            if (e.rang === 2 && (faeden.some(([a, b]) => quert(a, b, q)) || (abseits(px, py, e.p, st) && !eindeutig(e, neu)))) return null;
            return neu;
          };
          const versuch = (i, luft) => passt(e.p.x + VERSUCHE[i][0] * m.b, e.p.y + VERSUCHE[i][1] * m.h, i, luft);
          // Die Reihenfolge ist die Rangfolge – der beste Platz (direkt darüber) zuerst. Gegen
          // Zittern: ein besserer als der bisherige muss erst deutlich frei sein.
          if (e.rang === 2 && merk != null && nur === el.r3Nur) bisher = versuch(merk, 0);
          for (let i = 0; i < VERSUCHE.length && !ort; i++) ort = versuch(i, merk != null && i < merk ? INSEL_LUFT : 0);
          for (let i = 0; merk != null && i < merk && !ort; i++) ort = versuch(i, 0);
          if (!ort) { // knapp neben, über oder unter ein belegtes Feld rücken – das nächstgelegene zählt
            const nah = [];
            belegt.forEach((b) => nah.push([b.r + m.b / 2 + 3, e.p.y], [b.l - m.b / 2 - 3, e.p.y], [e.p.x, b.o - 3], [e.p.x, b.u + m.h + 3]));
            nah.sort((a, c) => Math.hypot(a[0] - e.p.x, a[1] - e.p.y) - Math.hypot(c[0] - e.p.x, c[1] - e.p.y));
            for (const [px, py] of nah) { ort = passt(px, py, null); if (ort) break; }
          }
          if (ort) break;
        }
        // von einem Ausweichplatz zum anderen nur, wenn er deutlich näher am Gegenstand liegt
        const weit = (o) => Math.hypot(o.x - e.p.x, o.y - e.p.y);
        if (bisher && abseits(ort.x, ort.y, e.p, st) && weit(ort) > weit(bisher) - INSEL_NAEHER) ort = bisher;
        // Flos Station und das angetippte Schild sind immer zu sehen
        if (!ort && e.rang < 2) {
          const m = masse(st, false);
          ort = platziert(clamp(e.p.x, m.b / 2 + 4, w - m.b / 2 - 4), clamp(e.p.y, oben + m.h, unten), m, false, st, null);
        }
      }
      const weg = !ort;
      if (el.r3Weg !== weg) { el.classList.toggle('reise3d-weg', weg); el.r3Weg = weg; }
      if (weg) { el.r3Ort = null; el.r3Idx = null; legeFaden(e.o.i, null); continue; }
      if (el.r3Art !== ort.art) { el.style.setProperty('--st', ort.st + 'px'); el.classList.toggle('insel-klein', ort.nur); el.r3Art = ort.art; }
      el.r3Idx = ort.i;
      el.r3Nur = ort.nur;
      belegt.push(ort.q);
      const alt = el.r3Ort;
      if (alt && !fest && !frost && Math.hypot(alt.x - ort.x, alt.y - ort.y) < 160 && !W.reducedMotion) {
        ort.x = alt.x + (ort.x - alt.x) * 0.4;
        ort.y = alt.y + (ort.y - alt.y) * 0.4;
        if (Math.hypot(alt.x - ort.x, alt.y - ort.y) < 0.4) { ort.x = alt.x; ort.y = alt.y; } // ruht
      }
      el.r3Ort = { x: ort.x, y: ort.y };
      // wie weit das Schild über seinem Gegenstand verschoben ist: Stiel nur, wenn er trifft, sonst Faden
      const versetzt = abseits(ort.x, ort.y, e.p, ort.st);
      if (el.r3Versetzt !== versetzt) { el.classList.toggle('insel-versetzt', versetzt); el.r3Versetzt = versetzt; }
      const tf = `${ort.x.toFixed(1)}px ${ort.y.toFixed(1)}px`;
      if (el.r3Tf !== tf) { el.style.translate = tf; el.r3Tf = tf; }
      const z = String(e.rang === 0 ? 70 : e.rang === 1 ? 60 : Math.max(1, 50 - Math.round(e.p.tiefe)));
      if (el.r3Z !== z) { el.style.zIndex = z; el.r3Z = z; }
      const faden = versetzt && imBild(e.ding);
      legeFaden(e.o.i, ort, faden ? e.ding : null);
      if (faden) faeden.push([ort, e.ding]);
    }
    zeigeZurueck();
    if (ui.bild) ui.bild();
  }
  function legeSchilder() {
    if (!ui) return;
    if (S.insel) { legeInsel(); return; }
    const { w, h } = bild();
    const oben = (ui.hud ? ui.hud() : 0) + 8;
    const unten = h - 8;
    const klein = Math.min(w, h) < 520;
    const flach = h < 520;
    const liste = [];
    // Rang: die aktuelle Station groß, die nächste verschlossene als kleines Schloss; alles
    // Übrige nur als durchsichtige Tippfläche am Ort (mit winzigem Zeichen)
    S.stationen.forEach((o) => {
      const el = ui.schilder[o.i];
      if (!el) return;
      const cur = o.state === 'current';
      const naechst = o.i === S.naechst;
      const fern = !cur && (o.state === 'locked' ? !naechst : o.state === 'done' && flach);
      liste.push({
        el, x: o.x, y: o.y + (cur ? 4.55 : fern ? 1.5 : naechst ? 3.6 : 4.0), z: o.z, s: o.s, fern, naechst,
        gross: cur ? (klein ? 80 : 100) : fern ? 64 : naechst ? 66 : klein ? 66 : 80,
        rang: cur ? 0 : naechst ? 1 : fern ? 3 : 2,
      });
    });
    if (ui.truhe) {
      const bereit = S.truhe.state === 'ready';
      liste.push({ el: ui.truhe, x: S.truhe.x, y: S.truhe.y + (bereit ? 3.9 : 1.4), z: S.truhe.z, s: S.truheS, fern: !bereit, gross: bereit ? (klein ? 80 : 100) : 68, mal: 1.1, rang: bereit ? 0 : 3 });
    }
    const offen = S.torOffen || S.torZiel;
    if (ui.tor) liste.push({ el: ui.tor, x: S.tor.x, y: S.tor.y + (offen ? 5.8 : 2.2), z: S.tor.z, s: S.torS, fern: !offen, gross: offen ? (klein ? 68 : 82) : 72, rang: offen ? 2 : 4 });
    liste.forEach((e) => {
      const p = projiziere(e.x, e.y, e.z);
      e.p = p;
      e.sichtbar = !S.kino && p.vorn && e.s - S.sicht > -7 && e.s - S.sicht < 34;
    });
    liste.sort((a, b) => (a.sichtbar === b.sichtbar ? a.rang - b.rang || a.p.tiefe - b.p.tiefe : a.sichtbar ? -1 : 1));
    const belegt = (ui.sperr ? ui.sperr() : []).map((r) => ({ l: r.left, r: r.right, o: r.top, u: r.bottom }));
    // Flos Gesicht bleibt frei
    const fp = S.flo.figur.root.position;
    const kopf = projiziere(fp.x, fp.y + 1.5, fp.z);
    if (kopf.vorn) belegt.push({ l: kopf.x - 34, r: kopf.x + 34, o: kopf.y - 30, u: kopf.y + 34 });
    const ref = S.camera.position.distanceTo(S.flo.figur.root.position);
    for (const e of liste) {
      let ort = null;
      const el = e.el;
      if (el.r3Fern !== !!e.fern) { el.classList.toggle('reise3d-fern', !!e.fern); el.r3Fern = !!e.fern; }
      if (el.r3Naechst !== !!e.naechst) { el.classList.toggle('reise3d-naechst', !!e.naechst); el.r3Naechst = !!e.naechst; }
      if (e.sichtbar && e.fern) {
        // bleibt an seinem Ort und weicht nicht aus
        const r = e.gross / 2, x = e.p.x, y = e.p.y;
        const q = { l: x - r, r: x + r, o: y - r, u: y + r };
        if (q.l >= 2 && q.r <= w - 2 && q.o >= oben - 1 && q.u <= unten && !belegt.some((b) => schneidet(q, b))) ort = { x, y, g: e.gross, q };
      } else if (e.sichtbar) {
        const dist = Math.hypot(e.p.tiefe, e.x - S.camera.position.x);
        const k = e.rang === 0 ? clamp(Math.sqrt(ref / dist), 0.88, 1) : clamp(ref / dist + 0.12, 64 / e.gross, 1);
        const g = e.gross * k, mal = e.mal || 1, r = (g * mal) / 2 + 7;
        const x = e.p.x, y = e.p.y;
        const versuche = [[0, 0], [0, -0.55], [0.75, 0], [-0.75, 0], [0.75, -0.6], [-0.75, -0.6], [0, -1.1], [1.15, -0.2], [-1.15, -0.2], [0, 0.6], [1.3, 0.5], [-1.3, 0.5]];
        // der wichtigste Ort rutscht notfalls in den freien Bereich, die anderen weichen nur aus
        for (const [dx, dy] of versuche) {
          let px = x + dx * g, py = y + dy * g;
          if (e.rang === 0) { px = clamp(px, r, w - r); py = clamp(py, oben + r, unten - r); }
          else if (py - r < oben) py = oben + r + (dy < 0 ? 0 : dy * g);
          const q = { l: px - r, r: px + r, o: py - r, u: py + r + g * 0.12 };
          if (q.l < 2 || q.r > w - 2 || q.o < oben - 1 || q.u > unten + g * 0.2) continue;
          if (Math.abs(py - y) > g * 1.3 && e.rang) continue;
          if (belegt.some((b) => schneidet(q, b))) continue;
          ort = { x: px, y: py, g, q };
          break;
        }
        if (!ort && e.rang === 0) { const px = clamp(x, r, w - r), py = clamp(y, oben + r, unten - r); ort = { x: px, y: py, g, q: { l: px - r, r: px + r, o: py - r, u: py + r } }; }
      }
      const weg = !ort;
      if (el.r3Weg !== weg) { el.classList.toggle('reise3d-weg', weg); el.r3Weg = weg; }
      if (weg) continue;
      belegt.push(ort.q);
      // Größe in 2-px-Schritten (mindestens 64), Lage über „translate“ – so bleiben die
      // CSS-Animationen (transform: pulsieren, wackeln) unberührt
      const st = Math.max(64, Math.round(ort.g / 2) * 2);
      if (!el.r3G || Math.abs(el.r3G - st) > 2) { el.style.setProperty('--st', st + 'px'); el.r3G = st; }
      // weich nachführen, Sprünge (Ausweichen) gleiten
      const alt = el.r3Ort;
      if (alt && !frost && Math.hypot(alt.x - ort.x, alt.y - ort.y) < 160 && !W.reducedMotion) {
        ort.x = alt.x + (ort.x - alt.x) * 0.4;
        ort.y = alt.y + (ort.y - alt.y) * 0.4;
      }
      el.r3Ort = { x: ort.x, y: ort.y };
      const tf = `${ort.x.toFixed(1)}px ${ort.y.toFixed(1)}px`;
      if (el.r3Tf !== tf) { el.style.translate = tf; el.r3Tf = tf; el.style.zIndex = String(e.rang === 0 ? 60 : Math.max(1, 50 - Math.round(e.p.tiefe))); }
    }
    zeigeZurueck();
  }

  /* ==================================================================
     Bild zeichnen (Haken aus core.js)
     ================================================================== */
  const info = { calls: 0, triangles: 0 };
  /** Kontrolle gleich nach dem ersten Bild: Die Szene ist überall deckend (Himmel, Boden). Sind
      alle Stichproben durchsichtig, zeichnet das Gerät sie nicht → flache Ansicht statt Blau. */
  function leinwandLeer(r) {
    const gl = r.getContext(), px = new Uint8Array(4);
    const w = gl.drawingBufferWidth, h = gl.drawingBufferHeight;
    if (gl.isContextLost() || !w || !h) return false; // nicht prüfbar (Kontextverlust: eigener Rückfall)
    return [[0.5, 0.5], [0.2, 0.2], [0.8, 0.2], [0.2, 0.8], [0.8, 0.8]].every(([x, y]) => {
      gl.readPixels(Math.floor(w * x), Math.floor(h * y), 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
      return px[3] === 0;
    });
  }
  /** Die Szene auf die Leinwand; neueSchatten: die Schattenkarte dabei neu zeichnen. Den
      geteilten Renderer lässt das so zurück, wie die Welt ihn hatte. */
  function male(r, neueSchatten) {
    const T = W.THREE, sm = r.shadowMap;
    const tm = r.toneMapping, exp = r.toneMappingExposure, auto = r.info.autoReset, an = sm.enabled, bedarf = sm.needsUpdate;
    sm.enabled = S.sonne.castShadow;
    // die Welt hat die Selbst-Erneuerung abgeschaltet (env.js): hier selbst anfordern
    sm.needsUpdate = neueSchatten;
    r.toneMapping = T.NeutralToneMapping;
    r.toneMappingExposure = S.belichtung;
    r.info.autoReset = false;
    r.info.reset();
    try {
      r.setRenderTarget(null); // falls ein abgebrochenes Vorab-Rendern ein Zwischenziel stehen ließ
      // immer direkt auf die Leinwand: Mit Leuchtschein über Zwischenspeicher blieb sie auf dem
      // iPhone durchsichtig, von der Landschaft war nichts zu sehen
      r.render(S.scene, S.camera);
      info.calls = r.info.render.calls;
      info.triangles = r.info.render.triangles;
    } finally {
      r.info.autoReset = auto;
      sm.enabled = an;
      sm.needsUpdate = bedarf;
      r.toneMapping = tm;
      r.toneMappingExposure = exp;
    }
  }
  function zeichne(dt, t) {
    if (!S || !S.bereit) return;
    if (frost) { t = frost.t != null ? frost.t : 4; dt = 0; }
    wendeStufeAn();
    S.zeit.value = t;
    const pixel = W.renderer.domElement.height;
    for (const p of S.partikel) p.mat.uniforms.uHoehe.value = pixel * 0.72;
    zaehleKino(dt);
    bewegeFlo(frost ? 0.016 : dt, t);
    stelleKamera(dt, t);
    for (const fn of S.anim) fn(dt, t);
    schneideAus();
    const neu = S.glanz.vorBild(dt, t, !!frost);
    const r = W.renderer;
    male(r, neu);
    const erst = !!(ui && !ui.gezeigt);
    // Schatten dürfen nie das Bild kosten: bei einem Fehler oder leerer Leinwand ohne noch einmal
    let nochmal = S.glanz.pruefe(r);
    if (!nochmal && erst && S.sonne.castShadow && leinwandLeer(r)) { S.glanz.ohneSchatten('leere Leinwand'); nochmal = true; }
    if (nochmal) male(r, false);
    if (erst && leinwandLeer(r)) throw new Error('leeres Bild');
    S.glanz.nachBild(!!frost);
    legeSchilder();
    if (ui && !ui.gezeigt) { ui.gezeigt = true; if (ui.erstesBild) ui.erstesBild(); }
  }

  /* ==================================================================
     Wischen und Antippen (auf der Fläche hinter den Schildern)
     ================================================================== */
  function verschiebe(ds) {
    if (!S) return;
    const F = S.flo;
    const basisSicht = F.s + 1.6;
    // selbst gewischt: der laufende Kamera-Übergang bzw. das Stillhalten endet hier
    if (F.weg) F.weg.versatzVon = null;
    S.halt = null;
    const ende = S.insel ? S.stationen[S.stationen.length - 1].s + 0.7 : S.truheS - 0.5;
    S.versatz = clamp(S.versatz + ds, 2 - basisSicht, ende - basisSicht);
    W.wake();
  }
  /** wirklich gezeichnet? (unsichtbare Orte am Horizont nimmt ein Tipp nicht) */
  const gezeigt = (o) => { for (; o; o = o.parent) if (!o.visible) return false; return true; };
  function tippe(px, py) {
    if (!S || S.kino) return;
    // Insel, stehende Kamera: Flo springt ans Ziel UND der Tipp zählt (zweites Tippen auf den Gegenstand)
    if (ueberspringe() && !S.halt) return;
    const T = W.THREE, { w, h } = bild();
    const ray = new T.Raycaster();
    ray.setFromCamera(new T.Vector2((px / w) * 2 - 1, -(py / h) * 2 + 1), S.camera);
    const c = new T.Vector3();
    let best = null, bestD = 1e9;
    for (const k of S.klicks) {
      if (!gezeigt(k.objekt) || (k.s != null && (k.s - S.sicht < -7 || k.s - S.sicht > 34))) continue;
      k.objekt.getWorldPosition(c);
      c.y += k.hoehe;
      const nah = ray.ray.distanceSqToPoint(c);
      if (nah > k.radius * k.radius) continue;
      const d = ray.ray.origin.distanceTo(c) - k.radius;
      if (d < bestD) { bestD = d; best = k; }
    }
    if (best) best.fn();
  }
  /** Gesten auf Elementen (Fläche und Schilder): ab 10 px wird geschoben, sonst angetippt */
  function gesten(el, istFlaeche) {
    let d = null;
    el.addEventListener('pointerdown', (e) => {
      if (e.button > 0 || !e.isPrimary) return;
      d = { id: e.pointerId, x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, weit: 0 };
      el.r3Gewischt = 0;
    });
    el.addEventListener('pointermove', (e) => {
      if (!d || e.pointerId !== d.id) return;
      const dx = e.clientX - d.lx, dy = e.clientY - d.ly;
      d.lx = e.clientX;
      d.ly = e.clientY;
      d.weit = Math.max(d.weit, Math.hypot(e.clientX - d.x, e.clientY - d.y));
      if (d.weit < 10) return;
      if (!d.fang) { d.fang = true; try { el.setPointerCapture(e.pointerId); } catch (err) { /* egal */ } }
      // Ziehen nach unten oder nach links = weiter nach vorn schauen
      const { w, h } = bild();
      verschiebe((dy / h) * 26 - (dx / w) * 14);
    });
    const ende = (e) => {
      if (!d || e.pointerId !== d.id) return;
      if (d.weit >= 10) el.r3Gewischt = performance.now();
      else if (istFlaeche && e.type === 'pointerup') el.r3Tipp = { x: e.clientX, y: e.clientY, t: performance.now() };
      d = null;
    };
    el.addEventListener('pointerup', ende);
    el.addEventListener('pointercancel', ende);
    el.addEventListener('click', (e) => {
      if (el.r3Gewischt && performance.now() - el.r3Gewischt < 600) { e.preventDefault(); e.stopImmediatePropagation(); el.r3Gewischt = 0; return; }
      if (!istFlaeche) return;
      const tp = el.r3Tipp;
      el.r3Tipp = null;
      // erst im click ausführen (wie core.js): kein „Geisterklick“ auf den nächsten Bildschirm
      if (tp && performance.now() - tp.t < 900) tippe(tp.x, tp.y);
    }, true);
    if (istFlaeche) el.addEventListener('wheel', (e) => { e.preventDefault(); verschiebe(-e.deltaY * 0.02); }, { passive: false });
  }

  /* ==================================================================
     Öffnen / Pause / Entsorgen
     ================================================================== */
  function entsorge() {
    beendeKino(false); // eine laufende Feier nie offen lassen (sonst bliebe der Bildschirm gesperrt)
    auftrag++;
    aktiv = false;
    ui = null;
    if (!S) return;
    const Z = S;
    S = null;
    Z.scene.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
      const m = o.material;
      (Array.isArray(m) ? m : m ? [m] : []).forEach((x) => x.dispose());
      if (o.isInstancedMesh) o.dispose();
      if (o.isSkinnedMesh && o.skeleton) o.skeleton.dispose();
    });
    Z.texturen.forEach((t) => t.dispose());
    if (Z.sonne.shadow.map) Z.sonne.shadow.map.dispose();
  }

  const schluesselVon = (kapitel) => (kapitel.thema || kapitel.id) + ':' + kapitel.id + '|' + kapitel.stations.map((s) => s.key).join(' ');
  function faerbeStation(o) {
    const t = o.teile;
    t.ring.visible = o.state !== 'locked';
    t.ring.material.color.set(o.state === 'open' ? '#ffffff' : o.state === 'done' ? '#ffc93c' : '#ffe14a').multiplyScalar(o.state === 'current' ? 1.1 : 1);
    t.saeule.visible = o.state === 'current';
  }
  /** Insel: die goldene Markierung zieht zu Station i (dorthin läuft Flo) */
  function setzeAktuell(i) {
    S.stationen.forEach((o) => {
      const neu = o.i === i ? 'current' : o.meister ? 'done' : 'open';
      if (o.state === neu) return;
      o.state = neu;
      o.fahne = null;
      faerbeStation(o);
    });
  }
  function setzeZustaende(kapitel, { torOffen, torZiel, ziel }) {
    S.naechst = -1;
    let hier = null;
    kapitel.stations.forEach((st, i) => {
      const o = S.stationen[i];
      if (!o) return;
      o.station = st;
      // Insel: keine Reihenfolge und keine Schlösser – „current“ ist einfach Flos Station
      o.meister = S.insel && st.state === 'done';
      o.state = S.insel && i === ziel ? 'current' : st.state;
      o.fahne = null;
      if (o.state === 'locked' && S.naechst < 0) S.naechst = i;
      if (o.state === 'current' && !hier) hier = o;
      faerbeStation(o);
    });
    S.nebel.setze();
    if (S.insel) {
      S.stelleWirte(hier || S.stationen[0]);
      return;
    }
    const tr = S.truhe;
    tr.state = kapitel.opened ? 'opened' : kapitel.complete ? 'ready' : 'locked';
    tr.saeule.visible = tr.state === 'ready';
    // Gastgeber: an der aktuellen Station, beim Besuch an Flos Station, sonst bei der Schatzkiste
    S.stelleWirte(hier || (typeof ziel === 'number' && S.stationen[ziel]) || null);
    // Tor: offen leuchtet es warm, verschlossen hängt ein Schloss davor – aber nur, solange
    // auch die Kiste noch zu ist (sonst sieht es aus, als wäre sie verschlossen)
    S.torOffen = !!torOffen;
    S.torZiel = !!torZiel; // letzter Ort: dahinter liegt das Ziel, kein Schloss
    S.tor.schloss.visible = !S.torOffen && !S.torZiel && tr.state === 'locked';
    const farben = S.torOffen || S.torZiel ? (S.thema.portal || ['#fff2b0', '#7fe6ff']) : ['#c9d4f0', '#6a7698'];
    S.tor.portal.uniforms.uFarbe.value.set(farben[0]);
    S.tor.portal.uniforms.uFarbe2.value.set(farben[1]);
  }

  /**
   * opts: { kapitel (mit stations[].state, complete, opened; thema: Landschaft, sonst wie id;
   *           insel: true = Spielinsel ohne Kiste und Tor, schilder sind Hüllen um die Spielkarten),
   *         schilder: [Knopf je Station], truhe: Knopf, tor: Knopf|null,
   *         torOffen: boolean, torZiel: boolean (letzter Ort), flaeche: Element (Wischen/Antippen), zurueck: Knopf,
   *         hud() → Unterkante der Kopfleisten (px), sperr() → Rechtecke, die frei bleiben,
   *         faeden: [Element je Station] (Insel: Faden vom ausgewichenen Schild zum Gegenstand),
   *         von: Station(-Index) oder 'truhe', an der Flo eben noch stand (null: kein Lauf),
   *         ziel: Stations-Index oder 'truhe',
   *         tippStation(i), tippTruhe(), tippTor(), tippFlo(), angekommen(), erstesBild() }
   * → Promise<boolean> (false: 3D nicht möglich oder Fehler – flach anzeigen)
   */
  async function oeffne(opts) {
    const nr = ++auftrag;
    try {
      const kapitel = opts.kapitel;
      const baue = W.themen && W.themen[kapitel.thema || kapitel.id];
      if (!baue || !W.enabled || !W.ready) return false;
      // hängt eine Datei (three.js), nicht ewig auf dem Ladebild bleiben
      const befristet = (p) => {
        let uhr = 0;
        return Promise.race([p, new Promise((res) => { uhr = setTimeout(() => res(null), W.reise.ladeGrenze || LADE_GRENZE); })])
          .finally(() => clearTimeout(uhr));
      };
      const ok = await befristet(W.ready);
      if (!ok || !W.enabled) return false;
      if (nr !== auftrag) return true;
      const schluessel = schluesselVon(kapitel);
      if (!S || S.schluessel !== schluessel) {
        entsorgeAlt();
        S = baueSzene(kapitel, baue);
        S.scene.updateMatrixWorld(true);
      }
      ui = Object.assign({}, opts);
      beendeKino(false);
      setzeZustaende(kapitel, opts);
      // Flo aufstellen bzw. loslaufen lassen
      const ziel = platz(opts.ziel);
      S.versatz = 0;
      S.halt = null;
      if (opts.von != null && !W.reducedMotion) lauf(platz(opts.von), ziel);
      else stelleFlo(ziel);
      if (S.insel) S.wirte.forEach((w) => { w.jetzt = null; });
      S.sofort = true;
      S.sicht = S.flo.s + 1.6;
      S.flo.yaw = 0;
      gesten(opts.flaeche, true);
      opts.schilder.concat([opts.truhe, opts.tor]).forEach((el) => {
        if (!el) return;
        el.r3Ort = null; el.r3Tf = ''; el.r3Weg = null; el.r3G = 0;
        el.r3Art = ''; el.r3Idx = null; el.r3Masse = null; el.r3Hier = null; el.r3Versetzt = null; el.r3Z = '';
        gesten(el, false);
        // Tastatur/Vorleser: ein Schild außer Sicht holt die Kamera heran
        el.addEventListener('focusin', () => {
          if (!S || !el.r3Weg) return;
          const i = opts.schilder.indexOf(el);
          const s = i >= 0 ? S.stationen[i].s : el === opts.truhe ? S.truheS : S.torS;
          S.halt = null;
          S.versatz = s - 2 - (S.flo.s + 1.6);
          W.wake();
        });
      });
      if (opts.zurueck) opts.zurueck.addEventListener('click', () => { S.halt = null; S.versatz = 0; if (LT.sfx) LT.sfx.play('whoosh'); W.wake(); });
      // Programme vorab übersetzen (ruckelfrei), höchstens 6 s warten
      if (!S.bereit) {
        const r = W.renderer;
        stelleKamera(0, 0);
        wendeStufeAn();
        try {
          if (r.compileAsync && r.extensions.has('KHR_parallel_shader_compile')) {
            // im selben Zustand übersetzen wie beim Zeichnen (Ziel, Tonwerte, Schatten), sonst umsonst
            const T = W.THREE, tm = r.toneMapping, exp = r.toneMappingExposure, schatten = r.shadowMap.enabled;
            let fertig1 = null;
            try {
              r.shadowMap.enabled = S.sonne.castShadow;
              r.toneMapping = T.NeutralToneMapping;
              r.toneMappingExposure = S.belichtung;
              fertig1 = r.compileAsync(S.scene, S.camera).catch(() => null);
            } finally {
              r.toneMapping = tm;
              r.toneMappingExposure = exp;
              r.shadowMap.enabled = schatten;
            }
            await Promise.race([fertig1, new Promise((res) => setTimeout(res, 6000))]);
          }
        } catch (e) { /* dann beim ersten Bild */ }
        if (nr !== auftrag || !S) return true;
        S.bereit = true;
      }
      // erst jetzt aktiv: ab dem nächsten Bild ersetzt die Reise die Inselwelt
      aktiv = true;
      W.wake();
      return true;
    } catch (e) {
      console.warn('3D-Reise nicht verfügbar:', e && (e.stack || e.message || e));
      entsorge();
      return false;
    }
  }
  /** alte Szene freigeben, ohne den laufenden Auftrag abzubrechen */
  function entsorgeAlt() { const nr = auftrag; entsorge(); auftrag = nr; }

  function beendeKino(ok) {
    const k = S && S.kino;
    if (!k) return;
    S.kino = null;
    if (k.fertig) k.fertig(ok);
  }
  /** schmales Hochformat: während der Feier rücken alle näher zusammen */
  const schmal = () => { const { w, h } = bild(); return w / h < 0.65; };
  const feierPlatz = () => ({ s: S.truheS - 2.6, off: schmal() ? 1.45 : 2.35 });
  /** Schatzkiste in 3D öffnen. → Promise<boolean>: true, wenn die Feier zu Ende gelaufen ist */
  function oeffneTruhe() {
    if (!aktiv || !S || !S.bereit || S.kino || !S.truhe || S.truhe.state !== 'ready') return Promise.resolve(false);
    ueberspringe();
    S.versatz = 0;
    const F = S.flo;
    const kurz = LT.config.test || W.reducedMotion;
    // Flo tritt neben die Kiste
    const nach = feierPlatz();
    if (kurz) stelleFlo(nach);
    else F.weg = { von: { s: F.s, off: F.off }, nach, dauer: 0.9, t: 0, still: true };
    return new Promise((res) => {
      S.kino = { t: 0, dauer: LT.config.test ? 0.05 : W.reducedMotion ? 1.6 : TRUHE_DAUER, fertig: res };
      if (LT.sfx) LT.sfx.play('whoosh');
      W.wake();
    });
  }
  /**
   * Insel: Flo läuft zur Station i. Über die Pfeile folgt ihm die Kamera ruhig vom gerade
   * betrachteten Ausschnitt aus; halten (nach dem Antippen): sie bleibt stehen, damit Schild und
   * Gegenstand für das zweite Tippen nicht weglaufen. → false, wenn gerade keine Insel läuft
   */
  function geheZu(i, { halten = false } = {}) {
    if (!aktiv || !S || !S.bereit || !S.insel) return false;
    const o = S.stationen[i];
    if (!o) return false;
    const F = S.flo, von = { s: F.s, off: F.off }, nach = platz(i);
    const sicht = S.sicht;
    S.halt = halten ? { i, sicht, quer: S.quer || 0, w: bild().w, h: bild().h } : null;
    const wirtVon = S.wirte.map((w) => w.jetzt || w.ort);
    setzeAktuell(i);
    S.stelleWirte(o);
    const strecke = Math.hypot(nach.s - von.s, nach.off - von.off);
    if (W.reducedMotion) {
      stelleFlo(nach);
      S.versatz = 0;
    } else if (strecke < 0.3) {
      stelleFlo(nach);
      S.versatz = 0;
      F.figur.play('wave');
    } else {
      lauf(von, nach, 0.12);
      const weg = F.weg;
      if (!LT.config.test) weg.dauer = clamp(strecke / 6, 1.1, 2.8);
      F.letzter.dauer = weg.dauer;
      weg.ruhig = true;
      weg.i = i;
      weg.wirtNull = wirtVon[0];
      weg.wirtVon = wirtVon[1];
      weg.versatzVon = halten ? null : sicht - (von.s + 1.6);
    }
    W.wake();
    return true;
  }
  /** Insel: die Station, die gerade im Blick ist (Ausgangspunkt für die Pfeile) */
  function fokus() {
    if (!S) return -1;
    // nach dem Antippen zählt Flos Station, auch wenn die Kamera woanders steht
    if (S.halt) return S.halt.i;
    // unterwegs zählt das Ziel (mehrmals schnell getippte Pfeile zählen weiter)
    if (S.flo.weg && S.flo.weg.versatzVon != null) return S.flo.weg.i;
    // wohin die Kamera will (nicht, wo sie gerade ist – sie zieht weich nach)
    const blick = S.flo.s + 1.6 + S.versatz;
    let best = -1, d = Infinity;
    S.stationen.forEach((o) => {
      const x = Math.abs(o.s + 0.7 - blick);
      if (x < d) { d = x; best = o.i; }
    });
    return best;
  }
  function pause() {
    auftrag++;
    aktiv = false;
    ui = null;
    beendeKino(false);
    gibBilderFrei(); // Spiele und flache Ansichten brauchen den Grafikspeicher
    // die Welt zeichnet ihre Schatten gleich neu (geteilter Renderer)
    if (W.renderer) W.renderer.shadowMap.needsUpdate = true;
  }

  W.buehne = {
    get aktiv() { return !!(aktiv && S && S.bereit); },
    bild(dt, t) {
      try { zeichne(dt, t); } catch (e) {
        console.warn('3D-Reise: Fehler beim Zeichnen', e && (e.stack || e.message));
        const fehler = ui && ui.fehler;
        entsorge();
        if (fehler) fehler();
      }
    },
    pause,
    /** Ortswechsel (core.js W.go): Start und Weltkarte geben den Speicher frei */
    verlassen(place) {
      pause();
      if (place === 'home' || place === 'splash') entsorge();
    },
  };

  W.reise = {
    PODEST,
    moeglich: () => !!(W.enabled && !W.lost && W.themen),
    hat: (id) => !!(W.themen && W.themen[id]),
    oeffne,
    pause,
    entsorge,
    oeffneTruhe,
    geheZu,
    fokus,
    debug() {
      const bereit = !!(aktiv && S && S.bereit);
      const out = { aktiv, bereit, kapitel: S ? S.id : null, qualitaet: S ? S.stufe : null, calls: info.calls, triangles: info.triangles };
      if (S && S.glanz) out.schatten = S.glanz.info();
      if (!bereit) return out;
      out.sicht = +S.sicht.toFixed(2);
      out.flo = { s: +S.flo.s.toFixed(2), off: +S.flo.off.toFixed(2), laeuft: !!S.flo.weg };
      out.truhe = S.truhe ? S.truhe.state : null;
      out.tor = !!S.tor;
      out.insel = S.insel;
      out.feier = S.kino ? +S.kino.t.toFixed(2) : null;
      out.stationen = S.stationen.map((o) => {
        const el = ui && ui.schilder[o.i];
        const r = el && el.getBoundingClientRect();
        return { key: o.station.key, state: o.state, welt: [+o.x.toFixed(1), +o.y.toFixed(1), +o.z.toFixed(1)], bild: r && !el.r3Weg ? { x: Math.round(r.left), y: Math.round(r.top), b: Math.round(r.width), h: Math.round(r.height) } : null };
      });
      return out;
    },
    einfrieren(o) {
      if (!o) { frost = null; if (S) { S.stufe = ''; if (S.kino && S.kino.probe) S.kino = null; } return; }
      frost = Object.assign({ t: 4 }, o);
      if (!S) return;
      S.stufe = '';
      if (o.lauf != null && S.flo.letzter) {
        const l = S.flo.letzter;
        S.flo.weg = { von: l.von, nach: l.nach, dauer: l.dauer, wirtVon: l.wirtVon, t: clamp(o.lauf, 0, 1) * l.dauer };
        S.gehSeite = l.nach.off > 0 ? -1 : 1;
        S.versatz = 0;
      }
      // o.feier: Standbild der Schatzkisten-Feier (Sekunden)
      if (o.feier != null && S.truhe) { S.kino = { t: o.feier, dauer: TRUHE_DAUER, probe: true }; S.versatz = 0; stelleFlo(feierPlatz()); } else if (S.kino && S.kino.probe) S.kino = null;
      W.wake();
    },
    /** Diagnose: Kamera um ds Wegmeter schieben (wie Wischen) */
    schiebe: verschiebe,
    /** Diagnose: die Szene (Werkzeuge) */
    szene: () => S,
  };
})();
