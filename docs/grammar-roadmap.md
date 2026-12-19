# German Etudes grammar roadmap

Proposed priorities from the 16 December 2026 review. The [practice games roadmap](practice-games.md) covers alternative ways to practise the same material. Link implementation issues here as they are opened and tick items once learners can practise them.

## What should improve?

Can the learner choose the construction and produce it in a new sentence without a case hint? Someone who can recite *der, den, dem, des* may still hesitate between *ich helfe ihm* and *ich unterstütze ihn*. Test that decision directly.

The app already covers adjective and determiner endings, pronouns, prepositions, verb forms, passive constructions, word order, nominalisation, verb government, noun declension and Funktionsverbgefüge. Anki examples add context. Several proposals below extend those exercises with a new decision for the learner.

## Choosing where to practise

| Mode | Use it when… | Example |
| --- | --- | --- |
| **Anki** | Each word, meaning or expression needs its own review schedule. | Recall *jemandem Bescheid geben* from “to let someone know”. |
| **Etudes** | The learner needs to apply a rule across changing contexts. | Turn a direct question into an indirect one with a different subject and verb. |
| **Hybrid** | A word-specific fact determines how to build a sentence. | Recall *jemandem helfen* in Anki, then produce *meinem neuen Kollegen* in Etudes. |

For a hybrid topic, the card tests the fact and the exercise changes the context. Avoid copying the card's example sentence into the test of independent recall.

## Anki priorities

The repository has generators for [fixed prepositions](../tools/praep-deck.js), [Partizip II with auxiliaries](../tools/partizip-deck.js) and [supplementary B1 vocabulary](../tools/b1-deck.js). The [preposition list](../tools/praepositionen.tsv) contains 213 verb, 45 adjective and 26 noun entries. Check which cards the learner already reviews before generating more.

| Priority | Mode | Anki task | Etudes task |
| --- | --- | --- | --- |
| First | Hybrid | Create **Verbrektion** cards for high-frequency verbs. Prompt with a meaning and ask for the pattern, e.g. *jemandem etwas erklären*. | Vary both objects and replace one or both with pronouns. |
| Reuse | Hybrid | Use **Präpositionen** for the preposition and case. Distinguish *sich freuen auf* (look forward to) from *sich freuen über* (be pleased about). | Use a fresh noun phrase, then ask for the corresponding question or clause. |
| Next | Hybrid | Add missing irregular **Präsens and Präteritum** forms, e.g. *nehmen → nimmt, nahm*. Keep *hat genommen* in the existing Partizip II material. | Change person, tense and clause type in Verbformen. |
| Later | Hybrid | Reuse the [Funktionsverbgefüge entries](../src/topics/fvg.js) for recall of the verb in *eine Entscheidung treffen*. | Reformulate a sentence with the expression and inflect the verb. |
| Ongoing | Anki | Collect useful **Redemittel and collocations** from real encounters. Give an English cue and enough context to identify the intended phrase. | No dedicated drill needed for isolated expressions. |
| Optional | Anki | Tag persistent exceptions such as *der Herr → den Herrn* or *hoch → höher → am höchsten*. Check whether existing vocabulary cards already test gender and plural in production. | Use the forms in the relevant grammar exercises below. |

### How to connect the two

1. Start with one shared list of verb meanings and their required complements. Give each pattern a stable key so a deck builder and sentence generator can use the same entry. Keep built-in practice available without Anki.
2. Extend the existing read-only snapshot integration to recognise learnt patterns by key. Knowing the vocabulary card for *freuen* alone does not establish that the learner has studied both prepositions.
3. Within the parts selected in Progress, favour learnt patterns that are difficult or due soon. Leave card scheduling to Anki. Keep Etudes first-attempt errors separate from Anki reviews.

For example, after *sich freuen auf + Akk.* in Anki, ask for *auf meinen nächsten Urlaub* in a sentence, *Worauf freust du dich?* as a question and *Ich freue mich darauf, dich wiederzusehen* as a clause. Give a future event as the meaning cue throughout.

## Build first in Etudes

### 1. Hybrid — Verbrektion — choose the case a verb requires

- [x] [Start with contrasting verbs](https://github.com/jernejvivod/german-etudes/issues/43). Give the noun and verb, hide the case and ask for the whole object. Use the same noun in both contexts, then shuffle the prompts.

| Prompt with *der neue Kollege* | Answer | Feedback |
| --- | --- | --- |
| Ich habe ___ geholfen. | dem neuen Kollegen | jemandem helfen |
| Ich habe ___ unterstützt. | den neuen Kollegen | jemanden unterstützen |
| Ich habe ___ geantwortet. | dem neuen Kollegen | jemandem antworten |
| Ich habe ___ angerufen. | den neuen Kollegen | jemanden anrufen |

Start with forms that visibly distinguish the cases. *Die Frau* and *das Kind* cannot distinguish nominative from accusative. Use simple nouns before adding weak nouns and adjectives.

- [x] Add [two objects](https://github.com/jernejvivod/german-etudes/issues/44) and [prepositional complements](https://github.com/jernejvivod/german-etudes/issues/45). Include *jemandem etwas erklären*, *jemanden etwas fragen*, *jemanden um etwas bitten* and *jemandem für etwas danken*. Give each object a clear role. Reuse the pronoun exercises for follow-up substitutions.

### 2. Hybrid — Substantivdeklination — produce the noun ending

Use Anki for noun-specific forms the learner struggles to recall. In Etudes, vary the case and number independently of the noun.

- [x] [Pair a recall table with sentences](https://github.com/jernejvivod/german-etudes/issues/48) where the noun itself must be typed. Include weak masculine nouns, mixed declension, genitive *-s/-es*, irregular plurals, dative plural *-n* and exceptions.

| Nominativ | Akkusativ | Dativ | Genitiv |
| --- | --- | --- | --- |
| der Mensch | den Menschen | dem Menschen | des Menschen |
| der Name | den Namen | dem Namen | des Namens |
| der Herr | den Herrn | dem Herrn | des Herrn |
| das Herz | das Herz | dem Herzen | des Herzens |
| die Kinder | die Kinder | den Kindern | der Kinder |

Contrast *mit den Kindern*, *mit den Frauen* and *mit den Autos*. Accept standard variants such as *des Tags* and *des Tages*. Check the existing helpers in `src/core/vocab.js` and `src/core/declension.js` before adding new rules.

### 3. Etudes — Satzumformungen — express the same meaning another way

- [x] [Mix sentence transformations](https://github.com/jernejvivod/german-etudes/issues/50) with a specified target and a whole phrase or clause to type. Include active and passive voice, passive alternatives, nominalisation in both directions, connectors, conditional inversion, infinitives, purpose clauses, participial attributes, reported speech, unreal wishes and modal passives.

| Given | Target | Example solution |
| --- | --- | --- |
| Man kann das Auto reparieren. | *sich lassen* | Das Auto lässt sich reparieren. |
| Weil es regnet, bleiben wir zu Hause. | *wegen* | Wegen des Regens bleiben wir zu Hause. |
| Obwohl es regnet, gehe ich spazieren. | *trotzdem* | Es regnet. Trotzdem gehe ich spazieren. |
| Wenn ich mehr Zeit hätte, würde ich kommen. | Omit *wenn* | Hätte ich mehr Zeit, würde ich kommen. |
| Der Mann, der dort steht, winkt. | Partizip I | Der dort stehende Mann winkt. |

The [Passive challenge](https://github.com/jernejvivod/german-etudes/issues/33) uses the same prompts and accepted answers, then asks for a tense change. Daily review draws only marked transformations and avoids the Passiv verbs and Nominalisierung examples already selected for the review whenever alternatives are available.

## Next — everyday sentence construction

| Mode | Planned extension | Decision to practise |
| --- | --- | --- |
| Hybrid | [Local prepositions · implemented](https://github.com/jernejvivod/german-etudes/issues/52) | Choose the preposition and article for *Wo? Wohin? Woher?* Compare *beim Arzt / zum Arzt / vom Arzt*, *zu Hause / nach Hause / von zu Hause*, *in Deutschland / nach Deutschland / aus Deutschland* and *in der Schweiz / in die Schweiz / aus der Schweiz*. |
| Etudes | [Temporal prepositions · implemented](https://github.com/jernejvivod/german-etudes/issues/53) | Contrast *seit drei Jahren*, *vor drei Jahren*, *in drei Jahren* and *für drei Jahre*. Supply a time reference or English cue so only the intended meaning fits. Practise *ab, von … an, bis, bis zu, innerhalb, während, bei, am, um, im*. |
| Etudes | [Infinitives and finite clauses · implemented](https://github.com/jernejvivod/german-etudes/issues/56) | Satzumformungen covers *dass* ↔ *zu*, *um … zu* versus *damit*, *ohne / statt … zu* vs. *ohne / statt dass*, *nicht brauchen … zu* and *haben / sein … zu*. |
| Hybrid | Pronominal adverbs with clauses | Recall the fixed preposition in Anki. In Etudes, extend noun replacement to *Ich freue mich darauf, dich zu sehen*, *Ich freue mich darüber, dass du gekommen bist* and *Es hängt davon ab, ob wir Zeit haben*. |
| Etudes | [Direct and indirect questions · implemented](https://github.com/jernejvivod/german-etudes/issues/55) | Turn *Wann fährt der Zug ab?* into *Weißt du, wann der Zug abfährt?* Contrast with *Weißt du, ob der Zug heute fährt?* |

## Later — range and nuance

| Mode | Topic | Example contrast or task |
| --- | --- | --- |
| Hybrid | Adjectives and nouns with fixed prepositions | *stolz auf, zufrieden mit, abhängig von, Interesse an, Angst vor, die Suche nach*. Reuse the Anki pairs and ask for the whole complement in Etudes. |
| Hybrid | Comparisons | Recall irregular forms in Anki. Practise comparisons in Etudes with *größer als, genauso groß wie, als ob er müde wäre, als wäre er müde* |
| Hybrid | Separable and inseparable prefixes | Learn the two meanings in Anki. In Etudes, use meaning cues for *Er fährt das Schild um* vs. *Er umfährt das Hindernis*. |
| Etudes | [Article choice · implemented](https://github.com/jernejvivod/german-etudes/issues/54) | *Er ist Arzt. Er ist ein guter Arzt.* Include zero article as a deliberate answer. |
| Etudes | Conditionals | Contrast real, hypothetical and counterfactual situations. Rewrite past conditions with *Hätte ich das gewusst, …*. |
| Etudes | Impersonal and placeholder *es* | Compare *Es regnet / Heute regnet es* with *Es kommen viele Gäste / Heute kommen viele Gäste*. |
| Etudes | Indefinite pronouns | *man / einen / einem*, *jemand / niemand*, *etwas / nichts* |
| Etudes | Numbers, dates and ordinals | Say and write *der einundzwanzigste Dezember* and *am einundzwanzigsten Dezember*. |
| Etudes | Modal particles | Use short dialogues with a stated intention. Compare *Komm her!*, *Komm mal her!* and *Komm doch mal her!* Allow plausible alternatives or use unscored practice. |

## Daily practice and mastery

[Daily review](https://github.com/jernejvivod/german-etudes/issues/63) offers 10, 30 and 50 sentences. Adaptive uses [first-attempt history](https://github.com/jernejvivod/german-etudes/issues/27) to revisit weak and neglected decisions while reserving space for unfamiliar and mastered material. Balanced keeps equal topic shares. Both use the parts selected in Progress and rotate topics when there are more topics than places.

For each new exercise, test a fresh sentence without hints, accept legitimate variants and explain the governing rule after a miss. Track first answers separately from retries. Check whether learners improve on unfamiliar prompts before expanding the exercise bank.
