import type { InsurancePolicy, PolicyKind, Vehicle } from '@meals_client/core';
import { pounds, yearlyPremium } from '../cars/carStatus';
import { daysUntil, shortDate } from '../hestia/dates';
import { toneOf, type StatusTone } from '../hestia/Status';

/**
 * What the Insurance screens work out from the policies: is each thing covered, what needs a member,
 * and what it all costs. A member asks these, in this order, when they open Insurance.
 */

/** What a policy protects: the groups of the Insurance screen, in this order. */
export type CoverGroup = 'home' | 'cars' | 'people' | 'pets' | 'other';

export const GROUPS: readonly { key: CoverGroup; title: string; icon: string }[] = [
  { key: 'home', title: 'Home', icon: 'home' },
  { key: 'cars', title: 'Cars', icon: 'car' },
  { key: 'people', title: 'People and travel', icon: 'plane' },
  { key: 'pets', title: 'Pets', icon: 'paw' },
  { key: 'other', title: 'Other', icon: 'box' },
];

const GROUP_OF: Record<PolicyKind, CoverGroup> = {
  HOME: 'home',
  CONTENTS: 'home',
  HOME_EMERGENCY: 'home',
  CAR: 'cars',
  BREAKDOWN: 'cars',
  TRAVEL: 'people',
  LIFE: 'people',
  HEALTH: 'people',
  PET: 'pets',
  OTHER: 'other',
};

export const groupOf = (policy: InsurancePolicy): CoverGroup => GROUP_OF[policy.kind];

/** A policy's state in a few words, with its tone. A problem comes before a near renewal. */
export interface PolicyState {
  tone: StatusTone;
  /** "Payment failed", "Renews in 19 days", "Renews 13 Aug 2027". */
  text: string;
  /** What the member can do, for a problem or a near renewal. */
  advice: string | null;
}

/** The renewal price against the price now, both a year, while the renewal is still to come. */
export function renewalChange(policy: InsurancePolicy) {
  if (policy.renewalPremium == null) return null;
  if (policy.renewalDate && daysUntil(policy.renewalDate) < 0) return null;
  const now = yearlyPremium(policy.premium, policy.premiumFrequency);
  const next = yearlyPremium(policy.renewalPremium, policy.renewalPremiumFrequency ?? policy.premiumFrequency);
  if (next === null) return null;
  return { now, next, change: now === null ? null : next - now };
}

/** "Renews at £326 a year, up £39 (14%)", or "Renews at £326 a year" when the price now is not known. */
export function renewalChangeText(policy: InsurancePolicy): string | null {
  const renewal = renewalChange(policy);
  if (!renewal) return null;
  const at = `Renews at ${pounds(renewal.next)} a year`;
  if (renewal.change === null || renewal.now === null || renewal.now === 0) return at;
  if (Math.round(renewal.change) === 0) return `${at}, the same as now`;
  const percent = Math.round((Math.abs(renewal.change) / renewal.now) * 100);
  return `${at}, ${renewal.change > 0 ? 'up' : 'down'} ${pounds(Math.abs(renewal.change))} (${percent}%)`;
}

const COMPARE_ADVICE = 'Compare prices before it renews. Another insurer can be cheaper for the same cover.';

/** The words for a policy's state, which comes from the server's one status rule. */
export function policyState(policy: InsurancePolicy): PolicyState {
  const { state, date, days } = policy.state;
  const tone = toneOf(policy.state);
  switch (state) {
    case 'PAYMENT_FAILED':
      return { tone, text: 'Payment failed', advice: 'Pay it or check with the insurer. Without it, this cover can end.' };
    case 'ENDED':
      return { tone, text: 'Ended', advice: null };
    case 'OVERDUE':
      return { tone, text: date ? `Ran out ${shortDate(date)}` : 'Ran out', advice: 'Check that it renewed.' };
    case 'DUE_SOON':
      return {
        tone,
        text: days === 0 ? 'Renews today' : `Renews in ${days} day${days === 1 ? '' : 's'}`,
        advice: [renewalChangeText(policy), COMPARE_ADVICE].filter(Boolean).join('. '),
      };
    case 'NOT_CONFIRMED':
      return { tone, text: 'Not confirmed', advice: 'Hestia found no email that shows this cover is in force.' };
    case 'OK':
      return { tone, text: date ? `Renews ${shortDate(date)}` : 'Renewal not known', advice: null };
    default:
      return { tone, text: 'Renewal not known', advice: null };
  }
}

/** The policies, in groups by what they protect. A group with no policies is left out. */
export function grouped(policies: InsurancePolicy[]) {
  return GROUPS.map((group) => ({ ...group, policies: policies.filter((policy) => groupOf(policy) === group.key) })).filter(
    (group) => group.policies.length > 0,
  );
}

/** The yearly cost of each group, largest first. A premium with no frequency is left out. */
export function yearlyCosts(policies: InsurancePolicy[]) {
  return grouped(policies)
    .map((group) => ({
      title: group.title,
      pounds: group.policies.reduce(
        (sum, policy) => sum + (yearlyPremium(policy.premium, policy.premiumFrequency) ?? 0),
        0,
      ),
    }))
    .filter((cost) => cost.pounds > 0)
    .sort((a, b) => b.pounds - a.pounds);
}

/** The car that a CAR or BREAKDOWN policy names. */
export const carOf = (policy: InsurancePolicy, vehicles: Vehicle[] | undefined) =>
  vehicles?.find((vehicle) => vehicle.id === policy.vehicleId) ?? null;
