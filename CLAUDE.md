# CAT4 Level E Prep

Offline practice app for one student. The primary machine is a Windows laptop; development is on Ubuntu.

Read [docs/PRD.md](docs/PRD.md) before changing behaviour and [docs/PLAN.md](docs/PLAN.md) before starting a phase. Exam facts and what is still unconfirmed: [docs/exam-format.md](docs/exam-format.md).

## Working agreement
- Commit and push only after the parent approves. Until then, show test results and what to check, then stop.
- Do what the plan lists. If a step is ambiguous or fails three times, ask.
- Write the test first and see it fail.
- A phase ends with a report in `docs/test-reports/`, then approval, commit, tag `phase-N`, push to `main`.

## Privacy
`docs/sampleguide/` holds school papers naming the school and the child. It stays git-ignored. Use it to judge difficulty; write original questions, and keep both names out of every project file.

## Rules the code depends on
- The question bank is fixed: nothing is generated while the app runs, and the app makes no network requests.
- `scripts/validate/` works out answers independently of `scripts/generate/` (a test enforces it). When a question fails a check, discard the question; the check stays as strict as it was.
- Verbal questions count only with verdicts from a validator subagent that saw the blind copy, never the key.
- A mock sends no answer or score until all eight subtests are finished. The server owns the clock.
- Progress is stored by question `signature`, not id.
- Scores are raw. The one exception is the labelled home estimate on mock results (`web/src/estimate.ts`); progress, trends, practice and worksheets stay raw.
- British spelling, with no words or references known only in the UK or only in the US.
- All SQLite calls go through `server/db.ts`. File paths come from `fileURLToPath`, so they work on Windows.
- `shared/render-svg.ts` is the only thing that draws figures.
- A subtest's colour is its battery's: give the element `tone(code)` from `web/src/Icon.tsx`. Figures stay black on white, and printed sheets carry no colour. Fonts are npm packages, never links.

## Traps
- Windows ignores capitals in file names, so `Review.tsx` and `review.ts` in one folder break the build there only. A test guards this.
- Browser tests run the built app: run `npm run build` first, or they test the old one.
- Port 4444 may be the family's running app and `data/` their real progress. For experiments set `PORT` and `DATA_FOLDER` to spares, and stop only the server you started (stopping `npx` leaves its `node` child running).
- Striped fills are looked up by one shared id, and Chrome draws nothing if the first match is in a closed panel. `web/src/main.tsx` keeps one at the top of the page.
- Give `useEffect` a braced body around `scrollTo`: newer Chrome returns a promise, which React treats as a clean-up and the screen goes blank.
- `bank:generate` followed by `bank:build` reshuffles mocks and practice pools. Avoid it while a mock is part done.
- Changing the words or options of a lesson example in `data/lessons/verbal-drafts.json` needs a new blind verdict before `npm run lessons:build`.

## Checks
`npm run verify` runs everything. It needs Google Chrome; the print tests also need `pdftotext` and are skipped without it.
