/** What the member's phone and the runner say to each other over the encrypted connection. */
import type { PageState } from './handover';
import type { Cookie, SiteSession } from './sites';

export type FromRunner =
  | { type: 'ready' } | { type: 'alive' } | { type: 'ended' }
  /** The answer to `take_page`. */
  | { type: 'page_state'; state: PageState }
  /** The site took the login, so the phone can keep it. */
  | { type: 'login_worked'; origin: string }
  /** What keeps the member signed in, for the phone to keep until the next job. */
  | { type: 'sessions'; sessions: SiteSession[] };

/** From the viewer page to the app around it. */
export type AppMessage =
  | { type: 'loaded' }
  /** Each connection needs a new ticket from hestia-server. */
  | { type: 'needs_connection' }
  | Exclude<FromRunner, { type: 'ready' | 'alive' }>;

export type MemberAnswer =
  /** At the start of a job. The runner uses them only when the brief is its own, so that no other job gets them. */
  | { type: 'sessions'; brief: string; sessions: SiteSession[] }
  | { type: 'sign_in'; username: string; password: string }
  | { type: 'code'; value: string }
  | { type: 'approve' }
  /** Asks for the page itself, to open it on the phone. */
  /** saysWhenOpen: this app sends `page_shown`. Without it, the runner must think that the page is always in use. */
  | { type: 'take_page'; saysWhenOpen?: boolean }
  | { type: 'page_shown'; isOpen: boolean }
  /** The member finished on the real page. This is where it was at the end, and what it showed. */
  | { type: 'page_done'; url: string; text: string; cookies: Cookie[]; local: [string, string][] }
  /** The site does not take the move to the phone. */
  | { type: 'cannot_move' };
