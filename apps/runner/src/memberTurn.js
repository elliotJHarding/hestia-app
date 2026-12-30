/** Asks the member for something that only they can give. The agent learns only the outcome. */
import { randomUUID } from 'node:crypto';
import { setTimeout as sleep } from 'node:timers/promises';
import { signTurn } from '@meals_client/live/protocol';
import { ASKS } from './asks.js';
import { clearSecrets, readOrigin } from './focusedField.js';
import { openMemberLink } from './memberLink.js';
import { loginStep } from './pageAsks.js';
import { hideRefusal } from './pressGuard.js';
import { REAL_PAGE } from './realPage.js';

const LONGEST_REASON = 200;
const TURN_MS = 20 * 60_000;
const KINDS = { ...ASKS, page: REAL_PAGE };

export const OUTCOMES = {
  page_done: 'The member finished on their phone, and this browser opened the page again with their progress. Read it. If it still wants the same thing, ask once more.',
  cannot_move: 'The member cannot do this step on their phone, and you cannot do it either. Do not ask again. Call report_result with done false: say what you found and how far you came. Hestia adds the link.',
  signed_in: 'The login was entered and sent, and the sign-in form is gone. Read the page. It can want a code (ask_code).',
  wrong_login: 'The login was entered and sent, but the page still has a sign-in form. Read the page. If it says that the login was wrong, call ask_sign_in once more.',
  entered_code: 'The code was entered and sent. Read the page.',
  pressed: 'The member approved, and Hestia pressed the button. Do not press it again. Read the page, and wait for its confirmation.',
  changed: 'The page changed before the answer, so Hestia did nothing. Read the page and ask again.',
  other_site: 'The site moved to another address to sign in. Read the page, then call ask_sign_in again.',
  failed: 'The page did not take the answer. Read the page. If it still asks, call ask_member.',
  try_sign_in: 'This page has a sign-in form. Call ask_sign_in: that is much easier for the member. Call ask_member only if it does not work.',
  no_login: 'This page has no sign-in form. Open it first. If the form is unusual, call ask_member.',
  no_code_field: 'This page has no field for a code that Hestia can find. Call ask_member.',
  no_button: 'This page does not have exactly one button with these words. Give the words exactly as on the button, or call ask_member.',
  not_on_page: 'A fact is not on this page. Copy each value exactly as the page shows it.',
  fact_missing: 'The page shows a price or a date that is not in your facts. Add the total price and the date, exactly as the page shows them.',
  takes_money: 'The member must do this on the page itself: it can take money, or it accepts something in their name. Call ask_member.',
  no_answer: 'The member did not answer. End the job, and report how far you came.',
  stopped: 'The member stopped the job. Do nothing more.',
  no_page: 'Open exactly one page first, the one that the member must use. Close the other tabs.',
  not_secure: 'This page has no secure address (https). Do not use this site.',
};

/** What the runner must know about the earlier turns of a job. */
export const newMemory = () => ({
  /** The kinds of request that the agent already tried. */
  askedBefore: new Set(),
  /** Where a login was already sent. */
  loginsSentTo: new Set(),
  finishedPages: [],
  /** Where the member can go on by themselves, when a site does not take the move to the phone. */
  link: null,
});

export async function giveTurn({ job, ask, gate, hestia, keys, allowHttp = false, lookEveryMs, turnMs = TURN_MS, tellStep, memory, sessions }) {
  const kind = KINDS[ask.kind];
  const isPage = kind === REAL_PAGE;
  if (isPage && memory.link) return 'cannot_move';
  gate.hold();
  let page = null;
  try {
    page = await gate.openPage();
    return page ? await askMember() : 'no_page';
  } finally {
    await page?.close();
    gate.release();
  }

  async function askMember() {
    // The site comes from the browser, not from the agent.
    const origin = await page.run(readOrigin);
    if (!origin.startsWith('https://') && !allowHttp) return 'not_secure';
    const hasEasierWay = isPage && !memory.askedBefore.has('sign_in') && (await page.run(loginStep));
    memory.askedBefore.add(hasEasierWay ? 'sign_in' : ask.kind);
    if (hasEasierWay) return 'try_sign_in';
    const { refuse, ...shown } = await kind.prepare({ page, ask, origin, memory });
    if (refuse) return refuse;
    const turn = {
      id: randomUUID(), origin, reason: String(ask.reason ?? '').slice(0, LONGEST_REASON), expiresAt: Date.now() + turnMs,
      ...(!isPage && { kind: ask.kind }), ...shown,
    };
    const stop = new AbortController();
    const timeout = AbortSignal.timeout(turnMs);
    try {
      await page.run(hideRefusal);
      if ((await hestia.needMember(job.id, signTurn(turn, keys.signSecretKey))) !== 'NEEDS_MEMBER') return 'stopped';
      tellStep(kind.asked(turn));
      void stopWhenTheJobStops(hestia, job.id, stop, lookEveryMs);
      const answered = await hearAnswer(turn, AbortSignal.any([stop.signal, timeout]));
      if (!answered) {
        if (timeout.aborted) await hestia.goOn(job.id);
        return timeout.aborted ? 'no_answer' : 'stopped';
      }
      const { outcome, words = outcome } = answered;
      const step = kind.ended[outcome];
      if (step) tellStep(typeof step === 'function' ? step(turn) : step);
      return (await hestia.goOn(job.id)) === 'WORKING' ? words : 'stopped';
    } finally {
      stop.abort();
    }
  }

  /** The outcome of the member's answer, or null when the signal comes first. */
  async function hearAnswer(turn, signal) {
    let isOver = false;
    let end;
    const ended = new Promise((resolve) => { end = (outcome) => { isOver = true; resolve(outcome); }; });
    signal.addEventListener('abort', () => end(null));
    if (signal.aborted) end(null);

    // The agent's client normally closes these, but it is held. An open dialog stops the page.
    page.onEvent = ({ method, params }) => {
      if (method === 'Page.javascriptDialogOpening') void page.send('Page.handleJavaScriptDialog', { accept: params.type !== 'prompt' }).catch(() => {});
    };
    await page.send('Page.enable');

    // One answer at a time. A phone that sends the same answer again must not do it twice.
    let queue = Promise.resolve();
    const link = openMemberLink({
      request: turn, keys, openSocket: () => hestia.openLive(job.id),
      onMessage: ({ type, ...message }) => {
        if (!Object.hasOwn(kind.answers, type)) return;
        queue = queue.then(async () => {
          if (isOver) return;
          const outcome = await kind.answers[type]({ page, turn, gate, sessions, memory, allowHttp, tell: link.tell }, message).catch(() => 'failed');
          if (outcome) end(typeof outcome === 'string' ? { outcome } : outcome);
        });
      },
    });

    const outcome = await ended;
    // Now the phone is surely there. At the end of the job it can be gone.
    if (outcome) await tellSessions(sessions, link.tell);
    link.close();
    await page.runInAll(clearSecrets);
    return outcome;
  }
}

/** Gives the phone what keeps the member signed in, for the next job. This job goes on without it. */
export async function tellSessions(sessions, tell) {
  const read = await sessions.read().catch(() => []);
  if (read.length) tell({ type: 'sessions', sessions: read });
}

async function stopWhenTheJobStops(hestia, jobId, stop, lookEveryMs) {
  while (!stop.signal.aborted) {
    await sleep(lookEveryMs, null, { signal: stop.signal }).catch(() => {});
    const status = await hestia.statusOf(jobId).catch(() => 'NEEDS_MEMBER');
    if (status !== 'NEEDS_MEMBER') stop.abort();
  }
}
