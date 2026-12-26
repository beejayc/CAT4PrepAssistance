# CAT4 Level F Prep

An offline practice app for one student preparing for CAT4 Level F.

**Status:** Phase 7. Today's practice, section practice, lessons and mock exams work. Worksheets and the progress page come next.

- [Requirements](docs/PRD.md)
- [Build plan](docs/PLAN.md)
- [Exam format and sources](docs/exam-format.md)

## Running it (Windows)
1. Install [Node.js](https://nodejs.org) 22.13 or later, and [Git](https://git-scm.com).
2. In PowerShell:
   ```
   git clone https://github.com/beejayc/CAT4PrepAssistance.git
   cd CAT4PrepAssistance
   npm install
   npm run build
   npm start
   ```
3. The app opens at http://127.0.0.1:4444. Press Ctrl+C in PowerShell to stop it.

To update later: `git pull`, `npm install`, `npm run build`. Ubuntu uses the same commands.

Progress is saved in `data/progress.db` on this computer only. Internet is needed for installing and updating, not for using the app.

If PowerShell says that running scripts is disabled, use `npm.cmd` in place of `npm`, or use Command Prompt.

## Question bank
```
npm run bank:generate   # data/questions/*.jsonl from the generators and validated verbal drafts
npm run bank:build      # data/bank.db from those files
npm run bank:validate   # recheck every question
npm run bank:review     # docs/samples/bank-review.html, random questions to spot-check
npm run lessons:build   # shared/lesson-examples.json, the worked examples in the lessons
```
Regenerating after a withdrawal reshuffles the mocks and practice pools, so avoid it in the middle of a mock. Saved progress follows each question, not its number.

Verbal questions come only from drafts with blind verdicts in `data/verbal/`. To remove a faulty one, add its draft id to `data/verbal/withdrawn.json` and regenerate.

## Developing
Needs Node 22.13 or later.

```
npm install
npm run verify
```

`verify` runs the type check, all tests, a recheck of every question in `data/bank.db`, the web build and the browser tests. The browser tests use the installed Google Chrome (set `PW_CHANNEL=msedge` to use Edge). Running the app does not need them. Each phase ends with a report in `docs/test-reports/` and a human check before anything is committed.

This is an independent project, not affiliated with or endorsed by GL Assessment.
