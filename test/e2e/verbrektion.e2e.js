'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { withApp, skip } = require('./harness.js');

test('Verbrektion gives case feedback after checking and accepts full corrections', { skip }, () =>
  withApp(async ({ openTopic, click, text, fill, finishDrill }) => {
    await openTopic('verbrektion');
    await click('#options-actions .primary');
    assert.match(await text('#prompt'), /der (Mann|Freund|Lehrer)/);
    const result = await finishDrill(async check => {
      assert.doesNotMatch(await text('#tags'), /Dativ|Akkusativ/);
      await fill(['?']);
      await check();
      assert.match(await text('#feedback .why'), /jemande[mn] .+ · (Dativ|Akkusativ)/);
    });
    assert.equal(result.missed, 10);
  }));
