// One meaning per key. Keep keys stable for future deck lookups.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Etudes.verbPatterns = factory();
})(globalThis, function () {
  'use strict';

  function direct(caseKey, verbs) {
    return verbs.map(verb => ({ key: verb + '.' + caseKey, verb, case: caseKey }));
  }

  return [
    ...direct('dat', [
      'helfen', 'antworten', 'danken', 'folgen', 'vertrauen', 'glauben', 'gratulieren',
      'zuhören', 'zustimmen', 'widersprechen', 'verzeihen', 'beistehen', 'ausweichen',
      'zusehen', 'zuwinken', 'zunicken', 'entgegenkommen', 'absagen', 'schaden', 'widerstehen',
    ]),
    ...direct('acc', [
      'unterstützen', 'anrufen', 'fragen', 'besuchen', 'treffen', 'begrüßen', 'einladen',
      'begleiten', 'informieren', 'beraten', 'abholen', 'warnen', 'verstehen', 'überzeugen',
      'trösten', 'unterbrechen', 'loben', 'sehen', 'hören', 'benachrichtigen',
    ]),
  ];
});
