import type { AxiosInstance } from 'axios';

/**
 * The household's own agent, wherever it runs: a member connects it with a code, and the server tests the connection.
 * Hand-written like householdApi.ts, because this API is not in the meals_model contract yet.
 */

/** In this order. ADDRESS: it answers. KEY: it refuses strangers. CONTROL_PAGE: its own page is not open. REPLY: it answers with Hestia's tools. */
export type AgentCheck = 'ADDRESS' | 'KEY' | 'CONTROL_PAGE' | 'REPLY';

/** WAITING for the agent to use the code, then SETTING_UP until its address arrives. */
export type AgentState = 'NONE' | 'WAITING' | 'SETTING_UP' | 'CHECKING' | 'CONNECTED' | 'FAILED';

export interface AgentCheckResult {
  check: AgentCheck;
  state: 'WAITING' | 'RUNNING' | 'PASSED' | 'FAILED';
}

export interface AgentConnection {
  state: AgentState;
  address: string | null;
  /** Empty before the first test. */
  checks: AgentCheckResult[];
  /** What is wrong and what to do, for the member. */
  problem: string | null;
  connectedAt: string | null;
}

/** The server shows the code once. */
export interface AgentPairing {
  code: string;
  setupUrl: string;
  /** What the member gives to their agent. */
  message: string;
  /** An ISO instant. */
  expiresAt: string;
}

/** For a member who sets the agent up by hand. The server shows them once. */
export interface AgentKeys {
  toolsUrl: string;
  toolsToken: string;
  /** The key that Hestia sends to the agent. */
  hestiaKey: string;
}

export interface AgentApi {
  status(): Promise<AgentConnection>;
  startPairing(): Promise<AgentPairing>;
  /** Uses the code, so the agent cannot use it any more. */
  keys(code: string): Promise<AgentKeys>;
  saveAddress(url: string): Promise<AgentConnection>;
  checkAgain(): Promise<AgentConnection>;
  disconnect(): Promise<void>;
}

export function createAgentApi(axios: AxiosInstance, baseUrl: string): AgentApi {
  const agentUrl = `${baseUrl}/household/agent`;
  return {
    status: async () => (await axios.get<AgentConnection>(agentUrl)).data,
    startPairing: async () => (await axios.post<AgentPairing>(`${agentUrl}/pairing`)).data,
    keys: async (code) => (await axios.post<AgentKeys>(`${baseUrl}/agent-setup/keys`, { code })).data,
    saveAddress: async (url) => (await axios.put<AgentConnection>(`${agentUrl}/address`, { url })).data,
    checkAgain: async () => (await axios.post<AgentConnection>(`${agentUrl}/checks`)).data,
    disconnect: async () => {
      await axios.delete(agentUrl);
    },
  };
}
