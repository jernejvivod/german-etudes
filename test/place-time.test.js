'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const topic = require('../src/topics/place-time.js');
const { buildItem } = require('../src/core/context-drill.js');
const { grade, text, gaps } = require('../src/core/cloze.js');
const vocab = require('../src/core/vocab.js');
const { mulberry32, ankiNote, isolateStorage } = require('./helpers.js');

isolateStorage(test);
test.afterEach(() => vocab.useNotes([]));

function example(group, cue, focus) {
  const match = topic.groups[group].examples.find(e => e.prompt.text === cue && e.focus === focus);
  assert.ok(match, [group, cue, focus].join(' · '));
  return buildItem(group, match);
}

test('every context has a single gap, explanatory feedback and accepted variants with matching speech', () => {
  for (const [group, { examples }] of Object.entries(topic.groups)) {
    assert.equal(new Set(examples.map(e => JSON.stringify([e.prompt, e.frame]))).size, examples.length);
    for (const e of examples) {
      const item = buildItem(group, e);
      assert.equal(e.frame.split('_').length, 2);
      assert.ok(item.explain && item.prompt.text && item.prompt.label);
      assert.ok(!grade(item, [''])[0].ok);
      assert.ok(!grade(item, [e.prompt.text])[0].ok);
      for (const answer of [e.gap.answer, ...e.gap.alts]) {
        const grades = grade(item, [answer.toLowerCase()]);
        assert.ok(grades[0].ok, answer);
        const solved = text(item.feedback(item, grades));
        assert.equal(solved, e.frame.replace('_', answer));
        assert.doesNotMatch(solved, /undefined|null|\s{2}|\s\./);
      }
    }
  }
});

test('Wo, Wohin and Woher contrast people, home, countries, surfaces and enclosures', () => {
  for (const [group, cue, ...answers] of [
    ['people', 'der Arzt', 'beim Arzt', 'zum Arzt', 'vom Arzt'],
    ['people', 'der Kunde', 'beim Kunden', 'zum Kunden', 'vom Kunden'],
    ['people', 'das Haus · home', 'zu Hause', 'nach Hause', 'von zu Hause'],
    ['countries', 'Deutschland', 'in Deutschland', 'nach Deutschland', 'aus Deutschland'],
    ['countries', 'die Schweiz', 'in der Schweiz', 'in die Schweiz', 'aus der Schweiz'],
    ['countries', 'die Niederlande', 'in den Niederlanden', 'in die Niederlande', 'aus den Niederlanden'],
    ['places', 'das Büro', 'im Büro', 'ins Büro', 'aus dem Büro'],
    ['places', 'der Tisch', 'auf dem Tisch', 'auf den Tisch', 'vom Tisch'],
    ['places', 'die Wand', 'an der Wand', 'an die Wand', 'von der Wand'],
  ]) {
    ['Wo?', 'Wohin?', 'Woher?'].forEach((focus, i) => {
      const item = example(group, cue, focus);
      answers.forEach((value, j) => assert.equal(grade(item, [value])[0].ok, i === j, focus + ' ' + value));
    });
  }
  assert.ok(grade(example('people', 'der Arzt', 'Wohin?'), ['zu dem Arzt'])[0].ok);
  assert.ok(grade(example('places', 'das Büro', 'Wohin?'), ['in das Büro'])[0].ok);
});

test('time reference selects the preposition and inflection', () => {
  for (const prep of ['seit', 'vor', 'in', 'für']) {
    const item = example('spans', 'drei Jahre', prep);
    const noun = prep === 'für' ? 'Jahre' : 'Jahren';
    assert.ok(grade(item, [prep + ' 3 ' + noun])[0].ok);
    for (const p of ['seit', 'vor', 'in', 'für']) {
      for (const n of ['Jahre', 'Jahren']) assert.equal(grade(item, [p + ' drei ' + n])[0].ok, p === prep && n === noun);
    }
  }
  assert.deepEqual(new Set(topic.groups.limits.examples.map(e => e.focus)),
    new Set(['ab', 'von', 'bis', 'bis zu', 'während', 'bei', 'innerhalb']));
  assert.deepEqual(new Set(topic.groups.calendar.examples.map(e => e.focus)), new Set(['am', 'im', 'um']));
  assert.ok(grade(example('limits', 'der Kurs', 'bis zu'), ['bis zum Kurs'])[0].ok);
  assert.ok(grade(example('limits', 'ein Jahr', 'innerhalb'), ['innerhalb von einem Jahr'])[0].ok);
  assert.ok(!grade(example('limits', 'der Kurs', 'während'), ['während dem Kurs'])[0].ok);
});

test('all presets balance the selected groups and cycle the decisions before reuse', () => {
  for (const groups of [topic.defaults.groups, ...topic.defaults.groups.map(k => [k])]) {
    for (const n of [10, 20, 30]) {
      const { items } = topic.sentences({ groups, vocab: 'builtin' }, n, mulberry32(n));
      assert.equal(items.length, n);
      assert.equal(new Set(items.map(i => text(i))).size, n);
      for (const group of groups) {
        const own = items.filter(i => i.group === group);
        assert.ok(own.length >= Math.floor(n / groups.length));
        const count = new Set(topic.groups[group].examples.map(e => e.focus)).size;
        assert.equal(new Set(own.slice(0, count).map(i => i.focus)).size, Math.min(own.length, count));
      }
    }
  }
});

test('learnt Langenscheidt notes follow the examples only in Anki mode', () => {
  const note = ankiNote('Arzt, die Ärztin, Ärzte', { article: 'der' });
  vocab.useNotes([note, ankiNote('Kunde', { article: 'der', dueIn: null })]);
  const settings = { groups: ['people'], vocab: 'anki' };
  const items = topic.sentences(settings, 30, mulberry32(72)).items;
  assert.ok(items.some(i => i.notes.includes(note)));
  assert.ok(items.every(i => !i.notes.length || (i.prompt.text === 'der Arzt' && gaps(i).length === 1)));
  assert.deepEqual(topic.sentences({ ...settings, vocab: 'builtin' }, 30).items.flatMap(i => i.notes), []);
});
