// Offline collocations for adjective drills. Each row lists preferred stems
// first, then acceptable alternatives. Unlisted pairs are excluded. Stems
// take the regular table endings directly (e.g. mild + es, weich + en).
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Etudes.adjectiveContexts = factory();
})(globalThis, function () {
  'use strict';

  const entries = new Map();
  const personalItems = new Set('Haarspange Kontaktlinse Zahnbürste Haarbürste Kamm Rasierapparat Brille Sonnenbrille Slip Unterhose Unterhemd Nachthemd Schlafanzug Strumpfhose Badehose Bikini Badeanzug'.split(' '));
  const wornInPairs = new Set('Schuh Turnschuh Stiefel Sandale Handschuh Socke'.split(' '));
  // Some distinctions only make sense in comparison (mein älterer Bruder).
  // An empty comparison list keeps a noun in ordinary practice only.
  function group(context, nouns, preferred, acceptable, comparison) {
    const entry = { context, preferred: preferred.split(' '), acceptable: acceptable.split(' ') };
    if (comparison !== undefined) entry.comparison = comparison.split(' ').filter(Boolean);
    for (const lemma of nouns.split(' ')) {
      if (entries.has(lemma)) throw new Error('Duplicate adjective profile for ' + lemma);
      entries.set(lemma, entry);
    }
  }

  group('people', 'Mann Frau Herr Person Mensch Leute Gast', 'freundlich nett', 'jung hilfsbereit', 'jung alt');
  group('people', 'Typ', 'nett lustig', 'jung freundlich', 'jung alt');
  group('people', 'Krankenschwester Lehrer Lehrerin Kollege Kollegin Student', 'freundlich hilfsbereit', 'jung nett', 'jung alt');
  group('widowed', 'Witwe Witwer', 'jung alt', 'alleinstehend', '');
  group('people', 'Nachbar', 'freundlich nett', 'hilfsbereit');
  group('people', 'Fahrgast', 'freundlich müde', 'jung', 'jung alt');
  group('people', 'Ober', 'freundlich aufmerksam', 'jung', 'jung alt');
  group('people', 'Königin', 'jung beliebt', 'berühmt', 'jung alt');
  group('people', 'Braut Bräutigam', 'glücklich jung', 'nervös', '');
  group('people', 'Freund Freundin', 'gut nett', 'lustig', 'gut alt');
  group('family', 'Eltern Großeltern Schwiegereltern Mutter Vater Großmutter Großvater Mama Opa Oma Schwiegervater Schwiegermutter', 'lieb fürsorglich', 'nett', '');
  group('family', 'Ehemann Ehefrau Schwiegersohn Schwiegertochter', 'nett hilfsbereit', 'freundlich', '');
  group('family', 'Onkel Tante Schwager Schwägerin', 'nett hilfsbereit', 'freundlich', 'jung alt');
  group('family', 'Sohn Tochter Bruder Schwester Cousin Cousine Geschwister Neffe Nichte Enkelkind Enkel Enkelin', 'jung lustig', 'klug', 'jung alt');
  group('child', 'Zwilling', 'klein neugierig', 'lustig', 'jung alt');
  group('child', 'Junge', 'klein neugierig', 'lustig klug', 'klein groß alt');
  group('child', 'Mädchen Kind', 'klein neugierig', 'lustig klug', 'klein jung alt');
  group('child', 'Baby', 'klein süß', 'fröhlich', 'klein jung');
  group('animal', 'Hund Vogel Katze Maus Pferd Tier', 'klein jung', 'schwarz weiß');
  group('animal', 'Kuh Rind Stier Schwein Schaf Ziege Kaninchen Ente Löwe Elefant Affe', 'jung alt', 'kräftig');
  group('animal', 'Kalb', 'klein neugeboren', 'kräftig', 'klein groß');
  group('animal', 'Schlange Insekt', 'klein groß', 'selten');

  group('clothes', 'Mantel Jacke Pullover Mütze Handschuh', 'warm weich', 'neu blau', 'warm weich');
  group('clothes', 'Hose Jeans Kleid Rock Bluse Hemd Anzug', 'neu blau', 'schön schwarz', 'bequem schön');
  group('laundry', 'Socke Schlafanzug Nachthemd Slip Unterhose Unterhemd Strumpfhose', 'weich bequem', 'neu weiß', 'weich bequem');
  group('clothes', 'Badeanzug Bikini Badehose', 'neu bunt', 'blau schwarz', 'schön bequem');
  group('clothes', 'Regenjacke', 'wasserdicht leicht', 'neu gelb', 'leicht');
  group('clothes', 'Schuh Turnschuh Stiefel Sandale', 'bequem neu', 'schwarz leicht', 'bequem leicht');
  group('clothes', 'Hut Krawatte Kopftuch Gürtel', 'schwarz neu', 'schön blau', 'schön');
  group('accessory', 'Portemonnaie Geldbörse Handtasche Tasche', 'klein schwarz', 'neu praktisch', 'klein groß');
  group('accessory', 'Regenschirm Schirm Stock', 'stabil leicht', 'neu schwarz', 'stabil leicht');
  group('accessory', 'Ring Ohrring Halskette Kette Armband', 'golden schön', 'neu schlicht', 'schön');
  group('jewellery', 'Schmuck Modeschmuck', 'schön auffällig', 'neu', 'schön billig');
  group('accessory', 'Armbanduhr Uhr', 'neu elegant', 'schön', 'schön alt');
  group('accessory', 'Brille Sonnenbrille', 'neu leicht', 'modern', 'leicht modern');
  group('hair', 'Haarspange', 'klein bunt', 'neu', 'groß klein');
  group('accessory', 'Kontaktlinse', 'weich neu', 'farbig', '');
  group('care', 'Duschgel Shampoo Seife', 'mild hautfreundlich', 'neu', 'mild');
  group('care', 'Creme', 'reichhaltig mild', 'neu', 'mild');
  group('care', 'Zahnpasta Zahncreme', 'mild fluoridhaltig', 'neu', 'mild');
  group('care', 'Parfum Parfüm', 'frisch blumig', 'neu', 'leicht');
  group('supply', 'Toilettenpapier Taschentuch', 'weich weiß', 'neu', 'weich');
  group('grooming', 'Kamm', 'klein neu', 'praktisch', 'klein');
  group('personal', 'Haarbürste Bürste', 'klein neu', 'praktisch', 'groß klein');
  group('personal', 'Zahnbürste', 'elektrisch neu', 'praktisch', 'weich');
  group('personal', 'Rasierapparat', 'elektrisch neu', 'praktisch', 'gut');

  group('office', 'Schreibtisch Tisch Schrank Abfallkorb', 'groß neu', 'klein praktisch', 'groß klein');
  group('bin', 'Abfalleimer Mülleimer Mülltonne', 'groß klein', 'grau neu', 'groß klein');
  group('office', 'Stuhl Bürostuhl Sofa', 'bequem neu', 'modern', 'bequem');
  group('device', 'Kopierer Computer Handy Lampe', 'neu modern', 'praktisch');
  group('document', 'Fotokopie Kopie', 'wichtig vertraulich', 'alt', '');
  group('document', 'Unterlagen', 'wichtig vertraulich', 'alt', 'wichtig alt');
  group('note', 'Notiz', 'kurz handschriftlich', 'wichtig persönlich');
  group('document', 'Zettel', 'klein handgeschrieben', 'gelb');
  group('document', 'Buch', 'spannend neu', 'alt');
  group('calendar', 'Kalender Terminkalender', 'neu groß', 'alt', 'groß alt');
  group('paper', 'Papier Blatt', 'weiß dünn', 'gelb');
  group('accessory', 'Kugelschreiber Kuli', 'blau schwarz', 'neu', 'dünn');
  group('pencil', 'Bleistift', 'kurz weich', 'stumpf neu', 'kurz weich');
  group('envelope', 'Briefumschlag Kuvert', 'weiß braun', 'groß klein', 'groß klein');
  group('tin', 'Büchse', 'klein groß', 'rund', 'groß klein');
  group('matches', 'Zünder Zündholz', 'trocken feucht', 'nass', '');
  group('picture', 'Bild', 'schön bunt', 'alt');
  group('vehicle', 'Auto Wagen Hybridauto Fahrzeug Motorrad Fahrrad', 'neu schnell', 'modern rot');
  group('vehicle', 'Lastwagen Lastkraftwagen Lieferwagen Wohnwagen Laster', 'groß neu', 'schwer weiß');
  group('taxi', 'Taxi', 'gelb neu', 'weiß');

  group('furniture', 'Möbelstück Kleiderschrank Regal', 'groß neu', 'alt');
  group('furniture', 'Sessel Fauteuil Bett', 'bequem neu', 'groß');
  group('fabric', 'Decke Kissen Handtuch', 'weich frisch', 'weiß', 'weich groß');
  group('fabric', 'Teppich', 'weich bunt', 'groß');
  group('light', 'Licht', 'hell warm', 'gedämpft', 'warm');
  group('fixture', 'Dusche Badewanne Wasserhahn Schloss', 'neu alt', 'modern');
  group('accessory', 'Schlüssel Feuerzeug', 'klein neu', 'alt');
  group('appliance', 'Kühlschrank Kaffeemaschine Herd Spülmaschine Waschmaschine Klimaanlage', 'modern neu', 'alt');
  group('dishes', 'Topf Schüssel Teller Tasse Untertasse Glas', 'groß klein', 'sauber');
  group('dishes', 'Gabel Messer Löffel Teelöffel', 'sauber klein', 'silbern');
  group('personal', 'Föhn', 'neu klein', 'praktisch');
  group('accessory', 'Wecker', 'neu alt', 'klein');
  group('fixture', 'Spiegel', 'groß rund', 'neu');
  group('furniture', 'Kiste Kasten', 'groß klein', 'neu');
  group('transit', 'Straßenbahn Bahn Bus Zug', 'voll leer', 'modern', 'schnell modern');
  group('aircraft', 'Flugzeug Hubschrauber', 'groß klein', 'modern', 'schnell groß');
  group('boat', 'Schiff Boot Fähre', 'groß klein', 'neu');
  group('document', 'Brief Postkarte Schreiben', 'kurz handgeschrieben', 'persönlich', 'kurz alt');
  group('document', 'Karte', 'alt neu', 'klein', 'alt');
  group('post', 'Päckchen Paket', 'klein schwer', 'leicht');
  group('post', 'Einschreiben', 'wichtig dringend', 'vertraulich');
  group('stamp', 'Briefmarke', 'selten alt', 'wertvoll', 'alt');
  group('device', 'Festplatte Laufwerk Drucker Bildschirm Monitor Rechner Tastatur', 'neu alt', 'modern');
  group('key', 'Taste', 'groß klein', 'rot');

  group('patience', 'Geduld', 'groß enorm', 'unglaublich');
  group('courage', 'Mut', 'groß erstaunlich', 'ungewöhnlich');
  group('honesty', 'Ehrlichkeit', 'absolut schonungslos', 'bemerkenswert');
  group('humour', 'Humor', 'trocken fein', 'schwarz');
  group('curiosity', 'Neugierde Neugier', 'groß kindlich', 'unbändig');
  group('confidence', 'Selbstbewusstsein', 'gesund neu', 'groß');
  group('spontaneity', 'Spontaneität', 'groß erfrischend', 'ungewöhnlich');
  group('passion', 'Leidenschaft', 'groß echt', 'tief');
  group('reason', 'Vernunft', 'gesund rein', 'praktisch', '');
  group('pride', 'Stolz', 'berechtigt groß', 'still');
  group('pity', 'Mitleid', 'tief aufrichtig', 'echt');
  group('trust', 'Vertrauen', 'tief uneingeschränkt', 'groß');
  group('suspicion', 'Misstrauen', 'tief groß', 'gesund');
  group('knowledge', 'Wissen', 'fundiert umfangreich', 'neu', 'tief');
  group('understanding', 'Verständnis', 'groß tief', 'echt');
  group('respect', 'Respekt', 'groß tief', 'echt');
  group('love', 'Liebe', 'tief groß', 'echt');
  group('energy', 'Energie', 'neu frisch', 'positiv', '');
  group('interest', 'Interesse', 'groß echt', 'stark');
  group('talent', 'Talent', 'groß musikalisch', 'außergewöhnlich');

  group('drink', 'Kaffee Tee Espresso Milchkaffee', 'stark heiß', 'frisch', 'stark gut');
  group('drink', 'Saft Wasser Bier Milch Mineralwasser Sprudel Buttermilch', 'kalt frisch', 'kühl', 'kalt frisch');
  group('drink', 'Getränk Eistee Limonade Zitronenlimonade Orangenlimonade Erfrischungsgetränk Drink', 'kühl süß', 'kalt');
  group('drink', 'Kakao', 'heiß süß', 'warm');
  group('drink', 'Wein Rotwein Weißwein Rosé Apfelwein Sekt', 'trocken fruchtig', 'gut', 'gut mild');
  group('ingredient', 'Alkohol', 'rein hochprozentig', 'stark', '');
  group('ingredient', 'Eiswürfel', 'klein groß', 'klar');
  group('ingredient', 'Salz Zucker Mehl', 'fein weiß', 'grob', 'fein');
  group('ingredient', 'Pfeffer Senf Ketchup', 'scharf würzig', 'mild', 'mild scharf');
  group('ingredient', 'Essig Öl Honig', 'mild aromatisch', 'hochwertig', 'mild gut');
  group('ingredient', 'Gewürz Kräuter Basilikum Knoblauch', 'frisch aromatisch', 'getrocknet');
  group('ingredient', 'Marmelade Konfitüre', 'fruchtig hausgemacht', 'süß');
  group('ingredient', 'Ei Eiweiß', 'frisch kalt', 'roh', 'frisch');
  group('ingredient', 'Butter Margarine', 'weich kalt', 'frisch');
  group('ingredient', 'Rahm Joghurt Quark Frischkäse', 'cremig mild', 'fettreich', 'mild');
  group('ingredient', 'Nudeln Reis', 'gekocht heiß', 'kalt', '');
  group('ingredient', 'Soja Tofu', 'heimisch regional', 'importiert', '');
  group('seed', 'Erbse Bohne Kichererbse Hülsenfrucht', 'klein groß', 'getrocknet');
  group('ingredient', 'Kohl Spinat Mais Sauerkraut', 'frisch gekocht', 'regional');
  group('produce', 'Obst', 'frisch reif', 'süß');
  group('produce', 'Gemüse Salat', 'frisch knackig', 'grün');
  group('produce', 'Mohrrübe Möhre Karotte Gurke Zwiebel Aubergine Zucchini Schwammerl', 'frisch klein', 'groß');
  group('produce', 'Apfel Birne Orange Pfirsich Pflaume Erdbeere Kirsche Traube Frucht Banane Ananas Melone Honigmelone Wassermelone', 'reif süß', 'saftig');
  group('produce', 'Zitrone Limone', 'frisch saftig', 'reif');
  group('produce', 'Olive', 'grün schwarz', 'groß', 'groß');
  group('produce', 'Nuss Erdnuss Walnuss Mandel', 'geröstet ganz', 'klein', 'groß');
  group('food', 'Brot Weißbrot Graubrot Breze', 'frisch knusprig', 'warm');
  group('food', 'Käse', 'mild würzig', 'weich');
  group('food', 'Eis Schokolade Karamellpudding', 'fein cremig', 'süß');
  group('food', 'Süßigkeiten Bonbon', 'bunt süß', 'sauer');
  group('food', 'Kartoffelchips Knabberei', 'knusprig salzig', 'würzig', '');
  group('food', 'Müsli Zerealien', 'knusprig süß', 'ungesüßt', 'süß');
  group('food', 'Kuchen Torte Keks Muffin Gebäck', 'frisch selbstgebacken', 'süß');
  group('food', 'Hackfleisch', 'frisch mager', 'gemischt');
  group('food', 'Fleisch Schweinefleisch Rindfleisch Kalbfleisch Lammfleisch Steak Kotelett', 'zart mager', 'frisch');
  group('food', 'Fisch Lachs Schellfisch Garnele Meeresfrüchte', 'frisch tiefgekühlt', 'gegrillt');
  group('food', 'Schinken Speck Aufschnitt Wurst Würstchen', 'geräuchert würzig', 'frisch');
  group('food', 'Pute Hühnchen Hähnchen Hendl Poulet', 'gebraten knusprig', 'frisch');
  group('meal', 'Gericht Speise Spezialität Beilage Brotzeit Imbiss', 'regional typisch', 'beliebt', 'gut');
  group('meal', 'Dessert', 'süß leicht', 'hausgemacht', 'leicht süß');
  group('meal', 'Kloß Knödel', 'groß klein', 'hausgemacht');
  group('meal', 'Braten Schnitzel Hamburger Omelett Lasagne Eintopf Pastete Rösti Pfannkuchen', 'heiß hausgemacht', 'lecker', 'gut');
  group('ingredient', 'Brühe Soße Bratensoße', 'würzig heiß', 'kräftig', 'mild');
  group('soup', 'Suppe', 'heiß warm', 'kräftig', 'gut');
  group('weather', 'Hitze', 'stark extrem', 'unerträglich');
  group('weather', 'Frost Hagel', 'stark leicht', 'heftig');
  group('weather', 'Sturm Gewitter', 'heftig schwer', 'stark');
  group('weather', 'Regen Wind', 'stark heftig', 'kalt');
  group('weather', 'Schnee', 'frisch tief', 'weich');
  group('weather', 'Nebel', 'dicht kalt', 'leicht');
  group('air', 'Luft', 'frisch kühl', 'klar');
  group('weather', 'Kälte', 'stark eisig', 'extrem');
  group('weather', 'Wetter', 'schlecht kalt', 'stürmisch');

  // Frames are ordered by case. Alternatives within a case share the same
  // collocations. Each template keeps its case governor before the gap so
  // the short Blitz cue can retain it.
  const patterns = {};
  function context(name, nom, acc, dat, gen) {
    patterns[name] = Object.fromEntries([nom, acc, dat, gen].map((line, i) => [
      ['nom', 'acc', 'dat', 'gen'][i], line.split(' / ').map(t => ({ t, no: ['jed', 'all'] })),
    ]));
  }
  context('people', '{0} {wartet|warten} vor dem Haus. / {0} {sitzt|sitzen} am Fenster. / {0} {zeigt|zeigen} uns den Weg.',
    'Ich sehe {0} am Bahnhof. / Wir begrüßen {0}. / Sie bittet {0} um Rat.',
    'Ich spreche mit {0}. / Ich begegne {0} im Park. / Er bedankt sich bei {0}.',
    'Der Rat {0} war wertvoll. / Der Hinweis {0} kam gerade recht. / Ich erinnere mich an die Worte {0}.');
  context('staff', '{0} {nimmt|nehmen} an der Besprechung teil. / {0} {arbeitet|arbeiten} heute von zu Hause aus.',
    'Die Chefin begrüßt {0}. / Wir informieren {0} über die Änderung. / Ich frage {0} um Rat.',
    'Ich bespreche den Entwurf mit {0}. / Wir schicken {0} den Zeitplan.',
    'Der Vorschlag {0} wurde angenommen. / Die Aufgaben {0} haben sich geändert.');
  context('support', '{0} {findet|finden} hier Unterstützung. / {0} {kann|können} sich hier beraten lassen.',
    'Die Beratungsstelle unterstützt {0}. / Für die Studie befragen wir {0}.',
    'Der Verein hilft {0} bei der Wohnungssuche. / Wir haben mit {0} gesprochen.',
    'Die Studie untersucht die Lebensbedingungen {0}. / Der Bericht beschreibt den Alltag {0}.');
  context('trial', '{0} {macht|machen} keine Angaben.', 'Die Polizei befragt {0}.',
    'Die Anwältin spricht mit {0}.', 'Die Aussage {0} wird überprüft.');
  context('relatives', '{0} {darf|dürfen} zu Besuch kommen. / {0} {wartet|warten} vor dem Zimmer.',
    'Die Ärztin informiert {0}. / Wir benachrichtigen {0}.',
    'Die Klinik bietet {0} Unterstützung an. / Der Arzt spricht mit {0}.',
    'Die Fragen {0} sind verständlich. / Der Besuch {0} tut ihr gut.');
  context('deceased', '{0} {wurde|wurden} identifiziert.', 'Die Polizei konnte {0} identifizieren.',
    'Wir nehmen Abschied von {0}.', 'Die Angehörigen {0} wurden benachrichtigt.');
  function nominalContext(stem) {
    if (['Vorgesetzt', 'Angestellt', 'Auszubildend', 'Büroangestellt', 'Serviceangestellt', 'Untergeben'].includes(stem)) return 'staff';
    if (['Alleinerziehend', 'Arbeitslos', 'Behindert', 'Drogenabhängig', 'Obdachlos', 'Geflüchtet', 'Krank'].includes(stem)) return 'support';
    if (['Angeklagt', 'Verdächtig', 'Gefangen', 'Kriminell'].includes(stem)) return 'trial';
    if (['Verwandt', 'Bekannt', 'Verlobt'].includes(stem)) return 'family';
    if (stem === 'Angehörig') return 'relatives';
    if (stem === 'Tot') return 'deceased';
    return 'people';
  }
  context('family', '{0} {kommt|kommen} zu Besuch. / {0} {wohnt|wohnen} in Wien. / {0} {ruft|rufen} oft an. / {0} {kommt|kommen} morgen zum Essen.',
    'Wir besuchen {0} am Sonntag. / Ich sehe {0} nur selten. / Wir laden {0} zum Essen ein. / Ich vermisse {0}.', 'Ich telefoniere mit {0}. / Wir essen mit {0} zu Mittag. / Sie schreibt {0} einen Brief. / Ich fahre zu {0}.',
    'Das Foto {0} steht auf dem Schreibtisch. / Die Nachricht {0} freut mich. / Der Besuch {0} war eine Überraschung. / {Die Stimme|Die Stimmen} {0} erkenne ich sofort.');
  // Without an article, plural kinship nouns usually describe roles or
  // groups. A visit to specific relatives needs an identifiable family.
  context('familyRoles', '{0} spielen im Roman eine wichtige Rolle. / {0} kommen in vielen Märchen vor.',
    'Die Autorin beschreibt {0}. / Wir suchen {0} für eine Reportage.',
    'Das Buch erzählt von {0}. / Der Film handelt von {0}.',
    'Der Roman erzählt die Geschichte {0}. / Der Film zeigt den Alltag {0}.');
  context('siblings', '{0} brauchen manchmal mehr Aufmerksamkeit. / {0} helfen oft im Haushalt.',
    'Wie unterstützt man {0} am besten? / Für die Studie befragen wir {0}.',
    'Wie können wir {0} helfen? / Wir sprechen mit {0} über ihre Familie.',
    'Das Buch beschreibt die Rolle {0} in der Familie. / Eine Studie untersucht den Alltag {0}.');
  context('widowed', '{0} {nimmt|nehmen} am Treffen teil.', 'Die Beratungsstelle unterstützt {0}.',
    'Ich spreche mit {0}.', 'Die Geschichte {0} hat mich berührt.');
  context('child', '{0} {schläft|schlafen} schon. / {0} {lacht|lachen} laut.', 'Ich sehe {0} im Park. / Sie fotografiert {0}.',
    'Ich spiele mit {0}. / Sie erzählt {0} eine Geschichte.', 'Das Lachen {0} ist ansteckend. / Das Foto {0} ist unscharf.');
  context('animal', '{0} {kommt|kommen} langsam näher. / {0} {ist|sind} kaum zu sehen.',
    'Wir beobachten {0}. / Sie entdeckt {0} im hohen Gras.',
    'Ich nähere mich {0}. / Wir halten Abstand zu {0}.', 'Die Bewegungen {0} sind gut zu erkennen. / Wir folgen den Spuren {0}.');
  context('clothes', '{0} {passt|passen} mir gut. / {0} {liegt|liegen} auf dem Bett. / {0} {ist|sind} im Schrank. / {0} {ist|sind} im Schaufenster zu sehen.',
    'Sie trägt {0}. / Ich suche {0}. / Ich probiere {0} an. / Sie zeigt mir {0}.',
    'Was passt zu {0}? / Was hältst du von {0}? / Sie schaut sich nach {0} um.',
    'Die Farbe {0} gefällt mir. / Das Material {0} fühlt sich angenehm an. / Die Qualität {0} überzeugt mich.');
  context('laundry', '{0} {passt|passen} mir gut. / {0} {ist|sind} in der Wäsche. / {0} {liegt|liegen} in der Schublade.',
    'Ich wasche {0} von Hand. / Ich suche {0}. / Ich packe {0} ein.',
    'Der Fleck auf {0} geht nicht raus. / Ich suche nach {0}.',
    'Die Farbe {0} ist beim Waschen verblasst. / Der Stoff {0} ist schon ganz dünn.');
  context('single', '{0} fehlt. / {0} liegt unter dem Bett. / {0} ist verschwunden.',
    'Ich finde {0} unter dem Sofa. / Ich probiere {0} an. / Hast du {0} gesehen?',
    'Ich suche nach {0}. / Was ist mit {0} passiert?',
    'Die Naht {0} ist aufgegangen. / Das Material {0} fühlt sich angenehm an.');
  context('shoes', '{0} {passt|passen} mir gut. / {0} {steht|stehen} vor der Tür.',
    'Sie trägt {0}. / Ich probiere {0} an. / Ich ziehe {0} aus.',
    'In {0} kann ich gut laufen. / Was hältst du von {0}?',
    'Die Sohlen {0} sind rutschfest. / Die Farbe {0} passt zum Kleid.');
  context('hair', '{0} {liegt|liegen} im Bad.', 'Sie sucht {0}. / Sie trägt {0}.',
    'Sie steckt die Haare mit {0} hoch.', 'Die Farbe {0} passt zum Kleid.');
  context('accessory', '{0} {liegt|liegen} auf dem Tisch. / {0} {ist|sind} verschwunden.',
    'Sie sucht {0}. / Ich finde {0} im Flur.', 'Was hältst du von {0}? / Sie schaut sich nach {0} um.',
    'Das Design {0} gefällt mir. / Der Preis {0} überrascht mich.');
  context('Kontaktlinse', '{0} {verrutscht|verrutschen} leicht. / {0} {ist|sind} kaum zu sehen.',
    'Sie setzt {0} ein. / Er reinigt {0} vorsichtig.',
    'Sie hat Probleme mit {0}. / Ich komme mit {0} gut zurecht.',
    'Die Reinigung {0} dauert nur kurz. / Der Durchmesser {0} ist auf der Packung angegeben.');
  context('Stock', '{0} {lehnt|lehnen} an der Wand. / {0} {gibt|geben} ihm Halt.',
    'Er nimmt {0} mit auf die Wanderung. / Er braucht {0} zum Gehen.',
    'Er geht mit {0} spazieren. / Mit {0} geht er sicherer.',
    '{Der Griff|Die Griffe} {0} {ist|sind} aus Holz. / Das Gewicht {0} spielt beim Wandern eine Rolle.');
  context('Kugelschreiber', '{0} {schreibt|schreiben} gut. / {0} {liegt|liegen} neben dem Telefon.',
    'Ich leihe dir {0}. / Sie steckt {0} in die Tasche.',
    'Er unterschreibt mit {0}. / Ich zeichne mit {0}.',
    '{Die Mine|Die Minen} {0} {ist|sind} leer. / Die Tinte {0} trocknet schnell.');
  context('pencil', '{0} {liegt|liegen} neben dem Lineal. / {0} {rollt|rollen} vom Tisch.',
    'Sie spitzt {0} an. / Ich brauche {0} zum Zeichnen.',
    'Er skizziert das Haus mit {0}. / Ich zeichne mit {0}.',
    '{Die Mine|Die Minen} {0} {ist|sind} abgebrochen. / {Die Spitze|Die Spitzen} {0} {ist|sind} abgebrochen.');
  context('envelope', '{0} {liegt|liegen} im Briefkasten. / {0} {ist|sind} schon frankiert.',
    'Sie klebt {0} zu. / Ich öffne {0} vorsichtig.',
    'Auf {0} steht kein Absender. / Ich suche nach {0}.',
    'Der Inhalt {0} ist vertraulich. / Die Rückseite {0} ist unbeschriftet.');
  context('bin', '{0} {steht|stehen} in der Ecke. / {0} {ist|sind} schon voll.',
    'Wer leert {0}? / Wir brauchen {0} für den Papiermüll.',
    'Neben {0} liegt zerknülltes Papier. / Ich hole das Papier aus {0}.',
    'Die Größe {0} reicht aus. / Der Inhalt {0} wird getrennt entsorgt.');
  context('tin', '{0} {steht|stehen} im Regal. / {0} {ist|sind} verbeult.',
    'Er stellt {0} in den Schrank. / Sie sammelt {0}.',
    'Was steckt in {0}? / Auf {0} fehlt das Etikett.',
    '{Der Deckel|Die Deckel} {0} {ist|sind} verrostet. / Die Oberfläche {0} glänzt.');
  context('matches', '{0} {liegt|liegen} neben der Kerze.', 'Er nimmt {0} aus der Schachtel.',
    'Sie versucht es mit {0}.', '{Der Kopf|Die Köpfe} {0} {ist|sind} rot.');
  context('jewellery', '{0} {passt|passen} gut zu diesem Kleid. / {0} {ist|sind} ihr Markenzeichen. / {0} {liegt|liegen} in der Vitrine.',
    'Sie trägt {0}. / Sie entwirft {0}. / Wir verkaufen {0}.',
    'Sie kombiniert das Kleid mit {0}. / Sie handelt mit {0}. / Die Ausstellung widmet sich {0}.',
    'Der Wert {0} ist schwer zu schätzen. / Die Auswahl {0} ist groß. / Der Verkauf {0} läuft gut.');
  context('care', '{0} {ist|sind} gerade im Angebot. / {0} {duftet|duften} nach Rosen. / {0} {ist|sind} im Drogeriemarkt erhältlich.',
    'Sie verwendet {0}. / Meine Haut verträgt {0} gut. / Die Apothekerin empfiehlt {0}.',
    'Ich habe gute Erfahrungen mit {0} gemacht. / Sie greift lieber zu {0}.',
    'Der Duft {0} gefällt mir. / Die Inhaltsstoffe {0} stehen auf der Verpackung. / Die Wirkung {0} wurde getestet.');
  context('Zahnpasta', '{0} {schmeckt|schmecken} nach Minze. / {0} {schäumt|schäumen} kaum.',
    'Die Zahnärztin empfiehlt {0}. / Wir verwenden {0}.',
    'Ich putze mir die Zähne mit {0}. / Sie rät mir zu {0}.',
    'Der Geschmack {0} ist angenehm. / Die Inhaltsstoffe {0} stehen auf der Tube.');
  context('Parfum', '{0} {duftet|duften} nach Jasmin. / {0} {hält|halten} den ganzen Tag.',
    'Sie trägt {0} auf. / Ich probiere {0} aus.',
    'Der Schal riecht nach {0}. / Was hältst du von {0}?',
    'Der Duft {0} verfliegt schnell. / Die Herstellung {0} ist aufwendig.');
  context('Taschentuch', '{0} {liegt|liegen} in der Manteltasche. / {0} {ist|sind} zerrissen.',
    'Sie reicht mir {0}. / Ich brauche {0}.', 'Er trocknet seine Tränen mit {0}. / Sie fragt nach {0}.',
    'Der Stoff {0} ist sehr dünn. / Die Ränder {0} sind bestickt.');
  context('Toilettenpapier', '{0} {ist|sind} gerade im Angebot. / {0} {ist|sind} ausverkauft.',
    'Ich kaufe {0}. / Wir brauchen {0}.', 'Der Laden hat einen großen Vorrat an {0}. / Sie fragt nach {0}.',
    'Der Preis {0} ist gestiegen. / Für die Herstellung {0} braucht man Wasser.');
  context('grooming', '{0} {liegt|liegen} im Bad.', 'Ich suche {0}. / Sie benutzt {0}.',
    'Sie kämmt sich mit {0}.', 'Die Farbe {0} gefällt mir. / Das Material {0} ist angenehm.');
  context('personal', '{0} {liegt|liegen} im Bad. / {0} {ist|sind} im Kulturbeutel.', 'Ich suche {0}. / Sie benutzt {0}.',
    'Ich komme mit {0} gut zurecht. / Sie fragt in der Drogerie nach {0}.',
    'Die Reinigung {0} ist einfach. / {Der Griff|Die Griffe} {0} {ist|sind} aus Kunststoff.');
  context('office', '{0} {steht|stehen} am Fenster. / {0} {wird|werden} morgen geliefert.',
    'Wir bestellen {0}. / Wir kaufen {0} für das Büro.', 'Neben {0} ist noch Platz. / Sie schaut sich nach {0} um.',
    'Die Höhe {0} ist ideal. / Die Lieferung {0} dauert eine Woche.');
  context('device', '{0} {funktioniert|funktionieren} wieder.', 'Wir testen {0}. / Sie bestellt {0}.',
    'Sie fragt nach {0}. / Wir arbeiten mit {0}.', 'Die Reparatur {0} lohnt sich. / Der Preis {0} ist hoch.');
  context('note', '{0} {liegt|liegen} auf dem Küchentisch. / {0} {erinnert|erinnern} mich an den Termin.',
    'Sie liest {0}. / Er hinterlässt {0}.', 'Die Telefonnummer steht auf {0}. / Ich suche nach {0}.',
    'Der Inhalt {0} blieb geheim. / Die letzte Zeile {0} ist kaum lesbar.');
  context('document', '{0} {liegt|liegen} auf dem Schreibtisch. / {0} {ist|sind} verschwunden.',
    'Sie liest {0}. / Ich finde {0} in der Schublade. / Er prüft {0} sorgfältig.',
    'Ich suche nach {0}. / Sie fragt nach {0}.', 'Der Inhalt {0} blieb geheim. / Eine Kopie {0} liegt im Archiv.');
  context('Fotokopie', '{0} {ist|sind} kaum lesbar. / {0} {liegt|liegen} in der Schublade.',
    'Wir brauchen {0} für den Antrag. / Ich finde {0} in der Mappe.',
    'Auf {0} fehlt die Unterschrift. / Ich suche nach {0}.',
    'Der untere Rand {0} ist abgeschnitten. / Die Qualität {0} lässt zu wünschen übrig.');
  context('calendar', '{0} {hängt|hängen} an der Wand. / {0} {zeigt|zeigen} alle Feiertage.',
    'Ich blättere {0} durch. / Wir hängen {0} auf.', 'Der Termin steht in {0}. / Ich suche nach {0}.',
    'Das Titelbild {0} gefällt mir. / Die letzte Seite {0} fehlt.');
  context('paper', '{0} {liegt|liegen} auf dem Tisch. / {0} {reißt|reißen} leicht.',
    'Sie faltet {0}. / Wir brauchen {0} zum Zeichnen.', 'Sie zeichnet auf {0}. / Auf {0} sieht man jeden Strich.',
    'Die Oberfläche {0} ist glatt. / Die Rückseite {0} ist noch leer.');
  context('picture', '{0} {hängt|hängen} im Flur.', 'Sie malt {0}.', 'Was hältst du von {0}? / Sie fragt nach {0}.', 'Die Farben {0} leuchten.');
  context('vehicle', '{0} {steht|stehen} vor dem Haus. / {0} {blockiert|blockieren} die Einfahrt.',
    'Sie fotografiert {0}. / Er wäscht {0}.', 'Wir fahren mit {0} durch die Stadt. / Ich bin mit {0} zufrieden.',
    'Die Reparatur {0} ist teuer. / Der Preis {0} ist hoch.');
  patterns.vehicle.acc.push({ t: 'Wir mieten {0}.', no: ['jed', 'all', 'mein', 'unser'] });
  context('taxi', '{0} {wartet|warten} am Bahnhof.', 'Ich suche {0}.', 'Wir fahren mit {0} zum Hotel.', 'Die Farbe {0} fällt auf.');
  context('furniture', '{0} {steht|stehen} in der Ecke. / {0} {passt|passen} kaum durch die Tür.',
    'Wir stellen {0} an die Wand. / Sie bestellt {0}.', 'Hinter {0} ist noch Platz. / Was machen wir mit {0}?',
    'Die Maße {0} stehen im Katalog. / Der Transport {0} ist teuer.');
  context('fabric', '{0} {liegt|liegen} auf dem Boden.', 'Sie wäscht {0}. / Er sucht {0} aus.',
    'Der Fleck auf {0} ist kaum zu sehen.', 'Die Farbe {0} ist verblasst.');
  context('light', '{0} {fällt|fallen} durch das Fenster.', 'Ich sehe {0} in der Ferne.',
    'Bei {0} kann ich gut lesen.', 'Die Farbe {0} ändert sich.');
  context('fixture', '{0} {wird|werden} morgen montiert.', 'Wir lassen {0} einbauen.',
    'Ich bin mit {0} zufrieden.', 'Der Einbau {0} war teuer.');
  context('appliance', '{0} {verbraucht|verbrauchen} wenig Strom. / {0} {läuft|laufen} wieder.',
    'Wir bestellen {0}. / Der Techniker überprüft {0}.',
    'Mit {0} sparen wir Strom. / Wir haben ein Problem mit {0}.',
    'Die Reparatur {0} lohnt sich. / Der Stromverbrauch {0} ist niedrig.');
  context('dishes', '{0} {ist|sind} noch in der Spülmaschine. / {0} {liegt|liegen} im Spülbecken.',
    'Sie spült {0} ab. / Ich brauche {0} für den Nachtisch.',
    'Was machen wir mit {0}? / Ich suche nach {0}.',
    'Die Form {0} gefällt mir. / Das Material {0} ist hitzebeständig.');
  context('transit', '{0} {hält|halten} am Bahnhof. / {0} {fährt|fahren} gerade ab.',
    'Wir steigen in {0} ein. / Wir nehmen {0}.', 'Wir steigen aus {0} aus. / Ich fahre mit {0} zur Arbeit.',
    'Die Türen {0} schließen sich. / Die Abfahrt {0} verzögert sich.');
  context('aircraft', '{0} {fliegt|fliegen} über die Stadt.', 'Wir beobachten {0} beim Start.',
    'Er fliegt mit {0} zur Insel.', 'Die Landung {0} verlief ohne Probleme.');
  context('boat', '{0} {liegt|liegen} im Hafen.', 'Wir sehen {0} vom Ufer aus.',
    'Wir fahren mit {0} zur Insel.', 'Die Ankunft {0} verzögert sich.');
  context('post', '{0} {ist|sind} heute angekommen.', 'Sie verschickt {0}.',
    'Was ist in {0}?', 'Der Versand {0} kostet extra.');
  context('stamp', '{0} {fehlt|fehlen} in meiner Sammlung.', 'Er sammelt {0}.',
    'Sie handelt mit {0}.', 'Der Wert {0} ist gestiegen.');
  context('key', '{0} {klemmt|klemmen} manchmal.', 'Ich drücke {0}.',
    'Was steht auf {0}?', 'Die Beschriftung {0} ist kaum lesbar.');

  // Give the comparison a reason, such as choosing a size or trying a
  // different product. An ordinary description rarely supplies one.
  context('compare', '{0} {wäre|wären} mir lieber. / {0} {wäre|wären} eine gute Alternative. / {0} {kostet|kosten} etwas mehr.',
    'Ich würde {0} nehmen. / Sie entscheidet sich für {0}. / Wir suchen {0}.',
    'Ich würde dir zu {0} raten. / Was hältst du von {0}? / Ich tendiere zu {0}.',
    'Der Preis {0} ist mir zu hoch. / Lohnt sich der Kauf {0}?');
  context('compareJewellery', '{0} {würde|würden} besser zum Kleid passen. / {0} {wäre|wären} mir lieber.',
    'Sie entscheidet sich für {0}. / Ich bevorzuge {0}.',
    'Sie schaut sich nach {0} um. / Was hältst du von {0}?',
    'Lohnt sich der Kauf {0}?');
  context('fit', '{0} {gefällt|gefallen} mir besser. / {0} {wäre|wären} mir lieber.',
    'Ich bevorzuge {0}. / Ich entscheide mich für {0}. / Ich probiere {0} an.',
    'Ich fühle mich in {0} wohler. / Was hältst du von {0}? / Ich schaue mich nach {0} um.',
    'Beim Kauf {0} achte ich auf die Qualität. / Bei der Auswahl {0} hilft mir eine Freundin.');
  context('milder', '{0} {wäre|wären} besser für mich. / {0} {ist|sind} besser verträglich.',
    'Ich vertrage {0} besser. / Sie empfiehlt mir {0}.',
    'Ich habe bessere Erfahrungen mit {0} gemacht. / Die Apothekerin rät zu {0}.',
    'Die Inhaltsstoffe {0} interessieren mich. / Der Preis {0} ist etwas höher.');
  context('selection', '{0} {ist|sind} schon ausverkauft. / {0} {ist|sind} gerade im Angebot.',
    'Sie zeigt mir {0}. / Er entscheidet sich für {0}. / Ich nehme {0}.',
    'Ich frage nach {0}. / Was hältst du von {0}?',
    'Der Preis {0} überrascht mich. / Die Qualität {0} überzeugt mich.');
  context('collection', '{0} {ist|sind} verschwunden. / {0} {ist|sind} schon zehn Jahre alt.',
    'Sie zeigt mir {0}. / Ich suche {0}. / Wir nehmen {0} mit.',
    'Was ist aus {0} geworden? / Was hältst du von {0}?',
    'Die Farbe {0} gefällt mir. / Das Design {0} fällt sofort auf.');
  context('equipment', '{0} {wird|werden} täglich benutzt. / {0} {ist|sind} noch in gutem Zustand.',
    'Wir benutzen {0} jeden Tag. / Sie zeigt uns {0}.',
    'Was hältst du von {0}? / Ich bin mit {0} sehr zufrieden.',
    'Die Qualität {0} überzeugt mich. / Der Preis {0} war überraschend niedrig.');
  context('age', '{0} in der Gruppe {sitzt|sitzen} vorne.', 'Sie begrüßt {0} in der Gruppe zuerst.',
    'Die Reiseleiterin hilft {0} in der Gruppe.', 'Die Meinung {0} in der Gruppe ist uns wichtig.');
  context('favourite', '{0} {ist|sind} im Schrank. / {0} {passt|passen} mir nicht mehr.',
    'Für die Reise packe ich {0} ein. / Heute trage ich {0}.',
    'In {0} fühle ich mich wohl. / Was passt zu {0}?',
    'Die Farbe {0} ist verblasst. / Das Material {0} fühlt sich angenehm an.');
  // First-person questions about fit refer to the speaker's own clothes.
  for (const name of ['favourite', 'fit']) {
    for (const frames of Object.values(patterns[name])) {
      for (const f of frames) f.no.push('dein', 'sein', 'ihr', 'unser');
    }
  }

  // Someone can talk about another person's patience or trust, but
  // cannot act with it. These frames admit all possessive determiners.
  context('personalQuality', '{0} überrascht uns. / {0} fällt sofort auf.',
    'Wir sprechen über {0}. / Sie erwähnt {0} in ihrem Brief.',
    'Er erzählt von {0}. / Ich habe schon viel von {0} gehört.',
    'Das war ein Zeichen {0}. / Das war ein Beweis {0}.');
  context('patience', '{0} zahlt sich aus.', 'Die Arbeit erfordert {0}.', 'Sie erklärt es mit {0}.', 'Das Ergebnis war ein Beweis {0}.');
  context('courage', '{0} ist hier gefragt.', 'Dafür braucht man {0}.', 'Er handelte mit {0}.', 'Das war ein Zeichen {0}.');
  context('honesty', '{0} kann wehtun.', 'Ich schätze {0}.', 'Er antwortete mit {0}.', 'Trotz {0} blieb ein Zweifel.');
  context('humour', '{0} kommt gut an.', 'Ich mag {0}.', 'Sie erzählt die Geschichte mit {0}.', 'Die Wirkung {0} ist erstaunlich.');
  context('curiosity', '{0} treibt sie an.', 'Das weckte {0}.', 'Er sah sich mit {0} um.', 'Trotz {0} fragte sie nicht nach.');
  context('confidence', '{0} hilft ihr im Beruf.', 'Der Erfolg gibt ihm {0}.', 'Sie tritt mit {0} auf.', 'Das ist ein Zeichen {0}.');
  context('spontaneity', '{0} zeichnet sie aus.', 'Die Aufgabe verlangt {0}.', 'Er reagiert mit {0}.', 'Das war ein Beispiel {0}.');
  context('passion', 'Beim zweiten Auftritt war {0} zu spüren.', 'Der Beruf verlangt {0}.', 'Sie singt mit {0}.', 'Das Konzert war Ausdruck {0}.');
  context('reason', '{0} setzt sich durch.', 'Die Lage erfordert {0}.', 'Sie lässt sich von {0} leiten.', 'Das ist eine Frage {0}.');
  context('pride', 'Nach dem zweiten Sieg war {0} zu spüren.', 'Sie empfindet {0}.', 'Er spricht mit {0} über seine Arbeit.', 'Trotz {0} blieb sie bescheiden.');
  context('pity', '{0} bewegt ihn.', 'Sie empfindet {0}.', 'Er sah sie mit {0} an.', 'Trotz {0} konnte er nicht helfen.');
  context('trust', '{0} wächst langsam.', 'Das erfordert {0}.', 'Sie begegnet ihm mit {0}.', 'Das ist ein Zeichen {0}.');
  context('suspicion', '{0} erschwert die Zusammenarbeit.', 'Der Vorfall weckte {0}.', 'Er reagierte mit {0}.', 'Trotz {0} stimmte sie zu.');
  context('knowledge', '{0} ist hier gefragt.', 'Der Kurs vermittelt {0}.', 'Sie überzeugt mit {0}.', 'Die Vermittlung {0} braucht Zeit.');
  context('understanding', '{0} hilft in dieser Situation.', 'Sie zeigt {0}.', 'Er reagiert mit {0}.', 'Trotz {0} blieb sie bei ihrer Entscheidung.');
  context('respect', '{0} ist wichtig.', 'Sie zeigt {0}.', 'Er spricht mit {0} über sie.', 'Das ist ein Zeichen {0}.');
  context('love', '{0} verbindet sie.', 'Sie empfindet {0}.', 'Er spricht mit {0} von ihr.', 'Das ist ein Zeichen {0}.');
  context('energy', '{0} tut uns gut.', 'Der Urlaub gibt mir {0}.', 'Wir starten mit {0} in den Tag.', 'Das ist ein Zeichen {0}.');
  context('interest', '{0} freut uns.', 'Sie zeigt {0}.', 'Er hört mit {0} zu.', 'Wegen {0} gibt es einen zweiten Termin.');
  context('talent', '{0} zeigt sich früh.', 'Das verlangt {0}.', 'Sie überzeugt mit {0}.', 'Trotz {0} übt er täglich.');

  context('drink', '{0} {steht|stehen} auf der Getränkekarte. / {0} {ist|sind} hier sehr beliebt.',
    'Sie trinkt {0}. / Der Kellner bringt uns {0}. / Im Café gibt es {0}.',
    'Sie fragt nach {0}. / Was passt zu {0}?',
    'Der Geschmack {0} ist unverwechselbar. / Die Qualität {0} hat uns überrascht.');
  context('ingredient', '{0} {gehört|gehören} ins Rezept. / {0} {fehlt|fehlen} noch.',
    'Dafür brauchen wir {0}. / Die Köchin verwendet {0}.',
    'Wir probieren das Rezept mit {0} aus. / Sie fragt nach {0}.',
    'Die Menge {0} hängt vom Rezept ab. / Die Qualität {0} ist entscheidend.');
  context('seed', '{0} {fällt|fallen} auf den Boden.', 'Sie legt {0} auf die Waage.',
    'Was passiert mit {0} im Wasser?', 'Die Schale {0} ist hart.');
  context('produce', '{0} {liegt|liegen} in der Schale. / {0} {kommt|kommen} aus Italien.',
    'Sie wählt {0} aus. / Er legt {0} in den Korb.',
    'Sie greift zu {0}. / Sie hat sich für einen Salat mit {0} entschieden.',
    'Die Farbe {0} fällt sofort auf. / Der Geschmack {0} überrascht mich.');
  context('meal', '{0} {ist|sind} heute im Angebot. / {0} {steht|stehen} auf der Speisekarte.',
    'Er bestellt {0}. / Der Koch empfiehlt {0}.',
    'Was passt zu {0}? / Sie fragt die Kellnerin nach {0}.',
    'Die Zubereitung {0} dauert nicht lange. / Der Duft {0} zieht durch den Raum.');
  context('soup', '{0} {wärmt|wärmen} uns auf. / {0} {steht|stehen} schon auf dem Tisch.',
    'Wir kochen {0}. / Sie serviert {0}.', 'Wir beginnen mit {0}. / Was passt zu {0}?',
    'Der Duft {0} zieht durch die Küche. / Die Zubereitung {0} ist einfach.');
  context('food', '{0} {ist|sind} bei uns sehr beliebt. / {0} {ist|sind} schon ausverkauft.',
    'Wir kaufen {0}. / Sie probiert {0}. / Möchtest du {0}?',
    'Was passt zu {0}? / Sie fragt nach {0}. / Er greift zu {0}.',
    'Der Geschmack {0} überrascht uns. / Der Preis {0} ist gestiegen.');
  context('weather', '{0} {erschwert|erschweren} die Fahrt.', 'Wir erwarten {0}.', 'Wir rechnen mit {0}.', 'Wegen {0} bleiben wir zu Hause.');
  context('air', '{0} tut gut.', 'Wir brauchen {0}.', 'Sie sehnt sich nach {0}.', 'Die Wirkung {0} ist spürbar.');


  // Keep the wider determiner vocabulary where the meaning allows it.
  for (const name of ['clothes', 'laundry', 'accessory', 'personal', 'grooming', 'device', 'office', 'vehicle', 'care', 'shoes']) {
    patterns[name].acc.push({ t: 'Wir brauchen {0}.', kein: true, no: ['jed', 'all'] });
  }
  for (const name of ['people', 'child', 'animal', 'family']) {
    patterns[name].dat.push({ t: 'Wir helfen {0}.' });
  }
  // A participle describes a situation. Its verb determines what can happen
  // next, even when two verbs apply to exactly the same people or objects.
  context('schlafen', '{0} {braucht|brauchen} Ruhe. / {0} {bemerkt|bemerken} den Lärm nicht.',
    'Bitte wecken Sie {0} nicht. / Wir wollen {0} nicht stören.',
    'Neben {0} sprechen wir leise. / Wir gehen leise an {0} vorbei.',
    'Der Atem {0} ist kaum zu hören. / Wir wollen die Ruhe {0} nicht stören.');
  context('lachen', '{0} {winkt|winken} uns zu. / {0} {steckt|stecken} uns mit guter Laune an.',
    'Wir hören {0} schon von Weitem. / Ich erkenne {0} sofort.',
    'Sie winkt {0} zu. / Ich drehe mich zu {0} um.',
    'Die gute Laune {0} ist ansteckend. / Der Anblick {0} macht mir gute Laune.');
  context('weinen', '{0} {braucht|brauchen} Trost. / {0} {beruhigt|beruhigen} sich langsam.',
    'Sie tröstet {0}. / Er nimmt {0} in den Arm.',
    'Sie reicht {0} {ein Taschentuch|Taschentücher}. / Wir setzen uns zu {0}.',
    'Die Tränen {0} rühren mich. / Der Anblick {0} geht mir nahe.');
  context('warten', '{0} {wird|werden} langsam ungeduldig. / {0} {darf|dürfen} endlich hinein.',
    'Wir bitten {0} herein. / Sie lässt {0} endlich hinein.',
    'Wir bieten {0} {einen Platz|Sitzplätze} an. / Sie bringt {0} etwas zu trinken.',
    'Die Geduld {0} ist bald am Ende. / Die Erleichterung {0} war deutlich zu sehen.');
  context('spielen', '{0} {tobt|toben} über die Wiese.', 'Wir beobachten {0}.',
    'Wir sehen {0} zu.', 'Die Bewegungen {0} sind oft überraschend schnell.');
  context('playground', '{0} {ruft|rufen} nach uns. / {0} {vergisst|vergessen} die Zeit.',
    'Wir rufen {0} zum Essen. / Sie behält {0} im Auge.',
    'Er bringt {0} etwas zu trinken. / Wir sehen {0} zu.',
    'Wir hören das Lachen {0}. / Die Rufe {0} dringen bis in die Küche.');

  context('verletzen', '{0} {wird|werden} sofort versorgt. / {0} {braucht|brauchen} dringend Hilfe.',
    'Wir versorgen {0}. / Wir bringen {0} in Sicherheit.',
    'Wir helfen {0}. / Wer hilft {0}?',
    'Die Behandlung {0} hat bereits begonnen. / Die Rettung {0} dauerte lange.');
  context('einladen', '{0} {hat|haben} schon zugesagt. / {0} {kommt|kommen} etwas später.',
    'Wir begrüßen {0} an der Tür. / Sie holt {0} am Bahnhof ab.',
    'Wir schicken {0} die Adresse. / Ich zeige {0} den Weg zum Saal.',
    'Die Zusage {0} freut uns. / Wir warten auf die Ankunft {0}.');
  context('verheiraten', '{0} {zieht|ziehen} nach Köln.', 'Für die Studie befragen wir {0}.',
    'Wir haben mit {0} über die Ehe gesprochen.', 'Das Leben {0} hat sich verändert.');
  context('stressen', '{0} {braucht|brauchen} eine Pause. / {0} {kommt|kommen} endlich zur Ruhe.',
    'Wir entlasten {0}. / Sie möchte {0} nicht noch mehr belasten.',
    'Ich nehme {0} etwas Arbeit ab. / Eine Pause tut {0} gut.',
    'Die Erschöpfung {0} ist deutlich zu sehen.');
  context('retten', '{0} {erholt|erholen} sich gut.', 'Wir versorgen {0} mit Futter.',
    'Wir geben {0} etwas Wasser.', 'Der Zustand {0} hat sich verbessert.');
  context('waschen', '{0} {duftet|duften} nach Lavendel. / {0} {ist|sind} noch feucht.',
    'Ich hänge {0} zum Trocknen auf. / Sie legt {0} zusammen.',
    'Auf {0} ist immer noch ein Fleck.', 'Die Farbe {0} ist etwas blasser geworden.');
  context('reinigen', '{0} {liegt|liegen} wieder im Etui.', 'Ich lege {0} ins Etui.',
    'Mit {0} sehe ich wieder besser.', 'Die Oberfläche {0} ist glatt.');
  context('öffnen', '{0} {liegt|liegen} auf meinem Schreibtisch.', 'Ich nehme {0} mit.',
    'Was ist in {0}?', 'Der Inhalt {0} ist verschwunden.');
  context('falten', '{0} {steckt|stecken} in der Jackentasche.', 'Sie steckt {0} in die Tasche.',
    'Unter {0} liegt ein Schlüssel.', 'Die Ecken {0} stehen ab.');

  // Things sold by weight or volume (Schmuck, Shampoo, Papier) can occur
  // without an article as well as countable purchases with an article.
  context('kaufen', '{0} {kann|können} noch umgetauscht werden. / {0} {ist|sind} leider mangelhaft.',
    'Ich möchte {0} umtauschen. / Wir schicken {0} zurück.',
    'Ich bin mit {0} zufrieden. / Wir haben ein Problem mit {0}.',
    'Die Rückgabe {0} ist noch möglich. / Der Preis {0} ist inzwischen gesunken.');
  context('bestellen', '{0} {kommt|kommen} morgen an. / {0} {ist|sind} schon unterwegs.',
    'Wir holen {0} im Laden ab. / Die Firma liefert {0} am Freitag.',
    'Ich erkundige mich nach {0}. / Gibt es ein Problem mit {0}?',
    'Die Lieferung {0} verzögert sich. / Der Versand {0} ist kostenlos.');
  context('purchasedCare', '{0} {ist|sind} schon fast aufgebraucht. / {0} {riecht|riechen} angenehm.',
    'Ich probiere {0} aus. / Sie verträgt {0} gut.',
    'Ich bin mit {0} zufrieden. / Was hältst du von {0}?',
    'Der Duft {0} gefällt mir. / Die Inhaltsstoffe {0} stehen auf der Verpackung.');
  context('recall', '{0} {ist|sind} vom Rückruf betroffen.',
    'Die Drogerie nimmt {0} zurück.', 'Bei {0} sollte man die Chargennummer prüfen.',
    'Die Rückgabe {0} ist auch ohne Kassenbon möglich.');
  context('paperStock', '{0} {liegt|liegen} noch im Lager.',
    'Wir bringen {0} ins Lager.', 'Wir füllen die Regale mit {0}.',
    'Der Preis {0} steht auf der Rechnung.');
  context('purchasedVehicle', '{0} {steht|stehen} noch beim Händler. / {0} {muss|müssen} zur Inspektion.',
    'Wir holen {0} beim Händler ab. / Sie zeigt uns {0}.',
    'Ich bin mit {0} zufrieden. / Wir fahren mit {0} nach Hause.',
    'Die Bremsen {0} müssen überprüft werden. / Der Zustand {0} ist einwandfrei.');
  context('finden', '{0} {liegt|liegen} jetzt im Fundbüro.', 'Sie gibt {0} im Fundbüro ab.',
    'Was machen wir mit {0}?', 'Wir suchen den Besitzer {0}.');
  context('verlieren', '{0} {ist|sind} wieder aufgetaucht.', 'Wir suchen {0}.',
    'Sie fragt im Fundbüro nach {0}.', 'Wir haben eine genaue Beschreibung {0}.');
  context('vergessen', '{0} {kann|können} am Schalter abgeholt werden.', 'Er holt {0} ab.',
    'Ich erkundige mich nach {0}.', 'Die Abholung {0} ist bis Freitag möglich.');
  context('stehlen', '{0} {ist|sind} wieder aufgetaucht.', 'Die Polizei sucht {0}.',
    'Die Polizei fahndet nach {0}.', 'Die Polizei ermittelt den Wert {0}.');
  context('reparieren', '{0} {funktioniert|funktionieren} wieder einwandfrei.', 'Ich hole {0} morgen ab.',
    'Ich bin mit {0} zufrieden.', 'Die Werkstatt prüft die Funktion {0}.');
  context('parken', '{0} {blockiert|blockieren} die Einfahrt.', 'Die Polizei lässt {0} abschleppen.',
    'Wir kommen an {0} kaum vorbei.', 'Der Lack {0} ist zerkratzt.');
  context('object', '{0} {ist|sind} auf dem Foto zu sehen.', 'Ich erkenne {0} auf dem Foto.',
    'Sie fragt nach {0}.', 'Ein Foto {0} liegt vor.');
  context('kochen', '{0} {kann|können} leicht überschwappen. / {0} {spritzt|spritzen} auf den Herd.',
    'Sie gießt {0} vorsichtig in eine Schüssel.', 'Sei vorsichtig mit {0}!',
    'Die Hitze {0} kann das Glas zum Springen bringen.');
  context('dampfen', '{0} {steht|stehen} auf dem Tisch.', 'Sie serviert {0}. / Er bringt uns {0}.',
    'Sie sitzt vor {0}.', 'Der Duft {0} zieht durch die Küche.');
  context('groceries', '{0} {ist|sind} noch in der Einkaufstasche. / {0} {ist|sind} schon aufgebraucht.',
    'Sie packt {0} aus. / Sie legt {0} auf den Küchentisch.',
    'Was machen wir mit {0}? / Wir probieren ein neues Rezept mit {0} aus.',
    'Die Qualität {0} hat uns überzeugt. / Der Preis {0} steht auf dem Kassenbon.');
  context('backen', '{0} {duftet|duften} herrlich.', 'Wir probieren {0}.',
    'Es riecht nach {0}.', 'Der Duft {0} zieht durch das Haus.');
  context('zubereiten', '{0} {schmeckt|schmecken} besonders gut.', 'Sie serviert {0}.',
    'Was passt zu {0}?', 'Der Duft {0} lockt alle in die Küche.');
  context('kühlen', '{0} {schmeckt|schmecken} im Sommer am besten.', 'Wir servieren {0}.',
    'Was passt zu {0}?', 'Der Geschmack {0} ist besonders erfrischend.');
  context('anhalten', '{0} {erschwert|erschweren} die Fahrt. / {0} {macht|machen} uns zu schaffen.',
    'Der Wetterdienst meldet {0}. / Wir erwarten {0}.',
    'Wir rechnen mit {0}. / Bei {0} bleiben wir zu Hause.',
    'Wegen {0} fällt der Ausflug aus. / Die Folgen {0} sind deutlich zu spüren.');
  context('ankündigen', '{0} {könnte|könnten} ausbleiben.', 'Wir bereiten uns auf {0} vor.',
    'Wir rechnen mit {0}.', 'Wegen {0} verschieben wir den Ausflug.');
  context('wachsen', '{0} verändert den Blick auf die Dinge. / {0} macht sich bemerkbar.',
    'Sie bemerkt {0}. / Er spricht über {0}.', 'Sie erzählt von {0}. / Er berichtet von {0}.',
    'Das ist ein Zeichen {0}. / Seine Worte sind Ausdruck {0}.');

  // Bare plurals such as wartende Eltern can identify a group. More
  // specific relatives usually need an article or possessive.
  const familyGroups = new Set('Eltern Großeltern Mutter Vater Geschwister'.split(' '));
  function participleFrames(name, caseKey, noun, variant) {
    if (noun.family && variant === 'strong' && (!familyGroups.has(noun.lemma) || name === 'schlafen' || name === 'stressen')) return [];
    if (name === 'öffnen' && noun.lemma === 'Büchse' && caseKey === 'nom') return [{ t: '{0} {steht|stehen} im Kühlschrank.' }];
    if (name === 'kaufen' && profile(noun)?.context === 'care') {
      return variant === 'strong' ? patterns.recall[caseKey] : patterns.purchasedCare[caseKey];
    }
    if (name === 'kaufen' && profile(noun)?.context === 'vehicle') return patterns.purchasedVehicle[caseKey];
    if (name === 'kaufen' && ['Papier', 'Toilettenpapier'].includes(noun.lemma)) return patterns.paperStock[caseKey];
    if (variant === 'strong' && name === 'bestellen' && caseKey === 'dat') return [{ t: 'Bei {0} ist der Versand kostenlos.' }];
    return patterns[name][caseKey];
  }
  context('emotion', '{0} überrascht mich.', 'Ich bemerke {0}.', 'Sie reagiert mit {0}.', 'Trotz {0} bleibt sie ruhig.');

  patterns.Zahncreme = patterns.Zahnpasta;
  patterns.Abfallkorb = patterns.bin;
  patterns.Parfüm = patterns.Parfum;
  patterns.Kuli = patterns.Kugelschreiber;
  patterns.Kopie = patterns.Fotokopie;

  const fallback = { person: 'people', animal: 'animal', thing: 'object', weather: 'weather', food: 'food', quality: 'emotion' };
  // The plural Papiere means documents rather than sheets of paper.
  const papers = { context: 'document', preferred: ['wichtig', 'vertraulich'], acceptable: ['alt'] };
  const mouse = { context: 'device', preferred: ['neu', 'kabellos'], acceptable: ['ergonomisch'] };
  const parents = { context: 'family', preferred: ['fürsorglich', 'hilfsbereit'], acceptable: ['freundlich'], comparison: [] };
  function profile(noun, plural) {
    if (noun.lemma === 'Maus' && noun.cat === 'thing') return mouse;
    if (plural && noun.family && noun.onlyOne) return parents;
    return plural && noun.lemma === 'Papier' ? papers : entries.get(noun.lemma);
  }

  const ageGroups = new Set('Bruder Schwester Geschwister Sohn Tochter Enkel Enkelin Enkelkind Nichte Neffe'.split(' '));
  const ageInGroup = new Set('Mann Frau Herr Mensch Person Leute'.split(' '));
  const compareProducts = new Set('accessory jewellery personal grooming supply device office hair appliance furniture'.split(' '));
  const compareClothes = new Set('clothes laundry shoes'.split(' '));
  // Mixed superlatives require a plausible personal collection.
  const noPossessiveSuperlative = new Set('care supply personal grooming hair laundry dishes post light ingredient produce meal food drink soup transit aircraft paper calendar'.split(' '));
  function comparisonContext(noun, group, name, degree, variant, plural) {
    const superlative = degree === 'sup';
    if (name === 'single' || (superlative && ['bin', 'Abfallkorb', 'pencil', 'envelope', 'tin'].includes(name))) return null;
    if (superlative && ['Zwilling', 'Baby', 'Kugelschreiber', 'Kuli', 'Zettel', 'Taschentuch', 'Toilettenpapier'].includes(noun.lemma)) return null;
    if (superlative && variant === 'mixed' && noPossessiveSuperlative.has(group)) return null;
    if (superlative && variant === 'mixed' && ['Portemonnaie', 'Geldbörse', 'Stock'].includes(noun.lemma)) return null;
    if (superlative && ageInGroup.has(noun.lemma)) return 'age';
    if (group === 'family' && plural && variant === 'strong') return ageGroups.has(noun.lemma) ? 'siblings' : null;
    if (superlative && variant === 'mixed' && ['office', 'furniture', 'appliance', 'device'].includes(group)) return 'equipment';
    if (group === 'care' && !['Parfum', 'Parfüm'].includes(noun.lemma)) return superlative ? 'selection' : 'milder';
    if (!superlative && (group === 'jewellery' || ['Ring', 'Ohrring', 'Halskette', 'Kette', 'Armband'].includes(noun.lemma))) return 'compareJewellery';
    const choice = variant === 'mixed' ? 'collection' : 'selection';
    if (compareProducts.has(group)) return superlative ? choice : 'compare';
    if (compareClothes.has(name)) {
      if (['Gürtel', 'Krawatte', 'Kopftuch', 'Hut', 'Mütze', 'Handschuh'].includes(noun.lemma)) return superlative ? choice : 'compare';
      return superlative ? 'favourite' : 'fit';
    }
    return name;
  }

  function frames(noun, caseKey, plural, degree, variant) {
    const group = profile(noun, plural)?.context || fallback[noun.cat];
    let name = Object.hasOwn(patterns, noun.lemma) ? noun.lemma : group;
    if (degree === 'nom') name = nominalContext(noun.lemma);
    if (wornInPairs.has(noun.lemma)) {
      if (!plural) name = 'single';
      else if (!['Socke', 'Handschuh'].includes(noun.lemma)) name = 'shoes';
    }
    if (degree === 'comp' || degree === 'sup') {
      name = comparisonContext(noun, group, name, degree, variant, plural);
      if (!name) return [];
    }
    if (variant === 'strong' && plural && name === 'family') name = 'familyRoles';
    if (variant === 'weak' && plural && noun.onlyOne && name === 'family') name = 'people';
    if (variant === 'mixed' && noun.cat === 'quality') name = 'personalQuality';

    // A material has no single back page. A particular sheet can have one.
    if (name === 'paper' && variant === 'strong' && !plural && caseKey === 'gen') {
      return [{ t: 'Die Oberfläche {0} ist glatt.' }, { t: 'Die Qualität {0} kann stark schwanken.' }];
    }
    if (variant === 'strong' && plural && caseKey === 'gen') {
      if (name === 'laundry') return [{ t: 'Die Herstellung {0} ist aufwendig.' }];
      if (name === 'accessory') return [{ t: 'Die Auswahl {0} ist groß.' }, { t: 'Der Verkauf {0} läuft gut.' }];
    }
    return patterns[name][caseKey];
  }

  return { entries, profile, frames, participleFrames, personalItems, wornInPairs, ageInGroup };
});
