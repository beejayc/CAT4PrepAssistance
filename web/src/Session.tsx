import { useCallback, useEffect, useRef, useState, type MouseEvent } from 'react';
import { getSubtest } from '../../shared/exam';
import { api, ApiError, type AttemptView, type Feedback, type SectionView } from './api';
import { Icon, tone, Track } from './Icon';
import { keyAction } from './keys';
import { MockIntro, MockRun } from './Mock';
import { Explanation, Options, StemView } from './Question';
import { ResultsView } from './Results';

/** Mocks, timed or not, and timed practice are sat as in the exam. */
const againstClock = (attempt: AttemptView) => attempt.type === 'mock' || attempt.timed;

/** A practice session, daily session or mock: one section at a time, one question at a time. */
export function Session({ id }: { id: number }) {
  const [attempt, setAttempt] = useState<AttemptView>();
  const [section, setSection] = useState<SectionView>();
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  // Counts fresh starts of a mock subtest, so that it shows what the server really holds.
  const [reloads, setReloads] = useState(0);
  const openPosition = useRef<number>(undefined);
  const loaded = useRef(false);
  // Why the last save failed; cleared by the next one that works.
  const [problem, setProblem] = useState('');

  const show = useCallback((next: SectionView) => {
    openPosition.current = next.status === 'open' ? next.position : undefined;
    setSection(next);
  }, []);

  const load = useCallback(async () => {
    try {
      const next = await api.attempt(id);
      if (!next.completed) {
        const current = next.sections.find((s) => s.status !== 'submitted')!;
        // Anything against the clock waits for Begin; everything else starts at once.
        show(current.status === 'open' || againstClock(next) ? current : await api.start(id, current.position));
      }
      loaded.current = true;
      setAttempt(next);
      return next;
    } catch (e) {
      // Once there are questions on the screen they stay there.
      if (!loaded.current) setError((e as Error).message);
    }
  }, [id, show]);
  useEffect(() => void load(), [load]);

  /** Loads again, and says why if the section that was open has been closed meanwhile. */
  const catchUp = useCallback(async () => {
    const position = openPosition.current;
    const next = await load();
    const closed = position !== undefined ? next?.sections[position] : undefined;
    if (closed?.status !== 'submitted') return next;
    openPosition.current = undefined;
    const name = getSubtest(closed.subtest).name;
    setNotice(closed.timedOut ? `Time ran out for ${name}.` : `${name} was already finished in another window.`);
    setProblem('');
    return next;
  }, [load]);

  const notSaved = async (why: Error) => {
    const position = openPosition.current;
    const next = await catchUp();
    // Closed meanwhile: catchUp has said so.
    if (next && (position === undefined || next.sections[position]!.status === 'submitted')) return;
    setProblem(`That was not saved: ${why.message}`);
    // Otherwise the screen stays as it is, choice and all, ready to try again.
    if (next && why instanceof ApiError && why.status === 409) setReloads((n) => n + 1);
  };
  const moveOn = async () => {
    setNotice('');
    setProblem('');
    await load();
  };

  if (error) return <p role="alert">{error}</p>;
  if (!attempt) return <p>Loading…</p>;
  const before = section?.status === 'waiting' ? attempt.sections[section.position - 1] : undefined;
  // Also explains a subtest that ran out while the app was closed.
  const explanation = notice || (before?.timedOut ? `Time ran out for ${getSubtest(before.subtest).name}.` : '');
  const message = (problem || explanation) && <p role="status" className="notice">{problem || explanation}</p>;
  if (attempt.completed) return <>{message}<ResultsView id={id} /></>;
  if (!section) return <p>Loading…</p>;
  const run = {
    attempt,
    section,
    onSubmitted: moveOn,
    onNotSaved: (why: Error) => void notSaved(why),
    onSaved: () => setProblem(''),
  };
  const key = `${section.position}-${reloads}`;
  if (!againstClock(attempt)) {
    return <>{message}<SectionRun key={key} {...run} /></>;
  }
  if (section.status === 'waiting') {
    const begin = () => {
      setNotice('');
      api.start(id, section.position).then(show, (e: Error) => void notSaved(e));
    };
    return <>{message}<MockIntro key={section.position} attempt={attempt} section={section} onBegin={begin} /></>;
  }
  return <>{message}<MockRun key={key} {...run} onTimeUp={() => void catchUp()} /></>;
}

interface RunProps {
  attempt: AttemptView;
  section: SectionView;
  onSubmitted: () => Promise<void>;
  onNotSaved: (why: Error) => void;
  onSaved: () => void;
}

function SectionRun({ attempt, section, onSubmitted, onNotSaved, onSaved }: RunProps) {
  const questions = section.questions!;
  const instant = attempt.feedback === 'each';
  const [index, setIndex] = useState(() => {
    const unanswered = questions.findIndex((q) => section.answers[q.id] === undefined);
    return unanswered >= 0 ? unanswered : questions.length - 1;
  });
  const [picks, setPicks] = useState<Record<string, number>>(section.answers);
  const [marks, setMarks] = useState<Record<string, Feedback>>(section.feedback);
  const saved = useRef<Record<string, number>>({ ...section.answers });
  const shownAt = useRef(performance.now());
  const busy = useRef(false);

  const question = questions[index]!;
  const chosen = picks[question.id] ?? null;
  const mark = marks[question.id];
  const last = index === questions.length - 1;
  useEffect(() => {
    shownAt.current = performance.now();
    scrollTo(0, 0);
  }, [index]);

  const save = async (choice: number | null) => {
    const ms = Math.round(performance.now() - shownAt.current);
    const result = await api.answer(attempt.id, section.position, question.id, choice, ms);
    shownAt.current = performance.now();
    if (choice !== null) saved.current[question.id] = choice;
    if (result.answerIndex !== undefined) setMarks((m) => ({ ...m, [question.id]: result as Feedback }));
  };
  /** One action at a time, so that a double key press cannot save or skip twice. */
  const run = async (action: () => Promise<void>) => {
    if (busy.current) return;
    busy.current = true;
    try {
      await action();
      onSaved();
    } catch (e) {
      onNotSaved(e as Error);
    } finally {
      busy.current = false;
    }
  };
  const move = async (to: number) => {
    if (to < questions.length) return setIndex(to);
    await api.submit(attempt.id, section.position);
    await onSubmitted();
  };

  /** Enter and the main button: check the answer, or save it and go on. */
  const next = () =>
    run(async () => {
      if (instant && !mark) {
        if (chosen !== null) await save(chosen);
        return;
      }
      if (!instant && chosen !== null && saved.current[question.id] !== chosen) await save(chosen);
      await move(index + 1);
    });
  const skip = () =>
    run(async () => {
      await save(null);
      await move(index + 1);
    });
  const back = () =>
    run(async () => {
      if (chosen !== null && saved.current[question.id] !== chosen) await save(chosen);
      setIndex(index - 1);
    });
  /** A clicked button would otherwise keep the focus, and the next Enter would press it again. */
  const navigate = (action: () => void) => (event: MouseEvent<HTMLButtonElement>) => {
    event.currentTarget.blur();
    action();
  };
  const choose = (choice: number) => {
    if (!mark) setPicks((p) => ({ ...p, [question.id]: choice }));
  };

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const action = keyAction(event);
      // Enter on a link or a navigation button does what that control says.
      // Also stops a held Enter from pressing a focused button over and over.
      if (action && 'ignore' in action) return event.preventDefault();
      if (!action || (event.target as HTMLElement).closest('a, [data-nav]')) return;
      event.preventDefault();
      if ('choose' in action) choose(action.choose);
      else void next();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const finishLabel = section.position === attempt.sections.length - 1 ? 'Finish' : 'Next subtest';
  const nextLabel = instant && !mark ? 'Check' : last ? finishLabel : 'Next';

  return (
    <article data-question-id={question.id} className={tone(section.subtest)}>
      <p className="subtest">
        <Icon name={section.subtest} />
        {attempt.sections.length > 1 && `Part ${section.position + 1} of ${attempt.sections.length} · `}
        {getSubtest(section.subtest).name} · question {index + 1} of {questions.length}
        {question.repeat && ' · seen before'}
      </p>
      <Track at={index + 1} of={questions.length} />
      <StemView stem={question.stem} subtest={question.subtest} />
      <Options options={question.options} chosen={chosen} answerIndex={mark?.answerIndex} onChoose={choose} />
      {mark && (
        <section aria-live="polite">
          <h2>{mark.correct ? 'Correct' : 'Not quite'}</h2>
          <Explanation steps={mark.explanation} />
        </section>
      )}
      <div className="actions">
        {!instant && index > 0 && <button type="button" data-nav onClick={navigate(back)}>Back</button>}
        {instant && !mark && <button type="button" data-nav onClick={navigate(skip)}>Skip</button>}
        <button type="button" className="primary" disabled={instant && !mark && chosen === null} onClick={next}>
          {nextLabel}
        </button>
      </div>
      <p className="hint">Press A to E to choose, then Enter.</p>
    </article>
  );
}
