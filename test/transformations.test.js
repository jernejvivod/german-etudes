'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const t = require('../src/topics/transformations.js');
const passive = require('../src/topics/passive.js');
const nominal = require('../src/topics/nominal.js');
const cloze = require('../src/core/cloze.js');
const vocab = require('../src/core/vocab.js');
const daily = require('../src/core/daily.js');
const { mulberry32, ankiNote, isolateStorage } = require('./helpers.js');

isolateStorage(test);
test.afterEach(() => vocab.useNotes([]));

const round = (kinds, count = 30, seed = 12, source = 'builtin') =>
  t.sentences({ kinds, vocab: source }, count, mulberry32(seed)).items;
const accepts = (item, value) => cloze.grade(item, [value])[0].ok;
function example(kind, source) {
  const match = round([kind], new Set(t.pools[kind].map(p => p.source)).size).find(i => i.prompt.text === source);
  assert.ok(match, source);
  return match;
}

test('every group can fill all presets without repeating a source, with one whole rewrite per prompt', () => {
  for (const kind of t.defaults.kinds) {
    for (const n of [10, 20, 30]) {
      const items = round([kind], n, n);
      assert.equal(items.length, n);
      assert.equal(new Set(items.map(i => i.prompt.text)).size, n, kind);
      for (const i of items) {
        assert.equal(i.kind, kind);
        assert.ok(i.prompt.label && i.explain);
        assert.equal(cloze.gaps(i).length, 1);
        assert.notEqual(i.prompt.text, cloze.text(i));
        assert.doesNotMatch(cloze.text(i) + i.prompt.text, /undefined|null|\{|\s{2}|\s[.,!]/);
        assert.ok(accepts(i, cloze.gaps(i)[0].answer));
        assert.ok(!accepts(i, ''));
      }
    }
  }
  const mixed = round(t.defaults.kinds);
  assert.equal(new Set(mixed.map(i => i.prompt.text)).size, 30);
  for (const kind of t.defaults.kinds) assert.ok(mixed.filter(i => i.kind === kind).length >= Math.floor(mixed.length / t.defaults.kinds.length));
});

test('passive retains the agent, tense and number, including expanded von dem and irregular participles', () => {
  const item = example('passive', 'Der Mechaniker hat die Fahrräder repariert.');
  assert.equal(cloze.text(item), 'Die Fahrräder sind vom Mechaniker repariert worden.');
  for (const bad of ['ist vom Mechaniker repariert worden', 'sind repariert worden', 'wurden vom Mechaniker repariert',
    'sind vom Mechaniker repariert geworden', 'sind vom Arzt repariert worden']) assert.ok(!accepts(item, bad));
  const alt = 'sind von dem mechaniker repariert worden.';
  assert.ok(accepts(item, alt));
  assert.equal(cloze.text(item.feedback(item, cloze.grade(item, [alt]))), 'Die Fahrräder sind von dem Mechaniker repariert worden.');
  assert.equal(cloze.text(example('active', 'Der Brief wurde geschrieben.')), 'Man schrieb den Brief.');
  assert.equal(cloze.text(example('active', 'Die Gäste werden vom Chef eingeladen.')), 'Der Chef lädt die Gäste ein.');
  assert.equal(cloze.text(example('modal', 'Man musste die Fenster schließen.')), 'Die Fenster mussten geschlossen werden.');
  assert.equal(cloze.text(example('ersatz', 'Das Zimmer muss aufgeräumt werden.')), 'Das Zimmer ist aufzuräumen.');
  assert.equal(cloze.text(example('ersatz', 'Man kann das Auto reparieren.')), 'Das Auto lässt sich reparieren.');
});

test('the challenge follows each transformation with the same passive in a different tense', () => {
  for (const length of [10, 20, 30]) {
    const [step] = t.sessions[1].build({ ...t.defaults, length }, mulberry32(length));
    assert.equal(step.items.length, length);
    for (let n = 0; n < length; n += 2) {
      const [first, next] = step.items.slice(n, n + 2);
      assert.equal(first.kind, 'passive');
      assert.equal(next.kind, 'tense');
      assert.equal(first.key, next.key);
      assert.equal(cloze.text(first), next.prompt.text);
      assert.equal(first.tokens[0], next.tokens[0]);
      assert.notEqual(cloze.text(first), cloze.text(next));
      assert.ok(!accepts(next, cloze.gaps(first)[0].answer));
      assert.deepEqual(next.notes, []);
    }
  }
});

test('nominal transformations constrain variants to the requested preposition and restore missing subjects', () => {
  const item = example('nom', 'Weil der Zug Verspätung hatte, kamen wir zu spät.');
  assert.ok(accepts(item, 'Wegen der Verspätung des Zugs'));
  assert.ok(!accepts(item, 'Aufgrund der Verspätung des Zuges'));
  const reverse = example('verb', 'Nach dem Essen gab es noch einen Kaffee.');
  assert.match(reverse.prompt.label, /wir .*Plusquamperfekt/);
  assert.ok(accepts(reverse, 'Nachdem wir gegessen hatten,'));
  assert.ok(!accepts(reverse, 'Nachdem wir gegessen haben'));
});

test('preserves verb placement for connectors, inverted conditions and separable infinitives', () => {
  const despite = example('connector', 'Obwohl er müde ist, arbeitet er weiter.');
  assert.ok(accepts(despite, 'Trotzdem arbeitet er weiter'));
  assert.ok(!accepts(despite, 'Trotzdem er arbeitet weiter'));
  assert.ok(accepts(example('conditional', 'Wenn ich das gewusst hätte, wäre ich geblieben.'), 'Hätte ich das gewusst'));
  assert.ok(accepts(example('infinitive', 'Er verspricht, dass er mich anruft.'), 'mich anzurufen'));
  assert.ok(accepts(example('infinitive', 'Ich hoffe, dass ich kommen kann.'), 'kommen zu können'));
  const reverse = example('infinitive', 'Sie behauptet, alles richtig gemacht zu haben.');
  assert.match(reverse.explain, /After dass/);
  assert.equal(cloze.grade(reverse, ['dass sie alles richtig gemacht hat.'])[0].value, 'dass sie alles richtig gemacht hat');
  assert.ok(!accepts(reverse, 'dass sie alles richtig gemacht hat..'));
});

test('either purpose construction works for the same subject, only damit for a change of subject', () => {
  const same = example('purpose', 'Ich lerne viel. Ich will die Prüfung bestehen.');
  assert.ok(accepts(same, 'um die Prüfung zu bestehen'));
  assert.ok(accepts(same, 'damit ich die Prüfung bestehe'));
  const changed = example('purpose', 'Ich spreche langsam. Du sollst mich verstehen.');
  assert.ok(accepts(changed, 'damit du mich verstehst'));
  assert.ok(!accepts(changed, 'um mich zu verstehen'));
});

test('participles, indirect speech with and without dass, replacement Konjunktiv II and past wishes', () => {
  assert.ok(accepts(example('attribute', 'Der Mann, der dort steht, winkt.'), 'Der dort stehende Mann'));
  assert.ok(accepts(example('attribute', 'Die Bücher, die gestern bestellt wurden, sind schon da.'), 'Die gestern bestellten Bücher'));
  const reported = example('reported', 'Mia sagt: „Ich rufe später an.“');
  assert.ok(accepts(reported, 'dass sie später anrufe'));
  assert.ok(!accepts(reported, 'dass ich später anrufe'));
  assert.ok(accepts(example('reported', 'Leo sagt: „Ich rufe später an.“'), 'er rufe später an'));
  assert.ok(accepts(example('reported', 'Mia und Leo sagen: „Wir müssen warten.“'), 'dass sie warten müssten'));
  const wish = example('wish', 'Leider bin ich nicht früher aufgestanden.');
  assert.ok(accepts(wish, 'ich wäre früher aufgestanden'));
  assert.ok(!accepts(wish, 'ich hätte früher aufgestanden'));
});

test('only learnt Langenscheidt matches attach to exercises and built-in mode stays independent', () => {
  const note = ankiNote('Ankunft', { article: 'die' });
  vocab.useNotes([note, ankiNote('Studium', { dueIn: null })]);
  const items = round(['nom'], 10, 1, 'anki');
  assert.deepEqual(items.flatMap(i => i.notes), [note]);
  assert.match(items.find(i => i.notes.length).prompt.label, /Ankunft/);
  assert.deepEqual(round(['nom']).flatMap(i => i.notes), []);
});

test('Daily review keeps selected groups and avoids material already drawn, even when transformations are first', async () => {
  daily.setMark(t.id, 'sentences', { kinds: ['nom', 'passive'] });
  daily.setMark(passive.id, 'sentences', { kinds: ['werden'], tenses: ['perf'] });
  daily.setMark(nominal.id, 'sentences', { directions: ['nom'] });
  const review = daily.reviewTopic([t, passive, nominal]);
  await review.prepare();
  for (let seed = 0; seed < 10; seed++) {
    const [{ items }] = review.sessions[0].build({ length: 30 }, mulberry32(seed));
    const own = items.filter(i => i.topic === t.id);
    assert.equal(own.length, 10);
    assert.deepEqual(new Set(own.map(i => i.kind)), new Set(['nom', 'passive']));
    const keys = new Set(items.filter(i => i.topic !== t.id).map(i => i.key || i.verb));
    assert.ok(own.every(i => !keys.has(i.key)));
  }
});

test('a review still works after other topics have used every source verb or noun', () => {
  for (const kind of ['passive', 'nom']) {
    const all = [...new Set(t.pools[kind].map(p => p.key))];
    const used = all.map(key => kind === 'passive' ? { topic: 'passive', verb: key } : { topic: 'nominal', key });
    const draw = previous => t.reviewSentences({ ...t.defaults, kinds: [kind] }, 25, mulberry32(4), previous).items;
    assert.equal(draw(used).length, 25);
    assert.ok(draw(used.slice(1)).every(i => i.key === all[0]));
  }
});

test('embedded questions retain the question phrase or take ob and rejoin separable prefixes', () => {
  const direct = 'Wann fährt der Zug ab?';
  const indirect = 'Weißt du, wann der Zug abfährt?';
  const forward = example('wQuestions', direct);
  assert.equal(cloze.text(forward), indirect);
  assert.ok(accepts(forward, 'wann der Zug abfährt?'));
  for (const bad of ['wann fährt der Zug ab', 'ob der Zug abfährt', 'wann der Zug fährt ab', 'wann der Zug abfährt??']) {
    assert.ok(!accepts(forward, bad));
  }
  const reverse = example('wQuestions', indirect);
  assert.ok(accepts(reverse, direct));
  assert.equal(cloze.text(reverse), direct);
  assert.equal(cloze.text(example('wQuestions', 'Mit wem spricht die Ärztin?')), 'Weißt du, mit wem die Ärztin spricht?');
  const yesNo = example('yesNo', 'Fährt der Zug heute?');
  assert.ok(accepts(yesNo, 'ob der Zug heute fährt'));
  assert.ok(!accepts(yesNo, 'dass der Zug heute fährt'));
  assert.ok(!accepts(yesNo, 'ob fährt der Zug heute'));
  const past = example('yesNo', 'Haben die Gäste bestellt?');
  assert.equal(cloze.text(past), 'Ich weiß nicht, ob die Gäste bestellt haben.');
  assert.ok(!accepts(past, 'ob die Gäste bestellt hat'));
  assert.ok(!accepts(past, 'ob die Gäste bestellt haben?'));
  assert.ok(accepts(example('yesNo', 'Mich interessiert, ob die Eltern arbeiten mussten.'), 'Mussten die Eltern arbeiten?'));
});

test('ohne and statt preserve the subject and allow anstatt in both directions', () => {
  assert.ok(accepts(example('alternatives', 'Wir treten ein. Wir klopfen nicht an.'), 'ohne anzuklopfen'));
  const change = example('alternatives', 'Ich öffne die Tür. Das Baby wacht nicht auf.');
  assert.ok(accepts(change, 'ohne dass das Baby aufwacht'));
  assert.ok(!accepts(change, 'ohne aufzuwachen'));
  const same = example('alternatives', 'Ich schreibe dir. Ich rufe dich nicht an.');
  const variant = 'anstatt dich anzurufen.';
  assert.ok(accepts(same, variant));
  assert.equal(cloze.text(same.feedback(same, cloze.grade(same, [variant]))), 'Ich schreibe dir, anstatt dich anzurufen.');
  assert.ok(accepts(example('alternatives', 'Ich schreibe dir, statt dich anzurufen.'), 'anstatt dass ich dich anrufe'));
  assert.ok(!accepts(example('alternatives', 'Ben räumt auf. Lea räumt nicht auf.'), 'statt aufzuräumen'));
});

test('need and obligation preserve agreement, negation, voice and separable infinitives', () => {
  const need = example('need', 'Ihr müsst euch nicht anmelden.');
  assert.equal(cloze.text(need), 'Ihr braucht euch nicht anzumelden.');
  for (const bad of ['braucht euch anzumelden', 'braucht euch nicht anmelden', 'braucht euch nicht zu anmelden']) {
    assert.ok(!accepts(need, bad));
  }
  assert.ok(accepts(example('need', 'Wir brauchen ihn nicht anzurufen.'), 'müssen ihn nicht anrufen'));
  const active = example('obligation', 'Du musst den Schlüssel abgeben.');
  assert.ok(accepts(active, 'hast den Schlüssel abzugeben'));
  assert.ok(!accepts(active, 'bist den Schlüssel abzugeben'));
  assert.equal(cloze.text(example('obligation', 'Die Bücher müssen bis Freitag zurückgegeben werden.')),
    'Die Bücher sind bis Freitag zurückzugeben.');
  assert.ok(accepts(example('obligation', 'Der Antrag ist schriftlich einzureichen.'), 'muss schriftlich eingereicht werden'));
});

test('every new rewrite accepts its variants, keeps marked material and delays reverse prompts', () => {
  const note = ankiNote('abfahren');
  vocab.useNotes([note]);
  for (const k of ['wQuestions', 'yesNo', 'alternatives', 'need', 'obligation']) {
    const items = round([k], t.pools[k].length, 19, 'anki');
    if (k === 'wQuestions') assert.deepEqual(items.flatMap(i => i.notes), [note, note]);
    assert.equal(new Set(items.slice(0, 15).map(i => i.key)).size, 15);
    assert.deepEqual(new Set(items.map(i => i.prompt.text)), new Set(t.pools[k].map(p => p.source)));
    for (const item of items) {
      const [gap] = cloze.gaps(item);
      for (const answer of [gap.answer, ...gap.alts]) {
        const input = answer + gap.punctuation;
        assert.ok(accepts(item, input), input);
        assert.equal(cloze.text(item.feedback(item, cloze.grade(item, [input]))), item.tokens[0] + answer + item.tokens[2]);
      }
    }
  }
});
