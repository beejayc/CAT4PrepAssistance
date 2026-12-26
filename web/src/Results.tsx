import { useEffect, useState } from 'react';
import { getSubtest } from '../../shared/exam';
import { api, type Results } from './api';
import { Explanation, Options, StemView } from './Question';

export function ResultsView({ id }: { id: number }) {
  const [results, setResults] = useState<Results>();
  const [error, setError] = useState('');
  useEffect(() => void api.results(id).then(setResults, (e: Error) => setError(e.message)), [id]);

  if (error) return <p role="alert">{error}</p>;
  if (!results) return <p>Loading…</p>;
  const total = results.sections.reduce((sum, s) => sum + s.total, 0);
  const correct = results.sections.reduce((sum, s) => sum + s.correct, 0);
  return (
    <>
      <h1>You got {correct} out of {total}</h1>
      {results.type === 'mock' && (
        <p>
          Mock {results.mock} · {results.timed ? 'timed' : 'untimed'}
          {results.retake && ' · a retake, so it is left out of progress'}
        </p>
      )}
      <ul>
        {results.sections.map((s, i) => <li key={i}>{getSubtest(s.subtest).name}: {s.correct} of {s.total}</li>)}
      </ul>
      {results.type === 'mock' && (
        <button type="button" className="primary" onClick={() => (location.hash = `#/review/${id}`)}>Review test</button>
      )}
      <p><a href="#/">Back to the start</a></p>
      {results.type !== 'mock' && results.sections.flatMap((s) =>
        s.questions.map((q, i) => (
          <details key={q.id} className="review">
            <summary>
              {q.correct ? '✓' : '✗'} {getSubtest(s.subtest).name}, question {i + 1}
              {q.choice === null && ' · not answered'}
            </summary>
            <StemView stem={q.stem} subtest={q.subtest} />
            <Options options={q.options} chosen={q.choice} answerIndex={q.answerIndex} />
            <Explanation steps={q.explanation} />
          </details>
        )),
      )}
    </>
  );
}
