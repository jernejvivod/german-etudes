'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { registry, mulberry32, isolateStorage, ankiNote } = require('./helpers.js');
const { choiceValues } = require('../src/core/scope.js');
const { grade, gaps, correction } = require('../src/core/cloze.js');
const { fromTable } = require('../src/core/questions.js');
const { start } = require('../src/core/blitz.js');
const decisions = require('../src/core/decisions.js');
const mastery = require('../src/core/mastery.js');
const store = require('../src/core/store.js');

const topics = registry();
const byId = Object.fromEntries(topics.map(t => [t.id, t]));

function all(topic) {
  const settings = { ...topic.defaults, vocab: 'builtin' };
  for (const opt of topic.options.filter(o => o.type === 'checkboxes')) settings[opt.key] = choiceValues(opt);
  return settings;
}

test('every sentence exercise has stable, readable targets and assigns every gap exactly once', t => {
  const storage = isolateStorage(t);
  const anki = byId.anki;
  anki.useNotes([ankiNote('Haus', { article: 'das', examples: [{ de: 'Das schöne Haus ist groß.', en: 'Private cue' }] })]);
  for (const topic of topics) {
    const settings = all(topic);
    const steps = [topic.sentences(settings, 30, mulberry32(42))];
    for (const session of topic.sessions) {
      steps.push(...session.build(settings, mulberry32(10)).filter(step => step.type === 'drill'));
    }
    assert.ok(steps[0].items.length, topic.id);
    for (const item of steps.flatMap(step => step.items)) {
      const expected = decisions.targets(topic, item);
      assert.ok(expected.length, topic.id);
      for (const d of expected) {
        assert.doesNotMatch([d.id, d.group, d.label].join(' '), /undefined|null|Private cue/);
        assert.equal(d.topicId, topic.id);
        assert.ok(d.group && d.label);
        assert.ok(JSON.parse(d.id).every(x => typeof x === 'string' && x.length));
      }
      const slots = expected.flatMap(d => d.indexes).sort((a, b) => a - b);
      if (slots.length) assert.deepEqual(slots, gaps(item).map((_, i) => i), topic.id);
      else assert.equal(expected.length, 1);
      const grades = grade(item, gaps(item).map(correction));
      decisions.record(topic, item, grades);
      for (const d of expected) assert.equal(mastery.get(d).accuracy, 1);
    }
  }
  store.use(storage);
  assert.deepEqual(new Set(mastery.list('sentences').map(d => d.topicId)), new Set(topics.map(t => t.id)));
  assert.doesNotMatch(JSON.stringify([...storage.data]), /Private cue|schöne Haus/);
  assert.deepEqual(mastery.list('table'), []);
});

test('one wrong article does not penalise a correct adjective or the other noun phrases', t => {
  isolateStorage(t);
  const { adjectives, determiners } = byId;
  const item = adjectives.buildItem('mixed', 'm', 'dat', mulberry32(12), [], 'builtin', 'pos');
  decisions.record(adjectives, item, grade(item, ['wrong', 'en']));
  const [article, adjective] = decisions.targets(adjectives, item);
  assert.equal(mastery.get(article).correct, 0);
  assert.equal(mastery.get(adjective).correct, 1);
  assert.equal(adjective.label, 'Dativ · maskulin');
  const same = adjectives.buildItem('mixed', 'm', 'dat', mulberry32(33), [], 'builtin', 'pos');
  assert.equal(decisions.targets(adjectives, same)[1].id, adjective.id);
  const sentence = determiners.sentences(all(determiners), 30, mulberry32(23)).items
    .find(i => decisions.targets(determiners, i).length > 1);
  const values = gaps(sentence).map(correction);
  values[0] = 'wrong';
  decisions.record(determiners, sentence, grade(sentence, values));
  const results = decisions.targets(determiners, sentence).map(d => mastery.get(d).correct);
  assert.deepEqual(results, results.map((_, i) => i === 0 ? 0 : 1));
});

test('a connected construction is a single decision and a verb pattern survives a change of wording', t => {
  isolateStorage(t);
  const { passive, verbrektion, transformations } = byId;
  const sentence = passive.sentences({ kinds: ['werden'], tenses: ['perf'] }, 1, mulberry32(3)).items[0];
  const answers = gaps(sentence).map(correction);
  answers[0] = 'wrong';
  decisions.record(passive, sentence, grade(sentence, answers));
  const [row] = mastery.list('sentences');
  assert.equal(row.count, 1);
  assert.equal(row.correct, 0);
  assert.equal(row.label, 'Perfekt');
  const direct = rnd => verbrektion.sentences({ constructions: ['direct'], vocab: 'builtin' }, 45, rnd)
    .items.find(i => i.patternKey === 'helfen.dat');
  const help = decisions.targets(verbrektion, direct(mulberry32(1)))[0];
  assert.equal(help.label, 'helfen + Dat');
  assert.equal(decisions.targets(verbrektion, direct(mulberry32(2)))[0].id, help.id);
  const questions = transformations.sentences({ kinds: ['yesNo'], vocab: 'builtin' }, 30, mulberry32(1));
  assert.deepEqual(new Set(questions.items.map(i => decisions.targets(transformations, i)[0].label)),
    new Set(['Direkte Frage', 'Indirekte Frage']));
});

test('timed pool recycling cannot count the same cell twice or leak correction time', t => {
  isolateStorage(t);
  const { adjectives } = byId;
  const [cell] = fromTable('adjectives', adjectives.table(adjectives.defaults).table);
  let now = 0;
  const round = start([cell], mulberry32(2), () => now, { timed: true, onAnswer: decisions.tableRecorder() });
  now = 615;
  round.answer('wrong');
  now = 30000;
  round.resume();
  round.answer(cell.gap.answer);
  now = 60000;
  round.answer('wrong');
  round.answer(cell.gap.answer);
  assert.equal(round.state().attempted, 2);
  const row = mastery.get(mastery.cell(cell));
  assert.equal(row.count, 1);
  assert.equal(row.correct, 0);
  assert.equal(row.median, 615);
  decisions.tableRecorder()(cell, true);
  assert.equal(mastery.get(mastery.cell(cell)).count, 2);
});
