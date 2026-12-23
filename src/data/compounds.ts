// 拆词 (游戏设计 十): the compound nouns that can be cut in two, every one of them read by hand (1.0.109).
//
// Straßen|bahn=Straße: cut where the | stands; behind = the front part as the dictionary has it (more than one: the first
// is shown, the others count too). Without = the front is a word as it stands (Haus|tür). Both parts have to be words of
// their own that the noun is really made of. So no prefixes (Ver|lust, Ent|scheidung), no suffixes (Freund|schaft), no
// words that merely sit inside another (Kapi|tal, Haus|arrest is no Hausar|rest), none that only look like one (Maulwurf,
// Leinwand, Beispiel), and none whose hyphen gives the cut away (EC-Karte). A noun that is not here can't be cut: add it
// here when a new one can.
// test/split109.test.ts checks that every line is a word of the game.

const CUTS = `
Ab|bruch=ab Ab|druck=ab Abend|essen Ab|fahrt=ab Ab|fall=ab Ab|flug=ab Ab|gabe=ab Ab|gang=ab Ab|grund=ab
Ab|rechnung=ab Ab|satz=ab Ab|schaum=ab Ab|schluss=ab Ab|sender=ab Ab|sicht=ab Ab|stand=ab Ab|stimmung=ab Ab|sturz=ab
Ab|zeichen=ab Ab|zug=ab Alarm|anlage Alb|traum All|tag=all Alt|glas=alt Alt|papier=alt Alt|stadt=alt Amts|zeit=Amt
An|bau=an An|blick=an An|fall=an An|fang=an An|flug=an An|forderung=an An|frage=an An|führer=an An|gabe=an
An|gebot=an An|gewohnheit=an An|griff=an Anhalts|punkt=Anhalt An|hang=an An|klage=an An|kündigung=an An|lage=an
An|leitung=an An|meldung=an An|ordnung=an An|ruf=an An|satz=an An|schein=an An|schlag=an An|schluss=an
An|schreiben=an An|sicht=an An|sprache=an An|spruch=an An|stand=an An|stellung=an An|teil=an An|wendung=an
An|zahl=an An|zahlung=an An|zeichen=an An|zug=an Arbeit|geber Arbeit|nehmer Arbeits|amt=Arbeit Arbeits|kraft=Arbeit
Arbeits|markt=Arbeit Arbeits|platz=Arbeit Arbeits|tag=Arbeit Arbeits|vertrag=Arbeit Arbeits|zeit=Arbeit
Arbeits|zimmer=Arbeit Arm|band Asyl|bewerber Atem|zug Atom|bombe Auf|bau=auf Aufenthalts|erlaubnis=Aufenthalt
Aufenthalts|ort=Aufenthalt Aufenthalts|titel=Aufenthalt Auf|fassung=auf Auf|forderung=auf Auf|führung=auf
Auf|gabe=auf Auf|kleber=auf Auf|lage=auf Auf|lösung=auf Auf|ruf=auf Auf|satz=auf Auf|schrei=auf Auf|sicht=auf
Aufsichts|rat=Aufsicht Auf|stellung=auf Auftrag|geber Auf|tritt=auf Auf|zeichnung=auf Auf|zug=auf Augen|blick=Auge
Augen|braue=Auge Augen|zeuge=Auge Aus|bau=aus Aus|bildung=aus Aus|blick=aus Aus|bruch=aus Aus|dauer=aus
Aus|druck=aus Aus|fahrt=aus Aus|fall=aus Aus|flug=aus Aus|führung=aus Aus|gabe=aus Aus|gang=aus
Ausgangs|punkt=Ausgang Aus|land=aus Ausländer|behörde Aus|maß=aus Aus|richtung=aus Aus|schau=aus Aus|schlag=aus
Aus|schnitt=aus Aus|schuss=aus Aus|sicht=aus Aus|sprache=aus Aus|stellung=aus Aus|strahlung=aus Aus|tausch=aus
Aus|übung=aus Aus|wahl=aus Aus|weg=aus Aus|wirkung=aus Aus|zeichnung=aus Aus|zeit=aus Aus|zug=aus Auto|bahn
Auto|fahrer Auto|unfall
Back|ofen=backen Bade|wanne=baden/Bad Bade|zimmer=Bad/baden Bahn|hof Bahn|steig Bank|konto Bar|geld=bar
Bau|arbeiten=Bau/bauen Bauch|schmerzen Bauern|hof=Bauer Baum|wolle Bau|stelle=Bau/bauen Bei|fall=bei Bei|hilfe=bei
Bei|leid=bei Bericht|erstattung Bestand|teil Bewusst|sein=bewusst Bild|schirm Bio|müll Blei|stift Blick|winkel
Blöd|sinn=blöd Blut|druck Böse|wicht=böse Brand|stiftung Brief|kasten Brief|marke Brief|tasche Brief|träger
Buch|halter Buch|haltung Buch|handlung Bundes|kanzler=Bund Bundes|land=Bund Bundes|regierung=Bund
Bundes|republik=Bund Bundes|staat=Bund Bundes|tag=Bund Bundes|wehr=Bund Bürger|amt Bürger|krieg Bürger|meister
Bürger|meisterin Bus|fahrer Bus|haltestelle
Chef|redakteur
Dach|boden Da|sein=da Daten|bank Daten|schutz Denk|mal=denken Deutsch|kurs Dienst|leistung Donners|tag=Donner
Doppel|zimmer=Doppel/doppelt Dorf|bewohner Dreh|arbeiten=drehen Dreh|buch=drehen Dumm|kopf=dumm Durch|bruch=durch
Durch|fall=durch Durch|führung=durch Durch|gang=durch Durch|schnitt=durch
Edel|stein=edel Ehe|frau Ehe|mann Ehe|paar Ehr|geiz=Ehre Eifer|sucht Ein|blick=ein Ein|bruch=ein
Ein|druck=ein Ein|fahrt=ein Ein|fall=ein Ein|fluss=ein Ein|führung=ein Ein|gang=ein Ein|griff=ein Ein|horn=ein
Ein|kauf=ein Einkaufs|wagen=Einkauf Einkaufs|zentrum=Einkauf Ein|klang=ein Ein|ladung=ein Ein|leitung=ein
Ein|richtung=ein Ein|satz=ein Ein|schätzung=ein Ein|sicht=ein Ein|spruch=ein Ein|stellung=ein Ein|tritt=ein
Eintritts|karte=Eintritt Ein|verständnis=ein Ein|wanderer=ein Einzel|fall=einzeln Einzel|handel=einzeln
Einzel|zimmer=einzeln Ein|zug=ein Eis|bär Eisen|bahn Eis|hockey Eltern|teil Enkel|kind Erd|beben=Erde Erd|beere=Erde
Erd|geschoss=Erde Erd|nuss=Erde Ersatz|teil
Fach|arzt Fach|mann Fahr|gast=fahren Fahr|karte=fahren Fahr|plan=fahren Fahr|rad=fahren Fahr|stuhl=fahren
Fahr|zeug=fahren Familien|mitglied=Familie Familien|name=Familie Feier|abend=Feier/feiern Feier|tag=Feier/feiern
Fern|bedienung=fern Fest|land=fest Fest|platte=fest Fest|stellung=fest Feuer|wehr Feuerwehr|mann Feuer|werk
Feuer|zeug Finanz|amt=Finanzen Finanz|minister=Finanzen Finger|abdruck Finger|nagel Fitness|studio Floh|markt
Flug|gesellschaft Flug|hafen Flug|platz Flug|zeug Fort|schritt=fort Frauen|arzt=Frau Frei|gabe=frei Frei|raum=frei
Freitag|abend Frei|zeit=frei Fremd|sprache=fremd Früh|jahr=früh Früh|stück=früh Führer|schein Führungs|kraft=Führung
Fund|büro Funk|gerät=Funk/funken Für|sorge=für Fuß|ball Fuß|boden Fußgänger|zone
Gänse|haut=Gans Gäste|zimmer=Gast Gast|freundschaft Gast|geber Gast|haus Geburts|datum=Geburt Geburts|ort=Geburt
Geburts|tag=Geburt Gegen|leistung=gegen Gegen|satz=gegen Gegen|stand=gegen Gegen|teil=gegen Gegen|zug=gegen
Gehalts|abrechnung=Gehalt Geheim|dienst=geheim Geld|automat Geld|beutel Geld|strafe Gemeinde|rat General|sekretär
Gerichts|hof=Gericht Gerichts|saal=Gericht Geschäfts|führer=Geschäft Geschäfts|mann=Geschäft
Geschäfts|partner=Geschäft Gesichts|ausdruck=Gesicht Giro|konto Gleich|gewicht=gleich Glücks|spiel=Glück
Glück|wunsch Glüh|birne=glühen Gottes|dienst=Gott Grab|stein Groß|eltern=groß Groß|mutter=groß Groß|stadt=groß
Groß|teil=groß Groß|vater=groß Grund|gesetz Grund|lage Grund|satz Grund|schule Grund|stück Gut|schein=gut
Haft|befehl Haftpflicht|versicherung Halb|finale=halb Halb|insel=halb Halb|zeit=halb Hals|schmerzen
Halte|stelle=halten Hand|buch Hand|gelenk Hand|schellen Hand|schrift Hand|schuh Hand|tasche Hand|tuch Hand|werk
Handy|vertrag Haupt|bahnhof Haupt|quartier Haupt|rolle Haupt|sache Haupt|stadt Haupt|straße Haus|arbeit Haus|arrest
Haus|arzt Haus|aufgabe Haus|frau Haus|halt Haus|meister Haus|nummer Hausrat|versicherung Haus|tier Haus|tür
Haut|farbe Heilig|abend=heilig Heil|mittel=heilen Heimat|land Heimat|stadt Heim|weg=heim Heraus|forderung=heraus
Her|stellung=her Herz|infarkt Herz|schlag Hin|blick=hin Hin|gabe=hin Hin|richtung=hin Hin|sicht=hin
Hinter|grund=hinter Hinter|kopf=hinter Hinter|tür=hinter Hoch|haus=hoch Hoch|schule=hoch Hoch|zeit=hoch
Hochzeits|tag=Hochzeit Höhe|punkt Hotel|zimmer Hub|schrauber
Immun|system=immun Impf|stoff=impfen Infra|struktur Innen|minister=innen Innen|stadt=innen
Integrations|kurs=Integration
Jahr|buch Jahres|tag=Jahr Jahres|zeit=Jahr Jahr|gang Jahr|hundert Jahr|tausend Job|center Jugend|amt Jung|frau=jung
Justiz|ministerium
Kalt|miete=kalt Kamera|mann Kassen|bon=Kasse Kauf|haus=kaufen/Kauf Kauf|mann=kaufen/Kauf Kau|gummi=kauen
Kenn|zeichen=kennen Kilo|gramm Kilo|meter Kinder|arzt=Kind Kinder|garten=Kind Kinder|spiel=Kind Kinder|wagen=Kind
Kinder|zimmer=Kind Klar|text=klar Klassen|zimmer=Klasse Klein|geld=klein Klein|kind=klein Klein|stadt=klein
Klima|anlage Klima|wandel Koffer|raum König|reich Konto|auszug Kopf|hörer Kopf|schmerzen Kopf|tuch Körper|teil
Körper|verletzung Kraft|werk Kranken|haus=Kranke/krank Kranken|kasse=Kranke/krank Kranken|pfleger=Kranke/krank
Kranken|schwester=Kranke/krank Kranken|versicherung=Kranke/krank Kranken|wagen=Kranke/krank Krank|meldung=krank
Kredit|karte Kreis|lauf Kreuz|fahrt=kreuzen/Kreuz Kreuz|zug Kühl|schrank=kühlen/kühl Kunden|nummer=Kunde
Kunden|service=Kunde Kunst|werk Küsten|wache=Küste
Lade|gerät=laden Laden|schluss Lager|haus=Lager/lagern Land|karte Land|kreis Lands|mann=Land Land|tag
Land|wirtschaft Lange|weile=lange/lang Last|schrift Last|wagen Lauf|bahn=laufen/Lauf Laut|sprecher=laut
Lebens|form=Leben Lebens|gefahr=Leben Lebens|jahr=Leben Lebens|lauf=Leben Lebens|mittel=Leben Lebens|raum=Leben
Lebens|stil=Leben Lebens|unterhalt=Leben Lebens|versicherung=Leben Lebens|weise=Leben Lebens|zeit=Leben
Lebe|wesen=leben Lehr|buch=lehren/Lehre Leitungs|wasser=Leitung Lenk|rad=lenken Leucht|turm=leuchten Licht|jahr
Liebes|geschichte=Liebe Liefer|wagen=liefern Lippen|stift=Lippe Löse|geld=lösen Luft|angriff Luft|waffe
Mahl|zeit Markt|platz Meister|werk Menschen|leben=Mensch Menschen|recht=Mensch Merk|mal=merken
Miet|vertrag=Miete/mieten Mikro|welle Milli|meter Mindest|lohn=mindeste Mini|job Minister|präsident Mit|arbeit=mit
Mit|arbeiter=mit Mit|arbeiterin=mit Mit|bewohner=mit Mit|bewohnerin=mit Mit|bürger=mit Mit|gefühl=mit Mit|glied=mit
Mit|leid=mit Mit|mensch=mit Mittag|essen Mittags|pause=Mittag Mittel|alter Mittel|meer Mittel|punkt
Monats|karte=Monat Mord|fall Motor|rad Müll|eimer Müll|tonne Müll|trennung
Nach|folge=nach Nach|forschung=nach Nach|frage=nach Nach|hilfe=nach Nach|mittag=nach Nach|name=nach Nach|schub=nach
Nach|teil=nach Nach|tisch=nach Nacht|schicht Nach|wuchs=nach Nahrungs|mittel=Nahrung Natur|wissenschaft
Neben|kosten=neben Neben|wirkung=neben Netz|werk Neu|anfang=neu Neu|bau=neu Neu|gier=neu Nieder|lage=nieder Not|arzt
Not|aufnahme Not|fall Notiz|buch Not|ruf Not|wehr Nummern|schild=Nummer
Ober|fläche=obere Ober|schenkel=obere Öffnungs|zeit=Öffnung Öffnungs|zeiten=Öffnung Ohr|ring Ost|küste=Osten
Ost|see=Osten
Papier|kram Park|haus=parken/Park Park|platz=parken/Park Pass|wort Personal|ausweis Pfad|finder Pfann|kuchen=Pfanne
Pflege|heim=Pflege/pflegen Platt|form=platt Polizei|beamte Post|karte Premier|minister Prepaid|karte
Presse|konferenz Presse|mitteilung Privat|leben=privat Privat|sphäre=privat Probe|zeit=Probe/proben Putz|frau=putzen
Quadrat|meter
Rad|fahrer Rad|weg Rat|geber Rat|haus Rat|schlag Raub|überfall Raum|schiff Rechts|anwalt=Recht Regen|bogen
Regen|schirm Reich|weite=reichen Reihen|folge=Reihe Reise|pass=Reise/reisen Rest|müll Rettungs|wagen=Rettung
Richt|linie=richten Rind|fleisch Rock|musik Rollen|spiel=Rolle Roll|stuhl=rollen/Rolle Rot|wein=rot
Rück|gang=Rück/zurück Ruck|sack=Rücken Rück|schlag=Rück/zurück Rück|seite=Rück/Rücken Rück|sicht=Rück/zurück
Rück|stand=Rück/zurück Rück|tritt=Rück/zurück Rück|weg=Rück/zurück Rück|zug=Rück/zurück Ruhe|stand Rund|funk=rund
Rundfunk|beitrag
Sack|gasse Samstag|abend Sauer|stoff=sauer Scharf|schütze=scharf Schau|platz=schauen/Schau Schau|spiel=schauen/Schau
Schau|spieler=schauen/Schau Schau|spielerin=schauen/Schau Schein|werfer Schild|kröte Schlacht|feld
Schlaf|zimmer=schlafen/Schlaf Schlag|anfall=Schlag/schlagen Schlag|zeile=Schlag/schlagen Schlag|zeug=schlagen/Schlag
Schluss|folgerung Schmerz|mittel Schreib|tisch=schreiben Schuld|gefühl Schul|jahr=Schule Schul|zeit=Schule
Schwach|sinn=schwach Schwach|stelle=schwach Schwarz|fahren=schwarz Schweine|fleisch=Schwein Schwer|kraft=schwer
Schwer|punkt=schwer Schwieger|mutter Schwieger|sohn Schwieger|vater Schwimm|bad=schwimmen See|mann Sehn|sucht=sehnen
Selbst|bewusstsein=selbst Selbst|mord=selbst Selbst|vertrauen=selbst Sicherheits|dienst=Sicherheit Sicht|weise
Sommer|ferien Sonder|angebot Sonnen|aufgang=Sonne Sonnen|brille=Sonne Sonnen|licht=Sonne
Sonnen|schein=Sonne Sonnen|untergang=Sonne Sonn|tag=Sonne Sorge|recht=Sorge/sorgen Sowjet|union
Sozial|versicherung=sozial Spar|kasse=sparen Spazier|gang=spazieren Speise|karte Spiel|feld=Spiel/spielen
Spiel|platz=spielen/Spiel Spiel|raum=Spiel/spielen Spiel|zeit=Spiel/spielen Spiel|zeug=spielen/Spiel
Spitz|name=spitz Sport|art Sprach|kurs=Sprache Sprech|stunde=sprechen Spreng|stoff=sprengen Spül|maschine=spülen
Staats|anwalt=Staat Staats|bürger=Staat Staats|sekretär=Staat Stadt|rat Stadt|teil Stand|ort Stand|punkt
Staub|sauger Steck|dose=stecken Stell|vertreter=Stelle Steuer|erklärung Steuer|nummer Steuer|zahler Stich|wort
Stief|vater Still|stand=still Stock|werk Straf|tat=Strafe/strafen Straf|zettel=Strafe/strafen Straßen|bahn=Straße
Straßen|verkehr=Straße Streich|holz=streichen Streit|kräfte=Streit/streiten Strom|ausfall Strumpf|hose
Studenten|ausweis=Student Stütz|punkt=stützen/Stütze Süd|westen=Süden Super|held Super|markt Super|star
Tage|buch=Tag Tages|licht=Tag Tages|ordnung=Tag Tages|zeitung=Tag Tank|stelle=tanken/Tank Taschen|geld=Tasche
Taschen|lampe=Tasche Taschen|tuch=Tasche Tat|ort Tat|sache Taxi|fahrer Teil|nehmer Teil|zeit Telefon|nummer
Theater|stück Tier|arzt Tier|heim Titel|seite Todes|fall=Tod Todes|strafe=Tod Todes|ursache=Tod
Toiletten|papier=Toilette Treff|punkt=treffen Treib|stoff=treiben Treppen|haus=Treppe Trieb|werk Trink|geld=trinken
Trink|wasser=trinken Turn|halle=turnen Über|blick=über Über|dosis=über Über|gabe=über Über|gang=über Über|griff=über
Über|prüfung=über Über|rest=über Über|schrift=über Über|sicht=über Über|stunde=über Überwachungs|kamera=Überwachung
Uhr|zeit Um|bau=um Um|fang=um Um|feld=um Um|frage=um Um|gang=um Umkleide|kabine=umkleiden Um|kreis=um Um|satz=um
Um|schlag=um Um|stand=um Um|stellung=um Um|welt=um Umwelt|schutz Um|zug=um Unter|gang=unter Unter|grund=unter
Unter|hose=unter Unter|schrift=unter Unter|titel=unter Unter|wäsche=unter Unter|welt=unter
Valentins|tag=Valentin Vater|land Verkehrs|unfall=Verkehr Versicherten|karte=Versicherte/versichert
Verteidigungs|ministerium=Verteidigung Video|spiel Viel|zahl=viel Visiten|karte=Visite Vize|präsident
Voll|macht=voll Voll|mond=voll Voll|treffer=voll Voll|zeit=voll Vor|bild=vor Vorder|grund=vordere Vor|fall=vor
Vor|führung=vor Vor|gang=vor Vorgehens|weise=Vorgehen Vor|geschichte=vor Vor|hang=vor Vor|lage=vor Vor|lesung=vor
Vor|liebe=vor Vor|mittag=vor Vor|name=vor Vor|ort=vor Vor|rang=vor Vor|rat=vor Vor|satz=vor Vor|schlag=vor
Vor|schrift=vor Vor|sicht=vor Vor|sitz=vor Vor|sprung=vor Vor|stand=vor Vor|stellung=vor
Vorstellungs|gespräch=Vorstellung Vor|teil=vor Vor|urteil=vor Vor|wurf=vor Vor|zug=vor
Wach|mann=Wache/wachen Waffen|stillstand=Waffe Wahl|kampf=Wahl/wählen Wahl|recht=Wahl/wählen Waisen|haus=Waise
Warm|miete=warm Warte|zeit=warten Warte|zimmer=warten Wasch|maschine=waschen Wasser|fall Web|seite
Weihnachts|geschenk=Weihnachten/Weihnacht Weihnachts|mann=Weihnachten/Weihnacht Wein|berg Weiter|bildung=weiter
Welt|all Welt|krieg Welt|meister Welt|meisterschaft Welt|raum Werbe|spot=werben Werk|student Werk|zeug
Wert|schätzung Wett|kampf=Wette/wetten Wider|spruch=wider Wider|stand=wider Wieder|sehen=wieder Wild|schwein=wild
Wirbel|säule Wochen|ende=Woche Wohl|stand=wohl Wohn|haus=wohnen Wohn|ort=wohnen Wohn|raum=wohnen Wohn|sitz=wohnen
Wohnungs|suche=Wohnung Wohn|wagen=wohnen Wohn|zimmer=wohnen Wörter|buch=Wort
Zahn|arzt Zahn|bürste Zahn|pasta Zeit|alter Zeit|plan Zeit|punkt Zeit|raum Zeit|reise Zeit|schrift
Zeit|verschwendung Zenti|meter Zeugen|aussage=Zeuge Ziel|gruppe Zimmer|mann Zu|fall=zu Zu|flucht=zu Zu|gabe=zu
Zu|gang=zu Zu|griff=zu Zu|hörer=zu Zu|neigung=zu Zusammen|arbeit=zusammen Zusammen|bruch=zusammen
Zusammen|fassung=zusammen Zusammen|hang=zusammen Zusammen|leben=zusammen Zu|satz=zu Zu|stand=zu Zu|stimmung=zu
Zu|tat=zu Zwischen|fall=zwischen Zwischen|zeit=zwischen
`;

export interface Compound {
  /** What may stand in front, the form to show first: the dictionary form(s) and the way it stands in the word. */
  fronts: string[];
  back: string;
}

export const COMPOUNDS: Record<string, Compound> = Object.fromEntries(
  CUTS.trim().split(/\s+/).map((x): [string, Compound] => {
    const [cut, dict] = x.split('=');
    const [front, back] = cut.split('|');
    return [front + back, { fronts: [...new Set([...(dict?.split('/') ?? []), front])], back: back[0].toUpperCase() + back.slice(1) }];
  }),
);
