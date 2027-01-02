import type { AxiosInstance } from 'axios';

/**
 * What Hestia does in a browser, for a todo or for a member's chat. Hand-written like mailApi.ts, because this API is not in the
 * meals_model contract yet.
 */

/** OFFERED: Hestia wrote it in a chat, and it starts when the member agrees. NEEDS_MEMBER: the member must do something, for example answer, sign in or pay. PAUSED: they did not, and the job can carry on later. STOPPED: a member stopped it. */
export type WebJobStatus = 'OFFERED' | 'WAITING' | 'WORKING' | 'NEEDS_MEMBER' | 'DONE' | 'FAILED' | 'PAUSED' | 'STOPPED';

export interface WebJob {
  id: string;
  /** Null for a job of a chat. */
  todoId: string | null;
  /** Null for a job of a todo. An older server leaves it out. */
  chatId?: string | null;
  /** It only looks things up, so it needs nothing from the member. An older server leaves it out. */
  lookUp?: boolean;
  /** All that Hestia's browser agent was told. */
  brief: string;
  status: WebJobStatus;
  askedBy: string;
  askedAt: string;
  endedAt: string | null;
  result: string | null;
  /** It is not done, but the result has something useful. An older server leaves it out. */
  foundPart?: boolean;
  /** The runner's signed request for this member's turn. Null for every other member. */
  turn: SignedRequest | null;
  /** Lets this member look at the page while Hestia works. Null for every other member. */
  watch: SignedRequest | null;
  /** What the browser did, the oldest first. */
  steps: { at: string; text: string }[];
  /** What a page asks this member now. Empty for every other member. An older server leaves it out. */
  questions?: JobQuestion[];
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
  /** The newest job of each todo, and of each of this member's chats. */
  jobs: WebJob[];
}

export interface WebJobsApi {
  list(): Promise<WebJobs>;
  /** Hestia looks up what the job needs. Gives the plan that it has already, if it is new. */
  startPlan(todoId: string): Promise<WebJobPlan>;
  plan(todoId: string): Promise<WebJobPlan>;
  ask(todoId: string, brief: string): Promise<WebJob>;
  /** Starts the job that Hestia offered in a chat. */
  approve(id: string): Promise<WebJob>;
  /** One answer for each question, in their order. An empty one skips the question. */
  answer(id: string, answers: { question: string; answer: string }[]): Promise<WebJob>;
  /** Starts a paused job again, with all that the member said. */
  carryOn(id: string): Promise<WebJob>;
  /** Also turns down a job that Hestia offered. */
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
    approve: async (id) => (await axios.post<WebJob>(`${baseUrl}/web-jobs/${id}/approve`)).data,
    answer: async (id, answers) => (await axios.post<WebJob>(`${baseUrl}/web-jobs/${id}/answers`, { answers })).data,
    carryOn: async (id) => (await axios.post<WebJob>(`${baseUrl}/web-jobs/${id}/carry-on`)).data,
    stop: async (id) => (await axios.post<WebJob>(`${baseUrl}/web-jobs/${id}/stop`)).data,
    liveUrl: async (id) => {
      const { ticket } = (await axios.post<{ ticket: string }>(`${baseUrl}/web-jobs/${id}/live-ticket`)).data;
      return `${baseUrl.replace(/^http/, 'ws')}/live/${id}?ticket=${encodeURIComponent(ticket)}`;
    },
  };
}
