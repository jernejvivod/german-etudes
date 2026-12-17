'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { registry, fakeStorage, mulberry32 } = require('./helpers.js');
const store = require('../src/core/store.js');
const scores = require('../src/core/scores.js');
const { start } = require('../src/core/blitz.js');
const { fromTable } = require('../src/core/questions.js');

const topics = registry().filter(t => t.table);
let storage;
test.beforeEach(() => {
  storage = fakeStorage();
  store.use(storage);
});
test.afterEach(() => store.use(null));

function round(options = {}, topic = topics[0], settings = topic.defaults) {
  const pool = fromTable(topic.id, topic.table(settings, mulberry32(8)).table);
  let now = 0;
  const game = start(pool, mulberry32(5), () => now, options);
  function solve(ms = 1000) {
    now += ms;
    game.answer(game.state().item.gap.answer || '0');
  }
  function finish(ms) {
    while (game.state().item) solve(ms);
  }
  return { game, solve, finish, timeout() { now = 60000; game.expire(); } };
}

test('existing undated best survives a restart and slower rounds remain on the graph', () => {
  const { game, finish } = round({ mode: 'hybrid' });
  const legacy = { correct: 20, median: 500 };
  store.write(game.recordKey, legacy);
  store.use(storage);
  assert.deepEqual(scores.list()[0].best, legacy);
  assert.deepEqual(scores.list()[0].history, []);
  finish(700);
  assert.equal(scores.save(game, 1000).record, false);
  scores.save(game, 1030);
  store.use(storage);
  const [record] = scores.list();
  assert.deepEqual(record.best, legacy);
  assert.deepEqual(record.history, [{ at: 1000, correct: 20, attempted: 20, median: 700 }]);
});

test('Table Breaker ranks first tries, then median time, excluding corrections and exits', () => {
  const opts = { fullBoard: true };
  const { game, finish } = round(opts);
  game.answer('wrong');
  game.resume();
  assert.equal(scores.save(game), null);
  assert.deepEqual(scores.list(), []);
  finish(100);
  assert.equal(scores.save(game, 1000).best.correct, 47);
  for (const ms of [600, 400, 800]) {
    const next = round(opts);
    next.finish(ms);
    scores.save(next.game, 1000 + ms);
  }
  const [record] = scores.list();
  assert.equal(record.game, 'Table Breaker');
  assert.equal(record.size, 48);
  assert.equal(record.history.length, 4);
  assert.deepEqual(record.best, { correct: 48, attempted: 48, median: 400, at: 1400 });
});

test('challenge is recorded at timeout once, even if a review follows, excluding empty rounds', () => {
  const empty = round({ timed: true });
  empty.timeout();
  scores.save(empty.game);
  assert.deepEqual(scores.list(), []);
  const { game, solve, timeout } = round({ timed: true });
  solve();
  game.answer('wrong');
  assert.equal(scores.save(game), null);
  timeout();
  scores.save(game, 2300);
  solve();
  scores.save(game, 3000);
  const [r] = scores.list();
  assert.equal(r.game, '60-second Blitz');
  assert.equal(r.history.length, 1);
  assert.equal(r.best.correct, 1);
  assert.equal(r.best.attempted, 2);
  assert.equal(r.best.at, 2300);
});

test('record keys separate topics, cue modes, sizes and equal-sized scopes', () => {
  for (const t of topics) {
    for (const mode of ['abstract', 'contextual', 'hybrid']) {
      const { game, finish } = round({ mode }, t);
      finish();
      scores.save(game);
      const info = scores.describe(game.recordKey);
      assert.equal(info.topic, t.id);
      assert.equal(info.mode, mode);
      assert.ok(info.scope);
    }
  }
  const prep = topics.find(t => t.id === 'prepositions');
  for (const group of ['akk', 'gen']) {
    const { game, finish } = round({}, prep, { ...prep.defaults, groups: [group] });
    finish();
    scores.save(game);
  }
  const daily = round({ completeTable: true });
  daily.finish();
  scores.save(daily.game);
  assert.equal(scores.list().length, topics.length * 3 + 3);
  assert.deepEqual(scores.list().filter(r => r.topic === prep.id && r.size === 6).map(r => r.scope).sort(), ['Akk', 'Gen']);
});

test('skip malformed records and unrelated settings, including when storage is disabled', () => {
  store.use({ get length() { throw new Error('blocked'); } });
  store.write('etudes-blitz-mode', 'hybrid');
  store.write('etudes-blitz-[broken]', { correct: 5, median: 600 });
  const { game, finish } = round();
  finish();
  scores.save(game);
  assert.equal(scores.list().length, 1);
  store.remove(game.recordKey);
  assert.deepEqual(scores.list(), []);
});
