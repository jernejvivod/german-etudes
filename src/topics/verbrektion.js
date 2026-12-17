// Verbrektion — choose the case and produce the entire object.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory(require('../core/cloze.js'), require('../core/declension.js'),
      require('../core/lexicon.js'), require('../core/verb-patterns.js'), require('../core/complements.js'),
      require('../core/vocab.js'), require('../core/noun-usage.js'));
  } else {
    const e = root.Etudes;
    e.topics.push(factory(e.cloze, e.declension, e.lexicon, e.verbPatterns, e.complements, e.vocab, e.nounUsage));
  }
})(globalThis, function (cloze, declension, lexicon, patterns, complements, vocab, usage) {
  'use strict';

  const { pick, shuffle, wordGap } = cloze;
  const { CASES, CASE_LABELS, DET_ENDINGS, ADJ_ENDINGS, possessive } = declension;
  const people = lexicon.NOUNS.filter(n => n.cat === 'person' && !n.child);
  const simple = people.filter(n => n.g === 'm' && n.sg[0] === n.sg[1]);

  function phrase({ noun, plural, mine, adjective }, caseKey) {
    const i = CASES.indexOf(caseKey);
    const g = plural ? 'pl' : noun.g;
    const article = mine ? possessive('mein', g, caseKey) : 'd' + DET_ENDINGS.der[g][i];
    const adj = adjective && adjective + ADJ_ENDINGS[mine ? 'mixed' : 'weak'][g][i];
    return [article, adj, (plural ? noun.pl : noun.sg)[i]].filter(Boolean).join(' ');
  }

  // Reviewed singular nouns with no oblique stem change. People use the lexicon instead.
  function thing(text) {
    const [article, lemma] = text.split(' ');
    return { noun: { g: vocab.ARTICLE_GENDER[article], lemma, sg: [lemma, lemma, lemma] } };
  }

  const choices = [
    { value: 'direct', label: 'Direct objects' },
    { value: 'nouns', label: 'Two nouns' },
    { value: 'one', label: 'One pronoun' },
    { value: 'both', label: 'Two pronouns' },
    { value: 'fixed', label: 'Fixed prepositions' },
  ];

  function person(pool, rnd) {
    const noun = vocab.pickNoun(pool, rnd);
    const plural = !!noun.pl && !noun.onlyOne && rnd() < 0.25;
    const mine = noun.family || ((noun.mine || (noun.anki && noun.own)) && rnd() < 0.5);
    const adjs = noun.anki ? usage.adjectives(noun) : noun.adjs || ['jung', 'nett'];
    const adjective = !noun.family && adjs?.length && rnd() < 0.5 ? pick(adjs, rnd) : '';
    return { noun, plural, mine, adjective };
  }

  function item(pattern, prompt, frame, answer, explain, notes, alts = []) {
    const [before, after] = frame.split('_');
    const gap = wordGap('object', answer, 'Complete missing phrase');
    if (alts.length) gap.alts = alts;
    return {
      patternKey: pattern.key, prompt, tokens: [before, gap, after], tags: [], explain,
      notes: [...vocab.notesOf(...notes), ...(pattern.note ? [pattern.note] : [])],
    };
  }

  const cue = (pattern, object) => ({ label: pattern.meaning, text: phrase(object, 'nom') });

  function buildItem(pattern, object, start) {
    const { verb, case: c } = pattern;
    return item(pattern, cue(pattern, object), start + ' _ ' + verb + '.', phrase(object, c),
      (c === 'dat' ? 'jemandem ' : 'jemanden ') + verb + ' · ' + CASE_LABELS[c], [object.noun]);
  }

  function pronoun(object, c) {
    return declension.THIRD_PERSON[object.plural ? 'pl' : object.noun.g][c];
  }

  const pairCue = (person, thing, who = false, what = false) => ({
    label: 'Person · Thing',
    text: phrase(person, 'nom') + (who ? ' → pronoun' : '') + ' · ' + phrase(thing, 'nom') + (what ? ' → pronoun' : ''),
  });

  function twoObjects(pattern, recipient, gift, replace, start) {
    if (pattern.key === complements.question.key) {
      return item(pattern, pairCue(recipient, gift), start + ' _ fragen.',
        phrase(recipient, 'acc') + ' ' + phrase(gift, 'acc'),
        'jemanden etwas fragen · Two nouns: both take the Akkusativ.', [recipient.noun]);
    }
    const who = replace === 'person' || replace === 'both';
    const what = replace === 'thing' || replace === 'both';
    const personText = who ? pronoun(recipient, 'dat') : phrase(recipient, 'dat');
    const thingText = what ? pronoun(gift, 'acc') : phrase(gift, 'acc');
    const prompt = pairCue(recipient, gift, who, what);
    const order = who && what ? 'Two pronouns: Akkusativ before Dativ.'
      : who || what ? 'One pronoun: put it before the noun.' : 'Two nouns: Dativ before Akkusativ in neutral order.';
    const answer = what ? [thingText, personText] : [personText, thingText];
    return item(pattern, prompt, start + ' _ ' + pattern.verb + '.', answer.join(' '),
      'jemandem etwas ' + pattern.verb + ' · ' + order, [recipient.noun]);
  }

  // Accept both contracted and expanded articles, including common spoken forms.
  const short = { auf: 'aufs', für: 'fürs', um: 'ums', über: 'übers' };
  function forms(object, prep, c) {
    const full = phrase(object, c);
    const [article, ...rest] = full.split(' ');
    const merged = declension.CONTRACTIONS[prep]?.[article];
    const expanded = prep + ' ' + full;
    if (merged) return [[merged, ...rest].join(' '), expanded];
    if (article === 'das' && short[prep]) return [expanded, [short[prep], ...rest].join(' ')];
    return [expanded];
  }

  function fixedItem(pattern, object, person) {
    const { prep, case: c, key } = pattern;
    const [answer, ...alts] = forms(object, prep, c);
    if (person) {
      const asking = prep === 'um';
      const first = phrase(person, asking ? 'acc' : 'dat') + ' ';
      const frame = asking ? 'Ich möchte _ bitten.' : 'Ich möchte _ danken.';
      const rule = asking ? 'jemanden um etwas bitten' : 'jemandem für etwas danken';
      return item(pattern, pairCue(person, object), frame, first + answer, rule + ' · ' + key,
        [person.noun], alts.map(a => first + a));
    }
    // Some frames admit a second construction with the same meaning.
    if (/^(erzählen|reden|sprechen) (von|über) /.test(key)) {
      alts.push(...(prep === 'von' ? forms(object, 'über', 'acc') : forms(object, 'von', 'dat')));
    }
    if (key === 'leiden an + Dat') alts.push(...forms(object, 'unter', 'dat'));
    if (['suchen nach + Dat', 'diskutieren über + Akk', 'sprechen mit + Dat'].includes(key)) alts.push(phrase(object, 'acc'));
    return item(pattern, cue(pattern, object), pattern.frame, answer, key, [object.noun], alts);
  }

  // Without replacement per pool. Only the exact Präpositionen key establishes a
  // learnt fixed pattern. A Langenscheidt verb is useful for the other drills.
  function drawFrom(pool, source, rnd) {
    const entries = pool.map(p => ({
      ...p, note: source !== 'anki' ? null : p.prep ? vocab.patternFor(p.key) : vocab.noteFor(p.verb),
    }));
    let remaining = [];
    return (allowed = () => true) => {
      if (!remaining.some(allowed)) remaining = entries.slice();
      const entry = vocab.pickDue(remaining.filter(allowed), rnd);
      remaining.splice(remaining.indexOf(entry), 1);
      return entry;
    };
  }

  function sentences(settings, n, rnd = Math.random, standalone = false) {
    const { constructions, vocab: source } = settings;
    if (!constructions.length) throw new Error('Choose at least one construction.');
    const items = [];
    let direct = patterns;
    if (standalone && constructions.length === 1 && constructions[0] === 'direct' && n >= 2) {
      const pair = pick([['helfen', 'unterstützen'], ['antworten', 'anrufen'], ['zuhören', 'hören']], rnd);
      const object = { noun: pick(simple, rnd) };
      for (const verb of shuffle(pair, rnd)) {
        const item = buildItem(patterns.find(p => p.verb === verb), object, 'Ich möchte');
        item.prompt.label = 'Nominativ';
        items.push(item);
      }
      direct = patterns.filter(p => !pair.includes(p.verb));
    }
    const pool = vocab.pool(people, n => n.cat === 'person' && n.sg && usage.adult(n)
      && !['Mama', 'Oma', 'Opa', 'Typ', 'Zwilling', 'Enkelkind'].includes(n.lemma), source);
    const nextPerson = () => person(pool, rnd);
    const nextDirect = drawFrom(direct, source, rnd);
    const nextTwo = drawFrom([...complements.objects, complements.question], source, rnd);
    const nextFixed = drawFrom(complements.fixedPatterns, source, rnd);
    const start = () => pick(['Ich möchte', 'Wir sollten', 'Du kannst'], rnd);
    const parts = [];
    while (parts.length < n - items.length) parts.push(...shuffle(constructions, rnd));
    let replace = pick(['person', 'thing'], rnd);
    const order = shuffle(parts.slice(0, n - items.length), rnd);
    for (const part of order) {
      if (part === 'fixed') {
        const p = nextFixed();
        const object = p.things.length ? thing(pick(p.things, rnd)) : nextPerson();
        const both = constructions.includes('nouns') && ['bitten um + Akk', 'danken für + Akk'].includes(p.key);
        items.push(fixedItem(p, object, both ? nextPerson() : null));
      } else if (part === 'direct') {
        const p = nextDirect();
        items.push(buildItem(p, nextPerson(), p.verb === 'schaden' ? 'Das könnte' : start()));
      } else {
        const p = nextTwo(p => part === 'nouns' || p.key !== complements.question.key);
        items.push(twoObjects(p, nextPerson(), thing(pick(p.things, rnd)), part === 'one' ? replace : part, start()));
        if (part === 'one') replace = replace === 'person' ? 'thing' : 'person';
      }
    }
    return { type: 'drill', label: 'Sentences', items, hint: 'Type the whole missing phrase in neutral order. Replace only nouns marked → pronoun.' };
  }

  function intro(settings) {
    const lines = ['Mix constructions or choose one. Keep the articles and adjectives unless a pronoun is requested.'];
    if (settings.vocab === 'anki') {
      const learnt = complements.fixedPatterns.filter(p => vocab.patternFor(p.key)).length;
      lines.push(vocab.error || 'Using learnt Langenscheidt words where they fit.');
      if (settings.constructions.includes('fixed')) lines.push(learnt
        ? `Prioritising ${learnt} learnt Präpositionen patterns.` : 'Using built-in preposition patterns.');
    }
    return lines.join(' ');
  }

  return {
    id: 'verbrektion', title: 'Verbrektion',
    subtitle: 'Choose the case, preposition and word order for one or two objects.',
    intro, prepare: vocab.prepare,
    defaults: { constructions: choices.map(c => c.value), vocab: 'anki', length: 10 },
    legacyParts: { constructions: ['direct'] },
    options: [
      { key: 'constructions', label: 'Constructions', type: 'checkboxes', inline: true, min: 1, choices },
      { key: 'vocab', label: 'Words', type: 'radio', inline: true, daily: 'anki', choices: [
        { value: 'anki', label: 'My Anki words' }, { value: 'builtin', label: 'Built-in' },
      ] },
      { key: 'length', label: 'Round', type: 'radio', inline: true, round: true,
        choices: [10, 20, 30].map(value => ({ value, label: value + ' sentences' })) },
    ],
    sentences,
    sessions: [{ label: 'Start', build: (settings, rnd) => [sentences(settings, settings.length, rnd, true)] }],
    buildItem, twoObjects, fixedItem, thing,
  };
});
