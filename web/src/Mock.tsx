import { useEffect, useRef, useState, type MouseEvent } from 'react';
import { ALLOW_BACK_WITHIN_SUBTEST, getSubtest } from '../../shared/exam';
import { LESSONS } from '../../shared/lessons';
import { api, type AttemptView, type SectionView } from './api';
import { Icon, tone } from './Icon';
import { keyAction } from './keys';
import { Example } from './Lessons';
import { formatTime } from './mocks';
import { Options, StemView } from './Question';

interface IntroProps {
  attempt: AttemptView;
  section: SectionView;
  onBegin: () => void;
}

/** Shown before each mock subtest or timed practice set: untimed examples (mocks only), then Begin. */
export function MockIntro({ attempt, section, onBegin }: IntroProps) {
  const subtest = getSubtest(section.subtest);
  const previous = attempt.sections[section.position - 1];
  const finishedPart = previous && getSubtest(previous.subtest).part !== subtest.part ? getSubtest(previous.subtest).part : 0;
  // In braces: newer Chrome returns a promise from scrollTo, which React would take for a clean-up.
  useEffect(() => {
    scrollTo(0, 0);
  }, []);
  // Only mocks go through the examples; timed practice goes straight to Begin.
  const mock = attempt.type === 'mock';
  const examples = mock ? LESSONS.find((l) => l.subtest === section.subtest)!.examples.slice(0, 2) : [];
  return (
    <>
      <p className="hint">
        {mock ? `Mock ${attempt.mock} · Part ${subtest.part} of 3 · subtest ${section.position + 1} of ${attempt.sections.length}` : 'Timed practice'}
        {attempt.retake && ' · retake'}
      </p>
      {finishedPart > 0 && <p className="notice">Part {finishedPart} is done. Take a break: you can carry on today or another day.</p>}
      <p className={`subtest ${tone(section.subtest)}`}><Icon name={section.subtest} />{subtest.battery}</p>
      <h1>{subtest.name}</h1>
      <p>
        {subtest.questions} questions.{' '}
        {attempt.timed
          ? `${subtest.minutes} minutes. Once you begin, the clock keeps going even if you close the app.`
          : 'No time limit.'}
      </p>
      {mock && <p>Try the examples first. They do not count and are not timed.</p>}
      {examples.map((q, i) => <Example key={q.id} question={q} number={i + 1} reveal={false} />)}
      <button type="button" className="primary big" onClick={onBegin}>Begin</button>
    </>
  );
}

function Countdown({ remainingMs, onTimeUp }: { remainingMs: number; onTimeUp: () => void }) {
  const [deadline] = useState(() => Date.now() + remainingMs);
  const [left, setLeft] = useState(remainingMs);
  const asked = useRef(0);
  const timeUp = useRef(onTimeUp);
  timeUp.current = onTimeUp;
  useEffect(() => {
    const timer = setInterval(() => {
      const now = Date.now();
      setLeft(deadline - now);
      // Asks again each second in case the server's clock is a moment behind.
      if (now >= deadline && now - asked.current >= 1000) {
        asked.current = now;
        timeUp.current();
      }
    }, 250);
    return () => clearInterval(timer);
  }, [deadline]);
  return <p role="timer" className={left <= 60_000 ? 'timer low' : 'timer'}>{formatTime(left)}</p>;
}

interface RunProps {
  attempt: AttemptView;
  section: SectionView;
  onSubmitted: () => Promise<void>;
  onTimeUp: () => void;
  onNotSaved: (why: Error) => void;
  onSaved: () => void;
}

/** One mock subtest or timed practice set. Every choice is saved at once, so that nothing is lost when time runs out. */
export function MockRun({ attempt, section, onSubmitted, onTimeUp, onNotSaved, onSaved }: RunProps) {
  const questions = section.questions!;
  const [index, setIndex] = useState(() => Math.max(0, questions.findIndex((q) => section.answers[q.id] === undefined)));
  const [picks, setPicks] = useState<Record<string, number>>(section.answers);
  const [confirming, setConfirming] = useState(false);
  const shownAt = useRef(performance.now());
  /** Saves run one after another, so that the last choice is the one kept. */
  const queue = useRef(Promise.resolve());

  const mock = attempt.type === 'mock';
  const question = questions[index]!;
  const chosen = picks[question.id] ?? null;
  const last = index === questions.length - 1;
  const unanswered = questions.filter((q) => picks[q.id] === undefined).length;
  useEffect(() => {
    shownAt.current = performance.now();
    scrollTo(0, 0);
  }, [index]);
  /** What the server holds, to go back to if a save does not get through. */
  const saved = useRef<Record<string, number>>({ ...section.answers });

  const save = (questionId: string, choice: number) => {
    const ms = Math.round(performance.now() - shownAt.current);
    shownAt.current = performance.now();
    queue.current = queue.current.then(async () => {
      try {
        await api.answer(attempt.id, section.position, questionId, choice, ms);
        saved.current[questionId] = choice;
        onSaved();
      } catch (e) {
        // Shown as unanswered again, so that it is not mistaken for saved.
        setPicks(({ [questionId]: _, ...rest }) =>
          saved.current[questionId] === undefined ? rest : { ...rest, [questionId]: saved.current[questionId]! });
        onNotSaved(e as Error);
      }
    });
  };
  const choose = (choice: number) => {
    // Without going back, the choice stays open until the question is left.
    setPicks((p) => ({ ...p, [question.id]: choice }));
    if (ALLOW_BACK_WITHIN_SUBTEST) save(question.id, choice);
  };
  const go = (to: number) => {
    if (!ALLOW_BACK_WITHIN_SUBTEST && chosen !== null) save(question.id, chosen);
    setConfirming(false);
    setIndex(to);
  };
  const next = () => {
    if (confirming) return;
    if (!last) return go(index + 1);
    setConfirming(true);
  };
  const finish = async () => {
    if (!ALLOW_BACK_WITHIN_SUBTEST && chosen !== null) save(question.id, chosen);
    await queue.current;
    try {
      await api.submit(attempt.id, section.position);
      await onSubmitted();
    } catch (e) {
      onNotSaved(e as Error);
    }
  };

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const action = keyAction(event);
      // Also stops a held Enter from pressing a focused button over and over.
      if (action && 'ignore' in action) return event.preventDefault();
      if (!action || (event.target as HTMLElement).closest('a, [data-nav]')) return;
      event.preventDefault();
      if ('choose' in action) choose(action.choose);
      else next();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  /** A clicked button would otherwise keep the focus, and the next Enter would press it again. */
  const navigate = (action: () => void) => (event: MouseEvent<HTMLButtonElement>) => {
    event.currentTarget.blur();
    action();
  };

  return (
    <article data-question-id={question.id} className={tone(section.subtest)}>
      <div className="bar">
        <p className="subtest">
          <Icon name={section.subtest} />
          {mock ? `Mock ${attempt.mock}` : 'Timed practice'} · {getSubtest(section.subtest).name} · question {index + 1} of {questions.length}
        </p>
        {section.remainingMs !== null && <Countdown remainingMs={section.remainingMs} onTimeUp={onTimeUp} />}
      </div>
      {ALLOW_BACK_WITHIN_SUBTEST && (
        <nav className="numbers" aria-label="Questions">
          {questions.map((q, i) => (
            <button
              key={q.id}
              type="button"
              data-nav
              className={picks[q.id] === undefined ? '' : 'done'}
              aria-current={i === index}
              aria-label={`Question ${i + 1}, ${picks[q.id] === undefined ? 'not answered' : 'answered'}`}
              onClick={navigate(() => go(i))}
            >
              {i + 1}
            </button>
          ))}
        </nav>
      )}
      <StemView stem={question.stem} subtest={question.subtest} />
      <Options options={question.options} chosen={chosen} onChoose={choose} />
      {confirming ? (
        <section className="notice" aria-live="polite">
          <p>
            {unanswered === 0 ? 'All questions are answered.' : `${unanswered} of ${questions.length} questions are not answered.`}{' '}
            You cannot come back to this {mock ? 'subtest' : 'set'}.
          </p>
          <div className="actions">
            <button type="button" data-nav onClick={navigate(() => setConfirming(false))}>Keep working</button>
            <button type="button" data-nav className="primary" onClick={navigate(() => void finish())}>{mock ? 'Finish subtest' : 'Finish set'}</button>
          </div>
        </section>
      ) : (
        <div className="actions">
          {ALLOW_BACK_WITHIN_SUBTEST && index > 0 && (
            <button type="button" data-nav onClick={navigate(() => go(index - 1))}>Back</button>
          )}
          <button type="button" data-nav className="primary" onClick={navigate(next)}>{last ? 'Finish…' : 'Next'}</button>
        </div>
      )}
      <p className="hint">Press A to E to choose, then Enter.</p>
    </article>
  );
}
