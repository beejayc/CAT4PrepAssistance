import { describe, expect, it } from 'vitest';
import type { Fill, Scene } from '../../shared/types';
import { checkFC } from '../../scripts/validate/check-fc';
import { checkFM } from '../../scripts/validate/check-fm';
import { checkFA } from '../../scripts/validate/check-fa';
import { checkFR } from '../../scripts/validate/check-fr';
import { el, figureQuestion, path, polygon, scene } from './figure-fixtures';

describe('checkFC', () => {
  const fig = (outer: string, inner: string, innerFill: Fill = 'black') =>
    scene(el(outer, 50, 55, 60), el(inner, 50, 55, 24, { fill: innerFill }));
  // Rule: the inner shape matches the outer one and is black.
  const stem = [fig('square', 'square'), fig('triangle', 'triangle'), fig('pentagon', 'pentagon')];
  const options = [fig('hexagon', 'square'), fig('circle', 'circle', 'white'), fig('hexagon', 'hexagon'), fig('square', 'circle'), fig('triangle', 'circle', 'white')];

  it('accepts the only figure that follows the rule', () => {
    expect(checkFC(figureQuestion('FC', stem, options, 2))).toEqual([]);
  });
  it('rejects a wrong key', () => {
    expect(checkFC(figureQuestion('FC', stem, options, 0))).not.toEqual([]);
  });
  it('rejects two options that both follow the rule', () => {
    const twice = [fig('diamond', 'diamond'), ...options.slice(1)];
    expect(checkFC(figureQuestion('FC', stem, twice, 2)).join()).toMatch(/also/);
  });
  it('rejects when a second shared rule picks out another option', () => {
    // All three stems also have a solid outline; only the key is dashed, and option 0 is the other reading.
    const dashed = (s: Scene): Scene => ({ ...s, elements: s.elements.map((e) => ({ ...e, line: 'dashed' as const })) });
    const rigged = [options[0]!, dashed(options[1]!), dashed(options[2]!), dashed(options[3]!), dashed(options[4]!)];
    expect(checkFC(figureQuestion('FC', stem, rigged, 2))).not.toEqual([]);
  });
});

describe('checkFM', () => {
  const cell = (shape: string, count: number, fill: Fill = 'none', rotation = 0) =>
    scene(...Array.from({ length: count }, (_, i) => el(shape, 25 + 25 * i, 50, 20, { fill, rotation })));
  // Rows choose the shape; columns choose the count.
  const stem = ['circle', 'square', 'triangle'].flatMap((s) => [1, 2, 3].map((n) => cell(s, n))).slice(0, 8);
  const options = [cell('triangle', 2), cell('triangle', 3), cell('square', 3), cell('circle', 3), cell('triangle', 1)];

  it('accepts the predicted cell', () => {
    expect(checkFM(figureQuestion('FM', stem, options, 1))).toEqual([]);
  });
  it('rejects a wrong key', () => {
    expect(checkFM(figureQuestion('FM', stem, options, 0)).join()).toMatch(/count/);
  });
  it('rejects a grid with no consistent rule', () => {
    const broken = [cell('square', 2), ...stem.slice(1)];
    expect(checkFM(figureQuestion('FM', broken, options, 1))).not.toEqual([]);
  });
  it('reads a 2x2 grid by rows and by columns', () => {
    // Across the top row the arrow turns 90 degrees; down the first column it turns 180.
    const a = (r: number) => cell('arrow', 1, 'none', r);
    const q = figureQuestion('FM', [a(0), a(90), a(180)], [a(270), a(0), a(90), a(180), cell('arrow', 2)], 0, 2);
    expect(checkFM(q)).toEqual([]);
    const twoWays = figureQuestion('FM', [a(0), a(0), a(90)], [a(90), a(0), a(180), a(270), cell('arrow', 2)], 0, 2);
    expect(checkFM(twoWays)).toEqual([]);
    const clash = figureQuestion('FM', [cell('circle', 1), cell('circle', 1), cell('square', 1)], [cell('square', 1), cell('circle', 1), cell('circle', 2), cell('square', 2), cell('star', 1)], 1, 2);
    expect(checkFM(clash)).not.toEqual([]);
  });
});

describe('checkFA', () => {
  const full: [number, number][] = [[0, 0], [100, 0], [100, 100], [0, 100]];
  const right: [number, number][] = [[50, 0], [100, 0], [100, 100], [50, 100]];
  const hole = (x: number, y: number) => el('hole', x, y, 8, { fill: 'white' });
  const sheet = (...holes: [number, number][]) => scene(polygon(full), ...holes.map(([x, y]) => hole(x, y)));
  // Fold the left half over to the right, then punch once.
  const stem = [
    scene(polygon(full, { fill: 'grey' }), path([[50, 0], [50, 100]], { line: 'dashed' }), path([[25, 50], [75, 50]], { line: 'bold' })),
    scene(polygon(right, { fill: 'grey' }), hole(68.75, 18.75)),
  ];
  const options = [sheet([68.75, 18.75]), sheet([31.25, 18.75], [68.75, 18.75]), sheet([18.75, 18.75], [68.75, 18.75]), sheet([68.75, 18.75], [68.75, 81.25]), sheet([31.25, 81.25], [68.75, 18.75])];

  it('accepts the unfolded sheet', () => {
    expect(checkFA(figureQuestion('FA', stem, options, 1))).toEqual([]);
  });
  it('rejects a wrong key', () => {
    expect(checkFA(figureQuestion('FA', stem, options, 2))).not.toEqual([]);
  });
  it('rejects a second correct option', () => {
    const twice = [sheet([68.75, 18.75], [31.25, 18.75]), ...options.slice(1)];
    expect(checkFA(figureQuestion('FA', stem, twice, 1))).not.toEqual([]);
  });
});

describe('checkFR', () => {
  const at = (u: number) => 8 + 14 * u;
  const line = (...points: [number, number][]) => path(points.map(([x, y]) => [at(x), at(y)] as [number, number]));
  const target = scene(line([0, 0], [0, 2], [2, 2]));
  const box = line([0, 0], [6, 0], [6, 6], [0, 6], [0, 0]);
  // The key hides the L inside longer lines.
  const key = scene(box, line([2, 0], [2, 6]), line([0, 4], [6, 4]));
  const mirrored = scene(line([3, 1], [3, 3], [1, 3]));

  it('accepts the only drawing that hides the target', () => {
    expect(checkFR(figureQuestion('FR', [target], [mirrored, key, scene(line([0, 0], [6, 6])), scene(line([1, 1], [5, 5])), scene(line([0, 3], [6, 3]))], 1))).toEqual([]);
  });
  it('rejects a second drawing that hides it', () => {
    // A boxed drawing contains the L in its bottom-left corner.
    expect(checkFR(figureQuestion('FR', [target], [mirrored, key, scene(line([0, 0], [6, 6])), scene(box), scene(line([1, 1], [5, 5]))], 1))).not.toEqual([]);
  });
  it('rejects a key that does not contain it', () => {
    expect(checkFR(figureQuestion('FR', [target], [mirrored, key, scene(line([1, 1], [5, 5])), scene(line([0, 3], [6, 3])), scene(line([3, 0], [3, 6]))], 0))).not.toEqual([]);
  });
  it('finds a target placed off the grid', () => {
    const offGrid = scene(line([0, 0.5], [0, 6]), line([0, 2.5], [6, 2.5]));
    expect(checkFR(figureQuestion('FR', [target], [mirrored, key, offGrid, scene(line([1, 1], [5, 5])), scene(line([0, 3], [6, 3]))], 1))).not.toEqual([]);
  });
});
