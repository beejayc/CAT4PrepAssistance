import { useEffect, useState } from 'react';
import { getSubtest } from '../../shared/exam';
import { api, type Results } from './api';
import { Icon, tone } from './Icon';
import { Explanation, Options, StemView } from './Question';
import { compare } from './compare';

/**
 * Goes through a finished mock one question at a time, the student's choice beside the key.
 * The server sends nothing until every subtest is finished.
 */
export function Review({ id }: { id: number }) {
  const [results, setResults] = useState<Results>();
  const [error, setError] = useState('');
  const [at, setAt] = useState(0);
  useEffect(() => void api.results(id).then(setResults, (e: Error) => setError(e.message)), [id]);

  if (error) return <p role="alert">{error}</p>;
  if (!results) return <p>Loading…</p>;

  const all = results.sections.flatMap((s, section) => s.questions.map((question, number) => ({ section, number, question })));
  const { section, number, question } = all[at]!;
  const current = results.sections[section]!;
  const startOf = (index: number) => all.findIndex((x) => x.section === index);
  const { state, text } = compare(question.choice, question.answerIndex);

  return (
    <article>
      <h1>Review: Mock {results.mock}</h1>
      <p><a href={`#/session/${id}`}>Back to the scores</a></p>
      <nav className="subtests" aria-label="Subtests">
        {results.sections.map((s, i) => (
          <button key={s.subtest} type="button" className={tone(s.subtest)} aria-current={i === section} onClick={() => setAt(startOf(i))}>
            <Icon name={s.subtest} />
            {getSubtest(s.subtest).name} <small>{s.correct}/{s.total}</small>
          </button>
        ))}
      </nav>
      <nav className="numbers" aria-label="Questions">
        {current.questions.map((q, i) => {
          const verdict = compare(q.choice, q.answerIndex).state;
          return (
            <button
              key={q.id}
              type="button"
              className={verdict}
              aria-current={i === number}
              aria-label={`Question ${i + 1}, ${verdict === 'unanswered' ? 'not answered' : verdict}`}
              onClick={() => setAt(startOf(section) + i)}
            >
              {i + 1}
            </button>
          );
        })}
      </nav>
      <p className="hint">
        {getSubtest(current.subtest).name} · question {number + 1} of {current.total}
      </p>
      <StemView stem={question.stem} subtest={question.subtest} />
      <Options options={question.options} chosen={question.choice} answerIndex={question.answerIndex} />
      <p role="status" className={`verdict ${state}`}>{text}</p>
      <Explanation steps={question.explanation} />
      <div className="actions">
        <button type="button" disabled={at === 0} onClick={() => setAt(at - 1)}>Back</button>
        <button type="button" className="primary" disabled={at === all.length - 1} onClick={() => setAt(at + 1)}>Next</button>
      </div>
    </article>
  );
}
