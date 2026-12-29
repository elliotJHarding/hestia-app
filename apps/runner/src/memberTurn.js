/** Gives the agent's page to the member for a time. The agent learns only the outcome. */
import { randomUUID } from 'node:crypto';
import { setTimeout as sleep } from 'node:timers/promises';
import { signTurn } from '@meals_client/live/protocol';
import { readOrigin } from './focusedField.js';
import { runLiveView } from './liveView.js';
import { hideRefusal } from './pressGuard.js';

const LONGEST_REASON = 200;
const TURN_MS = 20 * 60_000;

export const OUTCOMES = {
  gave_back: 'The member used the page and gave it back. Read the page again: it can be a different page now.',
  no_answer: 'The member did not answer. End the job, and report how far you came.',
  stopped: 'The member stopped the job. Do nothing more.',
  no_page: 'Open exactly one page first, the one that the member must use. Close the other tabs.',
  not_secure: 'This page has no secure address (https). Do not use this site.',
};

export async function giveTurn({ job, reason, gate, hestia, keys, allowHttp = false, lookEveryMs, turnMs = TURN_MS, onHanded = () => {} }) {
  gate.hold();
  let page = null;
  try {
    page = await gate.openPage();
    return page ? await showToMember() : 'no_page';
  } finally {
    await page?.close();
    gate.release();
  }

  async function showToMember() {
    // The site comes from the browser, not from the agent.
    const origin = await page.run(readOrigin);
    if (!origin.startsWith('https://') && !allowHttp) return 'not_secure';
    const turn = { id: randomUUID(), origin, reason: String(reason).slice(0, LONGEST_REASON), expiresAt: Date.now() + turnMs };
    const stop = new AbortController();
    const timeout = AbortSignal.timeout(turnMs);
    try {
      await page.run(hideRefusal);
      if ((await hestia.needMember(job.id, signTurn(turn, keys.signSecretKey))) !== 'NEEDS_MEMBER') return 'stopped';
      onHanded();
      void stopWhenTheJobStops(hestia, job.id, stop, lookEveryMs);
      const gaveBack = await runLiveView({
        page, hide: gate.hide, turn, keys, openSocket: () => hestia.openLive(job.id), signal: AbortSignal.any([stop.signal, timeout]),
      });
      if (gaveBack) return (await hestia.goOn(job.id)) === 'WORKING' ? 'gave_back' : 'stopped';
      if (timeout.aborted) await hestia.goOn(job.id);
      return timeout.aborted ? 'no_answer' : 'stopped';
    } finally {
      stop.abort();
    }
  }
}

async function stopWhenTheJobStops(hestia, jobId, stop, lookEveryMs) {
  while (!stop.signal.aborted) {
    await sleep(lookEveryMs, null, { signal: stop.signal }).catch(() => {});
    const status = await hestia.statusOf(jobId).catch(() => 'NEEDS_MEMBER');
    if (status !== 'NEEDS_MEMBER') stop.abort();
  }
}
