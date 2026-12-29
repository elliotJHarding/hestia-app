import type { FollowUp } from '@meals_client/core';
import { daysUntil, shortDate } from '../hestia/dates';

/** Where a follow-up stands, in a few words: "9 Jan", "Sam told Hestia". */
export function standingOf({ status, lookOn, closedBy, closedAt }: FollowUp): string {
  switch (status) {
    case 'OPEN': return daysUntil(lookOn) <= 0 ? 'Next morning' : shortDate(lookOn);
    case 'ANSWERED': return `${closedBy} told Hestia`;
    case 'ENDED': return `${closedBy} stopped this`;
    case 'CLOSED': return closedAt ? `Settled ${shortDate(closedAt.slice(0, 10))}` : 'Settled';
  }
}
