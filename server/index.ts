import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createApp } from './app';
import { readBank } from './db';

const root = fileURLToPath(new URL('../', import.meta.url));
const dataFolder = process.env.DATA_FOLDER ?? join(root, 'data');
const webFolder = join(root, 'web', 'dist');
const port = Number(process.env.PORT ?? 4444);

if (!existsSync(join(webFolder, 'index.html'))) {
  console.error('The app is not built yet. Run: npm run build');
  process.exit(1);
}

const { app } = createApp({ bank: readBank(join(root, 'data', 'bank.db')), dataFolder, webFolder });

/** Opens the default browser; if that fails the address is still printed. */
function openBrowser(url: string) {
  const [command, args] =
    process.platform === 'win32' ? ['cmd', ['/c', 'start', url]]
    : process.platform === 'darwin' ? ['open', [url]]
    : ['xdg-open', [url]];
  spawn(command as string, args as string[], { stdio: 'ignore', detached: true }).on('error', () => {}).unref();
}

app.listen(port, '127.0.0.1', (error?: Error) => {
  if (error) {
    console.error(`Could not start on port ${port}: ${error.message}. Is the app already running?`);
    process.exit(1);
  }
  const url = `http://127.0.0.1:${port}`;
  console.log(`CAT4 Prep is running at ${url}\nPress Ctrl+C to stop it.`);
  if (!process.env.NO_OPEN) openBrowser(url);
});
