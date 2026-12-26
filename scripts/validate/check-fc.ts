import type { Question, Scene } from '../../shared/types';

const SIDES: Record<string, number> = { circle: 0, triangle: 3, square: 4, diamond: 4, pentagon: 5, hexagon: 6, star: 10 };
type Features = Record<string, string | number | boolean>;

/** Every property of a figure that a student might notice, read from the drawing alone. */
function features(scene: Scene): Features {
  const dots = scene.elements.filter((e) => e.shape === 'dot').length;
  const [outer, inner] = scene.elements.filter((e) => e.shape !== 'dot').sort((a, b) => b.size - a.size);
  if (!outer) return {};
  const plain = (fill: string) => (fill === 'white' ? 'none' : fill);
  const sides = SIDES[outer.shape] ?? -1;
  const innerSides = inner ? (SIDES[inner.shape] ?? -1) : -1;
  const pair = inner && inner.x !== outer.x ? [outer, inner].sort((a, b) => a.x - b.x) : null;
  return {
    turn: ['arrow', 'ell', 'flag'].includes(outer.shape) ? ((outer.rotation % 360) + 360) % 360 : 'n/a',
    symmetrical: !['ell', 'flag'].includes(outer.shape),
    largerSide: !pair ? 'n/a' : pair[0]!.size === pair[1]!.size ? 'neither' : pair[0]!.size > pair[1]!.size ? 'left' : 'right',
    outerShape: outer.shape,
    outerFill: plain(outer.fill),
    outerCurved: outer.shape === 'circle',
    outerEvenSides: sides > 0 ? sides % 2 === 0 : 'n/a',
    line: outer.line,
    hasInner: Boolean(inner),
    innerShape: inner?.shape ?? 'none',
    innerFill: inner ? plain(inner.fill) : 'absent',
    innerCurved: inner?.shape === 'circle',
    innerMatchesOuter: inner?.shape === outer.shape,
    sameFill: inner ? plain(inner.fill) === plain(outer.fill) : false,
    innerSidesMinusOuter: innerSides > 0 && sides > 0 ? innerSides - sides : 'n/a',
    dots,
    dotsEven: dots % 2 === 0,
    dotsMinusSides: sides > 0 ? dots - sides : 'n/a',
  };
}

/** Empty means only the key follows what the three figures share. */
export function checkFC(question: Question): string[] {
  if (question.stem.kind !== 'figures' || question.stem.scenes.length !== 3) return ['stem must hold three figures'];
  const stem = question.stem.scenes.map(features);
  const options = question.options.map((o) => (o.kind === 'figure' ? features(o.scene) : {}));
  const key = question.answerIndex;

  const shared = Object.entries(stem[0]!).filter(([name, value]) => value !== 'n/a' && stem.every((f) => f[name] === value));
  const follows = (option: Features, rules: typeof shared) => rules.every(([name, value]) => option[name] === value);
  const errors: string[] = [];

  if (!follows(options[key]!, shared)) errors.push('the key does not share everything the three figures share');
  if (options.some((o, i) => i !== key && follows(o, shared))) errors.push('another option also shares everything');

  for (let i = 0; i < shared.length; i++) {
    for (let j = i; j < shared.length; j++) {
      const rules = i === j ? [shared[i]!] : [shared[i]!, shared[j]!];
      const fitting = options.flatMap((o, k) => (follows(o, rules) ? [k] : []));
      if (fitting.length === 1 && fitting[0] !== key) {
        errors.push(`${rules.map((r) => r.join('=')).join(' and ')} picks out another option`);
        return errors;
      }
    }
  }
  return errors;
}
