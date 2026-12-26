import { describe, expect, it } from 'vitest';
import { sameDrawing } from '../../shared/geometry';
import { checkFC } from '../../scripts/validate/check-fc';
import { checkFM } from '../../scripts/validate/check-fm';
import { el, figureQuestion, path, scene } from './figure-fixtures';

describe('mirrored shapes', () => {
  it('are told apart from the originals', () => {
    expect(sameDrawing(scene(el('flag', 50, 50, 40)), scene(el('flag', 50, 50, 40, { flip: true })))).toBe(false);
    expect(sameDrawing(scene(el('arrow', 50, 50, 40)), scene(el('arrow', 50, 50, 40, { flip: true })))).toBe(true);
  });
});

describe('checkFC: turn, symmetry and size', () => {
  const one = (shape: string, rotation = 0, fill: 'none' | 'black' = 'none') => scene(el(shape, 50, 50, 60, { rotation, fill }));
  const pair = (a: string, b: string, left: number, right: number) => scene(el(a, 28, 50, left), el(b, 72, 50, right));

  it('accepts the only shape turned the same way', () => {
    const stem = [one('arrow', 90), one('ell', 90), one('flag', 90)];
    const options = [one('arrow', 180), one('ell', 90), one('flag', 270), one('arrow', 0), one('ell', 180)];
    // Option 1 repeats a stem shape but follows the rule.
    expect(checkFC(figureQuestion('FC', stem, options, 1))).toEqual([]);
    expect(checkFC(figureQuestion('FC', stem, [one('flag', 90), ...options.slice(1)], 1))).not.toEqual([]);
  });

  it('accepts the only symmetrical shape', () => {
    const stem = [one('arrow', 0), one('triangle'), one('pentagon', 0, 'black')];
    const options = [one('ell'), one('flag', 90), one('hexagon', 0, 'black'), one('ell', 180, 'black'), one('flag')];
    expect(checkFC(figureQuestion('FC', stem, options, 2))).toEqual([]);
    expect(checkFC(figureQuestion('FC', stem, options, 0))).not.toEqual([]);
  });

  it('accepts the only pair with the larger shape on the left', () => {
    const stem = [pair('circle', 'square', 44, 24), pair('triangle', 'star', 44, 24), pair('square', 'diamond', 44, 24)];
    const options = [pair('star', 'circle', 24, 44), pair('diamond', 'triangle', 44, 24), pair('circle', 'pentagon', 34, 34), pair('square', 'circle', 24, 44), pair('pentagon', 'star', 24, 44)];
    expect(checkFC(figureQuestion('FC', stem, options, 1))).toEqual([]);
    expect(checkFC(figureQuestion('FC', stem, options, 0))).not.toEqual([]);
  });
});

describe('checkFM: added lines', () => {
  const H = [[20, 50], [80, 50]] as [number, number][];
  const V = [[50, 20], [50, 80]] as [number, number][];
  const D = [[20, 20], [80, 80]] as [number, number][];
  const E = [[80, 20], [20, 80]] as [number, number][];
  const cell = (...lines: [number, number][][]) => scene(...lines.map((l) => path(l)));
  const stem = [cell(H), cell(V), cell(H, V), cell(D), cell(H), cell(D, H), cell(V), cell(E)];
  const options = [cell(V), cell(V, E), cell(E), cell(V, D), cell(H, V, E)];

  it('accepts the two cells added together', () => {
    expect(checkFM(figureQuestion('FM', stem, options, 1))).toEqual([]);
  });
  it('rejects a wrong key', () => {
    expect(checkFM(figureQuestion('FM', stem, options, 0))).not.toEqual([]);
  });
});

describe('checkFM: reflection', () => {
  const flag = (flip = false, rotation = 0, shape = 'flag') => scene(el(shape, 50, 50, 56, { flip, rotation }));
  const stem = [flag(false, 0), flag(true, 0), flag(false, 0, 'ell')];
  const options = [flag(false, 0, 'ell'), flag(true, 0, 'ell'), flag(false, 180, 'ell'), flag(true, 0), flag(false, 90, 'ell')];

  it('accepts the mirror image', () => {
    expect(checkFM(figureQuestion('FM', stem, options, 1, 2))).toEqual([]);
  });
  it('rejects a turned copy as the key', () => {
    expect(checkFM(figureQuestion('FM', stem, options, 2, 2))).not.toEqual([]);
  });
});
