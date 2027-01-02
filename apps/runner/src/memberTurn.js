/** Asks the member for something that only they can give. The agent learns only the outcome. */
import { randomUUID } from 'node:crypto';
import { setTimeout as sleep } from 'node:timers/promises';
import { signTurn } from '@meals_client/live/protocol';
import { ASKS } from './asks.js';
import { clearSecrets, readOrigin } from './focusedField.js';
import { openMemberLink } from './memberLink.js';
import { newsFor } from './memberWords.js';
import { loginStep } from './pageAsks.js';
import { hideRefusal } from './pressGuard.js';
import { REAL_PAGE } from './realPage.js';

const LONGEST_REASON = 200;
/** The agent itself gives up after about 15 minutes. The runner must be first, so that the job pauses and nothing is lost. */
export const TURN_MS = 12 * 60_000;
const ENDS_THE_JOB = ['pressed', 'paid'];
const KINDS = { ...ASKS, page: REAL_PAGE };

export const OUTCOMES = {
  cannot_move: 'The member cannot do this step on their phone, and you cannot do it either. Do not ask again. Call report_result with done false: say what you found and how far you came. Hestia adds the link.',
  signed_in: 'The login was entered and sent, and the sign-in form is gone. Read the page. It can want a code (ask_code).',
  wrong_login: 'The login was entered and sent, but the page still has a sign-in form. Read the page. If it says that the login was wrong, call ask_sign_in once more.',
  entered_code: 'The code was entered and sent. Read the page.',
  pressed: 'The member approved, and Hestia pressed the button. Do not press it again. Read the page, and wait for its confirmation.',
  changed: 'The page changed before the answer, so Hestia did nothing. Read the page and ask again.',
  other_site: 'The site moved to another address to sign in. Read the page, then call ask_sign_in again.',
  failed: 'The page did not take the answer. Read the page. If it still asks, call ask_member.',
  no_login: 'This page has no sign-in form. Open it first. If the form is unusual, call ask_member.',
  no_code_field: 'This page has no field for a code that Hestia can find. Call ask_member.',
  no_button: 'This page does not have exactly one button with these words. Give the words exactly as on the button, or call ask_member.',
  not_on_page: 'A fact is not on this page. Copy each value exactly as the page shows it.',
  fact_missing: 'The page shows a price or a date that is not in your facts. Add the total price and the date, exactly as the page shows them.',
  takes_money: 'The member must do this on the page itself: it can take money, or it accepts something in their name. Call ask_member.',
  no_answer: 'The member is away. Call report_result now with done false, and say in one line what is ready and what waits for them. Hestia keeps the job, and they carry on later.',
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
  /** True from a question to the member until their answer. A job that ends then can carry on later. */
  unanswered: false,
  /** True when a final button was pressed or a payment was made. Such a job never starts again by itself. */
  sent: false,
  /** Where the member can go on by themselves, when a site does not take the move to the phone. */
  link: null,
});

export async function giveTurn({ job, ask, gate, hestia, keys, allowHttp = false, lookEveryMs, turnMs = TURN_MS, tellStep, memory, sessions }) {
  if (KINDS[ask.kind] === REAL_PAGE && memory.link) return 'cannot_move';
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
    // A fingerprint is easier than the page. The agent does not always choose it, so the runner does.
    const canSignIn = ask.kind === 'page' && !memory.askedBefore.has('sign_in') && (await page.run(loginStep));
    const name = canSignIn ? 'sign_in' : ask.kind;
    const kind = KINDS[name];
    memory.askedBefore.add(name);
    const { refuse, ...shown } = await kind.prepare({ page, ask, origin, memory });
    if (refuse) return refuse;
    const turn = {
      id: randomUUID(), origin, reason: String(ask.reason ?? '').slice(0, LONGEST_REASON), expiresAt: Date.now() + turnMs,
      ...(kind !== REAL_PAGE && { kind: name }), ...shown,
    };
    const stop = new AbortController();
    const news = new AbortController();
    const timeout = AbortSignal.timeout(turnMs);
    try {
      await page.run(hideRefusal);
      if ((await hestia.needMember(job.id, signTurn(turn, keys.signSecretKey))) !== 'NEEDS_MEMBER') return 'stopped';
      memory.unanswered = true;
      tellStep(kind.asked(turn));
      void followTheJob(hestia, job.id, stop, news, lookEveryMs);
      const answered = await hearAnswer(kind, turn, AbortSignal.any([stop.signal, timeout]), news.signal);
      if (!answered) {
        if (timeout.aborted) await hestia.goOn(job.id);
        return timeout.aborted ? 'no_answer' : 'stopped';
      }
      const { outcome, words = outcome } = answered;
      memory.unanswered = false;
      memory.sent ||= ENDS_THE_JOB.includes(outcome);
      const step = kind.ended[outcome];
      if (step) tellStep(typeof step === 'function' ? step(turn) : step);
      // A step that is still on its way must not arrive after the end of the turn.
      await tellStep.sent();
      if ((await hestia.goOn(job.id)) !== 'WORKING') return 'stopped';
      return outcome === 'news' ? ((await newsFor(hestia, job.id)) ?? 'changed') : words;
    } finally {
      stop.abort();
    }
  }

  /**
   * The outcome of the member's answer, or null when the signal comes first. What they write in the chat meanwhile can
   * change what they agree to, so it ends the turn. It never interrupts a page that they use on their phone: then it waits
   * until they close the page.
   */
  async function hearAnswer(kind, turn, signal, news) {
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
    // After an answer that the runner already enters.
    let isPageInUse = false;
    const hearNews = () => { if (news.aborted && !isPageInUse) queue = queue.then(() => { if (!isPageInUse) end({ outcome: 'news' }); }); };
    news.addEventListener('abort', hearNews);
    const link = openMemberLink({
      request: turn, keys, openSocket: () => hestia.openLive(job.id),
      onMessage: ({ type, ...message }) => {
        // An app that does not say when its page is open can have it open all the time.
        if (type === 'take_page') isPageInUse = !message.saysWhenOpen;
        if (type === 'page_shown') {
          isPageInUse = message.isOpen;
          return hearNews();
        }
        if (!Object.hasOwn(kind.answers, type)) return;
        queue = queue.then(async () => {
          if (isOver) return;
          if (type === 'approve' && (await hestia.lookAt(job.id).catch(() => null))?.hasNews) return end({ outcome: 'news' });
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

async function followTheJob(hestia, jobId, stop, news, lookEveryMs) {
  while (!stop.signal.aborted) {
    await sleep(lookEveryMs, null, { signal: stop.signal }).catch(() => {});
    const { status, hasNews } = await hestia.lookAt(jobId).catch(() => ({ status: 'NEEDS_MEMBER' }));
    if (status !== 'NEEDS_MEMBER') stop.abort();
    else if (hasNews) news.abort();
  }
}
