import { useEffect, useState } from 'react';
import { getSubtest } from '../../shared/exam';
import { api, type ProgressData } from './api';
import { Icon, ShapeQuilt } from './Icon';
import { useOnce } from './once';

export function Home() {
  const [error, setError] = useState('');
  const [state, setState] = useState<ProgressData>();
  const once = useOnce();
  useEffect(() => void api.progress().then(setState, (e: Error) => setError(e.message)), []);
  const today = () => once(() => api.today().then((a) => (location.hash = `#/session/${a.id}`)), setError);
  const { running, continue: left } = state ?? {};
  return (
    <>
      <h1>CAT4 Level E Prep</h1>
      {running && (
        <p className="notice">
          {running.mock === null ? 'Timed practice' : `Mock ${running.mock}`}: the clock is running on {getSubtest(running.subtest).name}.{' '}
          <a href={`#/session/${running.attemptId}`}>Go back to it</a>
        </p>
      )}
      <div className="hero">
        <div>
          <button type="button" className="big" onClick={today}>Today's practice</button>
          <p className="hint">30 questions, about 20 minutes.</p>
        </div>
        <ShapeQuilt />
      </div>
      {left && (
        <p>
          <button type="button" onClick={() => (location.hash = `#/session/${left.attemptId}`)}>
            Continue {getSubtest(left.subtest).name} practice ({left.answered} of {left.total} answered)
          </button>
        </p>
      )}
      <nav className="menu">
        <a className="tone-nonverbal" href="#/practice"><Icon name="practice" />Section practice</a>
        <a className="tone-verbal" href="#/lessons"><Icon name="lessons" />Lessons</a>
        <a className="tone-number" href="#/mocks"><Icon name="mocks" />Mock exams</a>
        <a className="tone-spatial" href="#/worksheets"><Icon name="worksheets" />Worksheets</a>
        <a href="#/progress"><Icon name="progress" />Progress</a>
      </nav>
      {error && <p role="alert">{error}</p>}
    </>
  );
}
