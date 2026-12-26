import { writeFileSync } from 'node:fs';
import { getSubtest } from '../../shared/exam';
import { renderScene } from '../../shared/render-svg';
import type { Question } from '../../shared/types';
import { SUBTESTS, buildAccepted } from './build';

const WANTED = { 1: 3, 2: 5, 3: 2 } as const;
const CODES = ['FC', 'FM', 'FA', 'FR'] as const;
const LETTERS = ['A', 'B', 'C', 'D', 'E'];
const LEVELS = { 1: 'easy', 2: 'medium', 3: 'hard' } as const;

/** Picks from a larger checked pool so that the reviewer sees as many rule types as possible. */
function sample(code: (typeof CODES)[number], firstSeed: number) {
  const { accepted } = buildAccepted(code, { 1: 20, 2: 20, 3: 20 }, firstSeed);
  const used = new Map<string, number>();
  const times = (q: Question) => used.get(q.ruleTags[0]!) ?? 0;
  const chosen: Question[] = [];
  for (const difficulty of [1, 2, 3] as const) {
    const pool = accepted.filter((q) => q.difficulty === difficulty);
    for (let i = 0; i < WANTED[difficulty]; i++) {
      const next = pool.reduce((best, q) => (times(q) < times(best) ? q : best));
      pool.splice(pool.indexOf(next), 1);
      used.set(next.ruleTags[0]!, times(next) + 1);
      chosen.push({ ...next, id: `${code}-${String(chosen.length + 1).padStart(4, '0')}` });
    }
  }
  return chosen;
}

const PROMPTS = {
  FC: 'The three figures share a rule. Which option follows it too?',
  FM: 'Which option belongs in the empty square?',
  FA: 'The sheet is folded as shown, then punched. What does it look like opened out?',
  FR: 'Which drawing hides the shape, the same size and the same way up?',
};

const boxed = (svg: string) => `<span class="box">${svg}</span>`;

function stem(q: Question) {
  if (q.stem.kind !== 'figures') return '';
  if (q.subtest === 'FM') {
    const cells = [...q.stem.scenes.map((s) => renderScene(s, 80)), '<b>?</b>'];
    return `<div class="grid" style="grid-template-columns:repeat(${q.stem.columns},84px)">${cells.map((c) => `<span class="cell">${c}</span>`).join('')}</div>`;
  }
  return `<div class="row">${q.stem.scenes.map((s) => boxed(renderScene(s, 90))).join('')}</div>`;
}

const render = (q: Question, n: number) => `
<article>
  <h3>${n}. <span>${q.id} · ${LEVELS[q.difficulty]}</span></h3>
  ${stem(q)}
  <div class="row options">${q.options.map((o, i) => `<figure>${boxed(o.kind === 'figure' ? renderScene(o.scene, 100) : '')}<figcaption>${LETTERS[i]}</figcaption></figure>`).join('')}</div>
  <details><summary>Answer</summary>
    <p><strong>${LETTERS[q.answerIndex]}</strong> (rule: ${q.ruleTags.join(', ')})</p>
    ${q.explanation.map((s) => `<p>${s.text}</p>${s.scene ? boxed(renderScene(s.scene, 110)) : ''}`).join('')}
  </details>
</article>`;

const sets = CODES.map((code, i) => ({ code, questions: sample(code, 11000 + i * 1000) }));
/** One question for each rule type that the ten samples had no room for. */
const extras = sets.flatMap(({ code, questions }, i) => {
  const shown = new Set(questions.map((q) => q.ruleTags[0]));
  const { accepted } = buildAccepted(code, { 1: 40, 2: 60, 3: 40 }, 20000 + i * 1000);
  return SUBTESTS[code].rules
    .filter((tag) => !shown.has(tag))
    .map((tag, n) => ({ ...accepted.find((q) => q.ruleTags[0] === tag)!, id: `${code}-X${n + 1}` }));
});

const html = `<!doctype html>
<html lang="en-GB">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Phase 2 samples: figure questions</title>
<style>
  body { font: 16px/1.5 system-ui, sans-serif; max-width: 48rem; margin: 2rem auto; padding: 0 1rem; color: #111; background: #fff; }
  article { border-top: 1px solid #ccc; padding: .5rem 0 1rem; break-inside: avoid; }
  h3 span { font-weight: normal; color: #555; font-size: .85rem; }
  .row { display: flex; gap: .6rem; flex-wrap: wrap; align-items: center; margin: .5rem 0; }
  .box { display: inline-block; border: 1px solid #888; border-radius: 4px; padding: 2px; line-height: 0; }
  .grid { display: grid; margin: .5rem 0; }
  .cell { border: 1px solid #444; width: 84px; height: 84px; display: flex; align-items: center; justify-content: center; font-size: 2rem; }
  figure { margin: 0; text-align: center; }
  svg { print-color-adjust: exact; -webkit-print-color-adjust: exact; }
</style>
</head>
<body>
<h1>Phase 2 samples: figure questions</h1>
<p>Work each one out before opening its answer. Also print this page to check the figures in black and white.</p>
${sets.map(({ code, questions }) => `<h2>${getSubtest(code).name}</h2><p>${PROMPTS[code]}</p>${questions.map((q, i) => render(q, i + 1)).join('')}`).join('')}
<h2>Other rule types</h2>
<p>One example of each rule that did not fit into the ten above.</p>
${extras.map((q, i) => `<h4>${getSubtest(q.subtest).name}: ${PROMPTS[q.subtest as (typeof CODES)[number]]}</h4>${render(q, i + 1)}`).join('')}
</body>
</html>
`;

const dir = new URL('../../docs/samples/', import.meta.url);
writeFileSync(new URL('figures.html', dir), html);
writeFileSync(new URL('figure-samples.json', dir), `${JSON.stringify(sets.flatMap((s) => s.questions))}\n`);
for (const s of sets) console.log(`${s.code}: ${s.questions.length} samples, ${new Set(s.questions.map((q) => q.ruleTags[0])).size} rule types`);
