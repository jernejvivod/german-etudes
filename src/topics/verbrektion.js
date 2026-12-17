// Verbrektion — choose the case and produce the entire object.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory(require('../core/cloze.js'), require('../core/declension.js'),
      require('../core/lexicon.js'), require('../core/verb-patterns.js'));
  } else {
    const e = root.Etudes;
    e.topics.push(factory(e.cloze, e.declension, e.lexicon, e.verbPatterns));
  }
})(globalThis, function (cloze, declension, lexicon, patterns) {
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

  function buildItem(pattern, object, start) {
    const { verb, case: c } = pattern;
    return {
      patternKey: pattern.key,
      prompt: { label: 'Nominativ', text: phrase(object, 'nom') },
      tokens: [start + ' ', wordGap('object', phrase(object, c), 'Whole object'), ' ' + verb + '.'],
      tags: [],
      explain: (c === 'dat' ? 'jemandem ' : 'jemanden ') + verb + ' · ' + CASE_LABELS[c],
    };
  }

  function sentences(settings, n, rnd = Math.random, contrast = false) {
    const items = [];
    let pool = patterns;
    if (contrast && n >= 2) {
      const pair = pick([['helfen', 'unterstützen'], ['antworten', 'anrufen'], ['zuhören', 'hören']], rnd);
      const object = { noun: pick(simple, rnd) };
      for (const verb of shuffle(pair, rnd)) {
        items.push(buildItem(patterns.find(p => p.verb === verb), object, 'Ich möchte'));
      }
      pool = patterns.filter(p => !pair.includes(p.verb));
    }
    while (items.length < n) {
      for (const pattern of shuffle(pool, rnd).slice(0, n - items.length)) {
        const noun = pick(people, rnd);
        const object = {
          noun, plural: rnd() < 0.25, mine: noun.mine && rnd() < 0.5,
          adjective: rnd() < 0.5 ? pick(noun.adjs || ['jung', 'nett'], rnd) : '',
        };
        const start = pattern.verb === 'schaden' ? 'Das könnte' : pick(['Ich möchte', 'Wir sollten', 'Du kannst'], rnd);
        items.push(buildItem(pattern, object, start));
      }
      pool = patterns;
    }
    return { type: 'drill', label: 'Sentences', items, hint: 'Type the whole object in the case the verb requires.' };
  }

  return {
    id: 'verbrektion', title: 'Verbrektion',
    subtitle: 'Akkusativ or Dativ? Choose the case and write the whole object.',
    intro: 'Start with the same person and two different verbs. Then practise mixed sentences. Keep the article or possessive and any adjective.',
    defaults: { length: 10 },
    options: [{
      key: 'length', label: 'Round', type: 'radio', inline: true, round: true,
      choices: [10, 20, 30].map(value => ({ value, label: value + ' sentences' })),
    }],
    sentences,
    sessions: [{ label: 'Start', build: (settings, rnd) => [sentences(settings, settings.length, rnd, true)] }],
    buildItem,
  };
});
