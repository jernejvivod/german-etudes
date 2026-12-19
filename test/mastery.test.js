'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../src/core/mastery.js');
const { daysSince } = require('../src/core/study-day.js');
const { fromTable } = require('../src/core/questions.js');
const { adapt } = require('../src/core/cues.js');
const { choiceValues } = require('../src/core/scope.js');
const store = require('../src/core/store.js');
const { registry, mulberry32, isolateStorage } = require('./helpers.js');

const at = (day, hour = 12) => new Date(2026, 2, day, hour).getTime();
const sentence = M.sentence('adjectives', ['strong', 'Dat', 'M'], 'Strong', 'Dative masculine');
const cell = M.cell({ id: sentence.id });

test('history starts empty and survives reload, independently of scores, labels and practice mode', t => {
  const storage = isolateStorage(t);
  store.write('etudes-learnt', { test: true });
  store.write('etudes-blitz-score', { correct: 42 });
  assert.deepEqual(M.list('sentences'), []);
  assert.equal(M.get(sentence).accuracy, null);
  assert.equal(M.get(sentence).last, null);
  assert.equal(M.totals([]).accuracy, null);
  M.record(sentence, true, { at: at(1), ms: 5000 });
  M.record(cell, false, { at: at(2), ms: 220 });
  M.record(cell, true, { at: at(2), ms: 100 });
  M.record(cell, true, { at: at(3) });
  store.use(storage);
  const own = M.get({ ...sentence, label: 'New wording' });
  assert.equal(own.count, 1);
  assert.equal(own.correct, 1);
  assert.equal(own.median, null);
  assert.equal(own.last, at(1));
  assert.equal(own.status, 'new');
  const [table] = M.list('table');
  assert.equal(table.count, 3);
  assert.equal(table.timed, 2);
  assert.equal(table.median, 160);
  assert.equal(table.accuracy, 2 / 3);
  assert.deepEqual(M.totals([own, table]), { count: 4, correct: 3, accuracy: 0.75 });
  assert.deepEqual(store.read('etudes-learnt'), { test: true });
  assert.deepEqual(store.read('etudes-blitz-score'), { correct: 42 });
});

test('sample thresholds use unrounded accuracy and require spaced evidence', t => {
  isolateStorage(t);
  const result = (n, correct, day = i => i + 1) => {
    const d = M.sentence('test', [String(n), String(correct), String(day)], 'A', 'B');
    for (let i = 0; i < n; i++) M.record(d, i < correct, { at: at(day(i)) });
    return M.get(d).status;
  };
  assert.equal(result(9, 0), 'new');
  assert.equal(result(10, 7), 'weak');
  assert.equal(result(12, 9), 'developing');
  assert.equal(result(10, 9), 'strong');
  assert.equal(result(19, 19), 'strong');
  assert.equal(result(20, 19), 'mastered');
  assert.equal(result(20, 18), 'strong');
  assert.equal(result(20, 20, i => 1 + Math.floor(i / 5) * 7), 'strong', 'only four days');
  assert.equal(result(20, 20, i => 1 + Math.floor(i * 13 / 19)), 'strong', '13 days apart');
  assert.equal(result(20, 20, i => [1, 4, 10, 13, 15][Math.floor(i / 4)]), 'mastered');
});

test('history rolls forward, so both mastery and old errors can disappear', t => {
  const storage = isolateStorage(t);
  for (let i = 0; i < 30; i++) M.record(cell, true, { at: at(i + 1), ms: 900 });
  assert.equal(M.get(cell).status, 'mastered');
  for (let i = 0; i < 20; i++) M.record(cell, false, { at: at(i + 31), ms: 100 });
  assert.equal(M.get(cell).status, 'weak');
  assert.equal(M.get(cell).count, 30);
  assert.equal(M.get(cell).correct, 10);
  assert.equal(M.get(cell).median, 100);
  for (let i = 0; i < 30; i++) M.record(cell, true, { at: at(i + 51) });
  assert.equal(M.get(cell).status, 'mastered');
  assert.equal(M.get(cell).median, null);
  assert.equal(storage.length, 1);
  assert.equal(JSON.parse(storage.getItem(storage.key(0))).attempts.length, 30);
});

test('practice days use the 04:00 rollover, even across a clock change', t => {
  isolateStorage(t);
  for (const [day, hour] of [[28, 4], [29, 3], [29, 4]]) M.record(cell, true, { at: at(day, hour) });
  assert.equal(M.get(cell).days, 2);
  assert.equal(M.get(cell).span, 1);
  assert.equal(daysSince(at(28, 4), at(30, 4)), 2);
  assert.equal(daysSince(at(31, 4), at(32, 3)), 0);
});

test('unreadable rows are isolated and a failed write retains this session', t => {
  const storage = isolateStorage(t);
  M.record(cell, false);
  const key = storage.key(0);
  storage.setItem(key, 'not json');
  store.use(storage);
  assert.deepEqual(M.list('table'), []);
  M.record(cell, true);
  const data = store.read(key);
  data.attempts.push(null, [1, 2], [null, true], [Infinity, true], [1e30, false], [42, true, -5]);
  store.write(key, data);
  store.write(key.slice(0, key.indexOf('[')) + 'broken', data);
  store.use(storage);
  assert.equal(M.list('table').length, 1);
  assert.equal(M.get(cell).count, 2);
  assert.equal(M.get(cell).median, null);
  storage.setItem = () => { throw new Error('full'); };
  M.record(sentence, true);
  assert.equal(M.list('sentences')[0].correct, 1);
});

test('every fixed cell keeps one identity across shuffled layouts and adapted game cues', t => {
  isolateStorage(t);
  for (const topic of registry().filter(t => t.table)) {
    const settings = { ...topic.defaults, vocab: 'builtin' };
    for (const opt of topic.options.filter(o => o.type === 'checkboxes')) settings[opt.key] = choiceValues(opt);
    for (const seed of [1, 2]) {
      const rnd = mulberry32(seed);
      const table = topic.table(settings, rnd).table;
      const questions = fromTable(topic.id, table);
      for (const q of questions) {
        const d = M.cell(q);
        assert.equal(d.topicId, topic.id);
        assert.ok(d.group && d.label);
        const adapted = adapt(topic, table, settings, 'contextual', q, rnd);
        assert.deepEqual(M.cell(adapted), d);
        if (seed === 1) M.record(d, true);
        else assert.equal(M.get(d).count, 1);
      }
      assert.equal(M.list('table').filter(r => r.topicId === topic.id).length, questions.length);
    }
  }
});
