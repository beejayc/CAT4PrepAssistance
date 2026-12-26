import type { Point } from '../../shared/geometry';
import { createRandom, type Random } from '../../shared/random';
import type { Question, Scene } from '../../shared/types';
import { el, makeFigureQuestion, scene, type FigureRule } from './figure-common';

const toScene = ([x, y]: Point): Point => [8 + 14 * x, 8 + 14 * y];
const line = (points: Point[], bold = false) => el('polyline', 0, 0, 0, { points: points.map(toScene), line: bold ? 'bold' : 'solid' });

const STEPS: Point[] = [[1, 0], [0, 1], [1, 1], [1, -1], [1, 2], [2, 1], [2, -1], [1, -2], [2, 0], [0, 2], [2, 2], [2, -2]]
  .flatMap(([x, y]): Point[] => [[x!, y!], [-x!, -y!]]);

const inGrid = (p: Point, max: number) => p[0] >= 0 && p[0] <= max && p[1] >= 0 && p[1] <= max;
const parallel = (a: Point, b: Point) => a[0] * b[1] - a[1] * b[0] === 0;

/** A random path of `count` segments inside a 4 x 4 box; closed paths end where they began. */
function randomPath(r: Random, count: number, closed: boolean): Point[] | null {
  const points: Point[] = [[r.int(0, 4), r.int(0, 4)]];
  let previous: Point = [0, 0];
  for (let i = 0; i < count - (closed ? 1 : 0); i++) {
    const options = STEPS.filter((step) => {
      const next: Point = [points[i]![0] + step[0], points[i]![1] + step[1]];
      return inGrid(next, 4) && !(i > 0 && parallel(step, previous)) && !points.some((p) => p[0] === next[0] && p[1] === next[1]);
    });
    if (options.length === 0) return null;
    previous = r.pick(options);
    points.push([points[i]![0] + previous[0], points[i]![1] + previous[1]]);
  }
  if (closed) {
    const last: Point = [points[0]![0] - points.at(-1)![0], points[0]![1] - points.at(-1)![1]];
    if (parallel(last, previous)) return null;
    points.push(points[0]!);
  }
  return points;
}

/** Moves a path so that it starts at the top left of the box. */
const trim = (points: Point[]): Point[] => {
  const [left, top] = [Math.min(...points.map((p) => p[0])), Math.min(...points.map((p) => p[1]))];
  return points.map(([x, y]) => [x - left, y - top]);
};

/** Background lines that make a drawing busy. */
function noise(r: Random, count: number): Point[][] {
  const lines: Point[][] = [];
  if (r.next() < 0.7) {
    const [x1, y1, x2, y2] = [r.int(0, 1), r.int(0, 1), r.int(5, 6), r.int(5, 6)];
    lines.push([[x1, y1], [x2, y1], [x2, y2], [x1, y2], [x1, y1]]);
  }
  while (lines.length < count) {
    const at = r.int(0, 6);
    const kind = r.int(0, 3);
    lines.push(
      kind === 0 ? [[at, 0], [at, 6]] : kind === 1 ? [[0, at], [6, at]] : [[r.int(0, 6), 0], [r.int(0, 6), 6]],
    );
  }
  return lines;
}

/** Places a shape at a random position and hides it among other lines. */
function hide(r: Random, shape: Point[], extra: number): Scene {
  const width = Math.max(...shape.map((p) => p[0]));
  const height = Math.max(...shape.map((p) => p[1]));
  const [dx, dy] = [r.int(0, 6 - width), r.int(0, 6 - height)];
  const placed = shape.map(([x, y]): Point => [x + dx, y + dy]);
  return scene(r.shuffle([line(placed), ...noise(r, extra).map((l) => line(l))]));
}

/** Near misses: mirrored, turned, one corner moved, or one side missing. */
function nearMisses(r: Random, shape: Point[]): Point[][] {
  const size = 4;
  const corner = r.int(0, shape.length - 1);
  const moved = shape.map(([x, y], i): Point => (i === corner ? [x + r.pick([1, -1]), y] : [x, y]));
  const closed = shape[0]![0] === shape.at(-1)![0] && shape[0]![1] === shape.at(-1)![1];
  if (closed && (corner === 0 || corner === shape.length - 1)) moved[0] = moved[shape.length - 1] = [shape[0]![0] + 1, shape[0]![1]];
  return r.shuffle([
    shape.map(([x, y]): Point => [size - x, y]),
    shape.map(([x, y]): Point => [x, size - y]),
    shape.map(([x, y]): Point => [size - y, x]),
    moved,
    shape.slice(0, -1),
    shape.slice(1),
  ]).map(trim).filter((p) => p.every((q) => inGrid(q, 6)));
}

function make(tag: string, segments: number, closed: boolean, extra: number, r: Random) {
  const path = randomPath(r, segments, closed);
  if (!path) return null;
  const shape = trim(path);
  // Small targets are too hard to make out.
  const [width, height] = [0, 1].map((axis) => Math.max(...shape.map((p) => p[axis]!)));
  if (width! < 3 || height! < 3) return null;
  const misses = nearMisses(r, shape);
  if (misses.length < 4) return null;
  // The same scale as the drawings, shifted to the middle of its box.
  const target = scene([line(shape.map(([x, y]): Point => [x + 3 - width! / 2, y + 3 - height! / 2]), true)]);
  const answer = hide(r, shape, extra);
  return {
    rule: tag,
    stem: [target],
    columns: 1,
    answer,
    wrong: misses.map((m) => hide(r, m, extra)),
    explanation: [
      {
        text: 'The shape is in this drawing, the same size and the same way up.',
        // The key drawing with the hidden shape picked out.
        scene: scene([...answer.elements, ...findPlaced(answer, shape)]),
      },
    ],
  };
}

/** The bold copy of the shape at the place where it was put into the drawing. */
function findPlaced(drawing: Scene, shape: Point[]) {
  const wanted = shape.map(toScene);
  const shifted = drawing.elements.find((e) => {
    const points = e.points ?? [];
    const [dx, dy] = [points[0]![0] - wanted[0]![0], points[0]![1] - wanted[0]![1]];
    return points.length === wanted.length && points.every((p, i) => p[0] - dx === wanted[i]![0] && p[1] - dy === wanted[i]![1]);
  });
  return shifted ? [{ ...shifted, line: 'bold' as const }] : [];
}

const RULES: [string, 1 | 2 | 3, number, boolean, number][] = [
  ['open-three', 1, 3, false, 3],
  ['closed-four', 1, 4, true, 3],
  ['open-four', 2, 4, false, 4],
  ['closed-five', 2, 5, true, 4],
  ['open-five', 3, 5, false, 5],
  ['closed-six', 3, 6, true, 5],
];

export const FR_RULES: FigureRule[] = RULES.map(([tag, difficulty, segments, closed, extra]) => ({
  tag,
  difficulty,
  make: (r) => make(tag, segments, closed, extra, r),
}));

export function generateFR(seed: number, difficulty: 1 | 2 | 3): Question {
  return makeFigureQuestion('FR', FR_RULES, seed, difficulty, createRandom(seed));
}
