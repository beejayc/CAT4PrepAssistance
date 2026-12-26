import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = fileURLToPath(new URL('../../', import.meta.url));
const sources = (dir: string): string[] =>
  readdirSync(join(root, dir)).flatMap((name) => {
    const path = `${dir}/${name}`;
    return statSync(join(root, path)).isDirectory() ? sources(path) : /\.tsx?$/.test(name) ? [path] : [];
  });

describe('portability', () => {
  it('never turns a file URL into a path with .pathname, which breaks on Windows', () => {
    const bad = ['shared', 'scripts', 'server', 'web', 'tests'].flatMap(sources)
      .filter((file) => /import\.meta\.url\)\s*\.pathname/.test(readFileSync(join(root, file), 'utf8')));
    expect(bad).toEqual([]);
  });
});
