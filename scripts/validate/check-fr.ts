import type { Question, Scene } from '../../shared/types';

type Point = [number, number];
type Segment = [Point, Point];

/** Line drawings are stored at 8 + 14 * unit; work in units. */
const segments = (scene: Scene): Segment[] =>
  scene.elements
    .filter((e) => e.shape === 'polyline')
    .flatMap((e) => {
      const points = (e.points ?? []).map(([x, y]) => [(x - 8) / 14, (y - 8) / 14] as Point);
      return points.slice(1).map((p, i) => [points[i]!, p] as Segment);
    });

const EPSILON = 1e-6;
const cross = (ax: number, ay: number, bx: number, by: number) => ax * by - ay * bx;

/** Is the segment fully covered by drawing segments lying on the same straight line? */
function covered([[x1, y1], [x2, y2]]: Segment, drawing: Segment[]): boolean {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const length = dx * dx + dy * dy;
  const spans: Point[] = [];
  for (const [[ax, ay], [bx, by]] of drawing) {
    if (Math.abs(cross(dx, dy, ax - x1, ay - y1)) > EPSILON || Math.abs(cross(dx, dy, bx - x1, by - y1)) > EPSILON) continue;
    const from = ((ax - x1) * dx + (ay - y1) * dy) / length;
    const to = ((bx - x1) * dx + (by - y1) * dy) / length;
    spans.push([Math.min(from, to), Math.max(from, to)]);
  }
  let reached = 0;
  for (const [from, to] of spans.sort((a, b) => a[0] - b[0])) {
    if (from > reached + EPSILON) break;
    reached = Math.max(reached, to);
  }
  return reached >= 1 - EPSILON;
}

const STEP = 12;

/** Is the target in the drawing at any position, without turning or resizing it? */
export function hides(drawing: Scene, target: Scene): boolean {
  const lines = segments(drawing);
  const wanted = segments(target);
  const xs = wanted.flatMap((s) => [s[0][0], s[1][0]]);
  const ys = wanted.flatMap((s) => [s[0][1], s[1][1]]);
  const [left, top] = [Math.min(...xs), Math.min(...ys)];
  const [width, height] = [Math.max(...xs) - left, Math.max(...ys) - top];
  // Positions in twelfths of a unit, which includes where drawing lines cross.
  for (let i = 0; i <= (6 - width) * STEP; i++) {
    for (let j = 0; j <= (6 - height) * STEP; j++) {
      const [ox, oy] = [i / STEP - left, j / STEP - top];
      if (wanted.every(([a, b]) => covered([[a[0] + ox, a[1] + oy], [b[0] + ox, b[1] + oy]], lines))) return true;
    }
  }
  return false;
}

/** Empty means the target is in the key and nowhere else. */
export function checkFR(question: Question): string[] {
  const target = question.stem.kind === 'figures' ? question.stem.scenes[0] : undefined;
  if (!target || segments(target).length === 0) return ['stem must show the target'];
  const errors: string[] = [];
  question.options.forEach((option, i) => {
    const found = option.kind === 'figure' && hides(option.scene, target);
    if (i === question.answerIndex && !found) errors.push('the key does not hide the target');
    if (i !== question.answerIndex && found) errors.push('another drawing also hides the target');
  });
  return errors;
}
