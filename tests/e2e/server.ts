/** Starts the built app on its own port with an empty progress file and a clock that tests can move on. */
import { readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { CLOCK_FILE, DATA_FOLDER } from './paths';

rmSync(DATA_FOLDER, { recursive: true, force: true });
const realNow = Date.now.bind(Date);
Date.now = () => {
  try {
    return realNow() + Number(readFileSync(join(DATA_FOLDER, CLOCK_FILE), 'utf8'));
  } catch {
    return realNow();
  }
};
Object.assign(process.env, { DATA_FOLDER, PORT: '4599', NO_OPEN: '1' });
await import('../../server/index');
