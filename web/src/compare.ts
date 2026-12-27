export type Verdict = 'right' | 'wrong' | 'unanswered';
const LETTERS = ['A', 'B', 'C', 'D', 'E'];

/** How one answer compares with the key, in words for the review screen. */
export function compare(choice: number | null, answerIndex: number): { state: Verdict; text: string } {
  if (choice === null) return { state: 'unanswered', text: `You did not answer. The correct answer is ${LETTERS[answerIndex]}.` };
  if (choice === answerIndex) return { state: 'right', text: `You chose ${LETTERS[choice]}, which is correct.` };
  return { state: 'wrong', text: `You chose ${LETTERS[choice]}. The correct answer is ${LETTERS[answerIndex]}.` };
}
