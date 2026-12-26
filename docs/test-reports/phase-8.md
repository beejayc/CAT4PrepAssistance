# Phase 8 test report: Worksheets and progress

Run on 26 December 2026 on Ubuntu, Node 22.22.1, Google Chrome. **Human approval: given 26 December 2026** (the parent replied "Approve Phase 8. git push phase 8").

## Commands
`npm run verify`: passed.

| Step | Result |
|---|---|
| Type check | passed |
| Unit and server tests | 200 passed, 0 failed (27 files) |
| Bank validation | bank is valid |
| Web build | passed |
| Browser tests | 19 passed, 0 failed (also 3 repeated runs of the set) |

## The tests the plan asks for
| Plan item | Covered by |
|---|---|
| Print layout does not split a question | 30-question sheets of FM, FA and VC printed to PDF and read page by page; all three fail if the page-break rule is removed |
| The key matches the sheet | browser test against the bank |
| Progress figures match fixtures | unit tests on fixed records, and a browser test on a fixed progress file |

## What was built
- Worksheets: subtest, difficulty and count (10, 20, 30 or 50); answers on separate pages; reprint by sheet code.
- Progress: weekly trend overall and by battery, accuracy and pace by subtest and battery, weak areas, mock history.
- **Save and load a progress file**, on the progress page. The PRD requires it and the server already did it, but no phase of the plan gave it buttons.

## Choices made where the plan did not say
- Weak areas: under 70% over about the last 40 questions, at least 10, three at most.
- Weeks start on Monday. Finished sets only; retakes and unfinished mocks are left out.

## Failures found and fixed
- Week dates showed a day early in time zones west of London. Fixed; the test now runs in New York time.

## Known gaps
- Not run on Windows, and nothing printed on paper yet.
- Answers written on a worksheet are not entered into the app, so they do not count towards progress.
- There is no list of earlier sheets: keep the printed code.
- A practice set left part way does not count towards progress.
- The browser may add its own header and footer to printed pages; this can be turned off in the print window.
- The print tests need `pdftotext` and are skipped where it is missing.

## Human check
- [ ] Print one sheet per battery.
