/** Chooses the questions for one day's practice: two weak or neglected subtests, plus past misses. */
import { SUBTEST_CODES, type SubtestCode } from '../shared/exam';
import type { Random } from '../shared/random';
import type { Question } from '../shared/types';
import { pickQuestions, type Picked } from './sampling';

/** One answered question. `correct` is null while a mock is still being sat. */
export interface Marked {
  signature: string;
  correct: number | null;
  at: number;
}

export interface TodaySection {
  subtest: SubtestCode;
  picked: Picked[];
}

const NEW_PER_SUBTEST = 13;
const MISSED = 4;
const STALE_AFTER = 5 * 86_400_000;
/** "Recent" accuracy is over this many marked answers in a subtest. */
const RECENT = 40;

interface Options {
  /** Practice questions only; anything else is ignored. */
  pool: Question[];
  history: Marked[];
  lastSeen: Map<string, number>;
  now: number;
  random: Random;
}

export function planToday({ pool, history, lastSeen, now, random }: Options): TodaySection[] {
  const practice = pool.filter((q) => q.pool === 'practice');
  const bySignature = new Map(practice.map((q) => [q.signature, q]));
  // Mock answers have no practice question, but still show that a subtest was worked on.
  const subtestOf = new Map(pool.map((q) => [q.signature, q.subtest]));
  const inOrder = [...history].sort((a, b) => a.at - b.at);

  const standing = SUBTEST_CODES.map((subtest, order) => {
    const answers = inOrder.filter((h) => subtestOf.get(h.signature) === subtest);
    const marks = answers.flatMap((h) => (h.correct === null ? [] : [h.correct])).slice(-RECENT);
    const last = answers.at(-1)?.at ?? -Infinity;
    return {
      subtest,
      order,
      last,
      stale: now - last >= STALE_AFTER,
      accuracy: marks.length ? marks.reduce((sum, c) => sum + c, 0) / marks.length : 0,
    };
  }).sort((a, b) => {
    if (a.stale !== b.stale) return a.stale ? -1 : 1;
    // Among neglected subtests the longest wait wins; otherwise the weakest.
    const by = a.stale ? (a.last === b.last ? 0 : a.last < b.last ? -1 : 1) : a.accuracy - b.accuracy;
    return by || a.order - b.order;
  });
  const chosen = standing.slice(0, 2).map((s) => s.subtest);

  const latest = new Map<string, Marked>();
  for (const h of inOrder) if (h.correct !== null) latest.set(h.signature, h);
  const missed = [...latest.values()]
    .filter((h) => h.correct === 0 && bySignature.has(h.signature))
    .sort((a, b) => a.at - b.at)
    .slice(0, MISSED)
    .map((h) => bySignature.get(h.signature)!);

  const sections = new Map<SubtestCode, Picked[]>(chosen.map((subtest) => [subtest, []]));
  const short = MISSED - missed.length;
  chosen.forEach((subtest, i) => {
    const available = practice.filter((q) => q.subtest === subtest && !missed.includes(q));
    const count = NEW_PER_SUBTEST + Math.floor(short / 2) + (i < short % 2 ? 1 : 0);
    sections.get(subtest)!.push(...pickQuestions(available, lastSeen, count, 'mixed', random));
  });
  for (const question of missed) {
    if (!sections.has(question.subtest)) sections.set(question.subtest, []);
    sections.get(question.subtest)!.push({ question, repeat: true });
  }

  return [...sections].map(([subtest, picked]) => ({
    subtest,
    picked: picked.sort((a, b) => a.question.difficulty - b.question.difficulty),
  }));
}
