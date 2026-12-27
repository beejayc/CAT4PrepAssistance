import { describe, expect, it } from 'vitest';
import { compare } from '../../web/src/compare';

describe('comparing an answer with the key', () => {
  it('says so when the student was right', () => {
    expect(compare(1, 1)).toEqual({ state: 'right', text: 'You chose B, which is correct.' });
  });
  it('names both letters when the student was wrong', () => {
    expect(compare(0, 3)).toEqual({ state: 'wrong', text: 'You chose A. The correct answer is D.' });
  });
  it('says when nothing was chosen', () => {
    expect(compare(null, 4)).toEqual({ state: 'unanswered', text: 'You did not answer. The correct answer is E.' });
  });
});
