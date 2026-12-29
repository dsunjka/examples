/* ==========================================================================
   Service Worker – macht die Lernwelt offline nutzbar (wenn sie über
   http(s) ausgeliefert wird, z. B. GitHub Pages). Beim Installieren wird
   index.html gelesen und alle darin verlinkten Dateien werden gespeichert
   (dazu gehören js/world3d/** und css/theme|world3d|flo3d|fx3d|reise3d|insel3d.css).
   Alle Kopien kommen mit cache:'reload' (install) bzw. 'no-cache' (Fetch).
   three.js wird erst zur Laufzeit nachgeladen und steht darum in BASE.
   ========================================================================== */
const CACHE = 'lernwelt-v43'; // v43: Klasse 4 mit „Mein Schreibheft“: eigene Texte planen, schreiben und überarbeiten; v42: Klasse 4 mit den Stationen Geometrie, Wortarten und Fälle und Schreib-Schmiede; v41: Klasse 4 und 5 altersgemäß: Hinweis für Eltern, wenn die Lernstufe unter dem Alter liegt, Tagesabenteuer mit allen Spielen in zwei Wochen, schnellerer Aufstieg, keine Aufgaben aus Klasse 1 und 2 auf höheren Stufen, neue Texte, Sätze und Rätsel; v40: Klasse 5 mit Englisch: Insel English Garden mit den Stationen Words, Grammar Workshop und Time Machine 5, Tagesmissionen, Lernrunde und Tagesabenteuer mischen Mathe, Deutsch und Englisch; v39: Klasse 5 mit Deutsch: Insel Deutsch-Bibliothek mit den Stationen Wortarten-Sortierer, Satzglied-Werkstatt, Rechtschreib-Detektiv 5 und Zeichen-Setzer, Tagesmissionen wechseln zwischen den Fächern; v38: ruhige Übungen („Suchen“, „Geschichten“, „Lese-Expedition“), Elternkarte „Dranbleiben“ mit Vergleichsrunde, längere Station im Tagesabenteuer; v37: Ladebild, „Wer spielt?“ als erster Bildschirm, Kinderwechsel und Konto-Import ohne Neuladen; v36: Ton auf iPhone/iPad auch bei Stummschalter (Medienkanal), Hänger werden erkannt; v35: Klasse 5 wählbar, Insel Mathe-Sternwarte mit den Stationen Zahlen und Zahlenstrahl, Plus und Minus, Größen-Markt 5; Anlaut: die richtige Kachel ist nie das einzige neue Wort
const MEDIA = 'lernwelt-media-v2'; // Erklärfilme (videos/*): erst beim ersten Ansehen gespeichert, bleibt über Versionen erhalten (neu gerenderte Filme: siehe revalidateMedia)
const BASE = [
  './', './index.html', './manifest.webmanifest', './assets/icon.svg', './assets/icon-192.png', './assets/icon-512.png',
  './assets/fonts/andika-400.woff2', './assets/fonts/andika-700.woff2',
  './assets/fonts/fredoka-500.woff2', './assets/fonts/fredoka-600.woff2', './assets/fonts/fredoka-700.woff2',
  './vendor/three.min.js', // 3D-Welt (js/world3d/core.js lädt es bei Bedarf nach)
  // Station Größen-Markt 5 (steht auch in index.html): Die Suite „gym“ verlangt die drei Dateien hier namentlich
  './css/gym-m5-groessen.css', './js/games/gym/m5-groessen-ui.js', './js/games/gym/m5-groessen.js',
  // (die Themen der 3D-Reise stehen in index.html; Modell-Sätze nutzt derzeit keines davon –
  //  nutzt eines welche, gehören sie hier dazu)
];

/* Dateien immer am HTTP-Cache vorbei holen (cache:'reload'): Hinter Hosts mit
   Cache-Control max-age (z. B. GitHub Pages, 600 s) würde sonst auch der NEUE
   Worker veraltete Kopien in seinen Speicher legen. */
async function fetchFresh(cache, u) {
  const res = await fetch(new Request(u, { cache: 'reload' }));
  if (!res || !res.ok) throw new Error('HTTP ' + (res && res.status) + ' ' + u);
  await cache.put(u, res);
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      await Promise.all(BASE.map((u) => fetchFresh(cache, u))); // schlägt fehl → Install bricht ab (wie addAll)
      try {
        const html = await (await fetch(new Request('./index.html', { cache: 'reload' }))).text();
        const urls = Array.from(html.matchAll(/(?:src|href)="([^"#?]+\.(?:js|css))"/g)).map((m) => './' + m[1]);
        await Promise.all(urls.map((u) => fetchFresh(cache, u).catch(() => null)));
      } catch (e) {
        /* offline beim Installieren – dann eben beim nächsten Mal */
      }
      self.skipWaiting();
    })()
  );
});

/* Sprachpakete, die beim Start gebraucht werden (voice.js: app, common; fill und
   parts sind zusammen > 60 MB und werden nur beim Gebrauch gespeichert). Best
   effort im Hintergrund nach dem Aktivieren: einzelne Fehler schaden nicht, und
   die Gesamtgröße bleibt unter VOICE_LIMIT. */
const VOICE_LIMIT = 40 * 1024 * 1024;
async function precacheVoice() {
  try {
    const cache = await caches.open(CACHE);
    const txt = await (await fetch(new Request('./js/voice/index.js', { cache: 'reload' }))).text();
    const m = /"packs":\[([^\]]*)\]/.exec(txt);
    if (!m) return;
    const names = (m[1].match(/"([^"]+)"/g) || []).map((x) => x.slice(1, -1)).filter((n) => /^(?:app|common)(?:-\d+)?$/.test(n));
    let total = 0;
    for (const n of names) {
      const u = './js/voice/' + n + '.js';
      try {
        if (await cache.match(u)) continue;
        const res = await fetch(new Request(u, { cache: 'reload' }));
        if (!res || !res.ok) continue;
        const len = Number(res.headers.get('Content-Length')) || 0;
        if (total + len > VOICE_LIMIT) { if (res.body && res.body.cancel) res.body.cancel(); continue; }
        total += len;
        await cache.put(u, res);
      } catch (e) {
        /* dieses Paket später */
      }
    }
  } catch (e) {
    /* offline – später */
  }
}

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(keys.filter((k) => k !== CACHE && k !== MEDIA).map((k) => caches.delete(k)));
      await self.clients.claim();
      await precacheVoice();
    })()
  );
});

/**
 * Erklärfilme und Plakate (videos/*.mp4|jpg): Cache zuerst, sonst Netz.
 * Nicht vorab gespeichert (groß!), sondern beim ersten Abruf vollständig
 * geladen und abgelegt. Range-Anfragen (Video-Spulen) werden aus der
 * gespeicherten Datei als 206 beantwortet; cache.put kann keine 206-Antworten
 * speichern, darum wird beim ersten Mal die ganze Datei ohne Range geholt.
 * Der Schlüssel enthält die Query (films.js kann so mit ?v=2 versionieren);
 * außerdem prüft revalidateMedia nach einem Treffer im Hintergrund per HEAD,
 * ob die Datei neu gerendert wurde (ETag/Last-Modified/Länge), und lädt sie
 * dann für das nächste Ansehen neu.
 */
const mediaChecked = new Set(); // je Lauf des Service Workers nur einmal prüfen
async function revalidateMedia(cache, key, cached) {
  if (mediaChecked.has(key)) return;
  mediaChecked.add(key);
  try {
    const head = await fetch(key, { method: 'HEAD', credentials: 'same-origin', cache: 'no-store' });
    if (!head || !head.ok) return;
    const same = (h) => {
      const a = head.headers.get(h);
      const b = cached.headers.get(h);
      return !a || !b || a === b;
    };
    if (same('ETag') && same('Last-Modified') && same('Content-Length')) return;
    const full = await fetch(key, { credentials: 'same-origin', cache: 'no-store' });
    if (full && full.ok && full.status === 200) await cache.put(key, full);
  } catch (e) {
    /* offline – alte Datei behalten */
  }
}

async function mediaResponse(req, event) {
  const cache = await caches.open(MEDIA);
  const url = new URL(req.url);
  const key = url.origin + url.pathname + url.search;
  let res = await cache.match(key);
  if (res && event) event.waitUntil(revalidateMedia(cache, key, res.clone()));
  if (!res) {
    try {
      const full = await fetch(key, { credentials: 'same-origin' });
      if (!full || !full.ok || full.status !== 200) return full || new Response('', { status: 404 });
      await cache.put(key, full.clone());
      res = full;
    } catch (e) {
      return fetch(req).catch(() => new Response('Offline', { status: 503 }));
    }
  }
  const range = req.headers.get('range');
  if (!range) return res;
  const buf = await res.clone().arrayBuffer();
  const m = /bytes=(\d*)-(\d*)/.exec(range) || [];
  const size = buf.byteLength;
  let start = m[1] ? parseInt(m[1], 10) : 0;
  let end = m[2] ? parseInt(m[2], 10) : size - 1;
  if (!m[1] && m[2]) { start = Math.max(0, size - parseInt(m[2], 10)); end = size - 1; }
  if (start >= size || start > end) return new Response('', { status: 416, headers: { 'Content-Range': `bytes */${size}` } });
  end = Math.min(end, size - 1);
  return new Response(buf.slice(start, end + 1), {
    status: 206,
    headers: {
      'Content-Type': res.headers.get('Content-Type') || 'video/mp4',
      'Content-Range': `bytes ${start}-${end}/${size}`,
      'Content-Length': String(end - start + 1),
      'Accept-Ranges': 'bytes',
    },
  });
}

// Stale-while-revalidate: sofort aus dem Speicher, im Hintergrund aktualisieren
self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  if (/\/videos\/[^/]+\.(?:mp4|webm|jpe?g|png|webp|vtt)$/i.test(new URL(req.url).pathname)) {
    event.respondWith(mediaResponse(req, event));
    return;
  }
  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE);
      const cached = await cache.match(req, { ignoreSearch: true });
      const network = fetch(req, { cache: 'no-cache' }) // Revalidierung statt HTTP-Cache (max-age)
        .then((res) => {
          if (res && res.ok && res.status === 200) cache.put(req, res.clone());
          return res;
        })
        .catch(() => null);
      return cached || (await network) || new Response('Offline', { status: 503 });
    })()
  );
});
