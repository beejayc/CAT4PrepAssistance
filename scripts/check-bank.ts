import { EXAM, MOCK_COUNT, requiredCount } from '../shared/exam';
import { renderScene } from '../shared/render-svg';
import type { Question } from '../shared/types';
import { validateQuestion } from '../shared/validate-question';
import { targetMix } from './assemble';
import { SUBTESTS } from './generate/build';
import { judgeAll } from './verbal-batches';

const scenesOf = (q: Question) => [
  ...(q.stem.kind === 'figures' ? q.stem.scenes : []),
  ...q.options.flatMap((o) => (o.kind === 'figure' ? [o.scene] : [])),
  ...q.explanation.flatMap((s) => (s.scene ? [s.scene] : [])),
];

/** Rechecks a whole bank and returns every problem found. */
export function checkBank(bank: Question[]): string[] {
  const errors: string[] = [];
  // Verbal questions are only as good as their recorded blind verdicts.
  const validated = new Set(judgeAll().accepted.map((q) => q.signature));
  const ids = new Set<string>();
  const signatures = new Set<string>();

  for (const q of bank) {
    const fail = (reason: string) => errors.push(`${q.id}: ${reason}`);
    for (const reason of validateQuestion(q)) fail(reason);
    if (ids.has(q.id)) fail('repeated id');
    if (signatures.has(q.signature)) fail('repeated question');
    ids.add(q.id);
    signatures.add(q.signature);
    if (q.subtest === 'VC' || q.subtest === 'VA') {
      if (!validated.has(q.signature)) fail('no accepted verdict');
    } else {
      for (const reason of SUBTESTS[q.subtest].check(q)) fail(reason);
    }
    try {
      for (const scene of scenesOf(q)) renderScene(scene);
    } catch (error) {
      fail(`figure does not render: ${(error as Error).message}`);
    }
  }

  for (const { code, questions } of EXAM) {
    const own = bank.filter((q) => q.subtest === code);
    if (own.length !== requiredCount(code)) errors.push(`${code}: has ${own.length}, needs ${requiredCount(code)}`);
    for (let mock = 1; mock <= MOCK_COUNT; mock++) {
      const count = own.filter((q) => q.pool === `mock${mock}`).length;
      if (count !== questions) errors.push(`${code}: mock${mock} has ${count} questions`);
    }
    const mix = targetMix(own.length);
    for (const level of [1, 2, 3] as const) {
      const share = own.filter((q) => q.difficulty === level).length;
      if (Math.abs(share - mix[level]) > own.length * 0.05) errors.push(`${code}: difficulty ${level} is off target`);
    }
    for (let position = 0; position < 5; position++) {
      const share = own.filter((q) => q.answerIndex === position).length / own.length;
      if (share < 0.15 || share > 0.25) errors.push(`${code}: answer ${'ABCDE'[position]} is ${(share * 100).toFixed(1)}%`);
    }
    if (code === 'VC' && own.filter((q) => q.ruleTags.includes('domain:science')).length > own.length / 4) {
      errors.push('VC: more than a quarter is science');
    }
  }
  return errors;
}
