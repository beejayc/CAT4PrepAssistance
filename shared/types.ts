import type { SubtestCode } from './exam';

export type Fill = 'none' | 'white' | 'black' | 'grey' | 'hatched';
export type LineStyle = 'solid' | 'dashed' | 'bold';

/** One drawn part of a figure. `points` is used by the polyline and polygon shapes. */
export interface SceneElement {
  shape: string;
  x: number;
  y: number;
  size: number;
  rotation: number;
  fill: Fill;
  line: LineStyle;
  points?: [number, number][];
  /** Mirrored left to right before turning. */
  flip?: boolean;
}

/** A figure stored as data and drawn by the shared renderer. Raw SVG is never stored. */
export interface Scene {
  width: number;
  height: number;
  elements: SceneElement[];
}

export type Stem =
  | { kind: 'words'; text: string }
  | { kind: 'numbers'; text: string }
  | { kind: 'figures'; scenes: Scene[]; columns: number };

export type Option = { kind: 'text'; text: string } | { kind: 'figure'; scene: Scene };

export interface ExplanationStep {
  text: string;
  scene?: Scene;
}

export const POOLS = [
  'practice',
  'mock1', 'mock2', 'mock3', 'mock4', 'mock5',
  'mock6', 'mock7', 'mock8', 'mock9', 'mock10',
] as const;
export type Pool = (typeof POOLS)[number];

export interface Question {
  id: string;
  subtest: SubtestCode;
  difficulty: 1 | 2 | 3;
  ruleTags: string[];
  seed: number;
  stem: Stem;
  options: Option[];
  answerIndex: number;
  explanation: ExplanationStep[];
  pool: Pool;
  signature: string;
}
