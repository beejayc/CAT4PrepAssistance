# Phase 0 test report: Foundation

Run on 26 December 2026, Ubuntu, Node 22.22.1. **Human approval: given 26 December 2026.**

| Command | Result |
|---|---|
| `npm run typecheck` | Pass |
| `npm test` | 14 passed, 0 failed |
| `npm install` audit | 0 vulnerabilities |

## What the tests cover
- Exam totals (168 questions, 72 minutes), subtest order and bank size (2,840).
- The question check accepts a valid question and rejects 10 kinds of bad one, including 4 options, duplicate options and an out-of-range answer.

Both test files were run before the code existed and failed as expected.

## Known gaps
- Not yet run on Windows.
- The question check covers structure only. Proving answers right starts in Phase 1.
- Bank validation, build and end-to-end tests join `npm run verify` in later phases.
- The exam points listed as "Not confirmed" in `docs/exam-format.md` are still open.

## Human check
- [x] `docs/PRD.md` matches what you want.
- [x] `git status` lists only project files.
