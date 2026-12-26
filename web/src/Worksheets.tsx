import { useState, type FormEvent } from 'react';
import { EXAM, type SubtestCode } from '../../shared/exam';
import { api } from './api';
import { useOnce } from './once';

export function Worksheets() {
  const [subtest, setSubtest] = useState<SubtestCode>('FC');
  const [difficulty, setDifficulty] = useState<'mixed' | '1' | '2' | '3'>('mixed');
  const [count, setCount] = useState(20);
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const once = useOnce();

  const make = (event: FormEvent) => {
    event.preventDefault();
    once(
      () =>
        api
          .createWorksheet({ subtest, difficulty: difficulty === 'mixed' ? 'mixed' : (Number(difficulty) as 1 | 2 | 3), count })
          .then((sheet) => (location.hash = `#/worksheet/${sheet.code}`)),
      setError,
    );
  };
  const reprint = (event: FormEvent) => {
    event.preventDefault();
    if (code.trim()) location.hash = `#/worksheet/${encodeURIComponent(code.trim().toUpperCase())}`;
  };

  return (
    <>
      <h1>Worksheets</h1>
      <p>Questions on a worksheet count as seen, so they will not turn up again in practice soon.</p>
      <form onSubmit={make}>
        <label>
          Subtest
          <select value={subtest} onChange={(e) => setSubtest(e.target.value as SubtestCode)}>
            {EXAM.map((s) => <option key={s.code} value={s.code}>{s.name}</option>)}
          </select>
        </label>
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
            {[10, 20, 30, 50].map((n) => <option key={n} value={n}>{n}</option>)}
          </select>
        </label>
        <button type="submit" className="primary">Make worksheet</button>
      </form>
      <h2>Print an earlier sheet again</h2>
      <form onSubmit={reprint}>
        <label>
          Sheet code
          <input value={code} onChange={(e) => setCode(e.target.value)} maxLength={6} />
        </label>
        <button type="submit">Open sheet</button>
      </form>
      {error && <p role="alert">{error}</p>}
    </>
  );
}
