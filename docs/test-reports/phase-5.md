# Phase 5 test report: Server and saved progress

Run on 26 December 2026, Ubuntu, Node 22.22.1. **Human approval: given 26 December 2026.**

| Command | Result |
|---|---|
| `npm run typecheck` | Pass |
| `npm test` | 160 passed, 0 failed (20 files) |
| `npm run bank:validate` | Bank is valid |
| `npm run build` | Pass |
| `npm start` | Serves the page and API on 127.0.0.1; clear message if already running |

## Built
- Local server with practice, mocks, timers, results, progress, worksheets, export and import.
- Progress in `data/progress.db`; every import first saves a backup in `data/backups/`.
- A placeholder page showing that the server, question bank and progress file work.

## Tested
Time running out, restart mid-section, no key in any mock response, no repeats until a pool is used up, export and import round trip, damaged files refused.

## Fixed along the way
Three scripts built file paths in a way that fails on Windows. A test now prevents it.

## Choices made where the plan was silent
- Saved progress refers to each question by its fingerprint, not its number, so rebuilding the bank does not scramble history.
- Mock answers are marked only when the whole mock is finished, so an export cannot reveal them.
- Requests addressed to any other host name are refused.

## Known limits
- Changing the computer's clock changes the timer.
- There is no end-to-end browser test yet; it starts with the real screens in Phase 6.
- Run on the Windows laptop by the parent, who reported that it passed.

## Human check
- [x] Review these results.
- [x] On the Windows laptop, follow "Running it" in the README. The page should report 2840 questions.
