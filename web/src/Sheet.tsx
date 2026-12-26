import { useEffect, useState } from 'react';
import { getSubtest } from '../../shared/exam';
import { api, type Worksheet } from './api';
import { Explanation, Figure, LETTERS, StemView } from './Question';

/** A worksheet laid out for paper: the questions, then the answers on pages of their own. */
export function Sheet({ code }: { code: string }) {
  const [sheet, setSheet] = useState<Worksheet>();
  const [error, setError] = useState('');
  useEffect(() => void api.worksheet(code).then(setSheet, (e: Error) => setError(e.message)), [code]);

  if (error) return <p role="alert">{error}</p>;
  if (!sheet) return <p>Loading…</p>;
  const name = getSubtest(sheet.subtest).name;
  return (
    <div className="sheet">
      <p className="screen-only">
        <button type="button" className="primary" onClick={() => print()}>Print this sheet</button>
      </p>
      <h1>{name}</h1>
      <p>
        Sheet code <b data-testid="sheet-code">{sheet.code}</b> · {sheet.questions.length} questions · Circle one letter for each.
      </p>
      <p>Name ______________________ Date ______________</p>

      {sheet.questions.map((q, i) => (
        <div key={q.id} className="sheet-question" data-question-id={q.id}>
          <h2>Question {i + 1}</h2>
          <StemView stem={q.stem} subtest={q.subtest} />
          <div className="choices">
            {q.options.map((o, n) => (
              <div key={n} className="choice">
                <b>{LETTERS[n]}</b>
                {o.kind === 'text' ? <span>{o.text}</span> : <Figure scene={o.scene} size={80} />}
              </div>
            ))}
          </div>
          <p className="answer-line">
            Answer {i + 1}: <span>{LETTERS.join('     ')}</span>
          </p>
        </div>
      ))}

      <div className="answers">
        <h1>Answers for sheet {sheet.code}</h1>
        <p>{name}</p>
        {sheet.questions.map((q, i) => (
          <div key={q.id} className="solution">
            <h2>{i + 1}. {LETTERS[q.answerIndex]}</h2>
            <Explanation steps={q.explanation} />
          </div>
        ))}
      </div>
    </div>
  );
}
