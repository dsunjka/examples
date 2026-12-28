/* ==========================================================================
   Fehlerfahnder – Wortdaten (Deutsch 4, Bayern: LehrplanPLUS Jahrgangsstufe 3/4, „Richtig schreiben“).
   Die richtigen Wörter sind von Hand ausgewählt (Duden, neue Rechtschreibung). Die Falschschreibungen sind aus Regeln abgeleitet (typische Kinderfehler), gegen zwei Wörterbücher und eine Sperrliste von Verwechslungspaaren gefiltert und hier ausdrücklich aufgeschrieben, damit man sie durchsehen kann.

   Schreibweise einer Zeile:   <Stufe> <Wort mit Klammer> [~ <Beleg>]
     Stufe   1 sehr häufig und kurz … 4 selten, lang oder zusammengesetzt (steuert die Schwierigkeit)
     Klammer [richtig/falsch1/falsch2/falsch3]: die Stelle, an der der Fehler passiert. Die erste Möglichkeit ist richtig, die anderen sind
             FALSCHE Schreibungen (nie ein anderes gültiges Wort: das prüft tests/lint-fehler.js gegen alle Wörter der App und eine Sperrliste
             von Verwechslungspaaren wie Leere/Lehre, Wal/Wahl, Moor/Mohr).
     Beleg   Verlängerungs- oder Ableitungswort („Hunde“, „Baum“) bzw. die Silbenform („Kan-ne“, „Bäl-le“), die in der Erklärung genannt wird.
   Aus einer Zeile werden: richtiges Wort, falsche Schreibungen (Auswahl), Lücke mit Buchstabenkarten, Silbentrennung.
   Die Zeilen stehen in Gruppen (@Kennung | Titel); die Fertigkeiten des Spiels (fehler-tasks.js) verwenden mehrere Gruppen.
   ========================================================================== */
(function () {
  'use strict';
  const LT = (window.LT = window.LT || {});
  const K = (LT.k4 = LT.k4 || {});
  const FD = (K.fd = {});

  const WORDS = `
@dk | Doppelte Mitlaute
1 Ka[nn/n/hn]e ~ Kan-ne
1 Wo[ll/l]e ~ Wol-le
1 Mi[tt/t/ht]e ~ Mit-te
2 Ha[mm/m/hm]er ~ Ham-mer
1 Ta[nn/n/hn]e ~ Tan-ne
1 Ba[ll/l/hl] ~ Bäl-le
1 Fa[ll/l] ~ Fäl-le
1 Be[tt/t/ht] ~ Bet-ten
1 Bla[tt/t/ht] ~ Blät-ter
2 Mu[tt/ht]er ~ Mut-ter
2 Bu[tt/t/ht]er ~ But-ter
1 Pu[pp/hp]e ~ Pup-pe
1 Su[pp/p/hp]e ~ Sup-pe
1 Ke[tt/t/ht]e ~ Ket-te
1 Hü[tt/ht]e ~ Hüt-te
1 Bi[tt/t/ht]e ~ Bit-te
2 Zi[mm/m/hm]er ~ Zim-mer
2 Hi[mm/m/hm]el ~ Him-mel
2 Spi[nn/n/hn]e ~ Spin-ne
2 Ke[ll/l/hl]er ~ Kel-ler
2 Te[ll/l/hl]er ~ Tel-ler
2 schne[ll/l/hl] ~ schnel-ler
2 Wa[nn/hn]e ~ Wan-ne
2 Ro[bb/hb]e ~ Rob-be
2 Kra[bb/b/hb]e ~ Krab-be
2 Fla[gg/g/hg]e ~ Flag-ge
2 Ba[gg/g/hg]er ~ Bag-ger
2 Pu[dd/d/hd]ing ~ Pud-ding
2 Wa[tt/ht]e ~ Wat-te
2 La[tt/t/ht]e ~ Lat-te
2 Mo[tt/t/ht]e ~ Mot-te
2 Ri[tt/t/ht]er ~ Rit-ter
2 Gi[tt/t/ht]er ~ Git-ter
2 We[tt/t/ht]er ~ Wet-ter
2 Sa[tt/t/ht]el ~ Sat-tel
2 Ze[tt/t/ht]el ~ Zet-tel
3 Schli[tt/t/ht]en ~ Schlit-ten
2 Schni[tt/t/ht] ~ Schnit-te
3 Scha[tt/t/ht]en ~ Schat-ten
2 Fe[tt/t/ht] ~ Fet-te
2 He[nn/n/hn]e ~ Hen-ne
2 Ri[nn/n/hn]e ~ Rin-ne
2 Ki[nn/hn] ~ Kin-ne
2 Si[nn/n/hn] ~ Sin-ne
2 ke[nn/n/hn]en ~ ken-nen
2 re[nn/n/hn]en ~ ren-nen
2 ne[nn/n/hn]en ~ nen-nen
2 bre[nn/n/hn]en ~ bren-nen
2 ko[mm/m/hm]en ~ kom-men
3 schwi[mm/m/hm]en ~ schwim-men
2 sti[mm/m/hm]en ~ stim-men
2 su[mm/m/hm]en ~ sum-men
2 Gru[pp/p/hp]e ~ Grup-pe
2 Kla[pp/p/hp]e ~ Klap-pe
2 Ka[pp/p/hp]e ~ Kap-pe
2 Lö[ff/f/hf]el ~ Löf-fel
2 Wa[ff/f/hf]el ~ Waf-fel
2 Schi[ff/f/hf] ~ Schif-fe
2 Sto[ff/f/hf] ~ Stof-fe
2 A[ff/f/hf]e ~ Af-fe
2 o[ff/hf]en ~ of-fen
2 Ko[ff/f/hf]er ~ Kof-fer
2 ho[ff/f/hf]en ~ hof-fen
2 Tre[pp/p/hp]e ~ Trep-pe
2 Pa[pp/hp]e ~ Pap-pe
2 be[ll/l/hl]en ~ bel-len
2 fa[ll/l]en ~ fal-len
2 ste[ll/l]en ~ stel-len
2 ro[ll/l/hl]en ~ rol-len
2 sa[mm/m/hm]eln ~ sam-meln
2 Ro[ll/l/hl]e ~ Rol-le
2 Wi[ll/l/hl]e ~ Wil-le
3 Karto[ff/f/hf]el ~ Kar-tof-fel
3 Gira[ff/f/hf]e ~ Gi-raf-fe
3 Ho[bb/b/hb]y ~ Hob-by
3 Tro[mm/m/hm]el ~ Trom-mel
3 Hu[mm/m/hm]el ~ Hum-mel
3 Hu[mm/m/hm]er ~ Hum-mer
3 Nu[mm/m/hm]er ~ Num-mer
3 Se[mm/m/hm]el ~ Sem-mel
3 Wa[ff/f/hf]e ~ Waf-fe
3 Kno[ll/l/hl]e ~ Knol-le
3 Qua[ll/l/hl]e ~ Qual-le
3 Kra[ll/l/hl]e ~ Kral-le
3 Bri[ll/l/hl]e ~ Bril-le
3 Pi[ll/hl]e ~ Pil-le
3 Que[ll/l/hl]e ~ Quel-le
3 We[ll/l]e ~ Wel-le
3 Fa[ll/l]e ~ Fal-le
3 Hö[ll/l]e ~ Höl-le
3 Ze[ll/l/hl]e ~ Zel-le
3 Gita[rr/r/hr]e ~ Gi-tar-re
3 Spe[rr/r/hr]e ~ Sper-re
3 kli[rr/r/hr]en ~ klir-ren
3 mu[rr/hr]en ~ mur-ren
3 knu[rr/r/hr]en ~ knur-ren
3 schnu[rr/r/hr]en ~ schnur-ren
3 Na[rr/r/hr] ~ Nar-ren
3 Ka[rr/r/hr]e ~ Kar-re
3 Schi[mm/m/hm]el ~ Schim-mel
3 kö[nn/n/hn]en ~ kön-nen
3 Ko[pp/p/hp]el ~ Kop-pel
3 Kri[pp/p/hp]e ~ Krip-pe
3 Kli[pp/p/hp]e ~ Klip-pe
3 Ri[pp/p/hp]e ~ Rip-pe
3 Wi[pp/p/hp]e ~ Wip-pe
3 Pa[pp/hp]el ~ Pap-pel
3 Bü[ff/f/hf]el ~ Büf-fel
3 Pu[ff/f/hf]er ~ Puf-fer
3 Tre[ff/f/hf]en ~ Tref-fen
3 scha[ff/hf]en ~ schaf-fen
3 Gewi[nn/n/hn] ~ Gewin-ne
4 Ba[nn/n/hn]er ~ Ban-ner
@ck | ck
1 De[ck/k/kk]e ~ De-cke
1 Ja[ck/k/kk]e ~ Ja-cke
1 So[ck/k/kk]e ~ So-cke
1 E[ck/k/kk]e
1 Mü[ck/k/kk]e ~ Mü-cke
2 Brü[ck/k/kk]e ~ Brü-cke
2 Bä[ck/k/kk]er ~ Bä-cker
2 Zu[ck/k/kk]er ~ Zu-cker
2 Glo[ck/k/kk]e ~ Glo-cke
2 Rü[ck/k/kk]en ~ Rü-cken
1 Stü[ck/k/kk] ~ Stü-cke
1 di[ck/k/kk] ~ di-cke
1 Fle[ck/k/kk] ~ Fle-cke
1 Blo[ck/k/kk] ~ Blö-cke
1 Ha[ck/kk]e ~ Ha-cke
2 ba[ck/kk]en ~ ba-cken
2 le[ck/k/kk]er ~ le-cker
2 pa[ck/k/kk]en ~ pa-cken
1 Ro[ck/k/kk] ~ Rö-cke
2 tro[ck/k/kk]en ~ tro-cken
2 Za[ck/k/kk]e ~ Za-cke
2 Pi[ck/k/kk]el ~ Pi-ckel
2 ni[ck/k/kk]en ~ ni-cken
2 ha[ck/kk]en ~ ha-cken
2 Zwe[ck/k/kk] ~ Zwe-cke
2 Lo[ck/k/kk]e ~ Lo-cke
2 He[ck/k/kk]e ~ He-cke
2 Da[ck/k/kk]el ~ Da-ckel
2 sti[ck/k/kk]en ~ sti-cken
2 Dru[ck/k/kk]er ~ Dru-cker
2 dru[ck/k/kk]en ~ dru-cken
2 Ba[ck/kk]e ~ Ba-cke
2 Lü[ck/k/kk]e ~ Lü-cke
2 re[ck/k/kk]en ~ re-cken
2 ste[ck/k/kk]en ~ ste-cken
2 gu[ck/k/kk]en ~ gu-cken
2 zu[ck/k/kk]en ~ zu-cken
3 We[ck/k/kk]er ~ We-cker
3 Schre[ck/k/kk]en ~ Schre-cken
3 Schmu[ck/k/kk] ~ Schmu-cke
3 ho[ck/k/kk]en ~ ho-cken
3 wa[ck/k/kk]eln ~ wa-ckeln
3 pi[ck/kk]en ~ pi-cken
3 schle[ck/k/kk]en ~ schle-cken
3 fli[ck/k/kk]en ~ fli-cken
@tz | tz
1 Ka[tz/z/zz]e ~ Kat-ze
1 Mü[tz/z/zz]e ~ Müt-ze
2 Spi[tz/z/zz]e ~ Spit-ze
1 Ne[tz/z/zz] ~ Net-ze
1 Pla[tz/z/zz] ~ Plät-ze
1 Sa[tz/zz] ~ Sät-ze
1 Wi[tz/z/zz] ~ Wit-ze
2 si[tz/z/zz]en ~ sit-zen
2 se[tz/z/zz]en ~ set-zen
2 pu[tz/z/zz]en ~ put-zen
3 schwi[tz/z/zz]en ~ schwit-zen
2 Fra[tz/z/zz]e ~ Frat-ze
2 Scha[tz/z/zz] ~ Schät-ze
2 Bli[tz/z/zz] ~ Blit-ze
2 Hi[tz/z/zz]e ~ Hit-ze
3 spri[tz/z/zz]en ~ sprit-zen
3 schmu[tz/z/zz]ig ~ schmut-zig
2 wi[tz/z/zz]ig ~ wit-zig
2 nü[tz/z/zz]en ~ nüt-zen
2 stü[tz/z/zz]en ~ stüt-zen
2 Spa[tz/zz] ~ Spat-zen
2 Pfü[tz/z/zz]e ~ Pfüt-ze
3 Schni[tz/z/zz]el ~ Schnit-zel
3 Kra[tz/z/zz]er ~ Krat-zer
3 kra[tz/z/zz]en ~ krat-zen
3 Gla[tz/z/zz]e ~ Glat-ze
3 kri[tz/z/zz]eln ~ krit-zeln
3 Ke[tz/z/zz]er ~ Ket-zer
@z | z nach l, n, r
1 Her[z/ts] ~ Her-zen
1 Ker[z/tz/ts]e ~ Ker-ze
1 Pil[z/tz/ts] ~ Pil-ze
1 Sal[z/tz/ts] ~ Sal-ze
1 Tan[z/tz/ts] ~ Tän-ze
2 tan[z/tz/ts]en ~ tan-zen
1 Kran[z/tz/ts] ~ Krän-ze
2 Schwan[z/tz/ts] ~ Schwän-ze
1 Wal[z/tz/ts]e ~ Wal-ze
2 Wur[z/tz/ts]el ~ Wur-zel
2 Schmer[z/tz/ts] ~ Schmer-zen
2 Ker[z/tz/ts]en ~ Ker-zen
2 Gren[z/tz/ts]e ~ Gren-ze
2 Mil[z/tz/ts] ~ Mil-zen
2 Hol[z/tz/ts] ~ Höl-zer
2 Stol[z/tz/ts] ~ stol-ze
2 Pflan[z/tz/ts]e ~ Pflan-ze
3 Pflan[z/tz/ts]en ~ Pflan-zen
3 Mär[z/tz/ts] ~ Mär-ze
3 Schwar[z/tz/ts] ~ schwär-zer
3 Her[z/tz/ts]og ~ Her-zog
3 Kür[z/tz/ts]e ~ Kür-ze
@dk | Doppelte Mitlaute
2 Ku[mm/m/hm]er ~ Kum-mer
2 Fla[mm/m/hm]e ~ Flam-me
1 Sta[mm/m/hm] ~ Stäm-me
2 Schwa[mm/m/hm] ~ Schwäm-me
1 La[mm/m] ~ Läm-mer
1 Da[mm/m/hm] ~ Däm-me
1 Gu[mm/m/hm]i ~ Gum-mi
1 To[nn/hn]e ~ Ton-ne
1 Wo[nn/n]e ~ Won-ne
2 Te[nn/n/hn]is ~ Ten-nis
2 tre[nn/n/hn]en ~ tren-nen
2 spa[nn/hn]en ~ span-nen
2 spi[nn/n/hn]en ~ spin-nen
1 i[nn/n]en ~ in-nen
2 Tu[nn/n/hn]el ~ Tun-nel
1 Hü[ll/l/hl]e ~ Hül-le
1 Ke[ll/l]e ~ Kel-le
1 Ha[ll/l/hl]e ~ Hal-le
1 Sta[ll/l] ~ Stäl-le
1 Kna[ll/l/hl] ~ Knal-le
1 to[ll/l/hl] ~ tol-ler
1 vo[ll/l/hl] ~ vol-ler
1 he[ll/l] ~ hel-ler
1 Fe[ll/l] ~ Fel-le
2 Fu[tt/t/ht]er ~ Fut-ter
2 Schri[tt/t/ht] ~ Schrit-te
1 Tri[tt/t/ht] ~ Trit-te
1 Bre[tt/t/ht] ~ Bret-ter
2 Pla[tt/t/ht]e ~ Plat-te
2 re[tt/t/ht]en ~ ret-ten
2 we[tt/t]en ~ wet-ten
2 zi[tt/t/ht]ern ~ zit-tern
1 gla[tt/t/ht] ~ glat-te
1 sa[tt/t] ~ sat-te
1 ne[tt/ht] ~ net-te
1 Li[pp/p/hp]e ~ Lip-pe
1 Ma[pp/p/hp]e ~ Map-pe
2 La[pp/p/hp]en ~ Lap-pen
1 E[bb/b/hb]e ~ Eb-be
1 Gri[ff/f/hf] ~ Grif-fe
1 Kni[ff/f/hf] ~ Knif-fe
2 Lü[mm/m/hm]el ~ Lüm-mel
2 Ma[mm/m/hm]ut ~ Mam-mut
2 Ko[mm/m/hm]ode ~ Kom-mo-de
2 Kape[ll/l/hl]e ~ Ka-pel-le
2 Tabe[ll/l/hl]e ~ Ta-bel-le
2 Gese[ll/l/hl]e ~ Ge-sel-le
3 Gewi[tt/t/ht]er ~ Ge-wit-ter
2 Ki[tt/t/ht]el ~ Kit-tel
3 Spli[tt/t/ht]er ~ Split-ter
2 sto[pp/p/hp]en ~ stop-pen
2 ho[pp/p/hp]eln ~ hop-peln
2 Do[pp/p/hp]el ~ Dop-pel
3 kri[bb/b/hb]eln ~ krib-beln
2 Do[gg/hg]e ~ Dog-ge
2 Tre[ff/f/hf]er ~ Tref-fer
2 Mä[nn/n/hn]er ~ Män-ner
3 gewi[nn/n/hn]en ~ ge-win-nen
3 begi[nn/n/hn]en ~ be-gin-nen
@ck | ck
2 Krü[ck/k/kk]e ~ Krü-cke
2 Stri[ck/k/kk] ~ Stri-cke
1 Kni[ck/k/kk] ~ Kni-cke
1 Bli[ck/k/kk] ~ Bli-cke
1 La[ck/k/kk] ~ La-cke
1 Sa[ck/k/kk] ~ Sä-cke
2 Na[ck/k/kk]en ~ Na-cken
2 Be[ck/k/kk]en ~ Be-cken
3 Schne[ck/k/kk]e ~ Schne-cke
2 Ste[ck/k/kk]er ~ Ste-cker
1 Sto[ck/k/kk] ~ Stö-cke
2 zwi[ck/k/kk]en ~ zwi-cken
3 schlu[ck/k/kk]en ~ schlu-cken
2 drü[ck/k/kk]en ~ drü-cken
2 rü[ck/k/kk]en ~ rü-cken
3 schi[ck/k/kk]en ~ schi-cken
2 le[ck/k/kk]en ~ le-cken
2 we[ck/k/kk]en ~ we-cken
2 de[ck/k/kk]en ~ de-cken
3 stri[ck/k/kk]en ~ stri-cken
2 bli[ck/k/kk]en ~ bli-cken
2 kni[ck/k/kk]en ~ kni-cken
2 bü[ck/kk]en ~ bü-cken
2 Bro[ck/k/kk]en ~ Bro-cken
@tz | tz
2 Fe[tz/zz]en ~ Fet-zen
1 Si[tz/z/zz] ~ Sit-ze
1 Ta[tz/z/zz]e ~ Tat-ze
1 Ri[tz/z/zz]e ~ Rit-ze
2 Spri[tz/z/zz]e ~ Sprit-ze
2 Stü[tz/z/zz]e ~ Stüt-ze
2 Nu[tz/z/zz]en ~ Nut-zen
2 Schu[tz/z/zz] ~ Schüt-zen
3 schü[tz/z/zz]en ~ schüt-zen
3 Matra[tz/z/zz]e ~ Mat-rat-ze
2 Gese[tz/z/zz] ~ Ge-set-ze
3 erse[tz/z/zz]en ~ er-set-zen
2 Besi[tz/z/zz] ~ Be-sit-zer
3 besi[tz/z/zz]en ~ be-sit-zen
@z | z nach l, n, r
2 Kon[z/tz/ts]ert ~ Kon-zert
1 Mün[z/tz/ts]e ~ Mün-ze
1 Lan[z/tz/ts]e ~ Lan-ze
1 Glan[z/tz/ts] ~ glän-zen
2 glän[z/tz/ts]en ~ glän-zen
2 Ran[z/tz/ts]en ~ Ran-zen
2 Tän[z/tz/ts]er ~ Tän-zer
1 Wür[z/tz/ts]e ~ Wür-ze
1 Pel[z/tz/ts] ~ Pel-ze
2 Bilan[z/tz/ts] ~ Bi-lan-zen
2 Distan[z/tz/ts] ~ Dis-tan-zen
@ie | Langes i: ie
1 Sp[ie/i/ih]l ~ spielen
1 T[ie/i/ih]r ~ Tiere
1 B[ie/i/ih]ne ~ Bienen
1 Z[ie/i/ih]l ~ Ziele
1 L[ie/i/ih]be ~ lieben
1 Br[ie/i/ih]f ~ Briefe
1 t[ie/i/ih]f ~ tiefer
1 Z[ie/i/ih]ge ~ Ziegen
1 W[ie/i/ih]se ~ Wiesen
1 S[ie/i/ih]b ~ Siebe
1 l[ie/i/ih]b ~ lieber
2 sp[ie/i/ih]len ~ Spiel
2 l[ie/i/ih]ben ~ Liebe
2 fl[ie/i/ih]gen ~ Fliege
2 z[ie/i/ih]hen ~ zog
3 sch[ie/i/ih]ben ~ schob
2 l[ie/ih]gen ~ lag
2 b[ie/i/ih]gen ~ bog
2 fr[ie/i/ih]ren ~ fror
2 w[ie/ih]der ~ wiederholen
1 h[ie/i/ih]r
1 Kn[ie/i/ih] ~ Knie
2 Fl[ie/i/ih]ge ~ Fliegen
1 W[ie/i/ih]ge ~ wiegen
2 Sp[ie/i/ih]gel ~ spiegeln
2 Sch[ie/i/ih]ne ~ Schienen
2 R[ie/ih]se ~ Riesen
2 K[ie/i/ih]fer ~ Kiefern
2 Fl[ie/i/ih]se ~ Fliesen
2 St[ie/i/ih]r ~ Stiere
2 M[ie/i/ih]ter ~ mieten
2 Zw[ie/i/ih]bel ~ Zwiebeln
2 Z[ie/i/ih]gel ~ Ziegelstein
2 Pap[ie/i/ih]r ~ Papiere
2 B[ie/i/ih]r ~ Biere
2 F[ie/ih]ber ~ fiebern
3 D[ie/i/ih]nstag
2 K[ie/i/ih]sel ~ Kieselsteine
2 Sp[ie/i/ih]ler ~ spielen
3 Zw[ie/i/ih]back ~ Zwiebäcke
2 Fl[ie/i/ih]der ~ Fliederbusch
2 M[ie/i/ih]ze ~ Mieze
3 Sp[ie/i/ih]lzeug ~ spielen
4 T[ie/i/ih]rgarten ~ Tiere
4 B[ie/i/ih]nenstock ~ Bienen
4 Br[ie/i/ih]fmarke ~ Brief
4 Br[ie/i/ih]fkasten ~ Brief
4 Sp[ie/i/ih]lplatz ~ spielen
3 Sp[ie/i/ih]lfeld ~ spielen
3 T[ie/i/ih]rarzt ~ Tier
4 Z[ie/i/ih]lscheibe ~ Ziel
4 W[ie/i/ih]derholung ~ wiederholen
4 Fl[ie/i/ih]genpilz ~ Fliege
3 l[ie/i/ih]fern ~ Lieferung
3 prob[ie/i/ih]ren ~ Probe
4 marsch[ie/ih]ren ~ Marsch
4 train[ie/i/ih]ren ~ Training
4 telefon[ie/ih]ren ~ Telefon
3 kop[ie/i/ih]ren ~ Kopie
3 stud[ie/i/ih]ren ~ Studium
3 pass[ie/ih]ren ~ passiert
4 repar[ie/i/ih]ren ~ Reparatur
3 serv[ie/i/ih]ren ~ Service
3 spaz[ie/i/ih]ren ~ Spaziergang
4 funktion[ie/i/ih]ren ~ Funktion
4 inform[ie/i/ih]ren ~ Information
4 kontroll[ie/ih]ren ~ Kontrolle
4 gratul[ie/i/ih]ren ~ Glückwunsch
3 ras[ie/i/ih]ren ~ Rasierer
3 fris[ie/i/ih]ren ~ Frisur
3 Geb[ie/i/ih]t ~ Gebiete
4 buchstab[ie/i/ih]ren ~ Buchstabe
4 respekt[ie/i/ih]ren ~ Respekt
4 explod[ie/i/ih]ren ~ Explosion
4 diskut[ie/i/ih]ren ~ Diskussion
@h | Dehnungs-h
1 St[uh/u/uu]l ~ Stühle
1 Z[ah/a/aa]l ~ Zahlen
1 Z[ah/a/aa]n ~ Zähne
1 B[ah/aa]n ~ Bahnhof
1 S[ah/a]ne ~ Sahnetorte
1 F[ah/a/aa]ne ~ Fahnen
1 J[ah/a/aa]r ~ Jahre
2 f[ah/a/aa]ren ~ Fahrer
1 K[oh/o/oo]le ~ Kohlen
1 B[oh/o/oo]ne ~ Bohnen
1 S[oh/o/oo]n ~ Söhne
2 w[oh/o/oo]nen ~ Wohnung
1 Sch[uh/u/uu] ~ Schuhe
1 K[uh/uu] ~ Kühe
1 M[eh/e/ee]l ~ Mehlsack
2 n[eh/e/ee]men ~ nahm
2 L[eh/e]rer ~ lehren
2 F[eh/e/ee]ler ~ fehlen
1 s[eh/e/ee]r
1 R[uh/u/uu]e ~ ruhig
1 M[üh/ü]e ~ Mühen
1 M[üh/ü]le ~ Mühlen
1 B[üh/ü]ne ~ Bühnen
1 k[üh/ü]l ~ kühler
1 fr[üh/ü] ~ früher
1 H[ah/aa]n ~ Hähne
1 H[uh/u/uu]n ~ Hühner
1 Z[äh/ä]ne ~ Zahn
2 F[ah/a/aa]rrad ~ fahren
2 Str[ah/a/aa]l ~ strahlen
2 St[ah/a/aa]l ~ Stahlträger
2 L[oh/o/oo]n ~ Löhne
2 W[oh/o/oo]nung ~ wohnen
2 [Ah/A/AA]nung ~ ahnen
2 D[eh/e/ee]nung ~ dehnen
2 Gef[ah/a/aa]r ~ gefährlich
2 N[ah/a/aa]rung ~ nähren
2 Verk[eh/e/ee]r ~ Verkehr
2 Gef[üh/ü]l ~ fühlen
2 f[üh/ü]len ~ Gefühl
2 f[üh/ü]ren ~ Führer
2 L[eh/e/ee]m ~ lehmig
2 M[oh/o/oo]n ~ Mohnblume
2 [Eh/E/EE]re ~ ehrlich
2 K[eh/e/ee]le ~ Kehlkopf
2 S[eh/e/ee]ne ~ Sehnen
2 Z[eh/e/ee]e ~ Zehen
2 B[oh/o/oo]rer ~ bohren
2 F[oh/o/oo]len ~ Fohlen
2 [Oh/O/OO]r ~ Ohren
2 M[äh/ä]ne ~ Mähnen
3 L[eh/e/ee]rerin ~ Lehrer
4 W[oh/o/oo]nzimmer ~ wohnen
3 Z[ah/a/aa]narzt ~ Zähne
4 J[ah/a/aa]reszeit ~ Jahre
4 K[üh/ü]lschrank ~ kühl
4 Gew[oh/o/oo]nheit ~ gewöhnen
3 [Uh/U/UU]rwerk ~ Uhren
3 Fr[üh/ü]stück ~ früh
3 [Eh/E/EE]renamt ~ Ehre
@aa | Doppelvokal: aa, ee, oo
1 H[aa/a/ah]r ~ Haare
1 P[aa/ah]r ~ Paare
1 S[aa/ah]l ~ Säle
1 St[aa/ah]t ~ Staaten
1 W[aa/ah]ge ~ wiegen
1 [Aa/Ah]l ~ Aale
1 B[ee/e/eh]re ~ Beeren
1 B[ee/e/eh]t ~ Beete
1 M[ee/e]r ~ Meere
2 Schn[ee/e/eh] ~ Schneeball
1 T[ee/eh] ~ Tees
1 Kl[ee/e/eh] ~ Kleeblatt
2 Kaff[ee/e/eh] ~ Kaffeetasse
1 M[oo/o/oh]s ~ Moose
1 Z[oo/o/oh] ~ Zoos
1 B[oo/oh]t ~ Boote
1 S[ee/eh]le ~ Seelen
1 Sp[ee/e/eh]r ~ Speere
3 S[ee/e]stern ~ See
2 S[ee/e]hund ~ See
3 S[ee/e]adler ~ See
4 Schn[ee/e/eh]mann ~ Schnee
4 Schn[ee/e/eh]ball ~ Schnee
4 Schn[ee/e/eh]flocke ~ Schnee
3 T[ee/e/eh]kanne ~ Tee
3 T[ee/e/eh]löffel ~ Tee
3 T[ee/e/eh]beutel ~ Tee
4 Kaff[ee/e/eh]kanne ~ Kaffee
4 M[ee/e]rschweinchen ~ Meer
4 H[aa/a/ah]rbürste ~ Haar
4 H[aa/a/ah]rspange ~ Haar
4 H[aa/a/ah]rschnitt ~ Haar
4 B[oo/o/oh]tsfahrt ~ Boot
4 St[aa/a/ah]tsbürger ~ Staat
3 Kl[ee/e/eh]blatt ~ Klee
3 Z[oo/o/oh]besuch ~ Zoo
2 S[ee/e]löwe ~ See
@ae | Ableiten: ä oder e
1 H[ä/e/a]nde ~ Hand
2 Gl[ä/e]ser ~ Glas
2 St[ä/e/a]dte ~ Stadt
2 L[ä/e]nder ~ Land
1 [Ä/E]pfel ~ Apfel
1 W[ä/e]rme ~ warm
1 [Ä/A]ste ~ Ast
1 B[ä/e/a]nke ~ Bank
2 N[ä/e/a]chte ~ Nacht
2 W[ä/e/a]lder ~ Wald
1 V[ä/e]ter ~ Vater
1 B[ä/e]der ~ Bad
3 Schr[ä/e]nke ~ Schrank
1 G[ä/e/a]nse ~ Gans
1 H[ä/e]lse ~ Hals
2 M[ä/e]ntel ~ Mantel
1 N[ä/e]gel ~ Nagel
2 Pl[ä/e]tze ~ Platz
2 Sch[ä/e/a]tze ~ Schatz
1 T[ä/e]nze ~ Tanz
2 Kr[ä/e/a]fte ~ Kraft
1 F[ä/e]den ~ Faden
1 B[ä/e]rte ~ Bart
2 Gr[ä/e]ser ~ Gras
2 L[ä/e/a]mmer ~ Lamm
1 [ä/e]lter ~ alt
2 w[ä/e]rmer ~ warm
2 l[ä/e]nger ~ lang
2 st[ä/e]rker ~ stark
2 h[ä/e]rter ~ hart
1 [ä/e]rmer ~ arm
1 f[ä/e]ngt ~ fangen
2 schl[ä/e]ft ~ schlafen
1 f[ä/e]llt ~ fallen
1 h[ä/e]lt ~ halten
2 w[ä/e]chst ~ wachsen
1 tr[ä/e]gt ~ tragen
2 J[ä/e]ger ~ jagen
2 H[ä/e/a]ndler ~ handeln
2 Tr[ä/e/a]ger ~ tragen
3 Schl[ä/e]ger ~ schlagen
2 F[ä/e]nger ~ fangen
2 K[ä/e/a]lber ~ Kalb
2 L[ä/e]nge ~ lang
2 Sch[ä/e]rfe ~ scharf
2 Pl[ä/e]ne ~ Plan
2 Sch[ä/e/a]fer ~ Schaf
2 N[ä/e/a]pfe ~ Napf
2 Gr[ä/e/a]ber ~ Grab
2 Fl[ä/e]che ~ flach
2 Kl[ä/a]nge ~ Klang
2 Anf[ä/e]nge ~ Anfang
2 Schl[ä/e]ge ~ Schlag
3 Vertr[ä/e]ge ~ Vertrag
3 sch[ä/e]rfer ~ scharf
3 schw[ä/e]cher ~ schwach
3 [Ä/E/A]rmel ~ Arm
3 Schw[ä/e]che ~ schwach
3 [Ä/A]ngste ~ Angst
3 Gesch[ä/e/a]ft ~ schaffen
3 Gew[ä/e/a]chs ~ wachsen
3 Gef[ä/e/a]ngnis ~ fangen
3 Ern[ä/e/a]hrung ~ Nahrung
3 Beh[ä/e/a]lter ~ behalten
4 Verh[ä/e/a]ltnis ~ verhalten
4 Zusammenh[ä/e/a]nge ~ Zusammenhang
3 Abh[ä/e/a]nge ~ Abhang
3 Ausg[ä/e/a]nge ~ Ausgang
3 Eing[ä/e]nge ~ Eingang
3 W[ä/e]sche ~ waschen
4 Verst[ä/e/a]ndnis ~ Verstand
3 Best[ä/e/a]nde ~ Bestand
3 Anh[ä/e/a]nger ~ Anhang
@aeu | Ableiten: äu oder eu
2 Br[äu/eu]te ~ Braut
1 B[äu/eu/au]me ~ Baum
1 M[äu/eu/au]se ~ Maus
2 H[äu/eu]ser ~ Haus
2 L[äu/eu]fer ~ laufen
1 Z[äu/eu/au]ne ~ Zaun
2 Tr[äu/eu/au]me ~ Traum
2 R[äu/eu/au]ber ~ rauben
2 K[äu/eu/au]fer ~ kaufen
2 B[äu/au]che ~ Bauch
2 F[äu/eu/au]ste ~ Faust
1 L[äu/eu]se ~ Laus
2 Kr[äu/eu]ter ~ Kraut
1 R[äu/eu]me ~ Raum
1 l[äu/eu]ft ~ laufen
3 H[äu/eu/au]schen ~ Haus
3 M[äu/eu/au]schen ~ Maus
3 B[äu/eu/au]mchen ~ Baum
3 Verk[äu/eu/au]fer ~ verkaufen
3 Schl[äu/eu/au]che ~ Schlauch
2 Geb[äu/eu/au]de ~ bauen
2 Tr[äu/eu/au]mer ~ Traum
2 Str[äu/eu]ße ~ Strauß
2 M[äu/eu/au]ler ~ Maul
2 B[äu/eu]erin ~ Bauer
2 L[äu/eu]fe ~ Lauf
3 r[äu/eu]chern ~ Rauch
2 Br[äu/eu]che ~ Brauch
3 Verl[äu/eu]fe ~ Verlauf
3 Eink[äu/eu]fe ~ Einkauf
3 Anl[äu/eu]fe ~ Anlauf
3 Zeitr[äu/eu]me ~ Zeitraum
4 Nebengeb[äu/eu/au]de ~ bauen
3 bl[äu/eu/au]lich ~ blau
@bdg | Verlängern: b, d oder g
1 Hun[d/dt] ~ Hunde
1 Kin[d/t/dt] ~ Kinder
1 Wan[d/dt] ~ Wände
1 Mun[d/dt] ~ Münder
1 Lan[d/t/dt] ~ Länder
1 Wal[d/dt] ~ Wälder
1 Fel[d/t/dt] ~ Felder
1 Gel[d/t/dt] ~ Gelder
1 Bil[d/t/dt] ~ Bilder
3 Schil[d/dt] ~ Schilder
1 Ba[d/dt] ~ Bäder
1 Mon[d/dt] ~ Monde
1 Win[d/t/dt] ~ Winde
1 Pfer[d/t/dt] ~ Pferde
1 Hem[d/t/dt] ~ Hemden
1 Rin[d/t/dt] ~ Rinder
1 Ban[d/t/dt] ~ Bänder
2 Stran[d/t/dt] ~ Strände
1 Han[d/t/dt] ~ Hände
1 Bran[d/t] ~ Brände
1 Gol[d/t/dt] ~ golden
1 Aben[d/t/dt] ~ Abende
2 Freun[d/t/dt] ~ Freunde
1 Kor[b/p] ~ Körbe
1 Die[b/p] ~ Diebe
1 Sta[b/p] ~ Stäbe
1 Gra[b/p] ~ Gräber
3 Kre[b/p]s ~ Krebse
2 hal[b/p] ~ halbe
2 gel[b/p] ~ gelbe
2 gro[b/p] ~ grobe
2 tau[b/p] ~ taube
1 Ta[g/k/ch] ~ Tage
1 We[g/k/ch] ~ Wege
1 Ber[g/k/ch] ~ Berge
1 Zu[g/k/ch] ~ Züge
1 Flu[g/k] ~ Flüge
1 Krie[g/k/ch] ~ Kriege
1 Sie[g/k] ~ Siege
1 Tei[g/k] ~ Teige
1 Zwei[g/k/ch] ~ Zweige
1 Din[g/ch] ~ Dinge
1 Rin[g/ch] ~ Ringe
1 Zwer[g/k/ch] ~ Zwerge
1 Gan[g/k/ch] ~ Gänge
3 Klan[g/k/ch] ~ Klänge
3 Sprun[g/k/ch] ~ Sprünge
3 Anzu[g/k/ch] ~ Anzüge
3 Vorhan[g/k/ch] ~ Vorhänge
3 Schla[g/k/ch] ~ Schläge
3 Vertra[g/k/ch] ~ Verträge
3 Anfan[g/k/ch] ~ Anfänge
3 Eingan[g/k/ch] ~ Eingänge
3 Aufstie[g/k/ch] ~ Aufstiege
3 Ausflu[g/k/ch] ~ Ausflüge
2 klu[g/k/ch] ~ kluge
2 schrä[g/k/ch] ~ schräge
2 jun[g/k/ch] ~ junge
2 lan[g/k/ch] ~ lange
2 stren[g/k/ch] ~ strenge
2 en[g/k/ch] ~ enge
2 blin[d/t/dt] ~ blinde
2 wil[d/t/dt] ~ wilde
2 run[d/t/dt] ~ runde
2 frem[d/t/dt] ~ fremde
2 fra[g/k]t ~ fragen
2 sa[g/k]t ~ sagen
2 le[g/k/ch]t ~ legen
2 wa[g/k]t ~ wagen
2 ja[g/k]t ~ jagen
2 kla[g/k/ch]t ~ klagen
2 lie[g/k/ch]t ~ liegen
2 flie[g/k/ch]t ~ fliegen
2 sie[g/k]t ~ siegen
2 bie[g/k/ch]t ~ biegen
2 wie[g/k/ch]t ~ wiegen
2 schie[b/p]t ~ schieben
2 lie[b/p]t ~ lieben
2 le[b/p]t ~ leben
2 he[b/p]t ~ heben
2 we[b/p]t ~ weben
2 lo[b/p]t ~ loben
2 glau[b/p]t ~ glauben
2 rau[b/p]t ~ rauben
2 blei[b/p]t ~ bleiben
3 schrei[b/p]t ~ schreiben
2 trei[b/p]t ~ treiben
2 rei[b/p]t ~ reiben
@ss | ss nach kurzem Selbstlaut
2 Wa[ss/s/ß]er ~ Was-ser
1 Ta[ss/s/ß]e ~ Tas-se
2 Ki[ss/s/ß]en ~ Kis-sen
2 Me[ss/s/ß]er ~ Mes-ser
1 Ka[ss/s/ß]e ~ Kas-se
1 e[ss/s/ß]en ~ es-sen
2 la[ss/ß]en ~ las-sen
2 fa[ss/ß]en ~ fas-sen
2 pa[ss/s/ß]en ~ pas-sen
2 wi[ss/s/ß]en ~ wis-sen
2 mü[ss/s/ß]en ~ müs-sen
1 na[ss/s] ~ nas-ser
1 Flu[ss/s] ~ Flüs-se
1 Ku[ss/s] ~ Küs-se
2 Schlo[ss/s] ~ Schlös-ser
1 Ri[ss/s] ~ Ris-se
2 Kla[ss/s/ß]e ~ Klas-se
1 Ga[ss/ß]e ~ Gas-se
1 Ra[ss/ß]e ~ Ras-se
2 Schlu[ss/s] ~ Schlüs-se
2 Schu[ss/s] ~ Schüs-se
3 Schü[ss/s/ß]el ~ Schüs-sel
3 Schlü[ss/s/ß]el ~ Schlüs-sel
2 Ke[ss/s/ß]el ~ Kes-sel
2 Se[ss/ß]el ~ Ses-sel
2 Bi[ss/s/ß]en ~ Bis-sen
3 hä[ss/s]lich ~ häss-lich
2 Gebi[ss/s] ~ Ge-bis-se
2 Kompa[ss/s] ~ Kom-pass
2 Me[ss/s/ß]e ~ Mes-se
2 Adre[ss/s/ß]e ~ Ad-res-se
2 Nä[ss/s/ß]e ~ nass
2 Rü[ss/s/ß]el ~ Rüs-sel
4 Prinze[ss/s/ß]in ~ Prin-zes-sin
3 Gewi[ss/s/ß]en ~ Ge-wis-sen
3 Abschlu[ss/s] ~ Ab-schlüs-se
3 Einflu[ss/s] ~ Ein-flüs-se
2 Anla[ss/s] ~ An-läs-se
2 wu[ss/s]te ~ wissen
2 mu[ss/s]te ~ müssen
3 verge[ss/s/ß]en ~ ver-ges-sen
3 vermi[ss/s/ß]en ~ ver-mis-sen
3 verla[ss/ß]en ~ ver-las-sen
3 verpa[ss/s/ß]en ~ ver-pas-sen
4 Wa[ss/s/ß]erfall ~ Was-ser-fall
3 Pa[ss/s]wort ~ Pass-wort
3 gewi[ss/s] ~ Ge-wis-sen
4 Wa[ss/s/ß]erhahn ~ Was-ser-hahn
3 hi[ss/s/ß]en ~ his-sen
3 bi[ss/s/ß]ig ~ bis-sig
3 Ka[ss/s/ß]ette ~ Kas-set-te
@sz | ß nach langem Selbstlaut oder Zwielaut
2 Stra[ß/ss/s]e ~ Stra-ße
1 hei[ß/ss/s] ~ hei-ßer
1 Fu[ß/ss/s] ~ Füße
1 gro[ß/ss] ~ grö-ßer
1 Gru[ß/ss] ~ Grü-ße
1 Ma[ß/s] ~ Ma-ße
1 sü[ß/ss/s] ~ sü-ßer
1 Fü[ß/ss/s]e ~ Fuß
1 Grü[ß/ss/s]e ~ Gruß
2 drau[ß/ss/s]en ~ draußen
1 au[ß/ss/s]en ~ außen
2 bei[ß/ss/s]en ~ bei-ßen
2 rei[ß/ss]en ~ rei-ßen
2 hei[ß/ss/s]en ~ hei-ßen
3 schlie[ß/ss/s]en ~ schlie-ßen
2 flie[ß/ss]en ~ flie-ßen
2 gie[ß/ss/s]en ~ gie-ßen
3 schie[ß/ss/s]en ~ schie-ßen
2 sto[ß/ss/s]en ~ sto-ßen
1 wei[ß/ss] ~ wei-ßer
2 Schwei[ß/ss/s] ~ Schweiß
4 Stra[ß/ss/s]enbahn ~ Stra-ße
2 Fu[ß/ss/s]ball ~ Fuß
3 Fu[ß/ss/s]boden ~ Fuß
2 Flei[ß/ss/s] ~ fleißig
2 Gefä[ß/ss/s] ~ Ge-fä-ße
2 Spie[ß/ss/s] ~ Spie-ße
2 blo[ß/ss/s] ~ bloß
2 Grö[ß/ss/s]e ~ groß
2 So[ß/ss/s]e ~ So-ße
3 genie[ß/ss/s]en ~ ge-nie-ßen
3 Fu[ß/ss/s]gänger ~ Fuß
3 au[ß/ss/s]erdem ~ außer
4 Gro[ß/ss/s]mutter ~ groß
3 Gro[ß/ss/s]vater ~ groß
3 Sü[ß/ss/s]igkeit ~ Sü-ßig-keit
2 au[ß/ss/s]er ~ außen
3 vergie[ß/ss/s]en ~ ver-gie-ßen
4 abschlie[ß/ss/s]en ~ ab-schlie-ßen
3 Fu[ß/ss/s]weg ~ Fuß
4 Stra[ß/ss/s]enschild ~ Stra-ße
3 Fu[ß/ss/s]sohle ~ Fuß
@s | einfaches s (weich gesprochen)
1 Ha[s/ß]e ~ Ha-se
1 Na[s/ß]e ~ Na-se
1 Be[s/ß/ss]en ~ Be-sen
1 Ho[s/ß]e ~ Ho-se
1 Do[s/ß/ss]e ~ Do-se
1 Bla[s/ß]e ~ Bla-se
2 Brau[s/ß/ss]e ~ Brau-se
1 le[s/ß/ss]en ~ le-sen
1 Kä[s/ß/ss]e ~ Kä-se
1 Lin[s/ß/ss]e ~ Lin-se
1 Pau[s/ß/ss]e ~ Pau-se
1 Wei[s/ss]e ~ Wei-se
1 Mei[s/ß/ss]e ~ Mei-se
1 Rei[s/ss]e ~ Rei-se
1 Ei[s/ß/ss]en ~ Ei-sen
1 lei[s/ß/ss]e ~ lei-se
1 Hau[s/ß/ss] ~ Häu-ser
1 Mau[s/ß/ss] ~ Mäu-se
1 Lau[s/ß/ss] ~ Läu-se
1 Gra[s/ß] ~ Grä-ser
1 Gla[s/ß] ~ Glä-ser
1 Prei[s/ß/ss] ~ Prei-se
1 Krei[s/ß/ss] ~ Krei-se
1 Ra[s/ß]en ~ Ra-sen
1 In[s/ß/ss]el ~ In-seln
2 Gemü[s/ß/ss]e ~ Ge-mü-se
1 Fer[s/ß/ss]e ~ Fer-se
2 rei[s/ss]en ~ rei-sen
1 Ei[s/ss] ~ Eis-bär
1 E[s/ß/ss]el
2 Wie[s/ß/ss]el ~ Wie-sel
2 Pin[s/ß/ss]el ~ Pin-sel
2 Krei[s/ß/ss]el ~ Krei-sel
1 Grei[s/ß/ss] ~ Grei-se
2 Bewei[s/ß/ss] ~ Be-wei-se
4 Hau[s/ß/ss]aufgabe ~ Haus
3 Ei[s/ß/ss]enbahn ~ Ei-sen-bahn
2 hei[s/ss]er ~ hei-ser
@ver | Wortbaustein ver- und vor-
1 [ver/fer/for]lieren
1 [ver/fer]stecken
1 [ver/fer/for]kaufen
1 [ver/fer/for]suchen
1 [ver/fer]stehen
1 [ver/fer/for]raten
1 [ver/fer/for]bieten
1 [ver/fer/for]brennen
1 [ver/fer/for]schenken
1 [ver/fer/for]spielen
1 [ver/fer/for]packen
1 [ver/fer/for]reisen
1 [ver/fer/for]steigern
1 [ver/fer/for]sprechen
1 [ver/fer/for]wandeln
1 [ver/fer/for]bessern
1 [ver/fer/for]tragen
1 [ver/fer/for]schieben
1 [ver/fer/for]drehen
1 [ver/fer/for]kleiden
1 [ver/fer/for]schlafen
1 [ver/fer/for]laufen
1 [ver/fer/for]mischen
1 [ver/fer]teilen
1 [ver/fer/for]bergen
1 [ver/fer/for]geben
1 [ver/fer/for]sammeln
1 [ver/fer/for]zählen
2 [Ver/Fer/For]lust
2 [Ver/Fer/For]sprechen
2 [Ver/Fer/For]bot
2 [Ver/Fer/For]such
2 [Ver/Fer/For]lauf
2 [Ver/Fer/For]kauf
2 [Ver/Fer/For]band
2 [Ver/Fer/For]ein
2 [Ver/Fer/For]stand
2 [Ver/Fer/For]lag
2 [Ver/Fer/For]zeichnis
2 [Ver/Fer/For]fassung
2 [Ver/Fer/For]gleich
2 [Ver/Fer/For]wandte
2 [Ver/Fer/For]mutung
1 [vor/for/fohr]lesen
1 [vor/for/fohr]her
1 [vor/for/fohr]bei
1 [vor/for/fohr]sichtig
1 [vor/for/fohr]machen
1 [vor/for/fohr]sagen
1 [vor/for/fohr]bereiten
1 [vor/for/fohr]schlagen
1 [vor/fohr]stellen
1 [vor/for/fohr]ziehen
1 [vor/for/fohr]ne
1 [vor/for/fohr]aus
1 [vor/for/fohr]gestern
1 [vor/for/fohr]geben
1 [vor/for/fohr]führen
1 [vor/for/fohr]spielen
1 [vor/for/fohr]haben
1 [vor/for/fohr]kommen
1 [vor/for/fohr]rechnen
1 [vor/for/fohr]warnen
2 [Vor/For/Fohr]sicht
2 [Vor/For/Fohr]name
2 [Vor/For/Fohr]teil
2 [Vor/For/Fohr]sprung
2 [Vor/For/Fohr]rat
2 [Vor/For/Fohr]schlag
2 [Vor/For/Fohr]mittag
2 [Vor/For/Fohr]haben
2 [Vor/For/Fohr]bereitung
2 [Vor/For/Fohr]zimmer
2 [Vor/For/Fohr]garten
2 [Vor/For/Fohr]schule
2 [Vor/For/Fohr]wort
2 [Vor/For/Fohr]stellung
2 [Vor/For/Fohr]fahrt
2 [Vor/For/Fohr]ort
2 [Vor/For/Fohr]leser
2 [Vor/For/Fohr]gänger
@ent | Wortbaustein ent-
1 [ent/änt]decken
1 [ent/end/änt]schuldigen
1 [ent/änt]scheiden
1 [ent/end/änt]fernen
1 [ent/end/änt]fliehen
1 [ent/änt]lassen
1 [ent/änt]stehen
1 [ent/änt]wickeln
1 [ent/änt]täuschen
1 [ent/end/änt]lang
1 [ent/end/änt]laufen
1 [ent/end/änt]kommen
1 [ent/änt]nehmen
1 [ent/änt]schließen
1 [ent/änt]zünden
2 [Ent/änt]wurf
2 [Ent/end/änt]deckung
2 [Ent/änt]scheidung
2 [Ent/end/änt]fernung
2 [Ent/änt]täuschung
2 [Ent/end/änt]schuldigung
2 [Ent/änt]wicklung
2 [Ent/änt]schluss
2 [Ent/end/änt]gelt
@ig | Endung -ig, -lich und -ich
1 wicht[ig/ich/ik] ~ wichtige
1 ruh[ig/ich/ik] ~ ruhige
1 lust[ig/ich/ik] ~ lustige
1 fleiß[ig/ich/ik] ~ fleißige
1 durst[ig/ich/ik] ~ durstige
1 hungr[ig/ich/ik] ~ hungrige
1 richt[ig/ich/ik] ~ richtige
1 mut[ig/ich/ik] ~ mutige
1 wind[ig/ich/ik] ~ windige
1 sonn[ig/ich/ik] ~ sonnige
1 salz[ig/ich/ik] ~ salzige
1 sand[ig/ich/ik] ~ sandige
1 staub[ig/ich/ik] ~ staubige
1 stein[ig/ich/ik] ~ steinige
1 eis[ig/ich/ik] ~ eisige
1 fert[ig/ich/ik] ~ fertige
1 heft[ig/ich/ik] ~ heftige
1 saft[ig/ich/ik] ~ saftige
1 gift[ig/ich/ik] ~ giftige
1 eil[ig/ich/ik] ~ eilige
1 fett[ig/ich/ik] ~ fettige
1 haar[ig/ich/ik] ~ haarige
1 lock[ig/ich/ik] ~ lockige
2 mächt[ig/ich/ik] ~ mächtige
2 flüss[ig/ich/ik] ~ flüssige
2 günst[ig/ich/ik] ~ günstige
2 gült[ig/ich/ik] ~ gültige
2 kräft[ig/ich/ik] ~ kräftige
2 lebend[ig/ich/ik] ~ lebendige
2 list[ig/ich/ik] ~ listige
2 nöt[ig/ich/ik] ~ nötige
2 schuld[ig/ich/ik] ~ schuldige
2 schwier[ig/ich/ik] ~ schwierige
2 traur[ig/ich/ik] ~ traurige
2 übr[ig/ich/ik] ~ übrige
2 vernünft[ig/ich/ik] ~ vernünftige
2 würd[ig/ich/ik] ~ würdige
2 zorn[ig/ich/ik] ~ zornige
2 völl[ig/ich/ik] ~ völlige
2 neugier[ig/ich/ik] ~ neugierige
2 gier[ig/ich/ik] ~ gierige
2 geiz[ig/ich/ik] ~ geizige
2 langweil[ig/ich/ik] ~ langweilige
2 dreck[ig/ich/ik] ~ dreckige
2 rost[ig/ich/ik] ~ rostige
2 hast[ig/ich/ik] ~ hastige
2 frost[ig/ich/ik] ~ frostige
2 feur[ig/ich/ik] ~ feurige
2 freud[ig/ich/ik] ~ freudige
2 farb[ig/ich/ik] ~ farbige
2 ew[ig/ich/ik] ~ ewige
2 fäh[ig/ich/ik] ~ fähige
2 Kön[ig/ich/ik] ~ Könige
2 Käf[ig/ich/ik] ~ Käfige
2 Zeis[ig/ich/ik] ~ Zeisige
1 Ess[ig/ich/ik]
1 Hon[ig/ich/ik]
2 Pfenn[ig/ich/ik] ~ Pfennige
2 Tepp[ich/ig/ik] ~ Teppiche
2 Rett[ich/ig/ik] ~ Rettiche
2 Kran[ich/ig/ik] ~ Kraniche
2 Enter[ich/ig/ik] ~ Enteriche
2 Gänser[ich/ig/ik] ~ Gänseriche
2 Pfirs[ich/ig/ik] ~ Pfirsiche
2 Sitt[ich/ik] ~ Sittiche
1 freund[lich/lig/lik] ~ Freund
1 ehr[lich/lig/lik] ~ Ehre
1 ängst[lich/lig/lik] ~ Angst
1 glück[lich/lig/lik] ~ Glück
1 herz[lich/lig/lik] ~ Herz
1 täg[lich/lig/lik] ~ Tag
1 jähr[lich/lig/lik] ~ Jahr
1 end[lich/lig/lik] ~ Ende
1 natür[lich/lig/lik] ~ Natur
1 gemüt[lich/lig/lik] ~ Gemüt
1 sicher[lich/lig/lik] ~ sicher
1 hoffent[lich/lig/lik] ~ hoffen
1 plötz[lich/lig/lik]
1 wirk[lich/lig/lik] ~ wirken
1 deut[lich/lig/lik] ~ deuten
1 fröh[lich/lig/lik] ~ froh
1 kind[lich/lig/lik] ~ Kind
1 schrift[lich/lig/lik] ~ Schrift
1 münd[lich/lig/lik] ~ Mund
@ung | Endung -ung (Nomen aus Verb)
1 Heiz[ung/unk/ug] ~ heizen
1 Mein[ung/unk/ug] ~ meinen
1 Üb[ung/unk/ug] ~ üben
1 Leit[ung/unk/ug] ~ leiten
1 Rechn[ung/unk/ug] ~ rechnen
1 Bild[ung/unk/ug] ~ bilden
1 Lös[ung/unk/ug] ~ lösen
1 Ordn[ung/unk/ug] ~ ordnen
1 Wander[ung/unk/ug] ~ wandern
1 Land[ung/unk/ug] ~ landen
1 Rett[ung/unk/ug] ~ retten
1 Heil[ung/unk/ug] ~ heilen
1 Plan[ung/unk/ug] ~ planen
1 Mess[ung/unk/ug] ~ messen
1 Prüf[ung/unk/ug] ~ prüfen
1 Warn[ung/unk/ug] ~ warnen
1 Werb[ung/unk/ug] ~ werben
1 Zeichn[ung/unk/ug] ~ zeichnen
1 Misch[ung/unk/ug] ~ mischen
2 Bedeut[ung/unk/ug] ~ bedeuten
2 Erfind[ung/unk/ug] ~ erfinden
2 Erklär[ung/unk/ug] ~ erklären
2 Überrasch[ung/unk/ug] ~ überraschen
2 Erzähl[ung/unk/ug] ~ erzählen
2 Beobacht[ung/unk/ug] ~ beobachten
2 Verbind[ung/unk/ug] ~ verbinden
2 Erfahr[ung/unk/ug] ~ erfahren
2 Verpack[ung/unk/ug] ~ verpacken
2 Einlad[ung/unk/ug] ~ einladen
2 Begrüß[ung/unk/ug] ~ begrüßen
2 Verspät[ung/unk/ug] ~ verspäten
2 Hand[lung/unk/ug] ~ handeln
2 Bewert[ung/unk/ug] ~ bewerten
2 Umgeb[ung/unk/ug] ~ umgeben
2 Bedien[ung/unk/ug] ~ bedienen
2 Wirk[ung/unk/ug] ~ wirken
2 Regier[ung/unk/ug] ~ regieren
2 Verkleid[ung/unk/ug] ~ verkleiden
2 Liefer[ung/unk/ug] ~ liefern
2 Zähl[ung/unk/ug] ~ zählen
2 Beweg[ung/unk/ug] ~ bewegen
2 Verletz[ung/unk/ug] ~ verletzen
2 Verwend[ung/unk/ug] ~ verwenden
3 Verabred[ung/unk/ug] ~ verabreden
3 Veränder[ung/unk/ug] ~ verändern
3 Berichtig[ung/unk/ug] ~ berichtigen
3 Untersuch[ung/unk/ug] ~ untersuchen
3 Erleichter[ung/unk/ug] ~ erleichtern
3 Verbesser[ung/unk/ug] ~ verbessern
3 Beschreib[ung/unk/ug] ~ beschreiben
3 Erinner[ung/unk/ug] ~ erinnern
3 Anleit[ung/unk/ug] ~ anleiten
3 Ausstell[ung/unk/ug] ~ ausstellen
@heit | Endung -heit und -keit
1 Kind[heit/keit/heid] ~ Kind
1 Schön[heit/keit/heid] ~ schön
1 Krank[heit/keit/heid] ~ krank
1 Gesund[heit/keit/heid] ~ gesund
1 Frei[heit/keit/heid] ~ frei
1 Wahr[heit/keit/heid] ~ wahr
1 Mehr[heit/keit/heid] ~ mehr
1 Ein[heit/keit/heid] ~ eins
1 Klug[heit/keit/heid] ~ klug
1 Dumm[heit/keit/heid] ~ dumm
1 Faul[heit/keit/heid] ~ faul
1 Blind[heit/keit/heid] ~ blind
1 Gleich[heit/keit/heid] ~ gleich
1 Rein[heit/keit/heid] ~ rein
1 Dunkel[heit/keit/heid] ~ dunkel
1 Sicher[heit/keit/heid] ~ sicher
1 Frech[heit/keit/heid] ~ frech
2 Gelegen[heit/keit/heid] ~ gelegen
2 Bekannt[heit/keit/heid] ~ bekannt
2 Berühmt[heit/keit/heid] ~ berühmt
2 Zufrieden[heit/keit/heid] ~ zufrieden
1 Freundlich[keit/heit/keid] ~ freundlich
1 Ehrlich[keit/heit/keid] ~ ehrlich
1 Möglich[keit/heit/keid] ~ möglich
1 Wichtig[keit/heit/keid] ~ wichtig
1 Richtig[keit/heit/keid] ~ richtig
1 Ewig[keit/heit/keid] ~ ewig
2 Schwierig[keit/heit/keid] ~ schwierig
2 Fröhlich[keit/heit/keid] ~ fröhlich
2 Höflich[keit/heit/keid] ~ höflich
2 Pünktlich[keit/heit/keid] ~ pünktlich
2 Gemütlich[keit/heit/keid] ~ gemütlich
2 Wirklich[keit/heit/keid] ~ wirklich
2 Traurig[keit/heit/keid] ~ traurig
2 Fähig[keit/heit/keid] ~ fähig
2 Flüssig[keit/heit/keid] ~ flüssig
2 Tätig[keit/heit/keid] ~ tätig
2 Fertig[keit/heit/keid] ~ fertig
2 Lebendig[keit/heit/keid] ~ lebendig
2 Ähnlich[keit/heit/keid] ~ ähnlich
2 Herzlich[keit/heit/keid] ~ herzlich
2 Deutlich[keit/heit/keid] ~ deutlich
2 Dankbar[keit/heit/keid] ~ dankbar
2 Einsam[keit/heit/keid] ~ einsam
2 Langsam[keit/heit/keid] ~ langsam
2 Sparsam[keit/heit/keid] ~ sparsam
2 Wachsam[keit/heit/keid] ~ wachsam
2 Fruchtbar[keit/heit/keid] ~ fruchtbar
2 Haltbar[keit/heit/keid] ~ haltbar
3 Verlässlich[keit/heit/keid] ~ verlässlich
3 Gründlich[keit/heit/keid] ~ gründlich
3 Gültig[keit/heit/keid] ~ gültig
3 Brauchbar[keit/heit/keid] ~ brauchbar
3 Sichtbar[keit/heit/keid] ~ sichtbar
@v | Merkwort mit v
1 [V/F/W]ater
1 [V/F/W]ogel
1 [v/w]iel
1 [v/f/w]ier
1 [v/f/w]orn
1 [V/F/W]ieh
1 [V/W]olk
1 [v/w]on
1 [v/f/w]om
1 [V/F/W]ers
1 [V/W]ase
3 [V/F]eilchen
1 [V/F/W]ideo
3 No[v/f/w]ember
1 Oli[v/f/w]e
2 Kla[v/f/w]ier
2 Pul[v/f/w]er
1 Ner[v/f/w]
2 [V/F/W]ulkan
2 [V/F/W]ampir
2 [V/F/W]itamin
2 [V/F/W]okal
2 [V/F/W]illa
2 [V/F/W]eranda
3 Sil[v/f/w]ester
2 Skla[v/f/w]e
2 Lar[v/f/w]e
2 Re[v/f/w]ier
2 Pa[v/f/w]ian
3 Inter[v/f/w]iew
3 Detekti[v/f/w]
2 akti[v/f/w]
2 [V/F/W]entil
4 [V/F/W]egetarier
3 Reser[v/f/w]e
3 Kon[v/f/w]oi
3 Ser[v/f/w]ice
3 Ad[v/f/w]ent
@pf | Merkwort mit pf
2 [Pf/F]anne
1 [Pf/F/P]ote
2 [Pf/F/P]effer
1 [Pf/P]und
2 [Pf/F/P]eife
2 [Pf/F/P]laume
3 [Pf/F/P]laster
2 [Pf/F/P]arrer
1 [Pf/F/P]au
2 [Pf/F]osten
3 [Pf/F/P]ingsten
2 [Pf/F]eiler
1 Ko[pf/f/p] ~ Köpfe
1 To[pf/f] ~ Töpfe
1 Zo[pf/f/p] ~ Zöpfe
1 Kno[pf/f/p] ~ Knöpfe
1 Dam[pf/f/p] ~ Dämpfe
1 Kam[pf/f] ~ Kämpfe
1 Sum[pf/f/p] ~ Sümpfe
2 Strum[pf/f/p] ~ Strümpfe
3 Schnu[pf/f/p]en
2 Tro[pf/f]en
2 Za[pf/f/p]en
1 A[pf/f/p]el ~ Äpfel
2 Kar[pf/f/p]en
1 Rum[pf/f/p] ~ Rümpfe
2 Im[pf/f/p]ung ~ impfen
2 im[pf/f/p]en
2 hü[pf/p]en
3 schlü[pf/f/p]en
2 klo[pf/f/p]en
2 sto[pf/f/p]en
2 zu[pf/f/p]en
2 ru[pf/p]en
2 käm[pf/f/p]en ~ Kampf
2 däm[pf/f/p]en ~ Dampf
3 schim[pf/f/p]en
3 schö[pf/f/p]en
2 tu[pf/f/p]en
2 [pf/f/p]legen
3 [pf/f/p]lücken
3 [pf/f/p]lanzen
2 [pf/f/p]eifen
2 [Pf/F/P]eifer
2 [Pf/F/P]lege
2 [Pf/F/P]leger
2 [Pf/P]ahl
2 [Pf/P]orte
2 [Pf/F/P]iff
4 [Pf/F/P]ingstferien
4 [Pf/F/P]efferminze
@x | Merkwort mit x, chs und ks
1 He[x/ks/cks]e
1 Wa[chs/cks/ks]
1 se[chs/cks/ks]
2 wa[chs/cks/ks/x]en
1 A[chs/cks/ks/x]e
2 Bü[chs/cks/ks/x]e ~ Büchse
1 Da[chs/cks/ks] ~ Dachse
1 Lu[chs/cks/ks] ~ Luchse
1 O[chs/cks/ks/x]e ~ Ochsen
2 We[chs/cks/ks/x]el
3 Eide[chs/cks/ks/x]e
2 Fla[chs/cks/ks/x]
3 we[chs/cks/ks/x]eln
1 La[chs/ks] ~ Lachse
1 A[x/chs/ks/cks]t
1 Ta[x/chs/ks/cks]i
1 Te[x/chs/ks/cks]t
1 Ke[ks/chs]
2 Kle[cks/chs]
2 Kni[cks/chs]
1 Bo[x/chs/ks/cks]en
1 Fa[x/ks/cks]
1 Bo[x/chs/ks]
1 Mi[x/chs/ks/cks]er
2 Le[x/chs/ks/cks]ikon
2 Pra[x/chs/ks/cks]is
3 Wa[chs/cks/ks/x]tum
3 Dre[chs/cks/ks/x]ler
2 Ko[ks/x]
3 He[x/chs/ks/cks]entanz
2 Bo[x/chs/ks/cks]er
`;

  /* Zusätzliche glaubwürdige Fehlschreibungen ab Stufe 5 (Wort:Fehlform/Fehlform): Sie stimmen an der Übungsstelle oder weichen an einer anderen Stelle ab,
     „ä“ oder „äu“ allein verrät die Lösung also nicht. Eigene Liste, damit die Wortzeilen oben (und gespeicherte Aufgaben) unverändert bleiben. */
  const DRITTE = `
    Gläser:Gläßer Städte:Stähdte Länder:Lännder Nächte:Näschte Wälder:Wällder Schränke:Schräncke Mäntel:Männtel Plätze:Pläze Schätze:Schäze
    Kräfte:Kräffte Gräser:Gräßer Lämmer:Lämer wärmer:wärrmer länger:lännger stärker:stärcker härter:härrter schläft:schläfft wächst:wäckst
    Jäger:Jähger Händler:Hänndler Träger:Trähger Schläger:Schlähger Fänger:Fännger Kälber:Kälper Länge:Lännge Schärfe:Schärffe Pläne:Plähne
    Schäfer:Schähfer Näpfe:Näppfe Gräber:Gräper Fläche:Flähche Klänge:Klänke/Klännge Anfänge:Anfännge Schläge:Schlähge Verträge:Ferträge
    schärfer:schärffer schwächer:schwähcher Ärmel:Ärrmel Schwäche:Schwähche Ängste:Änkste/Enkste Geschäft:Geschähft Gewächs:Gewäcks
    Gefängnis:Gefängniss Ernährung:Ernärung Behälter:Behällter Verhältnis:Verhältniss Zusammenhänge:Zusamenhänge Abhänge:Aphänge Ausgänge:Außgänge
    Eingänge:Eingännge Wäsche:Wähsche Verständnis:Verständniss Bestände:Bestännde Anhänger:Anhännger Gänse:Gännse fängt:fänkt Äpfel:Äppfel trägt:träkt
    Bräute:Bräutte Häuser:Häußer Läufer:Läuffer Träume:Träumme Räuber:Räuper Käufer:Käuffer Bäuche:Bäuhche/Beusche Fäuste:Fäußte Kräuter:Kräutter
    Häuschen:Häußchen Mäuschen:Mäußchen Bäumchen:Bäummchen Verkäufer:Ferkäufer Schläuche:Schläusche Gebäude:Gebäudte Träumer:Träummer Sträuße:Sträusse
    Mäuler:Mäuller Bäuerin:Bäuherin Läufe:Läuffe räuchern:räuschern Bräuche:Bräusche Verläufe:Ferläufe Einkäufe:Einkäuffe Anläufe:Anläuffe
    Zeiträume:Zeiträumme Nebengebäude:Nebengebäudte bläulich:bläulig läuft:läufft Bäume:Bäumme
    Schild:Schilld Krebs:Kräbs halb:hallb gelb:gälb grob:grohb taub:tauhb fragt:frahgt sagt:sahgt wagt:wahgt jagt:jahgt siegt:sigt schiebt:schibt
    liebt:libt lebt:lehbt hebt:hehbt webt:wehbt lobt:lohbt glaubt:glauppt raubt:rauppt bleibt:blaibt schreibt:schraibt treibt:traibt reibt:raibt
    Schritt:Schriett Tunnel:Tunell Kommode:Komodde glatt:gladt hell:häll Knall:Gnall Männer:Menner gewinnen:gewiennen Tennis:Tenniss Kapelle:Kappelle
    beginnen:begiennen Gewitter:Gewietter Splitter:Splietter Brett:Brätt Tabelle:Tabbelle Damm:Tamm hoppeln:hobbeln Doppel:Dobbel Keller:Käller
    Zettel:Zättel Paar:Paahr Tee:Teeh Meer:Meehr Lehrer:Lährer Sahne:Saahne kühl:kühll Brief:Brieff frieren:vrieren spielen:schpielen hier:hiehr
    Wiese:Wieße Dienstag:Dienstak Spielplatz:Spielplaz Tierarzt:Tierartzt Ziel:Ziehl tief:tiev kontrollieren:kontrolieren/controllieren telefonieren:tellefonieren
    marschieren:marchieren passieren:pasieren Sessel:Sässel weiß:waiß entdecken:endecken
    Entscheidung:Entschaidung Topf:Toppf Veilchen:Veilschen verstehen:versteen Trommel:Tromell Gitarre:Gittarre Koffer:Kovfer Nummer:Nommer
    klirren:klierren knurren:gnurren schwimmen:schwiemen reparieren:repparieren trainieren:treinieren Frühstück:Frühstük diskutieren:diskuttieren
    Briefkasten:Briefkassten Kompass:Kommpass Reise:Raise Passwort:Passwordt Pforte:Pfordte Treffen:Träffen Enttäuschung:Entäuschung Mammut:Mammud`;

  /** Eine Zeile zerlegen. → { t, pre, right, wrong[], suf, beleg, w, wrongWords[] } oder wirft einen Fehler */
  function parseLine(line, g) {
    const m = /^([1-4]) ([^\[\]~]*)\[([^\[\]~]+)\]([^\[\]~]*?)(?: ~ (.+))?$/.exec(line);
    if (!m) throw new Error('Wortzeile nicht lesbar: ' + line);
    const alts = m[3].split('/');
    const pre = m[2], suf = m[4], right = alts[0], wrong = alts.slice(1);
    return {
      id: g + ':' + pre + right + suf, g, t: Number(m[1]), pre, suf, frag: right, alts: wrong,
      w: pre + right + suf, wrongWords: wrong.map((a) => pre + a + suf), beleg: m[5] || '',
    };
  }
  FD.groups = {};
  FD.all = [];
  let cur = null;
  WORDS.split('\n').forEach((raw) => {
    const line = raw.trim();
    if (!line) return;
    if (line[0] === '@') {
      const [id, title] = line.slice(1).split('|').map((s) => s.trim());
      cur = FD.groups[id] || (FD.groups[id] = { id, title, items: [] });
      return;
    }
    if (!cur) throw new Error('Wortzeile ohne Gruppe: ' + line);
    const it = parseLine(line, cur.id);
    cur.items.push(it);
    FD.all.push(it);
  });
  FD.parseLine = parseLine;
  FD.dritte = new Map(DRITTE.trim().split(/\s+/).map((x) => { const [w, f] = x.split(':'); return [w, f.split('/')]; }));
})();
