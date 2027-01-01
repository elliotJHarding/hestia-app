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
  /** The shade that this member sees in Google Calendar, or null. */
  colour: string | null;
  /** Null until Hestia or a member says it. */
  purpose: string | null;
  /** Null until Hestia or a member decides it. */
  use: CalendarUse | null;
  /** Hestia has the access to add events to it. */
  canAddEvents: boolean;
}

/** What a member decides. With a null purpose, Hestia works it out. */
export type CalendarNoteChange = Pick<CalendarNote, 'id' | 'purpose'> & { use: CalendarUse };

export interface CalendarManagement {
  /** This member lets Hestia manage events with their Google account. */
  managed: boolean;
  /** The calendars that this member sees in Google. */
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

/** A calendar that holds an event. colour is the shade that this member sees in Google Calendar, or null. */
export interface EventCalendar {
  name: string;
  colour: string | null;
}

export interface ComingUpEvent {
  id: string;
  title: string;
  /** ISO date-times with offset. An all-day event starts and ends at midnight of its first and last day. */
  start: string;
  end: string;
  allDay: boolean;
  location: string | null;
  notes: string | null;
  calendars: EventCalendar[];
  addedByHestia: boolean;
  /** Not routine, and the member did not hide it. */
  notable: boolean;
  /** The member hid events with this title. */
  hidden: boolean;
  /** The title of an event at the same time. */
  clashesWith: string | null;
  /** Opens the event in Google Calendar. */
  link: string | null;
}

/** Every event of the next two weeks, by start. */
export interface ComingUp {
  events: ComingUpEvent[];
  membersNotIncluded: string[];
}

export type CalendarDecision = 'approve' | 'decline';

export interface CalendarManagementApi {
  management(): Promise<CalendarManagement>;
  /** Sends a Google auth code that includes the calendar.events scope. */
  connect(code: GoogleAuthCode): Promise<CalendarManagement>;
  changeNote(change: CalendarNoteChange): Promise<void>;
  proposals(): Promise<CalendarProposal[]>;
  decide(id: string, decision: CalendarDecision): Promise<void>;
  comingUp(): Promise<ComingUp>;
  /** Hides events with this title from what is coming up, or shows them again. */
  setTitleHidden(title: string, hidden: boolean): Promise<void>;
}

export function createCalendarManagementApi(axios: AxiosInstance, baseUrl: string): CalendarManagementApi {
  const url = (path: string) => `${baseUrl}/calendar${path}`;
  return {
    management: async () => (await axios.get<CalendarManagement>(url('/management'))).data,
    connect: async (code) => (await axios.post<CalendarManagement>(url('/management'), code)).data,
    changeNote: async (change) => {
      await axios.put(url('/management/calendars'), change);
    },
    proposals: async () => (await axios.get<CalendarProposal[]>(url('/proposals'))).data,
    decide: async (id, decision) => {
      await axios.post(url(`/proposals/${id}/${decision}`));
    },
    comingUp: async () => (await axios.get<ComingUp>(url('/coming-up'))).data,
    setTitleHidden: async (title, hidden) => {
      if (hidden) await axios.post(url('/hidden-titles'), { title });
      else await axios.delete(url('/hidden-titles'), { params: { title } });
    },
  };
}
