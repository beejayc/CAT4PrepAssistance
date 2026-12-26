# Phase 7 test report: Mock exams

Run on 26 December 2026 on Ubuntu, Node 22.22.1, Google Chrome. **Human approval: given 26 December 2026** (the parent replied "Approve. push to Git main.").

## Commands
`npm run verify`: passed.

| Step | Result |
|---|---|
| Type check | passed |
| Unit and server tests | 193 passed, 0 failed (26 files) |
| Bank validation | bank is valid |
| Web build | passed |
| Browser tests | 14 passed, 0 failed (also 3 repeated runs of the set) |

## The tests the plan asks for
| Plan item | Covered by |
|---|---|
| Full 168-question run | browser: all eight subtests, two breaks, 168 out of 168 |
| Expiry with a fake clock | server test, and browser test moving both clocks |
| Refresh | server test, and browser test keeping answers and time used |
| Resume next day | browser test |
| Results hidden until the end | server test, and checked before every subtest of the full run |

## What was built
- Mock list with suggested weeks, timed or untimed, continue, and results of every sitting.
- Before each subtest: two untimed examples (the first two from its lesson, without their answers), then Begin.
- Countdown, numbered question buttons, Back and Next, and a warning about unanswered questions before finishing.
- Every choice is saved at once, so nothing is lost when time runs out.

## Added at the parent's request
- The results page of a mock shows scores only, with a **Review test** button.
- Review test shows one question at a time with the student's choice beside the correct answer. Tested: nothing is revealed with seven of eight subtests done.
- The PRD and build plan were updated to match.

## Choices made where the plan did not say
- Timed or untimed can be changed until the first subtest is begun.
- A mock that is opened but never begun does not count as used.
- Enter on the last question opens the finish warning; finishing needs a click, so it cannot happen by accident.

## Failures found and fixed
- **Reported by the parent:** example questions offered "Show answer" before anything had been chosen. In lessons the button now appears only after a choice. Before mock subtests it was then removed altogether, as the parent asked. Both have tests.
- **From Phase 6:** striped shapes drew blank in Chrome when a collapsed panel higher up also had stripes, as on a results page. Fixed, with a test.

## Known gaps
- Not run on Windows.
- A subtest that runs out of time counts as finished, so its unanswered questions appear in the review.
- A mock left part way stays unfinished, and shows no results until every subtest is done.
- Whether the real test allows going back is still unconfirmed (`ALLOW_BACK_WITHIN_SUBTEST`); the app was only tested with it on.
- The 50 ms question-change target is measured in Phase 9.

## Human check
- [ ] The student sits one Part in real time.
