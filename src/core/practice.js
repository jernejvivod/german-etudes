// Rebuild fresh exercises for previously observed decisions. Never replay a
// stored example or change topic settings, Progress, Daily completion or scores.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory(require('./cloze.js'), require('./decisions.js'), require('./scope.js'),
      require('./questions.js'), require('./blitz.js'), require('./study-day.js'));
  } else {
    const e = root.Etudes;
    e.practice = factory(e.cloze, e.decisions, e.scope, e.questions, e.blitz, e.studyDay);
  }
})(globalThis, function (cloze, decisions, scope, questions, blitz, studyDay) {
  'use strict';

  const SIZE = 10;
  const filters = {
    passive: ['kinds', 'tenses'], prepositions: ['groups'], 'place-time': ['groups'],
    determiners: ['families', 'cases'], articles: ['groups'], pronouns: ['kinds'],
    verbforms: ['tenses'], wordorder: ['groups'], nominal: ['directions'],
    verbrektion: ['constructions'], nouns: ['kinds'], transformations: ['kinds'],
  };

  // A direct click can practise any recorded decision. For Daily review the
  // caller passes only its marked scope and this function may only narrow it.
  function narrow(topic, settings, parts) {
    const own = { ...settings };
    for (const [i, key] of (filters[topic.id] || []).entries()) {
      if (!settings[key].includes(parts[i])) return null;
      own[key] = [parts[i]];
    }
    return scope.settingsProblem(topic, own) ? null : own;
  }

  function allParts(topic, settings) {
    const own = { ...settings };
    for (const opt of topic.options) {
      if (opt.type === 'checkboxes') own[opt.key] = scope.choiceValues(opt);
    }
    return own;
  }

  function asMixed(topic, step, item) {
    return { ...item, topic: topic.id, topicTitle: topic.title, hint: step.hint ?? '', hideTags: !!step.hideTags };
  }

  // Distinguish what the learner sees, including grammatical cues. In particular
  // two article prompts can have identical gap text but different contexts.
  const signature = item => JSON.stringify([item.prompt, item.tokens.map(t =>
    typeof t === 'string' ? t : [t.prefix, t.placeholder])]);

  function sentences(topic, settings, row, n, rnd = Math.random, previous = []) {
    const [, ...parts] = JSON.parse(row.id);
    const challenge = topic.id === 'transformations' && parts[0] === 'tense';
    const own = challenge ? settings : narrow(topic, settings, parts);
    if (!own) return [];
    const items = [];
    const seen = new Set(previous.map(signature));
    function add(step, pool) {
      for (const item of pool) {
        if (items.length >= n) break;
        if (!decisions.targets(topic, item).some(d => d.id === row.id)) continue;
        const key = signature(item);
        if (seen.has(key)) continue;
        seen.add(key);
        items.push(asMixed(topic, step, item));
      }
    }
    if (topic.focused) {
      const step = topic.focused(own, parts, n, rnd);
      if (step) add(step, step.items);
    } else if (challenge) {
      const [step] = topic.sessions[1].build({ ...own, length: n * 2 }, rnd);
      add(step, step.items);
    } else {
      // The narrowed generators still balance cases, genders, directions and
      // examples. Sample a bounded number of batches and keep exact matches only.
      for (let attempt = 0; attempt < 3 && items.length < n; attempt++) {
        const step = topic.reviewSentences ? topic.reviewSentences(own, 30, rnd, previous) : topic.sentences(own, 30, rnd);
        add(step, step.items);
        if (topic.id === 'wordorder' && own.vocab === 'anki') add(step, cloze.shuffle(topic.deckItems(own.groups), rnd));
        if (['articles', 'place-time', 'fvg', 'transformations'].includes(topic.id)) break;
      }
    }
    return items;
  }

  function tableCells(topic, settings, rows, rnd = Math.random) {
    const tables = topic.extraTables?.(rows) || [];
    if (topic.table) tables.unshift(topic.table(settings, rnd).table);
    const cells = new Map();
    for (const table of tables) {
      for (const q of questions.fromTable(topic.id, table)) {
        const hint = table.endings ? 'Type the ending. Use 0 for no ending.' :
          topic.id === 'prepositions' ? table.lead :
          topic.id === 'passive' ? 'Type the missing auxiliary.' :
          topic.id === 'nouns' ? 'Type the article and noun.' : 'Type the missing form.';
        cells.set(q.id, { ...q, hint, group: topic.title + ' · ' + q.group });
      }
    }
    return cells;
  }

  // Slow readings are relative to the learner's own table times in the same topic.
  // Never label a single hesitation a slow cell or use sentence typing times.
  function priorities(rows, now = Date.now()) {
    const times = new Map();
    for (const r of rows.filter(r => r.timed >= 3)) {
      if (!times.has(r.topicId)) times.set(r.topicId, []);
      times.get(r.topicId).push(r.median);
    }
    const slow = new Set();
    for (const [topicId, samples] of times) {
      if (samples.length < 3) continue;
      const limit = 1.5 * blitz.median(samples);
      for (const row of rows) {
        if (row.topicId === topicId && row.timed >= 3 && row.median > limit) slow.add(row.id);
      }
    }
    const weak = rows.filter(r => r.accuracy < 0.9 || slow.has(r.id));
    const neglected = rows.filter(r => studyDay.daysSince(r.last, now) >= 7);
    return { weak, neglected, slow };
  }

  // Prefer repeated errors to one isolated miss. Rotate equally ranked choices.
  function rank(rows, mode, rnd = Math.random) {
    const score = r => (r.correct + 2) / (r.count + 2);
    return cloze.shuffle(rows, rnd).sort((a, b) => mode === 'neglected'
      ? a.last - b.last : score(a) - score(b) || a.last - b.last);
  }

  const select = (rows, mode, rnd) => rank(rows, mode, rnd).slice(0, SIZE);

  // If a deck or an exercise has changed, return only material still available.
  function build(ready, rows, rnd = Math.random) {
    const batches = [];
    const cells = new Map();
    for (const row of rows) {
      const entry = ready.find(r => r.topic.id === row.topicId);
      if (!entry) continue;
      const { topic, settings } = entry;
      if (row.kind === 'table') {
        if (!cells.has(topic.id)) cells.set(topic.id, tableCells(topic, settings, rows, rnd));
        const cell = cells.get(topic.id).get(row.id);
        if (cell) batches.push([cell]);
      } else {
        const n = Math.ceil(SIZE / rows.length);
        batches.push(sentences(topic, settings, row, n, rnd, batches.flat()));
      }
    }
    // Include a prompt for each selected decision before giving any a second.
    const items = [];
    while (items.length < SIZE && batches.some(batch => batch.length)) {
      for (const batch of cloze.shuffle(batches, rnd)) {
        if (batch.length && items.length < SIZE) items.push(batch.shift());
      }
    }
    return items;
  }

  return { SIZE, allParts, narrow, asMixed, signature, sentences, tableCells, priorities, rank, select, build };
});
