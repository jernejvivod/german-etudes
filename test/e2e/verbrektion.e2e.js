'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { withApp, skip, sleep } = require('./harness.js');

test('Verbrektion gives case feedback after checking and accepts full corrections', { skip }, () =>
  withApp(async ({ openTopic, choose, click, text, fill, finishDrill }) => {
    await openTopic('verbrektion');
    for (const label of ['Two nouns', 'One pronoun', 'Two pronouns', 'Fixed prepositions']) await choose(label);
    await click('#options-actions .primary');
    assert.match(await text('#prompt'), /der (Mann|Freund|Lehrer)/);
    const result = await finishDrill(async check => {
      assert.doesNotMatch(await text('#tags'), /Dativ|Akkusativ/);
      await fill(['?']);
      await check();
      assert.match(await text('#feedback .why'), /^(jemande[mn] .+|einer Sache widerstehen) · (Dativ|Akkusativ)/);
    });
    assert.equal(result.missed, 10);
  }));

test('mixed Verbrektion round covers all five constructions and reviews complete phrases', { skip }, () =>
  withApp(async ({ openTopic, choose, click, text, fill, finishDrill, shot }) => {
    await openTopic('verbrektion');
    await shot('verbrektion-settings');
    await choose('Built-in');
    await click('#options-actions .primary');
    const counts = { direct: 0, fixed: 0, nouns: 0, one: 0, both: 0 };
    const result = await finishDrill(async check => {
      const prompt = await text('#prompt');
      assert.doesNotMatch(prompt, /Dativ|Akkusativ|\+ (Dat|Akk)/);
      if (prompt.includes('→ pronoun')) await shot('verbrektion-pronouns');
      await fill(['?']);
      await check();
      const why = await text('#feedback .why');
      if (why.includes(' + ')) counts.fixed++;
      else if (why.includes('Two pronouns')) counts.both++;
      else if (why.includes('One pronoun')) counts.one++;
      else if (why.includes('Two nouns')) counts.nouns++;
      else counts.direct++;
    });
    assert.equal(result.missed, 10);
    assert.deepEqual(counts, { direct: 2, fixed: 2, nouns: 2, one: 2, both: 2 });
  }));

test('Anki mode uses exact learnt patterns when available and works without the deck', { skip }, () =>
  withApp(async ({ openTopic, evaluate, text }) => {
    await openTopic('verbrektion');
    const result = await evaluate(`(() => {
      const t = Etudes.topics.find(topic => topic.id === 'verbrektion');
      const learnt = Etudes.complements.fixedPatterns.filter(p => Etudes.vocab.patternFor(p.key));
      const settings = { ...t.defaults, constructions: ['fixed'] };
      const items = t.sentences(settings, 10).items;
      return {
        count: learnt.length,
        matched: items.filter(i => i.notes.includes(Etudes.vocab.patternFor(i.patternKey))).length,
        size: items.length,
      };
    })()`);
    assert.equal(result.size, 10);
    if (result.count) assert.match(await text('#options-intro'), new RegExp(result.count + ' learnt Präpositionen'));
    if (result.count >= 17) assert.equal(result.matched, 10);
    if (!result.count) assert.equal(result.matched, 0);
  }));

test('Verbrektion displays and reads the accepted variant while showing the deck pattern', { skip }, () =>
  withApp(async ({ openTopic, evaluate, click, type, check, verdictOk, text, shot, said }) => {
    await openTopic('verbrektion');
    await evaluate(`(() => {
      const t = Etudes.topics.find(topic => topic.id === 'verbrektion');
      const p = Etudes.complements.fixedPatterns.find(entry => entry.key === 'diskutieren über + Akk');
      t.sessions[0].build = () => [{ type: 'drill', label: 'Sentences', items: [t.fixedItem(p, t.thing('die Reform'))] }];
    })()`);
    await click('#options-actions .primary');
    await type('die Reform');
    await check();
    assert.ok(await verdictOk());
    assert.equal(await text('#feedback .answer'), 'Wir haben lange die Reform diskutiert.');
    assert.match(await text('#feedback .why'), /über die Reform.*diskutieren über \+ Akk/);
    await shot('verbrektion-alternative');
    await click('#feedback .listen');
    for (const end = Date.now() + 5000; !said().length && Date.now() < end;) await sleep(100);
    assert.match(said()[0], /Wir haben lange die Reform diskutiert\./);
  }));
