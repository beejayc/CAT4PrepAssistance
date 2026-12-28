# CAT4 Level E Prep

An offline practice app for one student preparing for CAT4 Level E (Year 8 / US Grade 7, ages 11.5–13.5).

**Status:** all the planned screens work (build plan Phases 0 to 8, plus fixes). The release checks (Phase 9) are still to do, including a full offline run on Windows.

- [Requirements](docs/PRD.md)
- [Build plan](docs/PLAN.md)
- [Exam format and sources](docs/exam-format.md)
- [Test reports](docs/test-reports)

## What it does
| Screen | What the student can do |
|---|---|
| **Today's practice** | 30 questions, weighted towards weaker or neglected subtests, with some missed earlier |
| **Section practice** | Untimed: choose subtest, difficulty and length; answers after each question or at the end. Timed: one subtest with the exam's question count and minutes, answers at the end |
| **Lessons** | How each subtest works, common rules, a strategy and three worked examples |
| **Mock exams** | Ten full exams, timed or untimed, in three Parts that can be sat on different days; **Review test** afterwards |
| **Worksheets** | Print questions with answers on separate pages; reprint a sheet by its code |
| **Progress** | Accuracy by week, pace, weak areas and mock history; save or load a progress file |

The home page also offers to continue an unfinished section practice, and says when the clock is running on a timed mock or timed practice.

In a question, press **A** to **E** to choose and **Enter** to go on. Scores are raw marks. A finished mock also shows a home estimate of the CAT4 score, worked out from our own assumption of an average, not from GL's tables.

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

### Moving progress to another computer
On the old one, open **Progress** and choose **Save progress file**. On the new one, open **Progress**, load that file and confirm. It replaces what is there, after saving a backup in `data/backups/`.

### If something goes wrong
- PowerShell says that running scripts is disabled: use `npm.cmd` in place of `npm`, or use Command Prompt.
- "Is the app already running?": it may be open in another window. To use a different port in PowerShell, run `$env:PORT=4500; npm start`.
- Printed pages have a web address or date at the edges: turn off headers and footers in the print window.

## Question bank
The bank holds 4,080 questions across 10 locked mocks and 300 practice questions per subtest (540 each for FC, FM, VC and VA; 480 each for NA, NS, FA and FR).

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

`verify` runs the type check, all tests, a recheck of every question in `data/bank.db`, the web build and the browser tests. The browser tests use the installed Google Chrome (set `PW_CHANNEL=msedge` to use Edge). Running the app does not need them. Each phase ends with a report in `docs/test-reports/` and a human check before anything is committed. Rules for changing the code are in [CLAUDE.md](CLAUDE.md).

| Folder | Holds |
|---|---|
| `web/` | The screens (React) |
| `server/` | The local server, timers and saved progress |
| `shared/` | Exam structure, types, figure drawing and lessons |
| `scripts/` | Question generators, separate checkers and bank building |
| `data/` | The question bank and its sources; your progress (not in git) |
| `tests/` | Unit, server and browser tests |

This is an independent project, not affiliated with or endorsed by GL Assessment.
