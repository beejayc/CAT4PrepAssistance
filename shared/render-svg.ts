import { outline, type Point } from './geometry';
import type { Scene, SceneElement } from './types';

const INK = '#111';
const FILLS = { none: 'none', white: '#fff', black: INK, grey: '#b4b4b4', hatched: 'url(#hatch)' } as const;
/** The striped fill. The app also adds it once at the top of the page; see web/src/main.tsx. */
export const HATCH =
  '<defs><pattern id="hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">' +
  `<rect width="6" height="6" fill="#fff"/><line x1="0" y1="0" x2="0" y2="6" stroke="${INK}" stroke-width="2"/></pattern></defs>`;

const list = (points: Point[]) => points.map(([x, y]) => `${+x.toFixed(2)},${+y.toFixed(2)}`).join(' ');

function draw(e: SceneElement): string {
  const width = e.line === 'bold' ? 5 : 2;
  const dash = e.line === 'dashed' ? ' stroke-dasharray="6 4"' : '';
  const style = `fill="${FILLS[e.fill]}" stroke="${INK}" stroke-width="${width}" stroke-linejoin="round"${dash}`;
  if (e.shape === 'polyline') {
    return `<polyline points="${list(e.points ?? [])}" ${style.replace(`fill="${FILLS[e.fill]}"`, 'fill="none"')} stroke-linecap="round"/>`;
  }
  const points = outline(e);
  if (points) return `<polygon points="${list(points)}" ${style}/>`;
  return `<circle cx="${e.x}" cy="${e.y}" r="${e.size / 2}" ${style}/>`;
}

/** Turns a scene into self-contained SVG. The only place figures are drawn. */
export function renderScene(scene: Scene, pixels = 100): string {
  const hatched = scene.elements.some((e) => e.fill === 'hatched');
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${scene.width} ${scene.height}" width="${pixels}" height="${pixels}">` +
    `${hatched ? HATCH : ''}${scene.elements.map(draw).join('')}</svg>`
  );
}
