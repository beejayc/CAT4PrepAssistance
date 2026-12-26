import type { SubtestCode } from '../../shared/exam';
import type { Sitting } from './mocks';
import type { SectionRecord } from './stats';
import type { ExplanationStep, Option, Stem } from '../../shared/types';

export interface QuestionView {
  id: string;
  subtest: SubtestCode;
  stem: Stem;
  options: Option[];
  repeat: boolean;
}
export interface Feedback {
  correct: boolean;
  answerIndex: number;
  explanation: ExplanationStep[];
}
export interface SectionView {
  position: number;
  subtest: SubtestCode;
  status: 'waiting' | 'open' | 'submitted';
  questions: QuestionView[] | null;
  answers: Record<string, number>;
  feedback: Record<string, Feedback>;
  /** Null unless an open section has a time limit. */
  remainingMs: number | null;
}
export interface AttemptView {
  id: number;
  type: 'practice' | 'today' | 'mock';
  mock: number | null;
  timed: boolean;
  retake: boolean;
  feedback: 'each' | 'end';
  completed: boolean;
  sections: SectionView[];
}
export interface Results {
  id: number;
  type: AttemptView['type'];
  mock: number | null;
  timed: boolean;
  retake: boolean;
  sections: {
    subtest: SubtestCode;
    total: number;
    correct: number;
    questions: (QuestionView & Feedback & { choice: number | null })[];
  }[];
}

async function call<T>(method: string, path: string, body?: unknown): Promise<T> {
  const response = await fetch(`/api${path}`, {
    method,
    headers: body === undefined ? {} : { 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  }).catch(() => {
    throw new Error('The app has stopped. Start it again with npm start, then reload this page.');
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error((result as { error?: string }).error ?? 'Something went wrong.');
  return result as T;
}

export interface ProgressData {
  attempts: (Sitting & { id: number; createdAt: number })[];
  usedMocks: number[];
  sections: SectionRecord[];
}
export interface Worksheet {
  code: string;
  subtest: SubtestCode;
  questions: (Omit<QuestionView, 'repeat'> & { answerIndex: number; explanation: ExplanationStep[] })[];
}

export const api = {
  progress: () => call<ProgressData>('GET', '/progress'),
  createWorksheet: (options: { subtest: SubtestCode; difficulty: 1 | 2 | 3 | 'mixed'; count: number }) =>
    call<Worksheet>('POST', '/worksheets', options),
  worksheet: (code: string) => call<Worksheet>('GET', `/worksheets/${code}`),
  exportProgress: () => call<object>('GET', '/export'),
  importProgress: (file: unknown) => call<object>('POST', '/import', file),
  mock: (mock: number, timed: boolean) => call<AttemptView>('POST', '/mocks', { mock, timed }),
  today: () => call<AttemptView>('POST', '/today', {}),
  practice: (options: { subtest: SubtestCode; difficulty: 1 | 2 | 3 | 'mixed'; count: number; feedback: 'each' | 'end' }) =>
    call<AttemptView>('POST', '/practice', options),
  attempt: (id: number) => call<AttemptView>('GET', `/attempts/${id}`),
  results: (id: number) => call<Results>('GET', `/attempts/${id}/results`),
  start: (id: number, position: number) => call<SectionView>('POST', `/attempts/${id}/sections/${position}/start`, {}),
  answer: (id: number, position: number, question: string, choice: number | null, ms: number) =>
    call<Partial<Feedback>>('PUT', `/attempts/${id}/sections/${position}/answers/${question}`, { choice, ms }),
  submit: (id: number, position: number) => call<AttemptView>('POST', `/attempts/${id}/sections/${position}/submit`, {}),
};
