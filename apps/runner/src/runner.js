/** Takes the household's web jobs, one at a time. Each job gets a new browser and a new agent session. */
import { setTimeout as sleep } from 'node:timers/promises';
import { giveTurn, newMemory, tellSessions } from './memberTurn.js';
import { createSessions } from './sessions.js';
import { createStepLog, opened, signedInAt } from './steps.js';
import { openWatchView, watchRequest } from './watchView.js';

const LOOK_EVERY_MS = 5_000;
const FOLLOW_EVERY_MS = 1_000;
/** Shorter than hestia-server's own limit, so that the member gets the runner's words. */
const LONGEST_JOB_MS = 40 * 60_000;
/** The member started the job just now, so their phone is mostly there. Without it the job starts too. */
const PHONE_WAIT_MS = 8_000;

const briefFor = (brief, sites) => [
  `Do this web job. The member approved exactly these words:\n\n${brief}`,
  sites.length && `The member can be signed in already at ${sites.join(' and ')}. Look before you ask them to sign in.`,
  'End with report_result.',
].filter(Boolean).join('\n\n');

/** hestia-server can change the spaces in a brief. */
const wordsOf = (brief) => String(brief).replace(/\s+/g, ' ').trim();

const NO_RESULT = { done: false, text: 'Hestia ended without a result. Try again, or do this one yourself.' };
/** The chat makes a button from the last line. */
const withLink = ({ done, text }, link) => ({ done, text: link && !done ? `${text}\n\nCarry on here: ${link}` : text });

const aborted = (signal) => new Promise((done) => { signal.addEventListener('abort', () => done(), { once: true }); });

/**
 * startBrowser gives { gate, close }. runAgent(message) resolves when the agent's run ends.
 */
export function createRunner({ hestia, keys, startBrowser, runAgent, log = console.log, lookEveryMs = LOOK_EVERY_MS, phoneWaitMs = PHONE_WAIT_MS, ...turnOptions }) {
  let current = null;
  let agentRun = Promise.resolve();

  async function doJob(job) {
    const over = new AbortController();
    let result = null;
    const tellStep = createStepLog((text) => hestia.addStep(job.id, text));
    // The phone can connect while the browser starts.
    const starting = startBrowser(tellStep);
    starting.catch(() => {});
    const watching = await letMemberWatch(job, starting, tellStep);
    const browser = await starting.catch(async (error) => { await watching.end(); throw error; });
    const sessions = createSessions({ gate: browser.gate, allowHttp: turnOptions.allowHttp });
    const memory = newMemory();
    current = {
      giveTurn: async (ask) => {
        await watching.pause();
        try {
          return await giveTurn({ job, ask, gate: browser.gate, hestia, keys, lookEveryMs, tellStep, memory, sessions, ...turnOptions });
        } finally {
          watching.goOn();
        }
      },
      report: (reported) => { result ??= reported; },
    };
    void endWithTheJob(job.id, over);
    const end = aborted(AbortSignal.any([over.signal, AbortSignal.timeout(LONGEST_JOB_MS)]));
    try {
      const sites = await signInAgain(job, sessions, Promise.race([watching.phoneKept, sleep(phoneWaitMs), end]));
      sites.forEach((site) => tellStep(signedInAt(site)));
      if (!over.signal.aborted) agentRun = runAgent(briefFor(job.brief, sites));
      await Promise.race([agentRun, end]);
    } finally {
      over.abort();
      current = null;
      await tellSessions(sessions, watching.tell);
      await watching.end();
      await browser.close();
    }
    return withLink(result ?? NO_RESULT, memory.link);
  }

  /**
   * Puts back what the phone kept for the sites of this job, and gives their names. The phone also says which brief the
   * member approved on it. hestia-server gives the runner its brief, so without this check it could use the sessions for
   * a brief of its own.
   */
  async function signInAgain(job, sessions, phoneKept) {
    const given = await phoneKept;
    if (!given?.sessions.length || wordsOf(given.brief) !== wordsOf(job.brief)) return [];
    return sessions.putBack(given.sessions).catch((error) => { log(`Job ${job.id} starts without the member's sessions: ${error.message}`); return []; });
  }

  /** The member can look at the page while the agent works. In their own turn, the page goes to their phone. */
  async function letMemberWatch(job, starting, tellStep) {
    const { request, signed } = watchRequest(keys, LONGEST_JOB_MS);
    // To watch is a help. The job goes on without it.
    await hestia.letWatch(job.id, signed).catch((error) => log(`Job ${job.id} cannot be watched: ${error.message}`));
    let keep;
    const phoneKept = new Promise((resolve) => { keep = resolve; });
    const attach = async (targetId) => (await starting).gate.attach(targetId);
    const open = () => openWatchView({ request, keys, openSocket: () => hestia.openLive(job.id), attach, onSessions: keep });
    let view = open();
    let before = null;
    let ended = false;

    const follow = setInterval(async () => {
      const gate = await starting.then((browser) => browser.gate, () => null);
      const page = (await gate?.openPages().catch(() => []))?.[0];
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
      /** The first message of the phone, with what it kept from the earlier jobs. */
      phoneKept,
      tell: (message) => view?.tell(message),
      pause,
      // A stopped job can end before the member's turn does.
      goOn: () => { if (!ended) view ??= open(); },
      end: async () => { ended = true; clearInterval(follow); await pause(); },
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
