import { existsSync } from 'node:fs';
import { join } from 'node:path';
import express, { type ErrorRequestHandler, type Request } from 'express';
import type { Question } from '../shared/types';
import { openProgress } from './db';
import { HttpError, check } from './errors';
import { createService } from './service';

export interface AppOptions {
  bank: Question[];
  /** Holds progress.db and backups. */
  dataFolder: string;
  now?: () => number;
  /** The built web app, if it exists. */
  webFolder?: string;
}

const number = (value: unknown) => {
  const n = Number(value);
  check(Number.isInteger(n) && n >= 0, 'No such page.', 404);
  return n;
};
const body = (request: Request): Record<string, unknown> => {
  check(request.is('application/json') && typeof request.body === 'object' && request.body, 'Send JSON.');
  return request.body as Record<string, unknown>;
};

export function createApp({ bank, dataFolder, now = Date.now, webFolder }: AppOptions) {
  const db = openProgress(join(dataFolder, 'progress.db'));
  const service = createService(bank, db, dataFolder, now);
  const app = express();
  app.disable('x-powered-by');

  app.use((request, _response, next) => {
    // Stops other web sites reaching the server through a look-alike address.
    check(/^(127\.0\.0\.1|localhost)(:\d+)?$/.test(request.headers.host ?? ''), 'Local use only.', 403);
    next();
  });
  app.use('/api', express.json({ limit: '50mb' }), (_request, response, next) => {
    response.set('cache-control', 'no-store');
    service.expire();
    next();
  });

  app.post('/api/practice', (req, res) => void res.json(service.startPractice(body(req))));
  app.post('/api/today', (req, res) => {
    body(req);
    res.json(service.startToday());
  });
  app.post('/api/mocks', (req, res) => void res.json(service.startMock(body(req))));
  app.get('/api/attempts/:id', (req, res) => void res.json(service.attempt(number(req.params.id))));
  app.get('/api/attempts/:id/results', (req, res) => void res.json(service.results(number(req.params.id))));
  app.post('/api/attempts/:id/sections/:position/start', (req, res) =>
    void res.json(service.startSection(number(req.params.id), number(req.params.position))));
  app.put('/api/attempts/:id/sections/:position/answers/:question', (req, res) =>
    void res.json(service.saveAnswer(number(req.params.id), number(req.params.position), req.params.question, body(req))));
  app.post('/api/attempts/:id/sections/:position/submit', (req, res) =>
    void res.json(service.submitSection(number(req.params.id), number(req.params.position))));
  app.get('/api/progress', (_req, res) => void res.json(service.progress()));
  app.post('/api/worksheets', (req, res) => void res.json(service.createWorksheet(body(req))));
  app.get('/api/worksheets/:code', (req, res) => void res.json(service.worksheet(req.params.code)));
  app.get('/api/export', (_req, res) => void res.json(service.exportProgress()));
  app.post('/api/import', (req, res) => void res.json(service.importProgress(body(req))));
  app.use('/api', () => {
    throw new HttpError(404, 'No such page.');
  });

  if (webFolder && existsSync(webFolder)) {
    app.use(express.static(webFolder));
    app.use((request, response, next) => {
      if (request.method !== 'GET') return next();
      response.sendFile('index.html', { root: webFolder });
    });
  }

  const onError: ErrorRequestHandler = (error, _request, response, _next) => {
    // Body parsing errors carry their own status.
    const status = error instanceof HttpError ? error.status : (error as { status?: number }).status ?? 500;
    if (status >= 500) console.error(error);
    response.status(status).json({ error: status >= 500 ? 'Something went wrong.' : (error as Error).message });
  };
  app.use(onError);

  return { app, close: () => db.close() };
}
