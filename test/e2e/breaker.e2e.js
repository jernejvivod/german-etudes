'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { registry } = require('../helpers.js');
const { withApp, skip } = require('./harness.js');

test('Table Breaker keyboard, correction, replay and return to classic tables', { skip, timeout: 90000 }, () =>
  withApp(async ({ openTopic, click, evaluate, key, type, text, leaveBar, screen, shot }) => {
    const topic = registry().find(t => t.id === 'adjectives');
    const answers = topic.table(topic.defaults).table.blocks.flatMap(b => b.answers.flat());
    await openTopic(topic.id);
    await click('.breaker-launch');
    assert.equal(await screen(), 'table');
    const active = () => evaluate("[...document.querySelectorAll('#tables input')].indexOf(document.activeElement)");
    const first = await active();
    assert.ok(first >= 0);
    await shot('breaker');
    await type('wrong');
    await key('Enter');
    assert.match(await text('#breaker-feedback'), /Correct answer/);
    await click('#table .to-topics');
    assert.ok(await leaveBar());
    await key('Escape');
    await key('Enter');
    for (let i = 1; i <= answers.length; i++) {
      const index = await active();
      assert.ok(index >= 0);
      if (i === answers.length) assert.equal(index, first);
      await type(answers[index]);
      await key('Enter');
    }
    assert.equal(await text('#breaker-count'), '48 / 48 cleared');
    assert.deepEqual(await evaluate("Etudes.mastery.totals(Etudes.mastery.list('table'))"),
      { correct: 47, count: 48, accuracy: 47 / 48 });
    assert.equal(await text('#breaker-feedback'), '47 / 48 correct on first try · New personal best!');
    await click('#breaker-scores');
    assert.equal(await screen(), 'scores');
    assert.equal(await evaluate("document.getElementById('scores-topic').value"), 'adjectives');
    assert.equal(await text('.score-value strong'), '47 / 48');
    assert.equal(await evaluate("document.querySelectorAll('#score-list circle').length"), 1);
    await shot('breaker-scores');
    await key('Escape');
    assert.equal(await screen(), 'table');
    await click('#breaker-check');
    assert.equal(await text('#breaker-count'), '0 / 48 cleared');
    await key('Escape');
    await key('Escape');
    await click('#options-actions button:nth-child(2)');
    assert.equal(await active(), 0);
    assert.equal(await evaluate("document.getElementById('breaker').hidden"), true);
    assert.equal(await evaluate("document.querySelectorAll('#tables input:enabled').length"), 48);
    assert.equal(await evaluate("document.getElementById('btn-table-check').hidden"), false);
  }));
