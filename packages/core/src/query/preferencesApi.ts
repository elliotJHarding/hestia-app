import type { AxiosInstance } from 'axios';

/**
 * What Hestia knows about how the members like things. Hand-written like questionsApi.ts, because this API is not in
 * the meals_model contract yet.
 */

/** SUGGESTED: Hestia thinks so, and does nothing with it until a member accepts it. */
export type PreferenceStatus = 'SUGGESTED' | 'KEPT';

export interface Preference {
  id: string;
  /** The one member that it is for and who sees it, or null when it is for the household. */
  member: string | null;
  /** "No mushrooms in meals." */
  text: string;
  /** Why Hestia thinks so: "Emma said so in a chat". */
  basis: string;
  status: PreferenceStatus;
  changedAt: string;
}

export interface PreferencesApi {
  list(): Promise<Preference[]>;
  accept(id: string): Promise<Preference>;
  correct(id: string, text: string): Promise<Preference>;
  /** Turns down a suggestion, or makes Hestia forget. */
  remove(id: string): Promise<void>;
}

export function createPreferencesApi(axios: AxiosInstance, baseUrl: string): PreferencesApi {
  const url = `${baseUrl}/preferences`;
  return {
    list: async () => (await axios.get<Preference[]>(url)).data,
    accept: async (id) => (await axios.post<Preference>(`${url}/${id}/accept`)).data,
    correct: async (id, text) => (await axios.put<Preference>(`${url}/${id}`, { text })).data,
    remove: async (id) => {
      await axios.delete(`${url}/${id}`);
    },
  };
}
