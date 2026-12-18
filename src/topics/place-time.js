(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory(require('../core/context-drill.js'), require('../core/declension.js'), require('../core/cloze.js'));
  } else {
    const e = root.Etudes;
    e.topics.push(factory(e.contextDrill, e.declension, e.cloze));
  }
})(globalThis, function (drill, declension, cloze) {
  'use strict';

  const groups = {
    people: { label: 'People and home', examples: [] },
    countries: { label: 'Cities and countries', examples: [] },
    places: { label: 'Inside, on and at', examples: [] },
    spans: { label: 'Time spans', examples: [] },
    calendar: { label: 'Dates and clock times', examples: [] },
    limits: { label: 'Starts, limits and events', examples: [] },
  };

  function add(group, focus, word, cue, meaning, frame, answer, explain, alts = []) {
    const gap = cloze.gap('rewrite', 'Complete place or time phrase', '', answer,
      { alts, punctuation: frame.endsWith('_.') ? '.' : undefined });
    groups[group].examples.push({ focus, word, prompt: { label: meaning, text: cue }, frame, gap, explain });
  }

  const directions = ['Wo?', 'Wohin?', 'Woher?'];
  function local(group, cue, forms, frames, rules, meanings = directions) {
    forms.forEach((variants, i) => {
      const [answer, ...alts] = variants.split('|');
      add(group, directions[i], cue.replace(/^(der|die|das) /, ''), cue, meanings[i], frames[i], answer, rules[i], alts);
    });
  }

  function phrase(prep, form) {
    const [article, noun] = form.split(' ');
    const gap = declension.contractionGap(prep, article);
    return [gap.answer, ...gap.alts].map(prefix => prefix + ' ' + noun).join('|');
  }

  // With people the same dative form follows all three prepositions.
  const persons = [
    ['der Arzt', 'dem Arzt'], ['die Ärztin', 'der Ärztin'], ['der Zahnarzt', 'dem Zahnarzt'],
    ['die Zahnärztin', 'der Zahnärztin'], ['der Friseur', 'dem Friseur'], ['die Friseurin', 'der Friseurin'],
    ['der Anwalt', 'dem Anwalt'], ['die Anwältin', 'der Anwältin'], ['der Kunde', 'dem Kunden'],
    ['die Kundin', 'der Kundin'], ['die Eltern', 'den Eltern'], ['die Großeltern', 'den Großeltern'],
  ];
  for (const [i, [cue, dat]] of persons.entries()) {
    const forms = ['bei', 'zu', 'von'].map(prep => phrase(prep, dat));
    const frames = [
      ['Ich bin gerade _.', 'Ich muss heute noch _.', 'Ich komme gerade _.'],
      ['Lea ist noch _.', 'Morgen geht Lea _.', 'Lea kommt eben _ zurück.'],
      ['Ben ist schon _.', 'Ben fährt gleich _.', 'Ben ist auf dem Rückweg _.'],
    ];
    local('people', cue, forms, frames[i % frames.length],
      ['Use bei with the dative for a visit.', 'Use zu with the dative for a visit as the destination.',
        'Use von with the dative when returning from a person.']);
  }
  local('people', 'das Haus · home', ['zu Hause|zuhause', 'nach Hause|nachhause', 'von zu Hause aus|von zuhause aus|von zu Hause|von zuhause'],
    ['Ich bleibe heute _.', 'Wir gehen jetzt _.', 'Heute arbeite ich _.'],
    ['At home is zu Hause.', 'Use nach Hause for going home.', 'For working from home use von zu Hause aus.']);

  const countries = ['Deutschland', 'Österreich', 'Italien', 'Slowenien', 'Frankreich', 'Berlin', 'Wien',
    'die Schweiz', 'die Türkei', 'die Ukraine', 'die USA', 'die Niederlande'];
  for (const [i, cue] of countries.entries()) {
    const [, name] = cue.split(' ');
    const forms = !name ? ['in ' + cue, 'nach ' + cue, 'aus ' + cue]
      : name === 'USA' ? ['in den USA', 'in die USA', 'aus den USA']
      : name === 'Niederlande' ? ['in den Niederlanden', 'in die Niederlande', 'aus den Niederlanden']
      : ['in der ' + name, 'in die ' + name, 'aus der ' + name];
    local('countries', cue, forms,
      i % 2 ? ['Wir verbringen den Sommer _.', 'Im Mai fliege ich _.', 'Die Gäste kommen ursprünglich _.']
        : ['Meine Schwester lebt _.', 'Nächste Woche reisen wir _.', 'Meine Nachbarin stammt _.'],
      name ? ['For location use in with the dative.', 'For a destination with an article use in and the accusative.',
        'For origin use aus with the dative.']
        : ['Use in for a location without an article.', 'Use nach with a city or a country without an article.',
          'Use aus for a city or country of origin.']);
  }

  // Explicit spatial cues distinguish entering a building from going up to it.
  for (const [cue, dat, acc] of [
    ['das Büro', 'dem Büro', 'das Büro'], ['das Haus', 'dem Haus', 'das Haus'],
    ['die Küche', 'der Küche', 'die Küche'], ['der Garten', 'dem Garten', 'den Garten'],
    ['das Zimmer', 'dem Zimmer', 'das Zimmer'], ['der Keller', 'dem Keller', 'den Keller'],
    ['die Garage', 'der Garage', 'die Garage'], ['der Park', 'dem Park', 'den Park'],
    ['die Bibliothek', 'der Bibliothek', 'die Bibliothek'], ['das Museum', 'dem Museum', 'das Museum'],
  ]) {
    local('places', cue, [phrase('in', dat), phrase('in', acc), 'aus ' + dat],
      ['Lea wartet _.', 'Lea geht jetzt _.', 'Lea kommt gerade _.'],
      ['Inside a place, use in with the dative.', 'For entering a place, use in with the accusative.',
        'For leaving the inside of a place, use aus with the dative.'],
      ['Inside', 'Into', 'Out of']);
  }
  local('places', 'der Tisch', ['auf dem Tisch', 'auf den Tisch', 'vom Tisch|von dem Tisch'],
    ['Die Tasse steht _.', 'Ich stelle die Tasse _.', 'Ich nehme die Tasse _.'],
    ['On a surface, use auf with the dative.', 'For movement onto a surface, use auf with the accusative.',
      'For removal from a surface, use von with the dative.'], ['On top of', 'Onto', 'Off']);
  local('places', 'die Wand', ['an der Wand', 'an die Wand', 'von der Wand'],
    ['Das Bild hängt _.', 'Ich hänge das Bild _.', 'Ich nehme das Bild _.'],
    ['For attachment use an with the dative.', 'For the target of an attachment use an with the accusative.',
      'For removal use von with the dative.'], ['On', 'Onto', 'Off']);
  local('places', 'das Meer', ['am Meer|an dem Meer', 'ans Meer|an das Meer', 'vom Meer|von dem Meer'],
    ['Wir wohnen direkt _.', 'Wir fahren morgen _.', 'Wir kommen gerade _ zurück.'],
    ['Use an with the dative for a location by the sea.', 'Use an with the accusative for a destination by the sea.',
      'Use von with the dative for the return journey.'], ['By the sea', 'To the seaside', 'Back from the seaside']);

  const numbers = ['', 'ein', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht', 'neun', 'zehn', 'elf', 'zwölf',
    'dreizehn', 'vierzehn', 'fünfzehn', 'sechzehn', 'siebzehn', 'achtzehn', 'neunzehn'];
  for (const [unit, acc, dat, counts] of [
    ['Tag', 'Tage', 'Tagen', [2, 5, 10]], ['Woche', 'Wochen', 'Wochen', [2, 3, 6]],
    ['Monat', 'Monate', 'Monaten', [2, 4, 8]], ['Jahr', 'Jahre', 'Jahren', [2, 3, 5]],
  ]) {
    for (const [i, n] of counts.entries()) {
      function span(prep, form, meaning, frame, rule) {
        add('spans', prep, unit, numbers[n] + ' ' + acc, meaning, frame,
          prep + ' ' + numbers[n] + ' ' + form, rule, [prep + ' ' + n + ' ' + form]);
      }
      span('seit', dat, 'For this long and still continuing', ['Ich wohne _ hier.', 'Ich arbeite _ hier.', 'Wir kennen uns _.'][i],
        'An ongoing duration takes seit and the dative. German uses the present tense here.');
      span('vor', dat, 'This long ago', ['Ich bin _ hierhergezogen.', 'Wir haben uns _ kennengelernt.', 'Lea hat _ geheiratet.'][i],
        'Count backwards from now with vor and the dative.');
      span('in', dat, 'This far in the future', ['Wir ziehen _ um.', 'Der Kurs beginnt _.', 'Wir treffen uns _ wieder.'][i],
        'Count forwards from now with in and the dative.');
      span('für', acc, 'For a planned duration · use a preposition', ['Wir mieten das Haus _.', 'Lea geht _ nach Wien.', 'Ben bleibt _ in Berlin.'][i],
        'A planned period takes für and the accusative.');
    }
  }

  for (const day of ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag']) {
    add('calendar', 'am', day, day, 'On that day', 'Der Kurs beginnt _.', 'am ' + day,
      'Use am for a particular weekday.', ['an dem ' + day]);
  }
  for (const month of ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember']) {
    add('calendar', 'im', month, month, 'In that month', 'Wir fahren _ in Urlaub.', 'im ' + month,
      'Use im for a month.');
  }
  for (const hour of [7, 8, 9, 10, 11, 12, 14, 15, 16, 17, 18, 19]) {
    add('calendar', 'um', 'Uhr', hour + ' Uhr', 'At exactly this time · include Uhr', hour < 12 ? 'Der Zug fährt _ ab.' : 'Der Film beginnt _.', 'um ' + hour + ' Uhr',
      'Use um for a clock time.', ['um ' + numbers[hour] + ' Uhr']);
  }

  for (const [day, event] of [['Montag', 'die Sitzung'], ['Dienstag', 'das Treffen'], ['Mittwoch', 'die Konferenz'],
    ['Donnerstag', 'das Seminar'], ['Freitag', 'der Unterricht'], ['Samstag', 'der Kurs']]) {
    add('limits', 'ab', day, day, 'Starting on this day · one preposition', 'Die neue Regel gilt _.', 'ab ' + day,
      'Use ab to mark a starting point.');
    add('limits', 'von', day, day, 'From this day onwards · two-part phrase', 'Ich arbeite _ in Berlin.', 'von ' + day + ' an',
      'The starting point sits between von and an.');
    add('limits', 'bis', day, day, 'Until this day · without an article', 'Das Büro bleibt _ geschlossen.', 'bis ' + day,
      'Use bis directly before a weekday without an article.');
    const [article, noun] = event.split(' ');
    const dat = article === 'die' ? 'der' : 'dem';
    const genitive = ({ Treffen: 'Treffens', Seminar: 'Seminars', Unterricht: 'Unterrichts', Kurs: 'Kurses' })[noun] || noun;
    add('limits', 'während', noun, event, 'Throughout the event · formal written German', 'Bitte lassen Sie _ Ihr Handy ausgeschaltet.',
      'während ' + (article === 'die' ? 'der ' : 'des ') + genitive, 'Use während with the genitive for the time during an event.');
    add('limits', 'bis zu', noun, event, 'Until this event · include the definite article', 'Es bleibt noch Zeit _.',
      (dat === 'der' ? 'bis zur ' : 'bis zum ') + noun, 'Before an event with an article, use bis zu and the dative.',
      ['bis zu ' + dat + ' ' + noun]);
  }
  for (const meal of ['Frühstück', 'Mittagessen', 'Abendessen', 'Essen', 'Kochen', 'Backen']) {
    add('limits', 'bei', meal, 'das ' + meal, 'While doing this · use a contraction', 'Wir hören _ Musik.',
      'beim ' + meal, 'Use bei with the dative for an activity. Bei dem contracts to beim.');
  }
  for (const [word, amount, gen, dat, alt] of [
    ['Tag', 'ein Tag', 'eines Tages', 'einem Tag', 'innerhalb eines Tags'],
    ['Woche', 'eine Woche', 'einer Woche', 'einer Woche'],
    ['Monat', 'ein Monat', 'eines Monats', 'einem Monat'],
    ['Jahr', 'ein Jahr', 'eines Jahres', 'einem Jahr', 'innerhalb eines Jahrs'],
    ['Tag', 'zwei Tage', 'zweier Tage', 'zwei Tagen', 'innerhalb von 2 Tagen'],
    ['Monat', 'drei Monate', 'dreier Monate', 'drei Monaten', 'innerhalb von 3 Monaten'],
  ]) {
    add('limits', 'innerhalb', word, amount, 'Within this time limit', 'Wir antworten _.',
      'innerhalb ' + gen, 'Use innerhalb with the genitive, or innerhalb von with the dative.',
      ['innerhalb von ' + dat, alt].filter(Boolean));
  }

  return drill.topic({
    id: 'place-time', title: 'Orts- und Zeitangaben', groups,
    subtitle: 'Choose a place or time phrase, from beim Arzt and nach Hause to seit drei Jahren.',
    intro: 'Use the cue to choose the preposition. Include the noun and any article. The question and context tell you which meaning fits.',
    hint: 'Type the whole missing phrase. Use the words in the cue and change their endings as needed.',
  });
});
