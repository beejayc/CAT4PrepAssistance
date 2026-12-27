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

/**
 * Windows ignores capitals in file names, so `./Review` could load review.ts in place of
 * Review.tsx. Names in one folder must differ by more than capitals and extension.
 */
describe('file names', () => {
  it('do not clash on Windows', () => {
    const root = fileURLToPath(new URL('../../', import.meta.url));
    const clashes = ['web/src', 'shared', 'server', 'scripts', 'tests'].flatMap((folder) => {
      const seen = new Map<string, string>();
      return (readdirSync(join(root, folder), { recursive: true }) as string[])
        .filter((file) => /\.(tsx?|jsx?)$/.test(file))
        .flatMap((file) => {
          const key = file.replace(/\.[^.]+$/, '').toLowerCase();
          const other = seen.get(key);
          seen.set(key, file);
          return other ? [`${folder}: ${other} and ${file}`] : [];
        });
    });
    expect(clashes).toEqual([]);
  });
});
