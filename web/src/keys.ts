export type KeyAction = { choose: number } | { next: true } | { ignore: true } | null;

/** A to E choose an option and Enter moves on. Browser shortcuts are left alone. */
export function keyAction(event: { key: string; ctrlKey: boolean; metaKey: boolean; altKey: boolean; repeat?: boolean }): KeyAction {
  if (event.ctrlKey || event.metaKey || event.altKey) return null;
  // A key held down repeats. Without this it would run through question after question.
  if (event.key === 'Enter') return event.repeat ? { ignore: true } : { next: true };
  const choose = event.key.length === 1 ? 'abcde'.indexOf(event.key.toLowerCase()) : -1;
  return choose >= 0 ? { choose } : null;
}
