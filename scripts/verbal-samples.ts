import { mkdirSync, writeFileSync } from 'node:fs';
import { getSubtest } from '../shared/exam';
import type { Question } from '../shared/types';
import { judgeAll } from './verbal-batches';

const WANTED = { 1: 3, 2: 5, 3: 2 } as const;
const LETTERS = ['A', 'B', 'C', 'D', 'E'];
const LEVELS = { 1: 'easy', 2: 'medium', 3: 'hard' } as const;
const PROMPTS = {
  VC: 'Which option belongs in the same group as the three words?',
  VA: 'Find the link between the first two words. Which option completes the second pair the same way?',
};

const { accepted, rejected } = judgeAll();
// Spread the picks across kinds of link so that the reviewer sees the range.
const used = new Map<string, number>();
const family = (q: Question) => q.ruleTags[0]!.split('-')[0]!;
const times = (q: Question) => used.get(family(q)) ?? 0;

const sets = (['VC', 'VA'] as const).map((code) => ({
  code,
  questions: ([1, 2, 3] as const).flatMap((difficulty) => {
    const pool = accepted.filter((q) => q.subtest === code && q.difficulty === difficulty);
    if (pool.length < WANTED[difficulty]) throw new Error(`Only ${pool.length} accepted ${code} at level ${difficulty}`);
    return Array.from({ length: WANTED[difficulty] }, () => {
      const next = pool.reduce((best, q) => (times(q) < times(best) ? q : best));
      pool.splice(pool.indexOf(next), 1);
      used.set(family(next), times(next) + 1);
      return next;
    });
  }),
}));

const escape = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const render = (q: Question, n: number) => `
<article>
  <h3>${n}. <span>${q.id} · ${LEVELS[q.difficulty]}</span></h3>
  <p class="stem">${escape(q.stem.kind === 'words' ? q.stem.text : '')}</p>
  <ol>${q.options.map((o) => `<li>${o.kind === 'text' ? escape(o.text) : ''}</li>`).join('')}</ol>
  <details><summary>Answer</summary>
    <p><strong>${LETTERS[q.answerIndex]}</strong> (link: ${escape(q.ruleTags.join(', '))})</p>
    ${q.explanation.map((s) => `<p>${escape(s.text)}</p>`).join('')}
  </details>
</article>`;

const html = `<!doctype html>
<html lang="en-GB">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Phase 3 samples: verbal questions</title>
<style>
  body { font: 16px/1.5 system-ui, sans-serif; max-width: 42rem; margin: 2rem auto; padding: 0 1rem; color: #111; background: #fff; }
  article { border-top: 1px solid #ccc; padding: .5rem 0 1rem; break-inside: avoid; }
  h3 span { font-weight: normal; color: #555; font-size: .85rem; }
  .stem { font-size: 1.25rem; font-weight: 600; }
  ol { list-style: upper-alpha; display: flex; gap: 2.5rem; padding-left: 1.5rem; flex-wrap: wrap; }
</style>
</head>
<body>
<h1>Phase 3 samples: verbal questions</h1>
<p>Work each one out before opening its answer. Check that only one option makes sense and that the words suit the student.</p>
${sets.map(({ code, questions }) => `<h2>${getSubtest(code).name}</h2><p>${PROMPTS[code]}</p>${questions.map((q, i) => render(q, i + 1)).join('')}`).join('')}
</body>
</html>
`;

const samples = new URL('../docs/samples/', import.meta.url);
writeFileSync(new URL('verbal.html', samples), html);
writeFileSync(new URL('verbal-samples.json', samples), `${JSON.stringify(sets.flatMap((s) => s.questions), null, 2)}\n`);
const rejects = new URL('../data/rejected/', import.meta.url);
mkdirSync(rejects, { recursive: true });
writeFileSync(new URL('verbal.jsonl', rejects), rejected.map((r) => `${JSON.stringify(r)}\n`).join(''));

for (const code of ['VC', 'VA']) {
  console.log(`${code}: ${accepted.filter((q) => q.subtest === code).length} accepted, ${rejected.filter((r) => r.draft.subtest === code).length} rejected`);
}
