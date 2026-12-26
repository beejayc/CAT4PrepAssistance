/** All SQLite calls live here, because Node's module is still marked experimental. */
import { mkdirSync, rmSync } from 'node:fs';
import { dirname } from 'node:path';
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

/** Columns of every progress table. `?` marks a column that may be empty. */
export const PROGRESS_TABLES = {
  attempts: { id: 'int', type: 'text', mock: 'int?', timed: 'int', retake: 'int', feedback: 'text', created_at: 'int', completed_at: 'int?' },
  attempt_sections: { id: 'int', attempt_id: 'int', position: 'int', subtest: 'text', questions: 'text', repeats: 'text', started_at: 'int?', deadline_at: 'int?', submitted_at: 'int?' },
  responses: { section_id: 'int', signature: 'text', choice: 'int?', correct: 'int?', ms: 'int', answered_at: 'int' },
  seen: { signature: 'text', last_seen_at: 'int', times: 'int' },
  worksheets: { code: 'text', subtest: 'text', difficulty: 'text', questions: 'text', created_at: 'int' },
  lessons_read: { subtest: 'text', read_at: 'int' },
} as const;
export type ProgressTable = keyof typeof PROGRESS_TABLES;
export type Row = Record<string, string | number | null>;

const KEYS: Record<ProgressTable, string> = {
  attempts: 'PRIMARY KEY (id)',
  attempt_sections: 'PRIMARY KEY (id), UNIQUE (attempt_id, position)',
  responses: 'PRIMARY KEY (section_id, signature)',
  seen: 'PRIMARY KEY (signature)',
  worksheets: 'PRIMARY KEY (code)',
  lessons_read: 'PRIMARY KEY (subtest)',
};
const ORDER: Record<ProgressTable, string> = {
  attempts: 'id',
  attempt_sections: 'id',
  responses: 'section_id, signature',
  seen: 'signature',
  worksheets: 'code',
  lessons_read: 'subtest',
};

/** Opens (and if needed creates) the student's progress file. */
export function openProgress(path: string) {
  mkdirSync(dirname(path), { recursive: true });
  const db = new DatabaseSync(path);
  for (const [table, columns] of Object.entries(PROGRESS_TABLES)) {
    const definitions = Object.entries(columns).map(
      ([name, type]) => `${name} ${type.startsWith('int') ? 'INTEGER' : 'TEXT'}${type.endsWith('?') ? '' : ' NOT NULL'}`,
    );
    db.exec(`CREATE TABLE IF NOT EXISTS ${table} (${definitions.join(', ')}, ${KEYS[table as ProgressTable]})`);
  }

  const all = <T = Row>(sql: string, ...values: (string | number | null)[]) => db.prepare(sql).all(...values) as T[];
  const run = (sql: string, ...values: (string | number | null)[]) => db.prepare(sql).run(...values);
  const transaction = <T>(work: () => T): T => {
    db.exec('BEGIN');
    try {
      const result = work();
      db.exec('COMMIT');
      return result;
    } catch (error) {
      db.exec('ROLLBACK');
      throw error;
    }
  };

  return {
    all,
    run,
    transaction,
    dump: () =>
      Object.fromEntries(
        (Object.keys(PROGRESS_TABLES) as ProgressTable[]).map((t) => [t, all(`SELECT * FROM ${t} ORDER BY ${ORDER[t]}`).map((r) => ({ ...r }))]),
      ) as Record<ProgressTable, Row[]>,
    replace: (tables: Record<ProgressTable, Row[]>) =>
      transaction(() => {
        for (const [table, columns] of Object.entries(PROGRESS_TABLES)) {
          const names = Object.keys(columns);
          run(`DELETE FROM ${table}`);
          const insert = db.prepare(`INSERT INTO ${table} (${names.join(', ')}) VALUES (${names.map(() => '?').join(', ')})`);
          for (const row of tables[table as ProgressTable]) insert.run(...names.map((n) => row[n]!));
        }
      }),
    close: () => db.close(),
  };
}
export type Progress = ReturnType<typeof openProgress>;
