# CAT4 Level F Prep

An offline practice app for one student preparing for CAT4 Level F.

**Status:** Phase 1 (number questions). There is no app to run yet; `npm run samples` rebuilds [the sample page](docs/samples/index.html).

- [Requirements](docs/PRD.md)
- [Build plan](docs/PLAN.md)
- [Exam format and sources](docs/exam-format.md)

## Developing
Needs Node 22.13 or later.

```
npm install
npm run verify
```

`verify` runs the type check and all tests. Each phase ends with a report in `docs/test-reports/` and a human check before anything is committed.

This is an independent project, not affiliated with or endorsed by GL Assessment.
