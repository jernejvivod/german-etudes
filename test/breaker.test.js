'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { registry, mulberry32 } = require('./helpers.js');
const { fromTable } = require('../src/core/questions.js');
const { start } = require('../src/core/blitz.js');

const topics = registry().filter(t => t.table);
function board(topic, overrides = {}) {
  const { table } = topic.table({ ...topic.defaults, ...overrides }, mulberry32(1));
  const pool = fromTable(topic.id, table);
  const game = start(pool, mulberry32(8), () => 0, { fullBoard: true });
  return { pool, game };
}

for (const topic of topics) {
  test('Table Breaker clears every ' + topic.id + ' cell once, one shuffled block at a time', () => {
    const { pool, game } = board(topic);
    const order = [];
    for (let i = 0; i < pool.length; i++) {
      const { item, cleared, total } = game.state();
      assert.equal(total, pool.length);
      assert.equal(cleared, i);
      assert.equal(item.b, pool[i].b);
      order.push(item.id);
      game.answer(item.gap.answer || '0');
    }
    const ids = pool.map(q => q.id);
    assert.notDeepEqual(order, ids);
    assert.deepEqual(order.sort(), ids.sort());
    const result = game.state();
    assert.equal(result.item, undefined);
    assert.equal(result.cleared, pool.length);
    assert.equal(result.correct, pool.length);
  });
}

test('partial board remembers a miss on the last cell across repeated retries', () => {
  const { game } = board(topics.find(t => t.id === 'determiners'), { families: ['ein'] });
  assert.equal(game.state().total, 16);
  for (let i = 0; i < 15; i++) game.answer(game.state().item.gap.answer || '0');
  const last = game.state().item;
  for (let i = 0; i < 3; i++) {
    game.answer('wrong');
    assert.equal(game.state().correction, last.correction);
    assert.equal(game.state().cleared, 15);
    game.resume();
    assert.equal(game.state().item, last);
  }
  game.answer(last.gap.answer || '0');
  assert.equal(game.state().cleared, 16);
  assert.equal(game.state().correct, 15);
  assert.equal(game.state().item, undefined);
});
