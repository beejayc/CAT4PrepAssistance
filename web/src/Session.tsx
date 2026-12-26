import { useCallback, useEffect, useRef, useState, type MouseEvent } from 'react';
import { getSubtest } from '../../shared/exam';
import { api, type AttemptView, type Feedback, type SectionView } from './api';
import { keyAction } from './keys';
import { MockIntro, MockRun } from './Mock';
import { Explanation, Options, StemView } from './Question';
import { ResultsView } from './Results';

/** A practice session, daily session or mock: one section at a time, one question at a time. */
export function Session({ id }: { id: number }) {
  const [attempt, setAttempt] = useState<AttemptView>();
  const [section, setSection] = useState<SectionView>();
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  // Counts fresh starts of a mock subtest, so that it shows what the server really holds.
  const [reloads, setReloads] = useState(0);
  const openPosition = useRef<number>(undefined);

  const show = useCallback((next: SectionView) => {
    openPosition.current = next.status === 'open' ? next.position : undefined;
    setSection(next);
  }, []);

  const load = useCallback(async () => {
    try {
      const next = await api.attempt(id);
      if (!next.completed) {
        const current = next.sections.find((s) => s.status !== 'submitted')!;
        // A mock subtest waits for Begin; everything else starts at once.
        show(current.status === 'open' || next.type === 'mock' ? current : await api.start(id, current.position));
      }
      setAttempt(next);
      return next;
    } catch (e) {
      setError((e as Error).message);
    }
  }, [id, show]);
  useEffect(() => void load(), [load]);

  const timeUp = useCallback(async () => {
    const position = openPosition.current;
    const next = await load();
    if (position === undefined || !next || next.sections[position]!.status !== 'submitted') return;
    openPosition.current = undefined;
    setNotice(`Time ran out for ${getSubtest(next.sections[position]!.subtest).name}.`);
  }, [load]);

  if (error) return <p role="alert">{error}</p>;
  if (!attempt) return <p>Loading…</p>;
  const message = notice && <p role="status" className="notice">{notice}</p>;
  if (attempt.completed) return <>{message}<ResultsView id={id} /></>;
  if (!section) return <p>Loading…</p>;
  if (attempt.type !== 'mock') {
    return <SectionRun key={section.position} attempt={attempt} section={section} onSubmitted={async () => void (await load())} onError={setError} />;
  }
  if (section.status === 'waiting') {
    const begin = () => {
      setNotice('');
      api.start(id, section.position).then(show, (e: Error) => setError(e.message));
    };
    return <>{message}<MockIntro key={section.position} attempt={attempt} section={section} onBegin={begin} /></>;
  }
  return (
    <>
      {message}
      <MockRun
        key={`${section.position}-${reloads}`}
        attempt={attempt}
        section={section}
        onSubmitted={async () => {
          setNotice('');
          await load();
        }}
        onTimeUp={timeUp}
        onNotSaved={async (problem) => {
          await timeUp();
          if (openPosition.current !== section.position) return;
          setNotice(`That was not saved: ${problem}`);
          setReloads((n) => n + 1);
        }}
      />
    </>
  );
}

interface RunProps {
  attempt: AttemptView;
  section: SectionView;
  onSubmitted: () => Promise<void>;
  onError: (message: string) => void;
}

function SectionRun({ attempt, section, onSubmitted, onError }: RunProps) {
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
    } catch (e) {
      onError((e as Error).message);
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
    <article data-question-id={question.id}>
      <p className="hint">
        {attempt.sections.length > 1 && `Part ${section.position + 1} of ${attempt.sections.length} · `}
        {getSubtest(section.subtest).name} · question {index + 1} of {questions.length}
        {question.repeat && ' · seen before'}
      </p>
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
