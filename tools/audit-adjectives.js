// Run in a separate process. Only solved exercises go to stdout, never card data.
// node tools/audit-adjectives.js [seed] > out/adjective-review.csv
'use strict';

const assert = require('node:assert/strict');
const path = require('node:path');
const { mulberry32, fakeStorage } = require('../test/helpers');

function audit(notes, root = path.resolve(__dirname, '..'), seed = 37) {
  const A = require(path.join(root, 'src/topics/adjectives'));
  const V = require(path.join(root, 'src/core/vocab'));
  const { text, gaps, grade } = require(path.join(root, 'src/core/cloze'));
  V.useStorage(fakeStorage());
  V.useNotes(notes);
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
        if (mode === 'full' && i < 5) review.push(it);
      }
      V.markShown(items.flatMap(it => it.notes), start + i);
    }
    metrics[mode] = { total, repeats, overlap, anki, dueWithinWeek, firstTen: firstTen.size, nouns: nouns.size, sentences: sentences.size };
  }
  const checked = {};
  for (const degree of A.DEGREES) {
    V.forget();
    const rnd = mulberry32(41);
    checked[degree] = 0;
    for (let i = 0; i < 100; i++) {
      const items = A.buildRound({ ...A.defaults, mode: 'full', degrees: [degree] }, rnd);
      assert.ok(items.length);
      for (const it of items) {
        const sentence = text(it);
        assert.doesNotMatch(sentence, /[{}|]|undefined|null/);
        const answers = gaps(it).map(g => g.answer);
        assert.ok(grade(it, answers).every(g => g.ok), sentence);
        assert.ok(grade(it, answers.map(() => 'xxx')).every(g => !g.ok), sentence);
        const ending = A.ADJ_ENDINGS[it.variant][it.gender][A.CASES.indexOf(it.case)];
        assert.ok(answers.at(-1).endsWith(ending), sentence);
        checked[degree]++;
      }
    }
  }
  console.error(JSON.stringify({ seed, metrics, checked }));
  console.log('sentence,case,gender,declension,rating,comment');
  for (const it of review) console.log([JSON.stringify(text(it)), it.case, it.gender, it.variant, '', ''].join(','));
}

if (require.main === module) {
  require('../anki').loadAnki().then(({ error, notes }) => {
    if (error || !notes?.length) throw new Error(error || 'No Anki notes available');
    const seed = Number(process.argv[2] ?? 37);
    assert.ok(Number.isSafeInteger(seed), 'Expected an integer seed');
    audit(notes, undefined, seed);
  });
}
module.exports = audit;
