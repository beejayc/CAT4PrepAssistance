import { describe, expect, it } from 'vitest';
import { sameDrawing } from '../../shared/geometry';
import { renderScene } from '../../shared/render-svg';
import { el, path, scene } from './figure-fixtures';

describe('renderScene', () => {
  it('draws the supported fills and line styles', () => {
    const svg = renderScene(
      scene(
        el('square', 50, 50, 60, { fill: 'hatched' }),
        el('circle', 50, 50, 20, { fill: 'black' }),
        el('triangle', 20, 20, 16, { fill: 'grey', line: 'dashed' }),
        el('dot', 80, 10, 6, { fill: 'black' }),
        path([[0, 0], [10, 10]], { line: 'bold' }),
      ),
    );
    expect(svg).toMatchSnapshot();
    expect(svg).toContain('url(#hatch)');
    expect(svg).toContain('stroke-dasharray');
    expect(svg).not.toMatch(/(href|src)=/);
  });

  it('rejects an unknown shape', () => {
    expect(() => renderScene(scene(el('blob', 1, 1, 1)))).toThrow(/blob/);
  });
});

describe('sameDrawing', () => {
  it('sees through symmetry', () => {
    expect(sameDrawing(scene(el('square', 50, 50, 40)), scene(el('square', 50, 50, 40, { rotation: 90 })))).toBe(true);
    expect(sameDrawing(scene(el('circle', 5, 5, 4)), scene(el('circle', 5, 5, 4, { rotation: 45 })))).toBe(true);
    expect(sameDrawing(scene(el('arrow', 50, 50, 40)), scene(el('arrow', 50, 50, 40, { rotation: 90 })))).toBe(false);
  });

  it('ignores element order, line direction and white versus unfilled', () => {
    const a = scene(el('dot', 1, 1, 2), path([[0, 0], [9, 9]]), el('square', 5, 5, 4, { fill: 'white' }));
    const b = scene(el('square', 5, 5, 4), path([[9, 9], [0, 0]]), el('dot', 1, 1, 2));
    expect(sameDrawing(a, b)).toBe(true);
  });
});
