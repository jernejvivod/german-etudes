// Match a generated item to the grammar it actually tests. The same mapping
// drives recording and selection, independent of the screen and example text.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory(require('./mastery.js'), require('./cloze.js'), require('./declension.js'));
  } else {
    const e = root.Etudes;
    e.decisions = factory(e.mastery, e.cloze, e.declension);
  }
})(globalThis, function (mastery, cloze, declension) {
  'use strict';

  const { CASE_LABELS, GENDER_LABELS } = declension;
  const pronoun = {
    given: 'Given person', noun: 'Replace a noun', double: 'Two objects', owner: 'Before a noun', alone: 'Standing alone',
    was: 'was', wer: 'wer', wo: 'wo(r)-', 'wo-noun': 'wo(r)- with a noun', where: 'wo · place',
  };
  const roles = {
    adj: 'Adjective ending', det: 'Article ending', aux: 'Auxiliary', pii: 'Partizip II', fin: 'Finite verb',
    inf: 'Infinitive', imp: 'Imperativ', k2: 'Konjunktiv II', modal: 'Modalverb',
  };
  const article = { zero: 'No article', der: 'Definite article', ein: 'Indefinite article' };
  const location = { time: 'Wann?', motion: 'Wohin?', location: 'Wo?' };
  const form = (c, g) => CASE_LABELS[c] + ' · ' + GENDER_LABELS[g];

  // A connected rewrite, placement or case choice counts once even if it has
  // several gaps. Where the decisions are independent, keep each gap's grade.
  function targets(topic, item) {
    const { id } = topic;
    const { kind, group, focus, tense, gender, case: c } = item;
    const choice = (key, value) => topic.options.find(o => o.key === key)?.choices.find(v => v.value === value)?.label;
    const decisions = new Map();
    function add(parts, section, label, index) {
      if (!parts.every(p => typeof p === 'string' && p) || !section || !label) return;
      const decision = mastery.sentence(id, parts, section, label);
      if (!decisions.has(decision.id)) decisions.set(decision.id, { ...decision, indexes: [] });
      if (index !== undefined) decisions.get(decision.id).indexes.push(index);
    }
    switch (id) {
      case 'adjectives':
        cloze.gaps(item).forEach(({ slot }, i) => {
          const det = slot === 'det';
          add([slot, item.variant, c, gender], item.variant + (det ? ' · article' : ' · adjective'), form(c, gender), i);
        });
        break;
      case 'determiners':
        item.parts?.forEach(({ family, case: kase, gender: g }, i) =>
          add([family, kase, g], choice('families', family), form(kase, g), i));
        break;
      case 'passive':
        add([kind, tense], choice('kinds', kind), choice('tenses', tense));
        break;
      case 'prepositions': {
        const section = choice('groups', group);
        if (group === 'wechsel') add([group, item.frame.why], section, location[item.frame.why] + ' · ' + CASE_LABELS[c]);
        else if (group === 'fixed') add([group, item.frame.verb], section, item.frame.verb);
        else add([group, item.prep], section, item.prep);
        break;
      }
      case 'place-time':
      case 'articles':
        add([group, focus], choice('groups', group), id === 'articles' ? article[focus] : focus);
        break;
      case 'pronouns': {
        const prefix = pronoun[item.sub] || pronoun[item.sub?.split('-')[0]];
        add([kind, item.sub], choice('kinds', kind), [prefix, CASE_LABELS[c]].filter(Boolean).join(' · '));
        break;
      }
      case 'verbforms':
        cloze.gaps(item).forEach(({ slot }, i) => add([tense, slot], choice('tenses', tense), roles[slot], i));
        break;
      case 'wordorder':
        add([item.type, item.conj], choice('groups', item.type), item.conj);
        break;
      case 'nominal':
        add([item.direction, item.entry?.conj], choice('directions', item.direction), item.entry?.conj);
        break;
      case 'verbrektion':
        add([item.construction, item.patternKey], choice('constructions', item.construction),
          item.patternKey?.replaceAll('.acc', ' + Akk').replaceAll('.dat', ' + Dat'));
        break;
      case 'nouns':
        add([kind, c], choice('kinds', kind), CASE_LABELS[c]);
        break;
      case 'transformations':
        if (item.direction) add([kind, item.direction], choice('kinds', kind),
          item.direction === 'direct' ? 'Direkte Frage' : 'Indirekte Frage');
        else if (kind === 'tense') add([kind], 'Passive challenge', 'Tense change');
        else add([kind], 'Transformations', choice('kinds', kind));
        break;
      case 'fvg':
        add([item.key], 'Funktionsverbgefüge', item.key);
        break;
      case 'anki':
        // Deck sentences can admit several cases. Never invent one or store the example.
        cloze.gaps(item).forEach(({ slot }, i) => add([slot], 'Anki-Sätze', roles[slot], i));
        break;
    }
    return [...decisions.values()];
  }

  function record(topic, item, grades, at = Date.now()) {
    for (const decision of targets(topic, item)) {
      const { indexes } = decision;
      const ok = indexes.length ? indexes.every(i => grades[i].ok) : grades.every(g => g.ok);
      mastery.record(decision, ok, { at });
    }
  }

  // Blitz may reshuffle a small pool repeatedly before a timed round expires.
  // Its game score still counts every draw, but a cell earns one observation.
  function tableRecorder() {
    const seen = new Set();
    return (question, ok, ms) => {
      if (seen.has(question.id)) return;
      seen.add(question.id);
      mastery.record(mastery.cell(question), ok, { ms });
    };
  }

  return { targets, record, tableRecorder };
});
