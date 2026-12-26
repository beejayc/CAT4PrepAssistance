import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { byId, startServer, type TestServer } from './server-helpers';

let s: TestServer;
beforeEach(async () => {
  s = await startServer();
});
afterEach(async () => {
  await s.stop();
  s.remove();
});

const today = () => s.call('POST', '/api/today', {});
const DAY = 86_400_000;
const wrong = (id: string) => (byId.get(id)!.answerIndex + 1) % 5;

/** Sits every section, getting only `miss` wrong. */
async function sit(attempt: any, miss: string[] = []) {
  const seen: string[] = [];
  for (const { position } of attempt.sections) {
    const base = `/api/attempts/${attempt.id}/sections/${position}`;
    const { body } = await s.call('POST', `${base}/start`);
    for (const q of body.questions) {
      seen.push(q.id);
      await s.call('PUT', `${base}/answers/${q.id}`, { choice: miss.includes(q.id) ? wrong(q.id) : byId.get(q.id)!.answerIndex, ms: 500 });
    }
    await s.call('POST', `${base}/submit`);
  }
  return seen;
}

describe("today's practice on the server", () => {
  it('opens 30 practice questions with feedback after each, and no key', async () => {
    const { status, body, text } = await today();
    expect(status).toBe(200);
    expect(body).toMatchObject({ type: 'today', feedback: 'each', completed: false });
    expect(body.sections[0].status).toBe('open');
    expect(body.sections[0].deadlineAt).toBeNull();
    expect(text).not.toMatch(/answerIndex|explanation|ruleTags|signature/);
    const ids = await sit(body);
    expect(ids).toHaveLength(30);
    expect(ids.every((id) => byId.get(id)!.pool === 'practice')).toBe(true);
  });

  it('carries on with the same session later that day, keeping the feedback already given', async () => {
    const first = (await today()).body;
    const id = first.sections[0].questions[0].id;
    await s.call('PUT', `/api/attempts/${first.id}/sections/0/answers/${id}`, { choice: wrong(id), ms: 500 });
    s.clock.now += 60_000;
    const again = (await today()).body;
    expect(again.id).toBe(first.id);
    expect(again.sections[0].feedback[id]).toMatchObject({ correct: false, answerIndex: byId.get(id)!.answerIndex });
    expect(Object.keys(again.sections[0].feedback)).toEqual([id]);
  });

  it('starts a new session on a new day', async () => {
    const first = (await today()).body;
    s.clock.now += DAY;
    expect((await today()).body.id).not.toBe(first.id);
  });

  it('brings a missed question back in the next session', async () => {
    const first = (await today()).body;
    const missed = first.sections[0].questions[0].id;
    await sit(first, [missed]);
    s.clock.now += DAY;
    expect(await sit((await today()).body)).toContain(missed);
    // Answered correctly this time, so it does not return again.
    s.clock.now += DAY;
    expect(await sit((await today()).body)).not.toContain(missed);
  });

  it('counts towards progress', async () => {
    await sit((await today()).body);
    const { body } = await s.call('GET', '/api/progress');
    expect(body.attempts[0]).toMatchObject({ type: 'today', total: 30, correct: 30 });
    expect(body.subtests.reduce((sum: number, t: any) => sum + t.correct, 0)).toBe(30);
  });
});
