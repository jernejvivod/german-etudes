# Practice games

**Status (16 December 2026)** — Blitz, Table Breaker and Daily tables integration (#23–26) are implemented. Unit tests and simulated screen transitions pass. Verify the live Electron flows with `node --test test/e2e/{blitz,breaker,daily-tables}.e2e.js`.

## Table Breaker

The shared round in `src/core/blitz.js` takes `fullBoard: true` to cover every cell, shuffled within each block. The board reuses the table renderer and keeps one input enabled. Adjective cells use sentence prompts. Other boards preserve table semantics, including case codes for prepositions. Misses return after the first pass. Report cleared count separately from first-pass accuracy. Daily games use each step’s source topic and settings. The completion callback fires only after every cell is cleared. Daily Blitz covers the full table in random order, while topic Blitz samples at most 20 cells.

## Blitz cues

Hybrid is the default. A compact phrase is the main cue, with the table labels above it. Contextual hides the labels and Abstract retains the original prompt. The selector next to Blitz persists across topics. Compare records within each mode only.

`src/core/cues.js` adapts each sampled question once before timing starts. Adjective sentences come from the topic generator with the selected vocabulary source. Other topics use controlled examples. Preposition sentences test the article, including location versus destination for two-way prepositions. Passive uses a model sentence to fix the tense. Keep retries identical and preserve table IDs. Future work could add minimal pairs that vary only the determiner or case.

## Speed practice

Blitz keeps enough context to choose one form. For instance, keep the verb in *ich mag heiß___ Kaffee* but trim a dative prompt to *mit heiß___ Kaffee*. Start and adjective Table Breaker still use full sentences. All Blitz rounds show live correct answers per minute.

The optional topic challenge runs for 60 seconds including corrections. Reshuffle the pool as needed and avoid repeating a cell across the boundary. The clock is checked on submission as well as on screen refresh. At zero, lock the score and retry missed prompts without time pressure. Compare challenge results by correct count, fewer mistakes and then median time. Challenges have separate records and never award daily credit.

## High scores

`src/core/scores.js` saves one dated result per finished round in the local profile, under the existing record key. Older undated Blitz bests remain eligible without contributing fabricated graph points. `src/core/score-view.js` lists personal bests and plots correct answers or median response time per setup. Timed rounds save at expiry even if a review follows. This is round history only. Per-cell mastery (#27) remains separate.

## What should improve?

Writing a paradigm in order can hide a gap. Can you produce *-em* for strong masculine dative without first reciting *-er, -en*? Can you then say *mit kaltem Kaffee*? Practise independent recall, measure accuracy before speed, and keep testing transfer in sentences. A good game earns its place by changing what the learner practises.

Offer modes next to the relevant exercises. Keep the existing Start and table-only actions. Use the same settings, learnt parts, keyboard navigation and exit safeguards. No separate curriculum, currency or streak penalties. A dedicated Arcade screen can wait.

## First release

1. **[#23](https://github.com/jernejvivod/german-etudes/issues/23) Shared table questions.** Use the actual table step as the source of truth. Emit a stable semantic ID, topic, prompt, accepted answers and original cell coordinates for every editable cell. Keep session coordinates separate from history IDs. Shuffle with an injectable random source. Build only the round logic needed by the two modes.
2. **[#24](https://github.com/jernejvivod/german-etudes/issues/24) Blitz.** Show one shuffled prompt without neighbouring cells, e.g. *stark · Dativ · maskulin*. Type the ending and submit. Advance immediately on success. On a miss show the correction and bring it back later until correct. Show first-pass accuracy, combo, median first-attempt time and a comparable personal best. Start with a finite round and no forced timeout. Short sampled rounds are extra practice.
3. **[#25](https://github.com/jernejvivod/german-etudes/issues/25) Table Breaker.** Show the familiar board and highlight one random outstanding cell. Clear correct cells, flag misses and revisit them after other cells where possible. Provide text or icons alongside colour. Clear every block to finish. A perfect clear requires no first-pass mistakes. The full adjective board has 48 cells across strong, weak and mixed declension.
4. **[#26](https://github.com/jernejvivod/german-etudes/issues/26) Daily integration.** Reuse the learnt table steps and their order. A full board qualifies for Daily tables. For Blitz, require full coverage and correction of misses before awarding game completion. Skip credit for partial samples and duplicate retries. Preserve classic checking semantics. Test leaving mid-round, multiple tables, and the 04:00 rollover.

### Implementation map

- `src/core/app.js` owns rendering, focus, checks and navigation. Classic tables and Blitz both use `questions.cellGap` and `cloze.isCorrectGap`. Preserve aliases and corrections. Distinguish an intentional zero ending from skipping a question.
- `src/core/daily.js` builds steps with `onChecked`. Calling it records the table as seen. Invoke it once per completed game table. Use `scope.js` and Progress as the authority for eligibility.
- `src/core/questions.js` adapts `topic.table(settings, rnd)`. Each block stores `answers[column][row]`. Preserve context when removing a cell from its grid. Disambiguate *sie* singular, *sie* plural and formal *Sie*. Identify prepositions by word, since their positions shuffle. For passive auxiliaries show the supplied participle and ask only for the missing auxiliary.
- The seven fixed topics are adjective endings, determiners, pronouns, passive, prepositions, nominalisation and noun declension. Verb forms and Funktionsverbgefüge have session tables but need separate adapters. Keep generated noun phrases optional until their case and vocabulary are reliable.
- Keep state transitions testable without the DOM. Reuse `mistakes.js` where suitable, `store.js` for local records and existing Electron screens for input. Inject a clock. Count only first attempts, exclude feedback time and keep retries out of Anki results. Compare records only within the same mode, scope and round size.
- Run `npm test`. Extend the seeded tests in `test/daily-tables.test.js` and Electron coverage in `test/e2e/`. Use `npm run start:clean` for manual checks.

## Passive challenge

Open **Satzumformungen** and choose **Passive challenge** ([#33](https://github.com/jernejvivod/german-etudes/issues/33)). Each pair starts with an active sentence. Keep any named agent in the passive, then change the tense of the corrected sentence. The challenge shares its answer forms, corrections and mistake retries with the mixed drill. Only the first item of each pair counts towards Anki word rotation.

## Follow-up backlog in recommended order

| Mode or feature | First playable scope | Main constraint |
| --- | --- | --- |
| [#27](https://github.com/jernejvivod/german-etudes/issues/27) Mastery history | [Local history](https://github.com/jernejvivod/german-etudes/issues/60), [first attempts](https://github.com/jernejvivod/german-etudes/issues/61), [focused practice](https://github.com/jernejvivod/german-etudes/issues/62) and [Adaptive review](https://github.com/jernejvivod/german-etudes/issues/63) | The Mastery screen shows accuracy, sample sizes, table recall times and interactive heatmaps. Optional practice targets slow or missed items. Adaptive uses sentence history only. Progress marks remain manual. |
| [#28](https://github.com/jernejvivod/german-etudes/issues/28) Survival | Three lives, mixed prompts from learnt topics, increasing difficulty | Use only enabled material. Keep it separate from daily completion. |
| [#29](https://github.com/jernejvivod/german-etudes/issues/29) Verb Arena | Complete third-person present, Präteritum, Partizip II and auxiliary for a verb | Reuse Verbformen and optional Anki selection. Handle accepted variants and contextual auxiliaries. |
| [#30](https://github.com/jernejvivod/german-etudes/issues/30) Falling Words | Classify descending prepositions with A, D, G or W | Support adjustable speed and reduced motion. Two-way classification differs from choosing case in a sentence. |
| [#31](https://github.com/jernejvivod/german-etudes/issues/31) Fehlerjagd | Correct one controlled ending error or accept a correct sentence | Include clean examples and reject ambiguous mutations. Later reuse real errors. |
| [#32](https://github.com/jernejvivod/german-etudes/issues/32) Sentence Builder | Assemble clauses with weil, deshalb and fronted subordinate clauses | Reuse Satzstellung. Constrain prompts or accept alternative valid orders. |
| [#34](https://github.com/jernejvivod/german-etudes/issues/34) Matching Pairs | Pair Funktionsverbgefüge with their verbs | Accept all valid matches, including repeated verbs. Keep recognition practice supplemental. |

After the first release, compare performance on unseen sentence prompts with table recall. If only game scores improve, prioritise contextual practice before adding more modes.
