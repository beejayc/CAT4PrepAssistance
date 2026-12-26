import { tmpdir } from 'node:os';
import { join } from 'node:path';

export const DATA_FOLDER = join(tmpdir(), 'cat4-e2e');
export const CLOCK_FILE = 'clock-offset';
