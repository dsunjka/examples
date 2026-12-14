/* ==========================================================================
   Forscher-Album (Klasse 4): die Sammelkarten – von Hand geschriebene Wissens- und Rekord-Karten.

   50 Karten in 6 Reihen (Natur & Tiere 9, Technik & Erfinder 8, Weltall 8, Geschichte 8, Mathe & Zahlen 9, Forscher-Labor 8),
   Seltenheit g = gewöhnlich (25), s = selten (19), e = episch (6).
   Jede Karte hat GENAU EINEN verlässlich richtigen Fakt in einem bis zwei Sätzen, passend für Kinder der Jahrgangsstufe 3/4 in Bayern.
   Regeln beim Schreiben: nur Aussagen, die in jedem Schulbuch und Lexikon so stehen; Zahlen lieber gerundet („etwa“, „über“, „fast“);
   keine umstrittenen Rekorde; keine Marken und Lizenzfiguren. Änderungen: tests/suites/klasse4.js prüft Anzahl, Schema und Seltenheit.
   Die Kartenpakete (LT.k4s) ziehen aus diesem Katalog; die Ids ('n01' …) stehen im Spielstand (profile.k4.cards) – nie ändern oder wiederverwenden.
   ========================================================================== */
(function () {
  'use strict';
  const LT = window.LT;
  const K = (LT.k4 = LT.k4 || {});

  const CATS = [
    { id: 'n', title: 'Natur & Tiere', icon: '🌿' },
    { id: 't', title: 'Technik & Erfinder', icon: '⚙️' },
    { id: 'w', title: 'Weltall', icon: '🪐' },
    { id: 'g', title: 'Geschichte', icon: '🏺' },
    { id: 'm', title: 'Mathe & Zahlen', icon: '🔢' },
    { id: 'f', title: 'Forscher-Labor', icon: '🧪' },
  ];
  const RARITY = {
    g: { id: 'g', title: 'gewöhnlich', weight: 70, shine: 1 },
    s: { id: 's', title: 'selten', weight: 25, shine: 2 },
    e: { id: 'e', title: 'episch', weight: 5, shine: 4 },
  };

  /* id, Seltenheit, Symbol, Titel, Fakt */
  const RAW = [
    // ---- Natur & Tiere ----
    ['n01', 'g', '🐋', 'Blauwal', 'Der Blauwal ist das größte Tier, das je auf der Erde gelebt hat. Er wird bis zu etwa 30 Meter lang.'],
    ['n02', 'g', '🐙', 'Krake', 'Ein Krake hat drei Herzen und blaues Blut.'],
    ['n03', 'g', '🐝', 'Honigbiene', 'Honigbienen zeigen den anderen mit einem Schwänzeltanz, wo es Blüten mit Nektar gibt.'],
    ['n04', 'g', '🌳', 'Baum', 'Bäume nehmen Kohlendioxid auf und geben Sauerstoff ab. Dafür brauchen sie Licht: Das nennt man Fotosynthese.'],
    ['n05', 'g', '🦒', 'Giraffe', 'Eine Giraffe hat genau wie wir Menschen sieben Halswirbel. Bei ihr sind sie nur sehr lang.'],
    ['n06', 's', '🐆', 'Gepard', 'Der Gepard ist das schnellste Landtier. Auf kurzen Strecken schafft er etwa 100 Kilometer pro Stunde.'],
    ['n07', 's', '🦋', 'Schmetterling', 'Aus einer Raupe wird über eine Puppe ein Schmetterling. Diese Verwandlung heißt Metamorphose.'],
    ['n08', 's', '🌋', 'Vulkan', 'Aus einem Vulkan kommt flüssiges Gestein. Im Berg heißt es Magma, außerhalb nennt man es Lava.'],
    ['n09', 'e', '🌊', 'Marianengraben', 'Der Marianengraben im Pazifik ist die tiefste Stelle der Meere. Er ist fast 11 Kilometer tief.'],
    // ---- Technik & Erfinder ----
    ['t01', 'g', '💡', 'Glühlampe', 'Ende des 19. Jahrhunderts machten Erfinder wie Thomas Edison und Joseph Swan die Glühlampe alltagstauglich.'],
    ['t02', 'g', '📖', 'Buchdruck', 'Um 1450 erfand Johannes Gutenberg in Mainz den Buchdruck mit beweglichen Buchstaben aus Metall.'],
    ['t03', 'g', '🚲', 'Laufmaschine', 'Der Badener Karl Drais erfand 1817 die Laufmaschine, einen Vorläufer des Fahrrads. Sie hatte noch keine Pedale.'],
    ['t04', 'g', '🧭', 'Kompass', 'Die Nadel eines Kompasses ist ein kleiner Magnet. Sie zeigt ungefähr nach Norden, weil die Erde selbst wie ein riesiger Magnet wirkt.'],
    ['t05', 's', '🚂', 'Der Adler', 'Die erste Eisenbahn in Deutschland fuhr 1835 in Bayern von Nürnberg nach Fürth. Die Lokomotive hieß „Adler“.'],
    ['t06', 's', '📞', 'Telefon', '1876 bekam Alexander Graham Bell in den USA ein Patent auf das Telefon.'],
    ['t07', 's', '🔋', 'Batterie', 'Alessandro Volta baute um 1800 die erste Batterie. Nach ihm ist die Einheit Volt benannt.'],
    ['t08', 'e', '✈️', 'Brüder Wright', 'Am 17. Dezember 1903 flogen die Brüder Wright in den USA zum ersten Mal mit einem Motorflugzeug. Der erste Flug dauerte nur 12 Sekunden.'],
    // ---- Weltall ----
    ['w01', 'g', '☀️', 'Sonne', 'Die Sonne ist ein Stern. Ihr Licht braucht etwa 8 Minuten bis zur Erde.'],
    ['w02', 'g', '🌙', 'Mond', 'Der Mond umkreist die Erde. Von einem Vollmond bis zum nächsten vergehen etwa 29 Tage.'],
    ['w03', 'g', '🪐', 'Saturn', 'Saturn hat auffällige Ringe aus Eis- und Gesteinsbrocken. Er ist nach Jupiter der zweitgrößte Planet im Sonnensystem.'],
    ['w04', 'g', '🌍', 'Erde', 'Die Erde dreht sich in etwa 24 Stunden einmal um sich selbst. So entstehen Tag und Nacht.'],
    ['w05', 's', '🔴', 'Mars', 'Der Mars wird der Rote Planet genannt. Auf ihm steht der Olympus Mons, der höchste bekannte Vulkan im Sonnensystem.'],
    ['w06', 's', '🛰️', 'Juri Gagarin', 'Am 12. April 1961 umrundete Juri Gagarin als erster Mensch die Erde im Weltall.'],
    ['w07', 's', '🔥', 'Venus', 'Auf der Venus ist es mit über 400 Grad heißer als auf dem Merkur, obwohl sie weiter von der Sonne entfernt ist.'],
    ['w08', 'e', '👩‍🚀', 'Mondlandung', 'Im Juli 1969 betrat Neil Armstrong als erster Mensch den Mond.'],
    // ---- Geschichte ----
    ['g01', 'g', '🏰', 'Neuschwanstein', 'Schloss Neuschwanstein in Bayern ließ König Ludwig II. ab 1869 bauen.'],
    ['g02', 'g', '🔺', 'Pyramiden', 'Die Pyramiden von Gizeh in Ägypten sind über 4.000 Jahre alt.'],
    ['g03', 'g', '🏛️', 'Olympia', 'Die Olympischen Spiele der Antike fanden in Olympia in Griechenland statt.'],
    ['g04', 'g', '🛣️', 'Die Römer', 'Die Römer bauten Straßen, Brücken und Wasserleitungen. Auch in Bayern gab es römische Städte, zum Beispiel Augsburg und Regensburg.'],
    ['g05', 's', '🧱', 'Mauerfall', 'Am 9. November 1989 fiel die Berliner Mauer. 1990 wurden Ost- und Westdeutschland wieder ein Land.'],
    ['g06', 's', '⛵', 'Kolumbus', '1492 erreichte Christoph Kolumbus mit seinen Schiffen die Karibik. Europa erfuhr so von Amerika.'],
    ['g07', 's', '📜', 'Grundgesetz', '1949 trat das Grundgesetz in Kraft. Es ist die Verfassung der Bundesrepublik Deutschland.'],
    ['g08', 'e', '🧊', 'Ötzi', 'Ötzi, die Gletschermumie aus den Ötztaler Alpen, lebte vor mehr als 5.000 Jahren. Wanderer fanden ihn 1991 im Eis.'],
    // ---- Mathe & Zahlen ----
    ['m01', 'g', '0️⃣', 'Die Null', 'Die Null kam aus Indien zu uns. Ohne sie könnten wir Zahlen wie 1.000 nicht so einfach aufschreiben.'],
    ['m02', 'g', '🔺', 'Dreieck', 'In jedem Dreieck ergeben die drei Winkel zusammen 180 Grad.'],
    ['m03', 'g', '⭕', 'Pi', 'Teilt man den Umfang eines Kreises durch seinen Durchmesser, kommt immer dieselbe Zahl heraus: Pi, etwa 3,14.'],
    ['m04', 'g', '🔢', 'Primzahlen', 'Eine Primzahl hat genau zwei Teiler: die 1 und sich selbst. Die 2 ist die einzige gerade Primzahl.'],
    ['m05', 's', '🎲', 'Würfel', 'Auf einem normalen Würfel ergeben gegenüberliegende Seiten immer zusammen sieben.'],
    ['m06', 's', '🟦', 'Quadratzahlen', 'Zählt man die ersten ungeraden Zahlen zusammen, entsteht eine Quadratzahl: 1 + 3 + 5 + 7 = 16 = 4 · 4.'],
    ['m07', 's', '🏛️', 'Römische Zahlen', 'In römischen Zahlen steht V für 5, X für 10, L für 50, C für 100, D für 500 und M für 1000.'],
    ['m08', 's', '🌻', 'Fibonacci', 'In der Fibonacci-Folge ist jede Zahl die Summe der beiden davor: 1, 1, 2, 3, 5, 8, 13, 21 …'],
    ['m09', 'e', '🧮', 'Der kleine Gauß', 'Der Sage nach rechnete der junge Carl Friedrich Gauß die Zahlen von 1 bis 100 blitzschnell zusammen. Das Ergebnis ist 5050.'],
    // ---- Forscher-Labor (Forscherwelt: Strom, Magnet, Schall, Wetter & Erdachse; js/games/klasse4/forscher-daten.js) ----
    ['f01', 'g', '⚡', 'Stromkreis', 'Eine Lampe leuchtet nur in einem geschlossenen Stromkreis. Quelle, Leitungen und Verbraucher müssen einen Kreis bilden. Ist er irgendwo unterbrochen, fließt kein Strom.'],
    ['f02', 'g', '🧲', 'Magnetpole', 'Jeder Magnet hat einen Nordpol und einen Südpol. Ungleiche Pole ziehen sich an, gleiche Pole stoßen sich ab. Teilt man einen Magneten, hat jedes Stück wieder zwei Pole.'],
    ['f03', 'g', '🔔', 'Schall', 'Schall entsteht durch Schwingungen und braucht einen Stoff, in dem er sich ausbreiten kann. Im leeren Raum, zum Beispiel im Weltall, gibt es keinen Schall.'],
    ['f04', 'g', '🌦️', 'Jahreszeiten', 'Die Jahreszeiten entstehen, weil die Erdachse um 23,4 Grad geneigt ist. Nicht der Abstand zur Sonne macht sie: Im Januar ist die Erde der Sonne sogar etwas näher als im Juli.'],
    ['f05', 's', '🔌', 'Leiter', 'Alle Metalle leiten den Strom, aber auch Graphit (die Bleistiftmine) und Salzwasser. Kunststoff, Gummi, Glas und trockenes Holz sind Nichtleiter.'],
    ['f06', 's', '🌀', 'Magnetfeld', 'Um jeden Magneten gibt es ein unsichtbares Magnetfeld. Eisenfeilspäne machen es sichtbar: Sie ordnen sich in Linien an. An den Polen ist es am stärksten.'],
    ['f07', 's', '📣', 'Echo', 'Schall legt in der Luft etwa 340 Meter pro Sekunde zurück. Kommt dein Echo nach 2 Sekunden zurück, ist die Wand etwa 340 Meter entfernt.'],
    ['f08', 'e', '⛈️', 'Blitz und Donner', 'Zähle die Sekunden zwischen Blitz und Donner: Je 3 Sekunden sind etwa 1 Kilometer bis zum Gewitter. Das Licht ist fast sofort da, der Schall braucht länger.'],
  ];

  const CARDS = RAW.map(([id, r, i, t, f]) => ({ id, cat: id[0], r, i, t, f }));
  K.cardData = { CATS, RARITY, CARDS, byId: (id) => CARDS.find((c) => c.id === id) || null, catById: (id) => CATS.find((c) => c.id === id) || null };
})();
