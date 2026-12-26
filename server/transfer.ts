import { PROGRESS_TABLES, type ProgressTable, type Row } from './db';
import { check } from './errors';

export const EXPORT_VERSION = 1;

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const isTextList = (v: unknown) => {
  try {
    const list: unknown = JSON.parse(String(v));
    return Array.isArray(list) && list.every((item) => typeof item === 'string' || typeof item === 'boolean');
  } catch {
    return false;
  }
};

/** Checks an exported file completely before anything is replaced. */
export function readImport(payload: unknown): Record<ProgressTable, Row[]> {
  check(isRecord(payload) && payload.version === EXPORT_VERSION, 'This is not a progress file this version can read.');
  const tables = {} as Record<ProgressTable, Row[]>;
  for (const [table, columns] of Object.entries(PROGRESS_TABLES)) {
    const rows = payload[table];
    check(Array.isArray(rows), `The file has no ${table} list.`);
    for (const row of rows) {
      check(isRecord(row), `A ${table} row is damaged.`);
      for (const [name, type] of Object.entries(columns)) {
        const value = row[name];
        const ok =
          (value === null && type.endsWith('?')) || (type.startsWith('int') ? Number.isSafeInteger(value) : typeof value === 'string');
        check(ok, `A ${table} row has a bad ${name}.`);
        if (name === 'questions' || name === 'repeats') check(isTextList(value), `A ${table} row has a bad ${name}.`);
      }
    }
    tables[table as ProgressTable] = rows as Row[];
  }

  const unique = (values: unknown[]) => new Set(values).size === values.length;
  const attempts = new Set(tables.attempts.map((r) => r.id));
  const sections = new Set(tables.attempt_sections.map((r) => r.id));
  check(unique([...tables.attempts.map((r) => r.id)]) && unique(tables.attempt_sections.map((r) => r.id)), 'The file repeats an id.');
  check(tables.attempt_sections.every((r) => attempts.has(r.attempt_id!)), 'A section belongs to no attempt.');
  check(tables.responses.every((r) => sections.has(r.section_id!)), 'An answer belongs to no section.');
  return tables;
}
