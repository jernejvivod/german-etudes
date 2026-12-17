// Reviewed clause pairs. Each side fixes the text outside the rewrite, including punctuation.
// The shared key keeps the reverse exercise out of the round until other examples have been used.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./cloze.js'));
  else root.Etudes.rewritePatterns = factory(root.Etudes.cloze);
})(globalThis, function (cloze) {
  'use strict';

  const bank = {};
  const form = (label, before, answer, after = '.', alts = []) => ({ label, before, answer, after, alts });
  const sentence = f => f.before + f.answer + f.after;
  function pair(kind, word, a, b, explain, reverse = explain) {
    const key = sentence(a);
    const pool = bank[kind] ||= [];
    pool.push({ key, word, source: key, ...b, explain }, { key, word, source: sentence(b), ...a, explain: reverse });
  }

  // In the reverse direction, supplying the main clause fixes which clause to subordinate.
  function connector(word, cause, subordinate, main, concession = false) {
    const [conj, adverb] = concession ? ['Obwohl', 'Trotzdem'] : ['Weil', 'Deshalb'];
    pair('connector', word,
      form('Mit ' + conj.toLowerCase(), '', conj + ' ' + subordinate, ', ' + main + '.'),
      form('Mit ' + adverb.toLowerCase(), cause + '. ', adverb + ' ' + main),
      conj + ' sends the finite verb to the end of its clause. ' + adverb + ' takes first position, so the verb comes next.');
  }
  connector('regnen', 'Es regnet', 'es regnet', 'bleiben wir zu Hause');
  connector('Zug', 'Der Zug fällt aus', 'der Zug ausfällt', 'nehmen wir den Bus');
  connector('Schlüssel', 'Ich habe den Schlüssel vergessen', 'ich den Schlüssel vergessen habe', 'warte ich draußen');
  connector('müde', 'Lea ist müde', 'Lea müde ist', 'geht sie ins Bett');
  connector('verpassen', 'Wir haben den Bus verpasst', 'wir den Bus verpasst haben', 'gehen wir zu Fuß');
  connector('schneien', 'Es schneit', 'es schneit', 'fahren wir langsam');
  connector('krank', 'Paul war krank', 'Paul krank war', 'blieb er zu Hause');
  connector('arbeiten', 'Ich muss arbeiten', 'ich arbeiten muss', 'kann ich nicht mitkommen');
  connector('regnen', 'Es regnet stark', 'es stark regnet', 'gehe ich spazieren', true);
  connector('regnen', 'Es regnet', 'es regnet', 'gehe ich spazieren', true);
  connector('müde', 'Er ist müde', 'er müde ist', 'arbeitet er weiter', true);
  connector('Zeit', 'Wir hatten wenig Zeit', 'wir wenig Zeit hatten', 'haben wir alles geschafft', true);
  connector('üben', 'Ich übe jeden Tag', 'ich jeden Tag übe', 'mache ich noch Fehler', true);
  connector('aufstehen', 'Anna ist früh aufgestanden', 'Anna früh aufgestanden ist', 'kam sie zu spät', true);
  connector('teuer', 'Die Wohnung ist teuer', 'die Wohnung teuer ist', 'mieten wir sie', true);
  connector('Fahrrad', 'Es war kalt', 'es kalt war', 'fuhr ich mit dem Fahrrad', true);

  function condition(word, subject, rest, finite, result) {
    pair('conditional', word,
      form('Mit wenn', '', 'Wenn ' + [subject, rest, finite].join(' '), ', ' + result + '.'),
      form('Ohne wenn', '', [cloze.capitalize(finite), subject, rest].join(' '), ', ' + result + '.'),
      'With wenn, ' + finite + ' comes last. Without wenn, move it before the subject. Keep the same tense and mood.');
  }
  condition('Zeit', 'ich', 'mehr Zeit', 'hätte', 'würde ich kommen');
  condition('wissen', 'ich', 'das gewusst', 'hätte', 'wäre ich geblieben');
  condition('abfahren', 'wir', 'früher abgefahren', 'wären', 'hätten wir den Zug erreicht');
  condition('können', 'du', 'mir helfen', 'könntest', 'wäre ich froh');
  condition('Geld', 'wir', 'genug Geld', 'hätten', 'würden wir verreisen');
  condition('gesund', 'sie', 'gesund', 'wäre', 'käme sie mit');
  condition('anrufen', 'er', 'mich angerufen', 'hätte', 'hätte ich ihm geholfen');
  condition('Wetter', 'das Wetter', 'besser', 'wäre', 'gingen wir schwimmen');
  condition('lernen', 'du', 'mehr gelernt', 'hättest', 'hättest du bestanden');
  condition('frei', 'ihr', 'morgen frei', 'habt', 'kommt doch vorbei');
  condition('Frage', 'Sie', 'noch Fragen', 'haben', 'rufen Sie uns an');
  condition('bleiben', 'es', 'trocken', 'bleibt', 'spielen wir draußen');
  condition('Zug', 'der Zug', 'pünktlich', 'ist', 'schaffen wir den Anschluss');
  condition('Hilfe', 'du', 'Hilfe', 'brauchst', 'sag mir Bescheid');
  condition('kommen', 'ihr', 'früher gekommen', 'wärt', 'hättet ihr uns noch gesehen');

  function infinitive(word, main, clause, phrase) {
    pair('infinitive', word, form(main.startsWith('Sie ') ? 'Mit dass · sie (Singular)' : 'Mit dass', main + ', ', 'dass ' + clause),
      form('Mit zu', main + ', ', phrase),
      'Both clauses have the same subject. Drop the repeated subject and use the infinitive phrase ' + phrase + '.',
      'After dass, restore the subject from the main clause and put the finite verb last (' + clause + ').');
  }
  infinitive('kommen', 'Ich hoffe', 'ich kommen kann', 'kommen zu können');
  infinitive('anrufen', 'Er verspricht', 'er mich anruft', 'mich anzurufen');
  infinitive('helfen', 'Wir hoffen', 'wir helfen können', 'helfen zu können');
  infinitive('aufstehen', 'Sie verspricht', 'sie früh aufsteht', 'früh aufzustehen');
  infinitive('vergessen', 'Ich fürchte', 'ich den Schlüssel vergessen habe', 'den Schlüssel vergessen zu haben');
  infinitive('ankommen', 'Wir hoffen', 'wir pünktlich ankommen', 'pünktlich anzukommen');
  infinitive('bestehen', 'Er hofft', 'er die Prüfung besteht', 'die Prüfung zu bestehen');
  infinitive('verlieren', 'Ich glaube', 'ich mein Handy verloren habe', 'mein Handy verloren zu haben');
  infinitive('machen', 'Sie behauptet', 'sie alles richtig gemacht hat', 'alles richtig gemacht zu haben');
  infinitive('bleiben', 'Ich hoffe', 'ich hier bleiben darf', 'hier bleiben zu dürfen');
  infinitive('kennen', 'Er glaubt', 'er den Weg kennt', 'den Weg zu kennen');
  infinitive('wiedersehen', 'Wir hoffen', 'wir euch bald wiedersehen', 'euch bald wiederzusehen');
  infinitive('mitbringen', 'Ich verspreche', 'ich das Buch mitbringe', 'das Buch mitzubringen');
  infinitive('laufen', 'Er behauptet', 'er nach Hause gelaufen ist', 'nach Hause gelaufen zu sein');
  infinitive('schließen', 'Wir glauben', 'wir die Tür geschlossen haben', 'die Tür geschlossen zu haben');

  const purposeCue = 'Ziel ausdrücken · um … zu oder damit?';
  function purpose(word, main, clause, phrase, goal) {
    const explain = 'The same person performs both actions. Use um … zu without a second subject, or damit with the finite verb last.';
    pair('purpose', word, form('Mit damit', main + ', ', 'damit ' + clause),
      form('Mit um … zu', main + ', ', 'um ' + phrase), explain);
    if (goal) bank.purpose.push({ key: main + ', damit ' + clause + '.', word, source: main + '. ' + goal + '.',
      ...form(purposeCue, main + ', ', 'um ' + phrase, '.', ['damit ' + clause]), explain });
  }
  purpose('lernen', 'Ich lerne viel', 'ich die Prüfung bestehe', 'die Prüfung zu bestehen', 'Ich will die Prüfung bestehen');
  purpose('sparen', 'Wir sparen', 'wir ein Haus kaufen können', 'ein Haus kaufen zu können');
  purpose('schlafen', 'Er trägt Ohrstöpsel', 'er besser schläft', 'besser zu schlafen', 'Er will besser schlafen');
  purpose('Zug', 'Wir beeilen uns', 'wir den Zug erreichen', 'den Zug zu erreichen', 'Wir wollen den Zug erreichen');
  purpose('Licht', 'Ich mache das Licht an', 'ich besser sehen kann', 'besser sehen zu können');
  purpose('fit', 'Sie läuft jeden Tag', 'sie fit bleibt', 'fit zu bleiben', 'Sie will fit bleiben');
  purpose('einkaufen', 'Ich gehe auf den Markt', 'ich Gemüse einkaufe', 'Gemüse einzukaufen', 'Ich will Gemüse einkaufen');
  purpose('abholen', 'Wir fahren zum Bahnhof', 'wir Paul abholen', 'Paul abzuholen', 'Wir wollen Paul abholen');
  purpose('lesen', 'Er setzt die Brille auf', 'er lesen kann', 'lesen zu können');
  purpose('Ruhe', 'Ich schließe die Tür', 'ich in Ruhe arbeiten kann', 'in Ruhe arbeiten zu können');

  function differentSubjects(word, main, goal, clause) {
    const source = main + '. ' + goal + '.';
    bank.purpose.push({ key: source, word, source, ...form(purposeCue, main + ', ', 'damit ' + clause),
      explain: 'The subject changes. Use damit and keep the new subject. Move the finite verb to the end.' });
  }
  differentSubjects('verstehen', 'Ich spreche langsam', 'Du sollst mich verstehen', 'du mich verstehst');
  differentSubjects('schlafen', 'Wir sind leise', 'Das Baby soll schlafen können', 'das Baby schlafen kann');
  differentSubjects('helfen', 'Sie ruft mich an', 'Ich soll ihr helfen', 'ich ihr helfe');
  differentSubjects('finden', 'Ich schicke dir die Adresse', 'Du sollst das Haus finden', 'du das Haus findest');
  differentSubjects('sehen', 'Er tritt zur Seite', 'Wir sollen besser sehen können', 'wir besser sehen können');
  differentSubjects('sitzen', 'Wir bringen Stühle mit', 'Alle sollen sitzen können', 'alle sitzen können');
  differentSubjects('ankommen', 'Ich wecke dich früh', 'Du sollst pünktlich ankommen', 'du pünktlich ankommst');
  differentSubjects('fahren', 'Sie leiht mir ihr Auto', 'Ich soll zur Arbeit fahren können', 'ich zur Arbeit fahren kann');
  differentSubjects('Kind', 'Er öffnet die Tür', 'Die Kinder sollen hereinkommen', 'die Kinder hereinkommen');
  differentSubjects('aufstehen', 'Ich stelle den Wecker', 'Wir sollen rechtzeitig aufstehen', 'wir rechtzeitig aufstehen');

  function attribute(word, noun, relative, expanded, rest, passive = false) {
    const part = passive ? 'Partizip II' : 'Partizip I';
    pair('attribute', word,
      form(passive ? 'Relativsatz · Vorgangspassiv im Präteritum' : 'Relativsatz · Präsens', noun + ', ', relative, ', ' + rest + '.'),
      form('Mit ' + part, '', expanded, ' ' + rest + '.'),
      (passive ? 'The noun receives the action. Use Partizip II' : 'The noun performs the action. Use the infinitive plus -d')
        + ' with an adjective ending before the noun.',
      'Use a relative pronoun matching ' + noun + ' and put the finite verb last.' +
        (passive ? ' The noun receives the action, so use the participle with wurde or wurden.' : ' The noun performs the action.'));
  }
  attribute('stehen', 'Der Mann', 'der dort steht', 'Der dort stehende Mann', 'winkt');
  attribute('spielen', 'Die Kinder', 'die im Garten spielen', 'Die im Garten spielenden Kinder', 'lachen');
  attribute('warten', 'Die Frau', 'die draußen wartet', 'Die draußen wartende Frau', 'ist meine Tante');
  attribute('schlafen', 'Das Kind', 'das neben mir schläft', 'Das neben mir schlafende Kind', 'ist müde');
  attribute('fahren', 'Der Zug', 'der nach Wien fährt', 'Der nach Wien fahrende Zug', 'hat Verspätung');
  attribute('arbeiten', 'Die Leute', 'die hier arbeiten', 'Die hier arbeitenden Leute', 'sind freundlich');
  attribute('bellen', 'Ein Hund', 'der laut bellt', 'Ein laut bellender Hund', 'weckt uns');
  attribute('singen', 'Eine Frau', 'die leise singt', 'Eine leise singende Frau', 'sitzt am Fenster');
  attribute('schreiben', 'Der Brief', 'der gestern geschrieben wurde', 'Der gestern geschriebene Brief', 'liegt hier', true);
  attribute('öffnen', 'Die Tür', 'die eben geöffnet wurde', 'Die eben geöffnete Tür', 'fällt wieder zu', true);
  attribute('bauen', 'Das Haus', 'das 1990 gebaut wurde', 'Das 1990 gebaute Haus', 'steht leer', true);
  attribute('bestellen', 'Die Bücher', 'die gestern bestellt wurden', 'Die gestern bestellten Bücher', 'sind schon da', true);
  attribute('reparieren', 'Ein Fahrrad', 'das gerade repariert wurde', 'Ein gerade repariertes Fahrrad', 'steht im Hof', true);
  attribute('einladen', 'Die Gäste', 'die zur Feier eingeladen wurden', 'Die zur Feier eingeladenen Gäste', 'kommen bald', true);
  attribute('verkaufen', 'Das Auto', 'das letzte Woche verkauft wurde', 'Das letzte Woche verkaufte Auto', 'war fast neu', true);

  // The speaker and the reporting frame are explicit, so no change of time or place is implied.
  function report(word, direct, indirect, { plural = false, substitute = false, main } = {}) {
    const speakers = plural ? [['Mia und Leo', 'sie'], ['Ben und Eva', 'sie']] : [['Mia', 'sie'], ['Leo', 'er']];
    for (const [index, [name, pronoun]] of speakers.entries()) {
      const prefix = name + (plural ? ' sagen' : ' sagt');
      const source = prefix + ': „' + (plural ? 'Wir ' : 'Ich ') + direct + '.“';
      const mood = substitute ? 'Konjunktiv II als Ersatz' : 'Konjunktiv I';
      const parts = indirect.split(' ');
      const finite = parts.pop();
      const target = index === 0
        ? form('Indirekte Rede · mit dass · ' + mood, prefix + ', ', 'dass ' + pronoun + ' ' + indirect)
        : form('Indirekte Rede · ohne dass · ' + mood, prefix + ', ', pronoun + ' ' + (main || [finite, ...parts].join(' ')));
      (bank.reported ||= []).push({ key: direct, word, source, ...target,
        explain: (substitute ? 'Konjunktiv I looks like the indicative here, so use Konjunktiv II.' :
          'Use Konjunktiv I for reported speech.') + ' Change the speaker to ' + pronoun +
          (index === 0 ? ' and put the finite verb last.' : ' and keep the finite verb in second position.') });
    }
  }
  report('krank', 'bin krank', 'krank sei');
  report('Zeit', 'habe keine Zeit', 'keine Zeit habe');
  report('kommen', 'komme später', 'später komme');
  report('bleiben', 'bleibe hier', 'hier bleibe');
  report('arbeiten', 'muss arbeiten', 'arbeiten müsse');
  report('helfen', 'kann helfen', 'helfen könne');
  report('anrufen', 'rufe später an', 'später anrufe', { main: 'rufe später an' });
  report('lesen', 'habe das Buch gelesen', 'das Buch gelesen habe');
  report('ankommen', 'bin gut angekommen', 'gut angekommen sei');
  report('schreiben', 'werde einen Brief schreiben', 'einen Brief schreiben werde');
  report('fertig', 'sind fertig', 'fertig seien', { plural: true });
  report('Geld', 'haben kein Geld', 'kein Geld hätten', { plural: true, substitute: true });
  report('warten', 'müssen warten', 'warten müssten', { plural: true, substitute: true });
  report('finden', 'haben die Lösung gefunden', 'die Lösung gefunden hätten', { plural: true, substitute: true });
  report('fahren', 'können nicht fahren', 'nicht fahren könnten', { plural: true, substitute: true });

  // One prompt elicits the mood from a real situation. The other practises verb-first wishes.
  function wish(word, reality, finite, rest) {
    const source = 'Leider ' + reality + '.';
    const answer = 'ich ' + finite + ' ' + rest;
    const explain = 'Use Konjunktiv II for an unreal wish. For a past wish, use hätte or wäre and the participle.';
    bank.wish.push({ key: source, word, source, ...form('Gegenteil wünschen · Konjunktiv II', 'Ich wünschte, ', answer), explain },
      { key: source, word, source: 'Ich wünschte, ' + answer + '.', ...form('Wunsch · Verb zuerst · doch', '',
        cloze.capitalize(finite) + ' ich doch ' + rest, '!'), explain: 'Move ' + finite + ' before the subject and add doch after it.' });
  }
  bank.wish = [];
  wish('Zeit', 'habe ich keine Zeit', 'hätte', 'Zeit');
  wish('Urlaub', 'bin ich nicht im Urlaub', 'wäre', 'im Urlaub');
  wish('schwimmen', 'kann ich nicht schwimmen', 'könnte', 'schwimmen');
  wish('Geld', 'habe ich nicht genug Geld', 'hätte', 'genug Geld');
  wish('gesund', 'bin ich nicht gesund', 'wäre', 'gesund');
  wish('wissen', 'weiß ich die Antwort nicht', 'wüsste', 'die Antwort');
  wish('bleiben', 'darf ich nicht länger bleiben', 'dürfte', 'länger bleiben');
  wish('sprechen', 'kann ich nicht fließend Deutsch sprechen', 'könnte', 'fließend Deutsch sprechen');
  wish('aufstehen', 'bin ich nicht früher aufgestanden', 'wäre', 'früher aufgestanden');
  wish('lernen', 'habe ich nicht genug gelernt', 'hätte', 'genug gelernt');
  wish('anrufen', 'habe ich nicht vorher angerufen', 'hätte', 'vorher angerufen');
  wish('fahren', 'bin ich nicht mit dem Zug gefahren', 'wäre', 'mit dem Zug gefahren');
  wish('fragen', 'habe ich nicht nach dem Weg gefragt', 'hätte', 'nach dem Weg gefragt');
  wish('kommen', 'bin ich nicht pünktlich gekommen', 'wäre', 'pünktlich gekommen');
  wish('mitnehmen', 'habe ich den Schirm nicht mitgenommen', 'hätte', 'den Schirm mitgenommen');

  return bank;
});
