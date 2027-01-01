import type { AxiosInstance } from 'axios';

/**
 * The morning brief, and what Hestia comes back to. Hand-written like questionsApi.ts, because this API is not in the
 * meals_model contract yet.
 */

/** One thing that a member must know this morning. todoId or area says what it is about, if anything. */
export interface BriefLine {
  /** A few words that are clear alone: "Home insurance renews". */
  subject: string;
  /** What the member needs to know about it, or null when the subject says enough. */
  detail: string | null;
  /** The day when the member must act or be somewhere. */
  date: string | null;
  /** The other members do not see this line. */
  onlyYou: boolean;
  todoId: string | null;
  area: string | null;
}

/** This morning's brief for this member. No lines: nothing to show, or the member closed it. */
export interface Brief {
  day: string;
  lines: BriefLine[];
}

/** CLOSED: Hestia settled it. ANSWERED: a member told Hestia. ENDED: a member does not want it. */
export type FollowUpStatus = 'OPEN' | 'CLOSED' | 'ANSWERED' | 'ENDED';

/** Something that Hestia finds out later, or reminds a member of. Hestia chooses the day. */
export interface FollowUp {
  id: string;
  /** The one member that it is for, or null when it is for the household. */
  member: string | null;
  /** "Is the Fiat insured?" or "Remind Emma to pay her mum". */
  question: string;
  /** Why Hestia comes back to it, and what it knows until now. */
  basis: string;
  lookOn: string;
  status: FollowUpStatus;
  /** What Hestia found or did, or what the member said. */
  result: string | null;
  closedAt: string | null;
  closedBy: string | null;
}

export interface ReviewApi {
  brief(): Promise<Brief>;
  /** Only for this member. The others still see their brief. */
  closeBrief(): Promise<void>;
  /** The open ones by day, then those closed in the last 30 days. */
  followUps(): Promise<FollowUp[]>;
  answerFollowUp(id: string, answer: string): Promise<FollowUp>;
  endFollowUp(id: string): Promise<FollowUp>;
}

export function createReviewApi(axios: AxiosInstance, baseUrl: string): ReviewApi {
  return {
    brief: async () => (await axios.get<Brief>(`${baseUrl}/brief`)).data,
    closeBrief: async () => {
      await axios.post(`${baseUrl}/brief/close`);
    },
    followUps: async () => (await axios.get<FollowUp[]>(`${baseUrl}/follow-ups`)).data,
    answerFollowUp: async (id, answer) =>
      (await axios.post<FollowUp>(`${baseUrl}/follow-ups/${id}/answer`, { answer })).data,
    endFollowUp: async (id) => (await axios.post<FollowUp>(`${baseUrl}/follow-ups/${id}/end`)).data,
  };
}
