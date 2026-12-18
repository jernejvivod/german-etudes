// Daily completion and spaced practice share one local calendar, including on DST changes.
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.Etudes.studyDay = api;
})(globalThis, function () {
  'use strict';

  const ROLLOVER_HOURS = 4;
  const pad = n => String(n).padStart(2, '0');

  function dayOf(now = Date.now()) {
    const d = new Date(now);
    d.setHours(d.getHours() - ROLLOVER_HOURS);
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  }

  // Subtract calendar dates, not instants. A local day can be 23 or 25 hours long.
  function daysSince(at, now = Date.now()) {
    return (Date.parse(dayOf(now)) - Date.parse(dayOf(at))) / 86400000;
  }

  return { ROLLOVER_HOURS, dayOf, daysSince };
});
