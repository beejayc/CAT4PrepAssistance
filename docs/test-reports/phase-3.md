# Phase 3 test report: Verbal questions (VC, VA)

Run on 26 December 2026, Ubuntu, Node 22.22.1. **Human approval: given 26 December 2026.**

| Command | Result |
|---|---|
| `npm run typecheck` | Pass |
| `npm test` | 120 passed, 0 failed (15 files) |
| `npm run samples` | VC 20 accepted, 4 rejected; VA 24 accepted, 0 rejected |

## How answers were checked
1. A writer subagent drafted each batch with its key (`data/verbal/drafts/`).
2. A script shuffled questions and options and wrote a blind copy with no key, outside the project.
3. A separate validator subagent, told to read only the blind copy, answered and listed any other defensible option (`data/verbal/verdicts/`).
4. A script accepted only agreed, unambiguous questions. Rejects are in `data/rejected/verbal.jsonl`.

## First batch discarded
The first 40 drafts passed validation (38 accepted) but were far below the school paper, so they were removed and a harder batch was written.

## Known limits
- Writer and validator are the same AI model, so they can share a mistake. VA had no rejections at all.
- The validator was told not to look for keys; the files were not locked away from it.
- Facts were not checked against a dictionary or reference.
- Several harder classification items rely on science knowledge (rocks, glands, wrist bones).
- Analogies lean towards "specialist and what they make or study"; Phase 4 needs more variety.
- The American-spelling check is a short word list.
- Difficulty labels are estimates until a student has tried them.

## Human check
- [x] 10 VC samples: one sensible answer each, facts right.
- [x] 10 VA samples: one sensible answer each, facts right.
- [x] The vocabulary suits the student.
- [x] All 80 samples (numbers, figures, verbal) are approved for style and difficulty. Phase 4 does not start without this.
