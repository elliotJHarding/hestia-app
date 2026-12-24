import type { AxiosInstance } from 'axios';

/**
 * A member's inbox connection, and what the household agent did in the inbox.
 * Hand-written like areasApi.ts, because these APIs are not in the meals_model contract yet.
 */

export type MailProvider = 'GMAIL' | 'OUTLOOK';

export interface MailConnection {
  connected: boolean;
  /** Null when not connected. */
  provider: MailProvider | null;
  /** The address of the inbox. Null when not connected. */
  address: string | null;
  /** An ISO instant. Null when not connected. */
  connectedAt: string | null;
  /** This server can connect Outlook inboxes too. */
  outlookOffered: boolean;
}

/** Where the server sends the browser after Microsoft's consent page. */
export type OutlookReturnTo = 'WEB' | 'APP' | 'DEV_APP';

/** What the browser brings back from Microsoft's consent page. */
export interface OutlookConsent {
  code: string;
  state: string;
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

/** Whether Hestia looks for new mail in the member's inbox by itself. */
export interface MailWatch {
  on: boolean;
  /** The provider ended the connection: the member must connect the inbox again. */
  accessLost: boolean;
  /** An ISO instant. Null before the first check. */
  checkedAt: string | null;
}

export type MailTriageStatus = 'RUNNING' | 'RETRY' | 'DONE' | 'FAILED';

/** One batch of new mail that Hestia went through by itself. */
export interface MailTriage {
  /** An ISO instant. */
  at: string;
  mailCount: number;
  status: MailTriageStatus;
  /** What Hestia did. Null until it finishes. */
  summary: string | null;
}

export interface MailApi {
  connection(): Promise<MailConnection>;
  /** Sends a Google auth code that includes the gmail.readonly scope. */
  connect(code: GoogleAuthCode): Promise<MailConnection>;
  /** Gives the URL of Microsoft's consent page for this member. */
  startOutlookConsent(returnTo: OutlookReturnTo): Promise<string>;
  /** Only the member who started the consent can finish it. */
  connectOutlook(consent: OutlookConsent): Promise<MailConnection>;
  /** For Gmail, it ends the whole Google grant: the calendar link ends too. */
  disconnect(): Promise<void>;
  accessLog(): Promise<MailAccess[]>;
  watch(): Promise<MailWatch>;
  /** Hestia watches for the mail that arrives after this is turned on. */
  setWatch(on: boolean): Promise<MailWatch>;
  triages(): Promise<MailTriage[]>;
}

export function createMailApi(axios: AxiosInstance, baseUrl: string): MailApi {
  const url = (path: string) => `${baseUrl}/mail${path}`;
  return {
    connection: async () => (await axios.get<MailConnection>(url('/connection'))).data,
    connect: async (code) => (await axios.post<MailConnection>(url('/connection'), code)).data,
    startOutlookConsent: async (returnTo) =>
      (await axios.post<{ url: string }>(url('/outlook/consent'), { returnTo })).data.url,
    connectOutlook: async (consent) => (await axios.post<MailConnection>(url('/outlook/connection'), consent)).data,
    disconnect: async () => {
      await axios.delete(url('/connection'));
    },
    accessLog: async () => (await axios.get<MailAccess[]>(url('/access'))).data,
    watch: async () => (await axios.get<MailWatch>(url('/watch'))).data,
    setWatch: async (on) => (await axios.put<MailWatch>(url('/watch'), { on })).data,
    triages: async () => (await axios.get<MailTriage[]>(url('/triages'))).data,
  };
}
