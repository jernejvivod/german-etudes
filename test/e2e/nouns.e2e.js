'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { withApp, skip } = require('./harness.js');

test('noun groups are learnt separately for Daily review and Daily tables', { skip, timeout: 90000 }, () => withApp(async app => {
  const { click, tickPart, openTopic, screen, text, key, type, finishDrill, choose } = app;
  await click('#speak-toggle');
  await click('#btn-progress');
  await click('#progress [aria-controls="progress-parts-nouns"]');
  await tickPart('nouns', 'sentences', 'kinds', 'plural');
  await tickPart('nouns', 'table', 'kinds', 'genitive');
  await key('Escape');

  await openTopic('daily-tables');
  await key('Enter');
  assert.equal(await text('#table-source'), 'Substantivdeklination');
  for (const phrase of ['des Tags', 'des Hauses', 'des Lehrers', 'des Kindes']) {
    await type(phrase);
    await key('Enter');
  }
  assert.match(await text('#table-score'), /^4 \/ 4 — perfekt/);
  await key('Escape', true);
  await key('Escape', true);
  assert.equal(await screen(), 'home');

  await openTopic('daily');
  await choose('Short');
  await key('Enter');
  const { missed } = await finishDrill(async check => {
    assert.equal(await text('#prompt .prompt-label'), 'Plural');
    await type('?');
    await check();
    assert.match(await text('#feedback'), /Plural|plural/);
  });
  assert.equal(missed, 10);
}));
