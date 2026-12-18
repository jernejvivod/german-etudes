'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { withApp, skip } = require('./harness.js');
const { registry } = require('../helpers.js');
const { fromTable } = require('../../src/core/questions.js');

test('Blitz launch, keyboard play, correction, review, replay and exit', { skip, timeout: 90000 }, () =>
  withApp(async ({ openTopic, screen, evaluate, type, key, click, text, shot, leaveBar }) => {
    const chooseCue = mode => evaluate(`(() => {
      const selector = document.getElementById('blitz-mode');
      selector.value = ${JSON.stringify(mode)};
      selector.dispatchEvent(new Event('change'));
    })()`);
    for (const topic of registry().filter(t => t.table)) {
      await openTopic(topic.id);
      assert.equal(await evaluate("document.getElementById('blitz-mode').value"), 'hybrid');
      await click('.blitz-launch');
      assert.ok(await text('#blitz-group'));
      if (topic.id === 'nouns') assert.match(await text('#blitz-group'), /^(Nominativ|Akkusativ|Dativ|Genitiv)$/);
      assert.match(await text('#blitz-prompt'), /___|Kasus\?/);
      assert.equal(await screen(), 'blitz');
      assert.equal(await evaluate('document.activeElement.id'), 'blitz-input');
      if (topic.id !== 'adjectives') {
        await key('Escape', true);
        await key('Escape', true);
        continue;
      }
      await click('#blitz-quit');
      await chooseCue('contextual');
      await click('.blitz-launch');
      assert.equal(await text('#blitz-group'), '');
      assert.match(await text('#blitz-prompt'), /___/);
      await click('#blitz-quit');
      assert.equal(await evaluate("document.getElementById('blitz-mode').value"), 'contextual');
      await chooseCue('abstract');
      await click('.blitz-launch');
      const pool = fromTable(topic.id, topic.table(topic.defaults, Math.random).table);
      const current = async () => {
        const group = await text('#blitz-group');
        const prompt = await text('#blitz-prompt');
        return pool.find(q => q.group === group && q.prompt === prompt);
      };
      await shot('blitz');
      const first = await current();
      await type('wrong');
      await key('Enter');
      assert.equal(await text('#blitz-feedback'), 'Correct answer · ' + first.correction);
      await click('#blitz-quit');
      assert.ok(await leaveBar());
      await key('Escape');
      await key('Enter');
      for (let i = 1; i <= 20; i++) {
        const q = await current();
        if (i === 20) assert.equal(q, first);
        await type(q.gap.answer);
        await key('Enter');
      }
      assert.equal(await text('#blitz-prompt'), '19 / 20 correct on first try');
      assert.deepEqual(await evaluate("Etudes.mastery.totals(Etudes.mastery.list('table'))"),
        { correct: 19, count: 20, accuracy: 0.95 });
      assert.equal(await text('#blitz-best'), 'New personal best!');
      await key('Enter');
      assert.equal(await text('#blitz-count'), '0 / 20');
      await click('#blitz-quit');
      await chooseCue('hybrid');
      await click('#options .to-topics');
      assert.equal(await screen(), 'home');
    }
  }));

test('60-second challenge stops at zero, reviews misses and starts fresh on replay', { skip, timeout: 90000 }, () =>
  withApp(async ({ openTopic, evaluate, type, key, click, text, waitFor }) => {
    await openTopic('adjectives');
    await evaluate('window.testTime = 0; performance.now = () => window.testTime; true');
    await click('.blitz-challenge');
    assert.equal(await text('#blitz-count'), '60 s left');
    await evaluate('window.testTime = 625');
    await type('wrong');
    await key('Enter');
    const ending = (await text('#blitz-feedback')).split(' · -')[1];
    await evaluate('window.testTime = 60000');
    await waitFor("document.getElementById('blitz-count').textContent === 'Review · 1 left'");
    await type(ending);
    await key('Enter');
    assert.equal(await text('#blitz-prompt'), '0 correct in 60 seconds');
    assert.deepEqual(await evaluate("Etudes.mastery.list('table').map(r => [r.correct, r.count, r.median])"), [[0, 1, 625]]);
    await key('Enter');
    assert.equal(await text('#blitz-count'), '60 s left');
    await click('#blitz-quit');
    await click('.blitz-launch');
    await evaluate('window.testTime += 61000');
    await type('wrong');
    await key('Enter');
    assert.equal(await text('#blitz-count'), '1 / 20');
  }));
