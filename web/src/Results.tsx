import { useEffect, useState } from 'react';
import { getSubtest } from '../../shared/exam';
import { api, type Results } from './api';
import { estimateMock, type Row } from './estimate';
import { Explanation, Options, StemView } from './Question';

/** Mocks only: a home estimate beside the raw scores, with what is likely to make it flatter. */
function EstimateTable({ results }: { results: Results }) {
  const { batteries, overall } = estimateMock(results.sections);
  const row = (name: string, { correct, total, estimate }: Row) => (
    <tr key={name}>
      <th scope="row">{name}</th>
      <td>{correct} / {total}</td>
      <td>{total ? `${Math.round((100 * correct) / total)}%` : '–'}</td>
      <td>{estimate?.score ?? '–'}</td>
      <td>{estimate ? `${estimate.low} to ${estimate.high}` : '–'}</td>
      <td>{estimate?.stanine ?? '–'}</td>
      <td>{estimate?.percentile ?? '–'}</td>
    </tr>
  );
  return (
    <>
      <table>
        <caption>Home estimate, not a CAT4 result</caption>
        <thead>
          <tr>
            {['Battery', 'Raw score', 'Correct', 'Estimated score', 'Likely range', 'Stanine', 'Percentile'].map((h) => (
              <th key={h} scope="col">{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {batteries.map((b) => row(b.battery, b))}
          {row('Overall', overall)}
        </tbody>
      </table>
      <p className="hint">Worked out from an assumed average of 50% correct. We do not have GL's age tables.</p>
      {!overall.estimate && <p className="notice">Some of this mock's questions are no longer in the bank, so parts of the estimate are missing.</p>}
      {!results.timed && <p className="notice">No clock, so this is probably higher than on the day.</p>}
      {results.retake && <p className="notice">Questions seen before, so this is probably higher than on the day.</p>}
    </>
  );
}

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
      {results.type === 'mock' && <EstimateTable results={results} />}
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
