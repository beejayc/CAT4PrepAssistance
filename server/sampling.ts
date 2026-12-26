import { targetMix } from '../shared/exam';
import type { Random } from '../shared/random';
import type { Question } from '../shared/types';

export interface Picked {
  question: Question;
  repeat: boolean;
}

const LEVELS = [1, 2, 3] as const;

/**
 * Chooses practice questions: unseen ones first, and only when none are left the ones seen
 * longest ago. Returns them easiest first.
 */
export function pickQuestions(
  pool: Question[],
  lastSeen: Map<string, number>,
  count: number,
  difficulty: 1 | 2 | 3 | 'mixed',
  random: Random,
): Picked[] {
  const eligible = difficulty === 'mixed' ? pool : pool.filter((q) => q.difficulty === difficulty);
  const unseen = random.shuffle(eligible.filter((q) => !lastSeen.has(q.signature)));
  const chosen: Question[] = [];

  if (difficulty === 'mixed') {
    const mix = targetMix(count);
    for (const level of LEVELS) chosen.push(...unseen.filter((q) => q.difficulty === level).slice(0, mix[level]));
  }
  // A level that has run short is filled from unseen questions of the other levels.
  const taken = new Set(chosen);
  chosen.push(...unseen.filter((q) => !taken.has(q)).slice(0, count - chosen.length));

  const oldest = random
    .shuffle(eligible.filter((q) => lastSeen.has(q.signature)))
    .sort((a, b) => lastSeen.get(a.signature)! - lastSeen.get(b.signature)!);
  const repeats = oldest.slice(0, count - chosen.length);

  return [...chosen.map((question) => ({ question, repeat: false })), ...repeats.map((question) => ({ question, repeat: true }))]
    .sort((a, b) => a.question.difficulty - b.question.difficulty);
}
