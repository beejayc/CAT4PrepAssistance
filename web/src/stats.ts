/** The figures on the progress page, worked out from the counted sections. */
import { EXAM, type Battery, type SubtestCode } from '../../shared/exam';

export interface SectionRecord {
  subtest: SubtestCode;
  at: number;
  questions: number;
  correct: number;
  /** Questions given an answer, and the time spent on them. */
  answered: number;
  ms: number;
}

const BATTERIES: Battery[] = ['Non-Verbal', 'Verbal', 'Quantitative', 'Spatial'];
const WEAK_BELOW = 0.7;
/** "Recent" is the latest work up to this many questions; fewer than the minimum is too little to judge. */
const RECENT = 40;
const MINIMUM = 10;

const batteryOf = (code: SubtestCode) => EXAM.find((s) => s.code === code)!.battery;

function total(records: SectionRecord[]) {
  const sum = (key: 'questions' | 'correct' | 'answered' | 'ms') => records.reduce((n, r) => n + r[key], 0);
  const [questions, correct, answered, ms] = [sum('questions'), sum('correct'), sum('answered'), sum('ms')];
  return {
    questions,
    correct,
    accuracy: questions ? correct / questions : null,
    seconds: answered ? ms / answered / 1000 : null,
  };
}

/** The Monday of a date's week, in local time, as 2027-01-04. */
function weekOf(at: number): string {
  const d = new Date(at);
  d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** Every week from the first worked to the last, including empty ones. */
function weeksBetween(records: SectionRecord[]): string[] {
  if (!records.length) return [];
  const all = records.map((r) => weekOf(r.at)).sort();
  const weeks = [all[0]!];
  while (weeks.at(-1)! < all.at(-1)!) {
    const [y, m, d] = weeks.at(-1)!.split('-').map(Number);
    weeks.push(weekOf(new Date(y!, m! - 1, d! + 7, 12).getTime()));
  }
  return weeks;
}

export function summarise(records: SectionRecord[]) {
  const subtests = EXAM.map(({ code, questions, minutes }) => ({
    subtest: code,
    ...total(records.filter((r) => r.subtest === code)),
    examSeconds: Math.round((minutes * 60) / questions),
  }));
  const batteries = BATTERIES.map((battery) => ({ battery, ...total(records.filter((r) => batteryOf(r.subtest) === battery)) }));

  const weeks = weeksBetween(records).map((week) => {
    const own = records.filter((r) => weekOf(r.at) === week);
    return {
      week,
      overall: total(own).accuracy,
      batteries: Object.fromEntries(BATTERIES.map((b) => [b, total(own.filter((r) => batteryOf(r.subtest) === b)).accuracy])) as Record<
        Battery,
        number | null
      >,
    };
  });

  const weak = EXAM.flatMap(({ code }) => {
    const recent: SectionRecord[] = [];
    let count = 0;
    for (const r of records.filter((x) => x.subtest === code).sort((a, b) => b.at - a.at)) {
      if (count >= RECENT) break;
      recent.push(r);
      count += r.questions;
    }
    const { questions, accuracy } = total(recent);
    return questions >= MINIMUM && accuracy! < WEAK_BELOW ? [{ subtest: code, accuracy: accuracy! }] : [];
  })
    .sort((a, b) => a.accuracy - b.accuracy)
    .slice(0, 3);

  return { subtests, batteries, weeks, weak, overall: total(records) };
}
