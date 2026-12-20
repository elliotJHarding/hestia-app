import type { Bill, House, HouseItem, HouseItemKind, InsurancePolicy, PolicyKind } from '@meals_client/core';
import { monthOf, pounds } from '../cars/carStatus';
import { shortDate } from '../hestia/dates';
import { toneOf, type StatusTone } from '../hestia/Status';

/** What the House screens work out from the house, its items and the household's bills and policies. */

export const HOUSE_ITEM_KINDS: readonly { value: HouseItemKind; label: string }[] = [
  { value: 'CHECK', label: 'Safety check' },
  { value: 'APPLIANCE', label: 'Appliance' },
  { value: 'CONTACT', label: 'Tradesperson' },
];

/** The policies that cover the house. They live in Insurance; House shows them and opens them there. */
export const HOUSE_POLICY_KINDS: readonly PolicyKind[] = ['HOME', 'CONTENTS', 'HOME_EMERGENCY'];

export const housePolicies = (policies: InsurancePolicy[] | undefined) =>
  (policies ?? []).filter((policy) => HOUSE_POLICY_KINDS.includes(policy.kind));

/** The mortgage, or the rent: the house facts show it, and it opens in Bills. */
export const homeLoanOf = (bills: Bill[] | undefined) =>
  bills?.find((bill) => bill.kind === 'MORTGAGE') ?? bills?.find((bill) => bill.kind === 'RENT') ?? null;

/** "9 Example Close, Wokingham · 3 bedrooms · 92 m²". */
export function houseLine(house: House): string {
  return [
    house.address,
    house.bedrooms !== null ? `${house.bedrooms} bedroom${house.bedrooms === 1 ? '' : 's'}` : null,
    house.floorAreaM2 !== null ? `${house.floorAreaM2} m²` : null,
  ]
    .filter(Boolean)
    .join(' · ');
}

/** "Every month", "Every 6 months", "Every year", "Every 10 years". */
export function everyText(months: number): string {
  if (months === 1) return 'Every month';
  if (months === 12) return 'Every year';
  if (months % 12 === 0) return `Every ${months / 12} years`;
  return `Every ${months} months`;
}

/** The line under a check: how often, and when it was last done. */
export function checkDetail(item: HouseItem): string {
  return [
    item.everyMonths ? everyText(item.everyMonths) : null,
    item.lastDone ? `last ${shortDate(item.lastDone)}` : 'no date known',
  ]
    .filter(Boolean)
    .join(' · ');
}

/** The line under an appliance: its make and model, and when it was bought. */
export function applianceDetail(item: HouseItem): string | null {
  return [item.detail, item.lastDone ? `bought ${shortDate(item.lastDone)}` : null].filter(Boolean).join(' · ') || null;
}

/** "Fixed the bath tap, 3 Mar 2026 · £180": the last job a tradesperson did. */
export function contactDetail(item: HouseItem): string | null {
  const job = [item.notes, item.lastDone ? shortDate(item.lastDone) : null].filter(Boolean).join(', ');
  return [job || null, item.cost !== null ? pounds(item.cost) : null].filter(Boolean).join(' · ') || null;
}

/** A row's state at its end: a tone and a few words. */
export interface ItemState {
  tone: StatusTone;
  text: string;
}

/** A check's next date: "Overdue", "9 Jan" when near, "Sep 2029" when far, or "Not known". */
export function checkState(item: HouseItem): ItemState {
  const { state, date } = item.state;
  const tone = toneOf(item.state);
  if (state === 'OVERDUE') return { tone, text: 'Overdue' };
  if (!date) return { tone: 'unknown', text: 'Not known' };
  return { tone, text: state === 'DUE_SOON' ? shortDate(date) : monthOf(date) };
}

/**
 * An appliance's warranty. A warranty that ended is not a problem, so it has no mark and no colour.
 * Null when no warranty end is known.
 */
export function warrantyState(item: HouseItem): ItemState | null {
  const { state, date, days } = item.state;
  if (!date) return null;
  if ((days ?? 0) < 0) return { tone: 'ok', text: 'Warranty ended' };
  if (state === 'DUE_SOON') return { tone: 'soon', text: `Ends ${shortDate(date)}` };
  return { tone: 'ok', text: monthOf(date) };
}

/** The items of one kind, in the server's order: by due date, then name. */
export const itemsOf = (items: HouseItem[] | undefined, kind: HouseItemKind) =>
  (items ?? []).filter((item) => item.kind === kind);

/** "Band C · Wokingham Borough Council". */
export const councilTaxText = (house: House) =>
  [house.councilTaxBand ? `Band ${house.councilTaxBand}` : null, house.council].filter(Boolean).join(' · ') || null;

/** "D (61) · valid to May 2028". */
export function energyText(house: House): string | null {
  if (!house.energyRating) return null;
  return [
    house.energyScore !== null ? `${house.energyRating} (${house.energyScore})` : house.energyRating,
    house.energyValidUntil ? `valid to ${monthOf(house.energyValidUntil)}` : null,
  ]
    .filter(Boolean)
    .join(' · ');
}

/** Where things are, for the help screen, in the order a member looks for them in an emergency. */
export function places(house: House | null | undefined): { label: string; value: string }[] {
  if (!house) return [];
  return [
    { label: 'Stopcock', value: house.stopcock },
    { label: 'Fuse box', value: house.fuseBox },
    { label: 'Gas meter', value: house.gasMeter },
    { label: 'Electricity meter', value: house.electricityMeter },
    { label: 'Spare key', value: house.spareKey },
  ].filter((place): place is { label: string; value: string } => Boolean(place.value));
}
