# CAT4 Level F Prep

An offline practice app for one student preparing for CAT4 Level F.

**Status:** Phase 4 (full question bank: 2,840 questions). There is no app to run yet.

- [Requirements](docs/PRD.md)
- [Build plan](docs/PLAN.md)
- [Exam format and sources](docs/exam-format.md)

## Question bank
```
npm run bank:generate   # data/questions/*.jsonl from the generators and validated verbal drafts
npm run bank:build      # data/bank.db from those files
npm run bank:validate   # recheck every question
npm run bank:review     # docs/samples/bank-review.html, random questions to spot-check
```
Verbal questions come only from drafts with blind verdicts in `data/verbal/`. To remove a faulty one, add its draft id to `data/verbal/withdrawn.json` and regenerate.

## Developing
Needs Node 22.13 or later.

```
npm install
npm run verify
```

`verify` runs the type check, all tests and a recheck of every question in `data/bank.db`. Each phase ends with a report in `docs/test-reports/` and a human check before anything is committed.

This is an independent project, not affiliated with or endorsed by GL Assessment.
