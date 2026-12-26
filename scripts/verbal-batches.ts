import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { judge, newHistory, type Draft, type RejectedDraft, type Verdict } from './validate/verbal';
import type { Question } from '../shared/types';

const root = new URL('../data/verbal/', import.meta.url);
const readJson = <T>(path: URL) => JSON.parse(readFileSync(path, 'utf8')) as T;

/** Every draft batch with its fixed shuffle seed and, once validated, its verdicts. */
export function batches() {
  return readdirSync(new URL('drafts/', root))
    .filter((name) => name.endsWith('.json'))
    .sort()
    .map((name) => {
      const verdictFile = new URL(`verdicts/${name}`, root);
      return {
        name,
        seed: [...name].reduce((seed, c) => (seed * 31 + c.charCodeAt(0)) % 1_000_003, 7),
        drafts: readJson<Draft[]>(new URL(`drafts/${name}`, root)),
        verdicts: existsSync(verdictFile) ? readJson<Verdict[]>(verdictFile) : [],
      };
    });
}

export function judgeAll() {
  const history = newHistory();
  const withdrawnFile = new URL('withdrawn.json', root);
  if (existsSync(withdrawnFile)) {
    for (const { id, reason } of readJson<{ id: string; reason: string }[]>(withdrawnFile)) history.withdrawn.set(id, reason);
  }
  const accepted: Question[] = [];
  const rejected: RejectedDraft[] = [];
  for (const batch of batches()) {
    const result = judge(batch.drafts, batch.verdicts, batch.seed, history);
    accepted.push(...result.accepted);
    rejected.push(...result.rejected);
  }
  return { accepted, rejected };
}
