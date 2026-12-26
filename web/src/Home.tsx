import { useState } from 'react';
import { api } from './api';

export function Home() {
  const [error, setError] = useState('');
  const today = () => api.today().then((a) => (location.hash = `#/session/${a.id}`), (e: Error) => setError(e.message));
  return (
    <>
      <h1>CAT4 Level F Prep</h1>
      <button type="button" className="primary big" onClick={today}>Today's practice</button>
      <p className="hint">30 questions, about 20 minutes.</p>
      <nav className="menu">
        <a href="#/practice">Section practice</a>
        <a href="#/lessons">Lessons</a>
        <span>Mock exams<small>coming soon</small></span>
        <span>Worksheets<small>coming soon</small></span>
        <span>Progress<small>coming soon</small></span>
      </nav>
      {error && <p role="alert">{error}</p>}
    </>
  );
}
