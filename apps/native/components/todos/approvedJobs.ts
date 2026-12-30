import type { MemberAnswer } from '@meals_client/live';
import { sessionsFor } from '../../platform/siteVault';

/** The briefs that the member approved on this phone just now, by job. Only for these does a job get their saved sites. */
const approved = new Map<string, string>();

export const rememberApproval = (jobId: string, brief: string) => { approved.set(jobId, brief); };

/** What the phone tells the runner at the start of a job. The runner waits for it, so an empty one helps too. */
export async function sessionsForJob(jobId: string): Promise<MemberAnswer> {
  const brief = approved.get(jobId);
  approved.delete(jobId);
  return { type: 'sessions', brief: brief ?? '', sessions: brief ? await sessionsFor(brief).catch(() => []) : [] };
}
