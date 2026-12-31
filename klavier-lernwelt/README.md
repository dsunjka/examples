# 🎹 Tastenwerk – Klavier lernen ab etwa 9 Jahren

3D-Lern-App mit Notenzeile, Flügel und fallenden Noten.

- **Stücke** in neun Kategorien und vier Stufen (gemeinfreie Musik und eigene Songs, `js/data.js`, `js/songs.js` und `js/haende.js`, Quellen in `QUELLEN.md`).
- **Je Stück:** Anhören, Üben (Zeile für Zeile, wartet auf den richtigen Ton), Vorspielen (im Takt, mit Wertung).
- **Beide Hände:** 51 zweihändige Stücke mit Klaviersystem, Hände einzeln oder zusammen üben. Tastatur von einer Oktave bis 88 Tasten.
- **Band:** Schlagzeug, Bass und Akkorde zu den Pop-Stücken (`js/band.js`), abschaltbar, nicht im Mikrofonbetrieb beim Vorspielen.
- **Eigene Songs:** Melodien Ton für Ton eingeben und wie jedes andere Stück üben, gespeichert nur im Browser.
- **Training:** Tasten finden, Noten lesen, Nach Gehör, Rhythmus, Tonleiter.
- **Eingabe:** eigenes Klavier über das Mikrofon (zwei bis vier Töne zum Einrichten, prüft auch Akkorde und beide Hände), Bildschirm, oder nur Anzeige.
- **Gehör:** `js/hear.js` erkennt neu angeschlagene Tasten von C2 bis C7 mit einem kleinen gelernten Netz, `js/ear.js` öffnet das Mikrofon und führt durch Üben und Vorspielen. Das Netz weiß nicht, was verlangt ist. Was es nicht sicher hört, zählt weder als richtig noch als falsch. Geräusche, die viel leiser sind als das eigene Spiel, lösen keine Meldung aus. Braucht einen Klavierklang; Orgel und Streicher gehen nicht. Bisher nur mit Aufnahmen in simulierten Räumen gemessen.
- **Wertung:** Getroffene Töne geteilt durch alle Noten plus falsche Töne. Unter 60 % kein Stern. Ohne Prüfung keine Wertung.

Start: `python3 -m http.server` in diesem Ordner, dann `http://localhost:8000`.
Rekorde und Einstellungen bleiben im Browser. Es wird nichts aufgenommen oder übertragen.
