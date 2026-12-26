import type { Question, Scene } from '../../shared/types';

type Point = [number, number];
/** A fold line a*x + b*y = c; points on the side with `sign` move across it. */
interface Fold {
  a: number;
  b: number;
  c: number;
  sign: number;
}

const side = (f: Fold, [x, y]: Point) => Math.sign(f.a * x + f.b * y - f.c);
const reflect = (f: Fold, [x, y]: Point): Point => {
  const d = (2 * (f.a * x + f.b * y - f.c)) / (f.a * f.a + f.b * f.b);
  return [x - d * f.a, y - d * f.b];
};
const key = ([x, y]: Point) => `${x.toFixed(2)},${y.toFixed(2)}`;
const holesOf = (scene: Scene): string[] => scene.elements.filter((e) => e.shape === 'hole').map((e) => key([e.x, e.y])).sort();

/** Reads a fold from its panel: the dashed crease, and the arrow that starts on the moving side. */
function readFold(scene: Scene): Fold | null {
  const crease = scene.elements.find((e) => e.shape === 'polyline' && e.line === 'dashed')?.points;
  const arrow = scene.elements.find((e) => e.shape === 'polyline' && e.line === 'bold')?.points;
  if (!crease || crease.length !== 2 || !arrow) return null;
  const [[x1, y1], [x2, y2]] = crease as [Point, Point];
  const line = { a: y2 - y1, b: x1 - x2, c: (y2 - y1) * x1 + (x1 - x2) * y1, sign: 0 };
  return { ...line, sign: side(line, arrow[0]!) };
}

/** Every point of the flat sheet that ends up under a punch. */
function unfolded(folds: Fold[], punches: string[]): string[] {
  const found: string[] = [];
  for (let i = 1; i < 16; i += 2) {
    for (let j = 1; j < 16; j += 2) {
      const start: Point = [i * 6.25, j * 6.25];
      const end = folds.reduce((p, f) => (side(f, p) === f.sign ? reflect(f, p) : p), start);
      if (punches.includes(key(end))) found.push(key(start));
    }
  }
  return found.sort();
}

/** Empty means exactly the key shows the holes left after unfolding. */
export function checkFA(question: Question): string[] {
  if (question.stem.kind !== 'figures' || question.stem.scenes.length < 2) return ['stem must show folds and a punch'];
  const folds = question.stem.scenes.slice(0, -1).map(readFold);
  if (folds.some((f) => !f || f.sign === 0)) return ['a fold cannot be read'];
  const punches = holesOf(question.stem.scenes.at(-1)!);
  if (punches.length === 0) return ['there is no punch'];

  const expected = unfolded(folds as Fold[], punches).join(';');
  const errors: string[] = [];
  question.options.forEach((option, i) => {
    const matches = option.kind === 'figure' && holesOf(option.scene).join(';') === expected;
    if (i === question.answerIndex && !matches) errors.push('the key is not the unfolded sheet');
    if (i !== question.answerIndex && matches) errors.push('another option is also the unfolded sheet');
  });
  return errors;
}
