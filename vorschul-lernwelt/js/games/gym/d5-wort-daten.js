/* ==========================================================================
   Station „Wortarten-Sortierer“ (D5.1, Klasse 5): Daten Teil 1 – Wortarten, Bindewörter. Teil 2 (Formen, Wortschatz): d5-wort-daten2.js.
   Alles von Hand geschrieben. LT.gym.d5wort.daten = { … }. Verbformen kommen aus js/games/klasse4/verben-daten.js (LT.k4.vd).

   Wortart-Kürzel in den Sätzen (Wort_X, danach Satzzeichen):
     N Nomen   V Verb   A Adjektiv   R Artikel   P Pronomen   F Präposition   D Adverb   Z Numerale   K Konjunktion   S Subjunktion
     ? wird nie bewertet (nicht, kein): Aufgaben zu Adverb, Pronomen und Artikel nehmen solche Sätze nicht.
   Bewusst ausgelassen, weil Lehrwerke verschieden zuordnen: Adjektiv in adverbialer Verwendung (bellt laut), abgetrennte Verbzusätze (steht … auf),
   nur/auch/sogar/sehr, Vergleichswörter als/wie, viele/alle/einige/kein, Ordnungszahlen, „zu“ mit Infinitiv, Relativpronomen, Partizip I.
   „im, am, zum, zur“ zählen als Präposition; nach Artikeln wird in solchen Sätzen nicht gefragt. Steht „ein/eine“ im Satz, wird nicht nach
   Numeralien gefragt. Possessiv- und Demonstrativwörter (mein, dieser) heißen auch vor dem Nomen Pronomen.
   ========================================================================== */
(function () {
  'use strict';
  const LT = window.LT;
  const G = LT.gym;
  const W = (G.d5wort = G.d5wort || {});
  const D = (W.daten = W.daten || {});
  const lines = (s) => s.split('\n').map((x) => x.trim()).filter(Boolean);
  const words = (s) => s.split(/[\s,]+/).filter(Boolean);

  /* ======================= Sätze mit Wortarten ======================= */
  /** Stufe 1–2: kurze Sätze mit Nomen, Verb, Adjektiv */
  const S1 = lines(`
    Der_R Fuchs_N sucht_V eine_R alte_A Höhle_N.
    Die_R kleine_A Eule_N frisst_V eine_R Maus_N.
    Das_R neue_A Fahrrad_N hat_V eine_R laute_A Klingel_N.
    Ein_R bunter_A Drachen_N fliegt_V über_F das_R Feld_N.
    Der_R Koch_N probiert_V die_R heiße_A Suppe_N.
    Die_R Taucher_N finden_V ein_R rostiges_A Schloss_N.
    Das_R Kamel_N trägt_V schwere_A Säcke_N.
    Der_R mutige_A Ritter_N öffnet_V das_R Tor_N.
    Lena_N baut_V ein_R hohes_A Regal_N.
    Die_R Astronautin_N repariert_V die_R defekte_A Antenne_N.
    Der_R Zug_N hält_V an_F einem_R winzigen_A Bahnhof_N.
    Im_F Keller_N steht_V eine_R staubige_A Truhe_N.
    Der_R Eisbär_N hat_V ein_R dickes_A Fell_N.
    Die_R Suppe_N ist_V salzig_A.
    Der_R Weg_N zum_F Gipfel_N ist_V steil_A.
    Ein_R kluger_A Rabe_N knackt_V die_R Nuss_N.
    Die_R Piraten_N verstecken_V einen_R goldenen_A Becher_N.
    Der_R Zauberer_N trägt_V einen_R blauen_A Mantel_N.
    Das_R Krokodil_N zeigt_V spitze_A Zähne_N.
    Die_R Bäckerin_N verkauft_V frische_A Brezeln_N.
    Der_R Torwart_N fängt_V den_R nassen_A Ball_N.
    Die_R alte_A Uhr_N tickt_V im_F Flur_N.
    Ein_R Igel_N raschelt_V im_F trockenen_A Laub_N.
    Die_R Lehrerin_N erzählt_V eine_R lustige_A Geschichte_N.
    Der_R Vulkan_N spuckt_V heiße_A Asche_N.
    Der_R Fluss_N ist_V tief_A.
    Das_R Museum_N zeigt_V einen_R riesigen_A Knochen_N.
    Der_R Detektiv_N findet_V einen_R wichtigen_A Hinweis_N.
    Die_R Kinder_N füttern_V die_R hungrigen_A Ziegen_N.
    Ein_R Blitz_N erhellt_V den_R dunklen_A Himmel_N.
    Der_R Clown_N hat_V eine_R rote_A Nase_N.
    Die_R Schildkröte_N besitzt_V einen_R harten_A Panzer_N.
    Das_R Boot_N schaukelt_V auf_F dem_R ruhigen_A See_N.
    Die_R Königin_N schreibt_V einen_R langen_A Brief_N.
    Der_R Roboter_N sortiert_V leere_A Flaschen_N.
    Die_R Nacht_N ist_V kalt_A.
    Die_R Mannschaft_N gewinnt_V einen_R silbernen_A Pokal_N.
    Der_R Frosch_N springt_V in_F den_R kühlen_A Teich_N.
    Das_R Faultier_N hängt_V an_F einem_R dicken_A Ast_N.
    Die_R Gärtnerin_N gießt_V die_R durstigen_A Pflanzen_N.
    Ein_R Wal_N singt_V im_F weiten_A Meer_N.
    Der_R Bus_N ist_V voll_A.
    Die_R Forscher_N entdecken_V eine_R seltene_A Pflanze_N.
    Der_R Wind_N bewegt_V die_R dünnen_A Zweige_N.
    Paul_N malt_V einen_R grünen_A Drachen_N.
    Die_R Ameise_N trägt_V ein_R schweres_A Blatt_N.
    Das_R Feuer_N wärmt_V die_R müden_A Wanderer_N.
    Der_R Spiegel_N ist_V schmutzig_A.
    Die_R Band_N spielt_V ein_R fröhliches_A Lied_N.
    Opa_N schnitzt_V eine_R hölzerne_A Flöte_N.
    Die_R Hexe_N kocht_V eine_R giftige_A Suppe_N.
    Ein_R schwarzer_A Kater_N bewacht_V das_R Haus_N.
    Der_R Taucher_N sieht_V einen_R bunten_A Fisch_N.
    Das_R Pferd_N zieht_V den_R vollen_A Wagen_N.
    Die_R Wolken_N sind_V grau_A.
    Der_R Akrobat_N balanciert_V auf_F einem_R dünnen_A Seil_N.
  `);

  /** Stufe 2–5: Artikel, Pronomen, Präpositionen, Adverbien, Numeralien; auch mehrteilige Verbformen */
  const S2 = lines(`
    Gestern_D fanden_V wir_P unter_F der_R Treppe_N einen_R alten_A Schlüssel_N.
    Ich_P zeige_V dir_P morgen_D meine_P Sammlung_N.
    Er_P stellt_V den_R Korb_N zwischen_F zwei_Z Stühle_N.
    Dort_D oben_D wohnt_V eine_R Eule_N.
    Sie_P wartet_V seit_F drei_Z Stunden_N auf_F ihre_P Freundin_N.
    Unsere_P Katze_N schläft_V oft_D hinter_F dem_R Ofen_N.
    Niemand_P kennt_V den_R Weg_N durch_F den_R Sumpf_N.
    Heute_D fahren_V wir_P mit_F dem_R Schiff_N nach_F Norwegen_N.
    Mein_P Bruder_N sammelt_V Steine_N aus_F fünf_Z Ländern_N.
    Überall_D liegen_V bunte_A Blätter_N auf_F dem_R Boden_N.
    Du_P findest_V die_R Lösung_N sofort_D.
    Wir_P treffen_V uns_P um_F acht_Z Uhr_N vor_F dem_R Kino_N.
    Manchmal_D hilft_V mir_P meine_P Tante_N bei_F den_R Aufgaben_N.
    Dieser_P Vogel_N kommt_V aus_F einem_R fernen_A Land_N.
    Nachts_D jagen_V die_R Fledermäuse_N über_F dem_R See_N.
    Er_P hat_V sein_P Taschengeld_N für_F ein_R Geschenk_N gespart_V.
    Drei_Z Affen_N sitzen_V neben_F der_R Palme_N.
    Jemand_P hat_V euch_P eine_R Nachricht_N geschickt_V.
    Draußen_D bellt_V der_R Hund_N unserer_P Nachbarin_N.
    Hier_D tragen_V wir_P immer_D einen_R Helm_N.
    Die_R Forscherin_N lebte_V sechs_Z Monate_N in_F der_R Wüste_N.
    Bald_D beginnt_V das_R Konzert_N unserer_P Klasse_N.
    Ich_P habe_V ihn_P nirgends_D gesehen_V.
    Wir_P wandern_V ohne_F Pause_N durch_F das_R Tal_N.
    Vorn_D sitzt_V der_R Pilot_N mit_F seiner_P Mütze_N.
    Die_R Spinne_N hat_V acht_Z Beine_N.
    Mein_P Zahn_N wackelt_V seit_F zwei_Z Tagen_N.
    Abends_D erzählt_V uns_P Oma_N Geschichten_N aus_F ihrer_P Kindheit_N.
    Sie_P lehnt_V ihr_P Fahrrad_N an_F die_R Mauer_N.
    Dein_P Rucksack_N liegt_V unten_D neben_F der_R Tür_N.
    Der_R Kapitän_N steuert_V sein_P Schiff_N durch_F den_R Sturm_N.
    Leider_D verpassten_V wir_P den_R Bus_N um_F zwei_Z Minuten_N.
    Zwölf_Z Kinder_N tanzen_V auf_F der_R Bühne_N.
    Dieses_P Buch_N handelt_V von_F einem_R klugen_A Drachen_N.
    Wem_P gehört_V diese_P Jacke_N?
    Wer_P hat_V mein_P Lineal_N genommen_V?
    Das_R Eichhörnchen_N versteckt_V Nüsse_N unter_F einem_R Busch_N.
    Vielleicht_D bringt_V er_P dir_P ein_R Geschenk_N.
    Hundert_Z Läufer_N warten_V auf_F den_R Start_N.
    Meine_P Schwester_N liest_V gern_D Bücher_N über_F Haie_N.
    Sie_P haben_V ihren_P Hund_N im_F Park_N gefunden_V.
    Gestern_D hat_V es_P überall_D geregnet_V.
    Ihr_P könnt_V eure_P Taschen_N hier_D abstellen_V.
    Nach_F dem_R Training_N trinke_V ich_P Wasser_N.
    Vor_F vier_Z Jahren_N wohnten_V wir_P dort_D.
    Man_P hört_V drinnen_D den_R Regen_N.
    Der_R Sänger_N winkt_V seinen_P Fans_N von_F der_R Bühne_N.
    Für_F diesen_P Kuchen_N brauchst_V du_P sieben_Z Eier_N.
    Wegen_F des_R Nebels_N bleibt_V das_R Flugzeug_N am_F Boden_N.
    Trotz_F der_R Kälte_N badeten_V sie_P im_F See_N.
    Sie_P schenkt_V ihm_P eine_R Karte_N.
    Wir_P haben_V den_R Schatz_N nie_D gefunden_V.
    Zwanzig_Z Enten_N schwimmen_V über_F den_R Teich_N.
    Ein_R Reh_N steht_V zwischen_F den_R Bäumen_N.
    Jetzt_D kennst_V du_P unser_P Geheimnis_N.
    Morgens_D joggt_V mein_P Vater_N durch_F den_R Wald_N.
    Er_P erklärt_V es_P ihr_P mit_F einer_R Zeichnung_N.
    Die_R Katze_N springt_V von_F dem_R Schrank_N auf_F das_R Sofa_N.
    Unser_P Zelt_N steht_V neben_F einem_R Bach_N.
    Damals_D gab_V es_P hier_D einen_R tiefen_A Burggraben_N.
    Elf_Z Spieler_N stehen_V auf_F dem_R Feld_N.
    Du_P hast_V mich_P erschreckt_V.
    Zuerst_D schälst_V du_P vier_Z Kartoffeln_N.
    Mir_P gefällt_V deine_P Idee_N.
    Im_F Dorf_N leben_V neunzig_Z Menschen_N.
    Hinter_F dem_R Vorhang_N versteckt_V sich_P jemand_P.
    Bei_F Vollmond_N heulen_V die_R Wölfe_N.
    Nachmittags_D besuchen_V wir_P unseren_P Großvater_N.
    Das_R Museum_N öffnet_V montags_D um_F neun_Z Uhr_N.
    Sie_P kauft_V dort_D Äpfel_N für_F ihre_P Großmutter_N.
    Die_R Maus_N lief_V über_F meinen_P Fuß_N.
    Der_R Adler_N fliegt_V gegen_F den_R Wind_N.
    Fünfzig_Z Ballons_N schweben_V über_F der_R Stadt_N.
    Irgendwo_D klingelt_V ein_R Handy_N.
    Nichts_P stört_V den_R Bären_N in_F seiner_P Höhle_N.
    Trotzdem_D lächelt_V sie_P.
    Das_R Zebra_N trinkt_V an_F einem_R Wasserloch_N.
    Morgen_D backen_V wir_P drei_Z Torten_N für_F das_R Fest_N.
    Die_R Schatzkarte_N lag_V dreißig_Z Jahre_N in_F dieser_P Truhe_N.
    Hinten_D wartet_V mein_P Freund_N mit_F sechs_Z Luftballons_N.
    Ich_P will_V dir_P morgen_D den_R Hafen_N zeigen_V.
    Übermorgen_D reist_V sie_P mit_F ihren_P Eltern_N nach_F Rom_N.
    Zwischen_F den_R Felsen_N leben_V siebzehn_Z Pinguine_N.
    Unten_D rauscht_V das_R Meer_N.
    Der_R Bus_N hält_V hier_D sonntags_D um_F elf_Z Uhr_N.
    Außerhalb_F der_R Stadt_N sieht_V man_P nachts_D die_R Milchstraße_N.
  `);

  /** Stufe 6–8: Satzgefüge und Satzreihen mit Konjunktion (K) und Subjunktion (S) */
  const S3 = lines(`
    Der_R Hund_N bellt_V und_K die_R Katze_N faucht_V.
    Ich_P rufe_V dich_P, aber_K du_P antwortest_V nie_D.
    Wir_P bleiben_V im_F Zelt_N, denn_K draußen_D regnet_V es_P.
    Der_R Wal_N ist_V kein_? Fisch_N, sondern_K ein_R Säugetier_N.
    Nimmst_V du_P den_R Bus_N oder_K fährst_V du_P mit_F dem_R Rad_N?
    Tom_N sucht_V seinen_P Schuh_N, doch_K der_R Hund_N hat_V ihn_P versteckt_V.
    Ich_P mag_V Erdbeeren_N und_K Kirschen_N.
    Die_R Sonne_N scheint_V, aber_K der_R Wind_N ist_V eisig_A.
    Wir_P sparen_V Geld_N, denn_K wir_P wollen_V nach_F Island_N reisen_V.
    Möchtest_V du_P Tee_N oder_K Kakao_N?
    Der_R Drache_N ist_V riesig_A, aber_K er_P hat_V Angst_N vor_F Mäusen_N.
    Der_R Dieb_N floh_V nicht_? durch_F die_R Tür_N, sondern_K durch_F das_R Fenster_N.
    Mia_N spielt_V Geige_N und_K ihr_P Bruder_N trommelt_V auf_F Töpfen_N.
    Der_R Schatz_N liegt_V im_F Moor_N, doch_K niemand_P kennt_V die_R Stelle_N.
    Das_R Eis_N schmilzt_V, denn_K die_R Sonne_N brennt_V.
    Ihr_P könnt_V schwimmen_V oder_K ihr_P spielt_V Volleyball_N.
    Der_R Koala_N frisst_V Blätter_N und_K schläft_V zwanzig_Z Stunden_N.
    Das_R Schiff_N sank_V, aber_K die_R Matrosen_N erreichten_V die_R Insel_N.
    Wir_P reisen_V nicht_? im_F Sommer_N, sondern_K im_F Herbst_N.
    Opa_N sucht_V seine_P Brille_N, doch_K sie_P sitzt_V auf_F seiner_P Nase_N.
    Die_R Tür_N ist_V offen_A, denn_K jemand_P hat_V den_R Riegel_N zerbrochen_V.
    Ich_P brauche_V einen_R Hammer_N und_K vier_Z Nägel_N.
    Kommt_V der_R Brief_N heute_D oder_K morgen_D?
    Der_R Papagei_N kann_V sprechen_V, aber_K er_P flucht_V immer_D.
    Wir_P bleiben_V zu_F Hause_N, weil_S es_P regnet_V.
    Obwohl_S der_R Fuchs_N schläft_V, hört_V er_P jedes_P Geräusch_N.
    Ich_P glaube_V, dass_S der_R Zug_N Verspätung_N hat_V.
    Wenn_S der_R Mond_N scheint_V, heulen_V die_R Wölfe_N.
    Bevor_S du_P springst_V, prüfst_V du_P das_R Seil_N.
    Nachdem_S der_R Regen_N aufgehört_V hat_V, erscheint_V ein_R Regenbogen_N.
    Mia_N fragt_V, ob_S die_R Höhle_N gefährlich_A ist_V.
    Falls_S du_P Hilfe_N brauchst_V, rufst_V du_P mich_P.
    Sobald_S das_R Licht_N erlischt_V, beginnt_V der_R Film_N.
    Er_P trägt_V einen_R Helm_N, damit_S ihm_P nichts_P passiert_V.
    Als_S der_R Vulkan_N ausbrach_V, flohen_V die_R Menschen_N.
    Der_R Bär_N sucht_V eine_R Höhle_N, weil_S der_R Winter_N kommt_V.
    Die_R Ente_N taucht_V, obwohl_S das_R Wasser_N kalt_A ist_V.
    Während_S wir_P schlafen_V, arbeitet_V der_R Bäcker_N.
    Warte_V hier_D, bis_S der_R Zug_N hält_V.
    Seit_S Tom_N eine_R Brille_N trägt_V, liest_V er_P gern_D.
    Weil_S der_R Akku_N leer_A ist_V, bleibt_V der_R Roboter_N stumm_A.
    Wir_P wissen_V, dass_S Wale_N Luft_N atmen_V.
    Nachdem_S sie_P den_R Berg_N erreicht_V hatte_V, trank_V sie_P Tee_N.
    Ich_P weiß_V, dass_S du_P ein_R Geheimnis_N hast_V.
    Die_R Forscherin_N prüft_V, ob_S der_R Stern_N Planeten_N hat_V.
    Wenn_S du_P den_R Schlüssel_N findest_V, öffnen_V wir_P die_R Truhe_N.
    Bevor_S die_R Gäste_N kommen_V, putzt_V Papa_N das_R Bad_N.
    Der_R Löwe_N brüllt_V, sobald_S er_P Hunger_N hat_V.
    Obwohl_S sie_P Angst_N hat_V, klettert_V Lea_N auf_F den_R Turm_N.
    Falls_S es_P morgen_D schneit_V, bauen_V wir_P einen_R Iglu_N.
    Wir_P flüstern_V, damit_S uns_P niemand_P hört_V.
    Als_S ich_P die_R Kiste_N öffnete_V, erschrak_V ich_P.
    Ich_P bleibe_V im_F Bett_N, weil_S ich_P Fieber_N habe_V, und_K meine_P Mutter_N kocht_V Tee_N.
    Der_R Hund_N wartet_V, bis_S die_R Tür_N aufgeht_V, aber_K niemand_P kommt_V.
    Wenn_S es_P schneit_V, bauen_V wir_P einen_R Schneemann_N oder_K wir_P rodeln_V.
    Ich_P weiß_V, dass_S der_R Weg_N weit_A ist_V, aber_K ich_P habe_V Zeit_N.
    Obwohl_S die_R Suppe_N heiß_A ist_V, probieren_V Ben_N und_K Lea_N sie_P.
    Er_P lacht_V und_K winkt_V, als_S der_R Zug_N abfährt_V.
    Wir_P suchen_V Holz_N und_K Laub_N, damit_S wir_P Feuer_N machen_V können_V.
    Die_R Reise_N ist_V gefährlich_A, aber_K wir_P fahren_V, weil_S wir_P den_R Schatz_N brauchen_V.
    Sobald_S die_R Glocke_N läutet_V, rennen_V Jana_N und_K Tim_N in_F den_R Hof_N.
    Das_R Kind_N fragt_V, ob_S Drachen_N Feuer_N spucken_V, und_K Oma_N nickt_V.
    Bevor_S der_R Kapitän_N startet_V, prüft_V er_P Segel_N und_K Anker_N.
    Niemand_P weiß_V, ob_S der_R Riese_N schläft_V oder_K auf_F uns_P wartet_V.
    Der_R Detektiv_N lächelt_V, denn_K er_P weiß_V, dass_S der_R Koch_N lügt_V.
  `);
  const TAG = /^([^_\s]+)_([NVARPFDZKS?])([.,!?]*)$/;
  const parse = (s, set) => ({ id: s, set, tok: s.split(' ').map((x) => { const m = TAG.exec(x); if (!m) throw new Error('d5-wort: „' + x + '“ in ' + s); return { w: m[1], c: m[2], p: m[3] }; }) });
  D.saetze = [].concat(S1.map((s) => parse(s, 1)), S2.map((s) => parse(s, 2)), S3.map((s) => parse(s, 3)));

  /* ======================= Wörter für die Körbe (ohne Satz eindeutig) =======================
     Zu den Funktionswörtern stehen nur solche, die ohne Satz eine einzige übliche Wortart haben (während, seit, bis, damit, da, als, wie, um,
     doch, der/die/das … fehlen deshalb hier und kommen nur im Satz vor). */
  D.koerbe = {
    N: words('Leiter Wolke Pinsel Drache Teppich Insel Trompete Werkstatt Gewitter Schublade Kompass Fernrohr Muschel Bibliothek Wanderung Schatten Zirkus Laterne Hafen Rezept Geheimnis Freundschaft Mut Geduld Traum Neugier Erfolg Zufall Freiheit Wahrheit'),
    V: words('klettern flüstern entdecken erfinden schleichen bezahlen gewinnen erschrecken sammeln tauchen träumen schreiben lief springt dachte schwimmst half zerbrach weinte versteht flog ruft wusste lacht gräbt schlief brachte rennst kochte vergisst'),
    A: words('mutig salzig neugierig gefährlich weich rostig eckig höflich winzig geduldig hungrig freundlich steil fröhlich bitter schüchtern ehrlich vorsichtig dunkel lustig sauber traurig flüssig gemütlich stolz scheu glatt berühmt durstig pünktlich'),
    P: words('ich du er wir mich dich mir dir ihm ihn ihnen uns euch mein dein unser euer dieser jener jemand niemand man wer wem wen sich nichts'),
    F: words('in für von bei neben zwischen hinter wegen trotz unter ohne gegen mit auf durch innerhalb außerhalb oberhalb'),
    D: words('heute gestern morgen übermorgen vorgestern jetzt bald oft immer nie niemals manchmal hier dort oben unten draußen drinnen überall nirgends gern leider vielleicht abends nachts damals dorthin rückwärts bergauf irgendwo deshalb sofort hinten kopfüber'),
    Z: words('zwei drei vier fünf sechs neun elf zwölf dreizehn siebzehn zwanzig dreißig vierzig fünfzig neunzig hundert'),
    K: words('und oder aber sondern denn'),
    S: words('weil obwohl dass wenn falls nachdem bevor sobald sofern ob obgleich indem sodass'),
  };
  /** Präpositionen, die neben dem Korb „Adverb“ bzw. „Subjunktion“ eindeutig bleiben (außerhalb, innerhalb, oberhalb sind auch Adverbien: „außerhalb wohnen“) */
  D.engF = words('in für von bei neben zwischen hinter wegen trotz');
  /** GROSSBUCHSTABEN: Die Großschreibung verrät das Nomen nicht. Verben nur in der Personalform (LAUFEN könnte „das Laufen“ sein), Adjektive in der Grundform. */
  D.gross = {
    N: words('FREUDE MUT WUT GEDULD GLÜCK HUNGER DURST TRAUM FREUNDSCHAFT WAHRHEIT KÄLTE HÖHE LÄNGE NEUGIER FANTASIE ZUFALL ERFOLG GEHEIMNIS ERLAUBNIS FREIHEIT IDEE SPRUNG FLUG WURF FUND HILFE ANTWORT MEINUNG GEFAHR ABENTEUER ZEIT PECH LANGEWEILE EHRGEIZ VERNUNFT'),
    V: words('LIEF SPRINGT FRAGTE LACHST GING FLOG SCHREIBT DACHTE KANNST WOLLTE HALF VERGISST SAGTE GLAUBST HOFFTE KLETTERT RIEF LIEST SCHWIMMT FIEL DARF SCHLIEF WUSSTE BLEIBT GIBT NIMMT TRÄUMTE VERLOR GEWANN BRINGT ZIEHT FÄLLT HÖRTE SUCHST ERSCHRAK'),
    A: words('MUTIG FRÖHLICH GLÜCKLICH HUNGRIG DURSTIG EHRLICH KALT WARM LANG STARK NEUGIERIG FANTASTISCH GEHEIM ERFOLGREICH FREI HILFSBEREIT VORSICHTIG GEFÄHRLICH KRÄFTIG GEDULDIG LEISE SCHNELL FREUNDLICH TRAURIG ZUFÄLLIG LANGWEILIG VERNÜNFTIG RUHIG SCHÜCHTERN JUNG FAUL BUNT EHRGEIZIG WÜTEND'),
  };

  /* ======================= gleiches Wort, andere Wortart (das Wort steht in GROSSBUCHSTABEN) ======================= */
  D.doppelt = [
    ['laut', ['A', 'Die Musik ist LAUT.'], ['N', 'Aus der Höhle kam ein seltsamer LAUT.'], ['F', 'LAUT Fahrplan fährt der Zug um neun Uhr.']],
    ['während', ['F', 'WÄHREND des Sturms saßen wir im Keller.'], ['S', 'WÄHREND der Sturm tobte, spielten wir Karten.']],
    ['seit', ['F', 'SEIT dem Sommer spielt Ole Schach.'], ['S', 'SEIT Ole Schach spielt, denkt er länger nach.']],
    ['bis', ['F', 'Die Ausstellung läuft BIS Sonntag.'], ['S', 'Wir warten, BIS der Regen aufhört.']],
    ['arm', ['A', 'Der Müller war ARM, aber zufrieden.'], ['N', 'Nach dem Sturz schmerzte ihr linker ARM.']],
    ['essen', ['V', 'Heute ESSEN wir im Garten.'], ['N', 'Das ESSEN duftet nach Knoblauch.']],
    ['weg', ['N', 'Der WEG führt durch das Moor.'], ['D', 'Mein Schlüssel ist WEG.']],
    ['morgen', ['D', 'MORGEN fahren wir ans Meer.'], ['N', 'An jenem MORGEN lag Schnee auf den Dächern.']],
    ['reise', ['N', 'Die REISE dauerte drei Tage.'], ['V', 'Ich REISE gern mit dem Zug.']],
    ['liebe', ['V', 'Ich LIEBE Pfannkuchen mit Apfelmus.'], ['N', 'Aus LIEBE zu seinem Hund blieb er zu Hause.'], ['A', 'Meine LIEBE Tante schickt mir ein Paket.']],
    ['dank', ['N', 'Zum DANK bekam er einen goldenen Ring.'], ['F', 'DANK der Karte fanden wir den Schatz.']],
    ['trotz', ['F', 'TROTZ des Regens gingen sie schwimmen.'], ['N', 'Aus TROTZ sagte er kein einziges Wort.']],
    ['band', ['N', 'Das rote BAND gehört um das Geschenk.'], ['V', 'Sie BAND das Boot an einen Pfahl.']],
    ['fest', ['N', 'Das FEST beginnt um sechs Uhr.'], ['A', 'Der Knoten ist FEST.']],
    ['spitze', ['N', 'Auf der SPITZE des Turms sitzt ein Storch.'], ['A', 'Der Igel hat eine SPITZE Schnauze.']],
    ['fliegen', ['V', 'Im Herbst FLIEGEN die Kraniche nach Süden.'], ['N', 'Zwei FLIEGEN sitzen auf dem Kuchen.']],
    ['spinnen', ['N', 'Alle SPINNEN haben acht Beine.'], ['V', 'Früher mussten Kinder Wolle SPINNEN.']],
    ['wagen', ['N', 'Der WAGEN des Königs war vergoldet.'], ['V', 'Die beiden WAGEN den Sprung ins kalte Wasser.']],
    ['schnitt', ['N', 'Der SCHNITT am Daumen war tief.'], ['V', 'Er SCHNITT das Brot in Scheiben.']],
    ['klang', ['N', 'Der KLANG der Glocke weckte alle.'], ['V', 'Ihre Stimme KLANG heiser.']],
    ['griff', ['N', 'Der GRIFF der Truhe ist abgebrochen.'], ['V', 'Sie GRIFF nach dem Seil.']],
    ['pfiff', ['N', 'Ein PFIFF beendete das Spiel.'], ['V', 'Der Wind PFIFF durch die Ritzen.']],
    ['ritt', ['N', 'Der RITT durch die Wüste dauerte zwei Tage.'], ['V', 'Die Prinzessin RITT auf einem Esel.']],
    ['stand', ['V', 'Am Tor STAND ein Wächter.'], ['N', 'An unserem STAND gibt es Waffeln.']],
    ['schloss', ['N', 'Das SCHLOSS hat vierzig Zimmer.'], ['V', 'Der Wächter SCHLOSS das Tor.']],
    ['bitte', ['N', 'Ich habe eine BITTE an dich.'], ['V', 'Ich BITTE dich um Hilfe.']],
    ['lüge', ['N', 'Diese LÜGE glaubt dir niemand.'], ['V', 'Ich LÜGE nie.']],
    ['frage', ['N', 'Deine FRAGE ist klug.'], ['V', 'Ich FRAGE den Busfahrer nach dem Weg.']],
    ['suche', ['N', 'Die SUCHE nach dem Hund dauerte zwei Stunden.'], ['V', 'Ich SUCHE meinen zweiten Handschuh.']],
    ['decke', ['N', 'Unter der DECKE ist es warm.'], ['V', 'Ich DECKE heute den Tisch.']],
    ['ehe', ['S', 'EHE der Winter kommt, sammelt das Eichhörnchen Nüsse.'], ['N', 'Die EHE der beiden dauerte fünfzig Jahre.']],
    ['da', ['S', 'DA der Bus zu spät kam, gingen wir zu Fuß.'], ['D', 'DA oben sitzt eine Eule.']],
    ['damit', ['S', 'Sprich lauter, DAMIT dich alle hören.'], ['D', 'Hier ist der Schlüssel. DAMIT öffnest du die Truhe.']],
    ['sieben', ['Z', 'Auf dem Ast sitzen SIEBEN Raben.'], ['V', 'Zuerst SIEBEN wir das Mehl.']],
    ['sein', ['P', 'SEIN Hund heißt Bodo.'], ['V', 'Ich möchte Pilotin SEIN.']],
    ['weiß', ['V', 'Ich WEISS die Antwort.'], ['A', 'Der Schnee ist WEISS.']],
    ['dichter', ['N', 'Der DICHTER schrieb zwei Gedichte.'], ['A', 'Über dem Moor lag DICHTER Nebel.']],
    ['wärme', ['N', 'Die WÄRME des Ofens tut gut.'], ['V', 'Ich WÄRME die Milch für den Kakao.']],
    ['stelle', ['N', 'An dieser STELLE liegt der Schatz.'], ['V', 'Ich STELLE die Vase auf den Tisch.']],
    ['ruhe', ['N', 'Im Wald herrscht völlige RUHE.'], ['V', 'Nach dem Lauf RUHE ich mich aus.']],
    ['regen', ['N', 'Der REGEN trommelt auf das Dach.'], ['V', 'Im Frühling REGEN sich die ersten Käfer.']],
  ];

  /* ======================= Bindewörter ======================= */
  /** Grund-Sätze: Hauptsatz | Subjekt | Personalform | Rest → „denn“ + Subjekt Verb Rest, „weil“ + Subjekt Rest Verb */
  D.grund = lines(`
    Ich bleibe im Bett | ich | habe | Fieber
    Das Spiel fällt aus | der Rasen | steht | unter Wasser
    Mia räumt ihr Zimmer auf | ihre Cousine | kommt | zu Besuch
    Der Bär frisst sich satt | der Winter | steht | vor der Tür
    Wir flüstern | das Baby | schläft | endlich
    Der Ritter kehrt um | die Zugbrücke | ist | kaputt
    Tim trägt dicke Handschuhe | es | ist | draußen eisig
    Die Katze faucht | ein fremder Hund | sitzt | vor der Tür
    Ich nehme den Schirm mit | es | wird | später regnen
    Leon humpelt | er | hat | sich den Fuß verstaucht
    Das Schiff bleibt im Hafen | ein Sturm | tobt | auf dem Meer
    Oma sucht überall | sie | hat | ihre Brille verlegt
    Die Straße ist gesperrt | ein Baum | liegt | quer auf der Fahrbahn
    Wir müssen leise sein | die Fledermäuse | halten | Winterschlaf
    Der Detektiv stellt keine Fragen mehr | er | kennt | die Lösung schon
    Heute ist das Museum voll | der Eintritt | kostet | nichts
    Jana rennt los | der Bus | steht | schon an der Haltestelle
    Die Suppe schmeckt seltsam | der Koch | hat | Zucker statt Salz genommen
    Paul übt jeden Tag | er | möchte | im Schulorchester spielen
    Die Schafe drängen sich zusammen | ein Gewitter | kommt | immer näher
    Wir brauchen eine Taschenlampe | es | ist | in der Höhle stockdunkel
    Emma spart ihr Taschengeld | sie | wünscht | sich ein Teleskop
    Eulen jagen in der Nacht | sie | sehen | im Dunkeln sehr gut
    Der Zug hat Verspätung | eine Kuh | steht | auf den Gleisen
    Unser Hund bellt | jemand | klopft | an die Tür
    Ich gieße die Blumen | die Erde | ist | völlig trocken
    Der Kuchen ist verbrannt | wir | haben | die Zeit vergessen
    Nele kennt fast jeden Stein | sie | sammelt | seit Jahren Mineralien
    Kamele halten lange durch | sie | speichern | Fett in ihren Höckern
    Die Kinder holen ihre Schlitten | der erste Schnee | fällt | vom Himmel
    Ich schreibe alles auf | mein Gedächtnis | ist | löchrig wie ein Sieb
    Der König läuft ohne Krone herum | jemand | hat | sie versteckt
    Die Wanderer machen Pause | der Aufstieg | war | sehr anstrengend
    Niemand geht in den Keller | es | spukt | dort angeblich
    Der Wal taucht auf | er | muss | Luft holen
    Ben lacht laut | er | hat | den Witz endlich verstanden
  `).map((x) => { const p = x.split('|').map((y) => y.trim()); return { id: p[0], hs: p[0], s: p[1], v: p[2], r: p[3] }; });

  /** Subjunktionen: Hauptsatz | Subjunktion | Subjekt | Personalform | Rest | unpassende Subjunktionen */
  D.unter = lines(`
    Lina friert nicht | obwohl | das Wasser | ist | eiskalt | weil, damit, ob
    Ben kommt zu spät | obwohl | er | ist | früh aufgestanden | damit, ob, dass
    Der Film langweilt uns | obwohl | er | hat | viele Preise gewonnen | weil, damit, ob
    Opa findet seine Brille nicht | obwohl | sie | sitzt | auf seiner Nase | damit, ob, dass
    Die Hummel kann fliegen | obwohl | sie | hat | nur kleine Flügel | weil, damit, ob
    Unser Team hat verloren | obwohl | es | hat | hart trainiert | weil, damit, ob
    Niemand kauft das Haus | obwohl | es | kostet | nur wenig Geld | dass, damit, ob
    Der Hund bettelt | obwohl | er | hat | gerade zwei Näpfe geleert | damit, ob, dass
    Tim hat keinen Durst | obwohl | die Suppe | war | versalzen | weil, damit, ob
    Wir stellen ein Schild auf | damit | niemand | fällt | in das Loch | ob, nachdem, als
    Der Vogel polstert sein Nest | damit | die Eier | bleiben | warm | ob, nachdem, als
    Papa schreibt den Termin auf | damit | er | vergisst | ihn nicht | ob, nachdem, als
    Die Feuerwehr sperrt die Straße | damit | niemand | kommt | in Gefahr | ob, nachdem, als
    Ich stelle den Wecker | damit | ich | verschlafe | nicht | ob, nachdem, als
    Der Pirat zeichnet eine Karte | damit | er | findet | später zum Schatz | ob, nachdem, als
    Sprich langsamer | damit | alle | können | dich verstehen | ob, nachdem, als
    Ich glaube | dass | der Zug | kommt | gleich | weil, damit, ob
    Der Kapitän verspricht uns | dass | wir | sehen | morgen Land | weil, ob, obwohl
    Alle hoffen | dass | das Wetter | bleibt | schön | weil, damit, ob
    Der Zeuge behauptet | dass | der Dieb | trug | einen roten Hut | weil, damit, ob
    Es stimmt wirklich | dass | Kraken | haben | drei Herzen | damit, ob, nachdem
    Lara merkt | dass | jemand | beobachtet | sie | weil, damit, bevor
    Wir befürchten | dass | die Vorräte | reichen | nicht | weil, damit, ob
    Jeder weiß | dass | Pinguine | können | nicht fliegen | weil, damit, nachdem
    Die Kundin fragt | ob | der Laden | hat | noch offen | damit, nachdem, dass
    Ich weiß nicht | ob | der Schlüssel | passt | in dieses Schloss | damit, nachdem, als
    Der Pilot erkundigt sich | ob | das Wetter | ist | gut genug | damit, nachdem, dass
    Niemand kann sagen | ob | der Riese | lebt | noch | damit, nachdem, als
    Wir überlegen | ob | wir | nehmen | den Zug | damit, nachdem, als
    Oma möchte wissen | ob | wir | haben | Hunger | damit, nachdem, als
    Wir gingen nach Hause | nachdem | der Film | hatte | geendet | falls, damit, ob
    Der Fuchs schlich weiter | nachdem | der Jäger | hatte | den Wald verlassen | falls, damit, ob
    Sie biss in das Brot | nachdem | sie | hatte | es dick bestrichen | falls, damit, ob
    Die Ritter feierten ein Fest | nachdem | sie | hatten | den Drachen besiegt | falls, damit, ob
    Der Bär verließ seine Höhle | nachdem | er | war | aufgewacht | falls, damit, ob
    Wasch dir die Hände | bevor | wir | essen | zu Abend | ob, dass, als
    Ich lese den Text zweimal | bevor | ich | beantworte | die Fragen | ob, dass, als
    Der Taucher prüft seine Flasche | bevor | er | springt | ins Wasser | ob, dass, als
    Schau nach links und rechts | bevor | du | überquerst | die Straße | ob, dass, als
    Der Koch wetzt sein Messer | bevor | er | schneidet | das Gemüse | ob, dass, als
    Ruf mich sofort an | falls | du | brauchst | Hilfe | ob, dass, obwohl
    Ich habe ein Pflaster dabei | falls | jemand | stürzt | beim Spielen | ob, dass, obwohl
    Nimm eine Jacke mit | falls | es | wird | später kalt | ob, dass, obwohl
    Die Vampire fliehen | sobald | die Sonne | scheint | in den Saal | ob, dass, damit
    Der Zug fährt weiter | sobald | die Kuh | hat | die Gleise verlassen | ob, dass, damit
    Ich war sechs Jahre alt | als | ich | lernte | schwimmen | wenn, ob, dass
    Alle erschraken | als | der Blitz | schlug | in den Baum | ob, falls, damit
    Es war schon dunkel | als | wir | erreichten | die Hütte | ob, dass, damit
  `).map((x) => { const p = x.split('|').map((y) => y.trim()); return { id: p[0], hs: p[0], w: p[1], s: p[2], v: p[3], r: p[4], no: p[5].split(',').map((y) => y.trim()) }; });

  /** Konjunktionen: vorn | Konjunktion | hinten (mit Schlusszeichen) | unpassend */
  D.neben = lines(`
    Der Berg ist steil | aber | wir schaffen den Aufstieg. | denn, oder, sondern
    Der Schlüssel passt ins Schloss | aber | er lässt sich nicht drehen. | denn, oder, sondern
    Das Kleid ist schön | aber | es kostet zu viel. | denn, oder, sondern
    Der Esel ist kräftig | aber | er ist furchtbar stur. | denn, oder, sondern
    Anna möchte schlafen | aber | die Mücken lassen sie nicht. | denn, oder, sondern
    Der Zauberer kennt tausend Sprüche | aber | gegen Schnupfen hilft keiner. | denn, oder, sondern
    Die Karte ist sehr alt | aber | man kann sie noch lesen. | denn, oder, sondern
    Gestern schlief der Hamster im Käfig | aber | heute ist sein Nest leer. | denn, oder, sondern
    Die Uhr ist schön | aber | sie geht falsch. | denn, oder, sondern
    Kommst du mit | oder | bleibst du lieber hier? | denn, sondern, aber
    Soll ich dir helfen | oder | möchtest du es allein versuchen? | denn, sondern, aber
    War das ein Wolf | oder | hat nur der Nachbarshund geheult? | denn, sondern, aber
    Nehmen wir die Treppe | oder | fahren wir mit dem Aufzug? | denn, sondern, aber
    Möchtest du einen Apfel | oder | isst du lieber eine Birne? | denn, sondern, aber
    Ist die Spinne echt | oder | besteht sie aus Gummi? | denn, sondern, aber
    Hat der Hund gebellt | oder | war das der Donner? | denn, sondern, aber
    Die Fledermaus ist kein Vogel | sondern | ein Säugetier. | denn, weil, dass
    Ins Rezept gehört nicht Salz | sondern | Zucker. | denn, weil, dass
    Wir treffen uns nicht am Montag | sondern | am Dienstag. | denn, weil, dass
    Ich meinte nicht dich | sondern | deinen Bruder. | denn, weil, dass
    Dieser Zug fährt nicht nach Ulm | sondern | nach Augsburg. | denn, weil, dass
    Der Täter war nicht der Gärtner | sondern | der Koch. | denn, weil, dass
    Das ist kein Hund | sondern | ein junger Wolf. | denn, weil, dass
    Der Dieb kam nicht durch die Tür | sondern | durch den Kamin. | denn, weil, dass
    Ich decke den Tisch | und | du kochst die Nudeln. | sondern, ob, dass
    Der Regen prasselt aufs Dach | und | der Wind heult im Kamin. | sondern, ob, dass
    Mia malt die Wolken | und | Tim malt die Sterne. | sondern, ob, dass
    Im Zoo sahen wir Affen | und | Pinguine. | sondern, weil, dass
    Der Koch schält Kartoffeln | und | Karotten. | sondern, weil, dass
    Zuerst klingelte das Telefon | und | dann bellte der Hund. | sondern, ob, dass
  `).map((x) => { const p = x.split('|').map((y) => y.trim()); return { id: p[0], vorn: p[0], w: p[1], hinten: p[2], no: p[3].split(',').map((y) => y.trim()) }; });
  /** vor „und“ und „oder“ steht hier kein Komma (im Deutschen freigestellt), vor allen anderen immer */
  D.komma = (w) => (w === 'und' || w === 'oder' ? '' : ',');

  /** Präposition, Konjunktion oder Subjunktion? Das Wort steht in GROSSBUCHSTABEN. */
  D.dreierlei = lines(`
    F WÄHREND des Gewitters saßen wir im Auto.
    F WÄHREND der Pause spielen alle Fangen.
    F WÄHREND der Fahrt schlief Opa ein.
    S WÄHREND es blitzte, saßen wir im Auto.
    S WÄHREND ich lese, schnarcht der Hund.
    S WÄHREND Papa kocht, decke ich den Tisch.
    F SEIT Ostern fehlt unsere Katze.
    F SEIT dem Umzug habe ich ein eigenes Zimmer.
    F SEIT einer Woche übt sie den Handstand.
    S SEIT wir umgezogen sind, habe ich ein eigenes Zimmer.
    S SEIT sie täglich übt, gelingt ihr der Handstand.
    S SEIT es schneit, fährt kein Bus mehr.
    F BIS Freitag muss das Plakat fertig sein.
    F Der Zirkus bleibt BIS Sonntag in der Stadt.
    F BIS Mitternacht brannte im Turm noch Licht.
    S Rühre den Teig, BIS er glatt ist.
    S Die Henne brütet, BIS die Küken schlüpfen.
    S BIS der Arzt kam, hielt ich seine Hand.
    F WEGEN des Schnees fällt der Unterricht aus.
    F WEGEN der Wespen essen wir drinnen.
    S WEIL es schneit, fällt der Unterricht aus.
    S Wir essen drinnen, WEIL Wespen am Tisch sind.
    F TROTZ des Lärms schlief das Baby.
    F TROTZ seiner Angst betrat er die Höhle.
    S OBWOHL es laut war, schlief das Baby.
    S Er betrat die Höhle, OBWOHL er Angst hatte.
    F NACH dem Essen spülen wir das Geschirr.
    F NACH der Schule gehe ich zum Klettern.
    S NACHDEM wir gegessen haben, spülen wir das Geschirr.
    S Der Hund schlief, NACHDEM er getobt hatte.
    F VOR dem Spiel wärmt sich das Team auf.
    F VOR einer Reise packt Oma drei Koffer.
    S BEVOR das Spiel beginnt, wärmt sich das Team auf.
    S Oma packt drei Koffer, BEVOR sie verreist.
    F OHNE Karte finden wir den Weg nie.
    F Das Paket ist FÜR meine Cousine.
    F Der Ball flog GEGEN das Garagentor.
    F ZWISCHEN den Steinen wächst Moos.
    S Ich weiß, DASS du recht hast.
    S Er fragt, OB noch Kuchen da ist.
    S FALLS der Aufzug stecken bleibt, drückst du den roten Knopf.
    S SOBALD die Ampel grün ist, gehen wir.
    K Der Mond schien, ABER der Weg blieb dunkel.
    K Lina wollte gewinnen, ABER Ole war schneller.
    K Wir nehmen den Umweg, DENN die Brücke ist gesperrt.
    K Kommt ihr zu uns ODER treffen wir uns im Park?
    K Das Tier ist kein Hai, SONDERN ein Delfin.
    K Der Hahn kräht UND die Hühner gackern.
    K Ich wollte anrufen, DOCH mein Akku war leer.
    K Papa schmunzelt, DENN er kennt das Versteck.
    K Die Mumie ist echt, ABER ihr Schmuck ist gefälscht.
    K Soll ich kochen ODER bestellen wir Pizza?
    K Nicht Tim hat gepfiffen, SONDERN der Papagei.
    K Die Tür quietschte UND das Licht erlosch.
  `).map((x) => ({ id: x, c: x[0], text: x.slice(2) }));

  /** Kurze Geschichten: {Bindewort}; Wortarten der Bindewörter siehe D.bindeArt. Jedes Wort passt nur an seine Stelle. */
  D.geschichten = [
    '{Als} wir am See ankamen, war es schon dunkel. Wir bauten das Zelt auf, {aber} eine Stange fehlte. Papa holte einen Ast, {damit} das Dach nicht durchhing. Das Kratzen in der Nacht kam nicht von einem Bären, {sondern} von einem Igel.',
    '{Obwohl} es in Strömen regnete, begann das Spiel. Unser Torwart fehlte, {denn} er hatte Fieber. Also ging ich ins Tor {und} zog die Handschuhe an. Nach dem Sieg wusste ich, {dass} ich mutig bin.',
    '{Nachdem} der Dieb geflohen war, untersuchte die Detektivin das Zimmer. Sie fand keine Fingerabdrücke, {sondern} eine Feder. „Ich glaube, {dass} der Papagei die Kette hat“, sagte sie. Der Vogel krächzte, {denn} er fühlte sich ertappt.',
    'Mia fragte ihren Opa, {ob} er ihr das Schnitzen zeigt. Er freute sich, {weil} sonst niemand Zeit dafür hatte. {Bevor} sie anfingen, zogen beide Handschuhe an. Der erste Löffel wurde krumm, {aber} Mia war stolz.',
    '{Während} die anderen schliefen, stand Ben am Fenster. Auf der Wiese lag etwas Helles, {doch} er konnte es nicht erkennen. Er nahm die Taschenlampe {und} schlich hinaus. Es war kein Ufo, {sondern} ein Heißluftballon.',
    'Im Labor herrscht Ruhe, {denn} die Forscherin zählt Ameisen. Sie will herausfinden, {ob} die Tiere sich Wege merken. {Sobald} eine Ameise Zucker findet, läuft sie zum Nest zurück. Die anderen folgen ihr, {obwohl} sie den Zucker nicht sehen.',
    'Oma backt heute Brot {und} ich darf helfen. Der Teig muss ruhen, {damit} er schön aufgeht. {Falls} er zu klebrig ist, kommt etwas Mehl dazu. Am Ende duftet die Küche so gut, {dass} die Nachbarn klingeln.',
    '{Wenn} die Kraniche nach Süden ziehen, wird es Herbst. Sie fliegen in einer Keilform, {weil} das Kraft spart. Der vorderste Vogel hat es schwer, {doch} die Tiere wechseln sich ab. Niemand sagt ihnen, {dass} sie an der Reihe sind.',
    'Tim wollte den Kuchen verstecken, {aber} der Hund war schneller. {Als} Tim in die Küche kam, war der Teller leer. Er war wütend, {obwohl} er den Hund liebt. Seitdem stellt er Kuchen auf den Schrank {oder} isst ihn sofort.',
    'Der Leuchtturm blinkt die ganze Nacht, {damit} kein Schiff auf die Felsen fährt. Früher wohnte dort ein Wärter {und} passte auf das Feuer auf. {Seit} es Strom gibt, arbeitet der Turm allein. Der Wärter ist trotzdem traurig, {denn} er vermisst das Meer.',
    '{Bevor} die Ritter die Burg betraten, zählten sie ihre Männer. Einer fehlte, {doch} niemand hatte es bemerkt. „Ist er geflohen {oder} hat ihn der Drache geholt?“, fragte der Graf. Sie warteten, {bis} der Mann mit einem Korb voller Pilze zurückkam.',
    'Das Raumschiff landete nicht auf dem Mars, {sondern} auf einem Acker. Der Bauer staunte, {weil} zwei grüne Wesen ausstiegen. Sie fragten höflich, {ob} er ihnen den Weg erklären könne. {Obwohl} er große Angst hatte, zeigte er ihnen die Richtung.',
    '{Weil} der Strom ausgefallen war, zündete Oma Kerzen an. Wir spielten Karten {und} erzählten uns Gruselgeschichten. Plötzlich klopfte es am Fenster, {aber} draußen stand nur der Apfelbaum. Keiner wollte ins Bett, {bis} das Licht wieder brannte.',
    'Der Hamster war verschwunden, {obwohl} der Käfig verschlossen war. Lina suchte unter dem Bett {und} hinter dem Schrank. Sie hörte ein Rascheln, {doch} sie konnte nichts sehen. {Als} sie ihre Schultasche öffnete, saß er in der Brotdose.',
    '{Sobald} die Sonne untergeht, kommen die Fledermäuse aus der Höhle. Sie jagen im Dunkeln, {aber} sie stoßen nirgends an. Sie rufen sehr hoch {und} lauschen auf das Echo. So merken sie, {ob} eine Motte in der Nähe ist.',
    'Der Koch probierte die Suppe {und} verzog das Gesicht. Sie schmeckte nicht salzig, {sondern} süß. Der Lehrling gab zu, {dass} er den Zucker erwischt hatte. {Wenn} der Koch heute Suppe kocht, beschriftet er vorher alle Dosen.',
    '{Während} der Zug durch den Tunnel fuhr, ging das Licht aus. Niemand erschrak, {denn} der Schaffner hatte es angekündigt. Nur ein Dackel bellte, {weil} er die Dunkelheit nicht mochte. Am Ende des Tunnels lag er auf dem Schoß einer fremden Frau {und} schnarchte.',
    'Seit Wochen hat es nicht geregnet, {aber} der Brunnen ist noch voll. Das Wasser reicht für alle, {falls} niemand es verschwendet. Die Bürgermeisterin bittet darum, {dass} keiner den Rasen sprengt. {Bevor} sie nach Hause geht, gießt sie selbst nur drei Tomaten.',
    'Die Pinguine stehen im Winter eng zusammen, {damit} sie nicht frieren. Keiner bleibt lange am Rand, {denn} dort ist der Wind am stärksten. {Wenn} ein Tier warm geworden ist, rückt es nach außen. So wechseln sie sich ab {und} sparen Kraft.',
    'Der Detektiv klingelte, {doch} niemand öffnete. Er wusste nicht, {ob} der Nachbar verreist war. Im Blumenbeet sah er Spuren {und} folgte ihnen bis zum Schuppen. {Nachdem} er die Tür aufgestoßen hatte, sprang ihm eine Katze entgegen.',
    '{Als} das Theaterstück begann, vergaß Emil seinen Text. Er schwitzte, {aber} Nora flüsterte ihm das erste Wort zu. Danach sprach er so sicher, {dass} alle klatschten. Nach dem Auftritt bekam nicht er das größte Eis, {sondern} sie.',
    'Der Roboter soll Blumen gießen, {aber} er erkennt sie nicht. Er gießt Stühle, Schuhe {und} den Briefträger. Die Erfinderin lacht, {obwohl} ihre Socken nass sind. {Bevor} sie ihn morgen wieder einschaltet, baut sie ihm eine Kamera ein.',
    'Auf der Insel gab es keine Straßen, {sondern} nur schmale Pfade. Die Kinder zogen feste Schuhe an, {weil} der Boden steinig war. {Sobald} sie den Leuchtturm sahen, rannten sie los. Oben fragten sie den Wärter, {ob} man von hier das Festland erkennt.',
    'Papa hat ein Regal gebaut, {aber} es steht schief. Er behauptet, {dass} der Boden schuld ist. {Falls} es umkippt, hat er schon eine Ausrede. Wir stellen lieber keine Bücher hinein, {denn} die sind schwer.',
    '{Nachdem} die Astronautin gelandet war, durfte sie endlich wieder duschen. Im All geht das nicht, {weil} das Wasser dort nicht nach unten fließt. Sie genoss jeden Tropfen {und} sang dabei laut. Ihr Mann lachte, {denn} sie traf keinen einzigen Ton.',
    'Lukas übte Handstand, {bis} ihm schwindelig wurde. Er fiel oft um, {doch} er gab nicht auf. {Während} die anderen Fußball spielten, lehnte er die Beine an die Wand. Am Freitag stand er zum ersten Mal frei {und} strahlte.',
    'Das Museum zeigt keine echten Knochen, {sondern} einen Abguss aus Gips. Das echte Skelett liegt im Keller, {damit} ihm nichts passiert. {Wenn} eine Klasse besonders neugierig fragt, öffnet der Wächter den Keller. Er freut sich, {dass} jemand so viel wissen will.',
    'Ida hat ein Baumhaus {und} schläft dort im Sommer. Sie nimmt eine Taschenlampe mit, {falls} nachts etwas knackt. {Obwohl} sie sich manchmal fürchtet, klettert sie jeden Abend hinauf. Ihr Bruder traut sich nicht, {denn} er glaubt an Waldgeister.',
    'Der Wal tauchte auf {und} schnaufte laut. Die Leute im Boot hielten still, {damit} er nicht erschrak. {Als} er wieder verschwand, klatschten alle. Nur Jonas war enttäuscht, {weil} er die Kamera vergessen hatte.',
    'Im Dorf erzählt man, {dass} im alten Turm ein Geist wohnt. Drei Kinder wollten wissen, {ob} das stimmt. {Als} sie die Treppe hinaufstiegen, heulte es laut. Es war kein Geist, {sondern} der Wind im Kamin.',
  ].map((text) => ({ id: text.slice(0, 24), text }));
  D.bindeArt = { und: 'K', oder: 'K', aber: 'K', doch: 'K', denn: 'K', sondern: 'K', als: 'S', damit: 'S', obwohl: 'S', dass: 'S', nachdem: 'S', ob: 'S', weil: 'S', bevor: 'S', während: 'S', sobald: 'S', falls: 'S', wenn: 'S', seit: 'S', bis: 'S' };
})();
