/** All SQLite calls live here, because Node's module is still marked experimental. */
import { rmSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import type { Question } from '../shared/types';

/** Writes the question bank from scratch. */
export function writeBank(path: string, questions: Question[]): void {
  rmSync(path, { force: true });
  const db = new DatabaseSync(path);
  db.exec(`
    CREATE TABLE questions (
      id TEXT PRIMARY KEY,
      subtest TEXT NOT NULL,
      difficulty INTEGER NOT NULL,
      pool TEXT NOT NULL,
      position INTEGER NOT NULL,
      data TEXT NOT NULL
    );
    CREATE INDEX questions_by_pool ON questions (subtest, pool, difficulty);
    BEGIN;
  `);
  const insert = db.prepare('INSERT INTO questions VALUES (?, ?, ?, ?, ?, ?)');
  questions.forEach((q, i) => insert.run(q.id, q.subtest, q.difficulty, q.pool, i, JSON.stringify(q)));
  db.exec('COMMIT');
  db.close();
}

export function readBank(path: string): Question[] {
  const db = new DatabaseSync(path, { readOnly: true });
  const rows = db.prepare('SELECT data FROM questions ORDER BY position').all() as { data: string }[];
  db.close();
  return rows.map((row) => JSON.parse(row.data) as Question);
}
