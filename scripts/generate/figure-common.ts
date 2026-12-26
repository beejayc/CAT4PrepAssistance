import { drawingKey } from '../../shared/geometry';
import type { Random } from '../../shared/random';
import type { SubtestCode } from '../../shared/exam';
import type { ExplanationStep, Fill, Question, Scene, SceneElement } from '../../shared/types';
import { signatureOf } from './common';

export const el = (shape: string, x: number, y: number, size: number, more: Partial<SceneElement> = {}): SceneElement => ({
  shape, x, y, size, rotation: 0, fill: 'none' as Fill, line: 'solid', ...more,
});
export const scene = (elements: SceneElement[]): Scene => ({ width: 100, height: 100, elements });

export interface FigureDraft {
  rule: string;
  stem: Scene[];
  columns: number;
  answer: Scene;
  /** At least four wrong drawings, most tempting first; repeats are dropped. */
  wrong: Scene[];
  explanation: ExplanationStep[];
}

export interface FigureRule {
  tag: string;
  difficulty: 1 | 2 | 3;
  make: (random: Random) => FigureDraft | null;
}

export function makeFigureQuestion(
  subtest: SubtestCode,
  rules: FigureRule[],
  seed: number,
  difficulty: 1 | 2 | 3,
  random: Random,
): Question {
  const rule = random.pick(rules.filter((r) => r.difficulty === difficulty));
  for (let attempt = 0; attempt < 200; attempt++) {
    const draft = rule.make(random);
    if (!draft) continue;
    const seen = new Set([drawingKey(draft.answer)]);
    const wrong = draft.wrong.filter((s) => !seen.has(drawingKey(s)) && seen.add(drawingKey(s)));
    if (wrong.length < 4) continue;
    const options = random.shuffle([draft.answer, ...wrong.slice(0, 4)]);
    const stemKey = draft.stem.map(drawingKey).join('#');
    return {
      id: `${subtest}-0000`,
      subtest,
      difficulty,
      ruleTags: [rule.tag],
      seed,
      stem: { kind: 'figures', scenes: draft.stem, columns: draft.columns },
      options: options.map((s) => ({ kind: 'figure', scene: s })),
      answerIndex: options.indexOf(draft.answer),
      explanation: draft.explanation,
      pool: 'practice',
      signature: signatureOf(stemKey, options.map(drawingKey)),
    };
  }
  throw new Error(`${subtest} rule ${rule.tag} could not make a question from seed ${seed}`);
}
