import type { FollowUp } from '@meals_client/core';
import { daysUntil, shortDate } from '../hestia/dates';

/** Where a follow-up stands, in a few words: "9 Jan", "Answered by Sam". */
export function standingOf({ status, lookOn, closedBy, closedAt }: FollowUp): string {
  switch (status) {
    case 'OPEN': return daysUntil(lookOn) <= 0 ? 'Next morning' : shortDate(lookOn);
    case 'ANSWERED': return `Answered by ${closedBy}`;
    case 'ENDED': return `Dismissed by ${closedBy}`;
    case 'CLOSED': return closedAt ? `Settled ${shortDate(closedAt.slice(0, 10))}` : 'Settled';
  }
}
