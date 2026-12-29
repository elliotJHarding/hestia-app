/** `hestia-runner` runs the household's web jobs. `hestia-runner pair` shows the code for a phone. */
import { execFile, spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { promisify } from 'node:util';
import qrcode from 'qrcode-terminal';
import { startAgentTools } from './agentTools.js';
import { startBrowserGate } from './browserGate.js';
import { connectHestia } from './hestia.js';
import { loadKeys } from './keys.js';
import { createRunner } from './runner.js';

const configPath = process.env.HESTIA_RUNNER_CONFIG ?? join(process.env.HOME, '.hestia-runner/config.json');
const config = JSON.parse(readFileSync(configPath, 'utf8'));
const keys = loadKeys(join(dirname(configPath), 'keys.json'));
const run = promisify(execFile);

if (process.argv[2] === 'pair') {
  qrcode.generate(keys.pairingLink, { small: true });
  console.log(`In Hestia on the phone: Household, then Hestia's browser. Scan this, or enter:\n${keys.pairingLink}`);
  process.exit();
}

const hestia = connectHestia({ apiUrl: config.apiUrl, token: config.hestiaToken });

async function startBrowser(onStep) {
  await run(config.browser.start[0], config.browser.start.slice(1));
  await until(() => fetch(`${config.browser.url}/json/version`, {
    headers: { authorization: `Basic ${Buffer.from(`openclaw:${config.browser.token}`).toString('base64')}` },
  }).then((response) => response.ok, () => false));
  const gate = await startBrowserGate({ browserUrl: config.browser.url, browserToken: config.browser.token, onStep, ...config.gate });
  return {
    gate,
    close: async () => {
      await gate.close();
      await run(config.browser.stop[0], config.browser.stop.slice(1));
    },
  };
}

async function until(ready) {
  for (let attempt = 0; attempt < 60; attempt++) {
    if (await ready()) return;
    await sleep(500);
  }
  throw new Error('The browser did not start');
}

/** The brief goes in through stdin: the list of processes shows a command's words to everybody on the computer. */
function runAgent(message) {
  const sessionKey = `agent:runner:web-job-${Date.now()}`;
  const [command, ...args] = config.agentCommand.map((part) => part.replace('{session}', sessionKey));
  return new Promise((ended, failed) => {
    const agent = spawn(command, args, { stdio: ['pipe', 'ignore', 'inherit'] });
    agent.on('error', failed);
    agent.on('close', (code) => (code === 0 ? ended() : failed(new Error(`The agent ended with ${code}`))));
    agent.stdin.end(message);
  });
}

let tools = null;
// allowHttp is for a test site on this computer only.
const runner = createRunner({ hestia, keys, startBrowser, allowHttp: config.allowHttp === true, runAgent: (message) => { tools.forgetTurn(); return runAgent(message); } });
tools = await startAgentTools({ currentJob: runner.currentJob, ...config.tools });
console.log('The runner waits for jobs');
await runner.runForEver();
