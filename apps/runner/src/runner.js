/** Takes the household's web jobs, one at a time. Each job gets a new browser and a new agent session. */
import { setTimeout as sleep } from 'node:timers/promises';
import { giveTurn } from './memberTurn.js';

const LOOK_EVERY_MS = 5_000;
/** Shorter than hestia-server's own limit, so that the member gets the runner's words. */
const LONGEST_JOB_MS = 40 * 60_000;

const briefFor = (brief) => `Do this web job. The member approved exactly these words:\n\n${brief}\n\nEnd with report_result.`;

const aborted = (signal) => new Promise((done) => { signal.addEventListener('abort', () => done(), { once: true }); });

/**
 * startBrowser gives { gate, close }. runAgent(message) resolves when the agent's run ends.
 */
export function createRunner({ hestia, keys, startBrowser, runAgent, log = console.log, lookEveryMs = LOOK_EVERY_MS, ...turnOptions }) {
  let current = null;
  let agentRun = Promise.resolve();

  async function doJob(job) {
    const over = new AbortController();
    let result = null;
    const browser = await startBrowser();
    current = {
      giveTurn: (reason) => giveTurn({ job, reason, gate: browser.gate, hestia, keys, lookEveryMs, ...turnOptions }),
      report: (reported) => { result ??= reported; },
    };
    void endWithTheJob(job.id, over);
    try {
      agentRun = runAgent(briefFor(job.brief));
      await Promise.race([agentRun, aborted(AbortSignal.any([over.signal, AbortSignal.timeout(LONGEST_JOB_MS)]))]);
    } finally {
      over.abort();
      current = null;
      await browser.close();
    }
    return result ?? { done: false, text: 'Hestia ended without a result. Try again, or do this one yourself.' };
  }

  async function endWithTheJob(id, over) {
    while (!over.signal.aborted) {
      await sleep(lookEveryMs, null, { signal: over.signal }).catch(() => {});
      const status = await hestia.statusOf(id).catch(() => 'WORKING');
      if (!['WORKING', 'NEEDS_MEMBER'].includes(status)) over.abort();
    }
  }

  /** Does the next job, if there is one. */
  async function next() {
    // The agent of a stopped job can still run. It must end first, or it could use the next job's browser.
    await agentRun.catch(() => {});
    const job = await hestia.takeNext();
    if (!job) return false;
    log(`Job ${job.id} starts`);
    const result = await doJob(job).catch((error) => {
      log(`Job ${job.id} failed: ${error.message}`);
      return { done: false, text: 'Hestia’s browser had a problem. Try again later.' };
    });
    await hestia.finish(job.id, result);
    log(`Job ${job.id} ends, done: ${result.done}`);
    return true;
  }

  return {
    currentJob: () => current,
    next,
    async runForEver() {
      for (;;) {
        const worked = await next().catch((error) => { log(`Hestia is not there: ${error.message}`); return false; });
        if (!worked) await sleep(lookEveryMs);
      }
    },
  };
}
