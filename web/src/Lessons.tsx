import { useState } from 'react';
import { getSubtest } from '../../shared/exam';
import { LESSONS } from '../../shared/lessons';
import type { Question } from '../../shared/types';
import { Icon, tone } from './Icon';
import { Explanation, LETTERS, Options, StemView } from './Question';

export function LessonList() {
  return (
    <>
      <h1>Lessons</h1>
      <nav className="menu">
        {LESSONS.map((l) => (
          <a key={l.subtest} className={tone(l.subtest)} href={`#/lesson/${l.subtest}`}>
            <Icon name={l.subtest} />
            {getSubtest(l.subtest).name}
          </a>
        ))}
      </nav>
    </>
  );
}

/** `reveal` is off before a mock subtest, where the answer is not offered at all. */
export function Example({ question, number, reveal = true }: { question: Question; number: number; reveal?: boolean }) {
  const [chosen, setChosen] = useState<number | null>(null);
  const [shown, setShown] = useState(false);
  return (
    <section className="example">
      <h3>Example {number}</h3>
      <StemView stem={question.stem} subtest={question.subtest} />
      <Options options={question.options} chosen={chosen} answerIndex={shown ? question.answerIndex : undefined} onChoose={setChosen} />
      {reveal && !shown && chosen === null && <p className="hint">Choose an answer first.</p>}
      {reveal && !shown && chosen !== null && <button type="button" onClick={() => setShown(true)}>Show answer</button>}
      {shown && (
        <>
          <p><b>The answer is {LETTERS[question.answerIndex]}.</b></p>
          <Explanation steps={question.explanation} />
        </>
      )}
    </section>
  );
}

export function LessonPage({ code }: { code: string }) {
  const lesson = LESSONS.find((l) => l.subtest === code);
  if (!lesson) return <p>There is no such lesson.</p>;
  return (
    <>
      <p className={`subtest ${tone(lesson.subtest)}`}><Icon name={lesson.subtest} />{getSubtest(lesson.subtest).battery}</p>
      <h1>{getSubtest(lesson.subtest).name}</h1>
      <h2>How it works</h2>
      {lesson.howItWorks.map((text) => <p key={text}>{text}</p>)}
      <h2>Common rules</h2>
      <ul>{lesson.commonRules.map((text) => <li key={text}>{text}</li>)}</ul>
      <h2>Strategy</h2>
      <ol>{lesson.strategy.map((text) => <li key={text}>{text}</li>)}</ol>
      <h2>Worked examples</h2>
      {lesson.examples.map((q, i) => <Example key={q.id} question={q} number={i + 1} />)}
      <p><a href="#/lessons">All lessons</a></p>
    </>
  );
}
