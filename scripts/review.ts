/** Writes the Phase 4 human-check page: random bank questions and what was rejected. */
import { fileURLToPath } from 'node:url';
import { readFileSync, writeFileSync } from 'node:fs';
import { EXAM } from '../shared/exam';
import { createRandom } from '../shared/random';
import { renderScene } from '../shared/render-svg';
import type { Question } from '../shared/types';
import { readBank } from '../server/db';

const bank = readBank(fileURLToPath(new URL('../data/bank.db', import.meta.url)));
const seed = Number(process.argv[2] ?? 1);
const LETTERS = ['A', 'B', 'C', 'D', 'E'];
const LEVELS = { 1: 'easy', 2: 'medium', 3: 'hard' } as const;
const escape = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const boxed = (svg: string) => `<span class="box">${svg}</span>`;

function stem(q: Question) {
  if (q.stem.kind !== 'figures') return `<p class="stem">${escape(q.stem.text)}</p>`;
  const drawings = q.stem.scenes.map((s) => renderScene(s, 80));
  if (q.subtest !== 'FM') return `<div class="row">${drawings.map(boxed).join('')}</div>`;
  return `<div class="grid" style="grid-template-columns:repeat(${q.stem.columns},84px)">${[...drawings, '<b>?</b>'].map((d) => `<span class="cell">${d}</span>`).join('')}</div>`;
}

const render = (q: Question) => `
<article>
  <h3>${q.id} <span>${LEVELS[q.difficulty]} · ${q.pool}</span></h3>
  ${stem(q)}
  <div class="row">${q.options.map((o, i) => `<span class="option">${LETTERS[i]}. ${o.kind === 'text' ? escape(o.text) : boxed(renderScene(o.scene, 90))}</span>`).join('')}</div>
  <details><summary>Answer</summary><p><strong>${LETTERS[q.answerIndex]}</strong></p>
    ${q.explanation.map((s) => `<p>${escape(s.text)}</p>`).join('')}
  </details>
</article>`;

/** How many candidates were rejected for one subtest, by reason. */
function rejections(code: string) {
  const file = code === 'VC' || code === 'VA' ? 'verbal' : code;
  const entries = readFileSync(new URL(`../data/rejected/${file}.jsonl`, import.meta.url), 'utf8')
    .split('\n')
    .filter(Boolean)
    .map((line) => JSON.parse(line) as { reasons: string[]; draft?: { subtest: string } })
    .filter((e) => !e.draft || e.draft.subtest === code);
  const reasons = new Map<string, number>();
  for (const reason of entries.flatMap((e) => e.reasons)) {
    const kind = reason.replace(/".*"/, '…').replace(/\(.*\)/, '').replace(/:.*/, '').replace(/.*picks out.*/, 'a second rule picks another option').replace(/\d+/g, 'N');
    reasons.set(kind, (reasons.get(kind) ?? 0) + 1);
  }
  return { total: entries.length, reasons: [...reasons].sort((a, b) => b[1] - a[1]) };
}

const random = createRandom(seed);
const rows = EXAM.map(({ code, name }) => {
  const { total, reasons } = rejections(code);
  return `<tr><td>${name}</td><td>${bank.filter((q) => q.subtest === code).length}</td><td>${total}</td><td>${reasons.map(([r, n]) => `${escape(r)} (${n})`).join('; ')}</td></tr>`;
});
const sections = EXAM.map(
  ({ code, name }) => `<h2>${name}</h2>${random.shuffle(bank.filter((q) => q.subtest === code)).slice(0, 5).map(render).join('')}`,
);

writeFileSync(
  new URL('../docs/samples/bank-review.html', import.meta.url),
  `<!doctype html>
<html lang="en-GB"><head><meta charset="utf-8"><title>Question bank review</title>
<style>
  body { font: 16px/1.5 system-ui, sans-serif; max-width: 52rem; margin: 2rem auto; padding: 0 1rem; color: #111; background: #fff; }
  table { border-collapse: collapse; } td, th { border: 1px solid #999; padding: 4px 8px; vertical-align: top; text-align: left; }
  article { border-top: 1px solid #ccc; padding: .5rem 0; break-inside: avoid; }
  h3 span { font-weight: normal; color: #555; font-size: .85rem; }
  .row { display: flex; gap: 1.2rem; flex-wrap: wrap; align-items: center; margin: .4rem 0; }
  .box { display: inline-block; border: 1px solid #888; line-height: 0; }
  .grid { display: grid; } .cell { border: 1px solid #444; width: 84px; height: 84px; display: flex; align-items: center; justify-content: center; }
  .stem { font-size: 1.2rem; font-weight: 600; }
</style></head><body>
<h1>Question bank review</h1>
<p>${bank.length} questions. Five picked at random from each subtest (pick number ${seed}). This page includes a few locked mock questions, so keep it away from the student.</p>
<table><tr><th>Subtest</th><th>In bank</th><th>Rejected</th><th>Why</th></tr>${rows.join('')}</table>
${sections.join('')}
</body></html>
`,
);
console.log('docs/samples/bank-review.html written');
