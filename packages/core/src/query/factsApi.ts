import type { AxiosInstance } from 'axios';

/**
 * What Hestia found out for the forms of websites, so that nobody enters it twice. Hand-written like preferencesApi.ts,
 * because this API is not in the meals_model contract yet.
 */
export interface HouseholdFact {
  id: string;
  /** "Home insurance" */
  about: string;
  /** "Excess" */
  name: string;
  value: string;
  /** "insurer.co.uk, 2 January 2027" */
  source: string;
  /** False while it is only a likely answer. */
  confirmed: boolean;
  /** It comes from this member's own chat, so nobody else sees it. */
  isPrivate: boolean;
}

export interface FactsApi {
  list(): Promise<HouseholdFact[]>;
  /** The member says that this is right. */
  confirm(id: string, value: string): Promise<HouseholdFact>;
  remove(id: string): Promise<void>;
}

export function createFactsApi(axios: AxiosInstance, baseUrl: string): FactsApi {
  const url = `${baseUrl}/facts`;
  return {
    list: async () => (await axios.get<HouseholdFact[]>(url)).data,
    confirm: async (id, text) => (await axios.put<HouseholdFact>(`${url}/${id}`, { text })).data,
    remove: async (id) => {
      await axios.delete(`${url}/${id}`);
    },
  };
}
