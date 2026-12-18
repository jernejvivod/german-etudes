// A bounded, local history per grammatical decision. Never save a sentence, a card,
// a typed answer or the position of a cell in a shuffled table.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory(require('./store.js'), require('./study-day.js'), require('./blitz.js'));
  } else {
    const e = root.Etudes;
    e.mastery = factory(e.store, e.studyDay, e.blitz);
  }
})(globalThis, function (store, studyDay, blitz) {
  'use strict';

  const { dayOf, daysSince } = studyDay;
  const { median } = blitz;
  const WINDOW = 30;
  const PREFIX = 'etudes-mastery-v1-';
  const prefix = kind => PREFIX + kind + '-';
  const keyOf = d => prefix(d.kind) + d.id;
  const statuses = {
    new: 'Insufficient data', weak: 'Weak', developing: 'Developing', strong: 'Strong', mastered: 'Mastered',
  };

  // IDs are structural. Changing a sentence label or adapting a cell for a
  // contextual Blitz prompt must never create a new history.
  function sentence(topicId, parts, group, label) {
    return { kind: 'sentences', topicId, id: JSON.stringify([topicId, ...parts]), group, label };
  }

  function cell({ id }) {
    const [topicId, group, row, column] = JSON.parse(id);
    return { kind: 'table', topicId, id, group, label: row + ' · ' + column };
  }

  // Tuples are [timestamp, correct, optional recall milliseconds]. A classic
  // grid has no per-question clock. Absence of a time is not a zero-second answer.
  function history(data) {
    if (!Array.isArray(data?.attempts)) return [];
    return data.attempts.filter(a => Array.isArray(a) && Number.isSafeInteger(a[0]) &&
      a[0] >= 0 && a[0] <= 253402300799999 && typeof a[1] === 'boolean').slice(-WINDOW);
  }

  // Called on submission of a first attempt, even if the round is later abandoned.
  function record(decision, ok, { at = Date.now(), ms } = {}) {
    const key = keyOf(decision);
    const attempts = history(store.read(key));
    const attempt = [at, ok];
    if (decision.kind === 'table' && Number.isFinite(ms) && ms >= 0) attempt.push(Math.round(ms));
    attempts.push(attempt);
    store.write(key, { group: decision.group, label: decision.label, attempts: attempts.slice(-WINDOW) });
  }

  function status(count, accuracy, days, span) {
    if (count < 10) return 'new';
    if (accuracy < 0.75) return 'weak';
    if (accuracy < 0.9) return 'developing';
    if (accuracy >= 0.95 && count >= 20 && days >= 5 && span >= 14) return 'mastered';
    return 'strong';
  }

  function summarize(decision, attempts) {
    const count = attempts.length;
    const correct = attempts.filter(a => a[1]).length;
    const accuracy = count ? correct / count : null;
    const days = new Set(attempts.map(a => dayOf(a[0]))).size;
    const last = count ? attempts.at(-1)[0] : null;
    const span = count ? daysSince(attempts[0][0], last) : 0;
    const times = decision.kind === 'table' ? attempts.map(a => a[2]).filter(ms => Number.isFinite(ms) && ms >= 0) : [];
    return { ...decision, count, correct, accuracy, days, last, span, timed: times.length,
      median: median(times), status: status(count, accuracy, days, span) };
  }

  function get(decision) {
    return summarize(decision, history(store.read(keyOf(decision))));
  }

  function list(kind) {
    const start = prefix(kind);
    const rows = [];
    for (const key of store.keys(start)) {
      const data = store.read(key);
      const attempts = history(data);
      if (!attempts.length || typeof data.group !== 'string' || typeof data.label !== 'string') continue;
      const id = key.slice(start.length);
      let parts;
      try { parts = JSON.parse(id); } catch { continue; }
      if (!Array.isArray(parts) || parts.length < 2 || !parts.every(p => typeof p === 'string' && p)) continue;
      const decision = { kind, id, topicId: parts[0], group: data.group, label: data.label };
      rows.push(summarize(decision, attempts));
    }
    return rows;
  }

  // Combine evidence, not percentages. Don't infer mastery of an entire topic
  // from a handful of its best-practised decisions.
  function totals(rows) {
    const count = rows.reduce((n, r) => n + r.count, 0);
    const correct = rows.reduce((n, r) => n + r.correct, 0);
    return { count, correct, accuracy: count ? correct / count : null };
  }

  return { WINDOW, statuses, sentence, cell, record, get, list, totals };
});
