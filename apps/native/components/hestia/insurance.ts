import type { PolicyKind, PremiumFrequency } from '@meals_client/core';

export const POLICY_KINDS: readonly { value: PolicyKind; label: string }[] = [
  { value: 'HOME', label: 'Home' },
  { value: 'CONTENTS', label: 'Contents' },
  { value: 'HOME_EMERGENCY', label: 'Home emergency' },
  { value: 'CAR', label: 'Car' },
  { value: 'BREAKDOWN', label: 'Breakdown' },
  { value: 'LIFE', label: 'Life' },
  { value: 'TRAVEL', label: 'Travel' },
  { value: 'PET', label: 'Pet' },
  { value: 'HEALTH', label: 'Health' },
  { value: 'OTHER', label: 'Other' },
];

export const PREMIUM_FREQUENCIES: readonly { value: PremiumFrequency; label: string }[] = [
  { value: 'MONTHLY', label: 'Monthly' },
  { value: 'ANNUAL', label: 'Yearly' },
];

export const policyKindLabel = (kind: PolicyKind): string =>
  POLICY_KINDS.find((option) => option.value === kind)?.label ?? kind;

const GBP = new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP' });

/** "£38.50 a month", "£420.00 a year", or the amount alone when the frequency is not known. */
export function premiumText(premium: number | null, frequency: PremiumFrequency | null): string | null {
  if (premium === null) return null;
  const per = frequency === 'MONTHLY' ? ' a month' : frequency === 'ANNUAL' ? ' a year' : '';
  return `${GBP.format(premium)}${per}`;
}
