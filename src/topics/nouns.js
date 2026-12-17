// Substantivdeklination. Sentences and games share the same reviewed forms.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory(require('../core/cloze.js'), require('../core/declension.js'), require('../core/vocab.js'));
  } else {
    const e = root.Etudes;
    e.topics.push(factory(e.cloze, e.declension, e.vocab));
  }
})(globalThis, function (cloze, declension, vocab) {
  'use strict';

  const { CASES, CASE_LABELS, DET_ENDINGS, datPlural } = declension;
  const { shuffle } = cloze;

  // Nominative singular is the cue. Avoid testing it by asking the learner to copy it.
  function singular(lemma, oblique, genitive, acc, dat, gen) {
    return {
      lemma, article: lemma === 'Herz' ? 'das' : 'der',
      forms: { acc: lemma === 'Herz' ? lemma : oblique, dat: oblique, gen: genitive },
      frames: { acc, dat, gen },
    };
  }

  function weak(lemma, acc, dat, gen) {
    const form = lemma === 'Herr' ? 'Herrn' : lemma + (lemma.endsWith('e') ? 'n' : 'en');
    return singular(lemma, form, form, acc, dat, gen);
  }

  function mixed(lemma, acc, dat, gen) {
    const form = lemma === 'Herz' ? 'Herzen' : lemma + 'n';
    const entry = singular(lemma, form, form + 's', acc, dat, gen);
    // Both contexts refer to the organ. Medical German also uses strong forms.
    if (lemma === 'Herz') {
      entry.forms.dat = ['Herzen', 'Herz'];
      entry.forms.gen = ['Herzens', 'Herzes'];
    }
    return entry;
  }

  function genitive(cue, endings, ...frames) {
    const [article, lemma] = cue.split(' ');
    return { article, lemma, forms: { gen: endings.split('/').map(e => lemma + e) }, frames: { gen: frames } };
  }

  function plural(cue, form, nom, acc, dat, gen) {
    const [article, lemma] = cue.split(' ');
    return { article, lemma, forms: { nom: form, acc: form, dat: datPlural(form), gen: form }, frames: { nom, acc, dat, gen } };
  }

  const groups = {
    weak: {
      label: 'Weak masculine nouns', title: 'N-Deklination', cls: 'weak',
      columns: ['acc', 'dat', 'gen'], rows: 3,
      entries: [
        weak('Mensch', 'Ich kenne _ schon lange.', 'Kannst du _ helfen?', 'Die Würde _ ist unantastbar.'),
        weak('Herr', 'Bitte fragen Sie _ am Empfang.', 'Der Koffer gehört _.', 'Wie lautet die Adresse _?'),
        weak('Student', 'Die Professorin begrüßt _.', 'Wir haben _ ein Zimmer angeboten.', 'Die Antwort _ war richtig.'),
        weak('Kollege', 'Ruf bitte _ an.', 'Ich habe _ die Datei geschickt.', 'Das Büro _ ist nebenan.'),
        weak('Junge', 'Hast du _ gesehen?', 'Der Ball gehört _.', 'Die Mutter _ wartet draußen.'),
        weak('Kunde', 'Wer berät _?', 'Bitte schicken Sie _ die Rechnung.', 'Wir prüfen die Bestellung _.'),
        weak('Patient', 'Die Ärztin untersucht _.', 'Die Pflegekraft hilft _ beim Aufstehen.', 'Der Zustand _ hat sich verbessert.'),
        weak('Polizist', 'Wir fragten _ nach dem Weg.', 'Sie zeigte _ ihren Ausweis.', 'Die Aussage _ war eindeutig.'),
        weak('Journalist', 'Der Minister kennt _.', 'Sie gab _ ein Interview.', 'Ich habe den Artikel _ gelesen.'),
        weak('Präsident', 'Die Delegation begrüßt _.', 'Der Botschafter dankte _.', 'Die Rede _ dauerte eine Stunde.'),
        weak('Held', 'Alle feiern _ der Geschichte.', 'Das Publikum jubelt _ zu.', 'Die Reise _ beginnt in Berlin.'),
        weak('Elefant', 'Die Kinder beobachten _ im Zoo.', 'Der Tierpfleger gibt _ Wasser.', 'Der Rüssel _ ist sehr lang.'),
      ],
    },
    mixed: {
      label: 'Mixed nouns and exceptions', title: 'Gemischte Deklination', cls: 'mixed',
      columns: ['acc', 'dat', 'gen'], rows: 3,
      entries: [
        mixed('Name',
          ['Wie schreibt man _?', 'Ich habe _ vergessen.'],
          ['Unter _ finde ich keinen Eintrag.', 'Sie fragt nach _ des Autors.'],
          ['Kennst du die Bedeutung _?', 'Die Herkunft _ ist unklar.']),
        mixed('Gedanke',
          ['Ich finde _ interessant.', 'Sie greift _ wieder auf.'],
          ['Ich kann _ nicht folgen.', 'Er spielt mit _, umzuziehen.'],
          ['Der Kern _ ist einfach.', 'Sie erklärt den Ursprung _.']),
        mixed('Herz',
          ['Die Ärztin untersucht _.', 'Sport stärkt _.'],
          ['Das Blut fließt aus _.', 'Die Ärztin lauscht _.'],
          ['Wir untersuchen die Funktion _.', 'Die Größe _ lässt sich messen.']),
        mixed('Buchstabe',
          ['Bitte wiederhole _.', 'Er hat _ ausgelassen.'],
          ['Das Wort beginnt mit _ B.', 'Direkt nach _ folgt eine Zahl.'],
          ['Achte auf die Form _.', 'Die Aussprache _ ist schwierig.']),
        mixed('Wille',
          ['Wir respektieren _ des Patienten.', 'Das verstößt gegen _ der Mehrheit.'],
          ['Das entspricht _ der Eltern.', 'Sie beugt sich _ der Mehrheit.'],
          ['Das ist eine Frage _.', 'Er betont die Kraft _.']),
        mixed('Glaube',
          ['Die Erfahrung stärkte _ der Gemeinde.', 'Er verlor _ an sich selbst.'],
          ['Sie schöpft Kraft aus _.', 'Er blieb _ seiner Eltern treu.'],
          ['Wir sprechen über Fragen _.', 'Die Freiheit _ ist geschützt.']),
      ],
    },
    genitive: {
      label: 'Genitive endings', title: 'Starke Deklination', cls: 'strong',
      columns: ['gen'], rows: 4,
      entries: [
        genitive('der Tag', 'es/s', 'Am Ende _ war ich müde.', 'Im Laufe _ wurde es wärmer.'),
        genitive('das Haus', 'es', 'Das Dach _ ist undicht.', 'Wer ist der Besitzer _?'),
        genitive('der Lehrer', 's', 'Die Erklärung _ war hilfreich.', 'Die Klasse wartet vor dem Büro _.'),
        genitive('das Kind', 'es/s', 'Die Eltern _ sind schon da.', 'Das Spielzeug _ liegt im Flur.'),
        genitive('der Mann', 'es/s', 'Kennst du die Frau _?', 'Der Hund _ bellt laut.'),
        genitive('das Buch', 'es/s', 'Wie heißt der Autor _?', 'Die letzte Seite _ fehlt.'),
        genitive('der Zug', 'es/s', 'Die Abfahrt _ verzögert sich.', 'Die Türen _ schließen sich.'),
        genitive('der Arzt', 'es', 'Die Praxis _ ist geschlossen.', 'Ich folge dem Rat _.'),
        genitive('der Platz', 'es', 'In der Mitte _ steht ein Brunnen.', 'Am Rand _ gibt es ein Café.'),
        genitive('das Jahr', 'es/s', 'Am Anfang _ sind wir umgezogen.', 'Die Bilanz _ fällt positiv aus.'),
        genitive('das Auto', 's', 'Die Farbe _ gefällt mir.', 'Der Motor _ ist kaputt.'),
        genitive('der Computer', 's', 'Der Bildschirm _ bleibt dunkel.', 'Die Reparatur _ war teuer.'),
        genitive('der Bus', 'ses', 'Die Fahrerin _ hält an.', 'Die Nummer _ ist kaum zu lesen.'),
        genitive('das Ergebnis', 'ses', 'Wir warten auf die Bekanntgabe _.', 'Die Prüfung _ dauert noch.'),
        genitive('der Vater', 's', 'Das Fahrrad _ steht draußen.', 'Die Stimme _ klingt vertraut.'),
        genitive('das Zimmer', 's', 'Die Tür _ steht offen.', 'Die Größe _ reicht aus.'),
      ],
    },
    plural: {
      label: 'Plurals and dative plural', title: 'Plural', cls: 'g-pl',
      columns: ['nom', 'dat', 'gen'], rows: 4,
      entries: [
        plural('das Kind', 'Kinder', 'Heute spielen _ draußen.', 'Sie holt _ ab.', 'Wir spielen mit _.', 'Das Lachen _ ist ansteckend.'),
        plural('die Frau', 'Frauen', 'Dort warten _.', 'Er begrüßt _.', 'Sie erzählt _ eine Geschichte.', 'Die Stimmen _ sind deutlich zu hören.'),
        plural('das Auto', 'Autos', 'Vor dem Haus stehen _.', 'Wer repariert _?', 'Zwischen _ liegt ein Ball.', 'Die Reifen _ sind neu.'),
        plural('das Buch', 'Bücher', 'Im Regal stehen _.', 'Ich bringe _ zurück.', 'In _ stehen viele Beispiele.', 'Die Titel _ klingen spannend.'),
        plural('der Mann', 'Männer', 'An der Ecke stehen _.', 'Sie kennt _ aus dem Verein.', 'Ich spreche mit _.', 'Die Jacken _ hängen im Flur.'),
        plural('die Mutter', 'Mütter', 'Vor der Schule warten _.', 'Wir laden _ ein.', 'Die Kinder danken _.', 'Der Vorschlag _ wurde angenommen.'),
        plural('der Vater', 'Väter', 'Heute kochen _.', 'Wir treffen _ am Bahnhof.', 'Die Lehrerin antwortet _.', 'Die Fragen _ waren hilfreich.'),
        plural('der Arzt', 'Ärzte', 'In der Klinik arbeiten _.', 'Ruf bitte _ an.', 'Wir vertrauen _.', 'Der Rat _ hat mir geholfen.'),
        plural('der Bruder', 'Brüder', 'Hier wohnen _.', 'Kennst du _?', 'Sie hilft _ beim Umzug.', 'Das Haus _ liegt am See.'),
        plural('die Tochter', 'Töchter', 'Jetzt kommen _ nach Hause.', 'Sie besucht _ in Wien.', 'Der Vater schreibt _.', 'Die Zimmer _ sind oben.'),
        plural('die Stadt', 'Städte', 'Am Fluss liegen _.', 'Wir besichtigen _.', 'Der Zug fährt zwischen _.', 'Die Geschichte _ ist spannend.'),
        plural('das Haus', 'Häuser', 'Dort stehen _.', 'Wir fotografieren _.', 'Hinter _ liegt ein Park.', 'Die Dächer _ sind rot.'),
        plural('der Gast', 'Gäste', 'Gleich kommen _.', 'Wir begrüßen _.', 'Sie bietet _ Kaffee an.', 'Die Mäntel _ hängen hier.'),
        plural('der Zug', 'Züge', 'Heute fahren _ pünktlich.', 'Wir können _ schon sehen.', 'In _ gibt es WLAN.', 'Die Abfahrt _ verzögert sich.'),
        plural('das Foto', 'Fotos', 'Hier sind _.', 'Zeig mir bitte _.', 'Auf _ sieht man das Meer.', 'Die Qualität _ ist gut.'),
        plural('der Lehrer', 'Lehrer', 'Heute streiken _.', 'Wir fragen _.', 'Die Eltern sprechen mit _.', 'Das Büro _ ist im ersten Stock.'),
        plural('die Schwester', 'Schwestern', 'In Berlin leben _.', 'Er besucht _ oft.', 'Das Haus gehört _.', 'Die Kinder _ sind gleich alt.'),
        plural('der Herr', 'Herren', 'Hier sitzen _.', 'Ich kenne _ vom Empfang.', 'Bitte geben Sie _ die Schlüssel.', 'Die Koffer _ liegen im Flur.'),
        plural('die Hand', 'Hände', 'Jetzt sind _ sauber.', 'Wasch dir bitte _.', 'Er hält das Glas mit _.', 'Die Haut _ ist trocken.'),
        plural('der Apfel', 'Äpfel', 'Im Korb liegen _.', 'Sie schält _.', 'Aus _ machen wir Saft.', 'Der Duft _ erinnert mich an früher.'),
      ],
    },
  };

  const kinds = Object.keys(groups);
  const dictionary = entry => entry.article + ' ' + entry.lemma;
  const numberOf = kind => kind === 'plural' ? 'Plural' : 'Singular';

  function answers(entry, kind, c) {
    const gender = kind === 'plural' ? 'pl' : vocab.ARTICLE_GENDER[entry.article];
    const article = 'd' + DET_ENDINGS.der[gender][CASES.indexOf(c)];
    return [entry.forms[c]].flat().map(noun => article + ' ' + noun);
  }

  function rule(entry, kind, c) {
    const { forms, lemma } = entry;
    if (kind === 'weak') return lemma === 'Herr'
      ? 'Herr takes -n in the singular. Herren is plural.'
      : 'Weak masculine nouns take -n or -en outside the nominative singular.';
    if (kind === 'mixed') {
      if (lemma === 'Herz') return c === 'acc' ? 'Herz stays unchanged in the accusative.'
        : 'Usually dem Herzen and des Herzens. Medical German also uses dem Herz and des Herzes.';
      return 'Mixed nouns take -n in the accusative and dative and -ns in the genitive.';
    }
    if (kind === 'genitive') {
      if (lemma.endsWith('nis') || lemma === 'Bus') return 'Double the final s before -es: ' + forms.gen[0] + '.';
      const endings = forms.gen.map(form => '-' + form.slice(lemma.length));
      return lemma + ' takes ' + endings.join(' or ') + ' in the genitive.';
    }
    const change = lemma + ' → ' + forms.nom;
    if (c !== 'dat') return change + ' · Use the plural form with ' + (c === 'gen' ? 'der' : 'die') + '.';
    return change + (forms.dat === forms.nom ? ' · No extra -n after plural -n or -s.' : ' → ' + forms.dat + ' · Add -n in the dative plural.');
  }

  // Display and read the accepted variant while preserving noun capitalisation.
  function feedback(item, [{ gap, value, ok }]) {
    const match = ok && gap.alts.find(a => cloze.normalize(a) === cloze.normalize(value));
    return match ? { ...item, tokens: item.tokens.map(t => t === gap ? { ...gap, answer: match } : t) } : item;
  }

  function buildItem(entry, kind, c, frame) {
    const [answer, ...alts] = answers(entry, kind, c);
    const [before, after] = frame.split('_');
    return {
      kind, case: c, lemma: entry.lemma,
      prompt: { label: numberOf(kind), text: dictionary(entry) },
      tokens: [before, cloze.gap('phrase', 'Definite article and noun', '', answer, { alts }), after],
      tags: [], notes: vocab.notesOf(entry),
      explain: CASE_LABELS[c] + ' · ' + rule(entry, kind, c),
      feedback,
    };
  }

  function noteOf(entry) {
    const note = vocab.noteFor(entry.lemma);
    if (!note) return;
    const word = vocab.parseWord(note);
    if (word.pos.startsWith('n') && word.sg === entry.lemma && word.g === vocab.ARTICLE_GENDER[entry.article]) return note;
  }

  // Use one frame per noun before cycling back. Keep unused frames for subsequent
  // passes, so even a 30-sentence round in a single group has no duplicate prompt.
  function drawGroup(kind, source, rnd) {
    const pool = groups[kind].entries.map(entry => {
      const queue = Object.entries(entry.frames).flatMap(([c, frames]) =>
        [frames].flat().map(frame => ({ c, frame })));
      return { ...entry, note: source === 'anki' ? noteOf(entry) : undefined, queue: shuffle(queue, rnd) };
    });
    // Mix the cases from the first round, with extra practice for dative plural.
    const cases = Object.keys(pool[0].frames);
    if (kind === 'plural') cases.push('dat', 'dat');
    let order = [];
    let remaining = [];
    let last;
    return () => {
      if (!remaining.length) remaining = pool.filter(entry => entry.queue.length);
      if (!order.length) order = shuffle(cases, rnd);
      const target = order.pop();
      const entry = vocab.pickNoun(remaining, rnd, { recent: [last] });
      last = entry.lemma;
      remaining.splice(remaining.indexOf(entry), 1);
      const index = entry.queue.findIndex(q => q.c === target);
      const [{ c, frame }] = entry.queue.splice(Math.max(0, index), 1);
      return buildItem(entry, kind, c, frame);
    };
  }

  function sentences(settings, n, rnd = Math.random) {
    const selected = settings.kinds;
    if (!selected.length) throw new Error('Choose a noun group.');
    const draw = Object.fromEntries(selected.map(kind => [kind, drawGroup(kind, settings.vocab, rnd)]));
    const order = [];
    while (order.length < n) order.push(...shuffle(selected, rnd));
    const items = shuffle(order.slice(0, n), rnd).map(kind => draw[kind]());
    return { type: 'drill', label: 'Sentences', items, hint: 'Type the definite article and the noun in the requested number.' };
  }

  function table(settings) {
    const blocks = settings.kinds.map(kind => {
      const { title, cls, entries, rows, columns } = groups[kind];
      const examples = entries.slice(0, rows);
      return {
        title, cls, rows: examples.map(dictionary),
        cols: columns.map(c => ({ head: CASE_LABELS[c], label: CASE_LABELS[c] + ' ' + numberOf(kind) })),
        answers: columns.map(c => examples.map(entry => answers(entry, kind, c))),
        prompts: columns.map(c => examples.map(entry =>
          [entry.frames[c]].flat()[0].replace('_', '___') + ' (' + dictionary(entry) + ' · ' + numberOf(kind) + ')')),
      };
    });
    const number = !settings.kinds.includes('plural') ? 'in the singular'
      : blocks.length === 1 ? 'in the plural' : 'in the singular except in the Plural block';
    return { type: 'table', label: 'Declension table', table: {
      title: 'Substantivdeklination', lead: 'Write the definite article and noun ' + number + '.',
      wide: true, blocks,
    } };
  }

  function intro(settings) {
    const base = 'Use the sentence to choose the case. The cue gives the dictionary form and tells you whether to use singular or plural.';
    return [base, vocab.deckStatus(settings, () => {
      const matches = new Set(settings.kinds.flatMap(k => groups[k].entries.map(noteOf)).filter(Boolean));
      return matches.size ? 'Sentences prioritise ' + matches.size + ' learnt Langenscheidt ' + (matches.size === 1 ? 'noun' : 'nouns') + '. Tables use fixed examples.'
        : 'No matching learnt nouns yet. Using built-in examples.';
    })].join(' ').trim();
  }

  return {
    id: 'nouns', title: 'Substantivdeklination',
    subtitle: 'Write the whole noun phrase, from den Studenten and des Namens to den Kindern.',
    defaults: { kinds, vocab: 'anki', length: 10 },
    intro, prepare: vocab.prepare,
    options: [
      { key: 'kinds', label: 'Noun groups', type: 'checkboxes', inline: true, min: 1, table: true,
        choices: kinds.map(value => ({ value, label: groups[value].label })) },
      vocab.OPTION,
      { key: 'length', label: 'Round', type: 'radio', inline: true, round: true,
        choices: [10, 20, 30].map(value => ({ value, label: value + ' sentences' })) },
    ],
    sentences, table,
    sessions: [
      { label: 'Start', build: (settings, rnd) => [sentences(settings, settings.length, rnd), table(settings)] },
      { label: 'Declension table only', build: settings => [table(settings)] },
    ],
    groups, answers,
  };
});
