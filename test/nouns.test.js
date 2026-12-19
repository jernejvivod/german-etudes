'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const nouns = require('../src/topics/nouns.js');
const cloze = require('../src/core/cloze.js');
const { adapt } = require('../src/core/cues.js');
const { fromTable } = require('../src/core/questions.js');
const vocab = require('../src/core/vocab.js');
const { mulberry32, ankiNote, isolateStorage } = require('./helpers.js');

isolateStorage(test);
test.afterEach(() => vocab.useNotes([]));

function round(kinds, length, source = 'builtin') {
  return vocab.withNouns(() => nouns.sentences({ kinds, vocab: source }, length, mulberry32(42)).items);
}

test('singular endings, umlauts and dative plural exceptions', () => {
  function forms(kind, lemma, c) {
    return nouns.answers(nouns.groups[kind].entries.find(e => e.lemma === lemma), kind, c);
  }
  assert.deepEqual(forms('weak', 'Herr', 'acc'), ['den Herrn']);
  assert.deepEqual(forms('weak', 'Student', 'dat'), ['dem Studenten']);
  assert.deepEqual(forms('mixed', 'Name', 'gen'), ['des Namens']);
  assert.deepEqual(forms('mixed', 'Herz', 'acc'), ['das Herz']);
  assert.deepEqual(forms('mixed', 'Herz', 'dat'), ['dem Herzen', 'dem Herz']);
  assert.deepEqual(forms('mixed', 'Herz', 'gen'), ['des Herzens', 'des Herzes']);
  assert.deepEqual(forms('genitive', 'Bus', 'gen'), ['des Busses']);
  assert.deepEqual(forms('genitive', 'Ergebnis', 'gen'), ['des Ergebnisses']);
  assert.deepEqual(forms('genitive', 'Arzt', 'gen'), ['des Arztes']);
  for (const [lemma, form] of Object.entries({ Kind: 'Kindern', Buch: 'Büchern', Herr: 'Herren', Frau: 'Frauen', Auto: 'Autos' })) {
    assert.deepEqual(forms('plural', lemma, 'dat'), ['den ' + form]);
  }
});

test('rounds balance the selected groups and give the number without revealing the case', () => {
  const all = nouns.defaults.kinds;
  for (const kinds of [all, ...all.map(k => [k])]) {
    for (const n of [10, 20, 30]) {
      const items = round(kinds, n);
      assert.equal(items.length, n);
      assert.equal(new Set(items.map(cloze.text)).size, n);
      for (const k of kinds) assert.ok(items.filter(i => i.kind === k).length >= Math.floor(n / kinds.length));
      for (const item of items) {
        assert.equal(item.prompt.label, item.kind === 'plural' ? 'Plural' : 'Singular');
        assert.match(item.prompt.text, /^(der|die|das) \S+$/);
        assert.deepEqual(item.tags, []);
        assert.match(item.explain, /^(Nominativ|Akkusativ|Dativ|Genitiv) · /);
        const [gap] = cloze.gaps(item);
        assert.match(gap.answer, /^(der|die|das|den|dem|des) \S+$/);
        assert.equal(cloze.isCorrectGap(gap, gap.answer.split(' ')[1]), false);
      }
    }
  }
  assert.equal(round(['plural'], 18).filter(i => i.case === 'dat').length, 9);
  for (const k of ['weak', 'mixed']) assert.equal(new Set(round([k], 3).map(i => i.case)).size, 3);
});

test('a long Daily review exhausts every available noun frame before repeating', () => {
  for (const [kind, { entries }] of Object.entries(nouns.groups)) {
    const size = entries.flatMap(e => Object.values(e.frames).flat()).length;
    const items = round([kind], 50);
    assert.equal(items.length, 50);
    assert.equal(new Set(items.map(cloze.text)).size, Math.min(size, 50), kind);
    assert.equal(new Set(items.slice(0, size).map(cloze.text)).size, Math.min(size, 50), kind);
  }
});

test('feedback keeps the accepted variant without changing the model answer', () => {
  const item = round(['genitive'], 20).find(i => i.lemma === 'Tag');
  for (const wrong of ['des', 'des Tag', 'dem Tag', 'des Tageses']) assert.equal(cloze.grade(item, [wrong])[0].ok, false);
  const grades = cloze.grade(item, ['des tags']);
  assert.equal(grades[0].ok, true);
  assert.match(cloze.text(item.feedback(item, grades)), /des Tags\b/);
  assert.match(cloze.text(item), /des Tages\b/);
});

test('only learnt nouns of the right gender get priority and Anki history', () => {
  const card = ankiNote('Student, die Studentin, Studenten', { article: 'der' });
  vocab.useNotes([card, ankiNote('Herr', { article: 'der', dueIn: null }), ankiNote('Mensch', { article: 'das' })]);
  const items = round(['weak'], 12, 'anki');
  assert.equal(items[0].lemma, 'Student');
  assert.deepEqual(items.flatMap(i => i.notes), [card]);
  assert.match(nouns.intro(nouns.defaults), /1 learnt Langenscheidt noun\b/);
  assert.deepEqual(round(['weak'], 12).flatMap(i => i.notes), []);
});

test('each table cell has a matching contextual game prompt with the same accepted answers', () => {
  const { table } = nouns.table(nouns.defaults);
  const cells = fromTable(nouns.id, table);
  assert.equal(cells.length, 34);
  assert.equal(new Set(cells.map(q => q.id)).size, cells.length);
  for (const q of cells) {
    const cue = adapt(nouns, table, nouns.defaults, 'contextual', q);
    assert.equal(cue.group, '');
    assert.match(cue.prompt, /___.*\((der|die|das) \S+ · (Singular|Plural)\)$/);
    assert.equal(cue.gap, q.gap);
  }
  const tag = cells.find(q => q.gap.answer === 'des Tages');
  assert.ok(cloze.isCorrectGap(tag.gap, 'des Tags'));
});
