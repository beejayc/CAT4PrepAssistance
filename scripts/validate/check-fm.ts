import { drawingKey, sameDrawing } from '../../shared/geometry';
import type { Question, Scene } from '../../shared/types';

const CORNERS = ['15,15', '85,15', '85,85', '15,85'];
const TURNING = ['arrow', 'ell', 'flag'];

/** What a student reads from one cell. */
function read(scene: Scene) {
  const main = scene.elements.filter((e) => e.shape !== 'dot');
  const marker = scene.elements.find((e) => e.shape === 'dot');
  const first = main[0];
  const uniform = main.every((e) => e.shape === first?.shape && e.fill === first.fill && e.rotation === first.rotation);
  if (!first || !uniform) return null;
  return {
    shape: first.shape,
    fill: first.fill === 'white' ? 'none' : first.fill,
    count: main.length,
    rotation: TURNING.includes(first.shape) ? ((first.rotation % 360) + 360) % 360 : 0,
    marker: marker ? CORNERS.indexOf(`${marker.x},${marker.y}`) : -1,
  };
}
type Cell = NonNullable<ReturnType<typeof read>>;
type Value = string | number;

const CYCLES: Partial<Record<keyof Cell, number>> = { rotation: 360, marker: 4 };
const same = (values: Value[]) => values.every((v) => v === values[0]);

/** Predictions for the last cell from one reading direction; `lines` are rows (or columns). */
function predict(lines: Value[][], cycle?: number): Value[] {
  const full = lines.slice(0, -1);
  const partial = lines.at(-1)!;
  const size = lines[0]!.length;
  const out: Value[] = [];

  // Constant along every line.
  if (full.every(same) && same(partial) && size > 2) out.push(partial[0]!);
  if (size === 2 && full.every(same)) out.push(partial[0]!);

  // Each line holds the same set of different values.
  if (size === 3) {
    const set = [...full[0]!].sort().join();
    if (new Set(full[0]!).size === 3 && full.every((l) => [...l].sort().join() === set)) {
      const missing = full[0]!.filter((v) => !partial.includes(v));
      if (missing.length === 1) out.push(missing[0]!);
    }
  }

  // The same step between neighbours in every line.
  const numeric = lines.flat().every((v) => typeof v === 'number' && v >= 0);
  if (numeric) {
    const wrap = (n: number) => (cycle ? ((n % cycle) + cycle) % cycle : n);
    const steps = lines.flatMap((l) => l.slice(1).map((v, i) => wrap((v as number) - (l[i] as number))));
    if (same(steps) && steps[0] !== 0) out.push(wrap((partial.at(-1) as number) + (steps[0] as number)));
  }
  return out;
}

const lineSet = (scene: Scene) => scene.elements.map((e) => drawingKey({ ...scene, elements: [e] })).sort();

/** Ways two line drawings can make a third. */
const COMBINE: [string, (a: string[], b: string[]) => string[]][] = [
  ['added together', (a, b) => [...new Set([...a, ...b])]],
  ['only the lines in both', (a, b) => a.filter((x) => b.includes(x))],
  ['only the lines in one', (a, b) => [...a.filter((x) => !b.includes(x)), ...b.filter((x) => !a.includes(x))]],
  ['the first less the second', (a, b) => a.filter((x) => !b.includes(x))],
];

function checkLines(cells: Scene[], options: Scene[], key: number): string[] {
  const text = (lines: string[]) => [...lines].sort().join(';');
  const sets = cells.map(lineSet);
  const predicted = new Set(
    COMBINE.filter(([, op]) => [0, 3].every((r) => text(op(sets[r]!, sets[r + 1]!)) === text(sets[r + 2]!)))
      .map(([, op]) => text(op(sets[6]!, sets[7]!))),
  );
  if (predicted.size === 0) return ['no rule found for the lines'];
  if (predicted.size > 1) return ['the lines can be read more than one way'];
  const matching = options.flatMap((o, i) => (predicted.has(text(lineSet(o))) ? [i] : []));
  return matching.length === 1 && matching[0] === key ? [] : ['the key is not the combined drawing'];
}

const mirrored = (scene: Scene): Scene => ({
  ...scene,
  elements: scene.elements.map((e) => ({ ...e, x: scene.width - e.x, flip: !e.flip, rotation: -e.rotation })),
});

/** A 2 x 2 grid read as "the right cell is the mirror image of the left". Null if it is not one. */
function checkMirror(cells: Scene[], options: Scene[], key: number): string[] | null {
  const [a, b, c] = cells as [Scene, Scene, Scene];
  if (sameDrawing(a, b) || !sameDrawing(mirrored(a), b)) return null;
  const matching = options.flatMap((o, i) => (sameDrawing(o, mirrored(c)) ? [i] : []));
  return matching.length === 1 && matching[0] === key ? [] : ['the key is not the mirror image'];
}

/** Empty means each property of the missing cell is forced, and it matches the key. */
export function checkFM(question: Question): string[] {
  if (question.stem.kind !== 'figures') return ['stem must hold figures'];
  const columns = question.stem.columns;
  const cells = question.stem.scenes.map(read);
  if (![2, 3].includes(columns) || cells.length !== columns * columns - 1) return ['grid size is wrong'];
  const scenes = question.stem.scenes;
  const optionScenes = question.options.flatMap((o) => (o.kind === 'figure' ? [o.scene] : []));
  if (columns === 3 && scenes.every((s) => s.elements.every((e) => e.shape === 'polyline'))) {
    return checkLines(scenes, optionScenes, question.answerIndex);
  }
  if (columns === 2) {
    const mirror = checkMirror(scenes, optionScenes, question.answerIndex);
    if (mirror) return mirror;
  }
  if (cells.includes(null)) return ['a cell cannot be read'];
  const key = question.options[question.answerIndex];
  const answer = key?.kind === 'figure' ? read(key.scene) : null;
  if (!answer) return ['the key cannot be read'];

  const errors: string[] = [];
  for (const name of Object.keys(answer) as (keyof Cell)[]) {
    const values = (cells as Cell[]).map((c) => c[name]);
    const rows = Array.from({ length: columns }, (_, r) => values.slice(r * columns, (r + 1) * columns));
    const cols = Array.from({ length: columns }, (_, c) => values.filter((_, i) => i % columns === c));
    const predicted = [...new Set([...predict(rows, CYCLES[name]), ...predict(cols, CYCLES[name])])];
    if (predicted.length === 0) errors.push(`no rule found for ${name}`);
    else if (predicted.length > 1) errors.push(`${name} can be read more than one way`);
    else if (predicted[0] !== answer[name]) errors.push(`the key has the wrong ${name}`);
  }
  return errors;
}
