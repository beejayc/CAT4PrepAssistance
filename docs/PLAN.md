# CAT4 Level F Prep App: Build Plan

This is the approved blueprint for whoever builds, including a smaller model. Progress is recorded in `docs/test-reports/`.

## Rules for the builder
- Do the phases in order and the tasks in order. Do not add features that are not listed.
- For every logic task: write the test, see it fail, write the code, see it pass.
- Never weaken a test or a validator to make a phase pass. Discard bad questions instead.
- If a step is ambiguous or fails three times, stop and ask.
- No runtime network calls: no CDN, web fonts, analytics or LLM.
- All questions are original. The web is used for format facts only.

## Phase gate (same for every phase)
1. Run `npm run verify` (typecheck, unit tests, bank validation, build, end-to-end tests; each joins as it comes to exist).
2. Write `docs/test-reports/phase-N.md`: commands run, pass/fail counts, failures, known gaps.
3. Show the human the report and that phase's "Human check" list, then **stop**.
4. Only after the human says "approved": commit, tag `phase-N`, push to `beejayc/CAT4PrepAssistance`.
5. If the human asks for changes, fix them and restart the gate at step 1.

## Fixed decisions
- One student, no accounts. Primary machine is the Windows laptop; Ubuntu is the backup.
- Stack: Node 22.13+, npm, TypeScript, React, Vite, Express, `tsx`, Vitest, Playwright.
- SQLite through built-in `node:sqlite`; no native packages. Keep all calls in `server/db.ts`, as the module is experimental.
- `data/bank.db` is read-only and in git. `data/progress.db` is git-ignored.
- British spelling; no references known only in the UK or only in the US.
- Raw score, accuracy, pace and trend. The one predicted figure is the labelled home estimate on mock results.

## Exam structure (`shared/exam.ts`)
- Part 1: FC Figure Classification 24 questions/10 min; FM Figure Matrices 24/10.
- Part 2: VC Verbal Classification 24/8; VA Verbal Analogies 24/8; NA Number Analogies 18/10.
- Part 3: NS Number Series 18/8; FA Figure Analysis 18/9; FR Figure Recognition 18/9.
- Total 168 questions, 72 minutes. Source is third-party prep sites; GL's own pages could not be read.
- `ALLOW_BACK_WITHIN_SUBTEST = true` is one constant, because the real rule is unconfirmed.

## Bank size
- Practice: 250 per subtest = 2,000.
- Five locked mocks: 5 x 168 = 840.
- Required per subtest: 370 for FC, FM, VC, VA; 340 for NA, NS, FA, FR. Total 2,840.
- Target difficulty: 30% easy, 45% medium, 25% hard, within 5 points per subtest.

## Folders
- `docs/` PRD, plan, exam format notes, test reports
- `shared/` types, exam constants, figure renderer, seeded random
- `scripts/generate/`, `scripts/validate/`, `scripts/build-bank.ts`
- `data/questions/*.jsonl` accepted questions, the source for `bank.db`
- `data/rejected/*.jsonl` discarded questions with reasons
- `server/` API and databases; `web/` React app; `tests/` unit and e2e

## Question record (`shared/types.ts`)
- `id` such as `NS-0001`; `subtest`; `difficulty` 1-3; `ruleTags[]`; `seed`
- `stem`: words, numbers or figure scenes
- `options`: exactly 5; `answerIndex`: 0-4
- `explanation`: ordered steps, each with text and an optional figure scene
- `pool`: `practice` or `mock1` to `mock5`
- `signature`: hash of normalised stem plus sorted options, for duplicate detection
- Figures are stored as JSON scenes (shape, position, size, rotation, fill, line style) and drawn by one renderer. Never store raw SVG.

## Phase 0: Foundation
- Run `git init` inside `CAT4PrepApp`, branch `main`, add the remote. Leave the home-level repo untouched.
- Rename the PRD to `docs/PRD.md` and update it with every decision here: SQLite replaces localStorage/JSON, no Docker, fixed bank, new bank size, validators, lessons, daily practice, no predicted scores, US 8th grade = UK Year 9.
- Add this plan, `docs/exam-format.md` with sources, `.gitignore`, README, the npm scripts, types and exam constants.
- Tests: exam totals are 168 and 72; the schema rejects 4 options, duplicate options and a bad `answerIndex`.
- Human check: read the PRD; `git status` shows only project files.

## Reference level (applies to Phases 1-4)
- Match the school sample paper in `docs/sampleguide/` (git-ignored; never commit it or copy its questions). Read it before writing a generator.
- Number: no single-operation rules. NA uses two-step rules and powers; NS uses changing gaps, two-step, alternating, interleaved, squares and cubes. Wrong options are close and include traps.
- FC: often two rules at once. FM: mostly 3x3, with two or three changes. FA: 1-3 folds including diagonals. FR: target keeps its size and orientation.
- VC and VA: precise, older-reader vocabulary; wrong options share the theme but miss one qualifier.

## Phase 1: Number questions (NA, NS)
- NA: two worked pairs, then `[e -> ?]`. Rules: two-step combinations, fractions, and squares or cubes with an adjustment.
- NS: changing and doubling gaps, multiply then adjust, alternating operations, interleaved series, shifted squares and cubes, sum of previous two.
- Distractors come from real mistakes: wrong operation, only one step applied, off by one step.
- The solver is a separate file and must not import the generator. It tries every rule in its bounded list that fits the given numbers.
- Reject if the solver disagrees with the key, or another fitting rule leads to a different listed option.
- Tests: hand-written known answers for each rule; a deliberately ambiguous question is rejected; the same seed gives the same output.
- Human check: 10 NA and 10 NS samples in `docs/samples/index.html`.

## Phase 2: Figure questions (FC, FM, FA, FR)
- Build the scene renderer first: black, white, grey and hatched fills, readable at 80 px and in print.
- FC: three figures share a rule. Attributes: shape, sides, fill, size, count, rotation, symmetry, inner shape, line style.
- FC checker: only the key fits the intended rule. Test all single and paired attribute rules true of the three figures; reject if any picks out a different single option.
- FM: 2x2 and 3x3 grids; rotate, reflect, change fill, change count, add or remove a part. Reject if another consistent transformation predicts a different listed option.
- FA: 1-3 folds and 1-3 punches. The generator unfolds the punches; the checker instead maps every point of the flat sheet through the folds and tests for a hole. Results must match.
- FR: the target appears in exactly one of five line designs, same size, not rotated. The checker merges collinear lines and tries every grid translation in all five options.
- No two options may render identically, including after symmetry (a square rotated 90 degrees is the same square).
- Tests: known-answer fixtures per type, ambiguous fixtures rejected, renderer snapshots.
- Human check: 10 samples per type, on screen and printed; confirm the FR style matches any official example you have.

## Phase 3: Verbal questions (VC, VA)
- VC: three words share a link; choose the fourth. VA: A is to B as C is to ?.
- A generator subagent writes batches of 20 with key, explanation and the relationship tested.
- A script shuffles options with a seed and writes a blind copy with no key, explanation or tags.
- A separate validator subagent sees only the blind copy. For each question it returns its answer and any other defensible option.
- A script accepts only if the answer matches and no other option is defensible. Never repair a reject in place; write a new question.
- Reject repeated word sets, and cap any one answer word at 3 uses per subtest.
- Tests: the blind file leaks no key; mismatch, second-answer and duplicate cases are all rejected.
- Human check: 10 VC and 10 VA samples. **All 80 samples need approval for style and difficulty before Phase 4.**

## Phase 4: Full bank
- Generate until every subtest reaches its required count after rejection.
- Assign mock pools first, matching the difficulty mix and ordering easy to hard; the rest is practice.
- `npm run bank:build` creates `bank.db` from JSONL; `npm run bank:validate` rechecks every question.
- Tests: exact counts, no duplicate signatures, no practice/mock overlap, answer positions A-E each 15-25% per subtest, every figure renders.
- Human check: the rejection report, plus 5 random questions per subtest.

## Phase 5: Server and progress
- Tables: `attempts`, `attempt_sections` (with `deadline_at`), `responses` (choice, correct, milliseconds), `seen`, `worksheets`, `lessons_read`.
- Endpoints: start practice, start mock, start section, save answer, submit section, results, progress, worksheet, export, import.
- Listen on `127.0.0.1` only. `npm start` serves the built app and opens the browser.
- The server owns the clock: it rejects answers after the deadline and auto-submits expired sections, even after a restart.
- Mock responses never include the key until the whole mock is complete.
- Sampling: unseen practice questions first; if none remain, reuse the oldest seen and label them "repeat".
- Import validates the file and backs up the current progress first.
- Tests: expiry, restart mid-section, no key leakage, no repeats, export/import round trip, bad import refused.
- Human check: review results; start the server on Windows.

## Phase 6: Practice, lessons, daily session
- Home: Today's practice, Section practice, Mock exams, Lessons, Worksheets, Progress.
- Practice: choose subtest, difficulty and length; feedback after each question or at the end.
- Today's practice: 30 questions, made of 13 from each of two subtests plus 4 previously missed. Subtests unpractised for 5 days go first, then the lowest recent accuracy. Fill any shortage of missed questions with new ones.
- Lessons: 8 pages, each with how it works, common rules, a strategy and three worked examples not in the bank.
- Explanations: unfolding steps for FA, highlighted shape for FR, the rule in words for FC and FM.
- Keyboard: A-E to choose, Enter for next. A held Enter moves on once only.
- Home offers to continue the latest section practice left part way, and shows a running timed mock.
- Tests: selection rules with fixed data; end-to-end daily session including a missed question returning.
- Human check: the student completes one daily session.

## Phase 7: Mock exams
- Timed and untimed versions use the same five mocks; taking one either way uses it up.
- Flow: untimed examples, Begin, countdown, submit or expiry, next subtest. Breaks between Parts; Parts may be on different days.
- Back, skip and change are allowed within the open subtest, then it locks. Refresh does not gain time.
- Retakes are labelled and left out of trends. Suggested weeks 1, 3, 5, 7, 8; not enforced.
- Examples before a subtest never offer their answers.
- No score or answer until all eight subtests are finished. The results page shows scores and a **Review test** button.
- Review test: one question at a time, subtest and question buttons marked right, wrong or unanswered, the student's choice beside the correct answer, and the explanation.
- Tests: full 168-question run, expiry with a fake clock, refresh, resume next day, results hidden until the end.
- Human check: sit one Part in real time.

## Phase 8: Worksheets and progress
- Worksheets: choose subtest, difficulty and count; print through the browser; key and explanations on separate pages.
- Each sheet has a code for reprinting. Its questions are marked seen and never come from mocks.
- Progress page: trend, accuracy and pace by subtest and battery, weak areas, mock history. No password.
- Tests: print layout does not split a question across pages; the key matches the sheet; progress figures match fixtures.
- Human check: print one sheet per battery.

## Phase 9: Release
- Playwright runs the whole app with all non-local requests blocked and asserts none were attempted.
- Question changes render in under 50 ms.
- README has Windows steps first: install Node and Git, clone, `npm install`, `npm run build`, `npm start`; then updating and moving progress to Ubuntu.
- Human check: clean clone on Windows, turn Wi-Fi off, do a practice set, a mock section, a worksheet and an export.
- Tag `v1.0`.
