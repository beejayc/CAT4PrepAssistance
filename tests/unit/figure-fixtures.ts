import type { Fill, LineStyle, Question, Scene, SceneElement, Stem } from '../../shared/types';
import type { SubtestCode } from '../../shared/exam';

type Point = [number, number];
export const el = (shape: string, x: number, y: number, size: number, more: Partial<SceneElement> = {}): SceneElement => ({
  shape, x, y, size, rotation: 0, fill: 'none' as Fill, line: 'solid' as LineStyle, ...more,
});
export const scene = (...elements: SceneElement[]): Scene => ({ width: 100, height: 100, elements });
export const path = (points: Point[], more: Partial<SceneElement> = {}) => el('polyline', 0, 0, 0, { points, ...more });
export const polygon = (points: Point[], more: Partial<SceneElement> = {}) => el('polygon', 0, 0, 0, { points, ...more });

export function figureQuestion(subtest: SubtestCode, stem: Scene[], options: Scene[], answerIndex: number, columns = 3): Question {
  return {
    id: `${subtest}-0001`, subtest, difficulty: 1, ruleTags: ['test'], seed: 1,
    stem: { kind: 'figures', scenes: stem, columns } as Stem,
    options: options.map((s) => ({ kind: 'figure', scene: s })),
    answerIndex, explanation: [{ text: 'x' }], pool: 'practice', signature: 'x',
  };
}
