(function (root) {
  'use strict';
  const { scores, cues } = root.Etudes;
  const $ = id => document.getElementById(id);
  const topicFilter = $('scores-topic');
  const gameFilter = $('scores-game');
  const seconds = ms => (ms / 1000).toFixed(2) + ' s';
  const date = at => new Date(at).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'medium' });
  let titles;
  let records;

  function el(tag, text, cls) {
    const node = document.createElement(tag);
    if (text !== undefined) node.textContent = text;
    if (cls) node.className = cls;
    return node;
  }

  function svg(tag, attrs, text) {
    const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const [name, value] of Object.entries(attrs)) node.setAttribute(name, value);
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function chart(series, speed) {
    const rows = series.history;
    const first = rows[0].at;
    const last = rows.at(-1).at;
    const peak = rows.reduce((max, r) => Math.max(max, speed ? r.median / 1000 : r.correct), 0);
    const top = !speed && !series.timed ? series.size : Math.max(1, Math.ceil(peak));
    const points = rows.map(r => ({
      x: last === first ? 410 : 60 + (r.at - first) / (last - first) * 700,
      y: 162 - 140 * (speed ? r.median / 1000 : r.correct) / top,
    }));
    const label = speed ? 'Median seconds per answer. Lower is better.' : 'Correct answers. Higher is better.';
    const graph = svg('svg', { viewBox: '0 0 800 200', role: 'img', 'aria-label': label + ' See round history for exact values.' });
    for (const n of [0, 0.5, 1]) {
      const y = 162 - n * 140;
      graph.append(svg('line', { x1: 60, x2: 760, y1: y, y2: y, stroke: 'var(--border)' }));
      graph.append(svg('text', { x: 49, y: y + 5, 'text-anchor': 'end' }, n * top + (speed ? ' s' : '')));
    }
    graph.append(svg('text', { x: 60, y: 190 }, date(first)));
    if (last !== first) graph.append(svg('text', { x: 760, y: 190, 'text-anchor': 'end' }, date(last)));
    graph.append(svg('polyline', {
      points: points.map(p => p.x + ',' + p.y).join(' '), fill: 'none', stroke: 'var(--accent)', 'stroke-width': 2.5,
    }));
    points.forEach(({ x, y }, i) => {
      const r = rows[i];
      const dot = svg('circle', { cx: x, cy: y, r: rows.length > 80 ? 3 : 5, fill: 'var(--accent)', stroke: 'var(--surface)' });
      dot.append(svg('title', {}, date(r.at) + ' · ' + r.correct + '/' + r.attempted + ' · ' + seconds(r.median)));
      graph.append(dot);
    });
    return graph;
  }

  function history(series) {
    const box = el('div', undefined, 'score-detail');
    if (!series.history.length) {
      box.append(el('p', 'Only the personal best was saved for this setup. Play again to start its graph.', 'muted'));
      return box;
    }
    const header = el('div', undefined, 'score-chart-head');
    const metric = el('select');
    metric.setAttribute('aria-label', 'Graph metric');
    metric.append(el('option', 'Correct answers'), el('option', 'Median time (lower is better)'));
    header.append(el('strong', 'Progress over time'), metric);
    const plot = el('div');
    const draw = () => plot.replaceChildren(chart(series, metric.selectedIndex === 1));
    metric.addEventListener('change', draw);
    draw();
    box.append(header, plot);
    if (series.history.length === 1) box.append(el('p', 'Play this setup again to connect the first two points.', 'muted'));
    const log = el('details', undefined, 'score-log');
    log.append(el('summary', 'Round history (' + series.history.length + ')'));
    log.addEventListener('toggle', () => {
      if (!log.open || log.children.length > 1) return;
      const table = el('table');
      const heading = el('tr');
      for (const column of ['Played', 'Correct', 'Accuracy', 'Median']) heading.append(el('th', column));
      table.append(heading);
      for (const r of series.history.slice().reverse()) {
        const tr = el('tr');
        for (const value of [date(r.at), r.correct + ' / ' + r.attempted, Math.round(100 * r.correct / r.attempted) + '%', seconds(r.median)]) {
          tr.append(el('td', value));
        }
        table.append(tr);
      }
      log.append(table);
    });
    box.append(log);
    return box;
  }

  function render(selected) {
    const rows = records.filter(r => (!topicFilter.value || topicFilter.value === r.topic)
      && (!gameFilter.value || gameFilter.value === r.game));
    const list = $('score-list');
    list.replaceChildren();
    $('scores-note').textContent = rows.length
      ? 'Personal bests by setup. Open a row to see each round. Only first attempts count.'
      : 'No scores yet for this selection. Finish a game to set a personal best.';
    for (const r of rows) {
      const row = el('details', undefined, 'score-row');
      const summary = el('summary');
      const title = el('div');
      const setup = [r.game, cues.modes[r.mode], !r.timed && r.size + ' cells'].filter(Boolean).join(' · ');
      title.append(el('strong', titles.get(r.topic) || r.topic), el('span', setup), el('small', r.scope, 'muted'));
      const best = el('div', undefined, 'score-value');
      best.append(el('strong', r.best.correct + (r.timed ? ' in 60 s' : ' / ' + r.size)),
        el('span', seconds(r.best.median) + ' median'),
        el('small', r.best.at ? date(r.best.at) : 'Earlier best · undated', 'muted'));
      summary.append(title, best);
      row.append(summary);
      const expand = () => {
        if (row.open && row.children.length === 1) row.append(history(r));
      };
      row.addEventListener('toggle', expand);
      list.append(row);
      if (r.key === (selected || rows[0].key)) {
        row.open = true;
        expand();
      }
    }
  }

  function open(topics, topicId, selected) {
    titles = new Map(topics.filter(t => t.table).map(t => [t.id, t.title]));
    records = scores.list();
    topicFilter.replaceChildren();
    for (const [value, name] of [['', 'All topics'], ...titles]) {
      const option = el('option', name);
      option.value = value;
      topicFilter.append(option);
    }
    topicFilter.value = topicId;
    gameFilter.value = '';
    if (selected) records.sort((a, b) => Number(b.key === selected) - Number(a.key === selected));
    render(selected);
  }

  for (const filter of [topicFilter, gameFilter]) filter.addEventListener('change', () => render());
  root.Etudes.scoreView = { open };
})(globalThis);
