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

/** Where a date came from. A member leaves it out when saving: the server sets it. */
export type DateSource = 'MEMBER' | 'EMAIL' | 'ESTIMATED' | 'DVLA' | 'DVSA';
export type FinanceKind = 'PCP' | 'HP' | 'LEASE' | 'LOAN';

export interface CarFinance {
  kind: FinanceKind | null;
  lender: string | null;
  monthlyPayment: number | null;
  endsOn: string | null;
  /** For PCP: the optional final payment. */
  finalPayment: number | null;
  kmPerYear: number | null;
  /** When the agreement started: each finance year starts on this day. */
  startsOn: string | null;
  /** In pounds, for each kilometre over the yearly limit. */
  excessPerKm: number | null;
}

export interface ServiceRecord {
  on: string | null;
  mileageKm: number | null;
  garage: string | null;
}

/**
 * The state of a dated fact, from the server's one status rule. The app picks the words for each state.
 * days is from today to date: negative when the date is past. Null when there is no date.
 */
export interface StatusView {
  state: 'OK' | 'DUE_SOON' | 'OVERDUE' | 'UNKNOWN' | 'PAYMENT_FAILED' | 'ENDED' | 'NOT_CONFIRMED';
  /** OK has no colour, SOON is ember, PROBLEM is red, UNKNOWN is grey. */
  tone: 'OK' | 'SOON' | 'PROBLEM' | 'UNKNOWN';
  date: string | null;
  days: number | null;
}

/** insurance is the state of the CAR policy that names the car. */
export interface CarStatuses {
  roadTax: StatusView;
  mot: StatusView;
  service: StatusView;
  insurance: StatusView;
}

export type TodoKind =
  | 'PAYMENT'
  | 'RENEWAL'
  | 'MOT'
  | 'ROAD_TAX'
  | 'SERVICE'
  | 'REPAIR'
  | 'FINE'
  | 'ROAD_CHARGE'
  | 'RECALL'
  | 'OTHER';

/** A member's todo. vehicleId and policyId say what it is about. */
export interface TodoInput {
  title: string;
  notes?: string | null;
  kind?: TodoKind | null;
  dueOn?: string | null;
  amount?: number | null;
  vehicleId?: string | null;
  policyId?: string | null;
}

/**
 * One thing that a household member must do. origin RULE: Hestia made it from a near or past date, and it
 * closes itself when the date moves on. An open PAYMENT todo on a policy marks the policy unpaid.
 */
export interface Todo {
  id: string;
  title: string;
  notes: string | null;
  kind: TodoKind;
  dueOn: string | null;
  amount: number | null;
  vehicleId: string | null;
  policyId: string | null;
  origin: 'MEMBER' | 'AGENT' | 'RULE';
  /** Why it exists, like "Aviva Zero email, 14 Aug 2026". */
  basis: string | null;
  createdOn: string;
  closedOn: string | null;
  closedBecause: 'DONE' | 'NOT_NEEDED' | null;
  closedBy: string | null;
  lastChange: ChangeSource | null;
}

/**
 * The fields that a vehicle has both when saved and when read.
 * Each *Basis says why its date is what it is, for example "DVLA email, 2 Jul 2026" or
 * "test booked 26 Jun 2026, plus one year". A member's change to a date clears its basis.
 */
interface VehicleFields {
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
  year?: number | null;
  colour?: string | null;
  fuel?: string | null;
  mileageOn?: string | null;
  motDueSource?: DateSource | null;
  motDueBasis?: string | null;
  motAdvisories?: string | null;
  serviceDueSource?: DateSource | null;
  serviceDueBasis?: string | null;
  lastService?: ServiceRecord | null;
  roadTaxDueSource?: DateSource | null;
  roadTaxDueBasis?: string | null;
  roadTaxYearly?: number | null;
  roadTaxDirectDebit?: boolean | null;
  finance?: CarFinance | null;
  /** Set when the household no longer has the car. */
  soldOn?: string | null;
}

/**
 * A save replaces every field, so a form that edits only some fields sends the others back as it got them.
 * The optional fields are the ones that the agent finds in email and that the app does not edit yet.
 */
export type VehicleInput = VehicleFields;

export interface Vehicle extends VehicleFields {
  id: string;
  /** From the server's one status rule. The car's policies are in the Insurance list, by vehicleId. */
  statuses: CarStatuses;
  /** When Hestia drew the car's picture; null when it has none. Each new picture changes it. */
  pictureMadeAt: string | null;
  lastChange: ChangeSource;
}

export type PolicyKind = 'HOME' | 'CONTENTS' | 'CAR' | 'BREAKDOWN' | 'LIFE' | 'TRAVEL' | 'PET' | 'HEALTH' | 'OTHER';
/** Whether the cover is in force. A failed payment is an open PAYMENT todo on the policy, not a status. */
export type PolicyStatus = 'ACTIVE' | 'ENDED' | 'UNCONFIRMED';
export type PremiumFrequency = 'MONTHLY' | 'ANNUAL';

export interface InsurancePolicyInput {
  kind: PolicyKind;
  name: string;
  provider: string | null;
  policyNumber: string | null;
  /** For a CAR or BREAKDOWN policy only. */
  vehicleId: string | null;
  coverSummary: string | null;
  renewalDate: string | null;
  renewalDateSource?: DateSource | null;
  status?: PolicyStatus | null;
  /** For a CAR policy: the drivers it names. */
  namedDrivers?: string | null;
  premium: number | null;
  premiumFrequency: PremiumFrequency | null;
  /** The insurer's quote for the next term, in pounds. It means nothing after the renewal date. */
  renewalPremium?: number | null;
  /** How often the quote is paid. Null: as often as the premium. */
  renewalPremiumFrequency?: PremiumFrequency | null;
  notes: string | null;
  renewalDateBasis?: string | null;
  /** The number to call for help, for example the breakdown or claims line. Source and basis work as a date's. */
  helpPhone?: string | null;
  helpPhoneSource?: DateSource | null;
  helpPhoneBasis?: string | null;
  /** For a BREAKDOWN policy only. */
  breakdownCover?: BreakdownCover | null;
}

/** What a BREAKDOWN policy includes. A null part is not known. */
export interface BreakdownCover {
  roadside: boolean | null;
  /** Towing to a garage or home, anywhere in the country. */
  recovery: boolean | null;
  atHome: boolean | null;
  europe: boolean | null;
}

export interface InsurancePolicy extends InsurancePolicyInput {
  id: string;
  /** From the server's one status rule. */
  state: StatusView;
  lastChange: ChangeSource;
}

export interface UpcomingDate {
  date: string;
  title: string;
  /** The area key, for example "cars". */
  area: string;
  areaName: string;
  /** The agent worked the date out from a yearly cycle, so a member should check it. */
  estimated: boolean;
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
  /** The car's picture (a PNG). It needs the member's Authorization header, and is 404 when the car has none. */
  vehiclePictureUrl(vehicle: Pick<Vehicle, 'id' | 'pictureMadeAt'>): string;
  /**
   * The car's picture as a data URI, fetched with the member's sign-in as every API call is.
   * Why not the URL in an image: on web the image request carries no sign-in (another site's cookie).
   */
  vehiclePicture(vehicle: Pick<Vehicle, 'id' | 'pictureMadeAt'>): Promise<string>;
  /** Asks Hestia to draw the car again. Returns the chat in which the agent replies. */
  drawVehiclePicture(id: string): Promise<{ conversationId: string }>;

  listPolicies(): Promise<InsurancePolicy[]>;
  createPolicy(input: InsurancePolicyInput): Promise<InsurancePolicy>;
  updatePolicy(id: string, input: InsurancePolicyInput): Promise<InsurancePolicy>;
  deletePolicy(id: string): Promise<void>;

  /** The open todos by due date, then those closed in the last 30 days. */
  listTodos(): Promise<Todo[]>;
  addTodo(input: TodoInput): Promise<Todo>;
  changeTodo(id: string, input: TodoInput): Promise<Todo>;
  todoDone(id: string): Promise<Todo>;
  reopenTodo(id: string): Promise<Todo>;
  /** A member's own todo goes. One from Hestia closes as not needed, so it does not come back. */
  removeTodo(id: string): Promise<void>;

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
    // The URL carries pictureMadeAt, so a new picture has a new URL and an image cache can keep each one.
    vehiclePictureUrl: ({ id, pictureMadeAt }) =>
      url(`/vehicles/${id}/picture?v=${encodeURIComponent(pictureMadeAt ?? '')}`),
    vehiclePicture: async (vehicle) => {
      const response = await axios.get<Blob>(url(`/vehicles/${vehicle.id}/picture?v=${encodeURIComponent(vehicle.pictureMadeAt ?? '')}`), {
        responseType: 'blob',
      });
      return dataUriOf(response.data);
    },
    drawVehiclePicture: async (id) =>
      (await axios.post<{ conversationId: string }>(url(`/vehicles/${id}/picture/draw`))).data,

    listPolicies: async () => (await axios.get<InsurancePolicy[]>(url('/insurance-policies'))).data,
    createPolicy: async (input) => (await axios.post<InsurancePolicy>(url('/insurance-policies'), input)).data,
    updatePolicy: async (id, input) =>
      (await axios.put<InsurancePolicy>(url(`/insurance-policies/${id}`), input)).data,
    deletePolicy: async (id) => {
      await axios.delete(url(`/insurance-policies/${id}`));
    },

    listTodos: async () => (await axios.get<Todo[]>(url('/todos'))).data,
    addTodo: async (input) => (await axios.post<Todo>(url('/todos'), input)).data,
    changeTodo: async (id, input) => (await axios.put<Todo>(url(`/todos/${id}`), input)).data,
    todoDone: async (id) => (await axios.post<Todo>(url(`/todos/${id}/done`))).data,
    reopenTodo: async (id) => (await axios.post<Todo>(url(`/todos/${id}/reopen`))).data,
    removeTodo: async (id) => {
      await axios.delete(url(`/todos/${id}`));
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

function dataUriOf(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error ?? new Error('Could not read the picture'));
    reader.readAsDataURL(blob);
  });
}
