import { useRef } from 'react';

/**
 * Ignores further clicks while the first is being dealt with, so that a double click cannot make
 * two of anything. It stays shut after success, because the screen is then about to change.
 */
export function useOnce() {
  const busy = useRef(false);
  return (action: () => Promise<unknown>, onError: (message: string) => void) => {
    if (busy.current) return;
    busy.current = true;
    action().catch((e: Error) => {
      busy.current = false;
      onError(e.message);
    });
  };
}
