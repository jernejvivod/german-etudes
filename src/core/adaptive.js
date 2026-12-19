// Plan a Daily review from sentence evidence, then ask the existing generators
// for real examples. The plan is disposable. Only checking answers writes history.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory(require('./cloze.js'), require('./decisions.js'), require('./practice.js'));
  } else {
    const e = root.Etudes;
    e.adaptive = factory(e.cloze, e.decisions, e.practice);
  }
})(globalThis, function (cloze, decisions, practice) {
  'use strict';

  // Entries arrive in least-recent order with their balanced shares. Keep at
  // least one place per topic (rotate when there are more topics than places).
  function plan(entries, n, history, now, rnd = Math.random) {
    const plans = entries.filter(e => e.count).map(e => ({
      ...e, capacity: e.topic.available?.(e.settings) ?? Infinity, targets: [], explore: 0,
    }));
    const byId = new Map(plans.map(p => [p.topic.id, p]));
    const rows = history.filter(r => {
      const p = byId.get(r.topicId);
      return p && practice.narrow(p.topic, p.settings, JSON.parse(r.id).slice(1));
    });
    if (!rows.length && plans.every(p => p.count <= p.capacity)) return plans;

    for (const p of plans) p.count = 0;
    let left = n;
    let uncovered = plans.length;
    const reserve = p => {
      if (!p.count) uncovered--;
      p.count++;
      left--;
    };

    if (rows.length) {
      // Give each decision one turn before repeating any. No single topic
      // should take more than twice the average share of the other topics.
      const limit = Math.ceil(2 * n / (plans.length + 1));
      function target(pool, quota, passes) {
        for (let i = 0; i < passes && quota; i++) {
          for (const row of pool) {
            const p = byId.get(row.topicId);
            if (p.count >= Math.min(limit, p.capacity) || (p.count && left <= uncovered)) continue;
            reserve(p);
            p.targets.push(row);
            quota--;
            if (!quota) break;
          }
        }
      }

      const { weak, neglected } = practice.priorities(rows, now);
      const missed = new Set(weak);
      const old = neglected.filter(r => !missed.has(r));
      const stale = new Set(neglected);
      const keep = rows.filter(r => !stale.has(r) && ['strong', 'mastered'].includes(r.status));
      const errors = Math.round(n * 0.5);
      const overdue = Math.floor(n * 0.25);
      const maintenance = Math.round(n * 0.1);
      // Reserve about 15% for new material first. Otherwise a topic with many
      // weak decisions can fill its share every day without ever trying a new one.
      const rotation = cloze.shuffle(plans, rnd);
      let explore = Math.max(0, n - errors - overdue - maintenance);
      while (left && explore) {
        const p = leastFull(rotation);
        if (!p) break;
        reserve(p);
        p.explore++;
        explore--;
      }
      target(practice.rank(weak, 'weak', rnd), errors, Math.max(2, Math.ceil(n / 10)));
      target(practice.rank(old, 'neglected', rnd), overdue, 1);
      const oldest = practice.rank(keep, 'neglected', rnd);
      target(oldest.sort((a, b) => Number(b.status === 'mastered') - Number(a.status === 'mastered')), maintenance, 1);
    }
    // Give spare places to the least represented topics. This also handles a
    // small Anki window without repeating a card or widening the window.
    while (left) {
      const p = leastFull(plans);
      if (!p) break;
      reserve(p);
    }
    return plans;
  }

  function leastFull(plans) {
    return plans.filter(p => p.count < p.capacity).sort((a, b) => a.count - b.count)[0];
  }

  function draw(p, evidence, previous, rnd = Math.random) {
    const { topic, count, targets, explore } = p;
    // Sample alternatives for exploration, even in a one-topic review. Keep
    // generation bounded and do not request more cards than Anki can provide.
    const n = Math.min(p.capacity, count + Math.min(count, 4 * explore + targets.length));
    const settings = { ...p.settings, length: n };
    const step = topic.reviewSentences ? topic.reviewSentences(settings, n, rnd, previous) : topic.sentences(settings, n, rnd);
    const items = step.items.map(item => practice.asMixed(topic, step, item));
    if (!targets.length && !explore) return items;

    // Start from the topic's own mix, including Anki's due-card weighting.
    // Inject an exact exercise when the normal draw missed a rare decision.
    const ids = item => decisions.targets(topic, item).map(d => d.id);
    const pool = items.map(item => ({ item, ids: ids(item) }));
    const chosen = [];
    const used = new Set();
    const key = item => topic.id === 'anki' ? item.notes[0].id : practice.signature(item);
    const add = item => {
      const signature = key(item);
      if (chosen.length >= count || used.has(signature)) return false;
      used.add(signature);
      chosen.push(item);
      return true;
    };
    for (const [id, requests] of Map.groupBy(targets, r => r.id)) {
      let missing = requests.length;
      for (const candidate of pool) {
        if (candidate.ids.includes(id) && add(candidate.item)) missing--;
        if (!missing) break;
      }
      if (!missing) continue;
      const extra = practice.sentences(topic, settings, requests[0], missing, rnd, [...previous, ...chosen]);
      for (const item of extra) add(item);
    }

    // In a narrow scope (e.g. three tenses) the ordinary mix may already
    // contain several examples of a weak decision. Prefer those up to half
    // the share, without forcing extra repeats or amplifying a single miss.
    const weak = targets.filter(r => ['weak', 'developing'].includes(r.status));
    const weakIds = new Set(weak.map(r => r.id));
    let spare = Math.round(count / 2) - weak.length;
    for (const candidate of pool) {
      if (!weak.length || spare <= 0 || chosen.length + explore >= count) break;
      if (candidate.ids.some(id => weakIds.has(id)) && add(candidate.item)) spare--;
    }

    let remaining = explore;
    if (remaining) {
      const attempts = candidate => Math.min(...candidate.ids.map(id => evidence.get(id)?.count ?? 0));
      for (const candidate of [...pool].sort((a, b) => attempts(a) - attempts(b))) {
        if (add(candidate.item)) remaining--;
        if (!remaining) break;
      }
    }
    for (const item of items) add(item);
    const result = cloze.shuffle(chosen, rnd);
    // A single marked group can have fewer distinct prompts than a Long
    // review. Repeat only after all available prompts, never an Anki card.
    while (chosen.length && result.length < count && topic.id !== 'anki') {
      const next = cloze.shuffle(chosen, rnd);
      if (next[0] === result.at(-1)) next.reverse();
      result.push(...next.slice(0, count - result.length));
    }
    return result;
  }

  return { plan, draw };
});
