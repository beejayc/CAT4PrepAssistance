import { StrictMode, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Home } from './Home';
import { LessonList, LessonPage } from './Lessons';
import { PracticeSetup } from './PracticeSetup';
import { Session } from './Session';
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
      {page && <p><a href="#/">Home</a></p>}
      {page === 'practice' ? <PracticeSetup />
        : page === 'session' ? <Session key={argument} id={Number(argument)} />
        : page === 'lessons' ? <LessonList />
        : page === 'lesson' ? <LessonPage key={argument} code={argument} />
        : <Home />}
    </main>
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
