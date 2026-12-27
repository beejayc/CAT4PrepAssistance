# Mock results: full raw score and estimated CAT4 score

Status: design approved by the parent.

## Intent
After all eight subtests of a mock, timed or untimed, show how the student did and a rough idea of the CAT4 score to expect. The student is 13 and the test is for entry to Grade 8.

## Shown on the results page (mocks only)
- Raw score out of 168 and percentage, with battery and subtest raw scores.
- For each battery and overall: estimated standard age score, stanine and percentile.
- The label "Home estimate, not a CAT4 result", with a likely range of 10 points either side.
- Untimed mocks: "No clock, so this is probably higher than on the day".
- Retakes: "Questions seen before, so this is probably higher than on the day".

## Estimate (our assumption, not GL's norms)
- score = 100 + 15 * (percentage correct - 50) / 18, rounded, kept within 59 to 141.
- Overall = mean of the four battery scores.
- Percentile from the normal curve (mean 100, SD 15). Stanine from the standard score bands.
- Age does not change the figure, as we have no age tables.

## Approaches
1. Raw score only: every number real, but no CAT4-style figure.
2. Estimate from an assumed average and spread: chosen by the parent.
3. Official conversion table: most accurate, but we do not have one.

## Also changes
The "no predicted score" rule in `docs/PRD.md`, `docs/PLAN.md` and `CLAUDE.md` is narrowed to allow this labelled estimate on mock results. Progress trends stay raw.

## Not included
No change to what is stored: the estimate is worked out from the raw scores when shown.
