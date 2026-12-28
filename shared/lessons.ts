import type { SubtestCode } from './exam';
import examples from './lesson-examples.json';
import type { Question } from './types';

export interface Lesson {
  subtest: SubtestCode;
  howItWorks: string[];
  commonRules: string[];
  strategy: string[];
  examples: Question[];
}

const lesson = (subtest: SubtestCode, howItWorks: string[], commonRules: string[], strategy: string[]): Lesson => ({
  subtest,
  howItWorks,
  commonRules,
  strategy,
  examples: examples[subtest] as unknown as Question[],
});

/** CAT4 Level E (Year 8 / US Grade 7) lessons and worked examples, in exam order. */
export const LESSONS: readonly Lesson[] = [
  lesson(
    'FC',
    [
      'Three figures belong together because they share a rule. Choose the one option out of five that follows the same rule.',
      'In the CAT4 Level E test there are 24 questions in 10 minutes — about 25 seconds each.',
    ],
    [
      'Counting: the number of sides, or of dots, matches or differs by a fixed amount.',
      'Shading: the inner and outer shapes are shaded alike, or one is always black, white, grey or striped.',
      'Lines: an outline is solid, dashed or bold.',
      'Position: the larger shape is always on the same side.',
      'Turning and symmetry: the figures are turned the same way, or all have a line of symmetry.',
      'Harder questions use two of these rules at once.',
    ],
    [
      'List what all three figures share before looking at the options.',
      'Ignore anything that differs between the three: it cannot be part of the rule.',
      'Check every option against every shared feature. A trap usually has one feature right and one wrong.',
    ],
  ),
  lesson(
    'FM',
    [
      'The figures sit in a 2×2 or 3×3 grid with one space missing. Find how they change along the rows and down the columns, then choose the figure from five options that completes the grid.',
      'In the test there are 24 questions in 10 minutes — about 25 seconds each.',
    ],
    [
      'Shape, shading or the number of shapes stays the same along a row, or down a column.',
      'Each row holds the same three shapes, shadings or counts in a different order.',
      'A figure turns or is reflected by the same amount at each step.',
      'Lines or dots are added at each step.',
      'Often two or three of these happen at the same time.',
    ],
    [
      'Follow one feature at a time: shape first, then shading, then number, then direction.',
      'Check your rule on a complete row before using it on the row with the gap.',
      'Use the columns as a second check.',
    ],
  ),
  lesson(
    'VC',
    [
      'Three words belong to one group. Choose the one word out of five that belongs to the same group.',
      'In the test there are 24 questions in 8 minutes — about 20 seconds each.',
    ],
    [
      'Kinds of one thing, such as tools, birds or buildings.',
      'Words with nearly the same meaning, or verbs and adjectives describing a similar action or quality.',
      'A shared use or job.',
      'A shared feature, such as what something is made of or where it is found.',
    ],
    [
      'Say the link in a short sentence: "All of these are …".',
      'Make the sentence as narrow as you can. "Animals" is too wide if all three are birds of prey.',
      'Do not pick a word only because it is on the same topic.',
    ],
  ),
  lesson(
    'VA',
    [
      'The first two words are linked in some way. Find the word from five options that is linked to the third word in the same way.',
      'In the test there are 24 questions in 8 minutes — about 20 seconds each.',
    ],
    [
      'Same or opposite meaning.',
      'A stronger or weaker degree of the same thing.',
      'Part and whole, or member and group.',
      'A thing and its use, or a tool and what it measures.',
      'Cause and effect, young and adult, or one stage and the next.',
    ],
    [
      'Put the first pair into a sentence, such as "A glove covers a hand".',
      'Use the same sentence with the third word and each option.',
      'Keep the direction the same: "part to whole" is not "whole to part".',
      'If two options still fit, make the sentence more exact.',
    ],
  ),
  lesson(
    'NA',
    [
      'Two pairs of numbers follow the same rule. Apply that rule to the third number and choose the matching answer from five options.',
      'In the test there are 18 questions in 10 minutes — about 33 seconds each. Rough paper is allowed.',
    ],
    [
      'Multiply or divide, then add or subtract.',
      'Add or subtract first, then multiply.',
      'A fraction of the number.',
      'Square the number (or, in harder questions, cube a small number), then add or subtract.',
    ],
    [
      'Find a rule for the first pair, then test it on the second before using it.',
      'If the numbers grow very fast, think of squares or small cubes.',
      'Watch for a wrong option that fits only the first pair.',
    ],
  ),
  lesson(
    'NS',
    [
      'The numbers follow a pattern. Find the missing number from five options.',
      'In the test there are 18 questions in 8 minutes — about 27 seconds each. Rough paper is allowed.',
    ],
    [
      'The gap between numbers grows or doubles each time.',
      'Two operations take turns.',
      'Two separate series are mixed together, one in the odd places and one in the even places.',
      'Square numbers (or small cube numbers) moved up or down by the same amount.',
      'Each number is the sum of the two before it.',
      'Multiply, then add or subtract, at every step.',
    ],
    [
      'Write the difference under each pair of neighbours.',
      'If the differences go up and down, look at every other number.',
      'Check your rule on every step, not only the last one.',
    ],
  ),
  lesson(
    'FA',
    [
      'A square sheet of paper is folded, then holes are punched through all the layers. Choose from five options how it looks when unfolded.',
      'Read the folding drawings first, then the drawing that shows the punched holes. In the test there are 18 questions in 9 minutes — about 30 seconds each.',
    ],
    [
      'Each unfold mirrors every hole across the crease.',
      'Holes on a layer can double with each fold that is opened.',
      'The last fold made is the first one opened.',
      'A diagonal fold mirrors holes across a slanting line, so rows and columns swap over.',
    ],
    [
      'Unfold one step at a time, in reverse order.',
      'Count the holes you expect and rule out options with the wrong number.',
      'A mirrored hole is the same distance from the crease as the original, on the other side.',
    ],
  ),
  lesson(
    'FR',
    [
      'One small shape is hidden in one of five line drawings. Find the drawing that contains it, the same size and the same way up.',
      'In the test there are 18 questions in 9 minutes — about 30 seconds each.',
    ],
    [
      'The shape is never turned, flipped or resized.',
      'Its sides may be part of longer lines in the drawing.',
      'Extra lines may cross through it.',
      'Wrong drawings often hold a shape with one side missing or slightly different.',
    ],
    [
      'Choose the most unusual corner or side of the shape and look for that first.',
      'Trace the shape side by side. Stop as soon as one side is missing.',
      'Check lengths as well as angles.',
    ],
  ),
];
