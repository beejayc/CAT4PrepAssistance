import { describe, expect, it } from 'vitest';
import { formatTime, mockList, type Sitting } from '../../web/src/mocks';

const sitting = (id: number, mock: number, more: Partial<Sitting> = {}): Sitting => ({
  id, type: 'mock', mock, timed: true, retake: false, completedAt: 1000, total: 168, correct: 100, ...more,
});

describe('mock list', () => {
  it('offers ten mocks, spread over weeks 1 to 10', () => {
    const list = mockList([], []);
    expect(list.map((m) => [m.mock, m.week, m.state])).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => [n, n, 'new']));
  });

  it('marks a begun mock as unfinished and a finished one as done, with every sitting', () => {
    const attempts = [
      sitting(1, 1),
      sitting(2, 1, { retake: true, correct: 120 }),
      sitting(3, 2, { completedAt: null, total: null, correct: null }),
      { ...sitting(4, 3), type: 'practice' as const, mock: null },
    ];
    const list = mockList(attempts, [1, 2]);
    expect(list.map((m) => m.state)).toEqual(['done', 'unfinished', 'new', 'new', 'new', 'new', 'new', 'new', 'new', 'new']);
    expect(list[0]!.sittings.map((x) => x.id)).toEqual([1, 2]);
    expect(list[1]!.unfinished).toBe(3);
  });

  it('treats a mock that was opened but never begun as new, so timed or untimed can still be chosen', () => {
    expect(mockList([sitting(3, 2, { completedAt: null })], [])[1]!.state).toBe('new');
  });

  it('counts a mock sat once and then reopened for a retake as unfinished only when begun again', () => {
    const attempts = [sitting(1, 1), sitting(2, 1, { completedAt: null, retake: true })];
    expect(mockList(attempts, [1])[0]).toMatchObject({ state: 'unfinished', unfinished: 2 });
  });
});

describe('countdown', () => {
  it('shows minutes and seconds, rounding up so that 0:00 means time is up', () => {
    expect([600_000, 61_000, 59_001, 1, 0, -500].map(formatTime)).toEqual(['10:00', '1:01', '1:00', '0:01', '0:00', '0:00']);
  });
});
