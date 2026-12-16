import type { AxiosInstance } from 'axios';

/**
 * The area dashboards: Cars, Insurance, the Calendar summary and the areas the agent makes.
 * Hand-written like chatApi.ts, because these APIs are not in the meals_model contract yet.
 * The types mirror hestia/AREAS_CONTRACT.md. Dates are ISO dates (2026-12-16); money is in pounds.
 */

/** Who made the last change to an item, and when (an ISO instant). */
export interface ChangeSource {
  by: 'member' | 'agent';
  name: string;
  at: string;
}

export interface VehicleInput {
  name: string;
  registration: string | null;
  /** A member's name. */
  mainDriver: string | null;
  mileageKm: number | null;
  motDue: string | null;
  serviceDue: string | null;
  serviceDueKm: number | null;
  roadTaxDue: string | null;
  notes: string | null;
}

export interface Vehicle extends VehicleInput {
  id: string;
  /** The car policy that names this vehicle, if one exists. Read only. */
  insurancePolicyId: string | null;
  insuranceRenewal: string | null;
  lastChange: ChangeSource;
}

export type PolicyKind = 'HOME' | 'CONTENTS' | 'CAR' | 'LIFE' | 'TRAVEL' | 'PET' | 'HEALTH' | 'OTHER';
export type PremiumFrequency = 'MONTHLY' | 'ANNUAL';

export interface InsurancePolicyInput {
  kind: PolicyKind;
  name: string;
  provider: string | null;
  policyNumber: string | null;
  /** For a CAR policy only. */
  vehicleId: string | null;
  coverSummary: string | null;
  renewalDate: string | null;
  premium: number | null;
  premiumFrequency: PremiumFrequency | null;
  notes: string | null;
}

export interface InsurancePolicy extends InsurancePolicyInput {
  id: string;
  lastChange: ChangeSource;
}

export interface UpcomingDate {
  date: string;
  title: string;
  /** The area key, for example "cars". */
  area: string;
  areaName: string;
}

export interface CalendarWeekEvent {
  title: string;
  /** An ISO date-time with offset; null when the calendar gave no start. */
  start: string | null;
  allDay: boolean;
  /** Every member whose calendars hold this event. */
  members: string[];
}

export interface CalendarWeek {
  from: string;
  to: string;
  events: CalendarWeekEvent[];
  /** Members whose calendars could not be read, for example because they did not link Google. */
  membersNotIncluded: string[];
}

export type AreaIconName =
  | 'home' | 'paw' | 'heart' | 'wrench' | 'leaf' | 'star'
  | 'book' | 'money' | 'gift' | 'briefcase' | 'plane' | 'box';

export type AreaBlock =
  | { id: string; type: 'figures'; title: string | null; items: { label: string; value: string }[] }
  | { id: string; type: 'notes'; title: string | null; text: string }
  | { id: string; type: 'list'; title: string | null; items: { text: string; detail: string | null; date: string | null }[] }
  | { id: string; type: 'checklist'; title: string | null; items: { id: string; text: string; done: boolean; due: string | null }[] }
  | { id: string; type: 'cards'; title: string | null; cards: AreaCard[] };

export interface AreaCard {
  title: string;
  subtitle: string | null;
  fields: { label: string; value: string | null; date: string | null }[];
}

/** An area that the agent made. The agent composes its dashboard from blocks. */
export interface CustomArea {
  key: string;
  name: string;
  icon: AreaIconName;
  /** What the area is for. The agent gets it as the area's context in chats. */
  purpose: string;
  blocks: AreaBlock[];
  lastChange: ChangeSource;
}

export type CustomAreaSummary = Pick<CustomArea, 'key' | 'name' | 'icon'>;

export interface AreasApi {
  listVehicles(): Promise<Vehicle[]>;
  createVehicle(input: VehicleInput): Promise<Vehicle>;
  updateVehicle(id: string, input: VehicleInput): Promise<Vehicle>;
  deleteVehicle(id: string): Promise<void>;

  listPolicies(): Promise<InsurancePolicy[]>;
  createPolicy(input: InsurancePolicyInput): Promise<InsurancePolicy>;
  updatePolicy(id: string, input: InsurancePolicyInput): Promise<InsurancePolicy>;
  deletePolicy(id: string): Promise<void>;

  listCustomAreas(): Promise<CustomAreaSummary[]>;
  getCustomArea(key: string): Promise<CustomArea>;
  deleteCustomArea(key: string): Promise<void>;
  setNotes(key: string, blockId: string, text: string): Promise<CustomArea>;
  setItemDone(key: string, blockId: string, itemId: string, done: boolean): Promise<CustomArea>;

  upcomingDates(days: number): Promise<UpcomingDate[]>;
  calendarWeek(): Promise<CalendarWeek>;
}

export function createAreasApi(axios: AxiosInstance, baseUrl: string): AreasApi {
  const url = (path: string) => `${baseUrl}${path}`;
  const area = (key: string) => url(`/areas/custom/${encodeURIComponent(key)}`);
  return {
    listVehicles: async () => (await axios.get<Vehicle[]>(url('/vehicles'))).data,
    createVehicle: async (input) => (await axios.post<Vehicle>(url('/vehicles'), input)).data,
    updateVehicle: async (id, input) => (await axios.put<Vehicle>(url(`/vehicles/${id}`), input)).data,
    deleteVehicle: async (id) => {
      await axios.delete(url(`/vehicles/${id}`));
    },

    listPolicies: async () => (await axios.get<InsurancePolicy[]>(url('/insurance-policies'))).data,
    createPolicy: async (input) => (await axios.post<InsurancePolicy>(url('/insurance-policies'), input)).data,
    updatePolicy: async (id, input) =>
      (await axios.put<InsurancePolicy>(url(`/insurance-policies/${id}`), input)).data,
    deletePolicy: async (id) => {
      await axios.delete(url(`/insurance-policies/${id}`));
    },

    listCustomAreas: async () => (await axios.get<CustomAreaSummary[]>(url('/areas/custom'))).data,
    getCustomArea: async (key) => (await axios.get<CustomArea>(area(key))).data,
    deleteCustomArea: async (key) => {
      await axios.delete(area(key));
    },
    setNotes: async (key, blockId, text) =>
      (await axios.put<CustomArea>(`${area(key)}/blocks/${blockId}/notes`, { text })).data,
    setItemDone: async (key, blockId, itemId, done) =>
      (await axios.put<CustomArea>(`${area(key)}/blocks/${blockId}/items/${itemId}/done`, { done })).data,

    upcomingDates: async (days) =>
      (await axios.get<UpcomingDate[]>(url('/areas/upcoming'), { params: { days } })).data,
    calendarWeek: async () => (await axios.get<CalendarWeek>(url('/areas/calendar/week'))).data,
  };
}
