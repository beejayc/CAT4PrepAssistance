import { useState, type FormEvent } from 'react';
import { EXAM, getSubtest, type SubtestCode } from '../../shared/exam';
import { api } from './api';
import { useOnce } from './once';

/** `chosen` is the subtest named in the address, as from a weak area on the progress page. */
export function PracticeSetup({ chosen }: { chosen: string }) {
  const [subtest, setSubtest] = useState<SubtestCode>(EXAM.find((s) => s.code === chosen)?.code ?? 'FC');
  const once = useOnce();
  const [mode, setMode] = useState<'untimed' | 'timed'>('untimed');
  const [difficulty, setDifficulty] = useState<'mixed' | '1' | '2' | '3'>('mixed');
  const [count, setCount] = useState(10);
  const [feedback, setFeedback] = useState<'each' | 'end'>('each');
  const [error, setError] = useState('');

  const start = (event: FormEvent) => {
    event.preventDefault();
    once(
      () =>
        (mode === 'timed'
          ? api.timedPractice(subtest)
          : api.practice({ subtest, difficulty: difficulty === 'mixed' ? 'mixed' : (Number(difficulty) as 1 | 2 | 3), count, feedback })
        ).then((a) => (location.hash = `#/session/${a.id}`)),
      setError,
    );
  };
  const exam = getSubtest(subtest);

  return (
    <>
      <h1>Section practice</h1>
      <form onSubmit={start}>
        <label>
          Subtest
          <select value={subtest} onChange={(e) => setSubtest(e.target.value as SubtestCode)}>
            {EXAM.map((s) => <option key={s.code} value={s.code}>{s.name}</option>)}
          </select>
        </label>
        <label>
          Mode
          <select value={mode} onChange={(e) => setMode(e.target.value as typeof mode)}>
            <option value="untimed">Untimed</option>
            <option value="timed">Timed, as in the exam</option>
          </select>
        </label>
        {mode === 'timed' ? (
          <p className="hint">{exam.questions} questions in {exam.minutes} minutes, mixed difficulty, answers at the end.</p>
        ) : (
          <>
            <label>
              Difficulty
              <select value={difficulty} onChange={(e) => setDifficulty(e.target.value as typeof difficulty)}>
                <option value="mixed">Mixed</option>
                <option value="1">Easy</option>
                <option value="2">Medium</option>
                <option value="3">Hard</option>
              </select>
            </label>
            <label>
              Number of questions
              <select value={count} onChange={(e) => setCount(Number(e.target.value))}>
                {[5, 10, 20, 30].map((n) => <option key={n} value={n}>{n}</option>)}
              </select>
            </label>
            <label>
              Show answers
              <select value={feedback} onChange={(e) => setFeedback(e.target.value as 'each' | 'end')}>
                <option value="each">After each question</option>
                <option value="end">At the end</option>
              </select>
            </label>
          </>
        )}
        <button type="submit" className="primary">Start</button>
      </form>
      {error && <p role="alert">{error}</p>}
    </>
  );
}
