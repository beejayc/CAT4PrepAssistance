import type { Point } from '../../shared/geometry';
import { createRandom, type Random } from '../../shared/random';
import type { Question } from '../../shared/types';
import { el, makeFigureQuestion, scene, type FigureRule } from './figure-common';

/** A crease a*x + b*y = c, with |a|, |b| either 0 or 1. */
interface Line {
  a: number;
  b: number;
  c: number;
}
interface Fold {
  line: Line;
  /** The side that moves. */
  sign: 1 | -1;
  before: Point[];
  after: Point[];
}

const SHEET: Point[] = [[0, 0], [100, 0], [100, 100], [0, 100]];
const value = (l: Line, [x, y]: Point) => l.a * x + l.b * y - l.c;
const mirror = (l: Line, [x, y]: Point): Point => {
  const d = (2 * value(l, [x, y])) / (l.a * l.a + l.b * l.b);
  return [x - d * l.a, y - d * l.b];
};
const key = ([x, y]: Point) => `${x},${y}`;

const CREASES: Line[] = [25, 50, 75].flatMap((c) => [{ a: 1, b: 0, c }, { a: 0, b: 1, c }])
  .concat([-50, 0, 50].map((c) => ({ a: 1, b: -1, c })), [50, 100, 150].map((c) => ({ a: 1, b: 1, c })));

/** The creases that halve this piece exactly. */
const creasesFor = (piece: Point[]) =>
  CREASES.filter((l) => {
    const corners = new Set(piece.map(key));
    return piece.some((p) => value(l, p) > 0) && piece.some((p) => value(l, p) < 0) && piece.every((p) => corners.has(key(mirror(l, p))));
  });

/** The part of a convex piece on the side of the crease that stays still. */
function keep(piece: Point[], l: Line, moving: number): Point[] {
  const out: Point[] = [];
  piece.forEach((p, i) => {
    const q = piece[(i + 1) % piece.length]!;
    const [vp, vq] = [value(l, p) * moving, value(l, q) * moving];
    if (vp <= 0) out.push(p);
    if (vp * vq < 0) out.push([p[0] + ((q[0] - p[0]) * vp) / (vp - vq), p[1] + ((q[1] - p[1]) * vp) / (vp - vq)]);
  });
  return out.filter((p, i) => out.findIndex((q) => key(q) === key(p)) === i);
}

/** Distance from a point to the nearest edge of the folded piece. */
const clearance = (piece: Point[], [x, y]: Point) => {
  const centre: Point = [piece.reduce((s, p) => s + p[0], 0) / piece.length, piece.reduce((s, p) => s + p[1], 0) / piece.length];
  return Math.min(
    ...piece.map(([x1, y1], i) => {
      const [x2, y2] = piece[(i + 1) % piece.length]!;
      const cross = (px: number, py: number) => ((x2 - x1) * (py - y1) - (y2 - y1) * (px - x1)) / Math.hypot(x2 - x1, y2 - y1);
      return cross(x, y) * Math.sign(cross(...centre));
    }),
  );
};

const LATTICE: Point[] = Array.from({ length: 64 }, (_, i) => [(2 * (i % 8) + 1) * 6.25, (2 * Math.floor(i / 8) + 1) * 6.25]);

const holes = (points: Point[]) => points.map(([x, y]) => el('hole', x, y, 8, { fill: 'white' }));
const sheet = (points: Point[]) => scene([el('polygon', 0, 0, 0, { points: SHEET, fill: 'white' }), ...holes(points)]);
const unique = (points: Point[]) => [...new Map(points.map((p) => [key(p), p])).values()];

/** Undoes the folds one at a time, newest first. */
const unfold = (folds: Fold[], punches: Point[]) =>
  [...folds].reverse().reduce((found, f) => unique([...found, ...found.map((p) => mirror(f.line, p))]), punches);

const foldPanel = (f: Fold) => {
  // Where the crease crosses the piece, and an arrow from the moving side to the other.
  const ends = f.after.filter((p) => Math.abs(value(f.line, p)) < 1e-9);
  const middle: Point = [(ends[0]![0] + ends[1]![0]) / 2, (ends[0]![1] + ends[1]![1]) / 2];
  const reach = f.line.a && f.line.b ? 9 : 18;
  const from: Point = [middle[0] + f.sign * f.line.a * reach, middle[1] + f.sign * f.line.b * reach];
  const to = mirror(f.line, from);
  const unit: Point = [(to[0] - from[0]) / Math.hypot(to[0] - from[0], to[1] - from[1]), (to[1] - from[1]) / Math.hypot(to[0] - from[0], to[1] - from[1])];
  const head = (turn: number): Point => [to[0] - 9 * (unit[0] - turn * unit[1]) * 0.8, to[1] - 9 * (unit[1] + turn * unit[0]) * 0.8];
  return scene([
    el('polygon', 0, 0, 0, { points: f.before, fill: 'grey' }),
    el('polyline', 0, 0, 0, { points: ends.slice(0, 2), line: 'dashed' }),
    el('polyline', 0, 0, 0, { points: [from, to], line: 'bold' }),
    el('polyline', 0, 0, 0, { points: [head(0.7), to, head(-0.7)] }),
  ]);
};

function make(tag: string, foldCount: number, punchCount: number, diagonal: boolean, r: Random) {
  const folds: Fold[] = [];
  let piece = SHEET;
  for (let i = 0; i < foldCount; i++) {
    const options = creasesFor(piece).filter((l) => (diagonal ? true : !(l.a && l.b)));
    // A diagonal rule makes its last fold diagonal.
    const usable = diagonal && i === foldCount - 1 ? options.filter((l) => l.a && l.b) : options.filter((l) => !(l.a && l.b) || diagonal);
    if (usable.length === 0) return null;
    const line = r.pick(usable);
    const sign = r.pick([1, -1] as const);
    const after = keep(piece, line, sign);
    folds.push({ line, sign, before: piece, after });
    piece = after;
  }

  const spots = LATTICE.filter((p) => clearance(piece, p) >= 5);
  if (spots.length < punchCount) return null;
  const punches = r.shuffle(spots).slice(0, punchCount);
  const answer = unfold(folds, punches);

  // Each wrong sheet comes from a typical slip; include same-hole-count distractors so counting alone never solves it.
  const flip = (l: Line) => answer.map((p) => mirror(l, p));
  const slide = folds.reduceRight<Point[]>((found, f) => {
    const gap = f.line.a && f.line.b ? 25 : 2 * Math.abs(f.line.c - (f.line.a ? punches[0]![0] : punches[0]![1]));
    const moved = found.map(([x, y]): Point => [(x + (f.line.a ? gap : 0)) % 100, (y + (f.line.b ? gap : 0)) % 100]);
    return unique([...found, ...moved]);
  }, punches);
  const inside = (points: Point[]) => unique(points).filter(([x, y]) => x > 0 && x < 100 && y > 0 && y < 100);
  const altSpots = r.shuffle(spots.filter((sp) => !punches.some((p) => key(p) === key(sp))));
  const altUnfolded = altSpots.slice(0, 3).map((sp) => unfold(folds, [sp, ...punches.slice(1)]));
  const sameCountWrong = [
    inside(flip({ a: 1, b: 0, c: 50 })),
    inside(flip({ a: 0, b: 1, c: 50 })),
    inside(answer.map(([x, y]): Point => [100 - y, x])),
    inside(answer.map(([x, y]): Point => [y, x])),
    ...altUnfolded.map(inside),
  ].filter((w) => w.length === answer.length);
  const wrong = [
    ...sameCountWrong.slice(0, 2),
    ...folds.map((_, skip) => unfold(folds.filter((__, i) => i !== skip), punches)),
    inside(slide),
    ...sameCountWrong.slice(2),
    inside([...answer.slice(1), mirror({ a: 1, b: -1, c: 0 }, answer[0]!)]),
    inside([...answer.slice(1), [(answer[0]![0] + 25) % 100, answer[0]![1]]]),
    punches,
  ];

  const final = scene([el('polygon', 0, 0, 0, { points: piece, fill: 'grey' }), ...holes(punches)]);
  const steps = [...folds].reverse().reduce<{ found: Point[]; steps: { text: string; scene: ReturnType<typeof sheet> }[] }>(
    (state, f, i) => {
      const found = unique([...state.found, ...state.found.map((p) => mirror(f.line, p))]);
      state.steps.push({
        text: `Open fold ${folds.length - i}: the holes are mirrored across that crease. There are now ${found.length}.`,
        scene: scene([el('polygon', 0, 0, 0, { points: f.before, fill: 'grey' }), ...holes(found)]),
      });
      return { found, steps: state.steps };
    },
    { found: punches, steps: [] },
  ).steps;

  return {
    rule: tag,
    stem: [...folds.map(foldPanel), final],
    columns: folds.length + 1,
    answer: sheet(answer),
    wrong: wrong.filter((w) => w.length > 0).map(sheet),
    explanation: steps,
  };
}

const RULES: [string, 1 | 2 | 3, number, number, boolean][] = [
  ['one-fold-two-holes', 1, 1, 2, false],
  ['two-folds-one-hole', 1, 2, 1, false],
  ['two-folds-two-holes', 2, 2, 2, false],
  ['diagonal-two-holes', 2, 1, 2, true],
  ['diagonal-second-fold', 2, 2, 1, true],
  ['three-folds-orth-one-hole', 3, 3, 1, false],
  ['three-folds-one-hole', 3, 3, 1, true],
  ['diagonal-two-folds-two-holes', 3, 2, 2, true],
];

export const FA_RULES: FigureRule[] = RULES.map(([tag, difficulty, folds, punches, diagonal]) => ({
  tag,
  difficulty,
  make: (r) => make(tag, folds, punches, diagonal, r),
}));

export function generateFA(seed: number, difficulty: 1 | 2 | 3): Question {
  return makeFigureQuestion('FA', FA_RULES, seed, difficulty, createRandom(seed));
}
