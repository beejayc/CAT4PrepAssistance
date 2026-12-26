# Phase 2 test report: Figure questions (FC, FM, FA, FR)

Run on 26 December 2026, Ubuntu, Node 22.22.1. **Human approval: given 26 December 2026.**

| Command | Result |
|---|---|
| `npm run typecheck` | Pass |
| `npm test` | 107 passed, 0 failed (13 files) |
| `npm run samples` | 10 samples per figure type, plus one of each rule they miss |

## Built
- One renderer for all figures, and a check that no two options look the same.
- Four generators, and four checkers that import nothing from them.
- `docs/samples/figures.html`.

## Trial at full-bank size (not saved)
| | Accepted | Main reason for rejection |
|---|---:|---|
| FC | 370 | the three figures shared something the key did not |
| FM | 370 | repeats |
| FA | 340 | repeats |
| FR | 340 | a second drawing also hid the target |

## Problems found by looking at the samples (all fixed)
The first version passed its tests with these faults. Each now has a test or a generator guard.
- Recognition targets were often too small to make out.
- Some matrix wrong options used shapes not in the grid.
- The turning matrix rule drew circles and squares, so the turn was invisible.
- Turning matrices often lacked the "right shape, wrong turn" option.
- Classification figures sometimes shared a shading by chance.
- Arrows were counted as odd-sided shapes.
- Equal-sized different shapes did not look equal.
- "Turned the same way" across unlike shapes was unfair; it now uses arrows only.

## Known limits
- Classification and matrix checkers cover only the features and rules they list. A child may see another pattern.
- Matrices have no "remove a part" rule as such; added lines is the part-based rule.
- The size rule is "left is larger"; there are no other size rules.
- Sometimes a wrong fold option can be dismissed by counting holes.
- The school paper has some styles not built: divided squares and dots on line ends.
- Difficulty labels are estimates until a student has tried them.
- Screen and black-and-white print checked here with Chrome only, not on Windows or paper.

## Human check
- [x] 10 samples of each type are fair, with one sensible answer.
- [x] The level matches the school sample paper.
- [x] The figures are clear when printed.
- [x] The hidden-shape style matches what you expect.
