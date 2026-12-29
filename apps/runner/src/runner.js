/** Takes the household's web jobs, one at a time. Each job gets a new browser and a new agent session. */
import { setTimeout as sleep } from 'node:timers/promises';
import { giveTurn } from './memberTurn.js';
import { ASKED_MEMBER, createStepLog, GOT_PAGE_BACK, opened } from './steps.js';
import { openWatchView, watchRequest } from './watchView.js';

const LOOK_EVERY_MS = 5_000;
const FOLLOW_EVERY_MS = 1_000;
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
    const tellStep = createStepLog((text) => hestia.addStep(job.id, text));
    const browser = await startBrowser(tellStep);
    const watching = await letMemberWatch(job, browser.gate, tellStep);
    current = {
      giveTurn: async (reason) => {
        let handed = false;
        const onHanded = () => { handed = true; tellStep(ASKED_MEMBER); };
        await watching.pause();
        try {
          return await giveTurn({ job, reason, gate: browser.gate, hestia, keys, lookEveryMs, onHanded, ...turnOptions });
        } finally {
          if (handed) tellStep(GOT_PAGE_BACK);
          watching.goOn();
        }
      },
      report: (reported) => { result ??= reported; },
    };
    void endWithTheJob(job.id, over);
    try {
      agentRun = runAgent(briefFor(job.brief));
      await Promise.race([agentRun, aborted(AbortSignal.any([over.signal, AbortSignal.timeout(LONGEST_JOB_MS)]))]);
    } finally {
      over.abort();
      current = null;
      await watching.end();
      await browser.close();
    }
    return result ?? { done: false, text: 'Hestia ended without a result. Try again, or do this one yourself.' };
  }

  /** The member can look at the page at any time, except in their own turn, when they use it. */
  async function letMemberWatch(job, gate, tellStep) {
    const { request, signed } = watchRequest(keys, LONGEST_JOB_MS);
    // To watch is a help. The job goes on without it.
    await hestia.letWatch(job.id, signed).catch((error) => log(`Job ${job.id} cannot be watched: ${error.message}`));
    const open = () => openWatchView({ request, keys, openSocket: () => hestia.openLive(job.id), attach: gate.attach });
    let view = open();
    let before = null;

    const follow = setInterval(async () => {
      const page = (await gate.openPages().catch(() => []))[0];
      if (!page || !view || gate.isHeld()) return;
      view.follow(page.targetId);
      const address = page.url.replace(/[?#].*/, '');
      // A page gets its title late, so it counts only when it is still there at the next look.
      if (before?.address === address && !before.told) {
        tellStep(opened(page));
        before.told = true;
      } else if (before?.address !== address) before = { address, told: false };
    }, FOLLOW_EVERY_MS);

    const pause = async () => { const old = view; view = null; await old?.close(); };
    return {
      pause,
      goOn: () => { view ??= open(); },
      end: async () => { clearInterval(follow); await pause(); view = null; },
    };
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
