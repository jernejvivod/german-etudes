(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./cloze.js'), require('./mistakes.js'));
  else root.Etudes.blitz = factory(root.Etudes.cloze, root.Etudes.mistakes);
})(globalThis, function (cloze, mistakes) {
  'use strict';

  function median(times) {
    const sorted = times.slice().sort((a, b) => a - b);
    const mid = Math.floor(sorted.length / 2);
    return sorted.length ? (sorted[mid] + sorted[sorted.length - 1 - mid]) / 2 : null;
  }

  const CHALLENGE_MS = 60_000;

  // A correction stays until acknowledged. Only start timing when the next prompt appears.
  function start(pool, rnd = Math.random, clock = () => performance.now(), options = {}) {
    const timed = !!options.timed && !options.fullBoard && !options.completeTable;
    function draw() {
      const shuffled = cloze.shuffle(pool, rnd);
      // A stable sort keeps the shuffle within each board.
      if (options.fullBoard) shuffled.sort((a, b) => a.b - b.b);
      const selected = timed || options.fullBoard || options.completeTable ? shuffled : shuffled.slice(0, 20);
      return options.adapt ? selected.map(options.adapt) : selected;
    }
    let items = draw();
    let index = 0;
    const total = items.length;
    const mode = options.fullBoard ? 'breaker' : options.mode || 'abstract';
    const prefix = mode === 'abstract' ? 'etudes-blitz-' : 'etudes-blitz-' + mode + '-';
    const recordKey = prefix + JSON.stringify([timed ? '60s' : total, pool.map(q => q.id).sort()]);
    const times = [];
    const missed = [];
    let review = null;
    let cleared = 0;
    let combo = 0;
    let longest = 0;
    let correction = null;
    const started = clock();
    let since = started;
    let expired = false;
    let activeMs = 0;

    // Check the deadline in the input path too. A delayed interval must never
    // allow a late answer to score or submit it against the first retry.
    function expire() {
      if (!timed || expired || clock() - started < CHALLENGE_MS) return false;
      expired = true;
      correction = null;
      review = mistakes.start(missed);
      return true;
    }

    function elapsed() {
      if (timed) return Math.min(CHALLENGE_MS, clock() - started);
      return activeMs + (correction || review || index === total ? 0 : clock() - since);
    }

    function state() {
      return {
        item: review ? review.queue[0] : expired ? undefined : items[index], correction, combo, longest,
        timed, expired,
        total, attempted: times.length, correct: times.length - missed.length,
        cleared,
        remaining: review?.queue.length || 0, median: median(times),
      };
    }

    function advance() {
      correction = null;
      if (review) review = mistakes.next(review);
      else if (++index === total) {
        if (timed) {
          const last = items.at(-1);
          items = draw();
          if (items.length > 1 && items[0].id === last.id) items.push(items.shift());
          index = 0;
        } else review = mistakes.start(missed);
      }
      since = clock();
    }

    function answer(value) {
      if (expire()) return;
      const { item } = state();
      if (!item || correction || !value.trim()) return;
      const ok = cloze.isCorrectGap(item.gap, value);
      if (review) review = mistakes.check(review, ok);
      else {
        const duration = clock() - since;
        options.onAnswer?.(item, ok, duration);
        activeMs += duration;
        times.push(duration);
        if (!ok) missed.push(item);
        combo = ok ? combo + 1 : 0;
        longest = Math.max(longest, combo);
      }
      if (ok) {
        cleared++;
        advance();
        if (!timed && cleared === pool.length) options.onComplete?.({ correct: total - missed.length, total });
      } else correction = item.correction;
    }

    function resume() {
      if (!expire() && correction) advance();
    }

    return { state, answer, resume, recordKey, expire, elapsed };
  }

  function beats(score, best) {
    if (!best || score.correct !== best.correct) return !best || score.correct > best.correct;
    if (score.timed && score.attempted !== best.attempted) return score.attempted < best.attempted;
    return score.median < best.median;
  }

  return { start, beats, median, CHALLENGE_MS };
});
