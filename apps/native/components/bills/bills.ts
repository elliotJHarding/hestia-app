import type { Href } from 'expo-router';
import type { Bill, BillFrequency, BillKind, InsurancePolicy, MeterReading, PaymentMethod, Vehicle } from '@meals_client/core';
import { monthOf, pounds, yearlyPremium } from '../cars/carStatus';
import { shortDate } from '../hestia/dates';
import { toneOf, type StatusTone } from '../hestia/Status';

/**
 * What the Bills screens work out from the bills, and from the car costs and premiums that Cars and
 * Insurance hold: what goes out each month, when, and what changes.
 */

export const BILL_KINDS: readonly { value: BillKind; label: string }[] = [
  { value: 'MORTGAGE', label: 'Mortgage' },
  { value: 'RENT', label: 'Rent' },
  { value: 'COUNCIL_TAX', label: 'Council tax' },
  { value: 'ENERGY', label: 'Energy' },
  { value: 'WATER', label: 'Water' },
  { value: 'BROADBAND', label: 'Broadband' },
  { value: 'MOBILE', label: 'Mobiles' },
  { value: 'TV_LICENCE', label: 'TV licence' },
  { value: 'SUBSCRIPTION', label: 'Subscriptions' },
  { value: 'OTHER', label: 'Other' },
];

export const billKindLabel = (kind: BillKind) => BILL_KINDS.find((option) => option.value === kind)?.label ?? kind;

export const BILL_FREQUENCIES: readonly { value: BillFrequency; label: string }[] = [
  { value: 'MONTHLY', label: 'Monthly' },
  { value: 'QUARTERLY', label: 'Quarterly' },
  { value: 'ANNUAL', label: 'Yearly' },
];

export const PAYMENT_METHODS: readonly { value: PaymentMethod; label: string }[] = [
  { value: 'DIRECT_DEBIT', label: 'Direct Debit' },
  { value: 'CARD', label: 'Card' },
  { value: 'MANUAL', label: 'I pay it' },
];

const METHOD_WORDS: Record<PaymentMethod, string> = { DIRECT_DEBIT: 'Direct Debit', CARD: 'Card', MANUAL: 'Paid by hand' };
export const methodText = (method: PaymentMethod | null) => (method ? METHOD_WORDS[method] : null);

/** The groups of "All bills", in this order. */
export const BILL_GROUPS: readonly { title: string; kinds: readonly BillKind[] }[] = [
  { title: 'Home', kinds: ['MORTGAGE', 'RENT', 'COUNCIL_TAX', 'ENERGY', 'WATER'] },
  { title: 'Phone and internet', kinds: ['BROADBAND', 'MOBILE'] },
  { title: 'TV and subscriptions', kinds: ['TV_LICENCE', 'SUBSCRIPTION'] },
  { title: 'Other', kinds: ['OTHER'] },
];

export function groupedBills(bills: Bill[]) {
  return BILL_GROUPS.map((group) => ({ ...group, bills: bills.filter((bill) => group.kinds.includes(bill.kind)) })).filter(
    (group) => group.bills.length > 0,
  );
}

/** Only ENERGY and WATER bills have meter readings. */
export const hasMeters = (bill: Bill) => bill.kind === 'ENERGY' || bill.kind === 'WATER';

const MONEY = new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP' });

/** "£812" for whole pounds, "£42.10" with pence: a bill is often in pence, and the pence matter. */
export const money = (amount: number): string => (Number.isInteger(amount) ? pounds(amount) : MONEY.format(amount));

const PAYMENTS_A_YEAR: Record<BillFrequency, number> = { MONTHLY: 12, QUARTERLY: 4, ANNUAL: 1 };

export const paymentsAYear = (bill: Bill): number | null =>
  bill.paymentsPerYear ?? (bill.frequency ? PAYMENTS_A_YEAR[bill.frequency] : null);

export function yearlyCost(bill: Bill): number | null {
  if (bill.yearlyCost !== null) return bill.yearlyCost;
  const payments = paymentsAYear(bill);
  return bill.amount !== null && payments !== null ? bill.amount * payments : null;
}

const PER: Record<BillFrequency, string> = { MONTHLY: ' a month', QUARTERLY: ' a quarter', ANNUAL: ' a year' };

/** " a month", " a quarter", " a year", or nothing when the frequency is not known. */
export const perText = (frequency: BillFrequency | null) => (frequency ? PER[frequency] : '');

/** "£118 a month", "£180 a quarter", "£174.50 a year". */
export const amountText = (amount: number, frequency: BillFrequency | null) => `${money(amount)}${perText(frequency)}`;

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function ordinal(day: number): string {
  const teen = day % 100 >= 11 && day % 100 <= 13;
  const suffix = teen ? 'th' : ({ 1: 'st', 2: 'nd', 3: 'rd' } as Record<number, string>)[day % 10] ?? 'th';
  return `${day}${suffix}`;
}

/** "Direct Debit on the 5th", "Card on 1 Jun", "10 payments a year". */
export function paymentText(bill: Bill): string | null {
  const day =
    bill.paymentDay === null
      ? null
      : bill.frequency === 'ANNUAL' && bill.paymentMonth
        ? `on ${bill.paymentDay} ${MONTHS[bill.paymentMonth - 1]}`
        : `on the ${ordinal(bill.paymentDay)}`;
  const method = methodText(bill.paymentMethod);
  const when = [method, day].filter(Boolean).join(' ');
  const count = bill.paymentsPerYear ? `${bill.paymentsPerYear} payments a year` : null;
  return [when ? when.charAt(0).toUpperCase() + when.slice(1) : null, count].filter(Boolean).join(' · ') || null;
}

/** A price change the provider announced: "Goes up to £134 from 1 Feb". */
export function priceChange(bill: Bill): { text: string; up: boolean; basis: string | null } | null {
  if (bill.newAmount === null) return null;
  const up = bill.amount === null || bill.newAmount > bill.amount;
  const from = bill.newAmountFrom ? ` from ${shortDate(bill.newAmountFrom)}` : '';
  return {
    text: `Goes ${up ? 'up' : 'down'} to ${money(bill.newAmount)}${from}`,
    up,
    basis: bill.newAmountBasis ?? null,
  };
}

/** A bill's state in a few words, as policyState for a policy. A failed payment comes before a contract end. */
export interface BillState {
  tone: StatusTone;
  /** "Payment failed", "Fixed rate ends 31 Mar", or null when the bill has no contract end. */
  text: string | null;
  advice: string | null;
}

const ENDS: Partial<Record<BillKind, string>> = { MORTGAGE: 'Fixed rate ends', RENT: 'Tenancy ends' };
const ENDED: Partial<Record<BillKind, string>> = { MORTGAGE: 'Fixed rate ended', RENT: 'Tenancy ended' };
const ENDING_ADVICE: Partial<Record<BillKind, string>> = {
  MORTGAGE: 'Most mortgage offers last 6 months, so start looking now.',
  RENT: 'Talk to the landlord about a new tenancy.',
};

export function billState(bill: Bill): BillState {
  const { state, date } = bill.state;
  const tone = toneOf(bill.state);
  switch (state) {
    case 'PAYMENT_FAILED':
      return { tone, text: 'Payment failed', advice: 'Pay it or check with the provider. They can add a fee.' };
    case 'OVERDUE':
      return {
        tone,
        text: `${ENDED[bill.kind] ?? 'Contract ended'}${date ? ` ${shortDate(date)}` : ''}`,
        advice: 'You may pay more now. Compare deals.',
      };
    case 'DUE_SOON':
      return {
        tone,
        text: `${ENDS[bill.kind] ?? 'Contract ends'}${date ? ` ${shortDate(date)}` : ''}`,
        advice: ENDING_ADVICE[bill.kind] ?? 'Compare deals before it ends.',
      };
    case 'OK':
      return { tone, text: date ? `${ENDS[bill.kind] ?? 'Contract ends'} ${monthOf(date)}` : null, advice: null };
    default:
      return { tone: 'unknown', text: null, advice: null };
  }
}

/** One payment this month, from a bill, a car or a policy. */
export interface Payment {
  key: string;
  /** Day of the month; null when the day is not known. */
  day: number | null;
  title: string;
  amount: number;
  /** The area it comes from, when it is not a bill. */
  area: 'Cars' | 'Insurance' | null;
  failed: boolean;
  href: Href;
}

const isoDay = (year: number, month: number, day: number) =>
  `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;

const dayOf = (iso: string) => Number(iso.slice(8, 10));
const inMonth = (iso: string | null, year: number, month: number) => Boolean(iso?.startsWith(isoDay(year, month, 1).slice(0, 8)));

/**
 * Whether a bill is paid in a month (1 to 12). Council tax in 10 payments is paid April to January, as most
 * councils take it. A quarterly bill with no first month is left out: the months are not known.
 */
function paidIn(bill: Bill, month: number): boolean {
  switch (bill.frequency) {
    case 'MONTHLY': {
      const payments = bill.paymentsPerYear ?? 12;
      if (bill.kind !== 'COUNCIL_TAX' || payments >= 12) return true;
      return (month - 4 + 12) % 12 < payments;
    }
    case 'QUARTERLY':
      return bill.paymentMonth !== null && (month - bill.paymentMonth + 12) % 3 === 0;
    case 'ANNUAL':
      return bill.paymentMonth === month;
    default:
      return false;
  }
}

/**
 * This month's payments, by day: the bills, the car finance and road tax from Cars, and the premiums from
 * Insurance. A payment on a day that the month does not have falls on its last day.
 */
export function paymentsThisMonth(
  bills: Bill[],
  vehicles: Vehicle[],
  policies: InsurancePolicy[],
  today = new Date(),
): Payment[] {
  const year = today.getFullYear();
  const month = today.getMonth() + 1;
  const lastDay = new Date(year, month, 0).getDate();
  const clamp = (day: number | null) => (day === null ? null : Math.min(day, lastDay));

  const fromBills = bills
    .filter((bill) => bill.amount !== null && paidIn(bill, month))
    .map((bill): Payment => {
      const day = clamp(bill.paymentDay);
      const on = isoDay(year, month, day ?? lastDay);
      const changed = bill.newAmount !== null && bill.newAmountFrom !== null && bill.newAmountFrom <= on;
      return {
        key: `bill-${bill.id}`,
        day,
        title: bill.name,
        amount: changed ? bill.newAmount! : bill.amount!,
        area: null,
        failed: bill.state.state === 'PAYMENT_FAILED',
        href: { pathname: '/bills/[id]', params: { id: bill.id } },
      };
    });

  const fromCars = vehicles
    .filter((vehicle) => !vehicle.soldOn)
    .flatMap((vehicle): Payment[] => {
      const href: Href = { pathname: '/cars/[id]', params: { id: vehicle.id } };
      const payments: Payment[] = [];
      const finance = vehicle.finance;
      const financeRunning = !finance?.endsOn || finance.endsOn >= isoDay(year, month, 1);
      if (finance?.monthlyPayment && financeRunning) {
        payments.push({
          key: `finance-${vehicle.id}`,
          day: clamp(finance.startsOn ? dayOf(finance.startsOn) : null),
          title: `${vehicle.name} finance`,
          amount: finance.monthlyPayment,
          area: 'Cars',
          failed: false,
          href,
        });
      }
      if (vehicle.roadTaxYearly) {
        if (vehicle.roadTaxDirectDebit) {
          payments.push({ key: `tax-${vehicle.id}`, day: null, title: `${vehicle.name} road tax`, amount: vehicle.roadTaxYearly / 12, area: 'Cars', failed: false, href });
        } else if (inMonth(vehicle.roadTaxDue ?? null, year, month)) {
          payments.push({ key: `tax-${vehicle.id}`, day: dayOf(vehicle.roadTaxDue!), title: `${vehicle.name} road tax`, amount: vehicle.roadTaxYearly, area: 'Cars', failed: false, href });
        }
      }
      return payments;
    });

  const fromPolicies = policies
    .filter((policy) => policy.premium !== null && policy.state.state !== 'ENDED')
    .flatMap((policy): Payment[] => {
      const renewalDay = policy.renewalDate ? dayOf(policy.renewalDate) : null;
      const base = {
        key: `policy-${policy.id}`,
        title: policy.name,
        area: 'Insurance' as const,
        failed: policy.state.state === 'PAYMENT_FAILED',
        href: { pathname: '/insurance/[id]', params: { id: policy.id } } as Href,
      };
      if (policy.premiumFrequency === 'MONTHLY') return [{ ...base, day: clamp(renewalDay), amount: policy.premium! }];
      if (policy.premiumFrequency === 'ANNUAL' && inMonth(policy.renewalDate, year, month)) {
        return [{ ...base, day: renewalDay, amount: policy.renewalPremium ?? policy.premium! }];
      }
      return [];
    });

  return [...fromBills, ...fromCars, ...fromPolicies].sort(
    (a, b) => (a.day ?? Number.MAX_SAFE_INTEGER) - (b.day ?? Number.MAX_SAFE_INTEGER) || a.title.localeCompare(b.title),
  );
}

/** What the household's cars cost a month: finance, and road tax spread over the year. */
export function carsMonthly(vehicles: Vehicle[]): number {
  return vehicles
    .filter((vehicle) => !vehicle.soldOn)
    .reduce((sum, vehicle) => sum + (vehicle.finance?.monthlyPayment ?? 0) + (vehicle.roadTaxYearly ?? 0) / 12, 0);
}

/** What the household's policies cost a month, spread over the year. Ended policies cost nothing. */
export function insuranceMonthly(policies: InsurancePolicy[]): number {
  return policies
    .filter((policy) => policy.state.state !== 'ENDED')
    .reduce((sum, policy) => sum + (yearlyPremium(policy.premium, policy.premiumFrequency) ?? 0) / 12, 0);
}

/** The bar on the Bills screen shows this many slices; the smaller costs join "Other". */
const BAR_SLICES = 5;

/**
 * What each kind of bill costs a month, with Cars and Insurance, largest first. The smallest join "Other",
 * so that the bar stays readable.
 */
export function monthlyCosts(bills: Bill[], cars: number, insurance: number): { title: string; pounds: number }[] {
  const byKind = BILL_KINDS.map((kind) => ({
    title: kind.label,
    pounds: bills.filter((bill) => bill.kind === kind.value).reduce((sum, bill) => sum + (yearlyCost(bill) ?? 0) / 12, 0),
  }));
  const costs = [...byKind, { title: 'Cars', pounds: cars }, { title: 'Insurance', pounds: insurance }]
    .filter((cost) => cost.pounds > 0)
    .sort((a, b) => b.pounds - a.pounds);
  if (costs.length <= BAR_SLICES) return costs;
  const rest = costs.slice(BAR_SLICES - 1).reduce((sum, cost) => sum + cost.pounds, 0);
  return [...costs.slice(0, BAR_SLICES - 1), { title: 'Other', pounds: rest }];
}

/** Use a year from the first and last readings, when they are at least this many days apart. */
const MIN_USE_DAYS = 60;

/**
 * Use a year of each fuel, from the oldest and newest meter readings: a meter only counts up.
 * readings are newest first, as the server gives them.
 */
export function yearlyUse(readings: MeterReading[]) {
  const use = (value: (reading: MeterReading) => number | null) => {
    const read = readings.filter((reading) => value(reading) !== null);
    if (read.length < 2) return null;
    const newest = read[0];
    const oldest = read[read.length - 1];
    const days = (Date.parse(newest.readOn) - Date.parse(oldest.readOn)) / 86_400_000;
    if (days < MIN_USE_DAYS) return null;
    return Math.round(((value(newest)! - value(oldest)!) / days) * 365);
  };
  return {
    electricityKwh: use((reading) => reading.electricityKwh),
    gasM3: use((reading) => reading.gasM3),
    waterM3: use((reading) => reading.waterM3),
  };
}

const NUMBER = new Intl.NumberFormat('en-GB');
export const quantity = (value: number, unit: 'kWh' | 'm³') => `${NUMBER.format(value)} ${unit}`;
