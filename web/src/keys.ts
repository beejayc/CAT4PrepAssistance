export type KeyAction = { choose: number } | { next: true } | null;

/** A to E choose an option and Enter moves on. Browser shortcuts are left alone. */
export function keyAction(event: { key: string; ctrlKey: boolean; metaKey: boolean; altKey: boolean }): KeyAction {
  if (event.ctrlKey || event.metaKey || event.altKey) return null;
  if (event.key === 'Enter') return { next: true };
  const choose = event.key.length === 1 ? 'abcde'.indexOf(event.key.toLowerCase()) : -1;
  return choose >= 0 ? { choose } : null;
}
