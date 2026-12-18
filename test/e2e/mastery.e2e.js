'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { withApp, skip } = require('./harness.js');

const snapshot = evaluate => evaluate(`['sentences', 'table'].map(kind =>
  Etudes.mastery.list(kind).sort((a, b) => a.id.localeCompare(b.id)))`);

test('recording survives a real restart, without counting retries or changing Progress', { skip, timeout: 90000 }, async () => {
  let saved;
  let marks;
  await withApp(async ({ openTopic, evaluate, key, click, learnt, choose, tickPart, finishDrill, text }) => {
    await click('#speak-toggle');
    await openTopic('adjectives');
    await click('#options-actions button:nth-child(2)');
    assert.deepEqual(await snapshot(evaluate), [[], []]);
    await click('#btn-table-check');
    const before = await snapshot(evaluate);
    assert.equal(before[1].length, 48);
    assert.ok(before[1].every(d => d.count === 1 && d.correct === 0 && d.median === null));
    await click('#btn-table-retry');
    await click('#btn-table-check');
    assert.deepEqual(await snapshot(evaluate), before);
    await key('Escape', true);
    await key('Escape', true);
    await click('#btn-progress');
    await click('#progress [aria-controls="progress-parts-articles"]');
    await tickPart('articles', 'sentences', 'groups', 'jobs');
    marks = await learnt();
    await key('Escape');
    await openTopic('daily');
    await choose('Short');
    await key('Enter');
    const { missed } = await finishDrill(async check => {
      assert.equal(await text('#source'), 'Artikelwahl');
      await check();
    });
    assert.equal(missed, 10);
    saved = await snapshot(evaluate);
    assert.deepEqual(saved[1], before[1]);
    assert.equal(saved[0].length, 3);
    assert.ok(saved[0].every(d => d.topicId === 'articles' && !d.correct));
    assert.equal(saved[0].reduce((n, d) => n + d.count, 0), 10);
    assert.deepEqual(await learnt(), marks);
  }, async ({ evaluate, learnt }) => {
    assert.deepEqual(await snapshot(evaluate), saved);
    assert.deepEqual(await learnt(), marks);
  });
});
