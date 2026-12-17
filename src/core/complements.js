// Reviewed combinations. The preposition keys are shared with tools/praep-deck.js.
// A missing noun list draws a person. Each frame has one gap for the entire phrase.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Etudes.complements = factory();
})(globalThis, function () {
  'use strict';

  function two(verb, ...things) {
    return { key: verb + '.dat.acc', verb, things };
  }

  const objects = [
    two('geben', 'das Buch', 'der Schlüssel', 'die Karte'),
    two('zeigen', 'das Foto', 'der Plan', 'die Wohnung'),
    two('erklären', 'das Problem', 'der Ablauf', 'die Regel'),
    two('schicken', 'das Paket', 'der Brief', 'die Rechnung'),
    two('empfehlen', 'das Hotel', 'der Film', 'die Serie'),
    two('versprechen', 'das Geschenk', 'der Ausflug', 'die Belohnung'),
    two('schenken', 'das Fahrrad', 'der Ring', 'die Uhr'),
    two('leihen', 'das Auto', 'der Stift', 'die Kamera'),
    two('bringen', 'das Glas', 'der Kaffee', 'die Zeitung'),
    two('kaufen', 'das Ticket', 'der Mantel', 'die Jacke'),
    two('anbieten', 'das Zimmer', 'der Platz', 'die Stelle'),
    two('erzählen', 'das Märchen', 'der Witz', 'die Geschichte'),
    two('vorlesen', 'das Gedicht', 'der Artikel', 'die Nachricht'),
    two('schreiben', 'das Rezept', 'der Brief', 'die Antwort'),
    two('reichen', 'das Salz', 'der Löffel', 'die Flasche'),
    two('verkaufen', 'das Haus', 'der Wagen', 'die Wohnung'),
    two('mitbringen', 'das Brot', 'der Kuchen', 'die Tasche'),
    two('zurückgeben', 'das Geld', 'der Schlüssel', 'die Karte'),
    two('bestellen', 'das Essen', 'der Tee', 'die Suppe'),
    two('reservieren', 'das Zimmer', 'der Tisch', 'die Suite'),
    two('übersetzen', 'das Wort', 'der Text', 'die Nachricht'),
    two('beantworten', 'das Schreiben', 'der Brief', 'die Frage'),
  ];

  // Only for noun pairs. A second accusative does not follow the two-pronoun rule.
  const question = { key: 'fragen.acc.acc', verb: 'fragen', things: ['das Gleiche'] };

  function fixed(key, meaning, frame, ...things) {
    const [pair, kase] = key.split(' + ');
    return { key, meaning, frame, things, prep: pair.split(' ').pop(), case: kase === 'Dat' ? 'dat' : 'acc' };
  }

  const fixedPatterns = [
    fixed('sprechen mit + Dat', 'speak to', 'Könnte ich kurz _ sprechen?'),
    fixed('streiten mit + Dat', 'argue with', 'Ich will nicht _ streiten.'),
    fixed('reden über + Akk', 'discuss', 'Können wir _ reden?', 'der Vertrag', 'das Angebot'),
    fixed('nachdenken über + Akk', 'think over', 'Ich muss noch _ nachdenken.', 'der Vorschlag', 'die Frage'),
    fixed('erzählen über + Akk', 'tell us about', 'Kannst du uns etwas _ erzählen?', 'der Kurs', 'die Reise'),
    fixed('erzählen von + Dat', 'tell us about', 'Er möchte uns _ erzählen.', 'der Ausflug', 'die Reise'),
    fixed('handeln von + Dat', 'be about', 'Der Roman handelt _.', 'der Krieg', 'die Flucht'),
    fixed('sich vorbereiten auf + Akk', 'prepare for', 'Ich muss mich _ vorbereiten.', 'der Test', 'die Prüfung'),
    fixed('raten zu + Dat', 'advise me to choose', 'Sie hat mir _ geraten.', 'der Kurs', 'die Operation'),
    fixed('sich verlassen auf + Akk', 'rely on', 'Zum Glück kann ich mich _ verlassen.'),
    fixed('sich erinnern an + Akk', 'remember', 'Ich kann mich gut _ erinnern.', 'der Besuch', 'die Reise'),
    fixed('bewegen zu + Dat', 'prompt me to take', 'Das hat mich _ bewegt.', 'der Schritt', 'die Entscheidung'),
    fixed('sich entscheiden für + Akk', 'opt for', 'Wir haben uns _ entschieden.', 'der Kurs', 'die Wohnung'),
    fixed('schließen aus + Dat', 'infer from', 'Was können wir _ schließen?', 'der Bericht', 'das Ergebnis'),
    fixed('erschrecken über + Akk', 'be startled by', 'Ich bin _ erschrocken.', 'der Knall', 'die Nachricht'),
    fixed('leiden unter + Dat', 'suffer from', 'Viele Menschen leiden _.', 'der Lärm', 'die Hitze'),
    fixed('verlangen nach + Dat', 'ask to see', 'Der Gast verlangt _.', 'der Chef', 'die Chefin'),
    fixed('sich beschweren bei + Dat', 'complain to', 'Sie hat sich _ beschwert.', 'der Chef', 'die Leitung'),
    fixed('retten vor + Dat', 'save us from', 'Das hat uns _ gerettet.', 'der Ruin', 'die Pleite'),
    fixed('verteilen an + Akk', 'distribute to', 'Wir verteilen die Flyer _.', 'die Gruppe', 'das Publikum'),
    fixed('halten für + Akk', 'consider it to be', 'Ich halte das _.', 'der Grund', 'die Ursache'),
    fixed('überreden zu + Dat', 'persuade me to join', 'Sie hat mich _ überredet.', 'der Ausflug', 'die Reise'),
    fixed('sich halten an + Akk', 'stick to', 'Wir müssen uns _ halten.', 'der Plan', 'die Regel'),
    fixed('stehen zu + Dat', 'stand by', 'Ich stehe weiterhin _.', 'der Beschluss', 'die Entscheidung'),
    fixed('diskutieren über + Akk', 'debate the topic of', 'Wir haben lange _ diskutiert.', 'der Entwurf', 'die Reform'),
    fixed('sprechen über + Akk', 'discuss', 'Lass uns _ sprechen.', 'der Plan', 'die Änderung'),
    fixed('sich entschuldigen für + Akk', 'apologise for', 'Er hat sich _ entschuldigt.', 'der Fehler', 'die Verspätung'),
    fixed('sich unterhalten mit + Dat', 'chat with', 'Gestern habe ich mich lange _ unterhalten.'),
    fixed('sich handeln um + Akk', 'it is a matter of', 'Es handelt sich _.', 'der Vertrag', 'die Bestellung'),
    fixed('sich drehen um + Akk', 'revolve around', 'Hier dreht sich alles _.', 'der Sport', 'die Musik'),
    fixed('sich aufregen über + Akk', 'get upset about', 'Ich will mich nicht _ aufregen.', 'der Stau', 'die Rechnung'),
    fixed('reden von + Dat', 'refer to', 'Ich rede _.', 'der Unfall', 'die Sitzung'),
    fixed('riechen nach + Dat', 'smell like', 'Hier riecht es _.', 'der Kuchen', 'die Suppe'),
    fixed('protestieren gegen + Akk', 'protest against', 'Wir wollen _ protestieren.', 'der Bau', 'die Reform'),
    fixed('leiden an + Dat', 'have a medical condition', 'Sie leidet ebenfalls _.', 'die Krankheit', 'die Allergie'),
    fixed('verlangen von + Dat', 'demand this of', 'Das kann man nicht _ verlangen.'),
    fixed('sich freuen auf + Akk', 'look forward to', 'Ich freue mich schon _.', 'der Besuch', 'die Reise'),
    fixed('sich freuen über + Akk', 'be pleased about', 'Ich habe mich sehr _ gefreut.', 'der Brief', 'das Geschenk'),
    fixed('helfen bei + Dat', 'help me with', 'Kannst du mir _ helfen?', 'der Umzug', 'die Arbeit'),
    fixed('sich trennen von + Dat', 'part with', 'Ich muss mich _ trennen.', 'der Wagen', 'das Fahrrad'),
    fixed('streiten über + Akk', 'argue about', 'Warum streitet ihr _?', 'der Preis', 'die Rechnung'),
    fixed('halten von + Dat', 'have an opinion of', 'Was halten Sie eigentlich _?', 'der Vorschlag', 'die Idee'),
    fixed('beneiden um + Akk', 'envy you for', 'Ich beneide dich _.', 'der Garten', 'die Aussicht'),
    fixed('bitten um + Akk', 'ask for', 'Darf ich Sie _ bitten?', 'der Schlüssel', 'die Rechnung'),
    fixed('erkennen an + Dat', 'recognise by', 'Ich erkenne ihn _.', 'der Gang', 'die Stimme'),
    fixed('sich entschuldigen bei + Dat', 'apologise to', 'Du solltest dich _ entschuldigen.'),
    fixed('sich unterhalten über + Akk', 'chat about', 'Wir haben uns _ unterhalten.', 'der Film', 'die Reise'),
    fixed('halten zu + Dat', 'side with', 'Ich werde immer _ halten.'),
    fixed('stehen um + Akk', 'how things stand with', 'Wie steht es _?', 'der Antrag', 'die Finanzierung'),
    fixed('danken für + Akk', 'thank you for', 'Ich danke dir _.', 'der Rat', 'die Hilfe'),
    fixed('hindern an + Dat', 'prevent from doing', 'Der Regen hindert uns _.', 'der Start', 'die Abfahrt'),
    fixed('nennen nach + Dat', 'name after', 'Sie haben das Kind _ genannt.', 'der Großvater', 'die Großmutter'),
    fixed('sich bemühen um + Akk', 'try to obtain', 'Sie bemüht sich schon lange _.', 'der Auftrag', 'die Stelle'),
    fixed('sich beschweren über + Akk', 'complain about', 'Die Nachbarn haben sich _ beschwert.', 'der Lärm', 'die Rechnung'),
    fixed('garantieren für + Akk', 'vouch for', 'Ich kann _ garantieren.', 'der Erfolg', 'die Qualität'),
    fixed('verbinden mit + Dat', 'put me through to', 'Können Sie mich _ verbinden?', 'der Empfang', 'die Zentrale'),
    fixed('sich treffen mit + Dat', 'meet up with', 'Morgen treffe ich mich _.'),
    fixed('sich verlieben in + Akk', 'fall in love with', 'Ich habe mich _ verliebt.', 'der Ort', 'die Stadt'),
    fixed('träumen von + Dat', 'dream of', 'Ich habe _ geträumt.', 'der Urlaub', 'die Reise'),
    fixed('sich beklagen über + Akk', 'complain about', 'Die Gäste beklagen sich _.', 'der Lärm', 'die Hitze'),
    fixed('aussehen nach + Dat', 'look like', 'Das sieht ganz _ aus.', 'der Durchbruch', 'die Lösung'),
    fixed('helfen gegen + Akk', 'help against', 'Was hilft _?', 'der Schmerz', 'die Übelkeit'),
    fixed('sich freuen an + Dat', 'take pleasure in', 'Sie freut sich jeden Tag _.', 'der Garten', 'die Musik'),
    fixed('suchen nach + Dat', 'search for', 'Wir suchen immer noch _.', 'der Schlüssel', 'die Lösung'),
    fixed('fragen nach + Dat', 'ask about', 'Kannst du bitte _ fragen?', 'der Preis', 'die Adresse'),
    fixed('denken an + Akk', 'think of', 'Ich muss oft _ denken.'),
    fixed('warten auf + Akk', 'wait for', 'Wir müssen _ warten.'),
    fixed('sich kümmern um + Akk', 'look after', 'Wer kümmert sich _?'),
    fixed('teilnehmen an + Dat', 'participate in', 'Wir möchten _ teilnehmen.', 'der Kurs', 'die Sitzung'),
    fixed('hoffen auf + Akk', 'hope for', 'Wir hoffen _.', 'der Sieg', 'die Zusage'),
    fixed('sich interessieren für + Akk', 'be interested in', 'Ich interessiere mich _.', 'der Kurs', 'die Stelle'),
  ];

  return { objects, question, fixedPatterns };
});
