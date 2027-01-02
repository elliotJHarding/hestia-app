/** What the member says in words: their answers to the questions of a page, and what they write in the chat meanwhile. */
import { setTimeout as sleep } from 'node:timers/promises';
import { readOrigin } from './focusedField.js';
import { ASKED_QUESTION, GOT_ANSWER, KNEW_ANSWER } from './steps.js';

const LOOK_FOR_ANSWER_MS = 2_000;

/** The next words of the member for the agent, or null. They come from hestia-server once. */
export async function newsFor(hestia, jobId) {
  const { text } = (await hestia.takeNews(jobId).catch(() => null)) ?? {};
  return text ? `The member's own words for this job:\n\n${text}\n\nDo what they say, as far as it belongs to this job. Then go on. Ask again for what still needs their OK.` : null;
}

/**
 * Asks what the page wants to know and the brief does not say. The household's agent can know the answer, so the member
 * does not always see the question. Gives the words for the agent.
 */
export async function askQuestions({ job, questions, gate, hestia, lookEveryMs, turnMs, tellStep, memory }) {
  const page = await gate.openPage();
  if (!page) return 'no_page';
  // The site comes from the browser, not from the agent.
  const { host } = new URL(await page.run(readOrigin).finally(() => page.close()));
  const refused = await hestia.ask(job.id, host, questions).then(() => null, (error) => error);
  if (refused) return `The questions could not be asked: ${refused.message} Correct them, and ask again once.`;

  memory.unanswered = true;
  let isWithMember = false;
  for (const end = Date.now() + turnMs; Date.now() < end; await sleep(Math.min(lookEveryMs, LOOK_FOR_ANSWER_MS))) {
    const { status, asking } = await hestia.lookAt(job.id).catch(() => ({ status: 'WORKING', asking: true }));
    if (!['WORKING', 'NEEDS_MEMBER'].includes(status)) return 'stopped';
    if (status === 'NEEDS_MEMBER' && !isWithMember) {
      tellStep(ASKED_QUESTION);
      isWithMember = true;
    }
    if (!asking) {
      memory.unanswered = false;
      tellStep(isWithMember ? GOT_ANSWER : KNEW_ANSWER);
      return (await newsFor(hestia, job.id)) ?? 'The member skipped the questions. Go on without the answers, or end the job if the page needs them.';
    }
  }
  await hestia.goOn(job.id);
  return 'no_answer';
}
