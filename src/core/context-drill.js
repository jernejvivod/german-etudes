// Reviewed, single-gap examples. Keep a complete example together when the wording
// of the cue determines which answers make sense.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory(require('./cloze.js'), require('./vocab.js'));
  } else root.Etudes.contextDrill = factory(root.Etudes.cloze, root.Etudes.vocab);
})(globalThis, function (cloze, vocab) {
  'use strict';

  function buildItem(group, example, note) {
    const { frame, prompt, gap, explain, focus } = example;
    const [before, after] = frame.split('_');
    return {
      group, focus, prompt, tokens: [before, gap, after], explain, tags: [],
      notes: note ? [note] : [], feedback: cloze.variantFeedback,
    };
  }

  function topic({ id, title, subtitle, intro, hint, groups }) {
    const keys = Object.keys(groups);
    const noteOf = e => vocab.noteFor(e.word);

    // Balance the decisions within each group (e.g. location, destination and
    // origin). Exhaust each example before reusing it, even with a small deck.
    function drawGroup(group, source, rnd) {
      const pool = groups[group].examples;
      const focuses = [...new Set(pool.map(e => e.focus))];
      let remaining = [];
      let order = [];
      const recent = [];
      return () => {
        if (!remaining.length) remaining = pool.slice();
        if (!order.length) order = cloze.shuffle(focuses.filter(f => remaining.some(e => e.focus === f)), rnd);
        const focus = order.pop();
        const choices = cloze.freshOf(remaining.filter(e => e.focus === focus), recent, e => e.word);
        const mine = source === 'anki' ? choices.filter(noteOf) : [];
        const example = vocab.pickPreferring(choices, mine, rnd, { noteOf, key: e => e.word });
        remaining.splice(remaining.indexOf(example), 1);
        cloze.remember(recent, example.word, 5);
        return buildItem(group, example, source === 'anki' && noteOf(example));
      };
    }

    function sentences(settings, n, rnd = Math.random) {
      if (!settings.groups.length) throw new Error('Choose a group.');
      const draws = settings.groups.map(group => drawGroup(group, settings.vocab, rnd));
      const items = [];
      while (items.length < n) {
        for (const draw of cloze.shuffle(draws, rnd)) {
          items.push(draw());
          if (items.length === n) break;
        }
      }
      return { type: 'drill', label: 'Sentences', hint, items };
    }

    function status(settings) {
      return vocab.deckStatus(settings, () => {
        const cards = new Set(settings.groups.flatMap(k => groups[k].examples.map(noteOf)).filter(Boolean));
        return cards.size ? cards.size + ' matching learnt Langenscheidt ' + (cards.size === 1 ? 'card.' : 'cards.')
          : 'No matching learnt cards yet. Using built-in sentences.';
      }, 'sentences');
    }

    return {
      id, title, subtitle, intro: vocab.intro(intro, null, status), prepare: vocab.prepare,
      defaults: { groups: keys, vocab: 'anki', length: 10 },
      options: [
        { key: 'groups', label: 'Practice groups', type: 'checkboxes', inline: true, min: 1,
          choices: keys.map(value => ({ value, label: groups[value].label })) },
        { key: 'vocab', label: 'Words', type: 'radio', inline: true, daily: 'anki', choices: [
          { value: 'anki', label: 'My Anki words first' }, { value: 'builtin', label: 'Built-in' },
        ] },
        { key: 'length', label: 'Round', type: 'radio', inline: true, round: true,
          choices: [10, 20, 30].map(value => ({ value, label: value + ' sentences' })) },
      ],
      sentences, groups, sessions: [{ label: 'Start', build: (settings, rnd) => [sentences(settings, settings.length, rnd)] }],
    };
  }

  return { topic, buildItem };
});
