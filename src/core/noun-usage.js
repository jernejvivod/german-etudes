// Selection rules shared by sentence builders. Apply before vocab.pool so
// sparse Anki pools still get compatible built-in alternatives.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./adjective-contexts.js'));
  else root.Etudes.nounUsage = factory(root.Etudes.adjectiveContexts);
})(globalThis, function (contexts) {
  'use strict';

  const kind = n => contexts.profile(n)?.context;
  const independent = n => n.lemma !== 'Baby';
  const adult = n => !n.child && independent(n) && kind(n) !== 'child';
  const portable = n => !n.big && !n.part && !['vehicle', 'taxi', 'office'].includes(kind(n));
  const product = n => !n.part && !['note', 'taxi'].includes(kind(n))
    && !['Unterlagen', 'Zettel', 'Fotokopie', 'Blatt'].includes(n.lemma);
  const colour = n => !['care', 'supply', 'document', 'note'].includes(kind(n));
  const breakable = n => ['device', 'office', 'vehicle', 'taxi', 'accessory', 'personal', 'grooming'].includes(kind(n))
    && !['Handtasche', 'Tasche', 'Portemonnaie'].includes(n.lemma);
  const loan = n => portable(n) && ['Buch', 'Notiz', 'Unterlagen', 'Kalender', 'Kugelschreiber',
    'Regenschirm', 'Tasche', 'Jacke', 'Mantel', 'Pullover', 'Handy', 'Computer', 'Hut', 'Krawatte'].includes(n.lemma);
  const valuable = n => n.cat !== 'thing' || ['device', 'vehicle', 'jewellery', 'office'].includes(kind(n))
    || ['Uhr', 'Armbanduhr', 'Ring', 'Halskette', 'Bild', 'Mantel', 'Anzug', 'Kleid', 'Handtasche'].includes(n.lemma);
  const handover = n => portable(n) && !['supply', 'laundry', 'care', 'grooming', 'personal'].includes(kind(n))
    && n.lemma !== 'Kontaktlinse';
  const gift = n => handover(n) && product(n);
  const personal = n => contexts.personalItems.has(n.lemma);
  const photo = n => n.cat !== 'thing' || valuable(n) || ['picture', 'note', 'document'].includes(kind(n));
  // Reuse reviewed adjective stems only where the deck noun has the
  // intended sense. Places and days retain the preposition topic's lists.
  function adjectives(n) {
    if (!n.kinds.some(k => ['person', 'vehicle', 'wearable'].includes(k))) return null;
    const pair = contexts.profile(n);
    return pair ? [...pair.preferred, ...pair.acceptable] : null;
  }

  const everydayWear = n => !['laundry', 'hair'].includes(kind(n))
    && !['Bikini', 'Badehose', 'Badeanzug', 'Kontaktlinse'].includes(n.lemma);
  return { adjectives, everydayWear, independent, adult, photo, portable, product, colour, breakable, loan, valuable, handover, gift, personal };
});
