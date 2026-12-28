import { createRandom, type Random } from '../../shared/random';
import type { Fill, Question } from '../../shared/types';
import { el, makeFigureQuestion, scene, type FigureRule } from './figure-common';

const PLAIN = ['circle', 'square', 'triangle', 'diamond', 'pentagon', 'star'] as const;
const TURNING = ['arrow', 'ell', 'flag'] as const;
const FILLS = ['none', 'grey', 'black', 'hatched'] as const;
const CORNERS: [number, number][] = [[15, 15], [85, 15], [85, 85], [15, 85]];

interface Cell {
  shape: string;
  fill: Fill;
  count: number;
  rotation: number;
  marker: number;
}
type Property = keyof Cell;

const LAYOUT: Record<number, [number, [number, number][]]> = {
  1: [50, [[50, 50]]],
  2: [30, [[33, 50], [67, 50]]],
  3: [28, [[50, 32], [31, 67], [69, 67]]],
};

const draw = (c: Cell) => {
  const [size, places] = LAYOUT[c.count]!;
  return scene([
    ...places.map(([x, y]) => el(c.shape, x, y, size, { fill: c.fill, rotation: c.rotation })),
    ...(c.marker >= 0 ? [el('dot', ...CORNERS[c.marker]!, 11, { fill: 'grey' })] : []),
  ]);
};

/** How one property changes over the grid. */
type Pattern = 'byRow' | 'byColumn' | 'latin' | 'turn' | 'step';

const WORDS: Record<Property, string> = { shape: 'shape', fill: 'shading', count: 'number of shapes', rotation: 'turn', marker: 'dot position' };

function values(r: Random, property: Property, pattern: Pattern, size: number, turning: boolean): ((row: number, column: number) => Cell[Property]) {
  if (pattern === 'turn') {
    const step = r.pick([90, -90]);
    const starts = Array.from({ length: size }, () => r.pick([0, 90, 180, 270]));
    return (row, col) => (((starts[row]! + step * col) % 360) + 360) % 360;
  }
  if (pattern === 'step') {
    // The corner dot moves round one place per column.
    const starts = r.shuffle([0, 1, 2, 3]);
    const step = r.pick([1, 3]);
    return (row, col) => (starts[row]! + step * col) % 4;
  }
  const pool: Cell[Property][] =
    property === 'shape' ? r.shuffle<string>(turning ? TURNING : PLAIN) : property === 'fill' ? r.shuffle(FILLS) : r.shuffle([1, 2, 3]);
  if (pattern === 'byRow') return (row) => pool[row]!;
  if (pattern === 'byColumn') return (_, col) => pool[col]!;
  const shift = r.pick([1, 2]);
  return (row, col) => pool[(col + shift * row) % 3]!;
}

interface Spec {
  size: 2 | 3;
  changes: Partial<Record<Property, Pattern>>;
}

function make(tag: string, { size, changes }: Spec, r: Random) {
  const turning = changes.rotation !== undefined;
  const fixed: Cell = {
    shape: turning ? r.pick(TURNING) : r.pick(PLAIN),
    fill: r.pick(['none', 'grey', 'black'] as const),
    count: 1,
    rotation: 0,
    marker: -1,
  };
  const makers = Object.entries(changes).map(([p, pattern]) => [p as Property, values(r, p as Property, pattern, size, turning)] as const);
  const cell = (row: number, col: number): Cell => {
    const c = { ...fixed } as Cell;
    for (const [property, value] of makers) Object.assign(c, { [property]: value(row, col) });
    return c;
  };
  const cells = Array.from({ length: size * size }, (_, i) => cell(Math.floor(i / size), i % size));
  const answer = cells.pop()!;

  // Wrong options get one property wrong (sometimes two), using values that look plausible.
  const alternatives: Record<Property, Cell[Property][]> = {
    // Shapes from the grid, so that no option can be dismissed at a glance.
    shape: turning ? [...TURNING] : new Set(cells.map((c) => c.shape)).size > 1 ? [...new Set(cells.map((c) => c.shape))] : [...PLAIN],
    fill: [...FILLS],
    count: [1, 2, 3],
    rotation: turning ? [90, 180, 270].map((d) => (answer.rotation + d) % 360) : [0],
    marker: answer.marker >= 0 ? [0, 1, 2, 3] : [-1],
  };
  const changed = Object.keys(changes) as Property[];
  const alter = (c: Cell, p: Property): Cell => {
    const others = alternatives[p].filter((v) => v !== c[p]);
    return others.length ? ({ ...c, [p]: r.pick(others.slice(0, 4)) } as Cell) : c;
  };
  // First, mistakes in exactly one property: these show whether every rule was noticed.
  const wrong = [
    ...r.shuffle(changed.map((p) => alter(answer, p))),
    ...r.shuffle([
      ...changed.map((p) => alter(answer, p)),
      ...changed.map((p, i) => alter(alter(answer, p), changed[(i + 1) % changed.length]!)),
      alter(alter(answer, 'shape'), 'fill'),
      alter(alter(answer, 'fill'), 'count'),
    ]),
  ];

  const describe = (p: Property) => {
    const pattern = changes[p]!;
    if (pattern === 'byRow') return `the ${WORDS[p]} stays the same along each row`;
    if (pattern === 'byColumn') return `the ${WORDS[p]} stays the same down each column`;
    if (pattern === 'latin') return `each row and column has each ${WORDS[p]} once`;
    if (pattern === 'step') return 'the dot moves round one corner at each step along a row';
    return 'the shape turns by the same amount at each step along a row';
  };
  return {
    rule: tag,
    stem: cells.map(draw),
    columns: size,
    answer: draw(answer),
    wrong: wrong.map(draw),
    explanation: [{ text: `Here ${changed.map(describe).join(', and ')}.` }],
  };
}

const SEGMENTS: [number, number][][] = [
  [[20, 50], [80, 50]], [[50, 20], [50, 80]], [[20, 20], [80, 80]], [[80, 20], [20, 80]],
  [[20, 25], [80, 25]], [[20, 75], [80, 75]], [[25, 20], [25, 80]], [[75, 20], [75, 80]],
];
const strokes = (lines: number[]) => scene(lines.map((i) => el('polyline', 0, 0, 0, { points: SEGMENTS[i]! })));

/** The third cell of each row holds the lines of the first two together. */
function addLines(tag: string, each: number, r: Random) {
  const rows = [0, 1, 2].map(() => {
    const lines = r.shuffle(SEGMENTS.map((_, i) => i));
    return [lines.slice(0, each), lines.slice(each, 2 * each)] as const;
  });
  const rowKeys = rows.map(([a, b]) => `${[...a].sort().join(',')}|${[...b].sort().join(',')}`);
  if (new Set(rowKeys).size < 3) return null;
  const cells = rows.flatMap(([a, b]) => [a, b, [...a, ...b]]);
  const answer = cells.pop()!;
  const [a, b] = rows[2]!;
  const spare = SEGMENTS.map((_, i) => i).filter((i) => !answer.includes(i));
  return {
    rule: tag,
    stem: cells.map(strokes),
    columns: 3,
    answer: strokes(answer),
    wrong: [
      strokes(answer.slice(1)),
      strokes([...answer, spare[0]!]),
      strokes([...answer.slice(1), spare[0]!]),
      strokes([...a]),
      strokes([...b]),
    ],
    explanation: [{ text: 'In each row, the third square has all the lines from the first two.' }],
  };
}

/** The right-hand cell is the left-hand one reflected. */
function reflection(tag: string, r: Random) {
  const [top, bottom] = r.shuffle(TURNING.filter((s) => s !== 'arrow'));
  const fill = r.pick(FILLS);
  const rotation = r.pick([0, 90, 180, 270]);
  const leftFlip = r.pick([false, true]);
  const shape = (name: string, flip: boolean, turn = rotation) =>
    scene([el(name, 50, 50, 60, { fill, flip, rotation: flip !== leftFlip ? (360 - turn) % 360 : turn })]);
  return {
    rule: tag,
    stem: [shape(top!, leftFlip), shape(top!, !leftFlip), shape(bottom!, leftFlip)],
    columns: 2,
    answer: shape(bottom!, !leftFlip),
    wrong: [
      shape(bottom!, leftFlip),
      shape(bottom!, leftFlip, (rotation + 180) % 360),
      shape(bottom!, !leftFlip, (rotation + 180) % 360),
      shape(top!, !leftFlip),
      shape(bottom!, leftFlip, (rotation + 90) % 360),
    ],
    explanation: [{ text: 'The right-hand square is a mirror image of the left-hand one.' }],
  };
}

const RULES: [string, 1 | 2 | 3, Spec][] = [
  ['shape-count', 1, { size: 3, changes: { shape: 'byRow', count: 'byColumn' } }],
  ['shape-fill', 1, { size: 3, changes: { shape: 'byRow', fill: 'byColumn' } }],
  ['two-by-two', 1, { size: 2, changes: { shape: 'byRow', fill: 'byColumn', count: 'byRow' } }],
  ['shape-count-fill', 2, { size: 3, changes: { shape: 'byRow', count: 'byColumn', fill: 'byColumn' } }],
  ['latin-count-fill', 2, { size: 3, changes: { shape: 'byRow', count: 'latin', fill: 'byColumn' } }],
  ['turn-fill', 2, { size: 3, changes: { rotation: 'turn', fill: 'byColumn', shape: 'byRow' } }],
  ['dot-fill', 2, { size: 3, changes: { marker: 'step', shape: 'byRow', fill: 'byColumn' } }],
  ['latin-shape-count', 3, { size: 3, changes: { shape: 'latin', count: 'latin', fill: 'byColumn' } }],
  ['turn-dot-fill', 3, { size: 3, changes: { rotation: 'turn', marker: 'step', fill: 'byColumn' } }],
  ['latin-dot', 3, { size: 3, changes: { shape: 'latin', fill: 'latin', marker: 'step' } }],
];

export const FM_RULES: FigureRule[] = [
  ...RULES.map(([tag, difficulty, spec]): FigureRule => ({ tag, difficulty, make: (r) => make(tag, spec, r) })),
  { tag: 'reflection', difficulty: 1, make: (r) => reflection('reflection', r) },
  { tag: 'add-single-lines', difficulty: 2, make: (r) => addLines('add-single-lines', 1, r) },
  { tag: 'add-line-pairs', difficulty: 3, make: (r) => addLines('add-line-pairs', 2, r) },
];

export function generateFM(seed: number, difficulty: 1 | 2 | 3): Question {
  return makeFigureQuestion('FM', FM_RULES, seed, difficulty, createRandom(seed));
}
