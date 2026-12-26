import { mkdtempSync, rmSync } from 'node:fs';
import type { Server } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createApp } from '../../server/app';
import { readBank } from '../../server/db';

export const bank = readBank(fileURLToPath(new URL('../../data/bank.db', import.meta.url)));
export const byId = new Map(bank.map((q) => [q.id, q]));

/** A server on a spare port with a clock the test controls and its own progress file. */
export async function startServer(folder = mkdtempSync(join(tmpdir(), 'cat4-'))) {
  const clock = { now: Date.UTC(2027, 0, 1, 9, 0, 0) };
  const { app, close } = createApp({ bank, dataFolder: folder, now: () => clock.now });
  const server = await new Promise<Server>((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  const port = (server.address() as { port: number }).port;

  const call = async (method: string, path: string, body?: unknown) => {
    const response = await fetch(`http://127.0.0.1:${port}${path}`, {
      method,
      headers: body === undefined ? {} : { 'content-type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const text = await response.text();
    return { status: response.status, body: (text ? JSON.parse(text) : null) as any, text };
  };

  const stop = async () => {
    await new Promise((resolve) => server.close(resolve));
    close();
  };
  return { clock, call, stop, folder, port, remove: () => rmSync(folder, { recursive: true, force: true }) };
}
export type TestServer = Awaited<ReturnType<typeof startServer>>;
