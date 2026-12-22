'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { withApp, skip } = require('./harness.js');

test('adjective participles keep their context and accept the displayed correction in review', { skip }, () =>
  withApp(async ({ openTopic, choose, click, screen, text, evaluate, finishDrill, shot }) => {
    await openTopic('adjectives');
    for (const label of ['Built-in', 'Partizip I', 'Partizip II', 'Grundform']) await choose(label);
    await click('#options-actions .primary');
    assert.equal(await screen(), 'table');
    assert.match(await text('#table-title'), /Partizip/);
    await click('#btn-table-next');
    const seen = new Set();
    const result = await finishDrill(async check => {
      const inf = await evaluate("document.querySelector('#sentence input.word').placeholder");
      assert.match(inf, /n$/);
      await check();
      const answer = await text('#feedback .answer');
      const form = await text('#sentence .word + .fix');
      const why = await text('#feedback .why');
      assert.ok(answer.includes(form), answer);
      assert.ok(why.includes(inf), why);
      assert.doesNotMatch(answer, /[{}|]|Die Kamera folgt|im Film|auf dem Foto/);
      const degree = why.match(/Partizip I{1,2}/)[0];
      if (!seen.has(degree)) await shot('adjectives-' + degree.replace(' ', '-'));
      seen.add(degree);
    });
    assert.deepEqual(seen, new Set(['Partizip I', 'Partizip II']));
    assert.equal(result.missed, 12);
    await click('#btn-summary-next');
    assert.equal(await evaluate("document.querySelectorAll('#tables input').length"), 48);
  }));
