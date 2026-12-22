'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const contexts = require('../src/core/adjective-contexts.js');
const G = require('../src/topics/adjectives.js');
const lexicon = require('../src/core/lexicon.js');
const { fillTemplate, gaps, grade, text } = require('../src/core/cloze.js');
const V = require('../src/core/vocab.js');
const { mulberry32, findItem, isolateStorage, ankiNote } = require('./helpers.js');

test('every case × gender × variant has nouns and frames', () => {
  for (const v of G.VARIANTS) {
    for (const g of G.GENDERS) {
      const pool = G.nounPool(v, g);
      assert.ok(pool.length > 0, `${v}/${g} has no nouns`);
      for (const c of G.CASES) {
        assert.ok(G.nounPool(v, g, 'builtin', c).length > 0, `${v}/${g}/${c} has no noun with a frame and determiner`);
        for (const noun of pool) {
          assert.ok(contexts.frames(noun, c, g === 'pl', 'pos').length, `no ${c} frame for ${noun.cat}`);
        }
      }
    }
  }
});

test('generated items use the table endings and contain no placeholders', () => {
  const rnd = mulberry32(42);
  for (let i = 0; i < 300; i++) {
    for (const v of G.VARIANTS) {
      for (const g of G.GENDERS) {
        for (const c of G.CASES) {
          const item = G.buildItem(v, g, c, rnd);
          const adj = gaps(item).find((x) => x.slot === 'adj');
          assert.equal(adj.answer, G.ADJ_ENDINGS[v][g][G.CASES.indexOf(c)]);
          assert.equal(gaps(item).length, v === 'strong' ? 1 : 2);
          assert.doesNotMatch(text(item), /[{}|]|undefined|null/);
          assert.match(text(item), /^[A-ZÄÖÜ]/, text(item));
        }
      }
    }
  }
});

test('every noun has adjectives', () => {
  for (const v of G.VARIANTS) for (const g of G.GENDERS) for (const noun of G.nounPool(v, g)) {
    assert.ok(G.adjectivesFor(noun).length > 0, noun.lemma);
  }
});

test('ein / jed- never precede a mass noun', () => {
  const rnd = mulberry32(9);
  for (let i = 0; i < 2000; i++) {
    for (const v of ['weak', 'mixed']) for (const g of ['m', 'f', 'n']) {
      const item = G.buildItem(v, g, 'acc', rnd);
      const noun = G.nounPool('strong', g).find((n) => n.lemma === item.noun);
      if (noun) assert.ok(!['ein', 'jed'].includes(item.det), `${item.det} ${item.noun}`);
    }
  }
});


test('strong singular uses only mass nouns, plural only countable nouns', () => {
  for (const g of ['m', 'f', 'n']) assert.ok(G.nounPool('strong', g).every((n) => n.mass));
  for (const v of G.VARIANTS) assert.ok(G.nounPool(v, 'pl').every((n) => n.pl));
});

test('known sentences', () => {
  // Fix the random choices by searching for a specific noun.
  const find = (v, g, c, lemma) =>
    findItem((rnd) => G.buildItem(v, g, c, rnd), (item) => item.noun === lemma && [null, 'd', 'ein'].includes(item.det));
  assert.match(text(find('weak', 'm', 'dat', 'Student')), /\b(dem|diesem|jedem) \w+en Studenten\b/i);
  assert.match(text(find('mixed', 'n', 'nom', 'Buch')), /\bein \w+es Buch\b/i);
  assert.match(text(find('strong', 'n', 'gen', 'Wetter')), /\b\w+en Wetters\b/);
  assert.match(text(find('strong', 'pl', 'dat', 'Kind')), /\b\w+en Kindern\b/);
});


test('rounds', () => {
  const rnd = mulberry32(7);
  const quick = G.buildRound({ mode: 'quick' }, rnd);
  assert.equal(quick.length, 12);
  for (const v of G.VARIANTS) {
    const ofV = quick.filter((i) => i.variant === v);
    assert.deepEqual(ofV.map((i) => i.case).sort(), [...G.CASES].sort());
    assert.deepEqual(ofV.map((i) => i.gender).sort(), [...G.GENDERS].sort());
  }
  assert.equal(G.buildRound({ mode: 'full' }, rnd).length, 48);
  const grouped = G.buildRound({ mode: 'full', order: 'grouped' }, rnd).map((i) => i.variant);
  assert.deepEqual(grouped, G.VARIANTS.flatMap((v) => Array(16).fill(v)));
});

test('a full round with only built-in vocabulary saves enough nouns for strong singular cells', t => {
  isolateStorage(t);
  t.after(() => V.useNotes([]));
  V.useNotes([]);
  for (const vocab of ['builtin', 'anki']) {
    const rnd = mulberry32(37);
    for (let i = 0; i < 30; i++) {
      const round = G.buildRound({ mode: 'full', vocab }, rnd);
      assert.equal(new Set(round.map(item => item.noun)).size, 48, vocab + ' round ' + i);
    }
  }
});

test('explanations exist for every cell', () => {
  const rnd = mulberry32(3);
  for (const v of G.VARIANTS) for (const g of G.GENDERS) for (const c of G.CASES) {
    assert.ok(G.explain(G.buildItem(v, g, c, rnd)).length > 10);
  }
});

test('mixed endings = strong where the ein-word has no ending, weak elsewhere', () => {
  for (const g of G.GENDERS) G.CASES.forEach((c, ci) => {
    const source = G.DET_ENDINGS.ein[g][ci] === '' ? 'strong' : 'weak';
    assert.equal(G.ADJ_ENDINGS.mixed[g][ci], G.ADJ_ENDINGS[source][g][ci], `${g}/${c}`);
  });
});

test('session: sentences, then the endings table', () => {
  const rnd = mulberry32(11);
  const [start, tablesOnly] = G.sessions;
  const steps = start.build(G.defaults, rnd);
  assert.deepEqual(steps.map((x) => x.type), ['drill', 'table']);
  assert.ok(steps[0].items.every((i) => i.tags.length === 3 && i.explain));
  const table = steps[1].table;
  assert.equal(table.blocks.length, 3);
  assert.deepEqual(table.blocks[0].answers[0], ['er', 'en', 'em', 'en']);
  assert.deepEqual(tablesOnly.build(G.defaults).map((x) => x.type), ['table']);
  assert.equal(start.build({ ...G.defaults, hints: false }, rnd)[0].hideTags, true);
});

test('kein only where the frame takes it, jeder never pointing at one thing, no definite article on qualities', () => {
  const rnd = mulberry32(7);
  for (let i = 0; i < 200; i++) {
    for (const g of G.GENDERS) {
      for (const c of G.CASES) {
        const mixed = G.buildItem('mixed', g, c, rnd);
        const frameOf = item => G.framesFor(item.variant, g, c, G.nounPool(item.variant, g).find(n => n.lemma === item.noun))
          .find(f => f.t === item.frame);
        const frame = frameOf(mixed);
        if (mixed.det === 'kein') assert.ok(frame.kein, text(mixed));
        const weak = G.buildItem('weak', g, c, rnd);
        if (weak.det === 'jed') assert.ok(!frameOf(weak).no?.includes('jed'), text(weak));
      }
    }
  }
  for (const g of G.GENDERS) assert.ok(!G.nounPool('weak', g, 'builtin').some((n) => n.cat === 'quality'));
});


test('comparative and superlative: the whole adjective from its basic form, the superlative only after der or a possessive', () => {
  const rnd = mulberry32(13);
  for (let i = 0; i < 40; i++) {
    for (const g of G.GENDERS) for (const c of G.CASES) {
      for (const v of G.VARIANTS) {
        const comp = G.buildItem(v, g, c, rnd, [], 'builtin', 'comp');
        const adj = gaps(comp).find((x) => x.slot === 'adj');
        assert.equal(adj.prefix, '');
        // Lower-cased: a sentence can start with the adjective ("Kälteres Wetter …").
        assert.equal(adj.placeholder.toLowerCase(), comp.adj);
        assert.equal(adj.answer.toLowerCase(), lexicon.degreeStems(comp.adj, 'comp')[0] + G.ADJ_ENDINGS[v][g][G.CASES.indexOf(c)]);
      }
      for (const v of ['weak', 'mixed']) {
        const sup = G.buildItem(v, g, c, rnd, [], 'builtin', 'sup');
        assert.ok(sup.det === 'd' || ['mein', 'dein', 'sein', 'ihr', 'unser'].includes(sup.det), text(sup));
      }
    }
  }
  assert.throws(() => G.buildItem('strong', 'm', 'nom', rnd, [], 'builtin', 'sup'));
  assert.equal(gaps(G.buildItem('weak', 'm', 'dat', () => 0.5, [], 'builtin', 'sup')).find((x) => x.slot === 'adj').answer.slice(-2), 'en');
});

test('degree rounds: degrees rotate, superlative-only rounds skip the strong endings, the forms table comes first', () => {
  const rnd = mulberry32(17);
  const both = G.buildRound({ mode: 'full', degrees: ['comp', 'sup'] }, rnd);
  assert.equal(both.length, 48);
  assert.ok(both.filter((i) => i.variant === 'strong').every((i) => i.degree === 'comp'));
  assert.ok(both.some((i) => i.degree === 'sup'));
  const sup = G.buildRound({ mode: 'quick', degrees: ['sup'] }, rnd);
  assert.deepEqual([...new Set(sup.map((i) => i.variant))].sort(), ['mixed', 'weak']);
  const steps = G.sessions[0].build({ ...G.defaults, degrees: ['pos', 'comp'] }, rnd);
  assert.deepEqual(steps.map((s) => s.type), ['table', 'drill', 'table']);
  const block = steps[0].table.blocks[0];
  block.rows.forEach((a, r) => {
    assert.deepEqual(block.answers[0][r], lexicon.degreeStems(a, 'comp'));
    assert.match(block.answers[1][r][0], /^am \S+en$/);
  });
  assert.equal(lexicon.degreeStems('gut', 'sup')[0], 'best');
});

test('participles: every cell has a noun, the answer is the participle with the ending, no frame clashes', () => {
  const rnd = mulberry32(23);
  for (const d of ['p1', 'p2']) for (const v of G.VARIANTS) for (const g of G.GENDERS) for (const c of G.CASES) {
    assert.ok(G.nounPool(v, g, 'builtin', c, d).length, `${d} ${v}/${g}/${c} has no noun`);
    for (let i = 0; i < 20; i++) {
      const item = G.buildItem(v, g, c, rnd, [], 'builtin', d);
      const noun = lexicon.NOUNS.find(n => n.lemma === item.noun);
      const p = G.wordsFor(noun, d, g === 'pl').find(x => x.inf === item.adj);
      assert.ok(p, `${item.adj} in "${item.frame}"`);
      assert.ok(contexts.participleFrames(p.context, c, noun, v).some(f => f.t === item.frame), text(item));
      const adj = gaps(item).find((x) => x.slot === 'adj');
      assert.equal(adj.answer.toLowerCase(), p.stems[0] + G.ADJ_ENDINGS[v][g][G.CASES.indexOf(c)]);
      assert.equal(adj.placeholder, p.inf);
      if (item.ext) assert.ok(text(item).toLowerCase().includes(`${item.ext} ${adj.answer}`.toLowerCase()), text(item));
    }
  }
  const sleeping = G.buildItem('weak', 'm', 'nom', () => 0, [], 'builtin', 'p1');
  assert.match(G.explain(sleeping), /Partizip I: the infinitive \+ d/);
});

test('participle rounds: the participles table comes first, with both participles', () => {
  const steps = G.sessions[0].build({ ...G.defaults, degrees: ['p1', 'p2'] }, mulberry32(5));
  assert.deepEqual(steps.map((s) => s.label), ['Partizipien', 'Sentences', 'Endings table']);
  const block = steps[0].table.blocks[0];
  assert.ok(block.rows.length > 0);
  const r = block.rows.indexOf('verletzen');
  if (r >= 0) assert.deepEqual([block.answers[0][r], block.answers[1][r]], [['verletzend'], ['verletzt']]);
  assert.match(steps[1].hint, /Partizip/);
});

test('nominalised adjectives: people only, the adjective ending on a capitalized stem, no neuter or strong singular', () => {
  const rnd = mulberry32(71);
  for (const v of G.VARIANTS) for (const g of ['m', 'f', 'pl']) for (const c of G.CASES) {
    if (v === 'strong' && (g !== 'pl' || c === 'gen')) {
      assert.throws(() => G.buildItem(v, g, c, rnd, [], 'builtin', 'nom'));
      continue;
    }
    for (let i = 0; i < 10; i++) {
      const it = G.buildItem(v, g, c, rnd, [], 'builtin', 'nom');
      const adj = gaps(it).find((x) => x.slot === 'adj');
      assert.match(adj.prefix, /^[A-ZÄÖÜ]/);
      assert.equal(adj.answer, G.ADJ_ENDINGS[v][g][G.CASES.indexOf(c)]);
      assert.ok(it.prompt.text);
    }
  }
  const round = G.buildRound({ mode: 'quick', degrees: ['nom'] }, rnd);
  assert.ok(round.length >= 10 && round.every((i) => i.gender !== 'n'));
  const mixed = G.buildRound({ mode: 'full', degrees: ['pos', 'nom'] }, rnd);
  assert.equal(mixed.length, 48);
});

// A deck card for a person in m/f with the same word for both: "Verwandte, die Verwandte".
const nominalCard = (word, fields) => ankiNote(`${word}, die ${word}`, { pos: 'n m/f', ...fields });
// The weak masculine nominative 'nom' items of n draws.
const nomItems = (n, rnd) => Array.from({ length: n }, () => G.buildItem('weak', 'm', 'nom', rnd, [], 'anki', 'nom'));

test('nominalised adjectives from the deck: same word for both genders, with its card, not der Vorfahre / die Vorfahrin', (t) => {
  t.after(() => V.useNotes([]));
  const notes = [nominalCard('Verwandte'), ankiNote('Vorfahre, die Vorfahrin', { pos: 'n m/f' }), ankiNote('Erwachsene, die Erwachsene, Erwachsenen', { pos: 'n m/f' })];
  V.useNotes(notes);
  assert.deepEqual(V.nominals.map((x) => x.stem), ['Verwandt', 'Erwachsen']);
  assert.deepEqual(V.nominals.map((x) => x.note), [notes[0], notes[2]]);
  // Two cards for one stem: one entry, with the hardest card.
  const hard = nominalCard('Verwandte', { id: 'hard', lapses: 3 });
  V.useNotes([nominalCard('Verwandte', { id: 'easy' }), hard]);
  assert.deepEqual(V.nominals, [{ stem: 'Verwandt', note: hard }]);
});

test('nominalised adjectives from the deck name their card, the built-in ones join where few are learnt', (t) => {
  isolateStorage(t);
  t.after(() => V.useNotes([]));
  const notes = [nominalCard('Verwandte'), nominalCard('Abgeordnete')];
  V.useNotes(notes);
  const byStem = { Verwandt: [notes[0]], Abgeordnet: [notes[1]] };
  const rnd = mulberry32(73);
  const items = [...G.buildRound({ mode: 'full', vocab: 'anki', degrees: ['nom'] }, rnd), ...nomItems(100, rnd)];
  // Verwandt is a built-in one too: always the deck's.
  for (const it of items) assert.deepEqual(it.notes, byStem[it.noun] || [], it.noun);
  assert.ok(items.some((it) => it.noun === 'Abgeordnet') && items.some((it) => it.noun === 'Verwandt'));
  assert.ok(items.some((it) => !it.notes.length), 'no built-in nominalised adjective');
  for (const it of G.buildRound({ mode: 'full', vocab: 'builtin', degrees: ['nom'] }, rnd)) assert.deepEqual(it.notes, []);
});

test('nominalised adjectives from the deck: the due and hard ones most often, less right after they were shown', (t) => {
  isolateStorage(t);
  t.after(() => V.useNotes([]));
  const hard = nominalCard('Abgeordnete', { lapses: 3 });
  V.useNotes([hard, nominalCard('Vorgesetzte'), nominalCard('Gefangene', { dueIn: 60 })]);
  const counts = (seed) => {
    const count = { Abgeordnet: 0, Vorgesetzt: 0, Gefangen: 0 };
    for (const it of nomItems(300, mulberry32(seed))) if (it.noun in count) count[it.noun]++;
    return count;
  };
  const before = counts(74);
  // Among three deck words one gets at most twice its even share of their picks (vocab's MAX_SHARE).
  assert.ok(before.Abgeordnet > before.Vorgesetzt && before.Abgeordnet > 10 * before.Gefangen, JSON.stringify(before));
  V.markShown([hard]);
  const after = counts(74);
  assert.ok(after.Abgeordnet < 0.6 * before.Abgeordnet && after.Abgeordnet < after.Vorgesetzt, JSON.stringify(after));
});

test('nominalised adjectives: from eight learnt ones the built-in ones drop out', (t) => {
  isolateStorage(t);
  t.after(() => V.useNotes([]));
  V.useNotes(['Abgeordnete', 'Vorgesetzte', 'Gefangene', 'Geliebte', 'Obdachlose', 'Tote', 'Kranke', 'Jugendliche'].map((w) => nominalCard(w)));
  for (const it of nomItems(100, mulberry32(75))) assert.equal(it.notes.length, 1, it.noun);
});

test('a full round of nominalised adjectives has no repeated cells', () => {
  const round = G.buildRound({ mode: 'full', degrees: ['nom'] }, mulberry32(72));
  const cells = round.map((i) => `${i.variant} ${i.gender} ${i.case}`);
  assert.equal(new Set(cells).size, cells.length);
});

test('Notiz keeps the learnt card, meaning and genitive ending in drills and both cue sizes', (t) => {
  isolateStorage(t);
  t.after(() => V.useNotes([]));
  const card = ankiNote('Notiz, Notizen', { article: 'die', english: 'note', headings: ['Career', 'Office Activities and Equipment'] });
  V.useNotes([card]);
  const item = G.buildItem('mixed', 'f', 'gen', () => 0, [], 'anki');
  assert.equal(text(item), 'Der Inhalt einer kurzen Notiz blieb geheim.');
  assert.deepEqual(item.notes, [card]);
  const noun = V.nouns[0];
  assert.ok(!G.wordsFor(noun, 'p2').some(w => w.inf === 'kaufen'));
  assert.ok(!G.adjectivesFor(noun).includes('weiß'));
  for (const c of G.CASES) {
    for (const f of G.framesFor('mixed', 'f', c, noun)) assert.doesNotMatch(f.t, /Preis|kauf/);
  }
  const table = G.table(G.defaults).table;
  const cell = require('../src/core/questions').fromTable('adjectives', table)
    .find(q => q.group === 'mixed' && q.r === 3 && q.c === 1);
  const cue = compact => require('../src/core/cues').adapt(G, table, G.defaults, 'hybrid', cell, () => 0, compact);
  assert.equal(cue(true).prompt, 'der Inhalt einer kurz___ Notiz');
  assert.equal(cue(false).prompt, 'Der Inhalt einer kurz___ Notiz blieb geheim.');
  assert.equal(cue(true).correction, '-en');
  assert.equal(cue(false).gap.answer, 'en');
});

test('reviewed meanings distinguish materials, documents and vehicles, with neutral frames for new things', () => {
  const paper = { lemma: 'Papier', cat: 'thing' };
  assert.ok(G.adjectivesFor(paper).includes('weiß'));
  assert.ok(G.adjectivesFor(paper, 'pos', true).includes('vertraulich'));
  assert.ok(!G.adjectivesFor(paper, 'pos', true).includes('weiß'));
  const frames = lemma => contexts.frames({ lemma, cat: 'thing' }, 'gen', false, 'pos').map(f => f.t);
  assert.ok(frames('Motorrad').some(t => t.includes('Preis')));
  assert.deepEqual(frames('Fernrohr'), ['Ein Foto {0} liegt vor.']);
  for (const [lemma, entry] of contexts.entries) {
    assert.ok(entry.preferred.length && entry.acceptable.length, lemma);
    for (const c of G.CASES) for (const f of contexts.frames({ lemma }, c, false, 'pos')) {
      assert.equal(f.t.split('{0}').length, 2, lemma);
    }
  }
});

test('genitive frames use one voice or handle per person or brush', () => {
  function sentences(lemma, plural, phrase) {
    return contexts.frames({ lemma }, 'gen', plural, 'pos', 'weak')
      .map(f => text({ tokens: fillTemplate(f.t, [[phrase]], plural) }));
  }
  assert.ok(sentences('Bruder', false, 'des jungen Bruders').includes('Die Stimme des jungen Bruders erkenne ich sofort.'));
  assert.ok(sentences('Bruder', true, 'der jungen Brüder').includes('Die Stimmen der jungen Brüder erkenne ich sofort.'));
  assert.ok(sentences('Haarbürste', true, 'der neuen Haarbürsten').includes('Die Griffe der neuen Haarbürsten sind aus Kunststoff.'));
});

test('bare plural family roles get general contexts while identified relatives can still visit', () => {
  const frames = variant => G.framesFor(variant, 'pl', 'acc', { lemma: 'Onkel', cat: 'person', own: true }).map(f => f.t);
  assert.ok(frames('mixed').includes('Wir besuchen {0} am Sonntag.'));
  assert.ok(frames('strong').length);
  assert.ok(frames('strong').every(t => !t.includes('besuchen')));
  const mother = { lemma: 'Mutter', cat: 'person', family: true, onlyOne: true };
  assert.ok(G.adjectivesFor(mother, 'pos', false).includes('lieb'));
  assert.ok(!G.adjectivesFor(mother, 'pos', true).includes('lieb'));
  assert.ok(G.framesFor('weak', 'pl', 'acc', mother).every(f => !f.t.includes('besuchen')));
  assert.ok(G.framesFor('weak', 'f', 'acc', mother).some(f => f.t.includes('besuchen')));
  const uncle = { lemma: 'Onkel', cat: 'person', family: true };
  for (const [degree, verb] of [['p1', 'warten'], ['p2', 'einladen']]) {
    const admits = (n, v) => G.framesFor(v, 'pl', 'acc', n, degree).some(f => f.part.inf === verb);
    assert.ok(admits(mother, 'strong'));
    assert.equal(G.framesFor('strong', 'pl', 'acc', uncle, degree).length, 0);
    assert.ok(admits(uncle, 'weak'));
  }
});

test('one shoe can be tried on, but wearing shoes calls for a pair', () => {
  const wearing = gender => G.framesFor('weak', gender, 'acc', { lemma: 'Sandale', cat: 'thing' })
    .some(f => f.t === 'Sie trägt {0}.');
  assert.equal(wearing('f'), false);
  assert.equal(wearing('pl'), true);
});

test('participles match the activity, including the case of the noun phrase', () => {
  const rnd = mulberry32(4189);
  const verbs = new Set();
  for (const degree of ['p1', 'p2']) for (let i = 0; i < 12; i++) {
    for (const item of G.buildRound({ mode: 'full', degrees: [degree] }, rnd)) {
      const sentence = text(item);
      verbs.add(item.adj);
      assert.doesNotMatch(sentence, /Die Kamera folgt|im Film|auf dem Foto|Foto .* ist gelungen|Foto .* liegt vor/);
      if (item.adj === 'schlafen' && item.case === 'acc') assert.match(sentence, /wecken|weckt|stören|stört/);
      if (item.adj === 'verletzen' && item.case === 'dat') assert.match(sentence, /hilft|helfen|kümmert|beistehen/i);
      if (item.adj === 'kaufen') assert.ok(item.ext, sentence);
    }
  }
  for (const inf of ['schlafen', 'verletzen', 'kaufen', 'warten', 'parken']) assert.ok(verbs.has(inf), inf);
});

test('choose comparisons and participles appropriate to the noun and its meaning', t => {
  isolateStorage(t);
  t.after(() => V.useNotes([]));
  const care = ['Body and Health', 'Personal Hygiene'];
  const family = ['People', 'Social Relationships', 'Family'];
  V.useNotes([
    ankiNote('Zahnpasta, Zahnpasten', { article: 'die', english: 'toothpaste', headings: care }),
    ankiNote('Mutter, Mütter', { article: 'die', english: 'mother', headings: family }),
    ankiNote('Bruder, Brüder', { article: 'der', english: 'brother', headings: family }),
    ankiNote('Kontaktlinse', { article: 'die', english: 'contact lens', headings: ['People', 'Looks', 'Accessories'] }),
    ankiNote('Maus, Mäuse', { article: 'die', english: 'mouse', headings: ['Communication and Media', 'Computer and Multimedia'] }),
  ]);
  const [paste, mother, brother, lens, mouse] = V.nouns;
  assert.ok(G.adjectivesFor(paste).includes('mild'));
  assert.ok(!G.adjectivesFor(mother, 'sup').includes('nett'));
  assert.ok(G.adjectivesFor(brother, 'comp').includes('jung'));
  assert.ok(!G.wordsFor(lens, 'p2').some(w => w.inf === 'stehlen'));
  assert.ok(G.framesFor('mixed', 'f', 'acc', mouse).every(f => !f.t.includes('beobachten')));
  const frames = (n, c) => G.framesFor('weak', 'f', c, n).map(f => f.t).join(' ');
  assert.match(frames(paste, 'dat'), /Zähne/);
  assert.doesNotMatch(frames(lens, 'gen'), /Foto/);
  assert.doesNotMatch(frames(mouse, 'nom'), /Garten/);
});

test('the whole sentence stays idiomatic when the noun changes sense in the plural', () => {
  const paper = { lemma: 'Papier', cat: 'thing', mass: true };
  const options = g => G.framesFor('weak', g, 'acc', paper).map(f => f.t);
  assert.ok(options('pl').some(f => /liest|prüft|sortiert/.test(f)));
  assert.ok(options('n').every(f => !/liest|prüft|sortiert/.test(f)));
  assert.ok(G.wordsFor(paper, 'p2').some(w => w.inf === 'kaufen'));
  assert.ok(!G.wordsFor(paper, 'p2', true).some(w => w.inf === 'kaufen'));
  assert.ok(G.framesFor('strong', 'n', 'gen', paper).every(f => !f.t.includes('Rückseite')));
  assert.ok(G.framesFor('weak', 'n', 'gen', { lemma: 'Blatt', cat: 'thing' }).some(f => f.t.includes('Rückseite')));
  const soup = { lemma: 'Suppe', cat: 'food' };
  const plural = G.framesFor('weak', 'pl', 'nom', soup);
  assert.ok(plural.every(f => !/\bschmeckt\b(?!\|)/.test(f.t)));
  const render = (frame, phrase, pl) => text({ tokens: fillTemplate(frame.t, [[phrase]], pl) });
  assert.equal(render(plural[0], 'Die heißen Suppen', true), 'Die heißen Suppen wärmen uns auf.');
  assert.equal(render(plural[0], 'Die heiße Suppe', false), 'Die heiße Suppe wärmt uns auf.');
});

test('every reviewed comparison has both stems and every participle has a sentence for each case', () => {
  for (const [lemma, entry] of contexts.entries) {
    for (const a of entry.comparison || []) {
      for (const d of ['comp', 'sup']) assert.ok(lexicon.degreeStems(a, d).length, lemma + ' ' + a);
    }
  }
  for (const part of G.PARTICIPLES) for (const c of G.CASES) {
    const frames = contexts.participleFrames(part.context, c, {}, 'weak');
    assert.ok(frames.length, part.inf);
    for (const { t } of frames) {
      assert.equal(t.split('{0}').length, 2, t);
      for (const plural of [false, true]) {
        const sentence = text({ tokens: fillTemplate(t, [['TEST']], plural) });
        assert.doesNotMatch(sentence, /[{}|]|undefined|null/);
      }
    }
  }
});

test('prefer a fresh frame for the same card and reuse a compatible one when exhausted', t => {
  isolateStorage(t);
  t.after(() => V.useNotes([]));
  const card = ankiNote('Notiz, Notizen', { article: 'die', english: 'note', headings: ['Career', 'Office Activities and Equipment'] });
  V.useNotes([card]);
  const used = new Set();
  const draw = () => G.buildItem('mixed', 'f', 'gen', () => 0, [], 'anki', 'pos', used);
  const choices = G.framesFor('mixed', 'f', 'gen', V.nouns[0]);
  assert.ok(choices.length > 1);
  for (const { t } of choices) {
    const item = draw();
    assert.deepEqual(item.notes, [card]);
    assert.equal(item.frame, t);
  }
  assert.equal(draw().frame, choices[0].t);
});

test('comparisons keep their context, grading and accepted alternative spellings', () => {
  const item = findItem(rnd => G.buildItem('weak', 'n', 'nom', rnd, [], 'builtin', 'sup'), i => i.adj === 'neu');
  for (const answer of ['neueste', 'neuste']) assert.ok(grade(item, ['das', answer]).every(g => g.ok));
  assert.ok(!grade(item, ['das', 'neuesten'])[1].ok);
  const shirt = { lemma: 'Hemd', cat: 'thing', own: true };
  assert.ok(G.framesFor('mixed', 'n', 'acc', shirt, 'comp').some(f => f.t.includes('bevorzuge')));
  const pencil = { lemma: 'Bleistift', cat: 'thing', own: true };
  assert.ok(G.framesFor('weak', 'm', 'dat', pencil).some(f => f.t.includes('zeichne')));
  assert.ok(!G.framesFor('mixed', 'm', 'nom', pencil, 'sup').length);
});

test('personal care, paperwork and clothing get distinct past participles', () => {
  const verbs = lemma => G.wordsFor({ lemma, cat: 'thing' }, 'p2').map(x => x.inf);
  assert.ok(verbs('Nachthemd').includes('waschen'));
  assert.ok(!verbs('Nachthemd').includes('stehlen'));
  assert.ok(verbs('Notiz').includes('falten'));
  assert.deepEqual(verbs('Kontaktlinse'), ['reinigen']);
  assert.ok(!verbs('Bahn').includes('parken'));
  assert.ok(verbs('Motorrad').includes('parken'));
});

test('looking for the owner of a found item never names its owner in a possessive', () => {
  const bag = { lemma: 'Tasche', cat: 'thing', own: true };
  const options = (variant, gender) => G.framesFor(variant, gender, 'gen', bag, 'p2');
  const found = f => f.part.inf === 'finden';
  assert.ok(options('weak', 'pl').some(found));
  assert.ok(options('mixed', 'f').some(found));
  assert.ok(!options('mixed', 'pl').some(found));
  assert.ok(options('mixed', 'pl').length);
});

test('the sentence accounts for what was bought and how many people are waiting or crying', () => {
  const car = { lemma: 'Auto', cat: 'thing', own: true };
  const purchase = G.framesFor('mixed', 'n', 'acc', car, 'p2').filter(f => f.part.inf === 'kaufen');
  assert.ok(purchase.some(f => f.t.includes('Händler')));
  assert.ok(!purchase.some(f => f.t.includes('umtauschen')));
  assert.ok(!G.wordsFor({ lemma: 'Briefumschlag', cat: 'thing' }, 'p2').some(w => w.inf === 'vergessen'));
  const child = { lemma: 'Kind', cat: 'person' };
  const options = G.framesFor('weak', 'pl', 'dat', child, 'p1');
  const solutions = options.map(f => text({ tokens: fillTemplate(f.t, [['den Kindern']], true) }));
  assert.ok(solutions.includes('Sie reicht den Kindern Taschentücher.'));
  assert.ok(solutions.includes('Wir bieten den Kindern Sitzplätze an.'));
  assert.ok(!G.adjectivesFor({ lemma: 'Büchse' }).includes('leer'));
});

test('comparisons describe a consistent choice even with cheaper jewellery', () => {
  const jewellery = { lemma: 'Modeschmuck', cat: 'thing', mass: true };
  assert.ok(G.adjectivesFor(jewellery, 'comp').includes('billig'));
  const frames = c => G.framesFor('strong', 'm', c, jewellery, 'comp').map(f => f.t).join(' ');
  assert.match(frames('nom'), /zum Kleid passen/);
  assert.doesNotMatch(frames('nom'), /mehr|teurer/);
  assert.doesNotMatch(frames('dat'), /zurecht/);
  const razor = { lemma: 'Rasierapparat', cat: 'thing' };
  assert.ok(G.adjectivesFor(razor, 'comp').includes('gut'));
  assert.ok(G.framesFor('weak', 'm', 'dat', razor, 'comp').every(f => !f.t.includes('besser')));
});

test('renting a vehicle excludes our own and paper supplies go into stock', () => {
  const car = { lemma: 'Auto', cat: 'thing', own: true };
  const rent = G.framesFor('mixed', 'n', 'acc', car, 'sup').find(f => f.t.includes('mieten'));
  assert.ok(rent.no.includes('mein') && rent.no.includes('unser'));
  const paper = { lemma: 'Toilettenpapier', cat: 'thing', mass: true };
  const purchases = G.framesFor('strong', 'n', 'acc', paper, 'p2').filter(f => f.part.inf === 'kaufen');
  assert.ok(purchases.some(f => f.t.includes('Lager')));
  assert.ok(purchases.every(f => !f.t.includes('umtauschen')));
});

test('age rankings need a group and the person acting needs their own qualities', () => {
  const builtIn = lemma => lexicon.NOUNS.find(n => n.lemma === lemma);
  for (const n of [builtIn('Frau'), builtIn('Mann')]) {
    assert.ok(G.framesFor('weak', n.g, 'acc', n, 'sup').some(f => f.t.includes('Gruppe')));
    assert.equal(G.framesFor('mixed', n.g, 'acc', n, 'sup').length, 0);
    assert.ok(G.framesFor('mixed', n.g, 'acc', n, 'comp').length);
  }
  const trust = builtIn('Vertrauen');
  assert.ok(G.framesFor('strong', 'n', 'dat', trust).some(f => f.t.includes('begegnet')));
  const personal = G.framesFor('mixed', 'n', 'dat', trust);
  assert.ok(personal.length && personal.every(f => f.t.includes('von {0}')));
  assert.equal(G.adjectivesFor(builtIn('Energie'), 'comp').length, 0);
  assert.ok(!G.adjectivesFor({ lemma: 'Kalb', cat: 'animal' }).includes('alt'));
});
