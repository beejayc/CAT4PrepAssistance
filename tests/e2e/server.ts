/** Starts the built app on its own port with an empty progress file. */
import { rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const folder = join(tmpdir(), 'cat4-e2e');
rmSync(folder, { recursive: true, force: true });
Object.assign(process.env, { DATA_FOLDER: folder, PORT: '4599', NO_OPEN: '1' });
await import('../../server/index');
