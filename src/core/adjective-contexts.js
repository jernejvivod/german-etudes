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
  function group(context, nouns, preferred, acceptable) {
    const entry = { context, preferred: preferred.split(' '), acceptable: acceptable.split(' ') };
    for (const lemma of nouns.split(' ')) {
      if (entries.has(lemma)) throw new Error('Duplicate adjective profile for ' + lemma);
      entries.set(lemma, entry);
    }
  }

  group('people', 'Mann Frau Herr Person Mensch Leute Gast', 'freundlich nett', 'jung hilfsbereit');
  group('people', 'Typ', 'nett lustig', 'jung freundlich');
  group('people', 'Krankenschwester Lehrer Lehrerin Kollege Kollegin Student', 'freundlich hilfsbereit', 'jung nett');
  group('widowed', 'Witwe Witwer', 'jung alt', 'alleinstehend');
  group('people', 'Nachbar', 'freundlich nett', 'hilfsbereit');
  group('people', 'Braut Bräutigam', 'glücklich jung', 'nervös');
  group('people', 'Freund Freundin', 'gut nett', 'lustig');
  group('family', 'Eltern Großeltern Schwiegereltern Mutter Vater Großmutter Großvater Mama Opa Oma Schwiegervater Schwiegermutter', 'lieb fürsorglich', 'nett');
  group('family', 'Ehemann Ehefrau Onkel Tante Schwager Schwägerin Schwiegersohn Schwiegertochter', 'nett hilfsbereit', 'freundlich');
  group('family', 'Sohn Tochter Bruder Schwester Cousin Cousine Geschwister Neffe Nichte Enkelkind Enkel Enkelin', 'jung lustig', 'klug');
  group('child', 'Zwilling', 'klein neugierig', 'lustig');
  group('child', 'Junge Mädchen Kind', 'klein neugierig', 'lustig klug');
  group('child', 'Baby', 'klein süß', 'ruhig');
  group('animal', 'Hund Vogel Katze Maus Pferd Tier', 'klein jung', 'schwarz weiß');

  group('clothes', 'Mantel Jacke Pullover Mütze Handschuh', 'warm weich', 'neu blau');
  group('clothes', 'Hose Jeans Kleid Rock Bluse Hemd Anzug', 'neu blau', 'schön schwarz');
  group('laundry', 'Socke Schlafanzug Nachthemd Slip Unterhose Unterhemd Strumpfhose', 'weich bequem', 'neu weiß');
  group('clothes', 'Badeanzug Bikini Badehose', 'neu bunt', 'blau schwarz');
  group('clothes', 'Regenjacke', 'wasserdicht leicht', 'neu gelb');
  group('clothes', 'Schuh Turnschuh Stiefel Sandale', 'bequem neu', 'schwarz leicht');
  group('clothes', 'Hut Krawatte Kopftuch Gürtel', 'schwarz neu', 'schön blau');
  group('accessory', 'Portemonnaie Handtasche Tasche', 'klein schwarz', 'neu praktisch');
  group('accessory', 'Regenschirm Stock', 'stabil leicht', 'neu schwarz');
  group('accessory', 'Ring Ohrring Halskette Armband', 'golden schön', 'neu schlicht');
  group('jewellery', 'Schmuck Modeschmuck', 'schön auffällig', 'neu');
  group('accessory', 'Armbanduhr Uhr', 'neu elegant', 'schön');
  group('accessory', 'Brille Sonnenbrille', 'neu leicht', 'modern');
  group('hair', 'Haarspange', 'klein bunt', 'neu');
  group('accessory', 'Kontaktlinse', 'weich neu', 'farbig');
  group('care', 'Duschgel Shampoo Seife', 'mild hautfreundlich', 'neu');
  group('care', 'Creme', 'reichhaltig mild', 'neu');
  group('care', 'Zahnpasta', 'mild fluoridhaltig', 'neu');
  group('care', 'Parfum', 'frisch blumig', 'neu');
  group('supply', 'Toilettenpapier Taschentuch', 'weich weiß', 'neu');
  group('grooming', 'Kamm', 'klein neu', 'praktisch');
  group('personal', 'Haarbürste', 'klein neu', 'praktisch');
  group('personal', 'Zahnbürste Rasierapparat', 'elektrisch neu', 'praktisch');

  group('office', 'Schreibtisch Tisch Schrank Abfallkorb', 'groß neu', 'klein praktisch');
  group('office', 'Stuhl Bürostuhl Sofa', 'bequem neu', 'modern');
  group('device', 'Kopierer Computer Handy Lampe', 'neu modern', 'praktisch');
  group('document', 'Fotokopie Unterlagen', 'wichtig vertraulich', 'alt');
  group('note', 'Notiz', 'kurz handschriftlich', 'wichtig persönlich');
  group('document', 'Zettel', 'klein handgeschrieben', 'gelb');
  group('document', 'Buch', 'spannend neu', 'alt');
  group('calendar', 'Kalender', 'neu groß', 'alt');
  group('paper', 'Papier Blatt', 'weiß dünn', 'gelb');
  group('accessory', 'Kugelschreiber', 'blau schwarz', 'neu');
  group('picture', 'Bild', 'schön bunt', 'alt');
  group('vehicle', 'Auto Wagen Hybridauto Fahrzeug Motorrad Fahrrad', 'neu schnell', 'modern rot');
  group('vehicle', 'Lastwagen Lastkraftwagen Lieferwagen Wohnwagen', 'groß neu', 'schwer weiß');
  group('taxi', 'Taxi', 'gelb neu', 'weiß');

  group('patience', 'Geduld', 'groß enorm', 'unglaublich');
  group('courage', 'Mut', 'groß erstaunlich', 'ungewöhnlich');
  group('honesty', 'Ehrlichkeit', 'absolut schonungslos', 'bemerkenswert');
  group('humour', 'Humor', 'trocken fein', 'schwarz');
  group('curiosity', 'Neugierde', 'groß kindlich', 'unbändig');
  group('passion', 'Leidenschaft', 'groß echt', 'tief');
  group('reason', 'Vernunft', 'gesund rein', 'praktisch');
  group('pride', 'Stolz', 'berechtigt groß', 'still');
  group('pity', 'Mitleid', 'tief aufrichtig', 'echt');
  group('trust', 'Vertrauen', 'tief uneingeschränkt', 'groß');
  group('suspicion', 'Misstrauen', 'tief groß', 'gesund');
  group('knowledge', 'Wissen', 'fundiert umfangreich', 'neu');
  group('understanding', 'Verständnis', 'groß tief', 'echt');
  group('respect', 'Respekt', 'groß tief', 'echt');
  group('love', 'Liebe', 'tief groß', 'echt');
  group('energy', 'Energie', 'neu frisch', 'positiv');
  group('interest', 'Interesse', 'groß echt', 'stark');
  group('talent', 'Talent', 'groß musikalisch', 'außergewöhnlich');

  group('drink', 'Kaffee Tee', 'stark heiß', 'frisch');
  group('drink', 'Saft Wasser Bier Milch', 'kalt frisch', 'kühl');
  group('drink', 'Wein', 'trocken gut', 'fruchtig');
  group('food', 'Brot Käse Obst', 'frisch gut', 'lecker');
  group('food', 'Butter', 'frisch weich', 'kalt');
  group('food', 'Schokolade', 'fein süß', 'gut');
  group('soup', 'Suppe', 'heiß warm', 'lecker');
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
  context('people', '{0} {wartet|warten} vor dem Haus. / {0} {sitzt|sitzen} am Fenster.',
    'Ich sehe {0} am Bahnhof. / Wir begrüßen {0}.', 'Ich spreche mit {0}. / Ich begegne {0} im Park.',
    'Die Ankunft {0} blieb unbemerkt. / Das Foto {0} hängt im Flur.');
  context('family', '{0} {kommt|kommen} zu Besuch. / {0} {wohnt|wohnen} in Wien. / {0} {ruft|rufen} oft an. / {0} {kommt|kommen} morgen zum Essen.',
    'Wir besuchen {0} am Sonntag. / Ich sehe {0} nur selten. / Wir laden {0} zum Essen ein. / Ich vermisse {0}.', 'Ich telefoniere mit {0}. / Wir essen mit {0} zu Mittag. / Sie schreibt {0} einen Brief. / Ich fahre zu {0}.',
    'Das Foto {0} steht auf dem Schreibtisch. / Die Nachricht {0} freut mich. / Der Besuch {0} war eine Überraschung. / {Die Stimme|Die Stimmen} {0} erkenne ich sofort.');
  // Without an article, plural kinship nouns usually describe roles or
  // groups. A visit to specific relatives needs an identifiable family.
  context('familyRoles', '{0} spielen im Roman eine wichtige Rolle. / {0} kommen in vielen Märchen vor.',
    'Die Autorin beschreibt {0}. / Im Film sehen wir {0}.',
    'Das Buch erzählt von {0}. / Der Film handelt von {0}.',
    'Der Roman erzählt die Geschichte {0}. / Der Film zeigt den Alltag {0}.');
  context('widowed', '{0} {nimmt|nehmen} am Treffen teil.', 'Die Beratungsstelle unterstützt {0}.',
    'Ich spreche mit {0}.', 'Die Geschichte {0} hat mich berührt.');
  context('child', '{0} {schläft|schlafen} schon. / {0} {lacht|lachen} laut.', 'Ich sehe {0} im Park. / Sie fotografiert {0}.',
    'Ich spiele mit {0}. / Sie erzählt {0} eine Geschichte.', 'Das Lachen {0} ist ansteckend. / Das Foto {0} ist unscharf.');
  context('animal', '{0} {ist|sind} im Garten.', 'Wir beobachten {0}.', 'Ich nähere mich {0}.', 'Das Foto {0} ist gelungen.');
  context('clothes', '{0} {passt|passen} mir gut. / {0} {liegt|liegen} auf dem Bett. / {0} {ist|sind} im Schrank. / {0} {ist|sind} im Schaufenster zu sehen.',
    'Sie trägt {0}. / Ich suche {0}. / Ich probiere {0} an. / Sie zeigt mir {0}.', 'Ich bin mit {0} zufrieden. / Was hältst du von {0}? / Sie fragt nach {0}.',
    'Die Farbe {0} gefällt mir. / Das Material {0} fühlt sich angenehm an. / Die Qualität {0} überzeugt mich.');
  context('laundry', '{0} {passt|passen} mir gut. / {0} {ist|sind} in der Wäsche. / {0} {ist|sind} im Schrank.',
    'Sie trägt {0}. / Ich suche {0}. / Ich packe {0} ein.',
    'Sie fragt nach {0}. / Ich suche nach {0}.',
    'Die Farbe {0} ist beim Waschen verblasst. / Der Stoff {0} ist schon ganz dünn.');
  context('hair', '{0} {liegt|liegen} im Bad.', 'Sie sucht {0}. / Sie trägt {0}.',
    'Sie steckt die Haare mit {0} hoch.', 'Die Farbe {0} passt zum Kleid.');
  context('accessory', '{0} {liegt|liegen} auf dem Tisch. / {0} {ist|sind} verschwunden.',
    'Sie sucht {0}. / Ich finde {0} im Flur.', 'Ich bin mit {0} zufrieden. / Sie fragt nach {0}.',
    'Das Foto {0} ist unscharf. / Das Design {0} gefällt mir. / Der Preis {0} überrascht mich.');
  context('jewellery', '{0} passt gut zu diesem Kleid. / {0} ist ihr Markenzeichen. / {0} liegt in der Vitrine.', 'Sie trägt {0}. / Sie entwirft {0}. / Wir verkaufen {0}.', 'Sie kombiniert das Kleid mit {0}. / Sie handelt mit {0}. / Die Ausstellung widmet sich {0}.', 'Der Wert {0} ist schwer zu schätzen. / Die Auswahl {0} ist groß. / Der Verkauf {0} läuft gut.');
  context('care', '{0} {ist|sind} gerade im Angebot. / {0} {ist|sind} im Drogeriemarkt erhältlich.',
    'Sie verwendet {0}. / Ich suche {0}.', 'Ich bin mit {0} zufrieden. / Sie fragt nach {0}.',
    'Der Preis {0} ist gesunken. / Die Inhaltsstoffe {0} stehen auf der Verpackung.');
  context('supply', '{0} {ist|sind} im Schrank.', 'Ich kaufe {0}.', 'Sie fragt nach {0}.', 'Die Qualität {0} überzeugt mich.');
  context('grooming', '{0} {liegt|liegen} im Bad.', 'Ich suche {0}. / Sie benutzt {0}.',
    'Sie kämmt sich mit {0}.', 'Die Farbe {0} gefällt mir. / Das Material {0} ist angenehm.');
  context('personal', '{0} {liegt|liegen} im Bad.', 'Ich suche {0}. / Sie benutzt {0}.',
    'Ich bin mit {0} zufrieden.', 'Die Handhabung {0} ist einfach. / {Der Griff|Die Griffe} {0} {ist|sind} aus Kunststoff.');
  context('office', '{0} {steht|stehen} am Fenster. / {0} {wird|werden} morgen geliefert.',
    'Wir bestellen {0}. / Wir kaufen {0} für das Büro.', 'Ich bin mit {0} zufrieden. / Sie fragt nach {0}.',
    'Die Höhe {0} ist ideal. / Die Lieferung {0} dauert eine Woche.');
  context('device', '{0} {funktioniert|funktionieren} wieder.', 'Wir testen {0}. / Sie bestellt {0}.',
    'Sie fragt nach {0}. / Wir arbeiten mit {0}.', 'Die Reparatur {0} lohnt sich. / Der Preis {0} ist hoch.');
  context('note', '{0} {liegt|liegen} auf dem Küchentisch. / {0} {erinnert|erinnern} mich an den Termin.',
    'Sie liest {0}. / Er hinterlässt {0}.', 'Die Telefonnummer steht auf {0}. / Ich suche nach {0}.',
    'Der Inhalt {0} blieb geheim. / Die letzte Zeile {0} ist kaum lesbar.');
  context('document', '{0} {liegt|liegen} auf dem Schreibtisch. / {0} {ist|sind} verschwunden.',
    'Sie liest {0}. / Ich finde {0} in der Schublade.', 'Ich suche nach {0}.',
    'Der Inhalt {0} blieb geheim. / Eine Kopie {0} liegt im Archiv.');
  context('calendar', '{0} {hängt|hängen} an der Wand.', 'Ich suche {0}.', 'Ich suche nach {0}.', 'Das Titelbild {0} gefällt mir.');
  context('paper', '{0} {liegt|liegen} auf dem Tisch.', 'Wir brauchen {0}.', 'Sie fragt nach {0}.', 'Die Oberfläche {0} ist glatt.');
  context('picture', '{0} {hängt|hängen} im Flur.', 'Sie malt {0}.', 'Was hältst du von {0}? / Sie fragt nach {0}.', 'Die Farben {0} leuchten.');
  context('vehicle', '{0} {steht|stehen} vor dem Haus. / {0} {blockiert|blockieren} die Einfahrt.',
    'Wir mieten {0}. / Sie fotografiert {0}.', 'Wir fahren mit {0} durch die Stadt. / Ich bin mit {0} zufrieden.',
    'Die Reparatur {0} ist teuer. / Der Preis {0} ist hoch.');
  context('taxi', '{0} {wartet|warten} am Bahnhof.', 'Ich suche {0}.', 'Wir fahren mit {0} zum Hotel.', 'Die Farbe {0} fällt auf.');

  context('patience', '{0} zahlt sich aus.', 'Die Arbeit erfordert {0}.', 'Sie erklärt es mit {0}.', 'Das Ergebnis war ein Beweis {0}.');
  context('courage', '{0} ist hier gefragt.', 'Dafür braucht man {0}.', 'Er handelte mit {0}.', 'Das war ein Zeichen {0}.');
  context('honesty', '{0} kann wehtun.', 'Ich schätze {0}.', 'Er antwortete mit {0}.', 'Trotz {0} blieb ein Zweifel.');
  context('humour', '{0} kommt gut an.', 'Ich mag {0}.', 'Sie erzählt die Geschichte mit {0}.', 'Die Wirkung {0} ist erstaunlich.');
  context('curiosity', '{0} treibt sie an.', 'Das weckte {0}.', 'Er sah sich mit {0} um.', 'Trotz {0} fragte sie nicht nach.');
  context('passion', '{0} ist ansteckend.', 'Der Beruf verlangt {0}.', 'Sie singt mit {0}.', 'Das Konzert war Ausdruck {0}.');
  context('reason', '{0} setzt sich durch.', 'Die Lage erfordert {0}.', 'Sie lässt sich von {0} leiten.', 'Das ist eine Frage {0}.');
  context('pride', '{0} ist ihm anzusehen.', 'Sie empfindet {0}.', 'Er spricht mit {0} über seine Arbeit.', 'Trotz {0} blieb sie bescheiden.');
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

  context('drink', '{0} {schmeckt|schmecken} mir gut.', 'Sie trinkt {0}.', 'Sie fragt nach {0}.', 'Der Geschmack {0} ist unverwechselbar.');
  context('soup', '{0} schmeckt mir gut.', 'Wir kochen {0}.', 'Sie fragt nach {0}.', 'Der Duft {0} zieht durch die Küche.');
  context('food', '{0} {schmeckt|schmecken} mir gut.', 'Wir kaufen {0}.', 'Sie fragt nach {0}.', 'Der Preis {0} ist gestiegen.');
  context('weather', '{0} {erschwert|erschweren} die Fahrt.', 'Wir erwarten {0}.', 'Wir rechnen mit {0}.', 'Wegen {0} bleiben wir zu Hause.');
  context('air', '{0} tut gut.', 'Wir brauchen {0}.', 'Sie sehnt sich nach {0}.', 'Die Wirkung {0} ist spürbar.');


  // Keep the wider determiner vocabulary where the meaning allows it.
  for (const name of ['clothes', 'laundry', 'accessory', 'personal', 'grooming', 'device', 'office', 'vehicle', 'care', 'supply']) {
    patterns[name].acc.push({ t: 'Wir brauchen {0}.', kein: true, no: ['jed'] });
  }
  for (const name of ['people', 'child', 'animal', 'family']) {
    patterns[name].dat.push({ t: 'Wir helfen {0}.' });
  }
  context('observation', 'Im Hintergrund {ist|sind} {0} zu sehen.', 'Wir sehen {0} im Film.',
    'Die Kamera folgt {0}.', 'Das Foto {0} ist gelungen.');
  context('object', '{0} {ist|sind} auf dem Foto zu sehen.', 'Ich erkenne {0} auf dem Foto.',
    'Sie fragt nach {0}.', 'Ein Foto {0} liegt vor.');
  context('heat', '{0} kann gefährlich sein.', 'Für den Versuch brauchen wir {0}.',
    'Sei vorsichtig mit {0}!', 'Die Temperatur {0} wird gemessen.');
  context('delivery', '{0} {ist|sind} bereits da.', 'Wir prüfen {0}.',
    'Ich frage nach {0}.', 'Die Qualität {0} wird geprüft.');
  context('emotion', '{0} überrascht mich.', 'Ich bemerke {0}.', 'Sie reagiert mit {0}.', 'Trotz {0} bleibt sie ruhig.');

  const fallback = { person: 'people', animal: 'animal', thing: 'object', weather: 'weather', food: 'food', quality: 'emotion' };
  // The plural Papiere means documents rather than sheets of paper.
  const papers = { context: 'document', preferred: ['wichtig', 'vertraulich'], acceptable: ['alt'] };
  function profile(noun, plural) {
    return plural && noun.lemma === 'Papier' ? papers : entries.get(noun.lemma);
  }

  function frames(noun, caseKey, plural, degree, variant) {
    let name = profile(noun, plural)?.context || fallback[noun.cat];
    if (degree === 'nom') name = 'people';
    if (degree === 'p1' || degree === 'p2') {
      if (noun.cat === 'person' || noun.cat === 'animal') name = 'observation';
      if (noun.cat === 'thing') name = 'object';
      if (noun.cat === 'food') name = degree === 'p1' ? 'heat' : 'delivery';
      if (noun.cat === 'quality') name = 'emotion';
    }
    if (variant === 'strong' && plural && name === 'family') name = 'familyRoles';

    if (variant === 'strong' && plural && caseKey === 'gen') {
      if (name === 'laundry') return [{ t: 'Die Herstellung {0} ist aufwendig.' }];
      if (name === 'accessory') return [{ t: 'Die Auswahl {0} ist groß.' }, { t: 'Der Verkauf {0} läuft gut.' }];
    }
    // A single shoe can be tried on or lost. Wearing one needs extra context.
    const options = patterns[name][caseKey];
    if (!plural && caseKey === 'acc' && wornInPairs.has(noun.lemma)) {
      return options.filter(f => f.t !== 'Sie trägt {0}.');
    }
    return options;
  }

  return { entries, profile, frames, personalItems };
});
