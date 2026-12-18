'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { withApp, skip } = require('./harness.js');
const { groups } = require('../../src/topics/place-time.js');

test('place and time phrases accept alternatives, retry mistakes and respect Daily review selections', { skip, timeout: 90000 }, () =>
  withApp(async ({ openTopic, choose, click, type, text, key, finishDrill, verdictOk, evaluate, tickPart }) => {
    await click('#speak-toggle');
    await openTopic('place-time');
    await choose('Built-in');
    await choose('20 sentences');
    await key('Enter');
    const seen = new Set();
    const lookup = new Map(Object.entries(groups).flatMap(([group, g]) =>
      g.examples.map(e => [e.prompt.label + e.prompt.text, { ...e, group }])));
    const { missed } = await finishDrill(async check => {
      const expected = lookup.get(await text('#prompt'));
      const value = expected.gap.alts[0] || expected.gap.answer;
      await type(seen.size ? value : '?');
      await check();
      assert.equal(await verdictOk(), seen.size !== 0);
      if (seen.size) assert.equal(await text('#feedback .answer'), expected.frame.replace('_', value));
      seen.add(expected.group);
    });
    assert.equal(missed, 1);
    assert.deepEqual(seen, new Set(Object.keys(groups)));
    await key('Escape', true);
    await click('#btn-progress');
    await click('#progress [aria-controls="progress-parts-place-time"]');
    await tickPart('place-time', 'sentences', 'groups', 'spans');
    await key('Escape');
    await openTopic('daily');
    await choose('Short');
    await key('Enter');
    await finishDrill(async check => {
      assert.equal(await text('#source'), 'Orts- und Zeitangaben');
      const example = lookup.get(await text('#prompt'));
      assert.equal(example.group, 'spans');
      await type(example.gap.answer);
      await check();
      assert.ok(await verdictOk());
    });
    assert.equal(await evaluate('document.querySelector("#summary-score").textContent'), '10 / 10 sentences correct');
  }));
