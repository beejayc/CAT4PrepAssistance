# CAT4 Level F: format notes

Checked 26 December 2026. Used for format only; no questions are copied from any source.

## Confirmed by GL Assessment (search extracts)
- US 8th grade maps to Level F. In the UK, Level F covers Years 9 and 10. Norms cover ages 12:06 to 15:11. [International level guide](https://support.gl-education.com/knowledge-base/assessments/cat4-support/before-the-test/choosing-a-test-type-and-level-international)
- Each subtest starts with example and practice questions. [Digital crib sheet](https://support.gl-assessment.co.uk/knowledge-base/assessments/cat4-support/on-the-day-of-the-test/crib-sheet-for-digital-test)
- GL does not recommend practising for CAT4 and endorses no practice materials.

## From third-party prep sites only
| Part | Code | Subtest | Questions | Minutes |
|---|---|---|---:|---:|
| 1 | FC | Figure Classification | 24 | 10 |
| 1 | FM | Figure Matrices | 24 | 10 |
| 2 | VC | Verbal Classification | 24 | 8 |
| 2 | VA | Verbal Analogies | 24 | 8 |
| 2 | NA | Number Analogies | 18 | 10 |
| 3 | NS | Number Series | 18 | 8 |
| 3 | FA | Figure Analysis | 18 | 9 |
| 3 | FR | Figure Recognition | 18 | 9 |
| | | **Total** | **168** | **72** |

Sources: [TestPrep-Online Level F](https://testprep-online.com/cat4-level-f) (first six subtests), [WikiJob Level F](https://wikijob.co.uk/aptitude-tests/school-assessment-tests/the-cat4-cognitive-abilities-test-level-f) (FA and FR). A different WikiJob guide mentions a raw score out of 130, which conflicts with 168.

## School sample paper (held locally, not in git)
The family's study guide and 64-question sample paper set the difficulty target. They have the same eight subtests, counts and timings as above. They say Figure Recognition targets keep their size and orientation, wrong answers are not penalised, and rough paper is allowed for the two number subtests only.

**Open question:** both documents are for **Level E**, while this project says Level F. GL's table gives Level E to students now in US 7th grade and Level F to those in 8th. A student applying to *enter* Grade 8 would normally sit Level E. Confirm the level with the school.

## Not confirmed
GL's support pages refused automated access (HTTP 403), so these are assumptions:
- Whether students can return to earlier questions within a subtest. The app allows it; `ALLOW_BACK_WITHIN_SUBTEST` in `shared/exam.ts` marks this.
- Whether Figure Recognition targets always keep the same size and rotation. The app assumes they do.
- Whether wrong answers are penalised. The app applies no penalty.
