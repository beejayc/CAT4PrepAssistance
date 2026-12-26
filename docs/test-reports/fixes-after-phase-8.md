# Fixes after Phase 8

26 December 2026, Ubuntu, Google Chrome. **Human approval: given 26 December 2026** (the parent replied "Push to main in git. All tests passed.").

The bugs were found by driving the app with `playwright-cli`. Each was given a test that failed before the fix (`tests/e2e/fixes.spec.ts`).

| # | Bug | Fix |
|---|---|---|
| 1 | Holding Enter skipped up to 15 questions | Repeated key presses are ignored |
| 2 | New screens opened scrolled down, hiding the break message | Each new screen starts at the top |
| 3 | "Practise" on a weak area opened Figure Classification | The link names the subtest |
| 4 | A screen left open over a day lost the answer | Time on one look at a question is capped at 10 minutes |
| 5 | A failed save replaced the question with an error | The question and choice stay; press again to retry |
| 6 | A second window was told "Time ran out" | It is told the subtest was finished elsewhere |
| 7 | Time running out while closed was not explained | The next screen says so |
| 8 | Home did not mention a running mock clock | It does, with a link back |
| 9 | Double-clicking made two sets | Further clicks are ignored |
| 10 | Section practice left part way could not be reopened | **Continue** button on Home |

## Results
`npm run verify` passed: type check, 204 unit and server tests, bank validation, build, 31 browser tests (also 3 repeated runs).

## Not changed
- The Next button for Figure Matrices sits just below a 1366×650 window.
- The paper outline in Figure Analysis drawings is slightly clipped.
- A mistyped worksheet address can show a technical message.
- Only the latest unfinished section practice is offered; an older one appears once that is finished.
- Not run on Windows.
