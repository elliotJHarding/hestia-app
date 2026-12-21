import type { AxiosInstance } from 'axios';
import type { GoogleAuthCode } from './mailApi';

/**
 * Hestia manages the household's Google calendars: what it thinks each calendar is for, and the changes to members'
 * own events that wait for approval. Hand-written like mailApi.ts, because this API is not in the meals_model
 * contract yet.
 */

/** EVENTS: Hestia adds events to it. READ_ONLY: Hestia only reads it. IGNORED: Hestia does not read it. */
export type CalendarUse = 'EVENTS' | 'READ_ONLY' | 'IGNORED';

export interface CalendarNote {
  id: string;
  name: string;
  purpose: string;
  use: CalendarUse;
}

export interface CalendarManagement {
  /** This member lets Hestia manage events with their Google account. */
  managed: boolean;
  /** The household's calendars that Hestia worked out. */
  calendars: CalendarNote[];
}

/** Local date-times with no offset. An all-day event starts and ends at midnight of its first and last day. */
export interface CalendarEventTime {
  allDay: boolean;
  start: string;
  end: string;
}

/** A null new field means no change. */
export interface CalendarProposal {
  id: string;
  kind: 'CHANGE' | 'CANCEL';
  calendar: string;
  title: string;
  time: CalendarEventTime;
  newTitle: string | null;
  newTime: CalendarEventTime | null;
  newLocation: string | null;
  newNotes: string | null;
  newCalendar: string | null;
  reason: string | null;
}

export type CalendarDecision = 'approve' | 'decline';

export interface CalendarManagementApi {
  management(): Promise<CalendarManagement>;
  /** Sends a Google auth code that includes the calendar.events scope. */
  connect(code: GoogleAuthCode): Promise<CalendarManagement>;
  proposals(): Promise<CalendarProposal[]>;
  decide(id: string, decision: CalendarDecision): Promise<void>;
}

export function createCalendarManagementApi(axios: AxiosInstance, baseUrl: string): CalendarManagementApi {
  const url = (path: string) => `${baseUrl}/calendar${path}`;
  return {
    management: async () => (await axios.get<CalendarManagement>(url('/management'))).data,
    connect: async (code) => (await axios.post<CalendarManagement>(url('/management'), code)).data,
    proposals: async () => (await axios.get<CalendarProposal[]>(url('/proposals'))).data,
    decide: async (id, decision) => {
      await axios.post(url(`/proposals/${id}/${decision}`));
    },
  };
}
