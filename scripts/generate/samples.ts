import { mkdirSync, writeFileSync } from 'node:fs';
import type { Question } from '../../shared/types';
import { buildAccepted } from './build';

const WANTED = { 1: 3, 2: 5, 3: 2 } as const;

/** Picks from a larger checked pool so that the reviewer sees as many rule types as possible. */
function sample(subtest: 'NA' | 'NS', firstSeed: number) {
  const { accepted } = buildAccepted(subtest, { 1: 30, 2: 30, 3: 30 }, firstSeed);
  const used = new Map<string, number>();
  const times = (q: Question) => used.get(q.ruleTags[0]!) ?? 0;
  const chosen: Question[] = [];
  for (const difficulty of [1, 2, 3] as const) {
    const pool = accepted.filter((q) => q.difficulty === difficulty);
    for (let i = 0; i < WANTED[difficulty]; i++) {
      const next = pool.reduce((best, q) => (times(q) < times(best) ? q : best));
      pool.splice(pool.indexOf(next), 1);
      used.set(next.ruleTags[0]!, times(next) + 1);
      chosen.push({ ...next, id: `${subtest}-${String(chosen.length + 1).padStart(4, '0')}` });
    }
  }
  return chosen;
}

const sets = [
  { title: 'Number Analogies', questions: sample('NA', 5000) },
  { title: 'Number Series', questions: sample('NS', 7000) },
];

const escape = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const LETTERS = ['A', 'B', 'C', 'D', 'E'];
const LEVELS = { 1: 'easy', 2: 'medium', 3: 'hard' } as const;

const render = (q: Question, n: number) => `
<article>
  <h3>${n}. <span>${q.id} · ${LEVELS[q.difficulty]}</span></h3>
  <p class="stem">${escape(q.stem.kind === 'numbers' ? q.stem.text : '')}</p>
  <ol>${q.options.map((o) => `<li>${o.kind === 'text' ? escape(o.text) : ''}</li>`).join('')}</ol>
  <details><summary>Answer</summary>
    <p><strong>${LETTERS[q.answerIndex]}</strong> (rule: ${q.ruleTags.join(', ')})</p>
    ${q.explanation.map((s) => `<p>${escape(s.text)}</p>`).join('')}
  </details>
</article>`;

const html = `<!doctype html>
<html lang="en-GB">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Phase 1 samples: number questions</title>
<style>
  body { font: 16px/1.5 system-ui, sans-serif; max-width: 42rem; margin: 2rem auto; padding: 0 1rem; color: #111; background: #fff; }
  article { border-top: 1px solid #ccc; padding: .5rem 0 1rem; break-inside: avoid; }
  h3 span { font-weight: normal; color: #555; font-size: .85rem; }
  .stem { font-size: 1.4rem; white-space: pre-wrap; }
  ol { list-style: upper-alpha; display: flex; gap: 2.5rem; padding-left: 1.5rem; flex-wrap: wrap; }
</style>
</head>
<body>
<h1>Phase 1 samples: number questions</h1>
<p>Work each one out before opening its answer. Check that only one option makes sense and that the level feels right.</p>
${sets.map((set) => `<h2>${set.title}</h2>${set.questions.map((q, i) => render(q, i + 1)).join('')}`).join('')}
</body>
</html>
`;

const dir = new URL('../../docs/samples/', import.meta.url);
mkdirSync(dir, { recursive: true });
writeFileSync(new URL('index.html', dir), html);
writeFileSync(new URL('number-samples.json', dir), `${JSON.stringify(sets.flatMap((s) => s.questions), null, 2)}\n`);
for (const set of sets) console.log(`${set.title}: ${set.questions.length} samples, ${new Set(set.questions.map((q) => q.ruleTags[0])).size} rule types`);
