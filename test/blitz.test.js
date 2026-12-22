'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { registry, mulberry32 } = require('./helpers.js');
const { fromTable } = require('../src/core/questions.js');
const { start, beats } = require('../src/core/blitz.js');
const { isCorrectGap } = require('../src/core/cloze.js');

const topics = registry().filter(t => t.table);
function pool(id, overrides = {}, seed = 1) {
  const t = topics.find(t => t.id === id);
  return fromTable(id, t.table({ ...t.defaults, ...overrides }, mulberry32(seed)).table);
}

for (const topic of topics) {
  test(topic.id + ' prompts preserve every cell, alias and grading rule', () => {
    const { table } = topic.table(topic.defaults, mulberry32(1));
    const questions = fromTable(topic.id, table);
    assert.equal(questions.length, table.blocks.reduce((n, b) => n + b.rows.length * b.cols.length, 0));
    assert.equal(new Set(questions.map(q => q.id)).size, questions.length);
    assert.equal(new Set(questions.map(q => q.group + q.prompt)).size, questions.length);
    for (const { b, c, r, gap, prompt } of questions) {
      const block = table.blocks[b];
      assert.doesNotMatch(prompt, /undefined/);
      assert.equal(gap.exact, !!block.exact);
      const accepted = [].concat(block.answers[c][r]);
      assert.deepEqual([gap.answer, ...gap.alts], accepted);
      for (const value of accepted) assert.ok(isCorrectGap(gap, value));
    }
    const game = start(questions, mulberry32(2));
    const total = Math.min(20, questions.length);
    for (let i = 0; i < total; i++) game.answer(game.state().item.gap.answer || '0');
    assert.equal(game.state().correct, total);
    assert.equal(game.state().item, undefined);
  });
}

test('standalone prompts distinguish persons, respect partial scopes and preserve stable IDs', () => {
  assert.equal(pool('adjectives').length, 48);
  const personal = pool('pronouns', { kinds: ['personal'] });
  for (const row of ['sie (Sg.)', 'sie (Pl.)', 'Sie (formal)']) {
    assert.ok(personal.some(q => q.prompt.startsWith(row)));
  }
  const prep = seed => start(pool('prepositions', { groups: ['akk'] }, seed));
  assert.equal(prep(1).state().total, 6);
  assert.equal(prep(1).recordKey, prep(7).recordKey);
  assert.notEqual(prep(1).recordKey, start(pool('prepositions')).recordKey);
  const falls = pool('nominal').find(q => q.prompt === 'falls · Präposition mit Dativ');
  assert.ok(isCorrectGap(falls.gap, 'bei'));
  assert.ok(!isCorrectGap(falls.gap, 'im Falle'));
  assert.ok(pool('nominal').some(q => q.prompt === 'falls → bei + Kasus'));
  assert.ok(pool('passive').some(q => q.prompt === 'Perfekt · du ___ gebaut worden'));
});

test('zero endings need explicit input', () => {
  const game = start(pool('determiners').filter(q => !q.gap.answer));
  game.answer(' ');
  assert.equal(game.state().attempted, 0);
  game.answer('0');
  assert.equal(game.state().correct, 1);
});

test('corrections and repeated misses never affect first-pass times or scores', () => {
  let now = 0;
  const answers = [];
  const game = start(pool('adjectives').slice(0, 2), mulberry32(2), () => now, {
    onAnswer: (item, ok) => answers.push([item.id, ok]),
  });
  const first = game.state().item;
  now = 200;
  game.answer('wrong');
  assert.equal(game.state().correction, first.correction);
  now = 9200;
  game.resume();
  now += 400;
  game.answer(game.state().item.gap.answer);
  assert.equal(game.state().item, first);
  game.answer('wrong');
  game.resume();
  now += 9000;
  game.answer(first.gap.answer);
  const score = game.state();
  assert.equal(score.item, undefined);
  assert.equal(score.median, 300);
  assert.deepEqual(answers.map(([, ok]) => ok), [false, true]);
  assert.equal(answers[0][0], first.id);
  assert.equal(score.longest, 1);
  assert.equal(score.correct, 1);
  assert.ok(beats(score, { correct: 0, median: 50 }));
  assert.ok(!beats(score, { correct: 1, median: 200 }));
});

test('challenge keeps drawing beyond a small pool and rejects the deadline answer', () => {
  let now = 100;
  const items = pool('prepositions', { groups: ['akk'] });
  const game = start(items, mulberry32(42), () => now, { timed: true, onComplete: () => assert.fail('daily credit') });
  assert.notEqual(game.recordKey, start(items).recordKey);
  let previous;
  for (let i = 0; i < 29; i++) {
    const { item } = game.state();
    assert.notEqual(item.id, previous);
    previous = item.id;
    now += 2000;
    game.answer(item.gap.answer);
  }
  now = 60100;
  game.answer(game.state().item.gap.answer);
  assert.equal(game.state().correct, 29);
  assert.equal(game.state().attempted, 29);
  assert.equal(game.state().item, undefined);
  assert.equal(game.state().expired, true);
  assert.equal(game.elapsed(), 60000);
  assert.equal(game.expire(), false);
});

test('timeout during a correction starts an untimed review without changing the score', () => {
  let now = 0;
  const game = start(pool('adjectives'), mulberry32(1), () => now, { timed: true });
  const first = game.state().item;
  now = 2000;
  game.answer('wrong');
  now = 59999;
  assert.equal(game.expire(), false);
  now = 60001;
  assert.equal(game.expire(), true);
  assert.equal(game.state().item, first);
  assert.equal(game.state().remaining, 1);
  assert.equal(game.state().correction, null);
  now += 30000;
  game.answer(first.gap.answer);
  assert.equal(game.state().correct, 0);
  assert.equal(game.state().median, 2000);
  assert.equal(game.elapsed(), 60000);
  assert.equal(game.state().item, undefined);
});

test('no-input timeout, scoring ties and untimed daily games', () => {
  let now = 0;
  const items = pool('adjectives');
  const timed = start(items, Math.random, () => now, { timed: true });
  const daily = start(items, Math.random, () => now, { timed: true, completeTable: true });
  now = 61000;
  assert.equal(timed.expire(), true);
  assert.equal(timed.state().attempted, 0);
  assert.equal(timed.state().item, undefined);
  assert.equal(daily.expire(), false);
  assert.equal(daily.state().total, 48);
  const best = { correct: 22, attempted: 25, median: 1000 };
  assert.ok(beats({ ...best, attempted: 23, median: 1300, timed: true }, best));
  assert.ok(!beats({ ...best, attempted: 30, median: 600, timed: true }, best));
});
