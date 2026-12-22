'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { withApp, skip } = require('./harness.js');

test('long verb corrections fit inside their cells without covering typed answers at minimum width', { skip }, () =>
  withApp(async ({ send, openTopic, choose, click, evaluate, shot }) => {
    await send('Emulation.setDeviceMetricsOverride', { width: 720, height: 570, deviceScaleFactor: 1, mobile: false });
    await openTopic('verbforms');
    await choose('Built-in');
    await evaluate("document.querySelectorAll('#options-form input[name=tenses]:not(:checked)').forEach(i => i.click())");
    await click('#options-actions button');
    // A blank is correct for some imperatives.
    await evaluate("document.querySelectorAll('#tables input').forEach(input => input.value = 'xyz')");
    await click('#btn-table-check');
    await shot('verbforms-corrections');
    assert.equal(await evaluate("document.querySelectorAll('#tables .block:first-child .head').length"), 6);
    assert.ok(await evaluate(`[...document.querySelectorAll('#tables .cell')].every(cell => {
      const fix = cell.querySelector('.fix');
      const box = cell.getBoundingClientRect();
      const badge = fix.getBoundingClientRect();
      return badge.top >= cell.querySelector('input').getBoundingClientRect().bottom
        && badge.bottom <= box.bottom && badge.left >= box.left && badge.right <= box.right
        && fix.scrollWidth <= fix.clientWidth + 1;
    })`));
    assert.ok(await evaluate('document.documentElement.scrollWidth <= innerWidth'));
  }));
