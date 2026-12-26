import { renderScene } from '../../shared/render-svg';
import type { ExplanationStep, Option, Scene, Stem, Question } from '../../shared/types';

export const LETTERS = ['A', 'B', 'C', 'D', 'E'];

/** Scenes come from the bank and are drawn by our own renderer, so the markup is safe. */
export function Figure({ scene, size }: { scene: Scene; size: number }) {
  return <span className="figure" dangerouslySetInnerHTML={{ __html: renderScene(scene, size) }} />;
}

export function StemView({ stem, subtest }: { stem: Stem; subtest: Question['subtest'] }) {
  if (stem.kind !== 'figures') return <p className="stem">{stem.text}</p>;
  if (subtest !== 'FM') {
    return (
      <div className="row">
        {stem.scenes.map((scene, i) => <Figure key={i} scene={scene} size={110} />)}
      </div>
    );
  }
  return (
    <div className="matrix" style={{ gridTemplateColumns: `repeat(${stem.columns}, 96px)` }}>
      {stem.scenes.map((scene, i) => <span key={i} className="cell"><Figure scene={scene} size={90} /></span>)}
      <span className="cell missing">?</span>
    </div>
  );
}

interface OptionsProps {
  options: Option[];
  chosen: number | null;
  /** Set once the question has been marked. */
  answerIndex?: number;
  onChoose?: (index: number) => void;
}

export function Options({ options, chosen, answerIndex, onChoose }: OptionsProps) {
  const marked = answerIndex !== undefined;
  return (
    <div className="options">
      {options.map((option, i) => {
        const state = marked && i === answerIndex ? 'right' : marked && i === chosen ? 'wrong' : i === chosen ? 'chosen' : '';
        const note =
          state === 'right' ? (i === chosen ? '✓ correct, your answer' : '✓ correct') : state === 'wrong' ? '✗ your answer' : '';
        return (
          <button
            key={i}
            type="button"
            className={`option ${state}`}
            data-option={i}
            aria-pressed={i === chosen}
            disabled={marked || !onChoose}
            onClick={() => onChoose?.(i)}
          >
            <b>{LETTERS[i]}</b>
            {option.kind === 'text' ? <span>{option.text}</span> : <Figure scene={option.scene} size={96} />}
            {note && <small>{note}</small>}
          </button>
        );
      })}
    </div>
  );
}

export function Explanation({ steps }: { steps: ExplanationStep[] }) {
  return (
    <div className="explanation">
      {steps.map((step, i) => (
        <div key={i}>
          {step.scene && <Figure scene={step.scene} size={130} />}
          <p>{step.text}</p>
        </div>
      ))}
    </div>
  );
}
