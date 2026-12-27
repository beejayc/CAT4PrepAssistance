/** Small drawings that mark each subtest and screen. Decoration only: the words beside them say what they are. */
import { EXAM, type SubtestCode } from '../../shared/exam';

const TONES = { 'Non-Verbal': 'nonverbal', Verbal: 'verbal', Quantitative: 'number', Spatial: 'spatial' } as const;
/** The class that gives something its battery's colour. */
export const tone = (code: SubtestCode) => `tone-${TONES[EXAM.find((s) => s.code === code)!.battery]}`;

const DRAWINGS = {
  FC: <><circle cx="6.5" cy="7" r="4" /><rect x="13.5" y="3" width="8" height="8" rx="1" /><path d="M12 13.5 17 21H7z" /></>,
  FM: <><rect x="3" y="3" width="8" height="8" rx="1" /><rect x="13" y="3" width="8" height="8" rx="1" /><rect x="3" y="13" width="8" height="8" rx="1" /><path d="M15.5 15.5a2 2 0 1 1 2.6 2v.7M18 21h.01" /></>,
  VC: <><path d="M3 4h18v12H10l-5 4v-4H3z" /><path d="M7 8.5h10M7 12h6" /></>,
  VA: <><circle cx="6" cy="6.5" r="3" /><circle cx="18" cy="6.5" r="3" /><rect x="3" y="14.5" width="6" height="6" rx="1" /><rect x="15" y="14.5" width="6" height="6" rx="1" /><path d="M11 6.5h2M11 17.5h2" /></>,
  NA: <><rect x="2.5" y="7" width="7" height="10" rx="1.5" /><path d="M11 12h6M14.5 8.5 18 12l-3.5 3.5M21.5 7v10" /></>,
  NS: <path d="M3 21v-4h5v-5h5V7h5V3h3v18z" />,
  FA: <><path d="M4 4h11l5 5v11H4z" /><path d="M15 4v5h5" /><circle cx="10" cy="14" r="2.5" /></>,
  FR: <><path d="M12 3 21 20H3z" /><path d="M6 9l13 6M3 15l12-9" /></>,
  practice: <><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="4.5" /><path d="M12 12h.01" /></>,
  lessons: <><path d="M12 6C9.5 4 6 4 3 5v14c3-1 6.500-1 9 1 2.500-2 6-2 9-1V5c-3-1-6.500-1-9 1z" /><path d="M12 6v14" /></>,
  mocks: <><circle cx="12" cy="13" r="8" /><path d="M12 9v4l3 2M9.5 2h5" /></>,
  worksheets: <><path d="M6 2h9l4 4v16H6z" /><path d="M9 10h7M9 14h7M9 18h4" /></>,
  progress: <path d="M4 21V13M10 21V8M16 21v-6M22 21V3M2 21h21" />,
  home: <path d="M3 11 12 4l9 7M6 10v10h12V10" />,
};

export function Icon({ name }: { name: keyof typeof DRAWINGS }) {
  return (
    <svg className="icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      {DRAWINGS[name]}
    </svg>
  );
}

/** A block of puzzle shapes for the home page panel. */
export function ShapeQuilt() {
  return (
    <svg className="quilt" viewBox="0 0 150 150" aria-hidden="true">
      <g fill="#ffc83d"><circle cx="25" cy="25" r="17" /><path d="M125 8 143 42h-36z" /><rect x="58" y="108" width="34" height="34" rx="4" /></g>
      <g fill="#fff"><rect x="58" y="8" width="34" height="34" rx="4" /><path d="m25 58 17 17-17 17L8 75z" /><circle cx="125" cy="125" r="17" /></g>
      <g fill="none" stroke="#fff" strokeWidth="4" strokeLinejoin="round">
        <circle cx="75" cy="75" r="15" /><rect x="110" y="60" width="30" height="30" rx="3" /><path d="M25 108 43 142H7z" />
      </g>
    </svg>
  );
}

/** How far through a set of questions. The words next to it already say so. */
export const Track = ({ at, of }: { at: number; of: number }) => (
  <div className="track" aria-hidden="true"><i style={{ width: `${(at / of) * 100}%` }} /></div>
);
