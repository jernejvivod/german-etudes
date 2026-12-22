// App shell: topic picker, topic options, the Progress checklist, and the generic drill / summary / table steps.
//
// A topic is { id, title, subtitle, intro, defaults, options, validate?, prepare?, sentences?, table?, listing?,
//   sessions: [{ label, build(settings, rnd?) → steps }] }
//   intro: text, or settings → text; prepare: async, loads the topic's data when it is opened and resolves to an error or null
//   options: [{ key, label, type: 'radio' | 'checkboxes' | 'toggle', choices?, text?, min?, inline?, round?, daily?, table? }]
//     round: shapes only the topic's own round (its length …), so it is not part of what is marked learnt (scope.js);
//     daily: the value the Daily review always uses (My Anki words), so not part of it either;
//     table: true (or value → the part of it the table holds) when the topic's table depends on it, so it is part of
//     what is marked Table learnt
//   sentences(settings, n, rnd): a drill step of n sentences in the settings' scope; a topic that has it can be marked
//     Sentences learnt and comes up in the Daily review (daily.js)
//   table(settings, rnd): the table step of the topic's fixed table (the one its "… only" session gives), which can be
//     learnt by heart; a topic that has it can be marked Table learnt and comes up in Daily tables (daily.js)
//   listing(settings): [{ title, text }] rows shown under the intro (a daily exercise's learnt topics)
// A step is { type: 'drill', label, items, hint?, hideTags?, onChecked?, onDone? } or
//   { type: 'table', label, table, topicTitle?, onChecked? }.
//   A drill's onChecked(item, ok) runs after each item's first check, onDone() when the drill reaches its summary, after
//   its mistakes review: the items answered wrong come back (mistakes.js) until each has been answered right.
//   A table's onChecked({ correct, total }) runs after each check; topicTitle names the topic it comes from (Daily
//   tables), shown above it.
// A drill item may bring its own hint, hideTags and topicTitle (the topic it comes from, shown above it): the Daily
// review mixes topics in one drill.
// A drill item may name the Anki notes it uses (notes): once it is checked right they count as shown (vocab.markShown),
// so the next rounds bring other cards; checked wrong, they are not held back (vocab.markMissed). The first answer
// counts: the mistakes review records nothing.
// A table cell's answer is a string or a list of accepted strings (the first is shown as the correction); a block with
// exact: true checks upper / lower case too (Ihr is not ihr).
(function () {
  'use strict';

  const { blitz, scores, scoreView, cues, questions, cloze, nav, mistakes, topics, vocab, store, scope, daily, progress, decisions } = window.Etudes;
  const { masteryView, practice } = window.Etudes;
  const $ = (id) => document.getElementById(id);

  // The daily exercises, shown above the topics.
  const dailies = [daily.reviewTopic(topics), daily.tablesTopic(topics)];

  // What a topic can be marked learnt for, in the daily exercises: a topic with sentences or a table (t[kind]). name: the
  // mark on the Progress screen; label: it in a sentence ("learnt for the table"); exercise: the daily exercise it feeds.
  const LEARNT = [
    { kind: 'sentences', name: 'Sentences', label: 'sentences', exercise: 'the Daily review' },
    { kind: 'table', name: 'Table', label: 'the table', exercise: 'Daily tables' },
  ];

  let screen = 'home';
  let topic = null;
  let settings = null;
  let session = null; // { steps, index }
  let preparing = null; // the current load request, if any
  let prepareError = null;
  // results: the first tries; review: the mistakes review (mistakes.js) once the round's items are done, else null.
  let drill = null; // { step, items, index, results: [{ item, grades }], review }
  let cells = []; // table inputs, block by block, each block column-major
  let cellInfo = new Map(); // input → table question with its column-major index
  let recordCell; // classic grids can be checked repeatedly
  let blocks = []; // per block { start, rows, cols }
  let wrapped = false; // Enter at the last cell went back to a blank cell once; next time it checks

  // ---------- Helpers ----------

  function saveSettings() {
    store.write(daily.settingsKey(topic), settings);
  }

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }

  function textInput(label) {
    const input = el('input');
    input.type = 'text';
    input.autocomplete = 'off';
    input.spellcheck = false;
    input.setAttribute('autocapitalize', 'off');
    input.setAttribute('aria-label', label);
    return input;
  }

  function show(id) {
    stopBlitzClock();
    stopSpeaking(); // another screen (Esc, summary, table) ends the sentence being read
    disarm(); // a round left by a click no longer waits for a second Esc or asks in the bar
    screen = id;
    if (screen === 'drill' || screen === 'blitz') {
      const quit = $(screen === 'drill' ? 'btn-quit' : 'blitz-quit');
      const destination = session?.mastery ? 'Back to Mastery' : 'Back to options';
      quit.setAttribute('aria-label', destination);
      quit.title = destination + ' (Esc twice)';
    }
    for (const s of document.querySelectorAll('.screen')) s.hidden = s.id !== id;
  }

  function tagsFragment(item) {
    const frag = document.createDocumentFragment();
    for (const tag of item.tags) frag.append(el('span', `tag ${tag.cls}`, tag.text));
    return frag;
  }

  function answerFragment(item) {
    const frag = document.createDocumentFragment();
    for (const token of cloze.solved(item)) {
      if (typeof token === 'string') frag.append(token);
      else frag.append(token.prefix, el('b', null, token.answer));
    }
    return frag;
  }

  // ---------- Reading aloud ----------

  // The solved sentence, read by a German voice after checking. On macOS the desktop app reads it with `say` (Anna):
  // Chromium's speechSynthesis there ignores the chosen voice and uses the system default, often an English one.
  // Elsewhere speechSynthesis with a German voice. No German voice: no button and no switch.
  const SPEAK_KEY = 'etudes-speak';
  const host = window.etudesHost;
  const hostSpeech = !!host?.speak; // the desktop app on macOS: `say` (see speech.js)
  // The German voice: true with hostSpeech once main has found one, a SpeechSynthesisVoice otherwise, or null.
  let voice = null;
  let replay = null; // a speechSynthesis replay waiting to start
  let speakingOn = store.read(SPEAK_KEY, true) !== false;

  function showVoice(found) {
    voice = found || null;
    $('speak-setting').hidden = !voice;
  }

  function pickVoice() {
    if (hostSpeech) return;
    const german = (window.speechSynthesis?.getVoices() || []).filter((v) => /^de(-|_|$)/i.test(v.lang));
    showVoice(german.find((v) => v.name === 'Anna') || german.find((v) => /^de-DE/i.test(v.lang)) || german[0]);
  }

  function speak(text) {
    if (!voice) return;
    if (hostSpeech) return void host.speak(text);
    const synth = window.speechSynthesis;
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.voice = voice;
    utterance.lang = voice.lang;
    utterance.rate = 0.95;
    // Chromium can drop an utterance queued right after cancel(), so a replay waits a moment.
    if (synth.speaking || synth.pending) {
      synth.cancel();
      replay = setTimeout(() => synth.speak(utterance), 50);
    } else synth.speak(utterance);
  }

  function stopSpeaking() {
    clearTimeout(replay);
    if (hostSpeech) host.stopSpeaking();
    else window.speechSynthesis?.cancel();
  }

  // ---------- Home ----------

  function renderHome() {
    function topicCard(t) {
      const card = el('button', dailies.includes(t) ? 'topic daily' : 'topic');
      card.dataset.topic = t.id;
      card.append(el('span', 'topic-title', t.title), el('span', 'topic-sub', t.subtitle || ''));
      card.addEventListener('click', () => openTopic(t, true));
      return card;
    }
    $('topics').replaceChildren(...topics.map(topicCard));
    $('daily').replaceChildren(...dailies.map(topicCard));
  }

  // Keep the cards in place so a rollover while Home is open preserves keyboard focus.
  let rolloverTimer;
  function renderDaily() {
    const now = Date.now();
    for (const t of dailies) {
      const card = $('daily').querySelector('[data-topic="' + t.id + '"]');
      const done = daily.doneToday(t.kind, now);
      const count = t.learnt().length;
      card.classList.toggle('done', done);
      card.querySelector('.topic-sub').textContent = done ? 'Done today ✓'
        : count ? `${count} learnt ${t.unit}${count === 1 ? '' : 's'} · not done yet today`
          : `No ${t.unit} marked learnt yet`;
    }
    const next = new Date(now);
    next.setHours(daily.ROLLOVER_HOURS, 0, 0, 0);
    if (next <= now) next.setDate(next.getDate() + 1);
    clearTimeout(rolloverTimer);
    rolloverTimer = setTimeout(renderDaily, next - now);
  }

  // Back on the list, the focus is on the topic just left (Enter reopens it), or on the first; from Progress, on its link.
  function goHome() {
    const from = screen;
    preparing = null; // a load finishing later must not focus the hidden options screen
    renderDaily();
    show('home');
    if (from === 'mastery' || session?.mastery) {
      session = null;
      return $('btn-mastery').focus();
    }
    if (from === 'progress') return $('btn-progress').focus();
    const cards = [...document.querySelectorAll('#home .topic')];
    (cards.find((card) => card.dataset.topic === topic?.id) || cards[0])?.focus();
  }

  // High scores is a temporary view. Going back restores the original result or settings.
  let scoreOrigin;
  function openScores(button, key = null) {
    scoreOrigin = { screen, button };
    const filter = key ? scores.describe(key).topic : screen === 'options' && topic.table ? topic.id : '';
    show('scores');
    scoreView.open(topics, filter, key);
    $('scores-back').focus();
  }

  function closeScores() {
    show(scoreOrigin.screen);
    scoreOrigin.button.focus();
  }

  // ---------- Mastery ----------

  function openMastery(returning = false) {
    session = null;
    show('mastery');
    masteryView.open(topics, startPractice, returning);
  }

  async function startPractice(rows) {
    const request = {};
    preparing = request;
    const selected = topics.filter(t => rows.some(r => r.topicId === t.id));
    const failed = new Set();
    for (const load of new Set(selected.map(t => t.prepare).filter(Boolean))) {
      try {
        if (await load()) failed.add(load);
      } catch {
        failed.add(load);
      }
      if (preparing !== request) return;
    }
    preparing = null;
    const ready = selected.filter(t => !failed.has(t.prepare)).map(t => ({
      topic: t, settings: practice.allParts(t, daily.topicSettings(t)),
    }));
    const items = vocab.withNouns(() => practice.build(ready, rows));
    if (!items.length) {
      $('mastery-note').textContent = 'No matching exercise is available right now. Deck examples depend on the current review window.';
      return;
    }
    session = { mastery: true };
    if (rows[0].kind === 'sentences') startDrill({ items });
    else {
      game = blitz.start(items, Math.random, undefined, { onAnswer: decisions.tableRecorder() });
      $('blitz-title').textContent = 'Mastery · Tables';
      showBlitz();
    }
  }

  // ---------- Progress ----------

  // Where parts are marked learnt: every topic with its parts (progress.js), each with a Sentences and a Table box where
  // that kind can hold it, and per kind a switch for the whole topic (the mark itself for a topic without parts). A
  // change saves at once and rebuilds its topic. A topic starts open when it has a tick; opened or closed, it stays so
  // for the visit. A topic's name opens its options.
  let expanded = new Set(); // the topics open on this visit

  // focusId: the topic to open, scroll to and focus (Edit in Progress); without it, the focus is on the first topic.
  function openProgress(focusId = null) {
    preparing = null; // from the options screen (Edit in Progress): a load finishing later must not focus it
    const tree = progress.tree(topics);
    expanded = new Set(tree.topics.filter((item) => item.open).map((item) => item.id));
    if (focusId) expanded.add(focusId);
    renderProgressCount(tree);
    $('progress-tree').replaceChildren(...tree.topics.map(progressTopic));
    show('progress');
    const title = focusId ? $(`progress-title-${focusId}`) : $('progress-tree').querySelector('.check-title');
    if (focusId) $(`progress-topic-${focusId}`).scrollIntoView({ block: 'start' });
    title.focus({ preventScroll: !!focusId });
  }

  function renderProgressCount({ learnt, total, marked, topics: items }) {
    $('progress-count').textContent = `${learnt} of ${total} parts learnt (ticked for either kind) · ${marked} of ${items.length} topics marked learnt`;
  }

  // A topic: a toggle showing or hiding its parts (a spacer without parts), its line (its name, a switch per kind, what
  // keeps a mark out of its daily exercise) and its options' parts.
  function progressTopic(item) {
    const title = el('button', 'link check-title', item.title);
    title.id = `progress-title-${item.id}`;
    title.dataset.topic = item.id;
    title.addEventListener('click', () => openTopic(topics.find((t) => t.id === item.id), true));
    const kinds = LEARNT.filter((l) => l.kind in item.marks);
    const line = el('div', 'check-line');
    line.append(title, ...kinds.map((l) => progressSwitch(item, l)));
    for (const { kind, name, exercise } of kinds) {
      const { state, problem } = item.marks[kind];
      const warn = state === 'partly' ? `Not in ${exercise} yet — ${problem}.` : problem;
      if (warn) line.append(el('span', 'check-warn', kinds.length > 1 ? `${name}: ${warn}` : warn));
    }
    const row = el('div', 'check-row');
    const li = el('li');
    li.id = `progress-topic-${item.id}`;
    li.append(row);
    if (!item.options.length) {
      row.append(el('span', 'check-spacer'), line);
      return li;
    }
    const options = progressParts(item);
    const toggle = el('button', 'ghost check-toggle');
    toggle.setAttribute('aria-controls', options.id);
    toggle.setAttribute('aria-label', `Parts of ${item.title}`);
    const setOpen = (open) => {
      options.hidden = !open;
      toggle.textContent = open ? '▾' : '▸';
      toggle.setAttribute('aria-expanded', String(open));
      if (open) expanded.add(item.id);
      else expanded.delete(item.id);
    };
    toggle.addEventListener('click', () => setOpen(options.hidden));
    setOpen(expanded.has(item.id));
    row.append(toggle, line);
    li.append(options);
    return li;
  }

  function checkbox(id, label, checked) {
    const input = el('input');
    input.type = 'checkbox';
    input.id = id;
    input.checked = checked;
    input.setAttribute('aria-label', label);
    return input;
  }

  // A topic's switch for a kind: with parts, checked when all are ticked, mixed when some are (a click ticks all, or
  // clears all once all are ticked), with the count; without parts, the mark itself.
  function progressSwitch(item, { kind, name, label }) {
    const { state, ticked, total } = item.marks[kind];
    const id = `progress-${item.id}-${kind}`;
    const input = checkbox(id, total ? `${item.title}: all parts learnt for ${label}` : `${item.title} learnt for ${label}`,
      total ? ticked === total : state !== 'none');
    input.indeterminate = ticked > 0 && ticked < total;
    input.addEventListener('change', () => onProgressChange(item.id, kind, id, (t) => progress.withAll(t, kind, input.checked)));
    const count = el('span', 'check-count', total ? `${ticked}/${total}` : null); // empty, it keeps the switches in line
    if (total) {
      count.id = `${id}-count`;
      input.setAttribute('aria-describedby', count.id);
    }
    const box = el('label', 'check-mark');
    box.append(input, name, count);
    return box;
  }

  // A topic's options, each a group of its parts: a box per kind that can hold the part, an empty cell where it cannot,
  // so the columns line up under their heads.
  function progressParts(item) {
    const cols = LEARNT.filter((l) => item.marks[l.kind]?.total);
    const box = el('div', `check-options${cols.length > 1 ? '' : ' single'}`);
    box.id = `progress-parts-${item.id}`;
    const head = el('div', 'check-cols');
    head.setAttribute('aria-hidden', 'true');
    head.append(...cols.map((l) => el('span', null, l.name)));
    box.append(head);
    for (const opt of item.options) {
      const name = el('div', 'check-option', opt.label);
      name.id = `progress-${item.id}-option-${opt.key}`;
      const parts = el('ul', 'check-parts');
      parts.setAttribute('role', 'group');
      parts.setAttribute('aria-labelledby', `progress-title-${item.id} ${name.id}`);
      parts.append(...opt.parts.map((part) => {
        const li = el('li', part.learnt ? 'check-part ok' : 'check-part');
        for (const { kind, label } of cols) {
          const cell = el('span', 'check-cell');
          if (part[kind] !== null) {
            const id = `progress-${item.id}-${kind}-${opt.key}-${part.value}`;
            const input = checkbox(id, `${part.label} learnt for ${label}`, part[kind]);
            input.addEventListener('change', () => onProgressChange(item.id, kind, id,
              (t, mark) => progress.withPart(t, kind, mark, opt.key, part.value, input.checked)));
            cell.append(input);
          }
          li.append(cell);
        }
        li.append(el('span', 'check-label', part.label));
        return li;
      }));
      box.append(name, parts);
    }
    return box;
  }

  // Saves a topic's mark of a kind as change(topic, mark) gives it, rebuilds the topic and the count, and puts the focus
  // back on the control (controlId) that changed it.
  function onProgressChange(id, kind, controlId, change) {
    daily.setMark(id, kind, change(topics.find((t) => t.id === id), daily.markOf(id, kind)));
    const tree = progress.tree(topics);
    renderProgressCount(tree);
    $(`progress-topic-${id}`).replaceWith(progressTopic(tree.topics.find((item) => item.id === id)));
    $(controlId).focus();
  }

  // ---------- Options ----------

  // fresh: coming from the topic list, so the topic (re)loads its data; going back from a round keeps what is loaded.
  async function openTopic(t, fresh = false) {
    topic = t;
    settings = daily.topicSettings(t);
    $('options-title').textContent = t.title;
    renderOptions();
    renderMarks();
    renderSessionButtons();
    show('options');
    if (fresh) {
      prepareError = null;
      preparing = null; // a load still running for another topic no longer matters
    }
    if (fresh && t.prepare) {
      const load = {};
      preparing = load;
      $('options-intro').textContent = 'Loading…';
      $('options-listing').hidden = true;
      validateOptions();
      let error;
      try {
        error = await t.prepare();
      } catch (err) {
        error = String(err.message || err);
      }
      if (preparing !== load) return; // another topic (or this one, afresh) was opened meanwhile
      preparing = null;
      prepareError = error;
    }
    renderIntro();
    validateOptions();
    $('options-actions').querySelector('button').focus();
  }

  function renderIntro() {
    $('options-intro').textContent = typeof topic.intro === 'function' ? topic.intro(settings) : topic.intro;
    const rows = topic.listing?.(settings) || [];
    $('options-listing').replaceChildren(...rows.map(({ title, text }) => {
      const li = el('li');
      li.append(el('b', null, title), ' ', el('span', 'muted', text));
      return li;
    }));
    $('options-listing').hidden = !rows.length;
  }

  // The quick buttons that tick the parts for the next round (progress.practise), and their tooltip when there is
  // nothing to tick.
  const PRACTISE = [
    { which: 'new', label: 'Practise what\'s new', none: 'Everything here is marked learnt' },
    { which: 'learnt', label: 'Practise what\'s learnt', none: 'Nothing here is marked learnt yet — mark parts in Progress' },
  ];

  // What a topic is marked learnt for, a line per kind it offers (topics with sentences, a table), with a link to
  // Progress, where the marks are set; for a topic with parts, the quick buttons. Hidden on the daily exercises.
  function renderMarks() {
    const box = $('options-marks');
    const kinds = LEARNT.filter((l) => topic[l.kind]);
    box.hidden = !kinds.length;
    if (!kinds.length) return void box.replaceChildren();
    const all = daily.marks();
    const [item] = progress.tree([topic], all, () => settings).topics;
    const lines = kinds.map((l) => {
      const { text, warn } = markText(l, item.marks[l.kind]);
      return el('p', warn ? 'marks-line warn' : 'marks-line', text);
    });
    const actions = el('div', 'marks-actions');
    if (item.options.length) {
      actions.append(...PRACTISE.map(({ which, label, none }) => {
        const button = el('button', null, label);
        button.id = `options-practise-${which}`;
        button.disabled = !progress.practise(topic, which, all);
        if (button.disabled) button.title = none;
        button.addEventListener('click', () => practise(which));
        return button;
      }));
    }
    const edit = el('button', 'link', 'Edit in Progress →');
    edit.addEventListener('click', () => openProgress(topic.id));
    actions.append(edit);
    box.replaceChildren(...lines, actions);
  }

  // A kind's mark (progress.tree's, with the settings shown) in words; warn: it keeps the topic out of its daily exercise.
  function markText({ label, exercise }, { state, total, text: parts, problem }) {
    const text = total ? `: ${parts}` : '';
    if (state === 'none') return { text: `Not learnt for ${label} yet` };
    if (state === 'partly') return { text: `Partly learnt for ${label}${text} — not in ${exercise} until you ${problem}`, warn: true };
    if (state === 'unfit') return { text: `Learnt for ${label}, but: ${problem}`, warn: true };
    return { text: `Learnt for ${label}${text}` };
  }

  // Ticks the parts not learnt yet (which: 'new') or those learnt ('learnt') for the next round. A combination the
  // topic cannot practise is ticked all the same; the error says why, and Start waits.
  function practise(which) {
    const preset = progress.practise(topic, which);
    if (!preset) return;
    settings = { ...settings, ...preset };
    saveSettings();
    renderOptions();
    if (!preparing) renderIntro();
    renderMarks();
    validateOptions();
    $(`options-practise-${which}`).focus(); // the re-render dropped the focused button
  }

  function choiceLabel(type, name, choice, checked, onChange) {
    const label = el('label', 'radio');
    const input = el('input');
    input.type = type;
    input.name = name;
    input.checked = checked;
    input.addEventListener('change', onChange);
    const text = el('span');
    text.append(el('b', null, choice.label));
    if (choice.detail) text.append(` · ${choice.detail}`);
    label.append(input, ' ', text);
    return label;
  }

  function renderOptions() {
    const form = $('options-form');
    form.replaceChildren();
    for (const opt of topic.options) {
      const fs = el('fieldset', opt.inline ? 'inline' : null);
      fs.append(el('legend', null, opt.label));
      if (opt.type === 'radio') {
        for (const choice of opt.choices) {
          fs.append(choiceLabel('radio', opt.key, choice, settings[opt.key] === choice.value, () => setOption(opt.key, choice.value)));
        }
      } else if (opt.type === 'checkboxes') {
        for (const choice of opt.choices) {
          fs.append(choiceLabel('checkbox', opt.key, choice, settings[opt.key].includes(choice.value), (e) => {
            const values = settings[opt.key].filter((v) => v !== choice.value);
            // Keep the topic's choice order so sessions stay predictable.
            if (e.target.checked) values.push(choice.value);
            setOption(opt.key, scope.choiceValues(opt).filter((v) => values.includes(v)));
          }));
        }
      } else if (opt.type === 'toggle') {
        fs.append(choiceLabel('checkbox', opt.key, { value: 'on', label: opt.text }, !!settings[opt.key], (e) => setOption(opt.key, e.target.checked)));
      }
      form.append(fs);
    }
  }

  // One button per session mode the topic offers; the first is the default (Enter).
  function renderSessionButtons() {
    const actions = $('options-actions');
    actions.replaceChildren();
    topic.sessions.forEach((mode, i) => {
      const button = el('button', i === 0 ? 'primary' : null, mode.label);
      if (i === 0) button.append(' ', el('kbd', null, '↵'));
      button.addEventListener('click', () => startSession(mode));
      actions.append(button);
    });
    $('topic-scores').hidden = !topic.table && topic.id !== 'daily-tables';
    if (!$('topic-scores').hidden) {
      const button = el('button', 'blitz-launch', '⚡ Blitz');
      button.title = topic.table ? 'Recall up to 20 shuffled table cells' : 'Recall every cell of each learnt table';
      button.addEventListener('click', () => startGame('blitz'));
      const modes = el('select');
      modes.id = 'blitz-mode';
      modes.setAttribute('aria-label', 'Blitz cues');
      const saved = cues.savedMode(store);
      for (const [value, label] of Object.entries(cues.modes)) {
        const option = el('option', null, label);
        option.value = value;
        option.selected = saved === value;
        modes.append(option);
      }
      modes.addEventListener('change', () => store.write('etudes-blitz-mode', modes.value));
      const launch = el('div', 'blitz-controls');
      launch.append(button);
      if (topic.table) {
        const challenge = el('button', 'blitz-challenge', '60 s');
        challenge.title = '60-second Blitz challenge · score as many correct answers as possible';
        challenge.setAttribute('aria-label', 'Start 60-second Blitz challenge');
        challenge.addEventListener('click', () => startGame('challenge'));
        launch.append(challenge);
      }
      launch.append(modes);
      const breakerButton = el('button', 'breaker-launch', 'Table Breaker');
      breakerButton.title = 'Clear every cell in random order';
      breakerButton.addEventListener('click', () => startGame('breaker'));
      actions.append(launch, breakerButton);
    }
  }

  function setOption(key, value) {
    settings[key] = value;
    saveSettings();
    if (!preparing) renderIntro();
    renderMarks(); // a mark's status depends on the single choices and switches too
    validateOptions();
  }

  // Shows the first problem with the settings (or the topic's data) and disables the start buttons while there is one.
  function validateOptions() {
    const error = preparing ? null : prepareError || scope.settingsProblem(topic, settings);
    $('options-error').textContent = error || '';
    $('options-error').hidden = !error;
    for (const button of $('options-actions').querySelectorAll('button')) button.disabled = !!error || preparing;
    return !error && !preparing;
  }

  // ---------- Session ----------

  function startSession(mode) {
    if (!validateOptions()) return;
    session = { mode, steps: vocab.withNouns(() => mode.build(settings)), index: -1 };
    nextStep();
  }

  function nextStep() {
    if (session.mastery) return openMastery(true);
    session.index++;
    const step = session.steps[session.index];
    if (!step) startSession(session.mode);
    else if (session.mode.game) playTable(step);
    else if (step.type === 'drill') startDrill(step);
    else startTable(step);
  }

  function nextStepLabel() {
    if (session.mastery) return 'Back to Mastery ↵';
    const next = session.steps[session.index + 1];
    return next ? `Continue: ${next.label} →` : 'New round';
  }

  // ---------- Blitz ----------

  let game;
  let blitzTimer = null;

  function stopBlitzClock() {
    if (blitzTimer !== null) clearInterval(blitzTimer);
    blitzTimer = null;
  }

  function updatePace(score) {
    const ms = game.elapsed();
    const pace = score.attempted && ms > 0 ? Math.round(score.correct * 60000 / ms) : '–';
    $('blitz-pace').textContent = pace + ' correct/min';
    if (!score.timed) return;
    const left = Math.ceil((blitz.CHALLENGE_MS - ms) / 1000);
    $('blitz-progress').max = blitz.CHALLENGE_MS;
    $('blitz-progress').value = blitz.CHALLENGE_MS - ms;
    $('blitz-count').textContent = score.expired
      ? (score.remaining ? 'Review · ' + score.remaining + ' left' : 'Time’s up')
      : left + ' s left';
    $('blitz-count').classList.toggle('urgent', left > 0 && left <= 10);
  }

  function tickBlitz() {
    if (game.expire()) {
      disarm();
      renderBlitz();
    } else updatePace(game.state());
  }

  const seconds = ms => (ms / 1000).toFixed(2) + ' s';

  // Keep the daily session as the navigation target while playing its source topics.
  function startGame(kind) {
    startSession({
      game: kind,
      cue: $('blitz-mode').value,
      build: topic.table ? own => [topic.table(own, Math.random)] : topic.sessions[0].build,
    });
  }

  function gameActionLabel() {
    const next = session.steps[session.index + 1];
    if (next) return 'Continue · ' + next.topicTitle + ' →';
    return topic.table ? 'Play again ↵' : 'Finish ↵';
  }

  function continueGame() {
    if (session.mastery) return openMastery(true);
    if (!topic.table && session.index + 1 === session.steps.length) goHome();
    else nextStep();
  }

  function playTable(step) {
    const { table, sourceTopic: source = topic, sourceSettings: own = settings } = step;
    const fullBoard = session.mode.game === 'breaker';
    // The grid itself is a cue. Keep its grading (including preposition case codes).
    const mode = fullBoard ? (source.id === 'adjectives' ? 'hybrid' : 'abstract') : session.mode.cue;
    const usedNouns = new Set();
    const record = decisions.tableRecorder();
    const round = blitz.start(questions.fromTable(source.id, table), Math.random, undefined, {
      mode, fullBoard, timed: session.mode.game === 'challenge', completeTable: !!step.sourceTopic, onComplete: step.onChecked,
      adapt: q => vocab.withNouns(() => cues.adapt(source, table, own, mode, q, Math.random, !fullBoard), usedNouns),
      onAnswer: (item, ok, ms) => {
        record(item, ok, ms);
        if (ok) vocab.markShown(item.notes);
        else vocab.markMissed(item.notes);
      },
    });
    if (fullBoard) return startTable(step, round);
    game = round;
    const timed = round.state().timed;
    $('blitz-title').textContent = (timed ? '⚡ 60 s · ' : '⚡ Blitz · ') + source.title + ' · ' + cues.modes[mode];
    $('blitz-hint').textContent = table.endings ? 'Type the ending. Use 0 for no ending.' :
      source.id === 'prepositions' ? (mode === 'abstract' ? table.lead : 'Type the full article in standard written German. Follow the word in brackets.') :
      source.id === 'passive' ? 'Type only the missing auxiliary.' :
      source.id === 'nouns' ? 'Type the definite article and noun.' :
      source.id === 'nominal' ? 'Type the missing preposition or name the case when asked.' : 'Type the missing form and press Enter.';
    showBlitz();
  }

  function showBlitz() {
    $('blitz-count').classList.remove('urgent');
    $('blitz-progress').setAttribute('aria-label', game.state().timed ? 'Time remaining' : 'Round progress');
    $('blitz-scores').hidden = $('blitz-options').hidden = !!session.mastery;
    $('blitz-again').textContent = session.mastery ? 'Back to Mastery ↵' : gameActionLabel();
    show('blitz');
    blitzTimer = setInterval(tickBlitz, 200);
    renderBlitz();
  }

  function renderBlitz() {
    const score = game.state();
    const { item, attempted, total, remaining, correction, correct, median, combo, longest } = score;
    const input = $('blitz-input');
    $('blitz-progress').max = total;
    $('blitz-progress').value = score.cleared;
    $('blitz-count').textContent = remaining ? 'Review · ' + remaining + ' left' : attempted + ' / ' + total;
    updatePace(score);
    if (!item || score.expired || remaining) stopBlitzClock();
    $('blitz-streak').textContent = remaining || !item ? 'Best combo ×' + longest : 'Combo ×' + combo;
    $('blitz-form').hidden = !item;
    $('blitz-result').hidden = !!item;
    $('blitz-hint').hidden = !item;
    const feedback = $('blitz-feedback');
    feedback.classList.toggle('miss', !!correction);
    // Save at the deadline even if the player leaves during the review.
    if (score.expired && item) scores.save(game);
    if (!item) {
      $('blitz-group').textContent = score.timed ? '60-second challenge' :
        correct === total ? 'Perfect round' : 'All mistakes cleared';
      $('blitz-prompt').textContent = score.timed ? correct + ' correct in 60 seconds' :
        correct + ' / ' + total + ' correct on first try';
      const results = score.timed ? [attempted + ' attempts', (attempted - correct) + ' missed'] : [];
      if (median !== null) results.push('Median ' + seconds(median));
      feedback.textContent = results.join(' · ');
      const { record, best } = session.mastery ? {} : scores.save(game);
      const previous = score.timed ? best?.correct + ' in 60 s' : best?.correct + ' / ' + total;
      $('blitz-best').textContent = record ? 'New personal best!' :
        best ? 'Personal best · ' + previous + ' · ' + seconds(best.median) : '';
      $('blitz-again').focus();
      return;
    }

    $('blitz-group').textContent = item.group;
    if (session.mastery) $('blitz-hint').textContent = item.hint;
    $('blitz-prompt').textContent = item.prompt;
    input.readOnly = !!correction;
    if (!correction) input.value = '';
    $('blitz-submit').textContent = correction ? 'Next ↵' : 'Check ↵';
    feedback.textContent = correction ? 'Correct answer · ' + correction :
      remaining ? (score.timed ? 'Time’s up · ' + correct + ' correct · Untimed review' : 'Try the missed prompts again.') :
      attempted ? '✓ ' + correct + ' correct · Median ' + seconds(median) : '';
    input.focus();
  }

  $('blitz-form').addEventListener('submit', event => {
    event.preventDefault();
    if (armed?.by === 'click') return;
    if (game.state().correction) game.resume();
    else game.answer($('blitz-input').value);
    renderBlitz();
  });
  $('blitz-again').addEventListener('click', continueGame);
  for (const id of ['blitz-quit', 'blitz-options']) $(id).addEventListener('click', () => requestLeave('quit'));

  // ---------- Drill ----------

  function startDrill(step) {
    drill = { step, items: step.items, index: 0, results: [], review: null };
    show('drill');
    renderItem();
  }

  // An item's own setting first: the Daily review mixes topics in one drill.
  const hidesTags = (item) => !!(item.hideTags ?? drill.step.hideTags);

  // The item on screen: the round's, or the one the mistakes review is at.
  function current() {
    return drill.review ? drill.review.queue[0] : drill.items[drill.index];
  }

  function isChecked() {
    return drill.review ? drill.review.last !== null : drill.results.length > drill.index;
  }

  // The round's share checked; in the mistakes review, the share answered right, from 0 again.
  function updateProgress() {
    const { review } = drill;
    const done = review ? (review.total - mistakes.left(review)) / review.total : drill.results.length / drill.items.length;
    $('progress-fill').style.width = `${done * 100}%`;
    if (review) $('progress-text').textContent = mistakes.counter(review); // a right answer counts at once
  }

  // The item's tags (shown: false leaves them out until checked), after the mistakes review's own.
  function renderTags(item, shown) {
    $('tags').replaceChildren(drill.review ? el('span', 'tag review', 'Mistakes') : '', shown ? tagsFragment(item) : '');
  }

  function renderItem() {
    stopSpeaking();
    const item = current();
    const { review } = drill;

    // The note opens the mistakes review, on its first item until it is checked through.
    const note = $('drill-note');
    note.hidden = review?.tries !== 0;
    note.textContent = note.hidden ? '' : mistakes.note(review); // set once shown, so screen readers announce it
    $('progress-text').textContent = review ? mistakes.counter(review) : `${drill.index + 1} / ${drill.items.length}`;
    updateProgress();
    $('source').textContent = item.topicTitle || '';
    $('source').hidden = !item.topicTitle;
    renderTags(item, !hidesTags(item));
    $('drill-hint').textContent = item.hint ?? drill.step.hint ?? '';

    const prompt = $('prompt');
    prompt.hidden = !item.prompt;
    if (item.prompt) prompt.replaceChildren(el('span', 'prompt-label', item.prompt.label), item.prompt.text);

    const sentence = $('sentence');
    sentence.replaceChildren();
    for (const token of item.tokens) {
      if (typeof token === 'string') {
        sentence.append(token);
        continue;
      }
      const gap = el('span', token.slot === 'rewrite' ? 'gap rewrite' : 'gap');
      const input = textInput(token.label || token.slot);
      if (token.slot === 'rewrite' || token.explicitZero) input.setAttribute('aria-describedby', 'prompt');
      if (!token.prefix) input.classList.add('word');
      if (token.placeholder) input.placeholder = token.placeholder;
      gap.append(token.prefix, input);
      sentence.append(gap);
    }

    $('feedback').hidden = true;
    $('btn-check').hidden = false;
    $('btn-next').hidden = true;
    sentence.querySelector('input').focus();
  }

  function checkItem() {
    const item = current();
    const inputs = [...$('sentence').querySelectorAll('input')];
    const grades = cloze.grade(item, inputs.map((i) => i.value));

    grades.forEach(({ gap, value, ok }, i) => {
      if (gap.punctuation) inputs[i].value = value;
      inputs[i].disabled = true;
      inputs[i].classList.add(ok ? 'ok' : 'bad');
      if (!ok) inputs[i].after(el('span', 'fix', cloze.correction(gap)));
    });

    const allOk = grades.every((g) => g.ok);
    if (drill.review) drill.review = mistakes.check(drill.review, allOk);
    else {
      drill.results.push({ item, grades });
      decisions.record(item.topic ? topics.find(t => t.id === item.topic) : topic, item, grades);
      if (allOk) vocab.markShown(item.notes);
      else vocab.markMissed(item.notes);
      drill.step.onChecked?.(item, allOk);
    }
    updateProgress();

    if (hidesTags(item)) renderTags(item, true);

    const solution = item.feedback?.(item, grades) ?? item;
    const answer = el('p', 'answer');
    answer.append(answerFragment(solution));
    const verdict = el('p', `verdict ${allOk ? 'ok' : 'bad'}`, allOk ? '✓ Richtig' : '✗ Not quite');
    const spoken = cloze.text(solution);
    if (!voice) pickVoice(); // a browser's voices may load only after the page
    if (voice) {
      const listen = el('button', 'ghost listen', '🔊 Listen');
      listen.title = 'Read the sentence aloud (L)';
      // Keep the focus on Next, so Enter still moves on after a click.
      listen.addEventListener('mousedown', (e) => e.preventDefault());
      listen.addEventListener('click', () => speak(spoken));
      verdict.append(listen);
    }
    $('feedback').replaceChildren(verdict, answer, el('p', 'why', solution.explain));
    $('feedback').hidden = false;
    if (speakingOn) speak(spoken);

    $('btn-check').hidden = true;
    $('btn-next').hidden = false;
    $('btn-next').focus();
  }

  // After the round's last item, its mistakes review, if it has mistakes; the summary once that is done. The review
  // stays on drill.review for the summary.
  function nextItem() {
    if (drill.review) {
      const review = mistakes.next(drill.review);
      if (!review) return showSummary();
      drill.review = review;
      return renderItem();
    }
    drill.index++;
    if (drill.index < drill.items.length) return renderItem();
    drill.review = mistakes.start(mistakes.missed(drill.results));
    if (drill.review) renderItem();
    else showSummary();
  }

  // ---------- Summary ----------

  function showSummary() {
    drill.step.onDone?.();
    const missed = drill.results.filter(mistakes.wrong);
    $('summary-score').textContent = `${drill.results.length - missed.length} / ${drill.results.length} sentences correct`;
    $('summary-review').textContent = drill.review ? mistakes.outcome(drill.review) : '';
    $('summary-review').hidden = !drill.review;

    const list = $('mistakes');
    list.replaceChildren();
    for (const { item, grades } of missed) {
      const sent = el('div', 'sent');
      sent.append(answerFragment(item));
      const wrong = grades.filter((g) => !g.ok).map((g) => cloze.typed(g.gap, g.value));
      const meta = el('div', 'meta');
      meta.append(`${[item.topicTitle, ...item.tags.map((t) => t.text)].filter(Boolean).join(' · ')} — you wrote `, el('span', 'given', wrong.join(', ')));
      const li = el('li');
      li.append(sent, meta);
      list.append(li);
    }
    list.hidden = missed.length === 0;

    $('btn-summary-next').textContent = nextStepLabel();
    show('summary');
    $('btn-summary-next').focus();
  }

  // ---------- Table ----------

  let board = null;

  function startTable(step, round = null) {
    board = round;
    $('breaker').hidden = !board;
    $('table-title').hidden = !!board;
    $('table-instructions').hidden = !!board;
    $('btn-table-check').hidden = !!board;
    $('btn-table-next').hidden = !!board;
    $('tables').classList.toggle('breaking', !!board);
    wrapped = false;
    const spec = step.table;
    const prompts = questions.fromTable((step.sourceTopic || topic).id, spec);
    recordCell = decisions.tableRecorder();
    $('table-source').textContent = step.topicTitle || '';
    $('table-source').hidden = !step.topicTitle;
    $('table-title').textContent = spec.title;
    $('table-lead').textContent = spec.lead;
    const container = $('tables');
    container.classList.toggle('wide', !!spec.wide);
    container.replaceChildren();
    cells = [];
    cellInfo = new Map();
    blocks = [];

    spec.blocks.forEach((block, b) => {
      const rows = block.rows.length;
      const cols = block.cols.length;
      blocks.push({ start: cells.length, rows, cols });

      const blockEl = el('div', 'block');
      if (block.title) blockEl.append(el('h3', block.cls, block.title));
      if (block.sub) blockEl.append(el('p', 'sub', block.sub));

      // Column-major DOM order, so Tab walks down each column.
      const grid = el('div', 'grid');
      grid.style.gridTemplateRows = `repeat(${rows + 1}, auto)`;
      grid.style.gridTemplateColumns = `auto repeat(${cols}, 1fr)`;
      grid.append(el('span'));
      for (const label of block.rows) grid.append(el('span', 'rowlabel', label));
      block.cols.forEach((col, c) => {
        const head = el('span', `head ${col.cls || ''}`, col.head);
        if (col.sub) head.append(el('span', 'head-sub', col.sub));
        grid.append(head);
        block.rows.forEach((rowLabel, r) => {
          const input = textInput([block.title, col.label || col.head, rowLabel].filter(Boolean).join(' '));
          if (board) input.disabled = true;
          const cell = el('div', 'cell');
          cell.append(input);
          grid.append(cell);
          cellInfo.set(input, { idx: cells.length, ...prompts[cells.length] });
          cells.push(input);
        });
      });
      blockEl.append(grid);
      container.append(blockEl);
    });

    $('table-score').hidden = true;
    $('btn-table-retry').hidden = true;
    $('btn-table-next').textContent = board ? 'Play again' : nextStepLabel();
    show('table');
    if (board) renderBreaker();
    else cells[0].focus();
  }

  function cellAt(b, c, r) {
    const block = blocks[b];
    if (!block || c < 0 || c >= block.cols || r < 0 || r >= block.rows) return -1;
    return block.start + c * block.rows + r;
  }

  function boardCell(item) {
    return cells[cellAt(item.b, item.c, item.r)];
  }

  function renderBreaker() {
    const { item, cleared, total, correction, correct, remaining } = board.state();
    const status = $('breaker-feedback');
    const button = $('breaker-check');
    $('breaker-scores').hidden = !!item;
    $('breaker-progress').max = total;
    $('breaker-progress').value = cleared;
    $('breaker-count').textContent = cleared + ' / ' + total + ' cleared';
    status.classList.toggle('miss', !!correction);
    // Keep the active block still. Reveal the entire solved table at the end.
    Array.from($('tables').children).forEach((block, i) => {
      block.hidden = !!item && i !== item.b;
    });
    if (!item) {
      $('tables').classList.remove('breaking');
      $('breaker-prompt').textContent = correct === total ? 'Perfect clear!' : 'Board cleared!';
      status.textContent = correct + ' / ' + total + ' correct on first try';
      const { record, best } = scores.save(board);
      status.textContent += record ? ' · New personal best!' : ' · Best ' + best.correct + '/' + total + ' · ' + seconds(best.median);
      button.textContent = gameActionLabel();
      button.focus();
      return;
    }
    const input = boardCell(item);
    $('breaker-prompt').textContent = item.prompt;
    button.textContent = correction ? 'Next ↵' : 'Check ↵';
    status.textContent = correction ? 'Correct answer · ' + correction :
      remaining ? 'Review · ' + remaining + ' left' :
      item.topicId === 'prepositions' ? 'Type A, D, G or W for a two-way preposition.' :
      item.topicId === 'nouns' ? 'Type the definite article and noun.' :
      item.topicId === 'determiners' ? 'Use 0 for no ending.' : 'Fill the highlighted cell and press Enter.';
    input.disabled = false;
    input.readOnly = !!correction;
    input.classList.add('target');
    input.classList.toggle('bad', !!correction);
    input.setAttribute('aria-describedby', 'breaker-prompt breaker-feedback');
    if (!correction) input.value = '';
    input.focus();
  }

  function submitBreaker() {
    if (armed?.by === 'click') return;
    const { item, correction } = board.state();
    if (!item) return continueGame();
    const input = boardCell(item);
    if (correction) {
      board.resume();
      input.value = '↻';
    } else {
      if (!input.value.trim()) return input.focus();
      board.answer(input.value);
      if (board.state().correction) return renderBreaker();
      input.value = item.gap.answer || '∅';
      input.classList.add('ok');
    }
    input.classList.remove('target');
    input.removeAttribute('aria-describedby');
    input.disabled = true;
    renderBreaker();
  }

  $('breaker-check').addEventListener('click', submitBreaker);

  function onTableKey(e) {
    const info = cellInfo.get(e.target);
    // This handler runs before the document's Enter guard. A held key must not grade the grid.
    if (!info || e.isComposing || (e.key === 'Enter' && e.repeat)) return;
    if (board) {
      if (e.key === 'Enter') {
        e.preventDefault();
        submitBreaker();
      }
      return;
    }
    const input = e.target;
    const { idx, b, c, r } = info;
    let target = -1;

    if (e.key === 'Enter') {
      e.preventDefault();
      // Next editable cell; at the end, go back once to a cell still blank (some answers are blank, e.g. "ein-∅"), then check.
      target = cells.findIndex((cell, i) => i > idx && !cell.readOnly);
      if (target < 0 && !wrapped) {
        target = cells.findIndex((cell) => !cell.readOnly && !cell.value.trim());
        wrapped = target >= 0;
      }
      if (target < 0) checkTable();
    } else if (e.key === 'ArrowDown') {
      target = cellAt(b, c, r + 1);
    } else if (e.key === 'ArrowUp') {
      target = cellAt(b, c, r - 1);
    } else if (e.key === 'ArrowRight' && input.selectionStart === input.value.length) {
      target = c + 1 < blocks[b].cols ? cellAt(b, c + 1, r) : cellAt(b + 1, 0, r);
    } else if (e.key === 'ArrowLeft' && input.selectionEnd === 0) {
      target = c > 0 ? cellAt(b, c - 1, r) : b > 0 ? cellAt(b - 1, blocks[b - 1].cols - 1, r) : -1;
    }

    if (target >= 0) {
      e.preventDefault();
      cells[target].focus();
      cells[target].select();
    }
  }

  // The correction badge, if any, sits right after its input.
  function removeFix(input) {
    if (input.nextElementSibling?.classList.contains('fix')) input.nextElementSibling.remove();
  }

  function checkTable() {
    const step = session.steps[session.index];
    const tableEndings = step.table.endings;
    let correct = 0;
    for (const input of cells) {
      removeFix(input);
      const question = cellInfo.get(input);
      const { gap } = question;
      const ok = cloze.isCorrectGap(gap, input.value);
      recordCell(question, ok);
      input.classList.toggle('ok', ok);
      input.classList.toggle('bad', !ok);
      input.readOnly = ok;
      if (ok) correct++;
      else input.after(el('span', 'fix', tableEndings ? cloze.display(gap.answer) : gap.answer));
    }

    const perfect = correct === cells.length;
    const score = $('table-score');
    score.textContent = `${correct} / ${cells.length} ${perfect ? '— perfekt!' : 'correct'}`;
    score.hidden = false;
    step.onChecked?.({ correct, total: cells.length });
    $('btn-table-retry').hidden = perfect;
    (perfect ? $('btn-table-next') : $('btn-table-retry')).focus();
  }

  function retryTable() {
    wrapped = false;
    const wrong = cells.filter((i) => i.classList.contains('bad'));
    for (const input of wrong) {
      input.value = '';
      input.classList.remove('bad');
      removeFix(input);
    }
    $('table-score').hidden = true;
    $('btn-table-retry').hidden = true;
    wrong[0]?.focus();
  }

  // ---------- Wiring ----------

  // Esc goes up one level, Shift+Esc and ← Topics to the topic list, ✕ to the options (nav.js). On a drill or table a
  // key quits the round only on a second press within 2 s (the toast); a click asks first in the bar, once something in
  // the round would be lost.
  // back: where Stay puts the focus back, where it was when the bar came up.
  let armed = null; // { target: 'options' | 'home', by: 'key', timer } or { target, by: 'click', back, at }
  const ARMED_TEXT = { options: 'Press Esc again to quit this round', home: 'Press ⇧Esc again to go to the topic list' };
  const LEAVE_TEXT = { options: 'Leave this round? Its score won\'t be kept.', home: 'Leave this round for the topic list? Its score won\'t be kept.' };
  const ASKING = '#drill .bar > button, #table .bar > button, #blitz .bar > button'; // the round's ← Topics and ✕

  // A table with every cell right is done: leaving it loses nothing.
  function tableDone() {
    return cells.every((c) => c.readOnly);
  }

  // Leaving now would lose something: a drill with an item checked (so also one in its mistakes review), a table with a
  // cell filled and not yet all right.
  // The cards' seen / missed marks are saved on each check, so it is the round's score that goes.
  function roundDirty() {
    if (screen === 'blitz') return game.state().attempted > 0 || !!$('blitz-input').value.trim();
    if (screen === 'drill') return drill.results.length > 0;
    if (screen === 'table' && board) {
      const { item, attempted } = board.state();
      return !!item && (attempted > 0 || !!boardCell(item).value.trim());
    }
    if (screen === 'table') return !tableDone() && cells.some((c) => c.value.trim());
    return false;
  }

  function disarm() {
    if (armed) clearTimeout(armed.timer);
    armed = null;
    $('toast').hidden = true;
    $('confirm-leave').hidden = true;
  }

  function leave(target) {
    if (target === 'home') goHome();
    else if (session?.mastery) openMastery(true);
    else openTopic(topic);
  }

  function armKey(target) {
    disarm();
    armed = { target, by: 'key', timer: setTimeout(disarm, 2000) };
    $('toast').hidden = false; // shown before the text changes, so screen readers announce it
    $('toast').textContent = ARMED_TEXT[target];
  }

  // The bar, in place of the toast; asking for the other target keeps where the focus goes back to.
  function armClick(target) {
    const back = armed?.back ?? document.activeElement;
    disarm();
    armed = { target, by: 'click', back, at: Date.now() };
    $('confirm-leave-text').textContent = LEAVE_TEXT[target];
    $('confirm-leave').hidden = false;
    $('btn-stay').focus({ focusVisible: true }); // a stray Enter stays
  }

  // Closes the bar and puts the focus back in the round: where it was, or where the round goes on.
  function stay() {
    const back = armed?.back;
    disarm();
    back?.focus();
    if (back && back !== document.body && document.activeElement === back) return;
    if (screen === 'drill') (isChecked() ? $('btn-next') : $('sentence').querySelector('input')).focus();
    else cells.find((c) => !c.readOnly)?.focus();
  }

  // A double-click on ← Topics or ✕ opens the bar; only a later click of the same button leaves.
  const CLICK_TARGET = { quit: 'options', topics: 'home' };
  const CONFIRM_AFTER = 500; // ms

  function requestLeave(via) {
    if (armed?.by === 'click' && armed.target === CLICK_TARGET[via] && Date.now() - armed.at < CONFIRM_AFTER) return;
    const finished = (screen === 'blitz' && !game.state().item)
      || (screen === 'table' && board && !board.state().item);
    const action = nav.leaveAction({ screen: finished ? 'summary' : screen, via, armed, dirty: roundDirty() });
    if (!action) return;
    if (action.go) leave(action.go);
    else if (action.stay) stay();
    else if (action.by === 'click') armClick(action.arm);
    else armKey(action.arm);
  }

  function onEscape(toTopics) {
    if (screen === 'scores') return toTopics ? goHome() : closeScores();
    requestLeave(toTopics ? 'shift-esc' : 'esc');
  }

  function onKey(e) {
    if (e.isComposing) return;
    // A held Esc would arm and leave in one press; Ctrl / Alt / Cmd+Esc belong to the system. With the bar up, Esc stays
    // and Shift+Esc goes on to the topic list (nav.js).
    if (e.key === 'Escape') {
      if (!e.repeat && !e.ctrlKey && !e.altKey && !e.metaKey) onEscape(e.shiftKey);
      return;
    }
    // The bar is up: Tab moves between Leave and Stay, Enter and Space click the focused button; nothing else reaches the
    // round (L, the drill's Enter).
    if (armed?.by === 'click') {
      if (e.key === 'Tab') {
        e.preventDefault();
        (document.activeElement === $('btn-stay') ? $('btn-leave') : $('btn-stay')).focus();
      }
      return;
    }
    // L replays the solved sentence (the inputs are read-only once checked, so it types nothing).
    if (screen === 'drill' && isChecked() && e.key?.toLowerCase() === 'l' && !e.metaKey && !e.ctrlKey) {
      e.preventDefault();
      return $('feedback').querySelector('.listen')?.click();
    }
    // A held Enter would alternate check / next and submit empty answers.
    if (e.key === 'Enter' && e.repeat) return e.preventDefault();
    if (e.key !== 'Enter' || e.target.tagName === 'BUTTON' || e.target.tagName === 'SELECT') return;
    if (screen === 'options') {
      e.preventDefault();
      startSession(topic.sessions[0]);
    } else if (screen === 'drill') {
      // preventDefault also stops the keypress from clicking the button that receives focus.
      e.preventDefault();
      if (isChecked()) nextItem();
      else checkItem();
    }
  }

  renderHome();
  window.addEventListener('focus', renderDaily); // also catch waking up after rollover
  // macOS: main looks the voice up at start-up (it takes a moment); button and switch appear once it has one.
  if (hostSpeech) host.hasVoice().then((found) => showVoice(found), () => showVoice(null));
  else {
    pickVoice();
    window.speechSynthesis?.addEventListener('voiceschanged', pickVoice);
  }
  $('speak-toggle').checked = speakingOn;
  $('speak-toggle').addEventListener('change', (e) => {
    speakingOn = e.target.checked;
    store.write(SPEAK_KEY, speakingOn);
    if (!speakingOn) stopSpeaking();
  });
  for (const button of document.querySelectorAll('.to-topics')) button.addEventListener('click', () => requestLeave('topics'));
  // A click on the round's ← Topics or ✕ keeps the focus in the round, for Stay to come back to.
  for (const button of document.querySelectorAll(ASKING)) {
    button.addEventListener('mousedown', (e) => e.preventDefault());
  }
  $('btn-quit').addEventListener('click', () => requestLeave('quit'));
  $('btn-leave').addEventListener('click', () => armed && leave(armed.target));
  $('btn-stay').addEventListener('click', stay);
  // A press (main button) anywhere but the bar and the buttons that ask means Stay; the click then goes on as usual.
  document.addEventListener('pointerdown', (e) => {
    if (armed?.by === 'click' && e.button === 0 && !e.target.closest(`#confirm-leave, ${ASKING}`)) stay();
  }, true);
  $('btn-scores').addEventListener('click', () => openScores($('btn-scores')));
  $('topic-scores').addEventListener('click', () => openScores($('topic-scores')));
  $('blitz-scores').addEventListener('click', () => openScores($('blitz-scores'), game.recordKey));
  $('breaker-scores').addEventListener('click', () => openScores($('breaker-scores'), board.recordKey));
  $('scores-back').addEventListener('click', closeScores);
  $('btn-progress').addEventListener('click', () => openProgress());
  $('btn-mastery').addEventListener('click', () => openMastery());
  $('btn-check').addEventListener('click', checkItem);
  $('btn-next').addEventListener('click', nextItem);
  $('btn-summary-next').addEventListener('click', nextStep);
  $('tables').addEventListener('keydown', onTableKey);
  $('btn-table-check').addEventListener('click', checkTable);
  $('btn-table-retry').addEventListener('click', retryTable);
  $('btn-table-next').addEventListener('click', nextStep);
  document.addEventListener('keydown', onKey);
  goHome();
})();
