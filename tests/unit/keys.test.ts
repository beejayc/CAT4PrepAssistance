import { describe, expect, it } from 'vitest';
import { keyAction } from '../../web/src/keys';

const key = (k: string, more: object = {}) => keyAction({ key: k, ctrlKey: false, metaKey: false, altKey: false, ...more });

describe('keyboard', () => {
  it('chooses an option with A to E, in either case', () => {
    expect(['a', 'B', 'c', 'D', 'e'].map((k) => key(k))).toEqual([0, 1, 2, 3, 4].map((choose) => ({ choose })));
  });
  it('moves on with Enter', () => {
    expect(key('Enter')).toEqual({ next: true });
  });
  it('leaves other keys and browser shortcuts alone', () => {
    expect([key('f'), key('1'), key('c', { ctrlKey: true }), key('a', { metaKey: true })]).toEqual([null, null, null, null]);
  });
});

describe('a held key', () => {
  it('does not move on again and again', () => {
    expect(key('Enter', { repeat: true })).toEqual({ ignore: true });
  });
});
