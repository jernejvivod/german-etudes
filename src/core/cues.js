// Adapt a sampled table cell once per round, so retries keep the same sentence.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./cloze.js'), require('./declension.js'));
  else root.Etudes.cues = factory(root.Etudes.cloze, root.Etudes.declension);
})(globalThis, function (cloze, declension) {
  'use strict';
  const { CASES, GENDERS } = declension;

  function adjective(item, compact) {
    const render = tokens => tokens.map(t => typeof t === 'string' ? t : t.prefix + (t.slot === 'adj' ? '___' : t.answer)).join('');
    if (!compact) return render(item.tokens);

    // Keep the inflected noun and the complete article. Retain the governing verb
    // when a bare noun phrase would not distinguish subject from object.
    const start = item.tokens.findIndex(t => t.slot === 'det' || t.slot === 'adj');
    const end = item.tokens.findIndex(t => t.slot === 'adj') + 3;
    const phrase = render(item.tokens.slice(start, end));
    const before = render(item.tokens.slice(0, start));
    const lower = text => text.charAt(0).toLowerCase() + text.slice(1);
    if (item.case === 'gen') {
      const head = before.replace('Das ist das Haus ', 'das Haus ').replace('Wir feiern den Geburtstag ', 'der Geburtstag ');
      return lower(head) + phrase;
    }
    if (item.case === 'dat') {
      if (before === 'Bei ' || before.endsWith('mit ')) return (before === 'Bei ' ? 'bei ' : 'mit ') + phrase;
      if (/^Sie (gibt|schreibt|erzählt) $/.test(before)) return lower(render(item.tokens).replace(/[.?!]$/, ''));
      return lower(before) + phrase;
    }
    if (item.case === 'acc') {
      if (before.endsWith('für ')) return 'für ' + phrase;
      return lower(before) + phrase;
    }
    if (before) return lower(before) + phrase;
    return lower(render(item.tokens).replace(/[.?!]$/, ''));
  }

  // Distinct singular and plural forms keep the intended number visible without a label.
  function determiner(q, rnd) {
    const noun = cloze.pick([
      ['Mantel', 'Jacke', 'Hemd', 'Schuhe'],
      ['Tisch', 'Lampe', 'Regal', 'Stühle'],
      ['Stift', 'Tasche', 'Buch', 'Hefte'],
    ], rnd)[q.c];
    const stem = q.group === 'der-words' ? 'dies' : q.c === 3 ? 'mein' : 'ein';
    let suffix = '';
    if (q.r === 2 && q.c === 3) suffix = 'n';
    if (q.r === 3 && (q.c === 0 || q.c === 2)) suffix = ['Tisch', 'Stift', 'Buch', 'Hemd'].includes(noun) ? 'es' : 's';
    const phrase = stem + '___ ' + noun + suffix;
    return [q.c === 3 ? 'hier sind ' : 'hier ist ', 'ich suche ', 'mit ', 'die Farbe '][q.r] + phrase;
  }

  // Match a model sentence with a different auxiliary form. This supplies tense
  // and passive construction even when the learner has turned labels off.
  function passive(block, c, r) {
    const subject = ['Ich', 'Du', 'Er', 'Wir', 'Ihr', 'Die Gäste'];
    const reflexive = ['mich', 'dich', 'sich', 'uns', 'euch', 'sich'];
    const model = r === 3 || r === 5 ? 2 : 3;
    function phrase(person, verb) {
      let tail = block.cols[c].sub.slice(2);
      if (block.cls === 'k-werden') tail = tail.replace('gebaut', 'eingeladen');
      if (block.cls === 'k-sein') tail = tail.replace('geöffnet', 'angemeldet');
      if (block.cls === 'k-bekommen') tail = 'ein Buch ' + tail;
      if (block.cls === 'k-ersatz') tail = reflexive[person] + ' leicht überzeugen';
      return subject[person] + ' ' + verb + ' ' + tail + '.';
    }
    return subject[model] + ' ' + block.answers[c][model] + ' … → ' + phrase(r, '___');
  }

  const wo = {
    an: 'Ich weiß, ___ du denkst.', auf: 'Das ist alles, ___ ich gewartet habe.',
    aus: 'Weißt du, ___ Glas besteht?', für: 'Das ist etwas, ___ ich mich interessiere.',
    mit: 'Zeig mir, ___ du die Tür öffnest.', über: 'Erzähl mir, ___ ihr gesprochen habt.',
    um: 'Ich weiß, ___ es geht.', von: 'Sag mir, ___ du träumst.',
    vor: 'Ich weiß, ___ du Angst hast.', zu: 'Sag mir, ___ das dient.',
  };

  function pronoun(block, q) {
    const { r, c } = q;
    // Use real referents instead of grammatical number labels, even for the three forms of sie.
    const person = ['ich', 'du', 'Paul', 'Anna', 'das Kind', 'wir', 'ihr', 'Anna und Paul', 'Sie, Frau Klein'][r];
    const noun = ['Hund', 'Katze', 'Pferd', 'Tiere'][c];
    switch (block.cls) {
      case 'k-personal':
        return (c ? 'Lea hilft ___.' : 'Lea sieht ___.') + ' (' + person + ')';
      case 'k-reflexive':
        return ['Ich wasche', 'Du wäschst', 'Er wäscht', 'Wir waschen', 'Ihr wascht', 'Die Kinder waschen'][r]
          + (c ? ' ___ die Hände.' : ' ___.');
      case 'k-relative': {
        const subject = ['Der Hund', 'Die Katze', 'Das Pferd', 'Die Tiere'][c];
        const clause = [c === 3 ? 'hier leben' : 'hier lebt', 'ich sehe', 'ich helfe', 'Besitzer ich kenne'][r];
        return subject + ', ___ ' + clause + ' …';
      }
      case 'k-possessive':
        if (block.exact) return 'Das ist ___ Buch. (' + person + ')';
        return ['Hier ' + (c === 3 ? 'sind' : 'ist') + ' ___.', 'Ich sehe ___.', 'Ich helfe ___.'][r]
          + ' (mein · ' + noun + ')';
      case 'k-wrelative':
        return wo[block.rows[r]] + ' (' + block.rows[r] + ')';
    }
  }

  const fixedNouns = {
    durch: 'Park', für: 'Gast', gegen: 'Baum', ohne: 'Hund', um: 'See',
    aus: 'Zug', außer: 'Lehrer', bei: 'Arzt', gegenüber: 'Bahnhof', mit: 'Freund',
    nach: 'Essen', seit: 'Unfall', von: 'Vater', zu: 'Mann',
    während: 'Spiels', trotz: 'Regens', wegen: 'Sturms', statt: 'Busses', innerhalb: 'Gebäudes', außerhalb: 'Dorfes',
  };
  const places = {
    an: 'Zaun', auf: 'Tisch', hinter: 'Schrank', in: 'Korb', neben: 'Stuhl',
    über: 'Teppich', unter: 'Tisch', vor: 'Spiegel', zwischen: 'Schrank und die Tür',
  };

  function preposition(prep, q, rnd) {
    if (prep === 'bis') return { prompt: 'bis ___ Freitag (dieser)', answer: 'diesen' };
    if (places[prep]) {
      const motion = rnd() < 0.5;
      const place = motion ? places[prep] : places[prep].replace('die Tür', 'der Tür');
      const start = prep === 'über' ? (motion ? 'Ich hänge die Lampe ' : 'Die Lampe hängt ')
        : (motion ? 'Ich lege den Ball ' : 'Der Ball liegt ');
      return { prompt: start + prep + ' ___ ' + place + '. (der)', answer: motion ? 'den' : 'dem',
        label: motion ? 'Wohin? · Akkusativ' : 'Wo? · Dativ' };
    }
    const article = ['nach', 'während', 'innerhalb', 'außerhalb'].includes(prep) ? 'das' : 'der';
    return { prompt: prep + ' ___ ' + fixedNouns[prep] + ' (' + article + ')', answer: { Akk: 'den', Dat: 'dem', Gen: 'des' }[q.gap.answer] };
  }

  const nominal = {
    weil: '___ des Regens', obwohl: '___ des Regens', 'als (once)': '___ der Ankunft',
    wenn: '___ schönem Wetter', bevor: '___ der Abfahrt', nachdem: '___ dem Essen',
    während: '___ des Spiels', 'seit(dem)': '___ dem Umzug', bis: '___ dem Termin',
    indem: '___ regelmäßiges Üben', 'ohne dass': '___ einen Gruß', falls: '___ Bedarf',
  };

  function adapt(topic, table, settings, mode, q, rnd = Math.random, compact = true) {
    if (mode === 'abstract') return q;
    const block = table.blocks[q.b];
    const row = block.rows[q.r];
    let label = q.group + ' · ' + q.prompt;
    let prompt;
    let gap = q.gap;
    switch (topic.id) {
      case 'adjectives': {
        const item = topic.buildItem(q.group, GENDERS[q.c], CASES[q.r], rnd, [], settings.vocab);
        prompt = adjective(item, compact);
        q = { ...q, notes: item.notes };
        break;
      }
      case 'nouns':
        prompt = block.prompts[q.c][q.r];
        label = block.cols[q.c].head;
        break;
      case 'determiners': prompt = determiner(q, rnd); break;
      case 'passive':
        prompt = passive(block, q.c, q.r);
        label = q.group + ' · ' + block.cols[q.c].head + ' · ' + row;
        break;
      case 'pronouns': prompt = pronoun(block, q); break;
      case 'prepositions': {
        const prep = preposition(row, q, rnd);
        prompt = prep.prompt;
        label = prep.label || row + ' · ' + q.gap.answer;
        gap = cloze.gap('article', null, '', prep.answer);
        break;
      }
      case 'nominal':
        if (q.c === 0) {
          prompt = nominal[row] + ' (' + row + ')';
          if (row === 'falls') gap = cloze.gap('prep', null, '', 'bei');
        } else {
          const prep = [].concat(block.answers[0][q.r])[0];
          prompt = nominal[row].replace('___', prep).replace(/^./, s => s.toUpperCase()) + ' → Kasus?';
        }
        break;
    }
    return { ...q, prompt, group: mode === 'hybrid' ? label : '', gap,
      correction: gap === q.gap ? q.correction : gap.answer };
  }

  const modes = { hybrid: 'Hybrid', contextual: 'Contextual', abstract: 'Abstract' };
  const savedMode = store => {
    const value = store.read('etudes-blitz-mode', 'hybrid');
    return Object.hasOwn(modes, value) ? value : 'hybrid';
  };

  return { adapt, modes, savedMode };
});
