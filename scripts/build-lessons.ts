/**
 * npm run lessons:build  writes shared/lesson-examples.json: three worked examples per subtest,
 * none of them in the bank.
 */
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { readBank } from '../server/db';
import { SUBTEST_CODES } from '../shared/exam';
import type { Question } from '../shared/types';
import { LESSON_SEED, checkExample, judgeLessons } from './check-lessons';
import { SUBTESTS } from './generate/build';

const bank = readBank(fileURLToPath(new URL('../data/bank.db', import.meta.url)));
const inBank = new Set(bank.map((q) => q.signature));
const verbal = judgeLessons();
if (verbal.rejected.length) throw new Error(`Rejected verbal examples: ${JSON.stringify(verbal.rejected)}`);

/** A verbal example must not reuse the word pairing of a bank question. */
const words = (q: Question) => (q.stem.kind === 'words' ? q.stem.text.toLowerCase().split(/ · | → | : |\?/).filter(Boolean) : []);
for (const example of verbal.accepted) {
  const own = words(example);
  const twin = bank.find((q) => q.subtest === example.subtest && words(q).filter((w) => own.includes(w)).length >= 2);
  if (twin) throw new Error(`${example.id} is too like ${twin.id}`);
}

const examples = Object.fromEntries(
  SUBTEST_CODES.map((code) => {
    if (code === 'VC' || code === 'VA') return [code, verbal.accepted.filter((q) => q.subtest === code)];
    const chosen = ([1, 2, 3] as const).map((difficulty) => {
      for (let seed = LESSON_SEED + difficulty * 1000; ; seed++) {
        const question = { ...SUBTESTS[code].generate(seed, difficulty), id: `${code}-000${difficulty}` };
        if (!inBank.has(question.signature) && checkExample(question).length === 0) return question;
      }
    });
    return [code, chosen];
  }),
);
writeFileSync(new URL('../shared/lesson-examples.json', import.meta.url), `${JSON.stringify(examples)}\n`);
console.log('shared/lesson-examples.json written');
