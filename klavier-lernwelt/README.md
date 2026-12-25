# 🎹 Tastenwerk – Klavier lernen ab etwa 9 Jahren

3D-Lern-App mit Notenzeile, Flügel und fallenden Noten.

- **Stücke** in acht Kategorien und drei Stufen (gemeinfreie Melodien und 26 eigene Pop-Songs, `js/data.js` und `js/songs.js`, Quellen in `QUELLEN.md`).
- **Je Stück:** Anhören, Üben (Zeile für Zeile, wartet auf den richtigen Ton), Vorspielen (im Takt, mit Wertung).
- **Band:** Schlagzeug, Bass und Akkorde zu den Pop-Stücken (`js/band.js`), abschaltbar, nicht im Mikrofonbetrieb beim Vorspielen.
- **Eigene Songs:** Melodien Ton für Ton eingeben und wie jedes andere Stück üben, gespeichert nur im Browser.
- **Training:** Tasten finden, Noten lesen, Nach Gehör, Rhythmus, Tonleiter.
- **Eingabe:** eigenes Klavier über das Mikrofon (8, 13 oder 25 Tasten einlernen), Bildschirm, oder nur Anzeige.
- **Wertung:** Getroffene Töne geteilt durch alle Noten plus falsche Töne. Unter 60 % kein Stern. Ohne Prüfung keine Wertung.

Start: `python3 -m http.server` in diesem Ordner, dann `http://localhost:8000`.
Rekorde und Klangvorlagen bleiben im Browser. Es wird nichts aufgenommen oder übertragen.
