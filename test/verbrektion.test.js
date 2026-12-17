'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const topic = require('../src/topics/verbrektion.js');
const patterns = require('../src/core/verb-patterns.js');
const { NOUNS } = require('../src/core/lexicon.js');
const { gaps, isCorrectGap } = require('../src/core/cloze.js');
const { mulberry32 } = require('./helpers.js');

test('contrast the same noun without revealing case, then mix distinct verbs', () => {
  for (const length of [10, 20, 30]) {
    const [step] = topic.sessions[0].build({ length }, mulberry32(length));
    const [a, b] = step.items;
    assert.equal(step.items.length, length);
    assert.equal(new Set(step.items.map(i => i.patternKey)).size, length);
    assert.deepEqual(a.prompt, b.prompt);
    assert.deepEqual([a, b].map(i => gaps(i)[0].answer.split(' ')[0]).sort(), ['dem', 'den']);
    assert.deepEqual(a.tags, []);
    assert.deepEqual(b.tags, []);
  }
});

test('grade the complete object, including weak nouns, possessives and dative plurals', () => {
  const noun = lemma => NOUNS.find(n => n.lemma === lemma);
  const object = { noun: noun('Kollege'), adjective: 'neu', mine: true };
  const make = (verb, obj) => topic.buildItem(patterns.find(p => p.verb === verb), obj, 'Ich möchte');
  const help = make('helfen', object);
  assert.equal(help.prompt.text, 'mein neuer Kollege');
  assert.match(help.explain, /jemandem helfen/);
  const gap = gaps(help)[0];
  assert.ok(isCorrectGap(gap, 'meinem neuen Kollegen'));
  for (const wrong of ['meinem', 'meinem neuen Kollege', 'meinen neuen Kollegen']) assert.ok(!isCorrectGap(gap, wrong));
  assert.equal(gaps(make('unterstützen', object))[0].answer, 'meinen neuen Kollegen');
  assert.equal(gaps(make('antworten', { noun: noun('Freund'), plural: true }))[0].answer, 'den Freunden');
  assert.equal(gaps(make('antworten', { noun: noun('Lehrerin') }))[0].answer, 'der Lehrerin');
});
