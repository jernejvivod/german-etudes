// One meaning per key. Keep keys stable for future deck lookups.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Etudes.verbPatterns = factory();
})(globalThis, function () {
  'use strict';

  function direct(caseKey, verbs) {
    return Object.entries(verbs).map(([verb, meaning]) => ({ key: verb + '.' + caseKey, verb, meaning, case: caseKey }));
  }

  return [
    ...direct('dat', {
      helfen: 'help', antworten: 'answer', danken: 'thank', folgen: 'follow', vertrauen: 'trust', glauben: 'believe what someone says', gratulieren: 'congratulate',
      zuhören: 'listen to', zustimmen: 'agree with', widersprechen: 'contradict', verzeihen: 'forgive', beistehen: 'support in a difficult time', ausweichen: 'avoid',
      zusehen: 'watch', zuwinken: 'wave to', zunicken: 'nod to', entgegenkommen: 'meet halfway', absagen: 'cancel on', schaden: 'harm', widerstehen: 'resist',
    }),
    ...direct('acc', {
      unterstützen: 'support', anrufen: 'call', fragen: 'ask', besuchen: 'visit', treffen: 'meet', begrüßen: 'greet', einladen: 'invite',
      begleiten: 'accompany', informieren: 'inform', beraten: 'advise', abholen: 'pick up', warnen: 'warn', verstehen: 'understand', überzeugen: 'convince',
      trösten: 'comfort', unterbrechen: 'interrupt', loben: 'praise', sehen: 'see', hören: 'hear', benachrichtigen: 'notify',
    }),
  ];
});
