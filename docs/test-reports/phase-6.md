# Phase 6 test report: Practice, lessons, daily session

Run on 26 December 2026 on Ubuntu, Node 22.22.1, Google Chrome. **Human approval: given 26 December 2026** (the parent reported "phase-6 works").

## Commands
`npm run verify`: passed.

| Step | Result |
|---|---|
| Type check | passed |
| Unit and server tests | 183 passed, 0 failed (24 files) |
| Bank validation | bank is valid |
| Web build | passed |
| Browser tests | 6 passed, 0 failed (also 3 repeated runs of the set) |

## What was built
- Home screen, section practice, today's practice, results and eight lessons.
- A to E chooses an option; Enter checks and moves on.
- Today's practice carries on where it stopped if started again the same day.
- Lessons: 18 number and figure examples from the generators, passing the bank checkers; 6 verbal examples written by hand and answered blind by a separate validator. None are in the bank.

## Choices made where the plan did not say
- Practised: any answer in the last 5 days. Recent accuracy: the last 40 marked answers in a subtest.
- Ties go in exam order, so the first day is Figure Classification and Figure Matrices, 15 each.
- A skipped question counts as missed.
- Missed questions that do not belong to the two chosen subtests appear as short extra parts.
- Today's practice shows the answer after each question.

## Failures found and fixed
- Three hand-written verbal examples were near copies of bank questions. The builder refused them; they were replaced and validated again.
- After clicking Skip or Back, the next Enter pressed that button again. Fixed, with a test.
- Reloading with every question answered jumped to question 1. Fixed, with a test.
- Two mistakes in the tests themselves (a tie order, and key presses sent before the screen was ready) were corrected.

## Known gaps
- Not run on Windows.
- A section practice left part way cannot be reopened from the home screen.
- Lessons are not marked as read.
- The lesson wording has had no independent check.
- The 50 ms question-change target is measured in Phase 9.

## Human check
- [ ] The student completes one daily session.
- [ ] A parent reads the eight lessons.
