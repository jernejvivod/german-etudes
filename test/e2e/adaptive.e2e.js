'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { withApp, skip } = require('./harness.js');

test('Long Adaptive uses recorded weaknesses, respects Progress and credits one complete review',
  { skip, timeout: 120000 }, async () => {
    let marks;
    await withApp(async ({ click, evaluate, tickPart, openTopic, key, text, checkedChoices, finishDrill,
      learnt, shot, choose, screen }) => {
      await click('#speak-toggle');
      await click('#btn-progress');
      for (const [id, key, part] of [
        ['verbrektion', 'constructions', 'direct'], ['articles', 'groups', 'jobs'], ['nouns', 'kinds', 'mixed'],
      ]) {
        await click(`#progress [aria-controls="progress-parts-${id}"]`);
        await tickPart(id, 'sentences', key, part);
      }
      marks = await learnt();
      await key('Escape');
      // The old Long preset plus a history of first-attempt errors in a marked
      // construction and an unmarked one. All three topics have one decision per item.
      await evaluate(`(() => {
        const { store, decisions, topics, cloze } = Etudes;
        store.write('etudes-settings-daily', { length: 30 });
        const t = topics.find(t => t.id === 'verbrektion');
        for (const part of ['direct', 'fixed']) {
          const s = { ...t.defaults, vocab: 'builtin', constructions: [part] };
          for (const item of t.sentences(s, 30).items) decisions.record(t, item, cloze.grade(item, []));
        }
      })()`);
      await openTopic('daily');
      assert.deepEqual(await checkedChoices('length'), ['Long']);
      assert.deepEqual(await checkedChoices('mode'), ['Adaptive']);
      await shot('daily-adaptive');
      await choose('Balanced');
      assert.match(await text('#options-intro'), /equal share/);
      await choose('Adaptive');
      await key('Enter');
      assert.equal(await text('#progress-text'), '1 / 50');
      const sources = [];
      const { missed } = await finishDrill(async check => {
        sources.push(await text('#source'));
        await check();
      });
      assert.equal(sources.length, 50);
      assert.equal(new Set(sources).size, 3);
      assert.ok(sources.filter(s => s === 'Verbrektion').length >= 25);
      assert.equal(missed, 50);
      assert.equal(await text('#summary-score'), '0 / 50 sentences correct');
      const counts = await evaluate(`Etudes.mastery.list('sentences').map(r => [JSON.parse(r.id)[1], r.count])`);
      assert.equal(counts.reduce((n, [, count]) => n + count, 0), 110, 'no retries counted');
      assert.equal(counts.filter(([group]) => group === 'fixed').reduce((n, [, count]) => n + count, 0), 30);
      assert.deepEqual(await learnt(), marks);
      await key('Escape');
      assert.equal(await screen(), 'options');
      await choose('Balanced');
      await choose('Normal');
      await key('Escape');
      assert.match(await text('#daily [data-topic="daily"]'), /Done today/);
    }, async ({ openTopic, checkedChoices, learnt, key, text }) => {
      await openTopic('daily');
      assert.deepEqual(await checkedChoices('mode'), ['Balanced']);
      assert.deepEqual(await checkedChoices('length'), ['Normal']);
      assert.deepEqual(await learnt(), marks);
      await key('Enter');
      assert.equal(await text('#progress-text'), '1 / 30');
    });
  });
