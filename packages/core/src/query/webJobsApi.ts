import type { AxiosInstance } from 'axios';

/**
 * Todos that Hestia does in a browser for the household. Hand-written like mailApi.ts, because this API is not in the
 * meals_model contract yet.
 */

/** NEEDS_MEMBER: the member must take over the page, for example to sign in or to pay. STOPPED: a member stopped it. */
export type WebJobStatus = 'WAITING' | 'WORKING' | 'NEEDS_MEMBER' | 'DONE' | 'FAILED' | 'STOPPED';

export interface WebJob {
  id: string;
  todoId: string;
  /** All that Hestia's browser agent was told. */
  brief: string;
  status: WebJobStatus;
  askedBy: string;
  askedAt: string;
  endedAt: string | null;
  result: string | null;
  /** The runner's signed request for this member's turn. Null for every other member. */
  turn: SignedRequest | null;
  /** Lets this member look at the page while Hestia works. Null for every other member. */
  watch: SignedRequest | null;
  /** What the browser did, the oldest first. */
  steps: { at: string; text: string }[];
}

/** Written by the runner for the member's phone. The phone checks the signature. */
export interface SignedRequest {
  id: string;
  body: string;
  signature: string;
}

/** The job as Hestia would write it. FAILED: the member writes it. */
export interface WebJobPlan {
  state: 'PREPARING' | 'READY' | 'FAILED';
  brief: string | null;
  /** What only the member knows. */
  questions: JobQuestion[];
}

export type JobQuestionKind = 'ONE_OF' | 'SEVERAL_OF' | 'YES_NO' | 'DATE' | 'TIME' | 'AMOUNT' | 'TEXT';

export interface JobQuestion {
  kind: JobQuestionKind;
  text: string;
  /** Only for ONE_OF and SEVERAL_OF. */
  options: string[];
  /** Hestia's guess: options, "Yes" or "No", an ISO date, a time like 09:30, or an amount in pounds. */
  suggested: string[];
  /** What the guess is based on, like "last time". */
  because: string | null;
}

export interface WebJobs {
  /** False until the household has a runner. */
  available: boolean;
  /** The newest job of each todo. */
  jobs: WebJob[];
}

export interface WebJobsApi {
  list(): Promise<WebJobs>;
  /** Hestia looks up what the job needs. Gives the plan that it has already, if it is new. */
  startPlan(todoId: string): Promise<WebJobPlan>;
  plan(todoId: string): Promise<WebJobPlan>;
  ask(todoId: string, brief: string): Promise<WebJob>;
  stop(id: string): Promise<WebJob>;
  /** Where the live connection opens. The address works once, and soon stops. */
  liveUrl(id: string): Promise<string>;
}

export function createWebJobsApi(axios: AxiosInstance, baseUrl: string): WebJobsApi {
  return {
    list: async () => (await axios.get<WebJobs>(`${baseUrl}/web-jobs`)).data,
    startPlan: async (todoId) => (await axios.post<WebJobPlan>(`${baseUrl}/todos/${todoId}/web-job-plan`)).data,
    plan: async (todoId) => (await axios.get<WebJobPlan>(`${baseUrl}/todos/${todoId}/web-job-plan`)).data,
    ask: async (todoId, brief) => (await axios.post<WebJob>(`${baseUrl}/todos/${todoId}/web-job`, { brief })).data,
    stop: async (id) => (await axios.post<WebJob>(`${baseUrl}/web-jobs/${id}/stop`)).data,
    liveUrl: async (id) => {
      const { ticket } = (await axios.post<{ ticket: string }>(`${baseUrl}/web-jobs/${id}/live-ticket`)).data;
      return `${baseUrl.replace(/^http/, 'ws')}/live/${id}?ticket=${encodeURIComponent(ticket)}`;
    },
  };
}
