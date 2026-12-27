import { useCallback, useEffect, useState, type ChangeEvent } from 'react';
import { EXAM, getSubtest } from '../../shared/exam';
import { api, type ProgressData } from './api';
import { Icon, tone } from './Icon';
import { summarise } from './stats';

const percent = (v: number | null) => (v === null ? '–' : `${Math.round(v * 100)}%`);
const seconds = (v: number | null) => (v === null ? '–' : `${Math.round(v)} s`);
/** A week's plain date is read as local time; read as UTC it would show the day before in the Americas. */
const date = (at: number | string) =>
  new Date(typeof at === 'string' ? `${at}T12:00` : at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });

/** One line of weekly accuracy. A single series, so it needs no legend. */
function Trend({ title, weeks, values, className = '' }: { title: string; weeks: string[]; values: (number | null)[]; className?: string }) {
  const x = (i: number) => (weeks.length === 1 ? 120 : 34 + (i * 172) / (weeks.length - 1));
  const y = (v: number) => 90 - v * 80;
  const points = values.flatMap((v, i) => (v === null ? [] : [{ i, v }]));
  return (
    <figure className={`trend ${className}`}>
      <figcaption>{title}</figcaption>
      <svg viewBox="0 0 240 110" role="img" aria-label={`${title}: accuracy by week`}>
        {[0, 0.5, 1].map((v) => (
          <g key={v}>
            <line className="grid" x1="30" x2="232" y1={y(v)} y2={y(v)} />
            <text x="26" y={y(v) + 3} textAnchor="end">{v * 100}%</text>
          </g>
        ))}
        {/* Weeks with no work leave a gap in the line. */}
        {values.map((v, i) => {
          const next = values[i + 1];
          return v !== null && next != null && <line key={i} className="series" x1={x(i)} y1={y(v)} x2={x(i + 1)} y2={y(next)} />;
        })}
        {points.map(({ i, v }) => (
          <g key={i}>
            <circle className="dot" cx={x(i)} cy={y(v)} r="4" />
            <circle fill="transparent" cx={x(i)} cy={y(v)} r="10">
              <title>{`Week of ${date(weeks[i]!)}: ${percent(v)}`}</title>
            </circle>
          </g>
        ))}
        {weeks.length > 0 && <text x={x(0)} y="106" textAnchor="middle">{date(weeks[0]!)}</text>}
        {weeks.length > 1 && <text x={x(weeks.length - 1)} y="106" textAnchor="middle">{date(weeks.at(-1)!)}</text>}
      </svg>
    </figure>
  );
}

/** Saves progress to a file, or replaces it from one, to move between computers. */
function Transfer({ onLoaded }: { onLoaded: () => void }) {
  const [file, setFile] = useState<File>();
  const [message, setMessage] = useState('');

  const save = async () => {
    const url = URL.createObjectURL(new Blob([JSON.stringify(await api.exportProgress())], { type: 'application/json' }));
    const link = Object.assign(document.createElement('a'), { href: url, download: `cat4-progress-${new Date().toISOString().slice(0, 10)}.json` });
    link.click();
    URL.revokeObjectURL(url);
  };
  const replace = async () => {
    try {
      await api.importProgress(JSON.parse(await file!.text()));
      setMessage('Progress loaded. The progress that was here has been backed up.');
      setFile(undefined);
      onLoaded();
    } catch (e) {
      setMessage(`That file was not loaded: ${(e as Error).message}`);
    }
  };

  return (
    <section>
      <h2>Move to another computer</h2>
      <p><button type="button" onClick={() => void save().catch((e: Error) => setMessage(e.message))}>Save progress file</button></p>
      <label>
        Load a progress file
        <input type="file" accept="application/json,.json" onChange={(e: ChangeEvent<HTMLInputElement>) => setFile(e.target.files?.[0])} />
      </label>
      {file && (
        <p className="notice">
          This replaces all progress on this computer with the file's. A backup is saved first.{' '}
          <button type="button" onClick={() => void replace()}>Replace progress on this computer</button>
        </p>
      )}
      {message && <p role="status">{message}</p>}
    </section>
  );
}

export function Progress() {
  const [data, setData] = useState<ProgressData>();
  const [error, setError] = useState('');
  const load = useCallback(() => void api.progress().then(setData, (e: Error) => setError(e.message)), []);
  useEffect(load, [load]);

  if (error) return <p role="alert">{error}</p>;
  if (!data) return <p>Loading…</p>;
  const s = summarise(data.sections);
  const mocks = data.attempts.filter((a) => a.type === 'mock');
  const weeks = s.weeks.map((w) => w.week);

  return (
    <>
      <h1>Progress</h1>
      {s.overall.questions === 0 && mocks.length === 0 ? (
        <p>Nothing to show yet.</p>
      ) : (
        <>
          <p className="headline">
            <b>{percent(s.overall.accuracy)}</b> correct over {s.overall.questions} questions
          </p>
          <p className="hint">Finished sets only. Retakes and unfinished mocks are left out. These are raw scores, not CAT4 scores.</p>

          <section aria-label="Weak areas">
            <h2>Weak areas</h2>
            {s.weak.length === 0 ? (
              <p>No subtest is below 70% in recent work.</p>
            ) : (
              <ul>
                {s.weak.map((w) => (
                  <li key={w.subtest}>
                    {getSubtest(w.subtest).name}: {percent(w.accuracy)} recently. <a href={`#/lesson/${w.subtest}`}>Lesson</a> ·{' '}
                    <a href={`#/practice/${w.subtest}`}>Practise</a>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <h2>Accuracy by week</h2>
          <div className="trends">
            <Trend title="Overall" weeks={weeks} values={s.weeks.map((w) => w.overall)} />
            {s.batteries.map((b) => (
              <Trend key={b.battery} className={tone(EXAM.find((x) => x.battery === b.battery)!.code)} title={b.battery} weeks={weeks} values={s.weeks.map((w) => w.batteries[b.battery])} />
            ))}
          </div>
          <table>
            <caption>Week by week</caption>
            <thead>
              <tr>
                <th>Week of</th>
                <th>Overall</th>
                {s.batteries.map((b) => <th key={b.battery}>{b.battery}</th>)}
              </tr>
            </thead>
            <tbody>
              {s.weeks.map((w) => (
                <tr key={w.week}>
                  <th scope="row">{date(w.week)}</th>
                  <td>{percent(w.overall)}</td>
                  {s.batteries.map((b) => <td key={b.battery}>{percent(w.batteries[b.battery])}</td>)}
                </tr>
              ))}
            </tbody>
          </table>

          <table>
            <caption>By subtest</caption>
            <thead>
              <tr><th>Subtest</th><th>Questions</th><th>Accuracy</th><th>Your pace</th><th>Exam pace</th></tr>
            </thead>
            <tbody>
              {s.subtests.map((t) => (
                <tr key={t.subtest} className={tone(t.subtest)}>
                  <th scope="row"><Icon name={t.subtest} />{getSubtest(t.subtest).name}</th>
                  <td>{t.questions}</td>
                  <td className="meter" style={{ backgroundSize: `${(t.accuracy ?? 0) * 100}% 4px` }}>{percent(t.accuracy)}</td>
                  <td>{seconds(t.seconds)}</td>
                  <td>{seconds(t.examSeconds)}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <table>
            <caption>By battery</caption>
            <thead>
              <tr><th>Battery</th><th>Questions</th><th>Accuracy</th><th>Your pace</th></tr>
            </thead>
            <tbody>
              {s.batteries.map((b) => (
                <tr key={b.battery}>
                  <th scope="row">{b.battery}</th>
                  <td>{b.questions}</td>
                  <td>{percent(b.accuracy)}</td>
                  <td>{seconds(b.seconds)}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <table>
            <caption>Mock exams</caption>
            <thead>
              <tr><th>Mock</th><th>Date</th><th>How</th><th>Score</th></tr>
            </thead>
            <tbody>
              {mocks.length === 0 && (
                <tr><td colSpan={4}>No mock exams yet.</td></tr>
              )}
              {mocks.map((m) => (
                <tr key={m.id}>
                  <th scope="row">Mock {m.mock}</th>
                  <td>{date(m.completedAt ?? m.createdAt)}</td>
                  <td>{m.timed ? 'timed' : 'untimed'}{m.retake && ', retake'}</td>
                  <td>
                    {m.completedAt === null ? 'not finished' : <a href={`#/session/${m.id}`}>{m.correct} out of {m.total}</a>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
      <Transfer onLoaded={load} />
    </>
  );
}
