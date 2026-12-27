# Test report: mock score estimate

27 December 2026. Approved by the parent.

## What changed
A finished mock, timed or untimed, now shows a table headed "Home estimate, not a CAT4 result": raw score, percentage, estimated score, likely range, stanine and percentile for each battery and overall. Untimed mocks and retakes carry a warning. Practice results are unchanged. Stored progress is unchanged.

## Results
`npm run verify` passed: type check, 211 unit tests, bank validation, build and 33 browser tests.

New tests, each seen failing first except the practice one, which guards behaviour that must not change:
- `tests/unit/estimate.test.ts`: battery and overall scores, stanine, percentile, the 59 and 141 limits, a battery with no questions or only some of them (the second was found in review; such a battery now shows no estimate).
- `tests/e2e/mock.spec.ts`: the table after a full mock, both warnings on an untimed retake, no estimate after practice.

The results page was also checked by eye, using a spare server and data folder.

## What to check
1. Finish a mock and read the results page. Is the wording clear for your student?
2. The figures rest on our assumption (50% correct is average, 18 points is one step). They are not GL's.
3. Choosing A for every question scored 45 of 168 and showed an estimate of 81, so treat low figures with particular care.
4. Confirm with the school whether the test is Level E or Level F.
