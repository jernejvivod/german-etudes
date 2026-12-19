(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory(require('../core/context-drill.js'), require('../core/declension.js'), require('../core/cloze.js'));
  } else {
    const e = root.Etudes;
    e.topics.push(factory(e.contextDrill, e.declension, e.cloze));
  }
})(globalThis, function (drill, declension, cloze) {
  'use strict';

  const { CASES, CASE_LABELS, GENDER_LABELS, DET_ENDINGS } = declension;
  const groups = {
    reference: { label: 'New or already known', examples: [] },
    jobs: { label: 'Professions and descriptions', examples: [] },
    amounts: { label: 'Mass nouns and plurals', examples: [] },
  };

  function article(focus, gender, kase) {
    if (focus === 'zero') return '';
    return (focus === 'der' ? 'd' : 'ein') + DET_ENDINGS[focus][gender][CASES.indexOf(kase)];
  }

  function add(group, word, gender, kase, focus, cue, frame, reason) {
    const answer = article(focus, gender, kase);
    const gap = cloze.gap('article', 'Article or 0 for no article', '', answer, { explicitZero: true });
    const prompt = { label: 'Context', text: cue };
    const form = CASE_LABELS[kase] + ' · ' + GENDER_LABELS[gender];
    const explain = reason + ' ' + form + ' → ' + (answer || '∅') + '.';
    groups[group].examples.push({ word, focus, prompt, frame, gap, explain });
  }

  // The cue establishes what both speakers know. The case can change at the second mention.
  for (const [word, gender, cue, firstCase, first, knownCase, known] of [
    ['Tisch', 'm', 'Die Küche ist leer. Irgendein Modell reicht.', 'acc', 'Wir brauchen _ Tisch.', 'nom', 'Heute kommt _ Tisch endlich an.'],
    ['Schlüssel', 'm', 'Etwas glänzt im Gras. Was ist das?', 'nom', 'Da liegt _ Schlüssel.', 'acc', 'Ich hebe _ Schlüssel auf.'],
    ['Hund', 'm', 'Was für ein Tier wünscht sich Leo?', 'acc', 'Leo möchte _ Hund.', 'dat', 'Welchen Namen würde er _ Hund geben?'],
    ['Nachbar', 'm', 'Wen hast du kennengelernt? Ich kenne noch niemanden hier.', 'acc', 'Ich habe _ Nachbarn kennengelernt.', 'dat', 'Morgen helfe ich _ Nachbarn beim Umzug.'],
    ['Zug', 'm', 'Wie kommen wir dorthin? Die Verbindung ist mir egal.', 'dat', 'Wir fahren mit _ Zug, der unterwegs nur einmal hält.', 'nom', 'Wann fährt _ Zug ab?'],
    ['Wohnung', 'f', 'Wir wollen umziehen. Noch ist nichts ausgesucht.', 'acc', 'Wir suchen _ Wohnung mit Balkon.', 'nom', 'Wie groß soll _ Wohnung sein?'],
    ['Tasche', 'f', 'Was hat jemand hier vergessen?', 'nom', 'Hier steht _ Tasche.', 'dat', 'Was ist in _ Tasche?'],
    ['Kollegin', 'f', 'Mit wem warst du essen? Ich kenne dein Team noch nicht.', 'dat', 'Ich war mit _ Kollegin essen.', 'acc', 'Wie heißt _ Kollegin?'],
    ['Lampe', 'f', 'Mein Zimmer ist zu dunkel. Das Modell ist egal.', 'acc', 'Ich brauche _ Lampe.', 'nom', 'Wie hell soll _ Lampe sein?'],
    ['Zeitung', 'f', 'Was hast du am Kiosk gekauft?', 'acc', 'Ich habe _ Zeitung gekauft.', 'dat', 'Was steht in _ Zeitung?'],
    ['Buch', 'n', 'Was liest du gerade, eine Zeitschrift oder etwas anderes?', 'acc', 'Ich lese gerade _ Buch.', 'gen', 'Wie heißt der Autor _ Buches?'],
    ['Fahrrad', 'n', 'Etwas versperrt die Tür. Was ist es?', 'nom', 'Vor der Tür steht _ Fahrrad.', 'acc', 'Bitte stell _ Fahrrad in den Hof.'],
    ['Kind', 'n', 'Wem hast du geholfen? Wir kennen die Familie beide nicht.', 'dat', 'Ich habe _ Kind geholfen.', 'nom', 'War _ Kind allein?'],
    ['Haus', 'n', 'Was haben sie am See entdeckt?', 'acc', 'Sie haben _ Haus entdeckt.', 'gen', 'Das Dach _ Hauses ist rot.'],
    ['Paket', 'n', 'Der Bote war da. Ich hatte nichts bestellt.', 'nom', 'Für mich ist _ Paket angekommen.', 'dat', 'Was ist in _ Paket?'],
  ]) {
    add('reference', word, gender, firstCase, 'ein', cue, first,
      'You introduce one countable thing or person the listener cannot yet identify. Use an indefinite article.');
    const firstArticle = article('ein', gender, firstCase);
    add('reference', word, gender, knownCase, 'der', first.replace('_', firstArticle), known,
      'Both speakers can identify the one just mentioned. Use a definite article.');
  }

  for (const [subject, word, gender, quality, who] of [
    ['Er', 'Arzt', 'm', 'guter', 'mich gestern untersucht hat'],
    ['Lea', 'Lehrerin', 'f', 'geduldige', 'uns Deutsch beibringt'],
    ['Tim', 'Koch', 'm', 'kreativer', 'heute das Menü zusammengestellt hat'],
    ['Mia', 'Architektin', 'f', 'erfahrene', 'dieses Haus entworfen hat'],
    ['Ben', 'Fahrer', 'm', 'vorsichtiger', 'uns gestern abgeholt hat'],
    ['Sara', 'Ärztin', 'f', 'ausgezeichnete', 'meinen Vater behandelt'],
    ['Ali', 'Mechaniker', 'm', 'zuverlässiger', 'unser Auto repariert hat'],
    ['Clara', 'Journalistin', 'f', 'mutige', 'diesen Artikel geschrieben hat'],
    ['Paul', 'Bäcker', 'm', 'talentierter', 'unsere Hochzeitstorte gebacken hat'],
    ['Eva', 'Anwältin', 'f', 'erfolgreiche', 'uns vor Gericht vertreten hat'],
  ]) {
    const start = subject + ' ist _ ';
    const relative = gender === 'm' ? 'der' : 'die';
    add('jobs', word, gender, 'nom', 'zero', 'Was ist ' + (subject === 'Er' ? 'er' : subject) + ' von Beruf?',
      start + word + '.', 'Simply stating a profession after sein normally takes no article.');
    add('jobs', word, gender, 'nom', 'ein', 'Describe how well this person does the job.',
      start + quality + ' ' + word + '.', 'You describe one member of a profession with a quality. Use an indefinite article.');
    add('jobs', word, gender, 'nom', 'der', 'Identify the particular person we both mean.',
      start + word + ', ' + relative + ' ' + who + '.', 'The clause identifies the particular person you both mean. Use a definite article.');
  }

  for (const [word, gender, kase, frame, general, specific] of [
    ['Wasser', 'n', 'acc', 'Ich trinke _ Wasser.', 'Was trinkst du normalerweise?', 'Dein Wasser steht neben meinem Saft. Welches der beiden Getränke trinkst du jetzt?'],
    ['Kaffee', 'm', 'acc', 'Ich mag _ Kaffee.', 'Was trinkst du generell gern?', 'Probier mal meinen Kaffee. Wie findest du ihn?'],
    ['Milch', 'f', 'dat', 'Ich koche mit _ Milch.', 'Was verwendest du gewöhnlich anstelle von Sahne?', 'Ich habe dir Milch mitgebracht. Was machst du damit?'],
    ['Salz', 'n', 'nom', 'Hier fehlt _ Salz.', 'Die Suppe ist fade. Was fehlt geschmacklich?', 'Auf jedem Tisch stehen Salz und Pfeffer. Hier steht nur Pfeffer.'],
    ['Zucker', 'm', 'acc', 'Ich brauche _ Zucker.', 'Welche Zutat brauchen wir noch zum Backen?', 'Ich habe Zucker und Mehl abgewogen. Was brauchst du davon zuerst?'],
    ['Holz', 'n', 'dat', 'Wir arbeiten mit _ Holz.', 'Welches Material verarbeiten Sie in der Regel?', 'Vor der Werkstatt liegt Holz. Was macht ihr damit?'],
    ['Brot', 'n', 'acc', 'Wir essen _ Brot.', 'Was esst ihr normalerweise zum Frühstück?', 'Hier sind Brot und Kuchen. Was davon esst ihr jetzt?'],
    ['Musik', 'f', 'acc', 'Ich höre _ Musik.', 'Was machst du oft zum Entspannen?', 'Nebenan läuft laute Musik. Hörst du sie auch?'],
    ['Buch', 'pl', 'acc', 'Ich kaufe _ Bücher.', 'Was kaufst du oft als Geschenk?', 'Hier sind die Bücher und die Hefte von deiner Liste. Was davon kaufst du?'],
    ['Kind', 'pl', 'dat', 'Sie arbeitet mit _ Kindern.', 'Mit welcher Altersgruppe arbeitet sie generell?', 'Unser Projekt hat zwei Gruppen, Kinder und Eltern. Welche Gruppe betreut sie?'],
    ['Hund', 'pl', 'acc', 'Er mag _ Hunde.', 'Welche Tierart mag er allgemein?', 'Wir haben zwei Hunde und drei Katzen. Welche unserer Tiere mag er?'],
    ['Blume', 'pl', 'nom', 'Dort wachsen _ Blumen.', 'Was wächst auf so einer Wiese?', 'Wo wachsen die Blumen, die du im Mai gepflanzt hast?'],
    ['Apfel', 'pl', 'acc', 'Ich wasche _ Äpfel.', 'Welche Obstsorte wäschst du vor dem Essen immer?', 'Hier sind unsere Äpfel und Birnen. Was wäschst du davon zuerst?'],
    ['Freund', 'pl', 'dat', 'Ich reise mit _ Freunden.', 'Reist du meist allein oder mit anderen?', 'Deine Freunde und deine Eltern fahren nach Wien. Mit welcher der beiden Gruppen reist du?'],
    ['Brief', 'pl', 'acc', 'Sie schreibt _ Briefe.', 'Was schreibt sie noch oft von Hand?', 'Wir haben die Briefe und die Berichte aufgeteilt. Welchen Teil übernimmt sie?'],
  ]) {
    add('amounts', word, gender, kase, 'zero', general, frame, gender === 'pl'
      ? 'An indefinite plural has no ein form. Leave out the article.'
      : 'You mean a substance or activity in general or an unspecified amount. Use no article.');
    add('amounts', word, gender, kase, 'der', specific, frame,
      'The context identifies a particular amount or set. Use a definite article.');
  }

  return drill.topic({
    id: 'articles', title: 'Artikelwahl', subtitle: 'Choose a definite article, an indefinite article or no article in context.',
    intro: 'Read the context and type the whole article in the right case. Use 0 or ∅ for no article.',
    hint: 'Type a form of der or ein, or type 0 for no article. An empty field counts as unanswered.',
    groups,
  });
});
