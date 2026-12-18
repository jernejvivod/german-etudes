'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { withApp, skip } = require('./harness.js');
const { groups } = require('../../src/topics/articles.js');

test('Artikelwahl distinguishes blank from zero, retries mistakes and honours Daily selections', { skip, timeout: 90000 }, () =>
  withApp(async ({ openTopic, choose, click, type, text, key, finishDrill, verdictOk, sentence, tickPart }) => {
    await click('#speak-toggle');
    await openTopic('articles');
    await choose('Built-in');
    await choose('30 sentences');
    await key('Enter');
    const seen = new Set();
    let zeros = 0;
    const run = daily => finishDrill(async check => {
      const cue = await text('#prompt');
      const frame = await sentence();
      const [group, e] = Object.entries(groups).map(([k, g]) => [k, g.examples.find(x =>
        x.prompt.label + x.prompt.text === cue && x.frame.replace('_', '') === frame)]).find(([, e]) => e);
      if (daily) {
        assert.equal(await text('#source'), 'Artikelwahl');
        assert.equal(group, 'jobs');
      }
      seen.add(group);
      const miss = !e.gap.answer && ++zeros === 1;
      if (!miss) await type(e.gap.answer || '0');
      await check();
      assert.equal(await verdictOk(), !miss);
      if (miss) assert.equal(await text('#sentence .fix'), '∅');
      assert.equal(await text('#feedback .answer'), e.frame.replace('_ ', e.gap.answer ? e.gap.answer + ' ' : ''));
    });
    assert.equal((await run(false)).missed, 1);
    assert.ok(zeros > 1);
    assert.deepEqual(seen, new Set(Object.keys(groups)));
    assert.equal(await text('#summary-score'), '29 / 30 sentences correct');
    await key('Escape', true);
    await click('#btn-progress');
    await click('#progress [aria-controls="progress-parts-articles"]');
    await tickPart('articles', 'sentences', 'groups', 'jobs');
    await key('Escape');
    await openTopic('daily');
    await choose('Short');
    await key('Enter');
    assert.equal((await run(true)).missed, 0);
  }));
