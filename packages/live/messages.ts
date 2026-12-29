/** What the viewer page and the app around it say to each other. */

import type { PageState } from './handover';

export interface Field {
  /** `login` is a username and a password together. `choice` is a list. */
  kind: 'login' | 'text' | 'choice';
  /** The site's address, from the browser. */
  origin: string;
  label: string;
  type?: string;
  autocomplete?: string;
  /** The runner must hide the text from its agent. */
  secret?: boolean;
  options?: string[];
}

export type AppMessage =
  | { type: 'loaded' }
  /** Each connection needs a new ticket from hestia-server. */
  | { type: 'needs_connection' }
  | { type: 'field'; field: Field | null }
  | { type: 'page_state'; state: PageState | null }
  | { type: 'stop' }
  | { type: 'ended' };

export type MemberAnswer =
  | { type: 'login'; origin: string; username: string; password: string }
  | { type: 'text'; value: string; secret: boolean }
  | { type: 'choose'; index: number }
  /** These three answer a turn of their kind, and end it. */
  | { type: 'sign_in'; username: string; password: string }
  | { type: 'code'; value: string }
  | { type: 'approve' }
  /** Asks for the page itself, to open it on the phone. */
  | { type: 'take_page' }
  /** The member paid on the phone. This is what the page showed at the end. */
  | { type: 'paid'; url: string; text: string };
