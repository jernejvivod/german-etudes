'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { withApp, skip } = require('./harness.js');

const snapshot = evaluate => evaluate(`['sentences', 'table'].map(kind =>
  Etudes.mastery.list(kind).sort((a, b) => a.id.localeCompare(b.id)))`);

test('recording survives a real restart, without counting retries or changing Progress', { skip, timeout: 90000 }, async () => {
  let saved;
  let marks;
  await withApp(async ({ openTopic, evaluate, key, click, learnt, choose, tickPart, finishDrill, text }) => {
    await click('#speak-toggle');
    await openTopic('adjectives');
    await click('#options-actions button:nth-child(2)');
    assert.deepEqual(await snapshot(evaluate), [[], []]);
    await click('#btn-table-check');
    const before = await snapshot(evaluate);
    assert.equal(before[1].length, 48);
    assert.ok(before[1].every(d => d.count === 1 && d.correct === 0 && d.median === null));
    await click('#btn-table-retry');
    await click('#btn-table-check');
    assert.deepEqual(await snapshot(evaluate), before);
    await key('Escape', true);
    await key('Escape', true);
    await click('#btn-progress');
    await click('#progress [aria-controls="progress-parts-articles"]');
    await tickPart('articles', 'sentences', 'groups', 'jobs');
    marks = await learnt();
    await key('Escape');
    await openTopic('daily');
    await choose('Short');
    await key('Enter');
    const { missed } = await finishDrill(async check => {
      assert.equal(await text('#source'), 'Artikelwahl');
      await check();
    });
    assert.equal(missed, 10);
    saved = await snapshot(evaluate);
    assert.deepEqual(saved[1], before[1]);
    assert.equal(saved[0].length, 3);
    assert.ok(saved[0].every(d => d.topicId === 'articles' && !d.correct));
    assert.equal(saved[0].reduce((n, d) => n + d.count, 0), 10);
    assert.deepEqual(await learnt(), marks);
  }, async ({ evaluate, learnt }) => {
    assert.deepEqual(await snapshot(evaluate), saved);
    assert.deepEqual(await learnt(), marks);
  });
});

test('Mastery opens the selected decision, restores focus and keeps practice separate from Daily and high scores',
  { skip, timeout: 90000 }, () => withApp(async ({ click, key, text, evaluate, type, screen, waitFor, focused, finishDrill,
    verdictOk, shot, send, learnt }) => {
    await click('#speak-toggle');
    await click('#btn-mastery');
    assert.equal(await screen(), 'mastery');
    assert.match(await text('#mastery-note'), /No attempts yet/);
    await shot('mastery-empty');
    await key('Escape');
    assert.equal(await focused(), 'btn-mastery');
    await evaluate(`(() => {
      const { mastery: m, topics, questions, daily, store } = Etudes;
      const t = topics.find(t => t.id === 'adjectives');
      const cells = questions.fromTable(t.id, t.table(t.defaults).table);
      daily.setMark('articles', 'sentences', { groups: ['reference'] });
      store.write('etudes-settings-articles', { groups: ['reference'], length: 20, vocab: 'builtin' });
      const day = d => Date.now() - (30 - d) * 86400000;
      const zero = m.sentence('articles', ['jobs', 'zero'], 'Professions and descriptions', 'No article');
      for (let i = 0; i < 10; i++) m.record(zero, i < 6, { at: day(i + 1) });
      cells.forEach((q, index) => {
        if (index >= 16) return;
        const d = m.cell(q);
        const n = index === 1 ? 3 : 20;
        for (let i = 0; i < n; i++) m.record(d, i < [10, 3, 17, 18, 19][index % 5], {
          at: day(i + 1), ms: index === 2 ? 4000 : 1250,
        });
      });
    })()`);
    const snapshotSettings = () => evaluate(`Etudes.store.read('etudes-settings-articles')`);
    const settings = await snapshotSettings();
    const before = await learnt();
    await click('#btn-mastery');
    await shot('mastery-overview');
    assert.match(await text('#mastery-sentences-articles'), /60%/);
    await click('#mastery-table-adjectives');
    assert.equal(await evaluate("document.querySelectorAll('.mastery-matrix button').length"), 16);
    const first = '.mastery-matrix button';
    assert.match(await evaluate(`document.querySelector('${first}').getAttribute('aria-label')`), /Nom · M, 50%, Weak, 10 of 20 correct/);
    assert.ok((await text('#mastery-detail-adjectives')).includes('Slow'));
    await shot('mastery-table');
    await send('Emulation.setDeviceMetricsOverride', { width: 720, height: 600, deviceScaleFactor: 1, mobile: false });
    await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'dark' }] });
    assert.ok(await evaluate('document.documentElement.scrollWidth <= window.innerWidth'));
    await shot('mastery-dark');
    await click(first);
    await waitFor("!document.getElementById('blitz').hidden");
    assert.equal(await text('#blitz-prompt'), 'Nom · maskulin');
    await type('wrong');
    await key('Enter');
    await key('Enter');
    await type('er');
    await key('Enter');
    assert.equal(await text('#blitz-prompt'), '0 / 1 correct on first try');
    assert.equal(await evaluate("document.getElementById('blitz-scores').hidden"), true);
    await key('Enter');
    assert.equal(await screen(), 'mastery');
    assert.match(await focused(), /10 of 21 correct/);
    await click('#mastery-sentences-articles');
    await click('.line-result');
    await waitFor("!document.getElementById('drill').hidden");
    await finishDrill(async check => {
      assert.equal(await text('#source'), 'Artikelwahl');
      assert.match(await text('#prompt'), /von Beruf/);
      await type('0');
      await check();
      assert.ok(await verdictOk());
    });
    await key('Enter');
    assert.equal(await screen(), 'mastery');
    assert.match(await focused(), /16 of 20 correct/);
    assert.deepEqual(await learnt(), before);
    assert.deepEqual(await snapshotSettings(), settings);
    assert.deepEqual(await evaluate("Etudes.store.keys('etudes-daily')"), []);
    assert.deepEqual(await evaluate("Etudes.store.keys('etudes-blitz-')"), []);
    await click('#mastery-weak');
    await waitFor("!document.getElementById('drill').hidden");
    await key('Escape');
    await key('Escape');
    assert.equal(await screen(), 'mastery');
    assert.equal(await focused(), 'mastery-weak');
    await evaluate("document.getElementById('mastery-kind').value = 'table'; document.getElementById('mastery-kind').dispatchEvent(new Event('change'))");
    await click('#mastery-neglected');
    await waitFor("!document.getElementById('blitz').hidden");
    assert.equal(await text('#blitz-count'), '0 / 10');
    await click('#blitz-quit');
    assert.equal(await screen(), 'mastery');
    assert.equal(await focused(), 'mastery-neglected');
    await key('Escape');
    assert.equal(await focused(), 'btn-mastery');
  }));

test('a populated profile exposes every tracked decision at the minimum window width',
  { skip, timeout: 90000 }, () => withApp(async ({ evaluate, click, send, shot }) => {
    await send('Emulation.setDeviceMetricsOverride', { width: 720, height: 600, deviceScaleFactor: 1, mobile: false });
    await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'light' }] });
    const history = await evaluate(`(() => {
      const { topics, mastery, practice, decisions, questions } = Etudes;
      const result = {};
      topics.find(t => t.id === 'anki').useNotes([{
        id: 1, word: 'Haus', article: 'das', pos: 'n', headings: [], dueIn: 0, ease: 2500, lapses: 0,
        examples: [{ de: 'Das schöne Haus ist groß.', en: 'House' }],
      }]);
      for (const t of topics) {
        const settings = practice.allParts(t, { ...t.defaults, vocab: 'builtin' });
        const steps = t.sessions.flatMap(session => session.build(settings, Math.random));
        steps.push(t.sentences(settings, 50));
        for (const step of steps) {
          if (step.type === 'table') {
            for (const q of questions.fromTable(t.id, step.table)) mastery.record(mastery.cell(q), true, { ms: 1650 });
          } else {
            for (const i of step.items) for (const d of decisions.targets(t, i)) mastery.record(d, false);
          }
        }
      }
      for (const kind of ['sentences', 'table']) {
        const rows = mastery.list(kind);
        for (const t of topics) {
          const ids = rows.filter(r => r.topicId === t.id).map(r => r.id);
          if (ids.length) result['#mastery-' + kind + '-' + t.id] = ids.sort();
        }
      }
      return result;
    })()`);
    await click('#btn-mastery');
    await shot('mastery-all');
    assert.equal(Object.keys(history).filter(id => id.startsWith('#mastery-sentences')).length, 15);
    for (const [selector, expected] of Object.entries(history)) {
      await click(selector);
      const actual = await evaluate(`[...document.querySelectorAll('.mastery-result')].map(b => b.dataset.decision).sort()`);
      assert.deepEqual(actual, expected, selector);
      assert.ok(await evaluate('document.documentElement.scrollWidth <= window.innerWidth'), selector);
      const clipped = await evaluate(`[...document.querySelectorAll('.mastery-result, .topic-result')]
        .filter(b => b.scrollWidth > b.clientWidth + 1).map(b => b.getAttribute('aria-label')).slice(0, 3)`);
      assert.deepEqual(clipped, [], selector);
    }
  }));
