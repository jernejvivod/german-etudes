'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { registry, mulberry32, isolateStorage, ankiNote } = require('./helpers.js');
const { targets } = require('../src/core/decisions.js');
const { sentence, cell } = require('../src/core/mastery.js');
const { fromTable } = require('../src/core/questions.js');
const { grade, gaps, correction } = require('../src/core/cloze.js');
const P = require('../src/core/practice.js');

const topics = registry();
const byId = Object.fromEntries(topics.map(t => [t.id, t]));

test('focus regenerates exact decisions for every topic and never fills with unrelated exercises', t => {
  isolateStorage(t);
  const anki = byId.anki;
  anki.useNotes([ankiNote('Haus', { article: 'das', examples: [{ de: 'Das schöne Haus ist groß.', en: 'House' }] })]);
  for (const topic of topics) {
    const settings = P.allParts(topic, { ...topic.defaults, vocab: 'builtin' });
    const copy = structuredClone(settings);
    const rnd = mulberry32(4);
    const rows = new Map();
    const steps = topic.sessions.flatMap(session => session.build(settings, rnd));
    for (let i = 0; i < 5; i++) steps.push(topic.sentences(settings, 30, rnd));
    for (const step of steps.filter(step => step.type === 'drill')) {
      for (const item of step.items) {
        for (const d of targets(topic, item)) rows.set(d.id, d);
      }
    }
    assert.ok(rows.size, topic.id);
    for (const row of rows.values()) {
      const items = P.build([{ topic, settings }], [row], rnd);
      assert.ok(items.length >= 1 && items.length <= P.SIZE, row.id);
      assert.equal(new Set(items.map(P.signature)).size, items.length);
      for (const item of items) {
        assert.equal(item.topic, topic.id);
        assert.ok(targets(topic, item).some(d => d.id === row.id), row.id);
        assert.ok(grade(item, gaps(item).map(correction)).every(g => g.ok));
      }
    }
    assert.deepEqual(settings, copy);
  }
});

test('both fixed and round-specific table prompts can be practised after a shuffle', t => {
  isolateStorage(t);
  for (const topic of topics.filter(t => t.id !== 'anki')) {
    const settings = P.allParts(topic, { ...topic.defaults, vocab: 'builtin' });
    const rnd = mulberry32(27);
    const tables = topic.sessions.flatMap(s => s.build(settings, rnd)).filter(s => s.type === 'table');
    const original = tables.flatMap(step => fromTable(topic.id, step.table));
    const pool = P.tableCells(topic, settings, original.map(cell), rnd);
    for (const q of original) {
      const fresh = pool.get(q.id);
      assert.ok(fresh, q.id);
      assert.ok(fresh.hint && fresh.prompt && fresh.group);
      const accepted = [fresh.gap.answer, ...(fresh.gap.alts || [])];
      assert.ok(accepted.includes(q.gap.answer), q.id);
    }
  }
});

test('a second fully irregular verb retains its short du and er cells in focused practice', t => {
  isolateStorage(t);
  const topic = byId.verbforms;
  const pool = topic.irregularVerbs('builtin');
  const round = ['sein', 'haben'].map(inf => pool.find(v => v.inf === inf));
  const cells = fromTable(topic.id, topic.myVerbsTable(round))
    .filter(q => q.group === 'Präsens' && q.prompt.startsWith('haben'));
  assert.equal(cells.length, 2);
  const restored = P.build([{ topic, settings: topic.defaults }], cells.map(cell));
  assert.deepEqual(restored.map(q => q.gap.answer).sort(), ['hast', 'hat']);
});

test('changing a deck or narrowing a scope cannot silently practise a different decision', t => {
  isolateStorage(t);
  const { anki, verbrektion, adjectives } = byId;
  anki.useNotes([]);
  assert.deepEqual(P.build([{ topic: anki, settings: anki.defaults }],
    [sentence('anki', ['adj'], 'Anki-Sätze', 'Adjective ending')]), []);
  const help = sentence('verbrektion', ['direct', 'helfen.dat'], 'Direct objects', 'helfen + Dat');
  assert.deepEqual(P.sentences(verbrektion, { ...verbrektion.defaults, constructions: ['fixed'] }, help, 10), []);
  const strong = sentence('adjectives', ['adj', 'strong', 'dat', 'm'], 'strong', 'Dative masculine');
  assert.deepEqual(P.sentences(adjectives, { ...adjectives.defaults, degrees: ['sup'] }, strong, 10), []);
  assert.deepEqual(P.build([], [help]), []);
});

test('weak and neglected practice prioritises repeated errors and slow table cells with enough timing evidence', () => {
  const day = n => new Date(2026, 3, n, 12).getTime();
  const base = { topicId: 'nouns', correct: 12, count: 12, accuracy: 1, timed: 3, median: 1000, last: day(5) };
  const rows = [
    { ...base, id: 'strong' }, { ...base, id: 'slow', median: 1600 },
    { ...base, id: 'too few', timed: 2, median: 2600 }, { ...base, id: 'old', last: day(3) },
    { ...base, id: 'missed', timed: 0, correct: 4, accuracy: 4 / 12 },
    { ...base, id: 'one miss', timed: 0, correct: 0, count: 1, accuracy: 0 },
    { ...base, id: 'another topic', topicId: 'nominal', median: 1800 },
  ];
  const { weak, neglected, slow } = P.priorities(rows, day(10));
  assert.deepEqual(slow, new Set(['slow']));
  assert.deepEqual(neglected.map(r => r.id), ['old']);
  assert.deepEqual(P.select(weak, 'weak').map(r => r.id), ['missed', 'one miss', 'slow']);
});
