import type { AxiosInstance } from 'axios';

/**
 * Discovery: Hestia fills the household's areas from the member's own inbox, one area at a time.
 * Each area's step is a chat in that area. Hand-written like mailApi.ts, because this API is not in the
 * meals_model contract yet.
 */

export type DiscoveryStepStatus = 'WAITING' | 'WORKING' | 'DONE' | 'FAILED';

export interface DiscoveryStep {
  /** The area key, for example "cars". */
  area: string;
  /** The area's name, for example "Cars". */
  name: string;
  status: DiscoveryStepStatus;
  /** The step's chat. Null until the step starts. */
  conversationId: string | null;
}

export interface DiscoveryStatus {
  inboxConnected: boolean;
  /** The steps of the member's last run, in order. Empty until the member starts one. */
  steps: DiscoveryStep[];
  /** An ISO instant. Null until the member starts a discovery. */
  lastRunAt: string | null;
}

export interface DiscoveryApi {
  status(): Promise<DiscoveryStatus>;
  /** Starts a run. The server starts its steps one at a time. */
  start(): Promise<DiscoveryStatus>;
}

/** True while a step of the run has not finished. */
export const isDiscoveryRunning = (status: DiscoveryStatus): boolean =>
  status.steps.some((step) => step.status === 'WAITING' || step.status === 'WORKING');

export function createDiscoveryApi(axios: AxiosInstance, baseUrl: string): DiscoveryApi {
  const url = `${baseUrl}/discovery`;
  return {
    status: async () => (await axios.get<DiscoveryStatus>(url)).data,
    start: async () => (await axios.post<DiscoveryStatus>(url)).data,
  };
}
