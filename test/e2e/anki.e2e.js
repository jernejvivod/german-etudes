'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const path = require('node:path');
const { withApp, skip } = require('./harness.js');
const { ankiNote } = require('../helpers.js');

test('Anki due dates and the snapshot cache roll over at 4 am across both clock changes', { skip }, () => {
  // Use the same SQLite backup API as the main process, even on older host Node versions.
  execFileSync(require('electron'), [path.join(__dirname, '../fixtures/anki-days.cjs')], {
    env: { ...process.env, ELECTRON_RUN_AS_NODE: '1', TZ: 'Europe/Ljubljana' },
  });
});

test('when reopening Anki, only the current load can enable the exercise or report a failure', { skip }, () =>
  withApp(async ({ click, key, evaluate, text }) => {
    await evaluate("window.loads = []; Etudes.topics.find(t => t.id === 'anki').prepare = () => new Promise(r => loads.push(r)); void 0");
    const open = () => click('#home [data-topic="anki"]');
    await open();
    await key('Escape');
    await open();
    await evaluate("loads[0]('stale failure')");
    assert.equal(await text('#options-intro'), 'Loading…');
    assert.ok(await evaluate("document.querySelector('#options-actions button').disabled"));
    await evaluate("loads[1]('current failure')");
    assert.equal(await text('#options-error'), 'current failure');
  }));

test('a sparse irregular verb deck can finish a table without starting an empty drill', { skip }, () =>
  withApp(async ({ openTopic, click, text, evaluate, screen, finishDrill }) => {
    await click('#speak-toggle');
    await openTopic('verbforms');
    const useCard = word => evaluate('Etudes.vocab.useNotes(' + JSON.stringify([ankiNote(word, { pos: 'v-irr' })]) + ')');
    await useCard('entkommen, entkommt, entkam, ist entkommen');
    await click('#options-actions button:nth-child(2)');
    assert.equal(await text('#btn-table-next'), 'New round');
    await click('#btn-table-next');
    assert.equal(await screen(), 'table');

    await useCard('gelingen, gelingt, gelang, ist gelungen');
    await click('#btn-table-next');
    assert.equal(await screen(), 'table');
    await click('#btn-table-next');
    assert.equal(await screen(), 'drill');
    assert.equal(await text('#progress-text'), '1 / 2');
    assert.equal((await finishDrill()).missed, 2);
  }));
