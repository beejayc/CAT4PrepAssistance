# Phase 4 test report: Full question bank

Run on 26 December 2026, Ubuntu, Node 22.22.1. **Human approval: given 26 December 2026.**

| Command | Result |
|---|---|
| `npm run typecheck` | Pass |
| `npm test` | 131 passed, 0 failed (18 files) |
| `npm run bank:validate` | Bank is valid |

## The bank
2,840 questions in `data/bank.db` (7.6 MB): 370 each for FC, FM, VC and VA; 340 each for NA, NS, FA and FR. Five locked mocks of 168 and 2,000 practice questions.

Checked for every question: structure, a second solver (numbers and figures) or a recorded blind verdict (verbal), and that figures draw. Checked per subtest: exact counts, difficulty mix, no repeats, and each answer letter between 15% and 25%.

## Verbal questions
| | Written | Accepted | Rejected | Used |
|---|---:|---:|---:|---:|
| VC | 474 | 437 | 37 | 370 |
| VA | 474 | 454 | 20 | 370 |

Ten writer subagents and six validator subagents, plus the Phase 3 batch. Science makes up 86 of the 370 classification questions (23%). One question was withdrawn because a validator described a flaw but did not mark it (`data/verbal/withdrawn.json`).

## Problem found during the phase
Mocks were first filled from the earliest batches, so they held only one or two kinds of question. Questions are now mixed with a fixed seed, with a test.

## Differences from the plan
- Verbal writers produced 90 questions per file, not 20.
- Level stays F; difficulty follows the school sample paper.

## Known limits
- **Verbal facts are not independently verified**, and you cannot check all 740.
- Writers and validators are the same AI model. The validators flagged few items (about 4%), so some ambiguous questions have probably got through.
- Some verbal questions marked medium or easy are simpler than the school paper.
- Figure questions come from a limited set of rules (15 classification, 13 matrix, 8 folding, 6 hidden shape), so patterns will become familiar with daily practice.
- Science is under a quarter overall, but a single mock may hold more.
- The 20 verbal samples you reviewed are in the bank.
- Not yet run on Windows.

## Human check
- [x] The rejection summary in `docs/samples/bank-review.html` looks reasonable.
- [x] Five random questions per subtest are correct and fair.
