'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { withApp, skip } = require('./harness.js');
const { pools } = require('../../src/topics/transformations.js');

test('Satzumformungen mixes all groups, retries a missed clause and pairs passive prompts', { skip, timeout: 90000 }, () =>
  withApp(async ({ openTopic, choose, click, type, check, key, text, screen, evaluate, verdictOk, finishDrill, focused }) => {
    const source = () => evaluate('document.querySelector("#prompt").lastChild.textContent');
    const target = () => text('#prompt .prompt-label');
    const lookup = new Map(Object.entries(pools).flatMap(([kind, examples]) =>
      examples.map(p => [p.source + p.label, { kind, ...p }])));
    await click('#speak-toggle');
    await openTopic('transformations');
    await choose('Built-in');
    await choose('20 sentences');
    await key('Enter');
    const kinds = new Set();
    const { missed } = await finishDrill(async go => {
      const expected = lookup.get(await source() + await target());
      assert.ok(expected);
      assert.equal(await focused(), 'Missing phrase or clause');
      const punctuation = /^[.,!?]/.exec(expected.after)?.[0] || '';
      await type(kinds.size ? expected.answer + punctuation : '?');
      await go();
      assert.equal(await verdictOk(), kinds.size !== 0);
      if (kinds.size) assert.equal(await evaluate('document.querySelector("#sentence input").value'), expected.answer);
      assert.equal(await text('#feedback .answer'), expected.before + expected.answer + expected.after);
      assert.ok(await text('#feedback .why'));
      assert.ok(await evaluate('document.documentElement.scrollWidth <= window.innerWidth'));
      kinds.add(expected.kind);
    });
    assert.equal(missed, 1);
    assert.deepEqual(kinds, new Set(Object.keys(pools)));
    assert.match(await text('#summary-score'), /^19 \/ 20/);
    await key('Escape');
    await click('#options-actions button:nth-child(2)');
    assert.equal(await screen(), 'drill');
    assert.match(await target(), /^Vorgangspassiv/);
    await type('?');
    await check();
    const model = await text('#feedback .answer');
    await key('Enter');
    assert.equal(await source(), model);
    assert.match(await target(), /^Passiv beibehalten/);
  }));

test('Daily review uses only marked transformations', { skip, timeout: 90000 }, () =>
  withApp(async ({ click, tickPart, openTopic, key, text, finishDrill }) => {
    await click('#speak-toggle');
    await click('#btn-progress');
    await click('#progress [aria-controls="progress-parts-transformations"]');
    await tickPart('transformations', 'sentences', 'kinds', 'reported');
    await key('Escape');
    await openTopic('daily');
    await key('Enter');
    const { missed } = await finishDrill(async go => {
      assert.equal(await text('#source'), 'Satzumformungen');
      assert.match(await text('#prompt .prompt-label'), /^Indirekte Rede/);
      await go();
    });
    assert.equal(missed, 30);
  }));

test('Daily review mixes just the marked question and infinitive groups with typed punctuation', { skip, timeout: 90000 }, () =>
  withApp(async ({ click, tickPart, openTopic, key, text, type, verdictOk, finishDrill }) => {
    const kinds = ['wQuestions', 'yesNo', 'alternatives', 'need', 'obligation'];
    const lookup = new Map(kinds.flatMap(k => pools[k].map(p => [p.label + p.source, { ...p, kind: k }])));
    await click('#speak-toggle');
    await click('#btn-progress');
    await click('#progress [aria-controls="progress-parts-transformations"]');
    for (const kind of kinds) await tickPart('transformations', 'sentences', 'kinds', kind);
    await key('Escape');
    await openTopic('daily');
    await key('Enter');
    const seen = new Set();
    const { missed } = await finishDrill(async go => {
      const p = lookup.get(await text('#prompt'));
      const value = p.alts[0] || p.answer;
      const miss = !seen.has(p.kind);
      await type(miss ? '?' : value + p.after);
      await go();
      assert.equal(await verdictOk(), !miss);
      assert.equal(await text('#feedback .answer'), p.before + (miss ? p.answer : value) + p.after);
      seen.add(p.kind);
    });
    assert.equal(missed, kinds.length);
    assert.equal(await text('#summary-score'), '25 / 30 sentences correct');
  }));
