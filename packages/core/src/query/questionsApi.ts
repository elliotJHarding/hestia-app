import type { AxiosInstance } from 'axios';

/**
 * What Hestia asks the household outside a chat. Hand-written like mailApi.ts, because this API is not in the
 * meals_model contract yet.
 */

/** CHOICE takes one answer. FOOD_RULES asks about allergies and foods to avoid, and takes several. */
export type QuestionKind = 'CHOICE' | 'FOOD_RULES';

/** ENDED: a member does not want this question. */
export type QuestionStatus = 'WAITING' | 'ANSWERED' | 'ENDED';

export interface QuickAnswer {
  answer: string;
  /** What Hestia does after this answer. Null for a food rule. */
  then: string | null;
}

export interface Question {
  id: string;
  kind: QuestionKind;
  topic: string;
  text: string;
  /** "Based on your last 10 shops". Null for FOOD_RULES, which has no finding and no facts. */
  evidence: string | null;
  /** "9 of your last 10 shops were on a Monday". */
  finding: string | null;
  facts: string[];
  answers: QuickAnswer[];
  /** What Hestia assumes until a member answers. */
  guess: string;
  /** The one member that the question is for, or null when it is for the household. */
  member: string | null;
  status: QuestionStatus;
  answer: string | null;
  askedAt: string;
  /** The member who answered or ended the question. */
  decidedBy: string | null;
  decidedAt: string | null;
}

export interface QuestionsApi {
  /** Every question that this member can see, oldest first. */
  list(): Promise<Question[]>;
  /** The first answer. 409 when another member answered in the meantime. */
  answer(id: string, answer: string): Promise<Question>;
  changeAnswer(id: string, answer: string): Promise<Question>;
  end(id: string): Promise<Question>;
}

export function createQuestionsApi(axios: AxiosInstance, baseUrl: string): QuestionsApi {
  const url = (path = '') => `${baseUrl}/questions${path}`;
  return {
    list: async () => (await axios.get<Question[]>(url())).data,
    answer: async (id, answer) => (await axios.post<Question>(url(`/${id}/answer`), { answer })).data,
    changeAnswer: async (id, answer) => (await axios.put<Question>(url(`/${id}/answer`), { answer })).data,
    end: async (id) => (await axios.post<Question>(url(`/${id}/end`))).data,
  };
}
