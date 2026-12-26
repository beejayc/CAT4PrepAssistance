import { useEffect, useState } from 'react';
import { EXAM } from '../../shared/exam';
import { api } from './api';
import { mockList } from './mocks';

const MINUTES = EXAM.reduce((sum, s) => sum + s.minutes, 0);

export function MockList() {
  const [mocks, setMocks] = useState<ReturnType<typeof mockList>>();
  const [error, setError] = useState('');
  useEffect(() => void api.progress().then((p) => setMocks(mockList(p.attempts, p.usedMocks)), (e: Error) => setError(e.message)), []);

  const open = (mock: number, timed: boolean) =>
    api.mock(mock, timed).then((a) => (location.hash = `#/session/${a.id}`), (e: Error) => setError(e.message));

  return (
    <>
      <h1>Mock exams</h1>
      <p>A mock takes {MINUTES} minutes in three Parts, which can be sat on different days. Answers appear after the last Part.</p>
      {error && <p role="alert">{error}</p>}
      {mocks?.map((m) => (
        <section key={m.mock} className="mock" aria-label={`Mock ${m.mock}`}>
          <h2>Mock {m.mock}</h2>
          <p className="hint">Suggested for week {m.week}</p>
          {m.sittings.map((s) => (
            <p key={s.id}>
              <a href={`#/session/${s.id}`}>
                See results: {s.correct} out of {s.total}
              </a>{' '}
              ({s.timed ? 'timed' : 'untimed'}{s.retake && ', retake'})
            </p>
          ))}
          {m.state === 'unfinished' ? (
            <a className="button primary" href={`#/session/${m.unfinished}`} role="button">Continue</a>
          ) : (
            <p className="choose">
              {m.state === 'done' ? 'Sit again:' : 'Start:'}
              <button type="button" onClick={() => open(m.mock, true)}>Timed</button>
              <button type="button" onClick={() => open(m.mock, false)}>Untimed</button>
            </p>
          )}
        </section>
      ))}
    </>
  );
}
