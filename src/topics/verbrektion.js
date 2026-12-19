// Verbrektion — choose the case and produce the entire object.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory(require('../core/cloze.js'), require('../core/declension.js'),
      require('../core/lexicon.js'), require('../core/verb-patterns.js'), require('../core/complements.js'),
      require('../core/vocab.js'), require('../core/noun-usage.js'));
  } else {
    const e = root.Etudes;
    e.topics.push(factory(e.cloze, e.declension, e.lexicon, e.verbPatterns, e.complements, e.vocab, e.nounUsage));
  }
})(globalThis, function (cloze, declension, lexicon, patterns, complements, vocab, usage) {
  'use strict';

  const { pick, shuffle, wordGap } = cloze;
  const { CASES, CASE_LABELS, DET_ENDINGS, ADJ_ENDINGS, possessive } = declension;
  const people = lexicon.NOUNS.filter(n => n.cat === 'person' && !n.child);
  const simple = people.filter(n => n.g === 'm' && n.sg[0] === n.sg[1]);

  function phrase({ noun, plural, mine, adjective }, caseKey) {
    const i = CASES.indexOf(caseKey);
    const g = plural ? 'pl' : noun.g;
    const article = mine ? possessive('mein', g, caseKey) : 'd' + DET_ENDINGS.der[g][i];
    const adj = adjective && adjective + ADJ_ENDINGS[mine ? 'mixed' : 'weak'][g][i];
    return [article, adj, (plural ? noun.pl : noun.sg)[i]].filter(Boolean).join(' ');
  }

  // Reviewed singular nouns with no oblique stem change. People use the lexicon instead.
  function thing(text) {
    const [article, lemma] = text.split(' ');
    return { noun: { g: vocab.ARTICLE_GENDER[article], lemma, sg: [lemma, lemma, lemma] } };
  }

  const choices = [
    { value: 'direct', label: 'Direct objects' },
    { value: 'nouns', label: 'Two nouns' },
    { value: 'one', label: 'One pronoun' },
    { value: 'both', label: 'Two pronouns' },
    { value: 'fixed', label: 'Fixed prepositions' },
  ];

  // The general noun parser skips cards like "Arzt, die Ärztin, Ärzte".
  // Use only reviewed pairs here, with one gender per note per round.
  const roles = [
    ['Arzt', 'Ärztin'], ['Chef', 'Chefin'], ['Fahrer', 'Fahrerin'], ['Koch', 'Köchin'],
    ['Verkäufer', 'Verkäuferin'], ['Berater', 'Beraterin'], ['Lehrer', 'Lehrerin'],
    ['Freund', 'Freundin'], ['Nachbar', 'Nachbarin', 'Nachbarn'], ['Kollege', 'Kollegin', 'Kollegen'],
    ['Student', 'Studentin', 'Studenten'], ['Patient', 'Patientin', 'Patienten'],
  ];

  function pairedRoles(rnd) {
    const result = [];
    for (const [m, f, oblique = m] of roles) {
      const note = vocab.noteFor(m);
      if (!note) continue;
      const word = vocab.parseWord(note);
      if (word.g !== 'm' || word.messy || !word.pos.startsWith('n') ||
          !word.alts.some(([name, g]) => name === f && g === 'f')) continue;
      const female = rnd() < 0.5;
      const lemma = female ? f : m;
      const stem = female ? f : oblique;
      const noun = people.find(n => n.lemma === lemma) ||
        { lemma, g: female ? 'f' : 'm', sg: [lemma, stem, stem], adjs: ['freundlich', 'nett'] };
      result.push({ ...noun, note });
    }
    return result;
  }

  // Reserve two out of three person slots for other roles, even in a family-only deck.
  function peopleForRound(source, rnd, first) {
    const family = [];
    const others = new Map(people.map(n => [n.lemma, n]));
    if (source === 'anki') {
      for (const n of vocab.nouns) {
        if (n.cat !== 'person' || !n.sg || !usage.adult(n)) continue;
        // These need a more specific context than a generic recipient.
        if (['Mama', 'Oma', 'Opa', 'Typ', 'Zwilling', 'Enkelkind', 'Witwe', 'Witwer', 'Braut', 'Bräutigam'].includes(n.lemma)) continue;
        if (n.family || ['Ehemann', 'Ehefrau'].includes(n.lemma)) family.push(n);
        else others.set(n.lemma, n);
      }
      for (const n of pairedRoles(rnd)) others.set(n.lemma, n);
    }
    const nonFamily = [...others.values()];
    const used = new Set(first ? [first.lemma] : []);
    let slot = Math.floor(rnd() * 3);
    return () => {
      const relatives = family.filter(n => !used.has(n.lemma));
      const pool = slot++ % 3 === 0 && relatives.length ? relatives : nonFamily;
      const fresh = pool.filter(n => !used.has(n.lemma));
      const noun = vocab.pickNoun(fresh.length ? fresh : pool, rnd);
      used.add(noun.lemma);
      return person(noun, rnd);
    };
  }

  // Draw each opening once per cycle. The contrast pair deliberately shares one.
  function openings(rnd) {
    const starts = ['Ich möchte', 'Wir sollten', 'Du kannst', 'Jonas wollte', 'Lea muss',
      'Vielleicht kann ich', 'Morgen werde ich', 'Wir könnten', 'Heute will er', 'Du wolltest'];
    let remaining = [];
    let last;
    return () => {
      if (!remaining.length) remaining = shuffle(starts, rnd);
      last = remaining.at(-1) === last ? remaining.shift() : remaining.pop();
      return last;
    };
  }

  function person(noun, rnd) {
    const plural = !!noun.pl && !noun.onlyOne && rnd() < 0.25;
    const mine = noun.family || ((noun.mine || (noun.anki && noun.own)) && rnd() < 0.5);
    const adjs = noun.anki ? usage.adjectives(noun) : noun.adjs || ['jung', 'nett'];
    const adjective = !noun.family && adjs?.length && rnd() < 0.5 ? pick(adjs, rnd) : '';
    return { noun, plural, mine, adjective };
  }

  function item(pattern, prompt, frame, answer, explain, notes, alts = []) {
    const [before, after] = frame.split('_');
    const gap = wordGap('object', answer, 'Complete missing phrase');
    if (alts.length) gap.alts = alts;
    return {
      patternKey: pattern.key, prompt, tokens: [before, gap, after], tags: [], explain,
      ...(alts.length && { feedback: alternativeFeedback }),
      notes: [...vocab.notesOf(...notes), ...(pattern.note ? [pattern.note] : [])],
    };
  }

  // Use the accepted spelling (including noun capitals) for display and speech.
  // Keep the original solution intact for retries and explain the other construction.
  function alternativeFeedback(item, [{ gap, value, ok }]) {
    const match = ok && gap.alts.find(a => cloze.normalize(a) === cloze.normalize(value));
    if (!match) return { ...item, explain: item.explain + ' · Also valid here — ' + gap.alts.join(' / ') };
    return {
      ...item,
      tokens: item.tokens.map(t => t === gap ? { ...gap, answer: match } : t),
      explain: '“' + gap.answer + '” also works here (' + item.explain + ').',
    };
  }

  const cue = (pattern, object) => ({ label: pattern.meaning, text: phrase(object, 'nom') });

  function buildItem(pattern, object, start) {
    const { verb, case: c } = pattern;
    const complement = verb === 'widerstehen' ? 'einer Sache' : c === 'dat' ? 'jemandem' : 'jemanden';
    return item(pattern, cue(pattern, object), start + ' _ ' + verb + '.', phrase(object, c),
      complement + ' ' + verb + ' · ' + CASE_LABELS[c], [object.noun]);
  }

  function pronoun(object, c) {
    return declension.THIRD_PERSON[object.plural ? 'pl' : object.noun.g][c];
  }

  const pairCue = (person, thing, who = false, what = false) => ({
    label: 'Person · Thing',
    text: phrase(person, 'nom') + (who ? ' → pronoun' : '') + ' · ' + phrase(thing, 'nom') + (what ? ' → pronoun' : ''),
  });

  function twoObjects(pattern, recipient, gift, replace, start) {
    if (pattern.key === complements.question.key) {
      return item(pattern, pairCue(recipient, gift), start + ' _ fragen.',
        phrase(recipient, 'acc') + ' ' + phrase(gift, 'acc'),
        'jemanden etwas fragen · Two nouns: both take the Akkusativ.', [recipient.noun]);
    }
    const who = replace === 'person' || replace === 'both';
    const what = replace === 'thing' || replace === 'both';
    const personText = who ? pronoun(recipient, 'dat') : phrase(recipient, 'dat');
    const thingText = what ? pronoun(gift, 'acc') : phrase(gift, 'acc');
    const prompt = pairCue(recipient, gift, who, what);
    const order = who && what ? 'Two pronouns: Akkusativ before Dativ.'
      : who || what ? 'One pronoun: put it before the noun.' : 'Two nouns: Dativ before Akkusativ in neutral order.';
    const answer = what ? [thingText, personText] : [personText, thingText];
    return item(pattern, prompt, start + ' _ ' + pattern.verb + '.', answer.join(' '),
      'jemandem etwas ' + pattern.verb + ' · ' + order, [recipient.noun]);
  }

  // Accept both contracted and expanded articles, including common spoken forms.
  const short = { auf: 'aufs', für: 'fürs', um: 'ums', über: 'übers' };
  function forms(object, prep, c) {
    const full = phrase(object, c);
    const [article, ...rest] = full.split(' ');
    const merged = declension.CONTRACTIONS[prep]?.[article];
    const expanded = prep + ' ' + full;
    if (merged) return [[merged, ...rest].join(' '), expanded];
    if (article === 'das' && short[prep]) return [expanded, [short[prep], ...rest].join(' ')];
    return [expanded];
  }

  function fixedItem(pattern, object, person, opening = 'Ich möchte') {
    const { prep, case: c, key } = pattern;
    const [answer, ...alts] = forms(object, prep, c);
    if (person) {
      const asking = prep === 'um';
      const first = phrase(person, asking ? 'acc' : 'dat') + ' ';
      const frame = opening + (asking ? ' _ bitten.' : ' _ danken.');
      const rule = asking ? 'jemanden um etwas bitten' : 'jemandem für etwas danken';
      return item(pattern, pairCue(person, object), frame, first + answer, rule + ' · ' + key,
        [person.noun], alts.map(a => first + a));
    }
    // Some frames admit a second construction with the same meaning.
    if (/^(erzählen|reden|sprechen) (von|über) /.test(key)) {
      alts.push(...(prep === 'von' ? forms(object, 'über', 'acc') : forms(object, 'von', 'dat')));
    }
    if (key === 'leiden an + Dat') alts.push(...forms(object, 'unter', 'dat'));
    if (['suchen nach + Dat', 'diskutieren über + Akk', 'sprechen mit + Dat'].includes(key)) alts.push(phrase(object, 'acc'));
    return item(pattern, cue(pattern, object), pattern.frame, answer, key, [object.noun], alts);
  }

  // Without replacement per pool. Only the exact Präpositionen key establishes a
  // learnt fixed pattern. A Langenscheidt verb is useful for the other drills.
  function drawFrom(pool, source, rnd) {
    const entries = pool.map(p => ({
      ...p, note: source !== 'anki' ? null : p.prep ? vocab.patternFor(p.key) : vocab.noteFor(p.verb),
    }));
    let remaining = [];
    return (allowed = () => true) => {
      if (!remaining.some(allowed)) remaining = entries.slice();
      const entry = vocab.pickDue(remaining.filter(allowed), rnd);
      remaining.splice(remaining.indexOf(entry), 1);
      return entry;
    };
  }

  function sentences(settings, n, rnd = Math.random, standalone = false, target = null) {
    const { constructions, vocab: source } = settings;
    if (!constructions.length) throw new Error('Choose at least one construction.');
    const items = [];
    let direct = patterns;
    const start = openings(rnd);
    let first;
    if (standalone && constructions.length === 1 && constructions[0] === 'direct' && n >= 2) {
      const pair = pick([['helfen', 'unterstützen'], ['antworten', 'anrufen'], ['zuhören', 'hören']], rnd);
      first = pick(simple, rnd);
      const object = { noun: first };
      const opening = start();
      for (const verb of shuffle(pair, rnd)) {
        const item = buildItem(patterns.find(p => p.verb === verb), object, opening);
        item.prompt.label = 'Nominativ';
        item.construction = 'direct';
        items.push(item);
      }
      direct = patterns.filter(p => !pair.includes(p.verb));
    }
    const nextPerson = peopleForRound(source, rnd, first);
    const usedThings = [];
    function nextThing(things) {
      const noun = cloze.pickFresh(things, usedThings, x => x, rnd);
      usedThings.push(noun);
      return thing(noun);
    }
    const matches = p => !target || p.key === target;
    const nextDirect = drawFrom(direct.filter(matches), source, rnd);
    const nextTwo = drawFrom([...complements.objects, complements.question].filter(matches), source, rnd);
    const nextFixed = drawFrom(complements.fixedPatterns.filter(matches), source, rnd);
    const parts = [];
    while (parts.length < n - items.length) parts.push(...shuffle(constructions, rnd));
    let replace = pick(['person', 'thing'], rnd);
    const order = shuffle(parts.slice(0, n - items.length), rnd);
    for (const part of order) {
      if (part === 'fixed') {
        const p = nextFixed();
        const object = p.things.length ? nextThing(p.things) : nextPerson();
        const both = constructions.includes('nouns') && ['bitten um + Akk', 'danken für + Akk'].includes(p.key);
        items.push(both ? fixedItem(p, object, nextPerson(), start()) : fixedItem(p, object));
      } else if (part === 'direct') {
        const p = nextDirect();
        if (p.verb === 'widerstehen') {
          const object = nextThing(['die Versuchung', 'das Angebot', 'der Duft']);
          items.push(buildItem(p, object, 'Ich konnte'));
        } else {
          items.push(buildItem(p, nextPerson(), p.verb === 'schaden' ? 'Das könnte' : start()));
        }
      } else {
        const p = nextTwo(p => part === 'nouns' || p.key !== complements.question.key);
        items.push(twoObjects(p, nextPerson(), nextThing(p.things), part === 'one' ? replace : part, start()));
        if (part === 'one') replace = replace === 'person' ? 'thing' : 'person';
      }
      items.at(-1).construction = part;
    }
    return { type: 'drill', label: 'Sentences', items, hint: 'Type the whole missing phrase in neutral order. Replace only nouns marked → pronoun.' };
  }

  function intro(settings) {
    const lines = ['Mix constructions or choose one. Keep the articles and adjectives unless a pronoun is requested.'];
    if (settings.vocab === 'anki') {
      const learnt = complements.fixedPatterns.filter(p => vocab.patternFor(p.key)).length;
      lines.push(vocab.error || 'Using learnt Langenscheidt words where they fit.');
      if (settings.constructions.includes('fixed')) lines.push(learnt
        ? `Prioritising ${learnt} learnt Präpositionen patterns.` : 'Using built-in preposition patterns.');
    }
    return lines.join(' ');
  }

  return {
    id: 'verbrektion', title: 'Verbrektion',
    subtitle: 'Choose the case, preposition and word order for one or two objects.',
    intro, prepare: vocab.prepare,
    defaults: { constructions: choices.map(c => c.value), vocab: 'anki', length: 10 },
    legacyParts: { constructions: ['direct'] },
    options: [
      { key: 'constructions', label: 'Constructions', type: 'checkboxes', inline: true, min: 1, choices },
      { key: 'vocab', label: 'Words', type: 'radio', inline: true, daily: 'anki', choices: [
        { value: 'anki', label: 'My Anki words' }, { value: 'builtin', label: 'Built-in' },
      ] },
      { key: 'length', label: 'Round', type: 'radio', inline: true, round: true,
        choices: [10, 20, 30].map(value => ({ value, label: value + ' sentences' })) },
    ],
    sentences,
    focused(settings, [construction, key], n, rnd) {
      const pool = construction === 'direct' ? patterns : construction === 'fixed' ? complements.fixedPatterns
        : construction === 'nouns' ? [...complements.objects, complements.question] : complements.objects;
      if (pool.some(p => p.key === key)) return sentences(settings, n, rnd, false, key);
    },
    sessions: [{ label: 'Start', build: (settings, rnd) => [sentences(settings, settings.length, rnd, true)] }],
    buildItem, twoObjects, fixedItem, thing,
  };
});
