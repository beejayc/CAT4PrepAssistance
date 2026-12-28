# Product Requirements: CAT4 Level F Prep App

Version 2, 26 December 2026. How it gets built is in [PLAN.md](PLAN.md).

## 1. Summary
An offline web app that helps one 8th-grade student practise daily for **CAT4 Level F**.

- **Build time:** Claude subagents and code generators create a question bank, and every question is validated.
- **Run time:** the app uses only that fixed bank. It has no LLM, API keys or internet access.

## 2. User and setting
- One student at home (US 8th grade, UK Year 9). No accounts, profiles or sharing.
- Daily use. There is no fixed exam date; two months is the basis for sizing the bank.
- The primary machine is a Windows laptop. An Ubuntu desktop is the backup.

## 3. Exam structure
| Part | Battery | Subtest | Questions | Minutes | Task |
|---|---|---|---:|---:|---|
| 1 | Non-Verbal | Figure Classification (FC) | 24 | 10 | Find the rule three figures share; choose the figure that fits |
| 1 | Non-Verbal | Figure Matrices (FM) | 24 | 10 | Complete a 2x2 or 3x3 grid |
| 2 | Verbal | Verbal Classification (VC) | 24 | 8 | Choose the word that belongs with three others |
| 2 | Verbal | Verbal Analogies (VA) | 24 | 8 | A is to B as C is to ? |
| 2 | Quantitative | Number Analogies (NA) | 18 | 10 | Find the rule linking number pairs |
| 3 | Quantitative | Number Series (NS) | 18 | 8 | Continue the series |
| 3 | Spatial | Figure Analysis (FA) | 18 | 9 | Picture folded, punched paper once unfolded |
| 3 | Spatial | Figure Recognition (FR) | 18 | 9 | Find a target shape hidden in a line design |
| | | **Total** | **168** | **72** | |

Every question has five options, A to E. The counts and times come from third-party sites; see [exam-format.md](exam-format.md) for sources and unconfirmed points.

## 4. Question bank
### Size
| | Per subtest | Total |
|---|---:|---:|
| Practice | 250 | 2,000 |
| Five locked mocks | 120 (FC, FM, VC, VA) or 90 (NA, NS, FA, FR) | 840 |
| **Total** | **370 or 340** | **2,840** |

Thirty questions a day, six days a week for eight weeks uses about 1,440 practice questions. The rest covers worksheets and extra work on weak areas.

### Content
- All questions are original. The web is used only to learn formats and rule types.
- British spelling, avoiding words or references known only in the UK or only in the US.
- Difficulty follows a school sample paper the family holds (see [exam-format.md](exam-format.md)). "Easy" means the easiest question on that paper, not a single-step one.
- Within that level, about 30% easy, 45% medium and 25% hard. These are our estimates, not GL's.
- Wrong options sit close to the answer and include tempting half-right results.
- Mock questions never appear in practice or worksheets.
- The bank is fixed. Nothing is generated while the app runs.

### Proving answers are right
Each question must have five distinct options and exactly one defensible answer. Any question that fails a check is discarded, not repaired.
- **Number and spatial:** a separate solver works out the answer again.
- **Figure classification and matrices:** a checker tries every known rule and rejects the question if a different option also fits.
- **Verbal:** a separate validator subagent answers without seeing the key and flags any second defensible answer.
- **Human:** a parent approves 80 samples, 10 per subtest, before the full bank is generated.

## 5. Features
1. **Today's practice:** about 20 minutes and 30 questions, weighted towards weaker subtests, with some previously missed questions.
2. **Section practice:** choose a subtest, then untimed or timed.
   - Untimed: choose difficulty and length. Feedback comes after each question or at the end.
   - Timed: the exam's question count and minutes for that subtest, at the mocks' difficulty mix. The clock starts on Begin and behaves as in a timed mock; answers and explanations appear at the end. It uses practice questions, and counts towards progress like other practice.
3. **Lessons:** one per subtest, covering how it works, common rules, a strategy and three worked examples.
4. **Timed mock:** follows the real order, with untimed examples (their answers are not offered) and then a countdown for each subtest.
   - Expired subtests submit automatically. Closing or refreshing the browser does not stop the clock.
   - Students can go back, skip and change answers within the open subtest. It then locks.
   - Parts can be taken together or on different days.
   - No score or answer appears until all eight subtests are finished. The results page then shows scores only, including the home estimate (see Scores).
   - **Review test** then shows each question with the student's choice beside the correct answer and the explanation.
5. **Untimed mock:** the same structure without a clock. It uses the same five mocks, so taking one either way uses it up.
6. **Worksheets:** print any practice section, with answers and explanations on separate pages. Printed questions count as seen, and a code reprints the sheet.
7. **Progress:** one page, no password, showing trends, accuracy, pace and weak areas.
8. **Export and import:** moves progress between computers.
9. **Home page:** offers to continue a section practice left part way, and says when the clock is running on a timed mock or timed practice.

Explanations for visual questions show the unfolding steps (FA), highlight the hidden shape (FR) or state the rule in words (FC, FM).

Mocks are suggested in weeks 1, 3, 5, 7 and 8 but not enforced. Retakes are labelled and left out of trends.

### Scores
The app shows raw score, accuracy, pace and trend. Official CAT4 norms are not available to us, so the one other figure is on the results of a finished mock: an estimated standard score, range, stanine and percentile for each battery and overall, labelled "Home estimate, not a CAT4 result". The formula is our own assumption; see [the design](superpowers/specs/2026-12-27-mock-score-estimate-design.md). Untimed mocks and retakes are marked as probably high. Progress, trends, practice and worksheets stay raw.

## 6. Technical requirements
- Runs with `npm install`, `npm run build` and `npm start` on Windows and Ubuntu. Needs Node 22.13 or later and no compiled packages.
- React, Vite and TypeScript, with a small Node server that listens only on the same computer.
- SQLite through Node's built-in module. `bank.db` is read-only and in git. `progress.db` stays on the machine and out of git.
- Internet is needed only for installing and updating.
- Changing question takes under 50 ms.
- Figures are vector graphics that stay clear on screen and in black-and-white print.

## 7. Out of scope
Docker, user accounts, cloud sync, mobile apps, run-time question generation, predicted scores other than the home estimate on mock results, and copied or official GL questions.

## 8. Done when
- All 2,840 questions pass validation.
- A clean clone on the Windows laptop installs, builds and then runs with Wi-Fi off.
- Practice, a mock, a worksheet and an export all work there, with no outside network requests.
- Every phase in the plan has a test report and human approval.
