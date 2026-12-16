// Each existing record key identifies one comparable pool, game, cue mode and size.
// Keep the original best at the top level and attach only dated first-pass results.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory(require('./store.js'), require('./blitz.js'), require('./declension.js'));
  } else {
    const e = root.Etudes;
    e.scores = factory(e.store, e.blitz, e.declension);
  }
})(globalThis, function (store, blitz, declension) {
  'use strict';

  const saved = new WeakMap();
  const valid = row => Number.isInteger(row?.correct) && row.correct >= 0
    && Number.isFinite(row.median) && row.median >= 0;
  const dated = row => valid(row) && Number.isInteger(row.attempted) && row.attempted > 0
    && row.correct <= row.attempted && Number.isFinite(row.at) && Number.isFinite(new Date(row.at).getTime());

  function read(key) {
    const value = store.read(key, null);
    if (!valid(value)) return null;
    const { history, ...best } = value;
    return { best, history: Array.isArray(history) ? history.filter(dated) : [] };
  }

  function save(round, now = Date.now()) {
    if (saved.has(round)) return saved.get(round);
    const score = round.state();
    const { correct, attempted, median, timed } = score;
    if (timed ? !score.expired : !!score.item) return null;
    const { best, history = [] } = read(round.recordKey) || {};
    const record = attempted > 0 && blitz.beats(score, best);
    const result = { record, best };
    if (attempted) {
      const entry = { correct, attempted, median, at: now };
      if (record) result.best = entry;
      history.push(entry);
      store.write(round.recordKey, { ...result.best, history });
    }
    saved.set(round, result);
    return result;
  }

  function scope(topic, cells) {
    const names = col => [...new Set(cells.map(cell => cell[col]))].join(', ');
    if (topic === 'prepositions') {
      const labels = { akk: 'Akk', dat: 'Dat', gen: 'Gen', wechsel: 'Wechsel' };
      return Object.entries(declension.PREPOSITIONS)
        .filter(([, words]) => cells.some(cell => words.includes(cell[2])))
        .map(([group]) => labels[group]).join(', ');
    }
    return topic === 'passive' ? names(1) + ' · ' + names(3) : names(1);
  }

  function describe(key) {
    const match = /^etudes-blitz-(?:(hybrid|contextual|breaker)-)?(\[.*\])$/.exec(key);
    if (!match) return null;
    try {
      const [size, ids] = JSON.parse(match[2]);
      const cells = ids.map(id => JSON.parse(id));
      const topic = cells[0][0];
      if (!cells.every(cell => Array.isArray(cell) && cell.length === 4 && cell[0] === topic
        && cell.every(field => typeof field === 'string'))) return null;
      const timed = size === '60s';
      if (!timed && (!Number.isInteger(size) || size < 1 || size > cells.length)) return null;
      const mode = match[1] || 'abstract';
      const game = mode === 'breaker' ? 'Table Breaker' : timed ? '60-second Blitz' : 'Blitz';
      return { key, topic, game, mode, size, timed, scope: scope(topic, cells) };
    } catch {
      return null;
    }
  }

  function list() {
    const results = [];
    for (const key of store.keys('etudes-blitz-')) {
      const meta = describe(key);
      if (!meta) continue;
      const data = read(key);
      if (data) results.push({ ...meta, ...data });
    }
    return results.sort((a, b) => (b.history.at(-1)?.at || 0) - (a.history.at(-1)?.at || 0));
  }

  return { save, list, describe };
});
