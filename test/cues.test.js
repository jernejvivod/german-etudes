'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { registry, mulberry32 } = require('./helpers.js');
const { fromTable } = require('../src/core/questions.js');
const { start } = require('../src/core/blitz.js');
const { adapt } = require('../src/core/cues.js');
const cloze = require('../src/core/cloze.js');

function fixture(topic) {
  const settings = { ...topic.defaults, vocab: 'builtin' };
  for (const opt of topic.options.filter(o => o.table)) settings[opt.key] = opt.choices.map(c => c.value);
  const { table } = topic.table(settings, mulberry32(8));
  return {
    table, pool: fromTable(topic.id, table),
    cue: (q, mode = 'hybrid', rnd = mulberry32(32)) => adapt(topic, table, settings, mode, q, rnd),
  };
}

const topics = registry().filter(t => t.table);
for (const topic of topics) {
  test(topic.id + ' supports all three cues for every cell', () => {
    const { pool, cue } = fixture(topic);
    for (const q of pool) {
      assert.equal(cue(q, 'abstract'), q);
      const h = cue(q);
      const c = cue(q, 'contextual');
      assert.ok(h.group);
      assert.equal(c.group, '');
      assert.equal(h.prompt, c.prompt);
      assert.doesNotMatch(c.prompt, /undefined|null/);
      assert.equal(c.prompt.match(/___|Kasus\?/g)?.length, 1, c.prompt);
      assert.equal(c.id, q.id);
      assert.deepEqual(h.gap, c.gap);
      assert.ok(cloze.isCorrectGap(c.gap, c.gap.answer || '0'));
      if (topic.id !== 'prepositions') assert.equal(c.gap.answer, q.gap.answer);
    }
    const keys = new Set();
    for (const mode of ['abstract', 'contextual', 'hybrid']) {
      const game = start(pool, mulberry32(1), () => 0, { mode, adapt: q => cue(q, mode) });
      keys.add(game.recordKey);
      const first = game.state().item;
      game.answer('wrong');
      game.resume();
      for (let i = 1; i < game.state().total; i++) game.answer(game.state().item.gap.answer || '0');
      assert.equal(game.state().item, first);
      game.answer(first.gap.answer || '0');
      assert.equal(game.state().item, undefined);
    }
    assert.equal(keys.size, 3);
  });
}

test('compact cues keep the inflected phrase and board cues reconstruct the original sentence', () => {
  const topic = topics.find(t => t.id === 'adjectives');
  const { table, pool, cue } = fixture(topic);
  for (const q of pool) {
    for (let seed = 0; seed < 10; seed++) {
      const item = topic.buildItem(q.group, topic.GENDERS[q.c], topic.CASES[q.r], mulberry32(seed));
      const prompt = cue(q, 'contextual', mulberry32(seed)).prompt;
      const full = adapt(topic, table, { vocab: 'builtin' }, 'contextual', q, mulberry32(seed), false);
      assert.equal(full.prompt.replace('___', q.gap.answer), cloze.text(item));
      const np = item.tokens.slice(item.tokens.findIndex(t => t.slot), item.tokens.findIndex(t => t.slot === 'adj') + 3);
      assert.ok(prompt.replace('___', q.gap.answer).toLowerCase().includes(cloze.text({ tokens: np }).toLowerCase()));
      assert.ok(prompt.length <= full.prompt.length, prompt);
      if (item.case === 'gen') assert.doesNotMatch(prompt, /gefällt mir|bleiben wir|gehen wir/);
      if (item.case === 'dat') assert.doesNotMatch(prompt, /zufrieden|machst du|rechnen/);
    }
  }
});

test('compact adjective cues keep separable prefixes and the verb after an initial phrase', () => {
  const topic = topics.find(t => t.id === 'adjectives');
  const { table, pool } = fixture(topic);
  const q = pool.find(q => q.group === 'mixed' && q.r === 1 && q.c === 0);
  function prompt(before, after, c, det, ending) {
    const item = { case: c, tokens: [before, cloze.gap('det', '', 'ein', det), ' ', cloze.gap('adj', '', 'warm', ending), ' ', 'Mantel', after] };
    return adapt({ ...topic, buildItem: () => item }, table, {}, 'contextual', q).prompt;
  }
  assert.equal(prompt('Ich probiere ', ' an.', 'acc', 'en', 'en'), 'ich probiere einen warm___ Mantel an');
  assert.equal(prompt('In ', ' friere ich nicht.', 'dat', 'em', 'en'), 'in einem warm___ Mantel friere ich nicht');
  assert.equal(prompt('Ich bin mit ', ' zufrieden.', 'dat', 'em', 'en'), 'mit einem warm___ Mantel');
});

test('two-way article depends on destination versus location, not the table classification', () => {
  const { cue, pool } = fixture(topics.find(t => t.id === 'prepositions'));
  const q = pool.find(q => q.prompt === 'auf');
  const movement = cue(q, 'contextual', () => 0);
  const location = cue(q, 'contextual', () => 0.9);
  assert.match(movement.prompt, /lege den Ball auf ___ Tisch/);
  assert.equal(movement.gap.answer, 'den');
  assert.match(location.prompt, /liegt auf ___ Tisch/);
  assert.equal(location.gap.answer, 'dem');
  assert.equal(q.gap.answer, 'Akk/Dat');
});

test('Hybrid is the default, with a persistent choice and safe fallback', () => {
  const { modes, savedMode } = require('../src/core/cues.js');
  const store = require('../src/core/store.js');
  const storage = require('./helpers.js').fakeStorage();
  store.use(storage);
  try {
    assert.equal(savedMode(store), 'hybrid');
    for (const value of ['contextual', 'abstract', 'hybrid']) {
      assert.ok(modes[value]);
      store.write('etudes-blitz-mode', value);
      store.use(storage); // restart with only persistent storage
      assert.equal(savedMode(store), value);
    }
    store.write('etudes-blitz-mode', 'unknown');
    assert.equal(savedMode(store), 'hybrid');
  } finally {
    store.use(null);
  }
});

test('weak genitive plural has a sentence first and optional labels', () => {
  const { pool, cue } = fixture(topics.find(t => t.id === 'adjectives'));
  const q = pool.find(q => q.group === 'weak' && q.prompt === 'Gen · Plural');
  assert.equal(cue(q, 'abstract').prompt, 'Gen · Plural');
  assert.equal(cue(q, 'hybrid').group, 'weak · Gen · Plural');
  const context = cue(q, 'contextual');
  assert.equal(context.group, '');
  assert.equal(context.gap.answer, 'en');
  assert.equal(context.prompt, cue(q, 'hybrid').prompt);
  assert.match(context.prompt, /\p{L}___ \p{Lu}/u);
  assert.doesNotMatch(context.prompt, /weak|Gen ·|Plural/);
});

test('Contextual distinguishes the different referents of sie without grammar labels', () => {
  const { pool, cue } = fixture(topics.find(t => t.id === 'pronouns'));
  const items = pool.filter(q => q.group === 'Personalpronomen' && q.c === 1 && /^sie /i.test(q.prompt))
    .map(q => cue(q, 'contextual'));
  assert.deepEqual(items.map(item => item.gap.answer), ['ihr', 'ihnen', 'Ihnen']);
  assert.equal(new Set(items.map(item => item.prompt)).size, 3);
  for (const item of items) assert.doesNotMatch(item.prompt, /Sg\.|Pl\.|formal|Dativ/);
});
