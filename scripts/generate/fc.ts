import { drawingKey } from '../../shared/geometry';
import { createRandom, type Random } from '../../shared/random';
import type { Fill, LineStyle, Question, Scene } from '../../shared/types';
import { el, makeFigureQuestion, scene, type FigureRule } from './figure-common';

const SHAPES = ['triangle', 'square', 'pentagon', 'hexagon', 'circle'] as const;
const SIDES = { triangle: 3, square: 4, pentagon: 5, hexagon: 6, circle: 0 } as const;
type Shape = (typeof SHAPES)[number];

interface Figure {
  outer: Shape;
  outerFill: Fill;
  inner: Shape;
  innerFill: Fill;
  dots: number;
  line: LineStyle;
}

const draw = (f: Figure) =>
  scene([
    el(f.outer, 50, 57, 72, { fill: f.outerFill, line: f.line }),
    el(f.inner, 50, 57, 26, { fill: f.innerFill }),
    ...Array.from({ length: f.dots }, (_, i) => el('dot', 50 + (i - (f.dots - 1) / 2) * 11, 9, 7, { fill: 'black' })),
  ]);

/** One part of a rule: how to make a figure obey it, and how to make it break it. */
interface Clause {
  text: string;
  make: (f: Figure, r: Random) => Figure;
  break: (f: Figure, r: Random) => Figure;
}

const other = <T>(r: Random, items: readonly T[], not: T) => r.pick(items.filter((i) => i !== not));
const polygons = SHAPES.filter((s) => s !== 'circle');

const innerMatches: Clause = {
  text: 'the small shape is the same as the large one',
  make: (f) => ({ ...f, inner: f.outer }),
  break: (f, r) => ({ ...f, inner: other(r, SHAPES, f.outer) }),
};
const innerFill = (fill: Fill, word: string): Clause => ({
  text: `the small shape is ${word}`,
  make: (f) => ({ ...f, innerFill: fill }),
  break: (f, r) => ({ ...f, innerFill: other(r, ['white', 'black', 'grey', 'hatched'] as Fill[], fill) }),
});
const outerFill = (fill: Fill, word: string): Clause => ({
  text: `the large shape is ${word}`,
  make: (f) => ({ ...f, outerFill: fill }),
  break: (f, r) => ({ ...f, outerFill: other(r, ['none', 'grey', 'hatched'] as Fill[], fill) }),
});
const dashed: Clause = {
  text: 'the large shape has a dashed outline',
  make: (f) => ({ ...f, line: 'dashed' }),
  break: (f) => ({ ...f, line: 'solid' }),
};
const dotsFromSides = (offset: number, words: string): Clause => ({
  text: words,
  make: (f, r) => {
    const outer = f.outer === 'circle' ? r.pick(polygons) : f.outer;
    return { ...f, outer, dots: SIDES[outer] + offset };
  },
  break: (f, r) => {
    const delta = f.dots >= 7 ? -1 : f.dots <= 2 ? 1 : r.pick([1, -1]);
    return { ...f, dots: f.dots + delta };
  },
});
const oneFewerSide: Clause = {
  text: 'the small shape has one side fewer than the large one',
  make: (f, r) => {
    const outer = r.pick(['square', 'pentagon', 'hexagon'] as const);
    return { ...f, outer, inner: ({ square: 'triangle', pentagon: 'square', hexagon: 'pentagon' } as const)[outer] };
  },
  break: (f, r) => ({ ...f, inner: other(r, polygons, f.inner) }),
};

const RULES: [string, 1 | 2 | 3, Clause[]][] = [
  ['match-black', 1, [innerMatches, innerFill('black', 'black')]],
  ['match-white', 1, [innerMatches, innerFill('white', 'white')]],
  ['hatched-white', 1, [outerFill('hatched', 'striped'), innerFill('white', 'white')]],
  ['grey-black', 1, [outerFill('grey', 'grey'), innerFill('black', 'black')]],
  ['dots-equal-sides', 2, [dotsFromSides(0, 'there are as many dots as the large shape has sides')]],
  ['dots-one-more', 2, [dotsFromSides(1, 'there is one more dot than the large shape has sides')]],
  ['fewer-side', 2, [oneFewerSide, innerFill('grey', 'grey')]],
  ['dashed-match', 2, [dashed, innerMatches]],
  ['dots-and-fill', 3, [dotsFromSides(0, 'there are as many dots as the large shape has sides'), innerFill('black', 'black')]],
  ['dots-less-and-outer', 3, [dotsFromSides(-1, 'there is one dot fewer than the large shape has sides'), outerFill('hatched', 'striped')]],
  ['fewer-side-dashed', 3, [oneFewerSide, dashed]],
];

const TURNING = ['arrow', 'ell', 'flag'] as const;
const SYMMETRICAL = ['arrow', 'triangle', 'square', 'pentagon', 'hexagon', 'diamond', 'star'] as const;
const PLAIN = ['circle', 'square', 'triangle', 'diamond', 'pentagon', 'star'] as const;

const single = (shape: string, rotation: number, fill: Fill) => scene([el(shape, 50, 50, 68, { rotation, fill })]);
const fills = (r: Random) => r.pick(['none', 'grey', 'black', 'hatched'] as const);
const turn = (r: Random) => r.pick([0, 90, 180, 270]);

/** Three figures with one trait in common, the key, and figures that lack it. */
const drafted = (tag: string, stem: Scene[], answer: Scene, wrong: Scene[], words: string) => ({
  rule: tag,
  stem,
  columns: 3,
  answer,
  wrong,
  explanation: [{ text: `In all three figures, ${words}.` }, { text: 'Only one option does the same.' }],
});

// Arrows only: different shapes have no shared idea of which way is up.
const sameTurn: FigureRule = {
  tag: 'same-turn',
  difficulty: 1,
  make: (r) => {
    const way = r.pick([0, 45, 90, 135, 180, 225, 270, 315]);
    const order = r.shuffle(['none', 'grey', 'black', 'hatched'] as const);
    const stem = order.slice(0, 3).map((f) => single('arrow', way, f));
    const answer = single('arrow', way, order[3]!);
    const wrong = Array.from({ length: 10 }, () => single('arrow', (way + r.pick([45, 90, 180, 270, 315])) % 360, fills(r)));
    return drafted('same-turn', stem, answer, wrong, 'the arrow points the same way');
  },
};

const symmetry: FigureRule = {
  tag: 'symmetry',
  difficulty: 3,
  make: (r) => {
    const [a, b, c, d] = r.shuffle(SYMMETRICAL);
    const stem = [a!, b!, c!].map((s) => single(s, turn(r), fills(r)));
    const wrong = Array.from({ length: 10 }, () => single(r.pick(['ell', 'flag']), turn(r), fills(r)));
    return drafted('symmetry', stem, single(d!, turn(r), fills(r)), wrong, 'the shape has a line of symmetry');
  },
};

const bigger: FigureRule = {
  tag: 'larger-on-left',
  difficulty: 1,
  make: (r) => {
    const pair = (left: number, right: number) => {
      const [a, b] = r.shuffle(PLAIN);
      return scene([el(a!, 27, 50, left, { fill: fills(r) }), el(b!, 73, 50, right, { fill: fills(r) })]);
    };
    const stem = [pair(44, 24), pair(44, 24), pair(44, 24)];
    const answer = pair(44, 24);
    const stemKeys = stem.map(drawingKey);
    if (new Set(stemKeys).size < 3 || stemKeys.includes(drawingKey(answer))) return null;
    // Always clearly swapped: equal sizes of different shapes would not look equal.
    const wrong = Array.from({ length: 8 }, () => pair(24, 44));
    return drafted('larger-on-left', stem, answer, wrong, 'the shape on the left is larger than the one on the right');
  },
};

const CLAUSE_RULES: FigureRule[] = RULES.map(([tag, difficulty, clauses]) => ({
  tag,
  difficulty,
  make: (r) => {
    // Properties the rule does not fix vary between the three figures, so they are not mistaken for it.
    const base = (): Figure => ({
      outer: r.pick(SHAPES),
      outerFill: r.pick(['none', 'grey', 'hatched'] as const),
      inner: r.pick(SHAPES),
      innerFill: r.pick(['white', 'black', 'grey', 'hatched'] as const),
      dots: 0,
      line: 'solid',
    });
    const usesDots = tag.startsWith('dots');
    const obey = (f: Figure, skip = -1) =>
      clauses.reduce((g, c, i) => (i === skip ? g : c.make(g, r)), f);
    const stem = [obey(base()), obey(base()), obey(base())];
    if (new Set(stem.map((f) => f.outer)).size < 3) return null;
    // A shading that all three share by chance would look like part of the rule.
    const fixes = (word: RegExp) => clauses.some((c) => word.test(c.text));
    if (!fixes(/large shape is/) && new Set(stem.map((f) => f.outerFill)).size === 1) return null;
    if (!fixes(/small shape is (black|white|grey|striped)/) && new Set(stem.map((f) => f.innerFill)).size === 1) return null;

    const answer = obey(base());
    if (usesDots && answer.dots > 7) return null;
    const stemScenes = stem.map(draw);
    const answerScene = draw(answer);
    if (stemScenes.map(drawingKey).includes(drawingKey(answerScene))) return null;
    // Each wrong option obeys all parts of the rule but one.
    const wrong = Array.from({ length: 12 }, (_, n) => {
      const skip = n % clauses.length;
      return clauses[skip]!.break(obey(base()), r);
    });
    return {
      rule: tag,
      stem: stemScenes,
      columns: 3,
      answer: answerScene,
      wrong: wrong.map(draw),
      explanation: [
        { text: `In all three figures, ${clauses.map((c) => c.text).join(' and ')}.` },
        { text: 'Only one option does the same.' },
      ],
    };
  },
}));

export const FC_RULES: FigureRule[] = [...CLAUSE_RULES, sameTurn, symmetry, bigger];

export function generateFC(seed: number, difficulty: 1 | 2 | 3): Question {
  return makeFigureQuestion('FC', FC_RULES, seed, difficulty, createRandom(seed));
}
