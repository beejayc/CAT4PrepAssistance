import { describe, expect, it } from 'vitest';
import { EXAM, type SubtestCode } from '../../shared/exam';
import { estimateMock } from '../../web/src/estimate';

const sections = (right: Partial<Record<SubtestCode, number>>) =>
  EXAM.map((s) => ({ subtest: s.code, total: s.questions as number, correct: right[s.code] ?? 0 }));

describe('mock estimate', () => {
  // Verbal 34/48, Non-Verbal 31/48, Quantitative 25/36, Spatial 22/36: 112/168.
  const e = estimateMock(sections({ VC: 17, VA: 17, FC: 16, FM: 15, NA: 13, NS: 12, FA: 11, FR: 11 }));

  it('gives each battery its raw score and estimate', () => {
    expect(e.batteries.map((b) => [b.battery, b.correct, b.total, b.estimate!.score])).toEqual([
      ['Verbal', 34, 48, 117],
      ['Non-Verbal', 31, 48, 112],
      ['Quantitative', 25, 36, 116],
      ['Spatial', 22, 36, 109],
    ]);
  });

  it('averages the four battery scores for the overall figure', () => {
    expect(e.overall).toMatchObject({ correct: 112, total: 168 });
    expect(e.overall.estimate).toMatchObject({ score: 114, low: 104, high: 124, stanine: 7 });
  });

  it('gives stanine and percentile from the score', () => {
    const half = estimateMock(sections({ VC: 12, VA: 12, FC: 12, FM: 12, NA: 9, NS: 9, FA: 9, FR: 9 }));
    expect(half.overall.estimate).toEqual({ score: 100, low: 90, high: 110, stanine: 5, percentile: 50 });
    expect(e.batteries[0]!.estimate).toMatchObject({ stanine: 7, percentile: 87 });
  });

  it('stops at 59 and 141', () => {
    expect(estimateMock(sections({})).overall.estimate).toEqual({ score: 59, low: 59, high: 69, stanine: 1, percentile: 1 });
    const all = estimateMock(EXAM.map((s) => ({ subtest: s.code, total: s.questions, correct: s.questions })));
    expect(all.overall.estimate).toEqual({ score: 141, low: 131, high: 141, stanine: 9, percentile: 99 });
  });

  it('makes no estimate from a battery with no questions', () => {
    const gone = estimateMock(sections({}).map((s) => (s.subtest === 'FA' || s.subtest === 'FR' ? { ...s, total: 0 } : s)));
    expect(gone.batteries[3]!.estimate).toBeNull();
    expect(gone.overall.estimate).toBeNull();
  });

  it('makes no estimate from a battery missing some of its questions', () => {
    const fewer = estimateMock(sections({}).map((s) => (s.subtest === 'VC' ? { ...s, total: 1 } : s)));
    expect(fewer.batteries[0]!.estimate).toBeNull();
    expect(fewer.batteries[1]!.estimate).not.toBeNull();
    expect(fewer.overall.estimate).toBeNull();
  });
});
