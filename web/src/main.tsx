import { StrictMode, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';

/** Placeholder until Phase 6: shows that the server, bank and progress file work. */
function App() {
  const [status, setStatus] = useState('Checking the server…');
  useEffect(() => {
    fetch('/api/progress')
      .then((response) => (response.ok ? response.json() : Promise.reject(new Error(response.statusText))))
      .then((progress: { bankSize: number; attempts: unknown[] }) =>
        setStatus(`The server is working. ${progress.bankSize} questions are ready. Saved sessions: ${progress.attempts.length}.`),
      )
      .catch((error: Error) => setStatus(`The server did not answer: ${error.message}`));
  }, []);
  return (
    <main style={{ font: '1.1rem/1.6 system-ui, sans-serif', maxWidth: '36rem', margin: '3rem auto', padding: '0 1rem' }}>
      <h1>CAT4 Level F Prep</h1>
      <p>{status}</p>
      <p>The practice screens are not built yet.</p>
    </main>
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
