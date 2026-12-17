'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const topic = require('../src/topics/verbrektion.js');
const patterns = require('../src/core/verb-patterns.js');
const { NOUNS } = require('../src/core/lexicon.js');
const { gaps, grade, isCorrectGap, text } = require('../src/core/cloze.js');
const { mulberry32, ankiNote, isolateStorage } = require('./helpers.js');
const { objects, question, fixedPatterns } = require('../src/core/complements.js');
const { patternKey } = require('../anki.js');
const daily = require('../src/core/daily.js');
const progress = require('../src/core/progress.js');
const vocab = require('../src/core/vocab.js');

isolateStorage(test);
test.afterEach(() => vocab.useNotes([]));

test('contrast the same noun without revealing case, then mix distinct verbs', () => {
  for (const length of [10, 20, 30]) {
    const [step] = topic.sessions[0].build({ ...topic.defaults, constructions: ['direct'], length }, mulberry32(length));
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

test('neutral order changes when the thing becomes a pronoun', () => {
  const geben = objects.find(p => p.verb === 'geben');
  const person = { noun: NOUNS.find(n => n.lemma === 'Mann') };
  const make = mode => topic.twoObjects(geben, person, topic.thing('das Buch'), mode, 'Ich möchte');
  for (const [mode, expected] of Object.entries({
    nouns: 'dem Mann das Buch', person: 'ihm das Buch', thing: 'es dem Mann', both: 'es ihm',
  })) {
    const item = make(mode);
    assert.equal(text(item), 'Ich möchte ' + expected + ' geben.');
    assert.equal(gaps(item).length, 1);
    assert.ok(!isCorrectGap(gaps(item)[0], 'ihm es'));
  }
  person.plural = true;
  assert.equal(text(make('both')), 'Ich möchte es ihnen geben.');
  const woman = { noun: NOUNS.find(n => n.lemma === 'Frau') };
  assert.equal(text(topic.twoObjects(geben, woman, topic.thing('der Schlüssel'), 'both', 'Ich möchte')),
    'Ich möchte ihn ihr geben.');
});

test('each fixed pattern exists in the source deck and has a complete, gradeable phrase', () => {
  const tsv = require('node:fs').readFileSync(require.resolve('../tools/praepositionen.tsv'), 'utf8');
  assert.equal(new Set(fixedPatterns.map(p => p.key)).size, fixedPatterns.length);
  for (const p of fixedPatterns) {
    assert.ok(tsv.includes('Verb\t' + p.key.replace(' + ', '\t') + '\t'), p.key);
    assert.equal(p.frame.split('_').length, 2);
    for (const noun of p.things.length ? p.things : ['der Mann']) {
      const item = topic.fixedItem(p, topic.thing(noun));
      assert.doesNotMatch(text(item), /undefined|_|null/);
      assert.equal(item.prompt.text, noun);
      const gap = gaps(item)[0];
      assert.ok([gap.answer, ...(gap.alts || [])].some(a => a.startsWith(p.prep + ' ')));
      assert.ok(!tsv.includes('\t' + text(item) + '\t'), 'avoid repeating deck examples');
    }
  }
});

test('fixed complements accept contractions and distinguish meanings', () => {
  const gap = (key, noun) => gaps(topic.fixedItem(fixedPatterns.find(p => p.key === key), topic.thing(noun)))[0];
  const course = gap('teilnehmen an + Dat', 'der Kurs');
  for (const answer of ['am Kurs', 'an dem Kurs']) assert.ok(isCorrectGap(course, answer));
  for (const answer of ['an den Kurs', 'den Kurs', 'Kurs']) assert.ok(!isCorrectGap(course, answer));
  const future = gap('sich freuen auf + Akk', 'der Besuch');
  assert.ok(isCorrectGap(future, 'auf den Besuch'));
  assert.ok(!isCorrectGap(future, 'über den Besuch'));
});

test('read both Anki schemas, ignoring generic case cards and mismatched answers', () => {
  const key = fields => patternKey(name => fields[name] || '');
  assert.equal(key({ Schlüssel: 'sprechen mit + Dat', Antwort: 'mit + Dat' }), 'sprechen mit + Dat');
  assert.equal(key({ Ausdruck: 'denken an', Präposition: 'an', Kasus: 'Akk.' }), 'denken an + Akk');
  assert.equal(key({ Schlüssel: 'sprechen mit + Dat', Antwort: 'mit + Akk' }), null);
  assert.equal(key({ Ausdruck: 'an', Kasus: 'Akk.' }), null);
});

test('prefer learnt patterns by full key, never treating a verb as a learnt preposition', () => {
  const cards = fixedPatterns.slice(0, 15).map((p, i) => ({ id: i, key: p.key, dueIn: 1, lapses: i, ease: 2500 }));
  vocab.useNotes([ankiNote('freuen', { pos: 'v' })], [
    ...cards, { ...cards[0], id: 99, lapses: 50 }, { id: 100, key: 'sich freuen auf + Akk', dueIn: null },
  ]);
  assert.equal(vocab.patternFor(cards[0].key).id, 99);
  assert.equal(vocab.patternFor('sich freuen auf + Akk'), undefined);
  const items = source => topic.sentences({ constructions: ['fixed'], vocab: source }, 8, mulberry32(4)).items;
  const learnt = items('anki');
  assert.equal(new Set(learnt.map(i => i.patternKey)).size, 8);
  assert.ok(learnt.every(i => i.notes.some(n => n.key === i.patternKey)));
  assert.ok(items('builtin').every(i => !i.notes.length));
  vocab.useNotes([]);
  assert.ok(items('anki').every(i => !i.notes.length));
});

test('use Langenscheidt people and verbs, without leaking unlearnt cards', () => {
  const man = ankiNote('Mann, Männer', { article: 'der', english: 'man' });
  const woman = ankiNote('Frau, Frauen', { article: 'die', english: 'woman', dueIn: null });
  const give = ankiNote('geben', { pos: 'v' });
  vocab.useNotes([man, woman, give]);
  const items = vocab.withNouns(() => topic.sentences({ constructions: ['nouns'], vocab: 'anki' }, objects.length + 1, mulberry32(1)).items);
  assert.ok(items.some(i => i.notes.includes(man)));
  assert.ok(items.some(i => i.notes.includes(give)));
  assert.ok(items.every(i => !i.notes.includes(woman)));
});

test('legacy Progress marks keep direct objects only, new parts are independent', () => {
  const old = { parts: {}, since: 1 };
  assert.deepEqual(daily.partsOf(topic, 'sentences', old), { constructions: ['direct'] });
  const parts = progress.withPart(topic, 'sentences', old, 'constructions', 'fixed', true);
  assert.deepEqual(parts, { constructions: ['direct', 'fixed'] });
  assert.deepEqual(daily.partsOf(topic, 'sentences', old), { constructions: ['direct'] });
  const settings = daily.settingsFor(topic, 'sentences', parts, topic.defaults);
  const items = topic.sentences(settings, 10, mulberry32(1)).items;
  assert.equal(items.filter(i => i.patternKey.includes(' + ')).length, 5);
  assert.equal(items.filter(i => patterns.some(p => p.key === i.patternKey)).length, 5);
});

test('mixed complements grade the person and the requested thing together', () => {
  const who = { noun: NOUNS.find(n => n.lemma === 'Kollege'), adjective: 'neu' };
  const make = (key, noun) => topic.fixedItem(fixedPatterns.find(p => p.key === key), topic.thing(noun), who);
  assert.equal(text(make('bitten um + Akk', 'die Rechnung')), 'Ich möchte den neuen Kollegen um die Rechnung bitten.');
  assert.equal(text(make('danken für + Akk', 'der Rat')), 'Ich möchte dem neuen Kollegen für den Rat danken.');
  const ask = topic.twoObjects(question, who, topic.thing('das Gleiche'), 'nouns', 'Ich möchte');
  assert.equal(text(ask), 'Ich möchte den neuen Kollegen das Gleiche fragen.');
  for (const part of ['one', 'both']) {
    const items = topic.sentences({ constructions: [part] }, 30, mulberry32(9)).items;
    assert.ok(items.every(i => i.patternKey !== question.key));
  }
});

test('rotate openings over long rounds and keep the deliberate opening contrast', () => {
  for (let seed = 1; seed <= 30; seed++) {
    const build = constructions => topic.sessions[0].build({ ...topic.defaults, length: 30, constructions }, mulberry32(seed))[0].items;
    const starts = build(['both']).map(i => i.tokens[0]);
    for (let i = 0; i < starts.length; i += 10) assert.equal(new Set(starts.slice(i, i + 10)).size, 10);
    assert.ok(starts.every((s, i) => s !== starts[i - 1]));
    const direct = build(['direct']);
    assert.equal(direct[0].tokens[0], direct[1].tokens[0]);
    assert.notEqual(direct[1].tokens[0], direct[2].tokens[0]);
    const mixed = build(topic.defaults.constructions);
    assert.ok(mixed.filter(i => text(i).startsWith('Ich möchte ')).length <= 3);
  }
});

test('a family-heavy deck still rotates in unrelated people without repeating the same relative', () => {
  const relatives = ['Bruder', 'Vater', 'Onkel', 'Cousin', 'Schwager', 'Neffe', 'Sohn', 'Großvater', 'Enkel']
    .map(word => ankiNote(word, { article: 'der', english: 'relative', headings: ['People', 'Social Relationships', 'Family'] }));
  vocab.useNotes(relatives);
  for (let seed = 1; seed <= 20; seed++) {
    const items = vocab.withNouns(() => topic.sentences({ ...topic.defaults, constructions: ['nouns'] }, 10, mulberry32(seed)).items);
    const used = items.flatMap(i => i.notes);
    assert.ok(used.length === 3 || used.length === 4);
    assert.equal(new Set(used).size, used.length);
    assert.ok(items.every((i, j) => !j || !i.notes.length || !items[j - 1].notes.length));
  }
});

test('reviewed paired roles use either gender, with correct oblique stems and no unlearnt notes', () => {
  const patient = ankiNote('Patient, die Patientin, Patienten', { article: 'der' });
  const unlearnt = ankiNote('Arzt, die Ärztin, Ärzte', { article: 'der', dueIn: null });
  vocab.useNotes([patient, unlearnt]);
  const seen = new Set();
  for (let seed = 1; seed <= 20; seed++) {
    const items = vocab.withNouns(() => topic.sentences({ ...topic.defaults, constructions: ['nouns'] }, 10, mulberry32(seed)).items);
    const roles = items.filter(i => i.notes.includes(patient));
    assert.equal(roles.length, 1);
    const answer = gaps(roles[0])[0].answer;
    assert.match(answer, /^(dem (?:\w+ )?Patienten|der (?:\w+ )?Patientin) /);
    seen.add(answer.split(' ')[0]);
    assert.ok(items.every(i => !i.notes.includes(unlearnt)));
  }
  assert.equal(seen.size, 2);
});

test('feedback follows the accepted answer and retains the original target for retries', () => {
  const solution = (item, value) => item.feedback(item, grade(item, [value]));
  const make = (key, noun) => topic.fixedItem(fixedPatterns.find(p => p.key === key), topic.thing(noun));
  const reform = make('diskutieren über + Akk', 'die Reform');
  const alt = solution(reform, '  die   reform ');
  assert.equal(text(alt), 'Wir haben lange die Reform diskutiert.');
  assert.match(alt.explain, /über die Reform.*also works/);
  assert.equal(text(reform), 'Wir haben lange über die Reform diskutiert.');
  assert.equal(text(solution(reform, 'der Reform')), text(reform));
  assert.match(solution(reform, 'über die Reform').explain, /Also valid here.*die Reform/);
  const course = make('teilnehmen an + Dat', 'der Kurs');
  assert.match(text(solution(course, 'an dem Kurs')), /an dem Kurs/);
  assert.match(solution(course, 'an dem Kurs').explain, /am Kurs/);
});
