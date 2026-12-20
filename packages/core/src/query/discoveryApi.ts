import type { AxiosInstance } from 'axios';
import type { ChatConversation } from './chatApi';

/**
 * Discovery: Hestia fills the Cars and Insurance areas from the member's own inbox.
 * Hand-written like mailApi.ts, because this API is not in the meals_model contract yet.
 */

export interface DiscoveryStatus {
  inboxConnected: boolean;
  /** The chat of the member's last discovery. Null until the member starts one. */
  lastConversationId: string | null;
  /** An ISO instant. Null until the member starts a discovery. */
  lastRunAt: string | null;
}

export interface DiscoveryApi {
  status(): Promise<DiscoveryStatus>;
  /** Starts a discovery. The agent's summary arrives in the chat that this returns. */
  start(): Promise<ChatConversation>;
}

export function createDiscoveryApi(axios: AxiosInstance, baseUrl: string): DiscoveryApi {
  const url = `${baseUrl}/discovery`;
  return {
    status: async () => (await axios.get<DiscoveryStatus>(url)).data,
    start: async () => (await axios.post<ChatConversation>(url)).data,
  };
}
