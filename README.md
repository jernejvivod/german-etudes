# German Etudes

Short daily German grammar drills in a desktop app (Electron): adjective endings, the passive voice, prepositions, articles, pronouns, verb forms, word order, nominalisation, Verbrektion, Substantivdeklination, Satzumformungen and Funktionsverbgefüge.

**Verbrektion** mixes five constructions. Select just **Direct objects** for the opening contrast (*dem neuen Kollegen helfen* vs. *den neuen Kollegen unterstützen*). Add **Fixed prepositions** to decide when you need a preposition (*mit dem neuen Kollegen sprechen*). For two objects, write both in neutral order in a single gap. **Two nouns** asks for *dem Mann das Buch*, **One pronoun** for *ihm das Buch* or *es dem Mann*, and **Two pronouns** for *es ihm*. The prompt marks which nouns to replace. Where several constructions fit, feedback shows and reads your accepted version and explains the alternative.

Mark each construction separately in Progress. Earlier Verbrektion marks count for direct objects only. **My Anki words** favours learnt Langenscheidt verbs and people. The drill rotates openings and limits relatives to about one in three people. It also recognises selected paired cards such as *Arzt, die Ärztin, Ärzte*. Fixed prepositions use the full expression and case from *Präpositionen* or *Feste Verbindungen*, so *sich freuen auf* and *sich freuen über* are separate. The settings show the number of matching learnt patterns. Built-in practice works without either deck.

**Substantivdeklination** asks for the definite article and noun. Given *das Kind · Plural* and *Wir spielen mit ___*, type *den Kindern*. Infer the case from the sentence. After checking, you see the case and the rule. Practise weak masculine nouns, mixed nouns and exceptions, genitive endings, or plurals. Mark each group separately for sentences and tables in Progress. **My Anki words** prioritises learnt Langenscheidt nouns that match the built-in examples. The table and games use fixed examples.

**Satzumformungen** gives you a source sentence and a target construction. Type the whole missing phrase or clause. For *Obwohl er müde ist, arbeitet er weiter.* and the target *trotzdem*, complete *Er ist müde. ___* with *Trotzdem arbeitet er weiter*. Keep the original words where possible. Each task checks a set of accepted rewrites.

Mix 18 groups or select them individually. They cover voice changes, passive alternatives, nominalisation in both directions, connectors, conditional inversion, infinitives, purpose clauses, participial attributes, reported speech, unreal wishes and modal passives. Practise direct and indirect questions with a question word or *ob*. For *ohne* and *statt*, decide whether the two actions share a subject. Rewrite obligations with *haben / sein … zu* and lack of obligation with *nicht brauchen … zu*. **My Anki words first** favours examples with matching learnt Langenscheidt cards. Mark groups in Progress for Daily review. The separate **Passive challenge** uses pairs. First rewrite an active sentence in the passive, then change the tense of the same passive sentence. A ten-sentence round gives you five pairs.

**Orts- und Zeitangaben** asks for the entire phrase. Use *der Arzt* to produce *beim Arzt*, *zum Arzt* or *vom Arzt* according to the situation. For *drei Jahre*, distinguish an ongoing duration (*seit drei Jahren*) from a planned stay (*für drei Jahre*). Mark place and time groups separately in Progress. **My Anki words first** favours examples with matching learnt Langenscheidt cards.

**Artikelwahl** uses short contexts to contrast first mentions and known referents, professions and descriptions, and general or specific mass nouns and plurals. Type the inflected article or explicitly enter `0` or `∅` for no article (*Er ist Arzt* vs. *Er ist ein guter Arzt*). A blank answer counts as a mistake.

With the *My Anki words* option, the drills use the words you have learnt in the Anki deck *Langenscheidt Basic German Vocabulary*. They favour the hard words (many lapses, low ease) that are due today or soon. The app only reads a snapshot of the collection and never changes it.

Generated sentences use a different noun whenever another suitable one fits the round. They favour learned Anki nouns and set aside the last 48 correctly answered notes for up to three days. A missed word can return next round. When fewer than eight suitable nouns are due within a week, the app widens its preference to as much as 30 days. Later learned words can still appear, and built-in nouns fill gaps in small pools. *Anki-Sätze* always respects your selected due-date window.

## Run

Requires Node.js 22 or newer.

```sh
npm install
npm start   # the app
npm test    # the tests
```

On macOS, solved sentences can be read aloud with the system's German voice.

A round of sentences ends with the ones you missed, which come back until each is answered right; the score and the Anki cards count only the first answers.

Esc goes up one level (round → options → topic list; Progress → topic list), ⇧Esc straight to the topic list; during a round either needs a second press. ← Topics and ✕ ask first once something in the round is answered.

## Install as a Mac app

```sh
npm run install-app
```

builds *German Etudes.app* for this Mac and puts it in `/Applications`, so it opens from Spotlight. Run it again after pulling or merging to update; it quits a running copy first. The app keeps its data where `npm start` does (`~/Library/Application Support/German Etudes`), so both see the same marks, and only one copy runs per profile. The app is signed ad hoc, for this Mac only.

- `npm run package` only builds the app, into `out/`.
- `npm run start:clean` runs the source on a throwaway profile, deleted on quit: for trying a branch without touching your data. Plain `npm start` uses the real data.
- `npm run icon` regenerates the icon (`build/icon.icns`, `build/icon.png`) from `build/icon.svg`.

## Blitz

Open Adjektivendungen, Passiv, Präpositionen, Artikelwörter, Pronomen, Nominalisierung or Substantivdeklination and choose **⚡ Blitz**. Type the answer and press Enter. Use `0` for no ending. After a miss, press Enter to dismiss the correction. Missed prompts return until answered correctly.

Choose the cue next to the Blitz button. **Hybrid** (default) shows a short German phrase with a small grammar cue. **Contextual** hides the grammar cue. **Abstract** uses the original table labels. The app remembers your choice across topics. In Hybrid and Contextual, prepositions ask for an inflected article and passive prompts give you a model sentence to match.

A topic round samples up to 20 different cells from the selected table. Only first attempts count towards the score, combo and median time. Personal bests compare accuracy first, then speed, within the same cue mode, table scope and round size. Only rounds launched from Daily tables count towards daily completion.

For a timed round, choose **60 s** beside Blitz on a topic screen. The timer starts immediately and runs through corrections. The pool reshuffles as needed. Score one point per correct answer before time expires, then review misses without a timer. Records are separate from regular Blitz. Fewer errors break ties, followed by faster median response time.

The pace indicator shows correct answers per minute. Regular Blitz excludes correction and review time. The challenge uses the full minute, including corrections. Daily Blitz stays untimed.

## Table Breaker

Choose **Table Breaker** on any of the seven fixed-table topics. Type the highlighted cell and press Enter. Each block is shuffled separately. Adjective boards show a sentence above the grid. For determiner endings, type `0` for no ending. For prepositions, enter the case or `W` for a two-way preposition.

After a miss, press Enter to acknowledge the correction. Cells marked ↻ return after the first pass. A perfect clear requires every cell right on the first attempt. Press Enter on the completed board to play again. Topic rounds do not count towards Daily tables.

## High scores

Open **High scores** on Home for every topic, beside the games to filter by topic, or on a round result to open that setup. Expand a row to graph correct answers or median response time. **Round history** lists the exact scores, dates, accuracy and times. Esc returns to the previous screen.

Table Breaker and regular Blitz rank first-try correct answers, then faster median time. A 60-second challenge ranks correct answers, then fewer errors and faster median time. Timed results save at the deadline, other games after the last correction. Cue modes, round sizes and question pools have separate records. Classic exercises do not count.

Scores stay in the local app profile. Older Blitz records have no timestamp and appear without a graph until you play again. Use `npm start` to keep scores. The temporary profile from `npm run start:clean` is deleted on exit.

## Daily review

What you have learnt is marked on **Progress**, linked under the two daily cards. It lists every topic with its parts (its checkbox options' choices, such as Passiv → Tenses → Präteritum), each with a *Sentences* box and, where the topic's fixed table holds that part, a *Table* box. Each topic's line has a switch per kind that ticks or clears all its parts at once; for a topic without parts (Funktionsverbgefüge, Anki-Sätze, the tables of Adjektivendungen and Nominalisierung) the switch is the mark itself. Changes save at once, and a count shows the parts and topics learnt. A topic needs a part ticked in each of its options (Passiv: a kind and a tense), and the parts have to make sense together; otherwise its line says what is missing and the daily exercises leave it out. Marks from before parts could be ticked show the parts they held.

The **Daily review** on the home screen mixes sentences from every topic with parts ticked for Sentences, in equal shares, Short, Normal or Long (about 10, 20 or 30), the remainder going to the topics seen least recently. It uses exactly the ticked parts, the topic's current settings for the rest (hints, "with adjectives" …) and *My Anki words*. A day starts at 4:00. **Daily tables** covers every table marked learnt, least recently practised first. Choose Classic, Blitz or Table Breaker. Daily Blitz uses the same cue selector as topic Blitz and covers the entire table. Both games credit each table when you have answered every cell correctly, including retries. Classic credits the first check as before.

A topic's options screen only sets the next round. It says what the topic is marked learnt for, links to it on Progress (*Edit in Progress*), and has two quick buttons: *Practise what's new* ticks the parts not learnt yet, *Practise what's learnt* those learnt for either kind.

## Anki decks

`tools/` builds extra Anki packages (`.apkg`), such as Partizip II, Präpositionen and the B1 words missing from the deck. Each script's header says how to run it.

## License

MIT

## Development plans

See the [grammar roadmap](docs/grammar-roadmap.md) for missing topics, example exercises and priorities for daily review.

See the [practice games roadmap](docs/practice-games.md) for proposed modes, implementation notes and milestones.
