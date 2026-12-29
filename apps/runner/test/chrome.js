import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { PICTURE_SCALE } from '../src/liveView.js';

const BINARY = process.env.CHROME_PATH ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

/** Chrome on this computer, with the same options as the browser on the household's server. */
export async function startChrome(port) {
  const profile = mkdtempSync(join(tmpdir(), 'hestia-runner-'));
  const browser = spawn(BINARY, [
    '--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, '--no-first-run', '--site-per-process', `--force-device-scale-factor=${PICTURE_SCALE}`, 'about:blank',
  ], { stdio: 'ignore' });
  const url = `http://127.0.0.1:${port}`;
  const close = () => { browser.once('exit', () => rmSync(profile, { recursive: true, force: true, maxRetries: 5 })); browser.kill(); };
  for (let attempt = 0; attempt < 100; attempt++) {
    if (await fetch(`${url}/json/version`).then((response) => response.ok, () => false)) return { url, close };
    await sleep(100);
  }
  close();
  throw new Error('Chromium did not start');
}
