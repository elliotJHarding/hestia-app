import type { AxiosInstance } from 'axios';
import { dataUriOf } from './dataUri';

/**
 * The area dashboards: Cars, Insurance, House, Bills, the Calendar summary and the areas the agent makes.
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
export type DateSource = 'MEMBER' | 'EMAIL' | 'CALENDAR' | 'ESTIMATED' | 'DVLA' | 'DVSA';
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
  | 'WARRANTY'
  | 'METER_READING'
  | 'OTHER';

/** A member's todo. At most one of vehicleId, policyId, houseItemId, billId and tripId says what it is about. */
export interface TodoInput {
  title: string;
  notes?: string | null;
  kind?: TodoKind | null;
  dueOn?: string | null;
  amount?: number | null;
  vehicleId?: string | null;
  policyId?: string | null;
  houseItemId?: string | null;
  billId?: string | null;
  tripId?: string | null;
}

/**
 * One thing that a household member must do. origin RULE: Hestia made it from a near or past date, and it
 * closes itself when the date moves on. An open PAYMENT todo on a policy or a bill marks it unpaid.
 */
export interface Todo {
  id: string;
  title: string;
  notes: string | null;
  /** What Hestia found or drafted for it. Members write in notes. An older server leaves it out. */
  prepared?: string | null;
  kind: TodoKind;
  dueOn: string | null;
  amount: number | null;
  vehicleId: string | null;
  policyId: string | null;
  houseItemId: string | null;
  billId: string | null;
  /** An older server leaves it out. */
  tripId?: string | null;
  origin: 'MEMBER' | 'AGENT' | 'RULE';
  /** Why it exists, like "Aviva Zero email, 14 Aug 2026". */
  basis: string | null;
  createdOn: string;
  closedOn: string | null;
  closedBecause: 'DONE' | 'NOT_NEEDED' | null;
  closedBy: string | null;
  lastChange: ChangeSource | null;
  /** The member who does it. Null for anyone. */
  assignee: { id: number; name: string } | null;
}

/** Someone in the household. The caller comes first in the list. */
export interface HouseholdMember {
  id: number;
  name: string;
  you: boolean;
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

export type PolicyKind =
  | 'HOME' | 'CONTENTS' | 'HOME_EMERGENCY' | 'CAR' | 'BREAKDOWN' | 'LIFE' | 'TRAVEL' | 'PET' | 'HEALTH' | 'OTHER';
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

/**
 * The home itself: one for each household. A save replaces every field.
 * The places (stopcock to spareKey) are for the emergency screen: members write them, and the agent
 * fills only the empty ones.
 */
export interface HouseInput {
  /** One line: "12 Example Street, Exampletown". A new address starts a drawing. */
  address: string | null;
  postcode: string | null;
  propertyType: string | null;
  bedrooms: number | null;
  floorAreaM2: number | null;
  tenure: 'OWNED' | 'RENTED' | null;
  /** When the household moved in. */
  since: string | null;
  /** One letter, A to I. */
  councilTaxBand: string | null;
  council: string | null;
  /** The EPC letter, A to G, and score, 1 to 100. */
  energyRating: string | null;
  energyScore: number | null;
  energyValidUntil: string | null;
  heating: string | null;
  stopcock: string | null;
  fuseBox: string | null;
  gasMeter: string | null;
  electricityMeter: string | null;
  spareKey: string | null;
  notes: string | null;
}

export interface House extends HouseInput {
  /** When Hestia drew the house; null when it has none. Each new picture changes it. */
  pictureMadeAt: string | null;
  /** Where the drawing came from, "Google Street View, Jul 2025": shown under the drawing. */
  pictureSource: string | null;
  /** How the house is dressed up today; null when it shows its own drawing. */
  look?: HouseLook | null;
  lastChange: ChangeSource | null;
}

/** A second drawing of the house, dressed up, that shows in place of its own drawing until lastDay. */
export interface HouseLook {
  /** Like "Christmas". */
  name: string;
  /** Null when the look stays until a member takes it off. */
  lastDay: string | null;
  /** Each new look changes it. */
  madeAt: string;
}

/**
 * CHECK: a safety check that repeats, like the boiler service. APPLIANCE: a thing the household owns, with
 * its warranty. CONTACT: a tradesperson the household used.
 */
export type HouseItemKind = 'CHECK' | 'APPLIANCE' | 'CONTACT';

export interface HouseItemInput {
  kind: HouseItemKind;
  name: string;
  /** Make and model, or the person's name. */
  detail: string | null;
  /** CHECK: last done. APPLIANCE: bought on. CONTACT: the last job. */
  lastDone: string | null;
  /** CHECK: next due. APPLIANCE: the warranty ends. CONTACT: null. */
  dueOn: string | null;
  dueOnSource?: DateSource | null;
  dueOnBasis?: string | null;
  /** CHECK only, 1 to 240. A CHECK saved with lastDone and everyMonths and no dueOn gets its dueOn worked out. */
  everyMonths: number | null;
  /** CONTACT only. */
  phone: string | null;
  /** Pounds: the last job, or the price paid. */
  cost: number | null;
  notes: string | null;
}

export interface HouseItem extends HouseItemInput {
  id: string;
  /** From dueOn, for CHECK and APPLIANCE. UNKNOWN for CONTACT. */
  state: StatusView;
  lastChange: ChangeSource;
}

/** Insurance premiums and car costs are not bills: Bills reads them from Insurance and Cars. */
export type BillKind =
  | 'MORTGAGE' | 'RENT' | 'COUNCIL_TAX' | 'ENERGY' | 'WATER' | 'BROADBAND' | 'MOBILE'
  | 'TV_LICENCE' | 'SUBSCRIPTION' | 'OTHER';
export type BillFrequency = 'MONTHLY' | 'QUARTERLY' | 'ANNUAL';
export type PaymentMethod = 'DIRECT_DEBIT' | 'CARD' | 'MANUAL';

export interface BillInput {
  kind: BillKind;
  name: string;
  provider: string | null;
  accountNumber: string | null;
  /** Pounds, each payment. */
  amount: number | null;
  frequency: BillFrequency | null;
  /** When it is not the frequency's: council tax is often 10 monthly payments. */
  paymentsPerYear: number | null;
  /** Day of the month, 1 to 31. */
  paymentDay: number | null;
  /** 1 to 12, ANNUAL and QUARTERLY only (the first quarter's month). */
  paymentMonth: number | null;
  paymentMethod: PaymentMethod | null;
  /** A fixed rate's end (mortgage), or a minimum term's end (broadband). */
  contractEndsOn: string | null;
  contractEndsOnSource?: DateSource | null;
  contractEndsOnBasis?: string | null;
  /** A price change that the provider announced. The server moves it into amount when newAmountFrom passes. */
  newAmount: number | null;
  newAmountFrom: string | null;
  newAmountBasis?: string | null;
  /** Free text: "Flexible Octopus: 24.50p a kWh, 53.00p a day". */
  tariff: string | null;
  notes: string | null;
}

export interface Bill extends BillInput {
  id: string;
  /** amount × payments a year. */
  yearlyCost: number | null;
  /** PAYMENT_FAILED while an open PAYMENT todo names the bill; else from contractEndsOn. */
  state: StatusView;
  lastChange: ChangeSource;
}

/** At least one value. ENERGY and WATER bills only. */
export interface MeterReadingInput {
  readOn: string;
  electricityKwh?: number | null;
  gasM3?: number | null;
  waterM3?: number | null;
  supplierEstimate?: boolean;
}

export interface MeterReading {
  id: string;
  billId: string;
  readOn: string;
  electricityKwh: number | null;
  gasM3: number | null;
  waterM3: number | null;
  /** The supplier estimated it. Members' readings are never estimates. */
  supplierEstimate: boolean;
  /** A member's name, "Hestia" or the provider. */
  by: string;
}

export type BookingKind = 'TRAVEL' | 'STAY' | 'CAR' | 'ACTIVITY';
/** NOT_NEEDED: nothing to book, for example when the household drives there. */
export type BookingState = 'BOOKED' | 'TO_BOOK' | 'NOT_NEEDED';

/** One part of a trip: a flight, a lodge, a hire car, an activity. */
export interface TripBooking {
  /** Left out for a new booking. */
  id?: string;
  kind: BookingKind;
  state: BookingState;
  name: string;
  provider: string | null;
  reference: string | null;
  /** One line that a member needs on the day: "Check in from 16:00". */
  detail: string | null;
  startsOn: string | null;
  endsOn: string | null;
  price: number | null;
  paid: boolean | null;
  /** The server sets both: a booking that a member changes is theirs. */
  source?: DateSource | null;
  basis?: string | null;
}

/** A save replaces every field. The sources work like a car date's: the server makes what a member changes theirs. */
export interface TripInput {
  name: string;
  startsOn: string | null;
  endsOn: string | null;
  datesSource?: DateSource | null;
  datesBasis?: string | null;
  /** A name that a map finds: "Lakeside Lodges Keswick". */
  place: string | null;
  placeSource?: DateSource | null;
  placeBasis?: string | null;
  address: string | null;
  who: string | null;
  notes: string | null;
  bookings: TripBooking[];
}

/** From the server's one status rule. state null: nobody knows yet. */
export interface BookingStatus {
  state: BookingState | null;
  tone: StatusView['tone'];
}

export interface Trip extends TripInput {
  id: string;
  statuses: { travel: BookingStatus; stay: BookingStatus; car: BookingStatus; activities: BookingStatus };
  /** When Hestia drew the place; null when it has no drawing. Each new drawing changes it. */
  pictureMadeAt: string | null;
  lastChange: ChangeSource;
}

export interface UpcomingDate {
  date: string;
  /** The last day of something that takes longer than a day, like a trip. An older server leaves it out. */
  endsOn?: string | null;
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
  | { id: string; type: 'cards'; title: string | null; cards: AreaCard[] }
  | AreaLead
  | { id: string; type: 'stages'; title: string | null; items: AreaStage[] }
  | { id: string; type: 'rows'; title: string | null; items: AreaRow[] }
  | { id: string; type: 'todos'; title: string | null; todoIds: string[] };

/** The one thing to see first. Its title shows large. */
export interface AreaLead {
  id: string;
  type: 'lead';
  title: string;
  /** A member's photo: see useAreaPicture. */
  pictureId: string | null;
  startsOn: string | null;
  endsOn: string | null;
  /** The time of day on startsOn, in words: "9:20". */
  time: string | null;
  text: string | null;
  figures: { label: string; value: string }[];
}

export interface AreaStage {
  text: string;
  startsOn: string | null;
  endsOn: string | null;
  done: boolean;
}

export interface AreaRow {
  text: string;
  detail: string | null;
  /** An organisation: the row shows its logo. */
  provider: string | null;
  icon: AreaIconName | null;
  pictureId: string | null;
  value: string | null;
  startsOn: string | null;
  endsOn: string | null;
  phone: string | null;
  /** The row opens this todo. */
  todoId: string | null;
}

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

/** The logo of an organisation. A row shows the logo that its provider's name matches: see useLogo. */
export interface Logo {
  id: string;
  /** "Octopus Energy", or a make like "Bosch". */
  name: string;
  /** Where Hestia got it, "octopus.energy". */
  domain: string;
  /** An ISO instant. Each new logo changes it. */
  savedAt: string;
}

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

  /** The household's house, or null until a member or the agent saves it. */
  getHouse(): Promise<House | null>;
  /** A new or changed address also starts a drawing. */
  saveHouse(input: HouseInput): Promise<House>;
  /** The house drawing as a data URI, fetched with the member's sign-in, as vehiclePicture. */
  housePicture(house: Pick<House, 'pictureMadeAt'>): Promise<string>;
  /** Asks Hestia to draw the house again, from Street View. Returns the chat in which the agent replies. */
  drawHousePicture(): Promise<{ conversationId: string }>;
  /** The drawing of the house's look as a data URI, as housePicture. */
  houseLookPicture(look: Pick<HouseLook, 'madeAt'>): Promise<string>;
  /** Asks Hestia to dress the house up as the member says. Returns the chat in which it replies. */
  drawHouseLook(look: string): Promise<{ conversationId: string }>;
  /** The house shows its own drawing again. */
  takeOffHouseLook(): Promise<void>;
  listHouseItems(): Promise<HouseItem[]>;
  createHouseItem(input: HouseItemInput): Promise<HouseItem>;
  updateHouseItem(id: string, input: HouseItemInput): Promise<HouseItem>;
  deleteHouseItem(id: string): Promise<void>;

  listBills(): Promise<Bill[]>;
  createBill(input: BillInput): Promise<Bill>;
  updateBill(id: string, input: BillInput): Promise<Bill>;
  /** Its readings and todos go too. */
  deleteBill(id: string): Promise<void>;
  /** Newest first. */
  listMeterReadings(billId: string): Promise<MeterReading[]>;
  addMeterReading(billId: string, input: MeterReadingInput): Promise<MeterReading>;
  deleteMeterReading(billId: string, readingId: string): Promise<void>;

  /** By start date, past trips too. */
  listTrips(): Promise<Trip[]>;
  createTrip(input: TripInput): Promise<Trip>;
  updateTrip(id: string, input: TripInput): Promise<Trip>;
  /** Its todos go too. */
  deleteTrip(id: string): Promise<void>;
  /** The drawing of the trip's place as a data URI, as vehiclePicture. */
  tripPicture(trip: Pick<Trip, 'id' | 'pictureMadeAt'>): Promise<string>;
  /** Asks Hestia to draw the trip's place. Returns the chat in which the agent replies. */
  drawTripPicture(id: string): Promise<{ conversationId: string }>;

  listLogos(): Promise<Logo[]>;
  /** The logo as a data URI, fetched with the member's sign-in, as vehiclePicture. */
  logoImage(logo: Pick<Logo, 'id' | 'savedAt'>): Promise<string>;

  listMembers(): Promise<HouseholdMember[]>;

  /** The open todos by due date, then those closed in the last 30 days. */
  listTodos(): Promise<Todo[]>;
  addTodo(input: TodoInput): Promise<Todo>;
  changeTodo(id: string, input: TodoInput): Promise<Todo>;
  /** memberId null: anyone. A member who gets a todo from another gets a notification. */
  assignTodo(id: string, memberId: number | null): Promise<Todo>;
  todoDone(id: string): Promise<Todo>;
  reopenTodo(id: string): Promise<Todo>;
  /** A member's own todo goes. One from Hestia closes as not needed, so it does not come back. */
  removeTodo(id: string): Promise<void>;

  listCustomAreas(): Promise<CustomAreaSummary[]>;
  getCustomArea(key: string): Promise<CustomArea>;
  deleteCustomArea(key: string): Promise<void>;
  /** A member's photo in an agent-made area, as a data URI. */
  areaPicture(id: string): Promise<string>;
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

    // The server answers null with an empty body, which axios reads as an empty string.
    getHouse: async () => (await axios.get<House | ''>(url('/house'))).data || null,
    saveHouse: async (input) => (await axios.put<House>(url('/house'), input)).data,
    housePicture: async ({ pictureMadeAt }) => {
      const response = await axios.get<Blob>(url(`/house/picture?v=${encodeURIComponent(pictureMadeAt ?? '')}`), {
        responseType: 'blob',
      });
      return dataUriOf(response.data);
    },
    drawHousePicture: async () => (await axios.post<{ conversationId: string }>(url('/house/picture/draw'))).data,
    houseLookPicture: async ({ madeAt }) => {
      const response = await axios.get<Blob>(url(`/house/look/picture?v=${encodeURIComponent(madeAt)}`), {
        responseType: 'blob',
      });
      return dataUriOf(response.data);
    },
    drawHouseLook: async (look) => (await axios.post<{ conversationId: string }>(url('/house/look/draw'), { look })).data,
    takeOffHouseLook: async () => {
      await axios.delete(url('/house/look'));
    },
    listHouseItems: async () => (await axios.get<HouseItem[]>(url('/house-items'))).data,
    createHouseItem: async (input) => (await axios.post<HouseItem>(url('/house-items'), input)).data,
    updateHouseItem: async (id, input) => (await axios.put<HouseItem>(url(`/house-items/${id}`), input)).data,
    deleteHouseItem: async (id) => {
      await axios.delete(url(`/house-items/${id}`));
    },

    listBills: async () => (await axios.get<Bill[]>(url('/bills'))).data,
    createBill: async (input) => (await axios.post<Bill>(url('/bills'), input)).data,
    updateBill: async (id, input) => (await axios.put<Bill>(url(`/bills/${id}`), input)).data,
    deleteBill: async (id) => {
      await axios.delete(url(`/bills/${id}`));
    },
    listMeterReadings: async (billId) => (await axios.get<MeterReading[]>(url(`/bills/${billId}/readings`))).data,
    addMeterReading: async (billId, input) =>
      (await axios.post<MeterReading>(url(`/bills/${billId}/readings`), input)).data,
    deleteMeterReading: async (billId, readingId) => {
      await axios.delete(url(`/bills/${billId}/readings/${readingId}`));
    },

    listTrips: async () => (await axios.get<Trip[]>(url('/trips'))).data,
    createTrip: async (input) => (await axios.post<Trip>(url('/trips'), input)).data,
    updateTrip: async (id, input) => (await axios.put<Trip>(url(`/trips/${id}`), input)).data,
    deleteTrip: async (id) => {
      await axios.delete(url(`/trips/${id}`));
    },
    tripPicture: async ({ id, pictureMadeAt }) => {
      const response = await axios.get<Blob>(url(`/trips/${id}/picture?v=${encodeURIComponent(pictureMadeAt ?? '')}`), {
        responseType: 'blob',
      });
      return dataUriOf(response.data);
    },
    drawTripPicture: async (id) =>
      (await axios.post<{ conversationId: string }>(url(`/trips/${id}/picture/draw`))).data,

    listLogos: async () => (await axios.get<Logo[]>(url('/logos'))).data,
    logoImage: async ({ id, savedAt }) => {
      const response = await axios.get<Blob>(url(`/logos/${id}/image?v=${encodeURIComponent(savedAt)}`), {
        responseType: 'blob',
      });
      return dataUriOf(response.data);
    },

    listMembers: async () => (await axios.get<HouseholdMember[]>(url('/household/members'))).data,

    listTodos: async () => (await axios.get<Todo[]>(url('/todos'))).data,
    addTodo: async (input) => (await axios.post<Todo>(url('/todos'), input)).data,
    changeTodo: async (id, input) => (await axios.put<Todo>(url(`/todos/${id}`), input)).data,
    assignTodo: async (id, memberId) => (await axios.put<Todo>(url(`/todos/${id}/assignee`), { memberId })).data,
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
    areaPicture: async (id) =>
      dataUriOf((await axios.get<Blob>(url(`/areas/pictures/${id}`), { responseType: 'blob' })).data),
    setNotes: async (key, blockId, text) =>
      (await axios.put<CustomArea>(`${area(key)}/blocks/${blockId}/notes`, { text })).data,
    setItemDone: async (key, blockId, itemId, done) =>
      (await axios.put<CustomArea>(`${area(key)}/blocks/${blockId}/items/${itemId}/done`, { done })).data,

    upcomingDates: async (days) =>
      (await axios.get<UpcomingDate[]>(url('/areas/upcoming'), { params: { days } })).data,
    calendarWeek: async () => (await axios.get<CalendarWeek>(url('/areas/calendar/week'))).data,
  };
}
