// Satzumformungen. Give the source and a precise target. One gap holds the whole changed phrase.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory(require('../core/cloze.js'), require('../core/vocab.js'), require('../core/verbs.js'),
      require('./passive.js'), require('./nominal.js'), require('../core/rewrite-patterns.js'));
  } else {
    const e = root.Etudes;
    const topic = id => e.topics.find(t => t.id === id);
    e.topics.push(factory(e.cloze, e.vocab, e.verbs, topic('passive'), topic('nominal'), e.rewritePatterns));
  }
})(globalThis, function (cloze, vocab, verbs, passive, nominal, patterns) {
  'use strict';

  const { capitalize, shuffle, pick } = cloze;
  const { TENSE_LABELS, CONJ, PERSONS, VERBS } = passive;
  const labels = {
    passive: 'Aktiv → Passiv', active: 'Passiv → Aktiv', ersatz: 'Passiversatz',
    nom: 'Nominalisieren', verb: 'Verbalisieren',
    connector: 'Konnektoren', conditional: 'Mit und ohne wenn',
    infinitive: 'dass ↔ zu', purpose: 'um … zu / damit', attribute: 'Partizipialattribute',
    wQuestions: 'W-Fragen · direkt ↔ indirekt', yesNo: 'Ja/Nein-Fragen · direkt ↔ indirekt',
    alternatives: 'ohne / statt · zu oder dass', need: 'nicht brauchen … zu', obligation: 'haben / sein … zu',
    reported: 'Indirekte Rede', wish: 'Konjunktiv II · Wünsche', modal: 'Passiv mit Modalverb',
  };
  const kinds = Object.keys(labels);
  const words = (...parts) => parts.filter(Boolean).join(' ');

  // The subject anchors the word order. Omit optional adverbs so there is no arbitrary
  // ordering of time, place and agent phrases. Retain every explicitly named agent.
  function voice(entry, subject, agent, tense, reverse = false) {
    const [finite, tail] = passive.activeVerb(entry.verb, tense);
    const actor = capitalize(agent ? agent.nom : 'man') + ' ';
    const patient = capitalize(subject.nom) + ' ';
    const active = words(finite, subject.obl, tail);
    const form = passive.KINDS.werden.forms[tense];
    const aux = CONJ[form.verb][form.tense][PERSONS.indexOf(subject.person)];
    const participle = VERBS[entry.verb].pii;
    const answer = words(aux, agent?.von, participle, form.aux2);
    const common = { key: entry.verb, word: entry.verb, tense, after: '.' };
    if (reverse) return {
      ...common, label: 'Aktiv · ' + TENSE_LABELS[tense], source: patient + answer + '.', before: actor, answer: active,
      explain: 'The passive subject becomes the accusative object (' + subject.obl + '). The verb now agrees with ' + actor.trim() + '.',
    };
    return {
      ...common, label: 'Vorgangspassiv · ' + TENSE_LABELS[tense] + (agent ? ' · mit von' : ''),
      source: actor + active + '.', before: patient, answer,
      alts: agent?.von.startsWith('vom ') ? [answer.replace('vom ', 'von dem ')] : [],
      explain: passive.explain('werden', tense, subject, agent, tense),
    };
  }

  function modalForms(entry, subject, tense) {
    const inf = entry.verb;
    const pi = PERSONS.indexOf(subject.person);
    const before = capitalize(subject.nom) + ' ';
    const base = { word: inf, key: inf, before, after: '.', tense };
    for (const modal of ['können', 'müssen']) {
      const finite = CONJ[modal][tense][pi];
      const answer = words(finite, VERBS[inf].pii, 'werden');
      const active = words('Man', CONJ[modal][tense][2], subject.obl, inf) + '.';
      pools.modal.push({ ...base, label: 'Vorgangspassiv · ' + modal + ' · ' + TENSE_LABELS[tense],
        source: active, answer,
        explain: 'Make the modal agree with ' + subject.nom + '. End with the participle and werden.' });
      const source = before + answer + '.';
      if (modal === 'müssen') {
        pools.ersatz.push({ ...base, source, label: 'Mit sein + zu',
          answer: words(CONJ.sein[tense][pi], verbs.zuInfinitive(verbs.verb(inf))),
          explain: 'Express the obligation with sein and a zu-infinitive. Insert zu after a separable prefix.' });
      } else {
        for (const prompt of [active, source]) {
          pools.ersatz.push({ ...base, source: prompt, label: 'Mit sich lassen',
            answer: words(CONJ.lassen[tense][pi], 'sich', inf),
            explain: 'Express possibility with lassen, sich and the bare infinitive. Keep the original tense.' });
        }
        if (passive.BAR[inf] && inf !== 'bezahlen') pools.ersatz.push({ ...base, source, label: 'Mit -bar',
          answer: words(CONJ.sein[tense][pi], passive.BAR[inf]),
          explain: 'Use sein and an adjective in -bar to express possibility.' });
      }
    }
  }

  // Generate a matched pair from the same material as Nominalisierung. A nominal
  // phrase can lose the subject and tense, so supply them in the reverse cue.
  function nominalForms(entry, who) {
    const { lead, group, phrase } = nominal.formsFor(entry, who);
    const clause = words(capitalize(entry.conj), lead, group);
    const np = capitalize(phrase.answer);
    const after = ' ' + entry.main + '.';
    const common = { key: entry.key, entry, before: '' };
    pools.nom.push({ ...common, label: 'Mit ' + entry.prep + ' · ' + entry.noun, source: clause + ',' + after,
      answer: np, alts: phrase.alts.filter(a => a.startsWith(entry.prep + ' ')).map(capitalize), after,
      explain: nominal.explain(entry, 'nom', who, phrase, group) });
    const person = who === 'siePl' ? 'sie (Plural)' : who === 'sie' ? 'sie (Singular)' : who || (entry.person === '1pl' ? 'wir' : null);
    pools.verb.push({ ...common, source: np + after, answer: clause, after: ',' + after,
      label: ['Mit ' + entry.conj, person, entry.vp || entry.verb, TENSE_LABELS[entry.tense]].filter(Boolean).join(' · '),
      explain: nominal.explain(entry, 'verb', who, phrase, group) });
  }

  const pools = { ...patterns, passive: [], active: [], modal: [], ersatz: [], nom: [], verb: [] };
  for (const entry of passive.ENTRIES.filter(e => e.kinds.includes('werden'))) {
    for (const subject of entry.subjects.filter(s => s.nom.includes(' '))) {
      for (const agent of entry.agents) {
        for (const tense of passive.TENSES) {
          const forward = voice(entry, subject, agent, tense);
          pools.passive.push({ ...forward, entry, subject, agent });
          pools.active.push(voice(entry, subject, agent, tense, true));
        }
      }
    }
  }
  for (const entry of passive.ERSATZ_ENTRIES) {
    for (const subject of entry.subjects) {
      for (const tense of ['praes', 'praet']) modalForms(entry, subject, tense);
    }
  }
  for (const entry of nominal.ENTRIES) {
    for (const who of nominal.subjectsFor(entry)) nominalForms(entry, who);
  }
  const rain = nominal.ENTRIES.find(e => e.key === 'weil Regen');
  nominalForms({ ...rain, clause: 'es stark', np: { hint: 'Regen', answer: 'wegen des starken Regens' },
    note: 'The adverb becomes an adjective with a genitive ending (stark → starken).' }, null);

  const noteOf = p => p.word ? vocab.noteFor(p.word) : nominal.noteOf(p.entry);

  function itemFor(kind, p, note) {
    const gap = cloze.gap('rewrite', 'Missing phrase or clause', '', p.answer, {
      alts: p.alts || [], punctuation: /^[.,!?]/.exec(p.after)?.[0],
    });
    return {
      kind, key: p.key, direction: p.direction, prompt: { label: p.label, text: p.source },
      tokens: [p.before, gap, p.after], notes: note ? [note] : [], tags: [], explain: p.explain, feedback: cloze.variantFeedback,
    };
  }

  // Pick a different situation before reusing one in a different tense or direction.
  // Reserve the material already drawn by Passiv and Nominalisierung in Daily review.
  function sampler(settings, rnd, previous) {
    const exclude = new Set(previous.map(i => i.topic === 'passive' ? i.verb : i.topic === 'nominal' ? i.key : null));
    const seen = new Set(previous.map(i => i.prompt?.text));
    const used = new Set();
    const recent = [];
    return kind => {
      const unused = pools[kind].filter(p => !exclude.has(p.key));
      // One long review can use every source verb or noun in the other
      // topic. Only then allow a different rewrite of the same situation.
      const pool = unused.length ? unused : pools[kind];
      const available = pool.filter(p => !seen.has(p.source));
      const fresh = available.filter(p => !used.has(p.key));
      const choices = fresh.length ? fresh : cloze.freshOf(available.length ? available : pool, recent, p => p.key);
      const mine = settings.vocab === 'anki' ? choices.filter(noteOf) : [];
      const p = vocab.pickPreferring(choices, mine, rnd, { key: p => p.key, noteOf });
      used.add(p.key);
      seen.add(p.source);
      cloze.remember(recent, p.key, 6);
      return { p, note: settings.vocab === 'anki' ? noteOf(p) : undefined };
    };
  }

  const drill = items => ({
    type: 'drill', label: 'Sentences', items,
    hint: 'Type only the missing phrase or clause. Keep the meaning and tense unless the prompt asks for a change.',
  });

  function sentences(settings, n, rnd = Math.random, previous = []) {
    if (!settings.kinds.length) throw new Error('Choose a transformation.');
    const draw = sampler(settings, rnd, previous);
    const items = [];
    while (items.length < n) {
      for (const kind of shuffle(settings.kinds, rnd)) {
        const { p, note } = draw(kind);
        items.push(itemFor(kind, p, note));
        if (items.length === n) break;
      }
    }
    return drill(items);
  }

  function challenge(settings, rnd = Math.random) {
    const draw = sampler(settings, rnd, []);
    const items = [];
    while (items.length < settings.length) {
      const { p, note } = draw('passive');
      const tense = pick(passive.TENSES.filter(t => t !== p.tense), rnd);
      const next = voice(p.entry, p.subject, p.agent, tense);
      items.push(itemFor('passive', p, note), itemFor('tense', {
        ...next, source: p.before + p.answer + '.', label: 'Passiv beibehalten · ' + TENSE_LABELS[tense],
        explain: 'Keep the subject, agent and participle. Change the passive verb group to ' + TENSE_LABELS[tense] + '.',
      }));
    }
    return [drill(items)];
  }

  function intro(settings) {
    const status = vocab.deckStatus(settings, () => {
      const count = new Set(settings.kinds.flatMap(k => pools[k].map(noteOf)).filter(Boolean)).size;
      return count ? count + ' matching learnt Langenscheidt ' + (count === 1 ? 'card.' : 'cards.') : 'No matching learnt cards yet. Using built-in sentences.';
    }, 'sentences');
    return ['Rewrite the missing part using the target shown. The passive challenge pairs a voice change with a tense change.', status].filter(Boolean).join(' ');
  }

  return {
    id: 'transformations', title: 'Satzumformungen',
    subtitle: 'Keep the meaning and change the construction, from active and passive to reported speech.',
    intro, prepare: vocab.prepare,
    defaults: { kinds, vocab: 'anki', length: 10 },
    options: [
      { key: 'kinds', label: 'Transformations', type: 'checkboxes', inline: true, min: 1,
        choices: kinds.map(value => ({ value, label: labels[value] })) },
      { key: 'vocab', label: 'Words', type: 'radio', inline: true, daily: 'anki', choices: [
        { value: 'anki', label: 'My Anki words first' }, { value: 'builtin', label: 'Built-in' },
      ] },
      { key: 'length', label: 'Round', type: 'radio', inline: true, round: true,
        choices: [10, 20, 30].map(value => ({ value, label: value + ' sentences' })) },
    ],
    sentences, reviewSentences: sentences,
    sessions: [
      { label: 'Start', build: (settings, rnd) => [sentences(settings, settings.length, rnd)] },
      { label: 'Passive challenge', build: challenge },
    ],
    pools,
  };
});
