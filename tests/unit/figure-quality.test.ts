import { describe, expect, it } from 'vitest';
import { buildAccepted } from '../../scripts/generate/build';

describe('figure quality', () => {
  it('draws recognition targets large and in the middle of their box', () => {
    for (const q of buildAccepted('FR', { 1: 20, 2: 20, 3: 20 }, 4000).accepted) {
      const points = q.stem.kind === 'figures' ? q.stem.scenes[0]!.elements.flatMap((e) => e.points ?? []) : [];
      for (const axis of [0, 1] as const) {
        const values = points.map((p) => p[axis]);
        const [min, max] = [Math.min(...values), Math.max(...values)];
        expect(max - min).toBeGreaterThanOrEqual(42);
        expect(min + max).toBe(100);
      }
    }
  });

  it('builds matrix options from shapes that are in the grid', () => {
    for (const q of buildAccepted('FM', { 1: 20, 2: 30, 3: 20 }, 4000).accepted) {
      if (q.stem.kind !== 'figures' || q.stem.columns !== 3) continue;
      const shapes = new Set(q.stem.scenes.flatMap((s) => s.elements.map((e) => e.shape)));
      if (shapes.size < 3 || /^(turn|add-|reflection)/.test(q.ruleTags[0]!)) continue;
      for (const o of q.options) {
        if (o.kind === 'figure') for (const e of o.scene.elements) expect(shapes).toContain(e.shape);
      }
    }
  });

  it('only uses a turning rule on shapes whose turn can be seen', () => {
    const turning = buildAccepted('FM', { 1: 5, 2: 60, 3: 40 }, 6000).accepted.filter((q) => q.ruleTags[0]!.startsWith('turn'));
    expect(turning.length).toBeGreaterThan(5);
    for (const q of turning) {
      const cells = q.stem.kind === 'figures' ? q.stem.scenes : [];
      for (const cell of cells) expect(['arrow', 'ell', 'flag', 'dot']).toEqual(expect.arrayContaining(cell.elements.map((e) => e.shape)));
      expect(new Set(cells.map((c) => c.elements[0]!.rotation)).size).toBeGreaterThan(1);
    }
  });

  it('gives the three classification figures no shading in common unless it is the rule', () => {
    for (const q of buildAccepted('FC', { 1: 40, 2: 40, 3: 40 }, 6000).accepted) {
      if (q.stem.kind !== 'figures' || ['same-turn', 'symmetry', 'larger-on-left'].includes(q.ruleTags[0]!)) continue;
      const words = q.explanation[0]!.text;
      const fills = (i: number) => new Set(q.stem.kind === 'figures' ? q.stem.scenes.map((s) => s.elements[i]!.fill) : []);
      if (!/large shape is (grey|striped)/.test(words)) expect(fills(0).size).toBeGreaterThan(1);
      if (!/small shape is (black|white|grey|striped)/.test(words)) expect(fills(1).size).toBeGreaterThan(1);
    }
  });
});

describe('matrix traps', () => {
  it('offers the right shape and shading turned the wrong way', () => {
    const turning = buildAccepted('FM', { 1: 5, 2: 60, 3: 40 }, 8000).accepted.filter((q) => q.ruleTags[0]!.startsWith('turn'));
    for (const q of turning) {
      const look = q.options.map((o) => (o.kind === 'figure' ? o.scene.elements.find((e) => e.shape !== 'dot')! : null)!);
      const key = look[q.answerIndex]!;
      expect(look.some((e) => e.shape === key.shape && e.fill === key.fill && e.rotation !== key.rotation)).toBe(true);
    }
  });
});
