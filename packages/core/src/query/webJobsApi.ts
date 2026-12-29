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
  turn: { id: string; body: string; signature: string } | null;
}

export interface WebJobs {
  /** False until the household has a runner. */
  available: boolean;
  /** The newest job of each todo. */
  jobs: WebJob[];
}

export interface WebJobsApi {
  list(): Promise<WebJobs>;
  ask(todoId: string, brief: string): Promise<WebJob>;
  stop(id: string): Promise<WebJob>;
  /** Where the live connection opens. The address works once, and soon stops. */
  liveUrl(id: string): Promise<string>;
}

export function createWebJobsApi(axios: AxiosInstance, baseUrl: string): WebJobsApi {
  return {
    list: async () => (await axios.get<WebJobs>(`${baseUrl}/web-jobs`)).data,
    ask: async (todoId, brief) => (await axios.post<WebJob>(`${baseUrl}/todos/${todoId}/web-job`, { brief })).data,
    stop: async (id) => (await axios.post<WebJob>(`${baseUrl}/web-jobs/${id}/stop`)).data,
    liveUrl: async (id) => {
      const { ticket } = (await axios.post<{ ticket: string }>(`${baseUrl}/web-jobs/${id}/live-ticket`)).data;
      return `${baseUrl.replace(/^http/, 'ws')}/live/${id}?ticket=${encodeURIComponent(ticket)}`;
    },
  };
}
