import { SUBTEST_CODES } from './exam';
import { drawingKey } from './geometry';
import { POOLS, type Scene } from './types';

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);
const isText = (v: unknown): v is string => typeof v === 'string' && v.trim() !== '';
const isScene = (v: unknown): boolean =>
  isRecord(v) && Number(v.width) > 0 && Number(v.height) > 0 && Array.isArray(v.elements) && v.elements.length > 0;

/** A comparable form of an option, or null if the option is malformed. */
function optionKey(option: unknown): string | null {
  if (!isRecord(option)) return null;
  if (option.kind === 'text' && isText(option.text)) return `text:${option.text.trim().toLowerCase()}`;
  if (option.kind === 'figure' && isScene(option.scene)) {
    try {
      return `figure:${drawingKey(option.scene as Scene)}`;
    } catch {
      return null;
    }
  }
  return null;
}

function isStem(stem: unknown): boolean {
  if (!isRecord(stem)) return false;
  if (stem.kind === 'words' || stem.kind === 'numbers') return isText(stem.text);
  return (
    stem.kind === 'figures' &&
    Array.isArray(stem.scenes) &&
    stem.scenes.length > 0 &&
    stem.scenes.every(isScene) &&
    Number.isInteger(stem.columns) &&
    Number(stem.columns) > 0
  );
}

/**
 * Checks a question's structure and returns every problem found (empty means valid).
 * It does not prove the answer is right; the solvers in scripts/validate do that.
 */
export function validateQuestion(q: unknown): string[] {
  if (!isRecord(q)) return ['question must be an object'];
  const errors: string[] = [];
  const check = (ok: boolean, message: string) => {
    if (!ok) errors.push(message);
  };

  const knownSubtest = (SUBTEST_CODES as readonly unknown[]).includes(q.subtest);
  check(knownSubtest, 'subtest is unknown');
  check(typeof q.id === 'string' && new RegExp(`^${String(q.subtest)}-\\d{4}$`).test(q.id), 'id must look like NS-0001 and match the subtest');
  check(q.difficulty === 1 || q.difficulty === 2 || q.difficulty === 3, 'difficulty must be 1, 2 or 3');
  check(Array.isArray(q.ruleTags) && q.ruleTags.length > 0 && q.ruleTags.every(isText), 'ruleTags must list at least one rule');
  check(Number.isInteger(q.seed), 'seed must be a whole number');
  check(isStem(q.stem), 'stem is malformed');

  const options = Array.isArray(q.options) ? q.options : [];
  check(options.length === 5, 'there must be exactly 5 options');
  const keys = options.map(optionKey);
  check(!keys.includes(null), 'an option is empty or malformed');
  const validKeys = keys.filter((k) => k !== null);
  check(new Set(validKeys).size === validKeys.length, 'there are duplicate options');

  check(Number.isInteger(q.answerIndex) && Number(q.answerIndex) >= 0 && Number(q.answerIndex) <= 4, 'answerIndex must be 0 to 4');
  check(
    Array.isArray(q.explanation) &&
      q.explanation.length > 0 &&
      q.explanation.every((s) => isRecord(s) && isText(s.text) && (s.scene === undefined || isScene(s.scene))),
    'explanation needs at least one valid step',
  );
  check((POOLS as readonly unknown[]).includes(q.pool), 'pool is unknown');
  check(isText(q.signature), 'signature is missing');
  return errors;
}
