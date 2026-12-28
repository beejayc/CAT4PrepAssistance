/** Which mocks are new, part done or finished, and how the clock is written. */
import { MOCK_COUNT } from '../../shared/exam';

export interface Sitting {
  id: number;
  type: 'practice' | 'today' | 'mock';
  mock: number | null;
  timed: boolean;
  retake: boolean;
  completedAt: number | null;
  total: number | null;
  correct: number | null;
}

/** Suggested, not enforced. */
const WEEKS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

export function mockList(attempts: Sitting[], begun: number[]) {
  return Array.from({ length: MOCK_COUNT }, (_, i) => {
    const mock = i + 1;
    const own = attempts.filter((a) => a.type === 'mock' && a.mock === mock);
    const sittings = own.filter((a) => a.completedAt !== null);
    // `begun` also lists mocks already finished, which a reopened retake does not undo.
    const unfinished = begun.includes(mock) ? own.find((a) => a.completedAt === null)?.id : undefined;
    const state = unfinished !== undefined ? 'unfinished' : sittings.length ? 'done' : 'new';
    return { mock, week: WEEKS[i]!, state: state as 'new' | 'unfinished' | 'done', unfinished, sittings };
  });
}

export function formatTime(ms: number): string {
  const seconds = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}
