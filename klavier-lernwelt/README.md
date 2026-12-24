# 🎹 Tastenzoo – erstes Klavierspielen mit dem Spielklavier

3D-Lern-App für Kinder (etwa 4 bis 8 Jahre). Auf jeder weißen Taste (C bis C') wohnt ein Tier.

- **Lernweg:** Gehör (hoch/tief), schwarze Tasten als Wegweiser, Tonnamen, Fingernummern, Rhythmus, dann Lieder.
- **Jedes Lied in vier Stufen:** Anhören, Schritt für Schritt (vormachen, nachmachen), Im Takt, Auswendig.
- **Drei Spielarten:** Mikrofon hört das echte Klavier (einmal einlernen), App zeigt nur, Bildschirmklavier.
- **Spielplatz:** freies Spielen mit Aufnahme, Papagei-Echospiel.

## Starten

Die App braucht einen Webserver: `python3 -m http.server` in diesem Ordner, dann `http://localhost:8000`.
three.js r128 und die Schriften kommen von öffentlichen CDNs. Das Mikrofon braucht `localhost` oder HTTPS.

Sterne und Klavier-Vorlagen bleiben im Browser. Es wird nichts aufgenommen oder übertragen.
