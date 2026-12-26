# Phase 1 test report: Number questions (NA, NS)

Run on 26 December 2026, Ubuntu, Node 22.22.1. **Human approval: given 26 December 2026.**

| Command | Result |
|---|---|
| `npm run typecheck` | Pass |
| `npm test` | 62 passed, 0 failed (8 files) |
| `npm run samples` | 10 NA covering 9 of 13 rule types; 10 NS covering 9 of 11 |

## Change after first review
The first samples were too easy. Rules were rebuilt to match the school sample paper: no single-operation rules, close wrong options and trap answers. Five new tests failed first and now pass.

## Built
- Generators: 13 number-analogy rules and 11 number-series rules, reproducible from a seed.
- Solvers in `scripts/validate/`, which import nothing from the generators. One rule was added for cube series.
- 20 samples in `docs/samples/index.html` (answers hidden until opened).

## Check against the school paper
Run once from a temporary script; its questions are not stored in the project. The checker found exactly one answer for 15 of 16 number questions. It rejects one analogy because a second rule (multiply, then subtract a large number) also gives a listed option.

## Trial at full-bank size (not saved)
| | Accepted | Rejected | Why |
|---|---:|---:|---|
| NA | 340 | 10 | 8 had a simpler rule giving another answer, 2 had a second fitting option |
| NS | 340 | 59 | all repeats |

## Failures during the phase
- Three solver fixtures failed on first run: one had wrong arithmetic, and two were genuinely ambiguous.
- Some "multiply then adjust" series repeated one number; the generator now refuses these.
- The trap test and generator first counted only one kind of trap. Both now include addition and division traps; the one-third threshold is unchanged.

## Added beyond the plan
The checker also rejects a question whose simplest fitting rule gives a different answer from the key. This only makes it stricter.

## Known limits
- Two example pairs can never rule out every possible rule. The guarantee covers the bounded lists in the solvers.
- Some hard analogy rules appear rarely (square-plus-number, square-then-subtract).
- Traps cannot be made for every analogy; more than a third have one.
- Difficulty labels are estimates until a student has tried them.
- Saving to `data/questions/` and `data/rejected/` comes with the full bank in Phase 4.
- Not yet run on Windows.

## Human check
- [x] The level matches the school sample paper.
- [x] Each of the 10 NA samples has one sensible answer.
- [x] Each of the 10 NS samples has one sensible answer.
- [x] The explanations are clear enough for the student.
