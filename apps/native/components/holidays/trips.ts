import type { BookingKind, BookingStatus, Trip, TripBooking, TripInput } from '@meals_client/core';
import { daysUntil } from '../hestia/dates';

/** The words of the Holidays screens. */

export const BOOKING_KINDS: readonly { value: BookingKind; label: string }[] = [
  { value: 'TRAVEL', label: 'Travel' },
  { value: 'STAY', label: 'Stay' },
  { value: 'CAR', label: 'Car' },
  { value: 'ACTIVITY', label: 'Activity' },
];

export const BOOKING_STATES: readonly { value: TripBooking['state']; label: string }[] = [
  { value: 'BOOKED', label: 'Booked' },
  { value: 'TO_BOOK', label: 'To book' },
  { value: 'NOT_NEEDED', label: 'No booking needed' },
];

/** One word for a part of the trip. What needs no booking is sorted too. */
export function statusText({ state }: BookingStatus): string {
  switch (state) {
    case 'BOOKED':
      return 'Booked';
    case 'TO_BOOK':
      return 'To book';
    case 'NOT_NEEDED':
      return 'Sorted';
    default:
      return 'Unknown';
  }
}

const lastDay = (trip: Trip) => trip.endsOn ?? trip.startsOn;

export function isPast(trip: Trip): boolean {
  const last = lastDay(trip);
  return last !== null && daysUntil(last) < 0;
}

/** "4 nights". Null when one of the days is not known, or for a day out. */
export function nights(trip: Trip): string | null {
  if (!trip.startsOn || !trip.endsOn) return null;
  const count = daysUntil(trip.endsOn) - daysUntil(trip.startsOn);
  return count === 0 ? null : `${count} night${count === 1 ? '' : 's'}`;
}

/** "in 112 days", "tomorrow", "now". Null for a trip that is over or has no date. */
export function countdown(trip: Trip): string | null {
  if (!trip.startsOn || isPast(trip)) return null;
  const days = daysUntil(trip.startsOn);
  if (days > 1) return `in ${days} days`;
  return days === 1 ? 'tomorrow' : 'now';
}

/** The place, unless the trip's name says it already. */
export const placeToShow = (trip: Trip): string | null =>
  trip.place && !trip.name.toLowerCase().includes(trip.place.toLowerCase()) ? trip.place : null;

/** The trip as a save sends it: a save replaces every field. */
export function inputOf({
  name, startsOn, endsOn, datesSource, datesBasis, place, placeSource, placeBasis, address, who, notes, bookings,
}: Trip): TripInput {
  return { name, startsOn, endsOn, datesSource, datesBasis, place, placeSource, placeBasis, address, who, notes, bookings };
}

/** Where the trip's facts came from, for the foot of its own screen. Each source shows once. */
export function sourcesOf(trip: Trip): string | null {
  const facts: [string, string | null | undefined][] = [
    ['dates', trip.datesBasis],
    ['place', trip.place ? trip.placeBasis : null],
    ...trip.bookings.map((booking): [string, string | null | undefined] => [booking.name, booking.basis]),
  ];
  const factsBySource = new Map<string, string[]>();
  for (const [fact, source] of facts) {
    const name = source?.replace(/\.$/, '');
    if (name) factsBySource.set(name, [...(factsBySource.get(name) ?? []), fact]);
  }
  if (factsBySource.size === 0) return null;
  return [...factsBySource]
    .map(([source, names]) => `${capitalised(names.join(', '))}: ${source}.`)
    .join('\n');
}

const capitalised = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);
