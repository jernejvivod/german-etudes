'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { registry, mulberry32, isolateStorage, ankiNote } = require('./helpers.js');
const daily = require('../src/core/daily.js');
const mastery = require('../src/core/mastery.js');
const adaptive = require('../src/core/adaptive.js');
const practice = require('../src/core/practice.js');
const decisions = require('../src/core/decisions.js');
const scope = require('../src/core/scope.js');
const cloze = require('../src/core/cloze.js');
const vocab = require('../src/core/vocab.js');

// Real generators over local fixtures, without reaching into the user's collection.
const topics = registry().map(t => ({ ...t, prepare: undefined }));
const byId = Object.fromEntries(topics.map(t => [t.id, t]));
const day = n => new Date(2026, 2, n, 11).getTime();
const now = day(30);
const attempt = (id, parts, ok, at = now) => mastery.record(mastery.sentence(id, parts, id, parts.join(' ')), ok, { at });

async function reviewFor(marked, clock = () => now) {
  for (const [id, parts] of Object.entries(marked)) daily.setMark(id, 'sentences', parts, day(1));
  const review = daily.reviewTopic(topics, clock);
  await review.prepare();
  assert.equal(review.validate(), null);
  return (length, seed, mode = 'adaptive') => vocab.withNouns(() =>
    review.sessions[0].build({ length, mode }, mulberry32(seed))[0]);
}

const counts = items => Object.fromEntries([...Map.groupBy(items, i => i.topic)].map(([k, v]) => [k, v.length]));

test('Adaptive starts balanced and ignores table history, unmarked parts and challenge-only decisions', async t => {
  isolateStorage(t);
  const generate = await reviewFor({
    nouns: { kinds: ['weak'] }, transformations: { kinds: ['wQuestions'] }, articles: { groups: ['jobs'] },
  });
  const balanced = generate(30, 2, 'balanced').items;
  const keys = items => items.map(practice.signature);
  assert.deepEqual(keys(generate(30, 2).items), keys(balanced));
  attempt('nouns', ['plural', 'dat'], false);
  attempt('transformations', ['tense'], false);
  attempt('articles', ['reference', 'der'], false);
  attempt('verbrektion', ['direct', 'helfen.dat'], false);
  mastery.record(mastery.cell({ id: '["nouns","Weak","der Herr","Dat"]' }), false);
  assert.deepEqual(keys(generate(30, 2).items), keys(balanced));
  attempt('articles', ['jobs', 'der'], false);
  assert.deepEqual(keys(generate(30, 2, 'balanced').items), keys(balanced));
  assert.deepEqual(counts(balanced), { nouns: 10, transformations: 10, articles: 10 });
  assert.equal(daily.doneToday('sentences', now), false);
});

test('with enough evidence the plan reserves weak, overdue, new and mastered slots in every preset', t => {
  isolateStorage(t);
  const topic = byId.verbrektion;
  const settings = { ...topic.defaults, constructions: ['fixed'] };
  const prompts = topic.sentences(settings, 50, mulberry32(4)).items;
  const targets = prompts.map(item => decisions.targets(topic, item)[0]);
  assert.equal(new Set(targets.map(d => d.id)).size, 50);
  targets.forEach((row, i) => {
    if (i < 25) mastery.record(row, false, { at: now });
    else if (i < 37) mastery.record(row, true, { at: day(23) });
    else if (i < 42) for (let j = 0; j < 20; j++) mastery.record(row, true, { at: day(11 + j) });
    else if (i === 42) for (let j = 0; j < 10; j++) mastery.record(row, true, { at: now });
  });
  const rows = mastery.list('sentences');
  const map = new Map(rows.map(r => [r.id, r]));
  for (const [count, weak, old, explore, mastered] of [[10, 5, 2, 2, 1], [30, 15, 7, 5, 3], [50, 25, 12, 8, 5]]) {
    const rnd = mulberry32(count);
    const [plan] = adaptive.plan([{ topic, settings, count }], count, rows, now, rnd);
    assert.equal(plan.targets.filter(r => r.accuracy === 0).length, weak);
    assert.equal(plan.targets.filter(r => r.last === day(23)).length, old);
    assert.equal(plan.explore, explore);
    assert.equal(plan.targets.filter(r => r.status === 'mastered').length, mastered);
    const items = adaptive.draw(plan, map, [], rnd);
    const actual = new Set(items.flatMap(item => decisions.targets(topic, item).map(d => d.id)));
    assert.equal(items.length, count);
    assert.ok(plan.targets.every(r => actual.has(r.id)), 'the selected decisions actually appear');
    assert.ok([...actual].some(id => !map.has(id)), 'new material still comes through');
  }
});

test('a rare weak decision can be drawn directly, without leaking another construction or starving new ones', async t => {
  isolateStorage(t);
  const generate = await reviewFor({ verbrektion: { constructions: ['direct'] } });
  for (let i = 0; i < 10; i++) attempt('verbrektion', ['direct', 'helfen.dat'], false);
  attempt('verbrektion', ['fixed', 'warten auf + Akk'], false);
  const before = mastery.list('sentences');
  const seen = new Set();
  for (let seed = 0; seed < 10; seed++) {
    const { items } = generate(10, seed);
    assert.ok(items.every(i => i.construction === 'direct'));
    assert.equal(items.length, 10);
    assert.ok(items.some(i => i.patternKey === 'helfen.dat'));
    assert.equal(new Set(items.map(practice.signature)).size, 10);
    for (const i of items) seen.add(i.patternKey);
  }
  assert.ok(seen.size > 20);
  assert.deepEqual(mastery.list('sentences'), before, 'generating a round cannot earn mastery');
});

test('even a one-topic review adapts when the usual mix already includes the weak tense', async t => {
  isolateStorage(t);
  const generate = await reviewFor({ passive: { kinds: ['werden'], tenses: ['praes', 'praet', 'perf'] } });
  for (let i = 0; i < 10; i++) attempt('passive', ['werden', 'perf'], i < 4);
  const balanced = generate(30, 2, 'balanced').items;
  const adaptive = generate(30, 2).items;
  assert.equal(balanced.filter(i => i.tense === 'perf').length, 10);
  assert.equal(adaptive.filter(i => i.tense === 'perf').length, 15);
  assert.equal(new Set(adaptive.map(practice.signature)).size, 30);
});

test('a narrow Long review reuses examples only after covering the whole group', async t => {
  isolateStorage(t);
  const generate = await reviewFor({ articles: { groups: ['jobs'] } });
  attempt('articles', ['jobs', 'zero'], false);
  const keys = generate(50, 1).items.map(practice.signature);
  assert.equal(keys.length, 50);
  assert.equal(new Set(keys.slice(0, 30)).size, 30);
  assert.equal(new Set(keys.slice(30)).size, 20);
  assert.notEqual(keys[29], keys[30]);
});

test('a tiny Anki window yields spare slots to other topics and never repeats or widens the window', async t => {
  isolateStorage(t);
  const { anki } = byId;
  anki.useNotes([ankiNote('Haus', { article: 'das', examples: [{ de: 'Das schöne Haus ist groß.', en: 'House' }] }),
    ankiNote('Tisch', { article: 'der', dueIn: 12, examples: [{ de: 'Der alte Tisch ist groß.', en: 'Table' }] })]);
  t.after(() => anki.useNotes([]));
  const generate = await reviewFor({ anki: {}, nouns: { kinds: ['genitive'] }, articles: { groups: ['jobs'] } });
  attempt('anki', ['adj'], false);
  attempt('anki', ['det'], false);
  for (const mode of ['balanced', 'adaptive']) {
    const { items } = generate(50, 2, mode);
    assert.equal(items.length, 50);
    assert.deepEqual(items.filter(i => i.topic === 'anki').map(i => i.notes[0].id), ['Haus']);
    assert.ok(items.every(i => i.topic !== 'nouns' || i.kind === 'genitive'));
  }
  daily.setMark('nouns', 'sentences', null);
  daily.setMark('articles', 'sentences', null);
  const alone = await reviewFor({ anki: {} });
  assert.equal(alone(50, 1).items.length, 1);
});

test('short rounds rotate, while longer ones cover every topic even with repeated errors in a single area', async t => {
  isolateStorage(t);
  byId.anki.useNotes([ankiNote('Haus', { article: 'das', examples: [{ de: 'Das schöne Haus ist groß.', en: 'House' }] })]);
  t.after(() => byId.anki.useNotes([]));
  const marked = Object.fromEntries(topics.map(topic => [topic.id,
    Object.fromEntries(scope.partGroups(topic, 'sentences').map(o => [o.key, scope.choiceValues(o)]))]));
  let today = now;
  const generate = await reviewFor(marked, () => today);
  const before = daily.marks();
  for (const i of byId.verbrektion.sentences(byId.verbrektion.defaults, 50, mulberry32(18)).items) {
    mastery.record(decisions.targets(byId.verbrektion, i)[0], false, { at: now });
  }
  const short = new Set();
  const discoveries = new Set();
  for (let n = 0; n < 16; n++) {
    const size = n < 2 ? 10 : n % 2 ? 30 : 50;
    const step = generate(size, n);
    assert.equal(step.items.length, size);
    assert.equal(Object.keys(counts(step.items)).length, Math.min(topics.length, size));
    const reserved = new Set(step.items.filter(i => ['passive', 'nominal'].includes(i.topic)).map(i => i.verb || i.key));
    for (const item of step.items) {
      if (size === 10) short.add(item.topic);
      if (item.topic === 'transformations') assert.ok(!reserved.has(item.key));
      const topic = byId[item.topic];
      const grades = cloze.grade(item, cloze.gaps(item).map(cloze.correction));
      assert.ok(grades.every(g => g.ok), topic.id);
      if (topic.id === 'verbrektion') for (const g of grades) g.ok = false;
      for (const d of decisions.targets(topic, item)) discoveries.add(d.id);
      decisions.record(topic, item, grades, today);
      step.onChecked(item);
    }
    assert.equal(daily.doneToday('sentences', today), false);
    step.onDone();
    assert.equal(daily.doneToday('sentences', today), true);
    today = day(31 + n);
  }
  assert.equal(short.size, topics.length);
  assert.ok(discoveries.size > 100);
  assert.deepEqual(daily.marks(), before);
});
