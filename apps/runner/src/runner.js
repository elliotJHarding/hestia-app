/** Takes the household's web jobs, one at a time. Each job gets a new browser and a new agent session. */
import { setTimeout as sleep } from 'node:timers/promises';
import { giveTurn, newMemory, tellSessions, TURN_MS } from './memberTurn.js';
import { askQuestions, newsFor } from './memberWords.js';
import { enlargeWindow } from './browserWindow.js';
import { readDocument } from './documentReader.js';
import { createPageReader } from './pageReader.js';
import { createSessions } from './sessions.js';
import { createStepLog, opened, signedInAt } from './steps.js';
import { openWatchView, watchRequest } from './watchView.js';

const LOOK_EVERY_MS = 5_000;
/** A member waits in a chat for the start of a look-up. */
const LOOK_FOR_JOBS_EVERY_MS = 2_000;
const FOLLOW_EVERY_MS = 1_000;
/** Shorter than hestia-server's own limit, so that the member gets the runner's words. */
const LONGEST_JOB_MS = 40 * 60_000;
const LONGEST_LOOK_UP_MS = 8 * 60_000;
/** After this, an answer that is not complete helps the member more than a complete one later. */
const GOOD_LOOK_UP_MS = 2.5 * 60_000;
/** The member started the job just now, so their phone is mostly there. Without it the job starts too. */
const PHONE_WAIT_MS = 8_000;

const briefFor = ({ brief, said }, sites) => [
  `Do this web job. The member approved exactly these words:\n\n${brief}`,
  said && `An earlier try of this job stopped while the member was away. They already said this, so use it and do not ask for it again:\n\n${said}`,
  sites.length && `The member can be signed in already at ${sites.join(' and ')}. Look before you ask them to sign in.`,
  'End with report_result.',
].filter(Boolean).join('\n\n');

const lookUpFor = (brief) => [
  `Look this up for a member who waits in a chat:\n\n${brief}`,
  'Nobody approved this job, so it only reads: no sign-in, no order, no form that sends something. Follow "When you look something up" in your rules.',
  'Aim for an answer within 2 minutes. End with report_result.',
].join('\n\n');

const HURRY = 'You used the time for this look-up. Call report_result now with what you have, and say in one line what you did not check.';

/** hestia-server can change the spaces in a brief. */
const wordsOf = (brief) => String(brief).replace(/\s+/g, ' ').trim();

const NO_RESULT = { done: false, text: 'Hestia ended without a result. Try again, or do this one yourself.' };
/** The chat makes a button from the last line. */
const withLink = (result, link) => (link && !result.done ? { ...result, text: `${result.text}\n\nCarry on here: ${link}` } : result);

/** Of the page that is open last. Undefined when none is. */
async function hostOf(gate) {
  const page = (await gate.openPages().catch(() => [])).at(-1);
  return page && new URL(page.url).host;
}

const aborted = (signal) => new Promise((done) => { signal.addEventListener('abort', () => done(), { once: true }); });

/**
 * startBrowser gives { gate, close }. runAgent(message) resolves when the agent's run ends.
 */
export function createRunner({ hestia, keys, startBrowser, runAgent, log = console.log, lookEveryMs = LOOK_EVERY_MS, phoneWaitMs = PHONE_WAIT_MS, goodLookUpMs = GOOD_LOOK_UP_MS, ...turnOptions }) {
  let current = null;
  let agentRun = Promise.resolve();

  async function doJob(job) {
    const over = new AbortController();
    const startedAt = Date.now();
    let result = null;
    let markReported;
    const reported = new Promise((resolve) => { markReported = resolve; });
    const tellStep = createStepLog((text) => hestia.addStep(job.id, text), { eachOnce: job.lookUp });
    // The phone can connect while the browser starts.
    const starting = startBrowser(tellStep);
    starting.catch(() => {});
    const watching = await letMemberWatch(job, starting, tellStep);
    const browser = await starting.catch(async (error) => { await watching.end(); throw error; });
    await enlargeWindow(browser.gate).catch((error) => log(`The window keeps its size: ${error.message}`));
    if (job.lookUp) browser.gate.onlyLookUp();
    const sessions = createSessions({ gate: browser.gate, allowHttp: turnOptions.allowHttp });
    const memory = newMemory();
    // The site comes from the browser, not from the agent.
    const report = async (given) => {
      result ??= { ...given, site: await hostOf(browser.gate) };
      markReported();
    };
    current = job.lookUp ? {
      readPages: createPageReader({ gate: browser.gate, onRead: (page) => tellStep(opened(page)), allowHttp: turnOptions.allowHttp }),
      hurry: () => (Date.now() - startedAt > goodLookUpMs ? HURRY : null),
      report,
    } : {
      giveTurn: async (ask) => {
        await watching.pause();
        try {
          return await giveTurn({ job, ask, gate: browser.gate, hestia, keys, lookEveryMs, tellStep, memory, sessions, ...turnOptions });
        } finally {
          watching.goOn();
        }
      },
      askQuestions: (questions) => askQuestions({ job, questions, gate: browser.gate, hestia, lookEveryMs, turnMs: turnOptions.turnMs ?? TURN_MS, tellStep, memory }),
      takeNews: () => newsFor(hestia, job.id),
      readDocument: (url) => readDocument({ gate: browser.gate, url, allowHttp: turnOptions.allowHttp }),
      report,
    };
    void endWithTheJob(job.id, over);
    const end = aborted(AbortSignal.any([over.signal, AbortSignal.timeout(job.lookUp ? LONGEST_LOOK_UP_MS : LONGEST_JOB_MS)]));
    try {
      // A look-up has no login to put back, so it does not wait for the phone.
      const sites = job.lookUp ? [] : await signInAgain(job, sessions, Promise.race([watching.phoneKept, sleep(phoneWaitMs), end]));
      sites.forEach((site) => tellStep(signedInAt(site)));
      if (!over.signal.aborted) agentRun = runAgent(job.lookUp ? lookUpFor(job.brief) : briefFor(job, sites));
      // The agent still writes some words after its result. The member does not wait for them.
      await Promise.race([agentRun, reported, end]);
    } finally {
      over.abort();
      current = null;
      await tellSessions(sessions, watching.tell);
      await watching.end();
      await browser.close();
    }
    if (memory.unanswered && !memory.sent && !result?.done) return { done: false, text: result?.text ?? '', facts: result?.facts, site: result?.site, paused: true };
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
        if (!worked) await sleep(LOOK_FOR_JOBS_EVERY_MS);
      }
    },
  };
}
