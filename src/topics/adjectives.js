// Topic: German adjective endings (strong, weak, mixed) — data, sentence generator and session.
// Loaded as a plain script in the renderer (registers in Etudes.topics) and via require() in tests.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory(require('../core/cloze.js'), require('../core/declension.js'), require('../core/lexicon.js'), require('../core/vocab.js'),
      require('../core/verbs.js'), require('../core/adjective-contexts.js'));
  } else {
    root.Etudes.topics.push(factory(root.Etudes.cloze, root.Etudes.declension, root.Etudes.lexicon, root.Etudes.vocab, root.Etudes.verbs, root.Etudes.adjectiveContexts));
  }
})(globalThis, function (cloze, declension, lexicon, vocab, verbs, contexts) {
  'use strict';

  const { gap, fillTemplate, pick, pickWeighted, remember, shuffle, gaps, display } = cloze;

  const { CASES, GENDERS, CASE_LABELS, GENDER_LABELS, CASE_ROWS, GENDER_COLS, ADJ_ENDINGS, DET_ENDINGS } = declension;
  const { NOUNS, degreeStems } = lexicon;
  const VARIANTS = ['strong', 'weak', 'mixed'];

  // Degrees of comparison, and participles used as adjectives (p1: der schlafende Hund, p2: das reparierte Auto).
  // The superlative takes the definite article or a possessive ("der älteste", "mein bester"): never ein, kein or no
  // article, and "dieser älteste" sounds odd.
  // nom: an adjective used as a noun (der Bekannte, ein Bekannter) — people only, so no neuter; and no article only in the
  // plural, outside the genitive (Deutsche, mit Verwandten).
  const DEGREES = ['pos', 'comp', 'sup', 'p1', 'p2', 'nom'];
  const DEGREE_LABELS = { pos: 'Grundform', comp: 'Komparativ', sup: 'Superlativ', p1: 'Partizip I', p2: 'Partizip II', nom: 'Nominalisiert' };
  // Whether a degree fits a cell (gender and case only matter for nom, and are left out where any cell will do).
  function degreeFits(degree, variant, gender, caseKey) {
    if (degree === 'sup') return variant !== 'strong';
    if (degree !== 'nom' || !gender) return true;
    return gender !== 'n' && !(variant === 'strong' && (gender !== 'pl' || caseKey === 'gen'));
  }
  const isParticiple = (degree) => degree === 'p1' || degree === 'p2';
  const isGraded = (degree) => degree === 'comp' || degree === 'sup';

  // ---------- Participles ----------

  const lemmas = (...list) => n => list.includes(n.lemma);
  const not = (...list) => n => !list.includes(n.lemma);
  const inContext = (...names) => (n, plural) => names.includes(contexts.profile(n, plural)?.context);
  const isVehicle = inContext('vehicle');
  const notSold = inContext('note', 'taxi', 'transit', 'light', 'key', 'post', 'aircraft', 'boat', 'document');
  const product = (n, plural) => !n.part && (!notSold(n, plural) || ['Buch', 'Karte', 'Postkarte'].includes(n.lemma))
    && !['Blatt', 'Kontaktlinse', 'Taschentuch'].includes(n.lemma) && (plural || !contexts.wornInPairs.has(n.lemma));
  const portable = inContext('accessory', 'note', 'document', 'hair', 'pencil');
  const outerwear = lemmas('Mantel', 'Jacke', 'Regenjacke', 'Hut', 'Mütze', 'Kopftuch');
  const carried = (n, plural) => !n.big && !n.part && (plural || !n.mass) && portable(n, plural)
    && n.lemma !== 'Kontaktlinse';
  const misplaced = (n, plural) => carried(n, plural) || outerwear(n) || contexts.wornInPairs.has(n.lemma);
  const washable = inContext('laundry', 'fabric');
  const baked = lemmas('Brot', 'Weißbrot', 'Graubrot', 'Breze', 'Kuchen', 'Keks', 'Muffin');
  const meal = inContext('meal', 'soup');
  const groceries = n => !meal(n) && !baked(n) && !['Wasser', 'Erbse', 'Kichererbse', 'Bohne', 'Hülsenfrucht'].includes(n.lemma);
  const valuable = lemmas('Computer', 'Handy', 'Uhr', 'Armbanduhr', 'Handtasche', 'Portemonnaie', 'Geldbörse', 'Schmuck', 'Ring', 'Halskette', 'Bild');
  const repairable = lemmas('Computer', 'Handy', 'Uhr', 'Armbanduhr', 'Lampe', 'Kopierer', 'Drucker', 'Rasierapparat',
    'Kühlschrank', 'Herd', 'Spülmaschine', 'Waschmaschine', 'Kaffeemaschine', 'Wecker', 'Klimaanlage', 'Brille');
  const adult = n => !n.child && !['Baby', 'Kind', 'Enkelkind', 'Zwilling'].includes(n.lemma);
  const marries = n => adult(n) && !n.onlyOne && !n.family && !['Witwe', 'Witwer', 'Braut', 'Bräutigam', 'Ehemann', 'Ehefrau'].includes(n.lemma);

  // Each participle selects a matching set of sentences in adjective-contexts.
  const partizip1 = (inf) => inf + 'd';
  function participle(form, inf, cat, { fits, ext = [], context = inf, extend = false } = {}) {
    const v = verbs.verb(inf);
    if (!v) throw new Error(`Adjektivendungen: the verb module cannot conjugate "${inf}"`);
    return { form, inf, cat, fits, ext, context, extend, stems: form === 'p1' ? [partizip1(inf)] : v.pii };
  }
  const PARTICIPLES = [
    participle('p1', 'lachen', 'person', { fits: not('Witwe', 'Witwer'), ext: ['laut', 'fröhlich'] }),
    participle('p1', 'weinen', 'person', { ext: ['leise', 'bitterlich'] }),
    participle('p1', 'warten', 'person', { fits: not('Baby'), ext: ['seit Stunden', 'draußen'] }),
    participle('p1', 'schlafen', 'person', { fits: not('Witwe', 'Witwer'), ext: ['tief', 'friedlich'] }),
    participle('p1', 'spielen', 'person', { fits: lemmas('Kind', 'Junge', 'Mädchen', 'Enkelkind', 'Zwilling'), ext: ['draußen'], context: 'playground' }),
    participle('p2', 'verletzen', 'person', { ext: ['schwer', 'leicht'] }),
    participle('p2', 'einladen', 'person', { fits: adult, ext: ['zum Essen', 'zur Feier'] }),
    participle('p2', 'verheiraten', 'person', { fits: marries, ext: ['seit Kurzem', 'glücklich'] }),
    participle('p2', 'stressen', 'person', { fits: adult, ext: ['sichtlich'] }),

    participle('p1', 'schlafen', 'animal', { fits: not('Insekt'), ext: ['tief', 'friedlich'] }),
    participle('p1', 'spielen', 'animal', { fits: lemmas('Hund', 'Katze', 'Tier', 'Affe', 'Kalb'), ext: ['ausgelassen'] }),
    participle('p2', 'verletzen', 'animal', { ext: ['schwer', 'leicht'] }),
    participle('p2', 'retten', 'animal', { ext: ['gestern', 'aus dem Wasser'] }),

    participle('p2', 'waschen', 'thing', {
      fits: n => washable(n) || ['Hemd', 'Hose', 'Bluse', 'Jeans', 'Taschentuch'].includes(n.lemma),
      ext: ['frisch', 'gerade'], extend: true,
    }),
    participle('p2', 'reinigen', 'thing', { fits: lemmas('Brille', 'Sonnenbrille', 'Kontaktlinse'), ext: ['frisch', 'gründlich'] }),
    participle('p2', 'öffnen', 'thing', {
      fits: lemmas('Brief', 'Päckchen', 'Paket', 'Einschreiben', 'Briefumschlag', 'Kuvert', 'Büchse'), ext: ['bereits', 'vorsichtig'],
    }),
    participle('p2', 'falten', 'thing', { fits: lemmas('Zettel', 'Blatt', 'Brief', 'Notiz', 'Taschentuch'), ext: ['mehrfach', 'sorgfältig'] }),
    participle('p2', 'kaufen', 'thing', { fits: product, ext: ['gestern', 'vor Kurzem'], extend: true }),
    participle('p2', 'bestellen', 'thing', { fits: product, ext: ['online', 'telefonisch'] }),
    participle('p2', 'finden', 'thing', { fits: misplaced, ext: ['gestern', 'im Flur'] }),
    participle('p2', 'verlieren', 'thing', { fits: misplaced, ext: ['gestern', 'am Montag'] }),
    participle('p2', 'vergessen', 'thing', { fits: (n, pl) => carried(n, pl) || outerwear(n), ext: ['im Bus', 'im Zug'] }),
    participle('p2', 'stehlen', 'thing', { fits: n => valuable(n) || isVehicle(n), ext: ['gestern', 'letzte Woche'] }),
    participle('p2', 'reparieren', 'thing', { fits: n => repairable(n) || isVehicle(n), ext: ['gerade', 'kürzlich'] }),
    participle('p2', 'parken', 'thing', { fits: isVehicle, ext: ['falsch', 'vor dem Haus'] }),

    participle('p1', 'kochen', 'food', { fits: lemmas('Wasser', 'Milch', 'Suppe') }),
    participle('p1', 'dampfen', 'food', { fits: lemmas('Kaffee', 'Tee', 'Suppe') }),
    participle('p2', 'kaufen', 'food', { fits: groceries, ext: ['gestern', 'frisch'], context: 'groceries', extend: true }),
    participle('p2', 'backen', 'food', { fits: baked, ext: ['frisch', 'selbst'], extend: true }),
    participle('p2', 'zubereiten', 'food', { fits: meal, ext: ['frisch', 'liebevoll'], extend: true }),
    participle('p2', 'kühlen', 'food', { fits: inContext('drink'), ext: ['gut'] }),

    participle('p1', 'anhalten', 'weather', { fits: not('Luft', 'Wetter', 'Gewitter', 'Sturm', 'Schnee') }),
    participle('p2', 'ankündigen', 'weather', { fits: not('Luft', 'Wetter'), ext: ['für heute', 'für morgen'] }),
    participle('p1', 'wachsen', 'quality', { fits: not('Humor', 'Ehrlichkeit', 'Vernunft', 'Talent', 'Geduld', 'Energie'), ext: ['stetig'] }),
  ];

  function adjectivesFor(noun, degree = 'pos', plural = false) {
    const pair = contexts.profile(noun, plural);
    if (!pair) return lexicon.adjectivesFor(noun, degree);
    if (pair.context === 'note' && degree === 'sup') return ['wichtig'];
    if (isGraded(degree) && pair.comparison) return pair.comparison;
    const stems = [...pair.preferred, ...pair.acceptable];
    return degree === 'pos' ? stems : stems.filter(a => lexicon.COMPARISON[a]);
  }

  // The adjectives — or participles, for p1 / p2 — a noun takes in a degree.
  function wordsFor(noun, degree, plural = false) {
    if (!isParticiple(degree)) return adjectivesFor(noun, degree, plural);
    return PARTICIPLES.filter((p) => p.form === degree && p.cat === noun.cat && (!p.fits || p.fits(noun, plural)));
  }

  // ---------- Adjectives used as nouns ----------

  // Built-in ones; with the Anki option, the deck's learnt ones too (der / die Verwandte), weighted by their card.
  const NOMINALS = ['Bekannt', 'Verwandt', 'Erwachsen', 'Deutsch', 'Krank', 'Arbeitslos', 'Jugendlich', 'Fremd', 'Angestellt', 'Reisend', 'Verlobt'];
  // One's own: "mein Bekannter", "unsere Verwandten" (not "sein Fremder").
  const OWN_NOMINALS = new Set(['Bekannt', 'Verwandt', 'Verlobt', 'Angestellt']);
  const MEANT = { m: 'ein Mann', f: 'eine Frau', pl: 'mehrere Leute' };

  // A stand-in noun for an adjective used as a noun, so the person frames and determiners are chosen as for any noun.
  // The deck's carry their card (note) and are picked by it like any deck noun (vocab.prefer, pickDue): alone where
  // enough fit the cell, with the built-in ones otherwise (some cells need a possessive: "unserer Verwandten"). A deck
  // stem replaces the built-in one of the same stem.
  function nominalNoun(variant, gender, caseKey, rnd, avoid, source) {
    const asNoun = (stem, note) => ({ cat: 'person', g: gender === 'pl' ? 'm' : gender, lemma: stem,
      own: OWN_NOMINALS.has(stem), onlyOne: stem === 'Verlobt', note });
    const fitting = (nouns) => nouns.filter((n) => framesFor(variant, gender, caseKey, n, 'nom').length);
    const builtin = fitting(NOMINALS.map((stem) => asNoun(stem)));
    const pool = source === 'anki' ? vocab.prefer(fitting(vocab.nominals.map((x) => asNoun(x.stem, x.note))), builtin) : builtin;
    return vocab.pickNoun(pool, rnd, { recent: avoid });
  }

  const VARIANT_HINTS = { strong: 'no article', weak: 'der / dieser / jeder', mixed: 'ein / kein / mein' };

  const DETERMINERS = {
    weak: [
      { stem: 'd', table: 'der', weight: 5 },
      { stem: 'dies', table: 'dies', weight: 2 },
      { stem: 'jed', table: 'dies', weight: 1, countSg: true },
      { stem: 'all', table: 'dies', weight: 1, plOnly: true },
    ],
    mixed: [
      { stem: 'ein', table: 'ein', weight: 5, countSg: true },
      { stem: 'kein', table: 'ein', weight: 3 },
      ...['mein', 'dein', 'sein', 'ihr', 'unser'].map((stem) => ({ stem, kind: 'poss', table: 'ein', weight: 1 })),
    ],
  };

  // Plural needs countable nouns; strong singular (no article) only sounds natural with mass nouns, and qualities only
  // without the definite article ("große Geduld", not "die große Geduld"). With caseKey: only nouns some frame of that
  // case takes with a determiner of the variant.
  // source 'anki': the learner's nouns (vocab.js) where enough fit, the built-in ones too otherwise.
  // degree: comparative and superlative need a gradable adjective; no superlative quality ("seine größte Geduld").
  function nounPool(variant, gender, source = 'builtin', caseKey = null, degree = 'pos') {
    const form = gender === 'pl'
      ? (n) => n.pl
      : (n) => n.g === gender && n.sg && (variant !== 'strong' || n.mass);
    function fits(n) {
      if (!n.cat || !form(n) || (n.cat === 'quality' && (variant === 'weak' || degree === 'sup'))) return false;
      if (!caseKey) return wordsFor(n, degree, gender === 'pl').length > 0;
      return framesFor(variant, gender, caseKey, n, degree).length > 0;
    }
    return vocab.pool(NOUNS, fits, source);
  }

  // countSg: singular countable nouns only — no plural "ein", and "einen großen Respekt" / "jedes frische Obst" sound unnatural.
  // No kein where the frame doesn't take it or with a quality, no possessive where it doesn't fit ("unsere Person", "sein Schnee", "ihre Mütter").
  function determinerPool(variant, gender, noun, frame, degree = 'pos') {
    const plural = gender === 'pl';
    return DETERMINERS[variant].filter((d) => (plural ? !d.countSg : !d.plOnly && !(d.countSg && noun.mass))
      && !(d.stem === 'kein' && (!frame.kein || noun.cat === 'quality')) && !frame.no?.includes(d.stem)
      && !(d.kind === 'poss' && (!vocab.possessiveFits(noun, plural) || frame.part?.inf === 'finden'))
      && !(d.kind === 'poss' && isParticiple(degree) && noun.lemma === 'Mädchen')
      && !(d.kind === 'poss' && isGraded(degree) && contexts.ageInGroup.has(noun.lemma))
      && !(d.stem === 'unser' && !plural && (contexts.personalItems.has(noun.lemma) || noun.lemma === 'Verlobt'))
      && !(degree === 'comp' && d.kind === 'poss' && !plural && !noun.mass && noun.cat !== 'person')
      && !(degree === 'sup' && d.stem !== 'd' && d.kind !== 'poss')
      // A comparative needs something to compare with, which jeder / alle / kein leave out ("jedem süßeren Baby").
      && !(degree === 'comp' && ['jed', 'all', 'kein'].includes(d.stem)));
  }

  // The frames of a case that take the noun, with a determiner of the variant (and, for participles, one that fits).
  function framesFor(variant, gender, caseKey, noun, degree = 'pos') {
    const plural = gender === 'pl';
    if (isGraded(degree) && !adjectivesFor(noun, degree, plural).length) return [];
    const frames = isParticiple(degree)
      ? wordsFor(noun, degree, plural).flatMap(part => contexts.participleFrames(part.context, caseKey, noun, variant).map(f => ({ ...f, part })))
      : contexts.frames(noun, caseKey, plural, degree, variant);
    return frames.filter(f => variant === 'strong' || determinerPool(variant, gender, noun, f, degree).length);
  }

  // degree 'comp' / 'sup': the adjective is typed whole, from its basic form ("alt" → "älteren"); 'p1' / 'p2': the
  // participle, from the infinitive ("schlafen" → "schlafende"), now and then with a word before it (gestern gekaufte);
  // 'nom': the adjective is the noun ("mit dem Bekannt[en]"), and the prompt says who is meant.
  function buildItem(variant, gender, caseKey, rnd = Math.random, avoidLemmas = [], source = 'builtin', degree = 'pos', usedFrames) {
    if (!degreeFits(degree, variant, gender, caseKey)) throw new Error(`no ${degree} with ${variant} endings for ${gender} ${caseKey}`);
    const ci = CASES.indexOf(caseKey);
    const plural = gender === 'pl';
    const nominal = degree === 'nom';
    const noun = nominal ? nominalNoun(variant, gender, caseKey, rnd, avoidLemmas, source)
      : vocab.pickNoun(nounPool(variant, gender, source, caseKey, degree), rnd, { recent: avoidLemmas, reserveMass: variant !== 'strong' || gender === 'pl' });
    const options = framesFor(variant, gender, caseKey, noun, degree);
    // Vary the sentence only after drawing the noun, preserving deck rotation.
    const fresh = usedFrames && options.filter(f => !usedFrames.has(f.t));
    const frame = pick(fresh?.length ? fresh : options, rnd);
    usedFrames?.add(frame.t);
    const { part } = frame;
    let adj = part?.inf ?? noun.lemma;
    if (!part && !nominal) {
      const words = adjectivesFor(noun, degree, plural);
      const profile = contexts.profile(noun, plural);
      const preferred = profile ? words.filter(w => profile.preferred.includes(w)) : [];
      adj = pick(preferred.concat(words), rnd);
    }
    const ext = part?.ext.length && (part.extend || rnd() < 0.35) ? pick(part.ext, rnd) : null;
    const dets = variant === 'strong' ? [] : determinerPool(variant, gender, noun, frame, degree);
    const possessives = noun.family ? dets.filter(d => d.kind === 'poss') : [];
    const det = variant === 'strong' ? null : pickWeighted(possessives.length ? possessives : dets, rnd);
    const ending = ADJ_ENDINGS[variant][gender][ci];

    const np = [];
    if (det) np.push(gap('det', 'article ending', det.stem, DET_ENDINGS[det.table][gender][ci]), ' ');
    if (ext) np.push(ext, ' ');
    if (degree === 'pos' || nominal) np.push(gap('adj', 'adjective ending', adj, ending));
    else {
      // The grey word stays as written at the start of a sentence: "alt", "schlafen" (the answer is capitalized).
      const [stem, ...others] = part ? part.stems : degreeStems(adj, degree);
      np.push(gap('adj', `${DEGREE_LABELS[degree]} of ${adj}`, '', stem + ending, { alts: others.map((o) => o + ending), placeholder: adj, keepCase: true }));
    }
    if (!nominal) np.push(' ', (plural ? noun.pl : noun.sg)[ci]);

    return {
      variant,
      gender,
      case: caseKey,
      degree,
      adj,
      ext,
      noun: noun.lemma,
      notes: vocab.notesOf(noun),
      det: det ? det.stem : null,
      frame: frame.t,
      ...(nominal && { prompt: { label: 'Gemeint', text: MEANT[gender] } }),
      tokens: fillTemplate(frame.t, [np], plural),
    };
  }

  // quick: every case × variant once, each variant covering all four genders; full: every cell.
  // degrees: rotated through each variant's sentences (the superlative skips the strong ones; superlative only = weak and mixed).
  function buildRound(settings, rnd = Math.random) {
    return vocab.withNouns(() => generateRound(settings, rnd));
  }

  function generateRound({ mode = 'quick', order = 'shuffle', vocab: source = 'builtin', degrees = ['pos'] } = {}, rnd = Math.random) {
    const variants = VARIANTS.filter((v) => degrees.some((d) => degreeFits(d, v)));
    let combos = [];
    for (const variant of variants) {
      if (mode === 'full') {
        for (const gender of GENDERS) for (const c of CASES) combos.push({ variant, gender, case: c });
      } else {
        const genders = shuffle(GENDERS, rnd);
        CASES.forEach((c, i) => combos.push({ variant, gender: genders[i], case: c }));
      }
    }
    if (order === 'grouped') {
      combos = variants.flatMap((v) => shuffle(combos.filter((x) => x.variant === v), rnd));
    } else {
      combos = shuffle(combos, rnd);
    }
    const turn = {};
    for (const x of combos) {
      const fitting = (g) => degrees.filter((d) => degreeFits(d, x.variant, g, x.case));
      // A cell no chosen degree fits (a neuter one with only nom) drops out; in a quick round it takes the first gender
      // that fits instead (a full round has that cell already).
      if (mode === 'quick' && !fitting(x.gender).length) x.gender = GENDERS.find((g) => fitting(g).length) ?? x.gender;
      const fit = fitting(x.gender);
      if (!fit.length) continue;
      turn[x.variant] ??= Math.floor(rnd() * fit.length);
      x.degree = fit[turn[x.variant]++ % fit.length];
    }
    const recent = [];
    const usedFrames = new Set();
    const cells = combos.filter(x => x.degree);
    // The small built-in pool has to supply four mass nouns per gender.
    // Draw those first and leave flexible plurals until last. Keep the
    // displayed order and Anki's due-weighted draw order unchanged.
    const priority = x => x.gender === 'pl' ? 2 : x.variant === 'strong' ? 0 : 1;
    const builtin = source === 'builtin' || !vocab.nouns.some(n => n.cat);
    const draw = builtin && mode === 'full' ? cells.toSorted((a, b) => priority(a) - priority(b)) : cells;
    for (const x of draw) {
      x.item = buildItem(x.variant, x.gender, x.case, rnd, recent, source, x.degree, usedFrames);
      remember(recent, x.item.noun);
    }
    return cells.map(x => x.item);
  }

  function explain(item) {
    const ending = endingRule(item);
    if (item.degree === 'pos') return ending;
    if (item.degree === 'nom') {
      return `An adjective used as a noun (der ${item.adj}e, ein ${item.adj}er): written with a capital, it keeps the adjective endings. ${ending}`;
    }
    if (isParticiple(item.degree)) {
      const word = gaps(item).find((g) => g.slot === 'adj').answer;
      const stem = item.degree === 'p1' ? `${partizip1(item.adj)} (Partizip I: the infinitive + d)` : `${verbs.verb(item.adj).pii[0]} (Partizip II)`;
      const ext = item.ext ? ` What belongs to the participle stands before it: ${item.ext} ${word}.` : '';
      return `${item.adj} → ${stem}, used as an adjective with the usual ending. ${ending}${ext}`;
    }
    const stem = degreeStems(item.adj, item.degree)[0];
    const form = `${item.adj} → ${stem}- (${DEGREE_LABELS[item.degree]})`;
    const sup = item.degree === 'sup' ? ' The superlative takes der / die / das or a possessive, never ein or kein.' : '';
    return `${form}, then the usual ending. ${ending}${sup}`;
  }

  function endingRule(item) {
    const ci = CASES.indexOf(item.case);
    const adjEnd = display(ADJ_ENDINGS[item.variant][item.gender][ci]);
    if (item.variant === 'strong') {
      // Strong endings copy the dieser-endings, except genitive m/n.
      const dies = DET_ENDINGS.dies[item.gender][ci];
      if (display(dies) !== adjEnd) {
        return `No article → strong ending, but genitive m/n is the exception: ${adjEnd} (the noun already shows the case with -(e)s).`;
      }
      return `No article → the adjective carries the case signal itself: ${adjEnd}, like dies${dies}.`;
    }
    const det = gaps(item).find((g) => g.slot === 'det');
    const detWord = det.prefix.toLowerCase() + det.answer;
    if (item.variant === 'weak') {
      return `"${detWord}" already shows case and gender → weak ending ${adjEnd} (-e for nom. singular and acc. f/n, -en everywhere else).`;
    }
    if (det.answer === '') {
      return `"${detWord}" has no ending here → the adjective must show gender and case: strong ending ${adjEnd}.`;
    }
    return `"${detWord}" already shows the case → weak ending ${adjEnd}.`;
  }

  function toCloze(item) {
    return {
      ...item,
      tags: [
        { text: item.variant, cls: item.variant },
        { text: CASE_LABELS[item.case], cls: 'plain' },
        { text: GENDER_LABELS[item.gender], cls: `g-${item.gender}` },
        ...(item.degree !== 'pos' ? [{ text: DEGREE_LABELS[item.degree], cls: 'plain' }] : []),
      ],
      explain: explain(item),
    };
  }

  function endingsTable() {
    return {
      title: 'Endings from memory',
      endings: true,
      lead: 'Adjective endings only. Each column runs Nom → Akk → Dat → Gen.',
      blocks: VARIANTS.map((variant) => ({
        title: variant,
        sub: VARIANT_HINTS[variant],
        cls: variant,
        rows: CASE_ROWS,
        cols: GENDER_COLS,
        answers: GENDERS.map((g) => ADJ_ENDINGS[variant][g]),
      })),
    };
  }

  // Comparative and predicative superlative ("am ältesten") of the round's adjectives.
  function degreesTable(items) {
    const adjs = [...new Set(items.filter((i) => isGraded(i.degree)).map((i) => i.adj))];
    return {
      title: 'Komparativ und Superlativ',
      lead: 'The comparative and the superlative with "am" of this round\'s adjectives.',
      blocks: [{
        rows: adjs,
        cols: [{ head: 'Komparativ', sub: 'älter' }, { head: 'Superlativ', sub: 'am ältesten' }],
        answers: [
          adjs.map((a) => degreeStems(a, 'comp')),
          adjs.map((a) => degreeStems(a, 'sup').map((s) => `am ${s}en`)),
        ],
      }],
    };
  }

  // Both participles of the round's participle verbs.
  function participlesTable(items) {
    const infs = [...new Set(items.filter((i) => isParticiple(i.degree)).map((i) => i.adj))];
    return {
      title: 'Partizipien',
      lead: 'Partizip I (the infinitive + d) and Partizip II of this round\'s verbs.',
      blocks: [{
        rows: infs,
        cols: [{ head: 'Partizip I', sub: 'schlafend' }, { head: 'Partizip II', sub: 'geschlafen' }],
        answers: [infs.map((inf) => [partizip1(inf)]), infs.map((inf) => verbs.verb(inf).pii)],
      }],
    };
  }

  function drillStep(settings, items, typedWhole) {
    const typed = typedWhole ? ' · Komparativ, Superlativ, Partizip: type the whole word from the grey one (älteren, schlafende)' : '';
    return {
      type: 'drill',
      label: 'Sentences',
      hint: `Tab moves between gaps · leave a gap empty (or type -) for no ending · typing the whole word also counts${typed}`,
      hideTags: !settings.hints,
      items: items.map(toCloze),
    };
  }

  // Whether the items have a Komparativ, Superlativ or Partizip, typed as a whole word.
  const typedWhole = (items) => items.some((i) => i.degree !== 'pos' && i.degree !== 'nom');

  // n sentences in the settings' scope, for the Daily review: shuffled rounds of the chosen mode until there are enough.
  function sentences(settings, n, rnd = Math.random) {
    let items = [];
    while (items.length < n) {
      const round = buildRound({ ...settings, order: 'shuffle' }, rnd);
      if (!round.length) break; // no cell fits the degrees: nothing to add
      items.push(...round);
    }
    items = items.slice(0, n);
    return drillStep(settings, items, typedWhole(items));
  }

  function focused(settings, [, variant, c, gender], n, rnd) {
    const degrees = settings.degrees.filter(d => degreeFits(d, variant, gender, c));
    if (!degrees.length || !VARIANTS.includes(variant) || !CASES.includes(c) || !GENDERS.includes(gender)) return;
    const recent = [];
    const usedFrames = new Set();
    const items = Array.from({ length: n }, () => {
      const item = buildItem(variant, gender, c, rnd, recent, settings.vocab, pick(degrees, rnd), usedFrames);
      remember(recent, item.noun);
      return item;
    });
    return drillStep(settings, items, typedWhole(items));
  }

  function tableStep() {
    return { type: 'table', label: 'Endings table', table: endingsTable() };
  }

  // The degrees and participles tables come first when the round has them, so the forms are fresh.
  function startSteps(settings, rnd = Math.random) {
    const items = buildRound(settings, rnd);
    const has = (test) => items.some((i) => test(i.degree));
    return [
      ...(has(isGraded) ? [{ type: 'table', label: 'Komparativ und Superlativ', table: degreesTable(items) }] : []),
      ...(has(isParticiple) ? [{ type: 'table', label: 'Partizipien', table: participlesTable(items) }] : []),
      drillStep(settings, items, typedWhole(items)),
      tableStep(),
    ];
  }

  return {
    id: 'adjectives',
    title: 'Adjektivendungen',
    subtitle: 'Adjective endings — strong, weak and mixed, in every case; also with the comparative, the superlative and participles.',
    intro: vocab.intro('Fill in the article and adjective endings in a sentence for every case and variant, then write out the three ending tables from memory. With Komparativ or Superlativ, type the whole adjective from its basic form; with a Partizip, the whole participle from the infinitive (schlafen → der schlafende Hund).', (n) => n.cat),
    defaults: { mode: 'quick', order: 'shuffle', hints: true, vocab: 'anki', degrees: ['pos'] },
    prepare: vocab.prepare,
    options: [
      vocab.OPTION,
      {
        key: 'mode', label: 'Round', type: 'radio', round: true, choices: [
          { value: 'quick', label: 'Quick', detail: '12 sentences — every case × variant, genders rotated' },
          { value: 'full', label: 'Full', detail: '48 sentences — every case × gender × variant' },
        ],
      },
      {
        key: 'degrees', label: 'Adjective', type: 'checkboxes', min: 1, choices: [
          { value: 'pos', label: 'Grundform', detail: 'der alte Mann' },
          { value: 'comp', label: 'Komparativ', detail: 'der ältere Mann' },
          { value: 'sup', label: 'Superlativ', detail: 'der älteste Mann · with der or a possessive' },
          { value: 'p1', label: 'Partizip I', detail: 'der schlafende Hund · die seit Stunden wartenden Gäste' },
          { value: 'p2', label: 'Partizip II', detail: 'das reparierte Auto · das gestern gekaufte Buch' },
          { value: 'nom', label: 'Nominalisiert', detail: 'der Bekannte, ein Bekannter, mit Verwandten · your deck\'s ones, those due soon and hard most often' },
        ],
      },
      {
        key: 'order', label: 'Order', type: 'radio', round: true, choices: [
          { value: 'shuffle', label: 'Shuffled' },
          { value: 'grouped', label: 'Grouped', detail: 'strong → weak → mixed' },
        ],
      },
      { key: 'hints', label: 'Hints', type: 'toggle', text: 'Show case & gender before answering' },
    ],
    sentences, focused,
    extraTables() {
      const degrees = Object.keys(lexicon.COMPARISON).map(adj => ({ adj, degree: 'comp' }));
      const participles = PARTICIPLES.map(p => ({ adj: p.inf, degree: p.form }));
      return [degreesTable(degrees), participlesTable(participles)];
    },
    table: tableStep,
    sessions: [
      {
        label: 'Start',
        build: startSteps,
      },
      { label: 'Endings table only', build: () => [tableStep()] },
    ],

    CASES, GENDERS, VARIANTS, DEGREES, ADJ_ENDINGS, DET_ENDINGS, framesFor, PARTICIPLES,
    nounPool, adjectivesFor, wordsFor, buildItem, buildRound, explain, degreesTable, participlesTable,
  };
});
