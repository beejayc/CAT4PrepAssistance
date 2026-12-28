import { randomInt } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ALLOW_BACK_WITHIN_SUBTEST, EXAM, MOCK_COUNT, PRACTICE_PER_SUBTEST, SUBTEST_CODES, getSubtest, type SubtestCode } from '../shared/exam';
import { createRandom } from '../shared/random';
import type { Question } from '../shared/types';
import { planToday, type Marked } from './daily';
import type { Progress } from './db';
import { check } from './errors';
import { pickQuestions, type Picked } from './sampling';
import { EXPORT_VERSION, readImport } from './transfer';

interface Attempt {
  id: number;
  type: 'practice' | 'today' | 'mock';
  mock: number | null;
  timed: number;
  retake: number;
  feedback: 'each' | 'end';
  created_at: number;
  completed_at: number | null;
}
interface Section {
  id: number;
  attempt_id: number;
  position: number;
  subtest: SubtestCode;
  /** JSON list of question signatures, which stay the same if the bank is renumbered. */
  questions: string;
  repeats: string;
  started_at: number | null;
  deadline_at: number | null;
  submitted_at: number | null;
}
interface Response {
  section_id: number;
  signature: string;
  choice: number | null;
  correct: number | null;
  ms: number;
}

const CODE_LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const MAX_COUNT = { practice: PRACTICE_PER_SUBTEST, worksheet: 100 };

const isSubtest = (v: unknown): v is SubtestCode => (SUBTEST_CODES as readonly unknown[]).includes(v);
const isLevel = (v: unknown): v is 1 | 2 | 3 | 'mixed' => v === 1 || v === 2 || v === 3 || v === 'mixed';
const isCount = (v: unknown, max: number): v is number => Number.isInteger(v) && (v as number) >= 1 && (v as number) <= max;

const feedbackFor = (q: Question, choice: number | null) =>
  ({ correct: choice === q.answerIndex, answerIndex: q.answerIndex, explanation: q.explanation });

/** What the app may know about a question before it is marked. */
const view = (q: Question, repeat: boolean) => ({ id: q.id, subtest: q.subtest, stem: q.stem, options: q.options, repeat });

export function createService(bank: Question[], db: Progress, dataFolder: string, now: () => number) {
  const bySignature = new Map(bank.map((q) => [q.signature, q]));
  const newRandom = () => createRandom(randomInt(2 ** 31));

  const getAttempt = (id: number) => {
    const attempt = db.all<Attempt>('SELECT * FROM attempts WHERE id = ?', id)[0];
    check(attempt, 'No such attempt.', 404);
    return attempt;
  };
  const sectionsOf = (attemptId: number) =>
    db.all<Section>('SELECT * FROM attempt_sections WHERE attempt_id = ? ORDER BY position', attemptId);
  const getSection = (attemptId: number, position: number) => {
    const section = sectionsOf(attemptId).find((s) => s.position === position);
    check(section, 'No such section.', 404);
    return section;
  };
  const responsesOf = (sectionId: number) => db.all<Response>('SELECT * FROM responses WHERE section_id = ?', sectionId);
  /** The section's questions with their repeat labels, skipping any no longer in the bank. */
  const questionsOf = (section: Section): Picked[] => {
    const repeats = JSON.parse(section.repeats) as boolean[];
    return (JSON.parse(section.questions) as string[]).flatMap((signature, i) => {
      const question = bySignature.get(signature);
      return question ? [{ question, repeat: repeats[i] ?? false }] : [];
    });
  };

  const markSeen = (questions: Question[]) => {
    for (const q of questions) {
      db.run(
        `INSERT INTO seen VALUES (?, ?, 1)
         ON CONFLICT (signature) DO UPDATE SET last_seen_at = excluded.last_seen_at, times = times + 1`,
        q.signature,
        now(),
      );
    }
  };
  const lastSeen = () =>
    new Map(db.all<{ signature: string; last_seen_at: number }>('SELECT * FROM seen').map((r) => [r.signature, r.last_seen_at]));

  /** Closes a section, and marks the whole attempt once its last section closes. */
  function close(section: Section, at: number) {
    db.run('UPDATE attempt_sections SET submitted_at = ? WHERE id = ?', at, section.id);
    const sections = sectionsOf(section.attempt_id);
    if (sections.some((s) => s.submitted_at === null)) return;
    db.run('UPDATE attempts SET completed_at = ? WHERE id = ?', at, section.attempt_id);
    // Mock answers stay unmarked until now, so that nothing can give the key away.
    for (const s of sections) {
      for (const r of responsesOf(s.id)) {
        const q = bySignature.get(r.signature);
        const correct = q && r.choice === q.answerIndex ? 1 : 0;
        db.run('UPDATE responses SET correct = ? WHERE section_id = ? AND signature = ?', correct, s.id, r.signature);
      }
    }
  }

  /** Submits every section whose time has run out, including while the server was off. */
  function expire() {
    const due = db.all<Section>('SELECT * FROM attempt_sections WHERE submitted_at IS NULL AND deadline_at <= ?', now());
    if (due.length) db.transaction(() => due.forEach((s) => close(s, s.deadline_at!)));
  }

  function sectionView(section: Section, feedback: Attempt['feedback']) {
    const status = section.submitted_at !== null ? 'submitted' : section.started_at !== null ? 'open' : 'waiting';
    const open = status === 'open';
    const picked = open ? questionsOf(section) : null;
    const answers: Record<string, number> = {};
    // What has already been shown, so that a resumed session can show it again.
    const shown: Record<string, ReturnType<typeof feedbackFor>> = {};
    if (open) {
      for (const r of responsesOf(section.id)) {
        const q = bySignature.get(r.signature);
        if (!q || r.choice === null) continue;
        answers[q.id] = r.choice;
        if (feedback === 'each') shown[q.id] = feedbackFor(q, r.choice);
      }
    }
    return {
      position: section.position,
      subtest: section.subtest,
      status,
      questions: picked?.map(({ question, repeat }) => view(question, repeat)) ?? null,
      answers,
      feedback: shown,
      startedAt: section.started_at,
      /** True if the clock closed it, not the student. */
      timedOut: section.submitted_at !== null && section.deadline_at !== null && section.submitted_at >= section.deadline_at,
      deadlineAt: section.deadline_at,
      remainingMs: open && section.deadline_at !== null ? Math.max(0, section.deadline_at - now()) : null,
    };
  }

  const attemptView = (attempt: Attempt) => ({
    id: attempt.id,
    type: attempt.type,
    mock: attempt.mock,
    timed: attempt.timed === 1,
    retake: attempt.retake === 1,
    feedback: attempt.feedback,
    completed: attempt.completed_at !== null,
    sections: sectionsOf(attempt.id).map((s) => sectionView(s, attempt.feedback)),
  });

  const insertAttempt = (type: Attempt['type'], mock: number | null, timed: boolean, retake: boolean, feedback: Attempt['feedback']) =>
    Number(
      db.run(
        'INSERT INTO attempts (type, mock, timed, retake, feedback, created_at) VALUES (?, ?, ?, ?, ?, ?)',
        type, mock, Number(timed), Number(retake), feedback, now(),
      ).lastInsertRowid,
    );
  const insertSection = (attemptId: number, position: number, subtest: SubtestCode, picked: Picked[]) =>
    db.run(
      'INSERT INTO attempt_sections (attempt_id, position, subtest, questions, repeats) VALUES (?, ?, ?, ?, ?)',
      attemptId, position, subtest,
      JSON.stringify(picked.map((p) => p.question.signature)),
      JSON.stringify(picked.map((p) => p.repeat)),
    );

  function open(section: Section) {
    const { minutes } = getSubtest(section.subtest);
    const timed = getAttempt(section.attempt_id).timed === 1;
    db.run(
      'UPDATE attempt_sections SET started_at = ?, deadline_at = ? WHERE id = ?',
      now(), timed ? now() + minutes * 60_000 : null, section.id,
    );
    markSeen(questionsOf(section).map((p) => p.question));
  }

  function practicePick(input: Record<string, unknown>, max: number) {
    const { subtest, difficulty, count } = input;
    check(isSubtest(subtest), 'Choose a subtest.');
    check(isLevel(difficulty), 'Difficulty must be 1, 2, 3 or mixed.');
    check(isCount(count, max), `Choose between 1 and ${max} questions.`);
    const pool = bank.filter((q) => q.subtest === subtest && q.pool === 'practice');
    return { subtest, difficulty, picked: pickQuestions(pool, lastSeen(), count, difficulty, newRandom()) };
  }

  const worksheetView = (code: string) => {
    const sheet = db.all<{ subtest: string; questions: string; created_at: number }>('SELECT * FROM worksheets WHERE code = ?', code)[0];
    check(sheet, 'No worksheet has that code.', 404);
    const questions = (JSON.parse(sheet.questions) as string[]).flatMap((signature) => {
      const q = bySignature.get(signature);
      if (!q) return [];
      const { id, subtest, difficulty, stem, options, answerIndex, explanation, pool } = q;
      return [{ id, subtest, difficulty, stem, options, answerIndex, explanation, pool }];
    });
    return { code, subtest: sheet.subtest, createdAt: sheet.created_at, questions };
  };

  expire();

  return {
    expire,

    startPractice(input: Record<string, unknown>) {
      const { timed = false } = input;
      check(typeof timed === 'boolean', 'Say whether the practice is timed.');
      // Timed practice is one subtest as in the exam, so the request cannot choose the rest.
      const request =
        timed && isSubtest(input.subtest)
          ? { ...input, difficulty: 'mixed', count: getSubtest(input.subtest).questions, feedback: 'end' }
          : input;
      const { feedback } = request;
      check(feedback === 'each' || feedback === 'end', 'Feedback must be each or end.');
      return db.transaction(() => {
        const { subtest, picked } = practicePick(request, MAX_COUNT.practice);
        const id = insertAttempt('practice', null, timed, false, feedback);
        insertSection(id, 0, subtest, picked);
        // A timed set waits for Begin, which is what starts its clock.
        if (!timed) open(getSection(id, 0));
        return attemptView(getAttempt(id));
      });
    },

    /** Carries on with today's unfinished session, or starts a new one. */
    startToday() {
      const day = (at: number) => new Date(at).toDateString();
      return db.transaction(() => {
        const unfinished = db
          .all<Attempt>("SELECT * FROM attempts WHERE type = 'today' AND completed_at IS NULL ORDER BY id DESC")
          .find((a) => day(a.created_at) === day(now()));
        if (unfinished) return attemptView(unfinished);
        const history = db.all<Marked>(
          `SELECT r.signature, r.correct, r.answered_at AS at FROM responses r
           JOIN attempt_sections s ON s.id = r.section_id JOIN attempts a ON a.id = s.attempt_id
           WHERE a.retake = 0`,
        );
        const plan = planToday({ pool: bank, history, lastSeen: lastSeen(), now: now(), random: newRandom() });
        const id = insertAttempt('today', null, false, false, 'each');
        plan.forEach(({ subtest, picked }, position) => insertSection(id, position, subtest, picked));
        open(getSection(id, 0));
        return attemptView(getAttempt(id));
      });
    },

    startMock(input: Record<string, unknown>) {
      const { mock, timed } = input;
      check(isCount(mock, MOCK_COUNT), `Choose a mock from 1 to ${MOCK_COUNT}.`);
      check(typeof timed === 'boolean', 'Say whether the mock is timed.');
      return db.transaction(() => {
        const earlier = db.all<Attempt>("SELECT * FROM attempts WHERE type = 'mock' AND mock = ?", mock);
        const unfinished = earlier.find((a) => a.completed_at === null);
        if (unfinished) {
          // Timed or untimed can still be chosen until a subtest has been begun.
          if (sectionsOf(unfinished.id).every((s) => s.started_at === null)) {
            db.run('UPDATE attempts SET timed = ? WHERE id = ?', Number(timed), unfinished.id);
          }
          return attemptView(getAttempt(unfinished.id));
        }
        const id = insertAttempt('mock', mock, timed, earlier.length > 0, 'end');
        EXAM.forEach(({ code }, position) => {
          const questions = bank.filter((q) => q.subtest === code && q.pool === `mock${mock}`);
          insertSection(id, position, code, questions.map((question) => ({ question, repeat: earlier.length > 0 })));
        });
        return attemptView(getAttempt(id));
      });
    },

    attempt: (id: number) => attemptView(getAttempt(id)),

    startSection(id: number, position: number) {
      return db.transaction(() => {
        const section = getSection(id, position);
        check(section.submitted_at === null, 'This section is finished.', 409);
        if (section.started_at === null) {
          const earlier = sectionsOf(id).filter((s) => s.position < position);
          check(earlier.every((s) => s.submitted_at !== null), 'Finish the earlier sections first.', 409);
          open(section);
        }
        return sectionView(getSection(id, position), getAttempt(id).feedback);
      });
    },

    saveAnswer(id: number, position: number, questionId: string, input: Record<string, unknown>) {
      const { choice, ms } = input;
      check(choice === null || (Number.isInteger(choice) && (choice as number) >= 0 && (choice as number) <= 4), 'Choose A to E.');
      check(Number.isInteger(ms) && (ms as number) >= 0 && (ms as number) <= 86_400_000, 'The time taken is wrong.');
      const attempt = getAttempt(id);
      const section = getSection(id, position);
      check(section.started_at !== null, 'This section has not started.', 409);
      check(section.submitted_at === null, 'This section is finished.', 409);
      const question = questionsOf(section).find((p) => p.question.id === questionId)?.question;
      check(question, 'That question is not in this section.', 404);

      const previous = responsesOf(section.id).find((r) => r.signature === question.signature);
      const answered = previous !== undefined && previous.choice !== null;
      // Once feedback has been shown, or if going back is not allowed, an answer is final.
      check(!answered || (attempt.feedback === 'end' && ALLOW_BACK_WITHIN_SUBTEST), 'This question is already answered.', 409);

      const correct = attempt.type !== 'mock' ? Number(choice === question.answerIndex) : null;
      db.run(
        `INSERT INTO responses VALUES (?, ?, ?, ?, ?, ?)
         ON CONFLICT (section_id, signature) DO UPDATE SET
           choice = excluded.choice, correct = excluded.correct, ms = responses.ms + excluded.ms, answered_at = excluded.answered_at`,
        section.id, question.signature, choice as number | null, correct, ms as number, now(),
      );
      if (attempt.feedback === 'each' && choice !== null) {
        return { saved: true, ...feedbackFor(question, choice as number) };
      }
      return { saved: true };
    },

    submitSection(id: number, position: number) {
      return db.transaction(() => {
        const section = getSection(id, position);
        check(section.started_at !== null, 'This section has not started.', 409);
        if (section.submitted_at === null) close(section, now());
        return attemptView(getAttempt(id));
      });
    },

    results(id: number) {
      const attempt = getAttempt(id);
      check(attempt.completed_at !== null, 'Results appear when everything is finished.', 409);
      const sections = sectionsOf(id).map((section) => {
        const responses = new Map(responsesOf(section.id).map((r) => [r.signature, r]));
        const questions = questionsOf(section).map(({ question, repeat }) => {
          const response = responses.get(question.signature);
          return {
            ...view(question, repeat),
            choice: response?.choice ?? null,
            correct: response?.correct === 1,
            ms: response?.ms ?? 0,
            answerIndex: question.answerIndex,
            explanation: question.explanation,
          };
        });
        return { subtest: section.subtest, total: questions.length, correct: questions.filter((q) => q.correct).length, questions };
      });
      return { id, type: attempt.type, mock: attempt.mock, timed: attempt.timed === 1, retake: attempt.retake === 1, sections };
    },

    progress() {
      const attempts = db.all<Attempt>('SELECT * FROM attempts ORDER BY id');
      const totals = new Map(SUBTEST_CODES.map((code) => [code, { questions: 0, correct: 0, answered: 0, ms: 0 }]));
      /** Every section that counts, for the trend and the figures on the progress page. */
      const counted: { subtest: SubtestCode; at: number; questions: number; correct: number; answered: number; ms: number }[] = [];
      const summaries = attempts.map((attempt) => {
        let total = 0;
        let correct = 0;
        // Unfinished mocks and retakes do not count towards accuracy or pace.
        const counts = attempt.retake === 0 && (attempt.type !== 'mock' || attempt.completed_at !== null);
        for (const section of sectionsOf(attempt.id)) {
          if (section.submitted_at === null) continue;
          const responses = responsesOf(section.id);
          const size = questionsOf(section).length;
          const right = responses.filter((r) => r.correct === 1).length;
          total += size;
          correct += right;
          if (!counts) continue;
          const sum = totals.get(section.subtest)!;
          sum.questions += size;
          sum.correct += right;
          const answered = responses.filter((x) => x.choice !== null);
          const ms = answered.reduce((n, r) => n + r.ms, 0);
          sum.answered += answered.length;
          sum.ms += ms;
          counted.push({ subtest: section.subtest, at: section.submitted_at, questions: size, correct: right, answered: answered.length, ms });
        }
        const finished = attempt.completed_at !== null;
        return {
          id: attempt.id,
          type: attempt.type,
          mock: attempt.mock,
          timed: attempt.timed === 1,
          retake: attempt.retake === 1,
          createdAt: attempt.created_at,
          completedAt: attempt.completed_at,
          total: finished ? total : null,
          correct: finished ? correct : null,
        };
      });
      /** Section practice left part way, and a mock or practice whose clock is going, for the home page. */
      const running = attempts
        .filter((a) => a.timed === 1)
        .flatMap((a) => sectionsOf(a.id).filter((s) => s.submitted_at === null && s.deadline_at !== null).map((s) => ({ a, s })))[0];
      // One with its clock going is shown as running, not as something to continue.
      const left = attempts.findLast((a) => a.type === 'practice' && a.completed_at === null && a.id !== running?.a.id);
      const leftSection = left && sectionsOf(left.id)[0];
      return {
        bankSize: bank.length,
        continue: leftSection
          ? {
              attemptId: left.id,
              subtest: leftSection.subtest,
              answered: responsesOf(leftSection.id).length,
              total: questionsOf(leftSection).length,
            }
          : null,
        running: running ? { attemptId: running.a.id, mock: running.a.mock, subtest: running.s.subtest } : null,
        subtests: [...totals].map(([subtest, t]) => ({
          subtest,
          questions: t.questions,
          correct: t.correct,
          averageMs: t.answered ? Math.round(t.ms / t.answered) : null,
        })),
        attempts: summaries,
        sections: counted,
        usedMocks: [
          ...new Set(attempts.filter((a) => a.type === 'mock' && sectionsOf(a.id).some((s) => s.started_at !== null)).map((a) => a.mock!)),
        ].sort(),
      };
    },

    createWorksheet(input: Record<string, unknown>) {
      return db.transaction(() => {
        const { subtest, difficulty, picked } = practicePick(input, MAX_COUNT.worksheet);
        const code = Array.from({ length: 6 }, () => CODE_LETTERS[randomInt(CODE_LETTERS.length)]).join('');
        db.run(
          'INSERT INTO worksheets VALUES (?, ?, ?, ?, ?)',
          code, subtest, String(difficulty), JSON.stringify(picked.map((p) => p.question.signature)), now(),
        );
        markSeen(picked.map((p) => p.question));
        return worksheetView(code);
      });
    },
    worksheet: worksheetView,

    exportProgress: () => ({ version: EXPORT_VERSION, ...db.dump() }),

    importProgress(payload: unknown) {
      const tables = readImport(payload);
      const folder = join(dataFolder, 'backups');
      mkdirSync(folder, { recursive: true });
      const stamp = new Date(now()).toISOString().replace(/[:.]/g, '-');
      const backup = join(folder, `progress-${stamp}.json`);
      writeFileSync(backup, JSON.stringify({ version: EXPORT_VERSION, ...db.dump() }), { flag: 'wx' });
      db.replace(tables);
      expire();
      return { imported: true, backup };
    },
  };
}
