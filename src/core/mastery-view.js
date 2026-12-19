// Mastery is read-only except for launching a practice round. The detail buttons
// include the status and evidence in text so the colour scale is optional.
(function (e) {
  'use strict';

  const { mastery, practice, studyDay, declension } = e;
  const $ = id => document.getElementById(id);
  const kinds = { sentences: 'Sentences', table: 'Tables' };
  const labels = Object.keys(kinds);
  const list = $('mastery-list');
  const selector = $('mastery-kind');
  const note = $('mastery-note');
  let openDetail;
  let origin;
  let launch;
  let priorities;

  function el(tag, cls, text) {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  const pct = r => Math.round(r.accuracy * 1000) / 10 + '%';
  const score = r => r.correct + '/' + r.count;
  function last(row) {
    const days = studyDay.daysSince(row.last);
    return days <= 0 ? 'today' : days === 1 ? 'yesterday' : days + ' days ago';
  }

  function start(button, rows) {
    origin = button.dataset.decision ? { decision: button.dataset.decision } : { id: button.id };
    note.textContent = 'Preparing practice…';
    launch(rows);
  }

  function actions() {
    const { weak, neglected } = priorities[selector.value];
    for (const [mode, title, pool] of [
      ['weak', 'Practise weak spots', weak], ['neglected', 'Review neglected', neglected],
    ]) {
      const button = $('mastery-' + mode);
      button.textContent = title + ' · ' + pool.length;
      button.disabled = !pool.length;
      button.onclick = () => start(button, practice.select(pool, mode));
    }
    note.textContent = 'Up to 10 prompts per round. Neglected decisions were last practised at least a week ago.';
  }

  function result(row, matrix) {
    const button = el('button', 'mastery-result ' + (matrix ? 'matrix-result' : 'line-result'));
    button.dataset.status = row.status;
    button.dataset.decision = row.id;
    const slow = priorities[row.kind].slow.has(row.id);
    const time = row.timed ? (row.median / 1000).toFixed(2) + ' s' : '';
    const status = mastery.statuses[row.status];
    const when = last(row);
    const detail = [pct(row), status, row.correct + ' of ' + row.count + ' correct',
      'last practised ' + when, time && 'median ' + time + ' over ' + row.timed + ' timed attempts',
      slow && 'slow for this topic'].filter(Boolean).join(', ');
    button.setAttribute('aria-label', 'Practise ' + [kinds[row.kind], row.group, row.label, detail].join(', '));
    button.title = row.label + ' · ' + detail;
    if (!matrix) button.append(el('span', 'decision-name', row.label));
    const mark = el('span', 'mastery-mark');
    mark.append(el('b', null, pct(row)), el('span', null, row.status === 'new' ? 'Early' : status));
    button.append(mark, el('span', 'evidence', score(row) + ' · ' + when));
    if (time) button.append(el('span', 'recall', time + (slow ? ' · Slow' : '')));
    button.addEventListener('click', () => start(button, [row]));
    return button;
  }

  function matrix(title, rows, yLabels, xLabels, coords) {
    const cells = new Map(rows.map(r => [JSON.stringify(coords(r)), r]));
    const grid = el('table', 'mastery-matrix');
    grid.setAttribute('aria-label', title);
    const header = grid.createTHead().insertRow();
    header.append(el('td'));
    for (const x of xLabels) {
      const th = el('th', null, x);
      th.scope = 'col';
      header.append(th);
    }
    const body = grid.createTBody();
    for (const y of yLabels) {
      const line = body.insertRow();
      const th = el('th', null, y);
      th.scope = 'row';
      line.append(th);
      for (const x of xLabels) {
        const row = cells.get(JSON.stringify([y, x]));
        const cell = line.insertCell();
        if (row) cell.append(result(row, true));
        else {
          cell.textContent = '—';
          cell.setAttribute('aria-label', 'No attempts');
        }
      }
    }
    return grid;
  }

  function breakdown(topic, kind, group, rows) {
    const section = el('section', 'mastery-group');
    section.append(el('h3', null, group));
    const title = [topic.title, kinds[kind], group].join(' · ');
    const endings = ['adjectives', 'determiners'].includes(topic.id);
    const coords = r => JSON.parse(r.id).slice(-2);
    if (kind === 'sentences' && endings) {
      const { CASES, GENDERS, CASE_LABELS, GENDER_LABELS } = declension;
      section.append(matrix(title, rows, CASES.map(c => CASE_LABELS[c]), GENDERS.map(g => GENDER_LABELS[g]), row => {
        const [c, g] = coords(row);
        return [CASE_LABELS[c], GENDER_LABELS[g]];
      }));
    } else if (kind === 'table' && (endings || new Set(rows.map(r => coords(r)[1])).size > 1)) {
      const axis = i => [...new Set(rows.map(r => coords(r)[i]))];
      const standard = endings && ['strong', 'mixed', 'weak', 'ein-words', 'der-words'].includes(group);
      const ys = standard ? declension.CASE_ROWS : axis(0);
      const xs = standard ? declension.GENDER_COLS.map(col => col.head) : axis(1);
      section.append(matrix(title, rows, ys, xs, coords));
    } else {
      rows.sort((a, b) => a.accuracy - b.accuracy || a.label.localeCompare(b.label, 'de'));
      for (const row of rows) section.append(result(row, false));
    }
    return section;
  }

  function toggle(button, topic, kind, rows, detail) {
    const closing = button.getAttribute('aria-expanded') === 'true';
    for (const other of list.querySelectorAll('[aria-expanded="true"]')) {
      other.setAttribute('aria-expanded', 'false');
      $(other.getAttribute('aria-controls')).replaceChildren();
    }
    openDetail = null;
    if (closing) return;
    openDetail = button.id;
    selector.value = kind;
    actions();
    button.setAttribute('aria-expanded', 'true');
    detail.append(el('h2', null, topic.title + ' · ' + kinds[kind]));
    const groups = Map.groupBy(rows, r => r.group);
    for (const group of [...groups.keys()].sort((a, b) => a.localeCompare(b, 'de'))) {
      detail.append(breakdown(topic, kind, group, groups.get(group)));
    }
  }

  function overview(topic, history) {
    const line = el('div', 'mastery-line');
    line.append(el('b', null, topic.title));
    const detail = el('div', 'mastery-detail');
    detail.id = 'mastery-detail-' + topic.id;
    for (const kind of labels) {
      const rows = history[kind].filter(r => r.topicId === topic.id);
      if (!rows.length) {
        line.append(el('span', 'muted', '—'));
        continue;
      }
      const total = mastery.totals(rows);
      const button = el('button', 'topic-result');
      button.id = 'mastery-' + kind + '-' + topic.id;
      button.setAttribute('aria-expanded', 'false');
      button.setAttribute('aria-controls', detail.id);
      button.setAttribute('aria-label', [topic.title, kinds[kind], pct(total), score(total)].join(', '));
      button.append(el('b', null, pct(total)), el('span', 'muted', score(total)));
      button.addEventListener('click', () => {
        toggle(button, topic, kind, rows, detail);
        line.scrollIntoView({ block: detail.childElementCount ? 'start' : 'nearest' });
      });
      line.append(button);
    }
    list.append(line, detail);
  }

  function open(topics, onStart, returning) {
    if (!returning) openDetail = origin = null;
    launch = onStart;
    const active = new Set(topics.map(t => t.id));
    const history = Object.fromEntries(labels.map(k => [k, mastery.list(k).filter(r => active.has(r.topicId))]));
    priorities = Object.fromEntries(labels.map(k => [k, practice.priorities(history[k])]));
    const empty = labels.every(k => !history[k].length);
    $('mastery-actions').hidden = empty;
    list.replaceChildren();
    if (empty) {
      note.textContent = 'No attempts yet. Check a sentence, a table or a Blitz prompt to start tracking. Earlier high scores stay separate.';
    } else {
      if (!history[selector.value].length) selector.value = labels.find(k => history[k].length);
      actions();
      const header = el('div', 'mastery-line mastery-head');
      for (const title of ['Topic', ...Object.values(kinds)]) header.append(el('span', null, title));
      list.append(header);
      for (const topic of topics) overview(topic, history);
      if (openDetail) $(openDetail)?.click();
    }
    const back = origin?.decision ? [...list.querySelectorAll('[data-decision]')].find(b => b.dataset.decision === origin.decision)
      : origin?.id ? $(origin.id) : null;
    (back && !back.disabled ? back : $('mastery-back')).focus();
  }

  selector.addEventListener('change', () => {
    // Close the other mode's panel so restoring it after a practice round
    // cannot change the shortcut the learner just chose.
    if (openDetail) $(openDetail).click();
    actions();
  });
  e.masteryView = { open };
})(globalThis.Etudes);
