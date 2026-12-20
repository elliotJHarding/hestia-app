import type { AxiosInstance } from 'axios';

/**
 * A member's inbox connection, and what the household agent did in the inbox.
 * Hand-written like areasApi.ts, because these APIs are not in the meals_model contract yet.
 */

export interface MailConnection {
  connected: boolean;
  /** The Gmail address. Null when not connected. */
  address: string | null;
  /** An ISO instant. Null when not connected. */
  connectedAt: string | null;
}

export type MailAccessKind = 'SEARCH' | 'READ';

/** One search or read of the member's inbox by the agent. */
export interface MailAccess {
  /** An ISO instant. */
  at: string;
  kind: MailAccessKind;
  /** The search query, or the subject of the message read. */
  detail: string | null;
  resultCount: number;
}

/**
 * A Google auth code, and how the app got it. The server must exchange a native serverAuthCode
 * and a web popup code with different redirect URIs.
 */
export interface GoogleAuthCode {
  authCode: string;
  codeFlow: 'NATIVE' | 'WEB_POPUP';
}

export interface MailApi {
  connection(): Promise<MailConnection>;
  /** Sends a Google auth code that includes the gmail.readonly scope. */
  connect(code: GoogleAuthCode): Promise<MailConnection>;
  /** Ends the whole Google grant: the calendar link ends too. */
  disconnect(): Promise<void>;
  accessLog(): Promise<MailAccess[]>;
}

export function createMailApi(axios: AxiosInstance, baseUrl: string): MailApi {
  const url = (path: string) => `${baseUrl}/mail${path}`;
  return {
    connection: async () => (await axios.get<MailConnection>(url('/connection'))).data,
    connect: async (code) => (await axios.post<MailConnection>(url('/connection'), code)).data,
    disconnect: async () => {
      await axios.delete(url('/connection'));
    },
    accessLog: async () => (await axios.get<MailAccess[]>(url('/access'))).data,
  };
}
