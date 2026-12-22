// Run in a separate process. Only solved exercises go to stdout, never card data.
// node tools/audit-adjectives.js [seed] [--all] > out/adjective-review.csv
// --all samples one Full round per degree, including all supported cells.
'use strict';

const assert = require('node:assert/strict');
const path = require('node:path');
const { mulberry32, fakeStorage } = require('../test/helpers');

function audit(notes, root = path.resolve(__dirname, '..'), seed = 37, allDegrees = false) {
  const A = require(path.join(root, 'src/topics/adjectives'));
  const { NOUNS } = require(path.join(root, 'src/core/lexicon'));
  const V = require(path.join(root, 'src/core/vocab'));
  const { text, gaps, grade } = require(path.join(root, 'src/core/cloze'));
  V.useStorage(fakeStorage());
  V.useNotes(notes);
  const builtins = new Map(NOUNS.map(n => [n.lemma, n]));
  const learned = new Map(V.nouns.map(n => [n.lemma, n]));
  const review = [];
  const metrics = {};
  const start = Date.now() + 60000;
  for (const mode of ['quick', 'full']) {
    V.forget();
    const rnd = mulberry32(seed);
    const nouns = new Set();
    const firstTen = new Set();
    const sentences = new Set();
    let previous = new Set();
    let repeats = 0, overlap = 0, anki = 0, total = 0, dueWithinWeek = 0;
    for (let i = 0; i < 300; i++) {
      const items = A.buildRound({ ...A.defaults, mode }, rnd);
      assert.equal(items.length, mode === 'full' ? 48 : 12);
      const names = items.map(it => it.noun);
      repeats += names.length - new Set(names).size;
      overlap += names.filter(n => previous.has(n)).length;
      previous = new Set(names);
      for (const it of items) {
        total++;
        sentences.add(text(it));
        if (it.notes.length) {
          anki++;
          nouns.add(it.noun);
          if (i < 10) firstTen.add(it.noun);
          if (it.notes[0].dueIn <= 7) dueWithinWeek++;
        }
        if (!allDegrees && mode === 'full' && i < 5) review.push(it);
      }
      V.markShown(items.flatMap(it => it.notes), start + i);
    }
    metrics[mode] = { total, repeats, overlap, anki, dueWithinWeek, firstTen: firstTen.size, nouns: nouns.size, sentences: sentences.size };
  }
  const checked = {};
  const variety = {};
  const cells = { pos: 48, comp: 48, sup: 32, p1: 48, p2: 48, nom: 27 };
  for (const degree of A.DEGREES) {
    V.forget();
    const rnd = mulberry32(seed);
    const frames = new Map();
    checked[degree] = 0;
    for (let i = 0; i < 100; i++) {
      const items = A.buildRound({ ...A.defaults, mode: 'full', degrees: [degree] }, rnd);
      assert.equal(items.length, cells[degree], degree);
      assert.equal(new Set(items.map(it => [it.variant, it.gender, it.case].join('/'))).size, cells[degree], degree);
      if (allDegrees && i === 0) review.push(...items);
      for (const it of items) {
        frames.set(it.frame, (frames.get(it.frame) || 0) + 1);
        const sentence = text(it);
        assert.match(sentence, /^[A-ZÄÖÜ].+[.?!]$/);
        assert.doesNotMatch(sentence, /[{}|]|undefined|null|  /);
        const parts = gaps(it);
        const answers = parts.map(g => g.answer);
        assert.equal(parts.length, it.variant === 'strong' ? 1 : 2, sentence);
        assert.ok(grade(it, answers).every(g => g.ok), sentence);
        assert.ok(grade(it, parts.map(g => g.prefix + g.answer)).every(g => g.ok), sentence);
        assert.ok(grade(it, answers.map(a => a || '-')).every(g => g.ok), sentence);
        for (const alt of parts.at(-1).alts || []) {
          assert.ok(grade(it, [...answers.slice(0, -1), alt]).every(g => g.ok), sentence);
        }
        assert.ok(grade(it, answers.map(() => 'xxx')).every(g => !g.ok), sentence);
        const ci = A.CASES.indexOf(it.case);
        const ending = A.ADJ_ENDINGS[it.variant][it.gender][ci];
        assert.ok(answers.at(-1).endsWith(ending), sentence);
        const wrong = answers.at(-1).slice(0, -ending.length) + (ending === 'en' ? 'e' : 'en');
        assert.ok(!grade(it, [...answers.slice(0, -1), wrong]).at(-1).ok, sentence);
        if (it.det) {
          const table = it.variant === 'mixed' ? 'ein' : it.det === 'd' ? 'der' : 'dies';
          assert.equal(answers[0], A.DET_ENDINGS[table][it.gender][ci], sentence);
        }
        if (degree !== 'nom') {
          const noun = (it.notes.length ? learned : builtins).get(it.noun);
          const form = it.gender === 'pl' ? noun.pl : noun.sg;
          if (it.gender !== 'pl') assert.equal(noun.g, it.gender, sentence);
          assert.equal(it.tokens[it.tokens.indexOf(parts.at(-1)) + 2], form[ci], sentence);
        }
        checked[degree]++;
      }
      V.markShown(items.flatMap(it => it.notes), start + i);
    }
    const counts = [...frames.values()].sort((a, b) => b - a);
    variety[degree] = { frames: frames.size, topThree: counts.slice(0, 3).reduce((a, b) => a + b, 0) };
  }
  console.error(JSON.stringify({ seed, metrics, checked, variety }));
  console.log('sentence,case,gender,declension,' + (allDegrees ? 'degree,' : '') + 'rating,comment');
  for (const it of review) {
    const row = [JSON.stringify(text(it)), it.case, it.gender, it.variant];
    if (allDegrees) row.push(it.degree);
    console.log([...row, '', ''].join(','));
  }
}

if (require.main === module) {
  require('../anki').loadAnki().then(({ error, notes }) => {
    if (error || !notes?.length) throw new Error(error || 'No Anki notes available');
    const args = process.argv.slice(2);
    const seed = Number(args.find(a => a !== '--all') ?? 37);
    assert.ok(Number.isSafeInteger(seed), 'Expected an integer seed');
    audit(notes, undefined, seed, args.includes('--all'));
  });
}
module.exports = audit;
