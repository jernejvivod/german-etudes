'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const topic = require('../src/topics/articles.js');
const { buildItem } = require('../src/core/context-drill.js');
const { grade, text, correction, typed } = require('../src/core/cloze.js');
const vocab = require('../src/core/vocab.js');
const { mulberry32, ankiNote, isolateStorage } = require('./helpers.js');

isolateStorage(test);
test.afterEach(() => vocab.useNotes([]));

test('explicit article decisions, corrections and speech are consistent throughout the bank', () => {
  for (const [group, { examples }] of Object.entries(topic.groups)) {
    for (const e of examples) {
      const item = buildItem(group, e);
      const ok = value => grade(item, [value])[0].ok;
      for (const blank of [undefined, '', '  ', '-', '/', '–']) assert.ok(!ok(blank));
      assert.equal(typed(e.gap, ' '), '(blank)');
      assert.ok(ok(correction(e.gap)));
      for (const value of ['0', ' ∅ ']) assert.equal(ok(value), e.focus === 'zero');
      assert.match(item.explain, /(Nominativ|Akkusativ|Dativ|Genitiv) · /);
      assert.equal(text(item), e.frame.replace('_ ', e.gap.answer ? e.gap.answer + ' ' : ''));
      assert.doesNotMatch(text(item), /[0∅_]|undefined|\s{2}/);
    }
  }
});

test('article family and case change independently of the noun', () => {
  const forms = (group, word) => topic.groups[group].examples.filter(e => e.word === word).map(e => text(buildItem(group, e)));
  assert.deepEqual(forms('jobs', 'Arzt'), ['Er ist Arzt.', 'Er ist ein guter Arzt.', 'Er ist der Arzt, der mich gestern untersucht hat.']);
  assert.deepEqual(forms('reference', 'Tisch'), ['Wir brauchen einen Tisch.', 'Heute kommt der Tisch endlich an.']);
  assert.deepEqual(forms('amounts', 'Kind'), ['Sie arbeitet mit Kindern.', 'Sie arbeitet mit den Kindern.']);
  assert.deepEqual(forms('amounts', 'Wasser'), ['Ich trinke Wasser.', 'Ich trinke das Wasser.']);
  assert.deepEqual(forms('reference', 'Buch'), ['Ich lese gerade ein Buch.', 'Wie heißt der Autor des Buches?']);
});

test('each selection gives balanced rounds without repeated contexts and can prefer learnt nouns', () => {
  const note = ankiNote('Arzt, Ärzte', { article: 'der' });
  vocab.useNotes([note]);
  for (const groups of [topic.defaults.groups, ...topic.defaults.groups.map(k => [k])]) {
    for (const n of [10, 20, 30]) {
      const { items } = topic.sentences({ groups, vocab: 'anki' }, n, mulberry32(n));
      assert.equal(new Set(items.map(i => i.prompt.text + text(i))).size, n);
      for (const g of groups) {
        const own = items.filter(i => i.group === g);
        assert.ok(own.length >= Math.floor(n / groups.length));
        assert.deepEqual(new Set(own.map(i => i.focus)), new Set(topic.groups[g].examples.map(e => e.focus)));
      }
      if (groups.length === 1 && groups[0] === 'jobs' && n === 30) {
        assert.equal(items.filter(i => i.notes.includes(note)).length, 3);
        assert.deepEqual(topic.sentences({ groups, vocab: 'builtin' }, n).items.flatMap(i => i.notes), []);
      }
    }
  }
});
