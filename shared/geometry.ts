import type { Scene, SceneElement } from './types';

export type Point = [number, number];

const at = (e: SceneElement, radius: number, degrees: number): Point => {
  const a = ((degrees - 90) * Math.PI) / 180;
  return [e.x + radius * Math.cos(a), e.y + radius * Math.sin(a)];
};
const regular = (e: SceneElement, sides: number, offset = 0) =>
  Array.from({ length: sides }, (_, i) => at(e, e.size / 2, e.rotation + offset + (360 * i) / sides));

/** Shapes drawn from a fixed outline, in units of half the size, pointing up. */
const OUTLINES: Record<string, Point[]> = {
  arrow: [[0, -1], [0.8, -0.1], [0.35, -0.1], [0.35, 1], [-0.35, 1], [-0.35, -0.1], [-0.8, -0.1]],
  ell: [[-0.7, -1], [-0.1, -1], [-0.1, 0.4], [0.7, 0.4], [0.7, 1], [-0.7, 1]],
  flag: [[-0.6, -1], [0.8, -0.55], [-0.3, -0.1], [-0.3, 1], [-0.6, 1]],
};

/** Corner points of a shape; circles and lines return null. */
export function outline(e: SceneElement): Point[] | null {
  switch (e.shape) {
    case 'triangle': return regular(e, 3);
    case 'square': return regular(e, 4, 45);
    case 'diamond': return regular(e, 4);
    case 'pentagon': return regular(e, 5);
    case 'hexagon': return regular(e, 6);
    case 'star':
      return Array.from({ length: 10 }, (_, i) => at(e, i % 2 ? e.size / 5 : e.size / 2, e.rotation + 36 * i));
    case 'polygon': return e.points ?? [];
    case 'circle':
    case 'dot':
    case 'hole':
    case 'polyline': return null;
    default: {
      const shape = OUTLINES[e.shape];
      if (!shape) throw new Error(`Unknown shape: ${e.shape}`);
      const a = (e.rotation * Math.PI) / 180;
      const mirror = e.flip ? -1 : 1;
      return shape.map(([px, y]) => [px * mirror, y] as Point).map(([x, y]) => [
        e.x + (e.size / 2) * (x * Math.cos(a) - y * Math.sin(a)),
        e.y + (e.size / 2) * (x * Math.sin(a) + y * Math.cos(a)),
      ]);
    }
  }
}

const num = (n: number) => (Math.round(n * 10) / 10 || 0).toFixed(1);
const pointKey = ([x, y]: Point) => `${num(x)},${num(y)}`;

function elementKey(e: SceneElement): string {
  const style = `${e.fill === 'white' ? 'none' : e.fill}|${e.line}`;
  if (e.shape === 'polyline') {
    const points = (e.points ?? []).map(pointKey);
    const segments = points.slice(1).map((p, i) => [points[i]!, p].sort().join('-'));
    return `line:${segments.sort().join(';')}|${style}`;
  }
  const points = outline(e);
  if (!points) return `${e.shape}:${pointKey([e.x, e.y])},${num(e.size)}|${style}`;
  return `shape:${points.map(pointKey).sort().join(';')}|${style}`;
}

/** A key that is equal for two scenes exactly when they look the same. */
export const drawingKey = (scene: Scene) => scene.elements.map(elementKey).sort().join('/');
export const sameDrawing = (a: Scene, b: Scene) => drawingKey(a) === drawingKey(b);
