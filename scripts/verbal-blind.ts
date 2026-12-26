/** Writes the blind copy of each unvalidated batch into the given folder, outside the project. */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { blindCopy } from './validate/verbal';
import { batches } from './verbal-batches';

const folder = process.argv[2];
if (!folder) throw new Error('Usage: tsx scripts/verbal-blind.ts <folder>');
mkdirSync(folder, { recursive: true });
for (const batch of batches().filter((b) => b.verdicts.length === 0)) {
  writeFileSync(join(folder, batch.name), `${JSON.stringify(blindCopy(batch.drafts, batch.seed), null, 2)}\n`);
  console.log(`${batch.name}: ${batch.drafts.length} questions`);
}
