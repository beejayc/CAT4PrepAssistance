import { existsSync, readdirSync } from 'node:fs';
import { request } from 'node:http';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { MOCK_COUNT, PRACTICE_PER_SUBTEST, getSubtest, targetMix } from '../../shared/exam';
import { byId, startServer, type TestServer } from './server-helpers';

let s: TestServer;
beforeEach(async () => {
  s = await startServer();
});
afterEach(async () => {
  await s.stop();
  s.remove();
});

const practice = (more: object = {}) =>
  s.call('POST', '/api/practice', { subtest: 'NS', difficulty: 'mixed', count: 10, feedback: 'end', ...more });
const section = (attempt: number, position: number, rest = '') => `/api/attempts/${attempt}/sections/${position}${rest}`;
const answer = (attempt: number, position: number, question: string, choice: number | null, ms = 1000) =>
  s.call('PUT', section(attempt, position, `/answers/${question}`), { choice, ms });
const LEAKS = /answerIndex|explanation|"correct"|ruleTags|signature|"seed"|"pool"/;

/** Sits every section of a mock, answering all questions correctly. */
async function sitMock(mock = 1, timed = true) {
  const { body: attempt } = await s.call('POST', '/api/mocks', { mock, timed });
  for (let position = 0; position < 8; position++) {
    const { body } = await s.call('POST', section(attempt.id, position, '/start'));
    for (const q of body.questions) await answer(attempt.id, position, q.id, byId.get(q.id)!.answerIndex);
    await s.call('POST', section(attempt.id, position, '/submit'));
  }
  return attempt.id as number;
}

describe('practice', () => {
  it('serves practice questions, easy first, without any key', async () => {
    const { status, body, text } = await practice();
    expect(status).toBe(200);
    expect(text).not.toMatch(LEAKS);
    const questions = body.sections[0].questions;
    expect(questions).toHaveLength(10);
    for (const q of questions) expect(byId.get(q.id)!.pool).toBe('practice');
    const levels = questions.map((q: { id: string }) => byId.get(q.id)!.difficulty);
    expect(levels).toEqual([...levels].sort());
    expect(body.sections[0].deadlineAt).toBeNull();
  });

  it('can stick to one difficulty', async () => {
    const { body } = await practice({ difficulty: 3, count: 5 });
    for (const q of body.sections[0].questions) expect(byId.get(q.id)!.difficulty).toBe(3);
  });

  it('gives feedback after each answer when asked, then locks that answer', async () => {
    const { body } = await practice({ feedback: 'each' });
    const q = byId.get(body.sections[0].questions[0].id)!;
    const first = await answer(body.id, 0, q.id, q.answerIndex);
    expect(first.body).toMatchObject({ correct: true, answerIndex: q.answerIndex });
    expect(first.body.explanation.length).toBeGreaterThan(0);
    expect((await answer(body.id, 0, q.id, 0)).status).toBe(409);
  });

  it('keeps the key back until the end otherwise', async () => {
    const { body } = await practice();
    const q = byId.get(body.sections[0].questions[0].id)!;
    expect((await answer(body.id, 0, q.id, q.answerIndex)).text).not.toMatch(LEAKS);
    expect((await s.call('GET', `/api/attempts/${body.id}/results`)).status).toBe(409);
    await s.call('POST', section(body.id, 0, '/submit'));
    const results = (await s.call('GET', `/api/attempts/${body.id}/results`)).body;
    expect(results.sections[0]).toMatchObject({ total: 10, correct: 1 });
    expect(results.sections[0].questions[0]).toMatchObject({ choice: q.answerIndex, correct: true });
  });

  it('does not repeat a question until the pool runs out, then reuses the oldest and says so', async () => {
    const seen = new Set<string>();
    const first: string[] = [];
    for (let i = 0; i < 6; i++) {
      s.clock.now += 1000;
      const { body } = await practice({ count: 50 });
      for (const q of body.sections[0].questions) {
        expect(q.repeat).toBe(false);
        seen.add(q.id);
        if (i === 0) first.push(q.id);
      }
    }
    expect(seen.size).toBe(PRACTICE_PER_SUBTEST);
    s.clock.now += 1000;
    const { body } = await practice({ count: 10 });
    for (const q of body.sections[0].questions) {
      expect(q.repeat).toBe(true);
      expect(first).toContain(q.id);
    }
  });

  it.each([
    { subtest: 'XX' },
    { count: 0 },
    { count: PRACTICE_PER_SUBTEST + 1 },
    { count: 2.5 },
    { difficulty: 4 },
    { feedback: 'never' },
  ])('refuses %o', async (bad) => {
    expect((await practice(bad)).status).toBe(400);
  });

  it('refuses bad answers', async () => {
    const { body } = await practice();
    const id = body.sections[0].questions[0].id;
    expect((await answer(body.id, 0, id, 5)).status).toBe(400);
    expect((await answer(body.id, 0, id, 1, -1)).status).toBe(400);
    expect((await answer(body.id, 0, 'NS-9999', 1)).status).toBe(404);
    expect((await answer(999, 0, id, 1)).status).toBe(404);
  });
});

describe('mock exams', () => {
  it('has eight sections in exam order and hands out questions only when one starts', async () => {
    const { body, text } = await s.call('POST', '/api/mocks', { mock: 1, timed: true });
    expect(body.sections.map((x: { subtest: string }) => x.subtest)).toEqual(['FC', 'FM', 'VC', 'VA', 'NA', 'NS', 'FA', 'FR']);
    expect(body.sections.every((x: { questions: unknown }) => x.questions === null)).toBe(true);
    expect(text).not.toMatch(LEAKS);
    const started = await s.call('POST', section(body.id, 0, '/start'));
    expect(started.body.questions).toHaveLength(24);
    expect(started.body.remainingMs).toBe(getSubtest('FC').minutes * 60_000);
    expect(started.text).not.toMatch(LEAKS);
    for (const q of started.body.questions) expect(byId.get(q.id)!.pool).toBe('mock1');
  });

  it('runs sections in order, one at a time', async () => {
    const { body } = await s.call('POST', '/api/mocks', { mock: 1, timed: true });
    expect((await s.call('POST', section(body.id, 1, '/start'))).status).toBe(409);
    await s.call('POST', section(body.id, 0, '/start'));
    expect((await s.call('POST', section(body.id, 1, '/start'))).status).toBe(409);
  });

  it('lets answers change within the open section, then locks it', async () => {
    const { body } = await s.call('POST', '/api/mocks', { mock: 1, timed: true });
    const id = (await s.call('POST', section(body.id, 0, '/start'))).body.questions[0].id;
    expect((await answer(body.id, 0, id, 0)).status).toBe(200);
    expect((await answer(body.id, 0, id, null)).status).toBe(200);
    expect((await answer(body.id, 0, id, 1)).status).toBe(200);
    await s.call('POST', section(body.id, 0, '/submit'));
    expect((await answer(body.id, 0, id, 2)).status).toBe(409);
  });

  it('owns the clock: a refresh gains nothing and late answers are refused', async () => {
    const { body } = await s.call('POST', '/api/mocks', { mock: 1, timed: true });
    const id = (await s.call('POST', section(body.id, 0, '/start'))).body.questions[0].id;
    s.clock.now += 4 * 60_000;
    expect((await s.call('POST', section(body.id, 0, '/start'))).body.remainingMs).toBe(6 * 60_000);
    s.clock.now += 6 * 60_000;
    expect((await answer(body.id, 0, id, 1)).status).toBe(409);
    const state = (await s.call('GET', `/api/attempts/${body.id}`)).body;
    expect(state.sections[0].status).toBe('submitted');
    expect(state.sections[1].status).toBe('waiting');
  });

  it('has no clock when untimed', async () => {
    const { body } = await s.call('POST', '/api/mocks', { mock: 1, timed: false });
    const id = (await s.call('POST', section(body.id, 0, '/start'))).body.questions[0].id;
    s.clock.now += 86_400_000;
    expect((await answer(body.id, 0, id, 1)).status).toBe(200);
  });

  it('survives a restart in the middle of a section', async () => {
    const { body } = await s.call('POST', '/api/mocks', { mock: 2, timed: true });
    const id = (await s.call('POST', section(body.id, 0, '/start'))).body.questions[3].id;
    await answer(body.id, 0, id, 2);
    await s.stop();
    const now = s.clock.now + 60_000;
    s = await startServer(s.folder);
    s.clock.now = now;
    const resumed = (await s.call('POST', section(body.id, 0, '/start'))).body;
    expect(resumed.remainingMs).toBe(9 * 60_000);
    expect(resumed.answers).toEqual({ [id]: 2 });
    await s.stop();
    s = await startServer(s.folder);
    s.clock.now = now + 20 * 60_000;
    expect((await s.call('GET', `/api/attempts/${body.id}`)).body.sections[0].status).toBe('submitted');
  });

  it('reveals nothing until the whole mock is finished', async () => {
    const { body } = await s.call('POST', '/api/mocks', { mock: 1, timed: true });
    const id = (await s.call('POST', section(body.id, 0, '/start'))).body.questions[0].id;
    const seen = [
      await answer(body.id, 0, id, byId.get(id)!.answerIndex),
      await s.call('POST', section(body.id, 0, '/submit')),
      await s.call('GET', `/api/attempts/${body.id}`),
      await s.call('GET', '/api/progress'),
    ];
    for (const response of seen) expect(response.text).not.toMatch(/answerIndex|explanation|"correct":(true|[1-9])/);
    expect((await s.call('GET', `/api/attempts/${body.id}/results`)).status).toBe(409);
    const exported = (await s.call('GET', '/api/export')).body;
    expect(exported.responses[0].correct).toBeNull();
  });

  it('resumes an unfinished mock and labels a second sitting as a retake', async () => {
    const first = (await s.call('POST', '/api/mocks', { mock: 1, timed: true })).body;
    expect((await s.call('POST', '/api/mocks', { mock: 1, timed: true })).body.id).toBe(first.id);
    await sitMock(1);
    const results = (await s.call('GET', `/api/attempts/${first.id}/results`)).body;
    expect(results.sections.map((x: { correct: number }) => x.correct).reduce((a: number, b: number) => a + b)).toBe(168);
    expect(results.retake).toBe(false);
    const again = (await s.call('POST', '/api/mocks', { mock: 1, timed: false })).body;
    expect(again.id).not.toBe(first.id);
    expect(again.retake).toBe(true);
  }, 30_000);

  it('refuses a mock that does not exist', async () => {
    expect((await s.call('POST', '/api/mocks', { mock: MOCK_COUNT + 1, timed: true })).status).toBe(400);
  });
});

describe('progress', () => {
  it('reports accuracy and pace by subtest, leaving retakes out', async () => {
    await sitMock(1);
    await sitMock(1);
    const progress = (await s.call('GET', '/api/progress')).body;
    expect(progress.subtests.find((x: { subtest: string }) => x.subtest === 'FC')).toMatchObject({ questions: 24, correct: 24, averageMs: 1000 });
    expect(progress.attempts.filter((a: { retake: boolean }) => a.retake)).toHaveLength(1);
    expect(progress.usedMocks).toEqual([1]);
  }, 60_000);
});

describe('worksheets', () => {
  it('gives an answered sheet from the practice pool that can be reprinted by code', async () => {
    const { body } = await s.call('POST', '/api/worksheets', { subtest: 'VA', difficulty: 'mixed', count: 12 });
    expect(body.code).toMatch(/^[A-Z2-9]{6}$/);
    expect(body.questions).toHaveLength(12);
    for (const q of body.questions) {
      expect(q.pool).toBe('practice');
      expect(q.answerIndex).toBeGreaterThanOrEqual(0);
    }
    expect((await s.call('GET', `/api/worksheets/${body.code}`)).body.questions).toEqual(body.questions);
    expect((await s.call('GET', '/api/worksheets/NOPE22')).status).toBe(404);
    const next = (await s.call('POST', '/api/practice', { subtest: 'VA', difficulty: 'mixed', count: 50, feedback: 'end' })).body;
    const printed = new Set(body.questions.map((q: { id: string }) => q.id));
    for (const q of next.sections[0].questions) expect(printed.has(q.id)).toBe(false);
  });
});

describe('export and import', () => {
  it('moves progress to another computer and backs up what was there', async () => {
    const { body } = await practice();
    const id = body.sections[0].questions[0].id;
    await answer(body.id, 0, id, 1);
    const exported = (await s.call('GET', '/api/export')).body;
    const other = await startServer();
    await other.call('POST', '/api/practice', { subtest: 'FC', difficulty: 'mixed', count: 3, feedback: 'end' });
    expect((await other.call('POST', '/api/import', exported)).status).toBe(200);
    expect((await other.call('GET', '/api/export')).body).toEqual(exported);
    expect(readdirSync(join(other.folder, 'backups'))).toHaveLength(1);
    await other.stop();
    other.remove();
  });

  it.each([
    ['nothing useful', { hello: 1 }],
    ['a future version', { version: 99 }],
    ['a broken row', null],
  ])('refuses %s and keeps the existing progress', async (_name, bad) => {
    await practice();
    const before = (await s.call('GET', '/api/export')).body;
    const payload = bad ?? { ...before, seen: [{ signature: 5, last_seen_at: 'x', times: 1 }] };
    expect((await s.call('POST', '/api/import', payload)).status).toBe(400);
    expect((await s.call('GET', '/api/export')).body).toEqual(before);
    expect(existsSync(join(s.folder, 'backups'))).toBe(false);
  });
});

describe('local only', () => {
  it('refuses requests addressed to another host name', async () => {
    const status = await new Promise((resolve) => {
      request({ host: '127.0.0.1', port: s.port, path: '/api/progress', headers: { host: 'evil.example' } }, (r) => resolve(r.statusCode)).end();
    });
    expect(status).toBe(403);
  });
});

describe('choosing timed or untimed', () => {
  const mock = (timed: boolean) => s.call('POST', '/api/mocks', { mock: 3, timed });

  it('can be changed until the first subtest is begun', async () => {
    const first = (await mock(true)).body;
    const second = (await mock(false)).body;
    expect(second).toMatchObject({ id: first.id, timed: false });
  });

  it('is fixed once a subtest has begun', async () => {
    const { body } = await mock(true);
    await s.call('POST', section(body.id, 0, '/start'));
    expect((await mock(false)).body).toMatchObject({ id: body.id, timed: true });
  });
});

describe('figures behind the progress page', () => {
  it('lists each counted section with its date, score and time', async () => {
    const { body } = await practice();
    const [a, b] = body.sections[0].questions.map((q: { id: string }) => byId.get(q.id)!);
    await answer(body.id, 0, a!.id, a!.answerIndex, 3000);
    await answer(body.id, 0, b!.id, (b!.answerIndex + 1) % 5, 5000);
    expect((await s.call('GET', '/api/progress')).body.sections).toEqual([]);
    await s.call('POST', section(body.id, 0, '/submit'));
    expect((await s.call('GET', '/api/progress')).body.sections).toEqual([
      { subtest: 'NS', at: s.clock.now, questions: 10, correct: 1, answered: 2, ms: 8000 },
    ]);
  });
});

describe('what the home page needs to know', () => {
  const home = async () => (await s.call('GET', '/api/progress')).body;

  it('offers the latest section practice left part way, until it is finished', async () => {
    expect((await home()).continue).toBeNull();
    const { body } = await practice();
    await answer(body.id, 0, body.sections[0].questions[0].id, 0);
    expect((await home()).continue).toEqual({ attemptId: body.id, subtest: 'NS', answered: 1, total: 10 });
    await s.call('POST', section(body.id, 0, '/submit'));
    expect((await home()).continue).toBeNull();
  });

  it('says which timed mock subtest has its clock running', async () => {
    const { body } = await s.call('POST', '/api/mocks', { mock: 1, timed: true });
    expect((await home()).running).toBeNull();
    await s.call('POST', section(body.id, 0, '/start'));
    expect((await home()).running).toEqual({ attemptId: body.id, mock: 1, subtest: 'FC' });
    s.clock.now += 11 * 60_000;
    expect((await home()).running).toBeNull();
  });

  it('tells apart a subtest that ran out of time from one that was finished', async () => {
    const { body } = await s.call('POST', '/api/mocks', { mock: 1, timed: true });
    await s.call('POST', section(body.id, 0, '/start'));
    await s.call('POST', section(body.id, 0, '/submit'));
    await s.call('POST', section(body.id, 1, '/start'));
    s.clock.now += 11 * 60_000;
    const { sections } = (await s.call('GET', `/api/attempts/${body.id}`)).body;
    expect(sections.slice(0, 3).map((x: { timedOut: boolean }) => x.timedOut)).toEqual([false, true, false]);
  });
});

describe('timed practice', () => {
  const timed = (more: object = {}) => s.call('POST', '/api/practice', { subtest: 'NS', timed: true, ...more });

  it.each(['FC', 'NS'] as const)('gives %s the exam count, mix and time, and waits for Begin', async (code) => {
    const exam = getSubtest(code);
    const { body } = await timed({ subtest: code });
    expect(body).toMatchObject({ type: 'practice', timed: true, feedback: 'end' });
    expect(body.sections).toHaveLength(1);
    expect(body.sections[0]).toMatchObject({ status: 'waiting', questions: null, remainingMs: null });

    const started = await s.call('POST', section(body.id, 0, '/start'));
    expect(started.text).not.toMatch(LEAKS);
    expect(started.body.remainingMs).toBe(exam.minutes * 60_000);
    const picked = started.body.questions.map((q: { id: string }) => byId.get(q.id)!);
    expect(picked).toHaveLength(exam.questions);
    expect(picked.every((q: { pool: string }) => q.pool === 'practice')).toBe(true);
    const mix = { 1: 0, 2: 0, 3: 0 };
    for (const q of picked) mix[q.difficulty as 1 | 2 | 3]++;
    expect(mix).toEqual(targetMix(exam.questions));
  });

  it('takes no other count, difficulty or feedback', async () => {
    const { body } = await timed({ count: 5, difficulty: 3, feedback: 'each' });
    expect(body.feedback).toBe('end');
    const started = await s.call('POST', section(body.id, 0, '/start'));
    expect(started.body.questions).toHaveLength(getSubtest('NS').questions);
  });

  it('submits itself when the time runs out', async () => {
    const { body } = await timed();
    const [first, second] = (await s.call('POST', section(body.id, 0, '/start'))).body.questions;
    await answer(body.id, 0, first.id, byId.get(first.id)!.answerIndex);
    s.clock.now += getSubtest('NS').minutes * 60_000;
    expect((await answer(body.id, 0, second.id, 0)).status).toBe(409);
    expect((await s.call('GET', `/api/attempts/${body.id}`)).body.completed).toBe(true);
    const results = (await s.call('GET', `/api/attempts/${body.id}/results`)).body;
    expect(results).toMatchObject({ timed: true });
    expect(results.sections[0]).toMatchObject({ total: getSubtest('NS').questions, correct: 1 });
  });

  it('can be continued before Begin, and is shown as running after it', async () => {
    const { body } = await timed();
    const before = (await s.call('GET', '/api/progress')).body;
    expect(before.continue).toMatchObject({ attemptId: body.id, answered: 0 });
    expect(before.running).toBeNull();

    await s.call('POST', section(body.id, 0, '/start'));
    const during = (await s.call('GET', '/api/progress')).body;
    expect(during.running).toEqual({ attemptId: body.id, mock: null, subtest: 'NS' });
    expect(during.continue).toBeNull();
  });

  it('refuses a timed choice that is not yes or no', async () => {
    expect((await practice({ timed: 'yes' })).status).toBe(400);
  });
});
