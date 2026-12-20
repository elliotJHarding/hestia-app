import type { DateSource, InsurancePolicy, PremiumFrequency, StatusView, Vehicle } from '@meals_client/core';
import { daysUntil, shortDate } from '../hestia/dates';
import { toneOf, type StatusTone } from '../hestia/Status';

/**
 * What the Cars screens work out from a car and its policies: how soon each date is,
 * the words for it, the next 12 months, and the yearly costs.
 */

const YEAR_DAYS = 365;

/** "in 23 days", "today", "3 days late", or "14 months late" when it is more than two months late. */
export function inDays(date: string): string {
  const days = daysUntil(date);
  if (days === 0) return 'today';
  if (days < -60) return `${Math.floor(-days / 30.44)} months late`;
  if (days < 0) return `${-days} day${days === -1 ? '' : 's'} late`;
  return `in ${days} day${days === 1 ? '' : 's'}`;
}

/** "Jul 2027": a date that is far off reads as its month. */
export function monthOf(date: string): string {
  const [year, month] = date.split('-').map(Number);
  return new Date(year, month - 1, 1).toLocaleDateString('en-GB', { month: 'short', year: 'numeric' });
}

/** The car's CAR and BREAKDOWN policies. */
export function policiesOf(vehicle: Vehicle, policies: InsurancePolicy[] | undefined) {
  const forCar = (policies ?? []).filter((policy) => policy.vehicleId === vehicle.id);
  return {
    insurance: forCar.find((policy) => policy.kind === 'CAR') ?? null,
    breakdown: forCar.find((policy) => policy.kind === 'BREAKDOWN') ?? null,
  };
}

/** No state is known: a policy or a date that nobody has found yet. */
export const UNKNOWN_STATUS: StatusView = { state: 'UNKNOWN', tone: 'UNKNOWN', date: null, days: null };

/**
 * One of the dates that a car needs, as the tiles, the legal rows and "Coming up" show it. The state comes
 * from the server's one status rule. Only the words are the app's.
 */
export interface CarDate {
  label: string;
  status: StatusView;
  source: DateSource | null;
  basis: string | null;
}

export const isEstimated = (carDate: CarDate) => carDate.source === 'ESTIMATED';

export const carDateTone = (carDate: CarDate): StatusTone => toneOf(carDate.status);

export function roadTaxDate(vehicle: Vehicle): CarDate {
  return { label: 'Road tax', status: vehicle.statuses.roadTax, source: vehicle.roadTaxDueSource ?? null, basis: vehicle.roadTaxDueBasis ?? null };
}

export function motDate(vehicle: Vehicle): CarDate {
  return { label: 'MOT', status: vehicle.statuses.mot, source: vehicle.motDueSource ?? null, basis: vehicle.motDueBasis ?? null };
}

/** The next service. The server counts a service as overdue at its date or at its distance. */
export function serviceDate(vehicle: Vehicle): CarDate {
  return { label: 'Service', status: vehicle.statuses.service, source: vehicle.serviceDueSource ?? null, basis: vehicle.serviceDueBasis ?? null };
}

export function insuranceDate(vehicle: Vehicle, policy: InsurancePolicy | null): CarDate {
  return { label: 'Insurance', status: vehicle.statuses.insurance, source: policy?.renewalDateSource ?? null, basis: policy?.renewalDateBasis ?? null };
}

export function breakdownDate(policy: InsurancePolicy | null): CarDate {
  return { label: 'Breakdown', status: policy?.state ?? UNKNOWN_STATUS, source: policy?.renewalDateSource ?? null, basis: policy?.renewalDateBasis ?? null };
}

/** The short value in an overview tile: "Jul 2027", "31 Jan", "Overdue" or "Unpaid". */
export function tileText({ status }: CarDate): string {
  switch (status.state) {
    case 'PAYMENT_FAILED':
      return 'Unpaid';
    case 'ENDED':
      return 'Ended';
    case 'NOT_CONFIRMED':
      return 'Unsure';
    case 'OVERDUE':
      return 'Overdue';
    case 'UNKNOWN':
      return 'Unknown';
    case 'DUE_SOON':
      return status.date ? shortDate(status.date) : 'Soon';
    default:
      return status.date ? monthOf(status.date) : 'Unknown';
  }
}

/** The value at the end of a legal row: "Until 31 Jul 2027", "Overdue since 2 Dec" or "Payment failed". */
export function untilText({ status }: CarDate): string {
  switch (status.state) {
    case 'PAYMENT_FAILED':
      return 'Payment failed';
    case 'ENDED':
      return 'Ended';
    case 'NOT_CONFIRMED':
      return 'Not confirmed';
    case 'UNKNOWN':
      return 'Not known';
    case 'OVERDUE':
      // A service can be overdue at its distance while its date is still to come.
      return status.date && (status.days ?? 0) < 0 ? `Overdue since ${shortDate(status.date)}` : 'Overdue by distance';
    default:
      return status.date ? `Until ${shortDate(status.date)}` : 'Not known';
  }
}

const SOURCE_NAMES: Record<DateSource, string> = {
  MEMBER: 'You typed it',
  EMAIL: 'From an email',
  ESTIMATED: 'Estimated',
  DVLA: 'From the DVLA record',
  DVSA: 'From the DVSA MOT history',
};

/**
 * Why a date or number is what it is: the agent's basis, or else where it came from.
 * An estimate asks the member to check it.
 */
export function sourceText(source: DateSource | null, basis: string | null): string | null {
  if (source === 'ESTIMATED') return `Estimated: ${basis ?? 'worked out from a yearly cycle'}. Tap to correct.`;
  return basis ?? (source ? SOURCE_NAMES[source] : null);
}

/** The soonest date the car needs, for the line under its tiles. Overdue dates come first. */
export function nextDate(dates: CarDate[]): CarDate | null {
  return dates
    .filter((carDate) => carDate.status.date !== null)
    .reduce<CarDate | null>(
      (soonest, carDate) => (!soonest || carDate.status.date! < soonest.status.date! ? carDate : soonest),
      null,
    );
}

/** A date in "Coming up" on a car's screen: the next 12 months, soonest first. Overdue dates come first. */
export interface ComingUp {
  label: string;
  date: string;
  tone: StatusTone;
  estimated: boolean;
}

/**
 * The tone of the date alone: a near date is ember and a past date is red. A failed payment shows on its
 * legal row and as a todo, not here.
 */
const DATE_TONES: Partial<Record<StatusView['state'], StatusTone>> = { DUE_SOON: 'soon', OVERDUE: 'problem' };

export function comingUpOf(dates: CarDate[]): ComingUp[] {
  return dates
    .filter((carDate) => carDate.status.date !== null && (carDate.status.days ?? 0) <= YEAR_DAYS)
    .map((carDate) => ({
      label: carDate.label,
      date: carDate.status.date!,
      tone: DATE_TONES[carDate.status.state] ?? 'ok',
      estimated: isEstimated(carDate),
    }))
    .sort((a, b) => a.date.localeCompare(b.date));
}

export function yearlyPremium(premium: number | null, frequency: PremiumFrequency | null): number | null {
  if (premium === null || frequency === null) return null;
  return frequency === 'MONTHLY' ? premium * 12 : premium;
}

/** The yearly costs of running the car, largest first, as in the Money section. Finance shows on its own. */
export function runningCosts(
  vehicle: Vehicle,
  insurance: InsurancePolicy | null,
  breakdown: InsurancePolicy | null,
): { label: string; pounds: number }[] {
  const costs = [
    { label: 'Insurance', pounds: insurance ? yearlyPremium(insurance.premium, insurance.premiumFrequency) : null },
    { label: 'Tax', pounds: vehicle.roadTaxYearly ?? null },
    { label: 'Breakdown', pounds: breakdown ? yearlyPremium(breakdown.premium, breakdown.premiumFrequency) : null },
  ];
  return costs
    .filter((cost): cost is { label: string; pounds: number } => cost.pounds !== null && cost.pounds > 0)
    .sort((a, b) => b.pounds - a.pounds);
}

/**
 * The distance allowed by the finance so far, against the limit for the whole agreement.
 * The contract has no mileage at the start of the agreement, so the car's whole mileage counts.
 */
export function financeDistance(vehicle: Vehicle) {
  const finance = vehicle.finance;
  if (!finance?.kmPerYear || !finance.startsOn || !finance.endsOn || vehicle.mileageKm === null) return null;
  const agreementDays = daysUntil(finance.endsOn) - daysUntil(finance.startsOn);
  if (agreementDays <= 0) return null;
  const limitKm = Math.round((finance.kmPerYear * agreementDays) / YEAR_DAYS);
  const allowedTodayKm = Math.round((finance.kmPerYear * Math.max(0, -daysUntil(finance.startsOn))) / YEAR_DAYS);
  return {
    drivenKm: vehicle.mileageKm,
    limitKm,
    allowedTodayKm: Math.min(allowedTodayKm, limitKm),
    excessPerKm: finance.excessPerKm,
  };
}

/** "2019 · Petrol · Blue", the words under a car's name. */
export function carFacts(vehicle: Vehicle): string[] {
  return [vehicle.year ? String(vehicle.year) : null, capitalised(vehicle.fuel), capitalised(vehicle.colour)].filter(
    (fact): fact is string => Boolean(fact),
  );
}

/** "Blue 2019 VW Golf, petrol", as a member reads it to the breakdown service. */
export function carDescription(vehicle: Vehicle): string {
  const lead = [capitalised(vehicle.colour), vehicle.year, vehicle.name].filter(Boolean).join(' ');
  return vehicle.fuel ? `${lead}, ${vehicle.fuel.toLowerCase()}` : lead;
}

function capitalised(text: string | null | undefined): string | null {
  return text ? text.charAt(0).toUpperCase() + text.slice(1).toLowerCase() : null;
}

const POUNDS = new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP', maximumFractionDigits: 0 });
const KM = new Intl.NumberFormat('en-GB');

/** "£644": the car screens round money to whole pounds. */
export const pounds = (amount: number): string => POUNDS.format(amount);

/** "8p" or "£1.20", the cost of one kilometre over the finance limit. */
export const perKm = (amount: number): string =>
  amount < 1 ? `${Math.round(amount * 100)}p` : `£${amount.toFixed(2)}`;

/** "28,450 km". */
export const km = (distance: number): string => `${KM.format(distance)} km`;
