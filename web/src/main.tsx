import { StrictMode, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { HATCH } from '../../shared/render-svg';
import { Home } from './Home';
import { LessonList, LessonPage } from './Lessons';
import { MockList } from './MockList';
import { PracticeSetup } from './PracticeSetup';
import { Progress } from './Progress';
import { Review } from './Review';
import { Session } from './Session';
import { Sheet } from './Sheet';
import { Worksheets } from './Worksheets';
import '@fontsource-variable/bricolage-grotesque';
import '@fontsource-variable/lexend';
import { Icon } from './Icon';
import './styles.css';

/** The address after # picks the screen, so reloading the page stays where it was. */
function App() {
  const [hash, setHash] = useState(location.hash);
  useEffect(() => {
    const onChange = () => {
      setHash(location.hash);
      scrollTo(0, 0);
    };
    addEventListener('hashchange', onChange);
    return () => removeEventListener('hashchange', onChange);
  }, []);

  const [, page = '', argument = ''] = hash.split('/');
  return (
    <main>
      {page && <p className="screen-only home-link"><a href="#/"><Icon name="home" />Home</a></p>}
      {page === 'practice' ? <PracticeSetup key={argument} chosen={argument} />
        : page === 'review' ? <Review key={argument} id={Number(argument)} />
        : page === 'worksheets' ? <Worksheets />
        : page === 'worksheet' ? <Sheet key={argument} code={argument} />
        : page === 'progress' ? <Progress />
        : page === 'mocks' ? <MockList />
        : page === 'session' ? <Session key={argument} id={Number(argument)} />
        : page === 'lessons' ? <LessonList />
        : page === 'lesson' ? <LessonPage key={argument} code={argument} />
        : <Home />}
    </main>
  );
}

// Stripes are looked up by name, and the first one on the page wins. Chrome draws nothing if that
// first one is inside a closed panel, so one that is always present goes above everything.
document.body.insertAdjacentHTML('afterbegin', `<svg width="0" height="0" style="position:absolute" aria-hidden="true">${HATCH}</svg>`);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
